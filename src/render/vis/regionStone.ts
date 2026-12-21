import { hasWallFinish } from './wallFinishes';
/** Architectural and geological faces of the walk grid. All geometry is
 * world addressed. The one-cell apron is important for returning corners. */
import type { ZoneDef } from '../../data/zones';
import type { GridWalkField } from '../../world/gridWalk';
import { regionKind } from '../../world/regions';
import { tierElevOf, tierFloorAt } from '../../engine/tiers';
import { hash01, mix, shade } from './color';

type Brush = CanvasRenderingContext2D;
const masonry = new Set(['districts','edifice','district','bastion','dungeon','rooms','metropolis',
  'authored','arena_court','colosseum','labyrinth','cathedral','civitas','aether_bastion']);
const escarpment = new Set(['massif','karst','spiral','ventcauldron','steppes','winding','needles','switchback']);
const dx = [0,1,0,-1], dy = [-1,0,1,0];
const turn = Math.PI / 2;
function shape(c: Brush, color: string, ...p: number[]): void {
  c.fillStyle = color; c.beginPath(); c.moveTo(p[0],p[1]);
  for (let k = 2; k < p.length; k += 2) c.lineTo(p[k],p[k+1]);
  c.closePath(); c.fill();
}
function slab(c: Brush, x: number, y: number, w: number, h: number, color: string, n: number): void {
  const b = 1 + n * 1.4;
  shape(c,color,x,y+b,x+b,y,x+w-1,y,x+w,y+1,x+w,y+h-b,x+w-b,y+h,x+.4,y+h);
  shape(c,shade(color,.24),x,y+b,x+b,y,x+w-1,y,x+w-2,y+1.3,x+b+1,y+1.3,x+1,y+b+2);
  shape(c,shade(color,-.38),x+.5,y+h,x+2,y+h-1.4,x+w-2,y+h-1.4,x+w,y+1,x+w,y+h-b,x+w-b,y+h);
  if (n > .7) shape(c,shade(color,-.23),x+w*n*.67,y,x+w*n*.67+2,y,x+w*n*.67+4,y+h*.41);
}

// The packed interior is quieter than the cap. Use staggered bed joints
// wrapping through the next tile instead of a bevel around every square.
function bond(c: Brush, i: number, j: number, color: string, seed: number): void {
  c.fillStyle = shade(color,-.46); c.fillRect(0,0,30,30);
  for (let k = 0; k < 2; k++) {
    const y = 15*k, off = (j+k)&1 ? 7 : 22;
    for (const part of [0,1]) {
      const n = hash01(i+part,2*j+k,seed);
      const block = mix(shade(color,-.27),shade(color,.075),n);
      const x = part ? off+.55 : 0, w = part ? 30-x : off-.55;
      c.fillStyle = block; c.fillRect(x,y+.75,w,14.25);
      c.fillStyle = 'rgba(240,222,185,.08)'; c.fillRect(x,y+1,w,1.1);
      if (part && n > .5) {
        c.fillStyle = shade(block,-.33); c.fillRect(x+2,y+4,1.5,1.1);
      }
    }
  }
}

function course(c: Brush, a: number, n: number, base: string, pale: string, low: boolean): void {
  // Local y grows INTO the wall. The south-facing drop carries a second
  // course with a setback and a narrow shadow underneath its coping.
  const face = a === 2 && !low, lip = face ? 8 : 1;
  const cap = mix(base,pale,(a === 0 ? .58 : a === 1 ? .26 : .39) + .13*n);
  const under = shade(base,-.48);
  c.fillStyle = 'rgba(19,15,22,.27)'; c.fillRect(0,face?-6:-3,30,face?10:6);
  c.fillStyle = under; c.fillRect(0,0,30,lip+11);
  if (face) {
    const cut = n*8+10;
    c.fillStyle = shade(base,-.09); c.fillRect(0,1,cut,6.2);
    c.fillStyle = shade(base,-.22); c.fillRect(cut+1,1,29-cut,6.2);
    c.fillStyle = shade(base,.14); c.fillRect(0,2.4,30,.8);
  }
  c.fillStyle = shade(cap,-.4); c.fillRect(0,lip,30,10);
  slab(c,.5,lip+.3,29,9.4,cap,n);
  c.fillStyle = shade(cap,.28); c.fillRect(2,face?lip+8:lip+.4,25,.85);
  if (n < .2) {
    c.fillStyle = shade(cap,-.23); c.fillRect(8+n*30,lip+4,2.5,1.3);
  }
}

