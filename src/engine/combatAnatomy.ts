// ============================================================================
// THE COMBAT ANATOMY FABRIC — Dynamic Multi-Lobe Hurtboxes, Severable Limbs &
// Anatomical Cast-Origin Sockets (`drawn == tested` for 360°-rotating plates)
//
// Decouples an actor's nimble locomotion/doorway disc (`a.radius`) from its
// true painted silhouette in 360° facing space:
//   1. MULTI-LOBE ROTATING HURTBOXES: 1–6 pose-aware discs (`torso`, `head`,
//      `wing`, `tail`, `limb`, `weapon`, `shield`) expressed in `a.radius`
//      multiples, rotating with `a.facing` and shifting along `pose ∈ [-1, 1]`.
//      Plugs directly into `segments.ts` (`bodyWhere`, `reachTo`, `nearestBody`,
//      `bodiesOf`, `sweepContact`) so every melee arc, cone, AoE, zone, beam,
//      projectile, and aim-assist query tests the painted anatomy while
//      preserving the one-hit-per-cast shared life-pool law.
//   2. DARK SOULS SEVERABLE LIMBS (`AnatomyLobe.sever`): opt-in per-lobe wound
//      pools that permanently amputate a tail, stinger, horn, or wing mid-fight
//      — removing its hurtbox lobe, punching out its visual silhouette with a
//      stump scar, applying `breakDamage` / `breakMods`, and banning tail/limb
//      skills via `aiSkillBans` (composing alongside `MonsterPartDef` sub-actors).
//   3. ANATOMICAL CAST-ORIGIN SOCKETS (`sockets`, `skillSockets`, `tagSockets`):
//      directional enemy & large mount/ultimate attacks project from rotated
//      `muzzle` / `weapon` / custom sockets (e.g. Twinmaw Ettin's `ember_head`
//      and `rime_head`, or a Manticore's `tail_tip`), clamped via `lineOfFire`
//      so snouts pressed against walls never shoot through masonry, while AI
//      range & standoff measure socket-to-target-hurtbox-surface.
// ============================================================================

import { dist, type Vec2 } from '../core/math';
import type { Actor } from './actor';
import { bodyActionPoseOf, type BodyActionPose } from './bodyAction';
import type { SkillDef, SkillInstance } from './skills';
import type { Modifier, SkillTag } from './stats';

/** Segment-index base sentinel distinguishing anatomy lobes from worm coils (0..1023). */
export const SEG_ANATOMY_BASE = 1024;

export const ANATOMY_CFG = {
  /** Per-lobe hit flash duration in seconds. */
  flashTime: 0.16,
  /** Default visual amputation radius multiplier relative to the severed lobe's `r`. */
  defaultClipScale: 1.22,
} as const;

export type AnatomyLobeTag =
  | 'torso'
  | 'head'
  | 'wing'
  | 'tail'
  | 'limb'
  | 'weapon'
  | 'shield';

export interface AnatomySeverSpec {
  /** Human-readable limb name for combat callout ("Tail", "Venom Stinger", "Crag Spire"). */
  label: string;
  /** Fraction of root `maxLife()` that must land specifically on this lobe to sever it. */
  lifeFrac: number;
  /** Bonus chunk of root `maxLife()` dealt to the creature when severed. */
  breakDamage?: number;
  /** Skill IDs permanently disabled (`aiSkillBans` + removed from `actor.skills`) upon severing. */
  breakDisables?: readonly string[];
  /** Permanent stat modifiers applied to the root creature upon severing. */
  breakMods?: readonly Modifier[];
  /** Visual clip radius multiplier (defaults to `ANATOMY_CFG.defaultClipScale`). */
  clipScale?: number;
}

export interface AnatomyLobe {
  id: string;
  tag: AnatomyLobeTag;
  /** Forward/aft offset in facing space, in multiples of `a.radius` (+dx = forward). */
  dx: number;
  /** Lateral offset in facing space, in multiples of `a.radius` (-dy = left, +dy = right). */
  dy: number;
  /** Hurtbox radius in multiples of `a.radius`. */
  r: number;
  /** Dynamic forward/aft shift per unit of combat pose `[-1, +1]`, in multiples of `a.radius`. */
  poseDx?: number;
  /** Dynamic lateral shift per unit of combat pose `[-1, +1]`, in multiples of `a.radius`. */
  poseDy?: number;
  /** Optional Dark Souls-style severable limb specification. */
  sever?: AnatomySeverSpec;
}

export interface AnatomySocket {
  /** Forward/aft offset in facing space, in multiples of `a.radius`. */
  dx: number;
  /** Lateral offset in facing space, in multiples of `a.radius`. */
  dy: number;
  /** Optional owning lobe id; if that lobe is severed, casts fall back to `muzzle` / `center`. */
  lobeId?: string;
}

