import { EXPEDITION_FINISH_SECONDS } from './expeditionFinish';

/** Seconds from the killing blow to the last visible trace, independent of loot and XP. */
export const KEEPER_FINISH_SECONDS = {
  ...EXPEDITION_FINISH_SECONDS,
  dryRosette: 2.4,
  silentManual: 2.35,
  coldFirebox: 2.25,
  stillVentricle: 2.25,
  unquietCrown: 2.45,
  ashScutes: 2.45,
  foldedPrayer: 2.1,
  hornfall: 2.05,
  lastRime: 2.45,
  vacantCowl: 2.35,
  tidalRecoil: 2.25,
  finalRap: 2.15,
  slackDrive: 2.3,
  lostPinions: 2.45,
  spentCrop: 2.4,
  shellVapour: 2.3,
  tawnyBlink: 2.05,
  middenCrown: 2.2,
  blindWatch: 2.2,
  drainedThroat: 2.6,
  sealedGaster: 2.2,
  fadingBait: 2.55,
  sootyMantle: 2.25,
  fallingSyzygy: 2.55,
  spentSquall: 2.45,
} as const;
export type KeeperFinish = keyof typeof KEEPER_FINISH_SECONDS;
export const isKeeperFinish = (form?:string): form is KeeperFinish =>
  form !== undefined && Object.prototype.hasOwnProperty.call(KEEPER_FINISH_SECONDS,form);
