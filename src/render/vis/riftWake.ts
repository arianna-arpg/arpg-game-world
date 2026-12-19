import { RIFT_MATERIALS, type RiftWake } from '../../data/riftWake';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, oval, panel, thread } from './odysseyBrush';
import { faultTrail, tornGround } from './worldTears';

type Brush=CanvasRenderingContext2D;
type Stone=typeof RIFT_MATERIALS[keyof typeof RIFT_MATERIALS];
const tau=Math.PI*2;
const ramp=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
const arc=(t:number,a:number,b:number)=>Math.sin(Math.PI*ramp(t,a,b));

// The same material is drawn coming out, sucked under or carried to the next tear.
export function splinter(c:Brush,m:Stone,x:number,y:number,angle:number,size:number,curl:number){
  if(size<.02)return;
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  if(m.grain==='tendon'){
    const bend=5+6*curl;
    c.beginPath();c.moveTo(-6,3);c.bezierCurveTo(2,2,1,-bend,10,-bend);
    c.bezierCurveTo(5,-bend+2,7,3,-5,6);c.closePath();
    c.fillStyle=m.dark;c.fill();c.lineWidth=1;c.strokeStyle=m.vein;c.stroke();
    thread(c,-4,4,2,3,4,-bend+3,m.edge,.9);
    oval(c,-2,3,1.5,1,m.vein);
  }else if(m.grain==='prism'){
    panel(c,[-7,0,-1,-4,10,0,-1,4],m.dark,m.vein,1);
    panel(c,[-6,0,-1,-3,9,0,0,.8],m.edge,m.vein,.6);
    thread(c,-9,0,-12,curl*4,-16,curl*3,m.vein,.8);
  }else{
    panel(c,[-7,-2,-2,-5,6,-3,8,0,4,4,-4,5],m.dark,'#271925',1.2);
    panel(c,[-6,-2,-1,-4,5,-2,0,0],m.vein,m.dark,.6);
    thread(c,-4,4,3,0,0,-2,m.edge,1.4);
    thread(c,-8,0,-12,-curl*4,-16,-curl*3,m.vein,1.4);
  }
  c.restore();
}

export function crest(c:Brush,m:Stone,t:number,gate:boolean){
  // A low seam locks on a full clear. At a reward portal the two
  // ribbed jambs instead climb the sides, leaving the passage open.
  const join=ramp(t,.04,.56), shine=arc(t,.24,.9);
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const x=(i-2)*14;
    const u=ramp(t,.06+i*.044,.44+i*.044);
    const a=gate?side*(.18+i*.29):0;
    const dx=gate?side*(21+10*(1-u))*Math.cos(a):x;
    const dy=gate?1-44*Math.abs(Math.sin(a))*u:side*(22-18*u)*(1-Math.abs(i-2)*.18);
    if(gate && m.grain==='tendon' && side>0){
      // Curl both banks in towards the throat. A rotation points the
      // right-hand tendons away from the stone they should cling to.
      c.save();c.scale(-1,1);
      splinter(c,m,-dx,dy,-Math.PI/2+a,1.06*u,1-u);
      c.restore();
    }else splinter(c,m,dx,dy,gate?-Math.PI/2-a:-side*Math.PI/2,1.06*u,1-u);
    if(!gate)thread(c,dx-6,dy,dx,dy-side*6*shine,dx+6,dy,m.vein,1.3*join+.1);
  }
  if(!gate){
    thread(c,-34*join,0,0,-2,34*join,0,m.edge,.4+2.6*shine);
    for(let j=0;j<7;j++)oval(c,(j-3)*9,-(7+j%3*6)*shine,1,2*shine,m.edge);
  }else{
    for(const s of [-1,1])thread(c,s*21,1,s*27,-42*join,0,-44*join,m.edge,1.7*shine+.1);
  }
}

/** Finish where the simulation left the banks. The trail supplies local
 *  orientation while the outbound leg follows the actual map or chase bearing. */
