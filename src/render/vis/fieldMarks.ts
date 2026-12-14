import type { MagneticMark } from '../../engine/magneticField';
import type { MartialMark } from '../../engine/martialInscriptions';
import { drawSkillMark } from './skillBurstVoice';
import { shade, withAlpha } from './color';

type Brush=CanvasRenderingContext2D;
const tau=Math.PI*2;
const iron='#142233', bone='#fff0c4', verdigris='#77d5cc';

function stroke(c:Brush,color:string,width:number) {
  c.strokeStyle=color; c.lineWidth=width; c.stroke();
}

function mote(c:Brush,x:number,y:number,angle:number,size:number,color:string,kind:'facets'|'filings'|'teeth'|'sparks'|'shields') {
  c.save(); c.translate(x,y); c.rotate(angle);
  c.fillStyle=color; c.strokeStyle=shade(color,.67); c.lineWidth=.9;
  drawSkillMark(c,kind,size,angle);
  c.restore();
}

/** Loose iron, a moving current and the floating pieces of a transferred
 * surface all follow the actual endpoints supplied by the simulation. */
export function drawIron(c:Brush,mark:MagneticMark,now:number) {
  const [p,q,b]=mark.points, color=mark.color, light=shade(color,.65);
  c.lineJoin='round'; c.lineCap='round';
  if(mark.kind==='field') {
    const r=mark.size??0;
    if(r<=0) return;
    c.translate(p.x,p.y);
    // Keep the pole's reach legible through the gaps between the filings.
    for(let i=0;i<6;i++){
      const a=i*tau/6+now*.38;
      c.beginPath(); c.arc(0,0,r,a,a+.61);
      stroke(c,withAlpha(iron,.72),2.7); stroke(c,withAlpha(color,.83),1.2);
      const u=(now*1.08+i*.382)%1, t=a+.52-u*.36;
      const reach=(r-4)*(1-u)+Math.min(r*.46,11)*u;
      c.globalAlpha=.28+.72*Math.sin(u*Math.PI);
      mote(c,Math.cos(t)*reach,Math.sin(t)*reach,t+Math.PI,2.8,color,'filings');
      c.globalAlpha=1;
      c.beginPath(); c.arc(0,0,8,a-.1,a+.42);
      stroke(c,light,.95);
    }
    return;
  }
  if(!q) return;
  const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
  if(mark.kind==='current'||mark.kind==='filing'||mark.kind==='shard'){
    c.translate(p.x,p.y); c.rotate(Math.atan2(dy,dx));
    if(mark.kind==='current'){
      c.beginPath(); c.moveTo(0,0); c.lineTo(len,0);
      stroke(c,iron,3.2); stroke(c,color,1.5);
      // A pair of close windings, lit in the direction of travel.
      const turns=Math.max(1,Math.min(7,Math.ceil(len/25)));
      for(let side=-1;side<=1;side+=2){
        c.beginPath(); c.moveTo(0,0);
        const step=len/turns;
        for(let i=0;i<turns;i++) c.quadraticCurveTo((i+.5)*step,side*(3.5+1.6*Math.sin(now*8-i)),(i+1)*step,0);
        stroke(c,withAlpha(light,.59),.85);
      }
      mote(c,len*((now*1.7)%1),0,0,3.4,light,'sparks');
      mote(c,len,0,now*2.5,5,color,'facets');
    } else {
      const w=mark.kind==='shard'?2.7:1.55, cut=.45+.22*Math.sin(now*4+dx+dy);
      c.beginPath(); c.moveTo(-.8,0); c.lineTo(len*.3,-w);
      c.lineTo(len+1.2,0); c.lineTo(len*cut,w*.81); c.closePath();
      c.fillStyle=shade(color,-.34); c.fill(); stroke(c,iron,1.35);
      c.beginPath(); c.moveTo(-.45,0); c.lineTo(len*.31,-w*.92); c.lineTo(len+.95,0); c.closePath();
      c.fillStyle=color; c.fill();
      c.beginPath(); c.moveTo(len*.32,-w*.88); c.lineTo(len*cut,.7); c.lineTo(len+.6,0);
      stroke(c,light,.8);
    }
    return;
  }
  if (!b) return;
  // Use the clipped footprint, including partial sectors cut along shorelines. Adjacent
  // pieces must meet even as the ring deforms around a moving caster.
  const rim=mark.kind==='rim', hole=mark.kind==='cut';
  const d=mark.points[mark.points.length-1];
  let midX=0,midY=0;
  for (const v of mark.points) { midX+=v.x; midY+=v.y; }
  midX/=mark.points.length; midY/=mark.points.length;
  const phase=now*2.8+Math.atan2(dy,dx)*3;
  const wash=hole?'#282035':color;
  c.beginPath(); c.moveTo(p.x,p.y);
  for(let i=1;i<mark.points.length;i++) c.lineTo(mark.points[i].x,mark.points[i].y);
  c.closePath();
  c.fillStyle=withAlpha(wash,rim?.18:hole?.83:.59); c.fill();
  c.save(); c.clip();
  c.beginPath(); c.moveTo(p.x,p.y); c.lineTo(q.x,q.y); c.lineTo(b.x,b.y);
  c.lineTo(midX,midY); c.closePath();
  c.fillStyle=withAlpha(hole?iron:light,(rim?.14:.27)+.08*Math.sin(phase)); c.fill();
  c.beginPath(); c.moveTo(q.x,q.y); c.lineTo(b.x,b.y);
  stroke(c,iron,2.1); stroke(c,hole?'#998397':light,1.05);
  if(!rim){
    c.beginPath(); c.moveTo(p.x,p.y); c.lineTo(midX,midY); c.lineTo(b.x,b.y);
    stroke(c,withAlpha(iron,.7),1.2);
    c.beginPath(); c.moveTo(p.x,p.y); c.lineTo(d.x,d.y);
    stroke(c,withAlpha(hole?'#887687':color,.85),1.35);
  }
  const u=.5+.42*Math.sin(phase);
  mote(c,midX+(q.x-midX)*u,midY+(q.y-midY)*u,Math.atan2(dy,dx),
    rim?1.6:2.3,hole?'#917b83':color,rim?'filings':'facets');
  c.restore();
}

