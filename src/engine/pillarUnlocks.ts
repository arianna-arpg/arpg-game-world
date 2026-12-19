// ---------------------------------------------------------------------------
// PILLAR ACCOUNT-UNLOCK GATING (engine/pillarUnlocks.ts)
//
// Ensures bespoke Track A Pillar gear affixes, Reliquary affixes, support
// slot-grafts (`slotgraft_<seat>_<gem>`), and non-self-granting Pillar Uniques
// only enter rolled drop, vendor, bounty, and crafting pools once the account
// has discovered at least one matching Pillar Art (or the grafted Inscription)
// through the Memory Vault / Banner system!
//
// Stateless callers that omit `account` (`rollItem({ ilvl })` in unit probes &
// affix censuses) see the full unfiltered registry by construction.
// ---------------------------------------------------------------------------

import { SKILLS } from '../data/skills';
import { SUPPORTS } from '../data/supports';
import { FEATURE, isSkillUnlockedForDrop, isSupportUnlockedForDrop, type Account } from '../meta/account';
import { uniqueDefinitionLines } from './itemchoices';
import type { AffixDef, ModLineDef, UniqueDef } from './items';
import { parseSlotGraftStat } from './skills';
import type { SkillTag } from './stats';

export const GATED_PILLAR_TAGS = [
  'writ',
  'optic',
  'armature',
  'telluric',
  'caparison',
  'syzygy',
  'cultivar',
  'leyden',
] as const satisfies readonly SkillTag[];

export type GatedPillarTag = typeof GATED_PILLAR_TAGS[number];

const GATED_PILLAR_SET: ReadonlySet<string> = new Set<string>(GATED_PILLAR_TAGS);

/** Maps bespoke Pillar stats, combo grants, and status-application stats to their Pillar tag. */
const STAT_TO_PILLAR: Readonly<Record<string, GatedPillarTag>> = {
  // Pillar #1 — Living Writs
  writMaxCount: 'writ',
  writPerTarget: 'writ',
  writTickRate: 'writ',
  writBindRange: 'writ',
  writHostDamage: 'writ',
  writSurgeDamage: 'writ',
  writSeekSpeed: 'writ',
  combo_chancery_cadence: 'writ',

  // Pillar #2 — Catoptric Optics
  opticGain: 'optic',
  opticBounceCount: 'optic',
  opticSplitCount: 'optic',
  opticRange: 'optic',
  opticFlareDamage: 'optic',
  combo_catoptric_hall: 'optic',

  // Pillar #3 — Bone Armatures
  armatureGain: 'armature',
  armatureMaxCount: 'armature',
  armatureRange: 'armature',
  catenaryDamage: 'armature',
  armatureOrigin: 'armature',
  combo_pas_de_deux: 'armature',

  // Pillar #4 — Telluric Magnetism
  telluricGain: 'telluric',
  telluricForce: 'telluric',
  telluricRange: 'telluric',
  fluxDischarge: 'telluric',
  telluricMaxPoles: 'telluric',
  dipolarOnHit: 'telluric',
  apply_boreal_pole: 'telluric',
  apply_austral_pole: 'telluric',
  combo_magnetic_reversal: 'telluric',

  // Pillar #5 — Reins of the Caparison
  caparisonGain: 'caparison',
  bardingIntercept: 'caparison',
  trampleForce: 'caparison',
  mountHandling: 'caparison',
  saddleStride: 'caparison',
  stirrupPoise: 'caparison',
  saddleCastMobility: 'caparison',
  apply_hoof_trampled: 'caparison',
  combo_thundering_cavalcade: 'caparison',

  // Pillar #6 — Scales of the Syzygy
  syzygyGain: 'syzygy',
  syzygySwing: 'syzygy',
  equinoxBurst: 'syzygy',
  counterweightBonus: 'syzygy',
  totalityDuration: 'syzygy',
  escapementBridge: 'syzygy',
  apply_penumbra_marked: 'syzygy',
  minionApply_penumbra_marked: 'syzygy',
  damageVs_penumbra_marked: 'syzygy',
  combo_equinox_cadence: 'syzygy',

  // Pillar #7 — Glasshouses of the Cultivar
  cultivarGain: 'cultivar',
  cultivarGrowth: 'cultivar',
  scionPotency: 'cultivar',
  canopyRadius: 'cultivar',
  cultivarCap: 'cultivar',
  verdantGraft: 'cultivar',
  apply_spore_pollinated: 'cultivar',
  minionApply_spore_pollinated: 'cultivar',
  damageVs_spore_pollinated: 'cultivar',
  combo_vernal_graft: 'cultivar',

  // Pillar #8 — Vessels of the Leyden-Aegis
  leydenGain: 'leyden',
  catchRadius: 'leyden',
  reboundPotency: 'leyden',
  spongeMitigation: 'leyden',
  leydenCap: 'leyden',
  leydenBridge: 'leyden',
  apply_aegis_sheared: 'leyden',
  minionApply_aegis_sheared: 'leyden',
  damageVs_aegis_sheared: 'leyden',
  combo_galvanic_rebound: 'leyden',
};

/** Maps bespoke Pillar victim-scope tags (`vs:...`) & skill tags to their Pillar tag. */
const TAG_TO_PILLAR: Readonly<Record<string, GatedPillarTag>> = {
  writ: 'writ',
  'vs:writBound': 'writ',
  optic: 'optic',
  armature: 'armature',
  telluric: 'telluric',
  'vs:poleStamped': 'telluric',
  caparison: 'caparison',
  'vs:trampled': 'caparison',
  syzygy: 'syzygy',
  'vs:penumbraMarked': 'syzygy',
  cultivar: 'cultivar',
  'vs:pollinated': 'cultivar',
  leyden: 'leyden',
  'vs:aegisSheared': 'leyden',
};

