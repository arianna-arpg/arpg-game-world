import type { DepthSignal } from '../../data/depthSignals';
import type { EffectVoiceFlash } from './effectVoice';

type C = CanvasRenderingContext2D;
const tau=2*Math.PI;
function ease(t:number){const p=Math.max(0,Math.min(1,t));return p*p*(3-2*p);}
function stroke(c:C,x:number,y:number,cx:number,cy:number,ex:number,ey:number,color:string,width:number){
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(cx,cy,ex,ey);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function oval(c:C,x:number,y:number,rx:number,ry:number,color:string,angle=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);c.fillStyle=color;c.fill();
}
function lamp(c:C,x:number,y:number,flame:number){
  c.save();c.translate(x,y);stroke(c,-4,-5,0,-17,4,-5,'#64533e',1.8);
  c.fillStyle='#49424a';c.fillRect(-5,-6,10,11);
  c.fillStyle='#d2ae70';c.fillRect(-6,-7,12,2);c.fillRect(-5,4,10,2);
  if(flame>.02){oval(c,0,1-flame,2.25,1+3.5*flame,'#ffcd6b');oval(c,0,1,1.05,2*flame,'#fff0bf');}
  c.restore();
}
export function paintDepthSignal(c:C,f:EffectVoiceFlash,t:number,beat:DepthSignal){
  const e=ease(t/.82),swell=Math.sin(Math.PI*t);
  c.save();c.translate(f.pos.x,f.pos.y);c.scale(f.radius/32,f.radius/32);
  c.globalAlpha*=ease(t/.14)*(1-ease((t-.77)/.23));c.lineCap='round';c.lineJoin='round';
  switch(beat){
    case 'spring':
      for(let j=0;j<7;j++){
        const side=j%2?1:-1,u=(j+1)/8,h=(28-13*u)*swell;
        stroke(c,side*u*5,1,side*(3+u*7),-h*1.65,side*(12+u*7),-h*.6,'#5995a5',2.9);
        stroke(c,side*u*5,0,side*(3+u*7),-h*1.65-1,side*(12+u*7),-h*.6-1,f.color,1.5);
        oval(c,side*(12+u*7+e*5),-h*.6+e*8,1,1.6,'#ecfcff');
      }break;
    case 'shaft':{
      const drop=17*e,swing=Math.sin(t*7)*(1-.6*e)*4;
      stroke(c,-17,-7,-15,-25,-10,-26,'#70583e',3.5);
      stroke(c,-10,-26,-5,-26,0,-24,'#d3b37d',2.7);
      stroke(c,0,-24,swing*.6,-19,swing,-18+drop,'#d9c399',1.3);
      lamp(c,swing,-11+drop,.95);break;}
    case 'stock':{
      // A brass latch lifts and the two stock-box lids swing outward.
      c.translate(0,9);c.fillStyle='#564539';c.fillRect(-11,-4,22,9);
      for(const side of [-1,1]){
        c.save();c.translate(side*11,-4);c.rotate(side*e*1.7);
        stroke(c,0,0,-side*5,-2,-side*10,0,'#c3a477',3.4);c.restore();
      }
      for(let j=0;j<3;j++)oval(c,(j-1)*5,-2-2*e,2,2.5,['#a8b9ca','#b2a9cb','#d6a365'][j]);
      break;}
    case 'lower':
      for(const side of [-1,1]){
        stroke(c,side*14,-25,side*12,-4,side*9,14,'#846c53',2.7);
        for(let j=0;j<4;j++){const y=((t*22+j*10)%40)-25;stroke(c,side*12-1,y,side*12,y+1,side*12+1,y+2,'#ead4a7',1);}
      }
      lamp(c,0,-13+21*e,1);break;
    case 'climb':
      for(const side of [-1,1])stroke(c,side*10,19,side*12,4,side*9,-16,'#856a47',2.5);
      for(let j=0;j<5;j++){
        const y=18-j*8,lit=ease(t*4-j*.52);
        stroke(c,-9,y,0,y+1,9,y,'#6e5c47',2.8);
        c.save();c.globalAlpha*=lit;stroke(c,-8,y-1,0,y,8,y-1,'#f3d093',1.5);c.restore();
      }lamp(c,15,6-24*e,.95);break;
    case 'consumed':
      lamp(c,-1,-11,1-ease((t-.18)/.38));
      for(let j=0;j<6;j++){
        const s=j%2?1:-1,x=s*(24+(j%3)*2),y=j%3*4;
        stroke(c,x,y,x*.7,-11-j*2,s*(16-14*e),-11-j%3,'#544b69',2.6);
      }
      stroke(c,0,-17,6,-24-e*5,-2,-20-e*13,'#acacc2',1.5);break;
    case 'hauled':
      for(const side of [-1,1]){
        const taut=ease((t-.12)/.48),x=side*(6+12*taut);
        stroke(c,side*22,-27,x-side*(1-taut)*9,6,side*7,12-13*taut,'#695647',3.9);
        stroke(c,side*22,-27,x-side*(1-taut)*9,6,side*7,12-13*taut,'#dabc89',1.6);
        stroke(c,side*7,12-13*taut,0,17-14*taut,-side*7,12-13*taut,'#b79e7f',3.5);
      }break;
    case 'night':case 'recede':{
      const night=beat==='night',cover=night?e:1-e;
      c.translate(0,-25);
      for(let j=0;j<3;j++){
        const x=(j-1)*9,flow=night?e:1-e;
        stroke(c,x-9,9+j*1.7,x-2,5+flow*5+j,x+6+flow*3,9+j,night?'#857f9c':'#bba77d',1.4);
      }
      oval(c,0,0,9,9,night?'#c2bdcf':'#e6d09b');
      oval(c,-2,-2,5,5,night?'#d7d3e0':'#efdbaf');
      if(night){oval(c,1,2,2,1.7,'#b5b1be');oval(c,-3,-2,1.6,1.9,'#c7c2cd');}
      if(!night)for(let j=0;j<8;j++){
        const a=j*tau/8;stroke(c,Math.cos(a)*11,Math.sin(a)*11,Math.cos(a)*12,Math.sin(a)*12,Math.cos(a)*(11+4*e),Math.sin(a)*(11+4*e),f.color,1);
      }
      c.beginPath();c.arc(0,0,9,0,tau);c.clip();
      oval(c,-19+18*cover,-1,10,10,night?'#4e455f':'#645970');break;}
    case 'whole': case 'share': case 'lost': {
      // The boot-level pouch leaves the return signal visible above the body.
      const deposit=ease((t-.12)/.51),tie=ease((t-.62)/.24);
      c.translate(-6,20);
      for(let j=0;j<5;j++){
        const kept=beat==='whole'||(beat==='share'&&j%2===0);
        const x=(j-2)*4.6*(kept?1-deposit:1+deposit);
        const y=kept?-10+deposit*12:-9+deposit*18;
        const fadeStart = kept ? .82 : .58;
        c.save();c.globalAlpha*=1-ease((deposit-fadeStart)/(1-fadeStart));
        c.beginPath();c.moveTo(x,y-2.8);c.lineTo(x+1.9,y);c.lineTo(x,y+2.8);c.lineTo(x-1.9,y);c.closePath();
        c.fillStyle=kept?'#d5ddec':'#97869d';c.fill();c.restore();
      }
      c.beginPath();c.moveTo(-5+tie*2,0);c.quadraticCurveTo(-11,10,0,10);
      c.quadraticCurveTo(11,10,5-tie*2,0);c.quadraticCurveTo(0,2,-5+tie*2,0);c.closePath();
      c.fillStyle='#635145';c.fill();c.strokeStyle=f.color;c.lineWidth=1.2;c.stroke();
      stroke(c,-5+tie*2,1,0,3,5-tie*2,1,f.color,1.8);break;}
    case 'vigil': {
      c.translate(0,-18);
      c.fillStyle='#b99e73';c.fillRect(-3,-9,6,15);
      stroke(c,-3,-8,0,-4,2,-8,'#eee0b1',1.6);
      oval(c,-2*e,-13,3,5+swell,f.color,-e*.4);
      oval(c,-e,-12,1.4,2.9,'#fff9e1');
      for(let j=0;j<3;j++)stroke(c,-3,-15,3+j*3,-25,7+j*3,-25-6*e,'#82728c',1.2);
      stroke(c,-8,6,0,10,8,6,'#d0ad70',2);break;}
    case 'convene': {
      c.translate(0,-19);
      // The Umbral Court holds a crescent brazier. Three coals spiral into it.
      c.beginPath();c.moveTo(-12,-6);c.bezierCurveTo(-9,12,10,12,12,-6);
      c.bezierCurveTo(6,2,-5,3,-12,-6);c.fillStyle='#51465c';c.fill();
      stroke(c,-12,-6,0,13,12,-6,f.color,1.8);
      for(let j=0;j<3;j++){
        const u=(t*.83+j/3)%1,a=u*4.2+j*1.6,rr=11*(1-u);
        c.save();c.globalAlpha*=Math.sin(u*Math.PI);
        oval(c,Math.cos(a)*rr,-20+19*u,1.8,2.7,'#dfc1ed',a*.3);c.restore();
      }break;}
    case 'candles':
      c.translate(0,10);
      for(const side of [-1,1]){
        const x=side*18;c.fillStyle=side<0?'#be9e6d':'#9e8a9b';c.fillRect(x-2,-8,4,11);
        stroke(c,x-1,-7,x,-4,x+1,-5,'#dfceb1',1.1);
        oval(c,x-side*e*2,-11,2,3+swell,f.color,side*.4);
        oval(c,x-side*e,-10,1.05,1.8,'#fff1bf',side*.25);
        stroke(c,x,-12,x*.6,-18,side*(10-8*e),-18+4*e,'#e7b263',1.4);
      }
      for(let j=0;j<3;j++)stroke(c,-5+j*5,-23,6-j*2,-14,0,-8-j,'#625773',2.4);
      break;
  }c.restore();
}
