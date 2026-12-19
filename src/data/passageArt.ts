import type { CosmeticLoadout } from '../engine/cosmetics';

/** The map-wide refusal color is independent of the selected waypoint's artwork. */
export const WAYPOINT_REFUSAL_INK={fill:'#bf3949',rim:'#ff9c8d'} as const;

export const PASSAGE_STYLES = {
  fallen: { hint: "Cannot open a portal now.", color: '#c79c99', seconds: 1.5 },
  waiting: { hint:"The passage is not ready to open.", color:"#86b9d8", seconds:1.45 },
  occupied: { hint: "Finish the current action first.", color: '#d4ba8b', seconds: 1.55 },
  home: { hint: "Use your return portal to leave town.", color: '#8cccd3', seconds: 1.7 },
  sealed: { hint: "Town portals are sealed here.", color: '#ada5c8', seconds: 1.8 },
  unmoored: { hint: "No safe portal destination is configured.", color: '#d6bf89', seconds: 1.8 },
  severed: { hint: "This passage has no stable return route.", color: '#bdd2cd', seconds: 1.8 },
  high: { hint: "no road bends that high — the realm must be crossed", color: '#9fc0e8', seconds: 1.9 },
  unmade: { hint: "too close to the seat of the Unmade to attune a path", color: '#d77680', seconds: 1.9 },
  hunted: { hint: "cannot waypoint while hunted", color: '#d99078', seconds: 1.8 },
  opened: { hint: "Town Portal", color: '#83cfff', seconds: 1.05 },
  frayed: { hint: "The old return passage has faded.", color: '#86c8e3', seconds: 1.4 },
  banked: { hint: "You bank the campfire — the wilds stir anew.", color: '#ffb84a', seconds: 1.9 },
} as const;
export type PassageForm = keyof typeof PASSAGE_STYLES;
export type PortalBlock = 'fallen'|'occupied'|'home'|'sealed'|'unmoored'|'severed'|'waiting';
export interface PortalRefusalStamp { form:PortalBlock; at:number }
export type WaypointBlock = 'high'|'unmade'|'hunted';
export type PassageArt = { kind:'passage'; form:PassageForm; raised:true };
export type PortalTrace = { kit:CosmeticLoadout; clock:number };
export const passageKey=(form:PassageForm)=>`passage_${form}` as const;
export const PASSAGE_MOMENTS = Object.fromEntries<PassageArt>((Object.keys(PASSAGE_STYLES) as PassageForm[]).map(form=>
  [passageKey(form),{kind:'passage',form,raised:true}])) as Record<ReturnType<typeof passageKey>,PassageArt>;
