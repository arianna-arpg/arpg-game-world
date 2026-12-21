// World Fieldbook • local working successor to the sealed revision569 paintings.
// World-space coordinates. No database or capture dependencies.
import { Edges } from './edges.js';
import { Wild } from './wild.js';
import { Linework } from './linework.js';
import { Depths } from './depths.js';
import { Traces } from './traces.js';
import { Trials } from './trials.js';
import { Craft } from './craft.js';
import { Hearth } from './hearth.js';
import { Glimmer } from './glimmer.js';
import { Works } from './works.js';
import { doodadRuleOf } from '../../../engine/levelgen';
export const Continuity=(()=>{
const {sin,cos,PI,abs,min,max,hypot,atan2}=Math,T=2*PI;
const seedOf=d=>d.seed??Wild.seed(d.pos.x,d.pos.y);
const owned=new Set('deadfall_chandelier deadfall_spent_bone_chandelier deadfall_chock_bone_chandelier deadfall_cradle_bone_chandelier glimmer_trove_bloom masonry_heap mudbrick_tumble sarsen_bumper ruin_floor_gap magma_core gore_stakes shell_crater siege_shot siege_wreck war_standard powder_magazine vines wayshrine vine_coil liana_veil strangler_root petrified_trunk rail_fence iron_fence lych_gate dead_topiary mausoleum_door giant_mushroom shelf_fungus kelp giant_kelp coral snowman firewood_pile fountain well corn_stand tilled_earth street_lamp windmill culvert_stair hay_bale rug tavern_table draft_seam stalagmite dripstone_column basalt_column barrow_mound villus_bed lash_bed bone_mound carrion_midden abyss_crack soul_cage demon_banner pyre_heap toll_arch tooth_row wall bounty_board tentacle_field breach soul_gate formic_vent guttered_thurible taproot_run feeder_root root_hair larder_crag glitter_field_rock barrow_door deadfall_groove_timber_stack deadfall_groove_ridge_boulder deadfall_groove_bone_chandelier deadfall_groove_slag_ladle rift_tear rift_tear_sealed sphincter regent_door regent_door_open'.split(' '));
const fences=new Set(['rail_fence','iron_fence']);
function brush(g,seed,t,natural=false){
 const {grad:G,oval:E,shape:P,arc:Q,line:L,wash:W,box:B,at:A}=Edges.tools(g);
 const rng=Wild.rand(seed|0),R=(a=0,b=1)=>a+(b-a)*rng(),pick=a=>a[Math.floor(R(0,a.length))];
 const ink='#3d3137',bone='#ebd4a8',ivory='#fff0cc',honey='#f2bb68',pine='#84482c',brass='#c88843',grey='#808189';
 const wood=['#f0bf79','#ae6839','#6a3929'],oak=['#cd9461','#835037','#4b3232'],iron=['#bbb5a5','#746b68','#373543'],rock=['#d1bc98','#968879','#61565a'],cold=['#b0adb0','#797484','#524857'];
 const path=(spec,f,s,w=.7)=>{const p=new Path2D(spec);if(f){g.fillStyle=f;g.fill(p)}if(s)Linework.stroke(g,f,s,w,p);return p};
 const clip=(p,fn)=>{g.save();g.clip(p);fn();g.restore()};
 function fade(o,fn){g.save();g.globalAlpha*=o;fn();g.restore()}
 function fleck(x,y,w,h,f){P([x-w,y,x-w*.4,y-h,x+w,y-h*.2,x+w*.5,y+h],f)}
 function stem(x,y,u,v,a,b,w,base,mid,hi){
  Q(x,y,u,v,a,b,base,w);Q(x-.25,y-.25,u-.48,v-.5,a-.3,b-.2,mid,w*.71);
  if(w>2.1)Q(x-.6,y-.5,u-1,v-.9,a-.4,b-.6,hi,w*.21)
 }
 function leaf(x,y,a,h,w,col,light,tip=0){
  A(x,y,a,()=>{
   path('M0 0 Q'+(w*1.5)+' '+(-h*.48)+' '+tip+' '+(-h)+' Q'+(-w*1.4)+' '+(-h*.72)+' 0 0',col,'#27312f9c',.52);
   path('M0 0 Q'+(-w*1.4)+' '+(-h*.72)+' '+tip+' '+(-h)+' L0 '+(-h*.32)+'Z',light);
   Q(0,0,tip*.28,-h*.48,tip,-h,light,.43)
  })
 }
 function beam(x,y,u,v,w,p=oak,stud=false){
  const len=hypot(u-x,v-y);
  A(x,y,atan2(v-y,u-x),()=>{
   const h=w*.5;
   P([-.6,-h,len-1,-h,len,-h*.45,len,h,-.6,h],G(0,-h,0,h,...p),ink,.76);
   L(p[0],.56,1,-h+.6,len-2,-h+.6);
   if(w>4){L('#412a2c86',.57,2,h*.44,len*.55,h*.15,len*.81,h*.55);L(p[0]+'91',.52,len*.16,0,len*.43,-.52)}
   if(stud)for(const i of [2,len-2])E(i,0,1,1,p[2],p[0],.28)
  })
 }
 function stone(x,y,w,h,a=0,p=rock,depth=.23,broken=false){
  A(x,y,a,()=>{
   const k=w*R(.08,.21),j=h*R(.13,.32),q=depth*h;
   const pts=[-w+k,-h,w-k*R(.6,1.5),-h+.15,w,-h+j,w,h-j,w-k,h,-w+k*R(.7,1.4),h,-w,h-j,-w,-h+j];
   if(broken){
    pts[0]+=k;pts[4]-=k;pts[9]-=j;pts[12]+=R(0,w*.44);
    if(natural&&w>6){
     const [u,v]=[R(.29,.61),R(.31,.52)];
     pts.splice(0,16,-w*u,-h*.93,w*v,-h*.8,w*.91,-h*.29,w*.77,h*v,w*.19,h*.86,-w*.6,h*.7,-w*.96,h*.22,-w*.83,-h*v);
     const lower=pts.map((n,i)=>n+(i%2?q:0));
     P(lower,p[2],'#352634ba',.81);
     P(pts,G(-w*.4,-h,w*.3,h,...p),'#412f39',.7);
     P([pts[0],pts[1],pts[2],pts[3],w*.23,-h*.11,-w*.49,h*.02,-w*.83,-h*v],p[0]+'ac');
     P([w*.23,-h*.11,pts[2],pts[3],pts[4],pts[5],pts[6],pts[7]],p[2]+'6f');
     L(p[0],.9,pts[14],pts[15],pts[0],pts[1],pts[2],pts[3]);
     L(p[2]+'ac',.66,-w*.13,-h*.91,-w*.27,-h*.36,-w*.11,-h*.3,-w*.19,h*.09);
     fleck(w*.36,h*.2,w*.1,h*.06,p[0]);return
    }
   }
   P(pts.map((v,i)=>i%2?v+q:v),p[2],'#382b32b8',.69);
   P(pts,G(-w*.5,-h,w*.5,h,...p),'#40323bba',.64);
   L(p[0],.71,-w+.7,-h+j,-w+k+.4,-h+.67,w-k-1,-h+.7);
   if(w>4){fleck(-w*.34,-h*.57,w*.21,h*.12,p[0]+'ab');fleck(w*.39,h*.28,w*.12,h*.21,p[2]+'97')}
  })
 }
 function scatter(x,y,w,h,p=rock,n=28,z=1){
  for(let i=0;i<n;i++){
   const a=R(0,T),r=R(.58,1.16),u=x+w*r*cos(a),v=y+h*r*sin(a),k=R(.64,2.9)*z;
   if(i%4===0)stone(u,v,k,k*.63,a,p,.4,true);else fleck(u,v,k,k*.58,pick(p)+'a8')
  }
 }
 function foot(w,h,y=8){W(4,y+3,w*1.21,h*1.27,'#23142177');W(0,y,w,h,'#241724ad')}
 function skull(x,y,size,a=0){ mortuary(g).skull(x,y,7.7*size,a) }
 function longbone(x,y,a,h){
  A(x,y,a,()=>{g.scale(h/16,h/16);
   path('M-6 -1 C-10 -5 -11 -1 -9 0 C-11 2 -8 4 -6 1 Q0 .2 6 1 C9 4 11 2 9 0 C11 -3 8 -4 6 -1 Q1 -.4 -6 -1',G(0,-2,0,2,ivory,bone,'#9b755c'),'#553a38',.82);
   L(ivory,.63,-7,-1,1,-.48,6,-1)
  })
 }
 function glow(x,y,z){
  W(x,y,z*4,z*3.8,'#ff9e305a');
  A(x,y,0,()=>{g.scale(z/6,z/6);const v=sin(6*t+x);
   path('M-3 1 Q-3 -3 '+v+' -8 Q5 -1 2 2 Q0 4 -3 1',G(0,2,0,-7,'#fffbd3','#ffc45e','#db5526'));E(0,.1,1.45,2.3,'#fff9bc')
  })
 }
 function ring(x,y,w,h,p,n=14,start=0,span=T){
  for(let i=0;i<n;i++){
   const a=start+i*span/n+.013,b=start+(i+1)*span/n-.013;
   const pts=(u,v)=>[cos(a)*(w-u),sin(a)*(h-u*.76)+v,cos(b)*(w-u),sin(b)*(h-u*.76)+v];
   const verts=y1=>{let [x0,y0,x1,Y]=pts(6,y1);return [...pts(0,y1),x1,Y,x0,y0]};
   A(x,y,0,()=>{P(verts(3),p[2],ink,.46);P(verts(0),G(-w*.7,-h,w,h,...p),'#443438b8',.64);L(p[0],.79,...pts(.6,0))})
  }
 }
 function split(x,y,w,h,p,chance=.25){
  const pt=[];for(let i=0;i<21;i++){const a=i*T/21,m=R(1-chance,1.04);pt.push(x+cos(a)*m*w,y+sin(a)*m*h)}P(pt,p);return pt
 }
 function skullLamp(x,y){
   beam(x,y-8,x,y-4,1.1,iron);W(x,y,11,11,'#ffc24f45');
   B(x-3.4,y-4,6.8,8.7,G(x-3,y,x+3,y,'#c27736','#fff2a2','#d88232'),ink,.76);
   L(ink,.62,x-.5,y-4,x-.5,y+4);beam(x-3.5,y+4,x+3.5,y+4,1.65,iron);
   P([x-5,y-4,x,y-7,x+5,y-4],grey,ink,.65)
 }
 return {R,pick,ink,bone,ivory,honey,pine,brass,grey,wood,oak,iron,rock,cold,G,E,P,Q,L,W,B,A,path,clip,fade,fleck,stem,leaf,beam,stone,scatter,foot,skull,longbone,glow,ring,split,skullLamp}
}
function local(g,k,seed,t,options){
 const {R,pick,ink,bone,ivory,honey,pine,brass,grey,wood,oak,iron,rock,cold,G,E,P,Q,L,W,B,A,path,clip,fade,fleck,stem,leaf,beam,stone,scatter,foot,skull,longbone,glow,ring,split,skullLamp}=brush(g,seed,t);
 const roll=options.roll??(Math.abs(Math.imul(seed^(seed>>>16),0x45d9f3b))%6);
 if(extra(g,k,seed,t,options,roll))return;
 if(k.includes('deadfall_groove_')){
  const slag=k.endsWith('ladle'),timber=k.endsWith('stack'),bones=k.endsWith('chandelier');
  for(const s of [-1,1]){
   const y=s*12;
   for(let i=0;i<43;i++){
    const x=-85+i*4,Y=y+1.1*sin(i*.51+s)+R(0,.86);
    W(x,Y,11,6,slag?'#58182380':'#100e1c42');
    L('#1a1423bc',R(1.7,3.1),x,Y,x+5,Y+.5);
    L(slag?'#ff925caa':timber?'#d9ad6da1':'#d4c7afa1',.95,x,Y+2,x+4,Y+2);
    if(i%3===0)fleck(x,Y+s*R(3,7),R(1,3.6),1,pick(slag?['#fd5524',ink]:[ink,'#8f7357']));
    if(slag&&i%3===1)L('#f15b21',1.16,x,Y,x+4,Y-.6);
    if(timber&&i%7===1)leaf(x,Y+2,-1.97,9,2,'#985d32','#d6a25b');
    if(bones&&i%10===3)longbone(x,Y+s*6,R(-.46,.45),R(9,14))
   }
  }return
 }
 if(k.endsWith('chandelier')){
  const hang=k.includes('cradle'),spent=k.includes('spent'),chock=k.includes('chock');
  if(chock){foot(21,11,2);beam(-14,5,13,1,11,oak,true);beam(-12,3,1,-9,5,iron);longbone(-2,0,-.22,20);for(let j=0;j<3;j++)L('#e1bf81',1.05,2+j*1.5,-5,4+j*1.5,7);return}
  foot(43,26,12);
  if(hang)for(const s of [-1,1]){
   for(let j=0;j<7;j++)E(s*(16+j*2),-11-j*3.4,j%2?1.1:2.1,2.94,null,'#57484a',1.24);
   skull(s*29,-32,.93,s*.31)
  }
  if(spent){
   // Retain the broken chain, with the mounting studs set into the bone.
   for(const s of [-1,1]){
    for(let i=0;i<12;i++){
     const cut=i<3,j=i-3,x=s*(cut?32-i*2:32-j*3.1),y=cut?-32+i*6:13+sin(j*.44)*6+s*4;
     const w=cut?(i%2?1.6:3.4):3.9,h=cut?4.6:i%2?1.7:3.2;
     E(x,y,w,h,null,ink,3.1,.2*s);E(x,y,w,h,null,'#bfa78b',1.59,.2*s)
    }
    skull(s*32,-33,1.02);longbone(s*16,13+s*5,s*.48,12);
    for(let i=0;i<8;i++)fleck(R(-12,13),R(5,20),R(1,2.8),1,i%2?bone:iron[1])
   }return
  }
  for(let i=0;i<8;i++){let a=i*T/8;beam(0,0,cos(a)*28,sin(a)*22,2.5,iron)}
  for(const [off,key,w] of [[2,ink,6],[0,'#705044',4],[-1,'#c49663',1]])E(0,off,27,21,null,key,w);
  for(let i=0;i<8;i++){
   let a=i*T/8,x=27*cos(a),y=21*sin(a);
   if(i%2)skull(x,y,.91,a*.12-.35);
   else {E(x,y,4,2,brass,ink,.8);B(x-2.3,y-9,4.6,9,bone,ink,.63);glow(x,y-10,4.4)}
   longbone(20*cos(a+.4),15*sin(a+.4),a+1.97,10)
  }skull(0,1,1.25);return
 }
 if(k==='masonry_heap'||k==='mudbrick_tumble'){
  const sand=k==='mudbrick_tumble',base=sand?['#f5c584','#bd7645','#784234']:['#cbc1ac','#948d84','#56515a'];
  const dark=sand?['#e9a663','#ad613d','#83432c']:['#ada797','#767174','#504b50'];
  foot(50,28,4);scatter(0,2,40,21,base,46);
  const axes=[-.2,.46,-.58,.12,1.25,-1.11];
  for(let j=0;j<3;j++){
   const batch=[];
   for(let i=0;i<8-j*2;i++){
    let a=i*T/(8-j*2)+R(-.13,.13)+roll*.73;
    let x=(30-j*10)*cos(a)+R(-4,4)+sin(roll)*j*4,y=(15-j*5)*sin(a)+R(-2,3)-j*4;
    if(roll===3){x+=y*.42;y*=.7}if(roll===5)x*=.76;
    batch.push([x,y])
   }
   for(const [x,y] of batch.sort((a,b)=>a[1]-b[1])){
    W(x+1,y+4,15,9,'#271b266e');stone(x,y,R(6,11),R(3.6,6.2),axes[roll%6]+R(-.97,.96),pick([base,base,dark]),.75,true)
   }
  }
  scatter(0,1,39,19,dark,10,.78);return
 }
 if(k==='sarsen_bumper'){
  foot(43,27,6);scatter(0,4,35,20,rock,28);
  const p=['#d1bc8c','#958462','#64544c'];stone(0,1,27,18,-.14,p,.56,true);
  for(let i=0;i<9;i++){const a=i*T/9;stone(27*cos(a),16*sin(a),R(4,8),4,a+.35,p,.5,true)}
  E(0,-4,23,17,'#695b4b',ink,.66);E(0,-8,23,17,G(-10,-24,9,6,'#dfceab','#b4a381','#827052'),'#604d42',.86);
  Q(-20,-15,-7,-29,13,-21,'#f2d7a5',1.8);L('#66544d',1,14,-20,8,-13,10,-10,2,-7);
  for(let j=0;j<14;j++){let a=R(0,T),z=R(.5,1);fleck(18*z*cos(a),-8+14*z*sin(a),R(.6,2.6),.79,pick(['#6f624895','#eddaa3ac']))}
  Q(-15,-3,-12,4,-1,5,'#cfb894',1.64);return
 }
 if(k==='ruin_floor_gap'||k==='shell_crater'){
  const pit=k==='ruin_floor_gap',p=pit?cold:['#bf9269','#7e5d48','#584347'],w=pit?36:38,h=pit?27:24;
  W(0,0,w*1.66,h*1.63,pit?'#151221ae':'#392525c9');
  if(!pit){for(let j=0;j<22;j++){
   const a=R(0,T);W(cos(a)*w,sin(a)*h,18,12,'#5433276b');
   Q(25*cos(a),14*sin(a),40*cos(a),21*sin(a),R(45,64)*cos(a),R(29,39)*sin(a),'#5237367c',R(.7,2))
  }}
  scatter(0,0,w*1.18,h*1.16,p,60);
  const shape=split(0,0,w,h,G(-3,-h,4,h,pit?'#625967':'#685042',pit?'#2d2534':'#412e2c',pit?'#514555':'#725144'),.13);
  if(pit){
   split(-1,4,w*.87,h*.78,G(-11,-21,10,17,'#382f40','#181725','#2c2633'),.16);
   for(let j=0;j<7;j++){const x=-24+j*7;L('#76657374',1,x,-14,x+2,-7);L('#231b2a85',1,x+2,-15,x+3,-10)}
   for(let i=0;i<4;i++)stone(-4+i*2,16-i*3,13-i*1.2,2.4,-.16,p,.52,true);
  }else{
   for(let j=0;j<19;j++){
    const a=R(0,T),x=cos(a)*R(3,26),y=sin(a)*R(2,16),w=R(.7,3.8);
    W(x,y+1,w*2.3,w*1.84,'#251d24b3');
    split(x,y,w,w*.74,G(x-w,y-w,x+w,y+w,j%3?'#976348':'#96918c','#57413b','#322932'),.46)
   }
   for(let j=0;j<8;j++){let x=R(-12,17),y=R(-7,11);W(x,y,5,3,'#ff652b3e');E(x,y,.93+.33*sin(t*2+j),.58,'#ed934b')}
  }
  for(let j=0;j<21;j++){
   let a=j*T/21,x=shape[2*j],y=shape[j*2+1];
   if(pit&&j%4===2)L('#28203286',.98,x,y,x*1.25,y*1.22,x*1.35+3,y*1.33);
   if(!pit){
    if(j%4===3)continue;
    const z=R(.51,1.31);
    A(x,y,a,()=>{W(0,0,10,14,'#382628b3');split(0,0,R(4,7)*z,8,G(-4,0,6,0,'#412d2f','#7c5644','#9e7255','#734e3e'),.49);
     fleck(2,-1,2.34,2,'#d1a16dab');fleck(-2,-2,1.37,1.2,'#37273399')});
    continue
   }
   if(j%5===0){stone(x*.98,y*.92,3,3,a,cold,.32,true);continue}
   stone(x,y,R(4,9),R(2,6),a+1.45+R(-.28,.24),p,.57,true)
  }
  scatter(0,0,w*1.05,h,p,20,.85);return
 }
 function wheel(x,y,h,a=0,broken=false){
  A(x,y,a,()=>{g.scale(1,.86);
   W(1,2,h*1.53,h*1.4,'#261920ab');
   for(let j=0;j<(broken?6:9);j++)beam(0,0,h*cos(j*T/9),h*sin(j*T/9),h*.15,wood);
   for(const [r,s,z] of [[h,ink,3.8],[h,pine,2.6],[h-1,honey,.71]]){
    g.strokeStyle=s;g.lineWidth=z;g.beginPath();g.arc(0,0,r,0,broken?3.86:T);g.stroke()
   }E(0,0,h*.24,h*.24,brass,ink,.75);E(-.2,-.2,h*.12,h*.12,grey)
  })
 }
 function keg(x,y,rot=0){
  A(x,y,rot,()=>{
   W(1,4,15,15,'#271620c9');
   path('M-8 -5 Q-12 5 -8 10 Q0 17 8 10 Q11 3 8 -5Z',G(-9,0,9,0,...oak),ink,.84);
   for(let j=-6;j<=6;j+=4)L('#59332b',.8,j,-3,j,10);
   for(const y of [0,7]){Q(-9,y,0,y+7,9,y,'#38343b',2.2);Q(-9,y-.7,0,y+6,9,y-.7,'#938374',.67)}
   E(0,-5,9,6,'#564443',ink,.7);E(0,-5,7.5,4.7,G(-5,-8,5,-2,...wood),'#e9b165',.65);
   for(const u of [-3,0,3])L('#653726a5',.62,-6,-5+u,6,-5+u);
   E(3,-6,1.6,1.25,'#443036')
  })
 }
 if(k==='gore_stakes'){
  W(0,4,49,24,'#4525269c');scatter(0,1,34,18,oak);
  for(let j=0;j<9;j++)W(R(-23,23),R(-7,13),R(4,14),R(2,8),'#67192caf');
  for(let j=0;j<5;j++){
   const x=-26+j*13,y=R(1,15)+sin(j)*3,h=R(27,45),a=R(-.23,.24);
   A(x,y,a,()=>{
    W(0,2,9,5,'#331924c2');beam(0,2,0,-h+5,5.8,oak);
    P([-3,-h+6,1,-h-5,3,-h+5],G(0,-h,2,-h+7,'#d8a875','#824b32'),ink,.62);
    for(let i=0;i<3;i++)L('#cea869',.84,-4,-h+10+i*1.4,4,-h+9+i*1.4);
    if(j%2===0){skull(.5,-h+5,.8,R(-.42,.42));Q(-3,-h+8,-6,-h+14,-3,-h+17,'#932732',1.82)}
    else{P([0,-h+9,10,-h+11,6,-h+16,8,-h+22,2,-h+19],'#962d38','#552632',.6);L('#df7455',.7,1,-h+10,7,-h+12)}
   })
  }
  for(let i=0;i<4;i++)longbone(R(-30,30),R(9,19),i*.8,R(9,16));return
 }
 if(k==='siege_shot'){
  foot(42,20,5);scatter(0,3,31,14,iron);
  for(let i=0;i<6;i++)beam(-25+i*10,-12,-27+i*10,13,9.5,oak);
  for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
   const x=-22+i*14+j*5+R(-1,1),y=8-j*11+R(-2,1);
   W(x+1,y+3,10,8,'#211421ba');E(x,y,7.3,7.1,G(x-5,y-6,x+3,y+5,'#afa9a0','#625f66','#35323b','#27212e'),ink,.8);
   Q(x-5,y-3,x-3,y-6,x,y-5,'#dad0b7',.97);Q(x+3,y+5,x+5,y+3,x+6,y,'#8a5949',.9)
  }
  beam(-29,15,26,15,4.7,wood,true);for(const i of [-26,22])beam(i,-14,i,15,3.6,iron);
  Q(6,-20,16,-18,14,12,'#423033',3.2);Q(6,-20,16,-18,14,12,'#ce9d5f',1.6);return
 }
 if(k==='siege_wreck'){
  foot(52,25);scatter(0,4,38,21,oak,38);
  wheel(-16,-12,15,-.45);wheel(26,12,13,.68,true);
  A(-1,0,-.32,()=>{
   for(let j=0;j<5;j++)beam(-28,R(0,8),R(11,35),j*7-25,5.4,j%2?oak:wood,true);
   beam(-10,-14,-9,18,7,iron,true);
   beam(-2,2,27,-12,16,iron);beam(15,-2,10,-12,3.7,iron);
   E(27,-12,6,8,grey,ink,.86);E(28,-12,4.6,6,'#292530','#d49663',.8)
  });
  wheel(-14,12,17,.24,true);for(let j=0;j<5;j++)beam(5+j*6,9+j*2,13+j*4,14+j,2.6,wood);return
 }
 if(k==='powder_magazine'){
  foot(48,27);scatter(0,6,35,21,rock,20);
  for(let i=0;i<7;i++)beam(-29,-18+i*6,29,-18+i*6,6,oak);
  for(let x of [-29,29])beam(x,16,x,-23,6.8,wood,true);
  for(const x of [-18,1,18])keg(x,R(-7,1),R(-.15,.17));
  keg(-8,9,-.32);keg(14,9,.22);
  path('M-36 -15 Q-25 -27 1 -32 Q15 -27 34 -29 L39 -15 Q24 -7 10 -13 Q-10 -3 -36 -15',G(0,-29,0,-8,'#d89c67','#a5573c','#6b3033'),ink,.97);
  for(let x of [-29,-12,13,30])Q(x,-12,x+8,-21,x*.8,-29,'#ecbd7d',1.13);
  beam(-30,20,28,20,4,wood,true);return
 }
 if(k==='war_standard'){
  foot(33,16,19);scatter(0,19,22,10,iron,19);
  for(const s of [-1,1]){beam(s*15,19,0,-8,4.6,oak);Q(0,-37,s*7,-3,s*29,22,'#68432d',1.32);beam(s*29,26,s*29,17,3,wood)}
  beam(0,21,0,-47,6,wood);for(let j=0;j<4;j++)beam(-4,5+j*1.7,4,6+j*1.7,1.54,iron);
  P([-4,-43,0,-54,4,-43,0,-37],G(-4,-48,4,-44,...iron),ink,.77);
  beam(-27,-35,26,-35,4.4,wood,true);
  const f=sin(t*1.75+seed%7)*2.5;
  for(let s of [-1,1])A(0,-34,0,()=>{g.scale(s,1);
   path('M2 0 L20 0 Q16 12 '+(23+f)+' 23 L16 22 L20 35 L11 30 L8 33 Q6 20 2 19Z',G(1,0,23,4,'#691f31','#c54a37','#9c3232','#692337'),ink,.79);
   Q(16,2,13,14,18+f,22,'#eda55b',1.53);L('#ffd780',1.8,4,14,11,7,11,19,6,15);
   for(let j of [4,14,18])beam(j,2,j,-3,1.8,wood)
  });
  E(0,-32,5.6,5.5,brass,ink,1);E(-1,-33,2.7,2.8,honey);return
 }
 if(k==='vines'||k==='vine_coil'||k==='strangler_root'||k==='liana_veil'){
  const root=k==='strangler_root',veil=k==='liana_veil',coil=k==='vine_coil',other=k==='vines';
  const vine=(x,y,u,v,X,Y,w)=>stem(x,y,u,v,X,Y,w,root?'#4b3026':'#203d2e',root?'#98603a':'#55753c',root?'#df9d5a':'#aec458');
  const bud=(x,y,a)=>leaf(x,y,a,R(6,12),R(2.4,4.8),pick(['#276441','#345d32','#407243']),pick(['#a9c848','#87ab42','#77a94d']),2);
  if(veil){
   foot(48,19,17);
   for(let s of [-1,1]){
    for(let j=0;j<4;j++)vine(30*s,13,s*R(27,45),17,s*R(25,47),R(18,28),R(3,6));
    stem(s*32,20,s*48,-20,s*24,-29,9,ink,'#60452a','#ba8648')
   }
   stem(-38,-18,-18,-42,37,-23,8,ink,pine,honey);
   vine(-39,-19,-10,-51,39,-22,6);
   for(let j=0;j<9;j++){
    let x=-33+j*8,y=-27-6*cos(x*.066),end=R(-5,23),wig=R(-6,7);
    vine(x,y,x-5,0,x+wig,end,R(1.7,3.9));
    for(let h=0;h<5;h++){let f=h/5;bud(x+wig*f-6*f*(1-f),y+(end-y)*f,h%2?2.34:-2.1)}
   }
   for(let i=0;i<21;i++)bud(R(-35,35),R(-34,-23),R(-2,2));
   return
  }
  const n=coil?5:5+roll%4;
  if(root)g.scale(.8+.075*roll,.85+.065*roll);
  W(1,2,41,28,'#1f211c84');
  for(let i=0;i<n;i++){
   const a=i*T/n+R(-.26,.26),w=coil?R(17,29):R(24,46);
   A(0,1,a,()=>{
    const y=R(-13,14),z=R(-14,11),h=root?R(5,10):R(2.2,4.8);
    Q(0,3,w*.42,z+3,w,y+3,'#241a2271',h+2);
    vine(0,0,w*.42,z,w,y,h);
    vine(w*.64,y*.45+z*.55,w*.79,y+9,w*1.04,y+13,h*.42);
    vine(w*.94,y,w+6,y-2,w+8,y-7,h*.39);
    if(root){vine(w*.31,z*.47,w*.52,z-11,w*.68,z-14,h*.54);vine(w*.52,z-8,w*.62,-11,w*.84,-13,1.73);for(let q=0;q<3;q++)bud(w-7,y,q-1)}
    else{
     for(let j=0;j<7;j++){let u=j/7;bud(w*(u*.84+u*u*.16),2*u*(1-u)*z+u*u*y,j%2?-.66:2.34)}
     if(coil){Q(w,y,w+11,y,w+6,y+6,'#97b950',1.8);leaf(w+6,y+6,2.4,5,2,'#92b03b','#d0d55c')}
     if(other&&i%2===0){E(w,y,2.6,1.9,'#926dbe');fleck(w-1,y-1,1.2,.8,'#f5cee6')}
    }
   })
  }for(let i=0;i<8;i++)bud(R(-7,7),R(-5,6),i);return
 }
 function log(x,y,a,l,w,p=oak,age=false){
  A(x,y,a,()=>{
   beam(-l*.5,0,l*.5,0,w,p);
   for(let j=0;j<9;j++){
    const h=R(-w*.45,w*.46),s=R(-l*.49,l*.11);
    Q(s,h,s+l*.18,h+R(-1.4,1.4),s+l*R(.22,.38),h,pick([p[0]+'99',p[2]+'bf']),.75)
   }
   A(l*.5,0,-.15,()=>{
    E(0,0,w*.28,w*.48,G(-w*.19,-w*.4,2,w*.41,...(age?rock:wood)),p[2],.77);
    L(p[2],.85,-w*.14,w*.35,0,-w*.03,w*.1,-w*.06,w*.08,-w*.37);L(p[2],.71,0,0,w*.24,w*.14);
    if(w>10)Q(-w*.14,-w*.22,-w*.26,w*.05,-w*.12,w*.22,p[0],.82)
   })
  })
 }
 if(k==='petrified_trunk'||k==='firewood_pile'||k==='shelf_fungus'){
  const shelf=k==='shelf_fungus',petrified=k==='petrified_trunk';
  foot(51,24,8);
  if(!shelf&&!petrified){
   A(0,0,-.13+R(-.22,.22),()=>{
    for(let r of [-19,22])beam(r,21,r,-15,6,oak);
    let n=roll%3+4;
    for(let j=0;j<n;j++)log(R(-6,3),13-j*5,R(-.14,.09),R(37,64),R(6,9),pick([wood,oak]));
    for(let j=0;j<(roll%2?2:1);j++){const x=-14+j*29;Q(x,18,x-5,1,x,-n*5+13,'#6b422c',3);Q(x,18,x-5,1,x,-n*5+13,honey,1.28)}
    log(22,19,.53,22,5.33,wood)
   });return
  }
  A(0,0,shelf?-.37:.2,()=>{
   const p=shelf?oak:['#c1aa8b','#8f7865','#53474a'];
   for(let j=0;j<6;j++){
    let x=R(-33,15),s=j%2?1:-1;
    beam(x,0,x+R(-12,15),s*R(10,26),R(3,9),p)
   }
   log(-5,-1,0,63,24,p,petrified);
   if(petrified){
    for(let x of [-23,9,17])L('#483a38',1.35,x,-12,x+3,-6,x+1,-1,x+6,4,x+4,11);
    for(let j=0;j<7;j++)stone(R(-41,-25),R(-14,15),R(3,7),R(2,5),R(-1,1),p,.53,true);
    scatter(-1,0,39,18,p,29)
   }else{
    for(let j=0;j<6;j++){
     const x=[-26,-14,4,12,-18,1][j],s=[1,-1,1,-1,1,1][j],y=(j>3?1:9)*s,z=[.68,1.06,1.25,.82,.74,.82][j]*R(.91,1.17);
     A(x,y,R(-.48,.48),()=>{g.scale(z,z*s);
      const fan='M-4 -1 C-11 1 -15 4 -13 7 Q-12 10 -7 9 Q-5 14 0 12 C5 15 8 10 9 9 Q16 8 12 3 Q9 -1 3 -2Z';
      W(0,3,20,12,'#25172aa8');
      A(0,1.7,0,()=>path(fan,'#ad745a','#4c2832',.74));
      path(fan,G(-2,0,1,12,'#782f32','#c36f45','#ffdd99'),'#744538',.63);
      for(const [v,col] of [[.89,'#e59358'],[.80,'#ba553e'],[.56,'#893a39']]){
       A(0,0,0,()=>{g.scale(v,v);path(fan,col)})
      }
      for(let i=0;i<11;i++){let a=R(-1.18,1.18);L('#ffd68b66',.54,2*sin(a),1+cos(a),sin(a)*10,cos(a)*9)}
      Q(-7,6,-4,9,0,8,'#ffd390b6',.79)
     })
    }
   }
  });return
 }

 function roof(x,y,w,h,p=iron){
  A(x,y,0,()=>{
   beam(-w,h*.5,w,h*.5,6,oak);
   for(let j=0;j<5;j++){
    let u=-w+j*1.4,v=h*.5-j*h/5;
    beam(u,v,-u,v,5.3,p);
    for(let i=u+6+(j%2?4:0);i<-u;i+=9)L(p[2],.72,i,v-2.3,i-1,v+1.9)
   }
   beam(5-w,-h*.39,w-5,-h*.39,4,p,true)
  })
 }
 function column(x,y,h,w,p=cold){
  stone(x,y,w*.75,w*.44,0,p,.69);B(x-w/2,y-h,w,h,G(x-w/2,y,x+w/2,y,...p),ink,.67);
  for(let b=0;b<h;b+=8)L(p[2],.82,x-w*.5,y-b,x+w*.5,y-b);stone(x,y-h,w*.67,w*.46,0,p,.68)
 }
 if(k==='lych_gate'||k==='mausoleum_door'||k==='wayshrine'){
  const tomb=k==='mausoleum_door',shrine=k==='wayshrine',w=shrine?20:34,h=shrine?26:31;
  foot(w+23,27,14);scatter(0,13,w+4,13,tomb?cold:rock,19,.65);
  for(let j=0;j<(shrine?3:2);j++)stone(0,20-j*5,w-2-j*2,4,0,tomb?cold:rock,.69);
  if(tomb){
   path('M-26 12 L-26 -14 Q-24 -40 0 -42 Q24 -40 26 -14 L26 12Z',G(-6,-14,4,12,'#191826','#242333','#304454'));
   for(let j=0;j<10;j++)B(-19+j*4.1,-20,3.8,32,G(-12,-20,2,13,'#232230','#423743','#745047'),ink,.42);
   for(let y of [-13,6])beam(-23,y,23,y,3,iron,true);
   for(const s of [-1,1])for(let j=0;j<11;j++){
    const x=s*(20-j*2);E(x,-16+j*1.74,j%2?1.87:1,2.4,null,'#1c1723',1.65);E(x,-16.6+j*1.74,j%2?1.92:1.1,2.36,null,'#bda579',.68)
   }
   for(let j=0;j<13;j++){const a=PI+j*PI/12;stone(29*cos(a),-13+24*sin(a),7,4.2,a,cold,.6)}
   skull(0,-34,1.04);skull(0,2,.72,-.1)
  }else if(shrine){
   B(-18,-15,36,30,G(-18,-15,6,11,'#382b30','#79432e'),ink,.7);
   for(let s of [-1,1])stem(s*18,-18,s*10,-10,s*19,5,4,ink,pine,honey);
   stone(0,9,13,4,0,rock,.79);glow(0,2,9);
   for(let s of [-1,1]){B(s*9-1.4,1,3,7,bone);glow(s*9,0,3.3)}
  }
  for(const s of [-1,1]){
   column((w-5)*s,14,h,tomb?12:9,tomb?cold:rock);
   if(!tomb)beam(s*(w-5),4,s*(w-5),-18,7,wood,true);
   for(let j=0;j<4;j++)leaf(s*(w-2),19,j*(s>0?.53:-.53),7+j,2.2,'#414a31','#86904c')
  }
  if(!tomb){roof(0,-24,w+9,26,shrine?['#df9761','#ae5234','#673336']:cold);
   if(!shrine){for(const s of [-1,1])skullLamp(s*21,-3);skull(0,-13,.94)}
   else{beam(-10,-35,10,-35,4,wood);E(0,-25,4.6,4.5,brass,ink,.7);P([0,-29,2,-25,0,-21,-2,-25],ivory)}
  }return
 }
 if(k==='dead_topiary'){
  const leafiness=[0,.11,.24,.48,.33,.06][roll],lean=R(-6,6);
  foot(31,16,16);scatter(0,15,21,10,oak,19,.7);
  for(let j=0;j<10;j++){
   const a=j*2.4,x=R(16,32)*cos(a),y=14+R(6,16)*sin(a);
   stem(0,12,x*.25,y+6,x,y,4,ink,'#775037','#a47c4d');
   Q(x*.68,y+1,x*1.04,y-4,x*1.22,y+3,'#614438',1.3)
  }
  stem(0,16,-5,-1,lean,-38,10,ink,'#704431','#bd8247');
  for(let j=0;j<2;j++){
   const y=-6-j*24,r=23-7*j;
   for(let i=0;i<16;i++){
    const a=i*2.4,x=lean+cos(a)*r*R(.75,1.1),v=y+sin(a)*r*.61;
    stem(lean*j,y+9,x*.61,v+5,x,v,3.15,ink,'#765037','#be8b52');
    for(let z of [-1,1]){
     L('#553e31',1.31,x*.66,y*.37+v*.63+3,x+z*5,v-3,x+z*4,v-7);
     if(R()<leafiness)for(let h=0;h<5;h++)leaf(x+z*4,v-4,h*1.45+a,6,2.6,pick(['#45512e','#68612c']),pick(['#b58b42','#adc050','#8da74a']));
     else if(R()<.36)leaf(x+z*4,v-4,a,4,1.6,'#735331',pick(['#b47f42','#958345']))
    }
   }
  }
  for(let j=0;j<3;j++){const x=lean+j*7-8,y=-20+j*11;Q(x,y,x-10,y+10,x+2,y+18,'#6b6934',1.34);
   if(leafiness>.15)for(let i=0;i<4;i++)leaf(x-4,y+5+i*3,i%2?2:-2.2,5,2,'#445631','#b8aa48')}
  return
 }
 if(k==='giant_mushroom'){
  foot(47,25,16);
  function cap(x,y,z,tilt,p){
   A(x,y,tilt,()=>{g.scale(z,z);
    path('M-12 18 Q-6 4 -10 -13 L9 -14 Q6 -4 14 17 Q0 23 -12 18',G(-11,0,9,0,'#a27d82','#ffddb3','#d89e85','#79526b'),ink,.82);
    for(let j=0;j<4;j++)Q(j*4-7,16,j*3-6,4,j*4-6,-9,'#9e6b65a6',.79);
    E(0,-10,33,16,G(-1,-10,2,8,'#925c6e','#f4ba95','#f2d7ae'),ink,.81);
    for(let j=0;j<17;j++){const a=j*PI/16;L('#965f7296',.95,4*cos(a),-12,31*cos(a),-10+15*sin(a))}
    path('M-34 -10 C-32 -32 -16 -44 -4 -43 Q22 -46 35 -15 C39 -3 7 2 -11 -2 Q-34 -4 -34 -10',G(-11,-41,5,-2,...p),'#4a2942',1);
    Q(-33,-9,-12,5,25,-6,'#ffdcab',1.35);
    for(let j=0;j<18;j++){const a=R(0,T),h=R(.4,1);E(24*h*cos(a),-21+13*h*sin(a),R(.9,3.6),R(.8,2.3),j%4?'#ffdfb5c9':'#833b6088')}
    Q(-25,-26,-19,-37,-9,-38,'#ffdfb69d',1.47)
   })
  }
  const p=pick([['#f7ad85','#ce5349','#833051'],['#d897bd','#9c537d','#582f63'],['#efb075','#c36733','#894339']]);
  cap(0,5,R(.94,1.19),R(-.16,.15),p);
  for(let i=0;i<roll%3+1;i++)cap((-1)**i*(22+i*3),14+i*2,.29+i*.067,R(-.24,.24),p);
  return
 }
 if(k==='kelp'||k==='giant_kelp'){
  const tall=k==='giant_kelp',z=tall?1.32:1.02;
  const n=tall?7:4+roll%3;
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*10+R(-4,4),y=R(16,24),length=z*R(38,71),curve=R(-13,17);
   W(x,y,16,9,'#112c37aa');
   for(let j=0;j<3;j++)leaf(x+R(-3,3),y,R(-1.7,1.7),R(8,17),R(2,4),'#245858','#408776');
   const position=f=>[x+curve*f+sin(f*5+i+t*.74)*f*10,y-f*length];
   for(let j=0;j<9;j++){
    const a=position(j/9),b=position((j+1)/9);
    L('#153841',2.7,...a,...b);L('#9caa50',.88,a[0]-.53,a[1],b[0]-.53,b[1]);
    if(j%4===2)E(...b,2,2.6,'#c5ab52','#365442',.66);
    const s=j%2?1:-1;
    if(j%2===0||!tall)A(...a,s*R(.45,1.21)+sin(t*.93+i)*.17,()=>{
     const h=R(11,26)*z,w=R(2,4.6),drift=sin(t*.74+j+i)*w;
     path('M0 0 Q'+(-w*2)+' '+(-h*.29)+' '+(-w*.62)+' '+(-h*.6)+' Q'+drift+' '+(-h*.73)+' '+(-w*.74)+' '+(-h)+' C'+(w*2)+' '+(-h*.75)+' '+(w*.48)+' '+(-h*.45)+' '+w+' '+(-h*.31)+' Q'+(w*1.2)+' -3 0 0',G(-w,0,w,0,'#9fb755','#568353','#164e51'),'#153f40',.57);
     Q(0,0,-w,-h*.34,.02,-h*.84,'#b4c676a9',.73)
    })
   }
  }return
 }
 if(k==='coral'){
  const pal=[['#ffca93','#e26752','#942f46'],['#ffd5cb','#ed888e','#a04e72'],['#ffeda3','#e49a50','#ad4a36'],['#faadc2','#b077af','#704275'],['#d3edc2','#64b7a6','#336579'],['#ffc486','#c75d40','#693c52']];
  const type=roll%6,p=pick(pal);foot(40,24,7);
  for(let i=0;i<14;i++){const x=R(-23,23),y=R(3,15),w=R(3,9);
   split(x,y,w,w*.68,G(x-1,y-4,x,y+2,'#899d89','#48696b','#244851'),.45);
   fleck(x-1,y-2,2,1,'#9ba68db1')
  }
  if(type===0||type===3){
   function sprig(x,y,a,h,z){
    const X=x+sin(a)*h,Y=y-cos(a)*h;
    stem(x,y,x+(X-x)*.78,y+(Y-y)*.42,X,Y,z*1.33+1.2,p[2],p[1],p[0]);
    if(z===0){E(X,Y,1.24,1.24,p[0]);return}
    const u=(X+x)*.5,v=(Y+y)*.5;
    Q(u,v,u+3,v-.57,u+2,v-3,p[1],1.57);E(u+2,v-3,1,1,p[0]);
    sprig(X,Y,a+R(.27,.81),h*.74,z-1);sprig(X,Y,a-R(.29,.86),h*.68,z-1)
   }
   for(let s=-1;s<=1;s++)sprig(s*12,14,s*.39,R(13,20),type===3?4:3)
  }else if(type===1){
   for(let j=0;j<12;j++){
    const h=R(9,29),x=R(-25,23),y=-3+1.86*j,r=R(3,7);
    A(x,y,x*.019+R(-.2,.2),()=>{
     const z=R(-r*.24,r*.24);
     path('M'+(-r*1.37)+' 0 Q'+(-r*.54)+' '+(-h*.51)+' '+(-r+z)+' '+(-h)+' L'+(r+z)+' '+(-h)+' Q'+(r*.76)+' '+(-h*.48)+' '+(r*1.42)+' 0 Q0 5 '+(-r*1.37)+' 0',G(-r,0,r,0,...p),p[2],.61);
     for(let j=0;j<6;j++){let y=-h*.79+R(0,h*.78);E(R(-r*.55,r*.55),y,R(.48,1.4),R(.38,.94),j%2?p[2]+'b0':p[0]+'a8')}
     E(z,-h,r,r*.69,p[2],p[0],1.26);E(z-.5,-h,r*.62,r*.38,'#392435');
     Q(-r*.85,-h*.63,-r*.42,-h*.5,r*.95,-h*.61,p[0]+'ab',.77)
    })
   }
  }else if(type===2||type===4){
   for(let i=0;i<11;i++){
    const x=R(-23,25),y=i*2.4-11,w=R(7,15);
    E(x,y,w,w*.62,G(x,y-w*.55,x,y+w*.5,...p),p[0],1.33);
    if(type===2){for(let j=0;j<5;j++)Q(x-w*.67,y-j+2,x,y+6-j*1.8,x+w*.65,y+1-j,p[2]+'9c',.78)}
    else for(let j=0;j<8;j++)E(x+R(-5,5),y+R(-3,3),1,.84,p[0])
   }
  }else{
   for(let i=0;i<19;i++){
    let a=-1.19+i*.131,h=R(31,45);
    stem(1,14,4+sin(a)*26,0,sin(a)*h,13-h*cos(a),3.2,p[2],p[1],p[0]);
    for(let j=1;j<=5;j++){let v=j*h/5;L(p[1],.9,1+sin(a)*v,13-cos(a)*v,1+sin(a+.17)*(v+1),13-cos(a+.17)*(v+1));E(1+sin(a)*v,13-cos(a)*v,.9,.8,p[0])}
   }
  }
  for(let j=0;j<29;j++){
   let x=R(-26,24),y=19-Math.abs(x)*.21+R(-.71,2);
   W(x,y,5,3.6,'#11374365');
   fleck(x,y,R(.72,2.94),R(.62,2.13),pick(['#476565','#6f947c','#365457','#20485a',p[2]]))
  }
  return
 }
 if(k==='snowman'){
  const snow=['#fff9e1','#cddde0','#8696aa'];W(5,15,38,19,'#304a616d');
  for(let i=0;i<36;i++){let a=R(0,T);E(26*cos(a),14+9*sin(a),R(1,5),R(1,3),'#e2ebef97')}
  for(let [x,y,z] of [[3,6,22],[-2,-11,16],[-6,-28,12]]){
   split(x,y,z,z*.81,G(x-9,y-10,x+7,y+11,...snow),.11);
   for(let j=0;j<12;j++)fleck(x+R(-z*.61,z*.64),y+R(-z*.5,z*.51),R(.35,1.5),.7,'#8e9da67e')
  }
  for(let s of [-1,1]){const x=s*R(28,34);beam(s*11,-9,x,s*10-11,2.9,oak);L('#533e36',1.43,x*.75,-11+s*7,x*.93,-23+s*10)}
  for(let j=0;j<3;j++)E(-1+j*2,-10+j*10,1.72,1.66,ink);
  Q(-13,-22,-7,-19,-1,-24,'#594847',1.12);
  E(-12,-30,1.66,1.82,ink);E(-4,-31,1.41,1.56,ink);
  P([-7,-26,-8,-30,-21,-25],'#d27738','#824029',.66);
  Q(-17,-21,-6,-13,9,-22,'#8d3035',5);Q(6,-18,5,-10,16,-8,'#aa4240',4);beam(-9,-36,-12,-40,1.8,oak);return
 }

 if(k==='fountain'||k==='well'){
  const well=k==='well',w=well?28:36,h=well?20:27;
  foot(w+12,h+10,4);E(0,1,w+1,h+1,'#4d4b4b');
  E(0,-2,w-2,h-2,G(-9,-h,5,h,'#193642','#236471','#399a98','#7fc9b3'));
  const water=new Path2D();water.ellipse(0,-2,w-4,h-4,0,0,T);
  clip(water,()=>{
   for(let i=0;i<25;i++){
    const x=R(-w,w)+sin(t*.83+i)*3,y=R(-h,h),f=sin(i*3.3+t*.8);
    Q(x,y,x+4,y+f*1.7,x+R(6,19),y+1,'#9ee2c648',R(.4,1.12));
    if(!well&&f>.47)L('#e1fff4a9',.89,x+1,y,x+5,y-.6);
   }
   for(let i=0;i<3;i++){const q=(i/3+t*(well?.2:.51))%1;fade(.62*(1-q),()=>E(0,.5,4+q*w,3+q*h,null,'#b3ffee',.91))}
  });
  ring(0,-2,w,h,rock,well?15:20);
  if(well){
   for(const s of [-1,1]){beam(s*25,-1,s*25,-27,6.4,oak,true);beam(s*25,-18,s*19,-25,3.5,wood)}
   beam(-31,-21,30,-21,5.4,wood);for(let i=-2;i<4;i++)L('#e9bd73',1.2,i*1.4,-24,i*1.4,-18);
   L('#4e3425',1.65,2,-20,2,2);L('#ce9c5b',.74,1.7,-19,1.7,-2);
   A(2,2+.56*sin(2*t),.04*sin(t),()=>{
     E(1,7,8,4,'#181d2678');
     path('M-6 -4 L-5 5 Q-1 10 5 5 L6 -4Z',G(-6,0,6,0,'#754329','#d49c59','#88532f','#553326'),ink,.84);
     for(let x=-4;x<6;x+=3) L('#68462b',.65,x,-4,x*.87,5.4);
     for(let y of [0,4]) Q(-5.6,y,0,y+4,5.6,y,'#353441',1.12);
     E(0,-4,6.3,3.5,'#462722','#e4b672',1.14);E(0,-3,5.2,2.24,'#34767a');Q(-3,-3,-1,-4,2,-4,'#a0d9c8',.87);
     Q(-6,-3,0,-14,6,-3,'#372734',1.55);Q(-6,-3,0,-15,6,-3,'#e0c38b',.7)
    });Q(29,-21,38,-19,34,-12,ink,2.9)
  }else{
   stone(0,0,9,6,0,rock,.69);column(0,-2,11,9,rock);
   E(0,-12,13,7,'#539c98','#51424a',2);ring(0,-13,13,9,rock,10);
   for(let i=0;i<7;i++){
    const a=i*T/7,x=18*cos(a),y=13*sin(a);
    Q(x*.44,-13,x*.96,-10,x,y,'#abdcd7b9',1.86);
    const u=(t*1.32+i*.23)%1;E(x*(.47+.53*u),-13+(13+y)*u*u,.97,1.32,'#dbfff7');E(x,y,2+u*1.63,1+u*.81,null,'#bbefdfb7',.74)
   }
   for(let i=0;i<21;i++){const u=(t*1.24+i*.618)%1;E(sin(i*4.2)*7*u,-13-4*u*(1-u)*(11+sin(i)*6),.72,1.25,'#c7fff0bf')}
  }return
 }
 if(k==='corn_stand'||k==='tilled_earth'){
  const corn=k==='corn_stand',rows=options.rows||3+roll%3;
  A(0,0,options.axis??((roll%2?-.21:.18)+R(-.13,.12)),()=>{
   if(!corn){
    const soil=['#a66e43','#855236','#59322a'];
    W(1,2,64,42,'#57322976');scatter(0,0,41,28,soil,46,.77);
    for(let j=0;j<rows;j++){
     const y=-21+j*44/(rows-1),x=R(-40,-30),u=R(29,42);
     W(0,y,55,11,'#4d2d22ad');Q(x,y+3,0,y-2,u,y,'#49291f81',6.7);
     for(let i=x;i<u;i+=R(2.4,5.1)){
      A(i,y+R(-1.75,1.45),R(-.54,.54),()=>split(0,0,R(3,6),R(2.7,5.1),G(0,-3,0,3,...soil),.42));
      if(R()>.43)fleck(i,y-3,1.9,.89,'#d1975c')
     }
     for(let m=0;m<28;m++){const X=R(-41,41),Y=y+R(-6,4);fleck(X,Y,R(.6,2.6),R(.6,1.76),pick(['#53322494','#ad74449b','#be854e88','#764428be']))}
     if(roll!==5)for(let i=x+6;i<u-4;i+=R(9,13))if(R()<.5+roll*.09){
      const a=R(-.34,.34);
      A(i,y,a,()=>{g.scale(.79,.79);Hearth.sprout(g,E,j%2)})
     }
    }return
   }
   foot(47,21,8);
   for(let i=0;i<6+roll;i++){
    const x=(i%4-1.53)*16+R(-5,4),y=R(-5,4)+Math.floor(i/4)*11,h=R(29,47),u=x+R(-6,6);
    stem(x,y,x,y-h*.5,u,y-h,2.6,'#53452b','#96a044','#dac65b');
    for(let j=0;j<6;j++){
     const v=j/7;leaf(x+(u-x)*v,y-h*v,(j%2?-1:1)*R(.34,1.41),R(10,22),R(2.7,4.4),pick(['#376239','#547334']),pick(['#95ac46','#b5bb52']),R(-6,6))
    }
    for(let j=-1;j<=1;j++)L('#e4c375',.93,u,y-h,u+j*2.7,y-h-5+Math.abs(j));
    if(i%3!==2)A(x+1,y-h*.47,-.41+R(-.1,.28),()=>{E(0,0,2.54,6.59,'#edaa42','#88602c',.53);for(let j=-2;j<3;j++)L('#ffe183',.9,-1,j*2,1.6,j*2);leaf(1,5,.36,11,2.3,'#729035','#d5d36c')})
   }
  });return
 }
 if(k==='street_lamp'){
  foot(23,12,15);
  stone(0,14,9.5,6,0,cold,.61);stone(0,10,7,4,0,rock,.69);
  beam(0,12,0,-39,5.4,iron);beam(-1,10,-1,-36,1.74,wood);
  for(let y of [-34,-30,3,7])beam(-4,y,4,y,2.5,iron);
  stem(1,-22,5,-34,14,-33,2.2,ink,grey,ivory);
  beam(-6,-35,20,-35,3.67,iron,true);P([-3,-39,0,-45,3,-39],brass,ink,.7);
  A(15,-22,0,()=>{g.scale(1.66,1.72);skullLamp(0,0)});return
 }
 if(k==='windmill'){
  if(options.layer!=='crown'){
  foot(46,25,16);scatter(0,18,35,14,rock,17);
  path('M-25 17 L-16 -26 L16 -26 L25 17 Q0 30 -25 17Z',G(-24,0,24,1,'#90715a','#e1c593','#ead2a1','#b48a5f','#745047'),ink,1.12);
  for(let j=0;j<6;j++){
   const y=-18+j*6,w=17+j*1.26;Q(-w,y,0,y+9,w,y,'#61463878',.89);
   for(let x=-w+4+j%2*4;x<w-3;x+=9)L('#74564461',.73,x,y+3,x,y+7)
  }
  for(let s of [-1,1]){beam(s*20,14,s*14,-21,2.53,oak);B(s*12-2,-5,4,6,ink)}
  roof(0,-25,26,20,['#cb8153','#995139','#642f2f']);
  for(let j=0;j<5;j++)beam(j*2.4-5,20,j*2.4-5,7+abs(2-j),2.65,oak);
  beam(-7,13,5,13,1.4,iron);stone(0,23,9,2,0,rock,.67);
  }
  if(options.layer==='base'&&options.separate)return;
  A(0,-14,t*.42-.38,()=>{g.scale(1.09,1.09);
   for(let i=0;i<4;i++){
    g.rotate(PI*.5);
    P([12,0,49,0,46,12,19,8],G(12,2,42,8,'#d3a66f','#ffeaba','#f1ce8d'),pine,.79);
    for(let j=18;j<47;j+=5)L('#9c633d',.71,j,0,j-1,6+j*.12);
    L('#e5b881',1,14,3,47,6);beam(0,-1,51,-1,3.15,oak)
   }E(0,0,5.6,5.6,brass,ink,.87);E(-.7,-.7,2.5,2.53,iron[2],honey,.82)
  });return
 }
 if(k==='culvert_stair'){
  W(0,2,54,37,'#2d23399e');scatter(0,0,38,27,cold,53);
  path('M-33 7 L-27 -16 Q-4 -36 25 -18 L32 8 L27 15 L-23 18Z',G(-2,-20,3,18,'#312e3e','#161c28','#425163'));
  for(let i=0;i<6;i++){
   const y=-9+i*6,h=11+i*2.63;stone(0,y,h,3.32,-.018,cold,.83);L(i%2?'#a7bcc6':'#c7d1d3',.8,-h+3,y-2,h-2,y-2)
  }
  for(let j=0;j<15;j++){
   const a=PI+j*PI/14,x=33*cos(a),y=25*sin(a)+5;
   stone(x,y,7.3,6.7,a+.2,cold,.85,true);if(j%3!==1)E(x-1,y-3,6,2.4,'#dae6e4ba')
  }
  for(const s of [-1,1]){beam(s*30,12,s*18,-10,2,iron);stone(s*30,13,6,6,.1,cold,.6)}
  for(let i=0;i<15;i++)fleck(R(-28,28),R(17,28),R(1,3),.9,'#ddecf18c');return
 }
 if(k==='hay_bale'){Depths.draw(g,k,3,t,seed);return}
 throw Error('No painter for '+k)
}
// Endpoint graph. Vertices are shared by adjacent runs, with a single post and a continuous pair of rails.
function join(g,ds,t=0){
 const candidates=[],nodes=new Map(),edges=[];
 const grid=new Map(),unit=3*Math.max(1,...ds.map(d=>d.radius));
 for(const d of ds){
  const x=Math.floor(d.pos.x/unit),y=Math.floor(d.pos.y/unit);
  for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
   for(const o of grid.get(i+','+j)||[]){
    const h=hypot(o.pos.x-d.pos.x,o.pos.y-d.pos.y);
    if(o.kind===d.kind&&h>.32*(d.radius+o.radius)&&h<=(d.radius+o.radius)*1.49)candidates.push([o,d,h])
   }
  }
  if(!grid.has(x+','+y))grid.set(x+','+y,[]);
  grid.get(x+','+y).push(d)
 }
 const rays=new Map();
 for(const [a,b,h] of candidates.sort((x,y)=>x[2]-y[2])){
  let r=atan2(b.pos.y-a.pos.y,b.pos.x-a.pos.x);
  if([[a,r],[b,r+PI]].some(([d,v])=>rays.get(d)?.some(q=>cos(q-v)>.55)))continue;
  for(const [d,v] of [[a,r],[b,r+PI]]){if(!rays.has(d))rays.set(d,[]);rays.get(d).push(v)}
  edges.push([a,b]);nodes.set(a,a);nodes.set(b,b)
 }
 const joined=edges.length;
 for(const d of ds){
  if((rays.get(d)?.length||0)>1)continue;
  const v=rays.has(d)?rays.get(d)[0]+PI:d.rot||0;
  for(let s of rays.has(d)?[1]:[-1,1]){
   const e={...d,pos:{x:d.pos.x+cos(v)*s*d.radius*.87,y:d.pos.y+sin(v)*s*d.radius*.87}};
   edges.push([d,e]);nodes.set(d,d);nodes.set(e,e)
  }
 }
  for(const [a,b] of edges){
  const {R,beam,W,L,iron,wood,oak}=brush(g,seedOf(a),t),metal=a.kind==='iron_fence';
  const {x,y}=a.pos,u=b.pos.x,v=b.pos.y,w=min(a.radius,b.radius)/32;
  const n=Math.max(2,Math.round(hypot(x-u,y-v)/(w*9)));
  L('#2719283d',7*w,x+2,y+5*w,u+2,v+5*w);
  if(a.kind==='wall'){
   const p=['#da9565','#915237','#432b2a'];
   for(let j=0;j<n;j++){
    const q=j/n,X=x+(u-x)*q,Y=y+(v-y)*q,H=w*R(18,26);
    const {P}=brush(g,seedOf(a),t);
    beam(X,Y+7*w,X,Y-H,10*w,p,true);
    P([X-w*4.7,Y-H,X+w*R(-3,3),Y-H-8*w,X+w*4.7,Y-H],wood[0],oak[2],.75*w);
    L('#efb169',.76*w,X-2*w,Y-H,X-2*w,Y+3*w)
   }
   beam(x,y-4*w,u,v-4*w,6*w,iron,true);continue
  }
  if(metal)for(let j=1;j<n;j++){
   let q=j/n,X=x+(u-x)*q,Y=y+(v-y)*q;
   beam(X,Y+3*w,X,Y-w*R(13,17),2.4*w,iron)
  }
  for(let i of [1,10])beam(x,y-i*w,u,v-i*w,(metal?2.7:4.8)*w,metal?iron:oak,true);
  if(!metal&&((seedOf(a)+seedOf(b))%4!==0)&&n>=4)beam(x+1,y,u-1,v-10*w,2.7*w,wood,true)
 }
 for(const d of [...nodes.values()].sort((a,b)=>a.pos.y-b.pos.y)){
  g.save();g.translate(d.pos.x,d.pos.y);g.scale(d.radius/32,d.radius/32);
  const {W,beam,stone,P,wood,iron,cold,leaf,brass,R,oak}=brush(g,seedOf(d),t),metal=d.kind==='iron_fence';
  W(0,3,9,6,'#1e1b2296');
  if(d.kind==='wall'){
   beam(0,7,0,-22,11,oak,true);stone(0,-20,6,3,.11,wood,.75);
   beam(-6,-7,6,-7,5,iron,true);stone(0,6,7,3,.3,cold,.73,true);g.restore();continue
  }
  if(metal){stone(0,1,5,3,0,cold,.56);beam(0,0,0,-16,6,iron,true);stone(0,-16,4.8,3.3,0,cold,.56);P([-2,-19,.1,-24,2,-19],brass)}
  else{beam(0,4,0,-15,6.5,wood,true);stone(0,-15,3.8,2,.1,wood,.35)}
  if(R()>.43)for(let j=0;j<5;j++)leaf(R(-5,4),4,R(-1.24,1.24),R(4,9),1.47,'#455227','#93a64d');
  g.restore()
 }
 return {joins:joined,posts:nodes.size}
}
// Dither the complete canopy once. Drawing a clipping path per leaf would refill holes at overlaps.
const step=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
let sprite,maskPaint=[];
function silhouette(c,d,seed,t,o){
 if(!sprite){
  sprite=document.createElement('canvas');sprite.width=352;sprite.height=352;
 }
 const g=sprite.getContext('2d'),q=Math.round(min(o.fade,1)*12);
 if(!maskPaint[q]){
  const tile=document.createElement('canvas');tile.width=tile.height=16;
  const brush=tile.getContext('2d');
  for(let i=0;i<16;i++)if(step[i]>=16-q)brush.fillRect((i%4)*4,Math.floor(i/4)*4,4,4);
  maskPaint[q]=g.createPattern(tile,'repeat')
 }
 g.clearRect(0,0,352,352);g.save();g.translate(176,218);g.scale(2,2);g.lineCap=g.lineJoin='round';
 try{local(g,d.kind,seed,t,o)}finally{g.restore()}
 g.save();g.globalCompositeOperation='destination-out';g.fillStyle=maskPaint[q];g.fillRect(0,0,352,352);g.restore();
 c.drawImage(sprite,-88,-109,176,176);
}
function draw(c,d,t=0,o={}){
 if(fences.has(d.kind))return join(c,[d],t);
 const seed=seedOf(d),r=d.radius;
 c.save();c.translate(d.pos.x,d.pos.y);c.lineCap=c.lineJoin='round';
 if((d.kind.startsWith("deadfall_")&&!d.kind.includes("groove_"))||d.kind==="tilled_earth")c.rotate(d.rot||0);
  if(d.kind.includes('groove_')){c.rotate(d.rot||0);if(!o.center)c.translate((r+16)*.5,0);c.scale((o.center?r*2:r-16)/170,1)}
 else{const scale=r/38*({lych_gate:1.46,bounty_board:1.28,windmill:1.26,formic_vent:1.22,barrow_door:1.13}[d.kind]||1);c.scale(scale,scale)}
 try{
  if(o.fade>0)silhouette(c,d,seed,t,o);
  else local(c,d.kind,seed,t,{...o,d})
 }finally{c.restore()}
}
function canopyFade(d,p){
 if(!p||!['kelp','giant_kelp'].includes(d.kind))return 0;
 const dx=abs(d.pos.x-p.x)/d.radius,dy=(d.pos.y-p.y)/d.radius;
 return min(1,max(0,(.98-dx)*4),max(0,dy*6),max(0,(1.83-dy)*5))
}

