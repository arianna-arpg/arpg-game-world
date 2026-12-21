import { scatter, grain } from './scatter.js';
import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Under } from './under.js';
import { Heights } from './heights.js';
import { Craft } from './craft.js';
import { Sight } from './sight.js';
import { Wake } from './wake.js';
import { Detail } from './motions.js';
import * as CragArt from '../emberCrag';
// Warfronts and the two rivers. Use the Fieldbook mineral & foliage
// painters, with different fracture beds, silhouettes and local light.
export const Nether=(()=>{
const {PI,cos,sin,atan2,sqrt,abs,min,max,hypot,round,floor}=Math,T=PI*2;
const {rand,seed,noise,tone,mix,clamp,smooth}=Wild,set=s=>new Set(s.split(' '));
const kinds=set('chasm bridge rock cliff mud wall rotten_bridge hate_glass hell_fin impaler_stake bone_pile dead_tree rock_spire scree soul_cage gore hell_chain abyssal_rent rib_arch black_obelisk gallows rusted_snare hate_rent siege_wreck gabion siege_shot powder_magazine shell_crater war_standard powder_keg hate_brazier cinder ember_fissure maw_pit nerve_root chitin_fin caul_sac caul_eyes black_umbilic obsidian demon_banner pyre_heap lava_vent ember_vent bone_pier soul_gate wake_lantern drowned_cairn sunken_statue pale_rushes candle_raft torture_rack hate_idol burial_urn clay_pots web lava abyss_spine abyss_crack vines water ice ley_conduit ley_font chronolith thicket swamp bog');
const surface=set('chasm mud cinder water ice lava swamp bog');
const terrain=set([...surface].join(' ')+' gore shell_crater ember_fissure hate_rent abyssal_rent maw_pit nerve_root abyss_crack ley_conduit');
const olds=set('bone_pile burial_urn clay_pots web obsidian lava_vent ember_vent');
const colors={
 cinderlands:'34323c 79675d c7a178 75636a ff9756',
 wasteland:'362539 764245 b87654 69434f ff6448',
 grindfields:'3d3840 756555 b29b72 77675b f9a452',
 siegefront:'433238 815042 b37a55 66494b ffc56b',
 ordnance_yard:'282634 5b4d50 927555 685357 ff912f',
 hell_steppes:'462331 985236 d88b43 713940 ff9145',
 caul:'321e39 723957 b56a7f 784263 ff9cb4',
 river_of_flame:'2c2131 63424a a46a52 60444c ff782f',
 river_of_souls:'203341 577477 9fb4a0 566e77 95f8ff',
 durance:'182832 46554e 81916c 475548 b3f67c',
 hellion_rift:'322133 70404c ad583e 613a52 ff6c21',
 abyssal_rift:'191832 474268 8982b0 484166 c296ff',
 leyline_nexus:'173046 386077 7dbbb6 47667c 83ffff',
 eldritch:'192c32 3c6256 88894f 494b59 d8a0ff'
};
function atelier(c,id,phase,forms,D,walk){
 const fin=phase===3,[lo,mid,hi,stone,light]=colors[id].split(' ').map(s=>'#'+s);
 const sea=id==='river_of_souls',forge=id==='ordnance_yard',fort=id==='durance',field=id==='grindfields'||id==='siegefront',caul=id==='caul',rift=id==='abyssal_rift',wet=id==='eldritch',ley=id==='leyline_nexus',hot=/hell|flame|cinder/.test(id);
 const wild=Wild.atelier(c,wet?'marsh':hot?'downs':'highland',phase,forms,D,[lo,mid,hi,mid,'#302535',wet?'#316054':'#62492f',wet?'#9bbb67':'#bb9854',stone,light].map(v=>v.slice(1)).join(' '));
 const deep=Under.atelier(c,hot?'magma_gallery':sea?'sunken_ruin':ley?'crystal':rift?'depths':'cavern',phase,forms,D);
 const ridge=Heights.atelier(c,'char_reach',phase,forms,D);
 const {path,shape,oval,dot,at,wash,alpha,finish,lance,line,flake,limb}=wild.paint;
 const ink='#1c1421',bronze='#bf7541',iron='#545061',shine='#bab6b4',ivory='#f1d8a1',bone='#b79771',wine='#9d2434',ember='#ff7744',honey='#ffe797',pale='#a8f4e3',moss='#44786c',dusk='#282333';
 function grad(x,y,u,v,...cols){const g=c.createLinearGradient(x,y,u,v);cols.forEach((a,i)=>g.addColorStop(i/(cols.length-1),a));return g}
 const metal=(x,w)=>grad(x-w,0,x+w,0,iron,shine,iron,dusk);
 const oak=(x,w)=>grad(x-w,0,x+w,0,'#6d3826','#bb7940','#79412a','#442029');
 const arc=(x,y,u,v,X,Y,f,l)=>{c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,X,Y);finish(null,f,l)};
 const box=(x,y,w,h,f,s=ink,l=1.25)=>shape([x,y,x+w,y,x+w,y+h,x,y+h],f,s,l);
 function fracture(x,y,a,L,w,n,col){
  const p=[];for(let j=0;j<=10;j++){
   const v=(n()-.5)*L*.16,u=L*(j/10-.5);
   p.push(x+cos(a)*u-sin(a)*v,y+sin(a)*u+cos(a)*v)
  }
  line(ink+'94',w+1.4,...p);line(col,w,...p);
  if(fin)for(let i=2;i<9;i+=3){
   const u=p[2*i],v=p[2*i+1],q=a+(i%2?-.87:.87);
   line(col,w*.66,u,v,u+L*.095*cos(q+.3),v+L*.095*sin(q+.3),u+L*.22*cos(q),v+L*.22*sin(q))
  }
 }
 function ground(b){
  const {x,y,w,h}=b,n=rand(seed(x,y)+708),step=2,W=Math.ceil(w/step),H=Math.ceil(h/step);
  const q=document.createElement('canvas');q.width=W;q.height=H;
  const g=q.getContext('2d'),m=g.createImageData(W,H);
  const table=Array.from({length:256},(_,i)=>{
   const v=parseInt((i<128?mix(lo,mid,i/128):mix(mid,hi,i/127-1)).slice(1),16);return [v>>16,v>>8&255,v&255,255]
  });
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const u=x+i*step,v=y+j*step,a=noise(u/176,v/167),z=noise(u/68,v/57),p=noise(u/16,v/16),l=noise(u/4,v/5);
   let k=.51+.71*(a-.5)+.35*(z-.5)+.23*(p-.5)+.15*(l-.5)+.055*(grain(u,v)-.5);
   const fold=v+.35*u+31*z+5*p+48*a;
   if(!fin)k=.31+.39*a;
   else if(caul)k+=.14*sin(.14*fold)+.052*cos(.32*fold);
   else if(field)k+=.18*(noise(u/112,fold/11)-.5)-.067*(p<.34);
   else if(sea)k+=.105*cos(fold*.17)+.08*noise(fold/34,u/88);
   else if(rift||ley)k+=.093*sin(.075*(v-u-81*z))-.12*(p<.28);
   else if(wet)k+=.12*sin(fold*.06+3*p);
   else if(!fort&&!forge)k+=.13*(noise(u/48,fold/29)>.58)-.08;
   m.data.set(table[round(255*clamp(k))],(j*W+i)*4)
  }
  g.putImageData(m,0,0);c.drawImage(q,x,y,2*W,2*H);
  if(!fin)return;
  if(fort&&revised)Craft.atelier(c,id,wild.paint,lo,mid,hi,stone).pave(b,light);
  else if(fort||forge){
   const dx=fort?57:75,dy=fort?39:51;
   for(let j=floor(y/dy);j<=(y+h)/dy;j++)for(let i=floor(x/dx)-1;i<=(x+w)/dx+1;i++){
    const X=i*dx+(j%2)*dx*.5,Y=j*dy,n=rand(seed(i,j)+444),t=n()*5;
    shape([X+2,Y+t,X+dx-4,Y+1,X+dx,Y+5,X+dx-1,Y+dy-3,X+t,Y+dy],n()>.5?lo+'48':hi+'36',ink+'91',1.65);
    line(hi+'a3',1.24,X+2,Y+dy-7,X+3,Y+t+1,X+dx-5,Y+2);
    if(forge){
     for(const u of [X+5,X+dx-6])for(const v of [Y+7,Y+dy-7])dot(u,v,2,bronze,ink,1)
    }else if(n()>.64)fracture(X+23,Y+19,1,44,1,n,lo)
   }
  }else if(field){
   for(let i=floor((y+x*.29-240)/252);i<=(y+h+(x+w)*.29+125)/252;i++)for(const s of [-1,1]){
    const v=i*252+103+s*24;
    for(let u=floor((x-70)/11)*11;u<x+w+60;u+=11){
     const V=v-u*.29+12*sin(u*.013),n=rand(seed(u,v));
     if(n()<.8)line('#301e2191',3,u,V-4,u+4,V+7);
     wash(u,V,33,15,ink+'24',-.3)
    }
   }
  }else if(caul||wet){
   for(const [X,Y,n,i] of scatter(b,8600,84,25829)){
   const a=n()*T;
    wash(X,Y,72,44,lo+'a5',a);
    for(let j=0;j<3;j++){
     const u=28+n()*48;
     arc(X-u,Y-17,X,Y+sin(a)*54+j*10,X+u,Y+26,lo+'bd',5);
     arc(X-u,Y-19,X,Y+sin(a)*54+j*10-3,X+u,Y+24,hi+'9b',1.3)
    }
    for(let j=0;j<6;j++){
     const U=X+n()*30-15,V=Y+n()*20-10,R=2+n()*6;
     if(caul){oval(U,V,R,R*.76,mid,lo,.92);arc(U-R*.79,V,U-R*.41,V-R,U+R*.69,V-R*.3,'#efa59e97',.86)}
     else lance(U,V,n()*T,n()*18+7,6,'#7a935f',lo,.81)
    }
   }
  }else if(sea){
   for(const [U,V,n,j] of scatter(b,6200,105,18629)){
    wash(U,V,94,29,'#a4e7d852',-.25);
    for(let i=0;i<4;i++)arc(U-33,V+7*i,U,V-13+i*4,U+30,V-7+i*5,'#b4c4a681',1.1)
   }
  }else{
   for(let j=floor((y-130)/62);j<=(y+h+130)/62;j++)for(let i=floor((x-130)/62);i<=(x+w+130)/62;i++){
    const n=rand(seed(i,j)+342),X=(i+n())*62,Y=(j+n())*62,q=n()*T,L=19+55*n();
    if(id==='cinderlands')wash(X,Y,94,16,'#d6c0a148',-.34);
    else flake(X,Y,L,L*(rift?.26:.54),n()>.5?lo+'48':hi+'32',n,rift?-.37:q);
    if(n()<.26)fracture(X,Y,q,L*1.21,.55+n()*.85,n,n()>.72?light+'ac':lo+'d8')
   }
  }
  for(const [u,v,n,i] of scatter(b,468,12,1433)){
   const r=n()*4+.6;
   if(!caul)flake(u,v,r,r*.6,n()>.39?lo+'b8':hi+'b8',n,n()*PI);
   if(i%9===0&&!(field||forge)){wash(u,v,8,7,light+'78');dot(u,v,1+n(),light+'cf')}
  }
 }
 // The river uses the actual water and dock grid in game. The composition
 // has its own channel so the shore furniture can be viewed together.
 function crossing(b,maskOnly=false){
  if(!sea)return;
  const {x,y,w,h}=b,n=rand(seed(x+33,y+2)),water=new Path2D(),deck=new Path2D(),bankLine=new Path2D(),edge=[];
  if(walk?.regionAt){
   const r=walk.cell||30;
   // Join neighboring cell centers. Round the turns at the midpoint so
   // even narrow spits and the tiny ferry islands keep their footprints.
   const h2=r/2;
   for(let X=floor(x/r)*r;X<x+w+r;X+=r)for(let Y=floor(y/r)*r;Y<y+h+r;Y+=r){
    if(walk.regionAt(X+1,Y+1)==='boardwalk')deck.rect(X,Y,r,r);
    const p=[[X-h2,Y-h2],[X+h2,Y-h2],[X+h2,Y+h2],[X-h2,Y+h2]];
    const k=p.map(q=>walk.regionAt(...q)),sea=k.map(a=>a==='soul_water'),m=sea.filter(Boolean).length;
    if(!m)continue;
    if(m===4){water.rect(X-h2,Y-h2,r,r);continue}
    const shore=k.includes('ground'),first=sea.findIndex((v,i)=>v&&!sea[(i+3)%4]);
    for(const i of m===2&&sea[(first+2)%4]?[first,first+2]:[first]){
     const P=p[i],S=p[(i+3)%4];
     const A=[(P[0]+S[0])/2,(P[1]+S[1])/2];
     water.moveTo(...A);let j=i;
     do{water.lineTo(...p[j]);j=(j+1)%4}while(sea[j]);
     const B=[(p[j][0]+p[(j+3)%4][0])/2,(p[j][1]+p[(j+3)%4][1])/2];
     water.lineTo(...B);water.quadraticCurveTo(X,Y,...A);water.closePath();
     if(shore){
      bankLine.moveTo(...B);bankLine.quadraticCurveTo(X,Y,...A);
      edge.push([(A[0]+B[0]+2*X)*.25,(A[1]+B[1]+2*Y)*.25])
     }
    }
   }
  }else if(w>320){
   const bank=(X,s)=>204+sin(X*.012)*34+s*(75+cos(X*.021)*14);
   for(let s of [-1,1])for(let i=0;i<=64;i++){
    const X=x+(s<0?i:64-i)*w/64,Y=bank(X,s);water.lineTo(X,Y);
    if(i%2===0)edge.push([X,Y])
   }
   water.closePath()
  }else if(id==='river_of_souls')water.rect(x,y,w,h);
  channel=water;if(maskOnly)return;
  c.save();c.clip(water);c.fillStyle='#19485c';c.fill(water);
  if(fin)for(const [X,Y,n,i] of scatter(b,900,75,2729)){
   wash(X,Y,68,19,n()>.5?'#75c8bb8c':'#101a499a',-.2);
   arc(X-32,Y+8,X+3,Y-7,X+27,Y-5,'#a0f6e988',.92);
   if(i%(walk?41:17)===0){
    const q=rand(seed(X,Y)+83);
    at(X,Y,q()*.52-.33,()=>alpha(.45+q()*.54,()=>{
     const R=.66+q()*.56;c.scale(R,R);
     for(let j=0;j<3;j++)arc(-4,j*2,-17,-9-j*3,-35-q()*26,8+q()*10,'#aaffef8a',2.2-j*.4);
     if(walk&&q()<.36){
      oval(-1,1,6,5,'#c7fff887');
      for(let j=-2;j<=2;j++)arc(0,1,4,j*2,13-abs(j)*2,j*4-3,'#c7fff892',1.9)
     }else{
      oval(0,0,6,8,'#cefff5b4');for(let j of [-1,1])dot(j*2,-1,1.5,lo)
     }
    }))
   }
  }
  c.restore();
  for(const [X,Y] of edge){
   wash(X,Y,36,30,'#98fff589');
   if(fin)for(let j=0;j<5;j++)dot(X+n()*14-7,Y+n()*17-8,n()*1.67+.66,pale)
  }
  if(walk){c.save();c.strokeStyle='#bfffea99';c.lineWidth=1.4;c.stroke(bankLine);c.clip(deck);c.fillStyle='#604337';c.fill(deck);
   for(let u=floor(y/13)*13;u<y+h;u+=13)line(bone,1.75,x,u,x+w,u);c.restore()}
 }
 // The same underlying fibers continue into the raised lips and sacs.
 function socket(d,lip=false){
  const {pos:{x,y},kind:k,radius:r}=d,n=rand(seed(x,y)+21);
  const warm=!caul,deep=warm?'#501427':'#411432',rim=warm?'#da5960':'#c56d8a',pink=warm?'#fa9a7a':'#f6a4b0';
  const pit=k==='maw_pit',h=k==='nerve_root'?0:pit?.14:.39;
  at(x,y,0,()=>{
   c.scale(r/32,r/32);
   if(!lip){
    wash(0,4,63,51,deep+'e9');
    for(let j=0;j<16;j++){
     const a=j*T/16+n()*.23,R=37+n()*29,X=R*cos(a),Y=R*.65*sin(a),U=X*.63+sin(a)*14,V=Y*.58;
     arc(0,3,U,V,X,Y,deep+'86',3.7);
     arc(0,2,U,V-1,X,Y,rim+'96',1.56);
     arc(U*.73+.21*X,V*.73+.2*Y,U,V,X+14*cos(a+1),Y+9*sin(a+1),deep+'92',1.16);
     if(j%3===0)oval(X*.84,Y*.84,2.9,1.9,rim+'99',deep+'ab',.7)
    }
    if(h)for(let i=0;i<4;i++){
     const Y=8+i*2.4;
     arc(-34,-1,0,Y*2,34,1,i%2?rim+'a8':deep+'ba',4.6-i*.7)
    }
   }else if(!pit&&h){
    const count=k==='black_umbilic'?4:k==='caul_sac'?3:k==='caul_eyes'?2:1;
    for(let j=0;j<count;j++){
     const U=-30+(j+n()*.22)*60/count,V=U+62/count;
     const Y=8+n()*6,H=Y+(k==='chitin_fin'?16:8+n()*10);
     arc(U,Y-6,U+12,H,V,Y-4,deep+'cc',5.4);
     arc(U,Y-5,U+12,H,V,Y-4,rim+'b5',3.7);
     arc(U+1,Y-5,U+9,H-3,V-2,Y-4,pink+'cd',1.16);
     arc(U+4,Y,U,Y+9,U*1.5,Y+11+n()*10,deep+'ad',1.7)
    }
   }
  })
 }
 function vent(d,sparks=true){
  const {pos:{x,y},radius:r,kind:k}=d,n=rand(seed(x,y)+142),lava=k==='lava_vent';
  at(x,y,-.21,()=>{
   c.scale(r/32,r/32);
   wash(0,4,65,56,'#311c27ed');wash(1,-2,49,40,'#f5501a99');
   const N=17,ring=Array.from({length:N},(_,i)=>{
    const a=T*i/N,R=22+n()*8;
    return [R*cos(a),R*.75*sin(a)]
   });
   for(let i=0;i<N;i++){
    const [X,Y]=ring[i],[U,V]=ring[(i+1)%N],s=1.15+n()*.52;
    if(i%3===0){
     fracture(X*1.34,Y*1.43,atan2(Y,X),41,1.8,n,'#773431');
     line('#fd8737',1.25,X,Y,X*1.29+3,Y*1.27,X*1.73,Y*1.61)
    }
    shape([X*.62,Y*.62,X*s,Y*s,U*1.32,V*1.32,U*.68,V*.68],grad(X*.6,Y*.6,X*s,Y*s,ink,'#634045','#704a3900'));
    shape([X*.65,Y*.65,X,Y,U*.91,V*.96,U*.63,V*.61],i%3?stone:lo,ink+'8c',.93);
    line('#ff944d',1.2,X*.71,Y*.71,U*.67,V*.67);
    for(let j=0;j<3;j++)flake(X*(1+n()*.62),Y*(1+n()*.78),1+n()*4,n()*3+.6,j?stone:lo,n,n()*T)
   }
   path(ring.map(([u,v])=>[u*.71,v*.73]),grad(1,-16,2,15,'#210f1b','#9b2317','#ff8023'),ink,1.76);
   if(lava){
    path(ring.map(([u,v])=>[u*.62,v*.43+3]),grad(0,-6,0,12,'#b22115','#ff7322','#fff184'),'#ff9d3d',1.2);
    for(let j=0;j<4;j++){const u=j*5-8;dot(u,1+n()*6,1+n()*3,honey,ember,1.1)}
    shape([-7,3,-4,-5,3,-16,2,-6,8,-4,9,4,5,6],'#ff8326');line(honey,2,-3,3,1,-4,1,-8)
   }else{
    for(let j=0;j<9;j++){
     const X=n()*25-13,Y=n()*12-3;flake(X,Y,3+n()*4,2+n()*4,j%3?'#442638':'#ff6424',n,n()*T);
     line('#f88a40',.92,X-2,Y,X,Y-2,X+3,Y-1)
    }
   }
   for(let j=0;j<6;j++)wash(4*j-4,-j*7-6,10+j*3,9+j*2,j<2?'#ff983e99':'#afa4a17e');
   wash(0,2,31,22,'#ff6d2157')
  });
  if(sparks)Wake.spray(c,x,y,r,.38,lava)
 }
 function strings(ds){
  const left=new Set(ds.filter(d=>d.kind==='hell_chain')),chains=[];
  while(left.size){
   const first=left.values().next().value,run=[first];left.delete(first);
   for(const dir of [1,-1]){
    let end=first;
    for(;;){
     let pick,dist=Infinity;
     for(const d of left){
      const L=hypot(d.pos.x-end.pos.x,d.pos.y-end.pos.y);
      if(L<dist&&L<(d.radius+end.radius)*1.36){pick=d;dist=L}
     }
     if(!pick)break;
     left.delete(pick);end=pick;if(dir>0)run.push(end);else run.unshift(end)
    }
   }
   const p=run[0],r=p.radius;
   chains.push({...p,pos:run.length>1?p.pos:{x:p.pos.x-r*.83,y:p.pos.y+r*.45},end:run.length>1?run.at(-1).pos:null})
  }
  return chains
 }
 function staple(d){
  const {pos:{x,y},radius:r}=d,n=rand(seed(x,y));
  at(x,y,0,()=>{
   c.scale(r/32,r/32);wash(0,2,47,28,ink+'cc');
   for(let j=0;j<8;j++){
    const a=j*T/8;
    fracture(22*cos(a),13*sin(a),a,18,1,n,lo);
    flake(cos(a)*19,sin(a)*12,6,4,stone,n,a)
   }
   shape([-24,6,-17,-9,14,-10,24,5,17,17,-16,18],grad(0,-10,0,15,shine,iron,ink),ink,2);
   line('#c5925e',2,-22,5,-16,-8,12,-9);
   for(let s of [-1,1]){dot(16*s,7,3.5,bronze,ink,1.3);flake(s*19,16,7,3.2,stone,n,s*.48)}
   for(let j of [-1,1])dot(12*j,5,2.8,bronze,ink,1);
   arc(-10,4,-8,-24,9,2,ink,10);arc(-10,4,-8,-24,9,2,bronze,6);
   arc(-11,1,-9,-21,6,-3,bone,1.45)
  })
 }
 const riverProps=set('sunken_statue pale_rushes drowned_cairn');
 function cut(d){
  const sprite=document.createElement('canvas');sprite.width=288;sprite.height=336;
  const g=sprite.getContext('2d'),k=96/d.radius;
  g.translate(144,216);g.scale(k,k);g.translate(-d.pos.x,-d.pos.y);
  atelier(g,id,3,forms,D).paint(d);
  return sprite
 }
 function wetBase(d){
  const {x,y}=d.pos,r=d.radius,s=r/32;
  c.save();c.resetTransform();
  const wet=(X,Y)=>channel&&c.isPointInPath(channel,X,Y);
  // Distance to the nearest bank approximates depth on the binary walk grid.
  let depth=0;
  if(wet(x,y)){
   search:for(let step=1;step<=10;step++){
    for(let i=0;i<12;i++)if(!wet(x+r*step*.38*cos(T*i/12),y+r*step*.38*sin(T*i/12)))break search;
    depth=step
   }
  }
  c.restore();
  const level=walk||plotRiver?4-depth*6.7:-9;
  wash(x,y+10*s,r,r*.5,'#0f18297f');
  Detail.immerse(c,cut(d),channel||new Path2D(),x,y,s,level,sin(x+y)*2)
 }
 let plotRiver=false,channel;
 const revised=fin&&!false;
 const organs=set('caul_sac maw_pit nerve_root black_umbilic caul_eyes chitin_fin');
 function under(b,ds,detailOnly=false){
  plotRiver=b.w>320&&sea&&!walk;
  if(!detailOnly)ground(b);
  deep.deposits(b,ds.filter(d=>surface.has(d.kind)));
  if(!detailOnly)crossing(b,true);
  if(revised){
   Wake.pools(c,b,ds.filter(d=>d.kind==='gore'));
   for(const d of ds)if(organs.has(d.kind))socket(d);
   for(const chain of strings(ds))staple(chain)
  }
  for(const d of ds)if(terrain.has(d.kind)&&!surface.has(d.kind)&&!(revised&&d.kind==='gore'))paint(d);
 }
 function paint(d){
  const {kind:k,pos:{x,y},radius:r}=d,n=rand(seed(x,y)),a=d.dir??d.rot??0;
  if(fin&&k==='ember_fissure'&&CragArt)return CragArt.emberCrag(c,x,y,r,a,d.cragSeed);
  at(x,y,0,()=>{
   c.scale(r/32,r/32);c.lineJoin='round';c.lineCap='round';
   if(!(revised&&(organs.has(k)||k==='sunken_statue'||k==='drowned_cairn'))&&!terrain.has(k)&&!['hell_chain','bone_pier','bridge','rotten_bridge','pale_rushes'].includes(k)){
    wash(8,8,40,24,'#120e1cbe',.22);oval(6,6,25,13,ink+'61',null,1,.25)
   }
   if(fin){
    if(['impaler_stake','pyre_heap','hate_brazier','hell_fin','hate_glass','shell_crater','battering_ram','powder_barrels'].includes(k))Patina.foot(c,k,'forge');
    if(k==='maw_pit')Patina.foot(c,k,'clot')
   }
   function plate(X,Y,w,h,f){
    box(X,Y,w,h,f);shape([X,Y,X+4,Y-5,X+w+4,Y-5,X+w,Y],tone(f,.34),ink,1);
    shape([X+w,Y,X+w+4,Y-5,X+w+4,Y+h-5,X+w,Y+h],tone(f,-.35),ink,1);
    if(fin)line(tone(f,.5),1,X+1,Y+h-2,X+1,Y+1,X+w-2,Y+1)
   }
   function cog(X,Y,R,angle=0){
    at(X,Y,angle,()=>{
     oval(0,0,R,R,ink,ink,2);oval(0,0,R*.83,R*.83,'#453030',bronze,2.6);
     for(let j=0;j<8;j++){const t=j*T/8;line(bone,1.8,0,0,cos(t)*R*.77,sin(t)*R*.77)}
     dot(0,0,R*.28,iron,ink,1.4);dot(-1,-1,1.8,shine)
    })
   }
   function flame(X,Y,R,f=ember){
    wash(X,Y-R*.57,R*1.87,R*2.08,f+'ae');
    for(let i=-1;i<=1;i++)lance(X,Y,-PI*.5+.29*i,R*(i?.96:1.68),R*.69,f,goldEdge(f),.8);
    lance(X,Y,-1.76,R,R*.45,f===pale?'#eaffff':honey);
    if(fin)for(let i=0;i<5;i++)dot(X+R*(n()-.5),Y-R*(1+n()),.95,f)
   }
   function goldEdge(f){return tone(f,-.36)}
   function chain(X,Y,U,V,N,R){
    const angle=atan2(V-Y,U-X),L=hypot(V-Y,U-X)/N;
    at(X,Y,angle,()=>{
     for(let j=0;j<N;j++){
      const u=L*(j+.5),v=sin(j*PI/N)*R*.64;
      oval(u,v,L*.71,j%2?R*.57:R,null,ink,3.5);
      oval(u,v,L*.71,j%2?R*.57:R,null,j%2?bronze:shine,1.66)
     }
    })
   }
   function spar(X,Y,U,V,r,f=bronze){
    limb(X,Y,U,V,r+1,r*.72+1,ink);limb(X,Y,U,V,r,r*.72,f);
    if(fin)line(tone(f,.34),1.48,X-1,Y,U-1,V)
   }
   function skull(X,Y,s){
    at(X,Y,0,()=>{
     c.scale(s,s);oval(0,-3,8,7.6,ivory,ink,1.3);box(-4,1,8,6,bone);
     for(const j of [-1,1])oval(j*3,-2,2.2,2.55,ink);line(ink,.9,0,1,0,5)
    })
   }
   function banner(black){
    const cloth=black?'#4e2851':'#a93332',edge=black?'#e399ed':'#efb95f';
    spar(-3,7,1,-53,2.4);spar(-22,-45,24,-49,2.1);
    shape([-19,-43,20,-46,18,-20,24,-10,12,-14,7,-1,0,-11,-7,-6,-6,-18,-19,-10,-14,-29],grad(-16,-20,18,-19,tone(cloth,-.48),cloth,tone(cloth,.19),cloth),ink,1.8);
    if(fin){line(edge,1,-16,-41,17,-44,15,-26);line(tone(cloth,-.37),1,-11,-36,-8,-19)}
    if(black){
     for(let j of [-1,1])lance(j*3,-22,-1.56+j*.81,17,6,edge,ink,.94);
     oval(0,-24,6,9,ember,ink,1.4);oval(0,-24,1.5,6,ink)
    }else for(const j of [-1,1])line(edge,3,j*11,-36,j*4,-27,0,-16,0,-36);
    if(black)skull(0,-50,.9);else shape([-6,-50,1,-63,7,-51,0,-45],iron,ink,1.6)
   }
   if(k==='shell_crater'||k==='gore'||k==='maw_pit'){
    const red=k==='gore',maw=k==='maw_pit';
    function pit(R,f,col){
     const p=[];for(let i=0;i<24;i++){
      const a=T*i/24,q=R*(.87+n()*.18);
      p.push([q*cos(a),q*sin(a)*.81])
     }
     path(p,f,col,1.33)
    }
    wash(0,1,48,41,red?'#630619af':ink+'bf');
    if(red){
     pit(31,'#6d1625bf','#45142486');pit(21,'#941529ac');
     for(let i=0;i<28;i++){const a=n()*T,R=12+n()*29;flake(R*cos(a),R*sin(a)*.76,n()*5+1.1,n()*3+1.1,i%3?'#820e29af':'#dd485440',n,a)}
     if(fin)arc(-17,-9,-8,-15,4,-14,'#ff8d8173',1.55)
    }else if(maw){
     pit(33,'#5b2139',ink);
     for(const j of [-1,1]){
      arc(-31,0,-2,j*47,31,1,ink,11);
      arc(-31,0,-2,j*47,31,1,'#c84e61',7);
      arc(-31,0,-2,j*43,31,1,'#ffac91',1.8)
     }
     oval(0,1,26,17,ink);
     for(let i=0;i<17;i++){
      const a=i*T/17,X=26*cos(a),Y=17*sin(a),l=6+n()*9;
      if(fin&&!Patina.archived){
       const b=a+.19*sin(i*5),x=X-l*cos(b),y=Y-l*sin(b);
       shape([X-4*sin(a),Y+3*cos(a),X+4*sin(a),Y-3*cos(a),x+sin(a)*2,y-cos(a)*2,x+cos(a+.8)*2,y+sin(a+.8)*2,x,y],i%3?ivory:bone,ink,1);
       line('#ae6757',1.55,X+sin(a),Y-cos(a),X-3*cos(a),Y-3*sin(a));
       continue
      }
      shape([X-4*sin(a),Y+3*cos(a),X+4*sin(a),Y-3*cos(a),X-l*cos(a+.26),Y-l*sin(a+.26)],i%2?ivory:bone,ink,.9)
     }
    }else{
     for(let i=0;i<17;i++){const a=n()*T;flake(34*cos(a),30*sin(a),n()*6+1,3,n()>.5?hi:lo,n,a)}
     pit(32,hi+'8a',lo);pit(26,grad(0,-18,0,20,ink,lo,mid),ink+'be');
     if(fin)for(let i=0;i<14;i++)flake(n()*28-14,n()*24-12,1+n()*5,n()*4,ink,n,n()*T)
    }
   }else if(/_rent|_fissure|abyss_crack/.test(k)){
    const fire=k==='ember_fissure',cut=k==='abyss_crack',rift=k==='abyssal_rent',f=fire?'#ff9632':rift||cut?'#bc89ff':'#ff4250';
    at(0,0,a,()=>{
     wash(0,0,46,33,f+'84');
     if(cut||fire){
      fracture(0,0,-.26,69,5,n,ink);fracture(0,0,-.28,65,1.62,n,f)
     }else{
      const p=[];for(let i=0;i<21;i++){
       const t=T*i/21,R=23+n()*10;
       p.push([R*cos(t),R*sin(t)*(rift?.74:.51)])
      }
      path(p,'#100b1b',ink,6);path(p,null,f,2.4);
      if(fin)for(let i=0;i<10;i++){
       const [u,v]=p[i*2];
       shape([u,v,u*1.22-4,v*1.33,u*1.4+2,v*1.4],tone(f,-.37),ink,1);
       if(i%2)line(f,1,u,v,u*.65,v*.51,u*.4,v*.61)
      }
      wash(0,2,14,6,f+'68')
     }
    })
   }else if(k==='nerve_root'||k==='black_umbilic'){
    const dark=k==='black_umbilic';
    function tendon(X,Y,t,R,w,l){
     const U=X+R*cos(t),V=Y+R*sin(t),A=X+.53*R*cos(t+.64),B=Y+.53*R*sin(t+.64);
     arc(X,Y,A,B,U,V,ink,w+2);
     arc(X,Y,A,B,U,V,dark?'#43314d':'#9a395c',w);
     arc(X,Y-1,A,B-w*.42,U,V-1,dark?'#a066a3':'#f89999',w*.27);
     if(l>0)for(const s of [-1,1])tendon(U,V,t+s*(.35+n()*.74),R*.6,w*.58,l-1);
     if(l)dot(U,V,w*.63,dark?'#883890':'#cc657d',ink,.8)
    }
    for(let i=0;i<(dark?5:3);i++)tendon(0,0,i*T/(dark?5:3)+a,19,dark?6.8:3,fin?2:1);
    if(dark){
     for(let i=0;i<3;i++){
      const X=-16+i*11,Y=-16-(i%2)*15;
      arc(X,9,X+34,Y+7,X+4,Y,ink,13);arc(X,8,X+34,Y+6,X+4,Y,'#50305c',9);
      arc(X+2,7,X+30,Y+5,X+3,Y,'#d19ae7',1.45);
      oval(X+4,Y,7,4,ink,'#cb85b8',1.7,-.28)
     }
    }
   }else if(k==='caul_sac'||k==='caul_eyes'){
    if(k==='caul_sac'){
     for(const [X,Y,R] of [[-16,0,13],[8,-12,24],[-9,5,12],[20,7,10]]){
      oval(X,Y,R,R*1.2,grad(X,Y-R,X+6,Y+R,'#f68f9d','#8d305b','#541936'),ink,1.7,-.22);
      if(fin)for(let i=-1;i<=1;i++){
       arc(X,Y-R,X+i*R*1.51,Y-R*.44,X,Y+R,'#611c4495',1.6);
       dot(X+(n()-.5)*R,Y+(n()-.5)*R,R*.13,'#f9a3858e')
      }
      arc(X-R*.78,Y-1,X-R*.9,Y-R*.88,X,Y-R,'#ffd7afad',2.2)
     }
    }else for(let i=0;i<5;i++){
     const X=(i-2)*12,Y=-9-n()*30;
     arc(0,10,X*1.44,15,X,Y,ink,8);arc(0,10,X*1.44,15,X,Y,'#b35278',5);
     oval(X,Y,8,9,'#ffe3b9',wine,2);dot(X-1,Y+1,5,ember);oval(X-1,Y+1,1.7,5,ink);dot(X-3,Y-2,1.6,'#ffffff')
    }
   }else if(k==='ley_conduit'){
    at(0,0,a,()=>{
     wash(0,0,52,15,'#4becffae');line('#15384b',8,-32,0,32,0);
     line('#79faff',2.2,-32,0,32,0);for(const j of [-1,1])line('#86e3ffc9',1.1,-32,j*5,32,j*5);
     if(fin){shape([-10,0,0,-9,10,0,0,9],lo,pale,1.4);dot(0,0,3,pale)}
    })
   }else if(k==='ley_font'||k==='chronolith'||k==='black_obelisk'){
    const chrono=k==='chronolith',font=k==='ley_font',col=chrono?'#ffcf73':font?'#5ff7ff':'#c17ae2';
    if(font){
     oval(0,1,28,19,iron,ink,2);oval(0,-3,25,16,'#152c41',pale,2.5);
     for(let i=0;i<6;i++){
      const u=i*T/6,X=23*cos(u),Y=-3+13*sin(u);
      shape([X-4,Y,X,Y-14,X+5,Y,X,Y+4],'#37bebc',ink,1.3);
      if(fin)arc(X,Y-10,0,-37,0,-20,col,1.1)
     }
     shape([-11,-21,0,-44,11,-21,0,-9],pale,ink,2);shape([0,-43,10,-21,0,-10],moss);
     wash(0,-23,30,30,col+'a1')
    }else{
     plate(-19,-5,38,15,iron);
     shape([-14,-3,-9,-46,0,-60,10,-46,14,-4,0,2],chrono?'#355b6a':'#312837',ink,2.2);
     shape([0,-43,0,1,14,-4,10,-45],ink);
     shape([-9,-46,0,-60,10,-46,0,-41],chrono?moss:iron,ink,1.1);
     line(col,1.5,-7,-42,-9,-8);line(col,1.3,6,-41,8,-16);
     if(chrono){
      for(let i=0;i<3;i++)oval(0,-28,25,9,null,i%2?ivory:col,1.9,i*1.02+.44);
      dot(0,-28,6,ivory,ink,1.6)
     }else for(let i=0;i<3;i++)line(col,1.65,-4,-35+i*9,0,-30+i*9,4,-35+i*9);
     wash(0,-22,24,34,col+'56')
    }
   }else if(k==='hell_fin'||k==='chitin_fin'||k==='hate_glass'||k==='abyss_spine'){
    const chitin=k==='chitin_fin',blade=k==='hell_fin',thorn=k==='abyss_spine';
    const f=chitin?'#d95d7b':thorn?'#a282fa':blade?'#e88748':'#ff4857';
    for(let i=0;i<13;i++)flake(n()*43-21,n()*17-6,4+n()*6,2+n()*4,i%2?lo:stone,n,n());
    if(chitin||blade){
     at(0,0,a,()=>{
      shape([-28,4,-22,-12,-11,-27,6,-37,27,-39,16,-23,18,-10,29,-1,11,8,-11,9],grad(0,-38,0,5,f,stone,ink),ink,2);
      line(tone(f,.44),2,-25,1,-20,-11,-10,-25,6,-35,24,-38);
      for(let i=0;i<4;i++)arc(-19+i*10,3,-15+i*10,-14,3+i*5,-28-i*2,ink,2.5);
      if(chitin)for(let i=0;i<5;i++)lance(i*8-21,-i*5-12,-2,10,6,ivory,ink,1)
     })
    }else for(const i of [-1,1,0])at(i*14,0,(thorn?.27:-.21)+i*.49,()=>{
     const H=i?24+n()*12:51,W=i?8:12;
     shape([-W,-5,-W,-H*.56,thorn?8:0,-H,W,-H*.48,W-1,-1,0,6],tone(f,-.51),ink,2);
     shape([-W,-5,-W,-H*.55,thorn?8:0,-H,-2,-H*.42,0,5],f);
     if(fin){
      line(tone(f,.59),1.5,-W+1,-5,-W+1,-H*.55,thorn?8:0,-H);
      if(thorn)for(let j=1;j<4;j++)shape([W,-H*j*.13,W+7,4-H*j*.13,W,-H*j*.13-6],f,ink,.92);
      else shape([-3,-H*.32,W-1,-H*.46,2,-6],ink+'78')
     }
    })
   }else if(k==='rib_arch'){
    for(const j of [-1,1]){
     for(let i=0;i<3;i++)oval(j*(22+n()*5),i*5,7,5,bone,ink,1.4);
     for(let i=0;i<3;i++){
      const X=j*(26-i*3),Y=-41+i*9;
      arc(X,3,j*31,Y+2,j*3,Y,ink,10-i);
      arc(X,3,j*31,Y+2,j*3,Y,bone,7-i);
      arc(X-1,2,j*31-2,Y,j*3,Y-1,ivory,2.1)
     }
    }
    skull(0,-40,1.22)
   }else if(k==='bridge'||k==='rotten_bridge'||k==='bone_pier'){
    const os=k==='bone_pier',bad=k==='rotten_bridge';
    at(0,0,a,()=>{
     if(id==='river_of_flame'&&walk&&!os){
      // The river generator sets sleepers eighteen units apart, r = 24.
      box(-12.5,-32,25,64,grad(-12,-21,9,29,'#ab8063','#75656a','#523943'));
      line('#ecc07e',1,-11,28,-11,-30,9,-30);
      for(const j of [-1,1]){
       box(-12.5,j*31-4,25,8,iron);dot(0,j*31,2.2,bronze,ink,1);
       if(fin)line(ember,1.5,-8,j*35,8,j*35)
      }
      return
     }
     for(let s of [-1,1])box(-32,s*17-4,64,8,'#422a28');
     for(let i=-2;i<=2;i++){
      const X=i*13;
      at(X,0,bad?(n()-.5)*.28:0,()=>{
       const R=25+n()*4;
       if(os){
        spar(0,-R,0,R,5,bone);for(let v of [-R,R])for(let j of [-2.5,2.5])dot(j,v,4.6,ivory,ink,.92)
       }else{
        box(-6,-R,12,bad&&i===1?R*.77:R*2,oak(0,6));
        if(bad&&i===1)box(-6,9,11,R-8,'#643125');
        if(fin)line('#542824',1,-3,-17,1,-9,0,0)
       }
       for(let s of [-1,1])dot(0,s*16,1.75,shine,ink,.8)
      })
     }
     if(os)for(let s of [-1,1])line('#503424',2.2,-31,s*19,32,s*19)
    })
   }else if(k==='hell_chain'){
    at(0,0,a,()=>{chain(-32,0,31,0,6,5.1);if(fin)dot(0,3,2.2,bronze)})
   }else if(k==='rusted_snare'){
    oval(0,1,25,19,'#36242a',ink,5);oval(0,1,25,19,null,bronze,2);
    for(let i=0;i<12;i++){
     const t=T*i/12,X=24*cos(t),Y=18*sin(t);
     shape([X-sin(t)*5,Y+cos(t)*5,X+sin(t)*5,Y-cos(t)*5,X*.72,Y*.59-9],iron,ink,1.3);
     if(fin)line(ivory,1,X-sin(t)*4,Y+cos(t)*4,X*.72,Y*.59-9)
    }
    box(-8,-5,16,10,bronze);chain(19,10,34,25,4,3)
   }else if(k==='war_standard'||k==='demon_banner')banner(k==='demon_banner');
   else if(k==='impaler_stake'||k==='wall'){
    const stake=k==='impaler_stake';
    at(0,0,stake?0:a,()=>{
     for(let i=-2;i<=2;i++){
      if(stake&&abs(i)===2)continue;
      const X=i*(stake?13:12),H=stake?(i?30:49):18+n()*12;
      shape([X-6,11,X-5,-H+9,X+i*3,-H-6,X+5,-H+7,X+6,9],oak(X,7),ink,1.45);
      shape([X-5,-H+9,X+i*3,-H-6,X+5,-H+7,X,-H+11],stake?metal(X,6):bone,ink,.94);
      if(fin)line(ink,1,X-1,-H+13,X+2,5)
     }
     box(stake?-17:-32,-9,stake?34:64,8,iron);
     if(stake){chain(-17,-14,16,-14,6,3);skull(0,-29,.81)}
    })
   }else if(k==='siege_wreck'){
    at(0,0,-.34,()=>{
     cog(-20,-12,13);cog(17,-13,13);
     for(const j of [-1,1])spar(-25,j*9,23,j*10,4);
     for(let i=-1;i<=1;i++)spar(i*12,-11,i*12,10,2.7);
     shape([-26,-17,9,-11,20,-5,9,1,-24,-6],metal(-2,27),ink,1.6);
     oval(-25,-11,7,9,ink,bronze,2);oval(-25,-11,3,5,'#792925');
     spar(2,-8,14,-34,3.6);spar(2,-8,23,-24,2.2);
     cog(-9,11,14,.17);cog(24,14,8,.6);
     if(fin){line(ember,1.6,0,-12,5,-7,1,-3);for(let i=0;i<13;i++)flake(n()*60-31,n()*21+6,4,2,iron,n,n()*PI)}
    })
   }else if(k==='gabion'){
    for(let i=-1;i<=1;i++)at(i*18,i?2:6,0,()=>{
     box(-11,-14,22,28,oak(0,11));oval(0,13,11,5,bronze,ink,1.4);
     for(let j=0;j<5;j++)arc(-11,-11+j*5,0,-3+j*5,11,-11+j*5,j%2?bone:ink,1.9);
     for(let j=-1;j<=1;j++)line('#482729',1.9,j*7,-14,j*7,14);
     oval(0,-14,11,7,ink,bone,1.7);
     for(let j=0;j<10;j++)flake(n()*13-6,n()*7-17,2+n()*3,2.9,j%2?shine:iron,n,n())
    })
   }else if(k==='siege_shot'){
    plate(-28,-7,55,24,'#623526');
    for(let j=0;j<=2;j++)for(let i=j;i<5;i++){
     const X=(i-2-j*.5)*10,Y=7-j*10;
     dot(X,Y,7.6,grad(X-5,Y-6,X+2,Y+6,shine,iron,ink),ink,1.5);
     if(fin)arc(X-4,Y,X-3,Y-5,X+1,Y-5,ivory,1)
    }
    box(-28,10,55,7,iron);for(let j of [-1,1])dot(j*24,13,1.8,bronze)
   }else if(k==='powder_magazine'){
    for(let i=0;i<11;i++){
     const t=PI+i*PI/10;
     oval(cos(t)*23,sin(t)*31,10,10,i%2?iron:'#685554',ink,1.4)
    }
    oval(0,-9,17,18,'#130e16',bronze,2);wash(0,2,24,21,ember+'9d');
    for(const j of [-1,1])plate(j*19-4,-22,8,34,'#713423');
    plate(-28,-29,56,8,'#7e4928');
    for(let j=0;j<3;j++)box(-15-j*3,3+j*5,30+j*6,6,'#593732');
    box(-10,-36,20,15,iron);flame(0,-24,7)
   }else if(k==='powder_keg'){
    for(const [X,Y,s] of [[-12,-6,.93],[11,3,1.02]])at(X,Y,0,()=>{
     c.scale(s,s);oval(0,0,15,20,'#93271e',ink,2);box(-13,-14,26,28,'#ae3e26');
     for(let i=-1;i<=1;i++)line('#59211d',1.46,i*7,-13,i*7,13);
     for(const v of [-11,7])box(-15,v,30,6,metal(0,16));
     oval(0,-14,14,8,oak(0,14),ink,1.8);
     arc(0,-14,-3,-27,6,-26,ivory,2.6);dot(6,-26,2.4,ember);
     if(fin)for(let j of [-1,1])line(honey,1.6,-5,j*4,5,-j*4)
    })
   }else if(k==='pyre_heap'||k==='hate_brazier'){
    const pyre=k==='pyre_heap';
    if(pyre){
     if(fin&&!Patina.archived){
      wash(0,0,36,22,'#8d332373');oval(0,1,26,13,'#2d1c23');
      for(let j=-3;j<=3;j++){
       const dy=j*4;
       spar(-22+n()*7,dy-3,20+n()*6,dy+4,3.1,j%2?'#65352b':'#392332');
       line('#e95328',.9,-12+n()*6,dy,3+n()*8,dy+2)
      }
      for(const i of [-1,1,0]){flame(i*13,-4,12+n()*6,i?'#e3491e':'#ff8a21');skull(i*15,11+n()*3,.76)}
      spar(-22,6,-13,16,2.2,'#68352c')
     }else{
     for(let j=0;j<9;j++)spar(-24+n()*9,n()*22-8,24-n()*8,n()*22-8,4.3,'#68352c');
     for(const i of [-1,0,1]){flame(i*12,1,15+n()*9,honey);skull(i*15,10+n()*4,.62)}
     }
    }else{
     for(const j of [-1,1])spar(j*19,11,0,-6,4,iron);
     oval(0,-10,24,14,metal(0,20),ink,2);oval(0,-14,23,12,ink,bronze,2.6);
     flame(0,-12,24,'#ff422a');
     for(const i of [-1,1])shape([i*15,-8,i*26,-12,i*28,-32,i*19,-21],iron,ink,1.3)
    }
   }else if(k==='soul_cage'){
    spar(-23,9,-23,-45,4.5);spar(-23,-42,20,-45,3.1);spar(-24,-25,-9,-43,2.3);
    chain(5,-45,5,-33,3,2.9);
    wash(5,-10,39,43,'#70edffbc');
    oval(5,-11,16,22,iron+'88',ink,2);flame(5,0,15,pale);
    for(let j=-2;j<=2;j++){arc(5+j*4,-29,5+j*11,-11,5+j*6,5,ink,3.9);arc(4+j*4,-29,4+j*11,-11,4+j*6,5,shine,1.2)}
    for(let i of [-28,4])oval(5,i,i<0?10:14,4.5,iron,ink,1.3)
   }else if(k==='drowned_cairn'){
    if(revised)for(let j=3;j>0;j--){
     const h=j*5.6,X=sin(x+j)*3;
     shape([X-24,h-8,X+14,h-9,X+28,h-4,X+24,h+2,X-11,h+4,X-26,h+2],grad(0,h-6,0,h+2,'#80998d',iron),ink,1.55);
     line('#abc29b',1.5,X-20,h,X-13,h+1,X+11,h)
    }
    for(let i=0;i<6;i++){
     const r=25-i*2.8,Y=-i*6,X=i%2?4:-2;
     shape([X-r,Y-4,X-4,Y-10,X+r-5,Y-7,X+r,Y,X+2,Y+4,X-r+2,Y+2],grad(0,Y-8,0,Y+3,'#96a993',iron),ink,1.4);
     line(moss,2,X-r+2,Y-3,X-4,Y-8,X+r-6,Y-6)
    }
    if(fin){flame(2,-34,8,pale);if(!revised)arc(-26,7,3,15,26,6,pale,1.3)}
   }else if(k==='candle_raft'){
    at(0,0,a-.18,()=>{
     for(let i=-2;i<=2;i++)box(-25,i*7-4,50,8,oak(0,26));
     for(let j of [-1,1])line(bone,2,j*18,-20,j*18,20);
     for(const [X,Y,H] of [[-11,6,12],[0,-2,19],[9,9,10]]){
      box(X-4,Y-H,8,H,ivory);oval(X,Y-H,4,2,honey,ink,.7);flame(X,Y-H,6,honey)
     }
     arc(-35,12,-9,25,22,22,pale,1.1)
    })
   }else if(k==='pale_rushes'){
    if(revised){
     wash(0,7,33,15,'#244640c6');
     for(let j=-4;j<=4;j++){
      const X=j*4,Y=7+cos(j*8)*2;
      arc(X,-4,X*.89,7,X*.67,Y+4,'#515e4a',4.4);
      arc(X,1,X*.7,Y,X*.84+sin(j)*4,Y+8,'#84a279',1.56)
     }
    }else wash(0,0,45,33,'#356463c7');
    for(let j=0;j<17;j++){
     const X=n()*42-21,Y=n()*16-6,A=n()*.88-1.83,L=20+n()*24;
     lance(X,Y,A,L,6,j%3?'#639d8b':'#b2cc90',ink,1);
     if(j%4===0){line(bone,1.2,X,Y,X+L*cos(A),Y+L*sin(A));lance(X+.8*L*cos(A),Y+.8*L*sin(A),A,12,5,ivory,ink,.95)}
    }
    if(revised)for(let j=-4;j<=4;j++){
     lance(j*2,11-abs(j)*.45,-1.5+j*.36,12+cos(j*8)*5,4.7,j%2?'#8eae78':'#538775',ink,.81)
    }else arc(-22,7,-8,11,12,6,pale,1.1)
   }else if(k==='wake_lantern'){
    spar(-4,11,1,-44,3.1);spar(-12,-39,23,-43,2.1);chain(14,-43,14,-30,3,2);
    wash(14,-21,31,38,'#69ffeea9');box(6,-29,16,19,'#80d1c8',ink,1.6);
    shape([3,-29,14,-37,25,-29],moss,ink,1.6);flame(14,-12,9,pale);
    box(4,-11,20,4,iron);for(const j of [7,21])line(ink,1.8,j,-28,j,-10);
    for(let j=0;j<7;j++)lance(n()*17-12,12,n()*1.79-2.4,12+n()*9,5,moss,ink,.94)
   }else if(k==='soul_gate'){
    wash(0,-15,40,46,'#8dffeda6');
    for(const j of [-1,1]){
     plate(j*22-6,-34,12,45,'#586e74');plate(j*22-10,3,19,10,'#3e4a57');
     line(pale,1.4,22*j,-30,j*22,-4);flame(j*22,-39,9,pale)
    }
    shape([-34,-40,-9,-37,0,-44,9,-37,34,-40,27,-30,-27,-30],iron,ink,2);
    skull(0,-34,.85);if(fin)for(let j=-1;j<=1;j++)arc(j*10,3,j*4,-7,j*11,-26,'#ddffeec8',1.8)
   }else if(k==='sunken_statue'||k==='hate_idol'){
    const idol=k==='hate_idol',col=idol?'#605048':'#598185',f=idol?light:pale;
    at(0,0,idol?0:.31,()=>{
     if(!idol&&revised){plate(-25,9,50,10,col);plate(-27,16,54,7,iron)}
     plate(-22,-7,44,20,col);shape([-15,2,-21,-26,-9,-38,12,-33,21,-21,14,3],col,ink,2);
     for(const j of [-1,1]){
      if(idol)shape([j*7,-28,j*24,-34,j*21,-53,j*13,-40,j*3,-40],bone,ink,1.36);
      else line(moss,4,j*7,-22,j*12,1)
     }
     shape([-14,-35,-7,-46,8,-44,14,-36,9,-21,0,-15,-11,-23],grad(-13,-34,10,-27,tone(col,.36),col,ink),ink,2);
     for(const j of [-1,1])line(f,2,j*9,-34,j*3,-31);
     if(idol){dot(0,-5,7,ink,bronze,1.5);flame(0,-2,7,light)}
     else{
      if(fin){
       shape([-2,-33,-5,-26,2,-26,0,-33],'#9ab8b4',lo,.9);
       line(lo,1.6,-4,-23,1,-22,5,-24);
       for(const j of [-1,1]){
        shape([j*10,-41,j*23,-47,j*19,-36,j*15,-32],stone,ink,1.4);
        line('#c6dace',1,j*12,-40,j*20,-45);
        line('#84aaab',1.4,j*10,-25,j*9,-20,j*3,-18)
       }
       arc(-16,-9,0,2,13,-7,lo,2);
      }
      fracture(4,-30,1.1,22,1,n,lo);if(!revised)arc(-32,6,-9,19,28,6,pale,1.8);line(moss,2,-13,-38,-18,-21,-16,-10)}
    })
   }else if(k==='torture_rack'){
    at(0,0,a-.32,()=>{
     for(let i=-2;i<=2;i++)box(i*8-4,-26,8,52,oak(i*8,4));
     for(let j of [-1,1]){
      box(-25,j*23-4,50,9,iron);
      for(let i of [-1,1]){chain(i*15,j*22,i*8,j*8,3,2.6);oval(i*8,j*8,5,4,null,shine,1.8)}
     }
     cog(24,-19,10);line(ink,4,24,-19,32,-30)
    })
   }else if(k==='vines'){
    const m=5+floor(n()*3),base=n()*T;
    for(let i=0;i<m;i++){
     const t=base+T*(i+n()*.5)/m,u=t+.4+n()*.65,R=21+n()*13;
     const X=cos(t)*R,Y=sin(t)*R*.91,U=cos(u)*26,V=sin(u)*26;
     const f=i%2?moss:'#999d50';
     arc(X,Y,U,V,-X*.44,-Y*.51,ink,5);arc(X,Y,U,V,-X*.44,-Y*.51,f,3.1);
     if(fin)arc(X,Y-1,U,V-1,-X*.44,-Y*.51-1,'#dedd9970',.81);
     for(let j of [-1,1])lance(X,Y,t+j*.48,6+n()*6,3+n()*2,wet?moss:'#89895f',ink,.85);
     if(fin){
      const x=.14*X+.5*U,y=.12*Y+.5*V;
      shape([x-2,y,x+cos(u)*7,y+sin(u)*7,x+2,y+1],bone,ink,.83);
      if(i===2||n()<.16)at(x,y,u,()=>{
       oval(0,0,5.2,3.6,wet?'#bc6ea1':'#9784cc',ink,1.4);
       line('#f2d1fe',1.5,-2,-1,2,-1)
      })
     }
    }
   }else throw Error('Missing Nether material '+k)
  })
 }
 function bottom(ds,pos){
  // Camera passes render ground and scenery on separate canvases.
  if(sea&&revised&&!channel&&walk&&ds.some(d=>riverProps.has(d.kind))){
   const pts=ds.filter(d=>riverProps.has(d.kind)),xs=pts.map(d=>d.pos.x),ys=pts.map(d=>d.pos.y),pad=max(...pts.map(d=>d.radius))*5;
   crossing({x:min(...xs)-pad,y:min(...ys)-pad,w:max(...xs)-min(...xs)+pad*2,h:max(...ys)-min(...ys)+pad*2},true)
  }
  if(revised)ds=Craft.atelier(c,id,wild.paint,lo,mid,hi,stone).paint(ds);
  const inherited=ds.filter(d=>olds.has(d.kind)&&!(revised&&/_vent$/.test(d.kind)));if(inherited.length)deep.bottom(inherited,pos);
  const trees=ds.filter(d=>d.kind==='dead_tree'||d.kind==='gallows');if(trees.length)ridge.bottom(trees,pos);
  const stones=ds.filter(d=>['rock','rock_spire','scree','cliff','thicket'].includes(d.kind));
  wild.bottom(stones);
  if(fin)for(const d of stones){
   const {pos:{x,y},radius:r}=d,n=rand(seed(x,y));
   if(d.kind==='scree'||d.kind==='thicket'||d.kind==='cliff')continue;
   if(hot||rift||ley||id==='wasteland'){
    const a=n()*2.6;
    fracture(x,y-r*.26,a,r*.74,max(.82,r*.036),n,light+'ac');
    wash(x,y-r*.26,.63*r,.56*r,light+'46')
   }else for(let i=0;i<6;i++)flake(x+(n()-.5)*r,y+r*.46,n()*5+1,n()*3.1,wet||fort||sea?moss:stone,n,.1)
  }
  for(const d of ds){
   const k=d.kind;
   if(revised&&/_vent$/.test(k))vent(d);
   if(terrain.has(k)||olds.has(k)||['dead_tree','gallows','rock','rock_spire','scree','cliff','thicket'].includes(k))continue;
   if(revised&&k==='hell_chain')continue;
   if(revised&&riverProps.has(k)){wetBase(d);continue}
   if(revised&&k==='caul_eyes')Wake.gaze(c,d,pos);
   else paint(d);
   if(revised&&organs.has(k))socket(d,true);

  }
 }
 function upperArt(ds,pos){
  wild.upperArt(ds.filter(d=>d.kind==='thicket'),pos);
  if(revised)for(const d of strings(ds)){
   if(!pos)Wake.links(c,d);
   else{
    const mid=d.end?{x:(d.end.x+d.pos.x)/2,y:(d.end.y+d.pos.y)/2-d.radius}:d.pos;
    const r=d.end?d.radius+hypot(mid.x-d.pos.x,mid.y-d.pos.y)*.46:d.radius;
    Sight.screen(c,{pos:mid,radius:r},pos,q=>Wake.links(q,d))
   }
  }
 }
 return {under,bottom,upperArt,paint,cut,vent,socket,strings,staple}
}
return {atelier,kinds,terrain}
})();