export interface CombatAnatomyRig {
  /** Ratio `design.radius / def.radius` of the painted Fieldbook plate. */
  visualScale: number;
  /** Broad-phase bounding radius in multiples of `a.radius` (`max(hypot(dx, dy) + r + pose)`). */
  boundScale: number;
  /** Forward-most physical surface extent in multiples of `a.radius` (`max(dx + r)`). */
  frontScale: number;
  /** Multiplier applied to `MonsterPartDef` (`pd.dx, pd.dy`) so multipart sub-actors match painted plates. */
  partSocketScale?: number;
  /** Ordered rotating hurtbox lobes (primary torso/head first). */
  lobes: readonly AnatomyLobe[];
  /** Named cast-origin sockets in facing space (`muzzle`, `weapon`, `ember_head`, `rime_head`, `tail_tip`, ...). */
  sockets: Readonly<Record<string, AnatomySocket>>;
  /** Explicit skillId -> socketName routing table on this creature. */
  skillSockets?: Readonly<Record<string, string>>;
  /** Element/tag -> socketName routing table (e.g. `{ fire: 'ember_head', cold: 'rime_head' }`). */
  tagSockets?: Partial<Record<SkillTag, string>>;
  /** Computed on registration: true when silhouette genuinely warrants multi-lobe hurtboxes. */
  multiLobeHurtbox?: boolean;
}

/** Per-actor runtime state for lobe flashes and severable limb damage pools. */
export interface ActorAnatomyState {
  lobeHp?: Record<string, number>;
  severed?: Set<string>;
  /** Compact bitmask of severed lobe indices (bits 0..30) for zero-allocation sprite cache keys. */
  severedMask: number;
  lobeFlash?: Record<string, number>;
  pendingSevers?: number[];
  lastStruckLobe?: string;
}

export interface ResolvedWorldLobe {
  lobe: AnatomyLobe;
  index: number;
  seg: number;
  pos: Vec2;
  r: number;
}

/** Full live combat kinematics coupling hurtbox lobes 1:1 to `Renderer.drawActor`'s
 *  Creature Studies I–LVII matrix stack (`framePose` + `applyBodyActionPose` + gait `drive`). */
export interface AnatomyKinematics {
  /** Quantized signed brush pose in `[-1, +1]` (`framePose`). */
  pose: number;
  /** Live whole-body combat action lunge, pullback, stretch, and sweep twist (`bodyActionPoseOf`). */
  action?: BodyActionPose;
  /** Extra forward bounding/quick gait drive along `action.facing` (`applyCreatureMotion`). */
  drive?: number;
  /** Vertical mirror sign in facing-0 space (`-1` on port-side `pd.dy < 0` sub-actors matching `FieldFrame.mirror`). */
  mirrorY?: 1 | -1;
}

const ANATOMY_RIGS = new Map<string, CombatAnatomyRig>();

export function registerAnatomyRig(monsterId: string, rig: CombatAnatomyRig, bespoke = false): void {
  const maxLobeR = rig.lobes.reduce((m, l) => Math.max(m, l.r), 0);
  // Exclude shadow/aura-bloated auto-fits (`maxLobeR > 1.22`) so we never inflate a creature's
  // core torso into a giant circular halo; genuine multi-lobe rigs have tight cores + distinct limbs.
  const multiLobeHurtbox = bespoke
    || rig.lobes.some(l => !!l.sever)
    || (rig.visualScale >= 1.38 && rig.boundScale >= 1.55 && rig.lobes.length > 1 && maxLobeR <= 1.22);
  ANATOMY_RIGS.set(monsterId, { ...rig, multiLobeHurtbox });
}

export function registerAnatomyRigs(table: Readonly<Record<string, CombatAnatomyRig>>, bespoke = false): void {
  for (const id of Object.keys(table)) {
    registerAnatomyRig(id, table[id], bespoke);
  }
}

export function anatomyRigById(monsterId: string | undefined): CombatAnatomyRig | undefined {
  return monsterId ? ANATOMY_RIGS.get(monsterId) : undefined;
}

export function anatomyRegistrySize(): number {
  return ANATOMY_RIGS.size;
}

function partSocketOf(a: Actor) {
  return a.partLink ?? a.mirrorSocket;
}

/** Resolve the active multi-lobe CombatAnatomyRig for a live actor, or undefined for actors
 *  whose painted body already matches their circular `1.0 * a.radius` disc (standard r=12
 *  playable classes, constructs, and compact ~1:1 humanoids without severable extremities). */
export function actorAnatomyRig(a: Actor): CombatAnatomyRig | undefined {
  if (!a.defId || a.construct) return undefined;
  const rig = ANATOMY_RIGS.get(a.defId);
  if (!rig) return undefined;
  if (rig.multiLobeHurtbox || partSocketOf(a) !== undefined) return rig;
  return undefined;
}

