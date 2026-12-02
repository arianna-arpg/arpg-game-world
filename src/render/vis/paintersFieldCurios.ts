// ---------------------------------------------------------------------------
// FIELD CURIO & BIOME WELL PAINTERS — pure visual storytelling (Show, Don't Tell).
//
// Registers top-down Canvas 2D brushes into the open PAINTERS table from
// outside painters.ts (the paintersInn precedent):
//   · biomeWell       — 10 biome-native silhouettes + crash-proof 'crank'
//                       fallback across 'full' | 'half' | 'dry' charge states
//   · ritualPlinth    — octagonal ritual slab ('buried' peeking corner runes ->
//                       'ready' -> 'cursed' void vortex / 'sanctified' / 'spent')
//   · ritualSigilRing — ground containment circle & 3 ley-spokes that ignite
//                       1 -> 2 -> 3 in lockstep with cursed wave braziers
//   · casketEffigy    — carved effigy sarcophagus bound by 3->2->1->0 iron straps
//                       (with cracked lid slab shoved askew when opened)
//   · sealedWaystone  — runic monolith with unmistakable inner elemental glyphs
//                       choked in briar / rime / slag / bonewax / lattice shells
//   · scavengerGrave  — fresh earth mound with jutting blade-hilt ('dug' pit)
//   · perchedCrow     — subtle head-bobbing carrion watcher before it flushes
//   · glitterHoard    — mossy slab or hollow log winking gold/emerald glints
// ---------------------------------------------------------------------------

import { PAINTERS, resolveColor, type ColorSpec, type GroupPainter } from './painters';
import { hash01, shade, withAlpha } from './color';

export type WellVisualStyle =
  | 'crank'
  | 'root'
  | 'pitcher'
  | 'cistern'
  | 'thermal'
  | 'stalagmite'
  | 'laver'
  | 'condenser'
  | 'spring'
  | 'chalice';

export type WellFillState = 'full' | 'half' | 'dry';

const VALID_WELL_STYLES = new Set<string>([
  'crank', 'root', 'pitcher', 'cistern', 'thermal',
  'stalagmite', 'laver', 'condenser', 'spring', 'chalice',
]);

/** Draw the liquid surface (full = brimming + double ripple + sparkles;
 *  half = receded + damp inner wall + single slow ripple; dry = dark empty). */
function paintBasinLiquid(
  ctx: CanvasRenderingContext2D,
  r: number,
  time: number,
  seed: number,
  fillState: WellFillState,
  waterCol: string,
  gleamCol: string,
  emptyCol: string,
): void {
  ctx.fillStyle = emptyCol;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
  ctx.fill();

  if (fillState === 'dry') {
    ctx.strokeStyle = withAlpha('#000000', 0.48);
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 3; i++) {
      const a = seed * 0.7 + i * 2.05;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.08, Math.sin(a) * r * 0.08);
      ctx.lineTo(Math.cos(a + 0.35) * r * 0.48, Math.sin(a + 0.35) * r * 0.48);
      ctx.stroke();
    }
    return;
  }

  const full = fillState === 'full';
  const wr = Math.max(2, full ? r * 0.64 : r * 0.40);

  if (!full) {
    // Damp dark waterline ring left behind by the first draught.
    ctx.strokeStyle = withAlpha(shade(waterCol, -0.45), 0.68);
    ctx.lineWidth = Math.max(1.6, r * 0.11);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
    ctx.stroke();
  }

  const g = ctx.createRadialGradient(-wr * 0.2, -wr * 0.2, wr * 0.05, 0, 0, wr);
  g.addColorStop(0, shade(waterCol, 0.28));
  g.addColorStop(0.68, waterCol);
  g.addColorStop(1, shade(waterCol, -0.38));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, wr, 0, Math.PI * 2);
  ctx.fill();

  const rippleCount = full ? 2 : 1;
  ctx.strokeStyle = gleamCol;
  ctx.lineWidth = full ? 1.3 : 1.0;
  for (let k = 0; k < rippleCount; k++) {
    const phase = (time * (full ? 0.42 : 0.24) + k * 0.5 + (seed % 17) * 0.05) % 1;
    const rr = wr * (0.18 + phase * 0.72);
    ctx.globalAlpha = (full ? 0.54 : 0.32) * (1 - phase);
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, Math.PI * 2);
    ctx.stroke();
  }

  const glints = full ? 3 : 1;
  ctx.fillStyle = gleamCol;
  for (let i = 0; i < glints; i++) {
    const a = time * (full ? 0.85 : 0.45) + i * 2.09 + seed;
    const distR = wr * (full ? 0.52 : 0.36);
    ctx.globalAlpha = (full ? 0.58 : 0.34) + 0.3 * Math.sin(time * 4.6 + i * 1.9 + seed);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * distR, Math.sin(a) * distR, full ? 1.65 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const biomeWell: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as {
    style?: string;
    fillState?: WellFillState;
    rim?: ColorSpec;
    inner?: ColorSpec;
    water?: ColorSpec;
    gleam?: ColorSpec;
    trim?: ColorSpec;
  };
  const { ctx, theme, time } = env;
  const style: WellVisualStyle = (p.style && VALID_WELL_STYLES.has(p.style)
    ? p.style : 'crank') as WellVisualStyle;
  const fillState: WellFillState = p.fillState === 'half' || p.fillState === 'dry' ? p.fillState : 'full';
  const rim = resolveColor(p.rim, theme, '#686256');
  const inner = resolveColor(p.inner, theme, '#121820');
  const water = resolveColor(p.water, theme, '#3b8ec2');
  const gleam = resolveColor(p.gleam, theme, '#d8f4ff');
  const trim = resolveColor(p.trim, theme, '#5a442e');

  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 19 + o.pos.y * 31) | 0) & 0x3ff;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot !== undefined) ctx.rotate(o.rot);

    if (style === 'root') {
      ctx.fillStyle = shade(rim, -0.22);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + (seed % 7) * 0.12;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r * 0.64, Math.sin(a) * r * 0.64, r * 0.58, r * 0.32, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = rim;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = trim;
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + 0.4;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, r * 0.19, 0, Math.PI * 2);
        ctx.fill();
      }
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner);
    } else if (style === 'pitcher') {
      const scale = fillState === 'dry' ? 0.9 : 1;
      ctx.fillStyle = fillState === 'dry' ? shade(rim, -0.25) : rim;
      ctx.beginPath();
      for (let k = 0; k <= 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const rr = r * scale * (0.92 + 0.1 * Math.sin(a * 6 + seed));
        if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = withAlpha(trim, fillState === 'dry' ? 0.3 : 0.78);
      ctx.lineWidth = 1.25;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.64, Math.sin(a) * r * 0.64);
        ctx.lineTo(Math.cos(a) * r * 0.92 * scale, Math.sin(a) * r * 0.92 * scale);
        ctx.stroke();
      }
      paintBasinLiquid(ctx, r * scale, time, seed, fillState, water, gleam, inner);
    } else if (style === 'cistern') {
      ctx.fillStyle = rim;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = shade(rim, -0.35);
      ctx.lineWidth = 1.8;
      ctx.stroke();
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner);
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.03, -Math.PI * 0.78, Math.PI * 0.12);
      ctx.arc(0, 0, r * 0.56, Math.PI * 0.12, -Math.PI * 0.78, true);
      ctx.closePath();
      ctx.fill();
    } else if (style === 'thermal') {
      ctx.fillStyle = rim;
      ctx.beginPath();
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2;
        const rr = r * (0.88 + 0.16 * hash01(k, seed));
        if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = trim;
      for (let i = 0; i < 4; i++) {
        const a = i * 1.6 + 0.2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, r * 0.26, r * 0.13, a + 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (fillState === 'dry') {
        ctx.fillStyle = withAlpha(trim, 0.58);
        ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.fill();
      } else {
        paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner);
        // Separate curling vents leave the waterline readable as the bowl empties.
        for (let k = 0; k < (fillState === 'full' ? 3 : 1); k++) {
          const u = (time * .49 + (seed % 11) * .07 + k / 3) % 1;
          const x = (k === 1 ? -.34 : k === 2 ? .32 : 0) * r;
          const y = (.05 - u * .51) * r, curl = Math.sin(u * 4.8 + k) * r * .17;
          ctx.strokeStyle = withAlpha(gleam,.62 * Math.sin(u * Math.PI));
          ctx.lineWidth = Math.max(1, r * .068 * (1 - .35 * u));
          ctx.beginPath(); ctx.moveTo(x, y);
          ctx.bezierCurveTo(x - r * .31, y - r * .27, x + r * .31, y - r * .29, x + curl, y - r * .59);
          ctx.stroke();
        }
      }
    } else if (style === 'stalagmite') {
      ctx.fillStyle = shade(rim, -0.18);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.98, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rim;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.fill();
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const bx = Math.cos(a) * r * 0.74, by = Math.sin(a) * r * 0.74;
        const tipX = bx + Math.cos(a) * r * .18, tipY = by - r * (.3 + .19 * (i % 3));
        ctx.fillStyle = shade(trim,-.32); ctx.beginPath(); ctx.moveTo(bx-r*.14,by);
        ctx.lineTo(bx,by+r*.09); ctx.lineTo(bx+r*.14,by); ctx.lineTo(tipX,tipY); ctx.closePath(); ctx.fill();
        ctx.fillStyle = shade(trim,.45); ctx.beginPath(); ctx.moveTo(bx-r*.14,by);
        ctx.lineTo(tipX,tipY); ctx.lineTo(bx,by+r*.09); ctx.closePath(); ctx.fill();
      }
    } else if (style === 'laver') {
      ctx.fillStyle = rim;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
        const x = Math.cos(a) * r * 0.96, y = Math.sin(a) * r * 0.96;
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner);
    } else if (style === 'condenser') {
      ctx.fillStyle = rim;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = shade(trim, 0.25);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner);
    } else if (style === 'spring') {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.15;
        ctx.fillStyle = i % 2 === 0 ? rim : shade(rim, -0.14);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner);
      ctx.fillStyle = trim;
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + 0.5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, r * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (style === 'chalice') {
      ctx.fillStyle = trim;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 1.14, Math.sin(a) * r * 1.14);
        ctx.lineTo(Math.cos(a + 0.32) * r * 0.75, Math.sin(a + 0.32) * r * 0.75);
        ctx.lineTo(Math.cos(a - 0.32) * r * 0.75, Math.sin(a - 0.32) * r * 0.75);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = rim;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner);
    } else {
      // 'crank' — Classic fieldstone crank-well & universal fallback.
      ctx.fillStyle = rim;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = shade(rim, -0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = withAlpha(shade(rim, -0.5), 0.6);
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner);
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(2.2, r * 0.15);
      ctx.beginPath();
      ctx.moveTo(-r * 1.04, 0);
      ctx.lineTo(r * 1.04, 0);
      ctx.stroke();
      const bx = fillState === 'dry' ? r * 0.76 : fillState === 'half' ? r * 0.22 : 0;
      const by = fillState === 'dry' ? -r * 0.48 : fillState === 'half' ? r * 0.24 : r * 0.16;
      ctx.fillStyle = shade(trim, -0.15);
      ctx.beginPath(); ctx.arc(bx, by, r * 0.2, 0, Math.PI * 2); ctx.fill();
      if (fillState !== 'dry') {
        ctx.fillStyle = water;
        ctx.beginPath(); ctx.arc(bx, by, r * 0.12, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.restore();
  }
};

export type RitualPlinthState = 'buried' | 'ready' | 'sanctified' | 'cursed' | 'spent';

const ritualPlinth: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { state?: RitualPlinthState };
  const { ctx, time } = env;
  const state: RitualPlinthState = p.state ?? 'ready';

  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot !== undefined) ctx.rotate(o.rot);

    const outerScale = state === 'buried' ? 1.32 : 1.04;
    ctx.fillStyle = state === 'buried' ? '#4e4840' : state === 'spent' ? '#3d3a38' : '#5b534b';
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const rr = r * outerScale;
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#24201c';
    ctx.lineWidth = 2;
    ctx.stroke();

    const pulse = 0.65 + 0.35 * Math.sin(time * (state === 'cursed' ? 5.2 : 2.6) + o.pos.x);
    const runeCol = state === 'cursed' ? '#ff3b6b'
      : state === 'sanctified' ? '#ffd878'
        : state === 'spent' ? '#4f4b48'
          : '#eb8f4c';

    if (state === 'buried') {
      // Sunken dust shroud over the middle, while 4 distinct carved corner
      // runestones & glowing rim seams peek past the covering ceramic pots!
      ctx.fillStyle = withAlpha('#352f27', 0.82);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = withAlpha('#f08c4b', 0.72 * pulse);
      ctx.fillStyle = withAlpha('#ffaa64', 0.65 * pulse);
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const cx = Math.cos(a) * r * 1.14, cy = Math.sin(a) * r * 1.14;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.07, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      continue;
    }

    // Inner stepped ritual ring + carved rune channels.
    ctx.strokeStyle = state === 'spent' ? '#2e2b28' : withAlpha(runeCol, 0.88 * pulse);
    ctx.lineWidth = state === 'cursed' ? 2.2 : 1.6;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + (state === 'cursed' ? time * 0.65 : 0);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32);
      ctx.lineTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88);
      ctx.stroke();
    }

    // Central offering bowl.
    ctx.fillStyle = state === 'cursed' ? '#280722' : state === 'sanctified' ? '#5e4a22' : '#1e1a18';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2); ctx.fill();

    if (state !== 'spent') {
      ctx.fillStyle = withAlpha(state === 'cursed' ? '#d44cff' : runeCol, 0.8 * pulse);
      ctx.beginPath();
      ctx.arc(0, 0, r * (state === 'cursed' ? 0.25 : 0.17), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#181512';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, -r * 0.25);
      ctx.lineTo(0, r * 0.08);
      ctx.lineTo(r * 0.74, -r * 0.18);
      ctx.stroke();
    }

    ctx.restore();
  }
};

