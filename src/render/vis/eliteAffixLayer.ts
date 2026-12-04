// ---------------------------------------------------------------------------
// ELITE AFFIX WORLD VISUALS — "Show, Don't Tell" geometry for Rare & Empowered
// mechanics. Every drawn radius, inner safe-eye, beam, dome, shrine, and parry
// arc matches the exact host-tested geometry in engine/eliteAffixes.ts.
// ---------------------------------------------------------------------------

import type { EliteAffixVisual } from '../../engine/eliteAffixes';

import { drawEliteHalo, drawEliteRim } from './eliteSignatures';
import { drawSkillMark } from './skillBurstVoice';
import { drawBeastPrint } from './beastTracks';
import { VIS_CFG } from './visConfig';
import { shade } from './color';

/** Show the entire swept hit area from the first beat. The moving edge
 * measures the host's wind-up even when time slows or the caster is held. */
function drawRushLane(ctx: CanvasRenderingContext2D, x: number, y: number,
  bx: number, by: number, radius: number, progress: number, color: string): void {
  if (radius <= 0) return;
  const length = Math.hypot(bx - x, by - y);
  const span = length + 2 * radius;
  const filled = span * Math.max(0, Math.min(1, progress));
  const front = filled - radius;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(by - y, bx - x));
  ctx.beginPath();
  ctx.roundRect(-radius, -radius, span, radius * 2, radius);
  ctx.globalAlpha = .12;
  ctx.fill();
  ctx.globalAlpha = .8;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.clip();
  ctx.globalAlpha = .31;
  ctx.fillRect(-radius, -radius, filled, 2 * radius);
  const art = VIS_CFG.rushTracks;
  const stride = Math.max(art.minStride, radius * art.strideRadius), size = Math.min(art.maxSize, radius * art.sizeRadius);
  const pressed = shade(color,.62);
  for (let i = 0, at = Math.min(stride / 2, length / 2); at <= length; i++, at += stride) {
    const side = i % 2 ? 1 : -1;
    ctx.globalAlpha = at <= front ? art.pressedAlpha : art.previewAlpha;
    ctx.fillStyle = at <= front ? pressed : color;
    drawBeastPrint(ctx, at, side * radius * art.offsetRadius, side * .08, size);
  }
  ctx.globalAlpha = .96;
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = shade(color,.84);
  ctx.beginPath();
  ctx.moveTo(front, -radius);
  ctx.lineTo(front, radius);
  ctx.stroke();
  ctx.restore();
}

export interface AffixLayerVisibility {
  pointVisible(x: number, y: number, tier: number): boolean;
  actorAlpha?(actorId: number | undefined, x: number, y: number, tier?: number): number;
  view?: { x: number; y: number; w: number; h: number };
}

function rowInView(
  x: number, y: number, bx: number | undefined, by: number | undefined, pad: number,
  view?: { x: number; y: number; w: number; h: number },
): boolean {
  if (!view) return true;
  const minX = Math.min(x, bx ?? x) - pad, maxX = Math.max(x, bx ?? x) + pad;
  const minY = Math.min(y, by ?? y) - pad, maxY = Math.max(y, by ?? y) + pad;
  return maxX >= view.x && minX <= view.x + view.w && maxY >= view.y && minY <= view.y + view.h;
}

