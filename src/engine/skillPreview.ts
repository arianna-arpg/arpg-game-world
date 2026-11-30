import { summonArtIds } from './summonArtsSpec';
// ---------------------------------------------------------------------------
// THE PREVIEW FABRIC — what a skill does FOR THIS BUILD, right now.
//
// A tooltip that prints authored numbers is a tooltip that lies the moment a
// player invests in anything: the gem says "35% chance to stun" while the
// sheet's statusChance has quietly made it 52%, or the def says 4s cooldown
// while recovery has it at 2.6s. Diagnosing that gap is the player's least
// favourite kind of homework, so this module removes the homework instead:
// every row here is READ THROUGH THE ENGINE'S OWN RESOLVER, never a display
// copy of the engine's arithmetic.
//
//   damage      -> damage.ts skillDamageBands (the roller's fold, resolved at
//                  each range's floor and ceiling instead of at the dice)
//   cost        -> Actor.skillCost           (already the cast-time resolver)
//   cast time   -> Actor.skillUseTime
//   cooldown    -> skillCooldownSeconds divided by Actor.cooldownTickRate
//   everything  -> caster.sheet.get(stat, skillContextTags(def), instanceMods(inst))
//   else           — the identical query the cast site makes
//
// THE LAW: a number shown here must come from the function that produces it in
// play. Where no shared resolver existed, one was extracted rather than
// duplicated (skillCooldownSeconds), and where the fold is a roll, the roll was
// parameterized rather than re-implemented (foldSkillDamage's RangePick). If a
// future row cannot be sourced that way, it does not belong in this file —
// balance/probe_skillpreview.ts exists to make that violation loud.
//
// Rows are DATA (PreviewRow[]), so the panel, the HUD and the site can each
// render them their own way without re-deriving anything.
// ---------------------------------------------------------------------------

import { skillAbsorbAmount } from './absorb';
import { projectileArtsOf, projectileArtsCount, projectileArtsLiveLimit } from './projectileArtsSpec';
import { guardArtsOf, guardCapacity, guardArtAbsorb } from './guardArtsSpec';
import { attackSequenceOf, attackSequenceStatuses, attackSequenceSweepInstances } from './attackSequenceSpec';
import { guardSurgePreview } from './guardSurge';
import { instanceInvocation, makeInvocationPayload } from './invocation';
import { resolveInvocation, RUNE_INFO, type RuneId } from '../data/invocations';
import { CAST_TIMING, FERMENT_CFG, instanceCastMode, instanceChannel, instanceCurseField, instanceEffects, instanceOvercharge, instanceStrikeTimings, instanceTrigger, instanceTriggerLimit, instanceUseCharges, skillCanFerment, SUPPORT_MECHANISMS, UNLEASH_CFG, type Delivery } from './skills';
import { canPlantSkillTotem, gatheredCast, overchargeStageCap } from './supportBanks';
import { costWard } from './costward';
import { corpseTargetCount, grimoireForm, instanceTargeting, summonKitIds } from './skills';
import type { Actor } from './actor';
import { MONSTERS } from '../data/monsters';
import { SKILLS } from '../data/skills';
import { replenishingDelivery, replenishShape } from './replenishment';
import { summonBodyLimit, summonContractSlots } from './summonContracts';
import { formatGolemInvocationLine, formatStanceDanceLine, golemInvocationScale, golemMetaBySkill } from './passiveBoonSpec';
import { skillCostFlatBonus, skillDamageBands } from './damage';
import {
  instanceDelivery, instanceMods, instanceVariance, skillContextTags, skillCooldownSeconds, socketSpec,
  type SkillInstance,
} from './skills';
import { STATUS_DEFS, tuneAilmentChance } from './status';
import { DAMAGE_TYPES, STAT_TRADES, type DamageType } from './stats';

/** The apply_ sweep's id order, mirroring world.ts's own STATUS_IDS. */
const STATUS_IDS = Object.keys(STATUS_DEFS);
const DIRECT_HIT_DELIVERIES: ReadonlySet<Delivery['type']> = new Set(['melee', 'cone', 'projectile', 'nova', 'target']);

/** Which shelf a row sits on: the compact block, or behind the expander. */
export type PreviewGroup = 'headline' | 'detail';

export interface PreviewRow {
  /** Stable id (the panel keys off it; never shown). */
  key: string;
  label: string;
  /** Rendered value, already formatted for a player. */
  value: string;
  /** Optional clarifier shown small beside the value. */
  note?: string;
  group: PreviewGroup;
  /** Linked rules in reading order, resolved for this build. */
  mechanics: readonly string[];
}

export interface SkillPreview {
  rows: PreviewRow[];
  /** Mean of a single direct hit, weighted by ordinary critical strike chance. */
  averageDirectHit?: number;
  /** One landed direct hit per use or channel pulse, including ordinary critical strikes, before target defenses. */
  estimatedHitDps?: number;
  /** True when at least one row sits behind the expander. */
  hasDetail: boolean;
}

// --- formatting -------------------------------------------------------------

export const INT_FMT = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const ONE_DEC_FMT = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
export const formatPreviewMetric = (value: number): string =>
  (value < 10 ? ONE_DEC_FMT : INT_FMT).format(value);

