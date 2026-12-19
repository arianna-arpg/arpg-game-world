import { CONVOY_LOADS,type ConvoyArt,type ConvoyLoad,type RoadCover } from '../../data/convoyArt';
import type { EffectVoiceFlash } from './effectVoice';

type Brush=CanvasRenderingContext2D;
const tau=Math.PI*2, edge='#362d27', timber='#876340', gold='#d5b47a', steel='#999b8d';
function ease(t:number):number {const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,a:number,ink:string):void {
  c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fillStyle=ink;c.fill();
}
function patch(c:Brush,p:number[],ink:string,rim=edge):void {
  c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();c.fillStyle=ink;c.fill();c.strokeStyle=rim;c.lineWidth=1;c.stroke();
}
function line(c:Brush,p:number[],ink:string,width=1.3):void {
  c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.strokeStyle=ink;c.lineWidth=width;c.stroke();
}
function strap(c:Brush,x:number,y:number):void {
  c.fillStyle='#614833';c.fillRect(x-1.5,y-7,3,14);
  c.strokeStyle=gold;c.lineWidth=.95;c.strokeRect(x-2,y-1,4,3);
}
function keg(c:Brush,x:number,y:number,r:number):void{
  c.save();c.translate(x,y);oval(c,1,1,r,r*.85,.1,edge);oval(c,0,-.7,r-.4,r*.83,.1,'#bb8b57');
  for(const side of [-1,1])line(c,[-r*.69,side*r*.34,r*.65,side*r*.34+.3],'#76563c',.9);
  c.strokeStyle='#615e51';c.lineWidth=1.55;c.beginPath();c.ellipse(0,-.7,r*.78,r*.66,.1,0,tau);c.stroke();
  oval(c,r*.22,-r*.23,1.2,1,0,'#574335');c.restore();
}
function roll(c:Brush,x:number,y:number,rot:number):void {
  c.save();c.translate(x,y);c.rotate(rot);patch(c,[-6,-2.9,4,-2.9,6,-1.8,6,2,4,3,-6,2.7],'#d5cbae');
  oval(c,-5.8,0,2.15,2.8,0,'#a9a18d');oval(c,-6,0,.8,1.3,0,'#696756');
  line(c,[.7,-2.8,.4,2.9],'#637677',1.65);c.restore();
}
function silk(c:Brush,x:number,y:number,angle:number,reach:number,wave:number):void {
  c.save();c.translate(x,y);c.rotate(angle);
  line(c,[-10,0,13,0],'#523c2d',2.8);line(c,[-10,-.45,12,-.45],gold,.95);
  patch(c,[9,-.2,5,3,-reach,4+wave,-reach+3,1+wave,-reach-2,-1+wave,3,-3],'#a74746','#673536');
  line(c,[6,-1,-reach+2,-.3+wave],'#e4bd7c',1.3);patch(c,[12,-1.7,16,0,12,1.4],'#e2c99a');
  c.restore();
}
function cloth(c:Brush,load:ConvoyLoad,x:number,y:number):void {
  const p=CONVOY_LOADS[load];c.save();c.translate(x,y);
  patch(c,[-9,-6,-4,-8,8,-6,10,1,7,6,-6,7,-10,3],p.fold);
  patch(c,[-8,-5,-3,-7,7,-5,8,1,4,5,-6,5],p.cloth,p.fold);
  line(c,[-6,-3,-3,-5,4,-4],p.hem,1.2);line(c,[4,2,1,4,-4,4],p.fold);
  if(load==='relief'){line(c,[-4,0,4,0],p.hem,2.7);line(c,[0,-3.4,0,3],p.hem,2.7);}
  else{strap(c,-4,0);strap(c,4,0);}
  c.restore();
}
function cargo(c:Brush,load:ConvoyLoad,spill:number,t:number):void{
  const jump=Math.sin(Math.PI*spill),side=12*spill;
  c.save();c.translate(-spill*11,-side-jump*4);c.rotate(-spill*.55);
  if(load==='colors')silk(c,-1,-4,-.2,13+spill*4,Math.sin(t*5)*spill*2);
  else if(load==='relief'){roll(c,-5,-5,-.15);roll(c,4,-5,-.06);}
  else keg(c,-6,-3,6.1);
  c.restore();c.save();c.translate(spill*9,side*1.2-jump*3);c.rotate(spill*.45);
  if(load==='colors'){silk(c,0,4,.22,12+spill*5,1.6*spill);strap(c,3,0);}
  else if(load==='relief'){cloth(c,load,-3,2);keg(c,8,3,4.2);}
  else{cloth(c,load,5,2);keg(c,-7,5,4.3);}
  c.restore();
}
function wheel(c:Brush,x:number,y:number,turn:number,loose:number):void{
  c.save();c.translate(x,y);c.rotate(loose);oval(c,.5,1,8.7,3.1,0,edge);oval(c,0,0,8.4,2.8,0,'#6e7269');
  oval(c,0,-.25,6.8,1.75,0,'#a58154');
  for(let j=-1;j<=1;j++){const xx=5.3*Math.sin(turn+j*1.6);line(c,[xx,-1.9,xx+.5,1.4],'#49463b',1);}
  oval(c,0,0,1.55,1.4,0,'#d8c59e');c.restore();
}
/** The same chassis and load used by the living cart carry through its last rendered frame. */
function wagon(c:Brush,load:ConvoyLoad,split=0,turn=0):void {
  for(const side of [-1,1]){
    line(c,[3,side*6,21+split*3,side*(6+split*5)],edge,3.6);
    line(c,[4,side*6,21+split*3,side*(6+split*5)],'#bd9564',1.9);
    c.save();c.translate(-split*4,side*split*3);c.rotate(side*split*.24);
    patch(c,[-15,side,13,side,13,side*9,-14,side*9],timber);
    for(let j=0;j<3;j++)line(c,[-13,side*(1.7+j*2.5),11,side*(2+j*2.5)],j%2?'#674831':'#aa8153',.9);
    c.restore();
    for(const axle of [-8,8])wheel(c,axle+split*(axle>0?10:-7),side*(10.9+split*(axle>0?10:6)),turn+axle,side*split*(axle>0?.84:.38));
    line(c,[-15,side*(8+split*4),12,side*(8+split*4)],'#503b2b',2.7);
    line(c,[-15,side*(8+split*4)-.5,12,side*(8+split*4)-.5],'#c69c67',1.15);
  }
  cargo(c,load,split,turn);
}
function chock(c:Brush,side:number,lift:number):void {
  c.save();c.translate(-14-7*lift,side*(11.5+4*lift));c.rotate(side*.38*lift);
  patch(c,[-4,-2,1,-3,5,1,3,3,-4,2],'#a57945');line(c,[-2,-2,2,1],gold,1);
  c.beginPath();c.moveTo(-3,0);c.bezierCurveTo(-7,side*(1+4*lift),-6,side*(4+6*lift),-2,side*(3+5*lift));
  c.strokeStyle='#b9a47c';c.lineWidth=1.15;c.stroke();c.restore();
}
export function paintConvoyBody(c:Brush,r:number,load:ConvoyLoad,waiting:boolean):void {
  c.save();c.scale(r/15,r/15);c.lineJoin='round';c.lineCap='round';
  if(waiting){chock(c,-1,0);chock(c,1,0);}wagon(c,load);c.restore();
}
function dust(c:Brush,x:number,y:number,u:number,side:number):void {
  c.save();c.globalAlpha*=.48*ease(u/.18)*ease((1-u)/.45);
  for(let i=0;i<4;i++){
    const k=(i+1)/4;oval(c,x-side*u*(5+i*3),y+k*(side*3-u*4),2+i*.53+u*2,1.25+i*.44,-side*.2,i%2?'#b9a185':'#8c7b6c');
  }
  c.restore();
}
function dockets(c:Brush,open:number,load:ConvoyLoad):void {
  const p=CONVOY_LOADS[load];c.save();c.translate(-7,4);
  patch(c,[0,-2,4,-2,5,1+6*open,1,2+6*open],'#ded0a9','#806d50');
  if(open>.1){line(c,[1,0,3.6,.4],'#776048',.9);oval(c,2.9,3.7*open,1.6,1.4,0,p.fold);}
  else line(c,[.4,-1.5,4,1],p.fold,1.3);c.restore();
}
/** Cover physically opens at the ambusher. Local +X points to the threatened cart. */
function roadCover(c:Brush,kind:RoadCover,t:number):void {
  const open=ease((t-.05)/.44),rise=Math.sin(Math.PI*open);
  c.globalAlpha*=ease(t/.095)*ease((1-t)/.4);
  if(kind==='cutthroat'||kind==='brush'){
    for(const side of [-1,1]){
      c.save();c.translate(-4,side*(6+open*9));c.rotate(side*(.16+open*.77));
      for(let j=0;j<7;j++){const x=-13+j*4;line(c,[x-2,3,x,1,x+7,-4-(j%3)],j%2?'#a99b6a':'#6d7551',2.0);}
      line(c,[-11,2,-3,.5,8,-1],'#836d4b',1.7);c.restore();
    }
    if(kind==='cutthroat'){c.save();c.translate(0,8+open*4);c.rotate(-.55+open*.7);
      patch(c,[-5,1,4,0,12,-3,8,1,2,3,-5,3],'#c7c7b0');line(c,[-11,3,-5,2],'#674735',3);c.restore();}
  }else if(kind==='bruiser'){
    for(let j=0;j<3;j++){
      c.save();c.translate(-5+j*4,(j-1)*(6+12*open)-rise*3);c.rotate((j-1)*(.24+.66*open));
      patch(c,[-12,-2,7,-3,14,-.5,8,2,-12,2],'#9a7550');
      line(c,[-10,-1,8,-1.3],'#ccb38b',.95);oval(c,-5,.3,1,1,0,'#40423b');c.restore();
    }dust(c,-3,11,t,1);
  }else if(kind==='fusilier'){
    c.save();c.translate(1,8);c.rotate(-.22);
    patch(c,[-8,-4,-2,-5,1,-2,0,3,-6,5,-9,2],'#6e5140');
    for(const s of [-1,1]){
      const y=s*(2+7*open),x=-9-4*open;
      line(c,[7,0,x,y],edge,4);line(c,[7,0,x,y],'#b68c5c',2.4);
      line(c,[x+2,y-s*.6,x,y],steel,2.7);
    }
    patch(c,[5,-4,8,-6,7,-2,12,-2,14,-5,14,0,9,2,5,0],steel);
    oval(c,6,0,1.5,1.4,0,gold);c.restore();
  }else if(kind==='grenadier'){
    c.save();c.translate(-4*open,11+2*open);c.rotate(.48*open);oval(c,-5,1,4.1,1.6,0,'#c29a78');c.restore();
    oval(c,-5,10,6.2,4.9,-.3,'#5b4237');oval(c,-6,8.5,5.1,4.2,-.4,'#ba8058');oval(c,-4,6,2.7,1.7,0,'#453c35');
    line(c,[-4,7,-6,9,-4,11,-5,13],'#66503f',1);
    for(let j=0;j<5;j++){const u=(t*1.65+j*.18)%1;c.save();c.globalAlpha*=Math.sin(u*Math.PI)*.7;
      oval(c,-4-u*23,5-u*15+Math.sin(u*6+j)*2,3+u*7,2+u*4,-.22,j%2?'#cfbfb0':'#887c73');c.restore();}
  }else{
    c.save();c.translate(-4,12);patch(c,[-6,-3,0,-5,6,-2,5,3,-5,4],'#775743');
    const x=5+open*13,y=-open*4;c.beginPath();c.moveTo(-1,1);c.bezierCurveTo(3,7,x-5,-3,x,y);
    c.strokeStyle='#cec59c';c.lineWidth=1.8;c.stroke();oval(c,x,y,2.5,2,0,'#a6442e');oval(c,x+.5,y-.3,1.1,1,0,'#ffcd7b');
    line(c,[x,y-2,x+2,y-4-open*2,x+1,y-7-open*4],'#b1aba1',.9);c.restore();
  }
}
export function paintConvoy(c:Brush,f:EffectVoiceFlash,t:number,art:ConvoyArt):void {
  c.save();c.translate(f.pos.x,f.pos.y);const facing=f.facing??0;c.rotate(facing);
  c.lineCap='round';c.lineJoin='round';
  const scale=f.radius/15;c.scale(scale,scale);
  if(art.kind==='roadCover'){roadCover(c,art.cover,t);c.restore();return;}
  const {load,beat}=art;
  if(beat==='depart'){
    c.globalAlpha*=ease((1-t)/.37);
    for(const s of [-1,1]){
      chock(c,s,ease(t/.43));dust(c,-12,s*11,t,s);
    }
  }else if(beat==='wreck'){
    const split=ease((t-.03)/.57);c.globalAlpha*=ease((1-t)/.31);
    c.save();c.translate(0,Math.sin(Math.PI*split)*1.7);wagon(c,load,split,split*3);c.restore();
    for(const s of [-1,1])dust(c,-4,s*12,t,s);
  }else if(beat==='lossBearing'){
    const pull=ease(t/.48);c.globalAlpha*=ease(t/.13)*ease((1-t)/.34);
    if(load==='colors')silk(c,1,-1,-.24,13,2*pull);
    else if(load==='relief'){roll(c,2,-2,-.19);roll(c,0,3,.07);}
    else keg(c,2,0,6);
    for(const s of [-1,1]){line(c,[1,s*2,-6,s*(2+7*pull),-13,s*(3+7*pull)],'#6a4c38',2.6);
      line(c,[-13,s*(3+7*pull),-16,s*(4+8*pull)],gold,.9);}
  }else{
    const target=f.convoyCrossing??f.pos,dx=target.x-f.pos.x,dy=target.y-f.pos.y;
    const travel=ease(t/.84),x=(Math.cos(facing)*dx+Math.sin(facing)*dy)/scale,y=(-Math.sin(facing)*dx+Math.cos(facing)*dy)/scale;
    const turn=Math.hypot(dx,dy)>1?Math.atan2(y,x):0;
    c.globalAlpha*=ease((1-t)/.29);
    c.translate(x*travel,y*travel);c.rotate(turn*ease(t/.34));
    const shrink=1-.23*ease((t-.56)/.42);c.scale(shrink,shrink);wagon(c,load,0,t*11);
    dockets(c,beat==='deliver'?Math.sin(Math.PI*ease(t/.87)):0,load);
  }
  c.restore();
}
