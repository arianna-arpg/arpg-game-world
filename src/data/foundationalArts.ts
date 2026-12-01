// ---------------------------------------------------------------------------
// THE WAYFARER'S REPERTOIRE — Day-1 Foundational Arts & Early-Growth Goals.
//
// Two layers keep early character and account growth vibrant from minute one,
// completely independent of Vault Memory Banners:
//   1. DAY_ONE_FOUNDATIONAL_SKILLS (11 Arts): Life & Mana Flasks plus 9
//      Level-1-castable Arts balanced across the Strength, Dexterity, and
//      Intelligence triads, unlocked on every account from the first breath
//      alongside the 9 starter-class bar Arts (STARTER_SKILLS).
//   2. FOUNDATIONAL_ART_GOALS (24 Arts — 8 per attribute triad): concrete,
//      independent, single-run early gameplay targets visible in the Codex and
//      Vault. Fulfilling a goal within a run arms its Art for that triad: the
//      next newly gained or received Memory (Preformed or Rough) at or after
//      fulfillment — including a Memory earned from that completing Bounty,
//      Quest, or kill — whose recall skill roll hits that triad grants that
//      exact Art and permanently unlocks it into the account's drop pool
//      ("Show, Don't Tell" — zero extra Memory item drops, zero HUD popups,
//      pre-existing inventory Memories never retroactively grant newly armed
//      Arts, and Rough Memory Inscription rolls stay untouched). Progress does
//      not carry across deaths: you must both fulfill the goal and recall a
//      newly gained matching triad Memory in a living run to unlock the Art.
//
// All 35 Foundational Arts (11 Day-1 + 24 Repertoire) are excluded from paid
// Vault Discovery & Playstyle Banners so players never spend Mortal Essence on
// early foundational Arts.
// ---------------------------------------------------------------------------

import { deedKey } from '../engine/deeds';
import type { GateRow } from '../meta/gates';

export type FoundationalTriad = 'strength' | 'dexterity' | 'intelligence';

export type FoundationalGoalCategory =
  | 'Milestones'
  | 'Offense'
  | 'Defense & Recovery'
  | 'Exploration & Town';

export interface FoundationalArtGoalDef {
  /** Stable identifier (`foundational_<skillId>`). */
  id: string;
  /** Unlocked Art id in `SKILLS`. */
  skillId: string;
  /** Primary attribute triad matched at Memory recall. */
  triad: FoundationalTriad;
  /** Thematic grouping in the Codex & Vault tracker. */
  category: FoundationalGoalCategory;
  /** Clear, player-facing single-run target sentence shown in the Codex and Vault. */
  summary: string;
  /** Single-run gatework avenues (`any-of`): meeting any one in the current run
   *  arms the Art for the next Memory recall hitting `triad`. */
  goals: readonly GateRow[];
}

export const RUN_TRIAD_LEVEL_PREFIX = 'run_triad_level:';
export const runTriadLevelKey = (triad: FoundationalTriad): string => `${RUN_TRIAD_LEVEL_PREFIX}${triad}`;
export const LEDGER_RUN_WILD_ZONES = 'run_wild_zones';
export const LEDGER_RUN_BOSS_SLAIN = 'run_boss_slain';

export const FOUNDATIONAL_ARTS_CFG = {
  /** Intercept the next natural Memory recall in the same living run whose skill
   *  cut lands on a fulfilled goal's triad, granting and permanently unlocking it. */
  grantOnMatchingTriadRecall: true,
  /** Character level milestone within each triad for Sunder / Talon Rake / Spark. */
  levelMilestone: 3,
  /** Exclude Day-1 Foundational Arts and Wayfarer's Repertoire Arts from paid Vault
   *  Memory Discovery & Banners so players never waste Mortal Essence on early Arts. */
  excludeFromVaultDiscovery: true,
  /** Number of closest active goals previewed on the Vault Memories & Power shelf. */
  vaultPreviewCount: 3,
};

