import { scatter as worldScatter, grain } from './scatter.js';
import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Sun } from './sun.js';
import { Under } from './under.js';
import { Garden } from './garden.js';
import { Craft } from './craft.js';
import { Joinery } from './joinery.js';
import * as CragArt from '../emberCrag';
// Heights & Hot Springs. The same relief lighting runs from glacial slate
// through the burnt country to the pale mineral terraces.
export const Heights=(()=>{
const {sin,cos,atan2,hypot,sqrt,floor,abs,max,min,round,PI}=Math,T=2*PI;
const {rand,seed,noise,tone,mix,clamp}=Wild;
const palettes={
 "overpass": "514e48 969077 c9bd90 a17749 2a3637 355542 92ac53 817870 df9942",
 "stonecrown": "534738 918050 d1af6b 9e6839 352f26 3b5d39 9baf50 827466 fca849",
 "pinnacle": "595155 93836f dec691 a58055 262c3b 345440 97ad53 807671 f4c856",
 "snowcrown": "718eac b8d1d9 f7f4e2 776f66 283e57 275356 94c6aa 7188a0 ff9c31",
 "frostmaw_hollow": "244467 5488a4 a8d4da 627689 1b2b45 2f5d5e 629e90 56778d f8ebc1",
 "drake_roost": "5b4842 a3784e d6ac77 8f5136 3a2733 5a653a b19643 956345 fdb642",
 "wyrmfields": "352937 584751 97725c 874a37 241929 5a653a b19643 5c4f5b ff8422",
 "kilnhoard": "392225 754034 a8633c 883f30 271d2f 5a653a b19643 77493e ff8422",
 "char_reach": "272632 504245 865636 88462d 271d2f 459757 c1ce5a 5e4d46 ff6929",
 "sinter_terraces": "957b5b c6ae7d f5e3b4 a1714b 39474b 51784c b9c366 a68c69 ff9e36",
 "sulphur_pools": "77613d b69645 e7d780 b77836 47442c 67733c bbc65f a38455 fff261",
 "steam_galleries": "393643 756966 a9906f 806041 282437 476754 94ac64 907660 e8c77b",
 "geyser_fields": "676b53 a7a077 e7d49f 927444 334744 4f7144 a4c264 897969 f7b53d",
 "great_geyser": "546165 9c9781 e8d7ac 936542 293f46 536d48 bcb15e a59076 fbcf53"
};
const set=k=>new Set(k.split(' '));
const kinds=set('rock rock_spire scree conifer cave_entrance standing_stone grass chasm cairn track_groove howdah_wreck gallows sarsen_bumper culvert_stair spelunker_pack haven_stone meditation_cairn stormglass_shard charged_crystal storm_glass fulgurite static_bloom hearth_crystal snowdrift ice ice_spike icicle_cluster dead_tree bone bone_pile rubble obsidian cinder lava ember_vent kiln_urn clay_pots ashfield regrowth_flush fireweed ember_fissure stump prism_pool sinter_shelf sinter_cone sinter_overhang sulphur_pool sulphur_crust mudpot steam_pocket flowstone rimstone_pool water reeds scald_pock beat_vent');
const terrain=set('water ice snowdrift storm_glass chasm track_groove ashfield regrowth_flush cinder lava ember_fissure steam_pocket prism_pool sulphur_pool mudpot sulphur_crust rimstone_pool scald_pock sinter_shelf');
const canopy=set('standing_stone conifer dead_tree');
const worn=set('bone_pile spelunker_pack ice_spike icicle_cluster sarsen_bumper clay_pots obsidian rubble ember_vent flowstone');
const lightning=set('charged_crystal fulgurite static_bloom cave_entrance');
const wood=set('standing_stone rock rock_spire scree conifer dead_tree grass stump reeds meditation_cairn cairn');
const warm=set('sinter_terraces geyser_fields great_geyser sulphur_pools steam_galleries');
function atelier(c,id,phase,forms,D){
 const fin=phase===3,ice=id==='snowcrown'||id==='frostmaw_hollow',den=id==='frostmaw_hollow',dry=id==='stonecrown',hot=id==='wyrmfields'||id==='kilnhoard',scald=warm.has(id),burn=id==='char_reach';
 const [low,mid,lit,earth,dusk,leaf,tip,stone,spark]=palettes[id].split(' ').map(f=>'#'+f);
 const ink=ice?'#1a344c':scald?'#403732':hot||burn?'#241a26':'#2b2427',dark=ink+'a8';
 const base=Wild.atelier(c,ice?'taiga':dry?'downs':'highland',phase,forms,D,palettes[id]);
 const sun=Sun.atelier(c,'tableland',phase,forms,D);
 const deep=Under.atelier(c,hot?'magma_gallery':ice?'rime_gallery':'cavern',phase,forms,D);
 const {shape,at,path,oval,wash,dot,lance,limb,line,facet,flake,alpha,finish,flows}=base.paint;
 const arc=(x,y,u,v,X,Y,f,l)=>{c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,X,Y);finish(null,f,l)};
 function grad(x,y,h,a,b,dx=0){const g=c.createLinearGradient(x,y,x+dx,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
 function rim(x,y,r,h,f,edge,n,stroke=1.2){
  const p=[];
  for(let i=0;i<17;i++){
   const t=i*T/17,R=.89+.12*n()+.057*cos(5*t+.14*x);
   p.push([x+R*r*cos(t),y+R*h*sin(t)])
  }
  path(p,f,edge,stroke);return p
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
   const X=x+i*step,Y=y+j*step;
   const a=noise(X/162,Y/126),u=noise(X/76,Y/62),v=noise(X/17,Y/15);
   const vein=Y+.27*X+54*(a-.5)+19*(u-.5),t=sin(vein*.066);
   let k=.53+.66*(a-.5)+.43*(u-.5)+.19*(v-.5)+.069*(grain(X,Y)-.5);
   if(!fin)k=.27+.42*a;
   else if(scald)k+=.093*t+.051*sin(vein*.20)+.09*(t>.92);
   else if(ice)k+=.098*cos(vein*.055)+.079*noise(X/93,vein/8);
   else if(hot||burn)k+=.14*abs(sin(vein*.057))-.081-.13*(v<.29);
   else k+=.083*t+.075*noise(X/55,vein/14);
   m.data.set(table[round(clamp(k)*255)],(j*W+i)*4)
  }
  g.putImageData(m,0,0);c.drawImage(canvas,x,y,step*W,step*H);
  if(!fin)return;
  if(id==='kilnhoard'){
   for(let j=floor(y/42)-1;j<=(y+h)/42;j++)for(let i=floor(x/70)-1;i<=(x+w)/70;i++){
    const X=i*70+35*(j&1),Y=j*42,n=rand(seed(i,j)+213);
    shape([X+3,Y,X+65,Y,X+69,Y+6,X+68,Y+39,X+4,Y+41,X,Y+33],n()<.28?'#441d187d':'#e9965621',dark,1.6);
    line('#f1b26688',1,X+2,Y+4,X+66,Y+2,X+66,Y+6);
    if(n()>.63)line(dark,1,X+16,Y+39,X+25,Y+24,X+19,Y+18,X+34,Y+8)
   }
  }
  for(const [U,V,n,j] of worldScatter(b,2600,72,7829)){
   const t=-.22+n()*.38;
   if(ice){
    at(U,V,t,()=>{
     if(den){
      line('#1e465c83',1.24,-42,-3,-6,-6,0,3,32,2,55,9);
      line('#bceffcaa',1.1,-42,-1,-6,-4,-1,5,31,4);
      line('#33637b',.68,-4,-5,11,-13,34,-16)
     }else for(let i=0;i<3;i++)arc(-47,4*i,-18,-9+5*i,18+n()*40,1+i*4,'#ffffff55',i===0?2:1)
    })
   }else if(hot||burn){
    for(let l=0;l<7;l++){
     const X=U+60*(n()-.5),Y=V+43*(n()-.5),r=2+n()**2*13;
     flake(X,Y,r,r*.68,ink+'85',n,t);line('#cca38360',.94,X-r,Y,X-r*.4,Y-r*.5,X+.3*r,Y-r*.5)
    }
   }else if(scald){
    const L=n()*26+14;
    if(n()>.58)for(let k=0;k<3;k++)arc(U-L,V+k*3,U,V-L*.6+k*3,U+L,V-6+k*3,k===0?'#fff6c874':'#774c333f',1.1)
   }else{
    wash(U,V,62,26,dry?'#6c873567':'#4f433948',t);
    for(let i=0;i<12;i++){
     const X=U+(n()-.5)*91,Y=V+(n()-.5)*39,r=n()**2*6+1;
     flake(X,Y,r*1.34,r*.72,n()>.4?stone+'c9':dark,n,t);
     line(lit+'a5',.85,X-r,Y,X-r*.26,Y-r*.56,X+.7*r,Y-r*.49)
    }
    if(dry||id==='pinnacle')for(let l=0;l<6;l++)lance(U+n()*24,V+n()*9,-.38-n()*.45,6+n()*12,2.7,l%2?leaf:tip,ink,.37)
   }
  }
  for(const [X,Y,n,j] of worldScatter(b,95,9,314)){
   const R=n()**3*3+.5;
   flake(X,Y,1.48*R,R*.68,j%2?lit+'9c':dusk+'5d',n,-.33)
  }
 }
 // Springs share one signed edge distance across overlapping stamps. All
 // the mineral rings follow that edge, including the shallow outflow.
 function pool(b,list,k){
  if(!list.length)return;
  const prism=k==='prism_pool',mud=k==='mudpot';
  const palette=prism?['#805438','#d88c4a','#fff1be','#f4c05a','#94d6a0','#48cbbb','#1ea7b4','#146583','#204868']:mud?['#694739','#b88e67','#d8ad77','#8e6349','#664139','#805643','#9a6e50','#6a473d','#53332b']:['#78603a','#dba845','#fff0a1','#f9d946','#ddc534','#b5ba29','#969d2d','#697731','#475332'];
  const colors=palette.map(hex=>{let a=parseInt(hex.slice(1),16);return [a>>16,a>>8&255,a&255]});
  const s=fin?1:2,W=Math.ceil(b.w/s),H=Math.ceil(b.h/s);
  const q=document.createElement('canvas');q.width=W;q.height=H;
  const g=q.getContext('2d'),m=g.createImageData(W,H),dist=new Float32Array(W*H);
  dist.fill(2);
  for(const d of list){
   const r=d.radius,x=(d.pos.x-b.x)/s,y=(d.pos.y-b.y)/s,R=r/s,V=R*1.33;
   for(let j=max(0,floor(y-V));j<min(H,y+V);j++)for(let i=max(0,floor(x-V));i<min(W,x+V);i++){
    const l=i+W*j,t=sqrt((i-x)**2+(j-y)**2)/R,h=max(.44-abs(dist[l]-t),0);
    dist[l]=min(t,dist[l])-h*h/1.76
   }
  }
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const ix=j*W+i;if(dist[ix]>1.31)continue;
   const X=b.x+i*s,Y=b.y+j*s,a=noise(X/22,Y/23),v=noise(X/6,Y/5),t=dist[ix]+(a-.5)*.224+(v-.5)*.05;
   if(t>1.2)continue;
   const level=fin?t>1.156?0:t>1.089?1:t>1.014?2:t>.943?3:t>.85?4:t>.735?5:t>.577?6:t>.32?7:8:t>.95?2:t>.8?5:7;
   const sparkle=fin?sin(Y*.43+sin(X*.09)+a*11):0;
   const lit=(v-.5)*22+(a-.5)*16+(sparkle>.92&&t<.92?32:0)+(t>1&&t<1.08?19:0);
   const f=colors[level],index=4*ix;
   const ripple=fin&&level>=5&&level<8?clamp((t-[0,0,0,0,0,.85,.735,.577][level])*-4.9):0;
   for(let p=0;p<3;p++)m.data[index+p]=f[p]+lit+(colors[min(8,level+1)][p]-f[p])*ripple;
   m.data[index+3]=255*clamp((1.2-t)/.097)
  }
  g.putImageData(m,0,0);c.drawImage(q,b.x,b.y,W*s,H*s);
  if(fin)for(const d of list){
   const {x,y}=d.pos,r=d.radius,n=rand(seed(x,y));
   if(mud){
    for(let j=0;j<5;j++){
     const X=x+r*(n()-.5),Y=y+r*(n()-.5),L=r*(.076+.133*n());
     oval(X,Y,L,L*.89,grad(X,Y-L,L*2,'#e2b084','#895032'),'#4d2b21',1.13);
     dot(X-.26*L,Y-.42*L,.22*L,'#fff5c7')
    }
   }else{
    const f=prism?'#c5fcfaac':'#fffb94a4';
    for(let j=0;j<8;j++){const t=n()*T,L=n()*.6*r;dot(x+L*cos(t),y+L*sin(t),.52+n()*1.25,f)}
    arc(x-r*.35,y+r*.01,x-r*.26,y+r*.2,x+r*.14,y+r*.09,f,1.2);
    arc(x-r*.28,y-r*.04,x,y-r*.15,x+r*.26,y-r*.04,f,.72)
   }
  }
 }
 function shelf(x,y,r,n,kind){
  const over=kind==='sinter_overhang',cone=kind==='sinter_cone',bore=kind==='beat_vent';
  const steps=fin?(cone?8:over?6:bore?3:4):2,Y=cone?.183:over?.147:.064;
  if(fin&&over)oval(x+4,y+3,r*.93,r*.69,'#473328',ink,2);
  wash(x+r*.28,y+r*.38,r*1.66,r*1.26,'#4b321da1');
  const edges=Array.from({length:23},(_,i)=>1+.098*cos(i*1.33)+n()*.143);
  for(let i=0;i<steps;i++){
   const h=i/(steps-1);
   const L=r*(fin&&over?.71+.38*h**4:1-(cone?sqrt(h):h)*(cone?.65:bore?.23:.52));
   const U=x+(bore?0:(over?.13:-.14)*h*r),V=y-r*Y*(bore?i-steps+1:i);
   const p=edges.map((t,j)=>{
    const A=j*T/23,R=L*t*(fin?1+.058*sin(i*1.37+j*1.9)+.05*sin(A*3+h*4):1);
    return [U+R*cos(A),V+R*sin(A)*.73]
   });
   const deep=over?.24:cone?.22:.14;
   path(p.map(([u,v])=>[u,v+r*deep]),fin?grad(U-L,V,r*.42,over&&i<5?'#92663c':'#d29a55',over&&i<5?'#3b2b2a':'#8c502e',L*2):'#966342','#644234',1.34);
   path(p,i===steps-1?grad(U-L,V-L,L*2,'#fff3cf','#dda361',L*.7):i%2?'#ddac67':'#edd198','#774d2e',.96);
   if(fin&&over&&i===steps-1){
    for(let j=0;j<12;j++){
     const [u,v]=p[j],l=r*n()*.37;
     shape([u-3,v-2,u+1,v+l,u+4,v-3],'#f2d797','#86552a',.8)
    }
   }
   if(fin){
    for(let j=0;j<11;j++)if(j%3!==1)line('#ffefc2',1.5,...p[j],...p[j+1]);
    for(let j=0;j<7;j++){
     const [u,v]=p[floor(n()*11)];
     line('#6c412ccc',.76,u,v+2,u,v+r*deep*.86)
    }
   }
   if(i===steps-1){
    if(cone||bore){
     oval(U,V,L*.75,L*.45,'#206770',ink,1.5);
     oval(U,V+1,L*.55,L*.32,'#143d4b','#66d1c6',1.63);
     arc(U-L*.45,V,U,V+L*.29,U+L*.31,V,'#c1fff6',1);
     if(cone&&fin)steam(U,V,r*.79,n)
    }else{
     if(fin){
      for(let j=0;j<3;j++){
       const points=p.map(([u,v])=>[U+(u-U)*(.78-.17*j),V+(v-V)*(.73-.18*j)]);
       path(points,j===2?'#c48c4894':null,'#a8693683',.86);
       line('#fff1b7',1.43,...points.slice(3,11).flat())
      }
      for(let j=0;j<17;j++){
       const A=n()*T,u=U+.72*L*cos(A),v=V+.5*L*sin(A);
       dot(u,v,.6+n()**2*1.28,'#ab713c');dot(u-.6,v-.63,.81,'#fff9df')
      }
      line('#7a492d',1,...p[3],U+L*.31,V+L*.4,U+L*.23,V+L*.17,U-L*.04,V+.08*L)
     }
    }
   }
  }
 }
 function steam(x,y,r,n){
  for(let i=0;i<7;i++){
   const j=i/7,U=x+r*.27*sin(j*6),V=y-j*r*1.47;
   wash(U,V,r*(.55+j*.71),r*.66,'#e4fff6a1')
  }
  for(let i=0;i<4;i++){
   const X=x+(i-1.5)*r*.32,Y=y-r*(1.26+n()*.46);
   c.beginPath();c.moveTo(X,y);c.bezierCurveTo(X+r*.66,y-.36*r,X-.68*r,Y+.33*r,X,Y);
   finish(null,grad(X,Y,y-Y,'#fbfff300','#fffdeaaf'),max(.9,r*.049))
  }
 }
 function scatter(k,x,y,r,n,a){
  const green=k==='regrowth_flush',fire=k==='fireweed',crust=k==='sulphur_crust';
  if(crust||green||k==='ashfield'||fire){
   wash(x,y,r*1.38,r*1.28,green?'#5e963bda':crust?'#efd052ed':fire?'#4e7426c5':'#151725ee');
   for(let i=0;i<(fin?60:20);i++){
    const t=n()*T,L=r*sqrt(n()),X=x+L*cos(t),Y=y+L*sin(t),R=r*(.02+n()*.118);
    if(green||fire)lance(X,Y,t*.44-2.42,R*2.43,R*.96,i%2?tip:leaf,ink,.44);
    else{
     flake(X,Y,R*1.7,R,crust?(i%2?'#fbe15b':'#b88621'):(i%2?'#a5948c':'#534d53'),n,.1);
     if(fin)line(crust?'#fff6a4':'#bebfa399',.79,X-R,Y,X,Y-R*.74,X+R,Y-R*.72)
    }
   }
   if(fire)for(let j=0;j<11;j++){
    const X=x+(n()-.5)*1.55*r,Y=y+(n()-.5)*1.29*r;
    line('#40412b',1.5,X,Y,X+3,Y-r*.53);
    for(let i=0;i<5;i++){
     const s=i%2?-1:1,V=Y-r*(.32+.11*i);
     lance(X+2,V,s*.86-1.49,r*(.31-i*.032),.145*r,i>2?'#ffc252':'#ff4e36','#692636',.78)
    }
   }
  }else if(k==='ember_fissure'){
   at(x,y,a,()=>{
    const p=[],w=[];
    for(let j=0;j<=15;j++){
     const u=j/15;
     p.push([(u*2-1)*r,(sin(u*T)*.116+sin(u*5*PI)*.052+(n()-.5)*.093)*r]);
     w.push((.005+sin(u*PI)*(.049+n()*.116))*r)
    }
    wash(0,0,r*1.42,r*.64,'#fc4627bd');
    for(const s of [-1,1])for(let j=2;j<14;j+=2+floor(n()*3)){
     const [X,V]=p[j],L=(.16+n()*.33)*r;
     const tip=[X+(n()-.55)*L,V+s*L];
     const mid=[X+(n()-.5)*.6*L,V+s*.46*L];
     line(ink,L*.13,X,V,...mid,...tip);
     line('#e06028',L*.057,X,V,...mid);
     line(ink,.95,...mid,mid[0]-L*.41,mid[1]+.3*L*s);
     for(let v=0;v<7;v++)flake(X+r*(n()-.5)*.57,V+s*(.16+n()*.37)*r,n()*.09*r,.041*r,v%2?ink:'#834235',n,n()*PI)
    }
    for(const [m,f] of [[1.37,ink],[.89,'#a43321'],[.6,'#f86925'],[.2,'#ffe184']]){
     const edge=s=>p.map(([x,y],j)=>[x,y+m*w[j]*s]);
     path([...edge(1),...edge(-1).reverse()],f)
    }
    if(fin)for(const j of [4,8,12]){
     const [X,Y]=p[j];dot(X,Y,r*.021,'#fffbc2');wash(X,Y,r*.22,r*.17,'#ffb3269a')
    }
   })
  }else if(k==='steam_pocket'){
   for(let i=0;i<5;i++)oval(x+(n()-.5)*r,y+(n()-.5)*r,r*.21,r*.15,'#545249','#e5d1a0',1.6);
   steam(x,y,r,n)
  }else if(k==='scald_pock'){
   rim(x,y,r,r*.78,'#645e4a',ink,n);
   rim(x,y,.88*r,r*.65,'#acb496',null,n);rim(x,y,.68*r,r*.54,'#285057',null,n);
   oval(x,y,.34*r,.23*r,'#85d5d7');wash(x,y,r*.99,r,'#70d5d5a8');
   for(let i=0;i<12;i++)dot(x+r*1.14*sin(i),y+r*cos(i),1+2*n(),'#ae9b64')
  }
 }
 // Gameplay tracks are ordered samples of a hazard path. Follow each
 // connected run on both bends and straight segments.
 function tracks(ds){
  const runs=[];
  for(const d of ds){
   let run=runs.at(-1),q=run?.at(-1);
   if(!q||hypot(d.pos.x-q.pos.x,d.pos.y-q.pos.y)>1.35*(d.radius+q.radius))runs.push(run=[]);
   run.push(d)
  }
  c.save();c.lineCap=c.lineJoin='round';
  for(const run of runs){
   const r=run[0].radius;
   let ps=run.map(t=>[t.pos.x,t.pos.y]);
   if(ps.length===1){
    const d=run[0],a=d.rot||0;
    ps=[-1,1].map(s=>[d.pos.x+s*r*cos(a),d.pos.y+s*r*sin(a)])
   }
   if(fin&&!Patina.archived){
    Patina.mark('ruts');
    const n=rand(seed(...ps[0]));
    for(let j=1;j<ps.length;j++){
     const [x,y]=ps[j-1],[X,Y]=ps[j],length=hypot(X-x,Y-y),a=atan2(Y-y,X-x);
     at(x,y,a,()=>{
      for(let i=0;i<length;i+=2.3){
       const edge=Math.min(1,(i+(j>1?r:0))/r+.13,(length-i+(j<ps.length-1?r:0))/r+.13);
       wash(i,0,r*.54,r*(.56+n()*.61)*edge,ice?'#708da537':'#7353363c');
       for(const s of [-1,1])flake(i,s*r*(.25+n()*.52),n()*5+1,n()*2+.5,n()>.5?ink+'3b':'#ffd9966b',n,n()*.5)
      }
     })
    }
   }else line(ice?'#45769b4f':'#442c2371',r*1.73,...ps.flat());
   if(!fin||Patina.archived)line(ice?'#b9d6e186':'#8a755e87',r*1.51,...ps.flat());
   for(let side of [-1,1]){
    const edge=ps.map(([X,Y],j)=>{
     const [ax,ay]=ps[max(j-1,0)],[bx,by]=ps[min(ps.length-1,j+1)],t=atan2(by-ay,bx-ax);
     return [X-r*.42*side*sin(t),Y+r*.42*side*cos(t)]
    });
    if(fin&&!Patina.archived){
     // Trampled verges, interrupted twin ruts and fading ends.
     for(let j=1;j<edge.length;j++){
      const [x,y]=edge[j-1],[u,v]=edge[j],n=rand(seed(x,y)),step=1/Math.max(5,Math.ceil(hypot(u-x,v-y)/6));
      for(let t=0;t<.999;t+=step){
       const a=Math.min(1,t+step+.006),X=x+(u-x)*t,Y=y+(v-y)*t+sin(17*t)*.8;
       const fade=Math.min(1,(j===1?t+.07:1)*4,(j===edge.length-1?1-t:1)*4);
       const R=r*fade;
       line(ink+'47',Math.max(.3,R*.23),X,Y,x+(u-x)*a,y+(v-y)*a+sin(17*a)*.8);
       if(n()>.18)line(ink+'ad',Math.max(.24,R*.064),X,Y,x+(u-x)*a,y+(v-y)*a+sin(17*a)*.8);
       if(n()>.24)line(lit+'ae',Math.max(.3,R*.053),X,Y+2,x+(u-x)*a,y+(v-y)*a+2)
      }
     }
    }else{
    for(let [f,w] of [[ink+'64',.21],[ink+'c8',.061]])line(f,max(.77,w*r),...edge.flat());
    line(lit+'cf',max(.72,r*.05),...edge.map(([x,y])=>[x,y+2]).flat());
    }
    if(fin)for(let j=1;j<edge.length;j++){
     const [x,y]=edge[j-1],[u,v]=edge[j],n=rand(seed(x,y));
     for(let k=0;k<48;k++){
      const a=n(),X=x+a*(u-x),Y=y+a*(v-y)+r*(n()-.5)*.49;
      flake(X,Y,n()*r*.074,1.22,k%2?ink+'80':lit+'99',n,n()-.5)
     }
    }
   }
  }
  c.restore()
 }
 function snag(d){
  const r=d.radius,n=rand(seed(d.pos.x,d.pos.y));
  at(d.pos.x,d.pos.y,n()*.99,()=>{
   const bark=burn?'#41282a':'#786255',edge=ice?'#b4d0d8':'#aa6741';
   wash(6,8,r*1.56,r*1.24,ink+'b7');
   c.scale(r/40,r/40);
   for(let j=0;j<7;j++){
    const a=j*T/7+n()*.38;
    limb(0,4,cos(a)*27,6+sin(a)*19,7,.84,bark)
   }
   limb(2,6,-4,-18,10,7,bark);
   for(let i=0;i<5;i++){
    const t=i*T/5+.32,x=cos(t)*19,y=-16+sin(t)*16;
    limb(-3,-12,x,y,4.4,2.7,bark);
    for(let j of [-1,1]){
     const a=t+.48*j,X=x+cos(a)*14,Y=y+sin(a)*15;
     limb(x,y,X,Y,2.32,1.44,bark);
     limb(X,Y,X+cos(t)*10,Y+sin(t)*10,1.4,.36,bark);
     if(i%2)limb(X,Y,X+cos(a+.56*j)*9,Y+sin(a+.56*j)*11,1,.21,bark);
     if(ice||n()>.53)line(edge,1.17,x,y-1,X,Y-1)
    }
   }
   oval(-4,-17,7,5,edge,ink,1.13);oval(-4,-17,4,3,ink);
   if(burn)line('#fb7723',.9,-4,-17,2,-8,-1,1)
  })
 }
 function relic(k,x,y,r,n,a){
  const timber='#895636',pale='#d3a466',metal='#605a54';
  const beam=(x,y,u,v,w=4,f=timber)=>limb(x,y,u,v,w,w*.95,f);
  wash(x+.26*r,y+.39*r,r*1.57,r*1.28,ink+'ad',-.58);
  at(x,y,0,()=>{
   c.scale(r/40,r/40);
   if(k==='hearth_crystal'||k==='stormglass_shard'){
    const fire=k==='hearth_crystal',deep=fire?'#a83422':'#54715f',bright=fire?'#ffc03b':'#d2f1b5';
    for(let j=0;j<8;j++)facet(24*cos(j*.785),17*sin(j*.785),9+6*n(),n,stone);
    if(fin)wash(0,-6,57,47,fire?'#ff823bcc':'#9af7a7a7');
    for(let j of [-1,1,0])at(j*10,5,j*(fire?.49:.67),()=>{
     const w=j?9:14,L=j?31:fire?51:59;
     shape([-w,0,-w,-.66*L,2,-L,w,-.69*L,w,0,0,7],deep,ink,1.7);
     shape([-w,-.66*L,2,-L,1,-.57*L,0,6,-w,0],bright);
     shape([1,-.57*L,2,-L,w,-.69*L],fire?'#ff8b2a':'#7fa180');
     if(fin){
      line('#fffbd1',1.44,-w+2,-3,-w+2,-.66*L,2,-L);
      line(fire?'#ffdf5b':'#e0edbf',.81,4,-4,2,-.55*L,w-1,-.68*L)
     }
    });
    if(fire){wash(0,-14,37,42,'#ff9f13b7');lance(-2,0,-1.48,35,11,'#fff1a6');for(let i=0;i<8;i++)dot(n()*46-23,-n()*53,n()+.55,'#fff1ad')}
    else if(fin)line('#f7ffcf',1.4,-38,-28,-22,-24,-24,-33,-7,-26,6,-32,13,-22,31,-34)
   }else if(k==='bone'){
    at(0,0,a-.74,()=>{
     beam(-27,0,27,0,5,'#c9b795');
     for(let j of [-1,1])for(let s of [-1,1])dot(28*j,5*s,6.8,'#dfd1b2',ink,1.4);
     line('#fff3ce',1.6,-24,-3,24,-3);line(dark,1,8,-4,12,-1,9,3);
     for(let s of [-1,1]){line('#eddfbe',4,s*19,0,s*29,0);line('#855f47',.91,s*24,3,s*19,0,s*22,-2)}
    })
   }else if(k==='gallows'){
    if(fin&&Joinery?.paint(c,k,0,{pos:{x,y}}))return;
    if(fin)Patina.foot(c,k,'yard',0,18,37);
    for(let s of [-1,1]){
     beam(s*26,26,s*26,-43);beam(s*26,-22,s*9,-42,2.4);
     beam(s*26,9,s*40,29,3);beam(s*26,10,s*14,30,3)
    }
    beam(-37,-43,37,-43,5);
    for(let i=0;i<4;i++)line(pale,1.4,i*2-3,-49,i*2-3,-39);
    line(ink,4,0,-38,0,-13);line(pale,1.8,0,-38,0,-13);
    oval(0,-4,6.5,11,null,ink,4);oval(0,-4,6.5,11,null,pale,2);
    for(let i=-2;i<2;i++)line(pale,1,-3,-14+i*2,3,-14+i*2)
   }else if(k==='culvert_stair'){
    rim(0,0,41,36,'#121f29',ink,n);
    for(let j=0;j<6;j++){
     const u=10+j*3,v=-18+j*9;
     shape([-u,v,u,v,u+2,v+8,-u-2,v+8],tone(stone,.116*j-.27),ink,1.2);
     line('#e2e7d8',1.1,-u,v+7,u,v+7)
    }
    for(let i=-4;i<=4;i++)at(35*sin(i*.508),-29*cos(i*.508),i*.508,()=>shape([-9,-6,9,-6,7,7,-7,7],'#879598',ink,1.65))
   }else if(k==='howdah_wreck'){
    for(let j=0;j<10;j++)flake((n()-.5)*82,(n()-.5)*60,n()*7+3,3,metal,n,n()*PI);
    at(0,0,-.42,()=>{
     for(let j=0;j<6;j++)beam(-27,-18+7*j,27-n()*13,-18+7*j,3.5,j%2?'#633d30':'#875631');
     for(let j of [-1,1]){beam(-26,j*21,22,j*21,4,metal);beam(-29,j*21,-36,j*32,3)}
     for(let j of [-20,10]){
      beam(j,-23,j,25,3.5,metal);
      for(let s of [-1,1])dot(j,s*20,1.9,pale,ink,.73)
     }
     arc(-17,23,2,49,26,21,ink,4);
     arc(-17,23,2,49,26,21,pale,2);
     shape([13,-16,28,-11,49,-19,38,-8,44,-6,21,2,12,0],'#983a31',ink,1.5);
     beam(-17,-38,7,8,3,'#58382c');beam(-16,-25,5,-31,2.5,pale)
    })
   }else if(k==='kiln_urn'){
    for(const [X,Y,S] of [[-19,-11,.84],[15,-16,.91],[0,14,1.04]])at(X,Y,0,()=>{
     c.scale(S,S);
     oval(1,5,19,18,'#582823',ink,2);
     oval(0,0,19,17,grad(-9,-13,26,'#de8c4b','#853c2d',18),ink,1.33);
     oval(0,-4,16,13,null,'#f6c369',1.34);
     oval(0,-9,13,10,'#44272a',ink,1.5);
     oval(0,-12,11,8,'#995736',ink,1.26);
     dot(0,-14,4,pale,ink,1.26);
     if(fin)for(let j=-2;j<3;j++)line('#492522',1.2,6*j-2,8-j*j,6*j,12-j*j,6*j+2,8-j*j)
    })
   }
  })
 }
 function under(b,ds,detailOnly=false){
  const caught=ds.filter(d=>['lava','cinder','rimstone_pool'].includes(d.kind));
  if(!detailOnly)floorArt(b);
  const of=k=>ds.filter(d=>d.kind===k);
  for(const k of ['snowdrift','ice','water','chasm'])flows(b,of(k),k);
  if(of('storm_glass').length)sun.bed(b,of('storm_glass'),'storm_glass');
  if(caught.length)deep.deposits(b,caught);
  tracks(of('track_groove'));
  for(const k of ['ashfield','sulphur_crust','regrowth_flush','sinter_shelf','ember_fissure','scald_pock'])for(const d of of(k)){
   const {pos:{x,y},radius:r}=d,n=rand(seed(x,y));
   if(fin&&k==='ember_fissure'&&CragArt){CragArt.emberCrag(c,x,y,r,d.rot||0,d.cragSeed);continue}
   if(k==='sinter_shelf')shelf(x,y,r,n,k);else scatter(k,x,y,r,n,d.rot||0)
  }
  for(const k of ['mudpot','prism_pool','sulphur_pool'])pool(b,of(k),k);
  for(const d of of('steam_pocket'))scatter(d.kind,d.pos.x,d.pos.y,d.radius,rand(seed(d.pos.x,d.pos.y)),0)
 }
 function bottom(ds,pos){
  if(fin)ds=Craft.atelier(c,id,base.paint,low,mid,lit,stone).paint(ds);
  base.bottom(ds.filter(d=>wood.has(d.kind)&&!(fin&&d.kind==='dead_tree')));
  if(fin)for(const d of ds)if(d.kind==='dead_tree')snag(d);
  deep.bottom(ds.filter(d=>worn.has(d.kind)),pos);
  sun.bottom(ds.filter(d=>lightning.has(d.kind)),pos);
  for(const d of ds){
   const {pos:{x,y},radius:r,kind:k}=d,n=rand(seed(x,y));
   if(terrain.has(k)||wood.has(k)||worn.has(k)||lightning.has(k))continue;
   if(k==='haven_stone')Garden.atelier(c,'tendersrows',phase,forms,D).bottom([d],pos);
   else if(k==='fireweed')scatter(k,x,y,r,n,d.rot||0);
   else if(k==='sinter_cone'||k==='sinter_overhang'||k==='beat_vent')shelf(x,y,r,n,k);
   else relic(k,x,y,r,n,d.rot||0)
  }
 }
 function upperArt(ds,pos){
  const trees=ds.filter(d=>wood.has(d.kind));
  base.upperArt(trees,pos);
  if(dry&&fin)for(const d of trees)if(d.kind==='conifer'){
   const {x,y}=d.pos,r=d.radius,n=rand(seed(x,y));
   if(pos&&hypot(x-pos.x,y-pos.y)<1.5*r)continue;
   // Exposed branches on the windward face and a lee-side fan of needles.
   for(let j=0;j<3;j++){
    const a=.45*(j-1),X=x+1.08*r*cos(a),Y=y+1.08*r*sin(a);
    limb(x+r*.32,y,X,Y,r*.066,.7,'#644531');
    for(let v=0;v<12;v++){
     const u=.38+.49*n();
     lance(x+u*(X-x),y+u*(Y-y),a+n()*2.83-1.41,n()*r*.38+r*.13,r*.12,v%3?leaf:'#75a045',ink,.57)
    }
   }
  }
 }
 return {under,bottom,upperArt}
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
return {atelier,kinds,terrain,canopy,palettes}
})();