/** True when `seg` is a `SEG_ANATOMY_BASE + lobeIndex` contact sentinel. */
export function isAnatomySeg(seg: number | undefined): seg is number {
  return seg !== undefined && seg >= SEG_ANATOMY_BASE;
}

export function anatomyLobeIndexOfSeg(seg: number): number {
  return seg - SEG_ANATOMY_BASE;
}

/** Broad-phase hurtbox radius in world pixels (fed into `ActorGrid.build` so spatial
 *  bucket queries never cull extended snouts, lances, tails, wingtips, or strike lunges). */
export function actorHurtBoundR(a: Actor): number {
  const rig = actorAnatomyRig(a);
  if (!rig) return a.radius;
  const actionPad = (a.bodyAction || a.casting) ? 0.45 : 0;
  return Math.max(a.radius, a.radius * (rig.boundScale + actionPad));
}

/** Multiplier for `MonsterPartDef` child actor sockets (`World.updateParts`).
 *  Creature Studies I–LVII (`0e72b904`) anchors all multipart carriers at 1:1 `a.radius`. */
export function actorPartSocketScale(a: Actor): number {
  const rig = actorAnatomyRig(a);
  return rig?.partSocketScale ?? 1;
}

/** Live Creature Studies combat kinematics derived directly from `bodyActionPoseOf(a, time)`
 *  with zero RNG draws and zero state mutation. */
export function actorLiveAnatomyKinematics(a: Actor, time?: number): AnatomyKinematics {
  const mirrorY: 1 | -1 = (partSocketOf(a)?.def.dy ?? 0) < 0 ? -1 : 1;
  const t = time ?? a.simTime ?? a.bodyAction?.at ?? 0;
  const action = bodyActionPoseOf(a, t);
  if (action) {
    const motion = (action.strike ?? 0) - (action.prepare ?? 0);
    const pose = Math.round(Math.min(1, Math.max(-1, motion)) * 4) / 4;
    return { pose, action, mirrorY };
  }
  if (a.casting?.mode === 'channel') return { pose: 0.5, mirrorY };
  return { pose: 0, mirrorY };
}

/** Live signed combat pose scalar `[-1, +1]` matching `framePose`. */
export function actorLiveAnatomyPose(a: Actor, time?: number): number {
  return actorLiveAnatomyKinematics(a, time).pose;
}

/** Is lobe `i` currently severed on `a`? */
export function isLobeSevered(a: Actor, rig: CombatAnatomyRig, lobeIndex: number): boolean {
  const mask = a.anatomyState?.severedMask ?? 0;
  if (mask === 0) return false;
  if (lobeIndex < 31) return (mask & (1 << lobeIndex)) !== 0;
  const lobe = rig.lobes[lobeIndex];
  return !!lobe && !!a.anatomyState?.severed?.has(lobe.id);
}

/** Transform a facing-0 local coordinate `(dx, dy)` (in `baseRadius` multiples) through the
 *  exact `Renderer.drawActor` Creature Studies transform stack into world space. */
export function projectAnatomyPoint(
  origin: Vec2,
  baseRadius: number,
  facing: number,
  dx: number,
  dy: number,
  kin?: AnatomyKinematics,
): Vec2 {
  const lx = dx * baseRadius;
  const ly = dy * baseRadius;
  const action = kin?.action;
  if (!action) {
    const c = Math.cos(facing), s = Math.sin(facing);
    return {
      x: origin.x + (lx * c - ly * s),
      y: origin.y + (lx * s + ly * c),
    };
  }
  const rotAng = facing + action.turn;
  const cr = Math.cos(rotAng), sr = Math.sin(rotAng);
  const ux = lx * cr - ly * sr;
  const uy = lx * sr + ly * cr;

  const af = action.facing;
  const cf = Math.cos(af), sf = Math.sin(af);
  let fwd = (ux * cf + uy * sf) * action.sx + action.shift * baseRadius;
  let lat = (-ux * sf + uy * cf) * action.sy;

  const drive = kin?.drive ?? 0;
  if (drive !== 0) {
    fwd = fwd * (1 + 0.5 * drive) + drive * baseRadius;
    lat = lat * (1 - 0.3 * drive);
  }
  return {
    x: origin.x + (fwd * cf - lat * sf),
    y: origin.y + (fwd * sf + lat * cf),
  };
}

/** Project a single anatomy lobe into world space for a given `pos`, `radius`, `facing`, and `pose` or `AnatomyKinematics`. */
export function projectAnatomyLobe(
  origin: Vec2,
  baseRadius: number,
  facing: number,
  poseOrKin: number | AnatomyKinematics,
  lobe: AnatomyLobe,
): { x: number; y: number; r: number } {
  const kin: AnatomyKinematics | undefined = typeof poseOrKin === 'number' ? undefined : poseOrKin;
  const pose = typeof poseOrKin === 'number' ? poseOrKin : poseOrKin.pose;
  const mirrorY = kin?.mirrorY ?? 1;
  const dx = lobe.dx + (lobe.poseDx ?? 0) * pose;
  const dy = (lobe.dy + (lobe.poseDy ?? 0) * pose) * mirrorY;
  const pt = projectAnatomyPoint(origin, baseRadius, facing, dx, dy, kin);
  const rScale = kin?.action ? Math.sqrt(kin.action.sx * kin.action.sy) : 1;
  return {
    x: pt.x,
    y: pt.y,
    r: lobe.r * baseRadius * rScale,
  };
}

