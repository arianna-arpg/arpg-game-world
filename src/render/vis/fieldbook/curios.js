import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Edges } from './edges.js';
import { Lapidary } from './lapidary.js';
import { Refit } from './refit.js';
export const Curios=(()=>{
const {PI,sin,cos,max,min}=Math,T=PI*2;
function fringe(c,q,fine,w=432,h=288,cell=24,x0=0,y0=0){
 if(!fine)return;
 const {lance,line,dot,wash}=Edges.tools(c),stream=Wild.rand(4589);
 const snap=v=>Math.max(0,Math.floor(v/cell))*cell+cell/2;
 for(let y=snap(y0);y<h;y+=cell)for(let x=snap(x0);x<w;x+=cell){
  if(q.regionAt(x,y)!=='meadow_grass')continue;
  const n=q.cols?Wild.rand(Wild.seed(x,y)+4589):stream;
  // Soften cell edges with a skirt of shorter, lighter shoots.
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   if(q.regionAt(x+cell*dx,y+cell*dy)==='meadow_grass')continue;
   for(let j=0;j<12;j++){
    const a=x+dx*(10+n()*9)+(n()-.5)*21,b=y+dy*(10+n()*9)+(n()-.5)*21;
    wash(a,b,6,4,'#44501a9c');
    lance(a,b,-1.9+n(),4+n()*9,2.3,j%4?'#b3bc46':'#eac65b','#465123',.6)
   }
  }
  const a=x+n()*24-12,b=y+n()*18-6;
  for(let i=0;i<4;i++){
   const u=a+n()*10-5,v=b+n()*5;
   lance(u,v,-1.6+n()*.78,12+n()*12,2.15,i%2?'#aebf42':'#eabe53','#413716',.8);
   if(!i){line('#907128',1.25,u,v,u+7,v-23);lance(u+6,v-20,-1.17,9,2.6,'#ffe893','#57461b',.72)}
  }
 }
}
function draw(c,id,phase,t,m){
 const old=phase===3&&Refit?.stills.has(id);
 if(!old&&phase===3&&Lapidary?.paint(c,id,t,m))return;
 const {dot,line,oval,shape,at,arc,box,grad,wash,lance,flake,alpha}=old?Refit.tools(c):Edges.tools(c);
 const ink='#231d2b',black='#140f1d',bone='#ffedbb',gold='#e7a549',blue='#97effc',red='#ff424b',vio='#e093ff';
 const n=Wild.rand(832),fine=phase===3,ready=!id.endsWith('spent'),burn=id.endsWith('_lit'),wave=sin(t*T);
 const metal=(x,w,...cols)=>grad(x-w,0,x+w,0,...cols);
 const brass=(x,w)=>old?metal(x,w,'#673b30','#b37647','#f2cf8a','#ac6734','#513234'):metal(x,w,'#743222','#da813a','#ffe29a','#c98947','#743222');
 const steel=(x,w)=>metal(x,w,'#332e42','#837b87','#c3b8ad','#676573','#322e40');
 const wood=(x,w)=>metal(x,w,'#542622','#a9522d','#da9650','#803823');
 const rock=(x,w)=>metal(x,w,'#645462','#b49a82','#edd1a1','#98867a','#5c505a');
 function mirror(f){for(const s of [-1,1]){c.save();c.scale(s,1);f(s);c.restore()}}
 function stud(x,y,r=2){dot(x,y,r,gold,ink,1.15);dot(x-.4,y-.5,r*.43,bone)}
 function jewel(x,y,r,f){
  shape([x,y-r*1.36,x+r,y,x,y+r*1.36,x-r,y],f,ink,1.4);
  shape([x-r*.75,y,x,y-r,x,y+1],bone)
 }
 function spark(x,y,r,f){
  wash(x,y,r*2.6,r*2.6,f+'a7');
  shape([x,y-r*1.4,x+r*.23,y-r*.23,x+r,y,x+r*.23,y+r*.2,x,y+r*1.4,x-r*.21,y+r*.18,x-r,y,x-r*.2,y-r*.26],'#fffadc')
 }
 function hollow(x,y,w,h,f=black,trim=brass(x,w)){
  oval(x,y,w,h,trim,ink,1.8);
  oval(x,y,w*.81,h*.69,f,ink,1.2);
  arc(x-w*.78,y+h*.56,x,y+h*1.25,x+w*.6,y+h*.62,bone,1)
 }
 function foot(w,y=16,h=11){
  wash(1,y,w*1.67,h*2.8,'#211522b8');
  oval(1,y+2,w,h,'#21142494');
  if(fine)for(let k=0;k<19;k++){
   const a=n()*T,r=1+n()*.42;
   flake(r*w*cos(a),y+r*h*sin(a),1+n()*4,1+n()*2,k%3?'#34202aba':'#f8c88988',n,a)
  }
 }
 function tile(x,y,w,h,d,f,s='#635363',inset=.23){
  at(x,y,0,()=>{
   const u=w*(1-inset),v=h*(1-inset);
   const p=[-w,-v,-u,-h,u,-h,w,-v,w,v,u,h,-u,h,-w,v];
   if(d){
    shape(p.map((a,i)=>a+(i%2?d:0)),s,ink,1.95);
    for(const a of [-u,u])line(ink,1.42,a,h,a,h+d)
   }
   shape(p,f,ink,1.75);
   if(fine)line('#fff2beaa',1.28,-w+2,-v+1,-u,-h+1.6,u-1,-h+1.6,w-2,-v+1)
  })
 }
 function stick(x,y,w,h,a){
  at(x,y,a,()=>{
   box(-w,-h,w*2,h*2,wood(0,w),ink,1.9);
   if(fine)for(let i=0;i<4;i++){
    const X=(i-1.5)*w*.42;
    line('#52222ac0',.96,X,-h+2,X-1,0,X+1,h-1)
   }
   oval(0,h,w,2.7,'#d28a45',ink,1.38);
   oval(0,-h,w,2.7,'#f2b363',ink,1.4);
   if(fine)oval(0,-h,w*.55,1.26,null,'#81422f',.95)
  })
 }
 function flame(x,y,r,magic=false){
  at(x,y,0,()=>{
   c.scale(r,r);
   const f=magic?'#ac51ed':'#fa4a1d',mid=magic?vio:'#ffac29';
   wash(0,-13,44,47,f+'b3');
   for(const [scale,k,col] of [[1,0,f],[.72,2,mid],[.43,4,'#fff7c4']]){
    c.save();c.scale(scale,scale);
    c.beginPath();c.moveTo(-1,5);
    c.bezierCurveTo(-22,2,-9,-15,-14+wave*2,-22);
    c.quadraticCurveTo(-6,-20,-6,-11);
    c.bezierCurveTo(-3,-21,-13,-24,4+wave*5,-38+sin(t*T*2+k)*3);
    c.bezierCurveTo(0,-24,12,-22,8,-12);
    c.quadraticCurveTo(13,-15,14+wave*2,-24);
    c.bezierCurveTo(21,-13,19,5,-1,5);
    c.fillStyle=col;c.fill();
    if(!k){c.strokeStyle=magic?'#4a266a':'#931f19';c.lineWidth=1.5;c.stroke()}
    c.restore()
   }
   if(fine)for(let j=0;j<7;j++){
    const v=(t+j*.31)%1;
    dot((j%2?-1:1)*(12+sin(v*T+j)*6),-14-30*v,1.6*sin(v*PI),j%2?bone:mid)
   }
  })
 }
 function boulder(x,y,w,h,a){
  at(x,y,a,()=>{
   const draw=(p,f,s)=>shape(p.map((v,i)=>v*(i%2?h:w)),f,s,1.7);
   draw([-1,0,-.71,-.76,.14,-1,.79,-.61,1,.38,.46,1,-.62,.85],grad(0,-h,0,h,'#c0a886','#5c5460','#443a47'),ink);
   draw([-.92,-.06,-.67,-.7,.12,-.93,.74,-.59,.38,-.15,-.36,.24],'#c7ae89');
   draw([-.35,.24,.42,-.13,.44,.9,-.54,.77],'#91857a');
   if(fine)line('#f6dcac',1.2,-w*.7,-h*.63,w*.11,-h*.9,w*.47,-h*.66)
  })
 }
 if(id.startsWith('ritual_plinth')){
  const mode=id.split('_')[2],lost=mode==='cursed',pure=mode==='sanctified',buried=mode==='buried';
  const glow=lost?vio:pure?'#fff49c':ready?'#ff9f42':'#635059';
  foot(42,9,20);
  tile(0,1,39,26,8,rock(0,39));
  tile(0,-6,34,23,7,'#837173','#594554');
  tile(0,-10,36,23,4,ready?'#a69480':'#77656a');
  tile(0,-10,30,18,0,'#4a3544');
  if(fine)for(let i=0;i<28;i++){
   const x=n()*60-30,y=n()*36-28;
   flake(x,y,1+n()*3,.7+n(),i%2?'#302333':'#dbb48773',n)
  }
  for(const a of [-1,1])for(const v of [-1,1])at(a*29,v*17-10,0,()=>{
   c.scale(a,v);
   shape([-6,0,0,-5,4,-4,4,1,0,4,-7,4],'#322435',ink,1.3);
   line(glow,1.7,-4,1,1,1,1,-3);if(ready)wash(0,0,9,9,glow+'99')
  });
  if(buried){
   for(let i=0;i<110;i++){
    const a=n()*T,d=Math.sqrt(n());
    flake(d*33*cos(a),-7+d*23*sin(a),4+n()*10,2+n()*6,['#8b5d42','#654439','#b17e52','#533531'][i%4],n,a)
   }
   for(const [x,y,r] of [[-14,-14,11],[10,-12,9],[1,4,12]]){
    oval(x,y,r,r*.83,metal(x,r,'#763e31','#d4844e','#793224'),ink,1.6);
    arc(x-r*.91,y-1,x,y+r*.7,x+r*.95,y-1,gold,1.6);
    hollow(x,y-r*.66,r*.66,r*.32,'#422330','#e5ac67')
   }
   shape([17,6,25,1,30,9,20,14],'#c67944',ink,1.3)
  }else{
   if(pure)for(let j=0;j<16;j++){
    const a=T*j/16;
    lance(0,-10,a,j%2?29:39,5,'#ffdf75','#86462b',1.1)
   }
   oval(0,-9,22,16,brass(0,22),ink,2);
   hollow(0,-13,21,14,lost?'#331449':pure?'#ffe187':'#291a27',ready?brass(0,20):'#736265');
   if(lost){
    for(let i=0;i<3;i++)at(0,-13,i*T/3+t*T,()=>arc(-14,1,-3,-14,6,0,'#d696ff',2));
    mirror(()=>shape([16,-6,24,-19,25,-31,30,-20,24,-5],'#6b4079',ink,1.4));
    flame(0,-11,.88,true)
   }else if(pure){wash(0,-13,40,37,'#fff8c5f4');spark(0,-16,16,'#ffffa2')}
   else if(ready){jewel(0,-13,6,glow);wash(0,-13,20,15,'#ff882355')}
   else{
    line(ink,3,-8,-14,3,-7,-1,0,11,6,8,19,12,34);
    for(let j=0;j<25;j++)flake(11+n()*20,-5+n()*32,1+n()*5,2,'#44343c',n)
   }
  }
 }else if(id.startsWith('ritual_sigil')||id.endsWith('ember_ring')){
  const warmth=id.endsWith('ember_ring'),lit=+id.at(-1)||0;
  if(warmth){
   for(let i=0;i<8;i++)at(0,0,T*i/8,()=>{
    const y=-47+wave*1.5;
    wash(0,y,25,12,'#ef74254a');
    arc(-15,y+2,0,y-3,13,y+1,'#ffbd57dd',1.6);
    for(let j=0;j<6;j++){
     const k=(t+j*.39+i*.22)%1;
     flake(15*sin(7*j+i),y+10-19*k,2.6*sin(PI*k),1.2,j%2?bone:'#ff822b',n,k*2)
    }
   })
  }else{
   for(const r of [39,45,50]){
    dot(0,0,r,null,'#201420aa',3);
    dot(0,1,r,null,ready?'#c09064':'#846c5f',1.15)
   }
   for(let i=0;i<36;i++)at(0,0,T*i/36,()=>{
    if(fine)line('#39252c',1.6,-2,-48,i%2?1:-2,-44,2,-42);
    if(!ready&&i%4===0)line(ink,2,-4,-34,0,-46,-3,-48,2,-55)
   });
   for(let i=0;i<3;i++)at(0,0,i*T/3,()=>{
    const col=i<lit?vio:'#996345';
    line(ink,4,0,-11,0,-39);line(col,1.75,0,-11,0,-39);
    if(i<lit)wash(0,-44,19,19,'#ba31ffcb');
    tile(0,-44,9,9,0,'#392332');
    jewel(0,-44,5,col);
    if(i<lit)spark(0,-44,3,vio)
   });
   dot(0,0,11,null,ink,3);dot(0,0,11,null,ready?gold:'#987b65',1)
  }
 }else if(id.startsWith('ritual_brazier')||id.startsWith('rack_oil')){
  const pitch=id.startsWith('rack'),lit=pitch?ready:burn;
  foot(29,19);
  mirror(()=>stick(17,7,4,19,.4));
  if(!pitch)stick(0,14,4,16,0);
  shape([-29,-12,29,-12,20,9,10,16,-10,16,-20,9],pitch?steel(0,28):brass(0,30),ink,2.2);
  hollow(0,-13,29,13,'#241826',pitch?steel(0,26):brass(0,27));
  if(pitch){
   shape([-26,-19,-44,-13,-33,-4,-20,-6],'#917476',ink,2);
   line(ink,3.3,-18,-13,-37,-12,-38,-8);
   if(ready)oval(-38,-4,2.5,4,ink);
   stick(25,-22,3,20,.72);dot(36,-36,5,ink);dot(36,-36,2,gold)
  }else for(let j=0;j<11;j++)flake(19*sin(j*4),-13+6*cos(5*j),5,4,j%3?'#473344':'#76536a',n);
  if(lit)flame(0,-12,pitch?.84:1,!pitch);
  if(pitch){
   // A low, broad dipping trough with a banded firebox underneath.
   tile(0,6,25,6,4,steel(0,27));
   for(let i=-2;i<=2;i++)box(i*8-2,3,4,7,ready?'#fa722c':black,ink,1.4);
   mirror(()=>{stud(22,6);arc(26,-12,43,-10,26,1,ink,4);arc(26,-12,43,-10,26,1,'#a98879',1.85)})
  }else{
  mirror(()=>{
   shape([5,16,14,-2,23,-9,31,-29,30,-7,22,11],pitch?'#493847':brass(8,27),ink,1.6);
   stud(19,4)
  });
  if(fine)jewel(0,5,5,lit?vio:'#65505b')
  }
 }else if(id.startsWith('casket')){
  const k=+id.at(-1)||0;
  at(-4,-5,-.24,()=>{
   foot(30,14,31);
   tile(0,1,24,39,7,rock(0,24));
   tile(0,1,19,34,0,'#32202a');
   if(!k)tile(0,4,15,28,0,'#592938');
   const lift=k?0:m?.swing??1;
   at(27*lift,-4-9*lift-4*sin(lift*PI),.56*lift,()=>{
    tile(0,0,22,37,5,'#b9a68c','#625364');
    tile(0,0,18,32,0,'#716163');
    shape([-14,23,-15,-9,-9,-16,9,-16,15,-9,12,24,6,29,-8,29],rock(0,15),ink,1.5);
    oval(0,-20,9,10,'#d6c7aa','#44343b',1.7);
    if(fine){
     line('#76605a',2,-9,-20,-5,-26,0,-25,6,-26,9,-19);
     mirror(()=>{lance(7,-19,1.32,10,4,'#988070','#503b39',1);arc(3,2,2,14,5,25,'#76615a',1.15)})
    }
    line('#514446',1.4,-6,-21,-3,-20,0,-21,1,-17,3,-20,6,-21);
    line('#685655',1.3,-3,-15,3,-15);
    mirror(()=>{
     line('#483943',2,14,-7,9,0,1,-4);line(bone,1,12,-9,8,-3,3,-6);
     if(fine)line('#695552',1.6,6,2,9,25)
    });
    line(ink,4,0,0,0,22);line(bone,2,0,0,0,22);
    if(k<3)line(ink,1.8,-22,1,-16,-3,-8,3,-3,1);
    if(k<2)line(ink,2.1,21,-7,14,-1,14,5,5,11,4,20)
   });
   for(const [i,y] of [21,-9,6].entries()){
    if(i<k){
     tile(0,y,26,3.85,2,grad(0,y-4,0,y+4,'#ced2c8','#686372','#393342'),ink);
     for(const x of [-21,21])stud(x,y);
     if(i===0)jewel(0,y,3,gold)
    }else for(const s of [-1,1])at(24*s,y,-s*(.3+i*.5),()=>{
     box(-7,-3,14,6,steel(0,7),ink,1.4);stud(0,0)
    })
   }
  })
 }else if(id.startsWith('scavenger')){
  const dug=id.endsWith('dug');
  at(0,0,.36,()=>{
   foot(29,5,32);
   for(let i=0;i<86;i++){
    const a=n()*T,d=.79+n()*.44;
    flake(30*d*cos(a),4+32*d*sin(a),2+n()*9,2+n()*6,['#392226','#bb8042','#815034','#573531'][i%4],n,a)
   }
   oval(0,2,24,31,dug?'#bc7848':'#673826','#45202a',2);
   if(dug){
    oval(0,5,20,28,grad(0,-23,0,30,black,'#2a1920','#663724'));
    for(let i=0;i<12;i++)line('#352022',1.7,-20+3*i,-16,-16+3*i,-21-n()*6)
   }else{
    for(let i=0;i<54;i++){
     const a=n()*T,d=n();
     flake(24*d*cos(a),31*d*sin(a),5+n()*9,3+n()*6,['#bd7640','#925436','#7d432f'][i%3],n)
    }
    at(0,-4,-.5,()=>{
     oval(0,4,11,4,'#41212b');
     shape([-6,-18,6,-18,4,4,-4,3],steel(0,6),ink,1.5);
     stick(0,-32,3.5,12,0);stud(0,-47,5);
     shape([-17,-23,-11,-18,11,-18,17,-23,17,-16,12,-13,-12,-13,-17,-17],brass(0,17),ink,1.8);
     jewel(0,-17,4,blue)
    })
   }
   if(fine)for(let j=0;j<18;j++)lance(28*sin(4*j),35*cos(4*j),n()*T,6+n()*8,5,j%2?'#b5913e':'#879038',ink,.78)
  })
 }else if(id==='grave_perched_crow'){
  foot(22,24,8);stick(0,10,6,19,.09);stick(1,2,5,23,1.53);
  for(const x of [-7,5]){
   line(ink,3,x,-13,x-3,-2,x+2,2);
   line('#a57758',1.3,x-1,-8,x-3,-3,x-7,1)
  }
  at(0,-22,-.1,()=>{
   for(let j=0;j<4;j++)lance(10,2,.49+j*.17,34-j,8,'#363550',black,1.6);
   oval(0,1,16,19,'#242033',black,2,-.56);
   shape([-6,-9,11,-10,21,-3,28,13,7,10,-4,5],'#464561',black,1.6);
   for(let j=0;j<4;j++)lance(1,2-j*3,.44+j*.14,24,6,j%2?'#393854':'#535977',black,1.1);
   const peck=Math.pow((1-cos(T*t))*.5,4);
   at(-11-1.6*peck,2+.7*wave+4*peck,.095*wave-.21*peck,()=>{
    dot(-2,-13,12,'#262338',black,1.7);
    shape([-11,-17,-26,-12,-29,-7,-10,-10],'#8c8a91',black,1.6);
    arc(-10,-19,-4,-25,6,-20,'#656987',1.7);dot(-6,-14,3,black);if(t<.78||t>.86)dot(-6.5,-15,1.6,bone);else line('#928b98',1,-9,-14,-4,-14)
   })
  })
 }else if(id.startsWith('glitter')){
  const log=id.endsWith('log');
  foot(43,7,17);
  if(log){
   at(0,-5,1.23,()=>{
    stick(0,0,18,37,0);hollow(0,-37,18,7,'#261b1d','#df9658');
    for(let j=0;j<7;j++)line(j%2?'#672927':'#dda254',2,j*5-16,-28,j*5-14,2,j*5-17,32)
   });
   stick(9,-25,5,12,.37)
  }else{
   boulder(-7,-7,34,25,-.33);boulder(22,0,18,18,.3);
   line('#372934',3,-30,12,-3,-6,7,-4,14,-14)
  }
  for(let j=0;j<19;j++){
   const x=-14+13*sin(j),y=(log?-9-x*.32:-15)+4*cos(j*4);
   oval(x,y,4+n()*2,2+n()*1.6,j%2?'#63732e':'#939b41','#424324',.68);
   if(fine)lance(x,y,n()-2,4+n()*5,2.2,'#bfbd59','#4c5227',.55)
  }
  for(let j=0;j<5;j++){
   const x=j*10-23,y=13+3*cos(j*5)-x*.14,f=j%2?'#51e4be':gold;
   if(j%2)jewel(x,y,4,f);else hollow(x,y,5,3,gold,gold);
   const a=(t+j*.43)%1;
   if(a<.32)spark(x-1,y-2,7*sin(a*PI/.32),f)
  }
  boulder(-26,20,13,8,.18);boulder(18,14,9,5,-.24)
 }else if(id.startsWith('wayfarer_fire')){
  if(fine)Patina.foot(c,'embers','ash',0,4,44);
  foot(39,1,25);
  oval(0,0,36,21,'#432a2b');
  for(let j=0;j<12;j++){
   const a=T*j/12+(fine?.07*sin(j*7):0),u=(35+(fine?3*cos(j):0))*cos(a),v=21*sin(a);
   if(fine)Patina.plate(c,u,v,32,j,({chip})=>chip(0,0,6+4*(1+sin(j*4)),j%2?'#9b8770':'#887867'));
   else boulder(u,v,9+n()*3,6+n()*3,a+1.5)
  }
  for(let j=0;j<4;j++)stick((j-1)*3,-4+j*2,4.7,21+n()*7,(j%2?-1:1)*(.57+n()*.7));
  if(burn){
   wash(0,0,47,29,'#ff7423bd');
   for(let j=0;j<18;j++)flake(22*sin(j*4),9*cos(j*3),3,1.8,j%2?gold:'#eb4424',n);
   flame(-7,2,.94);flame(9,0,.71);flame(0,-3,1.2)
  }
 }else if(id.startsWith('still_')){
  if(fine)Patina.foot(c,id.split('_')[1],id.includes('ironbark')?'heath':id.includes('cinder')?'ash':'yard',0,13,35);
  const bark=id.includes('ironbark'),hot=id.includes('cinder');
  const f=bark?'#93e68b':hot?'#ff7234':blue;
  const liquid=ready?f:'#42293a';
  foot(37,18,13);
  if(bark){
   for(const a of [-1,1])stick(18*a,15,6,18,a*.53);
   oval(0,0,28,26,wood(0,28),ink,2);
   if(fine)for(let i=-3;i<=3;i++)arc(6*i,-8,10*i,10,5*i,20,'#713325',1.6);
   arc(-26,5,0,27,26,5,ink,6);arc(-26,5,0,27,26,5,'#91736a',3.3);
   hollow(0,-12,30,14,liquid,wood(0,29));
   mirror(()=>{
    for(const [col,w] of [[ink,7],['#884027',4.7],['#c78545',1.6]]){
     arc(7,24,45,10,30,-19,col,w);arc(19,-9,39,-13,21,-32,col,w);
     arc(17,20,24,24,39,24,col,w*.7)
    }
    for(let i=0;i<4;i++)lance(27,-19+i*8,-1.26+i*.58,13+n()*6,8,i%2?'#70a146':'#b3bf54',ink,1.28)
   });
   stick(-12,-23,2.8,17,-.54);
   if(ready){
    wash(0,-19,35,27,'#94f64899');
    for(let j=0;j<7;j++){
     const u=old?((t||0)+j*.137)%1:j/7;
     alpha(1-u*.83,()=>dot(11*sin(j*4)+sin(u*T)*2,-13-u*28,1+j%3,'#a6eb82','#ddffc1',.8))
    }
    if(old){arc(-21,-12,-4,-5,16,-10,'#f8ffab',1);mirror(()=>{for(let i=0;i<3;i++)line('#ecdb93',.74,28,-13+8*i,32+i*4,-19+i*9)})}
    lance(0,-11,-.36,14,8,'#508e35',ink,1)
   }
  }else{
   const flask=(x,y,r,cap)=>{
    const glass=metal(x,r,'#3a3b59','#81aac3','#bddce1','#61869c','#423b5a');
    at(x,y,0,()=>{
     c.scale(r/20,r/20);
     shape([-7,-35,7,-35,7,-19,14,-12,19,-3,20,7,14,16,0,20,-15,16,-20,8,-19,-2,-15,-11,-7,-19],glass,ink,2);
     if(ready){
      arc(-17,2,0,18,17,2,liquid,5);
      oval(0,7,16,10,'#3485a7');oval(0,3,17,7,liquid,'#295c7a',1.5);
      arc(-13,4,0,12,14,3,'#ebffff',1.6)
     }else oval(0,10,13,5,'#334462');
     arc(-7,-15,-16,-8,-15,0,'#f1feff',3.3);
     box(-10,-34,20,7,brass(0,10),ink,1.6);
     if(cap)box(-6,-40,12,6,wood(0,6),ink,1.6)
    })
   };
   tile(-11,17,25,9,7,'#4d4151');
   if(hot){
    for(let i=0;i<8;i++)boulder(-32+i*6,16+3*sin(i*2),7,5,i);
    if(ready)for(let i=0;i<7;i++)flake(-32+i*6,18,5,4,i%2?gold:red,n,i);
    oval(-12,-4,22,22,metal(-12,22,'#752a23','#d66531','#ffbe65','#ae4c2a','#672125'),ink,2);
    hollow(-12,-5,10,10,'#53242b');
    dot(-12,-5,6,liquid,ink,1.3);
    shape([-34,-14,-29,-25,-16,-33,-7,-33,6,-22,10,-14],brass(-12,21),ink,2);
    tile(-12,-14,24,3,1,brass(-12,24));
    if(ready)wash(-12,-4,21,22,'#ff9036a5')
   }else flask(-13,-3,23,false);
   for(const [col,w] of [[ink,8],[hot?'#f39648':'#b3cfdf',4.5],[bone,1.3]]){
    arc(-12,hot?-33:-41,17,-56,25,-32,col,w);
    line(col,w,25,-32,25,-9)
   }
   if(hot){
    for(let i=0;i<3;i++)oval(25,-27+i*6,12,4,null,ink,4,-.15);
    for(let i=0;i<3;i++)oval(25,-27+i*6,12,4,null,gold,2.25,-.15)
   }else{
    hollow(24,-32,9,5,'#538fa5');
    if(fine)arc(-24,-6,-18,-11,-12,-9,'#eefeff',1.35)
   }
   if(hot){
    oval(25,14,13,12,brass(25,13),ink,2);
    hollow(25,5,12,5,liquid);
    if(ready)oval(25,-3,2,4,'#ffb83e',ink,1)
   }else flask(25,11,14,false);
   if(fine&&ready)for(let j=0;j<3;j++)spark(-18+9*j,1-8*j,2.2,liquid)
  }
 }else if(id.startsWith('rack_whetstone')){
  foot(35,18,13);
  stick(-2,19,6,32,1.54);
  mirror(()=>stick(22,5,5,21,.28));
  // In profile the axle sits between two cheeks. A worn groove
  // crosses the tread where the blade bears against it.
  at(-4,-9,.18,()=>{
   oval(11,0,19,25,'#4a4452',ink,2.2);
   box(0,-25,12,50,grad(0,-25,0,25,'#fbe2af','#8b8380','#473c4b'));
   oval(-3,0,20,25,ready?'#baa991':'#7c7070',ink,2.3);
   oval(-3,0,16,21,null,'#6c5a59',1.3);
   oval(-3,0,11,16,null,'#e9cc9c',1.5);
   if(fine)for(let j=0;j<24;j++)line('#5c535d9e',.98,-3+12*sin(j),17*cos(j),-3+18*sin(j),22*cos(j));
   dot(-4,0,8,steel(-4,8),ink,2);
   line(ink,7,-4,0,-20,13,-30,13);line(gold,4,-4,0,-20,13,-30,13);
   stud(-4,0,3)
  });
  stick(25,0,4,26,-.04);
  if(ready){
   shape([4,-27,36,-34,38,-27,14,-22],steel(20,18),ink,1.3);
   for(let j=0;j<9;j++)lance(9,-25,-2.8+n()*2,6+n()*17,2,gold);
   spark(9,-25,7,gold)
  }
 }else if(id.startsWith('rack_anvil')){
  foot(32,21,12);
  for(let j=-3;j<=3;j++)stick(j*6,13,5,14,-j*.09);
  hollow(0,3,25,11,'#936046','#b4875f');
  tile(0,0,23,7,6,steel(0,24));
  shape([-19,0,-11,-12,-29,-17,-42,-30,33,-30,33,-16,16,-11,11,-5,16,1],metal(0,36,'#504c65','#7ca0b5','#46556d','#2e2a41'),ink,2);
  shape([-48,-32,-20,-37,32,-37,38,-31,33,-23,-16,-23],ready?'#98d7e5':'#998993',ink,2);
  line('#e8f9fe',1.9,-40,-32,30,-34);
  if(ready){
   for(let j=0;j<5;j++)shape([-21+j*11,-22,-17+j*11,-13+n()*8,-14+j*11,-22],'#afeeff','#446e94',1.2);
   wash(0,-27,45,14,'#a2f8ff8e');spark(21,-32,6,blue);spark(-21,-24,3,blue)
  }
  at(21,14,.65,()=>{stick(0,3,3,20,0);tile(0,-13,13,5,4,steel(0,15))})
 }else if(id.startsWith('blood_chalice')){
  const level=m?.level??(+id.at(-1)||0);
  foot(25,23);
  oval(0,24,24,10,'#843322',ink,2);hollow(0,20,23,10,'#622637');
  shape([-16,21,-6,10,-8,-10,8,-10,6,10,16,21],brass(0,13),ink,2);
  mirror(()=>{
   for(const [col,w] of [[ink,8],['#dc8241',4.5]]){
    arc(17,-23,43,-42,33,-15,col,w);arc(33,-15,31,-7,16,-5,col,w)
   }
  });
  shape([-29,-24,29,-24,26,-8,18,0,8,5,-8,5,-18,0,-26,-8],brass(0,29),ink,2);
  hollow(0,-23,29,14,'#381427');
  if(level){
   const volume=Math.min(level,1),rise=Math.max(0,level-1);
   c.save();c.translate(0,-19-3*rise);c.scale(Math.sqrt(volume),Math.sqrt(volume));c.translate(0,19);
   oval(0,-19,17+6*rise,5+4*rise,grad(0,-30,0,-14,'#7e0d39','#e41937','#750d27'));
   arc(-13,-20,-7,-15,7,-18,'#ff7370',1.5);wash(0,-24,29,19,'#ff003667');c.restore()
  }
  if(!ready)for(let j=0;j<5;j++)line('#752037',2,-16+j*6,-14,-17+j*6,-4-n()*8);
  for(let j=0;j<2;j++)jewel(0,j*11+6,5,j+.71<level?red:'#392138');
  if(fine)mirror(()=>{for(let j=0;j<3;j++)lance(8+j*6,-1-j*3,-1.35,9-j,5,'#7a2a27',ink,1)})
 }else if(id.startsWith('iron_cage')){
  const feral=id.includes('feral'),k=+id.at(-1)||0,f=feral?red:blue;
  foot(37,23,14);
  tile(0,19,31,10,6,steel(0,32));
  tile(0,-3,28,27,3,'#1a1422');
  if(k){
   wash(0,-7,27,25,f+'6d');
   if(feral){
    shape([-16,-2,-8,-16,-12,-26,-3,-20,4,-19,13,-26,9,-14,16,-1,8,10,-9,10],'#482033',black,1.5);
    mirror(()=>{lance(2,-6,-.55,10,6,red);dot(6,-8,1.5,bone)});
    for(let j=0;j<5;j++)shape([-8+3.3*j,0,-6+3.3*j,j%2?4:7,-4+3.3*j,0],bone)
   }else{
    oval(0,-4,14,16,'#253443',black,1.7);
    for(const x of [-6,6])oval(x,-8,3,4.3,blue);
    arc(-4,1,0,4,4,1,'#6ca4b0',1.5)
   }
  }
  mirror(()=>stick(28,-2,4,25,0));
  function gate(){
   for(const x of [-24,-14,0,14,24])box(x-2,-26,4,49,steel(x,2),ink,1.35);
   for(const y of [-24,20])tile(0,y,28,3,2,steel(0,28))
  }
  // Swing around the left jamb. The grille narrows to an edge
  // as it passes the viewer, then shows its reverse face.
  const swing=k?0:m?.swing??1;
  if(!swing)gate();
  else at(-28-1.32*swing,9*swing+10*sin(PI*swing),-.45*swing,()=>{
   const v=swing<=.5?cos(PI*swing):.56*cos(PI*swing);
   c.scale(Math.abs(v)<.027?.027:v,1-.1*swing);c.translate(28,0);gate()
  });
  tile(0,-31,34,11,6,steel(0,35));
  for(const x of [-22,-11,0,11,22])line('#272132',3,x-3,-37,x+3,-26);
  oval(0,-42,7,7,null,ink,6);oval(0,-42,7,7,null,gold,2.6);
  for(const [i,y] of [17,-18,6].entries()){
   const intact=i<k;
   at(0,y,i===2?-.035:i===1?.07:.025,()=>{
    for(let j=-5;j<=5;j++){
     if(!intact&&Math.abs(j)<5)continue;
     const x=j*6,Y=intact?0:6;
     oval(x,Y,4.2,j%2?2:3,null,black,3.4);
     oval(x,Y,4.2,j%2?2:3,null,intact?'#e8b65d':'#74646a',1.7)
    }
   })
  }
  if(k){
   jewel(0,-31,6,f);
   if(feral)for(const s of [-1,1])for(let j=0;j<3;j++)lance(s*(15+j*2),-7+j,s>0?2:1.24,6+j%2*2,3.2,'#eab78c',ink,1);
  }
  else for(let j=0;j<6;j++)oval(12+j*5,30+2*sin(j),4,2,null,j%2?gold:ink,2)
 }else throw Error(id)
}
// All ironwork, including an idle open cage, shares the strike frame.
const stationScale=radius=>radius/28;
return {fringe,draw,stationScale}
})();
