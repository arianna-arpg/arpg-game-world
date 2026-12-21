import type { Doodad } from '../../engine/levelgen';
import { mix, shade } from './color';

type Ctx = CanvasRenderingContext2D;
type Site = Pick<Doodad, 'pos'|'radius'|'rot'>;
type Pt = { x: number; y: number };
type Rand = () => number;
const { PI, cos, sin, hypot, max } = Math;
const tau = 2 * PI;
const dist = (a: Pt,b: Pt) => hypot(a.x-b.x,a.y-b.y);
const lerp = (a: number,b: number,t: number) => a+(b-a)*t;
function roll(s: number): Rand {
  return () => {
    s=(s+0x6d2b79f5)|0;
    let z=Math.imul(s^(s>>>15),s|1);
    z^=z+Math.imul(z^(z>>>7),z|61);
    return ((z^(z>>>14))>>>0)/4294967296;
  };
}
function siteSeed(p: Pt) {
  return Math.imul(Math.round(p.x*8),0x1f1f1f1f)^Math.imul(Math.round(p.y*8),0x6ac690c5);
}
function ink(g: Ctx) {
  function finish(fill?: string,edge?: string,w=1) {
    if(fill){g.fillStyle=fill;g.fill()}
    if(edge){g.lineWidth=w;g.strokeStyle=edge;g.stroke()}
  }
  function poly(v: number[],fill?: string,edge?: string,w=1) {
    g.beginPath();g.moveTo(v[0],v[1]);
    for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
    if(fill)g.closePath();
    finish(fill,edge,w);
  }
  function oval(x:number,y:number,r:number,h:number,color:string,a=0) {
    g.beginPath();g.ellipse(x,y,r,h,a,0,tau);finish(color);
  }
  function wash(x:number,y:number,w:number,h:number,color:string) {
    g.save();g.translate(x,y);g.scale(w,h);
    const grad=g.createRadialGradient(0,0,.05,0,0,1);
    grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
  }
  function path(d:string,fill:string,edge?:string,w=1.45) {
    const p=new Path2D(d);
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(edge){g.lineWidth=w;g.strokeStyle=edge;g.stroke(p)}
  }
  function line(color:string,w:number,...v:number[]) {poly(v,undefined,color,w)}
  function at(x:number,y:number,a:number,fn:()=>void) {
    g.save();g.translate(x,y);g.rotate(a);fn();g.restore();
  }
  return {poly,oval,wash,path,line,at};
}

// The orbit arranger scatters independent, randomly rotated stamps. Infer
// neighbourhood from their centres, preserving a missed seat as a break.
// A nearer shared neighbour excludes shortcuts across a bend or a fork.
export function runnelGraph(group: readonly Site[]) {
  const seats=group.slice().sort((a,b)=>a.pos.x-b.pos.x||a.pos.y-b.pos.y);
  const links=seats.map(()=>[] as number[]);
  for(let i=0;i<seats.length;i++){
    const a=seats[i];
    for(let j=i+1;j<seats.length;j++){
      const b=seats[j],len=dist(a.pos,b.pos);
      if(len<.01||len>1.56*(a.radius+b.radius))continue;
      if(seats.some((c,k)=>k!==i&&k!==j&&dist(a.pos,c.pos)<len&&dist(b.pos,c.pos)<len))continue;
      links[i].push(j);links[j].push(i);
    }
  }
  return {seats,links};
}

type Sample = Pt & { w: number; alpha: number; nx: number; ny: number };
const offset=(p: Sample,k:number) => [p.x+p.w*p.nx*k,p.y+p.w*p.ny*k];

