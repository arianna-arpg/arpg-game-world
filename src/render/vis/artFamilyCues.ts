import type { Vec2 } from '../../core/math';
import type { CultivarStrain } from '../../engine/cultivars';
import type { MartialMark } from '../../engine/martialInscriptions';
import { GLASS } from '../../engine/optics';

type Brush = CanvasRenderingContext2D;
const turn = Math.PI * 2;
const unit = (n: number) => Math.max(0, Math.min(1, n));

// Botanical silhouettes in the same local coordinates as the graft scar.
const scions: Record<Exclude<CultivarStrain, 'untamed'>, { outline: string; vein: string; color: string }> = {
  pyre_thorn: { outline: 'M-4 4Q-6 0 -2 -4L-2 0Q2 -3 2 -7Q8 0 3 4Z', vein: 'M-1 3L2 -2', color: '#ffab65' },
  rime_calyx: { outline: 'M-5 0L-2 1L0 -6L2 0L6 -3L4 3L0 5Z', vein: 'M0 4L0 -3M1 3L4 0', color: '#adf2ff' },
  fulgur_bough: { outline: 'M-3 5L-1 0L-5 -2L-3 -4L0 -2L2 -7L4 -6L3 -1L6 -2L5 1L2 2L0 5Z', vein: 'M-1 4L2 -2', color: '#ffe57e' },
  blight_pitcher: { outline: 'M-4 -4Q0 -7 5 -4L3 -2Q6 5 0 5Q-5 5 -3 -2Z', vein: 'M-3 -3Q0 -1 4 -3M0 0Q-2 2 0 3', color: '#e2abe9' },
};
const graftPaths = new Map<CultivarStrain, [Path2D, Path2D]>();

export function drawScion(c: Brush, strain: Exclude<CultivarStrain,'untamed'>): void {
  const design = scions[strain];
  let paths = graftPaths.get(strain);
  if (!paths) {
    paths = [new Path2D(design.outline), new Path2D(design.vein)];
    graftPaths.set(strain, paths);
  }
  c.fillStyle = '#263129'; c.fill(paths[0]);
  c.strokeStyle = design.color; c.lineWidth = 1.4; c.stroke(paths[0]);
  c.strokeStyle = '#fff2d0'; c.lineWidth = 1; c.stroke(paths[1]);
}

export function drawPlantCues(c: Brush, x: number, y: number, radius: number, strain: CultivarStrain,
  bound: boolean, reversed: boolean): void {
  if (strain === 'untamed' && !bound && !reversed) return;
  c.save();
  c.translate(x, y);
  if (bound || reversed) {
    const w = radius * .65, h = radius * .22;
    c.translate(0, radius * .58);
    // Tied straw identifies precisely the plants committed to collection.
    if (bound) {
      c.beginPath(); c.moveTo(-w,-h); c.quadraticCurveTo(0,h,w,-h);
      c.moveTo(-w,0); c.quadraticCurveTo(0,h*2,w,0);
      c.moveTo(2,1); c.lineTo(6,5); c.lineTo(8,4);
      c.strokeStyle = '#392b21'; c.lineWidth = 3.5; c.stroke();
      c.strokeStyle = '#efd38d'; c.lineWidth = 1.4; c.stroke();
    }
    if (reversed) {
      c.beginPath(); c.moveTo(-w,-5); c.lineTo(-w+3,-2); c.lineTo(-w+6,-5);
      c.moveTo(-w,-2); c.lineTo(-w+3,1); c.lineTo(-w+6,-2);
      c.strokeStyle='#38283a'; c.lineWidth=3; c.stroke();
      c.strokeStyle='#efb78a'; c.lineWidth=1.35; c.stroke();
    }
    c.translate(0, -radius * .58);
  }
  if (strain !== 'untamed') {
    c.translate(radius * .62, -radius * .43);
    drawScion(c,strain);
  }
  c.restore();
}

// A short optical axis shows where the pane is aimed. The beam only exists upon release.
export function drawFocusAxis(c: Brush, from: Vec2, aim: Vec2, bodyRadius: number, remaining: number): void {
  const dx = aim.x - from.x, dy = aim.y - from.y;
  const d = Math.hypot(dx,dy), start = bodyRadius + 1, end = Math.min(d, start + 22);
  if (end <= start + 3) return;
  const progress = 1 - unit(remaining / GLASS.focusDelay);
  c.save(); c.translate(from.x,from.y); c.rotate(Math.atan2(dy,dx));
  c.strokeStyle = '#29353d'; c.lineWidth = 3; c.beginPath(); c.moveTo(start,0); c.lineTo(end,0); c.stroke();
  c.strokeStyle = '#c5e9e4'; c.lineWidth = 1; c.setLineDash([2,3]); c.stroke(); c.setLineDash([]);
  const focus = start + (end - start) * progress;
  c.strokeStyle = '#ffe5a2'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(focus-3,-3); c.lineTo(focus,0); c.lineTo(focus-3,3); c.stroke();
  c.restore();
}

