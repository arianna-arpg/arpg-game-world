import { drawRelief } from './skillRelief';
import './projectileArtVoice';
import { drawScion } from './artFamilyCues';
import type { CultivarStrain } from '../../engine/cultivars';
import '../../data/glyphParts';
import { paintLook, lookPalette } from './parts';
import { projectileFlightProfile } from '../../data/projectileArtVisuals';
import { BEAM_FOCUS, SKILL_BEAMS, SKILL_FLIGHT_STYLE as C, fieldMarkCount, skillBeamVoice, type SkillFieldProfile } from '../../data/skillFlightVisuals';
import { SKILL_AREA_PROFILES, fieldProfile, skillFieldImpactVoice } from '../../data/skillAreaVisuals';
import { skillStrikeProfile } from '../../data/skillStrikeVisuals';
import { drawSkillStrike } from './skillStrikeVoice';
import { SKILL_SELFS } from '../../data/skillSelfVisuals';
import { SKILL_MOVEMENTS } from '../../data/skillMovementVisuals';
import { SKILL_TARGETS } from '../../data/skillTargetVisuals';
import { drawSelfGlyph } from './skillSelfVoice';
import { drawMovementGesture } from './skillMovementVoice';
import { drawTargetSeal } from './skillTargetVoice';
import { lightningProfile } from '../../data/lightningVisuals';
import { drawLightningHead } from './lightningVoice';
import { presenceProfile } from '../../data/skillPresenceVisuals';
import { drawPresenceField, drawPresenceGlyph } from './skillPresenceVoice';
import type { SkillFieldVisual } from '../../engine/skillFieldVisual';
import { PROJ_FORM_GEO } from '../../engine/projForms';
import { drawBlizzard } from './blizzard';
import { drawSpellFlightCore } from './spellFlightCore';
import { drawSkillMark } from './skillBurstVoice';
import { CRESCENT_ARC, traceAoePath, traceGroundFootprint } from './aoeTrace';
import { AOE_SHAPE } from '../../engine/skills';
import { registerEffectVoice, type EffectVoiceFlash } from './effectVoice';
import { shade, withAlpha, hash01 } from './color';

const TAU = Math.PI * 2;
export interface SkillFlightVisual {
  skillVisualId?: string;
  inst?: { def: { id: string } };
  pos: { x: number; y: number }; radius: number; dir: number; age: number;
  color: string; shape: string; cosmeticProjectile?: string;
}
export function flightProfile(p: SkillFlightVisual) {
  const id = p.skillVisualId ?? p.inst?.def.id ?? '';
  return projectileFlightProfile(id);
}

/** The moving damage field belongs to the projectile; gaps in the wisps let
 * actors and ground warnings remain visible underneath a large scaled field. */
export function drawFlightAura(ctx: CanvasRenderingContext2D, p: SkillFlightVisual, radius: number): void {
  if (!(radius > 0) || !Number.isFinite(radius)) return;
  const v = flightProfile(p);
  const n = Math.min(C.maxMarks, Math.max(2, v?.count ?? 3));
  ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.beginPath(); ctx.arc(0, 0, radius, 0, TAU); ctx.clip();
  ctx.fillStyle = withAlpha(p.color, .055); ctx.fill();
  ctx.lineWidth = Math.min(2.5, Math.max(.75, radius * .025));
  for (let i = 0; i < n; i++) {
    ctx.save(); ctx.rotate(p.age * 1.7 + i * TAU / n);
    ctx.strokeStyle = withAlpha(shade(p.color, .45), .57);
    ctx.beginPath(); ctx.arc(0, 0, radius * .98, -.4, .36); ctx.stroke();
    ctx.fillStyle = withAlpha(p.color, .53);
    ctx.beginPath(); ctx.moveTo(radius * .92, 0);
    ctx.bezierCurveTo(radius * .96, -radius * .35, radius * .61, -radius * .55, radius * .49, -radius * .52);
    ctx.quadraticCurveTo(radius * .82, -radius * .28, radius * .92, 0); ctx.fill();
    ctx.translate(radius * .57, 0);
    drawSkillMark(ctx, v?.echo ?? v?.head ?? 'arcs', Math.min(11, radius * .13), (Math.sin(p.age * 4 + i) + 1) / 2);
    ctx.restore();
  }
  ctx.restore();
}

/** Wakes are faint, trailing decoration. The unchanged collision form remains
 * the bright head; wide forms retain their shared PROJ_FORM_GEO boundary. */
