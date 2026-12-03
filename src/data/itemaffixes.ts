// ---------------------------------------------------------------------------
// ITEM AFFIXES — the rollable mod gamut, as generated families.
//
// Every family is one fam() call: it builds a BEST-FIRST tier ladder
// (contiguous value windows spread across the item-level range) and — unless
// opted out — auto-mints an EXQUISITE tier above T1 that only MAGIC items can
// roll (ITEM_CFG.exquisite): the D2 rule that a blue can carry the single
// highest roll in the game, unrollable on rares.
//
// Wherever a real registry exists we GENERATE from it rather than hand-list:
// attributes from ATTRIBUTES, resistances/penetrations/added-damage from
// DAMAGE_TYPES, ailment chances from the apply_<status> stat family. A new
// attribute, damage type, or status becomes rollable gear the moment it
// registers — both sides of its arms race included.
//
// Prefix/suffix split follows genre convention: prefixes are POOLS AND POWER
// (life, defenses, damage), suffixes are RATES AND FACULTIES (attributes,
// resists, speeds, crit, sustain). Base gating rides base TAGS (category ids,
// 'armour', 'jewelry', defense kinds), so a family declares WHERE it rolls in
// the same vocabulary bases declare what they are.
//
// SCOPES: defense families come in LOCAL ("… on this item" — folds into the
// item's own defense header, priced hot because it scales one item) and
// GLOBAL (character-wide, priced at a fraction) flavors, generated per
// DefenseKind by DEFENSE_GAMUT below. The display suffix is the contract:
// a line without "on this item" ALWAYS means your whole character.
// ---------------------------------------------------------------------------

import {
  DEFENSE_KINDS, ITEM_CFG,
  type AffixDef, type AffixKind, type AffixTierDef, type ModLineDef,
} from '../engine/items';
import {
  ATTRIBUTE_IDS, ATTRIBUTES, DAMAGE_TYPES,
  type ConditionId, type ModKind, type SkillTag,
} from '../engine/stats';
import { CLASSES, classSkillStat } from './classes';
import { BAR_SLOTS, slotGraftStat } from '../engine/skills';
import { CHARGE_DEFS, chargeCapStat } from '../engine/charges';
import { SUPPORT_LIST } from './supports';
import { procStat } from './procs';
import { satelliteCountStat } from '../engine/satelliteSpec';
import './satellites';
import { auroraCapacityStat } from '../engine/auroraSpec';
import './auroras';
import { guardianCountStat } from '../engine/guardianSpec';
import './guardians';
import { creeperCountStat } from '../engine/creeperSpec';
import './creepers';
import {
  buildAffixExpansion,
  GLOAMWOOD_AFFIX_FAMILIES,
  SINTER_AFFIX_FAMILIES,
} from './itemAffixExpansion';
import {
  buildAffixPass2,
  WEAVER_AFFIX_FAMILIES,
} from './itemAffixPass2';

// ------------------------------------------------------------ generation ---

interface FamOpts {
  id: string;
  kind: AffixKind;
  /** Name particles, BEST-FIRST (clamped at the last for low tiers). */
  names: string[];
  /** Single-line families: the stat + mod kind (+ optional filters). */
  stat?: string;
  modKind?: ModKind;
  tags?: SkillTag[];
  when?: ConditionId;
  /** LOCAL SCOPE: the single line modifies THIS ITEM's own stats (the fold
   *  in itemgen) instead of the wearer's sheet — displays " on this item".
   *  Multi-line families set `local` per line in `lines` instead. */
  local?: boolean;
  /** Multi-line families (hybrids, all-res) override the single line. */
  lines?: ModLineDef[];
  /** Top-tier MAX per line (scalar broadcast when lines share a scale).
   *  NEGATIVE is legal and means "the best roll is the most negative one" —
   *  the direction a base-1 multiplier wants when gear should LOWER it
   *  (manaCost) or when the word itself is a reduction (threat_quiet). The
   *  ladder below orders its windows by sign, so both directions are data. */
  top: number | number[];
  /** Worst tier's floor as a fraction of top (windows are contiguous). */
  floor?: number;
  /** Ladder length (before the exquisite mint). */
  count?: number;
  weight?: number;
  /** Rolls only on bases sharing ≥1 of these tags. */
  baseTags?: string[];
  excludeTags?: string[];
  /** Opt out of the auto EXQUISITE tier. */
  exquisite?: boolean;
  /** The WHOLE family is magic-exclusive (every tier magicOnly) — a class
   *  of power blues alone can carry, beyond the per-family EX tier. */
  magicOnly?: boolean;
  /** THEME tags — meet ItemBaseDef.affinity multipliers, so a 'caster'
   *  family leans onto energy-shield bases without being gated there. */
  themes?: string[];
  /** ilvl at which T1 unlocks (ladder spreads 1..this). Defaults to the
   *  second-to-last tier break so T1 affixes arrive before endgame bases. */
  maxIlvl?: number;
}

const DEFAULT_FLOOR = 0.14;
import { RELIQUARY_CFG } from './reliquary';

const DEFAULT_COUNT = 5;
const LADDER_CURVE = 1.15;

/** Build one affix family: contiguous best-first tier windows + exquisite. */
function fam(o: FamOpts): AffixDef {
  const lines: ModLineDef[] = o.lines ?? [{
    stat: o.stat!, kind: o.modKind ?? 'flat', tags: o.tags, when: o.when,
    ...(o.local ? { local: true } : {}),
  }];
  const tops = Array.isArray(o.top) ? [...o.top] : lines.map(() => o.top as number);
  const relic = o.baseTags?.includes('relic');
  if (relic) for (let i = 0; i < tops.length; i++) tops[i] *= RELIQUARY_CFG.baseline;
  const floor = o.floor ?? DEFAULT_FLOOR;
  const count = o.count ?? DEFAULT_COUNT;
  const maxIlvl = o.maxIlvl ?? ITEM_CFG.tierBreaks[Math.max(0, ITEM_CFG.tierBreaks.length - 2)];

  // Value fence posts per line: floor·top → top across `count` windows.
  const post = (top: number, i: number): number =>
    top * (floor + (1 - floor) * Math.pow(i / count, LADDER_CURVE));

  // THE SIGN ORDERING. The fence always walks WEAK → STRONG, so for a
  // NEGATIVE top it walks DOWNWARD and every raw window would arrive as
  // [hi,lo]. The drop roller alone wouldn't notice — lerpRange sweeps the
  // same closed interval whichever end it starts from — but a tier window is
  // read as [min,max] elsewhere: crafting's rollIntoSpan matches a landed
  // value with `v >= tLo && v <= tHi` (unsatisfiable when inverted, so the
  // tier walk falls through to the ceiling) and takes its within-tier
  // fraction from `tHi > tLo` (false when inverted, so every bench roll
  // collapses to 0.5 and records a tier it did not earn). Order once, here:
  // a no-op for every positive family, and the negative direction becomes
  // ordinary data instead of a shape only one consumer survives.
  // (Ordering is half the story — the LADDER's direction is the other half,
  // and rollIntoSpan reads it off the ladder itself; see crafting.ts.)
  const ordered = (a: number, b: number): [number, number] => (a <= b ? [a, b] : [b, a]);

  // Relics use account-scale windows, all available at the family's debut.
  // The same AffixDef feeds drops, crafting, Oracle rerolls and tooltips.
  const tiers: AffixTierDef[] = relic ? RELIQUARY_CFG.affixTiers
    .filter(t => !t.magicOnly || o.exquisite !== false)
    .map(t => ({
      ilvl: RELIQUARY_CFG.affixDebut[o.id] ?? 1,
      ranges: tops.map(top => ordered(top * t.floor, top * t.ceiling)),
      weight: t.weight,
      ...((t.magicOnly || o.magicOnly) ? { magicOnly: true } : {}),
    })) : [];
  for (let t = 0; !relic && t < count; t++) {
    // t = 0 is the BEST tier (window count-1..count of the fence).
    const k = count - t;
    tiers.push({
      ilvl: Math.max(1, Math.round(1 + (maxIlvl - 1) * ((k - 1) / Math.max(1, count - 1)))),
      ranges: tops.map(top => ordered(post(top, k - 1), post(top, k))),
      weight: 100,
      ...(o.magicOnly ? { magicOnly: true } : {}),
    });
  }
  if (!relic && o.exquisite !== false) {
    const ex = ITEM_CFG.exquisite;
    tiers.unshift({
      ilvl: tiers[0].ilvl + ex.ilvlPad,
      ranges: tops.map(top => ordered(top, top * (1 + ex.rangeLift))),
      weight: Math.round(100 * ex.weightFrac),
      magicOnly: true,
    });
  }
  return {
    id: o.id, kind: o.kind, family: o.id, names: o.names, lines,
    tiers,
    weight: o.weight ?? 100, tags: o.baseTags, excludeTags: o.excludeTags,
    themes: o.themes,
  };
}

const AFFIX_EXPANSION = buildAffixExpansion(fam);
const AFFIX_PASS2 = buildAffixPass2(fam);

// The theme vocabulary — open strings; these constants only guard typos.
// A base declares AFFINITY for a theme (itembases.ts); a themed family
// rolls proportionally more often there. Weights within a themed pool stay
// per-family (AffixDef.weight), so "spell damage outnumbers fortitude on a
// caster chest" is both levers composing.
const CASTER = 'caster';
const MARTIAL = 'martial';
const RANGER = 'ranger';
const SUMMONER = 'summoner';
const DEFENSE = 'defense';
const SUSTAIN = 'sustain';

const cap = (s: string): string => s[0].toUpperCase() + s.slice(1);

// ------------------------------------------------ defense gamut (generated) -
//
// Every registered DefenseKind gets the SAME three-lane wardrobe, minted from
// one spec row — the LOCAL/GLOBAL doctrine in data form:
//  · <id>_flat        LOCAL  — "+45 Energy Shield on this item". Slot-flavored
//                              gates (poise reads belt/torso, insight head/feet).
//  · <id>_pct         LOCAL  — "60% increased Armor on this item". Rolls ONLY
//                              on bases CARRYING the kind (its mix tag), so the
//                              multiplier always has something to multiply.
//  · <id>_pct_global  GLOBAL — "10% increased Armor", character-wide, priced
//                              several times lower BECAUSE it scales everything.
//                              Jewelry/belt territory — and since a belt can
//                              carry both scopes at once, the two phrasings
//                              teach themselves on sight.
// A kind may also open a GLOBAL FLAT lane (ES's classic jewelry roll).
// Registering a new defense kind ships its whole wardrobe with one row here.

/** Per-kind knobs for the generated local/global defense affix gamut. */
interface DefenseGamutSpec {
  /** DEFENSE_KINDS key (also the mix tag bases carry). */
  kind: string;
  /** Affix id stem ('es' → es_flat / es_pct / es_pct_global). */
  id: string;
  flatNames: string[];
  pctNames: string[];
  globalNames: string[];
  /** Local flat: T1 top, floor, slot gates, weight. */
  flatTop: number;
  flatFloor?: number;
  flatTags: string[];
  flatWeight?: number;
  /** Local %: T1 top override (exotic pools run cooler than the big three). */
  pctTop?: number;
  pctWeight?: number;
  /** Global %: T1 top / weight overrides. */
  globalTop?: number;
  globalWeight?: number;
  /** Open the global FLAT jewelry lane at this top (omit = no such lane). */
  globalFlatTop?: number;
  globalFlatNames?: string[];
  themes?: string[];
}

/** LOCAL % tops — item-defining because they scale ONE item. */
const LOCAL_PCT_TOP = 0.8;
/** GLOBAL % top — deliberately a fraction of the local ceiling; mid tiers
 *  read "10% increased X" against the local lane's "50% … on this item". */
const GLOBAL_PCT_TOP = 0.15;
/** Where the global % lanes live: jewelry plus the belt bridge slot (a belt
 *  can roll BOTH scopes of one stat — the built-in teaching moment). */
const GLOBAL_PCT_TAGS = ['jewelry', 'belt'];

