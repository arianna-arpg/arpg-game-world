import { scatter, grain } from './scatter.js';
import { Patina } from './patina.js';
import { Wild } from './wild.js';
import { Sun } from './sun.js';
import { Under } from './under.js';
import { Craft } from './craft.js';
import { Sight } from './sight.js';
import { Joinery } from './joinery.js';
// Garden & Gloam. The garden is seen at seed scale. The crofts return to human scale.
export const Garden=(()=>{
const {min,max,PI,sin,cos,atan2,floor,round,abs,hypot,sqrt}=Math,T=2*PI;
const {tone,mix,seed,rand,noise,clamp,smooth}=Wild;
const shades={
 "glimmervale": "28563e 54834c a2b858 92703e 153834 3b7e4b a7d94f 687968 ffe471",
 "gleamhollow": "353128 665634 a18642 8b683d 21312c 537044 bec859 6a6251 ffd568",
 "petalfields": "64833a 96ae47 d9cf64 b87c3e 234826 54903e c7de69 8c7d58 f08575",
 "stalkwood": "274834 48713a 96a747 754832 163c2c 427734 b0cf51 797953 af8beb",
 "tendersrows": "815030 b37b43 d8ad5c 955736 30432a 619942 c6c949 908058 fbb749",
 "mulchreach": "543423 875531 bd864a 915335 342f1d 816e2e d3ab46 816651 ff9037",
 "undergrowth": "343426 655431 9a8648 63391e 283923 6e8d44 e0d76b 796653 fff0aa",
 "rootways": "42291f 724932 97643f 623620 2d3921 5d8039 a2c45b 8f6344 eac872",
 "formicary": "492718 804627 b87632 844225 48281d 886432 e0ab3a 946342 ffc048",
 "hallowfield": "464733 777139 aa8b44 995731 202832 414735 bcb457 807258 f9982c",
 "spinney_hollow": "2f2933 504050 786450 64332b 232033 484036 8e8950 78676c e38d54",
 "hag_hollow": "303629 575b35 8c8a44 674d2d 252529 474c26 a7b95a 746552 d7ed63",
 "mournstead": "31333c 535152 81735a 76503e 20232a 454435 95864a 777679 ffb656",
 "gloam_manor": "382734 60403a 896140 682f26 36232e 635136 b58b52 7b655f febd62"
};
const crowns=new Set('bloom_stalk bellflower sun_disc wildgrass_blade giant_dandelion pale_blade'.split(' '));
const gardenFloor=new Set('petal_drift leaf_mulch mist_pool taproot_run feeder_root root_hair canopy_shaft'.split(' '));
const locals=new Set('lantern_bloom mist_pool hollow_bole glowworm_veil glow_cap briarwood bloom_stalk sun_disc bellflower wildgrass_blade petal_drift seed_pod bud_knot dew_bead beehive haven_stone rusted_trowel trellis_frame compost_heap leaf_mulch taproot_gate clay_pots giant_dandelion canopy_shaft pale_blade taproot_run feeder_root root_hair formic_mound formic_vent comb_wax egg_clutch brood_stair pumpkin_patch jack_o_lantern gourd_pile lantern_totem wicker_effigy scarecrow rail_fence hay_bale web drained_husk feeding_stake alembic herb_rack cauldron weathered_statue tombstone lone_crypt_door lantern_post candelabra manor_mirror standing_portrait dust_sheet'.split(' '));
const borrow=new Set('glow_cap toadstool glowworm_veil bone_pile web brazier strangler_root clay_pots burial_urn'.split(' '));
const terrain=new Set([...gardenFloor,'water','swamp','mud','bog','chasm','road']);
const kinds=new Set([...locals,...Wild.kinds,...borrow,'cave_entrance','pot_cluster']);
function atelier(c,id,phase,forms,D,walk,pos){
 const palette=shades[id],fin=phase===3,grove=id==='glimmervale',vale=grove||id==='gleamhollow',orchard=id==='petalfields'||id==='stalkwood',beds=id==='tendersrows',mould=id==='mulchreach',cave=id==='rootways'||id==='undergrowth',nest=id==='formicary',fall=id==='hallowfield',yard=id==='mournstead',manor=id==='gloam_manor';
 const [lo,mid,hi,earth,dusk,leaf,tip,rock,petal]=palette.split(' ').map(u=>'#'+u);
 const ink=vale||orchard?'#172f27':fall||yard||manor?'#211d2a':'#341e19',dark=ink+'9b',bark=fall?'#774a27':'#80502f',cord='#caa063',gold='#f8c366';
 const wood=Wild.atelier(c,grove?'heartwood':orchard?'forest':fall||yard?'gloamwood':'downs',phase,forms,D,palette);
 const depths=Under.atelier(c,vale?'depths':'cavern',phase,forms,D),coast=Sun.atelier(c,'tableland',phase,forms,D);
 const {wash,at,line,path,shape,oval,dot,flake,lance,alpha,limb,facet,finish,flows,tuft}=wood.paint;
 const rect=(x,y,w,h,f,s,l=1)=>shape([x,y,x+w,y,x+w,y+h,x,y+h],f,s,l);
 function grad(x,y,h,a,b,v=0){const g=c.createLinearGradient(x,y,x+v,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
 function arc(x,y,u,v,X,Y,f,l){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,X,Y);finish(null,f,l)}
 function gleam(x,y,r,f){if(fin)wash(x,y,r,r,f)}
 function polygon(x,y,r,h,m=6,angle=0){return Array.from({length:m},(_,j)=>[x+r*cos(j*T/m+angle),y+h*sin(j*T/m+angle)])}
 function sprig(x,y,a,L,B,f,n){
  at(x,y,a,()=>{
   lance(0,0,0,L,B,f,ink,.8);
   if(fin){
    shape([.05*L,0,.5*L,-B*.45,L,0,.54*L,-B*.22],tone(f,.41)+'9d');
    line(tone(f,-.37),.88,0,0,.9*L,0);
    for(let j=1;j<4;j++)for(const s of [-1,1])line(tone(f,.39)+'b8',.66,L*j*.18,0,L*(.16+j*.18),s*B*(.21+n()*.18))
   }
  })
 }
 function floorArt(b){
  const {x,y,w,h}=b,S=3,W=Math.ceil(w/S),H=Math.ceil(h/S),q=document.createElement('canvas');q.width=W;q.height=H;
  const u=q.getContext('2d'),m=u.createImageData(W,H),n=rand(seed(x,y)+758);
  const ramp=Array.from({length:221},(_,i)=>{const v=parseInt((i<110?mix(lo,mid,i/110):mix(mid,hi,i/110-1)).slice(1),16);return [v>>16,v>>8&255,v&255]});
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const X=x+i*S,Y=y+j*S,a=noise(X/162,Y/135),d=noise(X/58,Y/54),k=noise(X/19,Y/15);
   const groove=beds?cos(.142*X-.038*Y+.3*d)*.08:fall?.039*cos(.2*X-.04*Y+.43*k):cave?.085*sin(.042*Y+X*.036+a*9):0;
   const f=fin?.5+(a-.5)*.73+(d-.5)*.36+(k-.5)*.21+(grain(X,Y)-.5)*.092+groove:.28+.38*a;
   let off=(j*W+i)*4;m.data.set(ramp[clamp(round(f*220),0,220)],off);m.data[off+3]=255
  }
  u.putImageData(m,0,0);c.drawImage(q,x,y,W*S,H*S);
  if(!fin)return;
  if(manor){
   for(let j=floor(y/19)-1;j<=(y+h)/19;j++)for(let i=floor(x/105)-1;i<=(x+w)/105;i++){
    const n=rand(seed(i,j)+983),edge=t=>105*t+(j%2)*50+noise(t*11,j*9)*49-24,U=edge(i),V=19*j,len=edge(i+1)-U;
    rect(U,V,len,19,tone(mid,(n()-.5)*.3),ink,1.15);line('#d6916661',.9,U+1,V+1,U+len-1,V+1);
    for(let a=0;a<6;a++){let v=V+n()*16;arc(U+3,v,U+len*.45,v+n()*5,U+len-2,v,'#2715216a',.62)}
    for(let l of [3,len-3])dot(U+l,V+10,1.2,dark)
   }
   for(const [X,Y] of scatter(b,4200,92,202))wash(X,Y,82,47,'#17122168');
   // Cool bands of window light and dust between the warm lamp pools.
   for(let j=floor((x-y*.41-h*.41)/420)-1;j<=(x+w-y*.41)/420;j++){
    const X=420*j+y*.41;
    for(let start of [40,96]){
     const l=X+start;
     shape([l,y,l+49,y,l+h*.41+49,y+h,l+h*.41,y+h],'#b7bcd126');
     for(let i=0;i<h*.22;i++){
      const v=n()*h;
      dot(l+v*.41+n()*49,y+v,n()*.97,'#fffadd73')
     }
    }
   }
   return
  }
  if(yard)for(let j=floor(y/30)-1;j<=(y+h)/30;j++)for(let i=floor(x/43)-1;i<=(x+w)/43;i++){
   const X=43*i+j%2*21,Y=30*j,n=rand(seed(i,j)+321);
   if(noise(X*.011,Y*.012)<.55||n()<.16)continue;
   shape([X+5,Y+1,X+40,Y+2,X+42,Y+23,X+38,Y+28,X+3,Y+29,X+1,Y+6],tone(rock,-.19-n()*.26),dark,.85);line('#ccc4ae45',.9,X+3,Y+7,X+6,Y+2,X+36,Y+2)
  }
  if(id==='rootways'){heartwood(b,walk);return}
  if(nest)wax(b,[],false);
  // Centres and paint strokes must agree in both chunks along a shared edge.
  const span=nest?62:37;
  for(let j=floor((y-96)/span);j<=(y+h+96)/span;j++)for(let i=floor((x-96)/span);i<=(x+w+96)/span;i++){
   const n=rand(seed(i,j)+281),X=(i+n())*span,Y=(j+n())*span,L=n()*37+24;
   if(grove||orchard){
    wash(X,Y,L*1.45,L,n()<.5?leaf+'55':hi+'45');
    for(let i=0;i<9;i++)lance(X+L*(n()-.5),Y+L*(n()-.5),n()*T,2+8*n(),1+3*n(),n()<.68?dusk+'77':tip+'a2')
   }else if(beds||mould||cave||nest){
    let A=.58+n()*.53;for(let i=0;i<5;i++){
     const u=X+(n()-.5)*L,v=Y+(n()-.5)*L,r=n()*4+.8;
     flake(u,v,r*1.5,r,tone(earth,n()*.61-.38),n,A);line('#ffd78f6a',.79,u-r,v-1,u,v-r*.7)
    }
   }else{
    const autumn=fall||yard;
    if(autumn)for(let i=0;i<5;i++)flake(X+n()*26,Y+n()*20,2+n()*6,1.5+n()*2,n()>.5?'#dd8e30a2':'#823323ae',n,n()*PI);
    else wash(X,Y,L,L*.87,dusk+'35')
   }
  }
  for(let j=floor((y-16)/8);j<=(y+h+16)/8;j++)for(let i=floor((x-16)/8);i<=(x+w+16)/8;i++){
   const n=rand(seed(i,j)+1912),X=(i+n())*8,Y=(j+n())*8,m=1+3*n()**3;
   if(orchard||fall||grove)lance(X,Y,4.32+n()*.8,m*2.3,m*.71,n()>.47?tip+'b1':ink+'88');
   else flake(X,Y,m,m*.67,n()>.57?hi+'9e':dark,n,n()*PI)
  }
 }
 // The cache paints outside the camera and can be rebuilt in any order.
 // Locate the cambium from both banks of the actual walk grid. Sampling
 // local distance instead of the player also follows bends and forks.
 function heartwood(b,walk){
  const S=4,pad=46,W=Math.ceil(b.w/S)+2*pad,H=Math.ceil(b.h/S)+2*pad;
  const d=new Float32Array(W*H).fill(160);
  const X=i=>b.x+(i-pad)*S,Y=j=>b.y+(j-pad)*S;
  if(walk){
   for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(!walk.isWalkable(X(i),Y(j)))d[j*W+i]=0;
   for(const sign of [1,-1])for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const k=sign>0?j*W+i:(H-j-1)*W+W-i-1;
    d[k]=min(d[k],d[k-sign]+S,d[k-W*sign]+S,min(d[k-W*sign+1],d[k-W*sign-1])+S*1.414)
   }
  }
  const p=document.createElement('canvas');p.width=W;p.height=H;
  const g=p.getContext('2d'),m=g.createImageData(W,H);
  const ramp=Array.from({length:256},(_,j)=>parseInt(mix('#301a19','#ba7843',j/255).slice(1),16));
  for(let j=pad-2;j<H-pad+2;j++)for(let i=pad-2;i<W-pad+2;i++){
   const k=j*W+i,x=X(i),y=Y(j),u=d[k],s=noise(x/113,y/93);
   const bend=u*.68+20*s+8*noise(x/39,y/37)+.074*y+.026*x;
   const band=.10*sin(bend*.54)+.048*cos(bend*1.23)+.045*(grain(x,y)-.5);
   const inner=clamp(u/122);
   const color=ramp[round(clamp(.23+.56*inner+band+.29*(s-.5))*255)];
   m.data[k*4]=color>>16;m.data[k*4+1]=(color>>8)&255;m.data[k*4+2]=color&255;m.data[k*4+3]=231
  }
  g.putImageData(m,0,0);c.drawImage(p,X(0),Y(0),W*S,H*S);
  for(const [x,y,n] of scatter(b,1900,108,544)){
   const i=round((x-b.x)/S)+pad,j=round((y-b.y)/S)+pad,k=j*W+i;
   if(!d[k])continue;
   const a=atan2(d[k+3]-d[k-3],d[k-3*W]-d[k+3*W])+.29*(n()-.5);
   at(x,y,a,()=>{
    const l=22+n()*57;
    if(n()<.86){
     for(let h=0;h<4;h++)arc(-l,h*3,1,-14+h*4,l,h*4,h%2?'#f6bc7459':'#34181a86',.81+n()*1.14)
    }else{
     for(let j=4;j>0;j--){
      oval(0,0,13*j,3.7*j,null,'#451e19a3',1.55,.014*j);
      arc(-13*j,0,1,-7.4*j,13*j,0,'#f5b4679e',1.25)
     }
     oval(1,0,10,3.5,'#301718')
    }
   });
   if(d[k]<46&&n()<.33)roots({kind:'feeder_root',pos:{x,y},radius:32+n()*29,rot:a},n);
   else if(d[k]>68&&n()<.042){
    wash(x,y,69,40,'#391f1e9d');
    for(let j=0;j<34;j++){
     const a=n()*T,l=sqrt(n()),u=x+45*l*cos(a),v=y+24*l*sin(a),r=.8+n()*4;
     flake(u,v,r*1.5,r,j%3?'#633721':'#bc7843',n,a)
    }
   }
  }
 }
 // Only the lattice's solid collars protrude. Draw the rest as shallow
 // streaks in the same soil, with exposed stretches separated by leaf mould.
 function buried(x,y,r,a,n,hair=false){
  function branch(X,Y,t,L,R,depth){
   const bend=(n()-.5)*.47,phase=n()*T;
   const point=(u,h=0)=>{
    const q=sin(PI*u)*bend*L+sin(T*u)*.043*L+h;
    return [X+cos(t)*u*L-sin(t)*q,Y+sin(t)*u*L+cos(t)*q]
   };
   const center=[],rad=[];
   for(let i=0;i<=36;i++){
    const u=i/36;
    center.push(point(u));
    rad.push(R*max(.02,sin(PI*u))**.53*(.84+.13*cos(13*u+phase)))
   }
   const strip=(k,offset,f)=>{
    const p=sign=>center.map(([u,v],j)=>{
     const d=rad[j]*(k*sign+offset);
     return [u-sin(t)*d,v+cos(t)*d]
    });
    path(p(1).concat(p(-1).reverse()),f)
   };
   strip(1.14,0,'#432e1f52');strip(1,0,'#b9814285');
   strip(.41,-.3,'#edc27353');strip(.07,.47,'#48261581');
   if(!hair){
    for(let j=-2;j<=2;j++){
     let stripe=[];
     for(let i=0;i<37;i++){
      const u=i/36;
      stripe.push(...point(u,rad[i]*(j*.28+.15*sin(u*17+j))));
      if((i+abs(j))%12===0||i===36){
       if(stripe.length>=4)line(j%2?'#67391887':'#ebba705e',max(.55,R*.053),...stripe);
       stripe=[]
      }
     }
    }
    if(depth>0)for(const i of [8,15,23,27])branch(...center[i],t+(i%2?1:-1)*(.42+.43*n()),L*(.17+n()*.18),R*.39,depth-1);
    for(let j=0;j<(depth?6:3);j++){
     const u=(j+n())/(depth?6:3),[U,V]=point(u),z=R*(.76+n()*.93);
     wash(U,V,z*1.45,z*2.1,mid+'f5',t);
     if(R>4)for(let i=0;i<17;i++){
      const [A,B]=point(u+(n()-.5)*.14,(n()-.5)*z*2.64);
      flake(A,B,1+n()*4,1+n()*2,[lo,mid,hi,leaf][i%4]+'93',n,t+n());
      if(i%6===0)lance(A,B,t+n()*3,4+n()*7,2.7,i===6?'#bb9e48':'#7e8d38')
     }
    }
   }
  }
  if(hair)for(let i=0;i<11;i++)branch(x,y,a+i*.57,r*(.73+n()*.3),r*.025,0);
  else branch(x-r*cos(a),y-r*sin(a),a,r*2,r*.124,1)
 }
 function collar(d,n){
  // Match the 1.4 by .55 half extents and bearing of taproot_run.
  const {x,y}=d.pos,r=d.radius,a=d.rot||0;
  at(x,y,a,()=>{
   const w=1.39*r,h=.54*r;
   // The raised portion returns to the same broken, low-profile grain at
   // each end. Only the upper ridge casts a contact shadow.
   for(const side of [-1,1]){
    for(const j of [-1,0,1]){
     const a=(side<0?PI:0)+j*(.3+n()*.42),L=r*(.42+.33*n());
     buried(w*side*.8+cos(a)*L*.58,sin(a)*L*.57,L,a,n)
    }
   }
   wash(2,h*.4,w*1.18,h*1.78,'#201615c9');
   const P=(u,v)=>[w*u,h*(.09*sin(u*5)+v*sqrt(max(.01,1-u*u))*(.89+.095*sin(10*u+.8)))];
   const strip=(a,b,f,s,l)=>{
    const edge=v=>Array.from({length:34},(_,i)=>P(i/16.5-1,v));
    path(edge(a).concat(edge(b).reverse()),f,s,l)
   };
   strip(-.94,1.05,'#633419','#261712',clamp(.05*r,1,2.9));
   strip(-.91,.59,'#97502c');strip(-.7,-.07,'#be7640');
   for(let j=0;j<16;j++){
    const off=(n()-.5)*1.68,t=n()*1.3-.94,v=[];
    for(let i=0;i<11;i++)v.push(...P(min(t+i*.063,.99),off+.073*sin(i*.8+j)));
    line(j%3?'#522516bc':'#ffce7fad',r*(.007+n()*.023),...v)
   }
   for(const s of [-1,1]){
    const u=s*(.56+n()*.14);
    for(let j=0;j<16;j++){
     const [U,V]=P(u+(n()-.5)*.39,(n()-.5)*1.2);
     flake(U,V,r*.081,r*.05,j%2?'#526427':'#79903a',n,n()*T);
     if(j%4===0)lance(U,V,n()*T,r*.15,r*.063,'#c0bd54',dusk,.64)
    }
   }
   for(let j=0;j<6;j++){
    const s=j%2?1:-1,u=(j-3)*.21;
    let ridge=[];
    for(let i=0;i<8;i++)ridge.push(...P(u+.09*sin(i*.42+j),s*(.92-.065*i)));
    line('#461c14a1',max(.64,h*.058),...ridge)
   }
   const [X,Y]=P(n()*.36-.18,-.29);
   for(let i=3;i>0;i--)oval(X+i*.3,Y,h*.119*i,h*.063*i,i%2?'#76402b':'#9c5629','#dc9955',.74,-.16);
   for(const s of [-1,1]){
    wash(w*s,0,r*.44,h*.87,mid+'dd');
    for(let j=0;j<20;j++)flake(s*w+(n()-.5)*r*.48,(n()-.5)*h*.95,r*.061,r*.034,j%2?mid:lo,n,n())
   }
  })
 }
 function tapwood(b){
  const {x,y,w,h}=b;
  // Draw the same lateral root and its forks in continuous world space.
  for(let i=floor(x/370)-1;i<=(x+w)/370+1;i++)for(let j=floor(y/318)-1;j<=(y+h)/318+1;j++){
   const n=rand(seed(i+59,j-314)),X=i*370+96+n()*170,Y=j*318+53+n()*186;
   if(!false){
    buried(X,Y,146+n()*83,(i+j)%2===0?.42+n()*.57:-.2-n()*.66,n);
    continue
   }
   alpha(.84,()=>roots({kind:'taproot_run',pos:{x:X,y:Y},radius:132+n()*78,rot:(i+j)%2===0?.42+n()*.57:-.2-n()*.66},n))
  }
 }
 // The floor and its raised comb are the same axial grid. Grow from
 // the nearest cell to the prop, catching the lower cells with a wax lip.
 function wax(b,ds,relief){
  const piles=ds.filter(d=>d.kind==='comb_wax'),r=10.8,dx=sqrt(3)*r,dy=r*1.5;
  if(!nest&&!piles.length)return;
  if(!relief&& !nest)return;
  const cells=[];
  const face=(X,Y,s)=>polygon(X,Y,r*s,r*s,6,PI/6);
  for(let j=floor(b.y/dy)-2;j<=(b.y+b.h)/dy+4;j++)for(let i=floor(b.x/dx)-2;i<=(b.x+b.w)/dx+2;i++){
   const X=(i+.5*(j&1))*dx,Y=j*dy,n=rand(seed(i-36,j+54)),v=noise(X/84,Y/91);
   if(!relief){
    const f=mix('#522a1b','#d78939',clamp(v*.88+.14*n(),0,1));
    path(face(X,Y,1.005),f+'62',v>.36?'#552316da':'#52241a72',1);
    if(v>.37)line('#ffc465a1',1.3,X-dx/2,Y+5,X,Y+r,X+dx/2,Y+5);
    if(v>.57)path(face(X,Y,.77),'#5425144f','#e59b434c',1);
    continue
   }
   let height=0,foot=0;
   for(const d of piles){
    const R=max(32,d.radius*1.08),D=hypot(X-d.pos.x,(Y-d.pos.y)*1.1)/R;
    if(D<2.05){
     const ridge=1.34-D+(v-.5)*.34+(n()-.5)*.11;
     height=max(height,clamp(ridge*.92,0,1)*min(62,R*1.04));
     foot=max(foot,clamp((ridge+.64)*1.5,0,1))
    }
   }
   if(foot>0){
    alpha(foot*.83,()=>{
     path(face(X,Y,1),'#c17632','#88421d',1.14);
     path(face(X,Y,.74),n()>.5?'#a55a24':'#8a461d','#f5ad47',.95);
     line('#fac569',1.3,X-dx*.49,Y+r*.51,X,Y+r,X+dx*.49,Y+r*.51)
    })
   }
   if(height<1.9)continue;
   const H=height*(.77+.38*n()),m=clamp(H/24,0,1);
   cells.push({X,Y,H,m,n});
   wash(X+4,Y+5,24,18,'#44191650')
  }
  for(const {X,Y,H,m,n} of cells){
   const top=Y-H,R=r*.98,rim=mix('#b96f2d','#ffcb58',m),f=mix('#74341d','#cb641c',m);
   for(const s of [-1,1]){
    const x=X+s*.49*dx;
    shape([X,Y+R,x,Y+R*.5,x,top+R*.5,X,top+R],s>0?'#88391b':f,'#562616',1);
    line('#ffad4a87',1.3,X+s*2,Y+R-2,X+s*2,top+R);
    if(H>12)line('#44201667',.9,X,top+R+6,x,top+R*.5+6)
   }
   path(face(X,top,1),rim,'#642d17',1.15);
   const full=n()>.59;
   path(face(X,top,.73),full?mix(f,'#ffb339',.78):mix('#9d4319','#522117',m),'#9a4921',.9);
   if(!full&&m>.52)path(face(X,top+1,.48),'#371819',null);
   line(mix('#d7923b','#ffdd83',m),1.34,X-dx*.45,top-4,X,top-R+1,X+dx*.44,top-4);
   if(full)line('#ffefaece',1.4,X-5,top-2,X,top-6,X+3,top-4)
  }
 }
 function silk(b,ds){
  const sources=ds.filter(d=>d.kind==='web'),D=24;
  const point=(i,j)=>{
   const n=rand(seed(i-222,j+55));
   return [(i+.5*(j&1)+.69*n())*D+sin(j*.8)*8,(j+.68*n())*D*.83+cos(i*.87)*5]
  };
  for(let j=floor(b.y/(D*.83))-2;j<(b.y+b.h)/(D*.83)+1;j++)for(let i=floor(b.x/D)-2;i<(b.x+b.w)/D+1;i++){
   const p=point(i,j),q=point(i+1,j),[X,Y]=p;
   let v=noise(X/96,Y/112)*.83+noise(X/43,Y/35)*.27;
   for(const d of sources)v=max(v,1-hypot(d.pos.x-X,d.pos.y-Y)/max(92,d.radius*3.8));
   if(v<.48)continue;
   const n=rand(seed(i-53,j+84));
   for(let s of [-1,1]){
    const u=point(i+(j&1),j+s),M=[(X+q[0]+u[0])/3,(Y+q[1]+u[1])/3];
    if(v<.58&&n()>.4)continue;
    alpha(clamp((v-.46)*1.69,.062,.74),()=>{
     path([p,q,u],n()>.54?'#b2bddf58':'#ece6f33d');
     for(let [a,z] of [[p,q],[p,u],[u,q]]){
      const curve=(l,w)=>arc(...a,(a[0]+z[0])*.45+M[0]*.1,(a[1]+z[1])*.45+M[1]*.1,...z,l,w);
      curve('#d3dbf2a6',.8);
      if(v>.59)arc(...a,...M,...z,'#dae6ff97',.5)
     }
     if(n()>.63)dot(X,Y,n()*1.53+.55,'#edfbff')
    })
   }
  }
 }
 function mist(x,y,r,n){
  const plume=(X,Y,L,H,F)=>{
   const p=[];
   for(let i=0;i<32;i++){
    const t=i*T/32,w=.87+.095*sin(t*5+X)+n()*.09;
    p.push([X+L*w*cos(t),Y+H*w*sin(t)])
   }
   path(p,F)
  };
  wash(x,y,r*1.39,r*1.21,'#204d4ea1');
  plume(x,y,r*1.02,r*.84,'#487d7560');
  for(let j=0;j<9;j++){
   const t=T*j/9,U=x+.87*r*cos(t),V=y+.72*r*sin(t);
   for(let v=-1;v<2;v++)lance(U,V,4.5+.44*v,n()*r*.21+5,r*.056,leaf+'ba',dark,.48)
  }
  for(let i=0;i<15;i++){
   const L=(n()-.5)*1.46,R=r*(.33+n()*.32),X=x+r*L,Y=y+r*(n()-.5)*(.99-abs(L)*.68);
   wash(X,Y,R*1.45,R*.83,'#b0e7e464',-.24);
   plume(X,Y,R,R*.41,grad(X,Y-.4*R,R,'#ecfffd41','#9de4dc06'))
  }
  at(x,y,-.15,()=>{
   c.scale(r/50,r/50);
   for(let j=-1;j<=1;j++){
    let X=j*7-3,Y=j*17;
    c.beginPath();c.moveTo(X-46,Y+7);c.bezierCurveTo(X-16,Y+10,X-12,Y-8,X+15,Y-3);c.bezierCurveTo(X+28,Y-2,X+22,Y-13,X+14,Y-8);
    finish(null,'#eafffcba',1.32);
    arc(X+3,Y+3,X+16,Y-1,X+42,Y+3,'#b5fff0a3',.94)
   }
   for(let j=0;j<17;j++)dot(n()*87-44,n()*52-26,n()*1.15+.52,'#fffde6dd')
  })
 }
 function roots(d,n){
  const {pos:{x,y},kind:k,radius:r}=d;
  const great=k==='taproot_run',hair=k==='root_hair';
  if(fin&&!false&&id==='undergrowth'){
   if(great)return collar(d,n);
   return buried(x,y,r,d.rot||0,n,hair)
  }
  function curl(x,y,t,L,R,i,trunk=false){
   const dx=cos(t),dy=sin(t),w=L*(n()-.5)*.74;
   const v=(a,h)=>[x+dx*a-dy*h,y+dy*a+dx*h];
   const p=[],q=[];
   for(let j=0;j<=14;j++){
    const a=j/14,h=sin(a*PI)*w+sin(a*T)*L*(trunk?.044:.069);
    p.push(v(a*L,h));q.push(R*(trunk?.07+.93*sin(a*PI)**.74*(1+.1*sin(T*a*2.3)) :1-.89*a))
   }
   const strand=(mult,offset,col,width)=>{
    const edge=s=>p.map(([u,v],j)=>{
     const left=p[max(0,j-1)],right=p[min(j+1,14)],d=atan2(right[1]-left[1],right[0]-left[0]),amount=q[j]*(s*mult+offset);
     return [u-sin(d)*amount,v+cos(d)*amount]
    });
    path(edge(-1).concat(edge(1).reverse()),col,width?ink:null,width)
   };
   if(hair){
    strand(1.1,.4,'#42201b',.75);
    if(fin)strand(.56,-.54,'#ebbb72c9',0)
   }
   else{
    if(fin&&R>3)strand(1.22,.18,'#26141469',0);
    strand(1,0,i?'#794023':'#af693a',clamp(R*.12,.58,2.4));
    if(fin){
     strand(.31,.57,'#361c1885');strand(.29,-.39,'#e6a661bf');strand(.046,-.19,'#ffe6a5c2');
     strand(.04,.06,'#30181685');
     if(R>14){
      strand(.084,-.74,'#f9c26483');strand(.034,.31,'#d4863daf');
      for(let l of [3,6,9]){const [u,v]=p[l];for(let j=-1;j<2;j++)lance(u,v,t+j*.84,q[l]*.66,q[l]*.24,j?'#627133':'#a1a844',ink,.74)}
     }
     if(trunk){
      for(let j=1;j<=6;j++){
       const h=n()*1.44-.72,m=floor(n()*7)+1;
       const stripe=[];
       for(let k=m;k<=m+6;k++){
        const [X,Y]=p[k],a=atan2(p[k+1][1]-Y,p[k+1][0]-X),w=q[k]*(h+sin(k*1.32+j)*.057);
        stripe.push(X-sin(a)*w,Y+cos(a)*w)
       }
       line(j%2?'#32161688':'#eebd7294',max(.44,R*.034),...stripe)
      }
     }
     if(i)for(const j of (trunk?[2,4,7,10,13]:[5,8,11]))curl(...p[j],atan2(p[j+1][1]-p[j][1],p[j+1][0]-p[j][0])+(j%2?1:-1)*(.48+n()*.58),L*(trunk?.135+n()*.139:.29+n()*.22),R*(trunk?.285:.34),i-1)
    }
   }
  }
  if(fin&&!hair){
   const a=(d.rot||0)+.11*(n()-.5),L=r*(1+n()*.13);
   curl(x-L*cos(a),y-L*sin(a),a,L*2,r*(great?.246:.139),great?2:1,true);
   // Tuck the exposed ends back into the earth with torn fibers and clods.
   if(great&&id==='undergrowth')for(let s of [-1,1]){
    const X=x+s*L*cos(a),Y=y+s*L*sin(a),f=rand(seed(X,Y));
    wash(X,Y,L*.33,L*.22,'#382115d6',a);
    for(let l=0;l<3;l++){
     const t=a+(s<0?PI:0)+(l-1)*.72;
     const u=X+L*cos(t)*.14,v=Y+L*sin(t)*.14;
     limb(X-L*cos(t)*.071,Y-L*sin(t)*.071,u,v,max(.96,L*.029),.7,'#8f582c');
     line('#533721',1.4,u,v,u+L*cos(t+.43)*.075,v+L*sin(t+.43)*.075)
    }
    for(let l=0;l<19;l++){
     const u=X+L*(f()-.5)*.38,v=Y+L*(f()-.5)*.24,q=L*(.014+.047*f());
     flake(u,v,q,q*.68,l%2?'#835525':'#3d281c',f,f()*PI);
     line('#d19c5d',.75,u-q*.72,v,u,v-q*.5)
    }
   }
   return
  }
  for(let i=0;i<(hair?10:2);i++)curl(x,y,(d.rot||0)+i*(hair?.62:PI),r*(.86+n()*.35),r*(fin?(great?.328:hair?.024:.173):(great?.29:hair?.017:.118)),great?2:1)
 }
 function ground(d,n){
  const {kind:k,pos:{x,y},radius:r}=d;
  if(fin&&k==='mist_pool')return mist(x,y,r,n);
  if(k==='mist_pool'||k==='canopy_shaft'){
   const light=k==='canopy_shaft';
   wash(x,y,r*1.29,r*1.18,light?'#ffeda6b5':'#bacfcaa8');
   if(light){
    for(let j=0;j<4;j++){const u=x+r*(n()-.7);
     shape([u-.62*r,y-1.87*r,u-.28*r,y-1.87*r,u+.69*r,y+.13*r,u+.16*r,y+.13*r],grad(x,y-1.87*r,2*r,'#ffeb9a00','#fff6b448'))}
   }
   if(fin)for(let j=0;j<32;j++){
    const u=x+(n()-.5)*r*1.73,v=y+(n()-.5)*r*1.46;
    if(!light&&j%2===0)arc(u-r*.27,v,u,v-6,u+r*.4,v,'#d3efef5a',1.7);
    else dot(u,v,.6+n()*1.4,light?'#fffbb4':'#e6ffed91')
   }
  }else if(k==='leaf_mulch'||k==='petal_drift'){
   const bloom=k==='petal_drift';
   wash(x,y,r*1.12,r,bloom?'#cb52775e':'#3e2116aa');
   for(let i=0;i<r*.93;i++){
    const t=n()*T,L=r*sqrt(n()),X=x+L*cos(t),Y=y+L*sin(t)*.86,s=3+n()*(bloom?6:15);
    if(bloom)lance(X,Y,n()*T,s,s*.61,['#f7bea8','#f18e91','#fceac3','#b84a68'][i%4],dark,.53);
    else sprig(X,Y,n()*T,s,s*.52,['#af662c','#753b23','#b38b38','#6f682c'][i%4],n)
   }
  }else roots(d,n)
 }
 function under(b,ds,detailOnly=false){
  if(!detailOnly)floorArt(b);
  if(!detailOnly&&fin&&id==='undergrowth')tapwood(b);
  if(!detailOnly&&fin&&id==='spinney_hollow')silk(b,ds);
  for(const d of ds){
   const {pos:{x,y},kind:k,radius:r}=d;
   if(crowns.has(k)||Wild.upper.has(k))wash(x+6,y+9,r*2.26,r*1.88,dusk+'ac');
   if(gardenFloor.has(k)&&k!=='canopy_shaft'&&!(fin&&k==='mist_pool')){
    const grown=false&&fin&&id==='undergrowth'&&b.w>290&&(k==='taproot_run'||k==='feeder_root');
    ground(grown?{...d,radius:r*(k==='taproot_run'?1.28:1.42)}:d,rand(seed(x,y)))
   }
  }
  for(const k of ['mud','swamp','bog','water','road','chasm'])flows(b,ds.filter(d=>d.kind===k),k);
  if(fin)for(const d of ds)if(d.kind==='mist_pool')ground(d,rand(seed(d.pos.x,d.pos.y)));
  if(fin&&ds.some(d=>d.kind==='comb_wax'))wax(b,ds,true);
  for(const d of ds)if(d.kind==='canopy_shaft')ground(d,rand(seed(d.pos.x,d.pos.y)))
 }
 // One local unit here is 1/40 of the footprint. Stems remain grounded
 // when the player is under one of the big flower heads.
 function rosette(n,r=35,count=7,x=0,y=4){
  for(let j=0;j<count;j++)sprig(x,y,T*(j+n()*.45)/count,r*(.61+n()*.47),r*(.21+n()*.25),j%3?leaf:mix(leaf,tip,.6),n)
 }
 function corolla(x,y,r,count,f,n,shift=0){
  for(let j=0;j<count;j++)at(x,y,shift+T*j/count,()=>{
   const R=r*(.89+n()*.12),B=R*3.4/count,F=tone(f,n()*.22-.12);
   if(!fin){lance(0,0,0,R,B*1.48,F,ink,1);return}
   c.beginPath();c.moveTo(0,0);
   c.bezierCurveTo(.33*R,-.51*B,R,-B,R,-.13*B);
   c.lineTo(.91*R,0);c.lineTo(R,.12*B);c.bezierCurveTo(.98*R,B,R*.41,.7*B,0,0);
   finish(grad(0,-B*.6,B*.96,tone(F,.45),F,R*.18),ink,1.07);
   shape([R*.14,0,R*.71,-B*.3,R*.59,0,R*.75,.09*B,R*.37,.27*B],tone(F,-.29)+'a9');
   line('#fff2bf89',1,R*.53,-B*.47,R*.81,-B*.45,R*.91,-B*.31)
  })
 }
 function canopy(k,n){
  if(k.endsWith('blade')){
   const a=k==='pale_blade',f=a?'#bbac61':'#98ba38';
   for(let i=-1;i<=1;i++)at(0,3,i*.62+n()*.23,()=>{
    const L=i?56+n()*16:94,B=i?9:13;
    c.beginPath();c.moveTo(-4,0);c.bezierCurveTo(-B,-27,-B*2,-L*.84,11,-L);
    c.quadraticCurveTo(B*.52,-L*.62,4,0);
    finish(grad(0,-L,L,tone(f,.34),tone(f,-.52)),ink,1.43);
    if(fin){
     arc(0,0,-B,-L*.75,11,-L,tone(f,.24),2);
     arc(2,-4,-B*.78,-L*.74,11,-L,ink+'86',.85);
     line('#fff9bd94',1.4,-B*.75,-L*.44,-B*.89,-L*.63,-B*.66,-L*.74)
    }
   });
   return
  }
  at(4,-22,0,()=>{
   if(k==='giant_dandelion'){
    dot(0,0,44,'#f0e8bf52');dot(0,0,10,'#986739',ink,1.5);
    for(let i=0;i<(fin?63:24);i++){
     const t=2.39996*i,L=8+sqrt(i/(fin?63:24))*38;
     at(0,0,t,()=>{
      line('#ffedc5bd',1,4,0,L,0);
      for(let j=-2;j<=2;j++)line(j?'#fff9d7ce':'#fffef0',1,L-4,0,L+6-abs(j),j*3);
      dot(L-3,0,1.4,'#fffbd8')
     })
    }
    return
   }
   if(k==='sun_disc'){
    corolla(0,0,53,18,'#ef9d28',n);
    if(fin)corolla(0,0,44,16,'#ffdb49',n,.22);
    dot(0,0,24,'#a86829',ink,1.6);dot(0,0,20,'#4b291e',ink,1);
    if(fin)for(let j=1;j<108;j++){
     const t=j*2.4,L=2.01*sqrt(j);dot(L*cos(t),L*sin(t),1.47,j>82?'#ffcd54':j>43?'#ce8136':'#935333',ink,.49)
    }
   }else{
    const blue=k==='bellflower';
    if(blue)path(polygon(0,0,42,42,5,.19),'#7561ae',ink,1.5);
    else corolla(0,0,53,9,'#bd476c',n);
    corolla(0,0,blue?50:41,blue?5:7,blue?'#9783ed':'#ff9492',n,.18);
    dot(0,0,15,blue?'#49398a':'#b15d25',ink,1.2);
    for(let j=0;j<(blue?5:13);j++){
     let t=T*j/(blue?5:13)+.16,X=cos(t)*(blue?19:13),Y=sin(t)*(blue?19:13);
     line('#ffe496',1.7,0,0,X,Y);dot(X,Y,3.35,'#fff3b1','#8d5a2e',.96)
    }
    dot(0,0,8,blue?'#e7ddff':gold,'#915323',1.3)
   }
  })
 }
 function tunnel(k,n){
  const gate=k==='taproot_gate',bole=k==='hollow_bole',stair=k==='brood_stair';
  if(gate||bole){
   for(let s of [-1,1])for(let j=0;j<4;j++)limb(s*17,-16,s*(10+j*12),38-j*8,11-j,1.2);
   shape([-33,12,-30,-25,-20,-43,4,-49,23,-42,32,-19,32,14],bark,ink,2);
   oval(0,-11,22,32,'#231720',ink,2);
   if(bole){oval(0,-9,17,26,'#554321');gleam(0,-9,38,'#ffc340c9');dot(1,-14,6,'#fff69b')}
   for(let s of [-1,1]){
    arc(s*28,17,s*26,-46,-s*5,-42,ink,14);
    arc(s*28,17,s*26,-46,-s*5,-42,s>0?'#774325':'#995c30',11);
    if(fin){
     arc(s*26,15,s*23,-43,-s*3,-41,cord,1.4);
     arc(s*12,-42,s*34,-29,s*22,15,ink,1);
     rosette(n,18,6,s*25,13)
    }
   }
   if(gate)for(let j=0;j<4;j++)limb(-20+j*11,-38,15-j*11,j%2?-20:-12,4,.71);
   else rosette(n,27,9,-4,-41)
  }else{
   const vent=k==='formic_vent',f=vent?'#874124':'#b4632c';
   for(let j=0;j<3;j++){
    const Y=-j*(vent?12:8),R=42-8*j;
    path(polygon(0,Y+7,R,R*.71,9,.16),tone(f,-.31),ink,1.4);
    path(polygon(0,Y,R,R*.71,9,.16),tone(f,.1),ink,1);
    if(fin)for(let l=0;l<8;l++){const t=T*l/8;flake(R*cos(t),Y+R*.61*sin(t),6,4,l>4?cord:f,n,0)}
   }
   oval(0,-18,19,14,'#301718',ink,1.6);
   if(stair)for(let j=0;j<6;j++)rect(-8-2*j,-16+j*9,16+4*j,8,tone(earth,.08*j),ink,1.5);
   if(vent)for(let j=0;j<4;j++)arc(-9+j*6,-17,9+j*3,-34,-11+j*6,-49-n()*11,'#fdd890a3',2.9)
  }
 }
 function garden(k,n){
  if(crowns.has(k)){
   rosette(n,34,9);limb(0,6,4,-22,6,4,leaf);
   if(fin)for(let j of [-1,1])sprig(1,-8,j>0?.17:3.46,38,16,leaf,n)
  }else if(k==='lantern_bloom'||k==='bud_knot'||k==='seed_pod'){
   const lit=k==='lantern_bloom',dry=k==='seed_pod',f=lit?'#ffba34':dry?'#be7037':petal;
   rosette(n,41);
   if(lit)gleam(0,-7,76,'#ffe431b8');
   if(dry){
    for(let s of [-1,1]){
     arc(0,-38,45*s,3,0,21,ink,13);
     arc(0,-38,45*s,3,0,21,f,10);
     for(let j=0;j<3;j++)oval(s*10,-19+j*14,6,8,cord,ink,1.45,s*.42)
    }
   }else{
    for(let j of [-1,1,0]){
     const X=j*12;
     oval(X,-10,12,j?19:27,grad(0,-35,48,lit?'#fffca6':'#ffcca5',f),j===0&&lit?'#e08c22':ink,1.43,-j*.41)
    }
    if(lit){gleam(0,-14,31,'#ffff69f2');oval(-3,-16,5,14,'#fffdda')}
    for(let i=0;i<3;i++)sprig(0,15,-2.6+i,23,11,leaf,n)
   }
  }else if(k==='dew_bead'){
   sprig(-35,23,-.56,84,53,leaf,n);
   dot(0,-5,24,grad(0,-24,43,'#155949c7','#9df5d9b8'),'#c8fae1',1.5);
   oval(-9,-14,8,4,'#ffffffed',null,0,-.66);
   arc(-2,15,12,15,18,1,'#e5ffec',2.5);dot(23,13,6,'#baffefa6','#fffcc9',1)
  }else if(k==='beehive'){
   for(let i=0;i<7;i++){
    let w=36-22*(i/6)**2;
    const Y=18-i*8;
    oval(0,Y,w,12,fin&&!Patina.archived?grad(-w*.7,Y-5,w*1.57,'#ffda78','#8e4921'):i%2?'#da9331':'#f0b746',ink,fin&&!Patina.archived?1.05:1.62);
    if(fin&&!Patina.archived)for(let a=0;a<Math.PI;a+=.15){
     const u=w*cos(a),v=Y+11*sin(a);
     line('#ebb250',1.22,u,v,u*.89-2,v-4);line('#ffd77f',.78,u,v-1,u*.94-1,v-2)
    }
    if(fin)for(let j=-w+6;j<w-4;j+=6)line('#66421da2',1,j,23-i*8,j-2,27-i*8)
   }
   oval(0,12,10,8,ink,'#825424',2);arc(-6,-40,0,-50,6,-40,ink,3)
  }else if(k==='comb_wax'){
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    let X=i*23,Y=j*26+abs(i)*13;
    path(polygon(X,Y,16,15),gold,ink,1.3);
    path(polygon(X,Y,11,11),n()>.49?'#762e19':'#e48012','#a04b1b',1.6);
    if(fin)line('#fff7b6',1.7,X-8,Y+4,X-5,Y+8,X+5,Y+8)
   }
  }else if(k==='egg_clutch'){
   for(let i=1;i<=12;i++){
    const x=sin(i*2.4)*sqrt(i)*9,y=cos(i*2.4)*sqrt(i)*8;
    oval(x,y,7,12,grad(x,y-10,18,'#fffbd9','#d79959'),ink,1.23,sin(i*2.4)*.5);
    if(fin){oval(x,y+3,4,6,'#ac512f60');dot(x-3,y-5,2.5,'#fffde5')}
   }
  }else if(k==='haven_stone'){
   for(let j=0;j<3;j++)path(polygon(0,11-6*j,38-6*j,22-4*j,8,.37),j%2?rock:'#dbc685',ink,1.5);
   for(let s of [-1,1])shape([3*s,1,15*s,-22,14*s,-46,27*s,-17,20*s,6],'#ac9572',ink,1.4);
   gleam(0,-25,35,'#9bffefc9');shape([0,-47,10,-27,0,-10,-9,-27],'#64dbbf',ink,1.3);
   shape([0,-45,0,-24,-8,-27],'#e2fff3')
  }else if(k==='rusted_trowel'){
   at(0,0,.65,()=>{
    shape([-4,-8,-20,0,-17,24,0,47,17,24,20,0,5,-8],'#8d7561',ink,1.84);
    shape([-4,-5,-18,0,-14,23,0,43],'#c8b687');
    if(fin)for(let i=0;i<24;i++)flake((n()-.5)*29,n()*24,n()*6+1,3,'#913e1eae',n,1);
    rect(-3,-26,6,39,'#86796a',ink);rect(-6,-50,12,31,'#b46231',ink,1.6);rect(-8,-25,16,6,cord,ink);dot(0,-45,2,ink)
   })
  }else if(k==='trellis_frame'){
   for(let j=-1;j<=1;j++)limb(-39,j*21,39,j*21-2,3,3);
   for(let i=-1;i<=1;i++){
    limb(i*29,30,i*29,-42,4,3);
    for(let j=-1;j<=1;j++)line(cord,2.2,i*29-5,j*21+4,i*29+4,j*21-6)
   }
   if(fin)for(let j=0;j<9;j++)sprig(-32+j*7,-21+sin(j)*6,n()*T,19,9,leaf,n)
  }else if(k==='compost_heap'){
   flake(0,0,46,35,'#5b301f',n,0);
   for(let j=0;j<41;j++)sprig((n()-.5)*73,(n()-.5)*51,n()*T,10+n()*18,7,[leaf,'#9b5429','#c88632'][j%3],n);
   for(let j=0;j<4;j++)limb(-31+n()*50,-17+n()*24,-16+n()*50,12+n()*13,2,1)
  }else tunnel(k,n)
 }
 function gourd(x,y,r,face,n,f='#ed771d',mask=0){
  at(x,y,n()*.33-.16,()=>{
   c.scale(r/30,r/30);
   oval(3,7,34,24,'#20152d80');limb(0,-12,7,-32,6,3,'#646036');
   for(let i of [-2,2,-1,1,0]){
    const u=i*9.6,Y=22-abs(i)*2;
    oval(u,0,12,Y,grad(0,-18,39,tone(f,.3),tone(f,-.34)),ink,1.28,-i*.082);
    if(fin)arc(u-7,-7,u-4,-14,u,-Y+3,'#ffe48d83',1.7)
   }
   if(face){
    gleam(0,0,54,'#ff731196');
    if(fin&&mask===1){
     for(let v of [-1,1])dot(12*v,-6,5,'#fff09c',ink,2.45);
     shape([-11,7,1,2,11,7,6,14,-4,14],'#ffde62',ink,2.3)
    }else if(fin&&mask===2){
     for(let v of [-1,1])shape([v*21,-3,v*11,-12,v*5,-1],'#fff187',ink,2);
     arc(-16,4,1,19,16,4,ink,5.1);arc(-16,4,1,19,16,4,'#ffea5d',1.9)
    }else{
    for(let s of [-1,1])shape([s*18,-11,s*5,-6,s*14,0],'#ffef73',ink,2.7);
    shape([-20,3,-7,6,-7,9,-2,9,-2,6,18,3,11,12,7,14,6,11,2,11,1,15, -12,13],'#ffe65e',ink,2.2)
    }
   }
  })
 }
 function lamp(x,y,r){
  gleam(x,y,r*5,'#ffac2699');
  rect(x-r,y-r*1.36,2*r,2.62*r,'#ffb537',ink,2);rect(x-r*.63,y-r,1.26*r,2*r,'#fff5ac');
  shape([x-r*1.47,y-r*1.1,x,y-r*2.27,x+r*1.47,y-r*1.1],'#59453e',ink,1.7);
  rect(x-r*1.22,y+r,r*2.44,r*.53,bark,ink,1)
 }
 function croft(k,n,variant){
  if(k==='pumpkin_patch'||k==='gourd_pile'){
   if(k==='pumpkin_patch'){
    if(fin)for(let s of [-1,1]){
     arc(0,8,53*s,-4,41*s,24,'#242b1c',4);arc(0,8,53*s,-4,41*s,24,'#809042',2);
     rosette(n,18,5,s*35,10);rosette(n,21,6,s*19,-22)
    }
    for(let i=0;i<5;i++){
     const X=n()*86-43,Y=n()*64-32;
     arc(0,0,34,-21,X,Y,ink,3.2);rosette(n,16,4,X,Y)
    }
    for(let i of [-1,1,0])gourd(i*23,i?i*8-6:19,i?17:21,false,n)
   }else for(let j of [-2,2,0,-1,1])gourd(j*15,j%2?14:-11,17,false,n,j===1?'#f8b737':j===-2?'#aab141':'#ea7220')
  }else if(k==='jack_o_lantern'){gourd(0,-4,38,true,n)}
  else if(k==='hay_bale'){
   rect(-37,-21,74,50,'#a26729',ink,2);rect(-37,-30,74,50,'#dab04d',ink,1.5);
   if(fin)for(let i=0;i<175;i++){
    let X=n()*73-39,Y=n()*54-29;
    line(i%3?'#7748169b':'#ffed9a',.8,X,Y,min(X+12*n()+3,41),Y+n()*5-2)
   }
   for(let i of [-20,20]){line(ink,5,i,-30,i+3,18,i+2,29);line('#c48235',2,i,-30,i+3,18,i+2,29)}
  }else if(k==='rail_fence'){
   for(let s of [-1,1]){
    limb(30*s,21,30*s,-34,5,4);
    limb(-44,11*s-4,44,11*s-7,5,4);
    for(let v of [-1,1])dot(s*30,11*v-6,1.8,ink)
   }
  }else if(k==='lantern_post'){
   limb(-13,25,-13,-46,6,4);limb(-13,-16,7,-38,2,2);
   limb(-24,-39,30,-39,4,3);line(ink,2,19,-40,19,-18);lamp(19,1,11)
  }else if(k==='lantern_totem'){
   limb(0,32,0,-46,5,5);
   for(let i=0;i<3;i++)gourd(2-i*2,16-i*29,25-i*3,true,n,['#ae4320','#f9761c','#faa239'][i],i)
  }else if(k==='scarecrow'||k==='wicker_effigy'){
   const straw=k==='scarecrow';
   limb(0,31,0,-42,4,3);limb(-42,-19,42,-12,4,3);
   for(let j=-8;j<=8;j++)limb(j*.8,-20,j*2.68,14+n()*14,2,1,j%2?cord:'#a26e32');
   for(let s of [-1,1])for(let j=0;j<5;j++)line(cord,1.5,32*s,-16,48*s,-25+n()*18);
   if(straw){
    if(fin)for(let j=0;j<15;j++){
     let x=n()*36-18;
     line(j%3?cord:'#efd082',.91,x*.68,0,x,14+n()*17)
    }
    shape([-33,-24,28,-19,32,-4,14,-8,22,14,9,10,1,17,-14,8,-23,12,-15,-9,-34,-11],fin?grad(0,-24,41,'#c56a3a','#713037'):'#9e4331',ink,1.9);
    if(fin){
     for(let v of [-1,1]){
      shape([14*v,-15,12*v,-7,19*v,9,11*v,6,8*v,-5],'#491f27a6');
      line('#e09854',1.16,17*v,-20,28*v,-18);
      line(ink,1.6,26*v,-19,26*v,-7);
      line(cord,1.27,29*v,-19,28*v,-8)
     }
     line(ink,1,-9,-15,-4,-6,-6,12);dot(-6,-6,1.65,gold,ink,.74);dot(-7,4,1.37,cord,ink,.74)
    }
    rect(3,-6,9,10,'#d28848',ink,1);
    oval(0,-29,14,15,fin?grad(-7,-37,22,'#f4d99a','#ac7238',16):'#dfb268',ink,1.8);for(let s of [-1,1])dot(6*s,-30,2.3,ink);
    line(ink,1,-6,-24,5,-22);if(fin)for(let i=-1;i<=1;i++)line(ink,.95,i*4,-25,i*4-1,-21);oval(-2,-39,24,5,'#ad702c',ink,1.6);
    shape([-15,-41,-10,-52,7,-55,13,-40],'#b58435',ink,1.6);
    if(fin){
     line('#f3d589',1.24,-13,-46,-9,-52,4,-54);
     line('#67282a',3.5,-14,-44,-4,-43,11,-45);
     arc(-22,-39,-2,-34,19,-40,cord,1.45);
     lance(11,-43,-.69,18,5,'#bca659',ink,.74)
    }
   }else{
    for(let s of [-1,1]){
     limb(s*5,-23,s*22,-52,3,1);limb(s*12,-34,s*32,-40,2,1)
    }
    oval(0,-30,11,14,bark,ink,2);
    for(let i=-2;i<3;i++)arc(-9,-32+4*i,2,-26+4*i,10,-33+4*i,cord,1.6)
   }
   line(ink,4,-12,-1,12,-3);line(cord,2,-12,-1,12,-3)
  }else if(k==='feeding_stake'){
   for(let j of [-1,1,0]){const X=j*18;
    limb(X,24,X+j*6,-25,5,4);
    shape([X+j*6-4,-26,X+j*6+1,j?-36:-48,X+j*6+4,-26],'#cb9762',ink,1.3);
    line('#711e24',3,X+j*6,-26,X+4*j,-13,X,-8)
   }
   for(let j of [0,4,8])line(cord,1.74,-21,j,22,j-4)
  }else if(k==='drained_husk'){
   for(let j of [-1,1])for(let i=0;i<4;i++)line(ink,3,j*9,-15+9*i,j*(33-i),-23+16*i,j*38,-13+13*i);
   oval(0,8,20,25,'#755149',ink,2);oval(0,-15,15,13,'#4c383b',ink,1.8);
   for(let j=0;j<6;j++)arc(-17,-4+4*j,1,9+4*j,16,-6+4*j,'#d3b59e',1.8);
   line(ink,2,-3,-13,4,-4,-5,15,0,27)
  }else if(k==='herb_rack'){
   for(let s of [-1,1])limb(s*35,25,s*35,-30,4,3);
   limb(-46,-22,46,-22,3,3);
   for(let i=-1;i<=1;i++){
    let X=22*i;
    for(let j=-2;j<=2;j++)sprig(X,-16,1.56+.21*j,29+n()*12,9,i?tip:'#ad8350',n);
    for(let j=0;j<4;j++)dot(X-7+5*j,14+n()*6,3,i?'#be6c8f':'#ffe175',ink,1);
    arc(X-4,-26,X+7,-30,X,-12,cord,2)
   }
  }else if(k==='cauldron'){
   for(let s of [-1,1])limb(s*16,13,s*23,30,4,4,'#474246');
   oval(0,1,34,26,'#34303b',ink,2);oval(0,-9,33,23,'#79726b',ink,2);
   oval(0,-9,28,18,'#9dc62d',ink,2);gleam(0,-11,52,'#a4f22599');
   for(let j=0;j<11;j++)dot(n()*42-21,-n()*22,1+4*n(),'#d2ec6e','#415b32',1.2);
   for(let s of [-1,1])oval(s*34,-4,6,7,null,ink,3);
   if(fin)for(let i=-1;i<2;i++)arc(i*11,-17,i*12+11,-31,i*12-2,-45,'#e7ffb090',3)
  }else if(k==='alembic'){
   rect(-40,-10,80,42,'#482729',ink,2);rect(-40,-11,80,37,bark,ink,2);if(fin){for(const y of [0,13,24])line(dark,1,-39,y,38,y);for(const x of [-36,36])dot(x,21,1.6,ink)}
   rect(-24,-28,9,30,'#ac6939',ink);
   dot(-18,2,18,grad(-27,-13,27,'#fac071','#853d24',19),ink,2);oval(-25,-5,4,7,'#f8cb75');
   for(const l of [8,5])arc(-19,-23,-4,-52,25,-8,l===8?ink:cord,l);
   rect(21,-12,8,15,'#a0b79a',ink);
   dot(24,9,12,'#608775',ink,1.5);oval(24,12,9,5,tip);dot(19,5,3,'#d7f9c9')
  }else memorial(k,n,variant)
 }
 function memorial(k,n,variant){
  if(k==='tombstone'||k==='lone_crypt_door'||k==='weathered_statue'){
   const door=k==='lone_crypt_door',statue=k==='weathered_statue';
   rect(-34,9,68,18,'#535152',ink,2);rect(-34,5,68,10,'#aaa28b',ink,1.4);
   if(statue){
    shape([-24,8,-11,-30,2,-41,15,-29,23,8],'#918e8a',ink,1.8);
    shape([-18,6,-4,-22,2,6,6,-18,15,7],'#655d62');
    for(let s of [-1,1])limb(16*s,-20,s*2,-10,6,4,'#b1ab99');
    oval(0,-34,13,16,'#c0b89f',ink,1.8);shape([-9,-30,0,-42,9,-32,1,-23],'#444047',ink,1.1);
    line('#77716a',1.2,-6,-23,-15,-9,-9,1)
   }else if(door){
    rect(-36,-26,72,45,'#45363b',ink,1.8);oval(0,-24,30,22,'#33252c',ink,2);
    for(let i=-2;i<=2;i++)rect(9*i-4,-34+abs(i)*6,9,50-abs(i)*6,bark,ink,1.3);
    for(let s of [-1,1])for(let j=0;j<3;j++)rect(s*31-7,3-14*j,14,14,rock,ink,1.3);
    for(let j=-3;j<=3;j++)at(30*sin(.43*j),-23-23*cos(.43*j),.43*j,()=>rect(-7,-7,14,15,j?'#928680':'#c7b69e',ink,1.43));
    for(let j of [-11,6])rect(-23,j,46,5,'#655256',ink);
    dot(0,-4,5,ink,cord,1.8)
   }else{
    shape([-22,10,-22,-22,-15,-33,4,-38,19,-29,23,-17,23,10],'#878177',ink,1.8);
    line('#cdc5a8',1.6,-20,6,-20,-21,-13,-31,3,-36);
    for(let j=0;j<4;j++)line(dark,2,-11,-14+j*5,11-j*2,-14+j*5);
    line(ink,1,12,-32,4,-20,8,-18,5,-14)
   }
   if(fin)for(let i=0;i<8;i++)sprig(n()*63-32,21,-2+n(),12+n()*9,4,leaf,n)
  }else if(k==='candelabra'){
   oval(0,24,22,9,'#97622d',ink,2);limb(0,20,0,-15,5,3,'#c98439');
   for(let j of [-1,1,0]){
    let X=j*23,Y=j?-5:-20;
    if(j){arc(0,10,X,11,X,Y,ink,7);arc(0,10,X,11,X,Y,cord,4)}
    rect(X-8,Y-4,16,6,gold,ink);rect(X-4,Y-20,8,17,'#ffe9ac',ink);
    gleam(X,Y-23,53,'#ffbb4298');lance(X,Y-19,-1.6,16,9,'#ffb225','#a35326',1.2);dot(X,Y-24,3,'#fffac1')
   }
  }else if(k==='dust_sheet'){
   shape([-37,22,-23,-14,-15,-34,12,-39,21,-21,27,2,41,22,22,20,11,28,-3,23,-21,29],'#c5b5ac',ink,1.9);
   shape([-33,20,-16,-12,-19,17,-6,-12,-5,22,-19,25],'#93838a');
   shape([8,24,11,-24,19,2,21,18,29,17,26,19,19,18,14,25],'#847783');
   line('#fff0cf',2,-20,-15,-13,-32,10,-36,18,-20);
   if(fin){
    shape([-18,-22,-12,-32,10,-36,20,-17,2,-15,-14,-18],'#efe2c9ac');
    line('#e7dabe',1.5,-28,12,-18,-13,-20,18);
    line('#aa9396',.97,-5,15,-1,-11,5,9,13,23);
    line('#766472',1.1,-31,18,-21,24,-3,18,10,22,23,16,34,18);
    line('#eddecc',1.5,-28,18,-21,22,-4,16)
   }
  }else{
   for(let s of [-1,1])limb(13*s,6,24*s,31,4,3);
   if(k==='manor_mirror'){
    for(let [R,f] of [[34,bark],[30,cord],[26,grad(-23,-29,54,'#dbead4','#353447',38)]])oval(0,-8,R,R*1.26,f,ink,1.6);
    line('#fffeea78',6,-17,2,4,-36);line('#fffeeaad',1.8,-13,7,10,-32);
    line(ink,1.2,4,23,-2,3,8,-6,9,-22,21,-26);line(ink,.9,7,-5,14,1,24,-1)
   }else{
    for(let [R,f] of [[33,bark],[29,cord],[25,'#403039']])rect(-R,-11-R,2*R,R*2,f,ink,1.6);
    if(fin&&variant){
     // A stag in profile, set against the deep green of the estate.
     rect(-24,-35,48,48,grad(0,-34,45,'#344243','#202129'));
     shape([-12,13,-5,-6,-12,-14,-19,-14,-18,-19,-11,-20,-6,-24,4,-23,10,-9,17,13],'#ab7040',ink,1.22);
     shape([-11,12,-3,-4,-6,-13,2,-10,5,8],'#ead3a7');
     lance(3,-20,-.45,15,7,'#a76d41',ink,.89);
     for(let v of [-1,1]){
      line(cord,1.5,-1,-22,7*v,-28,14*v,-29,19*v,-33);
      line(cord,.99,10*v,-28,10*v,-33);line(cord,.99,6*v,-26,4*v,-33)
     }
     dot(-7,-20,1.56,ink);dot(-17,-18,1.5,ink)
    }else{
    oval(0,-18,13,17,'#231e2a',ink,1);oval(1,-18,8,11,'#b68964',ink,1);
    if(fin){
     shape([-11,-16,-13,-27,-2,-33,9,-24,11,-16,4,-22,-3,-25,-8,-18],'#271924');
     line('#e6b27a',.9,2,-17,3,-14,1,-14);line(ink,1,-4,-19,-2,-19);line(ink,1,3,-19,5,-19);
     line('#c9966f',1.4,-10,-12,-6,-7,1,-5,9,-10)
    }
    shape([-20,13,-17,0,-8,-9,0,-3,8,-9,17,0,20,13],'#832e38',ink,1.7);dot(0,1,3,gold);
    }
    if(fin){
     line('#f0d48661',.75,12,-35,6,-18,9,-10,1,10);
     for(let s of [-1,1])for(let v of [-1,1])dot(s*29,-11+v*29,2.42,gold,ink,.83);
     line('#e6b56b',1.4,-32,19,-32,-43,30,-43)
    }
   }
  }
 }
 const night=new Set('pumpkin_patch jack_o_lantern gourd_pile lantern_totem wicker_effigy scarecrow rail_fence hay_bale drained_husk feeding_stake alembic herb_rack cauldron weathered_statue tombstone lone_crypt_door lantern_post candelabra manor_mirror standing_portrait dust_sheet'.split(' '));
 function draw(d,top=false){
  const {kind:k,pos:{x,y},radius:r}=d,n=rand(seed(x,y)+9);
  if(!top&&!(fin&&k==='lantern_post'&&Joinery)){
   wash(x+r*.37,y+r*.48,r*1.33,r*1.11,ink+'af',-.48);
   oval(x+r*.12,y+r*.15,r*.85,r*.5,ink+'56')
  }
  at(x,y,0,()=>{
   c.scale(r/40,r/40);
   if(fin&&!top&&Joinery?.paint(c,k,0,d))return;
   if(fin&&!top){
    if(['tombstone','weathered_statue','taproot_gate','beehive','lantern_totem','scarecrow','wicker_effigy','cauldron','rusted_trowel','trellis_frame','feeding_stake','haven_stone'].includes(k))Patina.foot(c,k,'earth',0,7,38);
    if(['formic_mound','formic_vent','brood_stair','egg_clutch'].includes(k))Patina.foot(c,k,'shell',0,8,36)
   }
   if(top){
    if(fin&&orchard){const angle=n()*.55-.275;c.rotate(angle)}
    canopy(k,n)
   }else if(night.has(k)){
    if(fin){
     const angle=(n()-.5)*(k==='rail_fence'?.035:.195);
     c.rotate(angle);c.scale(1,.91);
     if(!manor)for(const m of [-1,1])for(let j=0;j<5;j++)lance(m*(21+n()*14),12+n()*14,-1.54+m*n(),7+n()*12,3,j%2?leaf:tip,ink,.58)
    }
    croft(k,n,(floor(x/112)+floor(y/125))%2===0)
   }else garden(k,n)
  })
 }
 function bottom(ds,pos){
  if(fin)ds=Craft.atelier(c,id,wood.paint,lo,mid,hi,rock).paint(ds);
  wood.bottom(ds.filter(d=>Wild.kinds.has(d.kind)&&!borrow.has(d.kind)&&(!locals.has(d.kind)||d.kind==='briarwood')));
  depths.bottom(ds.filter(d=>borrow.has(d.kind)),pos);
  for(const d of ds){
   const k=d.kind,n=rand(seed(d.pos.x,d.pos.y));
   if(fin&&k==='comb_wax')continue;
   if(k==='pot_cluster')coast.relic({...d,kind:'clay_pots'},n);
   else if(k==='cave_entrance')coast.sediment(d,n);
   else if(locals.has(k)&&!terrain.has(k)&&!borrow.has(k)&&k!=='briarwood')draw(d)
  }
 }
 function upperArt(ds,pos){
  wood.upperArt(ds,pos);
  for(const d of ds)if(crowns.has(d.kind)){
   if(fin&&pos)Sight.screen(c,d,pos,q=>atelier(q,id,phase,forms,D).upperArt([d]));
   else draw(d,true)
  }
 }
 return {under,bottom,upperArt}
}
function ledge(c,id,phase,x,y,r,gx,gy,N,S,W,E){
 const col='#'+shades[id].split(' ')[7],n=rand(seed(gx,gy));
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
return {atelier,kinds,crowns,terrain,shades}
})();
