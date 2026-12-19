import { drawIron } from './fieldMarks';
import { drawSkillMark } from './skillBurstVoice';
import { shade } from './color';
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
  const tau = 2*Math.PI, color=mark.color;
  const light=shade(color,.7), dark=shade(color,-.68);
  const cut=(a:number,r:number,size:number,kind:'facets'|'sparks'|'rays'|'filings'|'teeth',turn=0)=>{
    ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(a); ctx.translate(r,0); ctx.rotate(turn);
    ctx.strokeStyle=light; ctx.fillStyle=color; ctx.lineWidth=1.25;
    drawSkillMark(ctx,kind,size,now*.8);
    ctx.restore();
  };
  switch (mark.kind) {
    case 'field': case 'current': case 'shard': case 'filing':
    case 'rim': case 'cut': case 'material':
      drawIron(ctx,mark,now); return true;
    case 'solarBody':
    case 'lunarBody': {
      const signed=mark.size??6,r=Math.abs(signed);
      ctx.translate(p.x,p.y); ctx.lineWidth=1.15; ctx.strokeStyle=light;
      if (mark.kind==='lunarBody') {
        ctx.rotate(-.48);
        ctx.fillStyle=dark; ctx.beginPath(); ctx.arc(0,0,r*.86,0,tau); ctx.fill();
        ctx.fillStyle=color; drawSkillMark(ctx,'crescent',r,now);
        // Keep the crescent fixed while the star inside it turns.
        ctx.translate(r*.34,0); ctx.rotate(now*1.5);
        drawSkillMark(ctx,'rays',r*(.32+.06*Math.sin(now*4)),now);
      } else {
        const eclipsed=signed<0;
        ctx.save(); ctx.rotate(now*.55); ctx.fillStyle=color;
        ctx.beginPath();
        for (let i=0;i<12;i++) {
          ctx.rotate(tau/12); const tip=r*(i%2?1:1.39);
          ctx.moveTo(r*.57,-r*.2); ctx.lineTo(tip,0); ctx.lineTo(r*.57,r*.2);
        }
        ctx.fill(); ctx.restore();
        ctx.beginPath(); ctx.arc(0,0,r*.72,0,tau);
        ctx.fillStyle=eclipsed?'#211c33':color; ctx.fill(); ctx.stroke();
        if (eclipsed) {
          ctx.rotate(now*.65);
          for (let i=0;i<2;i++) {
            ctx.rotate(Math.PI); ctx.beginPath(); ctx.arc(0,0,r*1.4,-.85,1.7); ctx.stroke();
          }
          ctx.translate(0,r*1.4); ctx.fillStyle=color; drawSkillMark(ctx,'rays',r*.64,now);
        } else {
          ctx.fillStyle=light; ctx.rotate(-now*.48); drawSkillMark(ctx,'rays',r*.6,now);
        }
      }
      return true;
    }
    case 'duskRim':
    case 'orreryWell': {
      const r=Math.abs(mark.size??40), well=mark.kind==='orreryWell';
      const spin=Math.sign(mark.size??1);
      ctx.globalAlpha*=well?.5:.72; ctx.lineWidth=well?1:1.6;
      ctx.beginPath(); ctx.arc(p.x,p.y,r,0,tau); ctx.stroke();
      for(let i=0;i<4;i++) {
        const a=i*Math.PI/2+(well?spin*now*1.6:Math.sin(now)*.12);
        const track=well?r*.8:Math.max(0,r-3);
        ctx.beginPath(); ctx.arc(p.x,p.y,track,a,a+.68); ctx.stroke();
        cut(a+(well&&spin>0?.68:0),track,Math.min(5,r*.16),well?'teeth':'facets',well?spin*Math.PI/2:0);
      }
      return true;
    }
    case 'vergeHold': {
      const r=mark.size??7, arc=Math.PI*Math.max(.06,mark.remaining??1);
      ctx.lineWidth=1.25;
      for (const angle of [0,Math.PI]) {
        ctx.beginPath(); ctx.arc(p.x,p.y,r,angle-arc/2,angle+arc/2); ctx.stroke();
        cut(angle+arc/2,r,2.6,'facets',Math.PI/2);
      }
      return true;
    }
    case 'coronaBead':
      cut(0,0,(mark.size??2.6)*(1.85+.19*Math.sin(now*6)),'rays',Math.PI/2); return true;
    case 'eclipticCut':
    case 'rail': {
      const rail=mark.kind==='rail', d=Math.hypot(q.x-p.x,q.y-p.y);
      ctx.translate(p.x,p.y); ctx.rotate(Math.atan2(q.y-p.y,q.x-p.x));
      const w=rail?1.65:(mark.size??3)*.58;
      ctx.globalAlpha*=rail?.85:.76;
      ctx.beginPath(); ctx.moveTo(0,-w); ctx.lineTo(d,0); ctx.lineTo(0,w);
      ctx.fillStyle=color; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(d,0); ctx.strokeStyle=light; ctx.lineWidth=.85; ctx.stroke();
      if (rail && d>4) {
        // The first point is the projectile head. Lead the wake back to it.
        const u=now*4%1;
        ctx.translate(d*(1-u),0); ctx.globalAlpha*=Math.sin(Math.PI*u);
        ctx.beginPath(); ctx.moveTo(1.8,0); ctx.lineTo(-2,-2.6);
        ctx.lineTo(-1,0); ctx.lineTo(-2,2.6); ctx.closePath();
        ctx.fillStyle=light; ctx.fill();
      } else if (!rail) {
        ctx.translate(d*.5,0); ctx.rotate(-.55); drawSkillMark(ctx,'rays',w*2.2,now);
      }
      return true;
    }
    case 'gate': {
      const a=Math.atan2(q.y-p.y,q.x-p.x), nx=-Math.sin(a)*6,ny=Math.cos(a)*6;
      ctx.lineWidth=1.5; ctx.beginPath();
      for (const side of [-1,1]) {
        ctx.moveTo(p.x+nx*side,p.y+ny*side); ctx.lineTo(q.x+nx*side,q.y+ny*side);
      }
      ctx.stroke();
      // Both lips compress toward the lane. Either side can accept a shot.
      const d=Math.hypot(q.x-p.x,q.y-p.y);
      if (d>18) {
        ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(a);
        const n=Math.max(1,Math.min(8,Math.floor(d/19))), u=now*1.65%1;
        ctx.strokeStyle=light; ctx.lineWidth=1.2; ctx.globalAlpha*=Math.sin(Math.PI*u);
        ctx.beginPath();
        for (let i=0;i<n;i++) for (const side of [-1,1]) {
          const x=6+(d-12)*(i+.5)/n, y=side*(6-3.7*u);
          ctx.moveTo(x-2.2,y); ctx.lineTo(x,y-side*1.55); ctx.lineTo(x+2.2,y);
        }
        ctx.stroke(); ctx.restore();
      }
      for (const pole of [p,q]) {
        ctx.save(); ctx.translate(pole.x,pole.y); ctx.rotate(a+Math.PI/2);
        ctx.fillStyle=dark; ctx.strokeStyle=color; drawSkillMark(ctx,'facets',8,now);
        ctx.fillStyle=color; ctx.strokeStyle=light; drawSkillMark(ctx,'runes',4.5,now); ctx.restore();
      }
      return true;
    }
    case 'winding':
    case 'gimbal': {
      const ready=mark.kind==='winding' && mark.size===8;
      const r=mark.size??6, phase=now*(ready?-3:1.8);
      for (let i=0;i<2;i++) {
        const a=phase+i*Math.PI/2;
        ctx.beginPath(); ctx.ellipse(p.x,p.y,r+i*2,r*.55,a,0,tau);
        ctx.strokeStyle=i?light:color; ctx.lineWidth=1.2; ctx.stroke();
        cut(a,r+i*2,2.25,'facets');
      }
      if (ready) cut(phase,0,4.8,'sparks');
      return true;
    }
    case 'windingRelease':
    case 'windingFade': {
      const life=mark.size??0, released=mark.kind==='windingRelease';
      ctx.globalAlpha*=life;
      const r=released?4+(1-life)*12:life*9;
      for (let i=0;i<6;i++) cut(i*tau/6+(released?0:1-life),r,4.3*life,released?'sparks':'filings',released?0:Math.PI);
      return true;
    }
    case 'imprint':
      for (let i=0;i<(mark.size??1);i++) {
        const r=3+i*3;
        ctx.beginPath(); ctx.arc(p.x,p.y,r,Math.PI*1.05,Math.PI*1.95); ctx.stroke();
        cut(-Math.PI/2,r,1.85+.46*Math.sin(now*5-i*1.9),'facets');
      }
      return true;
    case 'spark':
      cut(-.86,0,5.5+Math.sin(now*12)*.95,'sparks'); return true;
    case 'coil':
    case 'maulAura': {
      const coil=mark.kind==='coil', n=coil?3:8, r=mark.size??(coil?12:48);
      if (!coil) ctx.globalAlpha*=.5;
      ctx.lineWidth=1.35;
      for (let i=0;i<n;i++) {
        const a=i*tau/n+(coil?now*5:.09*Math.sin(now*2));
        ctx.beginPath(); ctx.arc(p.x,p.y,r,a,a+(coil?.85:.23)); ctx.stroke();
        cut(a,r,coil?3.6:3,coil?'filings':'teeth',coil?Math.PI/2:Math.PI);
      }
      return true;
    }
    case 'writSeal': case 'writTally': case 'writInk': case 'meridian':
      return false; // These use the dedicated seal and area painters.
    default: {
      mark.kind satisfies never;
      return false;
    }
  }
}
