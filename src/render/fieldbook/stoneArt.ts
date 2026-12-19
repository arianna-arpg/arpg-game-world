import {plate} from './expedition';
import type {Brush} from './portraitInk';

const sand='#a3967e',flint='#736959',chalk='#d1c5a3',coal='#514b4c',frost='#93c6e7';
function chip(d:Brush,x:number,y:number,k:number,col=sand,a=0){
  const {at,tint,shade,p,wash}=d;
  at(x,y,a,()=>{
    p(col,-29,-3,-18,-22,13,-25,29,-8,22,17,2,26,-24,18);
    p(shade(col,.28),-25,16,5,9,25,0,22,18,0,26);
    wash(tint(col),-26,-5,-12,-24,13,-23,22,-12,-5,-15);
  },k);
}
function spike(d:Brush,x:number,y:number,a:number,k:number,col=chalk){
  const {at,tint,shade,p,l}=d;
  at(x,y,a,()=>{p(col,-2,-14,59,0,3,17,-9,0);p(shade(col,.25),-5,0,57,0,3,16);l(tint(col,.65),3,4,-10,40,-2)},k);
}
function crystal(d:Brush){
  const {t,at,e,oval,ring,gem,halo}=d;
  for(let i=0;i<6;i++)at(0,0,i*1.047,()=>{
    spike(d,34,0,.16, i%2?1.19:.82,i%2?frost:'#5f9ebe');
    if(i%2===0)gem('#bcf5ff',82+11*t,19,12,.34);
  });
  ring('#bde6ef',4,0,0,56,56,t*.25,.3,5.7);
  halo('#4ad7fe',0,0,70+t*14);oval('#bcecff',0,0,32);e('#f9ffff',3,-5,19);
}
function basilisk(d:Brush){
  const {t,dark,gold,glow,at,pair,e,oval,ring,b,l,cord,hook,halo}=d;
  pair(s=>{
    for(let j=0;j<4;j++){
      const x=43-30*j;
      cord(flint,8,x,20,x-8,47,x+12*s*Math.sin(j*3+t),68);
      hook(chalk,7,x,50,x+21,68,x+29,63);
    }
  });
  oval(sand,-7,0,80,44);
  for(let j=0;j<5;j++){
    const x=30-j*20;
    ring(flint,5,x,0,18,42-j,0,1.81,4.46);
    spike(d,x,0,3.37+.12*t,.73);
  }
  at(53,0,.07*t,()=>{
    b(sand,-22,0,-9,-34,16,-32,51,-10,51,10,16,32,-9,34);
    pair(()=>{hook(flint,21,27,13,3,32,-14,14);e(dark,18,17,13,8,-.5);e(glow,19,17,8,5);e(dark,21,17,5,2);halo(gold,18,17,18)});
    l('#9f5148',4,45,0,59,0,69,5+t*8);l('#9f5148',3,58,0,70,-7+6*t);
  });
}
function grove(d:Brush){
  const {t,glow,pair,oval,l,cord,hook,fleck}=d;
  pair(s=>{
    const x=59+s*12*t;
    cord(flint,21,-19,30,-53,72,8,86,x,69);
    chip(d,-32,55,.93);
    for(let j=0;j<3;j++){
      hook(sand,12,x-8,67+j*3,x+17,48+j*17,x+44-j*6,37+j*24);
      hook('#8d984a',9,x+5,57+j*10,x+21,57+j*14,x+15,43+j*19);
    }
  });
  chip(d,-21,0,2.17,flint);
  for(let j=-1;j<2;j++)cord(sand,18,-61,28*j,-2,21*j,37,15*j);
  for(let j=0;j<6;j++)oval('#70804e',-48+12*Math.cos(j*2),-16+j*8,11,8);
  chip(d,28,0,1.38,'#a59983');
  pair(()=>{l(coal,10,42,7,48,24);fleck(glow,46,14,6)});
  l(coal,3,13,-19,25,-5,18,7,31,16);
  hook(chalk,15,49,0,33,8,9,-5);
}
function scree(d:Brush,n:number){
  const {t,glow,pair,e,ring,l,cord,hook,fleck}=d;
  const baby=n===2,slinger=n===0;
  if(baby){
    pair(s=>{for(let i=-1;i<2;i++)chip(d,42*i+s*9*t,40-i*i*6,.56,flint,.3*i)});
    chip(d,0,0,1.83,'#a19687');chip(d,-12,0,1.16,'#c4bba3',-.37);
    pair(()=>fleck(glow,44,12,6));return;
  }
  pair(s=>{
    const x=42+t*12*s;
    cord(flint,slinger?15:27,0,21,-41,61,x,65);
    chip(d,x,61,slinger?.66:1.19,sand);
    for(let i=0;i<3;i++)hook(chalk,8,x+9,51+10*i,x+33,47+13*i,x+38,43+15*i);
    if(slinger)for(let j=0;j<2;j++)chip(d,7-j*61,89+9*t*(j?1:-1),.36, chalk,t*.43);
    else chip(d,-34,60,1.07,flint);
  });
  chip(d,-8,0,slinger?1.76:2.28,flint);
  if(!slinger)for(let j=-1;j<2;j++)chip(d,-26,j*29,1.24,j?sand:flint,.34*j);
  for(let j=-1;j<2;j++)spike(d,-24+Math.abs(j)*16,j*28,3.14-j*(slinger?.97:.64),slinger?.89:1.27);
  chip(d,26,0,1.14,sand);
  pair(()=>{e(coal,42,12,9,6,-.2);e(glow,46,12,4)});
  if(slinger){chip(d,10,74,.61,chalk,.42*t);ring('#eae3ce',2,9,74,27,21,t*.9,.1,4.5)}
  else l(coal,4,10,19,17,8,8,0,21,-6);
}
function ram(d:Brush){
  const {t,glow,pair,e,oval,p,l,cord,hook}=d;
  pair(s=>{
    for(const j of [-1,1]){
      cord(flint,16,j*31,34,j*49+t*s*j*9,66);
      chip(d,j*50+t*s*j*9,66,.51,coal);
    }
  });
  oval(flint,-15,0,78,59);
  for(let j=-2;j<1;j++){
    const x=25*j;
    p(sand,x-33,0,x-9,-49,x+12,-46,x-7,0,x+12,46,x-9,49);
    l(chalk,4,x-5,-43,x-31,0,x-4,44);
  }
  pair(()=>{
    cord('#b39a6f',23,53,27,28,92,-72,88,-101,44);
    hook(chalk,22,35,51,-27,113,-100,44+t*6);
    for(let j=0;j<4;j++)l('#826e52',4,15-j*18,60+j*4-j*j,21-j*18,77+j*4-j*j);
  });
  chip(d,55,0,1.34,'#8d8674');chip(d,91,0,.63,flint);
  pair(()=>{spike(d,52,21,-.36,.63);e(glow,77,18,7,4,-.3);e(coal,98,7,4)});
}
function lode(d:Brush){
  const {t,pair,oval,ring,l,cord,hook,fleck}=d;
  const iron='#606475';
  pair(s=>{
    for(let j=0;j<6;j++)ring(j%2?'#91929b':iron,6,24-j*15,33+35*Math.sin(j*.53)+t*13*s,12,8,j*.57);
  });
  chip(d,-6,0,1.85,iron);
  cord('#b9bec6',10,-7,0,-91,0);
  ring('#a1a8b8',7,-89,0,11);l('#cad0dc',9,-69,-29,-69,29);
  pair(()=>{hook('#a1a8b8',15,-31,0,-18,51,11,53);spike(d,7,49,-.67,.5,'#bec4cd')});
  oval('#9096a1',35,0,35,33);
  l(iron,9,41,-30,30,0,41,30);pair(()=>fleck('#cbfdff',59,12,6));
}
function grief(d:Brush,manifest:boolean){
  const {t,dark,pair,e,oval,ring,b,cord,hook,fleck,gem,halo}=d;
  const ash='#adb2cb',shadow='#39354c';
  if(!manifest){
    chip(d,-24,0,1.81,'#585b73');
    pair(()=>spike(d,-49,21,2.47,.66,ash));
    pair(()=>{spike(d,-20,30,.13,.95,ash);gem(frost,26,71+8*t,12,1.42)});
    ring(ash,6,19,0,63,48,t*.31);
    oval('#211f35',18,0,37,36);
    halo('#b8adff',26,0,63+8*t);fleck('#effaff',26,0,16);
  }else{
    pair(s=>{
      for(let j=0;j<3;j++)hook(j%2?ash:'#7d7998',27,12,8+j*9,-62,3+j*37,-122+17*j,18+j*30+t*14*s);
      cord(ash,11,13,29,17,71,57+t*s*16,79);
      for(let j=0;j<3;j++)hook('#e4eaf6',5,55+t*s*16,79,83,58+j*17,91,46+j*24);
    });
    ring(frost,4,23,0,64,55,t*.13,1.07,5.94);
    b(ash,-82,0,-8,-43,59,-51,69,16,16,53,-24,24);
    pair(()=>hook('#dfecf9',8,19,27,-6,20,-48,16));
    oval(shadow,32,0,40,35);
    b('#ece5d9',6,0,19,-31,49,-20,69,0,49,20,19,31);
    pair(()=>e(dark,29,11,10,5,.3));
    e(dark,52,0,11+t*4,8);halo('#c2d0ff',69,0,23);
    for(let j=0;j<2;j++)ring('#ddf4ff',3,57,0,29+j*15+t*6,35+j*9,0,-.93,.93);
  }
}
function spire(d:Brush){
  const {t,at,oval,b,l,hook,gaze}=d;
  for(let i=0;i<8;i++)at(-20,0,i*.785,()=>hook('#b76454',13,29,6,57,-28,77+9*t,4));
  b('#b96559',-80,-9,-39,-58,57,-45,103,-7,60,29,-36,61);
  l('#6a293a',6,-62,5,-2,-12,39,4,88,-6);
  for(const [x,y,r] of [[-43,-13,17],[-24,24,20],[2,-27,12],[26,15,17],[64,-4,19],[4,-3,8]]){
    oval('#913949',x,y,r+5);gaze(x,y,r,'#a83635');
  }
}
plate('shard_spire','Fixture','shard battery','charged quartz',25,crystal);
plate('basilisk','Beast','limestone basilisk','eight legs and a fixed gaze',21,basilisk);
plate('petrified_warden','Tree','petrified trunk','moss and branch hands',27,grove);
plate('karst_slinger','Construct','karst slinger','suspended rubble',19,d=>scree(d,0));
plate('scree_shambler','Construct','walking scree','basalt claws',31,d=>scree(d,1));
plate('scree_skitter','Construct','stone chip','scuttling gravel',11,d=>scree(d,2));
plate('sarsen_ram','Beast','living battering ram','horns sweeping over strata',38,ram);
plate('lode_thrall','Construct','ore thrall','iron anchor and chains',14,lode);
plate('grief_anchor','Fixture','haunting focus','a spirit in its socket',22,d=>grief(d,false));
plate('wailing_one','Spirit','mourning shroud','shattered ring and keening mask',26,d=>grief(d,true));
plate('spire_of_eyes','Mass','flesh obelisk','asymmetric retinas',28,spire);
