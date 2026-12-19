import { FRONT_FINISH, type FrontArrival } from '../../data/frontArrival';
import { crestPoint, type CreepSource } from '../../engine/creep';
import { ease, type Brush } from './arrivalBrush';
import { withAlpha } from './color';
import type { EffectVoiceFlash } from './effectVoice';

const TAU = Math.PI * 2;
const ROWS = 30;
type Point = { x: number; y: number };
type Finish = (typeof FRONT_FINISH)[FrontArrival];
interface Section {
  tail: Point[];
  nose: Point[];
  footprint: Path2D;
}
interface Grain { u: number; v: number; offset: number; size: number; angle: number }
const beds = new WeakMap<CreepSource, Grain[]>();

// Each grain keeps its neighbours as the crest turns, swells and recedes.
// Allocate against mature section area, so quenching or growth cannot reseed it.
function grains(s: CreepSource, spacing: number): Grain[] {
  const cached = beds.get(s);
  if (cached) return cached;
  let state = s.seed >>> 0;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  const stretch = s.def.front?.stretch ?? 1;
  const count = Math.min(220, Math.max(24, Math.ceil(Math.PI * s.maxReach ** 2 * stretch / spacing ** 2)));
  const points: Grain[] = [];
  for (let i = 0; i < count; i++) {
    // v is angular: equal angles otherwise crowd the two pointed shoulders.
    const v = Math.asin(random() * 1.94 - .97) / (Math.PI / 2);
    points.push({ u: random(), v, offset: random(), size: .55 + random() * .9, angle: random() * TAU });
  }
  beds.set(s, points);
  return points;
}

// Cross sections join opposite points on the *live* gameplay rim. A row goes
// from the wake (u=0) to the contact face (u=1), v runs shoulder to shoulder.
function section(s: CreepSource, open?: (x: number, y: number) => boolean): Section {
  const { dx, dy } = s.front!;
  const tail: Point[] = [], nose: Point[] = [];
  function end(angle: number): Point {
    const at = crestPoint(s, angle, 1);
    let x = at.x - s.pos.x, y = at.y - s.pos.y;
    if (open) {
      const samples = Math.ceil(Math.hypot(x, y) / 12);
      for (let i = 1; i <= samples; i++) {
        const f = i / samples;
        if (open(s.pos.x + x * f, s.pos.y + y * f)) continue;
        let lo = (i - 1) / samples, hi = f;
        for (let j = 0; j < 3; j++) {
          const mid = (lo + hi) / 2;
          if (open(s.pos.x + x * mid, s.pos.y + y * mid)) lo = mid;
          else hi = mid;
        }
        x *= lo; y *= lo; break;
      }
    }
    return { x: x * dx + y * dy, y: y * dx - x * dy };
  }
  for (let k = 0; k <= ROWS; k++) {
    const a = Math.PI * (k / ROWS - .5);
    tail.push(end(Math.PI - a)); nose.push(end(a));
  }
  const footprint = new Path2D();
  footprint.moveTo(nose[0].x, nose[0].y);
  for (const pt of nose) footprint.lineTo(pt.x, pt.y);
  for (let i = ROWS; i >= 0; i--) footprint.lineTo(tail[i].x, tail[i].y);
  footprint.closePath();
  return { tail, nose, footprint };
}

function position(s: Section, u: number, v: number): Point {
  const k = Math.min(ROWS, Math.max(0, (v + 1) * ROWS / 2));
  const i = Math.min(ROWS - 1, Math.floor(k)), f = k - i;
  const a = s.tail[i], b = s.tail[i + 1], c = s.nose[i], d = s.nose[i + 1];
  const x = a.x + f * (b.x - a.x), y = a.y + f * (b.y - a.y);
  return {x: x + u * (c.x + f * (d.x - c.x) - x), y: y + u * (c.y + f * (d.y - c.y) - y)};
}

function ellipse(c: Brush, x: number, y: number, rx: number, ry: number, angle: number, fill: string) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,TAU); c.fill();
}

