import { Wake } from './wake.js';
// The gallery and the game-camera previews share the same vector masonry.
export const Sight=(()=>{
 const {sin,cos,PI,abs,min,max,hypot,atan2,round}=Math,T=2*PI;
 const limit=t=>min(1,max(0,t));
 const eyeState=(o,p)=>{
  const x=p?p.x-o.pos.x:122,y=p?p.y-o.pos.y:64;
  const bearing=round(atan2(y,x)*16/T)*T/16;
  const reach=64,open=o.door?.open?0:round(limit((hypot(x,y)-reach)/(.8*reach))*6)/6;
  return {bearing,open}
 };
 function paint(c,o,p,part='all',cold=false){
  const gaze=o.kind==='watcher_stone',r=o.radius;
  c.save();c.translate(o.pos.x,o.pos.y);c.scale(r/100,r/100);c.lineCap=c.lineJoin='round';
  const ink=cold?'#24262b':'#322d2a',dark=cold?'#474751':'#61574a',mid=cold?'#747883':'#918776',lit=cold?'#acab9d':'#c5b594',edge=cold?'#e7ddba':'#ffdf9b';
  const f=(a,b,l=3)=>{if(a){c.fillStyle=a;c.fill()}if(b){c.strokeStyle=b;c.lineWidth=l;c.stroke()}};
  const shape=(v,a,b,l)=>{c.beginPath();for(let i=0;i<v.length;i+=2)i?c.lineTo(v[i],v[i+1]):c.moveTo(v[i],v[i+1]);if(a)c.closePath();f(a,b,l)};
  const line=(a,l,...v)=>shape(v,null,a,l);
  function ellipse(x,y,a,b,col,q,w){c.beginPath();c.ellipse(x,y,a,b,0,0,T);f(col,q,w)}
  function oct(x,y,r,h,a,q,w){const v=[];for(let i=0;i<10;i++)v.push(x+r*cos(T*i/10),y+h*sin(T*i/10));shape(v,a,q,w)}
  let z=(o.pos.x*113+o.pos.y*271)|0;const n=()=>((z=Math.imul(z,1664525)+1013904223>>>0)>>>8)/16777216;
  if(part!=='face'){
   ellipse(9,6,113,51,'#21191454');
   shape([-72,24,-42,-45,66,-55,gaze?142:179,gaze?10:60,gaze?95:132,gaze?42:93,5,43],'#1e152642');
   shape([-94,14,-75,-35,55,-51,91,-7,79,33,-11,46,-70,41],dark,ink,4);
   for(let i=0;i<17;i++){
    const a=i*2.4,u=cos(a)*(76+24*n()),v=sin(a)*42,s=5+n()*12;
    shape([u-s,v,u-.7*s,v-.66*s,u+s*.38,v-s*.82,u+s,v,u+s*.6,v+s*.43,u-s*.74,v+s*.64],i%2?mid:dark,ink,1.6);
    line(lit,1.9,u-s,v,u-.7*s,v-.66*s,u+s*.38,v-s*.82)
   }
  }
  if(part==='base'){c.restore();return}
  // Seed the surface independently of whether the footprint is a separate layer.
  z=(o.pos.x*113+o.pos.y*271)|0;
  const metal=c.createLinearGradient(-73,-205,38,23);metal.addColorStop(0,lit);metal.addColorStop(.76,mid);metal.addColorStop(1,dark);
  if(!gaze){
   shape([-78,16,-70,-108,-65,-122,-68,-140,-59,-223,-37,-256,24,-269,60,-250,69,-132,60,-118,71,-108,76,11,31,36,-33,34],dark,ink,5);
   const face=[-61,16,-52,-112,-47,-126,-49,-142,-40,-218,30,-232,43,-187,42,-58,52,14,26,31,-31,31];
   shape(face,metal,ink,2.2);
   c.save();c.clip();
   shape([-47,-225,-25,-136,-18,-42,-51,31,-75,-15],'#fff6bc1d');
   shape([26,-241,17,-122,31,-61,26,25,60,24,49,-218],'#251e292b');
   for(let i=0;i<107;i++){const x=n()*118-55,y=n()*258-226;line(n()<.48?'#24212c4d':'#fff3ca47',n()*2+.4,x,y,x-1,y+n()*6)}
   c.restore();
   shape([-59,-223,-37,-256,24,-269,60,-250,30,-222,-40,-209],lit,ink,2.5);
   shape([-59,-223,-40,-209,-49,-142,-47,-126,-52,-112,-61,16,-78,16,-70,-108,-65,-122,-68,-140],mid,ink,1.8);
   shape([30,-222,60,-250,69,-132,60,-118,46,-108,43,-187],dark,ink,2);
   line(edge,3,-57,-216,-36,-254,22,-266);line('#fff4c897',2.2,-38,-206,-45,-144);
   shape([-68,-140,-45,-133,-39,-111,-55,-104,-72,-108,-65,-122],dark,ink,1.5);
   shape([68,-132,60,-119,71,-108,49,-100,43,-109],ink);
   line(lit,2.2,46,-108,56,-101,71,-107);
   line(dark,2.7,18,-265,5,-248,10,-241,-7,-219);
   for(const s of [-1,1])for(let i=0;i<13;i++){
    const u=s*(36+n()*39),v=12+n()*21;
    shape([u-6,v,u+n()*6,v-9-n()*18,u+7,v+4],i%2?'#65713e':'#8d924b',ink,.87)
   }
   c.restore();return
  }
  // A stepped socket. The stone shutters slide over the iris, leaving the
  // relief and its telltale seam intact even with the eye completely shut.
  shape([-93,-9,-99,-75,-75,-128,-30,-158,27,-160,81,-132,101,-66,87,-6,49,21,-25,31,-69,23],dark,ink,5);
  shape([-80,-116,-36,-153,28,-156,75,-130,55,-107,-18,-98],lit,ink,2.6);
  shape([-64,-12,-71,-93,-45,-125,28,-136,65,-109,72,-21,32,17,-35,21],metal,ink,2.5);
  for(const s of [-1,1]){
   c.save();c.scale(s,1);
   shape([25,9,41,-22,71,-47,92,-32,78,1,62,20,32,26],mid,ink,3);
   shape([40,-22,71,-47,91,-33,76,-28,52,-12],lit,ink,1.6);
   shape([73,-44,82,-76,74,-123,92,-106,102,-53,93,-30],s<0?lit:dark,ink,2);
   line(ink,3,80,-104,88,-91,83,-75);
   for(let j=0;j<3;j++)line('#f4d9999e',1.9,48+9*j,9-6*j,52+8*j,3-6*j);
   c.restore()
  }
  const {bearing,open}=eyeState(o,p);
  const rim=[-77,-64,-48,-101,3,-111,50,-99,78,-64,52,-24,0,-11,-53,-24];
  shape(rim,'#41392f',ink,3.2);
  shape([-74,-64,-45,-35,0,-23,46,-36,74,-64,52,-24,0,-11,-53,-24],lit,ink,2.3);
  shape([-70,-65,-40,-92,0,-102,42,-92,70,-65,42,-37,0,-27,-43,-36],'#1e2024',ink,1.5);
  for(let j=0;j<11;j++){
   const a=PI*j/10;
   line(j%2?dark:mid,2.3,55*cos(a),-62+35*sin(a),62*cos(a),-62+42*sin(a))
  }
  c.save();
  const slot=[-60,-63,-34,-63-open*28,3,-63-open*33,32,-63-open*28,60,-63,32,-63+open*26,1,-63+open*30,-32,-63+open*26];
  if(open>0){
   shape(slot,'#9c8b65',ink,2);c.clip();
   const dx=cos(bearing)*22,dy=-64+sin(bearing)*11;
   for(let j=0;j<9;j++)line('#685c47',3,dx,dy,dx+84*cos(j*T/9),dy+64*sin(j*T/9));
   oct(dx,dy,33,32,ink);oct(dx,dy,28,27,'#b47a2c');oct(dx,dy,22,22,'#f5c24f',dark,2);
   for(let i=0;i<8;i++)line('#ffeca1',2.4,dx+23*cos(i*T/8),dy+21*sin(i*T/8),dx+27*cos(i*T/8),dy+26*sin(i*T/8));
   shape([dx-2,dy-21,dx+8,dy-6,dx+6,dy+11,dx,dy+21,dx-8,dy+4,dx-7,dy-11],'#18171c');
   shape([dx-18,dy-6,dx-11,dy-17,dx-6,dy-8,dx-13,dy-3],'#fff3bc')
  }
  c.restore();
  if(open<1){
   shape([-62,-64,-31,-98,0,-106,36,-97,62,-64,...slot.slice(6,8),...slot.slice(4,6),...slot.slice(2,4)],mid,ink,2.2);
   shape([-60,-63,-39,-31,0,-21,41,-37,60,-63,...slot.slice(10)],dark,ink,2.2);
   line(lit,2.3, ...slot.slice(0,10))
  }
  for(let s of [-1,1]){
   c.save();c.scale(s,1);
   shape([3,-98,9,-115,54,-133,82,-110,75,-76,50,-92,27,-93],s<0?lit:mid,ink,3.3);
   line(edge,2.7,7,-110,52,-130,70,-115);
   line(dark,2,46,-125,40,-116,48,-113,38,-96);c.restore()
  }
  shape([-16,-132,9,-147,20,-117,2,-99,-19,-114],mid,ink,3);
  line(edge,2,-15,-131,8,-144);line(ink,3,-8,-9,1,3,-5,17);
  c.restore()
 }
 // A fixed screen of cutouts. Only the local reveal changes density.
 const order=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 function veil(canvas){
  const w=canvas.width,h=canvas.height,copy=document.createElement('canvas');
  copy.width=w;copy.height=h;
  const g=copy.getContext('2d',{willReadFrequently:true});g.drawImage(canvas,0,0);
  const mask=g.getImageData(0,0,w,h).data;
  return {
   overlap(x,y,r){
    let score=0;
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
     const X=round(x+i*r*.39),Y=round(y+j*r*.39);
     if(X>=0&&X<w&&Y>=0&&Y<h)score+=mask[4*(X+Y*w)+3]/255
    }
    return limit(score/12)
   },
   show(ctx,x,y,r,opacity=1){
    if(opacity<=.002){ctx.drawImage(canvas,0,0);return}
    g.clearRect(0,0,w,h);g.drawImage(canvas,0,0);
    const step=max(2,round(r*.081)),R=r*2.16;
    g.globalCompositeOperation='destination-out';g.fillStyle='#000';
    for(let j=max(0,Math.floor((y-R)/step));j*step<min(h,y+R);j++){
     for(let i=max(0,Math.floor((x-R)/step));i*step<min(w,x+R);i++){
      const d=hypot(x-(i+.5)*step,y-(j+.5)*step)/r;
      const amount=.87*opacity*limit((2.15-d)/1.22);
      if(order[(i&3)+4*(j&3)]+.5<amount*16)g.fillRect(i*step,j*step,step,step)
     }
    }
    g.globalCompositeOperation='source-over';ctx.drawImage(copy,0,0)
   }
  }
 }
 // For the camera the plate is painted once. The interactive trial below
 // animates this same threshold field as the player crosses a silhouette.
 function screen(c,o,p,render){
  if(!p||hypot(p.x-o.pos.x,p.y-o.pos.y)>o.radius*3.3+26){render(c);return}
  const t=c.getTransform(),z=t.a,R=3*o.radius+29,W=Math.ceil(2*R*z);
  const sheet=document.createElement('canvas');sheet.width=sheet.height=W;
  const q=sheet.getContext('2d');q.setTransform(z,0,0,z,(R-o.pos.x)*z,(R-o.pos.y)*z);q.lineJoin=q.lineCap='round';
  render(q);
  const x=(p.x-o.pos.x+R)*z,y=(p.y-o.pos.y+R)*z,m=veil(sheet);
  c.save();c.translate(o.pos.x-R,o.pos.y-R);c.scale(1/z,1/z);m.show(c,x,y,15*z,m.overlap(x,y,15*z));c.restore()
 }
 function step(kind,t){
  const f=t*T;
  if(kind==='watcher_stone'){
   // Approach from the south, then circle past the left shoulder.
   const a=f-PI*.50,near=Math.pow((1+cos(f-PI))*.5,9);
   return {x:186+(146-97*near)*cos(a),y:121+(97-48*near)*sin(a)}
  }
  return {x:186+142*cos(f),y:139+(kind==='standing_stone'?41:sin(f)>0?88:44)*sin(f)}
 }
 function stage(canvas,kind,ground,front,hero){
  const c=canvas.getContext('2d'),scale=canvas.width/372;
  const object={kind,pos:{x:186,y:kind==='watcher_stone'?121:139},radius:kind==='watcher_stone'?38:kind==='standing_stone'?38:63};
  const cover=front?veil(front):null;
  let amount=0,angle=0,time=0;
  return function draw(p,dt=1){
   c.setTransform(scale,0,0,scale,0,0);
   c.drawImage(ground,0,0,372,248);
   if(kind==='watcher_stone')paint(c,object,p);
   if(['caul_eyes','eye_stalk','ocular_knot'].includes(kind)){
    time+=dt;
    Wake.gaze(c,{...object,radius:44},p,time)
   }
   c.save();c.translate(p.x,p.y);
   c.fillStyle='#1215215c';c.beginPath();c.ellipse(2,4,14,11,0,0,T);c.fill();
   const target=atan2(object.pos.y-p.y,object.pos.x-p.x)+2.24;
   angle+=atan2(sin(target-angle),cos(target-angle))*(1-Math.exp(-dt*16));
   c.rotate(angle);c.drawImage(hero,-32,-32,64,64);c.restore();
   const x=p.x*scale,y=p.y*scale,r=15*scale;
   if(cover){
    const target=cover.overlap(x,y,r);
    amount+=(target-amount)*(1-Math.exp(-dt*14));
    c.setTransform(1,0,0,1,0,0);cover.show(c,x,y,r,amount)
   }
   return {amount,...eyeState(object,p)}
  }
 }
 return {paint,screen,veil,stage,step,eyeState}
})();
