// ---------------------------------------------------------------------------
// ITEM AFFIX EXPANSION — high-craft itemization gamut across seven pillars.
//
// Built via the shared `fam()` ladder generator from `itemaffixes.ts` so every
// continuous family inherits best-first tier breaks, negative-top downward
// sign ordering, Magic-only Exquisite ceilings, and Reliquary baseline scaling.
// Discrete whole-point chase ladders (Maximum Resistances) use explicit integer
// percentage steps (+1% / +2% / Magic-only Exquisite +3%) following the
// `mi_abyssal_teeming` quanta convention.
//
// Pillars:
//   I.   Hybrid Architecture (local paired defenses, defense+pool, dual-triad
//        attributes, Two-Stone dual elemental resistances)
//   II.  Asymmetric Damage Dice, Variance & Apex Criticals (min/max split dice,
//        damageSpread, highRollWindow, overcritChance, Magic-only chase lines)
//   III. Carried Orbits, Munitions & Missing Archetype Damage Lanes (satellite,
//        aurora, guardian, creeper, song, storm, tether, curse, companion,
//        munition, warcry, reloadSpeed, finalRoundDamage)
//   IV.  Ward Wardrobe, Maximum Resistance Ceilings & Exotic Defenses
//   V.   Ailment Mastery, DoT Leech, Slayer Axes & Combat Geometry
//   VI.  Minion Court, Constructs, Ground Pickups, Conditions & Overcap Gauges
//   VII. Reactive Procs, World Registers (Sinter & Gloamwood), Undead MI &
//        Account Reliquary Expansion
// ---------------------------------------------------------------------------

import {
  DEFENSE_KINDS, ITEM_CFG,
  type AffixDef, type AffixKind, type ModLineDef,
} from '../engine/items';
import type { ConditionId, ModKind, SkillTag } from '../engine/stats';
import { procStat } from './procs';
import './satellites';
import './auroras';
import './guardians';
import './creepers';
import './orbs';
import './remnants';
import './sympathies';
import './affixProcs';

export interface ExpansionFamOpts {
  id: string;
  kind: AffixKind;
  names: string[];
  stat?: string;
  modKind?: ModKind;
  tags?: SkillTag[];
  when?: ConditionId;
  local?: boolean;
  lines?: ModLineDef[];
  top: number | number[];
  floor?: number;
  count?: number;
  weight?: number;
  baseTags?: string[];
  excludeTags?: string[];
  exquisite?: boolean;
  magicOnly?: boolean;
  themes?: string[];
  maxIlvl?: number;
}

export type FamBuilder = (o: ExpansionFamOpts) => AffixDef;

export interface AffixExpansionBundle {
  prefixes: AffixDef[];
  suffixes: AffixDef[];
  relicPrefixes: AffixDef[];
  relicSuffixes: AffixDef[];
}

const CASTER = 'caster';
const MARTIAL = 'martial';
const RANGER = 'ranger';
const SUMMONER = 'summoner';
const DEFENSE = 'defense';
const SUSTAIN = 'sustain';

const RELIC_TAGS = ['relic'];

/** THE SINTER REGISTER — Foundry / Smelter / Slagworks hybrid words. Thin
 *  natural world weight (12) keeps them rare wild finds while cache/forge
 *  tables can force them directly via `LootEntry.withFamily`. */
export const SINTER_AFFIX_FAMILIES: readonly string[] = [
  'sinter_slag', 'quenched_edge', 'cinder_draft',
];

/** THE GLOAMWOOD REGISTER — Fen / Lantern-mire / Twilight Canopy hybrid words.
 *  Thin natural world weight (12), cache-forceable via `withFamily`. */
export const GLOAMWOOD_AFFIX_FAMILIES: readonly string[] = [
  'gloam_shroud', 'lantern_ward', 'nightjar_step',
];

/** Build a discrete +1% / +2% / Magic-Exquisite +3% Maximum Resistance suffix. */
function maxResSuffix(
  id: string,
  stat: string,
  names: string[],
  tags: string[],
  weight: number,
): AffixDef {
  const topIlvl = ITEM_CFG.tierBreaks[Math.max(0, ITEM_CFG.tierBreaks.length - 2)];
  const midIlvl = Math.max(12, Math.round(topIlvl * 0.55));
  return {
    id,
    family: id,
    kind: 'suffix',
    names,
    themes: [DEFENSE],
    tags,
    weight,
    lines: [{ stat, kind: 'flat' }],
    tiers: [
      {
        ilvl: topIlvl + ITEM_CFG.exquisite.ilvlPad,
        ranges: [[0.03, 0.03]],
        weight: Math.round(100 * ITEM_CFG.exquisite.weightFrac),
        magicOnly: true,
      },
      {
        ilvl: topIlvl,
        ranges: [[0.02, 0.02]],
        weight: 70,
      },
      {
        ilvl: midIlvl,
        ranges: [[0.01, 0.01]],
        weight: 100,
      },
    ],
  };
}

