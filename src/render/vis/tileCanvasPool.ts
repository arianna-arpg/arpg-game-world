import { registerVisCache } from './caches';
import { releaseCanvas } from './sprites';

const MAX_PER_BUCKET = 24;
const buckets = new Map<number, HTMLCanvasElement[]>();

/** Acquire a square `<canvas>` of `size × size` without resetting `.width` /
 *  `.height` when a pooled canvas already matches `size` — preserving the
 *  underlying Skia GPU texture allocation across tile evictions and zone swaps. */
export function acquireTileCanvas(size: number): HTMLCanvasElement {
  const bucket = buckets.get(size);
  const c = bucket?.pop() ?? document.createElement('canvas');
  if (c.width !== size || c.height !== size) {
    c.width = size;
    c.height = size;
  } else {
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, size, size);
    }
  }
  return c;
}

/** Return a square tile `<canvas>` to its size bucket, or free its backing
 *  store immediately once the bucket is full. */
export function releaseTileCanvas(c: HTMLCanvasElement | null | undefined): void {
  if (!c) return;
  const w = c.width;
  if (w <= 0 || w !== c.height) {
    releaseCanvas(c);
    return;
  }
  let bucket = buckets.get(w);
  if (!bucket) {
    bucket = [];
    buckets.set(w, bucket);
  }
  if (bucket.length < MAX_PER_BUCKET) {
    bucket.push(c);
  } else {
    releaseCanvas(c);
  }
}

export function clearTileCanvasPool(): void {
  for (const bucket of buckets.values()) {
    for (let i = 0; i < bucket.length; i++) releaseCanvas(bucket[i]);
    bucket.length = 0;
  }
  buckets.clear();
}

registerVisCache({
  id: 'tileCanvasPool',
  count: () => {
    let n = 0;
    for (const b of buckets.values()) n += b.length;
    return n;
  },
  bytes: () => {
    let bytes = 0;
    for (const [size, b] of buckets) bytes += b.length * size * size * 4;
    return bytes;
  },
  onRunSwap: () => clearTileCanvasPool(),
});
