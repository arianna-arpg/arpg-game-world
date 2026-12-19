import type { Actor } from '../../engine/actor';
import type { CosmeticHotbarStyle } from '../../data/cosmeticStyles';
import { contrastGuard, shade, withAlpha } from './color';
import { hotbarFramePath } from './cosmeticEffects';
import { VIS_CFG } from './visConfig';

export interface HotbarSlotObservation {
  seatId: string;
  actor: Actor;
  slotIndex: number;
  worldTime: number;
  skillId?: string;
  faceId?: string;
  artColor?: string;
  isCooling?: boolean;
  isAmmoDepleted?: boolean;
  blockDuration?: number;
  runningOn?: boolean;
  usableNow?: boolean;
}

export interface HotbarRefreshCue {
  /** Normalized progress 0..1 across `VIS_CFG.hotbar.refresh.durationSec`. */
  progress: number;
  /** Raw Art tint associated with the refreshed face. */
  color: string;
  /** Simulation timestamp when the refresh started. */
  refreshAt: number;
}

interface SlotMemory {
  seeded: boolean;
  skillId: string;
  faceId: string;
  wasBlocking: boolean;
  lastBlockTotal: number;
  refreshAt: number;
  color: string;
}

interface SeatLedger {
  actor: Actor | null;
  lastTime: number;
  slots: SlotMemory[];
}

function emptySlotMemory(): SlotMemory {
  return {
    seeded: false,
    skillId: '',
    faceId: '',
    wasBlocking: false,
    lastBlockTotal: 0,
    refreshAt: -Infinity,
    color: '#d8d4c8',
  };
}

const clamp01 = (n: number): number => (n <= 0 ? 0 : n >= 1 ? 1 : n);

const refreshColorMemo = new Map<string, string>();

/** Lift dark shadow/blood Art colors enough to read cleanly as light against
 *  the hotbar's dark frame while keeping bright elemental inks untouched. */
export function hotbarRefreshColor(artColor: string, frameBg = '#101018'): string {
  const key = `${artColor}|${frameBg}`;
  let hit = refreshColorMemo.get(key);
  if (hit !== undefined) return hit;
  hit = contrastGuard(artColor, frameBg, VIS_CFG.hotbar.refresh.contrast, 'lighter');
  if (refreshColorMemo.size >= 128) refreshColorMemo.delete(refreshColorMemo.keys().next().value!);
  refreshColorMemo.set(key, hit);
  return hit;
}

/** Per-seat, zero-allocation render state machine that detects when a hotbar
 *  slot comes off cooldown (or recovers from an empty charge magazine) into an
 *  actually usable state, without false-firing on boot, skill rebinds, combo
 *  step conversions, or unaffordable/gated finishes. */
export class HotbarCooldownTracker {
  private readonly seats = new Map<string, SeatLedger>();

  reset(seatId?: string): void {
    if (seatId !== undefined) {
      this.seats.delete(seatId);
      return;
    }
    this.seats.clear();
  }

