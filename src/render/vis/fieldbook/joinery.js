import { Wild } from './wild.js';
import { Craft } from './craft.js';
import { Edges } from './edges.js';
// World Fieldbook, edition 29. Planked tops and narrow shaded returns use
// the same north-west sun as the Lastlight roofs. All sizes are local.
export const Joinery=(()=>{
const {PI,sin,cos,hypot,atan2}=Math,T=PI*2;
const ids=new Set(('cask_powder_keg_intact cask_powder_keg_primed lantern_post signpost skyglass_spur seed_pod bud_knot corn_stand barley wheat keg feeding_trough hide_rack pelt_rack offering_urns palisade_spikes toll_arch battle_standard merc_banner masque_banner munition_cache gibbet hanging_cage gallows war_drum sparring_dummy shield_rack tether_post kennel_hut whelping_den still_effigy').split(' '));
function paint(c,k,time=0,site,custom){
 if(!custom&&!ids.has(k))return false;
 const P=Edges.tools(c),{at,alpha,line,shape,oval,dot,arc,lance,grad,box,flake,wash,facet}=P;
 const {tone,mix,seed,rand}=Wild,n=rand(site?.pos?seed(site.pos.x,site.pos.y):site?.seed??753);
 const ink='#34252a',shade='#21182170',oak='#995f35',honey='#dea251',rope='#d5a363',cream='#ffe2a4',iron='#565054',dark='#462d27',wood='#79482c',metal='#887865',green='#77843c',tile='#805238',fire='#ffc34a';
 c.save();c.lineJoin=c.lineCap='round';
 const pair=fn=>{for(const s of [-1,1])at(0,0,0,()=>{c.scale(s,1);fn(s)})};
 function beam(x,y,u,v,w,col=oak){
  const h=hypot(u-x,v-y);
  at(x,y,atan2(v-y,u-x),()=>{
   const z=w*.5;
   box(-.6,-z,h+1.2,w,grad(0,-z,0,z,tone(col,.31),col,tone(col,-.31)),tone(col,-.63),.92);
   if(w>3){
    line(tone(col,.53),.67,.2,-z+.64,h-.38,-z+.64);
    for(let i=0;i<h/14;i++){
     const X=n()*.66*h,Y=n()*w*.51-w*.25;
     line(ink+'71',.49,X,Y,X+.1*h,Y+.4,X+.28*h,Y-.28)
    }
   }
  })
 }
 function pin(x,y,r=1.3,f=metal){
  dot(x,y,r,f,ink,.62);dot(x-.24*r,y-.38*r,r*.42,cream)
 }
 function base(x,y,w,h,soil='#997953'){
  wash(x+5,y+4,w*1.38,h*1.8,'#2017258e');oval(x+3,y+2,w,h,'#1b101941');
  for(let i=0;i<36;i++){
   const a=n()*T,b=.7+n()*.6;
   flake(x+cos(a)*b*w,y+sin(a)*b*h,n()*4+.56,n()*2+.34,tone(soil,n()*.63-.35)+'ac',n,n()-.45)
  }
 }
 function bind(x,y,w=9){
  for(let i=-1;i<=1;i++)line(i===1?'#7c5231':i?'#ecbe7b':'#b27f47',1.35,x-w/2,y+1.3*i,x+w/2,y+1.3*i-.8)
 }
 function post(x,y,h,r=4){
  beam(x,y,x,y-h,2*r);oval(x,y-h,r,2.1,'#d2a568',ink,.88);
  oval(x,y-h,r*.65,1.15,null,'#96603c',.61);
  beam(x-r-.4,y-4,x+r+.4,y-4,3,iron);pin(x,y-4,.93)
 }
 function stone(x,y,w,h,col){
  const l=x-w*.5,r=x+w*.5;
  shape([l,y,l,y-h+1,l+2,y-h,r-1,y-h,r,y-h+2,r,y+3,l+1,y+3],tone(col,-.34),ink,.8);
  shape([l,y-1,l,y-h+1,l+2,y-h,r-1,y-h,r,y-h+2,r-1,y,l+2,y],tone(col,n()*.22-.14),ink,.66);
  line(tone(col,.66),.86,l+.6,y-2,l+1,y-h+1,r-2,y-h+1);
  for(let i=0;i<4;i++)flake(l+2+n()*(w-4),y-2-n()*(h-4),n()*2,.61,ink+'4c',n)
 }
 function shingles(x,y,w,h,rows,base){
  const row=h/rows;
  box(x,y+2,w,h,wood,ink,1.4);
  c.save();c.beginPath();c.rect(x,y,w,h+2);c.clip();
  for(let j=rows-1;j>=0;j--){
   const u=y+row*j;
   for(let i=-1;i<w/8;i++){
    const X=x+i*8+4*(j%2),v=u+row+n()*1.5,col=tone(base,n()*.28-.14);
    shape([X,u-2,X+8,u-2,X+8,v-1,X+6.6,v,X+.7,v,X,v-1],grad(0,u-1,0,v,tone(col,-.32),col,tone(col,.16)),ink,.6);
    line(tone(col,.57),.56,X+.8,v-1.1,X+6,v-1.1)
   }
  }
  c.restore();beam(x,y,x+w,y,4,wood);
  for(let i=0;i<2;i++)beam(x+i*w,y,x+i*w,y+h,2.6,wood)
 }
 function lantern(x,y){
  wash(x,y,21,22,'#ffbb398b');
  box(x-6,y-8,12,17,grad(x,y-9,x,y+8,'#9b5926','#fff8a3','#ec9d48'),ink,1.04);
  for(const j of [-6,-1,6])line(iron,.95,x+j,y-7,x+j,y+8);
  shape([x-9,y-8,x-4,y-13,x+3,y-13,x+9,y-8],iron,ink,1);
  line(cream,.7,x-8,y-8,x-3,y-12,x+2,y-12);
  beam(x-7,y+8,x+7,y+8,3.1,iron);wash(x,y,10,11,'#ffcf5775')
 }
 function flag(){
  const mask=k==='masque_banner',coin=k==='merc_banner',a=mask?'#632f59':coin?'#ad6c21':'#9e3730',b=mask?'#ed94a3':coin?'#ffcd68':'#ec7252';
  base(1,24,24,6);post(0,28,73,3.8);beam(-30,-36,30,-36,4.6);
  for(const x of [-28,28])pin(x,-36,2.7,honey);
  const pull=sin(time*2.6)*3;
  for(let j=0;j<3;j++){
   const X=-23+j*15,Y=17+n()*6+2*cos(j+time*3),s=pull*(.89+.1*j);
   const p=[X,-34,X+16,-34,X+15+s,Y+2,X+9+s,Y-3,X+3+s,Y+4,X+s,Y];
   shape(p,grad(X-1,0,X+16,0,tone(a,-.32),a,mix(a,b,.51),a,tone(a,-.27)),tone(a,-.58),.88);
   line('#ffe4a8bb',1,X+2+s,Y-1,X+9+s,Y-6,X+14+s,Y-1);
   bind(X+4,-35,4);bind(X+12,-35,3)
  }
  at(pull*.55,-12,.02*pull,()=>{
   if(mask){
    shape([-14,-9,-3,-6,0,-4,4,-6,14,-9,12,2,7,10,0,15,-7,10,-12,2],grad(-12,-6,9,12,'#fff7d9','#f2d7b3','#b78770'),ink,1);
    pair(()=>lance(2,0,-.5,9,4,'#401f39'));arc(-4,7,0,10,4,7,ink,.9);
    for(const x of [-16,16]){line(rope,.8,x,3,x,14);pin(x,14,1.5,honey)}
   }else if(coin){
    pair(()=>{beam(-9,10,8,-10,1.8,'#dedfca');beam(4,-10,9,-6,1.6,iron)});
    dot(0,0,7.1,'#ebae46',ink,.9);dot(0,0,4.7,null,'#985528',1);pin(0,0,2.3)
   }else{
    for(let j=-1;j<=1;j++)line('#ffe1a1',2.3,-13,j*6-3,0,j*6+4,13,j*6-3);
    pin(0,-11,2.2,honey)
   }
  })
 }
 function stakes(){
  wash(2,13,72,21,'#281d2486');
  beam(-55,-9,55,-9,9,wood);
  for(let i=0;i<11;i++){
   const x=-50+i*10,y=15+n()*3,h=-22-n()*8,col=tone('#965f38',n()*.34-.19);
   shape([x-5,y,x-5,h+9,x-.8,h,x+5,h+9,x+5,y],grad(x-5,0,x+5,0,wood,tone(col,.32),col,dark),ink,.93);
   shape([x-5,h+9,x-.8,h,x+5,h+9,x,h+12],tone(col,.52),ink,.61);
   line('#ffe6a2',.75,x-4,h+9,x-.7,h);line('#51291d96',.75,x,h+12,x+2,y);
   line('#be865a',.67,x-3,h+13,x-3,y-1)
  }
  beam(-55,5,55,5,5.6,wood);
  for(const x of [-43,0,43]){
   for(let j=-1;j<=1;j++)line(rope,1.1,x+j*2-3,1,x+j*2+2,9);
   pin(x+4,5,.94)
  }
  for(let i=0;i<40;i++)flake(108*n()-54,17+5*n(),n()*4+1,n()*2+1,n()<.5?'#65432f9e':'#cca25f8e',n)
 }
 function cask(powder){
  const col=powder?'#a63f26':'#aa652e';
  base(0,16,31,15);
  for(let j=0;j<13;j++){
   const a=(j/13-.5)*PI,b=((j+1)/13-.5)*PI;
   const x=sin(a)*25,u=sin(b)*25,d=cos(a)*12,v=cos(b)*12;
   shape([x,-16+d,u,-16+v,u*1.09,3+v,u,13+v,x,13+d,x*1.09,3+d],tone(col,(n()-.5)*.23-.23*sin(b)),dark,.72);
   line('#ffdd9480',.66,x+.8,-14+d,x*1.09+.5,2+d)
  }
  for(const y of [7,-10]){
   arc(-26,y,0,y+24,26,y,ink,5);arc(-26,y,0,y+24,26,y,metal,3.4);
   arc(-24,y-1,-14,y+4,-5,y+9,'#f0c485',.91);
   for(const x of [-18,-3,18])pin(x,y+11-x*x*.018,1.28,iron)
  }
  oval(0,-16,25.5,13.6,iron,ink,1.21);oval(0,-16,22.6,11.6,tone(col,.23),cream,.94);
  for(const y of [-7,-2,3,8]){
   const w=Math.sqrt(1-(y/11)**2)*21;
   line(dark,.85,-w,-16+y,w,-16+y);line('#ffe69c85',.78,-w,-15+y,w,-15+y)
  }
  pin(-10,-17,3.3,wood);
  if(powder){
   pin(8,-17,4,iron);arc(9,-18,6,-34,24,-37,ink,4.4);arc(9,-18,6,-34,24,-37,rope,2.46);
   const hot=k.endsWith('primed');
   shape([0,0,6,6,0,12,-6,6],cream,dark,.76);
   line('#b54429',1.53,0,3,0,7);dot(0,9,.87,'#a73725');
   if(hot){
    wash(23,-38,26,24,'#ff6921cc');dot(24,-37,3.3,'#fff586');
    for(let j=0;j<7;j++){
     const q=(j*.37+time*1.7)%1;alpha(1-q,()=>dot(24+sin(j*32)*q*14,-38-15*q,1.33,cream))
    }
   }
  }
 }
 function rack(){
  const skins=k==='pelt_rack';
  base(0,18,43,12);
  pair(()=>{post(35,24,54);beam(35,11,43,24,4.5,wood)});
  for(const y of [-25,17])beam(-39,y,39,y,4.7,wood);
  for(const x of [-35,35])bind(x,-24);
  for(const x of skins?[-17,14]:[0])at(x,-3,x*.007,()=>{
   if(skins)c.scale(.52,1);
   for(const s of [-1,1])for(let j=-1;j<=1;j++)line(rope,1.05,s*33,j*17,s*(j?22:18),j*14);
   const skin=skins&&x>0?'#b7a996':'#b87640';
   shape([-25,-20,-10,-14,-4,-18,4,-18,14,-14,25,-20,17,-6,20,3,16,8,27,20,7,15,0,21,-8,16,-26,20,-17,8,-21,1,-16,-7],grad(-18,-5,21,7,tone(skin,.25),tone(skin,-.32),skin),dark,1);
   for(let i=0;i<18;i++){const y=n()*26-14;arc(-7+n()*12,y,3,y+2,2+n()*12,y+7,tone(skin,.4)+'ab',.78)}
  })
 }
 function kennels(){
  const den=k==='whelping_den';
  base(0,17,47,21);
  if(den){
   for(let j=-6;j<=6;j++)facet(j*6,-10+j*j*.76,9+n()*6,n,'#716555');
   oval(0,7,34,17,'#241a21',dark,1);
   for(let j=0;j<7;j++)arc(-35,17-j*.5,-10,-38-j,36,10+j*.9,j%2?wood:'#493325',4);
   for(let i=0;i<32;i++){
    const x=n()*74-37,y=x*x*.022-18+n()*7;
    lance(x,y,n()*T,9+9*n(),7,tone(green,n()*.48-.34), '#434124',.64)
   }
  }else{
   box(-38,-16,76,42,'#533321',ink,1);
   for(let x=-36;x<=34;x+=7)beam(x,-8,x,24,6.75);
   shape([-19,27,-18,3,-14,-4,0,-8,14,-4,18,2,19,27],grad(0,-3,0,28,'#160f19','#291820','#613c28'),ink,1.4);
   pair(()=>{beam(21,-10,21,25,5,wood);beam(37,-15,37,25,5,wood);stone(32,28,19,6,'#817367')});
   shingles(-44,-38,88,34,5,'#98603c');
   beam(-47,-4,47,-4,4.2,wood);for(const x of [-37,-13,13,37])pin(x,-4,1.08);
   oval(28,9,4.3,5.8,null,honey,1.42);pin(28,3,1.6)
  }
  for(let i=0;i<36;i++){
   const x=n()*39-21,y=n()*9+16;
   line(n()<.44?cream:'#be783e',.96,x,y,x+9*n()-4,y+6*n()-1)
  }
 }
 function trough(){
  base(0,16,42,11);box(-38,-20,76,40,dark,ink,1.14);
  box(-34,-16,68,27,grad(-30,0,29,0,'#315154','#5faaa1','#386873'));
  for(let i=0;i<8;i++){
   const x=n()*53-28,y=n()*18-12+sin(time*2+i);
   arc(x,y,x+4,y+1.87,x+n()*7+5,y,cream+'a5',.72)
  }
  for(const y of [-18,11,17])beam(-38,y,38,y,5.7,oak);
  pair(()=>{beam(37,-20,37,20,5,wood);beam(27,9,27,20,5.5,iron);pin(27,12);pin(27,18)})
 }
 function doorway(){
  base(0,27,55,13);
  for(const s of [-1,1]){
   for(let j=0;j<4;j++)stone(37*s,24-j*10,21-j%2,11,'#bb9369');
   stone(37*s,28,27,8,'#9d7956');stone(37*s,-12,26,7,'#c79662');
   beam(s*27,26,s*27,-16,4.6,wood);
   lantern(s*38,1)
  }
  beam(-49,-17,49,-17,6,wood);
  shingles(-52,-41,104,22,3,'#98563b');
  beam(-55,-19,55,-19,4.8,wood);
  for(let j=-4;j<=4;j++)pin(j*11,-19,1.1);
  shape([-10,-21,10,-21,9,-13,0,-6,-9,-13],'#853026',ink,1);
  line(honey,1.43,-6,-17,0,-12,6,-17)
 }
 function yard(){
  if(k==='tether_post'){
   base(0,20,24,12);post(0,20,47,7);bind(0,2,16);
   for(let i=0;i<4;i++)oval(14,24-i*1.88,19-i,9-i*.44,null,i%2?rope:'#8d6138',2.1);
   oval(1,-11,6.2,7.4,null,ink,3.5);oval(1,-11,6.2,7.4,null,honey,1.65);
   arc(3,-8,30,1,19,17,rope,2.32);return
  }
  base(0,18,44,13);
  if(k==='shield_rack'){
   for(const x of [-31,31])post(x,25,46);
   for(const y of [-17,14])beam(-40,y,40,y,6,wood);
   for(const x of [-26,26,0])at(x,x?0:7,x*.003,()=>{
    c.scale(1,.9);
    dot(0,1,18,wood,ink,1.2);dot(0,-1,17.5,metal,ink,1.1);dot(0,-1,15.5,x>0?'#8b4530':x?'#415a65':'#9b3226',dark,.8);
    for(let j=-2;j<=2;j++)line('#38172499',.61,j*5,-11,j*5,10);
    line(cream,1.7,-10,-7,0,4,10,-7);pin(0,-1,5.8,iron);
    for(let i=0;i<10;i++)pin(16.5*cos(i*T/10),-1+16.5*sin(i*T/10),.85)
   })
  }else if(k==='war_drum'){
   oval(0,12,30,19,wood,ink,1.15);box(-30,-12,60,24,oak,ink,1.06);
   for(let i=0;i<11;i++){
    const a=i*PI/11,b=(i+1)*PI/11;
    line(cream,1.54,-30*cos(a),-12+19*sin(a),-30*cos((a+b)/2),11+18*sin(a),-30*cos(b),-12+19*sin(b))
   }
   oval(0,-11,31,21,wood,ink,1);oval(0,-13,28,19,grad(-12,-30,8,7,cream,'#caa363'),dark,1.25);
   oval(0,-12,23,15,null,'#9b5435',.87);oval(0,-13,10,7,'#aa5538');
   for(const s of [-1,1]){beam(s*21,14,-s*7,-18,2.3);dot(-s*7,-18,3.45,metal,ink,.88)}
  }else{
   const balls=[[0,4,10],[14,3,9],[-14,5,9],[-27,5,8],[27,4,8],[6,-10,9],[-8,-9,9],[21,-9,8],[-21,-9,8],[0,-19,8]];
   box(-39,-22,78,44,dark,ink,1.2);
   for(const [x,y,r] of balls){
    dot(x,y,r,grad(x-5,y-6,x+3,y+6,'#999a91','#535364','#292631'),ink,.9);arc(x-r*.61,y-1,x-r*.47,y-5,x,y-6,'#e0dece',1)
   }
   for(const x of [-39,39])beam(x,-24,x,21,5,oak);
   for(const y of [13,20])beam(-41,y,41,y,6.5);
   for(const x of [-32,32]){beam(x,10,x,23,5,iron);pin(x,14);pin(x,20)}
   beam(-18,11,19,20,2.3,rope)
  }
 }

 function hemp(){
  const hood=k==='still_effigy',tar='#7a5634';
  base(0,28,24,8);post(0,28,68);beam(-34,-11,34,-11,5);
  if(hood){
   for(let i=-7;i<=7;i++)beam(i*2,-26+n()*7,i*2.4,14+n()*7,3,tone(tar,n()*.37));
   pair(()=>{for(let i=0;i<4;i++)beam(22,-10,29+i*3,-18-i*4,2.2,tone(wood,n()*.35))});
   oval(0,-2,10,16,ink,rope,2);oval(0,-2,6,11,'#171320',wood,1.18);
   for(const y of [-18,12]){bind(0,y,34);for(let j=-2;j<=2;j++)line(dark,.8,j*6,y-2,j*6+2,y+2)}
   for(let j=-2;j<=2;j++)beam(j*4,-21,j*7,-41-n()*9,2.8,oak)
  }else{
   for(let j=-12;j<=12;j++)line(j%2?rope:cream,1.3,j*.9,7,j*1.35,12+n()*10);
   shape([-17,-16,-3,-20,16,-16,14,12,-14,12],grad(-14,0,15,0,'#926b38','#dfae67','#865732'),dark,1.1);
   for(let j=-3;j<=3;j++)line(wood,.7,j*4,-10,j*3-3,10);
   for(const y of [-13,9])bind(0,y,31);
   dot(0,-3,10,cream,dark,1);dot(0,-3,7.5,'#a7432d');dot(0,-3,4.6,cream);dot(0,-3,2,'#9b3a28');
   oval(0,-29,11.5,10.7,grad(-10,-37,7,-22,'#f4ce85','#9c6b38'),dark,1.2);
   arc(-7,-32,1,-38,7,-29,wood,.87);for(let j=-2;j<=2;j++)line(dark,.85,j*3,-36,j*3-1,-32)
  }
  for(const x of [-28,28])bind(x,-10,6)
 }
 function suspension(){
  const cage=k==='hanging_cage',full=k==='gallows',X=full?0:13;
  base(0,27,44,15);
  for(const s of full?[-1,1]:[-1]){
   const x=30*s;
   post(x,29,72,4.5);beam(x,2,x-12,26,5,wood);beam(x,2,x+11,29,5,wood);
   beam(x,-13,x-s*22,-38,6.5,wood);pin(x,-15);bind(x,9,10);
   stone(x,29,16,5,'#807769')
  }
  beam(-39,-38,38,-38,8,wood);bind(-29,-38,9);pin(-30,-38);pin(33,-38);
  at(X,-35,.05*sin(time*2.1),()=>{
   if(cage){
    for(let i=0;i<4;i++)oval(0,i*3,1.5,2.4,null,iron,1.25);
    oval(0,45,18,8,'#382a29',ink,1.3);
    for(let j=-2;j<=2;j++)arc(0,8,21*j/2,11,8*j,25,metal,1.91);
    oval(0,23,16.6,7.5,ink,iron,2);
    Craft.atelier(c,'crypt',P,ink,wood,cream,metal).skull(0,33,9,-.25);
    for(let j=-3;j<=3;j++){
     const x=5*j;line(ink,2.4,x,22,x,49);line('#a68a64',.96,x-.37,22,x-.37,48)
    }
    for(const y of [22,45]){arc(-17,y,0,y+13,17,y,ink,4);arc(-17,y,0,y+13,17,y,'#956544',2);pin(0,y+6.5)}
    pin(0,9,2.5)
   }else{
    for(const [f,w] of [[dark,3.5],[rope,1.86]]){
     line(f,w,0,0,0,25);arc(0,23,-20,49,0,49,f,w);arc(0,49,18,49,0,23,f,w)
    }
    bind(0,1);bind(0,23,6)
   }
  });
  if(!cage)Craft.atelier(c,'crypt',P,ink,wood,cream,metal).skull(-18,25,7,-.26)
 }
 function field(){
  const corn=k==='corn_stand',wheat=k==='wheat';
  const count=corn?9:wheat?31:25;
  for(let i=0;i<count;i++){
   const x=(i%(corn?3:8)-(corn?1:3.5))*(corn?23:9)+6*n()-3,y=(i/count-.5)*41;
   const h=(corn?36:30)+n()*17,u=x+n()*9-2,v=y-h;
   const col=tone(corn?'#78903a':'#d6a447',n()*.24-.19);
   flake(x+3,y+1,14,5,'#40301e59',n);
   arc(x,y,x+1,v+14,u,v,tone(col,-.56),corn?3.6:2.2);arc(x-.2,y,x,v+14,u,v,col,corn?2.2:1.15);
   for(let j=0;j<(corn?6:3);j++){
    const s=j%2?-1:1,Y=y-3-j*(corn?4.4:5.5),len=corn?14+n()*12:7+n()*10;
    const color=tone(col,n()*.56-.14);
    lance(x,Y,-1.56+s*(.52+n()*.86),len,corn?7:2,color,tone(col,-.63),.56)
   }
   const X=u+(corn?5:0),Y=v+(corn?19:2);
   at(X,Y,corn?.48:n()*.66-.07,()=>{
    lance(0,1,-PI/2,15,corn?6:3.68,honey,'#76451d',.75);
    for(let j=0;j<5;j++)for(const s of [-1,1])lance(0,-2-j*2.13,-1.57+.64*s,corn?3.7:4.1,corn?2.1:1.6,j%2?cream:'#f9c557');
    if(!corn)for(let j=-1;j<=1;j++)line(cream,.49,j,-10,j*3,-15-n()*6);
    else{lance(-2,3,-2.16,11,4,green);lance(-1,2,-1,9,4,'#b4bd53')}
   })
  }
 }
 function plant(){
  if(k==='skyglass_spur'){
   base(0,9,30,13,'#b0c7dc');
   for(let j=0;j<10;j++)facet(n()*41-19,6+n()*5,n()*6+3,n,'#a7b6ca');
   for(const [x,y,a,h,w] of [[12,3,.61,29,6],[-12,4,-.76,27,6],[-6,4,-.19,50,10],[6,8,.28,37,8],[-3,11,-.34,19,6]]){
    at(x,y,a+n()*.15,()=>{
     shape([-w,0,-w,-h*.67,1,-h,w,-h*.71,w,-2,1,4],grad(-w,0,w,0,'#9ecdd8','#7797d4','#534f98'),'#394779',1.06);
     shape([-w,0,-w,-h*.67,1,-h,0,-h*.54,-1,1],'#cef4fd');
     shape([-w,-h*.67,1,-h,w,-h*.71,0,-h*.54],'#fffbe8');
     line('#e1ffff',.81,0,1,0,-h*.54,w,-h*.71);
     line('#effcff',.81,-w+1,-4,-w+1,-h*.65)
    })
   }
   wash(-2,-5,24,11,'#7df6ff9e');return
  }
  const pod=k==='seed_pod';
  base(1,6,28,12,'#7d8c44');
  for(let i=0;i<9;i++){
   const a=i*T/9+.3,d=23+n()*15;
   lance(0,3,a,d,14,tone('#63823c',n()*.48-.15),'#2f462a',.94);
   line('#cede75',.76,0,3,cos(a)*d*.83,3+sin(a)*d*.83)
  }
  at(-2,-6,pod?-.51:.32,()=>{
   if(pod){
    oval(0,1,17,29,grad(-16,0,16,0,'#fcc56d','#99532a','#532d22'),dark,1.15);
    oval(-1,0,12,24,'#4e291c','#edb84c',1.2);
    for(let j=0;j<7;j++){
     const x=(j%2?1:-1)*4,y=-17+j*5.5;
     oval(x,y,4.63,5.5,grad(x-4,y-3,x+4,y+3,cream,'#c47c35'),dark,.84,-.45);dot(x-1.5,y-2,1.24,cream)
    }
    pair(()=>{arc(0,-26,31,0,0,27,'#efad52',2);lance(0,21,-.74,19,6,green)})
   }else{
    for(const x of [0,-9,9])at(x,14,x*.055,()=>{
     lance(0,0,-PI/2,41,22,grad(-8,0,10,0,'#cf5875','#ffd8a4','#eb8191'),'#793c4a',1.03);
     arc(-1,-36,-9,-16,1,-4,'#ffefb6',1.3)
    });
    for(const a of [-2.5,-1.6,-.6])lance(0,21,a,25,11,'#839f44','#374723',1)
   }
  })
 }
 function urns(){
  base(1,14,43,19);
  for(const [x,y,r,f] of [[-18,-4,19,'#b66d42'],[17,-8,16,'#88462b'],[6,14,13,'#bb753e']])at(x,y,0,()=>{
   oval(2,5,r,r*.92,grad(-r,0,r,0,tone(f,.36),f,tone(f,-.58)),ink,1.11);
   for(const v of [0,3])arc(-r,2+v,0,r+4+v,r,2+v,v?cream:dark,1.33);
   pair(()=>oval(r*.86,-3,r*.33,r*.47,null,'#6e3526',1.94));
   oval(-2,-r*.46,r*.75,r*.48,f,dark,.92);
   oval(-2,-r*.54,r*.64,r*.36,'#42201c',cream,1.35);
   for(let j=0;j<3;j++)oval(-7+5*j,-r*.51,3,1.6,'#e8a735',dark,.64)
  })
 }
 function postmark(){
  base(0,18,19,8);
  const lamp=k==='lantern_post';
  post(lamp?-6:0,22,65,3.6);
  if(lamp){
   beam(-6,-19,10,-36,3.8,wood);beam(-13,-37,24,-37,5.6);
   bind(-6,-37);line(iron,1.6,16,-37,16,-24);lantern(16,-11);stone(-6,23,15,7,'#887861')
  }else pair(s=>at(0,s*9-21,.06*s,()=>{
   shape([-10,-6,21,-6,30,0,21,6,-10,6],grad(0,-6,0,6,'#d7a35e','#976039'),dark,.98);
   line(cream,.95,-9,-5,21,-5,27,-1);line(wood,.62,3,3,17,3);
   pin(-2,0,1.27);line(dark,1.5,6,0,20,0);line(dark,1.38,16,-3,21,0,16,3)
  }));
  for(let j=0;j<9;j++)lance(9*n()-3,24,-2.74+2*n(),6+n()*6,2.6,j%2?green:'#b8ac56')
 }
 if(custom)custom({P,n,shingles,lantern,beam,pin,base,bind,post,stone,pair,ink,shade,oak,honey,rope,cream,iron,dark,wood,metal,green,tile,fire});
 else if(k.endsWith('_banner')||k==='battle_standard')flag();
 else if(k==='palisade_spikes')stakes();
 else if(k==='toll_arch')doorway();
 else if(k==='keg')cask(false);
 else if(k==='feeding_trough')trough();
 else if(k.endsWith('_rack')&&k!=='shield_rack')rack();
 else if(k==='kennel_hut'||k==='whelping_den')kennels();
 else if(['shield_rack','tether_post','munition_cache','war_drum'].includes(k))yard();
 else if(k==='sparring_dummy'||k==='still_effigy')hemp();
 else if(['gallows','gibbet','hanging_cage'].includes(k))suspension();
 else if(['corn_stand','barley','wheat'].includes(k))field();
 else if(k==='lantern_post'||k==='signpost')postmark();
 else if(k==='offering_urns')urns();
 else if(k.startsWith('cask_'))cask(true);
 else plant();
 c.restore();return true
}
function masonry(g){
 const kit=Edges.tools(g);
 for(const [k,index] of Object.entries({shape:3,box:6,line:1,arc:7,oval:6,dot:5})){
  const f=kit[k];kit[k]=(...args)=>{if(args[index])args[index]*=.55;return f(...args)}
 }
 return kit
}
return {ids,paint,masonry}
})();
