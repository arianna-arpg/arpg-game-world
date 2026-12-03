import { hash01, withAlpha } from './color';

/** Seconds between opportunities and seconds of visible motion. Each object
 * has its own phase; each opportunity can land on a different attachment. */
export const SURFACE_RHYTHMS = {
  treasure: { period: 3.15, duration: .43 },
  water: { period: 2.65, duration: .61 },
  mineral: { period: 3.8, duration: .82 },
  ember: { period: 2.0, duration: .95 },
  static: { period: 1.45, duration: .31 },
  stir: { period: 3.15, duration: .85 },
  settling: {period:4.3, duration:1.15},
  shearing: {period:1.65, duration:1.15},
};
export type SurfaceRhythm = keyof typeof SURFACE_RHYTHMS;
export interface SurfaceMotion {
  kind: 'glint' | 'wick' | 'spores' | 'dust' | 'scree' | 'wisp' | 'twitch' | 'trace';
  /** Attachment points in local radii, in the same orientation as the body. */
  anchors: ReadonlyArray<readonly [number, number]>;
  size: number;
  color: string;
  rhythm?: SurfaceRhythm;
}

/** A negative result means completely quiet. No emitter, RNG or object state. */
export function surfaceBeat(time: number, seed: number, rhythm: SurfaceRhythm): number {
  const { period, duration } = SURFACE_RHYTHMS[rhythm];
  const clock = time + period * hash01(seed, 17);
  const cycle = Math.floor(clock / period);
  const onset = (period - duration) * (.15 + .70 * hash01(seed, cycle, 29));
  const age = (clock - cycle * period - onset) / duration;
  return age > 0 && age < 1 ? age : -1;
}

/** Select one real surface per beat. Uses the same cycle across quiet frames. */
export function surfaceSeat(time: number, seed: number, rhythm: SurfaceRhythm, count: number): number {
  const cycle = Math.floor(time / SURFACE_RHYTHMS[rhythm].period + hash01(seed, 17));
  return Math.floor(hash01(seed, cycle, 73) * count);
}

