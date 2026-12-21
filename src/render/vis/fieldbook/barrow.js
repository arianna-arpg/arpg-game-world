import { scatter, grain } from './scatter.js';
import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Under } from './under.js';
import { Garden } from './garden.js';
import { Nether } from './nether.js';
import { Craft } from './craft.js';
import { Sight } from './sight.js';
import { Wake } from './wake.js';
import { Detail } from './motions.js';
// The Vaults. Surfaces and stonework are evaluated in world coordinates.
export const Barrow=(()=>{
const {sin,cos,PI,min,max,hypot,floor,round,abs,sqrt}=Math,T=2*PI;
const {seed,rand,noise,tone,mix,clamp}=Wild,set=s=>new Set(s.split(' '));
const kinds=set('bone_pile brazier web dead_tree weathered_statue gallows tombstone rock barrow_mound black_obelisk tallow_stump bone_cairn swamp cliff cave_entrance clay_pots secret_wall burial_urn shallow_grave lone_crypt_door door guttered_thurible puffcap_cluster briarwood ossuary_niche standing_stone rubble bone_mound rib_arch bone marrow_moult charnel_pit obsidian cinder ember_vent broken_column ruin_plinth sand water gore flesh_pod flesh_membrane vein_cluster eye_stalk clot_mound artery_stalk gas_polyp tooth_row farrow_caul blood_pool chyme_pool villus_bed gut_knuckle lash_bed weep_spring ocular_knot');
const terrain=set('swamp water cinder gore sand charnel_pit shallow_grave flesh_membrane vein_cluster blood_pool chyme_pool villus_bed lash_bed weep_spring');
const spec={
 crypt:'282936 526058 98a179 9692aa c4edc2',
 catacombs:'2a2c37 605e64 a89482 878388 ffd689',
 lone_crypt:'221f36 504968 9184a4 84799d a68cff',
 ossuary:'272130 5c5151 9e8c71 918685 f6ce92',
 kings_barrow:'202535 3b535a 8a8c7b 6e7c77 f2c275',
 wyrm_barrow:'281c2c 624044 ae6d4a 514958 ff843f',
 buried_vault:'563941 916847 d2ae71 a67759 ffc461',
 sepulcher_sands:'563e42 a47857 e7be81 b6875f 94e3ce',
 riddle_vault:'423040 806158 c39a68 916757 6debe4',
 bull_maze:'402431 864535 bf7945 885751 ffb85c',
 flesh:'351831 813344 c1665f 783a45 ffad78',
 sanguine:'31132b 701529 b24549 712d39 ff7a6a',
 gutworks:'390f25 8f3d3e bd8245 913f38 e3ee78',
 ocular:'17152e 53365e 868ca2 623653 ffba70'
};
const living=set('flesh sanguine gutworks ocular');
const tomb=set('lone_crypt kings_barrow catacombs buried_vault sepulcher_sands riddle_vault bull_maze');
function atelier(c,id,phase,forms,D,walk){
 const fin=phase===3,[lo,mid,hi,rock,light]=(phase===2&&id==='ocular'?'261b36 68364f a85672 623653 ffba70':phase===2&&id==='gutworks'?'452337 885146 be895b 913f38 e3ee78':spec[id]).split(' ').map(v=>'#'+v),organic=living.has(id);
 const wild=Wild.atelier(c,fin&&id!=='crypt'?'grassland':'gloamwood',phase,forms,D,[lo,mid,hi,mid,'#2a2330',fin&&id!=='crypt'?tone(rock,-.06):'#50604a',fin&&id!=='crypt'?tone(rock,.21):'#96a476',fin&&id==='sepulcher_sands'?'#c79c68':rock,light].map(v=>v.slice(1)).join(' '));
 const {line,shape,path,oval,dot,at,wash,lance,flake,alpha,finish}=wild.paint;
 const underworld=Under.atelier(c,id==='crypt'?'mire':'cavern',phase,forms,D);
 const old=Nether.atelier(c,id==='wyrm_barrow'?'river_of_flame':'durance',phase,forms,D);
 const court=Garden.atelier(c,'mournstead',phase,forms,D);
 const ink='#1d1524',ivory='#f2d9a5',bone='#bb8d70',gold='#dfa45b',cold='#8acac0',ox='#5c2035',pink='#f99b82';
 const arc=(x,y,u,v,X,Y,f,w)=>{c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,X,Y);finish(null,f,w)};
 const box=(x,y,w,h,f,e=ink,l=1.5)=>shape([x,y,x+w,y,x+w,y+h,x,y+h],f,e,l);
 function grad(x,y,u,v,...cols){const g=c.createLinearGradient(x,y,u,v);cols.forEach((a,i)=>g.addColorStop(i/(cols.length-1),a));return g}
 // Burial strata and anatomy lie below the gameplay objects and pool edges.
 function strata(b){
  const {x,y,w,h}=b;
  const oss=id==='ossuary',gut=id==='gutworks',o=id==='ocular';
  if(!oss&&!gut&&!o)return;
  const art=Craft.atelier(c,id,wild.paint,lo,mid,hi,rock);
  const unit=oss?86:gut?123:168;
  for(let i=floor(x/unit)-2;i<=(x+w)/unit+1;i++)for(let j=floor(y/unit)-2;j<=(y+h)/unit+1;j++){
   const n=rand(seed(i,j)+883),X=(i+.05+n()*.89)*unit,Y=(j+.05+n()*.9)*unit;
   at(X,Y,n()*T,()=>{
    if(oss){
     const density=noise(X/223,Y/146);
     if(n()*.52>density)return;
     const s=.55+n()*.65;
     c.scale(s,s);wash(0,0,64,33,'#31202baf');
     alpha(.27+density*.35,()=>{
      const count=4+floor(n()*11);
      for(let q=0;q<count;q++){
       const x=n()*68-34,y=n()*26-13;
       if(q%6===0)art.rib(x,y,n()*T,.34+n()*.47,n);
       else art.shaft(x,y,5+n()*10,n()*2,.45+n()*.36,q%2?'#d0bc94':'#b59476')
      }
      if(n()>.36)art.skull(n()*18-9,0,6+n()*4,n()*T)
     });
     for(let k=0;k<72;k++)flake(n()*96-48,n()*48-24,n()*6+1,n()*2+1,k%3?mid+'99':hi+'84',n,n()-.55);
     wash(-15,0,29,19,mid+'bb')
    }else if(gut){
     // Corrugated sacs with a wet, folded seam and a sour crust.
     const a=n()*42-21;
     wash(0,0,89,58,'#4d132da1');
     for(let j=-2;j<=2;j++){
      const V=j*6.4,D=36-abs(j)*4;
      arc(-D,V-8,4,V+a*1.4+22,D,V-14,'#48152399',7.2);
      arc(-D,V-10,4,V+a*1.4+19,D,V-16,j===0?'#40162bd9':'#ad554eb0',4.85);
      arc(-D+5,V-8,0,V+a*1.4+14,D-4,V-15,'#ffa16f73',1.47)
     }
     const U=n()*57-28,V=n()*54-27;
     wash(U,V,45,28,'#9f992573');
     for(let j=0;j<16;j++){
      const a=j*2.4,r=4+n()*19,u=U+cos(a)*r,v=V+sin(a)*r*.54,R=n()**2*6+.78;
      oval(u,v,R,R*.82,grad(u-1,v-R,u,v+R,'#d5b757ac','#91442fb8','#622731a8'),'#3f1f2986',.86);
      dot(u-R*.34,v-R*.38,R*.28,'#f7e9acbd')
     }
     for(let j=0;j<4;j++){
      const q=j*4;
      arc(U-11+q,V-6,U+q,V+31+n()*14,26,18,'#f0d3826d',.74+n()*1.38)
     }
    }else{
     // Iridescent lamellae converge on embedded nerve heads. Keep the
     // white sclera and black pupil exclusively for the tracking eyes.
     const R=44+n()*36;
     wash(0,0,R*1.69,R*1.43,'#6889967a');
     c.scale(1,.68+n()*.25);
     for(let j=0;j<72;j++){
      const a=j*T/72,H=13+n()*14,L=R*(.72+n()*.51),U=L*cos(a),V=L*sin(a);
      arc(H*cos(a+.21),H*sin(a+.21),U*.57-V*.16,V*.57+U*.16,U,V,j%4?'#24193471':'#9ccdd579',j%3?.86:1.87)
     }
     for(let j=0;j<6;j++)at(0,0,j*T/6,()=>{
      const v=n()*28-14;
      arc(6,0,47,v,87,5,'#3914369a',2.8);arc(6,-1,47,v-1,87,4,'#db688887',1.2);
      arc(46,v*.44,57,18,56,24,'#802846c9',1.4)
     });
     for(let j=0;j<3;j++){
      const R=13+j*4;
      arc(-R,0,-3,R*1.85,R,0,'#28153882',2.6);arc(-R,-1,-3,R*1.75,R,-1,'#d7a9c573',1.42)
     }
     wash(0,0,24,21,'#423059f2')
    }
   })
  }
 }
 // Scatter a single world-anchored canopy on the smooth union of the
 // neighboring footprints. Empty gaps and edges have fewer filaments.
 function carpet(b,all,lash){
  const ds=all.filter(d=>d.kind===(lash?'lash_bed':'villus_bed'));
  if(!ds.length)return;
  const pitch=lash?5:5.3,points=[];
  const x=max(b.x-42,min(...ds.map(d=>d.pos.x-1.48*d.radius))),y=max(b.y-15,min(...ds.map(d=>d.pos.y-1.4*d.radius)));
  const X=min(b.x+b.w+42,max(...ds.map(d=>d.pos.x+1.48*d.radius))),Y=min(b.y+b.h+50,max(...ds.map(d=>d.pos.y+1.4*d.radius)));
  for(let j=floor(y/pitch);j<=Y/pitch;j++)for(let i=floor(x/pitch);i<=X/pitch;i++){
   const n=rand(seed(i,j)+47),u=pitch*(i+n()*.9),v=pitch*(j+n()*.9);
   let a=0,h=0;
   for(const d of ds){
    const q=1.41-hypot(d.pos.x-u,1.19*(d.pos.y-v))/d.radius;
    if(q>a){h=a;a=q}else if(q>h)h=q
   }
   if(a<.12)continue;
   const z=a+max(0,.31-abs(a-h))*.55+.46*(noise(u/18,v/14)-.5);
   if(z<.34+n()*.25)continue;
   wash(u,v,13,9,lash?'#160f27aa':'#542431d1');
   points.push({u,v,z,n})
  }
  for(const {u,v,z,n} of points.sort((a,b)=>a.v-b.v)){
   const L=(lash?29:18)*(.38+n()*.89)*min(z,1.2);
   const U=u+L*(noise(u/44,v/45)-.52)*1.46,V=v-L,A=U+(lash?-10:6),B=v-L*.55;
   if(lash){
    oval(u,v,3,2.4,'#250f25','#bc6283',1.16);
    c.beginPath();c.moveTo(u-1.6,v);c.quadraticCurveTo(A-1.45,B,U,V);c.quadraticCurveTo(A+1.28,B,u+1.3,v);finish('#180f25');
    arc(u-.5,v-1,A-1,B,U,V,'#bb93c381',.76)
   }else{
    const r=3+n()*3;
    arc(u,v,A,B,U,V,'#491626',r+1.6);arc(u,v,A,B,U,V,n()<.25?'#ce6758':'#b04c47',r);
    oval(U,V,r*.59,r*.64,'#d48954','#662335',.79);
    arc(u-1,v-3,A-1,B,U-1,V,'#f29b789f',1.21);
    dot(U-1,V-1,r*.25,'#ffe59c')
   }
  }
 }
 function gum(n){
  wash(0,7,52,32,'#531b36e5');
  for(let i=0;i<15;i++){
   const x=n()*62-31,y=9-x*x*.012;
   arc(x,y,x+8,y+16,x+n()*16-8,y+17+n()*12,'#5018318f',2+n()*2.5)
  }
  arc(-32,-6,-2,28,32,-6,'#551732',17);arc(-32,-6,-2,26,32,-6,'#c8585c',12);
  for(let j=-3;j<=3;j++){
   const x=j*9.2,y=9-j*j*1.57,H=16+8*n()+(j%2?10:0),s=x>0?-1:1;
   at(x,y,j*.17,()=>{
    c.beginPath();c.moveTo(-5,0);c.quadraticCurveTo(-7,-H*.4,4*s,-H);
    c.quadraticCurveTo(1,-H*.74,5,-H*.32);c.lineTo(5,0);c.closePath();
    finish(grad(0,-H,3,1,'#fff2bb','#dec28c','#97594a'),ink,1.4);
    line('#fff9d2',1.25,-2,-4,-2,-H*.36,s*1.71,-H*.65);
    arc(-6,-2,0,5,6,-2,'#872b44',5);arc(-5,-3,0,2,5,-3,'#fc9381',1.4)
   })
  }
  arc(-34,1,-2,34,34,1,'#5f1936',3.6);arc(-30,3,-2,30,30,3,'#e37b70',1.82)
 }
 function orbit(d){
  const {pos:{x,y},radius:r}=d,n=rand(seed(x,y));
  at(x,y,0,()=>{
   c.scale(r/32,r/32);
   wash(0,0,57,46,'#421033e0');
   for(let j=0;j<17;j++){
    const a=j*T/17+n()*.19,L=38+n()*31;
    at(0,0,a,()=>{
     const y=n()*31-16;
     c.beginPath();c.moveTo(9,-9);c.quadraticCurveTo(L*.58,y-5,L,y*.25);c.quadraticCurveTo(L*.5,y+1,9,7);finish(grad(12,0,L,0,'#a74a6d','#74274acf','#a8596a00'));
     arc(10,0,L*.54,y,L,y*.26,'#481f439e',1.65);arc(11,-1,L*.54,y-3,L*.81,y*.54,'#de86a778',1)
    })
   }
   oval(0,-3,32,25,'#2b1224');
   for(const j of [-1,1])for(let l=0;l<2;l++){
    const Y=j*(43+l*8)-4;
    arc(-34,0,0,Y,34,-4,'#48132e',8);arc(-34,0,0,Y,34,-4,'#a84368',5);
    arc(-31,-1,-1,Y-1,30,-6,'#e88f99',1)
   }
  })
 }
 const marks=[];
 function base(b){
  const {x,y,w,h}=b,s=2,W=Math.ceil(w/s),H=Math.ceil(h/s);
  const a=document.createElement('canvas');a.width=W;a.height=H;
  const g=a.getContext('2d'),m=g.createImageData(W,H),v=m.data;
  const table=Array.from({length:256},(_,i)=>parseInt((i<128?mix(lo,mid,i/128):mix(mid,hi,i/127-1)).slice(1),16));
  const o=id==='ocular',gut=id==='gutworks',river=id==='sanguine';
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const X=x+i*s,Y=y+j*s,K=(i+j*W)*4;
   const p=noise(X/158,Y/149),q=noise(X/41,Y/39),r=noise(X/13,Y/9),grit=noise(X/4,Y/4);
   let value=.48+.59*(p-.5)+.39*(q-.5)+.23*(r-.5)+.17*(grit-.5)+.071*(grain(X,Y)-.5);
   if(organic){
    const m=gut?X+sin(Y*.024)*21:o?hypot(X-310,Y-205):river?Y+sin(.014*X)*29:X*.36+Y;
    const fold=m+q*17+p*39+r*2;
    value+=.103*sin(.115*fold)+.079*cos(.22*fold)-.15*max(0,sin(.115*fold+2))**8;
    if(gut){
     const curve=.062*(X+71*cos(Y/54+2*p)+57*q+13*r+grit*2);
     value=.45+.48*(p-.5)+.39*(r-.5)+.25*(grit-.5)+.145*cos(curve)-.27*max(0,-cos(curve))**8+.09*sin(curve*2)+.13*max(0,cos(5*curve))**7
    }
    if(o)value=.48+.62*(p-.5)+.34*(q-.5)+.21*(r-.5)+.15*(grit-.5)+.057*cos(.36*X+.18*Y+8*q+17*p)+.059*cos(36*atan(X,Y)+q);
   }else if(id==='crypt')value+=.08*cos(X*.04+q*9);
   else if(id==='wyrm_barrow')value+=.086*abs(sin(Y*.089+q*6));
   if(!fin)value=.33+.31*p;
   const col=table[clamp(round(value*255),0,255)];v[K]=col>>16;v[K+1]=col>>8&255;v[K+2]=col&255;v[K+3]=255
  }
  function atan(X,Y){return Math.atan2(Y-205,X-310)}
  g.putImageData(m,0,0);c.drawImage(a,x,y,W*s,H*s);
  if(fin&&tomb.has(id))Craft.atelier(c,id,wild.paint,lo,mid,hi,rock).pave(b,light,marks);
  else if(tomb.has(id)){
   const king=id==='kings_barrow',maze=id==='bull_maze',puzzle=id==='riddle_vault',sun=id==='sepulcher_sands',cut=id==='catacombs';
   const U=maze?54:king?96:puzzle?84:sun?88:cut?76:64,V=puzzle?84:maze?27:king?68:sun?58:cut?36:44;
   for(let j=floor(y/V);j<=(y+h)/V;j++)for(let i=floor(x/U)-1;i<=(x+w)/U+1;i++){
    const X=i*U+(king||puzzle?0:j%2*U*.5),Y=j*V,z=rand(seed(i,j)+61);
    const f=tone(mid,z()*.38-.19),chip=fin?z()*8:1;
    shape([X+1,Y+chip,X+chip,Y+1,X+U-3,Y+1,X+U-1,Y+V-4,X+U-chip,Y+V-1,X+1,Y+V-1],f+'40',lo+'bd',1.6);
    line(hi+'ac',1.24,X+2,Y+V-5,X+2,Y+chip,X+chip+2,Y+2,X+U-4,Y+2);
    if(!fin)continue;
    if(king||puzzle){
     shape([X,Y+V*.5,X+U*.5,Y,X+U,Y+V*.5,X+U*.5,Y+V],null,light+'73',1.5);
     if((i+j)%2===0)for(let k=0;k<4;k++)at(X+U*.5,Y+V*.5,k*PI*.5,()=>shape([0,0,5,-5,0,-16,-5,-5],light+'86',lo,1))
    }else if(maze){
     if(j%5===0)line(light+'8e',2,X,Y+17,X+13,Y+17,X+13,Y+8,X+40,Y+8,X+40,Y+18,X+31,Y+18)
    }else if(sun&&i%3===0||cut&&j%6===0){
     line(light+'77',1,X,Y+4,X+U,Y+4);line(light+'66',1,X,Y+9,X+U,Y+9)
    }
    if(z()<.23)line(ink+'a4',1,X+21,Y,X+18,Y+9,X+25,Y+14,X+22,Y+V*.65)
   }
  }
  if(!fin)return;
  strata(b);
  for(const [X,Y,n,i] of scatter(b,165,65,524)){
   const u=n()*3+.65;
   if(organic){
    if(i%3===0){
     oval(X,Y,u,u*.68,lo+'91',hi+'89',.74);
     if(i%6===0)dot(X-1,Y-1,.74,pink+'a9')
    }
    if(i%57===0){
     arc(X-51,Y-12,X,Y+24,X+58,Y-7,lo+'62',3.7);arc(X-51,Y-11,X,Y+26,X+58,Y-6,hi+'9a',1.4);
     arc(X,Y+7,X+12,Y+4,X+26,Y+22,lo+'7d',1.6)
    }
   }else{
    flake(X,Y,u,.72*u,i%3?lo+'99':hi+'91',n,n()*T);
    if(id==='crypt'&&i%9===0)for(let j=-1;j<=1;j++)lance(X,Y,-1.54+j*.55,3+n()*8,2.6,j?hi:'#738559',lo,.4);

    if(id==='wyrm_barrow'&&i%11===0){wash(X,Y,8,7,'#ff612369');dot(X,Y,n()*1.34,'#ffcc6b')}
   }
  }
 }
 function piece(d,pos){
  const {pos:{x,y},radius:r,kind:k}=d,n=rand(seed(x,y));
  at(x,y,0,()=>{
   c.scale(r/32,r/32);c.lineJoin=c.lineCap='round';
   if(fin&&['brazier','tombstone','altar','sarcophagus','ossuary_niche','shallow_grave','stone_coffin','blood_font','charnel_pit'].includes(k))Patina.foot(c,k,'crypt',0,8,29);
   const rim=tone(rock,.37);
   function slab(X,Y,W,H,t=0){
    at(X,Y,t,()=>{
     box(-W/2,-H,W,H,grad(0,-H,0,0,rim,rock,lo));
     shape([-W/2,-H,-W/2+4,-H-5,W/2+3,-H-5,W/2,-H],tone(rock,.52),ink,1);
     shape([W/2,-H,W/2+3,-H-5,W/2+3,-5,W/2,0],lo,ink,1);
     if(fin)line(rim,1,-W/2+2,-2,-W/2+2,-H+2,W/2-2,-H+2)
    })
   }
   function skull(u,v,R,a){
    at(u,v,a,()=>{
     c.scale(R/10,R/10);
     oval(0,-1,10,9,ivory,ink,1.42);box(-5,5,10,5,bone,ink,.8);
     for(const j of [-1,1])oval(4*j,-1,2.4,3,ink);
     shape([-1,4,0,1,2,4],ink);
     if(fin)for(let i=-1;i<=1;i++)line(ink,.73,i*2,7,i*2,10)
    })
   }
   function lightwick(X,Y,R){
    wash(X,Y,R*6,R*6,'#ffb945b3');
    shape([X-R*.56,Y,X-R*.39,Y-R*.84,X+R*.29,Y-R*1.7,X+R*.62,Y-R*.4,X+R*.27,Y],gold);
    oval(X,Y-R*.39,R*.27,R*.63,'#fff9b8')
   }
   if(fin&&k==='weep_spring')return Detail.eye(c,1.67);
   if(fin&&k==='tooth_row')return gum(n);
   if(!terrain.has(k)&&!organic){wash(6,6,45,27,ink+'d6');oval(5,5,28,11,ink+'7d')}
   if(k==='brazier'){
    for(const u of [-1,1]){
     line(ink,6,u*13,-6,u*21,17);
     line(gold,2,u*13,-6,u*21,16)
    }
    oval(0,-4,23,19,grad(0,-12,0,17,'#865034','#3a232e',ink),ink,2);
    for(let j=-2;j<3;j++){
     arc(j*10,-4,j*9,8,j*6,12,ink,4);arc(j*10,-4,j*9,8,j*6,12,gold,1.5)
    }
    oval(0,-9,23,11,'#4c1b24',gold,2);
    for(let j=0;j<16;j++)dot(n()*34-17,-4-n()*9,n()*2.4+1,j%3?'#ff7339':'#fff695');
    for(let j=-2;j<=2;j++)lightwick(j*7,-8-n()*4,9+n()*7+(2-abs(j))*3)
   }else if(k==='barrow_mound'){
    wash(0,0,49,37,lo+'ef');
    oval(0,-4,34,26,grad(-9,-31,6,14,hi,'#567050','#3c342d'),ink,1.5);
    for(let j=0;j<70;j++){
     const a=n()*T,R=29*sqrt(n()),X=R*cos(a),Y=R*.75*sin(a)-8;
     flake(X,Y,n()*5+2,n()*3+1,j%2?'#87a467':'#45563c',n,n()-.5)
    }
    oval(0,6,17,16,ink);
    for(let j=-4;j<=4;j++)at(20*sin(j*.365),7-17*cos(j*.365),j*.365,()=>{
     box(-4,-5,8,12,grad(0,-5,0,7,rim,rock,lo),ink,1)
    });
    for(let i=0;i<3;i++)slab(0,16+i*5,26+i*4,3);
    for(let j=-3;j<=3;j++)lance(j*3,-27,-PI*.5+j*.31,n()*11+6,3,hi,lo,1)
   }else if(k==='shallow_grave'){
    at(0,0,d.rot||-.32,()=>{
     wash(0,1,38,47,lo+'df');box(-15,-28,30,55,'#3c2a2c',hi,2.4);
     box(-12,-25,25,46,ink,lo,1.2);skull(-2,-17,7,-.4);
     for(let j=0;j<22;j++){
      const s=j%2?1:-1;flake(s*(11+n()*11),n()*59-29,n()*7+1,3,j%4?'#7d5b49':'#a87d5a',n,n()*T)
     }
     for(let i=0;i<5;i++)arc(-9,-6+i*4,0,-10+i*5,8,-6+i*4,bone,2)
    })
   }else if(k==='bone_mound'||k==='charnel_pit'){
    const pit=k==='charnel_pit';
    wash(0,1,51,39,lo+'e9');oval(0,0,30,23,pit?ink:'#815943',lo,2);
    if(pit)oval(0,-3,27,17,'#120b19',bone,1.37);
    for(let j=0;j<32;j++){
     const a=j*2.4,R=pit?24+n()*7:3+n()*24,X=cos(a)*R,Y=sin(a)*R*.72-(pit?0:8),B=4+n()*5;
     at(X,Y,a+PI*.5+(n()-.5)*.94,()=>{
      line(ink,4.7,-B,0,B,0);line(j%2?bone:ivory,2.7,-B,0,B,0);
      for(let s of [-1,1])dot(s*B,0,2.23,ivory,lo,.66)
     })
    }
    if(!pit)for(let i=0;i<6;i++)skull(i%3*14-15+n()*3,i<3?-16:1,7+n()*3,n()-.5);
    else{skull(1,18,7,.21);skull(-17,-17,5,-.63)}
   }else if(k==='ossuary_niche'){
    slab(0,10,56,9);slab(0,2,49,45);
    for(let i=0;i<2;i++){
     box(-21,-40+20*i,42,17,ink);for(let j=-1;j<=1;j++)skull(j*13,-32+20*i,6,(n()-.5)*.48);
     slab(0,-18+20*i,52,4)
    }
    slab(0,-42,56,6);lightwick(-21,-50,6);lightwick(18,-50,4)
   }else if(k==='door'){
    slab(0,12,62,8);
    for(let j of [-1,1]){
     box(j<0?-24:0,-39,24,44,'#795036');
     for(let i=0;i<3;i++)line('#422736',1.8,j*(5+i*6),-37,j*(5+i*6),4);
     for(let v of [-30,-5])box(j<0?-24:1,v,23,4,ink);
     slab(27*j,6,7,49);oval(6*j,-14,3,4,null,gold,1.6)
    }
    slab(0,-39,64,8)
   }else if(k==='tallow_stump'||k==='guttered_thurible'){
    if(k==='tallow_stump'){
     oval(0,3,24,18,'#b79060',ink,1.8);
     for(let i=0;i<9;i++){const u=i*.7;oval(cos(u)*20,sin(u)*15,7,5,'#ecd695')}
     box(-13,-23,26,26,'#d9b372');oval(0,-23,13,7,ivory,ink,1.4);
     for(let j=-2;j<3;j++)oval(j*5,-16,2,n()*9+3,ivory);
     line(ink,2,0,-23,2,-30);lightwick(2,-29,10)
    }else{
     for(let j of [-1,0,1]){
      const u=j*17;line(ink,4,0,-49,u,-6);line(gold,1.3,0,-49,u,-6)
     }
     oval(0,-53,6,7,null,ink,5);oval(0,-53,6,7,null,gold,2.4);
     oval(0,-5,19,15,rock,ink,2);oval(0,-9,22,7,'#442235',gold,2);
     for(let i=-2;i<=2;i++){dot(i*7,0,2,gold);dot(i*6,-9,1.6,'#ff6645')}
     if(fin)for(let j=0;j<4;j++)arc(2,-10,26+j*3,-29,3+j,-37-j*6,'#c4cde589',2.5)
    }
   }else if(k==='ruin_plinth'||k==='broken_column'){
    slab(0,13,51,10);slab(0,4,43,7);
    if(k==='ruin_plinth'){
     slab(0,-2,31,21);slab(0,-22,48,8);
     shape([-8,-15,0,-20,8,-15,0,-7],cold,ink,1);dot(0,-15,2,gold)
    }else{
     shape([-16,-4,-16,-36,-8,-43,3,-31,13,-40,16,-36,16,-4],grad(-16,0,16,0,rim,rock,lo),ink,1.8);
     for(let j=-2;j<=2;j++)line(lo,2,j*6,-28,j*6,-7);
     shape([-16,-36,-9,-47,2,-41,12,-43,16,-36,4,-29,-7,-35],rim,ink,1.6);
     line(lo,1.4,3,-34,1,-24,7,-17,3,-14)
    }
   }else if(k==='sand'){
    wash(0,2,51,43,'#dba65cfe');
    for(let i=0;i<9;i++)wash(n()*40-20,n()*28-14,26,18,i%2?'#fac77991':'#d99d4de8');
    for(let i=0;i<3;i++){
     const X=-19-n()*10,Y=11-i*10;
     c.beginPath();c.moveTo(X,Y);c.quadraticCurveTo(-3,Y-12,28,Y-5);
     c.quadraticCurveTo(6,Y-4,X+12,Y+5);c.closePath();
     finish(grad(0,Y-8,0,Y+4,'#89502f88','#b16e3d00'));
     arc(X,Y-1,-5,Y-13,27,Y-5,'#ffe39989',.77)
    }
    for(let j=0;j<120;j++)dot(n()*60-30,n()*41-21,n()*.55,j%4?'#ffde9baa':'#96663988')
   }else if(k==='weep_spring'){
    wash(0,0,43,38,'#a1cbdc7a');
    for(let j=4;j>0;j--)oval(0,0,7*j,4.7*j,grad(-9,-10,12,18,'#3e3551','#3d7388','#94d3dc'),j%2?cold:'#79a5b2',1.37);
    for(let j=-2;j<=2;j++)arc(j*3,0,-2,-25,7*j,-16,'#bdecf7c9',1.6)
   }else if(k==='flesh_membrane'||k==='vein_cluster'){
    const sheet=k==='flesh_membrane';
    if(sheet){
     const pts=Array.from({length:12},(_,i)=>{const a=i*T/12;return [cos(a)*(27+n()*7),sin(a)*(25+n()*6)]});
     path(pts,'#c7546766','#561f39a6',1.8);
     for(let i=-4;i<=4;i++)arc(-25,i*4,4,17+i*2,24,i*4-3,'#ec8c835f',1.4)
    }
    function branch(x,y,a,L,w,i){
     const X=x+cos(a)*L,Y=y+sin(a)*L;
     const U=x+(X-x)*.55+sin(a)*L*.31,V=y+(Y-y)*.55-cos(a)*L*.31;
     arc(x,y,U,V,X,Y,lo,w+.94);arc(x,y,U,V,X,Y,i%2?'#cf4155':'#ad3862',w);
     if(i)for(let j of [-1,1])branch(X,Y,a+j*(.36+n()*.58),L*.58,w*.6,i-1)
    }
    for(let i=0;i<(sheet?3:5);i++)branch(0,0,i*T/(sheet?3:5)+.6+n()*.34,18,sheet?2:4,3);
    dot(0,0,3,pink,ox,1)
   }else if(k==='tooth_row'||k==='gut_knuckle'){
    const high=k==='gut_knuckle';
    for(let j=-3;j<4;j++){
     const X=j*9,Y=8-.8*j*j;
     oval(X,Y,9,10,ox,ink,1.44);
     if(high){
      const r=22-j*j*1.5;
      oval(X,Y-r*.72,8,r,grad(X-7,Y-r,X+9,Y,hi,ox),ink,1.23);
      arc(X-6,Y-r,X,Y-r+4,X+6,Y-r,pink,1.55)
     }else{
      shape([X-6,Y,X-5,Y-11,X-3*j,Y-26-n()*12,X+5,Y-9,X+6,Y],grad(X-4,Y-19,X+6,Y,ivory,bone),ink,1.2);
      arc(X-7,Y-2,X,Y+5,X+7,Y-2,'#d86d74',3)
     }
    }
   }else if(k==='villus_bed'||k==='lash_bed'){
    const lash=k==='lash_bed';
    for(let j=0;j<36;j++){
     const X=n()*52-26,Y=j*.94-16,L=n()*18+9,U=X+sin(j*.41)*9;
     arc(X,Y,X+9,Y-L*.48,U,Y-L,ink,lash?2:5);
     if(!lash){arc(X,Y,X+9,Y-L*.48,U,Y-L,j%4?'#af5858':'#e29667',3.4);dot(U,Y-L,2.1,light)}
     else{dot(X,Y,2.6,hi,lo,1);line(ink,1,U,Y-L,U-4,Y-L-5)}
    }
   }else if(k==='artery_stalk'){
    for(let j of [-1,1]){
     const X=j*14,Y=j>0?-23:-38;
     arc(0,10,j*24,-2,X,Y,ink,21);arc(0,10,j*24,-2,X,Y,'#b22b44',17);
     arc(-3,10,j*24-5,-4,X-4,Y,pink,2);
     oval(X,Y,10,6,ink,pink,3,-j*.25);arc(X-5,Y,X-16,Y-22,X+5,Y-25,'#db2948',2.2);
     for(let i=0;i<4;i++)dot(X+n()*12,Y-16-n()*16,n()*2+1,'#e9314e')
    }
   }else if(k==='flesh_pod'||k==='gas_polyp'||k==='farrow_caul'||k==='clot_mound'){
    const clot=k==='clot_mound',gas=k==='gas_polyp',baby=k==='farrow_caul';
    const num=clot?21:gas?6:baby?1:3;
    for(let i=0;i<num;i++){
     const X=baby?0:clot?n()*45-22:cos(i*2.4)*16,Y=clot?n()*22-15:gas?i*4-29:baby?-13:-19+i*8;
     const R=clot?5+n()*8:gas?7+n()*7:baby?25:16-i*2;
     const a=clot?'#ae2844':gas?'#d8dd78':baby?'#ffd0a0':pink;
     oval(X,Y,R,R*(clot?.85:1.28),grad(X-7,Y-R,X+7,Y+R,a,clot?'#53142d':gas?'#857841':'#9b3c52',lo),ink,1.58);
     if(!gas&&!clot)for(let j=-1;j<=1;j++)arc(X,Y-R,X+j*R*1.45,Y-R*.34,X+4,Y+R,ox+'93',1.34);
     if(baby){
      oval(-6,Y-6,9,10,ox+'c8');arc(-10,Y,11,Y+24,11,Y-3,ox+'ba',7);
      arc(11,Y,14,Y-23,2,Y-9,pink,1.9)
     }
     arc(X-R*.7,Y-R*.41,X-R*.6,Y-R*.88,X,Y-R*.87,'#ffede197',2);
     if(gas){oval(X,Y-4,R*.45,R*.3,lo,light,1.17);wash(X+1,Y-21,16,15,'#dded6b63')}
    }
   }else throw Error('Unpainted vault feature '+k)
  })
 }
 const water=set('cinder swamp water'),pools=set('blood_pool gore chyme_pool');
 const graves=set('bone_cairn rubble secret_wall marrow_moult standing_stone');
 const garden=set('briarwood tombstone weathered_statue cave_entrance lone_crypt_door');
 const natural=set('puffcap_cluster rock cliff');
 const raised=set('flesh_pod artery_stalk farrow_caul gas_polyp tooth_row eye_stalk ocular_knot clot_mound gut_knuckle');
 function under(b,ds,detailOnly=false){
  if(!detailOnly)base(b);
  if(!detailOnly&&walk&&fin&&organic){
   // Seat the chamber rim just inside solid tissue. The wall, flinching
   // eyes and the pulse on the walkable floor remain native layers.
   const r=walk.cell;
   for(let X=floor(b.x/r)*r;X<b.x+b.w;X+=r)for(let Y=floor(b.y/r)*r;Y<b.y+b.h;Y+=r){
    if(!['flesh_wall','ocular_wall'].includes(walk.regionAt(X+1,Y+1)))continue;
    for(let j=0;j<4;j++){
     const a=j*PI*.5,u=X+r*.5,v=Y+r*.5;
     if(!walk.isWalkable(u+r*cos(a),v+r*sin(a)))continue;
     at(u+.5*r*cos(a),v+.5*r*sin(a),a,()=>{
      wash(4,0,r*.88,r*1.06,lo+'ac');
      arc(0,-r*.55,r*.42,0,0,r*.58,lo,5);
      arc(0,-r*.55,r*.47,0,0,r*.58,hi+'ba',2);
      if(j%2===0)arc(5,0,9,-6,14,-8,lo+'91',1.4)
     })
    }
   }
  }
  underworld.deposits(b,ds.filter(d=>water.has(d.kind)));
  for(const k of pools)Wake.pools(c,b,ds.filter(d=>d.kind===k),k);
  for(const d of ds){
   const k=d.kind;
   if(fin&&k==='ocular_knot')orbit(d);
   else if(raised.has(k)&&fin)old.socket(d);
   if(fin&&['villus_bed','lash_bed'].includes(k))continue;
   if(fin&&(k==='shallow_grave'||k==='charnel_pit')){Craft.atelier(c,id,wild.paint,lo,mid,hi,rock).piece(d);continue}
   if(terrain.has(k)&&!water.has(k)&&!pools.has(k))piece(d)
  }
  if(fin){carpet(b,ds,false);carpet(b,ds,true)}
 }
 function bottom(ds,pos){
  if(fin){
   const art=Craft.atelier(c,id,wild.paint,lo,mid,hi,rock);
   for(const d of ds)if(d.kind==='secret_wall'){
    const {pos:{x,y},radius:r}=d,n=rand(seed(x,y));
    const col=id==='buried_vault'||id==='sepulcher_sands'?'#b68b60':rock;
    at(x,y,d.dir||0,()=>{
     wash(0,0,r*1.34,r*.98,ink+'9c');
     for(let j=-1;j<=1;j++)for(let i=0;i<3;i++){
      const X=r*(j*.61+(i%2)*.18-.13),Y=r*(i-1)*.36;
      art.lump(X,Y,r*.38,r*.26,n,tone(col,n()*.24-.12))
     }
     line(lo,1.5,-r*.15,-r*.51,-r*.04,-r*.15,-r*.16,-r*.04,0,r*.3)
    })
   }
   ds=art.paint(ds.filter(d=>!terrain.has(d.kind)&&d.kind!=='secret_wall'))
  }
  underworld.bottom(ds.filter(d=>graves.has(d.kind)),pos);
  court.bottom(ds.filter(d=>garden.has(d.kind)),pos);
  wild.bottom(ds.filter(d=>natural.has(d.kind)),pos);
  old.bottom(ds.filter(d=>!terrain.has(d.kind)&&Nether.kinds.has(d.kind)&&!natural.has(d.kind)),pos);
  for(const d of ds){
   const k=d.kind;
   if(terrain.has(k)||graves.has(k)||garden.has(k)||natural.has(k)||Nether.kinds.has(k))continue;
   if(k==='bone'){
    const {x,y}=d.pos,r=d.radius;
    at(x,y,d.rot||-.6,()=>{
     line(ink,r*.29,-r,0,r,0);line(bone,r*.21,-r,0,r,0);
     for(let j of [-1,1])for(let z of [-1,1])dot(j*r,z*r*.11,r*.17,ivory,ink,1.2)
    })
   }else if(k==='eye_stalk'||k==='ocular_knot')Wake.gaze(c,d,pos);
   else piece(d,pos);
   if(raised.has(k)&&fin&&k!=='ocular_knot'&&k!=='tooth_row')old.socket(d,true)
  }
 }
 function upperArt(ds,pos){
  court.upperArt(ds.filter(d=>d.kind==='briarwood'),pos);
  if(fin)for(const d of ds)if(d.kind==='standing_stone')Sight.screen(c,d,pos,q=>Sight.paint(q,d,pos,'face'))
 }
 return {under,bottom,upperArt,marks}
}
return {kinds,terrain,atelier}
})();
