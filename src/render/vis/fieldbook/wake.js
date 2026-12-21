import { Wild } from './wild.js';
// Living surfaces, shared between the Nether, the vaults and motion studies.
export const Wake=(()=>{
 const {PI,abs,sin,cos,atan2,hypot,min,max,sqrt,floor}=Math,T=PI*2;
 function gaze(c,d,p,t=0){
  const {pos:{x,y},radius:r,kind}=d,caul=kind==='caul_eyes',cluster=kind==='ocular_knot';
  const target=p||{x:x+r*2.6,y:y+r*1.8},s=r/32,L=hypot(target.x-x,target.y-y)/r;
  const tints=caul?['#421b3d','#b25482','#da91a6','#ffd190','#bb2849']:['#4b162b','#9c304b','#f99175','#ffc045','#8d3422'];
  const [shadow,skin,gleam,gold,red]=tints;
  c.save();c.translate(x,y);c.scale(s,s);c.lineCap='round';
  const mark=(u,v,a,b,f,l=0,col=shadow)=>{
   c.beginPath();c.ellipse(u,v,a,b,0,0,T);c.fillStyle=f;c.fill();
   if(l){c.strokeStyle=col;c.lineWidth=l;c.stroke()}
  };
  const eyes=caul?[[-20,-15,8],[20,-26,8],[-8,-34,9],[1,-10,11]]:cluster?[[-15,-8,12],[15,-12,15],[-3,9,10]]:[[2,-22,20]];
  const coords=[];
  for(const [u,v,R] of eyes){
   const X=u+sin(t*1.7+u)*2,Y=v+cos(t*2+v)*1.8;
   if(!cluster){
    for(const [w,f,off] of [[R*1.28,shadow,0],[R*.95,skin,0],[R*.18,gleam,-R*.23]]){
     c.beginPath();c.moveTo(u*.32+off,11);c.quadraticCurveTo(1.56*u+off,8,X+off,Y);
     c.strokeStyle=f;c.lineWidth=w;c.stroke()
    }
   }
   coords.push([X,Y,R])
  }
  for(const [X,Y,R] of coords){
   const a=atan2((target.y-y)/s-Y,(target.x-x)/s-X),blink=Math.pow(max(0,cos(t*1.47+X*.035+3)),64);
   const open=(1-blink*.98)*(caul?1:min(1,max(.04,(L-.97)*1.6)));
   mark(X,Y,R*1.13,R*1.06,skin,1.8,shadow);
   c.save();c.beginPath();c.ellipse(X,Y,R,R*.93*open,0,0,T);c.clip();
   mark(X,Y,R,R,'#f9dbc4');
   for(let j=0;j<7;j++){
    const u=j*2.4+X;
    c.beginPath();c.moveTo(X+cos(u)*R,Y+sin(u)*R);c.lineTo(X+cos(u-.12)*R*.74,Y+sin(u-.12)*R*.74);c.lineTo(X+cos(u)*R*.5,Y+sin(u)*R*.5);c.strokeStyle='#b8415088';c.lineWidth=.75;c.stroke()
   }
   const A=X+cos(a)*.42*R,B=Y+sin(a)*.42*R;
   mark(A,B,R*.56,R*.61,gold,1.1,red);mark(A,B,R*(caul?.21:.35),R*.51,'#291128');mark(A-R*.25,B-R*.24,R*.16,R*.16,'white');
   c.restore();
   c.beginPath();c.ellipse(X,Y,R,R*.93*open,0,PI,T);c.strokeStyle=shadow;c.lineWidth=1.65;c.stroke()
  }
  c.restore()
 }
 // Interlocked links on a catenary, from a sunk iron staple to the
 // raised loose end. Compress alternate link faces into edge views.
 function links(c,d){
  const {pos:{x,y},radius:r,end}=d,s=r/32;
  const W=end?(end.x-x)/s:61,H=end?(end.y-y)/s:-7;
  const n=max(7,Math.round(hypot(W,H)/14)+3),lift=min(55,26+5*n);
  function point(u){return [W*u-13*sin(T*u),H*u-25*u-lift*sin(u*PI)*(.86+.14*u)]}
  c.save();c.translate(x,y);c.scale(s,s);c.lineCap='round';
  for(let j=0;j<=n;j++){
   const t=j/n,[a,b]=point(t),[u,v]=point(t+.01),h=j%2?3.4:8;
   c.save();c.translate(a,b);c.rotate(atan2(v-b,u-a));
   for(const [w,col,from,to] of [[8,'#191423',0,T],[5,'#706271',0,T],[3.4,'#b25e37',.3,2.54],[1.75,'#ffe2ab',3.42,5.62]]){
    c.beginPath();c.ellipse(0,0,j?12:9,h,0,from,to);c.strokeStyle=col;c.lineWidth=w;c.stroke()
   }
   if(j){c.beginPath();c.moveTo(-14,-2);c.lineTo(-9,1.7);c.strokeStyle='#302030';c.lineWidth=3;c.stroke()}
   c.restore()
  }
  c.restore()
 }
 // A single scalar field per layer. At a junction keep the two strongest
 // lobes and smooth their union. Drawing order cannot leave interior rings.
 function pools(c,b,ds,pigment='gore'){
  if(!ds.length)return;
  const {noise}=Wild,acid=pigment==='chyme_pool',blood=pigment==='blood_pool';
  const x=floor(max(b.x-2,min(...ds.map(d=>d.pos.x-d.radius*1.65)))),y=floor(max(b.y-2,min(...ds.map(d=>d.pos.y-d.radius*1.65))));
  const step=b.w<300?.5:1,w=Math.ceil((min(b.x+b.w+2,max(...ds.map(d=>d.pos.x+d.radius*1.65)))-x)/step),h=Math.ceil((min(b.y+b.h+2,max(...ds.map(d=>d.pos.y+d.radius*1.65)))-y)/step);
  if(w<=0||h<=0)return;
  const a=document.createElement('canvas');a.width=w;a.height=h;
  const g=a.getContext('2d'),m=g.createImageData(w,h),v=m.data,field=new Float32Array(w*h),second=new Float32Array(w*h);
  for(const {pos:{x:X,y:Y},radius:r} of ds){
   const u=(X-x)/step,l=(Y-y)/step,R=r/step;
   for(let j=max(0,floor(l-R*1.55));j<min(h,l+R*1.55);j++)for(let i=max(0,floor(u-R*1.55));i<min(w,u+R*1.55);i++){
    const k=j*w+i,p=(i-u)/R,q=(j-l)/R,f=1.46-sqrt(p*p+q*q*1.22);
    if(f>field[k]){second[k]=field[k];field[k]=f}else if(f>second[k])second[k]=f
   }
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=j*w+i;if(field[k]<.065)continue;
   const X=x+i*step,Y=y+j*step;
   const z=noise(X/28,Y/26),f=noise(X/8,Y/8),vein=abs(noise(X/21+z*.41,Y/17+f*.13)-.5);
   const l=field[k]+max(0,.18-abs(field[k]-second[k]))*.46+.48*(z-.5)+.32*(f-.5)+.12*(noise(X/2,Y/2)-.5)+max(0,.24-2.6*vein);
   if(l<.31)continue;
   const rim=l<.52,shine=l>.55&&l<.6&&f>.46,deep=abs(z-.5)*.67+f*.38+.27*max(0,1-l),K=k*4;
   v[K]=shine?239:rim?acid?63:65:acid?104+112*deep:73+deep*(blood?160:115);
   v[K+1]=shine?acid?242:113:acid?rim?63:129+99*deep:8+deep*13;
   v[K+2]=shine?acid?131:96:acid?34:27+deep*28;v[K+3]=min(244,(l-.31)*1190)
  }
  g.putImageData(m,0,0);c.drawImage(a,x,y,w*step,h*step)
 }
 function spray(c,x,y,r,t,fire){
  for(let i=1;i<=22;i++){
   const q=(t*(.33+.09*(i%5))+i*.618)%1;
   const u=x+r*(sin(i*7)*(.28+q*.38)+q*q*.32),v=y-r*(fire?3.4*q*(1.33-q):q*2.24)*(1+.37*cos(i));
   c.save();c.globalAlpha*=sin(q*PI)*.85;c.translate(u,v);c.rotate(q*3+i);
   c.fillStyle=i%3?'#ff9538':'#ffed96';c.beginPath();c.ellipse(0,0,r*.035,r*(fire?.096:.064),0,0,T);c.fill();c.restore()
  }
 }
 return {gaze,links,pools,spray}
})();
