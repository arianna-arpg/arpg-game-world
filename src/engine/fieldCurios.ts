// ---------------------------------------------------------------------------
// FIELD CURIOS ENGINE — drives Obscured Ritual Altars & Category I Curios.
//
// Lifecycle & persistence:
//   · Each site derives deterministically from `(currentZoneSeed ^ CURIO_CFG.salt)`.
//   · ZoneMemory.fieldCurioStates stores compact integer state codes per site
//     index (`0` = untouched, `1` = uncovered/flushed, `2` = spent/completed) so
//     re-entries replay opened caskets, unsealed waystones, dug graves, and
//     completed ritual altars faithfully without re-paying loot.
// ---------------------------------------------------------------------------

import type { Vec2 } from '../core/math';
import { Rng } from '../core/rng';
import type { Doodad } from './levelgen';
import { registerLightwell } from './lightwells';
import type { DamageType } from './stats';
import {
  ABYSSAL_RITUAL_ROSTER,
  LEY_TURRET_RADIUS,
  leyCapacitorEligibleForBiome,
  MUSTER_LURE_RADIUS,
  MUSTER_RING_RADIUS,
  musterInstrumentForBiome,
  RAVENOUS_MAW_RADIUS,
  scryingPoolEligibleForBiome,
  VOLATILE_CASK_BLAST_RADIUS,
  WAYFARER_WARM_RADIUS,
  type AlchemistBrewDef,
  type CorneredCaravanDef,
  type DeadfallDef,
  type FallenAdventurerDef,
  type GeodeChimeDef,
  type GlimmerGuideDef,
  type MusterInstrumentDef,
  type RavenousMawDef,
  type RitualWaveRosterSpec,
  type ScryingPoolDef,
  type SinkingCofferTheme,
  type VolatileCaskDef,
  type WaystoneSealDef,
  type WeaponRackDef,
  type WildFontShardDef,
} from '../data/fieldCurios';

// Register kindled Wayfarer Fire-Rings into the Lightwell survival fabric
// (drawn == tested: WAYFARER_WARM_RADIUS governs light, warms, and residence).
registerLightwell({ kind: 'wayfarer_fire_lit', feed: 7.5 });

export type FieldCurioKind =
  | 'ritual_altar'
  | 'ossuary_casket'
  | 'sealed_waystone'
  | 'shallow_grave'
  | 'glitter_hoard'
  | 'alchemist_still'
  | 'weapon_rack'
  | 'wayfarer_hearth'
  | 'blood_chalice'
  | 'iron_cage'
  | 'muster_instrument'
  | 'sinking_coffer'
  | 'volatile_cask'
  | 'ley_capacitor'
  | 'chocked_deadfall'
  | 'fallen_adventurer'
  | 'cornered_caravan'
  | 'ravenous_maw'
  | 'smuggler_camp'
  | 'scrying_pool'
  | 'glimmer_guide'
  | 'wild_font_shard'
  | 'geode_chime';

