import { STATUS_DEFS, type ActiveStatus, type StatusDef } from '../../engine/status';
import { STAT_DEFS } from '../../engine/stats';
import { VIS_CFG } from './visConfig';
import {statusPresentation} from '../statusPresentation';
import { statusInkPath } from './statusInk';
import { contrastGuard } from './color';
import { statusReadoutRows, statusReadoutTime, type StatusReadoutRow } from './statusReadout';
import type { AfflictionPressure } from '../../engine/afflictionPressure';

import { MECHANIC_MARKS, type MechanicMark } from '../../engine/mechanicMarks';
import { drawBuffMark } from './buffMantle';
import type { IconSubject } from '../skillIconArt';

export const STATUS_ICON_VIEW = VIS_CFG.statusIcons;
export interface StatusIcon extends StatusReadoutRow { fraction?:number; subject?:IconSubject; }
export interface StatusIconRect { icon:StatusIcon; x:number; y:number; w:number; h:number; }
export interface StatusIconHover { rect:StatusIconRect; left:number; right:number; }
const statusContrastCache = new Map<string, string>();
const statusWrapCache = new Map<string, readonly string[]>();

function cachedStatusInk(color: string, ground: string, contrast: { minGap: number; margin: number }): string {
  const key = `${color}|${ground}|${contrast.minGap}|${contrast.margin}`;
  let ink = statusContrastCache.get(key);
  if (ink === undefined) {
    ink = contrastGuard(color, ground, contrast, 'lighter');
    if (statusContrastCache.size >= 128) statusContrastCache.delete(statusContrastCache.keys().next().value!);
    statusContrastCache.set(key, ink);
  }
  return ink;
}

/** Stable identity order: changes in damage pressure cannot move hover targets. */
export function statusIcons(
  statuses: readonly ActiveStatus[],
  pressure: AfflictionPressure,
  inactive = false,
  marks: readonly MechanicMark[] = [],
  precomputedRows?: readonly StatusReadoutRow[],
): StatusIcon[] {
  if (inactive || (!statuses.length && !marks.length)) return [];
  const rows = statuses.length ? (precomputedRows ?? statusReadoutRows(statuses, pressure, false)) : [];
  if (!rows.length && !marks.length) return [];
  const out: StatusIcon[] = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    let latest: ActiveStatus | undefined;
    if (row.remaining !== undefined) {
      for (let j = 0; j < statuses.length; j++) {
        const s = statuses[j];
        if (s.id === row.id && s.remaining > 0 && s.stacks > 0 && s.remaining === row.remaining) {
          latest = s;
          break;
        }
      }
    }
    const span = latest?.statusDuration ?? latest?.total;
    const fraction = row.remaining !== undefined && span !== undefined && Number.isFinite(span) && span > 0
      ? Math.max(0, Math.min(1, row.remaining / span)) : undefined;
    out.push({ ...row, fraction });
  }
  for (let i = 0; i < marks.length; i++) {
    const m = marks[i];
    const art = MECHANIC_MARKS[m.id];
    if (art) out.push({ ...art, id: 'mechanic:' + m.id, stacks: m.stacks, remaining: m.remaining, firstExpiry: m.remaining, priority: 0 });
  }
  if (out.length > 1) out.sort((a, b) => a.id.localeCompare(b.id));
  return out;
}
export function layoutStatusIcons(icons:readonly StatusIcon[],orb:{x:number;y:number;radius:number},
  left:number,right:number):StatusIconRect[] {
  const c=STATUS_ICON_VIEW,columns=Math.max(1,Math.min(c.columns,Math.floor((right-left-c.margin*2+c.gap)/(c.size+c.gap))));
  const width=Math.min(columns,icons.length)*(c.size+c.gap)-c.gap;
  const x=Math.max(left+c.margin,Math.min(right-c.margin-width,orb.x-width/2));
  // Bottom row stays nearest Life as effects accumulate upwards.
  return icons.map((icon,i)=>({icon,x:x+(i%columns)*(c.size+c.gap),
    y:orb.y-orb.radius-c.orbClearance-c.size-Math.floor(i/columns)*(c.size+c.gap),w:c.size,h:c.size}));
}

/** Native debuffs have authored silhouettes. Custom entries can supply their
 * own glyph or use the name mnemonic. */
