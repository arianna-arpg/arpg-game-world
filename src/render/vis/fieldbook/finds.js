import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Edges } from './edges.js';
import { Lapidary } from './lapidary.js';
import { Forge31 } from './forge31.js';
import { Refit } from './refit.js';
import * as Relief from '../worldRelief';
// Scenery is drawn from the same ink, facets and wash tools as the walls.
// Positions are relative to the foot of the object, at ordinary world scale.
export const Finds=function(c,id,x,y,phase,d){
 const old=phase===3&&Refit?.minerals.has(id);
 const {at,wash,box,lance,oval,dot,grad,line,shape,arc,flake}=old?Refit.tools(c):Edges.tools(c);
 const {sin,cos,PI,abs}=Math,T=2*PI,fin=phase===3;
 const {tone,mix,rand,seed}=Wild;
 const n=rand([...id].reduce((a,k)=>a*31+k.charCodeAt(0)|0,8));
 const ink='#191822',stone='#756f64',lit='#c5bda0',gold='#f2bf66',green='#619042',jade='#8bf4da',ice='#c4edff',bark='#673f2c';
 c.save();c.translate(x,y);
 if(fin&&id==='harvest_gloomcap'&&Refit){Relief.gloomcaps(c,Refit.cut(id,d)===1);c.restore();return}
 if(fin&&!old&&(Forge31?.paint(c,id)||Lapidary?.paint(c,id))){c.restore();return}wash(4,7,67,33,'#181420ac');
 if(fin){
  if(['fitted_face','cracked_face','draft_seam','hollow_seam','glitter_field_rock','boulder_cradle','surge_stone','waystone','waystone_lit'].includes(id))
   Patina.foot(c,id.startsWith('waystone')?'waystone':id,id==='fitted_face'?'shell':id==='hollow_seam'?'crypt':'quarry',0,2,41);
  if(['colossus_fist','mazing_stone','burial_mound','rootwild_seedbed_gate','taproot_throat','rootway_gate','tender_idol','mere_court_stone'].includes(id))Patina.foot(c,id,'heath',0,3,42);
  if(id==='merc_bedroll'||id==='shot_stack')Patina.foot(c,id,'yard',0,14,39)
 }
 function scatter(u,v,r,w,col,count){
  for(let i=0;i<count;i++)flake(u+(n()-.5)*r,v+(n()-.5)*w,1+3*n(),.61+1.1*n(),col,n,n()*.6-.3)
 }
 function pebble(x,y,r,h,f=stone,a=0){
  at(x,y,a,()=>{
   const s=n()*.27;
   shape([-r,h*.28,-r*.67,-h*.71,-r*.21,-h,r*.58,-h*(.8-s),r,-h*.08,r*.71,h*.66,0,h,-r*.72,h*.66],tone(f,-.29),ink,Math.min(1.73,r*.18));
   shape([-r*.96,h*.17,-r*.65,-h*.68,-r*.2,-h*.94,r*.55,-h*(.78-s),r*.72,-h*.19,r*.31,h*.2,-r*.35,h*.37],f);
   shape([-r*.77,-h*.32,-r*.58,-h*.68,-r*.2,-h*.92,r*.5,-h*(.73-s),r*.04,-h*.28],tone(f,.32));
   if(fin&&r>10){
    line(tone(f,.57),1.06,-r*.86,-h*.13,-r*.63,-h*.65,-r*.23,-h*.9);
    line(ink+'99',.95,r*.35,h*.16,r*.29,h*.48,r*.4,h*.65);
    scatter(-r*.1,0,r,h*.84,ink+'56',Math.ceil(r/3))
   }
  })
 }
 function twig(x,y,u,v,w,color=bark){
  line(ink,w+2.4,x,y,u,v);line(color,w,x,y,u,v);
  if(fin)line(tone(color,.38),w*.23,x-w*.19,y-w*.19,u-w*.19,v-w*.19)
 }
 function glint(x,y,r,f){
  wash(x,y,r*2,r*2,f+'87');
  shape([x-r,y,x-r*.19,y-r*.15,x,y-r*1.25,x+r*.19,y-r*.15,x+r,y,x+r*.14,y+r*.13,x,y+r,x-r*.14,y+r*.13],f);
  dot(x,y,r*.2,'#fff8db')
 }
 function grass(u,v,w,f=green){
  for(let i=-2;i<=2;i++)lance(u,v,-1.55+i*.6,w*(.62+n()*.55),w*.34,tone(f,n()*.49-.18),ink,.91)
 }
 function crystal(x,y,a,w,h,f){
  const hi=tone(f,.68),lo=tone(f,-.56);
  at(x,y,a,()=>{
   shape([-w*.72,0,-w,-h*.68,-w*.13,-h,w,-h*.73,w*.67,-2,0,3],grad(-w,0,w,0,lo,f,hi),ink,1.92);
   shape([-w*.91,-h*.68,-w*.12,-h+1,w*.96,-h*.72,-w*.18,-h*.53],hi);
   shape([-w*.14,-h*.52,w*.94,-h*.71,w*.6,-3,-w*.13,0],lo+'cb');
   if(fin){
    line(hi,1.25,-w*.14,-h*.54,-w*.08,-3);
    line('#ffffffb0',1.3,-w*.81,-h*.66,-w*.58,-h*.25);
    shape([-w*.8,-h*.44,w*.71,-h*.66,w*.62,-h*.54,-w*.69,-h*.3],'#ffffff4f')
   }
  })
 }
 function ring(x,y,w,h,r,k,f){
  for(let i=0;i<k;i++){
   const a=i*T/k,b=(i+.97)*T/k;
   const X=(u,d)=>x+cos(u)*(w+d),Y=(u,d)=>y+sin(u)*(h+d);
   const v=tone(f,n()*.26-.12);
   shape([X(a,r),Y(a,r),X(b,r),Y(b,r),X(b,0),Y(b,0),X(a,0),Y(a,0)],v,ink,1.55);
   if(fin)line(tone(v,.54),1.2,X(a,r-2),Y(a,r-2),X(b,r-2),Y(b,r-2))
  }
 }
 function jarBase(x,y,r,f){
  oval(x,y+6,r,12,tone(f,-.53),ink,1.9);
  oval(x,y,r,12,f,ink,1.6);oval(x,y,r-5,8,tone(f,-.43),ink,1.2)
 }
 const gem=/harvest_(geode|sunstone|tideglass|frostvein)|riftshard|_node/.test(id);
 if(/rootwild|rootway|taproot/.test(id)){
  const wild=id.startsWith('rootwild'),throat=id==='taproot_throat';
  oval(0,-9,43,32,'#100f17',ink,3);
  for(let l=0;l<3;l++)oval(1,-11,22+7*l,13+6*l,null,throat?'#543124':'#74502e',2.76,-.11);
  for(const d of [-1,1])at(0,0,0,()=>{
   c.scale(d,1);
   for(let i=0;i<4;i++){
    const u=24+i*5+2*sin(i+3*d);
    for(const [f,w] of [[fin?'#493128':ink,fin?10.6:12],[i%2?'#956339':'#614632',9],['#dbac66',1.3]]){
     arc(-5,-39-i*5,u+12,-40-i*5,u,1,f,w);
     arc(u,1,28+i*6,16-i*2,39+i*6,25-i*8+6*sin(i*d),f,w*.7)
    }
    if(throat)for(let h=0;h<4;h++)arc(u,0,u-20,n()*31,u-15+n()*22,25+n()*9,'#c18c4e',1.19)
   }
   if(wild){grass(39,2,29);grass(23,-36,20);grass(30,16,19,'#97ae4b')}
   else if(!throat){
    oval(29,-29,10,15,'#d09e64',ink,1.7,-.46);
    for(let j=0;j<3;j++)oval(29,-29,2+j*2,4+4*j,null,'#82502e',1,-.46)
   }
  });
  if(fin)for(let j=0;j<17;j++){
   const x=46*(n()-.5),v=-Math.sqrt(1-x*x/900)*26-25;
   if(j%3===0)arc(x,v,x+9,v+13,x-3,v+9+n()*21,'#baa26d',1.4);
   else flake(x,v,7+n()*8,4+n()*5,j%2?'#54422f':'#967346',n,.18)
  }
  if(wild){twig(0,-52,0,-35,3);oval(0,-31,7,12,'#f0cd80',ink,2);line('#a37030',1.3,0,-41,0,-21)}
  if(fin)for(let i=0;i<18;i++)pebble(n()*47-23,n()*14+10,2+n()*4,3,'#89724e')
 }else if(/cracked_face|fitted_face|_seam/.test(id)){
  const hollow=id==='hollow_seam',draft=id==='draft_seam',f=hollow?'#58566c':draft?'#787f88':stone;
  for(let j=-2;j<=2;j++)pebble(j*21,-9,18,23-abs(j)*4,f,j*.25);
  if(id==='fitted_face'){
   for(let j=-1;j<=1;j++){
    const u=j*26;
    box(u-13,-47,26,52,'#958871',ink,2);box(u-10,-45,20,47,null,'#e1c790',1.31)
   }
   if(fin)for(let i=-1;i<=1;i++){
    const x=26*i;
    line('#574c37',1.2,x-12,-42,x-5,-34,x-8,-26,x+2,-17);
    scatter(x,-19,21,37,'#4837286b',28)
   }
   box(-47,-55,94,10,lit,ink,1.9);
   shape([-8,-56,8,-56,5,-37,-5,-37],gold,ink,1.8)
  }else{
   pebble(-18,-22,26,30,f,.34);pebble(18,-20,23,32,tone(f,.13),-.35);
   shape([-8,-45,4,-29,0,-19,8,-13,-5,9,-1,-11,-9,-20,-4,-31],ink);
   if(hollow)oval(0,-4,22,11,'#141224',ink,2,-.27);
   if(draft)for(let k=0;k<4;k++)arc(k*3,-10,39+k*6,-22,3+k*5,-51,ice+'9a',1.5)
  }
  if(fin)for(let k=0;k<11;k++)pebble(n()*74-37,n()*8+7,2+n()*7,2+n()*4,f)
 }else if(id==='scree_wake'){
  c.rotate(-.32);
  for(let j=0;j<6;j++)line(j%2?'#56423089':'#372c2570',3+n()*4,-66,7-j*3,54,22-j*8);
  for(let j=0;j<70;j++){const x=n()*135-68;pebble(x,(n()-.5)*(37+x*.42),2+n()*6,n()*3+2,j%4?stone:'#514039',n())}
 }else if(id==='boulder_cradle'){
  for(let j of [-1,1]){
   twig(j*32,-39,j*32,22,9);twig(j*27,10,j*44,10,9);
   box(j*32-6,-14,12,9,'#606469',ink,1.7)
  }
  pebble(0,-10,30,33,'#918874');
  if(fin)for(const s of [-1,1]){
   for(let i=0;i<3;i++)line('#d5b579',1.87,s*26,2+i*3,s*39,5+i*3);
   for(let i=0;i<9;i++)pebble(s*(31+n()*15),n()*12+15,n()*7+3,n()*5+3)
  }
  twig(-38,15,38,15,6);for(const k of [-32,32])dot(k,15,3,lit,ink,1.3)
 }else if(id==='mazing_stone'){
  pebble(0,-14,43,41,'#6c8177');
  for(let j=0;j<82;j++){
   const a=j*.23,r=4+j*.33;
   line('#233734',3.8,r*sin(a),-17+r*cos(a),r*sin(a+.23),-17+r*cos(a+.23));
   if(fin)line('#adc6a7',.92,r*sin(a),-15+r*cos(a),r*sin(a+.23),-15+r*cos(a+.23))
  }
  grass(-31,8,16)
 }else if(id==='stone_cistern'){
  jarBase(0,-8,45,stone);
  oval(0,-11,31,24,'#122937',ink,1);
  oval(0,-7,30,14,grad(0,-17,0,8,'#0a2a35','#438780','#88c4b2'));
  ring(0,-15,30,21,13,14,'#a69370');
  if(fin)for(let i=0;i<9;i++)flake(n()*37-18,-13+n()*12,3+n()*7,1,jade,n,.04);
  grass(34,8,15)
 }else if(id==='colossus_fist'){
  pebble(2,-13,41,32,stone);
  for(let i=0;i<4;i++){
   const x=-34+i*21,y=-34+abs(i-1)*5;
   pebble(x,y,12,19,'#918d7b');
   pebble(x-1,y+16,12,12,'#a7a18b');
   if(fin)line('#524c41',2,x-8,y+5,x+6,y+5)
  }
  if(fin)Patina.plate(c,0,0,32,789,({n,stroke,leaf,chip})=>{
   for(const [X,Y] of [[-37,-38],[15,-31],[33,-4],[2,7]]){
    stroke('#32412b',2.5,X,Y+7,X+4,Y-6,X+12,Y-4,X+15,Y-9);
    for(let j=0;j<7;j++)leaf(X+7*n(),Y+8*n()-6,n()*6,6+n()*10,j%2?'#688445':'#859845')
   }
   for(let j=0;j<8;j++)chip(n()*67-39,10+n()*7,1+n()*4,'#908571')
  });
  pebble(-25,-6,23,12,'#b0a98e',.31);
  if(fin)Patina.plate(c,0,0,32,234,({n,stroke,leaf,chip})=>{
   for(let i=0;i<15;i++){
    const u=n()*47-25;
    chip(u,14-6*(u/22)**2,1+n()*4,i%2?'#6c7154':'#62633c')
   }
   stroke('#33462a',2.62,37,-21,26,-7,24,6,7,10,-7,8);
   stroke('#8c9946',.9,36,-22,25,-7,23,5,7,9,-7,7);
   for(let j=0;j<19;j++){
    const x=35-j*1.9,y=j<6?-19+j*4:7+3*sin(j*.84);
    leaf(x,y,j*.8,7+n()*6,j%3?'#6c883c':'#a9b34b')
   }
   for(let i=0;i<9;i++)leaf(-40,-7,2.7+i*.32,6+n()*12,i%2?'#6c8742':'#9cb651')
  });else{grass(34,14,21);grass(-37,4,12)}
 }else if(id==='wyrm_coil'){
  for(let j=0;j<32;j++){
   const a=j*.219,d=49-j*.6;
   at(cos(a)*d,sin(a)*d*.61-9,a,()=>{
    oval(0,0,16,11,'#344a36',ink,1.55);
    shape([-14,-2,0,-10,14,-2,10,5,0,1,-11,6],j%2?'#648356':'#7c945f',ink,1.18);
    if(fin)lance(0,0,-1.6,9,5,'#d2be76',ink,1)
   })
  }
 }else if(id==='burial_mound'){
  for(let j=0;j<4;j++)for(let i=-4+j;i<=4-j;i++)pebble(11*i,-9*j+4,11,9,'#94826b',n()-.5);
  pebble(2,-42,14,19,'#9e937f');grass(-33,6,24);grass(35,9,19);
  if(fin)scatter(0,6,89,18,'#99ab5a',48)
 }else if(id==='mere_court_stone'){
  pebble(1,-12,46,36,'#435d55');oval(0,-16,30,20,'#132b30',ink,2);
  for(let j=0;j<3;j++)oval(0,-14,14+j*5,6+j*4,null,jade+'99',1.3);
  wash(0,-16,31,26,jade+'6c');dot(1,-17,7,jade);
  grass(-35,11,20);grass(-24,13,14);grass(32,9,19)
 }else if(id==='merc_bedroll'){
  c.rotate(-.32);
  box(-40,-26,81,54,'#95734c',ink,2);
  box(-36,-22,69,46,'#607467',ink,1.33);
  shape([12,-22,31,-22,31,2],'#e1c69a',ink,1.45);
  for(let i=0;i<4;i++)arc(-19,-10+7*i,-3,-7+i*7,6,-9+i*7,'#34453e',1.5);
  box(-44,-29,22,58,grad(-44,0,-22,0,bark,'#e5bd7d',bark),ink,2);
  oval(-33,29,11,5,bark,ink,1.6);
  if(fin){
   for(let i=-16;i<30;i+=5){line('#eac487',1.08,i,-20,i+2,-20);line('#eac487',1.08,i,21,i+2,21)}
   for(let j=-2;j<=2;j++)line('#c39b60',1.26,41,j*10,47,j*10-2);
   arc(-39,29,-33,25,-28,29,'#eec689',1.45);
   line('#dcb578',1.3,-40,-25,-42,-2,-40,17)
  }
  for(let j of [-1,1])box(-45,j*19-3,24,6,'#513424',ink,1)
 }else if(id==='shot_stack'){
  for(let j of [-1,1])twig(j*31,-33,j*43,14,9);
  for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
   const x=(i-1.5+j*.5)*19,y=-j*17;
   dot(x,y,11,'#252331',ink,1.7);
   dot(x-2,y-3,8,'#474855');if(fin)arc(x-8,y-3,x-6,y-10,x,y-8,'#abb3bc',1.6)
  }
  twig(-44,12,44,12,7)
 }else if(/_cell/.test(id)){
  const on=id==='charge_cell';
  jarBase(0,1,33,'#594544');
  if(on)wash(0,-28,62,59,jade+'c9');
  crystal(0,-1,.04,14,on?59:16,on?'#52e2c0':'#455258');
  for(let j of [-1,1]){
   const u=on?19:33;
   twig(j*19,2,j*u,-35,8,'#b57245');
   box(j*u-6,-40,12,8,gold,ink,1.8);
   if(fin){line('#fae2a3',1,j*u-5,-39,j*u+5,-39);line('#ffdb8f',.9,j*19-1,0,j*u-1,-33);dot(j*u,-36,1.3,'#955537')}
   if(on)line(jade,2,j*16,-8,j*16,-35,0,-40);
   else pebble(j*19,-5,8,5,'#4f696b')
  }
  if(on&&fin)glint(-2,-39,9,'#d2ffff')
 }else if(id==='gutterglow_mote'){
  for(let i=0;i<7;i++){
   const x=sin(i*.91)*15,y=6-i*9;
   wash(x,y,25,24,'#ffb64889');dot(x,y,1.5+i*.71,'#ffdf94','#863c17',1)
  }
  if(fin){glint(-11,-47,9,'#fff8be');scatter(-1,-15,54,51,gold,23)}
 }else if(id.startsWith('waystone')||id==='surge_stone'||id.includes('standing_stone')){
  const way=id.startsWith('waystone'),surge=id==='surge_stone',on=id.endsWith('_lit')||surge;
  const f=surge?gold:id.includes('aether')?'#f1dcad':id.includes('ley_ready')?ice:jade;
  if(way)jarBase(0,0,34,'#747869');
  const body=surge?'#695349':way?'#63736e':'#858584';
  at(0,0,surge?.22:0,()=>{
   shape([-21,1,-15,-53,-9,-66,9,-61,17,-43,20,0,1,8],body,ink,2.2);
   shape([2,6,4,-53,10,-59,16,-44,19,-1],tone(body,-.42));
   shape([-14,-53,-8,-64,8,-60,2,-51],tone(body,.58));
   if(way){
    for(let j of [-1,1])pebble(21*j,-7,9,17,body,.26*j);
    shape([0,-9,-9,-34,0,-49,9,-34],on?jade:'#1c3941',ink,2)
   }else{
    line(ink,3.6,-9,-60,-3,-38,-7,-27,6,-14,3,0);
    if(surge||!id.includes('dormant'))line(f+(surge?'ff':'7e'),1.8,-9,-60,-3,-38,-7,-27,6,-14,3,0)
   }
   if(fin){line(tone(body,.6),1.2,-17,-7,-13,-52,-9,-61);scatter(0,-20,22,34,ink+'44',22)}
   if(on){wash(0,-28,47,55,f+'a4');glint(-3,-33,7,f)}
  });
  if(!way){pebble(16,2,13,10,body);grass(-19,6,14);if(old){pebble(-7,6,5,3,body);pebble(6,8,8,5,body)}}
 }else if(gem){
  const key=id.replace('harvest_','').replace('_node','');
  const f={geode:'#aa77f7',tideglass:'#47c7bc',sunstone:'#f4a22f',riftshard:'#943ee2',frostvein:'#83cdf1',pyre:'#ff702d',gale:'#6fd7de',rime:'#70c0f6',stone:'#b08149'}[key];
  if(id.endsWith('_node')){jarBase(0,0,37,'#615468');ring(0,1,33,11,6,10,f)}
  else for(let i=0;i<7;i++)pebble(i*10-30,n()*9,13,8,key==='frostvein'?'#cddce5':stone,n());
  wash(0,-19,68,53,f+'88');
  if(key==='geode'){
   oval(0,-19,37,31,'#241837',ink,2);
   for(let i=0;i<14;i++){
    const a=T*i/14;
    pebble(36*cos(a),-19+29*sin(a),10,9,'#5a516a');
    crystal(31*cos(a),-19+25*sin(a),a-PI/2,6,11+n()*12,f)
   }
  }else if(key==='stone'){
   for(let i=-1;i<=1;i++)pebble(i*17,-14,13,20-abs(i)*7,f);
   for(let i=0;i<3;i++)pebble(i*6-6,-21-i*11,19-i*2,14,tone(f,i*.19),.24-i*.28);
   if(fin)line('#ffd794',2,0,-49,6,-36,-2,-30,9,-18,5,-9)
  }else if(key==='frostvein'){
   for(let i=-2;i<=2;i++){
    pebble(i*16,-12-abs(i)*6,16,15,'#a8cde3');
    crystal(i*16,-13, i*.29,8,22+n()*24,f)
   }
   line('#ffffff',2,-35,-25,-17,-11,5,-14,21,-9,38,-25)
  }else if(key==='gale'){
   for(let i=-1;i<=1;i++)crystal(i*19-11,-1,.42,9,55-abs(i)*16,f);
   for(let j=0;j<3;j++)arc(-46,-9-j*9,0,-4-j*8,47,-32-j*8,ice,1.45)
  }else if(key==='pyre'){
   for(let j=-2;j<=2;j++)crystal(j*12,1,j*.19,12,28+n()*12,'#573135');
   for(let i=0;i<9;i++)lance(n()*27-14,-10,-1.55+n()*.6,18+n()*37,9,i%2?gold:f,'#a83413',1.02)
  }else{
   const tide=key==='tideglass',rift=key==='riftshard',sun=key==='sunstone';
   for(let j=-2;j<=2;j++)crystal(j*9,2,tide?j*.53:j*.29+(rift?-.28:0),sun?15:rift?8:10,(sun?38:rift?70:55)-abs(j)*(rift?21:10),f);
   if(tide)for(let j=0;j<3;j++)arc(-45,3+j*4,0,22+j*4,45,1+j*4,ice,1.1);
   if(key==='rime')for(let j=0;j<7;j++)crystal(j*5-15,10,(j-3)*.4,4,16+n()*10,ice)
  }
  if(fin){glint(-9,-23,6,tone(f,.77));scatter(0,5,68,16,tone(f,.54),15)}
 }else if(id==='harvest_gloomcap'){
  for(let [x,y,r] of [[18,-24,15],[-9,-15,23],[-31,7,9],[18,7,12],[4,13,6]]){
   twig(x,y,x+4,y-20,6,'#c8c7a5');
   wash(x,y-22,r*2,r*2,'#448e9066');oval(x+4,y-20,r,r*.64,'#305264',ink,1.5);
   oval(x+3,y-24,r*.96,r*.58,grad(x,y-36,x,y-15,'#72c7c1','#356387'),ink,1.45);
   if(fin)for(let i=0;i<9;i++)dot(x+3+n()*r*1.3-r*.6,y-25+n()*r*.31,1.4,jade)
  }
 }else if(/bloom/.test(id)){
  const fire=id.includes('cinder'),f=fire?'#d95c24':'#e9d9ac',g=fire?'#542829':'#7777a0';
  if(fire)for(let k=0;k<3;k++)for(let i=0;i<11;i++){
   const a=i*T/11+k*.53,r=43-k*10+n()*7;
   lance(0,-14,a,r,15,k===0?g:k===1?f:tone(f,.42),ink,1.6);
   if(fin)line(tone(f,.65),1,0,-14,cos(a)*r*.8,-14+sin(a)*r*.8)
  }
  if(!fire)for(let i=-3;i<=3;i++){
   const a=-1.57+i*.42;
   lance(0,0,a,51+11*cos(i*2),19,i%2?'#ffe5a7':'#fffbeb','#765489',1.7);
   if(fin)lance(0,0,a,42,8,'#d5ac78')
  }
  if(fire&&fin)for(let i=0;i<21;i++){
   const a=n()*T;
   flake(cos(a)*44,sin(a)*44-11,9,6,'#392730',n,a);
   dot(cos(a)*40,sin(a)*40-11,1.75,'#f97334')
  }
  wash(0,-14,46,46,f+'de');dot(0,-14,11,fire?'#ff943a':'#af8648',ink,1.5);
  for(let i=0;i<13;i++)dot(n()*14-7,-21+n()*13,2,fire?'#fff479':'#ffebbd')
 }else if(id==='harvest_cropstone'||id==='harvest_idol'){
  function gourd(x,y,r){
   for(let j=2;j>=0;j--)for(const s of j?[-1,1]:[1])oval(x+j*r*.32*s,y,r*.42,r*(1-.067*j),j===0?'#ffac39':'#c96d22','#622a18',1.42,.13*j*s);
   twig(x,y-r*.87,x+4,y-1.21*r,r*.16,'#76943b')
  }
  if(id==='harvest_idol'){
   twig(0,10,0,-42,9);twig(-38,-21,38,-26,6);
   for(let j of [-1,1])for(let k=0;k<6;k++)lance(j*26,-24,j*1.2+1.54+n()-.5,22,4,gold,ink,1);
   shape([-12,-23,11,-23,18,7,0,1,-19,9],'#8b3925',ink,2);
   gourd(0,-40,21);
   for(let j of [-1,1])oval(j*8,-43,5,3,ink,null,0,-.44*j);
   line(ink,2,-10,-34,-4,-32,2,-36,6,-32,11,-36)
  }else{
   for(let j of [-1,1]){grass(27*j,-12,25);arc(0,-31,62*j,-14,46*j,10,'#6c8d34',3)}
   gourd(-13,-19,19);gourd(18,-8,16);gourd(-24,4,12);gourd(1,6,10)
  }
 }else if(id==='bell_jar'){
  jarBase(0,0,35,bark);
  grass(0,-4,24);
  twig(0,-4,4,-34,3,green);
  lance(4,-31,3.6,21,12,'#aed15e',ink,1.45);lance(4,-31,-.65,18,10,'#88ae4a',ink,1.45);
  c.beginPath();c.moveTo(-28,0);c.lineTo(-25,-32);c.bezierCurveTo(-25,-69,25,-69,25,-32);c.lineTo(28,0);c.quadraticCurveTo(0,13,-28,0);
  c.fillStyle=grad(-25,0,24,0,'#bafff783','#8fffe623','#a6dec890');c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke();
  dot(0,-61,6,'#e6e7bb',ink,1.5);
  if(fin){arc(-10,-51,-21,-46,-21,-18,'#f7fff6d5',3.16);arc(-25,0,1,10,25,0,jade,1.66)}
 }else if(id==='tender_idol'){
  jarBase(0,2,34,stone);pebble(0,-24,25,35,'#888675');
  pebble(0,-47,20,20,lit);
  for(let s of [-1,1]){
   line(ink,2,-10*s,-47,-5*s,-45);
   pebble(s*19,-13,11,18,lit,s*.55)
  }
  grass(0,-13,19);grass(-27,8,13)
 }else if(/_log/.test(id)){
  at(0,-5,-.36,()=>{
   twig(-9,0,-21,-27,10);
   box(-41,-15,83,30,grad(0,-15,0,15,'#ab7a4c','#64432a','#362826'),ink,2);
   for(let i=0;i<11;i++){const x=n()*45-42,y=n()*26-12;arc(x,y,x+12,y-2,x+22+n()*11,y,i%2?'#422d23':'#b98f65',1.15)}
   oval(40,0,10,15,'#d39d64',ink,1.9);
   for(let k=1;k<4;k++)oval(40,0,k*2.33,k*3.67,null,'#7b432a',.91);
   if(id.includes('hollow')){
    oval(41,0,6,11,ink);line('#bc945d',2,23,-14,20,14,16,-14)
   }else if(id.startsWith('concealed'))scatter(1,1,56,14,'#302623cb',30);
   grass(-26,-9,13);
   if(id.startsWith('glitter')&&fin)line('#e8b759',1.75,7,-9,10,-11,13,-10)
  })
 }else if(/stump/.test(id)){
  for(let i=0;i<9;i++){
   const a=i*T/9+n()*.37,u=(27+n()*18)*cos(a),v=(13+n()*9)*sin(a);
   for(const [w,col] of [[12,ink],[9,bark],[2,'#b4804f']])arc(0,-14,u*.33,v+4,u,v,col,w);
   arc(u,v,u+4,v+6,u*1.4,v*1.33,bark,3);
   if(i%2)grass(u,v,9)
  }
  box(-24,-26,48,28,grad(-24,0,24,0,'#593923','#98673a','#452d20'),ink,2);
  oval(0,-23,25,17,'#c89761',ink,1.7);
  for(let i=1;i<=5;i++)oval(-2,-23,i*4.4,i*3.09,null,'#78532a',.87);
  shape([-3,-24,7,-19,19,-29,14,-17,23,-9,7,-13],ink);
  if(id.includes('amber'))dot(13,-16,3.8,gold,'#9a5331',1.1);
  else grass(16,-24,16);
  grass(-21,4,14)
 }else if(id.includes('obsidian')){
  for(let i=-2;i<=2;i++)crystal(i*13,1,i*.29,12,55-abs(i)*15,'#312534');
  if(fin)line('#fca757',1.5,-3,-10,4,-19,2,-29)
 }else if(id==='glitter_field_rock'){
  pebble(-6,-12,38,29,'#827567');pebble(29,3,13,10,stone);
  if(fin)line('#e7bd70',1.5,-10,-31,-6,-29,-3,-32)
 }else throw Error('Missing design '+id);
 c.restore()
};
