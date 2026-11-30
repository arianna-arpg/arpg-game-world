// ---------------------------------------------------------------------------
// AFFIX PROCS — reactive gear triggers for the expanded itemization gamut.
//
// Registered through `registerProc` so every proc automatically mints both
// `proc_<id>` (roll chance) and `procPower_<id>` (payload scale) in STAT_DEFS,
// seats itself in the Character Sheet family fold, and honors the visual
// census (authored `procCue` emblems for HUD state changes, `buffLook` silhouettes
// for temporary buffs, and real catalog `SKILLS` for cast payloads — never
// combat text captions).
// ---------------------------------------------------------------------------

import { mod } from '../engine/stats';
import { registerProc, type ProcDef } from './procs';

export const AFFIX_PROC_DEFS: readonly ProcDef[] = [
  // WARDSHATTER — the first gear-rollable 'wardBreak' trigger: turning the
  // fragile ablative Ward buffer into an intentional retaliatory frost shell.
  {
    id: 'ward_glassburst',
    name: 'Glassburst',
    color: '#a8e4ff',
    trigger: 'wardBreak',
    icd: 4,
    description: 'When your Ward shatters, unleash a Frost Nova around you at 65% damage, chilling nearby enemies.',
    effect: {
      type: 'cast',
      cast: { skillId: 'frost_nova', count: [1, 1], at: 'self', mult: 0.65 },
    },
  },

  // AEGIS PURIFICATION — reactive ailment purge on passive block, rewarding
  // shield and block-stance investment against bleed/burn/poison pressure.
  {
    id: 'aegis_purification',
    name: 'Aegis Purification',
    color: '#9ae4b2',
    trigger: 'block',
    icd: 5,
    description: 'Blocking a hit purges all damaging ailments from you.',
    procCue: { profile: 'mend', color: '#9ae4b2', subject: 'ringingBuckler' },
    effect: {
      type: 'cleanse',
      afflictions: true,
    },
  },

  // WISP HARVEST — bridges the ground resource-orb pickup economy ('orbPickup')
  // into ablative Ward sustain.
  {
    id: 'wisp_harvest',
    name: 'Wisp Harvest',
    color: '#9ad8ff',
    trigger: 'orbPickup',
    icd: 1.5,
    description: 'Picking up a resource orb grants Ward equal to 6 plus 4% of your maximum life.',
    procCue: { profile: 'cold', color: '#9ad8ff', subject: 'shoreWard' },
    effect: {
      type: 'ward',
      flat: 6,
      pctMaxLife: 0.04,
    },
  },

  // SPELLWEAVER'S SURGE — first gear-rollable 'esRechargeStart' window: kite
  // out of danger until ES recharge kicks in, then counter-cast into the surge.
  {
    id: 'spellweaver_surge',
    name: "Spellweaver's Surge",
    color: '#cfb3eb',
    trigger: 'esRechargeStart',
    icd: 4,
    description: 'When Energy Shield recharge begins, gain 18% increased Cast Speed and 35% increased Mana Regeneration for 3.5 seconds.',
    effect: {
      type: 'buff',
      buff: {
        type: 'buff',
        id: 'spellweaver_surge',
        duration: 3.5,
        buffLook: { subject: 'scoreScroll', pose: 'hand' },
        mods: [
          mod('castSpeed', 'increased', 0.18),
          mod('manaRegen', 'increased', 0.35),
        ],
      },
    },
  },

  // IRON REBOUND — answers the vulnerable poise-break window ('poiseRearmed')
  // by banking fresh Endurance the instant your stance locks back in.
  {
    id: 'iron_rebound',
    name: 'Iron Rebound',
    color: '#e0c078',
    trigger: 'poiseRearmed',
    icd: 5,
    description: 'When your broken Poise recovers and re-arms, Fortify for 8 plus 8% of your maximum life as Endurance.',
    procCue: { profile: 'physical', color: '#e0c078', subject: 'marrowPlate' },
    effect: {
      type: 'fortify',
      flat: 8,
      pctMaxLife: 0.08,
    },
  },

  // BARROW KNELL — the Undead Monster Infrequent ('mi_undead') signature suffix
  // proc: rides both your own slaying blows and your minions' kills (`minionCarry`).
  {
    id: 'mi_undead_knell',
    name: 'Barrow Knell',
    color: '#b090b0',
    trigger: 'kill',
    minionCarry: true,
    oncePerCast: true,
    icd: 3,
    description: 'Kills by you or your minions unleash a Death Knell nova at the fallen enemy at 75% damage, weakening foes hit.',
    effect: {
      type: 'cast',
      cast: { skillId: 'death_knell', count: [1, 1], at: 'target', mult: 0.75 },
    },
  },
];

for (const def of AFFIX_PROC_DEFS) registerProc(def);
