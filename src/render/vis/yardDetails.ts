// Shared by the game and the World Fieldbook. Work in the local frame of the
// base, so terrain shadows and edge fragments move with their parent.
import { basinWater } from './waterSurface';
import { shade as tone, mix } from './color';

type Context = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;
type Piece = { pos:{x:number;y:number}; radius:number; rot?:number };
const { PI, sin, cos, abs, hypot, min, atan2 } = Math;
const T=PI*2, ink='#38252c';

export function siteBrush(g:Context, seed:number) {
  const n=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  function at(x:number,y:number,a:number,f:()=>void){
    g.save();g.translate(x,y);g.rotate(a);f();g.restore();
  }
  function G(x:number,y:number,u:number,v:number,...cols:string[]){
    const grad=g.createLinearGradient(x,y,u,v);
    cols.forEach((c,i)=>grad.addColorStop(i/(cols.length-1),c));
    return grad;
  }
  function finish(f:Fill|null,s?:string,w=1){
    if(f){g.fillStyle=f;g.fill()}
    if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke()}
  }
  function P(p:number[],f:Fill|null,s?:string,w=1){
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    if(f)g.closePath();
    finish(f,s,w);
  }
  function B(x:number,y:number,w:number,h:number,f:Fill,s?:string,l=1){
    P([x,y,x+w,y,x+w,y+h,x,y+h],f,s,l)
  }
  function L(f:string,w:number,...p:number[]){P(p,null,f,w)}
  function O(x:number,y:number,r:number,h:number,f:Fill|null,s?:string,w=1,a=0){
    g.beginPath();g.ellipse(x,y,r,h,a,0,T);finish(f,s,w)
  }
  function A(x:number,y:number,u:number,v:number,X:number,Y:number,f:string,w:number){
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(u,v,X,Y);finish(null,f,w)
  }
  function W(x:number,y:number,r:number,h:number,f:string){
    g.save();g.translate(x,y);g.scale(r,h);
    const q=g.createRadialGradient(0,0,0,0,0,1);
    q.addColorStop(0,f);q.addColorStop(1,f.slice(0,7)+'00');
    g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()
  }
  function chips(x:number,y:number,r:number,ash=false){
   at(x,y,0,()=>{
    g.scale(r/32,r/32);
    if(ash){
     W(0,0,64,47,'#462124bd');O(0,0,32,23,G(0,-24,2,19,'#3a2931b6','#261d25ef','#6a473b8e'))
    }
    for(let j=0;j<33;j++){
     const a=n()*T,z=j<9?6+n()*17:23+n()*17,X=cos(a)*z,Y=sin(a)*z*.69,h=(j<9?1.55:2.31)+n()*3.78;
     at(X,Y,a,()=>{
      W(0,1,h*1.95,h*1.76,'#271823ce');
      const color=mix('#544045','#b18b6a',n()*.81+.1);
      P([-h,0,-h*.4,-h*.67,h*.57,-h*.58,h,0,h*.25,h*.78,-h*.74,h*.46],tone(color,-.34),'#31212a96',.67);
      P([-h,0,-h*.4,-h*.67,h*.57,-h*.58,h,0,h*.27,h*.18],color);
      L('#f0c492aa',.84,-h,0,-h*.4,-h*.67,h*.57,-h*.58)
     })
    }
   })
  }
  function jaw(){
   W(1,0,55,33,'#57192bce');W(0,4,42,12,'#37162afc');
   for(let j=0;j<28;j++){
    const x=n()*68-34,z=n()*18+10;
    A(x*.81,0,x*.84+5,z*.43,x*1.3,z*.77,'#66233682',n()*5+1);
    A(x*.81,0,x*.84+5,z*.43,x*1.3,z*.77,'#ce6a547e',1)
   }
   A(-35,0,0,-25,35,0,'#702534',11);
   for(let i=-4;i<=4;i++){
    const x=i*7.6,y=4-.59*i*i,h=13+n()*11+(abs(i)===3?22:abs(i)===1?10:0),tip=x*.72+n()*5-3;
    P([x-5,y+3,x-4,y-h*.46,tip,y-h,x+4,y-h*.57,x+6,y],G(x-4,y-h,x+1,y,'#fff5cf','#e6c597','#af745e','#843842'),'#612335',1.04);
    P([x-4,y,x-3,y-h*.45,tip,y-h,x,y-h*.49],'#fff6ce9e');
    O(x,y+1,6,4,'#a74746')
   }
   for(let i=0;i<4;i++)A(-37,-4+i*2,0,21+i*2,37,-5+i*2,['#64202e','#da7760','#a44442cb','#812e3489'][i],3.62);
   for(let i=0;i<43;i++){const x=n()*79-40;O(x,n()*9+10-.007*x*x,n()*3+1,n()*2+1,i%2?'#59292a93':'#ba735658')}
  }
  function roof(variant?:string){
   const stone=variant==='arch',slate=variant==='slate';
   if(stone){
    for(const s of [-1,1])for(let j=0;j<4;j++)B(s*26-5,-35+j*8,10,8,'#8c7868',ink,1);
    for(let j=0;j<11;j++){
     const p=(i:number,r:number)=>[r*cos(i*PI/11),-34-r*.8*sin(i*PI/11)];
     P([...p(j,21),...p(j,32),...p(j+1,32),...p(j+1,21)],j===5?'#e1b579':mix('#917c69','#ceba9a',n()),ink,.92);
     L('#ffdfa5',1,...p(j,31),...p(j+1,31))
    }
    return
   }
   B(-32,-38,64,5,'#865339',ink,1);
   for(const s of [-1,1]){
    for(let j=0;j<4;j++)for(let l=0;l<4;l++){
     const p=(i:number,k:number)=>[s*(i*9.5+k*.85),-59+6.6*i-3.8*k];
     P([...p(j,l),...p(j+1,l),...p(j+1,l+1),...p(j,l+1)],tone(slate?s<0?'#6e7780':'#4a5260':s<0?'#b35636':'#873b32',n()*.29-.13),ink,.78);
     L(slate?'#b4c3c9':'#f2935e',.9,...p(j+1,l),...p(j+1,l+1))
    }
    L(ink,4.7,0,-59,s*38,-32);L('#e2ac64',2,0,-60,s*38,-33)
   }
   L('#ebb57a',2,0,-59,0,-74)
  }
  function spring(pos = {x:0,y:0}, scale=1, time=0){
   const pool = (cy:number,rx:number,ry:number) => {
     g.save();g.translate(0,cy);g.scale(1/scale,1/scale);
     basinWater(g,{x:pos.x,y:pos.y+cy*scale},time,rx*scale,ry*scale);
     g.restore();
   };
   W(0,3,64,42,'#173432d1');
   O(0,5,39,24,'#354a47','#342934',2);pool(2,33,19);
   for(let j=0;j<15;j++){
    const a=j*T/15;
    O(cos(a)*36,4+sin(a)*21,7.6,4.37,j%2?'#736953':'#59534b',ink,.94,a+PI/2)
   }
   B(-9,-31,18,35,G(-9,0,9,0,'#b39a69','#655849','#413b44'),ink,1);
   P([-24,-32,24,-32,16,-19,0,-14,-16,-19],'#716456',ink,1.2);
   O(0,-32,24,10,'#796c5a','#d7bb80',1.68);pool(-32,19,7);
   for(const s of [-1,1]){
    A(s*15,-31,s*26,-24,s*22,5,'#55bca7bf',7);
    A(s*15,-31,s*26,-24,s*22,5,'#cdfccfdb',1.8);
    O(s*22,6,7,2,null,'#eaffe1cb',1.6)
   }
   W(0,-40,35,32,'#6cdcb4a3');
   P([0,-59,6,-47,0,-38,-6,-47],'#eaffc6','#8bf5c8',1.47)
  }
  return { jaw, roof, chips, spring, at, P, G, A, O, W, L, B, n };
}