export function drawSkillFlightWake(ctx: CanvasRenderingContext2D, p: SkillFlightVisual): boolean {
  if (lightningProfile(p.skillVisualId ?? p.inst?.def.id ?? '')) return true; // the measured path owns its wake
  const v = flightProfile(p);
  if (!v || p.radius <= 0 || !Number.isFinite(p.radius + p.dir + p.age + p.pos.x + p.pos.y)) return false;
  const r = p.radius, count = Math.min(C.maxMarks, v.count), phase = p.age * (v.motion === 'pulse' ? 9 : 5);
  ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.rotate(p.dir);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(0.6, r * 0.13);
  for (let i = 0; i < count; i++) {
    const q = (i + 1) / count, x = -r * (0.8 + 3.4 * q);
    const wobble = v.motion === 'weave' ? Math.sin(phase - q * 5) * r * 0.35 : 0;
    const s = r * (0.18 + (1 - q) * 0.3);
    ctx.strokeStyle = withAlpha(p.color, (0.6 - q * 0.25) * (0.85 + 0.15 * Math.sin(phase - i)));
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath();
    switch (v.wake) {
      case 'ribbon':
        ctx.moveTo(x, wobble); ctx.bezierCurveTo(x + r * .35, wobble - s, x + r * .7, wobble + s, x + r, wobble); break;
      case 'beads':
        ctx.ellipse(x, wobble, s * (1 + .25 * Math.sin(phase - i)), s * .65, 0, 0, TAU); break;
      case 'fork':
        ctx.moveTo(x, wobble); ctx.lineTo(x + s, -s); ctx.lineTo(x + s * 1.5, s);
        ctx.lineTo(x + r, 0); ctx.moveTo(x + s, -s); ctx.lineTo(x, -s * 2); break;
      case 'saw':
        ctx.moveTo(x - s, -s); ctx.lineTo(x + s, 0); ctx.lineTo(x - s, s); break;
      case 'helix':
        for (const sign of [-1, 1]) {
          const y = Math.sin(phase - q * TAU) * r * .65 * sign;
          ctx.moveTo(x, y); ctx.quadraticCurveTo(x + r * .4, y + s * sign, x + r * .8, Math.sin(phase - q * TAU + 1) * r * .65 * sign);
        } break;
      case 'rings':
        ctx.ellipse(x, wobble, s * .45, s * (1.6 + .3 * Math.sin(phase - i)), 0, 0, TAU); break;
      case 'vapor':
        ctx.moveTo(x - s, wobble); ctx.bezierCurveTo(x, wobble - s * 2, x + r * .5, wobble + s * 2, x + r, wobble); break;
      case 'links':
        ctx.moveTo(x - s, 0); ctx.lineTo(x, -s); ctx.lineTo(x + s, 0); ctx.lineTo(x, s); ctx.closePath(); break;
      case 'quills':
        ctx.moveTo(x - s, -s * 1.4); ctx.lineTo(x + s, 0); ctx.lineTo(x - s, s * 1.4); break;
    }
    ctx.stroke();
  }
  // Wide forms carry the source material in their wake as well as their
  // native collision boundary; decorative anatomy never expands that boundary.
  ctx.save(); ctx.translate(-r * 2.3, 0); ctx.rotate(v.motion === 'tumble' ? phase : 0);
  ctx.strokeStyle = withAlpha(shade(p.color, .35), .6); ctx.fillStyle = withAlpha(p.color, .45);
  drawSkillMark(ctx, v.head, r * .36, (Math.sin(phase) + 1) / 2);
  ctx.restore();
  if (v.echo) {
    ctx.translate(-r * 3.5, 0); ctx.rotate(v.motion === 'tumble' ? -phase : 0);
    ctx.strokeStyle = withAlpha(shade(p.color, .35), .4); ctx.fillStyle = withAlpha(p.color, .32);
    drawSkillMark(ctx, v.echo, r * .27, (Math.sin(phase) + 1) / 2);
  }
  ctx.restore(); return true;
}

function clipFramedShape(ctx: CanvasRenderingContext2D, p: SkillFlightVisual): void {
  const r = p.radius;
  ctx.beginPath();
  if (p.shape === 'line') {
    const g = PROJ_FORM_GEO.line;
    ctx.rect(-g.hAlong * r, -g.hAcross * r, 2 * g.hAlong * r, 2 * g.hAcross * r);
  } else if (p.shape === 'square') {
    const g = PROJ_FORM_GEO.square;
    ctx.rotate(p.age * g.tumbleRate);
    ctx.rect(-g.half * r, -g.half * r, 2 * g.half * r, 2 * g.half * r);
  } else if (p.shape === 'triangle') {
    ctx.moveTo(r, 0); ctx.lineTo(-r, r * PROJ_FORM_GEO.triangle.base);
    ctx.lineTo(-r, -r * PROJ_FORM_GEO.triangle.base); ctx.closePath();
  } else {
    ctx.rotate(p.age * PROJ_FORM_GEO.octagon.spinRate - p.dir);
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8;
      if (!i) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
  }
  ctx.clip();
}