export function paintRiftWake(c:Brush,f:EffectVoiceFlash,t:number,form:RiftWake){
  const trace=f.faultTrace;
  if(!trace)return;
  const m=RIFT_MATERIALS[trace.variant as keyof typeof RIFT_MATERIALS]??RIFT_MATERIALS.abyssal;
  const opening=form==='faultBloom',gate=form==='faultGate',thin=form==='faultHush';
  const collapse=thin||form==='faultSink',flight=form==='faultFlight';
  const opacity=1-ramp(t,.68,1);
  c.save();c.lineJoin=c.lineCap='round';
  const close=ramp(t,.04,collapse ? .71 : .54);
  let angle=0;
  if(!opening&&!gate){
    c.save();
    c.globalAlpha*=opacity*(1-ramp(t,.2,.81));
    angle=faultTrail(c,trace.trail,f.pos,trace.rock,f.color);
    const length=(thin?16:42)*(1-.65*close);
    tornGround(c,f.pos,length,(thin?4:26)*(1-close)+.6,angle,trace.rock,f.color,trace.seed,close>.88);
    c.restore();
  }
  c.translate(f.pos.x,f.pos.y);
  c.globalAlpha*=opacity*ramp(t,0,.11);
  if(gate)crest(c,m,t,true);
  else if(form==='faultSeal'){
    c.rotate(angle);crest(c,m,t,false);
  }else if(thin){
    // An abandoned crawl loses its heat from the head back to the
    // previous turn. Each ember dies on the actual path.
    const trail=trace.trail;
    for(let j=0;j<trail.length;j++){
      const at=trail[trail.length-1-j];
      const u=ramp(t,.02+.45*j/trail.length,.50+.45*j/trail.length);
      const x=at.x-f.pos.x,y=at.y-f.pos.y;
      const size=Math.sin(Math.PI*u);
      oval(c,x,y,5*size,2.6*size,m.dark);
      splinter(c,m,x+Math.sin(j*7)*6*size,y-15*size,angle+Math.PI,.70*size,u);
      thread(c,x,y,x-2,y-6*size,x,y-12*size,m.vein,1.6*size+.05);
    }
  }else if(form==='faultTurn'){
    c.rotate(f.facing??0);
    const q=ramp(t,.03,.61);
    // A low mineral vein follows the outgoing cut. It never jumps
    // into the air like the inter-zone diversion.
    for(let j=0;j<6;j++){
      const u=ramp(q,j*.108,j*.108+.45),x=8+10*j;
      const y=(j%2?1:-1)*5;
      const v=Math.sin(Math.PI*u);
      if(v<=0)continue;
      thread(c,x-10,-y*.5,x-2,y,x+3,y,trace.rock,5*v);
      thread(c,x-10,-y*.5,x-2,y,x+3,y,m.edge,1.65*v);
      splinter(c,m,x,y*(.8+v),y*.16,.86*v,q);
    }
    for(const side of [-1,1]){
      const rise=arc(t,.08,.84);
      thread(c,0,0,24*rise,side*18*rise,49*rise,side*3,m.vein,1.6*rise+.05);
    }
  }else if(flight){
    c.rotate(f.facing??0);
    const reach=108;
    const lift=24;
    for(const side of [-1,1]){
      const u=ramp(t,.1,.77),tail=ramp(t,.34,.94);
      const y=(q:number)=>side*(1-q)*10-lift*Math.sin(q*Math.PI);
      for(const [color,width] of [[m.dark,5],[m.vein,2.7],[m.edge,1]] as const){
        c.beginPath();
        for(let j=0;j<=18;j++){
          const q=tail+(u-tail)*j/18;
          c.lineTo(reach*q,y(q));
        }
        c.strokeStyle=color;c.lineWidth=width;c.stroke();
      }
    }
    for(let j=0;j<8;j++){
      const q=ramp(t,.02+j*.04,.62+j*.04);
      const x=q*reach,y=-lift*Math.sin(Math.PI*q)+(1-q)*(j%2?12:-12);
      splinter(c,m,x,y,-Math.cos(q*Math.PI)*.55,Math.sin(Math.PI*q)*(j===0?1.4:.85),q);
    }
  }else{
    // A split casts fragments away. A timeout pulls them back beneath
    // the terrain, winding down to a dark, unlit scar.
    const n=14;
    for(let j=0;j<n;j++){
      const a=j*tau/n,delay=(j%4)*.036;
      const q=ramp(t,delay,.78+delay);
      const d=collapse?1-q:q;
      const length=62+(j%3)*6;
      const x=Math.cos(a)*(7+d*length),y=Math.sin(a)*(4+d*length*.6)-Math.sin(q*Math.PI)*(collapse?10:25);
      const size=arc(t,delay,.84+delay)*.93;
      c.save();
      if(collapse)c.globalAlpha*=1-.65*q;
      if(m.grain==='tendon'||collapse)thread(c,x*.3,y*.15,x*.64+5,y*.38,x,y,m.vein,.95*size+.1);
      splinter(c,m,x,y,a+(collapse?Math.PI:0)+q*.8,size,q);
      c.restore();
    }
    if(collapse){
      c.rotate(angle);
      const w=32;
      for(const s of [-1,1])thread(c,-w,0,0,s*19*(1-close),w,0,trace.rock,4);
      thread(c,-w,0,0,-1,w,0,'#221c24',1.8);
    }
  }
  c.restore();
}
