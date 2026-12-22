// ---------------------------------------------------------------------------
// FACTION SETTLEMENT DOCTRINES — `src/data/settlementDoctrines.ts`
//
// Declarative 4-stage settlement lifecycle (`1: foothold -> 2: outpost ->
// 3: stronghold -> 4: apex_seat`) tailored to each faction's authentic biology,
// tactics, and overarching world ambition:
//
//   - Bandits (`bandit_holdfast`): NEVER burrow! Ambush blind -> Toll-palisade
//     & strongbox -> Brigand Stockade -> Surface Outlaw Holdfast Fortress.
//   - Goblins & Trogs (`goblin_underwarren` / `trog_underhall`): Scrap-camp ->
//     Barricade & gnasher pen -> Cavern-Mouth Stronghold (`z = -1` delve) ->
//     Deep Burrowed Under-Warren (`z = -1 / -2` Deep Hoard Vault, collapsible!).
//   - Chitin / Formic (`chitin_megacolony`): Resin scrape -> Chitin spire nest ->
//     Brood Sinkhole (`z = -1`) -> Apex Hive Megacolony (`z = -1 / -2`).
//   - Gnolls (`gnoll_pack_kraal`): NEVER burrow or build masonry castles!
//     Kill-site meat racks -> Rib-bone stake kraal -> Blood-Totem Warcamp
//     (`gnoll_bone_totem` bloodlust aura) -> Great Pack-Kraal Settlement.
//   - Undead (`undead_necropolis`): Risen bone-cairn -> Soul-brazier blightpost ->
//     Exhumed Barrow Crypt (`z = -1` ossuary) -> Blighted Necropolis Citadel.
//   - Freehold / Crusade (`freehold_bastion`): Waywarden picket -> Warded
//     watchpost -> Fortified Garrison Tower -> Walled Bastion (`BastionSite`).
// ---------------------------------------------------------------------------

import type { AffordanceKind } from '../engine/ai/affordances';

export type SettlementStage = 1 | 2 | 3 | 4;

export type LairEntranceKind =
  | 'goblin_warren_mouth'
  | 'trog_underhall_maw'
  | 'chitin_hive_sinkhole'
  | 'ossuary_crypt_stair';

export type WorldWorkKind =
  | 'bandit_palisade_wall'
  | 'bandit_toll_chain'
  | 'goblin_scrap_barricade'
  | 'gnoll_bone_stake'
  | 'gnoll_bone_totem'
  | 'chitin_resin_spire'
  | 'undead_soul_brazier'
  | 'bastion_ward_pylon'
  | 'camp_alarm_gong'
  | 'camp_watch_brazier'
  | 'warren_shoring_prop'
  | 'collapsed_warren_rubble';

export interface StageWorkBlueprint {
  workKind: WorldWorkKind;
  count: number;
  ringRadiusPx: number;
  blocksMove?: boolean;
  destructibleHpMul?: number;
  affordanceKind?: AffordanceKind;
  auraKind?: 'gnoll_bloodlust' | 'bastion_ward' | 'undead_blight';
}

export interface SettlementStageDef {
  stage: SettlementStage;
  title: string;
  stockpileCost: number;
  buildWorkRequired: number;
  smokeIntensity: number;
  hasStashChest?: boolean;
  opensSubterraneanLair?: boolean;
  deepensSubterraneanVault?: boolean;
  works: readonly StageWorkBlueprint[];
}

export interface FactionSettlementDoctrine {
  id: string;
  label: string;
  factions: readonly string[];
  objectiveSummary: string;
  resourceCurrency: 'plunder' | 'salvage' | 'biomass' | 'trophies' | 'corpses' | 'masonry';
  /** True ONLY for subterranean/excavating peoples (Goblins, Trogs, Chitin, Undead Crypts).
   *  Bandits, Gnolls, and Freehold/Crusade NEVER burrow! */
  burrows: boolean;
  lairEntranceKind?: LairEntranceKind;
  lairTileset?: string;
  lairName?: string;
  /** Optional `BiomeField` warp painted onto the chart at Stage 3–4. */
  biomeWarpBiome?: string;
  /** True for civilized/sacred orders whose Stage 3–4 seats establish a warded `BastionSite`. */
  createsBastion?: boolean;
  /** True for hostile Stage-4 apex seats capable of mustering a Siege Host against nearby Bastions. */
  canMusterSiegeHost?: boolean;
  stages: readonly [
    SettlementStageDef,
    SettlementStageDef,
    SettlementStageDef,
    SettlementStageDef,
  ];
}

