import { BRANCH_CUE } from '../render/vis/branchArt';
import { hash01 } from '../engine/hash';
import type { TreeGraph } from '../engine/skilltree';
import { valueNoise } from '../render/vis/color';
import { currentInterfaceTokens } from './interfaceStyle';
import { makeVeilRenderer, veilPalette } from './passiveEntrance';

const paper = { pixels: 138000, maxWidth: 700, opacity: .83, seed: 173 };
const clamp = (n:number) => Math.max(0, Math.min(1, n));
type Point = { x:number; y:number };

/** The boundary lies between sealed and reachable nodes, never at an
 * assumed left/right split. A cross-linked node with an open route stays
 * clear. Work in graph space so the fibres travel with the chart. */
export function branchMargin(graph:TreeGraph, sealed:ReadonlySet<string>) {
  const closed:Point[] = [], open:Point[] = [{x:0,y:0}];
  for (const n of graph.nodes.values()) (sealed.has(n.id) ? closed : open).push(n);
  const distance = (x:number,y:number,group:Point[]) => {
    let d = Infinity;
    for (const p of group) d = Math.min(d,(p.x-x)**2+(p.y-y)**2);
    return Math.sqrt(d);
  };
  return (x:number,y:number,tear:number) => {
    const a=distance(x,y,closed), b=distance(x,y,open);
    return (b-a)*.5+tear*clamp((Math.min(a,b)-20)/30);
  };
}

function cutSheet(graph:TreeGraph, sealed:Set<string>, width:number, height:number) {
  const sheet = document.createElement('canvas');
  sheet.width = width; sheet.height = height;
  const ctx = sheet.getContext('2d')!;
  const img = ctx.createImageData(width,height);
  const ink = new Uint32Array(img.data.buffer);
  const palette = veilPalette(currentInterfaceTokens());
  const margin=branchMargin(graph,sealed);
  const {minX,minY,w,h} = graph.box;
  const step = w/width;
  for (let j=0;j<height;j++) {
    const y=minY+(j+.5)*h/height;
    for (let i=0;i<width;i++) {
      const x=minX+(i+.5)*step;
      const grain=hash01(i,j,paper.seed)-.5;
      // Perturb the torn margin away from the sockets and from the root.
      const pulp=valueNoise(x/66,y/66,paper.seed)-.5;
      const tooth=valueNoise(x/13,y/13,paper.seed+1)-.5;
      const inset=margin(x,y,62*pulp+22*tooth+8*grain);
      if (inset<=0) continue;
      const rim=clamp(1-inset/(3*step));
      const fibre=valueNoise(x/26,y/4,paper.seed+2)-.5;
      const tone=Math.round(129+27*pulp+18*tooth+17*grain+12*fibre+86*rim);
      const shade=palette[Math.min(255,tone)];
      ink[j*width+i]=(shade&0x00ffffff)|(Math.round(255*clamp(inset/step))<<24);
    }
  }
  ctx.putImageData(img,0,0);
  return sheet;
}

interface Layer {
  svg:SVGSVGElement;
  ctx:CanvasRenderingContext2D;
  sheet:HTMLCanvasElement;
  sealed:Set<string>;
  graph:TreeGraph;
  owner:object;
  tokens:ReturnType<typeof currentInterfaceTokens>;
  raf?:number;
  paint?:(ms:number)=>void;
}

function settle(layer:Layer) {
  const {ctx,sheet}=layer;
  if (layer.raf) cancelAnimationFrame(layer.raf);
  layer.raf=undefined;
  layer.paint=undefined;
  ctx.clearRect(0,0,sheet.width,sheet.height);
  ctx.save();
  ctx.globalAlpha=paper.opacity;
  ctx.drawImage(sheet,0,0);
  ctx.restore();
}

/** One non-interactive underlay per visible chart. The entrance film runs
 * backwards on commitment. Subsequent presses only brighten the dry sheet. */
export class BranchVeil {
  readonly duration = BRANCH_CUE.paper;
  private layers = new WeakMap<HTMLElement,Layer>();
  // A visible, uncommitted chart is distinct from a page just opened.
  // Observe the authoritative graph, regardless of how a choice arrived.
  private views = new WeakMap<HTMLElement,{owner:object;graph:TreeGraph}>();

  hide(panel:HTMLElement) {
    this.views.delete(panel);
    this.dropLayer(panel);
  }

  private dropLayer(panel:HTMLElement) {
    const layer=this.layers.get(panel);
    if (!layer) return;
    if (layer.raf) cancelAnimationFrame(layer.raf);
    layer.ctx.canvas.parentElement?.remove();
    this.layers.delete(panel);
  }

