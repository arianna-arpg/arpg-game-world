import { lerp } from '../core/math';
import type { EncounterCue } from '../engine/warningCues';
import type { Projectile } from '../engine/world';
import { visualMotionId } from '../engine/visualMotion';
import { cloneFeedingCues, type FeedingCueState, type ResourceFlowCue, type OrbPour, type RestoreGainCue } from '../engine/feedingCues';
import type { CastW, CorpseW, DeathBurstW, DropW, FlashW, OrbW, ProjW, RemnantW, TetherW, Vec2W } from './snapshot';

// A bounce, return or change of owner starts a new trajectory. Blending
// across that corner can draw the shot through the surface it struck.
const legs = new WeakMap<Projectile, { owner: number; caroms: number; frameBounces: number; returning: boolean }>();
export function flightMotionId(p: Projectile): number {
  let leg = legs.get(p);
  const owner = p.caster.id, caroms = p.caromCount ?? 0, frameBounces = p.frameBounces ?? 0;
  if (!leg || leg.owner !== owner || leg.caroms !== caroms || leg.frameBounces !== frameBounces || leg.returning !== p.returnPhase) {
    leg = { owner, caroms, frameBounces, returning: p.returnPhase };
    legs.set(p, leg);
  }
  return visualMotionId(leg);
}

