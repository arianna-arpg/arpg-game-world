import type { DenReturn } from '../data/denReturn';
import type { LairFinish } from '../data/lairFinish';
import type { HuntSignature } from '../data/huntSigns';
import type { TollStand } from '../data/holdfastArt';

/** These facts are resolved only for active destinations. Tracks deliberately
 *  carry no beast identity until the hunt itself has revealed the quarry. */
export type Trailmark =
  | {kind:'borough'; phase:'dormant'|'muster'|'assault'|'grace'; title:string; alive:number; total:number; clock:number}
  | {kind:'tracks'; phase:'trail'; found:number; total:number}
  | {kind:'quarry'; phase:'standing'|'running'; sign?:HuntSignature; health:number}
  | {kind:'shaft'; phase:'lower'}
  | {kind:'den'; phase:'mouth'; art?:DenReturn}
  | {kind:'keepers'; phase:'pack'|'last'; art?:LairFinish; remaining:number}
  | {kind:'toll'; phase:'short'|'ready'|'hostile'; stand:TollStand};

export function trailmarkHint(m:Trailmark,label?:string):string {
  switch(m.kind){
    case 'borough': {
      const action={dormant:'Approach the settlement',muster:'Prepare the defense',assault:'Defend the folk',grace:'Drive off the raiders'}[m.phase];
      return m.title+' · '+action+(m.phase==='dormant'?'':' · '+m.alive+' / '+m.total+' alive');
    }
    case 'tracks':return 'Dwell to follow the tracks · '+m.found+' / '+m.total;
    case 'quarry':return (label??'Quarry')+(m.phase==='running'?' · Fleeing':'')+' · '+Math.ceil(100*m.health)+'% life';
    case 'shaft':return 'Dwell on the Delver’s platform to descend';
    case 'den':return 'Brave the lair';
    case 'keepers':return m.remaining===1?'One keeper left':m.remaining+' keepers left';
    case 'toll':return m.phase==='hostile'?'The wardens will no longer accept payment':(label??'Toll')+(m.phase==='short'?' · Short':' · Ready');
  }
}
