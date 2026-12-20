// ---------------------------------------------------------------------------
// ULTRA-LIGHTWEIGHT HOSTED WORKER BRIDGE FOR `showcase.html?worker=1`
//
// Evaluated inside the hidden `iframe[data-skill-showcase-engine]` WITHOUT
// importing the 12 MB game/render bundle onto the main UI thread!
// Spawns `showcase.worker.ts` on its own OS CPU thread, maintains the full
// `window.__hwShowcase` surface (`ready`, `bootMs`, `report()`, `why`,
// `config`, `stop()`) expected by QA harnesses, and streams zero-copy
// `ImageBitmap` frames to `src/showcase/host.ts`.
// ---------------------------------------------------------------------------

import './shield';
import { SHOWCASE_CFG } from '../data/skillShowcase';
import type { ShowcaseCatalogRow, ShowcaseEngineApi, ShowcaseFrameInfo, ShowcasePlayInfo, ShowcasePlayOpts } from './engine';
import type { ShowcaseWorkerReply, ShowcaseWorkerReq } from './showcase.worker';
import type { ShowcaseSpec, StageReport } from './stage';

export interface ShowcaseAsyncWorkerClient {
  readonly isWorkerBacked: true;
  onFailure?: () => void;
  playAsync(
    spec: ShowcaseSpec,
    width: number,
    height: number,
    onFrame: (bitmap: ImageBitmap, info: ShowcaseFrameInfo) => void,
    onEmpty: (why: string) => void,
  ): number;
  requestNextFrame(gen: number, dtMs: number): void;
  resize(width: number, height: number): void;
  stopAsync(): void;
  dispose(): void;
}

declare global {
  interface Window {
    __hwShowcaseWorker?: ShowcaseAsyncWorkerClient;
  }
}

const canvas = document.getElementById('showcase') as HTMLCanvasElement;
// Rendering happens on the worker's OffscreenCanvas; keep the unused iframe
// canvas at 1x1 so it never allocates a multi-MB GPU backing store.
canvas.width = 1;
canvas.height = 1;

let bootMs = 0;
let why: string | null = null;
let lastReport: StageReport | null = null;
let lastPlayInfo: ShowcasePlayInfo | null = null;
let lastFrameInfo: ShowcaseFrameInfo | null = null;
let genCounter = 0;
let activeGen = 0;
let frameHandler: ((bitmap: ImageBitmap, info: ShowcaseFrameInfo) => void) | null = null;
let emptyHandler: ((why: string) => void) | null = null;

const worker = new Worker(new URL('./showcase.worker.ts', import.meta.url), { type: 'module' });
let terminated = false;
const terminateWorker = (): void => {
  if (terminated) return;
  terminated = true;
  frameHandler = null;
  emptyHandler = null;
  worker.terminate();
};
window.addEventListener('pagehide', terminateWorker, { once: true });
const send = (msg: ShowcaseWorkerReq): void => { if (!terminated) worker.postMessage(msg); };

let resolveReady!: () => void;
let rejectReady!: (err: unknown) => void;
const ready = new Promise<void>((res, rej) => {
  resolveReady = res;
  rejectReady = rej;
});

// A module can fail before the parent has attached its readiness listener.
void ready.catch(() => {});
worker.onerror = (ev) => {
  why = ev.message || 'showcase worker error';
  rejectReady(ev);
  asyncClient.onFailure?.();
};

worker.onmessage = (ev: MessageEvent<ShowcaseWorkerReply>) => {
  const msg = ev.data;
  if (!msg) return;
  if (msg.t === 'ready') {
    bootMs = msg.bootMs;
    resolveReady();
  } else if (msg.t === 'started') {
    if (msg.gen === activeGen) {
      lastPlayInfo = msg.info;
      why = null;
    }
  } else if (msg.t === 'empty') {
    if (msg.gen === activeGen) {
      why = msg.why;
      lastReport = null;
      emptyHandler?.(msg.why);
    } else if ('bitmap' in msg) {
      (msg as { bitmap?: ImageBitmap }).bitmap?.close();
    }
  } else if (msg.t === 'frame') {
    if (msg.gen !== activeGen || !frameHandler) {
      msg.bitmap.close();
      return;
    }
    why = null;
    lastReport = msg.report;
    lastFrameInfo = { t: msg.time, cycle: msg.cycle, seam: msg.seam };
    frameHandler(msg.bitmap, lastFrameInfo);
  }
};

const asyncClient: ShowcaseAsyncWorkerClient = {
  isWorkerBacked: true,
  playAsync(spec, width, height, onFrame, onEmpty) {
    const gen = ++genCounter;
    activeGen = gen;
    lastReport = null;
    lastFrameInfo = null;
    why = null;
    frameHandler = onFrame;
    emptyHandler = onEmpty;
    send({ t: 'play', gen, spec, width, height });
    return gen;
  },
  requestNextFrame(gen, dtMs) {
    if (gen === activeGen) send({ t: 'next', gen, dtMs });
  },
  resize(width, height) {
    send({ t: 'resize', width, height });
  },
  stopAsync() {
    const gen = ++genCounter;
    activeGen = gen;
    frameHandler = null;
    emptyHandler = null;
    send({ t: 'stop', gen });
  },
  dispose() {
    terminateWorker();
  },
};

const api: ShowcaseEngineApi = {
  ready,
  canvas,
  config: SHOWCASE_CFG,
  get why() { return why; },
  get bootMs() { return bootMs; },
  catalog(): ShowcaseCatalogRow[] { return []; },
  play(spec: ShowcaseSpec, opts: ShowcasePlayOpts = {}): ShowcasePlayInfo | null {
    const gen = ++genCounter;
    activeGen = gen;
    lastReport = null;
    why = null;
    send({ t: 'play', gen, spec, opts, width: SHOWCASE_CFG.render.w, height: SHOWCASE_CFG.render.h });
    return lastPlayInfo ?? {
      skillId: spec.skillId,
      classId: 'warrior',
      delivery: 'melee',
      castMode: 'cast',
      span: SHOWCASE_CFG.minSpan,
      cycle: SHOWCASE_CFG.lead + SHOWCASE_CFG.act + SHOWCASE_CFG.tail,
    };
  },
  frame(dtMs: number): ShowcaseFrameInfo | null {
    if (!activeGen) return null;
    send({ t: 'next', gen: activeGen, dtMs });
    return lastFrameInfo;
  },
  report(): StageReport | null {
    return lastReport;
  },
  stop(): void {
    asyncClient.stopAsync();
  },
};

window.__hwShowcaseWorker = asyncClient;
window.__hwShowcase = api;
