import { hash01 } from '../engine/hash';
import { valueNoise } from '../render/vis/color';

const PAPER = {
  pixelBudget: 144_000, maxSide: 840, seed: 173,
  fieldPitch: 4, sitesAcross: 3, firstPuncture: .24, stagger: .23, travel: .45,
  coarseTear: .19, fineTear: .032, edgeWidth: 2,
};
interface Aperture { x: number; y: number; rx: number; ry: number }

/** Each texel has a fixed time of loss and a fixed paper grain. Advancing the
 * cut only removes material. The tree, its camera and its nodes stay native. */
function makeParchment(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, art: Aperture) {
  const w = canvas.width, h = canvas.height, pixels = ctx.createImageData(w,h);
  const rgba = new Uint32Array(pixels.data.buffer);
  const grain = new Uint8Array(w*h), arrival = new Uint8Array(w*h);
  const columns = Math.max(2,Math.round(PAPER.sitesAcross * Math.sqrt(w/h)));
  const rows = Math.max(2,Math.round(PAPER.sitesAcross * Math.sqrt(h/w)));
  const sites = Array.from({ length: columns * rows }, (_,i) => ({
    x: i%columns + .18 + .64*hash01(i,0,PAPER.seed),
    y: Math.floor(i/columns) + .18 + .64*hash01(i,1,PAPER.seed),
    at: PAPER.firstPuncture + PAPER.stagger*hash01(i,2,PAPER.seed),
  }));

  // Sample the active Wardrobe into a small lookup strip once per fit. Both
  // the exposed fibres and the printed face use the same paper stock.
  const style = getComputedStyle(canvas);
  const strip = document.createElement('canvas');
  strip.width = 256; strip.height = 1;
  const swatch = strip.getContext('2d')!;
  const ramp = swatch.createLinearGradient(0,0,256,0);
  ramp.addColorStop(0,style.color);
  ramp.addColorStop(.80,style.outlineColor);
  ramp.addColorStop(1,style.borderTopColor);
  swatch.fillStyle = ramp;
  swatch.fillRect(0,0,256,1);
  const palette = new Uint32Array(swatch.getImageData(0,0,256,1).data.buffer);

  // Distances and broad mottling change slowly across adjacent fibres. Sample
  // them on a coarse lattice, reserving the full resolution for the torn edge.
  const pitch = PAPER.fieldPitch, gridW = Math.ceil(w/pitch)+1, gridH = Math.ceil(h/pitch)+1;
  const losses = new Float32Array(gridW*gridH), mottles = new Float32Array(gridW*gridH);
  const scale = Math.min(w,h);
  for (let gy=0; gy<gridH; gy++) {
    const y = gy*pitch, v = (y+.5)/h;
    for (let gx=0; gx<gridW; gx++) {
      const x = gx*pitch, u = (x+.5)/w, i = gy*gridW+gx;
      const radius = Math.sqrt(((u-art.x)/art.rx)**2 + ((v-art.y)/art.ry)**2);
      let loss = .025 + .19*Math.min(1,radius) + .53*Math.max(0,radius-1);
      for (const site of sites) {
        const dx = u*columns-site.x, dy = v*rows-site.y;
        loss = Math.min(loss,site.at + PAPER.travel*Math.sqrt(dx*dx+dy*dy));
      }
      mottles[i] = valueNoise(x/scale*11,y/scale*11,PAPER.seed);
      losses[i] = loss + (mottles[i]-.5)*PAPER.coarseTear;
    }
  }
  let lastLoss = 1;
  for (let y=0; y<h; y++) {
    const row = Math.floor(y/pitch)*gridW, fy = (y%pitch)/pitch;
    for (let gx=0; gx<gridW-1; gx++) {
      const j = row+gx;
      const left = losses[j] + fy*(losses[j+gridW]-losses[j]);
      const right = losses[j+1] + fy*(losses[j+gridW+1]-losses[j+1]);
      const light = mottles[j] + fy*(mottles[j+gridW]-mottles[j]);
      const shade = mottles[j+1] + fy*(mottles[j+gridW+1]-mottles[j+1]);
      const fibre = hash01(gx,y,PAPER.seed+1);
      const first = gx*pitch, stop = Math.min(w,first+pitch);
      for (let x=first; x<stop; x++) {
        const fx = (x-first)/pitch, i = y*w+x;
        const pulp = light + fx*(shade-light), fleck = hash01(x,y,PAPER.seed+2);
        const loss = left + fx*(right-left) + (fibre-.5)*PAPER.fineTear + (fleck-.5)*.016;
        const cut = Math.round(Math.max(.012,Math.min(.985,loss))*255);
        arrival[i] = cut;
        lastLoss = Math.max(lastLoss,cut);
        const contour = Math.abs(pulp*5 - Math.round(pulp*5));
        grain[i] = Math.max(0,Math.min(201,69 + pulp*72 + fibre*25 + fleck*28 - (contour<.035 ? 22 : 0)));
      }
    }
  }
  let previous = -1;
  return (progress: number) => {
    const cut = Math.round(progress * (lastLoss+1));
    if (previous === cut) return;
    previous = cut;
    for (let i=0; i<rgba.length; i++) {
      const left = arrival[i]-cut, tone = grain[i];
      rgba[i] = left<=0 ? 0 : palette[left<=PAPER.edgeWidth ? 207+(tone>>3) : tone];
    }
    ctx.putImageData(pixels,0,0);
  };
}