  sync(panel:HTMLElement,owner:object,graph:TreeGraph,sealed:Set<string>,spent:readonly string[],visible:boolean) {
    const svg=panel.querySelector<SVGSVGElement>('.st-svg');
    const old=this.layers.get(panel);
    if (!svg||!visible) return this.hide(panel);
    const view=this.views.get(panel);
    const continuing=view?.owner===owner&&view.graph===graph;
    if (!continuing) this.views.set(panel,{owner,graph});
    if (!sealed.size) return this.dropLayer(panel);
    const tokens=currentInterfaceTokens();
    const same=old && old.graph===graph && old.owner===owner && old.tokens===tokens &&
      old.sealed.size===sealed.size && [...sealed].every(id=>old.sealed.has(id));
    if (old && same) {
      // A ledger refresh may have replaced the SVG while the veil is moving.
      if (old.svg!==svg) {
        svg.prepend(old.ctx.canvas.parentElement!);
        old.svg=svg;
      }
      return;
    }
    // Only a newly excluded branch grows paper. Saved builds, owner
    // changes, refunds and wardrobe refreshes restore their resting state.
    const origin=continuing && spent.find(id=>{
      for (const key of graph.nodes.get(id)?.excludes??[]) {
        if (sealed.has(key)&&!old?.sealed.has(key)) return true;
      }
      return false;
    });
    this.dropLayer(panel);
    const {minX,minY,w,h}=graph.box;
    const ratio=Math.min(1,paper.maxWidth/Math.max(w,h),Math.sqrt(paper.pixels/(w*h)));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(w*ratio));
    canvas.height=Math.max(1,Math.round(h*ratio));
    const ctx=canvas.getContext('2d');
    if (!ctx) return;
    const wrap=document.createElementNS('http://www.w3.org/2000/svg','foreignObject');
    wrap.setAttribute('pointer-events','none');
    wrap.setAttribute('aria-hidden','true');
    for(const [k,v] of Object.entries({x:minX,y:minY,width:w,height:h})) wrap.setAttribute(k,String(v));
    canvas.dataset.branchPaper='';
    canvas.style.cssText='width:100%;height:100%;display:block;pointer-events:none';
    wrap.append(canvas);
    svg.prepend(wrap);
    const sheet=cutSheet(graph,sealed,canvas.width,canvas.height);
    const layer={svg,ctx,sheet,sealed,graph,owner,tokens};
    this.layers.set(panel,layer);
    if (origin) this.animate(layer,origin,true,old?.sheet);
    else settle(layer);
  }

  close(panel:HTMLElement,from:string) {
    const layer=this.layers.get(panel);
    if (layer) this.animate(layer,from,false);
  }

  private animate(layer:Layer,from:string,commit:boolean,under?:HTMLCanvasElement) {
    const {ctx,graph,sheet}=layer;
    const {width:w,height:h}=sheet;
    settle(layer);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const film=document.createElement('canvas');
    film.width=w;film.height=h;
    const origin=graph.nodes.get(from);
    const {minX,minY,w:gw,h:gh}=graph.box;
    const erode=makeVeilRenderer(film,film.getContext('2d')!,{
      x:((origin?.x??0)-minX)/gw,y:((origin?.y??0)-minY)/gh,rx:.18,ry:.25,
    });
    layer.paint=(ms:number)=>{
      const t=clamp(ms/this.duration);
      if (t>=1 || !layer.svg.isConnected) return settle(layer);
      erode(.98-.98*clamp(t/.79));
      ctx.clearRect(0,0,w,h);
      ctx.save();
      ctx.drawImage(film,0,0);
      ctx.globalCompositeOperation='source-in';
      ctx.drawImage(sheet,0,0);
      ctx.globalCompositeOperation='source-atop';
      ctx.globalAlpha=.68*Math.sin(t*Math.PI);
      ctx.drawImage(film,0,0);
      ctx.globalAlpha=(commit ? .14 : .28)*Math.sin(t*Math.PI);
      ctx.fillStyle=layer.tokens['--inv-light'];
      ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation='destination-in';
      ctx.globalAlpha=paper.opacity;
      ctx.fillRect(0,0,w,h);
      if (!commit||under) {
        ctx.globalCompositeOperation='destination-over';
        ctx.globalAlpha=paper.opacity*(1-clamp((t-.77)/.23));
        ctx.drawImage(under??sheet,0,0);
      }
      ctx.restore();
    };
    layer.paint(0);
    const start=performance.now();
    const tick=()=>{
      layer.paint?.(performance.now()-start);
      if (layer.paint) layer.raf=requestAnimationFrame(tick);
    };
    layer.raf=requestAnimationFrame(tick);
  }

  frame(panel:HTMLElement,ms:number) { this.layers.get(panel)?.paint?.(ms); }
}