// A tapering sheet of displaced material. Both edges are mapped through the
// same moving section, including the backs of swells and the sides of vessels.
function fold(c: Brush, s: Section, from: number, to: number, color: string,
  lip: (v: number) => number, thickness: (v: number) => number) {
  const steps = Math.max(8, Math.ceil(Math.abs(to - from) * 24));
  c.fillStyle=color; c.beginPath();
  for(let side=0;side<2;side++) {
    let previous: Point | undefined;
    for(let j=0;j<=steps;j++) {
      const t=(side ? steps-j : j)/steps, v=from+(to-from)*t;
      const p=position(s,lip(v)-side*thickness(v)*Math.sin(t*Math.PI),v);
      if(!previous) {
        if(side) c.lineTo(p.x,p.y); else c.moveTo(p.x,p.y);
      } else {
        c.quadraticCurveTo(previous.x,previous.y,(previous.x+p.x)/2,(previous.y+p.y)/2);
      }
      previous=p;
    }
    c.lineTo(previous!.x,previous!.y);
  }
  c.closePath(); c.fill();
}

function fieldBed(c: Brush, s: Section, f: Finish) {
  const gradient = c.createLinearGradient(s.tail[ROWS/2].x,0,s.nose[ROWS/2].x+.01,0);
  gradient.addColorStop(0, withAlpha(f.deep,.43));
  gradient.addColorStop(.34, withAlpha(f.deep,.65));
  gradient.addColorStop(.78, withAlpha(f.body,.72));
  gradient.addColorStop(1, withAlpha(f.face,.53));
  // Feather the last few world units into the underlying ground and adjacent
  // sections. Substrate is continuous inside; even at rest the lip stays visible.
  c.save(); const opacity=c.globalAlpha;
  c.fillStyle=gradient;
  for(const size of [1,.988,.968,.941]) {
    c.save(); c.scale(size,size); c.globalAlpha=opacity*.34; c.fill(s.footprint); c.restore();
  }
  c.restore();
}

function surgeLine(band: number, v: number, t: number, seed: number): number {
  return band + .041 * Math.sin(6*v + seed + t) + .023 * Math.sin(13*v - t*.68 + 5*band)
    + .012 * Math.sin(24*v + seed*.73 + 8*band + t*.58);
}

// Detached foam pockets share the phase and lips of the underlying swell.
// A pocket is a torn, curling lens with narrow wet connections in its lee.
function foam(c: Brush, x: number, y: number, size: number, along: number, angle: number, col: string) {
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(size,along);
  c.fillStyle = col; c.beginPath();
  c.moveTo(-1,-1); c.bezierCurveTo(.5,-.86,1.2,-.24,.7,.17);
  c.bezierCurveTo(.35,.49,.6,.8,-.35,1); c.bezierCurveTo(.12,.5,-.63,.35,-.25,.03);
  c.bezierCurveTo(.09,-.24,-.18,-.69,-1,-1); c.fill(); c.restore();
}

function kelp(c: Brush, x: number, y: number, g: Grain, t: number, size: number) {
  c.save(); c.translate(x,y); c.rotate(g.angle*.58 + .27*Math.sin(t+g.angle)); c.scale(size,size);
  const bend = 5.5*Math.sin(t+g.angle);
  c.lineWidth = 1.15; c.strokeStyle = '#817e43'; c.beginPath();
  c.moveTo(-14,0); c.bezierCurveTo(-7,bend,5,-bend,14,1); c.stroke();
  for (let i=0;i<5;i++) {
    const root=-10+i*4.7, sign=i%2?1:-1, curl=sign*(5+2.8*Math.sin(t+i+g.angle));
    const base=Math.sin((root+14)/28*TAU)*bend*.42;
    c.fillStyle = i%2 ? '#566b3c' : '#899951'; c.beginPath(); c.moveTo(root,base);
    c.bezierCurveTo(root+2,base+curl*.15,root+2,base+curl,root+9,base+curl*1.45);
    c.bezierCurveTo(root+4,base+curl*.25,root+5,base-curl*.02,root,base); c.fill();
    if(i%2===1) ellipse(c,root,base,1.45,1.0,g.angle,'#b7a267');
  }
  c.restore();
}

