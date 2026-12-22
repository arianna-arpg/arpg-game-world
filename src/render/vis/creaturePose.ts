import type { Actor } from '../../engine/actor';
import { bodyActionPoseOf, type BodyActionPose } from '../../engine/bodyAction';
import { bodyWalkPoseOf, type BodyWalkPose } from '../../engine/bodyWalk';
import { fieldDesign, framePose, type FieldFrame } from '../fieldbook/art';
import { carrierOffset, livingBeat, puzzleNoteBeat, sharesPulse, strideFrame } from '../fieldbook/livingMotion';
import { MOTION, motionKind, type MotionKind } from './bodyMotion';

interface PoseInput {
  /** Only a matching painted model may use its authored pose channels. */
  id?: string;
  kind: MotionKind;
  cycle: number;
  idlePhase: number;
  animate: boolean;
  traversal: boolean;
  sailing: boolean;
  player: boolean;
  saddle?: Actor | null;
}

interface BodyPose {
  actionPose?: BodyActionPose;
  walkPose?: BodyWalkPose;
  mountedWalk?: BodyWalkPose;
  field?: FieldFrame;
}

/** Use the host's actual stride, never the rider's pre-mount walk stamp.
 * A mount's own action can interrupt its step without attacking for the rider. */
function hostWalk(host: Actor, time: number) {
  return bodyActionPoseOf(host, time) ? undefined : bodyWalkPoseOf(host, time);
}

export function bodySocketOf(a: Actor) {
  return a.partLink ?? a.mirrorSocket;
}

export function bodySeedOf(a: Actor) {
  return a.mirrorBodyId ?? a.id;
}

function strideOf(walk: BodyWalkPose, cycle: number, offset = 0) {
  return { phase: walk.travel * 2 * Math.PI / cycle + offset, weight: walk.weight };
}

function seatedStride(host: Actor, time: number) {
  const walk = hostWalk(host, time);
  if (!walk || !host.defId) return;
  const design = fieldDesign(host.defId);
  if (!design) return;
  const kind = motionKind(host.defId, design.family, host.flying || host.levitates);
  const cycle = MOTION[kind].cycle;
  if (cycle) return strideOf(walk, cycle);
}

/** One arbitration point for the world sprite, torso and separate limb layers.
 * The simulation owns action timing and distance, including mirrored snapshots.
 * A field sprite selects ONE cache channel. A mobile cast may still move separate
 * feet, but the signed attack owns the torso and the painted weapon until recovery. */
export function resolveBodyPose(a: Actor, time: number, input: PoseInput): BodyPose {
  const { id, kind, cycle, idlePhase, player, saddle } = input;
  const socket = bodySocketOf(a);
  const field: FieldFrame | undefined = id ? { id, pose: 0, mirror: (socket?.def.dy ?? 0) < 0 } : undefined;
  const pose: BodyPose = { field };
  if (a.dead || a.downed || input.traversal) return pose;

  const action = bodyActionPoseOf(a, time);
  const canWalk = input.animate && !input.sailing;
  const seated = !!saddle && saddle !== a;
  const walk = canWalk && cycle > 0 && !seated ? bodyWalkPoseOf(a, time) : undefined;
  pose.actionPose = action;
  pose.walkPose = walk;
  if (!field || !id || kind === 'post') return pose;
  if (action) {
    field.pose = framePose(time, bodySeedOf(a), action);
    return pose;
  }
  if (!input.animate) return pose;

  let strideId = id;
  let stride = walk && strideOf(walk, cycle);
  if (canWalk && !player) {
    if (seated) stride = seatedStride(saddle, time);
    else if (socket) {
      const { root, def } = socket;
      const host = hostWalk(root, time);
      pose.mountedWalk = host;
      const offset = carrierOffset(id, def.dx, def.dy);
      if (offset !== undefined && root.defId) {
        strideId = root.defId;
        stride = host && strideOf(host, MOTION.carry.cycle, offset);
      }
    }
  }

  if (stride) {
    if (!player) field.step = strideFrame(strideId, stride.phase, stride.weight);
  } else if (!player) {
    const root = socket?.root;
    const leader = root && (root.defId === 'first_chord' || sharesPulse(id)) ? root : a;
    field.beat = id === 'chime_crystal' || id === 'tempo_crystal'
      ? puzzleNoteBeat(a.statuses.find(s => s.id === 'kindled'))
      : livingBeat(id, time, bodySeedOf(leader));
  }
  // Shared family gaits, partially settled steps and class models use the
  // original signed poses. Zero is also a valid first frame in either loop.
  if (field.step === undefined && field.beat === undefined) {
    field.pose = framePose(time, bodySeedOf(a), undefined, stride, MOTION[kind].idle * Math.sin(idlePhase));
  }
  return pose;
}
