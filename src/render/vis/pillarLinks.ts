import { shade, withAlpha } from './color';
import { drawSkillMark } from './skillBurstVoice';
import { drawRelief } from './skillRelief';
import type { BurstMotif } from '../../data/skillVisuals';

export type PillarLink = 'script' | 'recallScript' | 'refraction' | 'marionette' | 'flux' | 'filings' | 'pinch' | 'splinter' | 'reins' | 'meridian' | 'vine' | 'snapVine' | 'capacitor';

/** In the sender's frame. Keep the path and its moving fittings on the
 * same curve, including a short transfer between overlapping bodies. */
export function drawPillarLink(c: CanvasRenderingContext2D, form: PillarLink, length: number,
  age: number, color: string, accent: string): void {
  const s = Math.min(length * .078, 8), beat = Math.sin(Math.PI * age);
  const ink = shade(color,-.76), glint = shade(color,.72);
  c.lineJoin = c.lineCap = 'round';
  function cord(width = 1.4, tint = color) {
    c.strokeStyle = ink; c.lineWidth = width + 1.9; c.stroke();
    c.strokeStyle = tint; c.lineWidth = width; c.stroke();
  }
  function cut(x: number, y: number, angle: number, motif: BurstMotif, scale: number, tint = accent) {
    c.save(); c.translate(x,y); c.rotate(angle);
    c.fillStyle = tint; c.strokeStyle = shade(tint,.62); c.lineWidth = 1.4;
    drawSkillMark(c,motif,s*scale,age);
    c.restore();
  }
  function rivet(x: number, y: number, r: number) {
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle=ink; c.fill();
    c.strokeStyle=accent; c.lineWidth=1.25; c.stroke();
    c.beginPath(); c.arc(x-r*.15,y-r*.2,r*.36,0,Math.PI*2); c.fillStyle=glint; c.fill();
  }
  const mid = length * .5;
  if (form === 'vine' || form === 'snapVine') {
    const snap = form === 'snapVine', jaw = snap ? s * 2.1 : 0, end = length-jaw;
    const curl = s * (snap ? 2.3*(1-age) : 1.55);
    c.beginPath(); c.moveTo(0,0); c.bezierCurveTo(end/3,-curl,2*end/3,curl,end,0); cord(2.25);
    for (let i=0;i<5;i++) {
      const u=.17+i*.155, side=i%2?1:-1;
      const y=3*curl*u*(1-u)*(2*u-1);
      const grow=snap? .76 : Math.min(1,Math.max(0,(age-u+.25)*5));
      if (!grow) continue;
      const a=side*(snap?.87:1.2-.62*grow), size=s*grow;
      cut(end*u+size*Math.cos(a),y+size*Math.sin(a),a,snap?'teeth':'petals',grow,color);
    }
    if (snap) for (const side of [-1,1]) {
      const gape=side*jaw*(1-age)*.94;
      c.beginPath(); c.moveTo(end,0); c.quadraticCurveTo(end+jaw*.46,gape*1.6,length,gape);
      c.lineTo(end+jaw*.77,gape*.63); c.lineTo(end+jaw*.66,gape*.18);
      c.lineTo(end+jaw*.44,gape*.58); c.closePath();
      c.fillStyle=color; c.fill(); c.strokeStyle=accent; c.lineWidth=.95; c.stroke();
    }
    return;
  }
  if (form === 'pinch') {
    const bow=s*(2.8-age*1.4);
    c.beginPath();
    for (const side of [-1,1]) {
      c.moveTo(0,0); c.quadraticCurveTo(mid*.5,side*bow,mid,0);
      c.quadraticCurveTo(mid*1.5,side*bow,length,0);
    }
    cord(1.15);
    for (const side of [-1,1]) cut(mid+side*(1-age)*mid,0,side>0?Math.PI:0,'filings',.88);
    c.beginPath(); c.ellipse(mid,0,s*.52,s*(1.5-age*.8),0,0,Math.PI*2);
    c.fillStyle=ink; c.fill(); c.strokeStyle=accent; c.lineWidth=1.3; c.stroke();
    cut(mid,0,0,'sparks',.69);
    return;
  }
  if (form === 'splinter') {
    const x=length*age, tail=Math.max(0,x-5*s);
    c.beginPath(); c.moveTo(tail,0); c.lineTo(x,-s*.38); c.lineTo(x,s*.38);
    c.fillStyle=withAlpha(color,.42); c.fill();
    cut(x,0,0,'facets',1,color); return;
  }
  if (form === 'marionette' || form === 'reins') {
    const tack=form==='reins', bow=s*(tack?1-age:1.65*beat);
    for (let i=0;i<(tack?2:1);i++) {
      c.beginPath(); c.moveTo(0,0);
      c.quadraticCurveTo(mid,bow*(tack?(i?2.4:.48):1),length,0); cord(tack?1.8:1.25);
    }
    for (const u of [.23,.77]) {
      const h=bow*(tack?1.44:1);
      c.save(); c.translate(length*u,2*u*(1-u)*h); c.rotate(Math.atan2(2*h*(1-2*u),length));
      if (tack) {
        c.beginPath(); c.roundRect(-s*.58,-s*.76,s*1.16,s*1.52,s*.18);
        c.fillStyle=ink; c.fill(); c.strokeStyle=color; c.lineWidth=1.7; c.stroke();
        c.beginPath(); c.moveTo(-s*.58,0); c.lineTo(s*.24,0); c.strokeStyle=accent; c.stroke();
      } else {
        c.beginPath(); c.moveTo(0,0); c.lineTo(s*.5*beat,s*1.5); cord(.85);
        cut(s*.5*beat,s*1.5,Math.PI/2,'facets',.52,color); rivet(0,0,s*.5);
      }
      c.restore();
    }
    return;
  }
  if (form === 'flux' || form === 'filings') {
    const attract=form==='flux';
    for (const side of [-1,1]) {
      const bow=side*s*(attract?3.1:1.4+beat);
      c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(mid,bow,length,0); cord(1.15);
      for (let j=0;j<(attract?4:3);j++) {
        const u=((j>>1)+age)*.25, reverse=attract && j%2===1;
        const t=attract ? (reverse?1-u:u) : (j+age)/3;
        const angle=Math.atan2(2*(1-2*t)*bow,length)+(reverse?Math.PI:0);
        cut(t*length,2*t*(1-t)*bow,angle,attract?'teeth':'filings',.74,side<0?accent:color);
      }
    }
    return;
  }
  if (form === 'refraction') {
    const x=length*(.22+.56*age), spread=s*beat*1.65;
    for (const side of [-1,0,1]) {
      c.beginPath(); c.moveTo(0,0); c.lineTo(x,side*spread); c.lineTo(length,0);
      c.strokeStyle=side<0?accent:side?color:glint; c.lineWidth=side?1.6:1; c.stroke();
    }
    c.translate(x,0); drawRelief(c,'prism',s*1.51,color,age,accent); return;
  }
  if (form === 'capacitor') {
    for (const side of [-1,1]) {
      c.beginPath(); c.moveTo(0,0); c.lineTo(s,side*s*.67); c.lineTo(length-s,side*s*.67);
      c.lineTo(length,0); cord(1.15);
    }
    const x=length*(1-(1-age)**2);
    c.beginPath(); c.moveTo(0,0);
    for (let i=1;i<8;i++) c.lineTo(x*i/8,Math.sin(i*11+age*18)*s*.45);
    c.lineTo(x,0); c.lineWidth=1.1; c.strokeStyle=glint; c.stroke();
    rivet(x,0,s*.74); cut(x,0,-.5,'sparks',1.24); return;
  }
  if (form === 'meridian') {
    c.beginPath(); c.moveTo(0,0); c.lineTo(length,0);
    for (let i=1;i<12;i++) {
      const h=(i%3?.26:.61)*s; c.moveTo(length*i/12,-h); c.lineTo(length*i/12,h);
    }
    cord(.85);
    const sun=length*(.16+.68*age), moon=length-sun;
    cut(sun,0,age,'rays',1.48,color);
    c.beginPath(); c.arc(sun,0,s*.7,0,Math.PI*2); c.fillStyle=color; c.fill();
    c.beginPath(); c.arc(moon,0,s*.79,0,Math.PI*2); c.fillStyle=ink; c.fill();
    cut(moon,0,.25,'crescent',1.05); return;
  }
  const recall=form==='recallScript', u=recall?age*age:1-(1-age)**2;
  const lift=(recall?1:-1)*s*1.9;
  c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(mid,lift,length,0);
  c.setLineDash([s*1.2,s*.8]); c.lineDashOffset=-age*s*4; cord(1); c.setLineDash([]);
  c.translate(length*u,2*u*(1-u)*lift); c.rotate(.28*Math.sin(u*Math.PI*2));
  drawRelief(c,'scroll',s*1.52,color,age,recall?accent:'#ea734c');
}
