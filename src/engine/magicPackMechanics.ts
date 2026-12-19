import { paidRecovery } from './mendCue';
import type { Actor } from './actor';
import type { MagicPackDef } from './magicPacks';
import { MAGIC_PACKS, MAGIC_PACK_CFG } from '../data/magicPacks';
import { DAMAGE_TYPES, mod, type DamageType } from './stats';
import { sameStory } from './tiers';
import { angleDiff, clamp, pointSegDist, type Vec2 } from '../core/math';
import { stepMagicPackEvents, type MagicPackEvents } from './magicPackEvents';

export interface MagicPackBearer {
  /** False for an exposed leader whose followers do not have ward protection. */
  protectedOthers?: boolean;
  /** No timer means the exposed role passes only when its bearer leaves. */
  rotateEvery?: number;
  warning: number;
  onLoss: 'next' | 'end';
  /** A siphon: only nearby, visible original members contribute. */
  siphonRadius?: number;
  /** Optional safe lantern aura radius around the bearer (spares foes inside). */
  safeAuraRadius?: number;
  color: string;
}
export interface MagicPackBeam {
  skill: string; cooldown: number; initialDelay: number; warning: number;
  travel: number; pulseLength: number; halfWidth: number; range: number;
  /** Endpoints hold their feet. Forced displacement beyond this cancels. */
  breakDistance: number;
  /** Number of simultaneous beams (default 1; 2 for Crossfire Lattice). */
  pairs?: number;
}
export interface MagicPackGrave {
  skill: string; warning: number; radius: number; halfWidth: number;
  spokes: number; turnSpeed: number; tick: number;
}
export interface MagicPackPodSpec {
  trigger: 'periodic' | 'death' | 'halfLife';
  mode: 'allyCatch' | 'hazardPop' | 'soulTravel' | 'reviveHusk' | 'shadowReturn';
  fuse: number;
  cooldown?: number;
  initialDelay?: number;
  radius: number;
  speed?: number;
  skill?: string;
  healFrac?: number;
  pliesGrant?: number;
  buffSec?: number;
  stompRadius?: number;
}
export interface MagicPackFieldObjSpec {
  kind: 'sigil' | 'billiards' | 'prism';
  cooldown: number;
  initialDelay: number;
  duration: number;
  radius: number;
  skill?: string;
}
export interface MagicPackSniperSpec {
  skill: string; cooldown: number; initialDelay: number; warning: number;
  range: number; breakDistance: number;
}
export interface MagicPackVaultSpec {
  skill: string; cooldown: number; initialDelay: number; warning: number;
  radius: number; range: number;
}
export interface MagicPackRetortSpec {
  skill: string; cooldown: number; initialDelay: number; window: number; radius: number;
}
export interface MagicPackPolaritySpec {
  skill: string; radius: number; tick: number;
}
export interface MagicPackVolleySpec {
  skill: string; cooldown: number; initialDelay: number; warning: number;
  count: number; spread: number; range: number; allSynchronized?: boolean;
}
export interface MagicPackSwapSpec {
  belowLife: number; cooldown: number; warning: number; range: number;
}
export interface MagicPackWebSpec {
  skill: string; cooldown: number; initialDelay: number; warning: number;
  active: number; range: number; tick: number; halfWidth: number;
}
export interface MagicPackPendulumSpec {
  skill: string; radius: number; turnSpeed: number; tick: number; halfWidth: number;
}

export interface MagicPackGraveState {
  slot: number; x: number; y: number; tier: number; angle: number; warmup: number; tickLeft: number;
}
interface MagicPackPulse {
  from: number; to: number; a: Vec2; b: Vec2; tier: number;
  elapsed: number; hits: number[];
}
interface PodInstance {
  mode: MagicPackPodSpec['mode'];
  x: number; y: number; tier: number;
  left: number; total: number; radius: number;
  targetSlot?: number; defId?: string; level?: number;
}
interface SigilInstance {
  x: number; y: number; tier: number; radius: number; left: number; total: number; playerDwell: number;
}
interface BilliardInstance {
  propId: number; left: number; total: number; radius: number; punted: boolean; vx: number; vy: number;
}

export interface MagicPackRuntime {
  bearer?: number; retired?: boolean; rotateLeft: number;
  beamLeft: number; pairCursor: number; beam?: MagicPackPulse;
  extraBeams?: MagicPackPulse[];
  graves: MagicPackGraveState[];
  events?: MagicPackEvents;
  // Extended composable state (pure JSON)
  auxLeft?: number;
  pods?: PodInstance[];
  halfLifeFired?: number[];
  packBuffLeft?: number;
  sigil?: SigilInstance;
  billiard?: BilliardInstance;
  prismPropId?: number;
  prismAngle?: number;
  prismTickLeft?: number;
  sniper?: { slot: number; targetId: number; anchorX: number; anchorY: number; left: number };
  vault?: { slot: number; originX: number; originY: number; destX: number; destY: number; left: number };
  retort?: { slot: number; left: number; struck: boolean };
  polarityTickLeft?: number;
  volley?: { slot: number; aimX: number; aimY: number; left: number };
  swap?: { fromSlot: number; toSlot: number; left: number };
  web?: { slots: number[]; anchors: Vec2[]; left: number; total: number; warning: boolean; tickLeft: number };
  pendulumAngle?: number;
  pendulumTickLeft?: number;
  sharedTone?: DamageType;
}
/** Host-produced geometry is also the wire/draw geometry. Width is HALF-width. */
export type MagicPackVisual = {
  kind: 'beam' | 'grave' | 'siphon' | 'burst' | 'mend' | 'ritual' | 'pod' | 'sigil' | 'halo';
  pack: number; color: string;
  ax: number; ay: number; bx: number; by: number; width: number;
  warning: boolean; progress: number; tier: number;
  cx?: number; cy?: number; radius?: number;
  innerRadius?: number; points?: Vec2[];
  /** Optional warning tether from a remote footprint to its actual caster. */
  sourceX?: number; sourceY?: number;
  sub?: string;
  fx?: string;
  actorId?: number;
};
export interface MagicPackContext {
  dormant?(a: Actor): boolean;
  elapsed?(a: Actor, dt: number): number;
  enemies(a: Actor): Actor[];
  clear(a: Vec2, b: Vec2, tier: number): boolean;
  clip(a: Vec2, b: Vec2, tier: number): Vec2;
  actorById?(id: number): Actor | undefined;
  hit(a: Actor, skill: string, victim: Actor, dmgMult?: number): void;
  walkable?(x: number, y: number, radius: number, tier: number, mover?: Actor, from?: Vec2): Vec2;
  fireProjectile?(caster: Actor, skill: string, angle: number): void;
  spawnProp?(owner: Actor, opts: {
    name: string; pos: Vec2; radius: number; color: string; plies: number;
    anchored?: boolean; look?: string; material?: Actor['material'];
    onStruck?: (attacker: Actor, prop: Actor) => void;
  }): Actor;
  spawnMonster?(defId: string, level: number, team: Actor['team'], pos: Vec2, tier: number, owner?: Actor): Actor | null;
  killSilent?(a: Actor): void;
  grantPlayerSigilBuff?(player: Actor): void;
  flash?(pos: Vec2, radius: number, color: string, tier: number, opts?: {
    skill?: string;
    moment?: import('../data/worldMoments').WorldMoment;
    innerRadius?: number;
    life?: number;
  }): void;
}

function active(a: Actor): boolean {
  return !!a.magicPack && !a.dead && !a.owner && a.team === 'enemy' && a.rarity === 'magic';
}
function fresh(def: MagicPackDef): MagicPackRuntime {
  const initAux = def.pod?.initialDelay ?? def.fieldObj?.initialDelay ?? def.sniper?.initialDelay
    ?? def.vault?.initialDelay ?? def.retort?.initialDelay ?? def.volley?.initialDelay
    ?? def.web?.initialDelay ?? 3.0;
  return {
    rotateLeft: def.bearer?.rotateEvery ?? 0,
    beamLeft: def.beam?.initialDelay ?? 0,
    pairCursor: 0,
    graves: [],
    auxLeft: initAux,
  };
}
const gap = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.y - b.y);
const slot = (a: Actor): number => a.magicPack!.slot!;

