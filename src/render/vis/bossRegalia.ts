import type { RegaliaKind } from '../../data/bossRegalia';

type Brush = CanvasRenderingContext2D;
type Painting = (c:Brush,t:number,facing:number,opening:number)=>void;
const geometry = new Map<string,Path2D>();
function path(d:string):Path2D {
  let p=geometry.get(d);
  if(!p){p=new Path2D(d);geometry.set(d,p);}
  return p;
}
function plate(c:Brush,d:string,fill:string,edge='#423733',width=1){
  const p=path(d);c.fillStyle=fill;c.fill(p);c.strokeStyle=edge;c.lineWidth=width;c.stroke(p);
}
function ink(c:Brush,d:string,color:string,width:number){
  c.strokeStyle=color;c.lineWidth=width;c.stroke(path(d));
}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,color:string){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
function sparks(c:Brush,t:number,x:number,y:number,reach:number,color:string,count:number){
  for(let i=0;i<count;i++){
    const u=(t*.93+i*.381)%1,wind=Math.sin(u*3+i*2.1)*3.2;
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    oval(c,x+wind+u*(i%2?3:-3),y-u*reach,1.05,1.65,color);c.restore();
  }
}
function tongue(c:Brush,x:number,y:number,w:number,h:number,bend:number,color:string){
  c.fillStyle=color;c.beginPath();c.moveTo(x-w,y);
  c.bezierCurveTo(x-w*1.6,y-h*.32,x+bend+w*.34,y-h*.56,x+bend,y-h);
  c.bezierCurveTo(x+bend+w*1.5,y-h*.59,x+w*1.35,y-h*.35,x+w,y);
  c.quadraticCurveTo(x,y+w*.65,x-w,y);c.fill();
}

const wickCrown:Painting=(c,t)=>{
  // Common roots, independent curl and length; the outline of the face stays readable.
  for(let i=0;i<5;i++){
    const x=(i-2)*3.9,y=-.9-Math.cos(i-2)*1.3,phase=t*5.1+i*1.89;
    const h=13+8*Math.cos((i-2)*.57)+2.9*Math.sin(phase*.84),b=3.8*Math.sin(phase);
    tongue(c,x,y,4.3,h,b,'#d24926');tongue(c,x,y,3.4,h*.87,b*.86,'#ffac41');
    tongue(c,x,y,2.2,h*.67,b*.64,'#fff2b0');
  }
  plate(c,'M-9 -4 Q-7 -9 -3 -8 L0 -6 4 -8 Q10 -8 10 -1 L8 5 4 9 1 8 -2 10 -6 7 -9 4Z','#71381f','#482e21');
  plate(c,'M-7 -2 L-2 0 -3 3 -7 2Z M2 0 L8 -3 7 2 3 3Z','#ffe699','#d86b2c',.65);
  ink(c,'M-6 5 L-3 6 -1 5 1 7 4 5 6 5','#ffb34d',1.35);
  for(const side of [-1,1]){
    const curl=side*(2.8+Math.sin(t*4.1+side));
    tongue(c,side*8,3,2.2,8.5+1.7*Math.sin(t*5.2+side),curl,'#ffae4d');
    tongue(c,side*8,3,1.1,5.4,curl*.76,'#fff0a3');
  }
  ink(c,'M-4 5 l.5 1.7 M-.1 5.4 l.3 2 M3.9 5 l-.3 1.6','#ffe4a1',.9);
  sparks(c,t,0,-14,15,'#ffe1a0',4);
};
const calderaMantle:Painting=(c,t,facing)=>{
  // Two banks of fused slag taper into the existing shoulder drape. The broken rim
  // leaves the forward edge open so that the robe and the crater share a silhouette.
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    plate(c,'M-15 3 Q-13 6 -16 10 L-8 7 -4 8 2 13 7 14 3 9 10 11 6 6 1 3Z','#794831','#623b2b',.65);
    plate(c,'M-14 6 L-11 2 -7 1 0 4 5 9 1 8 -5 5 -9 5Z','#55403a','#51392d',.6);
    ink(c,'M-12 6 L-8 3 -4 4 M0 6 L3 8','#bd7950',1.05);
    ink(c,'M-7 3 Q-4 2 -1 5 L3 6 6 9 10 10','#cf6133',1.55);
    ink(c,'M-5 3 L-2 4 0 5','#ffc074',.79);
    c.restore();
  }
  plate(c,'M-12 0 Q-12 -5 -6 -6 Q-1 -6 3 -2 Q3 2 -1 4 Q-8 7 -12 2Z','#362c2c','#654132',.8);
  plate(c,'M-12 -2 L-10 -6 -6 -7 -2 -5 -6 -4 -9 -2Z','#89624d','#573e34',.68);
  plate(c,'M-13 1 L-10 3 -6 4 -2 2 2 0 0 4 -5 6 -11 5Z','#6d4c3d','#503b32',.65);
  const pool='M-10 -.4 Q-10 -3 -6 -3.1 L-2 -2.5 .5 -.7 -2 .8 -4 1 -5 2.4 -8 2Z';
  c.fillStyle='#ed853e';c.fill(path(pool));
  c.save();c.globalAlpha*=.73+.17*Math.sin(t*2.8);
  ink(c,'M-8 -.4 Q-6 -2 -4 -.7 L-2 -.7','#ffdc78',1.55);c.restore();
  ink(c,'M-12 2 L-9 4 -6 4 M-10 -5 L-6 -6','#bc8662',1.05);
  // Rock stays in the turning coat. Free cinders and a thin plume rise from the vent.
  c.save();c.translate(-6,-1);c.rotate(-facing);
  for(let i=0;i<3;i++){
    const u=(t*.48+i/3)%1;
    c.save();c.globalAlpha*=.34*Math.sin(Math.PI*u);
    oval(c,-u*2+Math.sin(i+u*3),-1-u*14,1.45+2.3*u,1.4+2.1*u,'#d4bba7');c.restore();
  }
  sparks(c,t,0,-1,12,'#ffca6f',2);c.restore();
};
const summerBough:Painting=(c,t)=>{
  ink(c,'M-13 6 Q-3 5 0 -3 Q4 -10 13 -12 M0 -2 Q-7 -5 -11 -11','#624b33',3);
  for(const [x,y,a] of [[-8,-6,-.6],[-2,-2,.3],[5,-9,-.28],[11,-11,.63],[0,-6,1.1]]){
    c.save();c.translate(x,y);c.rotate(a+.05*Math.sin(t*2+x));
    plate(c,'M0 0 Q-10 1 -10 -8 Q-2 -9 0 0Z','#77a64b','#3a5f40');
    ink(c,'M-1 -1 Q-5 -4 -8 -6','#b1cf79',.8);c.restore();
  }
  for(const [x,y] of [[-8,-10],[6,-12],[1,-5]]){
    for(let j=0;j<5;j++)oval(c,x+Math.cos(j*1.257)*2.1,y+Math.sin(j*1.257)*2.1,1.7,1.5,'#fff0c0');
    oval(c,x,y,1.45,1.45,'#cc8e3e');
  }
};
const autumnPods:Painting=(c,t)=>{
  ink(c,'M-13 6 Q-5 0 1 -6 L13 -12 M-4 1 L-9 -5 M7 -9 L8 -5','#765437',2.3);
  for(const [x,y,s] of [[-9,-5,.82],[0,-5,1.1],[9,-9,.92]]){
    c.save();c.translate(x,y);c.rotate(.1*Math.sin(t*2+x));c.scale(s,s);
    plate(c,'M0 0 Q-7 1 -5 8 L-2 13 Q-2 6 0 0Z','#c5813d');
    plate(c,'M1 0 Q8 2 6 8 L3 12 Q5 5 1 0Z','#a65432');
    oval(c,.75,5,2.1,3,'#f2c275');ink(c,'M-3 3 Q-5 6 -3 9','#f3bf69',.8);c.restore();
  }
};
const winterBough:Painting=(c,t)=>{
  ink(c,'M0 9 L-1 2 -5 -2 -9 -11 -14 -15 M-7 -7 L-16 -7 M-1 2 L5 -5 9 -15 M5 -5 L15 -9 18 -14','#3e5361',3.6);
  ink(c,'M-13 -15 L-9 -11 -5 -2 M0 0 L5 -6 14 -10 M9 -15 L6 -8','#daefeb',1.6);
  for(const [x,y,h] of [[-13,-7,9],[-8,-9,6],[8,-12,11],[15,-10,7]]){
    c.save();c.translate(x,y);c.scale(1,h/9);
    plate(c,'M-2 0 L2 0 .6 9Z','#a6d7e3','#637f96',.72);c.restore();
  }
};
const galeVanes:Painting=(c,t)=>{
  c.save();c.rotate(t*2.3);
  for(let i=0;i<3;i++){
    c.rotate(Math.PI*2/3);
    plate(c,'M1 -2 Q3 -11 14 -13 Q10 -10 12 -6 Q7 -8 3 0Z','#88c2b7','#3d6669');
    ink(c,'M3 -3 Q6 -9 11 -10','#d8ecda',1.1);
  }
  oval(c,0,0,4.1,4.1,'#9b744b');oval(c,-.6,-.4,1.9,1.9,'#ead49a');c.restore();
};
const frostDiapason:Painting=(c,t)=>{
  plate(c,'M-2 11 L-3 3 -7 -1 -9 -14 -6 -16 -4 -3 0 0 4 -3 6 -16 9 -14 7 -1 3 3 2 11Z','#89a9bc','#405a73',1.2);
  ink(c,'M-8 -13 L-6 -2 -2 1 M8 -13 L6 -2 2 1','#e0f5fb',1.15);
  c.save();c.translate(Math.sin(t*5)*1.1,0);
  plate(c,'M0 -14 L3.6 -9 0 -4 -3.6 -9Z','#8be6ee','#e2ffff',.7);c.restore();
  ink(c,'M-10 -12 Q-12 -8 -10 -5 M10 -12 Q12 -8 10 -5','#82b7dc',.8);
};
const basaltSteps:Painting=c=>{
  // Nested planes share one keel with the crystal rather than standing on plinths.
  for(const [x,s] of [[5,.75],[-1,.94],[-8,1]]){
    c.save();c.translate(x,0);c.scale(s,s);
    plate(c,'M-7 0 L-1 -9 7 -6 4 0 8 7 -1 9Z','#685e55','#473f41',.9);
    plate(c,'M-7 0 L-1 -9 7 -6 2 -2Z','#ae9981','#675f59',.65);
    ink(c,'M-5 2 L1 0 4 1 M-3 5 L1 4 5 5','#c59b6c',1);c.restore();
  }
};
const barrowBell:Painting=(c,t)=>{
  ink(c,'M-11 5 L-10 -12 Q0 -16 10 -12 L11 5','#bca786',2.6);
  c.save();c.translate(0,-11);c.rotate(.30*Math.sin(t*3.7));
  plate(c,'M-2 0 Q-7 0 -7 7 Q-7 11 -10 13 Q0 17 10 13 Q7 10 7 7 Q7 1 2 0Z','#71978a','#424e4a');
  ink(c,'M-7 10 Q0 13 7 10','#d3bd83',1.5);
  oval(c,0,13,8.8,2.4,'#374846');oval(c,Math.sin(t*3.7-.68)*3.5,14,2.1,2.7,'#dbb36d');c.restore();
};
const dirgePipes:Painting=c=>{
  for(const [x,y] of [[-10,-8],[-5,-13],[0,-18],[5,-11],[10,-6]]){
    c.save();c.translate(x,0);
    c.fillStyle='#b8b399';c.strokeStyle='#50505b';c.lineWidth=1;c.fillRect(-2,y,4,8-y);c.strokeRect(-2,y,4,8-y);
    oval(c,0,y,2.1,1.25,'#45424c');oval(c,0,y+5,1.15,1.7,'#49414c');c.restore();
  }
  plate(c,'M-13 2 Q0 6 13 2 L11 7 4 8 1 12 -2 9 -11 8Z','#6e566d','#443848');
};
const powderKeg:Painting=(c,t)=>{
  plate(c,'M-8 -9 Q-11 -1 -8 8 Q0 12 8 8 Q11 0 8 -9 Q0 -13 -8 -9Z','#925834');
  ink(c,'M-7 -6 Q0 -3 8 -6 M-8 5 Q0 8 8 5','#b7b5a5',2.3);
  ink(c,'M-3 -8 Q-4 -1 -3 5 M3 -8 Q4 -1 3 5','#5e4437',.9);
  oval(c,0,-9,7.3,2.2,'#ba8251');ink(c,'M1 -9 Q1 -15 7 -14','#d9aa72',1.65);
  sparks(c,t,7,-14,7,'#ffe28c',3);
};
const sealedLedger:Painting=c=>{
  plate(c,'M-11 -11 L8 -12 12 -8 12 10 -7 12 -11 8Z','#a56e56','#4a3a38');
  plate(c,'M-9 7 L9 6 11 8 -7 10Z','#f0d4a5','#574739',.7);
  plate(c,'M-11 -11 L8 -12 9 6 -9 8Z','#874b48','#412f32');
  ink(c,'M-8 -9 L-6 6 M-6 -7 L7 3 M6 -9 L-6 4','#d1a25f',1.7);
  oval(c,.8,-2,3.3,3.2,'#bc5540');oval(c,1,-2.1,1.45,1.5,'#e8a16a');
};
const judgmentScales:Painting=(c,t)=>{
  ink(c,'M0 9 L0 -11 M-5 9 L5 9','#a8804c',2.3);
  const tilt=.105*Math.sin(t*2.15);
  c.save();c.translate(0,-9);c.rotate(tilt);ink(c,'M-13 0 Q-7 -2 0 0 Q7 -2 13 0','#e4c37e',1.8);
  for(const side of [-1,1]){
    c.save();c.translate(side*11,0);c.rotate(-tilt);
    ink(c,'M0 0 L-4 8 M0 0 L4 8','#cbaa6d',.85);
    plate(c,'M-5 8 Q0 15 5 8Z','#dcb674','#806246',.8);c.restore();
  }c.restore();oval(c,0,-9,2.5,2.5,'#ffecab');
};
const verdictBlade:Painting=c=>{
  c.save();c.rotate(.33);
  plate(c,'M0 -21 L5 -13 4 0 1 3 -4 0 -4 -13Z','#f3e1af','#967f5d',1.1);
  ink(c,'M0 -18 L0 0','#fff9dc',1.35);
  plate(c,'M-11 -3 L-7 -4 -2 -1 0 -4 2 -1 7 -4 11 -3 7 1 2 3 1 11 -1 12 -2 3 -7 1Z','#c6934b','#674c36',.9);
  oval(c,0,1,2.7,2.7,'#ffe6a0');c.restore();
};
// Body-local phase anatomy. Positive X is the face; paired structures share a
// midline. Animation stays on the hide so it cannot masquerade as an area warning.
const strikeTrain:Painting=(c,t)=>{
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    plate(c,'M-13 4 L11 4 13 8 10 10 -12 9Z','#534f4b','#34373a');
    ink(c,'M-11 5 L10 5','#938d79',1.4);
    const dx=2.8*Math.sin(t*6.2+side);
    oval(c,-8,7,4.3,4.3,'#a88050');oval(c,8,7,3.5,3.5,'#937046');
    c.translate(dx,7);ink(c,'M-8 0 L7 0','#dfbb7d',2.2);
    oval(c,-8,0,1.4,1.4,'#51483f');oval(c,7,0,1.3,1.3,'#51483f');c.restore();
  }
};
const pealHammers:Painting=(c,t)=>{
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    plate(c,'M-12 4 L8 3 13 6 11 10 -13 9Z','#665456','#393742');
    ink(c,'M6 4 L10 5 10 9','#ffad62',2);
    c.translate(2*Math.sin(t*8),0);
    plate(c,'M-13 6 L-2 5 -1 2 5 2 6 9 0 10 -2 8 -13 8Z','#aa9680','#484247');
    ink(c,'M-1 3 L4 3 5 8','#f5cb90',1.25);c.restore();
  }
};
const furnaceGrate:Painting=(c,t)=>{
  for(let i=-1;i<=1;i++){
    c.save();c.translate(i*6.3,0);c.rotate(i*.12);
    plate(c,'M-3 -10 Q4 -6 3 1 L1 11 Q-3 6 -3 1Z','#5a3a31','#49332e');
    plate(c,'M-1 -8 Q3 -3 1 7 Q-2 4 -1 -8Z','#eb6931','#ab4a27',.7);
    oval(c,0,1+Math.sin(t*2.6+i),.83,4.3,'#ffd67c');c.restore();
  }
};
const rupturedCrust:Painting=(c,t)=>{
  plate(c,'M-16 -2 L-8 -9 -1 -8 8 -11 13 -4 6 -3 0 -5 -5 0Z','#6d4d40','#4b3331');
  plate(c,'M-13 4 L-4 2 0 -2 5 0 12 -2 9 7 1 9 -4 6Z','#815b48','#51382e');
  const seam='M-16 2 L-6 0 -1 -5 4 -2 12 -4 M-1 -5 L1 -9 M4 -2 L6 5 10 8';
  ink(c,seam,'#cf492b',3.4);ink(c,seam,'#ffad4b',1.8);
  c.save();c.globalAlpha*=.61+.30*Math.sin(t*3);ink(c,'M-8 0 L-6 0 -1 -5 4 -2 8 -3','#fff1ad',1.05);c.restore();
};
const splitClutch:Painting=(c,t)=>{
  for(const [x,y,a] of [[-7,-5,-.38],[-6,5,.43],[3,-3,.16]]){
    c.save();c.translate(x,y);c.rotate(a+.035*Math.sin(t*2+x));oval(c,0,0,4.7,3.4,'#4a313c');
    plate(c,'M-6 1 Q-6 -6 1 -5 L4 -3 1 -2 -1 -3 -3 -1Z','#c3ac92','#786777',.8);
    plate(c,'M-3 2 L0 1 2 2 5 0 Q3 6 -3 4Z','#dfc8aa','#8e7575',.75);c.restore();
  }
};
const heavingThroat:Painting=(c,t)=>{
  oval(c,0,0,9,5.5,'#44323c');
  for(const side of [-1,1])for(let i=0;i<3;i++){
    c.save();c.scale(1,side);c.translate(-9+i*6,Math.sin(t*4-i)*1.4);
    plate(c,'M-4 9 Q1 6 2 0 Q6 0 5 3 Q4 9 -4 11Z','#ad7478','#65424d',.8);
    ink(c,'M-2 9 Q2 6 3 3','#e6ad9b',1.1);c.restore();
  }
};
const grippingLip:Painting=(c,t)=>{
  oval(c,0,0,9,6,'#522e34');
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;c.save();c.scale(1,.81);c.rotate(a);c.translate(7+.7*Math.sin(t*3-a),0);
    plate(c,'M-1 -2 Q2 -4 6 -2 Q7 1 3 3 L0 2Z','#c08070','#804a49',.85);
    ink(c,'M1 -1 Q3 -2 5 -1','#ecc4a2',.85);c.restore();
  }
};
const broodPits:Painting=(c,t)=>{
  for(const [x,y,s] of [[-7,-4,1.05],[3,-6,.76],[5,3,1],[-5,5,.81]]){
    c.save();c.translate(x,y);c.scale(s,s*(.96+.08*Math.sin(t*2+x)));
    oval(c,0,0,5,3.9,'#a86658');oval(c,.1,.3,3,2.4,'#533536');
    ink(c,'M-4 -1 Q-2 -4 2 -3','#e3ab86',1.4);c.restore();
  }
};
const bileGutters:Painting=(c,t)=>{
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    const channel='M5 1 Q1 4 -3 4 Q-9 4 -13 9 M-3 4 Q-4 9 -8 12';
    ink(c,channel,'#7f5944',4);ink(c,channel,'#c4ac63',2.1);
    const f=(t*.73+(side+1)*.24)%1;
    oval(c,5-18*f,1+8*f,1.8,1.1,'#f5d98d');c.restore();
  }
};
const hookedPalate:Painting=(c,t)=>{
  oval(c,0,0,10,6.1,'#3f282e');
  for(const side of [-1,1])for(let i=0;i<4;i++){
    c.save();c.scale(1,side);c.translate(-9+i*5.6,5.1+1.3*Math.sin(i));
    c.rotate(.08*Math.sin(t*3-i));plate(c,'M-1 2 L2 2 Q3 -1 0 -5 L-2 -6 Q0 -3 -1 2Z','#ebd6aa','#8a6457',.73);c.restore();
  }
};
const broodDuct:Painting=(c,t)=>{
  c.save();c.scale(1,.95+.13*Math.sin(t*2.5));
  plate(c,'M-14 1 Q-6 -7 1 -4 Q7 -4 13 -1 Q6 -1 0 4 Q-7 6 -14 1Z','#532c3e','#a66d64',1.7);
  for(let i=0;i<5;i++){
    c.save();c.translate(-9+i*4.2,-.8*Math.sin(i));
    ink(c,'M-1 -5 L1 -3 M0 3 L2 5','#dfbaa0',1.3);c.restore();
  }c.restore();
};
const evertedJaws:Painting=(c,t)=>{
  // The lips turn out to expose two files of hooked pharyngeal teeth.
  oval(c,1,0,12,6.8,'#331624');
  for(const side of [-1,1]){
    c.save();c.scale(1,side);c.translate(0,.7*Math.sin(t*2.4));
    plate(c,'M-13 0 Q-8 8 0 7 Q9 8 14 2 Q11 12 1 11 Q-9 12 -13 0Z','#ad6265','#693c49',1);
    for(let i=0;i<5;i++){
      c.save();c.translate(-9+i*4.5,3+4*Math.sin(i*.77+.22));
      plate(c,'M-1.7 .5 L1.9 1 Q1 -3 -2 -5 Q0 -2 -1.7 .5Z','#eed6a5','#856354',.55);c.restore();
    }
    ink(c,'M-8 7 Q1 13 10 7','#dc9684',1.15);c.restore();
  }
};
const mourningPall:Painting=(c,t)=>{
  // The pall hangs from the collar on two pins. Its three weighted tails lag the cloth.
  plate(c,'M8 -8 Q0 -9 -7 -14 L-22 -11 -16 -4 -24 1 -16 5 -20 13 Q-5 15 7 9 Q0 0 8 -8Z','#534659','#382f40',1.2);
  for(const side of [-1,1]){
    c.save();c.scale(1,side);c.rotate(.035*Math.sin(t*2+side));
    plate(c,'M5 5 Q-3 13 -17 11 L-22 9 -17 6 Q-5 8 5 3Z','#807186','#53445f');
    ink(c,'M3 5 Q-5 11 -17 9','#bfabb5',.9);oval(c,5,5,2,2,'#d3b88a');
    ink(c,'M-16 10 l-3 3 M-13 10 l-2 4 M-10 10 l-1 4','#ad9b9e',1);c.restore();
  }
};
const choirCollar:Painting=(c,t)=>{
  ink(c,'M1 -11 Q-15 0 1 11','#998ba1',3.2);
  for(const [i,x,y,a] of [[0,1,-9,-.65],[1,-6,0,0],[2,1,9,.65]]){
    c.save();c.translate(x,y);c.rotate(a);
    plate(c,'M-4 -5 Q0 -8 5 -4 L4 2 1 6 -2 5 -5 0Z','#d1c6b7','#675a6a',1);
    ink(c,'M-3 -2 l2 .3 M1 -2 l2 -.3','#644f63',1);
    oval(c,0,2,1.6,1.8+.8*Math.sin(t*4+i),'#503949');c.restore();
  }
};
const burialTrain:Painting=(c,t)=>{
  for(let i=0;i<3;i++){
    c.save();c.translate(-2,(i-1)*6.4);c.rotate((i-1)*-.25+.055*Math.sin(t*3+i));
    plate(c,'M6 -4 Q-2 -5 -9 -2 L-16 -5 -13 -1 -17 0 -14 2 -9 1 Q-2 5 6 3Z','#89818e','#554958',.8);
    ink(c,'M-6 0 L-12 0 -17 -4 M-12 0 L-18 -1 M-13 1 L-18 2 M-12 1 L-16 4','#d8caba',1.15);
    c.restore();
  }
};
const prismStrings:Painting=(c,t)=>{
  plate(c,'M-12 6 L-10 -11 -6 -15 -5 -10 -7 3 8 7 12 -6 15 -6 12 12 6 12Z','#58687c','#35404f');
  const hues=['#ddd3a1','#9edcd3','#a7c7f2','#d1aed9','#edc5b0'];
  for(let i=0;i<hues.length;i++){
    const x=-7+i*4;c.beginPath();c.moveTo(-8+i*.7,5+i*.4);c.quadraticCurveTo(x+.7*Math.sin(t*(8+i)+i),-1,x,-12+i*.65);
    c.strokeStyle=hues[i];c.lineWidth=1.12;c.stroke();oval(c,x,-12+i*.65,1.3,1.4,hues[i]);
  }
};
const struckResonator:Painting=(c,t)=>{
  // A suspended lithophone stays clear of the central facet and its contact cues.
  ink(c,'M-12 5 L-12 -13 Q0 -16 12 -13 L12 5','#9b815b',2);
  ink(c,'M-5 -13 L-4 -9 M5 -13 L4 -9','#e5caa0',1.0);
  c.save();c.rotate(.075*Math.sin(t*4.2));
  plate(c,'M-5 -9 L5 -9 8 2 5 6 -5 6 -8 2Z','#87b5b9','#405b73',1);
  ink(c,'M-4 -7 L-5 1 M-4 3 L4 3','#d5eddf',1.15);c.restore();
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(13,7);c.rotate(-.27+.31*Math.sin(t*4.2+side));
    ink(c,'M0 1 L-4 -9','#b58e58',1.9);
    plate(c,'M-7 -10 L-5 -13 -1 -11 -1 -8 -4 -7Z','#edc88b','#775f47',.76);c.restore();
  }
};
const canopicPectoral:Painting=c=>{
  plate(c,'M8 -9 L12 -8 Q7 3 11 9 L7 11 Q-10 14 -14 0 Q-10 -11 8 -9Z','#af884e','#63533d');
  ink(c,'M7 -7 Q-10 -8 -10 0 Q-7 10 7 9','#79b7b0',2);
  for(const [x,y] of [[3,-7],[-5,-4],[-5,4],[3,7]]) {
    oval(c,x,y,3,2.6,'#725735');oval(c,x,y-.45,2,1.6,'#b3ded0');
  }
};
const processionalCrook:Painting=(c,t)=>{
  ink(c,'M-9 12 L6 -9 Q12 -16 14 -9 Q15 -4 10 -5','#604b39',3.8);
  ink(c,'M-9 12 L6 -9 Q12 -16 14 -9 Q15 -4 10 -5','#e1b56b',2.3);
  ink(c,'M9 11 L-6 -8','#e0b675',2.5);
  c.save();c.translate(-6,-8);c.rotate(.17*Math.sin(t*3.3));
  for(let j=-1;j<=1;j++){ink(c,'M0 0 Q-4 2 -5 7','#c1a164',1);oval(c,-5,7,1.5,2.3,'#85b1ad');c.rotate(.31);}
  c.restore();
};
const openedSarcophagus:Painting=(c,t,_face,opening)=>{
  const shell='M-9 -8 Q-10 -16 -2 -16 Q5 -17 8 -11 L10 -6 7 10 4 15 -4 15 -8 9Z';
  c.save();c.rotate(-.20);
  plate(c,shell,'#a47d4f','#443a38',1.4);
  c.save();c.scale(.80,.86);plate(c,shell,'#322e35','#e0ba78',1.3);c.restore();
  // The linen effigy remains seated as the single stone lid lifts and slides.
  oval(c,-1,-8.2,4,4.8,'#dcc29a');
  ink(c,'M-4 -11 L1 -10.4 M-4 -7 L2 -6.2 M-3 -5.5 L1 -5','#9d8168',.65);
  oval(c,-2.4,-8.7,.98,.67,'#443c38');oval(c,.5,-8.9,.99,.67,'#443c38');
  plate(c,'M-5 -4 Q-1 -6 4 -3 L5 2 2 12 -2 12 -5 4Z','#c6aa83','#786350',.7);
  ink(c,'M-4 -2 L4 1 M-4 1 L4 4 M-3 4 L3 7 M-2 8 L2 9','#92775c',1);
  c.save();const lift=Math.min(1,opening*3), slide=Math.max(0,(opening-.13)/.87);
  c.translate(11.5*slide,-3.4*lift);c.rotate(.31*slide);c.scale(1-.34*slide,1);
  c.save();c.translate(.6,2.6*lift);plate(c,shell,'#816245','#4c3934',1.4);c.restore();
  plate(c,shell,'#cea565','#62503e',1.1);
  plate(c,'M-7 -9 Q-5 -16 0 -14 Q5 -13 6 -8 L7 -2 3 -4 -5 -3 -7 0Z','#528b89','#735c40',.8);
  oval(c,-.4,-8.6,3.3,3.9,'#edc980');
  ink(c,'M-3 -9 L-1 -8.5 M.7 -8.5 L2.5 -9 M-3 -4 Q0 -2 4 -4','#55483c',.85);
  ink(c,'M-6 -1 Q0 5 7 -1 M-5 2 Q0 7 6 2','#417b7b',1.6);
  ink(c,'M-6 -10 L-4.8 -11 M-6 -7.8 L-4.4 -9 M4.4 -10 L5.8 -8.8 M4.5 -8 L6 -6.6','#e2bf78',.7);
  ink(c,'M-2.7 11 L1.7 5.7 Q2.7 4.4 3.4 5.4 Q4 6.4 2.9 6.9 M2.2 11 L-1.9 6.5 M-2 6.5 L-4 5.7','#866341',.86);
  ink(c,'M-3 12.4 Q0 13.3 3.2 12.2','#608a81',.8);c.restore();
  for(let i=0;i<9;i++){const f=(t*.70+i*.37)%1;c.save();c.globalAlpha*=opening*Math.sin(Math.PI*f);
    oval(c,4+slide*5+Math.sin(i*2.2+f)*2,8+f*12,.62,.85,'#dfc195');c.restore();}
  c.restore();
};
const signalLinstock:Painting=(c,t)=>{
  ink(c,'M-8 10 L3 -11 M1 -7 L-2 -13 M2 -9 L7 -13','#6d5037',3);
  ink(c,'M-8 10 L3 -11 M1 -7 L-2 -13 M2 -9 L7 -13','#d2b78c',1.4);
  ink(c,'M-2 -12 Q0 -16 4 -14 L7 -12','#a88965',2.5);
  oval(c,6,-12,1.7,1.7,'#ffc478');sparks(c,t,6,-12,7,'#edbb7c',3);
};
// Facing-space parts grow from the creature; upright vents keep gravity-driven
// droplets, flame and hanging cloth aligned as their owners turn.
// Each form occupies a different silhouette: a single focused organ, a fan of
// feeding limbs, a folded membrane, then four tendons pulling into one lens.
const quarryIris:Painting=(c,t,_f,open)=>{
  c.save();c.rotate(Math.PI*.5);
  const lid='M-11 0 Q-5 -7 1 -6 Q7 -5 11 0 Q5 5 -1 6 Q-7 5 -11 0Z';
  c.scale(1,.17+.83*open);plate(c,lid,'#dbab87','#573650',1.4);
  oval(c,0,0,4.1,4.8,'#99767f');oval(c,.4*Math.sin(t*1.6),-.3,1.3,4,'#281e3b');
  oval(c,-1.5,-2.3,.9,.7,'#ffefc2');ink(c,'M-11 0 Q-6 -7 1 -6 Q7 -5 11 0','#9e657d',1.8);c.restore();
};
const feedingPalps:Painting=(c,t,_f,open)=>{
  for(const side of [-1,1])for(let i=0;i<3;i++){
    c.save();c.scale(1,side);c.translate(-9+i*8,3+(i%2)*3);c.rotate((1-i)*.42+.36*(1-open)+.07*Math.sin(t*3+i));
    plate(c,'M-2 0 Q-5 4 -4 10 L-1 14 Q3 11 3 7 Q2 3 1 0Z','#86516d','#4d324e',.9);
    c.translate(-.6,8.5);c.scale(.69+.31*open,1);oval(c,0,0,2.6,4.2,'#41263d');
    ink(c,'M-2 -1 L-.8 -.3 M1.8 .2 L.7 1.1 M-1.8 1.6 L-.7 2','#e8ba9c',.8);c.restore();}
};
const broodCaul:Painting=(c,t,_f,open)=>{
  for(const side of [-1,1]){c.save();c.scale(1,side);c.rotate((1-open)*.48);
    plate(c,'M-12 1 Q-15 7 -8 12 Q0 15 10 8 Q15 4 12 0 Q5 4 1 3 Q-5 5 -12 1Z','#895973','#573953',1);
    ink(c,'M-10 3 Q-8 10 0 11 M-6 4 Q-3 9 4 10 M1 4 Q5 7 9 7','#c28b9c',.8);
    for(let i=0;i<3;i++)oval(c,-7+i*6,4.3+.35*Math.sin(t*2+i),1.1,1.35,'#dbacac');c.restore();}
};
const convergentLens:Painting=(c,t,_f,open)=>{
  for(let i=0;i<4;i++){c.save();c.rotate(i*Math.PI/2+.32);
    plate(c,'M-1 -3 Q-5 -12 -10 -15 Q-5 -15 1 -10 L3 -4Z','#9b5479','#55324e',.8);
    ink(c,'M0 -4 Q-3 -10 -7 -13','#e1a7a7',.95);c.restore();}
  c.save();c.scale(.45+.55*open,.45+.55*open);
  plate(c,'M-6 0 L-2 -5 3 -5 6 0 2 5 -2 5Z','#c8748e','#65334e',1.15);
  plate(c,'M-3.7 0 L0 -4 3.8 0 0 4Z','#f0bb97','#c3848a',.65);
  oval(c,0,0,1.15,.8+.55*Math.cos(t*3),'#fff3ca');c.restore();
};
const sulfurChimneys:Painting=(c,t,facing,open)=>{
  for(const [x,y,h] of [[-6,4,7],[-2,-4,10],[5,2,6]]){
    c.save();c.translate(x,y);c.rotate(-facing);
    c.scale(1,.4+.6*open);
    plate(c,'M-5 3 L-3 -4 -1 -6 3 -4 5 2 1 4Z','#74616a','#4e404e',.8);
    oval(c,0,-4.1,2.8,1.5,'#d4a859');oval(c,.2,-4.2,1.8,.85,'#693a31');
    tongue(c,0,-4,1.65,h*(.78+.22*Math.sin(t*5+x)),1.1,'#eb9043');
    for(let j=0;j<2;j++){const u=(t*.93+j*.50+(x+9)*.11)%1;c.save();c.globalAlpha*=Math.sin(u*Math.PI)*.7;
      oval(c,Math.sin(u*4+x)*1.7,-5-h*u,1.1,.7,'#ffe191');c.restore();}
    c.restore();
  }
};
const devouredHour:Painting=(c,t,_f,open)=>{
  c.save();c.rotate(-.14);
  for(const side of [-1,1]){c.save();c.scale(side,1);
    plate(c,'M-1 -12 Q-9 -12 -8 -7 L-5 -3 -3 0 -6 4 Q-10 10 -7 12 L-2 11 Q-8 8 -3 4 L-.9 0 -4 -5 Q-8 -10 -1 -10Z','#a38ba7','#58465f',.85);
    c.restore();}
  c.save();c.globalAlpha*=.32;plate(c,'M-6 -9 Q-7 -5 0 0 Q7 -5 6 -9Z','#d5cad9','#ac93ac',.6);c.restore();
  plate(c,'M-5 -7 L5 -7 Q3 -3 0 -1Z','#d5b47d','#9f7c72',.7);
  ink(c,'M-6 10 Q0 2 6 10Z','#d6b58b',1.8);
  for(let j=0;j<4;j++){const u=(t*.7+j*.25)%1;oval(c,.75*Math.sin(u*4+j),1+7*u,.55,.82,'#ffe3aa');}
  c.restore();
};
const timeRatchet:Painting=(c,t,_f,open)=>{
  for(const side of [-1,1]){c.save();c.scale(1,side);c.translate(-1,6);
    plate(c,'M-10 -3 L-6 -2 -4 -4 -1 -1 2 -3 5 0 8 -2 11 0 7 4 -4 4 -10 1Z','#8e7897','#4e415c',.9);
    c.translate(2*open+.9*Math.sin(t*5),0);ink(c,'M-6 1 L-1 1 4 1 8 0','#d5bba9',1);
    plate(c,'M5 -.4 L11 -.8 7 2Z','#e7c997','#796373',.6);c.restore();}
};
const vulturePrimaries:Painting=(c,t,_f,open)=>{
  for(const side of [-1,1]){
    c.save();c.scale(1,side);c.translate(-2,5);c.rotate(.12*open+.035*Math.sin(t*3));
    for(let i=0;i<5;i++){c.save();c.rotate((i-2)*(.09+.09*open));c.translate(-i*.8,i*.7);
      plate(c,'M3 1 Q-1 5 -8 13 L-12 16 Q-14 14 -11 10 Q-6 3 1 0Z',i%2?'#a28a6c':'#b8a383','#60574a',.85);
      ink(c,'M-.8 3 L-10.5 13 M-8 10 L-10 10.8','#dfcba4',.72);c.restore();}
    c.restore();
  }
};
const hawkScythes:Painting=(c,t,_f,open)=>{
  for(const side of [-1,1]){
    c.save();c.scale(1,side);c.translate(2,4);c.rotate((1-open)*-.23+.035*Math.sin(t*3.6));
    plate(c,'M4 0 Q2 6 -8 12 Q-17 18 -22 16 Q-13 11 -7 5 L-2 1Z','#9b4c49','#523b40',.95);
    plate(c,'M-10 11 Q-17 16 -22 16 Q-17 17 -12 14 L-4 9Z','#473842','#5b3e42',.6);
    ink(c,'M2 2 Q-5 8 -15 13 M-3 4 L-5 7 M-7 6 L-9 10','#d89178',.95);c.restore();
  }
};
const gorehornBoss:Painting=(c,_t,_f,open)=>{
  c.translate(1.8*open,0);
  plate(c,'M-8 -9 Q1 -11 8 -6 L12 -1 12 2 7 7 -6 10 -3 5 -6 1Z','#a18561','#57493b',1.1);
  for(const side of [-1,1]){c.save();c.scale(1,side);
    ink(c,'M-6 8 Q0 7 7 3 L10 1','#e4cda4',1.6);
    ink(c,'M-5 5 L1 3 4 1 M-5 2 L-1 .8','#776249',.9);c.restore();}
};
const lionRuff:Painting=(c,t,_f,open)=>{
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    for(let i=0;i<4;i++){c.save();c.translate(-1+i*1.7,2.8+i*2);
      c.rotate(.17*i+.22*open+.025*Math.sin(t*3+i));
      plate(c,'M3 -2 Q-3 -4 -11 -1 L-15 1 -10 2 -12 4 Q-4 4 3 1Z',i%2?'#b27843':'#975d36','#63422f',.85);
      ink(c,'M0 0 Q-4 -.3 -10 1','#d79752',.75);c.restore();}
    plate(c,'M9 3 Q14 3 14 7 L12 9 Q12 6 9 5Z','#e2caa1','#7a6449',.65);c.restore();}
};
const iceShelves:Painting=(c,_t,_f,open)=>{
  for(const side of [-1,1]){c.save();c.scale(1,side);
    for(let i=0;i<3;i++){c.save();c.translate(-9+i*5,4+i*.45+open*(3-i));c.rotate(.10*i);
      plate(c,'M-4 -2 L2 -3 6 0 2 6 -3 8 -6 4Z','#8cbccc','#46718b');
      plate(c,'M-4 -2 L2 -3 6 0 1 2 -6 4Z','#d3e6e9','#81a8b6',.65);
      ink(c,'M0 2 L-1 5 -3 7','#badce4',.85);c.restore();}c.restore();}
};
const stillVisor:Painting=(c,_t,_f,open)=>{
  for(const side of [-1,1]){c.save();c.scale(1,side);c.translate(0,2.5*(1-open));
    plate(c,'M-11 4 L-7 8 1 9 7 6 11 1 6 .7 1 3 -5 2Z','#8aaab8','#4c687d');
    ink(c,'M-8 4 L-4 5 3 5 7 3','#e1f0ed',1.25);
    ink(c,'M-4 6 L-3 8 M0 6 L1 8 M4 5 L5 6','#688a9b',.75);c.restore();}
  ink(c,'M2 0 L8 -.2','#c9f5f1',.9);
};
const splitGlacier:Painting=(c,t,_f,open)=>{
  for(const side of [-1,1]){c.save();c.scale(1,side);c.translate(0,open*2);
    plate(c,'M-12 1 L-9 4 -10 7 -4 6 -1 10 3 6 7 7 9 2 12 -1 5 1 1 -1 -3 2 -6 0Z','#94b9c9','#526c86',.95);
    ink(c,'M-10 2 L-6 1 -3 3 1 0 5 2 9 0','#deeff0',1);
    ink(c,'M-4 5 L-1 3 M2 5 L4 3','#6e92a8',.7);c.restore();}
  for(let j=0;j<4;j++){const u=(t*.46+j*.25)%1;c.save();c.globalAlpha*=Math.sin(u*Math.PI)*open;oval(c,-9+u*17,Math.sin(j)*.7,.8,.65,'#c0f0ef');c.restore();}
};
const rimeBeard:Painting=(c,t)=>{
  for(let i=-3;i<=3;i++){
    const y=i*2.9,x=3-Math.abs(i)*1.25,tip=-9-Math.abs(i)*1.3;
    c.save();c.translate(x,y);c.rotate(i*-.108);
    plate(c,'M5 -2 L1 -3 -4 -2 '+tip+' 1 -5 2 3 2Z','#b1dbe5','#547b91',.8);
    ink(c,'M2 -1 L-4 -1 '+(tip+2)+' 1','#e8ffff',1);c.restore();
  }
  for(let i=0;i<3;i++)oval(c,-4-i*2,4*Math.sin(t*1.7+i*2),.62,.62,'#fff9e5');
};
const scentYoke:Painting=(c,t)=>{
  plate(c,'M-5 -5 Q0 -9 6 -5 L9 -2 9 3 5 6 -3 5Z','#735143','#41322f');
  for(const side of [-1,1]){c.save();c.scale(1,side);oval(c,6,3.3,1.8,1.15,'#291f21');
    for(let j=0;j<2;j++){const u=(t*1.15+j*.5)%1;c.save();c.globalAlpha*=Math.sin(u*Math.PI)*.8;
      c.translate(7+(1-u)*8,3+(1-u)*5);c.scale(1-u*.58,1-u*.55);
      ink(c,'M0 0 Q4 2 7 0 Q9 -2 11 -1','#d1bda0',1);c.restore();}c.restore();}
  c.save();c.translate(9,0);c.rotate(.16*Math.sin(t*4));
  ink(c,'M-1 -3 C9 -8 10 8 -1 3','#59412e',3.1);ink(c,'M-1 -3 C9 -8 10 8 -1 3','#d4a655',1.6);c.restore();
};
const scaldBellows:Painting=(c,t,_f,open)=>{
  plate(c,'M-15 0 Q-10 -7 6 -5 L13 0 5 5 Q-8 7 -15 0Z','#5d2728','#482e2b');
  const breath=.7+.3*Math.sin(t*4);
  for(let i=0;i<5;i++){let x=-9+i*4;
    oval(c,x,0,2.7,1.1+breath,'#ee8b3f');oval(c,x+.4,0,1.5,.8,'#ffdb83');
    for(const side of [-1,1]){c.save();c.translate(x,side*(1.2+2.2*open));c.scale(1,side);
      plate(c,'M-3 0 L1 -1 4 0 0 4 -4 5Z','#a45943','#673a36',.8);
      ink(c,'M-3 1 L0 0 3 0','#e39864',.9);c.restore();}}
};
const abyssalFan:Painting=(c,t,_f,open)=>{
  c.save();c.rotate(-.20);c.scale(1,.62+.38*open);
  plate(c,'M-15 2 Q-16 -6 -13 -12 Q-7 -8 -6 -16 Q-2 -10 2 -14 Q4 -7 10 -9 L14 1 Q2 -1 -15 2Z','#396476','#233e51');
  for(const [root,tip,y] of [[-10,-13,-12],[-5,-6,-16],[1,2,-14],[6,10,-9]]){
    c.beginPath();c.moveTo(root,1);c.quadraticCurveTo(tip+2,y*.55,tip,y);c.strokeStyle='#83b6bc';c.lineWidth=1.2;c.stroke();
    const f=(t*.56+root*.17+10)%1;oval(c,root+(tip-root)*f,y*f,1.1,1.1,'#abf3df');}
  c.restore();
};
const kilnSeam:Painting=(c,t,_face,open)=>{
  // The fired clay between these vents is the real head underneath. Only
  // the cut, its lip and the fire seen through it are added to the surface.
  c.save();c.translate(-.8,2.3);c.rotate(-.12);
  ink(c,'M-10 -1 L-8 -2 -6 -1 M-5 1 L-7 3 -9 3.3 M1 -1 L3 -3 6 -3.5 M6 1 L8 2 10 1.2','#873b2c',.65);
  const glow=c.createRadialGradient(0,0,0,0,0,10);
  glow.addColorStop(0,'#f16b3269');glow.addColorStop(.62,'#da4a2833');glow.addColorStop(1,'#ca512800');
  c.fillStyle=glow;c.fillRect(-10,-10,20,20);
  for(let i=0;i<3;i++){
    c.save();c.translate(-5.7+i*5.1,(i===1?.65:0));c.rotate(-.32);
    // A shadowed upper lip and lit lower edge make each throat read as a recess.
    c.scale(i===1?1.12:.91,.20+.80*open);
    plate(c,'M-2.8 -2.8 Q-.6 -.4 2.9 -1 L2.3 1.7 Q-.4 3.4 -2.9 1.5Z','#56251f','#8f402d',.55);
    c.save();c.globalAlpha*=.82+.16*Math.sin(t*4+i*.85);
    plate(c,'M-2.3 -.2 Q-1.5 1.3 -.75 .5 L.2 -.5 .8 .55 2.4 -.05 1.8 1.55 Q-.5 2.8 -2.25 1.35Z','#ed7133','#bc4e2b',.35);
    ink(c,'M-1.5 1.3 Q-.4 2 1.3 1.2','#ffd688',.62);c.restore();
    ink(c,'M-2.9 1.9 Q-.45 3.75 2.6 2','#d77b4e',.62);c.restore();
  }
  c.restore();
};
const knottedSinew:Painting=(c,t)=>{
  for(const side of [-1,1]){
    c.save();c.scale(1,side);c.rotate(-.08);
    plate(c,'M-9 5 Q-10 11 -5 14 Q1 16 6 11 L7 8 Q1 11 -2 7Z','#678058','#3d5747',1);
    ink(c,'M-7 8 Q-5 13 -1 13 L4 10 M-5 8 L-2 10 1 10','#99674d',1.25);
    const p=.5+.5*Math.sin(t*4);oval(c,-5+p*6,11+Math.sin(p*Math.PI),1.4,.8,'#b38b67');c.restore();
  }
};
const giantGrip:Painting=(c,_t,_face,open)=>{
  for(const side of [-1,1]){
    c.save();c.scale(1,side);c.translate(1,8);c.rotate(-.18-.34*open);
    plate(c,'M-6 1 L-2 -2 3 -1 6 3 3 7 -3 6Z','#735640','#45372e');
    ink(c,'M-4 1 L0 5 M-2 -1 L2 3','#b18f67',1.5);
    for(let k=0;k<4;k++){c.save();c.translate(3+k*.85,-2+k*1.7);c.rotate(.28*open);
      plate(c,'M-1 -1 Q1 -3 3 -1 L4 1 Q3 3 1 2 L-1 1Z','#c1a071','#70533a',.7);
      ink(c,'M1.1 -.9 L2.4 -.55','#e0c092',.65);c.restore();}c.restore();
  }
};
const sphinxCartouche:Painting=(c,t,_face,open)=>{
  c.rotate(Math.PI*.5);
  const aperture=2.8*open;
  c.save();c.scale(1,.2+.8*open);
  plate(c,'M-9 0 Q-2 -6 4 -3 L9 0 Q1 6 -5 2Z','#5a8888','#7b6748',1);
  oval(c,0,0,2.4,2.8,'#234955');oval(c,-.7+.3*Math.sin(t),-.9,.7,.65,'#f1d793');c.restore();
  for(const side of [-1,1]){c.save();c.scale(1,side);c.translate(0,-aperture);
    plate(c,'M-10 1 Q-6 -3 -1 -4 L6 -2 10 1 4 0 -1 -1Z','#c7ab72','#826d4a',.8);
    ink(c,'M-7 -1 Q-2 -4 3 -2','#e7ce8d',.85);c.restore();}
};
const buriedHorns:Painting=(c,t,_f,open)=>{
  plate(c,'M-14 0 L-16 -3 -11 -3 -12 -7 -6 -5 -4 -8 2 -5 7 -6 11 0 5 5 -3 7 -9 5Z','#654635','#3c302b');
  ink(c,'M-12 -2 L-6 0 -1 -3 5 -1 M-9 3 L-5 2','#a17b55',1.2);
  for(const side of [-1,1]){c.save();c.scale(1,side);c.translate(3,5);c.rotate(-.48*open+.035*Math.sin(3*t));
    plate(c,'M-2 -1 Q-2 8 5 10 Q12 11 18 3 Q14 7 8 6 Q3 6 3 -1Z','#ccad7e','#5a4937');
    ink(c,'M5 8 Q11 10 16 5','#efdab3',1.1);c.restore();}
};
const watchOliphant:Painting=(c,t)=>{
  c.save();c.rotate(-.17+.022*Math.sin(t*14));
  plate(c,'M-9 3 Q-3 8 3 4 Q8 1 8 -7 L15 -5 Q14 4 7 9 Q-2 14 -12 5Z','#d5bf91','#695b4b');
  ink(c,'M-4 7 L-4 10 M3 5 L5 9 M8 -4 L14 -2','#956f3e',2);oval(c,11.5,-6,4.3,1.9,'#f3d58c');oval(c,11.5,-6,3,1,'#65523e');
  c.save();c.translate(2,8);c.rotate(.16*Math.sin(t*3));plate(c,'M-3 0 L3 0 2 8 0 6 -3 9Z','#46627c','#a49a77',.7);c.restore();c.restore();
};
const pressureFlues:Painting=(c,t,_f,open)=>{
  for(const [x,y,h] of [[-7,1,9],[0,-1,14],[7,3,8]]){
    plate(c,`M${x-4} ${y+7} l1 -7 2 -2 3 1 1 8Z`,'#87afa9','#527874');
    oval(c,x,y,2.6,1.3,'#3d666c');
    const pulse=(.72+.28*Math.sin(t*5+x))*h*open;
    c.beginPath();c.moveTo(x-1.4,y);c.quadraticCurveTo(x-1,y-pulse,x+2,y-pulse);
    c.quadraticCurveTo(x+.4,y-pulse*.65,x+1.3,y);c.fillStyle='#a7ede9';c.fill();
    const f=(t*1.75+x+8)%1;oval(c,x+2+f*2,y-pulse-2+f*f*4,.8,1.2,'#e3ffff');
  }
};
export const REGALIA_ART:Record<RegaliaKind,Painting> = {
  quarryIris,feedingPalps,broodCaul,convergentLens,sulfurChimneys,devouredHour,timeRatchet,
  vulturePrimaries,hawkScythes,gorehornBoss,lionRuff,iceShelves,stillVisor,splitGlacier,rimeBeard,scentYoke,scaldBellows,abyssalFan,kilnSeam,knottedSinew,giantGrip,sphinxCartouche,buriedHorns,watchOliphant,pressureFlues,
  mourningPall,choirCollar,burialTrain,prismStrings,struckResonator,canopicPectoral,processionalCrook,openedSarcophagus,signalLinstock,
  strikeTrain,pealHammers,furnaceGrate,rupturedCrust,splitClutch,heavingThroat,
  grippingLip,broodPits,bileGutters,hookedPalate,broodDuct,evertedJaws,
  wickCrown,calderaMantle,summerBough,autumnPods,winterBough,galeVanes,frostDiapason,basaltSteps,
  barrowBell,dirgePipes,powderKeg,sealedLedger,judgmentScales,verdictBlade,
};
