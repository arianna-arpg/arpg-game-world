import type { Actor } from '../../engine/actor';
import type { MagicPackVisual } from '../../engine/magicPackMechanics';
import { MAGIC_PACK_CFG, MAGIC_PACKS } from '../../data/magicPacks';

/** Both warning and hurt surfaces are host geometry. Cosmetic flow never
 * changes the tested width, endpoints, angle or timing. */
export function drawMagicPackEffects(ctx: CanvasRenderingContext2D, rows: readonly MagicPackVisual[], time: number): void {
  ctx.save(); ctx.lineCap = 'round';
  const circles = new Set<string>();
  for (const row of rows) {
    ctx.strokeStyle = ctx.fillStyle = row.color;
    ctx.setLineDash([]);
    if (row.kind === 'sigil') {
      const r = row.radius ?? 75;
      const isLantern = row.sub === 'lantern';
      ctx.beginPath();
      ctx.arc(row.ax, row.ay, r, 0, Math.PI * 2);
      ctx.globalAlpha = isLantern ? 0.08 : 0.09 + row.progress * 0.1;
      ctx.fill();
      ctx.lineWidth = isLantern ? 2.2 : 2;
      ctx.setLineDash(isLantern ? [10, 5] : [7, 5]);
      ctx.globalAlpha = isLantern ? 0.62 : 0.55;
      ctx.stroke();
      ctx.setLineDash([]);
      if (!isLantern) {
        ctx.lineWidth = 3.5;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(row.ax, row.ay, r - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, row.progress));
        ctx.stroke();
      }
      continue;
    }
    if (row.kind === 'pod') {
      const r = row.radius ?? 28;
      if (row.sub === 'soulTravel' || row.sub === 'shadowReturn') {
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(row.ax, row.ay);
        ctx.lineTo(row.bx, row.by);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.arc(row.ax, row.ay, r, 0, Math.PI * 2);
      ctx.globalAlpha = 0.1 + row.progress * 0.14;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.globalAlpha = 0.72 + row.progress * 0.25;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(row.ax, row.ay, 6, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    if (row.kind === 'halo') {
      const r = row.radius ?? 24;
      ctx.lineWidth = row.sub === 'bell' ? 3.5 : 2.2;
      ctx.globalAlpha = row.sub === 'bell' ? 0.88 : 0.72;
      ctx.beginPath();
      ctx.arc(row.ax, row.ay, r, 0, Math.PI * 2);
      ctx.stroke();
      if (row.sub === 'plus' || row.sub === 'minus') {
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(row.ax - 4, row.ay - r - 6);
        ctx.lineTo(row.ax + 4, row.ay - r - 6);
        if (row.sub === 'plus') {
          ctx.moveTo(row.ax, row.ay - r - 10);
          ctx.lineTo(row.ax, row.ay - r - 2);
        }
        ctx.stroke();
      }
      continue;
    }
    if (row.kind === 'burst' || row.kind === 'ritual') {
      if (row.warning && row.sourceX !== undefined && row.sourceY !== undefined) {
        ctx.globalAlpha = 0.35 + row.progress * 0.3; ctx.lineWidth = 1.5; ctx.setLineDash([3, 6]);
        ctx.beginPath(); ctx.moveTo(row.sourceX, row.sourceY); ctx.lineTo(row.ax, row.ay); ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(row.sourceX, row.sourceY, 22, -Math.PI / 2, -Math.PI / 2 + row.progress * Math.PI * 2); ctx.stroke();
      }
      ctx.beginPath();
      if (row.kind === 'burst') {
        ctx.arc(row.ax, row.ay, row.radius!, 0, Math.PI * 2);
        if (row.innerRadius) { ctx.moveTo(row.ax + row.innerRadius, row.ay); ctx.arc(row.ax, row.ay, row.innerRadius, 0, Math.PI * 2, true); }
      } else if (row.points?.length === 3) {
        ctx.moveTo(row.points[0].x, row.points[0].y);
        for (const p of row.points.slice(1)) ctx.lineTo(p.x, p.y);
        ctx.closePath();
      }
      ctx.globalAlpha = row.warning ? 0.08 + row.progress * 0.14 : 0.48 * (1 - row.progress);
      ctx.fill('evenodd');
      ctx.lineWidth = row.warning ? 2 : 4; ctx.setLineDash(row.warning ? [8, 5] : []);
      ctx.globalAlpha = row.warning ? 0.65 + row.progress * 0.3 : 1 - row.progress * 0.65; ctx.stroke();
      ctx.setLineDash([]); ctx.lineWidth = 3;
      for (const p of row.points ?? [{ x: row.ax, y: row.ay }]) {
        ctx.beginPath(); ctx.arc(p.x, p.y, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (row.warning ? row.progress : 1)); ctx.stroke();
      }
      continue;
    }
    if (row.kind === 'mend') {
      ctx.lineWidth = row.warning ? 2 : 5; ctx.globalAlpha = row.warning ? 0.7 : 1 - row.progress;
      ctx.setLineDash(row.warning ? [6, 4] : []);
      ctx.beginPath(); ctx.moveTo(row.ax, row.ay); ctx.lineTo(row.bx, row.by); ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 3; i++) {
        const t = (time * 0.7 + i / 3) % 1;
        ctx.beginPath(); ctx.arc(row.ax + (row.bx - row.ax) * t, row.ay + (row.by - row.ay) * t, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(row.ax, row.ay, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (row.warning ? row.progress : 1)); ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(row.bx - 6, row.by - 34); ctx.lineTo(row.bx + 6, row.by - 34);
      ctx.moveTo(row.bx, row.by - 40); ctx.lineTo(row.bx, row.by - 28); ctx.stroke();
      continue;
    }
    if (row.kind === 'siphon') {
      ctx.globalAlpha = 0.4; ctx.lineWidth = row.width;
      ctx.beginPath(); ctx.moveTo(row.ax, row.ay); ctx.lineTo(row.bx, row.by); ctx.stroke();
      ctx.globalAlpha = 0.95;
      for (let i = 0; i < 3; i++) {
        const t = (time * 0.8 + i / 3) % 1;
        ctx.beginPath(); ctx.arc(row.ax + (row.bx - row.ax) * t, row.ay + (row.by - row.ay) * t, 3, 0, Math.PI * 2); ctx.fill();
      }
      continue;
    }
    if (row.kind === 'grave' && row.radius !== undefined) {
      const key = `${row.pack}:${row.cx}:${row.cy}`;
      if (!circles.has(key)) {
        circles.add(key); ctx.globalAlpha = row.warning ? 0.22 : 0.13;
        ctx.lineWidth = 1.5; ctx.setLineDash(row.warning ? [5, 6] : []);
        ctx.beginPath(); ctx.arc(row.cx!, row.cy!, row.radius, 0, Math.PI * 2); ctx.stroke();
        // A fixed hub remains visible between rotating spokes.
        ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(row.cx!, row.cy!, 5, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.setLineDash([]); ctx.lineWidth = row.width * 2;
    ctx.globalAlpha = row.warning ? 0.12 + row.progress * 0.12 : 0.48;
    ctx.beginPath(); ctx.moveTo(row.ax, row.ay); ctx.lineTo(row.bx, row.by); ctx.stroke();
    ctx.setLineDash(row.warning ? [7, 6] : []);
    ctx.lineWidth = row.warning ? 2 : 3.5; ctx.globalAlpha = row.warning ? 0.65 + row.progress * 0.3 : 1;
    ctx.stroke();
    if (row.kind === 'beam' && row.warning) for (const [x, y] of [[row.ax, row.ay], [row.bx, row.by]]) {
      ctx.setLineDash([]); ctx.beginPath(); ctx.arc(x, y, 16 + 12 * (1 - row.progress), 0, Math.PI * 2 * row.progress); ctx.stroke();
    }
  }
  ctx.restore();
}

/** Drawn around the body's local origin, in the same transform as its rarity
 * ring. A broken gold ring is a weak point; a closed blue ring is protection.
 * Siphon recipients instead wear an inward-pointing amber crown. */
export function drawMagicPackRole(ctx: CanvasRenderingContext2D, a: Actor, time: number): void {
  const def = a.magicPack && MAGIC_PACKS[a.magicPack.mechanic];
  if (def?.strideTell && a.magicPackPower > 0) {
    ctx.save(); ctx.strokeStyle = def.color; ctx.lineWidth = 2.5;
    // Trailing chevrons light only while the actual isolation rule is active.
    for (let i = 0; i < 3; i++) {
      const r = a.radius + 8 + i * 7 + (time * 18) % 7;
      ctx.globalAlpha = (1 - i / 3) * 0.7;
      ctx.beginPath();
      for (const [j, [angle, length]] of [[a.facing + Math.PI - 0.35, r + 5], [a.facing + Math.PI, r], [a.facing + Math.PI + 0.35, r + 5]].entries()) {
        const x = Math.cos(angle) * length, y = Math.sin(angle) * length;
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  if (!def?.bearer || (!a.magicPackRole && !a.magicPackPending)) return;
  const cfg = MAGIC_PACK_CFG.roleTell, r = a.radius + cfg.radius;
  ctx.save(); ctx.lineWidth = cfg.width; ctx.lineCap = 'round';
  const siphon = !!def.bearer.siphonRadius;
  if (a.magicPackRole === 'bearer') {
    ctx.strokeStyle = def.bearer.color;
    ctx.globalAlpha = 0.85 + Math.sin(time * 5) * 0.15;
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2;
      ctx.beginPath(); ctx.arc(0, 0, r, angle + 0.15, angle + Math.PI / 2 - 0.35); ctx.stroke();
      // The notch points IN to the exposed body / empowered siphoner.
      ctx.beginPath(); ctx.moveTo(Math.cos(angle) * (r + 6), Math.sin(angle) * (r + 6));
      ctx.lineTo(Math.cos(angle + 0.18) * r, Math.sin(angle + 0.18) * r);
      ctx.lineTo(Math.cos(angle) * (r - (siphon ? 5 : 2)), Math.sin(angle) * (r - (siphon ? 5 : 2))); ctx.stroke();
    }
  } else if (a.magicPackRole === 'donor') {
    ctx.strokeStyle = cfg.donorColor; ctx.globalAlpha = 0.75; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  } else if (!siphon && def.bearer.protectedOthers !== false && a.magicPackRole === 'member') {
    ctx.strokeStyle = cfg.protectedColor; ctx.globalAlpha = 0.78;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  }
  if (a.magicPackPending > 0) {
    ctx.strokeStyle = def.bearer.color; ctx.lineWidth = 2; ctx.globalAlpha = 0.55 + a.magicPackPending * 0.45;
    ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * a.magicPackPending); ctx.stroke();
  }
  ctx.restore();
}