/** Re-entry keeps roles, relative clocks and corpse positions, but re-arms all
 * danger with a fresh warning. Never resume an unseen already-firing beam. */
export function restoreMagicPackRuntime(raw: unknown, def: MagicPackDef, size: number): MagicPackRuntime | undefined {
  if (!raw || typeof raw !== 'object') return;
  const r = raw as Partial<MagicPackRuntime>, out = fresh(def);
  const validSlot = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0 && (n as number) < size;
  if (validSlot(r.bearer)) out.bearer = r.bearer;
  if (r.retired === true) out.retired = true;
  if (Number.isFinite(r.rotateLeft)) out.rotateLeft = Math.max(def.bearer?.warning ?? 0,
    Math.min(def.bearer?.rotateEvery ?? 0, r.rotateLeft!));
  if (Number.isSafeInteger(r.pairCursor) && r.pairCursor! >= 0) out.pairCursor = r.pairCursor! % (size * size);
  if (def.grave && Array.isArray(r.graves)) for (const g of r.graves.slice(0, size - 1)) {
    if (!g || !validSlot(g.slot) || out.graves.some(v => v.slot === g.slot)
      || ![g.x, g.y, g.angle].every(Number.isFinite) || !Number.isSafeInteger(g.tier) || g.tier < 0) continue;
    out.graves.push({ slot: g.slot, x: g.x, y: g.y, tier: g.tier,
      angle: g.angle % (Math.PI * 2), warmup: def.grave.warning, tickLeft: def.grave.tick });
  }
  if (Array.isArray(r.halfLifeFired)) {
    out.halfLifeFired = r.halfLifeFired.filter(validSlot);
  }
  return out;
}

/** Actual deaths alone plant anchors or death-pods. Silent retirement/ownership never does. */
export function magicPackFallen(a: Actor, actors: readonly Actor[]): void {
  const p = a.magicPack, def = p && MAGIC_PACKS[p.mechanic];
  if (!p || (!def?.grave && def?.pod?.trigger !== 'death') || a.owner || a.team !== 'enemy' || a.rarity !== 'magic') return;
  const living = actors.filter(b => active(b) && b.magicPack!.id === p.id && b.magicPack!.mechanic === p.mechanic);
  if (!living.length) return;
  const state = p.runtime ?? living[0].magicPack!.runtime ?? fresh(def);
  const member = p.slot ?? 0;
  if (def.grave && !state.graves.some(g => g.slot === member) && state.graves.length < p.size - 1) {
    state.graves.push({ slot: member, x: a.pos.x, y: a.pos.y, tier: a.tier,
      angle: a.facing, warmup: def.grave.warning, tickLeft: def.grave.tick });
  }
  if (def.pod?.trigger === 'death' && !a.noBounty) {
    const nearestKin = [...living].filter(b => sameStory(a, b))
      .sort((x, y) => gap(a.pos, x.pos) - gap(a.pos, y.pos))[0];
    (state.pods ??= []).push({
      mode: def.pod.mode,
      x: a.pos.x, y: a.pos.y, tier: a.tier,
      left: def.pod.fuse, total: def.pod.fuse, radius: def.pod.radius,
      targetSlot: nearestKin ? slot(nearestKin) : undefined,
      defId: a.defId, level: a.level,
    });
  }
  for (const b of living) b.magicPack!.runtime = state;
}

function hasAnyMechanic(def: MagicPackDef): boolean {
  return !!(def.bearer || def.beam || def.grave || def.burst || def.mend || def.ritual
    || def.wake || def.alignGuard || def.cohortTune || def.pod || def.fieldObj
    || def.sniper || def.vault || def.retort || def.polarity || def.volley
    || def.swap || def.web || def.pendulum);
}

const magicPackGroupsScratch = new Map<number, Actor[]>();
const magicPackByIdScratch = new Map<number, Actor>();

/** Single live fold for roles, drains and dangerous geometry. No recipe-id
 * branches; new recipes combine composable specs as data. */
