import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Craft } from './craft.js';
import { Edges } from './edges.js';
import { March } from './march.js';
import { Joinery } from './joinery.js';
import { Lapidary } from './lapidary.js';
import { Forge31 } from './forge31.js';
import { Refit } from './refit.js';
import * as Relief from '../worldRelief';
import * as Chimes from './materials';
// Hearth. All dimensions are local to the object. The inn cutaway and
// generated district both go through world() with the actual seat radius.
export const Hearth=(()=>{
const {PI,sin,cos,max,min,sqrt,abs}=Math,T=2*PI;
const ids=new Set(["mirage_oasis","mirage_bastion","mirage_caravan","geyser","charcoal_mound","ruin_gate","molt_husk","gibbet","hanging_cage","coach_wreck","iron_fence","lych_gate","mausoleum_door","banquet_table","grandfather_clock","manor_stair","attic_stair","snowman","tilled_earth","chimney_stack","hide_rack","target_butt","city_stair","sewer_grate","smuggler_cache","hearth","stool","shelf","rug","tavern_table","chair","bar_counter","keg","coat_rack","stairway","bed","dresser","linen_chest","candle_stand","washstand"]);
const animated=new Set('mirage_oasis mirage_bastion mirage_caravan geyser charcoal_mound gibbet hanging_cage lych_gate grandfather_clock chimney_stack sewer_grate hearth candle_stand washstand'.split(' '));
const ink='#231e29',pit='#130f1e',shadow='#21142177',ivory='#ffe8ac',gold='#efb554',ice='#dcfcff',pearl='#fff7da';
function draw(g,id,phase,t=0,scene=null){
 const z=phase===3&&Refit?.homes[id];
 g.save();
 try{
  if(z)g.scale(z,z);
  if(z&&id==='shelf')return Relief.fieldStock(g,id,Refit.cut(id,scene));
  if(z&&id==='linen_chest'&&scene?.setting?.startsWith('place_still_quicksilver'))return Refit.chest(g);
  return furniture(g,id,phase,t,scene)
 }finally{g.restore()}
}
function furniture(g,id,phase,t,scene){
 const restored=phase===3&&Refit&&(id==='sewer_grate'||id==='candle_stand'||id==='tavern_table'&&Refit.cut(id,scene)===1);
 if(!restored&&phase===3&&Forge31?.paint(g,id,t,scene))return;
 if(phase===3&&Lapidary?.paint(g,id,t,scene))return;
 if(phase===3&&Joinery?.paint(g,id,t,scene))return;
 const cut=phase===3&&(id==='mausoleum_door'||restored&&id!=='sewer_grate')&&Joinery;
 const {dot,line,grad,arc,shape,alpha,wash,oval,at,box,flake}=cut?Joinery.masonry(g):Edges.tools(g),fine=phase===3;
 const seed=scene?.pos?Wild.seed(scene.pos.x,scene.pos.y):741;
 const n=Wild.rand(seed),p=sin(t*3.1);
 const band=(r,...fs)=>grad(-r,-r*.42,r,r*.68,...fs);
 const brass=band(27,'#7d4435','#df9a4a','#ffde80','#ba7338','#683631'),iron=band(22,'#292934','#67626a','#474453','#282637'),frost=band(23,'#427b9c','#e0ffff','#83dbf2','#4779ab');
 const slab=band(30,'#958773','#72665a','#50454b');
 function path(d,f,s=ink,w=1.8){
  const q=new Path2D(d);if(f){g.fillStyle=f;g.fill(q)}if(s){g.strokeStyle=s;g.lineWidth=cut?Math.min(w*.57,2):w;g.stroke(q)}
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

 const oak=band(42,'#68372a','#ac6138','#8c482e','#512c26'),cloth=band(40,'#9d3e3f','#b94438','#812736','#47192c'),blue=band(38,'#8ac1bd','#388089','#275067'),stone=band(42,'#d7cab4','#968a7f','#696573'),milk=band(36,pearl,'#edd2a5','#bd936e'),straw='#edb968',edge='#d59050',scar='#582831';
 g.lineJoin=g.lineCap='round';
 function plank(x,y,w,h,f=oak){
  box(x,y,w,h,f,ink,1.65);
  if(!fine)return;
  const side=w<h;
  at(side?x+w:x,y,side?PI/2:0,()=>{
   const l=side?h:w,r=side?w:h;
   line('#ffd08a97',1.15,1.1,1.4,l-1.5,1.4);
   line('#321c20a6',1,1,r-1.3,l-1,r-1.3);
   if(r>6)for(let j=0;j<l/20;j++){
    const xx=2+n()*(l*.67-3),yy=2.7+(r-5.5)*n();
    arc(xx,yy,xx+l*.135,yy+n()*2-1,xx+l*.27,yy,'#3d1a206e',.8)
   }
  })
 }
 function flame(x,y,r,off=0){
  const h=t*6+off,q=sin(h)*.19;
  at(x,y,q,()=>{g.scale(r,r*(1+.13*cos(h*1.2)));
   wash(0,-1,5,5,'#ff911ba8');
   path('M0 .65 Q-1.35 .15 -.73 -1.2 L-.48 -.74 Q-.69 -1.95 .28 -2.86 Q.18 -1.69 .8 -.8 Q1.33 .38 0 .65Z','#ff9d2f','#bb4228',.13);
   oval(0,-.4,.45,.88,'#fff19b');dot(0,-.04,.3,pearl)
  })
 }
 function smoke(x,y,w){
  for(let j=0;j<10;j++){
   const u=(j/10+t*.26)%1;
   alpha(.44*(1-u),()=>oval(x+w*(.55*sin(6*u-t)+u),y-u*46,w*(.45+u),w*(.7+u),'#c6bdb4',null,0,.4*sin(t+u*5)))
  }
 }
 function wheel(x,y,r){
  at(x,y,.22,()=>{spin(8,0,()=>line('#4d2b29',2.8,0,0,0,-r));ring(r,ink,6);ring(r,edge,3);ring(r+1,straw,.9);rivet(0,0,3.8)})
 }
 function skull(x,y,r){
  Craft.atelier(g,'mournstead',Wild.atelier(g,'downs',3).paint).skull(x,y,r)
 }
 if(id.startsWith('mirage_')||Chimes.moltLooks[id]||id==='coach_wreck'){
  March.borrow(g,id,n,phase,t,scene);return
 }
 if(id==='geyser'){
  if(!scene){g.translate(0,17);g.scale(.83,.83)}
  wash(0,0,67,51,'#5a9bb2bf');if(fine)rubble(0,0,55,49,46,['#97bcc3','#7d9497','#dbd4b9']);
  spin(21,.1,j=>{const h=n()*6+7;oval(0,-31,10,h,stone,'#554651',1);flake(-1,-32,11,h*.9,j%3?ice:'#99cfde',n);if(fine)flake(-4,-36,6,3,j%4?'#93bece':'#eac590',n)});
  dot(0,0,26,band(22,'#082443','#0a5873','#44c3c9'),ice,2);
  if(fine){ring(22,'#8ce2e3',1.3,.6,2.7);ring(19,'#327da5',2,3.6,5.4);
   for(let j=0;j<9;j++)dot(n()*26-13,n()*20-10,.8+n()*2,'#abe5df44','#b5f9f4a3',.85)}
  if(!scene){
   const w={geysers:{vents:[{pos:{x:0,y:0},cls:'geyser',period:26,phase:0,band:0,gate:new Map()}],bands:[]},time:22+t%6,geyserMode:'solo'};
   Chimes.drawGeyserBroil(g,w,-102,-68,204,136);
   // Foreshorten the vertical spray in this close-up so the plume fits.
   // Preserve the ground-space hit disc and its full warning
   g.save();g.scale(1,.54);Chimes.drawGeyserColumns(g,w,-102,-68,204,136);g.restore()
  }return
 }
 if(id==='charcoal_mound'){
  shade(56,35);rubble(1,7,65,39,54,['#342c31','#66544a','#a68772']);
  spin(24,.13,j=>{const h=37+n()*10;at(0,-h*.71,0,()=>{plank(-6,-13,12,23,j%3?'#443537':'#7b4a33');oval(0,-12,6,4,j%3?'#796055':edge,ink,1)})});
  oval(0,-4,42,36,band(37,'#9a8b74','#534a45','#272431'),ink,2);
  for(let j=0;j<9;j++)at(0,-6,j*.699,()=>{
   line(ink,5,1,-10,-3,-23,0,-28,-2,-34);if(j%2&&fine){wash(-2,-24,10,13,'#f8562190');line('#ff973d',1.5+p*.6,0,-18,-3,-23,0,-28)}
  });
  oval(0,-10,12,9,pit,'#a78f73',2);smoke(1,-11,9);return
 }

 if(id==='gibbet'||id==='hanging_cage'){
  const cage=id==='hanging_cage';
  oval(-23,39,35,11,shadow);oval(17,39,cage?24:11,6,shadow);
  rubble(-28,39,31,14,18,['#70514a','#77665c','#b59174']);
  plank(-39,-48,14,92);at(-31,-9,-2.36,()=>plank(-4,-1,8,46));
  plank(-48,-45,92,13);for(const x of [-32,21]){box(x-5,-46,10,15,iron,ink,1.4);rivet(x,-38,2)}
  if(fine){line(ink,3,-45,43,-32,13,-17,42);line(straw,1,-45,43,-32,13,-17,42);if(!cage)skull(-10,41,10)}
  at(21,-32,.075*sin(t*1.75),()=>{
   if(cage){
    oval(0,5,4,7,null,ink,3);oval(0,11,3,6,null,'#654337',3);
    path('M-21 55 L-20 29 Q-16 14 0 14 Q16 14 20 29 L21 55 Q0 66 -21 55Z','#281d26d6',ink,3);
    if(fine){skull(1,36,12);line(ivory,3,-13,51,11,47)}
    for(const i of [-2,-1,1,2]){
     const x=i*9;arc(0,14,x*1.26,16,x,55,ink,5);arc(-.7,14,x*1.26-1,16,x-1,55,'#b87951',1.8)
    }
    for(const y of [24,53]){arc(-22,y,0,y+8,22,y,ink,7);arc(-22,y-1,0,y+6,22,y-1,'#90533a',3)}
   }else{
    for(const [f,l] of [[ink,7],[straw,3.4]])path('M0 0 L0 32 C-34 79 32 76 0 32',null,f,l);
    for(let j=0;j<5;j++)line(j%2?scar:edge,3,-4,21+j*3,4,19+j*3);
    if(fine)for(let j=0;j<7;j++)line('#904831',1,-2,3+j*2.45,2,5+j*2.45)
   }
  });return
 }

 if(id==='iron_fence'){
  oval(0,35,73,9,shadow);
  for(const y of [-15,20])box(-65,y,130,7,iron,ink,2);
  for(let i=-3;i<=3;i++){
   const x=20*i,h=i%3?-29:-41,v=i===1?12:0;
   arc(x,37,x+v,0,x,h,ink,7);arc(x-1,37,x+v-1,0,x-1,h,'#8a8990',1.7);
   at(x,h,0,()=>{shape([-6,1,0,-13,6,1,0,7],iron,ink,1.8);line('#c0c4bf',1,-4,0,0,-10)});
   if(fine){rivet(x,23,1.4);rivet(x,-12,1.4)}
  }
  if(fine)for(let j=0;j<14;j++){
   const x=-65+j*6,y=12+16*cos(j*.4);
   line('#3d4736',2.6,x,y,x+6,12+16*cos((j+1)*.4));oval(x,y+(j%2?4:-4),6,3.5,j%3?'#77854a':'#9eaa65','#304034',1,.78)
  }return
 }
 if(['lych_gate','mausoleum_door','ruin_gate'].includes(id)){
  const lych=id==='lych_gate',old=id==='ruin_gate';
  if(fine)Patina.foot(g,id,old?'heath':'crypt',0,31,51);
  shade(55,36);
  if(!lych){
   box(-36,-31,72,76,pit,ink,3);
   for(let i=0;i<6;i++)box(-24-i*2,3+i*7.6,48+i*4,7.7,grad(0,0,0,52,'#272631',old?'#858463':'#c6b9a5'),ink,1.2);
   if(old)rubble(1,24,64,28,28,['#737449','#ada36c','#6a6549']);
   else{
    line('#80adac',2,0,-32,0,9);
    wash(0,0,22,42,'#72e2e19c');
    shape([-42,-30,0,-54,42,-30],stone,ink,2.7);
    line('#665866',2,-25,-32,0,-46,25,-32)
   }
  }
  pair(()=>{
   if(lych){plank(30,-25,13,61);box(25,24,24,17,stone,ink,2);rivet(36,4)}
   else for(let i=0;i<5;i++)at(36+(old?n()*4:0),-23+i*14,old?n()*.2-.1:0,()=>{
    box(-10,-7,20,14,stone,ink,1.8);line(ivory,1,-8,-5,6,-5);
    if(fine){
     line('#544a45',1,4,7,1,2,5,-2);
     shape([-9,6,-8,2,-3,4,8,1,10,-5,10,6],'#29223466');
     line('#fff1c688',.9,-9,-4,-9,1,-6,2)
    }
   });
   box(21,34,32,11,stone,ink,2.2)
  });
  if(lych){
   plank(-48,-21,96,12);
   for(let j=0;j<4;j++)for(let i=-3;i<=3;i++)at(i*(12+j*1.4),j*9-45,0,()=>{
    path('M-7 -6 H7 L9 5 Q2 11 -9 5Z',band(9,'#8b8d98','#45455a','#292736'),ink,1.3)
   });
   plank(-48,-53,96,8);
   if(fine){line(ink,2,-20,-9,-20,5);box(-26,2,12,15,iron,ink,2);flame(-20,13,3);line(ink,2,-27,17,-13,17)}
  }else{
   at(0,-26,old?.04:0,()=>{box(-51,-9,102,18,stone,ink,2.6);line('#efe2c5',1.7,-48,-6,45,-6);line('#584947',2,-48,5,45,5)});
   if(old){
    for(let j=0;j<3;j++)path('M'+(-37+j*11)+' -47 Q-27 -27 -38 1 L'+(-51+j*6)+' 39',null,j%2?'#6f4c2e':'#433428',6-j)
   }
   if(fine&&!old){
    box(-38,-32,76,11,'#584950',ink,1.4);line('#c4ac8c',1,-36,-21,36,-21);
    for(const x of [-27,-17,17,27]){shape([x,-31,x+3,-27,x,-23,x-3,-27],'#b4a088',ink,.8)}
    dot(0,-29,14,'#60525a',ink,2);skull(0,-30,11)
   }
   if(fine&&old)for(let j=0;j<21;j++){
    const x=old?-46+2.65*j:-35+3.5*j,y=(old?-33:-24)+sin(j*.16)*(old?-5:11);
    oval(x,y+(j%2?2:-2),old?8:5,old?4:2.6,old?(j%2?'#91a649':'#578246'):'#bd955f',old?'#304432':'#66483b',1,j%2?.85:-.7)
   }
  }return
 }
 if(id==='grandfather_clock'){
  shade(26,46);plank(-21,-31,42,79);plank(-27,40,54,12);
  box(-14,-12,28,50,pit,ink,2);box(-12,-10,24,46,'#21434c',edge,1.2);
  at(0,-10,.17*p,()=>{line(gold,2,0,0,0,35);rivet(0,34,7)});
  path('M-28 -12 L-26 -37 Q0 -70 26 -37 L28 -12 V-4 H-28Z',oak,ink,2.7);
  at(0,-28,0,()=>{
   dot(0,0,21,brass,ink,2);dot(0,0,17,milk,scar,1.6);
   if(fine){spin(12,0,()=>line(ink,1.25,0,-15,0,-12));dot(0,-7,4,'#375057');dot(1.7,-8.2,3.2,ivory)}
   line(ink,2,-9,-5,0,0,5,-10);line(scar,1,0,0,12*sin(t*.4),-12*cos(t*.4));rivet(0,0,1.6)
  });
  pair(()=>plank(17,-2,5,41));return
 }
 if(id.endsWith('_stair')||id==='stairway'){
  const hatch=id==='attic_stair',city=id==='city_stair',run=id==='manor_stair'||city;
  const r=hatch?26:39;
  box(-r-7,-50,r*2+14,101,shadow);
  box(-r,-49,r*2,96,pit,ink,2.2);
  for(let i=0;i<8;i++){
   const y=-35+i*10;
   plank(-r,y,2*r,10,city?stone:hatch?'#795037':oak);
   if(run){box(-19,y,38,10,city?blue:cloth);line('#18142095',1.6,-19,y+1,19,y+1);pair(()=>line(straw,1,15,y,15,y+10))}
   if(hatch&&i===4)shape([-r,y+4,-r+15,y+1,-r+6,y+6,-r+10,y+10,-r,y+10],pit);
   box(-r,y,r*2,10,'rgba(14,12,24,'+(.48*(1-i/7))+')')
  }
  pair(()=>{
   plank(r-4,-48,9,96,city?stone:oak);
   if(!hatch)for(let y of [-44,42]){
    box(r-7,y-7,15,15,city?stone:oak,ink,2);rivet(r+.5,y,4.5)
   }
  });
  if(fine)for(let i=0;i<32;i++)dot((n()-.5)*r*1.6,-36+n()*76,.5,ivory+'79');
  return
 }
 function cup(x,y,z=1){
  at(x,y,.4,()=>{g.scale(z,z);oval(8,0,4,3,null,ink,3);oval(0,3,8,8,'#764738',ink,2);dot(0,0,8,'#c98243',ink,1.7);dot(0,0,6,'#773622',ivory,1.2);oval(-2,-3,3,1.4,pearl)})
 }
 function plate(x,y,r){
  oval(x+2,y+2,r,r,shadow);dot(x,y,r,milk,ink,1.6);dot(x,y,r*.73,'#e3c7a2','#85583c',1.3)
 }
 if(id==='banquet_table'){
  shade(72,36);
  for(let j=-2;j<=2;j++)plank(-69,j*14-7,138,14);
  path('M-73 -13 H72 L71 18 L64 13 L57 15 L55 10 L49 14 H-72Z',cloth,scar,1.6);
  for(const [x,y] of [[-47,21],[0,25],[41,23],[-45,-23],[-4,-21],[39,-26]]){
   plate(x,y,10);
   if(fine){
    if(x!==0&&x!==-45)cup(x+13,y*.65,.55);
    at(x-13,y,x===41?.9:.15,()=>line('#a9b4b0',2,0,-6,0,6))
   }
  }
  if(fine){oval(-43,-23,5,2.7,'#a6673a');path('M-4 -22 Q7 -30 13 -23 T32 -20 Q26 -15 12 -16Z','#78142ec9',null);
   at(10,-23,1.1,()=>cup(0,0,.67));dot(34,-19,1.8,'#831c30')}
  oval(0,0,28,11,iron,ink,1.8);
  oval(-4,-1,15,8,'#a24a26',ink,1.6);line(ivory,3,6,1,20,-3);dot(20,-3,3,ivory);
  if(fine){for(let j=0;j<5;j++)dot(-43+7*cos(j*2),5*sin(j*2),4,'#81273d',ink,1);line(straw,1,-69,-11,68,-11)}
  return
 }
 if(id==='snowman'){
  shade(31,25);
  pair(()=>{line(ink,4,13,-1,46,-13,61,-29);line(ink,2,45,-14,44,-31);line(edge,1,18,-3,45,-14,59,-28)});
  const snow=grad(-24,-34,24,33,pearl,'#e0f4f4','#9dc3d6','#7193b5');
  oval(0,17,32,30,snow,'#303449',2);dot(0,-7,25,snow,ink,1.8);
  for(let i=0;i<3;i++)dot(0,10+i*12,3,ink);
  path('M-22 -16 Q-6 -8 21 -18 L24 -6 L15 -2 L29 18 L18 22 L7 0 Q-17 3 -23 -7Z',cloth);
  dot(-2,-27,19,snow,ink,1.9);
  for(let x of [-10,6])dot(x,-29,2.55,ink);
  if(fine){for(let i=-2;i<=2;i++)dot(i*4-1,-16-i*i*.87,1.4,ink);line(straw,2,16,16,25,12)}
  shape([-4,-26,1,-20,-23,-17],'#e78235',scar,1.3);
  at(-5,-42,-.2,()=>{shape([-15,1,-11,-14,3,-13,11,-15,15,1],iron,ink,1.9);line('#c7c2aa',1,-9,-12,-11,-1);line(ink,3,-17,2,17,2)});return
 }
 if(id==='tilled_earth'){
  wash(0,0,96,69,'#492921e6');
  for(let j=-3;j<=3;j++)at(j*17,0,.14,()=>{
   const start=-5+Math.floor(n()*2),end=4+Math.floor(n()*2);
   for(let k=start;k<=end;k++){
    const x=n()*4-2,y=k*7+n()*3;
    oval(x+3,y,11,8,'#502f25ba');if(fine&&abs(k)>3)rubble(x,y,17,13,8,['#78432b','#aa7742','#66402a']);
    flake(x,y,9,8,['#774129','#8b5431','#995836'][k*k%3],n);
    if(fine){flake(x-4,y-2,4,2,'#bd8551',n);dot(x+5,y+2,1,'#d6a167')}
   }
   for(let k=-1;k<2;k++)if(n()>.23)at(0,25*k+n()*5,n()-.5,()=>sprout(g,oval,!!k))
  });return
 }
 if(id==='chimney_stack'){
  shade(36,31);
  for(let j=4;j>=0;j--){
   const y=j*11-14;
   for(let i=0;i<3;i++)box(-29+i*19,y,19,12,j%2?'#854336':'#a3543b','#413137',1.6)
  }
  box(-35,-29,70,33,'#764338',ink,2.3);
  box(-35,-34,70,30,stone,ink,2);
  box(-25,-27,50,17,pit,ink,2);
  if(fine){line(ivory,1.4,-33,-32,30,-32);for(let j=0;j<4;j++)line(ink,1.3,-31+j*20,-34,-30+j*20,-26);rubble(-1,-22,23,6,20,['#31292a','#19161b'])}
  smoke(2,-19,12);return
 }
 if(id==='hide_rack'){
  oval(0,38,60,12,shadow);
  pair(()=>plank(42,-48,9,99));plank(-56,-42,112,9);plank(-55,30,110,9);
  pair(()=>{for(let y of [-38,34]){rivet(46,y,2);line(straw,2,40,y-5,52,y+5);line(straw,1.7,40,y+5,52,y-5)}
   for(let j=-2;j<=2;j++)line('#dfb274',1.6,46,j*14,j%2?20:33,j*12)});
  path('M-8 -32 L9 -32 Q12 -15 32 -26 L37 -20 Q19 -9 24 9 L39 22 L32 27 Q17 16 7 28 L3 34 L-3 30 L-5 25 Q-14 17 -32 27 L-37 21 Q-19 4 -24 -10 L-36 -21 L-31 -27 Q-8 -17 -8 -32Z',grad(-24,0,28,0,'#dfac69','#aa5a30','#743d2a','#c08248','#ffce83'),ink,2.2);
  if(fine){arc(3,-27,-5,0,3,27,'#592520',3);for(let j=0;j<58;j++){const x=n()*36-18,y=n()*35-17;line(j%3?'#efbd7966':scar,1.2,x,y,x+x*.18,y+4)}}return
 }
 if(id==='target_butt'){
  oval(0,39,55,9,shadow);
  pair(()=>at(14,0,-.37,()=>plank(-4,5,9,46,iron)));
  at(0,-7,.06,()=>{
   dot(0,0,42,'#a96e30',ink,2.8);
   for(let i=0;i<10;i++)ring(40-i*4,i%2?'#e1b053':'#f4cf89',2.9);
   if(fine)spin(38,0,j=>{line('#614026',1.5,0,-43,2,-34);line(ivory,1,2,-44,3,-40)});
   for(let i=0;i<3;i++){ring(32-i*11,'#912e27',4.8,.07,6.15);ring(31-i*11,'#b33b2b',2,2,5)}
   dot(0,0,5,scar);
   if(fine)for(let [x,y,a] of [[0,3,.25],[8,-6,-.22],[-15,10,.47]])at(x,y,a,()=>{
    line(ink,3,0,0,36,-15);line('#f4ca81',1,0,0,36,-15);
    shape([24,-10,28,-17,38,-21,36,-15,40,-12,29,-8],blue,ink,1.3)
   })
  });return
 }
 if(id==='sewer_grate'){
  if(fine)Patina.plate(g,0,0,32,821,({stroke,mist,chip,n})=>{
   Patina.mark('drain');
   for(let j=0;j<16;j++){
    const a=j*T/16,Q=55+9*n(),X=Q*cos(a),Y=Q*sin(a)*.81;
    mist(X,Y,19,13,'#3b5639ad');chip(X,Y,1+n()*4,'#677453');
    stroke('#183429b3',1.3,X*.7,Y*.7,X,Y,X+8*cos(a-.6),Y+8*sin(a-.6))
   }
  });
  wash(0,0,74,57,'#202d27be');
  at(0,0,0,()=>{
   g.scale(1,.83);
   spin(17,0,()=>path('M-8 -40 L-10 -54 L9 -53 L7 -40Z',stone,'#383c32',1.5));
   dot(0,0,41,band(40,'#181b28','#102929','#2a5751'),ink,3);
   if(fine)for(let j=0;j<12;j++){
    const y=30-((j*5+t*14)%60),x=cos(j*5)*18;
    arc(x-8,y,x,y+3,x+6,y,'#79b2a8a3',1.3)
   }
   for(let j=-3;j<=3;j++){const x=j*10,y=sqrt(39**2-x*x);line(ink,7,x,-y,x,y);line('#677674',2.3,x-1.6,-y,x-1.6,y)}
   ring(41,ink,9);ring(41,'#696957',5);spin(8,0,()=>rivet(0,41,2,'#988275'));
   if(fine)spin(13,.42,()=>{if(n()>.45)rubble(1,50,11,5,12,['#62743b','#849347','#455330'])})
  });return
 }
 function bottle(x,y,r,f){
  at(x,y,0,()=>{g.scale(r,r);path('M-4 -12 H4 V-6 Q10 -3 8 9 Q4 13 -8 10 Q-10 0 -4 -6Z',f,ink,1.8);
   box(-5,-14,10,4,edge,ink,1.4);if(fine){line(ice,1.6,-4,-3,-5,2);box(-7,3,14,5,ivory,scar,.8)}
  })
 }
 if(id==='smuggler_cache'){
  shade(52,30);
  for(const [x,y,a] of [[12,-19,.18],[-17,8,-.12]])at(x,y,a,()=>{
   path('M-39 -16 L-19 -21 H25 L38 -12 L35 18 L-8 21 L-37 15Z',band(32,'#cfb076','#90714d','#574237'),ink,2.2);
   line('#593126',1.8,-38,-13,-1,10,32,-14);
   pair(()=>{box(14,-20,8,39,blue,ink,1.6);line('#abc5a3',1,16,-18,16,17);rivet(18,1,2)})
  });
  if(fine){bottle(33,12,1.18,blue);for(let j=0;j<8;j++)oval(9+n()*17,25+n()*10,4.6,3,gold,scar,1)}
  return
 }
 function taper(x,y,r,s,h){
  at(x,y,0,()=>{g.scale(r,r);box(-6,-h,12,h,milk,ink,1.6);oval(0,0,6,2.6,'#dab575',ink,1);
   oval(0,-h,6,2.6,pearl,scar,1.1);line(ink,1.6,0,-h,0,-h-6);
   if(fine){line(pearl,3,-4,-h,-4,-h+10);line(pearl,2,3,-h,3,-h+6)}
   flame(0,-h-5,5,s)
  })
 }
 if(id==='hearth'){
  shade(48,35);box(-42,-33,84,70,pit,ink,2.6);
  for(let j=0;j<5;j++)box(-49+j*19.5,-42,20,14,stone,ink,1.8);
  for(let j=0;j<5;j++)pair(()=>{box(33,-28+j*13,15,13,stone,ink,1.8);line('#d3bda3',1,34,-26+j*13,46,-26+j*13)});
  for(let j=-2;j<=2;j++)box(-10+j*20,31,20,11,stone,ink,1.6);
  for(let j=0;j<6;j++)at(-20+j*8,14+n()*6,j%2?.4:-.5,()=>plank(-12,-5,25,9));
  if(fine)rubble(0,20,32,6,24,['#cc3723','#ffa22a','#3d212a']);
  for(let j=-2;j<=2;j++)flame(10*j,8+3*cos(1+t+j),10-abs(j)*2.6,j*3);
  pair(k=>at(k===1?9:11,k===1?19:13,k===1?.25:.42,()=>{
   plank(-19,-4,35,8,'#51292a');oval(15,0,4,4,edge,ink,1.2);dot(15,0,2,scar);
   if(fine){line('#ff7625',1.3,-16,-1,-11,-2,-6,0,4,-1);line('#fbac43',1,6,-2,9,-1)}
  }));
  line(ink,4,-29,24,29,24);pair(()=>line(ink,4,23,26,23,10));
  if(fine)for(let j=0;j<9;j++)dot(18*sin(j*13+t),11-(t*16+j*9)%36,1,gold);
  return
 }
 if(id==='shelf'){
  shade(54,21);plank(-56,-28,112,54);
  for(let j=-1;j<=1;j++)plank(-60,j*27-3,120,7);
  bottle(-39,-14,.75,blue);bottle(-22,-12,.58,cloth);bottle(35,13,.73,blue);
  for(const [x,y] of [[-29,15],[13,-12]])at(x,y,0,()=>{
   for(let i=-2;i<3;i++)at(i*7,0,i===2?.31:0,()=>{
    box(-3,-9,7,18,[blue,cloth,oak][abs(i)],ink,1.4);
    if(fine)line(straw,1.35,-2,-5,2,-5)
   });
   if(fine)line('#dcb880',1.3,-18,3,17,2)
  });
  if(fine){rivet(10,15,7);line(scar,1,7,18,13,12)}
  return
 }
 if(id==='rug'){
  for(let j=-17;j<=17;j++)pair(()=>line(j%3?straw:scar,2,45,j*1.55,53+n()*4,j*1.55));
  box(-48,-30,96,60,cloth,'#4d1e2a',1.6);
  box(-45,-27,90,54,null,straw,1.6);box(-37,-19,74,38,null,straw,1);
  shape([-33,0,0,-17,33,0,0,17],blue,straw,1.4);
  shape([-21,0,0,-10,21,0,0,10],scar,straw,1.4);
  if(fine){pair(()=>{g.scale(1,-1);for(let i=-5;i<=5;i++)shape([i*7-3,-23,i*7,-25,i*7+3,-23,i*7,-21],straw)});
   for(let j=-13;j<14;j++)line('#f9d48938',.66,-47,j*2,47,j*2)}
  return
 }
 if(id==='stool'||id==='tavern_table'){
  const small=id==='stool',r=small?33:44;shade(r+3,r);
  if(small)spin(3,.23,()=>plank(-5,25,11,21));
  dot(0,3,r+1,scar,ink,2);
  at(0,0,scene?n()*.6-.3:-.16,()=>{
   g.beginPath();g.arc(0,0,r,0,T);g.clip();
   for(let j=-3;j<=3;j++)plank(-r,j*14-7,2*r,14)
  });
  ring(r,ink,2.4);ring(r-2,edge,1.2);
  if(small){spin(3,.23,()=>rivet(0,25,1.6));if(fine)arc(-18,1,-10,-4,12,-3,'#e6a16d',1.6)}
  else{
   // Different patrons have left different settings.
   if(scene)g.rotate((seed%8)*PI*.25);
   plate(-8,-1,18);cup(18,-18);if(!scene||seed%3)cup(7,25,.9);
   if(fine){oval(-8,-3,14,7,'#e1a03d',scar,1.8,-.46);
    for(let j=-1;j<=1;j++)line(ivory,2,j*6-10,-6-j*2,j*6-7,-1-j*2);
    if(scene&&seed%3===0)bottle(10,23,.78,blue);
    oval(21,9,12,3,'#67311bb5');dot(29,4,1.9,scar);line(iron,3,-29,-8,-25,16)}
  }return
 }
 if(id==='chair'){
  shade(31,29);
  pair(()=>{plank(19,-25,9,61);plank(19,-39,8,32);plank(6,-28,5,21)});
  plank(-30,-38,60,10);plank(-27,-15,54,42);
  path('M-20 -10 Q0 -13 20 -10 L22 19 Q0 25 -22 20Z',cloth,ink,1.6);
  if(fine){pair(()=>{rivet(22,-33,1.8);line(straw,1,18,-7,18,17)});line('#e8ab6e',1.4,-18,-7,18,-7);dot(0,6,2,scar)}return
 }
 if(id==='bar_counter'){
  box(-52,-17,104,45,shadow);
  for(let j=-1;j<=1;j++)plank(-52,j*14-7,104,14);
  box(-52,18,104,7,iron,ink,1.6);line(gold,2,-52,20,52,20);
  if(!scene||n()>.42)cup(17+n()*16,-3,.94);
  if(fine){oval(5,3,8,7,null,'#613327',1.25);
   if(!scene||n()>.62){box(-37,-18,19,39,milk,ink,1.4);line(blue,2,-36,16,-19,16);line('#ac784e',1,-33,-16,-33,20)}
  }return
 }
 if(id==='keg'){
  shade(39,34);
  pair(()=>plank(20,3,12,38));
  path('M-31 14 Q-49 -49 0 -45 Q49 -49 31 14Z',oak,ink,2.3);
  for(let j=-2;j<=2;j++)line('#462027',1.4,j*11,-37,j*13,11);
  for(const y of [-32,-16])arc(-33,y,0,y-19,33,y,ink,7);
  for(const y of [-32,-16])arc(-33,y,0,y-20,33,y,'#889096',2);
  at(0,9,0,()=>{
   dot(0,0,34,iron,ink,2.4);dot(0,0,28,oak,ink,2);
   for(let j=-2;j<=2;j++)line(scar,1.2,-sqrt(760-j*j*100),j*10,sqrt(760-j*j*100),j*10);
   if(fine){spin(10,0,()=>rivet(0,-31,1.4));ring(26,edge,1)}
   rivet(0,4,6);box(-3,3,6,14,brass,ink,1.4);box(-8,3,16,4,brass,ink,1);oval(0,17,4,2,ink)
  });return
 }
 if(id==='coat_rack'){
  shade(26,28);
  pair(()=>at(0,21,-.81,()=>plank(-4,-16,8,50)));
  plank(-5,-38,10,80);
  pair(k=>{line(ink,8,0,-12,24,-31);line(edge,4,0,-12,24,-31);rivet(24,-31,4);
   path('M9 -17 Q27 -38 30 -4 L39 24 Q25 36 4 28 L1 9Z',k===1?blue:cloth);
   if(fine){arc(18,-18,12,13,20,28,'#291928a8',3);line('#ffdda16e',1.6,23,-9,31,21);rivet(19,-17,2)}
  });
  oval(0,-31,25,10,oak,ink,2.2,-.22);oval(-1,-39,14,11,oak,ink,1.8,-.22);
  line(scar,4,-14,-33,-4,-31,12,-37);rivet(0,-32,2);return
 }
 if(id==='bed'){
  shade(36,44);plank(-35,-48,70,95);plank(-38,-49,76,10);
  path('M-29 39 Q-34 -12 -29 -38 Q4 -43 29 -38 L30 39Z',milk);
  path('M-23 -34 Q0 -40 22 -34 L23 -14 Q6 -10 -22 -13Z',pearl,'#925e42',1.5);
  path('M-32 -6 L31 -7 L33 36 Q-1 42 -33 37Z',blue,ink,1.8);
  path('M-33 -8 Q-4 -5 33 -10 L33 1 Q0 7 -33 4Z',milk,ink,1.5);
  if(fine){
   pair(()=>{arc(18,-32,13,-24,21,-16,'#c89f70',1.5);arc(24,4,18,21,26,35,'#174055',2.5);line('#bfddc6',1.6,27,3,28,34)});
   line(gold,2,-31,25,31,25);line(straw,1,-31,29,31,29)
  }
  plank(-37,38,74,10);pair(()=>{rivet(32,42,3);rivet(32,-44,3)});return
 }
 if(id==='dresser'||id==='linen_chest'||id==='washstand'){
  const chest=id==='linen_chest',washb=id==='washstand';
  shade(52,29);pair(()=>plank(32,3,9,32));plank(-45,-18,90,45);
  if(chest){
   plank(-45,-37,90,32);plank(-40,-32,80,22,'#65301e');
   box(-42,-9,84,20,pit,ink,2);plank(-45,9,90,19);pair(()=>box(29,9,7,19,iron,ink,1.5));rivet(-4,18,4);
   for(let i=0;i<3;i++)oval(-21,5-i*5,17,6,i%2?ivory:pearl,'#825735',1.3);
   path('M2 -4 Q17 -14 29 -2 L31 28 Q19 35 3 32Z',milk,ink,1.6);
   line(blue,3,4,25,19,26,30,22);if(fine)arc(12,-5,8,17,14,30,'#c48d5d',1.7)
  }else{
   for(let i=0;i<(washb?1:2);i++){plank(-42,i*12+2,84,12);pair(()=>rivet(21,i*12+8,2.5))}
   plank(-49,-28,98,31);
   if(washb){
    oval(-9,-10,25,19,milk,ink,2.1);oval(-9,-11,21,15,blue,scar,1.6);
    const u=(t*.83+.55)%1;
    if(u<.72)alpha(1-u/.72,()=>oval(0,-11,1+14*u,1+8*u,null,ice,1.4));
    else oval(0,-30+19*(u-.72)/.28,1.7,2.5,ice,'#2d656f',.9);
    oval(37,-20,8,10,null,ink,5);oval(37,-20,8,10,null,ivory,3);
    path('M1 -31 Q20 -41 31 -32 Q42 -13 26 -7 Q10 -8 13 -26Z',milk,ink,1.6);
    oval(21,-31,10,5,blue,ink,1.6);if(fine)arc(-25,-9,-22,-2,-13,-1,ice,1.7)
   }else{
    box(-40,-24,36,21,blue,ink,1.6);line(ice,1.5,-35,-24,-35,-4);
    at(18,-14,-.19,()=>{for(let j=-4;j<=4;j++)line(ivory,1.6,3*j,-4,3*j,6);plank(-14,-7,28,5)})
   }
  }return
 }
 if(id==='candle_stand'){
  shade(29,17);oval(0,30,25,11,brass,ink,2);box(-6,-6,12,37,brass,ink,1.7);rivet(0,17,8);
  oval(0,2,33,14,brass,ink,2);oval(0,0,28,10,'#814123',straw,1.5);
  oval(-4,2,22,6,'#e9b768');
  const offset=scene?seed%12:0;
  taper(0,-3,1.05,offset,30-offset*.54);taper(-15,3,.95,offset+1,22);taper(12,4,1.04,offset+3,15+offset);
  if(fine){line(pearl,3,-21,6,-21,12);line(ivory,2,-17,7,-17,10)}
  return
 }
 throw Error('Unknown hearth study '+id)
}
function world(g,d,t,phase=3){
 const id=d.kind,r=d.radius,k=r/(id.startsWith('mirage_')?51:({geyser:26,bar_counter:55.8,rug:56,stairway:52,bed:52,chair:41,stool:44,hearth:51,shelf:51,keg:46,coat_rack:49,candle_stand:44,dresser:52,washstand:52,linen_chest:48,iron_fence:44}[id]||48));
 g.save();g.translate(d.pos.x,d.pos.y);g.scale(k,k);
 if(id==='stairway')g.rotate((d.rot??-PI/2)+PI/2);
 if(id==='iron_fence'||id==='tilled_earth')g.rotate(d.rot||0);
 if(id.startsWith('mirage_')&&phase===3){
  March.projection(g,d,t)
 }else draw(g,id,phase,t,d);
 g.restore()
}
function sprout(g,oval,shade){
 for(const s of [-1,1])oval(s*3,-4,3,6,shade?'#739445':'#a4bd54','#394129',1,s*.55);
}
return {draw,world,ids,animated,sprout}
})();
