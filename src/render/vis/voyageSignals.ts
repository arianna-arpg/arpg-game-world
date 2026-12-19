import type { VoyageArt } from '../../data/voyageSignals';
import type { EffectVoiceFlash } from './effectVoice';

type Brush = CanvasRenderingContext2D;
const tau = 2 * Math.PI;
function ease(t:number) { const u=Math.max(0,Math.min(1,t)); return u*u*(3-2*u); }
function oval(c:Brush,x:number,y:number,rx:number,ry:number,color:string,rot=0) {
  c.beginPath(); c.ellipse(x,y,rx,ry,rot,0,tau); c.fillStyle=color; c.fill();
}
function cord(c:Brush,x:number,y:number,cx:number,cy:number,ex:number,ey:number,color:string,width:number) {
  c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(cx,cy,ex,ey); c.strokeStyle=color; c.lineWidth=width; c.stroke();
}
function cleat(c:Brush,x:number,y:number) {
  oval(c,x,y+2,6,2.2,'#494c4b');
  cord(c,x,y+1,x-1,y-2,x,y-5,'#655e52',3);
  cord(c,x-5,y-5,x,y-3,x+5,y-5,'#dac8a7',2.2);
}
function seaSpray(c:Brush,n:number,x:number,y:number,t:number,dir:number,color:string){
  for(let j=0;j<n;j++){
    const u=(t*1.45+j/n)%1;
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    oval(c,x+dir*(3+u*(7+j)),y-(6+j)*Math.sin(u*Math.PI)+4*u, .8,1.4,color,dir*.4);c.restore();
  }
}
function sail(c:Brush,t:number,ink:string) {
  const filled=ease(t/.57),flutter=Math.sin(t*10)*1.7;
  cord(c,-1,4,0,-11,1,-28,'#6e9698',1.8);
  c.beginPath();c.moveTo(1,-27);c.quadraticCurveTo(-2-12*filled,-18,-4-12*filled,-3);
  c.lineTo(-9*filled,-6+flutter);c.lineTo(-7*filled,-3);c.lineTo(-4*filled,-7);c.lineTo(0,-5);
  c.closePath();c.fillStyle=ink;c.fill();
  c.beginPath();c.moveTo(3,-23);c.quadraticCurveTo(13*filled,-18,16*filled,-6);
  c.quadraticCurveTo(8,-8,3,-5);c.closePath();c.fillStyle='#80b6b5';c.fill();
  for(let j=0;j<3;j++)cord(c,1,-26+j*5,6,-30+j*5+flutter,12+j*2,-27+j*5,'#d4eae1',.8);
}
export function paintVoyage(c:Brush,f:EffectVoiceFlash,t:number,art:VoyageArt):void {
  const open=ease(t/.56),settle=ease((t-.28)/.5);
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  c.globalAlpha*=ease(t/.135)*(1-ease((t-.73)/.27));
  if(art.bearing){
    const a=f.chartBearing??0;c.globalAlpha*=f.omenAlpha??1;
    c.save();c.rotate(a);cord(c,-2,1,3,2,10,0,'#d7eae6',1.3);c.restore();
    c.scale(.60,.60);
  }else c.scale(f.radius/38,f.radius/38);
  switch(art.beat){
    case 'castoff':
      c.rotate(f.facing??0);
      for(const s of [-1,1]){
        const reach=10+open*34;
        for(let j=0;j<15;j++){
          const u=j/15,x=7-reach*u,y=s*(3+16*u*(1.55-.55*u));
          const swell=Math.sin((u-t*.6)*15)*u*1.5;
          c.save();c.globalAlpha*=(1-u*.89)*(.7+.3*Math.cos(u*15-t*4));
          oval(c,x,y+swell,3.4-1.3*u,1.4+.4*Math.sin(u*8),'#b2d8d9',-s*.36);
          if(j%2===0)oval(c,x-2,y+s*(2.2+swell),1.7,.66,'#e0efea',-s*.28);
          c.restore();
        }
        seaSpray(c,4,5,s*5,t,-1,'#b9dedb');
      }break;
    case 'harbor':{
      c.translate(13,3);cleat(c,7,2);
      const throwLine=ease(t/.43),taut=ease((t-.46)/.25);
      cord(c,-25,10,-22,-12*(1-taut),-24+31*throwLine,3-4*throwLine,'#76543c',3);
      cord(c,-25,9,-22,-13*(1-taut),-24+31*throwLine,2-4*throwLine,'#ecd29b',1.6);
      c.beginPath();c.ellipse(7,-2,3+6*(1-taut),2.2,.12,0,tau*throwLine);
      c.strokeStyle='#e7bc80';c.lineWidth=1.6;c.stroke();break;}
    case 'breakers':
      c.rotate(f.facing??0);
      for(let j=-2;j<=2;j++){
        const y=j*9,swash=4+Math.sin(t*6+j*.8)*4;
        c.beginPath();c.moveTo(-6,y+5);c.quadraticCurveTo(-5,y-4,-1+(j%2)*2,y-6);
        c.lineTo(2,y+4);c.closePath();c.fillStyle=j%2?'#546574':'#485c6c';c.fill();
        cord(c,swash+5,y-7,swash-5,y,swash+2,y+6,'#8eb4be',4);
        cord(c,swash+3,y-6,swash-4,y-1,swash+1,y+3,'#f1f1e9',1.8);
        if(j%2===0)seaSpray(c,4,swash,y,t,1,'#d2e6e9');
      }break;
    case 'sighting':
      if(!art.bearing){c.translate(0,-5);c.scale(1.14,1.14);}
      sail(c,t,'#c7ded2');break;
    case 'boarding':{
      const catchHook=ease(t/.44),pull=ease((t-.45)/.39);
      c.translate(-8,9);const x=-17+34*catchHook,y=5-18*catchHook-8*Math.sin(Math.PI*catchHook);
      cord(c,-22,10,-3,23*(1-pull),x,y,'#544f50',3);
      cord(c,-22,9,-3,22*(1-pull),x,y,'#c1b899',1.6);
      c.translate(x,y);c.rotate(-1+.8*pull);
      cord(c,0,3,0,0,0,-9,'#c9d7d2',2.8);
      for(const s of [-1,1])cord(c,0,-8,s*6,-10,s*6,-4,'#91aca9',2.2);
      break;}
    case 'court':{
      c.translate(0,13);
      const drop=ease(t/.57);
      for(let j=0;j<7;j++){
        const u=ease(drop*1.65-j*.122),y=-22+j*6;
        if(!u)continue;
        c.save();c.translate(0,y-7*(1-u));c.scale(1,u);
        c.fillStyle=j%2?'#526765':'#5c7571';c.fillRect(-12,-2,24,4.4);
        cord(c,-12,-1,-2,-1.8,12,-1,'#c3d2bd',1.2);
        if(j%2)seaSpray(c,3,11,0,t,1,'#b2d4cd');c.restore();
      }
      for(const s of [-1,1])cord(c,s*13,-22,s*16,-20+19*drop,s*13,-22+36*drop,'#a2ad92',1.35);
      break;}
    case 'retreat':{
      c.translate(0,4);
      oval(c,-9,5,6,2.2,'#454644');c.fillStyle='#817663';c.fillRect(-12,-4,6,9);
      oval(c,-9,-4,4.6,1.8,'#c6b699');
      const slip=ease((t-.17)/.63),tip=-9+slip*29,high=1-12*Math.sin(Math.PI*slip);
      for(let j=0;j<2;j++){
        c.beginPath();c.ellipse(tip+j,high+j*1.5,7-4.5*slip,3.4,-.42*slip,0,tau);
        c.strokeStyle=j?'#b29e7c':'#f1d8a9';c.lineWidth=2.1;c.stroke();
      }
      cord(c,tip+4,high,17,-7+12*Math.sin(t*8),29,-13,'#665c52',3.6);
      cord(c,tip+4,high-1,17,-8+12*Math.sin(t*8),29,-14,'#dcc598',1.7);
      seaSpray(c,6,tip,high,t,-1,'#cfebe2');break;}
    case 'beastfang':{
      c.translate(9,7);const press=ease(t/.35);
      oval(c,-1,1,10*press,7*press,'#b1986c',-.17);
      oval(c,0,0,9*press,6*press,'#514234',-.17);
      for(let j=0;j<4;j++){
        const x=(j-1.5)*5.4,y=-8+Math.abs(j-1.5)*2;
        oval(c,x-1,y+.6,3.15*press,4.25*press,'#bb9e72',.12*(j-1.5));
        oval(c,x,y,2.65*press,3.8*press,'#514533',.12*(j-1.5));
        cord(c,x,y-3,x+1,y-6,x+3*settle,y-3-9*settle,'#c5ab7a',1.5);
      }break;}
    case 'corsair':{
      c.translate(13,8);
      cord(c,-4,4,-3,-10,0,-29,'#b49967',2);
      const end=3+21*open,wave=Math.sin(t*9)*2;
      c.beginPath();c.moveTo(0,-26);c.quadraticCurveTo(end*.5,-29+wave,end,-25);
      c.lineTo(end-4,-20+wave);c.lineTo(end,-15);c.quadraticCurveTo(end*.4,-20+wave,-1,-15);c.closePath();
      c.fillStyle='#322f38';c.fill();c.strokeStyle='#beab82';c.lineWidth=.9;c.stroke();
      if(open>.2){c.save();c.globalAlpha*=open;cord(c,4,-18,7,-20+wave,12,-23+wave,'#e1cea7',1.7);c.restore();}break;}
    case 'reliquary':{
      c.translate(10,8);for(let i=0;i<3;i++){
        const w=12-i*3,y=4-i*4*open;
        c.fillStyle=['#495859','#617171','#788383'][i];c.fillRect(-w,y,w*2,4);
        cord(c,-w,y,0,y-1,w,y,'#a9b8af',1);
      }
      for(let j=-2;j<=2;j++){
        const h=(12-Math.abs(j)*2)*open,x=j*2;
        cord(c,0,-6,x,-5-h,x*1.4+Math.sin(t*6+j),-7-h,'#b4d8cf',1.8);
      }break;}
    case 'atoll':{
      c.translate(10,8);
      for(let j=0;j<4;j++){
        const u=(t*.96+j/4)%1;c.save();c.globalAlpha*=Math.sin(Math.PI*u)*.74;
        oval(c,8*u+Math.sin(u*5)*2,-8-15*u,2+4*u,1.7+4*u,'#e0d5bd');c.restore();
      }
      c.beginPath();c.moveTo(-15,5);c.quadraticCurveTo(-8,2,-5,-4-5*open);c.lineTo(5,-4-4*open);
      c.quadraticCurveTo(9,2,16,5);c.closePath();c.fillStyle='#59483e';c.fill();
      oval(c,0,-4-4*open,5,1.7,'#f3ab63');
      cord(c,1,-6,4,-3,4,1,'#ec8457',1.4);break;}
    case 'siren':
      c.translate(11,3);
      for(let j=0;j<3;j++){
        const u=(t*.86+j/3)%1,y=-16+u*28,x=(j-1)*10;
        c.save();c.globalAlpha*=Math.sin(Math.PI*u);
        oval(c,x,y-5,2.2,2.7,'#c1cfd4');
        c.beginPath();c.moveTo(x-4,y+3);c.quadraticCurveTo(x-3,y-5,x,y-3);
        c.quadraticCurveTo(x+4,y-3,x+6,y+4);c.fillStyle='#809ba9';c.fill();
        cord(c,x-7,y+3,x-4,y,x,y+1,'#c6dadd',1.6);
        cord(c,x,y+1,x+3,y+3,x+7,y+2,'#d9e7e1',1.2);c.restore();
      }break;
    case 'refuge':
      c.translate(10,9);
      for(const side of [-1,1]){
        const h=(side<0?17:22)*open,bend=(side<0?14:11)*open;
        cord(c,0,4,side*1,-h,side*bend,-h,'#829768',2);
        for(let j=1;j<=5;j++){
          const u=j/6,spread=ease(open*2-u);
          const x=side*bend*u*u,y=4-(h+4)*u*(2-u);
          oval(c,x-side*2*spread,y-1,3.4*spread,1.3*spread,'#c3d998',side*.82);
          oval(c,x+side*2*spread,y+1,3.1*spread,1.4*spread,'#85aa77',-side*.4);
        }
      }break;
    case 'leviathan':{
      c.translate(6,7);
      cord(c,-22,6,0,-3,16,-1,'#8a9489',2.6);
      for(let j=0;j<5;j++){
        const x=-17+j*6,p=ease(t*2.6-j*.17),y=2-2*Math.sin(j*.65+t*3);
        const h=(7+5*Math.sin(j/4*Math.PI))*p;
        // Broken tips turn inward on one side of the spine.
        cord(c,x,y,x-4,y-h,x+1.3,y-h-1,'#c1c3aa',2.1);
        if(j%2===0)cord(c,x,y,x+1,y+4*p,x+4,y+5*p,'#979f92',1.7);
        oval(c,x,y,2.5,1.65,'#a4aa9a');
      }
      c.beginPath();c.moveTo(8,1);c.quadraticCurveTo(14,-10,21,-6);c.lineTo(28,-1);c.lineTo(16,2);c.closePath();
      c.fillStyle='#929a8e';c.fill();const lid=ease((t-.36)/.25);
      oval(c,17,-4,3.2,1.8*lid,'#f4b65f');oval(c,17,-4,.9,1.6*lid,'#403d3e');break;}
  }
  c.restore();
}