function drawFlightFrontAccent(
  ctx: CanvasRenderingContext2D,
  front: NonNullable<ReturnType<typeof flightProfile>>['front'],
  r: number,
  color: string,
  phase: number,
): void {
  if (!front) return;
  ctx.save();
  ctx.strokeStyle = shade(color, .68);
  ctx.fillStyle = shade(color, .45);
  ctx.lineWidth = Math.max(.7, r * .13);
  if (front === 'capacitor') {
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const a = -0.75 + (i / 4) * 1.5;
      const rr = r * (0.78 + (i % 2 ? 0.1 : -0.06));
      if (!i) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.stroke();
  } else if (front === 'flameRibbon' || front === 'cinderWall') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, -0.9, 0.9);
    ctx.stroke();
  } else if (front === 'rime') {
    ctx.beginPath();
    ctx.moveTo(r * 0.58, -r * 0.48);
    ctx.lineTo(r * 0.92, 0);
    ctx.lineTo(r * 0.58, r * 0.48);
    ctx.stroke();
  } else if (front === 'gale') {
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, sign * 0.18 + Math.sin(phase) * 0.08, sign * 0.85);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Local coordinates, called only after a wardrobe body declined the draw. */
export function drawSkillFlightHead(ctx: CanvasRenderingContext2D, p: SkillFlightVisual): boolean {
  if (drawLightningHead(ctx, p)) return true;
  const v = flightProfile(p);
  if (!v || p.radius <= 0 || !Number.isFinite(p.radius + p.dir + p.age)) return false;
  if (v.core && drawSpellFlightCore(ctx, p, v.core)) return true;
  const framedShape = ['line', 'square', 'triangle', 'octagon'].includes(p.shape);
  if (p.shape !== 'circle' && !framedShape) return false;
  const r = p.radius, phase = p.age * 6;
  if (v.weapon) {
    ctx.save(); ctx.rotate(p.dir);
    if (framedShape) {
      // Inlay anatomy inside the native form, retaining its entire boundary.
      // Wide lines use the collision registry; compact forms retain their
      // existing outline and simulation-age rotation. Art never changes hits.
      clipFramedShape(ctx, p);
      ctx.fillStyle = withAlpha(p.color, .15); ctx.fill();
      ctx.strokeStyle = withAlpha(p.color, .65); ctx.lineWidth = Math.max(.65, r * .07); ctx.stroke();
      if (p.shape === 'line') ctx.scale(PROJ_FORM_GEO.line.hAlong / 1.8, PROJ_FORM_GEO.line.hAcross / 1.05);
      else if (p.shape === 'square') ctx.scale(PROJ_FORM_GEO.square.half, PROJ_FORM_GEO.square.half);
    } else {
      // Circle heads stay inside the contact disc; decorative shafts trail
      // aft within the existing flight-wake culling envelope.
      ctx.beginPath(); ctx.rect(-4.5 * r, -r, 5.5 * r, 2 * r); ctx.clip();
    }
    const pose = v.weaponPose;
    const x = Number.isFinite(pose?.x) ? Math.max(-1, Math.min(0, pose!.x!)) : framedShape ? 0 : -.6;
    const scale = Number.isFinite(pose?.scale) ? Math.max(.1, Math.min(1.5, pose!.scale!)) : 1;
    const spin = Number.isFinite(pose?.spin) ? Math.max(-20, Math.min(20, pose!.spin!)) : 0;
    if (v.front) drawFlightFrontAccent(ctx, v.front, r, p.color, phase);
    ctx.translate(x * r, 0); if (spin) ctx.rotate(p.age * spin);
    paintLook(ctx, r * scale, { parts: v.weapon }, lookPalette(p.color));
    ctx.restore(); return true;
  }
  ctx.save();
  if (framedShape) {
    ctx.rotate(p.dir);
    clipFramedShape(ctx, p);
    ctx.fillStyle = withAlpha(p.color, .2); ctx.fill();
    ctx.strokeStyle = withAlpha(p.color, .72); ctx.lineWidth = Math.max(.7, r * .08); ctx.stroke();
    if (v.front) drawFlightFrontAccent(ctx, v.front, r, p.color, phase);
    ctx.rotate(v.motion === 'tumble' ? phase : v.motion === 'weave' ? Math.sin(phase) * .18 : 0);
  } else {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
    ctx.rotate(p.dir);
    if (v.front) drawFlightFrontAccent(ctx, v.front, r, p.color, phase);
    ctx.rotate(v.motion === 'tumble' ? phase : v.motion === 'weave' ? Math.sin(phase) * .18 : 0);
  }
  const breath = v.motion === 'pulse' ? .85 + .15 * Math.sin(phase * 1.5) : 1;
  ctx.lineWidth = Math.max(.75, r * .17); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = shade(p.color, .6); ctx.fillStyle = p.color;
  if (v.body === 'orb') {
    ctx.beginPath(); ctx.arc(0, 0, r * .58 * breath, 0, TAU); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.rotate(i * TAU / 3 + phase * .35); ctx.translate(r * .65, 0);
      drawSkillMark(ctx, v.head, r * .3, (Math.sin(phase) + 1) / 2); ctx.restore();
    }
  } else if (v.body === 'star' || v.body === 'cluster') {
    const n = v.body === 'star' ? 4 : 3;
    for (let i = 0; i < n; i++) {
      ctx.save(); ctx.rotate(i * TAU / n + (v.body === 'cluster' ? phase * .4 : 0)); ctx.translate(r * .45, 0);
      drawSkillMark(ctx, v.head, r * .42, (Math.sin(phase + i) + 1) / 2); ctx.restore();
    }
  } else drawSkillMark(ctx, v.head, r * .78 * breath, (Math.sin(phase) + 1) / 2);
  ctx.restore(); return true;
}

