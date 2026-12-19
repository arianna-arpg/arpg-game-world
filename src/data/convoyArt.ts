import type { LookDef } from '../render/vis/parts';

export const CONVOY_LOADS = {
  freight: { look:'procession_freight', cloth:'#ba9359', fold:'#705839', hem:'#e1c79a' },
  relief: { look:'procession_relief', cloth:'#728f96', fold:'#3e585f', hem:'#e6ddbc' },
  colors: { look:'procession_colors', cloth:'#a44741', fold:'#642e32', hem:'#efca89' },
} as const;
export type ConvoyLoad = keyof typeof CONVOY_LOADS;
export function convoyLoad(value:unknown):ConvoyLoad {
  return typeof value==='string' && Object.hasOwn(CONVOY_LOADS,value) ? value as ConvoyLoad : 'freight';
}
export type ConvoyBeat = 'depart'|'wreck'|'deliver'|'repeat'|'lossBearing';
export const CONVOY_SECONDS = {depart:1.55,wreck:2.45,deliver:2.15,repeat:2.15,lossBearing:1.75,raid:1.75} as const;
export const ROAD_COVERS = ['cutthroat','bruiser','fusilier','grenadier','matchlock','brush'] as const;
export type RoadCover = typeof ROAD_COVERS[number];
export const ROBBER_COVER:Readonly<Record<string,RoadCover|undefined>> = {
  bandit_cutthroat:'cutthroat', bandit_bruiser:'bruiser', bandit_fusilier:'fusilier',
  bandit_grenadier:'grenadier', bandit_matchlock:'matchlock',
};
export type ConvoyArt = {kind:'wagonLoad';load:ConvoyLoad;beat:ConvoyBeat}|{kind:'roadCover';cover:RoadCover;worn:boolean};
export const convoyKey = (load:ConvoyLoad,beat:ConvoyBeat) => `convoy_${load}_${beat}` as const;
export const coverKey = (cover:RoadCover) => `convoy_raid_${cover}` as const;
const beats:ConvoyBeat[]=['depart','wreck','deliver','repeat','lossBearing'];
const loads=Object.keys(CONVOY_LOADS) as ConvoyLoad[];
export const waitingWagon = (load:ConvoyLoad) => CONVOY_LOADS[load].look+'_waiting';
export const CONVOY_LOOKS:Record<string,LookDef> = Object.fromEntries(loads.flatMap(load=>[true,false].map(waiting=>[
  waiting?waitingWagon(load):CONVOY_LOADS[load].look,
  {parts:[{kind:'convoyWagon',params:{load,waiting}}],untargetableAlpha:1,shadowScale:1.12},
])));
export const carriesRoadCover = (cover:RoadCover) => cover==='fusilier'||cover==='matchlock';
export const CONVOY_MOMENTS=Object.fromEntries([
  ...loads.flatMap(load=>beats.map(beat=>[convoyKey(load,beat),{kind:'wagonLoad',load,beat}] as const)),
  ...ROAD_COVERS.map(cover=>[coverKey(cover),{kind:'roadCover',cover,worn:carriesRoadCover(cover)}] as const),
]) as Record<ReturnType<typeof convoyKey>|ReturnType<typeof coverKey>,ConvoyArt>;
