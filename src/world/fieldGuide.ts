import type { CourtFinish } from '../data/puzzleFinish';
import type { SpawnerFinish } from '../data/populationFinish';
import type { GatherMark } from '../data/contractArt';

/** Public facts only. No puzzle solution, route guessing, or actor references. */
export type FieldGuide =
  | {kind:'board'; phase:'introduction'}
  | {kind:'gather'; phase:'collecting'; art:GatherMark; tint:string; claimed:number; need:number}
  | {kind:'court'; phase:'unsolved'; art?:CourtFinish; status:string}
  | {kind:'writ'; phase:'posted'|'local'; actorId:number; remaining:number}
  | {kind:'straggler'; phase:'clear'; actorId:number; remaining:number}
  | {kind:'nest'; phase:'spawning'; actorId:number; art?:SpawnerFinish; remaining:number};

export function fieldGuideHint(m:FieldGuide,label?:string):string {
  switch(m.kind){
    case 'board':return label??'Bounty Board';
    case 'gather':{
      const resource=m.art==='gather'?'Harvest':m.art[0].toUpperCase()+m.art.slice(1);
      return resource+' · '+m.claimed+' / '+m.need+' gathered';
    }
    case 'court':return !label||m.status.toLowerCase().includes(label.toLowerCase())?m.status||label||'Puzzle':
      m.status?label+' · '+m.status:label;
    case 'writ':return (label??'Mark')+(m.phase==='posted'?' · Board writ':' · Bounty')+' · '+m.remaining+' left';
    case 'straggler':return (label??'Enemy')+' · '+m.remaining+' left';
    case 'nest':return (label??'Spawner')+' · '+m.remaining+' left';
  }
}