// Use the original ossuary carver for every mortuary fitting.
const carvers=new WeakMap();
function mortuary(c){
 if(!carvers.has(c))carvers.set(c,Craft.atelier(c,'mire',Wild.atelier(c,'meadow',3,{},{}).paint,'#483e38','#7f8049','#b3ba73','#95867c'));
 return carvers.get(c)
}
const extraKinds=new Set('rug tavern_table draft_seam stalagmite dripstone_column basalt_column barrow_mound villus_bed lash_bed bone_mound carrion_midden abyss_crack soul_cage demon_banner pyre_heap toll_arch tooth_row wall bounty_board tentacle_field breach soul_gate formic_vent guttered_thurible taproot_run feeder_root root_hair larder_crag glitter_field_rock barrow_door tilled_earth'.split(' '));
function extra(g,k,seed,t,o,v){
 const {d,zone=''}=o;
 if(!extraKinds.has(k))return false;
 if(k==='tilled_earth'&&v<2){g.scale(.79,.79);Hearth.draw(g,k,3,t,d);return true}
 if(k==='tavern_table'){g.scale(.8,.8);Hearth.draw(g,k,3,t,{...d,cut:d.cut??v%2});return true}
 if(k==='toll_arch'){
  g.scale(.88,.88);
  const arid=/desert|sand|arid|red_dunes|dunefield|oasis|badland|sepulcher|brine_flats/.test(zone);
  Works.draw(g,k,0,0,3,false,arid?d:{...d,setting:'place_toll_arch'},t);return true
 }
 if(k==='barrow_door'){mortuary(g).piece({...d,pos:{x:0,y:0},radius:30,kind:'barrow_mound'});return true}
 const {R,pick,ink,bone,ivory,honey,pine,brass,grey,wood,oak,iron,rock,cold,G,E,P,Q,L,W,B,A,path,clip,fade,fleck,stem,leaf,beam,stone,scatter,foot,skull,longbone,glow,ring,split}=brush(g,seed,t,true);
 const ash=['#ad8870','#71504b','#412f36'],black=['#808093','#554656','#342938'];
 const wave=(t*1.63+seed%13);
 function breath(x,y,h,col,num=4,side=1){
  for(let j=0;j<num;j++){
   const phase=t*(1.18+j*.135)+j*2.2;
   const u=(t*(.37+j*.019)+.71*j)%1;
   fade(.78*sin(PI*u),()=>{
    const pts=[];
    for(let i=0;i<=12;i++){
     const q=i/12,f=u*.68+q*.32;
     const a=x+(j-num/2)*1.86+side*(sin(phase-f*6)*f*7+f*f*12);
     const b=y-h*f;
     if(i)L(col,(.35+sin(q*PI)*1.18)*(1-f*.54),...pts,a,b);
     pts.splice(0,2,a,b)
    }
   })
  }
 }
 if(k==='rug'){
  if(!v){g.scale(.75,.75);Hearth.draw(g,k,3,t,d);return true}
  const [a,b,r,edge,cloth,loom]=[
   [],[45,21,1,'#e5ba72','#793b31','#215756'],[31,29,2,'#e1c787','#295257','#992e29'],
   [23,38,1,'#f6c88e','#444964','#992e37'],[41,27,2,'#dea274','#633446','#c76a35'],[37,17,3,'#d7c280','#455739','#9d5035']][v];
  W(1,4,a*1.55,b*1.67,'#2c1617aa');
  for(let s of [-1,1])for(let y=-b+1;y<b;y+=1.67)L(pick([edge,'#b59158']),.95,s*a,y,s*(a+R(2,6)),y+R(-.7,.7));
  B(-a,-b,a*2,b*2,cloth,ink,1);
  for(let m of [2,5,7])B(m-a,m-b,2*(a-m),2*(b-m),null,edge,m===2?1.34:.66);
  for(let s of [-1,1])for(let x=-a+9;x<a-7;x+=5)L(edge,1,x-2,s*(b-3),x,s*(b-5),x+2,s*(b-3));
  const vertical=a<b,count=r===2?1:3;
  for(let i=0;i<count;i++){
   const q=2*(i+.5)/count-1,x=vertical?0:(a-7)*q,y=vertical?(b-7)*q:0;
   A(x,y,0,()=>{for(let j=0;j<3;j++){
    const w=(a-9)*(1-j*.31)/(vertical?1:count),h=(b-9)*(1-j*.31)/(vertical?count:1);
    P([-w,0,0,-h,w,0,0,h],j===1?cloth:loom,edge,1)
   }})
  }
  for(let j=-b;j<b;j+=1.54)L('#f9dc9922',.51,-a,j,a,j);
  return true
 }
 if(k==='bounty_board'){
  foot(41,15,18);
  for(let s of [-1,1]){stone(s*24,20,6,3,0,rock,.85);beam(s*24,19,s*24,-22,6.2,oak,true)}
  B(-36,-22,72,37,'#543125',ink,1.2);
  for(let i=0;i<5;i++)beam(-35,-18+i*6.4,35,-18+i*6.4,6.32,i%2?oak:['#c58c52','#955d38','#5a3229']);
  for(let s of [-1,1])beam(34*s,13,34*s,-21,3.3,wood,true);
  beam(-39,-23,39,-23,6,wood,true);beam(-34,14,34,14,3.3,oak,true);
  for(let j=0;j<17;j++){const x=R(-31,31),y=R(-18,10);E(x,y,.66,.73,'#492821');L('#d29c7277',.6,x,y+1,x+1,y+1)}
  const offers=o.notices||[],n=offers.length;
  // Scatter the corners of neighbouring bills, leaving each red seal readable.
  const cols=max(3,Math.ceil(Math.sqrt(n*1.86))),rows=max(2,Math.ceil(n/cols)),w=60/cols,h=28/rows;
  for(let j=0;j<n;j++){
   const i=n<=6?[1,3,2,5,0,4][j]:j;
   const x=-30+((i%cols)+.5+(n>6&&Math.floor(i/cols)===rows-1?(cols-(n%cols||cols))*.5:0))*w+R(-1.5,1.5),y=-19+(Math.floor(i/cols)+.5)*h+R(-1,1);
   A(x,y,R(-.24,.24),()=>{g.scale(min(1,w/11),min(1,h/12));
    const a=R(5,7.2),b=R(5.8,8);
    B(-a+1,-b+1,2*a,2*b,'#291725aa');
    P([-a,-b,a,-b,a,b-2,a-2,b,-a,b],G(-a,0,a,b,'#fff0c7',pick(['#e2bf81','#dfcb9d','#cd995f'])),pine,.54);
    for(let i=-1;i<=1;i++)L('#896442',.6,-a+2,i*1.85,a-R(1.5,5),i*1.85);
    E(0,-b+1,1.33,1.28,'#663835',ink,.42);E(2.3,b-2,1.66,1.61,pick(['#ac3127','#743425','#846029']));E(1.9,b-2.5,.6,.54,honey)
   })
  }
  return true
 }
 if(k==='draft_seam'||k==='glitter_field_rock'){
  const draft=k==='draft_seam',p=draft?cold:['#c8b78d','#8a816d','#61574c'];
  foot(43,21,12);scatter(0,13,40,12,p,18,.75);
  if(draft){
   stone(-19,-1,20,21,-.22,p,.43,true);stone(15,2,17,19,.35,p,.37,true);
   path('M-3 -14 L3 -18 1 -6 6 2 3 8 -1 10 1 2 -4 -4Z','#241e2b');
   stone(-27,12,12,9,.14,p);stone(26,13,9,6,.26,p);
   breath(0,1,42,'#ccf2fc',7,1);
   for(let i=0;i<6;i++){const a=(t*.62+i*.618)%1;fade(sin(a*PI),()=>fleck(10*a+5*cos(i+a*4),1-a*37,1.46,.72,'#d8f2ef'))}
  }else{
   stone(-6,-3,36,27,-.12,p,.52,true);stone(24,11,10,8,.21,p,.43,true);
   for(let i=0;i<3;i++){
    const u=(t*.39+i*.095+abs(seed%17)/17)%1;if(u>.21)continue;
    const x=-16+i*8,y=-9-6*sin(i*1.4),s=sin(u*PI/.21);
    fade(s,()=>{W(x,y,13,11,'#ffce559c');E(x,y,1.4,1.5,'#fffbd9');
     L('#fff7ce',1,x-s*5,y,x+s*5,y);L(ivory,.92,x,y-7*s,x,y+7*s)})
   }
  }return true
 }
 if(['stalagmite','dripstone_column','basalt_column'].includes(k)){
  const basalt=k==='basalt_column',drip=k==='dripstone_column';
  const basaltRock=infernal.has(zone)?['#716777','#393443','#1f1c28']:['#ac8372','#755760','#453744'];
  const p=basalt?basaltRock:drip?['#d6cfc1','#989399','#514f63']:rock;
  foot(45,20,13);scatter(0,14,36,12,p,23,.84);
  const points=[[0,8,R(39,54),R(12,16)]];
  for(let i=0;i<2+v%4;i++)points.push([(i%2?-1:1)*R(14,25),R(3,19),R(15,38),R(6,12)]);
  for(let [x,y,h,w] of points.sort((a,b)=>a[1]-b[1])){
   const u=x+R(-.31,.31)*w,Y=y-h,r=basalt?w*.93:drip?w*.55:w*.08;
   const m=basalt?7:drip?11:8;
   for(let j=0;j<m/2;j++){
    const at=(i,x,y,r)=>[x+cos(PI*i/Math.ceil(m/2))*r,y+sin(PI*i/Math.ceil(m/2))*r*.53];
    P([...at(j,x,y,w),...at(j+1,x,y,w),...at(j+1,u,Y,r),...at(j,u,Y,r)],G(x,y,u,Y,p[2],p[j<2?1:0]),ink,.77);
    if(!basalt)L('#fff1d096',.7,...at(j+1,u,Y,r),...at(j+1,(x+u)*.5,y-h*.5,(r+w)*.5));
    else for(let b=.22;b<.91;b+=.32)L('#392d3ca4',.7,...at(j,x*(1-b)+u*b,y-h*b,w*.96),...at(j+1,x*(1-b)+u*b,y-h*b,w*.96))
   }
   const top=[]; for(let i=0;i<m;i++)top.push(u+cos(i*T/m)*r,Y+sin(i*T/m)*r*.51);
   P(top,p[0],ink,.78);if(drip||basalt){fleck(u-2,Y-1,3,1,'#fff5cf8c');fleck(u+1,Y+1,r*.44,.83,p[1])}
  }return true
 }
 if(k==='bone_mound'||k==='carrion_midden'){
  const rot=k==='carrion_midden',w=26+v*1.7;foot(w+7,21,7);
  if(rot){W(0,1,48,34,'#5b16238f');for(let j=0;j<10;j++)fleck(R(-25,23),R(-13,18),R(3,8),R(1,4),'#773634')}
  for(let j=0;j<19+v*2;j++){
   const a=R(0,T),r=R(.23,1),x=w*r*cos(a),y=21*r*sin(a);
   longbone(x,y,a+R(-1,1),R(6,17))
  }
  for(let j=0;j<2+v%3;j++)skull(R(-26,23),R(-14,14),R(.67,1.07),R(-1,1));
  A(0,-2,R(-1,1),()=>{
   for(let i=-2;i<=2;i++)for(let s of [-1,1]){
    const h=rot?17-i*i:11-i*i,y=i*5;
    for(let [c,b] of [[ink,4.8],[bone,3.28],[ivory,1.4]])Q(0,y,s*h,y-4,s*(h-4),y+6,c,b)
   }
   for(let i=-3;i<=3;i++)stone(0,i*4.65,3.7,2.63,i*.03,[ivory,bone,'#a87654'],.72);
   skull(0,-16,rot?1.21:1.38,-.17)
  });
  if(rot){for(let h=0;h<5;h++){const x=sin(t*2+h*5)*24,y=cos(t*3+h)*12-8;E(x,y,1,.64,ink);E(x+.5,y-1,.84,.51,'#cfb98e')}}
  return true
 }

 if(k==='breach'||k==='abyss_crack'){
  const hell=k==='breach',p=hell?ash:black,light=hell?'#ffb54d':'#d9b3ff',hot=hell?'#ff491b':'#944ce5';
  const rise=hell?(o.opening??1):1;
  const w=hell?37:46,h=hell?21*max(.025,rise):9;
  W(0,1,w*1.68,h*2.6,hell?'#501717b8':'#302245bb');
  const rims=[[],[]],pit=new Path2D();
  for(let j=0;j<=12;j++){
   const x=w*(j-6)/6,y=3*sin(.94*j)-x*.25+R(-2,2),s=h*(.02+sin(j*PI/12)*R(.68,1.21));
   for(let q=0;q<2;q++){
    const Y=y+(q?1:-1)*s;rims[q].push([x,Y]);
    const a=(q?1:-1)*R(.3,1.6),u=x+R(-6,6);
    L('#342032a9',1.33,x,Y,u,Y+a*8,u+7,Y+a*14);
    if(j%2)L(hot+'b3',.83,x,Y,u,Y+a*8)
   }
  }
  const perimeter=rims[0].concat(rims[1].slice().reverse());
  perimeter.forEach(([x,y],i)=>i?pit.lineTo(x,y):pit.moveTo(x,y));pit.closePath();
  g.strokeStyle=hot+'bb';g.lineWidth=4;g.stroke(pit);
  g.fillStyle=G(0,-h,0,h,'#1c1026',hell?'#741b19':'#36205e',hot,light);g.fill(pit);
  clip(pit,()=>{
   if(hell){
    for(let i=0;i<13;i++){
     const x=i*6-36,y=-R(4,21);
     P([x,6,x+2,y,x+6,-2,x+9,y+3,x+8,8],'#3b1723');
     L(hot,1.1,x+2,y,x+5,-3)
    }
    for(let i=0;i<5;i++){const s=4+2.3*i;P([-s,i*4,s,i*4,s+1,i*4+4,-s-1,i*4+4],ash[2],hot,1);L(light,1.12,-s,i*4,s,i*4)}
   }else{
    for(let i=1;i<12;i++)L(light+'cc',1.08,...rims[1][i-1],...rims[1][i]);
   }
  });
  for(let j=0;j<perimeter.length;j++){
   const [x,y]=perimeter[j],s=j<13?-1:1;
   if(hell&&s>0&&abs(x)<14)continue;
   const sz=R(3,7);
   stone(x,y+s*3,sz,sz*(hell?1:.68),R(-.42,.31),p,.42,true);
   L(hot,1.16,x-sz*.54,y-s,x+sz*.14,y-s*1.63,x+sz*.72,y);
   fleck(x+R(-5,5),y+10*s,2.66,1.43,p[1])
  }
  if(hell)for(let s of [-1,1]){
   const a=s*26,lift=1-Math.pow(1-rise,1.8);
   P([a-7,-2,a+s*2,-21*lift,a+s*9,-35*lift,a+s*10,-5*lift,a+7,4],G(a-s*6,0,a+s*9,1,'#e04e22','#713027','#301927'),ink,.98);
   L(light,.9,a-s*6,0,a+s*2,-20*lift,a+s*8,-32*lift)
  }
  W(1,-2,w*1.1,h*1.44,hot+'66');
  for(let i=0;i<(hell?34:12);i++){
   const u=(t*R(.3,.72)+R())%1,x=R(-26,26)+4*sin(i+u*6);
   fade(sin(u*PI),()=>{W(x,-u*39,4,6,hot+'85');fleck(x,-u*39,.98,R(1,2),light)})
  }return true
 }
 if(['soul_cage','soul_gate','demon_banner','pyre_heap','guttered_thurible'].includes(k)){
  foot(40,18,16);scatter(0,14,33,13,ash,15,.65);
  if(k==='soul_gate'){
   for(let s of [-1,1]){
    for(let i=0;i<6;i++)stone(25*s,18-7*i,i%5===0?10:7,5,0,cold,.67);
    W(26*s,-27,18,19,'#48edd4a1');breath(s*26,-18,22,'#afffe8',5,s)
   }
   beam(-32,-19,32,-19,6,cold,true);
   for(let j=-3;j<=3;j++){let x=5*j;W(x,1,9,28,'#87eceb51');Q(x,-17,x+5*sin(j+wave),0,x,19,'#cdfff691',1.3)}
   skull(0,-20,1.27);return true
  }
  if(k==='demon_banner'){
   beam(-3,22,-3,-41,5.73,ash,true);beam(-30,-32,27,-32,4,iron,true);
   const u=2.2*sin(wave);
   path('M-25 -30 L22 -30 L'+(20+u)+' 7 L15 3 L10 14 L8 8 L'+u+' 21 L-8 10 L-16 14 L-21 4Z',G(-24,0,22,0,'#57162a','#af3431','#70203a','#481528','#8e2a30'),ink,1);
   for(let s of [-1,1]){
    for(let j=0;j<3;j++)L(honey,1.73,s*(18-j*6),-35,s*(18-j*6),-27);
    L('#e69a4b',1.12,s*20,-25,s*16,1,s*13,-2,s*9,5);
    L('#efb25c',2,s*13,-21,s*7,-12,s*12,-6,s*2,7)
   }
   P([0,-19,5,-10,0,1,-5,-10],honey,pine,.87);
   skull(-2,-34,1.05);return true
  }
  if(k==='pyre_heap'){
   for(let j=0;j<5;j++)beam(-26+R(-6,6),8-j*5,28+R(-6,6),8-j*5,6,oak,true);
   for(let j=0;j<10;j++){
    const x=R(-25,24),h=R(10,30)+4*sin(j+t*4),u=x+sin(wave+j)*6;
    W(x,-h*.41,15,h,'#ff621784');
    P([x-6,3,x-8,-h*.4,u,-h,x+1,-h*.41,x+6,-h*.55,x+6,3],G(x,-h,x,3,'#eb3819','#ff861c','#ffe581'));
    E(x,-3,2.7,6+sin(wave+j),'#ffe68d')
   }
   for(let s of [-1,1]){longbone(s*20,12,s*.35,21);skull(s*13,9,.96,s*.32)}
   return true
  }
  if(k==='guttered_thurible'){
   E(0,-31,5,5,null,brass,2.6);
   for(let s of [-1,0,1])for(let j=0;j<9;j++)E(s*j*2.1,-26+j*3.6,1.57,2.4,null,j%2?honey:pine,1.23,-s*.4);
   path('M-19 4 Q-13 33 13 17 L20 4Z',G(-18,2,16,2,pine,'#ccb478','#7e5842',ink),ink,1);
   E(0,4,20,8,ink,honey,2);
   for(let j=0;j<11;j++)E(R(-13,14),R(1,8),1.32,1,j%2?'#cb6941':'#716258');
   breath(0,4,45,'#e8eee0',6);return true
  }
  beam(-25,20,-25,-34,7,oak,true);beam(-31,-34,25,-34,6,oak,true);beam(-25,-14,-7,-33,4,wood,true);
  const x=7+1.67*sin(wave);Q(8,-34,8,-28,x,-21,ink,2);
  A(x,-5,.05*sin(wave),()=>{
   E(0,4,14,17,'#322739a5');W(0,3,35,36,'#7cfbdb91');
   const a=3*sin(t*2.1);W(a,2,14,17,'#78ffe4fc');E(a,3+3*cos(wave),4,6,'#ddfff2');
   for(let i=-2;i<=2;i++)Q(i*3,-13,i*10,1,i*5,17,'#372938',2.1);
   for(let y of [-13,17]){E(0,y,11,4,null,ink,3.8);E(0,y,11,4,null,'#a79183',1.2)}
   skull(0,-16,.77);breath(1,-11,21,'#b4ffef',3)
  });return true
 }
 if(k==='tooth_row'){
  const n=5+v%4;
  for(let i=-18;i<=18;i++){
   const x=i*2,y=9-x*x*.015;
   W(x,y,16,13,'#aa293935');
   for(let s of [-1,1]){
    const a=R(7,18);Q(x,y,x*.97,y+a*.51*s,x*1.26,y+a*s,pick(['#fc898534','#620f275f']),R(.5,2.4))
   }
  }
  for(let i=0;i<n;i++){
   const x=(i/(n-1)-.5)*63+R(-1.5,1.5),y=8-.015*x*x+R(-1,1);
   const h=R(12,29),w=R(4,6);
   A(x,y,x*.013+R(-.24,.24),()=>{
    W(0,1,15,13,'#6c0c28b3');E(0,-1,w+2,4.8,'#832639','#e2676f',1.52);
    P([-w,0,-w*.57,-h*.5,w*.45,-h,w*.53,-h*.58,w,0],G(-w,0,w,-3,'#b47661',ivory,bone,'#93514a'),ink,.78);
    L('#fff3d4',.76,-w*.54,-4,w*.39,-h+2);
    Q(-w-1,-1,0,6,w+1,0,'#c44457',3.4);Q(-w-1,-2,0,4,w+1,-1,'#f79088',1.1)
   })
  }return true
 }
 if(k==='formic_vent'){
  const wax=['#e9b36d','#b06135','#653529'];
  W(0,9,55,42,'#60321694');scatter(0,11,39,19,wax,24);
  for(let j=0;j<3;j++){
   const r=31-j*6,y=10-j*8;
   E(0,y,r,r*.6,'#582924');ring(0,y,r,r*.55,wax,10-j)
  }
  breath(0,-8,45,'#ffeab8',7,-1);return true
 }
 if(k==='larder_crag'){
  const p=['#b5a074','#857361','#4f4146'];
  foot(45,24,12);scatter(0,16,44,17,p,22);
  for(let i=0;i<8;i++)stone(-31+i*9,R(-13,-7),R(10,17),R(12,21),R(-.2,.2),p,.42,true);
  const crevice=path('M-30 13 Q-28 -11 -8 -17 L13 -14 Q31 -4 32 16 L12 22 -14 23Z',G(0,-15,0,22,'#170f20','#3d2530','#cc8b3b'),ink,.93);
  clip(crevice,()=>{
   W(0,12,28,23,'#ffb73d81');
   for(let j=0;j<73;j++){
    const x=R(-23,24),y=R(-1,17)+x*.18;E(x,y,2.56,1.63,'#985423',ink,.49);E(x,y-.9,2.45,1.32,pick(['#f8c45d','#e49634','#ffda70']));E(x-.64,y-1.46,1,.56,ivory)
   }
   W(-12,-10,39,20,'#1f14239f')
  });
  for(let s of [-1,1]){
   stone(s*30,2,11,19,.27*s,p,.51,true);stone(s*23,14,12,8,-.16*s,p,.61,true);
   stone(s*17,-14,14,9,.16*s,p,.67,true)
  }
  stone(1,-22,18,9,-.14,p,.87,true);
  for(let j=0;j<6;j++)stone(-21+j*8,18+R(-2,2),R(5,8),R(3,6),.18,p,.62,true);
  return true
 }

 if(['root_hair','taproot_run','feeder_root'].includes(k)){
  const tap=k==='taproot_run',hair=k==='root_hair';
  W(0,0,49,tap?23:16,'#47201270');
  const branch=(x,y,a,h,r,i)=>{
   const u=x+cos(a)*h,b=y+sin(a)*h,mid=(x+u)/2,f=(y+b)/2+R(-9,9);
   if(r>1.9)stem(x,y,mid,f,u,b,r+1.4,'#543027','#985837','#da9557');
   else Q(x,y,mid,f,u,b,'#633223',r);
   if(i>0)for(let j of [-1,1])branch(u,b,a+j*R(.29,1.03),h*R(.34,.68),r*.54,i-1)
  };
  A(0,0,(d.rot||0)*.17+R(-.65,.65),()=>{
   if(tap){
    for(let j=0;j<6;j++)branch(R(-24,25),7,R(.15,3),R(6,14),2.2,1);
    path('M-38 3 Q-40 -8 -23 -10 Q-10 -18 4 -11 Q31 -16 38 0 Q36 11 18 12 L-20 14Q-37 11 -38 3',G(0,-13,1,13,'#e3a45e','#b06b3a','#733d26'),ink,1);
    for(let j=-4;j<5;j++)Q(R(-35,-19),j*2.3,R(-13,17),j*3.1+R(-7,7),R(19,34),j*1.9,j%2?'#77391eb8':'#f8c271a3',R(.5,1.36));
    E(-8,1,7,3,null,pine,1,.34);E(-9,1,3,1.6,'#79402c');
    for(let j=0;j<12;j++)leaf(R(-28,31),pick([-7,10]),R(-1,1),R(3,8),1.87,'#52622c','#a4af4e')
   }else for(let j=0;j<(hair?8+v:2);j++){
    const a=hair?j*2.4:R(-.42,.42)+j*PI;
    branch(0,0,a,R(14,26),hair?R(.85,2.3):R(5.7,8),2)
   }
  });return true
 }
 if(k==='tentacle_field'){
  const n=5+v%4;
  W(0,4,55,39,'#231725ad');
  const arms=Array.from({length:n},(_,j)=>({a:j*T/n+R(-.22,.22),len:R(25,48),freq:R(.74,2.4),phase:R(0,T),kink:R(-1.7,1.7)}));
  for(const {a,len,freq,phase,kink} of arms.sort((a,b)=>sin(a.a)-sin(b.a))){
   let x=cos(a)*6,y=sin(a)*6;
   for(let j=0;j<15;j++){
    const f=j/15,m=a+f*kink+sin(t*freq+phase-f*5)*(.36+f*.77);
    const u=x+len*cos(m)/15,b=y+len*sin(m)/15-.46,w=5.6*(1-f)+.72;
    E(u+2,b+3,w+1,w*.84,'#29152968');
    E(u,b,w,w*.85,G(u-w,b-w,u+w,b+w,'#9dbb82','#498777','#225151','#1f3242'),'#242531',.64,m);
    if(j%2===1){E(u-sin(m)*w*.63,b+cos(m)*w*.55,w*.34,w*.31,'#6f3b43','#fab48a',.7)}
    Q(u-w*.63,b-.68*w,u-.15*w,b-.94*w,u+.21*w,b-.53*w,'#ceebaa',.73);
    x=u;y=b
   }
  }
  W(0,1,10,10,'#202033a4');return true
 }
 return false
}
function sorted(ds){
 const seen=new Set();
 return ds.filter(d=>{
  if(d.gone||d.felled||!d.radius)return false;
  const key=d.pos.x+','+d.pos.y;
  if(seen.has(key))return false;seen.add(key);return true
 }).sort((a,b)=>a.pos.y-b.pos.y||a.pos.x-b.pos.x)
}
// Connect touching footprints. Fill every shore at one depth before moving inward:
// internal contours disappear even in loops and at branching junctions.
function flow(c,list,t){
 const ds=sorted(list),k=list[0].kind,magma=k==='magma_core',lash=k==='lash_bed';
 const pairs=[],clumps=[];
 const biggest=ds.reduce((m,d)=>max(d.radius,m),0);
 for(let i=0;i<ds.length;i++){
  const d=ds[i],{x,y}=d.pos,r=d.radius;
  let n=0;
  for(let j=i-1;j>=0;j--){
   const b=ds[j],dx=b.pos.x-x,dy=b.pos.y-y;
   if(-dy>2.6*biggest)break;
   const h=hypot(dx,dy);
   if(h>(r+b.radius)*(magma?1.21:1.11)||h<.15*(r+b.radius))continue;
   pairs.push({x,y,r,b,a:atan2(dy,dx),h});n++
  }
  clumps.push({d,n})
 }
 const layers=magma?[[1.06,'#4f3030'],[.97,'#a73d21'],[.92,'#fc8428'],[.865,'#cf3214'],[.78,'#ec4818'],[.58,'#ff801d'],[.38,'#ffb630']]:
  [[1.1,lash?'#33182c68':'#77212d76'],[.98,lash?'#55213d':'#992e40'],[.83,lash?'#39172d':'#762436']];
 const fills=[];
 c.save();
 for(const [s,col] of layers){
  c.fillStyle=col;
  const fill=new Path2D();
  for(const {x,y,r,b,a} of pairs){
   const f=.58*s,dx=sin(a)*f,dy=-cos(a)*f;
   fill.moveTo(x+dx*r,y+dy*r);fill.lineTo(b.pos.x+dx*b.radius,b.pos.y+dy*b.radius);
   fill.lineTo(b.pos.x-dx*b.radius,b.pos.y-dy*b.radius);fill.lineTo(x-dx*r,y-dy*r);fill.closePath()
  }
  for(const {d} of clumps){
   const {x,y}=d.pos,seed=seedOf(d);
   for(let j=0;j<32;j++){
    const a=j*T/32,r=s*d.radius*(.92+.059*sin(a*5+seed%87)+.03*cos(a*11+seed%21));
    const X=x+cos(a)*r,Y=y+sin(a)*r*(magma?.94:.78);
    if(!j)fill.moveTo(X,Y);else fill.lineTo(X,Y)
   }fill.closePath()
  }c.fill(fill);fills.push(fill)
 }
 if(magma){
  c.clip(fills[2]);
  for(const {x,y,r,b,h} of pairs){
   const {Q}=brush(c,1,t);
   Q(x,y,(x+b.pos.x)*.5+sin(t)*h*.08,(y+b.pos.y)*.5+cos(t*.78)*h*.08,b.pos.x,b.pos.y,'#ffcc427f',min(r,b.radius)*.34)
  }
 }
 const cells=new Set();
 function tufts(x,y,r,seed,count){
  const {E,P,W,L,Q,R,stone,fade,G}=brush(c,seed,t,true);
  for(let j=0;j<count;j++){
   const a=R(0,T),u=r*Math.sqrt(R())*.94;
   const X=x+u*cos(a),Y=y+u*sin(a)*(magma?.96:.8),z=r/36;
   const cell=Math.floor(X/(magma?8:3))+','+Math.floor(Y/(magma?8:3));
   if(cells.has(cell))continue;cells.add(cell);
   if(magma){
    if(j%4===0||u>r*.69){
     const w=R(3,8)*z,h=R(2,6)*z;
     E(X,Y+2*z,w+2*z,h+2*z,'#ffde57');
     stone(X,Y,w,h,a,['#bc5c31','#84362b','#382630'],.38,true);
     if(w>5)L('#ff9135',.89*z,X-w*.7,Y,X-.38*w,Y+.3*h,X,Y)
    }else{
     const s=sin(t*2.4+j+seed%39);W(X,Y,8*z,7*z,'#ffe164a0');E(X,Y,(1.6+s)*z,(1.2+s)*z,'#fff3a0')
    }
   }else{
    const h=R(lash?14:6,lash?38:18)*z,f=sin(t*R(.47,1.33)+a*4);
    const A=X+cos(a)*h*.43+f*z*3,B=Y-h;
    if(lash){
     E(X,Y,3*z,2*z,'#42112a','#c2577a',.81*z);Q(X,Y,A+f*h*.34,Y-h*.51,A,B,'#1c142b',2*z);
     Q(X-.5*z,Y,A+f*h*.34-.6*z,Y-h*.51,A,B,'#a77095',.64*z)
    }else{
     Q(X,Y,A,Y-.57*h,A,B,'#652536',6.2*z);Q(X,Y,A,Y-.57*h,A,B,'#da6961',4.7*z);
     E(A,B,2.53*z,2.95*z,G(A-z,B-z,A+z,B+z,'#ffd77f','#f48a60'),'#8a3839',.68*z);
     Q(X-z,Y-1,A-z,Y-.57*h,A-z,B,'#ffb282',.76*z)
    }
   }
  }
 }
 for(const {x,y,r,b,h} of pairs)if(h>.87*(r+b.radius))tufts((x+b.pos.x)*.5,(y+b.pos.y)*.5,min(r,b.radius)*.59,seedOf(b)^331,magma?4:23);
 for(const d of ds)tufts(d.pos.x,d.pos.y,d.radius,seedOf(d),magma?24:55+abs(seedOf(d))%60);
 c.restore()
}

