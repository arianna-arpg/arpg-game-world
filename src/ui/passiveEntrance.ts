import { hash01 } from '../engine/hash';
import { valueNoise } from '../render/vis/color';
import { currentInterfaceTokens } from './interfaceStyle';

const EROSION = {
  pixelBudget: 144_000, maxSide: 840, seed: 173,
  fieldPitch: 4, sitesAcross: 3, firstPuncture: .24, stagger: .23, travel: .45,
  coarseTear: .19, fineTear: .032, edgeWidth: 2,
};
interface Aperture { x: number; y: number; rx: number; ry: number }

/** The veil uses the same surface and edge colors as the tree frame. */
function veilPalette(tokens: ReturnType<typeof currentInterfaceTokens>): Uint32Array {
  const strip = document.createElement('canvas');
  strip.width = 256; strip.height = 1;
  const swatch = strip.getContext('2d')!;
  const ramp = swatch.createLinearGradient(0,0,256,0);
  ramp.addColorStop(0,tokens['--inv-surface']);
  ramp.addColorStop(.39,tokens['--inv-raised']);
  ramp.addColorStop(1,tokens['--inv-edge']);
  swatch.fillStyle = ramp;
  swatch.fillRect(0,0,256,1);
  return new Uint32Array(swatch.getImageData(0,0,256,1).data.buffer);
}

/** Each texel has a fixed shade and time of loss. The live tree shows through
 * the openings as the overlay erodes. */
function makeVeilRenderer(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, art: Aperture) {
  const w = canvas.width, h = canvas.height, pixels = ctx.createImageData(w,h);
  const rgba = new Uint32Array(pixels.data.buffer);
  const shading = new Uint8Array(w*h), arrival = new Uint8Array(w*h);
  const columns = Math.max(2,Math.round(EROSION.sitesAcross * Math.sqrt(w/h)));
  const rows = Math.max(2,Math.round(EROSION.sitesAcross * Math.sqrt(h/w)));
  const sites = Array.from({ length: columns * rows }, (_,i) => ({
    x: i%columns + .18 + .64*hash01(i,0,EROSION.seed),
    y: Math.floor(i/columns) + .18 + .64*hash01(i,1,EROSION.seed),
    at: EROSION.firstPuncture + EROSION.stagger*hash01(i,2,EROSION.seed),
  }));

  // Sample broad variation on a coarse lattice and keep the cut edge at full resolution.
  const pitch = EROSION.fieldPitch, gridW = Math.ceil(w/pitch)+1, gridH = Math.ceil(h/pitch)+1;
  const losses = new Float32Array(gridW*gridH);
  const scale = Math.min(w,h);
  for (let gy=0; gy<gridH; gy++) {
    const y = gy*pitch, v = (y+.5)/h;
    for (let gx=0; gx<gridW; gx++) {
      const x = gx*pitch, u = (x+.5)/w, i = gy*gridW+gx;
      const radius = Math.sqrt(((u-art.x)/art.rx)**2 + ((v-art.y)/art.ry)**2);
      let loss = .025 + .19*Math.min(1,radius) + .53*Math.max(0,radius-1);
      for (const site of sites) {
        const dx = u*columns-site.x, dy = v*rows-site.y;
        loss = Math.min(loss,site.at + EROSION.travel*Math.sqrt(dx*dx+dy*dy));
      }
      const variation = valueNoise(x/scale*11,y/scale*11,EROSION.seed);
      losses[i] = loss + (variation-.5)*EROSION.coarseTear;
    }
  }
  let lastLoss = 1;
  for (let y=0; y<h; y++) {
    const row = Math.floor(y/pitch)*gridW, fy = (y%pitch)/pitch;
    for (let gx=0; gx<gridW-1; gx++) {
      const j = row+gx;
      const left = losses[j] + fy*(losses[j+gridW]-losses[j]);
      const right = losses[j+1] + fy*(losses[j+gridW+1]-losses[j+1]);
      const seam = hash01(gx,y,EROSION.seed+1);
      const first = gx*pitch, stop = Math.min(w,first+pitch);
      for (let x=first; x<stop; x++) {
        const fx = (x-first)/pitch, i = y*w+x;
        const fleck = hash01(x,y,EROSION.seed+2);
        const loss = left + fx*(right-left) + (seam-.5)*EROSION.fineTear + (fleck-.5)*.016;
        const cut = Math.round(Math.max(.012,Math.min(.985,loss))*255);
        arrival[i] = cut;
        lastLoss = Math.max(lastLoss,cut);
        shading[i] = 92 + 20*(1-y/h) + 10*(1-x/w) + fleck*3;
      }
    }
  }
  let tokens = currentInterfaceTokens(), palette = veilPalette(tokens);
  let previous = -1;
  return (progress: number) => {
    const cut = Math.round(progress * (lastLoss+1));
    const current = currentInterfaceTokens();
    if (current !== tokens) {
      tokens = current;
      palette = veilPalette(tokens);
    } else if (previous === cut) return;
    previous = cut;
    for (let i=0; i<rgba.length; i++) {
      const left = arrival[i]-cut, tone = shading[i];
      rgba[i] = left<=0 ? 0 : palette[left<=EROSION.edgeWidth ? 207+(tone>>3) : tone];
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
    const ratio = Math.min(1,EROSION.maxSide/Math.max(box.width,box.height),Math.sqrt(EROSION.pixelBudget/(box.width*box.height)));
    const width = Math.max(1,Math.round(box.width*ratio)), height = Math.max(1,Math.round(box.height*ratio));
    const art = image?.width && image.height ? {
      x:(image.x+image.width/2-box.x)/box.width, y:(image.y+image.height/2-box.y)/box.height,
      rx:.54*image.width/box.width, ry:.54*image.height/box.height,
    } : {x:.5,y:.5,rx:.16,ry:.18};
    const key = [width,height,art.x,art.y,art.rx,art.ry].join('|');
    if (key === fitKey) return;
    fitKey = key;
    veil.width = width; veil.height = height;
    paint = makeVeilRenderer(veil,ctx,art);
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
  // Controller and assistive activations can send a click without a pointer or key event.
  for (const event of ['pointerdown','wheel','keydown','click']) panel.addEventListener(event, skip, { capture:true, passive:true, signal });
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
