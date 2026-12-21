import { Wild } from './wild.js';
import { Craft } from './craft.js';
import { Edges } from './edges.js';
// Traces · world studies, edition 33. Centres sit on the ground plane.
// All colour ramps run from the sunlit upper left to the lower return.
export const Traces=(()=>{
const {sin,cos,PI,abs}=Math,T=PI*2;
const size=k=>k==='pale_ferry'?210:k==='pale_prow'?96:k==='chain_harrow'?30:42;
function draw(c,k,phase,time=0,seed=137,aperture=0){
 const fine=phase===3,N=Wild.rand(seed^Array.from(k).reduce((v,a)=>Math.imul(v,31)+a.charCodeAt(0)|0,617)),{shape,box,dot,oval,line,wash,at,lance,grad,alpha,arc,flake}=Edges.tools(c);
 const {tone,mix}=Wild,I='#43313a',ash='#443942',cold='#253e50',pale='#ffeac2',glint='#f6ffff',gold='#e3ad60',rust='#7c4832',wood='#885637';
 const z=time,breath=.5+.5*sin(z*2.4),beat=Math.pow((1+cos(z*3.85))*.5,6);
 const band=(x,y,w,h,f)=>grad(x-w*.7,y-h,x+w*.25,y+h,tone(f,.44),f,tone(f,-.32));
 function foot(x=0,y=7,w=49,h=29){wash(x+2,y+3,w*1.25,h*1.3,'#21172883');wash(x,y,w,h,'#20132278')}
 function chip(x,y,w,h,a,f){
  at(x,y,a,()=>{
   const edge=tone(f,-.46);
   shape([-w,0,-w*.5,-h,w*.46,-h*.92,w,-h*.28,w*.87,h*.75,w*.13,h*1.13,-w*.74,h*.67],tone(f,-.3),edge,.79);
   shape([-w,0,-w*.5,-h,w*.46,-h*.92,w,-h*.28,w*.55,h*.36,-w*.33,h*.52],band(0,0,w,h,f));
   if(fine){line(tone(f,.49),.77,-w*.89,-.08*h,-w*.46,-h*.89,w*.39,-h*.83);line(edge,.63,w*.6,h*.36,w*.48,h*.81)}
  })
 }
 function scatter(x,y,w,h,f,count){
  if(fine)for(let j=0;j<count;j++){const a=N()*T,b=.73+.48*N();flake(x+cos(a)*w*b,y+sin(a)*h*b,1+3*N(),.57+N()*1.4,tone(f,N()*.58-.31),N,a)}
 }
 function roll(x,y,w,h,f,n=14){
  for(let j=0;j<n;j++){
   const a=(j+.43)*T/n,r=.95+.11*N();
   chip(x+w*cos(a)*r,y+h*sin(a)*r,(w+h)*1.7/n,3+3*N(),a+PI/2,tone(f,N()*.18-.09))
  }
 }
 function beam(x,y,l,w,a,f=wood){
  at(x,y,a,()=>{
   box(-l/2,-w/2,l,w,grad(0,-w/2,0,w/2,tone(f,.4),f,tone(f,-.35)),tone(f,-.56),.9);
   if(fine){
    line(tone(f,.43),.84,2-l/2,1-w/2,l/2-1,1-w/2);
    for(const s of [-1,1])dot(s*(l*.5-3),0,1.03,'#47362d');
    if(w>6)line(tone(f,-.25),.64,3-l*.5,1,-l*.12,1.6,l*.29,.4)
   }
  })
 }
 function glow(x,y,w,f,drift=0){
  wash(x,y,w*(.91+.09*sin(z*2+drift)),w,f+'9c');
  dot(x,y,1.75+.4*sin(z*2+drift),glint)
 }
 function sparks(x,y,f,n=6,h=35){
  if(fine)for(let i=0;i<n;i++){
   const u=(i/n+.18*z)%1;
   alpha(sin(PI*u),()=>dot(x+sin(17*i+u*2)*14,y-h*u,1.48-u*.51,f))
  }
 }
 function flame(x,y,r,f){
  at(x,y,0,()=>{
   c.scale(r/14,r/14);wash(0,-8,29,31,f+'b2');
   for(let i=-1;i<=1;i++){
    const v=cos(z*3+i*2);
    shape([0,5,-8+i*3,-3,-6+i*3,-13+i*3,3*i+v*4,-26+6*abs(i)+4*v,6+i*3,-11,8+i,-4,5,3],grad(0,3,0,-26,'#fff4bf',f,f+'65'))
   }
   lance(0,3,-1.57+.1*sin(z*4),18,10,'#fffbdc')
  })
 }
 function crack(x,y,a,w,r,f){
  let u=x,v=y;
  for(let i=1;i<=5;i++){
   const b=a+sin(6*i+a)*.6+(N()-.5)*1.22,h=x+cos(b)*w*i/5,l=y+sin(b)*r*i/5;
   line(f,2.7-.38*i,u,v,h,l);u=h;v=l
  }
 }
 function lens(x,y,w,h,f){
  oval(x,y,w,h,band(x,y,w,h,f),tone(f,-.47),.91);
  if(fine)arc(x-w*.88,y-h*.21,x-w*.53,y-h*1.03,x+w*.29,y-h*.83,tone(f,.56),1.1)
 }
 function veins(x,y,w,h,col){
  for(let j=0;j<16;j++){
   const a=j*2.4,x0=x+cos(a)*w,y0=y+sin(a)*h;
   const p=x0+cos(a)*16,q=y0+sin(a)*13;
   arc(x0,y0,p+sin(a)*14,q,x0+cos(a)*27,y0+sin(a)*22,col+'75',1.42);
   if(fine)arc(x0,y0,p,q-2,p+5,q+5,col+'8a',.79)
  }
 }
 c.save();c.lineJoin=c.lineCap='round';
 try{
 if(k==='colossal_heart'){
  veins(0,0,32,28,'#893749');foot(1,6,55,48);
  c.scale(1+.054*beat,1-.04*beat);
  for(const [x,y,a,w] of [[-13,-23,-.55,12],[8,-33,.13,14],[24,-17,.8,9]]){
   at(x,y,a,()=>{beam(0,6,30,w,1.57,'#ae4052');lens(0,-9,w*.57,4,'#d97173');oval(0,-10,w*.37,2.5,'#592137')})
  }
  const h=new Path2D('M-31 -11 C-27 -33 -4 -34 8 -22 C32 -30 42 -8 26 17 Q13 36 -10 38 Q-43 16 -31 -11Z');
  c.fillStyle=grad(-18,-24,12,36,'#fa8f80','#bb4353','#641c3c');c.fill(h);
  c.strokeStyle='#6d2a3b';c.lineWidth=1.08;c.stroke(h);
  lens(11,-14,18,13,'#b93b5a');lens(-18,-16,12,9,'#d56367');
  for(let i=0;i<5;i++){
   const y=i*7-11;
   arc(6-i*2,y,-11-i*2,y+4,-24+i*2,y+10,'#742e49',1.8);
   arc(6-i*2,y-1,-11-i*2,y+3,-24+i*2,y+9,'#e68978',.82)
  }
  arc(14,-22,-7,0,-7,34,'#74223d',4);arc(13,-21,-6,0,-7,31,'#f68b77',1.21);
  if(fine){
   for(let j=0;j<7;j++){
    const x=cos(j*1.84)*12,y=sin(j*1.53)*16;
    arc(x+5,y,x+16,y+1,x+17,y+10,'#862941a6',.99);
    line('#661e3f88',.78,x+10,y+2,x+15,y-3,x+17,y-3);
   }
   for(let i=0;i<23;i++)dot(N()*37-18,N()*31-7,.38+N(),i%2?'#651b395c':'#ffae8054');
   for(let i=0;i<10;i++)lens(7-i*2,-18+i*3,2.8,1.8,'#dc8668');
   arc(-26,-15,-27,-26,-16,-24,'#ffc5a7',1.45);
  }
  wash(-7,0,38,32,'#ff6753'+(Math.round(18+80*beat)).toString(16))
 }else if(k==='sphincter'||k==='membrane_seal'){
  const seal=k==='membrane_seal';
  veins(0,0,36,seal?14:29,'#984752');foot(0,0,55,seal?26:44);
  if(seal){
   oval(0,0,43,17,'#52182d87');
   for(let j=-3;j<=3;j++){
    const y=j*3.3;
    arc(-41,y*.75,-6,y*3.1+sin(z*2+j),41,y*.75,j%2?'#bd6872ab':'#db8791b3',5);
    arc(-38,y,-3,y*3,37,y,'#ffd2c48c',.93)
   }
   for(const s of [-1,1]){lens(s*41,0,9,19,'#994355');for(let i=0;i<4;i++)arc(39*s,-11+7*i,22*s,-6,14*s,i*4-7,'#f6b6a4',.85)}
  }else{
   lens(0,0,40,34,'#7d2540');
   for(let i=0;i<13;i++)at(0,0,i*T/13,()=>{
    c.rotate(.07*breath);
    arc(4+breath*2,0,23,-16,36,-1,'#69223c',10);
    arc(5+breath*2,0,22,-14,36,-1,band(18,0,18,12,'#b74e59'),7.6);
    arc(6,0,21,-12,34,-1,'#e89384',1)
   });
   const rx=5+breath*2.5+aperture*24,ry=4+breath+aperture*20;
   oval(0,0,rx,ry,'#40142b');
   if(aperture>0){
    oval(0,0,rx,ry,grad(0,-ry,0,ry,'#210f23','#521329','#8d2e3a'),'#e58b77',1.4);
    oval(0,0,rx*.83,ry*.78,'#250f1e');
    arc(-rx*.75,ry*.65,0,ry*1.27,rx*.7,ry*.64,'#fcaa89',1.2)
   }
  }
 }else if(k==='husk_throne'){
  // Velketh emerges from the centre. Leave this in shadow and push
  // the shell and its specular edges out to the back of the lair.
  foot(0,3,55,46);
  veins(0,0,29,24,'#6d417a');
  scatter(0,0,42,33,'#7c5888',63);
  oval(0,1,38,29,grad(-12,-24,7,31,'#201829','#382846','#795689'));
  for(let j=0;j<2;j++){
   const rim=[];
   for(let i=0;i<=90;i++){
    const a=i*T/90,r=26+j*4+1.2*sin(6*a+z*.7+j)+.58*cos(13*a);
    rim.push(r*cos(a),.74*r*sin(a))
   }
   line(j?'#311e3e':'#9a68b1a0',.75,...rim)
  }
  for(let i=0;i<21;i++){
   const a=i*T/21,x=32*cos(a),y=24*sin(a),h=8+N()*6;
   at(x,y,a+.13*sin(i*2),()=>{
    const f=i%3===2?'#764d7f':'#64416d';
    shape([-5,-3,3,-5,h,.6,7,4,-2,4],band(3,0,10,6,f),'#36213f',.46);
    shape([-5,-3,h,.6,2,-.6,-2,4],'#30253884');
    if(fine){
     line('#c397bc',.48,-4,-2.7,2.8,-4.5,h-2,-.1);
     line('#c892c2',.47,-3,.4,1.8,-.45,h-2,.46)
    }
   })
  }
  for(const s of [-1,1])for(let i=0;i<6;i++){
   const x=s*(4.7+i*6),y=-21+i*i*.69,h=25-i*2.5+N()*3,dx=(4+i*1.42)*s;
   const X=x+dx,Y=y-h;
   shape([x-6,y,x-6+dx*.35,y-h*.57,X,Y,X+3,Y+h*.38,x+6,y,x,y+4],grad(x-4,y,x+dx*.5,Y,'#402a50','#825e98','#c994bb'),'#342036',.66);
   shape([x+2,y+2,x-1,y-6,X,Y,x+dx*.88+3,Y+h*.38,x+6,y],'#452749a0');
   if(fine){
    line('#e7bad2',.61,x-5.6,y-2,x-5.55+dx*.35,y-h*.57,X,Y+.64);
    line('#b47fac',.49,x-1,y,x-1,y-h*.39,X,Y+2.8);
    for(let j=0;j<3;j++)arc(x-4+dx*j*.18,y-1-j*2.5,x+dx*j*.18,y+4-j*2.5,x+4+dx*j*.18,y-1-j*2.5,'#3c264491',.56)
   }
  }
  for(let i=0;i<13;i++){
   const a=i*2.4,u=24*cos(a),v=16*sin(a);
   arc(u,v,u*.68+3*sin(i+z*.6),v*.92,u*.41,v*.44,'#a777c865',.7);
   if(i%3===0){
    const t=.5+.5*sin(1.64*z+i);
    wash(u,v,4+3*t,4+t,'#bc7ee175');
    lance(u,v,a+PI,2+t,1.3,'#e5c3ee')
   }
  }
  wash(0,0,17+breath*4,14,'#9961b060')
 }else if(k.startsWith('marrow_well')||k==='tentacle_field'){
  const spent=k.endsWith('spent'),arms=k==='tentacle_field',f='#80c69d';
  foot(0,0,54,42);oval(0,1,37,26,'#20172bc7');
  if(!spent)wash(0,0,46,29,f+'99');
  if(arms){
   for(let j=0;j<7;j++)at(0,0,j*T/7,()=>{
    for(let i=0;i<14;i++){
     const v=i/13;
     lens(v*44,12*sin(4*v+.9*sin(z*1.5+j)),6.8-v*5,6.1-v*4.8,'#488470');
     if(i%2===1)dot(v*44,12*sin(4*v+.9*sin(z*1.5+j))+3-v*3,1.65-v,'#bcd387')
    }
   });
   lens(0,0,9,7,'#377166')
  }else{
   scatter(0,3,40,32,'#9e8464',43);
   veins(0,0,31,22,'#786654');
   roll(0,0,33,24,'#967461',17);
   for(let i=0;i<18;i++){
    const a=i*T/18,x=34*cos(a),y=25*sin(a);
    const r=3+4*N(),h=spent?3:(y<-7?11+N()*14:3+N()*5);
    if(i%4===1)continue;
    const dx=(N()-.45)*h*.73;
    shape([x-r-1,y,x-r+dx,y-h,x+r+dx,y-h,x+r+1,y+1,x+1,y+3],band(x,y-h/2,r,h,spent?'#71615a':'#b69879'),I,.79);
    lens(x+dx,y-h,r,r*.69,spent?'#665452':'#e4ca96');
    if(!spent){oval(x+dx,y-h-1,r*.58,r*.42,'#8c384a');line('#edcea1',1,x-r*.7+dx,y-h+3,x-r*.6,y)}
   }
   if(!spent){
    for(let i=0;i<3;i++)oval(0,1,14+i*5+2*breath,8+i*4,null,f+'99',1.1);
    for(let j=0;j<13;j++){const u=sin(j*8)*20,y=cos(j*6.8)*12;dot(u,y,1+N(),'#aef5b98c')}glow(0,0,24,f);sparks(0,6,'#acffb1')
   }else scatter(0,0,22,15,'#8c796a',31)
  }
 }else if(k.includes('breach')||k.startsWith('rift_tear')){
  const hell=k==='hell_breach',rift=k.startsWith('rift'),sealed=k.endsWith('sealed'),f=rift?'#af7fff':hell?'#ff692d':'#e89e57';
  foot(0,2,57,rift?25:38);c.rotate(-.28);
  if(rift)c.scale(1.18,sealed?.39:.68);
  for(let j=0;j<12;j++)crack(0,0,j*T/12,56,39,'#2b1d3299');
  oval(0,0,36,25,'#1f1529');roll(0,0,36,24,rift?'#6c627e':'#75605f',15);
  if(!sealed){
   oval(0,0,32,20,null,f,2);
   for(let i=0;i<3;i++){const a=(i/3+z*.26)%1;alpha(1-a,()=>oval(0,2,a*32,a*20,null,f,1.32))}
   wash(0,0,47,36,f+'68');sparks(0,5,f,11,43);
   if(hell){for(const s of [-1,1])flame(s*20,-10,10,f);flame(2,-25,17,f)}
  }else for(let j=-3;j<=3;j++)chip(j*10,N()*8-4,10,14,N(),j%2?'#918799':'#5c5468')
 }else if(k==='ritual_pentagram'){
  for(const r of [32,38,42])oval(0,0,r,r,null,r===38?'#ebbcff':'#7a5085',1.27);
  for(let j=0;j<5;j++)at(0,0,j*T/5,()=>{
   line('#592e55',3,0,-38,22.33,30.74);line('#ffc3ff',1.18,0,-38,22.33,30.74);
   lens(0,-38,4,4,'#8e609b');glow(0,-38,11,'#df76ff',j);
   for(let i=0;i<6;i++)at(0,0,i*T/30,()=>line('#764971',1.3,0,-39,0,-42))
  })

 }else if(k==='muster_horn'){
  foot(2,12,53,25);
  for(const s of [-1,1]){
   beam(s*28,7,43,10,1.57);beam(s*28,26,24,9,0);
   for(let j=0;j<3;j++)line('#e7c384',1.5,s*28-6,j*3-9,s*28+6,j*3-8)
  }
  beam(0,-11,77,9,0);
  const horn=new Path2D('M-39 -12 Q-9 9 16 -19 L34 -37 L47 -9 Q21 -12 10 2 Q-21 22 -40 -6Z');
  c.fillStyle=grad(-3,-29,4,10,'#965433','#ffcd76','#edd19a','#a3653b');c.fill(horn);c.strokeStyle=I;c.lineWidth=.95;c.stroke(horn);
  for(let j=0;j<6;j++)beam(-31+12*j,8-((j*12-18)**2)*.018-7,1.2,7+j*2,j<2?.4:-.49,rust);
  at(41,-23,-.45,()=>{lens(0,0,8,18,gold);oval(2,0,5,14,'#6c3928');glow(-4,-9,12,'#ffc66a')});
  beam(-41,-10,9,5,.4,'#b68749')
 }else if(k.includes('beacon')||k.startsWith('night_pyre')){
  const quay=k==='quay_beacon',beacon=k.includes('beacon'),lit=k!=='night_pyre',f=k==='isle_beacon'?'#77dffd':'#ff9b40';
  foot(0,22,45,19);
  const y=beacon?-24:-6;
  if(beacon){
   for(let j=0;j<4;j++){
    const w=29-j*4;
    shape([-w,13-8*j,0,6-8*j,w,13-8*j,w,20-8*j,0,29-8*j,-w,20-8*j],band(0,17-j*8,w,9,quay?'#826e60':'#607485'),I,.81);
    line('#d1bda5',.77,-w,14-j*8,0,22-j*8,w,14-j*8)
   }
   for(const s of [-1,1]){beam(s*10,-11,27,5,s*.12+1.57);beam(s*10,-13,7,4,0,gold)}
  }else{
   for(const s of [-1,1])beam(s*22,15,32,6,1.57+s*.2,'#635263');
   for(let i=-1;i<2;i++)beam(6*i,-1,55,6,.65*i,'#715045')
  }
  at(0,y,0,()=>{
   const w=beacon?20:33;
   shape([-w,-5,w,-5,w-4,7,7,17,-7,17,4-w,7],band(0,2,w,13,'#655766'),I,1);
   for(let i=-2;i<=2;i++)line(gold,1.17,i*w*.39,0,i*4,14);
   oval(0,-6,w,10,'#432940','#e2ac67',2);
   if(!lit)for(let j=0;j<12;j++)chip(N()*38-19,N()*8-9,6,3,N(),'#57474a');
   else if(quay||!beacon){
    flame(0,-7,beacon?12:22,f);sparks(0,-15,pale,7,beacon?21:40)
   }else{
    shape([-9,-19,0,-36,9,-19,0,-5],band(0,-19,11,10,f),cold,.87);
    line(glint,1.2,0,-32,-1,-14);glow(-2,-20,27,f)
   }
   if(quay){
    for(const s of [-1,1])beam(s*14,-20,34,3,1.57,'#765333');
    shape([-21,-34,0,-45,21,-34],band(0,-40,22,10,'#9e5140'),I,.89);line('#ffd783',1.2,-20,-34,18,-34)
   }
  })
 }else if(k==='chain_harrow'){
  foot(0,0,34,14);
  for(let j=-3;j<=3;j++){
   const x=j*8;
   shape([x-5,0,x-4,-10,x+2,-10,x+6,0,x+3,12,x-3,8],band(x,0,5,9,'#946350'),I,.86);
   line('#fea757',1.2,x-3,-8,x+1,-8,x+4,0);
   oval(x,-1,2.1,3,'#563537','#e99b50',.97)
  }
  beam(0,-1,59,4,0,'#49414a');for(let j=-2;j<=2;j++)dot(j*12,-1,1.2,gold)
 }else if(k==='pale_ferry'||k==='ghost_hull'){
  const ghost=k==='ghost_hull';
  if(ghost)c.scale(.18,.18);
  c.lineWidth=1;
  const sea='#7bede6',beamColor=ghost?'#6eb4b6':'#51707b';
  wash(0,0,295,154,'#102a40df');
  for(const s of [-1,1])for(let i=0;i<9;i++){
   const x=214-(i*57+z*34)%457;
   arc(x,s*(101+i%3*5),x-43,s*(121+sin(i+z)*6),x-82,s*(124+i%3*6),'#c5f4f68c',1.9)
  }
  if(ghost)c.globalAlpha*=.77;
  shape([-228,-49,-211,-97,184,-97,253,0,185,97,-211,97,-228,49],band(0,0,260,119,'#284455'),cold,2);
  for(let j=-6;j<=6;j++){
   const w=ghost?412-abs(j)**2*4:420;
   if(ghost)beam(0,j*14.3,w,14.3,0,tone(beamColor,.09*sin(j*4)));
   else{
    const y=j*14.3,f=tone('#46616b',sin(j*5.3)*.08);
    box(-210,y-7,420,14.4,f);
    line('#304856',1.4,-210,y+6.7,210,y+6.7);
    line('#95aa9e96',.94,-210,y-5.7,210,y-5.7);
    for(let m=-2;m<2;m++){
     const x=m*102+42+sin(j*2)*27;
     line('#324954',1.45,x,y-7,x,y+7);dot(x+5,y,1.16,'#223946');dot(x-5,y,1.18,'#bca880')
    }
   }
   for(let i=0;i<4;i++){
    const x=-w*.46+i*w*.22+N()*w*.1;
    line('#b0cdda55',.95,x,j*14.3-5,x+N()*29,j*14.3-4);
    line('#192f4377',1,x,j*14.3-7,x,j*14.3+7)
   }
  }
  for(const s of [-1,1]){
   for(const i of [-1,1])beam(i*120,s*94,178,7,0,'#ad9168');
   for(let i=-3;i<=3;i++)if(i){
    const x=i*63;
    beam(x,s*92,17,12,0,'#907757');lens(x,s*92,6,5,'#bfc9b4');
    if(abs(i)===3){beam(x,s*82,23,5,1.57);lens(x,s*72,8,10,'#de9e54');glow(x,s*72,35,'#ffcc6d')}
   }
   beam(209,s*47,103,6,-s*1.06,'#b7c4bd')
  }
  if(ghost){
   for(let i=-1;i<=1;i++){
    const x=110*i;
    beam(x,0,178,6,1.57,'#acccc0');oval(x,0,17,17,cold,sea,4);
    shape([x,-77,x-63,-62,x-36,-35,x-74,-20,x-36,-3,x-61,22,x-37,48,x-56,65,x,76,x+27,7],band(x,0,53,65,'#a7e4da'),'#326572',3);
    line('#f5ffdf',3,x,-77,x+18,0,x,76)
   }
   wash(0,0,251,131,'#59ffe052')
  }else{
   for(const x of [-135,118]){
    box(x-25,-23,50,46,'#2d4551','#b89762',2);
    for(let i=-2;i<=2;i++)beam(x+i*9,0,41,5,1.57,'#43626c');
    beam(x,-7,49,4,0);beam(x,9,49,4,0)
   }
   for(const s of [-1,1])for(const x of [-170,158]){
    const y=s*64;
    for(let i=0;i<5;i++)oval(x,y,16-i*2.9,12-i*2,null,i%2?'#b68b5a':'#d1b27a',1.83);
    arc(x,y+8,x+24,y+10,x+21,y-5,'#c7a267',2)
   }
   oval(0,0,35,35,null,'#cfbd986b',2);
   for(let i=0;i<8;i++)at(0,0,i*PI/4,()=>lance(0,-7,-1.57,i%2?16:33,10,'#e9d7a792'));
   for(const s of [-1,1])for(let j=-2;j<=2;j++)dot(83*j,s*48,2,'#dae4dca4')
  }
 }else if(k==='pale_prow'){
  for(let s=-1;s<=1;s+=2)for(let j=0;j<4;j++){
   const v=sin(z*3+j)*2,h=21-j*10;
   arc(0,h,47*s,h-4+v,95*s,h-14,j===0?'#e4ffff':j===1?'#9df1f3':'#99c9ec8c',j===1?9:3.2);
   for(let i=0;i<14;i++)dot(s*N()*93,h-N()*15+v,N()*1.8+.42,'#e5fffdaf')
  }
 }else if(k==='landmass'){
  wash(1,1,63,49,'#9fecdd79');
  const shore=(a,j=0)=>46-j*1.94+3*cos(a*5)+4*sin(3*a)+.8*sin(a*11+j)+.44*sin(35*a);
  for(let j=0;j<6;j++){
   const p=[];
   for(let i=0;i<94;i++){
    const a=i*T/94,r=shore(a,j);
    p.push(r*cos(a),r*.83*sin(a)-j*.74)
   }
   shape(p,['#89cec584','#dcf5dfbc','#b99361','#ecd297','#acb667','#7d954d'][j])
  }
  if(fine)for(let j=0;j<15;j++){
   const u=(z*.32+j*.382)%1,rim=[];
   for(let i=0;i<=11;i++){
    const a=j*T/15+i*.021+.058*u,r=shore(a)+(1-u)*(4+.8*sin(j))-.53;
    rim.push(r*cos(a),r*.83*sin(a))
   }
   alpha(.83*sin(u*PI),()=>line('#f2fff6',.81,...rim))
  }
  for(let j=0;j<175;j++){
   const a=N()*T,r=35*Math.sqrt(N()),x=r*cos(a),y=r*.8*sin(a)-3;
   flake(x,y,1.15+N()*2,.55+N(),j%2?'#45673264':'#badb6855',N,a);
   if(j%7===0)lance(x,y,-.9,3.5,1.25,'#b5c86c');
   if(j%8===0)chip(37*cos(a),29*sin(a),1.63,1.3,a,'#a69a73')
  }
  for(let i=0;i<8;i++)chip(i*6-21,-16+4*sin(i),4+N()*3,3+N()*4,N(),'#888972');
  for(let j=0;j<10;j++){
   const x=cos(1.84*j)*26,y=sin(1.84*j)*15;
   foot(x,y,6,4);
   for(let i=0;i<14;i++){const a=N()*T;
    const dx=x+cos(a)*N()*5-i*.1,dy=y+sin(a)*3.7-i*.18,w=2+N();
    oval(dx,dy,w,1.7,i<5?'#354934':i<11?'#54733b':'#92ac4d');
    if(fine&&i>6)lance(dx,dy,-.85+a*.28,w+.85,1,i<11?'#7b973e':'#c7d576')
   }
  }
 }else if(k==='soul_water'||k==='prism_sheen'||k==='scald_sheen'){
  const soul=k==='soul_water',hot=k==='scald_sheen',tint=soul?'#56bdda':'#b4ebe3';
  wash(0,0,54,40,tint+'80');wash(-7,4,30,26,soul?'#1550898c':'#dbbb8f77');
  for(let i=0;i<10;i++){
   const x=sin(i*2.4)*16,y=cos(i*1.3)*26;
   const f=hot||soul?'#c7f6fd':['#ffcea1','#dcade7','#91faf7'][i%3];
   arc(x-16,y,x-5,y-6+sin(z+i)*3,x+16,y-2,f+'91',.8+N());
   if(!hot&&!soul)wash(x,y,23,8,f+'61');
   if(hot)wash(x,y-13+sin(z+i)*6,14,14,'#f3fcf856');
   else if(soul)lance(x,y,sin(z+i)*.2-1.5,6+breath*4,5,'#caffff9c')
  }
 }else if(k==='regrowth_meadow'||k==='ember_litter'){
  const fire=k==='ember_litter';
  wash(0,0,59,46,fire?'#5c342366':'#83a643af');
  for(let i=0;i<77;i++){
   const a=N()*T,r=44*Math.sqrt(N()),x=r*sin(a),y=r*cos(a)*.7;
   if(fire){
    chip(x,y,3+N()*6,1+N()*2,a,'#65514a');
    if(i%5===0){wash(x,y,11,9,'#de582aa0');lance(x,y,a,5,2.7,i%2?'#ffbb53':'#f87736')}
   }else{
    wash(x,y,11,6,'#3451295a');
    for(let j=-1;j<=1;j++)lance(x,y,j*.63-1.6+.1*sin(z+i),4+N()*7,3.4,j?'#92b051':'#c0cf69');
    if(i%6===0)dot(x,y-6,1.55,i%2?'#fff6bf':'#fc9cac')
   }
  }
  if(fire)sparks(0,9,'#ffac4a',5,22)

 }else if(k==='sky_geyser'||k==='cistern_font'||k==='quick_spring'||k==='gloomwell'||k==='prism_offering'){
  const sky=k==='sky_geyser',spring=k==='quick_spring',font=k==='cistern_font',shale=k==='prism_offering',light=k==='gloomwell',f=font?'#cbe879':sky?'#a2f6ff':'#ffdf8a';
  if(sky){
   scatter(0,4,41,26,'#acb2b8',22);
   roll(0,4,32,19,'#929eb0',17);
   oval(0,4,28,15,grad(0,-10,1,19,'#365982','#62adc4','#c1e8ec'),'#698fa4',1);
   for(let i=-2;i<=2;i++)arc(0,3,2*i,-37,i*9,-25+sin(z*4+i)*6,'#4285bc9e',3.8);
  }
  if(font||shale||light)foot(0,8,49,33);
  if(font){
   scatter(0,2,41,31,'#9c9b6c',39);
   lens(0,2,39,29,'#67794c');roll(0,0,35,25,'#cabc82',15);oval(0,-1,29,20,band(0,0,27,18,'#4a8a76'),'#7d7749',1)
  }
  if(shale){
   for(let j=0;j<5;j++){
    const y=15-j*8,w=38-j*4;
    shape([-w,y,-w*.5,y-11,w*.31,y-14,w,y-7,w*.88,y+6,0,y+11,-w*.7,y+8],band(0,y,w,9,['#ae8368','#d29568','#c68175','#dfba83','#b4cfc9'][j]),'#796054',.87);
    line('#fff9ca',1.14,1-w,y+1,-w*.7,y+6,0,y+9,w*.78,y+5)
   }
   for(let j=0;j<3;j++)glow(cos(j*2.38)*22,sin(j*2.38)*16-5,12,f,j*2);
   scatter(0,0,40,26,'#ddb577',20)
  }else{
   if(light){
    scatter(0,8,40,23,'#b9a46e',26);
    for(let j=-3;j<=3;j++)at(j*7,9+abs(j)*2,j*.25,()=>{
     const h=52-abs(j)*8;
     shape([-8,0,-7,9-h,1,-h,8,10-h,8,1,1,5],band(0,-h*.55,8,h*.57,'#ddbd73'),'#76563a',.92);
     shape([-7,9-h,1,-h,8,10-h,0,15-h],'#fffada');line(pale,1,0,15-h,1,1)
    })
   }
   wash(0,0,53,39,f+'9e');
   for(let j=0;j<5;j++){
    const u=(z*.43+j*.2)%1;
    alpha((1-u)*.9,()=>oval(0,2,(font?26:45)*u,(font?18:27)*u,null,glint,1.31))
   }
   if(sky||spring)for(let i=0;i<12;i++){
    const q=(i/12+z*.36)%1,v=q*58,dx=cos(i*3.2+q)*v*.4;
    wash(dx,2-v*.67,16,12,f+'87');
    alpha(1-q,()=>arc(dx,3-v*.67,-4,3-v*.44,sin(i)*5,9,glint,1.5))
   }
   glow(0,0,32,f);sparks(0,0,glint)
  }
 }else if(k==='watering_can'){
  foot(0,5,52,26);
  const verd='#568481';
  arc(-14,-12,-57,-27,-27,11,cold,7);arc(-14,-12,-57,-27,-27,11,'#95b7a5',4);
  shape([8,8,23,2,46,-17,48,-11,22,15,8,15],band(29,0,21,14,verd),cold,.96);
  at(48,-14,.74,()=>{lens(0,0,6,11,'#daa662');for(let i=0;i<8;i++)dot(cos(i)*3,sin(i)*7,.94,rust)});
  lens(-6,5,28,24,verd);lens(-6,-2,28,20,'#72a49b');
  oval(-6,-3,19,14,'#244852','#c19b5f',1.8);oval(-6,0,16,10,'#377481');
  arc(-30,0,-12,-37,16,-5,cold,6);arc(-30,0,-12,-37,16,-5,'#e3b370',3.8);
  arc(-19,0,-12,-8,-4,-7,'#a3d2d2',.94)
 }else if(k==='harvest_amberbole'||k==='harvest_husk'){
  const grown=k==='harvest_amberbole';
  foot(0,5,45,30);scatter(0,0,34,21,'#976039',24);
  if(grown){
   for(let j=0;j<9;j++)at(0,10,.46+j*.33,()=>{
    const y=N()*20-10;
    shape([5,-9,22,-4,31,y-1,43,y+3,31,y+2,19,5,6,8],band(17,0,20,8,wood),rust,.77);
    line('#b07a4b',1.32,10,-3,22,-2,32,y)
   });
   for(let i=-3;i<4;i++)beam(i*8,-4,46+N()*19,11,1.57+i*.074,i%2?'#77432e':'#935636');
   lens(0,-31,24,12,'#a66737');oval(1,-31,14,6,null,'#693b27',1.4);
   for(let j=0;j<8;j++){
    const x=sin(j*2)*21,y=cos(j)*13;
    lens(x,y,6,10,'#e78a27');oval(x-1,y+3,3,5,'#fbc048');glow(x-2,y-5,9,'#ffb73a',j)
   }
   for(let j=0;j<9;j++)lance(-16+N()*36,-27+N()*11,-3+N()*3,12+N()*11,9,N()>.4?'#7a953a':'#9aaf41','#526130',.75);
   sparks(1,-9,pale,5)
  }else{
   for(let j=0;j<13;j++){const a=N()*T;chip(28*cos(a),18*sin(a),3+N()*5,4,a,'#77645d')}
   for(let j=0;j<9;j++)flake(N()*46-23,N()*28-14,5,2,'#c09250',N,N()*T)
  }
 }else if(k.includes('hay_bale')||k.includes('firewood')){
  const hay=k.includes('hay_bale');foot(0,9,55,30);
  if(hay){
   box(-37,-26,74,51,band(0,0,38,26,'#b0833f'),'#70552e',.9);
   for(let i=0;i<132;i++){
    const y=N()*51-26,x=N()*62-40;
    line(i%3?'#e6bd6b':'#835132',.86,x,y,x+12+N()*10,y+N()*6-3)
   }
   for(const s of [-1,1]){beam(s*18,0,56,5,1.55,'#956131');for(let i=-24;i<=24;i+=4)line('#fff2ac',.84,s*18-2,i,s*18+2,i+2)}
  }else{
   for(let j=0;j<7;j++){
    const y=22-j*7,x=N()*10-5;
    beam(x,y,72,10,-.11,wood);lens(x+36,y-4,5.6,5,'#dfa15c');oval(x+36,y-4,2.6,2.7,null,'#895537',.73)
   }
   for(const s of [-1,1])beam(s*22,0,51,3.2,1.46,'#e0b05e')
  }
 }else if(k.includes('barrow_mound')||k.includes('peat_mound')||k==='burial_mound_dug'){
  const peat=k.includes('peat'),dug=k==='burial_mound_dug',f=peat?'#73574a':'#746948';
  foot();scatter(0,4,48,26,f,49);
  for(let i=0;i<5;i++){
   const p=[];for(let j=0;j<29;j++){const a=j*T/29;p.push((45-i*4+N()*6)*cos(a),-i*3+(21-i*2+N()*6)*sin(a))}
   shape(p,band(0,1,38,27,tone(f,i*.036)))
  }
  for(let j=0;j<27;j++)chip(39*cos(j),19*sin(j),2+N()*4,1+N()*2,N(),tone(f,N()*.2));
  if(dug){
   oval(0,-7,31,19,'#36272c','#735443',3);
   roll(0,-4,36,22,'#937965',16);for(let i=0;i<6;i++)chip(N()*51-19,21+N()*10,4+N()*3,4,N(),'#8b6449')
  }else{
   for(let j=0;j<73;j++){
    const a=N()*T,r=N()**.53,x=r*41*cos(a),y=r*23*sin(a)-9;
    if(j%4===0)chip(x,y,4,2,N(),f);
    else lance(x,y,N()-.95,7+N()*6,3.5,peat?'#987958':'#9faa52')
   }
   if(!peat)for(let i=-1;i<=1;i++)chip(i*11,9-3*cos(i),8,6,.2*i,'#898675')
  }
 }else if(k==='whelk_midden'){
  foot();scatter(0,0,43,24,'#dbbd91',44);
  for(let i=0;i<14;i++){
   const a=i*2.4,r=Math.sqrt(i/14);
   at(cos(a)*36*r,sin(a)*21*r,a,()=>{
    const shade=i%2?'#daad88':'#d4bb9c';c.scale(.83,.9);
    shape([-15,2,2,-7,7,6],shade,rust,.9);
    for(let j=1;j<=4;j++)lens(-12+j*4,1,j+1.1,j*2,shade);
    if(i%3===0)oval(8,2,4.5,6,'#704542',pale,1.48);
    else for(let j=0;j<22;j++){const u=j/22*PI*3.8;dot(5+cos(u)*j*.3,sin(u)*j*.28,.74,rust)}
   })
  }
 }else if(/bone_|midden|marrowheap/.test(k)){
  const b=Craft.atelier(c,'crypt',Edges.tools(c),'#49333a',wood,'#f4dcb4','#947a69'),gnaw=k==='gnaw_midden',cut=k==='harvest_marrowheap';
  foot(0,5,53,27);
  if(k==='carrion_midden')for(let i=0;i<17;i++)wash(N()*52-26,N()*26-9,18,11,'#771d31c4');
  if(k.includes('bone_mound'))for(let i=0;i<12;i++)chip(N()*58-29,N()*40-16,10,8,N(),'#968571');
  for(let i=0;i<15;i++){
   const x=N()*50-25,y=N()*32-16;
   b.shaft(x,y,gnaw?7+N()*8:11+N()*11,N()*PI,.72+N()*.54);
   if(gnaw&&i%3===0)chip(x+1,y,3,2,1,'#7b6745')
  }
  if(cut)for(let i=-2;i<=2;i++){
   const y=abs(i)*8-16,x=i*12;
   beam(x,y,24,10,1.5+i*.16,'#dbc093');lens(x,y-11,6,4,'#f4d5ac');oval(x,y-11,3.6,2.7,'#bd5364');glow(x-2,y-12,6,'#f39471',i)
  }else{
   b.rib(-3,1,N()-.48,gnaw?.92:1.42,N);
   if(!gnaw)b.skull(14+N()*9,4+N()*11,11,N()-.44);
   if(k.includes('bone_mound')){b.skull(1,-14,10,.3);b.skull(-13,12,9,-.36)}
   if(k.includes('zealot')||k==='carrion_midden')b.skull(-18,-9,9,-.51)
  }
 }else throw Error('No study '+k);
 if(k.startsWith('concealed_')&&fine){
  const t=(time%3.7)/3.7;
  if(t<.28)alpha(sin(t/.28*PI),()=>{glow(14,-6,11,'#ffdd7c');line(glint,1,10,-6,18,-6);line(glint,1,14,-11,14,0)})
 }
 }finally{c.restore()}
}
return {draw,size}
})();
