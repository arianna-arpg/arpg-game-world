import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Craft } from './craft.js';
import { Tides } from './tides.js';
// Sunlands · material studies for the World Fieldbook. All dimensions use
// game units. Ground, solids and overhead leaves are separate paint passes.
export const Sun=(()=>{
const {rand,seed,noise,mix,tone,clamp,blend,smooth}=Wild;
const {PI,sin,cos,min,max,abs,sqrt,round,floor,hypot}=Math,T=2*PI;
const palettes={
 // Shade, middle, light, earth, dark leaf, leaf, sun leaf, mineral, flower
 beach:'ba8e53 d8b469 ebd396 ba8758 164d3a 428b48 a6c854 827361 ff855c',
 peninsula:'849556 b9b961 e1ce82 b3945f 204932 599341 c1d362 8a8168 ffa55a',
 strand:'a07a54 c5a467 e1c887 93714e 444d2d 878741 d4b861 746e66 e59762',
 brine_flats:'957659 bcaa83 d6c69c a08665 4d6042 838551 a9b96d 847870 f7be78',
 mangrove_tangle:'365c4e 607748 91a450 786041 17382d 357444 98b350 6b705c e59973',
 drowned_margin:'397d7c 699d87 abc08f 90845e 144737 34745c 90b667 536669 ff8968',
 jungle:'18483d 3e7347 87a34a 8c7247 102e2b 277047 a5c846 627164 f57e6b',
 needles:'884f36 b4763c cf9f52 924a32 49422a 858235 c6ae4d a04c36 ffbd5b',
 tableland:'904c36 be7449 e8ab67 ae5934 504635 8d853e cab458 ac533b f09b50',
 desert:'ac6938 d89a4e ecc77a ce8f4e 214a3a 428052 9ab858 af6748 f27951',
 sandsea:'b57037 e0a558 f3d688 d18f48 254b40 4a7e52 9db454 ab6643 f8a74d',
 saltflat:'ac9480 d0be9f e8e0bf bd955c 425141 679064 c4bf6d 987867 f6815c',
 hivesands:'945030 bf7139 e29e53 8f552c 494128 848c4b cbbc65 8c4c32 f8bb45',
 courtland:'996644 c78b51 e1b66b a55736 3b5537 768b46 d7b753 994b33 f39146'
};
const wet=new Set('water sand tide_pool brine_sink clay_pan storm_glass swamp bog mud road chasm'.split(' '));
const top=new Set('palm giant_kelp mangrove canopy_colossus liana_veil jungle_brush verdure_face camelthorn spear_grass sun_awning'.split(' '));
const solid=new Set('coral bleached_coral kelp kelp_wrack coil_idol hull_wreck fishing_rack driftwood_wrack bone_arch bridge rotten_bridge verdure_fringe vine_coil jungle_bloom gas_pod strangler_root rock rock_spire sea_rock cliff cave_entrance cactus veld_grass termite_spire salt_pillar glass_shard charged_crystal fulgurite static_bloom dune_crest hive_spire resin_node brood_husk egg_clutch burial_urn clay_pots rubble bone_pile'.split(' '));
const kinds=new Set([...Wild.kinds,...wet,...top,...solid]);
const keyFor=(id)=>id==='jungle'?'deepwood':id==='mangrove_tangle'?'marsh':['beach','strand','peninsula','drowned_margin'].includes(id)?'meadow':'grassland';
function atelier(c,id,phase,forms,D){
 const base=Wild.atelier(c,keyFor(id),phase,forms,D,palettes[id]);
 const {shape,path,finish,oval,line,dot,at,alpha,wash,flake,lance,tuft,petalDot,puff,limb,facet,ring,flows}=base.paint;
 const [lo,mid,lit,earth,deeps,leaf,tip,stone,petal]=palettes[id].split(' ').map(q=>'#'+q);
 const fin=phase===3,sea=id==='beach'||id==='strand'||id==='peninsula'||id==='drowned_margin',jungle=id==='jungle',mang=id==='mangrove_tangle',salt=id==='saltflat'||id==='brine_flats',veld=id==='needles',erg=id==='sandsea',red=id==='tableland'||veld,arid=!(sea||jungle||mang);
 const ink=arid?'#43271d':'#1c312b',bark=arid?'#89502b':'#79502f',foam='#fff5d4',shadow=arid?'#51281e57':'#10263754';
 const grad=(x,y,u,v,...stops)=>{const g=c.createLinearGradient(x,y,u,v);stops.forEach((f,j)=>g.addColorStop(j/(stops.length-1),f));return g};
 const rect=(x,y,w,h,f,s,l)=>shape([x,y,x+w,y,x+w,y+h,x,y+h],f,s,l);
 function curve(x,y,u,v,X,Y,col,w){
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,X,Y);finish(null,col,w)
 }
 function tile(x,y,r,a,n,pigment){
  at(x,y,a,()=>{
   const w=r*(1+n()*.57);
   shape([-w,0,-.45*w,-.64*r,.43*w,-.8*r,w,.12*r,.37*w,.67*r,-.7*w,.55*r],pigment,ink+'98',.64);
   shape([-w,0,-.45*w,-.64*r,.43*w,-.8*r,-.12*w,-.1*r],tone(pigment,.35))
  })
 }
 // Irregular tessellated pans. The exposed top edge and receding clay
 // shadow are painted with the same angular vocabulary as the strata.
 function crust(b,n,scale){
  const {x,y,w,h}=b,p=[],cols=Math.ceil(w/scale)+4,rows=Math.ceil(h/scale)+4;
  for(let i=0;i<cols*rows;i++){
   const ix=floor(x/scale)+i%cols-2,iy=floor(y/scale)+floor(i/cols)-2,q=rand(seed(ix,iy)+89);
   p.push([(ix+q()*.78)*scale,(iy+q()*.78)*scale]);
  }
  for(let j=1;j<rows-1;j++)for(let i=1;i<cols-1;i++){
   const idx=i+j*cols,[X,Y]=p[idx],n=rand(seed(X,Y)+98);
   let poly=[[-scale*2,-scale*2],[scale*2,-scale*2],[scale*2,scale*2],[-scale*2,scale*2]];
   for(let r=-1;r<=1;r++)for(let k=-1;k<=1;k++){
    if(!k&&!r)continue;
    const [a,b]=p[idx+r*cols+k],u=a-X,v=b-Y,H=(u*u+v*v)*.5;
    const pts=[];
    for(let z=0;z<poly.length;z++){
     const A=poly[z],B=poly[(z+1)%poly.length],d=A[0]*u+A[1]*v-H,e=B[0]*u+B[1]*v-H;
     if(d<0)pts.push(A);
     if((d<0)!==(e<0))pts.push([blend(A[0],B[0],d/(d-e)),blend(A[1],B[1],d/(d-e))])
    }
    poly=pts
   }
   if(poly.length<3)continue;
   const strength=noise(X/114,Y/128);
   const light=id==='saltflat'?'#fff8db':'#f7d79d';
   alpha(.18+.45*strength,()=>{
    let pts=poly.map(([u,v])=>[X+u*.97,Y+v*.97]);
    path(pts,n()<.52?light+'47':lo+'45','#633e3478',1.18);
    for(let i=0;i<pts.length;i++){
     let a=pts[i],b=pts[(i+1)%pts.length];
     if((b[0]-a[0])>(b[1]-a[1]))line(light,1.3,a[0]+1,a[1]+1,b[0],b[1]+1);
     if(i===0&&n()<.38)line('#65463b85',.75,...a,blend(a[0],X,.33),blend(a[1],Y,.46),blend(a[0],X,.56),blend(a[1],Y,.58))
    }
   })
  }
 }
 function earthwork(b){
  const {x,y,w,h}=b,n=rand(778+seed(id.charCodeAt(0),id.length)),area=w*h;
  const slope=sea?.08:veld?.19:erg?.26:-.18;
  const colors=Array.from({length:129},(_,j)=>j<64?mix(lo,mid,j/64):mix(mid,lit,(j-64)/64));
  const grid=fin?3:6;
  c.fillStyle=mid;c.fillRect(x,y,w,h);
  for(let v=floor(y/grid)*grid;v<y+h;v+=grid)for(let u=floor(x/grid)*grid;u<x+w;u+=grid){
   const yy=v+u*slope+15*sin(u*.014+v*.016);
   const q=.49*noise(u/136,yy/121)+.29*noise(u/70,yy/(arid?41:61))+.14*noise(u/47,yy/(arid?15:32))+.08*noise(u/12,v/8);
   const d=arid&&!salt?sin(yy*.038+2*noise(u/80,v/180))*.055:0;
   c.fillStyle=colors[round(128*clamp(.5+(q-.5)*(fin?1.24:.81)+d))];c.fillRect(u,v,grid+1.4,grid+1.4)
  }
  if(!fin)return;
  if(salt)crust(b,n,id==='saltflat'?35:28);
  if(!salt&&arid||sea){
   const pitch=erg?60:sea?75:79;
   for(let j=floor((y-60)/pitch);j<=(y+h+60)/pitch;j++)for(let i=floor((x-60)/pitch);i<=(x+w+60)/pitch;i++){
    const n=rand(seed(i,j)+778),u=(i+n())*pitch,v=(j+n())*pitch,L=12+n()*25;
    at(u,v,-slope+(n()-.5)*.32,()=>{
     const q=2+floor(n()*6);
     for(let j=0;j<q;j++){
      const a=j*4.6,d=L*(sin((j+.9)*PI/(q+1))*.76+.24);
      curve(-d,a,0,a+4,d,a,ink+'20',1.1);curve(-d,a-1.3,0,a+2.6,d,a-1.3,foam+'4b',1)
     }
    })
   }
  }
  const pitch=jungle||mang?24:37;
  for(let j=floor((y-48)/pitch);j<=(y+h+48)/pitch;j++)for(let ix=floor((x-48)/pitch);ix<=(x+w+48)/pitch;ix++){
   const n=rand(seed(ix,j)+238),X=(ix+n())*pitch,Y=(j+n())*pitch,q=n();
   for(let i=0;i<6;i++){
    let a=X+(n()-.5)*37,b=Y+(n()-.5)*32;
    if(jungle||mang){
     lance(a,b,T*n(),n()*9+3,1.95,(i===2?earth:i%2?tip:deeps)+'80');
     if(q<.085&&i===0)tuft(a,b,6+n()*6,n);
    }else{
     flake(a,b,2+n()*9,1+n()*3,(i%3?lo:lit)+'63',n,-slope);
     if(i<3&&q<.32)tile(a,b,.57+n()*1.9,n(),n,i?stone:lit)
    }
   }
   if((veld||id==='peninsula')&&q<.43)tuft(X,Y,5+n()*9,n,true);
   if(sea&&q>.953){
    const r=n()*2.7+1.5;
    at(X,Y,n()*T,()=>{
     oval(1,1,r*.72,r,shadow);
     shape([0,r,-r,-.35*r,-.45*r,-r,.4*r,-r,r,-.42*r],foam,'#956649',.6);
     for(const t of [-.35,.24])line('#c18f61',.51,0,r,t*r,-r*.66)
    })
   }
  }
  for(let j=floor((y-3)/10);j<=(y+h+3)/10;j++)for(let i=floor((x-3)/10);i<=(x+w+3)/10;i++){
   const n=rand(seed(i,j)+231);oval((i+n())*10,(j+n())*10,n()*1.2+.37,.4+n()*.57,n()>.47?ink+'39':'#fff5c770')
  }
 }
 // Water is sampled relative to the outermost connected bank. The colored
 // shallows, foam and flecks run along that edge, never around each stamp.
 function bed(b,ds,k){
  if(!ds.length)return;
  if(fin&&(k==='water'||k==='tide_pool'))return Tides.surface(c,id,b,ds,k);
  if(['bog','mud','swamp','road','chasm'].includes(k)){flows(b,ds,k);return}
  const water=k==='water',pool=k==='tide_pool',burn=k==='brine_sink',pan=k==='clay_pan',glass=k==='storm_glass',sand=k==='sand'||pan;
  const color=pan?['#bc8147','#a26139','#854734']:sand?[earth,mix(mid,lit,.56),lit]:burn?['#fff7d7','#bfce69','#477758']:glass?['#c2cec1','#637c8c','#273e5b']:pool?['#ffeab6','#62c4b8','#236772']:mang?['#9c9c59','#578873','#21525a']:id==='drowned_margin'?['#b6ddbd','#45a5a0','#163e64']:id==='peninsula'?['#e3d89a','#52cbbd','#1d7494']:['#f8ecc0','#63c6b6','#206e8b'];
  const W=Math.ceil(b.w),H=Math.ceil(b.h),f=new Float32Array(W*H).fill(-20),n=rand(429+seed(ds[0].pos.x,ds[0].pos.y));
  for(const d of ds){
   const x=d.pos.x-b.x,y=d.pos.y-b.y,r=d.radius;
   for(let v=max(0,floor(y-r-14));v<min(H,y+r+14);v++)for(let u=max(0,floor(x-r-14));u<min(W,x+r+14);u++){
    const i=v*W+u,q=r-sqrt((u-x)**2+(v-y)**2),a=f[i],s=max(0,12-abs(q-a));
    f[i]=max(a,q)+s*s/48
   }
  }
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const g=canvas.getContext('2d'),im=g.createImageData(W,H),d=im.data;
  for(let i=0;i<f.length;i++)if(f[i]>1)f[i]=128;
  for(let v=1;v<H;v++)for(let u=1;u<W-1;u++){let j=u+v*W;f[j]=min(f[j],1+f[j-1],1+f[j-W],1.41+min(f[j-W+1],f[j-W-1]))}
  for(let v=H-2;v>=0;v--)for(let u=W-2;u>0;u--){let j=u+v*W;f[j]=min(f[j],1+f[j+1],1+f[j+W],1.41+min(f[j+W+1],f[j+W-1]))}
  const colors=Array.from({length:129},(_,j)=>{
   const split=water?19:pool?4:9;
   const hex=fin?j<split?mix(color[0],color[1],j/split):mix(color[1],color[2],smooth(clamp((j-split)/(water?80:pool?16:27)))):j<3?color[0]:mix(color[1],color[2],.43);
   const a=parseInt(hex.slice(1),16);return [a>>16,a>>8&255,a&255]
  });
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const i=x+y*W;if(f[i]<-13)continue;
   const u=x+b.x,v=y+b.y,j=noise(u/28,v/24),z=noise(u/33,v/6),q=noise(u/7,v/5),h=f[i]+(fin?(j-.5)*7+(q-.5)*2.4:0);
   if(h<-11)continue;
   let a=1,[R,G,B]=colors[clamp(round(h),0,128)],m=fin?(z-.5)*14+(j-.5)*15+(q-.5)*7:0;
   if(sand){a=smooth(clamp((h+9)/24))*(pan?.95:.72)}
   else if(h<0){a=clamp((h+11)/11)*.53;R=burn?237:109;G=burn?224:99;B=burn?192:69}
   else if(fin){
    if(water||pool){
     const t=abs(h-4-2*sin(v*.15+u*.097));
     if(h<1.35||t<1.3&&z>.36||abs(t-4)<1&&q>.61)m+=53;
     const shimmer=sin(.083*u+1.6*sin(.13*v)+j*5)+cos(v*.19+z*4+2*sin(.071*u));
     if(shimmer>1.5)m+=(shimmer-1.5)*61;
    }else if(burn)m+=h<4&&q>.34?34:12*sin(h*.65);
    else m+=10*sin((u-v)*.49)
   }
   d[i*4]=R+m;d[i*4+1]=G+m;d[i*4+2]=B+m;d[i*4+3]=a*255
  }
  g.putImageData(im,0,0);c.drawImage(canvas,b.x,b.y);
  if(!fin)return;
  for(let j=0;j<W*H/56;j++){
   const u=floor(n()*W),v=floor(n()*H),X=u+b.x,Y=v+b.y,h=f[u+v*W];
   if(h<-3)continue;
   if(sand){
    if(n()<.35)flake(X,Y,n()*5+1,1,n()<.5?lo+'7e':foam+'7f',n,-.18);
    if(pan&&n()<.18)line('#6b392caf',.8,X-4,Y,X,Y+3,X+6,Y);
   }else if(burn){
    if(h<5)flake(X,Y,3+n()*5,1.5,n()>.4?foam:'#c3a877',n,n()*PI);
    else if(n()<.32){const r=n()*2.9;dot(X,Y,r,'#767d3d','#e5ed99',.81);dot(X-r*.35,Y-r*.25,.7,foam)}
   }else if(glass){
    if(h>3&&n()<.29)line('#b2def2aa',1,X-5,Y,X+1,Y-5,X+3,Y-5,X+6,Y-9)
   }else if(h<5){
    if(n()<.4)tile(X,Y,n()*2.4+.6,n(),n,h<0?stone:'#e3dcc1');
    else dot(X,Y,n()*1.7,'#fffde9ca')
   }else if(n()<.34){
    let s=1+n()*min(10,h*.85);line('#d4fffaae',.85,X-s,Y,X,Y-.74,X+s,Y);
    if(n()<.2)line('#e1fffa99',1,X,Y+2,X+s*.7,Y+2)
   }else if(h<23&&n()<.1)oval(X,Y,n()*3+1,1.6,'#26585e52')
  }
 }

 // Wind ripples follow the laid rotation. A weighted signed slope across
 // neighboring stamps joins their crests without covering the walking lanes.
 function dunes(b,ds){
  if(!ds.length)return;
  const W=Math.ceil(b.w),H=Math.ceil(b.h),z=new Float32Array(W*H),weight=new Float32Array(W*H),cov=new Float32Array(W*H);
  for(const d of ds){
   const x=d.pos.x-b.x,y=d.pos.y-b.y,r=d.radius,a=d.rot||0,A=cos(a),B=sin(a);
   for(let v=max(0,floor(y-r*1.47));v<min(H,y+r*1.47);v++)for(let u=max(0,floor(x-r*1.47));u<min(W,x+r*1.47);u++){
    const X=((u-x)*A+(v-y)*B)/r,Y=(-(u-x)*B+(v-y)*A)/r,L=X*X*.61+(Y-.05)**2;
    if(L>=1)continue;
    const k=u+W*v,t=(1-L)**2;cov[k]=max(cov[k],clamp(2.15-2.15*L));weight[k]+=t;z[k]+=t*(Y-.095*X*X)
   }
  }
  const mat=document.createElement('canvas');mat.width=W;mat.height=H;
  const g=mat.getContext('2d'),p=g.createImageData(W,H),bytes=p.data;
  const colors=Array.from({length:256},(_,j)=>{
   const v=parseInt((j<126?mix(tone(earth,-.41),mid,j/126):mix(mid,tone(lit,.63),(j-126)/129)).slice(1),16);
   return [v>>16,v>>8&255,v&255]
  });
  for(let i=0;i<z.length;i++){
   if(!weight[i])continue;
   const x=b.x+i%W,y=b.y+floor(i/W),d=z[i]/weight[i]+.105+noise(x/68,y/68)*.045;
   const l=d<0?min(1,1+d*1.45):max(0,1-d*1.24);
   let shade=d<0?132+110*l:132-106*l;
   if(fin){
    shade+=d>0?9*sin(d*48+x*.07+y*.098):9*sin(d*88+x*.06);
    if(abs(d)<.032)shade=255
   }
   const [r,g,bv]=colors[clamp(round(shade),0,255)];bytes[i*4]=r;bytes[i*4+1]=g;bytes[i*4+2]=bv;bytes[i*4+3]=255*smooth(cov[i])*clamp(l*1.69)
  }
  g.putImageData(p,0,0);c.drawImage(mat,b.x,b.y)
 }
 function fan(x,y,angle,L,n,col,palm=false){
  const bend=(n()-.5)*.55*L;
  at(x,y,angle,()=>{
   const m=fin?12:6,axis=t=>bend*t*t,span=t=>L*(palm?.185:.26)*sin(PI*(.09+t*.9))**.68;
   for(let s of [-1,1]){
    const points=[[0,0]];
    for(let j=1;j<m;j++){
     const t=j/m,u=t*L,dx=L/m,b=span(t)*s*(.78+n()*.35);
     points.push([u+dx*.75,axis(t)+b]);
     if(fin&&(palm||n()>.68))points.push([u-.24*dx,axis(t)+b*(palm?.24:.52)])
    }
    points.push([L,bend]);for(let j=m-1;j>=0;j--)points.push([L*j/m,axis(j/m)]);
    path(points,s<0?tone(col,.19):col,tone(col,-.55),clamp(L*.021,.48,1.3))
   }
   curve(0,0,L*.5,0,L,bend,tone(col,.41),max(.68,L*.033))
  })
 }
 function rope(x,y,u,v,X,Y,r,col){
  curve(x,y,u,v,X,Y,ink,2*r+1.6);curve(x,y,u,v,X,Y,col,2*r);
  if(fin)curve(x-.7,y-.3,u-1,v-1,X-.4,Y-.4,tone(col,.31),r*.61)
 }
 function fronds(d,n){
  const {pos:{x,y},radius:r,kind:k}=d,old=k==='canopy_colossus',palm=k==='palm',broad=k==='camelthorn'||k==='mangrove',dense=k==='verdure_face'||k==='jungle_brush';
  const a=(d.rot||0)+T*n(),q=mix(leaf,tip,n()*.23);
  if(palm){
   const X=x+.18*r,Y=y-.31*r;
   for(let i=0;i<9;i++)fan(X,Y,a+T*(i+n()*.4)/9,r*(1.04+n()*.54),n,tone(q,cos(a+i*.69)*-.12-.16),true);
   for(let i=0;i<5;i++)fan(X,Y,a+T*i/5+.5,r*(.65+n()*.38),n,mix(q,tip,.43+n()*.26),true);
   for(let i=0;i<3;i++)dot(X+cos(a+i*2.1)*r*.13,Y+sin(a+i*2.1)*r*.13,r*.118,i?'#966033':'#be823c',ink,.79);
   return
  }
  if(broad||old){
   const camel=k==='camelthorn',m=old?10:7;
   for(let j=0;j<m;j++){
    const t=a+j*T/m,h=.48+n()*.36,U=x+r*h*cos(t)*(camel?1.32:1),V=y+r*h*sin(t)*(camel?.78:1);
    limb(x,y,U,V,r*.123,r*.046,bark)
   }
   for(let j=0;j<m+1;j++){
    const t=a+j*T/m,h=j===m?0:.45+n()*.29,
     X=x+r*h*cos(t)*(camel?1.32:1),Y=y+r*h*sin(t)*(camel?.78:1),s=r*(.39+n()*.29),
     f=tone(q,-.11*sin(t)-.11*cos(t)-.03+n()*.13);
    puff(X,Y,s,n,f);
    if(fin)for(let l=0;l<(old?9:6);l++){
     const tx=X+cos(t+l)*s*.67,ty=Y+sin(t+l)*s*.56;
     if(old)fan(tx,ty,t+l,s*.69,n,mix(f,tip,.27));
     else{
      lance(tx,ty,t+l,s*.58,s*.31,l%2?tip:tone(f,.22),deeps,.53);
      if(camel&&l%3===1)dot(tx,ty,1.56,'#e9b946')
     }
    }
    if(!camel&&fin&&j%3===0)for(let l=0;l<3;l++){
     const u=X+s*(n()-.5),v=Y+s*.28;
     curve(u,v,u-3,v+s*.76,u+1,v+s*(.71+n()*.72),l?deeps:tip,1.3)
    }
   }
  }else if(dense){
   for(let i=0;i<10;i++)fan(x,y,T*(i+n()*.37)/10+a,r*(.63+n()*.61),n,mix(deeps,leaf,n()*.82));
   for(let i=0;i<5;i++)fan(x+.06*r,y-.04*r,a+i*T/5,r*(.4+n()*.37),n,mix(leaf,tip,k==='jungle_brush'?.51:.24));
   if(fin&&k==='jungle_brush')for(let j=0;j<3;j++)petalDot(x+r*.31*cos(a+j),y+r*.49*sin(a+j),2.31,'#ff9b5b',n)
  }
 }
 function trunk(d,n){
  const {kind:k,radius:r,pos:{x,y}}=d;
  if(k==='palm'){
   for(let j=0;j<6;j++)limb(x,y,x+r*.52*cos(j),y+r*.55*sin(j),r*.135,.5,bark);
   for(let j=0;j<7;j++){
    const u=x+j*r*.03,v=y-j*r*.058;
    oval(u,v,r*(.24-.01*j),r*.17,j%2?bark:'#a77141',ink,.86);
    line('#e6b65e',.77,u-r*.12,v-1,u+.04*r,v-r*.1)
   }
   for(let j=0;j<3;j++)dot(x+r*(.19+cos(j*2)*.105),y+r*(-.36+sin(j*2)*.122),r*.093,'#a6743d',ink,.64)
  }else if(k==='mangrove'||k==='canopy_colossus'||k==='camelthorn'){
   const stilts=k==='mangrove',old=k==='canopy_colossus',m=old?9:7;
   for(let i=0;i<m;i++){
    const a=(i+n()*.55)*T/m,h=r*(.69+n()*(stilts?.56:.33));
    at(x,y,a,()=>{
     const v=(n()-.5)*r*.65;
     if(stilts)oval(h,0,r*.29,r*.13,'#23252477','#a2ccaa',.77);
     if(fin&&i%2)rope(.52*h,.42*v,.62*h,-r*.29,h*.76,-r*.34,r*.048,bark);
     rope(0,0,h*.66,v,h,0,r*(old?.092:.067),bark);
     if(old)shape([0,-r*.21,h*.48,v*.48,h,0,h*.51,v*.52+r*.07,0,r*.17],'#906439',ink,.83);
     if(fin)lance(h*.38,v*.33,i,h*.22,r*.093,tip)
    })
   }
   oval(x,y,r*.29,r*.24,bark,ink,1.35);
   for(let j=0;j<4;j++)limb(x,y,x+r*.44*cos(j*1.74),y+r*.45*sin(j*1.74),r*.121,r*.047,tone(bark,.07*j))
  }else if(k==='sun_awning'){
   for(const u of [-1,1])for(const v of [-1,1])dot(x+u*r*.87,y+v*r*.61,2.7,bark,ink,1.3)
  }else{
   for(let i=0;i<7;i++)lance(x,y,i*.92,r*(.39+n()*.34),r*.29,i%2?leaf:deeps,ink,.83);
   if(k==='spear_grass')for(let i=0;i<11;i++)tuft(x+(n()-.5)*r*1.43,y+(n()-.5)*r,r*.32,n,true)
  }
 }
 function kelp(d,n){
  const {pos:{x,y},radius:r,kind:k}=d,great=k==='giant_kelp',dry=k==='kelp_wrack';
  const m=great?8:dry?5:7;
  for(let j=0;j<m;j++){
   const t=great?j*T/m:(dry?-.35:-1.05)+(n()-.5)*(dry?2.5:1.62);
   const h=r*(great?1.08+n()*.29:.56+n()*.58);
   at(x+(n()-.5)*r*(dry?.89:.44),y+(n()-.5)*r*.31,t,()=>{
    const p=[],f=dry?mix('#75512e','#ba954c',n()):mix('#124939','#699851',n()*.88),a=n()*T;
    for(let s of [-1,1])for(let j=0;j<12;j++){
     const u=s<0?j/11:1-j/11,v=h*sin(8*u+a)*.125;
     p.push([h*u,v+s*h*(.04+.07*sin(u*PI))*(.62+n()*.64)])
    }
    path(p,f,ink,.76);
    if(fin){const pts=[];for(let i=0;i<11;i++)pts.push(i*h*.09,h*sin(8*i*.09+a)*.125);line(tone(f,.41),.79,...pts)}
    if(great)for(let l of [.35,.67,.85])lance(h*l,h*sin(8*l+a)*.125,l===.67?.91:-1,h*.36,h*.14,tone(f,l===.67?.26:.14),ink,.73);
    if(!dry&&j%2)dot(h*.66,h*sin(5.28+a)*.125,r*.077,'#b2953c',ink,.6)
   })
  }
 }
 function thorn(d,n){
  const {pos:{x,y},radius:r,kind:k}=d,root=k==='strangler_root',curtain=k==='liana_veil',coil=k==='vine_coil',b=root?bark:leaf;
  for(let j=0;j<(root?4:curtain?9:5);j++){
   const a=curtain?PI*.52:(d.rot||0)+j*T/(root?4:5),h=r*(.82+n()*.43);
   at(x+(curtain?(j-4)*r*.23:0),y-(curtain?r*.8:0),a,()=>{
    const L=h*(curtain?1.64:1),v=h*(n()-.52)*1.26,q=root?r*.154:curtain?1.12:1.9;
    rope(0,0,L*.43,v,L,-v*.17,q,b);
    if(root){shape([0,-r*.21,L*.58,v*.5,L,-v*.17,L*.51,v*.5+r*.117,0,r*.28],'#795532',ink,.87);
     line('#c19757',1.32,0,-r*.14,L*.52,v*.48,L,-v*.17)}
    if(coil)oval(L*.87,-v*.16,r*.22,r*.18,null,tip,1.84);
    if(fin)for(let i=0;i<6;i++){
     const t=.08+i*.15,U=t*L,V=v*(2*t*(1-t)-.17*t*t);
     lance(U,V,i%2?1:-1,r*(.14+n()*.22),r*.12,i%2?tip:leaf,ink,.42);
     if(curtain&&n()<.11)petalDot(U,V,1.9,'#f7a0ce',n)
    }
   })
  }
 }
 function herbs(d,n){
  const {kind:k,radius:r,pos:{x,y}}=d;
  if(k==='jungle_bloom'||k==='gas_pod'){
   const bloom=k==='jungle_bloom',col=bloom?'#95ffc6':'#cfdb57';
   for(let j=0;j<7;j++)lance(x,y,j*T/7,r*1.04,r*.53,j%2?leaf:deeps,ink,.97);
   if(bloom){
    if(fin)for(let j=0;j<6;j++)lance(x,y,.78+j*T/6,r*1.23,r*.48,'#944142',ink,.76);
    for(let i=0;i<8;i++)lance(x,y,i*T/8+.33,r*.84,r*.38,i%2?'#d7584c':'#ff9661',ink,.69);
    wash(x,y,1.14*r,1.1*r,col+'63');dot(x,y,r*.37,'#275548',ink,.6);
    for(let j=0;j<6;j++)dot(x+r*.27*cos(j*T/6),y+r*.27*sin(j*T/6),r*.091,col)
   }else{
    for(let j=0;j<4;j++){
     const u=x+cos(j*2)*r*.41,v=y+sin(j*2)*r*.42;
     oval(u,v,r*.36,r*.49,j%2?'#8b9d31':'#637828',ink,1.1);oval(u,v-r*.21,r*.15,r*.121,'#36402c',col,.64);
     if(fin){
      curve(u-r*.27,v-.23*r,u-r*.31,v+r*.02,u-.13*r,v+.31*r,'#c4cb54',1.09);
      for(let j=0;j<4;j++)dot(u+n()*r*.22,v+n()*r*.31,.053*r,'#cedf89')
     }
    }
   }
  }else if(k==='cactus'){
   for(let j=0;j<4;j++){
    const t=j*2.36+n()*.7,U=x+(j?r*.71*cos(t):0),V=y+(j?r*.64*sin(t):0),R=r*(j?.29+n()*.17:.62);
    dot(U+1,V+2,R,deeps,ink,1.26);dot(U,V,R*.93,leaf,ink,.94);
    for(let h=0;h<9;h++)at(U,V,h*T/9,()=>{
     lance(0,0,0,R*.98,R*.34,h%2?mix(leaf,tip,.59):mix(leaf,tip,.3),deeps,.58);
     if(fin){line('#f3db99',.81,R*.84,0,R*1.08,1);dot(R*.51,0,.62,foam)}
    });
    if(j===3){petalDot(U,V,r*.24,'#fb6041',n);petalDot(U-.15*r,V+.22*r,r*.11,'#ffcd67',n)}
   }
  }else{
   for(let j=0;j<r*.57;j++){
    const u=x+(n()-.5)*r*1.54,v=y+(n()-.5)*r*1.45,L=(n()*.56+.48)*r;
    tuft(u,v,r*.41,n,true);
    if(k==='spear_grass'){
     line('#796136',1.1,u,v,u+L*.32,v-L*.89);lance(u+L*.25,v-L*.7,-1.17,L*.4,2.7,'#f1d97a','#8b673c',.48)
    }
   }
  }
 }

 function coral(x,y,r,n,bleach){
  const stem=bleach?'#beab86':'#c25453',end=bleach?'#fff1ce':'#ffaf7c',shade=bleach?'#72503a':'#6c3341';
  for(let i=0;i<4;i++)facet(x+cos(i*1.7)*r*.44,y+sin(i*1.7)*r*.36,r*.45,n,bleach?'#9a8265':'#556565');
  function bough(X,Y,t,L,R,h){
   const u=X+L*cos(t),v=Y+L*sin(t);
   line(shade,2*R+1.34,X,Y,u,v);line(h===0?end:stem,2*R,X,Y,u,v);
   if(fin)line(end,max(R*.65,.65),X-.65,Y-.67,u-.7,v-.7);
   if(!h){dot(u,v,1.08*R,end);return}
   for(let dir of [-1,1])bough(u,v,t+dir*(.31+n()*.52),L*(.48+n()*.42),R*.67,h-1)
  }
  for(let j=0;j<5;j++)bough(x,y+.09*r,PI*(.79+(j+n()*.54)*.315),(.28+n()*.24)*r,r*.101,fin?3:1)
 }
 function sediment(d,n){
  const {pos:{x,y},kind:k,radius:r}=d;
  if(k==='cave_entrance'){
   for(let i=0;i<8;i++){
    const a=PI*(1+i/7);
    facet(x+r*.87*cos(a),y+r*.8*sin(a)+.26*r,.49*r,n,tone(stone,.15*n()))
   }
   c.beginPath();c.moveTo(x-.74*r,y+.45*r);c.quadraticCurveTo(x-.57*r,y-.72*r,x+.08*r,y-.63*r);c.quadraticCurveTo(x+r*.78,y-.48*r,x+.74*r,y+.45*r);c.closePath();
   finish(grad(x,y-r*.6,x,y+r*.52,'#141215','#2c1e1b','#775031'),ink,1.7);
   for(let j=0;j<4;j++)tile(x+(n()-.5)*r*1.63,y+r*.6,r*.16,n(),n,stone);
   if(fin){for(let i=0;i<6;i++){
    const u=x+(i-2.5)*r*.177,v=y-r*.52+abs(i-3)*r*.047;
    shape([u-.11*r,v-.16*r,u+.12*r,v-.18*r,u+r*.03,v+r*(.022+.24*n())],tone(stone,-.14-n()*.38),ink,.71)
   }
   wash(x,y+.32*r,r*.82,r*.39,'#ffae454a');line('#f5b958',1.4,x-.38*r,y+.35*r,x,y+.22*r,x+.35*r,y+.35*r)}
   return
  }
  if(k==='cliff'){
   const count=fin?2+floor(n()*3):3;
   for(let i=0;i<count;i++)butte(x+(i/(count-1)-.5)*r*1.22,y+r*(n()-.5)*.38,r*((fin?1.35/count:.49)+n()*.31),n,fin?.61+n()*.64:1);
   return
  }
  const def=D[k],spec=def?.placement?.rockForm||def?.params||{};
  for(const m of forms.rockFormBodies(forms.rockSeedOf(x,y),r,spec)){
   const a=d.dir??d.rot??0,X=x+cos(a)*m.cx-sin(a)*m.cy,Y=y+sin(a)*m.cx+cos(a)*m.cy,R=m.r,N=rand(m.seed);
   if(k==='sea_rock'||sea||mang){
    facet(X,Y,R,N,k==='sea_rock'?'#496066':stone);
   }else butte(X,Y,R,N,k==='rock_spire'?1.57:0)
  }
 }
 function butte(x,y,r,n,dip){
  const col=tone(stone,(n()-.49)*.19),m=7+floor(n()*3),a=n()*T,p=[],Q=[],H=dip||.38+n()*.34;
  const size=dip>1?.43:(.58+n()*.28);
  for(let j=0;j<m;j++){
   const t=a+(j+n()*.29)*T/m,u=cos(t)*r*(.78+n()*.21),v=sin(t)*r*(.65+n()*.18);
   p.push([x+u,y+v+r*.26]);Q.push([x+u*size-r*.095,y+v*size-r*H*.57])
  }
  path(p,tone(col,-.45),ink,clamp(r*.06,.83,2));
  for(let j=0;j<m;j++){
   const a=p[j],b=p[(j+1)%m],d=Q[j],e=Q[(j+1)%m];
   const value=-.21-(a[0]+b[0]-2*x)*.16/r+(n()-.42)*.18;
   const face=[a,b,e,d];
   path(face,tone(col,value),ink+'b5',clamp(r*.038,.59,1.46));
   if(fin){
    const pt=(a,b,v)=>a.map((x,j)=>blend(x,b[j],v));
    for(let [v,S] of [[.24,.07],[.43,-.19],[.78,.26]]){
     const u=pt(a,d,v),w=pt(b,e,v);
     line(tone(col,value+S),max(.78,r*.066),...u,...w)
    }
    if(n()>.52)path([pt(b,e,.43),e,pt(e,d,.46)],tone(col,value-.21));
    if(r>18&&j%2){
     const u=pt(d,e,n()*.33+.34);
     line(tone(col,value-.41),.94,...u,...pt(u,a,.33),...pt(u,b,.36),...pt(u,b,.62))
    }
   }
  }
  path(Q,tone(col,.32),tone(col,-.33),max(.71,r*.044));
  if(fin){
   let j=0;
   for(const u of Q){
    let X=Q[(j+1)%m];if(u[1]+X[1]<2*y-r*H)line(tone(col,.78),max(.83,r*.059),...u,...X);j++
   }
   c.save();path(Q);c.clip();
   for(let j=0;j<13;j++)flake(x+(n()-.5)*r,y+(n()-.5-H*.62)*r,r*.17,r*.064,j%3?col+'ba':'#fff2c68a',n,-.16);
   let u=Q[floor(n()*m)],v=y-r*H*.56;
   line(ink+'98',1.1,...u,blend(u[0],x,.65),v+r*.06,x-.21*r,v-r*.1,x+.12*r,v);
   c.restore()
  }
 }
 function mineral(d,n){
  const {pos:{x,y},radius:r,kind:k}=d;
  if(k==='termite_spire'||k==='hive_spire'){
   if(fin)Patina.foot(c,k,'shell',x,y,r);
   const hive=k==='hive_spire',clay=hive?'#883d25':'#bc6133';
   for(let j=0;j<6;j++){
    const t=j*1.11;
    shape([x-.2*r,y-r*.44,x+.68*r*cos(t),y+.68*r*sin(t),x+r*cos(t+.26),y+r*sin(t+.26),x,y+.47*r],tone(clay,-.26),ink,1)
   }
   for(const [dx,dy,m] of [[-.47,.32,.47],[.43,.12,.58],[0,0,1]]){
    const R=r*m;
    at(x+r*dx,y+r*dy,dx*.41,()=>{
     const g=grad(-R*.65,0,R*.63,0,tone(clay,.13),clay,tone(clay,-.48));
     shape([-.59*R,.63*R,-.42*R,-.19*R,-.39*R,-R,-.26*R,-R*1.32,.34*R,-R*1.24,.45*R,-R*.17,.73*R,.58*R,0,.74*R],g,ink,1);
     for(let j=0;j<4;j++){
      const h=R*(.42-j*.45),s=R*(.68-j*.08);
      if(hive){
       shape([-s,h-.13*R,0,h+.16*R,s,h-.13*R,s*.67,h+.13*R,0,h+.34*R,-s*.79,h+.13*R],tone(clay,.08*j),ink,.9);
       if(fin)line('#e89435',.86,-s*.74,h+.07*R,0,h+.26*R,s*.78,h+.09*R)
      }else curve(-s*.86,h,0,h+.25*R,s*.76,h-.1*R,tone(clay,.21),1.31)
     }
     oval(0,-R*1.24,R*.35,R*.193,tone(clay,-.74),tone(clay,.48),1.24);
     if(fin){
      for(let j=0;j<16;j++){
       let y=R*(n()*1.69-1.09),x=R*(n()-.5)*(.79+.17*y/R);
       flake(x,y,R*.081,R*.045,j%2?'#ffe09552':'#491b1b90',n,-.25)
      }
      if(hive)for(let q of [-1,1]){
       shape([q*R*.6,.48*R,q*R*.95,-.24*R,q*R*.51,.05*R],tone(clay,.11),ink,.72);
       line('#e59242',.74,q*R*.78,-R*.095,q*R*.55,.34*R)
      }
     }
     if(hive){dot(0,-R*1.23,R*.129,'#ffba43');if(fin)wash(0,-1.22*R,R*.5,R*.54,'#ff942996')}
     else for(let j=0;j<5;j++)oval((n()-.5)*R*.59,(n()-.55)*R*1.44,.073*R,.126*R,'#492219')
    })
   }return
  }
  if(k==='fulgurite'||k==='static_bloom'){
   if(k==='fulgurite'){
    // A lightning strike leaves a tapering hollow tube under the crust.
    const branch=(x,y,t,L,s,depth)=>at(x,y,t,()=>{
     const f=.09+n()*.19,z=n()>.5?-1:1,h=L*f*z;
     const coords=[0,0,.32*L,h*.41,.55*L,h,.72*L,-.14*h,L,0];
     line('#4f3830',s*1.52,...coords);
     line(depth?'#ddaf72':'#fff6c7',s,...coords);
     if(fin){
      line('#fff8d2',s*.32,0,-s*.31,.32*L,h*.41-s*.31,.55*L,h-s*.3,.72*L,-.14*h-s*.2,L,-s*.23);
      if(depth<2)branch(.55*L,h,z*(.44+n()*.55),L*(.37+n()*.24),s*.47,depth+1);
      if(!depth)branch(.72*L,-.14*h,-z*(.47+n()*.58),L*.52,s*.35,1)
     }
    });
    for(let i=0;i<5;i++)branch(x,y,(i+n()*.6)*T/5,r*(.55+n()*.49),r*(.082+n()*.04),0);
    oval(x,y,.244*r,.197*r,'#543428','#ffd887',1.57);
    oval(x,y-.017*r,.16*r,.121*r,'#1e2930','#a47857',.77);
    curve(x-.127*r,y+.107*r,x,y+.15*r,x+.14*r,y+.08*r,'#acdede',1.5);return
   }
   for(let i=0;i<8;i++){
    at(x,y,(i+n()*.65)*T/8,()=>{
     const L=r*(.54+n()*.62),s=r*.055;
     line('#437ca7',s*2.5,0,0,L*.38,-.13*L,L*.67,.11*L,L,0);
     line('#d6f4ff',s,0,0,L*.38,-.13*L,L*.67,.11*L,L,0);
     line('#d6f4ff',s*.74,.6*L,.09*L,.71*L,.31*L,.98*L,.43*L)
    })
   }
   wash(x,y,1.29*r,1.29*r,'#a4e3ffd2');dot(x,y,r*.21,'#fffefa');return
  }
  const salt=k==='salt_pillar',blue=k==='charged_crystal',col=salt?'#f4dfa7':blue?'#5684dc':'#8ed4cd';
  const spikes=salt?[[.42,-.1,.78,.16],[-.32,.21,1,-.08],[.28,.35,.51,.25]]:blue?[[.45,.26,.47,.89],[-.44,.16,.5,-.69],[0,.04,1.09,0],[.19,.52,.4,.26],[-.24,.51,.31,-.27]]:[[.32,0,.74,.66],[-.37,.23,.7,-.45],[0,.2,1,.11],[.07,.55,.42,-.23]];
  for(let [u,v,m,a] of spikes){
   at(x+u*r,y+v*r,a,()=>{
    const H=r*m,w=H*(salt?.48:.34),h=salt?1.28:1.61;
    shape([-w,-H,-w,H*.32,0,H*.57,w,.27*H,w,-H,0,-h*H],tone(col,-.45),ink,.98);
    shape([-w,-H,0,-.76*H,0,H*.54,-w,H*.32],tone(col,-.07),ink,.69);
    shape([0,-h*H,w,-H,0,-.72*H,-w,-H],tone(col,.76),ink,.69);
    if(fin){
     for(let q=0;q<8;q++)flake((n()-.5)*w*1.44,H*(n()-.66),H*.088,.54,'#fffdf4a6',n,-.47);
     line('#fffce5',1.27,-w,H*.3,-w,-H,0,-h*H);line('#fffbed',1,0,-H*.72,0,.39*H);
     for(let j=0;j<3;j++)line('#fff6d89e',.92,-w,-H*.71+j*H*.24,-1,-H*.52+j*H*.24);
     if(!salt){shape([-w*.87,-H*.34,w*.89,-.91*H,w*.91,-.67*H,-w*.89,-H*.09],'#f4ffff77')}
    }
   })
  }
  if(salt&&fin)for(let i=0;i<9;i++)tile(x+r*(n()-.5)*1.69,y+r*(.45+n()*.31),r*(.052+n()*.073),n(),n,'#dfca91');
  if(blue){
   wash(x,y,r*1.32,r*1.21,'#96caff84');
   if(fin){
    for(const s of [-1,1]){
     const pts=[x+s*r*.88,y-.16*r,x+s*.57*r,y-.55*r,x+s*r*.74,y-r*.66,x+s*.22*r,y-(s>0?1.07:1.26)*r];
     line('#468cd5',2.38,...pts);line('#edffff',.97,...pts)
    }
    shape([x,y-r,x-r*.16,y-r*.53,x,y-r*.18,x+r*.16,y-r*.53],'#d6ffff','#436dc4',1)
   }
  }
 }
 function brood(d,n){
  const {pos:{x,y},radius:r,kind:k}=d;
  if(k==='brood_husk'){
   at(x,y,d.rot-.55,()=>{
    for(let s of [-1,1])for(let j=0;j<3;j++){
     const h=r*(j-1)*.58;
     line(ink,r*.15,h,0,h+r*.19,s*r*.64,h+r*.52,s*r*.97);line('#ebc88d',r*.082,h,0,h+r*.19,s*r*.64,h+r*.52,s*r*.97)
    }
    for(let j=0;j<6;j++){
     let u=(j-2.5)*r*.32;
     oval(u,0,r*.34,r*(.38+.16*sin(j*.62)),'#c09858',ink,.96);
     if(fin)line('#f5d398',1.26,u-.12*r,-r*.35,u-r*.2,0,u-.13*r,r*.32)
    }
    line('#603420',r*.135,-r*.96,0,-r*.51,-r*.17,-r*.14,r*.087,r*.36,-r*.12,r*.96,.09*r)
   });return
  }
  if(fin)Patina.foot(c,k,'shell',x,y,r);
  const eggs=k==='egg_clutch',col=eggs?'#efd590':'#ef8c21';
  for(let j=0;j<10;j++){
   const a=T*j/10,R=r*(.76+n()*.29);
   lance(x,y,a,R,r*.3,'#833e25',ink,.91)
  }
  for(let j=0;j<(eggs?6:3);j++){
   const t=j*2.39,L=j===0?0:r*.6,u=x+L*cos(t),v=y+L*sin(t),R=r*(eggs?.34:j===0?.64:.33);
   oval(u,v,R*.94,R*1.21,grad(u-R,v-R,u+R,v+R,tone(col,.54),col,tone(col,-.59)),ink,1,t*.22);
   if(fin){oval(u-R*.36,v-.52*R,R*.21,R*.38,'#fff9cd',null,0,.44);
    if(!eggs){
     curve(u-.6*R,v+.17*R,u-.3*R,v+.9*R,u+.53*R,v+.66*R,'#f8bd45',1.22);
     for(let m=0;m<6;m++)dot(u+(n()-.5)*R,v+(n()-.44)*R,.42+n(),m%2?'#fff0a7':'#924320')
    }
    if(eggs)line('#a6652e',.6,u-R*.56,v,u,v-R*.35,u+R*.43,v+.08*R)
   }
  }
  if(!eggs)wash(x,y,r*1.28,r*1.26,'#ff9e2977')
 }

 function deck(d,n){
  const {kind:k,radius:r,pos:{x,y}}=d,bad=k==='rotten_bridge';
  at(x,y,d.dir||0,()=>{
   rect(-r,-.81*r,2*r,1.62*r,'#2f241c');
   for(let j=0;j<5;j++){
    const U=r*(.4*j-1),L=r*(.85-.05*n()),f=bad?'#70513d':'#aa7040',h=bad&&j===2?L*.24:L;
    rect(U,-L,.4*r,h+L,tone(f,n()*.18-.14),ink,.84);
    if(fin){
     line('#f6ce868c',1,U+1,-L,U+r*.36,-L,U+r*.36,h);
     line('#3b251c82',.81,U+r*.2,-L*.77,U+r*.14,2,U+r*.2,h*.72);
     for(let s of [-1,1])dot(U+r*.18,s*.53*r,1.09,ink)
    }
    if(bad&&j===2)shape([U,-L*.11,U+r*.25,L*.18,U+r*.42,-L*.07,U+r*.38,L*.41,U,L*.35],ink)
   }
   for(let s of [-1,1]){
    line(ink,2.93,-r,s*r*.69,r,s*r*.69);line(bad?'#766239':'#d9a85e',1.53,-r,s*r*.69,r,s*r*.69);
    dot(-r*.91,s*r*.7,r*.117,bark,ink,1.12)
   }
   if(bad){if(fin)for(let l=0;l<8;l++){const u=(n()-.5)*r*1.8;flake(u,r*(n()-.5)*1.39,r*.23,r*.061,n()<.5?'#29321d':'#657035',n,1.39)}
    line('#311e19',2.3,-r*.71,r*.51,-r*.38,r*.12,-r*.18,r*.18,r*.17,-r*.4);for(let j=0;j<4;j++)lance(-r*.53,r*.58,j,r*.43,2.3,leaf)}
  })
 }
 function relic(d,n){
  const {pos:{x,y},radius:r,kind:k}=d;
  if(k.includes('bridge'))return deck(d,n);
  if(k==='bone_arch'||k==='bone_pile'){
   const arch=k==='bone_arch';
   at(x,y,d.rot||0,()=>{
    for(let j=0;j<(arch?7:9);j++){
     const U=r*(j*.29-.87),L=r*(.42+.54*sin(j*.5)),w=clamp(.083*r,1,3);
     if(arch){
      for(let s of [-1,1])rope(U,0,U+.41*r,s*L*.65,U-.11*r,s*L,w,'#efd4a0');
      rect(U-r*.09,-.15*r,.26*r,.29*r,'#f4ddb4',ink,.72)
     }else at((n()-.5)*r*1.52,(n()-.5)*r*1.37,n()*T,()=>{
      line(ink,w*2+1,-L*.5,0,L*.5,0);line('#f0cc97',w*2,-L*.5,0,L*.5,0);
      for(let a of [-1,1])for(let b of [-1,1])dot(a*L*.5,b*w*.73,w*1.1,'#e7cfaa',ink,.43)
     })
    }
    if(!arch){oval(-r*.28,-r*.1,r*.32,r*.39,'#f3d194',ink,1);
     for(let i of [-.41,-.17])dot(i*r,-r*.08,r*.083,ink);
     shape([-r*.32,r*.11,-r*.24,r*.11,-r*.29,r*.01],ink);for(let j=0;j<3;j++)rect(-.4*r+j*.09*r,.17*r,.095*r,.13*r,'#f8dd9f',ink,.61)
    }
   });return
  }
  if(k==='coil_idol'){
   if(fin)Patina.foot(c,k,'heath',x,y,r);
   shape([x-r*.54,y+r*.81,x-r*.65,y-r*.56,x,y-r*1.13,x+.59*r,y-r*.62,x+.64*r,y+.66*r,x,y+r*.96],'#254e49',ink,1.86);
   shape([x-.54*r,y+r*.74,x-r*.63,y-r*.56,x,y-r*1.13,x-.19*r,y+r*.45],'#498881',ink,.63);
   shape([x+r*.63,y+r*.65,x-r*.01,y+r*.92,x+.34*r,y-.33*r,x+.55*r,y-r*.56],'#1b3435');
   for(let j=0;j<3;j++)oval(x,y+r*(.6-j*.4),r*(.62-j*.08),.24*r,'#316259',ink,1.76,-.3);
   if(fin)for(let j=0;j<3;j++)for(let l=-2;l<=2;l++)lance(x+l*r*.178,y+r*(.7-j*.4-l*.046),-.59,r*.23,r*.16,l%2?'#61b68b':'#93bc7a');
   shape([x-r*.51,y-.64*r,x,y-r,x+r*.47,y-r*.63,x,y-.16*r],'#478479',ink,1.22);
   for(let j of [-1,1])lance(x+j*.12*r,y-r*.58,j===1?-.78:-2.39,.22*r,.11*r,'#ffcc65',ink,.55);return
  }
  if(k==='rubble'){
   for(let j=0;j<11;j++)at(x+(n()-.5)*r*1.49,y+(n()-.5)*r*1.45,n()*T,()=>{
    rect(-.25*r,-r*.15,r*.61,r*.33,tone(stone,n()*.32),ink,.82);line('#e6b985',1.2,-.21*r,-.11*r,.3*r,-.11*r)
   });return
  }
  if(k==='clay_pots'||k==='burial_urn'){
   const urn=k==='burial_urn';
   for(let i=0;i<(urn?1:3);i++)at(x+(urn?0:r*.53*cos(i*2.21)),y+(urn?0:r*.53*sin(i*2.21)),0,()=>{
    const s=urn?r*.77:r*(.55-i*.06),a=urn?'#473a39':'#ac5330';
    oval(0,s*.15,s,s*1.14,grad(-s,0,s,0,tone(a,.28),a,tone(a,-.56)),ink,1);
    for(let f of [-1,1])oval(f*s*.93,0,s*.24,s*.44,null,ink,1.45);
    if(fin)for(let l=0;l<2;l++)curve(-s*.86,s*.21*l,0,s*(.56+l*.21),s*.86,s*.21*l,'#ebb95a',1.4);
    oval(0,-s*.52,s*.68,s*.52,'#d19253',ink,1);
    oval(0,-s*.52,s*.53,s*.4,urn?'#186762':'#452923',ink,.66);
    if(urn)dot(0,-s*.53,s*.25,'#d6af63',ink,.64)
   });return
  }
  at(x,y,(d.rot||0)-.27,()=>{
   if(k==='fishing_rack'){
    for(let s of [-1,1]){
     limb(s*r*.78,-r*.93,s*r*.87,r*.83,r*.075,r*.105,bark);
     limb(-r*.94,s*r*.61,r*.94,s*r*.61,.084*r,.087*r,'#bd8951')
    }
    for(let j=0;j<5;j++){
     const u=r*(j-2)*.3;line('#edd495',1,u,-r*.64,u,r*.3);
     oval(u,-r*.11,r*.118,r*.34,j%2?'#c3c1a5':'#90b4ab',ink,.74);
     shape([u,r*.11,u-.11*r,r*.31,u+.12*r,r*.31],'#609087',ink,.59);
     dot(u-.04*r,-r*.32,r*.03,ink)
    }return
   }
   const hull=k==='hull_wreck',len=r*(hull?1.23:1);
   if(hull){
    shape([-len,0,-len*.79,-.58*r,len*.72,-r*.88,len*.54,-r*.21,len*.81,r*.76,-len*.62,.56*r],'#553527',ink,1.53);
    for(let j=0;j<6;j++){
     const u=r*(j*.31-.69),v=r*(.43+n()*.34);
     limb(u,-v,u+.08*r,v,.07*r,.065*r,'#b07949')
    }
    for(let s of [-1,1]){
     rope(-len,0,-r*.73,s*.67*r,len*.69,s*r*.73,1.94,'#956444');
     if(fin)for(let l=0;l<5;l++)dot((n()-.56)*r*1.3,s*(.38+n()*.27)*r,1.21,'#ede0bc',ink,.49)
    }
    if(fin){
     for(let j=0;j<8;j++)line('#a8ddd39e',.91,r*(n()-.1),r*(n()*.57-.26),r*(.59+n()*.46),r*(n()*.45-.21));
     for(let j=0;j<3;j++)limb(.31*r,r*(j-1)*.38,(.81+n()*.39)*r,(j-1)*.45*r,r*.056,r*.044,'#765138');
     curve(-.6*r,-.34*r,-.12*r,.37*r,.49*r,-.68*r,'#dfbd7a',1.15)
    }
    limb(-.12*r,.02*r,.57*r,-r*1.21,r*.115,r*.065,'#c79662');dot(-.12*r,.02*r,.18*r,'#623322',ink,1.13)
   }else for(let j=0;j<8;j++){
    at((n()-.5)*r,(n()-.5)*r,n()*1.63-.8,()=>{
     const col=n()>.5?'#ac8058':'#9b9376',end=len*(.4+n()*.48);
     limb(-len*.68,0,end,0,r*.115,r*.092,col);
     line('#5b4a38',.72,-len*.53,1,end*.6,0);
     oval(-len*.68,0,.059*r,.117*r,'#e6c590',ink,.74);
     if(j%3===1)limb(0,0,r*.13,-r*.37,r*.08,r*.049,col)
    })
   }
  })
 }
 function awning(d,n){
  const {pos:{x,y},radius:r}=d;
  at(x,y,0,()=>{
   for(let i=0;i<6;i++){
    const u=r*(i/3-1),w=r*.34;
    shape([u,-r*.65,u+w,-r*.65,u+w,r*.62,u+w*.52,r*.73,u,r*.62],i%2?'#dbaf6a':'#a0442c',ink,.77);
    if(fin){
     shape([u,-r*.65,u+w,-r*.65,u+w,0,u,0],'#fff1bb2c');
     shape([u,0,u+w,0,u+w,r*.57,u,r*.57],'#4f1d1540');
     line('#f5c879',1.08,u,-r*.64,u+.07*r,0,u,r*.52);line(ink+'7c',1,u+w,.15*r,u+w,.63*r);
     line('#ebc86e',1.22,u,r*.45,u+w,r*.45);
     for(let j=0;j<3;j++)line('#401b183b',.87,u+w*n(),r*.46,u+w*.48,r*.06);
     shape([u+w*.26,r*.56,u+w*.5,r*.48,u+w*.76,r*.56,u+w*.5,r*.64],'#ffcc65')
    }
   }
   for(let j of [-1,1])for(let i of [-1,1]){line(ink,.98,j*r*.94,i*r*.6,j*r*1.24,i*r*.85);dot(j*r*1.24,i*r*.85,1.51,bark,ink,.8)}
   line(ink,1.5,-r,-1,r,-1);line('#ffda97',1,-r,-2,r,-2);
   for(let u of [-1,1])for(let v of [-1,1])dot(u*.89*r,v*r*.61,.085*r,bark,ink,.83)
  })
 }
 function under(b,ds,detailOnly=false){
  if(!detailOnly)earthwork(b);
  for(const d of ds){
   const {kind:k,pos:{x,y},radius:r}=d;
   if(top.has(k)||Wild.upper.has(k))wash(x,y,r*2.39,r*1.99,deeps+'81');
   if(k==='rock'||k==='scree'||k==='cliff')wash(x,y,r*1.9,r*1.6,earth+'a1')
  }
  for(const k of ['clay_pan','mud','road','sand','bog','swamp','water','tide_pool','storm_glass','brine_sink','chasm'])bed(b,ds.filter(d=>d.kind===k),k);
  dunes(b,ds.filter(d=>d.kind==='dune_crest'))
 }
 const reuse=ds=>ds.filter(d=>!solid.has(d.kind)&&!top.has(d.kind)&&!wet.has(d.kind));
 function bottom(ds){
  if(fin)ds=Craft.atelier(c,id,base.paint,lo,mid,lit,stone).paint(ds);
  if(fin){
   for(const d of ds)if(Tides.kinds.has(d.kind)||sea&&d.kind==='rock')Tides.draw(c,id,d,ds,forms,D);
   ds=ds.filter(d=>!Tides.kinds.has(d.kind)&&!(sea&&d.kind==='rock'))
  }
  const items=ds.filter(d=>top.has(d.kind)||solid.has(d.kind)&&d.kind!=='dune_crest');
  for(const d of items){
   const {kind:k,pos:{x,y},radius:r}=d;
   if(/bridge|static_bloom|grass|kelp_wrack|verdure_fringe/.test(k))continue;
   if(k==='kelp'||k==='giant_kelp'||k==='reeds'){
    wash(x,y+r*.1,r*.96,r*.55,'#122a3973');
    if(fin)for(let j=0;j<2;j++)curve(x-r*.51,y+r*(.11+j*.12),x,y+r*(.31+j*.14),x+r*.46,y+r*(.13+j*.16),'#cefff292',.76);
    continue
   }
   const h=top.has(k)?1.12:k==='rock_spire'||k==='hive_spire'?1.05:.86;
   if(fin)wash(x+.42*r*h,y+.55*r*h,r*h*1.25,r*h*1.53,shadow,-.5);
   oval(x+r*.17,y+r*.3,r*h*.85,r*h*.75,ink+'3a',null,0,-.44)
  }
  base.bottom(reuse(ds));
  for(const d of items){
   const {kind:k,pos:{x,y},radius:r}=d,n=rand(seed(x,y));
   if(top.has(k))trunk(d,n);
   else if(k==='kelp'||k==='kelp_wrack')kelp(d,n);
   else if(k.includes('coral'))coral(x,y,r,n,k==='bleached_coral');
   else if(k==='verdure_fringe')for(let j=0;j<9;j++)fan(x,y,(d.rot||0)+j*.71,r*(.47+n()*.82),n,j%2?leaf:mix(leaf,tip,.48));
   else if(k==='strangler_root'||k==='vine_coil')thorn(d,n);
   else if(/jungle_bloom|gas_pod|veld_grass|cactus/.test(k))herbs(d,n);
   else if(/rock|cliff|cave_entrance/.test(k))sediment(d,n);
   else if(/spire|pillar|glass_shard|crystal|fulgurite|static_bloom/.test(k))mineral(d,n);
   else if(/resin|egg|brood/.test(k))brood(d,n);
   else relic(d,n)
  }
 }
 function upperArt(ds,pos){
  base.upperArt(reuse(ds),pos);
  for(const d of ds){
   if(!top.has(d.kind))continue;
   const {kind:k,pos:{x,y},radius:r}=d,n=rand(seed(x,y)+21);
   alpha(pos&&hypot(pos.x-x,pos.y-y)<r*1.27+18?.24:1,()=>{
    if(k==='giant_kelp')kelp(d,n);
    else if(k==='liana_veil')thorn(d,n);
    else if(k==='spear_grass')herbs(d,n);
    else if(k==='sun_awning')awning(d,n);
    else fronds(d,n)
   })
  }
 }
 return {under,bottom,upperArt,bed,sediment,kelp,coral,herbs,thorn,relic}
}
function ledge(c,id,phase,x,y,r,gx,gy,N,S,W,E){
 const s=palettes[id].split(' '),col='#'+s[7],n=rand(seed(gx,gy));
 c.save();c.globalAlpha=1;c.translate(x,y);c.beginPath();c.rect(0,0,r,r);c.clip();
 c.fillStyle=tone(col,-.28-noise(gx/4,gy/3)*.38);c.fillRect(0,0,r,r);
 if(phase===3){
  for(let j=0;j<4;j++){
   const v=r*j*.25;
   c.beginPath();c.moveTo(0,v+4);c.lineTo(r*.68,v);c.lineTo(r,v-1);c.strokeStyle=tone(col,-.18-n()*.28);c.lineWidth=r*.137;c.stroke()
  }
  for(const [yes,a] of [[N,0],[S,PI],[W,-PI/2],[E,PI/2]]){
   if(!yes)continue;
   c.save();c.translate(r/2,r/2);c.rotate(a);c.translate(-r/2,-r/2);
   c.beginPath();c.moveTo(-1,0);c.lineTo(r,0);c.lineTo(r,r*.42);c.lineTo(r*.46,r*(.37+n()*.19));c.lineTo(-1,r*.39);c.closePath();
   c.fillStyle=tone(col,a===PI||a>0?-.39:.04);c.fill();c.strokeStyle='#371d19';c.lineWidth=1.4;c.stroke();
   c.fillStyle=tone(col,.52);c.fillRect(0,r*.1,r,r*.068);c.restore()
  }
 }
 c.restore()
}
return {atelier,kinds,top,palettes}
})();