export const SETTLEMENT_DOCTRINES: Record<string, FactionSettlementDoctrine> = {
  bandit_holdfast: {
    id: 'bandit_holdfast',
    label: 'Outlaw Holdfast Doctrine',
    factions: ['bandit', 'coven'],
    objectiveSummary: 'Plunder & Road-Toll Control (surface timber/stone fortifications; never burrows)',
    resourceCurrency: 'plunder',
    burrows: false,
    canMusterSiegeHost: true,
    stages: [
      {
        stage: 1,
        title: 'Highway Ambush Blind',
        stockpileCost: 0,
        buildWorkRequired: 1,
        smokeIntensity: 0.25,
        works: [
          { workKind: 'camp_watch_brazier', count: 1, ringRadiusPx: 54, affordanceKind: 'watch_brazier' },
        ],
      },
      {
        stage: 2,
        title: 'Toll-Palisade Outpost',
        stockpileCost: 3,
        buildWorkRequired: 2,
        smokeIntensity: 0.5,
        hasStashChest: true,
        works: [
          { workKind: 'bandit_palisade_wall', count: 3, ringRadiusPx: 112, blocksMove: true, destructibleHpMul: 1.1 },
          { workKind: 'bandit_toll_chain', count: 1, ringRadiusPx: 92, blocksMove: true, destructibleHpMul: 0.85 },
          { workKind: 'camp_alarm_gong', count: 1, ringRadiusPx: 64, affordanceKind: 'alarm_gong', destructibleHpMul: 0.7 },
        ],
      },
      {
        stage: 3,
        title: 'Brigand Stockade',
        stockpileCost: 7,
        buildWorkRequired: 3,
        smokeIntensity: 0.75,
        hasStashChest: true,
        works: [
          { workKind: 'bandit_palisade_wall', count: 6, ringRadiusPx: 148, blocksMove: true, destructibleHpMul: 1.35 },
          { workKind: 'camp_watch_brazier', count: 2, ringRadiusPx: 128, affordanceKind: 'watch_brazier' },
          { workKind: 'camp_alarm_gong', count: 1, ringRadiusPx: 68, affordanceKind: 'alarm_gong', destructibleHpMul: 0.8 },
        ],
      },
      {
        stage: 4,
        title: 'Outlaw Holdfast Fortress',
        stockpileCost: 13,
        buildWorkRequired: 4,
        smokeIntensity: 1.0,
        hasStashChest: true,
        works: [
          { workKind: 'bandit_palisade_wall', count: 8, ringRadiusPx: 176, blocksMove: true, destructibleHpMul: 1.65 },
          { workKind: 'bandit_toll_chain', count: 2, ringRadiusPx: 142, blocksMove: true, destructibleHpMul: 1.1 },
          { workKind: 'camp_watch_brazier', count: 3, ringRadiusPx: 152, affordanceKind: 'watch_brazier' },
          { workKind: 'camp_alarm_gong', count: 1, ringRadiusPx: 70, affordanceKind: 'alarm_gong', destructibleHpMul: 1.0 },
        ],
      },
    ],
  },

  goblin_underwarren: {
    id: 'goblin_underwarren',
    label: 'Goblin Under-Warren Doctrine',
    factions: ['goblin'],
    objectiveSummary: 'Hoard Accumulation & Subterranean Warren Excavation (z = -1 / -2)',
    resourceCurrency: 'salvage',
    burrows: true,
    lairEntranceKind: 'goblin_warren_mouth',
    lairTileset: 'cavern',
    lairName: 'Goblin Under-Warren',
    canMusterSiegeHost: true,
    stages: [
      {
        stage: 1,
        title: 'Scrap-Picker Foothold',
        stockpileCost: 0,
        buildWorkRequired: 1,
        smokeIntensity: 0.3,
        works: [
          { workKind: 'goblin_scrap_barricade', count: 2, ringRadiusPx: 88, blocksMove: true, destructibleHpMul: 0.75 },
        ],
      },
      {
        stage: 2,
        title: 'Gnasher-Pen Outpost',
        stockpileCost: 3,
        buildWorkRequired: 2,
        smokeIntensity: 0.55,
        hasStashChest: true,
        works: [
          { workKind: 'goblin_scrap_barricade', count: 4, ringRadiusPx: 118, blocksMove: true, destructibleHpMul: 0.9 },
          { workKind: 'camp_alarm_gong', count: 1, ringRadiusPx: 62, affordanceKind: 'alarm_gong', destructibleHpMul: 0.65 },
        ],
      },
      {
        stage: 3,
        title: 'Cavern-Mouth Stronghold',
        stockpileCost: 7,
        buildWorkRequired: 3,
        smokeIntensity: 0.8,
        hasStashChest: true,
        opensSubterraneanLair: true,
        works: [
          { workKind: 'goblin_scrap_barricade', count: 5, ringRadiusPx: 142, blocksMove: true, destructibleHpMul: 1.1 },
          { workKind: 'warren_shoring_prop', count: 1, ringRadiusPx: 38, destructibleHpMul: 1.15 },
          { workKind: 'camp_alarm_gong', count: 1, ringRadiusPx: 68, affordanceKind: 'alarm_gong', destructibleHpMul: 0.75 },
        ],
      },
      {
        stage: 4,
        title: 'Deep Burrowed Under-Warren',
        stockpileCost: 13,
        buildWorkRequired: 4,
        smokeIntensity: 1.0,
        hasStashChest: true,
        opensSubterraneanLair: true,
        deepensSubterraneanVault: true,
        works: [
          { workKind: 'goblin_scrap_barricade', count: 7, ringRadiusPx: 164, blocksMove: true, destructibleHpMul: 1.3 },
          { workKind: 'warren_shoring_prop', count: 2, ringRadiusPx: 42, destructibleHpMul: 1.25 },
          { workKind: 'camp_watch_brazier', count: 2, ringRadiusPx: 124, affordanceKind: 'watch_brazier' },
          { workKind: 'camp_alarm_gong', count: 1, ringRadiusPx: 72, affordanceKind: 'alarm_gong', destructibleHpMul: 0.9 },
        ],
      },
    ],
  },

  trog_underhall: {
    id: 'trog_underhall',
    label: 'Subterranean Underhall Doctrine',
    factions: ['carven', 'chattel'],
    objectiveSummary: 'Deep Stone Delving & Subterranean Maw Excavation',
    resourceCurrency: 'salvage',
    burrows: true,
    lairEntranceKind: 'trog_underhall_maw',
    lairTileset: 'cavern',
    lairName: 'Carven Underhall',
    canMusterSiegeHost: true,
    stages: [
      {
        stage: 1,
        title: 'Breach Quarry Camp',
        stockpileCost: 0,
        buildWorkRequired: 1,
        smokeIntensity: 0.25,
        works: [
          { workKind: 'goblin_scrap_barricade', count: 2, ringRadiusPx: 92, blocksMove: true, destructibleHpMul: 1.0 },
        ],
      },
      {
        stage: 2,
        title: 'Shored Delve Outpost',
        stockpileCost: 3,
        buildWorkRequired: 2,
        smokeIntensity: 0.45,
        hasStashChest: true,
        works: [
          { workKind: 'goblin_scrap_barricade', count: 4, ringRadiusPx: 122, blocksMove: true, destructibleHpMul: 1.15 },
          { workKind: 'camp_alarm_gong', count: 1, ringRadiusPx: 64, affordanceKind: 'alarm_gong', destructibleHpMul: 0.8 },
        ],
      },
      {
        stage: 3,
        title: 'Sunken Maw Stronghold',
        stockpileCost: 7,
        buildWorkRequired: 3,
        smokeIntensity: 0.7,
        hasStashChest: true,
        opensSubterraneanLair: true,
        works: [
          { workKind: 'goblin_scrap_barricade', count: 5, ringRadiusPx: 146, blocksMove: true, destructibleHpMul: 1.3 },
          { workKind: 'warren_shoring_prop', count: 1, ringRadiusPx: 40, destructibleHpMul: 1.3 },
        ],
      },
      {
        stage: 4,
        title: 'Deep Underhall Seat',
        stockpileCost: 13,
        buildWorkRequired: 4,
        smokeIntensity: 0.9,
        hasStashChest: true,
        opensSubterraneanLair: true,
        deepensSubterraneanVault: true,
        works: [
          { workKind: 'goblin_scrap_barricade', count: 6, ringRadiusPx: 168, blocksMove: true, destructibleHpMul: 1.5 },
          { workKind: 'warren_shoring_prop', count: 2, ringRadiusPx: 44, destructibleHpMul: 1.4 },
        ],
      },
    ],
  },

  chitin_megacolony: {
    id: 'chitin_megacolony',
    label: 'Chitin Brood-Colony Doctrine',
    factions: ['chitin', 'formic', 'coilborn'],
    objectiveSummary: 'Biomass Harvest, Resin Terraforming & Subterranean Brood Galleries',
    resourceCurrency: 'biomass',
    burrows: true,
    lairEntranceKind: 'chitin_hive_sinkhole',
    lairTileset: 'formicary',
    lairName: 'Brood Sinkhole',
    biomeWarpBiome: 'mire',
    canMusterSiegeHost: true,
    stages: [
      {
        stage: 1,
        title: 'Resin Nest-Scrape',
        stockpileCost: 0,
        buildWorkRequired: 1,
        smokeIntensity: 0.15,
        works: [
          { workKind: 'chitin_resin_spire', count: 1, ringRadiusPx: 68, blocksMove: true, destructibleHpMul: 0.9 },
        ],
      },
      {
        stage: 2,
        title: 'Chitin Spire Mound',
        stockpileCost: 3,
        buildWorkRequired: 2,
        smokeIntensity: 0.35,
        works: [
          { workKind: 'chitin_resin_spire', count: 3, ringRadiusPx: 112, blocksMove: true, destructibleHpMul: 1.1 },
        ],
      },
      {
        stage: 3,
        title: 'Brood Sinkhole Stronghold',
        stockpileCost: 7,
        buildWorkRequired: 3,
        smokeIntensity: 0.55,
        opensSubterraneanLair: true,
        works: [
          { workKind: 'chitin_resin_spire', count: 5, ringRadiusPx: 142, blocksMove: true, destructibleHpMul: 1.3 },
          { workKind: 'warren_shoring_prop', count: 1, ringRadiusPx: 38, destructibleHpMul: 1.1 },
        ],
      },
      {
        stage: 4,
        title: 'Apex Hive Megacolony',
        stockpileCost: 13,
        buildWorkRequired: 4,
        smokeIntensity: 0.75,
        hasStashChest: true,
        opensSubterraneanLair: true,
        deepensSubterraneanVault: true,
        works: [
          { workKind: 'chitin_resin_spire', count: 7, ringRadiusPx: 168, blocksMove: true, destructibleHpMul: 1.5 },
          { workKind: 'warren_shoring_prop', count: 2, ringRadiusPx: 42, destructibleHpMul: 1.25 },
        ],
      },
    ],
  },

  gnoll_pack_kraal: {
    id: 'gnoll_pack_kraal',
    label: 'Gnoll Blood-Kraal Doctrine',
    factions: ['gnoll', 'beastkin', 'jotun'],
    objectiveSummary: 'Hunt Supremacy & Blood-Trophy Dominion (surface bone kraals & totems; never burrows)',
    resourceCurrency: 'trophies',
    burrows: false,
    canMusterSiegeHost: true,
    stages: [
      {
        stage: 1,
        title: 'Kill-Site Butcher Camp',
        stockpileCost: 0,
        buildWorkRequired: 1,
        smokeIntensity: 0.35,
        works: [
          { workKind: 'gnoll_bone_stake', count: 2, ringRadiusPx: 84, blocksMove: true, destructibleHpMul: 0.85 },
        ],
      },
      {
        stage: 2,
        title: 'Rib-Bone Stake Kraal',
        stockpileCost: 3,
        buildWorkRequired: 2,
        smokeIntensity: 0.6,
        works: [
          { workKind: 'gnoll_bone_stake', count: 4, ringRadiusPx: 118, blocksMove: true, destructibleHpMul: 1.0 },
          { workKind: 'camp_alarm_gong', count: 1, ringRadiusPx: 60, affordanceKind: 'alarm_gong', destructibleHpMul: 0.8 },
        ],
      },
      {
        stage: 3,
        title: 'Blood-Totem Warcamp',
        stockpileCost: 7,
        buildWorkRequired: 3,
        smokeIntensity: 0.85,
        hasStashChest: true,
        works: [
          { workKind: 'gnoll_bone_stake', count: 5, ringRadiusPx: 146, blocksMove: true, destructibleHpMul: 1.15 },
          { workKind: 'gnoll_bone_totem', count: 1, ringRadiusPx: 46, affordanceKind: 'totem_seat', auraKind: 'gnoll_bloodlust', destructibleHpMul: 1.35 },
          { workKind: 'camp_alarm_gong', count: 1, ringRadiusPx: 68, affordanceKind: 'alarm_gong', destructibleHpMul: 0.9 },
        ],
      },
      {
        stage: 4,
        title: 'Great Pack-Kraal Settlement',
        stockpileCost: 13,
        buildWorkRequired: 4,
        smokeIntensity: 1.0,
        hasStashChest: true,
        works: [
          { workKind: 'gnoll_bone_stake', count: 7, ringRadiusPx: 172, blocksMove: true, destructibleHpMul: 1.3 },
          { workKind: 'gnoll_bone_totem', count: 2, ringRadiusPx: 58, affordanceKind: 'totem_seat', auraKind: 'gnoll_bloodlust', destructibleHpMul: 1.5 },
          { workKind: 'camp_watch_brazier', count: 2, ringRadiusPx: 132, affordanceKind: 'watch_brazier' },
          { workKind: 'camp_alarm_gong', count: 1, ringRadiusPx: 72, affordanceKind: 'alarm_gong', destructibleHpMul: 1.0 },
        ],
      },
    ],
  },

  undead_necropolis: {
    id: 'undead_necropolis',
    label: 'Deadwake Necropolis Doctrine',
    factions: ['undead', 'marrowdrawn', 'plague', 'nightkin', 'sarcophate', 'gloamborn', 'umbral'],
    objectiveSummary: 'Corpse Exhumation, Blight Spreading & Ossuary Crypt Delving',
    resourceCurrency: 'corpses',
    burrows: true,
    lairEntranceKind: 'ossuary_crypt_stair',
    lairTileset: 'catacombs',
    lairName: 'Exhumed Ossuary Crypt',
    biomeWarpBiome: 'graveyard',
    canMusterSiegeHost: true,
    stages: [
      {
        stage: 1,
        title: 'Risen Bone-Cairn',
        stockpileCost: 0,
        buildWorkRequired: 1,
        smokeIntensity: 0.2,
        works: [
          { workKind: 'undead_soul_brazier', count: 1, ringRadiusPx: 62, affordanceKind: 'totem_seat', auraKind: 'undead_blight', destructibleHpMul: 0.9 },
        ],
      },
      {
        stage: 2,
        title: 'Soul-Brazier Blightpost',
        stockpileCost: 3,
        buildWorkRequired: 2,
        smokeIntensity: 0.45,
        works: [
          { workKind: 'undead_soul_brazier', count: 2, ringRadiusPx: 96, affordanceKind: 'totem_seat', auraKind: 'undead_blight', destructibleHpMul: 1.1 },
          { workKind: 'gnoll_bone_stake', count: 3, ringRadiusPx: 122, blocksMove: true, destructibleHpMul: 1.0 },
        ],
      },
      {
        stage: 3,
        title: 'Exhumed Barrow Crypt',
        stockpileCost: 7,
        buildWorkRequired: 3,
        smokeIntensity: 0.7,
        hasStashChest: true,
        opensSubterraneanLair: true,
        works: [
          { workKind: 'undead_soul_brazier', count: 3, ringRadiusPx: 124, affordanceKind: 'totem_seat', auraKind: 'undead_blight', destructibleHpMul: 1.25 },
          { workKind: 'gnoll_bone_stake', count: 5, ringRadiusPx: 148, blocksMove: true, destructibleHpMul: 1.15 },
          { workKind: 'warren_shoring_prop', count: 1, ringRadiusPx: 40, destructibleHpMul: 1.2 },
        ],
      },
      {
        stage: 4,
        title: 'Blighted Necropolis Citadel',
        stockpileCost: 13,
        buildWorkRequired: 4,
        smokeIntensity: 0.95,
        hasStashChest: true,
        opensSubterraneanLair: true,
        deepensSubterraneanVault: true,
        works: [
          { workKind: 'undead_soul_brazier', count: 4, ringRadiusPx: 142, affordanceKind: 'totem_seat', auraKind: 'undead_blight', destructibleHpMul: 1.45 },
          { workKind: 'gnoll_bone_stake', count: 7, ringRadiusPx: 172, blocksMove: true, destructibleHpMul: 1.3 },
          { workKind: 'warren_shoring_prop', count: 2, ringRadiusPx: 44, destructibleHpMul: 1.35 },
        ],
      },
    ],
  },

  freehold_bastion: {
    id: 'freehold_bastion',
    label: 'Freehold & Crusade Bastion Doctrine',
    factions: ['freehold', 'crusade', 'seraphic', 'hollowborn', 'wax'],
    objectiveSummary: 'Order, Road Protection & Warded Sanctuary Bastions',
    resourceCurrency: 'masonry',
    burrows: false,
    createsBastion: true,
    canMusterSiegeHost: false,
    stages: [
      {
        stage: 1,
        title: 'Waywarden Picket',
        stockpileCost: 0,
        buildWorkRequired: 1,
        smokeIntensity: 0.25,
        works: [
          { workKind: 'camp_watch_brazier', count: 1, ringRadiusPx: 60, affordanceKind: 'watch_brazier' },
        ],
      },
      {
        stage: 2,
        title: 'Warded Watchpost',
        stockpileCost: 3,
        buildWorkRequired: 2,
        smokeIntensity: 0.45,
        works: [
          { workKind: 'bandit_palisade_wall', count: 3, ringRadiusPx: 116, blocksMove: true, destructibleHpMul: 1.25 },
          { workKind: 'bastion_ward_pylon', count: 1, ringRadiusPx: 72, affordanceKind: 'ward_pylon', auraKind: 'bastion_ward', destructibleHpMul: 1.4 },
          { workKind: 'camp_watch_brazier', count: 2, ringRadiusPx: 108, affordanceKind: 'watch_brazier' },
        ],
      },
      {
        stage: 3,
        title: 'Fortified Garrison Tower',
        stockpileCost: 7,
        buildWorkRequired: 3,
        smokeIntensity: 0.65,
        works: [
          { workKind: 'bandit_palisade_wall', count: 5, ringRadiusPx: 146, blocksMove: true, destructibleHpMul: 1.45 },
          { workKind: 'bastion_ward_pylon', count: 2, ringRadiusPx: 88, affordanceKind: 'ward_pylon', auraKind: 'bastion_ward', destructibleHpMul: 1.6 },
          { workKind: 'camp_alarm_gong', count: 1, ringRadiusPx: 64, affordanceKind: 'alarm_gong', destructibleHpMul: 1.0 },
        ],
      },
      {
        stage: 4,
        title: 'Walled Bastion Settlement',
        stockpileCost: 13,
        buildWorkRequired: 4,
        smokeIntensity: 0.85,
        works: [
          { workKind: 'bandit_palisade_wall', count: 7, ringRadiusPx: 174, blocksMove: true, destructibleHpMul: 1.75 },
          { workKind: 'bastion_ward_pylon', count: 3, ringRadiusPx: 104, affordanceKind: 'ward_pylon', auraKind: 'bastion_ward', destructibleHpMul: 1.85 },
          { workKind: 'camp_watch_brazier', count: 3, ringRadiusPx: 152, affordanceKind: 'watch_brazier' },
          { workKind: 'camp_alarm_gong', count: 1, ringRadiusPx: 68, affordanceKind: 'alarm_gong', destructibleHpMul: 1.1 },
        ],
      },
    ],
  },
};

const DOCTRINE_BY_FACTION = new Map<string, FactionSettlementDoctrine>();
for (const doc of Object.values(SETTLEMENT_DOCTRINES)) {
  for (let i = 0; i < doc.factions.length; i++) {
    DOCTRINE_BY_FACTION.set(doc.factions[i], doc);
  }
}

export function settlementDoctrineForFaction(faction: string | undefined): FactionSettlementDoctrine | undefined {
  return faction ? DOCTRINE_BY_FACTION.get(faction) : undefined;
}
