import { Linework } from './linework.js';
import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Craft } from './craft.js';
import { Edges } from './edges.js';
import { Joinery } from './joinery.js';
import { Lapidary } from './lapidary.js';
import { Rites } from './rites.js';
export const Works=(()=>{
const {PI,sin,cos,abs,min,max}=Math,T=2*PI;
function gap(c){
 const {box,shape,line,grad,flake}=Edges.tools(c),n=Wild.rand(535);
 box(144,0,72,240,grad(144,0,216,0,'#624150','#211d32','#100f20','#22162c','#654153'));
 for(const s of [-1,1])for(let i=-2;i<20;i++){
  const x=180+s*35,y=i*15,h=n()*9;
  shape([x+s*7,y,x-s*6,y+3,x-s*h,y+19,x-s*2,y+28,x+s*6,y+13],'#482f39','#201928',2);
  flake(x+s*6,y,12,9,'#917868',n);line('#e9bf8e',1.5,x+s*9,y-4,x,y-5,x-s*4,y+1)
 }
}
function draw(c,id,x,y,phase,inert=false,motion,clock=0){
 const {line,oval,dot,arc,shape,at,grad,box,alpha,flake,wash,lance}=Edges.tools(c);
 const ink='#231d2a',shadow='#171323a6',ivory='#fff0ba',glint='#ffda87',gold='#c28039',jade='#83e3c5';
 const n=Wild.rand(634),fin=phase===3;
 const stone=grad(-33,0,35,0,'#594755','#a9947b','#dfc194','#796462','#524353');
 const iron=grad(-9,0,10,0,'#353044','#897f84','#504958','#262332');
 const wood=grad(-6,0,6,0,'#673321','#c8874b','#7b392a');
 const brass=grad(-25,0,26,0,'#854128','#eca456','#ffe597','#b96d34','#763124');
 const sides=fn=>{for(const s of [-1,1]){c.save();c.scale(s,1);fn(s);c.restore()}};
 const gem=(x,y,r,f)=>{shape([x,y-r*1.52,x+r,y,x,y+r*1.4,x-r,y],f,ink,1.8);shape([x,y-r*1.22,x,y+2,x-r*.62,y],ivory)};
 const bolt=(x,y,r=2.4)=>{dot(x,y,r,gold,ink,1.4);dot(x-.5,y-.7,r*.45,ivory)};
 function post(x,y,h,f=wood,w=10){
  at(x,y,0,()=>{
   box(-w/2,0,w,h,f,ink,2);oval(0,0,w/2,2.8,'#d39b66',ink,1.55);
   if(fin)line('#3c2436a8',.9,-2,7,1,h*.58,-2,h-2);
   for(const v of [3,h-7])box(-w*.6,v,w*1.2,4,iron,ink,1.3)
  })
 }
 function plinth(y,r,f=stone,h=9){
  const p=[-r+6,y-9,r-6,y-9,r,y,r-6,y+7,-r+5,y+7,-r,y];
  shape([-r,y,r,y,r,y+h,r-7,y+h+7,6-r,y+h+7,-r,y+h],f,ink,2);
  shape(p,f,ink,1.6);line(ivory+'a5',1.1,-r+3,y,-r+7,y-7,r-7,y-7);
  if(fin)for(let i=0;i<8;i++)line(ink+'6d',1,(n()-.5)*r*1.7,y+8,(n()-.5)*r,y+9)
 }
 function fire(x,y,r,f='#ff762c'){
  at(x,y,0,()=>{
   wash(0,-r*.5,2.5*r,2.9*r,f+'94');
   shape([-r*.72,0,-r*.87,-r*.9,-r*.33,-r*.6,r*.18,-2.25*r,r*.71,-r,r*.75,-r*.1,0,r*.42],f,ink,1.2);
   oval(0,-r*.4,r*.45,r*.79,ivory)
  })
 }
 c.save();c.translate(x,y);
 if(fin&&id==='toll_arch'&&motion?.setting==='place_toll_arch'&&Joinery){Joinery.paint(c,id);c.restore();return}
 if(fin&&Lapidary?.paint(c,id,0,motion)){c.restore();return}
 if(fin&&Joinery?.paint(c,id)){c.restore();return}
 wash(3,18,78,32,shadow);
 if(id!=='kindled_wick'&&id!=='witch_bell')oval(3,18,39,13,'#1f14215f');
 if(fin)for(let j=0;j<40;j++){const a=n()*T;flake(42*cos(a)+n()*6,14+sin(a)*15,n()*4,n()*2,j%3?shadow:'#f6b96571',n,n())}
 if(id.startsWith('well_')){
  const k=id.split('_')[1];
  const tree=k==='heartwood',cup=k==='pitcher',clay=k==='cistern',smoke=k==='condenser',star=k==='chalice',holy=k==='laver',ice=k==='thermal',rock=k==='spring',cave=k==='stalagmite',crank=k==='fieldstone';
  if(fin&&!(holy||star))Patina.foot(c,'well_'+k,tree||cup||rock?'heath':clay?'shell':ice?'frost':smoke?'forge':cave?'crypt':'quarry',0,11,39);
  const a=tree?'#824026':cup?'#5e9f54':clay?'#bc5936':smoke?'#704149':holy?'#a9a8bd':star?'#c58b40':ice?'#778797':rock?'#767954':cave?'#725577':'#908175';
  const b=tree?'#e9b963':cup?'#dce876':clay?'#ffb058':smoke?'#ed854a':star||holy?'#fff6cb':ice?'#cee7f4':cave?'#c3a3c8':'#d4bf93';
  const shade=Wild.tone(a,-.47),f=grad(-32,0,34,0,shade,a,b,a,shade),r=cup||clay?25:star?29:33;
  if(tree||cup)sides(()=>{
   for(let j=0;j<5;j++)lance(8,0,j*.48-1.58,55-n()*12,j%2?15:10,j%2?'#82ad50':'#427249',ink,1.6)
  });
  if(tree&&fin)sides(()=>{
   for(let j=0;j<5;j++){
    const X=30+j*3,Y=2-j*5;
    arc(18,7,38,-4,X,Y-7,ink,4);arc(18,7,38,-4,X,Y-7,'#946331',2);
    lance(X,Y,-.7-j*.2,13,5,j%2?'#9cb54a':'#9ed960',ink,1.1)
   }
  });
  if(cup){
   arc(16,0,40,-50,5,-51,ink,11);arc(16,0,40,-50,5,-51,'#699443',7);
   oval(-2,-43,25,12,'#a7b744',ink,2,-.15);oval(-3,-42,21,8,'#8c3557',ink,1.5,-.17);
   for(let j=0;j<5;j++)dot(-17+j*7,-41-j%2*3,2,glint)
  }
  if(crank||clay){
   sides(()=>post(34,-44,58,wood,8));
   box(-44,-45,88,9,wood,ink,2);
   if(crank){
    for(let i=-9;i<=9;i+=3)box(i,-48,3,14,brass,ink,1);
    line(ink,3,0,-33,0,-13);line(glint,1,0,-33,0,-13);
    line(ink,7,40,-40,49,-27,56,-27);line(gold,4,40,-40,49,-27,56,-27);
    shape([-8,-19,8,-19,6,-9,-6,-9],wood,ink,1.4);oval(0,-19,8,3,ink,glint,1)
   }else for(let j=-3;j<=3;j++){
    const X=j*12;shape([X-6,-55,X+6,-55,X+7,-35,X,-30,X-7,-35],j%2?'#d07b3c':'#efd29a',ink,1.5)
   }
  }
  if(cave||rock){
   for(let j=0;j<5;j++){
    const X=(j-2)*12,h=29+n()*19;
    if(fin&&rock)continue;
    if(cave){shape([X-13,-2,X-5,-h+8,X,-h,X+12,-4],f,ink,2);line(b,1.8,X-4,-h+13,X,-h+5,X+2,-h+20)}
    else {flake(X,-22,19,18,ink,n);flake(X,-25,18,14,'#99916e',n);flake(X-3,-31,12,5,'#bad16c',n)}
   }
   if(fin&&rock)Patina.plate(c,0,-29,28,946,({chip,leaf})=>{
    chip(-19,10,18,'#77755d');chip(25,14,13,'#62654f');
    chip(-23,0,13,'#686954');chip(13,-2,18,'#777860');chip(-6,-11,16,'#8b8763');
    for(let i=0;i<8;i++)leaf(i*4-26,-5,i*.72,8+i*.71,'#819444');
    leaf(20,-2,-1.5,9,'#698039');leaf(21,-1,-.48,12,'#91aa48')
   });
   if(rock&&!fin){flake(-1,-43,21,9,'#3c3538',n);flake(-1,-46,20,7,b,n)}
  }
  if(smoke)sides(()=>{
   line(ink,14,34,12,42,2,39,-30,24,-30,22,-13);line('#b75f32',9,34,12,42,2,39,-30,24,-30,22,-13);
   for(let j=0;j<3;j++)box(33,-22+j*8,14,4,brass,ink,1.6);
   post(20,-47,43,iron);oval(20,-47,7,4,ink,glint,1.4)
  });
  if(star||holy){
   if(star){
    for(let j=0;j<13;j++)lance(0,0,PI+j*PI/12,j%2?40:52,7,brass,ink,1.4);
    oval(0,-35,29,11,null,ink,5);oval(0,-36,29,11,null,glint,3)
   }else {plinth(-2,38);oval(0,-19,23,32,f,ink,2);oval(0,-20,17,23,'#51496c',glint,1.6);gem(0,-32,6,jade)}
   oval(0,23,23,8,brass,ink,2);box(-10,6,20,17,f,ink,1.4)
  }
  const bottom=star||holy?12:23,Y=star||holy?-12:-6;
  shape([-r,Y,-r*.9,bottom-4,-r*.56,bottom+5,r*.5,bottom+5,r*.9,bottom-4,r,Y],f,ink,2);
  oval(0,bottom-3,r*.8,9,f,ink,1.4);
  if(!cup&&!tree&&!clay&&!holy&&!star&&!smoke){
   for(const row of [1,0])for(let j=-3;j<=3;j++){
    const X=j*9.5,h=11+row*10-(j*j)*.76;
    at(X,h,-j*.14,()=>{box(-6,-7,12,12,j%2?f:a,ink,1.45);line(b,1.1,-5,-5,5,-5)})
   }
  }else if(tree){
   for(let j=-3;j<=3;j++){const X=j*8;arc(X,2,X+n()*14-6,22,X*1.7,29-abs(j)*4,ink,9);arc(X,2,X+n()*8-4,22,X*1.7,29-abs(j)*4,a,5)}
  }else{
   for(let j=-2;j<=2;j++)arc(j*11,Y,j*14,10,j*8,bottom+3,shade,1.4);
   arc(-r*.87,7,0,bottom+15,r*.87,7,ink,6);arc(-r*.87,7,0,bottom+15,r*.87,7,b,3.3);
   if(!cup)gem(0,bottom-3,4.5,smoke?'#ff7020':jade)
  }
  if(clay)sides(()=>oval(27,6,8,10,null,gold,5));
  oval(0,Y,r+3,19,f,ink,2.3);
  if(fin&&!(cup||tree||smoke||holy||star||clay)){
   const course=ice?9:rock?11:cave?7:13;
   for(let i=0;i<course;i++){
    const P=(a,R)=>[cos(a)*(r+R),Y+sin(a)*(16+R*.72)];
    const u=i*T/course+.08*sin(i*5),v=(i+1)*T/course+.08*sin((i+1)*5),m=(u+v)/2;
    const H=4+cos(i*3)*1.25;
    shape([...P(u,-2),...P(u,3),...P(m,H),...P(v,3),...P(v,-2),...P(m,-3)],Wild.mix(a,b,.21+.21*cos(i*5)),ink,1.04);
    line(b,1.05,...P(u,2),...P(m,H-1))
   }
  }
  oval(0,Y,r-2,15,shade,ink,1.8);
  if(fin)arc(-r+4,Y+7,0,Y+25,r-4,Y+7,b,2);
  oval(0,Y+5,r-8,7,'#603d39',ink,1);
  for(let j=0;j<11;j++)flake((n()-.5)*29,Y+4+n()*5,n()*4,2,a,n);
  if(tree){
   arc(-30,-14,-22,-54,3,-36,ink,7);
   arc(-30,-14,-22,-54,3,-36,'#945128',4);
   arc(-27,-20,-20,-54,0,-37,'#ffd27c',1);
   lance(-13,-39,-1.9,19,12,'#75ab45',ink,1.5);
   lance(-16,-39,-.55,25,11,'#9bca58',ink,1.5);
   lance(-7,-39,.59,14,9,'#a9d358',ink,1.3);
   line('#9dbe4c',1.35,-10,-43,5,-50);
   line('#d9f78b',1,-7,-39,3,-32)
  }
  if(cave){
   // The weeping point grows inward from the left spire.
   shape([-31,-23,-24,-41,-19,-49,-8,-55,2,-50,8,-41,2,-39,-3,-30,-8,-40,-15,-38,-22,-21],grad(-26,-38,0,-31,'#3b2c49','#896794','#c4a6cc'),ink,1.75);
   shape([-23,-40,-9,-53,-14,-41,-18,-40,-23,-30],'#dbbddd');
   shape([-7,-52,4,-42,-2,-41,-4,-38],'#aebcf1');
   line('#d5d7fd',1.2,-8,-43,-4,-39,-3,-33)
  }
  if(rock){
   for(const k of [-1,1])for(let j=0;j<3;j++){
    const X=k*(14+j*5),Y=-20-j*2;
    arc(X,-30,X+k*4,Y-3,X-1,Y+5,'#365039',2);
    lance(X,Y,k*.75,6+j*2,4,'#779344',ink,.9);lance(X,Y-3,2.3,7,4,'#9ebb61',ink,.9)
   }
   shape([-9,-37,12,-37,9,-32,2,-28,-8,-32],f,ink,1.45);
   line('#77b4aa',2.7,-4,-35,2,-33,2,-29);
   line('#e0f1b1',1,-5,-37,3,-35)
  }
  if(ice)sides(()=>{for(let l=0;l<4;l++){const x=26+l*3,h=8+n()*21;shape([x,5,x-2,-4,x+l*2,-h,x+6,-3,x+4,7],'#91c6d6',ink,1.2);line('#f7ffff',1.1,x+2,1,x+l*2,-h+4)}});
  if(!inert)Rites.water(c,k,Rites.charges(id),clock,0,true,motion?.pos)
 }else if(id.startsWith('waystone_')){
  const [,k,state]=id.split('_'),open=state==='unsealed',wear=open?4:+state;
  const [f,h,core]=({briar:['47632d','a4cd53','ff9642'],slag:['543d46','ff6525','84e4ff'],rime:['6397b8','c7ffff','ffa84c'],bonewax:['aa8b63','ffeabb','e6dcc8'],lattice:['b37841','ffe094','ffe066']})[k].map(s=>'#'+s);
  if(fin)Patina.foot(c,k,({briar:'heath',rime:'frost',slag:'forge',bonewax:'crypt',lattice:'dawn'})[k],0,12,35);
  plinth(15,33,stone,7);plinth(7,26,iron,6);
  shape([-20,5,-18,-31,-6,-51,6,-51,18,-31,20,5,0,14],stone,ink,2.5);
  shape([-13,0,-11,-31,0,-45,11,-31,13,0,0,8],iron,ink,1.6);
  gem(0,-17,10,core);
  wash(0,-19,open?45:22,open?54:28,core+(open?'9e':'52'));
  if(fin)for(const s of [-1,1])line(glint,1.4,s*13,3,s*15,-29,s*8,-40);
  const pieces=[0,7,4,2,9,6,1,8,5,3];
  for(const j of pieces){
   const s=j%2?-1:1,L=(j>>1),y=10-L*11;
   const gone=open||pieces.indexOf(j)>=10-wear*2;
   if(gone){
    flake(s*(22+13*n()),17+12*n(),5,3,f,n);dot(s*(26+20*n()),17+8*n(),1.8,h);
    continue
   }
   c.save();c.scale(s,1);
   if(fin){
    const offset=sin(j*7.19+3);
    c.translate(offset*3.6,cos(j*5.3)*1.9);c.rotate(.091*offset);
    c.scale(.95+.12*cos(j*3.8),1)
   }
   if(motion&&pieces.indexOf(j)>=motion.remaining){
    const q=motion.shift;
    c.translate(20*q+8*sin(PI*q),q*(28-y)-24*sin(PI*q));
    c.rotate(q*(.4-j*.11));c.globalAlpha*=1-q*q
   }
   if(k==='briar'){
    if(fin){arc(26,y,38,y-9,24,y-18,'#465325',2);lance(17,y-4,-1.92,8+L*2,4,'#95a546',ink,.8)}
    arc(31,y+6,25,y-18,-7,y-10,fin?'#31331f':ink,fin?6.68:8);arc(31,y+6,25,y-18,-7,y-10,f,5);
    lance(23,y-3,-.79,16,7,h,ink,1.3);shape([6,y-10,10,y-20,14,y-10],h,ink,1.5)
   }else if(k==='rime'){
    shape([-5,y-7,7,y-14,18,y-11,34,y-23,23,y+2,6,y+4],f,ink,1.7);
    shape([7,y-9,19,y-8,30,y-19,19,y-3],h);line('#fff',1,0,y-6,7,y-12,14,y-10)
   }else if(k==='slag'){
    if(fin)shape([1,y-3,19,y-15,28+L*2,y-12,35,y+1,17,y+4],'#352633',ink,1.2);
    shape([-5,y-7,10,y-15,20,y-10,29,y-2,20,y+5,5,y+2],f,ink,2);
    line(h,1.5,2,y-7,12,y-10,17,y-4,24,y-3);if(fin)flake(10,y-4,6,3,'#987068',n)
   }else if(k==='bonewax'){
    if(fin){
     // Fused bone splints. Only one actual skull seal per binding.
     const z=8+cos(j*5)*2;
     shape([-5,y-9,2,y-13,17,y-11,26,y-4,23,y+2,15,y,5,y-2,-6,y-1],f,ink,1.35);
     line(h,3.25,-2,y-7,8,y-8,17,y-6,23,y-3);
     line('#826042',1,9,y-9,11,y-6,16,y-5);
     line(ink,6,21,y-10,25,y+1);line(h,3.7,21,y-10,25,y+1);
     for(const dy of [-10,1])for(const side of [-1,1])dot((dy===1?25:21)+side*1.72,y+dy,2.4,h,ink,.71);
     const length=1.5+sin(j*4)*1.8;
     arc(z-2,y-8,z+2,y-9,z+2,y+length,'#be925f',3.25);
     arc(z-2,y-9,z+2,y-10,z+2,y+length-1,'#ffe5a6',1.8);
     dot(z+2,y+length,1.47,'#f8d593')
    }else{
    oval(9,y-4,14,8,f,ink,1.6);oval(19,y-2,5,12,h,ink,1.3);arc(-3,y-7,12,y-15,19,y-5,h,4);
    if(L%2===0){oval(8,y-4,5,6,h,ink,1.1);dot(6,y-4,1.6,ink);dot(10,y-4,1.6,ink)}
    }
   }else{
    line(fin?'#573722':ink,fin?5.13:7,-7,y-10,15,y,23,y-11);line(h,3,-7,y-10,15,y,23,y-11);bolt(15,y,3.3);
    if(fin){gem(23,y-9,3,jade);line('#966533',1.23,-5,y-8,14,y+1,22,y-10)}
   }
   c.restore()
  }
  if(fin&&k==='bonewax'&&!open&&wear<3){
   at(-2,-21,-.16,()=>{
    if(motion&&wear===2)c.globalAlpha*=1-motion.shift;
    oval(0,2,14,14,'#52302ca3');
    const skull=Craft.atelier(c,id,Edges.tools(c),ink,'#805532',glint,'#67442c');
    skull.skull(0,0,12.6)
   })
  }
 }else if(/ward_seal/.test(id)){
  const broken=id.endsWith('broken');
  c.scale(1,.73);oval(0,-4,46,46,broken?shadow:iron,ink,2);
  for(let j=0;j<8;j++)at(0,-4,j*PI/4,()=>{
   if(broken){
    const z=motion?.shift??1;
    c.translate(n()*7*z,n()*-15*z);c.rotate(.14*sin(z*PI))
   }
   shape([-15,-37,0,-47,15,-37,7,-19,-6,-18],stone,ink,2);
   line(brass,2,-10,-35,0,-42,10,-35);gem(0,-30,4,broken?ink:jade);
   if(!broken)lance(0,0,-PI*.5,j%2?15:26,6,glint,ink,1)
  });
  if(!broken){wash(0,-4,47,47,'#83e3c59c');dot(0,-4,6,ivory)}
  else for(let j=0;j<12;j++)flake(n()*34-17,n()*31-20,n()*6,3,'#625065',n)
 }else if(id==='ruin_lever'){
  plinth(14,32);plinth(3,26,brass);
  oval(0,2,8,15,ink,glint,1.8);dot(0,2,6,iron,ink,1.2);
  at(0,2,.46,()=>{post(0,-41,43,iron);box(-10,-48,20,14,'#ad3428',ink,2);bolt(0,-42,3)});
  sides(()=>{for(let j=0;j<3;j++)bolt(16,-3+6*j)})
 }else if(id==='cellar_hatch'){
  for(let j=-3;j<=3;j++){
   box(j*11-5.5,-33,11,59,wood,ink,1.7);line('#f5be7559',1,j*11-3,-30,j*11+1,24)
  }
  for(const h of [-26,12]){box(-41,h,82,7,iron,ink,1.7);for(let j=-3;j<=3;j++)bolt(j*11,h+3.5,1.85)}
  oval(16,-4,8,9,null,ink,5);oval(16,-5,8,9,null,glint,2)
 }else if(/arch|windlass/.test(id)){
  const hell=id==='gate_arch',win=id==='windlass_gate';
  sides(()=>{
   arc(12,-34,10,-9,17,31,'#35202139',6);
   arc(12,-34,10,-9,17,31,hell?'#d741285f':'#d597627a',2);
   if(fin&&!win)for(let i=0;i<3;i++){
    oval(17,-31+5*i,i%2?1.5:2.5,3.5,null,ink,2.2);arc(15,-32+5*i,17,-35+5*i,18,-32+5*i,glint,1)
   }
   at(35,0,0,()=>{
    plinth(12,16,hell?iron:stone);
    if(win)post(0,-41,58,wood,17);
    else for(let j=0;j<4;j++){box(-10,-37+j*13,21,14,hell?iron:stone,ink,1.8);line(hell?'#d35242':ivory,1,-7,-34+j*13,6,-34+j*13)}
    if(hell){shape([-10,-25,-15,-55,4,-40,20,-49,8,-20],iron,ink,2);fire(1,-2,7)}
   })
  });
  if(win){
   box(-50,-40,100,11,wood,ink,2);
   sides(()=>{for(let j=0;j<5;j++)box(9+j*4,-44,4,21,brass,ink,1);
    for(let j=0;j<6;j++)oval(25,-23+j*7,2.8,5,null,ink,2.4)});
   box(-30,13,60,8,iron,ink,2);dot(0,-35,9,iron,ink,2);bolt(0,-35,4)
  }else{
   for(let j=-3;j<=3;j++)at(j*10,-40+j*j*1.28,j*.22,()=>box(-5,-9,12,20,hell?iron:stone,ink,1.9));
   gem(0,-39,9,hell?'#f43532':gold)
  }
 }else if(id==='witch_bell'){
  // A dead hazel crook with knotted votive cords, bone tokens and crow quills.
  // Keep the centre open for the swinging bell and the negative-space crescent.
  const bark='#684139',mint='#86f6ce',bone='#dfd5a8',cord='#942d3a';
  function path(d,f,s=ink,w=1.6){
   const p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}if(s&&Linework)Linework.stroke(c,f,s,w,p);else if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
  }
  function bough(d,w){
   path(d,null,ink,w+2.6);path(d,null,bark,w);path(d,null,'#c08b5b',.88)
  }
  function tie(x,y,w,a){
   at(x,y,a,()=>{for(let i=0;i<3;i++){
    line(ink,3.7,-w,-3+i*3,w,-1+i*2);
    line(i===2?'#d95044':cord,1.9,-w,-3+i*3,w,-1+i*2)
   }})
  }
  function quill(x,y,a,h){
   at(x,y,a,()=>{
    c.scale(h/19,h/19);
    path('M0 0Q-7 4 -4 12L-1 10L-4 14L-1 22Q4 17 5 9L2 11L5 6Q4 1 0 0Z','#30233c',ink,1.2);
    arc(0,-2,3,12,-1,19,'#afa2cd',.89);line('#826795',1,-3,5,1,8,4,4)
   })
  }
  wash(0,10,61,28,'#59eae444');
  if(fin)at(0,11,0,()=>{
   c.scale(1,.48);
   for(let j=0;j<3;j++){
    const a=j*T/3;
    c.beginPath();c.arc(0,0,40,a+.21,a+1.87);
    c.strokeStyle='#aceac6a6';c.lineWidth=1.9;c.stroke();
    at(0,0,a,()=>{line('#b4dabfb9',1.55,30,-4,39,0,30,4);line(mint,1.35,36,0,45,0)})
   }
   line('#c1ddc586',1.3,-19,-16,0,24,19,-16,-19,-16)
  });
  bough('M-28 12 Q-56 -11 -40 -44 M-41 -29 L-50 -36 L-49 -47',3.6);
  bough('M-28 6 Q-24 -14 -37 -32 Q-40 -47 -24 -55 L-26 -67',5);
  bough('M-31 -25 Q-24 -37 -13 -43 L-18 -62',4);
  bough('M30 14 Q37 -6 34 -24 L43 -43 L41 -55 M40 -38 L52 -47',4.6);
  bough('M30 6 L28 -16 L18 -39 L23 -55',4);
  path('M-43 19L-33 9L-36 -5L-29 -22L-33 -40L-25 -32L-22 -12L-26 4L-17 16L-28 12L-34 23L-34 16Z',wood);
  line('#d2966a',1.3,-34,13,-29,2,-30,-8,-25,-17);
  bough('M-43 -30 Q-13 -58 13 -44 L30 -31 L49 -31',5.5);
  bough('M-41 -29 Q-22 -47 3 -50 L36 -29 L46 -25',2.4);
  tie(-30,-37,5,.1);tie(29,-33,5,-.4);tie(-29,1,6,-.2);
  for(const [x,y,h] of [[-20,-40,13],[18,-40,17],[-44,-28,10],[42,-30,14]]){
   line(ink,2,x,y,x,y+h);dot(x,y+h,2.4,cord,ink,1.2);
   quill(x,y+h+2,-x*.008,abs(x)>25?14:18)
  }
  // Pendant crescent and a small bone fetish with hollow sockets.
  path('M-9 -57Q-1 -41 10 -58Q10 -37 0 -38Q-10 -39 -9 -57Z',bone,ink,1.35);
  dot(0,-49,2.4,mint,ink,1);
  arc(-31,-27,-7,-36,0,-38,ink,2);arc(0,-38,9,-33,33,-25,ink,2);
  for(const s of [-1,1]){
   for(let i=0;i<5;i++)dot(s*(5+i*4),-36+i*1.5,1.9,i%2?cord:bone,ink,.89)
  }
  const artist=Craft.atelier(c,id,Edges.tools(c),ink,bark,glint,bark);
  artist.skull(-30,-20,7.4,.2);
  for(let j=0;j<3;j++)artist.shaft(29+3*j,-10+j*5,7,j*.31-.83,.65);
  tie(31,-5,4,.1);
  if(!inert)Rites.bell(c,clock,fin)
 }else if(id==='toll_post'){
  post(-21,-45,65);box(-30,-40,66,8,wood,ink,2);bolt(-21,-36);
  for(const X of [0,21])line(ink,2,X,-31,X,-17);
  box(-6,-19,33,27,brass,ink,2);box(-1,-13,23,5,ink);bolt(10,0,4)
 }else if(id==='hellforge_anvil'){
  plinth(13,36,iron);box(-19,-14,37,29,iron,ink,2);
  for(let j=-2;j<=2;j++)fire(j*12,18,4+n()*3);
  shape([-51,-25,-21,-24,-20,-32,35,-32,35,-12,21,-12,12,-3,-15,-3,-23,-13,-37,-15],iron,ink,2.6);
  shape([-51,-25,-17,-28,-16,-34,35,-34,35,-25,-23,-20],'#bc9f8b',ink,1.7);
  line('#ff8844',2,-12,-17,27,-17)
 }else if(id.startsWith('survey')||id==='gate_pylon'){
  const hot=id==='gate_pylon',lit=id.endsWith('lit')||hot;
  plinth(12,28,iron);
  sides(()=>{
   shape([9,12,3,-25,18,-42,14,-12,29,13],hot?iron:brass,ink,2);
   line(hot?'#db392b':ivory,1.6,17,8,9,-19,15,-30);bolt(18,8)
  });
  gem(0,-17,10,hot?'#fc4837':lit?jade:'#455672');
  if(lit)fire(0,-35,9,hot?'#f85028':'#5ef4e8')
 }else if(id==='kindled_wick'){
  // A hand-planted votive with one contiguous mantle of tallow.
  const wax=grad(-15,0,15,0,'#b57946','#ffe49f','#fff3c2','#edc37b','#b57342');
  const contour=(d,f,s,w)=>{
   const p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}if(s&&Linework)Linework.stroke(c,f,s,w,p);else if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
  };
  wash(0,-7,61,58,'#ffb64439');
  contour('M-14 8Q-20 8 -19 12Q-35 15 -27 22L-18 23Q-17 30 -8 27Q-2 33 6 26Q22 30 21 23Q34 23 26 16L16 9Z','#ca8a52',ink,1.9);
  contour('M-14 10Q-20 10 -17 14Q-32 17 -24 20L-15 21Q-15 26 -6 24Q-1 29 4 23Q15 27 18 20Q32 18 17 15L13 9Z','#f6d593',null);
  contour('M-14 -23Q-16 -27 -7 -30Q1 -33 12 -29Q17 -26 15 -19L15 7Q17 15 21 17L11 16Q6 21 -3 18Q-9 22 -17 17L-13 12Z',wax,ink,2);
  if(fin){
   contour('M-14 -24L-14 -3Q-11 1 -10 -5L-9 -14Q-8 -17 -6 -13L-5 9Q-3 15 -1 10L0 -8Q1 -14 4 -10L5 -5Q9 0 10 -6L10 -15Q11 -19 15 -15L15 -25Z','#ffedb1','#bd8246',1.08);
   line('#fffad9',1.6,-12,-16,-12,-5);line('#fff8cf',1.4,-3,-10,-3,9);
   arc(-10,12,-8,17,-6,14,'#ffefb3',1.9);
   arc(8,8,9,16,16,15,'#b87b43',1.4);
   arc(-25,18,-21,15,-15,16,'#ffefbf',1.1)
  }
  contour('M-14 -25Q-9 -34 2 -30Q14 -33 15 -26Q10 -21 5 -23Q-6 -18 -14 -25Z','#ffeeb6',ink,1.55);
  contour('M-9 -25Q-4 -30 9 -27Q6 -22 -5 -23Z','#da863d');
  arc(-1,-25,1,-29,-1,-34,ink,2.6);
  if(!inert)Rites.flame(c,clock)
 }else{
  const shrine=id!=='altar_plinth',relic=id==='reliquary_shrine';
  plinth(14,36);plinth(5,29,stone,7);
  if(shrine){
   sides(()=>post(19,-35,39,relic?brass:wood));
   shape([-33,-26,-24,-39,0,-53,24,-39,33,-26,0,-35],relic?brass:wood,ink,2.2);
   line(ivory,1,-24,-33,0,-41,24,-33);
   if(relic){oval(0,-16,13,17,'#803944',gold,2);gem(0,-16,6,jade);sides(()=>fire(23,1,4.5))}
   else fire(0,-2,9)
  }else{box(-24,-16,48,19,stone,ink,2);gem(0,-2,6,'#762e3e');oval(0,-16,30,11,iron,ink,2);oval(0,-17,24,8,'#43222e',gold,1.6);bolt(0,-18,4)}
 }
 // Pick out the wear on the working edges at close range.
 if(fin){
  if(/arch|windlass|wayshrine|reliquary/.test(id)){
   const a=/arch|windlass/.test(id)?35:20;
   sides(()=>{
    for(let i=0;i<16;i++)flake(a+n()*11-5,n()*39-26,n()*2.4,n()*1.2,i%2?'#33233d7a':'#ffe7a772',n);
    if(!/windlass/.test(id)){line(gold,1.8,a-5,-3,a+5,-3);line(ink,1.2,a-5,0,a+5,0)}
    if(/toll|wayshrine/.test(id))for(let i=0;i<5;i++)lance(a+7,20,n()*1.4-2,7+n()*12,2.5,n()<.5?'#7b8c3c':'#b0b455',ink,.85)
   })
  }
  if(id==='ruin_lever'||id==='hellforge_anvil'||id==='altar_plinth'){
   for(let j=0;j<10;j++)flake(n()*44-22,14+n()*7,n()*2,n()*1.5,ivory+'86',n);
   if(id==='hellforge_anvil')for(let j=0;j<20;j++)dot(n()*46-23,-12-n()*24,n()*1.15,'#ffc47e')
  }

 }
 c.restore()
}
return {draw,gap}
})();
