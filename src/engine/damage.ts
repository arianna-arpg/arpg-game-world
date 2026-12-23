import { paidRecovery } from './mendCue';
import { socketSpec } from './skills';
import { throngTravelProtected } from './throngEvolution';
import { spendAbsorbLayers } from './absorb';
import type { DefenseReading, WoundCause } from './deathRecap';
import { noteResourceFlow } from './feedingCues';
import { isEliteTarget } from './victim';
import { weakPointBonus } from './weakpoints';
// ---------------------------------------------------------------------------
// The damage pipeline. One path for everyone — player, monsters, minions.
//
//   roll base damage (per type)  ->  add flat "added X damage" (tag-filtered)
//   ->  scale by the tag-filtered `damage` multiplier  ->  crit roll
//   ->  defender: evasion entropy (attacks), block, then the MITIGATION
//       LADDER: armor (physical) / capped resistances (elements)
//       -> damage-taken multiplier -> insight (momentum avoidance)
//       -> poise (break-bar reduction) -> ledger skim -> the soak chain
//       (ward / absorb / energy shield / mana shield / stagger) -> life.
//
// Every rung is a stat or a DEFENSE_CFG rule — the ladder itself is fixed
// order, but every number on it is investable, debuffable, and per-actor.
// ---------------------------------------------------------------------------

import { dominantTypeOf } from './bodyVoices'; // THE HIT TINT — the landing stamps the blow's type
import { boneInvocationValues } from './passiveBoonSpec';
import { resolveDominantLeydenElement } from './leyden';
import {
  DAMAGE_TYPES, addedDamageStat, conversionStat, extraAddedDmgTypeMask, extraAsStat, gainAsStat,
  indexExtraMods, markImmutableTagSet, withExtraSkillTag,
  type DamageType, type Modifier, type SkillTag,
} from './stats';
import { receiveDamageAs } from './reception';
import { chance, clamp, rand } from '../core/math';

const SINGLE_DAMAGE_TAG: Record<DamageType, DamageType[]> = {
  physical: ['physical'],
  fire: ['fire'],
  cold: ['cold'],
  lightning: ['lightning'],
  chaos: ['chaos'],
};

/** Canonical acyclic conversion order (Phys -> Lightning -> Cold -> Fire -> Chaos). */
const CONVERSION_ORDER: readonly DamageType[] = ['physical', 'lightning', 'cold', 'fire', 'chaos'];

/** Build a tag set containing `baseTags` minus any damage-type tags not in `keepTypes`, plus `keepTypes`.
 *  Fast-path returns `baseTags` untouched when it already carries only `keepTypes`. */
export function damageTagsForTypes(baseTags: Set<SkillTag>, keepTypes: readonly DamageType[]): Set<SkillTag> {
  let needsFilter = false;
  for (let i = 0; i < DAMAGE_TYPES.length; i++) {
    const dt = DAMAGE_TYPES[i];
    const want = keepTypes.includes(dt);
    if (baseTags.has(dt) !== want) { needsFilter = true; break; }
  }
  if (!needsFilter) return baseTags;
  const out = new Set<SkillTag>();
  for (const t of baseTags) {
    if (t === 'physical' || t === 'fire' || t === 'cold' || t === 'lightning' || t === 'chaos') continue;
    out.add(t);
  }
  for (let i = 0; i < keepTypes.length; i++) out.add(keepTypes[i]);
  return out;
}

const SINGLE_DAMAGE_TAG_SET: Record<DamageType, Set<SkillTag>> = {
  physical: markImmutableTagSet(new Set<SkillTag>(['physical'])),
  fire: markImmutableTagSet(new Set<SkillTag>(['fire'])),
  cold: markImmutableTagSet(new Set<SkillTag>(['cold'])),
  lightning: markImmutableTagSet(new Set<SkillTag>(['lightning'])),
  chaos: markImmutableTagSet(new Set<SkillTag>(['chaos'])),
};
export const TAG_SET_BY_DAMAGE_TYPE: Record<DamageType, ReadonlySet<SkillTag>> = SINGLE_DAMAGE_TAG_SET;

const ATTACK_TAG_SET: Set<SkillTag> = markImmutableTagSet(new Set<SkillTag>(['attack']));
const SPELL_TAG_SET: Set<SkillTag> = markImmutableTagSet(new Set<SkillTag>(['spell']));

const ADDED_MIN_STAT: Record<DamageType, string> = {
  physical: 'addedMin_physical',
  fire: 'addedMin_fire',
  cold: 'addedMin_cold',
  lightning: 'addedMin_lightning',
  chaos: 'addedMin_chaos',
};

const ADDED_MAX_STAT: Record<DamageType, string> = {
  physical: 'addedMax_physical',
  fire: 'addedMax_fire',
  cold: 'addedMax_cold',
  lightning: 'addedMax_lightning',
  chaos: 'addedMax_chaos',
};

const GAIN_AS_PAIRS: readonly string[] = DAMAGE_TYPES.flatMap(from =>
  DAMAGE_TYPES.filter(to => to !== from).map(to => `${from}_${to}`),
);

const GAIN_AS_META: Record<string, { from: DamageType; to: DamageType; stat: string }> = Object.create(null);
for (const from of DAMAGE_TYPES) {
  for (const to of DAMAGE_TYPES) {
    if (from === to) continue;
    GAIN_AS_META[`${from}_${to}`] = { from, to, stat: gainAsStat(from, to) };
  }
}

const DAMAGE_VS_STAT: Record<string, string | undefined> = Object.create(null);

function hasAnyAmount(amounts: Partial<Record<DamageType, number>>): boolean {
  for (let i = 0; i < DAMAGE_TYPES.length; i++) {
    if (amounts[DAMAGE_TYPES[i]] !== undefined) return true;
  }
  return false;
}

function scaleAmounts(amounts: Partial<Record<DamageType, number>>, mult: number): void {
  for (let i = 0; i < DAMAGE_TYPES.length; i++) {
    const t = DAMAGE_TYPES[i];
    const v = amounts[t];
    if (v !== undefined) amounts[t] = v * mult;
  }
}

function divideAmounts(amounts: Partial<Record<DamageType, number>>, div: number): void {
  for (let i = 0; i < DAMAGE_TYPES.length; i++) {
    const t = DAMAGE_TYPES[i];
    const v = amounts[t];
    if (v !== undefined) amounts[t] = v / div;
  }
}

function sumAmounts(amounts: Partial<Record<DamageType, number>>): number {
  let sum = 0;
  for (const k in amounts) {
    const v = amounts[k as DamageType];
    if (v !== undefined) sum += v;
  }
  return sum;
}
import { DEFENSE_CFG } from './defense';
import { plyFloorOf } from './plies';
import type { Actor } from './actor';
import { instanceInnateMods, instanceMods, skillContextTags, type SkillInstance } from './skills';
import { STATUS_DEFS, TAUNT_CFG } from './status';
import { feedWound, stampSegFlash } from './segments';
import { isAnatomySeg, recordAnatomyLobeHit } from './combatAnatomy';
import { SIM_TAP } from './tap';

/** THE SLAYER LANE's fold rules (stats.ts: overmatch / giantsbane / regicide
 *  — attacker-side MORE multipliers keyed off what the victim is RELATIVE to
 *  you — plus limbreaver, keyed off WHERE the victim sits on its creature:
 *  anchored composite parts). One config, one fold site (mitigateTyped),
 *  every source mitigated identically — never a per-skill special case. */
export const SLAYER_CFG = {
  /** giantsbane arms when victim effectiveWeight ≥ this × the attacker's. */
  giantsbaneRatio: 1.5,
  /** regicide arms against these Actor.rarity classes. */
  regicideRarities: ['magic', 'rare', 'champion', 'crowned'] as readonly string[],
  /** quailbane arms below this NERVE (engine/pack.ts — 1 steady, 0
   *  breaking). Set at the band where the craven's collapse posture has
   *  become unmistakable, so the bonus is live exactly while the body is
   *  visibly showing it: the tell IS the tooltip. */
  quailAt: 0.5,
} as const;

export interface LifeWoundEvent { attacker: Actor; packet: DamagePacket; intercepted: number; }
export interface DamagePacket {
  leydenCounter?: boolean;
  /** Attributed voluntary life payments cannot be evaded, absorbed or waived by charge immunity. */
  resourceHit?: boolean;
  /** Transferred wounds never re-enter a cohort interception chain. */
  redirected?: boolean;
  assaultGuaranteed?: boolean;
  amounts: Partial<Record<DamageType, number>>;
  crit: boolean;
  /** Where the damage dice landed, 0..1 from range floor to ceiling —
   *  averaged across the hit's live ranges, each weighted by its expected
   *  contribution (so a spark's wide die dominates a trinket's sliver).
   *  Undefined when nothing actually rolled (flat-only or degenerate
   *  ranges): no dice, no gambling. Read by the rollTop gates (procs /
   *  cast-on-high-roll triggers); visible to the sim tap via the packet. */
  rollT?: number;
  tags: Set<SkillTag>;
  sourceName: string;
  skillId?: string;
  /** The rolling instance's SKILL-LOCAL mods, carried so attacker-side
   *  hit reactions (leech, ward-leech) see gems and skill levels — not
   *  just global sources. */
  extra?: Modifier[];
}

/**
 * Apply the caster's convert_<from>_<to> stats to a typed amounts map IN
 * PLACE (post-scaling; total conversion per source type caps at 100%).
 * The ONE conversion path — hit rolls, tether beams, aura auras: anything
 * typed honours the same schema, so a build's conversions apply everywhere
 * a player would expect them to.
 */
export function applyConversion(
  caster: Pick<Actor, 'sheet'>, amounts: Partial<Record<DamageType, number>>, // Codex examples use the same fold
  tags: Set<SkillTag>, extra?: Modifier[],
  scaleConverted = false,
): void {
  // Snapshot pre-conversion amounts only when a source-typed gainAs_<from>_<to>
  // stat is armed (zero cost when uninvested).
  const GAIN_PAIRS = GAIN_AS_PAIRS;
  const armedGains = caster.sheet.armedFamily('gainAs_', GAIN_PAIRS, extra);
  const preAmounts = armedGains.length ? { ...amounts } : undefined;
  const armedConvs = caster.sheet.armedFamily('convert_', GAIN_PAIRS, extra);
  if (armedConvs.length > 0) {
    if (scaleConverted) {
      const slices: Partial<Record<DamageType, { amt: number; lineage: DamageType[] }[]>> = {};
      for (let i = 0; i < CONVERSION_ORDER.length; i++) {
        const dt = CONVERSION_ORDER[i];
        const v = amounts[dt];
        if (v) slices[dt] = [{ amt: v, lineage: [dt] }];
      }
      for (let fi = 0; fi < CONVERSION_ORDER.length; fi++) {
        const from = CONVERSION_ORDER[fi];
        const fromList = slices[from];
        if (!fromList?.length) continue;
        let remaining = 1;
        const steps: { to: DamageType; f: number }[] = [];
        for (let ti = 0; ti < CONVERSION_ORDER.length; ti++) {
          const to = CONVERSION_ORDER[ti];
          if (to === from || remaining <= 0) continue;
          const frac = caster.sheet.get(conversionStat(from, to), tags, extra);
          if (frac <= 0) continue;
          const f = Math.min(remaining, frac);
          remaining -= f;
          steps.push({ to, f });
        }
        if (!steps.length) continue;
        for (let si = 0; si < fromList.length; si++) {
          const entry = fromList[si];
          const srcMult = caster.sheet.get('damage', damageTagsForTypes(tags, entry.lineage), extra);
          for (let k = 0; k < steps.length; k++) {
            const { to, f } = steps[k];
            const dstLineage = entry.lineage.includes(to) ? entry.lineage : [...entry.lineage, to];
            const dstMult = caster.sheet.get('damage', damageTagsForTypes(tags, dstLineage), extra);
            const boost = srcMult > 0 ? dstMult / srcMult : 1;
            (slices[to] ??= []).push({ amt: entry.amt * f * boost, lineage: dstLineage });
          }
          entry.amt *= remaining;
        }
        if (remaining <= 0.0001) delete slices[from];
      }
      for (let i = 0; i < CONVERSION_ORDER.length; i++) {
        const dt = CONVERSION_ORDER[i];
        const list = slices[dt];
        let sum = 0;
        if (list) for (let j = 0; j < list.length; j++) sum += list[j].amt;
        if (sum > 0.0001) amounts[dt] = sum;
        else delete amounts[dt];
      }
    } else {
      for (let fi = 0; fi < CONVERSION_ORDER.length; fi++) {
        const from = CONVERSION_ORDER[fi];
        const amt = amounts[from];
        if (!amt) continue;
        let remaining = 1;
        for (let ti = 0; ti < CONVERSION_ORDER.length; ti++) {
          const to = CONVERSION_ORDER[ti];
          if (to === from || remaining <= 0) continue;
          const frac = caster.sheet.get(conversionStat(from, to), tags, extra);
          if (frac <= 0) continue;
          const f = Math.min(remaining, frac);
          remaining -= f;
          amounts[to] = (amounts[to] ?? 0) + amt * f;
        }
        if (remaining < 1) {
          if (remaining <= 0.0001) delete amounts[from];
          else amounts[from] = amt * remaining;
        }
      }
    }
  }
  if (preAmounts) {
    for (let i = 0; i < armedGains.length; i++) {
      const meta = GAIN_AS_META[armedGains[i]];
      if (!meta) continue;
      const src = preAmounts[meta.from];
      if (!src) continue;
      const frac = caster.sheet.get(meta.stat, tags, extra);
      if (frac > 0) {
        let boost = 1;
        if (scaleConverted) {
          const srcM = caster.sheet.get('damage', damageTagsForTypes(tags, [meta.from]), extra);
          const dstM = caster.sheet.get('damage', damageTagsForTypes(tags, [meta.from, meta.to]), extra);
          if (srcM > 0) boost = dstM / srcM;
        }
        amounts[meta.to] = (amounts[meta.to] ?? 0) + src * frac * boost;
      }
    }
  }
  // THE EXTRA LANE (extraAs_<type>, stats.ts — THE LEGEND FABRIC): "gain
  // X% of damage as extra <type>", ADDITIVE beside conversion (no source
  // loses anything), read once off the post-conversion total so several
  // extras never feed each other. Null-cost until a sheet names one: the
  // armed-family derivation caches per source generation.
  const extras = caster.sheet.armedFamily('extraAs_', DAMAGE_TYPES, extra);
  if (extras.length) {
    let total = 0;
    for (let i = 0; i < DAMAGE_TYPES.length; i++) total += amounts[DAMAGE_TYPES[i]] ?? 0;
    if (total > 0) {
      for (let i = 0; i < extras.length; i++) {
        const to = extras[i] as DamageType;
        const frac = caster.sheet.get(extraAsStat(to), tags, extra);
        if (frac > 0) amounts[to] = (amounts[to] ?? 0) + total * frac;
      }
    }
  }
}