export function drawStatusIcons(ctx:CanvasRenderingContext2D,rects:readonly StatusIconRect[],pixelScale?:number):void {
  if (!rects.length) return;
  const c=STATUS_ICON_VIEW;ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  for(const r of rects){
    const {icon}=r;ctx.fillStyle=c.background;ctx.fillRect(r.x,r.y,r.w,r.h);
    ctx.strokeStyle=icon.color;ctx.lineWidth=1;ctx.strokeRect(r.x+.5,r.y+.5,r.w-1,r.h-1);
    const glyph=statusPresentation(icon)?.glyph;
    const ink=cachedStatusInk(icon.color,c.glyphGround,c.glyphContrast);
    if(icon.subject) drawBuffMark(ctx,{subject:icon.subject,pose:'native',color:ink},r.x+r.w/2,r.y+r.h/2,r.w-5,0,pixelScale);
    else if(glyph){ctx.save();ctx.translate(r.x+3,r.y+1);ctx.scale((r.w-6)/24,(r.h-5)/24);
      ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke(statusInkPath(glyph));ctx.restore();}
    else {const words=icon.label.split(/\s+/);const label=(words.length>1?words.map(w=>[...w][0]).join(''):[...icon.label].slice(0,2).join('')).toUpperCase();
      ctx.fillStyle=ink;ctx.font='bold 10px Verdana';ctx.fillText(label,r.x+r.w/2,r.y+r.h/2-1,r.w-4);}
    // A thin draining track leaves the glyph and the playfield visible.
    if(icon.fraction!==undefined){ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(r.x+2,r.y+r.h-4,r.w-4,2);
      ctx.fillStyle=icon.color;ctx.fillRect(r.x+2,r.y+r.h-4,(r.w-4)*icon.fraction,2);}
    if(icon.stacks>1){ctx.font='bold 9px Verdana';ctx.textAlign='right';ctx.strokeStyle='#070c12';ctx.lineWidth=2.5;
      ctx.strokeText(String(icon.stacks),r.x+r.w-1,r.y+5);ctx.fillStyle=c.ink;ctx.fillText(String(icon.stacks),r.x+r.w-1,r.y+5);ctx.textAlign='center';}
  }ctx.restore();
}
/** Qualitative rules come from the actual definition, not invented damage
 * forecasts or unscaled base percentages masquerading as live magnitudes. */
export function statusIconDetails(icon:StatusIcon):string[] {
  const def:Partial<StatusDef>=STATUS_DEFS[icon.id]??{},lines:string[]=[];
  if(icon.detail)lines.push(icon.detail);
  if(def.forbidsTags?.length)lines.push('Cannot use '+def.forbidsTags.join(' / ')+' skills');
  if(def.invertMove)lines.push('Movement direction reversed');
  if(def.interruptChance)lines.push('Skills may fizzle and briefly stun you');
  if(def.scrambleChance)lines.push('Skills may trigger a different ready skill');
  if(def.buildup)lines.push('At full stacks: '+(STATUS_DEFS[def.buildup.into]?.label??def.buildup.into));
  for(const mod of def.mods??[])if(mod.value!==0)lines.push((STAT_DEFS[mod.stat]?.label??mod.stat)+(mod.value<0?' reduced':' increased'));
  if(!lines.length)lines.push('Active debuff');
  return [...new Set(lines)];
}
/** Exactly one bounded hover card; returns its bounds for the HUD's hit ledger. */
export function drawStatusIconHover(ctx:CanvasRenderingContext2D,hover:StatusIconHover):{x:number;y:number;w:number;h:number}|undefined {
  const c=STATUS_ICON_VIEW,{rect,left,right}=hover,{icon}=rect;
  const width=Math.min(c.cardWidth,right-left-c.margin*2),inner=width-16;
  if(inner<40)return;
  ctx.save();ctx.font='11px Verdana';ctx.textAlign='left';ctx.textBaseline='alphabetic';
  const canCache = !!ctx.canvas;
  const wrap=(line:string): readonly string[] => {
    const key = canCache ? `${inner}|${line}` : '';
    if (canCache) {
      const hit = statusWrapCache.get(key);
      if (hit) return hit;
    }
    const rows:string[]=[];let row='';
    for(const word of line.split(' ')){
      if(row && ctx.measureText(row+' '+word).width>inner){rows.push(row);row='';}
      row+=(row?' ':'')+word;
    }
    if(row)rows.push(row);
    if (canCache) {
      if (statusWrapCache.size >= 256) statusWrapCache.delete(statusWrapCache.keys().next().value!);
      statusWrapCache.set(key, rows);
    }
    return rows;
  };
  const clock=statusReadoutTime(icon);
  const lines=[...wrap(icon.label+(icon.stacks>1?' ×'+icon.stacks:'')),
    clock+(clock?(icon.firstExpiry!==icon.remaining?' until first / last expiry':' remaining'):'Duration unavailable'),
    ...statusIconDetails(icon).flatMap(wrap)];
  const budget=Math.max(2,Math.floor((rect.y-c.margin-24)/c.lineHeight));
  const shown=lines.length>budget?[...lines.slice(0,budget-1),'…']:lines;
  const height=shown.length*c.lineHeight+24;
  const x=Math.max(left+c.margin,Math.min(right-c.margin-width,rect.x+rect.w/2-width/2)),y=Math.max(c.margin,rect.y-height-6);
  ctx.fillStyle='rgba(12,16,20,.88)';ctx.fillRect(x,y,width,height);
  ctx.strokeStyle=icon.color;ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,width-1,height-1);
  for(let i=0;i<shown.length;i++){ctx.fillStyle=i===0?icon.color:c.ink;ctx.fillText(shown[i],x+8,y+17+i*c.lineHeight,inner);}
  if(icon.fraction!==undefined){ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(x+8,y+height-9,inner,3);
    ctx.fillStyle=icon.color;ctx.fillRect(x+8,y+height-9,inner*icon.fraction,3);}
  ctx.restore();return {x,y,w:width,h:height};
}