export const CURIO_CFG = {
  /** Salted placement stream at zone load (never shifts layout/spawn RNG). */
  salt: 0x47b3c9,
  /** Chance a qualifying zone rolls field curios, and count range per zone. */
  chance: 0.92,
  count: [4, 6] as [number, number],
  portalClear: 130,
  /** Weighted selection across Ritual Altars + Categories I–VI curio families. */
  weights: {
    ritual_altar: 1.35,
    ossuary_casket: 0.8,
    sealed_waystone: 0.8,
    shallow_grave: 0.8,
    glitter_hoard: 0.9,
    alchemist_still: 0.8,
    weapon_rack: 0.8,
    wayfarer_hearth: 0.8,
    blood_chalice: 0.8,
    iron_cage: 0.85,
    muster_instrument: 0.8,
    sinking_coffer: 0.8,
    volatile_cask: 0.9,
    ley_capacitor: 0.85,
    chocked_deadfall: 0.85,
    fallen_adventurer: 0.85,
    cornered_caravan: 0.8,
    ravenous_maw: 0.85,
    smuggler_camp: 0.85,
    scrying_pool: 0.8,
    glimmer_guide: 0.85,
    wild_font_shard: 0.7,
    geode_chime: 0.85,
  } as Record<FieldCurioKind, number>,

  ritual: {
    plinthRadius: 17,
    coverCount: [5, 7] as [number, number],
    coverRing: [4, 24] as [number, number],
    /** Reveal threshold: 0 = every obscuring urn/cluster/crate genuinely breaks before unveiling! */
    unveilAtRemaining: 0,
    dwellSec: 0.85,
    dwellRadius: 68,
    /** 66/33 split: 2/3 Sanctified immediate tribute, 1/3 Cursed Dreadspawn waves. */
    sanctifiedChance: 2 / 3,
    waves: 3,
    waveCounts: [[3, 5], [4, 6], [4, 6]] as [number, number][],
    spawnBand: [54, 128] as [number, number],
    brazierRing: 54,
    /** Mercy timer so one distant straggler behind terrain never stalls wave 2/3. */
    waveMercySec: 11,
    /** Elevated loot potency bonus on completing all 3 cursed waves. */
    cursedPotencyBonus: 0.85,
    roster: ABYSSAL_RITUAL_ROSTER as RitualWaveRosterSpec,
  },

  casket: {
    radius: 16,
    maxStraps: 3,
    hitIcdSec: 0.2,
    /** Attackers at or above this effectiveWeight smash all straps in one blow! */
    heavySmashWeight: 1.45,
    hoardChance: 0.45,
    scarabChance: 0.30, // remaining 0.25 = Risen Tomb Sentinel
    scarabCount: [8, 12] as [number, number],
  },

  waystone: {
    radius: 15,
    maxHits: 4,
    hitIcdSec: 0.2,
    buffDurationSec: 22,
    buffRadius: 165,
  },

  grave: {
    radius: 15,
    crowCount: [2, 3] as [number, number],
    crowFlushRadius: 145,
    dwellSec: 1.05,
    dwellRadius: 66,
    ambushChance: 0.35,
  },

  glitter: {
    radius: 15,
    /** 50/50 split: lone panicked Gilded Scuttler vs. Jewel-Beetle carpet. */
    scuttlerChance: 0.5,
    beetleCount: [13, 18] as [number, number],
    scuttlerLifespanSec: 14,
    beetleLifespanSec: 11,
    scuttlerHitDropIcd: 0.45,
  },

  still: {
    radius: 16,
    dwellSec: 0.75,
    dwellRadius: 64,
    buffDurationSec: 240,
    cinderNovaRadius: 125,
    quicksilverSurgeSec: 6.0,
    ironbarkBastionSec: 7.0,
  },

  rack: {
    radius: 16,
    dwellSec: 0.55,
    dwellRadius: 64,
    buffDurationSec: 240,
    anvilShoveStrength: 245,
  },

  hearth: {
    radius: 16,
    dwellSec: 0.65,
    dwellRadius: 66,
    warmRadius: WAYFARER_WARM_RADIUS,
    /** Rate multiplier melting chill/frozen/poison/bleed stacks inside warmth. */
    ailmentThawRate: 3.5,
    lifeWarmthPctPerSec: 0.024,
    manaWarmthPctPerSec: 0.02,
    /** Chance kindling draws something from the dark (cache vs. stalkers). */
    visitorChance: 0.34,
    stalkerShare: 0.5, // of visitors: 50% traveler's cache, 50% night-stalker pack
    visitorDelaySec: 1.6,
    stalkerCount: [3, 4] as [number, number],
  },

  chalice: {
    radius: 16,
    dwellSec: 0.7,
    dwellRadius: 66,
    maxTaps: 3,
    /** Life tithe per pour (20% of maxLife; requires >24% current life so never self-lethal). */
    lifeCostFrac: 0.2,
    minSafeLifeFrac: 0.24,
    tapCooldownSec: 1.2,
    /** On 3rd tap: 45% wakes a promoted Blood-Fed Avatar alongside the Rare+ payout! */
    avatarChance: 0.45,
  },

  cage: {
    radius: 17,
    maxChains: 3,
    hitIcdSec: 0.2,
    /** 60% calm visual tell, 40% feral crimson rattling tell. */
    calmChance: 0.6,
    /** 15% of calm cages are false-stillness mimics that snap feral on chain #3! */
    mimicChance: 0.15,
    /** Base duration (sec) for rescued allies, scaled by player effectDuration! */
    allyBaseDurationSec: 45,
  },

  muster: {
    radius: 16,
    lureRadius: MUSTER_LURE_RADIUS,
    challengeRadius: MUSTER_RING_RADIUS,
    challengeDurationSec: 20,
  },

  coffer: {
    radius: 16,
    wakeRadius: 210,
    sinkDurationSec: 11.5,
    dwellSec: 0.65,
    dwellRadius: 68,
    guardCount: [2, 3] as [number, number],
  },

  cask: {
    radius: 14,
    clusterCount: [2, 3] as [number, number],
    clusterRing: [36, 54] as [number, number],
    fuseSec: 1.1,
    chainFuseSec: 0.22,
    impactFuseSec: 0.14,
    bowlSpeed: 460,
    bowlDrag: 2.35,
    blastRadius: VOLATILE_CASK_BLAST_RADIUS,
    /** Hero self-graze cap inside danger ring (12% maxLife pre-mitigation). */
    heroSelfFrac: 0.12,
  },

  capacitor: {
    radius: 16,
    maxCharge: 3,
    hitIcdSec: 0.18,
    turretBaseDurationSec: 12.0,
    turretRadius: LEY_TURRET_RADIUS,
    fireIntervalSec: 0.85,
    targetsPerPulse: 2,
  },

  deadfall: {
    radius: 17,
  },

  fallen: {
    radius: 16,
    dwellSec: 0.7,
    dwellRadius: 66,
    /** 32% chance searching a fallen adventurer rouses their Restless Echo! */
    echoChance: 0.32,
  },

  caravan: {
    radius: 18,
    /** Dormant & invulnerable until a player enters sight range (fairness law)! */
    wakeRadius: 275,
    raiderCount: [3, 4] as [number, number],
    /** Extra chance non-pilgrim supply wains also carry a grateful stowaway soul. */
    bonusSoulChance: 0.35,
  },

  maw: {
    radius: 17,
    feedRadius: RAVENOUS_MAW_RADIUS,
    requiredKills: 6,
  },

  smuggler: {
    radius: 16,
    dwellSec: 0.65,
    dwellRadius: 64,
    /** 50/50 split: genuine windfall vs. tripwire-rigged cutthroat ambush! */
    riggedChance: 0.5,
    pegOffset: 34,
    wireTouchWidth: 16,
    ambushCount: [3, 4] as [number, number],
    snareDurationSec: 1.6,
    heroShrapnelFrac: 0.1,
  },

  scrying: {
    radius: 16,
    dwellSec: 0.75,
    dwellRadius: 66,
    /** Radiance >= dayThreshold reflects bright solar corona; < dayThreshold reflects starlit night! */
    dayThreshold: 0.5,
    clarityDurationSec: 28,
    clarityRadius: 165,
    restoreLifeFrac: 0.25,
    restoreManaFrac: 0.25,
  },

  guide: {
    radius: 13,
    approachRadius: 115,
    hopSpeed: 295,
    hopCount: 3,
    hopStep: 140,
    landmarkSearchMin: 185,
    landmarkSearchMax: 780,
    moteTrailInterval: 0.16,
    graceDurationSec: 14,
  },

  fontShard: {
    radius: 16,
    dwellSec: 0.85,
    dwellRadius: 66,
    /** 28% chance unstable channeling shatters the shard into a Void-Touched Custodian! */
    custodianChance: 0.28,
  },

  geodeChime: {
    radius: 17,
    prongRadius: 11,
    prongRingDist: 50,
    earshot: 340,
    hitIcdSec: 0.14,
    /** Slow (Largo), Medium (Moderato), Fast (Presto) periods in seconds! */
    periods: [1.55, 0.95, 0.52] as readonly [number, number, number],
    harmonyBuffSec: 22,
    harmonyRadius: 165,
  },
} as const;

