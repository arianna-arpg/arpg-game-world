import { Wild } from './wild.js';
import { Craft } from './craft.js';
import { Joinery } from './joinery.js';
import * as Relief from '../worldRelief';
// Edition 30 • local units around each object's ground socket. Timber,
// pins, worn courses and loose dirt are shared with the settlement brush.
export const Lapidary=(()=>{
const ids=new Set(`mausoleum_door iron_fence broken_cart ritual_plinth_ready ritual_plinth_spent ritual_brazier_cold ritual_brazier_lit stool hollow_log stump still_ironbark_ready still_ironbark_spent fallen_shieldbearer_ready fallen_shieldbearer_spent fallen_arcanist_ready fallen_arcanist_spent slumped_shell regent_brazier regent_brazier_lit votive_basin stone_cistern toll_arch hollowed_rot_stump fitted_face ossuary_bone_stack boulder_cradle scree_wake wyrm_coil burial_mound mere_court_stone mere_bloom surge_stone charge_cell spent_cell merc_bedroll waystone waystone_lit toll_post riftshard pyre_node gale_node rime_node stone_node survey_spire survey_spire_lit smolderstone harvest_geode geode_crack harvest_sunstone harvest_frostvein harvest_tideglass harvest_cropstone harvest_gloomcap bell_jar tender_idol harvest_idol concealed_wayfarer_fire_cold_log concealed_smuggler_stash_ready_hollow_log concealed_maw_plant_0_stump concealed_harvest_amberbole_stump concealed_ley_cap_dormant_standing_stone concealed_font_shard_void_ready_obsidian concealed_font_shard_ley_ready_standing_stone concealed_font_shard_aether_ready_standing_stone glitter_fallen_log glitter_field_rock`.split(' '));
const {sin,cos,PI,hypot,atan2}=Math,T=PI*2;
function paint(c,k,t=0,d,custom){
 if(!custom&&!ids.has(k))return false;
 return Joinery.paint(c,k,t,d,({P,n,shingles,lantern,beam,pin,base,bind,post,stone,pair,ink,shade,oak,honey,rope,cream,iron,dark,wood,metal,green,tile,fire})=>{
 const {at,shape,box,grad,line,oval,dot,arc,wash,lance,flake}=P,{tone,mix}=Wild;
 const granite='#817675',ivory='#ead6b0',gold='#d19846',bone='#dbc799',steel='#76767f',pine='#4e6846',moss='#8d9e4b',jade='#69e7ca',coal='#412f32',lit=k.endsWith('lit'),spent=k.endsWith('spent');
 const local=(x,y,a,z,f)=>at(x,y,a,()=>{c.scale(z,z);f()});
 function leaf(x,y,a,l,b,col=moss){
  at(x,y,a,()=>{shape([0,0,l*.36,-b,l*.75,-b*.78,l,0,l*.53,b,l*.24,b*.7],grad(0,-b,0,b,tone(col,.28),col,tone(col,-.3)),tone(col,-.48),.53);line(tone(col,.49),.65,0,0,l*.76,-.4)})
 }
 function tufts(x,y,r=1){
  local(x,y,0,r,()=>{for(let i=0;i<6;i++)leaf(n()*5,y*.02,-3+i*.58,7+n()*9,1+n()*2,i%2?pine:moss)})
 }
 function boulder(x,y,r,f=granite,a=0,h=.77){
  at(x,y,a,()=>{
   c.scale(r/22,r*h/17);
   const v=n()*5,u=n()*6,g=tone(f,-.27);
   shape([-22,0,-17,-11,-7,-16,10-v,-15,20,-7,22,6,16,13,3,17,-14,14,-21,8],grad(0,-14,0,16,tone(f,.19),f,g),tone(f,-.62),.94);
   shape([-21,0,-17,-11,-7,-16,10-v,-15,16,-9,6,-5,-6-u,4,-15,7],tone(f,.21));
   shape([-12,4,7,-6,16,-9,12,5,0,10],tone(f,.06));
   shape([16,-9,19,-6,21,5,16,12,4,16,12,5],g);
   line(tone(f,.52),1.16,-21,0,-16,-10,-7,-15,8-v,-14);
   line(tone(f,.31),.85,-16,7,-10,3,6,-5);
   line(tone(f,-.44),.83,4-u,16,7-u,10,4-u,8,8-u,2);
   for(let i=0;i<22;i++)flake(n()*30-15,n()*19-10,n()*2+.6,n()+.4,i%2?'#f3dbb335':'#251c2833',n)
  })
 }
 function foot(w=40,y=14,f=granite){
  base(0,y,w,16,f);for(let i=0;i<13;i++)boulder((n()-.5)*w*2,y+n()*18-6,n()*3.8+1.2,f,n()-.5)
 }
 function wheel(x,y,r,a){
  local(x,y,a,r/16,()=>{
   oval(0,2,16,16,null,ink,4);
   for(let i=0;i<9;i++)beam(0,0,cos(i*T/9)*15,sin(i*T/9)*15,2.5);
   oval(0,0,15,15,null,wood,3.6);oval(0,-.5,16,16,null,metal,1.3);oval(0,-1,14,14,null,honey,.75);pin(0,0,4)
  })
 }
 function cart(){
  base(0,2,44,24);
  at(-5,-6,.26,()=>{
   beam(5,-11,46,-9,4);beam(6,11,34,12,4);beam(-5,-27,-5,23,5,wood);
   wheel(-6,-19,11,0);
   for(let i=-2;i<3;i++)beam(-26+n()*5,i*6,i===0?4:17+n()*5,i*6,6,i%2?oak:'#a37140');
   for(const x of [-20,14]){beam(x,-16,x,15,4,wood);pin(x,-12);pin(x,12)}
   for(const j of [-1,1])beam(-28,j*15,j<0?20:4,j*15,4.5);
   for(const [x,y,a] of [[6,1,.5],[1,6,.23],[-6,-7,-.23]])at(x,y,a,()=>beam(-10,0,12,0,3.6,'#b48251'));
   bind(26,-11,6)
  });
  for(let i=0;i<9;i++){const x=n()*45-20,y=15+n()*13;beam(x,y,x+n()*11,y+n()*7,1.8)}
  wheel(19,17,15,-.12);tufts(-30,6,.68)
 }
 function arch(){
  base(0,3,50,22,'#c28c57');
  for(let i=-2;i<=2;i++)stone(i*8,10+n(),8,17,'#b8865a');
  pair(s=>{
   for(let j=0;j<6;j++)stone(31,17-j*8, j===0?24:j===5?23:18,8.4,j%2?'#cb915c':'#dbac70');
   stone(31,19,27,6,'#af774d');stone(31,-25,26,6,'#e2b97e');
   box(26,-19,10,27,'#936042',dark,.64);box(27,-19,8,26,'#bd894f');line('#ffe1a1',1,28,5,28,-18,34,-18);
   box(29,-18,4,22,'#59847b',dark,.6);shape([31,-14,35,-8,31,-2,27,-8],gold,dark,.54);pin(31,-8);
   for(let j=0;j<6;j++)flake(34+n()*12,14+n()*10,n()*8,2,'#e4b67783',n);
   beam(40,-24,40,-37,2,wood);
   shape([39,-36,51,-31,46,-27,48,-19,40,-25],s>0?'#b74430':'#a83d2a',dark,.74);
   line('#f8b858',.74,40,-34,48,-31,44,-27)
  });
  // The soffit remains open, with a high, slightly pointed keystone.
  const pt=(j,r)=>[-cos(PI*j/11)*r,-26-sin(PI*j/11)*r*.76];
  for(let j=0;j<11;j++){
   const R=j===5?39:35;
   const pts=[...pt(j,20),...pt(j,R),...pt(j+1,R),...pt(j+1,20)];
   shape(pts.map((q,i)=>i%2?q+5:q),'#7e4a36',dark,.88);
   shape(pts,j===5?'#ac7040':j%2?'#da9c5b':'#edc488','#6d412d',.92);
   line('#ffdda2',1,...pt(j,R-1),...pt(j+1,R-1))
  }
  shape([-5,-51,0,-55,5,-51,3,-43,0,-39,-3,-43],'#477c76',dark,.67);pin(0,-49,2)
 }
 function basin(){
  const court=k==='stone_cistern',altar=k.startsWith('ritual_plinth'),regent=k.startsWith('regent'),brazier=k.includes('brazier'),flame=lit||altar&&!spent;
  const w=court?42:altar?37:brazier?26:32,y=court?-1:altar?-10:-9;
  const clay=regent?'#675357':brazier?'#895237':'#958675';
  base(0,8,w+4,23,clay);
  if(altar){
   for(let j=0;j<2;j++)for(let i=-1;i<=1;i++)stone(i*(26-j*4),23-j*7,26-j*4,36,clay);
   for(const x of [-29,29]){stone(x,11,11,33,'#a09082');pin(x,4,2)}
   box(-18,7,36,8,'#713539',ink,.7);line(gold,1,-16,13,16,13)
  }
  if(brazier){
   for(const x of [-1,1]){beam(x*22,21,x*9,2,6,regent?steel:wood);pin(x*21,21,3)}
   beam(-22,14,22,14,4,iron);post(0,21,17,4);
   shape([-w,y,w,y,17,9,7,14,-9,14,-18,9],grad(-w,0,w,0,dark,clay,'#c38b53',clay,ink),ink,1);
   for(let i=-2;i<=2;i++)line(gold,1.25,i*10,y+3,i*6,10)
  }
  const h=w*(court?.68:.59);
  oval(0,y+5,w,h,tone(clay,-.48),ink,.95);
  oval(0,y,w,h,tone(clay,-.36),ink,.9);
  for(let i=0;i<14;i++){
   const pt=(j,r)=>[cos(j*T/14)*r*w,y+sin(j*T/14)*r*h];
   const f=tone(clay,n()*.25-.09);
   shape([...pt(i,.73),...pt(i,1),...pt(i+1,1),...pt(i+1,.73)],grad(...pt(i,1),...pt(i+1,.74),tone(f,.36),f),tone(f,-.64),.63);
   line(tone(f,.58),.78,...pt(i,.98),...pt(i+1,.98))
  }
  oval(0,y,w*.73,h*.73,grad(0,y-h*.72,0,y+h*.72,coal,brazier||altar?'#582a27':'#285159',brazier||altar?'#342329':'#77b7a8'),ink,.94);
  if(brazier||altar){
   for(let j=0;j<18;j++)flake((n()-.5)*w,y+(n()-.5)*h,3+n()*3,2,flame&&j%3===0?fire:tone('#655052',n()*.44-.25),n);
   if(flame){
    wash(0,y-6,47,40,'#ff9d2c86');
    for(let i=-2;i<=2;i++){
     const x=i*5,Y=y-14-(2-Math.abs(i))*8+sin(t*6+i)*3;
     shape([x-6,y+2,x-4,y-7,x+sin(t*5+i)*4,Y,x+5,y-9,x+6,y,x,y+4],grad(0,Y,0,y+2,'#f96524','#ff9f2b','#fff8b0'));
     dot(x+2,Y-4,1,fire)
    }
   }
   if(regent)pair(()=>{beam(24,-4,26,-23,3,metal);pin(26,-23,3)});
   if(altar)for(const x of [-29,29]){oval(x,4,4,2,cream,ink,.74);box(x-3,-4,6,8,ivory,wood,.6);dot(x,-5,2,flame?fire:ink)}
  }else{
   for(let i=0;i<4;i++)arc(-16+i*4,y+i*3,0,y+8+i,15-i,y+3*i,'#9dded0a8',.85);
   if(court)tufts(-32,10,.88);else for(let i=0;i<3;i++)pin(-10+i*7,y-1+n()*7,2.5,gold)
  }
 }

 function timber(){
  const stump=k.includes('stump'),hollow=/rot|hollow/.test(k);
  base(0,7,40,19,'#7d693f');
  if(k==='stool'){
   for(const x of [-19,18])beam(x,17,x*.63,-11,8,wood);
   beam(-18,11,17,11,4);oval(0,-3,29,20,wood,ink,1.12);
   oval(0,-8,29,19,grad(-25,-20,21,7,'#e1af6c',oak),dark,.94);
   for(const y of [-16,-7,2]){const X=Math.sqrt(1-((y+8)/19)**2)*28;line(wood,1,-X,y,X,y);line(honey,.7,-X,y+1,X,y+1)}
   for(let i=0;i<12;i++){const x=n()*27-18,y=n()*26-21;line(wood+'ad',.68,x,y,x+n()*11,y-.5)}
   pin(18,-8);pin(-18,-8);return
  }
  if(!stump){
   at(0,0,-.36,()=>{
    beam(7,1,21,-26,7,wood);beam(16,-19,10,-25,4);
    oval(-34,0,8,15,wood,ink,1);
    for(let i=-2;i<=2;i++)beam(-33+n()*4,6*i,33+n()*6,6*i,6.5,i%2?wood:oak);
    for(let i=0;i<9;i++){
     const x=n()*58-31,y=n()*24-12;
     line('#492b23',.87,x,y,x+6,y-.7,x+10,y+.6)
    }
    for(let j=0;j<2;j++){
     const X=j?36:-34;
     oval(X,0,9,15,rope,ink,1.13);oval(X+.4,0,7,12,wood,dark,.61);
     oval(X+.4,0,5,10,hollow?'#271c20':honey,dark,.79);
     if(!hollow)oval(X,0,3,5,oak,dark,.59)
    }
    if(k.includes('fire'))shape([-16,-8,13,-10,2,-4,12,0,-9,-2,-21,0,-13,-4],'#281d1e');
    if(k.includes('stash')){bind(-12,-3,10);bind(-12,3,10)}
    for(let i=0;i<18;i++)flake(-32+n()*24,-11+n()*7,n()*7,2+n()*2,tone(pine,n()*.24),n)
   });tufts(23,-14,.65);tufts(-31,21,.79);return
  }
  for(let j=0;j<8;j++){
   const a=j*T/8+.19,r=32+n()*10;
   beam(cos(a)*8,sin(a)*7,cos(a)*r,sin(a)*r*.59+6,9,wood)
  }
  oval(0,1,28,22,wood,dark,1);
  for(let i=-3;i<=3;i++)beam(i*6,-13,i*8,19-Math.abs(i)*2,8,i%2?wood:'#8b512d');
  oval(0,-12,28,20,wood,dark,1.1);oval(0,-13,24,17,'#c58d52',dark,.94);
  for(let j=1;j<=4;j++)oval(.4*j-1,-12,j*5,j*3.6,null,j%2?wood:'#ad6c37',.82,-.1);
  if(hollow)oval(0,-12,18,12,grad(0,-24,0,-1,wood,'#281b20','#19131f'),dark,1);
  if(k.includes('maw'))shape([-16,-16,-4,-11,9,-17,15,-16,3,-7,-9,-9],coal);
  if(k.includes('amber')){line(dark,2,16,-26,10,-14,17,-9);dot(10,-12,3,fire)}
  for(const [x,y] of [[-24,-12],[24,10],[-28,14]])tufts(x,y,k.includes('maw')?1.23:.8)
 }
 function flask(){
  base(0,15,37,18);tufts(-25,10,1.2);
  for(let j=-1;j<=1;j++)beam(-26,11+j*6,28,11+j*6,6);
  beam(-29,0,27,0,4);post(-23,17,40,3);bind(-23,-14,8);
  for(let i=0;i<3;i++)leaf(-24,-18,-2.37+i*.88,15,3.5,i%2?pine:moss);
  oval(3,6,18,15,grad(-14,-4,21,14,'#bca059','#567046','#214736','#243331'),ink,1.2);
  shape([-13,2,-5,-10,-6,-22,11,-22,10,-10,19,2],grad(-13,0,18,0,'#46694d','#92aa60','#45623f','#203332'),ink,1);
  if(!spent){oval(3,7,15,10,'#7ca838');oval(3,4,14,6,'#c2d959');wash(3,2,22,18,'#cfff4899')}
  oval(3,-21,11,5,green,ink,1);oval(3,-21,7,3,ink);
  if(!spent){beam(3,-22,3,-28,12);oval(3,-28,6,3,honey,dark,.67)}
  bind(3,-15,18);arc(-9,8,-12,-3,-4,-6,'#f4ffce',2.3);
  beam(16,17,29,6,5);bind(23,11,7);leaf(22,12,-.75,15,4)
 }
 function fallen(){
  const knight=k.includes('shieldbearer'),mage=k.includes('arcanist'),col=mage?'#456683':knight?'#9a4333':'#5b6354';
  base(0,8,41,25,'#877556');
  const plate=(x,y,w,h,a)=>at(x,y,a,()=>{
   oval(0,1,w,h,grad(-w,-h,w,h,'#cdc3a5','#898a89','#494758','#403a41'),ink,.84);
   arc(-w*.72,-h*.49,-w*.94,0,-w*.64,h*.61,ivory,.97);
   line(iron,1,-w*.7,h*.5,w*.7,h*.5)
  });
  at(0,0,mage?-.81:knight?.65:.18,()=>{
   shape([-17,-16,15,-14,23,9,17,26,6,24,-3,32,-10,27,-28,31,-26,9],grad(-21,0,23,0,tone(col,-.47),col,tone(col,-.15)),ink,.83);
   for(const x of [-17,-8,6,14])line(tone(col,.45),.87,x,12,x*1.21,23);
   for(const x of [-1,1]){
    plate(x*10,19,6,12,x*.34);plate(x*13,29,6,5,x*.27);
    plate(x*20,0,6,12,x*.31);plate(x*16,-9,9,8,0)
   }
   if(mage){
    oval(0,0,14,18,grad(-12,0,14,0,'#7491ab',col,'#293646'),ink,.85);
    shape([-13,-16,0,-44,12,-23,13,-13,2,-9],col,ink,.84);
    oval(0,-19,11,9,'#212130','#bad2dc',1.75);line(gold,1.5,-11,-10,4,10,11,-11)
   }else{
    for(let j=2;j>=0;j--)plate(0,j*7-4,15-j*1.52,10,0);
    plate(0,-21,12,12,0);oval(0,-16,10,6,'#24212b',iron,.84);
    beam(0,-24,0,-12,2.6,metal);arc(-11,-19,0,-24,11,-19,ivory,1.26)
   }
   beam(-12,9,12,9,4,wood);pin(0,9,2,gold)
  });
  if(knight){
   at(-19,7,.48,()=>{
    oval(0,0,19,20,col,ink,1.28);oval(0,0,17,18,null,gold,2);
    for(let i=0;i<6;i++)pin(14*cos(i*T/6),15*sin(i*T/6),1.18);
    plate(0,0,7,7,0)
   })
  }
  const take=d?.take??(spent?1:0);
  if(take<1)at(0,-take*17,0,()=>{
   c.globalAlpha*=1-take;
   if(knight){
    beam(-23,34,17,-31,3.8);shape([13,-30,26,-44,21,-25],ivory,ink,.87);bind(14,-26,6)
   }
   if(mage)at(14,10,-.62,()=>{box(-8,-14,16,28,ivory,wood,.83);for(const y of [-13,13])beam(-10,y,10,y,5,'#e7c38c');box(-9,-2,18,4,'#9a3531');pin(0,0,3,gold)})
  })
 }
 function tomb(){
  foot();const mound=k==='burial_mound';
  if(mound){
   wash(0,-3,65,56,'#55643ac4');
   for(let i=0;i<22;i++){const a=n()*T;flake(cos(a)*28,sin(a)*15-7,10+n()*12,5+n()*7,tone(pine,n()*.35),n)}
   for(let i=0;i<7;i++){const a=i*.48+.12;boulder(-cos(a)*34,sin(a)*17+1,10+n()*4,'#877c6b',a)}
   for(let i=0;i<5;i++)tufts(i*13-27,-12+n()*16,.9);
   for(let i=0;i<28;i++)lance(n()*53-26,-10+n()*16,-1.85+n()*.7,5+n()*12,1.2,i%3?green:'#b3aa54');return
  }
  for(const x of [-1,1])for(let i=0;i<4;i++)boulder(x*(30+n()*7),9-i*11,12,granite,n()*.4);
  for(let j=0;j<5;j++){
   const count=j%2?4:3,w=55/count;
   for(let i=0;i<count;i++)stone(-27.5+w*(i+.5),12-j*9,w,9.1,granite)
  }
  for(const s of [-1,1])line('#302631',1.65,s*18,12,s*18,-20,s*13,-25,s*3,-25);
  line('#372c39',1.21,0,-24,0,11);line('#c6bba7',.9,1,-24,1,9);
  for(let i=0;i<3;i++)stone(0,14+i*4,37+4*i,4,'#978c79');
  for(let j=0;j<4;j++)boulder(j*16-23,-31,11+n()*3,'#807a71')
 }
 function bones(){
  const B=Craft.atelier(c,'crypt',P,ink,wood,cream,metal);
  base(0,7,40,21,'#74655a');
  for(let j=0;j<12;j++){const a=n()*T;B.shaft(cos(a)*20-7,sin(a)*13,14+n()*12,n()*T,.78+n()*.39)}
  B.rib(4,-1,.45,1.14,n);B.skull(-18,3,11,-.43);B.skull(19,12,8,.59);B.skull(7,-19,12,.24)
 }
 function coil(){
  base(0,11,43,21,'#716a4c');
  for(let i=0;i<21;i++){
   const a=.43+i*.258,r=7+i*.56,X=-cos(a)*28,Y=-sin(a)*22;
   local(X,Y,a-PI*.5,r/12,()=>{
    oval(0,0,9,12,grad(0,-12,0,12,'#a8ba63','#556a34','#384334'),ink,.76);
    for(let j=-1;j<=1;j++)at(j%2?0:4,j*6,0,()=>{
     shape([-5,-4,3,-4,7,0,3,4,-5,4,-2,0],j?'#697a3d':'#a5a550','#3e442d',.75);
     line('#d1cd80',.74,-4,-3,2,-3,6,0)
    })
   })
  }
  tufts(-26,14,.9);tufts(25,19,1)
 }

 function crystal(x,y,l,w,a,col){
  at(x,y,a,()=>{
   const A=tone(col,.54),B=tone(col,-.5),u=l*.72;
   shape([-w,1,-w,-u,-w*.22,-l,w,-u,w,0,0,w*.4],grad(-w,0,w,0,A,col,B),B,.85);
   shape([-w,-u,-w*.22,-l,w,-u,0,-u+4],A);
   shape([0,-u+4,w,-u,w,0,0,w*.4],B+'82');line(tone(col,.74),.84,0,0,0,-u+4,-w*.22,-l+2);
   line(A,.68,-w*.66,-u+4,-w*.69,-l*.27)
  })
 }
 function outcrop(){
  const rune=k.includes('standing_stone'),signal=k.startsWith('survey'),way=k.startsWith('waystone'),pyre=k.startsWith('pyre'),charge=k==='surge_stone';
  const obs=k.includes('obsidian'),tall=rune||signal||way||charge;
  const col=obs?'#484058':pyre||k==='smolderstone'?'#675055':k==='stone_node'?'#a27b50':'#847c72';
  foot(37,14,col);
  if(tall){
   pair(()=>{boulder(22,6,14,col,.14,1.33);boulder(30,16,8,col)});
   const g=signal?'#96846c':way?'#847770':col;
   shape([-19,14,-15,-29,-9,-49,9,-54,17,-23,20,14,6,20],grad(-18,0,18,0,tone(g,.44),g,tone(g,-.31)),dark,.92);
   shape([-15,-29,-9,-49,9,-54,4,-33,-4,-26],tone(g,.32));
   shape([4,-33,9,-54,17,-23,20,14,7,17],tone(g,-.23));
   line(ivory,1,-17,8,-14,-29,-9,-48,6,-53);
   for(let i=0;i<28;i++)flake(n()*21-11,n()*49-35,n()*3,1,i%2?'#241e2944':'#e2d5bb67',n);
   if(way||signal){
    const col=signal?'#8ce8d8':'#85cef1';
    for(let j=0;j<3;j++)stone(0,21-j*4,47-j*4,4,g);
    for(const y of [-26,7])beam(-14,y,15,y,4,metal);
    if(lit)wash(0,-11,37,48,col+'99');
    if(way){
     shape([-10,-12,0,-26,10,-12,0,3],coal,rope,1.23);
     crystal(0,-6,15,4.6,0,lit?col:steel);
     for(const x of [-14,14])pin(x,-26,2,gold)
    }else{pair(()=>beam(6,-13,22,-43,4,metal));oval(0,-36,12,13,null,gold,2);pin(0,-36,6,lit?col:steel)}
   }else{
    const vein=charge?'#ffe289':k.includes('aether')?gold:'#6c9ba5';
    const crack=[1,-51,-6,-29,1,-28,-8,-12,1,-9,-3,10];
    line(coal,charge?5:2,...crack);line(vein,charge?2.76:.89,...crack);
    if(charge){line(vein,1.4,-7,-13,-14,-18,-16,-22);wash(-4,-26,26,31,'#ffd04866');dot(-4,-28,2.3,cream)}
   }
  }else if(k==='boulder_cradle'){
   for(let i=-2;i<=2;i++)boulder(i*16,12,12,col);
   boulder(1,-10,29,'#947f6d',-.31,.91);
   for(const x of [-1,1]){beam(x*19,21,x*32,-9,7,wood);beam(x*9,17,x*28,9,8);bind(x*25,4,9);pin(x*18,14,2)}
   beam(-21,20,21,20,6);for(const x of [-17,17])pin(x,20,2)
  }else if(k==='scree_wake'){
   for(let i=0;i<14;i++)boulder(n()*70-35,n()*30-14,4+n()*11,col,n()*2)
  }else if(k==='glitter_field_rock'){
   boulder(-8,-6,31,'#837a6c',-.24,.91);boulder(18,4,20,'#776e65',.14);boulder(5,18,10);tufts(-27,14,.74)
  }else if(k==='stone_node'){
   for(let j=0;j<3;j++){
    const w=28-j*6,y=10-j*13;
    stone(0,y,w*2,16,col);line('#efbe6b',1.58,-w+2,y-4,-w*.23,y-4,0,y-1,w*.54,y-4,w-1,y-4)
   }
   crystal(0,-30,16,8,.07,'#dfaa55');boulder(-26,11,12,col);boulder(24,13,9,col)
  }else{
   const sea=k.includes('tideglass'),sun=k.includes('sunstone'),frost=k.includes('frost'),gale=k==='gale_node',geode=/geode/.test(k);
   const f=sun?'#d0a36c':sea?'#728483':frost?'#9cadb9':geode?'#746074':col;
   const color=sea?'#49d3bd':sun?'#f4ac40':gale?'#80dcb8':/rime|frost/.test(k)?'#84d4f6':obs?'#594a79':/pyre|smolder/.test(k)?'#ef7030':'#a673db';
   for(let i=-2;i<=2;i++)boulder(i*12,-3+n()*9,13+n()*5,f,.21*i,pyre?1.43:.78);
   if(k==='geode_crack'){
    boulder(0,-5,31,f,-.05,.72);
    line('#472737',7,-26,0,-13,-9,-5,-6,7,-14,24,-5);
    for(let i=-2;i<=2;i++)crystal(i*9,-5+sin(i*3)*4,8+n()*9,4,i*.19,color)
   }else if(geode){
    boulder(0,-7,30,f);oval(0,-11,23,16,'#382c47','#d2b1bb',2.4);
    for(let i=0;i<10;i++)crystal(cos(i*T/10)*18,-11+sin(i*T/10)*11,9+n()*9,4,n()-.5,tone(color,n()*.33))
   }else if(sea){
    for(const [x,y,a,l] of [[-20,7,-.76,22],[-13,6,-.3,35],[2,0,.13,39],[11,5,.62,32],[22,9,.95,22]])at(x,y,a,()=>{
     shape([-7,0,-5,-l+2,1,-l,7,-l+6,5,0],grad(-6,0,7,0,'#c2f5db','#53c1ad','#368787'),'#2a624f',.78);
     line('#defff1',1,-4,-l+3,1,-l+.8,6,-l+5);
     line('#f3fff6aa',1,-4,-8,5,-16)
    });
    for(let i=0;i<4;i++){const x=-16+i*11;oval(x,10,6,4,ivory,iron,.64,.34);line(rope,.82,x-3,8,x+3,11)}
   }else if(sun){
    for(const [x,y,r] of [[-20,1,12],[0,-10,19],[20,2,10],[2,6,8]]){
     boulder(x,y,r,'#cb7732',.16,.95);
     oval(x-2,y-3,r*.7,r*.65,'#ffbb46','#fff192',1.09);wash(x-2,y-3,r,r,'#ffef8dcc');
     line('#fff6ac',1.46,x-r*.53,y,x-3,y-r*.62,x+3,y-r*.51)
    }
   }else if(k==='riftshard'||obs){
    for(const [x,y,l,w,a] of [[-20,12,27,6,-.71],[17,11,31,6,.5],[1,10,62,12,.18],[-9,10,23,5,-.23]])crystal(x,y,l,w,a,color);
    line('#ffddff',.91,0,-23,7,-14,2,-9,8,2)
   }else if(frost){
    for(let i=-2;i<=2;i++){boulder(i*13,-6,15,'#cbd5df',-.2,.69);line('#5fc7e4',2,i*13-6,1,i*13+3,-5,i*13+7,-3)}
    for(let i=0;i<4;i++)crystal(i*8-12,1,24+n()*13,4.8,.35,color)
   }else if(gale){
    for(let i=0;i<3;i++)at(-21+i*14,14-i*2,.3,()=>{
     shape([-6,0,-6,-17,2,-33,19,-50,10,-23,8,-6,2,2],grad(-7,0,11,0,'#548a82',color,'#def5cc'),'#446866',.84);
     line('#e3fcd4',1,-3,-2,2,-25,16,-46)
    })
   }else if(k==='smolderstone'||pyre){
    wash(0,0,36,37,'#ef64357f');
    if(pyre)crystal(0,7,40,10,.04,color);
    for(let i=-1;i<=1;i++){boulder(i*18,10,14,col,-.23,pyre?1.19:.9);line('#f79340',1.7,i*18-4,0,i*18+2+n()*4,8-n()*3,i*18-3,11+n()*5,i*18+4,15)}
   }else{
    for(let i=-2;i<=2;i++)crystal(i*10,9+cos(i*2)*4,(sun?42:sea?50:60)-Math.abs(i)*14+n()*7,7+n()*3,i*.29+(sea?.24:.07),tone(color,n()*.36-.15));
   }
   for(let i=0;i<6;i++)boulder(i*10-25,17+n()*4,5+n()*4,f)
  }
 }
 function battery(){
  base(0,11,36,16);
  at(0,0,-.32,()=>{
   for(let i=-1;i<=1;i++)beam(14*i,-24,14*i,23,4.6,iron);
   if(!k.startsWith('spent')){
    wash(0,1,35,47,'#5de8af9a');box(-10,-16,20,32,grad(-10,0,10,0,'#258471',jade,'#c9ffd9','#459f94'),ink,.9);
    for(let i=-1;i<=1;i++)line(cream,.9,-9,5+i*7,9,i*7-4)
   }else for(let i=0;i<10;i++)flake(n()*14-7,n()*19-10,4,3,'#658781',n);
   for(const s of [-1,1])at(0,s*(k==='spent_cell'?24:19),k==='spent_cell'?s*.26:0,()=>{
    beam(-18,0,18,0,10,'#ba8046');beam(-11,6*s,11,6*s,4,metal);
    for(const x of [-14,14])pin(x,0,2)
   })
  })
 }
 function bed(){
  base(0,9,36,19,'#8a7c55');
  at(0,0,-.52,()=>{
   box(-21,-29,42,60,grad(-21,0,21,0,dark,'#9a724f','#967357',wood),ink,1);
   box(-17,-19,34,45,grad(-17,0,17,0,'#606343','#98a06d','#586447'),dark,.74);
   for(let j=-1;j<=2;j++)arc(-16,j*10,0,j*10+5,15,j*10-4,'#36463286',1);
   beam(-22,-24,22,-24,14,'#a59568');oval(-22,-24,4,7,rope,dark,.89);oval(-22,-24,2,4,wood);
   shape([-18,-14,9,-13,-17,5],'#d2b580',wood,.87);
   for(let i of [-11,11]){beam(i,-31,i,-18,4,wood);pin(i,-24,1.94)}
  })
 }
 function signal(){
  base(0,15,23,10);post(1,18,58,4);bind(0,7,10);
  for(const s of [-1,1])at(0,s<0?-28:-12,-.09,()=>{
   c.scale(s,1);shape([-9,-6,26,-6,34,0,26,6,-9,6],grad(0,-6,0,6,'#ddae6c','#925533'),dark,.88);
   line(cream,.97,-8,-5,25,-5,31,0);pin(0,0);
   for(let i=0;i<3;i++)line(wood,1,6+i*5,-3,8+i*5,2);
   line(dark,1.5,21,-3,26,0,21,3)
  });
  boulder(-9,19,7);tufts(11,17)
 }

 function gourd(x,y,z){
  local(x,y,.23*n()-.12,z,()=>{
   for(const i of [-2,2,-1,1,0])oval(i*5,0,7,14-Math.abs(i),grad(-3,-11,5,12,'#fcca52','#dc7826','#9b411d'),'#823d20',.78,i*.23);
   beam(0,-11,3,-17,3,pine);leaf(2,-14,-.43,12,4)
  })
 }
 function garden(){
  base(0,11,39,17,'#705640');
  if(k==='mere_court_stone'||k==='mere_bloom'){
   const flower=k==='mere_bloom';
   wash(0,2,61,40,'#488a7a90');
   if(!flower){
    for(let i=-2;i<=2;i++)boulder(i*12,-6,13,'#635f6a',-.26*i,2.51-.65*Math.abs(i));
    oval(0,3,29,16,grad(0,-12,0,21,'#273043','#548981','#86bca7'),'#62595e',2);
    for(let i=-2;i<=2;i++)boulder(i*14,17-1.84*i*i,9,'#797170',.43*i);
    arc(-15,2,0,11,16,2,'#c4deba',1)
   }
   tufts(-32,4,1.1);tufts(27,4,.92);
   local(flower?0:12,flower?0:3,0,flower?1:.43,()=>{
    for(let j=0;j<8;j++)leaf(0,0,j*T/8,34,10,'#538063');
    for(let j=0;j<13;j++)leaf(0,-3,j*2.4,26-j*1.35,6.5,j<8?'#aba8d5':'#efdbdd');
    dot(0,-4,5,fire,oak,.83);dot(-1,-6,2,cream)
   });return
  }
  if(k==='harvest_cropstone'){
   for(let i=0;i<7;i++)leaf(0,6,i*T/7,38,8);
   for(const s of [-1,1]){arc(0,6,s*46,28,s*42,-12,pine,2);leaf(s*42,-12,s>0?-2.4:-.75,14,5)}
   gourd(4,-9,1.13);gourd(-21,4,.91);gourd(24,7,.75);gourd(-4,17,.74);return
  }
  if(k==='harvest_idol'){
   post(0,19,65,4);beam(-37,-17,37,-17,6);
   for(const s of [-1,1])for(let i=0;i<6;i++){
    line(i%2?rope:oak,1.5,s*25,-18,s*(36+n()*10),-27+n()*18);
    line(i%2?rope:honey,1.4,s*8,-12,s*(7+n()*13),14+n()*8)
   }
   shape([-27,-21,25,-21,24,-13,14,-9,16,9,-1,5,-12,10,-15,-12,-25,-13],'#964235',dark,.86);
   bind(0,0,24);gourd(0,-34,.9);for(const x of [-6,6])dot(x,-34,2.4,coal);
   line(ink,1.5,-7,-28,0,-25,6,-28);tufts(11,18);return
  }
  if(k==='harvest_gloomcap'){
   tufts(-21,6);tufts(19,13);
   for(const [x,y,r] of [[-8,-23,21],[14,-5,17],[-21,7,12],[0,15,9]]){
    beam(x+3,16,x,y,6,'#c3ae9b');
    oval(x,y,r,r*.71,grad(x-7,y-r,x+6,y+r,'#ecb3e8','#9c6092','#543961'),coal,.98);
    for(let i=0;i<8;i++)dot(x+n()*r-r*.66,y-r*.41+n()*r*.52,1+n(),i%2?'#eac4d9':'#724c72')
   }return
  }
  const jar=k==='bell_jar';
  if(jar){
   oval(0,15,30,15,wood,ink,1);oval(0,10,30,15,oak,ink,.88);oval(0,9,24,11,'#664631',gold,1.7)
  }else{
   stone(0,20,44,18,granite);stone(0,4,34,31,granite);
   boulder(0,-25,19,'#938777',.1,.94);
   for(const x of [-6,6])line(dark,1.6,x-3,-25,x,-24,x+3,-25);
   pair(()=>{beam(18,-6,12,8,12,granite);boulder(10,7,9,'#998d7b')});tufts(24,14,.65)
  }
  arc(0,9,-4,-4,2,-17,pine,2);
  leaf(-1,0,-2.52,16,5);leaf(-1,-7,-.6,15,5);leaf(2,-16,-1.24,jar?12:7,4);
  if(jar){
   c.beginPath();c.moveTo(-24,8);c.lineTo(-23,-16);c.bezierCurveTo(-23,-49,23,-49,23,-16);c.lineTo(24,8);c.quadraticCurveTo(0,21,-24,8);
   P.finish(grad(-25,0,25,0,'#abe8db98','#c1ffe41c','#63978c6b'),'#497977',1.22);
   arc(-19,-4,-21,-27,-10,-30,'#f3ffec',2.3);oval(0,-42,6,4,rope,dark,.95);line(cream,1,19,-18,20,4)
  }
 }
 if(custom)return custom({P,n,shingles,lantern,beam,pin,base,bind,post,stone,pair,ink,shade,oak,honey,rope,cream,iron,dark,wood,metal,green,tile,fire,granite,ivory,gold,bone,steel,pine,moss,jade,coal,local,leaf,tufts,boulder,foot,crystal,cart,basin,bones,timber});
 if(k==='mausoleum_door'||k==='iron_fence'){
  const seed=d?.stoneSeed??Relief.graveRoll(d?.pos?.x??224,d?.pos?.y??100);
  Relief.graveGate(c,k==='iron_fence',seed)
 }else if(k==='broken_cart')cart();
 else if(k==='toll_arch')arch();
 else if(/brazier|ritual_plinth|basin|cistern/.test(k))basin();
 else if(/stump|_log|^stool/.test(k))timber();
 else if(k.includes('ironbark'))flask();
 else if(k.startsWith('fallen_')||k==='slumped_shell')fallen();
 else if(k==='burial_mound'||k==='fitted_face')tomb();
 else if(k==='ossuary_bone_stack')bones();
 else if(k==='wyrm_coil')local(0,0,0,1.53,coil);
 else if(k.endsWith('_cell'))battery();
 else if(k==='merc_bedroll')local(0,-4,0,1.39,bed);
 else if(k==='toll_post')signal();
 else if(/^mere_|idol|bell_jar|cropstone|gloomcap/.test(k))garden();
 else outcrop()
 })
}
return {ids,paint}
})();