export { fieldProfile } from '../../data/skillAreaVisuals';

/** Clip architecture independently against the footprint and each safe hole.
 * The engine's circular edgeOnly and shaped closing cage are different tests. */
export function clipSkillField(ctx: CanvasRenderingContext2D, z: SkillFieldVisual): void {
  const { x, y } = z.pos, r = z.radius;
  ctx.beginPath();
  traceGroundFootprint(ctx,z.pos,r,z.shape,z.facing,z.arcRad,z.seg);
  ctx.clip();
  for (const [fraction, circular] of [[z.edgeFrac, true], [z.edge, false]] as const) {
    if (!fraction || fraction <= 0) continue;
    ctx.beginPath(); ctx.rect(x - r * 3, y - r * 3, r * 6, r * 6);
    if (circular) { ctx.moveTo(x + r * fraction, y); ctx.arc(x, y, r * fraction, 0, TAU); }
    else traceAoePath(ctx, x, y, r * fraction, z.shape, z.facing); // zoneHoleSpares uses the default arc
    ctx.clip('evenodd');
  }
}

function drawFieldImprint(ctx: CanvasRenderingContext2D, z: SkillFieldVisual, kind: SkillFieldProfile['imprint'],
  size: number, age: number): boolean {
  const id = z.skillId, pos = { x: 0, y: 0 };
  switch (kind) {
    case 'flight':
      return drawSkillFlightHead(ctx, { skillVisualId: id, radius: size, pos, color: z.color, dir: 0, age, shape: 'circle' });
    case 'strike': {
      const art = skillStrikeProfile(id);
      if (!art) return false;
      drawSkillStrike(ctx, { pos, radius:size, color:z.color, life:1-age, maxLife:1 }, 1-age, art, false); return true;
    }
    case 'movement':
      if (!SKILL_MOVEMENTS[id]) return false;
      drawMovementGesture(ctx, SKILL_MOVEMENTS[id], size, age, z.color); return true;
    case 'self':
      if (!SKILL_SELFS[id]) return false;
      drawSelfGlyph(ctx, SKILL_SELFS[id], size, z.color, age); return true;
    case 'presence': {
      const art = presenceProfile(id);
      if (!art) return false;
      drawPresenceGlyph(ctx, art, size, z.color, age, 'idle'); return true;
    }
    case 'target':
      if (!SKILL_TARGETS[id]) return false;
      ctx.strokeStyle=shade(z.color,.45); ctx.lineWidth=1.5;
      drawTargetSeal(ctx, SKILL_TARGETS[id].seal, size*.77, age); return true;
    default: return false;
  }
}

const foliarScions = { fire:'pyre_thorn', cold:'rime_calyx', lightning:'fulgur_bough', chaos:'blight_pitcher' } as const satisfies Record<Exclude<NonNullable<SkillFieldVisual['foliarElement']>,'physical'>, CultivarStrain>;

export function drawSkillField(ctx: CanvasRenderingContext2D, z: SkillFieldVisual, time: number): boolean {
  const painted = drawNativeSkillField(ctx,z,time);
  if (!z.foliarElement || z.foliarElement === 'physical' || !z.exploded || z.linger <= 0 || z.onGround || !(z.radius > 0)) return painted;
  ctx.save(); clipSkillField(ctx,z);
  const strain = foliarScions[z.foliarElement];
  const scale = Math.min(1.15, z.radius / 32);
  for (let i=0;i<3;i++) {
    const angle = z.facing + i*TAU/3;
    const r = z.radius * Math.max(.76, (Math.max(z.edgeFrac ?? 0, z.edge ?? 0) + 1) / 2);
    const t = (i+1)/4;
    const x = z.seg ? z.seg.ax + (z.seg.bx-z.seg.ax)*t : z.pos.x + r*Math.cos(angle);
    const y = z.seg ? z.seg.ay + (z.seg.by-z.seg.ay)*t : z.pos.y + r*Math.sin(angle);
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale); drawScion(ctx,strain); ctx.restore();
  }
  ctx.restore();
  return true;
}

/** A rose window opening in the turf. The rim stays put while the inlay
 * brightens on the field's real cadence. Only the recipient shows a payout. */
