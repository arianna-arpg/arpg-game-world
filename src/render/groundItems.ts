import { ITEM_BASES } from '../data/itembases';
import { memoryKindDefByBase } from '../engine/memories';

type Point = readonly [number, number];
interface GroundSymbol {
  polygons?: readonly (readonly Point[])[];
  rings?: readonly (readonly [number, number, number])[];
}

/** Low-detail silhouettes in a unit square. New equipment categories can
 *  supply a symbol here without changing the painter or inventory artwork. */
export const GROUND_ITEM_SYMBOLS: Record<string, GroundSymbol> = {
  helmet: { polygons: [[[-.9,.6],[-.9,-.15],[-.55,-.85],[.55,-.85],[.9,-.15],[.9,.6],[.4,.6],[.4,.05],[-.4,.05],[-.4,.6]]] },
  chest: { polygons: [[[-.45,-.9],[-.2,-.6],[.2,-.6],[.45,-.9],[.95,-.4],[.6,0],[.45,-.2],[.5,.9],[-.5,.9],[-.45,-.2],[-.6,0],[-.95,-.4]]] },
  legs: { polygons: [[[-.65,-.9],[.65,-.9],[.8,.9],[.2,.9],[0,0],[-.2,.9],[-.8,.9]]] },
  gloves: { polygons: [[[-.7,.85],[-.7,-.7],[-.1,-.9],[.2,-.65],[.2,-.15],[.65,-.4],[.85,-.1],[.4,.6],[.2,.85]]] },
  boots: { polygons: [[[-.6,-.9],[.3,-.9],[.3,.25],[.85,.5],[.9,.85],[-.65,.85]]] },
  belt: { polygons: [[[-1,-.35],[1,-.35],[1,.35],[-1,.35]]], rings: [[0,0,.38]] },
  ring: { rings: [[0,.15,.6]], polygons: [[[-.3,-.6],[0,-.95],[.3,-.6],[0,-.3]]] },
  amulet: { rings: [[0,-.25,.6]], polygons: [[[0,.05],[.4,.5],[0,.95],[-.4,.5]]] },
  weapon: { polygons: [[[.2,-.95],[.6,-.95],[.6,-.55],[-.1,.25],[.3,.6],[.05,.8],[-.3,.5],[-.7,.95],[-.9,.75],[-.5,.3],[-.8,0],[-.6,-.2],[-.25,.05]]] },
  offhand: { polygons: [[[-.8,-.8],[.8,-.8],[.65,.35],[0,.95],[-.65,.35]]] },
  quiver: { polygons: [[[-.5,-.3],[.5,-.3],[.35,.9],[-.35,.9]],[[-.35,-.95],[-.15,-.95],[-.15,-.3],[-.35,-.3]],[[.1,-.8],[.3,-.8],[.3,-.3],[.1,-.3]]] },
  gem: { polygons: [[[0,-1],[.8,0],[0,1],[-.8,0]]] },
  /** THE RELIQUARY's pieces: a chamfered tablet with a warding eye. */
  relic: { polygons: [[[-.65,-.9],[.65,-.9],[.9,-.6],[.9,.6],[.65,.9],[-.65,.9],[-.9,.6],[-.9,-.6]]], rings: [[0,0,.34]] },
};

/** Symbol only: rarity tints the silhouette; no inventory tile or badge. */
export function drawGroundItem(ctx: CanvasRenderingContext2D, baseId: string, radius: number,
  color: string, edgeColor: string, edgeWidth: number): void {
  const memory = memoryKindDefByBase(baseId);
  ctx.fillStyle = color;
  if (memory) {
    ctx.font = `bold ${radius * 2}px Verdana`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(memory.glyph, 0, 0);
    return;
  }
  drawGroundSymbol(ctx, ITEM_BASES[baseId]?.category ?? 'gem', radius, color, edgeColor, edgeWidth);
}

/** Also used for the moving silhouette during a refused pickup. */
export function drawGroundSymbol(ctx: CanvasRenderingContext2D, category: string, radius: number,
  color: string, edgeColor: string, edgeWidth: number): void {
  ctx.fillStyle = color;
  const symbol = GROUND_ITEM_SYMBOLS[category] ?? GROUND_ITEM_SYMBOLS.gem;
  ctx.strokeStyle = edgeColor; ctx.lineWidth = edgeWidth; ctx.lineJoin = 'round';
  if (symbol.polygons) {
    for (let p = 0; p < symbol.polygons.length; p++) {
      const points = symbol.polygons[p];
      ctx.beginPath();
      for (let i = 0; i < points.length; i++) {
        const pt = points[i];
        if (i === 0) ctx.moveTo(pt[0] * radius, pt[1] * radius);
        else ctx.lineTo(pt[0] * radius, pt[1] * radius);
      }
      ctx.closePath(); ctx.stroke(); ctx.fill();
    }
  }
  if (symbol.rings) {
    ctx.strokeStyle = color;
    for (let i = 0; i < symbol.rings.length; i++) {
      const ring = symbol.rings[i];
      ctx.beginPath(); ctx.arc(ring[0] * radius, ring[1] * radius, ring[2] * radius, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

/** Alpha (0..1) for a ground item's pill label:
 *  - Holding the Inspect bind pins every ground label at 1.
 *  - Otherwise, primary drops (`showOnDrop`) hold for `holdSec` from `bornAt`
 *    then fade smoothly over `fadeSec`, while releasing Inspect resets a shared
 *    `resetHoldSec` + `fadeSec` review window across drops that were already
 *    present at or before `resetAt`. */
export function groundDropLabelAlpha(
  now: number,
  bornAt: number | undefined,
  resetAt: number,
  holdingInspect: boolean,
  showOnDrop: boolean,
  holdSec: number,
  resetHoldSec: number,
  fadeSec: number,
): number {
  if (holdingInspect) return 1;
  const fade = (since: number, hold: number): number => {
    if (!Number.isFinite(since)) return 0;
    const age = Math.max(0, now - since);
    if (age <= hold) return 1;
    if (fadeSec <= 0 || age >= hold + fadeSec) return 0;
    return 1 - (age - hold) / fadeSec;
  };
  const fromDrop = showOnDrop ? fade(bornAt ?? now, holdSec) : 0;
  const eligibleForReset = bornAt === undefined || bornAt <= resetAt;
  const fromReset = eligibleForReset ? fade(resetAt, resetHoldSec) : 0;
  return Math.max(fromDrop, fromReset);
}
