import { MARROW_REACH_PER_RADIUS, type MarrowMaterial, type MarrowMoment } from '../../data/marrowArt';
import type { EffectVoiceFlash } from './effectVoice';
import { shade } from './color';
import { MONSTERS } from '../../data/monsters';
import { bodySprite, spriteHalf } from './body';

type Brush = CanvasRenderingContext2D;
type Pigment = { body: string; dark: string; edge: string; light: string };
const turn = Math.PI * 2;
function ease(t: number): number {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
}
function oval(c: Brush, x: number, y: number, rx: number, ry: number, ink: string): void {
  c.fillStyle = ink;
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, turn); c.fill();
}
// A deposit's silhouette remains recognizable when it is thrown free of the bed.
// All pieces point toward +x, along the vein they are growing on.
const deposits: Record<MarrowMaterial, (c: Brush, p: Pigment, flex: number) => void> = {
  crystal(c, p, flex) {
    c.fillStyle = p.body; c.strokeStyle = p.dark;
    c.beginPath(); c.moveTo(-5, 2); c.lineTo(-1, -4); c.lineTo(9 + 2*flex, -5); c.lineTo(5, 1); c.lineTo(0, 4); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = p.edge; c.beginPath(); c.moveTo(-4, 2); c.lineTo(9 + 2*flex, -5); c.lineTo(0, 1); c.fill();
  },
  sap(c, p, flex) {
    c.strokeStyle = p.dark; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(-6, 1); c.quadraticCurveTo(1, 1, 6, -3); c.lineTo(8, -7); c.moveTo(4, -2); c.lineTo(10, -1); c.stroke();
    oval(c, 4, 0, 3.3, 4 + flex, '#b47839'); oval(c, 4, -1, 2.3, 3, '#e6ae58'); oval(c, 3.4, -2.1, .8, 1.2, p.light);
  },
  wisp(c, p, flex) {
    c.fillStyle = p.body; c.beginPath(); c.moveTo(-11, 5);
    c.bezierCurveTo(-3, 5, -4, -5, 4, -4-flex); c.bezierCurveTo(10, -5, 9, 1, 2, 1);
    c.bezierCurveTo(-1, 0, -3, 7, -11, 5); c.fill();
    oval(c, 4, -2.4, 2.5, 1.5, p.light);
  },
  gill(c, p, flex) {
    c.strokeStyle = p.edge; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-5, 4); c.quadraticCurveTo(0, 5, 3, -2); c.stroke();
    c.fillStyle = p.body; c.strokeStyle = p.dark; c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(-4, -2); c.bezierCurveTo(-1, -10-flex*2, 7, -10, 10, -3);
    c.quadraticCurveTo(5, 2, -4, -2); c.fill(); c.stroke();
    c.strokeStyle = p.light; c.lineWidth = 1; c.beginPath();
    for (const x of [-2, 1, 5, 8]) { c.moveTo(3, -3); c.lineTo(x, -1.8); }
    c.stroke();
  },
  brine(c, p, flex) {
    const h = 3.6 + flex;
    oval(c, 1, 1, 7, 2.4, p.dark); oval(c, 2, -1, 4.8, h, p.body);
    c.strokeStyle = p.edge; c.beginPath(); c.ellipse(2, -1, 4.7, h, 0, Math.PI, 2*Math.PI-.4); c.stroke();
    oval(c, .9, -2.8, 1.6, .8, p.light); oval(c, -5, 1.3, 1.9, 1.2, p.edge);
  },
  sinew(c, p, flex) {
    c.fillStyle = '#783f52'; c.strokeStyle = p.dark;
    c.beginPath(); c.moveTo(-7, 2); c.quadraticCurveTo(-1, -9-flex*2, 7, -3); c.quadraticCurveTo(9, 3, -7, 2); c.fill(); c.stroke();
    c.strokeStyle = p.edge; c.beginPath(); c.moveTo(-5, 1); c.quadraticCurveTo(0, -3, 7, -3); c.stroke();
    oval(c, 2, .8, 3.3, 1.6, '#c16e74');
  },
  slag(c, p, flex) {
    c.fillStyle = '#493d40'; c.strokeStyle = '#302c32';
    c.beginPath(); c.moveTo(-7, 1); c.lineTo(-3, -4); c.lineTo(4, -5-flex); c.lineTo(9, -1); c.lineTo(3, 4); c.lineTo(-4, 3); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = p.edge; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-6, 1); c.lineTo(-1, 0); c.lineTo(1, -2); c.lineTo(5, -3); c.stroke();
  },
};


