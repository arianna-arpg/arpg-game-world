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
//      independent, bite-sized early gameplay targets visible in the Codex and
//      Vault. Completing a goal mid-run silently unlocks the Art permanently
//      and drops an unlabelled Rough Memory at the hero's feet ("Show, Don't
//      Tell") that reveals the new Art when recalled.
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
  /** Primary attribute triad for filtering and presentation. */
  triad: FoundationalTriad;
  /** Thematic grouping in the Codex & Vault tracker. */
  category: FoundationalGoalCategory;
  /** Clear, player-facing target sentence shown in the Codex and Vault. */
  summary: string;
  /** Gatework avenues (`any-of`): meeting any one claims the Art permanently. */
  goals: readonly GateRow[];
}

export const FOUNDATIONAL_ARTS_CFG = {
  /** Drop an unlabelled Rough Memory pinned to the newly earned Art on live claim
   *  ("Show, Don't Tell" — no HUD banner; the Rough Memory reveals the new Art on recall). */
  dropUnlabelledMemoryOnClaim: true,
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

/** 24 independent early-game goals (8 STR · 8 DEX · 8 INT). */
export const FOUNDATIONAL_ART_GOALS: readonly FoundationalArtGoalDef[] = [
  // --- Level Milestones (3) ---
  goal('sunder', 'strength', 'Milestones',
    'Reach character level 2',
    [{ level: 2, label: 'Reach character level 2' }]),
  goal('talon_rake', 'dexterity', 'Milestones',
    'Reach character level 4',
    [{ level: 4, label: 'Reach character level 4' }]),
  goal('spark', 'intelligence', 'Milestones',
    'Reach character level 6',
    [{ level: 6, label: 'Reach character level 6' }]),

  // --- Combat & Offense (11) ---
  goal('gore_rend', 'strength', 'Offense',
    'Finish 25 enemies with melee hits',
    [{ ledger: deedKey('melee_finishes'), n: 25, label: 'Finish 25 enemies with melee hits' }]),
  goal('barrage', 'dexterity', 'Offense',
    'Land 40 projectile hits against enemies',
    [{ ledger: deedKey('projectile_hits'), n: 40, label: 'Land 40 projectile hits' }]),
  goal('pyre_nova', 'intelligence', 'Offense',
    'Land 35 hits dealing fire damage',
    [{ ledger: deedKey('fire_hits'), n: 35, label: 'Land 35 fire hits' }]),
  goal('frost_storm', 'intelligence', 'Offense',
    'Land 25 hits dealing cold damage',
    [{ ledger: deedKey('cold_hits'), n: 25, label: 'Land 25 cold hits' }]),
  goal('lightning_blast', 'intelligence', 'Offense',
    'Land 35 hits dealing lightning damage',
    [{ ledger: deedKey('lightning_hits'), n: 35, label: 'Land 35 lightning hits' }]),
  goal('ground_slam', 'strength', 'Offense',
    'Break enemy poise 5 times',
    [{ ledger: deedKey('poise_breaks'), n: 5, label: 'Break enemy poise 5 times' }]),
  goal('panther_pounce', 'dexterity', 'Offense',
    'Land 10 hits while concealed by Cloak or Stealth',
    [{ ledger: deedKey('hidden_hits'), n: 10, label: 'Land 10 hits while concealed' }]),
  goal('frenzy', 'strength', 'Offense',
    'Use 10 warcries in combat',
    [{ ledger: deedKey('battle_cries'), n: 10, label: 'Use 10 warcries in combat' }]),
  goal('snipe', 'dexterity', 'Offense',
    'Land 25 projectile hits from at least 160 units away',
    [{ ledger: deedKey('distant_projectile_hits'), n: 25, label: 'Land 25 distant projectile hits' }]),
  goal('whirlaxe', 'dexterity', 'Offense',
    'Deliver 12 critical killing blows',
    [{ ledger: deedKey('critical_finishes'), n: 12, label: 'Deliver 12 critical killing blows' }]),
  goal('summon_skeleton', 'intelligence', 'Offense',
    'Slay 1 boss of any faction',
    [{ ledger: 'boss_slain', n: 1, label: 'Slay 1 boss of any faction' }]),

  // --- Defense & Recovery (4) ---
  goal('defiant_bulwark', 'strength', 'Defense & Recovery',
    'Block 12 hostile hits with a raised guard or passive block',
    [{ ledger: deedKey('blocks'), n: 12, label: 'Block 12 hostile hits' }]),
  goal('timed_strike', 'dexterity', 'Defense & Recovery',
    'Evade 25 hostile attacks',
    [{ ledger: deedKey('evades'), n: 25, label: 'Evade 25 hostile attacks' }]),
  goal('summon_sporeling', 'intelligence', 'Defense & Recovery',
    'Restore 150 life lost to enemy hits using flasks, orbs, or healing arts',
    [{ ledger: deedKey('mended_wounds'), n: 150, label: 'Restore 150 life lost to enemy hits' }]),
  goal('iron_ward', 'strength', 'Defense & Recovery',
    'Survive 400 total life damage from enemy hits',
    [{ ledger: deedKey('survived_hit_damage'), n: 400, label: 'Survive 400 life damage from enemy hits' }]),

  // --- Exploration, Memories & Town (6) ---
  goal('heave', 'strength', 'Exploration & Town',
    'Complete Mireille\'s flask lesson in Lastlight',
    [{ ledger: 'mireille_flasks_filled', n: 1, label: 'Complete Mireille\'s flask lesson' }]),
  goal('machete_arc', 'dexterity', 'Exploration & Town',
    'Recall 1 Memory from your bag',
    [{ ledger: 'memory_recall_lived', n: 1, label: 'Recall 1 Memory from your bag' }]),
  goal('crushing_leap', 'strength', 'Exploration & Town',
    'Explore 3 wild zones',
    [{ ledger: 'zones_explored', n: 3, label: 'Explore 3 wild zones' }]),
  goal('hex_pulse', 'intelligence', 'Exploration & Town',
    'Find 5 Memory drops in the world',
    [{ ledger: 'gemdrops_total', n: 5, label: 'Find 5 Memory drops in the world' }]),
  goal('teleport', 'intelligence', 'Exploration & Town',
    'Explore 8 wild zones',
    [{ ledger: 'zones_explored', n: 8, label: 'Explore 8 wild zones' }]),
  goal('arrowfall', 'dexterity', 'Exploration & Town',
    'Turn in 1 Bounty at Lastlight\'s board or complete 1 Quest',
    [
      { ledger: 'bounty_done', n: 1, label: 'Turn in 1 bounty' },
      { quest: true, label: 'Complete 1 quest' },
    ]),
];
