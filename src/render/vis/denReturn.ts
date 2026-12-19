import type { DenReturn } from '../../data/denReturn';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, oval, panel, thread } from './odysseyBrush';

type Brush = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const phase = (t:number, start:number, end:number) => ease((t-start)/(end-start));
const sides = [-1,1];

function line(c:Brush, points:number[], color:string, width=1.4) {
  c.beginPath();
  c.moveTo(points[0],points[1]);
  for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  c.strokeStyle=color;
  c.lineWidth=width;
  c.stroke();
}

function rim(c:Brush, x:number, y:number, rx:number, ry:number, angle:number, color:string, width=1.3) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,angle,0,tau);
  c.strokeStyle=color; c.lineWidth=width; c.stroke();
}

function seedRelease(c:Brush,t:number) {
  const open=phase(t,.09,.58);
  for(const side of sides) {
    c.save();c.scale(side,1);c.translate(0,-3);c.rotate(.99*open);
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(14,-4,10,-17,1,-23);
    c.quadraticCurveTo(-2,-13,0,0);c.fillStyle='#648245';c.fill();
    thread(c,0,0,-1,-14,1,-23,'#e3d688',2);
    thread(c,3,-3,10,-12,2,-20,'#9eae60',1.2);c.restore();
  }
  for(let i=0;i<8;i++) {
    const u=phase(t,.14+.042*i,.69+.037*i),x=(i-3.5)*8*u+Math.sin(u*6+i)*3,y=-9-(28+8*(i%3))*u;
    c.save();c.globalAlpha*=Math.sin(u*Math.PI);
    oval(c,x,y,1.3,2.3,'#e0bd6f',.3);
    thread(c,x,y,x-1,y-4,x+1,y-6,'#f1e9c8',.85);
    thread(c,x-3,y-7,x+1,y-4,x+5,y-8,'#fff5df',1.25);c.restore();
  }
}

function kennelSlack(c:Brush,t:number) {
  for(const side of sides){
    const u=phase(t,side>0?.22:.13,side>0?.74:.62);
    c.save();c.scale(side,1);
    rim(c,20,-9,4,4.3,0,'#c48f64',2.1);
    for(let j=0;j<10;j++){
      const f=j/9, a=f*tau*1.25;
      const x=19-18*f*(1-u)+(7*Math.sin(a)*f+3)*u;
      const y=-6+10*f+u*(19*f+8*Math.sin(f*Math.PI)-5*f*Math.cos(a));
      rim(c,x,y,2.9,j%2?1.7:.88,2.7-1.36*u+f*u*3,'#392e29',2.3);
      rim(c,x,y-.35,2.7,j%2?1.6:.8,2.7-1.36*u+f*u*3,j%2?'#c5a58b':'#95765d',1.2);
    }
    c.restore();
  }
}

function organRest(c:Brush,t:number) {
  for(let j=0;j<7;j++) {
    const d=Math.abs(j-3),x=(j-3)*4.8, start=.1+.075*(3-d),u=phase(t,start,start+.42);
    const y=-7-(1-u)*(27-5*d);
    c.save();c.globalAlpha*=1-phase(u,.77,1);
    panel(c,[x-1.7,-6,x-2,y,x+2,y,x+1.5,-6],'#b2a182','#594f42',.8);
    line(c,[x-1,y+1,x-.8,-7],'#ebd9b1',1.1);
    oval(c,x,y,2.6,1.5,'#d6c5a4');oval(c,x,y,1.5,.81,'#504842');
    const v=phase(t,start,start+.54);
    c.save();c.globalAlpha*=Math.sin(v*Math.PI)*.69;
    thread(c,x,y-3-19*v,x+6,y-7-22*v,x+2,y-10-27*v,'#ede6cb',1.4);c.restore();
    c.restore();
  }
}

