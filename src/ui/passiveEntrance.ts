import { hash01 } from '../engine/hash';
import { valueNoise } from '../render/vis/color';
import { currentInterfaceTokens } from './interfaceStyle';

const EROSION = {
  pixelBudget: 144_000, maxSide: 840, seed: 173,
  fieldPitch: 4, sitesAcross: 3, firstPuncture: .24, stagger: .23, travel: .45,
  coarseTear: .19, fineTear: .032, edgeWidth: 2,
};
interface Aperture { x: number; y: number; rx: number; ry: number }

const paletteCache = new WeakMap<object, Uint32Array>();
let swatchCtx: CanvasRenderingContext2D | null = null;

/** The veil uses the same surface and edge colors as the tree frame. */
export function veilPalette(tokens: ReturnType<typeof currentInterfaceTokens>): Uint32Array {
  const cached = paletteCache.get(tokens);
  if (cached) return cached;
  if (!swatchCtx) {
    const strip = document.createElement('canvas');
    strip.width = 256; strip.height = 1;
    swatchCtx = strip.getContext('2d', { willReadFrequently: true })!;
  }
  swatchCtx.clearRect(0, 0, 256, 1);
  const ramp = swatchCtx.createLinearGradient(0, 0, 256, 0);
  ramp.addColorStop(0, tokens['--inv-surface']);
  ramp.addColorStop(.39, tokens['--inv-raised']);
  ramp.addColorStop(1, tokens['--inv-edge']);
  swatchCtx.fillStyle = ramp;
  swatchCtx.fillRect(0, 0, 256, 1);
  const palette = new Uint32Array(swatchCtx.getImageData(0, 0, 256, 1).data.buffer);
  paletteCache.set(tokens, palette);
  return palette;
}

/** Each texel has a fixed shade and time of loss. The live tree shows through
 * the openings as the overlay erodes. */