export function stepMagicPackMechanics(actors: readonly Actor[], dt: number, ctx: MagicPackContext): MagicPackVisual[] {
  const visuals: MagicPackVisual[] = [];
  const groups = magicPackGroupsScratch;
  groups.clear();

  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    if (a.magicPackRole !== undefined) a.magicPackRole = undefined;
    if (a.magicPackPending !== 0) a.magicPackPending = 0;
    if (a.magicPackDonors !== 0) a.magicPackDonors = 0;
    if (!active(a)) {
      if (a.magicPackTouched || a.magicPack !== undefined) {
        a.magicPackTouched = false;
        if (a.sheet.getSourceMods('magicPack:beamChannel')) a.sheet.removeSource('magicPack:beamChannel');
        if (a.sheet.getSourceMods('magicPack:eventChannel')) a.sheet.removeSource('magicPack:eventChannel');
        if (a.sheet.getSourceMods('magicPack:auxHold')) a.sheet.removeSource('magicPack:auxHold');
        if (a.sheet.getSourceMods('magicPack:packBuff')) a.sheet.removeSource('magicPack:packBuff');
        if (a.sheet.getSourceMods('magicPack:tune')) a.sheet.removeSource('magicPack:tune');
        if (a.shellGuard?.fromAura === '__magicPack') a.shellGuard = undefined;
        if (a.wake && a.wake.skillId.startsWith('magic_pack_')) a.wake = undefined;
        if (a.hitObservers?.has('magicPack:retort')) a.hitObservers.delete('magicPack:retort');
      }
      continue;
    }
    a.magicPackTouched = true;
    const p = a.magicPack!;
    const group = groups.get(p.id);
    if (group) group.push(a); else groups.set(p.id, [a]);
  }
  if (groups.size === 0) return visuals;
  const byId = magicPackByIdScratch;
  byId.clear();
  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    byId.set(a.id, a);
  }
  const lookup = (id: number): Actor | undefined => byId.get(id) ?? ctx.actorById?.(id);
  for (const group of groups.values()) {
    const packId = group[0].magicPack!.id;
    const def = MAGIC_PACKS[group[0].magicPack!.mechanic];
    if (!def?.beam) for (const a of group) {
      if (a.sheet.getSourceMods('magicPack:beamChannel')) a.sheet.removeSource('magicPack:beamChannel');
    }
    if (!def?.burst && !def?.mend && !def?.ritual) for (const a of group) {
      if (a.sheet.getSourceMods('magicPack:eventChannel')) a.sheet.removeSource('magicPack:eventChannel');
    }
    if (!def || !hasAnyMechanic(def)) continue;
    // Pre-mechanic saves had no slots. Assign once; new cohorts mint them.
    const used = new Set(group.map(a => a.magicPack!.slot).filter(n => n !== undefined));
    for (const a of group) if (a.magicPack!.slot === undefined) {
      let i = 0; while (used.has(i)) i++; a.magicPack!.slot = i; used.add(i);
    }
    group.sort((a, b) => slot(a) - slot(b));
    const state = group[0].magicPack!.runtime ?? fresh(def);
    for (const a of group) a.magicPack!.runtime = state;
    const kin = (a: Actor, b: Actor): boolean => sameStory(a, b) && a.faction === b.faction
      && a.magicPack!.mechanic === b.magicPack!.mechanic;
    const foesOf = (a: Actor): Actor[] => ctx.enemies(a).filter(e => !e.dead && !e.untargetable && sameStory(a, e));
    const awakeGroup = group.filter(a => !ctx.dormant?.(a));
    const engaged = awakeGroup.some(a => foesOf(a).some(e => gap(a.pos, e.pos) <= MAGIC_PACK_CFG.engageRadius));
    const baseDt = awakeGroup.length
      ? awakeGroup.reduce((sum, a) => sum + Math.max(0, ctx.elapsed ? ctx.elapsed(a, dt) : dt), 0) / awakeGroup.length
      : Math.max(0, dt);
    const elapsed = engaged ? baseDt : 0;
    const auxHeld = new Set<Actor>();

    // --- Wake footprints (Froststep) ---
    if (def.wake) {
      for (const a of group) {
        if (!a.wake) a.wake = { skillId: def.wake.skill, everyDist: def.wake.everyDist, dmgMult: 1 };
      }
    }

    // --- Aligned Front Guard (Lockstep) ---
    if (def.alignGuard) {
      const ag = def.alignGuard;
      for (const a of group) {
        const alignedCount = group.filter(b => b !== a && kin(a, b) && gap(a.pos, b.pos) <= 260
          && Math.abs(angleDiff(a.facing, b.facing)) <= ag.maxSpread).length;
        if (alignedCount >= ag.minAligned) {
          if (!a.shellGuard) {
            const max = Math.max(10, Math.round(a.maxLife() * ag.maxFrac));
            a.shellGuard = {
              side: 'front', arcDeg: ag.arcDeg, max, pool: max, regenDelay: 3.5,
              regenRate: Math.max(2, max * 0.25), lastHitAt: -999, broken: false,
              color: ag.color, fromAura: '__magicPack',
            };
          }
        } else if (a.shellGuard?.fromAura === '__magicPack') {
          a.shellGuard = undefined;
        }
      }
    }

    // --- Cohort Chromatic Tuning (Attuned Chorus) ---
    if (def.cohortTune) {
      for (const a of group) {
        if (!a.tune) a.tune = { pulse: false };
        if (a.tone && a.tone !== 'physical' && DAMAGE_TYPES.includes(a.tone) && a.tone !== state.sharedTone) {
          state.sharedTone = a.tone;
        }
      }
      if (state.sharedTone) {
        for (const a of group) {
          a.tone = state.sharedTone;
          a.sheet.setSource('magicPack:tune', [mod(`${state.sharedTone}Res`, 'flat', def.cohortTune.resistBonus)]);
        }
      }
    }

    // --- Shared Pack Buff Decay (Ember-Toss / Claimed Ground) ---
    if ((state.packBuffLeft ?? 0) > 0) {
      state.packBuffLeft = Math.max(0, state.packBuffLeft! - Math.max(0, dt));
      for (const a of group) {
        if (state.packBuffLeft! > 0) {
          if (!a.sheet.getSourceMods('magicPack:packBuff')) {
            a.sheet.setSource('magicPack:packBuff', [
              mod('attackSpeed', 'increased', 0.22),
              mod('castSpeed', 'increased', 0.22),
              mod('moveSpeed', 'increased', 0.18),
            ]);
          }
          if (engaged && !ctx.dormant?.(a)) {
            visuals.push({
              kind: 'halo', pack: packId, color: def.color,
              ax: a.pos.x, ay: a.pos.y, bx: a.pos.x, by: a.pos.y,
              width: 2.2, warning: false, progress: 1, tier: a.tier,
              radius: a.radius + 9, sub: 'packBuff',
            });
          }
        } else a.sheet.removeSource('magicPack:packBuff');
      }
    }

    // --- Bearer / Siphon / Safe Lantern ---
    if (def.bearer && !state.retired) {
      let bearer = group.find(a => slot(a) === state.bearer);
      const successor = (): Actor => group.find(a => slot(a) > (state.bearer ?? -1)) ?? group[0];
      if (!bearer && state.bearer !== undefined && def.bearer.onLoss === 'end') state.retired = true;
      if (!state.retired) {
        if (!bearer) { bearer = successor(); state.bearer = slot(bearer); state.rotateLeft = def.bearer.rotateEvery ?? 0; }
        if (def.bearer.rotateEvery && group.length > 1) {
          state.rotateLeft -= elapsed;
          if (state.rotateLeft <= 0) { bearer = successor(); state.bearer = slot(bearer); state.rotateLeft = def.bearer.rotateEvery; }
          if (state.rotateLeft <= def.bearer.warning) successor().magicPackPending = 1 - state.rotateLeft / def.bearer.warning;
        }
        for (const a of group) a.magicPackRole = a === bearer ? 'bearer' : 'member';
        if (def.bearer.safeAuraRadius && bearer) {
          visuals.push({
            kind: 'sigil', pack: packId, color: def.bearer.color,
            ax: bearer.pos.x, ay: bearer.pos.y, bx: bearer.pos.x, by: bearer.pos.y,
            width: 2, warning: false, progress: 1, tier: bearer.tier,
            radius: def.bearer.safeAuraRadius, sub: 'lantern',
          });
        }
        if (def.bearer.siphonRadius) for (const a of group) {
          if (a === bearer || !kin(a, bearer) || gap(a.pos, bearer.pos) > def.bearer.siphonRadius
            || !ctx.clear(a.pos, bearer.pos, a.tier)) continue;
          a.magicPackRole = 'donor'; bearer.magicPackDonors++;
          visuals.push({ kind: 'siphon', pack: a.magicPack!.id, color: def.color, ax: a.pos.x, ay: a.pos.y,
            bx: bearer.pos.x, by: bearer.pos.y, width: 2, warning: false, progress: 0, tier: a.tier });
        }
      }
    }

    // --- Burst / Mend / Ritual Events (run AFTER bearer so Lantern-Bearers knows its bearer) ---
    if (def.burst || def.mend || def.ritual) stepMagicPackEvents(group, def, state.events ??= {}, dt, engaged, def.color, ctx, visuals);

    // --- Beam & Crossfire Lattice ---
    const beam = def.beam;
    if (beam) {
      const wantPairs = beam.pairs ?? 1;
      if (!engaged) { state.beam = undefined; state.extraBeams = undefined; state.beamLeft = beam.initialDelay; }
      const activePulses: MagicPackPulse[] = [
        ...(state.beam ? [state.beam] : []),
        ...(state.extraBeams ?? []),
      ].filter(pulse => {
        const a = group.find(x => slot(x) === pulse.from), b = group.find(x => slot(x) === pulse.to);
        return !!a && !!b && kin(a, b) && gap(a.pos, pulse.a) <= beam.breakDistance
          && gap(b.pos, pulse.b) <= beam.breakDistance && ctx.clear(pulse.a, pulse.b, pulse.tier);
      });
      if (!activePulses.length && (state.beam || state.extraBeams?.length)) {
        state.beam = undefined; state.extraBeams = undefined; state.beamLeft = beam.cooldown;
      }
      if (!activePulses.length && engaged) {
        state.beamLeft -= elapsed;
        if (state.beamLeft <= 0) {
          const pairs = group.flatMap((a, i) => group.slice(i + 1).filter(b => kin(a, b)
            && gap(a.pos, b.pos) <= beam.range && gap(a.pos, b.pos) > a.radius + b.radius
            && ctx.clear(a.pos, b.pos, a.tier)).map(b => [a, b] as const));
          if (pairs.length) {
            const count = Math.min(wantPairs, pairs.length);
            for (let pIdx = 0; pIdx < count; pIdx++) {
              const [a, b] = pairs[state.pairCursor++ % pairs.length];
              activePulses.push({ from: slot(a), to: slot(b), a: { ...a.pos }, b: { ...b.pos }, tier: a.tier, elapsed: 0, hits: [] });
            }
          } else state.beamLeft = beam.initialDelay;
        }
      }
      const survivingPulses: MagicPackPulse[] = [];
      for (const pulse of activePulses) {
        const previous = pulse.elapsed;
        if (previous > 0 || state.beamLeft > 0) pulse.elapsed += elapsed;
        else { state.beamLeft = beam.cooldown; }
        const warning = pulse.elapsed < beam.warning;
        const fraction = Math.max(0, Math.min(1, (pulse.elapsed - beam.warning) / beam.travel));
        const length = gap(pulse.a, pulse.b);
        const head = fraction * (length + beam.pulseLength);
        const tail = Math.max(0, head - beam.pulseLength), tip = Math.min(length, head);
        const point = (d: number): Vec2 => ({ x: pulse.a.x + (pulse.b.x - pulse.a.x) * d / length,
          y: pulse.a.y + (pulse.b.y - pulse.a.y) * d / length });
        const start = warning ? pulse.a : point(Math.min(length, tail));
        const end = warning ? pulse.b : point(Math.max(0, tip));
        visuals.push({ kind: 'beam', pack: packId, color: def.color,
          ax: start.x, ay: start.y, bx: end.x, by: end.y, width: beam.halfWidth,
          warning, progress: warning ? pulse.elapsed / beam.warning : fraction, tier: pulse.tier });
        const caster = group.find(a => slot(a) === pulse.from)!;
        if (!warning && elapsed > 0 && caster) {
          const previousHead = Math.max(0, (previous - beam.warning) / beam.travel) * (length + beam.pulseLength);
          const sweepStart = point(Math.min(length, Math.max(0, previousHead - beam.pulseLength)));
          for (const target of ctx.enemies(caster)) {
            if (!active(caster)) break;
            if (target.dead || target.untargetable || !sameStory(target, pulse) || pulse.hits.includes(target.id)
              || pointSegDist(target.pos.x, target.pos.y, sweepStart.x, sweepStart.y, end.x, end.y) > beam.halfWidth + target.radius) continue;
            pulse.hits.push(target.id); ctx.hit(caster, beam.skill, target);
          }
        }
        if (pulse.elapsed < beam.warning + beam.travel) survivingPulses.push(pulse);
        else state.beamLeft = beam.cooldown;
      }
      state.beam = survivingPulses[0];
      state.extraBeams = survivingPulses.length > 1 ? survivingPulses.slice(1) : undefined;
      for (const a of group) {
        const held = survivingPulses.some(p => slot(a) === p.from || slot(a) === p.to);
        if (held && !a.sheet.getSourceMods('magicPack:beamChannel')) a.sheet.setSource('magicPack:beamChannel', [mod('moveSpeed', 'more', -1)]);
        if (!held && a.sheet.getSourceMods('magicPack:beamChannel')) a.sheet.removeSource('magicPack:beamChannel');
      }
    }

    // --- Gravewheels ---
    const grave = def.grave;
    if (grave) for (const g of state.graves) {
      const graveElapsed = Math.max(0, dt);
      const warning = g.warmup > 0;
      if (warning) g.warmup = Math.max(0, g.warmup - graveElapsed);
      else g.angle = (g.angle + grave.turnSpeed * graveElapsed) % (Math.PI * 2);
      g.tickLeft -= warning ? 0 : graveElapsed;
      const strike = !warning && graveElapsed > 0 && g.tickLeft <= 0;
      if (strike) g.tickLeft = grave.tick;
      const caster = group.find(a => a.tier === g.tier);
      const hit = new Set<number>();
      for (let i = 0; i < grave.spokes; i++) {
        const angle = g.angle + i * Math.PI * 2 / grave.spokes;
        const a = { x: g.x, y: g.y }, rawEnd = { x: g.x + Math.cos(angle) * grave.radius, y: g.y + Math.sin(angle) * grave.radius };
        const end = ctx.clip(a, rawEnd, g.tier);
        visuals.push({ kind: 'grave', pack: packId, color: def.color,
          ax: g.x, ay: g.y, bx: end.x, by: end.y, width: grave.halfWidth,
          cx: g.x, cy: g.y, radius: grave.radius, warning, progress: 1 - g.warmup / grave.warning, tier: g.tier });
        if (strike && caster) for (const target of ctx.enemies(caster)) {
          if (!active(caster)) break;
          if (target.dead || target.untargetable || !sameStory(target, g) || hit.has(target.id)
            || pointSegDist(target.pos.x, target.pos.y, g.x, g.y, end.x, end.y) > grave.halfWidth + target.radius
            || !ctx.clear(a, target.pos, g.tier)) continue;
          hit.add(target.id); ctx.hit(caster, grave.skill, target);
        }
      }
    }

    // --- Stompable / Interceptable Pods & Souls (Ember-Toss, Sporesac, Soul Relay, Undying Pact, Severed Shadow) ---
    if (def.pod) {
      const podSpec = def.pod;
      if (podSpec.trigger === 'periodic' && engaged && group.length >= 2) {
        state.auxLeft = (state.auxLeft ?? podSpec.initialDelay ?? 2.5) - elapsed;
        if (state.auxLeft <= 0) {
          state.auxLeft = podSpec.cooldown ?? 7.5;
          const thrower = group[state.pairCursor++ % group.length];
          const catcher = group.find(b => b !== thrower && kin(thrower, b)) ?? group[0];
          if (catcher !== thrower) {
            (state.pods ??= []).push({
              mode: podSpec.mode, x: catcher.pos.x, y: catcher.pos.y, tier: catcher.tier,
              left: podSpec.fuse, total: podSpec.fuse, radius: podSpec.radius, targetSlot: slot(catcher),
            });
          }
        }
      } else if (podSpec.trigger === 'halfLife') {
        const fired = (state.halfLifeFired ??= []);
        for (const a of group) {
          const s = slot(a);
          if (a.life / a.maxLife() <= 0.5 && !fired.includes(s)) {
            fired.push(s);
            const ang = a.facing + Math.PI;
            const raw = { x: a.pos.x + Math.cos(ang) * 115, y: a.pos.y + Math.sin(ang) * 115 };
            const pt = ctx.walkable ? ctx.walkable(raw.x, raw.y, 12, a.tier) : raw;
            (state.pods ??= []).push({
              mode: podSpec.mode, x: pt.x, y: pt.y, tier: a.tier,
              left: podSpec.fuse, total: podSpec.fuse, radius: podSpec.radius, targetSlot: s,
            });
          }
        }
      }
      if (state.pods?.length) {
        const allFoes = foesOf(group[0]);
        const stompR = podSpec.stompRadius ?? 26;
        const keptPods: PodInstance[] = [];
        for (const pod of state.pods) {
          pod.left -= Math.max(0, dt);
          // Opposing hero/ally foot-overlap snuffs/intercepts the pod!
          const stomped = allFoes.some(v => !v.isMinion() && v.tier === pod.tier && gap(v.pos, pod) <= stompR + v.radius);
          if (stomped) {
            ctx.flash?.({ x: pod.x, y: pod.y }, stompR, '#9ee6b8', pod.tier, { moment: 'sporesChips' });
            continue;
          }
          const tgtMember = pod.targetSlot !== undefined ? group.find(b => slot(b) === pod.targetSlot && b.tier === pod.tier) : undefined;
          if ((pod.mode === 'soulTravel' || pod.mode === 'shadowReturn') && tgtMember && dt > 0) {
            const spd = podSpec.speed ?? 125;
            const d = gap(pod, tgtMember.pos);
            if (d <= tgtMember.radius + 14) pod.left = 0;
            else {
              pod.x += ((tgtMember.pos.x - pod.x) / d) * spd * dt;
              pod.y += ((tgtMember.pos.y - pod.y) / d) * spd * dt;
            }
          }
          if (pod.left <= 0) {
            if (pod.mode === 'allyCatch') {
              if (group.some(b => b.tier === pod.tier && gap(b.pos, pod) <= pod.radius + b.radius)) {
                state.packBuffLeft = podSpec.buffSec ?? 5.5;
                ctx.flash?.({ x: pod.x, y: pod.y }, pod.radius, def.color, pod.tier, { moment: 'kindle' });
              }
            } else if (pod.mode === 'hazardPop' && podSpec.skill) {
              ctx.flash?.({ x: pod.x, y: pod.y }, pod.radius, def.color, pod.tier, { skill: podSpec.skill });
              const caster = group.find(b => b.tier === pod.tier) ?? group[0];
              for (const v of foesOf(caster)) {
                if (v.tier === pod.tier && gap(v.pos, pod) <= pod.radius + v.radius && ctx.clear(pod, v.pos, pod.tier)) {
                  ctx.hit(caster, podSpec.skill, v);
                }
              }
            } else if (pod.mode === 'soulTravel' && tgtMember) {
              const restored = paidRecovery(tgtMember, tgtMember.healBy(tgtMember.maxLife() * (podSpec.healFrac ?? 0.25)), 'soulPod');
              if (podSpec.pliesGrant) {
                tgtMember.pliesMax = Math.max(tgtMember.pliesMax, podSpec.pliesGrant);
                tgtMember.plies = Math.min(tgtMember.pliesMax, tgtMember.plies + podSpec.pliesGrant);
              }
              if (restored > 0) ctx.flash?.(tgtMember.pos, tgtMember.radius + 16, def.color, pod.tier, { moment: 'healed' });
            } else if (pod.mode === 'reviveHusk' && pod.defId && ctx.spawnMonster) {
              const risen = ctx.spawnMonster(pod.defId, pod.level ?? group[0].level, 'enemy', { x: pod.x, y: pod.y }, pod.tier, group[0]);
              if (risen) {
                risen.noBounty = true;
                risen.life = Math.max(1, risen.maxLife() * 0.35);
                ctx.flash?.({ x: pod.x, y: pod.y }, pod.radius, def.color, pod.tier, { moment: 'corpsesRaised' });
              }
            } else if (pod.mode === 'shadowReturn' && tgtMember && !tgtMember.shellGuard) {
              const max = Math.max(15, Math.round(tgtMember.maxLife() * 0.45));
              tgtMember.shellGuard = {
                side: 'all', arcDeg: 360, max, pool: max, regenDelay: 99, regenRate: 0,
                lastHitAt: -999, broken: false, color: def.color, fromAura: '__magicPack',
              };
              ctx.flash?.(tgtMember.pos, tgtMember.radius + 16, def.color, pod.tier, { moment: 'wardBirth' });
            }
            continue;
          }
          visuals.push({
            kind: 'pod', pack: packId, color: def.color,
            ax: pod.x, ay: pod.y, bx: tgtMember?.pos.x ?? pod.x, by: tgtMember?.pos.y ?? pod.y,
            width: 2, warning: true, progress: clamp(1 - pod.left / pod.total, 0, 1),
            tier: pod.tier, radius: pod.radius, sub: pod.mode,
          });
          keptPods.push(pod);
        }
        state.pods = keptPods;
      }
    }

    // --- Field Objects: Claimed Ground Sigil / Volatile Billiards / Triad Prism ---
    if (def.fieldObj && engaged) {
      const fo = def.fieldObj;
      const foes = foesOf(group[0]);
      const nearest = [...foes].sort((x, y) => gap(group[0].pos, x.pos) - gap(group[0].pos, y.pos))[0];
      if (fo.kind === 'sigil') {
        if (!state.sigil) {
          state.auxLeft = (state.auxLeft ?? fo.initialDelay) - elapsed;
          if (state.auxLeft <= 0 && nearest) {
            state.auxLeft = fo.cooldown;
            const raw = { x: (group[0].pos.x + nearest.pos.x) * 0.5, y: (group[0].pos.y + nearest.pos.y) * 0.5 };
            const pt = ctx.walkable ? ctx.walkable(raw.x, raw.y, 18, group[0].tier) : raw;
            state.sigil = { x: pt.x, y: pt.y, tier: group[0].tier, radius: fo.radius, left: fo.duration, total: fo.duration, playerDwell: 0 };
          }
        } else {
          const sig = state.sigil;
          sig.left -= Math.max(0, dt);
          const heroIn = foes.find(v => !v.isMinion() && v.tier === sig.tier && gap(v.pos, sig) <= sig.radius);
          if (heroIn) sig.playerDwell += Math.max(0, dt);
          if (sig.playerDwell >= 1.0) {
            ctx.grantPlayerSigilBuff?.(heroIn!);
            ctx.flash?.({ x: sig.x, y: sig.y }, sig.radius, '#7ef7b8', sig.tier, { moment: 'shrineBlessing' });
            state.sigil = undefined;
          } else if (sig.left <= 0) {
            state.packBuffLeft = 6.0;
            ctx.flash?.({ x: sig.x, y: sig.y }, sig.radius, def.color, sig.tier, { moment: 'altarAnswers' });
            state.sigil = undefined;
          } else {
            visuals.push({
              kind: 'sigil', pack: packId, color: sig.playerDwell > 0 ? '#7ef7b8' : def.color,
              ax: sig.x, ay: sig.y, bx: sig.x, by: sig.y, width: 2.5,
              warning: true, progress: sig.playerDwell > 0 ? sig.playerDwell : 1 - sig.left / sig.total,
              tier: sig.tier, radius: sig.radius, sub: sig.playerDwell > 0 ? 'player' : 'enemy',
            });
          }
        }
      } else if (fo.kind === 'billiards' && ctx.spawnProp && fo.skill) {
        const activeProp = state.billiard ? lookup(state.billiard.propId) : undefined;
        if (!state.billiard || !activeProp || activeProp.dead) {
          state.billiard = undefined;
          state.auxLeft = (state.auxLeft ?? fo.initialDelay) - elapsed;
          if (state.auxLeft <= 0 && nearest) {
            state.auxLeft = fo.cooldown;
            const raw = { x: (group[0].pos.x + nearest.pos.x) * 0.5, y: (group[0].pos.y + nearest.pos.y) * 0.5 };
            const pt = ctx.walkable ? ctx.walkable(raw.x, raw.y, 12, group[0].tier) : raw;
            const bState: BilliardInstance = { propId: 0, left: fo.duration, total: fo.duration, radius: fo.radius, punted: false, vx: 0, vy: 0 };
            const prop = ctx.spawnProp(group[0], {
              name: 'Cinder-Sphere', pos: pt, radius: 12, color: def.color, plies: 3, anchored: false,
              look: 'construct_sun', material: 'ember',
              onStruck: (atk, self) => {
                if (atk.team === group[0].team) return;
                const ang = Math.atan2(self.pos.y - atk.pos.y, self.pos.x - atk.pos.x);
                bState.punted = true;
                bState.vx = Math.cos(ang) * 340;
                bState.vy = Math.sin(ang) * 340;
                bState.left = Math.min(bState.left, 0.9);
              },
            });
            bState.propId = prop.id;
            byId.set(prop.id, prop);
            state.billiard = bState;
          }
        } else {
          const b = state.billiard;
          b.left -= Math.max(0, dt);
          if (b.punted && dt > 0) {
            const nx = activeProp.pos.x + b.vx * dt, ny = activeProp.pos.y + b.vy * dt;
            const cl = ctx.walkable ? ctx.walkable(nx, ny, activeProp.radius, activeProp.tier, activeProp, activeProp.pos) : { x: nx, y: ny };
            activeProp.pos.x = cl.x; activeProp.pos.y = cl.y;
            if (group.some(m => gap(m.pos, activeProp.pos) <= m.radius + activeProp.radius + 14)) b.left = 0;
          }
          if (b.left <= 0) {
            ctx.flash?.(activeProp.pos, b.radius, b.punted ? '#88ff99' : def.color, activeProp.tier, { skill: fo.skill });
            if (b.punted) {
              const ownerDmg = Math.max(1, group[0].sheet.get('damage'));
              for (const m of group) {
                if (gap(m.pos, activeProp.pos) <= b.radius + m.radius) ctx.hit(foes[0] ?? group[0], fo.skill, m, 2.0 * ownerDmg);
              }
            } else {
              for (const v of foes) {
                if (gap(v.pos, activeProp.pos) <= b.radius + v.radius) ctx.hit(group[0], fo.skill, v, 1);
              }
            }
            ctx.killSilent?.(activeProp);
            state.billiard = undefined;
          } else {
            visuals.push({
              kind: 'pod', pack: packId, color: b.punted ? '#88ff99' : def.color,
              ax: activeProp.pos.x, ay: activeProp.pos.y, bx: activeProp.pos.x, by: activeProp.pos.y,
              width: 2, warning: true, progress: 1 - b.left / b.total, tier: activeProp.tier, radius: b.radius, sub: 'billiards',
            });
          }
        }
      } else if (fo.kind === 'prism' && ctx.spawnProp && fo.skill) {
        if (state.prismPropId === undefined) {
          const cx = group.reduce((s, m) => s + m.pos.x, 0) / group.length;
          const cy = group.reduce((s, m) => s + m.pos.y, 0) / group.length;
          const pt = ctx.walkable ? ctx.walkable(cx, cy, 13, group[0].tier) : { x: cx, y: cy };
          const prism = ctx.spawnProp(group[0], {
            name: 'Triad Prism', pos: pt, radius: 13, color: def.color, plies: 3, anchored: true,
            look: 'starfall_prism', material: 'crystal',
          });
          byId.set(prism.id, prism);
          state.prismPropId = prism.id;
          state.prismAngle = 0;
          state.prismTickLeft = 1.4;
        }
        const prism = state.prismPropId > 0 ? lookup(state.prismPropId) : undefined;
        if (prism && !prism.dead && sameStory(group[0], prism)) {
          state.prismAngle = ((state.prismAngle ?? 0) + 0.55 * Math.max(0, dt)) % (Math.PI * 2);
          state.prismTickLeft = (state.prismTickLeft ?? 0.5) - Math.max(0, dt);
          const fire = dt > 0 && state.prismTickLeft <= 0;
          if (fire) state.prismTickLeft = 0.5;
          const hitSet = new Set<number>();
          for (let k = 0; k < 3; k++) {
            const ang = state.prismAngle + (k * Math.PI * 2) / 3;
            const rawEnd = { x: prism.pos.x + Math.cos(ang) * fo.radius, y: prism.pos.y + Math.sin(ang) * fo.radius };
            const end = ctx.clip(prism.pos, rawEnd, prism.tier);
            visuals.push({
              kind: 'grave', pack: packId, color: def.color,
              ax: prism.pos.x, ay: prism.pos.y, bx: end.x, by: end.y, width: 9,
              cx: prism.pos.x, cy: prism.pos.y, radius: fo.radius, warning: false, progress: 1, tier: prism.tier,
            });
            if (fire) {
              for (const v of foes) {
                if (hitSet.has(v.id) || pointSegDist(v.pos.x, v.pos.y, prism.pos.x, prism.pos.y, end.x, end.y) > 9 + v.radius) continue;
                hitSet.add(v.id);
                ctx.hit(group[0], fo.skill, v);
              }
            }
          }
        }
      }
    }

    // --- Sniper's Mark ---
    if (def.sniper && engaged) {
      const sn = def.sniper;
      if (state.sniper) {
        const shooter = group.find(a => slot(a) === state.sniper!.slot);
        const tgt = lookup(state.sniper.targetId);
        if (!shooter || !tgt || tgt.dead || !sameStory(shooter, tgt)
          || gap(shooter.pos, { x: state.sniper.anchorX, y: state.sniper.anchorY }) > sn.breakDistance
          || gap(shooter.pos, tgt.pos) > sn.range || !ctx.clear(shooter.pos, tgt.pos, shooter.tier)) {
          state.sniper = undefined; state.auxLeft = sn.cooldown;
        } else {
          auxHeld.add(shooter);
          state.sniper.left -= elapsed;
          if (state.sniper.left <= 0 && elapsed > 0) {
            ctx.hit(shooter, sn.skill, tgt);
            ctx.flash?.(tgt.pos, 22, def.color, shooter.tier, { skill: sn.skill });
            state.sniper = undefined; state.auxLeft = sn.cooldown;
          } else {
            visuals.push({
              kind: 'beam', pack: packId, color: def.color,
              ax: shooter.pos.x, ay: shooter.pos.y, bx: tgt.pos.x, by: tgt.pos.y,
              width: 2.5, warning: true, progress: 1 - state.sniper.left / sn.warning, tier: shooter.tier,
            });
          }
        }
      } else {
        state.auxLeft = (state.auxLeft ?? sn.initialDelay) - elapsed;
        if (state.auxLeft <= 0) {
          const shooter = group[state.pairCursor++ % group.length];
          const tgt = foesOf(shooter).find(e => gap(shooter.pos, e.pos) <= sn.range && ctx.clear(shooter.pos, e.pos, shooter.tier));
          if (tgt) {
            state.sniper = { slot: slot(shooter), targetId: tgt.id, anchorX: shooter.pos.x, anchorY: shooter.pos.y, left: sn.warning };
          } else state.auxLeft = 1.5;
        }
      }
    }

    // --- Leapfrog Vault ---
    if (def.vault && engaged && group.length >= 2) {
      const vl = def.vault;
      if (state.vault) {
        const leaper = group.find(a => slot(a) === state.vault!.slot);
        if (!leaper || leaper.isStunned() || leaper.statuses.some(s => s.id === 'rooted')) {
          state.vault = undefined; state.auxLeft = vl.cooldown;
        } else {
          auxHeld.add(leaper);
          state.vault.left -= elapsed;
          if (state.vault.left <= 0 && elapsed > 0) {
            const dest = ctx.walkable
              ? ctx.walkable(state.vault.destX, state.vault.destY, leaper.radius, leaper.tier, leaper, leaper.pos)
              : { x: state.vault.destX, y: state.vault.destY };
            leaper.pos.x = dest.x; leaper.pos.y = dest.y;
            ctx.flash?.(dest, vl.radius, def.color, leaper.tier, { skill: vl.skill });
            for (const v of foesOf(leaper)) {
              if (gap(v.pos, dest) <= vl.radius + v.radius) ctx.hit(leaper, vl.skill, v);
            }
            state.vault = undefined; state.auxLeft = vl.cooldown;
          } else {
            visuals.push({
              kind: 'burst', pack: packId, color: def.color,
              ax: state.vault.destX, ay: state.vault.destY, bx: state.vault.destX, by: state.vault.destY,
              sourceX: leaper.pos.x, sourceY: leaper.pos.y, width: 2,
              warning: true, progress: 1 - state.vault.left / vl.warning, tier: leaper.tier, radius: vl.radius,
            });
          }
        }
      } else {
        state.auxLeft = (state.auxLeft ?? vl.initialDelay) - elapsed;
        if (state.auxLeft <= 0) {
          const foe = foesOf(group[0])[0];
          if (foe) {
            const byDist = [...group].sort((a, b) => gap(a.pos, foe.pos) - gap(b.pos, foe.pos));
            const front = byDist[0], rear = byDist[byDist.length - 1];
            if (front !== rear && gap(rear.pos, front.pos) <= vl.range) {
              const ang = Math.atan2(foe.pos.y - rear.pos.y, foe.pos.x - rear.pos.x);
              const raw = { x: front.pos.x + Math.cos(ang) * 48, y: front.pos.y + Math.sin(ang) * 48 };
              const dest = ctx.walkable ? ctx.walkable(raw.x, raw.y, rear.radius, rear.tier, rear, rear.pos) : raw;
              state.vault = { slot: slot(rear), originX: rear.pos.x, originY: rear.pos.y, destX: dest.x, destY: dest.y, left: vl.warning };
            } else state.auxLeft = 2.0;
          }
        }
      }
    }

    // --- Resonant Bell ---
    if (def.retort && engaged) {
      const rt = def.retort;
      if (state.retort) {
        const holder = group.find(a => slot(a) === state.retort!.slot);
        if (!holder) {
          state.retort = undefined; state.auxLeft = rt.cooldown;
        } else {
          if (!holder.hitObservers?.has('magicPack:retort')) {
            (holder.hitObservers ??= new Map()).set('magicPack:retort', (atk: Actor, _pkt: import('./damage').DamagePacket, res: import('./damage').HitResult) => {
              if (!res.evaded && atk.team !== holder.team && state.retort && !state.retort.struck) {
                state.retort.struck = true;
                ctx.flash?.(holder.pos, rt.radius, def.color, holder.tier, { skill: rt.skill });
                for (const v of foesOf(holder)) {
                  if (gap(v.pos, holder.pos) <= rt.radius + v.radius) ctx.hit(holder, rt.skill, v);
                }
              }
            });
          }
          state.retort.left -= elapsed;
          if (state.retort.left <= 0 || state.retort.struck) {
            holder.hitObservers?.delete('magicPack:retort');
            if (!state.retort.struck) {
              holder.applyStatus('stun', 0, 1.2, 'resonant_fizzle');
              ctx.flash?.(holder.pos, holder.radius + 14, def.color, holder.tier, { moment: 'puzzleFalter' });
            }
            state.retort = undefined; state.auxLeft = rt.cooldown;
          } else {
            visuals.push({
              kind: 'halo', pack: packId, color: def.color,
              ax: holder.pos.x, ay: holder.pos.y, bx: holder.pos.x, by: holder.pos.y,
              width: 3, warning: true, progress: 1 - state.retort.left / rt.window,
              tier: holder.tier, radius: holder.radius + 12, sub: 'bell',
            });
          }
        }
      } else {
        state.auxLeft = (state.auxLeft ?? rt.initialDelay) - elapsed;
        if (state.auxLeft <= 0) {
          const holder = group[state.pairCursor++ % group.length];
          state.retort = { slot: slot(holder), left: rt.window, struck: false };
        }
      }
    }

    // --- Polarity Pair ---
    if (def.polarity && engaged) {
      const pol = def.polarity;
      state.polarityTickLeft = (state.polarityTickLeft ?? pol.tick) - elapsed;
      const fire = elapsed > 0 && state.polarityTickLeft <= 0;
      if (fire) state.polarityTickLeft = pol.tick;
      for (const a of group) {
        const posPole = slot(a) % 2 === 0;
        visuals.push({
          kind: 'halo', pack: packId, color: posPole ? '#ffb347' : '#5ca8ff',
          ax: a.pos.x, ay: a.pos.y, bx: a.pos.x, by: a.pos.y,
          width: 2.5, warning: false, progress: 1, tier: a.tier, radius: a.radius + 7,
          sub: posPole ? 'plus' : 'minus',
        });
      }
      const hitSet = new Set<number>();
      for (let i = 0; i < group.length; i++) {
        for (let j = i + 1; j < group.length; j++) {
          const a = group[i], b = group[j];
          if ((slot(a) % 2) === (slot(b) % 2) || !kin(a, b) || gap(a.pos, b.pos) > pol.radius || !ctx.clear(a.pos, b.pos, a.tier)) continue;
          visuals.push({
            kind: 'beam', pack: packId, color: def.color,
            ax: a.pos.x, ay: a.pos.y, bx: b.pos.x, by: b.pos.y, width: 8, warning: false, progress: 0.5, tier: a.tier,
          });
          if (fire) {
            for (const v of foesOf(a)) {
              if (hitSet.has(v.id) || pointSegDist(v.pos.x, v.pos.y, a.pos.x, a.pos.y, b.pos.x, b.pos.y) > 12 + v.radius) continue;
              hitSet.add(v.id);
              ctx.hit(a, pol.skill, v);
            }
          }
        }
      }
    }

    // --- Ricochet Volley & Mirror Phalanx ---
    if (def.volley && engaged && ctx.fireProjectile) {
      const vol = def.volley;
      if (state.volley) {
        const shooters = vol.allSynchronized ? group : group.filter(a => slot(a) === state.volley!.slot);
        if (!shooters.length) {
          state.volley = undefined; state.auxLeft = vol.cooldown;
        } else {
          for (const s of shooters) {
            auxHeld.add(s);
            s.facing = Math.atan2(state.volley.aimY - s.pos.y, state.volley.aimX - s.pos.x);
            visuals.push({
              kind: 'beam', pack: packId, color: def.color,
              ax: s.pos.x, ay: s.pos.y,
              bx: s.pos.x + Math.cos(s.facing) * 180, by: s.pos.y + Math.sin(s.facing) * 180,
              width: 3, warning: true, progress: 1 - state.volley.left / vol.warning, tier: s.tier,
            });
          }
          state.volley.left -= elapsed;
          if (state.volley.left <= 0 && elapsed > 0) {
            for (const s of shooters) {
              const base = Math.atan2(state.volley.aimY - s.pos.y, state.volley.aimX - s.pos.x);
              for (let k = 0; k < vol.count; k++) {
                ctx.fireProjectile(s, vol.skill, base + (k - (vol.count - 1) / 2) * vol.spread);
              }
            }
            state.volley = undefined; state.auxLeft = vol.cooldown;
          }
        }
      } else {
        state.auxLeft = (state.auxLeft ?? vol.initialDelay) - elapsed;
        if (state.auxLeft <= 0) {
          const shooter = group[state.pairCursor++ % group.length];
          const tgt = foesOf(shooter).find(e => gap(shooter.pos, e.pos) <= vol.range && ctx.clear(shooter.pos, e.pos, shooter.tier));
          if (tgt) state.volley = { slot: slot(shooter), aimX: tgt.pos.x, aimY: tgt.pos.y, left: vol.warning };
          else state.auxLeft = 1.5;
        }
      }
    }

    // --- Shadow Swap ---
    if (def.swap && engaged && group.length >= 2) {
      const sw = def.swap;
      if (state.swap) {
        const a = group.find(x => slot(x) === state.swap!.fromSlot);
        const b = group.find(x => slot(x) === state.swap!.toSlot);
        if (!a || !b || a.isStunned() || b.isStunned() || !kin(a, b) || gap(a.pos, b.pos) > sw.range) {
          state.swap = undefined; state.auxLeft = sw.cooldown;
        } else {
          auxHeld.add(a);
          state.swap.left -= elapsed;
          if (state.swap.left <= 0 && elapsed > 0) {
            const ax = a.pos.x, ay = a.pos.y;
            a.pos.x = b.pos.x; a.pos.y = b.pos.y;
            b.pos.x = ax; b.pos.y = ay;
            ctx.flash?.(a.pos, a.radius + 12, def.color, a.tier, { moment: 'decoySwap' });
            ctx.flash?.(b.pos, b.radius + 12, def.color, b.tier, { moment: 'decoySwap' });
            state.swap = undefined; state.auxLeft = sw.cooldown;
          } else {
            visuals.push({
              kind: 'mend', pack: packId, color: def.color,
              ax: a.pos.x, ay: a.pos.y, bx: b.pos.x, by: b.pos.y,
              width: 2.5, warning: true, progress: 1 - state.swap.left / sw.warning, tier: a.tier,
              sub: 'swap',
            });
          }
        }
      } else {
        state.auxLeft = (state.auxLeft ?? 2.0) - elapsed;
        if (state.auxLeft <= 0) {
          const sorted = [...group].sort((x, y) => (x.life / x.maxLife()) - (y.life / y.maxLife()));
          const low = sorted[0], high = sorted[sorted.length - 1];
          if (low !== high && low.life / low.maxLife() <= sw.belowLife && high.life / high.maxLife() > 0.6
            && kin(low, high) && gap(low.pos, high.pos) <= sw.range) {
            state.swap = { fromSlot: slot(high), toSlot: slot(low), left: sw.warning };
          } else state.auxLeft = 1.5;
        }
      }
    }

    // --- Pyre Web ---
    if (def.web && engaged && group.length >= 2) {
      const wb = def.web;
      if (state.web) {
        const nodes = state.web.slots.map(s => group.find(a => slot(a) === s));
        const intact = nodes.every((n, idx) => !!n && gap(n.pos, state.web!.anchors[idx]) <= 36)
          && nodes.every((n, idx) => {
            const nxt = nodes[(idx + 1) % nodes.length]!;
            return kin(n!, nxt) && gap(n!.pos, nxt.pos) <= wb.range && ctx.clear(n!.pos, nxt.pos, n!.tier);
          });
        if (!intact) {
          state.web = undefined; state.auxLeft = wb.cooldown;
        } else {
          for (const n of nodes) if (state.web.warning) auxHeld.add(n!);
          state.web.left -= elapsed;
          if (state.web.warning && state.web.left <= 0) {
            state.web.warning = false;
            state.web.left = wb.active;
            state.web.total = wb.active;
            state.web.tickLeft = 0.1;
          } else if (!state.web.warning && state.web.left <= 0) {
            state.web = undefined; state.auxLeft = wb.cooldown;
          }
          if (state.web) {
            state.web.tickLeft -= state.web.warning ? 0 : elapsed;
            const fire = !state.web.warning && elapsed > 0 && state.web.tickLeft <= 0;
            if (fire) state.web.tickLeft = wb.tick;
            const hitSet = new Set<number>();
            const edgeCount = nodes.length === 2 ? 1 : nodes.length;
            for (let idx = 0; idx < edgeCount; idx++) {
              const a = nodes[idx]!, b = nodes[(idx + 1) % nodes.length]!;
              visuals.push({
                kind: 'beam', pack: packId, color: def.color,
                ax: a.pos.x, ay: a.pos.y, bx: b.pos.x, by: b.pos.y, width: wb.halfWidth,
                warning: state.web.warning, progress: 1 - state.web.left / state.web.total, tier: a.tier,
              });
              if (fire) {
                for (const v of foesOf(a)) {
                  if (hitSet.has(v.id) || pointSegDist(v.pos.x, v.pos.y, a.pos.x, a.pos.y, b.pos.x, b.pos.y) > wb.halfWidth + v.radius) continue;
                  hitSet.add(v.id);
                  ctx.hit(a, wb.skill, v);
                }
              }
            }
          }
        }
      } else {
        state.auxLeft = (state.auxLeft ?? wb.initialDelay) - elapsed;
        if (state.auxLeft <= 0) {
          const cluster = group.filter(a => kin(group[0], a) && gap(group[0].pos, a.pos) <= wb.range).slice(0, 4);
          if (cluster.length >= 2) {
            state.web = {
              slots: cluster.map(slot), anchors: cluster.map(a => ({ ...a.pos })),
              left: wb.warning, total: wb.warning, warning: true, tickLeft: wb.tick,
            };
          } else state.auxLeft = 2.0;
        }
      }
    }

    // --- Pendulum Gate ---
    if (def.pendulum && engaged) {
      const pd = def.pendulum;
      const hub = group[0];
      state.pendulumAngle = ((state.pendulumAngle ?? 0) + pd.turnSpeed * elapsed) % (Math.PI * 2);
      state.pendulumTickLeft = (state.pendulumTickLeft ?? pd.tick) - elapsed;
      const fire = elapsed > 0 && state.pendulumTickLeft <= 0;
      if (fire) state.pendulumTickLeft = pd.tick;
      const rawEnd = { x: hub.pos.x + Math.cos(state.pendulumAngle) * pd.radius, y: hub.pos.y + Math.sin(state.pendulumAngle) * pd.radius };
      const end = ctx.clip(hub.pos, rawEnd, hub.tier);
      visuals.push({
        kind: 'grave', pack: packId, color: def.color,
        ax: hub.pos.x, ay: hub.pos.y, bx: end.x, by: end.y, width: pd.halfWidth,
        cx: hub.pos.x, cy: hub.pos.y, radius: pd.radius, warning: false, progress: 1, tier: hub.tier,
      });
      if (fire) {
        for (const v of foesOf(hub)) {
          if (pointSegDist(v.pos.x, v.pos.y, hub.pos.x, hub.pos.y, end.x, end.y) <= pd.halfWidth + v.radius) {
            ctx.hit(hub, pd.skill, v);
          }
        }
      }
    }

    for (const a of group) {
      if (auxHeld.has(a)) {
        if (!a.sheet.getSourceMods('magicPack:auxHold')) a.sheet.setSource('magicPack:auxHold', [mod('moveSpeed', 'more', -1)]);
      } else if (a.sheet.getSourceMods('magicPack:auxHold')) {
        a.sheet.removeSource('magicPack:auxHold');
      }
    }
  }
  const livePacks = new Set(actors.filter(active).map(a => a.magicPack!.id));
  return visuals.filter(v => livePacks.has(v.pack));
}