/**
 * HOW A LIVE RANGE RESOLVES inside the damage pipeline. `rollSkillDamage`
 * passes a dice-rolling picker; the tooltip's `skillDamageBands` passes
 * "take the floor" and "take the ceiling". Everything downstream of the
 * pick — added damage, the tag-scoped multiplier, thorns, dominion,
 * conversion — is arithmetic both callers run IDENTICALLY, which is the
 * whole point: a displayed number cannot drift from the dealt one without
 * breaking the deal too. (Post-pick the pipeline is monotonic in the pick,
 * so feeding it lo and hi yields exactly the band the roll lands inside.)
 */
type RangePick = (lo: number, hi: number) => number;

/** Everything a hit needs that is NOT the roll: the shared reads both the
 *  roller and the preview fold over. */
interface DamageContext {
  extra: Modifier[];
  baseTags: Set<SkillTag>;
  /** The victim-scope tags folded into baseTags (and into every per-type
   *  context the fold builds), when the hit site supplied them. */
  vsTags?: readonly SkillTag[];
  effectiveness: number;
}

const GUARD_EXTRA_CACHE = new WeakMap<readonly Modifier[], WeakMap<readonly Modifier[], Modifier[]>>();

function damageContext(caster: Actor, inst: SkillInstance, vsTags?: readonly SkillTag[]): DamageContext {
  let extra = instanceMods(inst);
  // THE STANCE BROADCAST (the Guarded Casting lane): a cast fired through a
  // HELD GUARD folds the stance's own 'guarding'-scoped authored rows —
  // runeward's spell blessing lives on its instance, invisible to bare
  // reads. Scoped rows only: an unscoped innate stays the stance's own
  // (its bash carries it), and socket mods never cross instances (the
  // no-second-copy law). A stance rolling its OWN payload already carries
  // its mods once.
  const cs = caster.casting;
  if (cs?.mode === 'guard' && cs.inst !== inst) {
    const guardInnate = instanceInnateMods(cs.inst);
    let hasGuarding = false;
    for (let i = 0; i < guardInnate.length; i++) {
      if (guardInnate[i].when === 'guarding') { hasGuarding = true; break; }
    }
    if (hasGuarding) {
      let byInnate = GUARD_EXTRA_CACHE.get(extra);
      if (byInnate === undefined) {
        byInnate = new WeakMap();
        GUARD_EXTRA_CACHE.set(extra, byInnate);
      }
      let merged = byInnate.get(guardInnate);
      if (merged === undefined) {
        merged = extra.slice();
        for (let i = 0; i < guardInnate.length; i++) {
          const m = guardInnate[i];
          if (m.when === 'guarding') merged.push(m);
        }
        indexExtraMods(merged);
        byInnate.set(guardInnate, merged);
      }
      extra = merged;
    }
  }
  return {
    extra,
    // THE VICTIM SCOPE (engine/victim.ts): the struck body's live state
    // rides the roll's context as 'vs:' tags, so every read below — and
    // every downstream read through packet.tags — can be scoped to the
    // victim by an ordinary tag filter. Absent (previews, victim-blind
    // rolls) the context is exactly the skill's own.
    baseTags: skillContextTags(inst, vsTags as SkillTag[] | undefined),
    vsTags,
    effectiveness: inst.def.addedEffectiveness ?? 1,
  };
}

/**
 * THE ONE DAMAGE FOLD: base ranges resolved by `pick`, then added damage,
 * the tag-filtered multiplier, the thorns rider, dominion and conversion.
 * Crit is NOT applied here — the roller rolls it, the preview reports its
 * chance and multiplier as their own rows.
 */
function foldSkillDamage(
  caster: Actor, inst: SkillInstance, ctx: DamageContext,
  pick: RangePick, flatBonus?: Partial<Record<DamageType, number>>,
): Partial<Record<DamageType, number>> {
  const def = inst.def;
  const { extra, baseTags, effectiveness, vsTags } = ctx;
  const amounts: Partial<Record<DamageType, number>> = {};
  const hasVs = vsTags !== undefined && vsTags.length > 0;
  const addedTypeMask = caster.sheet.addedDamageTypeMask() | extraAddedDmgTypeMask(extra);
  for (let i = 0; i < DAMAGE_TYPES.length; i++) {
    const type = DAMAGE_TYPES[i];
    const range = def.baseDamage?.[type];
    let base = flatBonus?.[type] ?? 0;
    if (!range && base === 0 && (addedTypeMask & (1 << i)) === 0) continue;
    // Context for this damage type = skill tags + the type itself (+ the
    // victim scope when the hit site supplied it), stripping non-matching
    // damage-type tags so "more/increased fire damage" applies to the fire portion only.
    const rawTags = skillContextTags(inst, hasVs ? [type, ...vsTags!] : SINGLE_DAMAGE_TAG[type]);
    const tags = damageTagsForTypes(rawTags, SINGLE_DAMAGE_TAG[type]);
    // MIN/MAX added (the D2 lane) stretches the roll's ends independently
    // — max-only investment is the wide-variance thunder, min-only the
    // steady floor. A skill with no base range grows one from them.
    const hasAddedBit = (addedTypeMask & (1 << i)) !== 0;
    const minAdd = hasAddedBit ? caster.sheet.get(ADDED_MIN_STAT[type], tags, extra) * effectiveness : 0;
    const maxAdd = hasAddedBit ? caster.sheet.get(ADDED_MAX_STAT[type], tags, extra) * effectiveness : 0;
    if (range || minAdd > 0 || maxAdd > 0) {
      let lo = (range?.[0] ?? 0) + minAdd;
      let hi = Math.max(lo, (range?.[1] ?? 0) + maxAdd);
      // DICE WIDTH (damageSpread): stretch (or, negative, squeeze) the
      // range around its midpoint — same mean, fatter tails. The
      // high-roller's fuel; the floor never dips below zero.
      const spread = caster.sheet.get('damageSpread', tags, extra);
      if (spread !== 0 && hi > lo) {
        const mid = (lo + hi) / 2;
        const half = ((hi - lo) / 2) * Math.max(0, 1 + spread);
        lo = Math.max(0, mid - half);
        hi = mid + half;
      }
      base += pick(lo, hi);
    }
    const added = hasAddedBit ? caster.sheet.get(addedDamageStat(type), tags, extra) * effectiveness : 0;
    const total = (base + added) * caster.sheet.get('damage', tags, extra) * caster.sheet.get('artPotency', tags, extra);
    if (total > 0) amounts[type] = total;
  }

  // Bristling Riposte (thornsToHit): a fraction of the wearer's flat
  // thorns rides the hit as added physical — the spikes swing with you.
  const spikes = caster.sheet.get('thornsToHit', baseTags, extra);
  if (spikes > 0) {
    const th = caster.sheet.get('thorns');
    if (th > 0) {
      amounts.physical = (amounts.physical ?? 0)
        + th * spikes * caster.sheet.get('damage', skillContextTags(inst, SINGLE_DAMAGE_TAG.physical), extra);
    }
  }
  // CRIMSON TITHE (lifeCostToPhys): converts a share of life spent as art cost in the last 4s into added flat Physical damage.
  if (caster.bloodCostBank > 0) {
    const lctp = caster.sheet.get('lifeCostToPhys', baseTags, extra);
    if (lctp > 0) {
      amounts.physical = (amounts.physical ?? 0)
        + caster.bloodCostBank * lctp * caster.sheet.get('damage', skillContextTags(inst, SINGLE_DAMAGE_TAG.physical), extra);
    }
  }
  // BONE GOLEM OSSUARY EDGE (golemPrimordialBond via golem_bone_edge): empowers nearby physical-dealing minion hits exclusively (never elemental-only casts).
  if (caster.isMinion() && baseTags.has('physical') && caster.buffs.has('golem_bone_edge') && caster.golemBoneEdgeScale > 0 && caster.owner && !caster.owner.dead) {
    amounts.physical = (amounts.physical ?? 0)
      + boneInvocationValues(caster.owner.level, caster.golemBoneEdgeScale).flatPhysical
        * caster.sheet.get('damage', skillContextTags(inst, SINGLE_DAMAGE_TAG.physical), extra);
  }

  // DOMINION (reservedDamage / maxManaDamage): locked and maximum mana
  // feed the roll, pro-rata over the rolled types — a zero-damage utility
  // skill stays zero (the artery needs a vein).
  const dominion = caster.sheet.get('reservedDamage', baseTags, extra) * caster.reservedMana
    + caster.sheet.get('maxManaDamage', baseTags, extra) * caster.sheet.get('mana');
  if (dominion > 0) {
    const cur = sumAmounts(amounts);
    if (cur > 0) {
      scaleAmounts(amounts, (cur + dominion) / cur);
    }
  }

  applyConversion(caster, amounts, baseTags, extra, true);
  return amounts;
}

/**
 * Roll a skill's outgoing damage from the caster's stats plus the skill
 * instance's local modifiers (skill level growth + socketed supports).
 * `flatBonus` injects situational base damage (corpse life fractions,
 * consumed bleed payloads) that still scales with damage modifiers.
 */
