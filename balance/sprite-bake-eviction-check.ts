/** Regression check: memoized baked sprites stay warm in the shared sprite LRU
 *  and never pass a released 0x0 HTMLCanvasElement to drawImage (Firefox throws
 *  InvalidStateError: "CanvasRenderingContext2D.drawImage: Passed-in canvas is empty").
 *  Run with: npx tsx balance/sprite-bake-eviction-check.ts */
import assert from 'node:assert/strict';

let drawCalls = 0;

class MockCanvas {
  width = 300;
  height = 150;
  private ctx2d = {
    canvas: this,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    fillStyle: '#000' as unknown,
    strokeStyle: '#000' as unknown,
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    filter: 'none',
    save() {},
    restore() {},
    scale() {},
    rotate() {},
    translate() {},
    transform() {},
    setTransform() {},
    resetTransform() {},
    getTransform() { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }; },
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    arcTo() {},
    ellipse() {},
    rect() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    fill() {},
    stroke() {},
    clip() {},
    fillRect() {},
    strokeRect() {},
    clearRect() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    createPattern(img: MockCanvas) {
      if (!img || img.width === 0 || img.height === 0) {
        throw new Error('CanvasRenderingContext2D.createPattern: Passed-in canvas is empty');
      }
      return { setTransform() {} };
    },
    drawImage(img: MockCanvas) {
      if (!img || img.width === 0 || img.height === 0) {
        throw new Error('CanvasRenderingContext2D.drawImage: Passed-in canvas is empty');
      }
      drawCalls++;
    },
  };
  getContext(kind: string) {
    return kind === '2d' ? this.ctx2d : null;
  }
}

const g = globalThis as unknown as Record<string, unknown>;
g.HTMLCanvasElement = MockCanvas;
g.window = globalThis;
g.document = {
  createElement(tag: string) {
    if (tag === 'canvas') return new MockCanvas();
    return {};
  },
};

async function main(): Promise<void> {
  const { baked, trimBakes, touchBaked } = await import('../src/render/vis/sprites');
  const { VIS_CFG } = await import('../src/render/vis/visConfig');
  const { DOODAD_VISUALS } = await import('../src/data/doodadVisuals');
  const { paintBakedWhole } = await import('../src/render/vis/painters');
  const { blitCrown } = await import('../src/render/vis/canopy');
  const { drawDissolves } = await import('../src/render/vis/dissolveLayer');
  const { ZONES } = await import('../src/data/zones');
  await import('../src/diagnostics/crashCapture');

  trimBakes(0);
  const theme = ZONES.lastlight.theme;
  const def = DOODAD_VISUALS.tree!;
  assert.ok(def && def.bakeWhole === 'static');

  const group = Array.from({ length: 12 }, (_, i) => ({
    kind: 'tree',
    pos: { x: 100 + i * 73.3, y: 200 + i * 41.7 },
    radius: 24,
  }));

  const target = new MockCanvas();
  const ctx = target.getContext('2d') as unknown as CanvasRenderingContext2D;

  // 1. Lastlight walk + animated creature pose churn:
  paintBakedWhole({ ctx, theme, time: 0, world: null as never }, [...group].reverse() as never, def);
  const max = VIS_CFG.sprite.maxEntries;
  let churn = 0;
  for (let i = 0; i < max + 64; i++) {
    baked(`body|pose_churn_${churn++}`, 32, 32, () => {});
    paintBakedWhole({ ctx, theme, time: i * 0.016, world: null as never }, group as never, def);
    blitCrown(ctx, theme, group[i % group.length] as never, 'broadleafCrown', {}, 1);
  }
  console.log('PASS active bakeWhole and crown sprites promote in LRU across pose churn');

  // 2. Partial off-screen eviction leaving remaining memoized siblings at the eviction head:
  for (let k = 0; k < 12; k++) {
    trimBakes(0);
    paintBakedWhole({ ctx, theme, time: 0, world: null as never }, [...group].reverse() as never, def);
    for (let j = 0; j < max - k; j++) {
      baked(`body|offscreen_${k}_${j}`, 32, 32, () => {});
    }
    paintBakedWhole({ ctx, theme, time: 1, world: null as never }, group as never, def);
  }
  console.log('PASS partially evicted memoized batch never zero-evicts its own queued siblings');

  // 3. Extreme single-group cache-thrash torture (maxEntries = 3 for a 12-doodad multi-variant group):
  const savedMax = VIS_CFG.sprite.maxEntries;
  try {
    (VIS_CFG.sprite as { maxEntries: number }).maxEntries = 3;
    trimBakes(0);
    const before = drawCalls;
    paintBakedWhole({ ctx, theme, time: 2, world: null as never }, group as never, def);
    assert.ok(drawCalls >= before + group.length);
  } finally {
    (VIS_CFG.sprite as { maxEntries: number }).maxEntries = savedMax;
  }
  console.log('PASS mid-batch eviction fallback under maxEntries=3 draws every doodad without empty canvas');

  // 4. DissolveLayer borrowed bakeWhole sprite evicted mid-flight across frames:
  trimBakes(0);
  const fakeWorld = {
    zone: { theme },
    dissolves: [{
      kind: 'tree',
      pos: { x: 250, y: 250 },
      radius: 24,
      strike: { x: 240, y: 240 },
      seed: 12345,
      at: 10,
      life: 0.8,
      maxLife: 1.0,
      spec: { pieces: 6, life: 1.0, fling: 1.2, spin: 2, scaleEnd: 0.5, motion: 'shatter', scope: 1.7 },
    }],
  };
  drawDissolves(ctx, fakeWorld as never, 0, 0, 800, 600);
  trimBakes(0);
  fakeWorld.dissolves[0]!.life = 0.5;
  drawDissolves(ctx, fakeWorld as never, 0, 0, 800, 600);
  console.log('PASS dissolveLayer re-acquires borrowed bakeWhole sprite after mid-flight LRU eviction');

  // 5. touchBaked returns false on released canvas:
  const c = baked('test|touch', 16, 16, () => {});
  assert.equal(touchBaked(c), true);
  trimBakes(0);
  assert.equal(c.width, 0);
  assert.equal(touchBaked(c), false);
  console.log('PASS touchBaked rejects zeroed/released canvases');

  // 6. CrashCapture ResizeObserver filter covers both null and Error object payloads:
  const hw = window.__hwCrash;
  assert.equal(hw.ignore('ResizeObserver loop completed with undelivered notifications.', null), true);
  assert.equal(
    hw.ignore(
      'ResizeObserver loop completed with undelivered notifications.',
      new Error('ResizeObserver loop completed with undelivered notifications.'),
    ),
    true,
  );
  assert.equal(hw.ignore('', new Error('ResizeObserver loop limit exceeded')), true);
  assert.equal(
    hw.ignore(
      'CanvasRenderingContext2D.drawImage: Passed-in canvas is empty',
      new Error('CanvasRenderingContext2D.drawImage: Passed-in canvas is empty'),
    ),
    false,
  );
  console.log('PASS crashCapture ignores benign ResizeObserver loop deferrals while preserving render errors');
}

void main();
