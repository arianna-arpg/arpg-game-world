import { gateLookOf, EVENT_COLOR } from '../../data/gateVisuals';
import { drawCleftGate } from './worldTears';
import type { RiftworkArt, RiftworkForm } from '../../data/riftworkArt';
import type { EffectVoiceFlash } from './effectVoice';

type Brush=CanvasRenderingContext2D;
type Point=[number,number];
type Phase='erupt'|'occupied'|'repel';
const edge='#302831',ash='#63545a',coal='#513638',horn='#ddaf80',gold='#f0c28b',iron='#687079',light='#adaba4';
const lava='#f58238',heat='#ffce71',wax='#b63e53',chalk='#d3b3b3',tau=2*Math.PI;
function ease(t:number,a:number,b:number):number{const k=Math.min(1,Math.max(0,(t-a)/(b-a)));return k*k*(3-2*k);}
function poly(c:Brush,pts:Point[],color:string,rim=edge):void{
  c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath();
  c.fillStyle=color;c.fill();c.strokeStyle=rim;c.lineWidth=1;c.stroke();
}
function line(c:Brush,pts:Point[],color:string,w=1.25):void{
  c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
  c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,color:string,a=0):void{
  c.beginPath();c.ellipse(x,y,Math.max(.04,rx),Math.max(.04,ry),a,0,tau);c.fillStyle=color;c.fill();
}
function hinge(c:Brush,x:number,y:number,a:number,fn:()=>void):void{c.save();c.translate(x,y);c.rotate(a);fn();c.restore();}
function hornVent(c:Brush,x:number,y:number,size:number,open:number,glow:number):void{
  c.save();c.translate(x,y);c.scale(size,size);
  oval(c,0,1,8.1,3.3,'#554443');oval(c,0,0,6,.8+2.3*open,edge);
  for(const s of [-1,1]){
    c.beginPath();c.moveTo(s*2,1);c.quadraticCurveTo(s*8,-2,s*(7+2*open),-1-9*open);
    c.quadraticCurveTo(s*4,-2-2*open,s*.9,1);c.closePath();c.fillStyle=horn;c.fill();c.strokeStyle=coal;c.lineWidth=.85;c.stroke();
  }
  c.globalAlpha*=glow;oval(c,0,0,2.2,1.3,'#ff9a51');c.restore();
}
function standard(c:Brush,x:number,y:number,k:number,fall:number,accent:string):void{
  hinge(c,x,y,fall*.97+.08,()=>{
    const top=-3-17*k;
    line(c,[[0,1],[0,top]],'#493730',2.6);line(c,[[-.45,0],[-.45,top]],gold,.8);
    poly(c,[[0,top+1],[6,top+3],[11,top+1],[9,top+5],[11,top+9],[5,top+7],[1,top+8]],accent);
    line(c,[[2,top+3],[4,top+4],[6,top+3]],gold,.95);
  });
}
function steppe(c:Brush,t:number,phase:Phase,tint:string):void{
  const stop=phase==='repel',occupied=phase==='occupied';
  for(let i=0;i<5;i++){
    const x=(i-2)*21,y=4-Math.abs(i-2)*4+(i%2)*4;
    const progress=ease(t,.04+i*.055,.36+i*.055),alive=stop?1-ease(t,.14+i*.055,.58+i*.055):progress;
    const b=.78+.18*Math.sin(17*t-i);
    if(i<4)line(c,[[x,y],[x+6,y+2],[x+10,y-.7],[x+16,y+3]],stop?ash:'#88493b',1.8);
    // Three narrow imp talons hook over the lip; the ground retains their tracks between waves.
    oval(c,x,y,6.5+2*b,1+2.9*alive,coal,-.14);
    for(let j=-1;j<=1;j++){
      const reach=(5+(1-Math.abs(j))*3)*alive*b,dx=x+j*3.2,tipX=dx+1.7;
      c.beginPath();c.moveTo(dx-1.8,y+.6);c.quadraticCurveTo(dx-2.9,y-reach,tipX,y-reach-1.2);
      c.quadraticCurveTo(dx+.2,y-reach+2,dx+1.4,y+.9);c.closePath();c.fillStyle='#c8734a';c.fill();c.strokeStyle=coal;c.lineWidth=.8;c.stroke();
      line(c,[[dx-1,y-reach*.55],[tipX,y-reach-1.2]],gold,1);
      if(occupied||stop)line(c,[[dx+1,y+4],[dx+2,y+6.5]],'#815b49',1.3);
    }
    if((occupied||stop)&&(i===0||i===4))standard(c,x-2,y-1,stop?1:progress,stop?1-alive:0,tint);
    if(!occupied){const u=ease(t,.14+i*.055,.54+i*.055);
      c.save();c.globalAlpha*=Math.sin(u*Math.PI);for(let j=0;j<3;j++)oval(c,x+(j-1)*u*6,y-3-u*(9+2*j),1.35,.9,stop?ash:gold);c.restore();}
  }
}
function girder(c:Brush,x:number,y:number,len:number,a:number):void{
  hinge(c,x,y,a,()=>{
    poly(c,[[-2,1],[-2,-len],[2,-len],[2,1]],iron);
    line(c,[[-1,-len],[-1,0]],light,1);oval(c,0,-len+2,1,1.1,brass);
  });
}
const brass='#bb8e59';
function foundry(c:Brush,t:number,phase:Phase,tint:string):void{
  const shut=phase==='repel',rise=ease(t,.04,.40),k=shut?1-ease(t,.18,.73):rise;
  for(const s of [-1,1]){
    const x=s*33;
    poly(c,[[s*8,8],[x+6,2],[x+8,5],[s*12,13]],'#625452');line(c,[[s*10,9],[x+5,3]],brass,1.5);
    poly(c,[[x-s*6,9],[x-s*9,5],[x-s*4,-1],[x+s*5,-2],[x+s*9,3],[x+s*6,8]],'#6e5550');
    line(c,[[x-s*7,4],[x-s*2,1],[x+s*5,1]],'#c59469',1.4);
    const y=7;girder(c,x,y,4+22*k,s*(shut?(1-k)*.80:.05));
    const head=3+9*k;
    poly(c,[[x-s*3,y-head],[x+s*5,y-head-2],[x+s*10,y-head+1],[x+s*8,y-head+5],[x-s*2,y-head+4]],iron);
    line(c,[[x-s*2,y-head],[x+s*4,y-head-1]],light,1.3);
    for(let j=0;j<3;j++){const yy=y-2-j*3;
      line(c,[[x-s*1.5,yy],[x+s*4,yy-1]],k>.36?lava:ash,1.1);}
  }
  // The hammer travels on two guides; the short, bright billet is where the blow lands.
  const strike=phase==='occupied'?(.45+.55*Math.cos(t*12)):1-ease(t,.24,.53);
  for(const side of [-1,1]){
    const x=side*17;
    line(c,[[side*33,8],[x,12],[side*11,9]],'#443c3e',3.4);
    line(c,[[side*33,7],[x,10],[side*11,8]],iron,1.7);
    girder(c,x,8,4+7*k,-side*.22);
  }
  const headY=1-k*(4+9*strike);
  poly(c,[[-12,headY],[-9,headY-5],[9,headY-5],[13,headY-1],[9,headY+2],[-9,headY+2]],'#71524c');
  line(c,[[-10,headY],[9,headY]],gold,1.4);
  poly(c,[[-14,9],[-9,6],[11,6],[14,9],[8,11],[-10,11]],shut?'#695351':'#a45536');
  c.save();c.globalAlpha*=k;line(c,[[-9,7],[8,7]],heat,2);
  for(let i=0;i<5;i++){const u=((t*2+i*.19)%1);oval(c,(i%2?1:-1)*(8+14*u),6-Math.sin(Math.PI*u)*(3+i),1.2,.7,tint);}
  c.restore();
}
function bank(c:Brush,x:number,y:number,i:number,k:number):void{
  const a=i%2?1:-1;
  poly(c,[[x-6,y],[x-3,y-2.5-k*2],[x+2,y-3-k*2],[x+6,y-1],[x+3,y+2],[x-3,y+2]],i%3===0?'#715956':'#5c5050');
  line(c,[[x-4,y-.8],[x-1,y-2.2-k],[x+2+a,y-2.5-k]],'#a58c77',1.1);
}
function river(c:Brush,t:number,phase:Phase):void{
  const stop=phase==='repel',arrive=ease(t,.03,.57),level=stop?1-ease(t,.18,.77):arrive;
  const samples=20;const bed=(x:number)=>5+Math.sin(x*.070)*4.6+Math.sin(x*.139)*2.9;
  const whole:Point[]=[];
  for(let i=0;i<=samples;i++){const x=-40+i*80/samples;whole.push([x,bed(x)-5]);}
  for(let i=samples;i>=0;i--){const x=-40+i*80/samples;whole.push([x,bed(x)+5.4]);}
  poly(c,whole,'#5a3b36');
  const front=stop?1-ease(t,.34,.86):phase==='occupied'?1:ease(t,.02,.54),end=-40+front*80;
  const stream:Point[]=[];
  for(let i=0;i<=samples;i++){const x=-40+(end+40)*i/samples;stream.push([x,bed(x)-4.6*level]);}
  for(let i=samples;i>=0;i--){const x=-40+(end+40)*i/samples;stream.push([x,bed(x)+4.6*level]);}
  if(level>.02){poly(c,stream,lava,'#c76633');c.save();c.globalAlpha*=level;
    for(let i=0;i<4;i++){const u=(t*.77+i*.26)%1,x=-38+(end+38)*u;
      line(c,[[x,bed(x)-1],[Math.min(end,x+3),bed(x+3)-1.4],[Math.min(end,x+6),bed(x+5)-.8]],heat,1.55);}
    c.restore();}
  // A thinner returning arm winds downstream around a raised basalt island.
  const arm=ease(t,.13,.47)*level;
  if(arm>.01){
    c.save();c.globalAlpha*=arm;
    const ex=Math.min(end,33);
    if(ex>-15){const l:Point[]=[];
      for(let i=0;i<=10;i++){const q=i/10,x=-15+(ex+15)*q;l.push([x,bed(x)+4+9*Math.sin(q*Math.PI)]);}
      line(c,l,'#714632',4.8);line(c,l,lava,2.9);line(c,l.slice(3,7),heat,1.2);
    }c.restore();
  }
  for(let i=0;i<12;i++){const x=-37+(i%6)*14+.8*(i%3),s=i<6?-1:1;
    bank(c,x,bed(x)+s*(4.7+1.6*level),i,stop?1-level:level);}
}
function seal(c:Brush,x:number,y:number,r:number,tilt:number,on:number,tint:string):void{
  hinge(c,x,y,tilt,()=>{
    poly(c,[[-r,2],[-r*.72,-r*.47],[-r*.23,-r*.77],[r*.67,-r*.54],[r,1],[r*.53,4],[-r*.64,4]],'#665351');
    poly(c,[[-r*.9,.5],[-r*.65,-r*.43],[-r*.21,-r*.68],[r*.6,-r*.47],[r*.84,.2],[r*.42,2],[-r*.6,2]],'#947871');
    c.save();c.globalAlpha*=on;line(c,[[-r*.43,-.1],[-r*.13,-r*.37],[r*.25,.2],[r*.49,-r*.24]],tint,1.55);c.restore();
  });
}
function sanctum(c:Brush,t:number,phase:Phase,tint:string):void{
  const shut=phase==='repel',sites:Point[]=[[-42,-3],[-19,9],[13,11],[39,0]];
  for(let i=0;i<3;i++){
    const [x,y]=sites[i],[ex,ey]=sites[i+1],u=ease(t,.09+i*.09,.40+i*.09),k=shut?1-ease(t,.19+i*.08,.6+i*.08):u;
    if(k<.04)continue;
    const slack=shut?(1-k)*6:Math.sin(t*9+i)*.7;
    for(const v of [-1,1]){
      c.beginPath();c.moveTo(x,y-v*2);c.quadraticCurveTo((x+ex)/2,(y+ey)/2+slack+v*3,x+(ex-x)*k,y+(ey-y)*k+v*2);
      c.strokeStyle=v===1?wax:'#f1a7a1';c.lineWidth=v===1?1.9:1;c.stroke();
    }
  }
  sites.forEach(([x,y],i)=>{
    const u=ease(t,.02+i*.075,.30+i*.075),k=shut?1-ease(t,.21+i*.08,.65+i*.08):u;
    seal(c,x,y+2-4*k,5+i%2*1.7,(i%2?1:-1)*(.08+(1-k)*.48),k,tint);
  });
}
function scar(c:Brush,t:number,phase:Phase,tint:string):void{
  const k=phase==='repel'?1-ease(t,.12,.74):ease(t,.01,.54);
  poly(c,[[-30,7],[-9,2],[1,4],[16,0],[31,4],[8,8],[-6,6],[-18,10]],coal);
  c.save();c.globalAlpha*=k;line(c,[[-26,7],[-8,4],[2,5],[15,2],[28,4]],tint,1.65);c.restore();
}
function guide(c:Brush,t:number,r:number,a:number,form:RiftworkForm,tint:string):void{
  c.rotate(a);
  for(let i=0;i<4;i++){const v=ease(t,.05+i*.05,.32+i*.09),x=r*.3+i*8;
    c.save();c.globalAlpha*=v;
    if(form==='steppe'){line(c,[[x-3,2],[x+1,0],[x-1,-2]],horn,1.55);line(c,[[x-2,-2],[x-.6,-3.6]],ash,1);}
    else if(form==='foundry'){poly(c,[[x-3,2],[x+1,-1],[x+4,-1],[x+.5,3]],iron);line(c,[[x,0],[x+3,-1]],gold,1);}
    else if(form==='river'){line(c,[[x-5,1],[x-2,-1],[x+2,0],[x+3,-1]],lava,2.4);oval(c,x+.8,-.4,1.9,.6,heat);}
    else if(form==='sanctum')seal(c,x,0,3.4,.18,v,tint);
    else line(c,[[x-3,1],[x,-1],[x+3,0]],tint,1.4);
    c.restore();
  }
}
function fallout(c:Brush,t:number,form:RiftworkForm):void{
  for(let i=0;i<3;i++){
    const u=ease(t,0,.86),s=i%2?-1:1,x=s*(3+i*3)*u,y=2-u*(6+i*3)-Math.sin(Math.PI*u)*4;
    if(form==='sanctum')poly(c,[[x-1,y],[x+1,y-2],[x+2,y+1]],chalk);
    else if(form==='foundry')line(c,[[x-2*s,y+2],[x,y]],gold,1);
    else oval(c,x,y,form==='steppe'?1.4:1.9,1.0,form==='steppe'?horn:lava);
  }
}
/** The same mouth is drawn while enterable and from the first frame of retirement. */
export function drawRiftworkGate(c:Brush,at:{x:number;y:number},form:RiftworkForm,tint:string,time:number,closing:number):void{
  const shut=ease(closing,.02,.81),open=1-shut,look=gateLookOf('demon');
  if(look.rim!==EVENT_COLOR)tint=look.rim;
  if(look.cleft){
    if(open>.001)drawCleftGate(c,at,look.radius*open,look.core,tint,time);
    return;
  }
  c.save();c.translate(at.x,at.y);c.scale(look.radius/34,look.radius/34);c.lineJoin='round';c.lineCap='round';c.globalAlpha*=1-ease(closing,.68,1);
  const width=form==='river'?29:form==='sanctum'?16:form==='steppe'?24:20;
  const height=form==='river'?18:form==='sanctum'?39:form==='foundry'?32:25;
  const w=width*open,h=height*open,base=7;
  oval(c,0,9,29,5,'rgba(37,28,34,.54)');
  if(open>.01){
    if(form==='foundry'){
      const top=base-h;
      poly(c,[[-w,base],[-w,top+4],[-w+3,top],[w-3,top],[w,top+4],[w,base]],'#382b2d',iron);
      poly(c,[[-w-3,top+6],[-w-3,top-1],[-w+3,top-5],[w-2,top-5],[w+3,top-1],[w+3,top+5]],'#817270');
      line(c,[[-w+1,top-3],[w-1,top-3]],light,1.4);
      for(let j=0;j<4;j++){const x=(j-1.5)*w*.42;
        poly(c,[[x-2,top+2],[x+2,top+2],[x+2,top+6+shut*5],[x,top+8+shut*5],[x-2,top+5]],iron);
        oval(c,x,top-1,1,1,brass);}
      line(c,[[-w+2,base-2],[w-2,base-2]],lava,2);
    }else if(form==='river'){
      poly(c,[[-w-2,base],[-w*.85,base-h*.54],[-w*.48,base-h*.96],[-w*.16,base-h*.76],
        [w*.15,base-h*.99],[w*.49,base-h*.72],[w*.8,base-h*.68],[w,base],[w*.35,base+2]],'#773627','#754d44');
      const flow=(s:number)=>Math.sin(time*3+s)*1.1;
      for(let j=0;j<3;j++){const x=(j-1)*w*.44,a=flow(j)*open;
        line(c,[[x-a,base-h*.75],[x+2*a,base-h*.41],[x-a,base-2],[x+3*a,base+2]],j===1?heat:lava,j===1?2.1:3.6);}
    }else if(form==='sanctum'){
      const top=base-h;
      poly(c,[[0,top],[-w,base-h*.42],[-w*.44,base+2],[w*.41,base+2],[w,base-h*.42]],'#3b2634','#b88891');
      line(c,[[-w,base-h*.42],[0,top],[w,base-h*.42]],chalk,2);
      line(c,[[0,top+4],[-w*.61,base-h*.42],[0,base-2],[w*.6,base-h*.42],[0,top+4]],tint,1.15);
      seal(c,0,top-1,5,0,open,tint);
    }else{
      c.beginPath();c.moveTo(-w,base);c.bezierCurveTo(-w-3,base-h*.52,-w*.67,base-h*.94,-w*.24,base-h*.85);
      c.quadraticCurveTo(-w*.06,base-h*1.14,w*.21,base-h*.91);
      c.bezierCurveTo(w*.67,base-h*1.04,w+3,base-h*.53,w,base);c.quadraticCurveTo(0,base+4,-w,base);
      c.fillStyle='#442b29';c.fill();c.strokeStyle=form==='steppe'?'#b38b70':tint;c.lineWidth=2.1;c.stroke();
      if(form==='steppe')for(let j=-2;j<=2;j++){
        const x=j*w*.31,y=base-h*(.89-Math.abs(j)*.11);
        poly(c,[[x-2.2*open,y],[x+2.1*open,y],[x+1.4*open,y+2*open],[x-.8*open,y+(j%2?6:8)*open]],horn);
      }
    }
    c.save();c.globalAlpha*=.34*open;
    for(let j=0;j<3;j++){const u=(time*.65+j/3)%1;oval(c,(j-1)*w*.35+Math.sin(u*5)*2,base-1-u*h*.71,1.4,1.4+u,tint);}c.restore();
  }
  for(const side of [-1,1]){
    const x=side*(w+2);
    if(form==='steppe'){
      for(let j=0;j<3;j++)hornVent(c,x+side*(j-1)*5,base+2+j*.8,.8+j*.12,open,open);
      hinge(c,x+side*2,base+1,side*(.13+.8*shut),()=>{poly(c,[[-3,0],[-3,-10],[-1,-20],[4,-28],[2,-16],[3,-4]],horn);});
    }else if(form==='foundry'){
      girder(c,x,base+1,7+18*open,side*.14*shut);
      poly(c,[[x-side*4,base-3],[x-side*6,base-13],[x+side*3,base-15],[x+side*6,base-4],[x+side*4,base+2]],iron);
      for(let j=0;j<2;j++)line(c,[[x-side*3,base-5-j*4],[x+side*3,base-6-j*4]],brass,1.35);
    }else if(form==='river'){
      for(let j=0;j<3;j++){const xx=x+side*(j-1)*4;
        poly(c,[[xx-4,base+2],[xx-4,base-5-j*open*4],[xx+1,base-8-j*open*4],[xx+4,base-4-j*open*4],[xx+4,base+2]],j===1?ash:coal);
        line(c,[[xx-3,base-5-j*open*4],[xx+1,base-7-j*open*4]],'#b19b88',1);}
      line(c,[[x,base+4],[x-side*7,base+2],[-side*w*.15,base+3]],open>.32?lava:ash,2);
    }else if(form==='sanctum'){
      for(let j=0;j<3;j++)seal(c,x-side*j*2,base-j*open*8.5,6.8,side*.15*j,open,tint);
    }else{bank(c,x,base,side,open);}
  }
  line(c,[[-w-3,base+1],[0,base+4],[w+3,base+1]],open>.2?brass:ash,1.6);
  c.restore();
}
export function paintRiftwork(c:Brush,f:EffectVoiceFlash,t:number,art:RiftworkArt):void{
  const {beat,form}=art;
  if(beat==='threshold'){drawRiftworkGate(c,f.pos,form,f.color,t*1.85,t);return;}
  c.save();c.translate(f.pos.x,f.pos.y);c.lineJoin='round';c.lineCap='round';
  c.globalAlpha*=ease(t,0,beat==='cinders'?.18:.12)*(1-ease(t,.75,1));
  if(beat==='bearing')guide(c,t,f.radius,f.facing??0,form,f.color);
  else if(beat==='cinders')fallout(c,t,form);
  else{
    const scale=Math.max(.88,Math.min(1.62,f.radius/35));
    c.translate(0,beat==='repel'?18:f.radius*.62+5);c.scale(scale,scale);
    if(form==='steppe')steppe(c,t,beat,f.color);
    else if(form==='foundry')foundry(c,t,beat,f.color);
    else if(form==='river')river(c,t,beat);
    else if(form==='sanctum')sanctum(c,t,beat,f.color);
    else scar(c,t,beat,f.color);
  }
  c.restore();
}
