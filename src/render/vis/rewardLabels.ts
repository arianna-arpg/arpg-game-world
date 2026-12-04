import type { Vec2 } from '../../core/math';
import { combatRectsOverlap, type CombatRect } from './combatFocus';
import { VIS_CFG } from './visConfig';

interface RewardLabelTuning { readonly enabled: boolean; readonly gap: number;
  readonly step: number; readonly rings: number; readonly maxLabels: number }

const RING_DIRS = [[0, -1], [-1, 0], [1, 0], [-1, -1], [1, -1]] as const;

/** Client-only, bounded packing for persistent ground names. Exhausted names
 * wait on their still-visible glyph, rather than cover bodies or other names.
 * Native UID keys survive snapshot replacement; stale keys retire each frame. */
export class RewardLabelLayout {
  constructor(private tuning: () => RewardLabelTuning = () => VIS_CFG.drops.rewardLabels) {}
  private offsets = new Map<number | object, Vec2>();
  private occupied: CombatRect[] = [];
  private bounds: CombatRect = { x: 0, y: 0, w: 0, h: 0 };
  readonly footprints: CombatRect[] = [];
  clear(): void {
    if (this.offsets.size) this.offsets.clear();
    this.occupied.length = 0;
    this.footprints.length = 0;
  }
  begin(ids: readonly (number | object)[], obstacles: CombatRect[], bounds: CombatRect): void {
    if (!ids.length) {
      this.clear();
      this.bounds = bounds;
      return;
    }
    const live = new Set(ids);
    for (const id of this.offsets.keys()) if (!live.has(id)) this.offsets.delete(id);
    this.occupied = obstacles.slice(); this.bounds = bounds; this.footprints.length = 0;
  }
  place(id: number | object, anchor: Vec2, width: number, height: number,
    allowed: (rect: CombatRect) => boolean = () => true): CombatRect | null {
    const c = this.tuning(), b = this.bounds;
    if (![anchor.x, anchor.y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return null;
    const rect = (x: number, y: number): CombatRect => ({ x: x - width / 2, y, w: width, h: height });
    const clear = (r: CombatRect): boolean => {
      if (r.x < b.x || r.y < b.y || r.x + r.w > b.x + b.w || r.y + r.h > b.y + b.h || !allowed(r)) return false;
      const padded: CombatRect = { x: r.x - c.gap, y: r.y - c.gap, w: r.w + c.gap * 2, h: r.h + c.gap * 2 };
      for (let i = 0; i < this.occupied.length; i++) {
        if (combatRectsOverlap(padded, this.occupied[i])) return false;
      }
      return true;
    };
    if (!c.enabled) {
      const r = rect(anchor.x, anchor.y); if (!allowed(r)) return null;
      this.footprints.push(r); return r;
    }
    if (this.footprints.length >= c.maxLabels) return null;
    const prior = this.offsets.get(id);
    let chosen = prior ? rect(anchor.x + prior.x, anchor.y + prior.y) : rect(anchor.x, anchor.y);
    if (!clear(chosen)) {
      let found = false;
      if (prior) {
        const atAnchor = rect(anchor.x, anchor.y);
        if (clear(atAnchor)) { chosen = atAnchor; found = true; }
      }
      for (let ring = 1; ring <= c.rings && !found; ring++) {
        const d = ring * c.step;
        for (let i = 0; i < RING_DIRS.length; i++) {
          const dir = RING_DIRS[i];
          const r = rect(anchor.x + dir[0] * d, anchor.y + dir[1] * d);
          if (clear(r)) { chosen = r; found = true; break; }
        }
      }
      if (!found) return null;
    }
    this.offsets.set(id, { x: chosen.x + width / 2 - anchor.x, y: chosen.y - anchor.y });
    this.occupied.push(chosen); this.footprints.push(chosen); return chosen;
  }
}
