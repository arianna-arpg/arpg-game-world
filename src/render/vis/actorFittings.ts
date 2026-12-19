import type { Vec2 } from '../../core/math';
import { drawSkillMark } from './skillBurstVoice';
import { shade, withAlpha } from './color';

type Brush=CanvasRenderingContext2D;
const TAU=Math.PI*2;

/** Fixed collector prongs turn against the charge orbit. Only stored
 * charges have a luminous core. Each visible core costs one real charge. */
export function drawLeydenOrbit(ctx: Brush, pos: Vec2, radius: number, color: string, time: number,
  orbit: { collector: true } | { charges: number }): void {
  const collector='collector' in orbit;
  const n=collector?4:Math.min(10,orbit.charges);
  if (!n) return;
  ctx.save(); ctx.translate(pos.x,pos.y);
  const light=shade(color,.79), dark=shade(color,-.72);
  if (!collector) {
    ctx.strokeStyle=withAlpha(color,.24); ctx.lineWidth=1.1;
    ctx.beginPath(); ctx.arc(0,0,radius,0,TAU); ctx.stroke();
  }
  ctx.rotate(time*(collector?-1.4:2.1));
  for (let i=0;i<n;i++) {
    ctx.rotate(TAU/n); ctx.save(); ctx.translate(radius,0);
    if (collector) {
      ctx.beginPath(); ctx.moveTo(-3,-4); ctx.lineTo(2,-2); ctx.lineTo(3,0);
      ctx.lineTo(2,2); ctx.lineTo(-3,4); ctx.lineTo(0,0); ctx.closePath();
      ctx.fillStyle=dark; ctx.fill(); ctx.lineWidth=1.15; ctx.strokeStyle=color; ctx.stroke();
    } else {
      ctx.rotate(Math.PI/2); ctx.fillStyle=dark; ctx.strokeStyle=color; ctx.lineWidth=1.6;
      drawSkillMark(ctx,'facets',4.5,time);
      ctx.fillStyle=light; ctx.strokeStyle=light;
      drawSkillMark(ctx,'sparks',2.4+.35*Math.sin(i+time*7),time);
    }
    ctx.restore();
  }
  ctx.restore();
}

/** Broken brass segments on the joints, with a live current in each gap. */
export function drawOvercharge(ctx: Brush, pos: Vec2, radius: number, time: number, remaining: number): void {
  ctx.save(); ctx.translate(pos.x,pos.y); ctx.rotate(time*1.7);
  ctx.globalAlpha*=Math.min(1,remaining*3)*(.76+.14*Math.sin(time*9));
  for (let i=0;i<5;i++) {
    ctx.rotate(TAU/5);
    ctx.beginPath(); ctx.arc(0,0,radius,0,.81);
    ctx.lineWidth=3.4; ctx.strokeStyle='#59381f'; ctx.stroke();
    ctx.lineWidth=1.5; ctx.strokeStyle='#ffe078'; ctx.stroke();
    ctx.save(); ctx.rotate(1.03); ctx.translate(radius,0); ctx.rotate(1.6);
    ctx.fillStyle='#ffe078'; ctx.strokeStyle='#fff9ca';
    drawSkillMark(ctx,'sparks',Math.min(6,radius*.25),time+i*.2); ctx.restore();
  }
  ctx.restore();
}

/** One row of articulated plates, aligned to the ridden steed's facing. */
export function drawBarding(ctx: Brush, pos: Vec2, radius: number, facing: number, color: string, share: number): void {
  ctx.save(); ctx.translate(pos.x,pos.y); ctx.rotate(facing);
  ctx.globalAlpha*=.48+.47*share;
  ctx.fillStyle=shade(color,-.39); ctx.strokeStyle=shade(color,.52); ctx.lineWidth=1.6;
  for (const side of [-1,1]) for (let i=0;i<3;i++) {
    ctx.save(); ctx.rotate(side*(.42+i*.45)); ctx.translate(radius-2,0);
    drawSkillMark(ctx,'shields',Math.min(6,radius*.25),share); ctx.restore();
  }
  ctx.restore();
}
