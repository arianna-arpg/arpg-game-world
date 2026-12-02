// ---------------------------------------------------------------------------
// THE LIVING WRIT FABRIC — autonomous liturgical spell-scrolls that bind to
// living hosts, toll at cast-speed cadence, pass sentence onto fresh prey when
// their bearer falls, and snap home on Revoke Writ.
//
// Pure-leaf module (the throng.ts / fog.ts pattern): holds WritSpec, WRIT_CFG,
// and pure cap/cadence helpers. World.ts owns the live runtime (spawnWrit,
// updateWrits, revokeWrits) so every toll routes directly through
// World.resolveHit and inherits all 100+ hit-rider inscriptions, crits,
// conversions, penetrations, ailments, procs, and leech.
// ---------------------------------------------------------------------------

export type WritMode =
  /** Radial toll wave centered on the writ-bound host (Writ of Hoarfrost, Writ of Putrefaction). */
  | { kind: 'pulse'; radius: number; hostMult?: number }
  /** Arcing bolt from the writ-bound host to nearby enemies (Writ of Fulgur). */
  | { kind: 'arc'; chainRange: number; targets: number; hostMult?: number }
  /** Delayed sky-strike crashing onto the writ-bound host's position (Writ of Cinders). */
  | { kind: 'meteor'; radius: number; delay: number; hostMult?: number }
  /** Accruing indictment stages that detonate in a scaled verdict burst on max
   *  stages, host death, expiry, eviction, or revocation (Writ of Arraignment). */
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

export const WRIT_CFG = {
  /** Default global active Writ limit per caster before writMaxCount. */
  maxActive: 3,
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
