import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Sun } from './sun.js';
import { Craft } from './craft.js';
import { Edges } from './edges.js';
import { Works } from './works.js';
import { Joinery } from './joinery.js';
import { Lapidary } from './lapidary.js';
import { Forge31 } from './forge31.js';
import * as Chimes from './materials';
import * as Bodies from '../../fieldbook/art';
import * as Forms from '../../../engine/rockForms';
// All subjects share world scale. A rider, a false caravan and a dead coach
// use the same body art as the Creature Fieldbook, never a side-on emblem.
export const March=(()=>{
const ids=new Set(["battle_standard","shield_rack","war_drum","palisade_spikes","sparring_dummy","merc_banner","masque_banner","munition_cache","kennel_hut","feeding_trough","tether_post","pelt_rack","whelping_den","spring_pool","votive_basin","offering_urns","dry_runnel","still_effigy","slumped_shell","colossus_head","rune_capacitor","crevice_shaft","forgotten_crypt_gate","plague_cart","field_wain"]);
const breeze=new Set(['merc_banner','masque_banner','battle_standard','spring_pool','feeding_trough','rune_capacitor']);
const {PI,cos,sin,abs,round,max,min}=Math,T=PI*2,ink='#251b27',dark='#191622',shadow='#24162870',sun='#ffe2a4',bone='#f6e1b6',edge='#d09051',red='#aa3934',gold='#e8a946',green='#6dcac1';
function body(g,id,r,pose=0){
 const a=Bodies;
 if(!a?.fieldDesign(id))throw Error('No field painting for '+id);
 a.paintFieldFrame(g,{id,pose},r)
}
function cast(g,id,r){
 const look=Chimes.moltLooks[id];
 g.save();g.globalAlpha*=.91;
 g.filter='sepia(.82) saturate(.86) brightness(1.12)';
 body(g,look,r);g.restore();g.save();g.translate(-r*.17,0);Chimes.castSeam(g,r*.62);g.restore()
}
function caravan(g,r,desert){
 body(g,'caravan_cart',r);
 if(desert)Chimes.sunFly(g,r)
}
function borrow(g,id,n,phase,t,d){
 const {oval,at,line,box,dot,flake,wash}=Edges.tools(g),fine=phase===3;
 if(Chimes.moltLooks[id]){
  wash(4,7,57,38,'#23142890');
  at(0,0,d?.rot??-.35,()=>{
   const r=id==='molt_husk'?32:38;
   if(!fine)body(g,Chimes.moltLooks[id],r);else cast(g,id,r)
  });return
 }
 if(id==='coach_wreck'){
  wash(-4,8,70,45,'#170f22ae');
  for(let j=0;j<28;j++){
   const a=n()*T,x=55*cos(a),y=32*sin(a);
   flake(x,y,2+n()*5,2+n()*2,j%2?'#614331':'#372b34',n,a)
  }
  at(-9,1,-.32,()=>{
   // Break away the front axle, exposing a cross rail and a sprung drawbar.
   g.save();g.beginPath();g.moveTo(-70,-60);g.lineTo(63,-60);g.lineTo(59,0);
   g.lineTo(32,4);g.lineTo(15,15);g.lineTo(24,19);g.lineTo(10,23);g.lineTo(3,64);g.lineTo(-70,64);g.clip();
   body(g,'gloom_coach',36);g.restore();
   line(ink,7,14,15,40,27,53,24);line('#875137',3,14,14,40,26,51,23);
   if(fine){line(edge,1.3,13,12,40,24);line(dark,3,-33,-13,-17,-2,-18,5,-4,10);line('#bb8e6b',1,-33,-11,-18,-1,-19,6,-5,11)}
  });
  at(48,22,.28,()=>{
   g.scale(1,.84);oval(3,4,18,17,shadow);
   for(let j=0;j<7;j++)at(0,0,j*T/8,()=>{line(ink,4,0,0,16,0);line('#af7044',1.4,0,0,16,0)});
   dot(0,0,16,null,ink,6);dot(0,0,16,null,'#92664a',2.8);dot(0,0,4,gold,ink,2)
  });return
 }
 const kind=id,seed=d?.layout??285;
 const pieces=Chimes.miragePieces({kind,pos:{x:0,y:0},radius:51},d?.pos?Chimes.mirageSeed(d):seed);
 if(id==='mirage_oasis'){
  const art=Sun.atelier(g,'desert',phase,Forms,{});
  // Exactly the same merged water field and canopy pass as the Sunlands.
  const water=pieces.filter(o=>o.kind==='water'),trees=pieces.filter(o=>o.kind==='palm');
  const b={x:-100,y:-85,w:200,h:170};
  for(const o of trees)wash(o.pos.x+4,o.pos.y+6,o.radius*1.8,o.radius*1.7,'#40293285');
  art.bed(b,water,'water');art.bottom(trees);art.upperArt(trees);return
 }
 for(const p of pieces)at(p.pos.x,p.pos.y,0,()=>{
  const z=p.radius;
  if(!fine||p.kind==='caravan_cart')oval(2,4,z*1.04,z*.76,shadow);
  if(p.kind==='caravan_cart'){g.rotate(p.rot);caravan(g,z,fine)}
  else if(p.kind==='gate_pylon'||p.kind==='toll_arch'){
   if(p.kind==='gate_pylon')return;
   g.scale(z/39,z/39);Works.draw(g,'toll_arch',0,0,phase)
  }else{
   const k=z/(p.kind==='palisade_spikes'?55:44);g.scale(k,k);
   draw(g,p.kind,phase,t,p)
  }
 })
}
const heads=[
 ['Gatekeeper',0,.38,-2.28,.41,87],['Ibis',1,.46,.05,-.27,51],['Mourner',2,.43,2.65,.28,121],
 ['Lion',3,.36,-1.29,-.36,321],['Ivy',0,.71,-.53,-.5,103],['Fern',2,.82,2.83,.38,284],
 ['Lost ibis',1,1,-2.12,.36,112],['Lost lion',3,1,.12,-.54,21]
];
const courses=[
 ['Bend',[[-52,0],[-19,-9],[17,-4],[51,10]]],
 ['Fork',[[-59,17],[-26,9],[8,2],[44,11],[23,-31]]],
 ['Broken',[[-65,10],[-31,0],[37,-6],[65,7]]],
 ['Turn',[[-57,3],[-34,-21],[1,-26],[30,-7],[33,25]]],
 ['Remnant',[[0,0]]]
];
function channel(g,group,phase){
 Chimes.paintRunnels(g,group,'#908378',phase===3)
}
function shaft(g,d,phase,zone){
 const kit=Wild.atelier(g,['highland','overpass'].includes(zone)?'highland':'foothills',phase).paint;
 const tint=zone==='highland'?'#85838a':zone==='overpass'?'#8d8980':'#8e8573';
 Chimes.paintCrevice(g,d,(x,y,r,c,n)=>kit.facet(x,y,r,n,c),tint,phase===3)
}
function draw(g,id,phase,t=0,d=null){
 if(phase===3&&Forge31?.paint(g,id,t,d))return;
 if(phase===3&&Lapidary?.paint(g,id,t,d))return;
 if(phase===3&&Joinery?.paint(g,id,t,d))return;
 const {oval,at,box,dot,arc,line,grad,wash,alpha,shape,flake,facet}=Edges.tools(g);
 const fine=phase===3,n=Wild.rand(d?Wild.seed(d.pos.x,d.pos.y):1898);
 g.lineJoin=g.lineCap='round';
 const wood=grad(-43,-30,44,28,'#ce8d49','#95522d','#59312b'),metal=grad(-22,-29,28,25,'#b5c0be','#657079','#383440'),stone=grad(-38,-24,30,28,'#d7c3a0','#968372','#594d51'),reed=grad(-33,-26,28,30,'#f9d477','#c3883f','#78422c');
 function path(s,f,b=ink,w=1.9){const a=new Path2D(s);if(f){g.fillStyle=f;g.fill(a)}if(b){g.lineWidth=w;g.strokeStyle=b;g.stroke(a)}}
 function pair(fn){for(const s of [-1,1])at(0,0,0,()=>{g.scale(s,1);fn(s)})}
 function pin(x,y,r=2){dot(x,y,r,gold,ink,1.25);dot(x-.5,y-.7,r*.4,sun)}
 function plank(x,y,w,h,f=wood){
  box(x,y,w,h,f,ink,1.8);
  if(!fine)return;
  line('#ffdd8c8c',1.3,x+1,y+h-1,x+1,y+1,x+w-1,y+1);
  if(w>h)for(let j=0;j<3;j++){const a=x+3+n()*w*.44,b=y+2+n()*(h-5);arc(a,b,a+w*.18,b+2,a+w*.43,b,'#43242394',1)}
  else line('#351e1f88',1,x+w*.63,y+3,x+w*.56,y+h-2)
 }
 function dust(x,y,w,h,m=35,pal=['#836046','#957553','#b89966']){
  for(let j=0;j<m;j++){const a=n()*T,l=Math.sqrt(n());flake(x+w*l*cos(a),y+h*l*sin(a),1+4*n(),1+n()*2,pal[j%pal.length],n,a)}
 }
 function ground(r=44,h=29){wash(4,7,r*1.56,h*1.65,'#1b112999');oval(3,6,r,h,shadow)}
 function hoop(x,y,r,h,col,w=2){oval(x,y,r,h,null,col,w)}
 if(id.endsWith('_banner')||id==='battle_standard'){
  const silk=id==='masque_banner',oath=id==='merc_banner',tone=silk?'#53265a':oath?'#b87228':'#962638',tint=silk?'#ce7291':oath?'#f2c968':'#e56945';
  const k=4*sin(t*3.4),v=5*cos(t*2.8);
  if(fine){
   Patina.foot(g,id,'yard',-15,34,24);
   plank(-21,22,18,24,wood);
   pair(()=>{line(ink,3.1,-3,-25,27,39);line('#c58a50',1.56,-3,-25,27,39);pin(27,39,2.2)})
  }
  oval(-10,41,30,8,shadow);plank(-19,-49,7,98);
  dust(-13,41,23,8,11);plank(-48,-42,84,6);
  shape([-21,-46,-15,-57,-10,-46,-15,-41],metal,ink,1.8);
  at(-6,-35,0,()=>{
   const s='M-31 0 H34 L'+(37+k)+' 70 L21 56 L'+(4+k)+' '+(80+v)+' L-4 51 L'+(-29+v)+' 69Z';
   path(s,grad(-29,0,36,0,tone,tint,tone,tone,tint,tone));
   if(fine){line(sun,1.6,-27,4,30,4,33+k,59);line(sun,1.6,-27,6,-25+v,57);for(let j=0;j<4;j++)box(-30+j*19,-9,6,12,'#ba8651',ink,1)}
   if(fine){
    for(const i of [-24,-9,9,24]){
     const bottom=Math.abs(i)>20?48:43;
     line('#2f151e55',1.1,i,8,i+v*.42,24,i+k*.42,bottom);
     line('#ffe7ac66',.91,i-2,9,i-1+v*.42,25,i-2+k*.42,bottom);
    }
    for(let i=-25;i<27;i+=6)line(sun,1,i,7,i+2.5,7)
   }
   if(silk){
    path('M-20 14 Q-3 19 1 9 Q11 18 22 14 L18 34 L4 52 L-10 45 L-18 32Z',bone);
    pair(()=>{oval(9,26,6,3.6,dark,null,0,-.42);dot(24,41,3,green,ink,1.2);line(gold,1,24,4,24,38)});
    arc(-3,40,0,44,5,39,ink,1.5)
   }else if(oath){
    pair(()=>at(0,31,.7,()=>{shape([-3,-22,0,-27,3,-22,2,16,-2,16],metal,ink,1);line(ink,4,-7,16,7,16);line(gold,3,0,16,0,23)}));pin(0,28,7)
   }else{
    for(let j of [0,13])shape([-20,14+j,1,25+j,22,14+j,22,23+j,1,35+j,-20,23+j],sun,'#722333',1);
    pin(1,15,4)
   }
  });return
 }
 if(id==='palisade_spikes'){
  if(fine)Patina.foot(g,id,'yard',0,21,51);
  ground(55,26);
  for(let j=-4;j<=4;j++)at(j*12,0,.11*n()-.05,()=>{
   const y=-28-n()*14;
   plank(-6,y+9,12,30-y);
   shape([-6,y+9,0,y-6,6,y+10],reed,ink,1.5);line(sun,1,-3,y+7,0,y)
  });
  for(let y of [-7,17]){plank(-58,y,116,8);for(let j=-2;j<=2;j++){line('#4c241b',4,j*25-4,y-1,j*25+4,y+9);line(sun,1.7,j*25-4,y-1,j*25+4,y+9)}}
  return
 }
 if(id==='shield_rack'){
  if(fine)Patina.foot(g,id,'yard',0,24,51);
  ground(58,25);pair(()=>plank(36,-30,10,67));plank(-57,-23,114,13);plank(-55,15,110,10);
  for(const j of [-1,1,0])at(j*38,j===0?4:-4,j*.19,()=>{
   dot(0,0,24,metal,ink,2);dot(0,0,20,j===0?red:wood,ink,1.4);
   if(fine){for(let k=-2;k<=2;k++){const y=Math.sqrt(390-49*k*k);line('#4420239f',1.1,k*7,-y,k*7,y)}
    for(let k=0;k<8;k++)pin(cos(k*PI/4)*22,sin(k*PI/4)*22,1.3)}
   shape([-14,-9,0,-17,14,-9,0,-12],bone);dot(0,0,9,metal,ink,1.5);pin(0,0,3.7)
  });return
 }
 if(id==='war_drum'){
  ground(39,33);
  path('M-37 -9 L-31 31 Q-2 51 31 31 L37 -9Z',wood);
  for(let j=0;j<9;j++)line(j%2?sun:edge,2,-30+6*j,4,-27+6*j,36-abs(4-j),-24+6*j,3);
  oval(0,-9,39,30,red,ink,2.7);oval(0,-10,34,25,bone,ink,1.5);hoop(0,-10,26,18,'#99402a',3);
  if(fine){for(let i=0;i<15;i++)pin(36*cos(i*T/15),-9+27*sin(i*T/15),1.6);
   for(let i=0;i<2;i++){line(ink,5,-12+i*15,-15+i*13,44,6+i*20);line(edge,2,-12+i*15,-15+i*13,44,6+i*20);dot(-12+i*15,-15+i*13,6,wood,ink,1.5)}}
  return
 }
 if(id==='sparring_dummy'||id==='still_effigy'||id==='slumped_shell'){
  const shell=id==='slumped_shell',woven=id==='still_effigy';
  oval(0,35,43,10,shadow);dust(0,36,46,12,20);
  if(shell){
   pair(()=>{oval(17,20,12,17,metal,ink,2,.35);oval(25,32,8,6,metal,ink,2,.4);oval(25,-3,15,12,metal,ink,2,.45)});
   path('M-27 -9 L-21 21 Q-9 32 16 26 L29 -11Z',metal);line('#272337',3,-20,16,5,21,20,14);
   if(fine){
    for(const k of [-1,1]){
     arc(14*k,-9,28*k,-11,34*k,-5,'#cab995',1.8);
     line('#ce9949',1.55,13*k,14,7*k,15,3*k,22);
     line('#24212c',1.55,18*k,27,20*k,36);
     for(let j=0;j<3;j++)line('#241d28',1,23*k+j*2*k,32,25*k+j*2*k,36);
    }
   }
   at(5,-10,.33,()=>{path('M-16 -3 Q-10 -34 13 -17 L18 4 L2 19 L-14 10Z',metal);
    path('M-15 -3 L1 1 L16 -4 L14 3 L0 9 L-13 3Z',dark);if(fine){line('#c28e4e',2,1,-15,1,16);line('#c8c6a9',1.5,-13,-6,-9,-15,-2,-18);for(let i=0;i<3;i++)line(ink,1.15,-10+3*i,7,-9+3*i,10)}});
  }else{
   plank(-5,-37,10,86);
   if(woven&&fine){
    pair(()=>{
     line(ink,8,6,-11,30,-7,43,-25,52,-28);
     line('#64432d',5,6,-11,30,-7,43,-25,52,-28);
     line('#bb8847',1.5,11,-13,29,-10,41,-26);
     line(ink,3,39,-19,37,-31,34,-34);
     line('#d3985b',2,27,-15,31,-7,34,-15);
     for(let i=0;i<3;i++)line(i%2?'#bf8945':'#694332',1.8,30+i*3,-10-i*3,26+i*5,4+n()*17)
    });
   }else plank(-47,-17,94,9);
   for(let j=0;j<20;j++)if(woven||fine){const a=n()*22-11;line(j%2?edge:sun,1.6,a,0,a*1.8,24+n()*11);if(!woven||!fine)line(edge,1.3,0,-9,Math.sign(a)*(40+n()*16),a-10)}
   path('M-20 -18 Q-11 -24 19 -17 L14 21 Q-3 34 -17 20Z',woven?'#4e3527':reed);
   oval(0,-32,15,16,woven?'#633d2a':reed,ink,2);
   if(woven){for(let j=-2;j<=2;j++){arc(6*j,-45,10*j,-33,5*j,-20,edge,2);line(edge,2,-15,-15+j*3,15,15+j*4);line('#b98046',2,15,-15+j*3,-15,15+j*4)}
    oval(0,1,7,10,dark,'#663e30',2);pair(()=>{line(ink,6,11,-29,24,-41,23,-51);line(edge,2,11,-29,24,-41,23,-51)})
   }else{
    if(fine){
     for(const x of [-31,-25,23,28]){line('#412627',3,x,-18,x+3,-7);line('#e7ae53',1.5,x,-18,x+3,-7)}
     for(let i=0;i<21;i++){
      const x=n()*27-14,y=n()*28-10;
      line(i%3?'#61382183':'#f8d797',1,x,y,x+1.6,y+4)
     }
     line('#623626',1,-10,-39,-5,-43,4,-43,11,-37);
     for(let j=-2;j<3;j++)line('#723321',1,3*j,-45,3*j-1,-40);
     line(ink,3,-12,-21,11,-20);line('#d0a16a',1,-12,-22,11,-21);
     for(let j=0;j<8;j++)line('#ddb452',1.6,n()*10-4,40,n()*27-13,41+n()*8)
    }
    box(-11,-9,15,13,'#9e4931',ink,1.6);for(let i=0;i<4;i++)line(ink,1,-12+i*5,-11,-12+i*5,-7);
    oval(0,-33,11,6,'#6d3924',ink,1);line(ink,1.6,-11,-26,10,-27)}
   line(ink,4,-16,16,14,16);line(edge,2,-16,16,14,16)
  }return
 }
 if(id==='munition_cache'){
  ground(48,28);dust(0,23,64,21);
  for(let j=-1;j<2;j++)plank(-42,j*15-7,84,15);
  for(let j=0;j<3;j++)for(let i=0;i<5-j;i++){
   const x=-31+16*i+j*8,y=10-j*15;
   dot(x,y,9,metal,ink,2);oval(x-3,y-3,3.5,2.6,'#c0c5be',null,0,-.4)
  }
  plank(-49,18,98,11);pair(()=>pin(42,23));
  if(fine)at(-33,24,-.3,()=>{path('M-15 -9 L-6 -12 L-11 -21 L2 -19 L-2 -12 Q18 -8 9 6 L4 11 L-14 7Z',reed);
   line('#784728',1.6,-9,-11,-11,2,-7,5);line('#fbce8d',1.5,-6,-10,-8,-4);line(ink,3,-7,-14,1,-12);plank(3,4,25,10,red);line(bone,3,15,3,15,14)});
  return
 }
 if(id==='kennel_hut'||id==='whelping_den'){
  const den=id==='whelping_den';ground(50,36);dust(3,23,61,26,46);
  if(den){
   oval(-4,-1,47,30,'#553329',ink,2);oval(-4,3,32,21,dark,ink,1.5);
   for(let j=0;j<8;j++){
    const x=54-j*3,y=16-j*4;
    arc(-x,y,-9,-95+j*10,x,y+9,ink,8);
    arc(-x,y,-9,-96+j*10,x,y+9,j%2?'#90623e':'#67452c',5)
   }
   if(fine){
    for(let j=0;j<12;j++){
     const a=PI+PI*(j+n()*.68)/12;
     at(47*cos(a),34*sin(a),a,()=>{
      for(let k=0;k<3;k++)at(n()*5-4,n()*7-4,k*1.25-1.05,()=>{
       const h=7+n()*9;
       shape([0,0,3,-3,9,-4,h,0,8,4,4,3],k%2?'#597c36':'#35613c','#283828',1);
       line('#a5ae5a',.88,1,0,h-2,-1)
      })
     })
    }
    for(const x of [-22,8,33]){arc(x,-33,x+7,-28,x+9,-16,'#362721',5);arc(x,-33,x+6,-27,x+9,-18,'#ab754d',2)}
   }
  }else{
   for(let j=-4;j<=4;j++)plank(j*9-4,-17,9,51);
   path('M-21 34 V9 C-17 -19 21 -17 21 9 V34Z',dark,'#633a27',4);
   for(let y=0;y<3;y++)for(let x=-3;x<=3;x++)at(x*(11+y*1.8),-38+13*y,0,()=>{
    path('M-6 -9 H6 L9 5 L2 9 L-7 7Z',y%2?'#754432':'#8f5438',ink,1.7);
    if(fine){line('#d69054',1.1,-3,-7,-4,5,2,7);line('#4c281eab',1.1,1,-6,n()*4,4)}
   });
   plank(-44,-50,88,9);pin(30,1);hoop(30,10,6,9,'#48262b',4);hoop(30,10,6,9,gold,1.7)
  }
  if(fine){for(const k of [-1,1]){
    facet(46*k,30,9+n()*4,n,'#827860');
    for(let i=0;i<8;i++){const x=k*(38+n()*17);shape([x,33,x+n()*12-6,15+n()*14,x+3,34],i%3?'#526537':'#939d41','#364832',.76)}
   }
  }
  for(let j=0;j<44;j++){
   const x=n()*(den?64:39)-(den?32:20),y=(den?14:27)+9*n();
   line(j%2?'#e4a049':'#ffdb87',1.4,x-4,y+3,x+6,y-2)
  }
  if(fine)for(let j=0;j<3;j++)at(16+j*11,33+(j%2)*7,.84,()=>{
   oval(0,0,3,2.5,'#54332c');for(let k=-1;k<=1;k++)dot(2.7*k,-4+abs(k),1.2,'#54332c')
  });
  return
 }
 if(id==='feeding_trough'){
  ground(55,22);pair(()=>plank(32,-26,9,56));
  plank(-53,-20,106,46);box(-47,-16,94,30,grad(0,-18,0,15,'#172b36','#347072','#75bab0'),ink,2);
  plank(-55,15,110,13);pair(()=>{box(36,-22,7,52,metal,ink,1.5);pin(39,23)});
  for(let j=0;j<7;j++){const x=23*cos(j*2+.94*t);arc(x-8,-11+3*j,x,-8+3*j,x+8,-10+3*j,'#baead6b9',1.14)}
  if(fine){
   for(let i=0;i<9;i++){const x=n()*13-34,y=n()*18-9;line(edge,1.25,x,y,x+4,y+2)}
   for(const x of [-38,39]){pin(x,-17);pin(x,21);line('#ece3bd',1,x-2,-9,x-2,11)}
   dust(8,31,43,8,19,['#bc8b50','#7d6335','#445136']);
  }
  return
 }
 if(id==='tether_post'){
  wash(2,7,51,39,'#25152591');dust(2,13,49,25,42);
  at(17,19,-.29,()=>{for(let j=0;j<4;j++){hoop(0,0,13+j*5,6+j*3,ink,5);hoop(0,0,13+j*5,6+j*3,reed,3.5)}});
  plank(-25,-38,22,61);oval(-14,-38,11,6,reed,ink,1.6);hoop(-14,-38,6,3,'#8c502e',1);
  for(let y of [-30,-11]){box(-27,y,26,8,metal,ink,1.5);pin(-17,y+4)}
  if(fine){
   line('#efc572',1.8,-23,-20,-23,-13);line('#f6cf81',1.45,-23,0,-23,10);
   for(let j=0;j<14;j++){
    const a=.5+j*.41,x=17+27*cos(a),y=19+15*sin(a)-6*cos(a);
    line('#79512e',1.3,x-1,y-1,x+1,y+2)
   }
  }
  hoop(-4,-10,10,12,ink,5.5);hoop(-4,-10,10,12,metal,3);
  for(const [f,w] of [[ink,6],[reed,3.6]])arc(-3,2,-8,16,21,13,f,w);
  if(fine)for(let j=0;j<5;j++)line(sun,1.5,-7,2+j*1.8,1,1+j*1.8);return
 }
 if(id==='pelt_rack'){
  ground(53,34);pair(()=>plank(42,-40,10,82));plank(-56,-35,112,10);plank(-50,22,100,8);
  pair(s=>{pin(46,-30);
   path('M7 -28 L25 -30 L39 -26 L35 -4 L41 8 L32 4 L29 31 L23 24 L17 35 L12 21 L5 25 L8 4 L0 8 L6 -8Z',s===1?grad(5,0,35,0,'#d9cab0','#827366','#d7bd96'):wood);
   if(fine){for(let j=0;j<58;j++){
    const x=n()*21+9,y=n()*42-24;
    line(j%3?'#39222577':'#f9dc9aaa',1.4,x,y,x+(x-21)*.22,y+4*n()+3)
   }for(const x of [10,30])line(sun,2,x,-34,x,-24)}
  });return
 }
 if(id==='spring_pool'){
  wash(1,3,83,64,'#243d2ab8');
  dust(0,0,65,51,108,['#acaa63','#d9c99c','#697444']);
  const pool='M-49 3 Q-50 -15 -31 -22 Q-15 -35 -1 -30 Q16 -38 32 -24 Q52 -20 46 -2 Q53 12 32 23 Q25 37 0 31 Q-9 37 -26 26 Q-47 25 -49 3Z';
  for(let j=0;j<14;j++){
   const a=T*j/14-.38;
   facet(46*cos(a),33*sin(a),7+n()*12,n,j%3?'#999477':'#827554')
  }
  path(pool,grad(0,-28,0,29,'#3d8481','#18475f','#317c87','#7acaa6'),'#cae3a8',2);
  g.save();g.clip(new Path2D(pool));
  if(fine){
   for(let j=0;j<36;j++){
    const a=j*T/36,x=41*cos(a),y=27*sin(a);
    oval(x,y,3+n()*7,1+n()*3,j%3?'#bed9b043':'#144d5340',null,0,a+.8)
   }
   for(let i=0;i<19;i++){
    const x=n()*88-43,y=n()*53-26;
    arc(x-9,y,x,y+sin(i+t*2)*3,x+8,y-1,'#d2ffd492',.87)
   }
   path(pool,null,'#b4f3c355',6)
  }
  for(let j=0;j<3;j++){
   const u=(t*.51+j/3)%1;
   alpha(1-u,()=>hoop(-6,1,4+34*u,2+21*u,'#c2ffed',1.6))
  }
  for(let i=0;i<8;i++){const q=(t*.6+.618*i)%1;dot(-6+9*sin(i*11),9-24*q,1+i*.3,'#90e3c97a','#eff9d4b8',1)}
  wash(-7,-1,22,23,'#95ffe19a');g.restore();
  for(const [x,y,r] of [[-39,23,10],[46,13,9],[19,33,6]])facet(x,y,r,n,'#898366');
  if(fine)for(const [x,y] of [[-40,28],[36,-27],[-28,-30],[54,8],[26,35]]){
   for(let i=0;i<7;i++){
    const X=x+n()*18-9,Y=y-5-n()*13;
    shape([x-1,y,X,Y,x+2,y],i%2?'#426432':'#849643','#34452b',.74);
    line('#b9bc58',.86,x,y-1,X,Y+2)
   }
  }
  return
 }
 if(id==='votive_basin'){
  wash(2,14,61,35,'#130f1bd1');
  dust(0,21,47,17,26,['#938571','#bda07a','#5e514b']);
  path('M-28 20 L-18 10 H18 L28 20 L25 29 L6 35 L-20 31Z',stone);
  path('M-14 2 H14 L18 23 L3 27 L-16 23Z','#716763');
  line('#bcae99',1.9,-14,19,-5,22,8,22);
  path('M-44 -11 L-36 8 L-18 17 L9 19 L33 10 L43 -13Z',stone);
  for(let j=0;j<13;j++){
   const a=j*T/13,b=(j+1)*T/13;
   const ox=44*cos(a),oy=-11+23*sin(a);
   shape([ox,oy,44*cos(b),-11+23*sin(b),33*cos(b),-11+16*sin(b),33*cos(a),-11+16*sin(a)],j%3?'#baab94':'#9c8d80','#524745',1);
   if(fine)line('#f0e2be',1.25,ox,oy+1,43*cos(b),-10+23*sin(b))
  }
  oval(0,-10,33,16,grad(0,-27,0,8,'#192438','#36676a','#7eb4a1'),'#504746',1.7);
  line('#554d45',1.4,26,10,21,8,25,4);line('#c8ba98',1,23,9,26,5);
  if(fine){for(let j=0;j<9;j++)oval(22*cos(5*j),-7+8*sin(j*4),4.1,2.4,'#c29058',ink,1);
   arc(-30,-6,-22,6,-7,5,'#bde9ddae',1.4)}
  return
 }
 if(id==='offering_urns'){
  ground(47,26);
  dust(-3,8,65,42,44,['#bb9d6d','#826b5c','#988268']);
  const plate=[-52,-12,-16,-32,40,-26,53,11,46,14,50,22,28,34,-43,30,-51,21];
  at(1,4,0,()=>shape(plate,'#605554',ink,1.9));
  shape(plate,stone,'#504545',1.2);line('#e9d6af',1.7,-49,-11,-16,-30,34,-25);
  line('#534441',1.3,46,14,35,11,33,18,17,27);line('#e3c698',.9,46,15,36,13,35,20);
  for(let i=0;i<20;i++)flake(n()*75-38,n()*42-18,1+n()*2,1,'#69544f95',n,.4);
  for(const [x,y,z] of [[-21,-7,1.15],[20,-2,.94],[6,21,.56]])at(x,y,0,()=>{
   g.scale(z,z);oval(4,14,19,12,'#2c172369');oval(0,0,19,23,grad(-21,-14,20,7,'#793323','#d88446','#a55330','#60312b'),ink,2.1);arc(-17,4,0,16,17,4,gold,3);
   if(fine){arc(-17,8,0,19,17,8,'#86402c',1);arc(-14,-6,-18,1,-12,8,sun,1.6)}
   oval(0,-13,14,9,'#d49358',ink,1.7);oval(0,-13,10.5,6,dark,ink,1);
   if(x<0){oval(0,-17,13,7,reed,ink,1.6);pin(0,-20,3)}
   if(z<.7){oval(0,-13,10,5,'#bba484');line(ink,2,-2,-14,-7,-36);dot(-7,-36,2,red)}
  });return
 }
 if(id==='dry_runnel'){
  const v=d?.sample??0;
  const group=courses[v][1].map(([x,y],j)=>({pos:{x,y},radius:v===4?32:18+(j%2)*2,rot:-.32}));
  channel(g,group,phase);return
 }
 if(id==='crevice_shaft'){
  shaft(g,{pos:{x:0,y:0},radius:42},phase,'foothills');return
 }
 if(id==='rune_capacitor'){
  wash(2,18,55,43,'#201723ae');dust(1,28,43,19,35,['#ac9676','#78675f','#9e947b']);
  path('M-32 18 L-16 12 L22 13 L34 22 L27 35 L7 42 L-21 38 L-32 30Z',stone);
  shape([-32,18,-19,28,6,32,29,25,33,23,27,35,7,42,-21,38,-32,30],'#635c5e',ink,1.2);
  line('#e6bd81',1.2,-29,19,-17,27,6,31,26,25);
  if(fine)for(let i=0;i<4;i++)line('#31282a',1.65,-15+i*9,31,-14+i*9,35);
  pair(()=>{path('M8 30 L20 -39 L31 -19 L27 24 L17 35Z',metal);line('#b2c9bf',2,12,28,21,-28,27,-15)});
  const u=.5+.5*sin(3*t);
  wash(0,-13,33,47,'#37dec3a6');
  shape([0,-50,14,-17,7,20,-7,20,-14,-17],grad(-10,0,12,0,'#1b695f','#befde8','#218c88'),ink,1.7);
  line('#1b625d',1.8,0,-46,-4,-15,0,12,9,-16,0,-46);
  for(let j=0;j<3;j++)arc(-18,8+j*6,0,20+j*6,18,7+j*6,'#d38949',3.5);
  if(fine)alpha(.38+.6*u,()=>{wash(0,-12,25,26,'#8ffffda9');line('#efffe2',2,0,-39,0,-13,-4,-4)});
  return
 }
 if(id==='forgotten_crypt_gate'){
  wash(1,5,79,57,'#221725bb');dust(1,3,67,47,68,['#736359','#9e8b71','#c4aa7f']);
  path('M-49 -6 L-25 -35 L12 -41 L56 -15 L39 24 L10 34 L-37 29Z',dark,'#4d3941',4);
  for(let i=0;i<16;i++)at(46*cos(T*i/16),32*sin(T*i/16),T*i/16+1.57,()=>{
   if(i>2&&i<6)return;
   shape([-11,-8,9,-9,11,4,6,10,-10,8],i%3?'#a59785':'#7c6e66','#473f40',1.45);line('#dacaac',1.3,-10,-7,7,-8);if(fine&&i%3===0)line('#544746',1,-1,-8,3,-2,0,1,3,7)
  });
  {
   for(let i=0;i<5;i++){box(-17-i*2,-4+9*i,34+i*4,10,grad(0,-5,0,42,dark,'#a29787'),ink,1.4)}
   pair(()=>{plank(25,-21,14,51,stone);plank(22,-29,21,13,stone);plank(23,20,19,12,stone)});
   if(fine)for(const a of [-1,1]){
    line('#64514c',1.3,26*a,-12,33*a,-9,29*a,-4,33*a,0);
    facet(38*a,26,9,n,'#8f8479');facet(46*a,22,6,n,'#938675');
   }
   if(fine){wash(1,-14,31,27,'#55ebcf6c');Craft.atelier(g,'crypt',Wild.atelier(g,'downs',3).paint).skull(0,-31,10)}
  }return
 }
 if(id==='colossus_head'){
  const [,face,cover,bank,tilt,seed]=heads[d?.sample??0];
  Chimes.paintColossus(g,{pos:{x:0,y:0},radius:41},{face,cover,bank,tilt,seed},fine);return
 }
 if(id==='field_wain'||id==='plague_cart'){
  ground(55,39);
  const sick=id==='plague_cart';
  line(ink,7,-40,0,68,0);line(edge,3,40,0,68,0);
  for(const y of [-1,1])for(const x of [-27,26]){
   at(x,y*32,0,()=>{
    plank(-15,-5,30,11,metal);plank(-10,-2,20,5);pin(0,0,2);
    if(fine)for(let i=0;i<7;i++)line('#34242ead',1.25,i*4-12,-4,i*4-13,4)
   })
  }
  for(let j=-2;j<=2;j++)plank(-43,j*10-5,86,10);
  if(fine)pair(()=>{
   plank(36,-24,7,49);pin(39,17);pin(39,-17);
   line('#352524',3,32,-14,48,-3,59,-1);line(edge,1.5,32,-14,48,-3,59,-1)
  });
  if(sick)for(let j=-1;j<=1;j++)at(j*3,j*14,j*.07,()=>{
   oval(0,0,33,9,j%2?'#92876c':'#c0ae86',ink,1.8);line('#554134',3,-9,-8,-7,8);line('#554134',3,14,-8,16,8);
   if(fine)for(const x of [-19,5,20]){
    arc(x,-6,x-5,-1,x+1,5,'#42332d69',1.25);line('#ebdab085',1.15,x-3,-4,x-4,1)
   }
   if(j===1&&fine)Craft.atelier(g,'crypt',Wild.atelier(g,'downs',3).paint).skull(-28,0,7,1.5)
  });
  else{plank(-34,-15,31,30);line(edge,3,-33,-13,-4,14);oval(13,7,14,10,grad(2,-4,18,18,'#ffdf92','#c59552','#885434'),ink,2);
   if(fine){line('#683725',1.2,6,11,16,14,23,10);arc(6,10,11,3,6,1,'#f3d9a5',1.6)}
   if(fine){for(let i=0;i<25;i++)line(i%2?edge:sun,1.5,n()*20,2-n()*15,25+n()*10,-13+n()*9);line('#6a3d27',3.1,15,-14,20,0);line('#e9c693',1.25,15,-14,20,0)}}
  for(const y of [-1,1]){plank(-46,22*y-2,92,6);if(fine)for(const x of [-40,-16,14,40])pin(x,22*y+1,1.5)}
  return
 }
 throw Error('Unknown encampment piece '+id)
}
function world(g,d,t=0,phase=3,zone){
 if(d.kind==='crevice_shaft')return shaft(g,d,phase,zone);
 if(d.kind==='colossus_head')return Chimes.paintColossus(g,d,Chimes.colossusRoll(d,zone),phase===3);
 if(d.kind==='dry_runnel')return channel(g,[d],phase);
 if(phase===3&&Forge31&&['kennel_hut','feeding_trough'].includes(d.kind)){
  const z=d.radius/(d.kind==='feeding_trough'?41:44);
  g.save();g.translate(d.pos.x,d.pos.y);g.rotate(d.rot||0);g.scale(z,z);Forge31.paint(g,d.kind,t,{...d,zone:zone||d.zone});g.restore();return
 }
 const k=d.radius/(d.kind==='palisade_spikes'?55:46);
 g.save();g.translate(d.pos.x,d.pos.y);g.scale(k,k);
 if(['field_wain','plague_cart','palisade_spikes'].includes(d.kind))g.rotate(d.rot??0);
 draw(g,d.kind,phase,t,d);g.restore()
}
// Refraction acts on a single transparent cutout, including its shadows.
function shimmer(g,image,t){
 const u=t%6.4,q=Math.min(1,Math.max(0,(u-3.68)/.84)),v=u<5.24?q:Math.max(0,1-(u-5.24)/.95);
 if(v>=1)return;
 const a=g.globalAlpha;
 g.save();
 const flicker=Math.max(0,1-Math.abs(t%3.2-1.6)/.21);
 for(let y=0;y<136;y+=2){
  const r=sin(y*.22-t*6.5),rise=v*(3+2*r+sin(y*.31+t*5));
  g.globalAlpha=a*Math.max(0,1-v)*(1-.125*flicker);
  g.drawImage(image,0,image.height*y/136,image.width,image.height*2/136,-102+r*(.31+v*11)+sin(y*.087+t*3)*v*17,y-68-rise,204,2.28)
 }
 g.restore()
}
// The renderer owns the disappearance on approach. Keep shimmer small at rest.
const images=new WeakMap();
function projection(g,d,t){
 let patch=images.get(d);
 if(!patch){
  patch=document.createElement('canvas');patch.width=480;patch.height=360;
  const c=patch.getContext('2d');c.translate(240,180);c.scale(2,2);
  borrow(c,d.kind,Wild.rand(1),3,0,d);images.set(d,patch)
 }
 const phase=(t+(Chimes.mirageSeed(d)>>>0)%257/73)%3.2;
 const dip=phase<.21?sin(phase*PI/.21):0;
 g.globalAlpha*=1-.14*dip;g.transform(1,0,.044*dip,1,dip*1.4,0);g.drawImage(patch,-120,-90,240,180)
}
return {heads,courses,channel,projection,shimmer,ids,breeze,draw,world,body,borrow,cast,caravan}
})();
