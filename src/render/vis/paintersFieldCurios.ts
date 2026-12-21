import { basinWater } from './waterSurface';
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
import { hash01, mix, shade, withAlpha } from './color';
import { mineralTrace, surfaceBeat, surfaceGlint, surfaceSeat } from './surfaceMotion';
import { drawEarthwork } from './earthworks';
import { drawBoneHeap } from './sceneryBodies';
import { fallenRoll, fallenTimber, fieldStone, knuckledBone, rootedStump } from './terrainProps';
import { drawCrystalFace, drawCutStone, propSurface } from './propSurface';
import { baked, drawGlow } from './sprites';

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
  pos: {x: number; y: number}, rot: number,
): void {
  ctx.fillStyle = propSurface(ctx, shade(emptyCol,.13), 'stone', r*.72);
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

  basinWater(ctx, pos, time, wr, wr, rot);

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

  ctx.globalAlpha = 1;
  const beat = surfaceBeat(time, seed, 'water');
  if (beat >= 0) {
    const angle = surfaceSeat(time, seed, 'water', 11) * 2.4;
    surfaceGlint(ctx, Math.cos(angle)*wr*.51, Math.sin(angle)*wr*.43,
      wr*(full?.30:.22), gleamCol, beat);
  }
  ctx.globalAlpha = 1;
}

