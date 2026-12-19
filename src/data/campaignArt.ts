/** Field standards use a faction's device and the local garrison's equipment independently. */
export const CRESTS=['pike','hook','fang','antler','facet','leaf','relic','horn','chalice'] as const;
export type CampaignCrest=typeof CRESTS[number];
/** The same devices identify a faction's field standards and its grudges. */
export const FACTION_HERALDRY: Record<string, CampaignCrest> = {
  crusade:'pike', goblin:'hook', gnoll:'fang', wild:'antler', elemental:'facet',
  sylvan:'leaf', undead:'relic', beastkin:'horn', nightkin:'chalice',
};
export const CAMPAIGN_WORKS=['picket','tent','wall','city'] as const;
export type CampaignWorks=typeof CAMPAIGN_WORKS[number];
export type CampaignBeat=CampaignWorks|'cut'|'lower'|`to_${CampaignWorks}`;
export const CAMPAIGN_TIME:Record<CampaignBeat,number>={picket:2.15,tent:2.35,wall:2.45,city:2.45,cut:2.25,lower:2.45,to_picket:2.05,to_tent:2.05,to_wall:2.05,to_city:2.05};
export const campaignKey=(crest:CampaignCrest,beat:CampaignBeat)=>`campaign_${crest}_${beat}` as const;
export const campaignGroup=(zone:string,faction:string)=>'campaign-works:'+zone+':'+faction;
export interface CampaignArt {kind:'campaignStandard';crest:CampaignCrest;beat:CampaignBeat;raised:true}
export const CAMPAIGN_MOMENTS=Object.fromEntries(CRESTS.flatMap(crest=>
  (Object.keys(CAMPAIGN_TIME) as CampaignBeat[]).map(beat=>[campaignKey(crest,beat),{kind:'campaignStandard',crest,beat,raised:true}])
)) as Record<ReturnType<typeof campaignKey>,CampaignArt>;