export function drawEliteAffixEffects(
  ctx: CanvasRenderingContext2D,
  rows: readonly EliteAffixVisual[],
  time: number,
  vis?: AffixLayerVisibility,
): void {
  if (!rows.length) return;
  ctx.save();
  ctx.lineCap = 'round';

  for (const row of rows) {
    if (vis) {
      const visA = vis.pointVisible(row.x, row.y, row.tier);
      const visB = row.bx !== undefined && row.by !== undefined ? vis.pointVisible(row.bx, row.by, row.tier) : false;
      if (!visA && !visB) continue;
      if (!rowInView(row.x, row.y, row.bx, row.by, (row.radius ?? 48) + 48, vis.view)) continue;
    }
    const personal = row.kind === 'halo' || row.kind === 'dome' || row.kind === 'gaze' || row.actorId !== undefined;
    const bodyAlpha = personal && vis?.actorAlpha ? vis.actorAlpha(row.actorId, row.x, row.y, row.tier) : 1;
    if (bodyAlpha <= 0.02) continue;
    const alpha = (a: number): number => a * bodyAlpha;
    const p = row.progress ?? 0;
    ctx.strokeStyle = row.color;
    ctx.fillStyle = row.color;
    ctx.setLineDash([]);

    if (row.kind === 'dome') {
      const r = row.radius ?? 160;
      const isVeil = row.sub === 'veil';
      const isCrucible = row.sub === 'crucible';
      ctx.beginPath();
      ctx.arc(row.x, row.y, r, 0, Math.PI * 2);
      ctx.globalAlpha = alpha(isVeil ? 0.09 : isCrucible ? 0.05 : 0.07);
      ctx.fill();
      ctx.lineWidth = isCrucible ? 3 : 2;
      ctx.setLineDash(isVeil ? [10, 7] : isCrucible ? [] : [14, 6]);
      ctx.globalAlpha = alpha(0.52 + Math.sin(time * 2.8) * 0.1);
      ctx.stroke();
      ctx.setLineDash([]);
      if (bodyAlpha > 0.25) drawEliteRim(ctx, row.sub, row.x, row.y, r, 0, row.color, time % 1);
      if (row.sub === 'eye' && p > 0) {
        ctx.lineWidth = 3;
        ctx.globalAlpha = alpha(0.82);
        ctx.beginPath();
        ctx.arc(row.x, row.y, Math.max(14, r - 6), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p));
        ctx.stroke();
      }
      continue;
    }

    if (row.kind === 'shrine') {
      const r = row.radius ?? 85;
      const playerContest = row.sub === 'player';
      const tint = playerContest ? '#7ef7b8' : row.color;
      ctx.strokeStyle = tint;
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.arc(row.x, row.y, r, 0, Math.PI * 2);
      ctx.globalAlpha = 0.09 + p * 0.1;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.globalAlpha = 0.55;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(row.x, row.y, r - 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p));
      ctx.stroke();
      continue;
    }

    if (row.kind === 'ring') {
      const r = row.radius ?? 80;
      const inner = Math.min(r, Math.max(0, row.innerRadius ?? 0));
      ctx.save();
      // Clip the inward ripple and fuse arc to the hazard. Draw its source tether separately.
      if (row.bx !== undefined && row.by !== undefined) {
        ctx.globalAlpha = 0.32 + p * 0.28;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(row.bx, row.by);
        ctx.lineTo(row.x, row.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.arc(row.x, row.y, r, 0, Math.PI * 2);
      if (row.innerRadius) {
        ctx.moveTo(row.x + row.innerRadius, row.y);
        ctx.arc(row.x, row.y, row.innerRadius, 0, Math.PI * 2, true);
      }
      ctx.clip('evenodd');
      ctx.globalAlpha = 0.08 + p * 0.15;
      ctx.fill('evenodd');
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 5]);
      ctx.globalAlpha = 0.62 + p * 0.32;
      ctx.stroke();
      ctx.setLineDash([]);

      // Progress sweep or inward gravity ripple
      if (row.sub === 'gravitonPull') {
        const rippleR = inner + (r - inner) * (1 - p * 0.87);
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(row.x, row.y, rippleR, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(row.x, row.y, r - Math.min(5, (r - inner) * .25), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
        ctx.stroke();
      }
      drawEliteRim(ctx, row.sub, row.x, row.y, r, inner, row.color, p);
      ctx.restore();
      continue;
    }

    if (row.kind === 'line') {
      const bx = row.bx ?? row.x;
      const by = row.by ?? row.y;
      const w = row.width ?? 3;
      if (row.sub === 'rush') {
        drawRushLane(ctx, row.x, row.y, bx, by, w, p, row.color);
      } else {
        ctx.lineWidth = w + 3;
        ctx.globalAlpha = 0.18 + p * 0.22;
        ctx.beginPath();
        ctx.moveTo(row.x, row.y);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.setLineDash(row.sub === 'chrono' ? [5, 5] : []);
        ctx.globalAlpha = 0.75 + p * 0.25;
        ctx.beginPath();
        ctx.moveTo(row.x, row.y);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.setLineDash([]);
        if (row.sub === 'sniper') {
          ctx.beginPath();
          ctx.arc(bx, by, 16 * (1.15 - p * 0.45), 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      continue;
    }

    if (row.kind === 'beam') {
      const bx = row.bx ?? row.x;
      const by = row.by ?? row.y;
      ctx.lineWidth = (row.width ?? 3) * 2.2;
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.moveTo(row.x, row.y);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.lineWidth = row.width ?? 2.5;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.moveTo(row.x, row.y);
      ctx.lineTo(bx, by);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const phase = (time * 0.85 + i / 3) % 1;
        const t = row.sub === 'siphon' ? 1 - phase : phase;
        const mx = row.x + (bx - row.x) * t;
        const my = row.y + (by - row.y) * t;
        ctx.globalAlpha = 0.92;
        ctx.save(); ctx.translate(mx, my);
        ctx.rotate(Math.atan2(by - row.y, bx - row.x) + (row.sub === 'siphon' ? Math.PI : 0));
        ctx.lineWidth = 1.3;
        drawSkillMark(ctx, row.sub === 'siphon' ? 'blood' : row.sub === 'seal' ? 'runes' : 'shields', 4, phase);
        ctx.restore();
      }
      continue;
    }

    if (row.kind === 'spindle') {
      const bx = row.bx ?? row.x;
      const by = row.by ?? row.y;
      const w = row.width ?? 10;
      ctx.lineWidth = w * 2;
      ctx.globalAlpha = row.warning ? 0.1 + p * 0.1 : 0.36;
      ctx.beginPath();
      ctx.moveTo(row.x, row.y);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash(row.warning ? [7, 6] : []);
      ctx.lineWidth = row.warning ? 2 : 3.5;
      ctx.globalAlpha = row.warning ? 0.62 + p * 0.3 : 0.95;
      ctx.beginPath();
      ctx.moveTo(row.x, row.y);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(row.x, row.y, 6, 0, Math.PI * 2);
      ctx.stroke();
      continue;
    }

    if (row.kind === 'gaze') {
      const r = row.radius ?? 360;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 8]);
      ctx.globalAlpha = alpha(0.25 + p * 0.25);
      ctx.beginPath();
      ctx.arc(row.x, row.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Blazing eye sigil above caster
      const ey = row.y - 26;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = alpha(0.65 + p * 0.35);
      ctx.beginPath();
      ctx.ellipse(row.x, ey, 14, 7 * (0.4 + p * 0.6), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(row.x, ey, 3.5, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }

    if (row.kind === 'orb') {
      const r = row.radius ?? 80;
      ctx.beginPath();
      ctx.arc(row.x, row.y, r, 0, Math.PI * 2);
      ctx.globalAlpha = 0.07 + p * 0.12;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.globalAlpha = 0.6 + p * 0.35;
      ctx.stroke();
      ctx.setLineDash([]);
      continue;
    }

    if (row.kind === 'halo') {
      const r = row.radius ?? 24;
      ctx.save();
      ctx.globalAlpha = alpha(0.9);
      if (row.sub === 'thorn' && row.angle !== undefined) {
        // Directional 130° thorn_vent fan matching host cone (angleDiff <= PI*0.36)
        const halfArc = Math.PI * 0.36;
        ctx.beginPath();
        ctx.moveTo(row.x, row.y);
        ctx.arc(row.x, row.y, r, row.angle - halfArc, row.angle + halfArc);
        ctx.closePath();
        ctx.globalAlpha = alpha(0.12 + p * 0.18);
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 4]);
        ctx.globalAlpha = alpha(0.68 + p * 0.3);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(row.x, row.y, Math.max(12, r * p), row.angle - halfArc, row.angle + halfArc);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      if (drawEliteHalo(ctx, row.sub, row.x, row.y, r, row.color, p, time)) {
        ctx.restore();
        continue;
      }
      if (row.sub === 'parry' && row.angle !== undefined) {
        ctx.lineWidth = 4.5;
        ctx.globalAlpha = alpha(0.9);
        ctx.beginPath();
        ctx.arc(row.x, row.y, r, row.angle - Math.PI * 0.52, row.angle + Math.PI * 0.52);
        ctx.stroke();
      } else if (row.sub === 'spines' || row.sub === 'thorn') {
        ctx.lineWidth = 2;
        ctx.globalAlpha = alpha(row.sub === 'thorn' ? 0.95 : 0.65);
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6 + time * 0.6;
          ctx.beginPath();
          ctx.moveTo(row.x + Math.cos(a) * (r - 3), row.y + Math.sin(a) * (r - 3));
          ctx.lineTo(row.x + Math.cos(a) * (r + 5), row.y + Math.sin(a) * (r + 5));
          ctx.stroke();
        }
      } else {
        ctx.lineWidth = row.sub === 'ward' || row.sub === 'armed' ? 3 : 2.2;
        ctx.setLineDash(row.sub === 'sunder' ? [5, 4] : row.sub === 'armed' ? [7, 4] : []);
        ctx.globalAlpha = alpha(0.58 + Math.sin(time * 5) * 0.16);
        ctx.beginPath();
        ctx.arc(row.x, row.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
  }

  ctx.restore();
}
