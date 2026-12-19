export const CULTIVAR_CFG = {
  /** Growth points required to ascend from Stage 1 ('radicle') to Stage 2 ('sapling'). */
  saplingThreshold: 1.0,
  /** Growth points required to ascend from Stage 2 ('sapling') to Stage 3 ('canopy'). */
  canopyThreshold: 2.0,
  /** Maximum stored growth points on a sovereign Canopy specimen. */
  maxGrowth: 3.0,
  /** Independent stage duration rolled once for each planting. */
  meanStageSeconds: 8.5,
  minStageSeconds: 6.8,
  maxStageSeconds: 10.2,
  stepGrowth: 0.34,
  stepRearmSeconds: 0.45,
  rootstockRestScale: 0.38,
  rootstockRestRadius: 0.72,
  /** Growth surge granted when brushed by a friendly elemental cast/flight/zone (`× cultivarGrowth`). */
  elementalNourishGrowth: 0.68,
  /** Extra Verdant Vigor growth surge granted when nourished by a pure physical or mend working. */
  verdantNourishGrowth: 0.90,
  /** Per-cultivar internal cooldown (seconds) between friendly skill nourishment surges. */
  nourishIcdSec: 0.22,
  /** Base damage bonus multiplier granted once transfigured into an Elemental Scion (`× scionPotency`). */
  scionBaseBonus: 0.10,
  /** Stage damage multipliers: radicle (1.00x), sapling (1.12x), canopy (1.26x, boosted further by scionPotency). */
  stageDamageMult: {
    radicle: 1.0,
    sapling: 1.12,
    canopy: 1.26,
  },
  /** Stage canopy radius multipliers: radicle (0.85x), sapling (1.00x), canopy (1.18x). */
  stageRadiusMult: {
    radicle: 0.85,
    sapling: 1.0,
    canopy: 1.18,
  },
  /** Default active Cultivar construct cap when not specified on the skill. */
  defaultMaxCultivars: 3,
  /** Maximum span between Espalier Briar stocks for weaving living razor-vine tethers. */
  espalierVineSpan: 150,
  /** Per-caster internal cooldown (seconds) for Epiphyte Seed-Coat (`verdantGraft >= 1`) spore-pod bursts. */
  epiphytePodIcdSec: 0.95,
  /** Base skill-damage scale of an Epiphyte Spore-Pod burst. */
  epiphytePodScale: 0.54,
  /** Base radius of an Epiphyte Spore-Pod burst. */
  epiphytePodRadius: 40,
  /** Base duration of the `verdant_canopy` buff granted on Sovereign Harvest overbloom. */
  overbloomBuffDuration: 5.0,
} as const;

export type CultivarStage = 'radicle' | 'sapling' | 'canopy';

export type CultivarStrain =
  | 'untamed'
  | 'pyre_thorn'
  | 'rime_calyx'
  | 'fulgur_bough'
  | 'blight_pitcher';

export type CultivarKind =
  | 'bulb'      // Rootstock Bulb (pure adaptable flora construct)
  | 'espalier'  // Espalier Briar-Hedgerow (vine-tethered flora construct)
  | 'censer'    // Dew-Bell Censer (chilling ward-mist flora construct)
  | 'seedshot'  // Dehiscent Seed-Volley (elemental seed grafts and seeded carriers)
  | 'lash';     // Cambium Lash (melee whip + synchronized mature Cultivar snap)

export interface CultivarSpec {
  kind: CultivarKind;
  /** Default starting strain when planted (default `'untamed'`). */
  initialStrain?: CultivarStrain;
  /** Starting growth points when planted (default `0`). */
  initialGrowth?: number;
  /** Autonomous pulse interval in seconds for pulsing flora. */
  pulseInterval?: number;
  /** Autonomous pulse damage scale (`× cultivarGain × stageMult × scionMult`). */
  pulseScale?: number;
  /** Base plant effect radius (`× aoeRadius × canopyRadius × stageRadiusMult`). */
  canopyBaseRadius?: number;
  /** Base maximum active flora constructs for this skill before `cultivarCap` & `constructMaxCount`. */
  maxCultivars?: number;
  /** When true, subsequent elemental hits can re-graft an already-transfigured Scion to a new element. */
  mutableScion?: boolean;
  /** 'censer': base ally heal per pulse (`× healPower × cultivarGain`) + ward pulse. */
  mendAmount?: number;
  wardAmount?: number;
  /** 'espalier': living vine tether DPS scale between sibling Cultivars. */
  vineScale?: number;
  /** 'seedshot': duration of Wild Radicle sprouts germinated on primary impact (0 disables). */
  sproutDuration?: number;
  /** 'lash': damage multiplier of each mature Cultivar's Synchronized Briar Snap. */
  syncSnapScale?: number;
}

export interface CultivarCommandEffect {
  type: 'cultivarCommand';
  /** 'harvest': releases a stage-scaled burst at each affected plant.
   *  'consume_pollination': collapses `spore_pollinated` stacks on enemies in range for compounding burst damage!
   *  'reseed': bursts active Canopy Cultivars in cataclysmic Twin-Scion shattering blooms & immediately replants fresh Saplings! */
  mode: 'harvest' | 'consume_pollination' | 'reseed';
  range: number;
  damageScale: number;
  burstRadius: number;
  /** Ripen the group present at cast time, then harvest it. */
  ripen?: boolean;
}

