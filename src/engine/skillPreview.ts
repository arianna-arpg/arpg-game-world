import { summonArtIds } from './summonArtsSpec';
import { CHARGE_DEFS, chargeSingularLabel } from './charges';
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
import { CAST_TIMING, CONTAGION_CFG, effectiveSkillLevel, guardBashSpec, hostSockets, instanceAmalgam, instanceArmature, instanceBaseUseTime, instanceCaparison, instanceCastMode, instanceChannel, instanceChargeCost, instanceChargeUp, instanceChrono, instanceComboChain, instanceConduits, instanceContagion, instanceCultivar, instanceCurseField, instanceDischarge, instanceEffects, instanceEmpower, instanceFollowUps, instanceFuse, instanceGuard, instanceLeyden, instanceOptic, instanceOvercharge, instancePoiseReap, instanceSelfStack, instanceShatterStatus, instanceSideFeasts, instanceStrikeTimings, instanceSyzygy, instanceTelluric, instanceTemporalAnchor, instanceTreeOver, instanceTrigger, instanceTriggerLimit, instanceUseCharges, instanceVariance, instanceWrit, poolReadOf, poolVentRead, SUPPORT_MECHANISMS, UNLEASH_CFG, type ConduitPool, type Delivery } from './skills';
import { FOG_BANKS } from './fog';
import { shoveAuthority } from './mass';
import { FOURTH_WALL_CFG } from './fourthwall';
import { possessPowerFactor } from './possess';
import { WRIT_CFG, writTollInterval } from './writs';
import { OPTIC_CFG } from './optics';
import { ARMATURE_CFG, armatureCapacity, armatureLeashSpan } from './armatures';
import { TELLURIC_CFG, telluricFieldSpan } from './telluric';
import { CAPARISON_CFG, SADDLE_INK, resolveBardingShare } from './caparisons';
import { starBucket, starCapacity } from './celestialArts';
import { SYZYGY_CFG, armillaryCapacity } from './syzygy';
import { CULTIVAR_CFG, cultivarCapacity, cultivarRadiusMult, cultivarStageAndScionMult } from './cultivars';
import { LEYDEN_CFG, kataRoute, computeLeydenSpendBonus, leydenBellCapacity, leydenCatchRadius, leydenChargeCapacity } from './leyden';
import { BESPOKE_ULT_CFG } from './bespokeUltimates';
import { canPlantSkillTotem, constructCapacity, echoCapacity, gatheredCast, overchargeStageCap } from './supportBanks';
import { costWard } from './costward';
import { corpseTargetCount, grimoireForm, instanceTargeting, summonKitIds } from './skills';
import type { Actor } from './actor';
import { MONSTERS } from '../data/monsters';
import { SKILLS } from '../data/skills';
import { replenishingDelivery, replenishShape } from './replenishment';
import { summonBodyLimit, summonContractSlots } from './summonContracts';
import { formatGolemInvocationLine, golemInvocationScale, golemMetaBySkill, formatStanceDanceLine } from './passiveBoonSpec';
import { skillCostFlatBonus, skillDamageBands } from './damage';
import { instanceDelivery, instanceMods, instanceTreeMods, skillContextTags, skillCooldownSeconds, socketSpec, type SkillInstance, FERMENT_CFG, skillCanFerment } from './skills';
import { STATUS_DEFS, tuneAilmentChance } from './status';
import { DAMAGE_TYPES, STAT_TRADES, type DamageType, conversionStat } from './stats';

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
  let pillarCapSig = instanceLeyden(inst) ? caster.leydenCharges + ':' + caster.leydenElement : '';
  if (instanceCultivar(inst) || instanceLeyden(inst)) {
    for (let i = 0; i < caster.skills.length; i++) {
      const sk = caster.skills[i];
      if (sk) pillarCapSig += `${sk.def.id}:${sk.treeNodes?.length ? sk.treeNodes.join(',') : ''}:${previewObjId(instanceMods(sk))};`;
    }
  }
  return `${caster.sheet.revision}:${STAT_TRADES.length}|${caster.level}:${caster.skyfallCastCount}:${caster.meleeStanceToggle ? 1 : 0}:${fermSnap}:${bloodSnap}|${caster.runes.length ? caster.runes.join(',') : ''}|${caster.construct ? 1 : 0}|${guardSig}|${manaSnap}:${lifeSnap}:${Math.round(caster.reservedMana * 100)}:${Math.round(caster.reservedLife * 100)}:${Math.round(caster.maxLife() * 10)}:${Math.round(caster.availableMaxMana() * 10)}|${summonSig}|${barCdr}|${pillarCapSig}#${instStamp}`;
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
    const costNote = cost.esShare && cost.mana > 0
      ? `up to ${pct(cost.esShare)} mana paid from Ward / Energy Shield first`
      : undefined;
    push('cost', ['rule/skillCost', ...(cost.esShare ? ['stat/costToEsShare'] : [])] as [string, ...string[]], 'Cost', parts.join(' + '), 'headline', costNote);
  }
  const allChargeCosts = [
    ...(instanceChargeCost(inst) ? [instanceChargeCost(inst)!] : []),
    ...instanceSideFeasts(inst),
  ];
  allChargeCosts.forEach((cc, cci) => {
    const cName = chargeSingularLabel(cc.charge);
    const ccAmt = cc.amount === 'all'
      ? `All ${cName} charges${cc.optional ? ' (optional)' : ''}`
      : `${cc.amount} ${cName} charge${cc.amount === 1 ? '' : 's'}${cc.optional ? ' (optional)' : ''}`;
    const ccNotes: string[] = [];
    if (cc.damagePerCharge) ccNotes.push(`+${pct(cc.damagePerCharge)} more damage per charge`);
    if (cc.projectilesPerCharge) ccNotes.push(`+${cc.projectilesPerCharge} projectile${cc.projectilesPerCharge === 1 ? '' : 's'} per charge`);
    if (cc.repeatsPerCharge) ccNotes.push(`+${cc.repeatsPerCharge} repeat${cc.repeatsPerCharge === 1 ? '' : 's'} per charge`);
    const ccTopics: [string, ...string[]] = CHARGE_DEFS[cc.charge]
      ? ['charge/' + cc.charge, 'stat/chargeCap_' + cc.charge, 'stat/chargeCap', 'stat/damage']
      : ['stat/chargeCap', 'stat/damage'];
    push(cci === 0 ? 'chargeCost' : `chargeCost_${cci}`, ccTopics, 'Charge expenditure', ccAmt, 'headline', ccNotes.join(' · ') || undefined);
  });
  const gSpec = caster.gaugeSpecOf(inst);
  const gEff = caster.gaugeEff(inst);
  if (gSpec && gEff) {
    const unit = gSpec.unit ?? 'charge';
    const gNotes: string[] = [];
    if (gSpec.cooldownPer) {
      gNotes.push(`shaves ${secs(gSpec.cooldownPer * gEff.gain)} cooldown per ${unit}`);
    }
    if (gSpec.overflow && gEff.cap > gEff.need) {
      gNotes.push(`overflows up to ${gEff.cap} (${Number((gEff.cap / gEff.need).toFixed(2))}× max)`);
    } else if (gSpec.partial && !gSpec.cooldownPer) {
      gNotes.push('may release early at partial power');
    }
    if (Math.abs(gEff.gain - 1) > 0.005) gNotes.push(`${deltaPct(gEff.gain)} gain rate`);
    push('ultimateGauge', ['rule/ultimateGauge', 'stat/gaugeGain', 'stat/gaugeNeed', 'stat/gaugeLockout'],
      'Gathering gauge', `${gEff.need} ${unit}`, 'headline', gNotes.join(' · ') || undefined);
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
  } else if (instanceGuard(inst)) {
    const gSpec = instanceGuard(inst)!;
    push('guardArtCapacity', ['rule/guardStance', 'stat/guardStrength'], 'Guard health', String(Math.round(guardCapacity(caster, inst))), 'headline',
      `${Math.round(gSpec.arcDeg * Math.sqrt(get('aoeRadius')))}° block arc`);
    if (gSpec.maxDuration !== undefined) {
      const holdSec = Math.max(0.05, gSpec.maxDuration + get('guardHoldTime'));
      push('guardDuration', ['rule/guardStance', 'stat/guardHoldTime'], 'Max hold duration', secs(holdSec), 'detail',
        gSpec.moveFactor !== undefined ? `${pct(gSpec.moveFactor)} move speed` : undefined);
    }
    const pWin = gSpec.parry?.window ?? get('guardParry');
    const pMult = (gSpec.parry?.counterMult ?? get('guardParryPower')) + get('parryCounterBonus');
    if (pWin > 0 && pMult > 0) {
      push('guardParry', ['rule/guardStance', 'stat/guardParry', 'stat/guardParryPower'], 'Opening parry',
        `${Number(pMult.toFixed(2))}× counter`, 'headline', `first ${secs(pWin)} · reflects projectiles`);
    }
    const bSpec = guardBashSpec(inst);
    if (bSpec) {
      const inverted = get('bashInvert') > 0;
      push('guardBash', ['rule/guardStance', 'stat/guardStrength', ...(bSpec.stunChance ? ['status/stun'] : [])] as [string, ...string[]],
        'Shield bash', `${Number(bSpec.mult.toFixed(2))}× ${inverted ? 'absorbed damage' : 'remaining guard'}`, 'headline',
        `range ${Math.round(bSpec.range * get('aoeRadius'))}${bSpec.armTime ? ` · arms at ${secs(bSpec.armTime)}` : ''}`);
    }
    if (gSpec.pulse && SKILLS[gSpec.pulse.skillId]) {
      push('guardPulse', ['skill/' + gSpec.pulse.skillId, 'rule/guardStance'], 'Sanctuary pulse',
        `${SKILLS[gSpec.pulse.skillId].name} every ${secs(gSpec.pulse.interval)}`, 'headline');
    }
  }
  const comboChain = instanceComboChain(inst);
  if (comboChain?.skills.length) {
    const stepTopics = comboChain.skills.filter(id => id !== def.id && SKILLS[id]).map(id => 'skill/' + id);
    push('comboChain', ['stat/attackSpeed', ...stepTopics] as [string, ...string[]], 'Combo sequence',
      [def.name, ...comboChain.skills.map(id => SKILLS[id]?.name ?? id)].join(' → '), 'headline',
      `${secs(comboChain.window)} window between presses`);
  }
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
  const baseUse = instanceBaseUseTime(inst);
  const triggered = !!trigger && baseUse <= instanceTriggerLimit(inst);
  const gc = !triggered ? gatheredCast(inst) : undefined;
  const oc = !triggered && !gc && !guardCast ? instanceOvercharge(inst) : undefined;
  const castTime = caster.skillUseTime(inst);
  const stamped = skillCooldownSeconds(caster, inst);
  const cd = stamped > 0 ? stamped / caster.cooldownTickRate(def.id) : 0;
  if (gc) {
    const fillSec = Math.max(0.5, baseUse * (gc.premium ?? 1.5))
      / (caster.speedFactor(inst) * Math.max(0.1, get('brimFill')));
    const bPow = get('brimPower');
    push('gatherTime', [speedTopic, 'stat/brimFill'], 'Full gather time', secs(fillSec), 'headline',
      `${pct((gc.minScale ?? 0.25) * bPow)}–${pct((gc.maxScale ?? 1) * bPow)} release power`);
  } else if (baseUse > 0 && !replenishing && !triggered && !cfAura) {
    const speed = caster.speedFactor(inst);
    const baseUseTime = d.type === 'summon' && d.arts?.summonTime !== undefined
      ? Math.max(0, d.arts.summonTime + get('addedCastTime'))
      : baseUse;
    push('castTime', [speedTopic], tags.has('attack') ? 'Attack time' : 'Cast time',
      secs(castTime), 'headline',
      Math.abs(speed - 1) > 0.005 ? `base ${secs(baseUseTime)}` : undefined);
  }
  if (oc) {
    const stageSec = Math.max(0.2, Math.max(oc.time, baseUse) / (caster.speedFactor(inst) * get('stageProgressRate')));
    const maxSt = overchargeStageCap(caster, oc, tags, extra);
    push('overchargeStages', ['stat/overchargeStages', speedTopic], 'Overcharge stages',
      `Up to ${maxSt} (${secs(stageSec)} each)`, 'headline',
      `+${pct(oc.perStage * get('stageEffect'))} more damage${oc.aoePerStage ? `, +${pct(oc.aoePerStage * get('stageEffect'))} area` : ''} per stage`);
  }
  const cu = !triggered && instanceCastMode(inst) === 'charge' ? instanceChargeUp(inst) : undefined;
  if (cu) {
    const cuSec = Math.max(0.2, cu.maxTime * get('effectDuration'));
    const cuNotes: string[] = [`${pct(cu.minScale ?? 0.5)}–${pct(cu.maxScale ?? 2)} damage`];
    if (cu.aoeScaleMax) cuNotes.push(`up to ${pct(cu.aoeScaleMax)} reach`);
    if (d.type === 'cone' && cu.arcTaper !== undefined && Math.abs(cu.arcTaper - 1) > 0.01) {
      cuNotes.push(`tapers ${Math.round(d.arcDeg * cu.arcTaper)}° → ${Math.round(d.arcDeg)}°`);
    }
    push('chargeUpTime', ['stat/effectDuration', 'stat/damage'], 'Full charge time', secs(cuSec), 'headline',
      cuNotes.join(' · '));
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
    if (d.duration !== undefined) {
      push('projectileDuration', ['stat/effectDuration'], 'Projectile duration', secs(d.duration * get('effectDuration')), 'detail',
        d.rehit ? `re-hits every ${secs(d.rehit)}` : undefined);
    }
    if (projectileArt?.ailmentRamp) push('igniteRamp', ['status/' + projectileArt.ailmentRamp.status], 'Ignite chance growth',
      `+${Math.round(projectileArt.ailmentRamp.perCast * 100)} percentage points per cast`, 'detail', 'Resets when an ignite is applied.');
    const chains = Math.round(get('chainCount'));
    if (chains > 0) push('chains', ['stat/chainCount'], 'Chains', `${chains} time${chains === 1 ? '' : 's'}`, 'detail');
    const baseBounce = d.trajectory?.bounce ?? 0;
    const ricochets = Math.round(caster.sheet.get('projBounce', tags, extra, baseBounce));
    if (ricochets > 0) push('projBounce', ['stat/projBounce'], 'Terrain ricochets', `${ricochets} time${ricochets === 1 ? '' : 's'}`, 'detail');
    const fStyle = get('fireSalvo') > 0 ? 'salvo' : get('fireVolley') > 0 ? 'volley' : (d.fire ?? 'fan');
    if (fStyle === 'salvo') {
      const sInt = (d.salvoInterval ?? 0.09) / Math.max(0.2, caster.speedFactor(inst));
      push('projFireStyle', [speedTopic], 'Firing pattern', `Salvo (${secs(sInt)} per shot)`, 'headline', 'tracks live aim per shot');
    } else if (fStyle === 'volley') {
      const vGap = Math.round((d.volleySpacing ?? 34) * get('volleySpacing'));
      push('projFireStyle', ['stat/volleySpacing'], 'Firing pattern', `Parallel volley (${vGap} spacing)`, 'headline',
        d.trajectory?.arcTo ? 'converges onto aim point' : undefined);
    } else if (d.ring) {
      push('projFireStyle', ['stat/projectileCount'], 'Firing pattern', '360° ring nova', 'headline');
    }
    const retMode = d.returns === 'caster' ? 'Returns to caster' : d.returns === 'origin' ? 'Returns to origin' : undefined;
    if (retMode) {
      push('projReturnMode', ['stat/projReturn'], 'Return flight', retMode, 'detail', 'strikes targets again on the return leg');
    }
    const recChance = caster.sheet.get('projRecurve', tags, extra, d.trajectory?.recurve?.chance ?? 0);
    if (recChance > 0) {
      push('projRecurve', ['stat/projRecurve'], 'Recurve re-strike', pct(Math.min(1, recChance)), 'detail',
        `decays ×${Number((d.trajectory?.recurve?.decay ?? 0.8).toFixed(2))} per return`);
    }
    if (d.trajectory?.zigzag) {
      push('projZigzag', ['stat/projectileSpeed'], 'Zig-zag kinks', `±${d.trajectory.zigzag.angleDeg}° every ${secs(d.trajectory.zigzag.interval)}`, 'detail',
        d.trajectory.zigzag.shed ? `sheds ${d.trajectory.zigzag.shed} splinter${d.trajectory.zigzag.shed === 1 ? '' : 's'} per turn` : undefined);
    }
    if (d.plantOnLand) {
      const pDur = secs(d.plantOnLand.duration * get('effectDuration'));
      const beam = d.plantOnLand.embed?.beam;
      const detId = d.plantOnLand.embed?.detonateSkillId;
      const rearmIcd = caster.sheet.get('embedIcd', tags, extra, d.plantOnLand.embed?.icd ?? 0);
      const pTopics: [string, ...string[]] = detId && SKILLS[detId]
        ? ['rule/embedNetwork', 'skill/' + detId, 'stat/tetherDamage', 'stat/effectDuration']
        : ['rule/embedNetwork', 'stat/tetherDamage', 'stat/effectDuration'];
      const beamScale = beam ? (beam.damageScale ?? 0.5) * get('tetherDamage') * Math.max(0, get('catenaryDamage')) : 0;
      const pNotes: string[] = [];
      if (beam) pNotes.push(`links within ${Math.round((beam.range ?? 320) * Math.max(0.25, get('armatureRange')))}`);
      pNotes.push(`lasts ${pDur}`);
      if (rearmIcd > 0) pNotes.push(`re-arms every ${secs(rearmIcd)}`);
      push('projPlant', pTopics, 'Planted anchor', beam ? `${pct(beamScale)} beam every ${secs(beam.interval)}` : `Lasts ${pDur}`, 'headline',
        beam || rearmIcd > 0 ? pNotes.join(' · ') : undefined);
    }
    const baseFrameBounce = d.trajectory?.frameBounce ?? 0;
    const frameBounces = Math.round(caster.sheet.get('projFrameBounce', tags, extra, baseFrameBounce));
    if (frameBounces > 0) {
      push('projFrameBounce', ['stat/projFrameBounce', 'rule/fourthWall'], 'Vision-edge rebounds',
        `${frameBounces} time${frameBounces === 1 ? '' : 's'}`, 'headline',
        baseFrameBounce > 0 && frameBounces !== baseFrameBounce ? `base ${baseFrameBounce}` : 're-arms range and hit ledger');
    }
    const bds = get('bounceDamageScale');
    if (bds > 0) push('bounceDamageScale', ['stat/bounceDamageScale'], 'Damage per bounce', `+${pct(bds)} more`, 'detail');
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
  if (d.type === 'storm') {
    const bonus = Math.round(get('stormCount'));
    const strikeText = typeof d.count === 'number'
      ? String(Math.max(1, d.count + bonus))
      : `${Math.max(1, d.count[0] + bonus)}–${Math.max(1, d.count[1] + bonus)}`;
    const posture = d.sky ? 'strikes all creatures in reach'
      : d.cycleEnemies ? 'cycles across standing foes'
      : d.atEnemies ? 'tracks nearby foes' : undefined;
    push('stormStrikes', ['stat/stormCount'], 'Storm strikes', strikeText, 'headline',
      bonus !== 0 && typeof d.count === 'number' ? `base ${d.count}${posture ? ' · ' + posture : ''}` : posture);
  }
  if (d.type === 'carom') {
    const rideStatus = d.status ?? 'caroming';
    const locked = !!STATUS_DEFS[rideStatus]?.frameLock;
    const maxStacks = d.maxBounceStacks ?? FOURTH_WALL_CFG.carom.maxBounceStacks;
    const dmgPct = d.bounceDamagePct ?? FOURTH_WALL_CFG.carom.bounceDamagePct;
    const spdPct = d.bounceSpeedPct ?? FOURTH_WALL_CFG.carom.bounceSpeedPct;
    push('caromDuration', ['stat/effectDuration', 'rule/fourthWall'], 'Carom flight', secs(d.duration * durScale), 'headline',
      locked ? 'locks the edge of your vision' : 'free-roaming horizon');
    push('caromStacks', ['rule/fourthWall', 'status/' + rideStatus], 'Max rebound stacks', String(maxStacks), 'detail',
      `+${pct(dmgPct)} damage & +${pct(spdPct)} speed per rebound`);
  }
  if (d.type === 'cone' && d.beamFx) {
    const chBeam = instanceCastMode(inst) === 'channel' ? instanceChannel(inst) : undefined;
    const turnNote = chBeam?.turnRate
      ? `${Math.round(chBeam.turnRate * get('channelTurnRate') * 180 / Math.PI)}°/s sweep`
      : undefined;
    push('beamReach', ['stat/aoeRadius', ...(chBeam?.turnRate ? ['stat/channelTurnRate'] : [])] as [string, ...string[]],
      'Beam geometry', `${Math.round(d.range * get('aoeRadius'))} reach · ${Math.round(d.arcDeg)}° arc`, 'headline', turnNote);
  }
  if (d.type === 'dash') {
    const phases = d.phase || get('terminalPhaseShock') > 0 || get('phasing') > 0;
    push('dashDistance', ['stat/moveSpeed', 'stat/aoeRadius'], 'Dash distance', String(Math.round(d.distance)), 'headline',
      phases ? `phases through foes · width ${Math.round(d.width * get('aoeRadius'))}` : `width ${Math.round(d.width * get('aoeRadius'))}`);
    if (d.decoyDuration) {
      push('dashDecoy', ['stat/effectDuration'], 'Taunting decoy', secs(d.decoyDuration * durScale), 'headline');
    }
    if (d.trailZone) {
      push('dashTrail', ['stat/effectDuration', 'stat/aoeRadius'], 'Wake trail',
        `${pct(d.trailZone.damageScale ?? 0.3)} every ${secs(d.trailZone.tickInterval ?? 0.4)}`, 'detail',
        `lasts ${secs(d.trailZone.duration * durScale)} · radius ${Math.round(d.trailZone.radius * get('aoeRadius'))}`);
    }
  }
  if (d.type === 'blink') {
    const bNotes: string[] = [];
    if (d.behindTarget) bNotes.push('arrives behind targeted enemy');
    else if (d.delay) bNotes.push(`arrives after ${secs(d.delay)}`);
    if (get('moveExplode') > 0) bNotes.push('erupts on departure & arrival');
    push('blinkRange', ['stat/cooldownRecovery'], 'Teleport range', String(Math.round(d.range)), 'headline',
      bNotes.length ? bNotes.join(' · ') : undefined);
  }
  if (def.backstabMult && def.backstabMult > 0) {
    push('backstabMult', ['stat/ambushBonus', 'stat/damage'], 'Backstab bonus', `+${pct(def.backstabMult)} more from behind`, 'headline');
  }
  if (d.type === 'aura') {
    if (d.mode === 'duration' && d.duration) {
      push('auraDuration', ['stat/effectDuration'], 'Form duration', secs(d.duration * durScale), 'headline',
        Math.abs(durScale - 1) > 0.005 ? `base ${secs(d.duration)}` : undefined);
    }
    if (d.shellGuard) {
      const sMax = Math.round(d.shellGuard.max * get('guardStrength') * get('artPotency'));
      push('auraShellGuard', ['rule/shellGuard', 'stat/guardStrength'], 'Carapace shell',
        `${sMax} (${d.shellGuard.arcDeg ?? 180}° ${d.shellGuard.side ?? 'rear'})`, 'headline',
        `recharges after ${secs(d.shellGuard.regenDelay ?? 3)}`);
    }
    if (d.seal) {
      push('auraLifeSeal', ['rule/lifeSeal', 'stat/damageTaken'], 'Life seal',
        `Up to ${pct(d.seal.drCap ?? 0.6)} less damage taken`, 'headline',
        d.seal.stagger ? `locks life · staggers ${pct(d.seal.stagger)} of hits` : 'locks life while active');
    }
    if (d.onDeactivate && SKILLS[d.onDeactivate.skillId]) {
      const od = d.onDeactivate;
      const odNotes: string[] = [];
      if (od.scalePerSec) odNotes.push(`+${pct(od.scalePerSec)}/s held (max ${Number((od.maxScale ?? 5).toFixed(1))}×)`);
      if (od.missingLifeScale) odNotes.push(`up to +${pct(od.missingLifeScale)} from missing life`);
      push('auraDeactivate', ['skill/' + od.skillId, 'stat/damage'], 'Release payload', SKILLS[od.skillId].name, 'headline',
        odNotes.join(' · ') || undefined);
    }
  }
  if (instanceCastMode(inst) === 'channel' && !gc) {
    const chSpec = instanceChannel(inst);
    if (chSpec) {
      if (chSpec.maxHold !== undefined) {
        push('channelMaxHold', ['stat/effectDuration', speedTopic], 'Max channel hold', secs(chSpec.maxHold * durScale), 'headline',
          chSpec.move === 'immobile' ? 'stationary' : chSpec.move === 'slowed' ? `${pct(chSpec.moveFactor ?? 0.5)} move speed` : 'full move speed');
      }
      const rampStatBonus = get('channelRamp') > 0 ? get('channelRamp') * get('channelRampMaxTime') : 0;
      if ((chSpec.ramp && chSpec.ramp.max > 0) || rampStatBonus > 0) {
        const maxRampBonus = (chSpec.ramp?.max ?? 0) + rampStatBonus;
        const perSec = (chSpec.ramp?.per ?? 0) + (get('channelRamp') > 0 ? get('channelRamp') : 0);
        push('channelRamp', [speedTopic, 'stat/damage', ...(rampStatBonus > 0 ? ['stat/channelRamp', 'stat/channelRampMaxTime'] : [])] as [string, ...string[]], 'Channel ramp', `Up to +${pct(maxRampBonus)} more`, 'headline',
          chSpec.ramp?.curve && chSpec.ramp.curve !== 'linear' ? `${chSpec.ramp.curve} growth` : `+${pct(perSec)}/s held`);
      }
      if (chSpec.release?.dmgRamp) {
        push('channelRelease', ['stat/damage', ...(chSpec.release.aoeRamp ? ['stat/aoeRadius'] : [])] as [string, ...string[]],
          'Release finale', `Up to +${pct(chSpec.release.dmgRamp.max)} more`, 'headline',
          chSpec.release.aoeRamp ? `up to +${pct(chSpec.release.aoeRamp.max)} area` : undefined);
      }
      if (chSpec.persist) {
        const persistCap = (chSpec.persist.maxDuration ?? 8) * durScale;
        push('channelPersist', ['stat/effectDuration'], 'Autonomous persist', `Up to ${secs(persistCap)}`, 'headline',
          `${secs(chSpec.persist.perHeldSec * durScale)} per second held`);
      }
      if (chSpec.brim) {
        const bFill = chSpec.brim.fillTime / (caster.speedFactor(inst) * Math.max(0.1, get('brimFill')));
        const bPow = get('brimPower');
        push('channelBrim', [speedTopic, 'stat/brimFill'], 'Brim gather time', secs(bFill), 'headline',
          `${pct((chSpec.brim.minScale ?? 0.25) * bPow)}–${pct((chSpec.brim.maxScale ?? 1) * bPow)} release power${chSpec.brim.autoRelease ? ' · auto-releases at full' : ''}`);
      }
    }
  }
  const conduits = instanceConduits(inst);
  if (conduits.length) {
    const poolLabel = (k: ConduitPool): string =>
      k === 'es' ? 'Energy shield' : k[0].toUpperCase() + k.slice(1);
    const cEff = get('conduitEfficiency');
    const cRate = get('conduitRate');
    conduits.forEach((sp, ci) => {
      const ratio = Number((sp.ratio * cEff).toFixed(2));
      const drainNotes: string[] = [];
      if (sp.drainPct) drainNotes.push(`${pct(sp.drainPct * cRate)}/s`);
      if (sp.floor !== undefined && sp.floor > 0) drainNotes.push(`above ${pct(sp.floor)} floor`);
      push(`conduit_${ci}`, ['rule/resourceConduit', 'stat/conduitEfficiency', 'stat/conduitRate'],
        'Resource conduit', `${poolLabel(sp.from)} → ${poolLabel(sp.to)} (${ratio}:1)`, 'headline',
        drainNotes.join(' ') || undefined);
    });
  }
  const sStack = instanceSelfStack(inst);
  if (sStack) {
    push('selfStack', ['stat/effectDuration', 'stat/damage'], 'Mantra / self-stacks',
      `Up to ${sStack.maxStacks} stack${sStack.maxStacks === 1 ? '' : 's'}`, 'detail',
      `lasts ${secs(sStack.duration * durScale)}`);
  }
  const followUps = instanceFollowUps(inst);
  if (followUps.length) {
    const grouped = new Map<string, { delays: number[]; chance?: number; scaleWithUse?: boolean }>();
    for (const fu of followUps) {
      if (!SKILLS[fu.skillId]) continue;
      let g = grouped.get(fu.skillId);
      if (!g) { g = { delays: [], chance: fu.chance, scaleWithUse: fu.scaleWithUse }; grouped.set(fu.skillId, g); }
      g.delays.push(fu.delay ?? 0.35);
      if (fu.scaleWithUse) g.scaleWithUse = true;
    }
    let fi = 0;
    for (const [sid, g] of grouped) {
      const fuDef = SKILLS[sid]!;
      const countNote = g.delays.length > 1 ? ` ×${g.delays.length}` : '';
      const chanceNote = g.chance !== undefined && g.chance < 1 ? `${pct(g.chance)} chance · ` : '';
      const scaleNote = g.scaleWithUse ? ' · scales with gather' : '';
      push(`followUp_${fi++}_${sid}`, ['skill/' + sid], 'Follow-up payload',
        `${fuDef.name}${countNote}`, 'headline',
        `${chanceNote}after ${g.delays.map(secs).join(', ')}${scaleNote}`);
    }
  }
  const poolRead = poolReadOf(caster, inst);
  if (poolRead) {
    const pl = poolRead.spec;
    push('poolCap', ['rule/damagePool', 'stat/poolCap'], 'Reservoir capacity', String(Math.round(poolRead.cap)), 'headline',
      `min ${Math.round(poolRead.min)} to release`);
    const vent = poolVentRead(caster, inst);
    if (vent) {
      push('poolRelease', ['rule/damagePool', 'stat/damage', 'stat/aoeRadius'], 'Reservoir release', `${dmg(vent.rate)}/s vent`, 'headline',
        `radius ${Math.round(vent.radius)} · toggles on/off`);
    } else if (pl.release.mode === 'burst') {
      const burstTags = skillContextTags(def, [pl.damageType]);
      const dmgScale = caster.sheet.get('damage', burstTags, extra);
      const rad = Math.round(pl.release.radius * caster.sheet.get('aoeRadius', tags, extra));
      push('poolRelease', ['rule/damagePool', 'stat/damage', 'stat/aoeRadius'], 'Reservoir release', `${pct((pl.release.ratio ?? 1) * dmgScale)} of banked pool`, 'headline',
        `burst radius ${rad}`);
    }
  }
  const chronoSpec = instanceChrono(inst);
  if (chronoSpec) {
    const exNote = chronoSpec.exempt === 'team' ? 'allies act freely'
      : chronoSpec.exempt === 'caster' ? 'you act freely'
      : 'pack acts freely';
    push('chronoStop', ['rule/stasisChrono', 'stat/effectDuration'], 'Time-stop field',
      secs(chronoSpec.duration * durScale), 'headline', exNote);
  }
  const fuseSpec = instanceFuse(inst);
  if (fuseSpec) {
    const fuseSec = fuseSpec.delay * get('fuseDelay');
    const fPow = get('fusePower');
    push('fuseDelay', ['rule/doomFuse', 'stat/fuseDelay', 'stat/fusePower'], 'Fuse delay', secs(fuseSec), 'headline',
      Math.abs(fPow - 1) > 0.005 ? `${pct(fPow)} fuse power` : (Math.abs(fuseSec - fuseSpec.delay) > 0.005 ? `base ${secs(fuseSpec.delay)}` : undefined));
  }
  const pReap = instancePoiseReap(inst);
  if (pReap) {
    push('poiseReap', ['stat/poiseDamage', 'stat/damage'], 'Broken-poise reap', `${pct(pReap.mult)} target max poise`, 'headline',
      'added flat physical damage vs staggered targets');
  }
  const shatSpec = instanceShatterStatus(inst);
  if (shatSpec?.statuses.length) {
    const stTopics = shatSpec.statuses.filter(id => STATUS_DEFS[id]).map(id => 'status/' + id);
    push('shatterStatus', ['stat/damage', ...stTopics] as [string, ...string[]], 'Status shatter',
      shatSpec.perStack ? `+${pct(shatSpec.mult - 1)} more per stack` : `${pct(shatSpec.mult - 1)} more damage`, 'headline',
      `consumes ${shatSpec.statuses.map(id => STATUS_DEFS[id]?.label ?? id).join(' / ')}`);
  }
  const amalgam = instanceAmalgam(inst);
  if (amalgam) {
    const mName = MONSTERS[amalgam.monsterId]?.name ?? amalgam.monsterId;
    const amDur = (amalgam.duration ?? 20) * durScale;
    push('amalgamColossus', ['rule/amalgamFusion', 'stat/effectDuration'], 'Fused colossus', mName, 'headline',
      `consumes up to ${amalgam.cap} minions · lasts ${secs(amDur)}`);
    push('amalgamScaling', ['rule/amalgamFusion', 'stat/minionDamage', 'stat/minionLife'], 'Per minion fed',
      `+${pct(amalgam.perMinion.damage)} damage, +${pct(amalgam.perMinion.life)} life`, 'detail');
  }
  const empSpec = instanceEmpower(inst);
  if (empSpec) {
    const empParts: string[] = [];
    if (empSpec.dmgPerPower) empParts.push(`+${pct(empSpec.dmgPerPower)} more damage / power`);
    if (empSpec.buffPerPower) empParts.push(`grants ${empSpec.buffPerPower.label ?? empSpec.buffPerPower.id} per power`);
    if (empParts.length) {
      push('crowdEmpower', ['rule/crowdEmpower', 'stat/damage', 'stat/aoeRadius'], 'Crowd empowerment',
        empParts.join(' · '), 'headline', `tallies weighted foes within ${Math.round(empSpec.radius)} (bosses count ×6)`);
    }
  }
  const contSpec = instanceContagion(inst);
  if (contSpec) {
    const cSkill = contSpec.skillId && SKILLS[contSpec.skillId] ? SKILLS[contSpec.skillId] : def;
    const cTopics: [string, ...string[]] = contSpec.skillId && contSpec.skillId !== def.id && SKILLS[contSpec.skillId]
      ? ['rule/contagionSpread', 'skill/' + contSpec.skillId]
      : ['rule/contagionSpread', 'stat/damage'];
    const maxGen = Math.min(CONTAGION_CFG.maxGenerations, contSpec.maxGenerations ?? CONTAGION_CFG.maxGenerations);
    push('contagion', cTopics, 'Contagion spread', `${pct(contSpec.chance)} (${cSkill.name})`, 'headline',
      `up to ${maxGen} generation${maxGen === 1 ? '' : 's'} · ${pct(contSpec.damageScale ?? 1)} payload`);
  }
  const disSpec = instanceDischarge(inst);
  if (disSpec) {
    const disTopics: [string, ...string[]] = CHARGE_DEFS[disSpec.charge]
      ? ['rule/staticDischarge', 'charge/' + disSpec.charge, 'stat/chargeCap_' + disSpec.charge, 'stat/chargeCap', 'stat/aoeRadius']
      : ['rule/staticDischarge', 'stat/chargeCap', 'stat/aoeRadius'];
    push('discharge', disTopics, 'Static discharge',
      `${pct(disSpec.damageScale ?? 0.6)} every ${secs(disSpec.interval)}`, 'headline',
      `spends 1 ${chargeSingularLabel(disSpec.charge)} · range ${Math.round(disSpec.range * get('aoeRadius'))}${disSpec.intervalPerCharge ? ` (−${secs(disSpec.intervalPerCharge)}/charge)` : ''}`);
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
    if (fx.type === 'reduceCooldowns') {
      const parts: string[] = [];
      if (fx.seconds) parts.push(`−${secs(fx.seconds)}`);
      if (fx.fraction) parts.push(`−${pct(fx.fraction)} remaining`);
      if (parts.length) push('reduceCooldowns', ['stat/cooldownRecovery'], 'Cooldown rewind', parts.join(' & '), 'headline', 'applies to all other arts');
    }
    if (fx.type === 'weaveRunes' && fx.runes.length) {
      push('weaveRunes', ['rule/runeInvocation', 'stat/runeCap'], 'Runes woven',
        fx.runes.map(r => RUNE_INFO[r]?.label ?? r).join(' · '), 'headline',
        fx.autoInvoke ? 'triggers free Invocation release' : 'inscribes into Invocation bank');
    }
    if (fx.type === 'shedRemnants' && fx.count > 0) {
      const remG = caster.gaugeSpecOf(inst);
      const remOver = remG?.overflow && (remG.bankMult ?? 1) > 1
        ? ` · up to ${Math.round(fx.count * (remG.bankMult ?? 1))} at max overflow`
        : '';
      push('shedRemnants', ['rule/elementalRemnants', 'stat/remnantChance'], 'Elemental remnants',
        `${fx.count} orb${fx.count === 1 ? '' : 's'}`, 'headline', `${fx.elements.join(' / ')}${remOver}`);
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
  const writ = instanceWrit(inst);
  if (writ) {
    const baseMax = writ.maxActive ?? WRIT_CFG.maxActive;
    const maxActive = Math.max(1, baseMax + Math.round(get('writMaxCount')+get('constructMaxCount')));
    push('writCap', ['rule/livingWrit', 'stat/writMaxCount'], 'Scrolls per Art', String(maxActive), 'headline',
      maxActive !== baseMax ? `base ${baseMax}` : undefined);
    const perHost = Math.max(1, (writ.maxPerTarget ?? WRIT_CFG.maxPerTarget) + Math.round(get('writPerTarget')));
    if (perHost > 1) {
      push('writPerHost', ['stat/writPerTarget', 'rule/livingWrit'], 'Writs per host', String(perHost), 'headline');
    }
    const tollSec = writTollInterval(writ.interval, caster.speedFactor(inst), get('writTickRate'));
    const mode = writ.mode;
    if (mode.kind === 'wax') {
      push('writFuse', ['stat/effectDuration'], 'Seal melts in', secs(writ.boundDuration * durScale), 'headline',
        'Meteor lands ' + secs(mode.delay) + ' later');
    } else if ('maxStages' in mode && mode.kind !== 'ramp') {
      const label = mode.kind === 'rod' ? 'Stored sparks' : mode.kind === 'frost' ? 'Inward shards' : 'Stamps per bearer';
      push('writStages', ['rule/livingWrit'], label, String(mode.maxStages), 'headline');
    }
    if (mode.kind !== 'wax') push('writInterval', [speedTopic, 'stat/writTickRate'], 'maxStages' in mode ? 'Stage interval' : 'Toll interval', secs(tollSec), 'headline',
      Math.abs(tollSec - writ.interval) > 0.005 ? `base ${secs(writ.interval)}` : undefined);
    if (writ.mode.kind === 'ramp') {
      push('writVerdict', ['rule/livingWrit'], 'Indictment verdict', `At ${writ.mode.maxStages} stages`, 'headline',
        `+${pct(writ.mode.stageBonus)} verdict damage per stage`);
    }
    if (writ.mode.kind === 'arc') {
      const arcs = Math.max(0, writ.mode.targets + Math.round(get('chainCount')));
      if (arcs > 0) {
        push('writArcs', ['stat/chainCount', 'rule/livingWrit'], 'Arcs per toll', `${arcs} target${arcs === 1 ? '' : 's'}`, 'detail');
      }
    }
    push('writBoundDuration', ['stat/effectDuration', 'rule/livingWrit'], 'Bound duration', secs(writ.boundDuration * durScale), 'detail',
      `waits ${secs((writ.unboundDuration ?? WRIT_CFG.unboundDuration) * durScale)} unbound`);
    const surge = get('writSurgeDamage');
    if (surge > 0) {
      push('writSurge', ['stat/writSurgeDamage'], 'Passage burst', pct(surge), 'detail', 'on bearer death or revocation');
    }
  }
  const optic = instanceOptic(inst);
  if (optic) {
    if (d.type === 'construct') {
      const cap = constructCapacity(caster, inst, d.maxActive);
      push('opticCap', ['stat/constructMaxCount', 'rule/catoptricOptics'], 'Active apparatuses', String(cap), 'headline',
        cap !== d.maxActive ? `base ${d.maxActive}` : undefined);
    }
    const gainMult = Math.max(0.1, get('opticGain'));
    const effGain = Number((optic.gain * gainMult).toFixed(2));
    push('opticGain', ['rule/catoptricOptics', 'stat/opticGain'], 'Magnification', `${effGain}×`, 'headline',
      Math.abs(gainMult - 1) > 0.005 ? `base ${optic.gain}×` : undefined);
    const splits = Math.max(1, (optic.splitCount ?? 1) + Math.round(get('opticSplitCount')));
    if (splits > 1) {
      push('opticSplits', ['stat/opticSplitCount', 'rule/catoptricOptics'], 'Refracted beams', `${splits}`, 'headline');
    }
    if (d.type === 'construct' && !def.ultimate) {
      push('mirrorSize', ['stat/aoeRadius'], 'Mirror footprint', Math.round(64 * get('aoeRadius')) + ' × ' + Math.round(38 * get('aoeRadius')), 'headline',
        'A fitting enemy is held for 1.6 seconds. A shot into occupied glass shatters it.');
      if (optic.kind === 'prism') push('opticSpectrum', ['rule/catoptricOptics'], 'Spectrum', 'One ray per damage type', 'detail');
    }
    if (d.type === 'construct' && d.interval && def.ultimate) {
      const glintSec = d.interval / Math.max(0.2, get('constructCastRate'));
      push('opticGlintInterval', ['stat/constructCastRate', 'rule/catoptricOptics'], 'Glint interval', secs(glintSec), 'detail',
        Math.abs(glintSec - d.interval) > 0.005 ? `base ${secs(d.interval)}` : undefined);
    }
    const maxBounces = Math.max(1, OPTIC_CFG.defaultBounces + Math.round(get('opticBounceCount')));
    push('opticBounces', ['stat/opticBounceCount', 'rule/catoptricOptics'], 'Apparatus bounces', String(maxBounces), 'detail');
    const reachMult = Math.max(0.25, get('opticRange'));
    const aimReach = Math.round((optic.aimRadius ?? OPTIC_CFG.aimRadius) * reachMult);
    const placeReach = d.type === 'construct' && d.placeRange ? Math.round(d.placeRange * reachMult) : undefined;
    push('opticReach', ['stat/opticRange', 'rule/catoptricOptics'], 'Placement reach', String(placeReach ?? aimReach), 'detail');
    const flare = (optic.flareScale ?? 0) + get('opticFlareDamage');
    if (flare > 0) {
      push('opticFlare', ['stat/opticFlareDamage', 'stat/aoeRadius'], 'Focal flare', pct(flare), 'detail',
        `radius ${Math.round((optic.flareRadius ?? OPTIC_CFG.flareRadius) * get('aoeRadius'))}`);
    }
  } else {
    const canRefract = d.type === 'projectile'
      || (d.type === 'cone' && (!!d.beamFx || (def.tags.includes('spell') && d.arcDeg <= 38)));
    const bounceBonus = Math.round(get('opticBounceCount'));
    if (canRefract && (def.tags.includes('optic') || bounceBonus > 0)) {
      const maxBounces = Math.max(1, OPTIC_CFG.defaultBounces + bounceBonus);
      push('opticBounces', ['stat/opticBounceCount', 'rule/catoptricOptics'], 'Apparatus bounces', String(maxBounces), 'detail',
        bounceBonus > 0 ? `base ${OPTIC_CFG.defaultBounces}` : undefined);
    }
    if (d.type === 'cone' && canRefract) {
      const bds = get('bounceDamageScale');
      if (bds > 0) push('bounceDamageScale', ['stat/bounceDamageScale'], 'Damage per bounce', `+${pct(bds)} more`, 'detail');
    }
  }
  const armature = instanceArmature(inst);
  if (armature) {
    const baseMax = d.type === 'construct' ? (d.maxActive ?? 1) : 1;
    const cap = armatureCapacity(baseMax, get('armatureMaxCount'), get('constructMaxCount'));
    push('armatureCap', ['stat/armatureMaxCount', 'stat/constructMaxCount', 'rule/boneArmature'], 'Active armatures', String(cap), 'headline',
      cap !== baseMax ? `base ${baseMax}` : undefined);
    const gainMult = Math.max(0.2, get('armatureGain'));
    const effRelay = armature.relayGain * gainMult;
    if (armature.puppet) push('armatureRelay', ['rule/boneArmature'], 'Cast origin', armature.kind === 'manikin' ? 'Next spell' : 'Attacks', 'headline', 'from the puppet');
    else push('armatureRelay', ['rule/boneArmature', 'stat/armatureGain'], 'Relay projection', pct(effRelay), 'headline',
      Math.abs(gainMult - 1) > 0.005 ? `base ${pct(armature.relayGain)}` : 'projects direct casts');
    const arrScale = (armature.arrivalScale ?? 1) * gainMult;
    const arrRad = Math.round((armature.arrivalRadius ?? ARMATURE_CFG.arrivalRadius) * get('aoeRadius'));
    push('armatureArrival', ['stat/armatureGain', 'stat/aoeRadius'], 'Arrival slam', pct(arrScale), 'detail', `radius ${arrRad}`);
    const swpScale = (armature.sweepScale ?? ARMATURE_CFG.sweepScale) * gainMult;
    push('armatureSweep', ['stat/armatureGain', 'rule/boneArmature'], 'Transit sweep', pct(swpScale), 'detail', 'on re-press glide');
    const catMult = Math.max(0, get('catenaryDamage')) * Math.max(0, get('tetherDamage'));
    const catScale = (armature.catenaryScale ?? ARMATURE_CFG.catenaryScale) * catMult * gainMult;
    const catInt = Math.max(0.16, (armature.catenaryInterval ?? ARMATURE_CFG.catenaryInterval) / Math.max(0.4, get('constructCastRate')));
    const catWid = Math.round((armature.catenaryWidth ?? ARMATURE_CFG.catenaryWidth) * Math.max(0.5, get('aoeRadius')) * Math.max(0.5, get('tetherWidth')));
    if (!armature.puppet) push('armatureCatenary', ['stat/catenaryDamage', 'stat/tetherDamage', 'stat/tetherWidth', 'stat/constructCastRate', 'rule/boneArmature'], 'Catenary wire', `${pct(catScale)} / ${secs(catInt)}`, 'detail',
      `width ${catWid}`);
    const rangeMult = Math.max(0.25, get('armatureRange'));
    const leash = Math.round(armatureLeashSpan(armature, rangeMult));
    const placeReach = d.type === 'construct' && d.placeRange ? Math.round(d.placeRange * rangeMult) : undefined;
    if (armature.puppet) push('armatureSpan', ['stat/armatureRange'], 'Placement range', String(placeReach), 'detail');
    else push('armatureSpan', ['stat/armatureRange', 'rule/boneArmature'], 'Tether span', String(leash), 'detail',
      placeReach !== undefined ? `places up to ${placeReach}` : undefined);
    if (!armature.puppet && armature.pulseInterval && (armature.pulseScale ?? 0) > 0) {
      const pInt = Math.max(0.25, armature.pulseInterval / Math.max(0.4, get('constructCastRate')));
      push('armaturePulse', ['stat/armatureGain', 'stat/constructCastRate'], 'Stage pulse', `${pct((armature.pulseScale ?? 0.4) * gainMult)} / ${secs(pInt)}`, 'detail');
    }
  } else if (socketSpec(inst, 'chosenProxy')) {
    push('armatureOrigin', ['rule/boneArmature'], 'Cast origin', 'Aimed construct', 'headline',
      'Aim at your construct to cast there at 80% damage. Other Manikins repeat a spell at that spot.');
  } else if (!def.tags.includes('armature') && get('armatureOrigin') > 0) {
    push('armatureOrigin', ['stat/armatureOrigin', 'rule/boneArmature'], 'Cast origin', 'Active Armature / Proxy', 'headline',
      'projects from active Armature or Echo proxy; falls back to caster');
  }
  const telluric = instanceTelluric(inst);
  if (telluric) {
    const gainMult = Math.max(0.2, get('telluricGain'));
    const rangeMult = Math.max(0.25, get('telluricRange'));
    const poleLabel = telluric.pole === 'boreal_pole' ? 'Boreal (+)'
      : telluric.pole === 'austral_pole' ? 'Austral (−)'
      : 'Alternating (+/−)';
    push('telluricPole', ['rule/telluricMagnetism', 'status/boreal_pole', 'status/austral_pole'], telluric.kind === 'terrella' ? 'Excitation' : 'Pole stamp', telluric.kind === 'filings' || telluric.kind === 'maul' ? 'Random on uncharged' : telluric.kind === 'terrella' ? 'Full-strength pole' : poleLabel, 'headline');
    if (telluric.kind === 'terrella') {
      const cap = 1 + Math.max(0, Math.round(get('telluricMaxPoles')));
      push('telluricCap', ['stat/telluricMaxPoles','rule/telluricMagnetism'], 'Branded enemies', String(cap), 'headline');
      push('telluricField', ['stat/telluricRange','stat/aoeRadius'], 'Projectile pull radius',
        String(Math.round((telluric.fieldRadius ?? 66)*rangeMult*get('aoeRadius'))),'detail');
      push('telluricPulse',['stat/constructCastRate'],'Brand tick',secs((telluric.pulseInterval ?? 1)/Math.max(.4,get('constructCastRate'))),'detail');
    } else if (telluric.kind === 'filings') {
      push('telluricHalo', ['rule/telluricMagnetism'], 'Stored filings','Up to 6','headline','Each nearby impact banks one aimed projectile.');
      push('telluricHaloSplinter',['stat/telluricRange'],'Collection radius',String(Math.round((telluric.fieldRadius ?? 140)*rangeMult)),'detail');
    } else if (telluric.kind === 'halo') {
      const hDur = (telluric.haloDuration ?? 5.5) * durScale;
      const hInt = Math.max(0.2, (telluric.haloInterval ?? 0.65) / Math.max(0.5, caster.speedFactor(inst)));
      const hScale = (telluric.haloScale ?? 0.45) * gainMult;
      push('telluricHalo', ['stat/telluricGain', 'stat/effectDuration', 'rule/telluricMagnetism'], 'Shrapnel orbit', `${pct(hScale)} / ${secs(hInt)}`, 'headline',
        `lasts ${secs(hDur)}`);
      push('telluricHaloSplinter', ['stat/telluricGain', 'stat/telluricRange'], 'Clash rail-splinter', pct(hScale * 1.15), 'detail',
        `range ${Math.round(telluricFieldSpan(340, rangeMult))}`);
    } else if (telluric.kind === 'lance') {
      push('telluricLanceSeek', ['stat/telluricRange', 'rule/telluricMagnetism'], 'Opposite-pole homing', String(Math.round(telluricFieldSpan(TELLURIC_CFG.lorentzSpan, rangeMult))), 'detail',
        'curves onto opposite-pole prey');
    } else if (telluric.kind === 'maul') {
      const imp = Math.round(300 * (telluric.impulseScale ?? 1) * Math.max(0.2, get('telluricForce')));
      push('telluricMaulForce', ['stat/telluricForce', 'stat/impactDamage', 'rule/telluricMagnetism'], 'Magnetic impulse', String(imp), 'detail',
        'pulls opposite pole, launches like pole');
    }
    const collapse = TELLURIC_CFG.collapseScale * Math.max(0.2, get('fluxDischarge')) * gainMult;
    push('telluricCollapse', ['stat/fluxDischarge', 'stat/telluricGain', 'rule/telluricMagnetism'], 'Flux dissonance', pct(collapse), 'detail',
      'on opposite-pole flip');
  } else {
    const poleFx = effects.find((e): e is Extract<typeof effects[number], { type: 'status' }> =>
      e.type === 'status' && (e.status === 'boreal_pole' || e.status === 'austral_pole'));
    if (poleFx) {
      const gainMult = Math.max(0.2, get('telluricGain'));
      const collapse = TELLURIC_CFG.collapseScale * Math.max(0.2, get('fluxDischarge')) * gainMult;
      push('telluricPole', ['rule/telluricMagnetism', 'status/' + poleFx.status], 'Pole stamp',
        poleFx.status === 'boreal_pole' ? 'Boreal (+)' : 'Austral (−)', 'headline');
      push('telluricCollapse', ['stat/fluxDischarge', 'stat/telluricGain', 'rule/telluricMagnetism'], 'Flux dissonance', pct(collapse), 'detail',
        'on opposite-pole flip');
    } else if (get('dipolarOnHit') > 0) {
      const gainMult = Math.max(0.2, get('telluricGain'));
      const collapse = TELLURIC_CFG.collapseScale * Math.max(0.2, get('fluxDischarge')) * gainMult;
      push('dipolarImprint', ['stat/dipolarOnHit', 'stat/fluxDischarge', 'rule/telluricMagnetism'], 'Pole stamp', 'Alternating (+/−)', 'headline',
        'deals dissonance on flip');
      push('telluricCollapse', ['stat/fluxDischarge', 'stat/telluricGain', 'rule/telluricMagnetism'], 'Flux dissonance', pct(collapse), 'detail',
        'on opposite-pole flip');
    }
  }
  const syzygy = instanceSyzygy(inst);
  if (syzygy && !def.ultimate) {
    const rule = ['rule/syzygyEquilibrium'] as const;
    if (syzygy.kind === 'ray') {
      push('syzygySunHang', ['stat/effectDuration'], 'Sun hang time', secs(SYZYGY_CFG.sunHang * get('effectDuration')), 'detail', 'Begins when the sun finishes its outward flight.');
    }
    if (syzygy.swing) {
      const amount = Math.round(syzygy.swing*get('syzygySwing'));
      const pole = syzygy.kind === 'blade' ? 'current pole' : syzygy.aspect === 'equinox' ? 'opposing pole' : syzygy.aspect;
      push('syzygySwingRow',rule,'Corona per cast',amount+' '+pole,'headline','Casting across zero into the opposite pole releases a small shockwave at your feet. At either pole, bank Equinox Transit.');
      push('syzygyTransitRow',rule,'Equinox Transit','8% max Mana + 10% spent','detail','Your next corona spell releases a shockwave around you and refunds 10% of Mana spent over the last 5s on top of the base recovery. The overloaded dial returns to neutral over 3s.');
    } else if (syzygy.kind === 'orrery') {
      push('syzygyOrreryCap',rule,'Active orreries',String(armillaryCapacity(syzygy.maxOrreries??1,get('constructMaxCount'))),'headline');
      push('syzygyWell',rule,'Gravity well',Math.round((syzygy.wellRadius??70)*get('aoeRadius'))+' radius','detail','Enter the well to orbit, even after launch. Faster shots penetrate deeper.');
    } else if (syzygy.kind === 'vespers') {
      push('syzygyDusk',rule,'Corona per enemy',((syzygy.feed??3)*get('syzygySwing')).toFixed(1)+'/s','headline','The first body held selects the pole. Up to four enemies contribute.');
    } else if (syzygy.kind === 'stars') {
      push('syzygyStars',rule,'Mana per star',String(starBucket(inst)),'headline','Bank up to '+starCapacity(inst)+' stars while equipped. Full corona grants 60% more volley damage.');
    }
  } else if (syzygy) {
    const syzGain = Math.max(0.2, get('syzygyGain'));
    const swingMult = Math.max(0.25, get('syzygySwing'));
    const eqMult = Math.max(0, get('equinoxBurst'));
    const cwBonus = Math.max(0, get('counterweightBonus'));
    if (syzygy.kind === 'orrery') {
      const baseMax = syzygy.maxOrreries ?? (d.type === 'construct' ? (d.maxActive ?? SYZYGY_CFG.armillaryCapBase) : SYZYGY_CFG.armillaryCapBase);
      const cap = armillaryCapacity(baseMax, get('constructMaxCount'));
      push('syzygyOrreryCap', ['stat/constructMaxCount', 'rule/syzygyEquilibrium'], 'Active armillaries', String(cap), 'headline');
      const pInt = Math.max(0.25, (syzygy.orreryInterval ?? 1.1) / Math.max(0.4, get('constructCastRate')));
      const pScale = (syzygy.orreryScale ?? 0.52) * syzGain;
      push('syzygyOrreryPulse', ['stat/syzygyGain', 'stat/constructCastRate', 'rule/syzygyEquilibrium'], 'Pendulum pulse',
        `${pct(pScale)} / ${secs(pInt)}`, 'headline', `feeds ±${Math.round((syzygy.orreryFeed ?? 8) * swingMult)} counterweight`);
      const syncScale = (syzygy.syncBeamScale ?? 0.72) * eqMult * syzGain;
      push('syzygyOrrerySync', ['stat/equinoxBurst', 'stat/syzygyGain', 'status/penumbra_marked'], 'Meridian beam',
        pct(syncScale), 'detail', 'fires on Equinox Transit & Totality');
    } else {
      const aspectLabel = syzygy.aspect === 'solar' ? `Solar (+${Math.round(syzygy.swing * swingMult)})`
        : syzygy.aspect === 'lunar' ? `Lunar (−${Math.round(syzygy.swing * swingMult)})`
        : syzygy.aspect === 'equinox' ? `Equinox (±${Math.round(syzygy.swing * swingMult)} opposing)`
        : `Alternating (±${Math.round(syzygy.swing * swingMult)})`;
      push('syzygySwingRow', ['stat/syzygySwing', 'rule/syzygyEquilibrium'], 'Pendulum swing', aspectLabel, 'headline',
        'cross 0 for Equinox Transit · ±100 for Totality');
      const maxRebound = SYZYGY_CFG.reboundMaxBonus * (syzygy.reboundScale ?? 1) + cwBonus;
      push('syzygyReboundRow', ['stat/counterweightBonus', 'rule/syzygyEquilibrium'], 'Counterweight rebound',
        `up to +${pct(maxRebound)}`, 'detail', 'scales with opposing needle depth');
      const transitVal = SYZYGY_CFG.transitBaseScale * (syzygy.transitScale ?? 1) * eqMult * syzGain;
      push('syzygyTransitRow', ['stat/equinoxBurst', 'stat/syzygyGain', 'status/penumbra_marked'], 'Equinox transit',
        pct(transitVal), 'detail', `+${Math.round(SYZYGY_CFG.transitWardBase * eqMult)} ward on crossing 0`);
    }
  } else if (!instanceEffects(inst).some(fx => fx.type === 'syzygyCommand') && get('escapementBridge') > 0) {
    const master = get('escapementBridge') >= 1.5;
    const amount = master ? Math.round(SYZYGY_CFG.bridgeSwing*get('syzygySwing')) : Math.max(1,Math.min(15,Math.round(castTime*20)));
    push('syzygyBridgeRow',['stat/escapementBridge','rule/syzygyEquilibrium'],'Corona per cast',String(amount),'headline',
      master ? 'Master Escapement alternates Solar and Lunar.' : 'Once per half second. Cold or chaos winds Lunar. Other dominant damage types wind Solar.');
  }
  const cultivar = instanceCultivar(inst);
  if (cultivar) {
    const culGain = Math.max(0.2, get('cultivarGain'));
    const growthMult = Math.max(0.25, get('cultivarGrowth')) * get('stageProgressRate');
    const scionPot = Math.max(0.2, get('scionPotency'));
    const canopyRad = Math.max(0.35, get('canopyRadius'));
    const totalCulCap = (() => {
      const globalCap = Math.max(0, Math.round(caster.sheet.get('cultivarCap')));
      let localSum = 0;
      const seen = new Set<SkillInstance>();
      const consider = (sk: SkillInstance | null | undefined) => {
        if (!sk || seen.has(sk)) return;
        seen.add(sk);
        const sTags = skillContextTags(sk);
        const withSk = Math.max(0, Math.round(caster.sheet.get('cultivarCap', sTags, instanceMods(sk))));
        localSum += Math.max(0, withSk - globalCap);
      };
      for (const sk of caster.skills) consider(sk);
      consider(inst);
      return globalCap + localSum;
    })();
    const isFlora = cultivar.kind === 'bulb' || cultivar.kind === 'espalier' || cultivar.kind === 'censer';
    if (isFlora) {
      const baseMax = cultivar.maxCultivars ?? (d.type === 'construct' ? (d.maxActive ?? CULTIVAR_CFG.defaultMaxCultivars) : CULTIVAR_CFG.defaultMaxCultivars);
      const cap = cultivarCapacity(baseMax, totalCulCap, get('constructMaxCount'));
      push('cultivarCapRow', ['stat/cultivarCap', 'stat/constructMaxCount', 'rule/cultivarAlchemy'], 'Active cultivars', String(cap), 'headline',
        `lasts ${secs((d.type === 'construct' ? d.duration : 15) * durScale)}`);
      const pInt = Math.max(0.25, (cultivar.pulseInterval ?? 1.1) / Math.max(0.4, get('constructCastRate')));
      const canopyRadius = Math.round((cultivar.canopyBaseRadius ?? 56) * cultivarRadiusMult('canopy', canopyRad) * get('aoeRadius'));
      if (cultivar.kind === 'bulb') {
        push('cultivarPulseRow', ['stat/cultivarGain', 'stat/constructCastRate'], 'Thorn shockwave',
          pct((cultivar.pulseScale ?? 0.58) * culGain * get('stageEffect')), 'headline',
          `growth releases thorns; mature resting pulses every ${secs(pInt)} at ${pct(CULTIVAR_CFG.rootstockRestScale)} strength`);
      } else if (cultivar.kind === 'espalier') {
        push('cultivarVineRow', ['stat/tetherDamage', 'stat/tetherWidth'], 'Briar contacts', '1 / 2 / 3 links', 'headline',
          `pod and vines deal damage on contact; maximum span ${Math.round(CULTIVAR_CFG.espalierVineSpan * canopyRad * get('aoeRadius'))}`);
      } else {
        push('cultivarMendRow', ['stat/wardGain'], 'Dew-bell mist', `Every ${secs(pInt)}`, 'headline',
          `starts at Sapling; grants Ward and chills within ${canopyRadius} at Canopy`);
      }
      const stages = Math.max(0, CULTIVAR_CFG.canopyThreshold - (cultivar.initialGrowth ?? 0));
      push('cultivarGrowthRow', ['stat/cultivarGrowth'], 'Untended time to Canopy',
        stages ? `${secs(CULTIVAR_CFG.minStageSeconds * stages / growthMult)}–${secs(CULTIVAR_CFG.maxStageSeconds * stages / growthMult)}` : 'Immediate',
        'detail', 'walk through the plant or lead a seeded enemy across it to hasten growth');
    } else if (cultivar.kind === 'seedshot') {
      push('cultivarSeedRow', ['rule/cultivarAlchemy'], 'Seed graft', 'On contact', 'headline',
        cultivar.sproutDuration ? 'plants a temporary stock at impact' : 'changes a plant’s strain and lets struck enemies tend plants');
    } else if (cultivar.kind === 'lash') {
      const snapVal = (cultivar.syncSnapScale ?? 0.66) * culGain * cultivarStageAndScionMult('canopy', 'pyre_thorn', scionPot);
      push('cultivarLashSnap', ['stat/cultivarGain', 'stat/scionPotency', 'rule/cultivarAlchemy'], 'Synchronized briar snap',
        `up to ${pct(snapVal)}`, 'headline',
        'commands saplings and canopies struck by the whip');
    }
  }
  if (!instanceEffects(inst).some(fx => fx.type === 'cultivarCommand') && get('verdantGraft') > 0) {
    const vMask = Math.round(get('verdantGraft'));
    const culGain = Math.max(0.2, get('cultivarGain'));
    const scionPot = Math.max(0.2, get('scionPotency'));
    if ((vMask & 1) !== 0) {
      const podVal = CULTIVAR_CFG.epiphytePodScale * culGain * (1 + CULTIVAR_CFG.scionBaseBonus * scionPot);
      push('cultivarPodBridge', ['stat/verdantGraft', 'stat/cultivarGain', 'status/spore_pollinated'], 'Epiphyte spore-pod',
        pct(podVal), 'headline', `bursts on hit (${secs(CULTIVAR_CFG.epiphytePodIcdSec)} cd) & nourishes Cultivars`);
    }
  }
  if (get('foliarExchange') > 0 || (Math.round(get('verdantGraft')) & 2)) {
    push('cultivarFoliarBridge', ['stat/foliarExchange'], 'Foliar exchange', 'On crossing', 'detail',
      'imprints the strongest projectile damage type; physical restores the original field or plant');
  }
  if (get('stolonDamage') > 0) push('runnerContact', ['stat/stolonDamage'], 'Creeping runners', String(get('stolonDamage')), 'detail', 'physical contact damage, once per enemy every 0.9 seconds');
  if (get('heartwoodHeal') > 0) push('heartwoodPollen', ['stat/heartwoodHeal'], 'Heartwood pollen', String(get('heartwoodHeal')), 'detail', 'life restored every 3–5 seconds; grants nearby objects a quarter stage');
  if (get('huskGrowth') > 0) push('seedfallGrowth', ['stat/huskGrowth'], 'Seedfall', pct(get('huskGrowth')), 'detail', 'stage progress on expiry or death');
  if (get('taprootDamage') > 0) push('huntingRoot', ['stat/taprootDamage'], 'Hunting root', String(get('taprootDamage')), 'detail', 'physical damage when the pursuing root erupts');
  if (socketSpec(inst, 'martialChain')) {
    const route = kataRoute(inst.def.id).map(slot => slot - 1).join(' → ');
    push('martialKata', ['rule/leydenCrucible'], 'Kata hotbar sequence', route, 'headline',
      'Numbered hotbar slots use your current binds. A native combo takes its own inputs first. Only the casting slot can also score Wandering Mark.');
  }
  if (socketSpec(inst, 'chargeFloor')) push('reserveVessel', ['rule/leydenCrucible'], 'Minimum effective spend', '1 charge', 'detail',
    'Casting from empty starts an 8-second cooldown. Mana discounts count only real charges.');
  if (socketSpec(inst, 'inverseStages')) push('inverseGrowth', ['stat/stageProgressRate'], 'Stage progression', 'Maximum → zero', 'detail',
    'Stage progress runs backward at triple speed. Held Overcharge retains its top stage for the first 0.12 seconds.');
  const leyden = instanceLeyden(inst);
  if (leyden) {
    const leyGain = Math.max(0.2, get('leydenGain'));
    const catchStat = Math.max(0.35, get('catchRadius'));
    const reboundPot = Math.max(0.2, get('reboundPotency'));
    const aoeMul = Math.max(0.25, get('aoeRadius'));
    const maxBank = leydenChargeCapacity(caster.leydenCapacityBonus(inst));
    push('leydenBattery', ['stat/leydenCap', 'rule/leydenCrucible'], 'Leyden Battery',
      caster.leydenCharges + ' / ' + maxBank + (caster.leydenCharges ? ' · ' + caster.leydenElement : ''), 'headline', 'After 8 seconds charges fade one per 2 seconds. Palm deflections, ripostes and complete empty-bank forms earn charges.');
    if (leyden.kind === 'bolt' || leyden.kind === 'needle') {
      push('leydenTaps', ['stat/reboundPotency', 'rule/leydenCrucible'], 'Committed taps', String(caster.leydenCharges),
        'headline', 'Tap primary or the casting bind once per charge. Each saves 2 base mana. Completing the sequence grants 14% more hit damage per charge, up to 95%.');
    }
    if (leyden.kind === 'riposte') push('leydenCounter', ['stat/thorns'], 'Riposte', (.28 * get('effectDuration')).toFixed(2) + ' s · ' + Math.round(54 * catchStat) + ' reach', 'headline',
      'The first qualifying direct hit deals 60% less and cannot kill. Return 6 + Art level + Thorns as physical damage.');
    if (leyden.kind === 'flow' && d.type === 'ground') {
      push('leydenFlow', ['stat/catchRadius', 'rule/leydenCrucible'], 'Deflecting sweep',
        Math.round(d.radius * catchStat * aoeMul) + ' reach', 'headline', 'Each touched projectile deals 65% less damage for the rest of its flight and banks one charge.');
    }
    if (leyden.kind === 'needle') push('leydenMeridian', ['stat/reboundPotency'], 'Healthy target bonus',
      'up to 50% · 12% against special foes', 'detail', 'A fully charged strike scales with the fraction of life the target has left.');
    if (leyden.kind === 'palm') {
      const catchR = leydenCatchRadius(leyden.catchBaseRadius ?? 142, catchStat, aoeMul);
      push('leydenPalmCatch', ['stat/catchRadius', 'stat/leydenCap', 'rule/leydenCrucible'], 'Projectile catch reach',
        `${Math.round(catchR)}`, 'headline',
        `+${leyden.chargesPerCatch ?? 1} charge per caught shot · +${leyden.selfInductCharges ?? 1} inducted · vessel cap ${maxBank}`);
    } else if (leyden.kind === 'bell') {
      const bellCap = leydenBellCapacity(leyden.maxBells ?? LEYDEN_CFG.defaultMaxBells, get('leydenCap'), get('constructMaxCount'));
      const catchR = leydenCatchRadius(leyden.catchBaseRadius ?? LEYDEN_CFG.bellBaseCatchRadius, catchStat, aoeMul);
      const pInt = Math.max(0.22, (leyden.pulseInterval ?? 1.05) / Math.max(0.25, get('constructCastRate')));
      push('leydenBellCap', ['stat/leydenCap', 'stat/constructMaxCount', 'rule/leydenCrucible'], 'Active catch-bells',
        String(bellCap), 'headline',
        `catch field ${Math.round(catchR)} · lasts ${secs((d.type === 'construct' ? d.duration : 11) * durScale)}`);
      push('leydenBellPulse', ['stat/leydenGain', 'stat/reboundPotency', 'stat/constructCastRate', 'rule/leydenCrucible'], 'Captured-element pulse',
        `${pct((leyden.pulseScale ?? 0.72) * leyGain)} / ${secs(pInt)}`, 'headline',
        'siphons hostile projectiles into your orbiting Leyden Battery');
    } else if (leyden.kind === 'rebound') {
      const maxSpend = Math.min(maxBank, Math.max(1, Math.round(leyden.maxSpendCharges ?? 5)));
      const fullSpend = computeLeydenSpendBonus(maxSpend, LEYDEN_CFG.caughtPotencyCap, reboundPot, leyden.extraProjPerCharge ?? 1);
      push('leydenReboundVolley', ['stat/reboundPotency', 'stat/leydenGain', 'stat/leydenCap', 'rule/leydenCrucible'], 'Supercharged re-fire',
        `+${fullSpend.extraProjectiles} bolts · ${pct(fullSpend.damageMult - 1)} more`, 'headline',
        `at ${maxSpend} spent Leyden Charges + captured-element infusion`);
    } else if (leyden.kind === 'mantle') {
      const wardR = leydenCatchRadius(leyden.catchBaseRadius ?? LEYDEN_CFG.wardBaseCatchRadius, catchStat, aoeMul);
      const spongeTot = Math.min(0.45, (leyden.wardSpongeMitigation ?? 0.22) + get('spongeMitigation'));
      push('leydenMantleWard', ['stat/spongeMitigation', 'stat/catchRadius', 'stat/effectDuration', 'rule/leydenCrucible'], 'Faraday spell-sponge',
        `${pct(spongeTot)} hit absorb · ${secs((leyden.wardDuration ?? 4.5) * durScale)}`, 'headline',
        `catch halo ${Math.round(wardR)} · inducts +${leyden.selfInductCharges ?? 2} Leyden Charges`);
    } else if (leyden.kind === 'slam') {
      const maxSpend = Math.min(maxBank, Math.max(1, Math.round(leyden.maxSpendCharges ?? 5)));
      const maxAfterblast = (0.68 + (leyden.slamAfterblastScale ?? 0.34) * maxSpend * reboundPot) * leyGain;
      push('leydenSlamCashout', ['stat/reboundPotency', 'stat/leydenGain', 'rule/leydenCrucible'], 'Captured-element afterblast',
        `up to ${pct(maxAfterblast)}`, 'headline',
        `radius ${Math.round((leyden.slamAfterblastRadius ?? 112) * aoeMul)} · spends up to ${maxSpend} Charges`);
    }
  }
  if (!instanceEffects(inst).some(fx => fx.type === 'leydenCommand') && get('leydenBridge') > 0) {
    const lMask = Math.round(get('leydenBridge'));
    const leyGain = Math.max(0.2, get('leydenGain'));
    const reboundPot = Math.max(0.2, get('reboundPotency'));
    if ((lMask & 1) !== 0 && !leyden) {
      const rimR = leydenCatchRadius(LEYDEN_CFG.guardRimCatchRadius, Math.max(0.35, get('catchRadius')), Math.max(0.4, get('aoeRadius')));
      push('leydenGuardRimBridge', ['stat/leydenBridge', 'stat/catchRadius', 'rule/leydenCrucible'], 'Leyden projectile capture',
        `Catch radius ${Math.round(rimR)}`, 'headline', 'intercepts hostile projectiles into orbiting Leyden Charges');
    }
    if ((lMask & 2) !== 0) {
      const refireVal = LEYDEN_CFG.galvanicRefireScale * leyGain * reboundPot;
      push('leydenRefireBridge', ['stat/leydenBridge', 'stat/reboundPotency', 'rule/leydenCrucible'], 'Leyden charged burst',
        pct(refireVal), 'headline', `spends 1 Leyden Charge on hit (${secs(LEYDEN_CFG.galvanicRefireIcdSec)} cd) for captured-element burst`);
    }
  }
  if (d.type === 'construct') {
    const isCultivarFlora = cultivar && (cultivar.kind === 'bulb' || cultivar.kind === 'espalier' || cultivar.kind === 'censer');
    if (!optic && !armature && telluric?.kind !== 'terrella' && syzygy?.kind !== 'orrery' && !isCultivarFlora && leyden?.kind !== 'bell') {
      if (d.kind === 'echo' && d.echo) {
        const eCap = Math.max(1, echoCapacity(caster, inst, d.echo, def.id + ':self'));
        const ePower = (d.echo.damageFactor ?? 0.5) * get('mirageDamage');
        const cRate = Math.max(0.2, get('constructCastRate'));
        const eInt = (d.echo.interval ?? 0.9) / cRate;
        push('echoMirages', ['rule/echoRiders', 'stat/mirageCount', 'stat/mirageDamage'],
          d.echo.mode === 'mimic' ? 'Phantom doubles' : d.echo.mode === 'hover' ? 'Hovering mirages' : 'Strike mirages',
          `${eCap} × ${pct(ePower)} power`, 'headline',
          `lasts ${secs(d.echo.duration * durScale)} · every ${secs(eInt)}${d.echo.substitute ? ` · steps back ${Math.round(d.echo.substitute)}` : ''}`);
      } else if (d.ring) {
        push('constructRing', ['stat/aoeRadius', 'stat/minionLife'], 'Ring segments', `${d.ring.segments} segments`, 'headline',
          `radius ${Math.round(d.ring.radius * get('aoeRadius'))} · lasts ${secs(d.duration * durScale)}`);
      } else {
        const cCap = constructCapacity(caster, inst, d.maxActive);
        push('constructCap', ['stat/constructMaxCount', 'stat/effectDuration'], 'Constructs at once', String(cCap), 'headline',
          `lasts ${secs(d.duration * durScale)}${d.follows ? ' · follows you' : ''}`);
      }
      if (d.castSkillId && SKILLS[d.castSkillId]) {
        const cRate = Math.max(0.2, get('constructCastRate'));
        const effInt = (d.interval ?? (d.castOnStruck ? 0.6 : d.kind === 'pylon' ? 1.5 : 0.8)) / cRate;
        const dualBell = !!d.castOnStruck && d.kind === 'totem';
        push('constructCast', ['skill/' + d.castSkillId, 'stat/constructCastRate'],
          dualBell ? 'Autonomous & struck peal' : d.castOnStruck ? 'Struck retaliation' : 'Construct volley',
          SKILLS[d.castSkillId].name, 'headline',
          dualBell ? `every ${secs(effInt)} & when struck` : d.castOnStruck ? `up to 1 per ${secs(effInt)} when struck` : `every ${secs(effInt)}`);
      }
      if (d.hatch && SKILLS[d.hatch.skillId]) {
        const hNotes: string[] = [`after ${secs(d.duration * durScale)}`];
        if (d.hatch.onBreak === 'hatch') hNotes.push('or when broken');
        if (d.hatch.onScorch !== undefined) hNotes.push('or when scorched');
        push('constructHatch', ['skill/' + d.hatch.skillId, 'stat/effectDuration'],
          'Incubation payload', SKILLS[d.hatch.skillId].name, 'headline', hNotes.join(' · '));
      }
    }
    if (d.domeRadius !== undefined || d.kind === 'dome') {
      const mode = get('domeDeflects') > 0 ? 'deflect' : (d.domeMode ?? 'dissolve');
      const dRad = Math.round((d.domeRadius ?? 100) * get('aoeRadius'));
      const modeText = mode === 'deflect'
        ? 'Deflects enemy projectiles'
        : mode === 'slow'
          ? `Slows enemy projectiles to ${pct(d.domeSlow ?? 0.35)}`
          : 'Dissolves enemy projectiles';
      push('constructDome', ['stat/aoeRadius'], 'Projectile ward', modeText, 'headline', `radius ${dRad}`);
    }
    if (d.breakable && d.breakable.ownerMult > 0) {
      push('constructBreakable', ['rule/breakableConstruct', 'stat/aoeRadius'], 'Owner demolition',
        `${Number(d.breakable.ownerMult.toFixed(2))}× damage taken`, 'headline',
        d.deathBurst ? `shatters for ${pct(d.deathBurst.damageScale ?? 1)} in radius ${Math.round(d.deathBurst.radius * get('aoeRadius'))}` : undefined);
    }
    if (d.fx?.pulse) {
      push('constructPulse', ['stat/aoeRadius', 'stat/damage'], 'Standing pulse',
        `${pct(d.fx.pulse.damageScale ?? 0.4)} every ${secs(d.fx.pulse.interval)}`, 'detail',
        `radius ${Math.round(d.fx.pulse.radius * get('aoeRadius'))}`);
    }
  }
  const capSpec = instanceCaparison(inst);
  if (socketSpec(inst, 'revivalBridle')) push('revivalRide', ['rule/caparisonMounts'], 'Ride after revival',
    secs(SADDLE_INK.revivalRide), 'headline', 'begins when your companion reaches you');
  if (!capSpec && socketSpec(inst, 'peytral')) push('bondPlate', ['rule/caparisonMounts'], 'Companion interception', '10%', 'detail', '20% less companion life');
  if (socketSpec(inst,'feveredClause')) push('feveredClock',['rule/livingWrit'],'Advance next beat','4s separate cooldown','detail');
  if (socketSpec(inst,'codicil')) push('writQueue',['rule/livingWrit'],'Waiting placements','1','detail');
  if (socketSpec(inst,'sameWrit')) push('concurrentWrit',['rule/livingWrit'],'Extra matching scroll per bearer','1','detail');
  if (socketSpec(inst,'counterseal')) push('writShare',['rule/livingWrit'],'Damage sent to the other bearer','25%','detail');
  if (socketSpec(inst, 'rowel')) push('rowelWindow', ['rule/caparisonMounts'], 'Extra use', 'First 3s of cooldown', 'detail');
  if (socketSpec(inst, 'castBallast')) push('castWeight', ['stat/weight'], 'Weight during windup', '×2', 'detail');
  for (const gem of hostSockets(inst)) {
    if (gem.def.shoeCaltrops) push('hoofSpikes', ['rule/caparisonMounts'], 'Caltrop', `${SADDLE_INK.caltropDamage(gem.level)} physical`, 'detail', 'lasts 4s and slows the first foe by 25% for 0.9s');
    if (gem.def.caparisonOutrider && capSpec?.kind !== 'steed') push('outriderBolt', ['rule/caparisonMounts'], 'Supporting bolt',
      `${SADDLE_INK.boltDamage(gem.level)} physical`, 'detail', '25% chance per completed projectile attack, including arrow storms');
  }
  if (capSpec) {
    const capGain = Math.max(0.2, get('caparisonGain'));
    const trampleF = Math.max(0.2, get('trampleForce'));
    if (capSpec.kind === 'steed') {
      // Include unmounted / unequipped saddle-local modifiers without double-counting GLOBAL_SUPPORT_STATS:
      const equippedBar = caster.skills.includes(inst);
      const saddleLocal = equippedBar
        ? (caster.sheet.hasCondition('mounted') ? [] : (instanceTreeMods(inst) ?? []))
        : instanceMods(inst);
      const bardingBonus = caster.sheet.get('bardingIntercept', tags, saddleLocal);
      const share = resolveBardingShare(capSpec.bardingShare ?? 0.25, bardingBonus + (socketSpec(inst, 'peytral') ? SADDLE_INK.woundShare : 0));
      push('caparisonBarding', ['stat/bardingIntercept', 'rule/caparisonMounts'], 'Barding interception', pct(share), 'headline',
        `trades ride time for protection (cap ${pct(CAPARISON_CFG.maxBardingIntercept)})`);
      const strideMult = Math.max(0.25, caster.sheet.get('saddleStride', tags, saddleLocal));
      const stride = ((1 + (capSpec.saddleStrideBonus ?? 0.12)) * strideMult) - 1;
      push('caparisonStride', ['stat/saddleStride', 'rule/caparisonMounts'], 'Saddle stride bonus', `${stride >= 0 ? '+' : ''}${pct(stride)}`, 'detail');
      if (capSpec.trampleScale) {
        push('caparisonTrample', ['stat/trampleForce', 'stat/caparisonGain', 'status/hoof_trampled'], 'Gallop trample',
          pct(capSpec.trampleScale * capGain * trampleF), 'detail',
          `radius ${Math.round((capSpec.trampleRadius ?? 42) * get('aoeRadius'))}`);
      }
      if (capSpec.jawInterval && capSpec.jawScale) {
        const jInt = capSpec.jawInterval / Math.max(0.25, get('minionHaste'));
        const mDmg = Math.max(0.2, get('minionDamage'));
        const isCryo = capSpec.jawMode === 'furnace' && get(conversionStat('fire', 'cold')) >= 1;
        push('caparisonJaw', ['stat/caparisonGain', 'stat/minionDamage', 'stat/minionHaste', 'rule/caparisonMounts'],
          capSpec.jawMode === 'furnace' ? (isCryo ? 'Cryo-condenser nova' : 'Slag-furnace nova') : 'Forehoof shockwave',
          `${pct(capSpec.jawScale * capGain * mDmg)} / ${secs(jInt)}`, 'headline');
      }
      let extraSeats = capSpec.extraSeats ?? 0;
      let outriderId = capSpec.outriderId;
      for (const s of hostSockets(inst)) {
        if (s.def.caparisonOutrider) {
          extraSeats += s.def.caparisonOutrider.extraSeats;
          outriderId ??= s.def.caparisonOutrider.outriderId;
        }
      }
      if (extraSeats > 0 && outriderId && MONSTERS[outriderId]) {
        push('caparisonOutrider', ['rule/caparisonMounts', 'stat/minionDamage'], 'Dorsal outrider',
          MONSTERS[outriderId].name, 'headline', `${extraSeats} turret seat${extraSeats === 1 ? '' : 's'}`);
      }
    } else if (capSpec.kind === 'charge') {
      push('caparisonCharge', ['rule/caparisonMounts'], 'Mounted charge', '+15% distance', 'headline', 'drives your steed forward');
    } else if (capSpec.kind === 'lance') {
      push('caparisonTilt', ['stat/meleeReach', 'rule/caparisonMounts'], 'Lowered lance', '32% hit during windup', 'headline', 'once per enemy while riding, then a sweeping thrust');
    } else if (capSpec.kind === 'sweep' && capSpec.steedSyncScale) {
      const syncMult = capSpec.steedSyncScale * capGain * (1 + Math.max(0, trampleF - 1) * 0.5);
      push('caparisonSync', ['stat/caparisonGain', 'stat/trampleForce', 'rule/caparisonMounts'], 'Synchronized hoof-quake',
        pct(syncMult), 'headline',
        `radius ${Math.round((capSpec.steedSyncRadius ?? 90) * get('aoeRadius'))} around owned steeds`);
    } else if (capSpec.kind === 'hook') {
      push('caparisonHook', ['stat/trampleForce'], 'Hook and throw', '1 foe', 'headline', 'release to throw along your mount’s heading, or trip on foot');
    } else if (capSpec.kind === 'spur') {
      push('caparisonBank', ['rule/caparisonMounts'], 'Banked turn', '60% of current speed spent', 'headline', 'a faster approach buys a sharper turn');
    } else if (capSpec.kind === 'sabre') {
      push('caparisonStroke', ['stat/meleeReach'], 'Drawn cut', '1 hit per foe per stroke', 'headline', 'the edge follows your aim while you move');
    } else if (capSpec.counterUpkeep) {
      push('caparisonCounter', ['rule/caparisonMounts'], 'Counter stance', `${capSpec.counterUpkeep} mana/s`, 'headline', 'shoot back in any direction after avoiding an aimed melee attack');
    }
    const saddleMob = get('saddleCastMobility');
    if (saddleMob > 0) {
      push('caparisonSaddleMob', ['stat/saddleCastMobility', 'rule/caparisonMounts'], 'Saddle cast mobility',
        pct(Math.min(1, 0.35 + saddleMob)), 'detail', 'steers steed during cast bars');
    }
  } else if (tags.has('caparison') && !inst.def.tags.includes('caparison')) {
    push('caparisonMomentum', ['stat/caparisonGain', 'stat/saddleStride', 'rule/caparisonMounts'], 'Gallop momentum',
      `+${pct(CAPARISON_CFG.momentumPer100Speed)} per 100 speed`, 'detail', 'up to +60% while riding');
    const saddleMob = get('saddleCastMobility');
    if (saddleMob > 0) {
      push('caparisonSaddleMob', ['stat/saddleCastMobility', 'rule/caparisonMounts'], 'Saddle cast mobility',
        pct(Math.min(1, 0.35 + saddleMob)), 'detail', 'steers steed during cast bars');
    }
  }

  for (const fx of effects) {
    if (fx.type === 'writRevoke') {
      if (def.id === 'revoke_writ') {
        push('writRecall', ['rule/livingWrit'], 'Aim at a scroll', 'Recall one', 'headline', 'Aim at empty ground to recall all. With none active, place a random scroll.');
      }
      if ((fx.refreshFraction ?? WRIT_CFG.revokeRefresh) > 0) push('writRevokeRefresh', ['rule/livingWrit'], 'Restored duration', pct(fx.refreshFraction ?? WRIT_CFG.revokeRefresh), 'headline');
      if ((fx.triggerPulse ?? 1) > 0 && (def.id !== 'revoke_writ' || fx.triggerPulse !== 1)) {
        push('writRevokePulse', ['rule/livingWrit', 'stat/aoeRadius'], def.ultimate ? 'Arrival toll' : 'Recalled payload', pct(fx.triggerPulse ?? 1), 'headline');
      }
    }
    if (fx.type === 'opticConvergence') {
      const convGain = Math.max(0.1, get('opticGain'));
      push('opticConvRay', ['rule/catoptricOptics', 'stat/opticGain'], 'Convergent ray', pct(fx.damageScale * convGain), 'headline',
        def.ultimate ? 'per active Optical Apparatus' : 'per surviving pane, after 0.95 seconds');
      push('opticConvRange', ['rule/catoptricOptics', 'stat/opticRange'], def.ultimate ? 'Command reach' : 'Formation radius',
        String(Math.round(fx.range * Math.max(0.25, get('opticRange')) * (def.ultimate ? 1 : get('aoeRadius')))), 'detail');
    }
    if (fx.type === 'armatureCommand') {
      const cmdGain = Math.max(0.2, get('armatureGain'));
      const cmdReach = Math.round(fx.range * Math.max(0.25, get('armatureRange')));
      if (!def.ultimate && fx.mode !== 'dismiss') {
        const label = fx.mode === 'volt' ? 'Traveling spark' : fx.mode === 'reel' ? 'Whip contact' : fx.mode === 'transpose' ? 'Outward sweep' : 'Puppet spin';
        push('armatureCmdBurst', ['rule/boneArmature','stat/armatureGain'], label, pct(fx.damageScale * cmdGain), 'headline');
        if (fx.overchargeSec) push('armatureCmdOvercharge', ['stat/effectDuration'], 'Charged wire', secs(fx.overchargeSec * durScale), 'detail', 'only the section inside the spin');
      } else if (fx.mode === 'reel') {
        push('armatureCmdBurst', ['rule/boneArmature', 'stat/armatureGain'], 'Scissor burst', pct(fx.damageScale * cmdGain), 'headline',
          `+${pct(ARMATURE_CFG.scissorBonusPerExtra)} per extra Armature`);
        if (fx.pullDistance) {
          push('armatureCmdPull', ['stat/aoeRadius', 'rule/boneArmature'], 'Wire drag', String(Math.round(fx.pullDistance * Math.max(0.5, get('aoeRadius')))), 'detail');
        }
      } else if (fx.mode === 'pirouette') {
        push('armatureCmdBurst', ['rule/boneArmature', 'stat/armatureGain'], 'Armature cyclone', pct(fx.damageScale * cmdGain), 'headline',
          'around each active Armature');
        if (fx.overchargeSec) {
          push('armatureCmdOvercharge', ['stat/effectDuration', 'stat/catenaryDamage'], 'Wire overcharge', secs(fx.overchargeSec * durScale), 'detail',
            '2× Catenary Wire cadence');
        }
      } else if (fx.mode === 'transpose') {
        push('armatureCmdBurst', ['rule/boneArmature', 'stat/armatureGain'], 'Endpoint shatter', pct(fx.damageScale * cmdGain), 'headline',
          'detonates at both swapped positions');
      }
      push('armatureCmdRange', ['rule/boneArmature', 'stat/armatureRange'], 'Command reach', String(cmdReach), 'detail');
    }
    if (fx.type === 'telluricCommand') {
      const cmdGain = Math.max(0.2, get('telluricGain'));
      const cmdReach = Math.round(fx.range * Math.max(0.25, get('telluricRange')));
      const modeLabel = fx.mode === 'invert' ? 'Polarity inversion'
        : fx.mode === 'converge' ? 'Singularity collapse'
        : 'Expulsion wave';
      push('telluricCmdBurst', ['rule/telluricMagnetism', 'stat/telluricGain'], modeLabel, pct(fx.damageScale * cmdGain), 'headline',
        fx.mode === 'invert' ? 'reverses marked enemies and seeds uncharged enemies'
          : fx.mode === 'converge' ? 'drags polarized foes into focal center'
          : 'rail-launches nearby foes into walls');
      push('telluricCmdRange', ['rule/telluricMagnetism', 'stat/telluricRange'], 'Command reach', String(cmdReach), 'detail');
    }
    if (fx.type === 'caparisonCommand') {
      const cmdGain = Math.max(0.2, get('caparisonGain'));
      const modeLabel = fx.mode === 'spur' ? 'Clarion spur shockwave' : 'Cantle vault slam';
      push('caparisonCmdBurst', ['rule/caparisonMounts', 'stat/caparisonGain', 'status/hoof_trampled'], modeLabel,
        pct(fx.damageScale * cmdGain), 'headline',
        fx.mode === 'spur' ? 'keeps saddle, spurs Cavalcade Rush & resets steed strike' : 'vaults backward and sends the mount forward');
      push('caparisonCmdRange', ['rule/caparisonMounts', 'stat/aoeRadius'], 'Stampede reach / blast',
        `${Math.round(fx.range)} / ${Math.round(fx.burstRadius * get('aoeRadius'))}`, 'detail');
    }
    if (fx.type === 'syzygyCommand') {
      const cmdGain = Math.max(0.2, get('syzygyGain'));
      const modeLabel = fx.mode === 'eclipse' ? 'Total occultation'
        : fx.mode === 'oscillate' ? 'Horologe resonance'
        : 'Meridian culmination';
      push('syzygyCmdBurst', ['rule/syzygyEquilibrium', 'stat/syzygyGain', 'status/penumbra_marked'], modeLabel,
        pct(fx.damageScale * cmdGain), 'headline',
        fx.mode === 'eclipse' ? 'snaps needle & collapses Penumbra stacks (+30% per stack)'
          : fx.mode === 'oscillate' ? 'snaps needle & resonates all active Armillaries'
          : 'inverts needle across 0; |needle| >= 72 ignites Totality');
      push('syzygyCmdRange', ['rule/syzygyEquilibrium', 'stat/aoeRadius'], 'Snap reach / blast',
        `${Math.round(fx.range)} / ${Math.round(fx.burstRadius * get('aoeRadius'))}`, 'detail');
    }
    if (fx.type === 'cultivarCommand') {
      const cmdGain = Math.max(0.2, get('cultivarGain'));
      const scionPot = Math.max(0.2, get('scionPotency'));
      const canopyRad = Math.max(0.35, get('canopyRadius'));
      const soloScionMult = 1 + 0.22 * (scionPot - 1);
      const modeLabel = fx.mode === 'consume_pollination' ? 'Pollination distillation'
        : fx.mode === 'reseed' ? 'Coppice regrowth'
        : 'Sovereign overbloom';
      push('cultivarCmdBurst', ['rule/cultivarAlchemy', 'stat/cultivarGain', 'stat/scionPotency', 'status/spore_pollinated'], modeLabel,
        pct(fx.damageScale * cmdGain * soloScionMult), 'headline',
        fx.ripen ? 'ripens the plants that pulse, then harvests them when Verdant Canopy ends'
          : fx.mode === 'consume_pollination' ? 'consumes Spore-Pollinated stacks (+28% per stack) & ascends Cultivars'
          : fx.mode === 'reseed' ? 'shatters Canopy Cultivars & replants Stage 2 Saplings'
          : 'detonates around all Cultivars, ascends to Canopy & grants Verdant Canopy');
      push('cultivarCmdRange', ['rule/cultivarAlchemy', 'stat/canopyRadius', 'stat/aoeRadius'], 'Harvest reach / blast',
        `${Math.round(fx.range * Math.max(0.5, canopyRad))} / ${Math.round(fx.burstRadius * canopyRad * get('aoeRadius'))}`, 'detail');
    }
    if (fx.type === 'leydenCommand') {
      const cmdGain = Math.max(0.2, get('leydenGain'));
      const reboundPot = Math.max(0.2, get('reboundPotency'));
      const catchStat = Math.max(0.35, get('catchRadius'));
      const modeLabel = fx.mode === 'implode_battery' ? 'Singularity vacuum'
        : fx.mode === 'overclock_coil' ? 'Perpetual condenser'
        : 'Sovereign volley discharge';
      push('leydenCmdBurst', ['rule/leydenCrucible', 'stat/leydenGain', 'stat/reboundPotency', 'status/aegis_sheared'], modeLabel,
        pct(fx.damageScale * cmdGain * (1 + 0.28 * reboundPot)), 'headline',
        fx.mode === 'implode_battery' ? 'pulls foes & consumes Aegis-Sheared stacks (+32% per stack)'
          : fx.mode === 'overclock_coil' ? 'fills orbiting Leyden Battery to max & ignites Leyden Overdrive'
          : 'surges +2 Charges & fires synchronized Captured-Element volleys across Catch-Bells');
      push('leydenCmdRange', ['rule/leydenCrucible', 'stat/catchRadius', 'stat/aoeRadius'], 'Discharge reach / blast',
        `${Math.round(fx.range * Math.max(0.5, catchStat))} / ${Math.round(fx.burstRadius * get('aoeRadius'))}`, 'detail');
    }
    if (fx.type === 'absorb') push('absorb', ['stat/absorbPower', 'stat/effectDuration'], 'Absorb shield',
      Math.round(skillAbsorbAmount(caster, inst, fx.amount)) + ' for ' + secs(fx.duration * durScale), 'headline');
    if (fx.type === 'restoreOverTime') {
      const maxPool = fx.resource === 'life' ? caster.maxLife()
        : fx.resource === 'mana' ? caster.availableMaxMana() : caster.maxEs();
      const rPct = (fx.amountPctMax ?? 0)
        + (fx.lane !== 'surge' ? get('restorePctMax') : 0)
        + (fx.lane ? get('pourPct_' + fx.lane) : 0);
      const rBase = fx.amount
        + (fx.amountPerLevel ?? 0) * Math.max(0, effectiveSkillLevel(inst) - 1)
        + rPct * maxPool;
      const rTotal = rBase * get('restorePower') * get('artPotency') * (fx.lane ? get('pourPower_' + fx.lane) : 1);
      const rDur = Math.max(0.2, fx.duration * durScale);
      const resLabel = fx.resource === 'es' ? 'energy shield' : fx.resource;
      const oh = fx.resource === 'life' ? get('overheal') : 0;
      push('restoreStream_' + fx.resource, ['stat/restorePower', 'stat/effectDuration', ...(oh > 0 ? ['stat/overheal'] : [])] as [string, ...string[]],
        'Restoration stream', `${Math.round(rTotal)} ${resLabel} over ${secs(rDur)}`, 'headline',
        oh > 0 ? `${pct(oh)} excess hardens to absorb` : `${Math.round(rTotal / rDur)}/s`);
    }
    if (fx.type === 'ironWard') {
      const iwCap = Math.round(fx.cap * get('poolCap'));
      push('ironWardCap', ['stat/poolCap', 'stat/effectDuration'], 'Pain storage cap', `${iwCap} (${pct(fx.reduce)} reduced damage taken)`, 'headline',
        `stores post-mitigation pain for ${secs(fx.duration * durScale)}`);
      push('ironWardBurst', ['stat/aoeRadius'], 'Stored pain release', `${pct(fx.ratio)} stored damage`, 'headline',
        `radius ${Math.round(fx.radius * get('aoeRadius'))}`);
    }
    if (fx.type === 'shapeshift') {
      const fName = MONSTERS[fx.shift.form]?.name ?? fx.shift.form;
      const pFactor = possessPowerFactor(fx.shift, 'shift', get('possessPower'));
      const sDur = fx.shift.duration ? secs(fx.shift.duration * get('possessDuration')) : 'until dismissed';
      push('embodiedVessel', ['rule/embodiment', 'stat/possessPower', 'stat/possessDuration'], 'Embodied vessel', fName, 'headline',
        `${Number(pFactor.toFixed(2))}× form power · ${sDur}`);
    }
    if (fx.type === 'spawnCorpse') {
      const cName = MONSTERS[fx.monsterId]?.name ?? fx.monsterId;
      const dug = fx.count + Math.max(0, Math.round(get('corpseBatch')));
      push('spawnCorpse', ['rule/corpseRites', 'stat/corpseBatch'], 'Exhumed corpses', `${dug} × ${cName}`, 'headline',
        dug !== fx.count ? `base ${fx.count}` : undefined);
    }
    if (fx.type === 'dragCorpses') {
      const batchExtra = Math.max(0, Math.round(get('corpseBatch')));
      const reach = Math.round(fx.radius * get('aoeRadius') * (1 + 0.12 * batchExtra));
      push('dragCorpses', ['rule/corpseRites', 'stat/corpseBatch', 'stat/aoeRadius'], 'Corpse gather reach', String(reach), 'detail');
    }
    if (fx.type === 'detonateMinions') {
      push('detonateMinions', ['rule/corpseRites', 'stat/minionLife', 'stat/aoeRadius'], 'Minion sacrifice blast',
        `${pct(fx.fraction)} minion max life`, 'headline', 'detonates temporary summons');
    }
    if (fx.type === 'litePour') {
      const lName = MONSTERS[fx.monsterId]?.name ?? fx.monsterId;
      const countText = fx.count[0] === fx.count[1] ? String(fx.count[0]) : `${fx.count[0]}–${fx.count[1]}`;
      push('litePour', ['rule/liteSwarm', 'stat/minionDamage'], 'Swarm pour', `${countText} ${lName}`, 'headline',
        fx.owned ? 'owned bodyguard cloud' : 'wild brood pour');
    }
    if (fx.type === 'conjure') {
      const cRad = Math.round(fx.radius * get('aoeRadius'));
      const cDur = secs(fx.duration * durScale);
      const grantLabels = (fx.grants ?? []).map(g => STATUS_DEFS[g.status]?.label ?? g.status);
      push('conjureCloud', ['rule/conjuryWeather', 'stat/aoeRadius', 'stat/effectDuration'], 'Conjured cloud',
        `Radius ${cRad} · ${cDur}`, 'headline',
        `${fx.follow ? 'follows you' : fx.line ? 'causeway line' : 'standing domain'}${grantLabels.length ? ` (${grantLabels.join(', ')})` : ''}`);
    }
    if (fx.type === 'vent') {
      const vRad = Math.round(fx.radius * get('aoeRadius'));
      const vDur = secs(fx.duration * durScale);
      const bankDef = FOG_BANKS[fx.bank];
      const bankName = fx.bank.replace(/_/g, ' ');
      push('ventBank', ['rule/steamScald', 'stat/aoeRadius', 'stat/effectDuration'], 'Planted fog bank',
        `${bankName[0].toUpperCase() + bankName.slice(1)} (${vRad} radius)`, 'headline',
        `lasts ${vDur}${bankDef?.occludesSight ? ' · blocks enemy sightlines' : ''}`);
    }
    if (fx.type === 'rupture') {
      const sLabel = STATUS_DEFS[fx.status]?.label ?? fx.status;
      const rMul = Math.max(0, fx.mul ?? 1);
      push('ruptureBank', ['rule/steamScald', 'status/' + fx.status, 'stat/statusMagnitude'], 'Banked ailment rupture',
        `${pct(fx.fraction)} ${sLabel} × ${Number(rMul.toFixed(2))}`, 'headline', 'instant elemental burst');
    }
    if (fx.type === 'minionCast' && SKILLS[fx.skillId]) {
      push('minionCast_' + fx.skillId, ['skill/' + fx.skillId, 'stat/minionDamage'], 'Commanded minion art',
        SKILLS[fx.skillId].name, 'headline', `cast by living minions within ${Math.round(fx.range ?? 340)}`);
    }
    if (fx.type === 'grabSeize') {
      const gPow = get('gripPower');
      push('grabSeize', ['rule/grappleThrow', 'stat/gripPower'], 'Grapple hold',
        fx.grab.verb[0].toUpperCase() + fx.grab.verb.slice(1), 'headline',
        gPow > 0 ? `+${pct(gPow)} grip weight capacity` : 'seizes targets within grip weight');
      if (!effects.some(e => e.type === 'grabThrow')) {
        const fuThrowSkill = instanceFollowUps(inst)
          .map(fu => SKILLS[fu.skillId])
          .find(sd => sd?.effects.some(e => e.type === 'grabThrow'));
        const baseThrow = fuThrowSkill?.effects.find((e): e is Extract<typeof e, { type: 'grabThrow' }> => e.type === 'grabThrow');
        if (baseThrow) {
          const overThrow = instanceTreeOver(inst)?.grabThrow;
          const mergedThrow = overThrow ? { ...baseThrow, ...overThrow } : baseThrow;
          const imp = Math.round(mergedThrow.impulse * shoveAuthority(caster, inst));
          push('grabThrow', ['rule/grappleThrow', 'stat/shoveAuthority', 'stat/impactDamage'], 'Throw launch',
            `${imp} impulse`, 'headline',
            mergedThrow.damageMult ? `${pct(mergedThrow.damageMult)} send-off blow + wall collision` : 'launches held target');
        }
      }
    }
    if (fx.type === 'grabThrow') {
      const imp = Math.round(fx.impulse * shoveAuthority(caster, inst));
      push('grabThrow', ['rule/grappleThrow', 'stat/shoveAuthority', 'stat/impactDamage'], 'Throw launch',
        `${imp} impulse`, 'headline',
        fx.damageMult ? `${pct(fx.damageMult)} send-off blow + wall collision` : 'launches held target');
    }
    if (fx.type === 'glassCage') {
      const cageHp = Math.round(skillAbsorbAmount(caster, inst, fx.amount));
      const shatterDmg = Math.round(cageHp * fx.burstMult);
      const sRad = Math.round(fx.radius * get('aoeRadius'));
      const cDur = secs(fx.duration * durScale);
      const extraNotes: string[] = [`${shatterDmg} ${fx.damageType} shatter (${sRad} radius)`];
      const cageMechs: [string, ...string[]] = ['rule/glassCage', 'status/glassbound', 'stat/absorbPower', 'stat/aoeRadius'];
      if (fx.shatterHealPct) {
        extraNotes.push(`heals ${pct(fx.shatterHealPct * get('healPower') * get('artPotency'))} max life`);
        cageMechs.push('stat/healPower');
      }
      if (fx.shatterLitePour) extraNotes.push(`pours ${fx.shatterLitePour.count[0]}–${fx.shatterLitePour.count[1]} ${MONSTERS[fx.shatterLitePour.monsterId]?.name ?? fx.shatterLitePour.monsterId}`);
      push('glassCage', cageMechs, 'Glass cage shell',
        `${cageHp} shell (${cDur})`, 'headline', extraNotes.join(' · '));
    }
    if (fx.type === 'gestaltConduct') {
      const wScaled = Math.round((fx.width ?? (fx.mode === 'detonate' ? 135 : 22)) * get('aoeRadius'));
      const modeLabel = fx.mode === 'lattice' ? 'Star-polygon lattice' : fx.mode === 'converge' ? 'Focal convergence' : 'Harmonic pulse';
      const gNotes: string[] = [`links ${fx.sources.join(', ')}`, fx.mode === 'detonate' ? `radius ${wScaled}` : `width ${wScaled}`];
      const gMechs: [string, ...string[]] = ['rule/gestaltArray', 'stat/aoeRadius'];
      if (fx.pullRadius) gNotes.push(`pulls within ${Math.round(fx.pullRadius * get('aoeRadius'))}`);
      if (fx.healAlliesPct) {
        gNotes.push(`heals ${pct(fx.healAlliesPct * get('healPower') * get('artPotency'))} max life`);
        gMechs.push('stat/healPower');
      }
      push('gestaltConduct', gMechs, 'Gestalt array',
        `${modeLabel} (${pct(fx.damageScale)})`, 'headline', gNotes.join(' · '));
    }
    if (fx.type !== 'buff' || !fx.duration) continue;
    if (fx.affects === 'allies') push('buffRadius_' + fx.id, ['stat/aoeRadius'], 'Ally blessing radius',
      String(Math.round((fx.radius ?? 0) * get('aoeRadius'))), 'detail', 'same team and story; granted when cast');
    push(`buff_${fx.id}`, ['stat/effectDuration'], 'Effect duration', secs(fx.duration * durScale), 'detail',
      Math.abs(durScale - 1) > 0.005 ? `base ${secs(fx.duration)}` : undefined);
  }
  if (!effects.some(e => e.type === 'gestaltConduct')) {
    const fuGestaltSkill = instanceFollowUps(inst)
      .map(fu => SKILLS[fu.skillId])
      .find(sd => sd?.effects.some(e => e.type === 'gestaltConduct'));
    const baseGestalt = fuGestaltSkill?.effects.find((e): e is Extract<typeof e, { type: 'gestaltConduct' }> => e.type === 'gestaltConduct');
    if (baseGestalt) {
      const overGestalt = instanceTreeOver(inst)?.gestaltConduct;
      const mergedG = overGestalt ? { ...baseGestalt, ...overGestalt } : baseGestalt;
      const wScaled = Math.round((mergedG.width ?? (mergedG.mode === 'detonate' ? 135 : 22)) * get('aoeRadius'));
      const modeLabel = mergedG.mode === 'lattice' ? 'Star-polygon lattice' : mergedG.mode === 'converge' ? 'Focal convergence' : 'Harmonic pulse';
      const gNotes: string[] = [`links ${mergedG.sources.join(', ')}`, mergedG.mode === 'detonate' ? `radius ${wScaled}` : `width ${wScaled}`];
      const gMechs: [string, ...string[]] = ['rule/gestaltArray', 'stat/aoeRadius'];
      if (mergedG.pullRadius) gNotes.push(`pulls within ${Math.round(mergedG.pullRadius * get('aoeRadius'))}`);
      if (mergedG.healAlliesPct) {
        gNotes.push(`heals ${pct(mergedG.healAlliesPct * get('healPower') * get('artPotency'))} max life`);
        gMechs.push('stat/healPower');
      }
      push('gestaltConduct', gMechs, 'Gestalt array',
        `${modeLabel} (${pct(mergedG.damageScale)})`, 'headline', gNotes.join(' · '));
    }
  }
  if (def.ultimate) {
    const overture = get('ultOverture');
    if (overture > 0) {
      const ovRad = Math.round(BESPOKE_ULT_CFG.overtureRadius * get('aoeRadius'));
      push('overtureOfRuin', ['stat/ultOverture', 'status/exposed', 'status/sundered', 'stat/aoeRadius', 'stat/effectDuration'],
        'Overture of ruin', `Exposed + Sundered (${ovRad} radius)`, 'detail', 'pulses before the Ultimate resolves');
    }
    const sanct = get('ultSanctuary');
    if (sanct > 0) {
      const wardAmt = Math.round(skillAbsorbAmount(caster, inst, 250 * sanct));
      const sRad = Math.round(BESPOKE_ULT_CFG.sanctuaryRadius * get('aoeRadius'));
      const sDur = secs(BESPOKE_ULT_CFG.sanctuaryDuration * durScale);
      push('sovereignSanctuary', ['stat/ultSanctuary', 'stat/absorbPower', 'stat/aoeRadius', 'stat/effectDuration'],
        'Sovereign sanctuary', `${wardAmt} barrier (${sDur})`, 'detail', `22% less damage taken & +120 poise within ${sRad}`);
    }
    const curtain = get('ultCurtainCall');
    if (curtain > 0) {
      const cRad = Math.round(BESPOKE_ULT_CFG.curtainCallRadius * get('aoeRadius'));
      push('curtainCallFinale', ['stat/ultCurtainCall', 'stat/aoeRadius'],
        'Curtain call finale', `${pct(curtain)} nova after ${secs(BESPOKE_ULT_CFG.curtainCallDelay)}`, 'detail',
        `${cRad} radius · rewinds non-Ultimate cooldowns by ${BESPOKE_ULT_CFG.curtainCallRewindSec}s`);
    }
    const echoRep = get('ultEchoReplay');
    if (echoRep > 0 && d.type !== 'aura' && d.type !== 'construct' && d.type !== 'summon' && !effects.some(e => e.type === 'shapeshift')) {
      push('mirageTwinReplay', ['stat/ultEchoReplay'],
        'Mirage twin replay', `${pct(echoRep)} replay after ${secs(BESPOKE_ULT_CFG.echoReplayDelay)}`, 'detail',
        'phantom twin repeats the Ultimate from launch origin');
    }
  }
  const taSpec = instanceTemporalAnchor(inst);
  if (taSpec) {
    const taDur = secs(taSpec.duration * durScale);
    const taNotes: string[] = [`${taDur} window`];
    if (taSpec.snapBack) taNotes.push('snaps back');
    if (taSpec.rewindResources) taNotes.push('rewinds Life/Mana/ES');
    if (taSpec.departSkillId && SKILLS[taSpec.departSkillId]) taNotes.push(`casts ${SKILLS[taSpec.departSkillId].name}`);
    push('temporalAnchor', ['rule/temporalAnchor', 'stat/effectDuration'], 'Chronal anchor',
      `Up to ${Math.round(taSpec.recordCasts)} casts at ${pct(taSpec.replayScale)}`, 'headline', taNotes.join(' · '));
  }
  if (d.type === 'ground' && d.domain?.law) {
    const law = d.domain.law;
    let lawVal = '';
    let lawNote: string | undefined;
    if (law.kind === 'ricochet_cage') {
      lawVal = `${law.bounces ?? 2} rebounds × ${Number((law.bounceMult ?? 1.15).toFixed(2))}`;
      lawNote = law.containEnemies ? 'fences enemies inside' : undefined;
    } else if (law.kind === 'gravity_well') {
      lawVal = `${pct(law.wallImpactMult ?? 1.35)} rim wall-slam`;
      lawNote = 'fences enemies inside';
    } else if (law.kind === 'shared_ledger') {
      lawVal = `${pct(law.shareFrac ?? 0.30)} splash`;
      lawNote = `up to ${law.maxTargets ?? 6} peers in ring`;
    } else {
      lawVal = `${pct(law.cooldownMult ?? 0.4)} cooldown`;
      const oNotes: string[] = [];
      if (law.manaRefundFrac) oNotes.push(`refunds ${pct(law.manaRefundFrac)} base mana`);
      if (law.lifeCostPct) oNotes.push(`costs ${pct(law.lifeCostPct)} max life`);
      lawNote = oNotes.join(' · ') || undefined;
    }
    push('crucibleLaw', ['rule/crucibleLaws', 'stat/aoeRadius', 'stat/effectDuration'], 'Crucible law', lawVal, 'headline', lawNote);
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
    const rideScale = capSpec?.kind === 'steed' && socketSpec(inst, 'peytral') ? SADDLE_INK.platedCapacity : 1;
    push('minionDuration', ['rule/minionLifespan'], capSpec?.kind === 'steed' ? 'Ride duration' : 'Minion lifespan', d.duration ? secs(d.duration * durScale * rideScale) : 'Until destroyed', 'detail');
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
      cycle = def.cooldownAt === 'press' ? Math.max(windup + lock, cd > 0 ? cd : 0)
        : windup + Math.max(lock, cd);
    } else if (mode === 'channel' && get('channelPersist') <= 0) {
      const ch = instanceChannel(inst);
      if (ch && ch.release?.pulses !== false) {
        const pulseSec = Math.max(CAST_TIMING.minPulse, ch.interval / caster.speedFactor(inst));
        push('pulseTime', [speedTopic], 'Pulse interval', secs(pulseSec));
        if (!ch.ramp && !ch.intervalJitter) {
          cycle = pulseSec;
        }
      }
    }
    if (cycle > 0 && Number.isFinite(cycle)) {
      estimatedHitDps = averageDirectHit / cycle;
    }
  }
  return { rows, estimatedHitDps, averageDirectHit, hasDetail: rows.some(r => r.group === 'detail') };
}
