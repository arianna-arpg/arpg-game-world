import { Linework } from './linework.js';
import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Edges } from './edges.js';
import { Lapidary } from './lapidary.js';
import { Switches } from './switches.js';
// The small props use the same three values as the landscape: a deep
// contact line, a warm bevel on the left and cool shadow on the right.
export const Encounters=(()=>{
const {sin,cos,PI,min,max}=Math,T=PI*2;
const clamp=x=>max(0,min(1,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x));
const ink='#241b2a',deep='#150f1a',bone='#ffebbb',gold='#efaf4f',red='#c44234',ice='#94f7ff';
const feeds=[0,1,1,2,2,3,'bloom'];
function draw(c,id,phase,time=0,m={}){
 if(phase===3&&Lapidary?.paint(c,id,time,m))return;
 const {dot,oval,line,shape,grad,box,arc,lance,flake,wash,alpha,at}=Edges.tools(c);
 const fine=phase===3,n=Wild.rand(5872),p=time*T,u=sin(p),[group,k,state]=id.split('_'),spent=id.endsWith('_spent');
 const band=(w,...s)=>grad(-w,0,w,0,...s);
 const brass=band(29,'#783725','#de8238','#ffdf87','#bb6831','#6a352a');
 const iron=band(25,'#494253','#83909d','#e1e6db','#788392','#3d384c');
 const timber=band(29,'#542726','#c6783a','#a35831','#633029');
 function path(data,f,s=ink,w=1.8){
  const q=new Path2D(data);
  if(f){c.fillStyle=f;c.fill(q)}if(s&&Linework)Linework.stroke(c,f,s,w,q);else if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke(q)}
 }
 function pair(draw){for(const side of [-1,1])at(0,0,0,()=>{c.scale(side,1);draw(side)})}
 function bar(x,y,X,Y,w,f,h){
  line(ink,w+2.5,x,y,X,Y);line(f,w,x,y,X,Y);
  if(h&&fine)line(h,1.1,x-.8,y-.7,X-.8,Y-.7)
 }
 function pin(x,y,r=1.85){dot(x,y,r,gold,ink,1.24);dot(x-.5,y-.6,r*.46,bone)}
 function shine(x,y,r,col=bone){
  wash(x,y,2.2*r,2*r,col+'8f');
  shape([x-r,y,x-1,y-1,x,y-r*1.35,x+1,y-1,x+r,y,x+1,y+1,x,y+1.4*r,x-1,y+1],col)
 }
 function gem(x,y,r,col){
  shape([x,y-r*1.45,x+r,y,x,y+1.45*r,x-r,y],col,ink,1.45);
  shape([x-r*.75,y,x,y-r,x,y+.2],bone)
 }
 function soil(rx,ry,y=3,col='#49302b'){
  wash(1,y,rx*1.5,ry*1.58,col+'ac');
  for(let j=0;j<35;j++){
   const a=j*2.4,x=cos(a)*rx*(.73+n()*.38),Y=y+sin(a)*ry*(.8+n()*.29);
   flake(x,Y,2+n()*8,1+n()*4,j%4?col+'83':'#eaca8f65',n,n()*3)
  }
  oval(3,y+3,rx*.93,ry*.86,'#16102060')
 }
 function leaves(x,y,ang,r=14){
  at(x,y,ang,()=>{
   for(let j=-1;j<2;j++){
    const a=j*.64;
    lance(0,0,a,r+j*2,r*.58,j<1?'#659849':'#9eb64a',ink,1.25);
    if(fine)line('#d4d967',.95,2,0,r*.76*cos(a),r*.76*sin(a))
   }
  })
 }
 function roll(x,y,a,w,color,lit){
  at(x,y,a,()=>{
   box(-w,-8,2*w,16,grad(0,-8,0,9,lit,color,color,'#593331'),ink,1.7);
   oval(w,0,4.1,8,lit,ink,1.5);oval(w,.4,2,4.6,color,ink,1.16);
   for(const X of [-w*.61,w*.56]){
    box(X-2,-8,4,16,'#643c29',ink,1.18);box(X-2,-3,4,5,gold,ink,1)
   }
   if(fine)line(lit,1.1,-5,-5,5,-5)
  })
 }
 if(group==='fallen'){
  const [low,mid,high,color]=({shieldbearer:['#2e283b','#50607a','#95a9bc','#ffe185'],arcanist:['#29234c','#474f9c','#91a9f4',ice],zealot:['#4a192a','#862942','#e76b62','#ffca55'],outrider:['#273630','#486645','#adc76e','#cfff82']})[k];
  soil(48,34,6,k==='arcanist'?'#4c5976':'#412b28');
  const a={shieldbearer:.14,arcanist:-.21,zealot:.33,outrider:-.12}[k];
  at(-6,1,a,()=>{
   // Folds radiate from an empty collar and break at a torn hem.
   path('M-28 -18 Q-21 -35 -5 -30 L8 -25 Q21 -18 19 -5 L33 17 23 15 28 26 9 22 2 32 -9 27 -22 31 -25 21 -37 23 -32 11 -43 6 -34 -3Z',band(35,low,mid,high,mid,low),ink,2.3);
   for(const X of [-30,-13,3,18]){
    shape([-12,-19,X-6,23,X-5,15,X+2,25],low+'a0');
    if(fine)arc(-12,-19,X+1,11,X+4,19,high,1.35)
   }
   arc(-32,12,-7,31,20,15,gold,1.5);
   at(-19,-21,-.46,()=>{
    oval(0,0,14,12,mid,ink,2);oval(0,3,10,7,deep,ink,1.4);arc(-10,2,0,-8,11,1,high,2);
    if(fine)arc(-7,-8,1,-12,7,-6,high,1.3)
   })
  });
  const take=m.take??(spent?1:0);
  function lifted(paint){
   if(take<1)at(6*take,-17*take,-.11*take,()=>alpha(1-take*take,paint))
  }
  let glint=[-20,-26];
  if(k==='shieldbearer'){
   lifted(()=>{for(const [x,y,X,Y] of [[-43,32,2,-20],[-32,-36,29,30]])bar(x,y,X,Y,4,'#a56335','#edc678')});
   at(-30,-23,-.3,()=>{
    path('M-14 4 Q-16 -13 -3 -15 Q10 -15 13 -1 L12 8 -12 11Z',iron);
    box(-12,-2,24,7,ink);box(-2,-12,5,21,brass,ink,1.4);
    for(const x of [-8,7])pin(x,7,1.6)
   });
   at(5-7*take,1+5*take,.37-.29*take,()=>{
    path('M-24 -21 L0 -30 24 -21 21 5 Q17 23 0 36 Q-24 19 -24 -21Z',iron,ink,2.6);
    path('M-19 -17 L0 -24 19 -17 16 4 Q10 20 0 26 Q-16 13 -19 -17Z',band(16,'#40678f','#6488a8','#263657'),ink,1.6);
    shape([0,-22,5,-6,15,-9,9,2,4,2,0,20,-3,3,-12,-3,-16,-12,-4,-7],brass,ink,1.1);
    dot(0,-2,6,brass,ink,1.6);
    if(fine)for(const X of [-1,1])for(const [x,y] of [[19,-18],[18,-4],[13,12],[5,24]])pin(X*x,y,1.28);
    line('#2c2434',1.8,-17,10,-8,9,-10,3,-4,1)
   });
   lifted(()=>{bar(42,-37,15,-12,4,'#9d582e','#f4bf78');shape([9,-3,13,-21,22,-12],iron,ink,1.7)});glint=[4,-1]
  }else if(k==='arcanist'){
   for(let i=0;i<12;i++)at(-25+28*cos(i*2.4),2+30*sin(i*2.4),i,()=>gem(0,0,1.8+n()*3,'#72c8ef'));
   lifted(()=>at(17,6,.41,()=>{
    box(-13,-18,26,37,'#ebcf9b',ink,1.7);
    for(const Y of [-18,17]){box(-16,Y-3,32,6,'#fadfac',ink,1.3);oval(16,Y,2.6,3.1,'#987044',ink,1)}
    dot(0,0,8,null,'#754263',1.1);line('#754263',1.4,0,-11,7,4,-7,4,0,-11);
    if(fine)for(let j=0;j<3;j++)line('#815654',1,-9,9+j*2,6+j,9+j*2)
   }));
   bar(-42,25,-20,6,5,'#724637','#dca967');bar(-13,2,14,-19,5,'#764637','#ecbd7c');
   at(19,-23,.83,()=>{
    pair(()=>path('M1 7 Q17 0 12 -11 L8 -6 7 -1 1 2Z',brass));
    gem(0,-7,9,spent?'#49647b':'#63d7fc');pin(0,6)
   });glint=[24,-28]
  }else if(k==='zealot'){
   for(let j=0;j<15;j++){
    const x=20+j*1.4,y=-19+j*3;
    oval(x+6*sin(.3*j),y,2.7,j%2?1.6:3.2,null,ink,2.65);oval(x+6*sin(.3*j),y,2.7,j%2?1.6:3.2,null,gold,1.18)
   }
   oval(37,24,10,8,brass,ink,1.6);box(28,19,18,5,ink,gold,1.3);
   at(-1,1,-.28,()=>{
    box(-16,-10,32,36,'#633639',ink,2);
    const y=-2-9*take;
    at(0,y,0,()=>{
     shape([-19,6,-19,-13,0,-27,19,-13,19,6],brass,ink,2);
     shape([-13,1,-13,-9,0,-20,13,-9,13,1],spent?ink:'#862e38',ink,1.45);gem(0,-8,6,spent?'#5e4347':'#ffbd43')
    });
    box(-16,5,32,15,spent?deep:'#8b4534',ink,1.4);
    for(const x of [-14,13]){box(x-2,4,4,21,gold,ink,1.3);pin(x,15)}
    line(gold,2,-15,22,15,22);
    if(!spent)gem(0,10,4,'#c62e36')
   });glint=[-3,-9]
  }else{
   leaves(-33,17,2.8);leaves(21,-17,-1,15);
   at(11+11*take,-3+7*take,.73+.43*take,()=>{
    lifted(()=>{for(let j=-1;j<2;j++){
     const y=-37+j*5,x=j*6;
     bar(x,y,x*.5,2,1.6,'#ce9660');
     shape([x-3,y+1,x-3,y+10,x,y+14,x+3,y+8,x+3,y-2,x,y+2],'#e4bd61',ink,1)
    }});
    shape([-12,-7,12,-7,9,32,-8,32],timber,ink,2);
    box(-13,-9,26,6,brass,ink,1.35);box(-9,25,18,6,brass,ink,1.3);
    if(take>.4)alpha(smooth((take-.4)/.6),()=>oval(0,-9,12,4,deep,gold,1.35))
   });
   at(-13,2,.18,()=>{
    line('#ffdda6',1.28,-27,-33,20,30);
    for(const [w,b] of [[7,ink],[4,'#aa5c2c'],[1,'#ffd488']])path('M-30 -34 C-15 -38 -32 -1 -10 6 C6 9 9 33 23 31',null,b,w);
    bar(-17,1,-6,8,4,'#684334',bone)
   });
   glint=[17,-8]
  }
  const [gx,gy]=glint;
  if(!spent){wash(gx,gy,23,21,color+'72');shine(gx,gy,5+u*1.4,color)}
  else{
   for(let j=0;j<8;j++)flake(35*n()-31,17+19*n(),3+n()*5,2,'#412a2aaf',n)
  }
  return
 }
 if(group==='caravan'){
  const snow=k==='sledge',shrine=k==='envoy',ruin=state==='wrecked',safe=state==='saved';
  const glow=snow?'#71efff':shrine?'#fff2a0':'#ffbf51',high=snow?'#86b4d5':shrine?'#bd6966':'#e7a953';
  const low=snow?'#304c70':shrine?'#68253c':'#80462d';
  function wheel(x,y,r,tilt){
   at(x,y,tilt,()=>{
    c.scale(.63,1);dot(2,2,r,deep);
    dot(0,0,r,iron,ink,2.2);dot(0,0,r-3,'#42323a',ink,1.6);
    for(let i=0;i<8;i++)at(0,0,T*i/8,()=>bar(0,0,r-4,0,2.2,'#c78345'));
    dot(0,0,5.2,brass,ink,1.6);pin(0,0,2.2)
   })
  }
  function crate(x,y,r,ang){
   at(x,y,ang,()=>{
    box(-r,-r,2*r,2*r,timber,ink,1.6);
    for(const s of [-1,1])bar(-r+1,(r-1)*s,r-1,(1-r)*s,2.2,'#e8a561');
    pin(0,0,1.55)
   })
  }
  function lamp(x,y){
   at(x,y,.06*u,()=>{
    oval(0,-10,4,5,null,ink,2);
    shape([-6,-7,0,-12,6,-7,5,6,0,10,-5,6],brass,ink,1.65);
    box(-4,-6,8,11,safe?bone:ruin?deep:'#d9681d',ink,1.22);
    line(ink,1.2,0,-5,0,4);
    if(!ruin){wash(0,-1,safe?30:12+u*3,safe?30:14,glow+'ab');shine(0,-1,safe?7:2.4+u*.85,glow)}
   })
  }
  soil(52,43,4,snow?'#5a647e':'#523326');
  for(const x of [-23,21])line(snow?'#44567485':'#45292594',4,x,-35,x+1,43);
  if(ruin){
   for(let j=0;j<15;j++){
    const x=n()*89-45,y=n()*64-29;
    bar(x,y,x+n()*24-14,y+n()*21-8,2+n()*4,j%3?'#7e4b35':high,'#be8250')
   }
   at(-5,3,-.17,()=>{
    for(const y of [-19,-10,-1,8,17])bar(-27+n()*10,y,24-n()*14,y-3+n()*6,6,'#80513a','#b57643');
    bar(-23,-29,-18,24,4,'#382531');bar(9,-26,14,-5,4,'#362331')
   });
   if(snow){
    for(const s of [-1,1])at(s*20,-5,s*.6,()=>path('M-4 34 L-5 -32 Q0 -46 8 -42 L3 -30 3 30Z',iron));
    roll(-21,20,.4,14,low,high);crate(22,-2,9,.4)
   }else{
    wheel(31,17,16,.94);wheel(-30,-18,13,-.4);
    if(shrine){
     path('M-29 0 L-10 -33 2 -28 -12 -15 -4 -11 -20 -6 -17 5Z',brass);
     path('M0 9 L19 -24 28 -17 26 -8 17 -11 13 8Z',low,gold,1.8);
     gem(-31,24,6,'#605272')
    }else{
     path('M-26 16 Q-26 -20 -5 -24 L0 -13 6 -22 18 -7 8 2 11 9 1 8 -13 19 -18 8Z',grad(-13,-22,8,11,'#ecc288','#ac7345','#714532'));
     crate(8,-17,10,-.42)
    }
   }
   lamp(8,25);return
  }
  // The draft animal or envoy spawns separately. Keep both shafts free.
  pair(()=>{
   bar(15,8,20,45,5,'#835137','#de9c53');
   box(16,36,7,8,iron,ink,1.35);
   if(snow){
    path('M30 37 L29 -35 Q31 -52 40 -51 Q46 -50 41 -41 L39 -35 39 32 Q40 48 31 49Z',iron,ink,2.2);
    line('#e0f5ff',2,34,-34,35,37);bar(20,-16,34,-16,5,'#8d604a');bar(21,22,34,22,5,'#704133')
   }else{
    wheel(32,14,19,0);wheel(31,-22,14,0)
   }
  });
  box(-26,-34,52,67,timber,ink,2.4);
  for(let y=-27;y<33;y+=9)line('#532b2b',1.55,-24,y,24,y);
  if(snow){
   box(-23,-30,46,53,'#303955',ink,1.6);
   roll(0,-25,.03,20,'#486e93','#acd5ed');
   path('M-24 -14 L19 -15 24 -4 21 12 26 23 8 19 2 25 -6 19 -14 23 -23 19 -19 8 -26 2Z',grad(0,-13,6,19,'#ede1bf','#aa7656','#633932'));
   if(fine)for(let i=0;i<25;i++)lance(38*n()-19,24*n()-11,1.67,6+n()*6,3,i%2?'#754935':'#e9bf8a');
   box(-15,-5,30,20,band(15,'#325577','#8abace','#264267'),ink,1.9);
   for(const x of [-10,10])box(x-2,-5,4,20,iron,ink,1.2);
   pin(0,4,3);pair(()=>bar(-12,-28,20,21,2,'#f7d48a'))
  }else if(shrine){
   path('M-23 24 L-23 -21 Q-22 -32 0 -44 Q22 -32 23 -21 L23 24Z',brass,ink,2);
   path('M-17 18 L-17 -19 Q-14 -26 0 -35 Q14 -26 17 -19 L17 18Z',band(18,'#401b38','#97414d','#461b36'));
   pair(()=>{
    bar(21,-23,21,24,5,'#7c4745','#f8bf65');pin(21,19);
    lance(14,18,-1.67,35,6,'#d98442',ink,1);
    for(let i=0;i<3;i++)gem(21,10-i*10,2.5,'#fae59d')
   });
   dot(0,-6,12,'#3d2b51',gold,1.8);
   for(let i=0;i<8;i++)at(0,-6,i*PI/4,()=>lance(3,0,0,i%2?7:13,4,fine?bone:gold,ink,.7));
   gem(0,-6,5,'#99f1eb');bar(-22,15,22,15,4,'#dda155');
  }else{
   crate(-12,17,10,-.04);crate(11,12,10,.13);
   path('M-29 9 Q-34 -7 -26 -30 Q-23 -40 -3 -41 Q27 -43 29 -25 L30 8 Q16 -3 3 1 Q-15 -3 -29 9Z',band(29,'#703f31','#df9c54','#f8d9a0','#e7af66','#865738'),ink,2.5);
   for(const y of [-22,-6]){
    for(const [b,w] of [[ink,5.5],['#9f522c',3.1]])arc(-28,y+5,-3,y-13,29,y+3,b,w);
    if(fine)arc(-25,y+6,0,y-10,27,y+6,bone,1.35)
   }
   path('M-17 -19 L-7 -20 -4 -11 -16 -10Z','#bf6242','#5e3128',1);
   line('#ffdc91',1.4,-13,-20,-13,-17,-9,-20,-9,-18);
   if(fine)for(const X of [-23,23])arc(X,4,X*.84,-15,X*.94,-32,'#815039',1.4)
  }
  bar(-25,28,25,28,6,snow?'#89b1c5':'#b56a38','#f7bb6e');
  for(const x of [-21,21])pin(x,28,2.3);
  bar(-30,22,-37,35,3,'#663b2f');lamp(-37,35);
  if(fine)for(const X of [-25,25]){
   pin(X,28,2.2);pin(X,-28,2.1);
   if(!snow)for(const Y of [8,15,22])line('#ffe2a4',1,X*.88,Y,X*.91,Y+2)
  }
  if(safe){
   bar(27,-6,27,-46,3,'#e3b658');pin(27,-47,2.4);
   at(28,-43,0,()=>{
    c.scale(m.flag??1,1);
    shape([0,0,15,-2,33,2+u*2,25,9,33,15,15,12,0,15],'#258775',ink,1.7);
    shape([4,7,10,5,13,1,15,5,24,6,16,9,12,13,10,9],bone);dot(13,7,1.7,gold)
   })
  }
  return
 }
 if(group==='maw'){
  const ring=k==='ring',type=ring?state:k,plant=type==='plant',idol=type==='idol';
  const col=plant?'#ff6d95':idol?'#ff3c4b':'#ff872c',edge=plant?'#adc94f':idol?'#e4c493':'#cc8775';
  const shell=plant?'#34592f':idol?'#856856':'#4d3948';
  if(ring){
   // Six sockets fill clockwise. Neither their positions nor the feed
   // perimeter move when the mouth grows.
   const count=+id.split('_')[3]||0;
   dot(0,0,52,col+'13',ink+'bf',3.6);
   dot(0,0,52,null,edge,1.15);
   for(let i=0;i<6;i++)at(0,0,-PI/2+i*T/6,()=>{
    const lit=i<count;
    if(fine){
     for(const side of [-1,1])lance(51,side*6,side*2.01,11,5,shell,ink,1.1);
     path('M46 20 L40 23 41 16',null,edge,1.2)
    }
    if(plant){
     shape([60,0,53,-7,46,-5,42,0,45,5,53,7],shell,ink,1.6);
     if(fine)lance(52,-1,2.5,15,6,edge,ink,1.1)
    }else if(idol){
     box(46,-6,11,12,edge,ink,1.6);box(42,-4,5,8,shell,ink,1.2)
    }else shape([60,0,54,7,46,6,42,0,47,-6,54,-7],shell,ink,1.5);
    dot(51,0,4.9,lit?col:deep,lit?bone:edge,1);
    if(lit){
     shine(51,0,3.4+.8*u,bone);wash(51,0,14,14,col+'84');
     if(fine){const v=(time+i/6)%1;alpha(sin(v*PI),()=>dot(43-33*v,4*sin(v*PI),1.4,col))}
    }
   });
   return
  }
  const bloom=state==='bloom',stage=m.stage??(bloom?4:+state),s=stage/4;
  const pulse=(1+sin(p))*.5,heat=.15+s*.7;
  soil(42,37,3,plant?'#342d24':idol?'#392332':'#281e2e');
  if(plant){
   for(let i=0;i<9;i++)at(0,0,i*T/9,()=>{
    const h=39+n()*12;
    for(const [w,f] of [[8,ink],[5,'#517441'],[1.4,'#b6c85c']])arc(8,6,24,-13,h,0,f,w);
    if(i%2===1)leaves(31,-5,-.24,14)
   });
   for(let i=0;i<7;i++)at(0,0,i*T/7+.16,()=>{
    const h=32+s*12+3*sin(i);
    shape([8,-4,h*.74,-14,h-6,-6,h+3,-5,h-1,6,h*.7,15,12,11],grad(12,0,h,0,'#304621','#68933d','#d4ce4c'),ink,2);
    line('#314829',1.6,14,3,h-3,-2);
    if(fine){line('#bfd05c',1.4,21,0,h-8,-6);dot(h-7,3,2.5,'#e1b743',ink,.9)}
   });
   dot(0,0,16+10*s,'#842445',ink,2.2);
   for(let i=0;i<6;i++)at(0,0,i*T/6+.16,()=>{
    const a=26+6*s,b=3+16*s;
    path('M'+b+' -3 Q'+(a-4)+' -18 '+(a+3)+' -3 Q'+(a+4)+' 8 '+b+' 7Z',grad(b,0,a,0,'#ffbd86','#e85072','#8c2844'),ink,1.35);
    if(fine)line('#ffada0',1.2,b+2,2,a-1,-4)
   });
   const r=3+15*s;
   dot(0,0,r,deep,'#fa7b83',1.7);
   if(!bloom)for(let i=0;i<9;i++)at(0,0,i*T/9,()=>shape([r,-2.2,r*.54,1,r,2],bone,'#872538',.75))
  }else if(idol){
   for(let j=0;j<3;j++){
    const w=42-j*4,y=29-j*7;
    shape([-w,y-4,-w+8,y+5,w-8,y+5,w,y-5,w-7,y-12,-w+7,y-12],band(w,'#5e4751','#c3a888','#604855'),ink,2);
    line('#e9c694',1.5,-w+3,y-4,w-3,y-4)
   }
   pair(()=>{
    bar(39,20,30,-25,8,'#ad8b6e',bone);
    dot(29,-25,6,bone,ink,1.5);dot(34,-23,5,'#d2af8c',ink,1.4);
    for(let j=0;j<5;j++)oval(30+j,4*j,3,4,null,j%2?gold:ink,1.8)
   });
   const gape=4+16*s;
   oval(0,4,24,gape+6,deep,ink,2);
   oval(0,8,18,gape*.69,'#921532',col,1.3);
   at(0,-9-12*s,0,()=>{
    path('M-18 9 L-26 5 -24 -11 Q-21 -26 0 -24 Q21 -25 24 -12 L26 4 18 10 16 16 -16 16Z',band(24,'#846650','#ffe4ab','#dcb78f','#966d58'),ink,2.3);
    pair(()=>{
     path('M3 -3 L20 -9 18 3 9 6 4 3Z',ink);
     if(stage>0)dot(12,0,1+stage*.54,col);
     for(let j=0;j<3;j++){
      const x=3+6*j;
      shape([x-3,12,x+2,11,x+2,17,x-2,19],bone,ink,1.1)
     }
    });
    shape([0,2,4,9,-4,9],ink);
    line('#664448',1.5,3,-24,-4,-14,2,-13,-1,-5);
    if(fine){line(bone,1.4,-19,-12,-12,-17,-8,-18);for(const x of [-17,13]){line('#78554c',1.4,x,-11,x+2,-15);dot(x+3,-12,1,'#835b4a')}}
   });
   at(0,15+13*s,0,()=>{
    path('M-27 -17 Q-10 1 0 -4 Q17 0 27 -18 L22 1 11 7 -11 7 -23 1Z',band(28,'#80574d','#e7cca4','#a18874'));
    for(const x of [-14,-7,0,7,14])shape([x-3,-2,x,-10-Math.abs(x)*.18,x+3,-2],bone,ink,1)
   })
  }else{
   // A bolted furnace grate with two parallel rails and a toothed iris.
   for(const y of [-34,32]){
    box(-43,y-5,86,10,iron,ink,2);box(-48,y-7,11,14,timber,ink,1.5);box(37,y-7,11,14,timber,ink,1.5);
    pin(-42,y,3);pin(42,y,3)
   }
   const ringPath=(r)=>Array.from({length:8},(_,j)=>[cos(j*T/8+.39)*r,sin(j*T/8+.39)*r]).flat();
   shape(ringPath(43),band(44,'#402c3c','#705363','#271b2c'),ink,2.3);
   shape(ringPath(33),'#bd3519','#ff9233',2);
   shape(ringPath(25),'#451127',ink,1.5);
   for(let j=0;j<8;j++)at(0,0,j*T/8,()=>{
    const b=5+14*s,h=36+4*s;
    shape([b,-2,25,-9,h,-15,h+3,12,25,9,b,4],grad(b,0,h,0,'#e95026','#803534','#534354','#322737'),ink,1.9);
    shape([b+1,-1,h-6,-9,h-10,-3,b+1,3],'#ff8928');
    box(h-5,-6,7,12,iron,ink,1.1);pin(h-1,0);
    if(fine)line('#fb8851',1,b+8,4,h-9,6)
   });
   pair(()=>{
    box(33,-24,12,48,band(48,'#271623','#a35c3e','#463b4e'),ink,1.8);
    for(const y of [-16,-8,0,8,16]){box(36,y-2,7,4,deep);if(y<=stage*9-16)line('#ffb429',1.5,37,y,41,y)}
   });
   dot(0,0,5+13*s,'#9f241c','#ff7623',1.8);
   for(let i=0;i<7;i++)dot(sin(i*9)*s*13,cos(i*7+p)*12*s,1.2+i%3,'#ffb924')
  }
  alpha(heat,()=>wash(0,2,28+9*s,24+9*s,col+'be'));
  if(stage>0)for(let j=0;j<6;j++){
   const t=(j/6+time*.55)%1,x=(bloom?20:35)*sin(j*13)*(1-t*.63),y=bloom?4-t*45:32*cos(j*13)*(1-t);
   alpha(sin(t*PI),()=>{dot(x,y,2,col);dot(x,y,1,bone)})
  }
  if(bloom){
   wash(0,1,31,33,'#ffd351b9');
   if(plant)for(let j=0;j<6;j++)lance(0,1,j*T/6+p*.1,16,7,gold,ink,1.3);
   else if(idol){pair(()=>lance(3,8,-.49,17,6,bone,ink,1.4));dot(0,0,12,'#872033',gold,1.6)}
   else {dot(0,0,13,null,bone,2);for(let j=0;j<5;j++)shine(13*sin(j*7),-14-15*((time+j*.2)%1),2.5)}
   gem(0,-1,9,col);shine(-1,-4,5+pulse*2)
  }
  return
 }
 if(group==='smuggler'){
  if(k==='rig'){
   const cut=state==='cut',span=m.wire??78;
   soil(19,11,13);
   if(!cut){
    line('#211825e0',3,3,-6,span,-6);
    line('#efc885',1,3,-7,span,-7);
    shine(5+(span-8)*(time%1),-7,3.4)
   }else{
    for(const [f,w] of [[ink,3],[gold,1.22]])path('M5 -5 Q38 -4 30 11 C17 25 6 6 25 4 Q33 1 39 8',null,f,w)
   }
   shape([-9,-31,9,-31,6,15,0,23,-7,15],band(10,'#62322c','#d28342','#814534'),ink,2.2);
   oval(0,-31,9,5,'#f5b464',ink,1.8);
   arc(-6,-32,-2,-30,4,-31,'#93452b',1.2);
   if(fine)for(const y of [-20,2,9])line('#562531',1.6,-4,y,1,y+4,-4,y+5);
   for(let j=0;j<3;j++)box(-10,-12+4*j,20,4,'#b86c3e',ink,1.24);
   dot(3,-7,7,brass,ink,1.4);dot(3,-7,3,deep);
   if(!cut)shine(7,-12,3.7+.7*u);
   return
  }
  const open=state==='looted',sprung=state==='sprung';
  soil(43,31,8);
  at(-29,4,-.23,()=>{
   arc(-13,-3,-12,-41,12,-6,ink,5);arc(-13,-3,-12,-41,12,-6,'#c29972',2);
   oval(0,3,16,15,iron,ink,2);oval(-1,-5,14,8,deep,'#c7ae87',1.4);oval(-3,-7,7,3,'#53392b');
   if(fine)arc(-13,3,-11,10,-6,11,bone,1.34)
  });
  at(6,3,-.15,()=>{
   roll(0,-27,.045,27,'#536e66','#a4ae76');
   path('M-24 -10 Q-24 -23 -4 -20 L18 -19 Q27 -18 26 1 L23 24 -18 27 Q-28 23 -24 -10Z',band(24,'#522639','#b75c37','#7a3729'),ink,2.2);
   box(-17,7,31,15,'#793729',ink,1.5);
   for(const x of [-17,16]){
    box(x-3,-10,6,34,'#542837',ink,1.2);pin(x,17);
    if(fine)for(let j=0;j<3;j++)dot(x,6+j*3,1,'#de9756')
   }
   if(open){
    path('M-23 -12 L-21 -33 Q-19 -42 17 -37 L23 -12Z',timber);
    oval(0,-8,23,11,deep,'#f0a652',2);arc(-14,-6,1,-14,13,-6,'#6b3531',2.5);
    box(-3,-30,6,15,'#4d2328',ink,1.3);pin(0,-24)
   }else{
    path('M-24 -14 Q-12 -21 24 -14 L19 3 0 10 -19 5Z',grad(0,-20,0,9,'#df8648','#97492f','#702c27'));
    if(fine)line('#ffbb6b',1.12,-19,-7,-15,0,-1,5,15,0,19,-7);
    box(-4,-15,8,33,'#4c2531',ink,1.4);
    box(-6,0,12,10,gold,ink,1.5);box(-3,3,6,4,'#552d2a');pin(0,3);
    if(!sprung)shine(5,2,4+u)
   }
  });
  if(sprung)at(0,1,.04,()=>{
   const s=m.net??1;c.scale(s,s);
   const rim='M-51 -15 Q-14 -13 19 -39 Q25 -14 54 20 Q22 11 -31 37 Q-32 8 -51 -15Z';
   path(rim,'#24131e58');
   at(0,0,0,()=>{
    c.clip(new Path2D(rim));
    for(let i=-8;i<9;i++)for(const sign of [-1,1]){
     const v=i*13;
     arc(v-54,-44*sign,v-5,15,v+54,44*sign,ink,3);
     arc(v-54,-44*sign,v-5,15,v+54,44*sign,'#deb774',1.25)
    }
   });
   path(rim,null,ink,5);path(rim,null,'#d19453',2.15);
   for(const [x,y] of [[-51,-15],[19,-39],[54,20],[-31,37]])dot(x,y,4.4,iron,ink,1.5)
  });
  return
 }
 if(group==='scrying'){
  const sun=k==='sun',wood=k==='sylvan',day=state==='day',storm=state==='rippled';
  const cool=wood?'#86fcfd':sun?'#ffe492':'#fff2a9',moon=wood?'#c694fe':sun?'#bc95ff':'#87deff';
  const rim=wood?band(47,'#344137','#97a779','#ded3ad','#516852'):
   sun?band(48,'#5d3531','#cd8943','#fff3aa','#c28036','#5a3232'):
   band(47,'#4a4566','#b5c0df','#fcfaeb','#9c90ad','#635475');
  if(fine){
   Patina.foot(c,k,wood?'heath':sun?'shell':'frost',0,11,52);
   if(wood)Patina.plate(c,3,0,32,41,({stroke,leaf})=>{
    for(const sign of [-1,1]){
     stroke('#443025',3,sign*24,0,sign*49,13,sign*56,35,sign*68,32);
     for(let j=0;j<6;j++)leaf(sign*(53+j),17+3*j,sign*(.18+j%2*1.94),13-j,j%2?'#b5ba63':'#739047')
    }
   });
   if(!wood)for(let j=-3;j<=3;j++){
    const X=j*13;
    if(sun)shape([X-8,20,X,30+9*cos(.5*j),X+8,19],'#ba7834',ink,1.15);
    else shape([X-6,20,X-6,27+3*cos(j*2),X,32+8*cos(j*2),X+7,21],'#93abc4',ink,1.25)
   }
  }
  soil(48,32,12,wood?'#28362e':sun?'#643830':'#494069');
  if(wood)pair(()=>{
   for(const j of [0,1]){
    const data=j?'M16 9 Q53 -42 61 -15 Q67 -5 52 -6':'M8 15 Q40 54 54 17 Q58 5 65 5';
    path(data,null,ink,8);path(data,null,'#745439',5)
   }
   leaves(37,25,.66,18);leaves(44,-22,-.68,17)
  });
  if(sun)pair(()=>{
   shape([24,1,58,-9,53,9,45,23,12,29],timber,ink,2);pin(48,8);
   line(gold,1.5,49,13,42,20,31,22)
  });
  if(!wood&&!sun)for(const x of [-1,1])at(0,0,0,()=>{
   c.scale(x,1);
   shape([22,7,54,-21,50,14,26,38,26,25,5,34],rim,ink,2);
   path('M26 26 L44 12 47 -8',null,'#685977',2)
  });
  oval(0,5,46,32,rim,ink,2.2);
  oval(0,-3,47,32,rim,ink,2.1);
  oval(0,-4,40,26,'#39273b',ink,1.8);
  const lit=day?cool:moon;
  // The water is clipped to the bowl. The exterior never flashes when
  // a day reflection breaks into ripples.
  at(0,-3,0,()=>{
   c.beginPath();c.ellipse(0,0,37,23,0,0,T);c.clip();
   const water=spent?['#231f33','#413e50','#736665']:day?
    wood?['#306c71','#64bfae','#bdfbef']:['#37778d','#86cbd2','#ffeab8']:
    storm?['#150e32','#452461','#212347']:['#160e35','#322663','#586bb8'];
   box(-39,-27,78,54,grad(0,-24,0,25,...water));
   if(spent){
    path('M-39 0 Q-13 8 0 -5 L15 -4 35 -11 43 23 -42 25Z','#343443');
    for(let j=0;j<13;j++)flake(n()*68-34,13*n()+3,2+6*n(),1.3,'#8a7a77',n,.08)
   }else if(storm){
    wash(0,-3,29,18,'#a251edac');
    for(let j=0;j<4;j++){
     const v=(time*.67+j/4)%1;
     alpha(sin(v*PI),()=>oval(1,0,38*v,21*v,null,j%2?moon:'#ecdbff',1.65))
    }
    path('M-13 10 Q-10 -13 1 -15 Q11 -14 14 9 L6 5 1 13 -5 7Z','#23142ec9','#a483e9',1.6);
    for(const x of [-4,4])oval(x,-4,1.75,3,ice)
   }else{
    if(day){
     for(let j=0;j<4;j++)arc(-43,-13+j*8,-20,-22+j*9,3,-8+j*10,'#f4f5d867',2.8+j*.5);
     for(let i=0;i<10;i++)at(0,-4,i*T/10+p*.055,()=>lance(11,0,0,i%2?5:9,3,cool));
     dot(0,-4,10,cool,'#a26d40',1.34);dot(-2,-5,7,'#fff9dd')
    }else{
     for(let i=0;i<15;i++){
      const x=n()*65-31,y=n()*38-18;
      if(Math.hypot(x,y)>14)shine(x,y,1.66+.75*sin(p+i),moon)
     }
     path('M4 -16 Q-5 -8 9 2 Q15 4 17 0 C11 14 -11 11 -11 -5 Q-11 -17 4 -16Z','#fff2d2',moon,1.3)
    }
    wash(0,-5,25,20,lit+'87');
    for(let j=0;j<7;j++){
     const x=13*sin(p*.7+j*9),y=7+j*2;
     line(j%2?lit:'#fffdeb',1.25,x-6,y,x+3+n()*7,y-.37)
    }
   }
   if(fine)arc(-30,-8,-25,-17,-13,-17,'#fffde4c2',1.45)
  });
  if(sun){
   for(let j=0;j<32;j++){
    const a=j*T/32,x=43*cos(a),y=-4+29*sin(a);
    if(j%4===0)at(x,y,a,()=>{
     shape([-5,0,1,-4,9,0,2,4],brass,ink,1.5);
     dot(1,0,1.8,spent?'#57484a':lit)
    });
    else if(fine)line('#5c3630',1.4,41*cos(a),-4+27*sin(a),45*cos(a),-4+30*sin(a))
   }
  }else if(wood){
   pair(()=>{
    for(const [f,w] of [[ink,8],['#c5b38d',5],['#fff0c9',1.55]])path('M0 25 C16 32 46 19 43 -1 Q41 -23 26 -23',null,f,w);
    if(fine)for(let j=0;j<5;j++)line('#69513a',1.5,16+5*j,27-3*j,18+5*j,29-3*j);
    leaves(24,-24,-1.19,13);leaves(40,9,.26,14)
   });
   gem(0,26,7,spent?'#625853':lit)
  }else{
   for(const a of [-.39,.39]){
    oval(0,-2,61,24,null,ink,3.6,a);oval(0,-2,61,24,null,gold,1.5,a)
   }
   for(let j=0;j<4;j++){
    const a=j*T/4+(spent?0:time*.65)+.52,x=56*cos(a),y=-2+36*sin(a);
    gem(x,y,5.6,spent?'#655c70':moon);
    if(!spent)shine(x-1,y,3.6+sin(j+p),bone)
   }
  }
  return
 }
 throw Error(id)
}
const matches=id=>/^(fallen_(shieldbearer|arcanist|outrider|zealot)_|caravan_(wain|sledge|envoy)_|maw_(ring_)?(plant|idol|gullet)(_|$)|smuggler_(stash|rig)_|scrying_(sun|sylvan|astral)_)/.test(id);
function change(c,from,to,u,clock,options={}){
 const one=(id,m)=>draw(c,id,3,clock,{...options,...m});
 if(u>=1||from===to)return one(to);
 if(u<=0)return one(from);
 const {dot,line,arc,at,oval,shape,wash,alpha}=Edges.tools(c);
 const q=smooth(u),f=sin(PI*u);
 function burst(color,y,heavy=false){
  for(let i=0;i<21;i++){
   const v=clamp((u-.035*(i%5))*1.25);
   if(!v||v===1)continue;
   const a=i*2.4,x=(23+i%7*6)*v*cos(a),Y=y+v*sin(a)*22-(heavy?23*sin(v*PI):v*34);
   alpha(sin(PI*v),()=>{
    if(heavy)at(x,Y,v*6+i,()=>shape([-3,-1,3,-2,2,3,-2,2],i%3?color:'#91552f',ink,1.05));
    else {dot(x,Y,1+i%3*.57,i%3?color:bone);wash(x,Y,7,7,color+'72')}
   })
  }
 }
 if(to.startsWith('maw_')){
  if(to.startsWith('maw_ring_')){
   one(q<.45?from:to);
   const index=+to.split('_').at(-1)||0,a=-PI/2+(index-1)*T/6;
   alpha(f,()=>wash(51*cos(a),51*sin(a),21,21,'#ffe486d1'))
  }else{
   const b=to.endsWith('bloom')?4:+to.at(-1);
   one(q<.76?from:to,{stage:(+from.at(-1)||0)*(1-q)+b*q});
   if(b===4)burst(gold,4)
  }
 }else if(to.startsWith('scrying_')){
  // A spreading wave breaks the old reflection. Only replace water in
  // the circle first, then let the matching rim lose its light.
  one(q<.84?from:to);
  if(q<.84)at(0,0,0,()=>{
   c.beginPath();c.ellipse(0,-3,38*q*1.23,24*q*1.23,0,0,T);c.clip();one(to)
  });
  alpha(f,()=>{
   for(let i=0;i<3;i++)oval(0,-3,(9+i*10)*q+7,(6+i*6)*q+4,null,i%2?ice:bone,1.26);
   wash(0,-4,46,29,to.endsWith('rippled')?'#b496ffa0':'#d0eeff77')
  })
 }else if(to.startsWith('caravan_')){
  if(to.endsWith('saved')){
   if(u<.22)one(from);else one(to,{flag:max(.02,smooth((u-.22)/.66))});
   alpha(f,()=>wash(-37,34,31,31,'#fffab8aa'));burst('#ffdf70',12)
  }else{
   at(3*sin(u*29)*f,2*sin(u*24)*f,.049*f*cos(u*25),()=>one(q<.38?from:to));
   burst('#db9450',8,true);
   alpha(f,()=>{for(let j=0;j<7;j++)wash(40*sin(j)*q,5+18*cos(j*7),31,23,'#b87540a1')})
  }
 }else if(to.endsWith('_sprung')){
  one(to,{net:max(.015,smooth(u*1.32)+.08*sin(PI*u))});burst('#ae8555',5,true)
 }else if(to==='smuggler_rig_cut'){
  const w=options.wire??78;
  if(q<.18)one(from);
  else{
   one(to);
   alpha(1-q,()=>{arc(w*q,-5,w*.65,-18*f,w,-7,ink,3.5);arc(w*q,-5,w*.65,-18*f,w,-7,gold,1.4)})
  }
  alpha(f,()=>wash(9,-8,24,20,'#ffcf55c6'));burst(gold,-8)
 }else if(to.startsWith('fallen_')){
  one(q<.48?from:to,{take:to.endsWith('_spent')?q:1-q})
 }else{
  const color=gold;
  at(-1.8*sin(u*15)*f,-2.5*f,.036*f,()=>one(q<.42?from:to));
  burst(color,2);
  alpha(f,()=>{wash(0,0,39,25,color+'97');oval(0,5,11+u*37,6+u*18,null,color,1.38)})
 }
}
// In the album, use a larger centre specimen so the jaws remain readable.
// In the field the body and ring have independent, engine-sized footprints.
function feed(c,type,count,u,t){
 const done=count===6,ring='maw_ring_'+type,body='maw_'+type+'_';
 const past=max(0,count-1),suffix=j=>j?'_'+j:'';
 if(!done)change(c,ring+suffix(past),ring+suffix(count),u,t);
 else if(u<1){c.save();c.globalAlpha=1-smooth(u);draw(c,ring+'_5',3,t);c.restore()}
 c.save();c.scale(.65,.65);change(c,body+feeds[past],body+feeds[count],u,t);c.restore();
 if(count&&u<1){
  const {dot,wash,alpha}=Edges.tools(c);
  const angle=-PI/2+(count-1)*T/6,x=49*cos(angle)*(1-u),y=49*sin(angle)*(1-u);
  alpha(sin(u*PI),()=>{wash(x,y,13,13,'#fff2b4cd');dot(x,y,3.6,bone)})
 }
}
function world(c,d,time){
 const id=d.kind,peg=id.startsWith('smuggler_rig'),ring=id.startsWith('maw_ring');
 const scale=d.radius/(ring?52:peg?19:id.startsWith('caravan')?36:id.startsWith('scrying')?37:31);
 c.save();c.translate(d.pos.x,d.pos.y);
 if(peg||id.startsWith('caravan')||id.startsWith('fallen'))c.rotate(d.rot||0);
 c.scale(scale,scale);
 Switches.world(c,d,time,peg?{wire:(d.wireLength??34)/scale}:undefined);
 c.restore()
}
return {draw,change,feed,matches,world}
})();