export function rollSkillDamage(
  caster: Actor, inst: SkillInstance,
  flatBonus?: Partial<Record<DamageType, number>>,
  vsTags?: readonly SkillTag[], damageElement = inst.fieldElement,
): DamagePacket {
  const def = inst.def;
  const ctx = damageContext(caster, inst, vsTags);
  const { extra, baseTags } = ctx;

  // LUCKY / UNLUCKY rolls: a made lucky roll doubles the dice and keeps
  // the HIGHER; unlucky (usually inflicted — the jinxed) keeps the LOWER.
  // Both at once cancel out. Rolled once per use, applied to every range.
  const lucky = chance(caster.sheet.get('luckyChance', baseTags, extra));
  const unlucky = chance(caster.sheet.get('unluckyChance', baseTags, extra));
  // ROLL FRACTION: track where each live range's roll landed. Weighted by
  // the range's MIDPOINT (its expected contribution), never by the roll
  // itself — weighting by the outcome would bias the fraction upward.
  let rollAcc = 0, rollWeight = 0;
  const rollRange: RangePick = (lo, hi) => {
    let r = rand(lo, hi);
    if (lucky !== unlucky) {
      const second = rand(lo, hi);
      r = lucky ? Math.max(r, second) : Math.min(r, second);
    }
    if (hi > lo) {
      const mid = (lo + hi) / 2;
      rollAcc += ((r - lo) / (hi - lo)) * mid;
      rollWeight += mid;
    }
    return r;
  };

  const amounts = foldSkillDamage(caster, inst, ctx, rollRange, flatBonus);

  let crit = false;
  if (hasAnyAmount(amounts)) {
    // COOLDOWN-WEIGHT SCALING (cooldownPower): skills with inherent or imposed
    // cooldowns (addedCooldown) gain MORE damage per second of effective cooldown (capped at 12s).
    const cdPow = caster.sheet.get('cooldownPower', baseTags, extra);
    if (cdPow > 0) {
      const effCd = Math.min(12, Math.max(0, (def.cooldown ?? 0) + caster.sheet.get('addedCooldown', baseTags, extra)));
      if (effCd > 0) {
        scaleAmounts(amounts, 1 + cdPow * effCd);
      }
    }
    // ASHEN FLOCK / KINDLED BONES / TRAUMA-HOST MINION ENGINES:
    // minions gain extra fire scaled by missing life (Ashen Flock) or active
    // kindle self-burn (Kindled Bones), plus owner wound scaling.
    if (caster.isMinion() && caster.owner && !caster.owner.dead) {
      const sumBase = sumAmounts(amounts);
      if (sumBase > 0) {
        let extraFireFrac = 0;
        const mlf = caster.owner.sheet.get('minionMissingLifeFire');
        if (mlf > 0) {
          const missing = Math.max(0, Math.min(1, 1 - caster.life / Math.max(1, caster.maxLife())));
          extraFireFrac += mlf * missing;
        }
        if (caster.kindledLeft > 0) {
          extraFireFrac += caster.owner.sheet.get('minionKindleFire');
        }
        if (extraFireFrac > 0) amounts.fire = (amounts.fire ?? 0) + sumBase * extraFireFrac;
      }
      if (caster.owner.woundStacks > 0) {
        const owm = caster.owner.sheet.get('ownerWoundsToMinion');
        if (owm > 0) {
          scaleAmounts(amounts, 1 + owm * caster.owner.woundStacks);
        }
      }
    }
    // HARMONIC PITCH (harmonyPower): alternating skill families multiplies hit damage.
    if (caster.harmonyStacks > 0) {
      const hp = caster.sheet.get('harmonyPower', baseTags, extra);
      if (hp > 0) {
        scaleAmounts(amounts, 1 + hp * caster.harmonyStacks);
      }
    }
    // TIDAL MANA PENDULUM (tidalPendulumPower): High-Tide <-> Low-Tide swings multiply hit damage.
    if (caster.tidalSwings > 0) {
      const tpp = caster.sheet.get('tidalPendulumPower', baseTags, extra);
      if (tpp > 0) {
        scaleAmounts(amounts, 1 + tpp * caster.tidalSwings);
      }
    }
    // OVERLOAD RUNES (overloadPower): spell casts escalate damage per banked rune.
    if (caster.overloadStacks > 0 && baseTags.has('spell')) {
      const ovp = caster.sheet.get('overloadPower', baseTags, extra);
      if (ovp > 0) {
        scaleAmounts(amounts, 1 + ovp * caster.overloadStacks);
      }
    }
    // ABYSSAL TRANCE (tranceRamp): chaos/curse trance escalates damage per stack.
    if (caster.tranceStacks > 0 && (baseTags.has('chaos') || baseTags.has('curse') || baseTags.has('spell'))) {
      const tr = caster.sheet.get('tranceRamp', baseTags, extra);
      if (tr > 0) {
        scaleAmounts(amounts, 1 + tr * caster.tranceStacks);
      }
    }
    // POLYCHROME HELIX penalty (prismSinglePenalty): reduced damage with <= 1 recent damage type.
    if (caster.prismCount <= 1) {
      const psp = caster.sheet.get('prismSinglePenalty', baseTags, extra);
      if (psp > 0) {
        scaleAmounts(amounts, Math.max(0.2, 1 - psp));
      }
    }
    // KINETIC INERTIA DISCHARGE (inertiaDischarge): cashing out movement stacks on hit.
    if (caster.inertiaStacks > 0 && !baseTags.has('movement')) {
      const idis = caster.sheet.get('inertiaDischarge', baseTags, extra);
      if (idis > 0) {
        scaleAmounts(amounts, 1 + idis * caster.inertiaStacks);
        caster.inertiaStacks = 0;
        caster.inertiaDist = 0;
        caster.refreshConditions();
      }
    }
    // OATH OF BARE IRON (materialOnlyMore): amplifies physical damage and zeroes all elemental/chaos hit damage.
    {
      const mom = caster.sheet.get('materialOnlyMore', baseTags, extra);
      if (mom > 0) {
        if ((amounts.physical ?? 0) > 0) amounts.physical = amounts.physical! * (1 + mom);
        amounts.fire = 0; amounts.cold = 0; amounts.lightning = 0; amounts.chaos = 0;
      }
    }
    // AEGIS OF TYRANNY (blockToDamage): Block Chance grants MORE hit damage.
    {
      const btd = caster.sheet.get('blockToDamage', baseTags, extra);
      if (btd > 0) {
        const bc = Math.max(0, caster.sheet.get('blockChance'));
        if (bc > 0) {
          scaleAmounts(amounts, 1 + bc * btd);
        }
      }
    }
    // BRIMMING FRENZY (surplusHitMore / lowManaHitLess): high-mana MORE bonus vs low-mana penalty.
    {
      const maxM = caster.maxMana();
      if (maxM > 0) {
        const mFrac = caster.mana / maxM;
        if (mFrac >= 0.75) {
          const shm = caster.sheet.get('surplusHitMore', baseTags, extra);
          if (shm > 0) scaleAmounts(amounts, 1 + shm);
        } else if (mFrac < 0.50) {
          const lml = caster.sheet.get('lowManaHitLess', baseTags, extra);
          if (lml > 0) scaleAmounts(amounts, Math.max(0.3, 1 - lml));
        }
      }
    }
    // UNDYING OFFERING (offeringPower): banked afflicted-kill stacks scale both owner and minions.
    {
      const holder = (caster.isMinion() && caster.owner && !caster.owner.dead) ? caster.owner : caster;
      if (holder.offeringStacks > 0) {
        const op = holder.sheet.get('offeringPower');
        if (op > 0) {
          scaleAmounts(amounts, 1 + op * holder.offeringStacks);
        }
      }
    }
    // COVENANT OF DAWN (overhealToWard): current Ward adds level-capped flat fire hit damage.
    if (caster.ward > 0 && caster.sheet.get('overhealToWard', baseTags, extra) > 0) {
      const bonusFire = Math.min(40 + 4 * Math.max(1, caster.level), caster.ward * 0.12);
      if (bonusFire > 0) amounts.fire = (amounts.fire ?? 0) + bonusFire;
    }
    // TWIN-BLIGHT DOCTRINE (dualAilmentApply): 22% less direct hit damage in exchange for dual ailments.
    if (caster.sheet.get('dualAilmentApply', baseTags, extra) >= 0.5) {
      scaleAmounts(amounts, 0.78);
    }
    // PACT OF THE SCOURGED (fatalPactPower): MORE hit damage per active damaging ailment on self.
    {
      const fpp = caster.sheet.get('fatalPactPower', baseTags, extra);
      if (fpp > 0) {
        let selfDots = 0;
        for (const st of caster.statuses) if (st.stacks > 0 && STATUS_DEFS[st.id]?.dotType) selfDots++;
        if (selfDots > 0) {
          scaleAmounts(amounts, 1 + fpp * selfDots);
        }
      }
    }
    // BLESSED SILVER (silverQuiverPower): loaded Anointed Rounds empower Projectiles; spent rounds empower Melee.
    {
      const sqp = caster.sheet.get('silverQuiverPower', baseTags, extra);
      if (sqp > 0) {
        const ammo = caster.silverShotAmmo ?? caster.silverAmmo;
        if (baseTags.has('projectile') && ammo > 0) {
          scaleAmounts(amounts, 1 + ammo * sqp);
        } else if (baseTags.has('melee') && ammo < 5) {
          scaleAmounts(amounts, 1 + (5 - ammo) * sqp);
        }
      }
    }
    // ENTRENCHED VOLLEY (skelArcherEntrench): stationary Skeleton Archers (>=0.8s) deal MORE damage.
    if (caster.isMinion() && caster.skelStillTime >= 0.8 && (caster.defId === 'skeleton_archer' || caster.defId === 'skeletal_mortarman') && caster.owner && !caster.owner.dead) {
      const sae = caster.owner.sheet.get('skelArcherEntrench');
      if (sae > 0) scaleAmounts(amounts, 1 + sae);
    }
    // WALTZING SMOKE (smokeVeilPower): next non-triggering hit breaks Phantom Veil for MORE damage & high crit chance.
    let extraCritBonus = 0;
    if (caster.smokeVeilLeft > 0 && caster.smokeCastSeq !== caster.smokeVeilCastSeq) {
      const svp = caster.sheet.get('smokeVeilPower', baseTags, extra);
      if (svp > 0) {
        caster.smokeVeilLeft = 0;
        caster.removeBuff('waltzing_smoke');
        caster.smokeAmbushPending = true;
        scaleAmounts(amounts, 1 + svp);
        extraCritBonus += svp >= 0.45 ? 1.0 : 0.35;
      }
    }
    // UNDERTAKER'S HARVEST (undertakerPower): collected Bile Globe stacks empower both owner and minions.
    {
      const holder = (caster.isMinion() && caster.owner && !caster.owner.dead) ? caster.owner : caster;
      if (holder.harvestStacks > 0) {
        const utp = holder.sheet.get('undertakerPower');
        if (utp > 0) {
          scaleAmounts(amounts, 1 + utp * holder.harvestStacks);
        }
      }
    }
    // BEACON FOR THE LOST (beaconPolarity): >=50% ES or Ward empowers Spells/Songs; below empowers Attacks/Melee.
    {
      const bp = caster.sheet.get('beaconPolarity', baseTags, extra);
      if (bp > 0) {
        const highShield = caster.ward > 0.5 || (caster.maxEs() > 0 && caster.es >= caster.maxEs() * 0.5);
        if ((highShield && (baseTags.has('spell') || baseTags.has('song')))
          || (!highShield && (baseTags.has('attack') || baseTags.has('melee')))) {
          scaleAmounts(amounts, 1 + bp);
        }
      }
    }
    // LIFE'S FIRST MOVEMENT (equilibriumPower): alternating Attack/Spell Lure charges cross-empower the opposite class.
    {
      const eqp = caster.sheet.get('equilibriumPower', baseTags, extra);
      if (eqp > 0) {
        if (baseTags.has('spell') && !baseTags.has('attack') && caster.lureSpell > 0) {
          caster.lureSpell = Math.max(0, caster.lureSpell - 1);
          const cross = Math.max(0, (caster.sheet.get('damage', ATTACK_TAG_SET) - 1) * 0.30);
          scaleAmounts(amounts, (1 + eqp * 1.4) * (1 + cross));
        } else if (baseTags.has('attack') && !baseTags.has('spell') && caster.lureAttack > 0) {
          caster.lureAttack = Math.max(0, caster.lureAttack - 1);
          const cross = Math.max(0, (caster.sheet.get('damage', SPELL_TAG_SET) - 1) * 0.30);
          scaleAmounts(amounts, (1 + eqp * 1.4) * (1 + cross));
        }
      }
    }
    // RESIDUAL ENERGY (residualImprint): spell casts imprint element onto next 2 attacks; attacks imprint force onto next spell.
    {
      const rimp = caster.sheet.get('residualImprint', baseTags, extra);
      if (rimp > 0) {
        if (baseTags.has('attack') && !baseTags.has('spell') && caster.spellImprint && caster.spellImprint.charges > 0) {
          const curSum = sumAmounts(amounts);
          if (curSum > 0) {
            const impType = caster.spellImprint.type;
            amounts[impType] = (amounts[impType] ?? 0) + curSum * rimp;
            caster.spellImprint.charges--;
            if (caster.spellImprint.charges <= 0) caster.spellImprint = undefined;
          }
        } else if (baseTags.has('spell') && !baseTags.has('attack') && caster.attackImprint && caster.attackImprint.charges > 0) {
          const curSum = sumAmounts(amounts);
          if (curSum > 0) {
            amounts.physical = (amounts.physical ?? 0) + curSum * rimp * 0.75;
            caster.attackImprint.charges--;
            if (caster.attackImprint.charges <= 0) caster.attackImprint = undefined;
          }
        }
      }
    }
    // PASS 21 CROSS-TAG CADENCE MULTI-USE EMPOWERMENTS:
    if (caster.cadGuardMeleeStacks > 0 && baseTags.has('melee')) {
      const v = caster.sheet.get('cadenceGuardMelee', baseTags, extra);
      if (v > 0) scaleAmounts(amounts, 1 + v);
    }
    if (caster.cadSpellMeleeStacks > 0 && baseTags.has('melee')) {
      const v = caster.sheet.get('cadenceMeleeSpell', baseTags, extra);
      if (v > 0) scaleAmounts(amounts, 1 + v);
    }
    if (caster.cadProjMoveStacks > 0 && (baseTags.has('movement') || baseTags.has('trap'))) {
      const v = caster.sheet.get('cadenceProjMove', baseTags, extra);
      if (v > 0) scaleAmounts(amounts, 1 + v);
    }
    if (caster.cadCurseChaosStacks > 0 && (baseTags.has('chaos') || baseTags.has('corpse'))) {
      const v = caster.sheet.get('cadenceCurseChaos', baseTags, extra);
      if (v > 0) scaleAmounts(amounts, 1 + v);
    }
    if (caster.cadSongCastStacks > 0 && (baseTags.has('projectile') || baseTags.has('spell'))) {
      if (caster.sheet.get('cadenceSongCast', baseTags, extra) > 0) extraCritBonus += 0.15;
    }
    // LUCID SNAP (dropInsightBurst): guaranteed crits + bonus crit multiplier on next 2 hits.
    let lucidBonusMulti = 0;
    if (caster.lucidSnapCrits > 0) {
      extraCritBonus += 1.0;
      lucidBonusMulti = 0.30 * Math.max(0.5, caster.sheet.get('dropInsightBurst'));
      caster.lucidSnapCrits = Math.max(0, caster.lucidSnapCrits - 1);
    }
    // PUGILIST'S CADENCE primed 4th hit (cadenceFinisher): 4th hit gets bonus damage (and guaranteed crit at >=0.9).
    if (caster.cadenceHits >= 3) {
      const cf = caster.sheet.get('cadenceFinisher', baseTags, extra);
      if (cf > 0) {
        scaleAmounts(amounts, 1 + 0.25 * cf);
        if (cf >= 0.9) extraCritBonus += 1.0;
      }
    }
    crit = chance(Math.min(1, caster.sheet.get('critChance', baseTags, extra) + extraCritBonus));
    if (crit) {
      const hsMulti = caster.buffs.has('hot_streak') ? caster.sheet.get('hotStreakCritMulti', baseTags, extra) : 0;
      const multi = caster.sheet.get('critMulti', baseTags, extra) + lucidBonusMulti + hsMulti;
      scaleAmounts(amounts, multi);
      const apexChance = caster.sheet.get('overcritChance', baseTags, extra);
      if (apexChance > 0 && chance(apexChance)) {
        const apexMulti = caster.sheet.get('overcritMulti', baseTags, extra);
        scaleAmounts(amounts, apexMulti);
      }
    } else {
      // MERCILESS EXECUTION trade-off (nonCritLess): non-crits deal less damage.
      const ncl = caster.sheet.get('nonCritLess', baseTags, extra);
      if (ncl > 0) {
        scaleAmounts(amounts, Math.max(0.3, 1 - ncl));
      }
    }
    const doubleChance = caster.sheet.get('doubleDamageChance', baseTags, extra);
    if (doubleChance > 0 && chance(doubleChance)) {
      scaleAmounts(amounts, 2);
    }
    const heftChance = caster.sheet.get('heftBlowChance', baseTags, extra);
    if (heftChance > 0 && chance(heftChance)) {
      const pool = Math.max(0, caster.life) + Math.max(0, caster.endurance) + Math.max(0, caster.es);
      const bonus = pool * caster.sheet.get('heftBlowScale', baseTags, extra);
      if (bonus > 0) {
        const cur = sumAmounts(amounts);
        if (cur > 0) {
          scaleAmounts(amounts, (cur + bonus) / cur);
        }
      }
    }
  }
  finalizeHitElements(caster, inst, ctx, amounts, damageElement);
  return {
    amounts, crit, tags: damageElement ? withExtraSkillTag(baseTags, damageElement) : baseTags, sourceName: def.name, skillId: def.id, extra,
    rollT: rollWeight > 0 ? rollAcc / rollWeight : undefined,
  };
}

/** One damage type's resolved spread, before any target-side defense. */
export interface DamageBand { lo: number; hi: number }

/** What a skill hits for RIGHT NOW, read off the live sheet: the same fold
 *  the roller runs, resolved at each range's floor and ceiling instead of
 *  at the dice. Crit rides alongside as its own odds rather than baked in,
 *  because a tooltip that silently averages the crit in is the kind of
 *  number a player cannot reconcile with what they see on screen. */
export interface SkillDamagePreview {
  /** Per damage type, post-conversion, pre-mitigation. */
  bands: Partial<Record<DamageType, DamageBand>>;
  total: DamageBand;
  critChance: number;
  critMulti: number;
}

/**
 * THE PREVIEW READ (engine/skillPreview.ts's damage half; probe
 * balance/probe_skillpreview.ts pins every rolled hit inside this band).
 * Never rolls, never touches the rng — safe to call from a hover, a HUD
 * sweep, or the sim, as often as a panel likes.
 */
/** Shared cost-as-damage flat bonus (Mana Feeder / Blood Toll equivalents),
 *  read identically by World.executeSkill and skillPreview.ts. */
export function skillCostFlatBonus(
  caster: Actor, inst: SkillInstance, paidCost: { mana: number; life: number },
): Partial<Record<DamageType, number>> | undefined {
  const tags = skillContextTags(inst);
  const extra = instanceMods(inst);
  const perMana = caster.sheet.get('costDamage_mana', tags, extra);
  const perLife = caster.sheet.get('costDamage_life', tags, extra);
  const total = (paidCost.mana * perMana + paidCost.life * perLife)
    * (inst.def.addedEffectiveness ?? 1);
  if (total <= 0) return undefined;
  const out: Partial<Record<DamageType, number>> = {};
  const entries = Object.entries(inst.def.baseDamage ?? {}) as [DamageType, [number, number]][];
  let mass = 0;
  for (const [, r] of entries) mass += (r[0] + r[1]) / 2;
  if (mass > 0) {
    for (const [k, r] of entries) {
      out[k] = (out[k] ?? 0) + total * ((r[0] + r[1]) / 2 / mass);
    }
  } else {
    const elem = (['fire', 'cold', 'lightning', 'chaos'] as const).find(t => inst.def.tags.includes(t)) ?? 'physical';
    out[elem] = total;
  }
  return out;
}

