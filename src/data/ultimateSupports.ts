// ---------------------------------------------------------------------------
// ULTIMATE INSCRIPTIONS (Pass 6 — Support Gems Scoped to `ultimate` Arts)
//
// Ten capstone Inscriptions (`requiresTags: ['ultimate']`) that fundamentally
// reshape how Ultimate Arts are priced, staged, echoed, and survived:
//
//   1. soul_priced            — Converts Cooldown -> 28-Soul Gauge (Vaal-style)
//   2. blood_hour             — Two-phase Hastening + Overflow Martyrdom Gauge
//   3. overture_of_ruin       — Pre-hit Exposed + Sundered shockwave
//   4. curtain_call           — Delayed resonant finale nova + CD rewind
//   5. sovereign_presence     — Allied Sanctuary absorb + Sovereign Mantle DR
//   6. hair_trigger_apocalypse— +55% CDR & +25% cast/attack speed (-20% more dmg)
//   7. cataclysmic_stakes     — +25s flat CD for +44% more dmg & +24% AoE
//   8. overflowing_chalice    — Over-banks Gauge Ultimates up to +50% extra power
//   9. twinned_zenith         — Chronal Mirage Twin replays the Ultimate after 1.8s
//  10. eternal_reign          — +40% more duration, +14% more dmg & +14% AoE
// ---------------------------------------------------------------------------

import { mod } from '../engine/stats';
import type { SupportDef } from '../engine/skills';