function cruciblePour(c:Brush,t:number) {
  const pour=phase(t,.07,.56), cool=phase(t,.36,.89);
  const streams=[
    [-7,-14,-7,-6,-12,-2,-15,6,-15,10,-21,14],
    [-7,-9,-2,-6,1,-1,9,2,11,8,17,10],
    [7,1,6,4,6,8,4,14,6,17],
  ];
  for(const [i,points] of streams.entries()){
    c.save();
    c.setLineDash([44*phase(t,.09+i*.12,.47+i*.12),60]);
    line(c,points,'#6c3829',i===2?3:5.5);
    c.globalAlpha*=1-cool;
    line(c,points,'#ed6825',i===2?2:3.8);line(c,points,'#ffc259',1.6);
    c.restore();
  }
  c.save();c.translate(-4,-16);
  c.rotate(-.16*pour);
  panel(c,[-10,-4,10,-4,9,1,2,1,-4,6,-10,1],'#743f30','#472d27');
  c.globalAlpha*=1-cool;
  oval(c,0,-3,9,2.6,'#f5892e');
  thread(c,6,-3,-4,-5,-5,4,'#ffdf8b',2.5);
  c.restore();
}

function sumpDrain(c:Brush,t:number) {
  const ebb=phase(t,.18,.84),pulse=Math.sin(phase(t,.04,.38)*Math.PI),k=(1-.88*ebb)*(1+.15*pulse);
  c.save();c.translate(-3*ebb,2);c.scale(k,k*.59);
  oval(c,0,0,19,19,'#405032');
  oval(c,-2,0,8,7,'#243827');
  for(let j=0;j<2;j++){
    c.save();c.rotate(j*Math.PI+ebb*4);
    c.beginPath();c.moveTo(1,2);c.bezierCurveTo(4,-6,17,-3,13,9);
    c.bezierCurveTo(11,17,-5,21,-15,10);
    c.strokeStyle=j?'#899964':'#c3d88c';c.lineWidth=2;c.stroke();
    c.restore();
  }
  for(let i=0;i<13;i++){
    const a=i*2.4+5*ebb,r=8+9*(i%4)/3;
    oval(c,Math.cos(a)*r,Math.sin(a)*r,1.2+i%3*.59,1.14,i%2?'#c4cf78':'#8ca553',a+.6);
  }
  c.restore();
}

function mawThaw(c:Brush,t:number) {
  for(let j=0;j<7;j++){
    const x=(j-3)*5.3,y=-24+Math.abs(j-3)*1.6,u=phase(t,.09+j*.048,.52+j*.048);
    const h=(1-u)*(12+6*(j%2));
    if(h>.1){
      panel(c,[x-2.5,y,x+2.5,y,x+.6,y+h],'#a1c9de','#6788a1',.7);
      line(c,[x-1,y,x+.45,y+h*.84],'#e6f6ff',1);
    }
    const v=phase(t,.18+j*.046,.44+j*.046),s=phase(t,.44+j*.046,.66+j*.046);
    if(v>0&&v<1)oval(c,x,y+8+(2-y-8)*v*v,1.3,2.2,'#def3ff');
    if(s>0&&s<1){
      c.save();c.globalAlpha*=1-s;
      rim(c,x,3,1+5*s,1+s,0,'#b5e0ef',1);c.restore();
    }
  }
}

function hagBroom(c:Brush,t:number) {
  for(const side of sides){
    c.save();c.scale(side,1);
    for(let j=0;j<3;j++){
      const u=phase(t,.08+j*.09,.54+j*.1),x=-12+j*3+(28-j)*u,y=-11+j*9-10*u;
      const points=[20,-9,14,-11+6*j,8+5*u,-9+7*j,x,y];
      line(c,points,'#3d3227',3.8);line(c,points,j%2?'#a19257':'#808349',2);
      line(c,[x,y,x-2,y-6,x+2,y-4],'#c7be74',1.5);
      oval(c,13,-8+j*6,3.3,1.7,'#9dba6b',u-.8);
    }
    c.restore();
  }
}

