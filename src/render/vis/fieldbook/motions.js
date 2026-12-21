
// Same artwork at map resolution, in the plates and in the motion viewer.
export const Detail=(()=>{
 const {PI,cos,sin,abs,min,max,floor}=Math,T=PI*2;
 function eye(c,t){
  const blink=1-.978*max(0,1-abs(t%5.7-3.8)/.17)**1.5;
  const ink='#301329';
  function oval(x,y,w,h,f){
   c.fillStyle=f;c.beginPath();c.ellipse(x,y,w,h,0,0,T);c.fill()
  }
  function stroke(f,w){c.strokeStyle=f;c.lineWidth=w;c.stroke()}
  function arc(x,y,u,v,X,Y,f,w){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,X,Y);stroke(f,w)}
  const grad=(y,Y,...colors)=>{
   const g=c.createLinearGradient(0,y,0,Y);
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
  };
  c.save();c.lineCap='round';
  const shade=c.createRadialGradient(0,0,12,0,0,44);
  shade.addColorStop(0,'#521324');shade.addColorStop(1,'#77194200');oval(0,0,48,34,shade);
  for(let j=0;j<17;j++){
   const a=j*2.4,X=cos(a)*24,Y=sin(a)*16;
   arc(X,Y,X*1.57-Y*.3,Y*1.72,X*1.87,Y*1.77,'#bb517391',2.4);
   arc(X,Y,X*1.57-Y*.3,Y*1.72,X*1.87,Y*1.77,'#501635ba',.86)
  }
  function rim(){
   c.beginPath();c.moveTo(-30,1);c.bezierCurveTo(-18,2-24*blink,10,1-27*blink,31,1);
   c.bezierCurveTo(21,2+19*blink,-15,2+24*blink,-30,1);c.closePath()
  }
  rim();stroke('#49162a',10);stroke('#ad475d',7);stroke('#e68987',4.4);
  c.save();c.clip();c.fillStyle=grad(-19,17,'#68223a','#edab97','#fff2c2','#da988e');c.fill();
  for(const j of [-1,1])for(let i=0;i<4;i++){
   const y=(i-1.4)*6;
   arc(j*27,y,j*20,y-4,j*12,y+3,'#c14352',.85);
   arc(j*20,y-1,j*18,y-4,j*16,y-5,'#bc3548',.52)
  }
  c.translate(2.6*sin(t*1.23)+1.1*sin(t*3),sin(t*1.8));
  oval(0,0,14.2,15,ink);oval(0,0,12.6,13.3,grad(-14,14,'#581536','#c74d26','#ffbd50'));
  for(let j=0;j<29;j++){
   const a=j*T/29,u=cos(a),v=sin(a);
   arc(7*u,8*v,9*u-v,9*v+u,12*u,12*v,j%2?'#ffde7b88':'#74203797',.76)
  }
  oval(0,0,6.6,11,'#20132b');oval(-4,-5,3.3,3,'#fffdea');oval(-8,-1,1.1,1.3,'#fff8ce');
  oval(6,6,1.8,1.4,'#fff0a6bc');c.restore();
  rim();stroke(ink,2.7);
  for(let j=-4;j<=4;j++){
   const X=j*5.64,Y=1+blink*(-18.8+j*j*.69);
   arc(X,Y,X*1.22,Y-6,X*1.39,Y-12-3.7*cos(j*4),ink,1.5)
  }
  const a=t%3.15,fill=min(1,a/1.65);
  arc(-28,2,0,3+29*blink,29,2,'#5d859d',1+fill*1.68);
  arc(-27,2,0,3+30*blink,28,2,'#ccfff6',.72+fill*.73);
  const X=6,Y=2+14.6*blink;
  if(a<2.24){
   const f=max(0,(a-1.74)/.5),y=Y+fill*6+14*f*f,r=fill*3.83;
   c.beginPath();c.moveTo(X,y-r*(1.9-.84*f));
   c.bezierCurveTo(X+r*.5,y-r*.5,X+r*1.51,y+r*.36,X,y+r);
   c.bezierCurveTo(X-r*1.5,y+r*.68,X-r*.86,y-r*.62,X,y-r*(1.9-.84*f));
   c.fillStyle=grad(y-6,y+4,'#befff2','#4baebd','#baf7e6');c.fill();stroke('#263757',.87);
   oval(X-r*.28,y-.36*r,r*.24,r*.39,'#fff');
  }else{
   const f=(a-2.24)/.91;c.globalAlpha*=1-f;
   for(let i=0;i<2;i++){
    c.beginPath();c.ellipse(X,36,1+f*12+i*3,.62+f*4+i,0,0,T);
    stroke('#bcfff6',1.32-i*.49)
   }
  }
  c.restore()
 }
 // Isolate the object. Refraction, absorption and the surface glint only
 // affect painted pixels. The mask is the actual curved river outline.
 const films=new WeakMap();
 function immerse(c,sprite,water,x,y,scale,level,time=0,strength=1){
  c.save();c.translate(x,y);c.scale(scale,scale);
  const raw=()=>c.drawImage(sprite,-48,-72,96,112);
  // The land side of a split footprint stays completely dry.
  if(!water||level>=40){raw();c.restore();return}
  const dry=new Path2D();dry.rect(-50,-75,100,118);
  const local=new Path2D();local.addPath(water,new DOMMatrix([1/scale,0,0,1/scale,-x/scale,-y/scale]));
  dry.addPath(local);
  c.save();c.clip(dry,'evenodd');raw();c.restore();
  c.clip(local);
  const p=new Path2D();
  const Y=u=>level+1.24*sin(u*.148+time*2.24)+.46*cos(u*.39-time*1.7)+1.5*cos(u*.07);
  p.moveTo(-49,-73);for(let u=-49;u<=49;u++)p.lineTo(u,Y(u));p.lineTo(49,-73);p.closePath();
  c.save();c.clip(p);raw();c.restore();
  const wet=new Path2D();wet.rect(-49,-73,98,114);wet.addPath(p);
  c.save();c.clip(wet,'evenodd');
  let film=films.get(sprite);
  if(!film){
   film=document.createElement('canvas');film.width=sprite.width;film.height=sprite.height;
   films.set(sprite,film)
  }
  const q=film.getContext('2d'),z=sprite.width/96;
  q.clearRect(0,0,film.width,film.height);q.save();q.scale(z,z);q.translate(48,72);
  for(let j=max(-72,floor(level-4));j<40;j++){
   const dx=.88*sin(j*.53+time*2.6)+.51*cos(j*.85-time*1.85);
   q.drawImage(sprite,0,(j+72)*z,96*z,z,dx-48,j,96,1.02)
  }
  q.globalCompositeOperation='source-atop';q.globalAlpha=strength;
  const g=q.createLinearGradient(0,level,0,level+51);
  for(const [a,f] of [[0,'#68e1d8a2'],[.13,'#2c99af79'],[.55,'#1855788d'],[1,'#133c5bb7']])g.addColorStop(a,f);
  q.fillStyle=g;q.fillRect(-48,-72,96,112);
  for(let j=0;j<12;j++){
   const v=level+4+j*8;
   q.beginPath();for(let u=-44;u<44;u++)q.lineTo(u,v+2*sin(u*.11+j+time*1.5)+sin(u*.27-time));
   q.strokeStyle=j%3?'#9fe7dd62':'#cef9df9a';q.lineWidth=.97;q.stroke()
  }
  q.restore();c.globalAlpha*=.84;c.drawImage(film,-48,-72,96,112);c.restore();
  if(level>-45&&level<19){
   const half=level<-32?12:level<-14?20:28;
   c.globalAlpha*=min(1,(level+45)/9);
   c.lineCap='round';
   for(let j=0;j<4;j++){
    c.beginPath();const m=j===0?half:10+j*4,k=j===0?0:j%2?14:-14;
    for(let u=k-m;u<=k+m;u++)c.lineTo(u,Y(u)+j*3.4);
    c.strokeStyle=j===0?'#defff6ed':'#9deae87f';c.lineWidth=j===0?1.68:.85;c.stroke()
   }
  }
  c.restore()
 }
 // Test a moving bank with the same mask for the water and foreground.
 function flood(g,w,h,water,dry,sprite,depth,time){
  const bank=new Path2D(),shore=new Path2D(),X=u=>w*(.88-depth*1.57+.042*sin(u*.031+time*.6)+.023*cos(u*.073-time));
  for(let u=-2;u<=h+3;u+=2){bank.lineTo(X(u),u);shore.lineTo(X(u),u)}
  bank.lineTo(w+2,h+3);bank.lineTo(w+2,-2);bank.closePath();
  g.drawImage(dry,0,0);g.save();g.clip(bank);g.drawImage(water,0,0);g.restore();
  for(const [r,f] of [[24,'#6ec9bd29'],[10,'#a0f3da44'],[2,'#dbffefbe']]){
   g.lineWidth=r;g.strokeStyle=f;g.stroke(shore)
  }
  const z=w/178;
  g.save();g.translate(w/2,h*.64+z*12);g.scale(z,z*.44);
  const contact=g.createRadialGradient(0,0,2,0,0,36);
  contact.addColorStop(0,'#16203490');contact.addColorStop(1,'#16203400');
  g.fillStyle=contact;g.fillRect(-37,-37,74,74);g.restore();
  immerse(g,sprite,bank,w/2,h*.64,z,10-26*depth-58*max(0,(depth-.58)/.42),time)
 }
 return {eye,immerse,flood}
})();
