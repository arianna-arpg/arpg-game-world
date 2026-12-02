import type { BurstMotif } from '../../data/skillVisuals';
import { shade } from './color';
import { drawSkillMark } from './skillBurstVoice';

const TAU = Math.PI * 2;

/** Marks sit inside the tested band. The centre stays available for bodies and other warnings. */
const ringMaterials: Readonly<Partial<Record<string, BurstMotif>>> = {
  mortar: 'flame', ring: 'shields', artillery: 'cracks', echoCast: 'chimes', martyr: 'souls',
  hoarfrost: 'ice', crushing: 'teeth', doom: 'runes', rewind: 'chimes', blink: 'souls',
  eclipseSolar: 'rays', eclipseLunar: 'arcs', gravitonPull: 'arcs', gravitonSlam: 'cracks',
  veil: 'souls', crucible: 'flame', dome: 'shields',
};

export function drawEliteRim(ctx: CanvasRenderingContext2D, sub: string | undefined, x: number,
  y: number, r: number, inner: number, color: string, progress: number): void {
  const motif = ringMaterials[sub ?? ''];
  const size = Math.min(7, r * .12, (r - inner) * .18);
  if (!motif || size < 1) return;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = color; ctx.strokeStyle = shade(color, .62); ctx.lineWidth = 1.35;
  for (let i = 0; i < 6; i++) {
    ctx.save(); ctx.rotate(i * TAU / 6);
    ctx.translate(r - size * 2.4, 0); ctx.rotate(sub === 'gravitonPull' ? Math.PI : 0);
    drawSkillMark(ctx, motif, size, progress); ctx.restore();
  }
  ctx.restore();
}

const haloMaterials: Readonly<Partial<Record<string, BurstMotif>>> = {
  hot: 'flame', cool: 'ice', solar: 'rays', lunar: 'arcs', souls: 'souls',
  ward: 'shields', armed: 'sparks', sunder: 'blades',
};

export function drawEliteHalo(ctx: CanvasRenderingContext2D, sub: string | undefined,
  x: number, y: number, r: number, color: string, progress: number, time: number): boolean {
  const motif = haloMaterials[sub ?? ''];
  if (!motif) return false;
  const count = sub === 'souls' ? Math.min(6, Math.round(progress * 6)) : sub === 'lunar' ? 2 : 4;
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color;
  ctx.strokeStyle = shade(color, .48); ctx.lineWidth = 1.5;
  const size = Math.min(5.5, r * .17);
  for (let i = 0; i < count; i++) {
    ctx.save(); ctx.rotate(time * (sub === 'cool' ? -.32 : .32) + i * TAU / count);
    ctx.beginPath(); ctx.arc(0, 0, r, -.32, .32); ctx.stroke();
    ctx.translate(r, 0); drawSkillMark(ctx, motif, size, .5 + .5 * Math.sin(time * 2 + i)); ctx.restore();
  }
  ctx.restore(); return true;
}