function sphinxAnswer(c:Brush,t:number) {
  const align=phase(t,.07,.34),open=phase(t,.36,.80);
  for(const side of sides){
    c.save();c.scale(side,1);c.translate(16*open,side*(1-align)*5+3*open);
    panel(c,[0,-15,10,-14,15,-8,15,8,11,12,0,13],'#95805a','#5c4e37');
    line(c,[2,-13,9,-12,13,-7,13,7,10,10,2,11],'#d7bc7d',1);
    c.beginPath();c.arc(0,-1,5,-Math.PI/2,Math.PI/2);c.fillStyle='#ffe397';c.fill();
    for(let j=-2;j<=2;j++){
      const a=j*.56;
      line(c,[6*Math.cos(a),-1+6*Math.sin(a),9*Math.cos(a),-1+9*Math.sin(a)],'#f4cf77',1.4);
    }
    c.restore();
    for(let j=0;j<9;j++){
      const v=phase(t,.34+.03*j,.58+.038*j);
      c.save();c.globalAlpha*=Math.sin(v*Math.PI);
      oval(c,side*(16*open+2*Math.sin(j)),4+v*17,1.1,1.7,'#f5da9e');c.restore();
    }
  }
}

function mazePass(c:Brush,t:number) {
  const unlock=phase(t,.60,.84);
  c.save();c.translate(0,1);c.transform(1,-.07,.06,.79,0,0);
  // Cut into the descending stair treads, following their perspective.
  panel(c,[-18,-15,-10,-21,13,-19,18,-9,21,12,11,18,-10,18,-19,9],'#58402e','#775d42',.85);
  const route=[0,19,0,5,-10,5,-10,-10,2,-10,2,-3,11,-3,11,-16];
  for(const points of [[-14,13,-14,-14,6,-14,6,-7],[5,14,5,1,15,1,15,-14],[-6,1,-6,-6,-2,-6,-2,1],[-14,10,-5,10,-5,14]]) {
    line(c,points,'#30241c',4);line(c,points,'#b58d5e',1.45);
  }
  line(c,[7+10*unlock,-14,15+10*unlock,-14],'#ecc487',3);
  c.setLineDash([90*phase(t,.07,.68),110]);line(c,route,'#ffdd91',2.15);
  c.restore();
}

function wyrmVent(c:Brush,t:number) {
  const cool=phase(t,.32,.80);
  for(const side of sides){
    c.save();c.scale(side,1);c.globalAlpha*=1-cool;
    const seam=[0,-24,3,-31,12,-33,15,-39,21,-36];
    line(c,seam,'#8c4327',4);line(c,seam,'#ffb45b',1.8);
    line(c,[12,-33,19,-29,28,-28,32,-19],'#df7640',1.6);c.restore();
  }
  for(let j=0;j<14;j++){
    const u=phase(t,.09+(j%5)*.077,.56+(j%7)*.062);
    c.save();c.globalAlpha*=Math.sin(u*Math.PI);
    oval(c,(j-7)*2.7+u*8+3*Math.sin(j+5*u),-23-(13+j%5*4)*u,1,1.9,j%3?'#ffa04b':'#ffe8a8',u);c.restore();
  }
}

function silkCurtain(c:Brush,t:number) {
  for(const side of sides){
    c.save();c.scale(side,1);
    const u=phase(t,.10,.75);
    for(let j=0;j<5;j++){
      const x=3+j*3.6,tip=(1-u)*(.3+j*3)+u*(17+j);
      const y=13-j*3-11*u;
      thread(c,x,-18+j,tip-6*(1-u),-7,tip,y,'#e3dfd1',1.15);
    }
    for(let j=0;j<4;j++){
      const y=-12+j*6,x=17*phase(t,.1+.045*j,.58+.055*j);
      thread(c,18,y,9+x*.5,y+6,x,y+1,'#b5b7aa',1.2);
      oval(c,x,y+1,1.2,1.2,'#f3eed8');
    }
    c.restore();
  }
}

