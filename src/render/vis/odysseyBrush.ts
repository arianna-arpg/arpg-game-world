type Brush = CanvasRenderingContext2D;
const tau = Math.PI*2, ink = '#342c29';

export function ease(x: number) {
  const u = Math.max(0, Math.min(1, x));
  return u*u*(3-2*u);
}
export function thread(c: Brush, x: number, y: number, cx: number, cy: number, ex: number, ey: number, color: string, width: number) {
  c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(cx,cy,ex,ey);
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
export function panel(c: Brush, points: number[], fill: string, border = ink, width = 1.2) {
  c.beginPath(); c.moveTo(points[0],points[1]);
  for (let i=2; i<points.length; i+=2) c.lineTo(points[i],points[i+1]);
  c.closePath(); c.fillStyle=fill; c.fill();
  c.strokeStyle=border; c.lineWidth=width; c.stroke();
}
export function quartermasterCottage(c:Brush){
  // Lastlight's timber quartermaster cottage, with light in the open door.
  panel(c,[-8,-2,0,-9,8,-3,7,7,-8,7],'#81725d');
  panel(c,[-11,-2,-1,-11,2,-11,11,-3,9,-1,1,-7,-8,0],'#a5825e');
  panel(c,[-2,7,-2,1,2,-1,4,1,4,7],'#e8c789');
  thread(c,-6,2,-6,4,-6,6,'#b5a387',1);
}
export function oval(c: Brush, x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
  c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,tau); c.fillStyle=color; c.fill();
}
