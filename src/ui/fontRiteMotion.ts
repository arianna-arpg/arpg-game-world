import type { FontRite } from '../engine/fontRite';
import { abilityEssenceOfTier } from '../data/essences';
import { SKILLS } from '../data/skills';
import { SUPPORTS } from '../data/supports';
import { SKILL_RARITIES } from '../engine/skills';
import { abilityArtworkImage, abilityArtworkUrl } from '../render/abilityArtwork';
import { paintRite, riteDuration } from '../render/vis/fontRiteArt';
import { PanelMotion } from './panelMotion';

/** Exact quantities stay on the station, including after the recipe
 * vanishes. The artwork bounds the number of moving components. */
export function riteDetails(cue: FontRite): string {
  if ('from' in cue)
    return cue.paid+' × '+abilityEssenceOfTier(cue.from).label+' → '+cue.gain+' × '+abilityEssenceOfTier(cue.to).label;
  const name = SKILLS[cue.skill]?.name ?? cue.skill;
  if (cue.kind === 'unmake')
    return name+' · '+cue.nodes.length+' refunded · '+cue.paid+' × '+abilityEssenceOfTier(cue.tier).label+' spent';
  const result = name+' · '+SKILL_RARITIES[cue.result].label+(cue.rank ? ' · rank '+cue.rank : '');
  const list = (ids: string[]) => ids.map(id => SUPPORTS[id]?.name ?? id).join(', ');
  return [cue.copies+' × '+SKILL_RARITIES[cue.source].label+' → '+result,
    cue.held.length && 'Kept · '+list(cue.held),
    cue.returned.length && 'Released · '+list(cue.returned)].filter(Boolean).join('\n');
}

export class FontRiteMotion extends PanelMotion {
  show(cue: FontRite, panel: HTMLElement, contact: DOMRect, valid: () => boolean): void {
    if ('skill' in cue) abilityArtworkImage(abilityArtworkUrl('skill',cue.skill));
    if ('returned' in cue) {
      for (const id of new Set([...cue.returned,...cue.held]))
        abilityArtworkImage(abilityArtworkUrl('support',id));
    }
    // The clicked recipe can move or disappear. Anchor to the point of
    // contact, inset far enough to keep the moving stones inside the panel.
    const point = new DOMRect(contact.x-38,contact.y,contact.width,contact.height);
    this.play('fontRiteMotion',panel,point,valid,riteDuration(cue),
      (c,ms,quiet)=>paintRite(c,cue,ms,quiet));
  }
}
