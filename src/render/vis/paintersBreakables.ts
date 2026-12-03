// ---------------------------------------------------------------------------
// BIOME BREAKABLES & TACTICAL WRECKAGE PAINTERS — Show, Don't Tell.
//
// Registers top-down Canvas 2D brushes into the open PAINTERS table and
// declares strict param contracts via registerPainterParams so probe_painterparams
// verifies 100% coverage across every DOODAD_VISUALS row:
//   · breakableRubbleMound   — 8 solid low-cover rubble/wrack silhouettes
//   · breakableRemainsScree  — 7 non-blocking post-break floor scars & puddles
//   · breakableCharnelWreck  — 4 corpse-spilling / necrotic wreck silhouettes
//   · breakableMicroVessel   — 7 alchemical & elemental micro-vessels
//   · breakableLivingClutch  — 4 reactive biological clutches & blisters
//   · breakableResonantShard — 3 acoustic / conductive crystal & porcelain forms
// ---------------------------------------------------------------------------

import {
  PAINTERS,
  registerPainterParams,
  resolveColor as resolveThemeColor,
  type ColorSpec,
  type GroupPainter,
  type PaintEnv,
} from './painters';
import { hash01, shade, withAlpha } from './color';
import { fallenTimber, fieldStone, rootedStump } from './terrainProps';
import { mineralTrace, surfaceBeat, surfaceGlint, surfaceSeat } from './surfaceMotion';
import { drawCrystalFace, propSurface } from './propSurface';

function resolveColor(env: PaintEnv, spec: ColorSpec | undefined, fallback: string): string {
  return resolveThemeColor(spec, env.theme, fallback);
}

interface BreakableVisualParams {
  variant: string;
  material?: string;
  primary: ColorSpec;
  secondary: ColorSpec;
  accent: ColorSpec;
}

const PARAM_CONTRACT = {
  variant: 'string',
  primary: 'color',
  secondary: 'color',
  accent: 'color',
} as const;

// ===========================================================================
// 1. RUBBLE, SCREE & WRACK MOUNDS (Hit-Only Low Cover)
// ===========================================================================

