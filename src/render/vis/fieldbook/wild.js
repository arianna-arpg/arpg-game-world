import { Linework } from './linework.js';
import { Patina } from './patina.js';
import { Craft } from './craft.js';
import { Sight } from './sight.js';
import { Tides } from './tides.js';
// Wildlands — a local Canvas painter for matched Fieldbook frames.
// South-east cast, warm planes on the north-west, darkest keyline at contact.
export const Wild=(()=>{
const {PI,cos,sin,floor,abs,min,max,hypot}=Math,T=PI*2;
const clamp=(x,l=0,h=1)=>min(h,max(l,x));
const blend=(a,b,t)=>a+t*(b-a);
const seed=(x,y)=>Math.imul(Math.round(x),2654435761)^Math.imul(Math.round(y),1597334677);
function rand(s){return ()=>{s|=0;s=s+0x6d2b79f5|0;let n=Math.imul(s^s>>>15,1|s);n=n+Math.imul(n^n>>>7,61|n)^n;return ((n^n>>>14)>>>0)/4294967296}}
const hash=(x,y)=>{let h=seed(x,y);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967296};
const smooth=x=>x*x*(3-2*x);
function noise(x,y){const a=floor(x),b=floor(y),i=smooth(x-a),j=smooth(y-b);return blend(blend(hash(a,b),hash(a+1,b),i),blend(hash(a,b+1),hash(a+1,b+1),i),j)}
function mix(a,b,f){
 const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),m=u=>Math.round(blend((x>>u)&255,(y>>u)&255,clamp(f)));
 return '#'+(0x1000000+(m(16)<<16)+(m(8)<<8)+m(0)).toString(16).slice(-6)
}
const tone=(a,f)=>mix(a,f>0?'#fff1bc':'#0d1724',abs(f));
const palettes={
 // turf shade / mid / sun / bank / leaf shade / crown / rim / stone / petal
 meadow:'62794b 91a44d b6b95b bb9657 314f35 56803b a1bc54 898476 fff1b8',
 downs:'70594b 9c854d bba25c b18159 504338 825449 c28188 938574 e8a4b4',
 grassland:'8d7842 b39b50 d6bb67 bb8452 5d6038 8f8536 d8c164 9b7c62 e28248',
 forest:'35553b 668544 9baf56 ae8250 1e4432 478540 93bf50 7b8477 ffd56a',
 deepwood:'213e39 416647 73924a 806745 133830 286345 80ac52 6b7970 f0a658',
 heartwood:'30543f 668141 a5af54 ad793c 2a492d 587f31 d9bc44 868163 f9d274',
 gloamwood:'282437 423f51 626055 6e5553 1f2336 364459 748776 716971 b392d5',
 marsh:'364638 63733f 989344 806242 243d30 4c713f a5b455 747669 edac67',
 foothills:'5e6742 8d944d b5a75d b68f60 204033 377054 83a653 8e8573 f8ca72',
 highland:'51595a 797c67 a59c7d 967758 273f42 3b6359 7d966a 85838a d396ba',
 taiga:'506b75 809890 b0b9a1 7b736a 193640 246156 679382 687985 ff8877',
 tundra:'829dae b3c6cc e1e5d5 89867e 30454c 496462 98a08a 687484 a2d9f5'
};
const zones=Object.keys(palettes);
const upper=new Set('tree forest_oak ancient_tree gloam_oak conifer thicket briarwood'.split(' '));
const wetSet=new Set('water swamp bog mud ice road snowdrift chasm'.split(' '));
const kinds=new Set([...upper,...wetSet,...('rock rock_spire sea_rock scree boulder_rubble cliff cairn stone_cairn meditation_cairn standing_stone sunken_stone ice_spike icicle_cluster dead_tree sapling log sunken_log hollow_log stump brush berry_bush fern grass flowers reeds vines hedgerow glow_cap toadstool puffcap_cluster lantern_bloom peat_mound').split(' ')]);
function atelier(c,id,phase,forms,D,palette=palettes[id],player,clock=0){
 const [low,mid,lit,bank,dusk,leaf,tip,stone,petal]=palette.split(' ').map(k=>'#'+k);
 const fin=phase===3,ice=id==='tundra',cold=ice||id==='taiga',bog=id==='marsh',duskwood=id==='gloamwood',wild=id==='deepwood',
  grove=id==='forest'||wild||id==='heartwood'||duskwood,open=id==='meadow',heath=id==='downs',steppe=id==='grassland',crag=id==='highland',alpine=id==='foothills'||crag;
 const ink=cold?'#233443':grove?'#1b2422':'#362e25',shadow=cold?'#1624424d':'#1b181858',wood=duskwood?'#574246':'#815132';
 c.lineJoin=c.lineCap='round';
 function finish(f,s,w){if(f){c.fillStyle=f;c.fill()}if(s){if(fin&&Linework)return Linework.stroke(c,f,s,w||1);c.strokeStyle=s;c.lineWidth=w||1;c.stroke()}}
 function shape(p,f,s,w){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);if(f)c.closePath();finish(f,s,w)}
 function line(s,w,...p){shape(p,null,s,w)}
 function oval(x,y,r,h,f,s,w,a=0){c.beginPath();c.ellipse(x,y,r,h,a,0,T);finish(f,s,w)}
 function dot(x,y,r,f,s,w){oval(x,y,r,r,f,s,w)}
 function path(p,f,s,w){shape(p.flat(),f,s,w)}
 function at(x,y,a,f){c.save();c.translate(x,y);if(a)c.rotate(a);f();c.restore()}
 function alpha(a,f){c.save();c.globalAlpha*=a;f();c.restore()}
 function wash(x,y,r,h,col,a=0){
  c.save();c.translate(x,y);if(a)c.rotate(a);c.scale(r,h);
  let g=c.createRadialGradient(0,0,.05,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 function flake(x,y,r,h,f,n,a=0){
  const j=()=>n()*.38+.69,u=cos(a),v=sin(a),p=[];
  for(const [q,z] of [[-1,0],[-.48,-.72],[.4,-1],[1,-.15],[.55,.57],[-.24,.9]]){
   const dx=q*j()*r,dy=z*j()*h;p.push(x+dx*u-dy*v,y+dy*u+dx*v)
  }shape(p,f)
 }
 function lance(x,y,a,r,b,f,s,w){
  const dx=cos(a)*r,dy=sin(a)*r,u=-sin(a)*b,v=cos(a)*b;
  c.beginPath();c.moveTo(x,y);
  c.quadraticCurveTo(x+dx*.45+u,y+dy*.45+v,x+dx,y+dy);
  c.quadraticCurveTo(x+dx*.45-u*.9,y+dy*.45-v*.9,x,y);finish(f,s,w)
 }
 function tuft(x,y,r,n,pale=false,sway=0){
  const bend=steppe?.86:heath?.52:bog?.23:.2;
  oval(x+1,y+1,r*.67,r*.23,'#2624192d');
  for(let j=0;j<5;j++){
   const a=-PI/2+bend+sway+(j-2)*.38,h=r*(.43+n()*.67);
   lance(x+(j-2)*r*.23,y,a,h,r*.24,j%2?(pale?tone(lit,.39):tip):j===2?tone(leaf,.1):tone(leaf,-.2))
  }
 }
 function petalDot(x,y,s,col,n){
  const a=n()*T;dot(x+.5,y+1,s,'#21171663');
  for(let j=0;j<5;j++)dot(x+s*.63*cos(a+j*T/5),y+s*.63*sin(a+j*T/5),s*.53,col);
  dot(x,y,s*.36,'#c78126')
 }
 function floorArt(b){
  const {x,y,w,h}=b;
  const width=steppe?245:crag?115:150,height=steppe?78:crag?174:133;
  const ramp=Array.from({length:101},(_,i)=>i<50?mix(low,mid,i/50):mix(mid,lit,(i-50)/50));
  const size=fin?3:7;
  c.fillStyle=mid;c.fillRect(x-1,y-1,w+2,h+2);
  for(let v=floor(y/size)*size;v<y+h;v+=size)for(let u=floor(x/size)*size;u<x+w;u+=size){
   const i=u+v*(alpine?.65:.22),j=v+u*(steppe?.19:.05);
   let a=noise(i/width,j/height)*.58+noise(i/64+8,j/52)*.25+noise(i/17,j/13)*.12+noise(i/7,j/4)*.05;
   c.fillStyle=ramp[Math.round(clamp(.5+(a-.5)*(fin?1.13:.74))*100)];c.fillRect(u,v,size+1.25,size+1.25)
  }
  if(!fin)return;
  // Details cluster on a second, independent scale. Leave clear breathing
  // space between patches, so target circles remain the strongest marks.
  // Each patch owns its random stream, even when it straddles a chunk.
  for(let j=floor((y-64)/30);j<=(y+h+64)/30;j++)for(let i=floor((x-64)/30);i<=(x+w+64)/30;i++){
   const n=rand(seed(i,j)+3621+zones.indexOf(id)*79),u=(i+n())*30,v=(j+n())*30,k=n(),col=(k<.28?bank:k<.51?lit:k<.8?low:mid),a=steppe?-.23:crag?-.86:ice?-.38:(n()-.5)*1.6;
   for(let j=0;j<7;j++){
    let s=2+n()*11;
    flake(u+(n()-.5)*47,v+(n()-.5)*26,s*(ice||steppe?2:1),s*(crag?.54:.36),col+(j===0?'51':'30'),n,a)
   }
   const richness=noise(u/65+15,v/59);
   if(ice||crag||alpine&&k<.35){
    if(k<.32)for(let l=0;l<4;l++){
     const px=u+n()*33,py=v+n()*19,s=1+n()*(crag?5:3);
     flake(px+1,py+1,s,s*.69,ink+'68',n,a);
     flake(px,py,s,s*.58,(l%2?stone:tone(stone,.4))+'ac',n,a)
    }
    if(ice&&k>.68)line('#f6fbf95c',1,u-12,v+4,u+4,v,u+21,v-7);
   }else if(grove&&richness>.51){
    for(let l=0;l<6;l++){
     const px=u+n()*39,py=v+n()*20;
     lance(px,py,T*n(),2+n()*5,1+n()*1.8,(l%2?bank:tip)+'92')
    }
   }else if(k<(steppe?.67:.4)&&richness>.38){
    alpha(.48,()=>{for(let j=0;j<(steppe?5:2);j++)tuft(u+n()*26,v+n()*13,3+n()*6,n,j===1)});
    if((open||heath||alpine)&&k<.075)for(let j=0;j<4;j++)petalDot(u+n()*12,v+n()*9,1+n(),j%2?petal:'#ffd064',n)
   }
  }
  for(let j=floor((y-4)/13);j<=(y+h+4)/13;j++)for(let i=floor((x-4)/13);i<=(x+w+4)/13;i++){
   const n=rand(seed(i,j)+411),u=(i+n())*13,v=(j+n())*13;
   oval(u,v,.3+n()*1.6,.3+n()*.6,j%3?ink+'2d':'#fff8c84e',null,0,-.38)
  }
 }
 // A union of stamped pools before painting the bank. One soft contour,
 // never a rim or a highlight for each individual stamp in the chain.
 function flows(b,list,kind){
  if(!list.length)return;
  if(fin&&kind==='water')return Tides.surface(c,id,b,list,kind);
  const abyss=kind==='chasm',river=kind==='water',iceSheet=kind==='ice',drift=kind==='snowdrift',mud=kind==='mud',road=kind==='road',frost=iceSheet||drift;
  const [edge,near,far,glint]=({
   water:cold?['#394b5c','#75acbb','#365b80','#ccefe6']:duskwood?['#151d32','#416472','#192841','#9abeb8']:['#374738','#62a39b','#27576b','#c1e1c1'],
   chasm:['#372d27','#664e38','#0e0e1b','#b49162'],
   swamp:['#39402b','#859748','#445b38','#bdd462'],bog:['#493926','#927643','#574932','#c4a166'],
   ice:['#537184','#bee0e4','#6fa4be','#f0ffff'],snowdrift:['#778fa7','#cadce2','#f2f3df','#fffdf1'],
   mud:[tone(bank,-.24),bank,tone(bank,-.19),'#d4b376'],road:['#684c31','#ab7c4c','#ccab69','#f6cd85']
  })[kind];
  const step=1,W=Math.ceil(b.w/step),H=Math.ceil(b.h/step),dist=new Float32Array(W*H).fill(-30);
  const stamps=[...list];
  if(road)for(let j=1;j<list.length;j++){
   const d=list[j],p=list[j-1],dx=d.pos.x-p.pos.x,dy=d.pos.y-p.pos.y,len=hypot(dx,dy);
   if(len>(d.radius+p.radius)*1.3)continue;
   for(let u=5;u<len-2;u+=5)stamps.push({pos:{x:p.pos.x+dx*u/len,y:p.pos.y+dy*u/len},radius:blend(p.radius,d.radius,u/len)})
  }
  for(const d of stamps){
   const x=d.pos.x-b.x,y=d.pos.y-b.y,r=d.radius;
   for(let j=max(0,floor(y-r-10));j<=min(H-1,y+r+10);j++){
    for(let i=max(0,floor(x-r-10));i<=min(W-1,x+r+10);i++){
     const q=j*W+i,u=r-Math.sqrt((i-x)**2+(j-y)**2),v=dist[q],z=max(0,10-abs(u-v));
     dist[q]=max(v,u)+z*z*.025
    }
   }
  }
  // Recompute interior depth from the merged shoreline. Using the
  // individual radii here leaves dark round wells along a river.
  if(fin){
   for(let i=0;i<dist.length;i++)if(dist[i]>1)dist[i]=44;
   const queue=(q,j,k,m)=>{if(dist[q]>1)dist[q]=min(dist[q],dist[j]+1,dist[k]+1,dist[m]+1.41)};
   for(let y=1;y<H;y++)for(let x=1;x<W;x++){const q=y*W+x;queue(q,q-1,q-W,q-W-1)}
   for(let y=H-2;y>=0;y--)for(let x=W-2;x>=0;x--){const q=y*W+x;queue(q,q+1,q+W,q+W+1)}
  }
  if(abyss&&fin&&!Patina.archived)Patina.mark('cut');
  const mat=document.createElement('canvas');mat.width=W;mat.height=H;
  const cx=mat.getContext('2d'),im=cx.createImageData(W,H),bytes=im.data;
  const n=rand(seed(list[0].pos.x,list[0].pos.y)),colors=[];
  for(let j=-32;j<160;j++){
   const k=j/4;
   let col=k<0?edge:mix(near,far,clamp((k-2)/(road?9:abyss?13:drift?15:31)));
   if(!fin)col=k<0?edge:mix(near,far,.6);
   const raw=parseInt(col.slice(1),16);colors.push([raw>>16,raw>>8&255,raw&255])
  }
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const q=j*W+i;if(dist[q]<-9)continue;
   const x=i+b.x,y=j+b.y;
   const v=noise(x/27,y/23),w=noise(x/(river||frost?32:10),y/6);
   const d=dist[q]+(fin?((v-.5)*(road?2:6)+(w-.5)*(road?1.1:3)):0);if(d<=-7)continue;
   const [r,g,z]=colors[clamp(floor(d*4),-32,159)+32];
   const slope=(dist[q+W]||0)-(dist[q-W]||0);
   const fade=drift||road||mud?clamp((d+7)/11):d>=0?1:d<-1?.42*(d+7)/6:road||mud?.59:.94;
   let h=fin?(w-.5)*14+(v-.5)*21+((d>0&&d<2&&slope>0&&v>.28)?33:0):0;
   if(abyss&&fin&&!Patina.archived){
    const fracture=noise((x+y*.32)/11,(y-x*.44)/13),face=slope<0?.62:1;
    const shelf=d+fracture*4;
    h=d<0?(v*26-9):shelf<5?(35+39*w)*face:shelf<9?(19+21*fracture)*face:shelf<13?3+13*v:(v-.5)*7;
   }else if(abyss)h=d<3?12+24*w:d<12?(floor(d/4)%2)*9:(v-.5)*5;
   if(drift)h*=.66;if(river&&fin)h+=6*sin(y*.37+x*.02);
   bytes[q*4]=r+h;bytes[q*4+1]=g+h;bytes[q*4+2]=z+h;bytes[q*4+3]=fade*255
  }
  cx.putImageData(im,0,0);c.drawImage(mat,b.x,b.y);
  if(!fin)return;
  for(let i=0;i<W*H/90;i++){
   const u=floor(n()*W),v=floor(n()*H),d=dist[v*W+u];if(d<1)continue;
   const x=b.x+u,y=b.y+v;
   if(abyss){
    if(Patina.archived){if(d<7&&d>1)flake(x,y,3+n()*6,2+n()*3,n()<.6?edge:glint,n,-.6)}
    else if(d<7&&d>1){
     const a=Math.atan2((dist[(v+1)*W+u]??d)-(dist[(v-1)*W+u]??d),(dist[v*W+u+1]??d)-(dist[v*W+u-1]??d));
     const R=2.5+n()*4;
     at(x,y,a,()=>{
      shape([-R,-R*.8,1,-R,R*.8,-R*.25,R*.47,R*.85,-R*.9,R],mix(edge,glint,n()*.62),'#231e23ab',.75);
      line(glint+'cf',.8,-R,-R*.8,-R*.9,R)
     })
    }
   }else if(iceSheet){
    if(d>13&&i%12===0){const a=n()*T;
     at(x,y,a,()=>{line('#edfdf6b9',1,-10,-2,0,0,5,4,14,5);line('#48668d86',.7,0,1,4,-4,4,-8)})
    }else flake(x,y,2+n()*5,1+n()*2,'#f6fcff44',n,-.72)
   }else if(road||mud||drift){
    flake(x,y,1+n()*4,1+n()*2,(n()<.35?edge:glint)+'63',n,-.39);
    if(d<6&&!drift&&i%7===0)tuft(x,y,5,n)
   }else if(d>6){
    const s=2+n()*min(10,d*.6);
    if(n()<.22){
     line(glint+'ad',.95,x-s,y,x+s*.1,y-.9,x+s,y-.8);
     line(glint+'69',.75,x,y+2,x+s*.6,y+2)
    }else oval(x,y,s,1,(n()<.5?edge:glint)+'36');
    if(bog&&d<21&&n()<.065)for(let j=0;j<3;j++){
     const dx=x+8*n(),dy=y+9*n(),r=1+n()*3.7;
     oval(dx,dy+1,r+1,r*.73,ink+'87');oval(dx,dy,r,r*.72,j?leaf:tip);line(dusk,.72,dx,dy,dx+r,dy-1)
    }
   }else if(i%3===0)oval(x,y,1.2,.67,glint+'b9')
  }
 }
 function facet(x,y,r,n,col=stone,k='rock'){
  const high=k==='rock_spire',rim=high?.76:k==='cliff'?.71:.84;
  const varied=fin&&k==='rock'&&r>=9;
  const R=r*rim,Y=high?1.14:k==='standing_stone'?1.36:varied?.78+n()*.27:.9,m=varied?5+floor(n()*6):r>=12?9:6;
  const skew=varied?(n()-.5)*.31:0,cut=varied?.36+n()*.38:.47,spin=varied?n()*T:0;
  if(varied)col=tone(col,n()*.24-.115);
  const p=[],q=[],f=[],dip=high?.82:k==='cliff'?.42:varied?.14+n()*.28:.29;
  for(let i=0;i<m;i++){
   const a=-PI*.72+spin+T*(i+n()*.38)/m,u=(cos(a)+skew*sin(a))*R*(.9+.22*n()),v=sin(a)*R*Y*(.92+.16*n()),s=varied?cut+n()*.19:.47+n()*.37;
   p.push([x+u,y+v]);q.push([x+u*s-R*.09,y+v*s-R*dip]);f.push([x+u*.87,y+v*.89+R*.23])
  }
  oval(x+R*.23,y+R*.36,R*1.09,R*.96,shadow);
  path(f,tone(col,-.55),ink,clamp(r*.079,.6,2.1));path(p,col,ink,clamp(r*.069,.62,2.1));
  for(let j=0;j<m;j++){
   const l=(j+1)%m,d=p[j],e=p[l],h=q[j],t=q[l];
   const a=(d[0]+e[0]-2*x)/R,b=(d[1]+e[1]-2*y)/R;
   const value=-.16-(a+b)*.11+(n()-.5)*.19;
   path([d,e,t,h],tone(col,value),tone(col,value-.14),.56);
   if(fin&&r>10&&j%2===0){
    path([h,e,t],tone(col,value+.09));
    if(b>.4)line(ink+'5a',.82,...d,...h)
   }
  }
  const cap=cold&&k!=='sunken_stone'&&r>7&&(ice||n()<.75);
  const flat=cap?'#d1dfe0':tone(col,.19);
  path(q,flat,tone(col,-.14),clamp(r*.04,.4,1.5));
  if(!fin||r<6)return;
  for(let i=0;i<m;i++)if(i<3||i>m-3)line(tone(flat,.5),clamp(r*.066,.6,2.5),...q[i],...q[(i+1)%m]);
  const tx=x-.09*R,ty=y-dip*R;
  c.save();path(q,null);c.clip();
  for(let j=0;j<r*.42;j++){
   const u=tx+(n()-.5)*R*1.36,v=ty+(n()-.5)*R*1.13;
   flake(u,v,n()*R*.24+1,R*.075,j%3?tone(flat,-.31)+'90':'#fff6d783',n,crag?-.79:-.2)
  }
  if(r>12&&(n()>.22||high)){
   const a=n()*PI-1.9;
   at(tx,ty,a,()=>{
    const dy=(n()-.55)*.51*R;
    line(tone(flat,-.54),1,-R,2,-.32*R,1,0,dy,R*.36,dy*.57);line(tone(flat,.55),.7,-.4*R,2,0,dy+.8,R*.36,dy*.57+.8);
    line(tone(flat,-.47),.72,-.32*R,1,-.23*R,.37*R,-.47*R,R*.5)
   })
  }
  c.restore();
  if(!cap&&r>12&&k!=='rock_spire'&&(grove||bog||n()<.52)){
   const a=q[m-1],b=q[0];
   for(let j=0;j<12;j++){
    const t=n(),u=blend(a[0],b[0],t)+n()*5,v=blend(a[1],b[1],t)+n()*5;
    oval(u,v,R*(.05+n()*.12),R*.087,j%4?tone(leaf,.11):tip)
   }
  }
 }
 function stones(d,n){
  const {kind:k,radius:r,pos:{x,y}}=d,spec=D[k]?.placement?.rockForm||D[k]?.params||{};
  if(k==='scree'||k==='boulder_rubble'){
   for(let i=0;i<max(8,r*.88);i++){
    let a=n()*T,b=r*Math.sqrt(n()),u=x+b*cos(a),v=y+b*sin(a),s=1.6+n()*(k==='scree'?3.4:6);
    facet(u,v,s,n,tone(stone,n()*.31-.17))
   }return
  }
  if(k==='cliff'){
   if(fin){
    const P=[[-1,-.25],[-.65,-.78],[.19,-.88],[.89,-.62],[1,.22],[.49,.5],[-.33,.69],[-.9,.52]].map(([u,v])=>[x+(u+n()*.18)*r,y+(v+n()*.21)*r]);
    const shelf=.18+.22*n(),slant=n()*.28-.14;
    for(const p of P)p[1]+=(p[0]-x)*slant;
    const Q=P.map(([a,b])=>[a-.07*r,b+shelf*r]);
    path(Q,tone(stone,-.45),ink,1.6);
    for(let j=3;j<7;j++)path([P[j],P[j+1],Q[j+1],Q[j]],tone(stone,-.16-n()*.4),ink,.86);
    path(P,tone(stone,-.09),ink,1.22);
    const count=2+floor(n()*4);
    for(let j=0;j<count;j++){
     const u=x+r*(j/(count-1)*1.12-.58),v=y+r*(n()*.41-.36)+(u-x)*slant,h=r*(.24+1/count*.52+n()*.29);
     at(u,v,(n()-.5)*.82,()=>{c.scale(.94,1.18);facet(0,0,h,n,tone(stone,n()*.2-.12))})
    }
    for(let j=0,m=2+floor(n()*5);j<m;j++)facet(x+(n()-.5)*r*1.7,y+r*(.56+n()*.33),r*(.12+n()*.28),n,stone);
    if(n()<.56)tuft(x+r*.46,y+r*.6,r*.46,n);
    return
   }
   facet(x,y,r*1.16,n,tone(stone,-.1),k);

   return
  }
  if(k.includes('cairn')){
   const prayer=k==='meditation_cairn',m=prayer?5:k==='stone_cairn'?4:3;
   for(let i=0;i<m;i++){
    const u=x+(n()-.5)*r*.34,v=y+r*.54-i*r*.4,s=r*(1-i*.13);
    at(u,v,(n()-.5)*.32,()=>{c.scale(1,.58);facet(0,0,s,n,tone(stone,i%2?.1:-.12))});
    if(prayer&&i===2)line('#ae5931',2,u-s*.8,v,u,v+1,u+s*.55,v,u+s*.71,v+7)
   }return
  }
  if(k==='standing_stone'){
   const h=r*(1.15+n()*.31);
   at(x,y,n()*.43-.16,()=>{
    oval(2,r*.15,r*.8,h,shadow);
    shape([-r*.53,h*.72,-r*.68,-h*.5,-r*.24,-h,r*.51,-h*.86,r*.65,h*.54,r*.24,h*.8],tone(stone,-.42),ink,1.7);
    shape([-r*.53,h*.72,-r*.68,-h*.5,-r*.24,-h,r*.46,-h*.86,r*.23,-h*.42,r*.26,h*.66],stone,ink,.9);
    shape([-r*.68,-h*.5,-r*.24,-h,r*.46,-h*.86,r*.23,-h*.42],tone(stone,.44),tone(stone,-.2),1);
    if(fin){
     const glyph=floor(n()*3);
     const hue=tone(stone,-.58);
     if(!glyph)for(let j=0;j<3;j++)line(hue,1.3,-r*.46,j*3,-r*.18,j*3-2,.07*r,3*j);
     else if(glyph===1){line(hue,1.5,-.13*r,-.32*r,-.13*r,.4*r);line(hue,1.6,-.38*r,-.11*r,-.13*r,.09*r,.11*r,-.11*r)}
     else oval(-.15*r,0,r*.19,r*.3,null,hue,1.6);
     line(tone(stone,.55),1.2,-r*.63,-h*.47,-r*.23,-h*.93,r*.37,-h*.85);
     for(let j=0;j<17;j++)flake(-r*.44+n()*r*.54,h*(n()*.91-.29),r*.09,.9,'#31261f3b',n);
     line(ink,.9,.38*r,-h*.11,.12*r,0,.23*r,.15*r);
     for(let j=0;j<4;j++)tuft((n()-.52)*r,h*(.64+n()*.2),r*.43,n)
    }
   });return
  }
  const bodies=forms.rockFormBodies(forms.rockSeedOf(x,y),r,spec);
  for(const b of bodies){
   const a=d.rot||0;
   facet(x+b.cx*cos(a)-b.cy*sin(a),y+b.cx*sin(a)+b.cy*cos(a),b.r,n,k==='sea_rock'||k==='sunken_stone'?mix(stone,'#2a6460',.45):stone,k)
  }
 }

 function limb(x,y,X,Y,r,s,col=wood){
  const d=hypot(X-x,Y-y)||1,u=(Y-y)/d,v=(x-X)/d;
  shape([x-u*r,y-v*r,x+u*r,y+v*r,X+u*s,Y+v*s,X-u*s,Y-v*s],col,ink,clamp(r*.2,.62,1.64));
  if(fin&&r>1.7){
   let a=v<0?.51:-.51;
   line(tone(col,.34),min(r*.38,1.8),x+u*r*a,y+v*r*a,X+u*s*a,Y+v*s*a);
   if(r>3)line(ink+'8d',.9,x-u*r*a,y-v*r*a,X-u*s*a,Y-v*s*a)
  }
 }
 function ring(x,y,r,n,empty){
  oval(x,y,r,r*.86,'#653d29',ink,1.3);oval(x-.5,y-1,r*.82,r*.68,'#d59d5b','#4d3023',1);
  if(empty){oval(x-.5,y-1,r*.65,r*.54,'#30231f');oval(x-1,y+1,r*.47,r*.31,'#171b1b')}
  else if(fin){
   for(let i=0;i<3;i++)oval(x+.05*r,y-1,r*(i+1)*.18,r*(i+1)*.14,null,'#925128',.8);
   line('#5e3f24',1,x-.23*r,y-1,x-.54*r,y-3,x-.68*r,y-r*.54)
  }
 }
 function timber(d,n){
  const {kind:k,radius:r,pos:{x,y}}=d,old=k==='ancient_tree',snag=k==='dead_tree',stump=k==='stump',hollow=k==='hollow_log',log=k.includes('log');
  if(log){
   const f=k==='sunken_log',b=f?'#536049':wood;
   at(x,y,(d.rot||0)-.19,()=>{
    oval(2,4,r*1.23,r*.5,shadow);limb(-.38*r,0,-r*.58,-.81*r,.18*r,.08*r,b);
    oval(-r,0,r*.19,r*.46,tone(b,-.32),ink,1.23);
    limb(-r,0,r,0,r*.46,r*.42,b);
    if(fin)for(let i=0;i<13;i++){
     const v=(n()-.5)*r*.72,t=n()*r;
     line(i%2?ink+'aa':'#ffdd898c',1,-r+t,v,r*.6,v-1,r,v);
     if(i<5)puff(r*(n()-.65),-r*.31,r*(n()*.16+.07),n,leaf,false)
    }
    c.save();c.scale(.58,1);ring(r*1.55,0,r*.51,n,hollow);c.restore();
    if(f)for(let i=0;i<5;i++)line('#a6d6b2cb',1,-r*.7+i*3,r*.29+i*2,r*(.2+n()),r*.23+i*2)
   });return
  }
  const base=r*(snag?.31:stump?.56:old?.33:.27),diam=r*(snag?1.34:stump?1.02:old?1.08:k==='conifer'?.68:.88);
  const b=snag?(cold?'#85796e':'#725141'):duskwood?'#433337':old?'#6a4529':wood;
  const m=snag?5:stump?6:k==='conifer'?5:old?9:7;
  // A single curved contour from the root buttress through the knee and
  // into the ground. Join smaller forks under the parent ridge.
  function root(length,width,bend){
   const L=length,B=bend,H=width;
   c.beginPath();c.moveTo(0,-H);
   c.bezierCurveTo(.37*L,-H,.44*L,B-H*.34,L,-B*.39);
   c.bezierCurveTo(.48*L,B+H*.79,.31*L,H*.87,0,H);
   c.closePath();finish(b,ink,clamp(length*.043,.68,1.6));
   c.beginPath();c.moveTo(.03*L,-.46*H);c.bezierCurveTo(.26*L,-.53*H,.55*L,B+.08*H,.87*L,-.21*B);
   finish(null,tone(b,.32),clamp(.23*H,.63,2));
   if(fin&&H>3){
    c.beginPath();c.moveTo(.12*L,H*.43);c.bezierCurveTo(.37*L,H*.11,.47*L,B+.31*H,.74*L,B*.13);
    finish(null,tone(b,-.39),.97)
   }
  }
  for(let i=0;i<m;i++){
   const a=T*(i+n()*.61)/m,h=diam*(.73+n()*.48),lift=(n()-.5)*h*.71;
   at(x,y,a,()=>{
    if(fin&&i%3!==0)at(h*.41,lift*.39,(n()>.5?1:-1)*(.49+n()*.42),()=>root(h*(.36+n()*.36),base*.21,lift*.48));
    root(h,base*(.37+n()*.29),lift)
   })
  }
  if(stump){ring(x,y,base,n);return}
  if(snag){
   limb(x,y,x-r*.22,y-r*.67,r*.38,r*.24,b);limb(x-r*.22,y-r*.67,x+r*.2,y-r*1.28,r*.25,r*.12,b);
   line('#ead096',1.7,x+r*.06,y-r*1.35,x+r*.29,y-r*1.21);
   if(fin)oval(x-.14*r,y-.42*r,.13*r,.21*r,ink)
  }else{
   oval(x,y,base,base*.91,b);
   if(fin){
    for(let j=0;j<m;j++){
     const a=j*T/m;at(x,y,a,()=>{
      line(tone(b,-.31),1.23,base*.19,-2,.62*base,0,base*1.21,2);
      line(tone(b,.19),1.61,base*.29,-2,.65*base,-2,base*1.3,.72);
      if(j%3===1&&k!=='conifer'){
       for(let q=0;q<5;q++)oval(base*(.88+n()*.42),base*(-.67+n()*.32),1+n()*1.71,1+n(),q%3?leaf:tip)
      }
     })
    }
    oval(x-2,y-1,base*.41,base*.39,tone(b,-.33),tone(b,.18),1.12);
    oval(x-1,y,base*.26,base*.21,ink)
   }
  }
 }
 // Paint leaf masses at three scales. Boughs share a light source even
 // when neighboring trees have very different silhouettes.
 function puff(x,y,r,n,col,detailed=true){
  const m=7+floor(n()*4),a=n()*T,p=[],light=tone(col,.28);
  for(let i=0;i<m;i++){const t=a+T*i/m,s=r*(.74+.32*n());p.push([x+s*cos(t),y+s*sin(t)*.85])}
  path(p,tone(col,-.32),tone(col,-.56),clamp(r*.095,.8,1.9));
  if(!fin){oval(x-r*.16,y-r*.18,r*.71,r*.6,col);return}
  for(let j=0;j<m;j++){
   const t=a+j*T/m,u=cos(t),v=sin(t),h=r*(.31+n()*.19);
   oval(x+u*r*.59,y+v*r*.47-r*.13,h,h*.88,tone(col,-.07-(v+u)*.109))
  }
  oval(x-r*.12,y-r*.17,r*.65,r*.53,col);
  for(let j=0;j<(detailed?max(10,r*.8):6);j++){
   const t=T*n(),h=Math.sqrt(n())*.81,u=x+r*(cos(t)*h-.17),v=y+r*(sin(t)*h*.81-.21),s=r*(.1+n()*.16);
   lance(u,v,t+.22,s*1.42,s*.84,j%4===0?light:j%3===0?tone(col,-.27):tone(col,.14))
  }
 }
 function broad(d,n){
  const {kind:k,radius:r,pos:{x,y}}=d,old=k==='ancient_tree',oak=k==='forest_oak',gloom=k==='gloam_oak';
  const size=r*(old?1.15:oak?1.1:gloom?1.12:1.24),m=old?10:oak?8:gloom?6:7,a=T*n();
  let col=gloom?'#485965':old?mix(leaf,'#aeaa3e',.36):mix(leaf,tip,n()*.21);
  col=tone(col,(n()-.56)*.26);
  const side=n()>.42?-1:1,reach=.63+n()*.32;
  const clumps=[];
  for(let j=0;j<m;j++){
   let t=a+(j+n()*.26)*T/m,h=size*(.46+n()*.3),s=size*(.36+n()*.21);
   const u=cos(t),v=sin(t),X=x+h*u,Y=y+h*v;
   if(fin)limb(x,y,X,Y,r*.119,r*.05,gloom?'#493441':wood);
   clumps.push([X,Y,s,u+v])
  }
  for(const [X,Y,s,b] of clumps.sort((a,b)=>b[3]-a[3])){
   puff(X,Y,s,n,tone(col,-.15-b*.101),false);
   if((gloom||old)&&fin&&b>-.68){
    for(let j=0;j<4;j++){
     const u=X+(n()-.5)*s,v=Y+s*.39,h=r*(.2+n()*.53);
     line(tone(col,-.6),1.8,u,v,u+2,v+h*.28,u-2,v+h);
     line(gloom?'#709081':tip,.88,u-.9,v,u+1,v+h*.31,u-2.4,v+h*.92)
    }
   }
  }
  puff(x-r*.11,y-r*.1,size*reach*.8,n,col);
  if(fin){
   puff(x+side*size*(.11+n()*.24),y-size*(.15+n()*.28),size*(.2+n()*.19),n,mix(col,tip,.2+n()*.27));
   for(let j=0;j<5;j++){
    const t=a+j*2.39,dx=x+r*(n()*.3+.38)*cos(t),dy=y+r*(n()*.3+.38)*sin(t);
    for(let l=0;l<6;l++){
     const u=dx+(n()-.5)*r*.42,v=dy+(n()-.5)*r*.32;
     lance(u,v,t+l*.74,r*.151,r*.087,l%3?tone(col,.21):mix(col,tip,.76),dusk+'42',.46)
    }
   }
   if(old)for(let j=0;j<3;j++)puff(x+size*.39*cos(a+j*T/3),y+size*.4*sin(a+j*T/3),size*.28,n,mix(col,tip,.33))
   if(id==='heartwood'||gloom||old)for(let j=0;j<r*.21;j++){
    const t=T*n(),u=x+cos(t)*r*.76,v=y+sin(t)*r*.7;
    if(gloom){oval(u,v,1.5,1,'#989d7f');continue}
    lance(u,v,t,3.4,1.96,'#f1c963');lance(u+1,v+2,t+1,3,1.6,'#ffe99c')
   }
  }
 }
 function spruce(d,n){
  const {radius:r,pos:{x,y}}=d,a=T*n(),drab=mix('#1d4241',leaf,n()*.45),size=r*1.15;
  for(let j=0;j<3;j++){
   const m=9-j,s=size*(1-j*.28),tone0=mix(drab,cold?'#50968a':'#8bb850',j*.27+.03);
   for(let i=0;i<m;i++)at(x-j*r*.037,y-j*r*.055,a+i*T/m+j*.53+n()*.18,()=>{
    const h=s*(.81+n()*.27),f=tone(tone0,(n()-.59)*.18),w=h*.34;
    shape([0,-w*.5,h*.57,-w*.63,h,-w*.18,h*.79,w*.32,h*.4,w*.71,0,w*.39],f,tone(f,-.53),max(.7,r*.036));
    if(!fin)return;
    for(let q=0;q<4;q++){
     const u=h*(.21+q*.166),b=w*(.98-q*.18);
     for(const dir of [-1,1]){
      const X=u+h*.21,Y=b*dir;shape([u-h*.15,0,X,Y,u+h*.14,0],tone(f,dir===-1?.19:-.14));
      if(cold&&dir===-1&&n()<.72)shape([u-h*.17,-1,X,Y,u+h*.15,-1],n()<.5?'#c9e3db':'#9abbbc');
     }
    }
    line(cold?'#85b1aa':tone(f,.3),.72,0,0,h*.92,-1)
   })
  }
  dot(x-.11*r,y-.14*r,.106*r,cold?'#dcece1':tip)
 }
 function bramble(d,n){
  const {pos:{x,y},radius:r,kind:k}=d;
  for(let j=0;j<6;j++){
   const a=T*(j+n()*.7)/6;
   puff(x+cos(a)*r*.61,y+sin(a)*r*.6,r*.54,n,tone(leaf,-.26),false)
  }
  puff(x,y,r*.62,n,leaf,false);
  if(!fin)return;
  for(let i=0;i<4;i++)at(x,y,i*1.74,()=>{
   let px=-r*.66,py=-r*.54;
   for(let j=0;j<5;j++){
    const u=px+r*.35,v=py+r*(n()-.3);
    limb(px,py,u,v,1.85,1.28,k==='briarwood'?'#744135':'#576432');
    if(k==='briarwood')shape([u-3,v,u,v-5,u+1,v+1],'#dab789',ink,.62);
    else lance(u,v,j+2,r*.3,2.1,tip);
    px=u;py=v
   }
  })
 }
 function wildHerb(d,n){
  const {pos:{x,y},kind:k,radius:r}=d;
  if(k==='sapling'){
   limb(x,y+r*.79,x-1,y-r,r*.115,r*.034);
   for(let j=0;j<7;j++){
    const l=j%2?-1:1,v=y+(j-3)*r*.205,h=r*(.77-j*.069);
    limb(x,v,x+h*l,v-r*.25,1.23,.74);
    for(let q=0;q<3;q++)lance(x+h*l*(.26+q*.32),v-r*(q+1)*.081,-1.56+l*(.35+q*.35),h*.72,h*.42,(q+j)%2?tip:leaf,dusk,1)
   }
   lance(x-1,y-r*.82,-1.64,r*.49,r*.26,tip,dusk,.84);return
  }
  if(k==='berry_bush'||k==='brush'||k==='hedgerow'){
   const fruit=k==='berry_bush';
   for(let j=0;j<5;j++)puff(x+cos(j*1.95)*r*.46,y+sin(j*1.95)*r*.43,r*(.4+n()*.23),n,tone(leaf,(j-2)*.056),false);
   if(fin)for(let j=0;j<19;j++){
    const a=n()*T,u=x+cos(a)*r*.62,v=y+sin(a)*r*.46;
    lance(u,v,a,r*(.24+n()*.19),r*.2,j%3?tone(leaf,.24):tip,dusk,.52)
   }
   if(fin&&fruit)for(let j=0;j<6;j++){
    let a=T*n(),h=n()*r*.8,u=x+cos(a)*h,v=y+sin(a)*h;
    for(let q=0;q<3;q++){const X=u+3*cos(T*q/3),Y=v+3*sin(T*q/3);dot(X,Y,1.82,'#db5444','#531c22',.75);dot(X-.48,Y-.77,.66,'#ffe78b')}
   }return
  }
  if(k==='reeds'){
   for(let j=0;j<r*.73;j++){
    const u=x+(n()-.5)*r*1.45,v=y+(n()-.32)*r*1.14,h=r*(.42+n()*.58);
    for(let l=0;l<3;l++)lance(u,v,-1.85+l*.5,h*.91,2.1,l===1?tip:leaf,ink,.32);
    if(fin&&j%3){line('#c8ab64',1.2,u,v,u+h*.23,v-h);oval(u+h*.23,v-h,1.52,h*.21,'#874e2c',ink,.68,.21)}
   }return
  }
  if(k==='fern'){
   const a=T*n();
   for(let j=0;j<9;j++)at(x,y,a+T*j/9+n()*.24,()=>{
    const h=r*(.44+n()*.63),col=j%2?mix(leaf,tip,.62):leaf;
    if(!fin){lance(0,0,0,h,h*.28,col,dusk,.9);return}
    for(let l=0;l<7;l++){
     const t=l/7,L=h*(.1+.22*sin(PI*t));
     for(const s of [-1,1])lance(h*t,h*t*t*.22,s*.94+.25,L,h*.079,s===1?col:tone(col,.17),dusk,.41)
    }
    line(tip,.88,0,0,h*.52,h*.056,h,h*.22)
   });return
  }
  if(k==='vines'){
   for(let j=0;j<6;j++)at(x,y,j*1.77,()=>{
    let u=0,v=0;
    for(let i=0;i<9;i++){
     const a=i*.67+j,p=r*.104*i,q=sin(a)*r*.29;
     limb(u,v,p,q,1.82,1.35,'#5a8134');if(fin)lance(p,q,a,r*.24,2.31,tip,dusk,.68);u=p;v=q
    }
   });return
  }
  if(k==='grass'||k==='flowers'){
   const f=k==='flowers',s=heath?'#db9eb8':n()<.41?petal:n()<.42?'#f5b634':'#d47c60';
   for(let j=0;j<r*(f?.67:.53);j++){
    const a=T*n(),h=Math.sqrt(n())*.96*r,u=x+h*cos(a),v=y+h*sin(a);
    const l=(.15+n()*.21)*min(42,r);
    const sway=.145*sin(clock*2.6+u*.021+v*.013)+.05*sin(clock*4.4-v*.04);
    alpha(f?.99:.82,()=>tuft(u,v,l,n,!f,sway));
    if(f)petalDot(u,v-l*.63,n()*1.87+1.49,j%3?s:'#fff0b7',n);
    else if(fin&&n()<.34)lance(u,v,-1.17,l*1.32,1.2,tip)
   }return
  }
  if(k==='lantern_bloom'){
   for(let j=0;j<7;j++){
    const a=-.28+j*T/7;
    lance(x,y,a,r*1.17,r*.6,j%2?leaf:'#728d38',ink,1.23);
    line('#c2cc69',.6,x,y,x+r*.97*cos(a),y+r*.97*sin(a));
   }
   wash(x,y,r,r,'#ecff58be');
   for(let j=0;j<5;j++){
    const a=j*T/5;
    lance(x,y,a,r*.59,r*.28,'#c9ea46','#4b641d',.65);
    dot(x+cos(a)*r*.31,y+sin(a)*r*.31,r*.094,'#fff7bf')
   }
   dot(x,y,r*.16,'#fffcc4');return
  }
  const glowing=k==='glow_cap',bundle=k==='puffcap_cluster';
  const col=glowing?'#93c958':bundle?'#c38151':'#cd4c2b';
  if(glowing)wash(x,y,2*r,2*r,col+'90');
  const caps=[];
  for(let j=0;j<(bundle?8:3);j++){
   const t=T*j/(bundle?8:3),u=x+.63*r*cos(t),v=y+.52*r*sin(t),h=r*(.32+n()*(bundle?.17:.42));
   caps.push({u,v,h})
  }
  if(bundle)caps.push({u:x,v:y,h:r*.52});
  for(const {u,v,h} of caps.sort((a,b)=>a.v-b.v)){
   oval(u+1,v+h*.49,h,h*.58,shadow);
   limb(u,v+h*.74,u-h*.16,v-h*.3,h*.27,h*.24,'#e3cc98');
   oval(u,v-h*.21,h,h*.66,tone(col,-.47),ink,.68);
   for(let l=-3;l<=3;l++)line('#fff4b3',.42,u+l*h*.2,v-.2*h,u+l*h*.26,v+.24*h-.034*l*l*h);
   oval(u-h*.076,v-h*.45,h*.99,h*.74,col,ink,.65);
   if(fin){
    oval(u-h*.22,v-h*.59,h*.64,h*.43,tone(col,.24));
    if(bundle)oval(u-h*.17,v-h*.67,h*.19,h*.16,tone(col,-.58),tone(col,.56),.42);
    else for(let i=0;i<7;i++)dot(u+cos(i*1.31)*h*(.3+n()*.48),v-h*.45+sin(i*1.31)*h*.45,h*(.06+n()*.09),'#fff6c0');
    if(glowing)wash(u,v-h*.5,h*1.34,h*.96,'#c3ff73ad')
   }
  }
 }

 function crystal(d,n){
  const {kind:k,pos:{x,y},radius:r}=d;
  const size=k==='ice_spike'?1.17:.94;facet(x,y,r*.53,n,'#65899c');
  for(let j=0;j<(k==='ice_spike'?3:8);j++){
   const a=j*2.4,u=x+cos(a)*r*.41,v=y+sin(a)*r*.37,h=r*size*(.47+n()*.64),s=h*(k==='ice_spike'?.34:.19);
   at(u,v,cos(a)*(k==='ice_spike'?.53:1.46),()=>{
    shape([-s,0,-.65*s,-h*.71,0,-h,s*.87,-.48*h,s*.91,0,0,s*.44],'#89b6d0','#365672',1.3);
    shape([-s,0,-.65*s,-h*.71,0,-h,0,s*.44],'#def5fb');
    shape([0,s*.42,0,-h,s*.51,-h*.34],'#77a9bc');
    if(fin){
     shape([-s*.82,-h*.29,-s*.73,-h*.48,s*.51,-h*.61,s*.69,-h*.47],'#fff9');
     line('#fff',1.6,-s,-1,-.65*s,-h*.71,0,-h);line('#f2ffff',.8,0,-h,0,0);line('#4091b7',1,-s,0,0,-s*.65,s*.63,-s*.7)}
   })
  }
 }
 function under(b,ds,detailOnly=false){
  if(!detailOnly)floorArt(b);
  for(const d of ds){
   const {pos:{x,y},kind:k,radius:r}=d;
   if(k==='grass'||k==='flowers'||k==='fern')wash(x,y,r*1.6,r*1.4,leaf+'70');
   if(upper.has(k))wash(x,y,r*2.58,r*2.58,ink+'99');
   if(k==='rock'||k==='cliff'||k==='scree'||k==='cairn')wash(x,y,r*1.9,r*1.8,bank+'88');
  }
  for(const k of ['mud','snowdrift','swamp','bog','water','ice','road','chasm'])flows(b,ds.filter(d=>d.kind===k),k)
 }
 function bottom(ds){
  if(fin)ds=Craft.atelier(c,id,{shape,path,finish,line,oval,dot,at,wash,flake,alpha,lance,limb},low,mid,lit,stone).paint(ds);
  for(const d of ds){
   const {kind:k,pos:{x,y},radius:r}=d;
   if(fin&&Tides.kinds.has(k))continue;
   if(wetSet.has(k)||/grass|flower|fern|scree/.test(k))continue;
   const t=upper.has(k)?1.08:k==='rock_spire'?1.12:.82;
   if(fin)wash(x+r*.48*t,y+r*.62*t,r*t*1.35,r*t*1.61,ink+'9b',-.62);
   if(!k.includes('log')&&k!=='boulder_rubble'&&k!=='reeds'&&k!=='ice_spike')oval(x+.16*r*t,y+.27*r*t,r*t*.73,r*t*.68,ink+'2e',null,0,-.6)
  }
  for(const d of ds){
   const {kind:k,pos:{x,y},radius:r}=d,n=rand(seed(x,y));
   if(wetSet.has(k))continue;
   if(fin&&k==='standing_stone')Sight.paint(c,d,null,'base',alpine);
   else if(fin&&Tides.kinds.has(k))Tides.draw(c,id,d,ds,forms,D);
   else if(k==='ice_spike'||k==='icicle_cluster')crystal(d,n);
   else if(k==='peat_mound'){for(let i=0;i<3;i++){
    const h=r*(1-.24*i),u=x+r*(n()-.6)*.61,v=y-i*r*.18;
    flake(u,v+r*.08,h*1.37,h*.76,'#452f22',n,-.18);
    flake(u,v-r*.11,h*1.32,h*.68,i?'#87633c':'#765236',n,-.16);
    if(fin)for(let l=0;l<12;l++)flake(u+(n()-.5)*h*1.45,v-r*.3+n()*r*.42,r*.18,r*.089,'#38251983',n,-.16)
   }
   for(let j=0;j<7;j++)tuft(x+(n()-.5)*r*1.52,y+(n()-.68)*r,r*.31,n);
   line('#402b1e',2,x-r*.61,y+r*.22,x-r*.15,y+.14*r,x+.33*r,y+.24*r,x+.76*r,y+r*.08)}
   else if(/rock|cliff|rubble|scree|cairn|stone/.test(k))stones(d,n);
   else if(upper.has(k)||/log|stump|dead_tree/.test(k))timber(d,n);
   else wildHerb(d,n)
  }
 }
 function upperArt(ds,pos){
  for(const d of ds){
   if(fin&&d.kind==='standing_stone'){
    Sight.screen(c,d,pos,q=>Sight.paint(q,d,null,'face',alpine));continue
   }
   if(!upper.has(d.kind))continue;
   const {kind:k,pos:{x,y},radius:r}=d,n=rand(seed(x,y)+327);
   const near=pos&&hypot(x-pos.x,y-pos.y)<r*1.32+16;
   if(fin&&near){Sight.screen(c,d,pos,q=>atelier(q,id,phase,forms,D,palette).upperArt([d]));continue}
   alpha(near?.23:1,()=>{
    if(k==='conifer')spruce(d,n);
    else if(k==='thicket'||k==='briarwood')bramble(d,n);
    else broad(d,n)
   })
  }
 }
 return {under,bottom,upperArt,paint:{shape,path,finish,oval,line,dot,at,alpha,wash,flake,lance,tuft,petalDot,puff,limb,facet,ring,timber,flows}}
}
return {atelier,kinds,upper,zones,rand,seed,noise,mix,tone,clamp,blend,smooth}
})();
