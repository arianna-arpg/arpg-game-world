import type { ItemCategory } from '../engine/items';
import { tollPalette } from './holdfastArt';

// A barrier describes the thing holding a road or refusing an item. The
// simulation owns the decision. Both local and remote painters get the key.
export const EXIT_INKS = {
  ...tollPalette, broken:'#f07d55', besieged:'#ed5650', fallen:'#f39250',
  rift:'#b995ff', bounty:'#ffe2a2', coils:'#85d8aa', boss:'#ff7954',
  procession:'#ffcb75', seal:'#c7a28e',
};
export type ExitBarrier = keyof typeof EXIT_INKS;
export const ROAD_HOLDERS = new Map<string, ExitBarrier>([
  ['bountyPassage','bounty'], ['worldboss','coils'],
]);
const gear = '#b5cfe2';
const equipment = {
  helmet:gear, chest:gear, gloves:gear, boots:gear, legs:gear, belt:gear,
  amulet:gear, ring:gear, weapon:gear, offhand:gear, quiver:gear, relic:gear, gem:gear,
} satisfies Record<ItemCategory,string>;
export const PACK_INKS = {
  ...equipment,
  skill:'#6fcafa', support:'#9cee93', rough:'#b997f6', preformed:'#ffb575',
};
export type PackBarrier = keyof typeof PACK_INKS;
export type PackAction = 'spill'|'refuse'|'bounce'|'manual';
export type FieldBarrier = {kind:'fieldBarrier'; raised:true} & (
  {action:'road'; device:ExitBarrier} | {action:PackAction; device:PackBarrier});
type Key = `barrier_${ExitBarrier}` | `pack_${PackAction}_${PackBarrier}`;
export const FIELD_BARRIERS = {} as Record<Key,FieldBarrier>;
for (const device of Object.keys(EXIT_INKS) as ExitBarrier[])
  FIELD_BARRIERS[`barrier_${device}`] = {kind:'fieldBarrier',raised:true,action:'road',device};
for (const device of Object.keys(PACK_INKS) as PackBarrier[])
  for (const action of ['spill','refuse','bounce','manual'] as const)
    FIELD_BARRIERS[`pack_${action}_${device}`] = {kind:'fieldBarrier',raised:true,action,device};
