import type { Vec2 } from '../../core/math';
import { type CombatRect } from './combatFocus';
import { VIS_CFG } from './visConfig';

interface BodyEntry {
  key: object;
  posX: number;
  posY: number;
  radius: number;
  rx: number;
  ry: number;
  rw: number;
  rh: number;
  rx2: number;
  ry2: number;
  sx: number;
  sy: number;
  sx2: number;
  sy2: number;
}
interface OccRect { x: number; y: number; w: number; h: number; x2: number; y2: number }
interface Meter { key: object; rect: CombatRect; paint: (() => void)[] }
interface Memory { offsetX: number; offsetY: number; clearSince?: number }

const EMPTY_KEY: object = {};
const STEP_DIRS = [[0, -1], [-1, 0], [1, 0], [-1, -1], [1, -1]] as const;

const unionInto = (dst: CombatRect, b: CombatRect): void => {
  const x = dst.x < b.x ? dst.x : b.x;
  const y = dst.y < b.y ? dst.y : b.y;
  const r1 = dst.x + dst.w, r2 = b.x + b.w;
  const b1 = dst.y + dst.h, b2 = b.y + b.h;
  dst.x = x;
  dst.y = y;
  dst.w = (r1 > r2 ? r1 : r2) - x;
  dst.h = (b1 > b2 ? b1 : b2) - y;
};

/** Presentation only: a body's native meters move together, away from visible
 * bodies and each other. Hidden bodies never reserve space or push visible
 * meters. The caller retains the native visibility/paint rules. */
export class CombatMeterLayout {
  private bodyIndex = new Map<object, number>();
  private bodyList: BodyEntry[] = [];
  private bodyCount = 0;
  private maxBodyR = 0;
  private rows = new Map<object, Meter>();
  private rowPool: Meter[] = [];
  private rowPoolUsed = 0;
  private concealed = new Set<object>();
  private memory = new WeakMap<object, Memory>();
  private boundsOut: CombatRect[] = [];
  private boundsPool: CombatRect[] = [];
  private occupiedPool: OccRect[] = [];
  private footprintsPool: CombatRect[] = [];
  private nearBodiesScratch: BodyEntry[] = [];
  private nearOccScratch: OccRect[] = [];
  private time = 0;
  private relocate = false;
  readonly footprints: CombatRect[] = [];

  begin(time: number, relocate: boolean = VIS_CFG.combatFocus.meters.enabled): void {
    if (this.relocate !== relocate) this.memory = new WeakMap();
    this.relocate = relocate;
    this.time = time;
    for (let i = 0; i < this.bodyCount; i++) this.bodyList[i].key = EMPTY_KEY;
    this.bodyCount = 0;
    this.maxBodyR = 0;
    this.bodyIndex.clear();
    for (let i = 0; i < this.rowPoolUsed; i++) {
      this.rowPool[i].key = EMPTY_KEY;
      this.rowPool[i].paint.length = 0;
    }
    this.rowPoolUsed = 0;
    this.rows.clear();
    this.concealed.clear();
    this.footprints.length = 0;
  }

  private pushFootprint(x: number, y: number, w: number, h: number): void {
    const idx = this.footprints.length;
    let slot = this.footprintsPool[idx];
    if (!slot) {
      slot = { x, y, w, h };
      this.footprintsPool[idx] = slot;
    } else {
      slot.x = x; slot.y = y; slot.w = w; slot.h = h;
    }
    this.footprints.push(slot);
  }

  /** Caller supplies the same cover admission as the body's native labels. */
  conceal(key: object): void { this.concealed.add(key); }