/** Ground containment circle & 3 ley-spokes connecting the 3 perimeter braziers
 *  to the central Cursed Ritual Plinth — visually counting waves 1 -> 2 -> 3! */
const ritualSigilRing: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { litCount?: number; spent?: boolean };
  const { ctx, time } = env;
  const litCount = Math.max(0, Math.min(3, p.litCount ?? 0));
  const spent = !!p.spent;

  for (const o of group) {
    const r = o.radius;
    const pulse = 0.7 + 0.3 * Math.sin(time * 3.8 + o.pos.x);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);

    // Outer double containment ring.
    ctx.strokeStyle = spent ? withAlpha('#5c5248', 0.4) : withAlpha('#b838e8', 0.42 * pulse);
    ctx.lineWidth = spent ? 1.4 : 2.0;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.stroke();

    // 3 radial ley-conduits aligned with the 3 perimeter braziers (-90deg, +30deg, +150deg).
    for (let b = 0; b < 3; b++) {
      const a = -Math.PI / 2 + (b / 3) * Math.PI * 2;
      const isLit = !spent && b < litCount;
      ctx.strokeStyle = spent
        ? withAlpha('#6a5e52', 0.32)
        : isLit
          ? withAlpha('#ff4ca8', 0.88 * pulse)
          : withAlpha('#3d1f48', 0.5);
      ctx.lineWidth = isLit ? 2.8 : 1.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.28);
      ctx.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
      ctx.stroke();

      if (isLit) {
        // Traveling plasma bead surging from lit brazier into the plinth heart.
        const travel = 1 - ((time * 1.4 + b * 0.33) % 1);
        const distR = r * (0.3 + travel * 0.65);
        ctx.fillStyle = '#ffd0ff';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * distR, Math.sin(a) * distR, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
};

const casketEffigy: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { straps?: number };
  const { ctx, time } = env;
  const straps = Math.max(0, Math.min(3, p.straps ?? 3));

  for (const o of group) {
    const r = o.radius;
    const hw = r * 1.16, hh = r * 0.68;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    // Tapered hexagonal sarcophagus base.
    ctx.fillStyle = '#68635a';
    ctx.beginPath();
    ctx.moveTo(-hw, -hh * 0.65);
    ctx.lineTo(-hw * 0.35, -hh);
    ctx.lineTo(hw, -hh * 0.72);
    ctx.lineTo(hw, hh * 0.72);
    ctx.lineTo(-hw * 0.35, hh);
    ctx.lineTo(-hw, hh * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2a2722';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (straps === 0) {
      // Dark opened stone trough + broken stone lid slab slid askew beside it!
      ctx.fillStyle = '#151311';
      ctx.fillRect(-hw * 0.78, -hh * 0.54, hw * 1.56, hh * 1.08);
      ctx.save();
      ctx.translate(hw * 0.18, hh * 0.78);
      ctx.rotate(0.28);
      ctx.fillStyle = '#5c574f';
      ctx.fillRect(-hw * 0.62, -hh * 0.28, hw * 1.24, hh * 0.56);
      ctx.strokeStyle = '#26231e';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-hw * 0.62, -hh * 0.28, hw * 1.24, hh * 0.56);
      ctx.restore();
      ctx.restore();
      continue;
    }

    // Carved stone effigy sword-and-crest relief along the lid.
    ctx.strokeStyle = '#8b8578';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.74, 0);
    ctx.lineTo(hw * 0.74, 0);
    ctx.moveTo(-hw * 0.28, -hh * 0.38);
    ctx.lineTo(-hw * 0.28, hh * 0.38);
    ctx.stroke();
    ctx.fillStyle = '#807a6e';
    ctx.beginPath();
    ctx.arc(-hw * 0.52, 0, r * 0.16, 0, Math.PI * 2);
    ctx.fill();

    // Progressive inner seam glow as straps break (3 -> 2 -> 1).
    if (straps < 3) {
      const crackAlpha = (3 - straps) * 0.36 * (0.75 + 0.25 * Math.sin(time * 4));
      ctx.strokeStyle = withAlpha('#ffd884', crackAlpha);
      ctx.lineWidth = 3 - straps + 0.7;
      ctx.beginPath();
      ctx.moveTo(-hw * 0.68, -hh * 0.14);
      ctx.lineTo(0, hh * 0.16);
      ctx.lineTo(hw * 0.70, -hh * 0.1);
      ctx.stroke();
    }

    // 3 heavy iron binding straps (-0.52, 0, +0.52).
    const xs = [-hw * 0.52, 0, hw * 0.52];
    for (let i = 0; i < 3; i++) {
      const x = xs[i];
      if (i < straps) {
        ctx.fillStyle = '#343840';
        ctx.fillRect(x - 2.5, -hh * 0.92, 5.0, hh * 1.84);
        ctx.fillStyle = '#868f9e';
        ctx.beginPath();
        ctx.arc(x, -hh * 0.62, 1.35, 0, Math.PI * 2);
        ctx.arc(x, hh * 0.62, 1.35, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#2d3036';
        ctx.fillRect(x - 2, -hh * 0.92, 4, hh * 0.32);
        ctx.fillRect(x - 2, hh * 0.6, 4, hh * 0.32);
      }
    }

    ctx.restore();
  }
};

/** Paint the unmistakable inner counter-element rune glyph inside a Waystone. */
function paintWaystoneCoreGlyph(
  ctx: CanvasRenderingContext2D,
  r: number,
  weakTo: string,
  core: string,
  alpha: number,
): void {
  ctx.save();
  // Dark carved rune socket so the glowing counter-element glyph pops with crisp contrast.
  ctx.fillStyle = 'rgba(18, 16, 14, 0.72)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = alpha;
  const bright = shade(core, 0.42);
  ctx.fillStyle = core;
  ctx.strokeStyle = core;

  if (weakTo === 'fire') {
    // Fire glyph: 3-tongue rising flame silhouette + white-hot inner tongue.
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.45);
    ctx.quadraticCurveTo(r * 0.34, -r * 0.04, r * 0.17, r * 0.35);
    ctx.quadraticCurveTo(0, r * 0.18, -r * 0.17, r * 0.35);
    ctx.quadraticCurveTo(-r * 0.34, -r * 0.04, 0, -r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = bright;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.24);
    ctx.quadraticCurveTo(r * 0.16, 0.02, 0, r * 0.22);
    ctx.quadraticCurveTo(-r * 0.16, 0.02, 0, -r * 0.24);
    ctx.closePath();
    ctx.fill();
  } else if (weakTo === 'cold') {
    // Cold glyph: crisp 6-pointed frost-snowflake star + ice crystal center.
    ctx.lineWidth = 2.0;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42);
      ctx.lineTo(-Math.cos(a) * r * 0.42, -Math.sin(a) * r * 0.42);
      ctx.stroke();
    }
    ctx.fillStyle = bright;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (weakTo === 'physical') {
    // Physical glyph: heavy iron diamond cleaver-head + bright bevel edge.
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.42);
    ctx.lineTo(r * 0.32, 0);
    ctx.lineTo(0, r * 0.42);
    ctx.lineTo(-r * 0.32, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = bright;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  } else {
    // Lightning glyph: forked golden spark bolt + bright core trace.
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(r * 0.14, -r * 0.44);
    ctx.lineTo(-r * 0.16, -r * 0.04);
    ctx.lineTo(r * 0.14, 0.04);
    ctx.lineTo(-r * 0.14, r * 0.44);
    ctx.stroke();
    ctx.strokeStyle = bright;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  ctx.restore();
}

const sealedWaystone: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as {
    seal?: 'briar' | 'rime' | 'slag' | 'bonewax' | 'lattice' | 'unsealed';
    weakTo?: string;
    wear?: number;
    core?: ColorSpec;
    shell?: ColorSpec;
  };
  const { ctx, theme, time } = env;
  const seal = p.seal ?? 'lattice';
  const weakTo = p.weakTo
    ?? (seal === 'briar' || seal === 'rime' ? 'fire'
      : seal === 'slag' ? 'cold'
      : seal === 'bonewax' ? 'physical'
      : 'lightning');
  const wear = Math.max(0, Math.min(3, p.wear ?? 0));
  const core = resolveColor(p.core, theme, '#ffb85c');
  const shell = resolveColor(p.shell, theme, '#586878');

  for (const o of group) {
    const r = o.radius;
    const pulse = 0.78 + 0.22 * Math.sin(time * 3.2 + o.pos.y * 0.2);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);

    // Octagonal standing monolith core.
    ctx.fillStyle = '#52504c';
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const rr = r * 0.84;
      if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#242220';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const glowStrength = seal === 'unsealed' ? 0.98 : (0.78 + wear * 0.07) * pulse;
    paintWaystoneCoreGlyph(ctx, r, weakTo, core, glowStrength);

    if (seal !== 'unsealed') {
      const bands = Math.max(1, 4 - wear);
      if (seal === 'briar') {
        // Coiling thorny vines + crimson thorn barbs.
        ctx.strokeStyle = shell;
        ctx.lineWidth = 2.8;
        for (let i = 0; i < bands; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.25;
          ctx.beginPath();
          ctx.arc(0, 0, r * (0.96 - i * 0.05), a, a + 1.45);
          ctx.stroke();
          ctx.fillStyle = '#b84238';
          ctx.beginPath();
          ctx.arc(Math.cos(a + 0.7) * r * 1.02, Math.sin(a + 0.7) * r * 1.02, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (seal === 'rime') {
        // Translucent jagged glacial ice shards with white specular edge.
        ctx.fillStyle = withAlpha(shell, 0.55);
        ctx.strokeStyle = '#eefaff';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < bands; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12);
          ctx.lineTo(Math.cos(a + 0.55) * r * 0.78, Math.sin(a + 0.55) * r * 0.78);
          ctx.lineTo(Math.cos(a - 0.55) * r * 0.78, Math.sin(a - 0.55) * r * 0.78);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (seal === 'slag') {
        // Dark cooled magma plates with glowing hot orange seams.
        for (let i = 0; i < bands; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.15;
          ctx.strokeStyle = '#ff6a28';
          ctx.lineWidth = 3.8;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.92, a, a + 1.25);
          ctx.stroke();
          ctx.strokeStyle = shell;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.95, a - 0.05, a + 1.3);
          ctx.stroke();
        }
      } else if (seal === 'bonewax') {
        // Curved ivory rib-clasps & pale wax beads.
        ctx.strokeStyle = '#dfd6be';
        ctx.lineWidth = 3.0;
        for (let i = 0; i < bands; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.3;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.94, a, a + 1.2);
          ctx.stroke();
        }
      } else {
        // 'lattice' — geometric violet prism cage bars.
        ctx.strokeStyle = shell;
        ctx.lineWidth = 2.6;
        for (let i = 0; i < bands; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.35;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08);
          ctx.lineTo(Math.cos(a + 1.95) * r * 0.9, Math.sin(a + 1.95) * r * 0.9);
          ctx.stroke();
        }
      }
    } else {
      ctx.strokeStyle = withAlpha(core, 0.75 * pulse);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
};

