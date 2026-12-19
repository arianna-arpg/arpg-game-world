import type { CrucibleRim, DomainLawKind, ActiveGestaltBeam, ActiveTemporalAnchor } from '../../engine/bespokeUltimates';
import type { SyzygyPole } from '../../engine/syzygy';
import type { Vec2 } from '../../core/math';
import { traceGroundFootprint } from './aoeTrace';
import { shade, withAlpha } from './color';

type Brush = CanvasRenderingContext2D;
const turn = Math.PI * 2;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

// All four materials keep their decoration on the inside face of the boundary.
const rimStyles = {
  gravity_well: { stations: 8, pitch: 95, width: 5, dash: [16, 3] },
  ricochet_cage: { stations: 12, pitch: 75, width: 3, dash: [8, 2] },
  shared_ledger: { stations: 6, pitch: 115, width: 2, dash: [3, 3] },
  overdrive_floor: { stations: 12, pitch: 65, width: 4, dash: [7, 2, 2, 2] },
} satisfies Record<DomainLawKind, { stations: number; pitch: number; width: number; dash: number[] }>;

function rimStation(c: Brush, kind: DomainLawKind, color: string, phase: number) {
  const light = shade(color,.57);
  c.fillStyle = shade(color,-.55); c.strokeStyle = color; c.lineWidth=1.3;
  c.beginPath();
  switch (kind) {
    case 'gravity_well':
      // A riveted inward-facing iron buttress with a broad impact face.
      c.moveTo(0,-11); c.lineTo(-5,-10); c.lineTo(-12,-5); c.lineTo(-12,5);
      c.lineTo(-5,10); c.lineTo(0,11); c.closePath(); c.fill(); c.stroke();
      c.fillStyle=light; c.fillRect(-11,-4,2,8);
      for(const y of [-7,7]) { c.beginPath(); c.arc(-4,y,1.3,0,turn); c.fill(); }
      break;
    case 'ricochet_cage':
      // An angled silver mirror in its dark setting; glints stay on the pane.
      c.moveTo(0,-12); c.lineTo(-5,-7); c.lineTo(-8,10); c.lineTo(-3,7);
      c.closePath(); c.fill(); c.stroke();
      c.strokeStyle=light; c.beginPath(); c.moveTo(-2,-8); c.lineTo(-6,6); c.stroke();
      break;
    case 'shared_ledger':
      // Two blood seals joined by a looping ligature.
      c.moveTo(-4,-11); c.bezierCurveTo(-17,-5,4,6,-4,11); c.stroke();
      for(const y of [-10,10]) {
        c.beginPath(); c.moveTo(-4,y-4); c.quadraticCurveTo(-11,y+4,-4,y+4);
        c.quadraticCurveTo(2,y+4,-4,y-4); c.fillStyle=color; c.fill(); c.stroke();
      }
      break;
    case 'overdrive_floor':
      // Furnace vents stay bolted in place while the hot slot travels around the rim.
      c.roundRect(-10,-11,10,22,2); c.fill(); c.stroke();
      for(let k=0;k<3;k++) {
        c.strokeStyle=withAlpha(light,.42+.5*(.5+.5*Math.cos(phase-k*1.8)));
        c.beginPath(); c.moveTo(-8,k*5-4); c.lineTo(-2,k*5-7); c.stroke();
      }
      break;
  }
}