const DEFENSE_GAMUT: DefenseGamutSpec[] = [
  {
    kind: 'armor', id: 'armor', themes: [DEFENSE],
    flatNames: ['Adamant', 'Lacquered', 'Studded', 'Boiled'],
    flatTop: 160, flatFloor: 0.1, flatTags: ['armour'], flatWeight: 110,
    pctNames: ['Impregnable', 'Reinforced', 'Riveted'],
    globalNames: ['Bastioned', 'Fortified', 'Bolstered'],
  },
  {
    kind: 'evasion', id: 'evasion', themes: [DEFENSE, RANGER],
    flatNames: ['Phantasmal', 'Limber', 'Supple', 'Oiled'],
    flatTop: 140, flatFloor: 0.1, flatTags: ['armour'], flatWeight: 110,
    pctNames: ['Untouchable', 'Nimble', 'Fleet'],
    globalNames: ['Spectral', 'Elusive', 'Shifting'],
  },
  {
    kind: 'energyShield', id: 'es', themes: [CASTER],
    flatNames: ['Radiant', 'Gleaming', 'Shining', 'Glimmering'],
    flatTop: 45, flatFloor: 0.12, flatTags: ['armour'], flatWeight: 90,
    pctNames: ['Resplendent', 'Luminous', 'Bright'],
    globalNames: ['Aetheric', 'Otherworldly', 'Numinous'],
    // The classic jewelry lane: global flat ES on rings/amulets.
    globalFlatTop: 30, globalFlatNames: ['Opalescent', 'Pearled', 'Lustrous'],
  },
  // The exotic pools — smaller multipliers (the pools are cheaper per point),
  // same three-lane shape: invest in ONE great poise item, or in the pool.
  {
    kind: 'poise', id: 'poise', themes: [DEFENSE],
    flatNames: ['Immovable', 'Unyielding', 'Braced'],
    flatTop: 60, flatTags: ['belt', 'chest', 'helmet'], flatWeight: 70,
    pctNames: ['Adamantine', 'Rooted', 'Planted'],
    globalNames: ['Steadfast', 'Grounded', 'Composed'],
    pctTop: 0.65, pctWeight: 60, globalWeight: 40,
  },
  {
    kind: 'endurance', id: 'endurance', themes: [DEFENSE, SUSTAIN],
    flatNames: ['Marathon', 'Tireless', 'Enduring'],
    flatTop: 45, flatTags: ['belt'], flatWeight: 70,
    pctNames: ['Indefatigable', 'Unflagging'],
    globalNames: ['Persevering', 'Stubborn'],
    pctTop: 0.65, pctWeight: 60, globalWeight: 40,
  },
  {
    kind: 'insight', id: 'insight', themes: [DEFENSE],
    flatNames: ['Oracular', 'Keen', 'Watchful'],
    flatTop: 40, flatTags: ['helmet', 'boots'], flatWeight: 70,
    pctNames: ['Illuminated', 'Clear-Eyed'],
    globalNames: ['Clairvoyant', 'Perceptive', 'Heedful'],
    pctTop: 0.65, pctWeight: 60, globalWeight: 40,
  },
];

/** Mint one kind's wardrobe: local flat, local %, global % (+ global flat). */
function defenseGamut(spec: DefenseGamutSpec): AffixDef[] {
  const stat = DEFENSE_KINDS[spec.kind].stat;
  const out: AffixDef[] = [
    fam({
      id: `${spec.id}_flat`, kind: 'prefix', themes: spec.themes, local: true,
      names: spec.flatNames, stat, top: spec.flatTop,
      floor: spec.flatFloor ?? 0.15, baseTags: spec.flatTags,
      weight: spec.flatWeight ?? 90,
    }),
    fam({
      id: `${spec.id}_pct`, kind: 'prefix', themes: spec.themes, local: true,
      names: spec.pctNames, stat, modKind: 'increased',
      top: spec.pctTop ?? LOCAL_PCT_TOP, floor: 0.2,
      baseTags: [spec.kind], weight: spec.pctWeight ?? 90,
    }),
    fam({
      id: `${spec.id}_pct_global`, kind: 'prefix', themes: spec.themes,
      names: spec.globalNames, stat, modKind: 'increased',
      top: spec.globalTop ?? GLOBAL_PCT_TOP, floor: 0.2,
      baseTags: GLOBAL_PCT_TAGS, weight: spec.globalWeight ?? 50,
    }),
  ];
  if (spec.globalFlatTop !== undefined) {
    out.push(fam({
      id: `${spec.id}_flat_global`, kind: 'prefix', themes: spec.themes,
      names: spec.globalFlatNames ?? spec.flatNames, stat,
      top: spec.globalFlatTop, floor: 0.15, baseTags: ['jewelry'], weight: 60,
    }));
  }
  return out;
}

const DEFENSE_AFFIXES: AffixDef[] = DEFENSE_GAMUT.flatMap(defenseGamut);

// ---------------------------------------------------- registry-generated ---

/** +Attribute suffixes — one per registered attribute, all ten triads. */
const ATTRIBUTE_AFFIXES: AffixDef[] = ATTRIBUTE_IDS.map(id => fam({
  id: `attr_${id}`, kind: 'suffix',
  names: [`of ${ATTRIBUTES[id].label}`],
  stat: id, top: 12, floor: 0.2, count: 4, weight: 70,
}));

const RES_NAMES: Record<string, string> = {
  fire: 'of the Salamander', cold: 'of the Glacier',
  lightning: 'of the Tempest', chaos: 'of the Void',
};

/** Resistance suffixes — generated per damage type carrying a resist stat. */
const RESIST_AFFIXES: AffixDef[] = DAMAGE_TYPES
  .filter(t => t !== 'physical')
  .map(t => fam({
    id: `res_${t}`, kind: 'suffix',
    names: [RES_NAMES[t] ?? `of ${cap(t)} Warding`],
    stat: `${t}Res`, top: 0.35, floor: 0.15, weight: 110,
  }));

const PEN_NAMES: Record<string, string> = {
  fire: 'of Flamerending', cold: 'of Frostrending',
  lightning: 'of Stormrending', chaos: 'of Voidrending',
};

/** Elemental PENETRATION suffixes — the res-stack counter, generated per
 *  damage type like the resists above (a new element ships both sides of
 *  its arms race the day it registers). Physical runs its own lane below
 *  (armor_pen — armor is a rating, not a resistance). */
const PEN_AFFIXES: AffixDef[] = DAMAGE_TYPES
  .filter(t => t !== 'physical')
  .map(t => fam({
    id: `pen_${t}`, kind: 'suffix', themes: [CASTER],
    names: [PEN_NAMES[t] ?? `of ${cap(t)} Piercing`],
    stat: `${t}Pen`, top: 0.1, floor: 0.25, count: 3,
    baseTags: ['ring', 'amulet', 'quiver', 'weapon'], weight: 40,
  }));

const ADDED_NAMES: Record<string, string> = {
  physical: 'Jagged', fire: 'Flaming', cold: 'Chilling',
  lightning: 'Charged', chaos: 'Vile',
};

/** Flat added-damage prefixes — hands, jewelry, and the future weapon lanes. */
const ADDED_AFFIXES: AffixDef[] = DAMAGE_TYPES.map(t => fam({
  id: `added_${t}`, kind: 'prefix', themes: t === 'physical' ? [MARTIAL] : [CASTER, MARTIAL],
  names: [ADDED_NAMES[t] ?? cap(t)],
  stat: `added${cap(t)}`, top: t === 'physical' ? 9 : 11, floor: 0.18,
  baseTags: ['gloves', 'ring', 'amulet', 'quiver', 'weapon'], weight: 80,
}));

/** %-increased damage prefixes by skill tag — the build-lane amplifiers. */
const LANE_THEME: Record<string, string[]> = {
  melee: [MARTIAL], spell: [CASTER], projectile: [RANGER], minion: [SUMMONER],
  physical: [MARTIAL], fire: [CASTER], cold: [CASTER], lightning: [CASTER], chaos: [CASTER],
  channel: [CASTER], construct: [SUMMONER], conjure: [CASTER], javelin: [MARTIAL, RANGER], writ: [CASTER], optic: [CASTER, RANGER], armature: [CASTER, MARTIAL, SUMMONER], telluric: [CASTER, MARTIAL], caparison: [MARTIAL, RANGER, SUMMONER], syzygy: [CASTER, MARTIAL], cultivar: [CASTER, RANGER, SUMMONER], leyden: [CASTER, MARTIAL, RANGER],
};
const DAMAGE_LANES: { key: string; tag: SkillTag; name: string; weight?: number }[] = [
  { key: 'melee', tag: 'melee', name: 'Brutal' },
  { key: 'spell', tag: 'spell', name: 'Arcane' },
  { key: 'projectile', tag: 'projectile', name: 'Fletched' },
  { key: 'minion', tag: 'minion', name: 'Commanding' },
  { key: 'aoe', tag: 'aoe', name: 'Vast' },
  { key: 'physical', tag: 'physical', name: 'Savage' },
  { key: 'fire', tag: 'fire', name: 'Pyric' },
  { key: 'cold', tag: 'cold', name: 'Rimed' },
  { key: 'lightning', tag: 'lightning', name: 'Voltaic' },
  { key: 'chaos', tag: 'chaos', name: 'Baleful' },
  // The ARCHETYPE lanes — narrower tags, slightly leaner weights: every
  // registered delivery archetype gets a build-lane amplifier of its own
  // (channelers, construct engineers, storm-callers, javelineers, scriveners).
  { key: 'channel', tag: 'channel', name: 'Torrential', weight: 55 },
  { key: 'construct', tag: 'construct', name: 'Artificed', weight: 55 },
  { key: 'conjure', tag: 'conjure', name: 'Stormcalling', weight: 55 },
  { key: 'javelin', tag: 'javelin', name: 'Impaling', weight: 55 },
  { key: 'writ', tag: 'writ', name: 'Liturgical', weight: 55 },
  { key: 'optic', tag: 'optic', name: 'Catoptric', weight: 55 },
  { key: 'armature', tag: 'armature', name: 'Articulated', weight: 55 },
  { key: 'telluric', tag: 'telluric', name: 'Sideritic', weight: 55 },
  { key: 'caparison', tag: 'caparison', name: 'Caparisoned', weight: 55 },
  { key: 'syzygy', tag: 'syzygy', name: 'Equinoctial', weight: 55 },
  { key: 'cultivar', tag: 'cultivar', name: 'Verdant', weight: 55 },
  { key: 'leyden', tag: 'leyden', name: 'Galvanic', weight: 55 },
];
const DAMAGE_AFFIXES: AffixDef[] = DAMAGE_LANES.map(l => fam({
  id: `dmg_${l.key}`, kind: 'prefix', themes: LANE_THEME[l.key],
  names: [l.name],
  stat: 'damage', modKind: 'increased', tags: [l.tag],
  top: 0.24, floor: 0.2, weight: l.weight ?? 70,
}));

const APPLY_NAMES: Record<string, string> = {
  burn: 'of Immolation', bleed: 'of Laceration', poison: 'of Venom',
  chill: 'of Rime', shock: 'of Static',
};

/** Ailment-chance suffixes over the generated apply_<status> stat family. */
const APPLY_AFFIXES: AffixDef[] = Object.keys(APPLY_NAMES).map(s => fam({
  id: `apply_${s}`, kind: 'suffix',
  names: [APPLY_NAMES[s]],
  stat: `apply_${s}`, top: 0.22, floor: 0.25, count: 4, weight: 55,
}));

/** FOUNT CAPACITY suffixes — "+1 maximum Life Fount", generated over the
 *  CHARGE registry's own chargeCap_<id> family (charges.ts chargeCapStat),
 *  never a hand-spelled stat id: a fount that registers tomorrow ships its
 *  gear roll when its definition opts into capacity affixes.
 *  Integer ladder in 'of Reserves' shape — one tier, +1, no exquisite: a
 *  fount holds whole sips, so a fractional roll would be a lie. */
const FOUNT_CHARGES = Object.entries(CHARGE_DEFS).filter(([, d]) => d.capacityAffix);
const FOUNT_AFFIXES: AffixDef[] = FOUNT_CHARGES.map(([id, d]) => fam({
  id: `fount_cap_${id}`, kind: 'suffix', themes: [SUSTAIN],
  names: [`of the Brimming ${d.label}`],
  stat: chargeCapStat(id), top: 1, floor: 1, count: 1, exquisite: false,
  baseTags: ['belt', 'ring', 'amulet'], weight: 20,
}));

/** "+1 to <Class> Skills" — one family per registered class, resolving
 *  DYNAMICALLY against that class's live starting bar (classes.ts
 *  classSkillStat + recalcSeat). Integer ladder: T1 grants +1; the
 *  EXQUISITE grants +2 — a chase blue amulet for every archetype. */
const CLASS_SKILL_AFFIXES: AffixDef[] = CLASSES.map(c => ({
  id: `class_skills_${c.id}`,
  kind: 'suffix' as AffixKind,
  family: `class_skills_${c.id}`,
  names: [`of the ${c.name}`],
  lines: [{ stat: classSkillStat(c.id), kind: 'flat' as ModKind }],
  tiers: [
    {
      ilvl: ITEM_CFG.tierBreaks[Math.max(0, ITEM_CFG.tierBreaks.length - 2)] + ITEM_CFG.exquisite.ilvlPad,
      ranges: [[2, 2]] as [number, number][],
      weight: Math.round(100 * ITEM_CFG.exquisite.weightFrac),
      magicOnly: true,
    },
    { ilvl: 8, ranges: [[1, 1]] as [number, number][], weight: 100 },
  ],
  weight: 22,
  tags: ['amulet', 'helmet'],
}));

/** THE WORN GRAFT catalog (engine/skills.ts slotGraftStat; injection at
 *  World.recalcSeat) — "the skill in Skill Slot N is granted <gem>": one
 *  suffix per (wild support gem × bar seat), GENERATED from the same
 *  registries the drop roller serves. Every dial is a dial, never a literal:
 *  · familyWeight is the TOTAL pick mass of the WHOLE catalog — per-row
 *    weight = familyWeight × the gem's own drop-weight share ÷ BAR_SLOTS,
 *    so the catalog collectively stays chase-rare however many gems
 *    register, and rarer gems mint rarer grafts (the shelf's own odds,
 *    never a parallel valuation).
 *  · A gem with drop weight 0 never enters the ROLLED pool — the structural
 *    drop-restriction boundary. Unique/vestige lines may still write its
 *    stat: ITEM-EXCLUSIVE supports ride the same family by construction.
 *  · Integer ladder in CLASS_SKILL_AFFIXES' exact shape: T1 grants Level 1,
 *    the EXQUISITE grants Level 2 blue-only. Uniques may author up to
 *    MAX_SUPPORT_LEVEL. */