/** True visual facing of an actor's painted plate (`Renderer.drawActor` hangs Dolmourn's rear
 *  bell facing aft at `a.facing + Math.PI`). */
export function actorAnatomyVisualFacing(a: Actor): number {
  if (a.defId === 'primeval_ironbell_bell' && partSocketOf(a)?.root.defId === 'primeval_ironbell') {
    return a.facing + Math.PI;
  }
  return a.facing;
}

/** Iterate every currently intact (unsevered) hurtbox lobe of `a` in world space.
 *  Severable extremity lobes (`lobe.sever`) visit first so blows overlapping a
 *  tail/stinger root credit the choppable limb rather than being swallowed by torso.
 *  Inlines the 2D rotation & `BodyActionPose` transform in scalar locals for zero per-lobe allocations. */
export function forEachLiveAnatomyLobe(
  a: Actor,
  rig: CombatAnatomyRig,
  visit: (wx: number, wy: number, wr: number, seg: number, lobe: AnatomyLobe, index: number) => boolean | void,
  poseOverride?: number | AnatomyKinematics,
): void {
  const defaultMirrorY: 1 | -1 = (partSocketOf(a)?.def.dy ?? 0) < 0 ? -1 : 1;
  let pose: number;
  let action: BodyActionPose | undefined;
  let drive = 0;
  let mirrorY: 1 | -1 = defaultMirrorY;
  if (poseOverride === undefined) {
    const t = a.simTime ?? a.bodyAction?.at ?? 0;
    action = bodyActionPoseOf(a, t);
    if (action) {
      const motion = (action.strike ?? 0) - (action.prepare ?? 0);
      pose = Math.round(Math.min(1, Math.max(-1, motion)) * 4) / 4;
    } else {
      pose = a.casting?.mode === 'channel' ? 0.5 : 0;
    }
  } else if (typeof poseOverride === 'number') {
    pose = poseOverride;
  } else {
    pose = poseOverride.pose;
    action = poseOverride.action;
    drive = poseOverride.drive ?? 0;
    mirrorY = poseOverride.mirrorY ?? defaultMirrorY;
  }

  const ox = a.pos.x, oy = a.pos.y, baseR = a.radius;
  const visFacing = actorAnatomyVisualFacing(a);
  const mask = a.anatomyState?.severedMask ?? 0;
  const lobes = rig.lobes;

  if (!action) {
    const c = Math.cos(visFacing), s = Math.sin(visFacing);
    for (let pass = 0; pass < 2; pass++) {
      const wantSever = pass === 0;
      for (let i = 0; i < lobes.length; i++) {
        const lobe = lobes[i];
        if ((!!lobe.sever) !== wantSever) continue;
        if (mask !== 0 && isLobeSevered(a, rig, i)) continue;
        const lx = (lobe.dx + (lobe.poseDx ?? 0) * pose) * baseR;
        const ly = (lobe.dy + (lobe.poseDy ?? 0) * pose) * mirrorY * baseR;
        const wx = ox + (lx * c - ly * s);
        const wy = oy + (lx * s + ly * c);
        if (visit(wx, wy, lobe.r * baseR, SEG_ANATOMY_BASE + i, lobe, i) === true) return;
      }
    }
    return;
  }

  const rotAng = visFacing + action.turn;
  const cr = Math.cos(rotAng), sr = Math.sin(rotAng);
  const cf = Math.cos(action.facing), sf = Math.sin(action.facing);
  const sx = action.sx, sy = action.sy;
  const shiftPx = action.shift * baseR;
  const rScale = Math.sqrt(sx * sy);
  const driveFwdMul = 1 + 0.5 * drive;
  const driveFwdAdd = drive * baseR;
  const driveLatMul = 1 - 0.3 * drive;

  for (let pass = 0; pass < 2; pass++) {
    const wantSever = pass === 0;
    for (let i = 0; i < lobes.length; i++) {
      const lobe = lobes[i];
      if ((!!lobe.sever) !== wantSever) continue;
      if (mask !== 0 && isLobeSevered(a, rig, i)) continue;
      const lx = (lobe.dx + (lobe.poseDx ?? 0) * pose) * baseR;
      const ly = (lobe.dy + (lobe.poseDy ?? 0) * pose) * mirrorY * baseR;
      const ux = lx * cr - ly * sr;
      const uy = lx * sr + ly * cr;
      let fwd = (ux * cf + uy * sf) * sx + shiftPx;
      let lat = (-ux * sf + uy * cf) * sy;
      if (drive !== 0) {
        fwd = fwd * driveFwdMul + driveFwdAdd;
        lat = lat * driveLatMul;
      }
      const wx = ox + (fwd * cf - lat * sf);
      const wy = oy + (fwd * sf + lat * cf);
      if (visit(wx, wy, lobe.r * baseR * rScale, SEG_ANATOMY_BASE + i, lobe, i) === true) return;
    }
  }
}