export const CURIO_MEMO_STATE = {
  UNTOUCHED: 0,
  UNCOVERED: 1,
  SPENT: 2,
  /** Uncovered ritual altar whose cursed trial was previously started & abandoned;
   *  resets cleanly so the player can still win the altar chest, while wave spawns
   *  wear `noBounty` to prevent infinite zone-hop XP farming. */
  TRIAL_RETRIED: 3,
  /** Active cornered caravan abandoned mid-siege: resets cleanly so the player can
   *  still rescue the wain & shelter the soul, while re-spawned raiders wear `noBounty`. */
  CARAVAN_RETRIED: 7,
  /** Woken sinking spoil-coffer abandoned before 75% depth: resumes at half-depth
   *  and marks re-spawned coffer guards `noBounty` to prevent guard XP farming. */
  COFFER_RETRIED: 8,
  /** Dusk/Night Scrying Pool whose Mirror-Shade duel was abandoned mid-fight:
   *  resets cleanly so the player can still win the jewelry hoard, with `noBounty` on retry. */
  SCRYING_RETRIED: 9,
} as const;

export interface FieldCurioSite {
  id: string;
  regionId: string;
  index: number;
  kind: FieldCurioKind;
  pos: Vec2;
  tier: number;
  seed: number;
  /** Primary doodad (plinth, casket, waystone, grave, or glitter slab/log). */
  doodad: Doodad;
  /** Secondary doodads (obscuring pots, ritual braziers, or perched crows). */
  auxDoodads: Doodad[];
  /** Persistent lifecycle code: 0 = untouched, 1 = uncovered/flushed, 2 = spent. */
  memoState: number;
  /** Shared dwell accumulator for dwell-activated curios. */
  dwell: number;
  /** Last strike timestamp for hit-counted curios (casket / waystone). */
  lastStruckAt: number;