const breakableRubbleMound: GroupPainter = (env, list, def) => {
  const { ctx } = env;
  const p = (def.params ?? {}) as unknown as Partial<BreakableVisualParams>;
  const variant = p.variant ?? 'cobble';
  const cPrim = resolveColor(env, p.primary, '#7c766c');
  const cSec = resolveColor(env, p.secondary, '#565048');
  const cAcc = resolveColor(env, p.accent, '#b8b0a0');

  for (const d of list) {
    const r = Math.max(8, d.radius);
    const h0 = hash01(d.pos.x, d.pos.y, 11);
    const h1 = hash01(d.pos.x, d.pos.y, 23);
    const baseRot = (d.rot ?? 0) + h0 * Math.PI * 2;

    ctx.save();
    ctx.translate(d.pos.x, d.pos.y);
    ctx.rotate(baseRot);

    // Ground dust / contact shadow apron
    ctx.fillStyle = withAlpha(shade(cSec, -0.45), 0.42);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.08, r * 1.04, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();

    if (variant === 'driftwood') {
      // Bleached salt-silvered ship ribs + dark kelp wrack + pale barnacles
      ctx.fillStyle = shade(cSec, -0.15);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.85, r * 0.65, 0.25, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 4; i++) {
        const ang = -0.7 + i * 0.48 + (hash01(d.pos.x, d.pos.y, 30 + i) - 0.5) * 0.25;
        ctx.save();
        ctx.rotate(ang);
        fallenTimber(ctx,r*.91,r*.15,i%2 ? cPrim : cSec,30+i);
        ctx.restore();
      }
      // Barnacle dots
      ctx.fillStyle = cAcc;
      for (let b = 0; b < 4; b++) {
        const ba = b * 1.6 + h1 * 3;
        ctx.beginPath();
        ctx.arc(Math.cos(ba) * r * 0.36, Math.sin(ba) * r * 0.28, r * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (variant === 'shoring' || variant === 'gabion') {
      // Fractured stone core + heavy timber beams or iron gabion stakes
      ctx.fillStyle = cSec;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();

      for (let k = 0; k < 5; k++) {
        const ka = (k / 5) * Math.PI * 2 + h0;
        const kr = r * (0.28 + 0.22 * hash01(d.pos.x, d.pos.y, 40 + k));
        ctx.fillStyle = k % 2 === 0 ? shade(cSec, 0.14) : shade(cSec, -0.1);
        ctx.beginPath();
        ctx.arc(Math.cos(ka) * r * 0.34, Math.sin(ka) * r * 0.34, kr, 0, Math.PI * 2);
        ctx.fill();
      }

      if (variant === 'gabion') {
        // Woven iron rim + stake posts
        ctx.strokeStyle = cPrim;
        ctx.lineWidth = Math.max(1.6, r * 0.14);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = cAcc;
        for (let s = 0; s < 6; s++) {
          const sa = (s / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(sa) * r * 0.76, Math.sin(sa) * r * 0.76, r * 0.11, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Crossed broken mine-shoring beams
        for (const ang of [-0.42, 0.58]) {
          ctx.save();
          ctx.rotate(ang);
          fallenTimber(ctx,r*.92,r*.18,cPrim,Math.round(ang*100));
          ctx.restore();
        }
      }
    } else if (variant === 'mudbrick' || variant === 'alabaster') {
      // Tumbled rectangular adobe bricks or fluted alabaster column drums + gilt edge
      for (let i = 0; i < 5; i++) {
        const ia = (i / 5) * Math.PI * 2 + h1 * 2;
        const distR = i === 4 ? 0 : r * 0.34;
        ctx.save();
        ctx.translate(Math.cos(ia) * distR, Math.sin(ia) * distR);
        ctx.rotate(ia * 0.7 + i);
        ctx.fillStyle = i === 4 ? shade(cPrim, 0.12) : i % 2 === 0 ? cPrim : cSec;
        const bw = r * 0.68;
        const bh = r * 0.42;
        ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
        ctx.strokeStyle = variant === 'alabaster' ? cAcc : shade(cSec, -0.28);
        ctx.lineWidth = Math.max(1, r * 0.07);
        ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
        ctx.restore();
      }
    } else if (variant === 'cairn') {
      // Three settling courses and a frost wedge trapped between the top two.
      fieldStone(ctx,-r*.24,r*.30,r*.77,r*.42,cSec,24);
      fieldStone(ctx,r*.40,r*.28,r*.51,r*.39,cPrim,67);
      fieldStone(ctx,-r*.06,-r*.05,r*.84,r*.40,cPrim,31);
      ctx.save();ctx.translate(r*.19,-r*.25);ctx.rotate(1.10);
      drawCrystalFace(ctx,0,0,r*.14,r*.50,cAcc,'ice');ctx.restore();
      mineralTrace(ctx,r*.22,-r*.23,r*.32,-r*.17,r*.07,'#eafaff',
        surfaceBeat(env.time, Math.floor(h0*65536), 'mineral'));
      fieldStone(ctx,-r*.19,-r*.48,r*.53,r*.33,shade(cPrim,.12),12);
    } else {
      for(let i=0;i<6;i++){
        const a=i*1.25+h0*3, spread=i===5?0:r*.52, sr=r*(i===5?.54:.46);
        fieldStone(ctx,Math.cos(a)*spread,Math.sin(a)*spread*.8-i*r*.026,sr,sr*.78,
          i%3?cPrim:cSec,i+Math.round(h1*41));
      }
    }

    ctx.restore();
  }
};

// ===========================================================================
// 2. REMAINS SCREE & MICRO-PUDDLES (Non-Blocking Floor Scars)
// ===========================================================================

const breakableRemainsScree: GroupPainter = (env, list, def) => {
  const { ctx, time } = env;
  const p = (def.params ?? {}) as unknown as Partial<BreakableVisualParams>;
  const variant = p.variant ?? 'cobble_scree';
  const cPrim = resolveColor(env, p.primary, '#6e685e');
  const cSec = resolveColor(env, p.secondary, '#4c463e');
  const cAcc = resolveColor(env, p.accent, '#a8a092');

  for (const d of list) {
    const r = Math.max(6, d.radius);
    const h0 = hash01(d.pos.x, d.pos.y, 17);

    ctx.save();
    ctx.translate(d.pos.x, d.pos.y);
    ctx.rotate((d.rot ?? 0) + h0 * Math.PI * 2);

    if (variant === 'tar_slick') {
      ctx.fillStyle = withAlpha(cPrim, 0.82);
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const rr = r * (0.76 + 0.22 * hash01(d.pos.x, d.pos.y, 90 + k));
        if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = withAlpha(cAcc, 0.45);
      ctx.lineWidth = Math.max(1, r * 0.06);
      ctx.beginPath();
      ctx.arc(-r * 0.18, -r * 0.16, r * 0.34, 0.2, 1.9);
      ctx.stroke();
    } else if (variant === 'gloam_pollen') {
      const pulse = 0.72 + 0.28 * Math.sin(time * 3.1 + h0 * 6.28);
      const grad = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
      grad.addColorStop(0, withAlpha(cAcc, 0.46 * pulse));
      grad.addColorStop(0.6, withAlpha(cPrim, 0.24 * pulse));
      grad.addColorStop(1, withAlpha(cSec, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = withAlpha(cAcc, 0.75 * pulse);
      for (let m = 0; m < 6; m++) {
        const ma = m * 1.05 + time * 0.35 + h0 * 4;
        const md = r * (0.22 + 0.48 * hash01(d.pos.x, d.pos.y, 110 + m));
        ctx.beginPath();
        ctx.arc(Math.cos(ma) * md, Math.sin(ma) * md, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Scattered low scree / splinters
      ctx.fillStyle = withAlpha(cSec, 0.3);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();
      const isWood = variant.includes('shoring') || variant.includes('driftwood');
      for (let k = 0; k < 6; k++) {
        const ka = (k / 6) * Math.PI * 2 + h0 * 2.4;
        const kd = r * (0.2 + 0.48 * hash01(d.pos.x, d.pos.y, 120 + k));
        ctx.save();
        ctx.translate(Math.cos(ka) * kd, Math.sin(ka) * kd);
        ctx.rotate(ka * 1.7);
        if (isWood) fallenTimber(ctx,r*.28,r*.064,k%2?cPrim:cAcc,k+44);
        else fieldStone(ctx,0,0,r*.19,r*.115,k%2?cPrim:cAcc,k*7+9);
        ctx.restore();
      }
    }

    ctx.restore();
  }
};

// ===========================================================================
// 3. CHARNEL, HUSK & CARRION WRECKS (Corpse-Spilling & Brood-Ambiguous)
// ===========================================================================

const breakableCharnelWreck: GroupPainter = (env, list, def) => {
  const { ctx } = env;
  const p = (def.params ?? {}) as unknown as Partial<BreakableVisualParams>;
  const variant = p.variant ?? 'bone_stack';
  const cPrim = resolveColor(env, p.primary, '#d8cfb8');
  const cSec = resolveColor(env, p.secondary, '#7a705e');
  const cAcc = resolveColor(env, p.accent, '#221c18');

  for (const d of list) {
    const r = Math.max(9, d.radius);
    const h0 = hash01(d.pos.x, d.pos.y, 29);

    ctx.save();
    ctx.translate(d.pos.x, d.pos.y);
    ctx.rotate((d.rot ?? 0) + h0 * Math.PI * 2);

    ctx.fillStyle = withAlpha('#120e10', 0.36);
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.94, 0, Math.PI * 2);
    ctx.fill();

    if (variant === 'bone_stack') {
      // Radial femur/rib bed + 3 stacked pale craniums
      ctx.strokeStyle = cSec;
      ctx.lineWidth = Math.max(1.8, r * 0.16);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI + h0;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -r * 0.8, Math.sin(a) * -r * 0.8);
        ctx.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
        ctx.stroke();
      }
      for (let s = 0; s < 3; s++) {
        const sa = (s / 3) * Math.PI * 2 + 0.4;
        const sd = s === 2 ? 0 : r * 0.3;
        const sx = Math.cos(sa) * sd;
        const sy = Math.sin(sa) * sd;
        const sr = s === 2 ? r * 0.34 : r * 0.28;
        ctx.fillStyle = s === 2 ? shade(cPrim, 0.1) : cPrim;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = cAcc;
        ctx.beginPath();
        ctx.arc(sx - sr * 0.32, sy + sr * 0.15, sr * 0.18, 0, Math.PI * 2);
        ctx.arc(sx + sr * 0.32, sy + sr * 0.15, sr * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (variant === 'web_cocoon') {
      // Anchor silk strands + wrapped spindle husk
      ctx.strokeStyle = withAlpha(cPrim, 0.55);
      ctx.lineWidth = Math.max(1, r * 0.08);
      for (let k = 0; k < 6; k++) {
        const ka = (k / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ka) * r * 1.05, Math.sin(ka) * r * 1.05);
        ctx.stroke();
      }
      const stir = surfaceBeat(env.time, Math.floor(h0*65536), 'stir');
      if (stir >= 0) ctx.scale(1+.075*Math.sin(stir*Math.PI*2), 1+.065*Math.sin(stir*Math.PI));
      ctx.fillStyle = cPrim;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.78, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = cSec;
      ctx.lineWidth = Math.max(1, r * 0.08);
      for (let b = -2; b <= 2; b++) {
        ctx.beginPath();
        ctx.moveTo(b * r * 0.22, -r * 0.42);
        ctx.lineTo(b * r * 0.22 + r * 0.08, r * 0.42);
        ctx.stroke();
      }
      ctx.fillStyle = cAcc;
      ctx.beginPath();
      ctx.arc(r * 0.2, -r * 0.06, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 'wicker_effigy') {
      // Bound bog-wicker tripod + lashed fetish skull/knot
      ctx.strokeStyle = cPrim;
      ctx.lineWidth = Math.max(2, r * 0.18);
      for (let k = 0; k < 3; k++) {
        const ka = (k / 3) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ka) * r * 0.82, Math.sin(ka) * r * 0.82);
        ctx.lineTo(Math.cos(ka + 2.4) * r * 0.45, Math.sin(ka + 2.4) * r * 0.45);
        ctx.stroke();
      }
      ctx.fillStyle = cSec;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = cAcc;
      ctx.lineWidth = Math.max(1.2, r * 0.1);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      rootedStump(ctx,r,cPrim,Math.round(h0*1024),{heart:cSec,fungus:cAcc});
    }

    ctx.restore();
  }
};

// ===========================================================================
// 4. ALCHEMICAL & ELEMENTAL MICRO-VESSELS
// ===========================================================================

const breakableMicroVessel: GroupPainter = (env, list, def) => {
  const { ctx, time } = env;
  const p = (def.params ?? {}) as unknown as Partial<BreakableVisualParams>;
  const variant = p.variant ?? 'pitch_jar';
  const cPrim = resolveColor(env, p.primary, '#a86a44');
  const cSec = resolveColor(env, p.secondary, '#423026');
  const cAcc = resolveColor(env, p.accent, '#ffb85c');

  for (const d of list) {
    const r = Math.max(8, d.radius);
    const h0 = hash01(d.pos.x, d.pos.y, 43);

    ctx.save();
    ctx.translate(d.pos.x, d.pos.y);
    ctx.rotate((d.rot ?? 0) + h0 * Math.PI * 2);

    ctx.fillStyle = withAlpha('#100c12', 0.38);
    ctx.beginPath();
    ctx.arc(0, r * 0.1, r * 0.88, 0, Math.PI * 2);
    ctx.fill();

    // Vessel body
    ctx.fillStyle = propSurface(ctx, cPrim, p.material ?? 'ceramic', r);
    ctx.beginPath();
    if (variant === 'wicker_hamper') {
      ctx.roundRect(-r * 0.72, -r * 0.56, r * 1.44, r * 1.12, r * 0.24);
    } else if (variant === 'barnacle_amphora') {
      ctx.ellipse(0, 0, r * 0.84, r * 0.56, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.strokeStyle = shade(cPrim, -0.32);
    ctx.lineWidth = Math.max(1.1, r * 0.09);
    ctx.stroke();

    if (variant === 'pitch_jar') {
      // Pinched lug handles and a rolled lip frame the tar at its true opening.
      for (const side of [-1, 1]) {
        ctx.strokeStyle = shade(cPrim, -0.20);
        ctx.lineWidth = r * 0.13;
        ctx.beginPath();
        ctx.ellipse(side * r * 0.65, -r * 0.08, r * 0.21, r * 0.28, side * 0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = shade(cPrim, 0.22);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.22, r * 0.50, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cSec;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.22, r * 0.38, r * 0.23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = cSec;
      ctx.lineWidth = r * 0.12;
      ctx.beginPath();
      ctx.moveTo(r * 0.26, -r * 0.18);
      ctx.bezierCurveTo(r * 0.52, 0, r * 0.29, r * 0.18, r * 0.47, r * 0.38);
      ctx.stroke();
      ctx.strokeStyle = withAlpha(cAcc, 0.78);
      ctx.lineWidth = Math.max(0.65, r * 0.065);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.22, r * 0.28, r * 0.14, 0, 3.3, 4.9);
      ctx.stroke();
    } else if (variant === 'wicker_hamper') {
      // Cross-weave + grain glint
      ctx.strokeStyle = cSec;
      ctx.lineWidth = Math.max(1, r * 0.08);
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, -r * 0.4); ctx.lineTo(r * 0.56, r * 0.4);
      ctx.moveTo(r * 0.56, -r * 0.4); ctx.lineTo(-r * 0.56, r * 0.4);
      ctx.stroke();
      ctx.fillStyle = cAcc;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 'rime_ewer') {
      // Fluted ice spikes around rim
      ctx.fillStyle = cAcc;
      for (let k = 0; k < 5; k++) {
        const ka = (k / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ka) * r * 0.5, Math.sin(ka) * r * 0.5);
        ctx.lineTo(Math.cos(ka - 0.18) * r * 0.92, Math.sin(ka - 0.18) * r * 0.92);
        ctx.lineTo(Math.cos(ka + 0.18) * r * 0.92, Math.sin(ka + 0.18) * r * 0.92);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = cSec;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      surfaceGlint(ctx,r*.82,0,r*.22,'#e5fbff',surfaceBeat(time, Math.floor(h0*65536), 'mineral'));
    } else if (variant === 'gloam_gourd') {
      const pulse = 0.78 + 0.22 * Math.sin(time * 3.0 + h0 * 6.28);
      ctx.fillStyle = withAlpha(cAcc, 0.9 * pulse);
      for (let k = 0; k < 4; k++) {
        const ka = (k / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(ka) * r * 0.36, Math.sin(ka) * r * 0.36, r * 0.18, r * 0.09, ka, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = cSec;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 'slag_crucible') {
      // Glowing molten throat + glowing crack seam
      ctx.fillStyle = cAcc;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = cAcc;
      ctx.lineWidth = Math.max(1.2, r * 0.1);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 0.72, r * 0.15);
      ctx.stroke();
      const heat = surfaceBeat(time, Math.floor(h0*65536), 'ember');
      mineralTrace(ctx,0,0,r*.71,r*.15,r*.12,'#ffdf8c',heat);
      if (heat >= 0) {
        ctx.fillStyle = withAlpha('#ffc66e', Math.sin(heat*Math.PI));
        ctx.beginPath(); ctx.arc(r*(.19+.12*heat), -r*heat*.76, r*(.105-.065*heat), 0, Math.PI*2); ctx.fill();
      }
    } else if (variant === 'barnacle_amphora') {
      // Twin handles + pale salt barnacles
      ctx.strokeStyle = cSec;
      ctx.lineWidth = Math.max(1.4, r * 0.12);
      ctx.beginPath();
      ctx.arc(r * 0.32, -r * 0.48, r * 0.22, Math.PI * 0.8, Math.PI * 2.1);
      ctx.arc(r * 0.32, r * 0.48, r * 0.22, -Math.PI * 0.1, Math.PI * 1.2);
      ctx.stroke();
      ctx.fillStyle = cAcc;
      ctx.beginPath();
      ctx.arc(-r * 0.24, -r * 0.14, r * 0.14, 0, Math.PI * 2);
      ctx.arc(-r * 0.08, r * 0.2, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 'canopic_jar': carved wax-sealed stopper + gold band
      ctx.strokeStyle = cAcc;
      ctx.lineWidth = Math.max(1.4, r * 0.11);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = cSec;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
};

// ===========================================================================
// 5. LIVING CLUTCHES, RESIN NODES & BROOD-BLISTERS
// ===========================================================================

const breakableLivingClutch: GroupPainter = (env, list, def) => {
  const { ctx, time } = env;
  const p = (def.params ?? {}) as unknown as Partial<BreakableVisualParams>;
  const variant = p.variant ?? 'amber_nodule';
  const cPrim = resolveColor(env, p.primary, '#e29a32');
  const cSec = resolveColor(env, p.secondary, '#5a3818');
  const cAcc = resolveColor(env, p.accent, '#ffe694');

  for (const d of list) {
    const r = Math.max(8, d.radius);
    const h0 = hash01(d.pos.x, d.pos.y, 53);
    const beat = variant === 'sanguine_blister'
      ? 1 + 0.07 * Math.sin(time * 3.6 + h0 * 6.28)
      : 1;

    ctx.save();
    ctx.translate(d.pos.x, d.pos.y);
    ctx.rotate((d.rot ?? 0) + h0 * Math.PI * 2);
    ctx.scale(beat, beat);

    ctx.fillStyle = withAlpha(shade(cSec, -0.4), 0.42);
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.92, 0, Math.PI * 2);
    ctx.fill();

    if (variant === 'peat_grub_mound' || variant === 'chitin_clutch') {
      ctx.fillStyle = cSec;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
      ctx.fill();
      const lobes = variant === 'chitin_clutch' ? 4 : 5;
      const seed = Math.floor(h0*65536);
      const moving = surfaceSeat(time, seed, 'stir', lobes), stir = surfaceBeat(time,seed,'stir');
      for (let i = 0; i < lobes; i++) {
        const ia = (i / lobes) * Math.PI * 2 + 0.3;
        const idist = r * 0.34;
        ctx.save();
        ctx.translate(Math.cos(ia) * idist, Math.sin(ia) * idist);
        ctx.rotate(ia);
        if (i === moving && stir >= 0) {
          const twitch = Math.sin(stir*Math.PI*2) * Math.sin(stir*Math.PI);
          ctx.translate(r*.10*twitch, 0); ctx.rotate(twitch*.30);
          ctx.scale(1+.12*twitch,1-.07*twitch);
        }
        ctx.fillStyle = variant === 'chitin_clutch' ? cPrim : cAcc;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.28, r * 0.19, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      // Translucent dome ('amber_nodule' | 'sanguine_blister')
      ctx.fillStyle = cSec;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = propSurface(ctx, cPrim, p.material ?? 'slime', r);
      ctx.beginPath();
      ctx.arc(0, -r * 0.04, r * 0.68, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = withAlpha(cAcc, 0.85);
      ctx.beginPath();
      ctx.ellipse(-r * 0.2, -r * 0.22, r * 0.26, r * 0.15, -0.5, 0, Math.PI * 2);
      ctx.fill();
      if (variant === 'amber_nodule') mineralTrace(ctx,-r*.40,-r*.14,r*.32,-r*.19,
        r*.09,cAcc,surfaceBeat(time,Math.floor(h0*65536),'mineral'));
    }

    ctx.restore();
  }
};

// ===========================================================================
// 6. RESONANT & CONDUCTIVE SHARDS (Domino Chain-Shatter & Static Reeds)
// ===========================================================================

const breakableResonantShard: GroupPainter = (env, list, def) => {
  const { ctx, time } = env;
  const p = (def.params ?? {}) as unknown as Partial<BreakableVisualParams>;
  const variant = p.variant ?? 'calcite_cluster';
  const cPrim = resolveColor(env, p.primary, '#bfe4ff');
  const cSec = resolveColor(env, p.secondary, '#587898');
  const cAcc = resolveColor(env, p.accent, '#ffffff');

  for (const d of list) {
    const r = Math.max(8, d.radius);
    const h0 = hash01(d.pos.x, d.pos.y, 67);
    const shimmer = 0.78 + 0.22 * Math.sin(time * 2.8 + h0 * 6.28);

    ctx.save();
    ctx.translate(d.pos.x, d.pos.y);
    ctx.rotate((d.rot ?? 0) + h0 * Math.PI * 2);

    ctx.fillStyle = withAlpha(shade(cSec, -0.45), 0.36);
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.88, 0, Math.PI * 2);
    ctx.fill();

    if (variant === 'chime_porcelain') {
      // Fluted alabaster-porcelain vessel + gilt resonant halo ring
      ctx.strokeStyle = withAlpha(cAcc, 0.72 * shimmer);
      ctx.lineWidth = Math.max(1.2, r * 0.09);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = propSurface(ctx, cPrim, p.material ?? 'ceramic', r);
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const ka = (k / 8) * Math.PI * 2;
        const kr = r * (k % 2 === 0 ? 0.72 : 0.58);
        if (k === 0) ctx.moveTo(Math.cos(ka) * kr, Math.sin(ka) * kr);
        else ctx.lineTo(Math.cos(ka) * kr, Math.sin(ka) * kr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cSec;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 'calcite_cluster' | 'fulgurite_reed': radiating crystalline needles / vitrified lightning tubes
      const prongs = variant === 'fulgurite_reed' ? 4 : 5;
      for (let i = 0; i < prongs; i++) {
        const pa = (i / prongs) * Math.PI * 2 + 0.25;
        const len = r * (0.78 + 0.2 * hash01(d.pos.x, d.pos.y, 80 + i));
        ctx.save();
        ctx.rotate(pa);
        ctx.save(); ctx.rotate(Math.PI / 2);
        drawCrystalFace(ctx, 0, -len * 0.45, r * 0.20, len * 0.55, i % 2 === 0 ? cPrim : cSec);
        ctx.restore();
        ctx.strokeStyle = withAlpha(cAcc, 0.8 * shimmer);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(r * 0.12, 0);
        ctx.lineTo(len * 0.88, 0);
        ctx.stroke();
        const seed = Math.floor(h0*65536);
        const rhythm = variant === 'fulgurite_reed' ? 'static' : 'mineral';
        if (i === surfaceSeat(time, seed, rhythm, prongs)) {
          const beat = surfaceBeat(time, seed, rhythm);
          mineralTrace(ctx,r*.18,0,len*.68,0,r*.10,cAcc,beat);
          surfaceGlint(ctx,len*.87,0,r*.21,cAcc,beat);
        }
        ctx.restore();
      }
    }

    ctx.restore();
  }
};

PAINTERS.breakableRubbleMound = breakableRubbleMound;
PAINTERS.breakableRemainsScree = breakableRemainsScree;
PAINTERS.breakableCharnelWreck = breakableCharnelWreck;
PAINTERS.breakableMicroVessel = breakableMicroVessel;
PAINTERS.breakableLivingClutch = breakableLivingClutch;
PAINTERS.breakableResonantShard = breakableResonantShard;

registerPainterParams('breakableRubbleMound', PARAM_CONTRACT);
registerPainterParams('breakableRemainsScree', PARAM_CONTRACT);
registerPainterParams('breakableCharnelWreck', PARAM_CONTRACT);
registerPainterParams('breakableMicroVessel', PARAM_CONTRACT);
registerPainterParams('breakableLivingClutch', PARAM_CONTRACT);
registerPainterParams('breakableResonantShard', PARAM_CONTRACT);