/** Zero-allocation, zero-closure surface reach from `(px, py)` to the nearest live
 *  hurtbox lobe of `a` (`Infinity` only if every lobe on the rig was severed). */
export function anatomyReachTo(a: Actor, rig: CombatAnatomyRig, px: number, py: number): number {
  const mirrorY: 1 | -1 = (partSocketOf(a)?.def.dy ?? 0) < 0 ? -1 : 1;
  const t = a.simTime ?? a.bodyAction?.at ?? 0;
  const action = bodyActionPoseOf(a, t);
  const pose = action
    ? Math.round(Math.min(1, Math.max(-1, (action.strike ?? 0) - (action.prepare ?? 0))) * 4) / 4
    : (a.casting?.mode === 'channel' ? 0.5 : 0);
  const ox = a.pos.x, oy = a.pos.y, baseR = a.radius;
  const visFacing = actorAnatomyVisualFacing(a);
  const mask = a.anatomyState?.severedMask ?? 0;
  const lobes = rig.lobes;
  let best = Infinity;

  if (!action) {
    const c = Math.cos(visFacing), s = Math.sin(visFacing);
    for (let i = 0; i < lobes.length; i++) {
      if (mask !== 0 && isLobeSevered(a, rig, i)) continue;
      const lobe = lobes[i];
      const lx = (lobe.dx + (lobe.poseDx ?? 0) * pose) * baseR;
      const ly = (lobe.dy + (lobe.poseDy ?? 0) * pose) * mirrorY * baseR;
      const wx = ox + (lx * c - ly * s);
      const wy = oy + (lx * s + ly * c);
      const d = Math.hypot(px - wx, py - wy) - lobe.r * baseR;
      if (d < best) best = d;
    }
    return best;
  }

  const rotAng = visFacing + action.turn;
  const cr = Math.cos(rotAng), sr = Math.sin(rotAng);
  const cf = Math.cos(action.facing), sf = Math.sin(action.facing);
  const sx = action.sx, sy = action.sy;
  const shiftPx = action.shift * baseR;
  const rScale = Math.sqrt(sx * sy);
  for (let i = 0; i < lobes.length; i++) {
    if (mask !== 0 && isLobeSevered(a, rig, i)) continue;
    const lobe = lobes[i];
    const lx = (lobe.dx + (lobe.poseDx ?? 0) * pose) * baseR;
    const ly = (lobe.dy + (lobe.poseDy ?? 0) * pose) * mirrorY * baseR;
    const ux = lx * cr - ly * sr;
    const uy = lx * sr + ly * cr;
    const fwd = (ux * cf + uy * sf) * sx + shiftPx;
    const lat = (-ux * sf + uy * cf) * sy;
    const wx = ox + (fwd * cf - lat * sf);
    const wy = oy + (fwd * sf + lat * cf);
    const d = Math.hypot(px - wx, py - wy) - lobe.r * baseR * rScale;
    if (d < best) best = d;
  }
  return best;
}

/** Zero-allocation, zero-closure point-with-pad contact check against `a`'s live hurtbox lobes
 *  (visiting severable limbs first so overlapping tail/stinger roots credit the severable lobe). */