export function drawRiposteBrace(c: Brush, pos: Vec2, radius: number, facing: number, left: number): void {
  if (left <= 0) return;
  c.save(); c.translate(pos.x,pos.y); c.rotate(facing);
  // Paired bell-metal vambraces move with the fighter. The catch itself is omnidirectional.
  for (const side of [-1,1]) {
    c.save(); c.scale(1,side); c.translate(radius*.54,radius*.64); c.rotate(-.52);
    const w = radius*.73;
    c.beginPath(); c.moveTo(-w*.5,0); c.lineTo(-w*.23,-3); c.lineTo(w*.42,-3);
    c.lineTo(w*.62,1); c.lineTo(w*.36,3); c.lineTo(-w*.5,2); c.closePath();
    c.fillStyle='#47372e'; c.fill(); c.strokeStyle='#ffd08b'; c.lineWidth=1.6; c.stroke();
    c.fillStyle='#fff3bf'; c.fillRect(-w*.22,-1.5,w*.65*unit(left),1.6);
    c.restore();
  }
  c.restore();
}

// A split slipstream for a brushed Palm shot; transverse notches for damage skimmed by a rim.
export function drawWeakenedFlight(c: Brush, pos: Vec2, dir: number, size: number, palm: boolean, rim: boolean): void {
  c.save(); c.translate(pos.x,pos.y); c.rotate(dir);
  const r = Math.max(3,size);
  c.beginPath();
  if (palm) for (const side of [-1,1]) {
    c.moveTo(-r*.35,side*r*.76); c.quadraticCurveTo(-r*1.3,side*r*1.4,-r*2.25,side*r*.35);
  }
  if (rim) for (const offset of [0,.52]) {
    c.moveTo(-r*(.9+offset),-r*.55); c.lineTo(-r*(1.35+offset),r*.55);
  }
  c.strokeStyle='#233d41'; c.lineWidth=2.8; c.stroke();
  c.strokeStyle='#b1ede0'; c.lineWidth=1.15; c.stroke(); c.restore();
}

export function drawTrackingRoot(c: Brush, tip: Vec2, t: number): void {
  c.save(); c.translate(tip.x,tip.y);
  const lift = .6 + .4*Math.sin(t*14);
  c.fillStyle='#443b32'; c.strokeStyle='#bd9d70'; c.lineWidth=1.3;
  c.beginPath(); c.moveTo(-7,2); c.lineTo(-4,-1); c.lineTo(-3,1); c.lineTo(0,-3-lift);
  c.lineTo(2,0); c.lineTo(5,-1); c.lineTo(7,2); c.closePath(); c.fill(); c.stroke();
  c.fillStyle='#d4bc86'; c.fillRect(-5,-3-lift,1.8,1.6); c.fillRect(4,-3+lift,1.4,1.4); c.restore();
}

export function drawMartialMark(c: Brush, mark: MartialMark): void {
  c.save(); c.translate(mark.x,mark.y); c.rotate(mark.facing);
  const r=mark.radius, half=mark.arc/2;
  if (mark.kind === 'point') {
    c.beginPath(); c.arc(0,0,r,0,turn); c.fillStyle='#392a40'; c.fill();
    c.strokeStyle='#ffed98'; c.lineWidth=1.4; c.stroke();
    c.beginPath(); c.moveTo(0,-2); c.lineTo(2,0); c.lineTo(0,2); c.lineTo(-2,0); c.closePath();
    c.fillStyle='#fff4c5'; c.fill();
  } else {
    c.beginPath(); c.arc(0,0,r,-half,half);
    c.strokeStyle=mark.kind === 'rim' ? '#304e4d' : 'rgba(69,127,138,.62)';
    c.lineWidth=mark.kind === 'rim' ? 4 : 2; c.stroke();
    c.strokeStyle=mark.kind === 'rim' ? '#ade9d4' : '#a4dbdc'; c.lineWidth=1; c.stroke();
    for (let i=0;i<3;i++) {
      const angle = (i-1)*half*.7;
      c.save(); c.rotate(angle); c.translate(r,0); c.beginPath();
      if (mark.kind==='rim') { c.moveTo(-1.5,-2); c.lineTo(1.5,2); }
      else { c.moveTo(-2,-3); c.lineTo(-7,0); c.lineTo(-2,3); }
      c.stroke(); c.restore();
    }
  }
  c.restore();
}
