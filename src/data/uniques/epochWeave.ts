// ---------------------------------------------------------------------------
// EPOCH WEAVE UNIQUES — four build-around legends for Pass-II mechanics:
//   · Exsanguine Shroud      — Low-Life Missing-Life-to-Ward & Ward Equilibrium
//   · The Patience Bell      — Brewed Readiness (Cooldown Ferment) nuclear opener
//   · Chromatic Tuning-Glass — Triadic Chord Harmonics elemental rotation
//   · Tidebinder's Gauntlets — Tidal Mana Pendulum, Mana-to-Ward & Armor-to-DoT
// ---------------------------------------------------------------------------

import type { UniqueDef } from '../../engine/items';

export const EPOCH_WEAVE_UNIQUES: UniqueDef[] = [
  {
    id: 'exsanguine_shroud',
    name: 'Exsanguine Shroud',
    baseId: 'chest_es',
    weight: 55,
    minIlvl: 14,
    flavor: "Woven from blood-stiffened altar linen; it drinks the wearer's pulse and exhales a cold, shimmering rind.",
    lines: [
      { stat: 'missingLifeToWardRate', kind: 'flat', range: [0.10, 0.14], tierScale: 0 },
      { stat: 'lowLifeLine', kind: 'flat', range: [0.12, 0.16], tierScale: 0 },
      { stat: 'wardGain', kind: 'more', range: [0.15, 0.25], tierScale: 0, when: 'lowLife' },
      { stat: 'wardThreshold', kind: 'flat', range: [55, 85] },
      { stat: 'energyShield', kind: 'increased', range: [0.40, 0.65], local: true },
      { stat: 'lifeRegen', kind: 'increased', range: [-0.35, -0.25], tierScale: 0 },
    ],
  },
  {
    id: 'patience_bell',
    name: 'The Patience Bell',
    baseId: 'amulet_amber',
    weight: 55,
    minIlvl: 12,
    flavor: 'A cracked bronze handbell from an abandoned monastery; the longer it hangs silent, the louder its first toll shakes the rafters.',
    lines: [
      { stat: 'fermentPower', kind: 'flat', range: [0.09, 0.12], tierScale: 0 },
      { stat: 'fermentAoe', kind: 'flat', range: [0.05, 0.08], tierScale: 0 },
      { stat: 'damage', kind: 'more', range: [0.10, 0.15], tierScale: 0, gauge: 'ferment', gaugeAt: 5 },
      { stat: 'life', kind: 'flat', range: [35, 55] },
      { stat: 'cooldownRecovery', kind: 'increased', range: [-0.15, -0.10], tierScale: 0 },
    ],
  },
  {
    id: 'chromatic_tuning_glass',
    name: 'Chromatic Tuning-Glass',
    baseId: 'amulet_opal',
    weight: 55,
    minIlvl: 14,
    flavor: 'Three bevelled prisms set in silver calipers; strike flame, rime, and spark in turn and the glass sings like a struck anvil.',
    lines: [
      { stat: 'chordPower', kind: 'flat', range: [0.35, 0.50], tierScale: 0 },
      { stat: 'damage', kind: 'more', range: [0.05, 0.08], tierScale: 0, gauge: 'chord' },
      { stat: 'critChance', kind: 'flat', range: [0.015, 0.025], tierScale: 0, gauge: 'chord' },
      { stat: 'fireRes', kind: 'flat', range: [0.12, 0.18] },
      { stat: 'coldRes', kind: 'flat', range: [0.12, 0.18], sharedRoll: true },
      { stat: 'lightningRes', kind: 'flat', range: [0.12, 0.18], sharedRoll: true },
    ],
  },
  {
    id: 'tidebinders_gauntlets',
    name: "Tidebinder's Gauntlets",
    baseId: 'gloves_armor_es',
    weight: 55,
    minIlvl: 13,
    flavor: "Salt-crust forms along the knuckles whenever the wearer's reserves ebb low, then melts back into bright brine as the pool floods.",
    lines: [
      { stat: 'tidalPendulumPower', kind: 'flat', range: [0.08, 0.12], tierScale: 0 },
      { stat: 'wardGain', kind: 'more', range: [0.04, 0.06], tierScale: 0, gauge: 'tidalSwings' },
      { stat: 'manaSpentToWard', kind: 'flat', range: [0.35, 0.50], tierScale: 0 },
      { stat: 'armorAppliesToDot', kind: 'flat', range: [0.18, 0.26], tierScale: 0 },
      { stat: 'armor', kind: 'increased', range: [0.35, 0.55], local: true },
      { stat: 'energyShield', kind: 'increased', range: [0.35, 0.55], local: true, sharedRoll: true },
    ],
  },
];
