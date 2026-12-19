// A drifting core belongs to an Art, a broken spiral to an Inscription.
// Unrecalled Memories keep their own silhouettes at inventory and world scale.
export type MemoryShape = 'skill' | 'support' | 'rough' | 'preformed';
const whorl='M6 22C-8 8 6-2 14 6C21 13 9 20 7 13C6 9 11 8 12 10M7 22Q28 17 19 2';
const triad='M10 21Q-3 15 5 6Q1 14 10 15 M11 12Q6 8 12 1Q18 8 13 12 M14 21Q27 15 19 6Q23 14 14 15 M12 17V21';
export function memoryWisp(color:string,size:number,preformed=false) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
    stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${preformed?triad:whorl}"/></svg>`;
}

export function drawMemoryWisp(c:CanvasRenderingContext2D,kind:MemoryShape,x:number,y:number,r:number,color:string,t:number){
  c.save();
  c.translate(x,y);
  c.scale(r/12,r/12);
  const phase=t*9;
  const halo=c.createRadialGradient(0,0,1,0,0,15);
  halo.addColorStop(0,color);halo.addColorStop(1,'transparent');
  c.fillStyle=halo;c.fillRect(-15,-15,30,30);
  c.lineCap='round';
  const core=(x:number,y:number,s:number,tilt:number)=>{
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(s,s);
    const drift=Math.sin(phase+tilt)*3;
    c.beginPath();c.moveTo(-5,3);
    c.bezierCurveTo(-6,-2,drift,-5,drift+3,-12);
    c.bezierCurveTo(drift+1,-4,7,-2,5,4);
    c.bezierCurveTo(4,10,-4,10,-5,3);
    c.closePath();
    c.lineWidth=2;c.strokeStyle='#21182f';c.stroke();
    c.fillStyle=color;c.fill();
    c.beginPath();c.ellipse(0,3,2.8,3.7,0,0,Math.PI*2);
    c.fillStyle='#fffee5';c.fill();c.restore();
  };
  if(kind==='preformed'){
    core(-6,3,.56,-.6);core(6,3,.56,.6);core(0,-2,.87,0);
  }else if(kind==='skill'){
    core(0,0,1.08,.15);
    for(const d of [-1,1]){
      c.beginPath();c.moveTo(1,11);c.quadraticCurveTo(d*13,6,d*9,-4+d*Math.sin(phase)*3);
      c.strokeStyle='#20152b';c.lineWidth=4;c.stroke();
      c.strokeStyle=color;c.lineWidth=2;c.stroke();
    }
  }else{
    c.rotate(Math.sin(phase)*.24);
    c.beginPath();
    c.moveTo(-5,11);c.bezierCurveTo(-19,0,-3,-16,5,-6);
    c.bezierCurveTo(13,4,-3,10,-4,2);c.quadraticCurveTo(-5,-2,0,-2);
    c.moveTo(-4,11);c.quadraticCurveTo(14,7,10,-8);
    c.strokeStyle='#21172e';c.lineWidth=5;c.stroke();
    c.strokeStyle=color;c.lineWidth=3;c.stroke();
    if(kind==='rough')core(0,0,.45,.4);
    else {
      // Open center and a short pen stroke through the outer arc.
      c.beginPath();c.moveTo(1,8);c.lineTo(9,-11);c.strokeStyle='#fffddd';c.lineWidth=2.3;c.stroke();
    }
  }
  c.restore();
}
