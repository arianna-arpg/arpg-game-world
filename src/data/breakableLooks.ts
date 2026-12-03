import type { LookDef } from '../render/vis/parts';
import type { MonsterDef } from './monsters';

export const BREAKABLE_CLUTTER_LOOKS: Record<string, LookDef> = {
  provision_trunk: {
    parts: [{ kind: 'chest', color: '#7a5634', scale: 1.02, params: { straps: 3 } }],
    shadowScale: 0.95,
  },
  reed_hamper: {
    parts: [
      { kind: 'keg', color: '#9c8248', scale: 0.96 },
      { kind: 'drape', color: '#58783c', scale: 0.62, alpha: 0.8 },
    ],
    banding: 'cross',
  },
  mire_tar_cask: {
    parts: [
      { kind: 'keg', color: '#423834', scale: 0.98 },
      { kind: 'polyps', color: '#7ab058', scale: 0.58 },
    ],
    banding: 'hoops',
  },
  caravan_bale: {
    parts: [
      { kind: 'crateBox', color: '#b89258', scale: 0.98 },
      { kind: 'drape', color: '#8c4432', scale: 0.68, alpha: 0.85 },
    ],
    banding: 'cross',
  },
  frost_supply_sled: {
    parts: [
      { kind: 'chest', color: '#687c8e', scale: 1.04, params: { straps: 2 } },
      { kind: 'drape', color: '#d8f0fc', scale: 0.65, alpha: 0.8 },
    ],
    shadowScale: 1.0,
  },
  banded_ore_skip: {
    parts: [{ kind: 'crateBox', color: '#58626e', scale: 1.02 }],
    banding: 'cross',
    shadowScale: 0.96,
  },
  reliquary_chest: {
    parts: [
      { kind: 'chest', color: '#5e5650', scale: 1.04, params: { straps: 3 } },
      { kind: 'skull', color: '#dcd2ba', scale: 0.36, x: 0.1 },
    ],
    shadowScale: 0.98,
  },
  canopic_urn_stand: {
    parts: [
      { kind: 'keg', color: '#b8ab8e', scale: 0.92 },
      { kind: 'skull', color: '#dfd6be', scale: 0.34 },
    ],
    banding: 'hoops',
  },
  munition_strongbox: {
    parts: [{ kind: 'chest', color: '#463e3c', scale: 1.06, params: { straps: 3, glow: 0.35 } }],
    shadowScale: 1.0,
  },
  waterlogged_cargo: {
    parts: [
      { kind: 'crateBox', color: '#4e5e58', scale: 1.0 },
      { kind: 'polyps', color: '#78b8a8', scale: 0.62 },
    ],
    banding: 'cross',
  },
  gilded_sky_coffer: {
    parts: [{ kind: 'chest', color: '#dfd9cc', scale: 1.04, params: { straps: 2, glow: 0.55 } }],
    shadowScale: 0.98,
  },
};

function makeClutterMonster(
  id: string,
  name: string,
  color: string,
  material: MonsterDef['material'],
  shape: MonsterDef['shape'],
  radius: number,
  life: number,
  loot: string,
  plied = false,
  infrequentTheme?: string,
): MonsterDef {
  return {
    id,
    name,
    color,
    shape,
    radius,
    material,
    look: id,
    base: { life, moveSpeed: 0, armor: plied ? 16 : 0, evasion: 0, mana: 0 },
    skills: [],
    xp: 0,
    drops: 0,
    loot,
    passive: true,
    noNemesis: true,
    noBestiary: true,
    remains: false,
    ...(plied ? { plies: { count: 2 } } : {}),
    ...(infrequentTheme ? { infrequentTheme } : {}),
  };
}

export const BREAKABLE_CLUTTER_MONSTERS: Record<string, MonsterDef> = {
  // Mundane human / natural storage — NO Monster Infrequent theme!
  provision_trunk: makeClutterMonster('provision_trunk', 'Provision Trunk', '#8a623c', 'wood', 'square', 12, 24, 'breakable_strongbox', true),
  reed_hamper: makeClutterMonster('reed_hamper', 'Woven Reed Hamper', '#9c8248', 'wood', 'circle', 11, 20, 'breakable_mundane', false),
  caravan_bale: makeClutterMonster('caravan_bale', 'Corded Caravan Bale', '#b89258', 'cloth', 'square', 12, 22, 'breakable_mundane', false),
  frost_supply_sled: makeClutterMonster('frost_supply_sled', 'Frost-Lashed Supply Sled', '#7890a4', 'wood', 'square', 13, 24, 'breakable_strongbox', true),
  waterlogged_cargo: makeClutterMonster('waterlogged_cargo', 'Waterlogged Cargo-Crate', '#546862', 'wood', 'square', 12, 22, 'breakable_mundane', false),
  // Faction-linked or power-emanating clutter — eligible for thematic MI swaps!
  mire_tar_cask: makeClutterMonster('mire_tar_cask', 'Mire-Tarred Cask', '#483e38', 'wood', 'circle', 12, 22, 'breakable_mundane', false, 'verdant'),
  banded_ore_skip: makeClutterMonster('banded_ore_skip', 'Banded Ore-Skip', '#626c78', 'stone', 'square', 12, 26, 'breakable_strongbox', true, 'goblin'),
  reliquary_chest: makeClutterMonster('reliquary_chest', 'Banded Reliquary Chest', '#6c645c', 'bone', 'square', 12, 24, 'breakable_strongbox', true, 'undead'),
  canopic_urn_stand: makeClutterMonster('canopic_urn_stand', 'Embalming Jar-Stand', '#bfb296', 'stone', 'circle', 11, 20, 'breakable_curio', false, 'undead'),
  munition_strongbox: makeClutterMonster('munition_strongbox', 'Riveted Munition Strongbox', '#524644', 'metal', 'square', 13, 28, 'breakable_strongbox', true, 'bandit'),
  gilded_sky_coffer: makeClutterMonster('gilded_sky_coffer', 'Gilded Sky-Coffer', '#e4dfd2', 'stone', 'square', 12, 24, 'breakable_strongbox', true, 'carven'),
};