/** 11 Foundational Arts unlocked immediately on every fresh and loaded account
 *  alongside `STARTER_SKILLS` (the 9 starter-class opening bar skills):
 *    - Core Flasks (2): `life_flask`, `mana_flask`
 *    - Strength / Warrior L1-ready (3): `scythe_arc`, `seize`, `devotion`
 *    - Dexterity / Rogue L1-ready (3): `splinter_volley`, `spectral_helix`, `web_shot`
 *    - Intelligence / Magician L1-ready (3): `flame_wave`, `summon_rubblekin`, `renew` */
export const DAY_ONE_FOUNDATIONAL_SKILLS: readonly string[] = [
  'life_flask',
  'mana_flask',
  // Strength triad (Warrior starts STR 16, PRW 8, FOR 10)
  'scythe_arc',
  'seize',
  'devotion',
  // Dexterity triad (Rogue starts DEX 18, FIN 10, CHA 8)
  'splinter_volley',
  'spectral_helix',
  'web_shot',
  // Intelligence triad (Magician starts INT 22, WIS 10, WIL 12)
  'flame_wave',
  'summon_rubblekin',
  'renew',
];

const goal = (
  skillId: string,
  triad: FoundationalTriad,
  category: FoundationalGoalCategory,
  summary: string,
  goals: readonly GateRow[],
): FoundationalArtGoalDef => ({
  id: `foundational_${skillId}`,
  skillId,
  triad,
  category,
  summary,
  goals,
});

const triadLevelGoal = (
  skillId: string,
  triad: FoundationalTriad,
  articleLabel: string,
): FoundationalArtGoalDef => ({
  id: `foundational_${skillId}`,
  skillId,
  triad,
  category: 'Milestones',
  get summary(): string {
    return `Reach level ${FOUNDATIONAL_ARTS_CFG.levelMilestone} in a single run as ${articleLabel} character`;
  },
  get goals(): readonly GateRow[] {
    const lv = FOUNDATIONAL_ARTS_CFG.levelMilestone;
    return [{
      ledger: runTriadLevelKey(triad),
      n: lv,
      label: `Reach level ${lv} in a single run as ${articleLabel} character`,
    }];
  },
});

