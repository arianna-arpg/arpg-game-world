import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Edges } from './edges.js';
import { Joinery } from './joinery.js';
import { Lapidary } from './lapidary.js';
import { Forge31 } from './forge31.js';
import { Refit } from './refit.js';
// Fine branches are laid in the same order as the kit canopies so the
// plant's roots and the edge of its shadow remain visible from above.
export const Margin=function(c,id,x,y,phase){
 const old=phase===3&&Refit?.margin.has(id);
 const {dot,at,wash,oval,lance,line,shape,arc,grad,flake}=old?Refit.tools(c):Edges.tools(c);
 const {sin,cos,PI}=Math,T=PI*2,n=Wild.rand(41378),fin=phase===3;
 const ink='#191924',shade='#10131fd7',stem='#495934',sun='#ffe0a1';
 c.translate(x,y);
 if(fin&&!old&&(Forge31?.paint(c,id)||Lapidary?.paint(c,id)))return;
 if(fin&&Joinery?.paint(c,id))return;
 wash(3,8,78,38,id==='verdure_litter'?'#2938184a':'#10131fb4');
 function flower(x,y,r,j,light,mid,dark){
  for(let i=0;i<j;i++){
   const a=T*i/j;
   lance(x,y,a,r,r*.53,mid,dark,r*.063);
   if(fin)lance(x+cos(a)*.17*r,y+sin(a)*.17*r,a-.06,r*.68,r*.23,light)
  }
  dot(x,y,r*.23,light,dark,.82)
 }
 function shrub(X,Y,w,h,f,g){
  for(let j=0;j<19;j++){
   const a=T*j/19,d=.59+n()*.25;
   oval(X+cos(a)*d*w,Y+sin(a)*d*h,w*.4,h*.37,f,ink,1.2)
  }
  oval(X,Y,w*.87,h*.88,f);
  if(fin)for(let i=0;i<74;i++){
   const a=n()*T,d=n(),x=X+cos(a)*d*w,y=Y+sin(a)*d*h;
   lance(x,y,a,5+n()*5,3+n()*2,n()<.52?g:'#98a465',ink,.56)
  }
 }
 function shale(X,Y,w,h,f,g){
  if(fin&&!Patina.archived){
   const m=Wild.rand(Wild.seed(X,Y));
   const a=m()*.27+.48,b=m()*.35+.17;
   shape([X-w,Y+h*.08,X-w*a,Y-h*.68,X-.14*w,Y-h,X+w*.64,Y-h*.81,X+w,Y+h*.13,X+w*b,Y+h,X-w*.64,Y+h*.72],f,ink,1.48);
   shape([X-w*.97,Y+h*.09,X-w*a,Y-h*.68,X-.14*w,Y-h,X+w*.64,Y-h*.81,X+w*.32,Y-h*.14,X-w*.27,Y+h*.28],g);
   shape([X-w*a,Y-h*.68,X-.14*w,Y-h,X+w*.64,Y-h*.81,X+w*.29,Y-h*.53,X-w*.21,Y-h*.37],Wild.tone(g,.29));
   line('#f9e7bda9',1.2,X-w*.89,Y,X-w*a,Y-h*.68,X-.14*w,Y-h);
   line('#211524a0',1.1,X+w*.28,Y-h*.17,X+w*.31,Y+h*.37,X+w*b,Y+h*.94);
   return
  }
  const P=[X-w,Y+h*.22,X-w*.74,Y-h*.64,X-w*.09,Y-h,X+w*.66,Y-h*.7,X+w,Y+h*.29,X+w*.31,Y+h,X-w*.45,Y+h*.81];
  shape(P,f,ink,2);shape([X-w,Y+h*.22,X-w*.74,Y-h*.64,X-w*.09,Y-h,X+w*.66,Y-h*.7,X+w*.4,Y-h*.16,X-w*.27,Y+h*.23],g);
  if(fin){
   line('#ffdfaa8e',1.38,X-w*.91,Y,X-w*.73,Y-h*.61,X-w*.12,Y-h*.91);
   line('#190f22ab',1.52,X-w*.3,Y+h*.2,X-w*.07,Y+h*.56,X-w*.13,Y+h*.87)
  }
 }
 function blade(x,y,a,r,h,f,g){
  at(x,y,a,()=>{
   shape([0,0,-h,-r*.59,-h*.27,-r,h*.6,-r*.83,h,-r*.25,h*.5,1],f,ink,1.45);
   shape([0,0,-h,-r*.59,-h*.27,-r,h*.6,-r*.83,-h*.14,-r*.62],g);
   if(fin){line('#f2ffff',1.34,-h*.87,-r*.58,-h*.28,-r*.94,h*.36,-r*.8);line(g,1.2,-h*.11,-r*.59,1,-r*.04)}
  })
 }
 if(/barley|corn_stand|flax/.test(id)){
  const corn=id==='corn_stand',bar=id==='barley',N=corn?6:16;
  for(let i=0;i<N;i++){
   const X=(n()-.5)*82,Y=i/N*40-13,x=X+n()*29-12,y=Y-49-n()*21;
   arc(X,Y,X+6,y+15,x,y,ink,corn?5.1:3.35);
   arc(X,Y,X+6,y+15,x,y,bar?'#dbc179':'#93ae4a',corn?3.05:1.66);
   for(let j=0;j<4;j++){
    const a=-1.55+(j%2?1:-1)*(.38+n());
    const u=X+(x-X)*j*.18,v=Y-j*9;
    lance(u,v,a,corn?37:22,corn?9:4,bar?'#b89b53':j%2?'#588241':'#9faf4d',ink,.89);
    if(fin)line('#ffe3959f',1,u,v,u+cos(a)*16,v+sin(a)*17)
   }
   if(corn){
    oval(x+5,y+14,4.7,11,'#eeb957',ink,1.25,.42);
    for(let j=0;j<4;j++)line('#654532',.9,x+5-j,y+8+3*j,x+10-j,y+10+3*j);
    for(let j=-2;j<3;j++)arc(x,y+5,x+j*2,y-9,x+j*6,y-3,sun,1.27)
   }else if(bar)at(x,y,n()*.61,()=>{
    for(let j=0;j<7;j++){
     const k=j%2?1:-1;
     lance(0,8-j*2,-PI*.5+k*.5,9,4,j%3?sun:'#d4a65d','#543a25',.85);
     if(fin)line(sun,.81,k*4,1-j*2,k*7,-10-j*2)
    }
   });
   else flower(x,y,n()*4+5,5,'#cdedff','#739cff','#242652')
  }
 }else if(id==='maddercap'||id==='fruiting_tower'){
  if(fin)Patina.foot(c,id,'heath',0,1,46);
  const tall=id==='fruiting_tower',h=tall?'#c5f68f':'#bfece9',f=tall?'#48803f':'#28857f';
  if(tall)for(let i=-2;i<=2;i++){
   arc(0,-45,0,-2,i*21,11-2*i*i,ink,16);
   arc(0,-45,0,-2,i*21,11-2*i*i,'#4d3b6c',12);arc(-3,-45,-6,-2,i*21,9-2*i*i,'#926ab1',2)
  }
  for(const [X,Y,r] of tall?[[22,-31,24],[-21,-43,27],[0,-64,38]]:[[-28,-19,21],[26,-30,24],[5,-12,32],[29,9,11],[-24,6,14]]){
   wash(X,Y,r*1.62,r*1.55,f+'be');
   if(!tall)oval(X,Y+12,6,14,'#dac698',ink,1.8,-.15);
   oval(X,Y,r,r*.74,ink,ink,2);
   for(let j=-5;j<=5;j++)line(h,1.4,X,Y,X+r*sin(j*.23),Y+r*.7*cos(j*.23));
   oval(X,Y-5,r,r*.63,grad(X,Y-r*.73,X,Y+r*.46,h,f,'#192e37'),ink,1.65);
   if(fin){
    arc(X-r*.86,Y+1,X,Y+r*.78,X+r*.84,Y+1,h,2);
    for(let j=0;j<15;j++)dot(X+(n()-.5)*1.35*r,Y-r*.49+n()*r*.45,.62+n()*1.7,h)
   }
  }
 }else if(/charred_snag|dead_topiary/.test(id)){
  const tree=id==='charred_snag';
  if(!tree){shrub(0,-27,41,20,'#384129','#66724b');shrub(-6,-70,29,16,'#424731','#7c7244')}
  function limb(x,y,a,l,w,k){
   const u=x+cos(a)*l,v=y+sin(a)*l;
   line(ink,w+2,x,y,u,v);line(tree?'#3e3031':'#64513b',w,x,y,u,v);
   if(fin)line(tree?'#a67b64':'#c2a467',w*.23,x-w*.29,y,u-w*.29,v);
   if(k){limb(u,v,a+(n()-.5)*1.23,l*.76,w*.67,k-1);limb(u,v,a+(n()<.5?-1:1)*.94,l*.57,w*.46,k-1)}
  }
  for(let i=-2;i<=2;i++)limb(0,-4,1.51+i*.7,15,7,1);
  limb(0,0,-1.69,27,16,4);limb(-4,-24,-.71,27,8,3);limb(-4,-27,-2.72,28,7,2);
  if(tree&&fin)for(let i=0;i<24;i++){
   const u=n()*60-32,v=n()*18-8;wash(u,v,9,7,'#ea522397');flake(u,v,2,1,'#ffbc66',n)
  }
 }else if(/bloom|verdure/.test(id)){
  const risen=id==='risen_bloom',pool=id==='mere_bloom',h=risen?'#fff1a0':pool?'#a6ffed':'#eff787',f=risen?'#dd823a':pool?'#40afa6':'#92b83e';
  for(let j=0;j<21;j++){
   const a=j*T/21,d=n()*24+27,u=cos(a)*11,v=sin(a)*9;
   if(id==='verdure_litter'){const X=(n()-.5)*97,Y=(n()-.5)*52,A=n()*T;line('#56371f',2,X,Y,X+8,Y-6);lance(X,Y,A,10+n()*19,6+n()*4,j%3?'#9ea84a':'#dd994a',ink,1.12);if(fin)line(stem,1,X,Y,X+cos(A)*11,Y+sin(A)*11);continue}
   lance(u,v,a,d,14,j%2?'#386646':'#648044',ink,1.63);
   if(fin)line('#98c663',1,u,v,u+cos(a)*d*.75,v+sin(a)*d*.75)
  }
  if(id!=='verdure_litter'){
   const y=risen?-47:-11;
   if(risen){arc(0,0,-9,-20,0,y,ink,14);arc(0,0,-9,-20,0,y,stem,10)}
   wash(0,y,67,55,f+'b2');flower(0,y,risen?47:36,risen?12:7,h,f,ink);
   if(pool||risen)flower(0,y,risen?31:22,8,h,f,'#374632');
   else oval(0,y-8,13,22,grad(-13,0,13,0,f,h,f),ink,2);
   if(fin)for(let i=0;i<15;i++)dot(9*sin(i*2.4),y+7*cos(i*2.4),2.5,h,ink,.86)
  }
 }else if(id==='needle_coral'){
  function fan(X,Y,a,r,w){
   const u=X+r*cos(a),v=Y+r*sin(a);
   line('#122535',w+2,X,Y,u,v);line('#469fa6',w,X,Y,u,v);
   if(fin)line('#b0ffea',w*.29,X-1,Y,u-1,v);
   if(w>2){fan(u,v,a-.12,r*.77,w*.63);fan(u,v,a+(n()<.5?-1:1)*.8,r*.73,w*.58)}
   else lance(u,v,a,10,3,'#aff4de')
  }
  for(let j=-2;j<=2;j++)fan(0,13,-1.5+j*.56,26,8);
  for(let j=0;j<9;j++)arc(-55+n()*43,16-j*8,0,14-j*8,20+n()*41,11-j*8,'#98f9ec77',1.07)
 }else if(/crag|geode/.test(id)){
  if(fin)Patina.foot(c,id,id==='larder_crag'?'shell':'ash',0,11,55);
  const g=id==='geode_crack',t=id==='roost_crag',f=g?'#45558e':t?'#64504a':'#938054',h=g?'#99dfff':t?'#ffa15a':'#ffcf69';
  const w=t?35:49,s=t?45:g?20:29;
  oval(0,-8,w+13,s+6,'#110d1a',ink,4);
  for(let i=0;i<15;i++){
   const a=T*i/15+(fin&&!Patina.archived?.065*sin(i*23):0),X=(w+4+(fin&&!Patina.archived?4*sin(i*3):0))*cos(a),Y=-9+s*sin(a)+(fin&&!Patina.archived?6*cos(i*4):0);
   shale(X,Y,13+n()*11,10+n()*13,Wild.tone(f,-.42),f);
   if(g)blade(X,Y,a-PI*.5,10+n()*15,5,'#4652b3',h)
  }
  wash(-3,-5,w,s,h+'4d');
  if(t)for(let i=-2;i<=2;i++)blade(i*12,25-3*i*i,.13*i,17+n()*18,7,'#552e2c',h);
  else if(!g&&old){
   for(let j=0;j<34;j++){
    const a=j*2.4,r=5+Math.sqrt(n())*33,x=Math.cos(a)*r,y=-8+Math.sin(a)*r*.55;
    oval(x,y,3.7,2.4,j%2?h:'#dc943e','#633817',.86);line('#fff3a3',.8,x-2,y-1,x+1,y-1)
   }
   for(const [x,y] of [[-40,9],[47,-17],[17,26],[-26,-37]]){shale(x,y,10,9,'#574427','#908051');line(h,1.8,x-7,y,x-1,y-4,x+5,y-2)}
  }else if(!g)for(let j=0;j<14;j++)oval(n()*44-20,n()*14,6,4,h,'#583921',1.4);
  if(fin)for(let i=0;i<19;i++)flake(n()*95-45,22+n()*13,4,2,i%4?f:h,n)
 }else if(id==='mirrorglass_shard'){
  wash(0,-14,87,63,'#94deff99');
  blade(0,14,-.73,52,12,'#4b647e','#b2c7d6');
  blade(-8,15,.27,87,25,'#47849e','#daefec');
  if(fin){shape([1,-50,20,-37,15,-25,-3,-37],'#ffffffa5');line('white',1,9,-68,10,-49);line('white',1,2,-57,19,-59)}
 }else{
  const hot=id==='smolderstone';
  if(fin)Patina.foot(c,id,hot?'forge':'quarry',0,8,52);
  if(hot){wash(0,0,90,59,'#f4491bda');oval(0,-9,45,35,'#ff9544',ink,2)}
  else oval(0,-9,45,35,'#514839',ink,3);
  for(let i=0;i<9;i++){
   const a=T*i/9;
   shale(32*cos(a),-9+24*sin(a),hot?12+n()*7:21,hot?14:18,hot?'#46272a':'#574e3b',hot?'#74392e':'#978b70')
  }
  shale(-6,-15,25,21,hot?'#301f25':'#675e4a',hot?'#612f2b':'#beae85');
  if(fin)for(let j=0;j<31;j++){
   const a=n()*T,u=cos(a)*(n()*17+43),v=sin(a)*36-8;
   if(hot)wash(u,v,11,9,'#ff6a2d88');
   flake(u,v,1+n()*4,1+n()*1.5,hot?sun:'#74664b',n)
  }
 }
};
