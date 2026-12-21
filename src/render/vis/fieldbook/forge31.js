import { Wild } from './wild.js';
import { Craft } from './craft.js';
import { Lapidary } from './lapidary.js';
import * as Keeper from '../kennelStyles';
import * as Chimes from './materials';
// A common finish for rooms, thresholds and small working objects.
// Units, rim widths and the light direction follow the settlement kit.
export const Forge31=(()=>{
const {sin,cos,PI,max,min}=Math,T=2*PI;
const inns=`geyser snowman charcoal_mound ruin_gate ruin_boulder lych_gate banquet_table grandfather_clock manor_stair chair candle_stand attic_stair linen_chest coat_rack stool chimney_stack city_stair sewer_grate smuggler_cache hearth bar_counter shelf tavern_table stairway bed dresser washstand rug`.split(' ');
const trials=`titan_ice arena_boss_ossuary_gate arena_boss_kiln_gate arena_boss_sump_gate ashen_kennel_gate vault_gate sepulcher_gate gate_stair shear_disc ruin_sawblade ruin_plate ruin_floor_gap rime_flail rime_bumper ruin_fanblade ruin_greatblade ruin_plate_hidden ruin_sweeparm ruin_scythe ruin_tripwire dart_maw ruin_dart roost_mast`.split(' ');
const finds=`cobble_heap cairn_tumble cobble_scree debris_rubble masonry_heap collapsed_shoring face_rubble shoring_litter mudbrick_tumble alabaster_plinth_wreck mudbrick_scree alabaster_scree siege_gabion hollowed_rot_stump gloam_lantern_gourd barnacle_amphora tallow_pitch_jar rime_glazed_ewer embalmer_canopic_jar singing_calcite_cluster amber_resin_nodule instrument_flesh_ready instrument_flesh_spent sanguine_blister cracked_slag_crucible charged_fulgurite_reed chime_porcelain_vessel debris_clay debris_glass debris_rime ossuary_bone_stack`.split(' ');
const magic=['guide_wayside_stone','concealed_font_shard_void_ready_obsidian',...['ley','void','aether'].flatMap(f=>['ready','spent','shattered'].map(s=>'font_shard_'+f+'_'+s)),...['amethyst','rime','topaz'].flatMap(f=>['sealed','open'].map(s=>'geode_heart_'+f+'_'+s))];
const ids=new Set([...inns,...trials,...finds,...magic,'kennel_hut','feeding_trough']);
function paint(c,k,t=0,d={}){
 if(!ids.has(k))return false;
 d=d||{};
 if(k==='kennel_hut'||k==='feeding_trough'){
  const roll=d.roll??(d.pos?Keeper.kennelRoll(d.pos.x,d.pos.y):0);
  Keeper.keeperPiece(c,d.zone||'farmland',k==='feeding_trough',roll,t);return true
 }
 return Lapidary.paint(c,k,t,d,({P,n,shingles,lantern,beam,pin,base,bind,post,stone,pair,ink,shade,oak,honey,rope,cream,iron,dark,wood,metal,green,tile,fire,granite,ivory,gold,bone,steel,pine,moss,jade,coal,local,leaf,tufts,boulder,foot,crystal,bones,timber})=>{
 const {shape,at,grad,oval,wash,box,line,arc,dot,lance,flake,alpha}=P,{tone}=Wild;
 const pale='#f5eacf',umber='#70432e',blue='#55999f',cold='#c6effe',snow='#e3f4f7',sage='#849255',wine='#943e38';
 const phase=sin(t*3),rot=d.rot??(t*1.15-.24);
 function spin(count,r,fn){for(let i=0;i<count;i++)at(0,0,i*T/count+r,()=>fn(i))}
 function light(x,y,z){
  local(x,y,0,z,()=>{
   wash(0,-5,22,23,'#ff9b324d');
   shape([-4,0,-3,-6,2*sin(6*t+x),-12+phase,4,-5,3,0,0,3],grad(0,-12,0,1,'#fc602a','#ffcf48','#fff2cb'));
   dot(0,-1,1.9,pale)
  })
 }
 function kit(x,y,w,h,f=oak){
  const count=Math.max(2,Math.round(h/7)),dy=h/count;
  box(x-w/2,y-h/2+2,w,h+3,umber,ink,.89);
  for(let i=0;i<count;i++){
   const Y=y-h/2+dy*(i+.5);
   beam(x-w/2,Y,x+w/2,Y,dy,tone(f,n()*.13-.06))
  }
  for(const s of [-1,1])beam(x+s*(w/2-2),y-h/2,x+s*(w/2-2),y+h/2,3,wood)
 }
 function porcelain(x,y,r,f=ivory){
  oval(x,y+1,r,r*.74,ink);oval(x,y,r,r*.73,f,dark,.61);oval(x,y,r*.7,r*.48,null,metal,.64)
 }
 function candle(x,y,r){
  local(x,y,0,r,()=>{
   oval(0,5,6,4,metal,ink,.8);oval(0,4,5,3,honey);
   box(-3,-5,6,9,grad(-3,0,3,0,cream,pale,'#bd9764'),wood,.68);oval(0,-5,3,1.6,pale);
   light(0,-6,.68)
  })
 }
 function rooms(){
  const ghost=/banquet|grandfather|manor|attic/.test(k);
  const stain=ghost?'#75402e':'#a36a3a';
  if(k==='rug'){
   for(const s of [-1,1])for(let i=-7;i<=7;i++)line(rope,1.52,s*41,i*3.8,s*(46+n()*4),i*3.8-1);
   box(-43,-30,86,60,'#924233',dark,.9);box(-40,-27,80,54,'#6e4041',rope,1.5);box(-35,-22,70,44,'#ae503b',gold,.8);
   for(const s of [-1,1])for(let j=-6;j<=6;j++)dot(j*5.6,s*24,1,cream);
   for(let j=0;j<3;j++)local(j*23-23,0,0,j===1?1:.6,()=>{
    shape([-19,0,0,-18,19,0,0,18],'#416165',cream,1.2);
    shape([-10,0,0,-10,10,0,0,10],'#863c37',honey,1.3);
    dot(0,0,2,cream)
   });return
  }
  base(0,9,39,21,stain);
  if(k==='tavern_table'||k==='banquet_table'||k==='bar_counter'){
   const bar=k==='bar_counter',w=ghost?60:bar?55:44,h=ghost?26:bar?21:29;
   for(const s of [-1,1])beam(s*(w-6),h-8,s*(w-6),h+6,6,wood);
   kit(0,0,2*w,2*h,stain);
   if(ghost){
    box(-w,-11,w*2,22,'#883337',dark,.69);
    for(const s of [-1,1]){
     line(gold,.95,-w,s*9,w,s*9);
     for(let i=-1;i<=1;i++){porcelain(i*33,s*17,7);line(metal,1.32,i*33+10,s*13,i*33+10,s*20)}
     candle(50*s,-13,1.08)
    }
    porcelain(0,1,13,metal);oval(1,0,10,5,'#a95727',ink,.8);beam(7,0,15,-3,2.4,bone);
    for(let i=0;i<3;i++)dot(-27+i*5,0,2.6,i%2?wine:green,dark,.64)
   }else if(bar){
    beam(-56,16,56,16,5.5,wood);beam(-54,21,54,21,2,metal);
    for(const x of [-47,-16,16,47])pin(x,16,1.54);
    const panel=d.counter??-1;
    if(panel<0||panel%3===0){
    kit(-33,-3,27,17,wood);
    for(const x of [-40,-32,-24]){oval(x,-2,3.8,3,rope,dark,.76);oval(x,-3,2.8,2,coal)}
    }
    if(panel<0||panel===4){
    box(21,-10,17,16,ivory,dark,.92);for(let i=0;i<3;i++)line(wood,.63,24,-7+i*3,34,-7+i*3);
    beam(35,4,43,-7,1.7,coal);candle(6,0,.91)
    }else if(panel===1){candle(0,-2,1.15);porcelain(26,-1,8,metal)}
    else if(panel===2){for(let i=0;i<3;i++){const x=i*19-29;beam(x,4,x,-8,9,i%2?wine:pine);beam(x,-12,x,-8,5,pine)}}
   }else{
    if(d.meal===1){porcelain(7,-5,14,metal);oval(7,-5,10,6,wine);porcelain(-22,10,7);pin(-21,10,3,gold);return}
    if(d.meal===2){for(const x of [-24,24])porcelain(x,0,11);candle(0,-5,.96);return}
    porcelain(-13,0,15);oval(-13,0,11,7,honey,wood,1,-.32);
    for(let i=0;i<3;i++)line(cream,1.43,-21+i*5,3-i,-17+i*5,-4-i);
    for(const x of [-29,24]){porcelain(x,13,6,rope);oval(x,13,4,3,wood)}
    beam(17,0,17,-17,10,pine);beam(17,-19,17,-24,5,pine);bind(17,-21,6)
   }
  }else if(k==='chair'||k==='stool'){
   const chair=k==='chair';for(const s of [-1,1]){
    beam(16*s,9,23*s,25,8,wood);beam(17*s,-7,22*s,-19,7,wood)
   }
   beam(-19,19,19,19,4);kit(0,0,52,31);
   if(chair){
    box(-18,-12,36,23,'#884238',dark,.76);line(honey,.91,-15,9,15,9);
    for(const x of [-22,-10,0,10,22])beam(x,-14,x,-37,6);
    beam(-26,-33,26,-33,8,wood);pin(0,-33,2)
   }else for(const x of [-20,20])pin(x,0,1.96)
  }else if(k==='hearth'){
   for(let j=-2;j<=2;j++)stone(j*17,26,17,11,granite);
   box(-36,-32,72,46,'#372028',ink);
   for(let i=0;i<7;i++)stone((i-3)*10,-19+n(),10,13,'#98563d');
   for(const s of [-1,1])for(let i=0;i<4;i++)stone(34*s,15-i*11,i%2?16:19,11,'#8d8073');
   for(let i=0;i<4;i++)beam(-22+i,12-i*3,18+i,5+i*2,5,i%2?dark:wood);
   wash(0,0,46,43,'#e462269c');
   for(let j=-2;j<=2;j++)light(j*6,6,1.18+(2-Math.abs(j))*.69);
   beam(-26,14,26,14,2.8,iron);
   for(const x of [-23,-13,13,23])beam(x,16,x,6,2,iron);
   beam(-46,-25,46,-25,9,wood);candle(-29,-30,.97);
   porcelain(27,-31,6,metal);tufts(28,-32,.56)
  }else if(k==='shelf'){
   kit(0,-3,83,61,wood);
   for(let j=0;j<3;j++){
    const y=24-j*20;
    box(-37,y-18,74,18,coal);
    let x=-35;
    for(let i=0;i<10&&x<32;i++){
     const w=4+n()*4,h=10+n()*6,col=[wine,'#567572','#af773a','#3e535c','#8a553c'][Math.floor(n()*5)];
     at(x,y-2,i===4?-.19:0,()=>{
      box(0,-h,w,h,col,ink,.72);line(cream,.65,1,-h+2,w-1,-h+2);line(honey,.78,1,-3,w-1,-3)
     });x+=w+.8
    }
    beam(-42,y,42,y,4.3)
   }
   beam(-44,-36,44,-36,6,wood);for(const x of [-37,37])pin(x,-36,1.6)
  }else if(k==='bed'){
   kit(0,0,60,79,wood);
   box(-24,-36,48,68,ivory,ink,.91);
   for(const x of [-11,11]){oval(x,-25,10.8,7,cream,metal,.85);oval(x-1,-26,9.7,5,pale)}
   box(-26,-15,52,47,grad(-26,0,26,0,'#284947','#478180','#6da7a1','#467574','#2c5259'),ink,.88);
   for(const y of [-11,22,25])line(honey,1.5,-25,y,25,y);
   for(const x of [-17,-5,7,19])line('#23344669',.87,x,-5,x+1,11,x,21);
   for(const y of [-39,35]){beam(-30,y,30,y,6);for(const x of [-26,26])pin(x,y,2.18)}
  }else if(k==='linen_chest'||k==='dresser'||k==='washstand'){
   const chest=k==='linen_chest',washbasin=k==='washstand';
   kit(0,1,73,39);beam(-36,18,36,18,4,wood);
   if(chest){
    kit(0,-26,72,16,wood);box(-31,-15,62,26,coal,dark,.76);
    for(let i=0;i<4;i++){
     const x=-27+i*14;box(x,-13+n()*4,14,19,i%2?bone:pale,metal,.84);line(blue,1.34,x,1,x+13,1)
    }
    box(6,0,15,25,ivory,wood,.6);line(wine,2,6,21,21,21);pin(-7,13,2.87)
   }else if(washbasin){
    porcelain(-8,-2,18);oval(-8,-3,14,8,blue);arc(-17,-2,-7,2,1,-5,cold,1.19);
    const u=(t*.83+.55)%1;
    if(u<.72)alpha(1-u/.72,()=>oval(-4,-4,1+11*u,1+6*u,null,cold,1.15));
    else oval(-4,-19+15*(u-.72)/.28,1.38,2,cold,blue,.6);
    oval(26,-9,6,6,null,wood,3.6);oval(26,-9,6,6,null,ivory,2.2);
    shape([-5,-21,17,-19,27,-13,25,-3,16,2,11,-1,11,-13,-2,-17],grad(9,-21,24,-4,pale,ivory,metal),wood,.86);
    oval(18,-16,6,4,blue,cream,1.2)
   }else{
    for(const x of [-17,17]){box(x-14,-2,28,14,oak,wood,.96);pin(x,5,2.2)}
    beam(-38,-5,38,-5,6);box(-22,-24,20,14,blue,wood,.8);line(cream,.9,-22,-12,-2,-12);candle(19,-14,.93)
   }
  }else if(k==='grandfather_clock'){
   kit(0,-4,34,72,wood);beam(-21,31,21,31,7);
   box(-10,-8,20,32,coal,honey,1);
   const x=sin(t*3.14)*6;
   line(gold,1.84,0,-5,x,15);pin(x,15,5,gold);
   oval(0,-26,22,22,wood,ink,1.06);dot(0,-26,17,ivory,gold,1.3);
   for(let i=0;i<12;i++)dot(cos(i*PI/6)*14,-26+sin(i*PI/6)*14,1,dark);
   line(ink,1.63,-6,-32,0,-26,6,-36);pin(0,-26,1.7)
  }else if(k==='coat_rack'){
   for(const x of [-25,0,25])beam(0,12,x,28-Math.abs(x)*.34,6);
   post(0,19,57,4);beam(-21,-26,21,-26,5);
   for(const x of [-16,16]){
    const f=x<0?wine:blue;pin(x,-27,3);
    shape([x-2,-24,x-9,-15,x-11,8,x-3,16,x+9,12,x+6,-10,x+3,-24],grad(x-9,0,x+8,0,tone(f,-.33),f,tone(f,.23)),ink,.94);
    line(tone(f,.47),.97,x-2,-19,x-4,6,x,12)
   }
  }else if(k==='candle_stand'){
   porcelain(0,19,18,metal);beam(0,16,0,-9,6,gold);beam(-16,-6,16,-6,4,metal);
   for(const x of [-16,0,16]){const y=x?-10:-23;beam(x,-6,x,y,3,gold);candle(x,y,1.77)}
  }else stairs()
 }
 function stairs(){
  const loft=k==='attic_stair',city=k==='city_stair',manor=k==='manor_stair',w=loft?22:manor?38:33;
  const col=city?'#7b8475':manor?'#78402e':oak;
  box(-w,-31,2*w,62,'#1e1822',ink,1.5);
  for(let j=0;j<8;j++){
   const y=25-j*7;
   beam(-w+4,y,w-4,y,5.7,tone(col,.12-j*.098));
   if(manor){box(-15,y-3,30,6,tone(wine,-j*.07));for(const x of [-13,13])line(rope,1,x,y-3,x,y+3)}
  }
  for(const s of [-1,1]){
   if(city)for(let i=0;i<6;i++)stone(s*w,27-i*10,10,10,'#727b6a');
   else beam(s*w,-32,s*w,29,7,wood);
   for(const y of [-29,24])pin(s*w,y,3.5,metal)
  }
  if(city){wash(0,20,30,12,'#57958c60');tufts(-32,19,.54)}
  beam(-w,32,w,32,5,col)
 }

 function smoke(x,y,f){
  for(let i=0;i<5;i++){
   const u=(i*.2+t*.41)%1;alpha(1-u,()=>wash(x+sin(5*u+t)*11*u,y-u*40,8+15*u,11+13*u,f))
  }
 }
 function terrain(){
  if(k==='geyser'){
   if(!d.pos){c.translate(0,12);c.scale(.89,.89)}
   wash(0,3,67,48,'#27748e92');oval(0,2,37,23,'#367688');
   for(let j=0;j<20;j++){
    const a=j*T/20;const x=cos(a)*38,y=sin(a)*22;
    boulder(x,y,6+n()*7,'#889699',a*.36);
    if(j%3!==0)oval(x-2,y-3,4+n()*6,2+n()*2,snow,undefined,0,a*.47)
   }
   oval(0,1,31,17,grad(0,-17,2,17,'#1d455a','#36a0ac','#9ce5d1'),'#23556c',.91);
   for(let j=0;j<4;j++){
    const u=(t*.72+j*.25)%1;
    alpha(1-u,()=>oval(0,2,u*30+2,u*15+1,null,cold,1.41))
   }
   for(let j=-4;j<=4;j++){
    const x=j*3.4,s=8-1.4*Math.abs(j),y=-s*(.9+.21*sin(t*8+j*6.7));
    arc(x*.2,4,x*.43,y-9,x,y,cold+'c8',1+n()*1.8);dot(x,y-4,1.1+n(),pale)
   }
   if(!d.pos){
    const w={geysers:{vents:[{pos:{x:0,y:0},cls:'geyser',period:26,phase:0,band:0,gate:new Map()}],bands:[]},time:22+t%6,geyserMode:'solo'};
    Chimes.drawGeyserBroil(c,w,-102,-68,204,136);
    c.save();c.scale(1,.48);Chimes.drawGeyserColumns(c,w,-102,-68,204,136);c.restore()
   }else smoke(0,-12,'#e6f8ffe3')
  }else if(k==='snowman'){
   wash(0,10,48,34,'#5081a180');
   for(let j=0;j<14;j++)oval(n()*49-25,n()*19+9,n()*7+2,3,snow+'bd');
   for(const s of [-1,1]){beam(s*9,0,s*36,-17,3,umber);beam(s*27,-11,s*28,-23,2.4,wood)}
   for(const [x,y,r] of [[0,10,25],[-2,-5,21],[-3,-21,16]]){
    oval(x,y,r,r*.82,grad(x-5,y-r*.7,x+6,y+r,pale,snow,'#b0d1e3','#7091a7'),'#617e90',1);
    for(let j=0;j<12;j++)flake(x+n()*r-r/2,y+n()*r-r/2,n()*2,1,'#7998af77',n)
   }
   beam(-16,-9,10,-7,5,wine);beam(9,-7,19,12,6,wine);bind(18,9,7);
   for(const x of [-9,3])dot(x,-21,1.98,coal);
   for(const y of [-1,7,16])pin(-3,y,2.12,ink);
   shape([-6,-17,-2,-20,9,-14,-3,-14],'#df7536',umber,.72);
   at(-5,-33,-.2,()=>{oval(0,0,21,5,iron,ink,.87);box(-13,-11,26,12,iron,ink,.87);beam(-12,-4,12,-4,3,wine);oval(0,-11,13,6,iron,ink,.87);oval(-4,-13,10,4,snow)})
  }else if(k==='charcoal_mound'){
   foot(43,14,coal);oval(0,0,40,29,'#412e2a',ink,1);
   for(let i=0;i<19;i++){const a=T*i/19;beam(cos(a)*37,sin(a)*26,cos(a)*26,sin(a)*16-5,6.3,i%2?wood:coal)}
   for(let j=0;j<3;j++)oval(0,-3-j*7,36-6*j,22-j*3,grad(-22,-20,19,18,'#8a7259','#57463a','#302831'),ink,.89);
   for(let i=0;i<50;i++)flake(n()*42-21,n()*21-25,1+n()*5,1.6,i%3?ink+'8e':honey+'40',n);
   for(let i=-2;i<=2;i++){const x=i*11,y=7-i*i*2;oval(x,y,3.4,2.7,coal);oval(x,y,2,1.4,fire);wash(x,y,8,8,'#ff6e3683')}
   oval(0,-22,11,6,iron,dark,.8);oval(0,-22,8,4,ink);smoke(0,-23,'#d2bfa9b8')
  }else if(k==='chimney_stack'){
   foot(27,13,'#915d45');
   for(let j=0;j<7;j++)for(let i=-1;i<=1;i++)stone(14*i,16-j*8,14,8.5,(i+j)%2?'#af6b45':'#8d5741');
   stone(0,-33,51,9,granite);box(-16,-41,32,7,coal,ink,.87);smoke(1,-39,'#b7aba694')
  }else if(k==='smuggler_cache'){
   base(0,9,42,27);
   for(const [x,y,a,z] of [[-13,-12,-.32,1.24],[18,-11,.23,.98],[9,14,-.18,.88]])local(x,y,a,z,()=>{
    kit(0,0,39,28);beam(-15,-12,15,12,3.4,wood);for(const j of [-12,12]){beam(j,-14,j,15,3,metal);pin(j,-11)}
    bind(2,1,9)
   });
   for(let i=0;i<10;i++)pin(-18+n()*13,13+n()*8,1.38,gold)
  }else if(k==='sewer_grate'){
   base(0,4,41,28,granite);oval(0,1,38,31,'#1b2627',ink,.84);
   for(let j=0;j<4;j++)arc(-25,6+j*4,0,3+phase+j*4,25,8+j*4,j%2?'#547c69':'#395b50',2.3)
   for(let i=-4;i<=4;i++){const h=Math.sqrt(1-(i/5)**2)*27;beam(i*6,-h,i*6,h,4,iron)}
   for(let j=0;j<14;j++){const a=T*j/14;at(36*cos(a),28*sin(a),a+PI/2,()=>stone(0,4,15,8,'#737368'))}
   for(let i=0;i<9;i++){const x=n()*36-19;flake(x,22+n()*6,5,2,'#69782b99',n)}
   wash(4,20,29,9,'#57988163');arc(-12,24,0,26+phase,19,23,'#7fa678',1)
  }else if(k==='ruin_boulder'){
   foot();for(const [x,y,r] of [[15,-7,20],[-16,-5,25],[9,10,15],[-25,12,10]])boulder(x,y,r,'#868164',n()-.4);
   tufts(23,9,.78);tufts(-23,-18,.77)
  }
 }
 function portals(){
  const oss=k.includes('ossuary')||d.zone==='ossuary',kiln=k.includes('kiln')||d.zone==='cinderlands';
  const sump=k.includes('sump')||d.zone==='marsh',dog=k.includes('kennel')||d.zone==='downs';
  const royal=k==='sepulcher_gate'||d.zone==='sepulcher_sands',sand=royal||k==='vault_gate'||d.zone==='desert';
  const vine=k==='ruin_gate',lych=k==='lych_gate',steps=k==='gate_stair';
  const f=sand?'#c49763':kiln?'#79473d':dog?'#72402e':sump?'#637568':vine?'#888663':'#837473';
  const trim=sand?gold:kiln?'#ca733c':sump?'#8d9860':steel;
  const B=Craft.atelier(c,'crypt',P,ink,wood,cream,metal);
  foot(steps?38:52,22,f);
  if(steps){
   for(let i=0;i<8;i++){
    const w=d.pos?51+i*.8:29+i*1.54,y=i*10-(d.pos?48:36);
    if(sump){
     const a=29+i*1.9;
     wash(0,y,a*1.6,24,'#43695680');
     arc(-a,y,0,y+7+phase,a,y,i%2?'#9cd2ad90':'#55907993',1.7);
     pair(()=>boulder(a+4,y,5+n()*7,f,n()*.32));continue
    }
    alpha(i===7?.45:i===6?.73:1,()=>{
     if(dog)beam(-w,y,w,y,8,wood);
     else for(let j=0;j<3;j++)stone((j-1)*w*.67,y,w*.67,9,tone(f,.14-(7-i)*.064+n()*.1));
     for(const s of [-1,1]){boulder(w*s,y,4+n()*3,f);if(kiln&&i%3===0)dot(w*s,y,1.6,fire);if(oss&&i%2===0)B.shaft(w*s,y,15,1.9,.67);if(sand)for(let j=0;j<9;j++)flake(s*(w-j*2),y+n()*10,6,2,'#e5b5758a',n)}
    })
   }return
  }
  if(lych){
   for(const x of [-27,27]){stone(x,26,19,13,granite);post(x,16,41,5);beam(x,-4,x*.42,-19,5);lantern(x*.61,1)}
   shingles(-43,-40,86,26,4,'#615861');beam(-45,-13,45,-13,5,wood);
   for(let i=-2;i<=2;i++)stone(i*17,-41,17,5,granite);
   B.skull(0,-15,6);tufts(-34,21,.8);return
  }
  const arch=oss||kiln||sump;
  if(arch){
   c.beginPath();c.moveTo(-32,28);c.lineTo(-32,-6);c.arc(0,-6,32,PI,T);c.lineTo(32,28);c.closePath();c.fillStyle=coal;c.fill()
  }else box(-34,-36,68,62,coal);
  box(-27,-23,54,58,grad(0,-23,0,35,ink,'#201d24',sump?'#4a8270':kiln?'#ac542d':'#857261'));
  for(let i=0;i<7;i++){
   const y=i*6+2;
   alpha(i===6?.36:i===5?.72:1,()=>{
    if(sump){arc(-20,y,2,y+6+phase,19,y,'#88a479a4',1.17);return}
    for(let j=0;j<2;j++)stone((j-.5)*(21+i*1.5),y,21+i*1.5,5.9,tone(f,i*.08-.45))
   })
  }
  for(const s of [-1,1]){
   const x=s*36;
   for(let i=0;i<6;i++)stone(x,23-i*9,18+(5-i)*1.05,9.5,tone(f,n()*.19-.15));
   stone(x,27,28,9,f);stone(x,-18,24,7,f);
   for(let j=0;j<7;j++)boulder(s*(40+n()*16),6+n()*25,3+n()*6,f,n()-.5);
   if(kiln){
    for(const y of [14,-8])beam(x-10,y,x+10,y,3,iron);
    for(let j=0;j<4;j++)boulder(x+n()*9-4,19,6,coal);
    light(x,14,1.71);line('#f88f45',1.16,x,17,x+3,23,x-1,26)
   }else if(sump||vine){
    for(let j=0;j<4;j++)arc(s*(28+j*4),-26,s*(24+n()*18),8,s*(38+n()*13),24,pine,2.36);
    tufts(x,21,.9);tufts(x+s*9,11,.62)
   }else if(oss){
    for(let j=0;j<3;j++){B.shaft(x-10,18+n()*6,20,n()-.5,.82);B.skull(x-3+s*j*3,17-11*j,6.5-j*.25,s*.24)}
   }else if(dog){
    beam(s*41,-19,s*46,23,6.5,wood);beam(s*24,-16,s*29,19,5,wood);bind(x,4,17);
    oval(x,-6,5,7,null,rope,1.48);pin(x,-13)
   }else if(sand){
    box(x-5,-15,10,32,royal?'#40696a':'#a56a42',dark,.74);
    line(honey,1,x,-11,x,12);for(let j=0;j<4;j++)pin(x,-10+7*j,1.55);
    light(x,17,.83);wash(x,26,26,13,'#deaf6d89')
   }
  }
  if(arch){
   for(let j=-6;j<=6;j++)at(0,-7,j*.223,()=>{
    const z=36+n()*2;
    shape([-5,-z-9,5,-z-9,3,-z+6,-3,-z+6],grad(-4,-z-8,4,-z+6,tone(f,.3),f,tone(f,-.3)),ink,.89);
    line(tone(f,.52),.82,-4,-z-7,3,-z-7)
   });
   if(oss){
    for(const s of [-1,1])for(let j=0;j<4;j++){
     arc(s*33,-18+j*8,s*23,-10+j*7,s*17,1+j*7,ink,4.4);
     arc(s*33,-18+j*8,s*23,-10+j*7,s*17,1+j*7,bone,2.7)
    }
    B.skull(0,-40,13);for(const x of [-16,16])B.skull(x,-36,6.7)
   }else if(kiln){
    stone(0,-35,17,17,iron);light(0,-35,1.36);
    for(const x of [-16,16])pin(x,-38,2.4)
   }else{
    for(let i=-2;i<=2;i++)beam(i*8,-36,i*8,-26+n()*12,3,iron);
    wash(0,23,47,20,'#619f708a')
   }
  }else if(dog){
   for(const s of [-1,1]){beam(0,-51,s*45,-25,13,wood);beam(0,-56,s*47,-29,4,metal);
    for(let j=0;j<3;j++){const x=s*(10+j*7);shape([x-3,-35+j*4,x+3,-35+j*4,x,-24+j*5],bone,ink,.69)}}
   B.skull(0,-41,10)
  }else{
   for(let i=-2;i<=2;i++)stone(i*18,-23,18,16,f);
   stone(0,-38,96,7,f);stone(0,-27,89,5,f);
   if(vine){for(let i=0;i<7;i++)tufts(i*12-35,-40+n()*8,.7);tufts(-26,18,.8)}
   else if(royal){for(const s of [-1,1])for(let i=0;i<5;i++)beam(s*(10+5*i),-28,s*(17+5*i),-37,3,blue);pin(0,-33,8,gold)}
   else{stone(0,-21,14,20,'#b07842');pin(0,-32,3)}
  }
 }
 function machines(){
  const scene=!!d.pos,bronze='#9e623a',slate='#64606a',edge='#ebdec2',frost='#78beda',steelBand=grad(0,-16,0,13,edge,steel,slate);
  function socket(r=12){
   dot(0,0,r+2,coal,ink,.86);dot(0,0,r,grad(-r,-r,r,r,cream,bronze,umber),ink,.94);
   spin(6,0,()=>pin(r*.78,0,1.15,iron));pin(0,0,r*.56,steel)
  }
  if(k==='titan_ice'){
   const w=scene?43:111;
   base(0,10,w,23,frost);
   for(let j=0;j<2;j++)for(let i=-w+7;i<w;i+=11+n()*9){
    const a=(n()-.5)*.69+i/w*.24;
    crystal(i,7+j*13,23+30*n()-j*13,6+7*n(),a,j?cold:frost)
   }
   for(let i=0;i<19;i++)boulder((n()-.5)*w*2,18+n()*7,n()*5+1,cold,n());
   wash(0,6,w,16,'#9eecff55')
  }else if(k==='roost_mast'){
   foot(21,29);beam(-4,29,1,-44,5,oak);beam(-20,-36,22,-36,3,oak);pin(1,-43,3);
   for(let i=0;i<13;i++){
    const xy=j=>[j*3-17+sin(t*3+j*.73)*1.7,-35+cos(j*.8+t*4)],a=xy(i),b=xy(i+1);
    const v=j=>[j*3-13+sin(t*4+j*.5)*4,7-Math.abs(6-j)*2+(j%4===0?4:0)];
    shape([...a,...b,...v(i+1),...v(i)],tone(wine,sin(i*.94+t*4)*.11),wine,.7)
   }
   for(let j=0;j<4;j++)line(honey,1.3,-14+10*j,-38,-14+10*j,-32);
   line(gold,2,0,-29,10,-20,2,-8,-7,-20,0,-29);pin(1,-20,3);
   for(let i=0;i<4;i++)line(rope,1.7,-6,14+i*2,0,13+i*2)
  }else if(['ruin_plate','ruin_plate_hidden','ruin_floor_gap'].includes(k)){
   if(k==='ruin_plate_hidden')c.globalAlpha*=.52;
   const hidden=k.endsWith('hidden'),gap=k.endsWith('gap'),a=hidden?'#817b71':bronze;
   base(0,3,39,33,granite);
   const rim=[-34,-24,-25,-30,26,-30,34,-21,33,24,24,29,-29,29,-34,23];
   shape(rim,grad(0,-28,0,28,slate,'#191420',coal),ink,1.2);
   for(let i=0;i<17;i++){const j=i*T/17;boulder(cos(j)*34,sin(j)*29,3+n()*5,granite,n())}
   if(gap){
    shape([-30,8,-23,-22,-6,-27,21,-23,29,-7,25,19,-6,24,-22,16],'#14111d');
    for(let j=0;j<9;j++){const x=-28+6*j;boulder(x,22+n()*4,5+n()*3,slate,n())}
    beam(-32,-11,-16,-8,6,oak);beam(18,5,31,8,7,oak)
   }else{
    local(0,(scene?0:max(0,-cos(t*T/4))*4)-2,0,.86,()=>{
     shape(rim,grad(0,-28,0,28,tone(a,.2),a,tone(a,-.28)),ink,.95);
     line(edge,1,-33,-21,-25,-29,25,-29,31,-23);
     if(hidden){line(coal,1,-29,8,-13,4,0,-12,12,-13,19,-30);line(cream,.62,-29,9,-12,5,1,-11);for(let j=0;j<43;j++)flake(n()*55-28,n()*48-24,2,1,'#18141c37',n)}
     else{pair(()=>{for(const j of [-21,21])pin(25,j,2.7,steel)});spin(4,PI/4,()=>{line(umber,3,16,-12,16,12);line(gold,1.26,15,-12,15,12)});socket(11)}
    })
   }
  }else if(k==='ruin_tripwire'){
   const anchored=scene&&!d.study,x=anchored?0:-71,v=anchored?45:71;
   for(let j of anchored?[x]:[x,v]){boulder(j,0,11,slate);pin(j,-2,6,bronze);pin(j,-2,3,iron)}
   line(coal,2,x,-1,v,-1);line('#d68d55',.94,x,-2,v,-2);
   let u=x+(v-x)*(t%2)/2;wash(u,-2,10,6,'#ffc979b4');line(cream,1.1,u-3,-2,u+3,-2)
  }else if(k==='ruin_dart'){
   at(scene?0:(t*64+160)%320-160,0,0,()=>{
    beam(-18,0,14,0,3,oak);shape([8,-5,23,0,8,5,12,0],steelBand,ink,.82);
    line(cream,.87,9,-5,22,0);for(let j of [-1,1])shape([-18,0,-24,j*6,-15,j*6,-9,0],wine,ink,.65)
   })
  }else if(k==='dart_maw'){
   foot(33,13);boulder(0,0,34,slate);pair(()=>{stone(26,12,10,25,granite);pin(26,1,3.5,bronze)});
   oval(0,-4,22,13,coal,bronze,3);oval(0,-4,17,8,'#b9c577',ink,1);
   const blink=Math.pow(max(0,-cos(T*t/3)),8),u=(d.gaze??sin(t*1.8))*7;
   oval(u,-4,4,8,coal);pin(u-1,-6,1.65,cream);
   if(blink>0)pair(()=>{for(const s of [-1,1])arc(0,-4+s*(11-blink*9),10,-4+s*(10-blink*7),19,-4,bronze,2+blink*4)});
   beam(-18,14,18,14,8,bronze);line(ink,4+6*blink,-12,14,13,14);line(steel,1,-13,17+3*blink,13,17+3*blink)
  }else if(k==='rime_bumper'){
   base(0,4,41,30,frost);spin(11,0,()=>crystal(0,-14,16+n()*8,6,.08,frost));
   dot(0,0,26,steelBand,ink,1);dot(0,0,22,slate,cold,1);socket(16);
   alpha(.39+.36*phase,()=>dot(0,0,21+phase*2,null,cold,2.2));wash(0,0,25,24,'#8ae6fe66')
  }else if(k==='shear_disc'||k==='ruin_sawblade'){
   const saw=k==='ruin_sawblade';
   oval(3,5,37,36,'#150f2060');
   at(0,0,scene?rot:(saw?3.7:-2.6)*t,()=>{
    spin(saw?18:11,0,()=>{
     const a=saw?[22,-9,42,-10,33,-3,32,3,19,6]:[15,-6,24,-14,35,-12,41,-4,32,-6,23,7,15,6];
     shape(a,grad(23,-11,35,4,edge,saw?'#ba9464':'#93b9bd',slate),ink,.83);
     line(snow,1,...a.slice(0,6))
    });
    dot(0,0,saw?28:22,steelBand,ink,.98);
    spin(6,0,()=>{dot(16,0,3.8,coal,edge,.62);if(saw)pin(22,6,1.55,bronze)});socket(10)
   })
  }else{
   const [w,h]=({rime_flail:[56,9],ruin_fanblade:[62,10],ruin_greatblade:[96,14],ruin_sweeparm:[70,9],ruin_scythe:[28,8]})[k],great=k==='ruin_greatblade',hook=k==='ruin_scythe';
   local(0,0,scene?rot:rot*(great?.68:hook?1.7:1),scene?1:min(1.32,59/Math.hypot(w,h)),()=>{
    spin(2,0,()=>{
     if(k==='rime_flail'){
      for(let i=7;i<w-5;i+=7){oval(i,0,6,i%2?2:4,null,ink,4);oval(i,-.5,6,i%2?2:4,null,steel,2.4)}
      at(w-5,0,0,()=>{spin(6,0,()=>crystal(0,-5,9,4,.1,frost));pin(0,0,9,steel);pin(0,0,5,cold)})
     }else if(k==='ruin_sweeparm'){
      beam(0,0,w,0,14,oak);
      for(let i=17;i<=w;i+=12){beam(i,-7,i,7,4,steel);pin(i,0,1.65,gold)}
      for(let i=24;i<w;i+=12)shape([i-3,6,i,11,i+4,6],steelBand,ink,.68)
     }else{
      const a=hook?[5,-6,w-4,-7,w+3,1,w,13,w-14,29,w-9,10,13,3,5,4]:great?[10,-8,w-18,-12,w,0,w-29,h,10,6]:[8,-5,w-9,-11,w,2,w-6,14,21,6,7,5];
      shape(a,steelBand,ink,1);
      line(snow,1.6,...a.slice(0,6));line('#413741',1.5,10,0,w-10,0);
      beam(10,-9,10,8,5,bronze);pin(10,0,2.6,gold);
      if(!hook)for(let i=17;i<w-17;i+=10)pin(i,0,1.65,bronze)
     }
    });socket(h*.82+2)
   })
  }
 }
 function deposits(){
  const alab=k.startsWith('alabaster'),mud=k.includes('mudbrick'),chipped=k.startsWith('debris_'),f=alab?'#d9c69d':mud?'#ba794c':granite;
  function pile(w,y,count,rock=f){
   for(let i=0;i<count;i++){
    const X=(n()-.5)*2*w,Y=y+i*19/count-8;
    boulder(X,Y,(2+7*n())*(1.22-.4*Math.abs(X/w)),tone(rock,n()*.16-.08),n()*1.6-.8)
   }
  }
  if(k==='hollowed_rot_stump'){
   for(const j of [-1,1])for(let i=0;i<3;i++)arc(j*9,4,j*20,13,j*(41-i*5),i*9-3,wood,5-i);
   timber();tufts(-24,16,.8);tufts(25,-6,.74);
   for(const [x,y,w] of [[18,7,7],[13,13,5],[-23,5,5]]){oval(x,y,w,w*.49,umber,pale,.76);oval(x,y-2,w,w*.49,'#c77237',wood,.73)}
  }else if(k==='ossuary_bone_stack'){
   const B=Craft.atelier(c,'crypt',P,ink,wood,cream,metal);
   base(0,6,40,23,'#736356');
   for(let j=0;j<6;j++){
    const x=n()*9-4,y=j*5-16;
    B.shaft(x-17,y,26+n()*9,n()*.67-.33,.84);B.shaft(x+17,y+1,24,PI+n()*.78-.42,.91)
   }
   B.rib(6,-4,.8,1.25,n);B.skull(-17,-6,10,-.47);B.skull(17,8,9,.27);B.shaft(-14,18,24,-.48,.9);
   B.skull(-2,4,8,.1);B.shaft(-32,9,18,1.1,.84)
  }else if(/jar|amphora|ewer|vessel|gourd/.test(k)){
   const shell=k.startsWith('barnacle'),seed=k.startsWith('gloam'),ice=k.startsWith('rime'),chime=k.startsWith('chime'),lid=k.includes('canopic'),pitch=k.startsWith('tallow'),
    col=shell?'#508c84':seed?'#9c6e39':chime?'#c4deda':lid?'#dda369':ice?'#82b4cd':'#976343',
    band=ice?cold:chime?blue:seed?'#e1b957':lid?'#336571':pitch?coal:ivory,w=pitch?32:chime?27:seed?31:lid?21:23,h=pitch?20:seed?24:29,r=lid?14:seed?8:ice?11:chime?19:14;
   base(0,17,37,14,wood);
   if(chime){pair(()=>{arc(7,18,26,11,27,0,gold,1.8)});}
   if(!seed&&!lid)pair(j=>{
    if(ice&&j<0)return;
    for(const [z,a] of [[8,ink],[6,col],[2,tone(col,.31)]])arc(r-1,-h+1,w+19,-h+1,w-3,4,a,z)
   });
   oval(0,h-5,w*.58,7,tone(col,-.46),ink,.97);
   const bowl=[-r,-h,-w*.67,-h*.72,-w,-h*.37,-w,h*.14,-w*.6,h*.83,0,h*1.02,w*.59,h*.83,w,h*.11,w,-h*.38,w*.7,-h*.72,r,-h];
   shape(bowl,grad(-w,-10,w,7,tone(col,-.26),tone(col,.25),col,tone(col,-.48)),tone(col,-.63),1);
   if(seed){
    for(let i=-2;i<=2;i++){
     arc(i*2,-h,i*22,-5,i*4,h-3,umber,3.1);
     leaf(i*10,-6,i*.2+1.53,16,3.4,'#ffe277')
    }
    wash(0,-2,33,31,'#ffa63364')
   }else{
    for(const [y,a,l] of [[-9,band,3.3],[-5,gold,1.2],[1,band,2],[5,band,1]]){
     arc(-w+1,y,0,y+14,w-1,y,a,l)
    }
    for(let i=-3;i<=3;i++)dot(i*(w-3)/3,4-i*i*.67,1.33,band);
    line(tone(col,.58),1.2,-w*.58,-h*.68,-w*.84,-h*.4,-w*.81,-12)
   }
   oval(0,-h+3,r+2,8,tone(col,-.39),ink,.95);
   oval(0,-h,r+2,8,tone(col,.2),ink,.85);oval(0,-h,r-2,5,coal,tone(col,.53),.97);
   if(lid){
    oval(0,-h-3,16,7,gold,ink,.9);const B=Craft.atelier(c,'crypt',P,ink,wood,cream,metal);B.skull(0,-h-6,10,.05)
   }else if(pitch){oval(0,-h,r-3,4,ink);arc(-4,-h,3,-h+3,1,-h+15,coal,3.5);dot(1,-h+14,2,coal)}
   else if(shell){for(let i=0;i<12;i++){const x=n()*11+8,y=6+n()*13;dot(x,y,1+n()*3,ivory,umber,.54);dot(x+.6,y+.4,1,wood)}}
   else if(ice){for(let i=0;i<6;i++)crystal(n()*19-11,0-h+n()*5,5+n()*9,3,n()-.6,cold);line(pale,1,-9,3,-3,19,6,21)}
   else if(seed){beam(0,-h,6,-h-13,5,wood);leaf(4,-h-7,-2.91,19,6,moss);leaf(5,-h-8,-.2,17,5,green)}
   else{for(let i=-1;i<=1;i++)arc(0,-h+2,8+i*5,-h+7,15+i*5,-h+15,blue,1.3);pin(3,-h+9,2,gold)}
  }else if(chipped&&k!=='debris_rubble'){
   const col=k.endsWith('clay')?'#ba7150':k.endsWith('rime')?cold:'#97c4bd';
   base(0,5,37,21,granite);
   for(let i=0;i<14;i++)local(n()*57-29,n()*32-16,n()*T,.38+n()*.76,()=>{
    shape([-8,0,6,-4,3,5,-3,7],tone(col,-.28),tone(col,-.52),.8);shape([-8,-2,6,-5,3,3,-3,5],col);line(ivory,1,-8,-2,6,-5)
   })
  }else if(k==='amber_resin_nodule'){
   base(0,11,39,16,wood);pile(31,9,13,wood);
   for(const [x,y,r] of [[0,-10,24],[20,5,14],[-22,9,12],[-5,13,14],[18,20,6]]){
    boulder(x,y,r,'#c6611e',-.6,.94);oval(x-2,y-3,r*.81,r*.78,'#ffb31591');
    arc(x-r*.64,y,x-r*.57,y-r*.74,x+r*.15,y-r*.73,'#ffeca4',1.64);dot(x-r*.55,y+r*.16,r*.08,cream)
   }
   at(0,-11,-.6,()=>{for(const x of [-1,1]){oval(x*4,-1,3,6,'#753815a6',null,0,x*.64);line(wood,1,0,-1,x*6,4)}oval(0,1,2.2,6,wood);dot(0,-5,2.1,umber)});
   wash(2,3,37,30,'#ffa61b53')
  }else if(k.includes('flesh')||k==='sanguine_blister'){
   const blood=k==='sanguine_blister',live=!k.endsWith('spent'),scar='#742c3a',skin='#c66152';
   base(0,7,40,24,scar);
   for(let j=0;j<12;j++)at(0,0,j*.523,()=>{const l=27+n()*18;arc(3,1,16,-10,l,0,scar,4);arc(6,0,16,-11,l,-1,skin,1.2)});
   for(const [x,y,r] of [[-16,-7,16],[11,-8,19],[20,10,12],[-6,6,23],[-24,13,9]]){
    const h=r*(live?.9+sin(t*T+x)*.045:.41);
    oval(x,y,r,h,grad(x-r,y-h,x+r,y+h,live?'#f69b82':'#9a6658',live?'#982039':'#674039','#3a1928'),coal,.93);
    arc(x-r*.86,y,x-r*.51,y-h*.95,x+1,y-h*.8,'#ffd5b0a8',1.6);
    for(let i=0;i<3;i++)arc(x+r*.1,y+h*.97,x+r*.8,y+h*.45,x+r*(i*.27-.3),y-h*.64,scar,1.13)
   }
   if(!blood)pair(()=>{
    for(let i=0;i<3;i++){
     const x=15+i*5;
     arc(x,18,30+i*3,4,x-4,-17,umber,4.4);
     arc(x,18,30+i*3,4,x-4,-17,ivory,2.45);
     oval(x-4,-17,2.5,2,bone,umber,.67)
    }
    arc(1,-13,12,-5,8,13,'#f39471a6',1.25)
   });
   if(live)wash(-6,0,30,20,'#ff40264a')
  }else if(k==='cracked_slag_crucible'){
   foot(40,16,iron);pile(32,8,15,iron);
   shape([-30,-13,-21,20,-2,26,22,20,30,-13],grad(-25,0,26,0,steel,'#6c4238',coal),ink,1);
   for(let i=-2;i<=2;i++)beam(i*12,-15,i*8.5,17,4,iron);
   for(let j of [-5,11]){arc(-27+j*.28,j,0,j+19,27-j*.28,j,ink,5);arc(-27+j*.28,j,0,j+19,27-j*.28,j,metal,3)}
   oval(0,-15,32,17,iron,coal,1);oval(0,-16,27,13,'#a9351c',metal,1.3);oval(0,-14,25,10,'#ff6a21');
   for(let i=0;i<18;i++)flake(n()*39-21,n()*12-21,2+n()*6,1+n()*3,i%3===0?iron:'#ffe05f',n);
   line(fire,2,6,-7,8,2,3,8,9,17);pair(()=>{pin(30,-8,5,metal);pin(30,-8,2,coal)});
   wash(0,-15,42,29,'#ff871667');for(let j=-1;j<=1;j++)light(10*j,-16+phase*2,.55+j*.22)
  }else if(k==='charged_fulgurite_reed'||k==='singing_calcite_cluster'){
   const spark=k.startsWith('charged'),rock=spark?'#61545a':'#8599aa',gem=spark?'#70d4dd':'#99d5f4';
   foot(43,8,rock);
   for(let j=0;j<9;j++)at(0,0,j*.7,()=>{const l=24+n()*20;line(tone(rock,-.36),1.55,0,0,23,3,l-6,-2,l+3,1)});
   for(let i=0;i<7;i++)boulder(i*8-25,n()*12-6,7+n()*10,rock,n()-.6);
   if(spark){
    for(let i=-1;i<=1;i++){const x=i*14;beam(x,6,x*1.5,-28+i*8,5,metal);crystal(x*1.5,-20+i*8,13,5,i*.2,gem)}
    line(snow,1.38,-21,-34,-14,-21+phase*6,0,-30,11,-15-phase*6,21,-19)
   }else for(let i=-2;i<=2;i++)crystal(i*8,9+n()*4,53-Math.abs(i)*10+n()*7,7+n()*4,i*.34,i%2?cold:gem);
   pile(33,12,16,rock);wash(0,-8,36,30,'#66eeff44')
  }else if(k==='siege_gabion'){
   foot(36,15);pile(27,-10,24);for(let i=-3;i<=3;i++)beam(i*9,-15,i*8,21,4,wood);
   for(let j=0;j<8;j++)for(let i=-3;i<3;i++){
    const x=i*9,y=j*4-9-i*(i+1)*.75;
    arc(x,y,x+4,y+((j+i)%2?-2:2),x+9,y,(j+i)%2?oak:rope,3.2)
   }
   arc(-28,-16,0,0,28,-16,rope,3);arc(-25,16,0,29,25,16,wood,3)
  }else{
   const broken=/scree|litter|debris/.test(k);
   if(broken){
    wash(0,2,46,27,'#3a232349');base(0,4,36,13,f);
    for(let i=0;i<28;i++){
     const x=(n()-.5)*88,y=(n()-.5)*31+n()*8;
     boulder(x,y,(1+n()*4.7)*(1.06-Math.abs(x)/124),tone(f,n()*.21-.11),n()*2-.72,.62)
    }
    if(k==='shoring_litter')for(let i=0;i<5;i++)at(n()*35-19,n()*22-12,n()*1.7-.87,()=>{beam(-11,0,9,0,4,wood);line(honey,1,-16,-2,-9,0,-15,2)});
    if(mud)for(let i=-1;i<=1;i++)at(i*15,n()*10-4,n()*1.2,()=>stone(0,3,12,6,f));
    return
   }
   base(0,4,43,25,f);
   if(/shoring/.test(k)){
    pile(31,1,17);
    for(let i=0;i<(broken?4:6);i++)at(n()*20-10,i*6-18,n()*1.34-.67,()=>{
     const w=broken?n()*13+6:n()*9+22;beam(-w,0,w,0,7,oak);pin(w-4,0,1.55,metal);
     line(rope,.8,-w,-2,-w-6,-1,-w,0,-w-7,3)
    })
    }else if(k==='masonry_heap'||k==='face_rubble'){
    const fallen=k==='face_rubble';
    for(let j=0;j<(fallen?1:3);j++)for(let i=0;i<4-j;i++){
     at((i-1.5+j*.29)*17,7-j*13,(n()-.48)*(fallen?.7:.22),()=>stone(0,1,17,13,tone(f,n()*.17-.08)))
    }
    pile(34,12,15);stone(20,-2,11,10,f);boulder(-26,9,10,f,.44)
   }else if(mud||k==='alabaster_plinth_wreck'){
    pile(32,4,16);
    if(k==='alabaster_plinth_wreck')at(-5,-4,-.67,()=>{
     stone(0,18,49,11,f);for(let j=-1;j<=1;j++)stone(10*j,6,11,26,tone(f,j*-.08));stone(0,-17,35,6,f)
    });
    else for(let i=0;i<(broken?4:10);i++)at(n()*39-20,i*3-17,n()-.5,()=>stone(0,0,11+n()*16,8+n()*6,tone(f,n()*.2-.1)));
    pile(30,15,9)
   }else{
    const cairn=k==='cairn_tumble',wide=k==='face_rubble';
    pile(34,0,22);if(!broken)for(let i=0;i<7;i++){
     const x=cairn?(i%2?1:-1)*(i*4+1):n()*40-20;
     boulder(x,i*5-17,(wide?13:9)+8*n(),tone(f,n()*.28-.12),n()-.43,cairn?.43:.79)
    }
    pile(31,13,14);if(cairn)for(let j=0;j<3;j++)boulder(-5+j*2,-5-j*7,20-j*4,f,.14-j*.12,.36)
   }
  }
 }
 function glimmer(){
  const u=sin(t*T),wild=k.includes('_ley_'),rift=k.includes('_void_'),rime=k.includes('_rime_'),sun=k.includes('_topaz_'),
   rock=wild?'#697651':rift?'#514360':rime?'#6b8eae':sun?'#b07245':'#675e7c',
   mid=wild?'#72ebb1':rift?'#df82ea':rime?'#9cdeff':sun?'#ffbc40':k.includes('aether')?'#8be3fb':'#ce89ff';
  function spark(x,y,w,f){at(x,y,0,()=>{shape([-w,0,-1,-1,0,-w*1.6,1,-1,w,0,1,1,0,w*1.6,-1,1],f)})}
  if(k==='guide_wayside_stone'){
   const dune=d.zone==='desert',night=d.zone==='gloamwood',stone=dune?'#b88659':night?'#756178':'#797669';
   foot(34,11,stone);boulder(1,7,30,stone,-.06,.66);boulder(-4,-9,26,tone(stone,.08),.12,.72);
   for(let i=0;i<10;i++)boulder(n()*27-10,10+n()*10,3+n()*4,dune?stone:night?'#788e89':green,n(),.54);
   if(!dune){tufts(-26,8,.82);tufts(21,16,.92)}
   at(-7,-12,.18,()=>{spark(0,1,9,coal);spark(-1,-1,6,gold);spark(-1,-2,3+u,cream)});
   wash(-7,-12,14+u,12+u,'#ffe87746')
  }else if(k.startsWith('concealed')){
   foot(39,12,rock);for(let i of [-2,2,1,-1,0]){crystal(i*10,10,54-Math.abs(i)*12,9,i*.32,rock);line('#aa91b7',.7,i*10,8,i*13,-12)}
   for(let i=0;i<9;i++)boulder(n()*54-26,n()*12+8,n()*8+3,rock,n())
  }else if(k.startsWith('font')){
   const spent=d.drain??(k.endsWith('_ready')?0:1),split=d.split??(k.endsWith('_shattered')?1:0),live=1-spent,gem=Wild.mix(mid,rock,spent*.84);
   foot(40,14,rock);
   for(let i=0;i<10;i++)boulder(i*6-27,12+n()*9,5+n()*8,rock,n());
   pair(j=>at(split*13,split*9,split*.86,()=>{
    if(wild){
     for(let i=0;i<3;i++){
      arc(7,13,30+i*4,1,14+i*5,-26+i*8,wood,7-i);
      arc(7,11,30+i*4,-1,14+i*5,-27+i*8,honey,1);
      leaf(17+i*5,-19+i*8,-1.36+i*.44,16-i,5,i%2?green:moss)
     }
    }else if(rift){
     shape([7,13,19,-7,22,-33,33,-17,29,5,16,19],grad(17,-25,30,8,'#9b739e',rock,coal),ink,.88);
     line(tone(rock,.55),1.14,8,13,20,-7,22,-31);line(gem,1.4,14,11,25,-6,22,-9,26,-18)
    }else{
     stone(19,18,23,12,rock);stone(21,6,11,19,rock);
     line(gold,1.8,17,0,25,0,25,-12);pin(21,-13,3,cream)
    }
   }));
   if(split<1)alpha(1-split,()=>{
    if(!wild&&!rift){
     oval(0,-11,30,15,null,'#a86b37',3,-.48);oval(0,-12,30,15,null,cream,.8,-.48);
     crystal(0,11,57,13,0,rock);crystal(0,7,39,6,0,gem);
     arc(-27,2,-8,21,29,-22,gold,2.6);arc(-27,1,-8,20,29,-23,cream,.85);
     pin(-26,2,4,gold);pin(29,-22,3,gold)
    }else if(wild){
     for(let i=-2;i<=2;i++)leaf(0,9,-PI/2+i*.46,36-Math.abs(i)*3,8,i%2?green:gem);
     crystal(0,10,46,9,.08,gem)
    }else{
     at(0,-10+2*u*live,.27,()=>{shape([-9,0,1,-28,10,0,0,21],grad(-10,0,9,0,gem,rock,gem),ink,1);line(gem,1.6,1,-25,-2,-5,4,1,0,18)})
    }
    if(live>0)alpha(live,()=>{wash(0,-12,27+u*4,35,mid+'77');spark(-1,-12,4+u,snow);
     for(let j=0;j<3;j++){
      const a=t*T+j*T/3,x=31*cos(a),y=-8+14*sin(a);
      shape([x-2,y,x,y-4,x+2,y,x,y+3],mid,pale,.56)
     }
     for(let i=0;i<6;i++){let f=(i*.41+t+1)%1;dot(24*sin(i*24+f*.54),8-f*44,1.5*sin(PI*f),mid)}})
   });
   for(let i=0;i<7;i++)crystal(n()*41-20,15+n()*8,5+split*n()*14,3,n()*2-1,gem)
  }else{
   const open=d.open??(k.endsWith('_open')?1:0);
   base(0,6,43,27,rock);
   if(open)oval(0,2,34,22,coal);
   pair(j=>at(open*14,open*3,.23*open,()=>{
    const edges=rime?[0,-32,17,-31,31,-14,34,6,20,28,0,31]:sun?[0,-31,23,-22,36,1,26,23,1,31]:[0,-31,22,-26,36,-6,31,17,16,29,0,32];
    shape([...edges,3,14,-2,5,2,-13],grad(0,-32,0,32,tone(rock,.22),rock,tone(rock,-.46)),ink,1.03);
    boulder(13,-13,17,tone(rock,j<0?.15:.05),-.37,.89);boulder(21,5,sun?15:13,rock,.23);
    boulder(10,16,14,tone(rock,-.17),.27);
    if(sun)for(let i=0;i<3;i++)arc(11,15+i*4,19,16+i*4,28,6+i*4,'#ebae6a',.96);
    for(let i=0;i<8;i++)boulder(n()*23+8,n()*11+16,1+n()*4,rock,n());
    if(open)alpha(open,()=>{for(let i=-2;i<=2;i++)crystal(5,i*8,10,4,-1.22,mid)})
   }));
   if(open<1)alpha(1-open,()=>{
    spin(3,d.angle??-PI/2,()=>{line(ink,3.1,0,0,11,3,17,-2,29,1);line(mid,1.42,0,0,11,3,17,-2,29,1)});
    pin(0,0,7,mid);wash(0,0,22,22,mid+'66');spark(-1,-2,3.2+u,pale)
   });
   if(open>0)alpha(open,()=>{
    for(let j of [-2,2,1,-1,0])crystal(j*6,19,(58-Math.abs(j)*10)*open,(sun?10:7)*open,j*(rime?.54:sun?.26:.38),mid);
    wash(0,-7,35,31,mid+'82');spark(-3,-18,6+u,snow);spark(16,0,3-u,pale)
   })
  }
 }
 if(k.endsWith('_gate')||k==='gate_stair')portals();
 else if(['geyser','snowman','charcoal_mound','chimney_stack','smuggler_cache','sewer_grate','ruin_boulder'].includes(k))terrain();
 else if(inns.includes(k))rooms();
 else if(trials.includes(k))machines();
 else if(finds.includes(k))deposits();
 else glimmer();
 })
}
return {ids,paint}
})();
