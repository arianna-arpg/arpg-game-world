// ---------------------------------------------------------------------------
// PASSIVE BOON SPECIFICATION — single source of truth for polymorphic passive
// mechanics (Primordial Invocation across the 5 Golem types, Pack Conduct
// across Companion Stances, and Melee Stance-Dance).
//
// Combat execution (world.ts, damage.ts), live skill previews (skillPreview.ts),
// and passive Alt-inspection (panels.ts) all read through these pure functions
// so tooltip numbers and combat arithmetic can never drift apart.
// ---------------------------------------------------------------------------

import { mod, type Modifier } from './stats';

export type GolemMonsterId = 'stone_golem' | 'bone_golem' | 'fire_golem' | 'ice_golem' | 'blood_golem';

export interface GolemInvocationMeta {
  readonly monsterId: GolemMonsterId;
  readonly skillId: string;
  readonly shortLabel: string;
  readonly invocationName: string;
  readonly ruleKey: string;
}

export const GOLEM_INVOCATIONS: readonly GolemInvocationMeta[] = [
  { monsterId: 'stone_golem', skillId: 'summon_stone_golem', shortLabel: 'Stone Golem', invocationName: 'Stone Invocation', ruleKey: 'rule/stoneInvocation' },
  { monsterId: 'bone_golem', skillId: 'summon_bone_golem', shortLabel: 'Bone Golem', invocationName: 'Bone Invocation', ruleKey: 'rule/boneInvocation' },
  { monsterId: 'fire_golem', skillId: 'summon_fire_golem', shortLabel: 'Fire Golem', invocationName: 'Fire Invocation', ruleKey: 'rule/fireInvocation' },
  { monsterId: 'ice_golem', skillId: 'summon_ice_golem', shortLabel: 'Ice Golem', invocationName: 'Ice Invocation', ruleKey: 'rule/iceInvocation' },
  { monsterId: 'blood_golem', skillId: 'summon_blood_golem', shortLabel: 'Blood Golem', invocationName: 'Blood Invocation', ruleKey: 'rule/bloodInvocation' },
];

const GOLEM_BY_MONSTER = new Map<string, GolemInvocationMeta>(GOLEM_INVOCATIONS.map(g => [g.monsterId, g]));
const GOLEM_BY_SKILL = new Map<string, GolemInvocationMeta>(GOLEM_INVOCATIONS.map(g => [g.skillId, g]));

export const golemMetaByMonster = (monsterId: string | undefined): GolemInvocationMeta | undefined =>
  monsterId ? GOLEM_BY_MONSTER.get(monsterId) : undefined;

export const golemMetaBySkill = (skillId: string | undefined): GolemInvocationMeta | undefined =>
  skillId ? GOLEM_BY_SKILL.get(skillId) : undefined;

/** Combined Primordial Invocation multiplier from golemPrimordialBond + Harmonic Concordat. */
export function golemInvocationScale(primordialBond: number, concordatScale: number, distinctActive = 1): number {
  if (primordialBond <= 0) return 0;
  const distinct = Math.max(1, distinctActive);
  return primordialBond * (1 + (concordatScale > 0 ? distinct * concordatScale : 0));
}

export function stoneInvocationValues(ownerLevel: number, scale: number): { moreArmor: number; flatArmor: number } {
  return { moreArmor: 0.16 * scale, flatArmor: (45 + 5 * ownerLevel) * scale };
}

export function stoneInvocationMods(ownerLevel: number, scale: number): Modifier[] {
  const v = stoneInvocationValues(ownerLevel, scale);
  return [mod('armor', 'more', v.moreArmor), mod('armor', 'flat', v.flatArmor)];
}

export function boneInvocationValues(ownerLevel: number, scale: number, aoeScale = 1): { radius: number; flatPhysical: number } {
  return { radius: 220 * aoeScale, flatPhysical: (5 + 0.9 * ownerLevel) * scale };
}

export function fireInvocationValues(scale: number, aoeScale = 1, superheatStacks = 0): { radius: number; fireResShred: number } {
  return { radius: 180 * aoeScale * (1 + 0.15 * superheatStacks), fireResShred: 0.07 * scale };
}

export function fireInvocationEnemyMods(scale: number): Modifier[] {
  return [mod('fireRes', 'flat', -fireInvocationValues(scale).fireResShred)];
}

export function iceInvocationValues(scale: number): { critChance: number; accuracyInc: number } {
  return { critChance: 0.06 * scale, accuracyInc: 0.18 * scale };
}

export function iceInvocationMods(scale: number): Modifier[] {
  const v = iceInvocationValues(scale);
  return [mod('critChance', 'flat', v.critChance), mod('accuracy', 'increased', v.accuracyInc)];
}

export function bloodInvocationValues(scale: number): { hitHealFrac: number; lifeRegenPct: number } {
  return { hitHealFrac: 0.05 * scale, lifeRegenPct: 0.014 * scale };
}

