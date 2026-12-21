import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Edges } from './edges.js';
import { Forge31 } from './forge31.js';
export const Relics=(()=>{
const {cos,sin,PI,min,max}=Math,T=PI*2;
function draw(c,id,phase,u=0,m){
 if(phase===3&&Forge31?.paint(c,id,u,m))return;
 const {oval,dot,line,arc,at,shape,grad,box,flake,wash,lance}=Edges.tools(c);
 const ink='#231c2b',coal='#362334',bone='#faeac6',light='#fff1ad',gilt='#ebaf58',n=Wild.rand(4719),fine=phase===3;
 const active=id.endsWith('_ready'),part=id.split('_')[1];
 const gold=grad(-30,0,28,0,'#733627','#bb6533','#ffe29a','#d4863a','#753528');
 const steel=grad(-20,0,18,0,'#504454','#c1bec1','#746a72','#423748');
 const timber=grad(-28,0,25,0,'#5f3227','#c5814e','#853828');
 const colors={flesh:'#ff6572',gong:'#ffcc68',chime:'#94f9ce',drum:'#91dcff',spire:'#d69fff'};
 function jewel(x,y,r,col){
  shape([x,y-r*1.4,x+r,y,x,y+r*1.42,x-r,y],col,ink,1.46);
  shape([x-r*.8,y,x,y-r,x,y+1],bone)
 }
 function rivet(x,y,r=2.2){dot(x,y,r,gilt,ink,1.3);dot(x-.5,y-.6,.39*r,bone)}
 function staff(x,y,X,Y,w=4,col='#aa5c37'){
  line(ink,w+3,x,y,X,Y);line(col,w,x,y,X,Y);if(fine)line('#fbe1ac9c',1.23,x-1,y-1,X-1,Y-1)
 }
 function shadow(w=35,v=14){
  wash(0,15,w*1.53,v*2.45,'#201320bc');oval(0,18,w,v,'#24152577');
  if(fine)for(let j=0;j<18;j++)flake(w*1.13*cos(j*7),17+v*1.13*sin(j*7),1+n()*4,1+n()*2,j%2?'#3017299d':'#eaba8099',n,j)
 }
 if(id.startsWith('muster_ring')){
  const type=({bone:'chime',sonic:'gong'})[id.split('_')[2]]||id.split('_')[2],color=colors[type];
  // Never move the outer telegraph. The travelling wave stays inside it.
  const count={chime:8,drum:12,flesh:9,gong:6,spire:5}[type];
  dot(0,0,49,null,ink,3.7);dot(0,0,49,null,color,1.9);
  if(fine){
   c.save();c.globalAlpha=.25+.69*sin(PI*u);
   dot(0,0,10+u*36,null,color,1.8);dot(0,0,6+u*36,null,color+'8e',1.12);c.restore()
  }
  for(let i=0;i<count;i++)at(0,0,i*T/count,()=>{
   const f=sin(u*T+i*3);
   if(type==='gong'){
    arc(-18,-37,0,-47,18,-37,color,2);dot(0,-44,4,gold,ink,1.34)
   }else if(type==='drum'){
    line(ink,4,-8,-44,0,-37,8,-44);line(color,2,-8,-44,0,-37,8,-44);
    rivet(0,-48,2.5)
   }else if(type==='flesh'){
    arc(-14,-43,-2,-30-f*3,12,-45,'#98354a',4.5);oval(0,-42,7,4,'#8b293d',ink,1.2);oval(0,-42,3,2,color)
   }else if(type==='chime'){
    staff(-7,-44,7,-44,2,bone);dot(-7,-44,2,bone);dot(7,-44,2,bone);
    lance(0,-41,1.57,10,4,color,ink,1)
   }else{
    line(color,1.4,-23,-36,0,-31,23,-36);jewel(0,-40,6,color)
   }
   wash(0,-42,13,12,color+'79')
  });
  return
 }
 if(id.startsWith('sinking_')){
  const [,,bed,state]=id.split('_'),open=state==='opened',lost=state==='submerged';
  const [low,mid,high]=({mud:['#301e2a','#674239','#b58152'],sand:['#854333','#ca8447','#ffda87'],slag:['#351723','#bc3627','#ffbc42'],rift:['#1c1229','#573b87','#c08bff']})[bed];
  const a=bed==='rift',hot=bed==='slag';
  const lid=a?['#65508c','#ac97da','#58406e']:hot?['#635264','#a68576','#48323e']:bed==='sand'?['#c88a43','#ffd37a','#a85d30']:['#ad5f36','#e19950','#753527'];
  const depth=m?.depth??(lost?4:open?0:+state);
  function spill(front){
   const level=20-depth*11;
   if(!front){
    if(fine){
     Patina.foot(c,bed,hot?'forge':a?'ash':bed==='sand'?'shell':'earth',0,7,60);
     const rnd=Wild.rand(123);
     for(let j=0;j<48;j++){
      const theta=j*2.4,R=51+24*rnd(),X=R*cos(theta),Y=R*sin(theta)*.54;
      if(bed==='sand'){
       arc(X-8,Y,X-2,Y+1,X+11,Y-2,'#ab623788',.87);line('#ffeabc9e',1.13,X-3,Y-2,X+11,Y-3)
      }else flake(X,Y,2+rnd()*6,1+rnd()*3,mid+'8b',rnd,theta)
     }
    }
    wash(0,4,84,51,mid+'d4');oval(0,3,56,30,low);
    for(let j=0;j<44;j++){
     const p=j*T/44,offset=fine?4*cos(p*5+.43)+2*sin(p*7):0,x=(53+offset)*cos(p),y=(28+.76*offset)*sin(p);
     if(bed==='sand'){
      wash(x,y,22,13,'#dea45ba1');
      if(j%3===0)arc(x-11,y,x,y-4,x+14,y-2,'#ffdea1b0',1.2)
     }else if(bed==='mud'){
      oval(x,y,8+n()*8,4+n()*3,j%3?mid:low,null,0,sin(p)*.31)
     }else if(hot){
      flake(x,y,7+n()*11,5+n()*7,j%3?low:'#52202a',n,p*.6);
      if(j%3===0)line('#ff742a',1.2,x-4,y,x,y-2,x+6,y+1)
     }else if(j%3===0)flake(x,y,7+n()*8,3+n()*4,low,n,p);
     if(fine&&a&&j%2===0)lance(x*.86,y*.8,p,11+n()*15,6,low,high,1.13)
    }
    oval(0,2,49,24,grad(0,-20,0,28,mid,low,low,mid));
   }else{
    const lip=[];
    for(let i=-40;i<=40;i+=4)lip.push(i,level+sin(i*.18)*1.9+cos(i*.4)*1.22+n()*2.6);
    shape([...lip,44,18,32,26,3,30,-29,27,-44,19],grad(0,level,0,31,mid,low,mid));
    line(low,4,...lip);line(high,1.45,...lip);
    if(a||hot)wash(0,level,55,11,high+'82');
    if(fine)for(let j=0;j<24;j++){
     const x=76*n()-38,y=level+3+n()*(22-level);
     flake(x,y,2+n()*6,1+n()*3,j%2?mid:low,n);
     if(bed==='mud'&&j%3===0){oval(x,y,3,2,low,mid,1.1);dot(x-1,y-.8,.8,high)}
     if(bed==='sand'&&j%4===0)arc(x-9,y+1,x,y-3,x+8,y,high,1.2);
     if(hot||a)line(high,1.1,x-3,y,x,y-1-n()*2,x+2+n()*6,y+n()*3)
    }
   }
  }
  spill(false);
  if(!lost)at(0,0,0,()=>{
   // Clip the actual chest to the socket before tipping it into the bed.
   c.beginPath();c.rect(-40,-52,80,74);c.clip();
   c.translate(0,depth*1.9+Math.max(0,depth-3)*9);c.rotate(depth*-.048);
   box(-32,-14,64,36,timber,ink,2);
   for(const y of [-6,2,11])line('#371922',1.5,-31,y,31,y);
   for(const x of [-26,18])box(x,-10,8,31,steel,ink,1.32);
   if(open){
    shape([-33,-8,-36,-35,-29,-42,30,-42,35,-34,33,-8],timber,ink,2.2);
    box(-29,-36,58,24,'#582833',ink,1.84);box(-25,-32,50,18,'#311d2b',gilt,1.3);
    for(const x of [-22,20])box(x,-14,5,8,gilt,ink,1.25);
    box(-33,-10,66,20,ink,gilt,2.5);
    for(let j=0;j<27;j++)oval(n()*45-22,n()*11-4,4,2,j%2?gilt:light,'#9c4c27',.9);
    jewel(1,-1,6,'#5bc6b8')
   }else{
    shape([-34,1,-34,-15,-29,-24,27,-24,34,-16,34,1],grad(0,-24,0,1,...lid),ink,2.2);
    line('#5e352d',1.4,-32,-16,32,-16);line('#5e352d',1.4,-33,-8,33,-8);
    for(const x of [-27,18]){
     box(x,-24,9,25,steel,ink,1.7);rivet(x+4.5,-18);rivet(x+4.5,-5)
    }
    if(a){
     line('#cfafff',1.7,-24,-19,0,-6,24,-19);
     jewel(0,-6,8,'#efbcff')
    }else if(hot){
     for(const x of [-1,1])shape([x*20,-23,x*5,-13,x*10,-7,x*4,2,x*19,-7,x*15,-13],gold,ink,1.4);
     jewel(0,-3,6,'#ff671c')
    }else if(bed==='sand'){
     arc(-19,-18,0,-3,19,-18,ink,3.6);
     arc(-19,-18,0,-3,19,-18,gilt,1.9);
     oval(0,-4,8,9,gold,ink,1.4);jewel(0,-4,4,'#4eb9be')
    }else{box(-6,-6,12,15,gold,ink,1.4);dot(0,0,2.4,ink);line(ink,2,0,0,0,5)}
   }
  });
  spill(true);
  if(fine)for(const s of [-1,1])for(let j=0;j<7;j++){
   const x=s*(39+14*n()),y=n()*36-13;
   if(bed==='mud')lance(x,y,-1.57+s*n(),9+n()*14,4,'#849040',ink,1.1);
   else if(hot||a){flake(x,y,10,6,low,n);line(high,1.36,x-5,y+2,x+1,y-3,x+6,y)}
   else arc(x-7,y,x,y-5,x+7,y,high,1.1)
  }
  return
 }
 const tone=active?colors[part]:'#635565';
 shadow(34,13);
 if(part==='gong'||part==='chime'){
  const gong=part==='gong';
  for(const s of [-1,1]){
   staff(s*31,22,s*31,-39,6,gong?'#8a4329':'#606070');staff(s*39,23,s*22,23,6);
   staff(s*31,-22,s*15,-37,4);
   rivet(s*31,-33,3)
  }
  if(gong){
   staff(-39,-37,39,-37,7);for(const x of [-12,12])staff(x,-34,x,-18,2,gilt);
   dot(0,-5,26,gold,ink,2);
   for(const r of [23,18,14])dot(0,-5,r,null,r===18?'#854229':'#fee296',1.3);
   if(fine)for(let j=0;j<16;j++)at(0,-5,j*T/16,()=>lance(0,-21,1.57,6,4,'#8d4326'));
   dot(0,-5,10,tone,ink,1.9);arc(-6,-8,-4,-14,4,-12,bone,1.8);
   at(23,8,active?.54:1.55,()=>{staff(0,-9,0,22,3);oval(0,-11,5,9,'#6b3739',ink,1.3)})
  }else{
   arc(-36,-31,0,-53,36,-31,ink,10);arc(-36,-31,0,-53,36,-31,steel,6);
   for(let i=-2;i<=2;i++){
    const x=i*11,y=-22+Math.abs(i)*3,h=active?19-Math.abs(i)*6:13-n()*17;
    line(ink,1.6,x,-39,x,y);staff(x,y,x,h,4,bone);
    for(const v of [y,h])for(const s of [-1,1])dot(x+s*2,v,2.8,bone,ink,1);
    if(active)lance(x,h+3,1.57,9,4,tone,ink,1)
   }
   jewel(0,-41,6,tone)
  }
 }else if(part==='drum'){
  for(const x of [-20,20])staff(x,2,-x,29,6);
  shape([-32,-13,32,-13,26,18,13,25,-11,25,-26,18],timber,ink,2);
  arc(-25,16,0,32,25,16,ink,5);
  for(let j=0;j<6;j++)line('#edc888',2,-30+j*10,-11,-21+j*8,18,-20+j*10,-10);
  oval(0,-14,34,19,gold,ink,2.1);oval(0,-14,30,15,active?'#e6be82':'#a78168',ink,1.5);
  for(let j=0;j<16;j++)dot(32*sin(T*j/16),-14+17*cos(T*j/16),1.44,ink);
  if(active){oval(0,-14,17,9,null,'#845449',2);jewel(0,-14,5,tone)}
  else line(ink,2,-12,-25,1,-13,-7,-10,12,-2);
  for(const s of [-1,1]){staff(s*35,-37,s*12,-22,3);dot(s*13,-22,4,'#66313b',ink,1.6)}
 }else if(part==='spire'){
  for(let i=0;i<3;i++)oval(0,20-i*6,28-i*5,10,steel,ink,1.8);
  for(const s of [-1,1]){
   const top=active?-40:-15+6*s;
   shape([s*5,13,s*26,-4,s*21,top,s*11,top+12,s*10,-10,0,2],steel,ink,2);
   line(tone,2.2,s*6,7,s*17,-8,s*18,top+9);rivet(s*16,-3)
  }
  jewel(0,active?-25:7,9,tone);
  if(active)for(const y of [-28,-19])oval(0,y,30,6,null,'#f1c7ffb0',1.3)
 }else{
  for(let j=0;j<11;j++){
   const a=T*j/11;
   arc(0,0,31*cos(a)-12,31*sin(a),42*cos(a),33*sin(a),ink,5);
   arc(0,0,31*cos(a)-12,31*sin(a),42*cos(a),33*sin(a),'#ae4650',3)
  }
  oval(0,-6,32,26,'#8a3446',ink,2);
  oval(0,-6,24,19,active?'#dc7278':'#6c4149',coal,2);
  for(let j=0;j<13;j++)at(0,-6,T*j/13,()=>{
   const y=22+3*sin(j*6);
   oval(0,y,5,6,grad(0,15,0,28,'#ef9182','#813247'),ink,1.3);
   arc(0,y,4,13,-1,active?4:12,bone,1.18)
  });
  oval(0,-6,10,7,tone,ink,1.5);
  if(!active)line(ink,3,-18,-18,3,0,-2,4,16,6)
 }
 if(active&&fine)wash(0,part==='spire'?-24:-7,28,21,tone+'70')
}
return {draw}
})();
