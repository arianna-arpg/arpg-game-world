import { reliefOf, type SkillRelief } from '../../data/skillReliefs';
import { shade } from './color';
import { fillStencil, stencil, strokeStencil } from './skillStencil';

/** Only the inset catches light. Shell contrast survives low saturation
 * and the caller controls fade, orientation, and any area clipping. */
export function drawRelief(ctx: CanvasRenderingContext2D, id: SkillRelief, radius: number,
  color: string, phase: number, accent?: string): void {
  if (!(radius > 0)) return;
  const art = reliefOf(id);
  ctx.save();
  if (art.pivot) ctx.rotate(art.pivot * Math.sin(phase * 2 * Math.PI));
  ctx.scale(radius / 12, radius / 12);
  ctx.translate(-12, -12);
  const shell = stencil(ctx, art.shell);
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.strokeStyle = '#0d131e'; ctx.lineWidth = 2 + Math.min(2, 18 / radius); strokeStencil(ctx, shell);
  ctx.fillStyle = shade(color, -.63); fillStencil(ctx, shell,'evenodd');
  ctx.fillStyle = shade(color, -.12); fillStencil(ctx, stencil(ctx, art.bevel));
  ctx.strokeStyle = color; ctx.lineWidth = radius < 10 ? 1.65 : 1.18; strokeStencil(ctx, shell ?? stencil(ctx, art.shell));
  if (radius >= 9) {
    ctx.strokeStyle = shade(color, .55); ctx.lineWidth = .98; strokeStencil(ctx, stencil(ctx, art.etch));
  }
  if (art.jewel) {
    const gem = stencil(ctx, art.jewel);
    ctx.lineWidth = .95; ctx.strokeStyle = shade(color,-.76); strokeStencil(ctx, gem);
    ctx.fillStyle = accent ?? shade(color,.82);
    ctx.globalAlpha *= .81 - .19 * Math.cos(phase * 2 * Math.PI);
    fillStencil(ctx, gem);
  }
  ctx.restore();
}