export function buildAffixExpansion(fam: FamBuilder): AffixExpansionBundle {
  // =========================================================================
  // PREFIXES — Pools, Local Hybrid Defenses, Asymmetric Dice, Build Lanes
  // =========================================================================
  const prefixes: AffixDef[] = [
    // --- PILLAR I: Paired Local Defense % Hybrids --------------------------
    fam({
      id: 'hybrid_armor_es', kind: 'prefix', themes: [DEFENSE, CASTER],
      names: ['Sanctified', "Templar's", 'Cloistered'],
      lines: [
        { stat: DEFENSE_KINDS.armor.stat, kind: 'increased', local: true },
        { stat: DEFENSE_KINDS.energyShield.stat, kind: 'increased', local: true },
      ],
      top: 0.42, floor: 0.2, count: 4,
      baseTags: ['armor', 'energyShield'], weight: 45,
    }),
    fam({
      id: 'hybrid_evasion_es', kind: 'prefix', themes: [DEFENSE, CASTER, RANGER],
      names: ['Wraithwoven', 'Shadowsilk', 'Veiled'],
      lines: [
        { stat: DEFENSE_KINDS.evasion.stat, kind: 'increased', local: true },
        { stat: DEFENSE_KINDS.energyShield.stat, kind: 'increased', local: true },
      ],
      top: 0.42, floor: 0.2, count: 4,
      baseTags: ['evasion', 'energyShield'], weight: 45,
    }),
    fam({
      id: 'hybrid_armor_poise', kind: 'prefix', themes: [DEFENSE, MARTIAL],
      names: ['Anvil-Set', 'Buttressed', 'Lead-Lined'],
      lines: [
        { stat: DEFENSE_KINDS.armor.stat, kind: 'increased', local: true },
        { stat: DEFENSE_KINDS.poise.stat, kind: 'increased', local: true },
      ],
      top: [0.42, 0.34], floor: 0.2, count: 4,
      baseTags: ['armor', 'poise'], weight: 40,
    }),
    fam({
      id: 'hybrid_evasion_insight', kind: 'prefix', themes: [DEFENSE, RANGER],
      names: ['Keen-Sighted', 'Hawk-Woven', 'Uncanny'],
      lines: [
        { stat: DEFENSE_KINDS.evasion.stat, kind: 'increased', local: true },
        { stat: DEFENSE_KINDS.insight.stat, kind: 'increased', local: true },
      ],
      top: [0.42, 0.34], floor: 0.2, count: 4,
      baseTags: ['evasion', 'insight'], weight: 40,
    }),

    // --- PILLAR I: Local Defense % + Flat Pool Hybrids ---------------------
    fam({
      id: 'hybrid_armor_life', kind: 'prefix', themes: [DEFENSE, SUSTAIN],
      names: ["Beetle's", 'Carapaced', 'Hardshelled'],
      lines: [
        { stat: DEFENSE_KINDS.armor.stat, kind: 'increased', local: true },
        { stat: 'life', kind: 'flat' },
      ],
      top: [0.38, 34], floor: 0.2, count: 4,
      baseTags: ['armor'], weight: 50,
    }),
    fam({
      id: 'hybrid_evasion_life', kind: 'prefix', themes: [DEFENSE, RANGER],
      names: ["Panther's", 'Lithe', 'Sinewed'],
      lines: [
        { stat: DEFENSE_KINDS.evasion.stat, kind: 'increased', local: true },
        { stat: 'life', kind: 'flat' },
      ],
      top: [0.38, 34], floor: 0.2, count: 4,
      baseTags: ['evasion'], weight: 50,
    }),
    fam({
      id: 'hybrid_es_mana', kind: 'prefix', themes: [DEFENSE, CASTER],
      names: ["Seraph's", 'Luminous', 'Hymnal'],
      lines: [
        { stat: DEFENSE_KINDS.energyShield.stat, kind: 'increased', local: true },
        { stat: 'mana', kind: 'flat' },
      ],
      top: [0.38, 28], floor: 0.2, count: 4,
      baseTags: ['energyShield'], weight: 50,
    }),

    // --- PILLAR II: Asymmetric Damage-Die Prefixes -------------------------
    fam({
      id: 'max_lightning', kind: 'prefix', themes: [CASTER, MARTIAL],
      names: ['Tempest-Crowned', 'Fulminant', 'Arcing', 'Crackling'],
      stat: 'addedMax_lightning', top: 32, floor: 0.15, count: 5,
      baseTags: ['weapon', 'gloves', 'jewelry'], weight: 50,
    }),
    fam({
      id: 'min_physical', kind: 'prefix', themes: [MARTIAL, RANGER],
      names: ['Weighted', 'Plumb-True', 'Ballasted'],
      stat: 'addedMin_physical', top: 11, floor: 0.2, count: 4,
      baseTags: ['weapon', 'gloves', 'ring', 'amulet'], weight: 50,
    }),
    fam({
      id: 'max_fire', kind: 'prefix', themes: [CASTER, MARTIAL],
      names: ['Conflagrant', 'Bellows-Fed', 'Flaring'],
      stat: 'addedMax_fire', top: 26, floor: 0.18, count: 4,
      baseTags: ['weapon', 'gloves', 'jewelry'], weight: 45,
    }),
    fam({
      id: 'min_cold', kind: 'prefix', themes: [CASTER, RANGER],
      names: ['Glacier-Hearted', 'Permafrost', 'Hard-Frozen'],
      stat: 'addedMin_cold', top: 12, floor: 0.2, count: 4,
      baseTags: ['weapon', 'gloves', 'jewelry'], weight: 45,
    }),

    // --- PILLAR III: Missing Build-Archetype Damage Lanes ------------------
    fam({
      id: 'dmg_satellite', kind: 'prefix', themes: [CASTER],
      names: ['Orbital', 'Celestial', 'Circling'],
      stat: 'damage', modKind: 'increased', tags: ['satellite'],
      top: 0.36, floor: 0.22, count: 4,
      baseTags: ['ring', 'amulet', 'helmet'], weight: 45,
    }),
    fam({
      id: 'dmg_aurora', kind: 'prefix', themes: [CASTER],
      names: ['Boreal', 'Coronal', 'Shimmering'],
      stat: 'damage', modKind: 'increased', tags: ['aurora'],
      top: 0.36, floor: 0.22, count: 4,
      baseTags: ['ring', 'amulet', 'chest'], weight: 45,
    }),
    fam({
      id: 'dmg_song', kind: 'prefix', themes: [CASTER],
      names: ['Resonant', 'Choral', "Cantor's"],
      stat: 'damage', modKind: 'increased', tags: ['song'],
      top: 0.36, floor: 0.22, count: 4,
      baseTags: ['amulet', 'helmet', 'chest'], weight: 40,
    }),
    fam({
      id: 'dmg_storm', kind: 'prefix', themes: [CASTER],
      names: ["Squallcaller's", 'Cyclonic', 'Barometric'],
      stat: 'damage', modKind: 'increased', tags: ['storm'],
      top: 0.36, floor: 0.22, count: 4,
      baseTags: ['amulet', 'ring', 'helmet'], weight: 45,
    }),
    fam({
      id: 'dmg_tether', kind: 'prefix', themes: [CASTER],
      names: ["Siphoner's", 'Binding', 'Leashed'],
      stat: 'tetherDamage', modKind: 'increased',
      top: 0.38, floor: 0.22, count: 4,
      baseTags: ['amulet', 'ring', 'gloves'], weight: 40,
    }),
    fam({
      id: 'dmg_curse', kind: 'prefix', themes: [CASTER],
      names: ['Maledict', "Hexweaver's", 'Anathema'],
      stat: 'damage', modKind: 'increased', tags: ['curse'],
      top: 0.36, floor: 0.22, count: 4,
      baseTags: ['amulet', 'ring', 'helmet'], weight: 40,
    }),
    fam({
      id: 'dmg_companion', kind: 'prefix', themes: [SUMMONER, RANGER],
      names: ["Packmaster's", "Kennel-Lord's", "Houndmaster's"],
      stat: 'damage', modKind: 'increased', tags: ['companion'],
      top: 0.36, floor: 0.22, count: 4,
      baseTags: ['amulet', 'helmet', 'gloves', 'belt'], weight: 45,
    }),
    fam({
      id: 'dmg_munition', kind: 'prefix', themes: [RANGER, MARTIAL],
      names: ["Gunner's", "Fusilier's", 'Powder-Marked'],
      stat: 'damage', modKind: 'increased', tags: ['munition'],
      top: 0.36, floor: 0.22, count: 4,
      baseTags: ['gloves', 'belt', 'ring', 'amulet'], weight: 40,
    }),
    fam({
      id: 'dmg_warcry', kind: 'prefix', themes: [MARTIAL],
      names: ["Bellower's", "Herald's", 'Iron-Lunged'],
      stat: 'damage', modKind: 'increased', tags: ['warcry'],
      top: 0.38, floor: 0.22, count: 4,
      baseTags: ['helmet', 'chest', 'belt', 'amulet'], weight: 40,
    }),

    // --- PILLAR IV: Ward Gain & Exotic Mitigation Prefixes -----------------
    fam({
      id: 'ward_gain', kind: 'prefix', themes: [DEFENSE, CASTER],
      names: ["Abjurer's", 'Aegis-Wrought', 'Sigil-Sealed'],
      stat: 'wardGain', modKind: 'increased',
      top: 0.36, floor: 0.22, count: 4,
      baseTags: ['helmet', 'chest', 'amulet', 'belt'], weight: 45,
    }),
    fam({
      id: 'stagger_frac', kind: 'prefix', themes: [DEFENSE],
      names: ['Delayed', 'Deferred-Pain', 'Stoic'],
      stat: 'staggerFrac', top: 0.16, floor: 0.35, count: 3,
      baseTags: ['chest', 'belt', 'legs'], weight: 32,
    }),
    fam({
      id: 'flat_hit_dr', kind: 'prefix', themes: [DEFENSE],
      names: ['Calloused', 'Iron-Rimmed', 'Hard-Faced'],
      stat: 'flatHitReduction', top: 9, floor: 0.2, count: 4,
      baseTags: ['chest', 'helmet', 'legs', 'armor'], weight: 45,
    }),

    // --- PILLAR V: Ailment Potency, Slayer & Geometry Prefixes -------------
    fam({
      id: 'ailment_magnitude', kind: 'prefix', themes: [CASTER, MARTIAL, RANGER],
      names: ['Virulent', 'Festering', 'Corrosive'],
      stat: 'statusMagnitude', modKind: 'increased',
      top: 0.32, floor: 0.22, count: 4,
      baseTags: ['weapon', 'gloves', 'amulet', 'ring'], weight: 50,
    }),
    fam({
      id: 'slayer_regicide', kind: 'prefix', themes: [MARTIAL, CASTER, RANGER],
      names: ["Kingslayer's", "Crown-Breaker's", 'Regicidal'],
      stat: 'regicide', top: 0.22, floor: 0.3, count: 4,
      baseTags: ['weapon', 'amulet', 'helmet', 'ring'], weight: 38,
    }),
    fam({
      id: 'slayer_giantsbane', kind: 'prefix', themes: [MARTIAL, RANGER],
      names: ["Titan-Feller's", 'Giantsbane', "Colossus-Render's"],
      stat: 'giantsbane', top: 0.24, floor: 0.3, count: 4,
      baseTags: ['weapon', 'gloves', 'belt'], weight: 36,
    }),
    fam({
      id: 'proximity_damage', kind: 'prefix', themes: [MARTIAL, RANGER],
      names: ['Point-Blank', 'Close-Quarter', "Scrapper's"],
      stat: 'proximityDamage', top: 0.22, floor: 0.3, count: 4,
      baseTags: ['chest', 'gloves', 'belt'], weight: 38,
    }),
    fam({
      id: 'far_shot', kind: 'prefix', themes: [RANGER, CASTER],
      names: ['Long-Sighted', "Sharpshooter's", 'Horizon-Drawn'],
      stat: 'farShotDamage', top: 0.24, floor: 0.3, count: 4,
      baseTags: ['gloves', 'helmet', 'amulet', 'ring'], weight: 38,
    }),
    fam({
      id: 'poise_breaker', kind: 'prefix', themes: [MARTIAL],
      names: ['Staggering', "Bell-Ringer's", 'Jarring'],
      stat: 'poiseDamage', modKind: 'increased',
      top: 0.35, floor: 0.25, count: 4,
      baseTags: ['weapon', 'gloves', 'belt'], weight: 45,
    }),

    // --- PILLAR VI: Summoner Tribute, Pack & Overcap Gauge Prefixes --------
    fam({
      id: 'minion_leech_owner', kind: 'prefix', themes: [SUMMONER, SUSTAIN],
      names: ['Soul-Taxing', 'Tribute-Fed', "Tithe-Master's"],
      stat: 'minionLeechToOwner', top: 0.025, floor: 0.35, count: 3,
      baseTags: ['amulet', 'ring', 'helmet'], weight: 32,
    }),
    fam({
      id: 'minion_death_power', kind: 'prefix', themes: [SUMMONER],
      names: ['Volatile-Brood', "Pyre-Thrall's", "Martyr-Keeper's"],
      stat: 'minionDeathEffectPower', modKind: 'increased',
      top: 0.45, floor: 0.25, count: 4,
      baseTags: ['helmet', 'amulet', 'chest'], weight: 32,
    }),
    fam({
      id: 'gauge_minion_pack', kind: 'prefix', themes: [SUMMONER],
      names: ['Horde-Crowned', 'Swarm-Backed'],
      lines: [{ stat: 'damage', kind: 'increased', gauge: 'minions' }],
      top: 0.03, floor: 0.5, count: 2,
      baseTags: ['helmet', 'amulet'], weight: 28,
    }),
    fam({
      id: 'gauge_solitary', kind: 'prefix', themes: [MARTIAL, RANGER, CASTER],
      names: ["Lone-Wolf's", 'Solitary', 'Unaccompanied'],
      lines: [{ stat: 'damage', kind: 'more', gauge: 'solitary' }],
      top: 0.12, floor: 0.4, count: 3,
      baseTags: ['chest', 'amulet', 'ring'], weight: 30,
    }),
    fam({
      id: 'overcap_fire_dmg', kind: 'prefix', themes: [CASTER, MARTIAL, DEFENSE],
      names: ['Furnace-Hearted', 'Kiln-Fed'],
      lines: [{ stat: 'damage', kind: 'increased', tags: ['fire'], gauge: 'overcap5:fire' }],
      top: 0.04, floor: 0.5, count: 2,
      baseTags: ['amulet', 'ring', 'belt', 'chest'], weight: 26,
    }),
    fam({
      id: 'overcap_cold_dmg', kind: 'prefix', themes: [CASTER, RANGER, DEFENSE],
      names: ['Rime-Hearted', 'Glacier-Fed'],
      lines: [{ stat: 'damage', kind: 'increased', tags: ['cold'], gauge: 'overcap5:cold' }],
      top: 0.04, floor: 0.5, count: 2,
      baseTags: ['amulet', 'ring', 'belt', 'chest'], weight: 26,
    }),
    fam({
      id: 'overcap_lightning_dmg', kind: 'prefix', themes: [CASTER, DEFENSE],
      names: ['Dynamo-Hearted', 'Coil-Fed'],
      lines: [{ stat: 'damage', kind: 'increased', tags: ['lightning'], gauge: 'overcap5:lightning' }],
      top: 0.04, floor: 0.5, count: 2,
      baseTags: ['amulet', 'ring', 'belt', 'chest'], weight: 26,
    }),

    // --- PILLAR VII: Magic-Only Forgebound & World Registers ---------------
    fam({
      id: 'proc_forgebound', kind: 'prefix', themes: [MARTIAL, SUMMONER],
      names: ['Forgebound', 'Blade-Conscripting'],
      stat: procStat('forge_weapon'), top: 0.22, floor: 0.4, count: 3,
      magicOnly: true, exquisite: false,
      baseTags: ['gloves', 'amulet', 'ring'], weight: 22,
    }),

    // THE SINTER REGISTER (prefixes)
    fam({
      id: 'sinter_slag', kind: 'prefix', themes: [DEFENSE],
      names: ['Slag-Welded', 'Crucible-Cast', 'Clinker-Clad'],
      lines: [
        { stat: DEFENSE_KINDS.armor.stat, kind: 'flat', local: true },
        { stat: 'fireRes', kind: 'flat' },
      ],
      top: [105, 0.18], floor: 0.2, count: 4,
      baseTags: ['chest', 'helmet', 'gloves', 'boots'], weight: 12,
    }),
    fam({
      id: 'quenched_edge', kind: 'prefix', themes: [MARTIAL, CASTER],
      names: ['Oil-Quenched', 'White-Hot', 'Bellows-Born'],
      lines: [
        { stat: 'addedMin_fire', kind: 'flat' },
        { stat: 'addedMax_fire', kind: 'flat' },
        { stat: 'firePen', kind: 'flat' },
      ],
      top: [8, 18, 0.08], floor: 0.25, count: 4,
      baseTags: ['gloves', 'ring', 'amulet'], weight: 12,
    }),

    // THE GLOAMWOOD REGISTER (prefixes)
    fam({
      id: 'gloam_shroud', kind: 'prefix', themes: [DEFENSE, RANGER],
      names: ['Gloam-Woven', 'Fen-Spun', 'Mire-Cloaked'],
      lines: [
        { stat: DEFENSE_KINDS.evasion.stat, kind: 'flat', local: true },
        { stat: 'chaosRes', kind: 'flat' },
      ],
      top: [88, 0.16], floor: 0.2, count: 4,
      baseTags: ['chest', 'helmet', 'legs', 'boots'], weight: 12,
    }),
    fam({
      id: 'lantern_ward', kind: 'prefix', themes: [CASTER, DEFENSE],
      names: ['Wick-Blessed', 'Tallow-Sealed', 'Lantern-Sworn'],
      lines: [
        { stat: 'wardGain', kind: 'increased' },
        { stat: 'manaRegen', kind: 'flat' },
      ],
      top: [0.26, 2.6], floor: 0.25, count: 4,
      baseTags: ['helmet', 'amulet', 'belt'], weight: 12,
    }),
  ];

  // =========================================================================
  // SUFFIXES — Dual Triads, Two-Stones, Max Res, Variance, Mastery & Procs
  // =========================================================================
  const suffixes: AffixDef[] = [
    // --- PILLAR I: Dual-Triad Attribute Suffixes ---------------------------
    fam({
      id: 'attr_str_prw', kind: 'suffix', themes: [MARTIAL],
      names: ['of the Gladiator', 'of the Pit-Fighter', 'of Brawn and Edge'],
      lines: [{ stat: 'strength', kind: 'flat' }, { stat: 'prowess', kind: 'flat' }],
      top: 14, floor: 0.22, count: 4,
      baseTags: ['jewelry', 'gloves', 'belt', 'helmet'], weight: 45,
    }),
    fam({
      id: 'attr_dex_fin', kind: 'suffix', themes: [RANGER, MARTIAL],
      names: ['of the Duelist', 'of the Blade-Dancer', 'of Poise and Touch'],
      lines: [{ stat: 'dexterity', kind: 'flat' }, { stat: 'finesse', kind: 'flat' }],
      top: 14, floor: 0.22, count: 4,
      baseTags: ['jewelry', 'gloves', 'boots'], weight: 45,
    }),
    fam({
      id: 'attr_int_wis', kind: 'suffix', themes: [CASTER],
      names: ['of the Archivist', 'of the Savant', 'of Lore and Wit'],
      lines: [{ stat: 'intelligence', kind: 'flat' }, { stat: 'wisdom', kind: 'flat' }],
      top: 14, floor: 0.22, count: 4,
      baseTags: ['jewelry', 'helmet', 'chest'], weight: 45,
    }),
    fam({
      id: 'attr_for_vit', kind: 'suffix', themes: [DEFENSE, SUSTAIN],
      names: ['of the Oakheart', 'of the Bastion', 'of Marrow and Grit'],
      lines: [{ stat: 'fortitude', kind: 'flat' }, { stat: 'vitality', kind: 'flat' }],
      top: 14, floor: 0.22, count: 4,
      baseTags: ['jewelry', 'chest', 'belt', 'legs'], weight: 45,
    }),
    fam({
      id: 'attr_cha_wil', kind: 'suffix', themes: [SUMMONER, CASTER],
      names: ['of the Prelate', 'of the Sovereign', 'of Voice and Will'],
      lines: [{ stat: 'charisma', kind: 'flat' }, { stat: 'willpower', kind: 'flat' }],
      top: 14, floor: 0.22, count: 4,
      baseTags: ['jewelry', 'helmet', 'amulet'], weight: 45,
    }),

    // --- PILLAR I: Dual Elemental Resistance ("Two-Stone") Suffixes --------
    fam({
      id: 'res_fire_cold', kind: 'suffix', themes: [DEFENSE],
      names: ['of Hearth and Rime', 'of Thaw', 'of Tempered Ice'],
      lines: [{ stat: 'fireRes', kind: 'flat' }, { stat: 'coldRes', kind: 'flat' }],
      top: 0.24, floor: 0.22, count: 4,
      baseTags: ['armour', 'jewelry'], weight: 55,
    }),
    fam({
      id: 'res_fire_lightning', kind: 'suffix', themes: [DEFENSE],
      names: ['of Forge and Storm', 'of Fulgarite', 'of Cinder-Spark'],
      lines: [{ stat: 'fireRes', kind: 'flat' }, { stat: 'lightningRes', kind: 'flat' }],
      top: 0.24, floor: 0.22, count: 4,
      baseTags: ['armour', 'jewelry'], weight: 55,
    }),
    fam({
      id: 'res_cold_lightning', kind: 'suffix', themes: [DEFENSE],
      names: ['of Squall and Sleet', 'of Hailstorm', 'of Rime-Spark'],
      lines: [{ stat: 'coldRes', kind: 'flat' }, { stat: 'lightningRes', kind: 'flat' }],
      top: 0.24, floor: 0.22, count: 4,
      baseTags: ['armour', 'jewelry'], weight: 55,
    }),

    // --- PILLAR II: Variance, Jackpots & Apex Critical Suffixes ------------
    fam({
      id: 'dice_spread', kind: 'suffix', themes: [CASTER, MARTIAL],
      names: ['of Wild Dice', 'of High Stakes', 'of Volatility'],
      stat: 'damageSpread', top: 0.35, floor: 0.3, count: 4,
      baseTags: ['weapon', 'amulet', 'ring', 'gloves'], weight: 35,
    }),
    fam({
      id: 'high_roll_window', kind: 'suffix', themes: [RANGER, CASTER],
      names: ['of Loaded Bones', 'of the Shaved Die'],
      stat: 'highRollWindow', top: 0.10, floor: 0.35, count: 3,
      baseTags: ['amulet', 'ring', 'gloves'], weight: 30,
    }),
    fam({
      id: 'proc_jackpot_arc', kind: 'suffix', themes: [CASTER, RANGER],
      names: ['of the Jackpot Arc', 'of the Top-Roll Bolt'],
      stat: procStat('overload_arc'), top: 0.45, floor: 0.4, count: 3,
      magicOnly: true, exquisite: false,
      baseTags: ['amulet', 'ring', 'gloves'], weight: 28,
    }),
    fam({
      id: 'double_damage', kind: 'suffix', themes: [MARTIAL, RANGER],
      names: ['of Crushing Blows', 'of the Twin Strike'],
      stat: 'doubleDamageChance', top: 0.10, floor: 0.45, count: 3,
      magicOnly: true, exquisite: false,
      baseTags: ['weapon', 'gloves', 'amulet'], weight: 24,
    }),
    fam({
      id: 'apex_crit', kind: 'suffix', themes: [RANGER, MARTIAL, CASTER],
      names: ['of the Red Crit', 'of Apex Ruin', 'of Over-Precision'],
      stat: 'overcritChance', top: 0.14, floor: 0.3, count: 3,
      baseTags: ['amulet', 'ring', 'gloves'], weight: 30,
    }),

    // --- PILLAR III: Carried Orbit & Munition Suffixes ---------------------
    fam({
      id: 'satellite_tempo', kind: 'suffix', themes: [CASTER],
      names: ['of Rapid Orbits', 'of the Orrery'],
      stat: 'satelliteSpeed', modKind: 'increased',
      top: 0.28, floor: 0.3, count: 3,
      baseTags: ['ring', 'amulet', 'boots'], weight: 35,
    }),
    fam({
      id: 'aurora_recharge', kind: 'suffix', themes: [CASTER, DEFENSE],
      names: ['of Boreal Renewal', 'of the Rekindled Veil'],
      stat: 'auroraRecharge', modKind: 'increased',
      top: 0.32, floor: 0.3, count: 3,
      baseTags: ['ring', 'amulet', 'chest'], weight: 35,
    }),
    fam({
      id: 'guardian_recharge', kind: 'suffix', themes: [DEFENSE, SUMMONER],
      names: ['of Vigilant Mending', 'of Sentinels'],
      stat: 'guardianRecharge', modKind: 'increased',
      top: 0.32, floor: 0.3, count: 3,
      baseTags: ['ring', 'amulet', 'helmet'], weight: 30,
    }),
    fam({
      id: 'creeper_pace', kind: 'suffix', themes: [SUMMONER],
      names: ['of Creeping Vines', 'of the Scuttling Floor'],
      stat: 'creeperSpeed', modKind: 'increased',
      top: 0.28, floor: 0.3, count: 3,
      baseTags: ['ring', 'amulet', 'boots'], weight: 30,
    }),
    fam({
      id: 'reload_speed', kind: 'suffix', themes: [RANGER],
      names: ['of Sleight-Hand', 'of Quick Racking', 'of the Speedloader'],
      stat: 'reloadSpeed', modKind: 'increased',
      top: 0.30, floor: 0.25, count: 4,
      baseTags: ['gloves', 'belt', 'ring'], weight: 40,
    }),
    fam({
      id: 'final_round', kind: 'suffix', themes: [RANGER, MARTIAL],
      names: ['of the Last Cartridge', 'of the Spent Chamber'],
      stat: 'finalRoundDamage', modKind: 'more',
      top: 0.28, floor: 0.35, count: 3,
      baseTags: ['gloves', 'amulet', 'ring'], weight: 32,
    }),

    // --- PILLAR IV: Ward Sustain, Max Resistances & Exotic Defense ---------
    fam({
      id: 'ward_retention', kind: 'suffix', themes: [DEFENSE, CASTER],
      names: ['of Lingering Seals', 'of Slow Fading', 'of Held Ward'],
      stat: 'wardDecay', modKind: 'increased',
      top: -0.26, floor: 0.35, count: 4,
      baseTags: ['helmet', 'chest', 'amulet', 'ring'], weight: 40,
    }),
    fam({
      id: 'ward_leech', kind: 'suffix', themes: [DEFENSE, SUSTAIN],
      names: ['of Siphoned Aegis', 'of Drawn Ward'],
      stat: 'wardLeech', top: 0.035, floor: 0.3, count: 3,
      baseTags: ['amulet', 'ring', 'gloves'], weight: 35,
    }),
    fam({
      id: 'overleech_ward', kind: 'suffix', themes: [SUSTAIN, DEFENSE],
      names: ['of Brimstone Seals', 'of Overflowing Aegis'],
      stat: 'overleechWard', top: 0.45, floor: 0.35, count: 3,
      baseTags: ['belt', 'amulet', 'chest'], weight: 28,
    }),
    maxResSuffix(
      'max_res_fire', 'fireResMax',
      ['of the Phoenix Crest', 'of Fireproofing', 'of the Kiln-Lord'],
      ['chest', 'helmet', 'amulet', 'belt'], 18,
    ),
    maxResSuffix(
      'max_res_cold', 'coldResMax',
      ['of the Whiteout Crest', 'of Frostproofing', 'of the Ice-Lord'],
      ['chest', 'helmet', 'amulet', 'belt'], 18,
    ),
    maxResSuffix(
      'max_res_lightning', 'lightningResMax',
      ['of the Grounded Crest', 'of Stormproofing', 'of the Rod-Lord'],
      ['chest', 'helmet', 'amulet', 'belt'], 18,
    ),
    maxResSuffix(
      'max_res_chaos', 'chaosResMax',
      ['of the Unblemished Soul', 'of Voidproofing', 'of Pure Salt'],
      ['chest', 'amulet', 'ring'], 14,
    ),
    fam({
      id: 'recuperate', kind: 'suffix', themes: [SUSTAIN, DEFENSE],
      names: ['of Recuperation', 'of Knitted Wounds', 'of the Slow Mend'],
      stat: 'recuperate', top: 0.18, floor: 0.3, count: 4,
      baseTags: ['chest', 'belt', 'amulet', 'legs'], weight: 45,
    }),
    fam({
      id: 'graze_chance', kind: 'suffix', themes: [DEFENSE, RANGER],
      names: ['of Glancing Blows', 'of the Angled Cheek', 'of Deflection'],
      stat: 'grazeChance', top: 0.18, floor: 0.3, count: 4,
      baseTags: ['boots', 'legs', 'gloves', 'evasion'], weight: 45,
    }),
    fam({
      id: 'area_avoidance', kind: 'suffix', themes: [DEFENSE, RANGER],
      names: ['of Blast-Dodging', 'of the Narrow Silhouette'],
      stat: 'areaAvoidance', top: 0.15, floor: 0.35, count: 3,
      baseTags: ['boots', 'legs', 'evasion'], weight: 38,
    }),
    fam({
      id: 'insight_recovery', kind: 'suffix', themes: [RANGER, DEFENSE],
      names: ['of Keen Foresight', 'of Clear Sight'],
      stat: 'insightRegenPct', modKind: 'increased',
      top: 0.40, floor: 0.25, count: 4,
      baseTags: ['helmet', 'boots', 'amulet', 'ring', 'insight'], weight: 40,
    }),
    fam({
      id: 'insight_pen', kind: 'suffix', themes: [MARTIAL, RANGER],
      names: ['of Unerring Reads', 'of the Feint-Breaker'],
      stat: 'insightPen', top: 0.20, floor: 0.3, count: 3,
      baseTags: ['gloves', 'ring', 'amulet'], weight: 38,
    }),
    fam({
      id: 'endurance_recovery', kind: 'suffix', themes: [DEFENSE, SUSTAIN],
      names: ['of Second Stamina', 'of Unbroken Breath'],
      stat: 'enduranceRegenPct', modKind: 'increased',
      top: 0.40, floor: 0.25, count: 4,
      baseTags: ['chest', 'belt', 'legs', 'endurance'], weight: 40,
    }),
    fam({
      id: 'es_delay', kind: 'suffix', themes: [CASTER, DEFENSE],
      names: ['of Quickened Veil', 'of Early Spark', 'of Prompt Ward'],
      stat: 'esRechargeDelay', modKind: 'increased',
      top: -0.28, floor: 0.35, count: 4,
      baseTags: ['helmet', 'chest', 'amulet', 'energyShield'], weight: 42,
    }),

    // --- PILLAR V: Ailments, DoT Leech, Slayer & Geometry Suffixes ---------
    fam({
      id: 'dot_crit', kind: 'suffix', themes: [RANGER, CASTER],
      names: ['of Razor-Agony', 'of Critical Torment'],
      stat: 'dotCrit', top: 0.40, floor: 0.35, count: 3,
      baseTags: ['amulet', 'ring', 'gloves'], weight: 30,
    }),
    fam({
      id: 'dot_propagates', kind: 'suffix', themes: [CASTER, RANGER],
      names: ['of Contagion', 'of Creeping Wildfire'],
      stat: 'dotPropagates', top: 0.35, floor: 0.35, count: 3,
      baseTags: ['amulet', 'ring', 'gloves'], weight: 28,
    }),
    fam({
      id: 'dot_leech_bleed', kind: 'suffix', themes: [MARTIAL, SUSTAIN],
      names: ['of Arterial Thirst', 'of Crimson Draught'],
      stat: 'dotLeech_bleed', top: 0.05, floor: 0.35, count: 3,
      baseTags: ['gloves', 'ring', 'amulet', 'belt'], weight: 32,
    }),
    fam({
      id: 'dot_leech_burn', kind: 'suffix', themes: [CASTER, SUSTAIN],
      names: ['of Ashen Siphon', 'of Cinder-Drink'],
      stat: 'dotLeech_burn', top: 0.05, floor: 0.35, count: 3,
      baseTags: ['ring', 'amulet', 'belt'], weight: 32,
    }),
    fam({
      id: 'dot_leech_poison', kind: 'suffix', themes: [RANGER, SUSTAIN],
      names: ['of Venom-Siphon', 'of Bile-Drink'],
      stat: 'dotLeech_poison', top: 0.05, floor: 0.35, count: 3,
      baseTags: ['gloves', 'ring', 'amulet'], weight: 32,
    }),
    fam({
      id: 'riven_chance', kind: 'suffix', themes: [MARTIAL, RANGER],
      names: ['of Rending', 'of Sundered Plate'],
      stat: 'rivenChance', top: 0.24, floor: 0.3, count: 4,
      baseTags: ['weapon', 'gloves', 'ring'], weight: 40,
    }),
    fam({
      id: 'cull_strike', kind: 'suffix', themes: [MARTIAL, RANGER, CASTER],
      names: ["of the Headsman's Axe", 'of Final Mercy'],
      stat: 'cullThreshold', top: 0.10, floor: 0.5, count: 2,
      magicOnly: true, exquisite: false,
      baseTags: ['weapon', 'gloves', 'amulet'], weight: 22,
    }),
    fam({
      id: 'slayer_limbreaver', kind: 'suffix', themes: [MARTIAL, RANGER],
      names: ['of Dismemberment', 'of Severed Parts', 'of the Limb-Cutter'],
      stat: 'limbreaver', top: 0.30, floor: 0.3, count: 3,
      baseTags: ['weapon', 'gloves'], weight: 34,
    }),
    fam({
      id: 'slayer_spentbane', kind: 'suffix', themes: [MARTIAL, RANGER],
      names: ['of the Punished Opening', 'of Counter-Timing'],
      stat: 'spentbane', top: 0.26, floor: 0.3, count: 3,
      baseTags: ['weapon', 'gloves', 'boots', 'ring'], weight: 34,
    }),
    fam({
      id: 'slayer_quailbane', kind: 'suffix', themes: [MARTIAL, SUMMONER],
      names: ["of Terror's Edge", 'of Hound-Pursuit'],
      stat: 'quailbane', top: 0.26, floor: 0.3, count: 3,
      baseTags: ['weapon', 'helmet', 'boots'], weight: 32,
    }),
    fam({
      id: 'melee_reach', kind: 'suffix', themes: [MARTIAL],
      names: ['of Long Reach', 'of the Extended Lunge'],
      stat: 'meleeReach', modKind: 'increased',
      top: 0.25, floor: 0.3, count: 4,
      baseTags: ['gloves', 'amulet'], weight: 38,
    }),
    fam({
      id: 'swing_arc', kind: 'suffix', themes: [MARTIAL],
      names: ['of Wide Sweeps', 'of the Broad Scythe'],
      stat: 'swingArc', modKind: 'increased',
      top: 0.30, floor: 0.3, count: 4,
      baseTags: ['gloves', 'belt'], weight: 35,
    }),
    fam({
      id: 'overkill_cascade', kind: 'suffix', themes: [MARTIAL, CASTER],
      names: ['of Trampled Ruin', 'of Spillover'],
      stat: 'overkillCarry', top: 0.28, floor: 0.3, count: 3,
      baseTags: ['weapon', 'gloves', 'amulet'], weight: 32,
    }),

    // --- PILLAR VI: Minion Court, Constructs, Pickups & Conditions ---------
    fam({
      id: 'minion_move', kind: 'suffix', themes: [SUMMONER],
      names: ['of the Driven Pack', 'of Swift Thralls'],
      stat: 'minionMoveSpeed', modKind: 'increased',
      top: 0.26, floor: 0.3, count: 4,
      baseTags: ['boots', 'helmet', 'amulet'], weight: 42,
    }),
    fam({
      id: 'minion_area_avoid', kind: 'suffix', themes: [SUMMONER, DEFENSE],
      names: ['of Scattered Ranks', 'of Blast-Wary Thralls'],
      stat: 'minionAreaAvoidance', top: 0.28, floor: 0.35, count: 3,
      baseTags: ['helmet', 'chest', 'amulet'], weight: 35,
    }),
    fam({
      id: 'minion_inherit_status', kind: 'suffix', themes: [SUMMONER],
      names: ['of Shared Venoms', 'of Inherited Malice'],
      stat: 'minionInheritStatus', top: 0.45, floor: 0.35, count: 3,
      baseTags: ['gloves', 'amulet', 'ring'], weight: 30,
    }),
    fam({
      id: 'offering_share', kind: 'suffix', themes: [SUMMONER],
      names: ['of Shared Oblation', 'of the Dual Altar'],
      stat: 'offeringShare', top: 0.40, floor: 0.35, count: 3,
      baseTags: ['helmet', 'amulet', 'belt'], weight: 30,
    }),
    fam({
      id: 'construct_cast_rate', kind: 'suffix', themes: [CASTER, RANGER],
      names: ['of Clockwork Repeats', 'of Oiled Gears', 'of Rapid Triggers'],
      stat: 'constructCastRate', modKind: 'increased',
      top: 0.26, floor: 0.28, count: 4,
      baseTags: ['gloves', 'belt', 'amulet', 'ring'], weight: 40,
    }),
    fam({
      id: 'orb_kill_wakeflame', kind: 'suffix', themes: [CASTER, SUSTAIN],
      names: ['of Vigil-Candles', 'of Wakeflames'],
      stat: 'orbOnKill_wakeflame', top: 0.20, floor: 0.35, count: 3,
      baseTags: ['amulet', 'ring', 'belt', 'helmet'], weight: 32,
    }),
    fam({
      id: 'remnant_ferocity', kind: 'suffix', themes: [MARTIAL, RANGER],
      names: ['of Red Shards', 'of Spilled Ferocity'],
      stat: 'remnantDrop_ferocity', top: 0.22, floor: 0.35, count: 3,
      baseTags: ['gloves', 'belt', 'amulet'], weight: 32,
    }),
    fam({
      id: 'remnant_bulwark', kind: 'suffix', themes: [DEFENSE],
      names: ['of Iron Shards', 'of Spilled Plating'],
      stat: 'remnantDrop_bulwark', top: 0.22, floor: 0.35, count: 3,
      baseTags: ['chest', 'belt', 'legs'], weight: 32,
    }),
    fam({
      id: 'elemental_remnants', kind: 'suffix', themes: [CASTER],
      names: ['of Elemental Sparks', 'of Shed Embers'],
      stat: 'remnantChance', top: 0.22, floor: 0.35, count: 3,
      baseTags: ['amulet', 'ring', 'gloves'], weight: 34,
    }),
    fam({
      id: 'planted_defense', kind: 'suffix', themes: [DEFENSE],
      names: ['of the Dug-In Heel', 'of the Bastion Stance'],
      stat: 'damageTaken', modKind: 'more', when: 'stationary',
      top: -0.10, floor: 0.4, count: 3,
      baseTags: ['boots', 'legs', 'chest', 'belt'], weight: 36,
    }),
    fam({
      id: 'recent_crit_surge', kind: 'suffix', themes: [RANGER, MARTIAL, CASTER],
      names: ['of Rolling Ruin', 'of the Follow-Through'],
      stat: 'critMulti', when: 'recentlyCrit',
      top: 0.36, floor: 0.35, count: 3,
      baseTags: ['gloves', 'amulet', 'ring'], weight: 36,
    }),
    fam({
      id: 'recent_block_counter', kind: 'suffix', themes: [MARTIAL, DEFENSE],
      names: ['of Counter-Riposte', 'of the Answered Shield'],
      stat: 'attackSpeed', modKind: 'increased', when: 'recentlyBlocked',
      top: 0.22, floor: 0.35, count: 3,
      baseTags: ['gloves', 'belt', 'chest'], weight: 34,
    }),

    // --- PILLAR VII: Reactive Procs, World Registers & Undead MI -----------
    fam({
      id: 'proc_gutterglow', kind: 'suffix', themes: [SUMMONER, SUSTAIN],
      names: ['of Gutterglow', 'of Tallow-Light'],
      stat: procStat('gutterglow'), top: 0.45, floor: 0.35, count: 3,
      baseTags: ['helmet', 'amulet', 'belt'], weight: 32,
    }),
    fam({
      id: 'proc_vaporize', kind: 'suffix', themes: [RANGER, CASTER],
      names: ['of Steam-Venting', 'of Vapor'],
      stat: procStat('vaporize'), top: 0.35, floor: 0.35, count: 3,
      baseTags: ['gloves', 'boots', 'ring'], weight: 32,
    }),
    fam({
      id: 'proc_capacitor_burst', kind: 'suffix', themes: [CASTER, DEFENSE],
      names: ['of the Blown Capacitor', 'of Arc-Discharge'],
      stat: procStat('capacitor_burst'), top: 0.65, floor: 0.35, count: 3,
      baseTags: ['chest', 'helmet', 'energyShield'], weight: 35,
    }),
    fam({
      id: 'proc_phase_surge', kind: 'suffix', themes: [CASTER, RANGER],
      names: ['of Phase-Slip', 'of the Broken Veil'],
      stat: procStat('phase_surge'), top: 0.65, floor: 0.35, count: 3,
      baseTags: ['boots', 'chest', 'energyShield'], weight: 35,
    }),
    fam({
      id: 'proc_shatterplate', kind: 'suffix', themes: [DEFENSE, MARTIAL],
      names: ['of Shatterplate', 'of Splintered Iron'],
      stat: procStat('shatterplate'), top: 0.65, floor: 0.35, count: 3,
      baseTags: ['chest', 'belt', 'armor', 'poise'], weight: 35,
    }),
    fam({
      id: 'proc_mind_like_water', kind: 'suffix', themes: [RANGER, CASTER, DEFENSE],
      names: ['of Mind Like Water', 'of Still Ripples'],
      stat: procStat('mind_like_water'), top: 0.55, floor: 0.35, count: 3,
      baseTags: ['chest', 'helmet', 'boots', 'evasion'], weight: 35,
    }),
    fam({
      id: 'proc_executioners_rhythm', kind: 'suffix', themes: [MARTIAL, RANGER, CASTER],
      names: ['of the Red Cadence', 'of Resetting Steel'],
      stat: procStat('executioners_rhythm'), top: 0.40, floor: 0.35, count: 3,
      baseTags: ['gloves', 'amulet', 'boots'], weight: 32,
    }),
    fam({
      id: 'proc_ward_glassburst', kind: 'suffix', themes: [CASTER, DEFENSE],
      names: ['of Glassburst', 'of Rime-Shatter'],
      stat: procStat('ward_glassburst'), top: 0.70, floor: 0.35, count: 3,
      baseTags: ['helmet', 'chest', 'amulet'], weight: 34,
    }),
    fam({
      id: 'proc_aegis_purification', kind: 'suffix', themes: [DEFENSE],
      names: ['of Clean Parries', 'of Scoured Iron'],
      stat: procStat('aegis_purification'), top: 0.65, floor: 0.35, count: 3,
      baseTags: ['chest', 'gloves', 'belt'], weight: 32,
    }),
    fam({
      id: 'proc_wisp_harvest', kind: 'suffix', themes: [SUSTAIN, DEFENSE],
      names: ['of Wisp-Harvest', 'of Bottled Motes'],
      stat: procStat('wisp_harvest'), top: 0.65, floor: 0.35, count: 3,
      baseTags: ['belt', 'amulet', 'ring'], weight: 34,
    }),
    fam({
      id: 'proc_spellweaver_surge', kind: 'suffix', themes: [CASTER],
      names: ['of the Rekindled Loom', 'of Rising Tide'],
      stat: procStat('spellweaver_surge'), top: 0.70, floor: 0.35, count: 3,
      baseTags: ['helmet', 'chest', 'amulet', 'energyShield'], weight: 34,
    }),
    fam({
      id: 'proc_iron_rebound', kind: 'suffix', themes: [DEFENSE, MARTIAL],
      names: ['of Iron Rebound', 'of Reset Stance'],
      stat: procStat('iron_rebound'), top: 0.75, floor: 0.35, count: 3,
      baseTags: ['chest', 'belt', 'legs', 'poise'], weight: 34,
    }),

    // UNDEAD MONSTER INFREQUENT SIGNATURE SUFFIX ('mi_undead')
    fam({
      id: 'mi_undead_toll', kind: 'suffix',
      names: ['of the Barrow Knell', 'of the Unsealed Grave', 'of the Passing Bell'],
      stat: procStat('mi_undead_knell'), top: 0.28, floor: 0.35, count: 3,
      baseTags: ['mi_undead'], weight: 90,
    }),

    // THE SINTER REGISTER (suffix)
    fam({
      id: 'cinder_draft', kind: 'suffix', themes: [CASTER, MARTIAL],
      names: ['of the Updraft', 'of Furnace-Breath', 'of Hot Ash'],
      lines: [
        { stat: 'moveSpeed', kind: 'increased' },
        { stat: 'cooldownRecovery', kind: 'increased' },
      ],
      top: [0.10, 0.10], floor: 0.3, count: 4,
      baseTags: ['boots', 'belt', 'amulet'], weight: 12,
    }),

    // THE GLOAMWOOD REGISTER (suffix)
    fam({
      id: 'nightjar_step', kind: 'suffix', themes: [RANGER, DEFENSE],
      names: ['of the Nightjar', 'of Fen-Stride', 'of Hushed Reeds'],
      lines: [
        { stat: 'grazeChance', kind: 'flat' },
        { stat: 'moveSpeed', kind: 'increased' },
      ],
      top: [0.12, 0.09], floor: 0.3, count: 4,
      baseTags: ['boots', 'legs', 'gloves'], weight: 12,
    }),
  ];

  // =========================================================================
  // RELIQUARY REGISTER EXPANSION — Account-Scaled Charms, Idols & Effigies
  // =========================================================================
  const relicPrefixes: AffixDef[] = [
    fam({
      id: 'relic_ward', kind: 'prefix', themes: [DEFENSE, CASTER],
      names: ['Sealed', 'Abjuring'],
      stat: 'wardGain', modKind: 'increased',
      top: 0.14, baseTags: RELIC_TAGS, weight: 45,
    }),
    fam({
      id: 'relic_poise', kind: 'prefix', themes: [DEFENSE, MARTIAL],
      names: ['Ballasted', 'Grounded'],
      stat: 'poise', top: 22, baseTags: RELIC_TAGS, weight: 45,
    }),
    fam({
      id: 'relic_satellite', kind: 'prefix', themes: [CASTER],
      names: ['Orbital', 'Circling'],
      stat: 'damage', modKind: 'increased', tags: ['satellite'],
      top: 0.12, baseTags: RELIC_TAGS, weight: 35,
    }),
    fam({
      id: 'relic_ambush', kind: 'prefix', themes: [RANGER, MARTIAL, CASTER],
      names: ['First-Blood', 'Ambushing'],
      stat: 'damage', modKind: 'increased', tags: ['vs:fullLife'],
      top: 0.22, baseTags: RELIC_TAGS, weight: 35,
    }),
  ];

  const relicSuffixes: AffixDef[] = [
    fam({
      id: 'relic_status_potency', kind: 'suffix', themes: [CASTER, RANGER],
      names: ['of Virulence', 'of Festering'],
      stat: 'statusMagnitude', modKind: 'increased',
      top: 0.12, baseTags: RELIC_TAGS, weight: 45,
    }),
    fam({
      id: 'relic_guard_strength', kind: 'suffix', themes: [DEFENSE, MARTIAL],
      names: ['of the Brace', 'of Iron Guard'],
      stat: 'guardStrength', modKind: 'increased',
      top: 0.12, baseTags: RELIC_TAGS, weight: 40,
    }),
    fam({
      id: 'relic_ailment_cleansing', kind: 'suffix', themes: [DEFENSE, SUSTAIN],
      names: ['of Shedding', 'of Purging'],
      stat: 'afflictionExpiry', modKind: 'increased',
      top: 0.14, baseTags: RELIC_TAGS, weight: 40,
    }),
    fam({
      id: 'relic_poise_break', kind: 'suffix', themes: [MARTIAL, RANGER],
      names: ['of the Press', 'of Sundering'],
      stat: 'critMulti', tags: ['vs:poiseBroken'],
      top: 0.24, baseTags: RELIC_TAGS, weight: 32,
    }),
  ];

  return { prefixes, suffixes, relicPrefixes, relicSuffixes };
}