type VeinShape = { angle: number; length: number; bend: number; kink: number; fork: number };
// Angles are local to the seam. Organic growth follows banks and fault planes
// instead of putting an ornament at each point on an evenly spaced wheel.
function veinShape(m: MarrowMaterial, i: number, count: number, seed: number): VeinShape {
  const v = (i+.5)/count, noise = Math.sin(seed+i*2.7);
  switch (m) {
    case 'sap': return { angle: seed + (i%2 ? 2.46 : -.51) + .83*noise, length: 31+8*noise, bend: 8, kink: 0, fork: .52 };
    case 'gill': return { angle: seed + (i%3===0 ? 3.6 : .75) + 1.18*noise, length: 24+13*v, bend: 6, kink: 0, fork: .63 };
    case 'wisp': return { angle: seed + v*turn + .44*noise, length: 27+9*v, bend: 11, kink: 0, fork: 0 };
    case 'brine': return { angle: seed*.3 + (i%2 ? Math.PI : 0) + .94*noise, length: 26+12*v, bend: 9, kink: 0, fork: 0 };
    case 'sinew': return { angle: seed + (i%2 ? 2.8 : -.33) + .81*noise, length: 31+7*noise, bend: 6, kink: 0, fork: .59 };
    case 'slag': return { angle: seed + v*turn + .46*noise, length: 34+10*noise, bend: 1, kink: 6, fork: .60 };
    case 'crystal': return { angle: seed + (i%2 ? 2.98 : .15) + 1.08*noise, length: 31+7*noise, bend: 2, kink: 3, fork: .7 };
  }
}