function water(c: Brush, s: Section, motif: FrontArrival, f: Finish, bed: Grain[], t: number, seed: number, scale: number) {
  const storm = motif==='stormSpindrift' || motif==='wreckSurge' || motif==='saltScour';
  const brine = motif==='brineFans', kelpy = motif==='kelpRoll';
  const bands = brine ? [.24,.61,.94] : [.19,.46,.72,.97];
  // The broad transparent backs turn into scalloped sheets of aerated water.
  // Cap patches join along each sheet; small holes interrupt their white skin.
  for(let k=0;k<bands.length;k++) {
    const band=bands[k], lip=(v:number)=>surgeLine(band,v,t,seed+band*2);
    const width=(v:number)=>.078+.035*Math.sin(v*8+band*7+t);
    fold(c,s,-1,1,withAlpha(f.deep,.28),v=>lip(v)+.018,width);
    fold(c,s,-1,1,withAlpha(f.face,kelpy?.20:.29),lip,width);
    for(let j=0;j<5;j++) {
      const phase=seed+3.9*j+k*2.81;
      const start=-1+j*.40+.11*Math.sin(phase), end=Math.min(1,start+.28+.15*Math.sin(phase+1.5));
      const rag=(v:number)=>lip(v)+.009*Math.sin(v*57+phase+t)+.006*Math.sin(v*103-t*.76+phase);
      const amount=(v:number)=> (storm?.041:.026)*(.87+.24*Math.sin(39*v+phase+t));
      const density=(.69+.26*Math.sin(phase))*(kelpy?.55:brine?.62:1);
      fold(c,s,Math.max(-1,start),end,withAlpha(f.light,density),rag,amount);
    }
  }
  if(brine) {
    // A return tide runs in branching shallow fingers between banks of salt.
    for(let i=0;i<12;i++) {
      const g=bed[i], v=-.89+i*.15+.09*Math.sin(i*2.75+seed), root=position(s,.22+.31*g.u,v);
      const fork=position(s,.64+.13*g.u,v+.20*Math.sin(t*.6+g.angle));
      const tip=position(s,.86+.09*g.offset,v+.14*Math.sin(g.angle));
      const w=(1.4+g.size)*scale;
      c.fillStyle=withAlpha(i%3 ? f.face : f.light,i%3 ? .45 : .36);c.beginPath();c.moveTo(root.x,root.y);
      c.quadraticCurveTo(fork.x,fork.y-3*w,tip.x,tip.y);
      c.quadraticCurveTo(fork.x,fork.y+w,root.x,root.y);c.fill();
    }
  }
  for(let i=0;i<bed.length;i++) {
    const g=bed[i], ripple=Math.sin(t+g.angle);
    const at=position(s,g.u+.018*ripple,g.v), size=scale*g.size;
    if(kelpy && i%4===0) kelp(c,at.x,at.y,g,t*.9,size*(1.15+.29*g.u));
    if(motif==='wreckSurge' && i%11===0) {
      c.save(); c.translate(at.x,at.y); c.rotate(g.angle+.22*ripple); c.scale(size,size);
      c.fillStyle='#77634a'; c.beginPath(); c.moveTo(-11,-2); c.lineTo(10,-1.7); c.lineTo(8,-.2); c.lineTo(12,.6); c.lineTo(-8,2.7); c.fill();
      ellipse(c,-3,-1,5,.5,-.08,'#bc9e78'); c.restore();
    }
    const band=bands[i%bands.length], v=g.v+.009*ripple;
    const lip=surgeLine(band,v,t,seed+band*2);
    const pt=position(s,lip-.045*g.offset,v);
    // Pinprick apertures and foam pearls cluster at the fold, thinning into
    // the trough. Storm spray shears *forward* and fades back into the wind.
    const aperture=i%3===0;
    const color=aperture?f.body:f.light;
    const strength=(.34+.22*band)*(kelpy?.68:1);
    ellipse(c,pt.x,pt.y,size*(.49+.73*g.offset),size*(.8+1.18*g.u),.36*ripple,withAlpha(color,strength));
    if(motif==='saltScour' && i%3===0) {
      c.fillStyle=withAlpha(f.light,.72);c.beginPath();c.moveTo(at.x-3*size,at.y);
      c.lineTo(at.x,at.y-1.8*size);c.lineTo(at.x+4*size,at.y-size);c.lineTo(at.x+size,at.y+1.5*size);c.fill();
    }
    if(storm && i%2===0) {
      const age=(t*.43+g.offset)%1, drift=Math.sin(age*Math.PI);
      const x=pt.x+size*(1+age*17), y=pt.y-size*age*(2+5*g.u);
      if(motif==='stormSpindrift' && i%4===0) {
        // Wind teases a long, transparent streamer from the back of the cap.
        // A soft windward root feeds a torn tip rather than a rigid speed line.
        c.save();c.translate(x,y);c.rotate(-.34+.16*ripple);
        veil(c,4*size,0,size*(9+age*8),size*(2.6+age*2),f.light,.58*drift);
        veil(c,12*size,-size,size*(6+age*6),size*(1.2+age),f.light,.32*drift);c.restore();
      }
      ellipse(c,x,y,(.8+g.u*2.2)*size,.58*size,-.33,withAlpha(f.light,.68*drift));
    }
  }
}

