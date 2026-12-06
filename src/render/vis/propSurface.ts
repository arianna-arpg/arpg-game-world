import { hash01, mix, withAlpha } from './color';
import { materialOf, rampOf } from './materials';
import { baked } from './sprites';
import { VIS_CFG } from './visConfig';

const tilePatternCache = new WeakMap<HTMLCanvasElement, Map<number, CanvasPattern>>();

/** A material swatch in the prop's local coordinates. The outline, cavities
 * and working parts belong to its painter. Only the surface is shared. */
export function propSurface(ctx: CanvasRenderingContext2D, color: string,
  material: string, radius: number): CanvasPattern | string {
  const size = 96;
  const angle = VIS_CFG.lightAngle;
  const tile = baked(`prop-surface:${color}:${material}:${angle}`, size, size, c => {
    const mat = materialOf(material);
    const ramp = rampOf(color, mat);
    const half = size / 2;
    const dx = Math.cos(angle) * half, dy = Math.sin(angle) * half;
    const wash = c.createLinearGradient(dx, dy, -dx, -dy);
    wash.addColorStop(0, ramp.light);
    if (mat.glossAlpha) {
      wash.addColorStop(0.24, ramp.base);
      wash.addColorStop(0.32, mix(ramp.base, ramp.highlight, mat.glossAlpha));
    }
    wash.addColorStop(.52, ramp.base);
    wash.addColorStop(.94, ramp.shadow);
    c.fillStyle = wash;
    c.fillRect(-half, -half, size, size);
    const grain = mat.textureAlpha ?? .10;
    for (let i = 0; i < 160; i++) {
      const x = hash01(i, 2) * size - half, y = hash01(i, 5) * size - half;
      const length = 1 + hash01(i, 9) * (material === 'wood' ? 24 : 4);
      c.fillStyle = withAlpha(i % 3 ? ramp.shadow : ramp.highlight, grain);
      c.fillRect(x, y, length, .6 + hash01(i, 13) * 1.3);
    }
    if (mat.texture === 'weave') {
      c.fillStyle = withAlpha(ramp.shadow, grain);
      for (let x = -half; x < half; x += 4) c.fillRect(x, -half, 1, size);
    }
  });
  if (tile.width === 0 || tile.height === 0) return color;
  const qExtent = Math.max(4, Math.round(Math.max(radius, 1) * 4));
  let byExtent = tilePatternCache.get(tile);
  if (byExtent) {
    const hit = byExtent.get(qExtent);
    if (hit) return hit;
  }
  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return color;
  // Capture bakes can have a higher device resolution than their logical size.
  const resolution = (tile as HTMLCanvasElement & { __bake?: number }).__bake ?? 1;
  const extent = qExtent * 0.25, scale = extent * 2 / (size * resolution);
  pattern.setTransform(new DOMMatrix([scale, 0, 0, scale, -extent, -extent]));
  if (!byExtent) {
    byExtent = new Map();
    tilePatternCache.set(tile, byExtent);
  } else if (byExtent.size >= 64) {
    byExtent.delete(byExtent.keys().next().value!);
  }
  byExtent.set(qExtent, pattern);
  return pattern;
}

/** A chipped octagonal course. Visible vertical faces connect the upper
 * surface to the ground. The same stone can carry a bowl, shaft or socket. */
export function drawCutStone(ctx: CanvasRenderingContext2D, r: number, squash: number,
  depth: number, color: string): void {
  const ramp = rampOf(color, materialOf('stone'));
  const sideTones = [ramp.outline, ramp.outline, ramp.shadow, ramp.base, ramp.light];
  const corner = (i: number) => {
    const a = Math.PI / 8 + i * Math.PI / 4;
    return { x: r * Math.cos(a), y: r * squash * Math.sin(a) };
  };
  ctx.fillStyle = propSurface(ctx, color, 'stone', r);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const p = corner(i);
    if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
  }
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < sideTones.length; i++) {
    const a = corner(i - 1), b = corner(i);
    ctx.fillStyle = sideTones[i];
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.lineTo(b.x, b.y + depth); ctx.lineTo(a.x, a.y + depth); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = withAlpha(ramp.light, .48); ctx.lineWidth = Math.max(.6, r * .035);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
}

/** Cut prism, from the point to the foot. Each plane has its own value
 * so its silhouette survives both the dormant and luminous palettes. */