export function paintRunnels(g:Ctx,group:readonly Site[],stone='#958573',fine=true) {
  if(!group.length)return;
  const {seats,links}=runnelGraph(group);
  const {poly,line,oval,wash}=ink(g);
  const strokes:{points:Sample[];seed:number}[]=[];
  // Matching Catmull-Rom tangents on both sides of a seat, even at a turn.
  function tangent(i:number,j:number) {
    const a=links[i].length===2?seats[links[i].find(k=>k!==j)!].pos:seats[i].pos;
    const b=seats[j].pos,len=dist(a,b)||1;
    return {x:(b.x-a.x)/len,y:(b.y-a.y)/len};
  }
  function span(a:Site,b:Site,u:Pt,v:Pt,tip=false) {
    const L=dist(a.pos,b.pos),N=max(tip?6:4,Math.round(L/(.225*(a.radius+b.radius))));
    const points:Sample[]=[];
    for(let k=0;k<=N;k++){
      const t=k/N,s=1-t,blend=t*t*(3-2*t);
      const x=lerp(a.pos.x,b.pos.x,blend)+L*t*s*(s*u.x-t*v.x);
      const y=lerp(a.pos.y,b.pos.y,blend)+L*t*s*(s*u.y-t*v.y);
      const dx=6*t*s*(b.pos.x-a.pos.x)+L*(s*(1-3*t)*u.x+t*(3*t-2)*v.x);
      const dy=6*t*s*(b.pos.y-a.pos.y)+L*(s*(1-3*t)*u.y+t*(3*t-2)*v.y);
      const len=hypot(dx,dy)||1;
      points.push({x,y,nx:-dy/len,ny:dx/len,w:lerp(a.radius,b.radius,t)*.29*(tip?1-.79*t*t:1),alpha:tip?1-blend:1});
    }
    strokes.push({points,seed:siteSeed(a.pos)^siteSeed(b.pos)});
  }
  for(const [i,d] of seats.entries()){
    for(const j of links[i]){
      if(j<i)continue;
      const u=tangent(i,j),v=tangent(j,i);
      span(d,seats[j],u,{x:-v.x,y:-v.y});
    }
    if(links[i].length>=2)continue;
    // An isolated piece gets two worn ends. A chain only has one at each end.
    const a=d.rot??0;
    const u=links[i].length?tangent(i,links[i][0]):{x:cos(a),y:sin(a)};
    for(const k of links[i].length?[-1]:[-1,1]){
      const v={x:u.x*k,y:u.y*k},L=d.radius*(links[i].length?1.18:1.66);
      const end={pos:{x:d.pos.x+L*v.x-L*.13*v.y,y:d.pos.y+L*v.y+L*.13*v.x},radius:d.radius};
      span(d,end,v,{x:v.x-.45*v.y,y:v.y+.45*v.x},true);
    }
  }
  g.save();g.lineJoin=g.lineCap='round';
  const alpha=g.globalAlpha,silt=mix(stone,'#65493d',.5),dust=shade(silt,.34);
  // Paint whole layers in order. Across a junction the floor covers the
  // kerbs of all meeting branches, so there are no caps through the bed.
  for(let pass=0;pass<3;pass++)for(const {points,seed} of strokes){
    const n=roll(seed+pass*7951);
    for(let j=1;j<points.length;j++){
      const a=points[j-1],b=points[j],w=(a.w+b.w)/2,m=(a.alpha+b.alpha)/2;
      g.globalAlpha=alpha*(pass===2?m*m:m);
      if(pass===0){
        wash(a.x,a.y,w*3.4,w*3.4,'#261f2742');
        line('#3226295a',w*2.6,a.x,a.y,b.x,b.y);
        line('#55433a',w*1.76,a.x,a.y,b.x,b.y);
      }else if(pass===1){
        for(const side of [-1,1]){
          const t=n(),s=side*(1.06+n()*.21);
          if(t<.12||m<.62){
            const [x,y]=offset(a,s);
            oval(x,y,w*.38,w*.21,stone+'be',n()*PI);
            oval(x+w*.29,y+w*.28,w*.23,w*.18,dust+'8c');
            continue;
          }
          const rim=shade(stone,n()*.28-.13);
          const v=[...offset(a,s),...offset(b,s-(.04+n()*.16)*side),...offset(b,side*.57),...offset(a,side*.6)];
          poly(v,rim,'#493e3a',max(.45,w*.061));
          if(fine)line(shade(rim,.42),w*.095,...offset(a,s-.1*side),...offset(b,s-.15*side));
        }
      }else{
        line('#403439',w*1.05,a.x,a.y,b.x,b.y);
        line(silt,w*.78,a.x,a.y,b.x,b.y);
        line(dust+'96',w*.16,...offset(a,.19),...offset(b,.19));
        if(!fine)continue;
        line('#45312f9f',w*.089,...offset(a,-.23),...offset(b,-.23));
        for(let q=0;q<6;q++){
          const side=q%2?-1:1;
          const [x,y]=offset(a,side*(q<2?n()*.61:1+n()*1.07));
          const r=w*(q<2?.04+n()*.07:.05+n()*.18);
          oval(x+n()*w,y+n()*w*.5,r,r*.54,q%3?dust+'77':'#3925278a',n()*PI);
        }
        if(m<.96){
          g.globalAlpha=alpha*m;
          wash(a.x,a.y,w*3,w*3,stone+'82');
          for(let q=0;q<8;q++){
            const [x,y]=offset(a,n()*3-1.5);
            oval(x+w*n(),y+w*n(),w*(.06+n()*.29),w*.15,q%3?stone+'a8':dust+'97',n()*PI);
          }
        }else if(n()<.42){
          line('#94a28790',w*.09,...offset(a,-.14),...offset(b,-.075));
        }
      }
    }
  }
  g.restore();
}