export function openPassiveFilm(panel: HTMLElement, signal: AbortSignal): Animation | undefined {
  const viewport = panel.querySelector<HTMLElement>('.tree-viewport');
  if (!viewport) return;
  const veil = document.createElement('canvas');
  veil.className = 'passive-entrance';
  veil.setAttribute('aria-hidden','true');
  const ctx = veil.getContext('2d');
  if (!ctx) return;
  viewport.append(veil);
  const film = veil.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === 'passive-first-open');
  if (!film) { veil.remove(); return; }

  const svg = viewport.querySelector('#tree-svg');
  let portrait: Element | null = null, fitKey = '';
  let paint: ((progress: number) => void) | undefined;
  const fit = () => {
    portrait = svg?.querySelector('.passive-tree-art-image') ?? null;
    const image = portrait?.getBoundingClientRect(), box = viewport.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const ratio = Math.min(1,PAPER.maxSide/Math.max(box.width,box.height),Math.sqrt(PAPER.pixelBudget/(box.width*box.height)));
    const width = Math.max(1,Math.round(box.width*ratio)), height = Math.max(1,Math.round(box.height*ratio));
    const art = image?.width && image.height ? {
      x:(image.x+image.width/2-box.x)/box.width, y:(image.y+image.height/2-box.y)/box.height,
      rx:.54*image.width/box.width, ry:.54*image.height/box.height,
    } : {x:.5,y:.5,rx:.16,ry:.18};
    const key = [width,height,art.x,art.y,art.rx,art.ry].join('|');
    if (key === fitKey) return;
    fitKey = key;
    veil.width = width; veil.height = height;
    paint = makeParchment(veil,ctx,art);
    paint(Number(film.effect?.getComputedTiming().progress ?? 0));
  };
  fit();
  let frame = 0;
  const draw = () => {
    paint?.(Number(film.effect?.getComputedTiming().progress ?? 0));
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  const size = new ResizeObserver(fit);
  size.observe(viewport);
  const skip = () => film.finish();
  for (const event of ['pointerdown','wheel','keydown']) panel.addEventListener(event, skip, { capture:true, passive:true, signal });
  const mount = new MutationObserver(() => {
    if (!veil.isConnected) film.cancel();
    else if ((svg?.querySelector('.passive-tree-art-image') ?? null) !== portrait) fit();
  });
  mount.observe(panel,{ childList:true });
  if (svg) mount.observe(svg,{ childList:true });
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame); size.disconnect(); mount.disconnect(); veil.remove();
  }, { once:true });
  return film;
}
