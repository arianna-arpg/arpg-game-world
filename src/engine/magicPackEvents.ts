import { paidRecovery } from './mendCue';
import { STANCE_MOVE_WINDOW, type Actor } from './actor';
import type { MagicPackContext, MagicPackVisual } from './magicPackMechanics';
import { angleDiff, type Vec2 } from '../core/math';
import { sameStory } from './tiers';
import { mod } from './stats';

export interface MagicPackCycle { cooldown: number; initialDelay: number; warning: number; flash: number; breakDistance: number; }
/** A volley may propagate once per member, with a full warning on every hop. */
export interface MagicPackBurst extends MagicPackCycle {
  skill: string; radius: number; innerRadius?: number; chainRange?: number;
  /** One original member per cycle instead of a simultaneous volley. */
  single?: boolean;
  /** Mark the nearest visible enemy's current ground position; never track it. */
  targetRange?: number;
  /** Only strike moving foes; standing briefly still avoids the seismic wave. */
  movingOnly?: boolean;
  /** Only strike foes facing toward the caster; turning away avoids the glare. */
  facingCasterOnly?: boolean;
  /** Foes standing within this distance of the cohort's live bearer are spared. */
  safeBearerRadius?: number;
  /** Scale payload damage by cohort members holding line-of-sight to the mark. */
  scaleByVisibleKin?: number;
  /** Replay the burst once at its fixed ground footprint after this delay. */
  echoAfter?: number;
  /** Gently pull foes inside the ring inward by this fraction before striking. */
  pullInward?: number;
  /** Alternate outer/inner rings between even and odd cohort slots. */
  paritySplit?: { altSkill: string; innerRadius: number; stagger: number };
  /** Anchor the mark at the midpoint between two visible cohort members. */
  midpointPair?: boolean;
}
export interface MagicPackMend extends MagicPackCycle {
  range: number; fraction: number; below: number;
  /** Nonlethal fraction of donor maximum life paid on completion. Raw healing
   * is capped by the payment before ordinary healing-received modifiers. */
  lifeCost?: number;
}
export interface MagicPackRitual extends MagicPackCycle { skill: string; range: number; minArea: number; }
export interface MagicPackEventSpec { burst?: MagicPackBurst; mend?: MagicPackMend; ritual?: MagicPackRitual; }
interface Anchor extends Vec2 { slot: number; tier: number; }
interface Charge {
  anchors: Anchor[];
  left: number;
  totalWarn?: number;
  fired: boolean;
  center?: Vec2;
  /** Detached ground echo (no caster plant required). */
  echo?: boolean;
  skillOverride?: string;
  radiusOverride?: number;
  innerOverride?: number;
}
export interface MagicPackEventState { left: number; cursor: number; charges: Charge[]; visited: number[]; }
export type MagicPackEvents = Partial<Record<keyof MagicPackEventSpec, MagicPackEventState>>;
const alive = (a: Actor): boolean => !a.dead && !a.owner && a.team === 'enemy' && a.rarity === 'magic' && !!a.magicPack;
const gap = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.y - b.y);
const anchor = (a: Actor): Anchor => ({ ...a.pos, slot: a.magicPack!.slot!, tier: a.tier });
const cross = (a: Vec2, b: Vec2, c: Vec2): number => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
export function insideMagicPackTriangle(p: Vec2, points: readonly Vec2[]): boolean {
  const [a, b, c] = points, x = cross(a, b, p), y = cross(b, c, p), z = cross(c, a, p);
  return (x >= 0 && y >= 0 && z >= 0) || (x <= 0 && y <= 0 && z <= 0);
}

/** All event charges share the same lifecycle: select, warn, resolve once,
 * show the result, recover. Death/claim/story/LOS/displacement cancel charges.
 * New warnings never consume the frame that created them, including chains. */