export const SLOTGRAFT_CFG = {
  familyWeight: 30,
  minIlvl: 8,
  baseTags: ['gloves', 'ring', 'amulet'],
  slotNames: ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth'],
};
const SLOTGRAFT_GEMS = SUPPORT_LIST.filter(d => d.weight > 0);
const SLOTGRAFT_GEM_MASS = SLOTGRAFT_GEMS.reduce((s, d) => s + d.weight, 0);
const SLOTGRAFT_AFFIXES: AffixDef[] = SLOTGRAFT_GEMS.flatMap(d =>
  Array.from({ length: BAR_SLOTS }, (_, i): AffixDef => ({
    id: `slotgraft_${i + 1}_${d.id}`,
    kind: 'suffix' as AffixKind,
    family: `slotgraft_${i + 1}_${d.id}`,
    names: [`of the ${SLOTGRAFT_CFG.slotNames[i] ?? `${i + 1}th`} Finger`],
    lines: [{ stat: slotGraftStat(i + 1, d.id), kind: 'flat' as ModKind }],
    tiers: [
      {
        ilvl: ITEM_CFG.tierBreaks[Math.max(0, ITEM_CFG.tierBreaks.length - 2)] + ITEM_CFG.exquisite.ilvlPad,
        ranges: [[2, 2]] as [number, number][],
        weight: Math.round(100 * ITEM_CFG.exquisite.weightFrac),
        magicOnly: true,
      },
      { ilvl: SLOTGRAFT_CFG.minIlvl, ranges: [[1, 1]] as [number, number][], weight: 100 },
    ],
    weight: SLOTGRAFT_CFG.familyWeight * (d.weight / SLOTGRAFT_GEM_MASS) / BAR_SLOTS,
    tags: SLOTGRAFT_CFG.baseTags,
  })));

// ------------------------------------------------------- THE RELIC REGISTER --
// THE RELIQUARY's own words (engine/containers.ts, data/containers.ts,
// data/itembases.ts relic families — docs/engine/containers.md). Relic
// bases roll under THE POOL LAW 'explicit' (ItemBaseDef.affixPool): only a
// family that NAMES the 'relic' tag reaches them, so this register is the
// whole relic gamut and the armour wardrobe never leaks in. Authored tops
// receive RELIQUARY_CFG.baseline once. The account's narrow value windows
// replace the gear ladder; levels unlock families, the Vault grows power.
// The footprint (ItemBaseDef.affixCap) prices how many words one piece may
// carry. The elemental damage lanes reuse DAMAGE_LANES (a 'Pyric Charm'
// speaks the same word a 'Pyric Casque' does — one vocabulary).
const RELIC_TAGS = ['relic'];
const RELIC_RES_NAMES: Record<string, string> = {
  fire: 'of Embers', cold: 'of Frost', lightning: 'of Sparks', chaos: 'of Ashes',
};
export const RELIC_PREFIXES: AffixDef[] = [
  fam({
    id: 'relic_life', kind: 'prefix',
    names: ['Stalwart', 'Hardy', 'Sound'],
    stat: 'life', top: 32, baseTags: RELIC_TAGS, weight: 110,
  }),
  fam({
    id: 'relic_mana', kind: 'prefix', themes: [CASTER],
    names: ['Lucid', 'Clear'],
    stat: 'mana', top: 24, baseTags: RELIC_TAGS, weight: 80,
  }),
  fam({
    id: 'relic_es', kind: 'prefix', themes: [CASTER],
    names: ['Veiled', 'Shrouded'],
    stat: 'energyShield', top: 18, baseTags: RELIC_TAGS, weight: 60,
  }),
  fam({
    id: 'relic_armor', kind: 'prefix', themes: [DEFENSE],
    names: ['Ironbound', 'Studded'],
    stat: 'armor', modKind: 'increased', top: 0.12, baseTags: RELIC_TAGS, weight: 60,
  }),
  fam({
    id: 'relic_evasion', kind: 'prefix', themes: [RANGER],
    names: ['Fleet', 'Nimble'],
    stat: 'evasion', modKind: 'increased', top: 0.12, baseTags: RELIC_TAGS, weight: 60,
  }),
  fam({
    id: 'relic_damage', kind: 'prefix',
    names: ['Fierce', 'Keen'],
    stat: 'damage', modKind: 'increased', top: 0.08, baseTags: RELIC_TAGS, weight: 70,
  }),
  ...DAMAGE_LANES.map(l => fam({
    id: `relic_dmg_${l.key}`, kind: 'prefix', themes: LANE_THEME[l.key],
    names: [l.name],
    stat: 'damage', modKind: 'increased', tags: [l.tag],
    top: 0.11, baseTags: RELIC_TAGS, weight: Math.round((l.weight ?? 70) * 0.7),
  })),
  fam({
    id: 'relic_minion_damage', kind: 'prefix', themes: [SUMMONER],
    names: ["Overseer's", "Herder's"],
    stat: 'minionDamage', modKind: 'increased', top: 0.14, baseTags: RELIC_TAGS, weight: 50,
  }),
  fam({
    id: 'relic_minion_life', kind: 'prefix', themes: [SUMMONER],
    names: ["Shepherd's", "Keeper's"],
    stat: 'minionLife', modKind: 'increased', top: 0.16, baseTags: RELIC_TAGS, weight: 50,
  }),
  fam({
    id: 'relic_area', kind: 'prefix',
    names: ['Sweeping', 'Broad'],
    stat: 'aoeRadius', modKind: 'increased', top: 0.08, baseTags: RELIC_TAGS, weight: 45,
  }),
  fam({
    id: 'relic_projectile_speed', kind: 'prefix', themes: [RANGER],
    names: ['Swift', 'Darting'],
    stat: 'projectileSpeed', modKind: 'increased', top: 0.12, baseTags: RELIC_TAGS, weight: 45,
  }),
  fam({
    id: 'relic_duration', kind: 'prefix',
    names: ['Lasting', 'Lingering'],
    stat: 'effectDuration', modKind: 'increased', top: 0.1, baseTags: RELIC_TAGS, weight: 45,
  }),
  // Conditional budgets reward a narrower play style, using ordinary actor
  // conditions and victim tags. Their discovery levels live in reliquary.ts.
  fam({
    id: 'relic_planted', kind: 'prefix', names: ['Rooted', 'Settled'],
    stat: 'damage', modKind: 'increased', when: 'stationary',
    top: 0.18, baseTags: RELIC_TAGS, weight: 40,
  }),
  fam({
    id: 'relic_reprisal', kind: 'prefix', names: ['Retaliatory', 'Defiant'], themes: [DEFENSE, MARTIAL],
    stat: 'damage', modKind: 'increased', when: 'recentlyBlocked',
    top: 0.22, baseTags: RELIC_TAGS, weight: 35,
  }),
  fam({
    id: 'relic_execution', kind: 'prefix', names: ["Headsman's", "Executioner's"],
    stat: 'damage', modKind: 'increased', tags: ['vs:lowLife'],
    top: 0.2, baseTags: RELIC_TAGS, weight: 35,
  }),
  fam({
    id: 'relic_opportunist', kind: 'prefix', names: ['Opportunistic', 'Watchful'],
    stat: 'damage', modKind: 'increased', tags: ['vs:hardCC'],
    top: 0.24, baseTags: RELIC_TAGS, weight: 30,
  }),
  fam({
    id: 'relic_variety', kind: 'prefix', names: ['Manyvoiced', 'Versatile'],
    stat: 'damage', modKind: 'increased', when: 'comboVaried',
    top: 0.26, baseTags: RELIC_TAGS, weight: 30,
  }),
  fam({
    id: 'relic_repetition', kind: 'prefix', names: ['Unwavering', 'Practiced'],
    stat: 'damage', modKind: 'increased', when: 'comboRepeated',
    top: 0.22, baseTags: RELIC_TAGS, weight: 30,
  }),
  ...AFFIX_EXPANSION.relicPrefixes,
  ...AFFIX_PASS2.relicPrefixes,
];
export const RELIC_SUFFIXES: AffixDef[] = [
  fam({
    id: 'relic_attack_speed', kind: 'suffix', themes: [MARTIAL, RANGER],
    names: ['of Haste', 'of Quickness'],
    stat: 'attackSpeed', modKind: 'increased', top: 0.05, baseTags: RELIC_TAGS, weight: 60,
  }),
  fam({
    id: 'relic_cast_speed', kind: 'suffix', themes: [CASTER],
    names: ['of Fluency', 'of Cadence'],
    stat: 'castSpeed', modKind: 'increased', top: 0.05, baseTags: RELIC_TAGS, weight: 60,
  }),
  fam({
    id: 'relic_move', kind: 'suffix',
    names: ['of the Stride', 'of the Step'],
    stat: 'moveSpeed', modKind: 'increased', top: 0.04, baseTags: RELIC_TAGS, weight: 40,
  }),
  fam({
    id: 'relic_crit', kind: 'suffix',
    names: ['of Precision', 'of the Eye'],
    stat: 'critChance', top: 0.02, baseTags: RELIC_TAGS, weight: 50,
  }),
  fam({
    id: 'relic_crit_multi', kind: 'suffix',
    names: ['of Ruin', 'of Wounding'],
    stat: 'critMulti', top: 0.12, baseTags: RELIC_TAGS, weight: 45,
  }),
  fam({
    id: 'relic_regen', kind: 'suffix', themes: [SUSTAIN],
    names: ['of Mending', 'of Knitting'],
    stat: 'lifeRegen', top: 2.4, baseTags: RELIC_TAGS, weight: 60,
  }),
  fam({
    id: 'relic_mana_regen', kind: 'suffix', themes: [CASTER],
    names: ['of Clarity', 'of Focus'],
    stat: 'manaRegen', top: 1.6, baseTags: RELIC_TAGS, weight: 55,
  }),
  ...(['fire', 'cold', 'lightning', 'chaos'] as const).map(t => fam({
    id: `relic_res_${t}`, kind: 'suffix', themes: [DEFENSE],
    names: [RELIC_RES_NAMES[t]],
    stat: `${t}Res`, top: 0.12, baseTags: RELIC_TAGS, weight: t === 'chaos' ? 35 : 55,
  })),
  fam({
    id: 'relic_all_res', kind: 'suffix', themes: [DEFENSE],
    names: ['of Warding', 'of the Bulwark'],
    lines: [
      { stat: 'fireRes', kind: 'flat' },
      { stat: 'coldRes', kind: 'flat', sharedRoll: true },
      { stat: 'lightningRes', kind: 'flat', sharedRoll: true },
    ],
    top: 0.05, baseTags: RELIC_TAGS, weight: 35,
  }),
  fam({
    id: 'relic_cooldown', kind: 'suffix',
    names: ['of Readiness', 'of Recall'],
    stat: 'cooldownRecovery', modKind: 'increased', top: 0.06, baseTags: RELIC_TAGS, weight: 40,
  }),
  fam({
    id: 'relic_leech', kind: 'suffix', themes: [SUSTAIN],
    names: ['of the Leech', 'of the Tick'],
    stat: 'lifeLeech', top: 0.008, baseTags: RELIC_TAGS, weight: 35, exquisite: false,
  }),
  fam({
    id: 'relic_luck', kind: 'suffix',
    names: ['of Fortune', 'of Chance'],
    stat: 'luck', top: 0.04, baseTags: RELIC_TAGS, weight: 30,
  }),
  fam({
    id: 'relic_accuracy', kind: 'suffix', themes: [MARTIAL, RANGER],
    names: ['of Aim', 'of the Mark'],
    stat: 'accuracy', top: 36, baseTags: RELIC_TAGS, weight: 50,
  }),
  fam({
    id: 'relic_recovery', kind: 'suffix', names: ['of the Second Breath', 'of Endurance'], themes: [SUSTAIN],
    stat: 'lifeRegen', when: 'lowLife',
    top: 5, baseTags: RELIC_TAGS, weight: 40,
  }),
  fam({
    id: 'relic_escape', kind: 'suffix', names: ['of the Narrow Escape', 'of Escape'], themes: [RANGER],
    stat: 'moveSpeed', modKind: 'increased', when: 'recentlyEvaded',
    top: 0.1, baseTags: RELIC_TAGS, weight: 35,
  }),
  fam({
    id: 'relic_recharge', kind: 'suffix', names: ['of the Flowing Veil', 'of the Veil'], themes: [CASTER],
    stat: 'castSpeed', modKind: 'increased', when: 'esRecharging',
    top: 0.12, baseTags: RELIC_TAGS, weight: 30,
  }),
  fam({
    id: 'relic_pursuit', kind: 'suffix', names: ['of Relentless Pursuit', 'of Pursuit'], themes: [MARTIAL, RANGER],
    stat: 'attackSpeed', modKind: 'increased', when: 'recentlyMoved',
    top: 0.12, baseTags: RELIC_TAGS, weight: 35,
  }),
  fam({
    id: 'relic_writ_cadence', kind: 'suffix', names: ['of the Bailiff', 'of Due Process'], themes: [CASTER],
    lines: [{ stat: 'writTickRate', kind: 'increased' }, { stat: 'writHostDamage', kind: 'increased', sharedRoll: true }],
    top: [0.09, 0.12], baseTags: RELIC_TAGS, weight: 28,
  }),
  fam({
    id: 'relic_optic_glare', kind: 'suffix', names: ['of the Speculum', 'of Collimation'], themes: [CASTER, RANGER],
    lines: [{ stat: 'opticGain', kind: 'increased' }, { stat: 'opticRange', kind: 'increased', sharedRoll: true }],
    top: [0.1, 0.14], baseTags: RELIC_TAGS, weight: 28,
  }),
  fam({
    id: 'relic_armature_wire', kind: 'suffix', names: ['of the Marionette', 'of Taut Wire'], themes: [CASTER, MARTIAL, SUMMONER],
    lines: [{ stat: 'armatureGain', kind: 'increased' }, { stat: 'catenaryDamage', kind: 'increased', sharedRoll: true }],
    top: [0.1, 0.16], baseTags: RELIC_TAGS, weight: 28,
  }),
  fam({
    id: 'relic_telluric_flux', kind: 'suffix', names: ['of the Lodestar', 'of Coercion'], themes: [CASTER, MARTIAL],
    lines: [{ stat: 'telluricGain', kind: 'increased' }, { stat: 'fluxDischarge', kind: 'increased', sharedRoll: true }],
    top: [0.1, 0.15], baseTags: RELIC_TAGS, weight: 28,
  }),
  fam({
    id: 'relic_caparison_barding', kind: 'suffix', names: ['of the Peytral', 'of the Outrider'], themes: [MARTIAL, RANGER, SUMMONER],
    lines: [{ stat: 'caparisonGain', kind: 'increased' }, { stat: 'bardingIntercept', kind: 'flat', sharedRoll: true }],
    top: [0.1, 0.08], baseTags: RELIC_TAGS, weight: 28,
  }),
  fam({
    id: 'relic_syzygy_pendulum', kind: 'suffix', names: ['of the Syzygy', 'of the Equinox'], themes: [CASTER, MARTIAL],
    lines: [{ stat: 'syzygyGain', kind: 'increased' }, { stat: 'equinoxBurst', kind: 'increased', sharedRoll: true }],
    top: [0.1, 0.14], baseTags: RELIC_TAGS, weight: 28,
  }),
  fam({
    id: 'relic_cultivar_scion', kind: 'suffix', names: ['of the Cultivar', 'of the Scion'], themes: [CASTER, RANGER, SUMMONER],
    lines: [{ stat: 'cultivarGain', kind: 'increased' }, { stat: 'scionPotency', kind: 'increased', sharedRoll: true }],
    top: [0.1, 0.14], baseTags: RELIC_TAGS, weight: 28,
  }),
  fam({
    id: 'relic_leyden_crucible', kind: 'suffix', names: ['of the Leyden Jar', 'of Rebound'], themes: [CASTER, MARTIAL, RANGER],
    lines: [{ stat: 'leydenGain', kind: 'increased' }, { stat: 'reboundPotency', kind: 'increased', sharedRoll: true }],
    top: [0.1, 0.14], baseTags: RELIC_TAGS, weight: 28,
  }),
  ...AFFIX_EXPANSION.relicSuffixes,
  ...AFFIX_PASS2.relicSuffixes,
];
/** The whole register, prefix and suffix — the census the probe and any
 *  themed cache read (never a scattered literal). */
