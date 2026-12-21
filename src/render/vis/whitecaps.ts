import type { GridWalkField } from '../../world/gridWalk';
import { regionKind, type RegionVisualSpec } from '../../world/regions';

export interface AnimatedRegionCell { frail:boolean; cx:number; cy:number; vis?:RegionVisualSpec; shore:number; wet:boolean; covered:boolean }
const sides = [[0,-1],[1,0],[0,1],[-1,0]] as const;

/** Derive the foam from the same cells that drain breath, including the dry dais and air pockets. */
export function shoreMask(grid:GridWalkField, x:number, y:number):number {
  let mask=0;
  for(let i=0;i<sides.length;i++){
    const [dx,dy]=sides[i];
    const neighbor=grid.regionAt((x+dx+.5)*grid.cell,(y+dy+.5)*grid.cell);
    if(regionKind(neighbor)?.visual?.animate !== 'whitecaps')mask |= 1<<i;
  }
  return mask;
}

export function drawWaterCell(ctx:CanvasRenderingContext2D, x:number, y:number, cell:number, shore:number, time:number):void {
  const seed=(Math.imul(x+1,73856093)^Math.imul(y+1,19349663))>>>0;
  // Sparse long and short glints break up open water without a pulsing checkerboard.
  if(!shore && seed%7!==0)return;
  ctx.save();
  ctx.translate((x+.5)*cell,(y+.5)*cell);
  const half=cell*.5, wave=Math.sin(time*1.45+(seed%127))*.5+.5;
  if(shore){
    for(let i=0;i<4;i++) {
      if(!(shore & (1<<i)))continue;
      ctx.save();ctx.rotate(i*Math.PI/2);ctx.lineCap='round';
      // A dark trough, a curling lip and a short broken glint all stay on the wet side.
      const lip=-half+1.5, curl=cell*(.07+.09*wave);
      ctx.globalAlpha=.65;ctx.strokeStyle='#135a69';ctx.lineWidth=cell*.16;
      ctx.beginPath();ctx.moveTo(-half,lip+2);ctx.quadraticCurveTo(0,lip+curl+2,half,lip+2);ctx.stroke();
      ctx.globalAlpha=.86;ctx.strokeStyle='#b8e3da';ctx.lineWidth=1.8;
      ctx.beginPath();ctx.moveTo(-half,lip);ctx.quadraticCurveTo(-cell*.08,lip+curl,cell*.38,lip+1);ctx.stroke();
      ctx.globalAlpha=.63;ctx.strokeStyle='#e0f1dd';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(-half*.55,lip+curl+3);ctx.quadraticCurveTo(0,lip+curl+5,half*.27,lip+curl+2);ctx.stroke();
      ctx.restore();
    }
  } else {
    const drift=(wave-.5)*cell*.20;
    ctx.globalAlpha=.22+.17*wave;ctx.strokeStyle='#87cec9';ctx.lineWidth=1.35;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-half*.69,drift+2);ctx.bezierCurveTo(-half*.21,drift+3,-half*.08,drift-4,half*.62,drift-2);ctx.stroke();
  }
  ctx.restore();
}