  // Kind-specific runtime fields
  ritual?: {
    outcome: 'sanctified' | 'cursed';
    roster: RitualWaveRosterSpec;
    trialActive: boolean;
    retried: boolean;
    waveIndex: number; // 0 = not started, 1..3 = current wave
    waveStartedAt: number;
    braziers: Doodad[];
    sigilRing?: Doodad;
    bornTag: string;
    coverActorTag: string;
  };
  casket?: {
    straps: number;
    outcome: 'hoard' | 'scarabs' | 'sentinel';
  };
  waystone?: {
    sealDef: WaystoneSealDef;
    wear: number;
  };
  grave?: {
    crowsFlushed: boolean;
    ambush: boolean;
  };
  glitter?: {
    outcome: 'scuttler' | 'beetles';
  };
  still?: {
    brewDef: AlchemistBrewDef;
    lastFullShimmerAt?: number;
  };
  rack?: {
    rackDef: WeaponRackDef;
    lastFullShimmerAt?: number;
  };
  hearth?: {
    lit: boolean;
    kindledAt: number;
    visitorOutcome: 'none' | 'cache' | 'stalkers';
    visitorResolved: boolean;
    emberRing?: Doodad;
    warmPulseAcc: number;
  };
  chalice?: {
    taps: number; // 0..3
    cooldownUntil: number;
    wakesAvatar: boolean;
    lastRefusalShimmerAt?: number;
  };
  cage?: {
    chains: number; // 3..0
    visualMood: 'calm' | 'feral';
    outcome: 'ally' | 'abomination';
  };
  muster?: {
    instDef: MusterInstrumentDef;
    rung: boolean;
    rungAt: number;
    challengeRing?: Doodad;
  };
  coffer?: {
    theme: SinkingCofferTheme;
    woken: boolean;
    retried?: boolean;
    sunkElapsed: number;
    state: 'dormant' | 'sinking' | 'opened' | 'submerged';
  };
  cask?: {
    caskDef: VolatileCaskDef;
    units: VolatileCaskUnit[];
  };
  capacitor?: {
    charge: number; // 0..3
    tone: DamageType;
    active: boolean;
    fused: boolean;
    expiresAt: number;
    nextShotAt: number;
    ownerId?: number;
    turretRing?: Doodad;
  };
  deadfall?: {
    dfDef: DeadfallDef;
    sprung: boolean;
    dir: number;
    from: Vec2;
    to: Vec2;
    chockDoodad?: Doodad;
    grooveDoodad?: Doodad;
  };
  fallen?: {
    faDef: FallenAdventurerDef;
    rousesEcho: boolean;
  };
  caravan?: {
    cvDef: CorneredCaravanDef;
    state: 'dormant' | 'active' | 'saved' | 'wrecked';
    retried?: boolean;
    allyTag: string;
    raiderTag: string;
    sheltersBonusSoul: boolean;
    allyActorId?: number;
  };
  maw?: {
    mawDef: RavenousMawDef;
    kills: number;
    bloomed: boolean;
    feedRing?: Doodad;
  };
  smuggler?: {
    rigged: boolean;
    state: 'ready' | 'disarmed' | 'looted' | 'sprung';
    wireDir: number;
    wireLen?: number;
    pegPos: Vec2;
    pegDoodad?: Doodad;
  };
  scrying?: {
    poolDef: ScryingPoolDef;
    state: 'ready' | 'active_shade' | 'spent';
    retried?: boolean;
    shadeTag: string;
    lastDaylit?: boolean;
  };
  guide?: {
    guideDef: GlimmerGuideDef;
    state: 'perched' | 'hopping' | 'waiting' | 'spent';
    hopIndex: number; // 0 = at stone, 1..N = hop index
    waypoints: Vec2[];
    targetKind?: 'hollow' | 'annex' | 'ritual_altar' | 'well' | 'curio' | 'puzzle' | 'chest' | 'harvest' | 'trove';
    targetPos?: Vec2;
    moteTimer: number;
    stoneDoodad?: Doodad;
  };
  fontShard?: {
    shardDef: WildFontShardDef;
    shattersIntoCustodian: boolean;
    shattered: boolean;
  };
  geodeChime?: {
    chimeDef: GeodeChimeDef;
    /** Permutation of prong indices [0, 1, 2]: order[rank] = prongIdx for rank 0(slow), 1(med), 2(fast). */
    order: [number, number, number];
    progress: number; // 0..3
    pulseAt: [number, number, number];
    prongs: [Doodad, Doodad, Doodad];
  };
}

