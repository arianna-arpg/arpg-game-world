// ---------------------------------------------------------------------------
// STATUS → SCREEN-FX registry — a full-screen visual per ailment, as data.
//
// When the player is afflicted, the renderer draws an EDGE-hugging overlay so
// you know at a glance what's on you: a pulsing coloured vignette for DoTs, a
// frosty/snowflake wash when chilled or frozen, circling stars when stunned.
//
// Extensible: StatusDef.screenCue selects/opts out of an independent layer;
// statusPresentation pairs icons and screen cues through the same live-debuff
// rule. DoTs keep their material fallback; other debuffs inherit a soft edge.
// Specialized control cues remain intact. The vignette channel dispatches
// material layers in afflictionEdge.ts; blessings remain quiet.
// ---------------------------------------------------------------------------

import { releasesOnEnd, STATUS_DEFS, type ActiveStatus } from '../engine/status';
import { statusVisualStep, VISUAL_STEPS } from '../engine/statusVisualStrength';
import { visualValue } from '../core/visualRange';

import {activeDebuffs,statusPresentation,type ScreenFxDef} from './statusPresentation';
export {STATUS_FX_REGISTRY,type ScreenFxDef,type ScreenFxKind} from './statusPresentation';

export interface EdgeDetail {
  contact?: boolean;
  /** Authoritative remaining fraction for a timed marker. */
  remaining?: number;
  /** A weak point can be marked before the next hit is amplified. */
  windowOpen?: number;
  /** Status that replaces this one at the stack cap. */
  buildsInto?: string;
  /** Explicit stored fraction for a banked status. Terrain carries none. */
  bank?: number;
  /** Clock on the next live expiry burst. An inert marker never gets a spark. */
  fuse?: number;
  /** Fraction of alternating inputs completed before breaking free. */
  escape?: number;
}
export interface ActiveFx { detail?: EdgeDetail; id: string; def: ScreenFxDef; color: string; k: number; stackFraction?: number; }

/** Shared empty result — the statusless frame (the overwhelming common case)
 *  allocates nothing. Callers never mutate collectActiveFx results. */
const EMPTY_FX: ActiveFx[] = [];

/** The screen effects to draw for the player's current statuses (combat only). */
type Bearer = Pick<import('../engine/actor').Actor,'life'|'maxLife'|'anatomyCues'>;
export function collectActiveFx(statuses: ActiveStatus[], bearer?: Bearer): ActiveFx[] {
  if (!statuses.length) return EMPTY_FX;
  let out: ActiveFx[] | null = null;
  const live=activeDebuffs(statuses),seen=new Set<string>();
  for(const s of live) {
    if(seen.has(s.id))continue;seen.add(s.id);
    const lanes=live.filter(lane=>lane.id===s.id);
    const presentation=statusPresentation({...s,dps:Math.max(...lanes.map(lane=>lane.dps)),screenDot:lanes.some(lane=>lane.screenDot)?true:undefined});
    const def=presentation?.screen;if(!def)continue;
    const cap=STATUS_DEFS[s.id]?.maxStacks??1;
    let k=def.stacksScale?Math.min(1,Math.max(...lanes.map(lane=>lane.stacks))/cap):1;
    const response=STATUS_DEFS[s.id]?.visualResponse;
    let contact=false;
    if(response?.screen){
      const step=Math.max(...lanes.map(lane=>statusVisualStep(lane,response)??-1));
      contact=response.source==='footing'&&step>=0;
      if(step>=0)k*=visualValue(response.screen,step/VISUAL_STEPS);
    }
    const ceiling=Math.max(1,...lanes.map(lane=>lane.visualStackCap??cap));
    const stacks=ceiling<=1?0:STATUS_DEFS[s.id]?.independentStacks
      ? lanes.reduce((sum,lane)=>sum+lane.stacks,0) : Math.max(...lanes.map(lane=>lane.stacks));
    let next:ActiveStatus|undefined;
    for(const lane of lanes){
      if((lane.screenArmed || releasesOnEnd(lane,'expiry')) && lane.remainingKnown!==false &&
         (lane.statusDuration??lane.total??0)>0 && (!next || lane.remaining<next.remaining))next=lane;
    }
    const status=STATUS_DEFS[s.id];
    const goal=status?.immobilize?.alternatingPresses;
    const span=s.statusDuration??s.total;
    const remaining=status?.screenCue&&status.screenCue.trackDuration&&s.remainingKnown!==false
      &&span&&span>0&&Number.isFinite(span)&&Number.isFinite(s.remaining)
      ? Math.max(0,Math.min(1,s.remaining/span)):undefined;
    let windowOpen:number|undefined;
    if(status?.weakSpot&&bearer){
      const frac=bearer.life/Math.max(1,bearer.maxLife());
      // Replicas receive anatomy windows in the host snapshot.
      const active=s.window ? frac>=s.window.lo&&frac<=s.window.hi
        : bearer.anatomyCues?.weakpoints.some(w=>w.active);
      windowOpen=active?1:0;
    }
    const buildsInto=status?.buildup?.into;
    const bank=s.bankFrac;
    const detail:EdgeDetail|undefined=next||goal||contact||buildsInto||bank!==undefined||remaining!==undefined||windowOpen!==undefined?{
      remaining,windowOpen,buildsInto,bank,
      contact,
      fuse:next?Math.min(1,next.remaining/(next.statusDuration??next.total!)):undefined,
      escape:goal?Math.min(1,Math.abs(s.breakaway??0)/goal):undefined,
    }:undefined;
    (out??=[]).push({id:s.id,def,color:def.color??presentation!.color,k,detail,
      stackFraction:ceiling>1?Math.min(1,stacks/ceiling):undefined});
  }
  return out ?? EMPTY_FX;
}

/** The strongest live falter strength across the active fx (0 = none): each
 *  row's authored `falter` scaled by its k, so a climbing faintness ladder
 *  stutters harder as it climbs. The renderer's hold gate is the one reader. */
export function collectFalterK(fx: ActiveFx[]): number {
  let k = 0;
  for (const f of fx) if (f.def.falter) k = Math.max(k, f.def.falter * f.k);
  return k;
}
