import type { CastingState } from '../../engine/actor';
import { STRIKE_TIMING_CFG, strikeTimingsOf } from '../../engine/strikeTiming';
import type { LeydenSequence } from '../../engine/leyden';
import type { CosmeticHotbarStyle } from '../../data/cosmeticStyles';
import type { BuffIconRect } from './buffIcons';
import { VIS_CFG } from './visConfig';

/** Sliding bind window above the Art. The lower rail retains the whole route
 * even when a narrow seat can only show the next button. */
export function drawComboPrompt(ctx: CanvasRenderingContext2D, rect: BuffIconRect, cast: CastingState,
  route: LeydenSequence, keys: readonly string[], skin: CosmeticHotbarStyle): void {
  const c = VIS_CFG.comboPrompt;
  const { x, y, w, h } = rect;
  const count = route.slots.length;
  if (!count || w < 2) return;
  const done = route.matched >= count;
  const closed = route.closed && !done;
  const current = Math.min(route.matched, count - 1);
  const left = x + 2, inside = Math.max(1, w - 4);
  ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip();
  ctx.fillStyle = skin.rail; ctx.fillRect(x,y,w,h);
  ctx.strokeStyle = skin.trim; ctx.lineWidth = 1; ctx.strokeRect(x+.5,y+.5,w-1,h-1);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold '+c.keySize+'px Verdana';
  let visible = Math.min(count, c.maxKeys, Math.max(1, Math.floor(inside / c.minKeyWidth)));
  const label = (beat:number) => keys[route.slots[beat]] || '—';
  // Reserve enough space for the actual next binding (LMB, Space, a pad trigger...).
  const preferred = ctx.measureText(label(current)).width + 2;
  while (visible > 1 && inside / visible < preferred) visible--;
  const first = Math.min(current, count-visible), cell = inside / visible;
  for (let i=0; i<visible; i++) {
    const beat=first+i, mid=left+(i+.5)*cell, cy=y+h*.42;
    if (beat < route.matched) {
      ctx.strokeStyle=c.done; ctx.lineWidth=1.8; ctx.beginPath();
      ctx.moveTo(mid-3.5,cy);ctx.lineTo(mid-1,cy+2.5);ctx.lineTo(mid+4,cy-3);ctx.stroke();
      continue;
    }
    const active=beat === current;
    if (active) {
      ctx.fillStyle=closed ? '#4b302e' : '#463d24';
      ctx.fillRect(left+i*cell+.5, y+2, Math.max(1,cell-1), h-8);
    }
    const key=label(beat);
    ctx.font='bold '+(active ? c.keySize : c.minKeySize+1)+'px Verdana';
    ctx.fillStyle=closed ? c.closed : active ? c.next : c.waiting;
    ctx.fillText(key,mid,cy,Math.max(1,cell-2));
    if (closed && active) {
      ctx.beginPath(); ctx.strokeStyle=c.closed; ctx.lineWidth=1.5;
      ctx.moveTo(mid-cell*.32,cy+4);ctx.lineTo(mid+cell*.32,cy-4);ctx.stroke();
    }
  }
  const railY=y+h-6, step=inside/count;
  for (let beat=0;beat<count;beat++) {
    ctx.fillStyle=beat<route.matched ? c.done : closed ? c.closed : beat===current ? c.next : '#51606a';
    ctx.fillRect(left+step*beat,railY,Math.max(.4,step-Math.min(1,step*.18)),2);
    if (route.kata && beat === route.nativeLength && beat>0) {
      ctx.fillStyle=skin.trim;ctx.fillRect(left+step*beat-.5,railY-2,1,4);
    }
  }
  const progress=Math.max(0,Math.min(1,cast.elapsed/Math.max(.001,cast.total)));
  if (!(cast.presses ?? 0)) for (const timing of strikeTimingsOf(cast)) {
    const margin=STRIKE_TIMING_CFG.timed.tolerance;
    if (timing.kind==='timed' && cast.indicatorAt===undefined) continue;
    const start=timing.kind==='perfect' ? STRIKE_TIMING_CFG.perfect.start : Math.max(0,cast.indicatorAt!-margin);
    const end=timing.kind==='perfect' ? 1 : Math.min(1,cast.indicatorAt!+margin);
    ctx.fillStyle=c.next;ctx.fillRect(left+inside*start,y+h-3,inside*(end-start),2);
  }
  ctx.fillStyle=skin.trim;ctx.fillRect(left+inside*progress-1,y+h-4,2,3);
  ctx.restore();
}
