// ---------------------------------------------------------------------------
// DEDICATED SKILL-SHOWCASE WORKER — executes 100% of showcase engine boot,
// World staging (`makeSimWorld` + `buildStage`), per-tick simulation, and
// `Renderer.render` (`worldOnly = true`) on a separate CPU thread onto an
// `OffscreenCanvas`, transferring zero-copy `ImageBitmap` frames back to the
// showcase host so hovering Arts in Inventory/Codex/Vault causes 0ms of
// main-thread simulation or rendering lag.
// ---------------------------------------------------------------------------

import { makeWorkerCanvas } from './workerShim'; // FIRST: shield + OffscreenCanvas DOM shim
import { SHOWCASE_CFG, SHOWCASE_SETUPS } from '../data/skillShowcase';
import { SKILLS } from '../data/skills';
import { suppressSaves } from '../meta/persistence';
import { makeSettings } from '../meta/settings';
import { Renderer } from '../render/renderer';
import { bootSimEngine, makeSimWorld } from '../sim/arena';
import { seedGlobalRandom } from '../sim/rng';
import type { ShowcaseCatalogRow, ShowcasePlayInfo, ShowcasePlayOpts } from './engine';
import { buildStage, type ShowcaseSpec, type Stage, type StageReport } from './stage';
import { planStage } from './stagePlan';

export type ShowcaseWorkerReq =
  | { t: 'play'; gen: number; spec: ShowcaseSpec; opts?: ShowcasePlayOpts; width: number; height: number }
  | { t: 'resize'; width: number; height: number }
  | { t: 'next'; gen: number; dtMs: number }
  | { t: 'stop'; gen: number }
  | { t: 'catalog'; reqId: number };

export type ShowcaseWorkerReply =
  | { t: 'ready'; bootMs: number }
  | { t: 'started'; gen: number; info: ShowcasePlayInfo }
  | { t: 'empty'; gen: number; why: string }
  | { t: 'frame'; gen: number; time: number; cycle: number; seam: boolean; report: StageReport; bitmap: ImageBitmap }
  | { t: 'catalog'; reqId: number; rows: ShowcaseCatalogRow[] };

suppressSaves('the skill showcase worker never saves');

let curW = SHOWCASE_CFG.render.w;
let curH = SHOWCASE_CFG.render.h;
const surface = makeWorkerCanvas(curW, curH);
const settings = makeSettings();
settings.renderScale = 1;
settings.speechTyping = false;

let renderer: Renderer | null = null;
let stage: Stage | null = null;
let current: { gen: number; spec: ShowcaseSpec; opts: ShowcasePlayOpts } | null = null;
let why = 'stopped';

function ensureSurfaceSize(w: number, h: number): void {
  const nw = Math.max(160, Math.min(SHOWCASE_CFG.render.w, Math.round(w) || SHOWCASE_CFG.render.w));
  const nh = Math.max(90, Math.min(SHOWCASE_CFG.render.h, Math.round(h) || SHOWCASE_CFG.render.h));
  if (nw === curW && nh === curH && renderer) return;
  curW = nw;
  curH = nh;
  (globalThis as unknown as { innerWidth: number; innerHeight: number }).innerWidth = curW;
  (globalThis as unknown as { innerHeight: number }).innerHeight = curH;
  if (renderer) {
    renderer.setCaptureViewport({ w: curW, h: curH });
    if (stage) {
      renderer.setBaseZoom(curW / stage.plan.span);
    }
  }
}

function stageOnce(spec: ShowcaseSpec, opts: ShowcasePlayOpts): ShowcasePlayInfo | null {
  const def = SKILLS[spec.skillId];
  if (!def) {
    why = `no skill '${spec.skillId}'`;
    return null;
  }
  const plan = planStage(def, SHOWCASE_SETUPS[def.id]);
  if (plan.skip) {
    why = plan.skip;
    return null;
  }
  seedGlobalRandom(opts.seed ?? SHOWCASE_CFG.seed);
  const world = makeSimWorld(plan.classId, opts.seed ?? SHOWCASE_CFG.seed);
  stage = buildStage(world, plan, spec);
  renderer!.setBaseZoom(curW / plan.span);
  why = '';
  return {
    skillId: def.id,
    classId: plan.classId,
    delivery: def.delivery.type,
    castMode: def.castMode ?? 'cast',
    span: plan.span,
    cycle: plan.cycle,
  };
}

