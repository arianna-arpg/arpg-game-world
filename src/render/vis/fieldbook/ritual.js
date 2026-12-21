import { Curios } from './curios.js';
// Reveal the destination through the carved channels. The art stays at
// world size while sparks, potsherds and ash move across the transition.
export const Ritual=(()=>{
const {PI,sin,cos,min,max,pow}=Math,T=2*PI;
function change(c,from,to,u,paint){
 if(u>=1||from===to){paint(to);return}
 if(u<=0){paint(from);return}
 const ring=to.startsWith('ritual_sigil'),fire=to.startsWith('ritual_brazier');
 const out=/spent|cold/.test(to),dust=/buried|ready/.test(to),pure=to.endsWith('sanctified'),power=sin(PI*u);
 const color=pure?'#fff4b3':out?'#ee9472':dust?'#edb065':'#d995ff';
 const p=u*u*(3-2*u),x=0,y=ring?0:-12;
 const source=ring&&/[123]$/.test(to)?-PI/2+(+to.at(-1)-1)*T/3:-PI/2;
 const ax=ring?cos(source)*44:0,ay=ring?sin(source)*44:y;
 paint(from);
 c.save();c.translate(x,y);
 if(fire){
  const h=out?-61+p*102:33-p*104;
  c.beginPath();c.moveTo(-85,out?-85:85);
  for(let i=-85;i<=85;i+=2)c.lineTo(i,h+4*sin(i*.45+p*12)+2*cos(i*.29-p*23));
  c.lineTo(85,out?-85:85);c.closePath()
 }else{
  c.beginPath();c.arc(ax,ay-y,(ring?115:92)*p,0,T)
 }
 c.clip();c.translate(-x,-y);paint(to);c.restore();
 c.save();c.lineCap='round';c.globalAlpha=power;
 const glow=(X,Y,r,col)=>{
  const g=c.createRadialGradient(X,Y,0,X,Y,r);
  g.addColorStop(0,col+'ea');g.addColorStop(.35,col+'77');g.addColorStop(1,col+'00');
  c.fillStyle=g;c.fillRect(X-r,Y-r,2*r,2*r)
 };
 if(ring){
  const angle=source+(out?-1:1)*p*T;
  c.lineWidth=1.8;c.strokeStyle=color;
  c.beginPath();c.arc(0,0,46,angle-.84,angle);c.stroke();
  glow(46*cos(angle),46*sin(angle),11,color);
  c.beginPath();c.moveTo(0,0);c.lineTo(ax*p,ay*p);c.stroke();
  glow(ax*p,ay*p,11,color);glow(ax,ay,16,color)
 }else if(fire){
  glow(0,-19-17*p,23,color);
  for(let i=-2;i<3;i++){
   const X=5*i,Y=-16+sin(i*7+8*p)*4;
   c.fillStyle=out?'#776788bb':'#f9dfffcc';c.beginPath();c.moveTo(X-4,Y);
   c.quadraticCurveTo(X+6,Y-12,X+4*cos(i+p*13),Y-29*power);
   c.quadraticCurveTo(X+7,Y-5,X,Y+3);c.fill()
  }
 }else{
  glow(0,y,33,color);
  for(let j=0;j<4;j++)glow((j%2?1:-1)*29,(j<2?1:-1)*17-10,10,color);
  if(!out&&!dust)for(let j=0;j<10;j++){
   const a=T*j/10+p*(pure?.32:-2.2);
   c.strokeStyle=color;c.lineWidth=1.5;c.beginPath();c.moveTo(7*cos(a),y+6*sin(a));
   c.quadraticCurveTo(20*cos(a+.29),y+14*sin(a+.29),40*cos(a),y+24*sin(a));c.stroke()
  }
  if(out){
   c.strokeStyle='#411e32';c.lineWidth=2;
   c.beginPath();c.moveTo(-8,-14);
   for(const [j,X] of [3,-1,11,8,12].entries())if(p*6>j)c.lineTo(X,[-7,0,6,19,34][j]);
   c.stroke()
  }
 }
 for(let j=0;j<26;j++){
  const v=min(1,max(0,(u-j%7*.032)*1.3)),a=j*2.39996,l=12+(j%9)*4;
  const X=ring?ax+(12+6*v)*cos(a):fire?sin(a)*14+5*sin(v*6+j):l*(.38+.9*v)*cos(a);
  const Y=ring?ay+v*18*sin(a):fire?-12-v*43+sin(j)*6:y+sin(a)*l*.63-((out?26:10)*v)-(dust?10:4)*sin(PI*v);
  c.globalAlpha=power*sin(PI*v);c.fillStyle=j%3?color:'#fff9d7';
  if(dust){
   c.save();c.translate(X,Y);c.rotate(a+v*6);c.fillStyle=j%2?'#b66a36':'#efac60';
   c.beginPath();c.moveTo(-3,-3);c.lineTo(4,-1);c.lineTo(1,3);c.closePath();c.fill();c.strokeStyle='#673323';c.lineWidth=.8;c.stroke();c.restore()
  }else{c.beginPath();c.arc(X,Y,.6+j%4*.36,0,T);c.fill()}
 }
 c.restore()
}
const history=new WeakMap();
function world(c,d,now){
 let h=history.get(d);
 if(!h||h.current!==d.kind){
  h={from:h?.current||d.kind,current:d.kind,start:now};history.set(d,h)
 }
 c.save();c.translate(d.pos.x,d.pos.y);
 const k=d.radius/(d.kind.startsWith('ritual_sigil')?49:32);
 c.scale(k,k);change(c,h.from,h.current,(now-h.start)/.89,id=>Curios.draw(c,id,3,now*.71));c.restore()
}
return {change,world}
})();
