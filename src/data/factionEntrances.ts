import type { EmergeSpec } from '../engine/emerge';

function entry(motion: string, ground: string, life: number, grainColor: string, grains: [number, number] = [3, 6]): EmergeSpec {
  return { motion, ground, life, grainColor, grains, hold: true, voice: false, haze: 0 };
}

export const ENTRY_STYLES = {
  barrowHands: entry('rise','earth',1.28,'#84786b'),
  pitBrand: entry('condense','ash',1.20,'#ee9971'),
  grassBlind: entry('condense','verdure',1.12,'#9ba673'),
  perchBound: entry('drop','earth',.96,'#b29a7c'),
  gourdRoot: entry('rise','earth',1.34,'#927646'),
  broodFlight: entry('drop','canopy',1.20,'#b4b98a',[0,0]),
  packScramble: entry('stir','earth',1.02,'#a18a70'),
  kilnMarch: entry('condense','ash',1.44,'#e6a15d',[2,4]),
  pyreDais: entry('rise','stone',1.72,'#bd8159',[3,5]),
  capstan: entry('condense','ash',1.44,'#a9adc3',[2,4]),
  chainYoke: entry('rise','stone',1.72,'#8e929f',[3,5]),
  carrionHook: entry('condense','ash',1.44,'#be9e8d',[2,4]),
  middenRibs: entry('rise','stone',1.72,'#b18d79',[3,5]),
  turnkey: entry('condense','ash',1.44,'#c2a2d9',[2,4]),
  manyDoors: entry('rise','stone',1.72,'#a188b3',[3,5]),
  writSeal: entry('condense','ash',1.44,'#d7be88',[2,4]),
  lastLectern: entry('rise','stone',1.72,'#a99465',[3,5]),
  muteChime: entry('condense','ash',1.44,'#a8cfc9',[2,4]),
  hushCurtain: entry('rise','stone',1.72,'#809b98',[3,5]),
  drivenWedge: entry('condense','ash',1.44,'#c69d73',[2,4]),
  siegeGantry: entry('rise','stone',1.72,'#a88e73',[3,5]),
  debtAbacus: entry('condense','ash',1.44,'#d6bd70',[2,4]),
  vaultTeeth: entry('rise','stone',1.72,'#ada076',[3,5]),
};
export type EntryArt = keyof typeof ENTRY_STYLES;
export const FACTION_ENTRY_ART: Record<string, EntryArt | undefined> = {
  undead: 'barrowHands',
  demon: 'pitBrand',
  goblin: 'grassBlind',
  beastkin: 'perchBound',
  carven: 'gourdRoot',
  chitin: 'broodFlight',
  gnoll: 'packScramble',
};
