import { SKILL_FLIGHTS, type SkillFlightProfile, type SkillFieldProfile } from './skillFlightVisuals';
import type { StatusDef } from '../engine/status';

/** Optional component identities, separate from the base-skill visual census. */
export const PROJECTILE_ART_FLIGHTS: Readonly<Record<string, SkillFlightProfile>> = {
  writ_ice_shard: { ...SKILL_FLIGHTS.glacial_shard, wake: 'ribbon', echo: 'ice' },
  howdah_crossbolt: { ...SKILL_FLIGHTS.piercing_arrow, wake: 'ribbon', echo: 'sparks' },
  hooked_star_mote: { head: 'rays', wake: 'ribbon', motion: 'steady', count: 3, echo: 'sparks', body: 'star' },
  ember_satellite: { head: 'flame', wake: 'beads', motion: 'tumble', count: 2, body: 'orb', echo: 'rays' },
};
export function projectileFlightProfile(id: string): SkillFlightProfile | undefined {
  return Object.hasOwn(PROJECTILE_ART_FLIGHTS, id) ? PROJECTILE_ART_FLIGHTS[id]
    : Object.hasOwn(SKILL_FLIGHTS, id) ? SKILL_FLIGHTS[id] : undefined;
}
export const PROJECTILE_ART_FIELDS: Readonly<Record<string, SkillFieldProfile>> = {
  incandescent_pillar: { motif: 'flame', layout: 'rings', motion: 'rise', count: 7, echo: 'rays', column: true },
};
export const STATUS_APPEARANCES: Readonly<Record<string, NonNullable<StatusDef['bodyCue']>>> = {
  white_heat: { group: 'kindling', layer: 6.5, upright: true, parts: [
    { kind: 'flames', color: '#fff8ed', scale: 1.2, params: { n: 6 } },
    { kind: 'emberSparks', color: '#ccecff', scale: 0.9, params: { n: 5 } },
  ] },
};
