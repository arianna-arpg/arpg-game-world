import type { HuntSignArt, HuntSignature } from '../../data/huntSigns';
import type { EffectVoiceFlash } from './effectVoice';
import { drawQuarryTrack } from './quarryTrack';

type Brush = CanvasRenderingContext2D;
const tau = Math.PI*2;
function ease(v:number):number {const x=Math.max(0,Math.min(1,v));return x*x*(3-2*x);}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,a:number,ink:string):void {
  c.fillStyle=ink;c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fill();
}
function stroke(c:Brush,color:string,width:number):void {c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function blade(c:Brush,x:number,y:number,length:number,bend:number,color:string):void {
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+length*.55,y-2-bend,x+length,y-bend);
  c.quadraticCurveTo(x+length*.5,y-bend+1.8,x,y+1.5);c.fillStyle=color;c.fill();
}
/** A broken twig and matted grass are legible even before the quarry is known. */
export function drawTrailBed(c:Brush,amount:number):void {
  c.save();c.globalAlpha*=amount;
  oval(c,0,1,19,7,-.19,'#665941');oval(c,0,0,15,4,-.19,'#493e30');
  for(let j=0;j<8;j++){
    const x=-16+j*4,y=j%2?3:-3;
    blade(c,x,y,6+j%4,(j%2?1:-1)*(2+j%3),'#a39a68');
  }
  c.beginPath();c.moveTo(-15,5);c.lineTo(-5,1);c.lineTo(0,-4);c.moveTo(1,-5);c.lineTo(10,-10);c.lineTo(14,-9);
  stroke(c,'#4c3929',3.4);stroke(c,'#d3b889',1.45);
  c.restore();
}
/** Loose material under each body has its own weight, lift and silhouette. */
function castOff(c:Brush,shape:HuntSignature,x:number,y:number,side:number,t:number,size:number):void {
  const k=ease(t);c.save();c.translate(x,y);c.scale(size,size);
  c.globalAlpha*=ease(t/.16)*ease((1-t)/.42);
  for(let j=0;j<3;j++){
    const u=(j+1)/3,dx=-u*(4+9*k),dy=side*(3+u*9*k);
    c.save();c.translate(dx,dy);
    if(shape==='downwash'){
      c.rotate(side*(.25+u*.6+k*.7));c.beginPath();c.moveTo(-7,1);c.quadraticCurveTo(-2,-4,5,-1);c.lineTo(3,0);c.lineTo(6,0);c.quadraticCurveTo(2,3,-7,1);
      c.fillStyle='#c9af8b';c.fill();c.beginPath();c.moveTo(-7,1);c.lineTo(5,-.4);stroke(c,'#524437',1);
    }else if(shape==='scaleLoop'){
      c.beginPath();c.ellipse(0,0,3+5*k,1.3+2*k,side*.3,0,Math.PI*1.45);stroke(c,'#9cc7bc',1.2);
      oval(c,2,-2*Math.sin(t*Math.PI),1.25,1.6,0,'#d6ded0');
    }else if(shape==='sootPad'){
      const h=(6+j)*k;oval(c,-k*4,-h,2.4+1.4*k,2.8+2*k,side*.6,'rgba(80,68,83,.72)');
      oval(c,1,-h-2,1.1,.7,0,'#b4a5ad');
    }else if(shape==='longDigits'){
      c.rotate(side*(.5+u));blade(c,0,-2*Math.sin(t*Math.PI),5+u*3,1,'#d7cdb4');
    }else if(shape==='mixedSpoor'){
      c.beginPath();c.moveTo(-3,2);c.quadraticCurveTo(0,-4,4,0);stroke(c,j%2?'#c4a86c':'#aa8057',1.7);
    }else if(shape==='ironHeel'){
      c.rotate(j+k*.3);c.fillStyle='#4e5556';c.fillRect(-2,-2,4,4);c.fillStyle='#b8b6a1';c.fillRect(-2,-2,3,1.2);
    }else{
      c.rotate(j+.45*k);oval(c,0,-3*Math.sin(t*Math.PI),2.8,1.8,0,'#75553e');oval(c,0,-1-3*Math.sin(t*Math.PI),2,1,0,'#c39e6c');
    }
    c.restore();
  }
  c.restore();
}
function contour(c:Brush,points:readonly (readonly [number,number])[],fill:string,edge:string):void{
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.closePath();c.fillStyle=fill;c.fill();stroke(c,edge,1);
}
function finalSign(c:Brush,f:EffectVoiceFlash,t:number,shape:HuntSignArt['shape']):void {
  const seat=ease((t-.05)/.51),fall=ease((t-.19)/.51),r=Math.max(18,Math.min(33,f.radius));
  c.save();c.translate(f.pos.x,f.pos.y);c.globalAlpha*=ease(t/.13)*(1-ease((t-.77)/.23));
  // Leave the actual loot at the center. Land the last sign just beyond the shoulder.
  const a=(f.facing??0)+Math.PI*.57;
  c.translate(Math.cos(a)*r*.85,Math.sin(a)*r*.59);
  const scale=Math.max(.86,Math.min(1.32,r/24));c.scale(scale,scale);
  if(shape==='downwash'){
    const flutter=Math.sin(t*21)*(1-fall);c.save();c.translate(4*flutter,-16*(1-fall));c.rotate(-.32+flutter*.38);
    c.beginPath();c.moveTo(-10,4);c.bezierCurveTo(-6,-3,2,-9,12,-9);c.lineTo(9,-4);c.lineTo(6,-4);c.lineTo(7,-2);c.bezierCurveTo(3,2,-4,5,-10,4);
    c.fillStyle='#e8c699';c.fill();stroke(c,'#614738',1);c.beginPath();c.moveTo(-13,6);c.quadraticCurveTo(-3,1,10,-8);stroke(c,'#775d47',1.2);c.restore();
    for(let i=0;i<2;i++){const u=ease((t-.16-i*.13)/.5);c.save();c.globalAlpha*=Math.sin(Math.PI*u);c.beginPath();c.ellipse(0,3,6+12*u,2+4*u,0,.12,2.8);stroke(c,'#ccb997',1.1);c.restore();}
  }else if(shape==='scaleLoop'){
    // A single tapering cast of scales relaxes in one traveling bend.
    const spine=Array.from({length:17},(_,i)=>{
      const k=i/16,release=ease((t-k*.23)/.55),amp=4.5-2.3*release;
      return {x:-13+27*k+2*release*k,y:Math.sin(k*6.6-1.4*release)*amp-3*(1-release),
        w:(1-k*.84)*(1.8+.9*Math.sin(Math.PI*k))};
    });
    c.beginPath();c.moveTo(spine[0].x,spine[0].y-spine[0].w);
    for(const p of spine)c.lineTo(p.x,p.y-p.w);
    for(let i=spine.length-1;i>=0;i--){const p=spine[i];c.lineTo(p.x,p.y+p.w);}
    c.closePath();c.fillStyle='#86a79d';c.fill();stroke(c,'#3e514d',1.1);
    for(let i=1;i<15;i+=2){
      const p=spine[i];c.beginPath();c.moveTo(p.x-.9,p.y-p.w*.63);c.lineTo(p.x+.7,p.y);c.lineTo(p.x-.9,p.y+p.w*.6);stroke(c,'#d2d9bb',.82);
    }
    c.save();c.globalAlpha*=Math.sin(Math.PI*fall);c.beginPath();c.ellipse(0,2,7+12*fall,3+3*fall,-.13,.2,5.6);stroke(c,'#8cc5c6',1);c.restore();
  }else if(shape==='sootPad'){
    c.save();c.globalAlpha*=.88*(1-.5*fall);drawQuarryTrack(c,'sootPad',12,.45);c.restore();
    for(let i=0;i<5;i++){const u=ease((t-i*.055)/.66);c.save();c.globalAlpha*=Math.sin(Math.PI*u)*.72;
      const x=(i-2)*3+Math.sin(u*5+i)*2;oval(c,x,-4-12*u,2+2*u,3+2*u,.22,'#534b59');
      oval(c,x-.7,-3-12*u,1,1.8,0,'#93878c');c.restore();}
    for(const side of [-1,1]){c.save();c.globalAlpha*=1-fall;oval(c,side*3,-5,1.2,1.6,side*.2,'#fac37d');c.restore();}
  }else if(shape==='longDigits'){
    for(let i=0;i<4;i++){
      const x=(i-1.5)*3.4; c.beginPath();c.moveTo(x*.68,6);
      c.bezierCurveTo(x,1,x*1.5,-6-4*seat,x*1.4+2,-10+4*fall+i%2*2);
      stroke(c,'#514130',2.7);stroke(c,'#c3aa87',.9);
      blade(c,x*1.3,-6+i%2*2,3+3*fall,1+2*seat,'#b19a65');
    }
    oval(c,0,7,4.8,2.1,-.12,'#6d5c48');
  }else if(shape==='ironHeel'){
    c.save();c.translate(0,-12*(1-seat));c.rotate(-.46*fall);
    contour(c,[[-5,-9],[4,-9],[5,-1],[10,1],[10,5],[-6,5],[-6,1]],'#797e83','#3a393d');
    contour(c,[[-4,-8],[0,-9],[1,-1],[-3,1]],'#b1b3ad','#59595a');c.restore();
    for(const s of [-1,1]){c.beginPath();c.moveTo(s*4,6);c.lineTo(s*(4+6*seat),7+seat);c.lineTo(s*(5+12*fall),6);stroke(c,'#98c0c4',1.1);}
  }else if(shape==='mixedSpoor'){
    for(let i=0;i<3;i++){
      const u=ease((t-i*.09)/.48),a=i*2.094-1.45;c.save();
      c.translate(Math.cos(a)*(5+4*u),Math.sin(a)*(4+3*u));c.rotate(a+.5);
      if(i===0){oval(c,0,0,4,3.5,0,'#70553c');for(let j=0;j<3;j++)oval(c,(j-1)*2.7,-4,1.1,1.8,0,'#c7aa7b');}
      if(i===1){for(const side of [-1,1])oval(c,side*2.4,0,1.8,4,side*.22,'#a3906c');}
      if(i===2){for(let j=0;j<3;j++)contour(c,[[j*2-4,-3],[j*2,0],[j*2-3,3]],'#c2ae76','#6f6349');}c.restore();
    }
  }else if(shape==='splitHoof'){
    c.save();c.rotate(-.28);c.scale(.74+.26*seat,.65+.22*seat);
    oval(c,0,1,11,8,0,'#816e4d');drawQuarryTrack(c,'splitHoof',11,.46);
    for(const s of [-1,1]){
      c.beginPath();c.moveTo(5,s*3);c.lineTo(8+3*seat,s*(4+seat));c.lineTo(11+5*fall,s*(4+2*fall));stroke(c,'#c4ab79',1.15);
    }
    c.restore();
    for(let j=0;j<4;j++){const x=(j-1.5)*5;oval(c,x*(1+fall),5+Math.abs(x)*.24-5*Math.sin(Math.PI*fall),1.8,1.2,0,'#af9369');}
  }else{
    drawTrailBed(c,1-.6*fall);
  }
  c.restore();
}
export function drawHuntSign(c:Brush,f:EffectVoiceFlash,t:number,art:HuntSignArt):void {
  const {beat,shape}=art,r=f.radius;
  if(beat==='slain'){finalSign(c,f,t,shape);return;}
  c.save();c.translate(f.pos.x,f.pos.y);c.rotate(f.facing??0);c.lineJoin='round';c.lineCap='round';
  if(beat==='trail'||beat==='den'||beat==='lair'){
    const a=ease(t/.12)*ease((1-t)/.32);
    c.save();c.globalAlpha*=a;c.scale(beat==='trail'?.85:1.15,beat==='trail'?.85:1.15);drawTrailBed(c,1);
    if(beat!=='trail'){
      // Expose one diagnostic impression inside the shallow resting hollow. Its wide, pressed
      // margin stays readable beside the smaller marching trail, even against dark ground.
      oval(c,0,0,24,13,-.11,'#836e50');oval(c,1,-1,21,10,-.11,'#ad9672');
      oval(c,1,-1,18,8,-.11,'#857353');
      if(shape!=='unread'){
        c.save();c.translate(1,-1);drawQuarryTrack(c,shape,13,.38);c.restore();
      }
      for(const side of [-1,1]){
        for(let j=0;j<8;j++){
          const angle=(j+.4)/9*Math.PI, x=21*Math.cos(angle), y=side*10*Math.sin(angle);
          blade(c,x,y,side*6+2,side*(2+3*ease(t/.42)),j%2?'#c0aa7a':'#928961');
        }
      }
    }
    c.restore();
  }
  const count=beat==='den'?2:beat==='stand'?4:beat==='arrival'?4:5;
  for(let i=0;i<count;i++){
    const u=i/(count-1),side=i%2?1:-1,local=(t-i*.075)/.7;
    if(local<=0||local>=1)continue;
    let x=0,y=0,angle=0;
    if(beat==='stand'){
      // Drag to a halt and plant both forefeet facing the hunter. The skid stays on the ground.
      x=(i<2?-1.12:1.16)*r;y=side*(1.02+.13*u)*r;angle=i<2?Math.PI+side*.27:side*.13;
      c.save();c.globalAlpha*=ease(local/.22)*ease((1-local)/.48);
      const drag=ease(local/.28),back=r*.89;
      c.beginPath();c.moveTo(x-back,y+side*r*.32);c.quadraticCurveTo(x-back+back*.55*drag,y+side*r*.29,x-back+back*drag,y+side*r*.32*(1-drag));
      stroke(c,'#44382f',4.8);stroke(c,'#b9a27b',1.55);c.restore();
    }else if(beat==='den'){
      x=side*r*.58;y=-side*r*.31;angle=side*1.74;
    }else if(beat==='arrival'){
      x=(-2.55+u*2.36)*r;y=(side*(.64+.44*u)+Math.sin(u*Math.PI)*.28)*r;
    }else if(beat==='escape'){
      // The exit can be right on the map boundary. Keep the run-up on the approach side:
      // short steps near the point of departure, then an extended stride through the gate.
      x=(-1.38+.82*u+1.55*u*u)*r;y=side*(.31+.10*u)*r;angle=.09*side;
    }else{
      x=((beat==='lair'?.94:.15)+u*1.95)*r;y=side*(.14+.18*u)*r;angle=.11*side;
    }
    c.save();c.translate(x,y);c.rotate(angle);
    if(shape==='unread'){
      c.globalAlpha*=ease(local/.16)*ease((1-local)/.45);
      oval(c,0,1,7.5,3.3,-.13,'#6a5b44');
      c.beginPath();c.moveTo(-7,2);c.quadraticCurveTo(-2,5,6,2);stroke(c,'#c3ad80',1.1);
      for(let j=0;j<5;j++)blade(c,-7+j*2,(j%2?1:-1)*(1+j%3),7+j,(1-ease(local/.36))*5+side*2,j%2?'#a58e61':'#d3bc88');
    }else{
      const size=Math.max(9,Math.min(19,r*(beat==='stand'?.53:.43)));
      c.save();drawQuarryTrack(c,shape,size,local);c.restore();
      castOff(c,shape,0,side*size*.56,side,local,size/12);
    }
    c.restore();
  }
  c.restore();
}