export function stepMagicPackEvents(group: Actor[], spec: MagicPackEventSpec, states: MagicPackEvents,
  dt: number, engaged: boolean, color: string, ctx: MagicPackContext, visuals: MagicPackVisual[]): void {
  const held = new Set<Actor>();
  const find = (p: Anchor): Actor | undefined => group.find(a => alive(a) && a.magicPack!.slot === p.slot && a.tier === p.tier);
  const kin = (a: Actor, b: Actor): boolean => alive(a) && alive(b) && sameStory(a, b) && a.faction === b.faction
    && a.magicPack!.mechanic === b.magicPack!.mechanic;
  const charge = (members: Actor[], rule: MagicPackCycle): Charge => ({ anchors: members.map(anchor), left: rule.warning, totalWarn: rule.warning, fired: false });
  const candidates = (): Actor[] => group.filter(alive);
  for (const kind of ['burst', 'mend', 'ritual'] as const) {
    const rule = spec[kind]; if (!rule) continue;
    const state = states[kind] ??= { left: rule.initialDelay, cursor: 0, charges: [], visited: [] };
    if (!engaged) { state.charges = []; state.visited = []; state.left = rule.initialDelay; continue; }
    const elapsed = Math.max(0, dt), pending: Charge[] = [];
    if (!state.charges.length) {
      state.left -= elapsed;
      if (state.left <= 0) {
        const members = candidates();
        if (kind === 'burst') {
          const burst = spec.burst!;
          if (burst.midpointPair) {
            const pairs = members.flatMap((a, i) => members.slice(i + 1).filter(b => kin(a, b)
              && gap(a.pos, b.pos) <= 380 && ctx.clear(a.pos, b.pos, a.tier)).map(b => [a, b] as const));
            const pair = pairs[state.cursor++ % Math.max(1, pairs.length)];
            if (pair) {
              const c = charge([pair[0], pair[1]], rule);
              c.center = { x: (pair[0].pos.x + pair[1].pos.x) * 0.5, y: (pair[0].pos.y + pair[1].pos.y) * 0.5 };
              pending.push(c);
            }
          } else {
            const starters = burst.chainRange || burst.single ? [members[state.cursor++ % members.length]].filter(Boolean) : members;
            for (const a of starters) {
              const c = charge([a], rule);
              if (burst.paritySplit) {
                const odd = (a.magicPack!.slot ?? 0) % 2 === 1;
                if (odd) {
                  c.left = rule.warning + burst.paritySplit.stagger;
                  c.totalWarn = c.left;
                  c.skillOverride = burst.paritySplit.altSkill;
                  c.radiusOverride = burst.paritySplit.innerRadius;
                  c.innerOverride = 0;
                } else {
                  c.innerOverride = burst.paritySplit.innerRadius;
                }
              }
              if (burst.targetRange !== undefined) {
                const target = ctx.enemies(a).filter(e => !e.dead && !e.untargetable && sameStory(a, e)
                  && gap(a.pos, e.pos) <= burst.targetRange! && ctx.clear(a.pos, e.pos, a.tier))
                  .sort((b, c) => gap(a.pos, b.pos) - gap(a.pos, c.pos) || b.id - c.id)[0];
                if (!target) continue;
                c.center = { ...target.pos };
              }
              pending.push(c);
            }
          }
          state.visited = pending.map(c => c.anchors[0].slot);
        } else if (kind === 'mend') {
          const mend = spec.mend!;
          const wounded = members.filter(a => a.life / a.maxLife() < mend.below)
            .sort((a, b) => a.life / a.maxLife() - b.life / b.maxLife());
          for (const target of wounded) {
            const donor = members.find(a => a !== target && kin(a, target) && gap(a.pos, target.pos) <= mend.range
              && (!mend.lifeCost || a.life > a.maxLife() * mend.lifeCost)
              && ctx.clear(a.pos, target.pos, a.tier));
            if (donor) { pending.push(charge([donor, target], rule)); break; }
          }
        } else {
          const ritual = spec.ritual!;
          const trios: Actor[][] = [];
          for (let i = 0; i < members.length; i++) for (let j = i + 1; j < members.length; j++) for (let k = j + 1; k < members.length; k++) {
            const trio = [members[i], members[j], members[k]];
            if (Math.abs(cross(...trio.map(a => a.pos) as [Vec2, Vec2, Vec2])) / 2 < ritual.minArea) continue;
            if (trio.every((a, n) => trio.slice(n + 1).every(b => kin(a, b) && gap(a.pos, b.pos) <= ritual.range
              && ctx.clear(a.pos, b.pos, a.tier)))) trios.push(trio);
          }
          const trio = trios[state.cursor++ % Math.max(1, trios.length)];
          if (trio) pending.push(charge(trio, rule));
        }
        state.left = pending.length ? rule.cooldown : Math.min(rule.initialDelay, rule.cooldown);
      }
    }
    const bearerBody = group.find(a => alive(a) && a.magicPackRole === 'bearer');
    for (const c of state.charges) {
      c.left -= elapsed;
      const bodies = c.anchors.map(find);
      const first = c.echo ? candidates()[0] : bodies[0];
      const valid = !!first && (c.echo || (bodies.every((a, i) => a && kin(first, a)
        && (c.fired || gap(a.pos, c.anchors[i]) <= rule.breakDistance || (kind === 'mend' && i === 1)))
        && bodies.every((a, i) => bodies.slice(i + 1).every(b => a && b && ctx.clear(a.pos, b.pos, a.tier)))));
      const linked = kind !== 'mend' || (!!first && !!bodies[1] && gap(first.pos, bodies[1].pos) <= spec.mend!.range);
      const skipCenterLos = c.echo || !!(kind === 'burst' && spec.burst?.scaleByVisibleKin);
      if (!valid || !linked || (c.center && !skipCenterLos && !ctx.clear(first!.pos, c.center, first!.tier)) || (c.fired && c.left <= 0)) continue;
      if (kind === 'mend') c.anchors[1] = anchor(bodies[1]!);
      if (!c.fired && c.left <= 0 && elapsed > 0) {
        c.fired = true; c.left = rule.flash;
        if (kind === 'mend') {
          const mend = spec.mend!, target = bodies[1]!;
          let amount = target.maxLife() * mend.fraction;
          if (mend.lifeCost) {
            const cost = first!.maxLife() * mend.lifeCost;
            // Recheck after the warning: damaging a donor can interrupt its
            // payment, and a full/sealed recipient cannot drain it for nothing.
            if (first!.life <= cost || target.life >= Math.min(target.lifeCeiling(), target.lifeSealAt ?? Infinity)
              || target.sheet.get('healTaken') <= 0) continue;
            first!.life -= cost;
            first!.onLifeSpent?.(cost);
            amount = Math.min(amount, cost);
          }
          paidRecovery(target, target.healBy(amount), 'packMend');
        } else {
          const bSpec = kind === 'burst' ? spec.burst : undefined;
          const skill = c.skillOverride ?? (kind === 'burst' ? bSpec!.skill : spec.ritual!.skill);
          const hitCenter = c.center ?? c.anchors[0];
          const hitRadius = c.radiusOverride ?? bSpec?.radius ?? 0;
          const hitInner = c.innerOverride ?? bSpec?.innerRadius ?? 0;
          let dmgMult = 1;
          if (bSpec?.scaleByVisibleKin) {
            const visCount = candidates().filter(k => kin(first!, k) && ctx.clear(k.pos, hitCenter, c.anchors[0].tier)).length;
            dmgMult = Math.max(0.25, 0.25 + bSpec.scaleByVisibleKin * visCount);
          }
          for (const victim of ctx.enemies(first!)) {
            if (!alive(first!)) break;
            if (victim.dead || victim.untargetable || !sameStory(victim, c.anchors[0])) continue;
            if (kind === 'burst') {
              const d = gap(victim.pos, hitCenter);
              if (d < hitInner || d > hitRadius + victim.radius) continue;
              if (bSpec!.movingOnly && (victim.stationary || victim.idleFor >= STANCE_MOVE_WINDOW)) continue;
              if (bSpec!.facingCasterOnly) {
                const angToSrc = Math.atan2(hitCenter.y - victim.pos.y, hitCenter.x - victim.pos.x);
                if (Math.abs(angleDiff(victim.facing, angToSrc)) >= 1.35) continue;
              }
              if (bSpec!.safeBearerRadius && bearerBody && sameStory(victim, bearerBody)
                && gap(victim.pos, bearerBody.pos) <= bSpec!.safeBearerRadius) continue;
              if (bSpec!.pullInward && d > 18 && ctx.walkable) {
                const pulled = ctx.walkable(
                  victim.pos.x + (hitCenter.x - victim.pos.x) * bSpec!.pullInward,
                  victim.pos.y + (hitCenter.y - victim.pos.y) * bSpec!.pullInward,
                  victim.radius,
                  victim.tier,
                );
                victim.pos.x = pulled.x; victim.pos.y = pulled.y;
              }
            } else if (!insideMagicPackTriangle(victim.pos, c.anchors)) continue;
            if (ctx.clear(hitCenter, victim.pos, victim.tier)) ctx.hit(first!, skill, victim, dmgMult);
          }
          if (kind === 'burst' && bSpec!.echoAfter && !c.echo && alive(first!)) {
            pending.push({
              anchors: [{ ...hitCenter, slot: c.anchors[0].slot, tier: c.anchors[0].tier }],
              center: { ...hitCenter },
              left: bSpec!.echoAfter,
              totalWarn: bSpec!.echoAfter,
              fired: false,
              echo: true,
              skillOverride: skill,
              radiusOverride: hitRadius,
              innerOverride: hitInner,
            });
          }
          if (kind === 'burst' && bSpec!.chainRange && alive(first!)) {
            for (const a of candidates()) if (!state.visited.includes(a.magicPack!.slot!) && kin(first!, a)
              && gap(c.anchors[0], a.pos) <= bSpec!.chainRange && ctx.clear(c.anchors[0], a.pos, a.tier)) {
              state.visited.push(a.magicPack!.slot!); pending.push(charge([a], rule));
            }
          }
        }
      }
      pending.push(c);
    }
    state.charges = pending;
    // Do not publish a charge whose member died to retaliation this frame.
    state.charges = state.charges.filter(c => c.echo ? candidates().length > 0 : c.anchors.every(p => !!find(p)));
    for (const c of state.charges) {
      const [a, b] = c.anchors;
      const center = c.center ?? a;
      if (!c.fired && !c.echo) for (const p of (kind === 'mend' ? [a] : c.anchors)) { const body = find(p); if (body) held.add(body); }
      const warnTotal = c.totalWarn ?? rule.warning;
      visuals.push({ kind: kind === 'burst' ? 'burst' : kind === 'mend' ? 'mend' : 'ritual', pack: group[0].magicPack!.id,
        color: c.skillOverride === spec.burst?.paritySplit?.altSkill ? '#9ab8ff' : color,
        ax: center.x, ay: center.y, bx: b?.x ?? center.x, by: b?.y ?? center.y, tier: a.tier, width: 2,
        ...(c.center && !c.echo ? { sourceX: a.x, sourceY: a.y } : {}),
        ...(kind !== 'mend' ? { fx: c.skillOverride ?? (kind === 'burst' ? spec.burst!.skill : spec.ritual!.skill) } : {}),
        warning: !c.fired, progress: c.fired ? 1 - c.left / rule.flash : 1 - c.left / warnTotal,
        radius: kind === 'burst' ? (c.radiusOverride ?? spec.burst!.radius) : undefined,
        innerRadius: kind === 'burst' ? (c.innerOverride ?? spec.burst!.innerRadius) : undefined,
        points: kind === 'ritual' ? c.anchors.map(p => ({ x: p.x, y: p.y })) : undefined });
    }
  }
  for (const a of group) {
    if (held.has(a) && alive(a)) {
      if (!a.sheet.getSourceMods('magicPack:eventChannel')) a.sheet.setSource('magicPack:eventChannel', [mod('moveSpeed', 'more', -1)]);
    }
    else if (a.sheet.getSourceMods('magicPack:eventChannel')) a.sheet.removeSource('magicPack:eventChannel');
  }
}