/** The exhausted or broken body briefly exposes its interior over the spent well. */
function drawBed(c: Brush, p: Pigment, material: MarrowMaterial, age: number, broken: boolean): void {
  const travel = ease(age/.76), left = 1-travel;
  const distance = broken ? travel : left;
  c.save();
  if (material === 'crystal' || material === 'slag') {
    // Ore retracts in stepped columns. Basalt pulls across a glowing shear.
    const basalt = material === 'slag';
    c.rotate(basalt ? -.58 : -.21);
    if (basalt) {
      c.strokeStyle = p.edge; c.lineWidth = 1+2.2*distance; c.beginPath();
      c.moveTo(-17,6); c.lineTo(-7,1); c.lineTo(-2,3); c.lineTo(5,-4); c.lineTo(17,-6); c.stroke();
    }
    for (let i=0;i<5;i++) {
      const side=i%2 ? 1 : -1;
      c.save(); c.translate(-12+6*i+side*3*distance, side*(2+5*distance));
      c.rotate(side*(basalt?.36:.18)*distance);
      if (basalt) {
        c.scale(.8+i%2*.24,.78+left*.35); deposits.slag(c,p,0);
      } else {
        const h=(7+i%3*4)*(broken ? 1-.44*travel : 1-.8*travel);
        c.beginPath(); c.moveTo(-3,2); c.lineTo(-3,-h+.8); c.lineTo(.4,-h-3);
        c.lineTo(3,-h+.6); c.lineTo(3,2); c.closePath(); c.fillStyle=p.body; c.fill();
        c.strokeStyle=p.dark; c.lineWidth=1; c.stroke(); c.strokeStyle=p.light; c.beginPath(); c.moveTo(.4,-h-2); c.lineTo(.4,.5); c.stroke();
      }
      c.restore();
    }
  } else if (material === 'sap') {
    // Curling bark with a visible honey-colored cambium and a final falling drop.
    for (let i=0;i<3;i++) {
      const side=i%2 ? 1 : -1;
      c.save(); c.translate((i-1)*(5+4*distance),2-i*2);
      c.rotate(side*(.25+.69*distance)); c.fillStyle='#59412d';c.strokeStyle='#31291e';
      c.beginPath();c.moveTo(-4,9);c.quadraticCurveTo(-8,-1,-4,-13+i*2);
      c.quadraticCurveTo(0,-8,5,-12+i*2);c.quadraticCurveTo(1,-3,3,6);c.closePath();c.fill();c.stroke();
      c.strokeStyle='#c38a43';c.lineWidth=1.55;c.beginPath();c.moveTo(-2,6);c.quadraticCurveTo(-4,-1,-2,-8);c.stroke();c.restore();
    }
    oval(c,0,4+travel*5,2.2,2+left*2,'#f0bc70');
  } else if (material === 'gill') {
    // The underside remains legible as the cap buckles or the two fans tear loose.
    for(const side of [-1,1]){
      c.save();c.translate(side*(2+distance*6),0);c.scale(side,1);c.rotate(-.17-distance*.4);
      c.fillStyle=p.body;c.strokeStyle=p.dark;c.lineWidth=1;
      c.beginPath();c.moveTo(0,7);c.quadraticCurveTo(-1,-8,13,-10);c.quadraticCurveTo(21,-6,18,-3);c.quadraticCurveTo(6,0,0,7);c.fill();c.stroke();
      c.strokeStyle=p.edge;c.beginPath();for(let j=0;j<4;j++){c.moveTo(1,5);c.quadraticCurveTo(3+j,-3,5+j*3,-7+j*.55);}c.stroke();c.restore();
    }
  } else if (material === 'brine') {
    // Foam draws into an offset spiral; when breached three narrow jets fall back into it.
    c.save();c.scale(1,.58);c.lineWidth=1.7;c.strokeStyle=p.edge;c.beginPath();
    for(let i=0;i<=46;i++){const u=i/46,a=u*turn*1.52+travel*1.9,r=(2+14*u)*(.5+.5*distance);
      const x=Math.cos(a)*r,y=Math.sin(a)*r;if(i)c.lineTo(x,y);else c.moveTo(x,y);}
    c.stroke();c.restore();
    if(broken)for(let j=0;j<3;j++){const side=j%2?1:-1,h=14*Math.sin(Math.PI*travel);c.beginPath();c.moveTo((j-1)*6,1);c.quadraticCurveTo((j-1)*6+side*4,-h,(j-1)*6+side*9,-h*.65);c.strokeStyle=p.light;c.lineWidth=1.45;c.stroke();}
  } else if (material === 'wisp') {
    // Cold light escapes from between the stones of a small burial cairn.
    for(let i=0;i<3;i++){
      const y=5-i*(3.7+2*distance),x=(i%2?1:-1)*distance*3;
      oval(c,x,y,11-i*2.2,3.6,p.dark);oval(c,x-1,y-.8,8.5-i*1.7,1.8,p.body);
    }
    oval(c,1,-5-travel*(broken?12:2),2.9*(1-.5*travel),3.2,p.light);
  } else {
    // Tension is carried by red connective strands between the two folds.
    for(const side of [-1,1]){
      c.save();c.rotate(-.63);c.translate(0,side*(2+6*distance));c.scale(1,side);
      c.fillStyle='#743a48';c.strokeStyle='#4d2c39';c.lineWidth=1;
      c.beginPath();c.moveTo(-14,0);c.bezierCurveTo(-7,-3,6,1,15,-1);c.quadraticCurveTo(7,9,-7,5);c.closePath();c.fill();c.stroke();
      c.strokeStyle=p.edge;c.beginPath();c.moveTo(-10,1);c.quadraticCurveTo(0,5,9,.9);c.stroke();c.restore();
    }
    c.save();c.rotate(-.63);c.strokeStyle=p.body;c.lineWidth=1.1;c.beginPath();
    for(let i=0;i<4;i++){const x=-8+i*5;if(!broken||travel<i*.19){c.moveTo(x,-2-6*distance);c.quadraticCurveTo(x+2,0,x-1,2+6*distance);}}
    c.stroke();c.restore();
  }
  c.restore();
}

