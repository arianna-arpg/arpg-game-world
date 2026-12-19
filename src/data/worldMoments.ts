import { VEILGATE_MOMENTS, type VeilgateArt } from './veilgate';
import { MONSTER_ENTRANCES, type MonsterEntrance } from './monsterEntrances';
import { FIELD_FINISH_MOMENTS, type FieldFinishArt } from './fieldFinish';
import { COURT_FINISH_MOMENTS, type CourtFinishArt } from './puzzleFinish';
import { QUENCH_MOMENTS, type QuenchArt } from './quenchArt';
import { WILD_SIGNS, type WildSignArt } from './wildSigns';
import { BOSS_DEFEAT_ART, type BossDefeatArt } from './bossDefeatArt';
import { DISPATCH_ART, type ChartDispatchArt } from './chartDispatch';
import { PASSAGE_MOMENTS, type PassageArt } from './passageArt';
import { STUDY_MOMENTS, type StudyArt } from './fieldStudyArt';
import { arrivalKey, ARRIVAL_MOMENTS, type ArrivalArt } from './arrivalArt';
import { FRONT_MOMENTS, REGALIA_MOMENTS, type RegaliaArt, type FrontArt } from './campaignFrontArt';
import { CAMPAIGN_MOMENTS, type CampaignArt } from './campaignArt';
import { APPARITION_MOMENTS, type ApparitionArt } from './apparitionArt';
import { QUICK_MOMENTS, type QuickArt } from './quickeningArt';
import { WRIT_MOMENTS, type WritArt } from './writArt';
import { GATE_MOMENTS, type GateMoment } from './harborGateArt';
import { QUAY_MOMENTS, type QuayMoment } from './quaySignals';
import { CONVOY_MOMENTS, type ConvoyArt } from './convoyArt';
import { HUNT_SIGNS, type HuntSignArt } from './huntSigns';
import { ROAD_RAID_MOMENTS, type RoadRaidArt } from './roadRaidArt';
import { OUTBREAK_MOMENTS, type OutbreakArt } from './outbreakArt';
import { RIFTWORK_MOMENTS, type RiftworkArt } from './riftworkArt';
import { THRESHOLDS, type ThresholdArt } from './thresholdArt';
import { CONTRACT_MOMENTS, type ContractArt } from './contractArt';
import { FURY_MOMENTS, type FuryArt } from './furyArt';
import { WAYFINDING_MOMENTS, type WayfindingArt } from './wayfinding';
import { WAKEWAY_MOMENTS, type WakewayArt } from './wakeways';
import { FIELD_BARRIERS, type FieldBarrier } from './fieldBarriers';
import { MUSTER_MOMENTS, type MusterArt } from './musterArt';
import { ASCENT_MOMENTS, type AscentArt } from './ascentArt';
import { CALLING_MOMENTS, type CallingArt } from './callingArt';
import { QUEST_FIELD_MOMENTS, type QuestFieldArt } from './questFieldArt';
import { ODYSSEY_MOMENTS, ODYSSEY_EDGE_ART, type OdysseyArt } from './odysseySignals';
import { VOYAGE_MOMENTS, type VoyageArt } from './voyageSignals';
import { DEPTH_MOMENTS, type DepthArt } from './depthSignals';
import { CROSSING_MOMENTS, type CrossingArt } from './crossingCues';
import { OMEN_MOMENTS, type EncounterOmenArt } from './encounterOmens';
import { COMPANY_MOMENTS, type CompanyArt } from './companyArt';
import { RETURN_MOMENTS, type ReturnArt } from './soulReturnArt';
import { SAGA_MOMENTS, type SagaArt } from './sagaArt';
import { SUTURE_MOMENTS, type SutureArt } from './sutureHuntArt';
import { BONEWORK_MOMENTS, type BoneworkArt } from './boneworkArt';
import { CHAMBER_MOMENTS, type ChamberArt } from './chamberArt';
import { WAR_FALL_MOMENTS, type WarFallArt } from './warFallArt';
import { SEETHE_MOMENTS, seetheKey, type SeetheArt } from './seetheArt';
import { COURT_MOMENTS, courtKey, type CourtArt } from './nightCourtArt';
import { WAKE_MOMENTS, COMMAND_FORMS, commandKey, hallKey, type WakeArt } from './deadwakeArt';
import { DROVE_MOMENTS, droveKey, type DroveArt } from './droveArt';
import { SPIRIT_MOMENTS, type SpiritArt } from './spiritArt';
import { CLAIM_MOMENTS, type ClaimArt } from './claimSigns';
import { FOLD_MOMENTS, type FoldArt } from './foldArt';
import { HOLDFAST_MOMENTS, type HoldfastArt } from './holdfastArt';
import { BOROUGH_MOMENTS, type BoroughArt } from './boroughArt';
import { MARROW_MOMENTS, type MarrowMoment } from './marrowArt';
import type { IconSubject } from '../render/skillIconArt';
import type { BurstMotif, SkillBurstProfile } from './skillVisuals';

type Motion = SkillBurstProfile['motion'];
export type SurfaceMotion = 'embers' | 'vapor' | 'scatter' | 'draw' | 'ripple' | 'drain' | 'inlay' | 'unshackle';
export type SurfaceMaterial = BurstMotif | 'chains' | 'splinters' | 'boneChips' | 'thorns';
export type RouseMotif = 'brokenVotive' | 'goreBrace' | 'calfKick' | 'nockedYew' | 'pilgrimSatchel' | 'heelFurrow' | 'watchBuckler' | 'tidalConch' | 'tollSteel' | 'titheBrand' | 'sphinxKeystone' | 'hoardScutes' | 'rimeShoulders' | 'resinLids';
export interface RouseVisual { motif: RouseMotif; retreat?: RouseMotif; seconds?: number; scale?: number; anchor?: 'actor' | 'ground' }
export type ReinforcementMotif = RouseMotif | 'censerSmoke' | 'kegFuse' | 'seedValves' | 'lancePrisms' | 'basaltShards'
  | 'harvestTendrils' | 'linenPleats'
  | 'sunkenOars' | 'silkCradle' | 'ashVents' | 'reedBlind'
  | 'riftEnamel' | 'warrenBreach' | 'hackleFan' | 'rimeRuff'
  | 'skateCuts' | 'choirPinions' | 'reedWake' | 'kilnScutes'
  | 'debtorChain' | 'foldedDoors' | 'edictScroll' | 'tornHush'
  | 'siegeChocks' | 'titheTallies'
  | 'reedCrook' | 'chiefBuckler' | 'hordeHorn'
  | 'rimeQuiver' | 'graveSpade' | 'graveKnell'
  | 'spearTassel' | 'spiralHorn' | 'herdStandard'
  | 'sootBreath' | 'furnaceRibs' | 'pyreThurible'
  | 'sowerLamp' | 'titheScales' | 'wickerBeacon'
  | 'lancerBarbs' | 'venomBladders' | 'shrillCase'
  | 'longshotSight' | 'butcherSteel' | 'howlingHide'
  | 'rushKnife' | 'raidPennons' | 'ditchShroud' | 'graveChains' | 'briarTangle' | 'hideDrums' | 'impBellows' | 'cinderPaws' | 'lanternGrin' | 'harvestSheaves' | 'tappingPalps' | 'carapaceFans' | 'scentMuzzle' | 'boneRattles'
  | 'bloodChrysalis' | 'echoFist' | 'echoSpindle' | 'echoHerald' | 'shutRift' | 'peelingRift'
  | 'giantIceFooting' | 'pallHem' | 'unburiedArms' | 'jarJackal' | 'jarFalcon' | 'jarApe' | 'jarVizier' | 'reserveCarriage';
