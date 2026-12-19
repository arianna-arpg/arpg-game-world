import type { IconSubject } from '../render/skillIconArt';

// Every class earns the same ascending point. Only the Wardrobe changes its finish.
export const LEVEL_FINISHES = {
  dawn: {color:'#ffcf54'},
  lunar: {color:'#94e1ff',name:'Moonrise',description:'A crescent catches the rising point in a silver sky.'},
  petal: {color:'#f494b2',name:'Wild Rose',description:'A spray of rose petals opens beneath the rising point.'},
} as const;
export type LevelFinish=keyof typeof LEVEL_FINISHES;
export function levelFinish(paint?:{levelFinish?:LevelFinish;color?:string}) {
  const device=paint?.levelFinish && Object.prototype.hasOwnProperty.call(LEVEL_FINISHES,paint.levelFinish) ? paint.levelFinish : 'dawn';
  return {device,color:paint?.color??LEVEL_FINISHES[device].color};
}
/** Only discoveries carry class signatures. */
export const ASCENT_SIGNS = {
  warrior: 'axe',
  magician: 'book',
  rogue: 'dagger',
  berserker: 'axes',
  sorcerer: 'orb',
  ranger: 'arrowFan',
  guardian: 'hammer',
  summoner: 'familiar',
  swashbuckler: 'ringingBuckler',
  juggernaut: 'rollingMonolith',
  pyromancer: 'phoenix',
  assassin: 'blades',
  necromancer: 'skull',
  cleric: 'censer',
  tamer: 'paw',
  breaker: 'fault',
  vanguard: 'shield',
  blademaster: 'katana',
  brawler: 'fist',
  sentinel: 'thorns',
  lancer: 'skewerCluster',
  trapper: 'trap',
  warlord: 'banner',
  skald: 'beamedNotes',
  beguiler: 'masks',
  chronomancer: 'clock',
  ascetic: 'flower',
  hivecaller: 'beetle',
  wallwright: 'brick',
  matador: 'horns',
  flagellant: 'bloodline',
  falconer: 'falcon',
  sharper: 'cards',
  firebrand: 'trumpet',
  runeweaver: 'runes',
  resonator: 'tuningFork',
  spellblade: 'spellsteel',
  cryomancer: 'rimeCocoon',
  apothecary: 'roundFlask',
} as const satisfies Record<string,IconSubject>;
export const ASCENT_WARDROBE = ['gold_tint','ember_crown','ember_steps','astral_kin','ember_sigil'] as const;
export const ASCENT_STYLE = {
  level:    {seconds:1.76,radius:33,gap:35,facing:-2.45},
  discover: {seconds:2.40,radius:38,gap:41,facing:-.69},
  cloth:    {seconds:2.15,radius:34,gap:40,facing:-.69},
} as const;
export type AscentClass=keyof typeof ASCENT_SIGNS;
type Garment=typeof ASCENT_WARDROBE[number];
type Reward={stage:'level';device:LevelFinish}|{stage:'discover';device:AscentClass}|{stage:'cloth';device:Garment};
export type AscentStage=Reward['stage'];
export type AscentArt=Reward & {kind:'ascentReward';raised:true;witnessGap:number};
// No discovery sequence is reachable for an initial class. The coverage probe
// verifies both the selection pool and the earned bundle list.
const initial=['warrior','magician','rogue'] as const;
type RewardId=`ascent_level_${LevelFinish}`|`ascent_discover_${Exclude<AscentClass,typeof initial[number]>}`|`ascent_cloth_${Garment}`;
export const ASCENT_MOMENTS={} as Record<RewardId,AscentArt>;
function register(form:Reward) {
  ASCENT_MOMENTS[`ascent_${form.stage}_${form.device}` as RewardId]={
    ...form,kind:'ascentReward',raised:true,witnessGap:ASCENT_STYLE[form.stage].gap,
  };
}
for(const device of Object.keys(ASCENT_SIGNS) as AscentClass[]){
  if(!initial.some(id=>id===device))register({stage:'discover',device});
}
for(const device of Object.keys(LEVEL_FINISHES) as LevelFinish[]) register({stage:'level',device});
for(const device of ASCENT_WARDROBE) register({stage:'cloth',device});
export function ascentKey(stage:AscentStage,id:string):RewardId|undefined {
  const key=`ascent_${stage}_${id}`;
  return key in ASCENT_MOMENTS ? key as RewardId : undefined;
}