  body(key: object, pos: Vec2, radius: number): void {
    const c = VIS_CFG.combatFocus.meters, r = radius * c.bodyScale + c.bodyPad;
    if (r > this.maxBodyR) this.maxBodyR = r;
    const rx = pos.x - r, ry = pos.y - r, rw = r * 2, rh = r * 2;
    const rx2 = rx + rw, ry2 = ry + rh;
    const sx = pos.x - radius, sy = pos.y - radius, sx2 = pos.x + radius, sy2 = pos.y + radius;
    const existing = this.bodyIndex.get(key);
    if (existing !== undefined) {
      const slot = this.bodyList[existing];
      slot.posX = pos.x; slot.posY = pos.y; slot.radius = radius;
      slot.rx = rx; slot.ry = ry; slot.rw = rw; slot.rh = rh;
      slot.rx2 = rx2; slot.ry2 = ry2;
      slot.sx = sx; slot.sy = sy; slot.sx2 = sx2; slot.sy2 = sy2;
      return;
    }
    const idx = this.bodyCount++;
    let slot = this.bodyList[idx];
    if (!slot) {
      slot = { key, posX: pos.x, posY: pos.y, radius, rx, ry, rw, rh, rx2, ry2, sx, sy, sx2, sy2 };
      this.bodyList[idx] = slot;
    } else {
      slot.key = key;
      slot.posX = pos.x; slot.posY = pos.y; slot.radius = radius;
      slot.rx = rx; slot.ry = ry; slot.rw = rw; slot.rh = rh;
      slot.rx2 = rx2; slot.ry2 = ry2;
      slot.sx = sx; slot.sy = sy; slot.sx2 = sx2; slot.sy2 = sy2;
    }
    this.bodyIndex.set(key, idx);
  }

  /** Only admitted visible bodies and their painted readouts may temper light. */
  readabilityBounds(): CombatRect[] {
    let n = 0;
    for (let i = 0; i < this.bodyCount; i++) {
      const b = this.bodyList[i];
      if (this.concealed.has(b.key)) continue;
      let slot = this.boundsPool[n];
      if (!slot) { slot = { x: b.rx, y: b.ry, w: b.rw, h: b.rh }; this.boundsPool[n] = slot; }
      else { slot.x = b.rx; slot.y = b.ry; slot.w = b.rw; slot.h = b.rh; }
      this.boundsOut[n++] = slot;
    }
    for (let i = 0; i < this.footprints.length; i++) {
      const r = this.footprints[i];
      let slot = this.boundsPool[n];
      if (!slot) { slot = { x: r.x, y: r.y, w: r.w, h: r.h }; this.boundsPool[n] = slot; }
      else { slot.x = r.x; slot.y = r.y; slot.w = r.w; slot.h = r.h; }
      this.boundsOut[n++] = slot;
    }
    this.boundsOut.length = n;
    return this.boundsOut;
  }

  add(key: object, rect: CombatRect, paint: () => void): void {
    // Native fog is translucent: drawing a concealed meter beneath it still
    // leaks the owner's presence. Concealment also applies with layout disabled.
    if (this.concealed.has(key)) return;
    const hasBody = this.bodyIndex.has(key);
    // Off-screen/unregistered meters keep their original pass and cannot
    // influence the layout of a visible body.
    if (!this.relocate || !hasBody) {
      if (hasBody) this.pushFootprint(rect.x, rect.y, rect.w, rect.h);
      paint();
      return;
    }
    const row = this.rows.get(key);
    if (row) {
      unionInto(row.rect, rect);
      row.paint.push(paint);
    } else {
      const idx = this.rowPoolUsed++;
      let slot = this.rowPool[idx];
      if (!slot) {
        slot = { key, rect: { x: rect.x, y: rect.y, w: rect.w, h: rect.h }, paint: [paint] };
        this.rowPool[idx] = slot;
      } else {
        slot.key = key;
        slot.rect.x = rect.x; slot.rect.y = rect.y; slot.rect.w = rect.w; slot.rect.h = rect.h;
        slot.paint[0] = paint;
        slot.paint.length = 1;
      }
      this.rows.set(key, slot);
    }
  }