/** A weak spot remains centered on its hit point. Guard plates face the
 * incoming blow. The complementary aperture draws flecks toward the caster. */
export function drawMartialMark(c:Brush,m:MartialMark,now:number) {
  const r=m.radius;
  if(!(r>0&&m.arc>0)) return;
  c.save(); c.translate(m.x,m.y); c.rotate(m.facing); c.lineJoin='round';
  if(m.kind==='point'){
    const pulse=.5+.5*Math.sin(now*6);
    c.beginPath(); c.moveTo(-r,0); c.quadraticCurveTo(0,-r*1.8,r,0);
    c.quadraticCurveTo(0,r*1.8,-r,0); c.closePath();
    c.fillStyle='#491d42'; c.fill(); stroke(c,iron,3); stroke(c,bone,1.05);
    mote(c,0,0,Math.PI/2,r*(.43+.28*pulse),'#ffab55','facets');
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2); c.beginPath(); c.moveTo(r+1,0); c.lineTo(r+2.6+pulse,0);
      stroke(c,bone,1);
    }
  } else {
    const guard=m.kind==='rim', half=m.arc/2, n=Math.max(2,Math.min(12,Math.ceil(m.arc*r/12)));
    c.beginPath(); c.arc(0,0,r,-half,half);
    stroke(c,withAlpha(iron,.82),guard?4.8:2.5);
    stroke(c,guard?verdigris:'#8eccdf',guard?2.2:1.15);
    for(let i=0;i<n;i++){
      const a=(i+.5)*m.arc/n-half, u=(now*3.5+i*.38196)%1;
      c.save(); c.rotate(a);
      if(guard){
        const w=Math.min(6,r*Math.sin(m.arc/(2*n)));
        c.beginPath(); c.moveTo(r-3,-w); c.lineTo(r+1,-w*.82); c.lineTo(r+2,0);
        c.lineTo(r+1,w*.82); c.lineTo(r-3,w); c.lineTo(r-5,0); c.closePath();
        c.fillStyle=shade(verdigris,-.64+.31*Math.sin(now*6-i)); c.fill(); stroke(c,iron,1.1);
        c.beginPath(); c.moveTo(r,-w*.7); c.lineTo(r+1.4,0); c.lineTo(r,w*.7);
        stroke(c,'#cffff0',1.3);
        mote(c,r-2,0,0,1.65+.32*Math.sin(now*6-i),bone,'facets');
      } else {
        c.globalAlpha*=.4+.59*Math.sin(u*Math.PI);
        c.beginPath(); c.moveTo(r-1,0); c.quadraticCurveTo(r*.84,3,r*(1-.36*u),1);
        stroke(c,'#7cc6d4',1.2);
        mote(c,r*(1-.37*u),1,Math.PI,3.4,'#c9f0ed','teeth');
      }
      c.restore();
    }
  }
  c.restore();
}