const infernal=new Set(['cinderlands','wasteland','grindfields','siegefront','ordnance_yard','hell_steppes','river_of_flame','river_of_souls','durance','hellion_rift','abyssal_rift','underworld']);
const histories=new WeakMap();
function ramp(t,start,stop){
 const u=min(1,max(0,(t-start)/(stop-start)));
 return u*u*(3-2*u)
}
// Tearing through the terrain is a single visual event. Zone fixtures are
// created off camera. A culling margin must not consume the entrance.
function ageOf(env,d){
 const {time,view}=env;
 let h=histories.get(d);
 if(!h&&view){
  const {x,y}=d.pos,m=min(d.radius*.45,view.w*.12,view.h*.12);
  if(x<view.x+m||x>view.x+view.w-m||y<view.y+m||y>view.y+view.h-m)return -1
 }
 if(!h||time<h.start||h.kind!==d.kind){
  const transition=!!h&&h.kind!==d.kind;
  const alreadyOpen=d.kind==='regent_door_open'||d.kind==='rift_tear_sealed';
  h={kind:d.kind,start:time-(!transition&&alreadyOpen?5:0)};
  histories.set(d,h)
 }
 return time-h.start
}
function fracture(c,d,t,age,zone){
 if(age<0)return;
 const hell=d.kind==='breach',closed=d.kind==='rift_tear_sealed';
 const seed=hell?seedOf(d):Wild.seed(d.pos.x,d.pos.y),hot=hell?'#fd5720':'#ad74fc',pale=hell?'#ffdf75':'#e9c3ff';
 const activation=hell?.17:.24,settle=hell?.66:.92;
 const progress=ramp(age,activation,settle),opening=closed?1-ramp(age,0,.45):progress;
 const {R,L,Q,E,W,A,fade,stone,fleck}=brush(c,seed^7143,t,true);
 c.save();
 try{
  c.translate(d.pos.x,d.pos.y);
  const unit=d.radius/(hell?38:42);
  c.scale(unit,unit);
  if(!closed&&age<.73){
   const cut=ramp(age,0,.36);
   fade((1-ramp(age,.32,.73))*ramp(age,0,.09),()=>{
    W(0,1,24+cut*34,8+cut*18,hot+'75');
    for(const s of [-1,1]){
     let x=0,y=0;
     for(let j=0;j<8;j++){
      const u=(j+1)*s*6,v=-u*.24+R(-2.6,2.6),fraction=min(1,max(0,cut*8-j));
      const X=x+(u-x)*fraction,Y=y+(v-y)*fraction;
      if(fraction>0){
       L('#311d2a',3,x,y,X,Y);L(hot,1.6,x,y,X,Y);L(pale,.83,x,y,X,Y);
       if(j%2===1)Q(X,Y,X-s*4,Y+s*5*fraction,X+s*4,Y+s*11*fraction,hot,1.17)
      }
      x=u;y=v
     }
    }
    W(0,0,24,10,pale+'88')
   })
  }
  if(hell&&age>activation)fade(ramp(age,activation,.32),()=>local(c,'breach',seed,t,{d,zone,opening}));
  if(!hell&&(closed||age>activation)){
   fade(closed?1:ramp(age,activation,.41),()=>{
    const fullyShut=closed&&age>=.45;
    Depths.draw(c,fullyShut?'rift_tear_sealed':'rift_tear',3,t,seed,undefined,undefined,fullyShut?1:max(.025,opening));
   })
  }
  if(age>=1.24||age<activation||closed)return;
  const launch=age-activation;
  const palette=['#d77943','#854332','#483036'];
  // Fragments leave the lips, rise on separate arcs, land and cool.
  if(!hell){
   // The rift draws debris in against gravity. Thin violet ribbons follow
   // the retreating lips into the tear instead of throwing fiery sparks.
   for(let i=0;i<19;i++){
    const x=R(-47,47),side=i%2?1:-1,h=R(8,25),drift=R(-8,8),size=R(.8,3.3);
    const u=(launch-R(0,.21))/R(.49,.79);
    if(u<=0||u>=1)continue;
    const X=x*(1-.35*u)+drift*sin(PI*u),Y=-x*.25+side*h*(1-u)-sin(PI*u)*13;
    fade(sin(PI*u),()=>{
     Q(X,Y,X+drift*.17,Y+4,X+drift*.36,Y+side*h*.41,'#d7bfff87',.62);
     A(X,Y,u*4+i,()=>{fleck(0,0,size,size*.69,'#633e86');L('#d3aeff',.74,-size,0,0,-size*.76,size*.86,-size*.22)})
    })
   }
   fade(1-ramp(launch,.16,.75),()=>{
    W(0,0,46,9,'#c899ffac');W(-5,1,28,4,'#f2dfffca')
   });
   return
  }
  const dust=brush(c,seed^355,t,true);
  for(let i=0;i<34;i++){
   const a=R(0,T),x=R(-25,25),y=-x*.27,delay=R(0,.16),duration=R(.39,.79);
   const u=(launch-delay)/duration,reach=R(14,37),lift=R(8,36),size=R(.76,3.7);
   if(u<=0||u>=1)continue;
   const X=x+cos(a)*reach*u,Y=y+sin(a)*reach*u*.82,H=4*u*(1-u)*lift;
   fade((1-ramp(u,.74,1))*ramp(u,0,.08),()=>{
    E(X,Y+1,size*1.15,size*.51,'#25182862');
    if(i%3===0)W(X,Y,6+u*16,5+u*7,'#dd935f81');
    if(i%3) dust.stone(X,Y-H,size,size*.7,a+u*5,palette,.52,true);
    else fleck(X,Y-H,size,.8,pale)
   })
  }
  const flare=ramp(launch,0,.1)*(1-ramp(launch,.1,.45));
  fade(flare,()=>{
   W(0,-6,53,32,hot+'b0');W(0,-9,28,23,pale+'d7');
   const fire=brush(c,seed^1128,t);
   for(let i=-6;i<=6;i++){
    const x=i*3.5,H=(fire.R(12,33)-abs(i)*1.5)*flare,X=x+fire.R(-7,7)*flare;
    const y=-x*.24;
    fire.P([x-4,y,X-3,y-H*.31,X+3,y-H*.63,X+1,y-H,X+6,y-H*.48,x+5,y],fire.G(x,y,x,y-H-.1,'#fff194','#ff8d25','#ff372400'));
    W(X,y-H,3,7,'#ff6a1d8c');fleck(X,y-H-2,1,1.82,pale)
   }
  })
 }finally{c.restore()}
}
function specialDoor(env,d){
 const {ctx:c,time:t,world:w}=env;
 c.save();
 try{
  if(d.kind==='sphincter'){
   const door=d.door,fx=door?.id?w.flashes?.find(f=>f.doorId===door.id&&f.maxLife>0):null;
   const u=door?.open||door?.broken?fx?ramp(1-fx.life/fx.maxLife,0,1):1:0;
   c.translate(d.pos.x,d.pos.y);c.scale(d.radius/42,d.radius/42);
   Traces.draw(c,d.kind,3,t,Wild.seed(d.pos.x,d.pos.y),u)
  }else{
   const age=ageOf(env,d);
   Trials.world(c,d,t,w.player?.pos,d.kind==='regent_door_open'?ramp(age,0,.86):0);
  }
 }finally{c.restore()}
}
const crowns=new Set(['dripstone_column','liana_veil','giant_mushroom','giant_kelp','corn_stand','windmill']);
function handles(k,zone){return owned.has(k)&&(k!=='wall'||zone==='cinderlands')}
function notices(w,d){
 const sites=w.bountyBoardsHere?.()??[];
 const board=sites.find(b=>hypot(b.pos.x-d.pos.x,b.pos.y-d.pos.y)<2);
 return board?(w.bountyOffers||[]).filter(o=>o.boardId===board.id&&!o.locked):[]
}
function render(env,list,layer='base'){
 const {ctx:c,time:t,world:w}=env,k=list[0].kind,zone=w.zone.tileset||w.zone.id;
 if(!handles(k,zone))return false;
 // A canopy painter alone does not schedule a second pass. Only an occluder
 // or a veil reaches drawCanopies. The settled windmill has neither.
 const rule=doodadRuleOf(k),separate=crowns.has(k)&&!!(rule.occlude||rule.veil);
 if(layer==='base'&&separate&&k!=='windmill')return true;
 c.save();c.lineJoin=c.lineCap='round';
 try{
  const ds=list.filter(d=>!d.gone);
  if(!ds.length)return true;
  if(k==='magma_core'||k==='villus_bed'||k==='lash_bed')flow(c,ds,t);
  else if(fences.has(k)||k==='wall')join(c,sorted(ds),t);
  else for(const d of ds){
   if(k==='breach'||k==='rift_tear'||k==='rift_tear_sealed'){fracture(c,d,t,ageOf(env,d),zone);continue}
   if(k==='sphincter'||k==='regent_door'||k==='regent_door_open'){specialDoor(env,d);continue}
   if(k==='glimmer_trove_bloom'){Glimmer.world(c,d,t,w);continue}
   if(k==='barrow_mound'){
    const base=Wild.mix(w.zone.theme?.floor||'#62613d','#8d9549',.52);
    c.save();c.translate(d.pos.x,d.pos.y);c.scale(d.radius/40,d.radius/40);
    Depths.draw(c,k,3,t,seedOf(d),[base,base,base]);c.restore();continue
   }
   draw(c,d,t,{zone,layer,separate,roll:d.roll,notices:k==='bounty_board'?notices(w,d):null,
    fade:k==='kelp'?canopyFade(d,w.player?.pos):0})
  }
  return true
 }finally{c.restore()}
}
return {render,handles,crowns,owned,notices,join,flow,draw,seedOf}
})();