  private isClearNear(rowKey: object, rowRect: CombatRect, body: BodyEntry,
    ox: number, oy: number, nearOcc: readonly OccRect[], nearBodies: readonly BodyEntry[],
    gap: number, linkGap: number): boolean {
    const rx = rowRect.x + ox, ry = rowRect.y + oy, rw = rowRect.w, rh = rowRect.h;
    const bx = rx - gap, by = ry - gap, bx2 = rx + rw + gap, by2 = ry + rh + gap;
    for (let i = 0; i < nearOcc.length; i++) {
      const o = nearOcc[i];
      if (bx < o.x2 && o.x < bx2 && by < o.y2 && o.y < by2) return false;
    }
    const n = nearBodies.length;
    for (let i = 0; i < n; i++) {
      const b = nearBodies[i];
      if (b.key === rowKey) {
        if (bx < b.sx2 && b.sx < bx2 && by < b.sy2 && b.sy < by2) return false;
      } else {
        if (bx < b.rx2 && b.rx < bx2 && by < b.ry2 && b.ry < by2) return false;
      }
    }
    if (ox === 0 && oy === 0) return true;
    const endX = rx + rw * 0.5, endY = ry + rh + linkGap;
    const ldx = endX - body.posX, ldy = endY - body.posY;
    const length = Math.hypot(ldx, ldy);
    const minLen = body.radius + linkGap;
    if (length <= minLen) return true;
    const f = minLen / length;
    const startX = body.posX + ldx * f, startY = body.posY + ldy * f;
    const dx = endX - startX, dy = endY - startY, len2 = dx * dx + dy * dy;
    // A leader must not run through a different body: that would falsely
    // attribute this actor's health/cast to the intervening creature.
    for (let i = 0; i < n; i++) {
      const b = nearBodies[i];
      if (b.key === rowKey) continue;
      let t = ((b.posX - startX) * dx + (b.posY - startY) * dy) / len2;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const px = startX + dx * t - b.posX, py = startY + dy * t - b.posY;
      const rad = b.radius + linkGap;
      if (px * px + py * py < rad * rad) return false;
    }
    return true;
  }

