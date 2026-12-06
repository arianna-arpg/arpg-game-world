// ---------------------------------------------------------------------------
// WALL EYES — the watching shell (RegionVisualSpec.eyes): eyes grown INTO the
// wall mass itself. Two halves, one geometry:
//   • the ground baker lays the SOCKETS (rim, sclera, lid crease — static,
//     chunk-baked, in the wall's own ramp: ground.ts bakeWallEyes);
//   • this pass gives the sockets their PUPILS, live — every iris drearily
//     SEEKING the hero (the ocularKnot lag idiom: aim wobbles around the
//     true bearing), blinking on its own clock.
// Parity by construction: both halves call wallEyeSockets() with the same
// grid indices, so a pupil never drifts off its white. Seeded on grid
// coordinates ONLY (never a baker seed) for exactly that reason.
//
// Cost: one regionAt lookup per visible cell (a view is ~1.5k cells), then
// work only on the sparse eye-flagged patches the generator laid.
// ---------------------------------------------------------------------------

import type { World } from '../../engine/world';
import { cellWalkRectDirtySince, isCellWalkField, type CellWalkField } from '../../world/tiledWalk';
import { regionKind } from '../../world/regions';
import { withAlpha } from './color';
import { VIS_CFG } from './visConfig';

const hash01 = (a: number, b: number): number => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
};

export interface WallEyeSocket { x: number; y: number; r: number }

/** The sockets one wall cell grows (0–2; many cells stay blind so a patch
 *  reads as flesh that HAPPENS to have opened, not wallpaper). World-space
 *  centers from grid indices — bake and live pass agree byte-for-byte. */
export function wallEyeSockets(gx: number, gy: number, cell: number): WallEyeSocket[] {
  const out: WallEyeSocket[] = [];
  const gate = hash01(gx, gy * 31 + 7);
  if (gate < 0.45) return out;
  const n = gate > 0.86 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    out.push({
      x: (gx + 0.22 + 0.56 * hash01(gx * 3 + i, gy)) * cell,
      y: (gy + 0.22 + 0.56 * hash01(gx, gy * 5 + i + 3)) * cell,
      r: cell * (0.13 + 0.11 * hash01(gx + i * 7, gy + 11)),
    });
  }
  return out;
}

interface CachedWallEye { gx: number; gy: number; x: number; y: number; r: number }
interface EyeChunk { v: number; sockets: CachedWallEye[] }
const EYE_CHUNK_CELLS = 16;

function eyeChunkKey(cx: number, cy: number): number {
  return (cx + 4096) * 8192 + (cy + 4096);
}

export class WallEyes {
  private chunks = new WeakMap<CellWalkField, Map<number, EyeChunk>>();

  private getChunk(walk: CellWalkField, cx: number, cy: number): readonly CachedWallEye[] {
    let byWalk = this.chunks.get(walk);
    if (!byWalk) { byWalk = new Map(); this.chunks.set(walk, byWalk); }
    const ck = eyeChunkKey(cx, cy);
    const cell = walk.cell;
    const span = EYE_CHUNK_CELLS * cell;
    const cur = byWalk.get(ck);
    if (cur) {
      if (cur.v === walk.version) return cur.sockets;
      if (!cellWalkRectDirtySince(walk, cur.v, cx * span, cy * span, (cx + 1) * span, (cy + 1) * span)) {
        cur.v = walk.version;
        return cur.sockets;
      }
    }
    const gx0 = walk.cols !== undefined ? Math.max(0, cx * EYE_CHUNK_CELLS) : cx * EYE_CHUNK_CELLS;
    const gy0 = walk.rows !== undefined ? Math.max(0, cy * EYE_CHUNK_CELLS) : cy * EYE_CHUNK_CELLS;
    const gx1 = walk.cols !== undefined ? Math.min(walk.cols - 1, (cx + 1) * EYE_CHUNK_CELLS - 1) : (cx + 1) * EYE_CHUNK_CELLS - 1;
    const gy1 = walk.rows !== undefined ? Math.min(walk.rows - 1, (cy + 1) * EYE_CHUNK_CELLS - 1) : (cy + 1) * EYE_CHUNK_CELLS - 1;
    const sockets: CachedWallEye[] = [];
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const vis = regionKind(walk.regionAt(gx * cell + 1, gy * cell + 1))?.visual;
        if (!vis?.eyes) continue;
        for (const s of wallEyeSockets(gx, gy, cell)) {
          sockets.push({ gx, gy, x: s.x, y: s.y, r: s.r });
        }
      }
    }
    byWalk.set(ck, { v: walk.version, sockets });
    while (byWalk.size > 128) byWalk.delete(byWalk.keys().next().value!);
    return sockets;
  }

  /** Draw under the caller's world-space camera transform, over the baked
   *  floor/walls, under doodads and actors. */
  draw(ctx: CanvasRenderingContext2D, world: World, camX: number, camY: number, vw: number, vh: number): void {
    const C = VIS_CFG.wallEyes;
    const walk = world.walk;
    if (!isCellWalkField(walk)) return;
    const hero = world.player;
    const t = world.time;
    const cell = walk.cell;
    const x0 = walk.cols !== undefined ? Math.max(0, Math.floor(camX / cell)) : Math.floor(camX / cell);
    const y0 = walk.rows !== undefined ? Math.max(0, Math.floor(camY / cell)) : Math.floor(camY / cell);
    const x1 = walk.cols !== undefined ? Math.min(walk.cols - 1, Math.floor((camX + vw) / cell)) : Math.floor((camX + vw) / cell);
    const y1 = walk.rows !== undefined ? Math.min(walk.rows - 1, Math.floor((camY + vh) / cell)) : Math.floor((camY + vh) / cell);
    if (x1 < x0 || y1 < y0) return;
    const cx0 = Math.floor(x0 / EYE_CHUNK_CELLS), cx1 = Math.floor(x1 / EYE_CHUNK_CELLS);
    const cy0 = Math.floor(y0 / EYE_CHUNK_CELLS), cy1 = Math.floor(y1 / EYE_CHUNK_CELLS);
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const sockets = this.getChunk(walk, cx, cy);
        for (let i = 0; i < sockets.length; i++) {
          const s = sockets[i];
          if (s.gx < x0 || s.gx > x1 || s.gy < y0 || s.gy > y1) continue;
          // Dreary pursuit: the pupil meanders around the hero's true bearing.
          const la = Math.atan2(hero.pos.y - s.y, hero.pos.x - s.x);
          const aim = la + Math.sin(t * 0.3 + s.gx * 1.7 + s.gy * 2.3) * 0.24;
          const blinkCyc = (t * C.blinkRate + hash01(s.gx * 5, s.gy * 3)) % 1;
          const lid = blinkCyc > 0.9 ? Math.sin(((blinkCyc - 0.9) / 0.1) * Math.PI) : 0;
          if (lid > 0.85) continue; // the crease is baked; a full blink just empties it
          const px = s.x + Math.cos(aim) * s.r * 0.3;
          const py = s.y + Math.sin(aim) * s.r * 0.3;
          ctx.fillStyle = withAlpha(C.iris, C.alpha * (1 - lid));
          ctx.beginPath();
          ctx.arc(px, py, s.r * 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = withAlpha(C.pupil, C.alpha * (1 - lid));
          ctx.beginPath();
          ctx.arc(px, py, s.r * 0.24, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}
