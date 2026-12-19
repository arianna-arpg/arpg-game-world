import type { Seat } from '../../engine/world';
import type { BuffRow } from '../../engine/buffPresentation';
import type { ProcCueRow } from '../../engine/procCues';
import type { BuffAddendumResult } from './buffAddendum';
import { buffIconRect, drawBuffTile, type BuffIconRect } from './buffIcons';
import { drawProcBuff } from './procCueLayer';
import { VIS_CFG } from './visConfig';
import { drawStudyPages } from './standing';
import { ease } from './odysseyBrush';
import { gleam } from './waymarkBrush';

interface Item { buff?:BuffRow; bank?:ProcCueRow }
interface Track extends Item {
  from:number; target:number; start:number; since:number;
  removed?:number; fade:number; arriving?:boolean;
}
interface Lane {
  actor:Seat['actor']; at:number; columns:number; timers:boolean;
  tracks:Map<string,Track>;
}
export interface FlowTile extends Item {
  rect:BuffIconRect; alpha:number; glimmer:number; leaving:boolean; slide:boolean;
  // A wrapped tile folds into one row and out of the other. Only
  // the larger image can own the inspection.
  inspect:boolean; scale:number;
}
const lanes=new WeakMap<Seat,Lane>();
const motion=VIS_CFG.buffMotion;
const position=(tr:Track,t:number)=>tr.from+(tr.target-tr.from)*ease((t-tr.start)/motion.slide);

/** Follow row identities, never cached pixel coordinates. A stack count, refresh,
 * snapshot or change of timer text cannot dislodge a live effect. */
export function buffFlow(seat:Seat,t:number,bar:BuffAddendumResult,left:number,bottom:number,width:number,timers:boolean,quiet:boolean){
  const {size,gap}=VIS_CFG.buffIcons;
  const pitch=size+gap+(timers?26:0);
  const columns=Math.max(1,Math.floor((width+gap)/pitch));
  const tiles:FlowTile[]=[];
  let count=bar.strip.length+bar.legacyBanks.length;
  let lane=lanes.get(seat);
  if(quiet||lane&&(lane.actor!==seat.actor||lane.at>t||t-lane.at>1||lane.columns!==columns||lane.timers!==timers)
      ||seat.actor.dead||seat.actor.downed){
    lanes.delete(seat);lane=undefined;
  }
  const edge=left+columns*pitch-gap;
  if(!lane&&!count)return {tiles,count,edge};
  const fresh=!lane;
  if(!lane){
    lane={actor:seat.actor,at:t,timers,columns,tracks:new Map()};
    if(!quiet)lanes.set(seat,lane);
  }
  lane.at=t;
  const tracks=lane.tracks;
  // A ledger is per seat. Nested maps in the game may contain a buff and
  // charge with the same id. Distinguish those, and repeated author keys.
  const active=new Set<string>();
  const order:Track[]=[];
  function visit(id:string,index:number,buff?:BuffRow,bank?:ProcCueRow){
    let key=id,n=1;
    while(active.has(key))key=id+'#'+n++;
    active.add(key);
    let tr=tracks.get(key);
    if(!tr||tr.removed!==undefined&&tr.target!==index){
      const age=buff?.duration!==undefined&&buff.remaining!==undefined ? Math.max(0,buff.duration-buff.remaining) : Infinity;
      tr={target:index,from:index,start:t,since:fresh?t-age:t,fade:0,arriving:!fresh};
      tracks.set(key,tr);
    }
    if(tr.target!==index){
      tr.from=position(tr,t);tr.target=index;tr.start=t;
    }
    order.push(tr);
    tr.buff=buff;tr.bank=bank;tr.removed=undefined;
    const remaining=buff?.remaining;
    const tail=Math.min(motion.fade,(buff?.duration||Infinity)*.4);
    tr.fade=!quiet&&remaining!==undefined&&tail>0?1-ease(remaining/tail):0;
  }
  let index=0;
  for(const b of bar.strip)visit(b.kind+':'+b.id,index++,b,b.kind==='buff'?bar.stored.get(b.id):undefined);
  for(const b of bar.legacyBanks)visit('bank:'+b.id,index++,undefined,b);
  for(const [id,tr] of tracks){
    const leaving=!active.has(id);
    if(leaving){
      // Never leave a second copy behind on a skill when a bank remounts.
      if(tr.bank&&bar.magazines.some(m=>m.bank.id===tr.bank!.id)){tracks.delete(id);continue;}
      tr.removed??=t;
      if(t-tr.removed>=motion.retire){tracks.delete(id);continue;}
    }
    const pos=position(tr,tr.removed??t),i=Math.floor(pos),part=pos-i;
    const out=leaving?ease((t-tr.removed!)/motion.retire):0;
    const entry=quiet?1:ease((t-tr.since)/motion.enter);
    // A newly earned Art and its time rail must read even when the
    // very first frame is held. The opening book unfolds from its spine.
    const ink=tr.buff?.decoration==='book'?entry:1;
    let alpha=ink*(1-.84*tr.fade)*(1-out);
    if(tr.arriving&&!leaving){
      // A consumed effect may return at the tail before its neighbours
      // finish sliding. Reveal its face as the adjacent gap opens.
      const prev=order[tr.target-1],next=order[tr.target+1];
      const space=Math.min(prev?pos-position(prev,t):1,next?position(next,t)-pos:1);
      if(space>=1)tr.arriving=false;
      else alpha*=ease((space-.54)/.46);
    }
    const glimmer=Math.sin(Math.PI*(tr.fade+(1-tr.fade)*out));
    // Keep the top lane reserved while its final visible fragment travels.
    count=Math.max(count,Math.ceil(pos)+1);
    const put=(cell:number,offset:number,inspect:boolean,k=1)=>{
      const rect=buffIconRect(cell,left,bottom,width,timers);
      rect.x+=offset*pitch;
      rect.y+=rect.h*(1-k)/2;
      rect.w*=k;rect.h*=k;
      tiles.push({rect,buff:tr.buff,bank:tr.bank,alpha:alpha*ease(k),glimmer,leaving,slide:part>0,
        inspect:inspect&&!leaving&&alpha>.02,scale:k});
    };
    if(part>0&&(i+1)%columns===0){
      // Fold within the space left at each end, including the optional
      // seconds. A timer never splits into two clipped numbers.
      put(i,part*(pitch-gap)/pitch,part<.5,1-part);
      put(i+1,0,part>=.5,part);
    }else put(i,part,true);
  }
  if(!tracks.size)lanes.delete(seat);
  return {tiles,count,edge};
}

