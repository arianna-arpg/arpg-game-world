import type { World } from '../engine/world';
import type { ActiveEncounter } from '../engine/encounter';
import { courtLord } from '../packages/courts';
import { extractionLookFor } from '../data/extraction';
import type { EncounterClockView } from './vis/encounterClock';

const fraction=(value:number,total:number)=>total>0?Math.max(0,Math.min(1,value/total)):0;

/** A snapshot of the owning mechanic. Neither localized prose nor the
 *  encounter id determines how a clock behaves. */
export function encounterClockView(w:Pick<World,'time'|'zone'|'actorById'>,e:ActiveEncounter):EncounterClockView {
  const {def,scale,bo,ex,veil}=e;
  const collapsing=e.phase==='collapsing';
  const grace=bo?.stage==='grace';
  const lord=e.lordId?courtLord(e.lordId):undefined;
  const seam=def.extract?extractionLookFor(w.zone.biome):undefined;
  const body=ex?w.actorById(ex.nodeId):undefined;
  const folk=bo?.folkIds;
  let alive=0;
  if(folk)for(const id of folk){
    const a=w.actorById(id);
    if(a&&!a.dead)alive++;
  }
  // Once the assault ends, e.timer stays at zero. The remaining raiders
  // disperse on a separate deadline. A closing veil measures space instead.
  const seconds=grace?Math.max(0,bo.graceUntil-w.time):Math.max(0,e.timer);
  const duration=grace?def.borough?.assault.graceSec??0:e.maxTimer;
  const fill=collapsing?fraction(e.radius,veil?.collapseFrom??0):fraction(seconds,duration);
  const canFeed=!bo&&!ex&&def.timePerKill>0&&scale.maxBonusTime>0&&!collapsing;
  const reserve=canFeed?Math.max(0,scale.maxBonusTime-e.bonusUsed):0;
  const door=lord&&def.court?.door;
  return {
    title:scale.label, detail:lord?.short??seam?.title,
    kind:bo?'borough':ex?'seam':def.echoParty?'mirror':def.veil?'veil':'field',
    phase:collapsing?'collapse':bo?.stage??'open',
    rank:Math.max(1,1+def.scales.findIndex(s=>s.id===scale.id)),
    tint:lord?.color??seam?.accent??def.trigger.color,
    court:lord?.arrivalArt, material:seam?.material??'crystal',
    life:body?fraction(body.life,body.maxLife()):undefined,
    total:folk?.length??0,alive,
    door:door?fraction(veil?.peakRadius??0,scale.maxRadius*door.atUncoverFrac):undefined,
    secured:!!door&&!!veil?.deepened,
    fill,seconds,canFeed,spent:e.bonusUsed,reserve,
    ceiling:reserve>0?fraction(seconds+reserve,duration):fill,
  };
}