export function anatomyContactAt(
  a: Actor,
  rig: CombatAnatomyRig,
  px: number,
  py: number,
  pad: number,
): number | null {
  const mirrorY: 1 | -1 = (partSocketOf(a)?.def.dy ?? 0) < 0 ? -1 : 1;
  const t = a.simTime ?? a.bodyAction?.at ?? 0;
  const action = bodyActionPoseOf(a, t);
  const pose = action
    ? Math.round(Math.min(1, Math.max(-1, (action.strike ?? 0) - (action.prepare ?? 0))) * 4) / 4
    : (a.casting?.mode === 'channel' ? 0.5 : 0);
  const ox = a.pos.x, oy = a.pos.y, baseR = a.radius;
  const visFacing = actorAnatomyVisualFacing(a);
  const mask = a.anatomyState?.severedMask ?? 0;
  const lobes = rig.lobes;

  if (!action) {
    const c = Math.cos(visFacing), s = Math.sin(visFacing);
    for (let pass = 0; pass < 2; pass++) {
      const wantSever = pass === 0;
      for (let i = 0; i < lobes.length; i++) {
        const lobe = lobes[i];
        if ((!!lobe.sever) !== wantSever) continue;
        if (mask !== 0 && isLobeSevered(a, rig, i)) continue;
        const thresh = lobe.r * baseR + pad;
        if (thresh < 0) continue;
        const lx = (lobe.dx + (lobe.poseDx ?? 0) * pose) * baseR;
        const ly = (lobe.dy + (lobe.poseDy ?? 0) * pose) * mirrorY * baseR;
        const dx = px - (ox + (lx * c - ly * s));
        const dy = py - (oy + (lx * s + ly * c));
        if (dx * dx + dy * dy <= thresh * thresh) return SEG_ANATOMY_BASE + i;
      }
    }
    return null;
  }

  const rotAng = visFacing + action.turn;
  const cr = Math.cos(rotAng), sr = Math.sin(rotAng);
  const cf = Math.cos(action.facing), sf = Math.sin(action.facing);
  const sx = action.sx, sy = action.sy;
  const shiftPx = action.shift * baseR;
  const rScale = Math.sqrt(sx * sy);
  for (let pass = 0; pass < 2; pass++) {
    const wantSever = pass === 0;
    for (let i = 0; i < lobes.length; i++) {
      const lobe = lobes[i];
      if ((!!lobe.sever) !== wantSever) continue;
      if (mask !== 0 && isLobeSevered(a, rig, i)) continue;
      const thresh = lobe.r * baseR * rScale + pad;
      if (thresh < 0) continue;
      const lx = (lobe.dx + (lobe.poseDx ?? 0) * pose) * baseR;
      const ly = (lobe.dy + (lobe.poseDy ?? 0) * pose) * mirrorY * baseR;
      const ux = lx * cr - ly * sr;
      const uy = lx * sr + ly * cr;
      const fwd = (ux * cf + uy * sf) * sx + shiftPx;
      const lat = (-ux * sf + uy * cf) * sy;
      const dx = px - (ox + (fwd * cf - lat * sf));
      const dy = py - (oy + (fwd * sf + lat * cf));
      if (dx * dx + dy * dy <= thresh * thresh) return SEG_ANATOMY_BASE + i;
    }
  }
  return null;
}

/** Resolve a single intact lobe `lobeIndex` into world space (or null if out-of-range / severed). */
export function anatomyLobeWorldAt(
  a: Actor,
  rig: CombatAnatomyRig,
  lobeIndex: number,
): { pos: Vec2; r: number } | null {
  const lobe = rig.lobes[lobeIndex];
  if (!lobe || isLobeSevered(a, rig, lobeIndex)) return null;
  const wp = projectAnatomyLobe(a.pos, a.radius, actorAnatomyVisualFacing(a), actorLiveAnatomyKinematics(a), lobe);
  return { pos: { x: wp.x, y: wp.y }, r: wp.r };
}

/** Record per-lobe hit flash and feed severable limb wound pools when damage lands (`applyHitCore`).
 *  Returns true if this blow newly SEVERED the struck limb! */
export function recordAnatomyLobeHit(a: Actor, seg: number, landedDamage: number): boolean {
  if (!isAnatomySeg(seg) || landedDamage <= 0) return false;
  const rig = actorAnatomyRig(a);
  if (!rig) return false;
  const idx = anatomyLobeIndexOfSeg(seg);
  const lobe = rig.lobes[idx];
  if (!lobe || isLobeSevered(a, rig, idx)) return false;

  const st: ActorAnatomyState = (a.anatomyState ??= { severedMask: 0 });
  (st.lobeFlash ??= {})[lobe.id] = ANATOMY_CFG.flashTime;
  st.lastStruckLobe = lobe.id;

  const sev = lobe.sever;
  if (!sev || sev.lifeFrac <= 0) return false;

  const hpMap = (st.lobeHp ??= {});
  if (hpMap[lobe.id] === undefined) {
    hpMap[lobe.id] = Math.max(1, sev.lifeFrac * a.maxLife());
  }
  hpMap[lobe.id] -= landedDamage;
  if (hpMap[lobe.id] > 0) return false;

  hpMap[lobe.id] = 0;
  (st.severed ??= new Set()).add(lobe.id);
  if (idx < 31) st.severedMask |= (1 << idx);
  (st.pendingSevers ??= []).push(idx);
  return true;
}

/** Decay per-lobe hit-flash clocks cleanly on the sim step. */
export function tickAnatomyState(a: Actor, dt: number): void {
  const fl = a.anatomyState?.lobeFlash;
  if (!fl) return;
  for (const k of Object.keys(fl)) {
    if (fl[k] > 0) fl[k] = Math.max(0, fl[k] - dt);
  }
}