// Adjacent peaks share vertices, even across the texture cache boundary.
// A skewed lattice of bedding planes breaks up the square collision grid.
function strata(c: Brush, i: number, j: number, seed: number, base: string): void {
  c.save(); c.translate(i*30,j*30);
  const point = (u: number,v: number) => {
    const x = u+i, y = v+j;
    return [u*30+hash01(x,y,seed)*18-9+((y&1)?6:-6),v*30+hash01(x,y,seed+3)*17-8];
  };
  const a = point(0,0), b = point(1,0), d = point(0,1), e = point(1,1);
  const n = hash01(i,j,seed+7), t = hash01(j,i,seed+2);
  const u = (a[0]+e[0])*.5 + 7*t-3, v = (b[1]+d[1])*.5;
  // Wide weathered shelves with sparse flaking seams. Keep the interior
  // quiet enough that a passable ramp can be found in peripheral vision.
  const plane = mix(base,shade(base,.14),hash01(Math.floor(i/3),Math.floor(j/2),seed));
  shape(c,plane,...a,...b,...e,...d);
  if (t > .78) {
    shape(c,shade(base,.1),...a,...b,u+5,v-2,u-4,v);
    shape(c,shade(base,-.19),...a,u-4,v,u+5,v-2,...b,u+4,v+2,u-3,v+4);
  }
  if (n < .39) {
    shape(c,shade(base,-.33),...a,u-2,v,...e,u,v-1);
    shape(c,shade(base,.14),u-3,v+1,u,v+2,...e);
    shape(c,shade(base,-.25),u,v,u-7,v+6,u-12,v+7,u-7,v+5);
  }
  if (t > .65) {
    c.fillStyle = 'rgba(211,187,137,.34)'; c.fillRect(u-4,v-6,3,1.3); c.fillRect(u-7,v-4,1.3,1);
  }
  c.restore();
}
function ledge(c: Brush, a: number, i: number, j: number, seed: number, base: string, rim: string): void {
  const n = hash01(i,j,seed+a), south = a === 2, height = south ? 16 : a === 0 ? 5 : 10;
  const dark = shade(base,-.53);
  const light = mix(base,rim,a === 1 ? .44 : .76);
  shape(c,'rgba(17,15,17,.4)',-2,4,0,-3,12,-(south?9:4),26,-4,32,2,30,7);
  shape(c,dark,-1,1,5,-2,20,-4,31,1,30,height+4,0,height+3);
  const cut = 7+10*n;
  for (let k = 0; k < 2; k++) {
    const x = k ? cut : 0, w = k ? 30-cut : cut;
    const f = hash01(i*5+k,j,seed+13+a), h = height + f*6;
    const tone = mix(base,light,.12+f*.46);
    shape(c,shade(tone,-.3),x,0,x+2,-2,x+w-1,0,x+w,h,x-1,h-2);
    shape(c,tone,x+1,1,x+w*.52,4,x+w-3,h,x+3,h-1);
    shape(c,shade(base,-.26),x+w*.6,1,x+w,1,x+w-1,h,x+w*.72,h-3);
    shape(c,light,x-1,h-2,x+w*.55,h-5,x+w+1,h-1,x+w-1,h+2,x+3,h+4);
    shape(c,shade(light,.24),x,h-2,x+w*.55,h-5,x+w-1,h-1,x+w*.58,h-3);
    if (south) shape(c,dark,x,6,x+w*.55,7,x+w,5,x+w*.51,9);
    if (f > .46) {
      const z = x+w*.31;
      shape(c,dark,z-3,-4,z,-8,z+6,-5,z+3,-3);
      shape(c,tone,z-3,-5,z,-9,z+4,-6,z+2,-5);
    }
  }
}

