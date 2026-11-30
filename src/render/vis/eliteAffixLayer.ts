// ---------------------------------------------------------------------------
// ELITE AFFIX WORLD VISUALS — "Show, Don't Tell" geometry for Rare & Empowered
// mechanics. Every drawn radius, inner safe-eye, beam, dome, shrine, and parry
// arc matches the exact host-tested geometry in engine/eliteAffixes.ts.
// ---------------------------------------------------------------------------

import type { EliteAffixVisual } from '../../engine/eliteAffixes';

export function drawEliteAffixEffects(
  ctx: CanvasRenderingContext2D,
  rows: readonly EliteAffixVisual[],
  time: number,
): void {
  if (!rows.length) return;
  ctx.save();
  ctx.lineCap = 'round';

  for (const row of rows) {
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
      ctx.globalAlpha = isVeil ? 0.09 : isCrucible ? 0.05 : 0.07;
      ctx.fill();
      ctx.lineWidth = isCrucible ? 3 : 2;
      ctx.setLineDash(isVeil ? [10, 7] : isCrucible ? [] : [14, 6]);
      ctx.globalAlpha = 0.52 + Math.sin(time * 2.8) * 0.1;
      ctx.stroke();
      ctx.setLineDash([]);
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
      ctx.globalAlpha = 0.08 + p * 0.15;
      ctx.fill('evenodd');
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 5]);
      ctx.globalAlpha = 0.62 + p * 0.32;
      ctx.stroke();
      ctx.setLineDash([]);

      // Progress sweep or inward gravity ripple
      if (row.sub === 'gravitonPull') {
        const rippleR = r * (1 - p * 0.65);
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(row.x, row.y, rippleR, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(row.x, row.y, Math.min(24, r * 0.35), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
        ctx.stroke();
      }
      continue;
    }

    if (row.kind === 'line') {
      const bx = row.bx ?? row.x;
      const by = row.by ?? row.y;
      const w = row.width ?? 3;
      if (row.sub === 'rush') {
        ctx.lineWidth = w * 2;
        ctx.globalAlpha = 0.11 + p * 0.14;
        ctx.beginPath();
        ctx.moveTo(row.x, row.y);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.lineWidth = 2.5;
        ctx.setLineDash([9, 6]);
        ctx.globalAlpha = 0.72 + p * 0.25;
        ctx.beginPath();
        ctx.moveTo(row.x, row.y);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.setLineDash([]);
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
        const t = (time * 0.85 + i / 3) % 1;
        const mx = row.x + (bx - row.x) * t;
        const my = row.y + (by - row.y) * t;
        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.arc(mx, my, 3, 0, Math.PI * 2);
        ctx.fill();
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
      ctx.globalAlpha = 0.25 + p * 0.25;
      ctx.beginPath();
      ctx.arc(row.x, row.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Blazing eye sigil above caster
      const ey = row.y - 26;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.65 + p * 0.35;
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
      if (row.sub === 'parry' && row.angle !== undefined) {
        ctx.lineWidth = 4.5;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(row.x, row.y, r, row.angle - Math.PI * 0.52, row.angle + Math.PI * 0.52);
        ctx.stroke();
      } else if (row.sub === 'spines' || row.sub === 'thorn') {
        ctx.lineWidth = 2;
        ctx.globalAlpha = row.sub === 'thorn' ? 0.95 : 0.65;
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6 + time * 0.6;
          ctx.beginPath();
          ctx.moveTo(row.x + Math.cos(a) * (r - 3), row.y + Math.sin(a) * (r - 3));
          ctx.lineTo(row.x + Math.cos(a) * (r + 5), row.y + Math.sin(a) * (r + 5));
          ctx.stroke();
        }
      } else {
        ctx.lineWidth = row.sub === 'ward' || row.sub === 'armed' ? 3 : 2.2;
        ctx.setLineDash(row.sub === 'sunder' ? [5, 4] : []);
        ctx.globalAlpha = 0.58 + Math.sin(time * 5) * 0.16;
        ctx.beginPath();
        ctx.arc(row.x, row.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  ctx.restore();
}