type Args=Parameters<typeof drawBuffTile>;
export function drawFlowTile(ctx:Args[0],tile:FlowTile,power:Args[4],skin:Args[5],timers:boolean,scale:number,t:number,quiet:boolean){
  const {buff,bank,alpha,glimmer,leaving}=tile;
  const k=tile.scale;
  if(k<=0||alpha<=0)return;
  // Keep the underlying tile cache at native size throughout a fold.
  const rect=k===1?tile.rect:{...tile.rect,w:VIS_CFG.buffIcons.size,h:VIS_CFG.buffIcons.size};
  const x=rect.x+rect.w/2,y=rect.y+rect.h/2;
  ctx.save();
  if(k!==1){
    ctx.translate(rect.x,rect.y);ctx.scale(k,k);ctx.translate(-rect.x,-rect.y);
  }
  ctx.save();ctx.globalAlpha*=alpha;
  if(buff){
    // Retiring artwork has no live clock, stack number or inspection.
    drawBuffTile(ctx,buff,rect,leaving?undefined:bank,power,skin,timers,scale,leaving);
    if(buff.decoration==='book')drawStudyPages(ctx,x,y,buff,t,quiet);
  }else if(bank){
    drawProcBuff(ctx,bank,x,y);
    if(!leaving&&bank.count>1){
      ctx.fillStyle='#fff';ctx.font='bold 9px Verdana';
      ctx.fillText(String(bank.count),x,rect.y-2);
    }
  }
  ctx.restore();
  if(glimmer>.01){
    ctx.save();ctx.globalAlpha*=glimmer*.88*ease(k);
    gleam(ctx,x+rect.w*.26,rect.y+4,2.4+glimmer,'#fff2c7');
    ctx.restore();
  }
  ctx.restore();
}
