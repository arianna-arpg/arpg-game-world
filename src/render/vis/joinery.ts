import { hash01, shade, withAlpha } from './color';
import { drawSlabCourse, propSurface } from './propSurface';

type Brush = CanvasRenderingContext2D;

/** Hand-planed boards. Both outlines use the same uneven seams, knots and pegs. */
export function plankTop(c: Brush, x: number, y: number, w: number, h: number,
  wood: string, seed: number, boards: number, round = false): void {
  c.save();
  c.translate(x + w / 2, y + h / 2);
  const depth = Math.min(h * .22, w * .10), face = h - depth;
  if (round) {
    c.fillStyle = shade(wood, -.45);
    c.beginPath(); c.ellipse(0, depth / 2, w / 2, face / 2, 0, 0, 2 * Math.PI); c.fill();
    c.beginPath(); c.ellipse(0, -depth / 2, w / 2, face / 2, 0, 0, 2 * Math.PI); c.clip();
  } else {
    drawSlabCourse(c, -w / 2, -h / 2, w, h, depth, wood, 'wood');
    c.beginPath(); c.roundRect(-w / 2, -h / 2, w, face, Math.min(w,h) * .055); c.clip();
  }
  c.fillStyle = propSurface(c, wood, 'wood', w * .5);
  c.fillRect(-w/2, -h/2, w, face);
  const pitch = face / boards;
  for (let i = 0; i < boards; i++) {
    const top = -h / 2 + i * pitch;
    c.fillStyle = withAlpha(i % 2 ? '#150c0a' : '#f5cc93', .06 + hash01(seed,i) * .09);
    c.fillRect(-w/2, top, w, pitch);
    c.lineWidth = Math.max(.55, Math.min(w,h) * .027);
    c.strokeStyle = shade(wood, -.48);
    c.beginPath(); c.moveTo(-w*.5, top); c.lineTo(w*.12, top + pitch*.075); c.lineTo(w*.5, top); c.stroke();
    c.strokeStyle = withAlpha(shade(wood,.44),.65);
    c.beginPath(); c.moveTo(-w*.40,top+pitch*.18); c.lineTo(w*.32,top+pitch*.13); c.stroke();
    const knot = (hash01(seed,12+i)-.5)*w*.62;
    c.strokeStyle = withAlpha(shade(wood,-.53),.76);
    c.beginPath(); c.moveTo(knot-w*.15,top+pitch*.61);
    c.quadraticCurveTo(knot,top+pitch*.28,knot+w*.11,top+pitch*.58); c.stroke();
    for (const side of [-1,1]) {
      c.fillStyle = shade(wood,-.52);
      c.beginPath(); c.arc(side*w*(round ? .30 : .43), top+pitch*.55, Math.max(.45, Math.min(w,h)*.026),0,Math.PI*2); c.fill();
    }
  }
  c.restore();
}

/** A stuffed or folded textile with a turned hem and creases pulled toward it. */
export function foldedCloth(c: Brush, x: number, y: number, w: number, h: number, dye: string): void {
  c.save(); c.translate(x,y);
  c.beginPath(); c.moveTo(w*.04,h*.10); c.quadraticCurveTo(w*.24,-h*.07,w*.57,h*.06);
  c.lineTo(w*.95,0); c.quadraticCurveTo(w*1.04,h*.42,w*.97,h*.94);
  c.quadraticCurveTo(w*.58,h*1.06,w*.40,h*.95); c.lineTo(0,h); c.closePath();
  c.clip(); c.fillStyle = propSurface(c,dye,'cloth',Math.max(w,h));
  c.fillRect(-1,-1,w+2,h+2);
  c.fillStyle = withAlpha(shade(dye,-.52),.72);
  for (const t of [.2,.54,.84]) {
    c.beginPath(); c.moveTo(w*t,h); c.quadraticCurveTo(w*(t+.07),h*.62,w*(t-.08),h*(.22+t*.23));
    c.lineTo(w*(t+.09),h); c.fill();
  }
  c.strokeStyle = shade(dye,.46); c.lineWidth = Math.max(.65,h*.075);
  c.beginPath(); c.moveTo(0,h*.18); c.bezierCurveTo(w*.27,0,w*.60,h*.24,w,h*.09); c.stroke();
  c.restore();
}