const scavengerGrave: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { dug?: boolean };
  const { ctx } = env;
  const dug = !!p.dug;

  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    // Turned earth mound (or excavated pit + tossed clods when dug).
    ctx.fillStyle = dug ? '#2b231b' : '#584736';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.26, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#241c14';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (dug) {
      ctx.fillStyle = '#15100c';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.88, r * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a3b2c';
      for (let i = 0; i < 4; i++) {
        const a = i * 1.6 + 0.4;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 1.08, Math.sin(a) * r * 0.74, r * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      continue;
    }

    // Sparse grass/weed tufts around the mound rim.
    ctx.fillStyle = '#465e32';
    ctx.beginPath();
    ctx.arc(-r * 0.9, r * 0.42, r * 0.16, 0, Math.PI * 2);
    ctx.arc(r * 0.85, -r * 0.44, r * 0.14, 0, Math.PI * 2);
    ctx.fill();

    // Jutting steel sword-hilt + brass crossguard at the head of the grave.
    ctx.strokeStyle = '#9aa2ac';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, -r * 0.08);
    ctx.lineTo(-r * 0.98, -r * 0.48);
    ctx.stroke();
    ctx.strokeStyle = '#cfa44e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.86, -r * 0.12);
    ctx.lineTo(-r * 0.54, -r * 0.48);
    ctx.stroke();

    // Weathered boot-toe peeking out near the foot of the mound.
    ctx.fillStyle = '#3a2b1e';
    ctx.beginPath();
    ctx.ellipse(r * 0.65, r * 0.14, r * 0.25, r * 0.17, 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
};

