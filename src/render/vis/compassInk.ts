import { fieldFootprint, fieldStretch, ribbonInkScale, type Meridian } from '../../engine/meridian';
import type { MagneticMark } from '../../engine/magneticField';
import type { Vec2 } from '../../core/math';
function fieldPath(points: Vec2[], center: Vec2, radius: number): Path2D {
  const path = new Path2D();
  path.moveTo(center.x + radius * points[0].x, center.y + radius * points[0].y);
  for (let i = 1; i < points.length; i++) path.lineTo(center.x + radius * points[i].x, center.y + radius * points[i].y);
  return path;
}

export function meridianOutline(m: Meridian, now: number, center: Vec2, radius: number): Path2D {
  const path = fieldPath(fieldFootprint(m, now).outline, center, radius);
  path.closePath();
  return path;
}

/** Clip in world space before applying the same deformation to the Art's native ink. */
export function shapeMeridian(ctx: CanvasRenderingContext2D, center: Vec2, radius: number, m: Meridian, now: number, color: string, opacity = 1): void {
  if (radius <= 0) return;
  if (m.turns || m.shape) {
    const { lip } = fieldFootprint(m, now);
    const mask = meridianOutline(m, now, center, radius);
    ctx.clip(mask, 'evenodd');
    if (lip.length) {
      ctx.save();
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.globalAlpha *= .42 * opacity;
      ctx.fill(mask, 'evenodd');
      ctx.globalAlpha *= 2;
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1, Math.min(2.5, radius * .035));
      ctx.stroke(fieldPath(lip, center, radius));
      ctx.restore();
    }
  }
  const { xx, xy, yy } = fieldStretch(m, now);
  ctx.translate(center.x, center.y);
  ctx.transform(xx, xy, xy, yy, 0, 0);
  if (m.turns) {
    const ink = ribbonInkScale(m, now);
    ctx.rotate(m.bearing);
    ctx.scale(ink.along, ink.across);
    ctx.rotate(-m.bearing);
  }
  ctx.translate(-center.x, -center.y);
}