export type ArrivalMotif = ReinforcementMotif | 'pennants' | 'tracks' | 'lids' | 'hinges' | 'graveFingers' | 'oozeLobes' | 'batWingbeats'
  | 'slagFissure' | 'myceliumBud' | 'gorerHoof' | 'scabbardDraw' | 'gauntletClasp'
  | 'hobnailMuster' | 'prowlerScrapes' | 'workerGallery' | 'soldierSuture' | 'lanternWings'
  | 'shrikeSlipstream' | 'rookeryDown' | 'cometBrush' | 'miragePleats' | 'lancerVanes' | 'sandFault' | 'spitterSpectacles';
export type QuarryTrackShape =
  | 'splitHoof' | 'ploughedHoof' | 'mixedSpoor' | 'emberScrape' | 'scaleLoop' | 'waterGroove'
  | 'sootPad' | 'rakedPad' | 'draggedPad' | 'longDigits' | 'knuckleGouge' | 'downwash' | 'brokenQuill' | 'ironHeel';

// Stride and drawing size are relative to the moving body's radius. The fade is in seconds.
const quarryTrack = (shape: QuarryTrackShape, stride: number, scale: number, seconds: number, lateral = 0) =>
  ({ kind: 'quarryTrack', shape, stride, scale, seconds, lateral } as const);
export const QUARRY_TRACKS = {
  gorehornHooves: quarryTrack('splitHoof', 1.11, 0.76, 1.05, 0.37),
  gorehornFurrows: quarryTrack('ploughedHoof', 1.3, 0.87, 1.15, 0.41),
  chimeraSpoor: quarryTrack('mixedSpoor', 1.35, 0.92, 1.1),
  chimeraCinders: quarryTrack('emberScrape', 1.35, 0.94, 1.15),
  knuckerScales: quarryTrack('scaleLoop', 1.62, 1.03, 1.05),
  knuckerWake: quarryTrack('waterGroove', 1.85, 1.06, 1.12),
  barghestSoot: quarryTrack('sootPad', 1.38, 0.96, 0.95, 0.35),
  barghestRake: quarryTrack('rakedPad', 1.62, 1.03, 1.06, 0.4),
  barghestDrag: quarryTrack('draggedPad', 1.5, 1.02, 1.15, 0.35),
  wendigoDigits: quarryTrack('longDigits', 1.72, 1.03, 1.05, 0.36),
  wendigoGouges: quarryTrack('knuckleGouge', 1.85, 1.08, 1.14, 0.4),
  rocDownwash: quarryTrack('downwash', 1.85, 1.06, 1.08),
  rocBrokenQuills: quarryTrack('brokenQuill', 1.8, 1.08, 1.16),
  draugrHeel: quarryTrack('ironHeel', 1.35, 0.9, 1.25, 0.45),
};
export type QuarryTrack = keyof typeof QUARRY_TRACKS;

export interface ArrivalDescent {
  lift:number; height:number; width:number; landAt:number;
  haze:string; light:string; thread:string; star:string;
}
export const SWARM_RISES = [
  'brackenLanterns', 'slateShelf', 'drainSlats', 'coalCrust', 'scarabFurrows', 'reliquaryPins', 'bloodRunlets', 'soulWake', 'boneSuture', 'coffinHem', 'nicheTeeth', 'meadowWicks', 'valeCalyx', 'heartwoodBark', 'hollowGills', 'aphidCotton', 'honeydewCells', 'rootFleece'
] as const;
export type SwarmRise = typeof SWARM_RISES[number];
export const swarmHabitatKind = (motif: SwarmRise): string => 'habitat_' + motif;

export type CourtMaterial = 'rose' | 'rime' | 'arc' | 'hunger';
export type RiftArt = { kind: 'court'; material: CourtMaterial; motion: 'threshold' | 'recoil' }
  | { kind: 'rift'; motif: 'cutThreads' | 'tarnish' | 'echo' };

export type ArenaMotion = { kind: 'binding'; material: import('./arenaBindingArt').ArenaBinding; stage: 'bind' | 'break' | 'free' | 'manifest'; worn?:true; upright?:true; raised?:true }
  | { kind: 'grandstand'; stage: 'vault' | 'rally' | 'lower' };
export type WorldMomentProfile =
  | RegaliaArt
  | FrontArt
  | CampaignArt
  | ApparitionArt
  | QuickArt
  | WritArt
  | GateMoment
  | QuayMoment
  | ConvoyArt
  | HuntSignArt
  | RoadRaidArt
  | OutbreakArt
  | RiftworkArt
  | {kind:'odysseyAtlas'; raised:true; witnessGap:number}
  | {kind:'offeringTransfer'}
  | VeilgateArt
  | MonsterEntrance
  | FieldFinishArt
  | CourtFinishArt
  | QuenchArt
  | WildSignArt
  | BossDefeatArt
  | ChartDispatchArt
  | PassageArt
  | StudyArt
  | ArrivalArt
  | ThresholdArt
  | ContractArt
  | FuryArt
  | WayfindingArt
  | WakewayArt
  | FieldBarrier
  | MusterArt
  | AscentArt
  | CallingArt
  | QuestFieldArt
  | OdysseyArt
  | VoyageArt
  | DepthArt
  | CrossingArt
  | EncounterOmenArt
  | CompanyArt
  | ReturnArt
  | SagaArt
  | SutureArt
  | BoneworkArt
  | ChamberArt
  | WarFallArt
  | SeetheArt
  | CourtArt
  | WakeArt
  | DroveArt
  | SpiritArt
  | ClaimArt
  | FoldArt
  | HoldfastArt
  | BoroughArt
  | MarrowMoment
  | ArenaMotion
  | RiftArt
  | { kind: 'frontArrival'; motif: import('./frontArrival').FrontArrival }
  | { kind: 'swarmRise'; motif: SwarmRise }
  | ReturnType<typeof quarryTrack>
  | { kind: 'arrival'; motif: ArrivalMotif; worn?: boolean; entryOpacity?: number; descent?: ArrivalDescent }
  | { kind: 'surface'; movement: SurfaceMotion; material: SurfaceMaterial; reach: number; count: number; lift?: number }
  | { kind: 'sign'; subject: IconSubject; material: BurstMotif; motion: Motion }
  | { kind: 'fleck'; material: BurstMotif; motion: Motion }
  | { kind: 'trail'; material: BurstMotif; motion: Motion }
  | { kind: 'brimstone'; stage: 'fall' | 'shatter' }
  | { kind: 'repulse'; hands:number }
  | { kind: 'surf'; spacing: number }
  | { kind: 'tread'; material: 'mud' | 'shell' | 'amber' }
  | { kind: 'rim'; material: BurstMotif }
  | { kind: 'area'; burst: SkillBurstProfile };

