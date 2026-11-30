import { STATUS_DEFS, type ActiveStatus, type StatusDef } from '../../engine/status';
import type { AfflictionPressure } from '../../engine/afflictionPressure';
import { AFFLICTION_CUE_CFG } from '../../data/afflictionCues';
import { VIS_CFG } from './visConfig';
import {activeDebuffs,statusPresentation} from '../statusPresentation';

export interface StatusReadoutRow {
  id: string; label: string; color: string; stacks: number;
  remaining?: number; firstExpiry?: number; detail: string; priority: number;
}
/** Same definitions, clocks and host-resolved pressure as the native ailment
 * layers. Presence is never a promise of future damage or a death forecast. */
export function statusReadoutRows(statuses: readonly ActiveStatus[], pressure: AfflictionPressure,
  inactive = false): StatusReadoutRow[] {
  if (inactive || !statuses.length) return [];
  const debuffs = activeDebuffs(statuses);
  if (!debuffs.length) return [];
  const rows = new Map<string, StatusReadoutRow>();
  for (let i = 0; i < debuffs.length; i++) {
    const s = debuffs[i];
    const def:Partial<StatusDef> = STATUS_DEFS[s.id] ?? {};
    const presentation = statusPresentation(s)!;
    const dot = s.dps > 0 || s.screenDot;
    const armed = (s.rupture ?? 0) > 0 || !!def.cullsAtLethal || !!def.dischargeOnHit;
    const severe = (pressure[s.id] ?? 0) >= AFFLICTION_CUE_CFG.pressureFull;
    const detail = def.hardCC ? 'Unable to move or act'
      : dot ? (severe ? 'Severe damage over time' : 'Damage over time')
        : def.dischargeOnHit ? (s.ruptureFuse ? 'Explosive impale' : 'Lodged impale')
        : armed ? (severe ? 'Severe armed damage' : 'Armed damage') : '';
    // Stable within a class: counting down must not shuffle the player's read.
    const priority = def.hardCC ? 4 : severe ? 3 : dot || armed ? 2 : 1;
    const clock = s.remainingKnown !== false && Number.isFinite(s.remaining) ? s.remaining : undefined;
    const row = rows.get(s.id);
    if (row) {
      row.stacks += s.stacks;
      row.priority = Math.max(row.priority, priority);
      if (detail && (!def.dischargeOnHit || s.ruptureFuse)) row.detail = detail;
      // One unknown application means the complete expiry is unknown.
      if (clock === undefined || row.remaining === undefined) {
        row.remaining = undefined; row.firstExpiry = undefined;
      } else {
        row.remaining = Math.max(row.remaining, clock);
        row.firstExpiry = Math.min(row.firstExpiry!, clock);
      }
    } else rows.set(s.id, { id:s.id,label:presentation.label,color:presentation.color,stacks:s.stacks,
      remaining:clock,firstExpiry:clock,detail,priority });
  }
  return [...rows.values()].sort((a,b)=>b.priority-a.priority||(a.id<b.id?-1:a.id>b.id?1:0));
}
function formatStatusSeconds(n: number): string {
  return n >= 60 ? Math.ceil(n / 60) + 'm' : (Math.ceil(n * 10) / 10).toFixed(1) + 's';
}

export function statusReadoutTime(row: StatusReadoutRow): string {
  if (row.remaining === undefined) return '';
  return row.firstExpiry !== undefined && Math.ceil(row.firstExpiry * 10) !== Math.ceil(row.remaining * 10)
    ? formatStatusSeconds(row.firstExpiry) + '–' + formatStatusSeconds(row.remaining)
    : formatStatusSeconds(row.remaining);
}

const statusWidthCache = new Map<string, number>();
const statusFitCache = new Map<string, string>();

function measureCached(ctx: CanvasRenderingContext2D, font: string, text: string): number {
  if (!text) return 0;
  if (!ctx.canvas) return ctx.measureText(text).width;
  const key = `${font}|${text}`;
  let w = statusWidthCache.get(key);
  if (w === undefined) {
    w = ctx.measureText(text).width;
    if (statusWidthCache.size >= 256) statusWidthCache.delete(statusWidthCache.keys().next().value!);
    statusWidthCache.set(key, w);
  }
  return w;
}

