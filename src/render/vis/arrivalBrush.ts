export type Brush = CanvasRenderingContext2D;
export type Animation = (ctx: Brush, age: number) => void;
const paths = new Map<string, Path2D>();

function path(d: string): Path2D {
  let p = paths.get(d);
  if (!p) { p = new Path2D(d); paths.set(d, p); }
  return p;
}

export function plate(c: Brush, d: string, fill: string, rim: string, width = 1): void {
  c.fillStyle = fill; c.fill(path(d));
  c.strokeStyle = rim; c.lineWidth = width; c.stroke(path(d));
}

export function ink(c: Brush, d: string, color: string, width: number): void {
  c.strokeStyle = color; c.lineWidth = width; c.stroke(path(d));
}

export function ease(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

export const sides = [-1, 1] as const;
