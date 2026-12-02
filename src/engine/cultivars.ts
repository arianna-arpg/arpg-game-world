// ---------------------------------------------------------------------------
// GLASSHOUSES OF THE CULTIVAR — Alchemical Arboriculture & Scion Grafting (engine/cultivars.ts)
//
// Governs multi-stage battlefield flora (`ConstructState.cultivarGrowth`,
// `cultivarStage`, `cultivarStrain`) and cross-elemental Scion alchemy:
//   1. Three-Stage Maturation (`radicle` -> `sapling` -> `canopy`):
//      - Planted rootstocks mature continuously (`growthPerSec * cultivarGrowth`)
//        and surge ahead whenever brushed by a friendly cast, flight, or zone!
//      - Each higher stage expands canopy radius (`0.85x -> 1.00x -> 1.18x`) and
//        multiplies pulse & bloom potency (`1.00x -> 1.28x -> 1.60x`).
//   2. Cross-Elemental Scion Grafting (`CultivarStrain`):
//      - Touching a Cultivar with a friendly elemental/chaos working transfigures
//        an `'untamed'` (or `mutableScion`) stock into a specialized Scion:
//          * `fire`      -> `'pyre_thorn'`     (Cinder-Briar: Fire + Burn)
//          * `cold`      -> `'rime_calyx'`     (Rime-Calyx: Cold + Chill)
//          * `lightning` -> `'fulgur_bough'`   (Fulgur-Bough: Lightning + Chain Arc + Shock)
//          * `chaos`     -> `'blight_pitcher'` (Carrion-Pitcher: Chaos + Pull + Poison)
//      - Pure `physical` / `mend` workings feed an extra surge of Verdant Vigor
//        growth without overwriting an existing elemental Scion.
//   3. Modular Rhizome Bridges (`verdantGraft`):
//      - `1` (Epiphyte Seed-Coat): non-Cultivar striking arts dust `spore_pollinated`,
//        nourish nearby Cultivars, and germinate volatile Epiphyte Spore-Pods on hit!
//      - `2` (Symbiotic Foliar Feed): casting any elemental/chaos striking art
//        projects a remote Foliar Scion Wave into your nearest Cultivar within 460px!
// ---------------------------------------------------------------------------

export const CULTIVAR_CFG = {
  /** Growth points required to ascend from Stage 1 ('radicle') to Stage 2 ('sapling'). */
  saplingThreshold: 1.0,
  /** Growth points required to ascend from Stage 2 ('sapling') to Stage 3 ('canopy'). */
  canopyThreshold: 2.0,
  /** Maximum stored growth points on a sovereign Canopy specimen. */
  maxGrowth: 3.0,
  /** Base passive growth accrued per second (`× cultivarGrowth`). */
  passiveGrowthPerSec: 0.28,
  /** Growth surge granted when brushed by a friendly elemental cast/flight/zone (`× cultivarGrowth`). */
  elementalNourishGrowth: 0.68,
  /** Extra Verdant Vigor growth surge granted when nourished by a pure physical or mend working. */
  verdantNourishGrowth: 0.90,
  /** Per-cultivar internal cooldown (seconds) between friendly skill nourishment surges. */
  nourishIcdSec: 0.22,
  /** Base damage bonus multiplier granted once transfigured into an Elemental Scion (`× scionPotency`). */
  scionBaseBonus: 0.24,
  /** Stage damage multipliers: radicle (1.00x), sapling (1.28x), canopy (1.60x, boosted further by scionPotency). */
  stageDamageMult: {
    radicle: 1.0,
    sapling: 1.28,
    canopy: 1.60,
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
  espalierVineSpan: 310,
  /** Reach of Symbiotic Foliar Feed (`verdantGraft >= 2`) remote Scion nourishment. */
  foliarFeedRange: 460,
  /** Per-caster internal cooldown (seconds) for Epiphyte Seed-Coat (`verdantGraft >= 1`) spore-pod bursts. */
  epiphytePodIcdSec: 0.95,
  /** Base skill-damage scale of an Epiphyte Spore-Pod burst. */
  epiphytePodScale: 0.54,
  /** Base radius of an Epiphyte Spore-Pod burst. */
  epiphytePodRadius: 68,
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
  | 'censer'    // Dew-Bell Censer (sanctuary mist mend + damage flora construct)
  | 'seedshot'  // Dehiscent Seed-Volley (ranged seed-fan + impact radicle sprout)
  | 'lash';     // Cambium Lash (melee whip + synchronized mature Cultivar snap)

export interface CultivarSpec {
  kind: CultivarKind;
  /** Default starting strain when planted (default `'untamed'`). */
  initialStrain?: CultivarStrain;
  /** Starting growth points when planted (default `0`). */
  initialGrowth?: number;
  /** Autonomous pulse interval in seconds for flora constructs (`bulb` / `espalier` / `censer`). */
  pulseInterval?: number;
  /** Autonomous pulse damage scale (`× cultivarGain × stageMult × scionMult`). */
  pulseScale?: number;
  /** Base canopy pulse & pollination radius (`× aoeRadius × canopyRadius × stageRadiusMult`). */
  canopyBaseRadius?: number;
  /** Base maximum active flora constructs for this skill before `cultivarCap` & `constructMaxCount`. */
  maxCultivars?: number;
  /** When true, subsequent elemental hits can re-graft an already-transfigured Scion to a new element. */
  mutableScion?: boolean;
  /** 'censer': base ally heal per pulse (`× healPower × cultivarGain`) + ward pulse. */
  mendAmount?: number;
  /** 'espalier': living vine tether DPS scale between sibling Cultivars. */
  vineScale?: number;
  /** 'seedshot': duration of Wild Radicle sprouts germinated on primary impact (0 disables). */
  sproutDuration?: number;
  /** 'lash': radius around caster within which friendly Cultivars are nourished & commanded to snap. */
  lashCommandRange?: number;
  /** 'lash': damage multiplier of each mature Cultivar's Synchronized Briar Snap. */
  syncSnapScale?: number;
}

export interface CultivarCommandEffect {
  type: 'cultivarCommand';
  /** 'harvest': detonates Harvest Overbloom blasts around all active Cultivars (scaled by stage + Scion) & ascends them to Canopy!
   *  'consume_pollination': collapses `spore_pollinated` stacks on enemies in range for compounding burst damage!
   *  'reseed': bursts active Canopy Cultivars in cataclysmic Twin-Scion shattering blooms & immediately replants fresh Saplings! */
  mode: 'harvest' | 'consume_pollination' | 'reseed';
  range: number;
  damageScale: number;
  burstRadius: number;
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
  return stageMult * scionMult;
}

/** Compute the live canopy radius multiplier for `stage` and `canopyRadius` stat. */
export function cultivarRadiusMult(stage: CultivarStage, canopyRadiusStat = 1): number {
  return CULTIVAR_CFG.stageRadiusMult[stage] * Math.max(0.35, canopyRadiusStat);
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
