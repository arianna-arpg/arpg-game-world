import { Linework } from './linework.js';
import { Wild } from './wild.js';
import { Edges } from './edges.js';
import { Offerings } from './offerings.js';
import * as Forms from '../../../engine/rockForms';
// Edition 34. Forms are in world units. Sample the unpainted bed just once,
// before any prop casts a shadow. A shoulder keeps its own patch of turf.
export const Depths=(()=>{
const {PI,sin,cos,sqrt,abs,max,min,pow}=Math, tau=PI*2;
const {mix,tone,rand,clamp}=Wild;
const earth=k=>/peat_mound|barrow_mound|burial_mound_dug/.test(k);
function draw(g,k,phase=3,t=0,seed=137,bed,def,opening=1){
 const {shape,oval,dot,arc,grad,line,wash,at,alpha,flake,lance,box}=Edges.tools(g);
 const fine=phase===3,n=rand(seed^1733),pulse=.5+.5*sin(t*2.45),cream='#fff2c4';
 function path(d,f,s,w=.7){
  const p=new Path2D(d);
  if(f){g.fillStyle=f;g.fill(p)}
  if(s)Linework.stroke(g,f,s,w,p);
  return p
 }
 function clip(p,fn){g.save();g.clip(p);fn();g.restore()}
 function shard(x,y,w,h,f,a=0){
  at(x,y,a,()=>{
   shape([-w,-h*.23,-.44*w,-h,w*.54,-h*.71,w,.15*h,w*.58,h,-.48*w,.78*h],grad(-w*.6,-h,w*.5,h,tone(f,.18),f,tone(f,-.49)));
   shape([-w,-h*.23,-.44*w,-h,w*.54,-h*.71,.18*w,-.08*h,-w*.45,h*.12],tone(f,.27));
   shape([w*.54,-h*.71,w,.15*h,w*.58,h,.18*w,-.08*h],tone(f,-.31))
  })
 }
 function flame(x,y,h,w,offset){
  const f=sin(5*t+offset),u=sin(8*t+offset*1.7);
  at(x,y,0,()=>{
   g.scale(w,h*(1+.15*u));wash(0,-.4,1.65,1.27,'#ff4806bc');
   for(let i=0;i<3;i++){
    const a=.9-i*.27,b=1.15-i*.33;
    path('M'+(-a)+' 0 Q'+(-a*1.3)+' -.28 '+(-.27+f*.18)+' -.49 Q'+(.43+u*.27)+' -.69 '+(f*.7)+' '+(-b)+' C'+(.72+f*.33)+' -.67 '+(a*1.6)+' -.22 '+a+' 0 Q0 .24 '+(-a)+' 0',grad(0,0,0,-b, ['#ff943a','#ffde68','#fffde1'][i],['#f9420880','#ffaa2cbb','#ffeb8b'][i]))
   }
  })
 }
 function hell(){
  const big=k==='hell_breach';
  if(!big){g.scale(1,.82);g.translate(0,5)}
  wash(0,1,69,47,'#42152be5');wash(-1,3,66,42,'#f5501cb8');
  for(let j=0;j<15;j++){
   const a=j*2.4,r=30+n()*9;
   let x=cos(a)*r,y=sin(a)*.62*r+4;
   for(let i=0;i<5;i++){
    const X=x+cos(a)*5+n()*7-3.5,Y=y+sin(a)*3.5+n()*6-3;
    line('#472831bf',3-i*.52,x,y,X,Y);
    if(i<3)line(i?'#ff8326':'#ffcc5a',1.48-.37*i,x,y,X,Y);
    x=X;y=Y
   }
   shard(x,y,1+n()*3,1+n()*2,'#613d3b',a)
  }
  // The foreground is a broken causeway. The lit horizon stays behind
  // the far towers and two ram-horn buttresses.
  const mouth=path('M-34 9 L-28 -20 -17 -33 -3 -40 12 -37 26 -26 31 -5 33 10 21 19 -4 24 -24 19Z',
   grad(0,-39,0,24,'#55122e','#e83913','#ffad30','#fff28a','#e83d11','#6e1a24'));
  clip(mouth,()=>{
   wash(-3,-5,25,28,'#fff994ff');
   for(let j=0;j<2;j++){
    const y=-7+j*6;
    for(let i=-6;i<=6;i++){
     const x=i*5+j*2,h=n()*12+abs(i)*1.65,w=1+n()*2.6;
     shape([x-w,y+3,x-w*.72,y-h*.61,x-w*.43,y-h*.55,x,y-h-2,x+w,y-h*.42,x+w,y+4],j?'#8d2220':'#c3391f99')
    }
   }
   path('M-33 -8 L-16 -3 -4 -1 2 0 12 -3 33 -6 34 25 -35 26Z',grad(0,-2,1,21,'#fb791b','#bf2914','#ff8b17'));
   path('M0 -1 L-8 2 -3 4 -16 8 -9 10 -25 21 21 21 9 13 14 10 4 8 8 4 -3 2Z',grad(0,-2,1,20,'#fff7a0','#ffbc2d','#ff6c0f'));
   for(const s of [-1,1]){
    for(let i=0;i<3;i++){
     const x=s*(14+3*i),y=3+i*4;
     shape([x,y,x+6*s,y-1,x+14*s,y+2,x+8*s,y+4],i===1?'#7a2123':'#912422');
     line('#ff9337',.65,x,y,x+6*s,y-1,x+10*s,y+.36)
    }
   }
   for(let j=0;j<6;j++){
    const y=j*2.3+.35*j*j,x=sin(j*1.25)*2,w=2.4+j*1.97;
    shape([x-w,y,x+w*.8,y-.5+sin(j)*.6,x+w,y+1+j*.38,x-1,y+1.11+j*.39,x-3,y+1+j*.25,x-w*1.28,y+1.35+j*.38],j<3?'#b32b18':'#60222a');
    line('#ffbe3d',.64,x-w,y,x+w*.8,y-.5)
   }
   for(let j=0;j<7;j++)arc(-21+j*2,-18+j*1.4,0,-10+j*1.4,18+j,-17+j,'#ffe58640',.62)
  });
  for(const s of [-1,1])at(0,0,0,()=>{
   g.scale(s,1);
   const hot=big?'#ff9037':'#f17b30';
   for(let j=0;j<4;j++){
    const x=35-j*4.9,y=14-j*10.4,h=(big?30:19)+j*3+(s>0?2:-1);
    const tip=x+7-j*5.8,Y=y-h+(big?0:5+3*sin(j*7+s*1.6));
    shape([x-7,y+4,x-8,y-h*.45,tip,Y,tip+6,Y+h*.35,x+8,y-4,x+5,y+6],
     grad(x-6,y-13,x+6,y-8,hot,'#86312c','#382432','#52323a'));
    shape([tip,Y,tip+6,Y+h*.35,x+8,y-4,x+1,y,tip+2,Y+h*.53],s===1?'#372431':'#76423b');
    line('#ffc151',.85,x-7,y,x-8,y-h*.45,tip,Y);
    if(fine){
     line('#ba5440',.72,x-2,y-3,x-.8,y-h*.4,tip,Y+1);
     line('#ed885864',.54,x-4,y-6,x+1,y-4,x+4,y-7);
     line('#361b2785',.78,x+2,y-4,x,y-8,x+1,y-11)
    }
   }
   if(big){
    path('M32 -2 Q42 -26 40 -50 Q35 -37 26 -34 L20 -31 Q31 -19 22 -5Z',grad(22,-9,41,-19,'#ff9d38','#7d342c','#281f2d','#70403c'));
    path('M22 -30 Q35 -35 40 -50 Q34 -39 21 -36Z','#bc6041');
    for(let j=0;j<4;j++)arc(25+j*2,-28-j*3,33,-26-j*3,39,-32-j*3,'#ffc97670',.7)
   }
   for(let i=0;i<7;i++){
    const x=17+i*4,y=18-i*1.75+n()*5;
    shard(x,y,5+n()*5,4+n()*3,'#642f32',-.32);
    line(i%2?hot:'#ffb547',.76,x-5,y-2,x-1,y-5,x+3,y-4)
   }
   flame(21,5,big?22:14,4.2,2+s);
   flame(30,11,10,2.7,4+s);
   wash(19,6,13,16,'#ff5f128c')
  });
  for(let j=0;j<5;j++)shard(j*6-12,24+sin(j)*2,5,3.5,'#553036',.08);
  if(fine)for(let j=0;j<30;j++){
   const u=(j*.618+t*(.28+.09*sin(j)))%1,x=sin(j*48)*29+sin(u*6+j)*4,y=14-u*(48+10*cos(j));
   alpha(sin(u*PI),()=>{wash(x,y,3,4,'#ff5702a9');line('#ffe295',.52+n()*.62,x,y,x+.43,y-1.9)})
  }
  wash(0,-5,31,35,'#ff6b10'+(38+Math.floor(pulse*32)).toString(16))
 }
 function abyss(){
  const shut=k.endsWith('sealed');
  g.rotate(-.31);
  wash(0,3,66,29,'#150d31c1');
  const xs=[-56,-44,-38,-29,-21,-9,-3,9,16,23,31,40,53],
   mid=[4,1,3,-2,1,-1,-4,1,0,3,-2,2,-5],
   gap=[0,3,7,10,13,16,19,15,17,11,11,5,0].map(y=>y*opening);
  const rim=(s,d=0)=>xs.flatMap((x,j)=>[x,mid[j]+s*gap[j]*(shut?.062:1)+d]);
  const lower=rim(1),upper=rim(-1);
  for(let i=1;i<12;i++){
   const x=xs[i],s=i%2?1:-1,y=mid[i]+gap[i]*s*(shut?.12:1);
   line('#241632bc',1.1,x,y,x-5,y+s*6,x+3,y+s*12,x+1,y+s*17);
   line('#ad92c85c',.67,x-4,y+s*6,x+4,y+s*12);
   for(let j=0;j<3;j++)shard(x+n()*14-7,y+s*(6+n()*12),1+n()*2.6,1+n()*1.3,'#655276',n())
  }
  const p=new Path2D();
  p.moveTo(...upper.slice(0,2));
  for(let i=2;i<upper.length;i+=2)p.lineTo(upper[i],upper[i+1]);
  for(let i=lower.length-2;i>=0;i-=2)p.lineTo(lower[i],lower[i+1]);
  p.closePath();g.fillStyle='#0c0c25';g.fill(p);
  if(!shut)clip(p,()=>{
   for(let j=0;j<12;j++){
    const i=j*2,x=upper[i],y=upper[i+1],X=upper[i+2],Y=upper[i+3];
    shape([x,y-1,X+1,Y-1,X*.69+2,Y+9+n()*13,x*.81,y+13+n()*11],grad(x,y,x*.89,y+16,j%2?'#8955bd':'#67469c','#34234f','#0b0d25'));
    for(let v=1;v<=3;v++)line('#ae80d060',.49,x+1,y+v*2,X-.5,Y+v*1.8)
   }
   for(let j=0;j<3;j++)line('#8763c550',.61,...rim(1,-1-j*1.6));
   wash(-5,5,40,9,'#5028b697');wash(-1,5,28,4,'#311c76a0');
   // Partial ledges catch light at different depths. Leave gaps of
   // uninterrupted darkness behind the feelers.
   for(let i=0;i<4;i++){
    const x=[-23,4,-7,19][i],y=[-1,-6,-8,-1][i];
    shape([x-8,y-4,x-4,y-6,x+4,y-4,x+6,y-1,x+3,y+5,x,y+2,x-2,y+6,x-4,y-1],
      grad(x,y-6,x,y+6,'#432b70','#1c1536','#110f2800'));
    line('#916fb59c',.56,x-8,y-4,x-3,y-1,x+2,y-2,x+6,y-1)
   }
   for(let j=0;j<24;j++){
    const u=(j*.29+t*.3)%1,x=sin(j*1.55)*37*(1-u*.42),y=mid[j%12]-14+u*21;
    alpha(sin(u*PI),()=>line('#ccafff',.94-.53*u,x,y,x*.97,y+1.8))
   }
   // An arm disappearing beneath the near wall, caught in reflected light.
   for(let i=0;i<3;i++){
    const x=[-25,-8,19][i],y=[5,-1,2][i]+1.79*sin(i+t*1.2);
    const f=i===1?'#ab70ec':'#8860ba';
    at(x,y,0,()=>{
     g.rotate([.55,-.14,-.4][i]+.23*sin(i*3+t));g.scale([.5,1,-.66][i],i===1?.86:.71);
     path('M-9 28 C-4 14 -6 -6 7 -4 C16 -3 13 5 9 3 C14 3 11 -3 6 -2 Q-1 0 0 24Z',grad(-6,9,5,11,'#ab72e4','#5b388a','#1a1532'));
     for(let j=0;j<4;j++)dot(-2+.25*j,9-j*2.5,.78-j*.08,'#e2afd5')
    })
   }
   wash(-2,15,32,10,'#110e2ae4');
   for(let i=0;i<5;i++){
    const x=-14+i*8,y=10+sin(i*4)*3;
    line('#6f5ca4ab',.61,x-3,y,x,y-1,x+2,y)
   }
  });
  for(const s of [-1,1]){
   const r=s===1?lower:upper;
   for(let j=0;j<12;j++){
    const i=2*j,x=r[i],y=r[i+1],X=r[i+2],Y=r[i+3],d=(3+n()*5)*s;
    const f=shut?'#635874':'#5c4977';
    shape([x,y,X,Y,X-2,Y+d,x+3,y+d*.85],grad(x,y,x,y+d,shut?'#373049':s===1?'#9663ca':'#7354a7',f,f+'20'));
    line(shut?'#9c87ab':j%3?'#d795ff':'#8f77e9',shut?.65:.73,x,y,X,Y);
    if(!shut)wash(x,y,11,5,'#a94bff73');
    if(j%3!==0)shard(x+2,y+d,3+n()*3,1+n()*2,f,d*.09)
   }
  }
  if(shut){
   line('#211d35',2,...rim(0));line('#baa5c8',.74,...rim(0,1.4));
   for(const j of [2,4,7,10]){
    const x=xs[j],y=mid[j];shard(x,y,7,4.4,'#6e647e',.37);
    line('#44374e',.85,x-7,y-1,x,y+1,x+3,y-1,x+7,y+2)
   }
  }else{
   for(let i=0;i<10;i++){
    const u=(.11*t+i*.618)%1,x=cos(i*5)*36*(1-u*.25),y=-24+n()*12+u*20;
    alpha(sin(u*PI),()=>shard(x,y,2.6-u,1.9-u,'#635182',i+t*.35))
   }
   wash(6,-13,26,8,'#ac5af342')
  }
 }
 function bank(){
  const peat=k.includes('peat'),dug=k==='burial_mound_dug';
  const ground=x=>mix(bed[x<0?0:1],bed[x<0?1:2],clamp(x/40+(x<0?1:0)));
  const dirt=mix(ground(0),peat?'#543226':'#714633',peat?.64:.54);
  const green=x=>mix(ground(x),peat?'#71934c':'#a6ad5b',.17);
  // Lift the existing texture with translucent highlights. Break the
  // lower shelf into fallen turf and let the floor show through the gaps.
  wash(4,6,57,26,'#321e2380');wash(-8,-10,52,24,tone(green(-10),.26)+'b8');
  for(let j=0;j<80;j++){
   const a=n()*tau,b=.65+.62*n(),x=41*cos(a)*b,y=18*sin(a)*b;
   flake(x,y,1+n()*5,.65+n()*1.8,tone(j%4?ground(x):dirt,n()*.59-.27)+'92',n,n()-.5)
  }
  const clod=(x,y,w,h,f)=>{
   wash(x+1,y+1,w*1.55,h*1.4,'#2d1d24a5');
   flake(x,y,w,h,tone(f,-.26),n,n()*.36-.18);
   flake(x-.5,y-h*.44,w*.93,h*.74,tone(f,n()*.21),n,n()*.3-.15);
   line(tone(f,.34),.56,x-w*.71,y-h*.56,x-w*.29,y-h*1.04,x+w*.26,y-h*.95)
  };
  const tuft=(x,y,w)=>{
   for(let j=-2;j<=2;j++){
    const a=j*.29-.17+n()*.54,h=w*(.54+n()*.68);
    arc(x,y,x+h*a*.24,y-h*.67,x+h*a,y-h*(1-.34*abs(a)),tone(green(x),j%2?.45:-.31),.54+n()*.47)
   }
  };
  if(dug){
   // Restore the elongated hand-cut excavation. Recessed strata and hanging
   // roots sit BEHIND the front lip. Spoil is concentrated on one side.
   g.rotate(-.1);
   path('M-46 6 L-36 -11 -23 -17 14 -18 37 -14 46 -5 44 8 35 16 9 19 -31 16Z',dirt+'90');
   const edge='M-42 3 L-37 -7 -28 -13 -13 -12 -8 -15 19 -14 26 -11 36 -12 42 -5 39 7 29 12 10 11 2 14 -27 12 -33 9 -38 10Z';
   const hole=path(edge,grad(0,-14,0,12,tone(dirt,-.38),'#3b2621','#21181c','#3c2921'));
   clip(hole,()=>{
    path('M-46 -15 L44 -19 39 4 29 0 19 1 12 -2 -3 -2 -17 -4 -24 -1 -34 -3 -43 8Z',grad(0,-15,0,3,tone(dirt,.24),dirt,'#342121'));
    path('M-44 8 L-35 -10 -30 -11 -34 6 -29 12Z',tone(dirt,-.1));
    path('M26 -13 L39 -15 42 0 30 8 33 -4Z',tone(dirt,-.34));
    for(let j=0;j<62;j++)flake(n()*75-37,-13+n()*11,n()*4+1,n()+.3,j%3?'#ffeaa22a':'#20132154',n,n()-.45);
    for(let j=0;j<13;j++){
     const x=n()*69-34,y=-12+n()*4;
     arc(x,y,x+3,y+4,x+1,y+5+n()*6,'#caa37199',.49)
    }
    for(let j=0;j<15;j++)clod(n()*55-27,6+n()*8,n()*4+1,1.5,'#503529')
   });
   for(let j=0;j<37;j++){
    const x=n()*72-36,y=-14+sin(.37*x)*1.5-n()*6;
    clod(x,y,1+n()*6,1+n()*3.2,j%3?dirt:green(x))
   }
   for(let j=0;j<29;j++){
    const x=n()*66-32,y=14+n()*3+sin(.27*x)*1.8;
    clod(x,y,n()*5+1,n()*2.3+1,j%4?dirt:ground(x))
   }
   for(let j=0;j<50;j++){
    const x=37+n()*15-9,y=n()*26-8;
    clod(x,y,1+n()*5,1+n()*3.7,j%6?dirt:ground(x))
   }
   for(const [x,y] of [[-35,-12],[26,-14],[-18,-17],[-39,10],[16,17],[47,9]])tuft(x,y,5+n()*6)
  }else{
   const u=n()*6;
   for(let j=0;j<6;j++){
    const pts=[],d=1-j*.082;
    for(let i=0;i<46;i++){
     const a=i*tau/46,r=d*(1+sin(5*a+u)*.06+cos(3*a)*.09+n()*.06);
     pts.push(r*43*cos(a),r*16*sin(a)+3-j*2.3)
    }
    shape(pts,grad(-28,-16,4,15,tone(green(-23),.33)+'46',green(0)+'54',dirt+'85',tone(dirt,-.52)+'56'))
   }
   for(let j=0;j<(peat?4:2);j++){
    const x=(j%2?1:-1)*(6+n()*18),y=2+n()*7,w=7+n()*10;
    path('M'+(x-w)+' '+y+'q'+w+' -5 '+(w*2)+' -1l-5 3 -9 1Z',tone(dirt,-.54)+'bd');
    arc(x-w,y-1,x,y-5,x+w,y-2,tone(dirt,.29),.88)
   }
   for(let j=0;j<146;j++){
    const a=n()*tau,r=sqrt(n()),x=r*40*cos(a),y=r*17*sin(a)-6;
    const f=y>1?mix(green(x),dirt,.72):green(x);
    flake(x,y,1+n()*4,.5+n()*1.2,tone(f,.55*n()-.22)+'ac',n,a*.1-.27);
    if(j%9===0)clod(x,y,1.4+n()*3,1+n()*1.4,f)
   }
   for(let j=0;j<25;j++){
    const x=n()*75-38,y=n()*16-6+.006*x*x;
    if(j%3)clod(x,y+7,n()*3+1.5,n()*2+1,peat?dirt:green(x));
    else tuft(x,y-8,5+n()*6)
   }
   if(peat)for(let i=0;i<4;i++)arc(-32+i*13,14,-24+i*13,16,-17+i*13,15,'#e3da8b7b',.7);
   for(let j=0;j<12;j++)tuft(n()*93-46,n()*10+10,n()*5+2)
  }
 }
 function straw(){
  g.rotate(-.14);
  wash(3,11,57,32,'#45232495');wash(3,19,45,16,'#391a1aa5');
  const body=path('M-27 -24 Q-14 -27 0 -25 Q14 -26 26 -23 C49 -21 50 21 26 25 Q0 23 -29 24 C-44 20 -48 -17 -27 -24Z',grad(-5,-26,-5,25,'#b17939','#ffdf81','#dca24e','#a7622d','#73402b'));
  clip(body,()=>{
   for(let j=0;j<184;j++){
    const y=n()*52-26,x=-49+n()*60;
    arc(x,y,x+10,y+n()*5-2,x+12+n()*32,y+n()*4-2,j%3?'#ffe18c8a':'#7e4c2d99',.34+n()*.93)
   }
  });
  for(let i=0;i<51;i++){
   const x=i%3?-37+n()*8:n()*46-26,y=i%3?n()*39-19:(i%2?-22:21);
   arc(x,y,x-5,y+n()*6-3,x-6-n()*8,y+n()*10-6,i%4?'#ebbf68':'#936030',.54+n()*.83)
  }
  for(const x of [-21,5]){
   arc(x,-25,x-12,-3,x,24,'#78402b',4);
   arc(x-1,-25,x-12,-3,x-1,24,'#c68243',2.15);
   for(let j=-23;j<24;j+=3){
    const u=x-5.7*(1-(j/25)**2);
    line('#ffe6a8',.77,u-1.7,j+1,u+.53,j-.6)
   }
  }
  oval(24,1,18.8,24.2,grad(9,-15,35,21,'#ffee9e','#dea24c','#9a5529'));
  for(let i=0;i<280;i++){
   const a=i*.102,r=.036+i*.00345+n()*.052,h=.12+n()*.37;
   const x=24+18*r*cos(a),y=1+23*r*sin(a);
   arc(x,y,x-3*r*sin(a),y+4*r*cos(a),24+18*r*cos(a+h),1+23*r*sin(a+h),i%4===0?'#895027ae':i%4===1?'#e99d47':'#ffe08cce',.52+n()*.82);
   if(i>238&&i%3)line(i%2?'#f4cb70':'#d9a14f',.85,x,y,x+3+n()*7,y+sin(a)*n()*9)
  }
  for(let j=0;j<23;j++){const x=n()*76-37,y=23+n()*7;line(j%2?'#f7cd71':'#ac702d',.79,x,y,x+n()*7,y+n()*3)}
 }
 function spring(){
  const hot=k==='cistern_font',sky=k==='sky_geyser',snow=k==='geyser';
  if(k==='scald_sheen'){
   wash(0,0,53,31,'#87753272');wash(0,0,44,26,'#8cd6a683');
   for(let i=0;i<32;i++){
    const x=sin(i*2.3)*n()*34,y=cos(i*2.3)*n()*20;
    arc(x-7,y,x,y+2,x+7,y+.4*sin(t*2+i),i%4?'#faffb88e':'#6897718c',.5+n()*.62)
   }
   for(let j=0;j<9;j++){const u=(t*.43+j/9)%1;alpha(sin(PI*u),()=>wash(sin(j*47)*23+9*u,3-u*36,7+12*u,8+17*u,'#fcffde81'))}
   return
  }
  const mineral=hot?'#cf943c':snow?'#89a0a6':'#91a7c8',light=hot?'#ffffac':'#edffff',water=hot?'#79c28a':'#52bad4';
  const cycle=(t+4.32)%6,force=snow?clamp((cycle-3.86)*5)*clamp((5.69-cycle)*1.8):.67+.22*sin(t*2.63)+.09*cos(t*6);
  g.translate(0,9);wash(3,6,57,31,'#48242c85');
  function ring(w,h,y){
   const p=[];
   for(let j=0;j<96;j++){
    const a=j*tau/96,r=1+.072*sin(3*a+.17*y)+.04*cos(5*a)+.028*sin(9*a)+cos(17*a)*.024+.019*cos(a*33);
    p.push(r*w*cos(a),r*h*sin(a)+y)
   }
   return p
  }
  for(let j=0;j<4;j++){
   const w=[44,39,31,28][j],h=w*(sky?.46:.52),y=(4-j*4.1)*(sky?.42:snow?.58:1);
   shape(ring(w,h,y+3),grad(-25,y,32,y+6,tone(mineral,-.18),tone(mineral,-.52),mineral));
   shape(ring(w,h,y),grad(-31,y-6,31,y+4,light,tone(mineral,.29),mineral,tone(mineral,.43)));
   line(light,.61,...ring(w-1,h-.6,y));
   for(let i=0;i<47;i++){
    const a=n()*PI;
    flake(cos(a)*w,sin(a)*h+y,1+n()*2.5,.36+n()*.94,i%3?tone(mineral,-.2)+'7d':light,n,-.39*cos(a))
   }
  }
  for(let j=0;j<9;j++){
   const a=j*2.4,x=38*cos(a),y=18*sin(a);
   shard(x,y,2+n()*3,1+n()*2,tone(mineral,.38),a*.26)
  }
  g.translate(0,sky?5:snow?3:0);
  shape(ring(25,12,-8),grad(0,-20,1,3,'#1d424d',water,light));
  wash(1,-8,23,10,'#1c6667db');
  for(let i=0;i<5;i++){
   const u=(.83*t+i*.2)%1;
   alpha(1-u,()=>oval(0,-7,1+u*23,1+u*10,null,light,1))
  }
  if(snow&&cycle>1.86&&cycle<4.01){
   const u=(cycle-1.86)/2.15;
   for(let i=0;i<11;i++){
    const a=i*2.4,q=(t*2+i*.312)%1;
    alpha((1-q)*u,()=>dot(13*sin(a),7*cos(a)-8,1+3*q,'#fffde5ab'))
   }
   oval(0,-8,26,12,null,'#fff7c2',.82+u*.64)
  }
  // Let each stream leave the throat, arc and land. The small spray
  // sheds along the top of the column. Steam drifts independently.
  if(hot){
   for(let i=0;i<7;i++){
    const x=9+i*.8;
    arc(x,1,x+2+sin(t*5+i)*.6,15,x+19,21,grad(0,1,0,21,water,light,water+'4a'),1.68);
    line('#fff8bbbe',.59,x+2,8,x+5,13,x+11,18)
   }
   wash(30,21,21,8,'#88c3857c');for(let i=0;i<14;i++){const u=(i*.382+t*.8)%1;alpha(1-u,()=>dot(11+i*.39+3*u+16*u*u,1+25*u-5*u*u,.95,light))}
  }
  g.translate(0,-8);
  const lift=sky?48:44;
  for(let i=0;i<20;i++){
   const u=(i/20+t*(.26+n()*.21))%1;
   alpha(sin(u*PI)*(sky?.29:.26+.31*force),()=>wash(sin(i*2.4)*u*24+9*u,-u*(41+16*force),7+u*12,10+u*10,light+'a1'))
  }
  for(let i=-6;i<=6;i++){
   const h=(lift-abs(i)*4)*(force+.08*sin(t*9+i*.47))+5,x=i*2.3+sin(t*6+i)*1.8;
   arc(i*.48,1,i*.74,-h*.91,x,-h*.86,grad(0,0,0,-h,water+'be',sky?'#93dcecbd':light+'d1',light+'0a'),3.4-.25*abs(i));
   arc(i*.67,-1,i*.45,-h*.64,x,-h*.79,light+'aa',1)
  }
  wash(-1,-8,13,17,light+'a1');
  for(let j=0;j<66;j++){
   const u=(t*(.68+n()*.43)+j*.618)%1,h=(6+n()*lift)*force+4,x=(n()-.5)*49,y=(n()-.5)*15;
   const X=x*u,Y=y*u-h*4*u*(1-u);
   alpha(sin(u*PI),()=>{line(light,.42+n(),X,Y,X+x*.022,Y+(y-h*4*(1-2*u))*.024);dot(X,Y,.4+n()*.61,light)})
  }
 }
 g.save();g.lineJoin=g.lineCap='round';
 try{
  if(k.includes('breach'))hell();
  else if(k.startsWith('rift_tear'))abyss();
  else if(earth(k))bank();
  else if(k.includes('hay_bale'))straw();
  else if(def)Offerings.draw(g,def,phase,t);
  else if(['sky_geyser','scald_sheen','cistern_font','geyser'].includes(k))spring();
  else throw Error('Unknown Depths study '+k);
  if(k.startsWith('concealed_')&&fine){
   const u=t%3.7/1.04;
   if(u<1)alpha(sin(u*PI),()=>{wash(9,-6,10,10,'#ffec88f4');line('#fff8df',.86,5,-6,13,-6);line('#fff8df',.86,9,-11,9,-1)})
  }
 }finally{g.restore()}
}
return {draw}
})();
