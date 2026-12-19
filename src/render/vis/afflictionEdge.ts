import { RimLayout, rimCost, type RimSeat } from './rimLayout';
import { AFFLICTION_CUE_CFG as C, RIM_TIMING, AMBIENT_WEIGHT, familyRim, afflictionMotif, type AfflictionMotif, type AfflictionOverlayMode } from '../../data/afflictionCues';
import type { AfflictionPressure } from '../../engine/afflictionPressure';
import type { ActiveFx } from '../screenFx';
import { hexToRgb, shade } from './color';
import { drawEdgeOverlay, qFrac } from './overlays';
import { drawMetalSpike, metalSpikePalette } from './metalSpikes';

import { drawRimMaterial } from './rimMaterials';

export interface AfflictionLayer {
  seats?: RimSeat[];
  ambient?: boolean;
  previous?: {layer:AfflictionLayer; weight:number};
  detail?: ActiveFx['detail'];
  reveal?: number;
  stackFraction?: number;
  key: string; family: string; color: string; sources: string[];
  profile: AfflictionMotif;
  pressure: number; severity: number; alpha: number; floor: number; reach: number;
}
export interface AfflictionEdge { layers: AfflictionLayer[]; seconds: number; }
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const fract = (v: number) => v - Math.floor(v);
const seedOf = (s: string) => { let n = 0; for (const c of s) n = (Math.imul(n, 31) + c.charCodeAt(0)) | 0; return (n >>> 0) / 4294967296; };

/** Each family gets its OWN pressure, palette, motion and silhouette. The
 * budget trims extra intensity equally; it never ranks away weaker effects.
 * Same-family statuses coalesce (burn + scorch); unknown families retain
 * separate colored fallback layers rather than borrowing a dominant hue. */
