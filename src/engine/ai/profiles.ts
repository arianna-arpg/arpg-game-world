// ---------------------------------------------------------------------------
// COGNITIVE TIER PROFILES — `src/engine/ai/profiles.ts`
//
// Classifies every bestiary entity into one of 4 modular cognitive tiers while
// preserving its native `ARCHETYPES` fallback tactic:
//   - Tier 0 (`tropism`): Stimulus-response steering (oozes, spores, mindless
//     wall-smearing shamblers, simple constructs; < 4 µs/body).
//   - Tier 1 (`instinct`): Homeostatic biological needs (hunger, fatigue, fear,
//     warmth, brood) + circadian/weather routines + herd/pack boids.
//   - Tier 2 (`tactical`): Shared `SquadBlackboard` role slots, Commander
//     set-plays, obedience checks, and crisp native `ARCHETYPES` fallback.
//   - Tier 3 (`radiant`): Autonomous out-of-combat Utility + HTN-lite world
//     agendas (foraging, hauling, building/upgrading faction works, digging
//     subterranean warrens, sounding alarms, raising/consecrating corpses,
//     besieging Bastion wards) that seamlessly drop into Tier-2 tactical combat
//     the moment an enemy engages.
// ---------------------------------------------------------------------------

import { FACTION_ONTOLOGY } from '../../data/diplomacy';
import { MONSTERS, type MonsterDef } from '../../data/monsters';
import type { Actor } from '../actor';
import { normalizeBrain, type BrainType } from '../brain';

export type CognitiveTier = 'tropism' | 'instinct' | 'tactical' | 'radiant';

export type TropismStimulus = 'clamor' | 'heat' | 'light' | 'blood' | 'mana' | 'corpse';

export interface CognitiveProfile {
  readonly tier: CognitiveTier;
  readonly tierRank: 0 | 1 | 2 | 3;
  /** The native `ARCHETYPES` preset this body falls back to individually when
   *  uncommanded, when its Commander falls, or during direct tactical combat. */
  readonly fallbackArchetype: BrainType;
  /** True when this body leads warbands/camps (`commander` archetype, wardPriority >= 2
   *  with command/support presence, or explicit squadLeader). */
  readonly isCommander: boolean;
  readonly canIssueSquadPlays: boolean;
  readonly canClaimAffordances: boolean;
  readonly canBuildOrHaul: boolean;
  /** Target off-screen / adjacent-stratum LOD 1 tick frequency (Hz). */
  readonly lod1Hz: number;
  readonly senseBudgetMul: number;
  readonly tropismStimuli: readonly TropismStimulus[];
}

const DEF_PROFILE_CACHE = new WeakMap<MonsterDef, CognitiveProfile>();

export const SAPIENT_SETTLEMENT_FACTIONS = new Set<string>([
  'bandit', 'coven', 'goblin', 'gnoll', 'beastkin', 'jotun', 'chattel', 'carven',
  'chitin', 'formic', 'coilborn', 'deep', 'merefolk', 'riverbound',
  'freehold', 'crusade', 'seraphic', 'hollowborn', 'wax',
  'nightkin', 'sarcophate', 'gloamborn', 'umbral', 'occult',
  'sylvan', 'bloomkin', 'rootwild', 'junglekin',
  'demon', 'host_bhorog', 'host_molochai', 'host_morgrath', 'host_nyxara',
  'host_ozrimoth', 'host_surtash', 'host_vethriss', 'host_vormaul',
]);

const TROPISM_ID_RE = /(?:^|_)(?:ooze|slime|jelly|amoeba|spore|blob|globule|maggot|larva|wisp_mote)(?:_|$)/;
const COMMANDER_ID_RE = /(?:commander|captain|matron|taskmaster|warcaller|chieftain|thane|marshal|overseer|warden|shaman|necromancer|archon|herald|prodder|keeper)/;

function inferTropismStimuli(def: MonsterDef, faction: string): readonly TropismStimulus[] {
  const ont = FACTION_ONTOLOGY[faction];
  if (ont?.undeadUniversal) return ['blood', 'corpse', 'clamor'];
  if (ont?.pole === 'fire') return ['heat', 'clamor'];
  if (ont?.pole === 'cold') return ['heat', 'light'];
  if (ont?.elemental) return ['mana', 'clamor'];
  if (def.carrion) return ['corpse', 'blood'];
  if (TROPISM_ID_RE.test(def.id)) return ['blood', 'heat', 'clamor'];
  return ['clamor'];
}

function buildProfile(
  tier: CognitiveTier,
  fallbackArchetype: BrainType,
  isCommander: boolean,
  stimuli: readonly TropismStimulus[],
): CognitiveProfile {
  switch (tier) {
    case 'tropism':
      return {
        tier,
        tierRank: 0,
        fallbackArchetype,
        isCommander: false,
        canIssueSquadPlays: false,
        canClaimAffordances: false,
        canBuildOrHaul: false,
        lod1Hz: 0.75,
        senseBudgetMul: 0.55,
        tropismStimuli: stimuli,
      };
    case 'instinct':
      return {
        tier,
        tierRank: 1,
        fallbackArchetype,
        isCommander: false,
        canIssueSquadPlays: false,
        canClaimAffordances: true,
        canBuildOrHaul: false,
        lod1Hz: 2.0,
        senseBudgetMul: 0.9,
        tropismStimuli: stimuli,
      };
    case 'tactical':
      return {
        tier,
        tierRank: 2,
        fallbackArchetype,
        isCommander,
        canIssueSquadPlays: isCommander,
        canClaimAffordances: true,
        canBuildOrHaul: false,
        lod1Hz: 3.0,
        senseBudgetMul: 1.0,
        tropismStimuli: stimuli,
      };
    case 'radiant':
      return {
        tier,
        tierRank: 3,
        fallbackArchetype,
        isCommander,
        canIssueSquadPlays: isCommander,
        canClaimAffordances: true,
        canBuildOrHaul: true,
        lod1Hz: 3.5,
        senseBudgetMul: 1.0,
        tropismStimuli: stimuli,
      };
  }
}

