// ---------------------------------------------------------------------------
// FACTION TACTICAL DOCTRINES — `src/data/factionDoctrines.ts`
//
// Composable data presets & `DRAWN == TESTED` tell specifications that give
// Hollow Wake's major enemy families genuinely distinct tactical intelligence
// and counterplay without stat inflation or frustrating backpedal loops:
//
//   1. Undead: Mindless Shamblers (dim gaze, wide rear hearing, heedless
//      wall-smearing feet, binder-severed daze) vs Skeletal Soldiery (line
//      formation, interposing shieldwalls) vs Binders (`onLeaderDeath: 'daze'`).
//   2. Goblins: Opportunistic Mob Horde (surge forward when outnumbering,
//      cowardly when thin, borrowed courage near leaders, chained gnasher
//      beast-prodders, greedy essence snatchers).
//   3. Gnolls: 3-Rung Savage Hierarchy (`Matron/Howler` Alphas -> `Butcher /
//      Impaler / Ravener` Enforcers with 1-capped Alpha Succession -> `Prowler /
//      Skinner / Trapper / Bonepicker` Hunters sharing pack `bloodlust` when
//      prey bleeds or falters).
//   4. Bandits: Cunning Highwaymen (lurk ambushers, interposing Bulwark Thanes,
//      crossfire gunners, lowest-life target focus, and bulging golden loot
//      pouches that burst with 100% snatched spoils + bonus purse on death —
//      never triggering passive runaway kiting).
// ---------------------------------------------------------------------------

import type { BrainRule, DriveSpec, SquadSpec } from '../engine/brain';
import type { BuffEffect } from '../engine/skills';
import { mod } from '../engine/stats';
import { registerExtraDefTells, type TellSpec } from '../engine/tells';
import type { MonsterDef } from './monsters';

/** Buff granted to the 1 surviving Gnoll/pack Enforcer that claims Alpha Succession
 *  when the original squad leader falls (`onLeaderDeath: 'succeed'`). */
export const ALPHA_SUCCESSION_BUFF: BuffEffect = {
  type: 'buff',
  id: 'alpha_succession',
  duration: 10,
  mods: [
    mod('damage', 'more', 0.22),
    mod('attackSpeed', 'increased', 0.2),
    mod('moveSpeed', 'increased', 0.18),
  ],
};

/** Visual tell worn by a promoted Alpha Successor (`DRAWN == TESTED`, zero captions). */
export const ALPHA_SUCCESSION_TELLS: TellSpec[] = [
  { source: 'buff:alpha_succession', steps: 1, portrait: 0, channel: { kind: 'scale', amp: 0.11 } },
  { source: 'buff:alpha_succession', steps: 1, portrait: 0, channel: { kind: 'glow', color: '#f0a848', max: 0.45 } },
  { source: 'buff:alpha_succession', steps: 1, portrait: 0, channel: { kind: 'tint', color: '#d87838', max: 0.24 } },
];

/** Visual tell worn by any `looter` carrying snatched spoils in `actor.lootSack` (`DRAWN == TESTED`). */
export const LOOT_POUCH_TELLS: TellSpec[] = [
  { source: 'loot', portrait: 0, channel: { kind: 'scale', amp: 0.08 } },
  { source: 'loot', portrait: 0, channel: { kind: 'glow', color: '#f0c850', max: 0.36 } },
  { source: 'loot', portrait: 0, channel: { kind: 'tint', color: '#e8c458', max: 0.22 } },
];

/** Shared Gnoll pack-bloodlust dorsal crest (`source: 'packDrive:bloodlust'`). */
export const BLOODLUST_CREST_TELLS: TellSpec[] = [
  {
    source: 'packDrive:bloodlust',
    band: [0.25, 0.9],
    curve: 'smooth',
    portrait: 0,
    channel: {
      kind: 'part',
      part: { kind: 'crest', x: -0.05, y: -0.02, scale: 0.82, color: '#b83232' },
      count: [2, 6],
      scale: [0.4, 1],
      alpha: [0.2, 0.92],
    },
  },
];

/** Gnasher Prodder -> Cave Gnasher goad-chain bond (`DRAWN == TESTED` via chain link + `WARDED_LIFT`). */
export const PRODDER_BOND: NonNullable<MonsterDef['bond']> = {
  kin: 'gnasher_prodder',
  mods: [mod('attackSpeed', 'increased', 0.18), mod('moveSpeed', 'increased', 0.12)],
  radius: 380,
  link: { color: '#9ab848', style: 'chain', width: 2 },
};

/** Shared Gnoll bloodlust drive: dealing wounds excites the whole pack in earshot. */
export const GNOLL_BLOODLUST_DRIVE: DriveSpec = {
  rise: -0.04,
  onDealt: 0.15,
  share: 0.55,
  whileOwned: false,
};

/** Gnoll blood-scent surge: when the quarry bleeds/falters or pack bloodlust peaks,
 *  hunters surge in with faster stride and aggressive cadence. */
export const GNOLL_BLOOD_FRENZY_RULES: BrainRule[] = [
  {
    when: { targetBleedingOrLow: 0.5 },
    use: {
      move: { pace: 1.18 },
      skillUse: { cadence: [0.08, 0.2] },
    },
  },
  {
    when: { ext: { packDrive: { id: 'bloodlust', above: 0.5 } } },
    use: {
      move: { pace: 1.15 },
      morale: null,
    },
  },
];

/** Goblin mob-frenzy surge: cowardly alone, ravenous when outnumbering prey by 3+. */
export const GOBLIN_MOB_SURGE_RULE: BrainRule = {
  when: { outnumbering: { margin: 3, radius: 280 } },
  use: {
    move: { style: 'direct', closeFrac: 0.85, pace: 1.15 },
    skillUse: { cadence: [0.1, 0.24] },
    morale: null,
  },
};

/** Bound Undead thrall squad response: severs lock into a brief vacant daze when the binder dies. */
export const UNDEAD_THRALL_SQUAD: SquadSpec = {
  onLeaderDeath: 'daze',
};

/** Disciplined Skeletal Soldiery line formation + binder-severed daze. */
export const UNDEAD_SOLDIERY_SQUAD: SquadSpec = {
  formation: 'line',
  spacing: 40,
  focusLeader: true,
  onLeaderDeath: 'daze',
  idle: { style: 'mixed' },
};

/** Disciplined Crusade phalanx formation. */
export const CRUSADE_PHALANX_SQUAD: SquadSpec = {
  formation: 'line',
  spacing: 38,
  focusLeader: true,
  idle: { style: 'drill' },
};

// Register derived tell rows so `tellSpecsOf(def, variant)` stays reference-equal everywhere.
registerExtraDefTells(def => (def as Partial<MonsterDef>).looter ? LOOT_POUCH_TELLS : undefined);
registerExtraDefTells(def =>
  (def as Partial<MonsterDef>).brain?.squad?.onLeaderDeath === 'succeed'
    ? ALPHA_SUCCESSION_TELLS
    : undefined);
