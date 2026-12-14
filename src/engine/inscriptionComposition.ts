// ---------------------------------------------------------------------------
// Composable Inscription Runtime & Socket Forwarding Helpers
//
// Centralizes secondary payload scaling, multi-step conversion & lineage
// damage folding, shaped-AoE sizing, projectile-rider socket inheritance,
// mimic socket forwarding, support-minted surface evolution, potency-scaled
// modifier lists, and support-spawned minion cap folding so bespoke
// inscriptions compose uniformly across multi-socket combinations.
// ---------------------------------------------------------------------------

import type { Actor } from './actor';
import { dominantTypeOf } from './bodyVoices';
import { applyConversion, damageTagsForTypes } from './damage';
import {
  effectiveSkillLevel,
  grantedTags,
  hostSockets,
  instanceMods,
  instanceSizeOver,
  makeSkillInstance,
  resolveSizeOver,
  skillContextTags,
  socketSpec,
  supportFitsInst,
  type SkillDef,
  type SkillInstance,
} from './skills';
import {
  mod,
  type DamageType,
  type Modifier,
  type SkillTag,
} from './stats';

export interface ScaledInscriptionPayload {
  amounts: Partial<Record<DamageType, number>>;
  dominantType: DamageType;
  tags: Set<SkillTag>;
  extra: Modifier[];
  potency: number;
  radius: number;
  shape: number;
}

/**
 * Scale a secondary inscription hit or AoE burst through the same tag-filtered
 * damage, Universal Art Potency (`artPotency`), and lineage-aware multi-step
 * elemental conversion pipeline as primary skill damage, plus shaped AoE
 * radius (`aoeRadius`) and sigil geometry (`aoeShape`).
 */
export function scaleInscriptionPayload(
  caster: Actor,
  inst: SkillInstance | undefined,
  baseSlices: Partial<Record<DamageType, number>>,
  opts?: {
    baseRadius?: number;
    extraTags?: readonly SkillTag[];
    mult?: number;
  },
): ScaledInscriptionPayload {
  const sliceTypes = Object.keys(baseSlices).filter(
    k => (baseSlices[k as DamageType] ?? 0) > 0,
  ) as DamageType[];
  const fallbackType: DamageType = sliceTypes[0] ?? 'physical';
  const extraTagList: SkillTag[] = [
    ...sliceTypes,
    ...(opts?.extraTags ?? []),
  ];
  const tags = inst
    ? skillContextTags(inst, extraTagList)
    : new Set<SkillTag>(extraTagList);
  const extra = inst ? instanceMods(inst) : [];
  const potency = caster.sheet.get('artPotency', tags, extra);
  const mult = (opts?.mult ?? 1) * potency;

  const amounts: Partial<Record<DamageType, number>> = {};
  for (let i = 0; i < sliceTypes.length; i++) {
    const dt = sliceTypes[i];
    const base = baseSlices[dt] ?? 0;
    if (base <= 0) continue;
    const dtTags = damageTagsForTypes(tags, [dt]);
    amounts[dt] = base * mult * caster.sheet.get('damage', dtTags, extra);
  }

  if (Object.keys(amounts).length > 0) {
    applyConversion(caster, amounts, tags, extra, true);
  }

  const dominantType = dominantTypeOf(amounts) ?? fallbackType;
  const radius = opts?.baseRadius !== undefined
    ? opts.baseRadius * caster.sheet.get('aoeRadius', tags, extra)
    : 0;
  const shape = opts?.baseRadius !== undefined
    ? caster.sheet.get('aoeShape', tags, extra)
    : 0;

  return { amounts, dominantType, tags, extra, potency, radius, shape };
}

/** Inscriptions that must never recursively board support-minted sub-projectiles. */
const NON_RIDER_PROJECTILE_SUPPORTS = new Set<string>([
  'held_note',
  'living_missile',
  'spirit_totem',
  'ritual_ground',
  'risen_offering',
  'keen_study',
  'lingering_moment',
  'resounding_coda',
  'phantasmal_echo',
  'ancestral_call',
]);

/** Classification tags preserved from a host skill onto minted projectile riders. */
const INHERITED_CLASSIFICATION_TAGS: readonly SkillTag[] = [
  'attack',
  'spell',
  'song',
  'warcry',
  'grab',
  'throw',
  'curse',
  'minion',
  'companion',
  'cultivar',
  'syzygy',
];

