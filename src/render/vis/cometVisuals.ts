import type { Actor } from '../../engine/actor';
import type { World } from '../../engine/world';
import { FOURTH_WALL_CFG } from '../../engine/fourthwall';
import { drawEdgeOverlay } from './overlays';
import { shade, withAlpha } from './color';

const TAU = Math.PI * 2;

function cometCharge(a: Actor): number {
  const b = a.caromRun?.bounces ?? 0;
  return Math.max(0, Math.min(1, b / Math.max(1, FOURTH_WALL_CFG.carom.maxBounceStacks)));
}

function bankKick(a: Actor, time: number): number {
  const dt = a.caromRun ? time - a.caromRun.lastBankAt : 99;
  return dt >= 0 && dt < 0.16 ? 1 - dt / 0.16 : 0;
}

/**
 * Velocity-aligned comet aura & immediate blazing tail plume drawn BENEATH
 * the caroming actor so the hero visually becomes a living shooting star.
 */
export function drawCometBodyUnder(
  ctx: CanvasRenderingContext2D, a: Actor, color: string, time: number,
): void {
  const r = a.radius;
  if (!(r > 0) || !Number.isFinite(r + time)) return;
  const dir = a.caromRun?.dir ?? a.facing;
  const charge = cometCharge(a);
  const kick = bankKick(a, time);
  const tailLen = r * (3.6 + charge * 2.2 + kick * 0.9);
  const coreCol = shade(color, 0.75);
  const deepCol = shade(color, -0.35);

  ctx.save();
  ctx.rotate(dir);

  // Outer astral wake plume
  const outerG = ctx.createLinearGradient(r * 0.6, 0, -tailLen, 0);
  outerG.addColorStop(0, withAlpha(color, 0.52 + charge * 0.2));
  outerG.addColorStop(0.45, withAlpha(deepCol, 0.34 + charge * 0.14));
  outerG.addColorStop(1, withAlpha(deepCol, 0));
  ctx.fillStyle = outerG;
  ctx.beginPath();
  ctx.moveTo(r * 0.75, 0);
  ctx.quadraticCurveTo(0, -r * (1.25 + charge * 0.28), -tailLen, -r * 0.22);
  ctx.lineTo(-tailLen * 0.88, 0);
  ctx.lineTo(-tailLen, r * 0.22);
  ctx.quadraticCurveTo(0, r * (1.25 + charge * 0.28), r * 0.75, 0);
  ctx.closePath();
  ctx.fill();

  // Inner incandescent white-hot comet core streak
  const innerLen = tailLen * 0.68;
  const innerG = ctx.createLinearGradient(r * 0.85, 0, -innerLen, 0);
  innerG.addColorStop(0, withAlpha(coreCol, 0.82 + kick * 0.18));
  innerG.addColorStop(0.5, withAlpha(color, 0.45 + charge * 0.2));
  innerG.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = innerG;
  ctx.beginPath();
  ctx.moveTo(r * 0.9, 0);
  ctx.quadraticCurveTo(r * 0.1, -r * (0.68 + kick * 0.18), -innerLen, 0);
  ctx.quadraticCurveTo(r * 0.1, r * (0.68 + kick * 0.18), r * 0.9, 0);
  ctx.closePath();
  ctx.fill();

  // Soft velocity-stretched corona halo
  const haloR = r * (1.85 + charge * 0.45 + kick * 0.35);
  const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, haloR);
  halo.addColorStop(0, withAlpha(coreCol, 0.42 + charge * 0.16));
  halo.addColorStop(0.55, withAlpha(color, 0.2 + charge * 0.1));
  halo.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.ellipse(0, 0, haloR * 1.15, haloR * 0.88, 0, 0, TAU);
  ctx.fill();

  ctx.restore();
}

/**
 * Leading Mach bow-shockwave, spinning astral cage rings, and starlight glints
 * drawn OVER the caroming actor so high-speed ping-ponging reads unmistakably.
 */
