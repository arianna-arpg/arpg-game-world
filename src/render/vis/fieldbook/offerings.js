import { Wild } from './wild.js';
import { Edges } from './edges.js';
// The scale here is the game scale. In particular the field is much
// wider than the plinth. Only the Fieldbook camera zooms for a portrait.
export const Offerings=(()=>{
const {sin,cos,PI,abs,max,min}=Math,T=2*PI;
function draw(g,d,phase,t){
 const {shape,oval,dot,line,grad,arc,at,alpha,box,wash,lance}=Edges.tools(g);
 const {tone,mix,rand,clamp}=Wild,n=rand(237);
 const {id:k,type,color:f,radius:r}=d,fine=phase===3,z=fine?t:0;
 const pulse=.5+.5*sin(z*2.9),gold='#dca95c',sun='#fff0b9',ice='#e1fcff',bronze='#875138',brass='#bb8750',stone='#716879';
 const shade=(x,y,w,h,a,b)=>grad(x-w,y-h,x+w*.38,y+h,tone(a,.36),a,b||tone(a,-.42));
 const shadow=(w=25,h=12,y=5)=>{wash(3,y,w*1.32,h*1.43,'#1b10258c');wash(1,y,w,h,'#241629a1')};
 const metal=(x,y,X,Y,w,a=gold)=>{line(tone(a,-.53),w+.58,x+.27,y+.34,X+.27,Y+.34);line(a,w,x,y,X,Y);line(tone(a,.54),w*.25,x-.36,y-.37,X-.36,Y-.37)};
 function jewel(x,y,w,h,a){
  shape([x-w,y,x,y-h,x+w,y,x,y+h],shade(x,y,w,h,a));
  shape([x,y-h,x+w,y,x,y+h,x+w*.23,y-h*.09],tone(a,-.26));
  shape([x-w,y,x,y-h,x+w*.23,y-h*.09],tone(a,.55));
  if(fine)line('#ffffffd0',.52,x-w*.8,y,x,y-h*.85)
 }
 function slab(y,w,h,a){
  shape([-w,y-1,-w+2,y-h,w-1,y-h,w,y+.2,w-1,y+3,-w+2,y+3],grad(-w,y-3,w,y+2,a,tone(a,-.39),tone(a,-.53)));
  shape([-w,y-1,-w+3,y-h-2,w-3,y-h-2,w,y-1,w-1,y,-w+2,y],shade(-1,y-2,w,h,a));
  line(tone(a,.42),.69,1-w,y-1,w-3,y-1);
  if(fine)for(let i=0;i<7;i++){const x=(n()-.5)*w*1.6;line('#2e283951',.39,x,y-2,x+1,y+n()*3)}
 }
 function glint(x,y,s,a){
  wash(x,y,s*3,s*3,a+'a1');line(ice,.61,x-s,y,x+s,y);line(sun,.66,x,y-s*1.4,x,y+s*1.4)
 }
 function motes(a,w,h,count=9){
  if(fine)for(let i=0;i<count;i++){
   const v=(z*.29+i*.618)%1,x=w*sin(i*8+v*.81),y=-h*v;
   alpha(sin(PI*v),()=>{wash(x,y,3,3,a+'9e');dot(x,y,.51+.24*sin(i),mix(a,ice,.54))})
  }
 }
 function label(txt,y,a,size=10){
  if(!txt)return;
  g.save();g.font='bold '+size+'px Verdana';g.textAlign='center';g.lineWidth=1.7;g.strokeStyle='#201a27c9';g.strokeText(txt,0,y);g.fillStyle=mix(a,ice,.42);g.fillText(txt,0,y);g.restore()
 }
 function crest(mark,a){
  const light=mix(a,ice,.76);
  wash(1,1,16,17,'#261931dd');wash(0,0,15,15,a+'88');
  if(mark==='wrath'){
   for(const side of (type==='altar'?[-1,1]:[0]))at(0,0,side*.68,()=>{
    metal(0,-10,0,-4,1.6,brass);metal(-4,-4,4,-4,1.5);
    shape([-2,-3,0,-4,2,-3,1.7,5,0,9,-1.8,5],grad(-2,0,2,0,light,a,tone(a,-.42)));
    line(light,.57,-.4,-2,-.4,7);jewel(0,-4,1.5,2,a)
   })
  }else if(mark==='haste'||mark==='swiftness'){
   for(const s of [-1,1])for(let i=0;i<3;i++){
    const x=11-i*2,y=-9+i*5;
    shape([0,-2+i*2,s*x,y,s*(x-2),y+5,0,3+i*2],shade(x*s*.38,y,4,6,a));
    line(light,.65,s*2,i*2-2,x*s,y)
   }
   jewel(0,1.3,2.8,7,a)
  }else if(mark==='bulwark'||mark==='stoneskin'){
   shape([-8,-6,0,-9,8,-6,7,3,0,10,-7,3],shade(0,0,8,10,a),gold,.87);
   shape([-5,-4,0,-6,5,-4,4.3,2,0,6,-4.3,2],tone(a,-.56),light,.48);
   metal(0,-6,0,6,1.1);metal(-5,-2,5,-2,1);jewel(0,-1,2.3,3,light)
  }else if(mark==='blood'){
   arc(-9,3,0,16,9,3,bronze,3.3);arc(-9,2,0,14,9,2,gold,1.4);
   shape([-4,-1,0,-11,4,-1,3,2,0,4,-3,2],shade(0,-2,4,6,a),'#ffc488',.6);
   dot(-1.7,-1,1,light);alpha(pulse,()=>dot(0,6+z*6%8,1.1,a))
  }else if(mark==='storm'){
   for(const s of [-1,1])metal(s*6,7,s*9,-6,1.5,brass);
   shape([3,-11,-6,1,-1,1,-4,11,6,-2,1,-2],light,a,.7);
   alpha(.36+.6*powBeat(z,6),()=>line(ice,.82,-9,-6,-4,-2,-1,-5,4,0,9,-6))
  }else if(mark==='gilded'){
   shape([-10,-5,-4,1,0,-8,5,0,10,-6,7,6,-7,6],shade(0,-2,10,8,brass),sun,.67);
   for(let j=-1;j<=1;j++)jewel(j*5,0,2.56,j?4:8,a);
   glint(6*sin(z),-3,1.8,a)
  }else if(mark==='mending'||mark==='renewal'){
   for(let i=0;i<2;i++)for(const s of [-1,1]){
    const y=i*5-7;
    shape([0,y+9,s*2,y+2,s*10,y-1,s*8,y+5,s*4,y+8],shade(2*s,y,5,8,a));
    arc(0,y+9,4*s,y+4,9*s,y,light,.56)
   }
   oval(0,-4,2.9,3.5,shade(-1,-5,2,3,light));dot(-1,-5,1,ice)
  }else if(mark==='still'){
   for(const s of [-1,1]){
    metal(-7,8*s,7,8*s,2);metal(s*6,-7,s*6,7,.77);
    shape([-4,-7*s,4,-7*s,0,0],a+'85',light,.58)
   }
   const u=z*.31%1;
   shape([-4*u,7,0,7-4*u,4*u,7],sun);line(sun,.53,0,-1,0,6);
   shape([-3+u*3,-5,3-u*3,-5,0,0],sun)
  }else if(mark==='barrage'){
   for(const i of [-1,0,1])at(i*3,0,i*.5,()=>{
    metal(0,-5,0,8,1,a);
    shape([-2.7,-3,0,-11,2.7,-3,0,-4],shade(0,-5,3,5,a),light,.5)
   })
  }
 }
 function powBeat(z,s){return Math.pow(.5+.5*cos(z*s),8)}
 function field(){
  const pace=k==='still_altar'?.03:k==='haste_altar'?.65:.16;
  const fog=g.createRadialGradient(0,0,0,0,0,r);
  fog.addColorStop(0,f+'17');fog.addColorStop(.85,f+'18');fog.addColorStop(1,f+'49');
  dot(0,0,r,fog,tone(f,-.48)+'90',1.78);dot(0,0,r,null,f+'dd',.84);
  if(d.every){
   const u=d.mendPhase??(z/d.every%1);
   alpha(1-u,()=>dot(0,0,1+u*(r-1),null,'#bbffe2',1.46))
  }
  for(let j=0;j<4;j++)at(0,0,j*PI*.5+.6,()=>{
   for(let i=0;i<18;i++){
    const a=i*PI/36,v=i%3?2:6;
    line(mix(f,sun,.42)+'aa',.88,(r-2)*cos(a),(r-2)*sin(a),(r-v-1)*cos(a),(r-v-1)*sin(a))
   }
   wash(.94*r,0,19,18,f+'a1');
   jewel(r*.94,0,9,6,stone);jewel(r*.94,0,5,3.4,f);
   const u=z*pace%(PI/2);
   for(let i=0;i<8;i++){
    const a=u-i*.018,x=cos(a)*r,y=sin(a)*r;
    alpha(1-i/8,()=>{wash(x,y,9,9,f+'ac');dot(x,y,1.4,sun)})
   }
  })
 }
 function votive(){
  const altar=type==='altar',a=mix('#776d71',f,.19);
  if(altar)field();
  shadow(22,11,4);slab(5,16,7,a);slab(1,13,6,tone(a,-.14));
  if(altar){
   slab(-4,15,8,a);
   shape([-4,-12,4,-12,4,9,.5,6,-4,10],grad(-4,1,4,1,tone(f,-.36),f,tone(f,-.44)));
   for(const s of [-1,1]){
    line(gold,.55,s*3,-11,s*3,7);
    metal(s*11,-8,s*11,-14,1.8);dot(s*11,-14,1.6,f);dot(s*11,-14,.79,sun)
   }
   jewel(0,0,2.35,3.56,gold)
  }else{
   for(const i of [-1,1]){
    const x=i*8;
    shape([x-4,0,x-3,-13,x+i*3,-19,x+4,-6,x+4,0],shade(x,-8,6,12,a));
    line('#e3cb97',.69,x+i*3,-17,x-i,-11,x,-4);
    dot(x,-4,1.4,f)
   }
   slab(-2,7,8,a);jewel(0,-3,2.45,4,f)
  }
  at(0,altar?-18:-21+sin(z*2)*1.35,0,()=>{
   wash(0,0,22+pulse*4,20,f+'9b');crest(k.replace('_altar',''),f);
   if(fine)glint(-2,-2,1+pulse,f)
  });
  motes(f,14,36);label(d.name,altar?32:26,f)
 }
 function gate(){
  const demon=k==='demon',grave=k==='necropolis',court=k==='court',holy=k==='crusade';
  const a=demon?'#fe6032':grave?'#d3d5ae':court?'#c38cfa':holy?'#ffdc72':'#f79957';
  const edge=demon?'#643035':grave?'#807971':court?'#594574':holy?'#bb8a48':'#655459';
  const white=mix(a,ice,.65);
  shadow(r*1.4,r*.59,r*.37);
  if(k==='fracture'){
   wash(0,0,48,56,a+'84');
   shape([-29,23,-16,-6,5,-37,16,-16,28,22],grad(-23,0,26,0,a,'#3d2531','#1c1427','#462a33',a));
   for(const s of [-1,1])for(let i=0;i<6;i++){
    const x=s*(27-i*4.3)+i+n()*3-1.5,y=19-9*i+n()*4-2;
    shape([x-7,y+4,x-8,y-5,x+2,y-12,x+8,y-5,x+6,y+6],shade(x-3,y-4,7,10,edge));
    shape([x-7,y+3,x-8,y-5,x+2,y-12,x,y-3],tone(edge,.19));line(white,.85,x-5*s,y+4,x-6*s,y-3,x-2*s,y-10)
   }
   motes(a,15,30);return
  }
  // A common contact circle around four distinct landmarks.
  wash(0,0,1.63*r,1.57*r,a+'80');
  dot(0,0,r,shade(0,0,r,r,edge));
  dot(0,0,r*.85,grad(0,-r,0,r,tone(edge,-.42),'#18132a',tone(edge,-.43),a),a,1.14);
  for(let j=0;j<16;j++)at(0,0,T*j/16,()=>{
   const h=j%4===0?7:3;
   shape([-5,-r*.84,-4,-r-1,0,-r-h,5,-r,5,-r*.84],shade(0,-r,5,6,edge));
   line(white,.7,-4,-r-1,0,-r-h,3,-r-1);
   if(j%2===0)jewel(0,-r+1,2,3,a)
  });
  for(let j=0;j<3;j++)at(0,0,z*(.2+j*.14)+j*1.8,()=>{
   const x=r*(.48+.12*j);
   arc(-x,0,-x,-x*.9,0,-x,a+'77',1);dot(-x,0,1.3,white)
  });
  wash(0,0,r*.85,r*.7,a+'63');
  if(demon){
   for(let i=0;i<6;i++)at(0,0,i*T/6+z*.27,()=>{
    shape([-2,-4,0,-24,2,-8,7,-10,0,-1],shade(0,-12,5,12,a));line(white,.58,0,-5,0,-21)
   });
   for(const s of [-1,1]){
    arc(22*s,20,47*s,1,25*s,-20,edge,6);
    arc(19*s,18,45*s,1,25*s,-20,gold,1)
   }
   jewel(0,0,4,6,white)
  }else if(grave){
   for(let i=0;i<4;i++)at(0,0,i*PI/2,()=>{
    shape([-4,0,-3,-9,-9,-17,9,-17,3,-9,4,0],shade(0,-8,6,11,a));
    line(sun,.86,-4,-13,0,-9,0,-2);
    for(const j of [-1,1]){metal(j*10,-29,j*11,-37,2.9,a);dot(j*11,-37,2.4,white)}
    oval(0,-35,6.5,6.1,shade(-2,-38,8,8,a));
    for(const j of [-1,1])oval(j*2.6,-34,1.7,1.9,'#473745');
    line('#52444b',.78,0,-32,0,-30)
   });
   jewel(0,0,4,5,edge)
  }else if(holy){
   for(const s of [-1,1]){
    for(let i=0;i<6;i++){
     const x=(35-i*2)*s,y=-22+i*6;
     shape([s*6,5+i*2,x,y,x*.84,y+8,s*7,11+i*2],shade(s*17,y+7,14,7,i%2?gold:sun));
     line(white,.69,s*7,5+i*2,x,y)
    }
    metal(9*s,12,9*s,-6,2);metal(9*s,-6,0,-17,2)
   }
   jewel(0,0,6,14,sun);metal(-11,13,11,13,2)
  }else{
   for(let i=0;i<12;i++)at(0,0,i*T/12+.19*z,()=>{
    metal(0,-11,0,-30,.9,brass);jewel(0,-22,2.4,i%2?4:8,i%2?gold:a)
   });
   jewel(0,0,10,15,a);jewel(0,0,4,7,ice);glint(-4,-5,2+pulse,white)
  }
  motes(a,r*.69,r*.73,14);label(d.prompt,-r-13,a,11)
 }
 function vessel(){
  const tier=['dinghy','sloop','brigantine','galleon'].indexOf(k);
  const size=d.hull,roll=sin(2.1*z+1.7);
  g.scale(size,size);
  for(let j=0;j<6;j++){
   const u=(z*.5+j/6)%1;
   alpha(1-u,()=>arc(-17-u*8,16+u*20,1,27+u*20,17+u*8,16+u*20,'#dbffffab',.84))
  }
  for(const s of [-1,1])for(let i=0;i<3;i++){
   const a=9+sin(z*1.6+i)*3;
   arc(9*s,-22+a,19*s,-8+a,18*s,9+a+i*5,'#c4edee89',.66)
  }
  g.translate(0,roll*1.42);g.rotate(roll*.029);
  shadow(24,40,1);
  function hull(scale,a){
   g.save();g.scale(scale,scale);
   g.beginPath();g.moveTo(0,-36);g.quadraticCurveTo(20,-14,15,26);g.quadraticCurveTo(0,30,-15,26);g.quadraticCurveTo(-20,-14,0,-36);g.closePath();g.fillStyle=a;g.fill();g.restore()
  }
  hull(1,'#472d26');hull(.958,shade(-9,-23,24,32,tier===3?gold:brass));hull(.86,'#523631');hull(.79,shade(-5,-18,21,38,tone(f,.23)));
  for(let i=-4;i<=4;i++){
   const x=i*2.45;
   line('#673d32a1',.54,x,-25+abs(i)*3.9,x,20);line('#f4c38372',.39,x+.58,-24+abs(i)*3.9,x+.58,19)
  }
  for(const s of [-1,1]){
   arc(0,-34,s*17,-11,s*13,25,'#fbc272',.79);
   if(!tier){
    metal(4*s,-9,18*s,16,1.1,brass);lance(16*s,13,s===1?1.09:2.04,9,3.2,gold)
   }
   if(tier>1)for(let i=0;i<6;i++)dot(s*(14-abs(i-4)*.6),i*5-8,1.19,'#433137',gold,.37)
  }
  for(const y of [-10,0,10,18])box(-10,y,20,2.8,grad(0,y,0,y+3,'#dbae76','#63412c'));
  for(let i=0;i<3;i++)dot(-5,15,3.17-i*.8,null,'#f5ca89',.59);
  if(tier){
   metal(0,-40,0,17,1.46,bronze);
   for(let i=0;i<tier;i++){
    const y=tier===1?3:tier===2?-10+i*21:-14+i*14,w=i===0&&tier>1?11:15;
    for(const s of [-1,1])line('#ffde9a',.48,0,y-18,w*s,y,0,y+12);
    const lift=1.1*sin(z*2+i);
    const triangular=i===tier-1&&tier!==3;
    const cloth=grad(-w,y,w,y-4,'#b68b61','#fff5ce','#ddbf84','#fff0c1','#a48362');
    g.beginPath();g.moveTo(-w,y+1);g.quadraticCurveTo(-w+3,y-10,triangular?4:-w+1,y-(triangular?27:11));
    if(!triangular)g.quadraticCurveTo(1,y-16+lift,w-1,y-11);
    g.quadraticCurveTo(w-5,y-7+lift,w,y+1);g.quadraticCurveTo(0,y-5+lift,-w,y+1);g.fillStyle=cloth;g.fill();
    if(!triangular)arc(-w+2,y-9,1,y-15+lift,w-2,y-9,tier===3?'#ab4435':'#926443',1.45);
    metal(-w,y+1,w,y+1,.85,brass)
   }
   if(tier===3){box(-12,19,24,6,'#613c33');for(let j=-2;j<=2;j++)box(j*4-1.3,20,2.8,3,sun);metal(-11,25,11,25,.8)}
   shape([0,-39,8,-40+roll,5,-38,10,-35+roll,0,-36],tier===1?'#427b84':'#b64e37')
  }
 }
 function coffer(){
  shadow(23,10,8);
  if(k==='memory_cache'){
   slab(6,15,8,'#496379');
   for(const j of [-2,2,-1,1,0])at(j*5,2,0,()=>{
    g.rotate(j*.18);const h=23-abs(j)*5;
    shape([-5,1,-4,-h+7,0,-h,4,-h+5,5,0],grad(-4,-h,2,1,ice,'#9cd7ec','#45678d'));
    shape([0,-h,4,-h+5,5,0,-.5,-3],'#4c89aeac');
    line(ice,.58,-4,-h+7,-.5,-h+11,4,-h+5);
    wash(0,-h+6,5,9,'#7be2ffd6')
   });
   line('#293248',1.15,-11,5,-4,4,-1,7,0,3,7,6);glint(5*sin(z*2),-15,1.7,'#7ce6ff');return
  }
  const u=k==='opened'?clamp(d.open??1):0;
  const open=u*u*(3-2*u);
  box(-16,-7,32,17,grad(-16,-8,14,9,'#a1693a','#804329','#562d23'));
  for(let i=-2;i<=2;i++)line('#4b2823a6',.69,-15,i*3+2,15,i*3+2);
  for(const x of [-12,12]){metal(x,-6,x,10,2.9);dot(x,7,.89,bronze);dot(x-.25,6.65,.48,sun)}
  if(open>0){
   // The inner boards stay attached to the hinge line as the lid lifts.
   const top=-6-12*open;
   shape([-15,-6,-15,top,15,top,15,-6],grad(0,top,0,-6,'#6a3724','#955432','#452526'));
   if(open>.14){
    box(-9,top+2*open,18,8*open,'#54291f');
    box(-8,top+3*open,16,6*open,'#713c27');
    line('#d69959',.45,-8,top+9*open,8,top+9*open)
   }
   for(const x of [-12,12]){
    metal(x,-6,x,top,2,brass);
    metal(x-2,-6,x+2,-6,1.7);dot(x,top+6*open,.62,sun)
   }
   shape([-16,-6,16,-6,13,-6+7*open,-13,-6+7*open],'#211419',brass,.85)
  }
  for(let j=0;j<13;j++){
   const x=n()*21-10,y=n()*7+2;
   line(j%2?'#fac56c61':'#3b1f1e69',.38,x,y,x+n()*6,y-.37)
  }
  at(0,-5-12*open,0,()=>{
   g.scale(1,1-.31*open);
   shape([-17,1,-17,-4,-14,-9,-10,-10,12,-10,17,-6,17,1],grad(0,-11,0,1,'#7a422b','#d79551','#824729','#4e2e27'));
   for(const x of [-12,12]){metal(x,-9,x,1,2.44);dot(x,-2,.86,bronze)}
   metal(-16,1,16,1,1);for(const x of [-7,6]){line('#67371e99',.66,x,-9,x,0);line('#ffe19e9e',.44,x-.49,-9,x-.49,0)}
   box(-3,-1,6,6,shade(-2,-1,6,5,gold));dot(0,1.35,1,'#563126');
   if(k==='closed')glint(1,-1,1+pulse,gold)
  });
  if(k==='objective'){
   for(const s of [-1,1])metal(-16,11*s-2,16,-11*s-2,3.5,'#a4adb9');
   jewel(0,-2,5,5,stone);dot(0,-2,1.73,gold)
  }
 }
 function marker(){
  shadow(27,19,6);
  if(k==='font'){
   for(let j=0;j<12;j++)at(0,0,j*T/12,()=>{
    shape([-4,-11,-4,-17,3,-17,5,-12],shade(0,-15,5,4,stone));
    if(!(j%3))jewel(0,-14,1.5,3,'#ca8df5')
   });
   dot(0,0,12,shade(0,-6,11,9,'#492354'));
   for(let i=0;i<3;i++){
    const u=(i/3+z*.75)%1;
    alpha(1-u,()=>oval(0,2,1+u*10,1+u*7,null,'#f0a4ff',.81))
   }
   arc(-6,-12,1,-22,0,1,'#cb88ef',2.3);wash(0,1,16,13,'#bb67f8bb');
   glint(0,0,2+pulse,'#ddaaff');motes('#da96ff',7,24);return
  }
  if(k==='town_portal'){
   wash(0,0,34,39,'#457cef9b');
   oval(0,0,16,25,grad(0,-25,0,21,'#251f4e','#4279ac','#eea168','#4e3960','#23335b'),'#b7fbff',1);
   for(const i of [-1,1,0]){
    const x=i*7,y=abs(i)*7-6;
    shape([x-5,11,x-5,y,x,y-7,x+5,y,x+5,12],'#242b4c');
    box(x-1.25,y+1,2.5,3,sun);line('#f8bd7d',.57,x-5,y,x,y-7);wash(x,y+3,5,5,'#fdad5689');line('#c285604e',1,x,13,x,19-abs(i)*6)
   }
   for(let j=0;j<4;j++)at(0,0,0,()=>{
    g.scale(.65,1);g.rotate(j*PI*.5+z*.87);
    arc(-26,0,-26,-25,0,-26,j%2?ice:'#66bfff',1.78);dot(-26,0,1.42,sun)
   });
   motes('#73caff',21,32);return
  }
  const way=k.endsWith('waypoint'),on=k==='attuned_waypoint',locked=k==='locked_exit',w=way?20:26,a=way?(on?'#64eeed':'#6c9ca2'):locked?'#9995ae':'#ffce63';
  dot(0,1,w,shade(-8,-12,w,w,way?'#526771':'#594e4b'));
  dot(0,-1,w-3,shade(-6,-6,w,w,'#384051'),a,.73);
  for(let i=0;i<62;i++){
   const theta=n()*T,b=n()*(w-2),x=b*cos(theta),y=b*sin(theta);
   line(i%3?'#ffecc52a':'#191e326f',.49,x,y,x+1.82*n(),y-1.2*n())
  }
  for(let j=0;j<16;j++)at(0,0,j*T/16,()=>{
   line('#e7e4ca94',.72,0,-w+1,0,-w+3);
   if(j%4===0)jewel(0,-w+2,2.1,4.8,a)
  });
  if(way){
   for(let j=0;j<4;j++)at(0,0,j*PI/2,()=>{
    line(a,1.54,-3,-10,0,-14,3,-10);line(a,1.24,0,-14,0,-8);
    if(on)dot(0,-14+z*6%7,1.1,ice)
   });
   jewel(0,0,4.4,7,a);if(on)wash(0,0,25,25,'#5ae6f79a')
  }else if(locked){
   arc(-6,-2,-6,-19,0,-15,'#b4b5c0',2.6);arc(0,-15,6,-19,6,-2,'#b4b5c0',2.6);
   box(-9,-4,18,14,shade(0,-2,9,7,stone),a,1);dot(0,1,2,'#433442');line('#433442',1.6,0,2,0,6)
  }else{
   for(let i=0;i<2;i++)at(0,0,z*.9+i*PI,()=>{
    arc(-16,0,-16,-16,0,-16,gold,1.62);glint(-16,0,2,sun)
   });
   wash(0,0,28,28,'#ffba4ea2');line(sun,1.83,-5,-7,3,0,-5,7)
  }
 }
 if(type==='shrine'||type==='altar')votive();
 else if(type==='gate')gate();
 else if(type==='ship')vessel();
 else if(type==='chest')coffer();
 else if(type==='travel')marker();
 else throw Error('Unknown object '+k)
}
return {draw}
})();