export function drawCrucibleRim(c: Brush, rim: CrucibleRim, time: number) {
  const {kind, radius:r,color}=rim;
  if (!(r>0)) return;
  const style=rimStyles[kind];
  // Projectile rebounds and wall impacts always test radial distance. Shared damage
  // and cooldown benefits instead test the resolved zone, including conversions.
  const isArea=kind==='shared_ledger' || kind==='overdrive_floor';
  const shape=isArea ? rim.shape : 0, seg=isArea ? rim.seg : undefined;
  c.save();
  c.beginPath(); traceGroundFootprint(c,rim.pos,r,shape,rim.facing,rim.arcRad,seg); c.clip();
  c.strokeStyle=withAlpha(shade(color,-.62),.9); c.lineWidth=style.width*2+2; c.stroke();
  c.strokeStyle=withAlpha(color,.76); c.lineWidth=style.width*2;
  c.setLineDash(style.dash); c.stroke(); c.setLineDash([]);
  c.strokeStyle=withAlpha(shade(color,.66),.8); c.lineWidth=1.8; c.stroke();
  if (!shape && !seg) {
    const n=Math.max(3,Math.min(style.stations,Math.floor(turn*r/style.pitch)));
    const scale=Math.min(1.4,r/60);
    c.translate(rim.pos.x,rim.pos.y);
    for(let i=0;i<n;i++) {
      const a=i*turn/n;
      c.save(); c.rotate(a); c.translate(r-.6,0); c.scale(scale,scale);
      rimStation(c,kind,color,time*3-a*2); c.restore();
    }
  }
  c.restore();
}

export function drawAnchorClock(c: Brush, anchor: ActiveTemporalAnchor) {
  const remaining=clamp(anchor.remaining/Math.max(.01,anchor.totalDuration));
  const color=anchor.color, light=shade(color,.65);
  c.save(); c.translate(anchor.pos.x,anchor.pos.y);
  c.fillStyle=withAlpha(shade(color,-.8),.86); c.strokeStyle=color; c.lineWidth=1.25;
  c.beginPath(); c.moveTo(-8,-10); c.lineTo(8,-10); c.bezierCurveTo(7,-3,2,-2,1,0);
  c.bezierCurveTo(3,3,8,4,8,10); c.lineTo(-8,10); c.bezierCurveTo(-8,4,-3,3,-1,0);
  c.bezierCurveTo(-2,-2,-7,-3,-8,-10); c.closePath(); c.fill(); c.stroke();
  c.save(); c.clip(); c.fillStyle=color;
  c.fillRect(-8,-8*remaining,16,8*remaining);
  c.fillRect(-8,9-8*(1-remaining),16,10); c.restore();
  c.strokeStyle=light; c.lineWidth=2.3; c.lineCap='round';
  for(const y of [-12,12]) { c.beginPath(); c.moveTo(-10,y); c.lineTo(10,y); c.stroke(); }
  c.strokeStyle=withAlpha(color,.32); c.lineWidth=1.3;
  c.beginPath(); c.arc(0,0,19,0,turn); c.stroke();
  if(remaining>0) {
    c.strokeStyle=color; c.lineWidth=2.2; c.beginPath(); c.arc(0,0,19,-turn/4,-turn/4+turn*remaining); c.stroke();
  }
  const cap=Math.max(0,anchor.maxCasts), n=Math.min(8,cap);
  const count=anchor.recordedCount ?? anchor.recorded.length;
  for(let i=0;i<n;i++) {
    const fill=clamp(count*n/cap-i);
    c.save(); c.rotate(i*turn/n); c.translate(0,-24); c.rotate(Math.PI/4);
    c.fillStyle=shade(color,-.7); c.fillRect(-2.3,-2.3,4.6,4.6);
    if(fill>0) {c.fillStyle=light; c.fillRect(-2.3,2.3-4.6*fill,4.6,4.6*fill);}
    c.strokeStyle=color; c.lineWidth=1; c.strokeRect(-2.3,-2.3,4.6,4.6); c.restore();
  }
  c.restore();
}