/** The extraction zone has a physical, defended node at its centre. Its outer
 *  survey marks retain the authored field radius while leaving the floor clear. */
export function paintOpenSeam(c: Brush, pos: {x: number; y: number}, radius: number, color: string,
  material: MarrowMaterial, elapsed: number, time: number): void {
  const p = { body: shade(color,-.44), edge: shade(color,-.10), dark: shade(color,-.77), light: shade(color,.30) };
  const seed = pos.x*.13 + pos.y*.23;
  c.save(); c.translate(pos.x,pos.y);
  c.globalAlpha *= .62*ease(elapsed/.74);
  const paint=deposits[material];
  for(let i=0;i<18;i++){
    const a=seed+i*turn/18;
    c.save(); c.translate(Math.cos(a)*radius,Math.sin(a)*radius); c.rotate(a);
    c.scale(.66,.66); c.lineWidth=1.2; paint(c,p,Math.sin(time*1.7+i)*.32);
    c.restore();
  }
  c.restore();
}

export function paintMarrow(c: Brush, f: EffectVoiceFlash, age: number, art: MarrowMoment): void {
  const found = art.stage === 'found', tap = art.stage === 'tapped', broken = art.stage === 'shattered';
  const draining = art.stage === 'depleted', roll = f.marrowDraw;
  const beds = Math.max(1, Math.min(8, roll?.beds ?? 1));
  const branches = found ? 3 : tap ? 2 + beds : 6;
  const flow = Math.max(.5, Math.min(2.4, roll?.focus ?? 1));
  const seed = (Math.floor(f.pos.x)*.73 + Math.floor(f.pos.y)*.21) % turn;
  const p = { body: shade(f.color, -.34), edge: f.color, dark: shade(f.color, -.75), light: shade(f.color, .64) };
  // A successful defense retires the objective immediately. Carry its actual
  // baked body across the first half-second so the face settles into the scar.
  const body = draining && roll?.drainedNode ? MONSTERS[roll.drainedNode] : undefined;
  if (body && age < .39) {
    const settle = ease(age/.39), radius = f.radius/MARROW_REACH_PER_RADIUS, half = spriteHalf(radius);
    c.save(); c.translate(f.pos.x, f.pos.y+6*settle);
    c.scale(1-.34*settle,1-.78*settle); c.rotate(roll?.bodyFacing ?? 0);
    c.globalAlpha *= 1-settle;
    c.drawImage(bodySprite({ shape: body.shape, color: body.color, radius, material: body.material,
      look: body.look, adorn: body.adorn }),-half,-half);
    c.restore();
  }
  c.save(); c.translate(f.pos.x, f.pos.y+4); c.scale(f.radius/57, f.radius/57);
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.globalAlpha *= ease(age/.13) * ease((1-age)/.24);
  const deposit = deposits[art.material];
  if (draining || broken) drawBed(c, p, art.material, age, broken);
  for (let i=0; i<branches; i++) {
    const offset = .035*(i%3);
    const beat = ease((age-offset)/(found ? .66 : broken ? .49 : .63));
    const shape = veinShape(art.material,i,branches,seed);
    const axis = Math.atan2(.72*Math.sin(shape.angle), Math.cos(shape.angle));
    const len = shape.length*Math.hypot(.72*Math.sin(shape.angle), Math.cos(shape.angle));
    const sign = i%2 ? 1 : -1;
    const path = (u: number) => {
      const fault = shape.kink * (1-Math.abs(4*u-1)) * Math.max(0,1-2*u);
      return { x: 5+len*u, y: sign*(shape.bend*Math.sin(Math.PI*u) + fault) - 2*u };
    };
    c.save(); c.rotate(axis);
    const end = found ? .3+.7*beat : draining ? 1-.86*beat : 1;
    const start = broken ? beat*.46 : 0;
    const trace = (width: number, color: string, from: number, to: number) => {
      c.beginPath(); c.lineWidth=width; c.strokeStyle=color;
      for(let j=0;j<=9;j++){const q=path(from+(to-from)*j/9); if(j)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y);}
      c.stroke();
    };
    if (shape.fork && end > shape.fork) {
      const root = path(shape.fork), tip=path(end);
      const split=(end-shape.fork)/(1-shape.fork), y=tip.y+sign*(6+3*(i%2))*split;
      c.beginPath(); c.moveTo(root.x,root.y); c.quadraticCurveTo(root.x+4,y,tip.x-2,y);
      c.strokeStyle=p.body; c.lineWidth=art.material==='sinew'?3.4:2; c.stroke();
      if(art.material==='sap'||art.material==='gill'){
        c.save();c.translate(tip.x-2,y);c.rotate(sign*.71);c.scale(.55*split,.55*split);deposit(c,p,beat);c.restore();
      }
    }
    trace(art.material==='sinew'?5.8:art.material==='brine'?4.1:3.4,p.dark,start,end);
    trace(art.material==='brine'?1.9:1.3,p.edge,start,end);
    if (tap || draining) {
      // The stream retreats into an exhausted seam. A wary opening sends its
      // response toward the defender; the other openings draw material inward.
      const pulse = tap ? (age*(1.1+.46*flow)+i*.18)%1 : beat;
      const u = tap && roll?.defender ? pulse : 1-pulse;
      trace(2.9,p.light,Math.max(0,u-.12)*end,u*end);
    }
    const q = path(end);
    if (art.material==='brine') {
      // A broken surface ripple spreads away from each bubble.
      const wave=(age*1.28+i*.20)%1;
      c.save();c.globalAlpha *= .7*(1-wave);c.strokeStyle=p.light;c.lineWidth=1.25;
      c.beginPath();c.ellipse(q.x,q.y+1,3+9*wave,1.5+3.5*wave,-axis,.25,3);c.stroke();c.restore();
    }
    if (art.material==='wisp'||art.material==='gill'||art.material==='slag') {
      // Lift spore dust, funeral vapour or cinders vertically in world space.
      c.save();c.translate(q.x,q.y);c.rotate(-axis);
      for(let j=0;j<3;j++){
        const v=(age*(broken?1.7:.86)+j/3+i*.17)%1;
        c.save();c.globalAlpha*=Math.sin(Math.PI*v)*.78;
        const x=(j-1)*2+Math.sin(i+j+v*4)*(art.material==='wisp'?6:2);
        const y=-v*(art.material==='wisp'?24:13);
        if(art.material==='wisp'){
          c.strokeStyle=p.edge;c.lineWidth=1.4;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-3,y+3,x-1,y+8);c.stroke();
        }else oval(c,x,y,art.material==='gill'?1.55:1,art.material==='slag'?2.15:1.1,p.light);
        c.restore();
      }
      c.restore();
    }
    let x=q.x, y=q.y;
    if (broken) {
      const drift = art.material==='wisp'?9:art.material==='sinew'?7:14;
      x += (drift+i%3*5)*beat;
      const lift = (art.material==='gill'||art.material==='wisp') ? 15*beat : Math.sin(Math.PI*beat)*(5+i%3*2);
      x -= Math.sin(axis)*lift; y -= Math.cos(axis)*lift;
    }
    c.translate(x,y);
    if (art.material === 'gill') c.rotate(-axis*.88); // Caps grow skyward along the hyphae.
    c.rotate(broken ? (i%2?1:-1)*beat*.98 : -.19*Math.cos(age*3+i));
    const size = found ? .3+.76*beat : draining ? 1-.67*beat : .95+.09*Math.sin(age*7+i);
    c.scale(size,size); c.lineWidth=1.2;
    deposit(c,p,Math.sin(age*6+i)*.7);
    c.restore();
  }
  if (tap && roll?.defender) {
    // A short, local trail in the direction of the nearest living defender.
    c.save(); c.rotate(f.facing ?? 0);
    for(let i=0;i<3;i++){
      const t = (age*1.25+i/3)%1;
      c.save(); c.globalAlpha *= Math.sin(Math.PI*t);
      c.translate(12+39*t, 2.8*Math.sin(t*5)); c.scale(.52,.52);
      deposit(c,p,0); c.restore();
    }
    c.restore();
  }
  c.restore();
}