  observeSlot(obs: HotbarSlotObservation): HotbarRefreshCue | null {
    const { seatId, actor, slotIndex, worldTime } = obs;
    let ledger = this.seats.get(seatId);
    if (!ledger) {
      ledger = { actor, lastTime: worldTime, slots: [] };
      this.seats.set(seatId, ledger);
    } else if (ledger.actor !== actor || !Number.isFinite(worldTime) || worldTime < ledger.lastTime - 1e-6) {
      ledger.actor = actor;
      ledger.lastTime = worldTime;
      for (let i = 0; i < ledger.slots.length; i++) {
        ledger.slots[i].seeded = false;
        ledger.slots[i].wasBlocking = false;
        ledger.slots[i].lastBlockTotal = 0;
        ledger.slots[i].refreshAt = -Infinity;
      }
    } else {
      ledger.lastTime = worldTime;
    }

    while (ledger.slots.length <= slotIndex) ledger.slots.push(emptySlotMemory());
    const mem = ledger.slots[slotIndex];

    const { skillId, faceId } = obs;
    if (!skillId || !faceId) {
      mem.seeded = false;
      mem.skillId = '';
      mem.faceId = '';
      mem.wasBlocking = false;
      mem.lastBlockTotal = 0;
      mem.refreshAt = -Infinity;
      return null;
    }

    const isCooling = Boolean(obs.isCooling);
    const isAmmoDepleted = Boolean(obs.isAmmoDepleted);
    const isBlocking = isCooling || isAmmoDepleted;
    const dur = isAmmoDepleted && !(obs.blockDuration && obs.blockDuration > 0)
      ? 1
      : Math.max(0, obs.blockDuration ?? 0);
    const color = obs.artColor ?? '#d8d4c8';
    const runningOn = Boolean(obs.runningOn);
    const usableNow = Boolean(obs.usableNow);

    if (!mem.seeded || mem.skillId !== skillId || mem.faceId !== faceId) {
      mem.seeded = true;
      mem.skillId = skillId;
      mem.faceId = faceId;
      mem.wasBlocking = isBlocking;
      mem.lastBlockTotal = isBlocking ? dur : 0;
      mem.refreshAt = -Infinity;
      mem.color = color;
      return null;
    }

    mem.color = color;
    if (isBlocking) {
      mem.wasBlocking = true;
      if (dur > mem.lastBlockTotal) mem.lastBlockTotal = dur;
      mem.refreshAt = -Infinity;
      return null;
    }

    const cfg = VIS_CFG.hotbar.refresh;
    if (mem.wasBlocking) {
      const prevTotal = mem.lastBlockTotal;
      mem.wasBlocking = false;
      mem.lastBlockTotal = 0;
      if (cfg.enabled && prevTotal >= cfg.minCooldownSec && !runningOn && usableNow) {
        mem.refreshAt = worldTime;
      }
    } else if (mem.refreshAt > -Infinity && (!usableNow || runningOn)) {
      mem.refreshAt = -Infinity;
    }

    return this.activeCue(seatId, slotIndex, worldTime);
  }

  activeCue(seatId: string, slotIndex: number, worldTime: number): HotbarRefreshCue | null {
    const cfg = VIS_CFG.hotbar.refresh;
    if (!cfg.enabled || !(cfg.durationSec > 0)) return null;
    const mem = this.seats.get(seatId)?.slots[slotIndex];
    if (!mem || !Number.isFinite(mem.refreshAt)) return null;
    const elapsed = worldTime - mem.refreshAt;
    if (elapsed < 0 || elapsed >= cfg.durationSec) return null;
    return {
      progress: elapsed / cfg.durationSec,
      color: mem.color,
      refreshAt: mem.refreshAt,
    };
  }
}

/** Subtle recessed inner rim and crisp Art-tinted horizon lip riding the bottom
 *  edge of the top-anchored cooldown veil, so the final moments of cooldown
 *  remain clearly distinguishable from a ready Art right up to release. */