function roostCinders(c:Brush,t:number) {
  for(let j=0;j<9;j++){
    const u=phase(t,.065+j*.034,.58+j*.046);
    c.save();c.globalAlpha*=Math.sin(u*Math.PI);
    c.translate(-24+6*j+u*(18+j%4*5),-8+16*u-21*Math.sin(u*Math.PI)*(j%3+1)/3);
    c.rotate(j*.8+u*4);c.scale(.2+.8*Math.abs(Math.cos(u*Math.PI)),1);
    panel(c,[-4,-3,0,-5,4,-3,3,1,0,6,-3,1],j%2?'#973f2e':'#ad6341','#522e24',.9);
    line(c,[-3,-2,0,-4,3,-2],'#edbc78',1.25);
    line(c,[0,-3,0,4],'#c58554',.85);c.restore();
  }
  for(let j=0;j<3;j++){
    const v=phase(t,.15+j*.08,.59+j*.08);
    c.save();c.globalAlpha*=.65*Math.sin(v*Math.PI);
    thread(c,-23+v*33,-13+j*5,0+v*25,-24+j*5,16+v*30,-15+j*5,'#d9b690',1.1);c.restore();
  }
}

function trenchAir(c:Brush,t:number) {
  const open=phase(t,.12,.66);
  for(const side of sides){
    c.save();c.scale(side,1);c.translate(14+8*open,-4);c.rotate(open*.55);
    thread(c,-3,-14,9,0,-5,17,'#537486',4);
    for(let j=0;j<4;j++){
      const y=j*6-10,x=2-Math.abs(j-1.5)*2;
      panel(c,[x,y,x-8+j*.8,y+5,x+1,y+4],'#b3d3ce','#456472',.9);
    }
    c.restore();
  }
  for(let j=0;j<11;j++){
    const u=phase(t,.12+j*.038,.52+j*.044),x=8*Math.sin(j*2.3+u*3),y=7-(34+10*(j%3))*u;
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    const r=1.5+(j%4)*.7+u;
    rim(c,x,y,r,r,0,'#8fc6d8');oval(c,x-r*.4,y-r*.48,1.1,.9,'#e3ffff');c.restore();
  }
}

function kilnShards(c:Brush,t:number) {
  for(let j=0;j<8;j++){
    const a=(.99+j*.145)*Math.PI,u=phase(t,.15+j*.038,.51+j*.05);
    const x=18*Math.cos(a),y=15*Math.sin(a);
    c.save();c.translate(x*(1+.5*u),y*(1-u)+u*(12+j%3*2)-5*Math.sin(u*Math.PI));c.rotate(a+u*(j%2?1:-1)*1.7);
    panel(c,[-4,-3,-1,-5,4,-4,6,3,0,5,-4,4],'#ac5735','#633421',.95);
    line(c,[2,-3,3,0,2,4],'#f6b364',1.7);
    line(c,[-2,-3,-2,2],'#754031',1);c.restore();
  }
}

function bowerOpen(c:Brush,t:number) {
  const u=phase(t,.12,.77);
  for(const side of sides){
    c.save();c.scale(side,1);c.translate(17,-10);c.rotate(-1.18*u);
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-20,-9,-26,14,-20,25);
    c.lineTo(-14,17);c.lineTo(-10,19);c.lineTo(-9,11);c.lineTo(-5,12);
    c.lineTo(-4,6);c.lineTo(2,4);c.closePath();c.fillStyle='#638943';c.fill();c.strokeStyle='#30432d';c.lineWidth=1.4;c.stroke();
    thread(c,0,1,-16,0,-20,24,'#c6d783',1.9);
    for(let j=0;j<3;j++)line(c,[-7-j*4,3+j*4,-9-j*4,8+j*4],'#94b861',1.2);
    c.restore();
  }
}

function herdDust(c:Brush,t:number) {
  for(let j=0;j<5;j++){
    const u=phase(t,.045+j*.098,.59+j*.098);
    const x=(j%2?7:-7)+2*j-4,y=-13+10*j;
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    for(const side of sides){
      oval(c,x+side*3,y,2.65,5.1,'#261d16',-side*.24);
      thread(c,x+side*4.6,y-4,x+side*7,y,x+side*2.5,y+5,'#f7d293',1.9);
    }
    for(let i=0;i<7;i++){
      c.save();c.globalAlpha*=.7*(1-u);
      oval(c,x+(i-3)*(1+4*u),y+5-5*u+(i%3)*3,2+5*u,1.5+u,'#c8a879');c.restore();
    }
    c.restore();
  }
}

