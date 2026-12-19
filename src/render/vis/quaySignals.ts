import { quayTally, type HarborWave, type QuayInstrument, type QuayMoment } from '../../data/quaySignals';
import type { EffectVoiceFlash } from './effectVoice';

type Ink=CanvasRenderingContext2D;
const iron='#3d423d',wood='#81583b',rope='#c2a379',brass='#ceab68',sea='#538c87';
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
function smooth(x:number){const t=clamp(x);return t*t*(3-2*t);}
function oval(c:Ink,x:number,y:number,w:number,h:number,color:string,turn=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,turn,0,Math.PI*2);c.fill();
}
function shape(c:Ink,points:number[],fill:string,rim=iron){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();c.fillStyle=fill;c.fill();c.lineWidth=1.05;c.strokeStyle=rim;c.stroke();
}
function stroke(c:Ink,points:number[],color:string,width:number){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function timber(c:Ink,x:number,y:number,xx:number,yy:number,width:number){
  stroke(c,[x,y,xx,yy],iron,width+1.6);stroke(c,[x,y,xx,yy],wood,width);
  stroke(c,[x-.65,y,xx-.65,yy],'#b18b58',.95);
}
function frame(c:Ink,kit:QuayInstrument){
  oval(c,1.5,9,14,4,'rgba(32,28,25,.42)');
  if(kit==='lantern'){
    timber(c,-5,8,-5,-12,5);timber(c,-11,9,-5,3,2.4);timber(c,-4,3,5,8,2.4);
    timber(c,-7,-12,6,-12,3);stroke(c,[-4,-5,-.5,-12],iron,1.5);
    stroke(c,[-7,4,-2,4,-7,5.8,-2,5.8],rope,1);
  }else if(kit==='bell'){
    for(const x of [-11,11]){timber(c,x+Math.sign(x)*2,8,x*.81,-11,3.8);oval(c,x+Math.sign(x)*2,9,3.4,1.6,'#676c60');}
    timber(c,-11,-11,11,-11,3.6);stroke(c,[-10,-6,-6,-11,6,-11,10,-6],brass,1.2);
  }else{
    timber(c,0,7,0,-17,3.8);timber(c,-14,-11,14,-11,2.6);timber(c,-8,8,8,8,3.6);
    stroke(c,[-11,-10,0,-16,11,-10],rope,1);stroke(c,[-10,8,0,-6,10,8],rope,1);
    oval(c,0,-17.5,2.3,2.1,brass);
  }
}
function lantern(c:Ink,heat:number,swing:number,stage:number){
  c.save();c.translate(5,-11);c.rotate(swing);
  stroke(c,[0,0,0,2],iron,1.4);
  const y=3+stage;
  shape(c,[-4,y+2,-3,y,3,y,4,y+2,3.8,y+10,-3.8,y+10], '#766543');
  shape(c,[-3.5,y+2.3,3.5,y+2.3,2.8,y+8.6,-2.8,y+8.6],heat>.04?'#ba7038':'#626c65');
  if(heat>0){
    c.save();c.globalAlpha*=heat;
    const glow=c.createRadialGradient(0,y+5.5,.4,0,y+5.5,9);
    glow.addColorStop(0,'#ffd879');glow.addColorStop(1,'rgba(244,151,60,0)');
    oval(c,0,y+5.5,9,8,'rgba(227,146,59,.09)');c.fillStyle=glow;c.fillRect(-9,y-3.5,18,18);
    shape(c,[-1.8,y+6.8,-.8,y+4.4,.5,y+2.5,1.5,y+6.6,.5,y+8,-.8,y+8],'#fff0ad','#efad58');c.restore();
  }
  for(const s of [-1,1]){
    const edge=s*(3.2+3.8*heat);
    shape(c,[s*3.3,y+2,edge,y+2.6,edge,y+8.8,s*3.1,y+8.4],'#867a58');
    stroke(c,[s*3.3,y+2.2,edge,y+2.6],brass,.85);
  }
  stroke(c,[-4,y+9.7,4,y+9.7],iron,1.8);
  c.restore();
}
function bell(c:Ink,swing:number,ropePull:number){
  c.save();c.translate(0,-10);c.rotate(swing);
  stroke(c,[0,0,0,2],brass,2.2);
  c.beginPath();c.moveTo(-2,.9);c.bezierCurveTo(-7,2,-4.5,8.5,-8,10.4);c.quadraticCurveTo(0,14,8,10.4);
  c.bezierCurveTo(4.4,7.7,6.5,2,2,.9);c.closePath();c.fillStyle='#a68b58';c.fill();c.strokeStyle=iron;c.lineWidth=1;c.stroke();
  stroke(c,[-4.4,5,-4.6,8,-6,9.7],'#debd7e',1.5);
  oval(c,0,10.6,7.6,1.9,'#555e50');stroke(c,[-6.8,10.2,-3,10.9,3,10.9,7,10.1],brass,.9);
  const clapper=Math.sin(swing)*-4;oval(c,clapper,11.6,1.55,1.5,'#d4bc87');
  stroke(c,[5,2,7.5,3.5,8,10,9+ropePull*2,15+ropePull*3],rope,1.05);c.restore();
}
function flag(c:Ink,x:number,y:number,s:number,lift:number,wind:number,color:string,swallow:boolean){
  stroke(c,[x,-10.3,x,y+5],rope,.85);
  c.save();c.translate(x,y);c.scale(s,1);
  const width=3+8.8*lift,hem=6+2.2*(1-lift),tip=wind*.92,belly=1.1+wind*.28;
  c.beginPath();c.moveTo(0,0);
  c.bezierCurveTo(width*.31,-belly,width*.68,belly,width,tip-.6);
  if(swallow){c.lineTo(width-3.6,hem*.48+tip);c.lineTo(width+.6,hem+tip);}
  else c.lineTo(width-.8,hem+tip);
  c.bezierCurveTo(width*.68,hem+belly,width*.31,hem-belly,0,hem);c.closePath();
  c.fillStyle=color;c.fill();c.strokeStyle='#514937';c.lineWidth=.9;c.stroke();
  c.save();c.clip();
  stroke(c,[width*.19,-1,width*.54,hem+2],swallow?'#f0cf8b':'#d1dfc0',2);
  c.beginPath();c.moveTo(1,1.2);c.bezierCurveTo(width*.4,-belly+.8,width*.64,belly+1,width-1,tip+.6);
  c.strokeStyle=swallow?'#e8b47c':'#a6d3c3';c.lineWidth=.9;c.stroke();
  c.restore();c.restore();
}
function gear(c:Ink,kit:QuayInstrument,level:number,movement:number,elapsed:number){
  if(kit==='lantern'){lantern(c,.17+.83*level,movement*.24,(1-level)*2);return;}
  if(kit==='bell'){
    stroke(c,[0,-10,0,-10+4*(1-level)],rope,1.1);
    c.save();c.translate(0,4*(1-level));bell(c,movement*.83,level);c.restore();return;
  }
  const drift=movement*3.6+Math.sin(elapsed*5)*.65*level;
  flag(c,-10,-4-level*6,-1,level,drift,'#ab5e45',true);
  flag(c,10,-3-level*6,1,level,drift*.72,sea,false);
}
export function paintQuayBody(c:Ink,r:number,kit:QuayInstrument,settled:boolean,wave:HarborWave){
  c.save();c.scale(r/18,r/18);c.lineCap='round';c.lineJoin='round';
  frame(c,kit);if(settled){gear(c,kit,1,0,0);ordinal(c,kit,wave,1);}c.restore();
}
function ordinal(c:Ink,kit:QuayInstrument,w:HarborWave,t:number){
  const {current:lit,total:slots}=quayTally(w.current,w.total);
  c.save();c.globalAlpha*=smooth(t/.24);
  const y=kit==='flags'?4:8.5,step=Math.min(4.3,24/slots),x=-step*(slots-1)/2;
  stroke(c,[x-2,y,x+step*(slots-1)+2,y],iron,3.2);
  for(let i=0;i<slots;i++)oval(c,x+i*step,y,1.38,1.2,i<lit?'#f3d793':'#7d8073');c.restore();
}
function broke(c:Ink,kit:QuayInstrument,t:number,elapsed:number){
  const drop=smooth(t/.59),kick=Math.sin(Math.PI*drop);
  c.globalAlpha*=smooth((1-t)/.31);
  for(const side of [-1,1]){
    c.save();c.translate(side*drop*6,drop*2-kick*3);c.rotate(side*drop*(kit==='flags'?.8:.61));
    c.beginPath();c.rect(side<0?-30:0,-24,30,48);c.clip();frame(c,kit);c.restore();
  }
  c.save();c.translate(5*drop,14*drop-5*kick);c.rotate(drop*(kit==='bell'?.96:-.49));
  if(kit==='lantern')lantern(c,1-drop,0,0);else if(kit==='bell')bell(c,0,0);else gear(c,kit,1-drop,.4*kick,elapsed);
  c.restore();
  for(let i=0;i<5;i++){
    const f=clamp((t-.08-i*.024)/.63);
    if(!f)continue;
    const x=(i%2?1:-1)*(4+i*2.5)*f,y=3+8*f-Math.sin(f*Math.PI)*(4+i);
    if(kit==='lantern')oval(c,x,y,1.6,.8,'#c2dbcd',i+f);
    else stroke(c,[x-1,y,x+1.4,y-1],kit==='bell'?brass:rope,1.2);
  }
}
/** A distant defender reads the failed signal from the actual bearing of the ward. */
function distantSignal(c:Ink,kit:QuayInstrument,t:number,facing:number){
  c.rotate(facing);const approach=1-smooth(t/.68);
  c.translate(13*approach,0);c.globalAlpha*=smooth(t/.16)*smooth((1-t)/.31);
  if(kit==='flags'){
    const fold=Math.sin(t*11)*2;
    shape(c,[-8,0,-1,-3,5,-2,10,-5,8,0,2,2,-3,2+fold],'#ae6850');
    stroke(c,[-6,0,-1,-1,5,-1,9,-4],'#edce97',.9);
    shape(c,[1,4,5,2,11,2+fold,7,4,4,5],'#60988c');
  }else if(kit==='bell'){
    // Uneven, interrupted sound fronts travel in from the fallen bell.
    for(let i=0;i<3;i++){
      const u=clamp((t-i*.09)/.72);if(!u||u>=1)continue;c.save();c.globalAlpha*=Math.sin(Math.PI*u);
      const x=9-17*u;c.beginPath();c.moveTo(x,-4-3*u);c.quadraticCurveTo(x-5,0,x,4+3*u);
      c.strokeStyle=i%2?'#9ca89a':'#e1ba78';c.lineWidth=1.2;c.stroke();c.restore();
    }
  }else{
    for(let i=0;i<5;i++){
      const u=clamp((t-i*.052)/.66);if(!u||u>=1)continue;
      const x=11-18*u+i*.45,y=Math.sin(i*1.8+u*3)*(1.4+3*u);
      c.save();c.globalAlpha*=Math.sin(Math.PI*u);stroke(c,[x+2.6,y-.6,x,y],i<2?'#f2b958':'#a39c8b',1.55);c.restore();
    }
    stroke(c,[4,-2,3.1,.6,2.2,1.2],rope,1.55);
  }
}
export function paintQuay(c:Ink,f:EffectVoiceFlash,t:number,art:QuayMoment){
  c.save();c.translate(f.pos.x,f.pos.y);c.scale(f.radius/18,f.radius/18);c.lineJoin='round';c.lineCap='round';
  const elapsed=f.maxLife*t;
  if(art.beat==='bearing'){distantSignal(c,art.instrument,t,f.facing??0);c.restore();return;}
  if(art.beat==='break'){broke(c,art.instrument,t,elapsed);c.restore();return;}
  const phase=art.beat;
  if(phase==='arm'){
    const raise=smooth(elapsed/.68);
    c.globalAlpha*=smooth(elapsed/.23);
    c.translate(0,8*(1-raise));c.scale(1,.45+.55*raise);
    frame(c,art.instrument);
  }
  let level=1,swing=0;
  if(phase==='wave'){
    const impulse=Math.sin(elapsed*10.6)*Math.exp(-2.05*elapsed)*smooth(elapsed/.08);
    swing=2.1*impulse;level=1-.45*Math.abs(impulse);
  }else{
    const calm=phase==='ebb'?smooth(elapsed/.58):1;
    level=1-calm*(1-smooth(t));
    swing=Math.sin(elapsed*4.9)*(.23*(1-t)+.83*Math.exp(-2*elapsed))*calm;
  }
  gear(c,art.instrument,level,swing,elapsed);
  if(f.harborWave&&phase!=='arm')ordinal(c,art.instrument,f.harborWave,elapsed);
  c.restore();
}