/** Resolve the discrete botanical stage for a continuous `growth` value (`>= 0`). */
export function resolveCultivarStage(growth: number): CultivarStage {
  if (growth >= CULTIVAR_CFG.canopyThreshold - 1e-6) return 'canopy';
  if (growth >= CULTIVAR_CFG.saplingThreshold - 1e-6) return 'sapling';
  return 'radicle';
}

/** Numeric wire code (`1` = radicle, `2` = sapling, `3` = canopy) for compact co-op snapshots. */
export function cultivarStageToCode(stage: CultivarStage): 1 | 2 | 3 {
  return stage === 'canopy' ? 3 : stage === 'sapling' ? 2 : 1;
}

export function cultivarCodeToStage(code: number): CultivarStage {
  return code >= 3 ? 'canopy' : code === 2 ? 'sapling' : 'radicle';
}

const STRAIN_CODES: readonly CultivarStrain[] = [
  'untamed', 'pyre_thorn', 'rime_calyx', 'fulgur_bough', 'blight_pitcher',
];

export function cultivarStrainToCode(strain: CultivarStrain): number {
  const idx = STRAIN_CODES.indexOf(strain);
  return idx >= 0 ? idx : 0;
}

export function cultivarCodeToStrain(code: number): CultivarStrain {
  return STRAIN_CODES[code] ?? 'untamed';
}

/** Map a skill's elemental tags to the Alchemical Scion strain it grafts (`null` for pure physical/neutral). */
export function resolveScionFromTags(tags: { has(t: string): boolean }): CultivarStrain | null {
  if (tags.has('fire')) return 'pyre_thorn';
  if (tags.has('cold')) return 'rime_calyx';
  if (tags.has('lightning')) return 'fulgur_bough';
  if (tags.has('chaos')) return 'blight_pitcher';
  return null;
}

/** Palette color for each Cultivar Scion strain. */
export function cultivarStrainColor(strain: CultivarStrain, fallback = '#7ed46a'): string {
  switch (strain) {
    case 'pyre_thorn': return '#ff8844';
    case 'rime_calyx': return '#84d6ff';
    case 'fulgur_bough': return '#ffe066';
    case 'blight_pitcher': return '#be78f0';
    default: return fallback;
  }
}

/** Compute the combined Stage × Scion damage multiplier for a Cultivar specimen. */
export function cultivarStageAndScionMult(
  stage: CultivarStage,
  strain: CultivarStrain,
  scionPotencyStat = 1,
  stageEffect = 1,
): number {
  const pot = Math.max(0.2, scionPotencyStat);
  const baseStage = CULTIVAR_CFG.stageDamageMult[stage];
  // Canopy specimens also gain extra top-end scaling from scionPotency:
  const stageMult = stage === 'canopy'
    ? 1 + (baseStage - 1) * (0.65 + 0.35 * pot)
    : baseStage;
  const scionMult = strain !== 'untamed'
    ? 1 + CULTIVAR_CFG.scionBaseBonus * pot
    : 1;
  return (1 + (stageMult - 1) * stageEffect) * scionMult;
}

/** Compute the live canopy radius multiplier for `stage` and `canopyRadius` stat. */
export function cultivarRadiusMult(stage: CultivarStage, canopyRadiusStat = 1): number {
  return CULTIVAR_CFG.stageRadiusMult[stage] * Math.max(0.35, canopyRadiusStat);
}

/** Resolved range of a growth pulse, resting bulb or active Dew-Bell. Used by combat and both render seats. */
export function cultivarPulseRadius(spec: CultivarSpec, stage: CultivarStage, canopyRadius: number,
  aoeScale: number, resting = false): number {
  return (spec.canopyBaseRadius ?? 56) * cultivarRadiusMult(stage,canopyRadius) * aoeScale
    * (resting ? CULTIVAR_CFG.rootstockRestRadius : 1);
}

/** Advance growth cleanly within `[0, CULTIVAR_CFG.maxGrowth]` and report stage transitions. */
export function stepCultivarGrowth(
  prevGrowth: number,
  addedRawGrowth: number,
  growthRateStat = 1,
): { nextGrowth: number; prevStage: CultivarStage; nextStage: CultivarStage; ascended: boolean } {
  const prevClamped = Math.max(0, Math.min(CULTIVAR_CFG.maxGrowth, prevGrowth));
  const prevStage = resolveCultivarStage(prevClamped);
  const delta = Math.max(0, addedRawGrowth) * Math.max(0.25, growthRateStat);
  const nextGrowth = Math.max(0, Math.min(CULTIVAR_CFG.maxGrowth, prevClamped + delta));
  const nextStage = resolveCultivarStage(nextGrowth);
  return {
    nextGrowth,
    prevStage,
    nextStage,
    ascended: cultivarStageToCode(nextStage) > cultivarStageToCode(prevStage),
  };
}

/** Resolve maximum active Cultivar flora constructs (`base + cultivarCap + constructMaxCount`). */
export function cultivarCapacity(baseMax: number, cultivarCapStat = 0, constructMaxStat = 0): number {
  return Math.max(1, Math.min(8, Math.round(baseMax) + Math.max(0, Math.round(cultivarCapStat)) + Math.max(0, Math.round(constructMaxStat))));
}
