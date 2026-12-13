import type { MagneticMark } from '../../engine/magneticField';
import { shade } from './color';
import { drawSkillMark } from './skillBurstVoice';
import { drawRelief } from './skillRelief';
import { fillStencil, stencil, strokeStencil } from './skillStencil';

const TAU = Math.PI * 2;
type Brush = CanvasRenderingContext2D;

function wax(c: Brush, r: number, color: string, split = false): void {
  c.save(); c.scale(r/8,r/8);
  const seal=stencil(c, 'M-7 1Q-10-4-5-5Q-2-10 2-7Q8-8 7-2Q11 2 6 5Q3 9-1 7Q-7 9-7 1Z');
  c.strokeStyle=shade(color,-.71); c.lineWidth=1.8; strokeStencil(c, seal);
  c.fillStyle=color; fillStencil(c, seal);
  c.beginPath(); c.arc(0,0,5,0,TAU);
  c.fillStyle=shade(color,-.38); c.fill();
  c.lineWidth=1.1; c.strokeStyle=shade(color,.64); c.stroke();
  c.fillStyle=shade(color,.75);
  fillStencil(c, stencil(c, 'M-4 0L0-3 4 0 0 3ZM-6-5L-1-7-4-4Z'));
  if (split) {
    c.lineWidth=2.1; c.strokeStyle='#311c22';
    strokeStencil(c, stencil(c, 'M2-8L-2-1 1 1-2 8'));
  }
  c.restore();
}

/** Called inside the local or replicated mark's own saved coordinate frame. */
export function drawWritSeal(c: Brush, mark: MagneticMark, time: number): void {
  const [p,end]=mark.points, size=mark.size??8, color=mark.color;
  const stages=mark.stages??0, cap=mark.cap||1;
  c.translate(p.x,p.y); c.lineCap=c.lineJoin='round';
  c.lineWidth=1.35; c.fillStyle=color; c.strokeStyle=shade(color,.62);
  if (mark.kind==='writInk') {
    if (end) {
      const x=end.x-p.x,y=end.y-p.y,d=Math.hypot(x,y);
      c.rotate(Math.atan2(y,x));
      const pair=mark.ink==='pair', wire=mark.ink==='wire', trail=mark.ink==='trail';
      if (pair || trail) c.setLineDash(pair?[4,4]:[2,4]);
      c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(d*.5,wire?3:0,d,0);
      c.strokeStyle=shade(color,-.69); c.lineWidth=3; c.stroke();
      c.strokeStyle=color; c.lineWidth=1.25; c.stroke(); c.setLineDash([]);
      if (mark.ink==='heir') {
        c.save(); c.translate(d,0); wax(c,4.4,color); c.restore();
        c.translate(d*(time*2%1),0); drawRelief(c,'scroll',6.6,color,time,'#f7b26a');
      } else if (wire || pair) {
        for (const u of [0,1]) {
          c.save(); c.translate(u*d,0);
          if (wire) drawSkillMark(c,'teeth',4.2,time);
          else wax(c,3.8,color);
          c.restore();
        }
        c.translate(d*.5,wire?1.5:0);
        c.strokeStyle=shade(color,.76); drawSkillMark(c,wire?'sparks':'runes',4.5,time);
      } else if (trail) {
        c.translate(d*(time*1.6%1),0); c.strokeStyle=shade(color,.6);
        drawSkillMark(c,'filings',4,time);
      }
    } else if (mark.ink==='queue') {
      c.rotate(-.22); drawRelief(c,'scroll',10,color,time*.5,'#ec9069');
    } else if (mark.ink==='wax') wax(c,size*.78,color,true);
    else {
      c.rotate(time);
      for (let i=0;i<3;i++) {
        c.rotate(TAU/3); c.beginPath(); c.arc(0,0,size,0,.9); c.stroke();
        c.save(); c.translate(size,0); c.rotate(Math.PI); drawSkillMark(c,'teeth',4.4,time); c.restore();
      }
    }
    return;
  }
  if (mark.kind==='writTally') {
    // Only the replicated bearer tally supplies the count, even during a pass.
    c.translate(-(stages-1)*2,-size-8);
    for (let i=0;i<stages;i++) {
      c.save(); c.translate(i*4,0); c.rotate(-1.34);
      drawSkillMark(c,'facets',3.25,time*.65); c.restore();
    }
    return;
  }
  switch (mark.seal) {
    case 'tally':
      c.translate(0,size+4); wax(c,4.2,color); return;
    case 'frost':
    case 'rod':
    case 'ramp': {
      const frost=mark.seal==='frost', rod=mark.seal==='rod';
      for (let i=0;i<stages;i++) {
        c.save(); c.rotate(i*TAU/cap+(rod?time*.85:0));
        c.translate(size+(frost?0:6),0);
        if (rod) c.rotate(-.75);
        drawSkillMark(c,frost?'ice':rod?'sparks':'shields',frost?6:4.9,time+i/cap);
        c.restore();
      }
      return;
    }
    case 'wax': {
      const r=2+6*(mark.remaining??1);
      c.translate(0,-size-6); wax(c,r,color);
      const u=time*1.8%1;
      c.translate(1,r*.7+u*6); c.rotate(Math.PI/2); c.globalAlpha*=1-u*u;
      drawSkillMark(c,'blood',2.2,u); return;
    }
    case 'rot':
      c.translate(0,-size-4);
      for (let i=0;i<3;i++) {
        const a=time*.8+i*TAU/3;
        c.save(); c.translate(Math.cos(a)*5,Math.sin(a)*3);
        drawSkillMark(c,'spores',2.6+i*.48,time*.7+i*.3); c.restore();
      }
      return;
    case 'arc':
      c.translate(0,-size-7); drawRelief(c,'bell',7,color,time*.7); return;
    case 'pulse':
    case 'meteor':
      c.translate(0,-size-6); c.rotate(Math.PI/2);
      drawSkillMark(c,mark.seal==='pulse'?'arcs':'stoneChips',5.5+.55*Math.sin(time*4),time); return;
  }
}