/** Build the compact severed-clip descriptor list for `bodySprite` (`drawn == tested` amputation). */
export function severedClipSpecsOf(
  monsterId: string | undefined,
  severedMask: number | undefined,
): { dx: number; dy: number; r: number }[] | undefined {
  if (!monsterId || !severedMask) return undefined;
  const rig = ANATOMY_RIGS.get(monsterId);
  if (!rig || rig.visualScale <= 0) return undefined;
  const out: { dx: number; dy: number; r: number }[] = [];
  const invVis = 1 / rig.visualScale;
  for (let i = 0; i < rig.lobes.length && i < 31; i++) {
    if ((severedMask & (1 << i)) === 0) continue;
    const lobe = rig.lobes[i];
    const clipScale = lobe.sever?.clipScale ?? ANATOMY_CFG.defaultClipScale;
    // Express in `look.radius` multiples so `bodySprite` can erase directly in its local `[-r..+r]` space.
    out.push({
      dx: lobe.dx * invVis,
      dy: lobe.dy * invVis,
      r: lobe.r * clipScale * invVis,
    });
  }
  return out.length > 0 ? out : undefined;
}

// ============================================================================
// ANATOMICAL CAST-ORIGIN SOCKETS & SURFACE-TO-SURFACE AI STANDOFF (2A)
// ============================================================================

const DIRECTIONAL_DELIVERIES = new Set<string>(['projectile', 'melee', 'cone', 'beam']);

/** Per Design Choice 2A: enemies, minions, bosses, mounts, and players wearing a monster/ultimate
 *  form (`a.defId !== undefined`) cast directional skills from anatomical sockets; standard r=12
 *  base playable classes (`a.defId === undefined`) stay center-anchored. */
export function usesAnatomyCastOrigin(caster: Actor): boolean {
  return caster.defId !== undefined && !caster.construct;
}

/** Choose the named socket on `rig` for `def` (or null when the skill stays center-anchored).
 *  Custom per-skill and per-tag sockets (`ember_head`, `rime_head`, `tail_stinger`, etc.) apply
 *  across all deliveries; default `muzzle` / `weapon` sockets apply to ranged `projectile` &
 *  `beam` launches on multi-lobe / large bodies while frontal `melee` & `cone` swings keep
 *  their apex at `caster.pos` (preventing point-blank overshoot behind chest-to-chest foes)
 *  and extend forward snout reach via `anatomyMeleeReachGain`. */
export function pickAnatomyCastSocketName(
  caster: Actor,
  def: SkillDef,
  rig: CombatAnatomyRig,
): string | null {
  // 1. Explicit per-monster skill->socket mapping (e.g. `{ ember_breath: 'ember_head', tail_sting: 'tail_stinger' }`).
  const explicit = rig.skillSockets?.[def.id] ?? def.castSocket;
  if (explicit) {
    if (explicit === 'center') return null;
    if (rig.sockets[explicit]) return explicit;
  }

  // 2. Non-directional deliveries (nova, aura, self, dash, leap, summon, construct, ground, storm)
  //    remain center-anchored unless explicitly bound above.
  if (!DIRECTIONAL_DELIVERIES.has(def.delivery.type)) return null;

  // 3. Tag-driven socket routing (e.g. Twinmaw Ettin `{ fire: 'ember_head', cold: 'rime_head' }`).
  if (rig.tagSockets) {
    for (const tag of def.tags) {
      const mapped = rig.tagSockets[tag];
      if (mapped && rig.sockets[mapped]) return mapped;
    }
  }

  // 4. Default anatomical muzzle/weapon routing for ranged projectiles & razor beam cones on non-compact bodies.
  if (def.delivery.type === 'projectile' || (def.delivery.type === 'cone' && !!def.delivery.beamFx)) {
    if (!rig.multiLobeHurtbox && caster.radius < 18 && partSocketOf(caster) === undefined) return null;
    if (rig.sockets.muzzle) return 'muzzle';
    if (rig.sockets.weapon) return 'weapon';
  }
  return null;
}

/** Resolve the active local-space socket `{ dx, dy }` (in `a.radius` units), automatically
 *  falling back if an owning severable lobe was chopped off! */
export function resolveAnatomySocketLocal(
  caster: Actor,
  def: SkillDef,
  rig?: CombatAnatomyRig,
): { name: string; dx: number; dy: number } | null {
  if (!usesAnatomyCastOrigin(caster)) return null;
  const r = rig ?? (caster.defId ? ANATOMY_RIGS.get(caster.defId) : undefined);
  if (!r) return null;
  const name = pickAnatomyCastSocketName(caster, def, r);
  if (!name) return null;
  const sock = r.sockets[name];
  if (!sock) return null;

  if (sock.lobeId && caster.anatomyState?.severed?.has(sock.lobeId)) {
    // Limb owning this socket was severed! Fall back to muzzle or center if the skill wasn't banned.
    const fb = r.sockets.muzzle;
    if (fb && (!fb.lobeId || !caster.anatomyState.severed.has(fb.lobeId))) {
      const mirrorY = (partSocketOf(caster)?.def.dy ?? 0) < 0 ? -1 : 1;
      return { name: 'muzzle', dx: fb.dx, dy: fb.dy * mirrorY };
    }
    return null;
  }
  const mirrorY = (partSocketOf(caster)?.def.dy ?? 0) < 0 ? -1 : 1;
  return { name, dx: sock.dx, dy: sock.dy * mirrorY };
}