export function magicPackEventErrors(spec: MagicPackEventSpec, skillExists?: (id: string) => boolean): string[] {
  const errors: string[] = [], positive = (n: number): boolean => Number.isFinite(n) && n > 0;
  for (const key of ['burst', 'mend', 'ritual'] as const) {
    const s = spec[key]; if (!s) continue;
    if (![s.cooldown, s.initialDelay, s.warning, s.flash, s.breakDistance].every(positive)) errors.push(`invalid ${key} cycle`);
  }
  for (const s of [spec.burst, spec.ritual]) if (s && (!s.skill || (skillExists && !skillExists(s.skill)))) errors.push('missing event skill');
  if (spec.burst) {
    const s = spec.burst;
    if (s.paritySplit?.altSkill && skillExists && !skillExists(s.paritySplit.altSkill)) errors.push('missing paritySplit altSkill');
    if (!positive(s.radius) || (s.chainRange !== undefined && !positive(s.chainRange))
      || (s.targetRange !== undefined && (!positive(s.targetRange) || s.chainRange !== undefined))
      || (s.innerRadius !== undefined && (!positive(s.innerRadius) || s.innerRadius >= s.radius))) errors.push('invalid burst geometry');
  }
  if (spec.mend && (!positive(spec.mend.range) || !positive(spec.mend.fraction) || spec.mend.fraction > 1
    || !positive(spec.mend.below) || spec.mend.below > 1
    || (spec.mend.lifeCost !== undefined && (!positive(spec.mend.lifeCost) || spec.mend.lifeCost >= 1)))) errors.push('invalid mend');
  if (spec.ritual && (!positive(spec.ritual.range) || !positive(spec.ritual.minArea))) errors.push('invalid ritual');
  return errors;
}
