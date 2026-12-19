import { familyRim, afflictionMotif, AFFLICTION_CUE_CFG as C, type AfflictionOverlayMode } from '../../data/afflictionCues';
import type { ActiveFx } from '../screenFx';
import type { AfflictionLayer } from './afflictionEdge';

/** One collision-free interval in viewport-height units. A material can have
 * several impressions on a quiet screen, but always keeps a primary one. */
export interface RimSeat {
  side: number;
  index: number;
  y: number;
  height: number;
  opacity: number;
}
interface Block { seat:RimSeat; key:string; home:number; }
const unit=(x:number)=>Math.max(0,Math.min(1,x));
const fade=(x:number)=>{const u=unit(x);return u*u*(3-2*u)};

/** A restricted side band can spend its opacity allowance again at a
 * different height. Haze, blood, fire and other broad effects overlap every
 * interval and are charged against each. */
export function rimCost(layers:readonly AfflictionLayer[], part:'floor'|'alpha'|'extra'='alpha'):number {
  let shared=0,peak=0;
  for(const l of layers){
    const a=part==='extra'?l.alpha-l.floor:l[part];
    if(!C.fixedSeats&&l.profile.material)peak=Math.max(peak,a);
    else shared+=a;
  }
  return shared+peak;
}

/** Weighted isotonic fit. Subtract cumulative height so that each empty gap
 * must be nonnegative. Neighbours that would cross share the nearest fitting
 * position. A growing or retiring seat displaces its neighbours gradually. */
function fit(rows:Block[]):void {
  const {top,bottom}=C.layout;
  rows.sort((a,b)=>a.home-b.home||(a.key<b.key?-1:a.key>b.key?1:a.seat.index-b.seat.index));
  const total=rows.reduce((n,r)=>n+r.seat.height,0);
  const scale=Math.min(1,(bottom-top)/total);
  const slack=Math.max(0,bottom-top-total*scale);
  const pools:{start:number;mass:number;moment:number}[]=[];
  let offset=top;
  for(let i=0;i<rows.length;i++){
    const {seat,home}=rows[i];
    seat.height*=scale;
    seat.y=offset+seat.height/2;
    offset+=seat.height;
    const pool={start:i,mass:seat.height,moment:(home-seat.y)*seat.height};
    while(pools.length){
      const prev=pools[pools.length-1];
      if(prev.moment*pool.mass<=pool.moment*prev.mass)break;
      pool.start=prev.start;
      pool.mass+=prev.mass;
      pool.moment+=prev.moment;
      pools.pop();
    }
    pools.push(pool);
  }
  for(let j=0;j<pools.length;j++){
    const pool=pools[j], shift=Math.max(0,Math.min(slack,pool.moment/pool.mass));
    for(let i=pool.start;i<(pools[j+1]?.start??rows.length);i++)rows[i].seat.y+=shift;
  }
}

interface Assignment { side:number; left:number; right:number; }
/** Called once per player view. Keep surviving families on their chosen
 * sides, even if an effect changes stack count, colour, or pressure. */
export class RimLayout {
  private readonly current=new Map<string,Assignment>();
  private repeated=1;
  clear():void {this.current.clear();this.repeated=1}

  transfer(from:string,to:string):void {
    const prior=this.current.get(from);
    if(prior){this.current.delete(from);this.current.set(to,prior)}
  }

  arrange(layers:AfflictionLayer[],dt:number):void {
    if(C.fixedSeats){this.clear();return}
    const live=layers.filter(l=>l.profile.material);
    for(const key of this.current.keys())if(!live.some(l=>l.key===key))this.current.delete(key);
    if(!live.length){this.repeated=1;return}
    const {mirrorLimit,repeatLimit,extent,travel}=C.layout;
    const population=live.reduce((n,l)=>n+(l.reveal??1),0);
    // Reach already eases on entry. Only reserve less space when other
    // designs are competing, or the first stroke can shrink below a pixel.
    const repeat=fade(repeatLimit-population);
    const mirror=fade((mirrorLimit+1-population)/2);
    const balance=()=>Array.from(this.current.values()).reduce((n,r)=>n+r.side,0);
    let delta=balance();
    for(const f of live){
      if(this.current.has(f.key))continue;
      const side=delta>0?-1:1;
      this.current.set(f.key,{side,left:side<0?1:mirror,right:side>0?1:mirror});
      delta+=side;
    }
    // After a large cleanse, transfer only the minimum number necessary.
    // Both impressions cross-fade in their own bands, never across the view.
    if(Math.abs(delta)>1){
      for(let i=live.length-1;i>=0&&Math.abs(delta)>1;i--){
        const entry=this.current.get(live[i].key)!;
        if(entry.side*delta>0){entry.side*=-1;delta+=2*entry.side}
      }
    }
    const left:Block[]=[],right:Block[]=[];
    const step=unit(dt/travel);
    const approach=(from:number,to:number)=>from+Math.sign(to-from)*Math.min(step,Math.abs(to-from));
    this.repeated=approach(this.repeated,repeat);
    for(const f of live){
      const entry=this.current.get(f.key)!;
      entry.left=approach(entry.left,entry.side<0?1:mirror);
      entry.right=approach(entry.right,entry.side>0?1:mirror);
      const seats=f.profile.material!.seats;
      const crowd=fade(population-(f.reveal??1));
      f.seats=[];
      for(const side of [-1,1]){
        const amount=side<0?entry.left:entry.right;
        if(amount<=0)continue;
        for(let index=0;index<seats.length;index++){
          const opacity=amount*(index?this.repeated:1);
          if(opacity<=0)continue;
          const height=extent*f.reach*(1-.12*(index%2))*opacity*(1-crowd*(1-(f.reveal??1)));
          if(height<=0)continue;
          const seat={side,index,height,opacity,y:0};
          f.seats.push(seat);
          const home=seats[index]+(side<0?-.012:.022);
          (side<0?left:right).push({seat,home,key:f.key});
        }
      }
    }
    fit(left);fit(right);
  }
}

/** Only thin the local duplicate ink when the same information is on
 * both the HUD and the active rim. Keep native body treatments intact. */
export class LocalStatusInk {
  private owner?:object;
  private last=0;
  opacity=1;
  update(owner:object,time:number,fx:readonly ActiveFx[],mode:AfflictionOverlayMode):void {
    const elapsed=time-this.last;
    let count=0;
    if(!C.fixedSeats&&mode!=='off'&&fx.length>0){
      for(const f of fx){
        if(f.k<=0)continue;
        const {kind,motif}=f.def;
        if(kind==='vignette' ? (motif&&afflictionMotif(motif).material)||(C.familyDetails&&familyRim(f.id,motif))
          : C.familyDetails&&C.specialDetails&&familyRim(f.id,kind))count++;
      }
    }
    const goal=fade((C.layout.inkLimit-count)/(C.layout.inkLimit-2));
    const smooth=mode==='gentle'&&this.owner===owner&&elapsed>=0&&elapsed<1&&count>0;
    const step=smooth?unit(elapsed/C.layout.travel):1;
    this.opacity+=Math.sign(goal-this.opacity)*Math.min(step,Math.abs(goal-this.opacity));
    this.owner=owner;
    this.last=time;
  }
}
