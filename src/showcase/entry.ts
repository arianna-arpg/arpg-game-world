// ---------------------------------------------------------------------------
// ENTRY FOR `showcase.html` — installs the persistence shield immediately, then
// routes hosted live showcases (`?worker=1`) to the lightweight Web Worker
// bridge (`hostedWorkerBridge.ts`, 0ms main-thread sim/render) while keeping
// direct opens (`scripts/capture-skill-clips.cjs`) on the synchronous engine.
// ---------------------------------------------------------------------------

import './shield';

declare global {
  interface Window {
    __hwShowcaseBoot?: Promise<void>;
  }
}

const params = new URLSearchParams(location.search);
const useWorker = params.has('worker')
  && typeof Worker === 'function'
  && typeof OffscreenCanvas === 'function';

window.__hwShowcaseBoot = (useWorker
  ? import('./hostedWorkerBridge').catch(() => import('./engine'))
  : import('./engine')
).then(() => undefined);
