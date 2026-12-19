import type { Seat } from './world';

/** Presentation data only. A network guest must never acquire a second
 * simulated body or make decisions about when a possession ends. */
export interface BorrowedHud {
  kind:'possess'|'shift';
  name:string;
  defId?:string;
  since?:number;
  until?:number;
  poise?:number;
  insight?:number;
  endurance?:number;
  exposed?:{life:number;max:number;initial:number;loss:number};
}
export function borrowedHud(seat:Seat):BorrowedHud|undefined {
  const hero=seat.home,body=seat.actor,ride=body.possession;
  if(!hero||!ride)return seat.borrowedHud;
  return {kind:ride.kind,name:body.name,defId:body.defId,since:ride.embodiedAt,until:ride.until,
    poise:body.maxPoise()||undefined,insight:body.maxInsight()||undefined,endurance:body.maxEndurance()||undefined,
    exposed:ride.huskMode==='stands'?{life:hero.life,max:hero.maxLife(),initial:ride.huskLifeAt,loss:ride.huskLostFrac}:undefined};
}