/**
 * Mint a secondary projectile `SkillInstance` (e.g. Held Note cascade bolts or
 * Living Missile shrapnel rings) that inherits its host Art's classification
 * tags, granted tags, compatible socketed projectile/hit inscriptions (pierce,
 * fork, chain, ricochet, colossal/pulsating size, wakes, linked tethers,
 * crosswind, rolling detonation, elemental conversions, penetration), and any
 * non-boarded extra modifiers without double-folding boarded sockets.
 */
export function mintProjectileRiderInstance(
  hostInst: SkillInstance | undefined,
  riderDef: SkillDef,
  riderExtraMods?: readonly Modifier[],
): SkillInstance {
  if (!hostInst) {
    const bare = makeSkillInstance(riderDef, 1, 0);
    if (riderExtraMods?.length) bare.extraMods = [...riderExtraMods];
    return bare;
  }

  const mergedTags = new Set<SkillTag>(riderDef.tags);
  mergedTags.add('projectile');
  for (const ct of INHERITED_CLASSIFICATION_TAGS) {
    if (hostInst.def.tags.includes(ct)) mergedTags.add(ct);
  }
  for (const gt of grantedTags(hostInst)) {
    if (gt !== 'totem' && gt !== 'construct' && gt !== 'summon' && gt !== 'mirage') {
      mergedTags.add(gt);
    }
  }

  const enrichedDef: SkillDef = {
    ...riderDef,
    tags: [...mergedTags],
  };
  const serving = hostSockets(hostInst);
  const out = makeSkillInstance(enrichedDef, effectiveSkillLevel(hostInst), Math.max(serving.length, 6));
  out.sockets = [];

  const boardedIds = new Set<string>();
  let grew = true;
  while (grew) {
    grew = false;
    for (const sock of serving) {
      if (boardedIds.has(sock.def.id)) continue;
      if (NON_RIDER_PROJECTILE_SUPPORTS.has(sock.def.id)) continue;
      if (sock.def.trigger !== undefined) continue;
      if (!supportFitsInst(sock.def, out, sock.rolled)) continue;
      out.sockets.push({
        def: sock.def,
        level: sock.level,
        ...(sock.rolled ? { rolled: { ...sock.rolled } } : {}),
      });
      boardedIds.add(sock.def.id);
      grew = true;
    }
  }

  // Carry over host extraMods plus modifiers from non-boarded host sockets
  // (e.g. a Grab-only or Song-only damage/conversion gem) without double-applying
  // sockets that already boarded `out.sockets`, and skipping negative damage/speed
  // penalties from non-boarded meta/economy sockets if any.
  const carryMods: Modifier[] = [...(hostInst.extraMods ?? [])];
  for (const sock of serving) {
    if (boardedIds.has(sock.def.id)) continue;
    if (sock.def.id === 'held_note' || sock.def.id === 'living_missile') continue;
    for (const m of sock.def.mods) {
      if (m.stat === 'heldNoteDmg' || m.stat === 'livingMissileRing' || m.stat === 'castAsTotem' || m.stat === 'channelPersist') continue;
      carryMods.push(m);
    }
    if (sock.level > 1 && sock.def.perLevel) {
      const bonusLvls = sock.level - 1;
      for (const pm of sock.def.perLevel) {
        carryMods.push({ ...pm, value: pm.value * bonusLvls });
      }
    }
  }
  if (riderExtraMods?.length) carryMods.push(...riderExtraMods);
  if (carryMods.length > 0) out.extraMods = carryMods;
  return out;
}

/**
 * Forward compatible sibling inscriptions from a host Art onto a mimicked or
 * converted skill execution (e.g. Keen Study), iterating to fixpoint so
 * tag-granting inscriptions unlock dependent sibling inscriptions regardless
 * of socket order.
 */
export function forwardCompatibleMimicSockets(
  hostInst: SkillInstance,
  mimicInst: SkillInstance,
  excludeSupportId = 'keen_study',
): void {
  const serving = hostSockets(hostInst);
  mimicInst.sockets = [];
  const boarded = new Set<string>();
  let grew = true;
  while (grew) {
    grew = false;
    for (const sock of serving) {
      if (sock.def.id === excludeSupportId || boarded.has(sock.def.id)) continue;
      if (sock.def.trigger !== undefined) continue;
      if (!supportFitsInst(sock.def, mimicInst, sock.rolled)) continue;
      mimicInst.sockets.push({
        def: sock.def,
        level: sock.level,
        ...(sock.rolled ? { rolled: { ...sock.rolled } } : {}),
      });
      boarded.add(sock.def.id);
      grew = true;
    }
  }
}