export function composeAfflictionEdge(fx: ActiveFx[], pressure: AfflictionPressure,
  mode: AfflictionOverlayMode, seconds: number, details=false): AfflictionEdge | undefined {
  if (mode === 'off') return;
  const rows = fx.filter(f => (f.def.kind === 'vignette' || (details && C.specialDetails)) && f.k > 0 && (f.def.intensity ?? 0.6) > 0)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const families = new Map<string, { family: string; color: string; intensity: number; pressure: number; lead: number; detail?: ActiveFx['detail']; stackFraction?: number; sources: string[] }>();
  const seen = new Set<string>();
  const backgrounds=new Set<string>();
  for (const f of rows) {
    if (seen.has(f.id)) continue;
    seen.add(f.id);
    const vignette = f.def.kind === 'vignette';
    const family = vignette ? f.def.motif ?? 'generic' : f.def.kind;
    const key = family === 'generic' || family === 'soft' ? `${family}|${f.color}` : family;
    const intensity = clamp01((f.def.intensity ?? 0.6) * f.k);
    const ownPressure = Object.hasOwn(pressure, f.id) ? Math.max(0, pressure[f.id]) : 0;
    const lead = intensity * (0.15 + Math.min(2, ownPressure));
    const art=details?familyRim(f.id,family):undefined;
    if(art){
      const accent='detail:'+f.id;
      if(vignette)backgrounds.add(key);
      // The first stack should be legible even when the pall is barely
      // visible. The shape carries the count and the wash keeps its gain.
      const gain=!vignette&&f.def.stacksScale ? .76+.24*f.k : f.k;
      // A second fire contributes to the shared bed of sparks. It must
      // never increase the first fire's silhouette or change its hue.
      families.set(accent,{family:accent,color:art.color,pressure:ownPressure,
        intensity:clamp01(.94*gain),lead,detail:f.detail,stackFraction:f.stackFraction,sources:[f.id]});
    }
    if(!vignette)continue; // Frost, stars, reversal and washes have their own renderer.
    const old = families.get(key);
    if (!old) families.set(key, { family, color: f.color, intensity, pressure: ownPressure, lead, detail:f.detail, stackFraction:f.stackFraction, sources: [f.id] });
    else {
      old.stackFraction=Math.max(old.stackFraction??0,f.stackFraction??0);
      old.pressure += ownPressure; old.intensity = Math.max(old.intensity, intensity); old.sources.push(f.id);
      if (lead > old.lead) { old.color = f.color; old.lead = lead; old.detail=f.detail; }
    }
  }
  if (!families.size) return;
  const layers: AfflictionLayer[] = [...families].map(([key, f]) => {
    const ambient=backgrounds.has(key);
    if(ambient)f.intensity*=AMBIENT_WEIGHT[f.family]??1;
    const profile = afflictionMotif(f.family);
    const linear = clamp01((f.pressure - C.pressureStart) / (C.pressureFull - C.pressureStart));
    const severity = linear * linear * (3 - 2 * linear);
    const floor = profile.alphaFloor * f.intensity;
    return { key, ambient, detail:f.detail, stackFraction:f.stackFraction, family: f.family, color: f.color, sources: f.sources, profile, pressure: f.pressure, severity, floor,
      alpha: floor + (profile.alphaCeil * f.intensity - floor) * severity,
      reach: profile.reachQuiet + (profile.reachUrgent - profile.reachQuiet) * severity };
  }).filter(l=>l.alpha>0).sort((a, b) => a.profile.order - b.profile.order || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  const floorSum = rimCost(layers,'floor');
  const extraSum = rimCost(layers,'extra');
  const floorScale = Math.min(1, C.opacityBudget / Math.max(0.001, floorSum));
  const extraScale = Math.min(1, Math.max(0, C.opacityBudget - floorSum) / Math.max(0.001, extraSum));
  for (const f of layers) f.alpha = f.floor * floorScale + (f.alpha - f.floor) * extraScale;
  return { layers, seconds: mode === 'still' ? 0 : seconds };
}

/** Split the authored side art from the aggregate family read at paint
 * time, before fitting either the opacity budget or the occupied spaces. */
export function composeAfflictionPaint(fx:ActiveFx[],pressure:AfflictionPressure,mode:AfflictionOverlayMode,seconds:number){
  return composeAfflictionEdge(fx,pressure,mode,seconds,C.familyDetails);
}

/** Renderer-owned so one seat cannot inherit another player's symptoms.
 * Live weights keep the compositor's pressure calculation. On cleanse, only
 * the last visible paint retreats. No expired status returns to the HUD. */
export class AfflictionRim {
  private readonly layout=new RimLayout();
  private owner?: object;
  private at = 0;
  private readonly tracks = new Map<string,{
    layer:AfflictionLayer; level:number;
    previous?: {layer:AfflictionLayer; age:number};
  }>();

  /** A consumed buildup and its successor may share a home. Allocate it
   * once throughout the crossfade. Concurrent effects still get two seats. */
  private transferBuildups(layers:AfflictionLayer[]):void {
    for(const [key,state] of this.tracks){
      const from=state.layer, into=from.detail?.buildsInto;
      if(!into||layers.some(f=>f.key===key))continue;
      const next=layers.find(f=>f.sources.includes(into));
      const a=from.profile.material?.seats, b=next?.profile.material?.seats;
      if(!next||this.tracks.has(next.key)||!a||!b||a.length!==b.length||a.some((y,i)=>y!==b[i]))continue;
      this.tracks.delete(key);
      this.layout.transfer(key,next.key);
      this.tracks.set(next.key,{layer:next,level:state.level,previous:{layer:from,age:0}});
    }
  }
  get active(){ return this.tracks.size>0; }

  sample(owner:object, t:number, edge:AfflictionEdge|undefined, mode:AfflictionOverlayMode):AfflictionEdge|undefined {
    const dt=t-this.at;
    if(owner!==this.owner || dt<0 || dt>1 || mode!=='gentle') {this.tracks.clear();this.layout.clear()}
    this.owner=owner;
    this.at=t;
    if(mode==='off')return;
    if(mode==='still'){
      if(edge)this.layout.arrange(edge.layers,1);
      return edge;
    }
    if(!edge&&!this.active)return;
    const layers=edge?.layers??[];
    this.transferBuildups(layers);
    for(const f of layers){
      if(!f.profile.material&&!f.ambient)continue;
      const old=this.tracks.get(f.key);
      const level=old?Math.min(1,old.level+dt/RIM_TIMING.enter):.16;
      // Ease geometry on a stack change. The status icon still shows the
      // exact count immediately. Never smooth intensity past the budget.
      if(old){
        const blend=1-Math.exp(-18*dt);
        const prev=old.layer;
        old.level=level;
        let detail=f.detail;
        for(const key of ['escape','windowOpen','bank'] as const){
          const value=detail?.[key];
          if(value!==undefined)detail={...detail,[key]:value+((prev.detail?.[key]??0)-value)*(1-blend)};
        }
        old.layer={...f,detail,
          reach:prev.reach+(f.reach-prev.reach)*blend,
          stackFraction:f.stackFraction===undefined?undefined:
            (prev.stackFraction??0)+(f.stackFraction-(prev.stackFraction??0))*blend};
      }else this.tracks.set(f.key,{layer:f,level});
    }
    if(!this.active)return edge;
    const drawn=layers.filter(f=>!f.profile.material&&!f.ambient);
    for(const [key,state] of this.tracks){
      if(!layers.some(f=>f.key===key)){
        state.level-=dt/(state.layer.detail?.contact ? RIM_TIMING.contactRelease : RIM_TIMING.release);
        if(state.level<=0){this.tracks.delete(key);continue;}
      }
      const k=state.level*state.level*(3-2*state.level);
      const draw:AfflictionLayer={...state.layer,reveal:k,alpha:state.layer.alpha*k,reach:state.layer.reach*(state.layer.ambient&&state.layer.profile.gesture==='vignette'?1:.52+.48*k)};
      if(state.previous){
        state.previous.age+=dt;
        const u=clamp01(state.previous.age/RIM_TIMING.enter);
        if(u>=1)state.previous=undefined;
        else draw.previous={layer:state.previous.layer,weight:1-u*u*(3-2*u)};
      }
      drawn.push(draw);
    }
    // Retreating materials still share the live opacity budget.
    const total=rimCost(drawn);
    if(total>C.opacityBudget)for(let i=0;i<drawn.length;i++){
      drawn[i]={...drawn[i],alpha:drawn[i].alpha*C.opacityBudget/total};
    }
    // A retiring wash must stay behind new attachments.
    if(drawn.some(f=>f.ambient))drawn.sort((a,b)=>a.profile.order-b.profile.order);
    this.layout.arrange(drawn,dt);
    return drawn.length?{layers:drawn,seconds:t}:undefined;
  }
}

/** Full material-specific layers, no tiny representative badges or blended
 * wash. Paint haze first so green poison cannot recolor blood or kindling. */
export function drawAfflictionLayers(ctx: CanvasRenderingContext2D, w: number, h: number, edge: AfflictionEdge): void {
  // Still mode and isolated previews use a deterministic, settled fit.
  if(!C.fixedSeats&&edge.layers.some(l=>l.profile.material&&!l.seats)){
    new RimLayout().arrange(edge.layers,1);
  }
  for (const layer of edge.layers) {
    const prior=layer.previous;
    if(!prior){drawAfflictionLayer(ctx,w,h,layer,edge.seconds);continue}
    // Both paints draw against one seat and one opacity allowance.
    drawAfflictionLayer(ctx,w,h,{...prior.layer,seats:layer.seats,
      reach:layer.reach,alpha:layer.alpha*prior.weight},edge.seconds);
    drawAfflictionLayer(ctx,w,h,{...layer,alpha:layer.alpha*(1-prior.weight)},edge.seconds);
  }
}

/** Exported for isolated pixel/motion checks of each real painter. */
export function drawAfflictionLayer(ctx: CanvasRenderingContext2D, w: number, h: number, f: AfflictionLayer, seconds: number): void {
  if (w <= 0 || h <= 0 || f.alpha <= 0) return;
  const short = Math.min(w, h), P = f.profile, seed = seedOf(f.key);
  const clock = seconds / Math.max(1, P.period);
  const reach = Math.min(short * C.sideBand, short * f.reach);
  ctx.save(); ctx.fillStyle = f.color; ctx.strokeStyle = f.color; ctx.lineCap = 'round';
  if (P.gesture === 'vignette') {
    const [r, g, b] = hexToRgb(f.color), inner = qFrac(f.reach);
    // Actual poison green encroaches as POISON grows; no color mixing with
    // fire/blood/life. Only alpha breathes; the baked shape does not churn.
    const breath = 0.96 + 0.04 * Math.sin(clock * Math.PI * 2 + seed * 6);
    drawEdgeOverlay(ctx, w, h, { key: `affliction|${f.color}|${inner}`, innerFrac: inner,
      stops: [[0, `rgba(${r},${g},${b},0)`], [0.55, `rgba(${r},${g},${b},0.38)`], [1, `rgba(${r},${g},${b},1)`]] }, f.alpha * breath);
  } else if (P.gesture === 'spike') {
    const palette = metalSpikePalette(f.color);
    ctx.globalAlpha = f.alpha;
    // Each edge has its own fixed seats. All shards point into the view;
    // a narrow clip protects combat even with custom reach/angle settings.
    for (let side = 0; side < 4; side++) {
      const span = side < 2 ? h : w;
      ctx.save();
      if (side === 1) { ctx.translate(w, h); ctx.rotate(Math.PI); }
      if (side === 2) { ctx.translate(w, 0); ctx.rotate(Math.PI / 2); }
      if (side === 3) { ctx.translate(0, h); ctx.rotate(-Math.PI / 2); }
      ctx.beginPath(); ctx.rect(0, 0, short * C.sideBand, span); ctx.clip();
      for (let i = 0; i < P.count; i++) {
        const scatter = fract(i * 0.618 + side * 0.27 + seed);
        const y = span * (i + 0.3 + scatter * 0.4) / Math.max(1, P.count);
        const motion = 1 + (P.spikeBreath ?? 0.045) * Math.sin(clock * Math.PI * 2 + i + side);
        const length = reach * (0.65 + scatter * 0.35) * motion;
        ctx.save(); ctx.translate(reach * (P.spikeInset ?? 0.12), y);
        ctx.rotate((scatter - 0.5) * (P.spikeLean ?? 0.32));
        drawMetalSpike(ctx, length, length * (P.spikeWidth ?? 0.14), palette); ctx.restore();
      }
      ctx.restore();
    }
  } else if (P.gesture === 'clasp') {
    ctx.globalAlpha = f.alpha; ctx.lineWidth = 1.4 + 1.8 * f.severity;
    // Corner-bound, slowly tightening hooks: distinct from poison's fog.
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      ctx.save(); ctx.translate(sx < 0 ? 0 : w, sy < 0 ? 0 : h); ctx.scale(-sx, -sy);
      for (let i = 0; i < P.count; i++) {
        const d = 10 + i * 10, len = reach * (1 - i * 0.14);
        const curl = len * (0.12 + 0.025 * Math.sin(clock * Math.PI * 2 + i));
        ctx.beginPath(); ctx.moveTo(d, d + len); ctx.lineTo(d, d); ctx.lineTo(d + len, d);
        ctx.lineTo(d + len - curl, d + curl); ctx.stroke();
      }
      ctx.restore();
    }
  } else {
    // Explicit side clips keep material sprites out of combat on any aspect.
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side < 0 ? 0 : w, 0); ctx.scale(-side, 1);
      ctx.beginPath(); ctx.rect(0, 0, short * C.sideBand, h); ctx.clip();
      if (P.gesture === 'material' && P.material) {
        drawRimMaterial(ctx,P.material,f.color,f.alpha,reach,h,side,clock,f.stackFraction??0,f.severity,f.detail,f.reveal,f.seats);
      } else if (P.gesture === 'arc') {
        ctx.lineWidth = 1.7;
        for (let i = 0; i < P.count; i++) {
          const phase = fract(clock + seed + i * .381 + side * .21);
          const y = h * (i + .5) / P.count, size = reach * (.65 + .2 * Math.sin(phase * Math.PI * 2));
          ctx.globalAlpha = f.alpha * (.65 + .35 * Math.cos(phase * Math.PI * 2));
          ctx.beginPath(); ctx.moveTo(0, y + size * .4); ctx.lineTo(size * .48, y);
          ctx.lineTo(size * .4, y + size * .18); ctx.lineTo(size, y - size * .2);
          ctx.moveTo(size * .48, y); ctx.lineTo(size * .57, y - size * .23); ctx.stroke();
        }
      } else if (P.gesture === 'drip') {
        for (let i = 0; i < P.count; i++) {
          const phase = fract(clock + i * 0.381 + seed + (side > 0 ? 0.23 : 0));
          const x = 5 + reach * (0.12 + 0.75 * fract(i * 0.618 + seed));
          const y = h * (0.01 + i * 0.125 + (side > 0 ? 0.04 : 0));
          const len = short * (0.018 + f.severity * 0.055) * (0.55 + phase * 1.5);
          const r = (2 + f.severity * 3.2) * (0.8 + fract(i * 0.71) * 0.4);
          const fade = Math.pow(Math.sin(phase * Math.PI), 0.7);
          ctx.globalAlpha = f.alpha * fade;
          // Viscous trail feeds a rounded pendant drop, drawn filled in blood.
          ctx.beginPath(); ctx.moveTo(x - r * 0.28, y);
          ctx.bezierCurveTo(x - r * 0.5, y + len * 0.7, x - r, y + len * 0.86, x - r, y + len);
          ctx.bezierCurveTo(x - r, y + len + r * 1.8, x + r, y + len + r * 1.8, x + r, y + len);
          ctx.bezierCurveTo(x + r, y + len * 0.85, x + r * 0.4, y + len * 0.4, x + r * 0.28, y);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = shade(f.color, 0.3); ctx.lineWidth = 0.7;
          ctx.globalAlpha = f.alpha * fade * 0.45;
          ctx.beginPath(); ctx.moveTo(x - r * 0.25, y + len * 0.6); ctx.lineTo(x - r * 0.35, y + len); ctx.stroke();
        }
      } else if (P.gesture === 'ember') {
        // A few tongues lick the rim, with loose kindling rising independently.
        for (let i = 0; i < Math.ceil(P.count / 3); i++) {
          const sway = Math.sin(clock * Math.PI * 2 + i * 1.7 + seed * 8);
          const base = h * (0.53 + i * 0.15), tall = short * (0.025 + f.severity * 0.065) * (0.8 + i * 0.08);
          const x = reach * (0.07 + i * 0.09), width = reach * 0.32;
          ctx.globalAlpha = f.alpha * 0.5;
          ctx.beginPath(); ctx.moveTo(x - width, base);
          ctx.bezierCurveTo(x + width * 1.8, base - tall * 0.2, x - width * 0.2, base - tall * 0.6, x + width * (0.8 + sway * 0.18), base - tall);
          ctx.bezierCurveTo(x + width * 0.2, base - tall * 0.38, x + width * 1.3, base - tall * 0.1, x + width, base);
          ctx.closePath(); ctx.fill();
        }
        for (let i = 0; i < P.count; i++) {
          const phase = fract(clock + i * 0.618 + seed + (side > 0 ? 0.3 : 0));
          const x = reach * (0.18 + fract(i * 0.39 + seed) * 0.65) + Math.sin(phase * 6 + i) * reach * 0.07;
          const y = h * (0.96 - phase * 0.82);
          const r = 0.9 + f.severity * 1.8 + fract(i * 0.73);
          ctx.globalAlpha = f.alpha * Math.sin(phase * Math.PI);
          ctx.fillStyle = i % 3 ? f.color : shade(f.color, 0.55);
          ctx.beginPath(); ctx.moveTo(x, y - r * 2); ctx.lineTo(x + r, y);
          ctx.lineTo(x, y + r * 2); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = f.color; ctx.lineWidth = 0.8; ctx.globalAlpha *= 0.4;
          ctx.beginPath(); ctx.moveTo(x, y + r * 2); ctx.lineTo(x - 1, y + r * 7); ctx.stroke();
        }
        ctx.fillStyle = f.color;
      } else {
        ctx.globalAlpha = f.alpha; ctx.lineWidth = 1.4;
        for (let i = 0; i < P.count; i++) {
          const y = h * (0.16 + i * 0.14) + Math.sin(clock * Math.PI * 2 + seed * 6 + i) * 3;
          ctx.beginPath(); ctx.moveTo(3, y - 9); ctx.quadraticCurveTo(reach, y, 3, y + 9); ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
  ctx.restore();
}
