import { Linework } from './linework.js';
import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Edges } from './edges.js';
import { Joinery } from './joinery.js';
import { Lapidary } from './lapidary.js';
import { Forge31 } from './forge31.js';
// Trials. Coordinates in game units. One centred object in the world renderer,
// a short length of the actual procession in the study, no simulated collider.
export const Trials=(()=>{
const {PI,sin,cos,max,min,sqrt}=Math,T=2*PI;
const ids=new Set(["titan_sunder_body","titan_cinder_body","titan_rime_body","titan_rift","titan_fire","titan_ice","titan_storm","titan_warning","arena_boss_ossuary_gate","arena_boss_kiln_gate","arena_boss_sump_gate","ashen_kennel_gate","shear_disc","rime_flail","rime_bumper","ruin_sawblade","ruin_fanblade","ruin_greatblade","ruin_sweeparm","ruin_scythe","ruin_dart","ruin_plate","ruin_plate_hidden","ruin_floor_gap","ruin_tripwire","dart_maw","gate_stair","levin_scar","heat_shimmer","roost_mast","vault_gate","sepulcher_gate","regent_door","regent_door_open","regent_brazier","regent_brazier_lit"]);
const spans={rime_flail:[56,9],ruin_fanblade:[62,10],ruin_greatblade:[96,14],ruin_sweeparm:[70,9],ruin_scythe:[28,8]};
const ink='#231e29',pit='#130f1e',shadow='#21142177',ivory='#ffe8ac',gold='#efb554',ice='#dcfcff',pearl='#fff7da';
function draw(g,id,phase,t=0,scene=null){
 if(phase===3&&Forge31?.paint(g,id,t,scene))return;
 if(phase===3&&Lapidary?.paint(g,id,t,scene))return;

 const cut=phase===3&&id.startsWith('regent_door')&&Joinery;
 const {dot,line,grad,arc,shape,alpha,wash,oval,at,box,flake}=cut?Joinery.masonry(g):Edges.tools(g),fine=phase===3;
 const seed=scene?Wild.seed(scene.pos.x,scene.pos.y):741;
 const n=Wild.rand(seed),p=sin(t*3.1),beat=(t%4)/4,rot=scene?.rot??(-.24+t*1.15);
 const band=(r,...fs)=>grad(-r,-r*.42,r,r*.68,...fs);
 const brass=band(27,'#7d4435','#df9a4a','#ffde80','#ba7338','#683631'),iron=band(22,'#292934','#67626a','#474453','#282637'),frost=band(23,'#427b9c','#e0ffff','#83dbf2','#4779ab');
 const slab=band(30,'#958773','#72665a','#50454b');
 function path(d,f,s=ink,w=1.8){
  const q=new Path2D(d);if(f){g.fillStyle=f;g.fill(q)}if(s&&Linework)Linework.stroke(g,f,s,cut?Math.min(w*.57,2):w,q);else if(s){g.strokeStyle=s;g.lineWidth=cut?Math.min(w*.57,2):w;g.stroke(q)}
 }
 function pair(fn){for(const sign of [-1,1])at(0,0,0,()=>{g.scale(sign,1);fn(sign)})}
 function spin(k,theta,fn){for(let j=0;j<k;j++)at(0,0,theta+j*T/k,()=>fn(j))}
 function ring(r,f,w,a=0,b=T){
  g.beginPath();g.arc(0,0,r,a,b);g.strokeStyle=f;g.lineWidth=w;g.stroke()
 }
 function rivet(x,y,r=2.1,col=gold){
  dot(x,y,r+1,ink);dot(x,y,r,col);dot(x-r*.3,y-r*.32,r*.44,pearl)
 }
 function shade(w,h){wash(3,6,w*1.42,h*1.45,'#160f268e');oval(3,5,w,h,shadow)}
 function rubble(x,y,w,h,m,cols){
  for(let i=0;i<m;i++){
   const a=T*n(),r=sqrt(n()),X=x+w*cos(a)*r,Y=y+h*sin(a)*r,z=1+4*n();
   oval(X+1,Y+1,z*1.2,z*.8,shadow);flake(X,Y,z,z*.67,cols[i%cols.length],n,a)
  }
 }
 function spark(x,y,r,f){
  shape([x-r,y,x-r*.16,y-r*.2,x,y-r*1.38,x+r*.14,y-r*.2,x+r,y,x+r*.16,y+r*.2,x,y+r*1.38,x-r*.16,y+r*.2],f)
 }
 function flame(x,y,k=1,col='#ff8030'){
  at(x,y,0,()=>{
   g.scale(k,k);wash(0,-7,23,27,col+'87');
   for(let j=0;j<3;j++){
    const a=sin(6*t+j*3+x),X=j===0?0:j===1?-4:5,H=j===0?24:14;
    path('M'+X+' 3 q-7 -2 -4 -10 Q'+(X+6*a)+' -13 '+(X+3*a)+' '+(-H-4*a)+' Q'+(X+11)+' -5 '+X+' 3',j?gold:col,null)
   }
   path('M0 3 Q-6 -2 1 -13 Q7 1 0 3',pearl,null);
   for(let i=0;i<5;i++){
    const u=(t*(.56+.06*i)+i*.39)%1;
    alpha(1-u,()=>dot(6*sin(i*12+3*u),-8-32*u,1.3,ivory))
   }
  })
 }
 function skull(x,y,r){
  at(x,y,0,()=>{
   g.scale(r/10,r/10);path('M-9 1 Q-13 -10 0 -10 Q13 -10 9 1 L6 4 L5 10 H-5 L-6 4Z',band(10,'#fff8d3','#dfc397','#8c6959'));
   pair(()=>{oval(4,-.3,3.2,3.6,ink);line(ink,1,2,7,2,10)});shape([0,2,1.6,5,-1.6,5],ink)
  })
 }
 // The three armours share a flexible belly, but each has a different
 // overlap, outer contour and rhythm. The natural forward vector is +X.
 const body=id.endsWith('_body');
 if(body){
  const wyrm=id==='titan_sunder_body',rime=id==='titan_rime_body';
  const step=43*(wyrm?64/94:rime?65/100:76/116),speed=wyrm?24:rime?19:14;
  const segment=(j,ridge)=>{
   const X=scene?0:j*step+t*speed%step,Y=scene?0:6*sin(X*.024-t*1.7);
   at(X,Y,scene?0:.13*cos(X*.024-t*1.7),()=>{
    if(!ridge){
    shade(24,41);
    oval(0,0,22,42,rime?'#274e75':wyrm?'#3a3925':'#442331',ink,2.6);
    for(const side of [-1,1])at(0,0,0,()=>{
     g.scale(1,side);
     if(wyrm){
      path('M11 18 Q14 39 -26 49 L-15 28 L-25 18 L-7 4Z',band(20,'#3a5334','#a3b555','#516734','#273425'),ink,2);
      path('M4 34 Q-7 40 -25 47 L-15 35 L-21 31 Q-10 33 3 25Z',band(18,'#98805a','#f4cd8c','#fff0bc'),ink,1.45);
      if(fine){
       path('M-16 28 L-9 18 L10 12 L3 26 L-5 31Z','#657e39',ink,1.3);
       line('#dbda7e',1.35,-15,27,-8,19,3,16);
       for(let i=0;i<4;i++)dot(-6+3*i,29-i*2,1.5,'#37412c')
      }
     }else if(rime){
      path('M15 6 L9 32 L-28 52 L-20 31 L-35 33 L-9 10Z',frost,ink,2);
      shape([-28,51,-8,26,6,19,-17,37],ice);
      path('M-20 31 L-31 32 L0 15 L-3 24Z','#679cc7','#325988',1.1);
      if(fine){
       line(ice,1.4,-24,42,-14,30,7,18);
       line('#4899bd',1.7,-13,41,3,27,5,18);
       dot(-8,32,2,ice)
      }
     }else{
      path('M10 8 L22 24 L12 43 L-5 46 L-21 37 L-26 18 L-11 5Z',band(28,'#3a2533','#a84e39','#55303c'),ink,2.5);
      shape([-19,33,-16,17,7,10,13,28,4,38,-8,42],iron,ink,1.7);
      line('#ff6c28',3,-19,32,-9,35,-4,26,8,21);
      if(fine){line('#ffcf50',1,-17,33,-9,35,-4,26);line('#bf7960',2,-16,21,-12,16,3,14)}
     }
    });
    }
    if(!ridge)return;
    if(!scene)g.scale(wyrm?.87:rime?.92:.78,1);
    if(wyrm){
     path('M17 0 L6 18 L-17 21 L-11 10 L-29 0 L-11 -9 L-17 -20 L5 -17Z',band(18,'#354127','#7a9941','#bbbf63','#586f36'),ink,2.6);
     path('M7 1 Q-4 11 -26 0 Q-7 -1 -1 -8Z',band(10,'#fff1b3','#c49154','#5e5334'),ink,1.5);
     if(fine){line('#fff4b4',1.7,-21,0,-7,-3,-1,-7);line('#4d6235',1.8,-7,14,4,11,7,6)}
    }else if(rime){
     path('M15 0 L-7 21 L-31 17 L-18 1 L-32 -20 L-8 -17Z',frost,'#17304e',2);
     path('M9 0 L-40 8 L-17 -6 L3 -10Z',band(19,'#6cb1dc','#ecffff','#85d6ee'),'#224b6d');
     line(ice,2,-34,6,-15,-5,1,-8);
     if(fine)line('#447eaf',1.7,-21,4,3,-1)
    }else{
     path('M-23 -5 L-10 -25 L8 -21 L20 -9 L19 13 L6 23 L-19 17Z',iron,ink,2.6);
     const hot=.5+.5*sin(t*3+X*.05);
     path('M-12 -3 L-4 -15 L8 -11 L12 4 L5 13 L-11 9Z','#bd3925','#321826',2);
     path('M-9 2 L-2 -10 L5 -6 L7 3 L2 8Z','#ff9527',null);
     if(fine){wash(0,0,22,26,'#ff651972');dot(0,0,3+hot*2,ivory);flame(0,0,.49+.31*hot)}
    }
   })
  };
  if(scene){segment(0,false);segment(0,true)}
  else at(0,0,-.055,()=>{
   for(let j=-6;j<=5;j++)segment(j,false);
   for(let j=-6;j<=5;j++)segment(j,true)
  });
  return
 }
 if(['titan_ice','titan_fire','titan_rift'].includes(id)){
  const fire=id==='titan_fire',icewall=id==='titan_ice',w=scene?43:120;
  const bank=x=>sin(x*.11)*3+5*sin(x*.057);
  const poly=(r,f,s)=>{
   const v=[];for(const k of [1,-1])for(let i=-12;i<=12;i++){
    const x=w*i*k/12;v.push(x,bank(x)+k*r*(.78+n()*.34)*(scene?sqrt(1-(i/12)**2):1))
   }shape(v,f,s,2)
  };
  poly(43,fire?'#933625':icewall?'#40688f':'#5c4839',shadow);
  poly(35,fire?'#ff9a26':icewall?'#9de9f1':'#30232d',ink);
  poly(27,fire?'#d84919':icewall?'#2d83ab':pit);
  for(let x=-w+6;x<w;x+=9+8*n()){
   if(icewall){
    const y=bank(x)+n()*12-1,h=27+20*n();
    at(x,y,n()*.66-.33,()=>{
     shape([-15,27,-13,-h*.43,0,-h,12,-h*.6,16,21,4,33],frost,'#173452',1.9);
     shape([-13,-h*.39,0,-h,-4,3,-10,13],ice);
     shape([-4,3,12,-h*.6,16,20,4,32],'#427cae');
     if(fine){line('#a5f4ff',1.3,0,-h,-4,3,8,16);line('#c7fcff',2,-11,18,3,26,11,17)}
    })
   }else{
    for(const k of [-1,1]){
     const y=bank(x)+k*(26+n()*11);
     flake(x,y,13,8,fire?'#512938':'#493c36',n,n());
     if(fine)line(fire?'#ffba37':'#b18f5e',1.7,x-8,y-k*3,x,y-k*5,x+5,y);
     if(!fire)line('#211728',1.5,x,y,x+8,y+4*k,x+11,y+11*k)
    }
    if(fire){
     const y=bank(x)+16*sin(x*.083+t*1.15);
     arc(x-13,y,x,y-9,x+16,y+4,'#ffb72c',4);
     if(fine){arc(x-12,y,x,y-7,x+9,y,ivory,1.2);flame(x,y,.37+.24*sin(x+t))}
    }else if(fine){
     const u=(x+300+t*14)%26;
     alpha(1-u/26,()=>flake(x,bank(x)+17-u,3,2,'#b19d8c',n,u*.3))
    }
   }
  }
  return
 }
 if(id==='titan_storm'||id==='titan_warning'){
  const wind=id==='titan_storm',col=wind?ice:'#ffe295';
  wash(0,0,64,64,wind?'#5397cea5':'#f77a2557');
  if(!wind){
   ring(46,'#733934',3);ring(46,col,1.3);
   const u=(t*.92+.34)%1;
   alpha(1-u,()=>ring(26+20*u,col,2.2));
   spin(11,0,()=>{const y=27+n()*6;line(ink,2.2,-2,y,1,36,0,42);line(gold,1.1,0,y,2,36,1,42)})
  }else{
   dot(0,0,21,'#36546b8e');wash(0,0,31,31,'#172134a8');
   spin(4,t*1.87,()=>path('M-5 -9 Q-27 -11 -31 5 Q-36 25 -10 36 Q-50 26 -38 -8 Q-31 -24 -5 -9Z',band(35,'#aad9f5b2','#ffffffdf','#4b8dad61'),null));
   spin(3,-t,()=>ring(44,ice,1.6,.4,1.4))
  }
  if(fine)for(let j=0;j<62;j++){
   const a=j*2.4+t*(wind?1.68:0),r=wind?10+n()*42:37+n()*12;
   const y=r*sin(a)-4*sin(t*6+j),x=r*cos(a);
   if(wind&&j%9===0)spark(x,y,3.5,ice);
   else flake(x,y,1+2*n(),1+n(),j%3?col:wind?'#528ab5':'#754930',n,a+1.57)
  }
  return
 }
 // Steel and its fittings. Keep blunt and sharp edges distinct in silhouette.
 function pin(r=11){
  dot(0,0,r+3,ink);dot(0,0,r+1,brass);ring(r-1,ink,1.2);
  spin(6,0,()=>dot(0,r-2,1,ink));dot(0,0,r*.59,iron,ink,1.2);
  line(ivory,1.35,-r*.36,r*.19,r*.36,-r*.19)
 }
 if(id==='ruin_sawblade'||id==='shear_disc'){
  const old=id==='ruin_sawblade',steel=band(35,'#869da2','#f1fbef','#8395a1','#45465d');
  shade(41,41);
  at(0,0,scene?rot:(old?3.7:-2.6)*t,()=>{
   spin(old?18:11,0,()=>{
    path(old?'M-9 -31 L3 -46 L6 -34 L10 -31Z':'M-11 -29 Q-10 -40 14 -44 Q2 -37 9 -25Z',old?brass:steel,ink,1.6);
    if(fine)line(old?ivory:ice,1.3,-8,-32,old?2:-3,-41,old?2:9,old?-41:-43)
   });
   dot(0,0,34,old?iron:steel,ink,2.1);
   if(old){
    ring(30,brass,3);
    spin(9,0,()=>{dot(0,21,5.7,ink,'#aa8156',1.4);if(fine)rivet(9,26,1.6)})
   }else{
    spin(5,0,()=>{path('M-2 -12 Q-11 -19 -9 -28 Q7 -31 17 -24 L8 -10Z',pit,'#5f7385',1.7);
     if(fine){line(ice,1.5,-10,-27,-7,-16,-1,-10);rivet(16,-14,1.7,'#aebfd3')}})
   }
   pin(10)
  });if(fine)spark(-26,-24,3+.9*p,pearl);
  return
 }
 if(spans[id]){
  const [w,h]=spans[id],cold=id==='rime_flail',great=id==='ruin_greatblade',blunt=id==='ruin_sweeparm',hook=id==='ruin_scythe';
  const z=scene?1:Math.min(1.32,59/Math.hypot(w,h));
  g.scale(z,z);
  dot(2,5,18,shadow);dot(0,0,16,iron,ink,2);
  at(0,0,scene?rot:rot*(great?.68:hook?1.7:1),()=>{
   spin(2,0,()=>{
    oval(w*.5,4,w*.53,h,shadow);
    const fill=grad(0,-h,0,h,...(cold?['#f3ffff','#78cbea','#456ca4']:['#e7b360','#96572c','#59313a']));
    if(hook){
     path('M0 2 Q12 11 24 6 L28 -8 Q19 -1 11 -4 L2 -6Z',brass,ink,1.4);
     path('M7 5 Q21 10 27 -6 L23 7 L14 8Z',pearl,null)
    }else if(blunt){
     box(0,-8,w,16,fill,ink,2);
     for(let x=18;x<51;x+=7)shape([x,-8,x+6,-8,x+9,8,x+2,8],'#6b3828',ink,1.1);
     box(w-18,-9,18,18,brass,ink,2);rivet(w-9,0,3)
    }else{
     shape([0,-h*.6,w*.67,-h,w-5,-h,w,-h*.4,w-6,h,w*.5,h*.8,0,h*.5],fill,ink,2);
     shape([w*.16,h*.38,w-11,h*.36,w-2,-h*.45,w-6,h-1,w*.5,h*.74],cold?ice:ivory);
     if(cold){
      shape([10,-5,36,-7,26,1,47,-5,42,2,19,4],'#3c82bc');
      if(fine)for(let i=0;i<3;i++)line(ice,1.3,16+12*i,-6,22+12*i,-3,17+12*i,5)
     }else if(great){
      path('M20 -6 L87 -11 L81 0 L23 2Z',iron,ink,1.5);
      for(let j=0;j<3;j++)rivet(30+j*22,-3-j,2.4);
      if(fine)line(ivory,1.5,20,-7,87,-12,83,-3)
     }else for(let j=0;j<4;j++){
      const x=17+j*9;shape([x,-4,x+6,-5,x+3,3,x-2,3],ink);
      if(fine)line(ivory,1,x,-5,x+7,-6)
     }
    }
    if(fine&&!hook)line(cold?ice:ivory,1.4,w-14,-h+1,w-5,-h+1,w-2,-h*.44)
   });
   pin(hook?6:great?14:10)
  });return
 }
 if(id==='rime_bumper'){
  shade(43,42);dot(0,0,44,iron,ink,2);
  spin(12,0,()=>{shape([-8,-37,-5,-44,6,-44,9,-37,5,-29,-6,-29],frost,ink,1.4);if(fine)rivet(0,-39,1.45,ice)});
  const q=(t*.86+.21)%1;
  alpha(1-q,()=>ring(40+15*q,ice,2.4));
  const d=g.createRadialGradient(-9,-13,1,0,0,31);
  ['#f4ffff','#86eaf2','#3d96b7','#355881','#b0f7ff'].forEach((f,i)=>d.addColorStop(i/4,f));
  dot(0,0,30+2*sin(q*PI),d,ink,2.3);
  if(fine){ring(23,ice,2.3,3.4,4.52);spark(-15,-13,5+p,ice);ring(23,'#a4e3f7',1.5,.47,1.34)}
  return
 }
 function bolt(x,y,k){
  at(x,y,0,()=>{
   g.scale(k,k);oval(0,5,35,5,shadow);box(-28,-3,47,6,brass,ink,1.7);
   for(const sign of [-1,1])at(0,0,0,()=>{
    g.scale(1,sign);shape([-33,1,-39,10,-24,9,-12,1],'#965535',ink,1.6);
    if(fine)line(gold,1.4,-33,7,-24,6,-19,3)
   });
   shape([8,-12,39,0,8,12,12,0],brass,ink,2);
   shape([12,-9,34,0,14,0],ivory);shape([14,0,32,0,12,9],'#764234');
   if(fine)for(let j=0;j<4;j++)line(ink,1.3,1+j*3,-4,-1+j*3,4)
  })
 }
 if(id==='ruin_dart'){
  at(scene?0:((t*64+160)%320)-160,0,scene?0:-.16,()=>{
   if(fine)for(let i=0;i<3;i++)line('#ffe3a985',1.5,-40,6*i-6,-52-i*9,6*i-6);
   bolt(0,0,scene?1:1.38)
  });return
 }
 if(id==='ruin_plate'||id==='ruin_plate_hidden'){
  const hidden=id.endsWith('hidden'),sink=scene?0:Math.max(0,-cos(T*beat));
  if(hidden&&!fine){oval(0,2,42,38,'#271d273d');return}
  const tread=[-39,-25,-24,-39,27,-39,39,-27,39,25,25,39,-27,39,-39,25];
  alpha(hidden?.31:1,()=>{
   shape(tread,iron,ink,2);
   at(0,-5+sink*5,0,()=>{
    g.scale(.91,.91);
    shape(tread,slab,ink,2);line('#cab899',1.7,-38,16,-38,-24,-23,-38,21,-38);
    if(!hidden){
     spin(4,0,()=>{shape([-21,-31,20,-31,13,-21,-13,-21],brass,ink,1.5);
      if(fine){rivet(-26,-26);line(ink,1,-12,-25,12,-25)}});
     dot(0,0,19,iron,ink,2);ring(16,gold,1.2);
     shape([0,-13,11,0,0,13,-11,0],brass,ink,1.6);rivet(0,0,2.5)
    }else{
     line('#393134',1.2,6,-38,2,-19,13,-14,8,-3);
     line('#eee0bd',1,7,-37,3,-20,14,-15);rubble(-23,23,10,9,5,['#554443','#b79670'])
    }
   })
  });if(fine)rubble(27,30,18,9,7,['#88745c','#c3a277','#584341']);
  return
 }
 if(id==='ruin_floor_gap'){
  shade(51,43);dot(0,0,44,pit,ink,5);ring(35,'#302633',7,2.3,5.85);
  spin(11,0,()=>{
   const y=-35+n()*5;
   shape([-13,-44,-6,-50,13,-45,9,y,3,y+3,-10,y-2],slab,ink,1.7);
   line('#b69e7a',1.5,-10,-43,-5,-48,8,-45);
   if(fine)line('#443537',1.4,-1,-47,3,-42,-1,y)
  });
  for(let j=0;j<2;j++)at(0,0,j*PI+.34,()=>{
   path('M-13 -38 L-12 -18 L-7 -25 L-4 -15 L-1 -38Z','#805039',ink,1.7);
   line('#c89055',1.5,-11,-37,-10,-23)
  });
  if(fine)for(let j=0;j<7;j++){
   const u=(t*.68+j*.38)%1;
   alpha(1-u,()=>flake(28*cos(j*2.4),23*sin(j*2.4)+u*18,3,2,'#c39869',n,u*3))
  }
  return
 }
 if(id==='ruin_tripwire'){
  const anchor=x=>{
   at(x,0,0,()=>{
    oval(1,5,15,16,shadow);
    shape([-13,-10,-7,-17,9,-14,13,-10,11,15,-9,16,-14,6],iron,ink,2);
    rivet(-6,-9);rivet(5,9);
    oval(0,0,6,9,pit,brass,3)
   })
  };
  const X=scene?0:-71,end=scene?45:71;
  if(!scene)pair(()=>{
   for(let i=-1;i<2;i++){
    const y=i*31;shape([67,y-14,84,y-17,112,y-14,112,y+15,70,y+15],slab,ink,1.8);
    line('#ac9b80',1.4,69,y-12,84,y-15,108,y-12)
   }
  });
  anchor(X);if(!scene)anchor(end);
  line(shadow,4,X,4,end,4);
  for(let i=0;i<=(scene?5:16);i++){
   const x=X+i*8.8;
   oval(x,0,6.8,i%2?1.9:4,null,ink,3.9);
   oval(x,0,6.8,i%2?1.9:4,null,i%2?'#9c7349':'#e9b363',1.6)
  }
  if(fine){const v=(beat+.27)%1;alpha(sin(PI*v),()=>spark(X+(end-X)*v,-2,5,ivory))}
  return
 }
 if(id==='dart_maw'){
  const u=t%3/3,blink=1-Math.pow(max(0,-cos(T*u)),8),look=scene?.gaze??sin(t*1.8);
  shade(34,36);
  shape([-37,-29,-25,-42,25,-41,37,-29,34,27,20,41,-22,41,-35,28],slab,ink,2.3);
  pair(()=>{
   path('M13 -21 L32 -32 L34 -7 L23 7 L13 0Z',brass,ink,1.8);
   path('M18 5 L29 -3 L28 21 L15 31 L3 29Z','#7c755f',ink,2);
   if(fine){line('#c6ad89',2,30,0,26,16,17,24);rivet(24,-17)}
  });
  path('M-26 -19 Q0 -43 26 -19 Q0 7 -26 -19Z',pit,'#b69e74',2.5);
  at(0,-18,0,()=>{
   g.scale(1,.14+.86*blink);oval(7*look,0,11,10,'#a9cc74','#436355',2);
   dot(7*look,0,5,pit);dot(7*look-3,-4,2.4,ice)
  });
  oval(0,15,15,12,ink,brass,4);oval(0,15,11,5+4*(1-blink),pit,'#4c382d',2);
  if(fine)pair(()=>{shape([6,7,11,9,6,16],ivory,ink,1.1);line('#d5af74',1.6,2,34,16,34,24,27)});
  if(!scene&&u>.44&&u<.67)at(0,15+(u-.44)*300,PI/2,()=>bolt(0,0,.37));
  return
 }
 if(id.endsWith('_gate')||id.startsWith('regent_door')){
  const kiln=id.includes('kiln'),sump=id.includes('sump'),bones=id.includes('ossuary'),den=id.includes('kennel');
  const tomb=id.startsWith('regent'),royal=tomb||id==='sepulcher_gate',sand=royal||id==='vault_gate';
  const cap=sump?'#c3dc77':kiln?'#ffac53':den?'#ec9a4c':bones?'#ffe6ae':'#ffe17e';
  const fill=sump?'#587066':kiln?'#944739':den?'#743e32':bones?'#998276':royal?'#d0af72':'#b18353';
  const trim=sump?'#8eaf76':kiln?'#e1804c':den?'#ba7b48':bones?'#d7bf9c':'#ffe6ac';
  const throat='M-34 22 L-32 -14 Q-29 -41 0 -40 Q30 -39 33 -15 L35 23 L22 34 L-19 34Z';
  if(fine){
   Patina.foot(g,id.replace('_open',''),sand?'shell':den?'earth':sump?'heath':kiln?'forge':'crypt',0,22,51);
   for(const sign of [-1,1])at(44*sign,5,0,()=>{
    g.scale(sign,1);
    shape([-8,-14,6,-10,16,16,21,22,18,27,-7,29],fill,ink,1.5);
    shape([2,-3,12,18,18,22,6,22],'#2b16255c');
    line(trim,1.38,-2,-3,3,18,13,22);
    line('#392730b8',1.25,11,9,5,13,9,18)
   })
  }
  shade(55,40);rubble(0,7,66,44,59,[fill,'#503538',trim]);
  wash(0,25,68,34,sand?'#e3b86eaa':'#2d2023af');
  path(throat,pit,ink,7);
  // Fade the stair treads into the throat. A broad open apron reads from above.
  for(let j=0;j<6;j++){
   const y=1+j*7,w=19+j*2.2;
   alpha(.19+j*.116,()=>{
    shape([-w,y,w,y,w+3,y+7,-w-2,y+7],fill,ink,1.65);
    line(trim,1.1,-w+2,y+1,w-3,y+1);
    if(fine)line('#422d3394',1.2,3-6*(j%3),y+1,4-6*(j%3),y+5)
   })
  }
  if(sump){
   path('M-17 -2 Q-9 16 -19 28 Q-34 45 -48 47 C-21 56 17 51 25 40 Q9 12 17 -2Z',grad(0,0,1,52,'#142a27','#739859','#3a694ba1'),null);
   for(let j=0;j<9;j++){const v=(t*.38+j*.276)%1;
    alpha(sin(PI*v),()=>arc(-21+j*4,v*49,-14+j*4,v*49+4,-10+j*4,v*49,cap,1.3))}
  }
  if(!sand&&!den){
   // Stagger voussoirs against the circular throat.
   for(let j=0;j<11;j++)at(0,-3,(j-5)*PI/11,()=>{
    const H=42+3*n();
    shape([-6,-H,6,-H,4,-31,-4,-31],j%2?fill:Wild.mix(fill,ink,.21),ink,1.5);
    if(fine)line(trim,1.4,-5,-H+2,4,-H+2)
   })
  }
  if(tomb){
   const open=scene?(scene.slide??Number(id.endsWith('open'))):min(1,max(0,.5-.82*cos(PI*t/3)*(id.endsWith('open')?-1:1)));
   g.save();g.beginPath();g.rect(-31,-36,62,69);g.clip();
   pair(()=>{
    g.save();g.translate(30*open,0);
    box(0,-35,31,68,band(30,'#fff1c5','#d4b782','#886048'),ink,1.6);
    box(21,-31,6,59,'#284556',ink,1.2);
    path('M0 -23 Q19 -25 19 -5 L15 10 L13 25 H0Z','#203e51',ink,1.4);
    for(let i=0;i<6;i++)line(gold,1.5,1,-15+i*6,15-i*.6,-12+i*6);
    path('M0 -16 Q12 -16 10 -6 L8 2 L0 9Z',brass,ink,1.3);
    line(ink,1.8,2,-6,7,-7);line(ink,1.2,1,1,4,1);
    if(fine)line(ink,1.4,0,-27,0,31);
    g.restore()
   });
   g.restore()
  }
  pair(sign=>{
   if(den){
    path('M26 -32 L41 -35 L48 32 L33 38Z',band(44,'#512b28','#bc6942','#773529'),ink,2.5);
    line(trim,1.4,31,-22,36,17,40,28);
    for(const y of [-19,14]){box(29,y,16,7,iron,ink,1.7);rivet(36,y+3,1.8)}
    if(fine)at(30,8,.12*sin(t*2+sign),()=>{
     line(ink,3,0,-20,0,0);oval(0,0,7,9,null,ink,5);oval(0,0,7,9,null,brass,2.5);rivet(0,10,2.4)
    });
    return
   }
   if(sand){
    shape([25,-33,42,-35,54,36,29,37],grad(25,0,53,0,trim,fill,'#835940'),ink,2.2);
    if(royal)shape([30,-29,36,-30,44,30,34,30],'#285766',ink,1.6);
    for(let j=0;j<4;j++){
     const y=-21+14*j;line(royal?gold:'#704930',1.5,32+j,y,39+j,y);
     if(fine&&royal)line(gold,1.3,35+j,y+3,39+j,y+6,35+j,y+7)
    }
    box(27,28,26,10,fill,ink,1.7);line(trim,2,28,29,50,29);
    if(!tomb)flame(38,27,royal?.66:.49);
    else for(const y of [-13,16]){
     const v=scene?Number(id.endsWith('open')):min(1,max(0,.5-.82*cos(PI*t/3)*(id.endsWith('open')?-1:1)));
     dot(37,y,5.8,ink,gold,1.7);
     if(v>0)alpha(v,()=>{wash(37,y,14,14,'#ffdb62ab');dot(37,y,3.8,pearl)})
    }
    return
   }
   for(let j=0;j<4;j++){
    const y=-7+j*11;
    shape([29,y,44,y-2,48,y+9,30,y+11],j%2?fill:slab,ink,1.6);
    if(fine)line(trim,1.4,31,y+1,43,y)
   }
   if(kiln){
    box(27,-16,10,48,iron,ink,1.9);
    for(const y of [-10,2,14,26])rivet(32,y,2);
    flame(39,31,.92)
   }
   if(bones){
    for(let i=0;i<3;i++){
     const y=23-i*14;
     arc(42,y,16,y+2,22-i*4,y-26,ink,7);arc(42,y,16,y+2,22-i*4,y-26,ivory,4.4);
     dot(41,y,3.6,ivory,ink,1.1)
    }
   }
   if(sump){
    for(const x of [11,21,28]){const y=-(30-x*.45);
     shape([x,y,x+4,y,x+4,y+14,x+2,y+10,x,y+16],iron,ink,1.2)}
    arc(5,-32,40,-29,32,12,ink,7);arc(5,-32,40,-29,32,12,'#79a789',3.7);
    if(fine)for(let j=0;j<8;j++)oval(34+13*n(),25+n()*13,2.5,4+n()*5,'#7f9e49',ink,1,j*.5)
   }
  });
  if(den){
   path('M-48 -24 L-4 -51 L46 -30 L42 -19 L0 -33 L-43 -13Z','#713c30',ink,2.6);
   line(trim,2,-44,-24,-5,-48,42,-29);
   pair(()=>{for(const x of [10,22,34])shape([x-5,x*.39-34,x+4,x*.39-31,x-4,x*.39-17],ivory,ink,1.4)});
   skull(0,-36,10)
  }else if(bones){
   pair(()=>{arc(0,-45,18,-56,34,-29,ink,7);arc(0,-45,18,-56,34,-29,ivory,4.4)});
   skull(0,-38,13)
  }else if(sand){
   path('M-49 -44 H49 L42 -29 H-42Z',grad(0,-44,0,-29,trim,fill,'#664433'),ink,2.2);
   line(ink,2,-43,-35,43,-35);
   if(royal){
    pair(()=>{shape([0,-40,40,-44,29,-31,9,-30],'#255066',ink,1.4);
     if(fine)for(let j=0;j<6;j++)line(gold,1.55,10+j*5,-40-j*.43,8+j*4,-32)});
    dot(0,-38,10,brass,ink,2);dot(0,-38,6,'#a64b2a',ivory,1.3);if(fine)spark(-3,-41,3+p,pearl)
   }else{
    line(ivory,2,-45,-42,43,-42);box(-7,-45,15,18,brass,ink,1.8);rivet(0,-36,3)
   }
   if(fine)rubble(-27,39,40,7,19,['#d89953','#eed08a','#8d633e'])
  }else if(kiln){
   path('M-20 -44 L-12 -50 H13 L19 -44 L11 -29 H-12Z',iron,ink,2);
   for(let i=-1;i<=1;i++)line('#ff8636',2.5,i*7,-43,i*6,-34);
   if(fine)flame(0,-34,.68)
  }
  alpha(.62+.18*p,()=>wash(0,8,39,26,cap+'58'));return
 }
 if(id.startsWith('regent_brazier')){
  const lit=id.endsWith('lit'),heat=scene?Number(lit):min(1,max(0,.52-.78*cos(PI*t/2.4)*(lit?-1:1)));
  shade(33,28);
  at(0,9,0,()=>{
   spin(10,0,()=>{path('M-9 -21 Q-12 -31 0 -38 Q13 -32 9 -20Z',brass,ink,1.6);
    if(fine)line('#744134',1.45,0,-34,0,-23)});
   dot(0,0,30,iron,ink,2.4);ring(27,gold,2);dot(0,0,24,pit);
   for(let j=0;j<24;j++){
    const a=j*2.4,r=21*sqrt(j/24),x=cos(a)*r,y=sin(a)*r;
    flake(x,y,6,5,Wild.mix(j%2?'#69606a':'#433946',j%2?'#ffc450':'#ee5325',heat),n,a)
   }
   if(fine)spin(8,.3,()=>rivet(0,27,1.5));
   if(heat)alpha(heat,()=>{g.scale(.4+.6*heat,.4+.6*heat);wash(0,-9,48,50,'#ffc03daa');flame(0,-2,1.85,'#ffac23')})
  });return
 }
 if(id==='gate_stair'){
  rubble(0,1,62,54,53,['#463844','#724336','#b9613a']);
  for(let j=0;j<7;j++){
   const w=43-j*1.7,y=34-j*12,offset=n()*4;
   shape([-w,y,w+offset,y-1,w+5,y+10,-w-3,y+11],iron,ink,1.7);
   line('#978997',1.3,-w+2,y+1,w-1,y);
   if(fine){line('#211623',1.7,(j%2?16:-21)+offset,y,(j%2?13:-24)+offset,y+6,(j%2?18:-19)+offset,y+9);
    const x=sin(2.3*j)*17;
    alpha(.72+.24*sin(3*t+j),()=>{line('#ff8a38',1.5,x-10,y+10,x+13,y+9);wash(x,y+10,25,9,'#ff762c82')})}
  }
  if(fine)pair(()=>{for(let j=0;j<14;j++)flake(41+n()*8-j*.61,41-j*6,4+n()*6,3+n()*3,'#533735',n,n())});return
 }
 if(id==='levin_scar'){
  wash(0,0,67,52,'#141228bf');
  spin(8,.17,()=>{
   const x=n()*27-14,y=29+19*n();
   const v=[0,0,-4,11,x,17,x-6,23,x+2,y];
   line('#423037ce',7,...v);line(pit,4,...v);if(fine)line('#5fa1c3',1.6,...v);
   if(fine){line(ink,2.4,x,17,x+8,23,x+10,y*.83);alpha(.5+.49*sin(t*3+x),()=>line(ice,1.3,-4,11,x,17,x-6,23))}
  });
  rubble(0,0,24,22,22,['#32303d','#4e4454','#55829a']);wash(0,0,15,15,'#94d7ffa3');return
 }
 if(id==='heat_shimmer'){
  const c=draw.scratch??=document.createElement('canvas'),w=g.canvas.width,h=g.canvas.height;
  if(!scene){if(c.width!==w||c.height!==h){c.width=w;c.height=h}c.getContext('2d').drawImage(g.canvas,0,0)}
  const mat=g.getTransform();
  if(!scene)for(let y=-38;y<=36;y+=2){
   const x=60*sqrt(max(0,1-(y/39)**2)),d=sin(y*.36+t*4)*2.4;
   if(x>1)g.drawImage(c,mat.e-mat.a*x,mat.f+mat.d*y,x*2*mat.a,2*mat.d,-x+d,y,2*x,2.1)
  }
  wash(0,4,63,40,'#ffbb4537');
  for(let j=0;j<13;j++){
   const u=(t*.32+j*.45)%1,x=n()*84-42,y=36-u*71,s=sin(j+t*4)*4;
   alpha(.7*sin(PI*u),()=>{arc(x-12,y,x,y+s,x+14,y-3,'#fff4ba',1.1);if(fine)dot(x+4,y-3,1.35,'#fff2ba')})
  }
  return
 }
 if(id==='roost_mast'){
  if(fine)Patina.foot(g,id,'shell',-12,24,32);
  rubble(-10,28,32,12,31,['#815633','#9f794b','#cdaa69']);
  oval(0,29,30,9,shadow);box(-21,-42,8,78,brass,ink,2);
  for(const y of [-32,-25,15,23,27])line(ink,2.6,-22,y,-12,y-2);
  path('M-29 -37 L-18 -55 L-6 -37 L-17 -30Z',brass,ink,1.8);rivet(-17,-41,3);
  const j=sin(4*t)*5,k=cos(t*3)*5;
  path('M-12 -34 Q4 -42 23 '+(-31+j)+' T61 '+(-26+k)+' Q42 -20 48 '+(-13+j)+' Q34 -15 38 0 Q21 -8 22 '+(10+k)+' Q8 3 -12 17Z',band(42,'#af662a','#f9c567','#fff0b4','#b5783b'),ink,2);
  if(fine){
   arc(-11,-28,10,-35,54,-25+k,'#8d4c2a',1.7);
   for(let i=0;i<4;i++)arc(-9,9,3+i*8,-18,8+13*i,-30+i+k*.5,'#934b28',1.4);
   line(pearl,1.55,-9,-33,5,-35,18,-32+j);
   for(let i=0;i<4;i++)rivet(-12,-26+12*i,1.6)
  }return
 }
 throw Error('Unhandled trial '+id)
}
function world(g,d,t,hero,slide){
 const id=d.kind,k=spans[id]?1:d.radius/(id==='ruin_dart'?39:44);
 g.save();g.translate(d.pos.x,d.pos.y);g.scale(k,k);
 if(id.endsWith('_body')||['ruin_tripwire','ruin_dart','gate_stair','titan_ice','titan_fire','titan_rift'].includes(id))g.rotate(d.rot||0);
 const gaze=hero?Math.max(-1,Math.min(1,(hero.x-d.pos.x)/145)):0;
 draw(g,id,3,t,{pos:d.pos,rot:d.rot,gaze,slide});g.restore()
}
return {draw,world,ids}
})();
