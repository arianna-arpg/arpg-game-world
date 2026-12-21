import { scatter } from './scatter.js';
import { Wild } from './wild.js';
// Signed bank distance, surface light and partly submerged silhouettes.
export const Tides=(()=>{
const {min,max,hypot,sin,cos,abs,PI,floor,round,sqrt}=Math,T=PI*2;
const kinds=new Set(['sea_rock','sunken_log','sunken_stone']);
const liquid=new Set(['water','tide_pool','swamp','bog','rimstone_pool']);
const palette={
 beach:'f7edd1 63d6c1 216b8b',strand:'e9efd1 6bc6b9 2b6783',peninsula:'f6eece 62d6b5 216d91',brine_flats:'e3e5be 7ac5b4 286785',
 drowned_margin:'d2edd1 56b5ae 163760',mangrove_tangle:'bbcb88 649f83 21535c',mire:'b6c975 729667 244947',marsh:'bbce87 5c9b87 244f59',
 deepsea:'91dacf 2993a4 123456',marine_trench:'a2ddd7 2b8ba5 132c53',rime_gallery:'d9faff 70b6d9 214372',
 depths:'c8ebe0 53adb1 253a66',tide_pool:'fff5cb 6bd7c4 256879',rimstone_pool:'f2efd5 83d6cd 316987'
};
const colors=id=>(palette[id]||'cbe2c6 65b4ae 225477').split(' ').map(t=>'#'+t);
function surface(c,id,b,ds,kind,phase=0){
 if(!ds.length)return;
 const {mix,clamp,smooth,noise,rand,seed}=Wild;
 const ocean=id==='deepsea',pool=kind!=='water',shelf=pool?7:21;
 const [edge,a,z]=colors(pool?kind:id);
 const S=ocean?1:b.w<315||id==='desert'&&b.w<=500?2:1,w=Math.ceil(b.w*S),h=Math.ceil(b.h*S),F=new Float32Array(w*h).fill(ocean?96:-24);
 // Build the bank from the union, keeping the thin gaps between separate channels.
 if(!ocean){
  for(const d of ds){
   const x=(d.pos.x-b.x)*S,y=(d.pos.y-b.y)*S,r=d.radius*S,pad=12*S;
   for(let v=max(0,floor(y-r-pad));v<min(h,y+r+pad);v++)for(let u=max(0,floor(x-r-pad));u<min(w,x+r+pad);u++){
    const i=v*w+u,s=r-sqrt((u-x)**2+(v-y)**2),q=F[i],l=max(0,9-abs(s-q));
    F[i]=max(q,s)+l*l/36
   }
  }
  // Only propagate depth inside the bank. Outside the stamped apron
  // the negative sentinel would otherwise erode a rectangular notch.
  for(let i=0;i<F.length;i++)if(F[i]>1)F[i]=130*S;
  for(let y=1;y<h;y++)for(let x=1;x<w-1;x++){let i=x+y*w;if(F[i]<=1)continue;F[i]=min(F[i],1+min(F[i-1],F[i-w]),1.414+min(F[i-w-1],F[i-w+1]))}
  for(let y=h-2;y>=0;y--)for(let x=w-2;x>0;x--){let i=x+y*w;if(F[i]<=1)continue;F[i]=min(F[i],1+min(F[i+1],F[i+w]),1.414+min(F[i+w-1],F[i+w+1]))}
 }
 const ramp=Array.from({length:141},(_,i)=>{
  const f=parseInt((i<shelf?mix(edge,a,smooth(i/shelf)):mix(a,z,smooth(clamp((i-shelf)/(pool?18:86))))).slice(1),16);
  return [f>>16,f>>8&255,f&255]
 });
 const tile=document.createElement('canvas');tile.width=w;tile.height=h;
 const g=tile.getContext('2d'),im=g.createImageData(w,h),p=im.data;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=i+j*w;if(F[k]<-10)continue;
  const x=i/S+b.x,y=j/S+b.y,f=noise(x*.023,y*.027),e=noise(x*.115,y*.125);
  const d=F[k]/S+(f-.5)*6+(e-.5)*2.1;
  if(d<0){p[k*4]=81;p[k*4+1]=70;p[k*4+2]=49;p[k*4+3]=110*clamp(1+d*.12);continue}
  const v=y+5*sin(.044*x+.019*y+phase)+9*f,u=x+7*sin(.07*y+phase)+13*f;
  const n=noise(u*.031,v*.087),wave=sin(v*.37+phase*2+n*4+.066*x);
  const caustic=abs(sin(u*.205+phase)+cos(v*.254+sin(.13*u)+phase));
  const streak=clamp((.23-caustic)*5)*(12+20*(1-clamp(d*.012)));
  const lip=abs(d-3.4-1.8*sin(y*.12+x*.1+phase)-1.6*n);
  const foam=(d<1.2||lip<1.15&&e>.28||abs(lip-5)<.74&&n>.53)?54:0;
  const light=streak+(f-.5)*23+(n-.5)*19+wave*4+foam+clamp((wave-.89)*9)*max(0,n-.4)*103;
  const [R,G,B]=ramp[clamp(round(d+(f-.5)*min(18,d*.23)),0,140)];
  p[4*k]=R+light;p[4*k+1]=G+light;p[4*k+2]=B+light*.9;p[4*k+3]=255
 }
 g.putImageData(im,0,0);c.drawImage(tile,b.x,b.y,w/S,h/S);
 c.save();c.lineCap='round';
 for(const [X,Y,n] of scatter(b,143,14,331)){
  const x=floor((X-b.x)*S),y=floor((Y-b.y)*S);
  if(!ocean&&(x<0||y<0||x>=w||y>=h))continue;
  const d=ocean?96:F[x+y*w]/S;
  if(d<.5)continue;
  const t=n()*T,a=d<7?1.4:1+n()*min(8,d*.39),v=y/S+b.y+sin(t+phase)*1.2,u=x/S+b.x+cos(t+phase)*1.6;
  if(d<7){
   c.fillStyle='#fffbe4ac';c.beginPath();c.arc(u,v,.38+n()*1.24,0,T);c.fill()
  }else if(n()<.51){
   c.strokeStyle=n()<.68?'#e3fffdb3':'#0c4b5a73';c.globalAlpha=.61+.38*cos(t+phase);
   c.lineWidth=.62+n()*.65;c.beginPath();c.moveTo(u-a,v+1);c.quadraticCurveTo(u,v+sin(t+phase)*2-1,u+a,v+.33);c.stroke()
  }
 }
 c.restore()
}
function draw(c,id,d,list,forms,D,phase=0,walk){
 const {clamp,tone,seed,rand,mix}=Wild,{kind:k,radius:r,pos:{x,y}}=d,log=k==='sunken_log',slab=k==='sunken_stone',ocean=id==='deepsea';
 const R=Math.ceil(r*(log?1.94:1.69)+5),s=clamp(c.getTransform().a,1.75,4),w=Math.ceil(R*2*s);
 const wet=list.filter(a=>!a.gone&&liquid.has(a.kind)&&hypot(x-a.pos.x,y-a.pos.y)<a.radius+R+2);
 const at=walk?.regionAt?.bind(walk);
 const deep=at?.(x,y)==='deep_water';
 const flooded=new Set(['deep_water','water','tide_pool','lake_shallows','lake_deep','locale_river','air_pocket']);
 const dist=(u,v)=>{
  let h=ocean||d.flooded||at&&flooded.has(at(x+u,y+v))?2*r:-1e4;
  for(const a of wet)h=max(h,a.radius-hypot(x+u-a.pos.x,y+v-a.pos.y));
  return h
 };
 const seed0=seed(x,y),n=rand(seed0),a=d.rot||0;
 const tile=document.createElement('canvas');tile.width=tile.height=w;const g=tile.getContext('2d',{willReadFrequently:true});
 g.scale(s,s);g.translate(R,R);g.lineJoin=g.lineCap='round';
 const ink='#162e32',line=(col,l,...A)=>poly(A,null,col,l);
 function poly(A,f,e,l=1){g.beginPath();for(let i=0;i<A.length;i+=2)i?g.lineTo(A[i],A[i+1]):g.moveTo(A[i],A[i+1]);if(f){g.closePath();g.fillStyle=f;g.fill()}if(e){g.strokeStyle=e;g.lineWidth=l;g.stroke()}}
 function oval(u,v,L,H,f,e,l=.8){g.beginPath();g.ellipse(u,v,L,H,0,0,T);if(f){g.fillStyle=f;g.fill()}if(e){g.strokeStyle=e;g.lineWidth=l;g.stroke()}}
 function foam(u,v,L){
  oval(u,v,L,L*.67,'#315d50','#1d4443',.5);
  oval(u,v-L*.31,L*.81,L*.53,'#c6c49a','#d3dcb4',.43);
  oval(u,v-L*.33,L*.44,L*.28,'#435d54')
 }
 g.save();
 if(log){
  g.rotate(a);
  const col='#785338';
  poly([-r*.64,0,-r*.84,-r*.74,-r*.72,-r*.92,-r*.57,-r*.61,-r*.34,0],col,ink,1.1);
  const grad=g.createLinearGradient(0,-.43*r,0,.45*r);
  for(const [p,f] of [[0,'#af804d'],[.25,'#986d40'],[.53,'#674231'],[1,'#392d27']])grad.addColorStop(p,f);
  poly([-1.38*r,-r*.22,-1.57*r,-r*.36,-.36*r,-r*.46,.47*r,-r*.38,1.19*r,-.42*r,1.2*r,.46*r,-.53*r,.42*r,-1.44*r,.33*r,-1.24*r,.1*r,-1.59*r,-.05*r],grad,ink,1.3);
  for(let j=0;j<12;j++){
   const v=r*(-.36+j*.062),u=r*(-1.25+n()*.68);
   line(j%3?'#3c271db3':'#e0ae70c2',.47+n()*.64,u,v,u+.51*r,v+.026*r,u+.72*r,v-.023*r,r*(.36+n()*.75),v+.025*r)
  }
  for(let j=0;j<4;j++)oval(1.18*r,.01*r,r*(.29-.065*j),r*(.45-.104*j),j%2?'#c58652':'#e1ad6c',j?'#8c4d2a':ink,j?.69:1.31);
  line('#6d391e',1,r*1.19,0,r*1.31,-.078*r,r*1.37,-.26*r);
  for(let i=0;i<26;i++){
   const u=(.26+n()*.67)*r,v=(-.34+n()*.18)*r;
   oval(u,v,r*(.04+n()*.11),r*.068,n()<.5?'#668337':'#3c612e');line('#bed272',.78,u-.8,v-.98,u+1,v-1.2)
  }
 }else if(slab){
  g.rotate(.23*sin(a)-.31);
  const P=[-.69,-.52,-.42,-1.05,.35,-1.04,.64,-.78,.56,.68,-.44,.92,-.74,.66].map(z=>z*r);
  poly(P,'#455750',ink,1.25);
  poly([-.61,-.58,-.36,-.95,.34,-.94,.46,-.71,.34,.53,-.53,.58].map(z=>z*r),'#939078','#bdc09c',1.1);
  g.save();g.clip();
  for(let j=0;j<42;j++){const u=(n()-.5)*1.31*r,v=(n()*1.5-1)*r;oval(u,v,1+n()*1.8,n()+.27,n()<.5?'#3a433459':'#fff3ba68')}
  for(let j=0;j<2;j++)line(j?'#ece0ac':'#4a5744',j?.79:2.3,-r*.36,-r*.32+j,r*-.09,-r*.68+j,r*.21,-r*.32+j,-r*.08,-r*.03+j,-r*.36,-r*.32+j);
  line('#44483c',1.3,-.47*r,-.85*r,-.28*r,-.61*r,-.39*r,-.47*r,-.36*r,-.31*r);g.restore();
  for(let i=0;i<18;i++){const u=r*(n()*.59-.58),v=(-.9+n()*.25)*r;oval(u,v,1+n()*2,1+n()*1.4,n()<.4?'#576735':'#819244')}
 }else{
  const spec=D[k]?.placement?.rockForm||D[k]?.params||{};
  for(const m of forms.rockFormBodies(forms.rockSeedOf(x,y),r,spec)){
   const X=m.cx*cos(a)-m.cy*sin(a),Y=m.cy*cos(a)+m.cx*sin(a),B=m.r;
   g.save();g.translate(X,Y);
   const P=[],Q=[];
   for(let j=0;j<9;j++){
    const t=(j+.23+n()*.34)*T/9,u=cos(t)*B*(.79+n()*.2),v=sin(t)*B*(.77+n()*.17);
    P.push([u,v+.12*B]);Q.push([u*.63-B*.09,v*.58-B*.29])
   }
   const f='#53656c';
   poly(P.flat(),tone(f,-.24),ink,1.65);
   for(let j=0;j<9;j++){
    const i=(j+1)%9;
    poly([...P[j],...P[i],...Q[i],...Q[j]],tone(f,-.2-(P[j][0]+P[j][1])/B*.26),ink,.57);
    line('#caddcc87',.76,...Q[j],...Q[i])
   }
   poly(Q.flat(),'#819097',ink,.83);line('#cce3da',1.26,...Q[3],...Q[4],...Q[5],...Q[6]);
   line('#3a4852',.97,...Q[4],-.22*B,-.32*B,-.29*B,-.16*B,.04*B,-.04*B);
   g.save();poly(P.flat());g.closePath();g.clip();
   for(let i=0;i<26;i++){let u=(n()-.5)*B*1.6,v=(n()-.66)*B*1.23;line(i%3?'#182d383f':'#e2eed170',.46+n()*.66,u,v,u+n()*.11*B,v-.028*B)}
   if(B>9)for(let i=0;i<20;i++){
    const u=B*((i<13?-.49:.37)+(n()-.5)*.42),v=B*(.21+n()*.29);
    if(k==='sea_rock'&&dist(X+u,Y+v)>2)foam(u,v,B*(.046+n()*.046))
   }
   g.restore();g.restore()
  }
 }
 g.restore();
 const [lip,mid,base]=colors(id),pool=parseInt(mid.slice(1),16);
 const rgb=[pool>>16,pool>>8&255,pool&255],img=g.getImageData(0,0,w,w),p=img.data,src=img.data.slice();
 // Apply a shallow, refracting wash only where both the solid and water exist.
 const level=(u,v)=>d.flooded?-r*.56-v*.24:ocean||deep?-r*.46-v*.28:log?.51*(u*cos(a)+v*sin(a))-.51*(-u*sin(a)+v*cos(a)):slab?-.17*r-v-.31*u:-v+.03*r-.09*u;
 const surface=(u,v)=>level(u,v)+1.41*sin(.21*u+.12*v+phase)+.59*cos(.41*u-.15*v+phase*2);
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
  const I=(i+j*w)*4;if(!p[I+3])continue;
  const u=i/s-R,v=j/s-R,h=dist(u,v),depth=-surface(u,v),wetness=min(h,depth);
  if(wetness<0){
   if(wetness>-3&&h>0){for(let k=0;k<3;k++)p[I+k]*=.74}
   if(h<=0&&depth>0){p[I]*=.69;p[I+1]*=.81;p[I+2]*=.84}
   continue
  }
  const q=sin(.61*v+.09*u+phase*2),idx=I+round((q+.5*cos(u*.23+v*.44+phase))*s*1.46)*4;
  const z=clamp(depth/(r*.84)),glint=clamp((q-.79)*5);
  for(let k=0;k<3;k++){
   const original=src[idx+3]>185?src[idx+k]:src[I+k];
   p[I+k]=original*(.68-z*.31)+rgb[k]*(.24+z*.26)+(k===0?0:14)+glint*(13+9*z);
   if(depth<.95+.34*sin(.4*u+phase)&&h>.55)p[I+k]=[219,252,234][k]
  }
  p[I+3]*=.91-.55*z
 }
 g.putImageData(img,0,0);
 c.save();c.translate(x,y);
 const dark=c.createRadialGradient(1,2,1,1,2,r*1.32);
 dark.addColorStop(0,'#081c20a3');dark.addColorStop(1,'#081c2000');
 c.save();c.rotate(log?a:0);c.scale(log?1.29:1,log?.62:.85);c.fillStyle=dark;c.fillRect(-2*r,-2*r,4*r,4*r);c.restore();
 c.drawImage(tile,-R,-R,w/s,w/s);
 // Broken bow waves also cross the immersed side of the object. Never paint on dry ground.
 if(!ocean&&!d.flooded&&wet.length)for(let j=0;j<4;j++){
  const f=(j+phase/T)%4;
  c.beginPath();let seen=false;
  for(let i=0;i<=100;i++){
   const t=.18+i*.028,rx=r*(.68+f*.184),u=rx*cos(t),v=r*(-.095+sin(t)*(.52+.125*f))+.94*sin(t*7+phase);
   if(dist(u,v)<2||surface(u,v)>0||sin(t*6-f*2+seed0)<-.46){seen=false;continue}
   if(seen)c.lineTo(u,v);else c.moveTo(u,v);seen=true
  }
  c.strokeStyle='#dcffef';c.globalAlpha=.59*sin(PI*f/4);c.lineWidth=clamp(r*.038,.72,1.46);c.stroke()
 }
 c.restore()
}
return {kinds,surface,draw}
})();
