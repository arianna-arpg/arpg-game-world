import { COURT_FINISHES, type CourtFinish } from '../data/puzzleFinish';
import type { Vec2 } from '../core/math';
import type { PuzzleRun } from './puzzles';

/** Send each length once, using the same seats and neighbors as the winning board. */
export function visitFinishPaths(run:PuzzleRun, form:CourtFinish,
  emit:(from:Vec2,to:Vec2,tier:number,delay:number)=>void):void {
  const nodes=run.nodes;
  const edge=(a:number,b:number,phase:number)=>{
    const start=nodes[a],end=nodes[b];
    if(start && end && start.tier===end.tier)emit(start.pos,end.pos,start.tier,.5*phase);
  };
  const layout=COURT_FINISHES[form];
  if(layout==='sockets'){
    // Only the sliding blocks count. A stopper never gets a victory burst.
    const count=(run.state.blockCells as number[]|undefined)?.length??0;
    for(let i=0;i<count;i++){
      const a=nodes[i],b=nodes[(i+1)%count];
      if(a)emit(a.pos,form==='iceLattice'&&b?.tier===a.tier?b.pos:a.pos,a.tier,0);
    }
  }else if(layout==='grid'){
    const graph=run.state.adj as number[][]|undefined;
    const w=run.state.w as number;
    for(let i=0;i<nodes.length;i++){
      const neighbors=graph?.[i] ?? [i%w+1<w?i+1:-1,i+w];
      for(const j of neighbors)if(j>i)edge(i,j,i/nodes.length);
    }
  }else if(layout==='heart'||layout==='single'){
    nodes.forEach((n,i)=>emit(n.pos,layout==='heart'?run.heart?.pos??run.at:n.pos,n.tier,.40*i/nodes.length));
  }else if(layout==='pairs'){
    const half=nodes.length>>1;
    for(let i=0;i<half;i++)edge(i,i+half,i/half);
  }else{
    const route=layout==='phrase'?run.state.seq as number[]:layout==='order'?run.state.order as number[]:nodes.map((_,i)=>i);
    const count=layout==='ring'?route.length:route.length-1;
    for(let i=0;i<count;i++)edge(route[i],route[(i+1)%route.length],i/route.length);
  }
}