export function drawCrystalFace(ctx: CanvasRenderingContext2D, x: number, y: number,
  width: number, height: number, color: string, material = 'crystal'): void {
  const ramp = rampOf(color, materialOf(material));
  const ridgeX = x - width * .19, shoulder = y + height * .14;
  const points = [
    [x, y - height], [x + width, shoulder], [x + width * 0.48, y + height * 0.76],
    [x - width * 0.42, y + height * 0.82], [x - width, y - height * 0.08],
  ];
  const faces = [ramp.base, ramp.shadow, ramp.outline, ramp.base, ramp.light];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    ctx.fillStyle = faces[i];
    ctx.beginPath(); ctx.moveTo(ridgeX, shoulder);
    ctx.lineTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = withAlpha(ramp.highlight, 0.8); ctx.lineWidth = Math.max(0.5, width * 0.1);
  ctx.beginPath(); ctx.moveTo(x, y - height); ctx.lineTo(ridgeX, shoulder); ctx.stroke();
}

/** A rectangular course with a raised top. Its full painted footprint fits
 * the caller's bounds, including the bevel and the front face. */
export function drawSlabCourse(ctx: CanvasRenderingContext2D, x: number, y: number,
  w: number, h: number, depth: number, color: string, material = 'stone'): void {
  const ramp = rampOf(color, materialOf(material));
  const bevel = Math.min(w, h) * 0.13;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.fillStyle = ramp.shadow;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2 + depth, w, h - depth, bevel); ctx.fill();
  ctx.fillStyle = propSurface(ctx, color, material, Math.max(w, h) / 2);
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h - depth, bevel); ctx.fill();
  ctx.strokeStyle = withAlpha(ramp.light, 0.8);
  ctx.lineWidth = Math.max(0.65, bevel * 0.45);
  ctx.beginPath(); ctx.moveTo(-w / 2 + bevel, h / 2 - depth);
  ctx.lineTo(w / 2 - bevel, h / 2 - depth); ctx.stroke();
  ctx.restore();
}

/** Two broken banks with unequal walls, branching cracks and mineral deposits. */
export function drawFaultSeam(ctx: CanvasRenderingContext2D, x: number, y: number,
  length: number, width: number, bearing: number, color: string, seed = 0): void {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(bearing);
  const key = seed || Math.round(x * 7 + y * 13 + length * 3);
  const top: number[] = [], bottom: number[] = [];
  const steps = 12;
  for (let i=0;i<=steps;i++) {
    const u=i/steps, envelope=Math.sin(u*Math.PI);
    const drift=(Math.sin(u*10+.8)*.38+Math.sin(u*22)*.18)*envelope;
    top.push(width*(drift-envelope*(.38+.68*hash01(key,i))));
    bottom.push(width*(drift+envelope*(.42+.72*hash01(key+3,i))));
  }
  const along=(i:number)=>length*(2*i/steps-1);
  ctx.beginPath();ctx.moveTo(-length,0);
  for(let i=1;i<=steps;i++)ctx.lineTo(along(i),top[i]);
  for(let i=steps;i>=0;i--)ctx.lineTo(along(i),bottom[i]);
  ctx.closePath();
  const deep=ctx.createLinearGradient(0,-width,0,width);
  deep.addColorStop(0,mix(color,'#211d20',.73));deep.addColorStop(.40,'#171318');
  deep.addColorStop(.70,'#201a20');deep.addColorStop(1,mix(color,'#292229',.72));
  ctx.fillStyle=deep;ctx.fill();
  for(let i=1;i<steps;i++){
    const xx=along(i),next=along(i+1),height=bottom[i]-top[i];
    ctx.fillStyle=mix(color,'#332e2d',.39+hash01(key,i)*.34);
    ctx.beginPath();ctx.moveTo(xx,top[i]);ctx.lineTo(next,top[i+1]);
    ctx.lineTo(xx+length*.052,top[i]+height*(.14+.21*hash01(i,key+10)));ctx.closePath();ctx.fill();
    if(i%3===1){
      ctx.beginPath();ctx.moveTo(xx,bottom[i]);ctx.lineTo(xx-length*.03,bottom[i]+width*.43);
      ctx.lineTo(xx-length*.15,bottom[i]+width*.97);ctx.strokeStyle=withAlpha('#292426',.84);
      ctx.lineWidth=Math.max(.64,width*.08);ctx.stroke();
    }
  }
  for(const i of [2,5,9]){
    ctx.beginPath();ctx.moveTo(along(i),top[i]);ctx.lineTo(along(i+1),top[i+1]);
    ctx.strokeStyle=withAlpha(color,.73);ctx.lineWidth=Math.max(.52,width*.065);ctx.stroke();
  }
  ctx.restore();
}
