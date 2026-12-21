import { scatter, grain } from './scatter.js';
import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Sun } from './sun.js';
import { Craft } from './craft.js';
import { Sight } from './sight.js';
import { Tides } from './tides.js';
import { Edges } from './edges.js';
// Underlands. Coordinates are world units. All placement remains with the engine.
export const Under=(()=>{
const {PI,sin,cos,min,max,sqrt,abs,hypot,floor,round}=Math,T=PI*2;
const {noise,rand,seed,mix,tone,clamp,smooth}=Wild;
const palettes={
 "mire": "364439 647144 9a985d 725642 293c2b 64803a adc55b 70695d c4ec66",
 "sunken_ruin": "475345 778059 b4ae77 90784e 26402c 50743c c2d058 8f886c fd895c",
 "marine_trench": "173948 286379 51948f 45535e 133e46 42956b bcd076 496877 ff8670",
 "deepsea": "102646 1a5172 2a949a 2c5368 195158 48a584 beeb7b 456388 ff978d",
 "karst_reach": "706449 a49369 d2c28e 885f41 474531 838245 b4b869 a59c80 f6d780",
 "petrified_weald": "645848 93815f b89f70 824938 383b34 77633c c99854 918472 efac4e",
 "cavern": "3b3541 665950 947954 684b3e 383938 70683e cbb772 88796c f9b95e",
 "depths": "202743 3b4560 5d667a 41394f 17293a 275d69 87edce 667392 72e5eb",
 "fungal_hollow": "332944 574269 886888 705062 243843 457a68 a9cf80 786178 f2a2ba",
 "mycelia": "1f142e 432553 735181 713845 3a3439 637e4d d2db72 895870 ebb867",
 "crystal": "203448 365373 577e94 4b5066 24335a 3c769b 8af3e4 5a6793 99ebff",
 "rime_gallery": "355170 60889b a0c5ce 635d76 2d4564 75b5bf c2e8de 627e97 b8faff",
 "magma_gallery": "392638 644045 95604c 963e28 392738 8c4838 f67641 624350 ff9c32",
 "volcanic": "312530 573939 87513d a24028 482738 994331 f78837 543840 feb635"
};
const top=new Set('giant_mushroom petrified_tree petrified_elder'.split(' '));
const baseKinds=new Set('water tide_pool ice snowdrift chasm swamp bog mud rimstone_pool mycelial_mat gel_pool lava magma_core cinder'.split(' '));
const local=new Set('sunken_log sunken_stone sea_rock marsh_wisp gel_pool venom_bloom barrow_mound bone_cairn marrow_moult gore_stakes rubble secret_wall sarsen_bumper watcher_stone rock_spire standing_stone petrified_tree petrified_elder petrified_trunk scree stalagmite flowstone crumbling_wall web guano_heap spelunker_pack brazier dripstone_column rimstone_pool glowworm_veil giant_mushroom glow_cap shelf_fungus toadstool puffcap_cluster burst_sac spore_pod mycelial_mat crystal crystal_spire crystal_cluster geode_shell crystal_vein shardgrass ice ice_spike icicle_cluster lava magma_core cinder basalt_column obsidian ember_vent lava_vent'.split(' '));
const trims=new Set('bridge rotten_bridge kelp coral giant_kelp bone_pile gas_pod rubble jungle_bloom clay_pots burial_urn strangler_root'.split(' '));
const kinds=new Set([...local,...baseKinds,...trims,...Wild.kinds]);
function atelier(c,id,stage,forms,D,time=0){
 const p=palettes[id],detail=stage===3,reef=id==='deepsea'||id==='marine_trench',ice=id==='rime_gallery',hot=id==='magma_gallery'||id==='volcanic',forest=id==='petrified_weald',karst=forest||id==='karst_reach',ruin=id==='sunken_ruin',fungal=id==='mycelia'||id==='fungal_hollow',mire=id==='mire';
 const [shade,ground,lit,clay,leaf,green,tip,stone,spark]=p.split(' ').map(v=>'#'+v);
 const base=Wild.atelier(c,ice?'taiga':mire?'marsh':ruin?'deepwood':karst?'downs':'gloamwood',stage,forms,D,p);
 const shore=Sun.atelier(c,mire||ruin?'mangrove_tangle':reef?'drowned_margin':'tableland',stage,forms,D);
 const {shape,path,finish,line,dot,oval,alpha,at,wash,flake,lance,facet,limb,flows}=base.paint;
 const ink=hot?'#23151f':karst?'#3b2d27':mire?'#1d3128':'#141c30',dark=ink+'a1';
 const glob=(x,y,r,f)=>{if(detail)wash(x,y,r,r,f)};
 const g=(x,y,r,a,b)=>{const h=c.createRadialGradient(x,y,0,x,y,r);h.addColorStop(0,a);h.addColorStop(1,b);return h};
 function arc(x,y,u,v,X,Y,f,w){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,X,Y);finish(null,f,w)}
 function ring(x,y,r,h,m,t=0){return Array.from({length:m},(_,j)=>[x+r*cos(t+T*j/m),y+h*sin(t+T*j/m)])}
 function floorbed(b){
  if(id==='depths'&&Edges)return Edges.hollow(c,b,id,stage);
  const {x,y,w,h}=b,step=3,W=Math.ceil(w/step),H=Math.ceil(h/step),tile=document.createElement('canvas');
  tile.width=W;tile.height=H;const a=tile.getContext('2d'),A=a.createImageData(W,H),data=A.data;
  const L=Array.from({length:257},(_,i)=>{let f=parseInt((i<128?mix(shade,ground,i/128):mix(ground,lit,(i-128)/128)).slice(1),16);return [f>>16,f>>8&255,f&255]});
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const X=x+i*step,Y=y+j*step,F=noise(X/146,Y/139),G=noise(X/39,Y/48),H=noise(X/18,Y/19);
   const r=Y*.055+X*.038+F*7+G*2,v=sin(r),p=detail?(F-.5)*.82+(G-.5)*.39+(H-.5)*.18+(grain(X,Y)-.5)*.09+(karst||ice||hot?v*.054:0):.22*(F-.5);
   const extra=detail?(karst&&v>.91?.062:hot&&v<-.98?-.065:0):0;
   data.set(L[clamp(round(128+(p+extra)*221),0,256)],4*(j*W+i));data[4*(j*W+i)+3]=255
  }
  a.putImageData(A,0,0);c.drawImage(tile,x,y,W*step,H*step);
  if(id==='deepsea'&&detail)Tides.surface(c,id,b,[{pos:{x,y},radius:w}],'water',time);
  if(!detail)return;
  if(ruin)Craft.atelier(c,id,base.paint,shade,ground,lit,stone).pave(b,spark);
  for(const [X,Y,n,i] of scatter(b,3800,149,11429)){
   const L=18+n()*55;
   const a=hot||karst||ice?-.59+(n()-.5)*.88:n()*T;
   at(X,Y,a,()=>{
    if(id==='mycelia'){
     wash(0,0,L,L*.79,'#cb84f520');
     for(let j=0;j<6;j++)dot((n()-.5)*L,(n()-.5)*L,n()*1.38,'#e2baf197');
    }else if(fungal||mire){
     wash(0,0,L,L*.79,(mire?green:spark)+'27');
     for(let j=0;j<14;j++)lance((n()-.5)*L,(n()-.5)*L,n()*T,n()*7+2,2+n()*2,(mire?tip:n()<.5?spark:lit)+'66')
    }else if(!reef){
     let u=0,v=0;
     for(let j=0;j<6;j++){
      let a=u+L*(.1+n()*.2),b=v+(n()-.5)*12;
      line(ink+'52',1.04,u,v,a,b);line((hot?'#de6843':lit)+'79',.84,u,v+1.56,a,b+1.56);
      if(j===3)line(ink+'47',.96,a,b,a+5,b-5,a+11,b-7);
      u=a;v=b
     }
    }
   })
  }
  for(const [X,Y,n,j] of scatter(b,96,10,317)){
   const s=.31+n()**4*3.2;
   if(reef){dot(X,Y,s*.46,'#d3fffd58');continue}
   flake(X,Y,s*1.6,s*.85,n()<.47?ink+'59':tone(lit,.33)+'57',n,-.43);
   if(s>2.3)line(tone(lit,.34)+'8b',.8,X-s,Y-.28*s,X+.43*s,Y-.65*s)
  }
 }
 function molten(b,list,k){
  if(!list.length)return;
  const core=k==='magma_core',ash=k==='cinder',jelly=k==='gel_pool';
  const S=b.w<320?2:1,W=Math.ceil(b.w*S),H=Math.ceil(b.h*S),dist=new Float32Array(W*H).fill(-20);
  for(const d of list){
   const u=(d.pos.x-b.x)*S,v=(d.pos.y-b.y)*S,r=d.radius*S;
   for(let j=max(0,floor(v-r-15));j<min(H,v+r+16);j++)for(let i=max(0,floor(u-r-15));i<min(W,u+r+16);i++){
    const q=i+j*W,f=r-sqrt((i-u)**2+(j-v)**2),z=max(0,12-abs(f-dist[q]));
    dist[q]=max(f,dist[q])+z*z/48
   }
  }
  const tile=document.createElement('canvas');tile.width=W;tile.height=H;
  const u=tile.getContext('2d'),im=u.createImageData(W,H);
  const C=(jelly?'425b2a 6f9935 b2d456 e7ff97':ash?'2f2027 432434 804938 c36431':core?'c63813 fe7114 ffb61e fff394':'3b202b b8341e f5671e ffd461').split(' ').map(t=>'#'+t);
  const ramp=Array.from({length:301},(_,j)=>{const i=min(2,floor(j/100)),q=parseInt(mix(C[i],C[i+1],j/100-i).slice(1),16);return [q>>16,q>>8&255,q&255]});
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const I=j*W+i;if(dist[I]<-14)continue;
   const X=b.x+i/S,Y=b.y+j/S,f=noise(X/26,Y/28),t=noise(X/13,Y/9),z=dist[I]/S+(detail?8*(f-.5)+4*(t-.5):0),s=sin(.11*X+.21*Y+f*11+t*2);
   let p=detail?.6+f*.85+t*.65+s*.43+(s>.91?.47:0):1.65;
   if(detail&&!ash&&!jelly){
    const field=noise((X+15*f)/101,(Y+22*t)/119),fold=sin(.042*X+.06*Y+field*8+f*3+t*.71);
    const cool=smooth(clamp((field*.66+f*.23+t*.11-.42)*7));
    p=core?1.55+fold*.36+.32*f+.67*clamp((s-.8)*6):1.56+.27*fold+.31*(f-.5)-cool*1.21+clamp((fold-.74)*5.1)*(.94-.49*cool)+clamp((s-.94)*21)*.43;
   }
   const q=z<0?0:ash?p*.62:z<1.9?2.73:z<4?.47:p;
   im.data.set(ramp[clamp(round(q*100),0,300)],4*I);im.data[4*I+3]=z<0?clamp((14+z)/14)*182:245
  }
  u.putImageData(im,0,0);c.drawImage(tile,b.x,b.y,W/S,H/S);
  if(detail)for(const d of list){
   const {pos:{x,y},radius:r}=d,n=rand(seed(x,y));
   for(let j=0;j<r*(jelly?.35:.16);j++){
    let t=n()*T,m=n()*r*.89,U=x+m*cos(t),V=y+m*sin(t);
    if(jelly){dot(U,V,r*(.027+n()*.08),'#728b3094','#e1ff98',.84);dot(U-1,V-1,.86,'#f3ffce')}
    else if(!core&&n()<.46)flake(U,V,2+n()*8,1+n()*4,ink+'b9',n,-.44);
    else dot(U,V,.39+n()*1.42,ash?'#fe9a49':'#fff298')
   }
  }
 }
 function hyphae(d,n){
  const {pos:{x,y},radius:r}=d;wash(x,y,1.31*r,1.26*r,'#d6af6d82');
  function thread(X,Y,t,h,z){
   let a=X,b=Y;
   for(let i=0;i<6;i++){
    t+=(n()-.5)*.75;
    let u=a+h*.17*cos(t),v=b+h*.17*sin(t);
    line(z?'#fbe1a8af':'#d5f5a288',z?1.1:.74,a,b,u,v);
    if(detail&&z&&(i===1||i===4))thread(u,v,t+(i===4?1:-1),.45*h,0);
    a=u;b=v
   }
   dot(a,b,z?1.55:.75,'#fbf5bc')
  }
  for(let j=0;j<12;j++)thread(x,y,j*T/12,r*(.6+n()*.52),1)
 }
 function under(b,ds,detailOnly=false){
  if(!detailOnly)floorbed(b);
  deposits(b,ds)
 }
 function deposits(b,ds){
  for(const d of ds){
   const {pos:{x,y},radius:r,kind:k}=d;
   if(top.has(k)||k==='stalagmite'||k==='rock')wash(x,y,2.2*r,1.93*r,dark);
   if(k==='mycelial_mat')hyphae(d,rand(seed(x,y)))
  }
  for(const k of ['mud','swamp','bog','cinder','water','tide_pool','ice','snowdrift','rimstone_pool','gel_pool','lava','magma_core','chasm']){
   const list=ds.filter(d=>d.kind===k);if(!list.length)continue;
   if(k==='water'||k==='tide_pool'||k==='rimstone_pool'){
    if(k==='rimstone_pool')for(const d of list){
     const {pos:{x,y},radius:r}=d;if(detail&&!Patina.archived){Patina.calcite(c,x,y,r,'#789292',true);continue}for(let i=3;i>=0;i--)oval(x,y+2*i,r+2*i,r+i*1.7,i%2?'#819398':'#b6c6b4',dark,1)
    }
    if(detail)Tides.surface(c,id,b,list,k,time);else flows(b,list,'water')
   }else if(['cinder','gel_pool','lava','magma_core'].includes(k))molten(b,list,k);
   else flows(b,list,k)
  }
 }
 // Rock families share a lit northwest edge. Their fracture patterns and cross sections vary.
 function column(x,y,r,n,col,H=1,P=.58,m=7,regular=false){
  const A=[],B=[];
  for(let j=0;j<m;j++){
   const t=j*T/m-.24+(regular?0:n()*.17),s=r*(regular?.99:.84+n()*.22),u=cos(t)*s,v=sin(t)*s*.76;
   A.push([x+u,y+v+.28*r]);B.push([x+u*P-r*.065,y+v*P+.28*r-H*r])
  }
  path(A,tone(col,-.51),ink,1.14);
  for(let j=0;j<m;j++){
   const i=(j+1)%m;if((A[i][0]-A[j][0])>0)continue;
   const f=tone(col,-.29-.33*(A[j][0]-x)/r);
   path([A[j],A[i],B[i],B[j]],f,ink,.86);
   if(detail){
    const U=(p,q,b)=>p.map((v,i)=>v+(q[i]-v)*b);
    for(let l=1;l<=3;l++){
     const t=.17*l+n()*.14;
     line(tone(f,-.49)+'99',.74,...U(A[j],B[j],t),...U(A[i],B[i],t+.056))
    }
    line(tone(f,.23),.71,...A[i],...B[i])
   }
  }
  path(B,tone(col,.19),ink,1);
  if(detail){
   for(let j=1;j<m;j++)if(B[j][1]<y+(.29-H)*r)line(tone(col,.68),1.12,...B[j-1],...B[j]);
   for(let j=0;j<6;j++)flake(x+(n()-.55)*r*P,y+(.28-H+(n()-.5)*P*.61)*r,P*r*n()*.31,r*P*.095,tone(col,n()*.34-.19),n,-.27)
  }
 }
 function shard(x,y,r,a,f,n,w=.27,H=1.28){
  at(x,y,a,()=>{
   const W=w*r,L=H*r;
   shape([-W,.25*r,-W,-L*.57,-.13*W,-L,W,-L*.7,.86*W,.27*r,.06*W,.43*r],tone(f,-.46),ink,1.12);
   shape([-W,.25*r,-W,-L*.57,.1*W,-L*.43,.06*W,.43*r],f);
   shape([-W,-L*.57,-.13*W,-L,W,-L*.7,.1*W,-L*.43],tone(f,.48),ink,.58);
   if(detail){
    line(tone(f,.88),1.18,-W,.14*r,-W,-L*.57,-.13*W,-L);
    line('#e3fffdaf',.79,.1*W,-L*.43,.06*W,.28*r);
    shape([-W*.91,.08*r,W*.89,-.34*L,W*.91,-L*.23,-W*.9,.21*r],'#daf9ff56');
    for(let i=0;i<5;i++)dot((n()-.5)*W*1.57,-L*n()*.58,.24+n()*.78,'#f7ffff9a')
   }
  })
 }
 function geology(k,x,y,r,n,a){
  if(k==='rock'||k==='rock_spire'||k==='stalagmite'||k==='dripstone_column'||k==='basalt_column'){
   if(detail&&(k==='stalagmite'||k==='dripstone_column'||k==='basalt_column'))Patina.foot(c,k,k==='basalt_column'?'ash':'quarry',x,y,r);
   const basalt=k==='basalt_column',point=k==='stalagmite',pillar=k==='dripstone_column';
   const col=basalt?'#58495a':point||pillar?mix(stone,'#b09b76',ice?.08:.34):stone;
   for(const m of forms.rockFormBodies(forms.rockSeedOf(x,y),r,D[k]?.placement?.rockForm||D[k]?.params||{})){
    const X=x+m.cx*cos(a)-m.cy*sin(a),Y=y+m.cx*sin(a)+m.cy*cos(a),R=m.r;
    if(basalt){
     for(const [u,v,h] of [[-.53,.15,.93],[.52,-.12,.76],[.09,.49,.63],[0,-.05,1.14]])column(X+u*R,Y+v*R,R*.48,n,col,h*1.95,.96,6,true)
    }else if(point||pillar){
     for(let j=-1;j<=1;j++)column(X+R*.53*j,Y+.19*R*abs(j),R*(j?.37:.63),n,col,j?1.81:1.98,pillar?.6:.069,7);
     if(detail)for(let i=0;i<7;i++){
      const dx=R*(i-3)*.145;
      arc(X+dx*(pillar?.54:.06),Y-R*.94,X+dx*.69,Y-R*.41,X+dx,Y+R*.28,'#f8ecc372',.93)
     }
    }else if(k==='rock_spire'||karst)column(X,Y,.9*R,n,col,k==='rock'?.72:1.34,k==='rock'?.8:.52);
    else facet(X,Y,R,n,col)
   }return
  }
  if(k==='flowstone'){
   if(detail&&!Patina.archived)return Patina.calcite(c,x,y,r,stone);
   for(let j=0;j<6;j++){
    const Y=y+(.65-j*.26)*r,W=r*(1-.103*j);
    oval(x,Y,W,W*.53,mix(stone,'#d5b794',.12+j*.065),dark,1.12);
    if(detail)arc(x-W,Y,x-.27*W,Y+.98*W,x+.89*W,Y+.16*W,'#ffedc3ae',1.3)
   }return
  }
  if(k==='crystal_vein'||k==='shardgrass'){
   const vein=k==='crystal_vein';
   at(x,y,a-.5,()=>{
    if(vein){
     for(let j=0;j<4;j++)facet((j-1.5)*r*.58,(n()-.5)*r*.55,r*.55,n,stone);
     line('#91f9fc',1.6,-r,-.12*r,-.38*r,.12*r,.26*r,-.21*r,r,.1*r)
    }
    for(let i=0;i<(vein?8:18);i++){
     const u=(n()-.5)*r*1.95,v=(n()-.5)*r*(vein?.44:1.14);
     shard(u,v,r*(.17+n()*.32),n()-.5,mix('#4588b5','#a5fcec',n()),n,vein?.35:.128)
    }
   });return
  }
  if(k==='geode_shell'){
   facet(x,y,r,n,'#867388');oval(x,y-.05*r,r*.66,.51*r,'#161935','#ccb9d2',1.8);
   for(let i=0;i<16;i++){
    const t=i*T/16;shard(x+.58*r*cos(t),y+.45*r*sin(t)-.05*r,r*(.14+n()*.24),t-PI*.5,mix('#6843a5','#95c3ff',n()),n,.38,1)
   }
   glob(x,y,r*.55,'#e28affa3');return
  }
  if(/crystal|obsidian/.test(k)){
   const black=k==='obsidian',tall=k==='crystal_spire',m=black?5:tall?3:k==='crystal'?5:9;
   const f=black?'#282039':tall?'#576ed3':m===5?'#38a7ce':'#7970c6';
   if(black){
    for(let j=0;j<4;j++){
     const L=r*(.52+n()*.63),X=x+(j-1.5)*.38*r;
     at(X,y+(j%2)*r*.21,(j-1.5)*.32,()=>{
      shape([-L*.38,-L*.62,-L*.19,-L*1.28,L*.46,-L*.27,L*.3,.34*L,-L*.36,.16*L],'#20182c',ink,1.4);
      shape([-L*.38,-L*.62,-L*.19,-L*1.28,L*.13,-.43*L,-L*.36,.16*L],'#47415a');
      line('#d99ba3',1.15,-.38*L,-.6*L,-.19*L,-1.28*L,.13*L,-.43*L);
      if(detail){line('#ffc674',1.06,.16*L,-.19*L,.32*L,-.46*L);line('#ff623f',.84,-.24*L,.17*L,.18*L,.02*L)}
     })
    }
    return
   }
   for(let j=0;j<m;j++){
    const l=j===m-1?0:(j%2?1:-1)*(1-floor(j/2)*2/m),size=j===m-1?1:tall?.48:.53+n()*.25;
    shard(x+(m===9?.76:.42)*l*r,y+(.31-abs(l)*.24+(m===9?n()*.51-.2:0))*r,r*size*(m===9?.61+n()*.47:1),l*(tall?.45:m===9?.53:.87),tone(f,black?n()*.093:n()*.23),n,black?.36:tall?.38:.29,tall?1.83:1.39)
   }
   if(!black){glob(x,y-.33*r,.93*r,'#86e5ff64');dot(x-r*.08,y-.35*r,r*.062,'#f2ffff')}
   else if(detail)line('#f7804e',1.1,x-.27*r,y+.09*r,x+.08*r,y-.21*r,x+.26*r,y-.17*r);
   return
  }
  if(k==='sarsen_bumper'){
   facet(x,y,r,n,stone);
   for(let j=0;j<3;j++)oval(x,y-.18*r,r*(.75-j*.2),r*(.56-j*.15),j===1?'#d9be86':'#716651',ink,1);
   for(let i=0;i<8;i++)dot(x+.56*r*cos(i*PI/4),y-.18*r+.43*r*sin(i*PI/4),1.82,'#4a4339');return
  }
  if(k==='watcher_stone'||k==='standing_stone'){
   column(x,y,.72*r,n,stone,1.68,.75,6);
   if(k==='watcher_stone'){
    const Y=y-.31*r;
    shape([x-.51*r,Y,x,Y-.29*r,x+.48*r,Y,x,Y+.28*r],ink,'#dbc289',1.25);
    dot(x,Y,r*.154,'#f2b650');oval(x,Y,r*.043,r*.126,ink);glob(x,Y,r*.49,'#ffc87a65')
   }else for(let j=0;j<3;j++)line('#f1db9e',1,x-.31*r,y-r*(.14+.16*j),x+.02*r,y-r*(.04+.16*j),x+.19*r,y-r*(.14+.16*j));
   return
  }
  if(k==='scree'||k==='rubble'||k==='secret_wall'||k==='crumbling_wall'){
   const wall=k.includes('wall'),loose=k==='scree';
   if(wall)for(let j=0;j<3;j++)for(let i=0;i<3;i++){
    const X=x+(i-1)*r*.68,Y=y+(.43-j*.51)*r;if(j===2&&i===2&&k==='crumbling_wall')continue;
    column(X,Y,r*.49,n,tone(stone,n()*.2-.13),.52,.87,5)
   }
   for(let j=0;j<(wall?7:12);j++){
    const t=j*2.4,L=r*(wall?1:.31+n()*.68);
    column(x+L*cos(t),y+L*.77*sin(t),r*(wall?.13:loose?.07+n()*.15:.21+n()*.22),n,tone(stone,.16-n()*.32),.49,.91,loose?6:4)
   }
   return
  }
 }
 function fossil(k,x,y,r,n,upper,a){
  if(k==='petrified_trunk'){
   at(x,y,a,()=>{
    for(let i=0;i<6;i++){
     const u=r*(i*.39-1.04),v=(.41+n()*.16)*r;
     shape([u-.21*r,-v,u+.24*r,-v*.9,u+.19*r,v*.87,u-.27*r,v],tone(stone,.24*n()-.26),ink,1.12);
     line('#dab794',1.07,u-.17*r,-v*.58,u+.19*r,-v*.59);
     if(detail)for(let l=0;l<9;l++){const y=(n()-.51)*1.63*v;line(l%3?dark:'#dbb689',.58,u-.19*r,y,u+n()*.13*r,y+r*.039,u+.14*r,y+.05*r)}
    }
    for(let i=0;i<4;i++)oval(1.07*r,0,r*(.32-i*.08),r*(.48-i*.117),['#cd9c66','#9d4e3c','#f2cc92','#713c39'][i],ink,.83)
   });return
  }
  const elder=k==='petrified_elder';
  if(!upper){
   for(let i=0;i<7;i++){let t=i*T/7;limb(x,y,x+.83*r*cos(t),y+.8*r*sin(t),.18*r,.04*r,stone)}
   column(x,y,.61*r,n,stone,1.04,.81);return
  }
  function fork(X,Y,t,L,w,j){
   const a=t+.33*(n()-.5),U=X+cos(a)*L,V=Y+sin(a)*L;
   limb(X,Y,U,V,w,w*.68,tone(stone,.1-j*.07));
   if(detail)line('#f5d69c99',.89,X-w*.29,Y-w*.24,U,V-w*.4);
   if(j){fork(U,V,t+.32+n()*.6,L*.62,w*.63,j-1);fork(U,V,t-.31-n()*.43,L*.68,w*.64,j-1)}
   else if(elder||n()<.39)facet(U,V,r*(.054+n()*.07),n,n()<.42?'#d29353':'#bb9059')
  }
  for(let j=0;j<(elder?8:5);j++)fork(x,y-.29*r,j*T/(elder?8:5)+n()*.34,r*(.44+.23*n()),r*.163,elder?3:2);
  for(let j=0;j<4;j++)path(ring(x,y-.27*r,(.39-.087*j)*r,(.33-.073*j)*r,8,j*.15),['#68382f','#dab07e','#a86246','#edca89'][j],ink,.82)
 }
 function cap(x,y,r,f,n,lamp=false){
  oval(x,y+r*.2,r*.96,.73*r,'#e8b993',ink,1.24);
  if(detail)for(let j=-6;j<=6;j++)line('#74465a',.73,x,y+.14*r,x+.89*r*sin(j*.21),y+r*(.2+.7*cos(j*.21)));
  const big=r>29;
  const edge=ring(x,y,r,.77*r,big?39:18).map(([u,v],i)=>{
   const m=big&&detail?.87+.14*(1+sin(i*1.31))*.5+.046*n():1;
   return [x+(u-x)*m,y+(v-y)*m+.075*r*n()-(big?.09*r:0)]
  });
  if(big&&detail){
   for(let j=-16;j<=16;j++){
    const a=j*.079;
    arc(x,y+.12*r,x+.59*r*sin(a*.9),y+.33*r*cos(a),x+.94*r*sin(a),y+r*(.2+.706*cos(a)),j%2?'#995970':'#f7e5b1',1.44)
   }
  }
  path(edge,g(x-.29*r,y-.39*r,r*1.23,tone(f,.51),tone(f,-.56)),ink,1.37);
  if(big&&detail){
   c.save();c.clip();
   for(let i=0;i<39;i++){
    const P=edge[i],u=P[0]-x,v=P[1]-y,m=.28+n()*.48;
    shape([P[0],P[1],x+u*m,y+v*m,edge[(i+1)%39][0],edge[(i+1)%39][1]],i%2?'#f1c6a934':'#34174332')
   }
   for(let i=0;i<106;i++){
    const t=n()*T,L=n()*.92;
    dot(x+r*L*cos(t),y+r*(L*sin(t)*.73-.07),.46+n()*1.28,'#fff4dc77')
   }
   c.restore()
  }
  if(detail){
   for(let j=0;j<15;j++){
    const t=j*2.4,l=(.24+.54*n())*r,U=x+cos(t)*l,V=y+sin(t)*l*.79;
    oval(U,V,r*(.031+n()*.043),r*.042,lamp?'#dcfff7':'#ffdea6b8')
   }
   for(let i=0;i<12;i++){
    let t=i*T/12;
    line(tone(f,.69)+'68',.84,x+.49*r*cos(t),y+.39*r*sin(t),x+.91*r*cos(t),y+.72*r*sin(t))
   }
   arc(x-.81*r,y-.27*r,x-.39*r,y-.86*r,x+.13*r,y-.65*r,'#fff2cdaf',1.6)
  }
  if(big&&detail){
   wash(x-r*.11,y-r*.19,r*.39,r*.31,'#361931a3');
   arc(x-r*.29,y-r*.17,x-r*.11,y-.042*r,x+.12*r,y-r*.21,'#ffd9af92',1.8)
  }else oval(x-.08*r,y-.18*r,r*.19,r*.13,tone(f,.14),dark,.74)
 }
 function fungus(k,x,y,r,n,upper){
  if(k==='giant_mushroom'){
   if(upper){
    const f=id==='mycelia'?'#de7948':'#a063c6';
    cap(x,y-.16*r,1.18*r,f,n);
    for(let j=0;j<4;j++){let a=j*.67+.24;dot(x+r*.86*cos(a),y+r*(.73*sin(a)+.08),r*.057,'#ffeab3');glob(x+r*.86*cos(a),y+r*(.73*sin(a)+.12),r*.26,'#ffd995af')}
   }else{
    hyphae({pos:{x,y},radius:r},n);
    for(let i=0;i<5;i++)limb(x,y,x+r*.71*cos(i*1.26),y+r*.67*sin(i*1.26),r*.24,.04*r,'#c5a090');
    oval(x,y,r*.41,.51*r,'#ad857f',ink);oval(x,y-r*.28,.53*r,.36*r,'#f2d8a8',ink);
    for(let j=0;j<2;j++)cap(x+r*(j-.58),y+.52*r,r*(.19+j*.12),'#cf7352',n)
   }
  }else if(k==='shelf_fungus'){
   limb(x-.81*r,y-.34*r,x+.73*r,y+.24*r,r*.41,r*.34,'#634031');
   for(let i=0;i<5;i++){
    const X=x+(i-2)*r*.39,Y=y+(.15*(i-2)+(i%2?-.29:.24))*r;
    for(let j=0;j<4;j++){
     const R=r*(.45-.086*j);
     at(X,Y,i%2?3.46:.25,()=>{
      c.beginPath();c.moveTo(-R,-.22*R);c.bezierCurveTo(-1.26*R,R,.92*R,1.12*R,R,-R*.14);
      c.quadraticCurveTo(0,-R*.44,-R,-R*.22);finish(['#f8d88f','#b15b3b','#e0974f','#834031'][j],j?dark:ink,.69);
      if(detail&&j===0)for(let l=-3;l<=3;l++)line('#ad7552',.89,R*l*.13,-R*.24,R*l*.23,R*(.73-.039*l*l))
     })
    }
   }
  }else if(k==='puffcap_cluster'){
   for(let i=0;i<9;i++){
    const X=x+.72*r*cos(i*2.4)*(1-i/9),Y=y+.69*r*sin(i*2.4)*(1-i/9),R=r*(.22+n()*.19);
    dot(X,Y,R,g(X-.28*R,Y-.5*R,R*1.3,'#ffecb4','#98694d'),ink,.97);
    oval(X,Y-R*.43,.35*R,.2*R,'#4e392c','#d6925a');if(detail)dot(X+R*.45,Y-R*.29,.93,'#ffe6ac')
   }
  }else if(k==='burst_sac'||k==='spore_pod'||k==='venom_bloom'){
   const sac=k==='burst_sac',pod=k==='spore_pod',f=sac?'#c262b4':pod?'#e29855':'#bad155';
   for(let i=0;i<9;i++)lance(x,y,i*T/9,r*(.75+n()*.48),r*.36,i%2?green:leaf,ink,.88);
   dot(x,y,.66*r,g(x-.23*r,y-.21*r,r*.93,tone(f,.49),tone(f,-.63)),ink,1.21);
   if(sac){
    for(let j=-2;j<=2;j++)arc(x-.1*r,y-.58*r,x+j*.57*r,y,x+.06*r,y+.61*r,'#643158',1.32);
    line('#ffe5e8',1.42,x,y-.57*r,x-.19*r,y-.07*r,x+.04*r,y+.34*r)
   }else if(pod){
    for(let j=0;j<7;j++){const X=x+.36*r*sin(j),Y=y+.37*r*cos(j);dot(X,Y,.148*r,'#6d3435','#ffdf8e');dot(X-.5,Y-.67,.068*r,'#f6c262')}
   }else{
    for(let j=0;j<6;j++)lance(x,y,j*T/6,r*.88,.32*r,'#819931',ink,.7);
    dot(x,y,r*.33,'#2b4021','#eafd81');for(let i=0;i<4;i++)dot(x+r*.21*sin(i*1.57),y+r*.21*cos(i*1.57),r*.09,'#e1f58c')
   }
   glob(x,y,r*1.48,f+'69')
  }else{
   const l=k==='glow_cap',f=l?'#3de3cb':'#e05747';
   for(const [a,b,h] of [[-.54,.18,.39],[.52,.33,.33],[.03,-.21,.65]]){
    limb(x+a*r,y+(b+.37)*r,x+a*r,y+b*r,r*.11,r*.078,'#ffdd98');
    cap(x+a*r,y+b*r,h*r,f,n,l)
   }
   if(l)glob(x,y,r*1.66,'#8affdd88')
  }
 }
 function special(k,x,y,r,n,a){
  if(k==='glowworm_veil'&&detail){
   // A curtain of silk hangs below the crook of a rooted, broken bough.
   at(x,y,0,()=>{
    c.scale(r/40,r/40);
    const bark='#674030';
    wash(0,17,67,43,'#102322ca');
    for(let s of [-1,1]){
     for(let i=0;i<3;i++)limb(s*32,9,s*(19+i*16),29-i*5,6,1.25,bark);
     limb(s*32,16,s*31,-24,8,5,bark);
     limb(s*32,-15,s*43,-34,3.2,.5,bark);
     line('#cd9861',1.25,s*30,10,s*29,-4,s*33,-13);
     for(let i=0;i<5;i++)lance(s*33,17,-1.9+(i-2)*.58,11+n()*12,6,i%2?'#5a8849':'#99b355',ink,.88)
    }
    shape([-38,-15,-33,-30,-11,-38,11,-36,29,-33,38,-23,39,-13,25,-19,5,-24,-13,-24,-24,-20],bark,ink,2);
    line('#d19c60',2,-35,-24,-14,-33,3,-34,26,-29,35,-23);
    line('#2c2320',1,-29,-23,-8,-30,11,-29,30,-25);
    for(let j=0;j<20;j++){
     const U=n()*57-29,V=-34+abs(U)*.18;
     oval(U,V,2+n()*5,n()*3+2,j%3?'#4d723e':'#91aa4b',ink,.55)
    }
    for(let j=0;j<10;j++){
     const U=-25+j*5.45,V=-27+abs(U)*.22,L=17+21*n()+8*(j%3===0);
     arc(U,V,U-2,V+6,U+.55,V+L,'#a8fff0',.88);
     glob(U,V+L,13,'#45e4c2c1');
     for(let i=0;i<4;i++)dot(U+.46,V+L-i*4.2,2.36-i*.49,'#94ffee',ink,.48);
     dot(U,V+L,1.34,'#e7ffff')
    }
   })
  }else if(k==='glowworm_veil'){
   for(let i=-4;i<=4;i++){
    const X=x+i*r*.23,Y=y-r*.83+r*.29*abs(i)/4,L=(.68+n()*.88)*r;
    if(i<4)limb(X,Y,X+.26*r,Y,.115*r,.127*r,'#657572');
    arc(X,Y,X-r*.19,Y+.25*r,X+1,Y+L,'#81cfc7',.98);
    for(let j=0;j<4;j++)dot(X,Y+L-j*.16*r,r*(.083-j*.012),'#9affef',ink,.52);
    glob(X,Y+L,.42*r,'#4feadabd')
   }
  }else if(k==='web'){
   for(let i=0;i<8;i++){
    const t=i*T/8;line('#f2efdaa6',.9,x,y,x+cos(t)*r,y+sin(t)*r);
    for(let j=1;j<=4;j++){const L=r*.22*j;arc(x+L*cos(t),y+L*sin(t),x+L*.71*cos(t+.39),y+L*.71*sin(t+.39),x+L*cos(t+.785),y+L*sin(t+.785),'#fcead2bb',.71)}
   }
  }else if(k==='spelunker_pack'){
   if(detail&&!Patina.archived)return Patina.pack(c,x,y,r,a);
   at(x,y,a*.3,()=>{
    const rect=(u,v,w,h,f)=>shape([u,v,u+w,v,u+w,v+h,u,v+h],f,ink,1.04);
    rect(-.69*r,-.65*r,1.29*r,1.33*r,'#985737');rect(-.54*r,-.47*r,.99*r,.72*r,'#bb8850');
    rect(-.89*r,-.93*r,1.74*r,.44*r,'#d3ad78');oval(.81*r,-.71*r,.12*r,.24*r,'#795338',ink);
    for(let j of [-1,1]){rect(r*(.41*j-.1),-.97*r,.14*r,1.53*r,'#593428');rect(r*(.41*j-.14),-.11*r,.2*r,.18*r,'#e2b26e')}
    dot(-.76*r,.29*r,r*.26,'#c78233',ink);dot(-.76*r,.29*r,r*.13,'#ffe5a8')
   })
  }else if(k==='guano_heap'||k==='barrow_mound'){
   const q=k==='barrow_mound';
   for(let i=0;i<18;i++){
    const u=sin(i*2.4)*r*(1-i/18)*.85,v=cos(i*2.4)*r*(1-i/18)*.69;
    flake(x+u,y+v,r*.47,r*.41,tone(q?'#75603a':'#987b57',n()*.41-.24),n,.2)
   }
   if(q){
    for(let i=0;i<5;i++)facet(x+r*.49*cos(i*.76),y+r*.56-r*.46*sin(i*.76),r*.23,n,stone);
    oval(x,y+r*.51,.34*r,.23*r,ink);
    for(let i=0;i<7;i++)lance(x-r*.31,y-r*.32,i*.64-3.5,r*.59,r*.17,green,ink,.55)
   }else for(let i=0;i<21;i++)dot(x+r*(n()-.5),y+.52*r*(n()-.5),n()*1.51+.3,'#e9ddb3')
  }else if(k==='bone_cairn'||k==='marrow_moult'||k==='gore_stakes'){
   if(k==='bone_cairn'){
    for(let i=0;i<5;i++)facet(x+r*.61*cos(i*1.26),y+.41*r*sin(i*1.26),r*.45,n,stone);
    shore.relic({kind:'bone_pile',pos:{x,y:y-.34*r},rot:a,radius:r*.8},n)
   }else for(let i=0;i<6;i++){
    const skull=k==='marrow_moult',X=x+(i-2.5)*r*.32,Y=y+.22*r*sin(i*.83);
    if(skull){
     for(let j of [-1,1])arc(X,Y,X+.26*r,Y+.37*r*j,X-.11*r,Y+j*r*(.61+n()*.22),'#e6c694',r*.12);
     dot(X,Y,r*.14,'#f3d697',ink)
    }else{
     const h=r*(.64+n()*.52);
     limb(X,Y+.65*r,X+.09*r,Y-h,.118*r,.018*r,'#75402c');
     oval(X,Y-h*.45,r*.13,r*.26,'#882d29',ink);line('#deb782',1.79,X-.13*r,Y,X+.14*r,Y+1)
    }
   }
  }else if(k==='marsh_wisp'){
   for(let i=0;i<3;i++){const X=x+r*.51*cos(i*2.1),Y=y+r*.42*sin(i*2.1);glob(X,Y,r*.97,'#acff9bd6');lance(X,Y,-1.28,.64*r,r*.19,'#d8ffbf');dot(X,Y,.14*r,'#f6ffe0')}
  }else if(k==='brazier'||k.endsWith('_vent')){
   const bowl=k==='brazier',lava=k==='lava_vent',f=lava?'#ff5322':'#ffa024';
   if(bowl)for(let i=0;i<3;i++)limb(x,y,x+r*cos(i*2.09),y+r*sin(i*2.09),.13*r,.08*r,'#825339');
   else for(let j=0;j<9;j++)column(x+.72*r*cos(j*.7),y+.61*r*sin(j*.7),r*(.26+n()*.22),n,stone,lava?.62:1.24,.78,6);
   oval(x,y,.72*r,.58*r,ink,bowl?'#e3ac62':'#ff6834',1.33);
   if(!bowl&&!lava){
    for(let i=0;i<7;i++){const t=(i+n()*.5)*T/7,m=n()*.42-.21;line(i%2?'#ffb341':'#e15124',(.043+n()*.061)*r,x,y,x+.26*r*cos(t-m),y+.21*r*sin(t-m),x+.42*r*cos(t+m),y+.36*r*sin(t+m),x+.6*r*cos(t),y+.47*r*sin(t))}
    for(let i=0;i<16;i++){const t=n()*T;flake(x+.48*r*cos(t),y+.4*r*sin(t),r*(n()*.103+.041),r*.087,'#382233',n,t)}
    dot(x,y,.22*r,'#ff752b');dot(x,y,.11*r,'#fff097')
   }else{
    for(let i=0;i<11;i++){let X=x+(n()-.5)*r*.93,Y=y+n()*.31*r; lance(X,Y,-1.14-n()*.89,r*(.39+n()*(bowl?1.12:.62)),r*.38,i%2?f:'#ffd246')}
    dot(x,y,.22*r,'#fff9a4')
   }
   glob(x,y,1.76*r,'#ff69008a');if(detail)for(let i=0;i<8;i++)dot(x+(n()-.5)*r*1.46,y-r*(.45+n()*.91),n()*1.65,'#ffdf85')
  }else geology(k,x,y,r,n,a)
 }
 function bottom(ds,pos){
  if(detail)ds=Craft.atelier(c,id,base.paint,shade,ground,lit,stone).paint(ds);
  const common=ds.filter(d=>!baseKinds.has(d.kind)&&!local.has(d.kind)&&!trims.has(d.kind)&&Wild.kinds.has(d.kind));
  base.bottom(common);
  for(const d of ds){
   const {pos:{x,y},radius:r,kind:k}=d;
   if(baseKinds.has(k)||!local.has(k)&&!trims.has(k))continue;
   const a=d.rot||0,n=rand(seed(x,y));
   if(detail&&k==='watcher_stone'){Sight.paint(c,d,pos);continue}
   if(detail&&k==='standing_stone'){Sight.paint(c,d,null,'base');continue}
   if(k==='ice_spike'||k==='icicle_cluster'){base.bottom([d]);continue}
   if(Tides.kinds.has(k)){
    if(detail)Tides.draw(c,id,d,ds,forms,D,time);else base.bottom([d]);
    continue
   }
   if(detail&&!['web','shardgrass','glowworm_veil','bridge','rotten_bridge','marsh_wisp'].includes(k))wash(x+.33*r,y+.38*r,r*1.48,r*1.22,ink+'a4',-.35);
   if(k.startsWith('petrified_'))fossil(k,x,y,r,n,false,a);
   else if(/fungus|mushroom|_cap$|toadstool|_sac$|spore_pod|puffcap|venom_bloom/.test(k))fungus(k,x,y,r,n,false);
   else if(k==='kelp'||k==='giant_kelp')shore.kelp(d,n);
   else if(k==='coral')shore.coral(x,y,r,n,false);
   else if(k==='gas_pod'||k==='jungle_bloom')shore.herbs(d,n);
   else if(k==='strangler_root')shore.thorn(d,n);
   else if(trims.has(k)&&k!=='rubble'){
    shore.relic(d,n);
    if(k==='bridge'&&hot&&detail)at(x,y,a,()=>{
     for(const s of [-1,1]){
      line('#ffad59',1.3,-r,s*.75*r,r,s*.75*r);
      for(const v of [-1,1]){dot(r*.85*v,r*.72*s,r*.123,'#65483e',ink,.95);dot(r*.84*v,r*.72*s,r*.061,'#deb278')}
     }
    })
   }
   else special(k,x,y,r,n,a)
  }
 }
 function upperArt(ds,pos){
  base.upperArt(ds,pos);
  for(const d of ds)if(top.has(d.kind)){
   const {pos:{x,y},radius:r,kind:k}=d,n=rand(seed(x,y)+90);
   alpha(pos&&hypot(pos.x-x,pos.y-y)<r*1.48+18?.21:1,()=>{
    if(k==='giant_mushroom')fungus(k,x,y,r,n,true);else fossil(k,x,y,r,n,true,0)
   })
  }
 }
 return {under,bottom,upperArt,deposits}
}
function ledge(c,id,phase,x,y,r,gx,gy,N,S,W,E){
 const col='#'+palettes[id].split(' ')[7],n=rand(seed(gx,gy));
 c.save();c.globalAlpha=1;c.translate(x,y);c.fillStyle=tone(col,-.46);c.fillRect(0,0,r,r);
 if(phase===3){
  for(const [test,a] of [[N,0],[S,PI],[W,-PI*.5],[E,PI*.5]]){
   if(!test)continue;
   c.save();c.translate(r/2,r/2);c.rotate(a);c.translate(-r/2,-r/2);
   c.beginPath();c.moveTo(0,0);c.lineTo(r,0);c.lineTo(r,r*.36);c.lineTo(.4*r,r*(.24+n()*.45));c.lineTo(0,r*.34);c.closePath();
   c.fillStyle=tone(col,a>0?-.31:.07);c.fill();c.strokeStyle='#131321';c.lineWidth=1.2;c.stroke();
   c.fillStyle=tone(col,.43);c.fillRect(0,1,r,1.6);c.restore()
  }
 }
 c.restore()
}
return {atelier,kinds,top,baseKinds,palettes}
})();