export const ULTIMATE_SUPPORTS: Record<string, SupportDef> = {

  soul_priced: {
    id: 'soul_priced', name: 'Soul-Priced Pact',
    description: 'Replaces the inscribed Ultimate\'s base cooldown with a 28-Soul Gauge fed by nearby enemy deaths (+1 Soul) and hits against rare or boss foes (+2 Souls), locking soul collection for 8 seconds after release and granting 18% more damage.',
    color: '#d48aff',
    requiresTags: ['ultimate'],
    requiresMechanisms: ['cooldown', 'exclusive:ultimateGauge'],
    ultimateGauge: {
      need: 28,
      unit: 'souls',
      lockoutSec: 8,
      feeds: [
        { on: 'enemyDeath', amount: 1, radius: 420 },
        { on: 'hit', amount: 2, eliteVictim: true },
      ],
    },
    mods: [mod('damage', 'more', 0.18)],
    perLevel: [mod('damage', 'more', 0.025)],
    weight: 4, minDropLevel: 12,
  },

  blood_hour: {
    id: 'blood_hour', name: 'Hour of the Martyr',
    description: 'Inscribes a two-phase Martyrdom Gauge onto cooldown Ultimates: while cooling down, taking hits, slaying foes, or striking rare and boss enemies shaves 1.4 seconds off the running cooldown; once ready, builds Martyrdom (10 to activate, up to 14 maximum) for up to 40% extra overflow power alongside 12% more damage.',
    color: '#e85868',
    requiresTags: ['ultimate'],
    requiresMechanisms: ['cooldown', 'exclusive:ultimateGauge'],
    ultimateGauge: {
      need: 10,
      unit: 'martyrdom',
      lockoutSec: 0,
      regen: 0.5,
      overflow: true,
      bankMult: 1.4,
      cooldownPer: 1.4,
      feeds: [
        { on: 'takeHit', amount: 1 },
        { on: 'hit', amount: 2, eliteVictim: true },
        { on: 'enemyDeath', amount: 1, radius: 380 },
      ],
    },
    mods: [mod('damage', 'more', 0.12)],
    perLevel: [mod('damage', 'more', 0.02)],
    weight: 4, minDropLevel: 12,
  },

  overture_of_ruin: {
    id: 'overture_of_ruin', name: 'Overture of Ruin',
    description: 'Unleashes an opening shockwave when the inscribed Ultimate commits, inflicting Exposed and Sundered on nearby enemies before the primary blow lands and dealing 16% more damage to Exposed foes.',
    color: '#f2b85c',
    requiresTags: ['ultimate'],
    mods: [
      mod('ultOverture', 'flat', 1),
      mod('damage', 'more', 0.16, ['vs:exposed']),
    ],
    perLevel: [
      mod('ultOverture', 'flat', 0.12),
      mod('damage', 'more', 0.02, ['vs:exposed']),
    ],
    weight: 5, minDropLevel: 12,
  },

  curtain_call: {
    id: 'curtain_call', name: 'Curtain Call',
    description: 'Detonates a resonant Curtain-Call nova around you 2.4 seconds after casting the inscribed Ultimate for 48% of its hit damage, shaving 2 seconds off non-Ultimate cooldowns and granting 12% increased area radius.',
    color: '#ffe07a',
    requiresTags: ['ultimate'],
    requiresMechanisms: ['strikes'],
    mods: [
      mod('ultCurtainCall', 'flat', 0.48),
      mod('aoeRadius', 'increased', 0.12),
    ],
    perLevel: [mod('ultCurtainCall', 'flat', 0.05)],
    weight: 5, minDropLevel: 12,
  },

  sovereign_presence: {
    id: 'sovereign_presence', name: 'Sovereign Presence',
    description: 'Casting the inscribed Ultimate wraps you and nearby allies in a Sanctuary absorb ward and Sovereign Mantle for 6 seconds, granting 22% less damage taken and +120 flat Poise alongside +80 passive Poise.',
    color: '#f6d88e',
    requiresTags: ['ultimate'],
    mods: [
      mod('ultSanctuary', 'flat', 1),
      mod('poise', 'flat', 80),
    ],
    perLevel: [mod('ultSanctuary', 'flat', 0.16)],
    weight: 5, minDropLevel: 12,
  },

  hair_trigger_apocalypse: {
    id: 'hair_trigger_apocalypse', name: 'Hair-Trigger Cataclysm',
    description: 'Inscribed cooldown Ultimates gain 55% increased cooldown recovery rate and 25% increased attack and cast speed, at the cost of 20% less damage.',
    color: '#7ce8d8',
    requiresTags: ['ultimate'],
    requiresMechanisms: ['cooldown'],
    mods: [
      mod('cooldownRecovery', 'increased', 0.55),
      mod('castSpeed', 'increased', 0.25),
      mod('attackSpeed', 'increased', 0.25),
      mod('damage', 'more', -0.20),
    ],
    perLevel: [mod('cooldownRecovery', 'increased', 0.04)],
    weight: 5, minDropLevel: 12,
  },

  cataclysmic_stakes: {
    id: 'cataclysmic_stakes', name: 'World-Ending Stakes',
    description: 'Imposes +25 seconds to the inscribed Ultimate\'s base cooldown in exchange for 44% more damage and 24% increased area of effect.',
    color: '#ff7848',
    requiresTags: ['ultimate'],
    requiresMechanisms: ['cooldown'],
    mods: [
      mod('addedCooldown', 'flat', 25),
      mod('damage', 'more', 0.44),
      mod('aoeRadius', 'increased', 0.24),
    ],
    perLevel: [
      mod('damage', 'more', 0.035),
      mod('aoeRadius', 'increased', 0.02),
    ],
    weight: 5, minDropLevel: 12,
  },

  overflowing_chalice: {
    id: 'overflowing_chalice', name: 'Overflowing Vessel',
    description: 'Allows Gauge-priced Ultimates (native or Soul-Priced) to over-bank up to +50% additional charge past readiness, scaling release power alongside 16% more damage.',
    color: '#74d4ff',
    requiresTags: ['ultimate'],
    requiresMechanisms: ['ultimateGauge'],
    mods: [
      mod('ultGaugeOverflow', 'flat', 0.50),
      mod('damage', 'more', 0.16),
    ],
    perLevel: [
      mod('ultGaugeOverflow', 'flat', 0.06),
      mod('damage', 'more', 0.02),
    ],
    weight: 4, minDropLevel: 12,
  },

  twinned_zenith: {
    id: 'twinned_zenith', name: 'Chorus of Two Horizons',
    description: 'Conjures a Chronal Mirage Twin that replays the inscribed Ultimate from its cast origin 1.8 seconds later at 58% damage, at 20% more mana cost.',
    color: '#a8b8ff',
    requiresTags: ['ultimate'],
    excludeTags: ['aura', 'channel', 'guard', 'construct', 'summon', 'minion', 'totem'],
    requiresMechanisms: ['strikes'],
    mods: [
      mod('ultEchoReplay', 'flat', 0.58),
      mod('manaCost', 'more', 0.20),
    ],
    perLevel: [mod('ultEchoReplay', 'flat', 0.045)],
    weight: 4, minDropLevel: 12,
  },

  eternal_reign: {
    id: 'eternal_reign', name: 'Unending Reign',
    description: 'Sustained-presence Ultimates (domains, temporal anchors, summons, constructs, clouds, and incarnations) gain 40% more effect duration, 14% more damage, and 14% increased area radius.',
    color: '#c8f0a4',
    requiresTags: ['ultimate'],
    requiresMechanisms: ['ultimateDuration'],
    mods: [
      mod('effectDuration', 'more', 0.40),
      mod('damage', 'more', 0.14),
      mod('aoeRadius', 'increased', 0.14),
    ],
    perLevel: [
      mod('effectDuration', 'more', 0.035),
      mod('damage', 'more', 0.02),
    ],
    weight: 5, minDropLevel: 12,
  },

};