// The shoulders are actual boulders from the surrounding terrain painter.
// Preserve a clear threshold at (0,0), as used by the side-zone trigger.
export type DrawRock=(x:number,y:number,r:number,tone:string,n:Rand)=>void;
export function paintCrevice(g:Ctx,d:Site,rock:DrawRock,stone='#8e8573',fine=true) {
  const {line,poly,path,at,wash,oval}=ink(g);
  const n=roll(siteSeed(d.pos)),mid=shade(stone,-.26),rim=shade(stone,.32);
  g.save();g.translate(d.pos.x,d.pos.y);g.scale(d.radius/46,d.radius/46);
  g.lineJoin=g.lineCap='round';
  wash(0,4,80,59,'#261920be');
  for(let j=0;j<52;j++){
    const a=n()*tau,z=1+n()*.4;
    oval(53*z*cos(a),37*z*sin(a),.9+n()*3,.6+n()*1.5,j%3?mid+'93':rim+'9c',a);
  }
  // Successive breaks in the exposed shelf descend towards the throat.
  const rimPath=[-60,2,-46,-24,-8,-38,11,-35,53,-27,59,-9,42,19,18,29,-25,27,-44,16];
  poly(rimPath,mid,'#342d31',2);
  for(let i=0;i<10;i++){
    const j=i*2,k=(j+2)%20;
    const x=rimPath[j],y=rimPath[j+1],X=rimPath[k],Y=rimPath[k+1];
    poly([x,y,X,Y,X*.68,Y*.67+13,x*.68,y*.67+13],shade(stone,-.42-n()*.4),'#29232c',.9);
    if(fine)line('#aca48c69',1.15,x*.91,y*.89+3,X*.91,Y*.89+3);
  }
  path('M-45 5 L-18 -13 L-3 -11 L12 -18 L39 -15 L44 -3 L21 23 L-14 24 L-37 17Z','#100f1b');
  wash(0,0,41,22,'#080513ef');
  for(const [x,y,r] of [[-47,-12,19],[-26,-28,27],[5,-34,17],[34,-28,23],[53,-8,15],[-49,7,13],[40,13,12]]){
    rock(x+(n()-.5)*6,y+(n()-.5)*6,r*(.87+.22*n()),stone,n);
  }
  // The lowest steps disappear under the far lip, with a rope tied to a piton.
  at(-5,4,.23,()=>{
    for(const side of [-1,1]){
      const x=side*13;
      line('#201923',6.7,x,35,x*.59,-10);
      line('#9e653b',3.7,x,35,x*.59,-10);
      line('#e4b365',1.1,x-1,33,x*.68,-4);
    }
    for(let j=0;j<6;j++){
      const y=j*7.8-7,w=9+j*.95;
      line('#211924',5,-w,y,w,y);
      line(shade('#d09a55',-.63+j*.13),2.8,-w,y,w,y);
      if(fine&&j>=3)line('#f2c578',.95,-w+1,y-1,w-2,y-1);
    }
    const depth=g.createLinearGradient(0,-12,0,24);
    depth.addColorStop(0,'#0a0914fd');depth.addColorStop(.6,'#0a09147a');depth.addColorStop(1,'#0a091400');
    g.fillStyle=depth;g.fillRect(-18,-12,36,36);
  });
  rock(-37,23,16,stone,n);rock(26,24,19,stone,n);
  if(fine){
    rock(-25,32,8,stone,n);rock(51,23,7,stone,n);
    line('#2b1c21',4.8,26,20,16,27,3,29,0,13);
    line('#d2a561',2.3,26,20,16,27,3,29,0,13);
    line('#352e2d',5,26,21,25,14);oval(25,14,3.5,2.3,'#302b2b');oval(24,13,2,1,'#fee6a3');
    line('#ecc16f',1.6,22,18,28,17,23,21,28,20);
  }
  g.restore();
}

