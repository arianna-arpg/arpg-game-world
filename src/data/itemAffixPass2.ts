// ---------------------------------------------------------------------------
// ITEM AFFIX EXPANSION (PASS II) — Epoch-inspired & original ARPG mechanics.
//
// Weaves six pillars into the shared `fam()` itemization ladder:
//   I.   Equilibrium Ward, Blood-Ward & Ward-100 Gauges
//   II.  Proportional Bastion Endurance & Armor-Applies-to-DoT
//   III. Stacking Armor Shred, Frailty, Critical Vulnerability & Time Rot
//   IV.  Brewed Readiness (Cooldown Ferment), Triadic Chords & Tidal Mana
//   V.   Experimental Slot-Signature Affixes & the Weaver World Register
//   VI.  Reliquary Pass-II Idols
// ---------------------------------------------------------------------------

import type { AffixDef } from '../engine/items';
import { procPowerStat, procStat } from './procs';
import type { AffixExpansionBundle, FamBuilder } from './itemAffixExpansion';
import './affixProcsPass2';

const CASTER = 'caster';
const MARTIAL = 'martial';
const RANGER = 'ranger';
const SUMMONER = 'summoner';
const DEFENSE = 'defense';
const SUSTAIN = 'sustain';

const RELIC_TAGS = ['relic'];

/** THE WEAVER REGISTER — Loom / Chronomancy / Void-Spindle hybrid words.
 *  Thin natural world weight (12) keeps them rare wild finds while cache or
 *  sealed-drop tables can force them via `withFamily` / `withSealedFamily`. */
export const WEAVER_AFFIX_FAMILIES: readonly string[] = [
  'weaver_thread', 'chrono_lattice', 'void_hourglass',
];