export function bloodInvocationMods(scale: number): Modifier[] {
  return [mod('lifeRegenPct', 'flat', bloodInvocationValues(scale).lifeRegenPct)];
}

const fmtPct = (v: number): string => {
  const p = Math.round(v * 1000) / 10;
  return `${Number.isInteger(p) ? p.toFixed(0) : p.toFixed(1)}%`;
};

const fmtNum = (v: number): string => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
};

/** Player-facing summary for one Golem's Primordial Invocation at a given scale and character level. */
export function formatGolemInvocationLine(
  monsterId: GolemMonsterId,
  ownerLevel: number,
  scale = 1,
  aoeScale = 1,
): string {
  switch (monsterId) {
    case 'stone_golem': {
      const v = stoneInvocationValues(ownerLevel, scale);
      return `Grants you +${fmtPct(v.moreArmor)} more Armor and +${Math.round(v.flatArmor)} Armor`;
    }
    case 'bone_golem': {
      const v = boneInvocationValues(ownerLevel, scale, aoeScale);
      return `Nearby physical minions (${Math.round(v.radius)} radius) gain +${fmtNum(v.flatPhysical)} Physical hit damage`;
    }
    case 'fire_golem': {
      const v = fireInvocationValues(scale, aoeScale);
      return `${Math.round(v.radius)}-radius Scorching Aura (−${fmtPct(v.fireResShred)} enemy Fire Resistance)`;
    }
    case 'ice_golem': {
      const v = iceInvocationValues(scale);
      return `Grants you +${fmtPct(v.critChance)} Critical Chance and +${fmtPct(v.accuracyInc)} Accuracy`;
    }
    case 'blood_golem': {
      const v = bloodInvocationValues(scale);
      return `Heals you for ${fmtPct(v.hitHealFrac)} of hit damage; +${fmtPct(v.lifeRegenPct)} Life Regen/s`;
    }
  }
}

export type CompanionStanceId = 'stance:aggressive' | 'stance:defensive' | 'stance:passive';

export interface PackConductMeta {
  readonly stance: CompanionStanceId;
  readonly label: string;
}

export const PACK_CONDUCT_STANCES: readonly PackConductMeta[] = [
  { stance: 'stance:aggressive', label: 'Aggressive Stance' },
  { stance: 'stance:defensive', label: 'Defensive Stance' },
  { stance: 'stance:passive', label: 'Passive Stance' },
];

export function packConductMods(stance: string | undefined, masteryScale: number): { beastMods: Modifier[]; ownerMods: Modifier[] } {
  if (stance === 'stance:defensive') {
    return {
      beastMods: [mod('damageTaken', 'more', -0.18)],
      ownerMods: [mod('armor', 'increased', 0.15 * masteryScale), mod('lifeRegenPct', 'flat', 0.010 * masteryScale)],
    };
  }
  if (stance === 'stance:passive') {
    return {
      beastMods: [mod('lifeRegenPct', 'flat', 0.04)],
      ownerMods: [mod('moveSpeed', 'increased', 0.12 * masteryScale), mod('evasion', 'increased', 0.15 * masteryScale)],
    };
  }
  return {
    beastMods: [mod('critChance', 'flat', 0.18)],
    ownerMods: [mod('attackSpeed', 'increased', 0.08 * masteryScale), mod('castSpeed', 'increased', 0.08 * masteryScale)],
  };
}

export function formatPackConductLine(stance: CompanionStanceId, masteryScale = 1): string {
  switch (stance) {
    case 'stance:aggressive':
      return `Beast +18% Crit Chance · You +${fmtPct(0.08 * masteryScale)} Attack & Cast Speed`;
    case 'stance:defensive':
      return `Beast 18% less Damage Taken · You +${fmtPct(0.15 * masteryScale)} Armor & +${fmtPct(0.010 * masteryScale)} Life Regen/s`;
    case 'stance:passive':
      return `Beast +4% Life Regen/s · You +${fmtPct(0.12 * masteryScale)} Move Speed & +${fmtPct(0.15 * masteryScale)} Evasion`;
  }
}

export function stanceDanceMods(cleaving: boolean, scale: number): Modifier[] {
  return cleaving
    ? [mod('aoeRadius', 'increased', 0.20 * scale, ['melee']), mod('apply_bleed', 'flat', 0.25 * scale, ['melee'])]
    : [mod('critMulti', 'flat', 0.30 * scale, ['melee']), mod('armorPen', 'flat', 0.12 * scale, ['melee'])];
}

export function formatStanceDanceLine(cleaving: boolean, scale = 1): string {
  return cleaving
    ? `+${fmtPct(0.20 * scale)} melee Area Radius · +${fmtPct(0.25 * scale)} melee Bleed chance (4s)`
    : `+${fmtPct(0.30 * scale)} melee Crit Multiplier · +${fmtPct(0.12 * scale)} melee Armor Penetration (4s)`;
}
