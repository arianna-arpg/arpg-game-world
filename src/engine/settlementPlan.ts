import { Rng } from '../core/rng';

/** Opt-in plan pass. The supplied plan remains an exact alternative, and
 * supplies the inventory for the procedural builder. Ranges are in walk cells. */
export interface BuildingKit {
  width: [number,number];
  depth: [number,number];
  edge: 'stockade'|'stone'|'camp';
  cuts: number;
  extra?: string[];
  partition?: boolean;
  focus?: string;
  prefabChance?: number;
}

export interface WallJoin {
  x:number; y:number;
  /** North, east, south, west in the original plan. Door gaps end a run. */
  mask:number;
  /** Adjacent sheltered cell at a bend, if any. */
  bevel:number;
}
const cardinals=[[0,-1],[1,0],[0,1],[-1,0]];
export function wallJoins(rows:readonly string[]):WallJoin[] {
  const joins:WallJoin[]=[];
  const tile=(x:number,y:number)=>rows[y]?.[x]||' ';
  for(let y=0;y<rows.length;y++) for(let x=0;x<rows[y].length;x++){
    if(tile(x,y)!=='#')continue;
    let mask=0, bevel=-1;
    for(let i=0;i<4;i++){
      const [dx,dy]=cardinals[i];
      if(tile(x+dx,y+dy)==='#')mask|=1<<i;
    }
    for(let i=0;i<4;i++)if(mask===((1<<i)|(1<<((i+1)%4)))){
      const [a,b]=cardinals[i],[c,d]=cardinals[(i+1)%4];
      if(tile(x+a+c,y+b+d)!==' ')bevel=i;
    }
    joins.push({x,y,mask,bevel});
  }
  return joins;
}

/** Derive new shells, then furnish them using existing legend symbols.
 * This RNG is private. Adding new furniture cannot move a later site. */
export function settlementPlan(base:string[],kit:BuildingKit,seed:number):string[] {
  const rng=new Rng(seed);
  if(rng.chance(kit.prefabChance??.125))return base;
  const int=(a:number,b:number)=>a+Math.floor(rng.next()*(b-a+1));
  const w=int(...kit.width),h=int(...kit.depth),camp=kit.edge==='camp';
  const floor=camp?'_':'.',gate=base.join('').includes('D')?'D':'X';
  const gateSize=camp?2:1;
  const door=int(Math.max(2,Math.floor(w*.32)),Math.min(w-2-gateSize,Math.ceil(w*.6)-gateSize+1));
  const aisle=(x:number)=>x>=door&&x<door+gateSize;
  const grid=Array.from({length:h},()=>Array<string>(w).fill(' '));
  // Each row is a single run. Recess a rear bay, chamfer the shoulders
  // or widen the front, always retaining a full-width entry corridor.
  const back=int(1,Math.max(1,Math.floor(h*.45)));
  const left=int(0,Math.min(kit.cuts,door-2));
  const right=int(0,Math.min(kit.cuts,w-door-gateSize-2));
  const step=rng.chance(.5);
  const edge=(d:number,y:number)=>y>=back?0:step?Math.min(d,back-y):d;
  for(let y=0;y<h;y++){
    const a=edge(left,y),b=w-1-edge(right,y);
    for(let x=a;x<=b;x++)grid[y][x]=floor;
  }
  // Close the diagonals at each return so there is no corner leak.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(grid[y][x]===' ')continue;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
      if(!grid[y+i]?.[x+j]||grid[y+i][x+j]===' ')grid[y][x]='#';
  }
  for(let x=door;x<door+gateSize;x++)grid[h-1][x]=gate;
  if(kit.focus)grid[Math.floor(h/2)][door]=kit.focus;
  if(kit.partition&&w>=8&&h>=6&&rng.chance(.78)){
    const side=door>w*.5?-1:1, length=side<0?door-2:w-door-gateSize-2;
    const y=int(Math.max(back+1,Math.ceil(h*.45)),h-3);
    for(let i=1;i<=length;i++)grid[y][side<0?i:w-1-i]='#';
  }
  // Preserve all required furniture before drawing optional accents.
  // The central route and lateral approach behind the gate are sacrosanct.
  const required=base.join('').split('').filter(c=>!' #_.XD'.includes(c)&&c!==kit.focus);
  const slots:{x:number;y:number;score:number}[]=[];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    if(grid[y][x]!==floor||aisle(x)||y===h-2&&(x===door-1||x===door+gateSize))continue;
    const wall=cardinals.some(([a,b])=>grid[y+b][x+a]==='#');
    if(wall)slots.push({x,y,score:rng.next()});
  }
  slots.sort((a,b)=>a.score-b.score);
  const reachable=()=>{
    const seen=new Set<number>(),q=[[door,h-2]];
    while(q.length){
      const [x,y]=q.pop()!,k=y*w+x;
      if(seen.has(k)||!grid[y]?.[x]||grid[y][x]!==floor&&grid[y][x]!==kit.focus)continue;
      seen.add(k);
      for(const [a,b] of cardinals)q.push([x+a,y+b]);
    }
    // Every free tile and every object must be reachable from the entrance.
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const c=grid[y][x];
      if(c==='#'||c===' ')continue;
      if(c===floor||c===kit.focus){if(!seen.has(y*w+x))return false}
      else if(!cardinals.some(([a,b])=>seen.has((y+b)*w+x+a)))return false;
    }
    return true;
  };
  if(!reachable())return base;
  const extra=(kit.extra??[]).filter(()=>rng.chance(.54));
  for(const [i,item] of [...required,...extra].entries()){
    let ok=false;
    for(const {x,y} of slots){
      if(grid[y][x]!==floor)continue;
      if(item==='F'&&cardinals.some(([dx,dy])=>grid[y+dy][x+dx]==='F'))continue;
      grid[y][x]=item;
      if(reachable()){ok=true;break}
      grid[y][x]=floor;
    }
    if(!ok&&i<required.length)return base;
  }
  return grid.map(row=>row.join(''));
}