/** Angles wrap at ±π. Avoid chasing the long arc at a heading change. */
export function angLerp(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

function optionalLerp(a: number | undefined, b: number | undefined, t: number) {
  return a === undefined || b === undefined ? b : lerp(a, b, t);
}

// A decoded packet is immutable and normally supplies several render frames.
const indices = new WeakMap<object, Map<number, number>>();

/** Birth, retirement and authoritative changes of phase take effect immediately.
 * The previous packet is a source of intermediate poses only for survivors. */
export function sampleSurvivors<T extends { motionId?: number }>(rows: T[], previous: T[] | undefined, alpha: number,
  sample: (from: T, to: T, t: number) => T): T[] {
  if (alpha >= 1 || !rows.length || !previous?.length) return rows;
  let byId = indices.get(previous);
  if (!byId) {
    byId = new Map();
    for (const [index, row] of previous.entries()) {
      if (row.motionId !== undefined) byId.set(row.motionId, index);
    }
    indices.set(previous, byId);
  }
  return rows.map(row => {
    const index = row.motionId === undefined ? undefined : byId.get(row.motionId);
    return index === undefined ? row : sample(previous[index], row, alpha);
  });
}

export function flightPose(a: ProjW, b: ProjW, t: number): ProjW {
  if (a.tier !== b.tier || a.reflectedCue !== b.reflectedCue || a.a > b.a) return b;
  return { ...b, p: [lerp(a.p[0], b.p[0], t), lerp(a.p[1], b.p[1], t)], d: angLerp(a.d, b.d, t),
    r: lerp(a.r, b.r, t), a: lerp(a.a, b.a, t), auraRadius: optionalLerp(a.auraRadius, b.auraRadius, t) };
}
export function tetherPose(a: TetherW, b: TetherW, t: number): TetherW {
  if (a.fromTier !== b.fromTier || a.toTier !== b.toTier) return b;
  return { ...b, ax: lerp(a.ax, b.ax, t), ay: lerp(a.ay, b.ay, t), bx: lerp(a.bx, b.bx, t), by: lerp(a.by, b.by, t),
    age: optionalLerp(a.age, b.age, t), fade: optionalLerp(a.fade, b.fade, t) };
}
export function flashPose(a: FlashW, b: FlashW, t: number): FlashW {
  // A refreshed trace or a new phase owns its new clock.
  return a.maxLife === b.maxLife && b.life < a.life ? { ...b, life: lerp(a.life, b.life, t) } : b;
}
function pointBetween(a: Vec2W, b: Vec2W, t: number): Vec2W {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
}
export function deathBurstPose(a: DeathBurstW, b: DeathBurstW, t: number): DeathBurstW {
  if (a.tier !== b.tier || a.ph !== b.ph || a.stuck !== b.stuck || a.t > b.t) return b;
  return { ...b, p: pointBetween(a.p, b.p, t), t: lerp(a.t, b.t, t),
    trail: b.trail.map((point, i) => pointBetween(a.trail[i] ?? a.trail.at(-1) ?? a.p, point, t)) };
}

type Tracked<T> = T & { motionId?: number };
export interface FeedingW extends FeedingCueState {
  mend?: Tracked<import('../engine/mendCue').MendCue>;
  gains: Tracked<RestoreGainCue>[];
  pours?: Tracked<OrbPour>[];
  flows?: Tracked<ResourceFlowCue>[];
}
export function feedingWire(state: FeedingCueState): FeedingW {
  const copy: FeedingW = cloneFeedingCues(state);
  if (copy.mend && state.mend) copy.mend.motionId = visualMotionId(state.mend);
  copy.gains.forEach((gain, i) => { gain.motionId = visualMotionId(state.gains[i]); });
  const pours=state.pours;
  if(pours)copy.pours?.forEach((row,i)=>{row.motionId=visualMotionId(pours[i]);});
  const flows = state.flows;
  if (flows) copy.flows?.forEach((flow, i) => { flow.motionId = visualMotionId(flows[i]); });
  return copy;
}
function gainPose<T extends {left:number}>(a: T, b: T, t: number) {
  return b.left < a.left ? { ...b, left: lerp(a.left, b.left, t) } : b;
}
function flowPose(a: Tracked<ResourceFlowCue>, b: Tracked<ResourceFlowCue>, t: number) {
  if (a.fromTier !== b.fromTier || a.toTier !== b.toTier || a.age > b.age) return b;
  // Endpoints and strength belong to the latest measured gain. Its travelling
  // beads retain their clock when a second gain refreshes the same stream.
  return { ...b, age: lerp(a.age, b.age, t), left: b.left < a.left ? lerp(a.left, b.left, t) : b.left };
}
export function feedingPose(previous: FeedingW | undefined, current: FeedingW | undefined, t: number): FeedingCueState {
  if (!current) return { gains: [] };
  return cloneFeedingCues({ ...current,
    mend: current.mend && previous?.mend && current.mend.motionId !== undefined && current.mend.motionId === previous.mend.motionId
      ? gainPose(previous.mend, current.mend, t) : current.mend,
    gains: sampleSurvivors(current.gains, previous?.gains, t, gainPose),
    pours: current.pours && sampleSurvivors(current.pours, previous?.pours, t, gainPose),
    flows: current.flows && sampleSurvivors(current.flows, previous?.flows, t, flowPose) });
}
export function dropPose(a: DropW, b: DropW, t: number): DropW {
  return a.tier === b.tier && a.kind === b.kind ? { ...b, bob: lerp(a.bob, b.bob, t) } : b;
}
export function orbPose(a: OrbW, b: OrbW, t: number): OrbW {
  if (a.tier !== b.tier || a.kind !== b.kind || !!a.flowTo !== !!b.flowTo ||
    a.flowTier !== b.flowTier || a.flowFromTier !== b.flowFromTier) return b;
  return { ...b, p: pointBetween(a.p, b.p, t), bob: lerp(a.bob, b.bob, t), life: lerp(a.life, b.life, t),
    flowTo: a.flowTo && b.flowTo ? pointBetween(a.flowTo, b.flowTo, t) : b.flowTo };
}
export function remnantPose(a: RemnantW, b: RemnantW, t: number): RemnantW {
  return a.tier === b.tier ? { ...b, bob: lerp(a.bob, b.bob, t), life: lerp(a.life, b.life, t) } : b;
}
export function corpsePose(a: CorpseW, b: CorpseW, t: number): CorpseW {
  // Gather the Dead relocates fuel immediately. Only decay advances between samples.
  return a.tier === b.tier ? { ...b, remaining: lerp(a.remaining, b.remaining, t) } : b;
}
export function encounterPose(from: EncounterCue | undefined, to: EncounterCue | undefined, t: number): EncounterCue | undefined {
  if (!from || !to || t >= 1 || from.group !== to.group || from.leader !== to.leader ||
    from.plan !== to.plan || from.phase !== to.phase || from.progress > to.progress) return to;
  return { ...to, progress: lerp(from.progress, to.progress, t), facing: angLerp(from.facing, to.facing, t) };
}

export function castPose(a: CastW | undefined, b: CastW | undefined, t: number): CastW | undefined {
  if (!a || !b || t >= 1 || b.motionId === undefined || a.motionId !== b.motionId || a.mode !== b.mode ||
    a.stage !== b.stage || a.focusBroken !== b.focusBroken || a.elapsed > b.elapsed) return b;
  const row = { ...b, elapsed: lerp(a.elapsed, b.elapsed, t), channelTime: optionalLerp(a.channelTime, b.channelTime, t),
    castingCompletion: optionalLerp(a.castingCompletion, b.castingCompletion, t) };
  // A channel pulse can restart and a timed stage can release between packets.
  if (a.pulseTimer !== undefined && b.pulseTimer !== undefined && b.pulseTimer <= a.pulseTimer) {
    row.pulseTimer = lerp(a.pulseTimer, b.pulseTimer, t);
  }
  if (a.sinceStage !== undefined && b.sinceStage !== undefined && b.sinceStage >= a.sinceStage) {
    row.sinceStage = lerp(a.sinceStage, b.sinceStage, t);
  }
  if (a.castingCue && b.castingCue && a.castingCue.style === b.castingCue.style && a.castingCue.fill <= b.castingCue.fill) {
    row.castingCue = { ...b.castingCue,
      fill: lerp(a.castingCue.fill, b.castingCue.fill, t), facing: angLerp(a.castingCue.facing, b.castingCue.facing, t) };
  }
  const from = a.guardReleaseCue, to = b.guardReleaseCue;
  if (from && to && from.facing === to.facing && from.progress <= to.progress) {
    row.guardReleaseCue = { ...to, progress: lerp(from.progress, to.progress, t) };
  }
  return row;
}