function stepAndTransfer(gen: number, dtMs: number): void {
  if (!stage || !current || current.gen !== gen || !renderer) return;
  let seam = false;
  try {
    if (stage.t >= stage.plan.cycle && !current.opts.once) {
      if (!stageOnce(current.spec, current.opts)) {
        postReply({ t: 'empty', gen, why: why || 'stopped' });
        stage = null;
        current = null;
        return;
      }
      seam = true;
    }
    stage.tick(dtMs / 1000);
    renderer.render(stage.world);
    const bitmap = surface.transferToImageBitmap();
    // Note: transferToImageBitmap resets OffscreenCanvas backing size in some engines if detached; re-pin size cleanly.
    if (surface.width !== curW || surface.height !== curH) {
      surface.width = curW;
      surface.height = curH;
    }
    postReply(
      {
        t: 'frame',
        gen,
        time: stage.t,
        cycle: stage.plan.cycle,
        seam,
        report: stage.report(),
        bitmap,
      },
      [bitmap],
    );
  } catch (e) {
    why = e instanceof Error ? e.message : String(e);
    stage = null;
    current = null;
    postReply({ t: 'empty', gen, why });
  }
}

function postReply(msg: ShowcaseWorkerReply, transfer?: Transferable[]): void {
  const scope = globalThis as unknown as { postMessage(m: unknown, t?: Transferable[]): void };
  if (transfer?.length) scope.postMessage(msg, transfer);
  else scope.postMessage(msg);
}

function buildCatalog(): ShowcaseCatalogRow[] {
  return Object.values(SKILLS).filter(d => !d.noDrop).map(d => {
    const plan = planStage(d, SHOWCASE_SETUPS[d.id]);
    return {
      id: d.id,
      name: d.name,
      delivery: d.delivery.type,
      castMode: d.castMode ?? 'cast',
      classId: plan.classId,
      span: Math.round(plan.span),
      skip: plan.skip,
    };
  });
}

// Boot engine registrations off-thread immediately upon worker spawn.
const bootT0 = performance.now();
bootSimEngine({ validate: false });
renderer = new Renderer(surface as unknown as HTMLCanvasElement, () => settings);
renderer.worldOnly = true;
renderer.setCaptureViewport({ w: curW, h: curH });
const bootMs = performance.now() - bootT0;

(globalThis as unknown as { onmessage: ((ev: MessageEvent<ShowcaseWorkerReq>) => void) | null }).onmessage = (ev) => {
  const msg = ev.data;
  if (!msg) return;
  if (msg.t === 'play') {
    ensureSurfaceSize(msg.width, msg.height);
    current = { gen: msg.gen, spec: msg.spec, opts: msg.opts ?? {} };
    try {
      const info = stageOnce(msg.spec, current.opts);
      if (!info) {
        stage = null;
        current = null;
        postReply({ t: 'empty', gen: msg.gen, why: why || 'no showcase' });
        return;
      }
      postReply({ t: 'started', gen: msg.gen, info });
      // Immediately render & deliver the opening frame off-thread so the host can fade in as soon as ready!
      stepAndTransfer(msg.gen, 1000 / SHOWCASE_CFG.fps);
    } catch (e) {
      stage = null;
      current = null;
      why = e instanceof Error ? e.message : String(e);
      postReply({ t: 'empty', gen: msg.gen, why });
    }
  } else if (msg.t === 'next') {
    stepAndTransfer(msg.gen, msg.dtMs);
  } else if (msg.t === 'resize') {
    ensureSurfaceSize(msg.width, msg.height);
  } else if (msg.t === 'stop') {
    if (!current || current.gen <= msg.gen) {
      stage = null;
      current = null;
    }
  } else if (msg.t === 'catalog') {
    postReply({ t: 'catalog', reqId: msg.reqId, rows: buildCatalog() });
  }
};

postReply({ t: 'ready', bootMs });