/** Apply a field's elemental override before taxing the final lightning portion. */
function finalizeHitElements(caster: Actor, inst: SkillInstance, ctx: DamageContext, amounts: Partial<Record<DamageType, number>>, element = inst.fieldElement): void {
  if (element) {
    const total = sumAmounts(amounts);
    for (const type of DAMAGE_TYPES) delete amounts[type];
    amounts[element] = total;
  }
  if (inst.prismComponent) for (const type of DAMAGE_TYPES) {
    if (type !== inst.prismComponent) delete amounts[type];
  }
  if (amounts.lightning && socketSpec(inst, 'lightningWard')) {
    amounts.lightning *= caster.sheet.get('lightningWardPenalty', ctx.baseTags, ctx.extra);
  }
}

export function skillDamageBands(
  caster: Actor, inst: SkillInstance,
  flatBonus?: Partial<Record<DamageType, number>>,
): SkillDamagePreview {
  const ctx = damageContext(caster, inst);
  const loAmounts = foldSkillDamage(caster, inst, ctx, (lo) => lo, flatBonus);
  const hiAmounts = foldSkillDamage(caster, inst, ctx, (_lo, hi) => hi, flatBonus);
  finalizeHitElements(caster, inst, ctx, loAmounts);
  finalizeHitElements(caster, inst, ctx, hiAmounts);
  const bands: Partial<Record<DamageType, DamageBand>> = {};
  const total: DamageBand = { lo: 0, hi: 0 };
  for (const type of DAMAGE_TYPES) {
    const lo = loAmounts[type] ?? 0;
    const hi = hiAmounts[type] ?? 0;
    if (lo <= 0 && hi <= 0) continue;
    bands[type] = { lo, hi };
    total.lo += lo;
    total.hi += hi;
  }
  return {
    bands, total,
    critChance: caster.sheet.get('critChance', ctx.baseTags, ctx.extra),
    critMulti: caster.sheet.get('critMulti', ctx.baseTags, ctx.extra),
  };
}

export interface WoundPools {
  /** Present only for journaled heroes when the defense step could be observed. */
  readings?: DefenseReading[];
  /** Wound after the remaining hit modifiers, before block and the shared pools. */
  beforePools?: number;
  /** Actual shield pool points stripped (Glass Cage + Ward + Absorb + Energy Shield). */
  shieldDealt?: number;
  manaPaid?: number;
  deferred?: number;
}

export interface HitResult extends WoundPools {
  /** Incoming composition after defender conversion, before resistances/pools. */
  receivedAmounts?: Partial<Record<DamageType, number>>;
  /** Post-armor/post-resistance per-type wound proportions for damage-number coloring. */
  mitigatedAmounts?: Partial<Record<DamageType, number>>;
  evaded: boolean;
  immune: boolean;
  /** Met by the passive blockChance stat — the guard ate the wound up to
   *  its VALUE; `total` carries whatever seeped past (0 = blocked cold). */
  blocked: boolean;
  /** Actual mitigated wound stopped by the passive guard, excluding seep. */
  blockedAmount?: number;
  leydenCounter?: boolean;
  total: number;
  crit: boolean;
  /** THE PLY FABRIC ate this hit whole — one ply tore, no life moved
   *  (engine/plies.ts; the world reads it for feedback, never for math). */
  plyEaten?: boolean;
  /** This hit SHATTERED the target's poise bar (the world prints it). */
  poiseBroke?: boolean;
  /** This hit EXECUTED via the attacker's cullThreshold (the culled cue shows it). */
  culled?: boolean;
  /** This hit's life cut was FLATTENED by the victim's hitCap stat — the
   *  world shows a flattened impact, so a capped blow never masquerades as full work. */
  clamped?: boolean;
  /** True when the incoming hit struck the victim's Insight or Poise gauge (for Razor Clarity thorns reflect). */
  gaugeStruck?: boolean;
}

const RES_STAT: Record<DamageType, string | null> = {
  physical: null,
  fire: 'fireRes',
  cold: 'coldRes',
  lightning: 'lightningRes',
  chaos: 'chaosRes',
};

const RES_MAX_STAT: Record<DamageType, string | null> = {
  physical: null,
  fire: 'fireResMax',
  cold: 'coldResMax',
  lightning: 'lightningResMax',
  chaos: 'chaosResMax',
};

const PEN_STAT: Record<DamageType, string> = {
  physical: 'physicalPen',
  fire: 'firePen',
  cold: 'coldPen',
  lightning: 'lightningPen',
  chaos: 'chaosPen',
};

/**
 * The EFFECTIVE resistance against a damage type: the raw (uncapped,
 * overcap-friendly) resistance stat, clamped by the per-element SOFT-CAP
 * stat (<elem>ResMax, base 75%, investable), itself ceilinged by the
 * absolute hard cap — so no entity ever becomes immune to a damage type.
 * THE one read every consumer goes through (mitigation, UI, world effects).
 *
 * With an attacker present, their tag-filtered PENETRATION applies AFTER
 * the caps (pen digs below the cap, floored at cfg.resistance.floor) —
 * the counter to resistance stacking that never re-opens immunity.
 */
export function resistValue(
  target: Actor, type: DamageType,
  pen?: { attacker: Actor; tags?: Set<SkillTag>; extra?: Modifier[]; resistanceZero?: DamageType },
): number {
  const stat = RES_STAT[type];
  if (!stat) return 0;
  const cap = Math.min(target.sheet.get(RES_MAX_STAT[type]!), DEFENSE_CFG.resistance.hardCap);
  let res = pen?.resistanceZero === type
    ? Math.max(DEFENSE_CFG.resistance.floor, target.sheet.reductionsFromZero(stat))
    : Math.min(target.sheet.get(stat), cap);
  if (pen) {
    const p = pen.attacker.sheet.get(PEN_STAT[type], pen.tags, pen.extra);
    if (p > 0) res = Math.max(DEFENSE_CFG.resistance.floor, res - p);
  }
  return res;
}

/** Attacker context threaded into mitigation so victim pools can honour
 *  attacker-side stats (poiseDamage) — absent for caster-less sources. */
export interface MitigateOpts {
  resistanceZero?: DamageType;
  armorDamageFloor?: number;
  attacker?: Actor;
  tags?: Set<SkillTag>;
  extra?: Modifier[];
  /** True when the incoming hit is a critical strike (for critIgnoreRes). */
  crit?: boolean;
  /** Out-params: poiseBroke when this bundle broke the victim's poise;
   *  clamped when the victim's hitCap flattened the life cut. */
  out?: {
    poiseBroke?: boolean;
    clamped?: boolean;
    gaugeStruck?: boolean;
    receivedAmounts?: Partial<Record<DamageType, number>>;
    mitigatedAmounts?: Partial<Record<DamageType, number>>;
  } & WoundPools;
}

/**
 * Defender-side mitigation for a typed damage bundle: armor (physical),
 * capped resistances (elements), the damage-taken multiplier, then INSIGHT
 * (the momentum-fed avoidance pool), POISE (the break-bar), the ledger skim,
 * and the soak chain (ward / absorption / energy / mana shields). Returns the
 * LIFE damage that lands — the caller subtracts it from target.life. Shared
 * by applyHit AND caster-less area damage (death-bursts, environmental
 * blasts) so EVERY source is mitigated identically — there is no "true damage".
 *
 * Internally TWO halves composed in order: mitigateWound (pure — sizes the
 * wound) then mitigatePools (mutating — the pools pay). The passive block's
 * guard needs the halves separately: it prices the wound BEFORE any pool
 * spends, so a cold block stays a true refusal (see applyHitCore).
 */
export function mitigateTyped(
  target: Actor, amounts: Partial<Record<DamageType, number>>,
  opts?: MitigateOpts,
): number {
  // Stat-granted damageImmunity also protects direct typed hazards/bursts
  // that do not enter applyHit; no defense pool is spent during shelter.
  if (target.frameCharging || target.sheet.get('damageImmunity') > 0) return 0;
  return mitigatePools(target, mitigateWound(target, amounts, opts), opts);
}

/** A typed hazard paying normal life defenses, with the same receipt as a rolled hit. */
export function landTypedDamage(target: Actor, amounts: Partial<Record<DamageType, number>>,
  opts: MitigateOpts | undefined, cause: WoundCause | undefined): number {
  const before = target.life;
  const out: WoundPools | undefined = target.woundHistory ? {} : undefined;
  const landed = mitigateTyped(target, amounts, out ? { ...opts, out } : opts);
  if (landed > 0) landLifeDamage(target, landed, undefined, null);
  target.woundHistory?.record(before, target.life, cause ?? { effect: 'Indirect damage' }, out);
  return landed;
}

/** Pure ailment basis: calculate the landed wound with one resistance treated
 * as zero before reductions. Never spends shields or lands a second hit. */
export function ailmentWoundBasis(target: Actor, amounts: Partial<Record<DamageType, number>>,
  attacker: Actor, tags: Set<SkillTag>, extra: Modifier[], resistanceZero?: DamageType): number {
  return mitigateWound(target, amounts, { attacker, tags, extra, resistanceZero });
}

/** The PURE half of mitigation: armor/resists per type, the slayer lane,
 * and damage taken, before defensive pools pay. Safe for previews. */
function mitigateWound(
  target: Actor, amounts: Partial<Record<DamageType, number>>,
  opts?: MitigateOpts,
): number {
  amounts = receiveDamageAs(target, amounts);
  if (opts?.out) opts.out.receivedAmounts = amounts;
  const pen = opts?.attacker
    ? { attacker: opts.attacker, tags: opts.tags, extra: opts.extra, resistanceZero: opts.resistanceZero } : undefined;
  const ignoreElemRes = !!(opts?.crit && pen && pen.attacker.sheet.get('critIgnoreRes', pen.tags, pen.extra) >= 0.5);
  const elemArmorFrac = target.sheet.get('armorAppliesToElemental');
  const taggedTaken = target.sheet.hasTaggedMods('damageTaken');
  let poisonMeltStacks = 0;
  if (target.poisonMeltPerStack > 0) {
    const ps = target.statuses.find(s => s.id === 'poison' && s.stacks > 0);
    if (ps) poisonMeltStacks = Math.min(15, ps.stacks);
  }
  let total = 0;
  const typedWound: Partial<Record<DamageType, number>> | undefined = opts?.out ? {} : undefined;
  const readings: DefenseReading[] | undefined = opts?.out && target.woundHistory ? [] : undefined;
  for (const k in amounts) {
    const type = k as DamageType;
    let dmg = amounts[type];
    if (dmg === undefined || dmg <= 0) continue;
    const incoming = dmg;
    if (type === 'physical') {
      // PoE-shaped armor: hyperbolic, UNCAPPED — small hits bounce off high
      // armor, huge hits punch through proportionally. Self-limiting (< 100%),
      // so no clamp ever flattens investment (DEFENSE_CFG.armor). The
      // attacker's armorPen shears a fraction of the plate off first.
      let armor = target.sheet.get('armor');
      if (target.squadMode && target.squadAllies > 0) armor *= 1 + 0.06 * target.squadAllies;
      if (target.rivenStacks > 0) armor *= Math.max(0.2, 1 - target.rivenStacks * 0.04);
      if (poisonMeltStacks > 0) armor *= Math.max(0.25, 1 - poisonMeltStacks * target.poisonMeltPerStack);
      if (target.plasmaShredLeft > 0) armor *= 0.85;
      if (pen) armor *= 1 - pen.attacker.sheet.get('armorPen', pen.tags, pen.extra);
      dmg *= Math.max(opts?.armorDamageFloor ?? 0, pen?.attacker.sheet.get('armorDamageFloor', pen.tags, pen.extra) ?? 0,
        DEFENSE_CFG.armor.k * dmg / (Math.max(0, armor) + DEFENSE_CFG.armor.k * dmg));
      if (poisonMeltStacks > 0) dmg *= 1 + poisonMeltStacks * target.poisonMeltPerStack * 0.375;
    } else {
      const isElem = type === 'fire' || type === 'cold' || type === 'lightning';
      if (!(ignoreElemRes && isElem)) {
        let effRes = resistValue(target, type, pen);
        if (target.rivenStacks > 0 && pen) {
          const rp = pen.attacker.sheet.get('rivenPower', pen.tags, pen.extra);
          if (rp > 0) effRes -= target.rivenStacks * rp;
        }
        if (type === 'chaos' && poisonMeltStacks > 0) {
          effRes -= poisonMeltStacks * target.poisonMeltPerStack * 0.375;
        }
        if (target.plasmaShredLeft > 0) effRes -= 0.15;
        dmg *= 1 - effRes;
      }
      if (isElem && elemArmorFrac > 0) {
        let armor = target.sheet.get('armor') * elemArmorFrac;
        if (target.squadMode && target.squadAllies > 0) armor *= 1 + 0.06 * target.squadAllies;
        if (pen) armor *= 1 - pen.attacker.sheet.get('armorPen', pen.tags, pen.extra);
        dmg *= DEFENSE_CFG.armor.k * dmg / (Math.max(0, armor) + DEFENSE_CFG.armor.k * dmg);
      }
    }
    const through = Math.max(0, dmg);
    if (taggedTaken) {
      let takenTags: ReadonlySet<SkillTag>;
      if (!opts?.tags) {
        takenTags = SINGLE_DAMAGE_TAG_SET[type];
      } else {
        takenTags = withExtraSkillTag(opts.tags, type);
      }
      dmg *= target.sheet.get('damageTaken', takenTags);
    }
    readings?.push({ type, incoming, through, weight: Math.max(0, dmg) });
    if (typedWound && dmg > 0) typedWound[type] = dmg;
    total += dmg;
  }
  const preGlobalTotal = total;
  // THE SLAYER LANE (stats.ts): attacker-side punch-up MORE multipliers,
  // armed by what the victim is relative to the attacker — level above,
  // far heavier (the mass fabric's own read), or empowered rarity. Read
  // tag-queried like every attacker stat here, so "overmatch with axes"
  // stays a filter; base 0 ⇒ the whole block is a no-op until invested.
  if (total > 0 && opts?.attacker) {
    const atk = opts.attacker;
    if (target.level > atk.level) {
      const v = atk.sheet.get('overmatch', opts.tags, opts.extra);
      if (v > 0) total *= 1 + v;
    }
    const gb = atk.sheet.get('giantsbane', opts.tags, opts.extra);
    if (gb > 0 && target.effectiveWeight() >= atk.effectiveWeight() * SLAYER_CFG.giantsbaneRatio) {
      total *= 1 + gb;
    }
    if (target.rarity && SLAYER_CFG.regicideRarities.includes(target.rarity)) {
      const v = atk.sheet.get('regicide', opts.tags, opts.extra);
      if (v > 0) total *= 1 + v;
    }
    // The limb-hunter's axis: the victim IS an anchored composite part
    // (Actor.partLink) — the pavise board, the censer, the mounted archer.
    // Same lane law as the three above: base 0, folded here and only here.
    if (target.partLink) {
      const v = atk.sheet.get('limbreaver', opts.tags, opts.extra);
      if (v > 0) total *= 1 + v;
    }
    // The siege axis: the victim is a ROOTED body (Actor.stationary —
    // minted from a def that cannot walk: engines, spawner objects, idols,
    // planted totems). Same lane law: base 0, folded here and only here.
    if (target.stationary) {
      const v = atk.sheet.get('siegebreaker', opts.tags, opts.extra);
      if (v > 0) total *= 1 + v;
    }
    // THE SPENT axis (engine/reserves.ts): the victim has run its own
    // reservoir dry — a bellows mid-vent, a wick burned down. The first
    // axis in the lane keyed off a state the victim ENTERS AND LEAVES, so
    // it prices PATIENCE rather than a matchup. Same lane law: base 0,
    // folded here and only here, read off the one `spent` boolean the
    // tell fabric also draws (punished == advertised).
    if (target.spent) {
      const v = atk.sheet.get('spentbane', opts.tags, opts.extra);
      if (v > 0) total *= 1 + v;
    }
    // THE UPROOTED axis (engine/rooted.ts): the victim's power depends on
    // ground it is not currently standing on. Armed by DISPLACEMENT (the
    // mass fabric's shoves) or by DENIAL (kill the heart, the membrane
    // recoils, the whole court steps off at once). Bodies that wear no
    // rooted spec never arm it — rootedHeld is false on all of them, so
    // the claim check, not the flag, is what gates.
    if (target.rootedSpec && !target.rootedHeld) {
      const v = atk.sheet.get('uprooter', opts.tags, opts.extra);
      if (v > 0) total *= 1 + v;
    }
    // THE WARDED axis (engine/pack.ts): the victim stands in a living
    // warden's favor — the exact bond the pack layer DRAWS a line for.
    // Punished == advertised, in the strongest sense the lane has: the
    // condition is not merely visible on the victim, it is visible as a
    // rope running to the body you could kill instead. Two answers, one
    // read. Same lane law: base 0, folded here and only here, off the one
    // flag the bond scan sets.
    if (target.bondHeld) {
      const v = atk.sheet.get('bondbreaker', opts.tags, opts.extra);
      if (v > 0) total *= 1 + v;
    }
    // THE FALTERING axis (engine/pack.ts): the victim's nerve has frayed
    // past the threshold — wounds, odds, or a captain you already dropped.
    // Read off the SAME aiNerve the craven's collapsing posture draws, so
    // the window is announced by the body wearing it and priced here.
    if (target.aiNerve < SLAYER_CFG.quailAt) {
      const v = atk.sheet.get('quailbane', opts.tags, opts.extra);
      if (v > 0) total *= 1 + v;
    }
    const farShot = atk.sheet.get('farShotDamage', opts.tags, opts.extra);
    if (farShot > 0) {
      const d = Math.hypot(target.pos.x - atk.pos.x, target.pos.y - atk.pos.y);
      const t = Math.max(0, Math.min(1, (d - 140) / 320));
      if (t > 0) total *= 1 + farShot * t;
    }
  }
  total *= (taggedTaken ? 1 : target.sheet.get('damageTaken')) * (1 + weakPointBonus(target));
  if (total > 0) {
    const fdr = target.sheet.get('flatHitReduction', opts?.tags);
    if (fdr > 0) total = Math.max(0, total - fdr);
  }
  // DEFENSIVE PHALANX (squadMode): coordinated squad cohesion cuts hit damage by 3% per nearby squadmate (up to 4).
  if (total > 0 && target.squadMode && target.squadAllies > 0) {
    total *= Math.max(0.7, 1 - 0.03 * target.squadAllies);
  }
  if (readings?.length && opts?.out) {
    opts.out.readings = readings;
    opts.out.beforePools = total;
  }
  if (typedWound && opts?.out && preGlobalTotal > 0 && total > 0) {
    const scale = total / preGlobalTotal;
    for (const k of Object.keys(typedWound) as DamageType[]) {
      typedWound[k] = typedWound[k]! * scale;
    }
    opts.out.mitigatedAmounts = typedWound;
  }
  return total;
}

