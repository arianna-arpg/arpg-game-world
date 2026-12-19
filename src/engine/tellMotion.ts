/** Travel in body radii about a fixed attachment, on the simulation clock. */
export interface UnfoldSpec {
  openSec: number;
  closeSec: number;
  foldedX: number;
  foldedY: number;
  pivotX: number;
}

export interface PoseEdge {
  row: number;
  at: number;
  seconds: number;
  from: number;
  to: number;
}

export function poseAt(edge: PoseEdge, time: number): number {
  const u = Math.max(0, Math.min(1, (time - edge.at) / edge.seconds));
  return edge.from + (edge.to - edge.from) * u * u * (3 - 2 * u);
}

/** Reverse from the current pose, including when a warning is interrupted or a second threshold is crossed. */
export function changePose(edges: PoseEdge[] | undefined, row: number, old: number, target: number,
  time: number, motion: UnfoldSpec, prepareSec?: number): PoseEdge[] {
  const previous = edges?.find(e => e.row === row);
  const from = previous ? poseAt(previous, time) : old;
  const seconds = Math.max(.001, prepareSec ?? (target > from ? motion.openSec : motion.closeSec));
  return [...(edges?.filter(e => e.row !== row && time < e.at + e.seconds) ?? []),
    {row, at:time, seconds, from, to:target}];
}