const perchedCrow: GroupPainter = (env, group) => {
  const { ctx, time } = env;
  for (const o of group) {
    const r = o.radius;
    const peck = Math.sin(time * 4.2 + o.pos.x * 0.7) > 0.55 ? 0.22 : 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate((o.rot ?? 0) + peck);

    ctx.fillStyle = '#1e2128';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.95, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.75, -r * 0.2);
    ctx.lineTo(-r * 1.35, -r * 0.34);
    ctx.lineTo(-r * 1.35, r * 0.34);
    ctx.lineTo(-r * 0.75, r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#282c36';
    ctx.beginPath(); ctx.arc(r * 0.62, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5c5850';
    ctx.beginPath();
    ctx.moveTo(r * 0.95, -r * 0.16);
    ctx.lineTo(r * 1.42, 0);
    ctx.lineTo(r * 0.95, r * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8b84a';
    ctx.beginPath(); ctx.arc(r * 0.72, -r * 0.16, 1.1, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }
};

const glitterHoard: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { form?: 'stone' | 'log' };
  const { ctx, time } = env;
  const isLog = p.form === 'log';

  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 17 + o.pos.y * 29) | 0) & 0x3ff;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    if (isLog) {
      ctx.fillStyle = '#58422c';
      ctx.fillRect(-r * 1.18, -r * 0.54, r * 2.36, r * 1.08);
      ctx.strokeStyle = '#2b1e12';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-r * 1.18, -r * 0.54, r * 2.36, r * 1.08);
      ctx.fillStyle = '#18110b';
      ctx.beginPath();
      ctx.ellipse(r * 0.95, 0, r * 0.26, r * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#486b34';
      ctx.beginPath();
      ctx.arc(-r * 0.3, -r * 0.36, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#1c1812';
      ctx.beginPath(); ctx.arc(r * 0.14, r * 0.14, r * 0.96, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6c685c';
      ctx.beginPath();
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const rr = r * (0.86 + 0.14 * hash01(k, seed));
        if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#33302a';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Moss cap on top-left so the dark stash crevice on bottom-right contrasts sharply.
      ctx.fillStyle = '#476835';
      ctx.beginPath();
      ctx.ellipse(-r * 0.26, -r * 0.34, r * 0.38, r * 0.22, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Faceted coin/gem flecks + crisp 4-point star sparkles peeking from the crevice.
    for (let i = 0; i < 5; i++) {
      const gx = isLog ? r * (0.68 + (i % 3) * 0.18) : Math.cos(0.25 + i * 0.42) * r * 0.92;
      const gy = isLog ? (i - 2) * r * 0.18 : Math.sin(0.25 + i * 0.42) * r * 0.92;
      const col = i % 2 === 0 ? '#ffe066' : '#5ef2b8';
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
      ctx.fill();

      const wink = Math.max(0, Math.sin(time * 4.4 + i * 1.45 + seed));
      if (wink < 0.2) continue;
      const arm = 2.6 + wink * 2.8;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.1;
      ctx.globalAlpha = wink * 0.95;
      ctx.beginPath();
      ctx.moveTo(gx - arm, gy); ctx.lineTo(gx + arm, gy);
      ctx.moveTo(gx, gy - arm); ctx.lineTo(gx, gy + arm);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
};

// ===========================================================================
// CATEGORY II — FIELD PREPARATION & TACTICAL BUFF STATIONS
// ===========================================================================

const alchemistStill: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as {
    vessel?: 'alembic' | 'retort' | 'cauldron';
    spent?: boolean;
    liquid?: ColorSpec;
    vapor?: ColorSpec;
    trim?: ColorSpec;
  };
  const { ctx, theme, time } = env;
  const vessel = p.vessel ?? 'retort';
  const spent = !!p.spent;
  const liquid = resolveColor(p.liquid, theme, '#66ecff');
  const vapor = resolveColor(p.vapor, theme, '#dcffff');
  const trim = resolveColor(p.trim, theme, '#8aa0b4');

  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 13 + o.pos.y * 29) | 0) & 0x3ff;
    const pulse = 0.78 + 0.22 * Math.sin(time * 3.8 + seed);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    if (vessel === 'alembic') {
      // Cinder-Brew Copper Alembic: brick hearth ring + riveted copper boiler + swan-neck coil + side receiver vial.
      ctx.fillStyle = '#362822';
      ctx.beginPath(); ctx.arc(-r * 0.14, 0, r * 0.88, 0, Math.PI * 2); ctx.fill();
      if (!spent) {
        ctx.strokeStyle = withAlpha('#ff6420', 0.65 * pulse);
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }
      // Riveted copper dome
      ctx.fillStyle = spent ? shade(trim, -0.35) : trim;
      ctx.beginPath(); ctx.arc(-r * 0.14, 0, r * 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#261912';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Sight-glass viewport showing boiling fiery brew (or dark empty cavity)
      ctx.fillStyle = spent ? '#161210' : liquid;
      ctx.beginPath(); ctx.arc(-r * 0.14, 0, r * 0.4, 0, Math.PI * 2); ctx.fill();
      if (!spent) {
        ctx.fillStyle = vapor;
        ctx.beginPath();
        ctx.arc(-r * 0.22 + Math.cos(time * 3.5) * r * 0.08, -r * 0.08, r * 0.15, 0, Math.PI * 2);
        ctx.fill();
      }

      // Copper condenser neck curving into side receiver flask
      ctx.strokeStyle = spent ? '#584434' : shade(trim, 0.2);
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(r * 0.16, -r * 0.18);
      ctx.quadraticCurveTo(r * 0.68, -r * 0.56, r * 0.84, r * 0.14);
      ctx.stroke();

      // Receiver flask
      ctx.fillStyle = spent ? '#262a2e' : withAlpha(liquid, 0.92);
      ctx.beginPath(); ctx.arc(r * 0.84, r * 0.28, r * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#cce4ec';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (vessel === 'cauldron') {
      // Ironbark Witch-Pot: 3 iron tripod feet + wide cast-iron cauldron + bubbling sap + wooden ladle.
      ctx.fillStyle = '#242824';
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88, r * 0.19, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#383e38';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#181c18';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Inner cauldron brew
      ctx.fillStyle = spent ? '#161a16' : shade(liquid, -0.2);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2); ctx.fill();
      if (!spent) {
        ctx.fillStyle = liquid;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2); ctx.fill();
        // Bubbling rings
        for (let b = 0; b < 3; b++) {
          const ph = (time * 0.9 + b * 0.33 + (seed % 7) * 0.1) % 1;
          const ba = b * 2.1 + seed;
          ctx.strokeStyle = withAlpha(vapor, (1 - ph) * 0.85);
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(Math.cos(ba) * r * 0.24, Math.sin(ba) * r * 0.24, r * (0.08 + ph * 0.18), 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      // Wooden stirring paddle resting across rim
      ctx.strokeStyle = '#7c5a38';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, r * 0.18);
      ctx.lineTo(r * 0.98, -r * 0.56);
      ctx.stroke();
    } else {
      // Quicksilver Retort: wrought-iron stand + blown-glass bulb swirling with liquid mercury + long glass beak.
      ctx.strokeStyle = '#48525e';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(-r * 0.1, 0, r * 0.82, 0, Math.PI * 2); ctx.stroke();

      // Long angled glass retort beak
      ctx.fillStyle = spent ? 'rgba(130, 145, 160, 0.28)' : withAlpha(liquid, 0.55);
      ctx.beginPath();
      ctx.moveTo(r * 0.2, -r * 0.32);
      ctx.lineTo(r * 1.08, r * 0.24);
      ctx.lineTo(r * 0.98, r * 0.42);
      ctx.lineTo(r * 0.08, r * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 245, 255, 0.68)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Round glass bulb
      ctx.fillStyle = spent ? '#1a2026' : shade(liquid, -0.25);
      ctx.beginPath(); ctx.arc(-r * 0.12, 0, r * 0.66, 0, Math.PI * 2); ctx.fill();
      if (!spent) {
        const swirl = time * 2.2 + seed;
        ctx.fillStyle = liquid;
        ctx.beginPath();
        ctx.arc(-r * 0.12 + Math.cos(swirl) * r * 0.1, Math.sin(swirl) * r * 0.1, r * 0.48, 0, Math.PI * 2);
        ctx.fill();
        // Specular glass crescent
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(-r * 0.12, 0, r * 0.52, -Math.PI * 0.82, -Math.PI * 0.32);
        ctx.stroke();
      } else {
        // Hairline crack on drained bulb
        ctx.strokeStyle = 'rgba(180, 200, 215, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-r * 0.38, -r * 0.24);
        ctx.lineTo(-r * 0.06, 0.04);
        ctx.lineTo(r * 0.18, -r * 0.16);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(215, 240, 255, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(-r * 0.12, 0, r * 0.66, 0, Math.PI * 2); ctx.stroke();
    }

    // Rising alchemical vapor pearls while charged
    if (!spent) {
      for (let m = 0; m < 3; m++) {
        const ph = (time * 0.75 + m * 0.33 + (seed % 5) * 0.15) % 1;
        ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.82;
        ctx.fillStyle = vapor;
        ctx.beginPath();
        ctx.arc(
          Math.cos(time * 2 + m * 2.1) * r * 0.22,
          -ph * r * 0.62,
          1.6 + (1 - ph) * 1.4,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
};

const weaponPrepRack: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as {
    style?: 'whetstone' | 'oil' | 'anvil';
    spent?: boolean;
    accent?: ColorSpec;
  };
  const { ctx, theme, time } = env;
  const style = p.style ?? 'whetstone';
  const spent = !!p.spent;
  const accent = resolveColor(p.accent, theme, '#e2e8f0');

  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 23 + o.pos.y * 17) | 0) & 0x3ff;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    if (style === 'whetstone') {
      // Timber bench + thick top-down sandstone wheel + iron axle & crank + glinting sparks.
      ctx.fillStyle = '#5c422a';
      ctx.fillRect(-r * 1.05, -r * 0.58, r * 2.1, r * 0.26);
      ctx.fillRect(-r * 1.05, r * 0.32, r * 2.1, r * 0.26);
      ctx.strokeStyle = '#291b10';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-r * 1.05, -r * 0.58, r * 2.1, r * 0.26);
      ctx.strokeRect(-r * 1.05, r * 0.32, r * 2.1, r * 0.26);

      // Iron axle rod + Z-crank handle
      ctx.strokeStyle = '#424852';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.82);
      ctx.lineTo(0, r * 0.82);
      ctx.lineTo(r * 0.38, r * 0.82);
      ctx.stroke();

      // Thick sandstone grindstone wheel (top-down edge view)
      ctx.fillStyle = spent ? '#6a665e' : '#b8a888';
      ctx.fillRect(-r * 0.72, -r * 0.28, r * 1.44, r * 0.56);
      ctx.strokeStyle = '#38332c';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-r * 0.72, -r * 0.28, r * 1.44, r * 0.56);

      if (!spent) {
        // Animated grit bands + resting steel blade + continuous white-gold sharpening sparks!
        const bandShift = ((time * 24) % 12) - 6;
        ctx.strokeStyle = 'rgba(255, 250, 230, 0.45)';
        ctx.lineWidth = 1.4;
        for (let b = -1; b <= 1; b++) {
          const bx = b * r * 0.36 + bandShift * 0.5;
          if (Math.abs(bx) < r * 0.65) {
            ctx.beginPath();
            ctx.moveTo(bx, -r * 0.25);
            ctx.lineTo(bx, r * 0.25);
            ctx.stroke();
          }
        }
        // Forged steel blade resting diagonally across the sandstone wheel
        ctx.save();
        ctx.translate(r * 0.22, -r * 0.12);
        ctx.rotate(-0.48);
        ctx.fillStyle = '#dce4ee';
        ctx.beginPath();
        ctx.moveTo(-r * 0.52, 0);
        ctx.lineTo(r * 0.52, -r * 0.11);
        ctx.lineTo(r * 0.52, r * 0.11);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#485260';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        // Brass crossguard & leather grip
        ctx.strokeStyle = '#cfa44e';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(r * 0.52, -r * 0.22); ctx.lineTo(r * 0.52, r * 0.22); ctx.stroke();
        ctx.strokeStyle = '#5c3c24';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(r * 0.52, 0); ctx.lineTo(r * 0.88, 0); ctx.stroke();
        ctx.restore();

        // Continuous staggered spark spray at blade contact point
        for (let s = 0; s < 4; s++) {
          const ph = (time * 3.8 + s * 0.25 + (seed % 5) * 0.1) % 1;
          const sa = -0.75 + s * 0.36;
          ctx.strokeStyle = s % 2 === 0 ? '#fff6b8' : '#ffb84d';
          ctx.lineWidth = 1.4;
          ctx.globalAlpha = (1 - ph) * 0.95;
          ctx.beginPath();
          ctx.moveTo(r * 0.12, -r * 0.06);
          ctx.lineTo(r * 0.12 + Math.cos(sa) * r * (0.28 + ph * 0.58), -r * 0.06 + Math.sin(sa) * r * (0.28 + ph * 0.58));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    } else if (style === 'oil') {
      // Pitch-Oil Brazier: forged iron weapon-dipping trough with forked weapon rests & simmering pitch flames.
      ctx.fillStyle = '#2d2a28';
      ctx.beginPath();
      ctx.roundRect(-r * 1.12, -r * 0.62, r * 2.24, r * 1.24, 5);
      ctx.fill();
      ctx.strokeStyle = '#685e56';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Iron end-cradle brackets (for dipping blades)
      ctx.fillStyle = '#524b46';
      ctx.fillRect(-r * 1.26, -r * 0.18, r * 0.2, r * 0.36);
      ctx.fillRect(r * 1.06, -r * 0.18, r * 0.2, r * 0.36);

      // Inner pitch bath
      ctx.fillStyle = spent ? '#141210' : '#3a1a0c';
      ctx.fillRect(-r * 0.9, -r * 0.42, r * 1.8, r * 0.84);

      if (!spent) {
        const flick = 0.82 + 0.18 * Math.sin(time * 6.2 + seed);
        ctx.fillStyle = '#ff6a1e';
        ctx.beginPath();
        ctx.ellipse(-r * 0.26, 0, r * 0.56 * flick, r * 0.34 * flick, 0, 0, Math.PI * 2);
        ctx.ellipse(r * 0.3, 0, r * 0.5 * flick, r * 0.3 * flick, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd86b';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.48 * flick, r * 0.2 * flick, 0, 0, Math.PI * 2);
        ctx.fill();
        // Rising oil-fire sparks
        for (let e = 0; e < 3; e++) {
          const ph = (time * 1.2 + e * 0.33) % 1;
          ctx.fillStyle = '#ffe892';
          ctx.globalAlpha = (1 - ph) * 0.9;
          ctx.beginPath();
          ctx.arc((e - 1) * r * 0.42, -ph * r * 0.48, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    } else {
      // Rime-Quench Anvil: oak stump base + classic horned iron anvil + glowing cyan rime crust & frost rune.
      ctx.fillStyle = '#4e3926';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#261a10';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Horned blacksmith anvil top-down silhouette (tapered left horn + rectangular face + heel)
      ctx.fillStyle = spent ? '#3c424a' : '#526274';
      ctx.beginPath();
      ctx.moveTo(-r * 1.18, 0);
      ctx.lineTo(-r * 0.42, -r * 0.38);
      ctx.lineTo(r * 0.96, -r * 0.38);
      ctx.lineTo(r * 0.96, r * 0.38);
      ctx.lineTo(-r * 0.42, r * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = spent ? '#20242a' : '#bceeff';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Hardy hole near heel
      ctx.fillStyle = '#1c2026';
      ctx.fillRect(r * 0.54, -r * 0.12, r * 0.22, r * 0.24);

      if (!spent) {
        // Glowing rime frost-star etched on anvil face
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.9;
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.26);
          ctx.lineTo(-Math.cos(a) * r * 0.28, -Math.sin(a) * r * 0.26);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }
};

const wayfarerHearth: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { lit?: boolean };
  const { ctx, time } = env;
  const lit = !!p.lit;

  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 19 + o.pos.y * 37) | 0) & 0x3ff;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    // Rolled canvas wayfarer bedroll tucked beside the stone ring (signals traveler camp!).
    ctx.save();
    ctx.translate(0, r * 1.18);
    ctx.fillStyle = lit ? '#6e5038' : '#4e3c2e';
    ctx.beginPath();
    ctx.roundRect(-r * 0.78, -r * 0.24, r * 1.56, r * 0.48, 4);
    ctx.fill();
    ctx.strokeStyle = '#261c14';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Leather bedroll straps
    ctx.strokeStyle = '#8c6844';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, -r * 0.24); ctx.lineTo(-r * 0.36, r * 0.24);
    ctx.moveTo(r * 0.36, -r * 0.24); ctx.lineTo(r * 0.36, r * 0.24);
    ctx.stroke();
    ctx.restore();

    // Ash / coal bed
    ctx.fillStyle = lit ? '#3d1c10' : '#262320';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2); ctx.fill();

    // Circle of 9 river/field stones
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const sx = Math.cos(a) * r * 0.88;
      const sy = Math.sin(a) * r * 0.88;
      ctx.fillStyle = i % 2 === 0 ? '#6e6a62' : '#58544e';
      ctx.beginPath();
      ctx.arc(sx, sy, r * 0.23, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#282522';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Crossed split-timber firewood logs
    ctx.strokeStyle = lit ? '#3a2216' : '#6e5036';
    ctx.lineWidth = 3.8;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI + 0.35;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58);
      ctx.lineTo(-Math.cos(a) * r * 0.58, -Math.sin(a) * r * 0.58);
      ctx.stroke();
    }

    if (!lit) {
      // Dry golden-tan tinder bundle in center inviting a spark or Fire spell
      ctx.fillStyle = '#a88c58';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2); ctx.fill();
    } else {
      // Blazing Sanctuary Hearth fire + rising golden embers
      const flick = 0.85 + 0.18 * Math.sin(time * 7.4 + seed);
      ctx.fillStyle = '#ff5e1a';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.62 * flick, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffae38';
      ctx.beginPath();
      ctx.arc(Math.cos(time * 5) * r * 0.06, Math.sin(time * 6) * r * 0.06, r * 0.42 * flick, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff6b8';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.22 * flick, 0, Math.PI * 2); ctx.fill();

      for (let e = 0; e < 4; e++) {
        const ph = (time * 0.85 + e * 0.25 + (seed % 7) * 0.1) % 1;
        const ea = e * 1.6 + time * 1.4;
        ctx.globalAlpha = (1 - ph) * 0.9;
        ctx.fillStyle = '#ffd266';
        ctx.beginPath();
        ctx.arc(Math.cos(ea) * r * (0.2 + ph * 0.45), Math.sin(ea) * r * (0.2 + ph * 0.45), 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
};

/** Ground Sanctuary Warmth ring around a kindled Wayfarer Hearth (drawn == tested). */
const wayfarerEmberRing: GroupPainter = (env, group) => {
  const { ctx, time } = env;
  for (const o of group) {
    const r = Math.max(4, o.radius);
    if (!Number.isFinite(r + o.pos.x + o.pos.y)) continue;
    const pulse = 0.8 + 0.2 * Math.sin(time * 2.4 + o.pos.x);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);

    const g = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r);
    g.addColorStop(0, 'rgba(255, 162, 74, 0.11)');
    g.addColorStop(0.75, 'rgba(255, 140, 52, 0.05)');
    g.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = withAlpha('#ffa24a', 0.28 * pulse);
    ctx.setLineDash([7, 9]);
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }
};

// ===========================================================================
// CATEGORY III — GREED, ESCALATION & PUSH-YOUR-LUCK WAGERS
// ===========================================================================

const bloodChalice: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { stage?: number; spent?: boolean };
  const { ctx, time } = env;
  const stage = Math.max(0, Math.min(2, p.stage ?? 0));
  const spent = !!p.spent;

  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 17 + o.pos.y * 31) | 0) & 0x3ff;
    const boil = 0.8 + 0.2 * Math.sin(time * (4.0 + stage * 2.4) + seed);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    // Octagonal black-basalt sacrificial plinth
    ctx.fillStyle = '#242024';
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const rr = r * 0.98;
      if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = spent ? '#382a2c' : '#583842';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 4 carved blood-runoff channels along cardinal axes
    ctx.strokeStyle = spent
      ? '#3e1e22'
      : stage === 0
        ? '#46282e'
        : stage === 1
          ? '#a81c36'
          : '#ff284c';
    ctx.lineWidth = stage >= 2 ? 2.6 : 1.9;
    for (let c = 0; c < 4; c++) {
      const a = (c / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54);
      ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
      ctx.stroke();
    }

    // Inner obsidian chalice rim + dark cavity
    ctx.fillStyle = '#483a40';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#140c10';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2); ctx.fill();

    if (spent) {
      // Cloven cracked chalice bowl after 3rd-tap climax
      ctx.strokeStyle = '#090608';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, -r * 0.24);
      ctx.lineTo(0, r * 0.08);
      ctx.lineTo(r * 0.7, -r * 0.18);
      ctx.stroke();
    } else if (stage > 0) {
      // Blood fill: 1/3 = dark crimson pool; 2/3 = brimming boiling scarlet vortex!
      const fillR = Math.max(2, stage === 1 ? r * 0.38 : r * 0.56);
      const g = ctx.createRadialGradient(-fillR * 0.2, -fillR * 0.2, 1, 0, 0, fillR);
      g.addColorStop(0, stage === 2 ? '#ff6880' : '#d82848');
      g.addColorStop(0.7, stage === 2 ? '#d91638' : '#8c1228');
      g.addColorStop(1, '#4a0814');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, fillR * (stage === 2 ? boil : 1), 0, Math.PI * 2); ctx.fill();

      if (stage === 2) {
        // Simmering blood bubbles warning of the 3rd-tap climax
        for (let b = 0; b < 3; b++) {
          const ph = (time * 1.4 + b * 0.33) % 1;
          const ba = b * 2.1 + time * 1.5;
          ctx.strokeStyle = withAlpha('#ff9eb0', (1 - ph) * 0.9);
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(Math.cos(ba) * r * 0.22, Math.sin(ba) * r * 0.22, r * (0.07 + ph * 0.14), 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }
};

const chainedCage: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { mood?: 'calm' | 'feral'; chains?: number };
  const { ctx, time } = env;
  const mood = p.mood ?? 'calm';
  const chains = Math.max(0, Math.min(3, p.chains ?? 3));

  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 23 + o.pos.y * 19) | 0) & 0x3ff;
    // Feral cages violently rattle in their chains!
    const rattle = chains > 0 && mood === 'feral' ? Math.sin(time * 28 + seed) * 1.35 : 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    // Stone floor pad
    ctx.fillStyle = '#383634';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1c1a18';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 3 outer ground stakes + heavy iron anchor chains (snapping away 3 -> 2 -> 1 -> 0)
    for (let c = 0; c < 3; c++) {
      const a = -Math.PI / 2 + (c / 3) * Math.PI * 2;
      const sx = Math.cos(a) * r * 1.18;
      const sy = Math.sin(a) * r * 1.18;
      ctx.fillStyle = '#4e545e';
      ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, Math.PI * 2); ctx.fill();

      if (c < chains) {
        ctx.strokeStyle = '#8a94a6';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([3.2, 2.0]);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.56 + rattle, Math.sin(a) * r * 0.56);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    if (chains === 0) {
      // Opened cage: dark floor + swung-open iron door gate on the right!
      ctx.strokeStyle = '#525864';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, Math.PI * 0.28, Math.PI * 1.72);
      ctx.stroke();
      // Open gate leaf swung outward
      ctx.save();
      ctx.translate(r * 0.45, -r * 0.5);
      ctx.rotate(0.75);
      ctx.strokeRect(0, 0, r * 0.65, r * 0.16);
      ctx.restore();
      ctx.restore();
      continue;
    }

    ctx.translate(rattle, 0);

    // Prisoner Tell inside the bars (Show, Don't Tell!)
    if (mood === 'calm') {
      // Gentle pale-cyan & warm-gold spirit lantern motes orbiting calmly
      const orbA = time * 1.4 + seed;
      ctx.fillStyle = 'rgba(124, 232, 255, 0.35)';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#bff6ff';
      ctx.beginPath();
      ctx.arc(Math.cos(orbA) * r * 0.16, Math.sin(orbA) * r * 0.16, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Feral crimson shadow + twin glaring predator eyes behind the bars!
      ctx.fillStyle = 'rgba(140, 18, 32, 0.48)';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff2e44';
      ctx.beginPath();
      ctx.arc(-r * 0.17, -r * 0.06, 2.2, 0, Math.PI * 2);
      ctx.arc(r * 0.17, -r * 0.06, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Iron cage bars + heavy top crown ring
    ctx.strokeStyle = '#58606e';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#8c96a8';
    for (let b = 0; b < 8; b++) {
      const ba = (b / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(ba) * r * 0.68, Math.sin(ba) * r * 0.68, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crossed top roof bars
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-r * 0.66, 0); ctx.lineTo(r * 0.66, 0);
    ctx.moveTo(0, -r * 0.66); ctx.lineTo(0, r * 0.66);
    ctx.stroke();

    ctx.restore();
  }
};

const musterInstrument: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as {
    style?: 'flesh' | 'gong' | 'chime' | 'drum' | 'spire';
    spent?: boolean;
    accent?: ColorSpec;
    frame?: ColorSpec;
  };
  const { ctx, theme, time } = env;
  const style = p.style ?? 'gong';
  const spent = !!p.spent;
  const accent = resolveColor(p.accent, theme, '#f0b84c');
  const frame = resolveColor(p.frame, theme, '#5c422c');

  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 19 + o.pos.y * 23) | 0) & 0x3ff;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    if (style === 'flesh') {
      // Visceral Nerve-Tympanum (Flesh / Caul): 3 curved bone-and-muscle appendage stalks
      // stretching a wet, throbbing veined membrane sac — zero metal or bronze bell frame!
      const throb = spent ? 0.86 : 0.94 + 0.1 * Math.sin(time * 4.8 + seed);

      // Basal fleshy callus pad
      ctx.fillStyle = '#421422';
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const rr = r * (0.94 + 0.12 * Math.sin(a * 3 + seed));
        if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();

      // Stretched visceral tympanic membrane + branching crimson veins
      ctx.fillStyle = spent ? '#4e1828' : '#a8264e';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72 * throb, 0, Math.PI * 2);
      ctx.fill();

      if (!spent) {
        ctx.fillStyle = '#e84878';
        ctx.beginPath();
        ctx.arc(-r * 0.1, -r * 0.08, r * 0.38 * throb, 0, Math.PI * 2);
        ctx.fill();
        // Branching dark-crimson capillary veins across the taut membrane
        ctx.strokeStyle = '#680e28';
        ctx.lineWidth = 1.25;
        for (let v = 0; v < 4; v++) {
          const va = v * 1.57 + 0.35;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(
            Math.cos(va + 0.35) * r * 0.36,
            Math.sin(va + 0.35) * r * 0.36,
            Math.cos(va) * r * 0.64 * throb,
            Math.sin(va) * r * 0.64 * throb,
          );
          ctx.stroke();
        }
        // Glistening wet mucoid highlight + yellow-pink nerve ganglion
        ctx.fillStyle = '#ffd2de';
        ctx.beginPath();
        ctx.ellipse(-r * 0.2, -r * 0.2, r * 0.18, r * 0.09, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe88a';
        ctx.beginPath();
        ctx.arc(r * 0.14, r * 0.1, 1.9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Ruptured slack slit after squelching
        ctx.strokeStyle = '#1e060c';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-r * 0.38, -r * 0.12);
        ctx.quadraticCurveTo(0, r * 0.14, r * 0.38, -r * 0.08);
        ctx.stroke();
      }

      // 3 anchoring appendage stalks & sinew tendons gripping the membrane
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + (i / 3) * Math.PI * 2;
        ctx.strokeStyle = '#d4b8a8'; // bone-tendon attachment
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36);
        ctx.lineTo(Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08);
        ctx.stroke();

        ctx.fillStyle = frame;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (style === 'gong') {
      // Legion Bronze Muster-Gong: twin timber pillars + top crossbar + sun-disc bronze gong + mallet.
      ctx.fillStyle = frame;
      ctx.fillRect(-r * 1.08, -r * 0.18, r * 2.16, r * 0.36);
      ctx.strokeStyle = '#24180e';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-r * 1.08, -r * 0.18, r * 2.16, r * 0.36);

      // End posts
      ctx.fillStyle = shade(frame, -0.2);
      ctx.beginPath();
      ctx.arc(-r * 0.95, 0, r * 0.28, 0, Math.PI * 2);
      ctx.arc(r * 0.95, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();

      // Suspended hammered bronze gong disc (viewed slightly tilted from top-down)
      ctx.fillStyle = spent ? shade(accent, -0.35) : accent;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.08, r * 0.64, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3a2810';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Central boss button + padded striker mallet slung on frame
      ctx.fillStyle = spent ? '#6e5834' : '#fff0a8';
      ctx.beginPath(); ctx.arc(0, r * 0.08, r * 0.18, 0, Math.PI * 2); ctx.fill();
      if (!spent) {
        ctx.strokeStyle = '#7a5434';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(r * 0.88, r * 0.16);
        ctx.lineTo(r * 0.36, r * 0.56);
        ctx.stroke();
        ctx.fillStyle = '#c83e32';
        ctx.beginPath(); ctx.arc(r * 0.34, r * 0.58, r * 0.15, 0, Math.PI * 2); ctx.fill();
      }
    } else if (style === 'chime') {
      // Ossuary Femur-Carillon: crooked iron arch + 4 swaying bleached bone chimes.
      ctx.strokeStyle = frame;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.96, r * 0.32);
      ctx.quadraticCurveTo(0, -r * 0.72, r * 0.96, r * 0.32);
      ctx.stroke();

      for (let b = 0; b < 4; b++) {
        const bx = (b - 1.5) * r * 0.44;
        const sway = spent ? 0 : Math.sin(time * 2.8 + b * 1.3 + seed) * 2.2;
        ctx.strokeStyle = spent ? '#78746c' : '#e6dfd0';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(bx, -r * 0.18);
        ctx.lineTo(bx + sway, r * 0.46);
        ctx.stroke();
        if (!spent) {
          ctx.fillStyle = accent;
          ctx.beginPath(); ctx.arc(bx + sway, r * 0.48, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (style === 'drum') {
      // Highland Hide War-Drum: oak barrel rim + sinew-lashed rawhide head + clan spiral + horn.
      ctx.fillStyle = frame;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = spent ? '#7a7062' : '#d8ccb4';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2); ctx.fill();
      // Sinew V-lashings around rim
      ctx.strokeStyle = '#3a2818';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
        ctx.lineTo(Math.cos(a + 0.35) * r * 0.94, Math.sin(a + 0.35) * r * 0.94);
        ctx.stroke();
      }
      if (!spent) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.36, 0, Math.PI * 1.65); ctx.stroke();
      }
    } else {
      // Harmonic Crystal Tuning-Spire: stone base + twin faceted quartz prongs + standing wave arc.
      ctx.fillStyle = '#363244';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2); ctx.fill();
      for (const side of [-1, 1]) {
        ctx.fillStyle = spent ? '#584e68' : accent;
        ctx.beginPath();
        ctx.moveTo(side * r * 0.44, -r * 0.56);
        ctx.lineTo(side * r * 0.66, 0);
        ctx.lineTo(side * r * 0.44, r * 0.56);
        ctx.lineTo(side * r * 0.22, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.0;
        if (!spent) ctx.stroke();
      }
      if (!spent) {
        ctx.strokeStyle = '#fff0ff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-r * 0.26, 0);
        ctx.quadraticCurveTo(0, Math.sin(time * 9) * r * 0.25, r * 0.26, 0);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
};

/** Ground Muster Challenge arena ring — organic peristaltic lobes for Flesh,
 *  resonant sonic boundary for Gong / Chime / Drum / Spire! */
const musterChallengeRing: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { style?: string; accent?: ColorSpec };
  const { ctx, theme, time } = env;
  const isFlesh = p.style === 'flesh';
  const accent = resolveColor(p.accent, theme, '#f0b84c');

  for (const o of group) {
    const r = o.radius;
    const pulse = 0.8 + 0.2 * Math.sin(time * 3.4 + o.pos.x);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);

    if (isFlesh) {
      // Peristaltic wobbling visceral ring for Flesh/Caul instruments!
      ctx.strokeStyle = withAlpha(accent, 0.42 * pulse);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      const segs = 36;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const wobble = r * (0.96 + 0.045 * Math.sin(a * 7 + time * 4.2));
        if (i === 0) ctx.moveTo(Math.cos(a) * wobble, Math.sin(a) * wobble);
        else ctx.lineTo(Math.cos(a) * wobble, Math.sin(a) * wobble);
      }
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.strokeStyle = withAlpha(accent, 0.36 * pulse);
      ctx.lineWidth = 2.0;
      ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }
};

