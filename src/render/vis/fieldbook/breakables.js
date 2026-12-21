import { Linework } from './linework.js';
import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Edges } from './edges.js';
import { Lapidary } from './lapidary.js';
import { Forge31 } from './forge31.js';
import { Refit } from './refit.js';
import * as Relief from '../worldRelief';
import * as Chimes from './materials';
// Read the material from above: light on the north-west lip, contact
// shadows under the south-east foot. Variants are stable per placement.
export const Breakables=(()=>{
const {sin,cos,min,max,PI}=Math,T=PI*2,ink='#241c29',deep='#171321',warm='#ffedbc',cold='#ceeefc',gold='#eeb450';
const ids=new Set(["cobble_heap","masonry_heap","cairn_tumble","mudbrick_tumble","collapsed_shoring","siege_gabion","alabaster_plinth_wreck","ossuary_bone_stack","silken_web_cocoon","bog_wicker_effigy","hollowed_rot_stump","tallow_pitch_jar","wicker_grain_hamper","rime_glazed_ewer","gloam_lantern_gourd","embalmer_canopic_jar","cracked_slag_crucible","barnacle_amphora","amber_resin_nodule","sanguine_blister","peat_grub_mound","brood_chitin_clutch","singing_calcite_cluster","charged_fulgurite_reed","chime_porcelain_vessel","cobble_scree","face_rubble","mudbrick_scree","shoring_litter","driftwood_litter","alabaster_scree","tar_slick_puddle","gloam_pollen_patch","debris_clay","debris_glass","debris_rubble","debris_splinters","debris_pulp","debris_rime","debris_bone","debris_scraps"]);
function draw(g,id,phase,t=0,seed=285,d){
 const revised=phase===3&&Refit?.cracks.has(id);
 let old=false;
 if(revised){
  const cut=Refit.cut(id,d);
  if(id==='singing_calcite_cluster'){
   return Relief.calcite(g,{pos:{x:0,y:d?.pos?0:32},radius:d?.pos?33:30,kind:id},'all',t)
  }
  if(id==='mudbrick_tumble'||id==='masonry_heap')return Relief.fieldStock(g,id,cut);
  if(id==='ossuary_bone_stack'&&cut===0)return Refit.bundle(g);
  old=id==='cairn_tumble'||id==='hollowed_rot_stump'||id==='alabaster_plinth_wreck'||id==='sanguine_blister'&&cut===0
 }
 if(!old&&phase===3&&Forge31?.paint(g,id,t,{seed}))return;
 if(!old&&phase===3&&Lapidary?.paint(g,id,t,null))return;
 for(const ch of id)seed=(Math.imul(31,seed)+ch.charCodeAt(0))|0;
 const {dot,oval,shape,grad,line,arc,at,wash,alpha,flake}=old?Refit.tools(g):Edges.tools(g),fine=phase===3,n=Wild.rand(seed),u=sin(t*3.5);
 const mix=Wild.mix,band=(w,...s)=>grad(-w,0,w,0,...s),brass=band(21,'#734028','#ffc565','#ffea92','#be742c','#643331');
 const wood=band(17,'#683628','#ce8741','#99542e','#46242a');
 function path(data,f,s=ink,w=1.8){
  const q=new Path2D(data);
  if(f){g.fillStyle=f;g.fill(q)}if(s&&Linework)Linework.stroke(g,f,s,old?w*.56:w,q);else if(s){g.strokeStyle=s;g.lineWidth=old?w*.56:w;g.stroke(q)}
 }
 function pair(f){for(const i of [-1,1])at(0,0,0,()=>{g.scale(i,1);f(i)})}
 function bed(x,y,w,h){
  wash(x+4,y+4,w*1.62,h*1.58,'#1a102684');oval(x+4,y+5,w,h,'#21132061')
 }
 function stud(x,y,r=2){dot(x,y,r,'#b77642',ink,1.2);dot(x-.6,y-.8,r*.56,warm)}
 function gleam(x,y,r,c){
  wash(x,y,2.8*r,2.8*r,c+'98');
  shape([x-r,y,x-1,y-1,x,y-r*1.45,x+1,y-1,x+r,y,x+1,y+1,x,y+r*1.45,x-1,y+1],c)
 }
 function seam(col,w,...pts){line(ink,w+2.4,...pts);line(col,w,...pts)}
 function rib(y,w,r,col=gold){
  arc(-w,y,0,y+r,w,y,ink,4.5);arc(-w,y,0,y+r,w,y,col,2.15);
  if(fine)arc(-w+2,y-.35,-w*.43,y+.45*r,0,y+r*.5,warm,.9)
 }
 function rim(x,y,w,h,f,c,b=3){
  oval(x,y,w,h,f,ink,2.1);
  oval(x,y+.5,w-b,h-b*.68,c,ink,1.25);
  if(fine)arc(x-w+2,y-1,x-w*.76,y-h,x,y-h+.92,mix('#f6ecc9',gold,.26),1.25)
 }
 function grit(w,h,col,count=25){
  if(!fine)return;
  for(let i=0;i<count;i++){
   const a=T*n(),r=.68+n()*.49,x=w*cos(a)*r,y=h*sin(a)*r,v=1+n()*3;
   flake(x+1,y+1,v*1.8,v,ink+'8b',n);
   flake(x,y,v*1.6,v,col,n)
  }
 }
 const peat=id==='peat_grub_mound';
 const sand=['mudbrick_tumble','mudbrick_scree'].includes(id),white=id.startsWith('alabaster'),slate=id==='face_rubble'||id==='masonry_heap';
 function rock(x,y,w,h,turn,kind=slate||sand||white?1:0){
  const r=n(),a=peat?'#52311d':sand?'#ad5837':white?'#bcb5a8':slate?'#787882':'#898079',b=peat?'#a67542':sand?'#ffd586':white?'#fffbee':slate?'#bcb39d':'#cdc099';
  const mid=mix(a,b,r*.46),hi=mix(mid,b,.64),lo=mix(mid,ink,.46);
  at(x,y,turn,()=>{
   const l=kind?w*.83:w*(.3+.23*n()),z=.27*h;
   const hull=[-w,-h*.2,-l,-h*.94,w*.58,-h,w,-h*.53,w*.93,h*.43,w*.51,h,-l,h*.87,-w*.95,h*.4];
   oval(2,h*.41,w,h*.88,ink+'61');
   shape(hull,lo,ink,w<8?1.16:1.9);
   shape([-w+1,-.2*h,-l+1,-h*.94+1,w*.56,-h+1,w-.9,-.53*h,w*.55,z,-l*.7,.42*h],mid);
   shape([-w+1,-.2*h,-l+1,-.94*h+1,w*.49,-h+1,-l*.72,-h*.37],hi);
   if(fine&&w>8){
    line(mix(ink,mid,.33),1.1,w*.52,z,w*.39,h*.77);
    if(r>.55)line(lo,1.18,-l*.24,-h*.82,-l*.42,-z,0,0,-1,z);
    if(sand)for(let j=0;j<4;j++)line(hi,.87,-w*.74+j*3,-2+j%2,-w*.59+j*3,j%2)
   }
  })
 }
 function plank(x,y,len,width,tilt,grey=false){
  at(x,y,tilt,()=>{
   const L=len/2,W=width/2,hi=grey?'#e1d5b8':'#ffcb7b',mid=grey?'#8b9595':'#a96739',lo=grey?'#424e5a':'#532d20';
   shape([-L,-W,-L+len*.9,-W,L,-.47*W,L*.7,-.3*W,L*.95,.42*W,L*.51,.32*W,L*.82,W,-L*.84,W,-L,.52*W],
    grad(0,-W,0,W,hi,mid,lo),ink,1.65);
   if(fine){line(lo,1,-L*.74,0,1,-1,L*.73,0);line(hi,1,-L*.7,-W+2,L*.68,-W+2)}
  })
 }
 function bone(x,y,a,l,r){
  at(x,y,a,()=>{
   const ivory='#e5d7b1';
   seam(ivory,r*1.7,-l,0,0,-1,l,0);
   for(const j of [-l,l]){
    for(const q of [-1,1])dot(j,q*r*.68,r,ivory,ink,1.13);
    oval(j,0,r*.82,r*1.28,ivory)
   }
   if(fine)line('#fff3d6',1.24,-l,-.42*r,1,-r,l*.8,-r*.46)
  })
 }
 function coil(x,y,w,h){
  at(x,y,0,()=>{
   for(let j=-3;j<=3;j++)seam(j%2?'#cb8941':'#98552c',2.5,w*j*.3,-h,w*j*.29,h);
   for(let j=0;j<6;j++){
    const Y=h*(j*.35-.85);
    arc(-w,Y,0,Y+9,w,Y,ink,5.4);arc(-w,Y,0,Y+9,w,Y,j%2?'#b27334':'#d99e54',3.6);
    if(fine)for(let i=0;i<5;i++){
     const X=w*(-.77+i*.36)+(j%2)*2,V=Y+4.5*(1-X*X/w/w);
     line('#704123',1.6,X,V-1.4,X+1,V+1.4)
    }
   }
  })
 }
 if(id==='tar_slick_puddle'&&fine){
  Chimes.paintPitch(g,t,seed,58);return
 }
 if(id==='gloam_pollen_patch'||id==='tar_slick_puddle'){
  const tar=id==='tar_slick_puddle',col='#76ffd2';
  for(let j=0;j<8;j++){
   const a=j*2.4,r=j*5,X=1.22*r*cos(a),Y=.83*r*sin(a);
   wash(X,Y,40,26,tar?'#220e2198':'#0df59d63');
   if(tar)oval(X,Y,23-j,15-j,'#170f1e',null,0,.3*sin(a));
   else wash(X,Y,30,22,'#40f49c66')
  }
  if(tar)path('M-45 0 C-46 -24 -14 -10 -15 -28 Q5 -34 20 -18 C43 -16 50 -2 32 13 Q24 31 1 22 C-16 48 -51 20 -45 0Z',grad(0,-24,8,24,'#51405b',deep,'#342237'),deep,1);
  else for(let i=0;i<55;i++){
   const x=n()*80-40,y=n()*48-24,v=(t*.34+i*.69)%1;
   wash(x,y,12,8,'#b6f57768');dot(x,y,1.3+n(),i%2?col:'#efffa1');
   if(fine&&i%4===0)alpha(sin(PI*v),()=>gleam(x+v*7,y-v*25,3.4,col))
  }
  return
 }
 const fragments=id.startsWith('debris_')||id.endsWith('_litter')||id.endsWith('_scree')||id==='face_rubble';
 if(fragments){
  const woodBits=/splinters|litter/.test(id),pulp=id==='debris_pulp',shard=/clay|glass|rime/.test(id);
  const base=pulp?'#bb4351':sand?'#ce8546':woodBits?'#b68352':white?'#e7ddbd':'#bdb4a4';
  wash(0,3,63,41,'#26192079');grit(51,32,base,32);
  for(let j=0;j<(fine?15:10);j++){
   const a=j*2.4+.95*n(),r=Math.sqrt(j/15)*(.68+n()*.56),x=r*45*cos(a),y=r*29*sin(a),w=10-r*6+n()*5;
   if(id==='driftwood_litter'){
    if(j%3===0)at(x,y,a*.5,()=>{
     path('M-24 4 Q-9 -8 10 -3 L23 -9 13 1 22 4 Q-2 2 -17 9Z','#98a29d',ink,1.6);
     arc(-19,5,-7,-2,9,-1,'#dddcc6',1.6)
    });else plank(x,y,1.6*w,4,a*.5,true)
   }else if(woodBits)plank(x,y,2.9*w,j%3?4:7,a*.52);
   else if(id==='debris_bone'){
    if(j%3===0)bone(x,y,a,w,2.55);
    else at(x,y,a,()=>{arc(-w,0,0,-12,w,1,ink,4.8);arc(-w,0,0,-12,w,1,'#e8d6b5',2.85)})
   }else if(shard){
    const clay=id==='debris_clay',rime=id==='debris_rime';
    at(x,y,a,()=>{
     const col=clay?'#c26842':rime?'#78c8eb':'#87d9c9bc';
     shape([-w,1,-w*.48,-w*.6,w,-w*.41,w*.48,w*.6,0,w*.4],col,ink,1.56);
     line(clay?'#ffbb74':'#edfffb',1.55,-w*.7,1,-w*.4,-w*.45,w*.8,-w*.34);
     if(j%3===0)arc(-w*.74,0,0,w*.61,w*.6,0,clay?'#76312a':'#ebfffd',2.2)
    })
   }else if(pulp){
    wash(x,y,w*2,w*1.3,'#8d1325b8');flake(x,y,w*1.8,w,'#8e213b',n,a);
    arc(x-w*.45,y,x,y-4,x+3,y,'#ff8586',1.35)
   }else if(id==='debris_scraps')at(x,y,a,()=>{
    shape([-w,-6,0,-3,w,-5,w*.68,6,2,3,0,7,-3,3,-w,5],j%2?'#93513a':'#717365',ink,1.45);
    if(j%4===0)rim(0,0,6,4,brass,ink,2)
   });
   else{
    if(id==='cobble_scree'){
     oval(x+1,y+1,w*.81,w*.56,'#716458',ink,1.28,a);oval(x-1,y-1,w*.68,w*.41,'#b39c7a',null,0,a)
    }else rock(x,y,w,w*(slate?.42:.63),slate?a*.14:a);
    if(sand)line('#dfb25e',1.2,x+3,y+4,x+10,y+5);
    if(white&&j%3===0)line(gold,1.6,x-4,y,x+3,y+2)
   }
  }
  if(id==='shoring_litter')for(const x of [-15,26]){seam('#9e9fab',1.6,x,17,x-6,9,x-6,3);stud(x,17)}
  return
 }
 bed(0,8,37,24);grit(44,30,sand?'#c98753':'#a69170');
 if(['cobble_heap','cairn_tumble','mudbrick_tumble','masonry_heap','collapsed_shoring','siege_gabion','alabaster_plinth_wreck'].includes(id)){
  if(fine)Patina.foot(g,id,id==='mudbrick_tumble'?'shell':id==='cairn_tumble'?'earth':id==='siege_gabion'?'yard':'quarry',0,14,44);
  if(id==='cairn_tumble'&&fine){
   // Offset courses and a slipped capstone, like the cairns along the trail.
   for(const [x,y,w,h,a] of [[-5,20,31,13,.09],[8,8,27,12,-.19],[3,-5,24,10,.13],[9,-16,19,9,-.07],[5,-25,12,8,.25],[-30,19,12,10,-.26],[-41,28,6,4,.21],[33,23,8,5,.1]])rock(x,y,w,h,a,0);
   Patina.plate(g,-11,1,32,534,({leaf,stroke,chip})=>{
    stroke('#42442d',1.43,-5,-3,-3,2,4,5,8,5);
    for(let j=0;j<7;j++)leaf(-4+j*1.4,2+sin(j),j*.86,3.2+j*.33,j%2?'#737e42':'#95a355');
    for(let i=0;i<6;i++)chip(20+i,22+sin(i*2)*2,1+i%2,'#7a8243')
   })
  }else if(id==='cairn_tumble'){
   for(let j=0;j<6;j++)rock(-4+9*n(),24-11*j,35-4.2*j,9+2*n(),n()*.3-.15,0);
   rock(1,-39,8,6,.05);rock(36,14,10,8,-.22)
  }else if(id==='collapsed_shoring'){
   for(let j=0;j<6;j++)rock(-30+10*j,3+16*sin(j*2),14,13,n());
   plank(-24,0,76,16,-1.21);plank(14,-3,81,18,.97);plank(2,10,98,16,-.32);
   at(1,10,-.32,()=>{for(const x of [-28,26]){shape([x-4,-9,x+4,-9,x+4,9,x-4,9],'#717582',ink,1.7);stud(x,1)}})
  }else if(id==='siege_gabion'){
   coil(0,2,34,28);rim(0,-21,36,19,wood,deep,4);
   for(let j=0;j<10;j++)rock(24*cos(j*2.4)*n(),-19+10*sin(j*2.4),9+n()*4,8,n());
   for(let i=-2;i<=2;i++){const x=15*i,y=11-2*i*i;plank(x,y,47,5,1.55);stud(x,y+8,1.75)}
   rib(19,34,12,'#e1af64')
  }else if(white){
   for(let j=0;j<8;j++)rock(35*cos(j*2.4),19*sin(j*2.4),11,8,j);
   rock(0,17,36,15,-.07,1);rock(2,5,31,13,-.06,1);
   shape([-20,4,-19,-24,-12,-35,1,-23,8,-38,19,-31,20,4,0,11],'#ebdec4',ink,2);
   for(let i=-2;i<3;i++)seam('#b4ab97',2,i*7,-21+n()*5,i*7,3);
   rib(2,22,10);line(ink,2,-12,-34,-3,-14,-8,-7)
  }else if(slate||sand){
   for(let j=0;j<3;j++)for(let i=-1;i<2;i++){
    if(j===2&&i===1)continue;
    rock(i*(sand?24:27)+(j%2?5:-4),22-17*j+(n()-.5)*5,15+n()*3,10+n()*2,(n()-.5)*(sand?.61:.32),1)
   }
   rock(5,-27,sand?17:32,11,sand?.34:-.22,1);
   if(slate)line(ink,2,-4,-36,3,-28,-1,-24,5,-18)
  }else{
   for(let j=0;j<17;j++)rock((1-j/23)*39*cos(j*2.4),19*sin(j*2.4)-j*.67,9+n()*9,7+n()*8,n()*.5-.25)
  }
  return
 }

 if(id==='ossuary_bone_stack'){
  for(let j=0;j<9;j++)bone(-4+8*n(),j*6-24,n()*.55-.28,23+11*n(),3.8);
  for(const x of [-18,15]){
   seam('#a07145',4,x,-27,x+3,0,x-1,29);
   if(fine)for(let j=0;j<8;j++)line('#f0cc89',1,x-1,j*7-23,x+3,j*7-25)
  }
  at(0,-8,.2,()=>{
   path('M-12 9 C-31 -27 23 -33 17 1 L14 9 8 11 6 18 -8 18 -9 12Z',band(16,'#b9a582','#fff2cb','#ae977e'),ink,2.5);
   pair(()=>{oval(8,2,5,6,deep);line(ink,1,-4,14,-4,18)});
   shape([-3,10,0,5,3,10],ink);line(ink,1.5,4,-18,2,-13,5,-11,1,-7)
  });return
 }
 if(id==='silken_web_cocoon'){
  const silk='#ecf6f4';
  for(let i=0;i<12;i++){
   const a=i*T/12,x=cos(a),y=sin(a);
   arc(16*x,18*y,34*x,24*y,56*x,45*y,silk+'c9',1.35);
   arc(45*x,38*y,22*x,22*y,45*cos(a+.53),38*sin(a+.53),silk+'95',1)
  }
  at(0,0,.37,()=>{
   path('M-5 -44 Q-34 -12 -20 22 Q-1 53 16 29 Q37 -1 -5 -44Z',grad(-16,-25,11,31,silk,'#80949e','#515369'),ink,2.15);
   shape([-8,-20,4,-29,10,-7,-2,15,-13,4],'#214842',ink);
   for(let j=-1;j<2;j++){dot(j*4,-6+j*5,3.6,'#62ffba');wash(j*4,-6,15,17,'#77ffc958')}
   for(let j=0;j<14;j++){
    const y=-34+j*4.7,w=Math.sqrt(1-y*y/1600)*(j<5?17:23);
    arc(-w,y,0,y+12,w,y+(j%2?-8:6),j%2?'#8a9ab3':silk,j%2?2:2.8)
   }
  });return
 }
 if(id==='bog_wicker_effigy'){
  for(let i=-4;i<=4;i++)plank(i*4,14,49,6,1.58-i*.13);
  pair(()=>{plank(25,-13,65,8,-1.1);plank(16,-5,57,6,-.6)});
  for(let y=6;y<17;y+=4)rib(y,16,6,'#a1ad54');
  shape([-25,-23,0,-38,25,-23,17,-3,0,8,-17,-4],wood,ink,2.3);
  for(let j=-2;j<=2;j++)seam('#cd8b43',3,j*8,-22,j*4,1);
  pair(()=>{
   shape([3,-12,21,-23,15,-9,6,-6],ink);
   dot(11,-14,2.4,'#cff771');wash(11,-14,9,9,'#bdfe6eb8');
   if(fine)path('M16 -25 Q30 -42 20 -49 Q12 -42 16 -25Z','#8cad4d')
  });
  stud(0,-24,4);return
 }
 if(id==='hollowed_rot_stump'){
  if(old){
   wash(0,9,58,38,'#251622aa');
   for(let i=0;i<8;i++)at(0,4,i*T/8+.2,()=>{
    arc(14,-5,26,13,50,-8,'#573324',3.8);arc(14,-6,26,12,50,-9,'#bd7b47',1.32);
    arc(32,0,39,-13,47,-13,'#f3d5a1',.94);arc(36,-2,43,6,54,3,'#e8c693',.71)
   })
  }
  for(let i=0;i<8;i++)at(0,3,i*T/8,()=>path('M5 -13 Q29 8 48 -10 Q40 4 28 4 L38 11 Q22 5 5 19Z',wood));
  path('M-33 19 L-26 -22 24 -22 36 17 17 26 -5 31Z',wood);
  for(let i=-3;i<=3;i++)line('#492227',2,i*7,-5,i*8,11,i*10,22);
  rim(0,-11,30,21,'#d89a52',deep,8);oval(0,-11,25,18,null,'#65372b',1.45);
  for(let j=0;j<4;j++)at(22+j*3,12-j*8,-.43*j,()=>{
   if(old)arc(-7,1,9,11,16,-1,'#e7b680',4);
   path('M-7 0 Q7 -15 16 -2 Q15 8 -7 0Z','#de7537');arc(-6,0,14,7,15,-2,'#ffe2a0',1.8)
  });return
 }
 if(id==='wicker_grain_hamper'){
  coil(0,5,29,26);rib(25,29,8,'#d49e55');rim(0,-16,32,19,wood,'#9f5c30',4);
  for(let j=0;j<75;j++){
   const a=j*2.4,r=Math.sqrt(n());oval(25*cos(a)*r,-16+13*r*sin(a),3.5,1.9,j%3?'#f4c45c':warm,'#9e6434',.74,a)
  }
  pair(()=>path('M27 -6 Q32 -22 39 -12 Q43 -4 29 3 L30 -1 Q39 -7 35 -11 Q32 -12 32 -4Z','#dda662',ink,1.5));return
 }
 const jug=id==='rime_glazed_ewer',sea=id==='barnacle_amphora',gourd=id==='gloam_lantern_gourd',jar=id==='tallow_pitch_jar',jackal=id==='embalmer_canopic_jar',slag=id==='cracked_slag_crucible',china=id==='chime_porcelain_vessel';
 if(jug||sea||gourd||jar||jackal||slag||china){
  const shell=jug?['#295788','#cdf5ff','#4289bc','#173653']:sea?['#824135','#e49461','#ad5740','#46283c']:jackal?['#826248',warm,'#c5ac7d','#875e47']:
   slag?['#372932','#907a72','#554553','#31252d']:gourd?['#1f3831','#8dc251','#51804d','#24372e']:china?['#8099af','#fffdf4','#b6c4e1','#405883']:['#753e33','#da8952','#a15436','#472539'];
  const glaze=band(26,...shell);
  bed(0,23,25,11);
  if(sea||jug)pair(s=>{
   if(jug&&s<0)return;
   path('M12 -26 C54 -39 43 6 18 8 L17 0 Q45 -22 14 -18Z',glaze,ink,2.2);
   if(fine)arc(18,-25,40,-29,34,-10,shell[1],1.4)
  });
  if(jug||sea){
   path('M-12 -27 Q-8 -14 -22 -6 Q-35 5 -10 33 Q0 38 10 33 Q35 5 22 -6 Q8 -14 12 -27Z',glaze,ink,2.2);
   rib(23,16,7,sea?'#427571':warm);rib(1,25,10,sea?'#4f8884':'#d3faff');
   if(jug){
    path('M-8 -26 L-34 -30 Q-20 -10 -8 -11Z',glaze);rim(0,-27,15,9,glaze,'#245472',3);
    path('M-31 -28 L-8 -31 -7 -22Z','#37759e',null);line(cold,2.1,-32,-29,-22,-20,-12,-17);
    if(fine)for(let j=-2;j<=2;j++)shape([j*8-3,5,j*8+2,5,j*8,12+n()*7],cold,'#426582',.9);
    gleam(-13,-2,4+u,cold)
   }else{
    rim(0,-27,15,8,glaze,'#362335',3.4);
    for(const [x,y,r] of [[9,19,6],[16,15,5],[4,13,4],[11,9,4],[-20,-12,4],[-16,-8,3],[-14,25,4]]){
     oval(x,y+1,r+1,r+1,'#427069',ink,1);
     rim(x,y-2,r,r*.85,'#e4dcc2','#5b645c',r*.55)
    }
   }
  }else if(gourd){
   path('M-17 -5 Q-4 -18 -12 -31 Q-18 -45 4 -45 L14 -42 Q-3 -37 3 -29 Q9 -12 24 -6 Q47 20 19 33 L-13 34 Q-43 17 -17 -5Z',glaze,ink,2.3);
   for(let j=-2;j<=2;j++){
    const x=j*11;
    arc(x*.53,-6,x*1.46,13,x*.7,28,ink,6.5);
    arc(x*.53,-6,x*1.46,13,x*.7,28,'#a2ffcf',3.6+u);
    wash(x,12,13,22,'#6dffc583')
   }
   rib(-21,9,4);line('#d8d468',1.7,-7,-27,-12,-36,2,-41)
  }else if(jackal){
   path('M-19 -14 Q-34 -3 -15 32 Q0 40 15 32 Q34 -3 19 -14Z',glaze,ink,2.2);
   for(const y of [-11,-5,23])rib(y,y===23?18:22,9,'#30988c');
   pair(()=>path('M4 -24 L16 -46 20 -39 18 -14Z','#284749'));
   path('M-19 -19 L-9 -30 9 -30 19 -19 10 -10 5 1 -5 1 -10 -10Z',band(16,'#234750','#408077','#192c39'));
   pair(()=>shape([4,-15,15,-20,10,-13,5,-12],gold,ink,1.1));
   line('#f4c669',1.6,0,-27,0,-7);oval(0,-4,5,3,deep);oval(0,13,5,7,'#1b756f',gold,2)
  }else if(china){
   path('M-34 -14 Q-31 19 -12 22 L-15 31 Q0 36 15 31 L12 22 Q31 19 34 -14Z',glaze,ink,2.2);
   rib(23,15,5,'#3a5796');rib(9,26,8,'#284482');
   rim(0,-15,34,20,'#fff2da',grad(0,-32,0,0,'#1b315f','#526da9','#ccdbeb'),4);
   oval(0,-14,24,12,null,gold,1.6);
   for(let j=-2;j<=2;j++){
    const x=j*13,y=6-j*j*2;
    seam(gold,1.6,x,y,x,y+12);path('M'+x+' '+(y+10)+'l5 6 -5 6 -5 -6Z',brass,ink,1.28)
   }
   gleam(0,-13,5+u,warm)
  }else if(slag){
   path('M-33 -10 L-22 25 -8 32 20 27 34 -10Z',glaze,ink,2.3);
   rim(0,-11,34,21,'#564752',grad(0,-30,0,5,'#aa3927','#ff902e','#ffdd63'),6);
   path('M-33 -18 L-45 -9 -31 -5Z','#e57a2e');
   for(const [x,y,r] of [[-11,-8,4],[8,-14,8],[19,-8,4]])flake(x,y,r*1.6,r,'#63363a',n);
   seam('#ff6625',3.1,4,4,-1,11,7,15,3,29);wash(1,3,38,34,'#ff5e214f');gleam(-15,-13,4+u,warm)
  }else{
   path('M-18 -25 Q-42 2 -18 27 Q0 39 18 27 Q42 2 18 -25Z',glaze,ink,2.35);
   rib(16,25,8,'#d4a15a');rib(21,23,7,'#b57b44');
   rim(0,-24,21,13,glaze,deep,4);arc(-12,-24,-5,-31,4,-28,'#a28897',2);
   path('M-17 -23 Q-15 -12 -5 -16 L10 -21 Q13 -10 17 -12 L16 1 Q11 7 10 -5 Q9 -11 3 -9 L-4 10 Q-9 15 -11 -1 L-12 -12Z','#251928',ink,1.3);
   if(fine)arc(-6,-2,-5,8,-8,8,'#9382a1',1.3)
  }
  return
 }

 if(id==='amber_resin_nodule'){
  if(fine)Patina.foot(g,id,'shell',0,9,39);
  for(let j=0;j<10;j++)rock(30*cos(j*2.4),22*sin(j*2.4),8,7,j);
  path('M-30 10 L-28 -15 -13 -33 9 -41 29 -18 32 8 15 31 -8 32Z',grad(-26,-21,27,19,'#fff59b','#ffb931','#ac441b','#ff8e1b'),ink,2.4);
  at(0,-3,.61,()=>{
   for(let i=-1;i<=1;i++)pair(()=>line('#6b2a1a',1.6,0,i*6,7,i*8,12,i*10-3));
   pair(()=>oval(7,-3,4.5,10,'#8541249b','#82351c',1.3,-.6));oval(0,1,3.8,12,'#683120');dot(0,-10,3,ink)
  });
  shape([-28,-12,-11,-31,6,-37,-12,16],'#fff58491');shape([-26,9,-17,16,2,28,-10,29],'#f88829');
  line('#fff8b8',1.7,4,-36,19,-16,21,11,12,26);
  gleam(-16,-19,4+u,warm);return
 }
 if(id==='sanguine_blister'){
  for(let j=0;j<11;j++)at(0,0,j*2.4,()=>{
   arc(13,6,28,12,49,-4,'#481627',5);arc(13,6,28,12,49,-4,'#cb4450',2.5);
   oval(30,0,9,7,'#902138',ink,1.4)
  });
  if(fine){
   Patina.foot(g,id,'clot',0,-4,41);
   oval(22,-18,18,12,'#a92a47',ink,1.67,-.4);
   arc(20,-26,29,-30,34,-22,'#fe8d79',1.36)
  }
  const w=32+1.35*u;
  oval(0,-2,w,w*.9,grad(-24,-26,20,23,'#ffabb0','#d23b54','#730f2f','#440e2a'),ink,2.3);
  path('M-23 3 Q-24 -24 -5 -24 Q-17 -14 -12 -8Z','#ffd6bd9e',null);
  if(fine)for(let j=0;j<9;j++)at(0,-2,j*T/9,()=>{
   arc(w*.82,0,18,0,9+n()*10,-7,'#5c1b40b2',1.6);line('#f9908988',1.1,23,-1,18,5)
  });
  oval(-8,-16,7,3,'#fff3edbb',null,0,-.6);return
 }
 if(id==='peat_grub_mound'){
  for(let j=0;j<22;j++)rock(cos(j*2.4)*(36-j),sin(j*2.4)*21-j*.4,11,9,n());
  for(let j=0;j<22;j++)flake(34*cos(j*2.4),20*sin(j*2.4),5+n()*6,5,j%2?'#5d672b':'#94874d',n,j);
  for(const [x,y,a] of [[-22,9,1.1],[10,-17,-.58],[16,16,2.7]]){
   oval(x,y,13,9,deep,'#70422d',3,a);
   at(x,y,a,()=>{
    for(let j=0;j<6;j++){
     const X=j*4-5,Y=-8*sin(j*.61+.1*u);
     oval(X,Y,4.3,5.5,j===5?'#b3622c':'#f0d4a1',ink,1.26,.36*j)
    }
   })
  }return
 }
 if(id==='brood_chitin_clutch'){
  for(let j=0;j<24;j++)at(0,0,j*T/24,()=>plank(29,0,25,4,1.1+n()));
  for(const [x,y,a] of [[-18,-13,-.57],[12,-19,.26],[22,8,.8],[-17,14,-.63],[2,6,.06]]){
   at(x,y,a,()=>{
    oval(0,0,13,20,band(13,'#713923','#fdcc60','#a64d21'),ink,2);
    for(let j=-1;j<=1;j++)rib(j*7-3,11,6,'#efb049');
    shape([-6,-15,0,-10,6,-15,2,-5,-2,-5],ink);line('#ffe49a',1.5,-5,-16,-2,-13)
   })
  }return
 }
 const reed=id==='charged_fulgurite_reed';
 for(let j=0;j<9;j++)rock(29*cos(j*2.4),18+13*sin(j*2.4),9,7,n());
 for(const i of [-2,2,-1,1,0]){
  const h=62-Math.abs(i)*13+7*n(),w=reed?5:9;
  at(i*9,20,i*.27,()=>{
   shape([-w,0,-w*.8,-h,w*.87,-h,w,0],band(w,'#376488','#c4ffff','#62b1cc','#224476'),ink,1.8);
   if(reed){
    const side=i<0?-1:1;
    seam('#a2cad9',4,1,-h*.29,side*12,-h*.53,side*10,-h*.81);
    line('#edfbff',1.3,-2,-2,1,-h*.48,-2,-h*.69,1,-h);
    rim(0,-h,w,4,'#d8f6fb',ink,2.3)
   }else{
    shape([-w*.8,-h,1,-h-7,w*.84,-h,2,-h+6],'#d7faff',ink,1.34);
    if(fine)for(let j=0;j<3;j++)line('#effdff',1,-w*.66,-h+12+j*6,3,-h+14+j*6)
   }
   gleam(0,-h,3+u,cold)
  })
 }
 if(reed)line('#e7ffff',1.85,-41,-12,-20,-20+u*4,-23,-13,2,-29,-3,-19,24,-25+u*5,18,-13,39,-15)
}
function world(g,d,t){
 const k=d.radius/33;
 g.save();g.translate(d.pos.x,d.pos.y);g.scale(k,k);
 const seed=Wild.seed(d.pos.x,d.pos.y);
 if(/litter|scree|debris|patch|puddle|rubble/.test(d.kind))g.rotate(d.rot||0);
 const shape=d.litterLook?.shape;
 if(shape==='porcelain'||shape==='amber')Chimes.paintShards(g,shape==='porcelain',seed,54);
 else draw(g,d.kind,3,t,seed,d);
 g.restore()
}
const endings={amber_resin_nodule:'Amber splinters',chime_porcelain_vessel:'Gilded porcelain',peat_grub_mound:'Burrowed peat',brood_chitin_clutch:'Spent clutch'};
// A confined study of the real 6.5 s escape. Keep hit testing and drawing
// on one path, so even a paused frame has no invisible targets.
function broodAt(id,age,seed){
 const beetle=id==='brood_chitin_clutch';
 if(!beetle&&id!=='peat_grub_mound'||age<=0||age>=6.5)return [];
 const n=Wild.rand(seed+78),count=3+Math.floor(n()*3),out=[];
 for(let k=0;k<count;k++){
  const a=T*k/count+n()*.44,phi=n()*T,r=57+31*n(),scale=.88+.25*n();
  const pos=u=>{
   const v=u*(beetle?1.48:.94);
   const d=min(1,v*1.35)*(r-13+12*cos(2.6*v+phi))+9*sin(3.7*v+phi);
   const b=a+.38*sin(1.9*v+phi)+.1*sin(5.7*v)+v*.18;
   return {x:d*cos(b),y:d*.59*sin(b)}
  };
  const {x,y}=pos(age),next=pos(age+.04);
  out.push({x,y,k,scale,phi,angle:Math.atan2(next.y-y,next.x-x)})
 }
 return out
}
function hatch(g,id,age,seed,prints=[]){
 const {at,alpha,oval,dot}=Edges.tools(g),beetle=id==='brood_chitin_clutch';
 for(const mark of prints){
  const u=min(1,max(0,age-mark.age)*2.4),r=beetle?'#e89137':'#d5af66';
  alpha(1-u*.65,()=>at(mark.x,mark.y,mark.angle,()=>{
   oval(0,0,7,3.5,'#421f1e9a');oval(0,0,6,2.5,r);
   for(let i=0;i<7;i++)dot((5+12*u)*cos(2.4*i),(.5+8*u)*sin(2.4*i),1.8-u,r)
  }))
 }
 for(const {x,y,k,phi,scale,angle} of broodAt(id,age,seed)){
  if(prints.some(p=>p.k===k))continue;
  alpha(min(1,6*age,4*(6.5-age)),()=>at(x,y,angle,()=>{
   const z=scale*min(1,(6.5-age)*2+.2);
   g.scale(z,z);oval(0,2,10,4,'#1a121f87');
   Chimes.nestYoung(g,6.4,beetle,age+phi)
  }))
 }
}
// Break the source illustration into radial sectors. The pieces carry
// the original glaze or grain as they tumble into the matching scatter.
function fracture(g,t,clock,seed,age,prints,cut=0){
 const {alpha,at,oval,wash,flake}=Edges.tools(g),n=Wild.rand(seed+1),q=min(1,age/.85);
 const spill=/patch|puddle/.test(t.remains),fall=t.remains.includes('scree')||t.remains.includes('litter');
 const k=min(1,q*(spill?1.45:2.2));
 at(0,0,0,()=>{
  const r=.32+.68*k;g.scale(r,r);
  alpha(k,()=>{
   if(t.id==='amber_resin_nodule'||t.id==='chime_porcelain_vessel')Chimes.paintShards(g,t.id==='chime_porcelain_vessel',seed,56);
   else if(t.id==='peat_grub_mound'){
    const r=Wild.rand(seed);for(let j=0;j<30;j++){
     const a=r()*T,d=39*r();flake(cos(a)*d,sin(a)*d*.66,3+8*r(),3+4*r(),['#33201c','#6e432b','#4d3326','#916441'][j%4],r,a)
    }
    for(const x of [-19,0,18])oval(x,x%7,7,4,'#201720','#845634',1.3)
   }else draw(g,t.remains,3,clock,seed)
  })
 });
 if(t.id==='peat_grub_mound'||t.id==='brood_chitin_clutch')hatch(g,t.id,age,seed,prints);
 if(q===1)return;
 const flash=t.id.includes('rime')?cold:spill?'#d4eead':warm;
 if(q<.24)alpha(1-q/.24,()=>wash(1,-7,53,42,flash+'a9'));
 // Sample once at impact. Keep the wood grain and glaze pinned to a shard.
 if(!fracture.still||fracture.seed!==seed||fracture.id!==t.id||fracture.cut!==cut){
  const c=document.createElement('canvas');c.width=c.height=390;
  const ctx=c.getContext('2d');ctx.scale(3,3);ctx.translate(65,65);draw(ctx,t.id,3,0,seed,{cut});fracture.cut=cut;
  fracture.still=c;fracture.seed=seed;fracture.id=t.id
 }
 const sectors=fall?7:11;
 for(let j=0;j<sectors;j++){
  const a=T*j/sectors,A=T*(j+1)/sectors,dir=(a+A)*.5;
  const v=min(1,q*(1+n()*.37)),h=4*v*(1-v)*(fall?11:19)*(1+n()*.57);
  const x=(22+n()*29)*cos(dir)*v,y=(15+n()*21)*sin(dir)*v;
  if(v===1)continue;
  alpha(1-v*v,()=>{
   oval(x+19*cos(dir),y+18*sin(dir)+5,9,5,'#2116275c');
   at(x,y-h,v*(j%2?1:-1)*1.26,()=>{
    g.scale(1-v*.69,1-v*.69);
    g.beginPath();g.moveTo(0,0);g.lineTo(82*cos(a),82*sin(a));g.lineTo(82*cos(A),82*sin(A));g.closePath();g.clip();
    g.drawImage(fracture.still,-65,-65,130,130)
   })
  })
 }
 for(let j=0;j<29;j++){
  const a=n()*T,r=q*(27+n()*45),x=r*cos(a),y=.67*r*sin(a)-22*sin(q*PI)*n();
  alpha(1-q,()=>flake(x,y,2+n()*5,1+n()*3,j%3?flash:ink,n,a))
 }
}
return {draw,world,ids,fracture,endings,broodAt}
})();