// Follow the native lane in placement order. The same distance threshold
// as pathBand prevents a clipped or separate group bridging open ground.
export function railBed(g:Context, track:readonly Piece[]){
  const groups:Piece[][]=[[]];
  for(const d of track){
    const group=groups[groups.length-1],prev=group[group.length-1];
    if(prev&&hypot(prev.pos.x-d.pos.x,prev.pos.y-d.pos.y)>1.35*(d.radius+prev.radius))groups.push([]);
    groups[groups.length-1].push(d);
  }
  g.save();g.lineCap=g.lineJoin='round';
  const bands:[number,string][]=[[2.18,'#32222c3b'],[1.78,'#3a252ab3'],[1.5,'#c09361'],[1.26,'#50302c'],[1.05,'#876047'],[.84,'#38262c'],[.63,'#af8154'],[.47,'#5b3e36']];
  for(const [width,color] of bands){
    g.strokeStyle=color;
    for(const group of groups){
      if(!group.length)continue;
      const p=group[0].pos,q=group[group.length-1].pos,r=group[0].radius;
      g.lineWidth=width*r;
      g.beginPath();g.moveTo(p.x,p.y);
      for(const {pos:{x,y}} of group)g.lineTo(x,y);
      if(group.length>6&&hypot(p.x-q.x,p.y-q.y)<2.7*r)g.closePath();
      g.stroke();
    }
  }
  for(const group of groups)group.forEach(({pos:p,radius:r},i)=>{
    const u=group[i+1]?.pos||group[i-1]?.pos;if(!u)return;
    g.save();g.translate(p.x,p.y);g.rotate(atan2(u.y-p.y,u.x-p.x));
    for(const s of [-1,1]){
      const y=s*r*.58;
      g.fillStyle='#453735';g.fillRect(-2.2,y-4,4.5,8);
      g.fillStyle='#edc37c';g.beginPath();g.arc(0,y,min(1.38,r*.11),0,T);g.fill();
    }
    g.restore();
  });
  g.restore();
}

export function yardPiece(g:Context,d:Piece,k:'jaw'|'well'|'chips'|'spring',time=0){
  const {x,y}=d.pos,r=d.radius;
  const seed=(x*73+y*313)|0,brush=siteBrush(g,seed);
  g.save();g.lineJoin=g.lineCap='round';g.translate(x,y);
  if(k==='chips')brush.chips(0,0,r);
  if(k==='jaw'){g.scale(r/27,r/27);g.rotate(sin(x)*.14);brush.jaw()}
  if(k==='well'){
    const scale=r/32;
    g.scale(scale,scale);
    for(const s of [-1,1]){
      g.fillStyle='#754a32';g.fillRect(s*26-3,-35,6,36);
      g.fillStyle='#d49b61';g.fillRect(s*26-2,-33,1,27)
    }
    g.fillStyle='#582f26';g.fillRect(-31,-26,64,5);
    g.fillStyle='#cc9952';g.fillRect(-30,-26,63,1.4);g.fillRect(-1,-25,2,25);
    brush.roof(['clay','slate','arch'][Math.abs(seed)%3])
  }
  if(k==='spring'){
    const scale=r/23;
    g.scale(scale,scale);brush.spring(d.pos,scale,time);
    for(let i=0;i<8;i++){
      const u=(time*.56+i/8)%1;
      g.fillStyle='#e2ffcf';g.globalAlpha=Math.sin(u*PI);
      g.beginPath();g.arc(17*sin(time*2+i*2.4),-69*u,1.58,0,T);g.fill()
    }
  }
  g.restore();
}
