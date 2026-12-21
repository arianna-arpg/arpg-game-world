import type { World } from './world';
import type { Doodad } from './levelgen';
import { bindMovementTether } from './movementTether';
import { houndReach } from '../data/steadingPlan';

// Called once inside the population memory window. Only fixtures surviving
// terrain rejection, clearways and final cleanup can claim a resident.
export function populateSteadings(world: Pick<World, 'doodads' | 'actors' | 'createMonster' | 'clampPos' | 'nextSquadId'>, level: number): void {
  const sites = new Map<string, Doodad[]>();
  for (const d of world.doodads) {
    if (!d.yardOrigin || d.gone) continue;
    const key = [d.yardOrigin.x, d.yardOrigin.y, d.tier ?? 0].join('/');
    if (!sites.has(key)) sites.set(key, []);
    sites.get(key)!.push(d);
  }
  for (const site of sites.values()) {
    const home = site[0].yardOrigin!, tier = site[0].tier ?? 0;
    const dens = site.filter(d => d.kind === 'whelping_den');
    const huts = site.filter(d => d.kind === 'kennel_hut');
    if (!dens.length && !huts.length) continue;
    const squad = world.nextSquadId();
    function seat(id: string, x: number, y: number, leader: boolean, stake?: Doodad) {
      const m = world.createMonster(id, Math.max(level, 1), 'enemy');
      m.tier = tier;
      for (let i = 0; i < 13; i++) {
        const radius = !i ? 0 : i < 7 ? 17 : 32;
        const target = { x: x + radius * Math.cos(i * 2.4), y: y + radius * Math.sin(i * 2.4) };
        const p = world.clampPos(target, m.radius, undefined, { tier });
        if (Math.hypot(p.x - target.x, p.y - target.y) > 5) continue;
        if (world.actors.some(a => !a.dead && (a.tier ?? 0) === tier && Math.hypot(p.x - a.pos.x, p.y - a.pos.y) < a.radius + m.radius + 3)) continue;
        if (stake && Math.hypot(p.x - stake.pos.x, p.y - stake.pos.y) > houndReach - m.radius) continue;
        m.pos = p;
        m.squadId = squad;
        m.squadLeader = leader;
        m.aiAnchor = { ...p };
        if (leader) {
          m.aiPost = { ...p };
          m.postSpec = {};
        }
        if (stake) {
          m.faction = 'freehold';
          bindMovementTether(m, { style: 'chain', length: houndReach, width: 1.55,
            anchorSize: 3, color: '#bba17b', rest: 0.43, returnSpeed: 208 }, stake.pos);
        }
        world.actors.push(m);
        return true;
      }
      return false;
    }
    if (dens.length) {
      if (!seat('den_matron', home.x, home.y, true)) continue;
      for (const d of dens) seat('den_whelp', home.x * .43 + d.pos.x * .57, home.y * .43 + d.pos.y * .57, false);
    } else {
      const hut = huts[0];
      // Huts are solid. Post the keeper in the doorway on its walkable side.
      if (!seat('croft_warden', hut.pos.x, hut.pos.y + hut.radius + 16, true)) continue;
      for (const d of site) if (d.kind === 'tether_post')
        seat('shepherds_hound', d.pos.x + (d.pos.x < home.x ? 28 : -28), d.pos.y + 14, false, d);
    }
  }
}