export function buildAffixPass2(fam: FamBuilder): AffixExpansionBundle {
  const prefixes: AffixDef[] = [
    // =========================================================================
    // PILLAR I — EQUILIBRIUM WARD, BLOOD-WARD & WARD GAUGES
    // =========================================================================
    fam({
      id: 'ward_threshold', kind: 'prefix', themes: [CASTER, DEFENSE],
      names: ['Retentive', 'Anchored', 'Equilibrium', 'Held', 'Steady-Warded'],
      stat: 'wardThreshold', top: 65, floor: 0.2, count: 5,
      baseTags: ['helmet', 'chest', 'amulet', 'belt'], weight: 60,
    }),
    fam({
      id: 'missing_life_ward', kind: 'prefix', themes: [CASTER, DEFENSE],
      names: ['Exsanguinate', 'Blood-Warded', 'Pale-Veined'],
      stat: 'missingLifeToWardRate', top: 0.08, floor: 0.3, count: 3,
      baseTags: ['chest', 'boots', 'gloves', 'belt'], weight: 38,
    }),
    fam({
      id: 'hybrid_es_ward_sec', kind: 'prefix', themes: [CASTER, DEFENSE],
      names: ['Lustral', 'Aether-Woven', 'Sanctum-Spun', 'Votive-Spun'],
      lines: [
        { stat: 'energyShield', kind: 'flat', local: true },
        { stat: 'wardPerSec', kind: 'flat' },
      ],
      top: [26, 7], floor: 0.25, count: 4,
      baseTags: ['helmet', 'chest', 'gloves', 'boots'], weight: 42,
    }),
    fam({
      id: 'gauge_ward100_spell', kind: 'prefix', themes: [CASTER],
      names: ['Ward-Forged', 'Aegis-Crowned', 'Prismatic-Warded'],
      lines: [{ stat: 'damage', kind: 'increased', tags: ['spell'], gauge: 'ward100' }],
      top: 0.04, floor: 0.35, count: 3,
      baseTags: ['amulet', 'ring', 'helmet'], weight: 40,
    }),
    fam({
      id: 'magic_ward_equilibrium', kind: 'prefix', magicOnly: true, themes: [CASTER],
      names: ["Runemaster's", 'Hierophant-Warded'],
      lines: [
        { stat: 'wardThreshold', kind: 'flat' },
        { stat: 'wardPerSec', kind: 'flat' },
      ],
      top: [90, 16], floor: 0.45, count: 3,
      baseTags: ['helmet', 'chest', 'amulet'], weight: 34,
    }),

    // =========================================================================
    // PILLAR II — PROPORTIONAL BASTION ENDURANCE & ARMOR-TO-DOT
    // =========================================================================
    fam({
      id: 'bastion_endurance_hybrid', kind: 'prefix', themes: [DEFENSE, SUSTAIN],
      names: ['Heart-Braced', 'Deep-Threshold', 'High-Water'],
      lines: [
        { stat: 'endurance', kind: 'flat', local: true },
        { stat: 'bastionMitigation', kind: 'flat' },
      ],
      top: [32, 0.12], floor: 0.3, count: 3,
      baseTags: ['belt'], weight: 42,
    }),
    fam({
      id: 'hybrid_life_bastion', kind: 'prefix', themes: [DEFENSE],
      names: ['Bulwark-Hearted', 'Citadel-Born', 'Earthfast', 'Rampart-Bred'],
      lines: [
        { stat: 'life', kind: 'flat' },
        { stat: 'bastionMitigation', kind: 'flat' },
      ],
      top: [52, 0.10], floor: 0.25, count: 4,
      baseTags: ['chest', 'belt', 'legs'], weight: 45,
    }),
    fam({
      id: 'hybrid_armor_dot', kind: 'prefix', themes: [DEFENSE],
      names: ['Crucible-Clad', 'Vitrified', 'Kiln-Hardened', 'Slag-Sealed'],
      lines: [
        { stat: 'armor', kind: 'flat', local: true },
        { stat: 'armorAppliesToDot', kind: 'flat' },
      ],
      top: [95, 0.14], floor: 0.25, count: 4,
      baseTags: ['chest', 'helmet', 'gloves', 'legs'], weight: 44,
    }),

    // =========================================================================
    // PILLAR III — SHRED, VULNERABILITY & TIME ROT OFFENSE
    // =========================================================================
    fam({
      id: 'damage_vs_armor_shred', kind: 'prefix', themes: [MARTIAL, RANGER],
      names: ['Armor-Piercing', 'Gap-Seeking', 'Plate-Cracking', 'Seam-Splitting'],
      stat: 'damageVs_armor_shred', modKind: 'increased',
      top: 0.28, floor: 0.25, count: 4,
      baseTags: ['gloves', 'amulet', 'ring'], weight: 44,
    }),
    fam({
      id: 'damage_vs_crit_vuln', kind: 'prefix', themes: [MARTIAL, CASTER],
      names: ['Vital-Seeking', 'Heart-Threading', 'Flaw-Reading'],
      stat: 'damageVs_crit_vulnerability', modKind: 'increased',
      top: 0.28, floor: 0.28, count: 3,
      baseTags: ['amulet', 'ring', 'gloves'], weight: 40,
    }),
    fam({
      id: 'dot_leech_time_rot', kind: 'prefix', themes: [CASTER, SUSTAIN],
      names: ['Hour-Drinking', "Chronophage's", 'Second-Siphoning'],
      stat: 'dotLeech_time_rot', top: 0.05, floor: 0.35, count: 3,
      baseTags: ['amulet', 'ring', 'gloves'], weight: 38,
    }),
    fam({
      id: 'damage_vs_time_rot', kind: 'prefix', themes: [CASTER],
      names: ['Entropic', 'Epoch-Rending', 'Time-Worn', 'Rust-Crowned'],
      stat: 'damageVs_time_rot', modKind: 'increased',
      top: 0.30, floor: 0.25, count: 4,
      baseTags: ['amulet', 'ring', 'helmet'], weight: 44,
    }),
    fam({
      id: 'hybrid_chaos_time_rot', kind: 'prefix', themes: [CASTER],
      names: ['Void-Rotting', 'Chrono-Blighted', 'Decay-Spun', 'Eon-Stained'],
      lines: [
        { stat: 'damage', kind: 'increased', tags: ['chaos'] },
        { stat: 'apply_time_rot', kind: 'flat' },
      ],
      top: [0.20, 0.20], floor: 0.28, count: 4,
      baseTags: ['amulet', 'ring', 'gloves'], weight: 40,
    }),

    // =========================================================================
    // PILLAR IV — BREWED READINESS (FERMENT), TRIADIC CHORDS & TIDAL MANA
    // =========================================================================
    fam({
      id: 'ferment_power', kind: 'prefix', themes: [CASTER, MARTIAL],
      names: ['Vintage', 'Cask-Aged', 'Steeped', 'Patient'],
      stat: 'fermentPower', top: 0.14, floor: 0.3, count: 4,
      baseTags: ['amulet', 'helmet', 'ring', 'belt'], weight: 48,
    }),
    fam({
      id: 'gauge_ferment_crit_gate', kind: 'prefix', themes: [CASTER, MARTIAL],
      names: ['Uncorked', 'Full-Vintage', 'Cellar-Kept'],
      lines: [{ stat: 'critMulti', kind: 'flat', gauge: 'ferment', gaugeAt: 5 }],
      top: 0.45, floor: 0.35, count: 3,
      baseTags: ['amulet', 'gloves'], weight: 36,
    }),
    fam({
      id: 'chord_power', kind: 'prefix', themes: [CASTER, MARTIAL],
      names: ['Triadic', 'Polyphonic', 'Harmonic', 'Chromatic'],
      stat: 'chordPower', top: 0.28, floor: 0.3, count: 4,
      baseTags: ['amulet', 'ring', 'helmet', 'gloves'], weight: 48,
    }),
    fam({
      id: 'gauge_chord_pen_gate', kind: 'prefix', themes: [CASTER],
      names: ['Crescendoing', 'Resonant-Crown', 'Three-Voiced'],
      lines: [
        { stat: 'firePen', kind: 'flat', gauge: 'chord', gaugeAt: 3 },
        { stat: 'coldPen', kind: 'flat', gauge: 'chord', gaugeAt: 3, sharedRoll: true },
        { stat: 'lightningPen', kind: 'flat', gauge: 'chord', gaugeAt: 3, sharedRoll: true },
      ],
      top: [0.10, 0.10, 0.10], floor: 0.35, count: 3,
      baseTags: ['amulet', 'ring', 'helmet'], weight: 38,
    }),
    fam({
      id: 'tidal_pendulum', kind: 'prefix', themes: [CASTER, SUSTAIN],
      names: ['Spring-Tide', 'Neap-Drawn', 'Lunar-Pulled', 'Brackish'],
      stat: 'tidalPendulumPower', top: 0.07, floor: 0.3, count: 4,
      baseTags: ['amulet', 'ring', 'chest', 'helmet'], weight: 46,
    }),
    fam({
      id: 'gauge_tidal_spell_gate', kind: 'prefix', themes: [CASTER],
      names: ['Maelstrom-Borne', 'King-Tide', 'Flood-Crested'],
      lines: [{ stat: 'damage', kind: 'increased', tags: ['spell'], gauge: 'tidalSwings', gaugeAt: 4 }],
      top: 0.36, floor: 0.35, count: 3,
      baseTags: ['amulet', 'helmet'], weight: 36,
    }),
    fam({
      id: 'hybrid_tidal_mana_ward', kind: 'prefix', themes: [CASTER, SUSTAIN],
      names: ['Abyssal-Reservoir', 'Floodgate', 'Well-Tide', 'Cistern-Borne'],
      lines: [
        { stat: 'mana', kind: 'flat' },
        { stat: 'manaSpentToWard', kind: 'flat' },
      ],
      top: [48, 0.22], floor: 0.28, count: 4,
      baseTags: ['chest', 'helmet', 'amulet'], weight: 42,
    }),
    fam({
      id: 'magic_triadic_virtuoso', kind: 'prefix', magicOnly: true, themes: [CASTER],
      names: ["Maestro's", "Kapellmeister's"],
      lines: [
        { stat: 'chordPower', kind: 'flat' },
        { stat: 'fermentPower', kind: 'flat' },
      ],
      top: [0.32, 0.12], floor: 0.45, count: 3,
      baseTags: ['amulet', 'ring'], weight: 30,
    }),

    // =========================================================================
    // PILLAR V — EXPERIMENTAL SLOT SIGNATURES & WEAVER WORLD REGISTER
    // =========================================================================
    fam({
      id: 'exp_boots_translocation', kind: 'prefix', themes: [CASTER, DEFENSE],
      names: ['Experimental Translocating', 'Phase-Warded', 'Exiled-Step'],
      stat: procStat('exp_traversal_ward'), tags: ['movement'],
      top: 1.0, floor: 0.45, count: 3,
      baseTags: ['boots'], weight: 34,
    }),
    fam({
      id: 'exp_belt_draught', kind: 'prefix', themes: [SUSTAIN, CASTER],
      names: ["Experimental Alchemist's", 'Volatile-Brewed', "Distiller's"],
      stat: procStat('exp_volatile_draught'), tags: ['flask'],
      top: 1.0, floor: 0.45, count: 3,
      baseTags: ['belt'], weight: 34,
    }),
    fam({
      id: 'exp_gloves_ward_touch', kind: 'prefix', themes: [DEFENSE, CASTER],
      names: ['Experimental Ward-Weave', 'Insulated', 'Aegis-Stitched', 'Runed-Palm'],
      lines: [
        { stat: 'wardPerSec', kind: 'flat' },
        { stat: 'armorAppliesToDot', kind: 'flat' },
      ],
      top: [10, 0.18], floor: 0.3, count: 4,
      baseTags: ['gloves'], weight: 38,
    }),
    fam({
      id: 'exp_helmet_aegis_arc', kind: 'prefix', themes: [CASTER],
      names: ['Experimental Arc-Crowned', 'Discharge-Spun', 'Storm-Warded'],
      stat: procStat('exp_aegis_discharge'), tags: ['spell'],
      top: 0.85, floor: 0.35, count: 3,
      baseTags: ['helmet'], weight: 34,
    }),
    fam({
      id: 'exp_legs_enduring_stride', kind: 'prefix', themes: [DEFENSE],
      names: ['Experimental Bastion-Weave', 'Threshold-Lined', 'Grit-Stitched'],
      lines: [
        { stat: 'bastionMitigation', kind: 'flat' },
        { stat: 'wardThreshold', kind: 'flat' },
      ],
      top: [0.15, 42], floor: 0.3, count: 3,
      baseTags: ['legs'], weight: 38,
    }),
    fam({
      id: 'exp_amulet_chrono_ferment', kind: 'prefix', themes: [CASTER, MARTIAL],
      names: ["Experimental Chronomancer's", 'Time-Steeped', 'Cask-Bound'],
      lines: [
        { stat: 'fermentPower', kind: 'flat' },
        { stat: 'fermentAoe', kind: 'flat' },
      ],
      top: [0.11, 0.06], floor: 0.35, count: 3,
      baseTags: ['amulet'], weight: 36,
    }),
    // WEAVER WORLD REGISTER (prefix pair — weight 12)
    fam({
      id: 'weaver_thread', kind: 'prefix', themes: [CASTER, DEFENSE],
      names: ['Weaver-Touched', 'Loom-Bound', 'Fate-Threaded', 'Spindle-Marked'],
      lines: [
        { stat: 'wardThreshold', kind: 'flat' },
        { stat: 'chordPower', kind: 'flat' },
      ],
      top: [48, 0.18], floor: 0.3, count: 4,
      baseTags: ['chest', 'helmet', 'amulet'], weight: 12,
    }),
    fam({
      id: 'chrono_lattice', kind: 'prefix', themes: [CASTER],
      names: ['Chrono-Latticed', 'Spindle-Wound', 'Epoch-Spun', 'Dial-Etched'],
      lines: [
        { stat: 'fermentPower', kind: 'flat' },
        { stat: 'tidalPendulumPower', kind: 'flat' },
      ],
      top: [0.10, 0.05], floor: 0.3, count: 4,
      baseTags: ['amulet', 'ring', 'helmet'], weight: 12,
    }),
  ];

  const suffixes: AffixDef[] = [
    // =========================================================================
    // PILLAR I — WARD GENERATION, MANA-TO-WARD & WARD GAUGES
    // =========================================================================
    fam({
      id: 'ward_per_sec', kind: 'suffix', themes: [CASTER, SUSTAIN],
      names: ['of the Wellspring', 'of Seeping Aegis', 'of Quiet Ward', 'of Trickling Ward'],
      stat: 'wardPerSec', top: 12, floor: 0.2, count: 4,
      baseTags: ['helmet', 'chest', 'gloves', 'amulet'], weight: 55,
    }),
    fam({
      id: 'mana_spent_ward', kind: 'suffix', themes: [CASTER],
      names: ['of Runic Aegis', 'of Spent Aether', 'of Spell-Warding', 'of Channelled Ward'],
      stat: 'manaSpentToWard', top: 0.35, floor: 0.28, count: 4,
      baseTags: ['helmet', 'amulet', 'ring'], weight: 50,
    }),
    fam({
      id: 'hybrid_int_ward_threshold', kind: 'suffix', themes: [CASTER],
      names: ['of the Archivist', "of the Savant's Ward", 'of Measured Mind', 'of Kept Notes'],
      lines: [
        { stat: 'intelligence', kind: 'flat' },
        { stat: 'wardThreshold', kind: 'flat' },
      ],
      top: [16, 38], floor: 0.25, count: 4,
      baseTags: ['helmet', 'amulet', 'ring'], weight: 42,
    }),
    fam({
      id: 'gauge_ward100_armor', kind: 'suffix', themes: [DEFENSE, CASTER],
      names: ['of Crystallized Ward', 'of Hardened Aether', 'of Alabaster'],
      lines: [{ stat: 'armor', kind: 'flat', gauge: 'ward100' }],
      top: 24, floor: 0.3, count: 3,
      baseTags: ['chest', 'helmet', 'belt'], weight: 40,
    }),
    fam({
      id: 'gauge_ward100_cast_gate', kind: 'suffix', themes: [CASTER],
      names: ['of Overflowing Aegis', 'of High Ward', 'of Cresting Barrier'],
      lines: [{ stat: 'castSpeed', kind: 'increased', gauge: 'ward100', gaugeAt: 3 }],
      top: 0.16, floor: 0.35, count: 3,
      baseTags: ['gloves', 'amulet', 'ring'], weight: 36,
    }),

    // =========================================================================
    // PILLAR II — PROPORTIONAL BASTION & ARMOR-TO-DOT SUFFIXES
    // =========================================================================
    fam({
      id: 'bastion_mitigation', kind: 'suffix', themes: [DEFENSE],
      names: ['of the Bastion', 'of Stoic Threshold', 'of Last Ground', 'of Grit'],
      stat: 'bastionMitigation', top: 0.20, floor: 0.3, count: 4,
      baseTags: ['belt', 'chest', 'boots', 'legs'], weight: 60,
    }),
    fam({
      id: 'armor_to_dot', kind: 'suffix', themes: [DEFENSE],
      names: ['of Tempered Scales', 'of Slag-Plating', 'of Acid-Proofing', 'of Annealing'],
      stat: 'armorAppliesToDot', top: 0.24, floor: 0.3, count: 4,
      baseTags: ['chest', 'gloves', 'helmet', 'legs'], weight: 55,
    }),
    fam({
      id: 'bastion_lowlife_regen', kind: 'suffix', themes: [DEFENSE, SUSTAIN],
      names: ['of the Second Heart', 'of Refusal', 'of Stubborn Blood', 'of Survival'],
      stat: 'lifeRegen', when: 'lowLife',
      top: 18, floor: 0.25, count: 4,
      baseTags: ['belt', 'chest', 'legs'], weight: 42,
    }),
    fam({
      id: 'magic_bastion_wall', kind: 'suffix', magicOnly: true, themes: [DEFENSE],
      names: ['of the Unyielding Threshold', 'of the Iron Bastion'],
      lines: [
        { stat: 'bastionMitigation', kind: 'flat' },
        { stat: 'armorAppliesToDot', kind: 'flat' },
      ],
      top: [0.24, 0.24], floor: 0.45, count: 3,
      baseTags: ['belt', 'chest'], weight: 32,
    }),
    fam({
      id: 'when_ward_armor_dot', kind: 'suffix', themes: [DEFENSE, CASTER],
      names: ['of Ward-Tempered Hide', 'of Sealed Scales', 'of Glazed Mail'],
      stat: 'armorAppliesToDot', when: 'hasWard',
      top: 0.30, floor: 0.35, count: 3,
      baseTags: ['gloves', 'boots', 'belt'], weight: 38,
    }),

    // =========================================================================
    // PILLAR III — STACKING SHRED, FRAILTY, CRIT VULNERABILITY & TIME ROT
    // =========================================================================
    fam({
      id: 'apply_armor_shred', kind: 'suffix', themes: [MARTIAL, RANGER],
      names: ['of Sundering', 'of Splintered Plate', 'of Breaching', 'of Dents'],
      stat: 'apply_armor_shred', top: 0.42, floor: 0.25, count: 4,
      baseTags: ['gloves', 'ring', 'amulet', 'belt'], weight: 58,
    }),
    fam({
      id: 'minion_armor_shred', kind: 'suffix', themes: [SUMMONER],
      names: ['of Gnawing Jaws', 'of Pack-Sundering', 'of Rending Claws', 'of Bone-Chewing'],
      stat: 'minionApply_armor_shred', top: 0.36, floor: 0.25, count: 4,
      baseTags: ['helmet', 'gloves', 'amulet', 'ring'], weight: 44,
    }),
    fam({
      id: 'apply_frailty', kind: 'suffix', themes: [MARTIAL, CASTER, DEFENSE],
      names: ['of Enfeeblement', 'of Frailty', 'of Sapped Sinew', 'of Tremors'],
      stat: 'apply_frailty', top: 0.32, floor: 0.25, count: 4,
      baseTags: ['gloves', 'chest', 'amulet', 'ring'], weight: 54,
    }),
    fam({
      id: 'minion_frailty', kind: 'suffix', themes: [SUMMONER, DEFENSE],
      names: ['of Withered Prey', 'of Cowing Howls', 'of Bowed Backs'],
      stat: 'minionApply_frailty', top: 0.28, floor: 0.28, count: 3,
      baseTags: ['helmet', 'amulet', 'belt'], weight: 40,
    }),
    fam({
      id: 'vs_frailty_crit', kind: 'suffix', themes: [MARTIAL, CASTER],
      names: ['of Merciless Culling', 'of Exploited Weakness', 'of Pressing'],
      stat: 'critMulti', tags: ['vs:frailty'],
      top: 0.48, floor: 0.3, count: 3,
      baseTags: ['gloves', 'ring', 'amulet'], weight: 42,
    }),
    fam({
      id: 'apply_crit_vuln', kind: 'suffix', themes: [MARTIAL, CASTER, RANGER],
      names: ['of Exposed Seams', 'of Critical Opening', 'of Marked Vitals', 'of Uncovering'],
      stat: 'apply_crit_vulnerability', top: 0.35, floor: 0.25, count: 4,
      baseTags: ['gloves', 'amulet', 'ring'], weight: 52,
    }),
    fam({
      id: 'apply_time_rot', kind: 'suffix', themes: [CASTER, MARTIAL],
      names: ['of Time Rot', 'of Entropy', 'of Corroded Hours', 'of Rusting Seconds'],
      stat: 'apply_time_rot', top: 0.34, floor: 0.25, count: 4,
      baseTags: ['gloves', 'amulet', 'ring', 'helmet'], weight: 52,
    }),
    fam({
      id: 'minion_time_rot', kind: 'suffix', themes: [SUMMONER, CASTER],
      names: ['of Entropic Hounds', 'of Decaying Touch', 'of Aged Claws'],
      stat: 'minionApply_time_rot', top: 0.30, floor: 0.28, count: 3,
      baseTags: ['helmet', 'amulet', 'ring'], weight: 38,
    }),

    // =========================================================================
    // PILLAR IV — FERMENT, TRIADIC CHORDS & TIDAL MANA SUFFIXES
    // =========================================================================
    fam({
      id: 'ferment_aoe', kind: 'suffix', themes: [CASTER, MARTIAL],
      names: ['of Swelling Volume', 'of Gathered Thunder', 'of Patience', 'of Uncorking'],
      stat: 'fermentAoe', top: 0.08, floor: 0.3, count: 4,
      baseTags: ['amulet', 'gloves', 'belt', 'helmet'], weight: 44,
    }),
    fam({
      id: 'hybrid_ferment_cdr', kind: 'suffix', themes: [CASTER, MARTIAL],
      names: ['of the Cellarer', 'of Measured Cadence', 'of Kept Vintage'],
      lines: [
        { stat: 'fermentPower', kind: 'flat' },
        { stat: 'cooldownRecovery', kind: 'increased' },
      ],
      top: [0.09, 0.12], floor: 0.3, count: 3,
      baseTags: ['amulet', 'belt', 'helmet'], weight: 38,
    }),
    fam({
      id: 'gauge_ferment_crit', kind: 'suffix', themes: [CASTER, MARTIAL],
      names: ['of Decanted Precision', 'of Aged Focus', 'of Still Hands'],
      lines: [{ stat: 'critChance', kind: 'flat', gauge: 'ferment' }],
      top: 0.015, floor: 0.35, count: 3,
      baseTags: ['amulet', 'ring', 'gloves'], weight: 40,
    }),
    fam({
      id: 'gauge_chord_crit_multi', kind: 'suffix', themes: [CASTER, MARTIAL],
      names: ['of the Third Note', 'of Counterpoint', 'of Cadence', 'of Harmony'],
      lines: [{ stat: 'critMulti', kind: 'flat', gauge: 'chord' }],
      top: 0.14, floor: 0.3, count: 4,
      baseTags: ['amulet', 'ring', 'gloves'], weight: 44,
    }),
    fam({
      id: 'gauge_chord_cast_speed', kind: 'suffix', themes: [CASTER, MARTIAL],
      names: ['of Arpeggios', 'of Alternating Hands', 'of Polyrhythm'],
      lines: [
        { stat: 'castSpeed', kind: 'increased', gauge: 'chord' },
        { stat: 'attackSpeed', kind: 'increased', gauge: 'chord', sharedRoll: true },
      ],
      top: [0.04, 0.04], floor: 0.35, count: 3,
      baseTags: ['gloves', 'ring'], weight: 40,
    }),
    fam({
      id: 'gauge_tidal_cast', kind: 'suffix', themes: [CASTER],
      names: ["of the Undertow's Rhythm", 'of Surging Current', 'of Ebb and Flow'],
      lines: [{ stat: 'castSpeed', kind: 'increased', gauge: 'tidalSwings' }],
      top: 0.035, floor: 0.35, count: 3,
      baseTags: ['gloves', 'ring', 'amulet'], weight: 42,
    }),
    fam({
      id: 'gauge_tidal_regen', kind: 'suffix', themes: [CASTER, SUSTAIN],
      names: ['of Returning Surf', 'of Flood-Tide', 'of Syzygy', 'of Swell'],
      lines: [{ stat: 'manaRegen', kind: 'increased', gauge: 'tidalSwings' }],
      top: 0.10, floor: 0.3, count: 4,
      baseTags: ['amulet', 'ring', 'belt'], weight: 44,
    }),

    // =========================================================================
    // PILLAR V — EXPERIMENTAL SLOT SUFFIXES & WEAVER REGISTER SUFFIX
    // =========================================================================
    fam({
      id: 'exp_boots_translocation_power', kind: 'suffix', themes: [CASTER, DEFENSE],
      names: ['of Experimental Velocity', 'of Warped Stride', 'of Phase-Momentum'],
      lines: [
        { stat: procPowerStat('exp_traversal_ward'), kind: 'increased' },
        { stat: 'moveSpeed', kind: 'increased' },
      ],
      top: [0.45, 0.10], floor: 0.35, count: 3,
      baseTags: ['boots'], weight: 30,
    }),
    fam({
      id: 'exp_ring_rime_rupture', kind: 'suffix', themes: [CASTER, MARTIAL],
      names: ['of Experimental Rime-Rupture', 'of Shattering Hoarfrost', 'of Ice-Cracking'],
      stat: procStat('exp_rime_rupture'),
      top: 0.75, floor: 0.35, count: 3,
      baseTags: ['ring', 'amulet'], weight: 34,
    }),
    fam({
      id: 'exp_chest_temporal_rewind', kind: 'suffix', themes: [DEFENSE, SUSTAIN],
      names: ['of Temporal Rewind', 'of Rewound Flesh', 'of Second Hour'],
      stat: procStat('chrono_echo_mend'),
      top: 1.0, floor: 0.45, count: 3,
      baseTags: ['chest'], weight: 32,
    }),
    // WEAVER WORLD REGISTER (suffix — weight 12)
    fam({
      id: 'void_hourglass', kind: 'suffix', themes: [CASTER, DEFENSE],
      names: ['of the Void Hourglass', 'of Falling Sand', "of the Loom's End", 'of Unspun Time'],
      lines: [
        { stat: 'apply_time_rot', kind: 'flat' },
        { stat: 'bastionMitigation', kind: 'flat' },
      ],
      top: [0.24, 0.12], floor: 0.3, count: 4,
      baseTags: ['belt', 'gloves', 'ring', 'amulet'], weight: 12,
    }),
  ];

  // ===========================================================================
  // PILLAR VI — RELIQUARY PASS-II IDOLS
  // ===========================================================================
  const relicPrefixes: AffixDef[] = [
    fam({
      id: 'relic_ward_threshold', kind: 'prefix', themes: [CASTER, DEFENSE],
      names: ['Anchored', 'Retentive'],
      stat: 'wardThreshold', top: 28, baseTags: RELIC_TAGS, weight: 45,
    }),
    fam({
      id: 'relic_bastion', kind: 'prefix', themes: [DEFENSE],
      names: ['Bastioned', 'Threshold-Kept'],
      stat: 'bastionMitigation', top: 0.08, baseTags: RELIC_TAGS, weight: 42,
    }),
    fam({
      id: 'relic_ferment', kind: 'prefix', themes: [CASTER, MARTIAL],
      names: ['Steeped', 'Vintage'],
      stat: 'fermentPower', top: 0.07, baseTags: RELIC_TAGS, weight: 38,
    }),
    fam({
      id: 'relic_chord', kind: 'prefix', themes: [CASTER, MARTIAL],
      names: ['Triadic', 'Harmonic'],
      stat: 'chordPower', top: 0.14, baseTags: RELIC_TAGS, weight: 35,
    }),
  ];

  const relicSuffixes: AffixDef[] = [
    fam({
      id: 'relic_ward_sec', kind: 'suffix', themes: [CASTER, SUSTAIN],
      names: ['of Seeping Ward', 'of Quiet Aegis'],
      stat: 'wardPerSec', top: 5, baseTags: RELIC_TAGS, weight: 45,
    }),
    fam({
      id: 'relic_armor_shred', kind: 'suffix', themes: [MARTIAL, RANGER],
      names: ['of Sundering', 'of Dents'],
      stat: 'apply_armor_shred', top: 0.18, baseTags: RELIC_TAGS, weight: 42,
    }),
    fam({
      id: 'relic_frailty', kind: 'suffix', themes: [DEFENSE, MARTIAL],
      names: ['of Frailty', 'of Enfeeblement'],
      stat: 'apply_frailty', top: 0.15, baseTags: RELIC_TAGS, weight: 38,
    }),
    fam({
      id: 'relic_armor_dot', kind: 'suffix', themes: [DEFENSE],
      names: ['of Tempered Scales', 'of Annealing'],
      stat: 'armorAppliesToDot', top: 0.10, baseTags: RELIC_TAGS, weight: 36,
    }),
  ];

  return { prefixes, suffixes, relicPrefixes, relicSuffixes };
}