/** Damage numbers: whole above 10, one decimal below (a 3.4 hit matters). */
const dmg = (n: number): string =>
  n >= 10 ? INT_FMT.format(Math.round(n)) : (Math.round(n * 10) / 10).toString();

const band = (lo: number, hi: number): string =>
  Math.abs(hi - lo) < 0.05 ? dmg(lo) : `${dmg(lo)}–${dmg(hi)}`;

const pct = (frac: number): string => `${Math.round(frac * 100)}%`;

/** Seconds with the smallest honest precision (2s, 0.65s). */
const secs = (n: number): string =>
  `${n >= 10 ? Math.round(n) : Math.round(n * 100) / 100}s`;

/** "increased"/"reduced" against a base of 1 — for scalar dials like area. */
const deltaPct = (scale: number): string =>
  `${scale >= 1 ? '+' : ''}${Math.round((scale - 1) * 100)}%`;

const TYPE_LABEL: Record<DamageType, string> = {
  physical: 'Physical', fire: 'Fire', cold: 'Cold',
  lightning: 'Lightning', chaos: 'Chaos',
};

// --- the read ---------------------------------------------------------------

const PREVIEW_INNER_CAP = 32;
const previewMemo = new WeakMap<Actor, Map<SkillInstance, { stamp: string; preview: SkillPreview }>>();
const previewObjIds = new WeakMap<object, number>();
let nextPreviewObjId = 0;

function previewObjId(obj: object | undefined | null): number {
  if (!obj) return 0;
  let id = previewObjIds.get(obj);
  if (id === undefined) previewObjIds.set(obj, id = ++nextPreviewObjId);
  return id;
}

function rolledRecStamp(rolled: Record<string, string> | undefined): string {
  if (!rolled) return '';
  let s = '';
  for (const k in rolled) s += `${k}=${rolled[k]};`;
  return s;
}

function skillInstPreviewStamp(inst: SkillInstance): string {
  let sockSig = '';
  for (let i = 0; i < inst.sockets.length; i++) {
    const s = inst.sockets[i];
    if (s) {
      sockSig += `${i}:${s.def.id}:${s.level}:${s.forwardScale ?? 1}:${previewObjId(s.def.rollBase)}:${rolledRecStamp(s.rolled)},`;
    }
  }
  let graftSig = '';
  if (inst.grafts?.length) {
    for (let i = 0; i < inst.grafts.length; i++) {
      const g = inst.grafts[i];
      graftSig += `${g.def.id}:${g.level}:${g.forwardScale ?? 1}:${previewObjId(g.def.rollBase)}:${rolledRecStamp(g.rolled)},`;
    }
  }
  const extraRef = previewObjId(instanceMods(inst));
  return `${previewObjId(inst.def)}:${inst.def.id}|${inst.def.manaCost}|${inst.def.lifeCost ?? 0}|${inst.def.useTime}|${inst.def.cooldown}|${inst.def.cooldownAt ?? ''}|${inst.level}|${inst.bonusLevels ?? 0}|${inst.rarity ?? ''}|${inst.empowermentRank ?? 0}|${inst.replenishmentPaused ? 1 : 0}|${inst.attunedForm ?? ''}|${inst.treeNodes?.length ? inst.treeNodes.join(',') : ''}|${inst.summonSchools?.length ? inst.summonSchools.join(',') : ''}|${sockSig}|${graftSig}|${extraRef}`;
}

function buildSkillPreviewStamp(caster: Actor, inst: SkillInstance): string {
  const instStamp = skillInstPreviewStamp(inst);
  const guardInst = caster.casting?.mode === 'guard' ? caster.casting.inst : undefined;
  const guardSig = guardInst ? (guardInst === inst ? 'G1' : 'G:' + skillInstPreviewStamp(guardInst)) : 'G0';
  let barCdr = '';
  if (caster.sheet.hasTaggedMods('cooldownRecovery')) {
    const b = caster.skills.find(s => s?.def.id === inst.def.id);
    barCdr = b ? (b === inst ? 'B1' : 'B:' + skillInstPreviewStamp(b)) : 'B0';
  }
  const fxList = instanceEffects(inst);
  let needsInstantMana = false;
  for (let i = 0; i < fxList.length; i++) {
    if (fxList[i].type === 'guardSurge') { needsInstantMana = true; break; }
  }
  const needsInstantLife = !!inst.def.costScaling?.lifePctCur;
  const manaSnap = needsInstantMana ? Math.round(caster.mana * 100) : 0;
  const lifeSnap = needsInstantLife ? Math.round(caster.life * 100) : 0;
  const fermSnap = inst.state?.fermentT ? Math.min(500, Math.floor(Math.max(0, inst.state.fermentT) * 100)) : 0;
  const bloodSnap = caster.bloodCostBank > 0 ? Math.round(caster.bloodCostBank * 10) : 0;
  let summonSig = '';
  if (caster.summonToggles.size > 0 && instanceDelivery(inst).type === 'summon') {
    for (const [k, v] of caster.summonToggles) summonSig += `${k}=${v.slots},`;
  }
  return `${caster.sheet.revision}:${STAT_TRADES.length}|${caster.level}:${caster.skyfallCastCount}:${caster.meleeStanceToggle ? 1 : 0}:${fermSnap}:${bloodSnap}|${caster.runes.length ? caster.runes.join(',') : ''}|${caster.construct ? 1 : 0}|${guardSig}|${manaSnap}:${lifeSnap}:${Math.round(caster.reservedMana * 100)}:${Math.round(caster.reservedLife * 100)}:${Math.round(caster.maxLife() * 10)}:${Math.round(caster.availableMaxMana() * 10)}|${summonSig}|${barCdr}#${instStamp}`;
}