// Foliage and tissue keep their native core. Lobes break the straight grid
// line without obscuring where the body stops. Undercut chasms recede into
// shadow, the opposite light direction to the raised cliffs.
function margin(c: Brush, id: string, i: number, j: number, seed: number, base: string, rim: string): void {
  const cleft = id === 'chasm', fungus = id === 'fungal_wall', flesh = id === 'flesh_wall';
  const n = hash01(i, j, seed);
  c.fillStyle = base; c.fillRect(0,0,30,6);
  if (cleft) {
    const b = 8+n*10;
    shape(c,mix(base,rim,.38),0,0,30,0,30,9,b,15+n*8,0,10);
    shape(c,mix(base,rim,.21),b-2,4,30,0,30,10,b,19);
    shape(c,rim,0,-1,b,-2,30,0,29,4,b+1,6,0,3);
    shape(c,shade(rim,.23),0,0,b,-2,b+5,0,b,1);
    shape(c,shade(rim,-.48),b-4,3,b,-1,b-2,4,b,11);
    return;
  }
  for (let k=0;k<5;k++) {
    const h = hash01(i*5+k,j,seed), x = k*6+h*3, y = 2+h*6, r = 4+n*3;
    if (!flesh && !fungus) {
      shape(c,shade(base,-.4),x-6,y+3,x-3,y-6,x+7,y-7,x+9,y+2,x+1,y+8);
      for (let b=0;b<3;b++) {
        const u = x+(b-1)*(r+1), v = y+(b===1?-r:r);
        shape(c,mix(base,rim,.38+b*.23),x,y,(x+u)/2-2,v-1,u,v,u+3,v+4);
        shape(c,shade(rim,-.28),x,y,u,v,u+3,v+4);
      }
    } else {
      const w = fungus ? 3+h*4 : 9;
      c.fillStyle = mix(base,rim,.3+.55*h); c.beginPath(); c.ellipse(x,y,w,r,n-.5,0,Math.PI*2); c.fill();
      c.strokeStyle = shade(rim,.18); c.lineWidth=1.1;
      c.beginPath(); c.ellipse(x,y,w-.6,r-.6,n-.5,3.6,5.5); c.stroke();
      c.lineWidth = .8; c.strokeStyle = mix(base,rim,.67);
      c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x-6,y+10,x+7,17+11*n);
      c.moveTo(x,15); c.lineTo(x-6,20); c.stroke();
      if (fungus && h>.41) { c.fillStyle='#c0a5dc'; c.fillRect(x-1,y-2,2,1.5); }
    }
  }
}