function glacierSplit(c:Brush,t:number) {
  const split=phase(t,.24,.74);
  for(const side of sides){
    c.save();c.scale(side,1);c.translate(10*split,6*split);
    panel(c,[0,-39,12,-36,24,-26,18,-16,11,-23,0,-24,4,-29,-1,-32],'#56869e','#7db5cb');
    panel(c,[0,-39,12,-36,18,-30,4,-29,-1,-32],'#9bcadb','#bde8f2',.7);
    line(c,[19,-20,15,-26,7,-30],'#83b5c5',1.4);
    c.setLineDash([23*phase(t,.05,.37),36]);
    line(c,[0,-40,-1,-32,4,-29,0,-23],'#e1feff',2.3);c.restore();
    for(let j=0;j<4;j++){
      const v=phase(t,.29+.052*j,.62+.065*j);
      c.save();c.globalAlpha*=Math.sin(v*Math.PI);c.translate(side*(3+j*4+6*v),-26+34*v*v);c.rotate(v*5+j);
      panel(c,[-2,-3,2,-1,1,4],'#9ccedc','#aadbeb',.6);c.restore();
    }
  }
}

function huntTrail(c:Brush,t:number) {
  for(const side of sides){
    c.save();c.scale(side,1);
    const u=phase(t,.14,.76);
    const rack=[2,-6,12,-10,19,-19,23,-31];
    line(c,rack,'#857760',3.1);
    line(c,[13,-11,12,-20,9,-24],'#b9aa88',2);
    line(c,[19,-19,16,-25,17,-30],'#b9aa88',1.9);
    c.save();c.globalAlpha*=1-u;
    line(c,rack,'#c7e9c7',1.6);c.restore();
    const x=23-21*u,y=-31+25*u;
    thread(c,x,y,x+7,-10-13*(1-u),x+4,y-7,'#90c9ac',1.6);
    oval(c,x,y,2.5,2.5,'#e0ffdd');c.restore();
  }
}

function ebbWrack(c:Brush,t:number) {
  const u=phase(t,.15,.88);
  for(const side of sides){
    c.save();c.scale(side,1);
    for(let j=0;j<3;j++){
      const x=16+j*4;
      thread(c,x,5,x-8+12*u,14,x+5+4*u,21-j*4,'#49765a',2.5);
      oval(c,x+3,13-j*3,4,1.8,'#86a074',.9);
    }
    c.restore();
  }
  const front=3+10*Math.sin(phase(t,.02,.48)*Math.PI)-14*u;
  c.save();c.globalAlpha*=1-u;
  c.beginPath();c.moveTo(-17,-13);c.lineTo(17,-13);c.lineTo(23,front);
  c.bezierCurveTo(10,front-4,4,front+10,-22,front-1);c.closePath();c.fillStyle='#427d7b';c.fill();
  for(let j=0;j<18;j++){
    const y=front+Math.sin(j*.38)*3+Math.cos(j*2.7+7*t)*1.5;
    oval(c,(j-8.5)*2.55,y,2.7,1.6,j%2?'#a6d5c4':'#deefdd');
    oval(c,(j-8.5)*2.6,y-4-j%3,1,.75,'#96c4bc');
  }
  c.restore();
}

function drumQuiet(c:Brush,t:number) {
  const pulse=Math.sin(phase(t,.08,.34)*Math.PI)+.56*Math.sin(phase(t,.37,.62)*Math.PI);
  const slack=phase(t,.44,.82),height=7+3*pulse;
  // Stretch the membrane between paired pegs in the entrance rim.
  const y=-3+slack*5;
  for(let j=0;j<12;j++){
    const a=tau*j/12,x=Math.cos(a),dy=Math.sin(a);
    const px=22*x,py=-3+16*dy;
    thread(c,px,py,18*x,py+slack*9,14*x,y+dy*height,'#d9b88c',1.5);
    oval(c,px,py,1.85,1.5,'#835c45');oval(c,px-.3,py-.6,1.15,.6,'#ffe0a5');
  }
  oval(c,0,y,15,height,'#b37554');
  rim(c,0,y,15,height,0,'#eec28f',1.7);
  for(let j=0;j<3;j++){
    const r=4+j*3+pulse*2;
    rim(c,0,y,r,r*.56,0,'#dc956b',1.05);
  }
  c.save();c.globalAlpha*=pulse;
  rim(c,0,y,5+pulse*8,3+pulse*5,0,'#ffd8a4',1.6);
  c.restore();
  for(const side of sides){
    c.save();c.globalAlpha*=pulse;
    thread(c,side*20,-11,side*(21+9*pulse),-4,side*21,5,'#ffe1ad',1.7);c.restore();
  }
}