export function makeVeilRenderer(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, art: Aperture) {
  const w = canvas.width, h = canvas.height, total = w * h, pixels = ctx.createImageData(w, h);
  const rgba = new Uint32Array(pixels.data.buffer);
  const shading = new Uint8Array(total), arrival = new Uint8Array(total);
  const columns = Math.max(2, Math.round(EROSION.sitesAcross * Math.sqrt(w / h)));
  const rows = Math.max(2, Math.round(EROSION.sitesAcross * Math.sqrt(h / w)));
  const sites = Array.from({ length: columns * rows }, (_, i) => ({
    x: i % columns + .18 + .64 * hash01(i, 0, EROSION.seed),
    y: Math.floor(i / columns) + .18 + .64 * hash01(i, 1, EROSION.seed),
    at: EROSION.firstPuncture + EROSION.stagger * hash01(i, 2, EROSION.seed),
  }));

  // Sample broad variation on a coarse lattice and keep the cut edge at full resolution.
  const pitch = EROSION.fieldPitch, gridW = Math.ceil(w / pitch) + 1, gridH = Math.ceil(h / pitch) + 1;
  const losses = new Float32Array(gridW * gridH);
  const scale = Math.min(w, h);
  for (let gy = 0; gy < gridH; gy++) {
    const y = gy * pitch, v = (y + .5) / h;
    for (let gx = 0; gx < gridW; gx++) {
      const x = gx * pitch, u = (x + .5) / w, i = gy * gridW + gx;
      const radius = Math.sqrt(((u - art.x) / art.rx) ** 2 + ((v - art.y) / art.ry) ** 2);
      let loss = .025 + .19 * Math.min(1, radius) + .53 * Math.max(0, radius - 1);
      for (let s = 0; s < sites.length; s++) {
        const site = sites[s];
        const dx = u * columns - site.x, dy = v * rows - site.y;
        loss = Math.min(loss, site.at + EROSION.travel * Math.sqrt(dx * dx + dy * dy));
      }
      const variation = valueNoise(x / scale * 11, y / scale * 11, EROSION.seed);
      losses[i] = loss + (variation - .5) * EROSION.coarseTear;
    }
  }

  let tokens = currentInterfaceTokens(), palette = veilPalette(tokens);
  const counts = new Uint32Array(256);
  const bucketMinY = new Uint16Array(256);
  bucketMinY.fill(65535);
  const bucketMaxY = new Uint16Array(256);
  const seamSeed = Math.imul(EROSION.seed + 1, 69068069) | 0;
  const fleckSeed = Math.imul(EROSION.seed + 2, 69068069) | 0;
  const invU32 = 1 / 4294967296;
  const invPitch = 1 / pitch, invW = 1 / w, invH = 1 / h;
  const edgeWidth = EROSION.edgeWidth;
  let lastLoss = 1;

  for (let y = 0; y < h; y++) {
    const row = Math.floor(y / pitch) * gridW, fy = (y % pitch) * invPitch;
    const yHash = Math.imul(y, 668265263) | 0;
    const ySeam = (yHash + seamSeed) | 0;
    const yFleck = (yHash + fleckSeed) | 0;
    const rowShade = 92 + 20 * (1 - y * invH);
    const rowOff = y * w;
    for (let gx = 0; gx < gridW - 1; gx++) {
      const j = row + gx;
      const left = losses[j] + fy * (losses[j + gridW] - losses[j]);
      const span = losses[j + 1] + fy * (losses[j + gridW + 1] - losses[j + 1]) - left;
      let hs = (Math.imul(gx, 374761393) + ySeam) | 0;
      hs = Math.imul(hs ^ (hs >>> 13), 1274126177);
      const seamTear = (((hs ^ (hs >>> 16)) >>> 0) * invU32 - .5) * EROSION.fineTear;
      const first = gx * pitch, stop = Math.min(w, first + pitch);
      for (let x = first; x < stop; x++) {
        const fx = (x - first) * invPitch, i = rowOff + x;
        let hf = (Math.imul(x, 374761393) + yFleck) | 0;
        hf = Math.imul(hf ^ (hf >>> 13), 1274126177);
        const fleck = ((hf ^ (hf >>> 16)) >>> 0) * invU32;
        const loss = left + fx * span + seamTear + (fleck - .5) * .016;
        const arr = Math.round(Math.max(.012, Math.min(.985, loss)) * 255);
        arrival[i] = arr;
        if (arr > lastLoss) lastLoss = arr;
        counts[arr]++;
        if (y < bucketMinY[arr]) bucketMinY[arr] = y;
        bucketMaxY[arr] = y;
        shading[i] = rowShade + 10 * (1 - x * invW) + fleck * 3;
        const tone = shading[i];
        rgba[i] = arr <= 0 ? 0 : palette[arr <= edgeWidth ? 207 + (tone >> 3) : tone];
      }
    }
  }

  const offsets = new Uint32Array(257);
  for (let b = 0; b < 256; b++) offsets[b + 1] = offsets[b] + counts[b];
  counts.set(offsets.subarray(0, 256));
  const sortedIdx = new Uint32Array(total);
  for (let i = 0; i < total; i++) sortedIdx[counts[arrival[i]]++] = i;

  let previous = -1;
  return (progress: number) => {
    const cut = Math.round(progress * (lastLoss + 1));
    const current = currentInterfaceTokens();
    const paletteChanged = current !== tokens;
    if (paletteChanged) {
      tokens = current;
      palette = veilPalette(tokens);
    } else if (previous === cut) {
      return;
    }
    if (!paletteChanged && previous < 0 && cut === 0) {
      previous = 0;
      ctx.putImageData(pixels, 0, 0);
      return;
    }
    if (paletteChanged || previous < 0 || cut < previous) {
      previous = cut;
      for (let i = 0; i < total; i++) {
        const left = arrival[i] - cut, tone = shading[i];
        rgba[i] = left <= 0 ? 0 : palette[left <= edgeWidth ? 207 + (tone >> 3) : tone];
      }
      ctx.putImageData(pixels, 0, 0);
      return;
    }
    const prev = previous;
    previous = cut;
    let minY = h, maxY = -1;
    const erodeStart = Math.max(0, prev + 1), erodeEnd = Math.min(255, cut);
    for (let b = erodeStart; b <= erodeEnd; b++) {
      const start = offsets[b], end = offsets[b + 1];
      if (start === end) continue;
      if (bucketMinY[b] < minY) minY = bucketMinY[b];
      if (bucketMaxY[b] > maxY) maxY = bucketMaxY[b];
      for (let k = start; k < end; k++) rgba[sortedIdx[k]] = 0;
    }
    const edgeStart = Math.max(cut + 1, prev + 1 + edgeWidth), edgeEnd = Math.min(255, cut + edgeWidth);
    for (let b = edgeStart; b <= edgeEnd; b++) {
      const start = offsets[b], end = offsets[b + 1];
      if (start === end) continue;
      if (bucketMinY[b] < minY) minY = bucketMinY[b];
      if (bucketMaxY[b] > maxY) maxY = bucketMaxY[b];
      for (let k = start; k < end; k++) {
        const idx = sortedIdx[k];
        rgba[idx] = palette[207 + (shading[idx] >> 3)];
      }
    }
    if (minY <= maxY) ctx.putImageData(pixels, 0, 0, 0, minY, w, maxY - minY + 1);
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
  const queryPortrait = () => svg?.querySelector(':scope > .passive-tree-art .passive-tree-art-image') ?? null;
  let portrait: Element | null = null, fitKey = '';
  let paint: ((progress: number) => void) | undefined;
  const fit = () => {
    portrait = queryPortrait();
    const image = portrait?.getBoundingClientRect(), box = viewport.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const ratio = Math.min(1,EROSION.maxSide/Math.max(box.width,box.height),Math.sqrt(EROSION.pixelBudget/(box.width*box.height)));
    const width = Math.max(1,Math.round(box.width*ratio)), height = Math.max(1,Math.round(box.height*ratio));
    const art = image?.width && image.height ? {
      x:(image.x+image.width/2-box.x)/box.width, y:(image.y+image.height/2-box.y)/box.height,
      rx:.54*image.width/box.width, ry:.54*image.height/box.height,
    } : {x:.5,y:.5,rx:.16,ry:.18};
    const key = `${width}|${height}|${art.x.toFixed(4)}|${art.y.toFixed(4)}|${art.rx.toFixed(4)}|${art.ry.toFixed(4)}`;
    if (key === fitKey) return;
    fitKey = key;
    veil.width = width; veil.height = height;
    paint = makeVeilRenderer(veil,ctx,art);
    paint(Number(film.effect?.getComputedTiming().progress ?? 0));
  };
  fit();
  let frame = 0;
  let fitRaf = 0;
  const draw = () => {
    paint?.(Number(film.effect?.getComputedTiming().progress ?? 0));
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  const scheduleFit = () => {
    if (!fitRaf) fitRaf = requestAnimationFrame(() => { fitRaf = 0; if (veil.isConnected) fit(); });
  };
  const size = new ResizeObserver(scheduleFit);
  size.observe(viewport);
  const skip = () => film.finish();
  // Controller and assistive activations can send a click without a pointer or key event.
  for (const event of ['pointerdown','wheel','keydown','click']) panel.addEventListener(event, skip, { capture:true, passive:true, signal });
  const mount = new MutationObserver(() => {
    if (!veil.isConnected) film.cancel();
    else if (queryPortrait() !== portrait) scheduleFit();
  });
  mount.observe(panel,{ childList:true });
  if (svg) mount.observe(svg,{ childList:true });
  signal.addEventListener('abort', () => {
    if (fitRaf) cancelAnimationFrame(fitRaf);
    cancelAnimationFrame(frame); size.disconnect(); mount.disconnect();
    veil.width = 0; veil.height = 0;
    veil.remove();
  }, { once:true });
  return film;
}
