// ---------------------------------------------------------------------------
// ACTOR SPATIAL GRID — the actor analogue of DiscIndex (spatial.ts): a
// frame-rebuilt uniform grid over the LIVE actor list, so radius queries
// (collision pairs, aura occupancy, zone victims, projectile proximity, heat
// bands, AI neighbor scans) read a few buckets instead of sweeping every
// actor. Rebuilds are O(actors) and run a few times per frame at world-fixed
// seams (see World.actorsNear) — cheap enough that correctness never has to
// lean on a stale index.
//
// DETERMINISM CONTRACT — the reason this file is careful:
//   1. Queries return a SUPERSET of the true radius set (cell coverage plus
//      the fattest body plus a staleness pad); the CALLER applies its exact
//      predicate, so results match what the full-list scan produced.
//   2. `near` returns candidates sorted by `gridSeq` — the actor's index in
//      the source array at build time — so consumers that roll rng or apply
//      float nudges per candidate iterate in EXACTLY the order the full
//      scan iterated (the balance baseline gates on those streams).
// ---------------------------------------------------------------------------

import type { Actor } from './actor';
import { actorHurtBoundR } from './combatAnatomy';

/** Tuning: cell trades bucket fan-out vs bucket length; slop covers actor
 *  motion between a grid rebuild and a query within the same frame segment
 *  (dash/knockback integration ≤ ~60px per frame at the dt clamp). */
export const ACTOR_GRID_CFG = {
  cell: 192,
  slop: 96,
};

const keyOf = (cx: number, cy: number): number => (((cx + 16384) & 0x7fff) << 15) | ((cy + 16384) & 0x7fff);
const byGridSeq = (a: Actor, b: Actor): number => a.gridSeq - b.gridSeq;

export class ActorGrid {
  private buckets = new Map<number, Actor[]>();
  private activeBuckets: Actor[][] = [];
  private builtX = new Float64Array(64);
  private builtY = new Float64Array(64);
  private builtCount = 0;
  private maxR = 0;

  /** Index the live members of `actors` by center cell, stamping each with
   *  its array index (`gridSeq`) for order-stable candidate sorts. */
  build(actors: readonly Actor[]): void {
    const cell = ACTOR_GRID_CFG.cell;
    for (let i = 0; i < this.activeBuckets.length; i++) {
      this.activeBuckets[i].length = 0;
    }
    this.activeBuckets.length = 0;
    if (this.buckets.size > 4096) this.buckets.clear();
    const len = actors.length;
    if (len > this.builtX.length) {
      let cap = this.builtX.length;
      while (cap < len) cap *= 2;
      this.builtX = new Float64Array(cap);
      this.builtY = new Float64Array(cap);
    }
    this.builtCount = len;
    const bx = this.builtX, by = this.builtY;
    let maxR = 0;
    for (let i = 0; i < len; i++) {
      const a = actors[i];
      a.gridSeq = i;
      bx[i] = a.pos.x;
      by[i] = a.pos.y;
      if (a.dead) continue;
      const br = actorHurtBoundR(a);
      if (br > maxR) maxR = br;
      const k = keyOf(Math.floor(a.pos.x / cell), Math.floor(a.pos.y / cell));
      let b = this.buckets.get(k);
      if (b !== undefined) {
        if (b.length === 0) this.activeBuckets.push(b);
        b.push(a);
      } else {
        b = [a];
        this.buckets.set(k, b);
        this.activeBuckets.push(b);
      }
    }
    this.maxR = maxR;
  }

  /** Fast out-of-tick staleness check for standalone probe/test callers that
   *  mutate `actor.pos` directly without running `World.update()`. */
  positionsDrifted(actors: readonly Actor[]): boolean {
    const len = actors.length;
    if (len !== this.builtCount) return true;
    const bx = this.builtX, by = this.builtY;
    for (let i = 0; i < len; i++) {
      const a = actors[i];
      if (!a.dead && (a.pos.x !== bx[i] || a.pos.y !== by[i])) return true;
    }
    return false;
  }

  /** Every live actor whose BODY could reach within `r` of (x, y) — a
   *  superset (padded by the fattest body + the staleness slop), written
   *  into `out` (cleared first) and sorted by build-time array order. The
   *  caller filters exactly; out is caller-owned scratch (non-reentrant). */
  near(x: number, y: number, r: number, out: Actor[]): Actor[] {
    out.length = 0;
    const cell = ACTOR_GRID_CFG.cell;
    const reach = r + this.maxR + ACTOR_GRID_CFG.slop;
    const x0 = Math.floor((x - reach) / cell), x1 = Math.floor((x + reach) / cell);
    const y0 = Math.floor((y - reach) / cell), y1 = Math.floor((y + reach) / cell);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const b = this.buckets.get(keyOf(cx, cy));
        if (b !== undefined && b.length > 0) {
          for (let i = 0; i < b.length; i++) out.push(b[i]);
        }
      }
    }
    // Order-stable: consumers iterate exactly as the full array scan did.
    // Fast inline insertion sort for small candidate counts avoids V8 sort overhead.
    const len = out.length;
    if (len <= 1) return out;
    if (len <= 28) {
      for (let i = 1; i < len; i++) {
        const cur = out[i];
        const seq = cur.gridSeq;
        let j = i - 1;
        while (j >= 0 && out[j].gridSeq > seq) {
          out[j + 1] = out[j];
          j--;
        }
        out[j + 1] = cur;
      }
      return out;
    }
    out.sort(byGridSeq);
    return out;
  }

  /** Symmetric pair-sweep variant of `near`: collects only live actors with
   *  `gridSeq > minSeq` in ascending `gridSeq` order, cutting candidate copy
   *  and insertion-sort work in half during `World.separateActors`. */
  nearAfter(x: number, y: number, r: number, minSeq: number, out: Actor[]): Actor[] {
    out.length = 0;
    const cell = ACTOR_GRID_CFG.cell;
    const reach = r + this.maxR + ACTOR_GRID_CFG.slop;
    const x0 = Math.floor((x - reach) / cell), x1 = Math.floor((x + reach) / cell);
    const y0 = Math.floor((y - reach) / cell), y1 = Math.floor((y + reach) / cell);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const b = this.buckets.get(keyOf(cx, cy));
        if (b !== undefined && b.length > 0) {
          for (let i = 0; i < b.length; i++) {
            const cand = b[i];
            if (cand.gridSeq > minSeq) out.push(cand);
          }
        }
      }
    }
    const len = out.length;
    if (len <= 1) return out;
    if (len <= 24) {
      for (let i = 1; i < len; i++) {
        const cur = out[i];
        const seq = cur.gridSeq;
        let j = i - 1;
        while (j >= 0 && out[j].gridSeq > seq) {
          out[j + 1] = out[j];
          j--;
        }
        out[j + 1] = cur;
      }
      return out;
    }
    out.sort(byGridSeq);
    return out;
  }
}