function windlassLift(c:Brush,t:number) {
  const lift=phase(t,.12,.8);
  c.save();c.beginPath();c.rect(-18,-19,36,36);c.clip();
  c.translate(0,-34*lift);
  for(let j=-2;j<=2;j++){
    const x=j*6;
    panel(c,[x-1.5,-19,x+1.5,-19,x+1.5,9,x,14,x-1.5,9],'#6c625d','#2e2927',1);
    line(c,[x-.6,-16,x-.6,9],'#b3a189',.95);
  }
  line(c,[-16,4,16,4],'#977759',3);
  for(let j=0;j<5;j++)oval(c,(j-2)*6,4,1,1,'#e8cf9e');
  c.restore();
  panel(c,[-18,-22,18,-22,18,-16,-18,-16],'#815337','#493126');
  for(let i=-3;i<=3;i++){
    const y=-19+2*Math.sin(i+17*lift);
    rim(c,i*3,y,1.6,3.3,.17,'#c29567',1.4);
  }
  c.save();c.translate(17,-19);c.rotate(lift*tau*1.5);
  line(c,[-6,0,6,0],'#b18155',2.8);oval(c,5,0,2,2,'#edc883');c.restore();
}

function geodeVein(c:Brush,t:number) {
  for(const side of sides){
    c.save();c.scale(side,1);
    for(let i=0;i<5;i++){
      const u=phase(t,.12+i*.09,.48+i*.09);
      c.save();c.translate(12+6*u+4*Math.sin(i*.74),-17+7*i);
      c.rotate(1.1+.16*i-1.4*u);
      panel(c,[-4,0,-3,-7,0,-12,4,-8,4,1],'#576fac','#304065');
      panel(c,[-3,0,-3,-7,0,-12,1,-3],'#95abdf','#7a93cd',.65);
      c.globalAlpha*=Math.sin(u*Math.PI);
      line(c,[-3,-7,0,-12,3,-8],'#e7fbff',2.3);
      line(c,[-7,-6,7,-6],'#c7edff',1.4);c.restore();
    }
    c.restore();
  }
}

function waxFlow(c:Brush,t:number) {
  for(let j=0;j<7;j++){
    const offset=j-3,u=phase(t,.09+.1*Math.abs(offset),.42+.11*Math.abs(offset));
    const x=offset*5.8,y=-15+(j%2)*4;
    const cell:number[]=[];
    for(let i=0;i<6;i++)cell.push(x+4*Math.cos(i*tau/6),y+4.2*Math.sin(i*tau/6));
    panel(c,cell,'#73491f','#e5b75f',1.4);
    c.save();c.globalAlpha*=1-u;oval(c,x,y,3,3.1,'#f1c76b');c.restore();
    const fall=phase(t,.14+.085*Math.abs(offset),.58+.082*Math.abs(offset)),dy=23*fall*fall;
    c.save();c.globalAlpha*=Math.sin(fall*Math.PI);
    thread(c,x,y,x+1,y+dy*.25,x,y+dy,'#e8a037',1.9-fall);
    oval(c,x,y+dy,2.4,3.7,'#f9b948');oval(c,x-.8,y+dy-1,.7,1.3,'#fff0b2');c.restore();
  }
}

function larderGrass(c:Brush,t:number) {
  c.save();c.globalAlpha*=1-phase(t,.24,.66);
  for(let j=0;j<3;j++){
    const x=(j-1)*5;
    thread(c,x-4,-15,x+1,-4,x+4,8,'#d4965c',2.4);
    thread(c,x-4,-15,x+1,-4,x+3,5,'#ffe1a0',.85);
  }
  c.restore();
  for(const side of sides){
    c.save();c.scale(side,1);
    for(let j=0;j<6;j++){
      const u=phase(t,.1+.045*j,.58+.05*j),x=15+j*2;
      const tip=x-11+u*(4+j*2.7)+3*Math.sin(u*Math.PI*2),y=9-(11+4*(j%4))*u;
      thread(c,x,14,tip-4,5,tip,y,j%2?'#806938':'#b4a264',1.6);
      oval(c,tip,y,1.35,4.4,'#d8c485',.9-u*(.8+j*.1));
    }
    c.restore();
  }
}