/** Project the caster's anatomical cast origin into world space along `facing`, clamping
 *  against `maxForwardDist` (so point-blank shots never spawn behind a chest-to-chest foe)
 *  and `lineClear` (so a snout pressed against masonry never fires through a wall). */
export function resolveAnatomyCastOrigin(
  caster: Actor,
  inst: SkillInstance,
  facing: number,
  lineClear?: (from: Vec2, to: Vec2) => boolean,
  maxForwardDist?: number,
): Vec2 {
  const local = resolveAnatomySocketLocal(caster, inst.def);
  if (!local || (Math.abs(local.dx) < 0.02 && Math.abs(local.dy) < 0.02)) {
    return caster.pos;
  }
  let dx = local.dx;
  let dy = local.dy;
  if (maxForwardDist !== undefined && dx > 0) {
    const fwdPx = dx * caster.radius;
    if (fwdPx > maxForwardDist) {
      const scale = Math.max(0, maxForwardDist / fwdPx);
      dx *= scale;
      dy *= scale;
    }
  }
  if (Math.abs(dx) < 0.02 && Math.abs(dy) < 0.02) return caster.pos;
  const c = Math.cos(facing), s = Math.sin(facing);
  const ox = (dx * c - dy * s) * caster.radius;
  const oy = (dx * s + dy * c) * caster.radius;

  if (!lineClear) {
    return { x: caster.pos.x + ox, y: caster.pos.y + oy };
  }
  // Step back cleanly if a wall sits between the actor's core and extended snout/weapon tip.
  for (const frac of [1.0, 0.65, 0.35]) {
    const cand = { x: caster.pos.x + ox * frac, y: caster.pos.y + oy * frac };
    if (lineClear(caster.pos, cand)) return cand;
  }
  return caster.pos;
}

/** How many extra pixels forward of `caster.pos` this skill's anatomical cast socket projects. */
export function anatomyForwardCastGain(caster: Actor, inst: SkillInstance): number {
  const local = resolveAnatomySocketLocal(caster, inst.def);
  if (!local) return 0;
  return Math.max(0, local.dx * caster.radius);
}

/** Extra forward melee reach in pixels granted only when a long-snouted creature's physical
 *  forward jaw/head extent (`frontScale * a.radius`) would otherwise reach past half of a short
 *  melee skill's authored range, preventing long-bodied mounts/hounds from needing to walk onto
 *  the target while leaving standard melee ranges & VeteranPilot dodge envelopes intact. */
export function anatomyMeleeReachGain(caster: Actor, inst: SkillInstance): number {
  if (inst.def.delivery.type !== 'melee' || !usesAnatomyCastOrigin(caster)) return 0;
  if (anatomyForwardCastGain(caster, inst) > 0) return 0;
  const rig = actorAnatomyRig(caster);
  if (!rig || rig.frontScale <= 1.35) return 0;
  const snoutOverhang = (rig.frontScale - 1) * caster.radius;
  const authoredRange = inst.def.delivery.range;
  if (authoredRange >= snoutOverhang * 1.6) return 0;
  return Math.max(0, snoutOverhang - authoredRange * 0.4);
}

/** Extra surface reach of `target`'s hurtbox toward `fromPos` beyond a plain `target.radius` disc,
 *  or total surface offset from `target.pos` toward `fromPos` so AI range checks test surface-to-surface. */
export function anatomyTargetSurfaceRadiusToward(target: Actor, fromPos: Vec2): number {
  const rig = actorAnatomyRig(target);
  if (!rig) return target.radius;
  const centerDist = dist(target.pos, fromPos);
  if (centerDist < 1) return target.radius * rig.boundScale;
  const lobeClearance = anatomyReachTo(target, rig, fromPos.x, fromPos.y);
  const minClearance = Math.min(centerDist - target.radius, lobeClearance);
  return Math.max(target.radius * 0.6, centerDist - minClearance);
}

/** Forward physical snout/chest standoff radius for `encircle` / `surroundGoal` ring spacing
 *  on large mounts, chargers, and colossi, keeping medium humanoids inside their authored ringAudit bands. */
export function anatomyFrontStandoffRadius(a: Actor): number {
  const rig = actorAnatomyRig(a);
  if (!rig) return a.radius;
  if (a.radius < 20 && rig.frontScale < 2.1) return a.radius;
  const frontPx = a.radius * rig.frontScale;
  return Math.max(a.radius, a.radius + (frontPx - a.radius) * 0.65);
}