export function drawHotbarCooldownCurtainEdge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  slot: number,
  frac: number,
  artColor: string,
  frameBg = '#101018',
): void {
  const f = clamp01(frac);
  if (f <= 0) return;
  const hCfg = VIS_CFG.hotbar;
  const inner = slot - 8;
  if (inner <= 2) return;

  ctx.save();
  if (hCfg.coolingInsetShade > 0) {
    ctx.strokeStyle = `rgba(6,8,14,${hCfg.coolingInsetShade})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 3.5, y + 3.5, slot - 7, slot - 7);
  }

  if (f < 0.995 && hCfg.horizonWidth > 0) {
    const edgeY = y + 4 + inner * f;
    const win = Math.max(1e-3, hCfg.horizonFinalWindowFrac);
    const nearReady = f < win ? 1 - f / win : 0;
    const glow = hotbarRefreshColor(artColor, frameBg);
    const lipTone = nearReady > 0 ? shade(glow, 0.24 * nearReady) : glow;
    const alpha = hCfg.horizonBaseAlpha + (hCfg.horizonFinalAlpha - hCfg.horizonBaseAlpha) * (nearReady * nearReady);

    ctx.lineCap = 'butt';
    ctx.strokeStyle = 'rgba(4,6,10,0.72)';
    ctx.lineWidth = hCfg.horizonWidth + 0.9;
    ctx.beginPath();
    ctx.moveTo(x + 4, Math.min(y + slot - 4, edgeY + 0.6));
    ctx.lineTo(x + slot - 4, Math.min(y + slot - 4, edgeY + 0.6));
    ctx.stroke();

    ctx.strokeStyle = withAlpha(lipTone, alpha);
    ctx.lineWidth = hCfg.horizonWidth;
    ctx.beginPath();
    ctx.moveTo(x + 4, edgeY);
    ctx.lineTo(x + slot - 4, edgeY);
    ctx.stroke();
  }
  ctx.restore();
}

/** Trace a sub-segment `[t0, t1]` (`0` = top-center `(x + w/2, y)`, `1` =
 *  bottom-center `(x + w/2, y + h)`) along one half (`side`: `-1` left, `+1`
 *  right) of the slot's exact Wardrobe frame (`flat`, `rounded`, or `chased`). */
export function traceHotbarHalfBorder(
  ctx: CanvasRenderingContext2D,
  frame: CosmeticHotbarStyle['frame'],
  x: number,
  y: number,
  w: number,
  h: number,
  side: -1 | 1,
  t0: number,
  t1: number,
): void {
  const a0 = clamp01(t0), a1 = clamp01(t1);
  if (a1 <= a0 + 1e-5 || w <= 0 || h <= 0) return;

  const cx = x + w * 0.5;
  const hw = w * 0.5;
  let moved = false;
  const moveOrLine = (px: number, py: number): void => {
    if (!moved) {
      ctx.moveTo(px, py);
      moved = true;
    } else {
      ctx.lineTo(px, py);
    }
  };
  const addLineSeg = (
    segStart: number,
    segLen: number,
    s0: number,
    s1: number,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
  ): void => {
    if (segLen <= 1e-6) return;
    const lo = Math.max(s0, segStart);
    const hi = Math.min(s1, segStart + segLen);
    if (hi <= lo + 1e-6) return;
    const u0 = (lo - segStart) / segLen;
    const u1 = (hi - segStart) / segLen;
    moveOrLine(x0 + (x1 - x0) * u0, y0 + (y1 - y0) * u0);
    ctx.lineTo(x0 + (x1 - x0) * u1, y0 + (y1 - y0) * u1);
  };

  if (frame === 'rounded') {
    const r = Math.min(6, w * 0.16, h * 0.16);
    const topFlat = Math.max(0, hw - r);
    const arcLen = 0.5 * Math.PI * r;
    const sideLen = Math.max(0, h - 2 * r);
    const botFlat = topFlat;
    const total = topFlat + arcLen + sideLen + arcLen + botFlat;
    if (total <= 1e-6) return;
    const s0 = a0 * total, s1 = a1 * total;
    let cursor = 0;

    addLineSeg(cursor, topFlat, s0, s1, cx, y, cx + side * topFlat, y);
    cursor += topFlat;

    if (arcLen > 1e-6) {
      const lo = Math.max(s0, cursor), hi = Math.min(s1, cursor + arcLen);
      if (hi > lo + 1e-6) {
        const u0 = (lo - cursor) / arcLen, u1 = (hi - cursor) / arcLen;
        const acx = cx + side * topFlat, acy = y + r;
        const ang0 = -Math.PI * 0.5 + side * Math.PI * 0.5 * u0;
        const ang1 = -Math.PI * 0.5 + side * Math.PI * 0.5 * u1;
        moveOrLine(acx + Math.cos(ang0) * r, acy + Math.sin(ang0) * r);
        ctx.arc(acx, acy, r, ang0, ang1, side < 0);
      }
      cursor += arcLen;
    }

    addLineSeg(cursor, sideLen, s0, s1, cx + side * hw, y + r, cx + side * hw, y + h - r);
    cursor += sideLen;

    if (arcLen > 1e-6) {
      const lo = Math.max(s0, cursor), hi = Math.min(s1, cursor + arcLen);
      if (hi > lo + 1e-6) {
        const u0 = (lo - cursor) / arcLen, u1 = (hi - cursor) / arcLen;
        const acx = cx + side * topFlat, acy = y + h - r;
        const base = side > 0 ? 0 : Math.PI;
        const ang0 = base + side * Math.PI * 0.5 * u0;
        const ang1 = base + side * Math.PI * 0.5 * u1;
        moveOrLine(acx + Math.cos(ang0) * r, acy + Math.sin(ang0) * r);
        ctx.arc(acx, acy, r, ang0, ang1, side < 0);
      }
      cursor += arcLen;
    }

    addLineSeg(cursor, botFlat, s0, s1, cx + side * botFlat, y + h, cx, y + h);
    return;
  }

  if (frame === 'chased') {
    const d = Math.min(5, w * 0.15, h * 0.15);
    const topFlat = Math.max(0, hw - d);
    const diag = d * Math.SQRT2;
    const sideLen = Math.max(0, h - 2 * d);
    const botFlat = topFlat;
    const total = topFlat + diag + sideLen + diag + botFlat;
    if (total <= 1e-6) return;
    const s0 = a0 * total, s1 = a1 * total;
    let cursor = 0;

    addLineSeg(cursor, topFlat, s0, s1, cx, y, cx + side * topFlat, y);
    cursor += topFlat;
    addLineSeg(cursor, diag, s0, s1, cx + side * topFlat, y, cx + side * hw, y + d);
    cursor += diag;
    addLineSeg(cursor, sideLen, s0, s1, cx + side * hw, y + d, cx + side * hw, y + h - d);
    cursor += sideLen;
    addLineSeg(cursor, diag, s0, s1, cx + side * hw, y + h - d, cx + side * botFlat, y + h);
    cursor += diag;
    addLineSeg(cursor, botFlat, s0, s1, cx + side * botFlat, y + h, cx, y + h);
    return;
  }

  const total = w + h;
  if (total <= 1e-6) return;
  const s0 = a0 * total, s1 = a1 * total;
  addLineSeg(0, hw, s0, s1, cx, y, cx + side * hw, y);
  addLineSeg(hw, h, s0, s1, cx + side * hw, y, cx + side * hw, y + h);
  addLineSeg(hw + h, hw, s0, s1, cx + side * hw, y + h, cx, y + h);
}

interface BorderPoint { x: number; y: number }
const TMP_PT_L: BorderPoint = { x: 0, y: 0 };
const TMP_PT_R: BorderPoint = { x: 0, y: 0 };

/** Sample the exact 2D point at normalized half-perimeter progress `t` (`0` =
 *  top-center, `1` = bottom-center) into `out` without allocating. */
function sampleHotbarHalfBorderPoint(
  frame: CosmeticHotbarStyle['frame'],
  x: number,
  y: number,
  w: number,
  h: number,
  side: -1 | 1,
  t: number,
  out: BorderPoint,
): BorderPoint {
  const a = clamp01(t);
  const cx = x + w * 0.5;
  const hw = w * 0.5;

  if (frame === 'rounded') {
    const r = Math.min(6, w * 0.16, h * 0.16);
    const topFlat = Math.max(0, hw - r);
    const arcLen = 0.5 * Math.PI * r;
    const sideLen = Math.max(0, h - 2 * r);
    const total = topFlat + arcLen + sideLen + arcLen + topFlat;
    let s = a * total;
    if (s <= topFlat) {
      const u = topFlat > 1e-6 ? s / topFlat : 0;
      out.x = cx + side * topFlat * u;
      out.y = y;
      return out;
    }
    s -= topFlat;
    if (s <= arcLen) {
      const u = arcLen > 1e-6 ? s / arcLen : 0;
      const ang = -Math.PI * 0.5 + side * Math.PI * 0.5 * u;
      out.x = cx + side * topFlat + Math.cos(ang) * r;
      out.y = y + r + Math.sin(ang) * r;
      return out;
    }
    s -= arcLen;
    if (s <= sideLen) {
      const u = sideLen > 1e-6 ? s / sideLen : 0;
      out.x = cx + side * hw;
      out.y = y + r + sideLen * u;
      return out;
    }
    s -= sideLen;
    if (s <= arcLen) {
      const u = arcLen > 1e-6 ? s / arcLen : 0;
      const base = side > 0 ? 0 : Math.PI;
      const ang = base + side * Math.PI * 0.5 * u;
      out.x = cx + side * topFlat + Math.cos(ang) * r;
      out.y = y + h - r + Math.sin(ang) * r;
      return out;
    }
    s -= arcLen;
    const u = topFlat > 1e-6 ? clamp01(s / topFlat) : 1;
    out.x = cx + side * topFlat * (1 - u);
    out.y = y + h;
    return out;
  }

  if (frame === 'chased') {
    const d = Math.min(5, w * 0.15, h * 0.15);
    const topFlat = Math.max(0, hw - d);
    const diag = d * Math.SQRT2;
    const sideLen = Math.max(0, h - 2 * d);
    const total = topFlat + diag + sideLen + diag + topFlat;
    let s = a * total;
    if (s <= topFlat) {
      const u = topFlat > 1e-6 ? s / topFlat : 0;
      out.x = cx + side * topFlat * u;
      out.y = y;
      return out;
    }
    s -= topFlat;
    if (s <= diag) {
      const u = diag > 1e-6 ? s / diag : 0;
      out.x = cx + side * (topFlat + d * u);
      out.y = y + d * u;
      return out;
    }
    s -= diag;
    if (s <= sideLen) {
      const u = sideLen > 1e-6 ? s / sideLen : 0;
      out.x = cx + side * hw;
      out.y = y + d + sideLen * u;
      return out;
    }
    s -= sideLen;
    if (s <= diag) {
      const u = diag > 1e-6 ? s / diag : 0;
      out.x = cx + side * (hw - d * u);
      out.y = y + h - d + d * u;
      return out;
    }
    s -= diag;
    const u = topFlat > 1e-6 ? clamp01(s / topFlat) : 1;
    out.x = cx + side * topFlat * (1 - u);
    out.y = y + h;
    return out;
  }

  const total = w + h;
  let s = a * total;
  if (s <= hw) {
    const u = hw > 1e-6 ? s / hw : 0;
    out.x = cx + side * hw * u;
    out.y = y;
    return out;
  }
  s -= hw;
  if (s <= h) {
    const u = h > 1e-6 ? s / h : 0;
    out.x = cx + side * hw;
    out.y = y + h * u;
    return out;
  }
  s -= h;
  const u = hw > 1e-6 ? clamp01(s / hw) : 1;
  out.x = cx + side * hw * (1 - u);
  out.y = y + h;
  return out;
}

const borderGlowSpriteMemo = new Map<string, HTMLCanvasElement>();

function getBorderGlowSprite(coreColor: string, glowColor: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${coreColor}|${glowColor}`;
  let hit = borderGlowSpriteMemo.get(key);
  if (hit) return hit;
  const size = 64;
  const half = size * 0.5;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gCtx = c.getContext('2d');
  if (!gCtx || typeof gCtx.createRadialGradient !== 'function') return null;
  const g = gCtx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0, withAlpha(coreColor, 0.48));
  g.addColorStop(0.45, withAlpha(glowColor, 0.20));
  g.addColorStop(1, withAlpha(glowColor, 0));
  gCtx.fillStyle = g;
  gCtx.beginPath();
  gCtx.arc(half, half, half, 0, Math.PI * 2);
  gCtx.fill();
  if (borderGlowSpriteMemo.size >= 64) borderGlowSpriteMemo.delete(borderGlowSpriteMemo.keys().next().value!);
  borderGlowSpriteMemo.set(key, c);
  return c;
}

function drawEllipticalBorderGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  coreColor: string,
  glowColor: string,
  strength: number,
): void {
  if (strength <= 0.01 || rx <= 0.5 || ry <= 0.5) return;
  const spr = typeof ctx.drawImage === 'function' && typeof ctx.scale === 'function'
    ? getBorderGlowSprite(coreColor, glowColor)
    : null;
  if (spr) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha *= clamp01(strength);
    ctx.drawImage(spr, -rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  } else if (typeof ctx.createRadialGradient === 'function' && typeof ctx.scale === 'function') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, withAlpha(coreColor, 0.48 * strength));
    g.addColorStop(0.45, withAlpha(glowColor, 0.20 * strength));
    g.addColorStop(1, withAlpha(glowColor, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = withAlpha(glowColor, 0.22 * strength);
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(rx, ry), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Paint the Art-coded cooldown-refresh border glow: two light streams kindle
 *  at top-center (where the receding cooldown curtain clears), wrap down both
 *  sides of the frame to bottom-center, and clasp in a subtle whole-border
 *  burst of light before settling into the clean ready frame. */
export function drawHotbarCooldownRefresh(
  ctx: CanvasRenderingContext2D,
  cue: HotbarRefreshCue | null | undefined,
  style: CosmeticHotbarStyle,
  x: number,
  y: number,
  slot: number,
  reducedMotion = false,
): void {
  if (!cue) return;
  const u = clamp01(cue.progress);
  if (u >= 1) return;

  const cfg = VIS_CFG.hotbar.refresh;
  const glowColor = hotbarRefreshColor(cue.color, style.fill);
  const coreColor = shade(glowColor, 0.48);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (reducedMotion) {
    const env = Math.sin(Math.PI * Math.pow(u, 0.65));
    if (env > 0.005) {
      ctx.strokeStyle = withAlpha(glowColor, cfg.haloAlpha * env);
      ctx.lineWidth = cfg.haloWidth;
      hotbarFramePath(ctx, style, x, y, slot, slot);
      ctx.stroke();

      ctx.strokeStyle = withAlpha(glowColor, cfg.rimAlpha * 0.80 * env);
      ctx.lineWidth = cfg.rimWidth;
      hotbarFramePath(ctx, style, x, y, slot, slot);
      ctx.stroke();

      if (slot > 8) {
        ctx.strokeStyle = withAlpha(coreColor, cfg.innerSheenAlpha * env);
        ctx.lineWidth = 1;
        hotbarFramePath(ctx, style, x + 1.5, y + 1.5, slot - 3, slot - 3);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  const wrapEnd = Math.min(0.92, Math.max(0.15, cfg.wrapPortion));
  const wrapT = clamp01(u / wrapEnd);
  const easedWrap = 1 - Math.pow(1 - wrapT, 2.3);
  const head = u <= 0 ? 0.06 : Math.min(1, 0.06 + 0.94 * easedWrap);
  const settleT = u <= wrapEnd ? 0 : (u - wrapEnd) / Math.max(1e-4, 1 - wrapEnd);
  const settleEnv = u <= wrapEnd ? 0.80 + 0.20 * head : Math.pow(1 - settleT, 1.9);

  // Subtle swell when the two streams converge at the bottom and illuminate the whole border.
  const claspRise = clamp01((u - wrapEnd * 0.68) / Math.max(1e-4, wrapEnd * 0.32));
  const burstEnv = u <= wrapEnd ? claspRise * claspRise : Math.pow(1 - settleT, 2.2);

  const cx = x + slot * 0.5;

  // 1. Top-center border-hugging kindle right as the grey cooldown curtain clears the top edge.
  if (u < wrapEnd * 0.55) {
    const kindle = 1 - u / (wrapEnd * 0.55);
    const rx = Math.min(13, slot * 0.25);
    drawEllipticalBorderGlow(ctx, cx, y + 0.5, rx, rx * 0.42, coreColor, glowColor, kindle * 0.82);
  }

  // 2. Wrapped perimeter halo + subtle Art-colored rim from top-center around both sides.
  if (head >= 0.995) {
    ctx.strokeStyle = withAlpha(glowColor, (cfg.haloAlpha + 0.08 * burstEnv) * settleEnv);
    ctx.lineWidth = cfg.haloWidth + 0.9 * burstEnv;
    hotbarFramePath(ctx, style, x, y, slot, slot);
    ctx.stroke();

    ctx.strokeStyle = withAlpha(glowColor, cfg.rimAlpha * (0.72 + 0.24 * burstEnv) * settleEnv);
    ctx.lineWidth = cfg.rimWidth;
    hotbarFramePath(ctx, style, x, y, slot, slot);
    ctx.stroke();
  } else if (head > 0.004) {
    ctx.strokeStyle = withAlpha(glowColor, cfg.haloAlpha * 0.88 * settleEnv);
    ctx.lineWidth = cfg.haloWidth;
    ctx.beginPath();
    traceHotbarHalfBorder(ctx, style.frame, x, y, slot, slot, -1, 0, head);
    traceHotbarHalfBorder(ctx, style.frame, x, y, slot, slot, 1, 0, head);
    ctx.stroke();

    ctx.strokeStyle = withAlpha(glowColor, cfg.rimAlpha * 0.64 * settleEnv);
    ctx.lineWidth = cfg.rimWidth;
    ctx.beginPath();
    traceHotbarHalfBorder(ctx, style.frame, x, y, slot, slot, -1, 0, head);
    traceHotbarHalfBorder(ctx, style.frame, x, y, slot, slot, 1, 0, head);
    ctx.stroke();
  }

  // 3. Tapered two-stage travelling filament crest + soft wavefront tip spark on each side.
  const crestFade = u <= wrapEnd ? 1 : clamp01(1 - (u - wrapEnd) / 0.14);
  if (crestFade > 0.01 && head > 0.01) {
    const midTail = Math.max(0, head - cfg.crestLength);
    const hotTail = Math.max(0, head - cfg.crestLength * 0.44);
    if (head > midTail + 0.005) {
      ctx.strokeStyle = withAlpha(glowColor, 0.78 * crestFade);
      ctx.lineWidth = cfg.rimWidth + 0.15;
      ctx.beginPath();
      traceHotbarHalfBorder(ctx, style.frame, x, y, slot, slot, -1, midTail, head);
      traceHotbarHalfBorder(ctx, style.frame, x, y, slot, slot, 1, midTail, head);
      ctx.stroke();
    }
    if (head > hotTail + 0.004) {
      ctx.strokeStyle = withAlpha(coreColor, 0.92 * crestFade);
      ctx.lineWidth = cfg.rimWidth + 0.3;
      ctx.beginPath();
      traceHotbarHalfBorder(ctx, style.frame, x, y, slot, slot, -1, hotTail, head);
      traceHotbarHalfBorder(ctx, style.frame, x, y, slot, slot, 1, hotTail, head);
      ctx.stroke();
    }
    if (head < 0.98) {
      const tipR = Math.min(6.5, slot * 0.125);
      const ptL = sampleHotbarHalfBorderPoint(style.frame, x, y, slot, slot, -1, head, TMP_PT_L);
      const ptR = sampleHotbarHalfBorderPoint(style.frame, x, y, slot, slot, 1, head, TMP_PT_R);
      drawEllipticalBorderGlow(ctx, ptL.x, ptL.y, tipR, tipR, coreColor, glowColor, 0.7 * crestFade);
      drawEllipticalBorderGlow(ctx, ptR.x, ptR.y, tipR, tipR, coreColor, glowColor, 0.7 * crestFade);
    }
  }

  // 4. Bottom-center convergence burst & delicate inner readiness sheen (border-hugging so key labels stay clear).
  if (burstEnv > 0.01) {
    if (slot > 8) {
      ctx.strokeStyle = withAlpha(coreColor, cfg.innerSheenAlpha * burstEnv);
      ctx.lineWidth = 1.05;
      hotbarFramePath(ctx, style, x + 1.5, y + 1.5, slot - 3, slot - 3);
      ctx.stroke();
    }
    const claspStrength = u <= wrapEnd ? burstEnv * 0.85 : Math.pow(1 - settleT, 2.7);
    if (claspStrength > 0.02) {
      const rx = Math.min(14, slot * 0.27);
      drawEllipticalBorderGlow(ctx, cx, y + slot - 0.5, rx, rx * 0.38, coreColor, glowColor, claspStrength);
      const flareHalf = Math.min(8.5, slot * 0.16) * (0.65 + 0.35 * claspStrength);
      ctx.strokeStyle = withAlpha(coreColor, 0.76 * claspStrength);
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.moveTo(cx - flareHalf, y + slot);
      ctx.lineTo(cx + flareHalf, y + slot);
      ctx.stroke();
    }
  }

  ctx.restore();
}