/** 24 independent single-run early-game goals (8 STR · 8 DEX · 8 INT). */
export const FOUNDATIONAL_ART_GOALS: readonly FoundationalArtGoalDef[] = [
  // --- Triad Level Milestones (3) ---
  triadLevelGoal('sunder', 'strength', 'a Strength-triad'),
  triadLevelGoal('talon_rake', 'dexterity', 'a Dexterity-triad'),
  triadLevelGoal('spark', 'intelligence', 'an Intelligence-triad'),

  // --- Combat & Offense (11) ---
  goal('gore_rend', 'strength', 'Offense',
    'Finish 25 enemies with melee hits in a single run',
    [{ ledger: deedKey('melee_finishes'), n: 25, label: 'Finish 25 enemies with melee hits in a single run' }]),
  goal('barrage', 'dexterity', 'Offense',
    'Land 40 projectile hits against enemies in a single run',
    [{ ledger: deedKey('projectile_hits'), n: 40, label: 'Land 40 projectile hits in a single run' }]),
  goal('pyre_nova', 'intelligence', 'Offense',
    'Land 35 hits dealing fire damage in a single run',
    [{ ledger: deedKey('fire_hits'), n: 35, label: 'Land 35 fire hits in a single run' }]),
  goal('frost_storm', 'intelligence', 'Offense',
    'Land 25 hits dealing cold damage in a single run',
    [{ ledger: deedKey('cold_hits'), n: 25, label: 'Land 25 cold hits in a single run' }]),
  goal('lightning_blast', 'intelligence', 'Offense',
    'Land 35 hits dealing lightning damage in a single run',
    [{ ledger: deedKey('lightning_hits'), n: 35, label: 'Land 35 lightning hits in a single run' }]),
  goal('ground_slam', 'strength', 'Offense',
    'Break enemy poise 5 times in a single run',
    [{ ledger: deedKey('poise_breaks'), n: 5, label: 'Break enemy poise 5 times in a single run' }]),
  goal('panther_pounce', 'dexterity', 'Offense',
    'Land 10 hits while concealed by Cloak or Stealth in a single run',
    [{ ledger: deedKey('hidden_hits'), n: 10, label: 'Land 10 hits while concealed in a single run' }]),
  goal('frenzy', 'strength', 'Offense',
    'Use 10 warcries in combat in a single run',
    [{ ledger: deedKey('battle_cries'), n: 10, label: 'Use 10 warcries in combat in a single run' }]),
  goal('snipe', 'dexterity', 'Offense',
    'Land 25 projectile hits from at least 160 units away in a single run',
    [{ ledger: deedKey('distant_projectile_hits'), n: 25, label: 'Land 25 distant projectile hits in a single run' }]),
  goal('whirlaxe', 'dexterity', 'Offense',
    'Deliver 12 critical killing blows in a single run',
    [{ ledger: deedKey('critical_finishes'), n: 12, label: 'Deliver 12 critical killing blows in a single run' }]),
  goal('summon_skeleton', 'intelligence', 'Offense',
    'Slay 1 boss of any faction in a single run',
    [{ ledger: LEDGER_RUN_BOSS_SLAIN, n: 1, label: 'Slay 1 boss of any faction in a single run' }]),

  // --- Defense & Recovery (4) ---
  goal('defiant_bulwark', 'strength', 'Defense & Recovery',
    'Block 12 hostile hits with a raised guard or passive block in a single run',
    [{ ledger: deedKey('blocks'), n: 12, label: 'Block 12 hostile hits in a single run' }]),
  goal('timed_strike', 'dexterity', 'Defense & Recovery',
    'Evade 25 hostile attacks in a single run',
    [{ ledger: deedKey('evades'), n: 25, label: 'Evade 25 hostile attacks in a single run' }]),
  goal('summon_sporeling', 'intelligence', 'Defense & Recovery',
    'Restore 150 life lost to enemy hits using flasks, orbs, or healing arts in a single run',
    [{ ledger: deedKey('mended_wounds'), n: 150, label: 'Restore 150 life lost to enemy hits in a single run' }]),
  goal('iron_ward', 'strength', 'Defense & Recovery',
    'Survive 400 total life damage from enemy hits in a single run',
    [{ ledger: deedKey('survived_hit_damage'), n: 400, label: 'Survive 400 life damage from enemy hits in a single run' }]),

  // --- Exploration & Town (6) ---
  goal('heave', 'strength', 'Exploration & Town',
    'Slay 1 Crowned champion in a single run',
    [{ ledger: 'crowned_killed', n: 1, label: 'Slay 1 Crowned champion in a single run' }]),
  goal('machete_arc', 'dexterity', 'Exploration & Town',
    'Land 8 melee critical hits in a single run',
    [{ ledger: deedKey('melee_crits'), n: 8, label: 'Land 8 melee critical hits in a single run' }]),
  goal('crushing_leap', 'strength', 'Exploration & Town',
    'Explore 3 wild zones in a single run',
    [{ ledger: LEDGER_RUN_WILD_ZONES, n: 3, label: 'Explore 3 wild zones in a single run' }]),
  goal('hex_pulse', 'intelligence', 'Exploration & Town',
    'Accumulate 250 indirect damage via ailments, bursts, or companions in a single run',
    [{ ledger: deedKey('indirect_damage'), n: 250, label: 'Accumulate 250 indirect damage in a single run' }]),
  goal('teleport', 'intelligence', 'Exploration & Town',
    'Explore 6 wild zones in a single run',
    [{ ledger: LEDGER_RUN_WILD_ZONES, n: 6, label: 'Explore 6 wild zones in a single run' }]),
  goal('arrowfall', 'dexterity', 'Exploration & Town',
    'Turn in 1 Bounty at Lastlight\'s board or complete 1 Quest in a single run',
    [
      { ledger: 'bounty_done', n: 1, label: 'Turn in 1 bounty in a single run' },
      { quest: true, label: 'Complete 1 quest in a single run' },
    ]),
];
