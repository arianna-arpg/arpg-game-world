import type { QuenchArt } from '../../data/quenchArt';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, oval, thread } from './odysseyBrush';

type Brush = CanvasRenderingContext2D;
const ramp = (t:number, a:number, b:number) => ease((t-a)/(b-a));
const foam = '#def1e8', shade = '#376878';

// A wisp narrows as it lifts. Tracing the same curve at every age keeps its foot in the water.
function steam(c:Brush, x:number, y:number, h:number, age:number, side:number) {
  const u=ease(age), lift=h*u;
  c.save(); c.globalAlpha*=Math.sin(Math.PI*u);
  c.beginPath(); c.moveTo(x,y-3*u);
  c.bezierCurveTo(x-side*7,y-lift*.36,x+side*9,y-lift*.65,x+side*(3+4*u),y-lift);
  c.bezierCurveTo(x+side*4,y-lift*.62,x-side*2,y-lift*.32,x,y-3*u);
  c.fillStyle='#d6e6e1'; c.fill(); c.strokeStyle='#a6c3cd'; c.lineWidth=.7; c.stroke();c.restore();
}

function freshWater(c:Brush,t:number,power:number) {
  // Hot water breaks into two small billows. The bright near edge rolls
  // over the translucent body and unravels into a separate wisp.
  for(const side of [-1,1]) {
    const u=ramp(t,side<0 ? .02 : .14,side<0 ? .78 : .91);
    const x=side*(14+5*u), y=5-u*17*power, width=(2.4+3*u)*power;
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    c.beginPath();c.moveTo(x-side*2,6);
    c.bezierCurveTo(x+side*4,1,x-side*width,y+8,x-side*width*.8,y+4);
    c.bezierCurveTo(x-side*width*1.7,y+1,x-side*width*1.2,y-3,x-side*width*.4,y-3);
    c.bezierCurveTo(x+side*width*.7,y-6,x+side*width*1.4,y-2,x+side*width,y);
    c.bezierCurveTo(x+side*width*1.55,y+4,x+side, y+6,x+side*2,y+9);
    c.quadraticCurveTo(x+side*4,3,x-side*2,6);
    c.fillStyle='rgba(173,204,206,.68)';c.fill();
    thread(c,x-side*width*.85,y+3,x-side*width*1.55,y-1,x-side*width*.45,y-2.2,'#e1efec',1.25);
    thread(c,x+side*width*.3,y-3.3,x+side*width*1.3,y-3.7,x+side*width*.92,y+.2,'#eff3e9',1.15);
    c.restore();
    if(power>1)steam(c,side*22,4,21,ramp(t,.17,.93),-side);
    const splash=ramp(t,.10,.61), arc=Math.sin(Math.PI*splash);
    c.save();c.globalAlpha*=arc;
    for(let i=0;i<2;i++)oval(c,side*(16+(5+i*3)*splash),7-arc*(5+i*3)*power,1,1.65,foam,side*.3);
    c.restore();
  }
}

function paleWater(c:Brush,t:number,power:number) {
  // Reflected faces slide sideways underneath the waterline. A wake crosses
  // each brow and the long reflected robe folds back into the current.
  for(const side of [-1,1]){
    const u=ramp(t,side<0 ? .03 : .15,side<0 ? .83 : .94);
    const x=side*(13+u*11), y=6+u*10+(side<0 ? 2 : -2);
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);c.translate(x,y);
    c.rotate(side*(.26+u*.24));c.scale(power*.88,.95*power);
    c.beginPath();c.moveTo(-2.7,1.5);c.bezierCurveTo(-6,3,-4,7,-6,9);
    c.quadraticCurveTo(-2.5,8,-2.8,6.2);c.quadraticCurveTo(-4,11,1,14);
    c.bezierCurveTo(-1,9,4,8.6,3,4);c.quadraticCurveTo(5,7,5.6,6.8);
    c.quadraticCurveTo(4,2,2.8,1.5);c.fillStyle='rgba(117,183,185,.8)';c.fill();
    oval(c,0,0,2.55,3.15,'#c9e7e3');thread(c,-1.9,-.35,-.9,-1,.1,-.2,'#66939e',.7);
    thread(c,-2,3,1,6,-2,10,'#b6d6d1',.65);
    c.restore();
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    thread(c,x-5,y-3,x-1,y-3.8,x+5,y-2.8,'#cfebe6',.85);c.restore();
  }
}