function cloneSkillPreview(p: SkillPreview): SkillPreview {
  return {
    rows: p.rows.slice(),
    estimatedHitDps: p.estimatedHitDps,
    averageDirectHit: p.averageDirectHit,
    hasDetail: p.hasDetail,
  };
}

/**
 * Every computed fact about this instance in this caster's hands. Pure: it
 * rolls nothing, mutates nothing, and touches no rng, so a hover may call it
 * every frame.
 */
export function previewSkill(caster: Actor, inst: SkillInstance): SkillPreview {
  const stamp = buildSkillPreviewStamp(caster, inst);
  let inner = previewMemo.get(caster);
  if (inner !== undefined) {
    const cached = inner.get(inst);
    if (cached !== undefined && cached.stamp === stamp) {
      return cloneSkillPreview(cached.preview);
    }
  }
  const computed = computePreviewSkill(caster, inst);
  if (inner === undefined) {
    inner = new Map();
    previewMemo.set(caster, inner);
  } else if (!inner.has(inst) && inner.size >= PREVIEW_INNER_CAP) {
    inner.delete(inner.keys().next().value!);
  }
  inner.set(inst, { stamp, preview: computed });
  return cloneSkillPreview(computed);
}

function computePreviewSkill(caster: Actor, inst: SkillInstance): SkillPreview {
  const def = inst.def;
  const tags = skillContextTags(inst);
  const speedTopic = tags.has('attack') ? 'stat/attackSpeed' : 'stat/castSpeed';
  const extra = instanceMods(inst);
  const get = (stat: string): number => caster.sheet.get(stat, tags, extra);
  const rows: PreviewRow[] = [];
  const effects = instanceEffects(inst);
  const d = instanceDelivery(inst);
  const push = (
    key: string, mechanics: readonly [string, ...string[]], label: string, value: string,
    group: PreviewGroup = 'headline', note?: string,
  ): void => { rows.push({ key, label, value, note, group, mechanics }); };

  if (def.invokes) {
    const alphabet = instanceInvocation(inst)?.untypedRunes ?? ['glyph'];
    push('invocation_fuel', ['rule/invocation'], 'Schoolless spell fuel', alphabet.map(r => RUNE_INFO[r as RuneId].label).join(' → '));
    push('invocation_bank', ['stat/runeCap'], 'Woven runes', `${caster.runes.length} / ${Math.max(1, Math.round(get('runeCap')))}`);
    const rule = resolveInvocation(caster.runes);
    if (rule && SKILLS[rule.skillId]) {
      const payload = makeInvocationPayload(inst, SKILLS[rule.skillId], caster.runes[caster.runes.length - 1]);
      const damage = skillDamageBands(caster, payload).total;
      const mult = 1 + (instanceInvocation(inst)?.damagePerRune ?? rule.dmgPerRune ?? 0.15) * caster.runes.length;
      push('invocation_release', ['skill/' + rule.skillId, 'rule/invocation'], 'Ready working', rule.label);
      push('invocation_damage', ['basis'], 'Working damage per hit', band(damage.lo * mult, damage.hi * mult), 'headline', 'before defenses; repeated hits depend on the working');
    } else push('invocation_empty', ['rule/invocation'], 'Weave first', 'Cast a schoolless or elemental spell');
  }

  // ---- damage -------------------------------------------------------------
  const replenishing = replenishingDelivery(inst);
  const cost = caster.skillCost(inst);
  const cf = instanceCurseField(inst);
  const cfAura = cf?.mode === 'follow';
  const costFlat = caster.construct || cfAura ? undefined : skillCostFlatBonus(caster, inst, cost);
  const dmgPreview = skillDamageBands(caster, inst, costFlat);
  const dealsHitDamage = !def.tags.includes('curse')
    || effects.some(fx => fx.type === 'damage')
    || get('hexBlast') > 0
    || get('curseRupture') > 0;
  const live = dealsHitDamage ? DAMAGE_TYPES.filter(t => dmgPreview.bands[t]) : [];
  if (live.length) {
    push('damage', ['stat/damage'], 'Damage per hit', band(dmgPreview.total.lo, dmgPreview.total.hi),
      'headline', 'before the target\'s defenses');
    // Per-type split only when it says something the total does not.
    if (live.length > 1) {
      for (const t of live) {
        const b = dmgPreview.bands[t]!;
        push(`damage_${t}`, ['hit/' + t], TYPE_LABEL[t], band(b.lo, b.hi), 'detail');
      }
    }
    if (dmgPreview.critChance > 0) {
      push('crit', ['stat/critChance', 'stat/critMulti'], 'Critical strike', pct(dmgPreview.critChance), 'headline',
        `${Math.round(dmgPreview.critMulti * 100)}% damage`);
    }
  }

  // ---- cost & cadence -----------------------------------------------------
  const ward = costWard(caster, inst, cost);
  if (!cfAura && ward.amount > 0 && ward.duration > 0) push('costWard', ['rule/paymentShield'], 'Payment shield',
    `${Math.round(ward.amount)} absorb for ${secs(ward.duration)}`, 'headline', 'when paid from life/mana; excludes debt and energy shield; strongest pool wins');
  if (cfAura) {
    const reserveEff = Math.max(0.25, get('manaReserveEff'));
    push('curseAuraReserve', ['stat/manaCost', 'stat/manaReserveEff'], 'Reservation',
      `${pct((cf.reservePct ?? 0.25) * get('manaCost') / reserveEff)} max mana`, 'headline',
      `pulses every ${secs(cf.tickInterval ?? 0.75)} at ${pct(cf.damageScale ?? 0.4)} curse effect`);
  } else if (cost.mana > 0 || cost.life > 0) {
    const parts: string[] = [];
    if (cost.mana > 0) parts.push(`${cost.mana} mana`);
    if (cost.life > 0) parts.push(`${cost.life} life`);
    push('cost', ['rule/skillCost'], 'Cost', parts.join(' + '));
  }
  const trigger = instanceTrigger(inst);
  const guardCast = !!socketSpec(inst, 'guardCast');
  if (guardCast) {
    push('guardCastGate', ['rule/castGuard'], 'Requirement', 'While guarding', 'headline', 'fires instantly without dropping block');
  }
  const guardArt = guardArtsOf(inst), guardArtShield = guardArtAbsorb(caster, inst);
  if (guardArtShield) {
    push('guardArtMode', ['rule/castGuard'], 'Mode', 'Instant absorb cast', 'headline');
    push('guardArtAbsorb', ['stat/absorbPower', 'stat/guardStrength', 'stat/effectDuration'], 'Absorb shield', `${Math.round(guardArtShield.amount)} for ${secs(guardArtShield.duration)}`, 'headline');
    if (guardArt?.patience) {
      const empowered = guardArtAbsorb(caster, inst, guardArt.patience.multiplier)!;
      push('guardArtPatience', ['rule/patientShield'], 'Patient shield', `${Math.round(empowered.amount)} for ${secs(empowered.duration)}`, 'detail', `After ${secs(guardArt.patience.seconds)} without casting.`);
    }
  } else if (inst.def.guard) push('guardArtCapacity', ['stat/guardStrength'], 'Guard health', String(Math.round(guardCapacity(caster, inst))), 'headline');
  const attackSequence = attackSequenceOf(inst);
  if (attackSequence?.hitCycle) push('attackSequence_cycle', ['rule/hitCycle'], 'Landed-hit cycle', String(attackSequence.cycleMax ?? attackSequence.hitCycle.max), 'headline',
    attackSequence.vulnerability ? 'Builds vulnerability; maximum hit clears it.' : `${pct(attackSequence.hitCycle.increasedPerStack)} increased damage per stack; resets at maximum.`);
  if (attackSequence?.recovery) push('attackSequence_recovery', ['rule/axeRecovery'], 'Recovery', 'Retrieve your axes', 'headline', `${secs(attackSequence.recovery.missCooldown)} after a missed throw.`);
  if (attackSequence?.bounce) push('attackSequence_catch', ['rule/axeRecovery'], 'Airborne catch window', secs(attackSequence.bounce.seconds), 'detail', 'Catch before landing to release an axe nova.');
  if (attackSequence?.castSweeps?.length) push('attackSequence_opening', ['rule/castingSweeps'], 'Casting sweeps',
    attackSequenceSweepInstances(inst).map((component, i) => attackSequence.castSweeps![i].delay / caster.speedFactor(component))
      .sort((a, b) => a - b)
      .map(delay => delay === 0 ? 'Immediately on cast' : `${secs(delay)} after cast starts`).join(' · '),
    'detail', 'The throw completes after windup.');
  if (trigger?.on === 'meleeHit') push('trigger', ['rule/meleeRelease'], 'Release', 'Next landed melee attack', 'headline', 'Toggle on to arm; pays this art’s cost each release.');
  const triggered = !!trigger && def.useTime <= instanceTriggerLimit(inst);
  const gc = !triggered ? gatheredCast(inst) : undefined;
  const oc = !triggered && !gc && !guardCast ? instanceOvercharge(inst) : undefined;
  const castTime = caster.skillUseTime(inst);
  const stamped = skillCooldownSeconds(caster, inst);
  const cd = stamped > 0 ? stamped / caster.cooldownTickRate(def.id) : 0;
  if (gc) {
    const fillSec = Math.max(0.5, def.useTime * (gc.premium ?? 1.5))
      / (caster.speedFactor(inst) * Math.max(0.1, get('brimFill')));
    const bPow = get('brimPower');
    push('gatherTime', [speedTopic, 'stat/brimFill'], 'Full gather time', secs(fillSec), 'headline',
      `${pct((gc.minScale ?? 0.25) * bPow)}–${pct((gc.maxScale ?? 1) * bPow)} release power`);
  } else if (def.useTime > 0 && !replenishing && !triggered && !cfAura) {
    const speed = caster.speedFactor(inst);
    const baseUseTime = d.type === 'summon' ? d.arts?.summonTime ?? def.useTime : def.useTime;
    push('castTime', [speedTopic], tags.has('attack') ? 'Attack time' : 'Cast time',
      secs(castTime), 'headline',
      Math.abs(speed - 1) > 0.005 ? `base ${secs(baseUseTime)}` : undefined);
  }
  if (oc) {
    const stageSec = Math.max(0.2, Math.max(oc.time, def.useTime) / caster.speedFactor(inst));
    const maxSt = overchargeStageCap(caster, oc, tags, extra);
    push('overchargeStages', ['stat/overchargeStages', speedTopic], 'Overcharge stages',
      `Up to ${maxSt} (${secs(stageSec)} each)`, 'headline',
      `+${pct(oc.perStage)} more damage${oc.aoePerStage ? `, +${pct(oc.aoePerStage)} area` : ''} per stage`);
  }
  if (cd > 0 && !replenishing && !cfAura) {
    const guardArtCooldown = guardArt?.absorb?.cooldown ?? def.cooldown;
    push('cooldown', ['stat/cooldownRecovery'], 'Cooldown', secs(cd), 'headline',
      guardArtCooldown > 0 && Math.abs(cd - guardArtCooldown) > 0.005 ? `base ${secs(guardArtCooldown)}` : undefined);
    if (skillCanFerment(caster, inst)) {
      const fp = get('fermentPower');
      const fa = get('fermentAoe');
      if (fp > 0 || fa > 0) {
        const fermStacks = caster.fermentStacks(inst);
        const fermRaw = Math.min(FERMENT_CFG.maxStacks, Math.max(0, inst.state?.fermentT ?? 0));
        const nextPct = fermStacks < FERMENT_CFG.maxStacks ? Math.floor((fermRaw - fermStacks) * 100) : 0;
        const rateParts: string[] = [];
        if (fp > 0) rateParts.push(`+${pct(fp)} more damage`);
        if (fa > 0) rateParts.push(`+${pct(fa)} area`);
        const liveParts: string[] = [];
        if (fermStacks > 0 && fp > 0) liveParts.push(`+${pct(fp * fermStacks)} more damage`);
        if (fermStacks > 0 && fa > 0) liveParts.push(`+${pct(fa * fermStacks)} area`);
        const mechs: [string, ...string[]] = ['rule/brewedReadiness'];
        if (fp > 0) mechs.push('stat/fermentPower');
        if (fa > 0) mechs.push('stat/fermentAoe');
        const headline = fermStacks > 0
          ? `${fermStacks} / ${FERMENT_CFG.maxStacks} stacks (${liveParts.join(', ')})`
          : (nextPct >= 5 ? `0 / ${FERMENT_CFG.maxStacks} stacks (${nextPct}%)` : `0 / ${FERMENT_CFG.maxStacks} stacks`);
        push('brewedReadiness', mechs, 'Brewed readiness',
          headline,
          'headline', `${rateParts.join(', ')} per ${secs(cd)} ready (up to ${FERMENT_CFG.maxStacks} stacks)`);
      }
    }
  }
  if (cf?.mode === 'ground') {
    push('curseGround', ['stat/effectDuration'], 'Cursed ground',
      secs((cf.duration ?? 10) * get('effectDuration')), 'headline',
      `pulses every ${secs(cf.tickInterval ?? 0.6)} at ${pct(cf.damageScale ?? 0.5)} curse effect`);
  }
  const unleashSeals = SUPPORT_MECHANISMS.unleashable(inst) ? Math.round(get('unleashMax')) : 0;
  if (unleashSeals > 0) {
    push('unleashSeals', ['stat/unleashMax'], 'Max seals', String(unleashSeals), 'headline',
      `1 seal every ${secs(UNLEASH_CFG.interval)} while not casting`);
  }
  const autoSpin = (instanceCastMode(inst) === 'channel' || !!gc) ? get('channelAutoSpin') : 0;
  if (autoSpin > 0) {
    push('channelSpin', ['stat/channelAutoSpin'], 'Sweep rotation',
      `${Math.round(autoSpin * 180 / Math.PI)}°/s`, 'detail');
  }

  // ---- how many things this cast puts in the world -------------------------
  // Each mirrors its cast site's own expression (world.ts useSkill), so a
  // support that bumps the count moves this row by exactly what it will move
  // in play. (Skill-mode audit: the resolved view — a picked branch's
  // folded fields preview as they will fire.)
  const projectileArt = projectileArtsOf(inst);
  if (d.type === 'projectile') {
    const bonus = Math.round(get('projectileCount')) + projectileArtsCount(caster, inst)
      + (projectileArt?.orbit ? Math.max(0, Math.round(get('projNova'))) : 0);
    const baseCount = typeof d.count === 'number' ? d.count : undefined;
    if (baseCount !== undefined || bonus > 0) {
      const total = Math.min(projectileArtsLiveLimit(inst), (baseCount ?? 1) + bonus);
      push('projectiles', ['stat/projectileCount'], 'Projectiles', String(total), 'headline',
        bonus > 0 && baseCount !== undefined ? `base ${baseCount}` : undefined);
    }
    const pierce = (d.pierce ?? 0) + Math.round(get('pierceCount'));
    if (pierce > 0) push('pierce', ['stat/pierceCount'], 'Pierces', pierce === Infinity ? 'Unlimited' : `${pierce} target${pierce === 1 ? '' : 's'}`, 'detail');
    if (d.explode) push('projectileExplosion', ['stat/projHitDetonate'], 'Explosion timing',
      get('projHitDetonate') > 0 ? 'At flight’s end and on hits it survives' : 'At flight’s end', 'detail',
      'A stopping impact or spent flight triggers the blast.');
    if (projectileArt && d.duration !== undefined) push('projectileDuration', ['stat/effectDuration'], 'Projectile duration', secs(d.duration * get('effectDuration')), 'detail');
    if (projectileArt?.ailmentRamp) push('igniteRamp', ['status/' + projectileArt.ailmentRamp.status], 'Ignite chance growth',
      `+${Math.round(projectileArt.ailmentRamp.perCast * 100)} percentage points per cast`, 'detail', 'Resets when an ignite is applied.');
    const chains = Math.round(get('chainCount'));
    if (chains > 0) push('chains', ['stat/chainCount'], 'Chains', `${chains} time${chains === 1 ? '' : 's'}`, 'detail');
    const pulse = get('projPulse');
    if (pulse > 0) push('projPulse', ['stat/projPulse'], 'Size pulse', `±${Math.round(pulse * 100)}%`, 'detail');
  }
  if (def.tags.includes('projectile')) {
    const sfv = get('skyfallVolley');
    if (sfv > 0) {
      push('skyfallVolley', ['rule/skyfallVolley', 'stat/skyfallVolley'], 'Skyfall volley',
        `${caster.skyfallCastCount} / 4 casts`, 'detail',
        `${Math.round(130 * get('aoeRadius'))}-radius pinning rain (35% slow) on 4th cast`);
    }
    const dsw = get('deadeyeSpotWeakness');
    if (dsw > 0) {
      push('crosshairLock', ['rule/crosshairLock', 'stat/deadeyeSpotWeakness'], 'Crosshair lock',
        `Every 3rd hit ≥180 range`, 'detail',
        `guaranteed Critical Strike · +${pct(0.30 * dsw)} more damage`);
    }
  }
  if (def.tags.includes('melee')) {
    const sdm = get('stanceDanceMelee');
    if (sdm > 0) {
      const nextCleaving = !caster.meleeStanceToggle;
      push('stanceDance', ['rule/stanceDance', 'stat/stanceDanceMelee'], 'Next melee stance',
        nextCleaving ? 'Cleaving Stance' : 'Thrusting Stance', 'detail',
        formatStanceDanceLine(nextCleaving, sdm));
    }
  }
  // THE EXTRA VICTIMS (Forked Focus and kin) — invisible in authored text,
  // and precisely the "does this even do anything for me?" row.
  const multi = Math.round(get('multiTarget'));
  if (multi > 0) {
    push('multiTarget', ['stat/multiTarget'], 'Extra targets', `+${multi}`, 'headline',
      'the cast also strikes this many more nearby');
  }

  // ---- area ---------------------------------------------------------------
  // Scale, never raw engine radii: the number a player can act on is how much
  // WIDER their investment made it.
  const aoe = get('aoeRadius');
  if (Math.abs(aoe - 1) > 0.005 && ('radius' in d || 'arcDeg' in d || 'areaRadius' in d)) {
    push('area', ['stat/aoeRadius'], 'Area', deltaPct(aoe), 'detail');
  }
  const vAoe = instanceVariance(inst)?.aoe;
  if (vAoe && ('radius' in d || 'arcDeg' in d || 'areaRadius' in d)) {
    push('aoeVariance', ['stat/aoeRadius'], 'Area variance', `${Math.round(vAoe[0] * 100)}%–${Math.round(vAoe[1] * 100)}%`, 'detail');
  }
  const durScale = get('effectDuration');
  if (d.type === 'melee' && get('meleeSweep') > 0) {
    push('sweepWave', ['stat/sweepRange'], 'Wave range',
      String(Math.round(210 * get('sweepRange') * Math.min(2, durScale))), 'detail');
  }

  // ---- statuses this cast can inflict --------------------------------------
  // Authored rows first, through the SAME tuning + statusChance fold the hit
  // rolls (world.ts resolveHit), so an incidental bleed reads as the sliver it
  // actually is rather than the authored figure the engine never uses.
  const bonusChance = get('statusChance');
  const seen = new Set<string>();
  for (const id of attackSequenceStatuses(inst)) {
    seen.add(id);
    push('attackSequence_status_' + id, ['status/' + id], STATUS_DEFS[id]?.label ?? id,
      attackSequence?.rhythm ? (id === 'bleed' ? 'odd hits' : 'even hits') : 'on axe recovery or impact', 'detail');
  }
  for (const fx of effects) {
    if (fx.type === 'guardSurge') {
      const surge = guardSurgePreview(caster, inst, fx);
      push('guardSurge_payment', ['stat/mana'], 'Current mana payment', String(Math.round(surge.mana)), 'headline');
      push('guardSurge_protection', ['stat/absorbPower'], surge.guarded ? 'Held shield overfill' : 'Standalone ward',
        String(Math.round(surge.amount)) + (surge.guarded ? '' : ' for ' + secs(surge.duration)), 'headline',
        surge.guarded ? 'adds beyond the held shield maximum' : 'keeps the stronger absorb pool');
    }
    if (fx.type !== 'status') continue;
    seen.add(fx.status);
    const sdef = STATUS_DEFS[fx.status];
    const eff = Math.min(1, tuneAilmentChance(fx.status, fx.chance) + bonusChance);
    if (eff <= 0) continue;
    // THE UNSCALABLE CLOCK: durationOverride bypasses both the status's own
    // duration AND the caster's effectDuration (the Flash Freeze rule), so
    // showing it multiplied would misreport exactly the skills that authored
    // a fixed window on purpose.
    const dur = fx.durationOverride !== undefined
      ? fx.durationOverride
      : (sdef?.duration ?? 0) * durScale;
    push(`status_${fx.status}`, ['status/' + fx.status], (sdef?.label ?? fx.status) + (projectileArt?.ailmentRamp?.status === fx.status ? ' (base)' : ''),
      eff >= 1 ? 'always' : pct(eff), 'detail', dur > 0 ? secs(dur) : undefined);
  }
  // Then the GRANTED ones (gems, gear, passives: the apply_ family), which no
  // authored description could ever have known about.
  if (dealsHitDamage) {
    for (const sid of caster.sheet.armedFamily('apply_', STATUS_IDS, extra)) {
      if (seen.has(sid)) continue;
      const ch = get('apply_' + sid);
      if (ch <= 0) continue;
      push(`apply_${sid}`, ['status/' + sid, 'stat/apply_' + sid], STATUS_DEFS[sid]?.label ?? sid,
        pct(Math.min(1, ch + bonusChance)), 'detail', 'granted');
    }
  }

  // ---- buff / minion shape -------------------------------------------------
  for (const fx of effects) {
    if (fx.type === 'absorb') push('absorb', ['stat/absorbPower', 'stat/effectDuration'], 'Absorb shield',
      Math.round(skillAbsorbAmount(caster, inst, fx.amount)) + ' for ' + secs(fx.duration * durScale), 'headline');
    if (fx.type !== 'buff' || !fx.duration) continue;
    if (fx.affects === 'allies') push('buffRadius_' + fx.id, ['stat/aoeRadius'], 'Ally blessing radius',
      String(Math.round((fx.radius ?? 0) * get('aoeRadius'))), 'detail', 'same team and story; granted when cast');
    push(`buff_${fx.id}`, ['stat/effectDuration'], 'Effect duration', secs(fx.duration * durScale), 'detail',
      Math.abs(durScale - 1) > 0.005 ? `base ${secs(fx.duration)}` : undefined);
  }
  if (d.type === 'summon') {
    const kinds = d.monsterId ? [d.monsterId] : (d.pool ?? []).map(p => p.id);
    if (kinds.length) push('minionKinds', ['rule/summonedForms'], 'Summoned forms', kinds.map(id => MONSTERS[id]?.name ?? id).join(', '), 'headline');
    const taught = [...new Set([...(d.crewSkills ?? []), ...(d.crewAuras ?? []), ...summonArtIds(d)])];
    if (taught.length) push('minionArts', ['rule/minionArts', ...taught.map(id => 'skill/' + id)], 'Additional minion arts', taught.map(id => SKILLS[id]?.name ?? id).join(', '), 'headline');
    for (const mid of kinds) {
      const rules = (d.crewRules ?? []).filter(r => r.monsterIds.includes(mid));
      const resolved = summonKitIds(d, mid, MONSTERS[mid]?.skills ?? []);
      const arts = [...new Set([...summonArtIds(d, mid), ...rules.flatMap(r => [...(r.skills ?? []), ...(r.replace ?? []).map(x => x.to)])])].filter(id => resolved.includes(id));
      if (arts.length) push('crewRules_' + mid, ['rule/minionArts', ...arts.map(id => 'skill/' + id)], MONSTERS[mid]?.name ?? mid,
        arts.map(id => SKILLS[id]?.name ?? id).join(', '), 'detail');
    }
    if (d.shell) push('minionShell', ['stat/guardStrength', 'stat/minionLife'], 'Attached shell', d.shell.arcDeg + '° coverage', 'headline',
      Math.round(d.shell.lifeFraction * 100) + '% of minion life × guard strength' + (d.shell.sizeScaling ? ' × minion size' : '') + '; reforms after breaking');
    if (d.escort) push('minionEscort', ['rule/escort'], 'Formation', 'Shadows the keeper', 'headline', 'attacks from its guard post; does not pursue');
    if (d.strikeRelease) {
      push('strikeRelease', ['skill/' + d.strikeRelease.skill], 'Melee release', SKILLS[d.strikeRelease.skill]?.name ?? d.strikeRelease.skill, 'headline', 'strike your own minion to launch it; its reserved slot remains occupied');
      push('summonReform', ['stat/minionRespawnTime'], 'Reconstruction after release', secs(d.strikeRelease.reformTime * get('minionRespawnTime')), 'detail');
    }
    const shape = replenishShape(caster, inst, d);
    const slots = d.persistent?.toggle ? summonContractSlots(caster, inst, d) : shape.cap;
    const cap = summonBodyLimit(d, slots);
    push('minionCap', ['stat/minionMaxCount'], 'Minions at once', String(cap), 'headline',
      cap !== d.maxActive ? `base ${d.maxActive}` : undefined);
    if (d.frame?.consolidation) push('frameSlots', ['rule/consolidation'], 'Capacity slots', String(slots), 'detail', 'Extra slots strengthen the same body.');
    let per = shape.count;
    if (d.fromCorpse) per = grimoireForm(inst) ? 1 : Math.min(cap,corpseTargetCount(instanceTargeting(inst),get('corpseBatch')));
    else if (d.persistent?.toggle) per = def.hivecall ? Math.min(1,cap) : Math.min(cap,per);
    if (replenishing) {
      if (d.replenish?.toggle) push('replenishmentToggle', ['rule/replenishment'], 'Birth toggle', inst.replenishmentPaused ? 'Paused' : 'On', 'headline', 'press to pause or resume future births; existing bodies remain');
      push('replenish', ['rule/replenishment'], 'Passive replenishment', `${per} every ${secs(shape.interval)}`, 'headline', 'free while on your bar; pauses at the cap');
    } else if (per !== 1) push('minionPer', ['stat/summonCount'], d.channelFormation ? 'Summoned per pulse' : 'Summoned per cast', String(per), 'detail',
      d.fromCorpse ? 'Limited by nearby corpses and free minion slots.' : undefined);
    push('minionDuration', ['rule/minionLifespan'], 'Minion lifespan', d.duration ? secs(d.duration * durScale) : 'Until destroyed', 'detail');
    const plies = Math.round(get('minionPlies'));
    if (plies > 0) push('minionPlies', ['stat/minionPlies'], 'Minion plies', `+${plies}`, 'detail',
      'each ply eats one landed blow whole');
    const golemMeta = golemMetaBySkill(def.id);
    const gpb = golemMeta ? caster.sheet.get('golemPrimordialBond') : 0;
    if (golemMeta && gpb > 0) {
      const gcs = caster.sheet.get('golemConcordatScale');
      const invScale = golemInvocationScale(gpb, gcs, 1);
      const mechs: [string, ...string[]] = [golemMeta.ruleKey, 'stat/golemPrimordialBond'];
      if (gcs > 0) mechs.push('stat/golemConcordatScale');
      push('primordialInvocation', mechs, golemMeta.invocationName,
        formatGolemInvocationLine(golemMeta.monsterId, caster.level, invScale, caster.sheet.get('aoeRadius')),
        'headline', gcs > 0 ? `+${pct(gcs)} per distinct active Golem type` : undefined);
    }
  }

  // ---- use charges (the magazine) ------------------------------------------
  const charges = socketSpec(inst, 'useChargeGraft');
  if (charges) {
    const cap = Math.round(get('chargeCap'));
    if (cap > 0) push('charges', ['stat/chargeCap'], 'Charges', String(cap), 'detail');
  }

  let estimatedHitDps: number | undefined;
  const direct = live.length > 0 && effects.some(fx => fx.type === 'damage') && DIRECT_HIT_DELIVERIES.has(d.type);
  const crit = Math.max(0, Math.min(1, dmgPreview.critChance));
  const averageDirectHit = direct ? (dmgPreview.total.lo + dmgPreview.total.hi) / 2 * (1 + crit * (dmgPreview.critMulti - 1)) : undefined;
  if (averageDirectHit !== undefined
    && !trigger && !attackSequence?.recovery && !instanceUseCharges(inst) && !def.comboChain && !def.requiresGuard
    && !(get('castAsTotem') > 0 && !caster.construct && canPlantSkillTotem(inst))) {
    const mode = instanceCastMode(inst);
    let cycle = 0;
    if (mode === 'cast' && !gatheredCast(inst, mode) && !oc && !instanceStrikeTimings(inst).length && !socketSpec(inst,'guardCast')) {
      const instant = castTime <= CAST_TIMING.instantThreshold;
      const windup = instant ? 0 : Math.max(CAST_TIMING.minBar, castTime);
      const lock = instant ? CAST_TIMING.afterInstant : CAST_TIMING.afterBar;
      cycle = def.cooldownAt === 'press' ? Math.max(windup + lock, def.cooldown > 0 ? cd : 0)
        : windup + Math.max(lock, cd);
    } else if (mode === 'channel' && get('channelPersist') <= 0) {
      const ch = instanceChannel(inst);
      if (ch && ch.release?.pulses !== false && !ch.ramp && !ch.intervalJitter) {
        cycle = Math.max(CAST_TIMING.minPulse, ch.interval / caster.speedFactor(inst));
        push('pulseTime', [speedTopic], 'Pulse interval', secs(cycle));
      }
    }
    if (cycle > 0 && Number.isFinite(cycle)) {
      estimatedHitDps = averageDirectHit / cycle;
    }
  }
  return { rows, estimatedHitDps, averageDirectHit, hasDetail: rows.some(r => r.group === 'detail') };
}