const biomeWell: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as {
    style?: string;
    fillState?: WellFillState;
    material?: string;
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
    const seed = ((o.pos.x * 19 + o.pos.y * 31) | 0) >>> 0;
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
      ctx.fillStyle = propSurface(ctx, rim, p.material ?? 'stone', r);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = trim;
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + 0.4;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, r * 0.19, 0, Math.PI * 2);
        ctx.fill();
      }
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner, o.pos, o.rot ?? 0);
    } else if (style === 'pitcher') {
      const scale = fillState === 'dry' ? 0.9 : 1;
      ctx.fillStyle = propSurface(ctx, fillState === 'dry' ? shade(rim, -0.25) : rim, p.material ?? 'verdant', r);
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
      paintBasinLiquid(ctx, r * scale, time, seed, fillState, water, gleam, inner, o.pos, o.rot ?? 0);
    } else if (style === 'cistern') {
      ctx.fillStyle = propSurface(ctx, rim, p.material ?? 'stone', r);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = shade(rim, -0.35);
      ctx.lineWidth = 1.8;
      ctx.stroke();
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner, o.pos, o.rot ?? 0);
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.03, -Math.PI * 0.78, Math.PI * 0.12);
      ctx.arc(0, 0, r * 0.56, Math.PI * 0.12, -Math.PI * 0.78, true);
      ctx.closePath();
      ctx.fill();
    } else if (style === 'thermal') {
      ctx.fillStyle = propSurface(ctx, rim, p.material ?? 'stone', r);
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
        paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner, o.pos, o.rot ?? 0);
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
      ctx.fillStyle = propSurface(ctx, rim, p.material ?? 'stone', r);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.fill();
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner, o.pos, o.rot ?? 0);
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
      ctx.fillStyle = propSurface(ctx, rim, p.material ?? 'stone', r);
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
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner, o.pos, o.rot ?? 0);
    } else if (style === 'condenser') {
      ctx.fillStyle = propSurface(ctx, rim, p.material ?? 'stone', r);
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
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner, o.pos, o.rot ?? 0);
    } else if (style === 'spring') {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.15;
        ctx.fillStyle = propSurface(ctx, i % 2 === 0 ? rim : shade(rim, -0.14), p.material ?? 'stone', r);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner, o.pos, o.rot ?? 0);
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
      ctx.fillStyle = propSurface(ctx, rim, p.material ?? 'stone', r);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner, o.pos, o.rot ?? 0);
    } else {
      // 'crank' — Classic fieldstone crank-well & universal fallback.
      ctx.scale(1,.84);
      // The broken joints of two masonry courses show the depth of the wall.
      ctx.fillStyle = propSurface(ctx, shade(rim, -0.20), p.material ?? 'stone', r);
      ctx.beginPath(); ctx.arc(0,r*.22,r,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = shade(rim,-.56); ctx.lineWidth=1;
      for (let i=0; i<6; i++) {
        const a=(i+.5)*Math.PI/6, x=Math.cos(a)*r, y=Math.sin(a)*r;
        ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,y+r*.20); ctx.stroke();
      }
      ctx.fillStyle = propSurface(ctx, rim, p.material ?? 'stone', r);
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
      paintBasinLiquid(ctx, r, time, seed, fillState, water, gleam, inner, o.pos, o.rot ?? 0);
      // Two upright cheeks carry the timber windlass above the opening.
      for (const side of [-1,1]) {
        ctx.fillStyle=propSurface(ctx,trim,'wood',r);
        ctx.fillRect(side*r*.80-r*.08,-r*.40,r*.17,r*.65);
        ctx.fillStyle=shade(trim,.26);
        ctx.fillRect(side*r*.80-r*.08,-r*.40,r*.04,r*.62);
      }
      ctx.strokeStyle = propSurface(ctx,trim,'wood',r);
      ctx.lineWidth = Math.max(2.2, r * 0.15);
      ctx.beginPath();
      ctx.moveTo(-r * 1.04, -r*.34);
      ctx.lineTo(r * 1.04, -r*.34);
      ctx.stroke();
      const bx = fillState === 'dry' ? r * 0.76 : fillState === 'half' ? r * 0.22 : 0;
      const by = fillState === 'dry' ? -r * 0.48 : fillState === 'half' ? r * 0.24 : r * 0.16;
      ctx.strokeStyle='#b1986c'; ctx.lineWidth=Math.max(.8,r*.045);
      ctx.beginPath(); ctx.moveTo(0,-r*.34); ctx.lineTo(bx,by); ctx.stroke();
      for (let i=-2; i<=2; i++) {
        ctx.beginPath(); ctx.moveTo(i*r*.06,-r*.42);
        ctx.lineTo(i*r*.06+r*.035,-r*.25); ctx.stroke();
      }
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
    const slab = state === 'spent' ? '#514b43' : '#766957';
    drawCutStone(ctx,r*outerScale,.84,r*.14,slab);
    ctx.translate(0,-r*.11);
    drawCutStone(ctx,r*outerScale*.89,.84,r*.13,shade(slab,.10));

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
    // Inlaid chevrons stay cut into the top course as light travels around it.
    for (let i = 0; i < 8; i++) {
      ctx.save(); ctx.scale(1,.82); ctx.rotate(i*Math.PI/4);
      ctx.beginPath(); ctx.moveTo(r*.53,-r*.13); ctx.lineTo(r*.71,0); ctx.lineTo(r*.58,r*.15);
      ctx.lineWidth=Math.max(1.4,r*.10); ctx.strokeStyle='#352c29'; ctx.stroke();
      if (state !== 'spent') {
        ctx.lineWidth=Math.max(.65,r*.042);
        ctx.strokeStyle=withAlpha(runeCol,.56+.34*Math.sin(time*2.6-i*.8)); ctx.stroke();
      }
      ctx.restore();
    }

    // Central offering bowl.
    ctx.fillStyle=propSurface(ctx,'#997657','metal',r*.49);
    ctx.beginPath(); ctx.ellipse(0,0,r*.46,r*.32,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = state === 'cursed' ? '#280722' : state === 'sanctified' ? '#5e4a22' : '#1e1a18';
    ctx.beginPath(); ctx.ellipse(0,-r*.06,r*.38,r*.22,0,0,Math.PI*2); ctx.fill();

    if (state !== 'spent') {
      const ember = state === 'cursed' ? '#db68f1' : runeCol;
      drawGlow(ctx,0,-r*.15,r*.58,ember,.5*pulse);
      for (let i=0; i<3; i++) {
        const rise = .4 + .17*Math.sin(time*4+i*2);
        drawCrystalFace(ctx,(i-1)*r*.16,-r*(i===1?.20:.10),r*.08,r*rise*.42,ember);
      }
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
    ctx.fillStyle = propSurface(ctx, '#68635a', 'stone', r);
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
      ctx.fillStyle = propSurface(ctx, '#5c574f', 'stone', r);
      ctx.fillRect(-hw * 0.62, -hh * 0.28, hw * 1.24, hh * 0.56);
      ctx.strokeStyle = '#26231e';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-hw * 0.62, -hh * 0.28, hw * 1.24, hh * 0.56);
      ctx.restore();
      ctx.restore();
      continue;
    }

    // Carved stone effigy sword-and-crest relief along the lid.
    ctx.fillStyle=propSurface(ctx,'#98907b','stone',r);
    ctx.beginPath(); ctx.moveTo(-hw*.87,-hh*.36); ctx.lineTo(-hw*.32,-hh*.77);
    ctx.lineTo(hw*.86,-hh*.5); ctx.lineTo(hw*.86,hh*.47);
    ctx.lineTo(-hw*.32,hh*.70); ctx.lineTo(-hw*.87,hh*.38); ctx.closePath(); ctx.fill();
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
        ctx.fillStyle = propSurface(ctx, '#343840', 'metal', r);
        ctx.fillRect(x - 2.5, -hh * 0.92, 5.0, hh * 1.84);
        ctx.fillStyle = '#788089'; ctx.fillRect(x-2.5,-hh*.91,.85,hh*1.8);
        ctx.fillStyle = '#868f9e';
        ctx.beginPath();
        ctx.arc(x, -hh * 0.62, 1.35, 0, Math.PI * 2);
        ctx.moveTo(x+1.35, hh*.62); ctx.arc(x, hh * 0.62, 1.35, 0, Math.PI * 2);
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

    drawCutStone(ctx, r * 0.9, 0.86, r * 0.17, '#625e58');

    const glowStrength = seal === 'unsealed' ? 0.98 : (0.78 + wear * 0.07) * pulse;
    paintWaystoneCoreGlyph(ctx, r, weakTo, core, glowStrength);

    if (seal !== 'unsealed') {
      const bands = Math.max(1, 4 - wear);
      const seed = Math.floor(hash01(o.pos.x, o.pos.y, 113) * 65536);
      const rhythm = seal === 'slag' ? 'ember' : 'mineral';
      const accentBand = surfaceSeat(time, seed, rhythm, bands);
      const beat = surfaceBeat(time, seed, rhythm);
      for (let i=0;i<bands;i++) {
        ctx.save();ctx.rotate(i*Math.PI*.5+.24);ctx.translate(0,-r*.69);
        if(seal==='bonewax'){
          // Interlocked ribs and short crossed long bones, wax in the joints.
          for(const [j,angle] of [-.39,.34].entries()){
            ctx.save();ctx.translate((j-.5)*r*.25,0);ctx.rotate(angle);
            knuckledBone(ctx,r*(j?.96:1.06),shade(shell,.26));ctx.restore();
          }
          for(let j=0;j<3;j++){
            ctx.beginPath();ctx.moveTo(r*(-.34+j*.21),-r*.11);
            ctx.quadraticCurveTo(r*(-.47+j*.21),r*.17,r*(-.24+j*.21),r*.34);
            ctx.lineWidth=r*.10;ctx.strokeStyle=j===1?'#cbb794':shell;ctx.stroke();
          }
        }else if(seal==='briar'){
          // A small flex at the living tips. The roots still grip the stone.
          const bend = Math.sin(time * 1.75 + i * .8 + seed) * r * .055;
          for(let j=0;j<2;j++){
            const dy=(j-.5)*r*.18;
            ctx.beginPath();ctx.moveTo(-r*.57,dy+r*.16);
            ctx.bezierCurveTo(-r*.33,dy-r*.26,r*.21,dy+r*.18,r*.58,dy-r*.11);
            ctx.strokeStyle=j?shell:shade(shell,-.42);ctx.lineWidth=r*(j?.115:.16);ctx.stroke();
          }
          for(let j=0;j<6;j++){
            const x=(j*.18-.47)*r,y=Math.sin(j*1.3)*r*.06,dir=j%2?1:-1;
            ctx.fillStyle=j%3?shell:'#a27f66';ctx.beginPath();ctx.moveTo(x-r*.09,y);
            ctx.lineTo(x+r*.14+bend,y+dir*r*(.23+j%3*.09));ctx.lineTo(x+r*.08,y+r*.03);ctx.closePath();ctx.fill();
          }
        }else if(seal==='rime'){
          for(let j=0;j<3;j++){
            ctx.save();ctx.translate((j-1)*r*.24,r*.08);ctx.rotate((j-1)*.45);
            drawCrystalFace(ctx,0,0,r*(j===1?.14:.10),r*(j===1?.65:.39),shell,'ice');ctx.restore();
          }
          if (i === accentBand) mineralTrace(ctx,0,0,0,-r*.56,r*.08,'#effaff',beat);
        }else if(seal==='slag'){
          // A hot bed shows through the splits as individual crust plates go.
          ctx.strokeStyle=withAlpha('#ff863b',.75+pulse*.2);ctx.lineWidth=r*(.16+.020*wear);
          ctx.beginPath();ctx.moveTo(-r*.52,r*.04);ctx.lineTo(-r*.13,-r*.13);
          ctx.lineTo(r*.12,r*.01);ctx.lineTo(r*.48,-r*.19);ctx.stroke();
          fieldStone(ctx,-r*.25,-r*.16,r*.37,r*.27,shell,41+i);
          fieldStone(ctx,r*.25,r*.07,r*.33,r*.24,shade(shell,.12),52+i);
          ctx.strokeStyle=withAlpha(wear>1?'#ffd17d':'#fc8244',.82);
          ctx.lineWidth=Math.max(.74,r*.055);
          ctx.beginPath();ctx.moveTo(-r*.42,-r*.12);ctx.lineTo(-r*.29,-r*.05);
          ctx.lineTo(-r*.18,-r*.09);ctx.lineTo(-r*.09,r*.02);ctx.stroke();
          if (i === accentBand) mineralTrace(ctx,-r*.42,-r*.12,r*.33,r*.14,r*.10,'#ffe29b',beat);
        }else{
          // Lattice seals use interlocking crystal bars with cut terminals.
          ctx.strokeStyle=shade(shell,-.30);ctx.lineWidth=r*.14;ctx.beginPath();
          ctx.moveTo(-r*.57,r*.16);ctx.lineTo(0,-r*.24);ctx.lineTo(r*.58,r*.15);ctx.stroke();
          drawCrystalFace(ctx,0,-r*.21,r*.13,r*.21,shell);
          if (i === accentBand) surfaceGlint(ctx,0,-r*.39,r*.21,'#f8e5ff',beat);
        }
        ctx.restore();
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

const scavengerGrave: GroupPainter = ({ ctx, theme }, group, def) => {
  const p = (def.params ?? {}) as {
    dug?: boolean;
    soil?: ColorSpec;
    surface?: ColorSpec;
  };
  const soil = resolveColor(p.soil, theme, '#594333'), surface = resolveColor(p.surface, theme, '#827056');
  for (const o of group) {
    const r = o.radius, seed = Math.floor(hash01(o.pos.x, o.pos.y) * 65536);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    drawEarthwork(ctx, r, seed, p.dug ? 'dug' : 'turned', soil, surface, theme.floor);
    if (!p.dug) {
      // A short length of buried blade, a swept guard and a leather-bound grip.
      ctx.save();
      ctx.translate(-r * .82, -r * .11);
      ctx.rotate(-.30);
      ctx.scale(1.13, 1.36);
      ctx.fillStyle = propSurface(ctx, '#969a96', 'metal', r * .34);
      ctx.beginPath();
      ctx.moveTo(-r * .074, r * .26);
      ctx.lineTo(r * .096, r * .19);
      ctx.lineTo(r * .065, -r * .23);
      ctx.lineTo(-r * .07, -r * .23);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#bac0b8';
      ctx.beginPath(); ctx.moveTo(-r*.07,-r*.22);
      ctx.lineTo(-r*.018,-r*.21); ctx.lineTo(-r*.046,r*.18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#49362b';
      ctx.fillRect(-r * .057, -r * .63, r * .114, r * .41);
      ctx.lineWidth = r * .038;
      ctx.strokeStyle = '#9c8058';
      for (let i = 0; i < 3; i++) {
        const y = r * (-.55 + i * .085);
        ctx.beginPath();
        ctx.moveTo(-r * .055, y);
        ctx.lineTo(r * .055, y - r * .04);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-r * .29, -r * .14);
      ctx.quadraticCurveTo(-r * .2, -r * .28, 0, -r * .26);
      ctx.quadraticCurveTo(r * .18, -r * .27, r * .26, -r * .38);
      ctx.strokeStyle = '#796a51';
      ctx.lineWidth = r * .079;
      ctx.stroke();
      ctx.strokeStyle = '#b8a384';
      ctx.lineWidth = r * .029;
      ctx.beginPath(); ctx.moveTo(-r*.26,-r*.17); ctx.quadraticCurveTo(-r*.18,-r*.28,r*.025,-r*.275); ctx.stroke();
      ctx.fillStyle = '#817567'; ctx.beginPath(); ctx.moveTo(-r*.075,-r*.61);
      ctx.lineTo(-r*.093,-r*.70); ctx.lineTo(-r*.010,-r*.75); ctx.lineTo(r*.082,-r*.69);
      ctx.lineTo(r*.060,-r*.61); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b5ac95'; ctx.beginPath(); ctx.moveTo(-r*.093,-r*.70);
      ctx.lineTo(-r*.010,-r*.75); ctx.lineTo(r*.02,-r*.685); ctx.lineTo(-r*.066,-r*.663); ctx.fill();
      ctx.restore();
      // Only the scuffed toe and one welt show through the fresh soil.
      ctx.save();
      ctx.translate(r * .62, r * .13);
      ctx.rotate(.25);
      ctx.beginPath();
      ctx.moveTo(-r * .23, r * .06);
      ctx.lineTo(-r * .15, -r * .11);
      ctx.quadraticCurveTo(r * .23, -r * .21, r * .27, r * .035);
      ctx.lineTo(r * .16, r * .13);
      ctx.closePath();
      ctx.fillStyle = propSurface(ctx, '#594532', 'wood', r * .3);
      ctx.fill();
      ctx.strokeStyle = '#987a55';
      ctx.lineWidth = r * .039;
      ctx.beginPath();
      ctx.moveTo(-r * .13, r * .07);
      ctx.quadraticCurveTo(r * .12, r * .15, r * .23, r * .045);
      ctx.stroke();
      ctx.restore();
    }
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

    ctx.fillStyle = propSurface(ctx, '#1e2128', 'fur', r);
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
  const { ctx } = env;
  const isLog = p.form === 'log';

  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 17 + o.pos.y * 29) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    if (isLog) {
      fallenTimber(ctx,r*1.18,r*.54,'#58422c',seed,'#486b34',true);
    } else {
      ctx.fillStyle = '#1c1812';
      ctx.beginPath(); ctx.arc(r * 0.14, r * 0.14, r * 0.96, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = propSurface(ctx, '#6c685c', 'stone', r);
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

    // A dull brass edge and green glass remain in the crevice between reflections.
    ctx.fillStyle = '#8e7646';
    ctx.beginPath(); ctx.ellipse(r*(isLog?.76:.88),r*(isLog?-.18:.23),r*.115,r*.05,-.4,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#526f59';
    ctx.beginPath(); ctx.ellipse(r*(isLog?.80:.17),r*(isLog?.20:.88),r*.085,r*.045,.3,0,Math.PI*2); ctx.fill();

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
    const seed = ((o.pos.x * 13 + o.pos.y * 29) | 0) >>> 0;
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
      ctx.fillStyle = propSurface(ctx, spent ? shade(trim, -0.35) : trim, 'metal', r);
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
      ctx.fillStyle = propSurface(ctx, '#383e38', 'metal', r);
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
    const seed = ((o.pos.x * 23 + o.pos.y * 17) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    if (style === 'whetstone') {
      // Timber bench + thick top-down sandstone wheel + iron axle & crank + glinting sparks.
      ctx.fillStyle = propSurface(ctx, '#5c422a', 'wood', r);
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
      ctx.fillStyle = propSurface(ctx, spent ? '#6a665e' : '#b8a888', 'stone', r);
      ctx.fillRect(-r * 0.72, -r * 0.28, r * 1.44, r * 0.56);
      ctx.strokeStyle = '#38332c';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-r * 0.72, -r * 0.28, r * 1.44, r * 0.56);

      if (!spent) {
        // The wheel and contact sparks engage during a real sharpening dwell.
        const working = (o.curioNetDwell?.frac ?? env.world?.fieldCurios?.find(s => s.doodad === o)?.dwell ?? 0) > 0;
        const bandShift = working ? ((time * 24) % 12) - 6 : 0;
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

        if (!working) mineralTrace(ctx,0,0,r*.42,-r*.22,1.2,accent,surfaceBeat(time,seed,'mineral'));
        for (let s = 0; working && s < 4; s++) {
          const ph = (time * 3.8 + s * 0.25 + (seed % 5) * 0.1) % 1;
          const sa = -0.75 + s * 0.36;
          ctx.strokeStyle = s % 2 === 0 ? '#fff6b8' : '#ffb84d';
          ctx.lineWidth = 1.4;
          ctx.globalAlpha = (1 - ph) * 0.95;
          ctx.beginPath();
          ctx.moveTo(r * 0.12 + Math.cos(sa)*r*ph*.72, -r*.06 + Math.sin(sa)*r*ph*.72);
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
      ctx.fillStyle = propSurface(ctx, '#524b46', 'metal', r);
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
      ctx.fillStyle = propSurface(ctx, '#4e3926', 'wood', r);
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

/** Cold and kindled hearths share their stones, bedroll and split billets.
 * Only the live flame and embers draw over the cached campsite. */
const wayfarerHearth: GroupPainter = ({ ctx, time, theme }, group, def) => {
  const p = (def.params ?? {}) as {
    lit?: boolean;
    timber?: ColorSpec;
    stone?: ColorSpec;
    canvas?: ColorSpec;
  };
  const wood = resolveColor(p.timber, theme, '#76543a'), stone = resolveColor(p.stone, theme, '#756e61');
  const cloth = resolveColor(p.canvas, theme, '#76654f');
  for (const o of group) {
    const r = o.radius, variant = Math.floor(hash01(o.pos.x, o.pos.y) * 8), unit = Math.max(6, Math.round(r));
    const size = Math.ceil(unit * 3.3);
    const bed = baked(['hearth-bed', variant, unit, wood, stone, cloth].join('|'), size, size, c => {
      c.save();
      c.translate(0, unit * 1.08);
      c.rotate(-.14);
      fallenRoll(c, unit * .48, cloth, shade(cloth, -.34), true);
      c.restore();
      fieldStone(c, 0, 0, unit * .82, unit * .71, '#3c302a', variant);
      for (let i = 0; i < 8; i++) {
        const a = (i + hash01(variant, i) * .27) * Math.PI / 4;
        fieldStone(c, Math.cos(a) * unit * .84, Math.sin(a) * unit * .76, unit * (.23 + hash01(i, variant) * .11), unit * .21, shade(stone, (i % 3 - 1) * .10), variant + i * 17);
      }
      for (const [i, angle] of [-.58, .50, 1.35].entries()) {
        c.save();
        c.rotate(angle);
        c.translate(0, (i - 1) * unit * .10);
        fallenTimber(c, unit * (.66 - i * .07), unit * (.17 - i * .021), shade(wood, -i * .09), variant + i);
        c.restore();
      }
      c.lineWidth = unit * .048;
      for (let i = 0; i < 10; i++) {
        const x = (hash01(i, variant + 2) - .5) * unit * .50, y = (hash01(i, variant + 7) - .5) * unit * .34;
        c.strokeStyle = i % 3 ? '#938267' : '#b8a484';
        c.beginPath();
        c.moveTo(x - unit * .09, y);
        c.quadraticCurveTo(x, y - unit * .17, x + unit * .15, y - unit * .09);
        c.stroke();
      }
    });
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    const extent = size * r / unit;
    ctx.drawImage(bed, -extent / 2, -extent / 2, extent, extent);
    if (p.lit) {
      for (let i = 0; i < 4; i++) {
        const f = time * (4.1 + i * .36) + variant + i * 2.41;
        const x = (i - 1.5) * r * .19, y = r * (.16 + .07 * Math.sin(f));
        const lean = r * .19 * Math.sin(f), h = r * (.52 + .17 * Math.sin(f * 1.4));
        ctx.fillStyle = ['#cd612c', '#ef8836', '#ffc767', '#ffe6a2'][i];
        ctx.beginPath();
        ctx.moveTo(x - r * .18, y);
        ctx.bezierCurveTo(x - r * .27, y - h * .36, x + lean, y - h * .55, x + lean - r * .05, y - h);
        ctx.bezierCurveTo(x + lean + r * .16, y - h * .70, x + r * .33, y - h * .12, x + r * .09, y);
        ctx.closePath();
        ctx.fill();
      }
      const seed = variant;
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
    const seed = ((o.pos.x * 17 + o.pos.y * 31) | 0) >>> 0;
    const boil = 0.8 + 0.2 * Math.sin(time * (4.0 + stage * 2.4) + seed);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    drawCutStone(ctx, r, 0.92, r * 0.16, spent ? '#353034' : '#483d43');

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
    ctx.fillStyle = propSurface(ctx, '#483a40', 'metal', r);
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
    const seed = ((o.pos.x * 23 + o.pos.y * 19) | 0) >>> 0;
    // Feral cages violently rattle in their chains!
    const rattle = chains > 0 && mood === 'feral' ? Math.sin(time * 28 + seed) * 1.35 : 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    // Stone floor pad
    ctx.fillStyle = propSurface(ctx, '#383634', 'stone', r);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1c1a18';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 3 outer ground stakes + heavy iron anchor chains (snapping away 3 -> 2 -> 1 -> 0)
    for (let c = 0; c < 3; c++) {
      const a = -Math.PI / 2 + (c / 3) * Math.PI * 2;
      const sx = Math.cos(a) * r * 1.18;
      const sy = Math.sin(a) * r * 1.18;
      ctx.fillStyle = propSurface(ctx, '#4e545e', 'metal', r);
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
    const seed = ((o.pos.x * 19 + o.pos.y * 23) | 0) >>> 0;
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

        ctx.fillStyle = propSurface(ctx, frame, 'wood', r);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (style === 'gong') {
      // Legion Bronze Muster-Gong: twin timber pillars + top crossbar + sun-disc bronze gong + mallet.
      ctx.fillStyle = propSurface(ctx, frame, 'wood', r);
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
      ctx.fillStyle = propSurface(ctx, frame, 'wood', r);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = propSurface(ctx, spent ? '#7a7062' : '#d8ccb4', 'cloth', r);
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
    const seed = ((o.pos.x * 17 + o.pos.y * 29) | 0) >>> 0;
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
        const rise = (time * .61 + hash01(seed,b)) % 1;
        ctx.fillStyle = withAlpha(rim, .74*Math.sin(rise*Math.PI));
        ctx.beginPath();
        ctx.arc(Math.cos(ba)*r*.27, (Math.sin(ba)*.24-rise*.28)*r, r*(.04+.09*rise), 0, Math.PI*2);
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
    ctx.fillStyle = propSurface(ctx, '#5e4026', 'wood', r);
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
  material?: string;
  state?: string;
  body?: string;
  glow?: string;
}

const CASK_MATERIALS: Record<string, string> = { powder_keg: 'wood', magma_pod: 'ember', arc_cell: 'metal', spore_bladder: 'verdant' };

const volatileCask: GroupPainter = (env, list, def) => {
  const { ctx, time: t } = env;
  const p = (def.params ?? {}) as VolatileCaskParams;
  const style = p.style ?? 'powder_keg';
  const state = p.state ?? 'intact';
  const bodyCol = p.body ?? '#6e4a30';
  const glowCol = p.glow ?? '#ff8a38';
  const shellMaterial = p.material ?? CASK_MATERIALS[style] ?? 'slime';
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
      ctx.fillStyle = propSurface(ctx, bodyCol, shellMaterial, r);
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
      ctx.fillStyle = propSurface(ctx, '#4a525e', 'metal', r);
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
      ctx.fillStyle = propSurface(ctx, bodyCol, shellMaterial, r);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.04, r * 0.94, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1c3018';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      for (const [px, py, pr] of [[-0.32, -0.24, 0.26], [0.34, 0.18, 0.22], [-0.12, 0.34, 0.2], [0.15, -0.32, 0.18]] as const) {
        const breath = .5+.5*Math.sin(t*1.65+o.pos.x*.13+px*3);
        ctx.fillStyle = withAlpha(glowCol, primed ? .92 : .47+.22*breath);
        ctx.beginPath();
        ctx.arc(px * r, py * r, pr * r * (primed ? 1 : .87+.20*breath), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (style === 'magma_pod') {
      // Basalt magma-pod glowing fiercely through crust fissures
      ctx.fillStyle = propSurface(ctx, bodyCol, shellMaterial, r);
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
      if (!primed) mineralTrace(ctx,-r*.55,-r*.30,r*.55,r*.38,2.3,'#ffce7d',
        surfaceBeat(t,o.pos.x+o.pos.y,'ember'));
    } else if (style === 'arc_cell') {
      // Brass-ribbed octagonal crystal arc-cell
      ctx.fillStyle = propSurface(ctx, bodyCol, shellMaterial, r);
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

      drawGlow(ctx, 0, 0, r * (primed ? 0.80 : 0.48), glowCol, primed ? 0.72 : 0.36);
      drawCrystalFace(ctx, 0, -r * 0.10, r * 0.36, r * 0.52, primed ? '#ffffff' : glowCol);
      if (!primed) mineralTrace(ctx,0,r*.30,0,-r*.86,1.45,'#e0f7ff',
        surfaceBeat(t,o.pos.x+o.pos.y,'static'));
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
      ctx.fillStyle = propSurface(ctx, bodyCol, shellMaterial, r);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.0, r * 0.9, -0.2, 0, Math.PI * 2);
      ctx.fill();
      const beat = primed ? 1 : Math.pow(.5-.5*Math.cos(t*2.1+o.pos.x*.09),3);
      ctx.fillStyle = withAlpha(glowCol, primed ? .95 : .55+.24*beat);
      ctx.beginPath();
      ctx.ellipse(-r * .14,-r * .12,r*(.47+.05*beat),r*(.36+.06*beat),0,0,Math.PI*2);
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

    drawCutStone(ctx, r * 1.06, .78, r * .20, '#655b4c');

    // Tapered obsidian conductive obelisk shaft
    ctx.fillStyle = propSurface(ctx, stage === 4 ? '#28262b' : '#505662', 'metal', r * 1.3);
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
        // A bead of charge travels only through bands the player has filled.
        const travel = (t*(.33+.16*stage)+hash01(o.pos.x,o.pos.y)+b*.23)%1;
        mineralTrace(ctx,-bw,by,bw*2,0,2.6,'#fff3ce',travel);
      }
    }

    // Crown crystal prism
    const bob = stage === 3 ? Math.sin(t * 5.5 + o.pos.x) * 2.5 : 0;
    ctx.save();
    ctx.translate(0, -r * 1.48 + bob);
    const prism = stage === 0 ? '#4e5868' : stage === 4 ? '#343038' : core;
    drawCrystalFace(ctx, 0, 0, r * .42, r * .56, prism);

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

    // The bed remains in the world after its load has run down the track.
    if(style==='ridge_boulder'){
      for(let i=0;i<3;i++){
        fieldStone(ctx,(i-1)*r*.61,r*.63,r*.55,r*.30,'#575657',41+i);
        fieldStone(ctx,(i-1)*r*.56,-r*.61,r*.46,r*.25,'#665f59',29+i);
      }
    }else{
      for(const side of [-1,1]){
        ctx.save();ctx.translate(0,side*r*.86);
        if(style==='timber_stack')fallenTimber(ctx,r*.97,r*.18,'#624a35',8+side);
        else{
          ctx.fillStyle=propSurface(ctx,'#595456','metal',r);ctx.fillRect(-r*.85,-r*.13,r*1.70,r*.26);
          for(const x of [-.64,.64]){ctx.fillStyle='#98918a';ctx.beginPath();ctx.arc(x*r,0,r*.078,0,Math.PI*2);ctx.fill();}
        }
        ctx.restore();
      }
    }

    if (state === 'spent') {
      ctx.strokeStyle = 'rgba(20, 14, 10, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-r * 0.75, -r * 0.95, r * 1.5, r * 1.9);
      ctx.restore();
      continue;
    }

    if (style === 'timber_stack') {
      for (const [i,offset] of [-.57,.32,-.14].entries()) {
        ctx.save(); ctx.translate(offset*r, -i*r*.045); ctx.rotate(Math.PI*.5);
        fallenTimber(ctx,r*(1.02+i*.06),r*.32,i===2?'#966c43':'#765237',i+21); ctx.restore();
      }
    } else if (style === 'ridge_boulder') {
      fieldStone(ctx,-r*.13,r*.16,r*1.04,r*.94,'#545963',17);
      fieldStone(ctx,r*.07,-r*.14,r*.98,r*.83,'#818790',22);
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
      // The lateral trunnions seat the iron bowl in its tipping frame.
      ctx.fillStyle=propSurface(ctx,'#605857','metal',r);
      ctx.fillRect(-r*.23,-r*1.18,r*.46,r*2.36);
      ctx.beginPath();ctx.ellipse(0,0,r*1.01,r*.87,-.08,0,Math.PI*2);
      ctx.fillStyle=propSurface(ctx,'#504749','metal',r);ctx.fill();
      ctx.strokeStyle='#242125';ctx.lineWidth=r*.12;ctx.stroke();
      const pool=ctx.createRadialGradient(-r*.16,-r*.18,0,0,0,r*.84);
      pool.addColorStop(0,'#ffd082');pool.addColorStop(.44,accent);pool.addColorStop(1,'#7e332a');
      ctx.fillStyle=pool;ctx.beginPath();ctx.ellipse(0,-r*.08,r*.81,r*.61,-.08,0,Math.PI*2);ctx.fill();
      for(let i=0;i<4;i++){
        const a=i*1.64;fieldStone(ctx,Math.cos(a)*r*.55,Math.sin(a)*r*.36-r*.08,r*.26,r*.12,'#5c4541',26+i);
      }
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
  const { ctx } = env;
  const p = (def.params ?? {}) as DeadfallChockParams;
  const chock = p.chock ?? '#d6a367', accent = p.accent ?? '#b88150';
  for (const o of list) {
    const r=o.radius, seed=Math.round(o.pos.x+o.pos.y);
    ctx.save();ctx.translate(o.pos.x,o.pos.y);ctx.rotate(o.rot ?? 0);
    // The payload sits on the +X side. The exposed butt stays on the strike point.
    if (p.style === 'ridge_boulder' || p.style === 'slag_ladle') {
      const slag=p.style==='slag_ladle', stone=mix(chock,slag?'#39373d':'#69727b',.76);
      fieldStone(ctx,r*.45,r*.23,r*.92,r*.61,stone,seed);
      fieldStone(ctx,-r*.42,r*.08,r*.62,r*.47,shade(stone,.13),seed+3);
      fieldStone(ctx,r*.17,-r*.33,r*.76,r*.41,shade(stone,.20),seed+5);
      if(slag){
        ctx.strokeStyle=accent;ctx.lineWidth=r*.105;ctx.beginPath();
        ctx.moveTo(-r*.51,-r*.13);ctx.lineTo(-r*.05,-r*.05);ctx.lineTo(r*.28,-r*.15);ctx.stroke();
        ctx.fillStyle=propSurface(ctx,'#605b5c','metal',r);ctx.fillRect(r*.38,-r*.53,r*.28,r*1.05);
      }
    } else if(p.style==='bone_chandelier'){
      fieldStone(ctx,r*.25,r*.1,r*.95,r*.65,'#4f4d55',seed);
      ctx.save();ctx.rotate(-.42);knuckledBone(ctx,r*1.8,'#dbceb4');ctx.restore();
      for(let i=0;i<3;i++){
        ctx.strokeStyle=i%2?chock:'#787581';ctx.lineWidth=r*.17;ctx.beginPath();
        ctx.ellipse(r*(.18+i*.40),-r*.04,r*.27,r*.17,i%2?.65:-.65,0,Math.PI*2);ctx.stroke();
      }
    } else {
      for(const [i,y] of [.46,-.31,.04].entries()){
        ctx.save();ctx.translate(r*(i===2?.29:.14),r*y);ctx.rotate(i===2?-.18:.08);
        fallenTimber(ctx,r*(i===2?.82:1.13),r*(i===2?.27:.34),i===2?chock:'#735239',seed+i);ctx.restore();
      }
    }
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
      for(let j=-1;j<=1;j++){
        ctx.save();ctx.translate(j*hw*.64,0);ctx.rotate(Math.PI/2);
        fallenTimber(ctx,hh*.97,hw*.35,j===0?'#976b40':'#735039',j+18);ctx.restore();
      }
      for(const side of [-1,1]){
        ctx.fillStyle='#585a59';ctx.fillRect(-hw*.98,side*hh*.48,hw*1.96,hh*.09);
      }
    } else if (style === 'slag_ladle') {
      // Honest rect footprint [-beamHw..+beamHw, -beamHh..+beamHh] (20 x 34)!
      const hw = Number.isFinite(p?.beamHw) ? Number(p!.beamHw) : 20;
      const hh = Number.isFinite(p?.beamHh) ? Number(p!.beamHh) : 34;
      const flow=ctx.createLinearGradient(-hw,0,hw,0);
      flow.addColorStop(0,'#714135');flow.addColorStop(.28,accent);flow.addColorStop(.78,'#ffcc77');flow.addColorStop(1,'#8a4637');
      ctx.fillStyle=flow;ctx.beginPath();ctx.moveTo(-hw,-hh*.85);
      ctx.bezierCurveTo(-hw*.54,-hh,hw*.78,-hh,hw*.82,-hh*.89);
      ctx.quadraticCurveTo(hw*1.13,-hh*.45,hw*.89,-hh*.09);ctx.quadraticCurveTo(hw*1.10,hh*.34,hw*.78,hh*.92);
      ctx.lineTo(-hw*.73,hh);ctx.lineTo(-hw*.39,hh*.51);ctx.lineTo(-hw,hh*.29);ctx.closePath();ctx.fill();
      for(let j=0;j<6;j++){
        fieldStone(ctx,Math.sin(j*3.6)*hw*.46,(j/5-.5)*hh*1.56,hw*.32,hh*.095,'#63504a',22+j);
      }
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
      const r=o.radius;
      fieldStone(ctx,0,0,r*1.07,r*1.06,'#77808b',22);
      fieldStone(ctx,-r*.22,-r*.17,r*.62,r*.58,shade(accent,-.15),51);
    }

    ctx.restore();
  }
};

// ===========================================================================
// CATEGORY V PAINTERS: FALLEN ADVENTURERS, CARAVANS, MAWS & SMUGGLER CAMPS
// ===========================================================================

const fallenAdventurer: GroupPainter = (env, list, def) => {
  const { ctx } = env;
  const p = (def.params ?? {}) as { style?: string; state?: string; primary?: string; accent?: string };
  const style = p.style ?? 'shieldbearer';
  const ready = p.state !== 'spent';
  const primary = p.primary ?? '#7a8694';
  const accent = p.accent ?? '#e2b866';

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
    ctx.fillStyle = propSurface(ctx, primary, 'cloth', r);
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
      ctx.fillStyle = propSurface(ctx, '#5c6674', 'metal', r);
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
    ctx.strokeStyle = propSurface(ctx,frame,'wood',r);
    ctx.lineWidth = Math.max(1.4,r*.09);
    for (const side of [-1,1]) {
      ctx.beginPath(); ctx.moveTo(r*.52,side*r*.28); ctx.lineTo(r*1.31,side*r*.22); ctx.stroke();
    }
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
        for (const axle of [-.48,.49]) {
          const wx=r*axle;
          ctx.fillStyle=propSurface(ctx,frame,'wood',r);
          ctx.beginPath(); ctx.ellipse(wx,sy,r*.25,r*.12,0,0,Math.PI*2); ctx.fill();
          ctx.strokeStyle='#353431'; ctx.lineWidth=1.6; ctx.stroke();
          ctx.fillStyle='#b3a080'; ctx.fillRect(wx-1,sy-1,2,2);
        }
      }
    }

    // Cart bed / strongbox body
    ctx.fillStyle = propSurface(ctx, frame, 'wood', r);
    ctx.beginPath();
    ctx.roundRect(-r * 0.82, -r * 0.54, r * 1.64, r * 1.08, 4);
    ctx.fill();
    ctx.strokeStyle = '#1f1814';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Canvas tarp / lashed crates / strongbox bands
    ctx.fillStyle = propSurface(ctx, style === 'pilgrim_steward' ? '#8c7e98' : style === 'sled_elk' ? '#9cb6c8' : '#cbb894', 'cloth', r);
    ctx.beginPath();
    ctx.roundRect(-r * 0.58, -r * 0.38, r * 1.05, r * 0.76, 3);
    ctx.fill();
    ctx.strokeStyle = '#2c241e';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Hanging beacon lantern on the front post (bright & steady when saved!)
    for (const seam of [-.40,.16]) {
      ctx.strokeStyle='#685540'; ctx.lineWidth=Math.max(1,r*.07);
      ctx.beginPath(); ctx.moveTo(seam*r,-r*.37);
      ctx.quadraticCurveTo((seam+.16)*r,0,seam*r,r*.36); ctx.stroke();
      ctx.strokeStyle='#c1ac84'; ctx.lineWidth=.7; ctx.stroke();
    }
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
  const p = (def.params ?? {}) as {
    style?: string;
    stage?: number;
    body?: string;
    gullet?: string;
  };
  const style = p.style ?? 'root_maw';
  const stage = p.stage ?? 0; // 0..3 = hungry/gorging, 4 = bloomed!
  const body = p.body ?? '#3c5e34';
  const gullet = p.gullet ?? '#d84268';
  const bloomed = stage >= 4;
  const swell = bloomed ? 1.18 : 0.88 + stage * 0.08 + Math.sin(time * (2.6 + stage * 1.1)) * (0.03 + stage * 0.015);
  for (const o of list) {
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot)
      ctx.rotate(o.rot);
    const r = o.radius * swell;
    const seed = Math.floor(hash01(o.pos.x, o.pos.y) * 8);
    const unit = Math.max(6, Math.round(o.radius)), size = Math.ceil(unit * 3.1);
    const shell = baked(['feeding-maw', style, body, seed, unit].join('|'), size, size, c => {
      if (style === 'carrion_idol') {
        drawBoneHeap(c, unit, seed, body, shade(body, -.61), 2);
        c.rotate(-.67);
        c.translate(unit * .12, unit * .36);
        knuckledBone(c, unit * 1.22, shade(body, -.09));
      } else if (style === 'slag_gullet') {
        for (let i = 0; i < 6; i++) {
          const angle = i * 2.4 + hash01(seed, i) * .35;
          fieldStone(c, Math.cos(angle) * unit * .57, Math.sin(angle) * unit * .46,
            unit * .59, unit * .43, shade(body, (i % 3 - 1) * .12), seed + i);
        }
      } else {
        // The feeding lips split the same wood and root flare seen on a quiet stump.
        rootedStump(c, unit * .89, mix('#624b37', body, .46), seed);
        for (let i = 0; i < 4; i++) {
          c.save();
          c.rotate(i * 1.58 + hash01(i, seed + 3) * .46);
          c.scale(1, i % 2 ? 1 : -1);
          c.beginPath();
          c.moveTo(unit * .35, 0);
          c.bezierCurveTo(unit * .62, -unit * .39, unit * .94, unit * .08, unit * 1.26, -unit * .18);
          c.quadraticCurveTo(unit * 1.04, unit * .13, unit * .80, unit * .055);
          c.quadraticCurveTo(unit * .56, -unit * .02, unit * .41, unit * .22);
          c.closePath();
          c.fillStyle = propSurface(c, body, 'wood', unit);
          c.fill();
          c.restore();
        }
      }
    });
    const extent = size * r / unit;
    ctx.drawImage(shell, -extent / 2, -extent / 2, extent, extent);
    ctx.translate(-r * .13, -r * .04);
    const gRadius = bloomed ? r * 0.62 : r * (0.36 + stage * 0.07);
    const throat = bloomed ? '#ffe07a' : gullet;
    ctx.fillStyle = propSurface(ctx, throat, 'slime', gRadius);
    ctx.beginPath();
    ctx.ellipse(0, 0, gRadius, gRadius * .84, -.21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(throat, -.72);
    ctx.beginPath();
    ctx.ellipse(gRadius * .04, gRadius * .05, gRadius * .70, gRadius * .47, -.26, 0, Math.PI * 2);
    ctx.fill();
    // Ring of inward-pointing teeth (flared outward if bloomed!)
    const teeth = 8;
    ctx.fillStyle = style === 'slag_gullet' ? '#ffd2a0' : '#efe6d2';
    for (let t = 0; t < teeth; t++) {
      const a = (t + hash01(seed, t) * .32) / teeth * Math.PI * 2;
      const baseR = gRadius * (bloomed ? 1.05 : 0.98);
      const tipR = bloomed ? gRadius * 1.32 : gRadius * (.45 + hash01(t, seed + 9) * .29);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.18) * baseR, Math.sin(a - 0.18) * baseR * .83);
      ctx.lineTo(Math.cos(a + .12) * tipR, Math.sin(a + .12) * tipR * .80);
      ctx.lineTo(Math.cos(a + 0.18) * baseR, Math.sin(a + 0.18) * baseR * .83);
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
  const p = (def.params ?? {}) as {
    state?: string;
  };
  const state = p.state ?? 'ready';
  const ember = 0.65 + 0.35 * Math.sin(time * 4.2);
  for (const o of list) {
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot)
      ctx.rotate(o.rot);
    const r = o.radius;
    // Travel gear shares the bound canvas roll seen beside a wayfarer hearth.
    ctx.save();
    ctx.translate(-r * .22, -r * .46);
    ctx.rotate(-.12);
    fallenRoll(ctx, r * .44, state === 'sprung' ? '#615449' : '#846d51', '#564738', true);
    ctx.restore();
    // A blackened kettle and its wire bail sit half behind the pack.
    const potX = -r * .44, potY = r * .31;
    ctx.strokeStyle = '#a09378';
    ctx.lineWidth = r * .059;
    ctx.beginPath();
    ctx.ellipse(potX, potY - r * .08, r * .28, r * .29, -.32, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = propSurface(ctx, '#555751', 'metal', r * .4);
    ctx.beginPath();
    ctx.ellipse(potX, potY, r * .30, r * .24, -.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#312921';
    ctx.beginPath();
    ctx.ellipse(potX, potY - r * .08, r * .23, r * .105, -.18, 0, Math.PI * 2);
    ctx.fill();
    if (state === 'ready') {
      ctx.fillStyle = '#ff8a38';
      ctx.globalAlpha = 0.85 * ember;
      ctx.beginPath();
      ctx.ellipse(potX - r * .04, potY + r * .18, r * .12, r * .040, -.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Gusset, folded flap and the buckle tongue stay readable when the bag opens.
    ctx.save();
    ctx.translate(r * .22, r * .12);
    ctx.rotate(.15);
    if (state !== 'ready')
      ctx.scale(1, .76);
    ctx.beginPath();
    ctx.moveTo(-r * .53, -r * .27);
    ctx.lineTo(-r * .28, -r * .49);
    ctx.quadraticCurveTo(r * .16, -r * .60, r * .49, -r * .29);
    ctx.lineTo(r * .60, r * .20);
    ctx.quadraticCurveTo(r * .38, r * .54, -r * .24, r * .49);
    ctx.lineTo(-r * .53, r * .34);
    ctx.closePath();
    ctx.fillStyle = propSurface(ctx, state === 'ready' ? '#987149' : '#75604a', 'cloth', r * .62);
    ctx.fill();
    ctx.strokeStyle = '#483625';
    ctx.lineWidth = r * .069;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * .48, -r * .24);
    ctx.quadraticCurveTo(-r * .39, r * .14, r * .16, r * .03);
    ctx.quadraticCurveTo(r * .44, -r * .03, r * .45, -r * .25);
    ctx.stroke();
    ctx.fillStyle = '#5c4430';
    ctx.fillRect(-r * .09, -r * .18, r * .16, r * .54);
    ctx.restore();
    if (state === 'ready') {
      // Brass buckle glint
      ctx.strokeStyle = '#b39b6b';
      ctx.lineWidth = r * .06;
      ctx.strokeRect(r * .12, r * .12, r * .18, r * .14);
      surfaceGlint(ctx, r * .22, r * .13, r * .24, '#ffe29e', surfaceBeat(time, Math.floor(hash01(o.pos.x, o.pos.y, 3) * 65536), 'treasure'));
    }
    else if (state === 'sprung') {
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

// ===========================================================================
// CATEGORY VI PAINTERS: SCRYING POOLS, GLIMMER GUIDES, FONT SHARDS & CHIMES
// ===========================================================================

const scryingPool: GroupPainter = (env, group, def) => {
  const { ctx } = env;
  const p = def.params ?? {};
  const style = typeof p.style === 'string' ? p.style : 'sun_mirror';
  const state = typeof p.state === 'string' ? p.state : 'day';
  const rimCol = resolveColor((p.rim as ColorSpec) ?? '#c8a668', env.theme);
  const dayCol = resolveColor((p.day as ColorSpec) ?? '#ffe68c', env.theme);
  const nightCol = resolveColor((p.night as ColorSpec) ?? '#9c86ff', env.theme);

  for (const o of group) {
    const r = o.radius;
    const seed = hash01(o.pos.x, o.pos.y, 61);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);

    // Outer sculpted stone/metal basin rim
    ctx.fillStyle = shade(rimCol, -0.32);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = propSurface(ctx, rimCol, 'stone', r);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1d1b24';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Style-specific rim architecture
    if (style === 'sun_mirror') {
      // 8 bronze astrolabe solstice dial notches
      ctx.strokeStyle = shade(rimCol, 0.25);
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        const a = (o.rot ?? 0) + (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74);
        ctx.lineTo(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02);
        ctx.stroke();
      }
    } else if (style === 'sylvan_bowl') {
      // Embracing silver-birch root tendrils clasping the rim
      ctx.strokeStyle = '#5c7262';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 5; i++) {
        const a = seed * Math.PI * 2 + (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.96, a - 0.24, a + 0.24);
        ctx.stroke();
      }
    } else {
      // Astral font: 4 floating star-beads around the marble rim
      ctx.fillStyle = state === 'spent' ? shade(rimCol, -0.1) : (state === 'day' ? dayCol : nightCol);
      for (let i = 0; i < 4; i++) {
        const a = (o.rot ?? 0) + env.time * (state === 'spent' ? 0 : 0.45) + (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Inner mirror bowl cavity
    const innerR = r * 0.72;
    if (state === 'spent') {
      ctx.fillStyle = '#24232c';
      ctx.beginPath();
      ctx.arc(0, 0, innerR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(180, 190, 210, 0.2)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, innerR * 0.52, 0, Math.PI * 2);
      ctx.stroke();
    } else if (state === 'day') {
      // The sun breaks into narrow reflections on moving water.
      ctx.fillStyle = propSurface(ctx, '#2c5878', 'ice', r);
      ctx.beginPath();
      ctx.arc(0, 0, innerR, 0, Math.PI * 2);
      ctx.fill();

      const pulse = 0.85 + 0.15 * Math.sin(env.time * 2.6 + seed * 6);
      drawGlow(ctx, -innerR * 0.18, -innerR * 0.26, innerR * 0.82, dayCol, 0.56 * pulse);
      ctx.fillStyle = dayCol;
      ctx.beginPath();
      ctx.ellipse(-innerR * 0.19, -innerR * 0.32, innerR * 0.25, innerR * 0.20, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 5; i++) {
        const x = innerR * (Math.sin(i * 2.3 + env.time + seed) * 0.12 - 0.15);
        const y = innerR * (i * 0.16 - 0.14);
        const span = innerR * (0.31 - i * 0.035);
        ctx.strokeStyle = withAlpha(dayCol, 0.88 - i * 0.12);
        ctx.lineWidth = Math.max(0.65, innerR * 0.065);
        ctx.beginPath();
        ctx.moveTo(x - span, y);
        ctx.quadraticCurveTo(x, y + innerR * 0.07, x + span, y - innerR * 0.02);
        ctx.stroke();
      }
    } else {
      // Dusk / Night / Active Shade: deep indigo quicksilver reflecting stars & crescent!
      ctx.fillStyle = '#141126';
      ctx.beginPath();
      ctx.arc(0, 0, innerR, 0, Math.PI * 2);
      ctx.fill();

      if (state === 'rippled') {
        // Turbulent quicksilver rings while Mirror-Shade fights!
        for (let k = 0; k < 3; k++) {
          const ph = (env.time * 1.6 + k / 3) % 1;
          ctx.strokeStyle = withAlpha(nightCol, (1 - ph) * 0.85);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, innerR * (0.18 + ph * 0.78), 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        // Crescent reflection + starlight meniscus + twinkling constellation points
        ctx.strokeStyle = withAlpha(nightCol, 0.34);
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(0, 0, innerR * 0.86, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = withAlpha(nightCol, 0.75);
        ctx.beginPath();
        ctx.arc(-innerR * 0.1, -innerR * 0.06, innerR * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#141126';
        ctx.beginPath();
        ctx.arc(innerR * 0.04, -innerR * 0.14, innerR * 0.31, 0, Math.PI * 2);
        ctx.fill();

        for (let s = 0; s < 5; s++) {
          const sa = seed * 6.28 + s * 1.256;
          const sr = innerR * (0.35 + ((s * 0.19) % 0.45));
          const tw = 0.45 + 0.55 * Math.sin(env.time * 4.2 + s * 1.9);
          ctx.fillStyle = withAlpha('#ffffff', tw);
          ctx.beginPath();
          ctx.arc(Math.cos(sa) * sr, Math.sin(sa) * sr, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

const glimmerGuide: GroupPainter = (env, group, def) => {
  const { ctx } = env;
  const p = def.params ?? {};
  const style = typeof p.style === 'string' ? p.style : 'glimmer_fox';
  const state = typeof p.state === 'string' ? p.state : 'perched';
  const bodyCol = resolveColor((p.body as ColorSpec) ?? '#ffcf86', env.theme);
  const glowCol = resolveColor((p.glow as ColorSpec) ?? '#8cf4ff', env.theme);

  for (const o of group) {
    const r = o.radius;
    const seed = hash01(o.pos.x, o.pos.y, 73);
    const t = env.time;
    const bob = state === 'bound'
      ? Math.sin(t * 14 + seed * 6) * 2.2
      : Math.sin(t * 3.8 + seed * 6) * 1.4;

    ctx.save();
    ctx.translate(o.pos.x, o.pos.y + bob);
    ctx.rotate(o.rot ?? 0);

    // Soft spirit-lantern aura beneath the guide
    ctx.fillStyle = withAlpha(glowCol, 0.24);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fill();

    if (style === 'glimmer_fox') {
      const stretch = state === 'bound' ? 1.24 : 1.0;
      const tailWag = Math.sin(t * (state === 'wait' ? 6.5 : 4.2) + seed * 5) * 0.28;
      // Twin luminous spirit-fox tails trailing behind (-x)
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.rotate(tailWag + side * 0.24);
        ctx.fillStyle = withAlpha(glowCol, 0.82);
        ctx.beginPath();
        ctx.ellipse(-r * 0.78 * stretch, side * 2.2, r * 0.56, r * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Lithe fox torso
      ctx.fillStyle = withAlpha(bodyCol, 0.92);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.62 * stretch, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = withAlpha(glowCol, 0.9);
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Pointed snout (+x) & perked ears
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.moveTo(r * 0.88 * stretch, 0);
      ctx.lineTo(r * 0.34, -r * 0.32);
      ctx.lineTo(r * 0.34, r * 0.32);
      ctx.closePath();
      ctx.fill();

      for (const side of [-1, 1]) {
        ctx.fillStyle = shade(bodyCol, -0.12);
        ctx.beginPath();
        ctx.moveTo(r * 0.24, side * r * 0.22);
        ctx.lineTo(r * 0.04, side * r * 0.58);
        ctx.lineTo(r * 0.44, side * r * 0.36);
        ctx.closePath();
        ctx.fill();
      }
      // Twin starlight eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(r * 0.52, -r * 0.12, 1.3, 0, Math.PI * 2);
      ctx.arc(r * 0.52, r * 0.12, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'lantern_moth') {
      const flap = 0.62 + 0.38 * Math.abs(Math.sin(t * (state === 'bound' ? 15 : 8.5) + seed * 4));
      // Four scalloped luna-moth wings
      for (const side of [-1, 1]) {
        ctx.fillStyle = withAlpha(bodyCol, 0.85);
        ctx.strokeStyle = glowCol;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(r * 0.1, side * r * 0.52 * flap, r * 0.54, r * 0.42 * flap, side * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = withAlpha(glowCol, 0.78);
        ctx.beginPath();
        ctx.ellipse(-r * 0.38, side * r * 0.36 * flap, r * 0.42, r * 0.26 * flap, -side * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      // Thorax & feathered antennae
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.46, r * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = glowCol;
      ctx.lineWidth = 1.1;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(r * 0.4, side * 1.4);
        ctx.quadraticCurveTo(r * 0.72, side * r * 0.35, r * 0.85, side * r * 0.48);
        ctx.stroke();
      }
    } else {
      // Starlight Owlet
      const wingSpread = state === 'perched' ? 0.42 : (0.78 + 0.22 * Math.sin(t * 11 + seed * 5));
      for (const side of [-1, 1]) {
        ctx.fillStyle = withAlpha(bodyCol, 0.88);
        ctx.strokeStyle = withAlpha(glowCol, 0.85);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(-r * 0.06, side * r * 0.56 * wingSpread, r * 0.38, r * 0.52 * wingSpread, side * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.arc(r * 0.12, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      // Golden owl eyes & tiny beak
      ctx.fillStyle = glowCol;
      ctx.beginPath();
      ctx.arc(r * 0.34, -r * 0.15, 1.7, 0, Math.PI * 2);
      ctx.arc(r * 0.34, r * 0.15, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

const guideWaysideStone: GroupPainter = (env, group) => {
  const { ctx } = env;
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    ctx.fillStyle = propSurface(ctx, '#585e68', 'stone', r);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.92, r * 0.74, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#23262e';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Moss cap & tiny etched starlight glyph
    ctx.fillStyle = 'rgba(94, 138, 92, 0.65)';
    ctx.beginPath();
    ctx.arc(-r * 0.24, -r * 0.18, r * 0.38, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(176, 232, 255, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-3.5, 0);
    ctx.lineTo(3.5, 0);
    ctx.moveTo(0, -3.5);
    ctx.lineTo(0, 3.5);
    ctx.stroke();

    ctx.restore();
  }
};

const guideMoteRing: GroupPainter = (env, group, def) => {
  const { ctx } = env;
  const p = def.params ?? {};
  const isTrove = Boolean(p.trove);

  for (const o of group) {
    const r = o.radius;
    const pulse = 0.72 + 0.28 * Math.sin(env.time * 3.2 + o.pos.x * 0.05);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    ctx.strokeStyle = withAlpha(isTrove ? '#ffe48a' : '#8ef4ff', 0.68 * pulse);
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (isTrove) {
      // Unearthed glimmer-trove hollow & crystal glint
      ctx.fillStyle = '#2d261c';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.52, r * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a18959';
      ctx.beginPath();
      ctx.ellipse(0, 0, r*.18, r*.085, -.36, 0, Math.PI*2);
      ctx.fill();
      surfaceGlint(ctx,0,0,r*.34,'#ffe896',surfaceBeat(env.time,
        Math.floor(hash01(o.pos.x,o.pos.y,67)*65536),'treasure'));
    } else {
      // Subtle directional starlight chevron pointing straight into the nearby secret!
      ctx.strokeStyle = withAlpha('#d8fbff', 0.82 * pulse);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(r * 0.32, -4.5);
      ctx.lineTo(r * 0.68, 0);
      ctx.lineTo(r * 0.32, 4.5);
      ctx.stroke();
    }

    ctx.restore();
  }
};

const wildFontShard: GroupPainter = (env, group, def) => {
  const { ctx } = env;
  const p = def.params ?? {};
  const style = typeof p.style === 'string' ? p.style : 'ley_splinter';
  const state = typeof p.state === 'string' ? p.state : 'ready';
  const crystalCol = resolveColor((p.crystal as ColorSpec) ?? '#b894f6', env.theme);
  const coreCol = resolveColor((p.core as ColorSpec) ?? '#ffe082', env.theme);

  for (const o of group) {
    const r = o.radius;
    const seed = hash01(o.pos.x, o.pos.y, 89);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);

    // Fractured stone socket ring
    ctx.fillStyle = '#34303e';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#191620';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (state === 'shattered') {
      // Sheared crystal stump + scattered shards
      for (let i = 0; i < 5; i++) {
        const a = seed * 6.28 + (i / 5) * Math.PI * 2;
        const d = r * (0.42 + (i % 2) * 0.26);
        ctx.fillStyle = shade(crystalCol, -0.35);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * d + 3, Math.sin(a) * d);
        ctx.lineTo(Math.cos(a) * d - 2, Math.sin(a) * d - 2.5);
        ctx.lineTo(Math.cos(a) * d - 2, Math.sin(a) * d + 2.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      continue;
    }

    const ready = state === 'ready';
    const bodyCol = ready ? crystalCol : shade(crystalCol, -0.45);

    // Style-specific ground resonance detail
    if (style === 'void_splinter' && ready) {
      ctx.strokeStyle = withAlpha(coreCol, 0.55);
      ctx.lineWidth = 1.3;
      for (let k = 0; k < 4; k++) {
        const a = (o.rot ?? 0) + (k / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4);
        ctx.lineTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05);
        ctx.stroke();
      }
    } else if (style === 'aether_splinter' && ready) {
      ctx.strokeStyle = withAlpha(coreCol, 0.5);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawCrystalFace(ctx, 0, -r * 0.1, r * 0.64, r * 0.98, bodyCol);

    if (ready) {
      // Humming inner Font memory vein + 3 orbiting memory-facets!
      const hum = 0.72 + 0.28 * Math.sin(env.time * 4.5 + seed * 6);
      drawGlow(ctx, 0, -r * 0.18, r * 0.52, coreCol, 0.45 * hum);
      drawCrystalFace(ctx, 0, -r * 0.15, r * 0.14, r * 0.35, coreCol);

      for (let m = 0; m < 3; m++) {
        const ma = env.time * 1.7 + seed * 4 + (m / 3) * Math.PI * 2;
        const mx = Math.cos(ma) * r * 0.88;
        const my = Math.sin(ma) * r * 0.88;
        ctx.fillStyle = coreCol;
        ctx.beginPath();
        ctx.arc(mx, my, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
};

const geodeHeart: GroupPainter = (env, group, def) => {
  const { ctx } = env;
  const p = def.params ?? {};
  const style = typeof p.style === 'string' ? p.style : 'amethyst';
  const state = typeof p.state === 'string' ? p.state : 'sealed';
  const shellCol = resolveColor((p.shell as ColorSpec) ?? '#564c64', env.theme);
  const crystalCol = resolveColor((p.crystal as ColorSpec) ?? '#c482ff', env.theme);
  const glowCol = resolveColor((p.glow as ColorSpec) ?? '#f2c6ff', env.theme);

  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);

    if (state === 'open') {
      // Split-open twin geode halves cradling a sparkling crystal cathedral!
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * r * 0.34, 0);
        ctx.fillStyle = propSurface(ctx, shellCol, 'stone', r);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.68, side > 0 ? -Math.PI * 0.55 : Math.PI * 0.45, side > 0 ? Math.PI * 0.55 : Math.PI * 1.55);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#1c1822';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        for (let j = 0; j < 3; j++) {
          const x = (j - 1) * r * 0.22;
          const height = r * (j === 1 ? 0.54 : 0.33);
          drawCrystalFace(ctx, x, -r * 0.10 + Math.abs(x) * 0.7, r * 0.16, height, crystalCol);
        }
        ctx.restore();
      }
      drawGlow(ctx, 0, -r * 0.12, r * 0.54, glowCol, 0.44);
      drawCrystalFace(ctx, -r * 0.06, r * 0.09, r * 0.15, r * 0.32, glowCol);
    } else {
      // Sealed volcanic/mineral geode nodule with 3 glowing crystal seams pointing toward its 3 spires!
      ctx.fillStyle = propSurface(ctx, shellCol, 'stone', r);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rad = r * (i % 2 === 0 ? 1.02 : 0.88);
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1c1822';
      ctx.lineWidth = 1.7;
      ctx.stroke();

      const pulse = 0.68 + 0.32 * Math.sin(env.time * (style === 'sun_topaz' ? 3.4 : 2.6));
      ctx.strokeStyle = withAlpha(glowCol, 0.85 * pulse);
      ctx.lineWidth = 2.0;
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
        ctx.stroke();
      }
      ctx.fillStyle = crystalCol;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
};

const geodeProng: GroupPainter = (env, group, def) => {
  const { ctx } = env;
  const p = def.params ?? {};
  const style = typeof p.style === 'string' ? p.style : 'amethyst';
  const rank = typeof p.rank === 'number' ? Math.max(1, Math.min(3, Math.round(p.rank))) : 1;
  const lit = Boolean(p.lit);
  const shellCol = resolveColor((p.shell as ColorSpec) ?? '#564c64', env.theme);
  const crystalCol = resolveColor((p.crystal as ColorSpec) ?? '#c482ff', env.theme);
  const glowCol = resolveColor((p.glow as ColorSpec) ?? '#f2c6ff', env.theme);

  // Visual pulse speed mirrors exact mechanical tempo (slow 1 -> med 2 -> fast 3)!
  const tempoOmega = rank === 1 ? (Math.PI * 2 / 1.55) : rank === 2 ? (Math.PI * 2 / 0.95) : (Math.PI * 2 / 0.52);

  for (const o of group) {
    const r = o.radius;
    const breath = lit ? 1.0 : (0.38 + 0.62 * Math.pow(0.5 + 0.5 * Math.sin(env.time * tempoOmega), 2));
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);

    if (lit) {
      // Settled harmonic resonance ring
      ctx.strokeStyle = withAlpha(glowCol, 0.78);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Stone collar base
    ctx.fillStyle = propSurface(ctx, shellCol, 'stone', r);
    ctx.beginPath();
    ctx.arc(0, 2, r * 0.84, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1822';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Crystal prong silhouette (height & slenderness step 1 -> 2 -> 3!)
    const tipH = r * (0.95 + rank * 0.28);
    const halfW = r * (0.66 - rank * 0.07);
    const bodyColor = lit ? shade(crystalCol, 0.18) : crystalCol;
    const foot = r * 0.22;
    drawCrystalFace(ctx, 0, (foot - tipH) / 2, halfW, (foot + tipH) / 2, bodyColor);
    if (style === 'prism_rime') {
      drawCrystalFace(ctx, -halfW * 0.64, -r * 0.2, halfW * 0.30, r * 0.36, crystalCol);
    } else if (style === 'sun_topaz') {
      drawCrystalFace(ctx, halfW * 0.66, -r * 0.18, halfW * 0.40, r * 0.28, crystalCol);
    }

    // Inner tempo pulse core
    drawGlow(ctx, 0, -tipH * 0.35, r * 0.38, glowCol, 0.8 * breath);

    // Architectural 1 / 2 / 3 etched luminous collar bands (instant glance readability!)
    for (let b = 0; b < rank; b++) {
      const by = r * (0.14 + b * 0.16);
      const span = r * (0.46 - b * 0.045);
      ctx.beginPath();
      ctx.moveTo(-span, by);
      ctx.quadraticCurveTo(0, by + r * 0.15, span, by);
      ctx.strokeStyle = shade(shellCol, -0.54);
      ctx.lineWidth = Math.max(1.4, r * 0.14);
      ctx.stroke();
      ctx.strokeStyle = withAlpha(glowCol, lit ? 0.95 : 0.55 + 0.4 * breath);
      ctx.lineWidth = Math.max(0.7, r * 0.057);
      ctx.stroke();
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
PAINTERS.scryingPool = scryingPool;
PAINTERS.glimmerGuide = glimmerGuide;
PAINTERS.guideWaysideStone = guideWaysideStone;
PAINTERS.guideMoteRing = guideMoteRing;
PAINTERS.wildFontShard = wildFontShard;
PAINTERS.geodeHeart = geodeHeart;
PAINTERS.geodeProng = geodeProng;
