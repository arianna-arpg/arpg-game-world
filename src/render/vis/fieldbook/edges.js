import { Wild } from './wild.js';
// The border is a surface in its own right. Trace the walk field rather
// than assuming the room is a rectangle or the hull is a fixed width.
export const Edges=(()=>{
const {sin,cos,abs,sqrt,max,min,round,floor,hypot,PI}=Math,T=PI*2;
const {noise,seed,rand,mix,tone,clamp}=Wild;
const finishes={
 butte_top:'strata 8b5944 ecc283',wall:'rock 453f57 91839c',overland_cave_rock:'rock 574d49 b8a584',crag:'rock 656051 ceb787',cliff_face:'rock 5e5966 b5aa9c',
 duneface:'strata 966639 f4bc68',sandstone:'strata ab7550 f9d18c',slagcrag:'strata 513947 fe8a4b',
 drystone:'block 77725e cec497',ruin_wall:'block 546859 a1bd78',sunkstone_wall:'block 956343 e9b477',durance_wall:'block 39433e 93b477',
 sewer_wall:'drain 405451 91c39c',sewer_under_wall:'drain 504945 a2ad7e',bone_wall:'bone 644b46 ddc697',
 rampart:'fort 4e5161 949fac',parapet:'fort 686370 babac6',bastion_wall:'fort 7b8297 f8ce78',
 gilt_parapet:'marble b39b75 ffd880',pantheon_wall:'marble b4a89c f9d998',cathedral_wall:'marble b1b4c1 fde49a',colonnade:'marble c5ad94 f5ce79',
 tenement_wall:'wood 925f41 cc9567',manor_wall:'wood 62413a e7ae6a',palisade:'wood 795236 c48c53',
 hedgewall:'growth 405527 b1cb55',verdure:'growth 205539 7cc875',briarwall:'growth 444431 c28d72',tallgrass:'growth 797437 dcb554',
 bed_wall:'earth 64452c bd8152',nest_wall:'wax 824320 ffba55',fungal_wall:'cap 4b3355 cf91e2',
 flesh_wall:'sinew 712338 f37376',ocular_wall:'eye 5a2748 f4ab79'
};
function tools(c){
 const P=Wild.atelier(c,'highland',3).paint;
 function arc(x,y,u,v,X,Y,f,w){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,X,Y);P.finish(null,f,w)}
 function grad(x,y,u,v,...fs){const g=c.createLinearGradient(x,y,u,v);fs.forEach((f,i)=>g.addColorStop(i/(fs.length-1),f));return g}
 const box=(x,y,w,h,f,s,l)=>P.shape([x,y,x+w,y,x+w,y+h,x,y+h],f,s,l);
 return {...P,grad,box,arc}
}
function hollow(c,b,id,phase){
 const {line,wash,flake,oval,dot,arc}=tools(c),far=id==='descent',n=rand(2491);
 const s=2,W=Math.ceil(b.w/s),H=Math.ceil(b.h/s),tile=document.createElement('canvas');
 tile.width=W;tile.height=H;
 const g=tile.getContext('2d'),im=g.createImageData(W,H);
 const ink=far?'#111128':'#15172d',mid=far?'#37324e':'#47455d',light=far?'#704e78':'#7e778a';
 const ramp=Array.from({length:256},(_,i)=>parseInt((i<128?mix(ink,mid,i/128):mix(mid,light,i/128-1)).slice(1),16));
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const x=b.x+i*s,y=b.y+j*s,u=x+118*noise(x/142,y/133),v=y+88*noise(x/159+17,y/107);
  const A=noise(u/161,v/124),B=noise(u/49,v/62),C=noise(x/8,y/8);
  const t=(A*.76+B*.24)*5.9,edge=abs(t-round(t));
  const z=phase===2?.18+.64*A:.08+.53*A+.22*B+.11*C+.08*(n()-.5)+.12*sin(t*3.14)-.145*max(0,1-edge*8);
  const color=ramp[round(clamp(z)*255)],k=(i+j*W)*4;
  im.data[k]=color>>16;im.data[k+1]=color>>8&255;im.data[k+2]=color&255;im.data[k+3]=255
 }
 g.putImageData(im,0,0);c.drawImage(tile,b.x,b.y,W*s,H*s);
 if(phase<3)return;
 for(let a=floor(b.x/96)-1;a<=(b.x+b.w)/96+1;a++)for(let d=floor(b.y/79)-1;d<=(b.y+b.h)/79+1;d++){
  const r=rand(seed(a,d)+1873),x=a*96+88*r(),y=d*79+60*r(),f=r();
  wash(x,y,106,69,f>.72?'#14526370':'#110e2388',f*PI);
  if(f<.7)for(let i=0;i<8;i++){
   const X=x+43*r(),Y=y+28*r(),z=r()*5;
   flake(X+1,Y+1,z,z*.55,ink+'ba',r,f*PI);flake(X,Y,z,z*.58,tone(mid,r()*.36),r,f*PI);
   line(light+'b4',.81,X-z*.56,Y-1,X,Y-z*.44)
  }else{
   for(let j=0;j<4;j++)arc(x-17-j*3,y+j*4,x+7,y+7+j*2,x+25+j*5,y-11,'#6fbbb638',1.1);
   if(f>.86)for(let j=0;j<6;j++){
    const X=x+41*r()-12,Y=y+20*r()-11;
    wash(X,Y,13,11,'#43c4b45a');dot(X,Y,.55+r()*1.42,'#a5ded9ce')
   }
  }
 }
}
function rip(c,x,y,r,phase){
 const {wash,shape,path,line,dot,alpha}=tools(c),n=rand(seed(x,y));
 const k=Array.from({length:42},(_,i)=>.84+.11*n()+.06*sin(i*.83)+.05*cos(i*1.73));
 function rim(t,l=0){
  return k.map((z,i)=>{const a=T*i/k.length;return [x+cos(a)*z*t*r+sin(a*3)*l*.4,y+sin(a)*z*t*r+l]})
 }
 wash(x,y,r*1.52,r*1.47,'#100a20ee');
 for(let j=6;j>=0;j--){
  const p=rim(1+j*.053);
  path(p,j===0?'#07071a':j%2?'#21173152':'#8059842c');
  if(phase===3&&j)for(let i=0;i<42;i++)if(n()<.32)line(n()<.5?'#92729980':'#11091fbb',n()*2+.45,...p[i],...p[(i+1)%42])
 }
 if(phase===3){
  c.save();path(rim(1),'#0c0919');c.clip();
  for(let j=0;j<5;j++){
   const p=rim(1-j*.1,j*r*.083);
   path(p,j===0?'#31203d':tone('#34223b',-.23*j),'#88709b5a',1);
   for(let i=0;i<42;i++)if(n()<.44){
    const [u,v]=p[i];
    line('#100a23aa',2,u,v,u*.93+x*.07,v+r*.21)
   }
  }
  wash(x,y+r*.12,r,r,'#02010b');
  for(let i=0;i<24;i++)dot(x+(n()-.5)*r*1.5,y+(n()-.5)*r*1.45,n()*1.24,'#bd9eff8f');
  c.restore();
  for(let i=0;i<42;i+=4){
   const [X,Y]=rim(1)[i],[u,v]=rim(1+n()*.39)[i];
   line('#1b122a',1.6,X,Y,(X+u)/2-4,(Y+v)/2+3,u,v)
  }
 }
}
return {tools,hollow,rip}
})();