// One small feathered pigment stamp per palette colour. No per-source bitmap
// or per-particle gradient; the grain field holds the positions and motion.
const veils = new Map<string,HTMLCanvasElement>();
function veil(c: Brush, x: number, y: number, rx: number, ry: number, color: string, opacity: number) {
  let tile=veils.get(color);
  if(!tile) {
    tile=document.createElement('canvas'); tile.width=64; tile.height=64;
    const b=tile.getContext('2d')!, gradient=b.createRadialGradient(30,25,1,32,32,32);
    gradient.addColorStop(0,color); gradient.addColorStop(.42,withAlpha(color,.81));
    gradient.addColorStop(.75,withAlpha(color,.32)); gradient.addColorStop(1,withAlpha(color,0));
    b.fillStyle=gradient; b.fillRect(0,0,64,64); veils.set(color,tile);
  }
  const alpha=c.globalAlpha;c.globalAlpha*=opacity;
  c.drawImage(tile,x-rx,y-ry,2*rx,2*ry);c.globalAlpha=alpha;
}

function slab(c: Brush, x: number, y: number, size: number, aspect: number, angle: number, g: Grain, f: Finish) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size*aspect);
  const cut=.45+g.offset*.34;
  c.fillStyle=f.deep;c.beginPath();c.moveTo(-1,-.13);c.lineTo(-cut,-.71);
  c.lineTo(.33,-.82);c.lineTo(.98,-.16);c.lineTo(.69,.55);c.lineTo(-.36,.8);c.lineTo(-.91,.45);c.fill();
  c.fillStyle=f.face;c.beginPath();c.moveTo(-1,-.13);c.lineTo(-cut,-.71);c.lineTo(.33,-.82);
  c.lineTo(.78,-.32);c.lineTo(.18,-.02);c.lineTo(-.57,.12);c.fill();
  c.fillStyle=f.body;c.beginPath();c.moveTo(-.57,.12);c.lineTo(.18,-.02);c.lineTo(.78,-.32);
  c.lineTo(.69,.42);c.lineTo(-.36,.67);c.fill();
  c.fillStyle=f.light;c.beginPath();c.moveTo(-cut,-.71);c.lineTo(.33,-.82);c.lineTo(.57,-.56);
  c.lineTo(.22,-.66);c.fill();c.restore();
}

function talus(c: Brush, s: Section, motif: FrontArrival, f: Finish, bed: Grain[], t: number, seed: number, scale: number) {
  const snow=motif==='powderFold', ice=motif==='rimeSpall', heavy=motif==='basaltTumble';
  // Overlapping powder shelves, or troughs ploughed into dirt by the stones.
  for(const rank of [.18,.43,.69,.94]) {
    const ridge=(v:number)=>surgeLine(rank,v,t*.45,seed+rank*12);
    fold(c,s,-1,1,withAlpha(f.deep,snow?.23:.19),v=>ridge(v)+.014,()=>.11);
    fold(c,s,-1,1,withAlpha(f.face,snow?.53:.21),ridge,()=>snow?.15:.064);
  }
  for(const g of bed) {
    const p=position(s,g.u,g.v), swell=.86+.14*Math.sin(t*1.3+g.angle);
    const width=scale*g.size*(snow?15:12)*swell;
    veil(c,p.x-4*scale,p.y,width*1.65,width*(snow?1:.63),snow?f.face:f.body,snow?.51:.50);
  }
  for(let i=0;i<bed.length;i++) {
    const g=bed[i], cycle=(t*(heavy?.29:.52)+g.offset)%1, rise=Math.sin(cycle*Math.PI);
    const depth=g.u+.032*Math.sin(TAU*cycle), p=position(s,depth,g.v);
    const size=scale*g.size*(.52+.99*g.offset)*(heavy?7.6:ice?6.5:snow?7.9:4.1)*(1+.24*g.u);
    // Tumble continuously instead of restarting rotation on the landing frame.
    const tilt=g.angle+t*(i%2?1:-1)*(heavy?.70:1.12);
    ellipse(c,p.x-1,p.y+size*.32,size,.35*size,-.14,withAlpha(f.deep,snow?.25:.44));
    slab(c,p.x,p.y-rise*size*.46,size,snow?.60:ice?.73:.83,tilt,g,f);
    if(ice || i%3===0) {
      slab(c,p.x-1.5*size,p.y+.41*size,size*.38,ice?.45:.72,-tilt,g,f);
    }
    if(snow) {
      // Powder overtakes the foot of each slab; successive banks obscure one
      // another. Their lit caps and deep rolling shadows give the snow volume.
      const w=size*(1.4+.35*rise);
      veil(c,p.x+size*.4,p.y+size*.45,w*1.5,w,f.light,.57);
    }
  }
}

