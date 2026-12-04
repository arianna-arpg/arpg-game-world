/** Best-first value windows as fractions of an affix's account-scale maximum.
 * Every window opens at the family's debut; item level never raises its budget. */
interface RelicAffixTier {
  floor: number;
  ceiling: number;
  weight: number;
  magicOnly?: boolean;
}

/** Account progression tuning. Costs are quadratic; power is linear. */
export const RELIQUARY_CFG = {
  attunement: 'oracle_reliquary_attuned',
  costBase: 25,
  powerPerRank: 0.02,
  xpPenaltyPerCell: 0.02,
  toggleCalmSeconds: 5,
  // A numerical guard, not a practical progression ceiling.
  maxRank: 1000000,
  baseline: 0.2,
  uniqueEquipLimit: 1,
  affixTiers: [
    { floor: 1, ceiling: 1.03, weight: 35, magicOnly: true },
    { floor: 0.85, ceiling: 1, weight: 100 },
  ] as RelicAffixTier[],
  // Discovery widens the pool; earlier families remain available at full power.
  affixDebut: {
    relic_area: 5, relic_projectile_speed: 5, relic_duration: 5,
    relic_minion_damage: 5, relic_minion_life: 5,
    relic_dmg_aoe: 5, relic_dmg_fire: 5, relic_dmg_cold: 5, relic_dmg_lightning: 5,
    relic_crit: 5, relic_crit_multi: 5,
    relic_all_res: 9, relic_cooldown: 9, relic_luck: 9, relic_dmg_chaos: 9,
    relic_planted: 9,
    relic_leech: 12, relic_dmg_channel: 12, relic_dmg_construct: 12,
    relic_dmg_conjure: 12, relic_dmg_javelin: 12, relic_dmg_writ: 12, relic_dmg_optic: 12, relic_dmg_armature: 12, relic_dmg_telluric: 12, relic_dmg_caparison: 12, relic_dmg_syzygy: 12, relic_dmg_cultivar: 12, relic_dmg_leyden: 12,
    relic_writ_cadence: 14, relic_optic_glare: 14, relic_armature_wire: 14, relic_telluric_flux: 14, relic_caparison_barding: 14, relic_syzygy_pendulum: 14, relic_cultivar_scion: 14, relic_leyden_crucible: 14,
    relic_reprisal: 12, relic_recovery: 12,
    relic_execution: 16, relic_escape: 16,
    relic_opportunist: 20, relic_recharge: 20, relic_pursuit: 20,
    relic_variety: 24, relic_repetition: 24,
    relic_ward: 9, relic_poise: 9, relic_status_potency: 9,
    relic_satellite: 12, relic_guard_strength: 12, relic_ailment_cleansing: 12,
    relic_ambush: 16, relic_poise_break: 20,
    relic_ward_threshold: 9, relic_ward_sec: 9,
    relic_bastion: 12, relic_armor_shred: 12,
    relic_ferment: 16, relic_frailty: 16,
    relic_chord: 20, relic_armor_dot: 20,
  } as Record<string, number>,
  minion: { levelFactor: 1, baseDamage: 0.35, baseLife: 0.6, empowerment: 1,
    ordinaryStats: 0 },
};

/** Explicit numeric opt-in. Unknown/structural stats remain unchanged. Caps
 * bound each line's contribution, never the player's complete stat. */
export const RELIC_SCALABLE: Record<string, number> = {
  life: Infinity, mana: Infinity, energyShield: Infinity, armor: Infinity,
  evasion: Infinity, poise: Infinity, damage: Infinity, minionDamage: Infinity, minionLife: Infinity,
  accuracy: Infinity, lifeRegen: Infinity, manaRegen: Infinity,
  aoeRadius: 2, projectileSpeed: 2, effectDuration: 3,
  attackSpeed: 2, castSpeed: 2, moveSpeed: 1, critChance: 0.5, critMulti: 3,
  fireRes: 0.75, coldRes: 0.75, lightningRes: 0.75, chaosRes: 0.75,
  cooldownRecovery: 2, lifeLeech: 0.1, luck: 1,
  firePen: 0.5, coldPen: 0.5, lightningPen: 0.5, chaosPen: 0.5,
  extraAs_fire: 1, extraAs_cold: 1, extraAs_lightning: 1, extraAs_chaos: 1,
  thorns: Infinity, thornsToHit: 1, channelMobility: 0.5,
  statusMagnitude: 2, wardGain: 2, guardStrength: 2, afflictionExpiry: 2,
  overheal: 0.5, healPower: 2, restorePower: 2,
  wardThreshold: Infinity, wardPerSec: Infinity, manaSpentToWard: 1,
  bastionMitigation: 0.5, armorAppliesToDot: 0.6,
  fermentPower: 0.3, fermentAoe: 0.2, chordPower: 1.5, tidalPendulumPower: 0.6,
  writTickRate: 1.5, writBindRange: 1.5, writHostDamage: 1.5, writSurgeDamage: 1.5, writSeekSpeed: 1.5,
  opticGain: 1.5, opticRange: 1.5, opticFlareDamage: 1.5,
  armatureGain: 1.5, armatureRange: 1.5, catenaryDamage: 1.5,
  telluricGain: 1.5, telluricForce: 1.5, telluricRange: 1.5, fluxDischarge: 1.5,
  caparisonGain: 1.5, bardingIntercept: 0.45, trampleForce: 1.5, saddleStride: 1, stirrupPoise: 0.6, saddleCastMobility: 0.8,
  syzygyGain: 1.5, syzygySwing: 1.2, equinoxBurst: 1.5, counterweightBonus: 0.8, totalityDuration: 1.2,
  cultivarGain: 1.5, cultivarGrowth: 1.4, scionPotency: 1.5, canopyRadius: 1.2,
  leydenGain: 1.5, catchRadius: 1.4, reboundPotency: 1.5, spongeMitigation: 0.35,
  apply_armor_shred: 0.8, apply_frailty: 0.6, apply_crit_vulnerability: 0.8, apply_time_rot: 0.8,
  procPower_relic_guard_refrain: 2, procPower_relic_wayfarer: 2, procPower_relic_widows_wick: 2,
};
