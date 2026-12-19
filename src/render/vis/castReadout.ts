import type { Actor } from '../../engine/actor';
import type { World } from '../../engine/world';

import type { SkillInstance } from '../../engine/skills';
import { skillInstanceName } from '../../engine/skillEmpowerment';
import { VIS_CFG } from './visConfig';

/** A live movement fact, not a second cast/mobility formula. Unresolved client
 * mirrors keep the ordinary cast bar without claiming a local movement rule. */
export function castMovementHeld(world: World, a: Actor): boolean {
  return !world.clientActionHook && !!a.casting && !a.dead && !a.downed && !a.isStunned()
    && world.seats.some(s=>s.actor===a) && world.movementLocked(a);
}

const castFitCache = new Map<string, string>();

function fitCastText(ctx: CanvasRenderingContext2D, font: string, raw: string, width: number, byCodePoint: boolean): string {
  const canCache = !!ctx.canvas;
  const key = canCache ? `${font}|${width}|${raw}` : '';
  if (canCache) {
    const hit = castFitCache.get(key);
    if (hit !== undefined) return hit;
  }
  let out = raw;
  if (ctx.measureText(raw).width > width) {
    if (byCodePoint) {
      const points = Array.from(raw);
      while (points.length && ctx.measureText(out).width > width) {
        points.pop();
        out = points.join('') + '…';
      }
    } else {
      let s = raw;
      while (s.length && ctx.measureText(s + '…').width > width) s = s.slice(0, -1);
      out = s + '…';
    }
  }
  if (canCache) {
    if (castFitCache.size >= 256) castFitCache.delete(castFitCache.keys().next().value!);
    castFitCache.set(key, out);
  }
  return out;
}

/** Name the work actually running, not the last key pressed or a queued wish. */
export function drawCastName(ctx: CanvasRenderingContext2D, a: Actor, x: number, y: number, width: number, movement?: string, showName: boolean = VIS_CFG.castReadout.showName): void {
  if (!a.casting || (!showName && !movement)) return;
  const c = VIS_CFG.castReadout;
  ctx.save(); ctx.font = c.font; ctx.textAlign = 'center';
  ctx.lineJoin = 'round'; ctx.lineWidth = c.outline; ctx.strokeStyle = c.edge;
  if (showName) {
    const name = fitCastText(ctx, c.font, skillInstanceName(a.casting.inst), width, false);
    const nameY=y-(movement?c.movementHeight:0);
    ctx.strokeText(name, x, nameY); ctx.fillStyle = c.text; ctx.fillText(name, x, nameY);
  }
  if(movement){
    ctx.font=c.movementFont;
    const label = fitCastText(ctx, c.movementFont, movement, width, true);
    ctx.strokeText(label,x,y);ctx.fillStyle=c.movementText;ctx.fillText(label,x,y);
  }
  ctx.restore();
}

/** Same owner relationship as input feeding: minted meta/converted casts
 * belong to their host slot. A repeated definition in another slot stays quiet. */
export function activeCastSlotIndex(a: Actor): number {
  const cs = a.casting;
  if (!cs || a.dead || a.downed || a.isStunned()) return -1;
  const host = cs.inst.hostSkillId;
  const pressed = cs.inputSlot;
  if (pressed !== undefined) {
    const bound = a.skills[pressed];
    if (bound && (bound === cs.inst || bound.def.id === host || (cs.renderOnly && bound.def.id === cs.inst.def.id))) return pressed;
  }
  const exact = a.skills.indexOf(cs.inst);
  return exact >= 0 || host === undefined ? exact : a.skills.findIndex(s => s?.def.id === host);
}
export function activeCastSlot(a: Actor, inst: SkillInstance | null): boolean {
  return !!inst && VIS_CFG.castReadout.enabled && a.skills[activeCastSlotIndex(a)] === inst;
}
export function drawCastSlot(ctx: CanvasRenderingContext2D, a: Actor, inst: SkillInstance | null,
  x: number, y: number, size: number): void {
  if (!activeCastSlot(a, inst)) return;
  const c = VIS_CFG.castReadout;
  ctx.save(); ctx.strokeStyle = c.slotEdge; ctx.lineWidth = c.slotWidth;
  ctx.strokeRect(x - c.slotPad, y - c.slotPad, size + c.slotPad * 2, size + c.slotPad * 2);
  ctx.restore();
}