function fitCached(ctx: CanvasRenderingContext2D, font: string, text: string, max: number): string {
  const canCache = !!ctx.canvas;
  const key = canCache ? `${font}|${Math.floor(max * 2)}|${text}` : '';
  if (canCache) {
    const hit = statusFitCache.get(key);
    if (hit !== undefined) return hit;
  }
  let out = text;
  if (ctx.measureText(text).width > max) {
    const letters = [...text];
    while (letters.length && ctx.measureText(letters.join('') + '…').width > max) letters.pop();
    out = letters.join('') + '…';
  }
  if (canCache) {
    if (statusFitCache.size >= 256) statusFitCache.delete(statusFitCache.keys().next().value!);
    statusFitCache.set(key, out);
  }
  return out;
}

/** Returns the next header baseline so announcements reserve this space too. */
export function drawStatusReadout(ctx: CanvasRenderingContext2D, rows: readonly StatusReadoutRow[],
  x:number,y:number,availableWidth:number,align:'left'|'right'): number {
  const c=VIS_CFG.statusReadout,width=Math.min(c.maxWidth,availableWidth);
  if (!c.enabled || !rows.length || width<c.minWidth) return y;
  const left=align==='left'?x:x-width;
  ctx.save();ctx.textAlign='left';ctx.textBaseline='alphabetic';
  const shownCount = Math.min(rows.length, c.maxRows);
  for(let i=0;i<shownCount;i++){
    const row=rows[i];
    const height=row.detail?c.rowHeight:c.lineHeight;
    ctx.fillStyle=c.background;ctx.fillRect(left,y-c.ascent,width,height-c.gap);
    ctx.fillStyle=row.color;ctx.fillRect(left,y-c.ascent,c.stripe,height-c.gap);
    ctx.font=c.font;ctx.fillStyle=c.text;
    const time=statusReadoutTime(row),timeWidth=measureCached(ctx, c.font, time);
    const label=row.label+(row.stacks>1?' ×'+row.stacks:'');
    ctx.fillText(fitCached(ctx,c.font,label,width-c.pad*2-timeWidth-(time?c.pad:0)),left+c.pad,y);
    if(time){ctx.textAlign='right';ctx.fillText(time,left+width-c.pad,y);ctx.textAlign='left';}
    if(row.detail){ctx.font=c.detailFont;ctx.fillStyle=c.detail;ctx.fillText(fitCached(ctx,c.detailFont,row.detail,width-c.pad*2),left+c.pad,y+c.detailOffset);}
    y+=height;
  }
  if(rows.length>c.maxRows){
    ctx.font=c.detailFont;ctx.fillStyle=c.detail;
    ctx.fillText('+'+(rows.length-c.maxRows)+' other effects',left+c.pad,y);y+=c.lineHeight;
  }
  ctx.restore();return y;
}

/** A stable screen-space lane near the hero, bounded above the native hotbar.
 * Couch seats retain separate halves even when their bodies meet. */
export function statusReadoutAnchor(focus: {x:number;y:number}, width:number, height:number,
  side?: 'left' | 'right', rows?: readonly StatusReadoutRow[]): {x:number;y:number;width:number} {
  const c=VIS_CFG.statusReadout, start=side==='right'?width/2:0, end=side==='left'?width/2:width;
  const available=Math.max(0,end-start-c.margin*2), w=Math.min(c.maxWidth,available);
  let contentHeight: number;
  if (rows) {
    contentHeight = rows.length > c.maxRows ? c.lineHeight : 0;
    const n = Math.min(rows.length, c.maxRows);
    for (let i = 0; i < n; i++) contentHeight += rows[i].detail ? c.rowHeight : c.lineHeight;
  } else {
    contentHeight = c.maxRows * c.rowHeight + c.lineHeight;
  }
  const lower=Math.min(height-c.bottomReserve-contentHeight,focus.y+c.focusOffset);
  // If a short viewport cannot fit below the body, reserve a lane above it.
  const baseline=lower>=focus.y+c.bodyClearance ? lower : focus.y-c.bodyClearance-contentHeight;
  return {x:Math.max(start+c.margin,Math.min(end-c.margin-w,focus.x-w/2)),
    y:Math.max(c.ascent+c.margin,baseline),width:w};
}
