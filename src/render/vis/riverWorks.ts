import type { GridWalkField } from '../../world/gridWalk';
import { hash01, mix, shade } from './color';

type Brush = CanvasRenderingContext2D;

/** Quay edges and timber spans follow the walk field. Rails face the stream,
 * never the approach. World corners share one post, even at a bend. */
export function paintRiverWorks(c: Brush, field: GridWalkField, ox: number, oy: number, size: number): void {
  const d = field.cell;
  const at = (i: number, j: number) => field.kindAt((i + .5) * d, (j + .5) * d);
  const edges: number[][] = [], posts = new Map<number, [number, number, boolean]>();
  const rect = (t: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = t; c.fillRect(x, y, w, h);
  };
  const post = (x: number, y: number, large: boolean) => {
    const key = y * (field.cols + 1) + x;
    if (large || !posts.has(key)) posts.set(key, [x * d, y * d, large]);
  };
  c.save(); c.translate(-ox, -oy);
  for (let j = Math.max(0, Math.floor(oy / d) - 1); j < Math.min(field.rows, (oy + size) / d + 1); j++) {
    for (let i = Math.max(0, Math.floor(ox / d) - 1); i < Math.min(field.cols, (ox + size) / d + 1); i++) {
      const id = at(i, j);
      if (id !== 'locale_river' && id !== 'locale_bridge') continue;
      const bridge = id === 'locale_bridge', x = i * d, y = j * d;
      const neighbors = [at(i, j-1), at(i+1, j), at(i, j+1), at(i-1, j)];
      if (bridge) {
        // Determine the cross-grain from the banks on either end, including
        // central planks that don't themselves touch water.
        let across = false;
        for (const sign of [-1, 1]) {
          for (let k = 1; k <= 12; k++) {
            const side = at(i + sign * k, j);
            if (side === 'locale_bridge') continue;
            if (side === 'ground') across = true;
            break;
          }
        }
        c.save(); c.translate(x + d/2, y + d/2);
        if (across) c.rotate(Math.PI / 2);
        c.translate(-d/2, -d/2);
        const u = across ? j : i, v = across ? i : j;
        for (let k = 0; k < 3; k++) {
          const row = v * 3 + (across ? 2 - k : k), t = k * d/3;
          const joint = (u + row) % 4 === 0;
          const wood = mix('#714a32', '#b28a5b', hash01(Math.floor((u + row)/4), row));
          rect(wood, 0, t, d, d/3);
          rect('#412f22', 0, t, d, 1.15); rect('#dfba83', 0, t+1.15, d, .65);
          rect('rgba(63,33,15,.42)', 2, t+4+hash01(u,row)*3, 12+hash01(row,u)*15, .7);
          if (joint) {
            rect('#443326', 0, t, 1, d/3);
            rect('#392e25', 3, t+4, 1.8, 2); rect('#c1aa7c', 3, t+4, 1.5, .7);
          }
        }
        c.restore();
      }
      for (let a = 0; a < 4; a++) {
        if (neighbors[a] !== (bridge ? 'locale_river' : 'ground')) continue;
        const x0 = i + +(a === 1 || a === 2), y0 = j + +(a >= 2);
        const x1 = i + +(a === 0 || a === 1), y1 = j + +(a === 1 || a === 2);
        edges.push([x0*d, y0*d, a, +bridge]);
        if (bridge) {
          post(x0,y0,neighbors[(a+3)%4] === 'ground');
          post(x1,y1,neighbors[(a+1)%4] === 'ground');
        }
      }
    }
  }
  // Dark contact under the deck, stepped stone waterline on the banks.
  for (const [x,y,a,bridge] of edges) {
    c.save(); c.translate(x,y); c.rotate(a * Math.PI/2);
    if (bridge) {
      rect('rgba(10,19,25,.45)',0,-10,d,15);
      rect('#372720',0,-4,d,11); rect('#755033',0,-2,d,7);
      rect('#ac8152',0,0,d,2);
    } else {
      rect('rgba(7,22,26,.38)',0,0,d,10);
      rect('#343534',0,-8,d,12); rect('#526467',0,2,d,1);
      const stone = mix('#72614e','#97816a',hash01(x,y));
      rect(stone,.5,-8,d-1,8); rect(shade(stone,.3),1,-8,d-2,1.2);
      rect(shade(stone,-.37),d-2,-7,1,7);
      rect('#5e523f',0,-11,d,2); rect('#afa186',0,-11,d,.8);
      if (hash01(y,x) > .6) {
        rect('#546043',2,-2,9,2); rect('#767951',3,-3,4,1.5);
      }
    }
    c.restore();
  }
  // The quay is a retaining wall, with low chains between stone bollards.
  // Break long runs with paired steps. Both the steps and the corners use
  // the neighbouring bank cells, so a ramp cannot cap a bridge entrance.
  const collars = new Set<number>();
  for (const [x,y,a,bridge] of edges) if (!bridge) {
    const u = [1,0,-1,0][a], v = [0,1,0,-1][a];
    const i = (x/d)+(u-v-1)/2, j = (y/d)+(v+u-1)/2;
    const same = (k:number) => at(i+u*k,j+v*k)==='locale_river'
      && at(i+u*k+v,j+v*k-u)==='ground';
    const along = i*u+j*v;
    const phase = ((along%10)+10)%10;
    const stairs = phase<2 && same(-1-phase) && same(2-phase);
    c.save(); c.translate(x,y); c.rotate(a*Math.PI/2);
    if (stairs) {
      for (let k=0; k<3; k++) {
        rect(['#95816a','#766b60','#505756'][k],0,k*5-10,d,5);
        rect('#352f2d',0,k*5-6,d,1); rect('#c0b092',.5,k*5-10,d-1,1);
      }
    } else {
      // The diagonal return is recessed on a vertical bank. Horizontal
      // shadows fall below the chain regardless of the flow direction.
      const lift = a===0?-13:a===2?8:-9;
      c.strokeStyle = '#352e2c'; c.lineWidth=3.4;
      c.beginPath(); c.moveTo(0,lift); c.quadraticCurveTo(d/2,lift+3,d,lift); c.stroke();
      c.strokeStyle = '#b29971'; c.lineWidth=1;
      c.beginPath(); c.moveTo(0,lift-1); c.quadraticCurveTo(d/2,lift+2,d,lift-1); c.stroke();
    }
    c.restore();
    for(const k of [0,1]){
      if(stairs && phase+k===1) continue;
      const px=x/d+u*k, py=y/d+v*k, key=py*(field.cols+1)+px;
      if(posts.has(key)||collars.has(key))continue;
      collars.add(key);
      const pier = !same(k?1:-1) || stairs || (along+k)%3===0;
      const h = pier ? 5.4 : 2.1;
      const bx=px*d, by=py*d;
      rect('rgba(32,22,21,.35)',bx-h,by-4,2*h+3,13);
      rect('#332e2c',bx-h,by-14,h*2,23);
      rect(pier?'#756455':'#746653',bx-h+1,by-13,h*2-2,20);
      rect('#ac987a',bx-h+1,by-12,1.2,18);
      rect('#483f38',bx-h-1,by-15,h*2+2,7);
      rect(pier?'#a4937c':'#988063',bx-h,by-15,h*2,5);
      rect('#d4bc8d',bx-h,by-15,h*2,1);
    }
  }
  // Two rails, with air between them. Offset the upper one toward the
  // deck as well as upward so the side elevation survives on vertical runs.
  for (const [x,y,a,bridge] of edges) if (bridge) {
    c.save(); c.translate(x,y); c.rotate(a*Math.PI/2);
    const lift = a === 0 ? -9 : a === 2 ? 9 : 5;
    rect('#332521',0,1,d,3.5); rect('#ad8554',0,1,d,1);
    rect('#392a24',0,lift-2,d,6); rect('#92633c',0,lift-2,d,3.6);
    rect('#deb074',0,lift-2,d,1.2);
    for (const z of [4,d-7]) {
      rect('#434144',z,lift-2,3,5.5); rect('#9b987f',z,lift-2,3,1);
    }
    c.restore();
  }
  for (const [x,y,large] of posts.values()) {
    const r = large ? 7 : 5;
    rect('rgba(20,18,17,.36)',x-r,y-3,2*r+4,11);
    rect('#382d28',x-r,y-11,2*r,16); rect(large?'#766654':'#765036',x-r+1,y-10,2*r-3,13);
    rect('#403d39',x-r,y-4,2*r,3); rect('#989385',x-r,y-4,2*r-2,.85);
    rect('#423732',x-r-1,y-12,2*r+2,9);
    rect(large?'#ba9d73':'#b4804f',x-r,y-12,2*r,7);
    rect('#efd59c',x-r,y-12,2*r,1.3); rect('#5c4630',x-1.5,y-10,3,3);
    rect('#cdad68',x-1.5,y-10,2,1);
  }
  c.restore();
}
