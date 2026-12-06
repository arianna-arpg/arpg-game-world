import { PROJECTILE_ART_FIELDS, PROJECTILE_ART_FLIGHTS } from './projectileArtVisuals';
import { SKILL_BEAMS, SKILL_FIELDS, SKILL_FLIGHTS, type SkillFieldProfile, type SkillFlightProfile } from './skillFlightVisuals';
import { SKILL_BURSTS } from './skillVisuals';
import { SKILL_MOVEMENTS } from './skillMovementVisuals';
import { SKILL_PRESENCES } from './skillPresenceVisuals';
import { SKILL_SELFS } from './skillSelfVisuals';
import { SKILL_STRIKES } from './skillStrikeVisuals';
import { SKILL_TARGETS } from './skillTargetVisuals';

/** Area placements can carry any delivery as their payload, including boss
 * scripts, target deposits and support conversions. Compose the source material
 * once; native fields and explicitly authored components keep their full recipe. */
const fields: Record<string, SkillFieldProfile> = Object.create(null);
const wakeLayout: Record<SkillFlightProfile['wake'], SkillFieldProfile['layout']> = {
  links: 'lattice', helix: 'spiral', ribbon: 'spiral', rings: 'rings', quills: 'spokes',
  fork: 'scatter', saw: 'scatter', beads: 'scatter', vapor: 'scatter',
};
for (const [id, p] of Object.entries(SKILL_BURSTS))
  fields[id] = { motif: p.motif, layout: p.rings ? 'rings' : 'spokes', rings: p.rings, motion: p.motion, count: p.count, echo: p.echo };
for (const [id, p] of Object.entries({ ...SKILL_FLIGHTS, ...PROJECTILE_ART_FLIGHTS }))
  fields[id] = { imprint: 'flight', motif: p.head,
    layout: wakeLayout[p.wake],
    motion: p.motion === 'tumble' ? 'orbit' : p.motion === 'weave' || p.wake === 'vapor' ? 'rise' : 'breathe',
    count: p.count + 3, echo: p.echo };
for (const [id, p] of Object.entries(SKILL_MOVEMENTS))
  fields[id] = { imprint: 'movement', motif: p.motif, layout: p.motion === 'coil' ? 'spiral' : 'spokes', motion: 'out', count: p.count + 2 };
for (const [id, p] of Object.entries(SKILL_STRIKES))
  fields[id] = { imprint: 'strike', motif: p.motif, layout: 'spokes', motion: p.motion === 'in' ? 'in' : 'out', count: p.count, echo: p.echo };
for (const [id, p] of Object.entries(SKILL_SELFS))
  fields[id] = { imprint: 'self', motif: p.motif, layout: p.motion === 'twist' ? 'spiral' : 'spokes', motion: 'out', count: p.count };
for (const [id, p] of Object.entries(SKILL_TARGETS))
  fields[id] = { imprint: 'target', motif: p.motif, layout: 'scatter', motion: 'rise', count: p.count, echo: p.echo };
for (const [id, p] of Object.entries(SKILL_PRESENCES))
  fields[id] = { imprint: 'presence', motif: p.motif, layout: p.motion === 'coil' ? 'spiral' : 'scatter',
    motion: p.motion === 'rise' ? 'rise' : 'out', count: p.count };
const beamFields = {
  lance: { motif: 'rays', layout: 'spokes', motion: 'out', count: 5 },
  braid: { motif: 'souls', layout: 'spiral', motion: 'in', count: 5 },
  eye: { motif: 'runes', layout: 'rings', motion: 'breathe', count: 4 },
  fault: { motif: 'cracks', layout: 'roots', motion: 'out', count: 6 },
  prism: { motif: 'rays', layout: 'lattice', motion: 'rise', count: 7 },
  heliostat: { motif: 'rays', layout: 'spokes', motion: 'out', count: 6, echo: 'facets' },
  zenith: { motif: 'rays', layout: 'rings', motion: 'orbit', count: 5 },
  amber: { motif: 'ice', layout: 'lattice', motion: 'breathe', count: 5 },
  cataclysm: { motif: 'sparks', layout: 'spiral', motion: 'orbit', count: 6 },
  prominence: { motif: 'flame', layout: 'spokes', motion: 'out', count: 5 },
  archimedes: { motif: 'rays', layout: 'rings', motion: 'out', count: 7, echo: 'flame' },
  scales: { motif: 'shields', layout: 'scatter', motion: 'in', count: 6 },
} satisfies Record<typeof SKILL_BEAMS[keyof typeof SKILL_BEAMS], SkillFieldProfile>;
for (const [id, form] of Object.entries(SKILL_BEAMS)) fields[id] = beamFields[form];
Object.assign(fields, SKILL_FIELDS, PROJECTILE_ART_FIELDS);
fields.iron_terrella = { motif: 'sparks', layout: 'rings', motion: 'orbit', count: 7, echo: 'shields' };
fields.armillary_escapement = { motif: 'rays', layout: 'rings', motion: 'orbit', count: 7, echo: 'runes' };
fields.rootstock_bulb = { motif: 'petals', layout: 'roots', motion: 'breathe', count: 7, echo: 'spores' };
fields.espalier_briar = { motif: 'flame', layout: 'lattice', motion: 'out', count: 7, echo: 'petals' };
fields.nectar_censer = { motif: 'petals', layout: 'rings', motion: 'breathe', count: 7, echo: 'ice' };
fields.vortex_palm = { motif: 'arcs', layout: 'spiral', motion: 'in', count: 3, echo: 'sparks' };
fields.sovereign_discharge = { motif: 'cracks', layout: 'spokes', motion: 'out', count: 4, echo: 'arcs' };
fields.horologium_of_the_last_meridian = { motif: 'rays', layout: 'rings', motion: 'orbit', count: 8, echo: 'chimes' };
fields.world_tree_overbloom = { motif: 'petals', layout: 'roots', motion: 'breathe', count: 8, echo: 'ice' };
fields.archimedes_burning_heavens = { motif: 'flame', layout: 'spokes', motion: 'out', count: 8, echo: 'rays' };
fields.theatre_of_the_red_strings = { motif: 'blades', layout: 'spiral', motion: 'orbit', count: 8, echo: 'blood' };

export const SKILL_AREA_PROFILES: Readonly<Record<string, SkillFieldProfile>> = fields;
export function fieldProfile(id: string): SkillFieldProfile | undefined { return fields[id]; }
export function skillFieldImpactVoice(id: string): string | undefined {
  return fields[id] && 'skillFieldImpact:' + id;
}