/** Stable imminent-threat query for AI / Companion / Veteran / Sim-Agent dodge
 *  minds (`World.imminentThreatTo`). Uses persistent charge/pod/vault/billiard
 *  state objects so `actor.aiDodgeRef` rolls its reaction once per telegraph. */
export function magicPackThreatTo(
  actors: readonly Actor[],
  actor: Actor,
  pad: number,
  horizon: number,
  hostileTo: (caster: Actor, target: Actor) => boolean,
  actorById?: (id: number) => Actor | undefined,
): { ref: object; pos: Vec2; radius: number; eta: number; casterPos?: Vec2 } | null {
  let best: { ref: object; pos: Vec2; radius: number; eta: number; casterPos?: Vec2 } | null = null;
  const seenPacks = new Set<number>();
  const byId = new Map<number, Actor>();
  for (const x of actors) byId.set(x.id, x);
  const lookup = (id: number): Actor | undefined => byId.get(id) ?? actorById?.(id);

  for (const e of actors) {
    if (e === actor || !active(e) || !e.magicPack?.runtime || seenPacks.has(e.magicPack.id)) continue;
    seenPacks.add(e.magicPack.id);
    if (!sameStory(e, actor) || !hostileTo(e, actor)) continue;
    const def = MAGIC_PACKS[e.magicPack.mechanic];
    const st = e.magicPack.runtime;
    if (!def || !st) continue;

    if (def.burst && st.events?.burst) {
      for (const ch of st.events.burst.charges) {
        if (ch.fired || ch.left <= 0 || ch.left > horizon) continue;
        const pt = ch.center ?? ch.anchors[0];
        if (!pt) continue;
        const d = gap(actor.pos, pt);
        const inner = ch.innerOverride ?? def.burst.innerRadius;
        if (inner !== undefined && d < Math.max(0, inner - pad)) continue;
        const r = (ch.radiusOverride ?? def.burst.radius) + pad;
        if (d <= r && (!best || ch.left < best.eta)) {
          best = { ref: ch, pos: { x: pt.x, y: pt.y }, radius: r, eta: ch.left, casterPos: { x: e.pos.x, y: e.pos.y } };
        }
      }
    }
    if (st.pods) {
      for (const p of st.pods) {
        if (p.mode !== 'hazardPop' || p.left <= 0 || p.left > horizon || p.tier !== actor.tier) continue;
        const r = p.radius + pad;
        if (gap(actor.pos, p) <= r && (!best || p.left < best.eta)) {
          best = { ref: p, pos: { x: p.x, y: p.y }, radius: r, eta: p.left, casterPos: { x: e.pos.x, y: e.pos.y } };
        }
      }
    }
    if (def.vault && st.vault && st.vault.left > 0 && st.vault.left <= horizon) {
      const r = def.vault.radius + pad;
      const dst = { x: st.vault.destX, y: st.vault.destY };
      if (gap(actor.pos, dst) <= r && (!best || st.vault.left < best.eta)) {
        best = { ref: st.vault, pos: dst, radius: r, eta: st.vault.left, casterPos: { x: st.vault.originX, y: st.vault.originY } };
      }
    }
    if (st.billiard && !st.billiard.punted && st.billiard.left > 0 && st.billiard.left <= horizon) {
      const prop = lookup(st.billiard.propId);
      if (prop && !prop.dead) {
        const r = st.billiard.radius + pad;
        if (gap(actor.pos, prop.pos) <= r && (!best || st.billiard.left < best.eta)) {
          best = { ref: st.billiard, pos: { x: prop.pos.x, y: prop.pos.y }, radius: r, eta: st.billiard.left, casterPos: { x: e.pos.x, y: e.pos.y } };
        }
      }
    }
  }
  return best;
}