export function paintRegionStone(c: Brush, z: ZoneDef, g: GridWalkField, ox: number, oy: number, size: number): void {
  const seed = z.seed ?? 0, cell = g.cell, layout = z.layoutType ?? '';
  const built = masonry.has(layout), wild = escarpment.has(layout);
  const at = (i: number,j: number) => g.kindAt((i+.5)*cell,(j+.5)*cell);
  const strataMasks = new Map<string, number[]>(), faces: (() => void)[] = []; // Deferred until all bodies are in place.
  c.save(); c.translate(-ox,-oy); c.scale(cell/30,cell/30);
  for (let j = Math.max(0,Math.floor(oy/cell)-2); j < Math.min(g.rows,(oy+size)/cell+2); j++) {
    for (let i = Math.max(0,Math.floor(ox/cell)-2); i < Math.min(g.cols,(ox+size)/cell+2); i++) {
      const id = at(i,j);
      if (!id || id === 'ground' || hasWallFinish(id,layout) || ((layout==='labyrinth'||layout==='authored') && id==='wall')) continue;
      const kind = regionKind(id), vis = kind?.visual;
      const living = vis?.foliage || id === 'fungal_wall' || id === 'flesh_wall' || id === 'chasm';
      const natural = vis?.cliff || id === 'crag' || (wild && id === 'wall');
      if (!living && !natural && !(built && id === 'wall') && !(vis?.masonry && !kind?.walkable)) continue;
      const tint = vis?.fill ?? z.theme.wall ?? z.theme.obstacle ?? '#373743';
      const base = id === 'wall' && built ? mix(tint,layout === 'districts' ? '#67503b' : '#414151',.64) : tint;
      const pale = vis?.edge?.color ?? mix(base,'#d9c7a8',.48);
      const x = i*30, y = j*30;
      if (natural) {
        if (!strataMasks.has(base)) strataMasks.set(base,[]);
        strataMasks.get(base)!.push(i,j);
      } else if (!living) {
        c.save(); c.translate(x,y); bond(c,i,j,base,seed); c.restore();
      }
      const tier = kind?.tier ?? 0;
      const exposed = dx.map((u,a) => {
        const k = at(i+u,j+dy[a]);
        if (!k || k === id || k === 'window') return false;
        if (natural && tier > 0) {
          const e = tierElevOf(k);
          return !tierFloorAt(k,tier) && e !== null && e < tier;
        }
        return !!regionKind(k)?.walkable || (natural && k === 'chasm');
      });
      // Return the moulding at inside corners as well. A T or four-way
      // node has no exposed side but its diagonals still meet the floor.
      const returns = natural || living ? [] : dx.map((u,a) => {
        const b = (a+1)%4;
        if (exposed[a] || exposed[b]) return false;
        const diagonal = at(i+u+dx[b],j+dy[a]+dy[b]);
        return !!diagonal && diagonal !== 'window' && !!regionKind(diagonal)?.walkable;
      });
      if (!exposed.some(Boolean) && !returns.some(Boolean)) continue;
      faces.push(() => {
        c.save(); c.translate(x,y);
        for (let a = 0; a < 4; a++) if (exposed[a]) {
          c.save(); c.translate(15,15); c.rotate(a*turn); c.translate(-15,-15);
          if (living) margin(c,id,i,j,seed+a,base,pale);
          else if (natural) ledge(c,a,i,j,seed,base,pale);
          else course(c,a,hash01(i,j,seed+a),base,pale,id === 'drystone');
          c.restore();
        }
        for (let a=0; a<returns.length; a++) if (returns[a]) {
          const u = a < 2 ? 18 : 0, v = a === 0 || a === 3 ? 0 : 18;
          c.fillStyle = shade(base,-.35); c.fillRect(u,v,12,12);
          slab(c,u+.5,v+.5,11,11,mix(base,pale,.53),.5);
        }
        if (!natural && !living) for (let a = 0; a < 4; a++) if (exposed[a] && exposed[(a+1)%4]) {
          // One dressed quoin ties both runs together. A lone pillar
          // receives four small corners around a recessed centre.
          const u = a < 2 ? 17 : .5, v = a === 0 || a === 3 ? .4 : id === 'drystone' ? 17 : 13;
          c.fillStyle = shade(base,-.47); c.fillRect(u-.5,v-.4,13.5,13.3);
          slab(c,u,v,12.6,12,mix(base,pale,.64),.6);
          c.fillStyle = mix(base,pale,.33); c.fillRect(u+3.5,v+3.4,5.6,5);
        }
        c.restore();
      });
    }
  }
  for (const [base,mask] of strataMasks) {
    c.save(); c.beginPath();
    for (let k=0;k<mask.length;k+=2) c.rect(mask[k]*30,mask[k+1]*30,30,30);
    c.clip();
    for (let k=0;k<mask.length;k+=2) strata(c,mask[k],mask[k+1],seed,base);
    c.restore();
  }
  for (const paint of faces) paint();
  c.restore();
}