export function drawConductor(c: Brush, beam: ActiveGestaltBeam) {
  const dx=beam.b.x-beam.a.x, dy=beam.b.y-beam.a.y, length=Math.hypot(dx,dy);
  const life=clamp(beam.life/Math.max(.001,beam.maxLife));
  if(!length || !life) return;
  const w=Math.min(beam.width,length*.32), color=beam.color, light=shade(color,.72);
  c.save(); c.translate(beam.a.x,beam.a.y); c.rotate(Math.atan2(dy,dx)); c.globalAlpha*=life;
  c.lineCap='round'; c.lineJoin='round';
  if (beam.mode==='detonate') {
    // Only the nodes pulse for damage. A quiet vibrating string connects them.
    c.strokeStyle=withAlpha(color,.75); c.lineWidth=1.4;
    c.beginPath(); c.moveTo(0,0);
    const amp=Math.min(5,w*.4)*Math.sin((1-life)*turn*1.5);
    c.bezierCurveTo(length*.25,amp*2,length*.75,-amp*2,length,0); c.stroke();
    for(const x of [0,length]) {
      c.strokeStyle=light; c.beginPath(); c.arc(x,0,Math.min(5,w*.4),0,turn); c.stroke();
    }
  } else if(beam.mode==='replay') {
    c.strokeStyle=withAlpha(color,.72); c.lineWidth=Math.max(1.5,w*.2);
    c.setLineDash([w*.8+2,w*.48+1]); c.lineDashOffset=life*w;
    for(const side of [-1,1]) {
      c.beginPath(); c.moveTo(0,0);
      c.quadraticCurveTo(length*.52,side*w*.85,length,0); c.stroke();
    }
  } else if(beam.mode==='converge') {
    c.fillStyle=withAlpha(color,.35); c.beginPath(); c.moveTo(0,-w*.68);
    c.lineTo(length,0); c.lineTo(0,w*.68); c.closePath(); c.fill();
    c.strokeStyle=light; c.lineWidth=1.7; c.beginPath(); c.moveTo(0,0); c.lineTo(length,0); c.stroke();
    const x=length*(1-life), gap=w*.43*life;
    c.beginPath(); c.moveTo(x,-gap); c.lineTo(Math.min(length,x+w*.75),0); c.lineTo(x,gap); c.stroke();
  } else {
    c.fillStyle=withAlpha(color,.16); c.fillRect(0,-w,length,w*2);
    c.strokeStyle=color; c.lineWidth=1.4;
    const breadth=Math.min(6,w*.52);
    for(const side of [-1,1]) {
      c.beginPath(); c.moveTo(0,0); c.lineTo(length*.12,side*breadth);
      c.lineTo(length*.88,side*breadth); c.lineTo(length,0); c.stroke();
    }
    const n=Math.max(1,Math.min(9,Math.floor(length/28)));
    c.beginPath();
    for(let i=0;i<n;i++) {
      const x=(i+.5)*length/n, half=Math.min(breadth,length/(n*4));
      c.moveTo(x-half,-breadth); c.lineTo(x+half,breadth);
      c.moveTo(x-half,breadth); c.lineTo(x+half,-breadth);
    }
    c.strokeStyle=light; c.stroke();
  }
  c.restore();
}

export function drawTotality(c: Brush, pos: Vec2, radius: number, pole: SyzygyPole | undefined, time: number) {
  c.save(); c.translate(pos.x,pos.y+radius+11);
  const lunar=pole==='lunar', color=lunar?'#b0ceff':pole?'#ffd078':'#d8d3dc';
  const r=5.8;
  c.fillStyle=withAlpha(shade(color,-.78),.92); c.strokeStyle=color; c.lineWidth=1.25;
  c.beginPath(); c.arc(0,0,r,0,turn); c.fill(); c.stroke();
  if(lunar) {
    c.beginPath(); c.arc(0,0,r-.6,-1.24,1.24,false);
    c.quadraticCurveTo(-2.7,0,(r-.6)*Math.cos(-1.24),(r-.6)*Math.sin(-1.24));
    c.closePath(); c.fillStyle=color; c.fill();
  } else if(pole) {
    c.fillStyle=color; c.beginPath(); c.arc(0,0,3.4,0,turn); c.fill();
    c.beginPath();
    for(let i=0;i<8;i++) {
      const a=i*turn/8, outer=r+2.3+.55*Math.sin(3*time);
      c.moveTo(Math.cos(a)*(r+.5),Math.sin(a)*(r+.5)); c.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);
    }
    c.stroke();
  } else { c.beginPath(); c.arc(0,0,3,0,turn); c.stroke(); }
  c.restore();
}
