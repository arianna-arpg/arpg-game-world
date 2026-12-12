import type { MagneticMark } from '../../engine/magneticField';

export function drawWritSeal(ctx: CanvasRenderingContext2D, mark: MagneticMark, time: number): void {
  const p = mark.points[0];
  const size = mark.size ?? 8;
  const stages = mark.stages ?? 0;
  const cap = mark.cap || 1;
  ctx.translate(p.x, p.y);
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.4;
  if (mark.kind === 'writInk') {
    const end=mark.points[1];
    if (end) {
      const x=end.x-p.x,y=end.y-p.y;
      if (mark.ink==='pair') ctx.setLineDash([3,6]);
      if (mark.ink==='trail') ctx.setLineDash([2,4]);
      ctx.beginPath(); ctx.moveTo(0,0);
      ctx.quadraticCurveTo(x*.5,y*.5+(mark.ink==='wire'?3:0),x,y); ctx.stroke();
      if (mark.ink==='heir') {
        const t=time*2%1;
        ctx.fillRect(x*t-2,y*t-2,4,4); ctx.strokeRect(x-5,y-5,10,10);
      } else if (mark.ink==='wire') {
        ctx.fillRect(-2,-2,4,4); ctx.fillRect(x-2,y-2,4,4);
      }
    } else if (mark.ink==='queue') {
      ctx.rotate(-.22); ctx.strokeRect(-8,-6,16,12);
      ctx.beginPath(); ctx.moveTo(-8,-6); ctx.lineTo(0,1); ctx.lineTo(8,-6); ctx.stroke();
    } else if (mark.ink==='wax') {
      ctx.beginPath(); ctx.arc(-1,0,size*.7,.65,Math.PI*1.48); ctx.stroke();
      ctx.beginPath(); ctx.arc(1,0,size*.7,Math.PI*1.63,Math.PI*2+.45); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1,-7); ctx.lineTo(-2,0); ctx.lineTo(2,6); ctx.stroke();
    } else {
      ctx.rotate(time); ctx.lineWidth=2;
      for (let i=0;i<3;i++) {
        ctx.beginPath(); ctx.arc(0,0,size,i*2.094,i*2.094+.9); ctx.stroke();
      }
    }
    return;
  }
  if (mark.kind === 'writTally') {
    ctx.translate(-stages * 2, -size - 5);
    for (let i = 0; i < stages; i++) {
      ctx.beginPath(); ctx.moveTo(i * 4, 0); ctx.lineTo(i * 4 + 2, -6); ctx.stroke();
    }
    return;
  }
  if (mark.seal === 'frost') {
    for (let i = 0; i < stages; i++) {
      ctx.save(); ctx.rotate(i * 2 * Math.PI / cap); ctx.translate(size, 0);
      ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(3, -2.6); ctx.lineTo(5, 0); ctx.lineTo(3, 2.6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e5faff'; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(3, 0); ctx.stroke(); ctx.restore();
    }
  } else if (mark.seal === 'wax') {
    const remaining = mark.remaining ?? 1;
    ctx.translate(0, -size - 6);
    const r = 2 + 6 * remaining;
    ctx.beginPath(); ctx.ellipse(0, 0, r, r * .78, 0, 0, 2 * Math.PI); ctx.fill();
    ctx.strokeStyle = '#ffd18b'; ctx.beginPath(); ctx.arc(0, 0, r * .55, .15, 5.3); ctx.stroke();
    ctx.fillStyle = '#ffe9a4'; ctx.beginPath(); ctx.arc(1, r * .7 + (time * 9 % 5), 1.3, 0, 2 * Math.PI); ctx.fill();
  } else if (mark.seal === 'rod' || mark.seal === 'ramp') {
    for (let i = 0; i < stages; i++) {
      ctx.save(); ctx.rotate(i * 2 * Math.PI / cap + (mark.seal === 'rod' ? time * .85 : 0));
      ctx.translate(size + 6, 0); ctx.beginPath();
      if (mark.seal === 'rod') {
        ctx.moveTo(3, -5); ctx.lineTo(-2, 0); ctx.lineTo(2, 0); ctx.lineTo(-3, 5); ctx.stroke();
      } else {
        ctx.moveTo(-3, -3); ctx.lineTo(2, -3); ctx.lineTo(4, 0); ctx.lineTo(2, 3); ctx.lineTo(-3, 3); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
  } else if (mark.seal === 'rot') {
    for (let i = 0; i < 3; i++) {
      const a = time * .8 + i * 2.1;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 5, Math.sin(a) * 3 - size, 2 + i * .5, 0, 2 * Math.PI); ctx.fill();
    }
  } else if (mark.seal === 'arc') {
    ctx.translate(0, -size - 6); ctx.rotate(.18 * Math.sin(time * 4));
    ctx.beginPath(); ctx.arc(0, 0, 4, Math.PI, 2 * Math.PI); ctx.lineTo(5, 3); ctx.lineTo(-5, 3); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 5, 1, 0, 2 * Math.PI); ctx.fill();
  }
}