const sinkingCoffer: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as {
    substrate?: string;
    depth?: number;
    state?: 'sinking' | 'opened' | 'submerged';
    pool?: ColorSpec;
    rim?: ColorSpec;
  };
  const { ctx, theme, time } = env;
  const depth = Math.max(0, Math.min(4, p.depth ?? 0));
  const state = p.state ?? 'sinking';
  const pool = resolveColor(p.pool, theme, '#283022');
  const rim = resolveColor(p.rim, theme, '#566246');

  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 17 + o.pos.y * 29) | 0) & 0x3ff;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);

    // Swirling quicksand / mire / slag / rift sink-pool beneath the coffer
    const poolR = state === 'submerged' ? r * 0.95 : r * (0.85 + depth * 0.08);
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.arc(0, 0, poolR, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = withAlpha(rim, state === 'submerged' ? 0.45 : 0.72);
    ctx.lineWidth = 1.6;
    for (let s = 0; s < 2; s++) {
      const a0 = time * (state === 'sinking' ? 2.4 : 0.6) + s * Math.PI + seed;
      ctx.beginPath();
      ctx.arc(0, 0, poolR * (0.55 + s * 0.28), a0, a0 + 1.8);
      ctx.stroke();
    }

    if (state === 'submerged') {
      // Only rising air/mire bubbles remain where the coffer sank!
      ctx.fillStyle = rim;
      for (let b = 0; b < 3; b++) {
        const ba = b * 2.1 + seed;
        ctx.beginPath();
        ctx.arc(Math.cos(ba) * r * 0.24, Math.sin(ba) * r * 0.24, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      continue;
    }

    // Coffer body: tilts & shrinks progressively into the vortex as depth climbs 0 -> 3!
    const sinkScale = state === 'opened' ? 0.94 : 1 - depth * 0.14;
    const tilt = (o.rot ?? 0) + (state === 'sinking' ? depth * 0.14 : 0);
    ctx.save();
    ctx.rotate(tilt);
    ctx.scale(sinkScale, sinkScale);

    const cw = r * 1.24, ch = r * 0.82;
    ctx.fillStyle = '#5e4026';
    ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    ctx.strokeStyle = '#26180c';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(-cw / 2, -ch / 2, cw, ch);

    if (state === 'opened') {
      // Thrown-open chest interior with warm golden glint
      ctx.fillStyle = '#181008';
      ctx.fillRect(-cw * 0.4, -ch * 0.34, cw * 0.8, ch * 0.68);
      ctx.fillStyle = '#ffd86b';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2); ctx.fill();
    } else {
      // Gilt iron bands & lockplate glinting above the rising mud/sand line
      ctx.fillStyle = '#cfa44e';
      ctx.fillRect(-cw * 0.34, -ch / 2, 3.2, ch);
      ctx.fillRect(cw * 0.34 - 3.2, -ch / 2, 3.2, ch);
      ctx.fillStyle = '#ffe484';
      ctx.fillRect(-3.2, -3.2, 6.4, 6.4);

      if (depth > 0) {
        // Mud / sand / slag creeping up over the lower corner of the sinking chest!
        ctx.fillStyle = withAlpha(pool, 0.88);
        ctx.beginPath();
        ctx.ellipse(cw * 0.2, ch * 0.28, cw * (0.28 + depth * 0.12), ch * (0.22 + depth * 0.1), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.restore();
  }
};

// ===========================================================================
// 18. CATEGORY IV #12: BIOME VOLATILE CASKS & DANGER RINGS
// ===========================================================================

interface VolatileCaskParams {
  style?: string;
  state?: string;
  body?: string;
  glow?: string;
}

const volatileCask: GroupPainter = (env, list, def) => {
  const { ctx, time: t } = env;
  const p = (def.params ?? {}) as VolatileCaskParams;
  const style = p.style ?? 'powder_keg';
  const state = p.state ?? 'intact';
  const bodyCol = p.body ?? '#6e4a30';
  const glowCol = p.glow ?? '#ff8a38';
  for (const o of list) {
    const r = o.radius;

    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);

    if (state === 'spent') {
      // Scorched crater / ruptured husk scar on the ground
      ctx.rotate(o.rot ?? 0);
      ctx.fillStyle = style === 'bile_cyst' ? 'rgba(68, 12, 22, 0.72)'
        : style === 'spore_bladder' ? 'rgba(26, 48, 22, 0.68)'
        : 'rgba(20, 16, 14, 0.72)';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.18, r * 0.96, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = withAlpha(glowCol, 0.28);
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35);
        ctx.lineTo(Math.cos(a) * r * 1.08, Math.sin(a) * r * 0.92);
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }

    const primed = state === 'primed';
    const swell = primed ? 1 + 0.11 * Math.abs(Math.sin(t * 14 + o.pos.x)) : 1;
    ctx.rotate(o.rot ?? 0);
    ctx.scale(swell, swell);

    if (style === 'powder_keg') {
      // Iron-hooped oak blackpowder barrel
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.98, r * 0.84, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#24160c';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Wood stave lines
      ctx.strokeStyle = 'rgba(28, 16, 8, 0.55)';
      ctx.lineWidth = 1.1;
      for (const sy of [-0.42, 0, 0.42]) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.88, sy * r);
        ctx.lineTo(r * 0.88, sy * r);
        ctx.stroke();
      }

      // Twin riveted iron hoops
      ctx.fillStyle = '#4a525e';
      ctx.fillRect(-r * 0.52, -r * 0.8, 3.2, r * 1.6);
      ctx.fillRect(r * 0.52 - 3.2, -r * 0.8, 3.2, r * 1.6);

      // Fuse bung + hazard powder-horn / ember glow
      ctx.fillStyle = primed ? glowCol : '#d86e28';
      ctx.beginPath();
      ctx.arc(0, -r * 0.1, r * (primed ? 0.28 : 0.2), 0, Math.PI * 2);
      ctx.fill();
      if (primed) {
        ctx.strokeStyle = '#fff2a6';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.1);
        ctx.quadraticCurveTo(r * 0.35, -r * 0.55, r * 0.62, -r * 0.42);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(r * 0.62, -r * 0.42, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (style === 'spore_bladder') {
      // Bloated translucent marsh spore-bladder with glowing green pustules
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.04, r * 0.94, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1c3018';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      for (const [px, py, pr] of [[-0.32, -0.24, 0.26], [0.34, 0.18, 0.22], [-0.12, 0.34, 0.2], [0.15, -0.32, 0.18]] as const) {
        ctx.fillStyle = withAlpha(glowCol, primed ? 0.92 : 0.65);
        ctx.beginPath();
        ctx.arc(px * r, py * r, pr * r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (style === 'magma_pod') {
      // Basalt magma-pod glowing fiercely through crust fissures
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const rr = r * (i % 2 === 0 ? 1.02 : 0.88);
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1e0e0a';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.strokeStyle = primed ? '#fff0a0' : glowCol;
      ctx.lineWidth = primed ? 2.6 : 1.9;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.3);
      ctx.lineTo(0, 0.08 * r);
      ctx.lineTo(r * 0.58, -r * 0.22);
      ctx.moveTo(0, 0.08 * r);
      ctx.lineTo(-r * 0.12, r * 0.62);
      ctx.stroke();
    } else if (style === 'arc_cell') {
      // Brass-ribbed octagonal crystal arc-cell
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * r * 0.96, py = Math.sin(a) * r * 0.96;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9e8448';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      ctx.fillStyle = primed ? '#ffffff' : glowCol;
      ctx.beginPath();
      ctx.arc(0, 0, r * (primed ? 0.48 : 0.36), 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 'bile_cyst': Throbbing crimson sanguine cyst with arterial tendrils
      ctx.strokeStyle = '#4e101c';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18);
        ctx.stroke();
      }
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.0, r * 0.9, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = withAlpha(glowCol, primed ? 0.95 : 0.72);
      ctx.beginPath();
      ctx.ellipse(-r * 0.14, -r * 0.12, r * 0.52, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
};

interface VolatileCaskRingParams {
  style?: string;
  glow?: string;
}

const volatileCaskRing: GroupPainter = (env, list, def) => {
  const { ctx, time: t } = env;
  const p = (def.params ?? {}) as VolatileCaskRingParams;
  const glow = p.glow ?? '#ff8a38';
  for (const o of list) {
    const r = o.radius; // exact blast radius (drawn == tested!)
    const pulse = 0.5 + 0.5 * Math.sin(t * 16 + o.pos.x);

    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);

    const grad = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r);
    grad.addColorStop(0, withAlpha(glow, 0.04));
    grad.addColorStop(0.82, withAlpha(glow, 0.11 + pulse * 0.08));
    grad.addColorStop(1, withAlpha(glow, 0.28 + pulse * 0.14));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = withAlpha(glow, 0.62 + pulse * 0.28);
    ctx.lineWidth = 2.2;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }
};

// ===========================================================================
// 19. CATEGORY IV #13: DORMANT LEY-CAPACITORS & TURRET PERIMETER RINGS
// ===========================================================================

interface LeyCapacitorParams {
  stage?: number;
  tone?: string;
  core?: string;
  rim?: string;
}

const leyCapacitor: GroupPainter = (env, list, def) => {
  const { ctx, time: t } = env;
  const p = (def.params ?? {}) as LeyCapacitorParams;
  const stage = Number.isFinite(p.stage) ? Number(p.stage) : 0;
  const core = p.core ?? '#7a8494';
  const rim = p.rim ?? '#525a68';
  for (const o of list) {
    const r = o.radius;

    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);

    // Stepped octagonal stone-and-brass plinth base
    ctx.fillStyle = '#2c303a';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = Math.cos(a) * r * 1.06, py = Math.sin(a) * r * 0.92 + 3;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#786844';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Tapered obsidian conductive obelisk shaft
    ctx.fillStyle = stage === 4 ? '#222026' : '#363c4a';
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, r * 0.42);
    ctx.lineTo(-r * 0.42, -r * 1.28);
    ctx.lineTo(r * 0.42, -r * 1.28);
    ctx.lineTo(r * 0.62, r * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#181b22';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 3 segmented horizontal charge bands (wordless 1 -> 2 -> 3 charge gauge!)
    for (let b = 1; b <= 3; b++) {
      const lit = stage >= b && stage < 4;
      const by = r * 0.22 - (b - 1) * (r * 0.44);
      const bw = r * (0.54 - (b - 1) * 0.06);
      ctx.fillStyle = lit ? core : 'rgba(20, 24, 30, 0.85)';
      ctx.fillRect(-bw, by - 2.3, bw * 2, 4.6);
      if (lit) {
        ctx.strokeStyle = rim;
        ctx.lineWidth = 1.1;
        ctx.strokeRect(-bw, by - 2.3, bw * 2, 4.6);
      }
    }

    // Crown crystal prism
    const bob = stage === 3 ? Math.sin(t * 5.5 + o.pos.x) * 2.5 : 0;
    ctx.save();
    ctx.translate(0, -r * 1.48 + bob);
    ctx.fillStyle = stage === 0 ? '#4e5868' : stage === 4 ? '#343038' : core;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.56);
    ctx.lineTo(r * 0.42, 0);
    ctx.lineTo(0, r * 0.48);
    ctx.lineTo(-r * 0.42, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = stage >= 1 && stage <= 3 ? '#ffffff' : '#20242c';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Active arc-turret corona filaments
    if (stage === 3) {
      ctx.strokeStyle = withAlpha(rim, 0.85);
      ctx.lineWidth = 1.7;
      for (let k = 0; k < 4; k++) {
        const a = t * 2.8 + (k / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, a, a + 0.9);
        ctx.stroke();
      }
    }
    ctx.restore();

    ctx.restore();
  }
};

interface LeyTurretRingParams {
  tone?: string;
  core?: string;
  rim?: string;
}

const leyTurretRing: GroupPainter = (env, list, def) => {
  const { ctx, time: t } = env;
  const p = (def.params ?? {}) as LeyTurretRingParams;
  const core = p.core ?? '#ffe868';
  const rim = p.rim ?? '#78d8ff';
  for (const o of list) {
    const r = o.radius; // exact LEY_TURRET_RADIUS = 235px (drawn == tested!)

    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);

    ctx.strokeStyle = withAlpha(core, 0.42);
    ctx.lineWidth = 2.0;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 6 slowly revolving conduit tick-nodes along the exact turret perimeter
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * 0.35;
      const nx = Math.cos(a) * (r - 1), ny = Math.sin(a) * (r - 1);
      ctx.fillStyle = withAlpha(rim, 0.75);
      ctx.beginPath();
      ctx.arc(nx, ny, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
};

// ===========================================================================
// 20. CATEGORY IV #14: CHOCKED DEADFALLS, CHOCKS, GROOVES & TRACK RIDERS
// ===========================================================================

interface DeadfallCradleParams {
  style?: string;
  state?: string;
  accent?: string;
}

const deadfallCradle: GroupPainter = (env, list, def) => {
  const { ctx } = env;
  const p = (def.params ?? {}) as DeadfallCradleParams;
  const style = p.style ?? 'timber_stack';
  const state = p.state ?? 'armed';
  const accent = p.accent ?? '#c89456';
  for (const o of list) {
    const r = o.radius;

    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    // Base skid rails / stone cradle frame (remains visible even when spent!)
    ctx.fillStyle = '#463424';
    ctx.fillRect(-r * 0.9, -r * 1.15, r * 1.8, 4.5);
    ctx.fillRect(-r * 0.9, r * 1.15 - 4.5, r * 1.8, 4.5);

    if (state === 'spent') {
      ctx.strokeStyle = 'rgba(20, 14, 10, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-r * 0.75, -r * 0.95, r * 1.5, r * 1.9);
      ctx.restore();
      continue;
    }

    if (style === 'timber_stack') {
      // Three heavy iron-chained quarry logs poised to roll along +X!
      for (const lx of [-0.36, 0.08, -0.14]) {
        ctx.fillStyle = '#785230';
        ctx.fillRect(lx * r - 5, -r * 1.25, 10, r * 2.5);
        ctx.strokeStyle = '#2a1a0e';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(lx * r - 5, -r * 1.25, 10, r * 2.5);
        // Cut end-grain rings
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.arc(lx * r, -r * 1.25, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(lx * r, r * 1.25, 4.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (style === 'ridge_boulder') {
      ctx.fillStyle = '#6c7480';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rr = r * (i % 2 === 0 ? 1.16 : 0.98);
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#2a3038';
      ctx.lineWidth = 2.0;
      ctx.stroke();
    } else if (style === 'bone_chandelier') {
      // Spiked wrought-iron wheel studded with skulls & bone-candles
      ctx.strokeStyle = '#48505c';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // 'slag_ladle': Iron foundry crucible brimming with molten orange slag
      ctx.fillStyle = '#383238';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#181418';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(r * 0.08, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff0a4';
      ctx.beginPath();
      ctx.arc(r * 0.16, -r * 0.1, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
};

interface DeadfallChockParams {
  style?: string;
  chock?: string;
  accent?: string;
}

const deadfallChock: GroupPainter = (env, list, def) => {
  const { ctx, time: t } = env;
  const p = (def.params ?? {}) as DeadfallChockParams;
  const chockCol = p.chock ?? '#e0aa5e';
  for (const o of list) {
    const r = o.radius;
    const glint = 0.7 + 0.3 * Math.sin(t * 4.2 + o.pos.y);

    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    // Distinct triangular wedge / anchor pin holding the deadfall under tension!
    ctx.fillStyle = chockCol;
    ctx.beginPath();
    ctx.moveTo(r * 0.95, 0);
    ctx.lineTo(-r * 0.85, -r * 0.78);
    ctx.lineTo(-r * 0.85, r * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#24180e';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Tension iron pin highlight (makes the brittle target crystal-clear without text!)
    ctx.fillStyle = withAlpha('#fff4c2', glint);
    ctx.beginPath();
    ctx.arc(-r * 0.25, 0, 3.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
};

interface DeadfallGrooveParams {
  style?: string;
  accent?: string;
  length?: number;
}

const deadfallGroove: GroupPainter = (env, list, def) => {
  const { ctx } = env;
  const p = (def.params ?? {}) as DeadfallGrooveParams;
  const accent = p.accent ?? '#c89456';
  const fallbackLen = Number.isFinite(p.length) ? Number(p.length) : 240;
  for (const o of list) {
    const len = Math.max(48, o.radius > 30 ? o.radius : fallbackLen);

    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    // Twin physical skid-ruts / scorch grooves pointing down the deadfall's exact runway!
    ctx.strokeStyle = 'rgba(20, 16, 12, 0.32)';
    ctx.lineWidth = 4.5;
    ctx.setLineDash([16, 10]);
    for (const gy of [-13, 13]) {
      ctx.beginPath();
      ctx.moveTo(16, gy);
      ctx.lineTo(len, gy);
      ctx.stroke();
    }
    ctx.strokeStyle = withAlpha(accent, 0.22);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(len * 0.92, 0);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }
};

interface DeadfallRiderParams {
  style?: string;
  beamHw?: number;
  beamHh?: number;
  accent?: string;
}

const deadfallRider: GroupPainter = (env, list, def) => {
  const { ctx } = env;
  const p = (def.params ?? {}) as DeadfallRiderParams;
  const style = p.style ?? 'ridge_boulder';
  const accent = p.accent ?? '#c89456';
  for (const o of list) {

    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    if (style === 'timber_stack') {
      // Honest rect footprint [-beamHw..+beamHw, -beamHh..+beamHh] (18 x 36)!
      const hw = Number.isFinite(p?.beamHw) ? Number(p!.beamHw) : 18;
      const hh = Number.isFinite(p?.beamHh) ? Number(p!.beamHh) : 36;
      ctx.fillStyle = '#785230';
      ctx.fillRect(-hw, -hh, hw * 2, hh * 2);
      ctx.strokeStyle = '#28180c';
      ctx.lineWidth = 2.0;
      ctx.strokeRect(-hw, -hh, hw * 2, hh * 2);
      ctx.fillStyle = '#4e5662';
      ctx.fillRect(-hw, -hh * 0.55, hw * 2, 4);
      ctx.fillRect(-hw, hh * 0.55 - 4, hw * 2, 4);
      ctx.fillStyle = accent;
      for (const lx of [-hw * 0.5, hw * 0.45]) {
        ctx.beginPath(); ctx.arc(lx, -hh + 4, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(lx, hh - 4, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (style === 'slag_ladle') {
      // Honest rect footprint [-beamHw..+beamHw, -beamHh..+beamHh] (20 x 34)!
      const hw = Number.isFinite(p?.beamHw) ? Number(p!.beamHw) : 20;
      const hh = Number.isFinite(p?.beamHh) ? Number(p!.beamHh) : 34;
      ctx.fillStyle = '#5c1e12';
      ctx.fillRect(-hw, -hh, hw * 2, hh * 2);
      ctx.fillStyle = accent;
      ctx.fillRect(-hw * 0.82, -hh * 0.88, hw * 1.64, hh * 1.76);
      ctx.fillStyle = '#fff0a4';
      ctx.fillRect(-hw * 0.35, -hh * 0.68, hw * 0.7, hh * 1.36);
    } else if (style === 'bone_chandelier') {
      const r = o.radius;
      ctx.strokeStyle = '#4a525e';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.strokeStyle = '#383e48';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, 4.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // 'ridge_boulder': Honest disc r = 26!
      const r = o.radius;
      ctx.fillStyle = '#6c7480';
      ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const rr = r * (i % 2 === 0 ? 1.0 : 0.88);
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#283038';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -r * 0.25);
      ctx.lineTo(r * 0.35, r * 0.3);
      ctx.stroke();
    }

    ctx.restore();
  }
};

// ===========================================================================
// CATEGORY V PAINTERS: FALLEN ADVENTURERS, CARAVANS, MAWS & SMUGGLER CAMPS
// ===========================================================================

const fallenAdventurer: GroupPainter = (env, list, def) => {
  const { ctx, time } = env;
  const p = (def.params ?? {}) as { style?: string; state?: string; primary?: string; accent?: string };
  const style = p.style ?? 'shieldbearer';
  const ready = p.state !== 'spent';
  const primary = p.primary ?? '#7a8694';
  const accent = p.accent ?? '#e2b866';
  const glint = 0.55 + 0.45 * Math.sin(time * 2.8);

  for (const o of list) {
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot) ctx.rotate(o.rot);
    const r = o.radius;

    // Weathered cloak / turf stain base
    ctx.fillStyle = ready ? 'rgba(26, 22, 20, 0.55)' : 'rgba(26, 22, 20, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, r * 0.96, r * 0.72, 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Tattered traveler cloak fold
    ctx.fillStyle = primary;
    ctx.globalAlpha = ready ? 0.92 : 0.62;
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, 3);
    ctx.quadraticCurveTo(-r * 0.15, -r * 0.62, r * 0.62, -r * 0.18);
    ctx.quadraticCurveTo(r * 0.48, r * 0.58, -r * 0.58, r * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1d1a1e';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.globalAlpha = 1;

    if (style === 'shieldbearer') {
      // Kite shield + crossed broken spear shafts
      ctx.strokeStyle = '#6c5238';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.55);
      ctx.lineTo(r * 0.72, r * 0.52);
      ctx.moveTo(-r * 0.65, r * 0.58);
      ctx.lineTo(r * 0.68, -r * 0.45);
      ctx.stroke();

      const shiftX = ready ? 0 : 4;
      ctx.fillStyle = '#5c6674';
      ctx.beginPath();
      ctx.moveTo(-7 + shiftX, -9);
      ctx.lineTo(7 + shiftX, -9);
      ctx.lineTo(8 + shiftX, 1);
      ctx.lineTo(0 + shiftX, 11);
      ctx.lineTo(-8 + shiftX, 1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ready ? accent : '#383e48';
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // Shield boss
      ctx.fillStyle = ready ? accent : '#6e685c';
      ctx.beginPath();
      ctx.arc(shiftX, -1, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'arcanist') {
      // Cracked focus staff + scattered parchment scrolls + arcane crystal
      ctx.strokeStyle = '#583e2c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.82, r * 0.36);
      ctx.lineTo(r * 0.68, -r * 0.42);
      ctx.stroke();

      // Crystal finial at staff head
      ctx.fillStyle = ready ? accent : '#4a6070';
      ctx.beginPath();
      ctx.moveTo(r * 0.78, -r * 0.5);
      ctx.lineTo(r * 0.56, -r * 0.54);
      ctx.lineTo(r * 0.54, -r * 0.28);
      ctx.lineTo(r * 0.76, -r * 0.3);
      ctx.closePath();
      ctx.fill();

      // Scroll tube
      ctx.fillStyle = '#dfd0ad';
      ctx.fillRect(-6, 2, 11, 4.5);
      ctx.strokeStyle = '#3a2c22';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-6, 2, 11, 4.5);
    } else if (style === 'zealot') {
      // Gilded reliquary casket + brass censer chain
      ctx.strokeStyle = '#9c8248';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([2.2, 2]);
      ctx.beginPath();
      ctx.arc(-4, 2, 7.5, -0.4, Math.PI * 1.1);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = ready ? '#8a5a2c' : '#4e3c2c';
      ctx.fillRect(-5, -7, 12, 9);
      ctx.strokeStyle = ready ? accent : '#6e624c';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-5, -7, 12, 9);
      if (!ready) {
        // Hinged open lid
        ctx.fillStyle = '#32241c';
        ctx.fillRect(-3.5, -5.5, 9, 6);
      }
    } else {
      // 'outrider': Recurve bow + spilled arrow quiver
      ctx.strokeStyle = '#7c5634';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-2, -1, r * 0.68, -Math.PI * 0.72, Math.PI * 0.58);
      ctx.stroke();

      // Quiver & fletched shafts
      ctx.fillStyle = '#5c4028';
      ctx.fillRect(-8, 1, 11, 5);
      ctx.strokeStyle = ready ? accent : '#7e8a74';
      ctx.lineWidth = 1.5;
      for (let a = 0; a < 3; a++) {
        ctx.beginPath();
        ctx.moveTo(2 + a * 2, 2 + a * 1.1);
        ctx.lineTo(9 + a * 2.2, -2 + a * 1.4);
        ctx.stroke();
      }
    }

    // Subtle Show-Don't-Tell loot glint when unsearched!
    if (ready) {
      ctx.globalAlpha = 0.75 * glint;
      ctx.fillStyle = '#fff6d6';
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(1.6, -1.6);
      ctx.lineTo(5.5, 0);
      ctx.lineTo(1.6, 1.6);
      ctx.lineTo(0, 5.5);
      ctx.lineTo(-1.6, 1.6);
      ctx.lineTo(-5.5, 0);
      ctx.lineTo(-1.6, -1.6);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
};

const caravanWain: GroupPainter = (env, list, def) => {
  const { ctx, time } = env;
  const p = (def.params ?? {}) as { style?: string; state?: string; frame?: string; accent?: string };
  const style = p.style ?? 'pack_ox';
  const state = p.state ?? 'intact';
  const frame = p.frame ?? '#7a5838';
  const accent = p.accent ?? '#f0b858';
  const pulse = 0.7 + 0.3 * Math.sin(time * 3.4);

  for (const o of list) {
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot) ctx.rotate(o.rot);
    const r = o.radius;

    if (state === 'wrecked') {
      // Splintered axle, broken wheel rim & spilledplank scraps
      ctx.fillStyle = 'rgba(28, 20, 16, 0.5)';
      ctx.beginPath();
      ctx.ellipse(0, 2, r * 1.05, r * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = frame;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -5);
      ctx.lineTo(r * 0.75, 6);
      ctx.moveTo(-r * 0.65, 7);
      ctx.lineTo(r * 0.6, -7);
      ctx.stroke();

      ctx.strokeStyle = '#3c3028';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-6, 5, 7, 0.3, Math.PI * 1.45);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // Wheels or iron sledge runners
    if (style === 'sled_elk') {
      ctx.strokeStyle = '#8fa0b2';
      ctx.lineWidth = 2.8;
      for (const sy of [-r * 0.62, r * 0.62]) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.92, sy);
        ctx.lineTo(r * 0.85, sy);
        ctx.quadraticCurveTo(r * 1.08, sy, r * 1.05, sy * 0.55);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#3a2a1e';
      for (const sy of [-r * 0.68, r * 0.68]) {
        ctx.fillRect(-6, sy - 2.2, 12, 4.4);
      }
    }

    // Cart bed / strongbox body
    ctx.fillStyle = frame;
    ctx.beginPath();
    ctx.roundRect(-r * 0.82, -r * 0.54, r * 1.64, r * 1.08, 4);
    ctx.fill();
    ctx.strokeStyle = '#1f1814';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Canvas tarp / lashed crates / strongbox bands
    ctx.fillStyle = style === 'pilgrim_steward' ? '#8c7e98' : style === 'sled_elk' ? '#9cb6c8' : '#cbb894';
    ctx.beginPath();
    ctx.roundRect(-r * 0.58, -r * 0.38, r * 1.05, r * 0.76, 3);
    ctx.fill();
    ctx.strokeStyle = '#2c241e';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Hanging beacon lantern on the front post (bright & steady when saved!)
    const lx = r * 0.64;
    const ly = -r * 0.32;
    ctx.fillStyle = accent;
    ctx.globalAlpha = state === 'saved' ? 0.95 : 0.75 * pulse;
    ctx.beginPath();
    ctx.arc(lx, ly, state === 'saved' ? 4.8 : 3.8, 0, Math.PI * 2);
    ctx.fill();
    if (state === 'saved') {
      ctx.globalAlpha = 0.32;
      ctx.beginPath();
      ctx.arc(lx, ly, 10.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
};

const ravenousMaw: GroupPainter = (env, list, def) => {
  const { ctx, time } = env;
  const p = (def.params ?? {}) as { style?: string; stage?: number; body?: string; gullet?: string };
  const style = p.style ?? 'root_maw';
  const stage = p.stage ?? 0; // 0..3 = hungry/gorging, 4 = bloomed!
  const body = p.body ?? '#3c5e34';
  const gullet = p.gullet ?? '#d84268';
  const bloomed = stage >= 4;
  const swell = bloomed ? 1.18 : 0.88 + stage * 0.08 + Math.sin(time * (2.6 + stage * 1.1)) * (0.03 + stage * 0.015);

  for (const o of list) {
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot) ctx.rotate(o.rot);
    const r = o.radius * swell;

    // Radiating root tendrils / bone ribs / slag fissures
    const lobes = style === 'carrion_idol' ? 6 : 7;
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      const len = bloomed ? r * 1.25 : r * (0.95 + (i % 2) * 0.16);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(a) * len * 0.48,
        Math.sin(a) * len * 0.48,
        len * 0.46,
        r * (bloomed ? 0.34 : 0.26),
        a,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.strokeStyle = '#1b161a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Central gullet / bloomed treasure heart
    const gRadius = bloomed ? r * 0.62 : r * (0.36 + stage * 0.07);
    ctx.fillStyle = bloomed ? '#ffe07a' : gullet;
    ctx.beginPath();
    ctx.arc(0, 0, gRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#241018';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Ring of inward-pointing teeth (flared outward if bloomed!)
    const teeth = 8;
    ctx.fillStyle = style === 'slag_gullet' ? '#ffd2a0' : '#efe6d2';
    for (let t = 0; t < teeth; t++) {
      const a = (t / teeth) * Math.PI * 2;
      const baseR = gRadius * (bloomed ? 1.05 : 0.98);
      const tipR = bloomed ? gRadius * 1.32 : gRadius * 0.42;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.18) * baseR, Math.sin(a - 0.18) * baseR);
      ctx.lineTo(Math.cos(a) * tipR, Math.sin(a) * tipR);
      ctx.lineTo(Math.cos(a + 0.18) * baseR, Math.sin(a + 0.18) * baseR);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
};

const ravenousMawRing: GroupPainter = (env, list, def) => {
  const { ctx, time } = env;
  const p = (def.params ?? {}) as { kills?: number; body?: string; gullet?: string };
  const litKills = p.kills ?? 0;
  const gullet = p.gullet ?? '#d84268';
  const body = p.body ?? '#3c5e34';
  const breathe = 0.24 + 0.08 * Math.sin(time * 2.4);

  for (const o of list) {
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    const r = o.radius; // exact drawn == tested 175px feeding circle!

    ctx.strokeStyle = body;
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 3.0;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, r - 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = gullet;
    ctx.globalAlpha = breathe + litKills * 0.04;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r - 5, 0, Math.PI * 2);
    ctx.stroke();

    // Small inward-pointing jaw ticks around the perimeter
    const ticks = 12;
    ctx.fillStyle = gullet;
    ctx.globalAlpha = 0.42;
    for (let i = 0; i < ticks; i++) {
      const a = (i / ticks) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.03) * r, Math.sin(a - 0.03) * r);
      ctx.lineTo(Math.cos(a) * (r - 9), Math.sin(a) * (r - 9));
      ctx.lineTo(Math.cos(a + 0.03) * r, Math.sin(a + 0.03) * r);
      ctx.closePath();
      ctx.fill();
    }

    // 6 diegetic Show-Don't-Tell perimeter gullet-buds (0..5 lit as corpses siphon in!)
    const totalBuds = 6;
    for (let b = 0; b < totalBuds; b++) {
      const ba = -Math.PI * 0.5 + (b / totalBuds) * Math.PI * 2;
      const bx = Math.cos(ba) * (r - 3.2);
      const by = Math.sin(ba) * (r - 3.2);
      const isLit = b < litKills;
      ctx.globalAlpha = isLit ? 0.94 : 0.45;
      ctx.fillStyle = isLit ? gullet : '#262024';
      ctx.beginPath();
      ctx.arc(bx, by, isLit ? 5.2 : 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isLit ? '#ffe07a' : body;
      ctx.lineWidth = isLit ? 1.6 : 1.2;
      ctx.stroke();
      if (isLit) {
        ctx.fillStyle = '#fff0a8';
        ctx.beginPath();
        ctx.arc(bx, by, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
};

const smugglerStash: GroupPainter = (env, list, def) => {
  const { ctx, time } = env;
  const p = (def.params ?? {}) as { state?: string };
  const state = p.state ?? 'ready';
  const ember = 0.65 + 0.35 * Math.sin(time * 4.2);

  for (const o of list) {
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot) ctx.rotate(o.rot);
    const r = o.radius;

    // Rolled canvas bedroll
    ctx.fillStyle = state === 'sprung' ? '#58483e' : '#7c5e42';
    ctx.beginPath();
    ctx.roundRect(-r * 0.85, -r * 0.68, r * 1.25, 7.5, 3.5);
    ctx.fill();
    ctx.strokeStyle = '#241a14';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Small camp stew-pot & ember stones
    ctx.fillStyle = '#32363e';
    ctx.beginPath();
    ctx.arc(-r * 0.42, r * 0.36, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (state === 'ready') {
      ctx.fillStyle = '#ff8a38';
      ctx.globalAlpha = 0.85 * ember;
      ctx.beginPath();
      ctx.arc(-r * 0.42, r * 0.36, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Contraband pack (bulging & buckled when ready, unbuckled when looted, net-torn when sprung!)
    ctx.fillStyle = state === 'ready' ? '#9e6b3b' : '#5e4834';
    ctx.beginPath();
    ctx.ellipse(r * 0.24, r * 0.14, state === 'ready' ? 8.8 : 7.2, state === 'ready' ? 7.8 : 6.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#221812';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    if (state === 'ready') {
      // Brass buckle glint
      ctx.fillStyle = '#f0c868';
      ctx.fillRect(r * 0.16, r * 0.06, 3.6, 3.6);
    } else if (state === 'sprung') {
      // Sprung snare-net cords splayed across the camp
      ctx.strokeStyle = '#c2b08a';
      ctx.lineWidth = 1.3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.7, i * 4.5);
        ctx.lineTo(r * 0.75, i * 4.5 + 3);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
};

const smugglerRigPeg: GroupPainter = (env, list, def) => {
  const { ctx } = env;
  const p = (def.params ?? {}) as { state?: string };
  const armed = p.state !== 'cut';

  for (const o of list) {
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot) ctx.rotate(o.rot); // +X points directly back toward the smuggler_stash!

    if (armed) {
      // Subtle taut metallic tripwire stretching 34px back to the contraband pack!
      ctx.strokeStyle = 'rgba(232, 220, 188, 0.62)';
      ctx.lineWidth = 1.35;
      ctx.setLineDash([4, 2.5]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(34, 0);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // Snapped slack wire curl on the turf
      ctx.strokeStyle = 'rgba(168, 158, 138, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(5, 3, 4.5, 0, Math.PI * 1.3);
      ctx.stroke();
    }

    // Wooden tripwire stake peg
    ctx.fillStyle = armed ? '#c89654' : '#6e583e';
    ctx.beginPath();
    ctx.roundRect(-4.5, -4.5, 9, 9, 2);
    ctx.fill();
    ctx.strokeStyle = '#241a12';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (armed) {
      // Tiny brass eyelet glint for observant eyes
      ctx.fillStyle = '#ffe088';
      ctx.beginPath();
      ctx.arc(1.5, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
};

PAINTERS.biomeWell = biomeWell;
PAINTERS.ritualPlinth = ritualPlinth;
PAINTERS.ritualSigilRing = ritualSigilRing;
PAINTERS.casketEffigy = casketEffigy;
PAINTERS.sealedWaystone = sealedWaystone;
PAINTERS.scavengerGrave = scavengerGrave;
PAINTERS.perchedCrow = perchedCrow;
PAINTERS.glitterHoard = glitterHoard;
PAINTERS.alchemistStill = alchemistStill;
PAINTERS.weaponPrepRack = weaponPrepRack;
PAINTERS.wayfarerHearth = wayfarerHearth;
PAINTERS.wayfarerEmberRing = wayfarerEmberRing;
PAINTERS.bloodChalice = bloodChalice;
PAINTERS.chainedCage = chainedCage;
PAINTERS.musterInstrument = musterInstrument;
PAINTERS.musterChallengeRing = musterChallengeRing;
PAINTERS.sinkingCoffer = sinkingCoffer;
PAINTERS.volatileCask = volatileCask;
PAINTERS.volatileCaskRing = volatileCaskRing;
PAINTERS.leyCapacitor = leyCapacitor;
PAINTERS.leyTurretRing = leyTurretRing;
PAINTERS.deadfallCradle = deadfallCradle;
PAINTERS.deadfallChock = deadfallChock;
PAINTERS.deadfallGroove = deadfallGroove;
PAINTERS.deadfallRider = deadfallRider;
PAINTERS.fallenAdventurer = fallenAdventurer;
PAINTERS.caravanWain = caravanWain;
PAINTERS.ravenousMaw = ravenousMaw;
PAINTERS.ravenousMawRing = ravenousMawRing;
PAINTERS.smugglerStash = smugglerStash;
PAINTERS.smugglerRigPeg = smugglerRigPeg;