function flame(c: Brush,x: number,y: number,len: number,width: number,bend: number,col: string) {
  c.fillStyle=col;c.beginPath();c.moveTo(x-width*.6,y+width);
  c.bezierCurveTo(x+len*.27,y+width*.7,x+len*.43,y-width-bend*.32,x+len,y-bend);
  c.bezierCurveTo(x+len*.53,y-bend*.23,x+len*.47,y+width,x+len*.19,y+width*.65);
  c.bezierCurveTo(x+len*.08,y+width*.51,x+width*.18,y+width*1.4,x-width*.6,y+width);c.fill();
}
function fire(c: Brush, s: Section, motif: FrontArrival, f: Finish, bed: Grain[], t: number, seed: number, scale: number) {
  const wind=motif==='cinderStream';
  for (const band of [.30,.63,.92]) {
    const edge=(v:number)=>surgeLine(band,v,t*.8,seed+band);
    fold(c,s,-1,1,withAlpha(f.body,.57),edge,()=>.12);
  }
  for(let i=0;i<bed.length;i++) {
    const g=bed[i], p=position(s,g.u,g.v), flick=Math.sin(t*5+g.angle);
    const size=scale*g.size, tongue=size*(wind?19:13)*(1+.26*flick);
    veil(c,p.x,p.y,size*10,size*7,f.face,.43);
    c.save();c.translate(p.x,p.y);c.rotate(wind?-.18+g.offset*.64:-1.7+g.offset*1.85);
    if(!wind) {
      c.lineCap='round';c.strokeStyle=f.deep;c.lineWidth=size*1.7;c.beginPath();
      c.moveTo(-size*8,size*4);c.lineTo(0,0);c.lineTo(size*5,-size*2);c.moveTo(-size*3,size*1.5);c.lineTo(0,-size*4);c.stroke();
    }
    flame(c,0,0,tongue,size*(wind?3.3:4.6),size*(2+3*flick),f.face);
    if(i%3===0) flame(c,-2*size,size,tongue*.74,size*2,size*(5+4*flick),f.face);
    flame(c,0,0,tongue*.64,size*1.55,size*(1+2*flick),f.light);c.restore();
    const age=(t*.44+g.offset)%1;
    ellipse(c,p.x+age*size*(wind?19:6),p.y-age*size*9,size*(wind?1.7:.85),size*.62,-.46,
      withAlpha(f.light,.76*Math.sin(age*Math.PI)));
  }
}

