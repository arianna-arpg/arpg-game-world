// ---------------------------------------------------------------------------
// WORKER ENVIRONMENT SHIM FOR SKILL SHOWCASE — evaluated FIRST inside
// `showcase.worker.ts` before any game or renderer module loads.
//
// 1. Installs the Showcase Shield: isolated in-memory Storage and `/__save`
//    refusal so the worker realm can never read or write player saves.
// 2. Bridges `HTMLCanvasElement` + `document.createElement('canvas')` onto
//    native `OffscreenCanvas` so `Renderer` (`worldOnly = true`) and all
//    `src/render/vis/*` sprite/chunk bakers run 100% off the main UI thread.
// ---------------------------------------------------------------------------

import { SHOWCASE_CFG } from '../data/skillShowcase';

function memoryStorage(): Storage {
  const bag = new Map<string, string>();
  return {
    getItem: (k: string): string | null => (bag.has(k) ? bag.get(k)! : null),
    setItem: (k: string, v: string): void => { bag.set(k, String(v)); },
    removeItem: (k: string): void => { bag.delete(k); },
    clear: (): void => { bag.clear(); },
    key: (i: number): string | null => [...bag.keys()][i] ?? null,
    get length(): number { return bag.size; },
  } as Storage;
}

const SAVE_PATH = /\/__save\//;
const g = globalThis as Record<string, unknown>;

const shielded = memoryStorage();
const shieldedSession = memoryStorage();
Object.defineProperty(g, 'localStorage', { configurable: true, get: () => shielded });
Object.defineProperty(g, 'sessionStorage', { configurable: true, get: () => shieldedSession });

if (typeof globalThis.fetch === 'function') {
  const realFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (SAVE_PATH.test(url)) return Promise.resolve(new Response('{}', { status: 404 }));
    return realFetch(input, init);
  };
}

function makeWorkerCanvas(w = 2, h = 2): OffscreenCanvas & { style: Record<string, string>; parentElement: null; nextSibling: null } {
  const oc = new OffscreenCanvas(Math.max(1, w), Math.max(1, h)) as OffscreenCanvas & {
    style: Record<string, string>;
    parentElement: null;
    nextSibling: null;
  };
  oc.style = {};
  oc.parentElement = null;
  oc.nextSibling = null;
  return oc;
}

if (typeof g.HTMLCanvasElement === 'undefined' && typeof OffscreenCanvas !== 'undefined') {
  g.HTMLCanvasElement = OffscreenCanvas;
}

const noopNode = (): Record<string, unknown> => ({
  style: {},
  dataset: {},
  classList: { add() {}, remove() {}, toggle() { return false; }, contains() { return false; } },
  appendChild(c: unknown) { return c; },
  insertBefore(c: unknown) { return c; },
  removeChild(c: unknown) { return c; },
  remove() {},
  setAttribute() {},
  removeAttribute() {},
  hasAttribute() { return false; },
  getAttribute() { return null; },
  addEventListener() {},
  removeEventListener() {},
  querySelector() { return null; },
  querySelectorAll() { return []; },
  replaceChildren() {},
  childNodes: [],
  children: [],
});

if (typeof g.window === 'undefined') {
  g.window = g;
}
if (typeof g.innerWidth !== 'number') g.innerWidth = SHOWCASE_CFG.render.w;
if (typeof g.innerHeight !== 'number') g.innerHeight = SHOWCASE_CFG.render.h;
if (typeof g.devicePixelRatio !== 'number') g.devicePixelRatio = 1;
if (typeof g.matchMedia !== 'function') {
  g.matchMedia = () => ({
    matches: false,
    media: '',
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() { return false; },
  });
}
if (typeof g.getComputedStyle !== 'function') {
  g.getComputedStyle = () => ({ display: 'block', filter: 'none', stroke: '', strokeWidth: '1px', opacity: '1', transitionDuration: '0s' });
}

if (typeof g.document === 'undefined') {
  const head = noopNode();
  const body = noopNode();
  const docEl = noopNode();
  g.document = {
    head,
    body,
    documentElement: docEl,
    hidden: false,
    visibilityState: 'visible',
    pointerLockElement: null,
    activeElement: null,
    title: '',
    createElement(tag: string) {
      if (tag.toLowerCase() === 'canvas') return makeWorkerCanvas(2, 2);
      const n = noopNode();
      if (tag.toLowerCase() === 'template') n.content = noopNode();
      return n;
    },
    createElementNS(_ns: string, tag: string) {
      if (tag.toLowerCase() === 'canvas') return makeWorkerCanvas(2, 2);
      return noopNode();
    },
    createDocumentFragment() {
      return noopNode();
    },
    getElementById() { return null; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener() {},
    removeEventListener() {},
  };
}

export { makeWorkerCanvas };
