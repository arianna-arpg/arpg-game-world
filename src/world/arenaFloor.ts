import type { Vec2 } from '../core/math';
import type { CellWalkField } from './tiledWalk';

export const MAW_ASCENT_SECONDS = 2.4;
export const FLOOD_SURF = { width:24, seconds:.78, color:'#bbe9df' } as const;
export type ArenaDisc = {x:number; y:number; r:number; surface?:'breathingFold'};
type Rect = {x0:number; y0:number; x1:number; y1:number};
export interface ArenaPockets {
  count:number; radius:number; ringFrac?:number;
  /** Optional seats in fractions of the authored arena radius. */
  seats?:ReadonlyArray<Readonly<Vec2>>;
}
export type ArenaLining = 'gullet' | 'barrowBank' | 'iceShelf';
export type CrackLining = 'barrow' | 'sandstone' | 'crevasse' | 'sulfurVent';
export type ArenaCrack = ArenaDisc & { lining?:CrackLining; openedAt?:number };
export function hasArenaArt(p:ArenaFloorUpdate):boolean {return !!(p.rise?.sink.lining || p.sink?.lining || p.sink?.cracks.some(c=>c.lining));}
export interface ArenaSinkFloor {
  lining?:ArenaLining; openedAt?:number; riseSeconds?:number;
  rect:Rect; anchor:Vec2; dais:number; radius:number; sunken?:true; mode:'ground'|'deep_water'; cracks:ArenaCrack[];
}
export type ArenaFloorPaint = {rect:Rect; sink?:ArenaSinkFloor; rise?:{sink:ArenaSinkFloor; pockets:ArenaDisc[]}; pockets:ArenaDisc[]; exits?:Vec2[]};
export type ArenaFloorUpdate = ArenaFloorPaint & {revision:number};

/** Host and guests paint in the same order. Body displacement belongs to the host. */
export function paintArenaFloor(grid:CellWalkField, paint:ArenaFloorPaint):void {
  const {rect,sink}=paint;
  if(!sink){
    grid.fillRegion(rect.x0,rect.y0,rect.x1,rect.y1,'ground');
    for(const exit of paint.exits ?? [])grid.fillDisc(exit.x,exit.y,110,'ground');
    return;
  }
  if(sink.sunken){
    grid.fillRegion(rect.x0,rect.y0,rect.x1,rect.y1,'void');
    grid.fillDisc(sink.anchor.x,sink.anchor.y,sink.radius,sink.mode);
    for(const p of paint.pockets)grid.fillDisc(p.x,p.y,p.r,'air_pocket');
    if(sink.dais>0)grid.fillDisc(sink.anchor.x,sink.anchor.y,sink.dais,'ground');
  }
  for(const crack of sink.cracks)grid.fillDisc(crack.x,crack.y,crack.r,'void');
}
