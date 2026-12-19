// ---------------------------------------------------------------------------
// COMBO GRAMMAR REGISTRY — cast-cadence patterns as data.
//
// A ComboRuleDef (engine/sequence.ts — THE one sequence matcher) reads the
// caster's own recent-cast ring: patterns over the TAGS of the last few
// real casts — order, variety, repetition, timing. A build OPTS IN by
// granting the rule's `combo_<id>` stat (base 0) from any ordinary
// modifier source — passive node, vocation node, a skill's equipMods, an
// affix — exactly as procs are granted by proc_<id>; a MonsterDef opts a
// monster in with the same one modifier, so enemies drum the very grammars
// players learn (the cadenced kin reuse these rules verbatim — watching
// one fight IS the tutorial).
//
// Payoffs are OWNER-scoped ProcEffects executed through THE proc pipeline
// (World.executeProc): comboCues replace the name caption with completion gestures;
// buffs/restores/charges ride their canonical gates, and proc
// RIDERS can even be authored onto a grammar (host 'combo:<id>') — no
// second payoff executor exists. Completing a pattern consumes its casts
// (per-rule bookkeeping; the ring never mutates) and paces on its icd;
// timing windows scale live with the owner's comboWindow stat.
//
// The starter conditions comboVaried / comboRepeated (ConditionIds — "30%
// more damage while your last three casts were all different skills") need
// no rule at all: any `when:`-conditional modifier wakes the ring by
// itself. Support gems ride those; grammars below are the payoff tier.
//
// To add a grammar: one entry here. No engine changes.
// ---------------------------------------------------------------------------

import { comboReadout, comboStat, type ComboRuleDef } from '../engine/sequence';
import { mod, STAT_DEFS } from '../engine/stats';
import { registerTellSource } from '../engine/tells';

