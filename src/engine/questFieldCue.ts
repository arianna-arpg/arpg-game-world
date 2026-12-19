import type { Actor } from './actor';
import type { World } from './world';
import { angleTo } from '../core/math';
import { FIELD_DEVICES, RETURN_TOKENS, FIELD_STYLE, fieldKey, type QuestFieldCue } from '../data/questFieldArt';
import { worldMoment } from '../data/worldMoments';

/** Use the actual captive for releases. Journal-bound outcomes travel with each reader. */
export function showQuestFieldCue(w:World,cue:QuestFieldCue,captive?:Actor):void {
  const style=FIELD_STYLE[cue.kind];
  const target=cue.kind==='trail' ? w.zoneMap[cue.destination]?.map : undefined;
  const here=w.zone.map;
  const chartBearing=target && (target.x!==here.x || target.y!==here.y) ? angleTo(here,target) : undefined;
  const emit=(actor:Actor)=>{
    w.flashes.push({fx:worldMoment(fieldKey(cue)),pos:{...actor.pos},arrivalActorId:actor.id,recoveryCueTier:actor.tier,
      radius:cue.kind==='release'?actor.radius:style.radius, life:style.seconds,maxLife:style.seconds,
      color:cue.kind==='deed' ? cue.color : cue.kind==='handoff' ? RETURN_TOKENS[cue.device].color : FIELD_DEVICES[cue.device],chartBearing,
      facing:style.facing});
  };
  if(cue.kind==='release'){if(captive)emit(captive);return;}
  for(const seat of w.seats)emit(seat.actor);
}