export function drawCometBodyOver(
  ctx: CanvasRenderingContext2D, a: Actor, color: string, time: number,
): void {
  const r = a.radius;
  if (!(r > 0) || !Number.isFinite(r + time)) return;
  const dir = a.caromRun?.dir ?? a.facing;
  const charge = cometCharge(a);
  const kick = bankKick(a, time);
  const bright = shade(color, 0.82);

  ctx.save();
  ctx.rotate(dir);

  // Leading parabolic Mach bow-shock crescent
  const bowX = r * (1.15 + charge * 0.22 + kick * 0.25);
  const wingX = -r * (0.85 + charge * 0.35);
  const wingY = r * (1.35 + charge * 0.3);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer plasma bow
  ctx.strokeStyle = withAlpha(color, 0.72 + charge * 0.24);
  ctx.lineWidth = 4.2 + charge * 1.8;
  ctx.beginPath();
  ctx.moveTo(wingX, -wingY);
  ctx.quadraticCurveTo(bowX * 1.12, -wingY * 0.42, bowX, 0);
  ctx.quadraticCurveTo(bowX * 1.12, wingY * 0.42, wingX, wingY);
  ctx.stroke();

  // Razor-bright white-hot bow core
  ctx.strokeStyle = withAlpha(bright, 0.92);
  ctx.lineWidth = 1.8 + kick * 1.2;
  ctx.beginPath();
  ctx.moveTo(wingX * 0.6, -wingY * 0.76);
  ctx.quadraticCurveTo(bowX * 1.06, -wingY * 0.32, bowX * 1.04, 0);
  ctx.quadraticCurveTo(bowX * 1.06, wingY * 0.32, wingX * 0.6, wingY * 0.76);
  ctx.stroke();

  // Counter-rotating astral cage orbit rings around the comet core
  const spin = time * (6 + charge * 7);
  for (let i = 0; i < 2; i++) {
    ctx.save();
    ctx.rotate((i === 0 ? 1 : -1.25) * spin + i * 1.1);
    ctx.strokeStyle = withAlpha(i === 0 ? bright : color, 0.45 + charge * 0.32);
    ctx.lineWidth = i === 0 ? 1.5 : 1.2;
    const rx = r * (1.28 + i * 0.22 + charge * 0.14);
    const ry = r * (0.68 + i * 0.14);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, -0.9, 1.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, Math.PI - 0.9, Math.PI + 1.3);
    ctx.stroke();
    ctx.restore();
  }

  // Trailing starlight sparks shearing off the bow
  const sparkCount = 4 + Math.round(charge * 4);
  ctx.fillStyle = withAlpha(bright, 0.85);
  for (let i = 0; i < sparkCount; i++) {
    const phase = (time * (7 + i * 1.3) + i * 0.37) % 1;
    const sx = bowX * 0.5 - phase * r * (3.2 + charge * 1.4);
    const side = i % 2 === 0 ? 1 : -1;
    const sy = side * (r * 0.45 + phase * r * (0.75 + (i % 3) * 0.2));
    const sr = Math.max(0.9, (1 - phase) * (2.3 + charge * 1.1));
    ctx.globalAlpha = (1 - phase) * 0.85;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * THE LIVING FRAME CAGE (the fourth wall — 'framecage' screen fx):
 * Seals the viewport edge in luminous astral rails with corner lock-brackets
 * that intensify as ricochets escalate, plus localized shockwave ripples
 * racing along whichever edge the comet just slammed into.
 */
export function drawFrameCageOverlay(
  ctx: CanvasRenderingContext2D, w: number, h: number, t: number,
  world: World, camX: number, camY: number, zoom: number,
): void {
  // Read escalation charge from any local caroming hero.
  let maxBounces = 0;
  for (const hero of world.couchHeroes()) {
    if (hero.caromRun && hero.caromRun.bounces > maxBounces) maxBounces = hero.caromRun.bounces;
  }
  const charge = Math.min(1, maxBounces / Math.max(1, FOURTH_WALL_CFG.carom.maxBounceStacks));
  const pulse = 0.78 + 0.22 * Math.sin(t * (5 + charge * 5));

  // 1. Soft cached glass-edge wash
  drawEdgeOverlay(ctx, w, h, {
    key: 'framecage', innerFrac: 0.88,
    stops: [
      [0, 'rgba(138,208,232,0)'],
      [0.82, 'rgba(138,208,232,0.12)'],
      [1, 'rgba(175,235,255,0.62)'],
    ],
  }, (0.62 + charge * 0.28) * pulse);

  ctx.save();

  // 2. Crisp luminous astral pinball rails & corner lock-brackets
  const inset = 5;
  const railAlpha = (0.38 + charge * 0.34) * (0.85 + 0.15 * pulse);
  ctx.strokeStyle = `rgba(170,234,255,${railAlpha.toFixed(3)})`;
  ctx.lineWidth = 2 + charge * 1.5;
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);

  // Inner hairline seal
  ctx.strokeStyle = `rgba(230,248,255,${(railAlpha * 0.65).toFixed(3)})`;
  ctx.lineWidth = 1;
  ctx.strokeRect(inset + 4, inset + 4, w - (inset + 4) * 2, h - (inset + 4) * 2);

  // Glowing corner lock-brackets
  const bLen = Math.min(46, Math.min(w, h) * 0.08);
  ctx.strokeStyle = `rgba(220,248,255,${(0.65 + charge * 0.3).toFixed(3)})`;
  ctx.lineWidth = 3 + charge * 1.2;
  ctx.lineCap = 'square';
  const corners: [number, number, number, number][] = [
    [inset, inset, 1, 1],
    [w - inset, inset, -1, 1],
    [inset, h - inset, 1, -1],
    [w - inset, h - inset, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + sy * bLen);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + sx * bLen, cy);
    ctx.stroke();
  }

  // 3. Reactive wall impact ripples where the comet slammed into the frame
  const cueLife = FOURTH_WALL_CFG.carom.bankCueLife;
  const cues = world.frameBankCues;
  if (cues.length && zoom > 0) {
    // Prune expired cues lazily while drawing
    let write = 0;
    for (let i = 0; i < cues.length; i++) {
      const c = cues[i];
      const age = world.time - c.at;
      if (age < 0 || age > cueLife) continue;
      cues[write++] = c;
      const k = 1 - age / cueLife; // 1 → 0
      const p = 1 - k; // 0 → 1 expansion
      const sx = Math.max(0, Math.min(w, (c.x - camX) * zoom));
      const sy = Math.max(0, Math.min(h, (c.y - camY) * zoom));
      const span = (110 + Math.min(5, c.bounces) * 24) * (0.35 + p * 1.15);
      const flareCol = shade(c.color, 0.72);

      for (const edge of c.edges) {
        const horiz = edge === 'T' || edge === 'B';
        const ex = edge === 'L' ? inset : edge === 'R' ? w - inset : sx;
        const ey = edge === 'T' ? inset : edge === 'B' ? h - inset : sy;

        // Traveling luminous wall shockwave along the struck edge
        const g = horiz
          ? ctx.createLinearGradient(ex - span, ey, ex + span, ey)
          : ctx.createLinearGradient(ex, ey - span, ex, ey + span);
        g.addColorStop(0, withAlpha(c.color, 0));
        g.addColorStop(0.28, withAlpha(c.color, k * 0.72));
        g.addColorStop(0.5, withAlpha(flareCol, k * 0.98));
        g.addColorStop(0.72, withAlpha(c.color, k * 0.72));
        g.addColorStop(1, withAlpha(c.color, 0));

        ctx.strokeStyle = g;
        ctx.lineWidth = 4 + k * 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (horiz) {
          ctx.moveTo(Math.max(inset, ex - span), ey);
          ctx.lineTo(Math.min(w - inset, ex + span), ey);
        } else {
          ctx.moveTo(ex, Math.max(inset, ey - span));
          ctx.lineTo(ex, Math.min(h - inset, ey + span));
        }
        ctx.stroke();

        // Point-of-impact starburst halo on the cage wall
        const haloR = (26 + p * 42);
        const rg = ctx.createRadialGradient(ex, ey, 2, ex, ey, haloR);
        rg.addColorStop(0, withAlpha('#ffffff', k * 0.92));
        rg.addColorStop(0.4, withAlpha(c.color, k * 0.55));
        rg.addColorStop(1, withAlpha(c.color, 0));
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(ex, ey, haloR, 0, TAU);
        ctx.fill();
      }
    }
    cues.length = write;
  }

  ctx.restore();
}
