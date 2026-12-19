import { type Brush, arc, bone, dusk, glint, oval, panel, pi, pose, ramp, sides, sin, tau, thread } from './callingBrush';

/** Mu's nameplate occupies the space above the head. Draw against the
 * vessel itself, so the answer travels with its body and leaves the wisp clear. */
export function drawVesselAnswer(c: Brush, x: number, y: number, radius: number, age: number, pending: boolean) {
  const t = age/1.85;
  if (t < 0 || t >= 1) return;
  const bloom = ramp(t,0,.24), fade = ramp(t,.63,1);
  pose(c,x,y,0,bloom*(1-fade));
  const scale = Math.min(1.45,Math.max(.88,radius/17));
  c.scale(scale,scale);
  c.lineCap = c.lineJoin = 'round';
  const rim = pending ? '#eabb6a' : '#aca1da';
  for (const s of sides) {
    // The closed shroud draws inward. A calling already discovered parts it.
    const spread = pending ? 6*bloom : 9*(1-bloom);
    pose(c,s*spread,0);
    c.scale(s,1);
    c.beginPath(); c.moveTo(0,-18);
    c.bezierCurveTo(17,-18,13,7,21,14);
    c.quadraticCurveTo(11,10,0,18);
    c.quadraticCurveTo(pending?15:4,0,0,-18);
    c.fillStyle = pending ? '#4a3048aa' : '#443953d9'; c.fill();
    c.strokeStyle = rim; c.lineWidth = 1; c.stroke();
    for (let i=0;i<3;i++) {
      const offset = sin(t*7+i)*2;
      thread(c,2+i,-15,11+i*2,0,6+i*5+offset,15-i,rim,.85);
      glint(c,12+i*3,11-24*((t+i/3)%1),1.9*sin(pi*((t+i/3)%1)),bone);
    }
    c.restore();
  }
  if (pending) {
    pose(c,0,8-10*bloom-4*ramp(t,.35,.95),-.2+.32*bloom);
    const light = c.createRadialGradient(0,-4,1,0,-4,20);
    light.addColorStop(0,'#ffe0a58c'); light.addColorStop(1,'#ffe8ad00');
    c.fillStyle = light; c.fillRect(-20,-24,40,40);
    panel(c,[-2,-1,2,-1,2,5,6,5,6,9,3,9,3,12,-2,12],bone,dusk,1.4);
    oval(c,0,-6,7.7,7.7,dusk);
    arc(c,0,-6,5,5,0,tau,'#ffe39c',3.2);
    glint(c,4,-10,3+2*sin(t*11));
    c.restore();
  } else {
    for (const s of sides) thread(c,-15,6*s,0,0,15,-6*s,rim,1.6);
    panel(c,[-5,0,0,-7,5,0,0,7],dusk,rim,1.6);
    glint(c,0,0,3*(1-ramp(t,.18,.65)),bone);
  }
  c.restore();
}
