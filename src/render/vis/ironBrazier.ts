import { shade } from './color';

/** Coordinates are relative to the bowl. Flames grow out of the coal bed;
 * the iron lip is the last pass so it occludes their roots. */
export function drawIronBrazier(ctx: CanvasRenderingContext2D, x: number, y: number,
  radius: number, flame: string | null, time: number, phase: number, fuel = flame): void {
  ctx.save(); ctx.translate(x,y); ctx.scale(radius,radius);
  ctx.strokeStyle = '#232121'; ctx.lineWidth = .23; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-.53,.11); ctx.lineTo(-.69,.76);
  ctx.moveTo(.55,.07); ctx.lineTo(.69,.66);
  ctx.moveTo(-.05,.20); ctx.lineTo(0,.92); ctx.stroke();
  ctx.strokeStyle='#776b5f';ctx.lineWidth=.065;
  ctx.beginPath();ctx.moveTo(-.60,.39);ctx.lineTo(-.69,.76);ctx.moveTo(.62,.37);ctx.lineTo(.69,.66);ctx.stroke();
  ctx.fillStyle = '#403936';
  ctx.beginPath(); ctx.moveTo(-1,-.15);
  ctx.bezierCurveTo(-.95,.78,.63,.93,1,-.15); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#191919'; ctx.beginPath(); ctx.ellipse(0,-.17,.98,.55,0,0,Math.PI*2); ctx.fill();
  ctx.lineWidth = .13; ctx.strokeStyle = '#716763'; ctx.stroke();
  for (let i=0;i<5;i++) {
    const a=i*2.4, bx=Math.cos(a)*.59, by=-.17+Math.sin(a)*.24;
    ctx.fillStyle = flame && fuel ? shade(fuel,-.28+.18*Math.sin(phase+i+time*4)) : (i%2?'#635e57':'#464240');
    ctx.beginPath();ctx.ellipse(bx,by,.24,.13,a,0,Math.PI*2);ctx.fill();
  }
  if (flame) {
    for (let i=0;i<3;i++) {
      const bx=(i-1)*.39, by=-.03-(i%2)*.11;
      const clock=time*5.8+phase+i*2.1, lean=.18*Math.sin(clock*.68);
      const height=.70+.55*(i%2)+.19*Math.sin(clock);
      ctx.fillStyle=i===1?shade(flame,.32):flame;
      ctx.beginPath();ctx.moveTo(bx-.22,by);
      ctx.bezierCurveTo(bx-.44,by-height*.40,bx+lean*.5,by-height*.60,bx+lean,by-height);
      ctx.bezierCurveTo(bx+lean+.09,by-height*.56,bx+.49,by-.28,bx+.16,by);
      ctx.quadraticCurveTo(bx,by+.12,bx-.22,by);ctx.fill();
    }
    ctx.fillStyle=shade(fuel ?? flame,.40);
    ctx.beginPath();ctx.moveTo(-.46,-.04);
    ctx.bezierCurveTo(-.42,-.26,-.18,-.31,-.16,-.62-.09*Math.sin(time*7+phase));
    ctx.quadraticCurveTo(.05,-.29,.19,-.41);ctx.quadraticCurveTo(.37,-.24,.40,-.05);
    ctx.quadraticCurveTo(.04,.13,-.46,-.04);ctx.fill();
    ctx.fillStyle=shade(fuel ?? flame,.67);
    const opacity=ctx.globalAlpha;
    for(let i=0;i<3;i++){
      const lift=(time*(.57+i*.07)+phase+i/3)%1;
      ctx.globalAlpha=opacity*(1-lift)*.86;
      ctx.fillRect((i-1)*.30+Math.sin(lift*3+phase+i)*.19,-.53-lift*1.37,.10,.16);
    }
    ctx.globalAlpha=opacity;
  }
  ctx.beginPath();ctx.ellipse(0,-.17,1,.55,0,0,Math.PI);
  ctx.lineWidth=.17;ctx.strokeStyle='#504943';ctx.stroke();
  ctx.beginPath();ctx.ellipse(0,-.19,.96,.51,0,.26,2.45);
  ctx.lineWidth=.06;ctx.strokeStyle=flame?shade(fuel ?? flame,-.11):'#8a7e71';ctx.stroke();
  ctx.restore();
}
