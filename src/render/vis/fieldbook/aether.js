import { scatter, grain } from './scatter.js';
import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Sun } from './sun.js';
import { Under } from './under.js';
import { Garden } from './garden.js';
import { Craft } from './craft.js';
import { Joinery } from './joinery.js';
// The Aether. Keep the sky holes, collapse warnings, changing spans and
// wind in the engine. The painted layer lives underneath those mechanics.
export const Aether=(()=>{
const {sin,cos,atan2,hypot,sqrt,floor,abs,max,min,round,PI}=Math,T=2*PI;
const {rand,seed,noise,tone,mix,clamp}=Wild;
const set=s=>new Set(s.split(' '));
const kinds=set('ascendant_gate cloud_billow aether_crystal harp_pillar flowers cloudwool_tuft prayer_bell seraph_statue skyglass_spur updraft_vent aureate_brazier spire_of_dawn mist_font spire_of_gales sky_lantern zephyr_totem chime_stand gale_vane cloud_coral storm_funnel spire_of_evening star_lantern star_cairn orrery_stand sundial_gnomon moonwell nightbloom_tuft comet_shard wane_arch charged_crystal storm_glass fulgurite static_bloom gleam_lamp triumph_spire laurel_topiary mosaic_medallion pantheon_column gilded_seraph window campfire door processional_way gonfalon saint_effigy votive_bank brazier empty_throne high_altar pipe_organ choir_stall cathedral_pew font_of_light glory_arch bell_spire candelabra basilica_stair');
const terrain=set('storm_glass processional_way mosaic_medallion updraft_vent storm_funnel');
const borrowed=set('charged_crystal fulgurite static_bloom');
const sky={
 aether:'748eb6 b8d3df fffbe4',aether_spires:'919db8 dcd8c3 fff6df',
 aether_drift:'6f99aa aad6d4 f8f6d8',aether_vesper:'303969 686da0 b39ecd',galestream:'506ea0 72afb9 d4f3ec',
 wane_vault:'211e43 424664 7973a5',storm_throat:'26314c 586481 7eabc1',
 aether_bastion:'7a8caa bacece fff9de',aether_gloria:'9c927f d9bf97 fff9db',aether_seraphal:'899cb4 d7d3c6 fffce2',
 aether_civitas:'88889c cbb69a fff6cc',aether_cathedral:'626488 b7a9a8 ead6b5',
 basilica_floor:'937469 d2a976 f2dcad',aether_sanctum:'729eaa b9d4c6 fffad5'
};
function atelier(c,id,phase,forms,D,walk){
 const fin=phase===3,night=/vesper|wane/.test(id),storm=id==='storm_throat',stream=id==='galestream',wind=stream||id==='aether_drift',glass=night||storm,
 built=/spires|bastion|gloria|seraphal|civitas|cathedral|basilica|sanctum|vault/.test(id);
 const [low,mid,lit]=sky[id].split(' ').map(q=>'#'+q);
 const base=Wild.atelier(c,'highland',phase,forms,D);
 const sun=Sun.atelier(c,'tableland',phase,forms,D);
 const {shape,at,path,oval,wash,dot,lance,limb,line,flake,alpha,finish}=base.paint;
 const ink='#24253d',deep='#3b4565',shade='#7b849f',milk='#fff9db',bone='#e2decf',gilt=night?'#c3b1f9':'#e4ab4c',gold=night?'#6767b5':'#955328',teal='#237989',ice='#86e7e9',azure='#385b98',foam='#efffff',purple='#70408b';
 function grad(x,y,u,v,...stops){const g=c.createLinearGradient(x,y,u,v);stops.forEach((f,i)=>g.addColorStop(i/(stops.length-1),f));return g}
 const marble=(x,r)=>grad(x-r,0,x+r,0,bone,milk,'#c9cbd3',shade);
 const metal=(x,r)=>grad(x-r,0,x+r,0,gold,'#ffdf87',gilt,gold);
 const arc=(x,y,u,v,X,Y,f,w)=>{c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,X,Y);finish(null,f,w)};
 const bar=(x,y,w,h,f,e=ink,z=1.5)=>shape([x,y,x+w,y,x+w,y+h,x,y+h],f,e,z);
 function sunburst(x,y,r,color,q=4){
  const p=[];for(let i=0;i<2*q;i++){let a=i*PI/q,R=i%2?r*.28:r;p.push([x+cos(a)*R,y+sin(a)*R])}path(p,color)
 }
 function tile(X,Y,w,h,n){
  const a=X+w*.5,b=Y+h*.5;
  const f=mix(mid,n()>.66?lit:low,n()*.24);
  c.fillStyle=f+'5c';c.fillRect(X+1,Y+1,w-1,h-1);
  line(low+'97',1,X,Y+h,X,Y,X+w,Y);
  line(lit+'ad',1.3,X+1,Y+h,X+1,Y+1,X+w,Y+1);
  if(n()<.54)line(low+'53',.7,X+w*.06,Y,X+w*.22,Y+h*.37,X+w*.2,Y+h*.57,X+w*.53,Y+h);
  if(id==='aether_bastion'||id==='aether_spires')return;
  if(id==='basilica_floor'||id==='aether_civitas'){
   shape([X-6,Y,X,Y-5,X+6,Y,X,Y+5],gold+'ac',milk+'84',.8);
   if(id==='basilica_floor')line('#84564788',1.3,X+2,Y+2,X+w-3,Y+h-3)
  }else{
   shape([X,b,a,Y,X+w,b,a,Y+h],n()<.5?lit+'1a':low+'1e',low+'63',1.1);
   if((floor(X/w)+floor(Y/h))%2===0)shape([a-6,b,a,b-5,a+6,b,a,b+5],gilt+'7a',low+'ba',1);
  }
 }
 function floorArt(b){
  const {x,y,w,h}=b,n=rand(seed(x+153,y+62)),step=2,W=Math.ceil(w/step),H=Math.ceil(h/step);
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const g=canvas.getContext('2d'),m=g.createImageData(W,H);
  const table=Array.from({length:256},(_,i)=>{
   const u=parseInt((i<128?mix(low,mid,i/128):mix(mid,lit,i/127-1)).slice(1),16);
   return [u>>16,u>>8&255,u&255,255]
  });
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const X=x+i*step,Y=y+j*step,V=Y+(wind?.19:.44)*X;
   const u=noise(X/105,V/(wind?41:94)),a=noise(X/182,Y/169),v=noise(X/34,V/(wind?9:29));
   let k=.53+(built?.48:.79)*(a-.5)+(built?.35:.57)*(u-.5)+.22*(v-.5)+.067*(grain(X,Y)-.5);
   if(!fin)k=.39+.22*a;
   else if(built)k-=.085*(abs(sin(V*.04+3*u+v))<.12);
   else if(glass)k+=.14*(v>.66)-.04+.07*cos(X*.023-Y*.05);
   else k+=.067*cos(V*.088+v+a*4);
   m.data.set(table[round(clamp(k)*255)],(j*W+i)*4)
  }
  g.putImageData(m,0,0);c.drawImage(canvas,x,y,step*W,step*H);
  if(!fin)return;
  if(built){
   const W=id==='basilica_floor'?39:id==='aether_bastion'?102:76,H=id==='aether_gloria'?72:55;
   if(fin&&id==='basilica_floor')Craft.atelier(c,id,base.paint,low,mid,lit,shade).pave(b,gold);
   else for(let j=floor(y/H);j*H<y+h+10;j++)for(let i=floor(x/W)-1;i*W<x+w+10;i++)
     tile(i*W+(/spires|bastion/.test(id)?j%2*W*.5:0),j*H,W,H,rand(seed(i,j)+42));
   const aisle=/cathedral|seraphal|sanctum/.test(id);
   if(aisle)for(let i=floor(x/320);i*320<x+w;i++){
    const u=i*320+126;
    bar(u-7,y,14,h,id==='aether_cathedral'?'#533a6968':'#55758968',gold+'b4',1.3);
    for(let v=floor(y/40)*40;v<y+h;v+=40)shape([u-4,v,u,v-11,u+4,v,u,v+11],milk+'ac')
   }
  }
  if(built){
   // Thread-like mineral veins run under the polish. Leave most slabs quiet.
   for(const [X,Y,n,i] of scatter(b,6400,95,19229)){
    let u=X,v=Y;
    for(let j=0;j<8;j++){
     let A=u+n()*11-2,B=v+n()*9;
     line(j%3?low+'55':lit+'85',.5+n()*.64,u,v,A,B);u=A;v=B
    }
    wash(X,Y,83,29,lit+'39',-.45)
   }
  }
  for(const [X,Y,n,i] of scatter(b,2300,160,6929)){
   if(glass){
    if(!built)flake(X,Y,n()*72,n()*43,n()<.5?lit+'25':low+'39',n,n()*2);
    if(!storm&&i%5===0)sunburst(X,Y,n()*4+2,'#f2ecff9c');
    else dot(X,Y,n()*1.9+.35,lit+'95');
   }else if(!built){
    const r=n()*51+16;
    wash(X,Y,r*1.8,r*.73,'#fffffc52',-.32);
    if(i%4===0)arc(X-r,Y+18,X,Y-(wind?3:36),X+r,Y-17,lit+'83',wind?1.6:3.4);
    if(!wind&&n()<.64)for(let q=0;q<3;q++){
     const u=X+q*r*.45,v=Y-q*4+n()*6,R=(.65+n()*.24)*r;
     wash(u,v,R*1.36,R,lit+'56');
     arc(u-R,v,u,v-R,u+R,v-9,lit+'5d',1.4)
    }
   }else flake(X,Y,3+n()*6,n()*2,n()<.45?milk+'65':low+'61',n,.3)
  }
 }
 // The clouds belong to the shelf, not to the screen. Measure distance
 // from true void cells out past the crop, leaving the entire playable
 // outline and the engine's separate shifting pads and spans intact.
 function cloudBank(b,walk,road){
  const {x,y,w,h}=b,S=4,pad=68,W=Math.ceil(w/S)+pad*2,H=Math.ceil(h/S)+pad*2;
  const dist=new Float32Array(W*H).fill(200);
  if(walk?.regionAt){
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const k=walk.regionAt(x+(i-pad)*S,y+(j-pad)*S);
    if(k==='cloud_void')dist[j*W+i]=0
   }
   for(const d of [1,-1])for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const k=d>0?j*W+i:(H-1-j)*W+W-1-i;
    dist[k]=min(dist[k],dist[k-d]+S,dist[k-d*W]+S,min(dist[k-d*W+1],dist[k-d*W-1])+S*1.414)
   }
  }
  const depth=(X,Y)=>{
   if(!walk){
    const u=(X-x)/w-.5,v=(Y-y)/h-.5;
    return (1.05-hypot(u*1.66,v*1.46))*min(w,h)*.61
   }
   const i=clamp(round((X-x)/S)+pad,0,W-1),j=clamp(round((Y-y)/S)+pad,0,H-1);
   return dist[j*W+i]
  };
  const night=id==='aether_vesper',blue=night?'#7675b1':'#91adce',cream=night?'#d3c6ee':'#fffced',mist=night?'#b4a7d8':'#e9f5ff';
  const cover=(X,Y)=>clamp((135-depth(X,Y)+76*(noise(X/84,Y/84)-.5))/99);
  // Broad bed, then smaller, lit scallops in the eddies above it.
  for(let j=floor((y-120)/35);j<(y+h+120)/35;j++)for(let i=floor((x-120)/48);i<(x+w+120)/48;i++){
   const q=rand(seed(i+127,j+479)),X=i*48+q()*33,Y=j*35+q()*21;
   if(depth(X,Y)===0&&walk?.regionAt(X,Y)==='cloud_void')continue;
   let g=cover(X,Y);
   if(road&&g<.4&&noise(X/120,Y/87)>.58)g=.49;
   if(g<.035)continue;
   alpha(g,()=>{
    wash(X,Y,115,95,blue+'eb',-.26);wash(X-6,Y-13,92,71,mist+'e4',-.26)
   })
  }
  function pillow(X,Y,R,tint){
   const H=R*(.43+.36*grain(X,Y));
   alpha(tint,()=>{
    wash(X+6,Y+6,R*1.42,H*1.45,blue+'cd');
    const f=grad(X,Y-H,X+H*.26,Y+H,cream,mist,blue+'90',blue+'00');
    c.beginPath();c.ellipse(X,Y,R,H,-.24,0,T);finish(f);
    arc(X-R*.91,Y-.21*H,X-.35*R,Y-1.46*H,X+.75*R,Y-.79*H,cream+'99',1.54);
    wash(X,Y+H*.23,R*1.52,H*.77,mist+'ce',-.24);
    wash(X-R*.33,Y-H*.6,R*.86,H*.83,cream+'b2')
   })
  }
  for(const [X,Y,n,i] of scatter(b,2360,108,7109)){
   const g=cover(X,Y);
   if(g<.08||depth(X,Y)===0&&walk)continue;
   const R=n()*37+15;
   pillow(X,Y,R,g*.71);pillow(X-R*.73,Y+n()*17,R*(.45+n()*.36),g*.62);
   if(n()>.36)pillow(X+R*.56,Y+R*.26,R*.56,g*.9)
  }
  for(const [X,Y,n,i] of scatter(b,4600,112,13829)){
   const g=cover(X,Y);
   if(g<.12)continue;
   alpha(g,()=>{
    wash(X,Y,105,23,mist+'be',-.29);
    arc(X-51,Y+9,X,Y-10,X+67,Y-8,cream+'72',1.26)
   })
  }
  return {pillow,cover}
 }
 function processional(b,ds,bank){
  // Distance to the union, including at bends. Keep whole bricks near
  // the center, taper to small setts in the shoulders, then lift the mist.
  const {x,y,w,h}=b;
  const at=(u,v)=>{
   let d=-120,r=0;
   for(const q of ds){
    const dx=q.pos.x-u,dy=q.pos.y-v;
    if(abs(dx)>q.radius+95||abs(dy)>q.radius+95)continue;
    const m=q.radius-hypot(dx,dy);
    if(m>d){d=m;r=q.radius}
   }
   return [d,r]
  };
  for(const {pos:{x:X,y:Y},radius:r} of ds){
   wash(X,Y,r*1.94,r*1.94,'#e3effaaa');wash(X,Y,r*1.4,r*1.4,'#dac186d6')
  }
  const light=[];
  for(let j=floor(y/13)-1;j*13<y+h+12;j++)for(let i=floor(x/25)-1;i*25<x+w+17;i++){
   const X=i*25+(j%2)*12.5,Y=j*13,[d,r]=at(X,Y),n=rand(seed(i+351,j-810));
   if(d< -18)continue;
   const u=clamp(.54+d/36+(n()-.5)*.27),v=d/max(1,r);
   if(u<.13)continue;
   const inset=max(0,1-u),W=12.45-6*inset,H=6.46-3*inset;
   const a=v>.28?'#f0d69c':'#fff4d3',b=v>.28?'#d6a45c':'#bdb7ac';
   alpha(clamp(u*1.13),()=>{
    const col=mix(a,b,.14+n()*.49);
    shape([X-W+2,Y-H,X+W-2,Y-H,X+W,Y-H+2,X+W-1,Y+H,X-W,Y+H-1,X-W,Y-H+3],col,'#946a43',.83);
    line(milk,1.28,X-W+1,Y+H-2,X-W+1,Y-H+2,X+W-3,Y-H+1);
    if(v>.18&&v<.45)line('#b0743391',1.4,X-W+3,Y+H-2,X+W-2,Y+H-2);
    if(v>.68&&i%3===0&&j%4===0)shape([X-5,Y,X,Y-3,X+5,Y,X,Y+3],'#548f96',gold,.8)
   });
   if(u<.61&&n()<.38)light.push([X,Y,n()*16+8,.28+inset*.36])
  }
  for(const q of light)bank.pillow(...q)
 }
 function under(b,ds,detailOnly=false){
  if(!detailOnly)floorArt(b);
  const glass=ds.filter(d=>d.kind==='storm_glass');if(glass.length)sun.bed(b,glass,'storm_glass');
  const paving=ds.filter(d=>d.kind==='processional_way');
  // Stamp the whole bed before the joints so a run of overlapping rounds
  // reads as one continuous avenue.
  const outside=fin&&!false&&!['wane_vault','storm_throat','basilica_floor'].includes(id);
  const clouds=(!detailOnly||paving.length)&&outside&&(walk||b.w>300||paving.length)?cloudBank(b,walk,paving.length):null;
  if(paving.length&&clouds)processional(b,paving,clouds);
  else if(paving.length){
   const p=new Path2D();
   for(const {pos:{x,y},radius:r} of paving){p.moveTo(x+r,y);p.arc(x,y,r,0,T)}
   c.save();c.clip(p);c.fillStyle=fin?'#b89c71':'#d9c395';c.fill(p);
   if(fin)for(let j=floor(b.y/18);j*18<b.y+b.h;j++)for(let i=floor(b.x/34)-1;i*34<b.x+b.w;i++){
    const u=i*34+(j%2)*17,v=j*18;
    bar(u,v,33,17,noise(i,j)>.54?'#f3deac':'#e3c890','#9b754f',.65);
    line(milk,1,u+2,v+16,u+2,v+1,u+32,v+1)
   }
   c.restore()
  }
  for(const d of ds)if(terrain.has(d.kind)&&d.kind!=='storm_glass'&&d.kind!=='processional_way')draw(d)
 }
 function draw(d){
  const {kind:k,pos:{x,y},radius:r}=d,n=rand(seed(x,y));
  at(x,y,0,()=>{
   c.scale(r/32,r/32);if(fin&&Joinery?.paint(c,k,0,d))return;c.lineJoin='round';c.lineCap='round';
   if(fin&&!Patina.archived&&k==='cloud_billow')return Patina.vapor(c,seed(x,y));
   if(fin&&['harp_pillar','zephyr_totem','prayer_bell','gale_vane','chime_stand','bell_spire','star_cairn'].includes(k))Patina.foot(c,k,'dawn',0,3,24);
   if(!terrain.has(k)){
    const plant=/flowers|tuft|lantern/.test(k);
    oval(7,8,plant?20:29,plant?9:14,plant?'#23244120':'#23244142',null,1,.21);
    wash(7,6,42,24,'#2523438e',.21)
   }
   function base(X=0,Y=0,w=24,h=12){
    oval(X,Y+6,w,h,shade,ink,1.8);
    oval(X,Y,w,h,bone,ink,1.5);
    oval(X,Y,w*.76,h*.73,deep,gilt,2)
   }
   function facet(x,y,w,h,f,top){
    bar(x,y,w,h,f);
    shape([x,y,x+5,y-5,x+w+5,y-5,x+w,y],top,ink,1.05);
    shape([x+w,y,x+w+5,y-5,x+w+5,y+h-5,x+w,y+h],deep,ink,1.1);
    if(fin)line(milk,1.2,x+1,y+1,x+w-1,y+1)
   }
   function shaft(X,Y,h,r){
    bar(X-r,Y-h,r*2,h,marble(X,r));
    if(fin)for(let i=-1;i<=1;i++)line('#52577c8a',1.2,X+r*i*.46,Y-h+4,X+r*i*.46,Y-3);
    for(const v of [Y-h,Y]){oval(X,v,r*1.28,r*.52,metal(X,r),ink,1.4);if(fin)arc(X-r,v,X,v+r*.56,X+r,v,milk,1)}
   }
   function wings(X,Y,s,royal=false){
    for(const j of [-1,1])at(X,Y,0,()=>{
     c.scale(j*s,s);
     for(let i=0;i<(fin?6:3);i++){
      const a=-1.26+i*(fin?.267:.5),len=44-i*2;
      lance(4,-4-i*.3,a,len,13,royal?metal(14,20):grad(11,-34,24,4,foam,bone,shade),ink,1.5);
      if(fin)line(gold,.84,7,-5,4+len*.8*cos(a),-5+len*.8*sin(a))
     }
     arc(3,-4,18,-6,22,-22,gilt,4)
    })
   }
   function light(X,Y,Z,col=ice){
    wash(X,Y,Z*2,Z*2,col+'b6');dot(X,Y,Z*.45,milk);
    if(fin)sunburst(X,Y,Z,foam)
   }
   function bell(X,Y,s){
    at(X,Y,0,()=>{c.scale(s,s);
     dot(0,5,4,gold,ink,1);
     shape([-15,2,-10,-4,-9,-14,-5,-19,5,-19,9,-14,10,-4,15,2],metal(0,12),ink,1.7);
     oval(0,2,15,4,gold,ink,1.2);oval(0,2,12,2.6,ink);dot(0,4,3,gilt);
     if(fin){line(milk,1.5,-7,-6,-6,-13,-3,-16);arc(-10,-6,0,-3,10,-6,gold,1.4)}
    })
   }
   function fire(X,Y,s){
    wash(X,Y,2*s,2*s,'#ffad449a');
    for(let j=-1;j<=1;j++)lance(X,Y,-1.57+j*.39,s*(j?1.08:1.7),s*.76,'#ff9230',gold,.8);
    lance(X,Y,-1.3,s,s*.56,milk)
   }
   if(k==='cloud_billow'){
    for(const [u,v,R] of [[-19,-2,16],[17,-4,19],[-5,-14,23],[6,6,16],[-12,6,12]]){
     oval(u,v,R,R*.8,grad(0,v-R,0,v+R,milk,'#e5effb','#91a8d1'),deep,1.6);
     if(fin){arc(u-R*.75,v-R*.2,u,v-R,u+.51*R,v-.43*R,foam,2.6);arc(u-R*.61,v+R*.38,u,v+R*.8,u+.57*R,v+.25*R,'#899ccc',1.1)}
    }
    if(fin){
     wash(-5,-3,39,24,'#e6f1fff0');
     arc(-25,2,-11,4,-19,-10,shade,1.5);
     arc(-19,-10,-28,-14,-27,-4,shade,1.2);
     arc(9,7,21,3,22,-6,foam,2);
     for(let i=0;i<9;i++)dot(-26+59*n(),-9+n()*25,.6+n()*.8,foam)
    }
   }else if(k==='updraft_vent'||k==='storm_funnel'){
    const storm=k==='storm_funnel';
    wash(0,0,47,41,storm?'#211f59d9':'#378dbfb5');
    for(let i=0;i<(fin?6:3);i++){
     const v=2-i*(storm?5:2),R=14+i*4;
     c.beginPath();c.ellipse(0,v,R,R*.55,-.2,i*.85,i*.85+4.4);
     finish(null,storm?i%2?'#9891db':ink:i%2?teal:foam,3.5)
    }
    if(fin)for(let j=0;j<9;j++){const a=n()*T;lance(32*cos(a),25*sin(a)-9,a+1.9,10+n()*10,3,milk)}
    if(storm)line('#f9e5ff',2,-6,-31,7,-24,-5,-15,7,-7,0,0);
    else for(let i=-1;i<=1;i++)arc(i*9,0,18+i*8,-14,i*8,-37,foam,1.5)
   }else if(k==='cloud_coral'){
    function fan(u,v,a,r,i){
     const X=u+cos(a)*r,Y=v+sin(a)*r;
     line(ink,i*2.6+2,u,v,X,Y);line(i>2?shade:ice,i*2.6,u,v,X,Y);
     if(fin)line(foam,i*.65,u-1,v,X-1,Y);
     if(i>1){fan(X,Y,a-.43-n()*.37,r*.72,i-1);fan(X,Y,a+.39+n()*.3,r*.7,i-1)}
     else dot(X,Y,2.6,milk,teal,.7)
    }
    for(let i=-1;i<=1;i++)fan(i*4,8,-1.57+i*.88,15,fin?4:3)
   }else if(/^(flowers|nightbloom_tuft|cloudwool_tuft|laurel_topiary)$/.test(k)){
    const wool=k==='cloudwool_tuft',tree=k==='laurel_topiary',moon=k==='nightbloom_tuft';
    if(tree){base(0,5,19,9);bar(-5,-27,10,30,gold);oval(0,-24,26,29,'#24465a',ink,2)}
    if(!tree){
     wash(0,0,40,25,moon?'#344989b3':'#48776585');
     for(let j=0;j<14;j++){const a=j*2.4,R=10+n()*21;lance(0,3,a,R,R*.32,moon?'#335985':'#386f59',ink,.8)}
    }
    for(let i=0;i<(tree?51:16);i++){
     const a=i*2.4,r=(tree?25:29)*sqrt(n()),u=r*cos(a),v=r*sin(a)*(tree?1:.6)-(tree?24:0);
     if(!tree)line(teal,1.4,0,1,u,v);
     lance(u,v,a-1.5,tree?13:17,tree?8:6,v< -26||n()>.62?'#93b95e':moon?'#357d95':'#37816d',ink,.9);
     if(fin&&tree)line('#d5db826e',.85,u,v,u+cos(a-1.5)*8,v+sin(a-1.5)*8);
     if(fin&&tree&&i%4===0)dot(u,v,2.1,gilt,gold,.8)
    }
    if(tree){if(fin)arc(-18,-8,3,-2,23,-29,gilt,2.1);return}
    for(let i=0;i<(wool?7:9);i++){
     const X=(n()-.5)*45,Y=n()*33-22;
     if(wool){const u=X*.7;arc(u,Y+8,X+12,Y-24,X,Y-29,teal,2);
      for(let j=0;j<4;j++)oval(X+j*1.6-2,Y-24-j*2,5,6,grad(0,Y-37,0,Y-19,milk,foam,'#9cacbf'),shade,.72)}
     else{
      if(moon)wash(X,Y,15,15,'#82e7ffbf');
      line(teal,1.1,X*.5,Y*.5,X,Y);
      for(let j=0;j<5;j++)lance(X,Y,j*T/5+i,moon?10:7,moon?4.6:4,moon?j%2?ice:'#dcbaff':i%2?milk:'#ffc75c',moon?purple:gold,.55);
      dot(X,Y,2,moon?foam:gold)
     }
    }
   }else if(k==='aether_crystal'||k==='comet_shard'||k==='skyglass_spur'){
    const comet=k==='comet_shard',spur=k==='skyglass_spur',hi=comet?'#e59cff':spur?milk:ice,lo=comet?purple:spur?'#6081bb':'#326b98';
    for(let i=0;i<12;i++)flake(n()*50-25,n()*19-5,4+n()*7,n()*7,lo,n);
    if(comet)for(let i=0;i<8;i++)lance(0,-4,-.87+n()*.55,34+n()*29,5,hi+'bc');
    if(spur){
     for(const [x,y,w,h] of [[13,0,12,24],[-11,-1,17,40],[-1,6,19,26]]){
      shape([x-w,y-4,x-w*.7,y-h,x+w*.2,y-h*.82,x+w,y-8,x+5,y+4],lo,ink,1.8);
      shape([x-w,y-4,x-w*.7,y-h,x+w*.2,y-h*.82,x+1,y-h*.36],hi);
      if(fin){line(milk,1.3,x+4,y-h*.72,x+8,y-h*.37,x,y-5);line(deep,1.4,x-w*.34,y-3,x+2,y-h*.46,x+9,y-h*.38)}
     }
     return
    }
    for(const j of [-1,1,0])at(j*14,-abs(j)*2,comet?.66+j*.47:spur?j*.18-.31:j*.61,()=>{
     const h=(j?28+n()*10:53),w=j?8:12;
     shape([-w,-5,-w,-h*.58,0,-h,w,-h*.68,w,-6,0,5],lo,ink,2);
     shape([-w,-6,-w,-h*.58,0,-h,0,4],hi);
     if(fin){shape([-w,-h*.58,0,-h,w,-h*.68,0,-h*.48],milk);line(foam,1,0,3,0,-h*.48,w,-h*.68)}
    });
    if(fin)for(let i=0;i<9;i++){
     const a=n()*T,u=cos(a)*23,v=sin(a)*9;
     shape([u-4,v,u,v-5,u+5,v,u+1,v+3],i%2?lo:hi,ink,1)
    }
    if(fin)light(comet?30:spur?-16:0,-41,7,hi)
   }else if(k==='seraph_statue'||k==='gilded_seraph'||k==='saint_effigy'){
    const royal=k==='gilded_seraph',saint=k==='saint_effigy';
    base(0,4,22,11);
    if(!saint)wings(0,-17,royal?1.07:.89,royal);
    oval(0,-44,16,16,null,ink,4);oval(0,-44,16,16,null,gilt,2.5);
    shape([-16,1,-11,-16,-14,-30,-6,-37,6,-37,14,-30,11,-16,16,1,0,6],royal?metal(0,16):marble(0,16),ink,1.7);
    for(const s of [-1,1]){
     if(fin)line(royal?gold:shade,1.6,s*4,-21,s*10,0);
     limb(s*11,-28,s*4,-23,5,3,deep);line(bone,4,s*11,-29,s*3,-24)
    }
    oval(0,-40,8,10,saint?deep:milk,ink,1.5);
    if(fin){shape([-7,-43,0,-51,8,-42,6,-48,0,-54,-6,-51],gilt,ink,1.2);line(shade,1.3,-5,-40,0,-39,5,-41)}
    if(saint)bar(-8,-29,16,14,'#813e38',gilt,1.6);else light(0,-24,7)
   }else if(k==='harp_pillar'||k==='chime_stand'||k==='prayer_bell'||k==='bell_spire'){
    const tall=k==='bell_spire',harp=k==='harp_pillar',bells=tall||k==='prayer_bell',H=tall?57:38;
    if(harp){
     base(0,4,24,11);shaft(-15,-3,45,6);
     arc(-14,0,33,-11,19,-50,ink,10);arc(-14,0,33,-11,19,-50,gilt,6);
     for(let j=0;j<7;j++)line(gold,1.5,j*4-11,-40-2*sin(j),j*4-11,-3-j*2.52);
     if(fin){arc(-13,2,34,-10,19,-51,milk,1);dot(-15,-6,4,ice,deep,1.1)}
     arc(-16,-46,1,-32,19,-50,ink,7);arc(-16,-46,1,-32,19,-50,gilt,4);
     dot(19,-50,4,gilt,ink,1.5)
    }else{
     for(const j of [-1,1]){base(21*j,1,10,6);shaft(21*j,0,H,tall?6:4)}
     facet(-28,-H-6,56,7,marble(0,29),milk);
     if(fin&&tall)for(let j of [-1,1]){shape([j*17,-H,j*17,-H+18,j*5,-H],azure,ink,1.2);line(gilt,1.4,j*17,-H+11,j*9,-H)}
     if(bells){
      shape([-29,-H-6,0,-H-(tall?28:18),29,-H-6],tall?azure:metal(0,28),ink,2);
      if(fin){line(milk,1.7,-23,-H-7,0,-H-(tall?24:14),20,-H-8);line(gold,1.7,0,-H,0,7);dot(0,8,3,gilt)}
      bell(0,6-H*.5,tall?1.18:.91)
     }else for(let j=-2;j<=2;j++){
      const X=j*8,Y=-30+abs(j)*3;
      line(ink,1.5,X,-H,X,Y);
      bar(X-2.6,Y,5.2,25-abs(j)*3,grad(X-3,0,X+3,0,ice,milk,shade),ink,1);
      dot(X,Y+25-abs(j)*3,2.4,gilt,gold,.6)
     }
    }
   }else if(k==='ascendant_gate'||k==='glory_arch'||k==='wane_arch'){
    const wane=k==='wane_arch',gate=k==='ascendant_gate',f=wane?'#b5baff':gate?ice:'#ffc865';
    if(gate||wane){
     wash(0,-17,41,50,f+'d4');
     oval(0,-15,20,29,grad(0,-45,0,9,deep,f,foam),gold,1.9);
     if(fin)for(let i=0;i<5;i++)oval(0,-14,17-i*3,24-i*4,null,milk+'a3',1,.23*i)
    }
    for(let i=-1;i<=1;i+=2){base(i*25,3,12,7);shaft(i*25,0,34,7)}
    for(let j=0;j<11;j++){
     const a=PI+j*PI/11,b=a+PI/11,R=j===5?39:32;
     shape([cos(a)*R,-34+R*sin(a),cos(b)*R,-34+R*sin(b),20*cos(b),-34+20*sin(b),20*cos(a),-34+20*sin(a)],j===5?gilt:marble(0,36),ink,1.35)
    }
    if(fin){
     if(wane){dot(0,-61,11,purple,ink,1.4);dot(-1,-61,8.8,milk);dot(2,-64,7.3,purple);sunburst(4,-64,3,foam)}
     else{wings(0,-42,.68,!gate);light(0,-50,9,f)}
    }
   }else if(k.startsWith('spire_of_')||k==='triumph_spire'||k==='pantheon_column'){
    const column=k==='pantheon_column',wind=k==='spire_of_gales',sun=k==='spire_of_dawn',night=k==='spire_of_evening';
    base(0,3,24,12);shaft(0,0,43,column?16:11);
    if(column){
     bar(-23,-50,46,9,marble(0,22));oval(0,-50,23,11,bone,ink,1.7);
     if(fin)for(let i=-1;i<=1;i+=2)for(let j=0;j<4;j++)lance(i*7,-31,-1.55+i*j*.33,15,5,bone,shade,1)
    }else{
     if(fin)for(const j of [-1,1])shape([j*7,-2,j*20,-1,j*12,-32,j*7,-19],marble(0,18),ink,1.35);
     if(fin&&!column){
      arc(-11,-17,0,-11,11,-17,gold,4);
      arc(-11,-19,0,-13,11,-19,gilt,2.5);
      arc(-8,-18,-6,-17,-3,-17,milk,1.25);
      shape([-3,-16,0,-19,3,-16,0,-12],ice,deep,1)
     }
     if(wind){
      line(gold,4,0,-45,0,-77);
      for(let i=0;i<3;i++)at(0,i*9-74,0,()=>shape([0,0,17,-5+i*2,37,2,22,3,26,7,16,3,0,7],i===1?milk:ice,deep,1.2))
     }else if(sun||night){
      if(sun)for(let j=0;j<11;j++)lance(0,-62,j*T/11,23,5,gilt,gold,1.2);
      dot(0,-62,15,night?bone:gilt,ink,1.6);
      if(night)dot(4,-65,12,deep);sunburst(6,-66,5,milk);light(night?-6:0,-60,10,night?ice:'#ffed84')
     }else{wings(0,-47,.76,true);shape([-9,-52,0,-78,9,-52,0,-40],teal,ink,1.7);light(0,-58,6)}
    }
   }else if(k==='gale_vane'||k==='zephyr_totem'||k==='gonfalon'){
    const flag=k==='gonfalon',f=flag?'#9c3b52':teal;
    base(0,2,14,8);bar(-2,-51,4,51,metal(0,3));dot(0,-53,5,gilt,ink,1);
    if(flag){
     line(ink,5,-23,-46,23,-46);line(gilt,2.5,-23,-46,23,-46);
     shape([-18,-45,18,-45,15,-12,0,-2,-16,-12],grad(-18,0,18,0,'#652348',f,'#c76957','#672342'),ink,1.6);
     if(fin){line(gilt,2,-14,-43,-12,-14,0,-7,12,-14,14,-43);wings(0,-20,.37,true);sunburst(0,-25,8,milk)}
    }else if(k==='zephyr_totem'){
     for(let i=0;i<3;i++){
      const Y=-i*13-8;
      for(const s of [-1,1])at(0,Y,0,()=>{
       c.scale(s,1);shape([0,0,10,-6,33,-13,23,-2,10,2,0,4],i===1?ice:bone,deep,1.6);
       line(gilt,1.5,2,2,19,-4,26,-9)
      })
     }
     light(0,-42,9)
    }else at(0,-39,-.23,()=>{
     shape([-33,-9,-18,-10,-9,-2,16,-2,14,-9,35,0,14,9,16,2,-9,2,-18,10,-33,9,-26,0],metal(0,25),ink,1.6);
     dot(0,0,6,ice,ink,1.4);
     if(fin)for(let i=-1;i<=1;i+=2)line(gold,1.4,-22,0,-26,i*7)
    })
   }else if(/lantern|gleam_lamp/.test(k)){
    const tall=k==='gleam_lamp',star=k==='star_lantern',f=star?'#b3a6ff':tall?ice:'#ffb444',Y=tall?-38:-22;
    if(tall){base(0,2,14,8);shaft(0,0,31,4)}
    else for(let j=-1;j<=1;j++)arc(4*j,-15,9*j,0,6*j,7+n()*6,gold,1.6);
    wash(0,Y,42,43,f+'d4');
    at(0,Y,0,()=>{
     if(star){
      shape([0,-25,18,0,0,21,-18,0],grad(0,-20,0,20,azure,f,ice),ink,2);
      shape([0,-19,11,0,0,15,-11,0],purple,milk,1.2)
     }else{
      oval(0,0,16,19,grad(0,-20,0,20,f,milk,f),ink,1.8);
      for(let j of [-1,1])arc(j*7,-17,j*18,0,j*7,17,gold,1.4)
     }
     for(let j of [-1,1])oval(0,j*18,9,3,metal(0,10),ink,1.3);
     if(fin){if(!star)arc(-6,-13,-13,0,-5,13,milk,1.5); light(0,0,10,f)}
    })
   }else if(k==='star_cairn'||k==='orrery_stand'||k==='sundial_gnomon'){
    base(0,1,26,13);
    if(k==='star_cairn'){
     for(let i=0;i<4;i++)at((i%2?2:-2),-8*i,0,()=>{
      const R=25-4*i;
      shape([-R,-6,-7,-11,R,-7,R-3,0,3,4,-R+2,2],grad(0,-9,0,1,shade,deep),ink,1.7);
      line(foam,1.2,-R,-6,-7,-10,R-4,-7)
     });
     light(0,-40,13,'#c9afff')
    }else if(k==='orrery_stand'){
     shaft(0,0,18,5);dot(0,-34,9,gilt,gold,1.8);
     for(const a of [.55,-.65,1.72]){
      oval(0,-34,30,13,null,ink,4.5,a);oval(0,-34,30,13,null,gilt,2,a);
      dot(30*cos(a),-34+30*sin(a),5,a>1?ice:milk,ink,1.4)
     }
    }else{
     oval(0,-4,29,20,bone,ink,1.9);
     for(let i=0;i<24;i++)line(gold,i%3?1:2.3,22*cos(i*T/24),-4+13*sin(i*T/24),27*cos(i*T/24),-4+18*sin(i*T/24));
     shape([-8,-7,23,6,7,-4],deep+'ae');shape([-10,-4,8,-4,-8,-33],metal(0,12),ink,1.7)
    }
   }else if(/font|moonwell|aureate_brazier/.test(k)){
    const fireb=k==='aureate_brazier',moon=k==='moonwell',golden=k==='font_of_light',Y=moon?-4:-16;
    base(0,2,23,13);
    if(!moon)shaft(0,0,15,10);
    oval(0,Y+5,29,17,marble(0,28),ink,1.9);oval(0,Y,30,17,metal(0,30),ink,1.7);
    oval(0,Y,25,13,fireb?ink:moon?'#44357e':golden?'#eea639':teal,deep,1.5);
    if(fireb)fire(0,Y+2,22);
    else{
     if(fin)for(let j=1;j<4;j++)oval(0,Y,6*j,3*j,null,milk+'b7',1);
     if(moon){dot(0,Y,9,foam);dot(4,Y-2,8,'#463f86');wash(0,Y,38,33,'#a4a4ff80')}
     else if(golden){for(let i=-2;i<=2;i++)lance(i*5,Y,-1.57+i*.14,38-abs(i)*8,6,'#fffbbbca');light(0,Y-28,16,'#ffef80')}
     else for(let j=-2;j<=2;j++){arc(j*7,Y,j*18,Y-32,0,Y-21,ice,2.4);wash(j*9,Y-17-j*3,18,18,'#e7ffffae')}
    }
   }else if(k==='mosaic_medallion'){
    for(const [j,color] of [gold,bone,teal,deep,gilt].entries())oval(0,0,32-j*4,31-j*4,color,ink,1.1);
    if(fin)for(let i=0;i<32;i++){
     const a=i*T/32;line(gold,1,23*cos(a),23*sin(a),31*cos(a),31*sin(a));
     if(i%4===0)lance(0,0,a,22,6.5,milk,gold,1)
    }
    dot(0,0,6,teal,ink,1.5)
   }else if(k==='campfire'){
    for(let i=0;i<10;i++)oval(22*cos(i*T/10),15*sin(i*T/10),7,6,marble(0,24),ink,1.4);
    for(let j of [-1,1])line(gold,6,-15,j*9,15,-j*9);
    fire(0,3,21)
   }else if(k==='window'||k==='door'){
    const door=k==='door',R=door?24:20,H=door?36:18;
    at(0,0,d.rot||0,()=>{
     bar(-R,-H,R*2,H+9,door?gold:azure,ink,2);
     for(let j=-2;j<=2;j++)bar(j*R*.396-R*.15,-H+1,R*.31,H+6,door?grad(0,-H,0,7,'#643635','#9c5934'):j%2?ice:'#e8bc5a',deep,1.1);
     for(let j of [-1,1]){
      bar(j*R-4,-H-4,8,H+15,marble(j*R,4));
      if(door){line(ink,3,j*21,-23,j*5,-23);dot(j*6,-10,3,gilt,ink,1.2)}
     }
     bar(-R-6,-H-7,2*R+12,7,bone);bar(-R-6,6,2*R+12,7,shade)
    })
   }else if(k==='basilica_stair'){
    for(let i=0;i<7;i++){
     const w=17+i*2.4,Y=i*8-38;
     bar(-w,Y,w*2,8,shade);bar(-w,Y,w*2,5,bone,deep,.75);
     bar(-w*.41,Y,w*.82,8,i%2?'#7b2952':'#a94a55',gold,.75);
     for(let j of [-1,1])line(gilt,1.5,w*.32*j,Y,w*.32*j,Y+8)
    }
   }else{
    const throne=k==='empty_throne',organ=k==='pipe_organ',pew=k==='cathedral_pew',altar=k==='high_altar',candles=k==='votive_bank',stall=k==='choir_stall';
    if(!(throne||organ||pew||altar||candles||stall))throw Error(k);
    const w=throne?19:32,h=throne?50:stall?31:21;
    const velvet='#8c324a',walnut='#723d30';
    bar(-w,-12,w*2,25,organ?deep:walnut);
    if(organ){
     for(let i=-4;i<=4;i++){
      const H=63-abs(i)*9+(abs(i)===4?26:0);
      bar(i*7-3,-H,6,H-3,metal(i*7,3),ink,1.1);
      oval(i*7,-H,3.3,2,deep,gilt,1);
      if(fin)bar(i*7-2,-H+10,4,3,ink,null)
     }
     bar(-33,-8,66,9,walnut);for(let i=-8;i<=8;i++)bar(i*3-1,2,2,7,milk,ink,.7)
    }else if(altar||candles){
     facet(-w,-16,2*w,29,marble(0,w),milk);
     if(fin){
      bar(-w,8,2*w,5,metal(0,w),ink,1);
      for(const j of [-1,1])for(let l=0;l<3;l++)bar(j*(w-4-l*5)-1,-9,2,15,'#666e8d70',null)
     }
     facet(-w-2,-24,2*w+4,16,bone,milk);
     if(altar){bar(-11,-23,22,31,velvet,gilt,1.7);wings(0,-20,.38,true);sunburst(0,-15,8,milk)}
     for(let i=-3;i<=3;i++){
      if(altar&&abs(i)<2)continue;
      const H=6+n()*13;
      bar(i*9-2,-H-15,4,H,milk,gold,1);fire(i*9,-H-15,5)
     }
    }else{
     facet(-w,-h,2*w,h,throne?velvet:walnut,throne?gilt:'#a46e44');
     if(fin){
      line(gold,1,-w+3,-h+4,w-3,-h+4);
      for(let j=-w+6;j<w-3;j+=7)line('#e7bb694d',1.2,j,-h+5,j,-6);
      for(let j of [-1,1])bar((w-6)*j-2,9,5,9,walnut)
     }
     if(throne){shape([-21,-47,-15,-61,0,-70,15,-61,21,-47],gilt,ink,2);wings(0,-33,.47,true)}
     const posts=throne||pew?1:3;
     for(let j=0;j<=posts;j++){
      const X=-w+j*w*2/posts;
      bar(X-3,-h-3,6,h+11,throne?metal(X,4):gold);
      if(!pew)dot(X,-h-4,4,gilt,ink,1.2)
     }
     facet(-w,-8,w*2,15,pew?'#935130':velvet,pew?'#c7834d':'#c95e55');
     if(fin){
      line('#441b2d',1.3,-w,4,w,4);
      if(pew)for(let j=-3;j<=3;j++)line('#53261e6e',.8,j*8-3,0,j*8+5,-2);
      if(throne)line(gilt,1.1,-14,-4,13,-4,13,1,-14,1,-14,-4)
     }
     line(gilt,1.3,-w,-10,w,-10);
     if(fin&&!pew)for(let i=0;i<=posts;i++)bar(-w+i*2*w/posts-4,-15,8,25,throne?bone:gold)
    }
   }
  })
 }
 function bottom(ds,pos){
  if(fin)ds=Craft.atelier(c,id,base.paint,low,mid,lit,shade).paint(ds);
  const a=ds.filter(d=>borrowed.has(d.kind));if(a.length)sun.bottom(a,pos);
  const lamp=ds.filter(d=>d.kind==='candelabra');if(lamp.length)Garden.atelier(c,'gloam_manor',phase,forms,D).bottom(lamp,pos);
  const braziers=ds.filter(d=>d.kind==='brazier');if(braziers.length)Under.atelier(c,'cavern',phase,forms,D).bottom(braziers,pos);
  for(const d of ds)if(!terrain.has(d.kind)&&!borrowed.has(d.kind)&&!['candelabra','brazier'].includes(d.kind))draw(d)
 }
 return {under,bottom,upperArt(){}}
}
return {atelier,kinds,terrain}
})();