const sign = (subject: IconSubject, material: BurstMotif, motion: Motion): WorldMomentProfile =>
  ({ kind: 'sign', subject, material, motion });
const fleck = (material: BurstMotif, motion: Motion): WorldMomentProfile => ({ kind: 'fleck', material, motion });
const trail = (material: BurstMotif, motion: Motion): WorldMomentProfile => ({ kind: 'trail', material, motion });
const rim = (material: BurstMotif): WorldMomentProfile => ({ kind: 'rim', material });
const area = (motif: BurstMotif, motion: Motion, echo: BurstMotif): WorldMomentProfile =>
  ({ kind: 'area', burst: { motif, motion, echo, count: 5 } });

const surface = (movement: SurfaceMotion, material: SurfaceMaterial, reach: number, count = 5, lift = 0): WorldMomentProfile =>
  ({ kind: 'surface', movement, material, reach, count, lift });

export const WARD_LINK_TRAVEL = 21;

/** Seconds from the latch releasing to the leaf resting, lever settling, or last fragment falling. */
export const DOOR_MOTION_SECONDS = { open: 0.38, broken: 0.52, pull: 0.32 } as const;

/** Signs identify a source, flecks show contact, rims mark tested boundaries and areas show a payload. */
const wornArrival = (motif: ReinforcementMotif) => ({ kind: 'arrival', motif, worn: true } as const);