export const COMBO_RULES: Record<string, ComboRuleDef> = {

  // BLADE-AND-VEIN — the Spellblade's weave: steel then sigil, sigil then
  // steel. Alternating the attack and spell lanes (either order — variety
  // over the lane key) surges the OTHER hand: attack and cast speed that
  // stacks while the weave holds. The flagship vocation grammar (the
  // Spellblade vocation grants it; see data/vocations.ts).
  spellblade_weave: {
    id: 'spellblade_weave', name: 'Blade-and-Vein', color: '#b8a8e8',
    blurb: 'Alternating between attacks and spells grants 10% increased attack and cast speed for 3 seconds, stacking up to 3 times.',
    detail: 'Trigger: Use an Attack and a Spell in succession (either order) within 4s (0.25s cooldown). Effect: Gain 10% increased Attack Speed and 10% increased Cast Speed for 3s, up to 3 stacks.',
    vary: { n: 2, by: 'lane' },
    gate: { anyTags: ['attack', 'spell'] },
    within: 4,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'bladevein_surge', duration: 3, maxStacks: 3,
        mods: [mod('attackSpeed', 'increased', 0.1), mod('castSpeed', 'increased', 0.1)],
      },
    },
  },

  // THE PRISMATIC ROUND — three different elements in a row. The round
  // closed, every school burns brighter for a beat: the elementalist's
  // reason to cycle instead of spamming the one best button.
  elemental_round: {
    id: 'elemental_round', name: 'Prismatic Round', color: '#9ad8f8',
    blurb: 'Using arts of three different elements in a row grants 20% increased elemental and chaos damage for 5 seconds.',
    detail: 'Trigger: Use three arts of different elements (Fire, Cold, Lightning, or Chaos) within 8s (0.25s cooldown). Effect: Gain 20% increased Fire, Cold, Lightning, and Chaos damage for 5s.',
    vary: { n: 3, by: 'element' },
    gate: { anyTags: ['fire', 'cold', 'lightning', 'chaos'] },
    within: 8,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'prismatic_round', duration: 5,
        mods: [
          mod('damage', 'increased', 0.2, ['fire']),
          mod('damage', 'increased', 0.2, ['cold']),
          mod('damage', 'increased', 0.2, ['lightning']),
          mod('damage', 'increased', 0.2, ['chaos']),
        ],
      },
    },
  },

  // TAKEDOWN — the grab fabric's measure (engine/grab.ts): a 'grab' cast
  // then a 'throw' cast back-to-back — Seize into Heave, the clinch into
  // the toss. The Smash-grammar promise kept: the throw-grapple is a
  // SEQUENCE the combo matcher reads off the same tags the supports scope
  // by. Granted by the Seizing Style notable; the yoke-mauler drums it
  // monster-side (the payoff text over a duel names the earnable rule).
  grapplers_rhythm: {
    id: 'grapplers_rhythm', name: 'Takedown', color: '#d8a06a',
    blurb: 'Following a grab art with a throw art grants 15% increased melee damage and +20% grip strength for 4 seconds, stacking up to 2 times.',
    detail: 'Trigger: Use a Throw art within 6s of a Grab art (0.25s cooldown). Effect: Gain 15% increased Melee Damage and +20% Grip Strength for 4s, up to 2 stacks.',
    seq: [{ anyTags: ['grab'] }, { anyTags: ['throw'] }],
    within: 6,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'takedown_surge', duration: 4, maxStacks: 2,
        mods: [mod('damage', 'increased', 0.15, ['melee']), mod('gripPower', 'flat', 0.2)],
      },
    },
  },

  // THE RESPONSORY — the Cathedral's liturgy (versicle, then antiphon —
  // call and RESPONSE): two DIFFERENT song-casts back-to-back close the
  // measure, and the church answers — a radiant burst at the singer that
  // scours the court AND mends the congregation in one circle (the
  // delayedBurst proc shape doing exactly what it was documented for).
  // Granted by Antiphon's own equipMods (a skill that teaches its measure);
  // any future song-tagged cast joins the liturgy with no edits here.
  liturgy: {
    id: 'liturgy', name: 'The Responsory', color: '#ffe9b8',
    blurb: 'Singing two different songs in a row releases a radiant burst around you that burns nearby enemies and heals allies.',
    detail: 'Trigger: Use two different Song arts within 5s (0.25s cooldown). Effect: After 0.4s, release a burst in a 140 radius around you that deals 11 (+1.6 per level) Fire damage to enemies and heals allies for 9 (+1.2 per level) Life.',
    vary: { n: 2, by: 'skill' },
    gate: { anyTags: ['song'] },
    within: 5,
    effect: {
      type: 'delayedBurst', delay: 0.4, radius: 140, at: 'self',
      damage: { type: 'fire', base: 11, perLevel: 1.6 },
      healAllies: { base: 9, perLevel: 1.2 },
    },
  },

  // TWIN MEASURES — the duellist's inverse of Drumbeat: two DIFFERENT attack
  // skills back-to-back close the measure. Variety over the skill key, gated
  // to the attack lane, so a one-button build never accidentally wears it.
  // Granted by the Red Cadence wing's Twin Measures notable.
  twin_measures: {
    id: 'twin_measures', name: 'Twin Measures', color: '#e8906a',
    blurb: 'Using two different attack arts in a row grants 8% increased attack damage and 10% increased poise damage for 3 seconds, stacking up to 3 times.',
    detail: 'Trigger: Use two different Attack arts within 4s (0.25s cooldown). Effect: Gain 8% increased Attack Damage and 10% increased Poise Damage for 3s, up to 3 stacks.',
    vary: { n: 2, by: 'skill' },
    gate: { anyTags: ['attack'] },
    within: 4,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'twin_measures', duration: 3, maxStacks: 3,
        mods: [mod('damage', 'increased', 0.08, ['attack']), mod('poiseDamage', 'increased', 0.1)],
      },
    },
  },

  // DRUMBEAT — the same blow, three times running, lands heavier: damage
  // and poise damage that stack as the drum keeps time. The repetition
  // grammar (fresh trios re-form by design — the consume rule makes every
  // third beat the payoff, not every beat after the second).
  drumbeat: {
    id: 'drumbeat', name: 'Drumbeat', color: '#d8a05a',
    blurb: 'Using the same attack or spell three times in a row grants 10% increased damage and 15% increased poise damage for 4 seconds, stacking up to 3 times.',
    detail: 'Trigger: Use the same Attack or Spell art 3 times within 6s (0.5s cooldown). Effect: Gain 10% increased Damage and 15% increased Poise Damage for 4s, up to 3 stacks.',
    repeat: { n: 3 },
    gate: { anyTags: ['attack', 'spell'] },
    within: 6, icd: 0.5,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'drumbeat', duration: 4, maxStacks: 3,
        mods: [mod('damage', 'increased', 0.1), mod('poiseDamage', 'increased', 0.15)],
      },
    },
  },

  // THE GLIMMER CHORUS — the firefly's measure (the grove country): the
  // same sign flashed three times running, and the wood answers in kind.
  // The lampwrights drum it monster-side (mods-granted — the cadenced-kin
  // law: watching one fight IS the tutorial), and any build that earns the
  // stat joins the chorus — storm-callers keeping firefly time.
  glimmer_chorus: {
    id: 'glimmer_chorus', name: 'Glimmer Chorus', color: '#d8f078',
    blurb: 'Casting the same spell three times in a row grants 35% increased lightning damage and 12% increased cast speed for 5 seconds, stacking up to 2 times.',
    detail: 'Trigger: Cast the same Spell art 3 times within 6s (0.5s cooldown). Effect: Gain 35% increased Lightning Damage and 12% increased Cast Speed for 5s, up to 2 stacks.',
    repeat: { n: 3 },
    gate: { anyTags: ['spell'] },
    within: 6, icd: 0.5,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'lantern_chorus', duration: 5, maxStacks: 2,
        mods: [mod('damage', 'increased', 0.35, ['lightning']), mod('castSpeed', 'increased', 0.12)],
      },
    },
  },

  // --- THE METRONOME LEAN (the Scald Basin's M3 coda — charter §8b) --------
  // The cadenced-kin grammar leaned into hard: kin whose KIT fires strictly
  // on their own DRAWN beat, so the duel is rhythm-reading in the country
  // that already taught the skill (the geysers keep time; so do these).
  // Their beat pips are a TELL (data/monsters.ts `combo:<rule>` — THE HONEST
  // MEASURE: the pip that reads lit IS the cast in the ring), never a
  // free-running clock face: three lit, and the next strike is the big one.
  // THE KETTLE TATTOO — the geyserkin tempo-drummer's four-count: the SAME
  // attack four times running closes the tattoo, and a scalding vent bursts
  // up under the drummer — the geyser's column + shove, called by rhythm.
  kettle_tattoo: {
    id: 'kettle_tattoo', name: 'Kettle Tattoo', color: '#e8d06a',
    blurb: 'Using the same attack four times in a row erupts a scalding vent around you that deals fire damage, inflicts burn, and knocks nearby enemies back.',
    detail: 'Trigger: Use the same Attack art 4 times within 8s (1s cooldown). Effect: Trigger Scalding Vent at your position, dealing Fire damage with a chance to Burn and knocking nearby enemies back.',
    repeat: { n: 4 },
    gate: { anyTags: ['attack'] },
    within: 8, icd: 1,
    effect: { type: 'cast', cast: { skillId: 'tempo_vent_burst', count: [1, 1], at: 'self' } },
  },
  // THE TICK-SNAP — the clockcrab's three-count: two ticks of the claw wind
  // the spring, the third SNAPS (a heavy cone bite that throws).
  tick_snap: {
    id: 'tick_snap', name: 'Tick-Snap', color: '#f0d890',
    blurb: 'Using the same attack three times in a row unleashes a heavy snapping strike in a cone that deals physical damage and knocks enemies back.',
    detail: 'Trigger: Use the same Attack art 3 times within 6s (0.75s cooldown). Effect: Trigger a cone strike at your position that deals Physical damage and knocks enemies back.',
    repeat: { n: 3 },
    gate: { anyTags: ['attack'] },
    within: 6, icd: 0.75,
    effect: { type: 'cast', cast: { skillId: 'crab_snap', count: [1, 1], at: 'self' } },
  },

  // CHANCERY CADENCE — the Bailiff's two-step: serving a Writ then calling
  // Revoke Writ (or weaving two distinct Living Writs in succession) stamps
  // the docket closed, accelerating toll cadence and swelling Writ damage.
  chancery_cadence: {
    id: 'chancery_cadence', name: 'Chancery Cadence', color: '#ffd966',
    blurb: 'Using two different Writ arts in succession grants 20% increased Writ toll frequency and 25% increased Writ damage for 5 seconds, stacking up to 2 times.',
    detail: 'Trigger: Use two different Writ arts within 6s (0.25s cooldown). Effect: Gain 20% increased Writ Toll Frequency and 25% increased Writ Damage for 5s, up to 2 stacks.',
    vary: { n: 2, by: 'skill' },
    gate: { anyTags: ['writ'] },
    within: 6,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'docket_closed', duration: 5, maxStacks: 2,
        mods: [mod('writTickRate', 'increased', 0.2), mod('damage', 'increased', 0.25, ['writ'])],
      },
    },
  },

  catoptric_hall: {
    id: 'catoptric_hall', name: 'Catoptric Hall', color: '#9ee8ff',
    blurb: 'Two distinct Optic arts align your lenses — +18% Optical Magnification and +20% Optical Reach for 5s.',
    detail: 'Trigger: Use two different Optic arts within 6s (0.25s cooldown). Effect: Gain 18% increased Optical Magnification, 20% increased Optical Reach, and 20% increased Optic Damage for 5s, up to 2 stacks.',
    vary: { n: 2, by: 'skill' },
    gate: { anyTags: ['optic'] },
    within: 6,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'speculum_alignment', duration: 5, maxStacks: 2,
        mods: [
          mod('opticGain', 'increased', 0.18),
          mod('opticRange', 'increased', 0.2),
          mod('damage', 'increased', 0.2, ['optic']),
        ],
      },
    },
  },

  pas_de_deux: {
    id: 'pas_de_deux', name: 'Pas de Deux', color: '#e6c89e',
    blurb: 'Two distinct Armature arts pull the crux-wires taut — +18% Armature Projection and +20% Catenary Wire Tension for 5s.',
    detail: 'Trigger: Use two different Armature arts within 6s (0.25s cooldown). Effect: Gain 18% increased Armature Projection, 20% increased Catenary Wire Tension, and 12% increased Cast & Attack Speed for 5s, up to 2 stacks.',
    vary: { n: 2, by: 'skill' },
    gate: { anyTags: ['armature'] },
    within: 6,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'taut_strings', duration: 5, maxStacks: 2,
        mods: [
          mod('armatureGain', 'increased', 0.18),
          mod('catenaryDamage', 'increased', 0.2),
          mod('castSpeed', 'increased', 0.12),
          mod('attackSpeed', 'increased', 0.12),
        ],
      },
    },
  },

  magnetic_reversal: {
    id: 'magnetic_reversal', name: 'Magnetic Reversal', color: '#8ac4ff',
    blurb: 'Two distinct Telluric arts close the spark-gap — +18% Telluric Field Magnitude and +22% Bipolar Flux Discharge for 5s.',
    detail: 'Trigger: Use two different Telluric arts within 6s (0.25s cooldown). Effect: Gain 18% increased Telluric Field Magnitude, 22% increased Bipolar Flux Discharge, and 20% increased Magnetic Impulse for 5s, up to 2 stacks.',
    vary: { n: 2, by: 'skill' },
    gate: { anyTags: ['telluric'] },
    within: 6,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'meridian_surge', duration: 5, maxStacks: 2,
        mods: [
          mod('telluricGain', 'increased', 0.18),
          mod('fluxDischarge', 'increased', 0.22),
          mod('telluricForce', 'increased', 0.2),
        ],
      },
    },
  },

  thundering_cavalcade: {
    id: 'thundering_cavalcade', name: 'Thundering Cavalcade', color: '#e6b868',
    blurb: 'Two distinct Caparison arts spur the charge — +18% Caparison Mastery, +20% Trample Force, and +14% Saddle Stride for 5s.',
    detail: 'Trigger: Use two different Caparison arts within 6s (0.25s cooldown). Effect: Gain 18% increased Caparison Mastery, 20% increased Trample Force, and 14% increased Saddle Stride for 5s, up to 2 stacks.',
    vary: { n: 2, by: 'skill' },
    gate: { anyTags: ['caparison'] },
    within: 6,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'cavalcade_crest', duration: 5, maxStacks: 2,
        mods: [
          mod('caparisonGain', 'increased', 0.18),
          mod('trampleForce', 'increased', 0.2),
          mod('saddleStride', 'increased', 0.14),
        ],
      },
    },
  },

  equinox_cadence: {
    id: 'equinox_cadence', name: 'Equinox Cadence', color: '#ffd98a',
    blurb: 'Two distinct Syzygy arts wind the horologe — +18% Syzygy Magnitude, +24% Equinox Transit Potency, and +14% Meridian crossing damage for 5s.',
    detail: 'Trigger: Use two different Syzygy arts within 6s (0.25s cooldown). Effect: Gain 18% increased Syzygy Magnitude, 24% increased Equinox Transit Potency, and +14% Meridian crossing damage for 5s, up to 2 stacks.',
    vary: { n: 2, by: 'skill' },
    gate: { anyTags: ['syzygy'] },
    within: 6,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'equinox_cadence', duration: 5, maxStacks: 2,
        mods: [
          mod('syzygyGain', 'increased', 0.18),
          mod('equinoxBurst', 'increased', 0.24),
          mod('counterweightBonus', 'flat', 0.14),
        ],
      },
    },
  },

  vernal_graft: {
    id: 'vernal_graft', name: 'Vernal Graft Cadence', color: '#94e272',
    blurb: 'Two distinct Cultivar arts warm the glasshouse — +18% Cultivar Magnitude, +24% Arboreal Growth Rate, and +20% Scion Potency for 5s.',
    detail: 'Trigger: Use two different Cultivar arts within 6s (0.25s cooldown). Effect: Gain 18% increased Cultivar Magnitude, 24% increased Arboreal Growth Rate, and 20% increased Alchemical Scion Potency for 5s, up to 2 stacks.',
    vary: { n: 2, by: 'skill' },
    gate: { anyTags: ['cultivar'] },
    within: 6,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'vernal_graft', duration: 5, maxStacks: 2,
        mods: [
          mod('cultivarGain', 'increased', 0.18),
          mod('cultivarGrowth', 'increased', 0.24),
          mod('scionPotency', 'increased', 0.2),
        ],
      },
    },
  },

  galvanic_rebound: {
    id: 'galvanic_rebound', name: 'Galvanic Rebound Cadence', color: '#78ecff',
    blurb: 'Two distinct Leyden arts cycle harvest into discharge — +18% Leyden Magnitude, +24% Re-Fire Potency, and +20% Catch Radius for 5s.',
    detail: 'Trigger: Use two different Leyden arts within 6s (0.25s cooldown). Effect: Gain 18% increased Leyden Crucible Magnitude, 24% increased Supercharged Re-Fire Potency, and 20% increased Projectile Catch Radius for 5s, up to 2 stacks.',
    vary: { n: 2, by: 'skill' },
    gate: { anyTags: ['leyden'] },
    within: 6,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'galvanic_rebound', duration: 5, maxStacks: 2,
        mods: [
          mod('leydenGain', 'increased', 0.18),
          mod('reboundPotency', 'increased', 0.24),
          mod('catchRadius', 'increased', 0.2),
        ],
      },
    },
  },

};

