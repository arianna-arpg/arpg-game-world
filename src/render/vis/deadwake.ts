import type { CommandForm, TideForm, WakeArt } from '../../data/deadwakeArt';
import type { EffectVoiceFlash } from './effectVoice';

type C=CanvasRenderingContext2D;
type P=[number,number];
const shadow='#413b48', iron='#696471', bone='#d1c6a4', ivory='#f1e5c8', rust='#9c856b', silk='#8c799c';
function ease(x:number):number{const n=Math.min(1,Math.max(0,x));return n*n*(3-2*n);}
const at=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
function oval(c:C,x:number,y:number,rx:number,ry:number,ink:string,a=0):void{
  c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),a,0,Math.PI*2);c.fillStyle=ink;c.fill();
}
function line(c:C,a:P,b:P,ink:string,width:number):void{
  c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=ink;c.lineWidth=width;c.stroke();
}
function bend(c:C,a:P,k:P,b:P,ink:string,width:number):void{
  c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...k,...b);c.strokeStyle=ink;c.lineWidth=width;c.stroke();
}
function facet(c:C,points:P[],fill:string,rim=shadow):void{
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.closePath();c.fillStyle=fill;c.fill();c.lineWidth=.9;c.strokeStyle=rim;c.stroke();
}
function plate(c:C,x:number,y:number,s:number,lift:number):void{
  c.save();c.translate(x,y);c.scale(s,s);oval(c,0,2,7.5,2.5,'#514b47');
  const h=3+lift*8;
  facet(c,[[-6,1],[-5,-h+2],[-2,-h],[4,-h+1],[6,-h+4],[5,2]],'#8e9189');
  bend(c,[-4,-h+3],[0,-h+1],[4,-h+3],bone,1.05);
  line(c,[-1,-h+3],[-1,-1],'#686874',1.35);c.restore();
}
function rib(c:C,x:number,y:number,s:number,lift:number,side:number):void{
  c.save();c.translate(x,y);c.scale(s*side,s);
  const top=3+13*lift;
  bend(c,[0,2],[9,3-top*.42],[4,-top],shadow,4);
  bend(c,[0,1],[8,2-top*.42],[4,-top],bone,2.4);
  oval(c,0,1,2.5,1.6,rust);c.restore();
}
function shield(c:C,x:number,y:number,s:number,lift:number):void{
  c.save();c.translate(x,y);c.scale(s,s);const h=4+lift*10;
  line(c,[5,1],[5,-h-6],shadow,2.6);facet(c,[[3.5,-h-4],[5,-h-11],[6.5,-h-4]],bone);
  facet(c,[[-5,-h],[-1,-h-2],[4,-h],[3,0],[-1,4],[-5,0]],iron);
  line(c,[-1,-h],[-1,1],bone,1.35);oval(c,-1,-h*.45,1.8,1.8,'#b5a181');c.restore();
}
function piece(c:C,form:TideForm,x:number,y:number,s:number,rise:number):void{
  if(form==='file')plate(c,x,y,s,rise);
  else if(form==='pikes')shield(c,x,y,s,rise);
  else{rib(c,x-3*s,y,s,rise,-1);rib(c,x+3*s,y,s,rise,1);}
}
function column(c:C,f:EffectVoiceFlash,t:number,art:Extract<WakeArt,{kind:'wakeColumn'}>):void{
  const {form,beat}=art,dir=f.facing??0;
  const trace=beat==='bearing',small=beat==='track',count=trace?4:small?2:form==='surge'?8:6;
  for(let i=0;i<count;i++){
    const rank=trace?i:Math.floor(i/2),side=i%2?1:-1;
    const k=trace?at(t,rank*.027,.16+rank*.037):at(t,rank*.07,.45+rank*.09);
    if(k<.001)continue;
    const advance=trace?f.radius+8+i*9:small?-8+rank*6:-33+rank*24+k*5;
    const across=trace?side*3:side*(small?4:f.radius*.96+rank*(form==='surge'?3.3:2.3));
    const x=Math.cos(dir)*advance-Math.sin(dir)*across,y=Math.sin(dir)*advance+Math.cos(dir)*across;
    c.save();c.globalAlpha*=k;piece(c,form,x,y,trace?.75:small?.42:1.02,k);c.restore();
    if(!small&&!trace){oval(c,x+side*7*k,y+2,2.2,1,iron,-.2);}
  }
}
function mask(c:C,x:number,y:number,s:number,tilt:number,wail:number):void{
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(s,s);
  facet(c,[[-5,-5],[-2,-8],[3,-7],[5,-4],[4,2],[1,6],[-2,4],[-4,1]],bone);
  line(c,[-3,-2],[-1,-1],shadow,1.4);line(c,[1,-1],[3,-2],shadow,1.4);
  oval(c,.2,1.3,1.2,1+wail*1.5,shadow);c.restore();
}
function jaw(c:C,x:number,y:number,s:number,gape:number):void{
  c.save();c.translate(x,y);c.scale(s,s);
  for(const side of [-1,1]){
    bend(c,[side*12,-6],[side*10,4+gape],[side,6+gape],shadow,5.8);
    bend(c,[side*12,-6],[side*10,3+gape],[side,5+gape],bone,3.7);
    for(let i=0;i<3;i++){const x=side*(3+i*3),y=4+gape-i*1.5;
      facet(c,[[x-side*1.6,y],[x+side*1.5,y],[x+side*(i===2?2:0),y-4-i]],ivory,'#897960');}
  }c.restore();
}
function crook(c:C,x:number,y:number,s:number,turn:number):void{
  c.save();c.translate(x,y);c.rotate(turn);c.scale(s,s);
  line(c,[-1,10],[0,-12],shadow,4.4);line(c,[-1,10],[0,-12],rust,2.5);
  bend(c,[0,-11],[0,-21],[7,-16],bone,2.7);bend(c,[7,-16],[10,-12],[5,-11],bone,2);
  line(c,[5,-11],[6,-4],iron,1.1);
  facet(c,[[3,-4],[6,-6],[9,-3],[8,1],[5,2],[3,0]],silk);
  oval(c,6,-1.8,1.55,2.55,ivory);c.restore();
}
function token(c:C,form:CommandForm,x:number,y:number,s:number,t:number):void{
  if(form==='crook')crook(c,x,y,s,-.14+.06*Math.sin(t*5));
  else if(form==='jaw')jaw(c,x,y,s,1+2*Math.sin(t*4));
  else if(form==='choir'){for(let j=0;j<3;j++)mask(c,x+(j-1)*6*s,y+Math.abs(j-1)*2*s,s*.78,(j-1)*.18,t);}
  else shield(c,x,y,s,1);
}
function command(c:C,f:EffectVoiceFlash,t:number,art:Extract<WakeArt,{kind:'wakeCommand'}>):void{
  const {beat,form}=art,r=Math.min(29,Math.max(10,f.radius)),q=at(t,.07,.76);
  if(beat==='muster'){
    // Keep regalia upright while following the actual moving leader.
    const x=form==='jaw'?0:r+13,y=form==='jaw'?r+8:-r*.31;
    token(c,form,x,y+5*(1-q),form==='jaw'?1.45:1.10+.18*q,t);
    return;
  }
  // An unhorsed commander drops only its regalia. Routing a tide also
  // unthreads the column at the edge of the fight, outside the loot labels.
  c.save();c.translate(-r-13,9+q*5);c.rotate(-q*.87);
  token(c,form,0,0,1.03,t);c.restore();
  if(beat==='rout'){
    for(const side of [-1,1])for(let j=0;j<3;j++){
      const k=at(t,.12+j*.075,.55+j*.08),x=side*(r+6+j*7+k*4),y=5+j*1.6;
      c.save();c.translate(x,y);c.rotate(side*k*.95);
      line(c,[0,0],[0,-10+j],iron,2.8);
      facet(c,[[0,-10+j],[side*(6-2*k),-8+j],[side*(4+k*3),-4+j],[0,-6+j]],j%2?silk:'#9c8f9d');
      c.restore();
    }
  }
}
function vertebra(c:C,x:number,y:number,s:number,tilt:number):void{
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(s,s);
  facet(c,[[-5,1],[-7,-1],[-6,-3],[-3,-2],[-1,-4],[2,-4],[4,-2],[7,-3],[7,0],[4,2],[2,4],[-2,4]],bone);
  oval(c,0,0,1.8,1.25,'#645868');c.restore();
}
export function wakeArch(c:C,r:number,k:number):void{
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const a=.10+i*.245,x=side*Math.cos(a)*r*(.91+.12*k),y=-Math.sin(a)*r*.71*k+3*(1-k);
      vertebra(c,x,y,.72+.28*k,side*(a-.42));
    }
  }
}
function crown(c:C,x:number,y:number,s:number,fracture:number):void{
  c.save();c.translate(x,y);c.scale(s,s);
  for(const side of [-1,1]){
    c.save();c.translate(side*fracture*8,fracture*3);c.rotate(side*fracture*.47);
    facet(c,[[0,2],[side*10,1],[side*12,-8],[side*7,-3],[side*5,-10],[side*2,-4],[0,-7]],'#c5aa76','#61523e');
    line(c,[0,.4],[side*9,-.6],ivory,1.5);c.restore();
  }c.restore();
}
function hall(c:C,f:EffectVoiceFlash,t:number,beat:Extract<WakeArt,{kind:'wakeHall'}>['beat']):void{
  const q=at(t,.06,.82),dir=f.facing??0;
  if(beat==='ebb'){
    for(let i=0;i<7;i++){const n=at(t,i*.045,.55+i*.05),x=(i-3)*8;
      c.save();c.globalAlpha*=1-n*.88;rib(c,x,(i%2?2:-3)+3*n,.82,1-n,i%2?1:-1);c.restore();
      bend(c,[x-4,4],[x,2+n*2],[x+5+n*3,4],iron,1.1);}
  }else if(beat==='gateClose'||beat==='gateOpen'){
    const open=beat==='gateOpen',k=open?q:1-q,r=f.radius;
    wakeArch(c,r,k);
    if(!open){oval(c,0,3,r*.66*(1-q),2+q,'#62596c');}
  }else if(beat==='crumble'){
    // The gate folds back into the earth after the living have crossed.
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const n=at(t,.04+i*.047,.64+i*.05);
      const x=side*(18+i*2+n*(5+i)),y=2-i*(1-n)*4+Math.sin(n*Math.PI)*3;
      c.save();c.globalAlpha*=1-n*.58;vertebra(c,x,y,1-i*.065,side*(.2+n*(.6+i*.10)));c.restore();
      oval(c,x+side*3*n,5,1+n*2,.7+n*.4,rust);
    }
  }else if(beat==='throne'){
    const r=Math.min(29,Math.max(13,f.radius));
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const k=at(t,i*.055,.60+i*.055),x=side*(r+6+i*4),y=r*.58-i*3;
      rib(c,x,y,1.16+i*.20,k,side);}
    crown(c,0,-r-8-5*q,1.20,0);
  }else if(beat==='escape'){
    for(let i=0;i<5;i++){const k=at(t,i*.06,.41+i*.07);if(k<=.001)continue;
      const d=f.radius+9+i*9,x=Math.cos(dir)*d,y=Math.sin(dir)*d;
      c.save();c.globalAlpha*=k;vertebra(c,x,y,.45+i*.024,dir+Math.PI/2);c.restore();}
  }else{
    // The crown tumbles out of the corpse pile before its halves part.
    const fall=at(t,.03,.54),split=at(t,.27,.76);
    const x=-f.radius*.75-(26+f.radius*.40)*fall,y=2+fall*11-Math.sin(fall*Math.PI)*14;
    c.save();c.translate(x,y);c.rotate(-.38*fall);crown(c,0,0,1.36,split);c.restore();
    if(split>0)for(const side of [-1,1]){
      const dx=x+side*(9+15*split),dy=y-3+split*3;
      facet(c,[[dx-1,dy-4],[dx+2,dy-2],[dx,dy+2]],'#ddbf7d');
    }
    if(beat==='purge')for(const side of [-1,1])for(let i=0;i<4;i++){
      const k=at(t,.1+i*.05,.62+i*.06),x=side*(f.radius+i*6+k*5),y=7+(i%2)*3;
      vertebra(c,x,y-Math.sin(Math.PI*k)*7,.68+i*.06,side*(.2+k*.85));}
  }
}
export function paintWake(c:C,f:EffectVoiceFlash,t:number,art:WakeArt):void{
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  c.globalAlpha*=at(t,0,.11)*(1-at(t,.72,1));
  if(art.kind==='wakeColumn')column(c,f,t,art);
  else if(art.kind==='wakeCommand')command(c,f,t,art);
  else hall(c,f,t,art.beat);
  c.restore();
}
