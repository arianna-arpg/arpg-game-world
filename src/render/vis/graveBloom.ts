/** A single Gravebloom blossom, drawn in the same local space on a
 * summon's shoulder and at the edge of the affected player's screen.
 * The marker's remaining fraction controls the opening, never a loop. */
export function graveBloom(c:CanvasRenderingContext2D,r:number,remaining:number):void {
  const t=Math.max(0,Math.min(1,1-remaining));
  const spread=t*t*(3-2*t);
  c.save();c.scale(r/16,r/16);
  function petal(theta:number,len:number,width:number,base:string,light:string){
    c.save();c.rotate(theta);
    c.beginPath();c.moveTo(0,3);
    c.bezierCurveTo(-width,-2,-width*.6,-len*.73,0,-len);
    c.bezierCurveTo(width*.7,-len*.9,width,-3,0,3);
    c.fillStyle=base;c.fill();c.strokeStyle='#183525';c.lineWidth=1.4;c.stroke();
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-width*.63,-len*.52,0,-len+2);
    c.quadraticCurveTo(-width*.2,-len*.67,0,0);c.fillStyle=light;c.fill();
    c.restore();
  }
  for(let j=-3;j<=3;j++)petal(j*(.16+.73*spread),15,7,'#519045','#cdf88b');
  for(let j=-2;j<=2;j++)petal(j*(.19+.98*spread),11.5,6,'#b1d952','#f4ffd5');
  // A dark seed cup opens onto the hot pollen at the centre.
  c.beginPath();c.arc(0,0,4+2*spread,0,Math.PI*2);
  c.fillStyle='#3f4b21';c.fill();
  c.beginPath();c.arc(0,0,1.5+3.5*spread,0,Math.PI*2);
  c.fillStyle=spread>.85?'#fffbd7':'#ffd768';c.fill();
  c.restore();
}
