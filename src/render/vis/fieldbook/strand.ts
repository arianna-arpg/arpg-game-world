import type { Doodad, DoodadKind } from '../../../engine/levelgen';
export const moltLooks: Record<string,string> = {
  molt_husk:'emerald_mantis', scarab_molt:'bronze_scarab',
  plated_molt:'pillbug_redoubt', bomber_molt:'bombardier_beetle',
};

// Stable per seat, independent of camera order, chunk borders and loot rolls.
export function strandRoll(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let z = Math.imul(seed ^ seed >>> 15, 1 | seed);
    z ^= z + Math.imul(z ^ z >>> 7, 61 | z);
    return ((z ^ z >>> 14) >>> 0) / 4294967296;
  };
}
export function mirageSeed(d: Doodad): number {
  return Math.imul(Math.round(d.pos.x*4),73856093) ^ Math.imul(Math.round(d.pos.y*4),19349663);
}

/** Scenery only. Never register these water or palm stamps with collision,
 * the douse test, live actor lists, or the ground cache. */
export function miragePieces(d:Doodad, seed=mirageSeed(d)):Doodad[] {
  const n=strandRoll(seed), out:Doodad[]=[], r=d.radius;
  const side=n()<.5?-1:1, bearing=(n()-.5)*(d.kind==='mirage_bastion'?.19:.85), C=Math.cos(bearing), S=Math.sin(bearing);
  const put=(kind:string,x:number,y:number,size:number,rot=0)=>{
    out.push({kind:kind as DoodadKind,pos:{x:d.pos.x+(x*C-y*S)*r,y:d.pos.y+(x*S+y*C)*r},
      radius:size*r,rot:rot+bearing});
  };
  if(d.kind==='mirage_oasis'){
    const count=3+Math.floor(n()*3),curve=(n()-.5)*.62;
    for(let i=0;i<count;i++){
      const x=i/(count-1)-.5;
      put('water',x*1.12,curve*Math.cos(x*5),.55+n()*.24);
    }
    const bank=out.slice(), trees=n()<.48?2:3;
    for(let i=0;i<trees;i++){
      const a=(i===0?.62:i===1?3.85:5.15)+n()*.64;
      // Ray from the pool centre to the outermost intersection of this
      // bearing with the lobes. Fronds overhang but the root stays dry.
      const x=side*Math.cos(a),y=Math.sin(a),u=x*C-y*S,v=x*S+y*C;
      let edge=0;
      for(const pool of bank){
        const dx=pool.pos.x-d.pos.x,dy=pool.pos.y-d.pos.y;
        const across=dx*v-dy*u, disc=pool.radius**2-across**2;
        if(disc>=0)edge=Math.max(edge,dx*u+dy*v+Math.sqrt(disc));
      }
      const offset=edge/r+.083+n()*.069;
      put('palm',x*offset,y*offset,.28+n()*.15,n()*6.28);
    }
  }else if(d.kind==='mirage_bastion'){
    const width=n()<.5?2:3;
    for(const k of [-1,1]){
      for(let j=1;j<=width;j++)put('palisade_spikes',k*(.34+j*.37),.02*j,.25);
      put('gate_pylon',k*.43,0,.24);
      if(k===side||n()>.55)put('battle_standard',k*(width*.37+.22),-.31,.34);
    }
    put('toll_arch',0,0,.44);
  }else{
    const rows=n()<.5?2:3;
    for(let i=0;i<rows;i++)put('caravan_cart',(i-(rows-1)*.5)*(rows===2?1.29:.96),
      side*(i%2?1:-1)*(.14+n()*.27),Math.min(.35,18/r),side*.15*(i%2?-1:1));
  }
  return out;
}
