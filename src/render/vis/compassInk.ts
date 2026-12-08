import { meridianAxes, type Meridian } from '../../engine/meridian';
import type { MagneticMark } from '../../engine/magneticField';
import type { Vec2 } from '../../core/math';
export function drawMeridian(ctx: CanvasRenderingContext2D, center: Vec2, radius: number, color: string, m: Meridian, now: number): void {
  const { long, short, open } = meridianAxes(m, radius, now);
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.rotate(m.bearing);
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, long, short, 0, 0, Math.PI * 2);
  ctx.globalAlpha = .17;
  ctx.fill();
  ctx.globalAlpha = .88;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // The inner winding straightens as the two ends of the field pull apart.
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const u = i / 40, a = u * Math.PI * 4 + open * Math.PI;
    const x = long * ((1 - open) * Math.cos(a) * u + open * (2 * u - 1));
    const y = short * (1 - open) * Math.sin(a) * u;
    if (i)
      ctx.lineTo(x, y);
    else
      ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}
export function drawCompassMark(ctx: CanvasRenderingContext2D, mark: MagneticMark, now: number): boolean {
  const [p, q] = mark.points;
  switch (mark.kind) {
    case 'meridian':
      if (mark.meridian)
        drawMeridian(ctx, p, mark.size!, mark.color, mark.meridian, now);
      return true;
    case 'rail':
      ctx.globalAlpha = .85;
      ctx.lineWidth = 2;
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
      return true;
    case 'gate': {
      const a = Math.atan2(q.y - p.y, q.x - p.x), nx = -Math.sin(a) * 6, ny = Math.cos(a) * 6;
      ctx.lineWidth = 1.5;
      for (const side of [-1, 1]) {
        ctx.moveTo(p.x + nx * side, p.y + ny * side);
        ctx.lineTo(q.x + nx * side, q.y + ny * side);
      }
      ctx.stroke();
      for (const pole of [p, q]) {
        ctx.beginPath();
        ctx.arc(pole.x, pole.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'winding':
    case 'gimbal': {
      const r = mark.size ?? 6, phase = now * (mark.size === 8 ? -3 : 1.8);
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r + i * 2, r * .55, phase + i * Math.PI / 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (mark.size === 8) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'imprint':
      for (let i = 0; i < (mark.size ?? 1); i++) {
        ctx.beginPath();
        ctx.arc(p.x,p.y,3 + i * 3,Math.PI * 1.05,Math.PI * 1.95);
        ctx.stroke();
      }
      return true;
    case 'spark': {
      const size = 5 + Math.sin(now * 14) * 1.1;
      ctx.moveTo(p.x, p.y - size);
      ctx.lineTo(p.x + 3, p.y);
      ctx.lineTo(p.x, p.y + size);
      ctx.lineTo(p.x - 3, p.y);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p.x - 5, p.y + 2);
      ctx.lineTo(p.x, p.y - 1);
      ctx.lineTo(p.x + 5, p.y - 2);
      ctx.stroke();
      return true;
    }
    case 'coil':
      for (let i = 0; i < 3; i++) {
        const a = now * 5 + i * Math.PI * 2 / 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, mark.size!, a, a + .85);
        ctx.stroke();
      }
      return true;
    default: return false;
  }
}