// Independent rolls for effigy, tilt, leading bank and extent of overgrowth.
// Explicit variants let the Fieldbook exhibit the same faces at different ages.
export function colossusRoll(d:Site,zone?:string) {
  const n=roll(siteSeed(d.pos));
  const dry=zone==='wasteland'||zone==='grindfields';
  return {face:Math.floor(n()*4),cover:.28+n()*(dry?.38:.72),bank:n()*tau,tilt:(n()-.5)*1.32,seed:siteSeed(d.pos),dry};
}
export function paintColossus(g:Ctx,d:Site,variant=colossusRoll(d),fine=true) {
  const {face,cover,bank,tilt,seed}=variant;
  const {poly,line,path,wash,at,oval}=ink(g),n=roll(seed);
  const base=['#9c9883','#a6967e','#8e9287','#998776'][face];
  const edge='#312c31',light=shade(base,.45),cap=shade(base,.19),cut=shade(base,-.31);
  const hollow='#3d3938',green=variant.dry?'#625133':'#305841',tip=variant.dry?'#e2ba68':'#b6bf5d';
  g.save();g.translate(d.pos.x,d.pos.y);g.scale(d.radius/46,d.radius/46);g.rotate(tilt);
  g.lineJoin=g.lineCap='round';
  function pair(fn:()=>void) {for(const sign of [-1,1]){g.save();g.scale(sign,1);fn();g.restore()}}
  function carving(s:string,fill=base,w=1.7){path(s,fill,edge,w)}
  function chip(x:number,y:number,r:number) {
    const c=shade(base,n()*.45-.37);
    poly([x-r,y,x-r*.3,y-r*.67,x+r,y-.1*r,x+r*.5,y+.62*r,x-r*.6,y+.5*r],c,edge+'88',.76);
    line(shade(c,.4),.92,x-r*.75,y,x-r*.29,y-r*.55,x+r*.6,y-.1*r);
  }
  wash(4,6,76,65,'#100d19cf');
  for(let j=0;j<42;j++){const a=tau*n(),t=1+n()*.4;chip(cos(a)*45*t,sin(a)*36*t,1+n()*5)}
  const contours=[
    'M-40 -22 L-31 -39 L-3 -45 L34 -37 L40 -16 L33 17 L21 40 L-18 43 L-35 25Z',
    'M-44 -23 L-28 -45 L3 -51 L33 -39 L42 -20 L35 11 L14 36 L-4 42 L-26 34 L-39 14Z',
    'M-39 -16 Q-35 -47 -2 -48 Q29 -48 39 -22 L35 9 L18 38 L1 46 L-17 41 L-36 16Z',
    'M-45 -15 L-34 -40 L-13 -44 L1 -39 L29 -46 L47 -24 L42 3 L20 36 L-4 44 L-30 32 L-45 9Z',
  ];
  at(4,7,0,()=>carving(contours[face],cut,2.5));
  carving(contours[face],base,2.2);
  // Deep-cut planes, chipped highlights and an unlit gaze keep these stone.
  if(face===0){ // Squared gate guardian with a stepped brow and grooved chin.
    pair(()=>{
      carving('M32 -12 L46 -18 L43 10 L32 20 L25 6Z',cut);
      poly([8,8,32,-1,28,19,19,34,14,25],cap);
      carving('M2 -12 L33 -19 L31 -1 L20 6 L5 4Z',hollow);
      line(light,1.8,7,5,20,7,30,1);
      poly([8,-5,26,-9,18,-3],cut);
      carving('M1 -23 L32 -29 L38 -20 L8 -11 L0 -12Z',cap);
      line(light,1.8,4,-23,31,-28);
      line(cut,1.6,30,5,20,15,19,26);
    });
    carving('M-5 -16 L5 -16 L13 13 L7 18 L-11 15Z',cap);
    poly([2,-14,12,13,6,17,1,14],cut);
    line(hollow,3,-17,26,-7,23,15,25);line(light,1.35,-14,29,0,27,10,28);
    for(let j=-2;j<3;j++)line(cut,1.4,j*5,32,j*4,39);
    line(light,2,-25,-36,-5,-41,15,-38);
  }else if(face===1){ // A long broken ibis bill between carved temple fans.
    pair(()=>{
      for(let j=0;j<3;j++)at(28,-27+j*13,.22*j,()=>{
        carving('M-6 1 L21 -13 L22 -3 L15 9 L-2 15Z',j%2?base:cut);
        line(light,1.4,2,0,18,-9);
      });
      carving('M3 -19 Q29 -38 32 -6 L19 10 L4 4Z',cap);
      path('M6 -10 Q22 -21 29 -9 Q22 7 9 -1Z',hollow);
      line(light,1.8,10,2,22,1,29,-6);
      line(cut,2,18,8,20,18,12,30);
    });
    carving('M0 -26 L14 3 L11 21 L-3 47 L-12 23 L-13 1Z',light);
    poly([0,-22,13,3,10,21,-3,45,2,13],cut);
    line(hollow,1.45,0,31,6,23,2,20,10,17);
    poly([-7,-32,0,-42,8,-32,0,-23],cut,edge);
  }else if(face===2){ // A funerary mask framed by shell-like spirals.
    pair(()=>{
      carving('M23 -35 Q49 -38 48 -14 L45 17 L33 28 L25 13Z',cut);
      path('M30 -9 Q42 -19 43 -6 Q40 7 32 0 Q31 -6 38 -5','',cap,3);
      carving('M0 -37 Q33 -35 30 -6 L25 16 L12 33 L0 40',cap,1.15);
      path('M5 -8 Q18 -4 27 -12 Q21 0 7 0Z',hollow);
      line(light,1.6,8,2,19,0,25,-5);
      line(cut,1.5,7,-15,19,-18,25,-15);
      poly([13,5,26,1,21,14,10,26,15,14],base);
      line(cut,1.4,21,3,17,16);
    });
    poly([-4,-17,4,-17,7,13,0,16,-7,13],cap);
    line(cut,2,3,-12,7,12,0,15,-6,13);
    path('M-12 23 L-4 20 L0 22 L5 20 L12 23 L0 26Z',cut,edge,1);
    path('M-34 -18 Q0 -56 34 -18 L25 -36 L5 -46 L-20 -41Z',base,edge);
    line(light,1.7,-25,-29,0,-39,19,-32);
  }else{ // A leonine lintel, torn away with its mortise.
    pair(()=>{
      carving('M17 -30 L47 -44 L42 -14 L31 -6Z',base);
      poly([27,-29,42,-38,38,-21],cut);
      for(let j=0;j<3;j++)at(27,-11+j*12,.28*j,()=>{
        carving('M-6 0 L11 -8 L26 0 L19 13 L8 19Z',j%2?base:cut);
        line(cap,1.7,7,-4,22,0,18,7);
      });
      carving('M1 -13 L31 -18 L26 0 L10 6Z',hollow);
      carving('M1 -29 L28 -30 L37 -19 L29 -16 L7 -8Z',cap);
      line(light,1.8,4,-27,24,-28);
      carving('M7 6 L23 8 L26 23 L16 38 L12 17Z',cap);
      poly([15,18,21,22,16,32],cut);
    });
    carving('M-5 -16 L6 -14 L14 5 L19 13 L11 22 L-13 21 L-17 7Z',base);
    poly([-10,6,10,6,0,15],hollow);line(edge,2,-12,19,0,16,12,19);
    line(light,1.4,-3,-11,-7,3,7,3);line(cut,2,-7,27,5,30,13,26);
  }
  if(fine){
    g.save();g.clip(new Path2D(contours[face]));
    for(let i=0;i<119;i++){
      const x=n()*88-44,y=n()*94-46;
      oval(x,y,.35+n()*1.7,.28+n()*.55,i%3?edge+'49':light+'88',-.5);
    }
    for(let i=0;i<4;i++){
      const a=i*1.57+n()*.6;
      at(0,0,a,()=>{
        const x=n()*34-17,y=-24+n()*9;
        line(edge,1.55,x,-53,x-4,-34,x+3,y-6,x,y,x+5,y+7);
        line(light,1,x+1,-53,x-3,-34,x+4,y-6,x+1,y);
        line(cut,1.2,x+2,y-6,x+10,y-5,x+13,y-9);
      });
    }
    g.restore();
  }
  // Moss first, then trailing roots and articulated fronds. Leave one
  // window across the opposite socket even on the most overgrown casts.
  function leaf(x:number,y:number,length:number,a:number,z:number) {
    const c=variant.dry?mix('#53392e','#c09949',z):mix('#245041','#98ad43',z);
    at(x,y,a,()=>{
      const w=length*.36;
      poly([0,0,length*.31,-w*.93,length*.68,-w,length,0,length*.71,w*.73,length*.33,w*.81],c,'#1e392c',.95);
      poly([1,0,length*.33,-w*.76,length*.64,-w*.81,length*.92,0],shade(c,.18));
      if(fine)line(variant.dry?tip:z>.55?'#d4df77':'#95b848',.86,0,0,length*.68,-.38);
    });
  }
  function fern(x:number,y:number,a:number,size:number) {
    at(x,y,a,()=>{
      g.scale(size,size);
      line('#223528',2.8,0,0,16,-4,34,0);line(tip,1,0,0,16,-4,34,0);
      for(let i=0;i<6;i++)for(const s of [-1,1]){
        leaf(i*5,-3*sin(PI*i/6),12-i*.95,s*(1.22-.12*i)+.08*i-.24,.2+.1*i);
      }
      leaf(29,-1,9,.26,.77);
    });
  }
  const sites=2+Math.floor(cover*7);
  for(let j=0;j<sites;j++){
    const a=bank+(j%2?-1:1)*(Math.ceil(j/2)*.64+n()*.23),r=(j<3?41:37)-n()*8;
    const x=cos(a)*r*1.12,y=sin(a)*r;
    wash(x,y,31,27,'#0d1d1ac7');
    for(let i=0;i<17;i++)oval(x+n()*21-11,y+n()*18-9,2+n()*6,1+n()*3.5,i%3?green:variant.dry?'#93713a':'#637c3d',n()*PI);
    const l=12+cover*18;
    const X=x*.58+cos(a+1.7)*l,Y=y*.61+sin(a+1.7)*l;
    line('#293225',4,x,y,x*.67,y*.62,X,Y);
    line('#8b8650',1.6,x,y,x*.67,y*.62,X,Y);
    for(let i=0;i<6;i++)leaf(x+n()*12-6,y+n()*12-6,8+n()*11,a+i*1.08,.18+n()*.75);
    if(j%2===0)fern(x,y,a+2.56,(.49+cover*.47)*(.76+n()*.4));
    else for(let i=0;i<4;i++)leaf(lerp(x*.67,X,i*.25),lerp(y*.62,Y,i*.25),7+n()*5,a+2+(i%2)*1.6,.42+n()*.4);
  }
  g.restore();
}