// Keep the full key type for composable services (object spread drops
// the template-literal index signature for a care mask).
export const WORLD_MOMENTS = Object.assign({
  ...MARROW_MOMENTS,
  ...REGALIA_MOMENTS,
  ...FRONT_MOMENTS,
  ...CAMPAIGN_MOMENTS,
  ...APPARITION_MOMENTS,
  ...QUICK_MOMENTS,
  ...WRIT_MOMENTS,
  ...GATE_MOMENTS,
  ...QUAY_MOMENTS,
  ...CONVOY_MOMENTS,
  ...HUNT_SIGNS,
  ...ROAD_RAID_MOMENTS,
  ...OUTBREAK_MOMENTS,
  ...RIFTWORK_MOMENTS,
  ...SAGA_MOMENTS,
  ...RETURN_MOMENTS,
  ...COMPANY_MOMENTS,
  odyssey_atlas: {kind:'odysseyAtlas', raised:true, witnessGap:23},
  ...ARRIVAL_MOMENTS,
  ...STUDY_MOMENTS,
  offeringTransfer: {kind:'offeringTransfer'},
  ...VEILGATE_MOMENTS,
  ...MONSTER_ENTRANCES,
  ...FIELD_FINISH_MOMENTS,
  ...COURT_FINISH_MOMENTS,
  ...QUENCH_MOMENTS,
  ...WILD_SIGNS,
  ...BOSS_DEFEAT_ART,
  ...DISPATCH_ART,
  ...PASSAGE_MOMENTS,
  ...ASCENT_MOMENTS,
  ...CONTRACT_MOMENTS,
  ...FURY_MOMENTS,
  ...WAYFINDING_MOMENTS,
  ...WAKEWAY_MOMENTS,
  ...FIELD_BARRIERS,
  ...MUSTER_MOMENTS,
  ...CALLING_MOMENTS,
  ...QUEST_FIELD_MOMENTS,
  ...ODYSSEY_MOMENTS,
  ...ODYSSEY_EDGE_ART,
  ...VOYAGE_MOMENTS,
  voyageSailBearing: {kind:'voyage',beat:'sighting',raised:true,bearing:true},
  voyageCourtBearing: {kind:'voyage',beat:'court',raised:true,bearing:true},
  voyageRetreatBearing: {kind:'voyage',beat:'retreat',raised:true,bearing:true},
  ...DEPTH_MOMENTS,
  ...CROSSING_MOMENTS,
  ...OMEN_MOMENTS,
  ...SUTURE_MOMENTS,
  ...BONEWORK_MOMENTS,
  ...CHAMBER_MOMENTS,
  ...WAR_FALL_MOMENTS,
  ...SEETHE_MOMENTS,
  ...COURT_MOMENTS,
  ...WAKE_MOMENTS,
  ...DROVE_MOMENTS,
  ...SPIRIT_MOMENTS,
  ...CLAIM_MOMENTS,
  ...FOLD_MOMENTS,
  ...HOLDFAST_MOMENTS,
  ...BOROUGH_MOMENTS,
  shoreBreak: { kind: 'frontArrival', motif: 'shoreBreak' },
  stormSpindrift: { kind: 'frontArrival', motif: 'stormSpindrift' },
  brineFans: { kind: 'frontArrival', motif: 'brineFans' },
  saltScour: { kind: 'frontArrival', motif: 'saltScour' },
  kelpRoll: { kind: 'frontArrival', motif: 'kelpRoll' },
  wreckSurge: { kind: 'frontArrival', motif: 'wreckSurge' },
  screeSkip: { kind: 'frontArrival', motif: 'screeSkip' },
  rimeSpall: { kind: 'frontArrival', motif: 'rimeSpall' },
  powderFold: { kind: 'frontArrival', motif: 'powderFold' },
  basaltTumble: { kind: 'frontArrival', motif: 'basaltTumble' },
  scrubKindle: { kind: 'frontArrival', motif: 'scrubKindle' },
  cinderStream: { kind: 'frontArrival', motif: 'cinderStream' },
  arteryPulse: { kind: 'frontArrival', motif: 'arteryPulse' },
  gutPleats: { kind: 'frontArrival', motif: 'gutPleats' },
  brackenLanterns: { kind: 'swarmRise', motif: 'brackenLanterns' },
  slateShelf: { kind: 'swarmRise', motif: 'slateShelf' },
  drainSlats: { kind: 'swarmRise', motif: 'drainSlats' },
  coalCrust: { kind: 'swarmRise', motif: 'coalCrust' },
  scarabFurrows: { kind: 'swarmRise', motif: 'scarabFurrows' },
  reliquaryPins: { kind: 'swarmRise', motif: 'reliquaryPins' },
  bloodRunlets: { kind: 'swarmRise', motif: 'bloodRunlets' },
  soulWake: { kind: 'swarmRise', motif: 'soulWake' },
  boneSuture: { kind: 'swarmRise', motif: 'boneSuture' },
  coffinHem: { kind: 'swarmRise', motif: 'coffinHem' },
  nicheTeeth: { kind: 'swarmRise', motif: 'nicheTeeth' },
  meadowWicks: { kind: 'swarmRise', motif: 'meadowWicks' },
  valeCalyx: { kind: 'swarmRise', motif: 'valeCalyx' },
  heartwoodBark: { kind: 'swarmRise', motif: 'heartwoodBark' },
  hollowGills: { kind: 'swarmRise', motif: 'hollowGills' },
  aphidCotton: { kind: 'swarmRise', motif: 'aphidCotton' },
  honeydewCells: { kind: 'swarmRise', motif: 'honeydewCells' },
  rootFleece: { kind: 'swarmRise', motif: 'rootFleece' },
  ...QUARRY_TRACKS,
  // Bodies and encounters.
  ledgeLeap: sign('boot', 'steam', 'out'),
  summoned: sign('rune', 'souls', 'in'),
  pallHem: { kind:'arrival', motif:'pallHem' },
  unburiedArms: { kind:'arrival', motif:'unburiedArms' },
  jarJackal: { kind:'arrival', motif:'jarJackal' },
  jarFalcon: { kind:'arrival', motif:'jarFalcon' },
  jarApe: { kind:'arrival', motif:'jarApe' },
  jarVizier: { kind:'arrival', motif:'jarVizier' },
  reserveCarriage: { kind:'arrival', motif:'reserveCarriage' },
  censerSmoke: { kind:'arrival', motif:'censerSmoke' },
  kegFuse: { kind:'arrival', motif:'kegFuse' },
  seedValves: { kind:'arrival', motif:'seedValves' },
  lancePrisms: { kind:'arrival', motif:'lancePrisms' },
  basaltShards: { kind:'arrival', motif:'basaltShards' },
  fallingBrimstone:{kind:'brimstone',stage:'fall'}, brokenBrimstone:{kind:'brimstone',stage:'shatter'},
  brokenVotive: wornArrival('brokenVotive'),
  goreBrace: wornArrival('goreBrace'),
  calfKick: wornArrival('calfKick'),
  nockedYew: wornArrival('nockedYew'),
  pilgrimSatchel: wornArrival('pilgrimSatchel'),
  heelFurrow: wornArrival('heelFurrow'),
  watchBuckler: wornArrival('watchBuckler'),
  tidalConch: wornArrival('tidalConch'),
  tollSteel: wornArrival('tollSteel'),
  titheBrand: wornArrival('titheBrand'),
  sphinxKeystone: wornArrival('sphinxKeystone'),
  hoardScutes: wornArrival('hoardScutes'),
  rimeShoulders: wornArrival('rimeShoulders'),
  resinLids: wornArrival('resinLids'),
  reedCrook: wornArrival('reedCrook'),
  chiefBuckler: wornArrival('chiefBuckler'),
  hordeHorn: wornArrival('hordeHorn'),
  rimeQuiver: wornArrival('rimeQuiver'),
  graveSpade: wornArrival('graveSpade'),
  graveKnell: wornArrival('graveKnell'),
  spearTassel: wornArrival('spearTassel'),
  spiralHorn: wornArrival('spiralHorn'),
  herdStandard: wornArrival('herdStandard'),
  sootBreath: wornArrival('sootBreath'),
  furnaceRibs: wornArrival('furnaceRibs'),
  pyreThurible: wornArrival('pyreThurible'),
  sowerLamp: wornArrival('sowerLamp'),
  titheScales: wornArrival('titheScales'),
  wickerBeacon: wornArrival('wickerBeacon'),
  lancerBarbs: wornArrival('lancerBarbs'),
  venomBladders: wornArrival('venomBladders'),
  shrillCase: wornArrival('shrillCase'),
  longshotSight: wornArrival('longshotSight'),
  butcherSteel: wornArrival('butcherSteel'),
  howlingHide: wornArrival('howlingHide'),
  rushKnife: wornArrival('rushKnife'),
  raidPennons: wornArrival('raidPennons'),
  ditchShroud: wornArrival('ditchShroud'),
  graveChains: wornArrival('graveChains'),
  briarTangle: wornArrival('briarTangle'),
  hideDrums: wornArrival('hideDrums'),
  impBellows: wornArrival('impBellows'),
  cinderPaws: wornArrival('cinderPaws'),
  lanternGrin: wornArrival('lanternGrin'),
  harvestSheaves: wornArrival('harvestSheaves'),
  tappingPalps: wornArrival('tappingPalps'),
  carapaceFans: wornArrival('carapaceFans'),
  scentMuzzle: wornArrival('scentMuzzle'),
  boneRattles: wornArrival('boneRattles'),
  repellingPalms:{kind:'repulse',hands:6},
  bloodChrysalis:{kind:'arrival',motif:'bloodChrysalis'},shutRift:{kind:'arrival',motif:'shutRift'},peelingRift:{kind:'arrival',motif:'peelingRift'},
  echoFist:{kind:'arrival',motif:'echoFist',entryOpacity:.45},echoSpindle:{kind:'arrival',motif:'echoSpindle',entryOpacity:.45},echoHerald:{kind:'arrival',motif:'echoHerald',entryOpacity:.45},
  giantIceFooting: {kind:'arrival',motif:'giantIceFooting'},
  harvestTendrils: { kind:'arrival', motif:'harvestTendrils' },
  linenPleats: { kind:'arrival', motif:'linenPleats' },
  sunkenOars: { kind:'arrival', motif:'sunkenOars' },
  silkCradle: { kind:'arrival', motif:'silkCradle' },
  ashVents: { kind:'arrival', motif:'ashVents' },
  reedBlind: { kind:'arrival', motif:'reedBlind' },
  riftEnamel: { kind:'arrival', motif:'riftEnamel' },
  warrenBreach: { kind:'arrival', motif:'warrenBreach' },
  hackleFan: { kind:'arrival', motif:'hackleFan' },
  rimeRuff: { kind:'arrival', motif:'rimeRuff' },
  skateCuts: { kind:'arrival', motif:'skateCuts' },
  choirPinions: { kind:'arrival', motif:'choirPinions', descent:{lift:3.3,height:7.2,width:1.18,landAt:.63,
    haze:'rgba(255,229,158,.16)',light:'rgba(255,238,184,.48)',thread:'rgba(255,244,196,.77)',star:'#fff8d7'} },
  reedWake: { kind:'arrival', motif:'reedWake' },
  kilnScutes: { kind:'arrival', motif:'kilnScutes' },
  debtorChain: { kind:'arrival', motif:'debtorChain' },
  foldedDoors: { kind:'arrival', motif:'foldedDoors' },
  edictScroll: { kind:'arrival', motif:'edictScroll' },
  tornHush: { kind:'arrival', motif:'tornHush' },
  siegeChocks: { kind:'arrival', motif:'siegeChocks' },
  titheTallies: { kind:'arrival', motif:'titheTallies' },
  ditchPennants: { kind:'arrival', motif:'pennants' },
  gnasherTracks: { kind:'arrival', motif:'tracks' },
  barrowLids: { kind:'arrival', motif:'lids' },
  snareHinges: { kind:'arrival', motif:'hinges' },
  graveFingers: { kind:'arrival', motif:'graveFingers' },
  oozeShedding: { kind:'arrival', motif:'oozeLobes' },
  slagFissure: { kind:'arrival', motif:'slagFissure' },
  myceliumBud: { kind:'arrival', motif:'myceliumBud' },
  gorerHoof: { kind:'arrival', motif:'gorerHoof' },
  scabbardDraw: { kind:'arrival', motif:'scabbardDraw' },
  gauntletClasp: { kind:'arrival', motif:'gauntletClasp' },
  hobnailMuster: { kind:'arrival', motif:'hobnailMuster' },
  prowlerScrapes: { kind:'arrival', motif:'prowlerScrapes' },
  workerGallery: { kind:'arrival', motif:'workerGallery' },
  soldierSuture: { kind:'arrival', motif:'soldierSuture' },
  lanternWings: { kind:'arrival', motif:'lanternWings' },
  shrikeSlipstream: { kind:'arrival', motif:'shrikeSlipstream' },
  rookeryDown: { kind:'arrival', motif:'rookeryDown' },
  cometBrush: { kind:'arrival', motif:'cometBrush' },
  miragePleats: { kind:'arrival', motif:'miragePleats' },
  lancerVanes: { kind:'arrival', motif:'lancerVanes' },
  sandFault: { kind:'arrival', motif:'sandFault' },
  spitterSpectacles: { kind:'arrival', motif:'spitterSpectacles' },
  batWingbeats: { kind:'arrival', motif:'batWingbeats' },
  healed: sign('cross', 'petals', 'in'),
  formShed: sign('shroud', 'souls', 'out'),
  possess: sign('ghost', 'souls', 'in'),
  shapeshift: sign('paw', 'petals', 'out'),
  respawn: sign('soulClaim', 'rays', 'in'),
  quarryArrives: sign('claws', 'teeth', 'out'),
  warbandMarch: sign('twinPennants', 'blades', 'out'),
  warbandDeparts: sign('twinPennants', 'steam', 'in'),
  encounterOpens: rim('runes'),
  roseThreshold: { kind: 'court', material: 'rose', motion: 'threshold' },
  roseRecoil: { kind: 'court', material: 'rose', motion: 'recoil' },
  rimeThreshold: { kind: 'court', material: 'rime', motion: 'threshold' },
  rimeRecoil: { kind: 'court', material: 'rime', motion: 'recoil' },
  arcThreshold: { kind: 'court', material: 'arc', motion: 'threshold' },
  arcRecoil: { kind: 'court', material: 'arc', motion: 'recoil' },
  hungerThreshold: { kind: 'court', material: 'hunger', motion: 'threshold' },
  hungerRecoil: { kind: 'court', material: 'hunger', motion: 'recoil' },
  veilSpent: { kind: 'rift', motif: 'cutThreads' },
  mirrorSpent: { kind: 'rift', motif: 'tarnish' },
  echoFacets: { kind: 'rift', motif: 'echo' },
  veilDeepens: sign('recedingVeil', 'souls', 'in'),
  veilKnot: sign('web', 'runes', 'out'),
  veilShardLost: fleck('ice', 'in'),
  displacementLeaves: trail('runes', 'in'),
  displacementArrives: fleck('runes', 'out'),
  courtDoor: sign('portal', 'runes', 'out'),
  encounterSeals: sign('portal', 'runes', 'in'),
  extractionArmed: sign('pick', 'sparks', 'in'),
  boroughMuster: sign('house', 'shields', 'in'),
  boroughAssault: sign('horn', 'blades', 'out'),
  passageOpened: sign('portal', 'rays', 'out'),
  burrowDust: fleck('cracks', 'in'),
  burrowWarning: rim('teeth'),
  unhorsed: sign('horse', 'cracks', 'out'),
  beastFlees: sign('paw', 'steam', 'out'),
  messengerEscapes: sign('boot', 'steam', 'in'),
  quarryEscapes: sign('claws', 'steam', 'in'),
  // Terrain and encounter landmarks.
  wellSurface: surface('ripple','chimes',8,2),
  wellDraw: surface('drain','chimes',14,3),
  plinthUncovered: surface('scatter','cracks',20,5),
  ritualWave: surface('inlay','runes',17,3),
  brazierKindled: surface('embers','sparks',11,7),
  plinthSanctified: surface('inlay','rays',18,8),
  ritualCleared: surface('draw','runes',22,3),
  hoardStirs: surface('scatter','facets',16,4),
  scuttlerHoard: surface('scatter','facets',22,7),
  casketStrap: surface('scatter','blades',13,3),
  casketOpens: surface('scatter','teeth',21,5),
  waystoneChip: surface('scatter','facets',12,4),
  waystoneShatters: surface('scatter','facets',25,8),
  rimeChips: surface('scatter','ice',12,3),
  rimeSplinters: surface('scatter','ice',23,7),
  briarSnaps: surface('scatter','thorns',13,4),
  briarSheds: surface('scatter','thorns',24,7),
  bonewaxChips: surface('scatter','boneChips',14,4),
  bonewaxSplits: surface('scatter','boneChips',23,6),
  slagChips: surface('scatter','stoneChips',12,3),
  slagVents: surface('embers','sparks',24,8),
  waystoneGift: surface('inlay','runes',16,4),
  hearthCold: surface('vapor','steam',10,3),
  hearthGift: surface('embers','facets',16,4),
  hearthAmbush: surface('scatter','flame',23,6,22),
  cageLink: surface('scatter','shields',13,3),
  captiveFreed: surface('scatter','chains',19,4),
  captiveLoose: surface('unshackle','chains',45,4),
  carrionTakesFlight: surface('vapor','blades',19,3),
  stillBottled: surface('drain','steam',13,3),
  stillVapor: surface('vapor','steam',14,4,21),
  brewCinder: area('flame', 'out', 'sparks'),
  brewQuicksilver: sign('feather', 'ice', 'out'),
  brewIronbark: sign('shield', 'shields', 'in'),
  bladeHoned: surface('scatter','sparks',16,5,22),
  bladeQuenched: surface('vapor','steam',15,6),
  bladeOiled: surface('draw','flame',15,4,22),
  rackGlint: surface('scatter','blades',12,2,22),
  chalicePaid: surface('draw','blood',15,6),
  chaliceRefused: surface('ripple','blood',8,2),
  chaliceAvatar: surface('vapor','blood',23,7),
  cofferSinks: surface('draw','cracks',17,4),
  cofferSalvaged: surface('scatter','facets',19,5),
  cofferSubmerged: surface('drain','spores',18,3),
  caskShoved: surface('scatter','cracks',11,3),
  kegBursts: area('flame', 'out', 'cracks'),
  bladderBursts: area('spores', 'out', 'teeth'),
  magmaPodBursts: area('flame', 'out', 'sparks'),
  arcCellBursts: area('sparks', 'out', 'rays'),
  bileCystBursts: area('blood', 'out', 'teeth'),
  capacitorCracks: surface('scatter','facets',20,6),
  capacitorTuned: surface('inlay','arcs',16,4),
  leyBoltStrikes: surface('scatter','arcs',12,3),
  timberWedgeSplits: surface('scatter','splinters',21,6),
  boneShackleParts: surface('scatter','chains',20,5),
  slagLadleTips: surface('embers','sparks',21,7),
  deadfallLoosed: surface('scatter','cracks',21,6),
  relicRecovered: surface('inlay','rays',13,4),
  echoRises: surface('vapor','souls',21,5),
  caravanStirs: surface('scatter','cracks',15,4),
  caravanWrecks: surface('scatter','blades',22,7),
  caravanSaved: surface('vapor','petals',16,5),
  mawFeeds: surface('draw','blood',18,4),
  mawDrinks: surface('draw','souls',18,5),
  mawSated: surface('scatter','teeth',20,6),
  pegReleased: surface('scatter','chains',13,3),
  snareTightens: surface('draw','chains',22,4),
  stashLooted: surface('scatter','facets',16,6),
  fissureBegins: sign('fault', 'cracks', 'out'),
  chasmOpens: rim('cracks'),
  chasmSeals: sign('fault', 'cracks', 'in'),
  fractureDiverts: sign('forkFlight', 'cracks', 'out'),
  fractureRift: sign('portal', 'cracks', 'out'),
  fractureFades: sign('fault', 'souls', 'in'),
  floorRupture: area('cracks', 'out', 'teeth'),
  ritualEnds: sign('censer', 'runes', 'in'),
  holdfastFound: sign('towerShield', 'shields', 'out'),
  brazierIgnites: surface('embers','sparks',15,8),
  canopicSealFreed: sign('relic', 'souls', 'out'),
  regentGate: sign('stoneSill', 'rays', 'out'),
  regentRises: sign('crown', 'sparks', 'out'),
  amalgamChampion: sign('ribs', 'teeth', 'out'),
  amalgamRises: sign('marrowPlate', 'blood', 'out'),
  graftTakes: sign('splice', 'blood', 'in'),
  challengeReady: sign('wound', 'blades', 'in'),
  latticeBreak: fleck('rays', 'out'),
  crownBreak: sign('crown', 'cracks', 'out'),
  moraleBreak: sign('brokenShield', 'steam', 'out'),
  ventGutters: fleck('steam', 'in'),
  mireContact: fleck('spores', 'out'),
  scaldContact: fleck('steam', 'out'),
  bloodContact: fleck('blood', 'out'),
  snareContact: sign('web', 'runes', 'in'),
  // Light, hazards and corruption.
  kindle: surface('embers','sparks',12,5),
  fogBank: fleck('steam', 'out'),
  lightTaken: sign('lantern', 'rays', 'in'),
  lightSpent: sign('candle', 'steam', 'in'),
  wellIgnites: surface('vapor', 'rays', 22, 6),
  corruption: sign('nerve', 'spores', 'in'),
  tentacleGround: area('teeth', 'orbit', 'souls'),
  tentacleGraft: sign('tentacle', 'spores', 'out'),
  eldritchBirth: sign('egg', 'teeth', 'out'),
  growthLash: trail('teeth', 'out'),
  thicketBloom: surface('vapor', 'petals', 15, 4),
  thicketMend: trail('petals', 'out'),
  tentacleLash: trail('blood', 'out'),
  mawReels: trail('teeth', 'in'),
  mawBites: sign('maw', 'teeth', 'in'),
  descentTrap: trail('souls', 'out'),
  orbSpring: surface('ripple', 'chimes', 15, 3),
  observerArrives: sign('eye', 'spores', 'out'),
  campfireBanked: surface('vapor', 'steam', 19, 5),
  // Invasions, factions and world bosses.
  demonBreach: sign('demon', 'flame', 'out'),
  demonRain: fleck('flame', 'out'),
  demonGate: sign('portal', 'flame', 'out'),
  kilnBind: { kind: 'binding', material: 'kiln', stage: 'bind' },
  kilnBreak: { kind: 'binding', material: 'kiln', stage: 'break' },
  kilnFree: { kind: 'binding', material: 'kiln', stage: 'free' },
  kilnManifest: { kind: 'binding', material: 'kiln', stage: 'manifest', worn:true, upright:true, raised:true },
  palateBind: { kind: 'binding', material: 'palate', stage: 'bind' },
  palateBreak: { kind: 'binding', material: 'palate', stage: 'break' },
  palateFree: { kind: 'binding', material: 'palate', stage: 'free' },
  palateManifest: { kind: 'binding', material: 'palate', stage: 'manifest', worn:true, upright:true, raised:true },
  fettersBind: { kind: 'binding', material: 'fetters', stage: 'bind' },
  fettersBreak: { kind: 'binding', material: 'fetters', stage: 'break' },
  fettersFree: { kind: 'binding', material: 'fetters', stage: 'free' },
  fettersManifest: { kind: 'binding', material: 'fetters', stage: 'manifest' },
  railVault: { kind: 'grandstand', stage: 'vault' },
  pledgeStandard: { kind: 'grandstand', stage: 'rally' },
  standardLowered: { kind: 'grandstand', stage: 'lower' },
  sealBroken: surface('scatter', 'facets', 38, 7),
  wardFalls: surface('unshackle', 'chains', WARD_LINK_TRAVEL, 6),
  crowdCalled: sign('trumpet', 'chimes', 'out'),
  crusadeMarch: sign('banner', 'rays', 'out'),
  patientZero: sign('plague', 'spores', 'out'),
  winterThrone: sign('rimeCocoon', 'ice', 'out'),
  mycelialCrown: sign('mushroom', 'spores', 'out'),
  deadwake: sign('skull', 'souls', 'out'),
  hauntArrives: sign('ghost', 'souls', 'out'),
  hauntFades: sign('ghost', 'steam', 'in'),
  straying: sign('tollingBell', 'souls', 'in'),
  bellTurns: sign('tollingBell', 'chimes', 'out'),
  thrallTaken: sign('hood', 'chimes', 'in'),
  drove: sign('horns', 'teeth', 'out'),
  quickening: sign('egg', 'cracks', 'out'),
  wisplight: sign('wisp', 'sparks', 'out'),
  wispFreed: sign('wisp', 'souls', 'out'),
  wispKindled: sign('wisp', 'flame', 'in'),
  wispRides: sign('mask', 'souls', 'in'),
  longNight: sign('coffin', 'steam', 'out'),
  migration: sign('paw', 'cracks', 'out'),
  swarming: sign('beetle', 'spores', 'out'),
  brigands: sign('dagger', 'blades', 'out'),
  apparitionFades: sign('paperCrown', 'steam', 'in'),
  wallRises: sign('brick', 'cracks', 'in'),
  wallCrumbles: fleck('cracks', 'out'),
  apparitionArrives: sign('paperCrown', 'souls', 'out'),
  necropolisGate: sign('grave', 'souls', 'out'),
  sanctumGate: sign('portal', 'shields', 'out'),
  // Settlements, travel and recovery.
  writPosted: sign('scoreScroll', 'rays', 'out'),
  musterHorn: sign('horn', 'chimes', 'out'),
  boarding: sign('anchoredEye', 'souls', 'in'),
  wraithsailDock: sign('anchoredEye', 'steam', 'out'),
  reclaimCorpse: sign('soulClaim', 'souls', 'in'),
  treeAwakens: sign('tree', 'rays', 'out'),
  // Combat, summons and contact.
  throngRecruits: sign('ant', 'teeth', 'in'),
  breakingSurf: { kind:'surf', spacing:66 },
  trampled: fleck('cracks', 'out'),
  mudSpatter: { kind:'tread', material:'mud' },
  shellFracture: { kind:'tread', material:'shell' },
  amberPress: { kind:'tread', material:'amber' },
  plyTorn: fleck('blades', 'out'),
  miteFalls: fleck('teeth', 'in'),
  parasiteEjected: sign('leech', 'blood', 'out'),
  grappleHandoff: sign('hand', 'blades', 'in'),
  grappleThrown: sign('fist', 'steam', 'out'),
  grappleSeized: sign('fist', 'teeth', 'in'),
  anchorSet: sign('anchoredEye', 'runes', 'in'),
  reverbStrike: sign('echo', 'chimes', 'out'),
  storm_fire: rim('flame'),
  storm_cold: rim('ice'),
  storm_lightning: rim('sparks'),
  storm_chaos: rim('runes'),
  storm_physical: rim('teeth'),
  ventRelease: area('steam', 'out', 'ice'),
  debtPaid: sign('ledger', 'chimes', 'in'),
  constructRelocated: sign('totem', 'runes', 'in'),
  corpsesRaised: sign('grave', 'cracks', 'out'),
  corpsesGathered: sign('ribs', 'souls', 'in'),
  guardSurge: sign('shield', 'rays', 'out'),
  clutchHatch: sign('egg', 'teeth', 'out'),
  wardBirth: area('shields', 'out', 'rays'),
  decoySwap: sign('masks', 'steam', 'in'),
  constructPlaced: sign('totem', 'cracks', 'in'),
  attuned: sign('tuningFork', 'chimes', 'in'),
  crystalRetuned: sign('prism', 'chimes', 'out'),
  puzzleSolved: sign('prism', 'rays', 'out'),
  collision: fleck('cracks', 'out'),
  timberFalls: fleck('teeth', 'out'),
  regrowth: sign('seed', 'petals', 'out'),
  houndBorn: sign('wolf', 'blood', 'out'),
  summonExpires: sign('shroud', 'souls', 'in'),
  madnessStrike: trail('blades', 'out'),
  // Waypoints, traps and shifting ground.
  waypointBlocked: sign('pylon', 'shields', 'in'),
  waypointAttuned: sign('pylon', 'runes', 'out'),
  ambushSmoke: fleck('steam', 'out'),
  cloudBreak: fleck('steam', 'out'),
  skyFall: sign('feather', 'steam', 'in'),
  cloudDrifts: fleck('steam', 'in'),
  spanBreak: fleck('cracks', 'out'),
  pitFall: sign('void', 'cracks', 'in'),
  padLaunch: sign('boot', 'rays', 'out'),
  graftWithers: sign('splice', 'teeth', 'out'),
  geyserImpact: area('steam', 'out', 'ice'),
  geyserColumn: sign('geyser', 'steam', 'out'),
  ventSink: sign('valve', 'steam', 'in'),
  ventBreach: sign('geyser', 'teeth', 'out'),
  trapRearms: sign('trap', 'teeth', 'in'),
  trapSprings: sign('trap', 'teeth', 'out'),
  floorWarning: rim('cracks'),
  trackEnds: sign('gear', 'cracks', 'in'),
  trackSlams: sign('rollingMonolith', 'cracks', 'out'),
  trackChips: fleck('cracks', 'out'),
  frontDevours: sign('maw', 'spores', 'in'),
  // Casting, harvest and objectives.
  shrineBlessing: sign('chalice', 'rays', 'out'),
  altarAnswers: sign('censer', 'souls', 'out'),
  channelBanks: sign('capacitor', 'runes', 'in'),
  stageBanks: sign('capacitor', 'sparks', 'out'),
  delayedCast: sign('splitHourglass', 'runes', 'out'),
  summonReforms: sign('familiar', 'souls', 'in'),
  harvestBreak: surface('scatter', 'stoneChips', 18, 5),
  oreChips: fleck('sparks', 'out'),
  hollowRevealed: sign('stoneSill', 'cracks', 'out'),
  annexRevealed: sign('stoneSill', 'rays', 'out'),
  fixtureStirs: surface('inlay', 'runes', 12, 4),
  fixtureFilled: surface('vapor', 'rays', 23, 7),
  leyFreed: sign('pylon', 'souls', 'out'),
  offeringFull: surface('draw', 'souls', 19, 6),
  cartWreck: surface('scatter', 'rigging', 25, 8),
  cartDeparts: surface('vapor', 'steam', 12, 3),
  cartArrives: surface('scatter', 'stoneChips', 15, 4),
  reinforcement: sign('banner', 'blades', 'out'),
  spireReinforces: sign('pylon', 'blades', 'out'),
  riftPour: sign('portal', 'teeth', 'out'),
  // Alternate outcomes and shared dispatchers.
  seamDrained: sign('crystal', 'chimes', 'in'),
  seamShattered: sign('crystal', 'cracks', 'out'),
  holdSaved: sign('towerShield', 'rays', 'out'),
  holdLost: sign('brokenShield', 'steam', 'out'),
  commandRecall: sign('whistle', 'chimes', 'in'),
  commandAdvance: sign('target', 'blades', 'in'),
  doorSplinters: fleck('teeth', 'out'),
  doorOpens: fleck('sparks', 'out'),
  doorLatched: sign('gear', 'shields', 'in'),
  doorHourShut: sign('eclipse', 'shields', 'in'),
  doorSealShut: sign('portcullis', 'runes', 'in'),
  trackArms: sign('gear', 'sparks', 'in'),
  trackStops: sign('gear', 'steam', 'in'),
  throngDive: area('blades', 'out', 'teeth'),
  eggBurst: area('spores', 'out', 'teeth'),
  throngSplash: area('teeth', 'out', 'cracks'),
  bountyPaid: sign('ledger', 'rays', 'out'),
  bloodConclave: sign('chalice', 'blood', 'out'),
  coachBurns: sign('horse', 'flame', 'out'),
  nightBroken: sign('coffin', 'rays', 'out'),
  regentDefeated: sign('crown', 'cracks', 'in'),
  swarmWingBreaks: sign('wings', 'teeth', 'out'),
  surgeEchoBreaks: sign('echo', 'sparks', 'out'),
  ratKingRises: sign('rat', 'teeth', 'out'),
  captainFalls: sign('anchoredEye', 'souls', 'out'),
  bossFalls: sign('paperCrown', 'cracks', 'in'),
  amalgamFalls: sign('ribs', 'blood', 'out'),
  altarGems: sign('crystal', 'sparks', 'out'),
  offeringGained: sign('chalice', 'blood', 'in'),
  killReward: sign('relic', 'rays', 'in'),
  puzzleBeat: sign('note', 'chimes', 'out'),
  puzzleListen: sign('note', 'chimes', 'in'),
  puzzleReady: sign('tuningFork', 'runes', 'out'),
  puzzleAnswer: sign('tuningFork', 'chimes', 'in'),
  puzzleFalter: sign('brokenNote', 'cracks', 'out'),
  tempoBeat: sign('drum', 'chimes', 'out'),
  tempoAnswer: sign('drum', 'chimes', 'in'),
  tempoBreak: sign('brokenNote', 'steam', 'in'),
  accordPair: sign('twinPennants', 'chimes', 'in'),
  accordFirst: sign('note', 'runes', 'in'),
  accordLapses: sign('brokenNote', 'chimes', 'in'),
  emberLit: surface('embers', 'flame', 14, 5),
  slideBlocked: surface('scatter', 'ice', 10, 3),
  iceNoCatch: fleck('ice', 'out'),
  iceSlides: fleck('ice', 'out'),
  iceSocket: rim('ice'),
  iceSeated: surface('inlay', 'facets', 15, 4),
  exhumeFind: sign('bone', 'cracks', 'out'),
  exhumeSearch: sign('pick', 'cracks', 'in'),
  boulderReleased: surface('scatter', 'stoneChips', 23, 7),
  abyssBreach: sign('fault', 'souls', 'out'),
  doodadBreak: fleck('cracks', 'out'),
  riftResists: sign('portal', 'teeth', 'in'),
  amberboleHarvest: surface('scatter', 'petals', 16, 6),
  gloomcapHarvest: surface('vapor', 'spores', 18, 7),
  geodeHarvest: surface('scatter', 'facets', 21, 5),
  sunstoneHarvest: surface('scatter', 'rays', 18, 8),
  frostveinHarvest: surface('scatter', 'ice', 20, 6),
  marrowheapHarvest: surface('scatter', 'teeth', 17, 5),
  cinderbloomHarvest: surface('embers', 'flame', 18, 6),
  tideglassHarvest: surface('scatter', 'blades', 19, 5),
  cropstoneHarvest: surface('scatter', 'stoneChips', 16, 7),
  aetherbloomHarvest: surface('vapor', 'petals', 19, 6),
  sporesChips: fleck('spores', 'out'),
  iceChips: fleck('ice', 'out'),
  raysChips: fleck('rays', 'out'),
  teethChips: fleck('teeth', 'out'),
  flameChips: fleck('flame', 'out'),
  puzzleTouch: sign('rune', 'chimes', 'in'),
  trapActuates: sign('gear', 'teeth', 'out'),
  occurrenceOpens: sign('portal', 'runes', 'out'),
  // Combat callouts and skill state transitions.
  strideStrike: sign('spectralStep', 'blades', 'out'),
  addledScramble: sign('spiral', 'sparks', 'orbit'),
  statusCleansed: sign('chalice', 'petals', 'out'),
  afflictionRung: sign('tollingBell', 'chimes', 'out'),
  timeSlips: sign('rewoundDial', 'runes', 'in'),
  guiseBreaks: sign('masks', 'souls', 'out'),
  ledgerCloses: sign('ledger', 'cracks', 'in'),
  hexDrawn: sign('rune', 'souls', 'out'),
  hexSheathed: sign('rune', 'steam', 'in'),
  strobeRests: sign('stone', 'steam', 'in'),
  replenishToggle: sign('grave', 'souls', 'in'),
  commandBalked: sign('brokenNote', 'teeth', 'out'),
  hexLinked: sign('chainReaction', 'runes', 'out'),
  cycleImbued: sign('orbit', 'rays', 'out'),
  crowdEmpowered: sign('horn', 'rays', 'out'),
  lootSnatched: sign('hand', 'sparks', 'in'),
  sympathyEcho: sign('heart', 'chimes', 'in'),
  rootedGain: sign('roots', 'petals', 'in'),
  rootedLost: sign('roots', 'cracks', 'out'),
  embedCollected: sign('crystal', 'sparks', 'in'),
} satisfies Record<string, WorldMomentProfile>, THRESHOLDS);