export interface VolatileCaskUnit {
  index: number;
  doodad: Doodad;
  ringDoodad?: Doodad;
  state: 'intact' | 'primed' | 'spent';
  fuseRemaining: number;
  vel: Vec2;
  igniterId?: number;
}

/** Tracked fleeing treasure critters with a finite burrow-away fuse. */
export interface TreasureCritterRuntime {
  actorId: number;
  regionId: string;
  kind: 'scuttler' | 'beetle';
  despawnAt: number;
  lastHitDropAt: number;
}

const CURIO_KINDS = Object.keys(CURIO_CFG.weights) as FieldCurioKind[];

export function pickFieldCurioKind(rng: Rng, biome?: string, skySheltered = false): FieldCurioKind {
  const canMuster = musterInstrumentForBiome(biome) !== null;
  const canCapacitor = leyCapacitorEligibleForBiome(biome);
  const canScrying = scryingPoolEligibleForBiome(biome, skySheltered);
  let total = 0;
  for (const k of CURIO_KINDS) {
    if (k === 'muster_instrument' && !canMuster) continue;
    if (k === 'ley_capacitor' && !canCapacitor) continue;
    if (k === 'scrying_pool' && !canScrying) continue;
    total += CURIO_CFG.weights[k];
  }
  let roll = rng.next() * total;
  for (const k of CURIO_KINDS) {
    if (k === 'muster_instrument' && !canMuster) continue;
    if (k === 'ley_capacitor' && !canCapacitor) continue;
    if (k === 'scrying_pool' && !canScrying) continue;
    roll -= CURIO_CFG.weights[k];
    if (roll <= 0) return k;
  }
  return 'ritual_altar';
}

export function deriveCurioOutcomeRng(siteSeed: number, salt: number): Rng {
  return new Rng((siteSeed ^ salt) >>> 0);
}

/** Determine whether a casket blow shatters all remaining iron straps at once. */
export function isHeavyCasketSmash(attackerWeight: number, isCritOrSlam: boolean): boolean {
  return attackerWeight >= CURIO_CFG.casket.heavySmashWeight || isCritOrSlam;
}

/** Check if a landed strike's dominant damage type counters a waystone's seal. */
export function strikeCountersWaystone(
  seal: WaystoneSealDef,
  dominantType: DamageType | null | undefined,
): boolean {
  return dominantType != null && dominantType === seal.weakTo;
}