function drawConsecratedEcho(ctx: CanvasRenderingContext2D, z: SkillFieldVisual, phase: number): void {
  const r = z.radius, beat = (1 + Math.cos(phase * TAU)) * .5;
  const ink = '#b6ffce', gold = '#ffeaad';
  ctx.save();
  clipSkillField(ctx, z);
  ctx.translate(z.pos.x, z.pos.y);
  ctx.globalAlpha *= Math.min(1, z.linger / .32, (z.mendAge ?? 1) / .18);
  const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  wash.addColorStop(0, withAlpha(ink, .03));
  wash.addColorStop(.79, withAlpha(z.color, .12 + .09 * beat));
  wash.addColorStop(1, withAlpha(ink, .27));
  ctx.fillStyle = wash;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.lineJoin = 'round';
  const n = r < 56 ? 6 : 10;
  for (let i = 0; i < n; i++) {
    const a = TAU * i / n;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -r * .92);
    for (const side of [1, -1]) {
      ctx.bezierCurveTo(side*r*.05, -r*.74, side*r*.37, -r*.65, 0, -r*.22);
      ctx.moveTo(0, -r * .92);
    }
    ctx.strokeStyle = withAlpha(ink, .32 + .23 * beat);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -r*.93);
      ctx.quadraticCurveTo(side*r*.17, -r*.995, side*r*.25, -r*.90);
      ctx.quadraticCurveTo(side*r*.12, -r*.91, 0, -r*.93);
      ctx.fillStyle = withAlpha(i % 2 ? ink : gold, .75);
      ctx.fill();
    }
    if (i % 2 === 0) {
      // Upright even on a rotating footprint, distinct from damage glyphs.
      ctx.translate(0, -r * .69);
      ctx.rotate(-a);
      const k = Math.min(8, r * .095) * (.9 + .1 * beat);
      ctx.beginPath();
      ctx.moveTo(-k, 0); ctx.lineTo(k, 0);
      ctx.moveTo(0, -k); ctx.lineTo(0, k);
      ctx.strokeStyle = 'rgba(24,67,48,.8)';
      ctx.lineWidth = k * .75;
      ctx.stroke();
      ctx.strokeStyle = withAlpha(gold, .77 + .23 * beat);
      ctx.lineWidth = k * .42;
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawNativeSkillField(ctx: CanvasRenderingContext2D, z: SkillFieldVisual, time: number): boolean {
  if (z.mendPhase !== undefined && z.skillId === 'consecration' && z.exploded && z.linger > 0
      && !z.onGround && z.radius > 0 && Number.isFinite(z.radius + z.pos.x + z.pos.y)) {
    drawConsecratedEcho(ctx, z, z.mendPhase);
    return true;
  }
  if (!z.onGround && presenceProfile(z.skillId)?.family === 'storm' && z.radius > 0 && Number.isFinite(z.radius + z.pos.x + z.pos.y + time)) {
    ctx.save(); clipSkillField(ctx, z); drawPresenceField(ctx, z, time); ctx.restore(); return true;
  }
  const p = fieldProfile(z.skillId);
  // Ground-qualified strikes must keep the existing per-cell roil: decorative
  // ink in a dry, unhittable cell would falsely advertise damage.
  if (!p || z.onGround || z.radius <= 0 || !Number.isFinite(z.radius + z.pos.x + z.pos.y + time)) return false;
  if (p.blizzard) {
    ctx.save(); clipSkillField(ctx, z); ctx.translate(z.pos.x, z.pos.y);
    ctx.globalAlpha *= z.exploded ? 1 : .38;
    drawBlizzard(ctx, z, time, p.blizzard); ctx.restore(); return true;
  }
  if (p.dewBells && z.exploded) {
    ctx.save(); clipSkillField(ctx,z); ctx.translate(z.pos.x,z.pos.y);
    const n=fieldMarkCount(p,z.radius), turn=Math.PI*2;
    const size=Math.min(10,z.radius*.13), phase=(z.layoutSeed ?? 0)%n;
    ctx.strokeStyle=withAlpha(z.color,.64); ctx.lineWidth=Math.min(1.7,size*.2); ctx.lineCap='round';
    for(let i=0;i<n;i++) {
      const a=(i+phase*.27)*turn/n;
      ctx.save(); ctx.rotate(a); ctx.translate(z.radius*.82,0);
      const sway=.12*Math.sin(time*1.6+i); ctx.rotate(sway);
      ctx.beginPath(); ctx.moveTo(0,-size*1.1); ctx.quadraticCurveTo(-size*.8,-size*1.5,-size*.86,-size*.3);
      ctx.stroke(); ctx.translate(-size*.86,-size*.3);
      ctx.fillStyle=withAlpha(z.color,.44);
      ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(-size*.34,0,-size*.37,size*.38);
      ctx.lineTo(-size*.55,size*.68); ctx.quadraticCurveTo(0,size*.42,size*.55,size*.68);
      ctx.quadraticCurveTo(size*.26,0,0,0); ctx.fill(); ctx.stroke();
      ctx.fillStyle=withAlpha(shade(z.color,.7),.8);
      ctx.beginPath(); ctx.ellipse(0,size*(.88+.1*Math.sin(time*2+i)),size*.13,size*.2,0,0,turn); ctx.fill();
      ctx.restore();
    }
    ctx.restore(); return true;
  }
  if (p.column && z.exploded) {
    const r = z.radius;
    ctx.save(); ctx.translate(z.pos.x, z.pos.y);
    ctx.strokeStyle = withAlpha(z.color, .7); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const phase = time * 4 + i * 2.4, x = Math.sin(i * 5) * r * .35;
      const height = r * (1.3 + .35 * Math.sin(phase));
      ctx.fillStyle = withAlpha(i % 2 ? shade(z.color, .7) : z.color, .25 + .1 * Math.sin(phase));
      ctx.beginPath(); ctx.moveTo(x - r * .2, 0);
      ctx.bezierCurveTo(x - r * .45, -height * .4, x + r * .25, -height * .7, x + Math.sin(phase) * r * .25, -height);
      ctx.bezierCurveTo(x + r * .45, -height * .5, x + r * .2, -height * .2, x + r * .2, 0);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore(); return true;
  }
  const strike = skillStrikeProfile(z.skillId);
  if (strike && z.exploded && !z.seg && !z.edge) {
    drawSkillStrike(ctx, { ...z, life: 1, maxLife: 1 }, .68 + .22 * Math.sin(time * 12), strike); return true;
  }
  const r = z.radius, n = fieldMarkCount(p, r), phase = time * 1.3;
  const inner = Math.min(1, Math.max(0, z.edge ?? 0, z.edgeFrac ?? 0));
  const sector = z.shape === AOE_SHAPE.sector || z.shape === AOE_SHAPE.crescent;
  const activeRim = inner > 0 && !z.seg && (sector || !z.shape);
  const seed = z.layoutSeed ?? 0;
  ctx.save(); clipSkillField(ctx, z); ctx.translate(z.pos.x, z.pos.y); ctx.rotate(z.facing);
  ctx.lineWidth = Math.max(.65, Math.min(2, r * .014)); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const alpha = (z.exploded ? C.fieldAlpha : .26) * (0.85 + .15 * Math.sin(phase * 2));
  ctx.strokeStyle = withAlpha(z.color, alpha * .52); ctx.fillStyle = withAlpha(z.color, alpha * .6);
  if (p.relief && !inner && !z.seg && !z.shape) {
    ctx.save(); ctx.rotate(-z.facing); ctx.globalAlpha *= z.exploded ? .83 : .38;
    drawRelief(ctx, p.relief, Math.min(16,r*.26), z.color, time*.85);
    ctx.restore();
  }
  // Continuous scaffolds give fields a readable structure even at a distance.
  for (let i = 0; i < n; i++) {
    const a = i * TAU / n, wave = (Math.sin(phase + i) + 1) / 2;
    ctx.beginPath();
    if (p.layout === 'roots') {
      ctx.save(); ctx.rotate(a);
      const curl = r * (.06 + .07 * hash01(seed,i));
      ctx.moveTo(0,0);
      ctx.bezierCurveTo(r*.35,-curl*2,r*.42,curl*1.3,r*.63,curl*.4);
      ctx.quadraticCurveTo(r*.78,-curl*.6,r,0);
      ctx.moveTo(r*.63,curl*.4); ctx.quadraticCurveTo(r*.72,curl*1.2,r*.86,curl*1.35);
      ctx.moveTo(r*.63,curl*.4); ctx.lineTo(r*.68,-curl*.45); ctx.lineTo(r*.71,-curl*1.3);
      ctx.restore();
    } else if (p.layout === 'rings') {
      const band = p.rings ? (i % p.rings + 1) / (p.rings + 1) : i / n;
      const rr = r * (.25 + band * .7 + .025 * wave);
      const sweep = p.rings ? Math.min(Math.PI, TAU * p.rings / n * .74) : Math.PI * 1.3;
      const start = a + phase * .2;
      ctx.arc(0, 0, rr, start, start + sweep);
      ctx.save(); ctx.rotate(start); ctx.translate(rr,0);
      const notch = Math.min(4,r*.05);
      ctx.moveTo(-notch,0); ctx.lineTo(0,notch*1.4); ctx.lineTo(notch,0); ctx.lineTo(0,-notch); ctx.closePath();
      ctx.restore();
    } else if (p.layout === 'lattice') {
      const q = -r + (i + .5) * 2 * r / n;
      ctx.moveTo(q, -r); ctx.lineTo(q, r); ctx.moveTo(-r, q); ctx.lineTo(r, q);
    } else if (p.layout === 'spiral') {
      for (let k = 0; k <= 10; k++) {
        const u = k / 10, b = a + u * 2 + phase * (p.motion === 'in' ? -.2 : .2);
        const x = Math.cos(b) * r * u, y = Math.sin(b) * r * u;
        if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
    } else if (p.layout === 'spokes') {
      ctx.save(); ctx.rotate(a);
      ctx.moveTo(r*.22,0); ctx.lineTo(r*.68,0);
      const barb = Math.min(6,r * (.025 + .03 * wave));
      ctx.lineTo(r*.76,-barb); ctx.lineTo(r*.96,0); ctx.lineTo(r*.76,barb);
      ctx.lineTo(r*.68,0); ctx.restore();
    } else {
      const x = (hash01(seed, i * 31) - .5) * r * 1.8, y = (hash01(seed, i * 47 + 9) - .5) * r * 1.8;
      ctx.ellipse(x, y, r * (.09 + wave * .035), r * .06, a, 0, TAU);
    }
    ctx.stroke();
  }
  for (let i = 0; i < n; i++) {
    const u = (time * .23 + i / n) % 1;
    const orbit = p.motion === 'orbit' ? phase * .5 : 0;
    const a = activeRim && sector
      ? ((i + .5) / n - .5) * (z.arcRad ?? CRESCENT_ARC)
      : i * TAU / n + orbit;
    const travel = p.motion === 'out' ? u : p.motion === 'in' ? 1 - u : .7;
    // A field that fills inward can begin with only a thin live strip.
    // Keep its own motifs in that strip as the safe center contracts.
    const travelFraction = .2 + travel * .68;
    const distance = r * (activeRim ? inner + (1 - inner) * travelFraction : travelFraction);
    let x = Math.cos(a) * distance, y = Math.sin(a) * distance;
    if (!activeRim && (p.layout === 'scatter' || p.layout === 'lattice')) {
      x = (hash01(seed, i * 71) - .5) * r * 1.7;
      y = (hash01(seed, i * 97 + 5) - .5) * r * 1.7;
    }
    if (p.motion === 'rise' && !activeRim) y -= (u - .5) * r * .3;
    if (z.seg) {
      const s = z.seg, dx = s.bx - s.ax, dy = s.by - s.ay;
      // Segment coordinates are transformed into the same faced frame.
      const wx = s.ax + dx * (i + .5) / n - z.pos.x, wy = s.ay + dy * (i + .5) / n - z.pos.y;
      x = wx * Math.cos(z.facing) + wy * Math.sin(z.facing);
      y = -wx * Math.sin(z.facing) + wy * Math.cos(z.facing);
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(p.layout === 'lattice' ? 0 : a);
    const travels = p.motion === 'out' || p.motion === 'in' || p.motion === 'rise';
    const fade = travels ? Math.sin(u * Math.PI) : .85;
    ctx.strokeStyle = withAlpha(shade(z.color, .58), alpha * fade);
    ctx.fillStyle = withAlpha(shade(z.color, .2), alpha * fade * .8);
    const size = Math.min(14, r * .1) * (p.motion === 'breathe' ? .85 + .15 * Math.sin(phase + i) : 1);
    const age = travels ? u : .5 - .5 * Math.cos(u * TAU);
    // One pair of fragments carries the casting source's anatomy within the
    // tested surface. Ordinary field particles keep their quieter cadence.
    const imprint = p.imprint && z.exploded && (i === 1 || i === 1 + Math.floor(n / 2));
    if (!imprint || !drawFieldImprint(ctx,z,p.imprint,Math.min(15,r*.22),age))
      drawSkillMark(ctx, i % 3 === 2 && p.echo ? p.echo : p.motif, size, age);
    ctx.restore();
  }
  ctx.restore(); return true;
}

// Some placements last less than one frame. Their damage event carries the same
// authored material through the flash renderer, even after the field has retired.
for (const [id, profile] of Object.entries(SKILL_AREA_PROFILES)) {
  registerEffectVoice(skillFieldImpactVoice(id)!, (ctx, f, life) => {
    const field: SkillFieldVisual = { skillId: id, pos: f.pos, radius: f.radius, color: f.color,
      facing: f.facing ?? 0, shape: f.shape ?? 0, arcRad: f.arcRad, edgeFrac: f.edgeFrac,
      ...f.fieldImpact, delay: 0, exploded: true, linger: 0, tier: 0, telegraph: 0 };
    ctx.save(); ctx.globalAlpha *= Math.min(1, life * 2);
    drawSkillField(ctx, field, (1 - life) * (profile.blizzard ? f.maxLife : 2));
    ctx.restore();
  });
}

export function drawSkillBeam(ctx: CanvasRenderingContext2D, f: EffectVoiceFlash, t: number,
  kind: typeof SKILL_BEAMS[keyof typeof SKILL_BEAMS]): void {
  if (f.radius <= 0 || t <= 0 || !Number.isFinite(f.radius + f.pos.x + f.pos.y + t)) return;
  const len = f.radius, age = 1 - t;
  ctx.save(); ctx.translate(f.pos.x, f.pos.y); ctx.rotate(f.facing ?? 0);
  // Both the tapered cone and the wall-clipped endpoint constrain all ink.
  const half = Math.min(.45, (f.arc?.arcRad ?? .08) / 2);
  ctx.beginPath();
  if (kind === 'thread') ctx.rect(0, -2, len, 4);
  else { ctx.moveTo(0, 0); ctx.arc(0, 0, len, -half, half); ctx.closePath(); }
  ctx.clip();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = withAlpha(f.color, .4 * t); ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
  ctx.strokeStyle = withAlpha(shade(f.color, .7), .9 * t); ctx.fillStyle = withAlpha(f.color, .7 * t); ctx.lineWidth = 1.6;
  const width = (x: number) => Math.min(12, x * Math.sin(half) * .7);
  if (kind === 'thread') {
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * .52, width(len) * Math.sin(age * 5), len, 0);
    ctx.stroke();
  } else if (kind === 'lance') {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * .78, -width(len * .78) * .35);
    ctx.lineTo(len, 0); ctx.lineTo(len * .78, width(len * .78) * .35); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (kind === 'braid') {
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= 32; i++) { const x = len * i / 32, y = Math.sin(i / 32 * TAU * 3 - age * 8) * width(x) * sign;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
    }
  } else if (kind === 'fault') {
    ctx.beginPath(); ctx.moveTo(0, 0);
    for (let i = 1; i <= 16; i++) { const x = len * i / 16;
      ctx.lineTo(x, Math.sin(i * 7.7) * width(x) * .8); } ctx.stroke();
  } else if (kind === 'heliostat') {
    for (const sign of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, sign * 1.4); ctx.lineTo(len, sign * 2.2); ctx.stroke();
    }
    for (let i = 1; i <= 4; i++) {
      const x = len * i / 5, w = Math.max(1.6, width(x));
      ctx.beginPath(); ctx.moveTo(x-w, -w); ctx.lineTo(x+w,0); ctx.lineTo(x-w,w);
      ctx.quadraticCurveTo(x,0,x-w,-w); ctx.fill(); ctx.stroke();
    }
  } else if (kind === 'zenith') {
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const x = len * i / 24, y = Math.cos(i / 24 * TAU * 2 - age * 9) * width(x) * .78 * sign;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 1; i <= 4; i++) {
      const x = len * i / 5, w = Math.max(2, width(x) * .85);
      ctx.beginPath(); ctx.ellipse(x, 0, 3.2, w, 0, 0, TAU); ctx.stroke();
    }
  } else if (kind === 'amber') {
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const x = len * i / 20, y = (i % 2 === 0 ? 1 : -.45) * sign * width(x) * (.74 + .22 * Math.sin(i - age*12));
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 1; i <= 5; i++) {
      const x = len * i / 6, w = Math.max(2.2, width(x) * .75);
      ctx.beginPath();
      ctx.moveTo(x, -w); ctx.lineTo(x + 3.5, 0); ctx.lineTo(x, w); ctx.lineTo(x - 3.5, 0); ctx.closePath();
      ctx.stroke();
    }
  } else if (kind === 'cataclysm') {
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const x = len * i / 24, y = Math.sin(i / 24 * TAU * 4 - age * 11) * width(x) * .85 * sign;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 1; i <= 6; i++) {
      const x = len * i / 7, w = Math.max(2, width(x) * .9);
      ctx.beginPath();
      ctx.moveTo(x, -w); ctx.lineTo(x + 5, 0); ctx.lineTo(x, w); ctx.lineTo(x - 5, 0); ctx.closePath();
      ctx.stroke();
    }
  } else if (kind === 'prominence') {
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(len * .85, -width(len * .85) * .5);
    ctx.lineTo(len, 0);
    ctx.lineTo(len * .85, width(len * .85) * .5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    for (let i = 1; i <= 5; i++) {
      const x = len * i / 6, w = Math.max(2.4, width(x) * .95);
      ctx.beginPath();
      ctx.ellipse(x, 0, 4.5, w, 0, 0, TAU);
      ctx.stroke();
    }
  } else if (kind === 'archimedes') {
    for (const sign of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, sign * 2.1); ctx.lineTo(len, sign * 1.1); ctx.stroke();
    }
    for (let i = 1; i <= 8; i++) {
      const x = len * i / 9, w = Math.max(2.0, width(x) * .88);
      ctx.beginPath();
      ctx.arc(x, 0, w, -0.75, 0.75);
      ctx.stroke();
    }
  } else {
    const count = kind === 'eye' ? 5 : kind === 'prism' ? 7 : 11;
    for (let i = 0; i < count; i++) {
      const q = (i + .5) / count, x = len * q, w = width(x), s = Math.min(len / count * .35, 14);
      ctx.save(); ctx.translate(x, 0);
      if (kind === 'prism') ctx.scale(1, .75 + .25 * Math.sin(age * 10 - i));
      ctx.beginPath();
      if (kind === 'eye') {
        ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -w * 2, s, 0); ctx.quadraticCurveTo(0, w * 2, -s, 0);
        ctx.moveTo(0, -w * .55); ctx.lineTo(0, w * .55);
      } else if (kind === 'prism') {
        ctx.moveTo(-s, 0); ctx.lineTo(0, -w); ctx.lineTo(s, 0); ctx.lineTo(0, w); ctx.closePath();
      } else {
        ctx.moveTo(-s, -w); ctx.lineTo(s, -w * .5); ctx.lineTo(s, w * .5); ctx.lineTo(-s, w);
      }
      ctx.stroke(); ctx.restore();
    }
  }
  // Moving focus has a distinct cadence but never extends the reach.
  const x = len * Math.min(.97, age * 1.5);
  const extent = kind === 'thread' ? 2 : Math.max(.1, width(x));
  ctx.translate(x, 0);
  ctx.fillStyle = withAlpha(shade(f.color,-.55), .84*t);
  ctx.strokeStyle = withAlpha(shade(f.color,.84), t); ctx.lineWidth = 1.2;
  const size = Math.max(2.3, extent*1.25);
  if (kind === 'thread') ctx.scale(1.9,.85);
  drawSkillMark(ctx, BEAM_FOCUS[kind], size, age);
  ctx.restore();
}
for (const [id, kind] of Object.entries(SKILL_BEAMS))
  registerEffectVoice(skillBeamVoice(id)!, (ctx, f, t) => drawSkillBeam(ctx, f, t, kind));