export type WorldMoment = keyof typeof WORLD_MOMENTS;
export const worldMoment = (kind: WorldMoment): string => 'world:' + kind;
export const trackedGroundMoments = new Set([arrivalKey('pitLord'),seetheKey('alate'),courtKey('coach'),courtKey('estate'),courtKey('audience'),courtKey('wounded'),hallKey('throne'), ...COMMAND_FORMS.map(form=>commandKey('muster',form)), droveKey('reeve'), ...Object.keys(SPIRIT_MOMENTS), ...Object.keys(CLAIM_MOMENTS).filter(id => id.startsWith('claim_'))].map(id => 'world:' + id));

export const wornArrivals = new Set<string>();
/** A carried object can stay upright in the world while its attachment follows the torso. */
/** Small carried objects and lifted debris that must clear overlapping bodies. */
export const raisedWorldMoments = new Set<string>();
/** Temporary body changes follow the pose, under gauges and overhead bars. */
export const bodyWorldMoments = new Set<string>();
export const witnessMomentGaps = new Map<string, number>();
export function witnessMomentPoint(actor: { pos: { x: number; y: number }; radius: number }, facing: number, gap: number) {
  const reach = actor.radius + gap;
  return { x: actor.pos.x + Math.cos(facing)*reach, y: actor.pos.y + Math.sin(facing)*reach };
}
export const uprightWornArrivals = new Set<string>();
export const arrivalBodyReveals = new Map<string,{ floor:number; fullAt:number }>();
export const arrivalDescents = new Map<string,ArrivalDescent>();
for(const [name,art] of Object.entries(WORLD_MOMENTS)) {
  if ('witnessGap' in art && art.witnessGap !== undefined) witnessMomentGaps.set(worldMoment(name as WorldMoment), art.witnessGap);
  if ('bodyReveal' in art && art.bodyReveal) arrivalBodyReveals.set(worldMoment(name as WorldMoment), art.bodyReveal);
  if ('bodyLayer' in art && art.bodyLayer) bodyWorldMoments.add(worldMoment(name as WorldMoment));
  if ('raised' in art && art.raised) raisedWorldMoments.add(worldMoment(name as WorldMoment));
  if ('worn' in art && art.worn) {
    const key = worldMoment(name as WorldMoment);
    wornArrivals.add(key);
    if ('upright' in art && art.upright) uprightWornArrivals.add(key);
  }
  if('descent' in art && art.descent)arrivalDescents.set('world:'+name,art.descent);
}