const CONDITION_TO_PILLAR: Readonly<Record<string, GatedPillarTag>> = {
  mounted: 'caparison',
};

let pillarSkillCache: Map<GatedPillarTag, string[]> | null = null;

function skillsOfPillar(pillar: GatedPillarTag): readonly string[] {
  if (!pillarSkillCache) {
    pillarSkillCache = new Map();
    for (const p of GATED_PILLAR_TAGS) pillarSkillCache.set(p, []);
    for (const s of Object.values(SKILLS)) {
      if (s.noDrop) continue;
      for (const p of GATED_PILLAR_TAGS) {
        if (s.tags.includes(p)) pillarSkillCache.get(p)!.push(s.id);
      }
    }
  }
  return pillarSkillCache.get(pillar) ?? [];
}

/** True once `account` has unlocked at least one playable Art belonging to `pillar`
 *  (via Banner/Vault discovery, Odyssey/quest unlock, or `FEATURE.UNLOCK_ALL_GEMS`). */
export function isPillarUnlockedForAccount(account: Account | undefined, pillar: GatedPillarTag): boolean {
  if (!account) return true;
  if (account.features.has(FEATURE.UNLOCK_ALL_GEMS)) return true;
  const ids = skillsOfPillar(pillar);
  for (let i = 0; i < ids.length; i++) {
    if (isSkillUnlockedForDrop(account, ids[i])) return true;
  }
  return false;
}

function linePillar(line: ModLineDef): GatedPillarTag | null {
  const byStat = STAT_TO_PILLAR[line.stat];
  if (byStat) return byStat;
  if (line.when) {
    const byCond = CONDITION_TO_PILLAR[line.when];
    if (byCond) return byCond;
  }
  if (line.tags) {
    for (const t of line.tags) {
      const byTag = TAG_TO_PILLAR[t];
      if (byTag) return byTag;
    }
  }
  return null;
}

interface AffixGateMeta {
  pillar: GatedPillarTag | null;
  slotGraftGemId: string | null;
  slotGraftPillars: readonly GatedPillarTag[] | null;
}

const affixGateMemo = new WeakMap<AffixDef, AffixGateMeta>();

function gateMetaOfAffix(def: AffixDef): AffixGateMeta {
  let cached = affixGateMemo.get(def);
  if (cached) return cached;
  let pillar: GatedPillarTag | null = null;
  let slotGraftGemId: string | null = null;
  let slotGraftPillars: GatedPillarTag[] | null = null;

  for (const line of def.lines) {
    const parsed = parseSlotGraftStat(line.stat);
    if (parsed) {
      slotGraftGemId = parsed.gemId;
      const sup = SUPPORTS[parsed.gemId];
      if (sup?.requiresTags?.length && sup.requiresTags.every(t => GATED_PILLAR_SET.has(t))) {
        slotGraftPillars = sup.requiresTags.filter((t): t is GatedPillarTag => GATED_PILLAR_SET.has(t));
      }
      continue;
    }
    const lp = linePillar(line);
    if (lp) {
      pillar = lp;
      break;
    }
  }
  cached = { pillar, slotGraftGemId, slotGraftPillars };
  affixGateMemo.set(def, cached);
  return cached;
}

/** Returns the gated Pillar tag of `def` when `def` is a bespoke Pillar affix, else `null`. */
export function pillarOfAffix(def: AffixDef): GatedPillarTag | null {
  return gateMetaOfAffix(def).pillar;
}

/** True when `def` is eligible to roll/craft for `account`. Stateless calls (`!account`) always allow. */
export function isAffixUnlockedForAccount(def: AffixDef, account?: Account): boolean {
  if (!account) return true;
  if (account.features.has(FEATURE.UNLOCK_ALL_GEMS)) return true;
  const meta = gateMetaOfAffix(def);
  if (meta.slotGraftGemId) {
    if (!isSupportUnlockedForDrop(account, meta.slotGraftGemId)) return false;
    if (meta.slotGraftPillars && !meta.slotGraftPillars.some(p => isPillarUnlockedForAccount(account, p))) {
      return false;
    }
  }
  if (meta.pillar && !isPillarUnlockedForAccount(account, meta.pillar)) {
    return false;
  }
  return true;
}

const uniqueGateMemo = new WeakMap<UniqueDef, GatedPillarTag | null>();

function requiredPillarOfUnique(u: UniqueDef): GatedPillarTag | null {
  if (uniqueGateMemo.has(u)) return uniqueGateMemo.get(u)!;
  const lines = uniqueDefinitionLines(u);
  // Self-sufficient Uniques that grant a playable Art (`skillgrant_<id>`) can
  // always drop: finding one hands the player a live Art to try immediately!
  for (const l of lines) {
    if (l.stat.startsWith('skillgrant_')) {
      uniqueGateMemo.set(u, null);
      return null;
    }
  }
  let pillar: GatedPillarTag | null = null;
  for (const l of lines) {
    const lp = linePillar(l);
    if (lp) {
      pillar = lp;
      break;
    }
  }
  uniqueGateMemo.set(u, pillar);
  return pillar;
}

/** True when Unique `u` is eligible to drop/offer for `account`. */
export function isUniqueUnlockedForAccount(u: UniqueDef, account?: Account): boolean {
  if (!account) return true;
  const pillar = requiredPillarOfUnique(u);
  if (!pillar) return true;
  return isPillarUnlockedForAccount(account, pillar);
}
