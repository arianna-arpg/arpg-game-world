import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Edges } from './edges.js';
import { Joinery } from './joinery.js';
import { Switches } from './switches.js';
// Danger reads in three passes: a familiar material, an unstable seam,
// then a broken shell. Local +x is the direction of the runway.
export const Hazards=(()=>{
const {sin,cos,PI,max,min}=Math,T=2*PI,ink='#211927',black='#130e1a',ivory='#fff1bd',gold='#f3ad53';
const hues={powder_keg:'#ff8046',spore_bladder:'#c9fa67',bile_cyst:'#ff5078',magma_pod:'#ff8125',arc_cell:'#71eeff',physical:'#ffcd85',fire:'#ff753c',cold:'#91f6ff',lightning:'#faef62',chaos:'#de84fe',timber_stack:'#e4aa62',ridge_boulder:'#cecbbe',bone_chandelier:'#f7d99a',slag_ladle:'#ff7d2b'};
const loads={logs:'timber_stack',boulder:'ridge_boulder',chandelier:'bone_chandelier',slag_wave:'slag_ladle'};
function draw(c,id,phase,t=0,m={}){
 if(phase===3&&Joinery?.paint(c,id,t,m))return;
 const {shape,box,oval,dot,arc,line,grad,wash,at,alpha,flake,lance}=Edges.tools(c);
 const n=Wild.rand(761),fine=phase===3,p=T*t,u=sin(p);
 const type=Object.keys(hues).find(k=>id.includes('_'+k))||loads[id.slice(9)],a=hues[type]||'#cbbda0';
 const spent=id.includes('_spent'),hot=id.endsWith('primed');
 const metal=(w)=>grad(-w,0,w,0,'#33293b','#928896','#eee4d3','#736876','#382f43');
 const brass=(w)=>grad(-w,0,w,0,'#723525','#e39440','#ffe093','#ba602c','#57202b');
 const wood=grad(-23,0,19,0,'#612c23','#ce7a36','#81402a');
 function pin(x,y,r=2){dot(x,y,r,gold,ink,1);dot(x-.4,y-.5,.4*r,ivory)}
 function base(w,h,y=18){
  wash(4,y,w*1.6,h*1.72,'#110e1a88');oval(3,y,w,h,'#15102082');
  if(fine)for(let i=0;i<15;i++)flake((n()-.5)*w*2.4,y+n()*h,1+n()*4,1+n()*2,i%3?'#2518248c':'#ead4a052',n,n()*2)
 }
 function fire(x,y,k,f='#ff7316'){
  at(x,y,0,()=>{
   c.scale(k,k);wash(0,-6,20,23,f+'96');
   shape([-6,0,-8,-10,-4,-7,2+u*3,-21,4,-11,8,-14,6,-2,0,3],f,'#9b2a23',1.4);
   lance(0,2,-1.57,14,8,'#ffde4b');dot(0,-2,2.6,ivory)
  })
 }
 function glint(x,y,r,col=ivory){
  wash(x,y,r*2,r*2,a+'a0');shape([x-r,y,x-1,y-1,x,y-r*1.25,x+1,y-1,x+r,y,x+1,y+1,x,y+r*1.25,x-1,y+1],col)
 }
 function bolt(x,y,X,Y){
  for(const [w,col] of [[4,'#665cf1'],[1.45,'#e8ffff']])line(col,w,x,y,(x+X)/2-4+4*u,(y+Y)/2-3,(x+X)/2+3+4*u,(y+Y)/2+1,X,Y)
 }
 function gem(x,y,r,h,b){
  shape([x,y-h,x+r,y-3,x+r*.6,y+h*.55,x,y+h,x-r,y+3,x-r*.74,y-h*.58],grad(x-r,y,x+r,y,'#332b64',b,'#373560'),ink,2);
  shape([x,y-h+2,x+1,y+h-3,x-r*.65,y-2],b);
  shape([x,y-h+2,x+r*.81,y-4,x,y+2],ivory+'c3')
 }
 function skull(x,y,r,angle=0){
  at(x,y,angle,()=>{
   c.scale(r/8,r/8);
   shape([-5,8,-5,5,-8,2,-8,-4,-4,-8,3,-8,7,-5,8,1,5,4,5,8],grad(-3,-7,3,7,'#fff5cd','#e1c39d','#937865'),ink,1.6);
   for(const s of [-1,1])oval(3.35*s,.4,2.3,2.75,ink,null,0,.3*s);
   shape([0,2,1.45,5,-1.45,5],ink);
   for(const X of [-2,1])line('#584138',1,X,6,X,8)
  })
 }
 function glyph(k,x,y,r){
  at(x,y,0,()=>{
   c.scale(r/10,r/10);
   if(k==='fire'){
    shape([-7,6,-8,-5,-3,-2,2,-12,4,-3,8,-6,7,4,1,9],a,ink,1.3);lance(0,7,-1.5,11,7,ivory)
   }else if(k==='cold'){
    for(let j=0;j<6;j++)at(0,0,j*T/6,()=>{line(a,2.2,0,0,10,0);line(ivory,1.3,6,-3,9,0,6,3)})
   }else if(k==='lightning')shape([-1,-11,8,-11,2,-2,8,-2,-5,12,-2,2,-8,2],a,ink,1.3);
   else if(k==='chaos'){
    for(let i=0;i<3;i++)at(0,0,i*T/3,()=>arc(3,2,15,-5,-1,-9,i===0?ivory:a,3));dot(0,0,2,ivory)
   }else {box(-7,-7,14,14,a,ink,1.2);box(-4,-4,8,8,'#583832');line(ivory,1.5,-6,5,-6,-6,5,-6)}
  })
 }
 if(id.includes('_ring_')){
  const blast=id.startsWith('volatile'),r=54,v=blast?1-t:t;
  dot(0,0,r,a+'15',ink+'b0',4.1);dot(0,0,r,null,a,1.9);
  if(fine)for(let i=0;i<(blast?12:8);i++)at(0,0,T*i/(blast?12:8),()=>{
   const s=i%3?2:4;
   shape([r-2,-s,r+4,0,r-2,s,r-2-s,0],a,ink,1.3);
   if(!blast)line(ivory,1.3,r-9,0,r-5,0)
  });
  alpha(.18+.76*sin(PI*v),()=>dot(0,0,7+v*43,null,a,fine?2.3:1.4));
  if(m.field)return; // The live cask or turret already occupies the centre.
  if(blast){
   for(let j=0;j<3;j++)at(0,0,j*T/3,()=>shape([42,-6,33,0,42,6,39,0],a,ink,1));
   if(fine){
    Patina.mark('burst');
    // Shards opening out of the same three-way split as the rim.
    for(let j=0;j<3;j++)at(0,0,j*T/3,()=>{
     shape([4,-2,10,-5,16,0,10,5,4,2,9,0],a,ink,1.25);
     shape([9,-2,14,0,9,1,11,0],ivory)
    });dot(0,0,3.1,ivory,ink,1)
   }else{dot(0,0,12,'#2f1924be',a,1.4);line(ivory,3,0,-7,0,1);dot(0,6,1.9,ivory)}
  }else{
   dot(0,0,14,'#291a34d9',a,1.6);glyph(type,0,0,9)
  }
  return
 }
 if(id.startsWith('cask_')){
  const fungus=type==='spore_bladder',sac=type==='bile_cyst',keg=type==='powder_keg',cell=type==='arc_cell';
  if(fine)Patina.foot(c,type,fungus?'heath':sac?'clot':keg?'yard':cell?'frost':'forge',0,12,36);
  base(34,14,21);
  if(fungus||sac)for(let i=0;i<12;i++){
   const x=37*cos(i*T/12),y=19+16*sin(i*T/12);
   const col=fungus?'#9ea24f':'#aa3b4a';
   for(const [b,w] of [[ink,6],[col,3.5]])arc(0,15,x*.67,y+sin(i*7)*13,x+n()*7,y,b,w);
   if(fungus&&i%2)lance(x*.73,y,i*.9,14,7,'#91b751',ink,1.1)
  }
  if(spent){
   const f=keg?'#8a482a':cell?'#6197cb':sac?'#973549':fungus?'#93ad4b':'#53333a';
   oval(0,16,30,13,ink);
   for(let i=0;i<22;i++){
    const x=cos(i*2.4)*(21+n()*24),y=14+sin(i*2.4)*(12+n()*11);
    flake(x,y,2+n()*6,2+n()*4,ink,n,i);flake(x-1,y-2,3+n()*4,2,f,n,i)
   }
   if(keg){
    for(let j=-2;j<=2;j++){
     const x=j*11,h=10+n()*24;
     shape([x-5,12,x-7,12-h,x,21-h,x+5,15-h,x+6,14],wood,ink,1.65)
    }
    arc(-28,9,-1,29,27,10,ink,9);arc(-28,9,-1,29,27,10,metal(28),5)
   }else if(cell){
    for(const x of [-21,-9,8,17])at(x,12,x*.03,()=>gem(0,0,7,10+n()*9,'#7fc7ef'));
    arc(-25,14,2,32,26,17,brass(26),6)
   }else{
    for(let j=0;j<10;j++)lance(0,14,j*T/10,15+n()*19,8+n()*4,f,ink,1.3);
    oval(0,13,19,8,ink);oval(1,13,15,5,sac?'#d3b82f':fungus?'#6b8032':'#d64517');
    if(sac)for(let i=0;i<7;i++)oval(35*n()-16,n()*11+17,6,3,'#d7bc35')
   }
   return
  }
  if(hot)wash(0,-4,62,60,a+'ad');
  if(keg){
   shape([-27,-24,-19,-34,18,-34,27,-24,30,1,26,21,16,28,-16,28,-26,21,-30,0],grad(-28,0,30,0,'#622223','#c44825','#ec7435','#a83426','#592336'),ink,2.4);
   for(let j=-2;j<=2;j++){
    const x=j*10;arc(x,-19,x*1.25,4,x,25,'#592332',1.8);
    if(fine)arc(x+2,-14,x*1.21+2,4,x+2,19,'#fda84e',1)
   }
   for(const y of [-16,12]){
    for(const [w,b] of [[10,ink],[6,metal(29)]])arc(-28,y,0,y+16,28,y,b,w);
    for(const x of [-19,0,19])pin(x,y+8-x*x*.011,1.65)
   }
   oval(0,-24,28,14,metal(27),ink,2);
   oval(0,-24,23,10,'#793124',ink,1.6);arc(-19,-25,0,-36,19,-25,'#d98541',2);
   oval(-6,-24,6,4,ink,gold,1.5);
   for(const [b,w] of [[ink,7],['#e2bc82',3.6]])arc(-6,-24,1,-54,21,-43,b,w);
   if(fine)for(let j=1;j<10;j++){const v=j*.1,x=-6+14*v+13*v*v,y=-24-60*v+41*v*v;line('#703124',1,x-1.7,y-1,x+1.5,y+1.5)}
   if(hot)fire(21,-43,.77);
   if(fine)skull(0,2,8,.09)
  }else if(fungus){
   for(let j=0;j<7;j++){
    const x=j*7-21;
    arc(.65*x,23,x*1.6,4,x,-8,ink,7);arc(.65*x,23,x*1.6,4,x,-8,'#d2ab62',4)
   }
   oval(-1,-8,33,29,grad(-10,-38,13,20,'#f1d969','#9fb946','#486739','#36332d'),ink,2);
   for(let j=0;j<8;j++){
    const x=21*cos(j*2.4),y=-11+15*sin(j*2.4);
    oval(x,y,6,4,'#82913b',ink,1.4,j*.26);oval(x,y,hot?5:3.8,hot?3.2:2,hot?'#feff9f':'#343532',null,0,j*.26)
   }
   if(fine)for(let j=0;j<28;j++){
    const x=28*cos(j*2.4),y=-9+24*sin(j*2.4);dot(x,y,1+n()*1.9,'#dce46e','#5b6028',.75)
   }
   for(let j=0;j<3;j++){
    const x=11*j-10,y=-38+6*sin(j*2)-(fine?6*cos(j*4):0);
    shape([x-3,-25,x-6,y,x+6,y,x+2,-25],'#adbd4f',ink,1.6);
    oval(x,y,7,4,hot?ivory:ink,'#ecbd52',2)
   }
  }else if(cell){
   oval(0,19,28,12,brass(28),ink,2);oval(0,15,23,10,ink,gold,1.3);
   for(const s of [-1,1])at(0,0,0,()=>{
    c.scale(s,1);
    shape([16,19,25,0,25,-21,17,-28,32,-23,36,-4,28,17],brass(33),ink,2);
    pin(28,-5,3.4);line('#fdda83',1.4,28,-18,31,-8);
    if(hot){bolt(28,-12,7,-37);bolt(30,-13,16+u*4,2);glint(29,-13,6)}
   });
   gem(0,-14,16,32,hot?'#d6ffff':'#54c9fa');
   line(ink,2,-11,-18,-1,-12,5,-18,12,-13);line(a,1.3,-2,-10,3,-3,1,9);
   if(fine)for(const s of [-1,1])gem(13*s,9,6,11,a)
  }else if(sac){
   oval(-7,-6,27,31,grad(-17,-32,3,18,'#f7906e','#af2842','#551830'),ink,2,-.5);
   oval(16,0,18,24,'#cd3c45',ink,2,.47);
   for(let i=0;i<12;i++){
    const x=16*sin(i*7)-8,y=-5+19*cos(i*7),r=4+n()*6;
    dot(x,y,r,'#8c293a','#591b2d',1.1);dot(x-1,y-1,r*.81,hot?'#fbeb5c':'#e2a933');dot(x-r*.4,y-r*.46,r*.25,ivory)
   }
   for(const [x,y] of [[21,-19],[12,10],[-24,7],[-3,-30]]){
    for(const [w,b] of [[6,'#471329'],[3,'#ff7d66']])arc(x*1.26,20,x-17,y-8,x,y,b,w)
   }
   if(fine){arc(14,-12,30,-7,22,2,'#ffbba2',2);for(let i=0;i<9;i++)dot(17+7*cos(i),5+9*sin(i),1+n()*2,'#fa7671','#962941',1)}
  }else{
   oval(0,-4,31,33,grad(0,-35,0,22,'#ffba1a','#ff4a0c','#742522'),ink,2);
   for(let j=0;j<9;j++)at(0,-4,j*T/9,()=>{
    const x=hot?6:0,h=26+n()*11;
    shape([x+6,-1,x+18,-6,x+h,-10,x+h+1,6,x+21,6],grad(8,0,h,0,'#a43622','#51313b','#261f2d'),ink,1.6);
    if(fine)line('#ca5642',1.4,x+13,-2,x+22,-5,x+h-1,-6)
   });
   dot(0,-4,hot?14:7,'#ff7812','#f72c14',2);glint(0,-5,hot?10:4)
  }
  if(hot){
   for(let j=0;j<12;j++){
    const v=(j*.35+t)%1;
    dot((keg?21:0)+(keg?12:31)*sin(j*7+v),-14-(keg?27:0)-v*(keg?19:42),1.2+n()*1.6,j%3?a:ivory,ink,.64)
   }
   if(!keg)wash(0,-17,42,41,a+'6f');if(sac){for(const x of [-21,-8,12])arc(x,4,x+6,-7,x+1,-20,'#ffdd76',2.3)}
  }
  return
 }
 if(id.startsWith('ley_cap_')){
  const broken=id.endsWith('fused'),charge=id.includes('active')?3:id.includes('charge_2')?2:id.includes('charge_1')?1:0;
  base(39,16,19);
  const stone=grad(-32,0,33,0,'#514858','#8e8892','#746375','#3a354a');
  for(const [j,y] of [[0,15],[1,8]]){
   shape([-36,y-3,-21,y-17,20,y-17,36,y-3,30,y+10,18,y+16,-16,y+16,-33,y+9],stone,ink,2);
   line(j?gold:'#aaa09c',1.6,-32,y-3,-18,y+7,17,y+7,32,y-3)
  }
  oval(0,3,27,14,ink,brass(28),3);
  for(const s of [-1,1])at(0,0,0,()=>{
   c.scale(s,1);
   const y=broken&&s>0?-6:-26;
   shape([16,10,19,-7,26,y-8,32,y-4,35,-7,29,13],stone,ink,2);
   shape([18,2,26,y-8,31,y-5,27,1],brass(36),ink,1.4);
   if(fine)line('#e4c387',1.6,31,-2,28,6,25,7);
   if(charge===3)bolt(26,-24,9,-33)
  });
  if(broken){
   for(let i=0;i<6;i++){const x=n()*37-18;at(x,3,n()*2-1,()=>gem(0,0,5+n()*5,7+n()*6,'#897582'))}
   line(black,3,-18,13,-8,22,-11,26,-3,30);line(black,2.4,20,8,9,16,13,22)
  }else{
   const y=-15-charge*3+(charge===3?1.7*u:0);
   if(charge)wash(0,y,34+7*charge,31+7*charge,a+'8d');
   at(0,y,0,()=>{
    shape([0,-26,17,-11,15,11,0,24,-15,11,-17,-11],metal(19),ink,2.2);
    shape([0,-21,13,-9,11,9,0,18,-11,9,-13,-9],'#2d233b',charge?a:'#544761',1.7);
    if(charge)glyph(type,0,-1,12);else{dot(0,-1,7,null,'#8f7990',2);dot(0,-1,3,'#685d76')}
   });
   if(charge===3)for(let i=0;i<8;i++)glint(15*sin(i*8+p),-39-14*cos(i*7+p),2)
  }
  for(let i=0;i<3;i++){
   const x=16*i-16,y=i===1?21:17;
   dot(x,y,6.8,ink,gold,1.3);
   if(i<charge){dot(x,y,4.7,a);glint(x,y,3.5)}
   else if(fine)dot(x,y,3.8,'#463849')
  }
  return
 }
 const timber=type==='timber_stack',bone=type==='bone_chandelier',slag=type==='slag_ladle';
 function timberBeam(x,y,h,w,angle=0){
  at(x,y,angle,()=>{
   box(-w,-h,2*w,2*h,grad(-w,0,w,0,'#773d28','#d98943','#8f4526','#613322'),ink,1.8);
   for(const j of [-1,1])line('#582326',1,j*w*.4,-h+2,j*w*.22,h*.22,j*w*.45,h);
   oval(0,-h,w,4,'#e5b974',ink,1.6);oval(0,-h,w*.47,1.6,null,'#854133',1)
  })
 }
 function charge(){
  if(timber){
   for(let j=-1;j<=1;j++)timberBeam(j*13,2*sin(j*3),34-j*j*3,7.5,-j*.03);
   for(const y of [-20,15]){box(-22,y,44,6,metal(22),ink,1.5);for(const x of [-15,14])pin(x,y+3)}
  }else if(bone){
   dot(0,0,26,null,ink,10);dot(0,0,26,null,brass(28),5);
   for(let i=0;i<6;i++)at(0,0,i*T/6,()=>{
    line(ink,6,0,0,23,0);line('#dac79f',2.6,0,0,22,0);pin(19,0);
    skull(28,0,7,-1.57);
   });
   for(let j=0;j<6;j++){
    const x=24*cos((j+.5)*T/6),y=24*sin((j+.5)*T/6);
    box(x-2.4,y-7,4.8,9,ivory,ink,1);fire(x,y-7,.38)
   }
   skull(0,-1,10)
  }else if(slag){
   const front=[];
   for(let j=0;j<18;j++)front.push(12+7*sin(j*.19)+3*cos(1.5*j-p),j*4-34);
   shape([...front,-10,32,-31,27,-7,20,-23,17,-40,10,-7,3,-21,-3,-37,-6,-20,-10,-27,-16,-6,-22,-24,-33],grad(-31,0,21,0,'#531e29','#bd361d','#ff8514','#fbd43c'),ink,2);
   line('#fff68b',3,...front);
   for(let j=0;j<16;j++){
    const y=j*4-30,x=12*(sin(j*3.6+p)-.4);
    if(j%3)arc(x-13,y+3,x,y-4,12,y-1,j%2?'#ff9229':'#ffe040',1+n()*2);
    else flake(x,y,4+n()*6,2+n()*3,'#742029',n,u*.2);
    if(j%2)dot(23+n()*7,y,1+n()*2,ivory,'#dd4118',.9)
   }
   wash(3,0,50,51,'#ff77254d')
  }else{
   shape([-28,-9,-18,-27,4,-30,24,-18,30,5,15,26,-8,31,-28,16],'#554f61',ink,2.4);
   shape([-28,-9,-18,-27,4,-30,24,-18,13,-4,-7,7,-22,2],'#b2a698');
   shape([-18,-26,4,-30,13,-23,-11,-15,-24,-12],'#e4cfac');
   shape([-24,3,-8,8,14,-2,7,16,-10,26,-23,16],'#8d8490');
   line('#473e4b',2,-14,-21,-8,-15,-12,-8,1,4,7,14);
   if(fine)for(let j=0;j<22;j++)flake(n()*38-19,n()*35-18,1+n()*4,1+n(),j%2?'#51405d7d':'#fff2cc88',n)
  }
 }
 if(id.includes('_groove_')){
  for(const s of [-1,1]){
   const y=13*s;
   for(let i=0;i<40;i++){
    const x=i*4.3,Y=y+1.2*sin(i*.52+s)+n()*.9;
    if(i%11===8&&fine)continue;
    wash(x,Y,14,7,slag?'#42142366':'#100e1c33');
    line(ink+'97',1.4+n()*1.8,x,Y,x+5,Y+n());
    if(fine){
     line(a+'a3',1,x,Y+2,x+4,Y+2);
     if(i%2)flake(x,Y+s*(4+n()*7),1+n()*4,1+n()*2,i%3?'#27182893':a,n);
     if(slag&&i%3===1)line('#ff5d19',1.6,x,Y,x+3,Y-1,x+6,Y+1);
     if(timber&&i%7===1)lance(x,Y+3,-.61,11,4,'#d59c4c',ink,.76);
     if(bone&&i%8===1)at(x,Y+s*6,u*.2+i,()=>{line('#c7b085',2.4,-4,0,4,0);for(const X of [-4,4])dot(X,0,1.9,ivory)})
    }
   }
  }
  for(let i=0;i<4;i++){
   const x=i*42+15;
   line(ink,4,x,-6,x+7,0,x,6);line(a,1.8,x,-6,x+7,0,x,6)
  }
 }else if(id.startsWith('deadfall_chock_')){
  base(30,10,20);
  const f=slag?metal(27):bone?'#ebce9b':timber?wood:'#958574';
  shape([-24,-21,-11,-29,29,-6,29,19,-20,23,-30,15],f,ink,2);
  shape([-24,-21,28,7,29,19,-20,23,-29,15],'#522b3781',ink,1.4);
  line('#fff0c3',2,-18,-21,25,3);
  for(const x of [-12,-3]){line(ink,8,x,-16,x-4,20);line('#d23b28',5,x,-16,x-4,20)}
  oval(-8,-23,9,8,ink,ink,6);oval(-8,-23,9,8,null,gold,3);
  if(bone)skull(5,9,7);else if(slag)line('#ff813b',3,6,6,11,14,20,13);
  else if(timber)arc(5,7,12,11,23,9,'#562927',2);
  pin(-8,2,3)
 }else if(loads[id.slice(9)]){
  const x=m.fixed?0:116*t-52;
  for(let i=0;i<12;i++)flake(x-25-n()*35,(n()-.5)*47,3+n()*6,2,i%3?a+'8a':ink+'93',n);
  at(x,0,timber||slag?0:bone?.08*u:p,charge)
 }else{
  const release=m.release??(spent?1:0);
  base(release>.5?39:45,bone&&release>.5?9:21,10);
  if(bone){
   for(const s of [-1,1]){
    for(let j=0;j<(release>.24?3:7);j++){
     const x=s*(35-j*3.5),y=-42+j*6.4;
     oval(x,y,j%2?2:4,5,null,ink,4.4);oval(x,y,j%2?2:4,5,null,'#b9a990',2)
    }
    skull(s*35,-42,8)
   }
   if(release>.24)for(const s of [-1,1]){
    for(let j=0;j<9;j++){
     const x=s*(35-j*3.1),y=16+sin(j*.44)*7+s*5;
     oval(x,y,4.2,j%2?1.9:3.3,null,ink,4);
     oval(x,y,4.2,j%2?1.9:3.3,null,'#bba284',1.75)
    }
   }
  }else{
   for(const y of [-26,23]){
    at(0,y,0,()=>timberBeam(0,0,41,6,PI/2));
    for(const x of [-30,23]){box(x-4,y-7,8,14,metal(36),ink,1.2);pin(x,y)}
   }
   for(let j=0;j<3;j++)timberBeam(-29+j*12,0,19,6);
   if(!timber)for(const x of [-29,-6]){box(x-3,-20,6,40,metal(24),ink,1.3);pin(x,-14);pin(x,14)}
   if(!slag)timberBeam(-34,0,34,5)
  }
  if(slag){
   at(0,0,release*.76,()=>{
    shape([-34,-9,32,-9,23,20,10,28,-16,26,-28,18],metal(34),ink,2.4);
    oval(0,-10,34,21,brass(34),ink,2.2);oval(0,-10,29,16,spent?'#47202b':'#ff5015',ink,1.7);
    if(!spent){
     oval(0,-11,23,10,'#ffb11e');wash(0,-8,44,25,'#ffd92194');
     for(let j=0;j<14;j++)dot(19*sin(j*7),-9+6*cos(j*5),1+n()*2,ivory)
    }
    for(const x of [-22,21])pin(x,10,4)
   })
  }
  if(release<1&&(!slag||release>0)){
   at(138*release,0,bone?release*.6:slag||timber?0:release*4,charge)
  }
  if(fine&&release>.5)for(let j=0;j<20;j++)flake(62*n()-20,42*n()-16,2+n()*5,2,j%2?a:ink,n,j)
 }
}
function change(c,from,to,u,t){
 const {dot,at,alpha,shape,oval,wash}=Edges.tools(c),f=sin(PI*u);
 if(to.startsWith('deadfall_')){
  draw(c,u<.59?from:to,3,t,{release:min(1,u*u*1.23)});return
 }
 const ley=to.startsWith('ley_'),priming=to.endsWith('primed'),burst=!ley&&!priming;
 const hue=Object.keys(hues).find(k=>to.includes(k)),a=hues[hue]||gold;
 if(priming)at(2*f*sin(u*32),0,.035*f*sin(40*u),()=>draw(c,u>.29?to:from,3,t));
 else draw(c,u>(ley?.49:.23)?to:from,3,t);
 alpha(f,()=>{
  wash(0,-7,ley?50:69,53,a+'ac');
  if(burst)oval(0,1,u*81,u*46,null,ivory,2.2);
  for(let j=0;j<(burst?30:16);j++){
   const v=(u+j/17)%1,r=ley?52*(1-u):burst?u*(33+j%6*8):34;
   const x=r*cos(j*2.4+u*(ley?2:0)),y=-7+r*.58*sin(j*2.4+u*(ley?2:0))-(burst?f*21:priming?v*25:0);
   if(burst)at(x,y,j+u*7,()=>shape([-4,-2,4,-1,1,4],j%3?a:ivory,ink,1));
   else dot(x,y,1+j%3,j%4?a:ivory)
  }
 })
}
// The field already advances track riders. Use the real track position,
// orientation and collider proportions, never the gallery's sample travel.
function world(c,d,now){
 const id=d.kind;
 c.save();c.translate(d.pos.x,d.pos.y);
 if(id.startsWith('deadfall_')){
  c.rotate(d.rot||0);
  if(id.includes('groove_')){
   const length=Math.max(48,d.radius);
   c.translate(16,0);c.scale((length-16)/174,1)
  }else if(loads[id.slice(9)]){
   const [w,h]=id.endsWith('logs')?[18/22,1]:id.endsWith('wave')?[20/23,1]:id.endsWith('boulder')?[26/30,26/30]:[27/36,27/36];
   c.scale(w,h)
  }else{
   const k=d.radius/(id.includes('chock_')?26:34);c.scale(k,k)
  }
  draw(c,id,3,now*.73,{fixed:true,field:true})
 }else if(id.includes('_ring_')){
  const k=d.radius/54;
  c.scale(k,k);
  draw(c,id,3,(now*.81)%1,{field:true})
 }else{
  const k=d.radius/30;
  c.scale(k,k);Switches.world(c,d,now)
 }
 c.restore()
}
return {draw,change,world}
})();