export function drawCompassMark(ctx: CanvasRenderingContext2D, mark: MagneticMark, now: number): boolean {
  const [p, q] = mark.points;
  switch (mark.kind) {
    case 'solarBody':
    case 'lunarBody': {
      const signed = mark.size ?? 6, r = Math.abs(signed);
      ctx.lineWidth = 1.2;
      if (mark.kind === 'lunarBody') {
        ctx.arc(p.x,p.y,r,.62,Math.PI*1.8);
        ctx.quadraticCurveTo(p.x-r*.72,p.y-r*.12,p.x+r*Math.cos(.62),p.y+r*Math.sin(.62));
        ctx.closePath(); ctx.fill();
      } else {
        ctx.arc(p.x,p.y,r*.72,0,Math.PI*2); ctx.fill();
        for (let k=0;k<8;k++) {
          const a=k*Math.PI/4+now*.65;
          ctx.beginPath(); ctx.moveTo(p.x+r*Math.cos(a),p.y+r*Math.sin(a));
          ctx.lineTo(p.x+(r+2.4)*Math.cos(a),p.y+(r+2.4)*Math.sin(a)); ctx.stroke();
        }
        if (signed < 0) {
          ctx.fillStyle = '#2b1e36';
          ctx.beginPath(); ctx.arc(p.x,p.y,r*.7,0,Math.PI*2); ctx.fill();
          ctx.strokeStyle = '#ffebbd'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(p.x,p.y,r*1.35,-.85,1.7); ctx.stroke();
          ctx.beginPath(); ctx.arc(p.x,p.y,r*1.35,2.35,4.75); ctx.stroke();
        }
      }
      return true;
    }
    case 'duskRim':
    case 'orreryWell': {
      const r=Math.abs(mark.size??40), well=mark.kind==='orreryWell';
      ctx.globalAlpha=well?.40:.68; ctx.lineWidth=well?1:1.6;
      ctx.arc(p.x,p.y,r,0,2*Math.PI); ctx.stroke();
      for(let i=0;i<4;i++) {
        const a=i*Math.PI/2+(well?Math.sign(mark.size!)*now*1.6:Math.sin(now)*.12);
        ctx.beginPath(); ctx.arc(p.x,p.y,well?r*.8:r-3,a,a+.31); ctx.stroke();
        if(well){ctx.beginPath();ctx.arc(p.x+r*.8*Math.cos(a),p.y+r*.8*Math.sin(a),2,0,2*Math.PI);ctx.fill();}
      }
      return true;
    }
    case 'vergeHold': {
      const r = mark.size ?? 7;
      const arc = Math.PI * Math.max(.06, mark.remaining ?? 1);
      ctx.lineWidth = 1.2;
      for (const angle of [0,Math.PI]) {
        ctx.beginPath();
        ctx.arc(p.x,p.y,r,angle-arc/2,angle+arc/2);
        ctx.stroke();
      }
      return true;
    }
    case 'coronaBead': {
      const r = mark.size ?? 2.6;
      ctx.moveTo(p.x,p.y-r*1.8); ctx.quadraticCurveTo(p.x+.6,p.y-.6,p.x+r*1.5,p.y);
      ctx.quadraticCurveTo(p.x+.6,p.y+.6,p.x,p.y+r*1.8); ctx.quadraticCurveTo(p.x-.6,p.y+.6,p.x-r*1.5,p.y);
      ctx.quadraticCurveTo(p.x-.6,p.y-.6,p.x,p.y-r*1.8); ctx.fill(); return true;
    }
    case 'eclipticCut':
      ctx.lineWidth=mark.size??3; ctx.lineCap='round'; ctx.globalAlpha=.76;
      ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y); ctx.stroke(); return true;
    case 'windingRelease':
    case 'windingFade': {
      const life = mark.size ?? 0, released = mark.kind === 'windingRelease';
      ctx.globalAlpha = life;
      const r = released ? 4 + (1-life)*12 : life*9;
      ctx.lineWidth = released ? 1.7 : 1;
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + (released ? 0 : 1-life);
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a)*r,p.y + Math.sin(a)*r);
        ctx.lineTo(p.x + Math.cos(a)*(r+4*life),p.y + Math.sin(a)*(r+4*life));
        ctx.stroke();
      }
      return true;
    }
    case 'maulAura': {
      const r = mark.size ?? 48;
      ctx.globalAlpha = .44;
      ctx.lineWidth = 1.3;
      for (let i=0; i<8; i++) {
        const a = i*Math.PI/4 + .09*Math.sin(now*2);
        ctx.beginPath();
        ctx.arc(p.x,p.y,r,a,a+.18);
        ctx.lineTo(p.x+(r-3)*Math.cos(a+.18),p.y+(r-3)*Math.sin(a+.18));
        ctx.stroke();
      }
      return true;
    }
    case 'rail':
      ctx.globalAlpha = .85;
      ctx.lineWidth = 2;
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
      return true;
    case 'gate': {
      const a = Math.atan2(q.y - p.y, q.x - p.x), nx = -Math.sin(a) * 6, ny = Math.cos(a) * 6;
      ctx.lineWidth = 1.5;
      for (const side of [-1, 1]) {
        ctx.moveTo(p.x + nx * side, p.y + ny * side);
        ctx.lineTo(q.x + nx * side, q.y + ny * side);
      }
      ctx.stroke();
      for (const pole of [p, q]) {
        ctx.beginPath();
        ctx.arc(pole.x, pole.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'winding':
    case 'gimbal': {
      const r = mark.size ?? 6, phase = now * (mark.size === 8 ? -3 : 1.8);
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r + i * 2, r * .55, phase + i * Math.PI / 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (mark.size === 8) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }
    case 'imprint':
      for (let i = 0; i < (mark.size ?? 1); i++) {
        ctx.beginPath();
        ctx.arc(p.x,p.y,3 + i * 3,Math.PI * 1.05,Math.PI * 1.95);
        ctx.stroke();
      }
      return true;
    case 'spark': {
      const size = 5 + Math.sin(now * 14) * 1.1;
      ctx.moveTo(p.x, p.y - size);
      ctx.lineTo(p.x + 3, p.y);
      ctx.lineTo(p.x, p.y + size);
      ctx.lineTo(p.x - 3, p.y);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p.x - 5, p.y + 2);
      ctx.lineTo(p.x, p.y - 1);
      ctx.lineTo(p.x + 5, p.y - 2);
      ctx.stroke();
      return true;
    }
    case 'coil':
      for (let i = 0; i < 3; i++) {
        const a = now * 5 + i * Math.PI * 2 / 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, mark.size!, a, a + .85);
        ctx.stroke();
      }
      return true;
    default: return false;
  }
}