export const COMBO_LIST: ComboRuleDef[] = Object.values(COMBO_RULES);

// THE HONEST MEASURE — the `combo:<ruleId>` TELL SOURCE (engine/tells.ts
// open registry): progress toward a granted grammar, 0..1 = casts struck /
// casts to close, read off the SAME ring the matcher reads and CONSUME-AWARE
// (casts a firing already spent no longer count — the ring never mutates,
// so the spent line is the rule's last firing seq). Worn on a `beatPips`
// part channel the pips become a meter: drawn == tested. Monster-side the
// cadenced kin wear it (the Scald Basin's metronome lean); player-side any
// future HUD-less tell could. Resolves 0 for bodies carrying no ring.
registerTellSource('combo', (a, w, arg) => {
  const rule = arg ? COMBO_RULES[arg] : undefined;
  const ring = a.castRing;
  if (!rule || !ring || !ring.length) return 0;
  const fire = a.comboFire?.get(rule.id);
  const { lit, len } = comboReadout(ring, rule, w.time, a.sheet?.get('comboWindow') ?? 1, fire);
  return len > 0 ? Math.max(0, Math.min(1, lit / len)) : 0;
});

// Register every grammar's equip stat with a DISPLAY identity (the
// proc_<id> idiom): any surface printing a Modifier renders "Grammar:
// Drumbeat" instead of a raw id, and the rule's own blurb serves the
// tooltip. New grammars join automatically.
for (const def of COMBO_LIST) {
  STAT_DEFS[comboStat(def.id)] = {
    label: def.name, base: 0, min: 0, desc: def.blurb,
    grant: { kind:'combo', name:def.name },
  };
}
