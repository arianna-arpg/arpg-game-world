import { Wild } from './wild.js';
// Shared refined scenery. One world-space roll per footprint. No frame, camera
// or traversal-order input. The door normal is the direction of travel.
export const Craft=(()=>{
 const {PI,sin,cos,hypot,abs,max,min,floor,sqrt}=Math,T=2*PI;
 const own=new Set(('door lone_crypt_door tombstone clay_pots burial_urn pot_cluster kiln_urn rubble obsidian dead_tree barrow_mound cave_entrance brazier bone_pile bone_mound bone_cairn bone marrow_moult shallow_grave charnel_pit rib_arch ossuary_niche').split(' '));
 function gate(c,d,wood='#965235',trim='#a8a4a1'){
  const {door:q,pos:{x,y},radius:r}=d;
  const a=(d.dir??0)+PI/2,H=min(7,max(4,r*.21)),W=r;
  const ink='#211b27';
  c.save();c.translate(x,y);c.rotate(a);c.lineJoin='round';
  function strip(x,y,w,h,f,b){
   c.fillStyle=f;c.fillRect(x,y,w,h);
   if(b){c.lineWidth=b;c.strokeStyle=ink;c.strokeRect(x,y,w,h)}
  }
  const stud=(x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,T);c.fill()};
  strip(-W,-H*1.5,W*2,H*3,'#18132252');
  for(const s of [-1,1])strip(-W,H*1.22*s-1,2*W,1.5,'#eed8ae62');
  if(q?.broken){
   for(const s of [-1,1])for(let i=0;i<3;i++){
    const w=W*(.18+sin(i*13+s)*.112);
    strip(s<0?-W:W-w,-H+i*H*.67,w,H*.67,wood,1)
   }
  }else{
   c.save();c.translate(-W,0);
   if(q?.open)c.rotate(1.42);
   strip(0,-H+3,W*2,H*2,'#17131dd1');
   strip(0,-H,W*2,H*2,wood,1.8);
   const N=Math.max(4,Math.round(W*.2));
   for(let i=0;i<N;i++){
    const u=2*i*W/N;
    strip(u,-H+1,W*2/N,H*2-2,i%2?'#381d2a3a':'#ffcd7924');
    strip(u,-H,1,H*2,ink+'aa')
   }
   strip(0,-H+1,W*2,1.6,'#ffda94');
   strip(0,H*.5,W*2,H*.48,'#431f27b8');
   strip(0,-1.6,W*2,3.2,trim,1.1);
   for(let i=1;i<=3;i++){
    const t=W*i*.5;
    strip(t-2,-H,4,H*2,trim,1);stud(t,0,1.35,ink);stud(t-.3,-.55,.71,'#ffdb92')
   }
   stud(W*1.73,1,3.4,ink);stud(W*1.73,0,2.3,'#f1b453');stud(W*1.73,0,1.14,ink);
   if(q?.mode==='breakable'||q?.mode==='both'){
    for(const s of [.32,1.68]){
     strip(W*s-3,-H-1,6,H*2+2,'#545260',1.2);
     for(const side of [-1,1])stud(W*s,side*(H-2),1.23,'#efb673')
    }
    strip(W*.82,-3.1,.36*W,6.2,'#4c3434',1.25);stud(W,0,2.1,'#edb56b')
   }
   if(q?.mode==='switched'&&!q.open)strip(W*1.46,-H-1,5,H*2+2,'#ffc44a',1);
   c.restore()
  }
  for(const s of [-1,1]){
   strip(s*W-4,-H-3,8,H*2+6,'#605462',1.6);
   strip(s*W-3,-H-2,6,H*2,trim,1);strip(s*W-2,-H-1,4,1.4,'#fbe3b9');stud(s*W,0,1.64,ink)
  }
  c.restore()
 }
 // Same geometry in the floor bake and during the brief reflection.
 function glyph(c,s,t){
  const {x,y,r,a,wear,mark}=s;
  c.save();c.translate(x,y);c.rotate(a);c.lineCap='round';c.lineJoin='round';
  const p=new Path2D();
  const stroke=(...pts)=>{p.moveTo(pts[0]*r,pts[1]*r);for(let i=2;i<pts.length;i+=2)p.lineTo(pts[i]*r,pts[i+1]*r)};
  if(mark==='barrow'){
   // A weathered sheaf, cut with a short flat chisel.
   stroke(0,.76,0,-.42,0,-.8);
   for(const j of [-1,1]){
    stroke(0,.48,j*.47,.19,j*.61,-.05,j*.35,.02,0,.38);
    stroke(0,.02,j*.35,-.23,j*.4,-.47,j*.18,-.39,0,-.15);
    stroke(j*.76,-.01,j*.67,.35,j*.33,.71);
   }
  }else{
   stroke(-.76,0,0,-.87,.79,.01,.17,.66);
   stroke(-.48,.22,0,.84);
   if(mark===0)stroke(.37,-.05,0,.32,-.31,.03,0,-.4,.13,-.24);
   if(mark===1){stroke(-.42,.06,.21,-.19,0,-.48);stroke(0,-.1,0,.34)}
   if(mark===2)stroke(-.24,-.11,.29,.09,-.12,.21,0,.48);
   if(mark===3){stroke(-.33,.05,0,-.32,.27,0,0,.34);stroke(-.38,-.29,-.25,-.25)}
  }
  if(t==null){
   c.setLineDash([r*(.56+wear),1.1+wear*2,r*.64,1.1,r*1.31,.81+wear]);c.lineDashOffset=x%7;
   for(const [dx,dy,f,w] of [[.65,1.42,'#ecd6a585',2.28],[0,0,'#20171bc7',2.82],[0,.14,mark==='barrow'?'#826648a2':'#4f928baf',1.1]]){
    c.save();c.translate(dx,dy);c.strokeStyle=f;c.lineWidth=w;c.stroke(p);c.restore()
   }
  }else{
   const g=c.createLinearGradient(-r,0,r,0),k=t*1.62-.31;
   for(const [d,f] of [[-.29,'#63dcd200'],[-.13,'#66dccaac'],[0,'#efffe6'],[.11,'#80e6d8b2'],[.27,'#79dcd500']])g.addColorStop(min(1,max(0,k+d)),f);
   c.globalAlpha*=sin(PI*t);c.strokeStyle=g;c.lineWidth=1.66;c.shadowBlur=4;c.shadowColor='#a0f9de';c.stroke(p)
  }
  c.restore()
 }
 // Room paving is a separate bake after base terrain. Preserve its outline and
 // settle the local deposit across the boundary in world units, before walls.
 function floors(id,c,world,ox,oy,C){
  const damp=id==='durance'||id==='sewerworks'||id==='sunken_ruin',sandy=/buried|sands|riddle/.test(id);
  if(!damp&&!sandy&&!/catacombs|crypt|barrow|bull_maze|ordnance_yard/.test(id))return false;
  const [stone,dark,lime,dust]=damp?['#52635b','#202d32','#9ba187','#86965b']:sandy?['#a98463','#503839','#e0bb85','#daab6a']:['#666269','#272131','#afa496','#928076'];
  const {seed,rand,tone,noise,clamp}=Wild;
  const {wash,at,shape,line,flake,alpha}=Wild.atelier(c,'highland',3).paint;
  c.save();c.translate(-ox,-oy);c.lineJoin='round';
  for(const st of world.structures||[])for(const [style,rects] of [[st.floorStyle,st.floors],[st.courtyardFloorStyle,st.courtyards]]){
   if(!style)continue;
   for(const b of rects||[]){
    const {x,y,w,h}=b;
    if(x+w+58<ox||x>ox+C+58||y+h+58<oy||y>oy+C+58)continue;
    const n=rand(seed(x,y)+7),W=style==='tile'?30:47,H=style==='tile'?30:29;
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
    for(let j=0;j*H<h;j++)for(let i=-1;i*W<w;i++){
     const x0=x+i*W+(j%2&&W!==H?W*.5:0),y0=y+j*H;
     const Z=noise(x0/102,y0/96),a=clamp(min(x0+W*.5-x,x+w-x0-W*.5,y0+H*.5-y,y+h-y0-H*.5)/47);
     const u=x0+1,v=y0+1,L=W-2,R=H-2,k=1+n()**2*7;
     alpha((.34+.62*a)*(.64+Z*.39),()=>{
      shape([u,v+k,u+k,v,u+L-2,v,u+L,v+2,u+L,v+R-k*.4,u+L-k,v+R,u+1,v+R],tone(stone,n()*.26-.14)+'ce',dark,1.5);
      line(lime+'bb',1.18,u+1,v+R-2,u+1,v+k,u+k,v+1,u+L-2,v+1);
      if(n()<.34)line(dark+'b3',1,u+L*.3,v,u+L*.42,v+8,u+L*.39,v+14,u+L*.64,v+R);
      for(let j=0;j<9;j++)flake(u+L*n(),v+R*n(),n()*2.1,.88,n()<.5?dark+'89':lime+'b1',n,n()*T)
     })
    }
    c.restore();
    for(const [u,v,angle,length] of [[x,y,0,w],[x+w,y,PI*.5,h],[x+w,y+h,PI,w],[x,y+h,-PI*.5,h]])at(u,v,angle,()=>{
     for(let i=0;i<length;i+=8){
      const f=noise((u+cos(angle)*i)/62,(v+sin(angle)*i)/47),d=3+n()*10;
      wash(i,n()*16-5,d+9,8+20*f,damp?'#506b415e':dust+'50',n()-.5);
      if(n()<.14)wash(i,6,d+18,11+n()*32,damp?'#68914b66':dust+'87',n()*2-1);
      for(let k=0;k<13;k++){
       const y=n()**2*31-7;
       flake(i+12*n(),y,n()**3*3+.44,n()*1.57+.36,k%3?dust+'b9':k%2?lime+'96':dark+'6d',n,n()*PI)
      }
     }
    })
   }
  }
  c.restore();return true
 }
 function atelier(c,id,P,lo,mid,hi,stone){
  const {rand,seed,tone,mix,clamp,noise}=Wild;
  const {shape,path,finish,line,oval,dot,at,wash,flake,alpha,lance,limb}=P;
  const ink='#251b27',ivory='#f2e0b7',bone='#b99778',gold='#e9af5d';
  const calcareous=/sand|buried|riddle|desert|courtland/.test(id),green=/crypt$|mire|mourn|hedge/.test(id)&&id!=='lone_crypt';
  const mineral=calcareous?'#cca570':id==='lone_crypt'?'#726781':stone;
  function grad(x,y,u,v,...cols){const g=c.createLinearGradient(x,y,u,v);cols.forEach((z,j)=>g.addColorStop(j/(cols.length-1),z));return g}
  function arc(x,y,u,v,X,Y,f,w){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,X,Y);finish(null,f,w)}
  function box(x,y,w,h,f,s=ink,t=1.4){shape([x,y,x+w,y,x+w,y+h,x,y+h],f,s,t)}
  function lump(x,y,r,h,n,col){
   const m=5+floor(n()*3),a=n()*T;
   const p=Array.from({length:m},(_,j)=>{
    const u=a+j*T/m;return [x+cos(u)*r*(.78+n()*.33),y+sin(u)*h*(.74+n()*.4)]
   });
   const q=p.map(([u,v])=>[x+(u-x)*.85-r*.1,y+(v-y)*.78-h*.42]);
   path(p,tone(col,-.41),tone(col,-.69),min(1.6,r*.15));
   for(let j=0;j<m;j++){
    const k=(j+1)%m;
    if(p[k][0]<p[j][0])path([p[j],p[k],q[k],q[j]],tone(col,-.23+n()*.16),tone(col,-.54),.52)
   }
   path(q,col,tone(col,-.49),.65);const top=q.findIndex(e=>e[1]===min(...q.map(p=>p[1])));
   line(tone(col,.37),min(1.44,r*.17),...q[(top+m-1)%m],...q[top],...q[(top+1)%m])
  }
  // Match the bestiary's domed cranium, pinched forward jaw, cleft and
  // outward eye pits. Remains have no light in their sockets.
  function skull(x,y,r,a=0){
   at(x,y,a,()=>{
    c.scale(r/10,r/10);
    shape([-4,5,-4,10,-2,13,3,13,5,9,4,5],bone,ink,1.32);
    c.beginPath();c.moveTo(0,-10);c.bezierCurveTo(9,-10,11,-3,7,4);
    for(const p of [[8,6],[5.4,8.7],[3.3,7.5],[2,9.3],[-2,9.3],[-3.3,7.5],[-5.4,8.7],[-8,6],[-7,4]])c.lineTo(...p);
    c.bezierCurveTo(-11,-2,-9,-10,0,-10);finish(grad(-4,-7,5,10,'#fff1cb',ivory,bone),ink,1.32);
    arc(-7,2,0,-2,7,2,bone,1.1);line(bone,.85,1,-10,-1,-6,1,-6,-.4,-3);
    for(const j of [-1,1]){
     shape([j*.84,4,j*4,1.6,j*6,2,j*5.2,5.4,j*2.3,6],ink);
     line(ink,.7,j*1.35,10,j*1.45,12.8)
    }
    shape([-1.12,8.4,0,6,1.12,8.4],ink);arc(-7,-4,-5,-8,-2,-8,'#fff7da',1.16)
   })
  }
  function shaft(x,y,l,a,t=1,col=ivory){
   at(x,y,a,()=>{
    c.scale(l/15,t);
    const p=[-15,0,-16,-2,-14,-3.5,-12,-3,-10,-1.5,5,-1.2,11,-1.9,13,-3.5,16,-2.7,15,-.4,16,1.4,14,3.5,10,1.8,3,1.8,-9,1.4,-13,3.6,-16,2];
    shape(p,grad(0,-2,0,3,col,col,bone),ink,1.25);line('#fff5cebb',.73,-10,-.68,10,-.54)
   })
  }
  function rib(x,y,a,s,n){
   at(x,y,a,()=>{
    c.scale(s,s);
    for(let i=-2;i<=2;i++){
     const y=i*5,L=13-i*i*.98;
     for(let j of [-1,1]){
      if(i===2&&n()<.4)continue;
      for(const [w,f] of [[5,ink],[3.1,bone],[1.8,ivory]])arc(0,y-2,j*L*1.48,y-6,j*L*.8,y+6,f,w)
     }
    }
    for(let i=-2;i<=2;i++)oval(0,i*5-2,3,3.4,ivory,ink,1)
   })
  }
  function heap(n,pit,mound){
   const spin=n()*T,f=.52+.36*n(),m=mound?32:pit?38:11+floor(n()*6);
   wash(1,6,45,31,ink+'e2');
   if(pit){
    const P=Array.from({length:21},(_,j)=>[cos(j*.299)*(28+n()*6),sin(j*.299)*(20+n()*5)]);
    path(P,grad(0,-24,0,13,'#62373b','#1a101c','#050412'),lo,2);
    arc(-19,-8,-5,-20,19,-7,'#372531',2.5)
   }
   for(let i=0;i<m;i++){
    const a=spin+i*2.401,R=pit?26+5*n():sqrt(1-i/m)*22*(.66+.42*n());
    const X=cos(a)*R,Y=sin(a)*R*(pit?.76:f)-(pit?0:i/m*(mound?16:6));
    const L=5+n()*8;
    if(i%7===0&&!pit)rib(X,Y,n()*T,.45+n()*.28,n);
    else shaft(X,Y,L,pit?a+PI*.5+(n()-.5)*.7:spin+(n()-.5)*2.35,.5+n()*.51,i<m*.55?'#c6aa85':ivory)
   }
   const mSkull=pit?3:mound?3+floor(n()*3):1+floor(n()*2);
   for(let j=0;j<mSkull;j++){
    const a=j*T/mSkull+spin,R=pit?26:mSkull===1?4:10+n()*7;
    skull(cos(a)*R,sin(a)*R*(pit?.75:.82)-(pit?0:mound?11:6),pit?5+n()*2:6+n()*3.6,(n()-.5)*2.8)
   }
  }
  function remains(k,n,d){
   if(k==='bone_pile'||k==='charnel_pit'||k==='bone_mound')return heap(n,k==='charnel_pit',k==='bone_mound');
   if(k==='bone')return at(0,0,d.rot||d.dir||n()*PI,()=>shaft(0,0,29,0,1.75));
   if(k==='marrow_moult'){
    rib(-4,0,n()-.4,1.21,n);
    for(let i=0;i<6;i++)shaft(n()*52-26,n()*21-6,3+n()*5,n()*T,.54);
   }else if(k==='bone_cairn'){
    wash(3,7,40,28,ink+'bf');
    const steps=3+floor(n()*3),lean=n()*3-1.5;
    for(let i=0;i<steps;i++){
     const x=n()*10-5+i*lean,y=10-i*7;
     lump(x,y,27-i*3.8,10-i*.82,n,mix(mineral,bone,n()*.34));
     if(i%2===0)shaft(x-1,y+2,22-i*2.6,n()*.45-.29,.94)
    }
    skull(steps*lean,6-steps*7,8+n()*3.5,n()*1.74-.87);
    if(n()<.6)shaft(6,17,17,-.34,.85)
   }else if(k==='shallow_grave')at(0,0,d.dir??(d.rot||n()*.92-.46),()=>{
    wash(0,1,36,52,'#352329ed');box(-16,-29,32,58,'#6b4731','#382a29',1.4);
    box(-13,-24,26,49,'#302026');rib(0,1,-.08,.69,n);skull(-1,-15,7,n()*1.7-.85);
    for(const j of [-1,1]){
     shaft(j*4,18,7,PI/2+j*.18,.62);shaft(10*j,4,8,1.5,.61)
    }
    for(let i=0;i<65;i++)flake((i%2?1:-1)*(10+n()*12),n()*66-33,1+6*n(),2+n()*3,i%3?'#72513e':'#aa8764',n,n()*T);
    for(let i=0;i<8;i++)flake(n()*21-10,16+n()*12,n()*5,2,'#624936',n,n()*T)
   });
   else if(k==='rib_arch'){
    wash(0,5,47,21,ink+'b9');
    for(let j of [-1,1]){
     lump(j*26,4,10,6,n,mineral);
     for(let i=2;i>=0;i--){
      const x=j*(17+7*i),y=6-i*4;
      for(const [w,f] of [[7.4,ink],[5.6,bone],[3.2,ivory]])arc(x,y,x+j*4.7,-17-i*8.3,0,-18-i*6,f,w);
      oval(x,y,4.2,3.2,ivory,ink,1)
     }
    }
    for(let i=0;i<4;i++)oval(0,-30+i*4,4.5,3.2,bone,ink,.95);
    skull(0,-30,8.6,-.08)
   }else if(k==='ossuary_niche'){
    wash(3,5,45,23,ink+'b8');box(-27,-38,54,48,tone(mineral,-.32));
    for(let j=0;j<2;j++){
     const y=-34+20*j;
     box(-21,y,42,16,ink);
     for(let i=-1;i<=1;i++)skull(i*13,y+6,6.44,n()*.65-.32);
     box(-26,y+16,52,4,mineral,ink,.95);
     line(tone(mineral,.5),1,-25,y+16,25,y+16)
    }
    lump(0,-39,32,7,n,mineral);box(-30,6,60,7,mineral);
    for(const j of [-1,1]){
     box(j*22-2,-49,4,8,ivory,ink,.89);wash(j*22,-52,17,16,'#ffb94591');oval(j*22,-52,2.2,4,'#ffde88')
    }
   }
  }
  function threshold(k,n){
   const turf=k==='barrow_mound',crypt=k==='lone_crypt_door';
   const turfCol=mix(mid,'#63793d',.72),col=turf?turfCol:mineral;
   wash(2,3,53,42,lo+'ce');wash(-5,-14,51,36,(turf?tone(col,.18):lo)+'a3');
   if(!turf){
    // Build a shoulder of stone over the cut and bury both ends in scree.
    for(let j=-4;j<=4;j++){
     const x=j*7+3*n(),y=-21+(j*j)*.92;
     lump(x,y,7+7*n(),6+n()*8,n,mix(mineral,lo,.23+n()*.29))
    }
   }
   for(let i=0;i<42;i++){
    const a=n()*T,x=cos(a)*30,y=sin(a)*23-8;
    wash(x,y,11+n()*17,13,tone(col,n()*.35-.26)+(turf?'72':'26'));
    if(a<PI&&abs(x)<16)continue;
    if(turf){
     flake(x,y,9,4,n()<.5?'#75915b91':'#3e573877',n,a);
     for(let s=-1;s<2;s++)lance(x,y,-1.48+s*.42,n()*7+2,2.6,s?'#5b783c':'#a8b85f')
    }else if(i%2===0)lump(x,y,2+n()*5,1.6+n()*3,n,col)
   }
   if(turf){
    for(let j=0;j<48;j++){
     const x=n()*51-26,y=-15-n()*16;
     flake(x,y,4+n()*3,2,n()<.63?'#91ac6389':'#435f3b85',n,-.18);
    }
   }
   const rim=crypt?22:turf?21:26;
   for(let j=-5;j<=5;j++){
    const a=j*.325,v=n()*4+(turf?4:9);
    lump(sin(a)*rim,4-cos(a)*19,5+.47*v,v*.91,n,tone(mineral,n()*.36-.21))
   }
   c.beginPath();c.moveTo(-rim*.83,9);c.bezierCurveTo(-rim*.8,-21,rim*.72,-23,rim*.82,9);
   c.lineTo(11,21);c.lineTo(-10,21);c.closePath();finish(grad(0,-14,0,22,'#080711','#171420','#362531','#564337'));
   for(let j=0;j<5;j++){
    const y=4+j*4;
    shape([-11-j,y,10+j,y,12+j,y+3,-12-j,y+3],mix('#241c28',mineral,j*.21));
    line(mix('#41323a',tone(mineral,.38),j*.22),1.1,-11-j,y,11+j,y)
   }
   for(const s of [-1,1]){
    if(turf||crypt){
     box(s*18-4,-6,8,18,grad(0,-4,0,12,mineral,lo));
     box(s*18-5,-8,10,7,tone(mineral,.21))
    }else lump(s*23,9,8,10,n,mineral);
    for(let j=0;j<18;j++)flake(s*(15+n()*19),10+n()*15,1+n()*4,n()*2+1,j%2?col:tone(col,.19),n,-.4)
   }
   for(let j=0;j<48;j++){
    const side=n()<.5?-1:1,x=side*(17+n()*24),y=n()*32-12;
    if(n()<.4)lump(x,y,1+n()*3,1+n()*2,n,mix(mineral,mid,.52));
    else flake(x,y,n()*7+2,2.2,mix(mid,lo,n()*.47)+'b7',n,n()*2.2);
    if(green&&j%4===0)lance(x,y,-1.15-n(),4+n()*6,3,'#798858')
   }
   if(crypt){
    gate(c,{pos:{x:0,y:1},radius:17,dir:-PI/2,door:{mode:'switched'}},'#694036','#c49a63');
    box(-24,-15,48,8,mineral);line(tone(mineral,.58),1.5,-23,-14,23,-14)
   }else if(turf){
    for(let j=-5;j<=5;j++)at(sin(j*.28)*19,2-cos(j*.28)*16,j*.28,()=>{
     shape([-3,-4,3,-4,2.4,4,-2.4,4],grad(0,-5,0,5,tone(mineral,.4),mineral,lo),ink,.85)
    });
    for(let j=0;j<20;j++){
     const x=n()*44-22; lance(x,-18+x*x*.026,-1.96+n()*.9,3+n()*8,2.7,n()<.4?'#afbd6d':'#596f36')
    }
   }else for(let j=0;j<5;j++){
    const x=n()*27-14;lance(x,-15+x*x*.019,PI*.53,3+n()*6,5,tone(mineral,-.48),ink,.76)
   }
  }
  function stonework(k,n){
   if(k==='obsidian'){
    const lean=n()-.5,m=3+floor(6*n());
    wash(4,2,48,34,'#271331cd');
    for(let j=0;j<15;j++){
     const a=n()*T,u=cos(a)*(11+n()*21),v=sin(a)*(7+n()*14);
     lump(u,v,2+n()*7,1+n()*4,n,'#55425f')
    }
    for(let i=0;i<m;i++){
     const u=n()*36-18,v=-12+25*i/m,H=11+n()*18+(i===1?16:0),R=min(12,4+H*n()*.35);
     at(u,v,lean*.56+u*.04+(n()-.5)*.65,()=>{
      const tip=n()*R-R*.48,z=n()*H*.27;
      shape([-R,1,-R*.77,-H*.64,tip,-H,R,-H*.76+z,R*.74,0,0,5],grad(-R,0,R,0,'#775376','#282339','#151625'),ink,1.64);
      shape([-R,1,-R*.77,-H*.64,tip,-H,1,-H*.46,0,5],'#463651');
      shape([-R*.77,-H*.64,tip,-H,R,-H*.76+z,1,-H*.46],'#806084');
      line('#f6b996',1.1,-R,-3,-R*.77,-H*.64,tip,-H);
      line('#ac7b9b',.87,1,-H*.46,0,4)
     })
    }
   }else if(k==='rubble'){
    const small=id==='lone_crypt',s=small?.56:.9,roll=n()*T;
    const c0=mix(mid,mineral,small?.62:.86);
    const bits=[];
    for(let j=0;j<3;j++){
     const a=roll+j*2.19,L=n()*22;
     for(let i=0;i<7+n()*4;i++){
      const b=n()*T,R=n()*14;
      bits.push([L*cos(a)+R*cos(b),(L*sin(a)+R*sin(b))*.7,s*(i===0?7+n()*6:1.4+5*n()**2)])
     }
    }
    for(const [x,y,r] of bits.sort((a,b)=>a[1]-b[1])){
     wash(x,y+1,r*1.87,r*1.4,lo+'ab');
     lump(x,y,r,r*(.49+n()*.48),n,tone(c0,n()*.25-.11))
    }
   }else{
    const h=21+n()*21,w=10+9*n(),m=floor(5*n()),q=tone(mineral,n()*.24-.09);
    wash(4,3,39,24,ink+'ce');
    at(0,0,n()*.38-.19,()=>{
     const p=m===0?[-w,4,-w,-h+6,0,-h-5,w,-h+6,w,4]:
      m===1?[-w,4,-w,-h,2,-h,0,-h+6,6,-h+4,w,-h+9,w,4]:
      m===2?[-6,3,-6,-h*.52,-w,-h*.52,-w,-h*.85,-6,-h*.85,-6,-h-6,6,-h-6,6,-h*.85,w,-h*.85,w,-h*.52,6,-h*.52,6,3]:
      [-w,4,-w,-h+8,-w*.68,-h,0,-h-3,w*.63,-h,w,-h+9,w,4];
     at(3,3,0,()=>shape(p,tone(q,-.5),ink,1.5));shape(p,grad(-6,-h,6,3,tone(q,.39),q,tone(q,-.4)),ink,1.6);
     line(tone(q,.6),1.28,-w+2,m===2?-h*.55:-h+12,-w+2,m===2?-h*.78:-h+8,...p.slice(4,6));
     if(m!==2)for(let j=0;j<3;j++)line(lo,1.16,-w*.46,-h*.57+j*4,w*(.24+n()*.29),-h*.57+j*4);
     if(m===4||m===1)line(lo,1,w,-11,w*.58,-7,w*.76,-4,w*.42,0);
     if(m===3)skull(0,-h*.83,4)
    });
    lump(0,7,w+7,6,n,tone(q,-.11));
    for(let i=0;i<16;i++)flake(n()*48-24,7+n()*6,n()*6,2,green?i%2?'#779055':'#506943':q,n,n()*T)
   }
  }
  function snag(n){
   wash(5,4,44,28,ink+'ab');
   const wood=/char|cinder|wyrm|hell/.test(id)?'#594342':'#735446';
   for(let j=0;j<7;j++){
    const a=j*T/7+n()*.4,R=19+n()*17;
    limb(cos(a)*11,sin(a)*7,cos(a)*R,sin(a)*R*.68,4,.35,wood);
    limb(0,0,cos(a)*12,sin(a)*8,8,4,wood)
   }
   function fork(x,y,a,l,r,depth){
    const u=x+cos(a)*l,v=y+sin(a)*l,b=a+(n()-.48)*1.1;
    const X=u+.7*l*cos(b),Y=v+.7*l*sin(b),w=depth?r*.6:.18;
    if(depth){
     fork(X,Y,b+(n()-.48)*1.16,l*.77,w,depth-1);
     fork(u,v,b+(n()<.5?-1:1)*(.74+n()*.51),l*.72,w*.68,depth-1)
    }
    limb(u,v,X,Y,r*.76,w,tone(wood,.16));limb(x,y,u,v,r,r*.76,wood);
    if(depth>1)line('#c89969',1.22,x-1,y,u-1,v,X,Y)
   }
   const bend=n()*18-9;
   for(let j=-2;j<=2;j++)fork(bend,-22,-1.67+j*.76+n()*.55,9+n()*5,2.36+n()*1.46,2);
   fork(bend*.41,-10,2.4+n()*.2,8+n()*3,2.8,1);
   limb(0,2,bend,-23,9,6,wood);oval(bend,-24,6,4,'#bf916a',ink,1);oval(bend,-24,4,2.7,ink);
   line('#c0936b',1.7,-4,3,bend-3,-16,bend-5,-23);oval(bend*.41,-9,2.1,4,ink,'#a57e59',1)
  }
  function pots(k,n){
   const kiln=k==='kiln_urn',urn=kiln||k==='burial_urn';
   const clay=urn?kiln?'#993d29':'#48525e':calcareous?'#b15e34':'#ad5739';
   const a=n()*T;
   const pots=urn?[[0,0,23]]:Array.from({length:3},(_,i)=>{
    const u=a+T*i/3;return [cos(u)*18,sin(u)*16,10+3.5*n()]
   });
   for(const [x,y,r] of pots)wash(x+4,y+4,r*1.54,r*1.42,ink+'ef');
   for(const [x,y,r] of pots.sort((a,b)=>a[1]-b[1]))at(x,y,0,()=>{
    const col=tone(clay,n()*.22-.11),lip=urn?gold:'#edac6e',m=urn?.53:.66;
    if(urn)for(const s of [-1,1])oval(s*.9*r,-2,6,9,null,gold,2.3);
    oval(0,1,r,r*.92,grad(-r,-r,r*.69,r,lip,col,tone(col,-.55)),ink,1.6);
    oval(0,-r*.14,r*.91,r*.79,null,lip,1.15);
    oval(0,-r*.28,r*m,r*m*.86,lip,ink,1.25);
    oval(0,-r*.28,r*m*.8,r*m*.67,urn?kiln?'#ff8036':'#333749':'#391e24',tone(col,-.44),1);
    if(urn){
     oval(0,-r*.32,r*.34,r*.29,col,gold,1.3);dot(0,-r*.38,4.1,gold,ink,1);
     for(let j=-2;j<=2;j++)dot(j*6,13-j*j,1.37,gold)
    }else arc(-5,-2,0,1,5,-2,'#824734',1.4);
    arc(-r*.93,0,-r*.86,-r*.63,-r*.39,-r*.77,'#ffe5b2ad',1.68)
   })
  }
  function fire(n){
   wash(0,-3,88,76,'#ffac3866');wash(0,0,46,44,'#ff792e85');
   for(const x of [-1,1])for(const y of [-1,1]){
    line(ink,6,11*x,9*y,20*x,18*y);line('#ac7446',2,11*x,9*y,20*x,18*y)
   }
   oval(0,1,24,21,'#412536',ink,2);
   for(let j=-2;j<=2;j++)line('#d08a4c',2,j*9,4,j*7,19-j*j);
   oval(0,-5,24,17,'#411b27',gold,2.25);
   for(let j=0;j<28;j++){
    const a=n()*T,R=sqrt(n())*18;dot(R*cos(a),-5+sin(a)*R*.71,1+n()*2.4,j%2?'#e65320':'#ffae3f')
   }
   for(let j=-2;j<=2;j++)at(j*6,-3+n()*3,0,()=>{
    const h=18+n()*7-abs(j)*4;
    shape([-5,-1,-4,-h*.69,0,-h*.44,3,-h,6,-6,2,0],grad(0,0,0,-h,'#ffec89','#ff8d2f','#e23a16'),'#d54820',.9);
    lance(0,0,-1.47,h*.61,4,'#fff9b2')
   });
   arc(-22,2,1,22,22,2,ink,4);arc(-22,1,1,21,22,1,gold,1.62)
  }
  function piece(d){
   const {kind:k,pos:{x,y},radius:r}=d,n=rand(seed(x,y));
   if(k==='door')return gate(c,d,/aether/.test(id)?'#b67049':calcareous?'#ae693d':'#844634',/aether|king|buried/.test(id)?gold:tone(mineral,.46));
   at(x,y,0,()=>{
    c.scale(r/32,r/32);c.lineJoin=c.lineCap='round';
    if(k==='barrow_mound'||k==='cave_entrance'||k==='lone_crypt_door')threshold(k,n);
    else if(k==='rubble'||k==='obsidian'||k==='tombstone')stonework(k,n);
    else if(k==='dead_tree')snag(n);
    else if(k==='brazier')fire(n);
    else if(/urn|pot/.test(k))pots(k,n);
    else remains(k,n,d)
   })
  }
  function paint(ds){
   for(const d of ds)if(own.has(d.kind))piece(d);
   return ds.filter(d=>!own.has(d.kind))
  }
  // Shared block edges give irregular courses without holes at camera boundaries.
  function pave(b,light,marks){
   const maze=id==='bull_maze',king=id==='kings_barrow',riddle=id==='riddle_vault',sand=id==='sepulcher_sands',damp=id==='durance',cat=id==='catacombs',ruin=id==='sunken_ruin',basilica=id==='basilica_floor';
   const w=maze?57:cat?68:riddle?87:king?92:sand?96:ruin?53:damp?61:basilica?75:74;
   const h=maze?28:king||riddle?63:sand?56:cat?37:ruin?34:basilica?53:44;
   const course=j=>j*h+noise(31.7,j*7)*h*.43;
   for(let j=floor(b.y/h)-2;j<=(b.y+b.h)/h+1;j++){
    const y=course(j),v=course(j+1)-y;
    const seam=i=>w*(i+noise(88,j*19)*.69+(noise(i*17,j*8)-.5)*.48);
    for(let i=floor(b.x/w)-2;i<=(b.x+b.w)/w+1;i++){
     const x=seam(i),u=seam(i+1)-x,z=rand(seed(i,j)+1394);
     const wet=noise(x/153,y/115),wear=noise(x/213+2,y/146+.4);
     if(ruin&&wet<.37)continue;
     const chip=()=>1+z()**3*min(v*.3,13);
     const l=chip(),r=chip(),e=chip(),k=chip();
     const p=[x+1,y+l,x+l,y+1,x+u-r,y+1,x+u-1,y+r,x+u-1,y+v-e,x+u-e,y+v-1,x+k,y+v-1,x+1,y+v-k];
     const f=tone(mid,(z()-.5)*.41+(wet-.5)*.24);
     const strength=clamp(.17+wear*.95+(z()-.5)*.33,.17,.93);
     const X=x+u/2,Y=y+v/2;
     alpha(strength,()=>{
      shape(p,f+'95',lo+'c3',1.58);
      line(hi+'b9',1.3,x+2,y+v-k,x+2,y+l,x+l,y+2,x+u-r,y+2);
      line(lo+'a8',1,x+k,y+v-2,x+u-e,y+v-2,x+u-2,y+v-e);
      if(z()<.31){
       const t=x+u*(.25+.52*z()),q=(z()-.5)*v;
       line(lo+'b6',1.12,t,y,t+q*.58,y+v*.27,t+q*.36-3,y+v*.36,t+q,y+v*(.6+.4*z()));
       if(z()<.58)line(lo+'8c',.82,t+q*.58,y+v*.27,t+7,y+v*.32,t+12,y+v*.45)
      }
      if(z()<.18)line(hi+'88',.82,x+4,y+l+1,x+u*.29,Y-2,X+2,Y+1,x+u-3,y+v-e-3);
      if(z()<.45)for(let j=0;j<4;j++)flake(x+z()*l,y+z()*l,z()*4,1.31,z()<.57?hi+'8d':lo+'a7',z,z()*T);
      if(damp&&wet>.49){
       wash(X,Y,u,v,'#2b594579');
       for(let j=0;j<12;j++)flake(x+z()*u,y+z()*7,z()*6,2,j%2?'#648452':'#2c4231',z,z())
      }
      if(king||riddle){
       const pick=rand(seed(i,j)+990);
       if(king&&pick()<.265||riddle&&wet>.49&&pick()<.67){
        const cut={x:X,y:Y,r:min(u,v)*.345,a:king?0:floor(pick()*4)*PI*.5,wear:pick(),mark:king?'barrow':floor(pick()*4)};
        glyph(c,cut);
        if(riddle)marks?.push(cut);
        for(let m=0;m<17;m++)flake(X+(pick()-.5)*cut.r*2,Y+(pick()-.5)*cut.r*2,pick()*3+.5,pick()*1.7+.43,f+'9e',pick,pick()*PI)
       }
       if(king){
        const spot=x+pick()*u;
        if(pick()<.57)line(lo+'b5',1.67,spot,y,spot-6,y+12,spot+1,y+19,spot-7,y+36);
        if(pick()<.64)for(let j=0;j<19;j++){
         const dx=pick()*u,dy=pick()**2*14;
         flake(x+dx,y+dy,1+4*pick(),2,j%3?'#877749a3':'#505636b8',pick,pick()*2)
        }
        wash(spot,y,u*.71,v*.4,pick()<.5?'#1233327f':'#8c714059')
       }
      }else if(basilica&&z()<.43){
       const a=min(u,v)*.31;
       shape([X-a,Y,X,Y-a,X+a,Y,X,Y+a],lo+'4e',light+'a9',1.6);
       for(let j=0;j<4;j++)at(X,Y,j*PI/2,()=>lance(0,0,0,a*.74,a*.34,light+'99'))
      }else if(cat&&j%6===0||sand&&z()<.31||basilica){
       for(const d of [4,8])line(light+'8b',1.05,x+l,y+d,x+u-r,y+d)
      }else if(maze&&j%5===0){
       line(light+'ce',1.9,x+3,Y+4,X-9,Y+4,X-9,Y-6,X+9,Y-6,X+9,Y+5,X+2,Y+5)
      }
     })
    }
   }
   // Scuffed thoroughfares and deposits cross the joints.
   for(let i=floor(b.x/124)-2;i<=(b.x+b.w)/124+2;i++)for(let j=floor(b.y/94)-2;j<=(b.y+b.h)/94+2;j++){
    const z=rand(seed(i,j)+739),x=i*124+z()*108,y=j*94+z()*87;
    const col=damp?'#668040':calcareous?'#d69355':hi;
    wash(x,y,80+z()*105,22+z()*54,z()<.49?lo+'3d':col+'37',z()*2);
    if(z()<.45)for(let m=0;m<22;m++){
     flake(x+z()*72-36,y+z()*16-8,z()*4,1.2,m%2?lo+'7c':col+'7d',z,z()*T)
    }
   }
  }
  return {paint,piece,skull,shaft,rib,lump,pave}
 }
 return {atelier,gate,own,glyph,floors}
})();