export const RELIC_AFFIXES: readonly AffixDef[] = [...RELIC_PREFIXES, ...RELIC_SUFFIXES];

// ------------------------------------------------------------- prefixes ----

const PREFIXES: AffixDef[] = [
  {
    id: 'creeper_barrow', family: 'creeper_barrow', kind: 'prefix',
    names: ['Barrowbound'], tags: ['ring', 'amulet'], weight: 12,
    lines: [{ stat: creeperCountStat('barrow'), kind: 'flat' }],
    tiers: [{ ilvl: 14, ranges: [[1, 1]], weight: 100 }],
  },
  {
    id: 'satellite_rime_wake', family: 'satellite_rime_wake', kind: 'prefix',
    names: ['Rimebound'], tags: ['ring', 'amulet'], weight: 14,
    lines: [{ stat: satelliteCountStat('rime_wake'), kind: 'flat' }],
    tiers: [{ ilvl: 16, ranges: [[1, 1]], weight: 100 }],
  },
  {
    id: 'guardian_graveglass', family: 'guardian_graveglass', kind: 'prefix',
    names: ['Glasskept'], tags: ['ring', 'amulet'], weight: 10,
    lines: [{ stat: guardianCountStat('graveglass'), kind: 'flat' }],
    tiers: [{ ilvl: 20, ranges: [[1, 1]], weight: 100 }],
  },
  {
    id: 'satellite_storm_wake', family: 'satellite_storm_wake', kind: 'prefix',
    names: ['Stormbound'], tags: ['ring', 'amulet'], weight: 14,
    lines: [{ stat: satelliteCountStat('storm_wake'), kind: 'flat' }],
    tiers: [{ ilvl: 16, ranges: [[1, 1]], weight: 100 }],
  },
  {
    id: 'aurora_pall', family: 'aurora_pall', kind: 'prefix',
    names: ['Pallbound'], tags: ['ring', 'amulet'], weight: 12,
    lines: [{ stat: auroraCapacityStat('pall'), kind: 'flat' }],
    tiers: [{ ilvl: 18, ranges: [[8, 8]], weight: 100 }],
  },
  {
    id: 'satellite_cinder_wake', family: 'satellite_cinder_wake', kind: 'prefix',
    names: ['Cinderbound'], tags: ['ring', 'amulet'], weight: 14,
    lines: [{ stat: satelliteCountStat('cinder_wake'), kind: 'flat' }],
    tiers: [{ ilvl: 12, ranges: [[1, 1]], weight: 100 }],
  },
  {
    id: 'satellite_iron_wake', family: 'satellite_iron_wake', kind: 'prefix',
    names: ['Wakebound'], tags: ['ring', 'amulet'], weight: 18,
    lines: [{ stat: satelliteCountStat('iron_wake'), kind: 'flat' }],
    tiers: [{ ilvl: 8, ranges: [[1, 1]], weight: 100 }],
  },
  ...RELIC_PREFIXES,
  fam({
    id: 'life', kind: 'prefix',
    names: ['Colossal', 'Virile', 'Vigorous', 'Stout', 'Hale'],
    stat: 'life', top: 85, floor: 0.08, count: 6, weight: 130,
  }),
  fam({
    id: 'mana', kind: 'prefix', themes: [CASTER],
    names: ['Azure', 'Cerulean', 'Sapphirine', 'Beryl'],
    stat: 'mana', top: 60, floor: 0.1, weight: 100,
  }),
  // The whole defense wardrobe — local flat / local % / global % for every
  // registered DefenseKind — is GENERATED above (DEFENSE_GAMUT).
  ...DEFENSE_AFFIXES,
  fam({
    id: 'thorns', kind: 'prefix', themes: [DEFENSE],
    names: ['Bristling', 'Barbed', 'Spiked'],
    stat: 'thorns', top: 25, floor: 0.15, baseTags: ['chest', 'belt'], weight: 60,
  }),
  fam({
    id: 'minion_damage', kind: 'prefix', themes: [SUMMONER],
    names: ["Tyrant's", "Overseer's", "Taskmaster's"],
    stat: 'minionDamage', modKind: 'increased', top: 0.3, floor: 0.2,
    baseTags: ['helmet', 'amulet'], weight: 60,
  }),
  fam({
    id: 'minion_life', kind: 'prefix', themes: [SUMMONER],
    names: ["Warden's", "Shepherd's", "Keeper's"],
    stat: 'minionLife', modKind: 'increased', top: 0.35, floor: 0.2,
    baseTags: ['helmet', 'amulet'], weight: 60,
  }),
  // The summoner's TEMPO lane — minion action speed, the third leg beside
  // damage and life (attackSpeed/castSpeed never reach the horde).
  fam({
    id: 'minion_haste', kind: 'prefix', themes: [SUMMONER],
    names: ["Drillmaster's", "Drover's"],
    stat: 'minionHaste', modKind: 'increased', top: 0.2, floor: 0.25, count: 4,
    baseTags: ['helmet', 'amulet', 'gloves'], weight: 50,
  }),
  // The summoner's UPKEEP lane — the regen-rate multiplier beside damage,
  // life and tempo: one word quickening the crew's WHOLE regeneration
  // (the bake forwards it as 'increased' on both minion lanes, so it
  // multiplies flat and percent regen alike — worthless bare, compounding
  // on an invested court).
  fam({
    id: 'minion_regen_rate', kind: 'prefix', themes: [SUMMONER],
    names: ["Fleshwright's", "Boneknitter's", "Stitcher's"],
    stat: 'minionRegenRate', modKind: 'increased', top: 0.3, floor: 0.25, count: 4,
    baseTags: ['helmet', 'amulet'], weight: 45,
  }),
  // THE COLONY PASS's wardrobe (engine/lite.ts): trample mass on the feet
  // that do the crushing; ply rend on the hands that do the cutting. Both
  // niche by design (swarm counterplay), weighted below the staples.
  fam({
    id: 'trample_mass', kind: 'suffix', themes: [MARTIAL],
    names: ['of Trampling', 'of the Stampede'],
    stat: 'trample', top: 1.2, floor: 0.25, count: 4,
    baseTags: ['boots'], weight: 40,
  }),
  fam({
    id: 'ply_rend', kind: 'suffix', themes: [MARTIAL],
    names: ['of Culling', "of the Exterminator"],
    stat: 'plyRend', top: 2, floor: 0.5, count: 2,
    baseTags: ['gloves'], weight: 30,
  }),
  // THE WAGON'S SECOND HORSE (world.ts corpseBatch): every corpse-handling
  // cast loads MORE bodies — the plural feast eats a second corpse, the
  // fromCorpse raise stands a second thrall, and the sweep reaches farther
  // for both. The corpse_wagon gem taught the lever; the necromancer's tree
  // and this suffix are how a build reaches it without spending the socket.
  // WHOLE BODIES ONLY — one tier, +1, no exquisite: the engine rounds the
  // count, so a fractional roll would read as a corpse that isn't there.
  fam({
    id: 'corpse_batch', kind: 'suffix', themes: [SUMMONER],
    names: ['of the Charnel Wagon', 'of the Second Body'],
    stat: 'corpseBatch', top: 1, floor: 1, count: 1, exquisite: false,
    baseTags: ['helmet', 'amulet', 'gloves'], weight: 25,
  }),
  // LIVING WRITS — toll cadence, binding reach, and executioner's bonus vs
  // condemned bearers.
  fam({
    id: 'writ_cadence', kind: 'suffix', themes: [CASTER],
    names: ['of Due Process', 'of the Bailiff', 'of the Docket'],
    lines: [{ stat: 'writTickRate', kind: 'increased' }, { stat: 'writBindRange', kind: 'increased' }],
    top: [0.16, 0.22], floor: 0.25, count: 3,
    baseTags: ['amulet', 'ring', 'gloves'], weight: 36,
  }),
  fam({
    id: 'writ_inquisition', kind: 'suffix', themes: [CASTER, MARTIAL],
    names: ['of Summary Judgment', 'of Foreclosure'],
    stat: 'damage', modKind: 'increased', tags: ['vs:writBound'],
    top: 0.32, floor: 0.28, count: 3,
    baseTags: ['amulet', 'ring', 'gloves', 'helmet'], weight: 30,
  }),
  // CATOPTRIC & DIOPTRIC OPTICS — lens/mirror magnification, aperture reach,
  // Solar Flare discharge, and ambient glint tempo.
  fam({
    id: 'optic_collimation', kind: 'suffix', themes: [CASTER, RANGER],
    names: ['of the Speculum', 'of Collimation', 'of Quicksilver'],
    lines: [{ stat: 'opticGain', kind: 'increased' }, { stat: 'opticRange', kind: 'increased' }],
    top: [0.18, 0.24], floor: 0.25, count: 3,
    baseTags: ['amulet', 'ring', 'gloves', 'helmet'], weight: 34,
  }),
  fam({
    id: 'optic_dispersion', kind: 'suffix', themes: [CASTER, SUMMONER],
    names: ['of Crown-Flint', 'of the Observatory', 'of Solar Glare'],
    lines: [{ stat: 'opticFlareDamage', kind: 'flat' }, { stat: 'constructCastRate', kind: 'increased' }],
    top: [0.36, 0.16], floor: 0.28, count: 3,
    baseTags: ['amulet', 'ring', 'gloves', 'helmet'], weight: 30,
  }),
  // STRINGS OF THE BONE ARMATURE — crux-wire projection, catenary span, and
  // barbed wire-shear tension.
  fam({
    id: 'armature_rigging', kind: 'suffix', themes: [CASTER, MARTIAL],
    names: ['of the Crux', 'of Silver Strings', 'of the Grand Guignol'],
    lines: [{ stat: 'armatureGain', kind: 'increased' }, { stat: 'armatureRange', kind: 'increased' }],
    top: [0.18, 0.24], floor: 0.25, count: 3,
    baseTags: ['amulet', 'ring', 'gloves', 'helmet'], weight: 34,
  }),
  fam({
    id: 'armature_catenary', kind: 'suffix', themes: [MARTIAL, SUMMONER],
    names: ['of Taut Wire', 'of Piano-Wire', 'of the Marionette'],
    lines: [{ stat: 'catenaryDamage', kind: 'increased' }, { stat: 'constructCastRate', kind: 'increased' }],
    top: [0.32, 0.16], floor: 0.28, count: 3,
    baseTags: ['amulet', 'ring', 'gloves', 'helmet'], weight: 30,
  }),
  // MONSTER-INFREQUENT lines — roll ONLY on mi_<theme> bases (the same tag
  // gate as everything else; see data/infrequents.ts). Each theme gets one
  // signature family, exquisite included: a magic Goblin Scrapper can carry
  // the greediest Scavenger's roll in the game.
  fam({
    id: 'mi_goblin_scavenger', kind: 'prefix',
    names: ["Kleptocrat's", "Scavenger's", "Mudgrubber's"],
    lines: [{ stat: 'lifeOnKill', kind: 'flat' }, { stat: 'manaOnKill', kind: 'flat' }],
    top: [10, 7], floor: 0.25, count: 4, baseTags: ['mi_goblin'], weight: 90,
  }),
  fam({
    id: 'mi_bandit_extortion', kind: 'prefix',
    names: ["Highwayman's", "Extortioner's", "Footpad's"],
    lines: [{ stat: 'lifeLeech', kind: 'flat' }, { stat: 'manaLeech', kind: 'flat' }],
    top: [0.035, 0.035], floor: 0.3, count: 3, baseTags: ['mi_bandit'], weight: 90,
  }),
  fam({
    id: 'mi_undead_gravecaller', kind: 'prefix',
    names: ["Lichgate", "Gravecaller's", "Mournful"],
    lines: [{ stat: 'minionDamage', kind: 'increased' }, { stat: 'minionRegen', kind: 'flat' }],
    top: [0.35, 3], floor: 0.25, count: 4, baseTags: ['mi_undead'], weight: 90,
  }),
  fam({
    id: 'mi_gnoll_packlaw', kind: 'prefix',
    names: ["Alpha's", "Packhunter's", "Carrion"],
    lines: [{ stat: 'apply_bleed', kind: 'flat' }, { stat: 'moveSpeed', kind: 'increased' }],
    top: [0.12, 0.08], floor: 0.3, count: 3, baseTags: ['mi_gnoll'], weight: 90,
  }),
  fam({
    id: 'mi_abyssal_horologe', kind: 'prefix',
    names: ['Unhoured', "Horologist's", 'Pendulous'],
    lines: [{ stat: 'castSpeed', kind: 'increased' }, { stat: 'cooldownRecovery', kind: 'increased' }],
    top: [0.09, 0.12], floor: 0.3, count: 3, baseTags: ['mi_abyssal'], weight: 90,
  }),

  // THE ROYAL REGISTER — the Swarming's spoils. Royal-jelly caches FORCE one
  // of these three via LootEntry.withFamily; the thin natural weight keeps
  // the words rollable in the wild (never cache-locked, never common there).
  // Hybrids of proven stats in the hive's own voice: the jelly FEEDS, the
  // plate SHELLS, the wing HURRIES (suffix sibling among the suffixes).
  fam({
    id: 'royal_jelly', kind: 'prefix', themes: [SUSTAIN],
    names: ['Queensmeal', 'Royal-Fed', 'Jelly-Fat'],
    lines: [{ stat: 'life', kind: 'flat' }, { stat: 'lifeRegen', kind: 'flat' }],
    top: [48, 3.5], floor: 0.2, count: 4,
    baseTags: ['chest', 'belt', 'amulet'], weight: 12,
  }),
  fam({
    id: 'chitin_plate', kind: 'prefix', themes: [DEFENSE],
    names: ['Sovereign-Shelled', 'Chitin-Clad', 'Wax-Sealed'],
    lines: [
      { stat: DEFENSE_KINDS['armor'].stat, kind: 'flat', local: true },
      { stat: DEFENSE_KINDS['poise'].stat, kind: 'flat', local: true },
    ],
    top: [95, 32], floor: 0.15, count: 4,
    baseTags: ['chest', 'helmet'], weight: 12,
  }),

  // THE DROWNED REGISTER — the Wraithsail's spoils (the Royal Register's
  // grammar, the sea's voice). Wreck-hold coffers FORCE one of these three
  // via LootEntry.withFamily; the same thin natural weight keeps the words
  // rollable in the wild. The REGALIA gleams (a second life of cold light),
  // the CRUST armors what the reef claimed, the TIDE hurries what it wore
  // smooth (suffix sibling among the suffixes).
  fam({
    id: 'drowned_regalia', kind: 'prefix', themes: [DEFENSE, CASTER],
    names: ['Sunken-Crowned', 'Pale-Vested', 'Court-Drowned'],
    lines: [
      { stat: DEFENSE_KINDS['energyShield'].stat, kind: 'flat', local: true },
      { stat: 'mana', kind: 'flat' },
    ],
    top: [52, 36], floor: 0.2, count: 4,
    baseTags: ['chest', 'helmet'], weight: 12,
  }),
  fam({
    id: 'barnacle_crust', kind: 'prefix', themes: [DEFENSE, SUSTAIN],
    names: ['Barnacled', 'Reef-Grown', 'Hull-Crusted'],
    lines: [
      { stat: DEFENSE_KINDS['armor'].stat, kind: 'flat', local: true },
      { stat: 'life', kind: 'flat' },
    ],
    top: [78, 34], floor: 0.15, count: 4,
    baseTags: ['gloves', 'boots', 'belt'], weight: 12,
  }),

  // THE PASTORAL REGISTER — the Drove's spoils (the Royal Register's grammar,
  // the worked country's voice). The reeve's purse FORCES one of these three
  // via LootEntry.withFamily (loot 'pastoral_register_pick'); the same thin
  // natural weight keeps the words rollable in the wild — farm-made gear
  // turns up wherever farm goods travel. The OX pulls (the mass fabric worn
  // as gear: shoves carry authority, arrests wound harder), the FLEECE keeps
  // the weather out, the FOLD feeds slow and deep (suffix sibling among the
  // suffixes).
  fam({
    id: 'oxdrawn', kind: 'prefix', themes: [MARTIAL],
    names: ['Ox-Yoked', 'Oxdrawn', 'Plow-Hardened'],
    lines: [{ stat: 'shoveAuthority', kind: 'flat' }, { stat: 'impactDamage', kind: 'flat' }],
    top: [0.25, 0.35], floor: 0.2, count: 4,
    baseTags: ['chest', 'gloves', 'belt'], weight: 12,
  }),
  fam({
    id: 'fleecebound', kind: 'prefix', themes: [DEFENSE, SUSTAIN],
    names: ['Shearling', 'Fleece-Bound', 'Wool-Wadded'],
    lines: [
      { stat: DEFENSE_KINDS['armor'].stat, kind: 'flat', local: true },
      { stat: 'coldRes', kind: 'flat' },
    ],
    top: [72, 0.28], floor: 0.15, count: 4,
    baseTags: ['chest', 'helmet', 'gloves'], weight: 12,
  }),

  // THE ABYSSAL REGISTER — the Descent's own words (packages/defs/descent.ts;
  // the Delver's depth-locked shelf forces one via RollItemOpts.withFamily).
  // WEIGHT 0 across the whole register: STRUCTURALLY unrollable in the wild
  // (THE RESERVED-WORD LAW — the slotgraft weight-0 precedent; the economy
  // audit classes weight-0 families as reserved, never "dead"), so the
  // abyss's words surface ONLY where the deep itself sells them — the
  // deterministic farm. Each family is the abyss worn as gear: the ore
  // vein, the trench cold, the outleveled dark (overmatch — the slayer
  // lane's level axis, and the Descent's OWN fight: the deeper brood
  // outlevels you by construction, so the deep's gear is best in the deep).
  fam({
    id: 'deepvein', kind: 'prefix', themes: [SUSTAIN, DEFENSE],
    names: ['Veinlit', 'Deepveined', 'Motherlode'],
    lines: [{ stat: 'life', kind: 'flat' }, { stat: 'lifeRegen', kind: 'flat' }],
    top: [48, 3.5], floor: 0.2, count: 4,
    baseTags: ['chest', 'belt', 'amulet'], weight: 0,
  }),
  fam({
    id: 'hadal_cold', kind: 'prefix', themes: [MARTIAL, CASTER],
    names: ['Brinetouched', 'Hadal', 'Trench-Cold'],
    lines: [{ stat: 'addedCold', kind: 'flat' }, { stat: 'coldRes', kind: 'flat' }],
    top: [13, 0.25], floor: 0.2, count: 4,
    baseTags: ['weapon', 'gloves', 'ring'], weight: 0,
  }),
  fam({
    id: 'voidbound', kind: 'prefix', themes: [MARTIAL, CASTER],
    names: ['Voidtouched', 'Voidbound', 'Abyssbound'],
    stat: 'overmatch', top: 0.3, floor: 0.25, count: 4,
    baseTags: ['weapon', 'amulet', 'ring'], weight: 0,
  }),

  // PROC AFFIXES — chance stats from the PROC registry (proc_<id>; procs.ts
  // golden rules cap and depth-gate them). The two MAGIC-ONLY families are a
  // rarity identity, not a top tier: blues alone can carry them at all — the
  // D2 Crushing-Blow class of power, kept exclusive to keep blues forever
  // worth the look.
  fam({
    id: 'proc_concussive', kind: 'prefix', themes: [MARTIAL], magicOnly: true,
    names: ['Skullcracking', 'Concussive', 'Jarring'],
    stat: 'proc_brutal_strike', tags: ['attack'],
    top: 0.25, floor: 0.3, count: 3,
    baseTags: ['gloves', 'belt', 'ring'], weight: 55,
  }),
  fam({
    id: 'proc_stormlit', kind: 'prefix', themes: [CASTER], magicOnly: true,
    names: ['Stormlit', 'Static-Laced'],
    stat: 'proc_thunderstruck', tags: ['spell'],
    top: 0.18, floor: 0.3, count: 3,
    baseTags: ['amulet', 'ring', 'helmet'], weight: 55,
  }),
  // The trailblazer's line: popping a brittle surface (a jungle brush plug,
  // a crystal lattice, a hidden face) rolls Pathcutter's Stride — the
  // 'surface' trigger's first grantor. UNTAGGED on purpose: the pop roll
  // carries no skill context, so a tag-scoped line would never fold (see
  // the 'surface' doctrine in procs.ts).
  fam({
    id: 'proc_pathcutter', kind: 'suffix',
    names: ['of the Pathcutter', 'of the Trailmaker'],
    stat: 'proc_pathcutter_stride',
    top: 0.5, floor: 0.3, count: 3,
    baseTags: ['boots', 'gloves', 'belt'], weight: 60,
  }),
  // Its violent sibling: the pop shakes the ceiling loose (the cave_in
  // burst). Same 'surface' doctrine — untagged, sheet-lane only.
  fam({
    id: 'proc_cave_in', kind: 'suffix',
    names: ['of the Cave-In', 'of the Rockfall'],
    stat: 'proc_cave_in',
    top: 0.45, floor: 0.25, count: 3,
    baseTags: ['gloves', 'weapon', 'belt'], weight: 55,
  }),
  // Hybrid demos — multi-line families with per-line tops.
  fam({
    id: 'hybrid_life_mana', kind: 'prefix',
    names: ['Opaline', 'Nacreous'],
    lines: [{ stat: 'life', kind: 'flat' }, { stat: 'mana', kind: 'flat' }],
    top: [40, 35], floor: 0.2, count: 3, weight: 45,
  }),
  fam({
    id: 'hybrid_armor_evasion', kind: 'prefix', themes: [DEFENSE],
    names: ["Scrapper's", "Skirmisher's"],
    // Both lines LOCAL — the hybrid armours the piece itself, PoE-style.
    lines: [{ stat: 'armor', kind: 'flat', local: true }, { stat: 'evasion', kind: 'flat', local: true }],
    top: [90, 80], floor: 0.2, count: 3, baseTags: ['armour'], weight: 45,
  }),
  ...ADDED_AFFIXES,
  ...DAMAGE_AFFIXES,
  ...AFFIX_EXPANSION.prefixes,
  ...AFFIX_PASS2.prefixes,
];

