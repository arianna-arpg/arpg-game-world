// ---------------------------------------------------------------------------
// PHYSICAL WORLD WORKS & DYNAMIC MULTI-Z LAIR SIDEZONES — `src/engine/worldWorks.ts`
//
// Registers physical faction fortifications, totems, gongs, ward-pylons,
// shoring timbers, and runtime-excavated subterranean lair entrances
// (`goblin_warren_mouth`, `trog_underhall_maw`, `chitin_hive_sinkhole`,
// `ossuary_crypt_stair`) into Hollow Wake's `DoodadRule` and `SIDEZONES`
// registries so any Radiant faction excavation opens a genuine walk-in
// `z = -1` (and `z = -2`) subterranean stratum.
// ---------------------------------------------------------------------------

import { registerSidezone } from '../data/sidezones';
import type { LairEntranceKind, WorldWorkKind } from '../data/settlementDoctrines';
import { registerDoodadRule } from './levelgen';
import { mod, type Modifier } from './stats';
import { mintCave } from './worldgen';

export interface WorldWorkMeta {
  kind: WorldWorkKind;
  label: string;
  color: string;
  radius: number;
  blocksMove: boolean;
  destructible: boolean;
}

export const WORLD_WORK_META: Record<WorldWorkKind, WorldWorkMeta> = {
  bandit_palisade_wall: {
    kind: 'bandit_palisade_wall',
    label: 'Brigand Palisade',
    color: '#8c643b',
    radius: 24,
    blocksMove: true,
    destructible: true,
  },
  bandit_toll_chain: {
    kind: 'bandit_toll_chain',
    label: 'Highway Toll-Chain',
    color: '#7a7672',
    radius: 20,
    blocksMove: true,
    destructible: true,
  },
  goblin_scrap_barricade: {
    kind: 'goblin_scrap_barricade',
    label: 'Goblin Scrap-Barricade',
    color: '#7c6a46',
    radius: 22,
    blocksMove: true,
    destructible: true,
  },
  gnoll_bone_stake: {
    kind: 'gnoll_bone_stake',
    label: 'Rib-Bone Stake Wall',
    color: '#cfc3a8',
    radius: 22,
    blocksMove: true,
    destructible: true,
  },
  gnoll_bone_totem: {
    kind: 'gnoll_bone_totem',
    label: 'Blood-Trophy Totem',
    color: '#c94836',
    radius: 20,
    blocksMove: true,
    destructible: true,
  },
  chitin_resin_spire: {
    kind: 'chitin_resin_spire',
    label: 'Chitin Resin Spire',
    color: '#7ca24c',
    radius: 24,
    blocksMove: true,
    destructible: true,
  },
  undead_soul_brazier: {
    kind: 'undead_soul_brazier',
    label: 'Necrotic Soul-Brazier',
    color: '#6ec4a8',
    radius: 18,
    blocksMove: true,
    destructible: true,
  },
  bastion_ward_pylon: {
    kind: 'bastion_ward_pylon',
    label: 'Sanctuary Ward-Pylon',
    color: '#7ed8f0',
    radius: 22,
    blocksMove: true,
    destructible: true,
  },
  camp_alarm_gong: {
    kind: 'camp_alarm_gong',
    label: 'Warband Alarm Gong',
    color: '#d89b40',
    radius: 18,
    blocksMove: true,
    destructible: true,
  },
  camp_watch_brazier: {
    kind: 'camp_watch_brazier',
    label: 'Watch Brazier',
    color: '#e89a48',
    radius: 16,
    blocksMove: false,
    destructible: false,
  },
  warren_shoring_prop: {
    kind: 'warren_shoring_prop',
    label: 'Warren Shoring Timbers',
    color: '#9a7346',
    radius: 20,
    blocksMove: true,
    destructible: true,
  },
  collapsed_warren_rubble: {
    kind: 'collapsed_warren_rubble',
    label: 'Collapsed Warren Rubble',
    color: '#5c554c',
    radius: 28,
    blocksMove: true,
    destructible: false,
  },
};

export const GNOLL_TOTEM_AURA_MODS: Modifier[] = [
  mod('damage', 'increased', 0.16),
  mod('attackSpeed', 'increased', 0.12),
];

export const UNDEAD_BRAZIER_AURA_MODS: Modifier[] = [
  mod('damageTaken', 'more', -0.12),
  mod('damage', 'increased', 0.12),
];

let registered = false;

/** Idempotently register all physical `WorldWork` doodad rules and dynamic
 *  `LairEntranceKind` subterranean sidezones (`z = -1` / `z = -2`). */
export function ensureWorldWorksRegistered(): void {
  if (registered) return;
  registered = true;

  for (const meta of Object.values(WORLD_WORK_META)) {
    registerDoodadRule(meta.kind, {
      overlap: 'inert',
      blocksMove: meta.blocksMove,
      blocksShot: false,
      blocksSight: false,
      fell: false,
    });
  }

  const entranceKinds: LairEntranceKind[] = [
    'goblin_warren_mouth',
    'trog_underhall_maw',
    'chitin_hive_sinkhole',
    'ossuary_crypt_stair',
  ];
  for (let i = 0; i < entranceKinds.length; i++) {
    registerDoodadRule(entranceKinds[i], { overlap: 'trigger', spacing: 26 });
  }

  registerSidezone({
    kind: 'goblin_warren_mouth',
    dwell: 0.55,
    ledgerOnEnter: 'warren_entered',
    mint: ({ parent, seed, id }) => mintCave(parent, seed, id, 'cavern', {
      name: 'the Goblin Under-Warren',
      objective: { kind: 'clear' },
    }),
  });

  registerSidezone({
    kind: 'trog_underhall_maw',
    dwell: 0.55,
    ledgerOnEnter: 'underhall_entered',
    mint: ({ parent, seed, id }) => mintCave(parent, seed, id, 'cavern', {
      name: 'the Carven Underhall',
      objective: { kind: 'clear' },
    }),
  });

  registerSidezone({
    kind: 'chitin_hive_sinkhole',
    dwell: 0.55,
    ledgerOnEnter: 'brood_sinkhole_entered',
    mint: ({ parent, seed, id }) => mintCave(parent, seed, id, 'formicary', {
      name: 'the Brood Sinkhole',
      objective: { kind: 'clear' },
    }),
  });

  registerSidezone({
    kind: 'ossuary_crypt_stair',
    dwell: 0.6,
    ledgerOnEnter: 'ossuary_crypt_entered',
    mint: ({ parent, seed, id }) => mintCave(parent, seed, id, 'catacombs', {
      rollVariant: true,
      name: 'the Exhumed Ossuary',
      objective: { kind: 'clear' },
    }),
  });
}

// Register at module load so levelgen, sidezones, and seamless fixtures recognize every kind immediately.
ensureWorldWorksRegistered();
