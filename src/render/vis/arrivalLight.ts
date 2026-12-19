import type { ArrivalDescent } from '../../data/worldMoments';

const ease=(n:number)=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};

/** Screen-up altitude, in body radii. The world position remains the foot of the shaft. */
export function descentLift(age:number,profile:ArrivalDescent):number {
  return profile.lift*(1-ease(age/profile.landAt));
}

export function drawArrivalLight(ctx:CanvasRenderingContext2D,r:number,age:number,p:ArrivalDescent):void {
  const open=ease(age/.13),release=ease((1-age)/.41);
  const h=r*p.height, spread=r*p.width*(.58+.42*open);
  ctx.save();
  ctx.globalAlpha*=open*release;
  const light=ctx.createLinearGradient(0,-h,0,r*.3);
  light.addColorStop(0,'transparent');light.addColorStop(.20,p.haze);
  light.addColorStop(.79,p.light);light.addColorStop(1,'transparent');
  ctx.fillStyle=light;
  ctx.beginPath();ctx.moveTo(-spread*.42,-h);ctx.lineTo(spread*.42,-h);
  ctx.lineTo(spread,r*.27);ctx.quadraticCurveTo(0,r*.56,-spread,r*.27);ctx.closePath();ctx.fill();
  const filament=ctx.createLinearGradient(0,-h,0,0);
  filament.addColorStop(0,'transparent');filament.addColorStop(.28,p.thread);filament.addColorStop(.92,p.thread);filament.addColorStop(1,'transparent');
  ctx.strokeStyle=filament;ctx.lineWidth=Math.max(.65,.085*r);
  for(const side of [-1,1]){
    ctx.beginPath();ctx.moveTo(side*spread*.34,-h);ctx.lineTo(side*spread*.79,0);ctx.stroke();
  }
  for(let i=0;i<4;i++){
    const fall=ease((age-i*.075)/.76),x=spread*((i%2?-.52:.47)+.09*Math.sin(i+fall*4)),y=-h*(.85-.12*i)*(1-fall);
    const glint=r*.16*Math.sin(fall*Math.PI);if(glint<.05)continue;
    ctx.beginPath();ctx.moveTo(x,y-glint*1.8);ctx.quadraticCurveTo(x,y,x+glint,y);
    ctx.quadraticCurveTo(x,y,x,y+glint*1.8);ctx.quadraticCurveTo(x,y,x-glint,y);
    ctx.quadraticCurveTo(x,y,x,y-glint*1.8);ctx.fillStyle=p.star;ctx.fill();
  }
  // The aureole follows the descending head, keeping its orientation as the wisp turns.
  const headY=-r*(descentLift(age,p)+1.08);
  ctx.beginPath();ctx.ellipse(0,headY,r*.77,r*.17,0,0,Math.PI*2);
  ctx.strokeStyle=p.star;ctx.lineWidth=Math.max(.7,r*.095);ctx.stroke();
  ctx.restore();
}