// ------------------------------------------------------------- suffixes ----

const SUFFIXES: AffixDef[] = [
  fam({
    id: 'attack_speed', kind: 'suffix', themes: [MARTIAL],
    names: ['of Alacrity', 'of Celerity', 'of Quickness'],
    stat: 'attackSpeed', modKind: 'increased', top: 0.13, floor: 0.3,
    baseTags: ['gloves', 'ring', 'amulet', 'quiver', 'weapon'], weight: 85,
  }),
  fam({
    id: 'cast_speed', kind: 'suffix', themes: [CASTER],
    names: ['of Incantation', 'of Recitation', 'of Murmurs'],
    stat: 'castSpeed', modKind: 'increased', top: 0.13, floor: 0.3,
    baseTags: ['gloves', 'ring', 'amulet'], weight: 85,
  }),
  // THE chase blue: exquisite move speed exists only on magic boots.
  fam({
    id: 'move_speed', kind: 'suffix',
    names: ['of the Zephyr', 'of the Stag', 'of the Courser', 'of Pace'],
    stat: 'moveSpeed', modKind: 'increased', top: 0.2, floor: 0.25, count: 4,
    baseTags: ['boots'], weight: 90,
  }),
  fam({
    id: 'crit_chance', kind: 'suffix', themes: [MARTIAL, CASTER],
    names: ['of Precision', 'of Incision', 'of Aim'],
    stat: 'critChance', top: 0.045, floor: 0.22,
    baseTags: ['gloves', 'ring', 'amulet', 'quiver', 'weapon'], weight: 75,
  }),
  fam({
    id: 'crit_multi', kind: 'suffix', themes: [MARTIAL, CASTER],
    names: ['of Ruin', 'of Havoc', 'of Malice'],
    stat: 'critMulti', top: 0.35, floor: 0.2,
    baseTags: ['gloves', 'ring', 'amulet', 'quiver', 'weapon'], weight: 70,
  }),
  fam({
    id: 'accuracy', kind: 'suffix', themes: [MARTIAL, RANGER],
    names: ['of the Hawk', 'of the Kestrel', 'of Marksmanship'],
    stat: 'accuracy', top: 120, floor: 0.15, weight: 80,
  }),
  // The PHYSICAL pen lane (elemental pen is generated — PEN_AFFIXES):
  // a fraction of the victim's armor ignored, the plate-cracker's suffix.
  fam({
    id: 'armor_pen', kind: 'suffix', themes: [MARTIAL],
    names: ['of Sundering', 'of Cleaving'],
    stat: 'armorPen', top: 0.15, floor: 0.25, count: 3,
    baseTags: ['gloves', 'ring', 'quiver', 'weapon'], weight: 40,
  }),
  fam({
    id: 'life_regen', kind: 'suffix', themes: [SUSTAIN],
    names: ['of Mending', 'of Knitting', 'of Scabbing'],
    stat: 'lifeRegen', top: 6, floor: 0.15, weight: 90,
  }),
  // THE REGENERATION RATE (the dual-lane rate suffix): 'increased' on BOTH
  // player regen lanes at once — the global form of the rate family; the
  // single-lane granular grantors live on the tree (node_24 on the flat
  // lane, cl_lreg_p4 on the percent lane). A rate multiplies what you
  // built: inert on a bare sheet, compounding on an invested one.
  fam({
    id: 'regen_rate', kind: 'suffix', themes: [SUSTAIN],
    names: ['of Springtide', 'of the Freshet', 'of Welling'],
    lines: [{ stat: 'lifeRegen', kind: 'increased' }, { stat: 'lifeRegenPct', kind: 'increased' }],
    top: [0.25, 0.25], floor: 0.2, count: 4,
    baseTags: ['ring', 'amulet', 'belt'], weight: 40,
  }),
  fam({
    id: 'mana_regen', kind: 'suffix', themes: [CASTER, SUSTAIN],
    names: ['of the Font', 'of the Spring', 'of the Trickle'],
    stat: 'manaRegen', top: 4, floor: 0.15, weight: 90,
  }),
  fam({
    id: 'life_leech', kind: 'suffix', themes: [SUSTAIN, MARTIAL],
    names: ['of the Leech', 'of the Tick'],
    stat: 'lifeLeech', top: 0.03, floor: 0.3, count: 3, weight: 50,
  }),
  fam({
    id: 'mana_leech', kind: 'suffix', themes: [SUSTAIN, CASTER],
    names: ['of the Lamprey', 'of the Mosquito'],
    stat: 'manaLeech', top: 0.03, floor: 0.3, count: 3, weight: 50,
  }),
  fam({
    id: 'life_on_hit', kind: 'suffix', themes: [SUSTAIN],
    names: ['of Biting', 'of Gnawing'],
    stat: 'lifeOnHit', top: 4, floor: 0.25, count: 3, weight: 55,
  }),
  fam({
    id: 'life_on_kill', kind: 'suffix', themes: [SUSTAIN],
    names: ['of Reaping', 'of Harvesting'],
    stat: 'lifeOnKill', top: 12, floor: 0.2, count: 3, weight: 55,
  }),
  fam({
    id: 'mana_on_kill', kind: 'suffix', themes: [SUSTAIN, CASTER],
    names: ['of Osmosis', 'of Sipping'],
    stat: 'manaOnKill', top: 8, floor: 0.2, count: 3, weight: 55,
  }),
  // ES sustain — the pool's own leech/on-hit/on-kill trio, completing the
  // family life and mana already roll (the CI-caster's wardrobe).
  fam({
    id: 'es_leech', kind: 'suffix', themes: [CASTER, SUSTAIN],
    names: ['of the Pale Draught', 'of the Siphon'],
    stat: 'esLeech', top: 0.025, floor: 0.3, count: 3, weight: 45,
  }),
  fam({
    id: 'es_on_hit', kind: 'suffix', themes: [CASTER, SUSTAIN],
    names: ['of Glinting', 'of Shimmering'],
    stat: 'esOnHit', top: 3, floor: 0.25, count: 3, weight: 45,
  }),
  fam({
    id: 'es_on_kill', kind: 'suffix', themes: [CASTER, SUSTAIN],
    names: ['of Gleaning', 'of Lantern-Taking'],
    stat: 'esOnKill', top: 10, floor: 0.2, count: 3, weight: 45,
  }),
  // The evasion texture's sustain: slipping a blow feeds the slipper —
  // deterministic sips for the build that never means to be hit.
  fam({
    id: 'life_on_evade', kind: 'suffix', themes: [RANGER, SUSTAIN],
    names: ['of Slipping Free', 'of the Sidestep'],
    stat: 'lifeOnEvade', top: 5, floor: 0.25, count: 3,
    baseTags: ['boots', 'chest', 'ring'], weight: 45,
  }),
  // The BLOCK texture's sustain — the third sibling beside on-hit and
  // on-evade: a made block feeds the blocker. Seated where the guard lane
  // already lives (chest/hands, and the offhand the day shields ship), so
  // the stance-holder's wardrobe reads as one wing.
  fam({
    id: 'life_on_block', kind: 'suffix', themes: [DEFENSE, SUSTAIN],
    names: ['of the Answered Blow', 'of the Braced Arm'],
    stat: 'lifeOnBlock', top: 6, floor: 0.25, count: 3,
    baseTags: ['chest', 'gloves', 'offhand'], weight: 45,
  }),
  // POISE cycle levers — the break-bar's recovery machine, investable on
  // gear: faster recovery climbs, fight-to-stay-armed on-hit refill, and
  // overcharge headroom for the crest-then-eat-the-haymaker play.
  fam({
    id: 'poise_recovery', kind: 'suffix', themes: [DEFENSE, SUSTAIN],
    names: ['of Re-arming', 'of Recomposure'],
    stat: 'poiseRegenPct', modKind: 'increased', top: 0.4, floor: 0.25,
    baseTags: ['belt', 'chest', 'helmet'], weight: 55,
  }),
  fam({
    id: 'poise_on_hit', kind: 'suffix', themes: [DEFENSE, MARTIAL],
    names: ['of Bracing Blows', 'of Footing'],
    stat: 'poiseOnHit', top: 3, floor: 0.25, count: 3,
    baseTags: ['weapon', 'gloves'], weight: 50,
  }),
  fam({
    id: 'poise_overcharge', kind: 'suffix', themes: [DEFENSE],
    names: ['of the Bulwark Crest', 'of Bracing'],
    stat: 'poiseOvercharge', top: 0.25, floor: 0.3,
    baseTags: ['belt', 'amulet'], weight: 45,
  }),
  // GUARD-skill investment: sturdier shields for the stance-holder (the
  // guard fabric's own gear lane, beside poise's recovery machine).
  fam({
    id: 'guard_strength', kind: 'suffix', themes: [DEFENSE],
    names: ['of the Rampart', 'of the Palisade'],
    stat: 'guardStrength', modKind: 'increased', top: 0.35, floor: 0.25, count: 4,
    baseTags: ['chest', 'helmet', 'offhand'], weight: 40,
  }),
  // AVOIDANCE textures — shrug an ailment outright, or blunt the crit that
  // found you: the victim-side answers to statusChance and critMulti.
  fam({
    id: 'ailment_resist', kind: 'suffix', themes: [DEFENSE],
    names: ['of Inoculation', 'of Hardiness'],
    stat: 'ailmentResist', top: 0.3, floor: 0.2, count: 4,
    baseTags: ['belt', 'helmet', 'amulet'], weight: 50,
  }),
  fam({
    id: 'crit_avoid', kind: 'suffix', themes: [DEFENSE],
    names: ['of Blunting', 'of the Glancing Blow'],
    stat: 'critAvoid', top: 0.25, floor: 0.2, count: 4,
    baseTags: ['helmet', 'chest', 'belt'], weight: 45,
  }),
  // THE VICTIM'S CLOCK (actor.ts afflictionExpiry): the defender's twin of
  // the attacker's effectDuration — hostile statuses landed ON you run out
  // this much faster, beneficial ones untouched. ailmentResist refuses the
  // wound; this one shortens the one that landed, so the two stack into a
  // real ailment-answering wardrobe instead of one lever worn twice.
  fam({
    id: 'affliction_recovery', kind: 'suffix', themes: [DEFENSE, SUSTAIN],
    names: ['of Cleansing', 'of the Quick Mend', 'of Shrugging Off'],
    stat: 'afflictionExpiry', modKind: 'increased', top: 0.35, floor: 0.25, count: 4,
    baseTags: ['belt', 'boots', 'amulet'], weight: 50,
  }),
  // BODY texture rolls: mass against the shove (knockback and crowd press
  // divide by weight), grip against the slick (traction refills toward its
  // cap of 1 — worth exactly its ice, nothing on dry land).
  fam({
    id: 'mass', kind: 'suffix', themes: [DEFENSE],
    names: ['of Ballast', 'of the Millstone'],
    stat: 'weight', modKind: 'increased', top: 0.5, floor: 0.25, count: 3,
    baseTags: ['belt', 'chest'], weight: 35,
  }),
  fam({
    id: 'traction', kind: 'suffix', themes: [DEFENSE],
    names: ['of Surefooting', 'of the Icewalker'],
    stat: 'traction', top: 0.3, floor: 0.3, count: 3,
    baseTags: ['boots'], weight: 30,
  }),
  // THE ATTENTION LEVER (world.ts threatGen — how loudly your damage books
  // on the victim's ledger, folded with the SKILL's own context). It runs
  // BOTH WAYS by design, and the two directions are two families so an item
  // can never carry both: the banner-bearer WANTS the ledger to shout, and
  // the one who lives behind him wants it to forget. The tree already says
  // both words (cl_std_1 / cl_std_2); this is the same argument on gear —
  // loud on the plate that can take the answer, quiet on the heels and hands
  // that cannot.
  fam({
    id: 'threat_loud', kind: 'suffix', themes: [DEFENSE, MARTIAL],
    names: ['of the Blaring Horn', 'of Provocation', 'of Loud Colors'],
    stat: 'threatGen', modKind: 'increased', top: 0.6, floor: 0.25, count: 3,
    baseTags: ['chest', 'helmet', 'belt'], weight: 40,
  }),
  fam({
    id: 'threat_quiet', kind: 'suffix', themes: [RANGER, CASTER],
    names: ['of the Grey Hood', 'of the Forgotten Name', 'of Quietude'],
    stat: 'threatGen', modKind: 'increased', top: -0.35, floor: 0.3, count: 3,
    baseTags: ['boots', 'gloves', 'amulet'], weight: 40,
  }),
  // CONDUIT levers — the resource-pump fabric's two dials, investable on
  // gear: throughput (how hard every running pump draws) and the exchange
  // rate (how much it delivers per point drained). Tag-filtered like every
  // stat, so "conduits on guard skills" is a passive away.
  fam({
    id: 'conduit_rate', kind: 'suffix', themes: [DEFENSE, SUSTAIN],
    names: ['of the Open Duct', 'of the Millrace'],
    stat: 'conduitRate', modKind: 'increased', top: 0.35, floor: 0.25,
    baseTags: ['belt', 'gloves'], weight: 40,
  }),
  fam({
    id: 'conduit_efficiency', kind: 'suffix', themes: [DEFENSE, SUSTAIN],
    names: ['of Fair Exchange', 'of the Alchemist\'s Due'],
    stat: 'conduitEfficiency', modKind: 'increased', top: 0.3, floor: 0.25,
    baseTags: ['amulet', 'chest'], weight: 40,
  }),
  // ES recharge levers: the flow's speed, and its refusal to be interrupted.
  fam({
    id: 'es_recharge_rate', kind: 'suffix', themes: [CASTER, DEFENSE],
    names: ['of Resurgence', 'of the Rising Tide'],
    stat: 'esRechargeRate', modKind: 'increased', top: 0.45, floor: 0.25,
    baseTags: ['armour', 'amulet', 'ring'], weight: 55,
  }),
  fam({
    id: 'es_steadfast', kind: 'suffix', themes: [CASTER, DEFENSE],
    names: ['of Still Waters', 'of the Unbroken Stream'],
    stat: 'esRechargeSteadfast', top: 0.35, floor: 0.3,
    baseTags: ['armour', 'amulet'], weight: 45,
  }),
  // THE COST LEVER (stats.ts manaCost — a base-1 MULTIPLIER, and every
  // support gem in the game RAISES it: +20% here, +35% there, until the
  // six-link that reads beautifully cannot be afforded). This is the one
  // rolled word that pushes back, so its magnitude is NEGATIVE — the whole
  // reason fam()'s windows are ordered by sign rather than by index.
  fam({
    id: 'mana_efficiency', kind: 'suffix', themes: [CASTER, SUSTAIN],
    names: ['of Thrift', 'of Frugality', 'of the Careful Word'],
    stat: 'manaCost', modKind: 'increased', top: -0.14, floor: 0.25, count: 3,
    baseTags: ['ring', 'amulet', 'helmet'], weight: 50,
  }),
  fam({
    id: 'cooldown', kind: 'suffix',
    names: ['of Readiness', 'of Promptness'],
    stat: 'cooldownRecovery', modKind: 'increased', top: 0.16, floor: 0.3, weight: 60,
  }),
  fam({
    id: 'aoe', kind: 'suffix',
    names: ['of Breadth', 'of Span'],
    stat: 'aoeRadius', modKind: 'increased', top: 0.18, floor: 0.3, weight: 60,
  }),
  fam({
    id: 'proj_speed', kind: 'suffix', themes: [RANGER],
    names: ['of Flight', 'of Loft'],
    stat: 'projectileSpeed', modKind: 'increased', top: 0.25, floor: 0.25,
    baseTags: ['quiver', 'ring', 'gloves'], weight: 60,
  }),
  fam({
    id: 'duration', kind: 'suffix',
    names: ['of Persistence', 'of Lingering'],
    stat: 'effectDuration', modKind: 'increased', top: 0.2, floor: 0.25, weight: 60,
  }),
  fam({
    id: 'heal_power', kind: 'suffix', themes: [SUSTAIN],
    names: ['of Benediction', 'of Grace'],
    stat: 'healPower', modKind: 'increased', top: 0.25, floor: 0.25,
    baseTags: ['amulet', 'gloves', 'ring'], weight: 55,
  }),
  // THE RESTORE PAIR (world.ts's pour resolver): healPower above scales a
  // MEND; these two scale the DRINK. restorePower multiplies every fount
  // pour and restore-over-time stream, restorePctMax adds a slice of the
  // pool's own ceiling to each gulp — so the first rewards a big flask and
  // the second rewards a big POOL, and a deep-pool build wants both. The
  // fount tree has said these words since the cellar cluster shipped;
  // flask-adjacent jewellery is where gear gets to answer.
  fam({
    id: 'restore_power', kind: 'suffix', themes: [SUSTAIN],
    names: ['of the Deep Draught', 'of the Long Pour', 'of Steady Hands'],
    stat: 'restorePower', modKind: 'increased', top: 0.3, floor: 0.25, count: 3,
    baseTags: ['amulet', 'ring', 'belt'], weight: 45,
  }),
  fam({
    id: 'restore_pct_max', kind: 'suffix', themes: [SUSTAIN],
    names: ['of the Brimming Cup', 'of the Full Measure'],
    stat: 'restorePctMax', top: 0.035, floor: 0.3, count: 3,
    baseTags: ['amulet', 'ring', 'belt'], weight: 35,
  }),
  fam({
    id: 'luck', kind: 'suffix',
    names: ['of Fortune', 'of Serendipity'],
    stat: 'luck', modKind: 'increased', top: 0.2, floor: 0.3,
    baseTags: ['jewelry'], weight: 45,
  }),
  // LUCKY HITS (the Fortune fabric's damage-dice twin): roll twice, keep
  // the higher. MAGIC-ONLY identity like the proc pair above — a blues-
  // only class of power that keeps every blue worth the glance.
  fam({
    id: 'lucky_hits', kind: 'suffix', magicOnly: true,
    names: ['of Providence', 'of the Gambler'],
    stat: 'luckyChance', top: 0.08, floor: 0.3, count: 3,
    baseTags: ['jewelry'], weight: 30,
  }),
  fam({
    id: 'skill_charges', kind: 'suffix',
    names: ['of Reserves'],
    stat: 'skillCharges', top: 1, floor: 1, count: 1, exquisite: false,
    maxIlvl: 15, weight: 25,
  }),
  fam({
    id: 'charge_rate', kind: 'suffix',
    names: ['of Stamina', 'of Wind'],
    stat: 'skillChargeRate', modKind: 'increased', top: 0.25, floor: 0.25, weight: 50,
  }),
  // Dormant until offhand bases ship — proves future-slot gating costs nothing.
  fam({
    id: 'block', kind: 'suffix',
    names: ['of Warding', 'of Parrying'],
    stat: 'blockChance', top: 0.08, floor: 0.3, count: 3,
    baseTags: ['offhand'], weight: 60,
  }),
  // Dormant until weapon bases ship — the WEAPON-LOCAL lane, pre-proven:
  // "% increased Critical Strike Chance on this item" folds over the
  // weapon's OWN base crit (once weapon bases seed it), never the sheet.
  // Global crit stays the crit_chance family above; the two phrasings are
  // the whole disambiguation.
  fam({
    id: 'crit_pct_local', kind: 'suffix', themes: [MARTIAL, CASTER], local: true,
    names: ['of the Honed Edge', 'of the Whetted Edge'],
    stat: 'critChance', modKind: 'increased', top: 0.35, floor: 0.25, count: 4,
    baseTags: ['weapon'], weight: 60,
  }),
  fam({
    id: 'all_res', kind: 'suffix',
    names: ['of the Prism', 'of the Rainbow'],
    lines: DAMAGE_TYPES.filter(t => t !== 'physical').map((t, i) => ({
      stat: `${t}Res`, kind: 'flat' as ModKind, sharedRoll: i > 0,
    })),
    top: DAMAGE_TYPES.filter(t => t !== 'physical').map(() => 0.12),
    floor: 0.3, count: 3, weight: 40,
  }),
  // SKILL-SPECIFIC rolls — gear carrying ONE skill's signature proc (the
  // registry already scopes these procs to Sanctified Strike; any rarity
  // may roll them — the seam every future per-skill affix rides).
  fam({
    id: 'proc_radiant_oath', kind: 'suffix',
    names: ['of the Radiant Oath', 'of the Sworn Light'],
    stat: 'proc_radiant_reprisal',
    top: 0.2, floor: 0.3, count: 3,
    baseTags: ['amulet', 'gloves'], weight: 40,
  }),
  fam({
    id: 'proc_cascading_light', kind: 'suffix',
    names: ['of Cascading Light'],
    stat: 'proc_radiant_cascade',
    top: 0.12, floor: 0.35, count: 2,
    baseTags: ['amulet', 'helmet'], weight: 30,
  }),
  // The orb economy's one universal roll: richer sheds of EVERY kind —
  // harvest founts, flask loops and wakeflame votives all drink from it.
  fam({
    id: 'orb_shed_rate', kind: 'suffix',
    names: ['of Abundance', 'of the Overflowing'],
    stat: 'orbShedRate', modKind: 'increased',
    top: 0.3, floor: 0.25, count: 3,
    baseTags: ['amulet', 'ring', 'boots'], weight: 45,
  }),
  // The SYMPATHY fabric's gear roll (engine/sympathy.ts): charges you gain
  // echo to the other seats — co-op partners and hired mercenaries alike.
  // A single potency-1 bracket: charge echoes copy counts verbatim, so a
  // rolled magnitude would be a lie on this link.
  fam({
    id: 'sympathy_fellowship', kind: 'suffix',
    names: ['of Fellowship'],
    stat: 'sympathy_shared_surge', modKind: 'flat',
    top: 1, floor: 1, count: 1,
    baseTags: ['amulet', 'ring'], weight: 20,
  }),
  // THE ROYAL REGISTER's suffix (the prefix pair lives beside the MI
  // families): a hybrid tempo priced under the dedicated speed singles —
  // both hands quicken, neither as far as a pure roll.
  fam({
    id: 'swarm_tempo', kind: 'suffix', themes: [MARTIAL, CASTER],
    names: ['of Ten Thousand Wings', 'of the Swarming', 'of the Wingbeat'],
    lines: [{ stat: 'attackSpeed', kind: 'increased' }, { stat: 'castSpeed', kind: 'increased' }],
    top: [0.08, 0.08], floor: 0.25, count: 4,
    baseTags: ['gloves', 'ring', 'amulet'], weight: 12,
  }),
  // THE DROWNED REGISTER's suffix (the prefix pair lives beside the plate
  // families): the tide moves what it owns, and what it owns does not chill.
  fam({
    id: 'tideworn', kind: 'suffix', themes: [MARTIAL, DEFENSE],
    names: ['of the Undertow', 'of the Tideworn', 'of the Long Ebb'],
    lines: [{ stat: 'moveSpeed', kind: 'increased' }, { stat: 'coldRes', kind: 'flat' }],
    top: [0.08, 0.3], floor: 0.25, count: 4,
    baseTags: ['boots', 'ring', 'amulet'], weight: 12,
  }),
  // THE PASTORAL REGISTER's suffix (the prefix pair lives beside the plate
  // families): good pasture feeds everything slowly and asks nothing back.
  fam({
    id: 'foldkept', kind: 'suffix', themes: [SUSTAIN],
    names: ['of the Fold', 'of Good Pasture', 'of the Long Graze'],
    lines: [{ stat: 'lifeRegen', kind: 'flat' }, { stat: 'manaRegen', kind: 'flat' }],
    top: [3, 2.2], floor: 0.2, count: 4,
    baseTags: ['belt', 'ring', 'amulet'], weight: 12,
  }),
  // THE ABYSSAL REGISTER's suffixes (the prefix trio lives beside the other
  // register prefixes; weight 0 = reserved, delver-shelf only): the lamp
  // that outlasts the dark (THE EASE LANE's debut — also worth its salt
  // under the Gloaming), the pressure of the fathoms (the mass fabric worn
  // deep — stacks with the Pastoral OX's prefix for a full shove build),
  // and the echo that widens the measure.
  fam({
    id: 'lampkeeper', kind: 'suffix', themes: [SUSTAIN],
    names: ['of the Last Flame', 'of the Lampkeeper', 'of Lampoil'],
    stat: 'survivalEase_light', top: 0.35, floor: 0.3, count: 3,
    baseTags: ['helmet', 'boots', 'amulet'], weight: 0,
  }),
  fam({
    id: 'crushing_deep', kind: 'suffix', themes: [MARTIAL],
    names: ['of the Crushing Deep', 'of Pressure', 'of the Fathoms'],
    lines: [{ stat: 'shoveAuthority', kind: 'flat' }, { stat: 'impactDamage', kind: 'flat' }],
    top: [0.3, 0.45], floor: 0.2, count: 4,
    baseTags: ['belt', 'boots', 'gloves'], weight: 0,
  }),
  fam({
    id: 'deep_echo', kind: 'suffix', themes: [CASTER, MARTIAL],
    names: ['of the Deep Refrain', 'of Echoes'],
    stat: 'comboWindow', modKind: 'increased', top: 0.3, floor: 0.3, count: 3,
    baseTags: ['ring', 'amulet', 'gloves'], weight: 0,
  }),
  // MONSTER-INFREQUENT suffixes — THE SIGNATURE LANE (data/procs.ts):
  // each theme's monsters' OWN kit verb, transplanted onto the gear only
  // they drop (the same mi_<theme> gate as the prefix families — hunting
  // the faction is the only road to the faction's move). The chance stat
  // is procStat(<id>) — an ordinary sheet grant, so the proc rolls on ANY
  // hit the wearer lands, paced by the proc's own oncePerCast + icd. A
  // themed magic item can carry its theme's prefix AND its signature
  // suffix at once: the full identity on a blue.
  fam({
    id: 'mi_gnoll_impalement', kind: 'suffix',
    names: ['of Impalement', 'of the Pinned Hunt', 'of the Fence'],
    stat: procStat('mi_gnoll_impale'), top: 0.12, floor: 0.3, count: 3,
    baseTags: ['mi_gnoll'], weight: 90,
  }),
  fam({
    id: 'mi_goblin_knifefan', kind: 'suffix',
    names: ['of the Knife-Fan', 'of Flung Blades', 'of the Scrap'],
    stat: procStat('mi_goblin_fan'), top: 0.12, floor: 0.3, count: 3,
    baseTags: ['mi_goblin'], weight: 90,
  }),
  fam({
    id: 'mi_bandit_toll', kind: 'suffix',
    names: ['of the Toll Road', 'of Strewn Spikes', 'of the Waylay'],
    stat: procStat('mi_bandit_caltrops'), top: 0.12, floor: 0.3, count: 3,
    baseTags: ['mi_bandit'], weight: 90,
  }),
  // THE UNTAMED BROOD's rank suffix (the abyssal theme's throng rework —
  // data/infrequents.ts): WHOLE ranks only, the corpse_batch law — a
  // fractional brood rank would promise bodies that aren't there, so the
  // ladder is hand-built integer steps (the slotgraft catalog's shape):
  // T2 grants +1 from the floor, T1 +2, the EXQUISITE +3 blue-only.
  {
    id: 'mi_abyssal_teeming', kind: 'suffix' as AffixKind,
    family: 'mi_abyssal_teeming',
    names: ['of the Teeming Rift', 'of the Brood', 'of the Hatch'],
    lines: [{ stat: 'wornThrong_abyssal_brood', kind: 'flat' as ModKind }],
    tiers: [
      {
        ilvl: ITEM_CFG.tierBreaks[Math.max(0, ITEM_CFG.tierBreaks.length - 2)] + ITEM_CFG.exquisite.ilvlPad,
        ranges: [[3, 3]] as [number, number][],
        weight: Math.round(100 * ITEM_CFG.exquisite.weightFrac),
        magicOnly: true,
      },
      { ilvl: 28, ranges: [[2, 2]] as [number, number][], weight: 100 },
      { ilvl: 1, ranges: [[1, 1]] as [number, number][], weight: 100 },
    ],
    weight: 90,
    tags: ['mi_abyssal'],
  },
  // --- THE TALENT FABRIC's debut lines (docs/engine/talents.md) -------------
  // THE VICTIM SCOPE on gear: a 'vs:' tag on an ordinary line.
  fam({
    id: 'vs_lowlife', kind: 'suffix', themes: [MARTIAL, CASTER],
    names: ['of Execution', 'of the Headsman', 'of the Finish'],
    stat: 'damage', modKind: 'more', tags: ['vs:lowLife'],
    top: 0.18, floor: 0.3, count: 4,
    baseTags: ['weapon', 'ring', 'amulet', 'gloves'], weight: 45,
  }),
  fam({
    id: 'vs_hardcc', kind: 'suffix', themes: [MARTIAL],
    names: ['of the Opportunist', 'of the Sucker Punch'],
    stat: 'damage', modKind: 'more', tags: ['vs:hardCC'],
    top: 0.25, floor: 0.3, count: 3,
    baseTags: ['weapon', 'gloves', 'ring'], weight: 35,
  }),
  fam({
    id: 'vs_behind', kind: 'suffix', themes: [MARTIAL, RANGER],
    names: ['of the Backstab', 'of the Knife'],
    stat: 'critChance', tags: ['vs:behind'],
    top: 0.2, floor: 0.3, count: 3,
    baseTags: ['gloves', 'ring', 'boots'], weight: 30,
  }),
  fam({
    id: 'vs_polestamped', kind: 'suffix', themes: [CASTER, MARTIAL],
    names: ['of Polar Inquisition', 'of the Compass Needle'],
    stat: 'damage', modKind: 'more', tags: ['vs:poleStamped'],
    top: 0.2, floor: 0.3, count: 3,
    baseTags: ['weapon', 'ring', 'amulet', 'gloves'], weight: 32,
  }),
  fam({
    id: 'telluric_compass', kind: 'suffix', themes: [CASTER, MARTIAL],
    names: ['of the Lodestar', 'of the Meridian'],
    lines: [{ stat: 'telluricGain', kind: 'increased' }, { stat: 'telluricRange', kind: 'increased' }],
    top: [0.28, 0.24], floor: 0.28, count: 4,
    baseTags: ['amulet', 'ring', 'helmet', 'gloves'], weight: 36,
  }),
  fam({
    id: 'telluric_coercion', kind: 'suffix', themes: [MARTIAL, CASTER],
    names: ['of Coercion', 'of the Spark-Gap'],
    lines: [{ stat: 'telluricForce', kind: 'increased' }, { stat: 'fluxDischarge', kind: 'increased' }],
    top: [0.34, 0.32], floor: 0.28, count: 4,
    baseTags: ['weapon', 'gloves', 'belt', 'amulet'], weight: 36,
  }),
  fam({
    id: 'vs_trampled', kind: 'suffix', themes: [MARTIAL, SUMMONER],
    names: ['of Ironshod Hooves', 'of the Trampled Line'],
    stat: 'damage', modKind: 'more', tags: ['vs:trampled'],
    top: 0.2, floor: 0.3, count: 3,
    baseTags: ['weapon', 'boots', 'gloves', 'ring'], weight: 32,
  }),
  fam({
    id: 'caparison_barding', kind: 'suffix', themes: [DEFENSE, SUMMONER],
    names: ['of the Peytral', 'of Lamellar Barding'],
    lines: [{ stat: 'bardingIntercept', kind: 'flat' }, { stat: 'stirrupPoise', kind: 'flat' }],
    top: [0.18, 0.35], floor: 0.3, count: 4,
    baseTags: ['chest', 'belt', 'helmet', 'boots'], weight: 36,
  }),
  fam({
    id: 'caparison_spurs', kind: 'suffix', themes: [MARTIAL, RANGER, SUMMONER],
    names: ['of the Outrider', 'of Gilded Spurs'],
    lines: [{ stat: 'caparisonGain', kind: 'increased' }, { stat: 'saddleStride', kind: 'increased' }],
    top: [0.26, 0.2], floor: 0.28, count: 4,
    baseTags: ['boots', 'belt', 'amulet', 'ring'], weight: 36,
  }),
  fam({
    id: 'syzygy_pendulum', kind: 'suffix', themes: [CASTER, MARTIAL],
    names: ['of the Syzygy', 'of the Meridian'],
    lines: [{ stat: 'syzygyGain', kind: 'increased' }, { stat: 'equinoxBurst', kind: 'increased' }],
    top: [0.26, 0.3], floor: 0.28, count: 4,
    baseTags: ['amulet', 'ring', 'belt', 'gloves'], weight: 36,
  }),
  fam({
    id: 'syzygy_totality_crown', kind: 'suffix', themes: [CASTER, MARTIAL],
    names: ['of Totality', 'of the Counterweight'],
    lines: [{ stat: 'counterweightBonus', kind: 'flat' }, { stat: 'totalityDuration', kind: 'increased' }],
    top: [0.26, 0.3], floor: 0.28, count: 4,
    baseTags: ['helmet', 'amulet', 'ring', 'chest'], weight: 36,
  }),
  fam({
    id: 'cultivar_growth_bell', kind: 'suffix', themes: [CASTER, RANGER, SUMMONER],
    names: ['of the Glasshouse', 'of Germination'],
    lines: [{ stat: 'cultivarGain', kind: 'increased' }, { stat: 'cultivarGrowth', kind: 'increased' }],
    top: [0.26, 0.32], floor: 0.28, count: 4,
    baseTags: ['amulet', 'ring', 'belt', 'gloves'], weight: 36,
  }),
  fam({
    id: 'cultivar_scion_crown', kind: 'suffix', themes: [CASTER, RANGER, SUMMONER],
    names: ['of the Grafted Scion', 'of Canopy'],
    lines: [{ stat: 'scionPotency', kind: 'increased' }, { stat: 'canopyRadius', kind: 'increased' }],
    top: [0.28, 0.24], floor: 0.28, count: 4,
    baseTags: ['helmet', 'amulet', 'ring', 'chest'], weight: 36,
  }),
  fam({
    id: 'leyden_aperture_coil', kind: 'suffix', themes: [CASTER, MARTIAL, RANGER],
    names: ['of the Leyden Jar', 'of the Faraday Coil'],
    lines: [{ stat: 'leydenGain', kind: 'increased' }, { stat: 'catchRadius', kind: 'increased' }],
    top: [0.26, 0.32], floor: 0.28, count: 4,
    baseTags: ['amulet', 'ring', 'belt', 'gloves'], weight: 36,
  }),
  fam({
    id: 'leyden_rebound_sponge', kind: 'suffix', themes: [CASTER, MARTIAL, RANGER],
    names: ['of Supercharged Rebound', 'of the Spell-Sponge'],
    lines: [{ stat: 'reboundPotency', kind: 'increased' }, { stat: 'spongeMitigation', kind: 'flat' }],
    top: [0.28, 0.08], floor: 0.28, count: 4,
    baseTags: ['helmet', 'amulet', 'ring', 'chest'], weight: 36,
  }),
  // THE RECENCY LEDGER on gear: an ordinary `when`.
  fam({
    id: 'recent_kill_speed', kind: 'suffix',
    names: ['of Momentum', 'of the Chase'],
    stat: 'moveSpeed', modKind: 'increased', when: 'recentlyKilled',
    top: 0.2, floor: 0.3, count: 4,
    baseTags: ['boots', 'belt'], weight: 45,
  }),
  fam({
    id: 'calm_regen', kind: 'suffix', themes: [SUSTAIN],
    names: ['of Composure', 'of the Still Heart'],
    stat: 'lifeRegenPct', when: 'notHurtRecently',
    top: 0.04, floor: 0.25, count: 4,
    baseTags: ['chest', 'belt', 'helmet'], weight: 40,
  }),
  // DERIVED GAUGES on gear: a `gauge` line.
  fam({
    id: 'missing_life_damage', kind: 'suffix', themes: [MARTIAL, CASTER],
    names: ['of Desperation', 'of the Cornered'],
    lines: [{ stat: 'damage', kind: 'increased', gauge: 'life:missing' }],
    top: 0.03, floor: 0.34, count: 3,
    baseTags: ['weapon', 'amulet', 'ring'], weight: 30,
  }),
  fam({
    id: 'crowd_damage', kind: 'suffix', themes: [MARTIAL],
    names: ['of the Throng', 'of the Press'],
    lines: [{ stat: 'damage', kind: 'increased', gauge: 'foes:near' }],
    top: 0.02, floor: 0.5, count: 2,
    baseTags: ['weapon', 'gloves'], weight: 30,
  }),
  // THE LAST GASP on gear: a rolled chance at the reprieve.
  fam({
    id: 'last_gasp', kind: 'suffix', themes: [DEFENSE],
    names: ['of the Last Breath', 'of the Reprieve'],
    stat: 'lastGasp',
    top: 0.5, floor: 0.3, count: 3,
    baseTags: ['chest', 'belt', 'amulet'], weight: 20,
  }),
  // SHEET-LANE TRIGGERS on gear ('hurt' / 'condition' / 'pulse' / 'heal' /
  // 'minionDeath' roll with no skill context): UNTAGGED lines, the 'surface'
  // doctrine. The 'cast' trigger carries the cast's context, so Adrenaline
  // scopes to movement arts like any hit proc.
  fam({
    id: 'proc_reprisal', kind: 'suffix', themes: [MARTIAL, DEFENSE],
    names: ['of Reprisal', 'of the Answered Blow'],
    stat: 'proc_reprisal',
    top: 0.5, floor: 0.3, count: 3,
    baseTags: ['chest', 'gloves', 'belt'], weight: 40,
  }),
  fam({
    id: 'proc_desperate_ward', kind: 'suffix', themes: [DEFENSE],
    names: ['of the Second Wind', 'of the Reserve'],
    stat: 'proc_desperate_ward',
    top: 0.6, floor: 0.35, count: 3,
    baseTags: ['chest', 'helmet', 'amulet'], weight: 35,
  }),
  fam({
    id: 'proc_adrenaline', kind: 'suffix',
    names: ['of Adrenaline', 'of the Sprint'],
    stat: 'proc_adrenaline', tags: ['movement'],
    top: 0.6, floor: 0.35, count: 3,
    baseTags: ['boots', 'belt'], weight: 40,
  }),
  fam({
    id: 'proc_slow_burn', kind: 'suffix', themes: [MARTIAL],
    names: ['of the Slow Burn', 'of the Ember'],
    stat: 'proc_slow_burn',
    top: 0.6, floor: 0.35, count: 3,
    baseTags: ['ring', 'amulet', 'belt'], weight: 30,
  }),
  fam({
    id: 'proc_mending_ward', kind: 'suffix', themes: [SUSTAIN],
    names: ['of the Mending Ward', 'of the Salve'],
    stat: 'proc_mending_ward',
    top: 0.6, floor: 0.35, count: 3,
    baseTags: ['chest', 'helmet', 'amulet'], weight: 30,
  }),
  fam({
    id: 'proc_necrotic_feast', kind: 'suffix', themes: [SUMMONER],
    names: ['of the Necrotic Feast', 'of the Carrion'],
    stat: 'proc_necrotic_feast',
    top: 0.6, floor: 0.35, count: 3,
    baseTags: ['helmet', 'amulet', 'gloves'], weight: 30,
  }),
  ...ATTRIBUTE_AFFIXES,
  ...RESIST_AFFIXES,
  ...PEN_AFFIXES,
  ...APPLY_AFFIXES,
  ...FOUNT_AFFIXES,
  ...CLASS_SKILL_AFFIXES,
  ...SLOTGRAFT_AFFIXES,
  ...RELIC_SUFFIXES,
  ...AFFIX_EXPANSION.suffixes,
  ...AFFIX_PASS2.suffixes,
];

// ---------------------------------------------------------------- export ---

export { GLOAMWOOD_AFFIX_FAMILIES, SINTER_AFFIX_FAMILIES, WEAVER_AFFIX_FAMILIES };

import { BREAKABLE_MI_AFFIX_LIST } from './breakableLoot';

export const ITEM_AFFIX_LIST: AffixDef[] = [...PREFIXES, ...SUFFIXES, ...BREAKABLE_MI_AFFIX_LIST];

export const ITEM_AFFIXES: Record<string, AffixDef> =
  Object.fromEntries(ITEM_AFFIX_LIST.map(a => [a.id, a]));

/** THE ABYSSAL REGISTER's census — the Descent's reserved (weight-0)
 *  families in ONE list, so the Delver's shelf mint, the probes and any
 *  future deep-themed cache all draw from the same registry (never a
 *  scattered literal). Appending a family here + its fam() row above IS
 *  shipping a new abyssal word. */
export const DESCENT_AFFIX_FAMILIES: readonly string[] = [
  'deepvein', 'hadal_cold', 'voidbound', 'lampkeeper', 'crushing_deep', 'deep_echo',
];
