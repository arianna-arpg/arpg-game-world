import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Under } from './under.js';
import { Garden } from './garden.js';
import { Heights } from './heights.js';
import { Craft } from './craft.js';
import { Edges } from './edges.js';
import { Joinery } from './joinery.js';
import { Lapidary } from './lapidary.js';
import { Detail } from './motions.js';
import * as Relief from '../worldRelief';
// Crossings. Keep the same scale of grain, shadow and key line as the
// neighboring landscapes. Furniture faces the heading in the generator.
export const Cross=(()=>{
const {PI,sin,cos,min,max,abs,floor,hypot}=Math,T=2*PI;
const {rand,seed,noise,tone,mix}=Wild;
const set=s=>new Set(s.split(' '));
const terrain=set('water road mud bog chasm void_chasm');
const inherited=set('tree grass flowers cairn scree rock');
const kinds=new Set([...inherited,...terrain,...set('lantern_post broken_cart signpost garret_stair dust_sheet candelabra web door rubble light_shaft bone_pile ship_mast ship_rail cargo_stack stormglass_shard hearth_crystal kelp coral sea_rock crowd_row banner_post brazier light_spot ruin_obelisk descent_platform')]);
const palettes={
 crossroads:'566232 8eab52 ddda83 bc8f56 273e31 4d853e a3ca53 857a6c d85749',
 hold:'291d27 664132 b17b4e 5c3634 282632 5f4933 b58d58 6d6861 f1be7d',
 cabin:'281823 8c4838 c97e50 673331 251b27 6c6340 b88642 7a5f58 ffc768',
 overboard:'102646 1a5172 2a949a 2c5368 195158 48a584 beeb7b 456388 ff978d',
 townhouse:'3c2630 875339 ca8c53 763735 342330 845638 c08c54 856f63 fad277',
 sewerworks:'202936 45615a 99a075 564339 20302c 45664c 89a858 677572 b2dba9',
 shipdeck:'2f2d39 755647 ba8e65 423737 212b33 69765b 998758 647575 7addd1',
 sleepless_watch:'34364e 696579 b49a8f 634853 2d2440 706555 968665 6d6879 fca755',
 leviathan_trench:'101731 134862 299883 24525f 123754 27776a 85d589 425a76 f99386',
 grand_arena:'925832 ca935e f0cf83 ae673d 653531 b57042 fbecac 997861 e84437',
 arena_boss_ossuary:'302837 6a5960 a99b84 675250 312030 836856 af987c 79666b f2daaa',
 arena_boss_kiln:'301d29 713d38 b17047 942e26 521b1f 9d3e22 d5873c 815555 ff9142',
 arena_boss_sump:'122b31 3e6157 879751 384331 183432 485c36 a8bf64 5e7167 b7cc70',
 descent:'100e28 342c50 625285 392d55 171d31 3c2c55 474057 554b69 fde18b'
};
function atelier(c,id,phase,forms,D){
 const palette=palettes[id],fin=phase===3,hold=id==='hold',cabin=id==='cabin',deck=id==='shipdeck'||hold||cabin,house=id==='townhouse',sea=id==='leviathan_trench'||id==='overboard',ridge=id==='sleepless_watch',pit=id==='grand_arena',gate=id==='crossroads',drain=id==='sewerworks',voids=id==='descent',boss=id.startsWith('arena_boss');
 const [lo,mid,hi,bank,dusk,leaf,tip,stone,light]=palette.split(' ').map(v=>'#'+v);
 const wild=Wild.atelier(c,gate?'meadow':'highland',phase,forms,D,palette),P=wild.paint;
 const deep=Under.atelier(c,sea?'deepsea':'sunken_ruin',phase,forms,D);
 const {oval,dot,at,line,shape,finish,lance,wash,alpha,flake}=P;
 const craft=Craft.atelier(c,id,P,lo,mid,hi,stone),ink='#241d2b',edge='#ffdb8e',brass='#c47e3a',oak='#945637',pearl='#fff3cd';
 function grad(x,y,u,v,...fs){const f=c.createLinearGradient(x,y,u,v);fs.forEach((s,i)=>f.addColorStop(i/(fs.length-1),s));return f}
 function box(x,y,w,h,f,s=ink,r=1.5){shape([x,y,x+w,y,x+w,y+h,x,y+h],f,s,r)}
 function arc(x,y,u,v,X,Y,f,w){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,X,Y);finish(null,f,w)}
 function spar(x,y,X,Y,w,f=oak){
  line(ink,w+2,x,y,X,Y);line(f,w,x,y,X,Y);line(tone(f,.48),w*.22,x-w*.2,y-w*.22,X-w*.2,Y-w*.22)
 }
 function stud(x,y,r=1.38){dot(x,y,r,brass,ink,.83);dot(x-.18*r,y-.28*r,.39*r,edge)}
 function planks(b){
  // The ribs cross the ship athwart. Warm, narrower joists in the garret.
  const w=deck?23:19,h=deck?204:136;
  for(let i=floor(b.x/w)-1;i<(b.x+b.w)/w+1;i++)for(let j=floor(b.y/h)-2;j<(b.y+b.h)/h+1;j++){
   const x=i*w,y=(j+noise(5,i*13)*.93)*h,n=rand(seed(i,j)+431);
   const col=tone(mid,n()*.27-.12);
   box(x,y,w,h,col,lo,1.6);
   line(hi+'99',1.26,x+1,y+h-4,x+1,y+1,x+w-2,y+1);
   if(!fin)continue;
   for(let k=0;k<14;k++){
    const X=x+2+n()*(w-5),Y=y+3+n()*(h-42);
    arc(X,Y,X+3*n()-1,Y+17,X,Y+18+20*n(),k%3?lo+'64':hi+'96',.38+n()*.84)
   }
   if(n()<.4){
    const x0=x+w*.5,y0=y+n()*(h-30)+15;
    oval(x0,y0,3,8,lo+'77',hi+'7a',.78,.11);oval(x0,y0,1.5,5,lo+'bc')
   }
   for(const k of [4,w-5])dot(x+k,y+5,1.21,lo);
  }
  if(!fin)return;
  const n=rand(1323);
  for(let i=0;i<b.w*b.h/2810;i++){
   const x=b.x+n()*b.w,y=b.y+n()*b.h;
   wash(x,y,25+n()*37,60+n()*55,id==='shipdeck'&&i%3===0?'#5199995c':n()<.46?lo+'63':hi+'57');
   for(let j=0;j<11;j++)flake(x+28*n(),y+50*n(),1.6*n(),2.2*n(),j%3?lo+'8f':pearl+'85',n,0)
  }
  if(deck&&!cabin)for(let j=floor(b.y/172);j<=(b.y+b.h)/172;j++){
   const y=j*172+31;
   box(b.x,y,b.w,9,'#594340',ink,1.2);
   line('#b98a5d',1,b.x,y+2,b.x+b.w,y+2);
   for(let i=floor(b.x/w);i<(b.x+b.w)/w;i++)stud(i*w+6,y+4,1.55)
  }
 }
 function interior(b){
  if(hold)for(let j=floor(b.y/172);j<=(b.y+b.h)/172;j++){
   const y=j*172+31;
   box(b.x,y-16,b.w,44,grad(0,y-16,0,y+28,'#1b132100','#1d101ca4','#100d2000'),null);
   box(b.x,y-8,b.w,14,'#5b3b2f',ink,1.8);
   for(let i=floor(b.x/91);i<(b.x+b.w)/91;i++){box(i*91,y-9,13,17,'#484249');stud(i*91+6,y,2.23)}
  }
  if(cabin){
   const x=b.w<700?308:711;
   box(x-114,b.y,228,b.h,'#511f39','#302132',3);
   box(x-99,b.y,198,b.h,'#78233b','#bf8a54',2);
   for(const s of [-1,1]){
    for(let j=floor(b.y/35);j<(b.y+b.h)/35;j++){
     const u=x+s*87,y=j*35;
     shape([u,y,u+7,y+17,u,y+34,u-7,y+17],null,'#cf8b4f',1.8)
    }
    line(brass,2,x+76*s,b.y,x+76*s,b.y+b.h)
   }
   for(let j=floor(b.y/175);j<(b.y+b.h)/175;j++)at(x,j*175+43,0,()=>{
    oval(0,0,45,45,null,'#e294549a',2);
    for(let q=0;q<8;q++)at(0,0,q*PI/4,()=>shape([0,2,-8,17,0,q%2?32:58,8,17],'#a0443b','#cc844b',1.24))
   })
  }
 }
 function fightingFloor(b){
  const kiln=id.endsWith('kiln'),bone=id.endsWith('ossuary'),sump=id.endsWith('sump');
  if(!pit)craft.pave(b,light);
  const small=b.w<700;
  const x=small?308:540,y=small?205:540,z=small?1:2.45;
  const n=rand(seed(x,y)+(bone?1:kiln?2:3));
  at(x,y,0,()=>{
   c.scale(z,z);wash(0,0,230,228,hi+'50');
   // The sump drains along a square channel. Erosion gathers on the
   // downstream side of each grate instead of following a perfect circle.
   if(sump){
    for(const r of [133,142,163])box(-r,-r,2*r,2*r,null,r===142?'#183532ad':'#a29566ac',r===142?17:1.8);
    for(let i=0;i<4;i++)at(0,0,i*PI/2,()=>{
     for(let j=-14;j<=14;j++){
      const x=j*11,y=138+16*n();
      wash(x,y+9*n(),16+46*n(),12+n()*25,n()<.56?'#92ae465d':'#304924ab',.4*n());
      for(let l=0;l<7;l++)flake(x+n()*15,y+n()*32-15,4*n(),2.5,n()<.5?'#8cb758a8':'#232e26b0',n,n()*PI);
      if(j%3===0)line(lo,1.2,x,155,x+4,159,x+1,166)
     }
     for(let x of [-86,0,86])at(x,144,0,()=>{
      oval(0,0,17,17,'#132b2a','#96825b',2.7);
      oval(0,0,14,14,null,'#3e584c',1.5);
      for(let i=-2;i<=2;i++){
       line('#58695c',3,i*5,13-abs(i*2),i*5,-13+abs(i*2));
       line('#9a9a69',1,i*5-1,13-abs(i*2),i*5-1,-13+abs(i*2))
      }
      for(let j=0;j<4;j++)dot(n()*22-11,n()*12-11,n()*2,'#b6ca73bc')
     })
    })
   }else{
   for(const r of [124,175]){
    oval(0,0,r,r,null,lo+'ce',r===124?4:2);
    oval(0,0,r-2,r-2,null,hi+'e0',1)
   }
   for(let j=0;j<36;j++)at(0,0,T*j/36,()=>{
    shape([-12,131,-14,168,14,168,11,131],tone(mid,n()*.26-.17)+'d0',lo+'db',1.1);
    line(hi+'c6',1,-11,133,-13,167,12,167);
    if(kiln){
     if(j%3===0){
      wash(0,152,26,35,'#ff561574');
      for(let i=-1;i<=1;i++)line('#351d2c',4,i*6,141,i*6,158);
      for(let i=-1;i<=1;i++)line('#ffae52',1.6,i*6-1,142,i*6,157)
     }else if(n()<.52)line('#f96b32b5',1,2,131,0,146,5,149,-2,164)
    }else if(bone)alpha(.55,()=>{
     if(j%3===0)craft.skull(0,149,9,PI);
     else for(let i=-1;i<=1;i++)craft.shaft(i*6,148,13,1.57+.12*i,.57)
    });
    for(let k=0;k<18;k++)flake((n()-.5)*32,113+n()*76,3*n(),1.45,n()<.62?lo+'98':hi+'a2',n,n()*PI)
   });
   }
   if(kiln)for(let i=0;i<12;i++)at(0,0,i*PI/6,()=>{
    const len=n()*59+18;
    for(let j=0;j<len;j+=7){
     const x=sin(j*.35+i)*3;
     line('#30172490',3,x,125-j,sin((j+7)*.35+i)*3,118-j);
     if(j<len*.54)line('#fd974778',1,x,125-j,sin((j+7)*.35+i)*3,118-j);
     wash(x,125-j,9,14,'#ea602427')
    }
   });
   for(let j=0;j<27;j++){
    const a=n()*T,r=12+99*n();
    at(r*cos(a),r*sin(a),a+n()*2,()=>{
     const f=j%3?lo+'7e':hi+'8a';
     const l=3+n()*9;
     for(let k=0;k<1+n()*2;k++)line(f,.34+n()*.48,k*3,2,k*3-3,-3,k*3-2,-l-k*2)
    })
   }
  })
 }
 function under(b,ds,detailOnly=false){
  if(sea){
   deep.under(b,ds);
   if(fin){
    const n=rand(913);wash(b.x+b.w*.35,b.y+b.h*.5,b.w*.36,b.h,'#101334bb',-.26);
    for(let i=0;i<b.w*b.h/11400;i++){
     const x=b.x+b.w*n(),y=b.y+b.h*n();
     for(let j=0;j<6;j++)oval(x+5*sin(j)+n()*9,y-j*5,.8+n()*1.33,1.55,'#92fff05f')
    }
   }
   return
  }
  if(voids){if(!detailOnly)Edges.hollow(c,b,id,phase);for(const d of ds)if(d.kind==='void_chasm')Edges.rip(c,d.pos.x,d.pos.y,d.radius,phase);return}
  if(house||deck){planks(b);if(fin)interior(b)}
  else{
   wild.under(b,ds.filter(d=>!terrain.has(d.kind)));
   if(fin&&drain){
    craft.pave(b,light);
    for(let i=Math.floor(b.x/104)-1;i<(b.x+b.w)/104+1;i++)for(let j=Math.floor(b.y/81)-1;j<(b.y+b.h)/81+1;j++){
     const n=rand(seed(i,j)+311),x=i*104+n()*75,y=j*81+n()*56;
     wash(x,y,118,73,n()<.54?'#677531a6':'#2b351e85',-.32);
     if(n()<.48)for(let k=0;k<12;k++){
      const u=x+(n()-.5)*86,v=y+(n()-.5)*49;
      wash(u,v,15,8,'#414b2689',-.23)
     }
    }
   }
   if(fin&&boss)fightingFloor(b);
   if(fin&&pit){
    const n=rand(619);
    for(let j=0;j<b.w*b.h/3600;j++){
     const x=b.x+b.w*n(),y=b.y+b.h*n();
     wash(x,y,89,58,j%3?'#e2b35b8a':'#b9743f91',n());
     at(x,y,n()*.77-.38,()=>{
      for(let i=0;i<2+n()*4;i++)arc(5*i,0,-2+i*4,5,4*i,5+n()*6,i%2?'#ffe49b6a':'#90513452',1.05)
     })
    }
   }
   if(drain&&fin&&b.w>260){
    for(const d of ds)if(d.kind==='mud'||d.kind==='bog'){
     const {x,y}=d.pos,n=rand(seed(x,y)+715),r=d.radius;
     for(let k=0;k<27;k++){
      const u=x+(n()-.5)*r*1.5,v=y+(n()-.5)*r*1.26;
      wash(u,v,r*(.44+n()*.66),r*.62,k%3?'#45382551':'#79763186',n());
      if(k%2)oval(u,v,2+n()*6,1+n()*2,'#9b934363')
     }
    }
   }else deep.deposits(b,ds.filter(d=>/^(mud|bog|water)$/.test(d.kind)));
   if(gate)P.flows(b,ds.filter(d=>d.kind==='road'),'road');

   if(fin&&ridge)for(const d of ds)if(/shard|crystal/.test(d.kind))wash(d.pos.x,d.pos.y,d.radius*2.5,d.radius*1.6,d.kind==='hearth_crystal'?'#fc8c3985':'#94ecba52')
  }
 }
 function compass(k,n,d){
  if(k==='signpost'){
   spar(-1,16,0,-46,7);oval(0,-46,4.2,2.5,edge,ink,1);
   for(const j of [-1,1])at(0,-22+j*8,j*.12,()=>{
    c.scale(j,1);
    shape([-13,-7,21,-7,30,0,21,7,-13,7],grad(0,-7,0,7,edge,oak),ink,1.65);
    line(edge,1.32,-12,-6,20,-6,27,-1);
    stud(-4,0);line(ink,1.3,6,0,18,0);
    line(ink,1.32,16,-3,20,0,16,3)
   });
   if(fin){
    // A tied wayfarer's favor, clear of both carved arrows.
    shape([-5,4,5,4,8,12,16,18,9,18,8,24,2,18,-2,8], '#24747a',ink,1.32);
    line('#8adacc',1.35,4,7,6,13,11,17);
    box(-5,3,10,5,'#53b8aa',ink,1.12);dot(3,6,2.86,'#82dfcc',ink,.94)
   }
  }else if(k==='broken_cart'){
   c.rotate((d.rot||0)%PI-.5);
   for(let i of [-1,1])spar(i*12,0,i*15,36-i*4,3);
   for(let i=-2;i<=2;i++)box(i*7-3,-21,7,31+n()*8,i%2?oak:'#bf8751');
   for(let j of [-1,1]){
    spar(-17,j*14,17,j*14,3);spar(j*18,-24,j*18,19,4);
    at(j===1?29:-22,j===1?13:-4,j===1?.61:0,()=>{
     if(j===-1)c.scale(.4,1);
     for(let i=0;i<4;i++)spar(13*cos(i*PI/4),13*sin(i*PI/4),-13*cos(i*PI/4),-13*sin(i*PI/4),1.55);
     oval(0,0,13,13,null,ink,5);oval(0,0,13,13,null,'#c48651',2.5);stud(0,0,3.6)
    })
   }
   if(fin){spar(-15,-10,9,-23,4);shape([8,3,14,-7,11,2,18,-2,12,15,7,18],ink);line(ink,2,-14,-6,1,-1,-1,3,11,4)}
  }else if(k==='garret_stair'){
   box(-25,-38,50,66,lo,ink,3);
   for(let i=0;i<8;i++){
    const y=-35+i*8;
    box(-21,y,42,8,tone(oak,.26-i*.07),ink,1.1);
    box(-11,y,22,8,i%2?'#486273':'#405964',ink,.7);
    line('#efbd67',.9,-19,y+7,19,y+7);
    if(fin)for(let j of [-1,1])line(edge,1.2,j*9,y,j*9,y+7)
   }
   for(let j of [-1,1]){spar(24*j,-38,24*j,24,5);stud(24*j,24,4);stud(24*j,-38,4)}
  }else if(k==='light_shaft'){
   wash(0,0,54,48,'#b2ebcf8a');
   at(0,0,.48,()=>{
    c.save();c.beginPath();c.ellipse(0,0,32,20,0,0,T);c.clip();
    for(let j=-3;j<=3;j++)box(j*9-3,-21,6,42,'#e2ffe272',null);
    c.restore();
    if(fin){
     const ray=grad(0,-85,0,18,'#c4fff000','#8afff01b','#c3ffec6a');
     shape([-21,-85,17,-85,31,2,0,13,-33,1],ray);
     for(let i=0;i<34;i++)dot(n()*46-23,n()*65-47,n()+.4,pearl)
    }
   })
  }else if(k==='ship_mast'&&(hold||cabin)){
   oval(2,4,31,28,ink);
   for(let j=0;j<6;j++)at(0,0,T*j/6,()=>{box(-7,11,14,19,'#80452f');stud(0,25,2)});
   oval(0,0,20,20,'#a06a46',ink,2);
   for(let j=0;j<4;j++)oval(0,-1,17-j*4,16-j*4,null,j===0?'#5e3830':'#83503c',1.3);
   if(fin){arc(-21,5,-1,33,20,5,'#deb779',2.8);arc(-20,8,-2,36,20,8,'#a8865a',2.5)}
  }else if(k==='ship_mast'){
   oval(0,3,30,22,'#613a32',ink,2);
   for(let j=0;j<8;j++)at(0,2,T*j/8,()=>{box(-4,6,8,19,'#825340');stud(0,20)});
   for(let j of [-1,1])arc(0,-43,j*24,-4,j*42,17,ink,2.7);
   box(-10,-62,20,66,grad(-10,0,10,0,'#cd9764',oak,'#552f2c'),ink,2);
   for(let y of [-59,-14,0]){box(-11,y,22,5,'#40515c');line(edge,1,-9,y+1,9,y+1)}
   spar(-44,-42,44,-42,5);
   for(let j of [-1,1])at(j*4,-41,0,()=>{
    c.scale(j,1);
    shape([0,0,35,-1,32,9,23,12,14,10,8,15,2,12],grad(0,0,0,14,'#f7e7bf','#7fada7','#405a67'),ink,1.4);
    for(const i of [6,20,31])line(ink,1.7,i,-2,i-2,i===6?14:10);
    if(fin)arc(2,0,12,14,26,1,'#fff0bc',1.3)
   });
   if(fin){
    wash(4,-62,35,33,'#48f8ef64');
    shape([0,-65,14,-70,30,-65,20,-58,24,-52,10,-56,0,-51],'#33717a',ink,1.55);
    line('#9fffea',1.7,1,-65,14,-69,27,-65)
   }
  }else if(k==='ship_rail'&&(hold||cabin)){
   c.rotate(d.rot||0);spar(-39,0,39,0,12,'#574034');box(-8,-13,16,26,'#765133');stud(0,0,3.84);
   if(fin){wash(0,0,74,67,cabin?'#ffbb499c':'#ed954889');oval(0,0,7,7,'#ffce59',ink,1.54);dot(0,0,3,pearl)}
  }else if(k==='ship_rail'){
   c.rotate(d.rot||0);
   for(let i of [-1,0,1]){box(i*53-7,-12,14,24,'#573e36');stud(i*53,8,2)}
   spar(-63,1,63,1,9);
   for(let i of [-1,0,1]){box(i*53-6,-7,12,12,'#677274');stud(i*53,-1,2.5)}
  }else if(k==='cargo_stack'){
   for(const [x,y,a] of [[-15,-11,-.08],[15,-16,.08],[7,11,-.02]])at(x,y,a,()=>{
    box(-14,-12,28,29,'#593431');
    for(let j=-1;j<3;j++)box(j*7-7,-15,7,26,j%2?oak:'#bc814f',ink,.83);
    for(let s of [-1,1])spar(-14,12*s-2,14,12*s-2,3.2);
    if(fin)for(let s of [-1,1])line('#efd393',1.97,12*s,-15,-12*s,12)
   });
   oval(-19,15,13,14,'#493437',ink,2);oval(-19,9,13,12,oak,ink,2);oval(-19,9,11,10,'#b68451','#57616a',2);
   for(let i of [-1,0,1])line('#6c4030',1.3,-27,9+i*5,-11,9+i*5);stud(-14,5,1.7)
  }else if(k==='crowd_row'){
   c.rotate((d.rot??PI/2)-PI/2);
   for(let i=-1;i<=1;i+=2){
    box(-37,i*10-5,74,12,'#714535');
    for(let j=0;j<5;j++){
     const x=j*14-28+i*1.5,y=i*10-n()*2;
     const skin=['#d8935e','#96543f','#ffd8a2'][floor(n()*3)];
     const tunic=['#368687','#a53133','#463451','#ecb655','#8c4960'][floor(n()*5)];
     oval(x,y+2,7,5,tunic,ink,1.3);
     if(fin&&n()>.5)for(let j of [-1,1]){line(ink,4,x+5*j,y,x+8*j,y+7);line(skin,2,x+5*j,y,x+8*j,y+7)}
     dot(x,y,4.9,skin,ink,1.13);oval(x,y-2,5,3.7,j%2?ink:'#683d30');
     if(fin)for(let j of [-1,1])dot(x+j*2,y+2,.74,ink)
    }
   }
  }else if(k==='banner_post'){
   oval(0,10,16,10,stone,ink,2);
   spar(0,12,0,-66,6);spar(-21,-55,21,-55,3);
   shape([-16,-54,16,-54,16,-13,1,-3,-16,-12],grad(-16,0,16,0,'#c73e32','#83243a','#d75b42'),ink,2);
   line(edge,1.66,-13,-52,-13,-15,0,-7,13,-15,13,-52);
   if(fin){
    shape([0,-45,9,-33,0,-19,-9,-33],edge,ink,1.1);dot(0,-33,4,'#9b3137');stud(0,-66,4)
   }
  }else if(k==='light_spot'){
   wash(0,0,56,52,'#ffbd48a0');
   for(let j of [-1,1,0])at(0,7,j*.75,()=>{
    const h=j===0?42:29;
    shape([0,4,-9,-14,0,-h,9,-14],grad(0,-h,0,3,pearl,'#ffce5b','#c56926'),ink,1.4);
    shape([0,-h,0,-5,-7,-15],pearl)
   });
   if(fin)for(let i=0;i<14;i++)dot(66*n()-33,65*n()-44,n()*1.62+.36,edge)
  }else if(k==='descent_platform'){
   oval(0,0,34,34,'#504561',ink,2.3);
   for(let r of [30,21,10])oval(0,0,r,r,null,edge,1.5);
   for(let i=0;i<8;i++)at(0,0,i*PI/4,()=>{line(lo,3,0,12,0,32);stud(0,26,2.5)});
   if(fin)wash(0,0,46,46,'#ffd67578')
  }else if(k==='ruin_obelisk'){
   for(let i=0;i<3;i++)box(-24+i*4,6-i*8,48-i*8,9,i%2?mid:stone);
   shape([-16,0,-11,-47,0,-62,11,-47,16,0],grad(-16,0,16,0,hi,mid,lo),ink,1.9);
   line('#ac8cd1',1.6,-14,-1,-9,-46,0,-60);
   if(fin){
    line(ink,3,-12,-24,1,-31,2,-25,12,-30);
    line(edge,1.45,-5,-38,1,-46,6,-38,0,-33,-5,-38);wash(0,-38,16,18,'#ffdc7461')
   }
  }else throw Error('Missing crossing '+k)
 }
 function bottom(ds,pos){
  if(sea){
   if(!fin){deep.bottom(ds,pos);return}
   deep.bottom(ds.filter(d=>!['bone_pile','coral','kelp'].includes(d.kind)),pos);
   for(const d of ds)if(['bone_pile','coral','kelp'].includes(d.kind)){
    const {x,y}=d.pos,s=d.radius/32;
    const sheet=document.createElement('canvas');sheet.width=192;sheet.height=224;
    const g=sheet.getContext('2d');g.translate(96,144);g.scale(2/s,2/s);g.translate(-x,-y);
    Under.atelier(g,'deepsea',3,forms,D).bottom([d],pos);
    const water=new Path2D();water.rect(x-50*s,y-74*s,s*100,s*116);
    Detail.immerse(c,sheet,water,x,y,s,-73,x*.78,.53)
   }
   return
  }
  if(fin)ds=craft.paint(ds);
  const natural=ds.filter(d=>inherited.has(d.kind));
  wild.bottom(natural);
  for(const d of ds){
   const {kind:k,radius:r,pos:{x,y}}=d;
   if(terrain.has(k)||inherited.has(k))continue;
   if(fin&&false&&(k==='ship_mast'&&!hold&&!cabin||k==='banner_post'&&pit)){
    const small=r===32;
    Relief.highWork(c,{...d,kind:k==='ship_mast'?k:'arena_standard',radius:k==='ship_mast'?(small?14:22):(small?8:13),pos:{x,y:y+(small?20:0)}},'all');continue
   }
   if(false&&(k==='ship_mast'||k==='banner_post')){Relief.highWork(c,{...d,kind:k==='ship_mast'?k:'arena_standard'},'base');continue}
   if(Craft.own.has(k)){craft.piece(d);continue}
   if(k==='web'){deep.bottom([d],pos);continue}
   if(/dust_sheet|candelabra|lantern_post/.test(k)){Garden.atelier(c,'gloam_manor',phase,forms,D).bottom([d],pos);continue}
   if(/stormglass_shard|hearth_crystal/.test(k)){Heights.atelier(c,'pinnacle',phase,forms,D).bottom([d],pos);continue}
   at(x,y,0,()=>{
    c.scale(r/32,r/32);
    if(k!=='light_shaft'&&k!=='light_spot')wash(6,7,43,27,ink+'bd',-.3);
    if(fin&&['signpost','broken_cart','banner_post','ruin_obelisk'].includes(k))Patina.foot(c,k,k==='ruin_obelisk'?'crypt':'earth',0,9,28);
    if(!(fin&&(Lapidary?.paint(c,k,0,d)||Joinery?.paint(c,k,0,d))))compass(k,rand(seed(x,y)),d)
   })
  }
 }
 function upperArt(ds,pos){
  if(sea)deep.upperArt(ds,pos);
  else wild.upperArt(ds.filter(d=>inherited.has(d.kind)),pos)
 }
 return {under,bottom,upperArt}
}
return {atelier,kinds,terrain}
})();