/** The MUTATING half of mitigation: graze deflection, insight, poise, endurance,
 *  the ledger skim, the soak chain, and the hit ceiling — the pools that PAY,
 *  spending victim state as they go. One call per wound that actually presses
 *  through a defense (the whole hit, or the block's seeping excess). */
function mitigatePools(
  target: Actor, total: number, opts?: MitigateOpts,
): number {
  // CRYSTALLINE BASTION (fullEsDR): take less hit damage while Energy Shield >= 75% max.
  if (total > 0) {
    const maxEs = target.maxEs();
    if (maxEs > 0 && target.es >= maxEs * 0.75) {
      const fes = target.sheet.get('fullEsDR', opts?.tags);
      if (fes > 0) total *= Math.max(0.25, 1 - fes);
    }
  }
  // GLANCING / GRAZE DEFLECTION (grazeChance / grazeMitigation / grazeWard):
  // works on any landed hit (attacks, spells, areas), cutting damage before
  // pools spend and awarding Ward from prevented damage AFTER soak completes.
  let grazeWardGain = 0;
  if (total > 0) {
    const gc = target.sheet.get('grazeChance', opts?.tags);
    if (gc > 0 && chance(gc)) {
      const gm = target.sheet.get('grazeMitigation', opts?.tags);
      const saved = total * gm;
      total -= saved;
      const gw = target.sheet.get('grazeWard', opts?.tags);
      if (gw > 0 && saved > 0) grazeWardGain = saved * gw;
    }
  }
  // SPELL-SPONGE HIT ABSORPTION (spongeMitigation — engine/leyden.ts):
  // shaves a slice of incoming non-friendly hit damage before pool soak, grants
  // dielectric Ward, and queues a Leyden Charge + elemental attunement receipt.
  let spongeWardGain = 0;
  if (total > 0 && (!opts?.attacker || opts.attacker.team !== target.team)) {
    const sm = Math.min(0.45, Math.max(0, target.sheet.get('spongeMitigation', opts?.tags)));
    if (sm > 0) {
      const sponged = total * sm;
      if (sponged > 0) {
        total -= sponged;
        spongeWardGain = sponged * 0.25;
        const srcAmounts = opts?.out?.mitigatedAmounts ?? opts?.out?.receivedAmounts;
        target.leydenSpongePending = {
          sponged,
          element: resolveDominantLeydenElement(srcAmounts, 'lightning'),
          attacker: opts?.attacker,
        };
      }
    }
  }
  // CARAPACE INTEGRATION (blockIntegratePower): banked Block Charges automatically blunt incoming hits, grant Ward, and queue physical reflection.
  if (total > 0 && target.blockCharges > 0) {
    const bip = target.sheet.get('blockIntegratePower');
    if (bip > 0) {
      target.blockCharges = Math.max(0, target.blockCharges - 1);
      target.refreshConditions();
      const cut = Math.min(0.65, 0.35 * Math.min(1.5, bip));
      const saved = total * cut;
      total -= saved;
      target.gainWard((20 + 3 * target.level) * bip);
      if (opts?.attacker && !opts.attacker.dead) {
        target.blockReflectPending = { attacker: opts.attacker, damage: saved * 0.40 };
      }
    }
  }
  // INSIGHT (the Charisma pool): read the blow coming and slip the brunt —
  // up to insightDR × momentum of the damage is avoided by SPENDING the
  // pool (insightEfficiency damage per point). Momentum is 1 on the move
  // and tapers after stopping, so the protection is a rhythm, not a wall.
  const provMult = (opts?.attacker && target.statuses.some(s => s.id === 'taunted' && s.stacks > 0))
    ? (1 + Math.max(0, opts.attacker.sheet.get('provocationShieldMore', opts.tags, opts.extra)))
    : 1;
  if (total > 0 && target.insight > 0) {
    const momentum = target.insightMomentum();
    if (momentum > 0) {
      const pierce = opts?.attacker
        ? Math.min(1, opts.attacker.sheet.get('insightPen', opts.tags, opts.extra)) : 0;
      const eff = target.sheet.get('insightEfficiency');
      const want = total * target.sheet.get('insightDR') * momentum * (1 - pierce);
      const avoided = Math.min(want, (target.insight * eff) / provMult);
      if (avoided > 0) {
        target.insight = Math.max(0, target.insight - (avoided * provMult) / eff);
        total -= avoided;
        if (opts?.out) opts.out.gaugeStruck = true;
      }
    }
  }
  // POISE (the Fortitude bar): while unbroken its reduction WEARS WITH THE
  // BAR — full at a full bar, easing toward drFloor × DR at a sliver
  // (DEFENSE_CFG.poise.drFloor), so the protection erodes readably instead
  // of vanishing in one cliff. Every hit CHIPS it (drain honours the
  // attacker's poiseDamage stat); the break is still the moment worth
  // building around, both ways.
  const maxPoise = target.maxPoise();
  if (total > 0 && maxPoise > 0) {
    if (target.poise > 0 && !target.poiseBroken) {
      const f = DEFENSE_CFG.poise.drFloor;
      const wear = f + (1 - f) * Math.min(1, target.poise / maxPoise);
      total *= 1 - target.sheet.get('poiseDR') * wear;
    }
    let mult = opts?.attacker
      ? opts.attacker.sheet.get('poiseDamage', opts.tags, opts.extra) : 1;
    mult *= provMult;
    if (opts?.attacker && target.casting && opts.attacker.sheet.get('countermelodyMore', opts.tags, opts.extra) > 0) {
      mult *= 1.35;
    }
    if (opts?.attacker?.exertedPoiseActive) {
      mult *= 1.40;
    }
    // CRYO-EXECUTION (hypothermiaPower): +40% increased Cold poise damage against Chilled enemies.
    if (opts?.attacker && opts.tags?.has('cold') && target.statuses.some(s => s.id === 'chill' && s.stacks > 0)
      && opts.attacker.sheet.get('hypothermiaPower', opts.tags, opts.extra) > 0) {
      mult *= 1.40;
    }
    const drain = (total * DEFENSE_CFG.poise.drainRatio + DEFENSE_CFG.poise.drainFlat) * mult;
    if (drain > 0 && target.poise > 0 && !target.poiseBroken && opts?.out) opts.out.gaugeStruck = true;
    if (target.damagePoise(drain, opts?.attacker, opts?.tags, opts?.extra) && opts?.out) {
      opts.out.poiseBroke = true;
    }
  }
  // ENDURANCE (the break-less wall): while ANY of the pool holds, its flat
  // reduction applies and the pool SPENDS what it prevents — no wear curve,
  // no break status; present = protected, empty = nothing (the deliberate
  // contrast with poise). Innermost of the three pools: the deep reserve.
  if (total > 0 && target.endurance > 0) {
    const prevented = Math.min(
      total * target.sheet.get('enduranceDR'),
      target.endurance / (DEFENSE_CFG.endurance.spendRatio * provMult));
    if (prevented > 0) {
      total -= prevented;
      target.endurance = Math.max(0, target.endurance - prevented * DEFENSE_CFG.endurance.spendRatio * provMult);
      target.enduranceDelay = target.sheet.get('enduranceRegenDelay');
    }
  }
  // THE LEDGER, damage lane (Arrears): a slice of every mitigated hit is
  // NOT taken now — it BANKS on the toggle's account (settled at the
  // lapse). Skimmed before the soak chain so ward/ES defer their share
  // too; DoT ticks never pass through here (already time-spread).
  for (const aura of target.activeAuras.values()) {
    const dv = aura.inst.def.delivery;
    const led = dv.type === 'aura' ? dv.ledger : undefined;
    if (!led || led.source !== 'damageTaken' || !aura.ledger || total <= 0) continue;
    const room = target.ledgerCap(led) - aura.ledger.balance;
    const skim = Math.max(0, Math.min(total * Math.min(1, led.rate), room));
    aura.ledger.balance += skim;
    total -= skim;
  }
  let landed = soakDamage(target, total, {
    ...(opts?.attacker ? { pen: { attacker: opts.attacker, tags: opts.tags, extra: opts.extra } } : {}),
    provMult,
    out: opts?.out,
  });
  // THE HIT CEILING (hitCap): a per-hit cap on the LIFE damage any single
  // mitigated packet may land — applied HERE, after the whole ladder, so
  // every hit that reaches life passes under it: applyHit swings and the
  // caster-less area lane (death-bursts, doodad lashes, minion beams)
  // alike. DoT ticks never enter mitigateTyped (applyDotCore soaks
  // directly), so attrition keeps full work by construction — the cap is
  // a defense TEXTURE with a counter-build, never an immunity. Poise and
  // the pools above still drained in full: only the life cut flattens.
  if (landed > 0) {
    const cap = target.sheet.get('hitCap');
    if (cap > 0 && landed > cap) {
      landed = cap;
      if (opts?.out) opts.out.clamped = true;
    }
    // STONE THRESHOLD (burstStaggerPct): diverts a share of landed hit damage
    // exceeding 30% of max life into Stagger over STAGGER_WINDOW — applied
    // AFTER hitCap so it composes strictly beneficially with The Tolling Frame.
    const bsp = target.sheet.get('burstStaggerPct');
    if (bsp > 0) {
      const thresh = target.maxLife() * 0.30;
      if (landed > thresh) {
        const diverted = (landed - thresh) * Math.min(0.9, bsp);
        target.staggerDamage(diverted);
        landed -= diverted;
      }
    }
    // BRACED CADENCE (utilityNextStagger): armed by non-spammable Warcry/Guard/Cooldown arts to stagger a share of the next hit.
    if (target.bracedStaggerLeft > 0 && landed > 0) {
      const uns = target.sheet.get('utilityNextStagger');
      if (uns > 0) {
        const diverted = landed * Math.min(0.85, uns);
        target.staggerDamage(diverted);
        landed -= diverted;
        target.bracedStaggerLeft = 0;
      }
    }
  }
  if (grazeWardGain + spongeWardGain > 0) target.gainWard(grazeWardGain + spongeWardGain);
  return landed;
}

/** THE PLY GATE (engine/plies.ts), shared by the landed path and the block
 *  seep: a plied body EATS a landing wound whole — magnitude-blind, one ply
 *  (+ the attacker's plyRend, tag-queried) tears, NO life moves; sub-floor
 *  tickles thud (they tear nothing and wound nothing while plies remain).
 *  The last tear stamps the spec's 'worn open' status. Returns whether the
 *  plies ate the wound — the caller skips its life cut when they did. */
