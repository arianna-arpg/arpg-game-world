import type { MagneticMark } from './magneticField';
import type { World } from './world';

/** Living scrolls, their payloads, and their visible seal state. */
export const COMMON_WRITS = ['fulgur_writ', 'cinder_writ', 'hoarfrost_writ', 'rot_writ', 'arraignment_writ', 'tolling_writ', 'arrester_writ'] as const;

export type WritMode =
  | { kind: 'rod' | 'frost' | 'tally'; radius: number; maxStages: number; hostMult?: number }
  | { kind: 'wax'; radius: number; delay: number; hostMult?: number }
  | { kind: 'rot'; radius: number; hostMult?: number }
  /** Radial toll wave used by specialized Writs. */
  | { kind: 'pulse'; radius: number; hostMult?: number }
  /** An automatic bell toll arcs from the bearer to nearby enemies. */
  | { kind: 'arc'; chainRange: number; targets: number; hostMult?: number }
  /** Repeating sky-strike used by specialized Writs. */
  | { kind: 'meteor'; radius: number; delay: number; hostMult?: number }
  /** Accruing indictment stages that detonate in a scaled verdict burst on max
   *  stages, host death, expiry or revocation (Writ of Arraignment). */
  | { kind: 'ramp'; radius: number; maxStages: number; stageBonus: number; burstScale: number; hostMult?: number };

export interface WritSpec {
  /** Base seconds between tolls while bound (÷ (castSpeed × writTickRate)). */
  interval: number;
  /** Base seconds a Writ remains bound to hosts (× effectDuration). */
  boundDuration: number;
  /** Base seconds an unbound Writ waits on the ground (× effectDuration; default WRIT_CFG.unboundDuration). */
  unboundDuration?: number;
  /** Ground search radius to bind onto an enemy (× aoeRadius × writBindRange; default WRIT_CFG.bindRadius). */
  bindRadius?: number;
  /** Passage search radius when a bound host dies (× aoeRadius × writBindRange; default WRIT_CFG.passRadius). */
  passRadius?: number;
  /** Base active Writ cap for this caster (default WRIT_CFG.maxActive; + writMaxCount). */
  maxActive?: number;
  /** Base Writs bindable to one enemy at once (default WRIT_CFG.maxPerTarget; + writPerTarget). */
  maxPerTarget?: number;
  /** Damage scale per toll through resolveHit (default 1). */
  damageScale?: number;
  /** Toll behavior while bound to a host. */
  mode: WritMode;
}

export function writStageCap(spec?: WritSpec): number {
  return spec && 'maxStages' in spec.mode ? spec.mode.maxStages : 0;
}

export const WRIT_CFG = {
  /** Default active Writ limit per Art and caster before writMaxCount. */
  maxActive: 2,
  /** Default Writs bindable to one enemy before writPerTarget. */
  maxPerTarget: 1,
  /** Default waiting lifetime on the ground while unbound (seconds). */
  unboundDuration: 6,
  /** Default ground search radius to bind onto an enemy (world units). */
  bindRadius: 98,
  /** Default passage search radius when a bound host dies (world units). */
  passRadius: 175,
  /** Floor on toll interval after castSpeed × writTickRate scaling. */
  minInterval: 0.12,
  /** Brief initial arming beat upon binding or passing (prevents 0ms infinite cascades). */
  bindBeat: 0.12,
  /** Distance multiplier at which unbound Writs with writSeekSpeed drift toward prey. */
  seekRangeMult: 2.4,
  /** Default fraction of max bound/unbound duration restored by Revoke Writ. */
  revokeRefresh: 0.35,
  /** Radius of the burst unleashed on passage/revocation when writSurgeDamage > 0. */
  surgeRadius: 72,
} as const;

/** Effective toll interval (seconds) given live castSpeed and writTickRate. */
export function writTollInterval(baseInterval: number, castSpeed: number, writTickRate: number): number {
  const rate = Math.max(0.2, castSpeed) * Math.max(0.2, writTickRate);
  return Math.max(WRIT_CFG.minInterval, baseInterval / rate);
}

/** Emit the same seal geometry for local rendering and remote combat snapshots. */
export function appendWritMarks(marks: MagneticMark[], scrolls: World['unboundWrits']): void {
  for (const scroll of scrolls) {
    if (!scroll.spec || scroll.settled) continue;
    const mode = scroll.spec.mode;
    const host = scroll.host;
    const size = mode.kind === 'frost'
      ? mode.radius * (scroll.areaScale ?? 1) + (host?.radius ?? 0)
      : host?.radius ?? 8;
    marks.push({ kind: 'writSeal', seal: mode.kind, points: [host?.pos ?? scroll.pos],
      color: scroll.color, tier: scroll.tier, size, stages: scroll.stages, cap: writStageCap(scroll.spec),
      remaining: Math.max(0, Math.min(1, scroll.remain / scroll.maxBound)) });
    if (scroll.tallies) for (const [bearer, count] of scroll.tallies) {
      if (!count || bearer.dead || bearer.tier !== scroll.tier) continue;
      marks.push({ kind: 'writTally', points: [bearer.pos], color: scroll.color, tier: scroll.tier, size: bearer.radius, stages: count });
    }
  }
}
