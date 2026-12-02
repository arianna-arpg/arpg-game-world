/** The Hunt's print, facing local +x. Keep the heel and three separated toes
 * readable at combat zoom. Cache the outline across trails and encounters. */
let print: Path2D | undefined;
function outline(pen: CanvasRenderingContext2D | Path2D): void {
  pen.moveTo(-.83, -.4);
  pen.bezierCurveTo(-.52, -.64, .18, -.52, .28, -.22);
  pen.bezierCurveTo(.55, .06, .20, .50, -.10, .53);
  pen.bezierCurveTo(-.41, .55, -.60, .22, -.85, .25);
  pen.quadraticCurveTo(-1, -.02, -.83, -.4);
  pen.closePath();
  for (const [cx,cy,tilt] of [[.39,-.57,-.49],[.70,-.02,0],[.42,.54,.47]]) {
    pen.moveTo(cx + .29 * Math.cos(tilt), cy + .29 * Math.sin(tilt));
    pen.ellipse(cx,cy,.29,.17,tilt,0,Math.PI*2);
  }
}
export function drawBeastPrint(ctx: CanvasRenderingContext2D, x: number, y: number,
  facing: number, size: number): void {
  ctx.save();
  ctx.translate(x,y); ctx.rotate(facing); ctx.scale(size,size);
  if (typeof Path2D === 'undefined') {
    ctx.beginPath(); outline(ctx); ctx.fill();
  } else {
    if (!print) { print = new Path2D(); outline(print); }
    ctx.fill(print);
  }
  ctx.restore();
}