export interface SupportSurfaceProps {
  tags: Set<SkillTag>;
  extra: Modifier[];
  radius: number;
  radius0: number | undefined;
  linger: number;
  shape: number;
  sizeOver: ReturnType<typeof resolveSizeOver>;
  grow: ReturnType<typeof socketSpec<'zoneGrow'>>;
  exposure: { after: number; dwell: Map<number, number> } | undefined;
  exposureDomain: true | undefined;
  scourPower: number | undefined;
  emit: ReturnType<typeof socketSpec<'zoneEmit'>>;
  rotate: number | undefined;
  pendulum: { arc: number; period: number; base: number } | undefined;
}

/**
 * Resolve all co-socketed surface-evolution properties (`aoeRadius`,
 * `effectDuration`, `aoeShape` sigils, `Tidal Ground` `sizeOver`, `Overgrowth`
 * `zoneGrow`, `Exposure`, `Scouring Grit`, `Cinderwake` `zoneEmit`, `Spin`, and
 * `Pendulum`) for a support-spawned ground zone.
 */
export function buildSupportSurfaceProps(
  caster: Actor,
  inst: SkillInstance,
  baseRadius: number,
  baseLinger: number,
  facing = caster.facing,
  extraTags: readonly SkillTag[] = ['aoe', 'duration'],
): SupportSurfaceProps {
  const tags = skillContextTags(inst, [...extraTags]);
  const extra = instanceMods(inst);
  const rad = baseRadius * caster.sheet.get('aoeRadius', tags, extra);
  const sizeOver = resolveSizeOver(instanceSizeOver(inst));
  const linger = baseLinger * caster.sheet.get('effectDuration', tags, extra);
  const shape = caster.sheet.get('aoeShape', tags, extra);
  const grow = socketSpec(inst, 'zoneGrow');
  const exp = socketSpec(inst, 'exposure');
  const scour = caster.sheet.get('zoneScour', tags, extra);
  const zoneEmit = socketSpec(inst, 'zoneEmit');
  const spin = caster.sheet.get('aoeSpin', tags, extra, 0);
  const pend = hostSockets(inst).find(s => s.def.pendulum)?.def.pendulum;
  return {
    tags,
    extra,
    radius: rad * (sizeOver?.from ?? 1),
    radius0: sizeOver ? rad : undefined,
    linger,
    shape,
    sizeOver,
    grow,
    exposure: exp?.after ? { after: exp.after, dwell: new Map<number, number>() } : undefined,
    exposureDomain: exp?.domain ? true : undefined,
    scourPower: scour > 0 ? scour : undefined,
    emit: zoneEmit ? { skillId: zoneEmit.skillId, interval: zoneEmit.interval, at: zoneEmit.at, bearing: zoneEmit.bearing } : undefined,
    rotate: spin !== 0 ? spin : undefined,
    pendulum: pend ? { arc: pend.arcDeg * Math.PI / 180, period: pend.period, base: facing } : undefined,
  };
}

/**
 * Scale numeric modifier magnitudes by Universal Art Potency (`artPotency`),
 * preserving boolean/enum `'override'` modifiers untouched.
 */
export function scaleModsByPotency(mods: readonly Modifier[], potency: number): Modifier[] {
  if (Math.abs(potency - 1) <= 1e-6) return mods as Modifier[];
  return mods.map(m => (m.kind === 'override' ? m : { ...m, value: m.value * potency }));
}

/**
 * Fold socketed & global `minionMaxCount` bonuses/penalties (Legion Doctrine,
 * Commanding, Titanic, +1 Maximum Minions) onto a support-spawned minion cap,
 * clamped to at least 1 active minion when `baseCap > 0`.
 */
export function effectiveSpawnedMinionCap(
  caster: Actor,
  inst: SkillInstance | undefined,
  baseCap: number,
): number {
  if (baseCap <= 0) return 0;
  const tags = inst ? skillContextTags(inst) : undefined;
  const extra = inst ? instanceMods(inst) : undefined;
  return Math.max(1, Math.round(caster.sheet.get('minionMaxCount', tags, extra, baseCap)));
}

/** Build an internal modifier Helper re-export convenience if needed. */
export { mod };
