import type { PaintEnv } from '../painters';
import type { Doodad } from '../../../engine/levelgen';
import type { RealmGateView } from '../../../engine/world';
export function fieldRoute(k:string,zone:string|undefined):[string,string] | null;
export function paintFieldGroup(env:PaintEnv,list:readonly Doodad[]):boolean;
export function paintFieldFlow(env:PaintEnv,list:readonly Doodad[],x:number,y:number,w:number,h:number):boolean;
export function fieldCrown(k:string):boolean;
export function paintFieldCrown(env:PaintEnv,d:Doodad,fade:number):void;
export function paintFieldGate(c:CanvasRenderingContext2D,g:RealmGateView,time:number,base:(c:CanvasRenderingContext2D,g:RealmGateView,time:number)=>void):boolean;
export function fieldBed(k:string):boolean;
export function paintFieldFloor(env:PaintEnv,x:number,y:number,w:number,h:number):boolean;
export function fieldObject(c:CanvasRenderingContext2D,id:string,x:number,y:number,t:number,state?:{scale?:number;open?:number;color?:string;radius?:number;hull?:number;mendPhase?:number}):boolean;

export function finishBanks(ctx:CanvasRenderingContext2D, zone:import('../../../data/zones').ZoneDef, grid:import('../../../world/gridWalk').GridWalkField,x:number,y:number,size:number):void;