/** A tapered reflection opens from a pinprick, peaks, then contracts to zero. */
export function surfaceGlint(ctx: CanvasRenderingContext2D, x: number, y: number,
  size: number, color: string, age: number, angle = -.25): void {
  if (age < 0) return;
  const peak = Math.sin(Math.PI * age);
  const h = size * peak, w = h * .70, neck = h * .19;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle + age * .27);
  ctx.globalAlpha *= peak;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, -h);
  ctx.quadraticCurveTo(neck, -neck, w, 0); ctx.quadraticCurveTo(neck, neck, 0, h);
  ctx.quadraticCurveTo(-neck, neck, -w, 0); ctx.quadraticCurveTo(-neck, -neck, 0, -h);
  ctx.fill();
  ctx.fillStyle = '#fff9eb';
  ctx.beginPath(); ctx.ellipse(0, 0, neck * .72, neck * 1.35, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function paintSurfaceMotion(ctx: CanvasRenderingContext2D, time: number,
  prop: { pos: { x: number; y: number }; radius: number; rot?: number }, spec: SurfaceMotion): void {
  if (!spec.anchors.length) return;
  const {x, y} = prop.pos, r = prop.radius;
  const seed = Math.floor(hash01(x, y, 131) * 0x7fffffff);
  const rhythm = spec.rhythm ?? 'treasure';
  const beat = spec.kind === 'wick' ? 0 : surfaceBeat(time, seed, rhythm);
  if (beat < 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(prop.rot ?? 0);
  if (spec.kind === 'glint') {
    const [ax, ay] = spec.anchors[surfaceSeat(time, seed, rhythm, spec.anchors.length)];
    surfaceGlint(ctx, ax*r, ay*r, r*spec.size, spec.color, beat);
  } else if (spec.kind === 'wisp' || spec.kind === 'twitch' || spec.kind === 'trace') {
    const [ax,ay] = spec.anchors[surfaceSeat(time,seed,rhythm,spec.anchors.length)];
    ctx.translate(ax*r,ay*r);
    const span = r*spec.size, pulse = Math.sin(Math.PI*beat);
    if(spec.kind === 'trace'){
      mineralTrace(ctx,-span*.18,span*.30,span*.31,-span,Math.max(1.2,r*.095),spec.color,beat);
    }else if(spec.kind === 'wisp'){
      // Two soft-edged curls stretch and dissipate at different heights.
      for(let i=0;i<2;i++){
        const rise = (beat-i*.16)/(1-i*.16);
        if(rise<=0)continue;
        const top = -span*(.18+rise);
        ctx.strokeStyle=withAlpha(spec.color,.51*Math.sin(Math.PI*rise));
        ctx.lineWidth=Math.max(.8,span*(.22-.12*rise));
        ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(0,top+span*.44);
        ctx.bezierCurveTo(span*(.28+rise*.16),top+span*.30,-span*.23,top+span*.12,span*(rise-.50)*.48,top);ctx.stroke();
      }
    }else{
      // A short fibre flexes at its free end, then settles against the surface.
      ctx.strokeStyle=withAlpha(spec.color,.84*pulse); ctx.lineWidth=Math.max(1,r*.069);
      ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(0,0);
      ctx.bezierCurveTo(span*.32,-span*.18,span*.63,-span*(.12+pulse*.68),span,-span*.31*pulse);ctx.stroke();
    }
  } else if (spec.kind === 'dust' || spec.kind === 'scree') {
    const [ax,ay] = spec.anchors[surfaceSeat(time,seed,rhythm,spec.anchors.length)];
    const falling = spec.kind === 'scree';
    const grain = Math.max(.8, Math.min(3.2,r*spec.size));
    for (let i=0;i<4;i++) {
      const u = Math.max(0,(beat-i*.07)/(1-i*.07));
      const drift = (hash01(seed,i,11)-.5)*.7;
      const x = falling ? ax*(1-.44*u)+drift*.12*u : ax+drift*u;
      const y = falling ? ay*(1-.44*u)+.10*u*u : ay-.55*u;
      const extent = grain*(falling ? 1-.61*u : .45+1.65*u);
      ctx.fillStyle = withAlpha(spec.color,(falling ? .83 : .39)*Math.sin(Math.PI*u));
      ctx.beginPath(); ctx.ellipse(r*x,r*y,extent*1.4,extent*.66,drift+u,0,Math.PI*2); ctx.fill();
    }
  } else if (spec.kind === 'spores') {
    const [ax, ay] = spec.anchors[surfaceSeat(time, seed, rhythm, spec.anchors.length)];
    for (let i = 0; i < 3; i++) {
      const u = (beat - i*.10) / .8;
      if (u <= 0 || u >= 1) continue;
      ctx.fillStyle = withAlpha(spec.color,.74*Math.sin(Math.PI*u));
      ctx.beginPath();
      ctx.arc(r*(ax+u*(i-1)*.32+Math.sin(u*4+i)*.055), r*(ay-u*.67),
        Math.max(.65,r*spec.size)*(1-.30*u),0,Math.PI*2);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < spec.anchors.length; i++) {
      const [ax, ay] = spec.anchors[i];
      const phase = hash01(seed, i) * Math.PI * 2;
      const lean = Math.sin(time * 5.4 + phase) * .18 + Math.sin(time * 8.7 + phase) * .09;
      const h = r * spec.size * (.88 + .12 * Math.sin(time * 6.8 + phase));
      ctx.save(); ctx.translate(ax*r, ay*r);
      ctx.fillStyle = spec.color;
      ctx.beginPath(); ctx.moveTo(h * lean, -h);
      ctx.bezierCurveTo(h * .22, -h * .54, h * .39, h * .08, 0, 0);
      ctx.bezierCurveTo(-h * .31, 0, -h * .15, -h * .45, h * lean, -h); ctx.fill();
      ctx.fillStyle = '#fff0c6'; ctx.beginPath();
      ctx.ellipse(0, -h * .20, h * .10, h * .19, lean, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

/** A thin illuminated band travels along a mineral spine or a hot seam. */
export function mineralTrace(ctx: CanvasRenderingContext2D, x: number, y: number,
  dx: number, dy: number, width: number, color: string, age: number): void {
  if (age < 0) return;
  const a = Math.max(0, age * 1.35 - .35), b = Math.min(1, age * 1.35);
  ctx.strokeStyle = withAlpha(color, Math.sin(Math.PI * age) * .95);
  ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x + dx*a, y + dy*a);
  ctx.lineTo(x + dx*b, y + dy*b); ctx.stroke();
}
