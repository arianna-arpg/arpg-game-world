import {CRESTS, type CampaignCrest} from './campaignArt';

export const FRONT_TIME = {discover:2.30, reach:2.10, overrun:2.45, free:2.30, throne:2.45, gutter:2.25, gate:2.40, broken:2.45} as const;
export type FrontBeat = keyof typeof FRONT_TIME;
/** Simultaneous events for one campaign share a witness slot. Local news wins ties. */
export const FRONT_PRIORITY:Record<FrontBeat,number>={broken:9,gate:8,throne:7,gutter:7,discover:6,overrun:4,free:3,reach:1};
export const frontKey=(crest:CampaignCrest,beat:FrontBeat)=>`warfront_${crest}_${beat}` as const;
export interface FrontArt {kind:'campaignFront'; crest:CampaignCrest; beat:FrontBeat; raised:true; witnessGap?:number}
export const REGALIA_TIME={crown:2.35,horn:2.35,tribute:2.45} as const;
/** Material and cut of one side of the faction's ceremonial circlet. */
export const REGALIA_CUTS:Record<CampaignCrest,{metal:string;stone:string;profile:readonly (readonly [number,number])[]}> = {
  pike:{metal:'#e9ca85',stone:'#ffc55c',profile:[[4,0],[5,-6],[8,-4],[11,-11],[11,-5],[14,-7],[12,-1]]},
  hook:{metal:'#bd9b64',stone:'#b6d878',profile:[[4,0],[7,-5],[6,-9],[10,-8],[12,-5],[10,-2],[14,-4],[13,0]]},
  fang:{metal:'#decea6',stone:'#e68a50',profile:[[4,0],[7,-9],[8,-5],[8,-2],[13,-10],[12,-4],[11,0]]},
  antler:{metal:'#ab8a61',stone:'#94cda3',profile:[[4,0],[8,-5],[7,-10],[9,-8],[10,-6],[13,-10],[13,-14],[15,-12],[14,-8],[10,-3],[9,0]]},
  facet:{metal:'#b6dbed',stone:'#9fcfff',profile:[[4,0],[5,-8],[8,-12],[10,-8],[9,-5],[13,-9],[15,-6],[12,-1]]},
  leaf:{metal:'#abbd82',stone:'#a6dca9',profile:[[4,0],[5,-6],[8,-9],[10,-11],[9,-5],[7,-3],[12,-6],[15,-7],[13,-3],[9,0]]},
  relic:{metal:'#cfc7b4',stone:'#c3a4d4',profile:[[4,0],[5,-6],[4,-8],[5,-10],[7,-10],[9,-8],[8,-6],[9,-3],[12,-6],[14,-6],[14,-3],[11,0]]},
  horn:{metal:'#d7b789',stone:'#dca05b',profile:[[4,0],[8,-2],[11,-6],[10,-9],[7,-8],[8,-11],[11,-12],[14,-9],[14,-5],[11,-1],[8,1]]},
  chalice:{metal:'#c4b2bd',stone:'#de748d',profile:[[4,0],[5,-4],[4,-7],[7,-10],[8,-6],[10,-3],[13,-7],[14,-12],[16,-8],[14,-2],[11,0]]}
};
export const MAX_TRIBUTE_MARKS=14;
export interface TributeMark {x:number;y:number;kind:'skill'|'support'|'memory'}
export type RegaliaBeat=keyof typeof REGALIA_TIME;
export const regaliaKey=(crest:CampaignCrest,beat:RegaliaBeat)=>`sanctum_${crest}_${beat}` as const;
export interface RegaliaArt {kind:'sanctumRegalia';crest:CampaignCrest;beat:RegaliaBeat;raised:true;worn?:true;upright?:true;witnessGap?:number}
export const REGALIA_MOMENTS=Object.fromEntries(CRESTS.flatMap(crest=>
  (Object.keys(REGALIA_TIME) as RegaliaBeat[]).map(beat=>[regaliaKey(crest,beat),{
    kind:'sanctumRegalia',crest,beat,raised:true,
    ...(beat==='crown'?{worn:true,upright:true}:beat==='horn'?{witnessGap:22}:{})
  }])
)) as Record<ReturnType<typeof regaliaKey>,RegaliaArt>;
export interface FrontDevice {crest:CampaignCrest; color:string}
export interface FrontNews extends FrontDevice {campaignId:string; beat:FrontBeat; zoneId?:string; rival?:FrontDevice}
export const FRONT_MOMENTS=Object.fromEntries(CRESTS.flatMap(crest=>
  (Object.keys(FRONT_TIME) as FrontBeat[]).map(beat=>[frontKey(crest,beat),{kind:'campaignFront',crest,beat,raised:true,witnessGap:17}])
)) as Record<ReturnType<typeof frontKey>,FrontArt>;
