import { basinWater } from '../waterSurface';

// Shared by the reference frames and by the offline viewer. Local origin
// is the foot of a prop on a 204 by 136 plate, at (102, 81).
export const Rites=(()=>{
 const {sin,cos,min,max,PI}=Math,T=2*PI;
 const ink='#231a26',foam='#cffff1';
 function kit(c){
  c.lineCap=c.lineJoin='round';
  function finish(p,f,s,w){
   if(f){c.fillStyle=f;c.fill(p)}
   if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke(p)}
  }
  function path(d,f,s,w=1){finish(new Path2D(d),f,s,w)}
  function oval(x,y,r,h,f,s,w=1){
   const p=new Path2D();p.ellipse(x,y,r,h,0,0,T);finish(p,f,s,w)
  }
  function wash(x,y,w,h,col){
   c.save();c.translate(x,y);c.scale(w,h);
   const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  return {path,oval,wash}
 }
 function flame(c,t){
  c.save();
  const {wash,path}=kit(c),f=.55*sin(5*t)+.25*cos(12*t)+.13*sin(19*t);
  wash(-1,-41,44+f*5,49+f*4,'#ffac32aa');wash(-1,-33,21,27,'#ffec869e');
  path('M-1 -25Q0 -29 -1 -33',null,'#452627',1.8);
  c.translate(-1,-31);c.transform(1,0,.13*f,1+.075*f,0,0);
  path('M0 1C-10 -2 -7 -11 -4 -16Q-4 -10 -2 -11Q4 -17 0 -26C5 -23 9 -16 7 -10Q10 -10 10 -14Q10 0 0 1Z','#ff8128','#8e3821',1.25);
  path('M-1 0C-6 -5 0 -10 3 -17Q12 -3 -1 0Z','#ffe574');
  path('M0 0Q-4 -3 3 -10Q6 -2 0 0Z','#fffce0');
  c.restore()
 }
 function bell(c,t,fin=true){
  c.save();
  const {wash,path,oval}=kit(c),a=(t+.1)%4.7;
  const energy=Math.exp(-a*1.36);
  wash(0,6,26+energy*8,24,'#5affd274');
  if(fin&&a>.23&&a<1.65){
   const v=(a-.23)/1.42;c.globalAlpha=.65*(1-v);
   oval(0,10,10+32*v,4+16*v,null,'#acffd7',1.25);c.globalAlpha=1
  }
  c.translate(0,-39);c.rotate(.29*sin(a*8.5)*energy+.022*sin(t*2));
  path('M0 0L0 16',null,ink,3);
  oval(0,8,2.4,3,'#9e4341',ink,1);
  oval(0,16,3.5,4,null,'#eac884',1.7);
  const g=c.createLinearGradient(-11,0,11,0);
  for(const [u,s] of [[0,'#1b3538'],[.33,'#a0cbb0'],[.6,'#517566'],[1,'#20353b']])g.addColorStop(u,s);
  path('M-12 37Q-8 33 -8 25C-8 16 7 15 8 25Q8 34 12 37Z',g,ink,2);
  path('M-8 26Q0 22 8 26M-10 34Q0 30 10 34',null,'#ccad6f',1.35);
  path('M0 24L-3 28L1 29L-1 34',null,ink,1.45);
  oval(0,37,12,3.6,ink,'#d7c083',1.15);
  oval(-sin(a*10)*4*energy,39,2.6,3.1,'#a3ffd2',ink,1.25);
  c.restore()
 }
 function charges(id){return id.endsWith('_dry')?0:id.endsWith('_half')?1:2}
 function water(c,k,fill,t,draw=0,moving=true,pos){
  if(fill<=.001)return;
  c.save();
  const {path,oval,wash}=kit(c);
  const w=k==='pitcher'||k==='cistern'?25:k==='chalice'?29:33;
  const y=k==='chalice'||k==='laver'?-12:-6;
  const high=max(0,fill-1),remaining=min(1,fill),u=(w-9+high*5)*Math.sqrt(remaining);
  const v=y+8-3*remaining-5*high,h=(7.7+4.6*high)*Math.sqrt(remaining);
  const g=c.createLinearGradient(0,v-h,0,v+h);
  g.addColorStop(0,'#113650');g.addColorStop(.4,'#16647d');g.addColorStop(1,'#78dfc3');
  c.save();
  c.beginPath();c.ellipse(0,y,w-2.5,14.3,0,0,T);c.clip();
  if(high<.99){
   c.globalAlpha=(1-high)*remaining;
   oval(0,y+1,w-5,11,null,'#35767e95',1.6);c.globalAlpha=1
  }
  c.beginPath();c.ellipse(0,v,u,h,0,0,T);c.fillStyle=g;c.fill();c.strokeStyle='#112c3f';c.lineWidth=1.2;c.stroke();c.clip();
  if(pos){c.save();c.translate(0,v);basinWater(c,pos,t,u,h);c.restore()}
  wash(-u*.43,v-2,13,6,'#7bfde468');
  // Two rings at the brim, one slow ring after the first draught.
  function ring(x,y,age,opacity,span=1){
   if(age<0||age>1||opacity<=0)return;
   c.save();c.globalAlpha=min(1,opacity*Math.pow(1-age,.85));
   const r=1+age*span*u;
   oval(x,y,r,r*.41,null,foam,1.15);
   c.restore()
  }
  const speed=1.9+.81*(1-high);
  ring(-4,v,(t/speed+.39)%1,.84);ring(5,v+1,(t/1.9+.82)%1,.82*high);
  if(draw>0)ring(2,v,1-draw,.97,1.34);
  for(let i=0;i<3;i++){
   const x=(i-1)*u*.53+sin(t*1.4+i)*1.3,Y=v+h*(i===1?.55:-.34);
   const h1=(.55+.45*sin(t*3.7+i*(moving?T/3:19)))*(1+high);
   oval(x,Y,2+h1,.55,'#d1fff6be');
   if(high>.35&&h1>(moving?1.57:1.3)){
    c.save();c.translate(x,Y);const q=moving?h1*.68:h1;c.scale(q,q);
    path('M0 -2.5L.42 -.5L2 0L.4 .37L0 2.5L-.4 .37L-2 0L-.45 -.48Z','#ffffdc');c.restore()
   }
  }
  // The falling drop is only present in the moving preview. Each source
  // starts on a physical lip, and the impact follows the current surface.
  const pin={heartwood:[4,-31],stalagmite:[-3,-30],spring:[2,-28]}[k];
  const beat=(t+.22)%2.17;
  if(pin&&moving)ring(pin[0],v,beat-.88,remaining,1.16);
  c.restore();
  if(pin&&moving&&beat<.88&&remaining>.6){
   const [x,Y]=pin,b=max(0,(beat-.52)/.36);
   const r=min(1,beat/.51)*1.95;
   c.save();c.translate(x,Y+b*b*(v-Y));c.scale(r,r);
   path('M0 -.8Q-1.65 .86 0 1.35Q1.65 .86 0 -.8Z','#86efed','#144451',.38);
   oval(-.19,.37,.21,.34,'#ffffff');c.restore()
  }
  if(k==='thermal'||k==='condenser'){
   for(let i=-1;i<=1;i++){
    const a=(t*.46+i*.32+1)%1;
    c.save();c.translate(9*i,v-3-23*a);c.globalAlpha=.62*sin(a*PI)*remaining;
    c.transform(1,0,.24*sin(t*2.2+i),1,0,0);
    path('M0 0C-12 -11 5 -17 -1 -28',null,'#d6ece8',2.9);c.restore()
   }
  }
  c.restore()
 }
 // Read the stopping fraction from the engine's measured lane. The
 // paired open chevrons appear only for a clear shot, the bar for a hit.
 function flight(c,data,t){
  const {path,oval,wash}=kit(c);
  function lane(y,hit,color){
   c.save();c.translate(0,y);
   const stop=45+(hit??1)*270,age=t%2.55;
   const clear=hit===null;
   if(age<1.95){
    c.save();c.globalAlpha=min(1,age*4,(1.95-age)*3);
    c.translate(clear?180:stop,-18);
    const mark=clear?'M-10 -6L-3 0L-10 6M0 -6L7 0L0 6':'M1 -9V9M-8 0H0';
    path(mark,null,ink,5);path(mark,null,clear?color:'#ff9875',2.4);c.restore()
   }
   const x=45+max(0,age-.4)*203;
   if(x<=stop){
    c.save();c.translate(x,0);
    const v=clear?3*sin((x-45)*PI/270):0;
    oval(-14,4+v,16,1.7,'#20141d86');
    c.translate(0,-v);
    const g=c.createLinearGradient(-65,0,-5,0);g.addColorStop(0,color+'00');g.addColorStop(1,color+'de');
    path('M-63 0L-5 -2L-5 2Z',g);
    path('M-24 0H-5',null,ink,3.2);path('M-24 0H-5',null,color,1.5);
    path('M1 0L-8 -4L-6 0L-8 4Z M-24 0L-29 -4L-22 -4L-18 0L-22 4L-29 4Z',color,ink,1);
    c.restore()
   }else if(!clear){
    const dt=(x-stop)/203;
    if(dt<.5){
     c.globalAlpha=1-dt*2;wash(stop-1,0,21,18,'#ffbd61df');
     for(let j=-3;j<=3;j++){
      const X=stop-dt*(13+8*cos(j*8)),Y=dt*j*13;
      oval(X,Y,1.6,.9,'#ffda77',ink,.45)
     }
    }
   }
   c.restore()
  }
  lane(120,data.hit,'#ffdf83');
  if(data.id==='butte_top')lane(98,data.upper,'#84f4ff')
 }
 return {water,flame,bell,charges,flight}
})();