function tissue(c: Brush, s: Section, motif: FrontArrival, f: Finish, bed: Grain[], t: number, seed: number, scale: number) {
  const gut=motif==='gutPleats';
  if(gut) {
    // Thick transverse plicae roll through the tube. The raised side, shadow
    // and little mucosal wrinkles travel as a single fold, even at the bend.
    for(let i=0;i<6;i++) {
      const rank=.045+i*.169+.025*Math.sin(i*3.21+seed), squeeze=.5+.5*Math.sin(t*2.9-i*.94);
      const lip=(v:number)=>rank+.18*squeeze*(1-v*v)+.086*Math.cos(4.8*v+seed+i*.80)+.017*Math.sin(v*19+i);
      const w=()=>.075+.09*squeeze;
      fold(c,s,-.99,.99,withAlpha(f.deep,.72),v=>lip(v)+.024,w);
      fold(c,s,-.99,.99,withAlpha(f.face,.72),lip,w);
      fold(c,s,-.91,.92,withAlpha(f.light,.49),v=>lip(v)-.019,()=>.030+.013*squeeze);
      for(let j=0;j<7;j++) {
        const v=-.82+j*.27+.04*Math.sin(i+j+seed), p=position(s,lip(v)-.044,v);
        veil(c,p.x,p.y,scale*(2+2*squeeze),scale*(3.5+2*squeeze),f.light,.46);
      }
    }
  } else {
    // Tether the broad, cupped valves to opposite banks, with rounded free
    // ends. Their closing motion narrows the column of moving blood cells.
    for(let i=0;i<3;i++) {
      const rank=.15+.32*i, beat=.5+.5*Math.sin(t*3-i*1.2);
      for(const side of [-1,1]) {
        const root=position(s,rank,side*.97), upper=position(s,rank+.19,side*.67);
        const tip=position(s,rank+.12+.10*beat,side*(.10+.18*(1-beat)));
        const belly=position(s,rank-.015,side*.59);
        c.fillStyle=withAlpha(f.deep,.65);c.beginPath();c.moveTo(root.x,root.y);
        c.quadraticCurveTo(upper.x,upper.y,tip.x,tip.y);c.quadraticCurveTo(belly.x,belly.y,root.x,root.y);c.fill();
        c.strokeStyle=withAlpha(f.face,.84);c.lineWidth=scale*(1.4+beat);c.lineCap='round';
        c.beginPath();c.moveTo(root.x,root.y);c.quadraticCurveTo(upper.x,upper.y,tip.x,tip.y);c.stroke();
      }
    }
  }
  for(let i=0;i<bed.length;i++) {
    const g=bed[i], phase=(t*(gut?.17:.32)+g.offset)%1;
    const p=position(s,.07+.86*phase,g.v*(gut?.38:.78));
    const size=scale*g.size*(gut?2.6:3.8), a=.85*Math.sin(phase*Math.PI);
    if(gut) {
      veil(c,p.x,p.y,size*1.65,size,f.face,a*.66);
      if(i%5===0)ellipse(c,p.x,p.y,size*.73,size*.39,g.angle,withAlpha(f.light,a*.78));
    } else {
      ellipse(c,p.x,p.y,size*1.35,size*.85,g.angle,withAlpha('#c16370',a));
      ellipse(c,p.x+.15*size,p.y,size*.69,size*.35,g.angle,withAlpha(f.deep,a*.8));
    }
  }
}

export function drawFrontMaterial(c: Brush, source: CreepSource, time: number, open?: (x:number,y:number)=>boolean): void {
  const run=source.front, motif=run?.arrival;
  if(!run || !motif || source.cur<=0) return;
  const f=FRONT_FINISH[motif], s=section(source,open);
  const t=source.phase+time*f.tempo, seed=source.phase*2.81;
  const scale=Math.max(.04,Math.min(1.34,source.maxReach/120)*Math.min(1,source.cur/(source.maxReach*.68)));
  c.save();c.translate(source.pos.x,source.pos.y);c.rotate(run.bearing);c.clip(s.footprint);
  // The visual occupies the tested footprint from fielding through recession.
  c.globalAlpha*=Math.min(1,source.cur/12); fieldBed(c,s,f);
  const bed=grains(source,f.spacing);
  switch(f.medium) {
    case 'water': water(c,s,motif,f,bed,t,seed,scale); break;
    case 'talus': talus(c,s,motif,f,bed,t,seed,scale); break;
    case 'fire': fire(c,s,motif,f,bed,t,seed,scale); break;
    case 'tissue': tissue(c,s,motif,f,bed,t,seed,scale); break;
  }
  c.restore();
}

// A short scattering of the same material at fielding. Also serves as the
// directional warning when the real crest is out of view. It opens into motion
// and dissipates; nothing remains pinned to the point where the wave was born.
export function drawFrontArrival(c: Brush,f: EffectVoiceFlash,age: number,motif: FrontArrival): void {
  const finish=FRONT_FINISH[motif], travel=ease(age), size=f.radius/22;
  c.save(); c.translate(f.pos.x,f.pos.y);c.rotate(f.facing??0);
  c.globalAlpha*=ease(age/.13)*(1-ease((age-.16)/.75));
  for(let i=0;i<9;i++) {
    const lane=Math.sin(i*2.47), x=size*((i%3)*2+(6+i%4*4)*travel), y=size*(lane*(5+9*travel));
    const r=size*(.7+i%3*.42);
    if(finish.medium==='water') foam(c,x,y,r,.9*r+i%3,-.24,withAlpha(finish.light,.64));
    else if(finish.medium==='talus') veil(c,x,y,r*3,r*2,finish.face,.57);
    else if(finish.medium==='tissue') ellipse(c,x,y,2*r,r,lane,withAlpha(finish.face,.67));
    else flame(c,x,y,r*(2+travel),r*.62,lane*r,finish.light);
  }
  c.restore();
}
