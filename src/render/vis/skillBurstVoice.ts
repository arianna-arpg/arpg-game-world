import { SKILL_BURSTS, SKILL_BURST_STYLE as C, skillBurstVoice, type BurstMotif, type SkillBurstProfile } from '../../data/skillVisuals';
import { registerEffectVoice, type EffectVoiceFlash } from './effectVoice';
import { PROJECTILE_BURSTS, projectileBurstVoice, type ProjectileBurstProfile } from '../../data/projectileBursts';
import { drawProjectileRupture } from './projectileRupture';
import { SKILL_MATERIALS } from '../../data/skillMaterials';
import { fillStencil, stencil, strokeStencil } from './skillStencil';
import { drawBeastPrint } from './beastTracks';
import { traceFlashFigure } from './aoeTrace';
import { hash01, shade, withAlpha } from './color';

const TAU = Math.PI * 2;

/** Small reusable material marks, painted in a radial local frame. No text,
 * image assets, frame-random particles, or screen-space effects. */
export function drawSkillMark(ctx: CanvasRenderingContext2D, motif: BurstMotif, s: number, k: number): void {
  if (s <= 0) return;
  if (motif === 'tracks') {
    drawBeastPrint(ctx, 0, 0, 0, s);
    return;
  }
  const cut = SKILL_MATERIALS[motif];
  if (!cut) return;
  // Inherit both live pigments (including their opacity). A constant white
  // highlight would outlive fading shots and spoil dark outline passes.
  ctx.save();
  const flex = cut.flex ? cut.flex * Math.sin(k * TAU) : 0;
  ctx.transform(s / 10, flex * s / 10, 0, s / 10, 0, 0);
  // Reduce fine linework below combat zoom and on uncached canvas pens.
  const fine = s >= 2.5 && typeof Path2D !== 'undefined';
  const body = stencil(ctx, fine ? cut.body : cut.small);
  fillStencil(ctx, body,'evenodd');
  ctx.lineWidth = Math.min(2.3, Math.max(.55, ctx.lineWidth * 5 / s));
  ctx.lineJoin = 'round';
  strokeStencil(ctx, body);
  if (fine) {
    ctx.fillStyle = ctx.strokeStyle;
    ctx.globalAlpha *= .77 + .23 * Math.cos(TAU * k);
    fillStencil(ctx, stencil(ctx, cut.light));
  }
  ctx.restore();
}

/** Real hit shape and circular safe center are intersected separately: using
 * one even-odd path would paint OUTSIDE a crescent when its hole crosses it. */
function clipFootprint(ctx: CanvasRenderingContext2D, f: EffectVoiceFlash): void {
  ctx.beginPath(); traceFlashFigure(ctx, f); ctx.clip();
  if (f.edgeFrac && f.edgeFrac > 0) {
    const r = f.radius * Math.min(1, f.edgeFrac);
    ctx.beginPath(); ctx.rect(f.pos.x - f.radius * 2, f.pos.y - f.radius * 2, f.radius * 4, f.radius * 4);
    ctx.moveTo(f.pos.x + r, f.pos.y); ctx.arc(f.pos.x, f.pos.y, r, 0, TAU); ctx.clip('evenodd');
  }
}