  paint(ctx: CanvasRenderingContext2D): void {
    const c = VIS_CFG.combatFocus.meters;
    const gap = c.gap, linkGap = c.linkGap;
    const maxShift = c.rings * c.step;
    const nearBodies = this.nearBodiesScratch;
    const nearOcc = this.nearOccScratch;
    let occCount = 0;
    for (const row of this.rows.values()) {
      const body = this.bodyList[this.bodyIndex.get(row.key)!];
      const prior = this.memory.get(row.key);
      let ox = prior ? prior.offsetX : 0;
      let oy = prior ? prior.offsetY : 0;
      let clearSince = prior?.clearSince;
      if (!this.relocate) {
        ox = 0; oy = 0; clearSince = undefined;
      } else {
        // Pre-filter candidate blockers to the envelope reachable across all
        // shift rings + leader segment, turning 17 × O(N) scans into 17 × O(k).
        const priorShiftX = Math.abs(ox), priorShiftY = Math.abs(oy);
        const reachX = (priorShiftX > maxShift ? priorShiftX : maxShift) + gap;
        const reachY = (priorShiftY > maxShift ? priorShiftY : maxShift) + gap + linkGap;
        const wx0 = Math.min(row.rect.x - reachX, body.posX - body.radius - linkGap);
        const wy0 = Math.min(row.rect.y - reachY, body.posY - body.radius - linkGap);
        const wx1 = Math.max(row.rect.x + row.rect.w + reachX, body.posX + body.radius + linkGap);
        const wy1 = Math.max(row.rect.y + row.rect.h + reachY, body.posY + body.radius + linkGap);
        nearOcc.length = 0;
        for (let i = 0; i < occCount; i++) {
          const o = this.occupiedPool[i];
          if (wx0 < o.x2 && o.x < wx1 && wy0 < o.y2 && o.y < wy1) nearOcc.push(o);
        }
        nearBodies.length = 0;
        for (let i = 0; i < this.bodyCount; i++) {
          const b = this.bodyList[i];
          if (wx0 - linkGap < b.rx2 && b.rx < wx1 + linkGap && wy0 - linkGap < b.ry2 && b.ry < wy1 + linkGap) {
            nearBodies.push(b);
          }
        }
        // Keep a live cluster steady while bodies move. Return it home only
        // after its own anchor has stayed clear for a short simulation interval.
        if (this.isClearNear(row.key, row.rect, body, 0, 0, nearOcc, nearBodies, gap, linkGap)) {
          clearSince ??= this.time;
          if (!prior || this.time - clearSince >= c.settleSec) { ox = 0; oy = 0; }
        } else {
          clearSince = undefined;
        }
        if ((ox !== 0 || oy !== 0 || clearSince === undefined)
          && !this.isClearNear(row.key, row.rect, body, ox, oy, nearOcc, nearBodies, gap, linkGap)) {
          let found = false;
          for (let ring = 1; ring <= c.rings && !found; ring++) {
            const d = ring * c.step;
            for (let s = 0; s < STEP_DIRS.length; s++) {
              const dir = STEP_DIRS[s];
              const cx = dir[0] * d, cy = dir[1] * d;
              if (this.isClearNear(row.key, row.rect, body, cx, cy, nearOcc, nearBodies, gap, linkGap)) {
                ox = cx; oy = cy; found = true; break;
              }
            }
          }
          // Saturated crowds retain every native readout. Never discard a
          // meter, shrink its value or move it arbitrarily far from its body.
          if (!found) { ox = 0; oy = 0; }
        }
      }
      if (prior) { prior.offsetX = ox; prior.offsetY = oy; prior.clearSince = clearSince; }
      else this.memory.set(row.key, { offsetX: ox, offsetY: oy, clearSince });
      const rx = row.rect.x + ox, ry = row.rect.y + oy, rw = row.rect.w, rh = row.rect.h;
      this.pushFootprint(rx, ry, rw, rh);
      const ox0 = rx - gap, oy0 = ry - gap, ow = rw + gap * 2, oh = rh + gap * 2;
      let occ = this.occupiedPool[occCount];
      if (!occ) {
        occ = { x: ox0, y: oy0, w: ow, h: oh, x2: ox0 + ow, y2: oy0 + oh };
        this.occupiedPool[occCount] = occ;
      } else {
        occ.x = ox0; occ.y = oy0; occ.w = ow; occ.h = oh; occ.x2 = ox0 + ow; occ.y2 = oy0 + oh;
      }
      occCount++;

      const moved = ox !== 0 || oy !== 0;
      if (this.relocate && moved) {
        ctx.save();
        const endX = rx + rw * 0.5, endY = ry + rh + linkGap;
        const ldx = endX - body.posX, ldy = endY - body.posY;
        const length = Math.hypot(ldx, ldy), minLen = body.radius + linkGap;
        if (length > minLen) {
          const f = minLen / length;
          ctx.beginPath();
          ctx.moveTo(body.posX + ldx * f, body.posY + ldy * f);
          ctx.lineTo(endX, endY);
          ctx.strokeStyle = c.linkEdge; ctx.lineWidth = c.linkWidth + 2; ctx.stroke();
          ctx.strokeStyle = c.linkColor; ctx.lineWidth = c.linkWidth; ctx.stroke();
        }
        ctx.translate(ox, oy);
        for (let i = 0; i < row.paint.length; i++) row.paint[i]();
        ctx.restore();
      } else {
        ctx.save();
        if (moved) ctx.translate(ox, oy);
        for (let i = 0; i < row.paint.length; i++) row.paint[i]();
        ctx.restore();
      }
    }
  }
}
