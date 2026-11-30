// ---------------------------------------------------------------------------
// AFFIX PROCS (PASS II) — Experimental slot triggers & chronomantic reprisals.
//
// Registered through `registerProc` so every proc mints both `proc_<id>` and
// `procPower_<id>` in STAT_DEFS, seats itself in the Character Sheet family
// fold, and honors the visual census (`procCue` emblems for self-state gains
// and real catalog `SKILLS` for cast payloads — never combat text captions).
// ---------------------------------------------------------------------------

import { registerProc, type ProcDef } from './procs';

export const AFFIX_PASS2_PROC_DEFS: readonly ProcDef[] = [
  // EXPERIMENTAL TRANSLOCATION — Exiled-Mage boots signature: movement skills
  // sacrifice a sliver of current life (non-lethally) and transmute it into a
  // surging Ward shell.
  {
    id: 'exp_traversal_ward',
    name: 'Experimental Translocation',
    color: '#9ad8ff',
    trigger: 'cast',
    tags: ['movement'],
    icd: 3,
    description: 'Using a Movement skill sacrifices 10% of your current Life to grant 2.5× the sacrificed Life plus 10 as Ward.',
    procCue: { profile: 'blood', color: '#9ad8ff', subject: 'spectralStep' },
    effect: {
      type: 'ward',
      flat: 10,
      sacrificeCurrentLifeFrac: 0.10,
      sacrificeWardMult: 2.5,
    },
  },

  // EXPERIMENTAL VOLATILE DRAUGHT — Exiled-Mage belt signature: drinking a
  // fount/flask accelerates your active combat rotation clocks.
  {
    id: 'exp_volatile_draught',
    name: 'Experimental Volatile Draught',
    color: '#cfb3eb',
    trigger: 'cast',
    tags: ['flask'],
    icd: 4,
    description: 'Using a Flask reduces your other active skill cooldowns by 2 seconds.',
    procCue: { profile: 'rune', color: '#cfb3eb', subject: 'fangedFlask' },
    effect: {
      type: 'cooldown',
      seconds: 2,
      exceptSelf: true,
    },
  },

  // EXPERIMENTAL AEGIS DISCHARGE — Exiled-Mage helmet signature: casting spells
  // while your Ward holds vents a ring of Spark Bolts (using your own socketed
  // Spark Bolt setup when equipped).
  {
    id: 'exp_aegis_discharge',
    name: 'Experimental Aegis Discharge',
    color: '#7fd4ff',
    trigger: 'cast',
    tags: ['spell'],
    when: 'hasWard',
    icd: 2.5,
    description: 'Casting a Spell while Ward holds discharges 2–3 Spark Bolts in a ring around you at 55% damage.',
    effect: {
      type: 'cast',
      cast: { skillId: 'spark_bolt', count: [2, 3], spread: 'ring', at: 'self', mult: 0.55, own: true },
    },
  },

  // EXPERIMENTAL RIME-RUPTURE — jewelry crit-shatter pay-off against Chilled targets.
  {
    id: 'exp_rime_rupture',
    name: 'Experimental Rime-Rupture',
    color: '#a8e4fa',
    trigger: 'hit',
    crit: true,
    vs: ['chill'],
    oncePerCast: true,
    icd: 2.5,
    description: 'Critical Strikes against Chilled enemies trigger a Frost Nova at the target at 70% damage.',
    effect: {
      type: 'cast',
      cast: { skillId: 'frost_nova', count: [1, 1], at: 'target', mult: 0.7 },
    },
  },

  // TEMPORAL REWIND — Chronomancer chest signature: taking a hit on Low Life
  // rewinds a chunk of lost vitality on an internal clock.
  {
    id: 'chrono_echo_mend',
    name: 'Temporal Rewind',
    color: '#d8b8ff',
    trigger: 'hurt',
    when: 'lowLife',
    icd: 8,
    description: 'Taking a hit while on Low Life rewinds your wounds, healing you for 22% of your maximum Life.',
    procCue: { profile: 'rune', color: '#d8b8ff', subject: 'rewoundDial' },
    effect: {
      type: 'heal',
      pctMax: 0.22,
    },
  },
];

for (const def of AFFIX_PASS2_PROC_DEFS) registerProc(def);