function middenScatter(c:Brush,t:number) {
  for(const side of sides){
    const fall=phase(t,.13,.57);
    c.save();c.scale(side,1);
    thread(c,19,-17,14,-13,1+20*fall,-19+15*fall,'#b98651',2.2);
    for(let j=0;j<5;j++){
      const u=phase(t,.11+j*.055,.59+j*.057);
      const bounce=Math.abs(Math.sin(u*Math.PI*2))*6*(1-u);
      c.save();c.translate(2+j*4+u*(19-j),-18+u*(26-j*2)-bounce);c.rotate(.48*j+u*(1+j));
      if(j%2===0){
        line(c,[0,-3,0,3],'#dec49b',2.5);
        for(const k of sides){
          oval(c,-1.2,k*3,1.65,1.7,'#e0cba9');oval(c,1.2,k*3,1.65,1.7,'#e0cba9');
        }
      }else{
        oval(c,0,0,2.6,3,'#a8553e');oval(c,-.7,-.8,1.2,.9,'#ecae69');
      }
      c.restore();
    }
    c.restore();
  }
}

function watchHush(c:Brush,t:number) {
  const descend=phase(t,.3,.84);
  c.save();c.scale(-1,1);c.translate(0,-24+6*descend);c.rotate(.35*descend);
  for(const side of sides){
    thread(c,side*8,3,side*11,8,side*17,7-descend*3,'#685341',3.5);
    line(c,[side*9,3,side*15,7-descend*3],'#a9845c',1.3);
  }
  c.beginPath();c.moveTo(-17,-1);c.bezierCurveTo(-4,4,5,1,12,-12);
  c.lineTo(20,-1);c.bezierCurveTo(8,10,-9,8,-17,2);c.closePath();
  c.fillStyle='#c8a36a';c.fill();c.strokeStyle='#584332';c.lineWidth=1.6;c.stroke();
  line(c,[-14,1,-6,3,2,2,9,-1],'#f2db9a',1.45);
  for(const x of [-5,3])line(c,[x,1,x+1,6],'#765137',2.4);
  oval(c,16,-6,4,8,'#66482f',-.6);rim(c,16,-6,4,8,-.6,'#e6bd77',1.9);
  for(let j=0;j<3;j++){
    const u=phase(t,.06+j*.11,.38+j*.11),x=20+u*15;
    c.save();c.globalAlpha*=(1-u)*Math.sin(u*Math.PI);
    thread(c,x-2,-14-u*7,x+8,-9-u*3,x+3,1,'#ffe8ac',2.2-j*.35);c.restore();
  }
  c.restore();
}

const painters: Record<DenReturn,(c:Brush,t:number)=>void> = {
  seedRelease,kennelSlack,organRest,cruciblePour,sumpDrain,mawThaw,hagBroom,sphinxAnswer,mazePass,
  wyrmVent,silkCurtain,roostCinders,trenchAir,kilnShards,bowerOpen,herdDust,glacierSplit,huntTrail,
  ebbWrack,drumQuiet,windlassLift,geodeVein,waxFlow,larderGrass,middenScatter,watchHush,
};

export function paintDenReturn(c:Brush,f:EffectVoiceFlash,t:number,form:DenReturn) {
  // Work in the same local space as the entrance painter. The stone arch rises
  // behind its threshold, while an open shaft is centered on the doorway.
  const scale=f.radius/26;
  c.save();
  c.translate(f.pos.x,f.pos.y);c.scale(scale,scale);
  c.lineCap='round';c.lineJoin='round';
  c.globalAlpha*=phase(t,0,.14)*(1-phase(t,.72,1));
  painters[form](c,t);
  c.restore();
}