/** Derive and WeakMap-cache the canonical `CognitiveProfile` for a `MonsterDef`. */
export function deriveDefCognitiveProfile(def: MonsterDef): CognitiveProfile {
  const cached = DEF_PROFILE_CACHE.get(def);
  if (cached && (def.cognitiveTier === undefined || cached.tier === def.cognitiveTier)) {
    return cached;
  }

  const norm = def.brain ? normalizeBrain(def.brain) : undefined;
  const fallbackArchetype: BrainType = norm?.base.type ?? def.brain?.type ?? 'basic';
  const faction = def.faction ?? 'wild';
  const ont = FACTION_ONTOLOGY[faction];
  const stimuli = inferTropismStimuli(def, faction);

  const isBossLike = !!(def.boss || def.bossFinish || def.brain?.script?.length || def.noNemesis && (def.xp ?? 0) >= 400);
  const isCommander = fallbackArchetype === 'commander'
    || ((def.wardPriority ?? 0) >= 2 && COMMANDER_ID_RE.test(def.id))
    || (COMMANDER_ID_RE.test(def.id) && (fallbackArchetype === 'caster' || fallbackArchetype === 'protector' || (def.wardPriority ?? 0) >= 1));

  let tier: CognitiveTier;
  if (def.cognitiveTier) {
    tier = def.cognitiveTier;
  } else if (isBossLike) {
    // Scripted/arena bosses stay focused on deterministic tactical combat.
    tier = 'tactical';
  } else if (
    def.groundDevice
    || (faction === 'construct' && !isCommander && !def.brain?.script && fallbackArchetype === 'basic')
    || (def.squish && !isCommander && !SAPIENT_SETTLEMENT_FACTIONS.has(faction))
    || TROPISM_ID_RE.test(def.id)
    || (norm?.base.move?.pathing === 'none' && !isCommander && fallbackArchetype !== 'caster')
  ) {
    tier = 'tropism';
  } else if (ont?.undeadUniversal) {
    // Mindless risen thralls respond via tropism/tactical soldiery; binders, shamans,
    // and disciplined officers exercise Radiant corpse-harvest & crypt agendas.
    if (isCommander || fallbackArchetype === 'caster' || fallbackArchetype === 'protector' || def.brain?.squad?.formation === 'line') {
      tier = 'radiant';
    } else {
      tier = norm?.base.move?.pathing === 'none' ? 'tropism' : 'tactical';
    }
  } else if (SAPIENT_SETTLEMENT_FACTIONS.has(faction)) {
    tier = 'radiant';
  } else if (ont?.herbivore || ont?.predator || faction === 'beast' || faction === 'wild' || faction === 'vermin') {
    tier = 'instinct';
  } else if (ont?.elemental) {
    tier = (ont.predator || ont.herbivore) ? 'instinct' : 'tactical';
  } else {
    tier = 'tactical';
  }

  const profile = buildProfile(tier, fallbackArchetype, isCommander, stimuli);
  DEF_PROFILE_CACHE.set(def, profile);
  return profile;
}

const DEFAULT_TACTICAL_PROFILE = buildProfile('tactical', 'basic', false, ['clamor']);
const MINION_COMMANDER_PROFILE = buildProfile('tactical', 'commander', true, ['clamor']);

/** Fast O(1) runtime cognitive profile lookup for any live `Actor`.
 *  Player minions and companions always resolve to `'tactical'` so they obey
 *  their player keeper's stances and orders rather than wild faction agendas. */
export function resolveCognitiveProfile(actor: Actor): CognitiveProfile {
  const def = actor.defId ? MONSTERS[actor.defId] : undefined;
  const base = def ? deriveDefCognitiveProfile(def) : DEFAULT_TACTICAL_PROFILE;
  const liveFaction = actor.faction ?? def?.faction ?? '';
  const stimuli = (def && liveFaction !== (def.faction ?? ''))
    ? inferTropismStimuli(def, liveFaction)
    : base.tropismStimuli;
  if (actor.isMinion() || actor.team === 'player') {
    if (base.tier === 'tactical' && stimuli === base.tropismStimuli) return base;
    return base.isCommander
      ? MINION_COMMANDER_PROFILE
      : buildProfile('tactical', base.fallbackArchetype, false, stimuli);
  }
  if (actor.cognitiveTierOverride && (actor.cognitiveTierOverride !== base.tier || stimuli !== base.tropismStimuli)) {
    return buildProfile(
      actor.cognitiveTierOverride,
      base.fallbackArchetype,
      base.isCommander || !!actor.squadLeader,
      stimuli,
    );
  }
  if (stimuli !== base.tropismStimuli) {
    const liveTier = SAPIENT_SETTLEMENT_FACTIONS.has(liveFaction) ? 'radiant' : base.tier;
    return buildProfile(liveTier, base.fallbackArchetype, base.isCommander, stimuli);
  }
  return base;
}