function plyEats(attacker: Actor, target: Actor, total: number, packet: DamagePacket): boolean {
  if (target.plies <= 0) return false;
  if (total >= plyFloorOf(target)) {
    const rend = Math.max(0, Math.floor(
      attacker.sheet.get('plyRend', packet.tags, packet.extra)));
    target.plies = Math.max(0, target.plies - 1 - rend);
    target.assaultPlyBreak?.(attacker);
    if (target.plies === 0 && target.plySpec?.spentStatus) {
      target.applyStatus(target.plySpec.spentStatus, 0, 1, 'plies');
    }
  }
  return true;
}

/**
 * THE LAST GASP (the talent fabric's cheat-death lane — stats lastGasp /
 * lastGaspLife / lastGaspCooldown, docs/engine/talents.md): the ONE seam a
 * life-pool wound passes through on its way to zero. A blow that would empty
 * the pool instead leaves the bearer at lastGaspLife of maximum, at lastGasp
 * chance, no more than once per lastGaspCooldown seconds (Actor.lastGaspCd,
 * ticked in updateTimers). The gasp raises a transient (Actor.gasped) the
 * world turns into the 'lastGasp' proc trigger — what answers the gasp is
 * data on the sheet. Both damage seams (hits, DoT ticks) land through here;
 * costs, sacrifices and scripted falls never do — those are not wounds.
 * Returns the life actually removed.
 */
export function landLifeDamage(target: Actor, total: number, event?: LifeWoundEvent, cause?: WoundCause | null): number {
  if (target.frameCharging || target.sheet.get('damageImmunity') > 0) return 0;
  if (target.lifeDamageInterceptors !== undefined && target.lifeDamageInterceptors.size > 0) {
    for (const intercept of target.lifeDamageInterceptors.values()) {
      const before = total;
      total = Math.max(0, intercept(total, event));
      if (event) event.intercepted += Math.max(0, before - total);
    }
  }
  if (total <= 0) return 0;
  // BASTION MITIGATION (Last Epoch Endurance Threshold shape): the portion of
  // any Life wound landing below maxLife * lowLifeLine() is reduced by
  // bastionMitigation — splitting threshold-crossing hits proportionally.
  if (!event?.packet?.resourceHit && target.life > 0) {
    const bm = target.sheet.get('bastionMitigation');
    if (bm > 0) {
      const thresh = target.maxLife() * target.lowLifeLine();
      if (thresh > 0 && target.life - total < thresh) {
        const above = Math.max(0, target.life - thresh);
        const below = Math.max(0, total - above);
        const reduced = below * Math.min(0.6, bm);
        total = above + (below - reduced);
        if (reduced >= 0.5) target.bastionBracePending = true;
      }
    }
  }
  if (total >= target.life && target.life > 0 && !target.dead && !target.invulnerable
    && target.lastGaspCd <= 0) {
    const gasp = target.sheet.get('lastGasp');
    if (gasp > 0 && chance(gasp)) {
      const stood = Math.max(1, target.maxLife() * target.sheet.get('lastGaspLife'));
      const removed = Math.max(0, target.life - stood);
      if (!event && cause !== null) target.woundHistory?.record(target.life, stood, cause ?? { effect: 'Indirect damage' });
      target.life = stood;
      target.lastGaspCd = target.sheet.get('lastGaspCooldown');
      target.lastGaspSpan = target.lastGaspCd;
      target.gasped = true;
      if (removed > 0) target.addWoundStack(1);
      return removed;
    }
  }
  const before = target.life;
  target.life -= total;
  if (!event && cause !== null) target.woundHistory?.record(before, target.life, cause ?? { effect: 'Indirect damage' });
  target.addWoundStack(1);
  return total;
}

/** Apply a rolled packet to a defender. Returns what actually landed. */
export function applyHit(attacker: Actor, target: Actor, packet: DamagePacket): HitResult {
  const before = target.life;
  const receipt: (NonNullable<MitigateOpts['out']> & { blockedAmount?: number }) | undefined = target.woundHistory ? {} : undefined;
  const result = applyHitCore(attacker, target, packet, receipt);
  if (receipt && target.woundHistory && (before > target.life || receipt.readings?.length || result.blockedAmount || receipt.shieldDealt || receipt.manaPaid || receipt.deferred)) {
    receipt.blockedAmount = result.blockedAmount;
    const amounts = receipt.mitigatedAmounts ?? receipt.receivedAmounts ?? packet.amounts;
    const type = dominantTypeOf(amounts);
    const others = DAMAGE_TYPES.filter(t => t !== type && (amounts[t] ?? 0) > 0);
    target.woundHistory.record(before, target.life, {
      effect: packet.sourceName, skillId: packet.skillId, source: attacker.name, type,
      mixed: others.length > 0, otherTypes: others.length ? others : undefined,
      crit: result.crit, culled: result.culled,
    }, receipt);
  }
  if (target.hitObservers !== undefined && target.hitObservers.size > 0) {
    for (const observer of target.hitObservers.values()) observer(attacker, packet, result);
  }
  SIM_TAP.current?.onHit?.(attacker, target, result, packet);
  return result;
}

/** The actual hit pipeline. applyHit is its thin observed wrapper, so the sim
 *  tap sees EVERY exit — evade, immunity, block, and the landed wound alike. */
