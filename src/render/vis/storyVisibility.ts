import type { Vec2 } from '../../core/math';
import type { World } from '../../engine/world';
import { linkSpanOf } from '../../engine/tiers';
import { regionKind } from '../../world/regions';

/** Bodies, loose objects and their light obey the same covered-floor rule.
 * Open cliffs remain visible; real stair/link cells expose both ends. */
export function storyPointVisible(
  world: Pick<World, 'zone' | 'player' | 'walk'> & Partial<Pick<World, 'tiersAt'>>, point: Vec2, tier = 0,
  stacks: readonly { rect: {x:number;y:number;w:number;h:number} }[] = [],
  viewerTier = world.player?.tier ?? 0,
): boolean {
  const pointTiers = world.tiersAt ? world.tiersAt(point) : world.zone?.tiers;
  const viewerTiers = world.player && world.tiersAt ? world.tiersAt(world.player.pos) : world.zone?.tiers;
  if (viewerTier > 0 && viewerTiers?.exposure === 'covered') {
    if (pointTiers?.exposure !== 'covered') return false;
    if (tier === viewerTier) return true;
    const region = regionKind(world.walk?.regionAt?.(point.x, point.y));
    if (!region?.tierLink) return false;
    const span = linkSpanOf(region);
    return span.includes(tier) && span.includes(viewerTier);
  }
  if (tier === viewerTier) {
    if (tier > 0 && pointTiers?.exposure === 'covered') return false;
    return true;
  }
  const covered = pointTiers?.exposure === 'covered' || stacks.some(({rect:r}) =>
    point.x > r.x && point.x < r.x+r.w && point.y > r.y && point.y < r.h+r.y);
  if (!covered) return true;
  const region = regionKind(world.walk?.regionAt?.(point.x,point.y));
  if (!region?.tierLink) return false;
  const span = linkSpanOf(region);
  return span.includes(tier) && span.includes(viewerTier);
}