export function drawSkillBurst(ctx: CanvasRenderingContext2D, f: EffectVoiceFlash, t: number,
  profile: SkillBurstProfile | ProjectileBurstProfile): void {
  if (!Number.isFinite(f.pos.x + f.pos.y + f.radius + t) || f.radius <= 0 || t <= 0) return;
  t = Math.min(1, t);
  const k = 1 - t, ease = 1 - t * t;
  const R = profile.focus === 'source' ? Math.min(f.radius, C.sourceRadius) : f.radius;
  const inner = Math.max(0, Math.min(1, f.edgeFrac ?? 0));
  const seed = ((f.pos.x * 13 + f.pos.y * 7) | 0) >>> 0;
  const width = Math.max(C.minWidth, Math.min(C.maxWidth, R * 0.02));
  ctx.save();
  clipFootprint(ctx, f);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = width;
  if (!profile.focus) {
    // Full extent is visible at birth: animated detail never pretends that
    // instantaneous damage is a travelling wave. Alpha is shared by all arts.
    ctx.beginPath(); traceFlashFigure(ctx, f);
    ctx.fillStyle = withAlpha(f.color, C.washAlpha * t); ctx.fill();
    ctx.strokeStyle = withAlpha(shade(f.color, 0.3), C.boundaryAlpha * t); ctx.stroke();
    if (inner > 0) {
      ctx.beginPath(); ctx.arc(f.pos.x, f.pos.y, R * inner, 0, TAU); ctx.stroke();
    }
  }
  ctx.translate(f.pos.x, f.pos.y);
  const rings = Math.min(3, Math.max(0, profile.rings ?? 0));
  ctx.strokeStyle = withAlpha(f.color, t * 0.35);
  for (let i = 0; i < rings; i++) {
    const reach = inner + (1 - inner) * (0.25 + ease * 0.65) * (1 - i * 0.18);
    ctx.beginPath(); ctx.arc(0, 0, R * reach, 0, TAU); ctx.stroke();
  }
  const layer = (motif: BurstMotif, secondary: boolean): void => {
    const count = Math.max(1, Math.min(C.maxMarks, profile.count));
    const organic = ['flame', 'cracks', 'spores', 'blood', 'steam', 'souls'].includes(motif);
    const travel = profile.motion === 'in' ? 1 - ease : profile.motion === 'orbit' ? 0.7 : ease;
    const distance = inner + (1 - inner) * (0.22 + travel * 0.58);
    const materialColor = secondary ? profile.echoColor ?? f.color : f.color;
    ctx.strokeStyle = withAlpha(shade(materialColor, secondary ? 0.18 : 0.62), t * C.inkAlpha * (secondary ? 0.65 : 1));
    ctx.fillStyle = withAlpha(shade(materialColor, secondary ? -0.05 : 0.18), t * C.inkAlpha * (secondary ? 0.45 : 0.65));
    for (let i = 0; i < count; i++) {
      const jitter = organic ? (hash01(i, 3, seed) - 0.5) * 0.45 : 0;
      const a = (f.facing ?? 0) + (i + (secondary ? 0.5 : 0)) * TAU / count + jitter
        + (profile.motion === 'orbit' ? ease * 1.2 * (secondary ? -1 : 1) : 0);
      const d = R * Math.min(C.detailReach, distance * (secondary ? 0.72 : 1)
        * (organic ? 0.85 + hash01(i, 4, seed) * 0.2 : 1));
      const size = Math.min(32, R * (secondary ? 0.105 : 0.17)) * (organic ? 0.8 + hash01(i, 5, seed) * 0.4 : 1);
      // Motion belongs to the material: steel leaves a sweep, electricity
      // crawls along its ring, and ice/earth fracture back toward the impact.
      // The head and its wake use the same clock, with no extra particles.
      if (!secondary) {
        ctx.save(); ctx.strokeStyle = withAlpha(f.color, t * 0.48); ctx.lineWidth = width * 1.5;
        ctx.beginPath();
        if (profile.motion === 'orbit') {
          if (motif === 'sparks') {
            const span = TAU / count;
            for (let j = 0; j <= 6; j++) {
              const b = a - span + span * j / 6;
              const rr = d + (j % 2 ? 1 : -1) * Math.min(7, R * 0.05);
              if (!j) ctx.moveTo(Math.cos(b) * rr, Math.sin(b) * rr);
              else ctx.lineTo(Math.cos(b) * rr, Math.sin(b) * rr);
            }
          } else ctx.arc(0, 0, Math.max(0.1, d), a - 0.8, a);
        } else {
          const tail = profile.motion === 'in' ? Math.min(R * 0.93, d + size * 2) : Math.max(R * inner, d - size * 2.4);
          ctx.moveTo(Math.cos(a) * tail, Math.sin(a) * tail);
          ctx.quadraticCurveTo(Math.cos(a + jitter) * (tail + d) / 2,
            Math.sin(a + jitter) * (tail + d) / 2, Math.cos(a) * d, Math.sin(a) * d);
        }
        ctx.stroke(); ctx.restore();
      }
      ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d);
      ctx.rotate(a + (profile.motion === 'in' ? Math.PI : 0));
      drawSkillMark(ctx, motif, size, k); ctx.restore();
    }
  };
  layer(profile.motif, false);
  if (profile.echo) layer(profile.echo, true);
  if ('release' in profile) drawProjectileRupture(ctx, f, t, profile);
  ctx.restore();
}

for (const [id, profile] of Object.entries(SKILL_BURSTS)) {
  registerEffectVoice(skillBurstVoice(id)!, (ctx, f, t) => drawSkillBurst(ctx, f, t, profile));
}
for (const [id, profile] of Object.entries(PROJECTILE_BURSTS)) {
  registerEffectVoice(projectileBurstVoice(id)!, (ctx, f, t) => drawSkillBurst(ctx, f, t, profile));
}