function applyHitCore(attacker: Actor, target: Actor, packet: DamagePacket, receipt?: NonNullable<MitigateOpts['out']>): HitResult {
  if (packet.resourceHit) {
    const amount = Math.min(Math.max(0, target.life), sumAmounts(packet.amounts));
    target.life -= amount;
    return { evaded: false, immune: false, blocked: false, total: amount, crit: false };
  }
  // SEGMENT FABRIC: consume the collection-time contact latch up front —
  // whatever happens below (evade, block, land), the latch never goes
  // stale or misattributes a later, unrelated hit. Wound accounting and
  // the per-segment flash fire only where damage actually lands.
  const segHit = target.segHitPending;
  target.segHitPending = undefined;
  if (target.frameCharging || target.invulnerable || target.recentInvulnLeft > 0 || throngTravelProtected(target)) return { evaded: false, immune: true, blocked: false, total: 0, crit: false };
  // HIT IMMUNITY (Cerement's shroud): every incoming HIT — attack, spell,
  // projectile — is dodged outright while the stat holds. DoTs still tick
  // (applyDot never comes through here); the shroud's own price bleeds on.
  if (!packet.assaultGuaranteed && target.sheet.get('hitImmune') > 0) {
    return { evaded: true, immune: false, blocked: false, total: 0, crit: false };
  }
  // Area avoidance is bounded and resolves before plies/status payloads.
  // A connected area hit still lands in full; single-target hits and DoTs
  // never consult this lane. Zero avoids consuming a random draw.
  const areaAvoidance = packet.tags.has('aoe') ? target.sheet.get('areaAvoidance') : 0;
  if (!packet.assaultGuaranteed && areaAvoidance > 0 && chance(areaAvoidance)) {
    return { evaded: true, immune: false, blocked: false, total: 0, crit: false };
  }
  // Attacks can be evaded; spells always connect. Evasion runs on ENTROPY,
  // not independent rolls: each attack adds its chance-to-hit to the
  // victim's accumulator and only a crossing of 1 lands (then pays 1 back).
  // A high-evasion victim slips the OPENING burst of a window in
  // succession, then hits begin to trickle through on schedule — and a
  // near-certain hit can still be "dodged" once early, never forever.
  // The accumulator re-seeds randomly after windowReset unattacked seconds
  // (Actor.updateTimers ticks the freshness clock down).
  if (!packet.assaultGuaranteed && packet.tags.has('attack') && attacker.sheet.get('cannotMiss', packet.tags, packet.extra) < 0.5) {
    // WRAITH'S REFLEX (Slipstream guaranteed next-attack dodge within 1.5s of taking a hit).
    if (target.slipstreamDodgeLeft > 0) {
      target.slipstreamDodgeLeft = 0;
      return { evaded: true, immune: false, blocked: false, total: 0, crit: false };
    }
    const acc = attacker.sheet.get('accuracy', packet.tags);
    const ev = target.sheet.get('evasion');
    const hitChance = clamp(acc / (acc + ev * DEFENSE_CFG.evasion.weight),
      DEFENSE_CFG.evasion.minHitChance, 1);
    if (target.evadeWindow <= 0) target.evadeEntropy = rand(0, 1);
    target.evadeWindow = DEFENSE_CFG.evasion.windowReset;
    target.evadeEntropy += hitChance;
    if (target.evadeEntropy < 1) {
      return { evaded: true, immune: false, blocked: false, total: 0, crit: false };
    }
    target.evadeEntropy -= 1;
  }
  // PASSIVE BLOCK — THE GUARD LAW (the WoW-style block VALUE): a made
  // block (blockChance) GUARDS a finite amount, it never voids the world.
  // The wound is sized first through the PURE half of mitigation (armor/
  // resists/slayer/damageTaken — no pool touched, no state spent), then
  // the guard eats up to its value:
  //   guard = (block.guardBase + block.guardPerLevel × level + blockValue)
  //           × guardStrength                      (DEFENSE_CFG.block)
  // A wound the guard covers is blocked COLD — no life, no pool spend, no
  // poise chip: byte-identical to the classic full stop, so the shield
  // identity survives for every small and middling hit. A HEAVIER wound
  // SEEPS the excess: the residue alone rides the pools half (insight /
  // poise / endurance / ledger / soak / hitCap) and then the ply gate, so
  // a blocked haymaker always accomplishes something. blockPower caps the
  // stoppable FRACTION of the wound (base 1; under it, that fraction
  // leaks however wide the guard); blockValue is the flat investment lane
  // on top of the level floor; guardStrength scales every guard the
  // wearer raises — passive block and the raised stance speak one
  // vocabulary, so a 'guarding'-scoped grant widens both while the wall
  // is up. A block always stops the hit's EFFECTS (statuses, knockback),
  // cold or seeping. A held stance's own kit joins the block reads
  // (Actor.stanceRead) — Shieldwall Doctrine's 'guarding'-scoped
  // chance/value live on the guard instance, never on the sheet.
  const bsc = target.stanceRead();
  if (chance(target.sheet.get('blockChance', bsc?.tags as Set<SkillTag> | undefined, bsc?.extra))) {
    const out: NonNullable<MitigateOpts['out']> = receipt ?? {};
    const mo: MitigateOpts = { attacker, tags: packet.tags, extra: packet.extra, crit: packet.crit, out };
    const wound = mitigateWound(target, packet.amounts, mo);
    const guard = (DEFENSE_CFG.block.guardBase
      + DEFENSE_CFG.block.guardPerLevel * target.level
      + target.sheet.get('blockValue', bsc?.tags, bsc?.extra))
      * target.sheet.get('guardStrength', bsc?.tags, bsc?.extra);
    const stopped = Math.min(
      wound * target.sheet.get('blockPower', bsc?.tags, bsc?.extra), guard);
    let leaked = Math.max(0, wound - stopped);
    if (leaked > 0) {
      leaked = mitigatePools(target, leaked, mo);
      // The seep is a landing wound like any other: a plied body's ply
      // eats it whole — no life moves (the ply law holds through the
      // shield; the blow got past the rim, so the ply pays, not the bar).
      if (plyEats(attacker, target, leaked, packet)) {
        target.hitFlash = 0.12;
        target.hitFlashType = dominantTypeOf(packet.amounts);
        return { evaded: false, immune: false, blocked: true, blockedAmount: stopped, total: 0,
          crit: false, poiseBroke: out.poiseBroke, plyEaten: true,
          receivedAmounts: out.receivedAmounts, mitigatedAmounts: out.mitigatedAmounts };
      }
      const seep: LifeWoundEvent = { attacker, packet, intercepted: 0 };
      landLifeDamage(target, leaked, seep);
      leaked = Math.max(0, leaked - seep.intercepted);
      target.hitFlash = 0.1;
      target.hitFlashType = dominantTypeOf(packet.amounts);
      if (leaked > 0 && segHit !== undefined && segHit >= 0) {
        if (isAnatomySeg(segHit)) {
          recordAnatomyLobeHit(target, segHit, leaked);
        } else {
          stampSegFlash(target, segHit);
          if (feedWound(target, segHit, leaked)) (target.segTears ??= []).push(segHit);
        }
      }
      return { evaded: false, immune: false, blocked: true, blockedAmount: stopped, total: leaked,
        crit: false, poiseBroke: out.poiseBroke, clamped: out.clamped,
        receivedAmounts: out.receivedAmounts, mitigatedAmounts: out.mitigatedAmounts,
        shieldDealt: out.shieldDealt, manaPaid: out.manaPaid, deferred: out.deferred };
    }
    return { evaded: false, immune: false, blocked: true, blockedAmount: stopped, total: 0, crit: false };
  }

  // RIME-GLASS SHATTER (shatterCritMult): multiplies effective crit chance against Chilled targets.
  if (!packet.crit && target.statuses.some(s => s.id === 'chill' && s.stacks > 0)) {
    const sm = attacker.sheet.get('shatterCritMult', packet.tags, packet.extra);
    if (sm > 0) {
      const baseP = Math.max(0, Math.min(1, attacker.sheet.get('critChance', packet.tags, packet.extra)));
      if (baseP > 0 && baseP < 1) {
        const targetP = Math.min(1, baseP * (1 + sm));
        const upgradeP = (targetP - baseP) / (1 - baseP);
        if (upgradeP > 0 && chance(upgradeP)) {
          packet.crit = true;
          const multi = attacker.sheet.get('critMulti', packet.tags, packet.extra);
          scaleAmounts(packet.amounts, multi);
        }
      }
    }
  }

  // CRITICAL VULNERABILITY (critTakenBonus): defender-side additive crit chance
  // bonus (e.g. +2% per Critical Vulnerability stack), preserving exact unconditional
  // probability without consuming RNG when critTakenBonus === 0.
  if (!packet.crit) {
    const ctb = target.sheet.get('critTakenBonus');
    if (ctb > 0) {
      const baseP = Math.max(0, Math.min(1, attacker.sheet.get('critChance', packet.tags, packet.extra)));
      if (baseP < 1) {
        const targetP = Math.min(1, baseP + ctb);
        const upgradeP = (targetP - baseP) / (1 - baseP);
        if (upgradeP > 0 && chance(upgradeP)) {
          packet.crit = true;
          const multi = attacker.sheet.get('critMulti', packet.tags, packet.extra);
          scaleAmounts(packet.amounts, multi);
        }
      }
    }
  }

  // TRIADIC CHORD HARMONICS (chordPower / 'chord' gauge): alternating dominant
  // hit damage types climbs Resonance Notes (1 -> 2 -> 3); resolving a 3-note
  // Triad with chordPower detonates MORE damage + Ward & Mana sustain.
  if (!packet.redirected && !attacker.dead) {
    const cp = attacker.sheet.get('chordPower', packet.tags, packet.extra);
    if (cp > 0 || attacker.gaugeReferenced('chord')) {
      const dom = dominantTypeOf(packet.amounts);
      if (dom) {
        if (dom !== attacker.chordLastType) {
          attacker.chordLastType = dom;
          attacker.chordCount = Math.min(3, attacker.chordCount + 1);
          attacker.chordDecay = 6.0;
          if (attacker.chordCount >= 3 && cp > 0) {
            scaleAmounts(packet.amounts, 1 + cp);
            attacker.gainWard((12 + 2 * Math.max(1, attacker.level)) * cp);
            const mMax = attacker.availableMaxMana();
            if (mMax > 0) {
              attacker.mana = Math.min(mMax, attacker.mana + mMax * Math.min(0.25, 0.04 * cp));
              attacker.sampleTidalMana();
            }
            attacker.triadBurstPos = { x: target.pos.x, y: target.pos.y };
            attacker.chordCount = 1;
          }
        } else if (attacker.chordCount > 1) {
          attacker.chordCount -= 1;
          attacker.chordDecay = 6.0;
        }
        attacker.refreshConditions();
      }
    }
  }

  // CRIT AVOIDANCE (victim-side): a made roll downgrades the crit to a
  // normal hit — the multiplier is unwound with the attacker's own query,
  // so what lands is exactly the uncritical roll.
  if (packet.crit && chance(target.sheet.get('critAvoid'))) {
    const multi = attacker.sheet.get('critMulti', packet.tags, packet.extra);
    if (multi > 1) {
      divideAmounts(packet.amounts, multi);
    }
    packet.crit = false;
  }

  // DAMAGE VS AFFLICTED (the generated damageVs_<status> family): the
  // attacker's per-stack multiplier against whatever already rides the
  // victim — "8% increased damage per poison stack on the target" is one
  // modifier. Bounded by each status's own stack cap (the golden rule).
  let vsMult = 1;
  let distinctAilments = 0;
  let totalAilmentStacks = 0;
  let targetBleeding = false;
  for (let i = 0; i < target.statuses.length; i++) {
    const s = target.statuses[i];
    if (s.stacks > 0) {
      distinctAilments++;
      totalAilmentStacks += s.stacks;
      if (s.id === 'bleed') targetBleeding = true;
    }
    let vsStat = DAMAGE_VS_STAT[s.id];
    if (vsStat === undefined) DAMAGE_VS_STAT[s.id] = vsStat = 'damageVs_' + s.id;
    const v = attacker.sheet.get(vsStat, packet.tags, packet.extra);
    if (v !== 0) vsMult *= 1 + v * s.stacks;
  }
  // CHIMERIC GRAFT (multiAilmentMore): more hit damage per distinct active ailment on victim (cap 5).
  if (distinctAilments > 0) {
    const mam = attacker.sheet.get('multiAilmentMore', packet.tags, packet.extra);
    if (mam > 0) vsMult *= 1 + mam * Math.min(5, distinctAilments);
  }
  // OCCULT ESCALATION (occultStackMore): MORE hit damage per total active ailment stack on victim (cap 20).
  if (totalAilmentStacks > 0) {
    const osm = attacker.sheet.get('occultStackMore', packet.tags, packet.extra);
    if (osm > 0) vsMult *= 1 + osm * Math.min(20, totalAilmentStacks);
  }
  // ACADEMIC FIELDWORK (trophyPower): Trophy stacks grant MORE damage (full vs elites/bosses, half vs normal foes).
  {
    const tHolder = (attacker.isMinion() && attacker.owner && !attacker.owner.dead) ? attacker.owner : attacker;
    if (tHolder.trophyStacks > 0) {
      const tp = tHolder.sheet.get('trophyPower');
      if (tp > 0) {
        const isElite = isEliteTarget(target);
        vsMult *= 1 + tp * tHolder.trophyStacks * (isElite ? 1.0 : 0.5);
      }
    }
  }
  // PASS 18-19 TARGET-STATE MULTIPLIERS (Phase Stasis, Deadly Weakness Disintegration, Hypothermia Execution):
  if (target.phaseDilatedLeft > 0 && target.phaseDilatedBonus > 0) {
    vsMult *= 1 + target.phaseDilatedBonus;
  }
  if (target.disintStacks >= 4) {
    const pdp = attacker.sheet.get('plasmaDisintPower', packet.tags, packet.extra);
    if (pdp > 0) vsMult *= 1 + 0.25 * pdp;
  }
  {
    const hp = attacker.sheet.get('hypothermiaPower', packet.tags, packet.extra);
    if (hp > 0) {
      const hardImpaired = target.poiseBroken || target.statuses.some(s =>
        s.stacks > 0 && (s.id === 'freeze' || s.id === 'frozen' || s.id === 'stun' || STATUS_DEFS[s.id]?.hardCC));
      if (hardImpaired) vsMult *= 1 + hp;
    }
  }
  // CRIMSON SEVERANCE trade-off (bleedNonBleedLess): reduced hit damage vs non-bleeding foes.
  if (!targetBleeding) {
    const nbl = attacker.sheet.get('bleedNonBleedLess', packet.tags, packet.extra);
    if (nbl > 0) vsMult *= Math.max(0.25, 1 - nbl);
  }
  // ABYSSAL ADAPTATION (attritionRamp / attritionFirstPenalty): consecutive hits on same foe escalate.
  {
    const ar = attacker.sheet.get('attritionRamp', packet.tags, packet.extra);
    const afp = attacker.sheet.get('attritionFirstPenalty', packet.tags, packet.extra);
    if (ar > 0 || afp > 0) {
      const entry = target.attritionByCaster?.get(attacker.id);
      const curStacks = entry?.stacks ?? 0;
      if (curStacks > 0 && ar > 0) vsMult *= 1 + ar * Math.min(15, curStacks);
      else if (curStacks === 0 && afp > 0) vsMult *= Math.max(0.3, 1 - afp);
      target.attritionByCaster ??= new Map();
      target.attritionByCaster.set(attacker.id, { stacks: Math.min(15, curStacks + 1), decay: 5.0 });
    }
  }
  // CAPTURED VELOCITY (chronoVsSlowMore): MORE damage vs Chilled, Slowed, Frozen, Stunned, or Temporal-Debt foes.
  {
    const cvm = attacker.sheet.get('chronoVsSlowMore', packet.tags, packet.extra);
    if (cvm > 0) {
      const impaired = (target.echoDebt?.stored ?? 0) > 0 || target.statuses.some(s =>
        s.stacks > 0 && (s.id === 'chill' || s.id === 'slow' || s.id === 'freeze' || s.id === 'stun' || s.id === 'frozen' || STATUS_DEFS[s.id]?.hardCC));
      if (impaired) vsMult *= 1 + cvm;
    }
  }
  // OPENING GAMBIT (ambushBurstMore / ambushLowLifeLess): high-life burst + crit bonus vs low-life penalty.
  {
    const tFrac = target.life / Math.max(1, target.maxLife());
    const abm = attacker.sheet.get('ambushBurstMore', packet.tags, packet.extra);
    if (abm > 0 && tFrac >= 0.85) {
      vsMult *= 1 + abm;
      if (!packet.crit && chance(0.25)) {
        packet.crit = true;
        const multi = attacker.sheet.get('critMulti', packet.tags, packet.extra);
        scaleAmounts(packet.amounts, multi);
      }
    }
    const all = attacker.sheet.get('ambushLowLifeLess', packet.tags, packet.extra);
    if (all > 0 && tFrac < 0.50) {
      vsMult *= Math.max(0.3, 1 - all);
    }
  }
  // TAUNTED ATTACKER (the challenge fabric): swinging at anyone who is NOT
  // your taunter lands weaker — the status's teeth on bearers whose
  // targeting can't be forced (the player's own hand) and on brains that
  // refuse to turn (ignoreTaunt bosses feel the pull even while they
  // shrug the retarget). Hits only, like the family it rides beside.
  const taunt = attacker.statuses.find(s => s.id === 'taunted');
  if (taunt?.casterId !== undefined && taunt.casterId !== target.id) {
    vsMult *= 1 - TAUNT_CFG.offTargetLess;
  }
  // HEDONISM: mutually afflicted actors striking one another deal +25% MORE damage.
  if (attacker.statuses.some(s => s.id === 'hedonism' && s.remaining > 0)
    && target.statuses.some(s => s.id === 'hedonism' && s.remaining > 0)) {
    const hm = Math.max(0.25, attacker.sheet.get('hedonismMutualMore', packet.tags, packet.extra));
    vsMult *= 1 + hm;
  }
  // COUNTERMELODY: striking an enemy mid-cast or mid-attack wind-up deals MORE damage.
  if (target.casting) {
    const cm = attacker.sheet.get('countermelodyMore', packet.tags, packet.extra);
    if (cm > 0) vsMult *= 1 + cm;
  }
  // CLAMOR: foes that recently swapped threat targets take +clamorSwapMore damage, and deal less damage to the new target.
  if (target.clamorSwapLeft > 0) {
    const csm = attacker.sheet.get('clamorSwapMore', packet.tags, packet.extra);
    if (csm > 0) vsMult *= 1 + csm;
  }
  if (attacker.clamorSwapLeft > 0 && attacker.clamorSwapToId === target.id && target.clamorActiveLeft > 0 && target.clamorActiveDr > 0) {
    vsMult *= Math.max(0.25, 1 - target.clamorActiveDr);
  }
  if (vsMult !== 1) {
    scaleAmounts(packet.amounts, vsMult);
  }

  const out: NonNullable<MitigateOpts['out']> = receipt ?? {};
  const countered = !!packet.leydenCounter && !packet.redirected && !packet.resourceHit;
  if (countered) scaleAmounts(packet.amounts, .4);
  let total = mitigateTyped(target, packet.amounts,
    { attacker, tags: packet.tags, extra: packet.extra, crit: packet.crit, out });
  // THE PLY GATE (plyEats above): runs AFTER mitigation so poise still
  // chips (poise-break stays honest counterplay) and AFTER evasion/block
  // (a dodge is a dodge; a cold block never reaches here, a seeping one
  // feeds the gate its residue inside the block branch).
  if (plyEats(attacker, target, total, packet)) {
    target.hitFlash = 0.12;
    target.hitFlashType = dominantTypeOf(packet.amounts); // THE HIT TINT
    return {
      evaded: false, immune: false, blocked: false, total: 0,
      crit: packet.crit, poiseBroke: out.poiseBroke, plyEaten: true,
      receivedAmounts: out.receivedAmounts,
    };
  }
  if (countered) total = Math.min(total, Math.max(0, target.life - 1));
  const wound: LifeWoundEvent = { attacker, packet, intercepted: 0 };
  landLifeDamage(target, total, wound);
  total = Math.max(0, total - wound.intercepted);
  target.hitFlash = 0.15;
  target.hitFlashType = dominantTypeOf(packet.amounts); // THE HIT TINT (engine/bodyVoices.ts): the blow's type colors the body's flash
  // SEGMENT FABRIC: the landed blow marks the struck body — the coil that
  // took it flashes, and its wound pool drains by exactly what the shared
  // pool lost (one blow, one deduction, one attribution).
  if (total > 0 && segHit !== undefined && segHit >= 0) {
    if (isAnatomySeg(segHit)) {
      recordAnatomyLobeHit(target, segHit, total);
    } else {
      stampSegFlash(target, segHit);
      if (feedWound(target, segHit, total)) (target.segTears ??= []).push(segHit);
    }
  }

  // RECUPERATION (the stagger-heal): a fraction of what landed on LIFE
  // flows back over recuperateTime seconds — a restore stream, so
  // healTaken gates every sip and sear still bites it.
  if (total > 0) {
    const rec = target.sheet.get('recuperate');
    if (rec > 0) {
      const back = total * rec;
      target.restoreStreams.push({
        resource: 'life',
        perSec: back / target.sheet.get('recuperateTime'),
        remaining: back,
      });
    }
  }

  // CULLING STRIKE: a landed hit EXECUTES prey at or below the attacker's
  // cullThreshold fraction of max life — checked after the wound, so any
  // connecting hit that leaves them in the band finishes them.
  let culled = false;
  // FELLING STRIKE (D2 Crushing Blow lane): attack hits may shear a fraction
  // of the victim's remaining life (halved vs empowered/boss rarities).
  if (!countered && total > 0 && target.life > 0 && !target.invulnerable && packet.tags.has('attack')) {
    const felling = attacker.sheet.get('fellingChance', packet.tags, packet.extra);
    if (felling > 0 && chance(felling)) {
      const frac = target.rarity && SLAYER_CFG.regicideRarities.includes(target.rarity) ? 0.04 : 0.08;
      let shear = target.life * frac;
      const cap = target.sheet.get('hitCap');
      if (cap > 0 && shear > cap) shear = cap;
      if (shear > 0) {
        const landedShear = landLifeDamage(target, shear, { attacker, packet, intercepted: 0 });
        total += landedShear;
      }
    }
  }
  if (!countered && total > 0 && target.life > 0 && !target.invulnerable) {
    const cull = attacker.sheet.get('cullThreshold', packet.tags, packet.extra);
    if (cull > 0 && target.life <= target.maxLife() * cull) {
      target.life = 0;
      culled = true;
    }
    // HEMORRHAGIC SEVERANCE (bleedCullThreshold): executes bleeding foes below threshold (45% vs rare/boss).
    if (!culled && targetBleeding) {
      const bc = attacker.sheet.get('bleedCullThreshold', packet.tags, packet.extra);
      if (bc > 0) {
        const isBoss = isEliteTarget(target);
        const effCull = isBoss ? bc * 0.45 : bc;
        if (target.life <= target.maxLife() * effCull) {
          target.life = 0;
          culled = true;
        }
      }
    }
  }

  // Sustain for the attacker — real HEALING, so healBy gates it (seared
  // attackers leech at half; the ceiling respects overdrive blood-debt).
  // packet.extra carries the SKILL-LOCAL mods, so a leech gem socketed in
  // the swinging skill counts — not just passives and global sources.
  if (total > 0 && !attacker.dead) {
    const onHit = packet.redirected ? 0 : attacker.sheet.get('lifeOnHit', packet.tags, packet.extra);
    const rawLeech = attacker.sheet.get('lifeLeech', packet.tags, packet.extra) * total;
    const toEsFrac = rawLeech > 0 ? attacker.sheet.get('lifeLeechToEs', packet.tags, packet.extra) : 0;
    const leech = rawLeech * (1 - toEsFrac);
    const esFromLifeLeech = rawLeech * toEsFrac;
    const healed = attacker.healBy(onHit + leech);
    noteResourceFlow(attacker, target, 'life', healed);
    const leechHealed = healed * (leech / Math.max(0.000001, onHit + leech));
    if (leechHealed > 0) attacker.gainEvents.push({ kind: 'heal', id: 'life', depth: 0, n: leechHealed, tags: [...packet.tags] });
    // OVER-LEECH (overleechWard / overleechPersist): excess life leech past full life
    // overflows into Ward or lingers as a 3-second recovery trickle.
    const leechOverflow = Math.max(0, leech - leechHealed);
    if (leechOverflow > 0) {
      const ovw = attacker.sheet.get('overleechWard', packet.tags, packet.extra);
      if (ovw > 0) attacker.gainWard(leechOverflow * ovw);
      const ovp = attacker.sheet.get('overleechPersist', packet.tags, packet.extra);
      if (ovp > 0 && attacker.restoreStreams.length < 8) {
        attacker.restoreStreams.push({ resource: 'life', perSec: (leechOverflow * ovp) / 3, remaining: 3 });
      }
    }
    // MINION-TO-OWNER LEECH (minionLeechToOwner): minion hit damage mends the summoner.
    if (attacker.isMinion() && attacker.owner && !attacker.owner.dead) {
      const mlo = attacker.owner.sheet.get('minionLeechToOwner');
      if (mlo > 0) paidRecovery(attacker.owner, attacker.owner.healBy(total * mlo), 'minionLeech');
    }
    // HEMATIC TRANSFUSION (bleedTransfusePower): direct hits vs Bleeding foes heal attacker directly (40% of overheal -> Ward).
    if (targetBleeding) {
      const btp = attacker.sheet.get('bleedTransfusePower', packet.tags, packet.extra);
      if (btp > 0) {
        const want = total * 0.12 * btp;
        const landedHeal = paidRecovery(attacker, attacker.healBy(want), 'transfusion');
        const excess = Math.max(0, want - landedHeal);
        if (excess > 0) attacker.gainWard(excess * 0.40);
      }
    }
    // WARD LEECH (Soulflay): a share of the hit crystallizes as the
    // decaying shell — gainWard is the one gate, so wardGain scales it.
    const wleech = attacker.sheet.get('wardLeech', packet.tags, packet.extra) * total;
    if (wleech > 0) attacker.gainWard(wleech);
    // The other pools' sustain lanes (completing the family): energy
    // shield on-hit/leech and mana leech, each capped by its own max.
    let beaconEsLeech = 0;
    if (packet.tags.has('attack')) {
      const bp = attacker.sheet.get('beaconPolarity', packet.tags, packet.extra);
      if (bp > 0 && attacker.ward <= 0.5 && (attacker.maxEs() <= 0 || attacker.es < attacker.maxEs() * 0.5)) {
        beaconEsLeech = 0.03 * total;
      }
    }
    const esGain = (packet.redirected ? 0 : attacker.sheet.get('esOnHit', packet.tags, packet.extra))
      + attacker.sheet.get('esLeech', packet.tags, packet.extra) * total + esFromLifeLeech + beaconEsLeech;
    if (esGain > 0) noteResourceFlow(attacker, target, 'es', attacker.gainEs(esGain));
    const mLeech = attacker.sheet.get('manaLeech', packet.tags, packet.extra) * total;
    if (mLeech > 0) {
      const before = attacker.mana;
      attacker.mana = Math.min(attacker.availableMaxMana(), attacker.mana + mLeech);
      noteResourceFlow(attacker, target, 'mana', attacker.mana - before);
    }
    // POISE on hit (the fight-to-stay-armed lane): tag-queried like the
    // rest, flowing through gainPoise — it feeds a broken bar's climb and
    // may CREST past max when the striker carries poiseOvercharge.
    const pGain = attacker.sheet.get('poiseOnHit', packet.tags, packet.extra);
    if (pGain > 0) attacker.gainPoise(pGain);
  }
  return {
    evaded: false, immune: false, blocked: false, total, crit: packet.crit,
    leydenCounter: countered || undefined, poiseBroke: out.poiseBroke, culled, clamped: out.clamped,
    gaugeStruck: out.gaugeStruck,
    receivedAmounts: out.receivedAmounts, mitigatedAmounts: out.mitigatedAmounts,
    shieldDealt: out.shieldDealt, manaPaid: out.manaPaid, deferred: out.deferred,
  };
}