function tidePool(c:Brush,t:number,power:number){
  // A scalloped advancing lip turns over; the returning water leaves beads.
  const sweep=ramp(t,.06,.53)-.64*ramp(t,.54,.96);
  const x=-15+sweep*20, y=17+3*sweep;
  c.save();c.globalAlpha*=ramp(t,0,.17)*(1-ramp(t,.65,.97));
  c.beginPath();c.moveTo(x-14,y-6);
  c.bezierCurveTo(x-5,y-8,x-6,y-2,x+1,y-3);c.bezierCurveTo(x+8,y-5,x+6,y+2,x+14,y+1);
  c.quadraticCurveTo(x+20,y+5,x+20,y+7);c.quadraticCurveTo(x+5,y+4,x-6,y+1);
  c.closePath();c.fillStyle='#72acaa';c.fill();c.strokeStyle='#447d81';c.lineWidth=.8;c.stroke();
  for(let i=0;i<4;i++){
    const k=x-13+8*i, v=y-6+2.6*i;
    thread(c,k,v,k+3,v-3*power,k+7,v+1,foam,1.5);
  }
  c.restore();
  for(let i=0;i<(power>1?10:6);i++){
    const u=ramp(t,.32+i*.027,.85+i*.012);
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    oval(c,-12+i*3.7-8*u,21+(i%3)*2+3*u,1.75-u,.9,'#d0ddd0');c.restore();
  }
}

function deepWater(c:Brush,t:number,power:number){
  const count=power>1?8:5;
  for(let i=0;i<count;i++){
    const u=ramp(t,.015+i*.032,.69+i*.03);
    if(u<=0||u>=1)continue;
    const side=i%2?1:-1,x=side*(12+i%3*3.3)+Math.sin(u*5+i)*2.8;
    const y=7-u*(19+i%3*5)*power, r=(1.35+(i%3)*.65)*(.65+.6*u);
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    oval(c,x,y,r,r*1.12,'#437e93');
    c.beginPath();c.arc(x,y,r,-2.9,1);c.strokeStyle='#daefec';c.lineWidth=.9;c.stroke();
    if(u<.6){c.globalAlpha*=1-u/.6;oval(c,x,y+.4,r*.48,r*.53,'#ffaa64');}c.restore();
  }
}

function lakeShelf(c:Brush,t:number,power:number){
  // Parallel advancing crests level out on the shelf, breaking off at opposite ends.
  for(let j=0;j<(power>1?4:3);j++){
    const u=ramp(t,.025+j*.105,.64+j*.085), x=(u-.5)*8+j*1.5;
    const y=16+u*14-j*3.5, width=10+14*u-j*1.2;
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    thread(c,x-width,y-3,x-3,y+5,x+width,y+1,shade,2.3);
    thread(c,x-width,y-4,x-4,y+3.5,x+width-5,y+.6,'#c5e0dc',1.35);
    thread(c,x+width-2,y+.4,x+width,y,x+width+1,y-1,foam,.8);
    c.restore();
  }
}

const drawWater={pool:freshWater,soul:paleWater,tide:tidePool,depth:deepWater,shelf:lakeShelf};
export function paintWaterQuench(c:Brush,f:EffectVoiceFlash,t:number,art:QuenchArt){
  c.save();c.translate(f.pos.x,f.pos.y);
  const scale=Math.max(.72,Math.min(2.2,f.radius/14));c.scale(scale,scale);
  c.globalAlpha*=ramp(t,0,.13)*(1-ramp(t,.78,1));c.lineJoin='round';c.lineCap='round';
  const power=art.surge?1.45:1;
  // Short red-hot seams lose their cores as water reaches each contact point.
  for(const side of [-1,1]){
    const cool=ramp(t,side<0 ? .11 : .18,side<0 ? .43 : .53);
    c.save();c.globalAlpha*=(1-cool)*.95;
    const x=side*12;
    thread(c,x-side*4,4,x,1,x+side*4,3,'#a25847',2.8);
    thread(c,x-side*2,3.8,x,2,x+side*3,2.9,'#ffc78b',1.2);
    if(art.surge)steam(c,x,3,14,ramp(t,0,.57),side);
    c.restore();
  }
  drawWater[art.form](c,t,power);c.restore();
}