/** A wound contests the energy shield's recharge — THE one interruption
 *  gate. A recharge that is actively FLOWING may hold through it: the
 *  victim's esRechargeSteadfast stat is the chance the stream keeps
 *  running (the "recharge is not interrupted by damage" investment).
 *  Steadfastness guards only the stream — a wound during the WAITING
 *  period always restarts the wait; there is nothing to hold yet. */
function interruptEsRecharge(target: Actor): void {
  if (target.esRecharging && chance(target.sheet.get('esRechargeSteadfast'))) return;
  target.esDelay = target.sheet.get('esRechargeDelay');
}

/**
 * The layered-defense soak chain. Damage that reaches a defender chews
 * through, in order: WARD (the decaying pool — outermost because it is the
 * most transient), the ABSORPTION shield, the ENERGY shield, the MANA
 * shield split (a fraction paid from mana), and only then life — where the
 * staggerFrac stat may spread part of the wound over time instead. Any
 * damage taken — even fully absorbed — resets the energy shield's recharge
 * delay (unless a running recharge holds steadfast). Returns the life
 * damage that lands NOW.
 *
 * `esBypass` (DoT ticks): the fraction of what reaches the ES gate that
 * SEEPS PAST the shield to the layers beneath — 0 (baseline) treats ES as
 * a true second life pool that DoT drains; 1 is the full ghost-through
 * (grantable per element via the tag-filtered esDotBypass stat).
 * `delayOnDrainOnly` (DoT ticks): the recharge delay resets only when the
 * shield actually absorbs something — a fully-seeping DoT never wakes it.
 * The chain flags `target.esBroke` when it empties the shield (proc seam).
 */
function soakDamage(
  target: Actor, total: number,
  opts?: {
    esBypass?: number; delayOnDrainOnly?: boolean;
    /** Attacker context for the shred levers (HITS only — the DoT path
     *  deliberately passes none: afflictions seep, they don't shred). */
    pen?: { attacker: Actor; tags?: ReadonlySet<SkillTag>; extra?: readonly Modifier[] };
    /** Provocation secondary-bar shred multiplier against Taunted enemies (>= 1). */
    provMult?: number;
    out?: WoundPools;
  },
): number {
  if (total <= 0) return total;
  const pMult = Math.max(1, opts?.provMult ?? 1);
  let shieldSpent = 0;
  if (!opts?.delayOnDrainOnly && target.sheet.get('energyShield') > 0) {
    interruptEsRecharge(target);
  }
  // 0a) GLASS CAGE — crystalline encasement chipped first; breaking it early
  // detonates its shatter rupture in World.sweepDefenseEvents.
  if (target.glassCage && target.glassCage.hp > 0) {
    const c = Math.min(target.glassCage.hp, total * pMult);
    target.glassCage.hp -= c;
    total -= c / pMult;
    shieldSpent += c;
    if (target.glassCage.hp <= 0.001) {
      target.glassCageJustShattered = target.glassCage;
      target.glassCage = undefined;
      target.endStatus('glassbound');
    }
  }
  // 0) WARD — the decaying shield, spent before everything else.
  if (target.ward > 0) {
    const hadWard = target.ward > 0.5;
    const w = Math.min(target.ward, total * pMult);
    target.ward -= w;
    total -= w / pMult;
    shieldSpent += w;
    if (hadWard && target.ward <= 0.001) target.wardJustBroke = true;
  }
  const hadAbsorbLayers = target.absorbTotal > 0;
  const beforeLayers = total * pMult;
  const afterLayers = spendAbsorbLayers(target, beforeLayers);
  const spentLayers = Math.max(0, beforeLayers - afterLayers);
  total = Math.max(0, total - spentLayers / pMult);
  shieldSpent += spentLayers;
  // 1) Absorption shield — the proactive buffer.
  if (target.absorb > 0) {
    const a = Math.min(target.absorb, total * pMult);
    target.absorb -= a;
    total -= a / pMult;
    shieldSpent += a;
  }
  if (hadAbsorbLayers && target.absorbTotal <= 0) {
    // Absorb-bound statuses shatter with the last pool or attributable layer.
    for (let i = target.statuses.length - 1; i >= 0; i--) {
      const s = target.statuses[i];
      if (!STATUS_DEFS[s.id]?.boundToAbsorb) continue;
      target.statuses.splice(i, 1);
      target.sheet.removeSource('status:' + s.id);
    }
  }
  // 2) Energy shield — a second life pool. A bypass fraction of what
  // arrives seeps past the gate (esDotBypass); the rest drains the shield.
  if (total > 0 && target.es > 0) {
    const bypass = Math.min(1, Math.max(0, opts?.esBypass ?? 0));
    const shred = (opts?.pen
      ? Math.max(0.25, opts.pen.attacker.sheet.get('esShred', opts.pen.tags, opts.pen.extra))
      : 1) * pMult;
    const e = Math.min(target.es, total * (1 - bypass) * shred);
    if (e > 0) {
      const hadShield = target.es > 0.5;
      target.es -= e;
      total -= e / shred;
      shieldSpent += e;
      if (opts?.delayOnDrainOnly) {
        interruptEsRecharge(target);
      }
      // The shield EMPTIED under this wound — the esBreak proc seam.
      if (hadShield && target.es <= 0.001) target.esBroke = true;
    }
  }
  if (shieldSpent > 0 && opts?.out) {
    opts.out.shieldDealt = (opts.out.shieldDealt ?? 0) + shieldSpent;
  }
  // 3) Mana shield — a fraction of what remains is paid from mana.
  if (total > 0) {
    const frac = target.sheet.get('manaShield');
    if (frac > 0 && target.mana > 0) {
      const m = Math.min(target.mana, total * frac);
      target.mana -= m;
      if (target.woundHistory && opts?.out) opts.out.manaPaid = m;
      total -= m;
    }
  }
  // 4) STAGGER (staggerFrac — Mortis Seal, blood-mage tech) & FRACTURED HOURGLASS (direDeferral):
  if (total > 0) {
    const sf = target.sheet.get('staggerFrac');
    if (sf > 0) {
      const spread = total * sf;
      target.staggerDamage(spread);
      if (target.woundHistory && opts?.out) opts.out.deferred = spread;
      total -= spread;
    }
    const dd = target.sheet.get('direDeferral');
    if (dd > 0 && total > 0) {
      const spread = total * dd;
      target.staggerDamage(spread * 1.12);
      if (target.woundHistory && opts?.out) opts.out.deferred = (opts.out.deferred ?? 0) + spread;
      total -= spread;
    }
  }
  return total;
}

/** Damage over time, bypassing the hit pipeline (no evasion, no block, no
 *  armor — the wound is already inside). Typed when the ticking status has
 *  a dotType, so element-tagged interactions apply:
 *
 *  - damageTaken is queried WITH the element tag ("10% reduced fire damage
 *    taken" slows burns too).
 *  - The energy shield is a true SECOND LIFE POOL: baseline, DoT drains it
 *    (waking its recharge delay only when it actually absorbs).
 *  - esDotResist: while any shield holds, DoT is reduced by that fraction —
 *    at 100% the shield shrugs DoT entirely (Still Mind's promise).
 *  - esDotBypass: that fraction SEEPS PAST the shield to what's beneath —
 *    tag-filterable, so "chaos DoT ghosts through energy shields" is one
 *    modifier, on an attacker's curse or a defender's keystone alike.
 *
 *  Insight and poise sit this out: they read attacks, not afflictions. */
export function applyDot(target: Actor, amount: number, type?: DamageType, out?: WoundPools, cause?: WoundCause): number {
  const before = target.life;
  const pools = out ?? (target.woundHistory ? {} : undefined);
  const landed = applyDotCore(target, amount, type, pools);
  target.woundHistory?.record(before, target.life, { effect: 'Damage over time', periodic: true, ...cause, type }, pools);
  SIM_TAP.current?.onDot?.(target, landed, type);
  return landed;
}

/** The actual DoT pipeline (applyDot is its thin observed wrapper). */
function applyDotCore(target: Actor, amount: number, type?: DamageType, out?: WoundPools): number {
  if (target.frameCharging || target.invulnerable || target.recentInvulnLeft > 0 || throngTravelProtected(target)) return 0;
  const tags = type ? SINGLE_DAMAGE_TAG_SET[type] : undefined;
  let total = amount * target.sheet.get('damageTaken', tags) * (1 + weakPointBonus(target));
  // TERMINAL VIRULENCE (ailmentMultiDot): foes carrying 3+ distinct active ailments take more DoT.
  if (total > 0 && target.multiDotBonus > 0) {
    let distinct = 0;
    for (const s of target.statuses) if (s.stacks > 0) distinct++;
    if (distinct >= 3) total *= 1 + target.multiDotBonus;
  }
  // OCCULT ESCALATION (occultDotBonus): foes take more DoT per total active ailment stack (cap 20).
  if (total > 0 && target.occultDotBonus > 0) {
    let stacks = 0;
    for (const s of target.statuses) if (s.stacks > 0) stacks += s.stacks;
    if (stacks > 0) total *= 1 + target.occultDotBonus * Math.min(20, stacks);
  }
  if (total <= 0) return 0;
  const incoming = total;
  // ARMOR APPLIES TO DAMAGE OVER TIME (armorAppliesToDot — Experimental Gloves
  // & Epoch Bastion): frame-rate-invariant hyperbolic mitigation referenced to
  // 20% of target max life per second.
  {
    const dotArmorFrac = target.sheet.get('armorAppliesToDot');
    if (dotArmorFrac > 0) {
      const effArmor = Math.max(0, target.sheet.get('armor')) * Math.min(0.6, dotArmorFrac);
      if (effArmor > 0) {
        const refDps = Math.max(10, target.maxLife() * 0.20);
        total *= DEFENSE_CFG.armor.k * refDps / (effArmor + DEFENSE_CFG.armor.k * refDps);
      }
    }
  }
  if (target.es > 0.5) {
    const resist = target.sheet.get('esDotResist', tags);
    if (resist > 0) total *= 1 - resist;
  }
  if (type && out && target.woundHistory) {
    out.readings = [{ type, incoming, through: Math.max(0, total), weight: Math.max(0, total) }];
    out.beforePools = Math.max(0, total);
  }
  total = soakDamage(target, total, {
    esBypass: target.sheet.get('esDotBypass', tags),
    delayOnDrainOnly: true,
    out,
  });
  return landLifeDamage(target, total, undefined, null); // applyDot records the resolved pools together
}
