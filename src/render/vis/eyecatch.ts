// ---------------------------------------------------------------------------
// THE EYECATCH — the super-art cut-away pane (engine/ultimates.ts).
//
// Vis-pure: this module knows no skill, no actor, no registry beyond its own.
// The renderer resolves the moment (progress, colors, the caster's portrait
// tile) into an EyecatchView and a registered painter draws the pane. Styles
// are an OPEN registry — a new banner look is one `registerEyecatchStyle`
// call, no renderer edits (the doodad-painter law, applied to drama).
//
// The pane is screen-anchored BY LAW (the status-overlay exemption to the
// anchored-sky doctrine): it happens TO the player, not in the world.
// Progress `t` runs 0..1 on Timeflow.age (the engine's raw clock — the pane
// animates straight through its own held beat); `clock` is the renderer's
// performance.now seconds, for shimmer that must move while the WORLD clock
// is the thing that froze (the drawTimeflow precedent).
// ---------------------------------------------------------------------------

/** Everything a painter gets — resolved upstream, no lookups down here. */
export interface EyecatchView {
  /** UI-space pane dims (the renderer's uiW/uiH). */
  w: number; h: number;
  /** Pane progress 0..1 (eyecatchElapsed / paneSec — THE ONE FOLD). */
  t: number;
  /** Renderer wall-clock seconds — shimmer/scroll only, never phase. */
  clock: number;
  /** Accent color (the skill's own, or the spec's tint). */
  tint: string;
  /** Side-coding: an enemy's pane is a telegraph and dresses like one. */
  side: 'ally' | 'enemy';
  title: string;
  sub?: string;
  /** The caster's portrait tile (renderer-built via the portrait fabric),
   *  or null when the body is already gone — painters must draw without. */
  avatar: HTMLCanvasElement | null;
}

export type EyecatchPainter = (ctx: CanvasRenderingContext2D, v: EyecatchView) => void;

/** The vis dials — one home, no magic numbers in the painters. */
export const EYECATCH_VIS = {
  /** Entrance / exit windows as fractions of the pane's life. */
  inFrac: 0.16,
  outFrac: 0.16,
  /** Full-screen wash darkness at ride (env-scaled in/out). */
  washAlpha: 0.62,
  /** The sunder band's lean (radians) and half-height (frac of h). */
  bandLean: -0.14,
  bandHalf: 0.36,
  /** Speed-line count + scroll speed (ui units/sec on `clock`). */
  lines: 26,
  lineSpeed: 2600,
  /** Avatar tile edge as a fraction of pane height, and its slow ride zoom. */
  avatarFrac: 0.78,
  avatarZoom: 0.07,
  /** Title size as a fraction of pane height. */
  titleFrac: 0.108,
  subFrac: 0.036,
  /** The pane's type — italic and heavy, matching the HUD family. */
  font: (px: number, weight = 900, italic = true): string =>
    `${italic ? 'italic ' : ''}${weight} ${Math.round(px)}px system-ui, sans-serif`,
  /** Side gutters: the ally's clean edge vs the enemy's blood edge. */
  allyEdge: '#f2f4ff',
  enemyEdge: '#ff5a4a',
  enemyWash: 'rgba(60,8,10,0.30)',
  /** THE FLANK (the default style) — the fighting-game cut-in slice. The
   *  world stays in the shot: only `wash` dims it, the slice owns `frac`
   *  of the width, and the art's name runs UP the slice. */
  flank: {
    /** Slice width as a fraction of screen width (at its waist). */
    frac: 0.27,
    /** Inner-edge diagonal lean, as a fraction of screen height. */
    skew: 0.09,
    /** The light full-screen dim — the world stays visible performing. */
    wash: 0.24,
    /** The slice's own void opacity (near-solid: the card reads as a card). */
    fill: 0.93,
    /** Speed lines clipped inside the slice. */
    lines: 16,
    /** Avatar tile edge as a fraction of screen height, and center height. */
    avatarFrac: 0.46,
    avatarY: 0.40,
    /** Rotated title px + its length budget, as fractions of screen height. */
    titleFrac: 0.082,
    titleBudget: 0.80,
  },
} as const;

// --- easing ------------------------------------------------------------------

const clamp01 = (x: number): number => x < 0 ? 0 : x > 1 ? 1 : x;
const smooth = (x: number): number => { const c = clamp01(x); return c * c * (3 - 2 * c); };
/** Back-ease out: overshoots ~10% then settles — the cut-in snap. */
const backOut = (x: number): number => {
  const c = clamp01(x) - 1; const s = 1.70158;
  return c * c * ((s + 1) * c + s) + 1;
};
const h01 = (n: number): number => {
  // tiny deterministic hash — speed-line seeds, mote phases
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** THE FIT: shrink a headline's px until it sits inside its budget (floored
 *  at 0.5× — a truly endless name may still clip rather than vanish). Long
 *  art names must never ride into the avatar's third. */
function fitTitlePx(ctx: CanvasRenderingContext2D, text: string, px: number, maxW: number): number {
  ctx.font = EYECATCH_VIS.font(px);
  const tw = ctx.measureText(text).width;
  if (tw <= maxW) return px;
  return Math.max(px * 0.5, px * (maxW / tw));
}

/** The pane's shared envelope: 0→1 over inFrac, 1, 1→0 over outFrac. */
export function eyecatchEnv(t: number): { env: number; tin: number; tout: number } {
  const tin = smooth(t / EYECATCH_VIS.inFrac);
  const tout = smooth((1 - t) / EYECATCH_VIS.outFrac);
  return { env: Math.min(tin, tout), tin, tout };
}

// --- the styles --------------------------------------------------------------

/** 'sunder' — the diagonal slash cut-in: a leaning band sweeps the screen,
 *  the caster rides one third, the art's name the other, speed lines howl
 *  between. The Judgement-Cut school of announcement. */
const sunder: EyecatchPainter = (ctx, v) => {
  const { w, h } = v;
  const { env, tin, tout } = eyecatchEnv(v.t);
  if (env <= 0) return;
  const fromLeft = v.side === 'ally';
  const dir = fromLeft ? 1 : -1;
  const edge = fromLeft ? EYECATCH_VIS.allyEdge : EYECATCH_VIS.enemyEdge;
  // the whole composition slides: in with a snap, out with a shove
  const slide = (1 - backOut(tin)) * -w * 0.5 * dir + (1 - tout) * w * 0.6 * dir;

  ctx.save();
  // 1 · the wash — the world dims to watch
  ctx.fillStyle = `rgba(8,10,16,${(EYECATCH_VIS.washAlpha * env).toFixed(3)})`;
  ctx.fillRect(0, 0, w, h);
  if (v.side === 'enemy') { ctx.fillStyle = EYECATCH_VIS.enemyWash; ctx.fillRect(0, 0, w, h); }

  // 2 · the leaning band
  const cy = h * 0.5;
  const half = h * EYECATCH_VIS.bandHalf;
  const lean = EYECATCH_VIS.bandLean;
  ctx.translate(slide, 0);
  ctx.save();
  ctx.translate(w / 2, cy);
  ctx.rotate(lean);
  const bw = w * 1.6;
  const grad = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
  const a = (x: number): string => `rgba(10,12,20,${x.toFixed(3)})`;
  grad.addColorStop(0, a(0));
  grad.addColorStop(0.18, a(0.88 * env));
  grad.addColorStop(0.82, a(0.88 * env));
  grad.addColorStop(1, a(0));
  ctx.fillStyle = grad;
  ctx.fillRect(-bw / 2, -half, bw, half * 2);
  // gutter edges — the cut's clean lips
  ctx.globalAlpha = env;
  ctx.fillStyle = edge;
  ctx.fillRect(-bw / 2, -half - h * 0.006, bw, h * 0.006);
  ctx.fillRect(-bw / 2, half, bw, h * 0.006);
  // tint bleed just inside each lip
  ctx.globalAlpha = 0.5 * env;
  ctx.fillStyle = v.tint;
  ctx.fillRect(-bw / 2, -half, bw, h * 0.012);
  ctx.fillRect(-bw / 2, half - h * 0.012, bw, h * 0.012);
  // 3 · speed lines, scrolling against the entrance
  ctx.globalAlpha = 1;
  for (let i = 0; i < EYECATCH_VIS.lines; i++) {
    const seed = h01(i + 1);
    const ly = -half + (i + 0.5) / EYECATCH_VIS.lines * half * 2;
    const len = w * (0.12 + 0.3 * h01(i + 40));
    const speed = EYECATCH_VIS.lineSpeed * (0.5 + seed);
    const lx = (((-v.clock * speed * dir + seed * bw * 2) % (bw * 1.2)) + bw * 1.2) % (bw * 1.2) - bw * 0.6;
    ctx.globalAlpha = (0.05 + 0.1 * h01(i + 80)) * env;
    ctx.fillStyle = i % 5 === 0 ? v.tint : '#e8ecf8';
    ctx.fillRect(lx, ly, len, Math.max(1, h * 0.0022));
  }
  ctx.restore();

  // 4 · the avatar — the caster, huge, slightly alive
  if (v.avatar) {
    const size = h * EYECATCH_VIS.avatarFrac * (1 + EYECATCH_VIS.avatarZoom * v.t);
    const ax = fromLeft ? w * 0.24 : w * 0.76;
    const ay = cy + h * 0.02;
    const glow = ctx.createRadialGradient(ax, ay, size * 0.1, ax, ay, size * 0.62);
    glow.addColorStop(0, `rgba(255,255,255,${(0.16 * env).toFixed(3)})`);
    glow.addColorStop(0.55, hexA(v.tint, 0.22 * env));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(ax - size, ay - size, size * 2, size * 2);
    ctx.globalAlpha = env;
    ctx.drawImage(v.avatar, ax - size / 2, ay - size / 2, size, size);
    ctx.globalAlpha = 1;
  }

  // 5 · the words — name opposite the body, echo-shadowed, fitted to its
  // half so a long name never rides into the avatar's third
  const tx = fromLeft ? w * 0.63 : w * 0.37;
  const ty = cy - h * 0.015;
  const px = fitTitlePx(ctx, v.title, h * EYECATCH_VIS.titleFrac, w * 0.5);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = EYECATCH_VIS.font(px);
  ctx.globalAlpha = env;
  ctx.fillStyle = hexA(v.tint, 0.85);
  ctx.fillText(v.title, tx + px * 0.06 * dir, ty + px * 0.06);
  ctx.fillStyle = '#f4f6ff';
  ctx.fillText(v.title, tx, ty);
  if (v.sub) {
    ctx.font = EYECATCH_VIS.font(h * EYECATCH_VIS.subFrac, 600, false);
    ctx.fillStyle = 'rgba(220,226,244,0.85)';
    ctx.fillText(v.sub, tx, ty + px * 0.62);
  }
  ctx.restore();
};

/** 'eclipse' — the iris cut-in: the screen goes to a dark sky, one corona
 *  opens around the caster, motes fall inward. The black-hole school. */
const eclipse: EyecatchPainter = (ctx, v) => {
  const { w, h } = v;
  const { env, tin } = eyecatchEnv(v.t);
  if (env <= 0) return;
  const cx = w / 2, cy = h * 0.44;
  const R = h * 0.42 * backOut(tin);

  ctx.save();
  ctx.fillStyle = `rgba(4,5,10,${(Math.min(0.78, EYECATCH_VIS.washAlpha + 0.16) * env).toFixed(3)})`;
  ctx.fillRect(0, 0, w, h);
  if (v.side === 'enemy') { ctx.fillStyle = EYECATCH_VIS.enemyWash; ctx.fillRect(0, 0, w, h); }

  // the corona — dark heart, burning rim
  const cor = ctx.createRadialGradient(cx, cy, R * 0.42, cx, cy, R);
  cor.addColorStop(0, 'rgba(0,0,0,0)');
  cor.addColorStop(0.62, hexA(v.tint, 0.05 * env));
  cor.addColorStop(0.86, hexA(v.tint, 0.5 * env));
  cor.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = cor;
  ctx.fillRect(cx - R * 1.2, cy - R * 1.2, R * 2.4, R * 2.4);
  // thin turning rays
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(v.clock * 0.35);
  for (let i = 0; i < 5; i++) {
    ctx.rotate(Math.PI * 2 / 5);
    const ray = ctx.createLinearGradient(R * 0.8, 0, R * 1.5, 0);
    ray.addColorStop(0, hexA(v.tint, 0.34 * env));
    ray.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ray;
    ctx.fillRect(R * 0.8, -h * 0.0025, R * 0.7, h * 0.005);
  }
  ctx.restore();
  // motes spiraling inward
  for (let i = 0; i < 30; i++) {
    const ph = h01(i + 7);
    const fall = ((v.clock * (0.16 + 0.2 * h01(i + 21)) + ph) % 1);
    const rr = R * (1.35 - fall);
    const ang = ph * Math.PI * 2 + v.clock * (0.5 + ph) + fall * 2.2;
    ctx.globalAlpha = (0.5 - Math.abs(fall - 0.5)) * 1.1 * env;
    ctx.fillStyle = i % 4 === 0 ? '#f4f6ff' : v.tint;
    const mr = Math.max(1, h * 0.0035 * (1 - fall * 0.6));
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * 0.92, mr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // the avatar, centered in the dark heart
  if (v.avatar) {
    const size = h * (EYECATCH_VIS.avatarFrac * 0.8) * (1 + EYECATCH_VIS.avatarZoom * v.t);
    ctx.globalAlpha = env;
    ctx.drawImage(v.avatar, cx - size / 2, cy - size / 2, size, size);
    ctx.globalAlpha = 1;
  }

  // the words, beneath the eye — fitted to the pane's width
  const px = fitTitlePx(ctx, v.title, h * EYECATCH_VIS.titleFrac, w * 0.86);
  const ty = h * 0.82;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = EYECATCH_VIS.font(px);
  ctx.globalAlpha = env;
  ctx.fillStyle = hexA(v.tint, 0.85);
  ctx.fillText(v.title, cx, ty + px * 0.06);
  ctx.fillStyle = '#f4f6ff';
  ctx.fillText(v.title, cx, ty);
  if (v.sub) {
    ctx.font = EYECATCH_VIS.font(h * EYECATCH_VIS.subFrac, 600, false);
    ctx.fillStyle = 'rgba(220,226,244,0.85)';
    ctx.fillText(v.sub, cx, ty + px * 0.6);
  }
  ctx.restore();
};

/** 'flank' — THE DEFAULT: the fighting-game cut-in. A skewed slice claims
 *  the caster's side of the screen while the WORLD STAYS IN THE SHOT — the
 *  art performs beside its own announcement, and only a light wash touches
 *  the field. Ally slices enter from the left, enemy slices from the right
 *  (the P1/P2 law); the name runs vertically along the slice's cut edge. */
const flank: EyecatchPainter = (ctx, v) => {
  const { w, h } = v;
  const F = EYECATCH_VIS.flank;
  const { env, tin, tout } = eyecatchEnv(v.t);
  if (env <= 0) return;
  const fromLeft = v.side === 'ally';
  const edge = fromLeft ? EYECATCH_VIS.allyEdge : EYECATCH_VIS.enemyEdge;
  /** THE MIRROR MAP: geometry is authored in the LEFT slice's frame and
   *  every drawn x crosses this — the right slice is the same card
   *  mirrored, while text and portrait still read forward (no scale(-1)
   *  trickery, so nothing ever renders backwards). */
  const mx = (x: number): number => fromLeft ? x : w - x;
  const fw = w * F.frac;
  const skew = h * F.skew;
  // slide: off-edge → seated (backOut settles with a nudge) → shoved off
  const sx = -(fw + skew) * ((1 - backOut(tin)) + (1 - tout));
  const xTop = sx + fw + skew * 0.5;   // inner edge, top
  const xBot = sx + fw - skew * 0.5;   // inner edge, bottom
  const slicePath = (): void => {
    ctx.beginPath();
    ctx.moveTo(mx(sx - 8), -4);
    ctx.lineTo(mx(xTop), -4);
    ctx.lineTo(mx(xBot), h + 4);
    ctx.lineTo(mx(sx - 8), h + 4);
    ctx.closePath();
  };

  ctx.save();
  // 1 · the light wash — the world dims to watch, but keeps performing
  ctx.fillStyle = `rgba(8,10,16,${(F.wash * env).toFixed(3)})`;
  ctx.fillRect(0, 0, w, h);
  if (v.side === 'enemy') { ctx.fillStyle = EYECATCH_VIS.enemyWash; ctx.fillRect(0, 0, w, h); }

  // 2 · the slice's void
  slicePath();
  const fill = ctx.createLinearGradient(mx(sx), 0, mx(sx + fw + skew), 0);
  fill.addColorStop(0, `rgba(7,7,13,${(F.fill * env).toFixed(3)})`);
  fill.addColorStop(1, `rgba(12,14,22,${(F.fill * 0.9 * env).toFixed(3)})`);
  ctx.fillStyle = fill;
  ctx.fill();

  // 3 · the card's insides, clipped to the cut
  ctx.save();
  slicePath();
  ctx.clip();
  // speed lines, streaming toward the cut edge
  const span = fw + skew + w * 0.15;
  for (let i = 0; i < F.lines; i++) {
    const seed = h01(i + 3);
    const ly = (i + 0.5) / F.lines * h;
    const len = fw * (0.25 + 0.45 * h01(i + 40));
    const speed = EYECATCH_VIS.lineSpeed * 0.5 * (0.5 + seed);
    const lx = sx - w * 0.05 + (((v.clock * speed + seed * span * 3) % span) + span) % span - len;
    const x0 = mx(lx), x1 = mx(lx + len);
    ctx.globalAlpha = (0.06 + 0.1 * h01(i + 80)) * env;
    ctx.fillStyle = i % 4 === 0 ? v.tint : '#e8ecf8';
    ctx.fillRect(Math.min(x0, x1), ly, Math.abs(x1 - x0), Math.max(1, h * 0.0022));
  }
  ctx.globalAlpha = 1;
  // the avatar — the caster, large, slightly alive, glowing off the void
  if (v.avatar) {
    const size = h * F.avatarFrac * (1 + EYECATCH_VIS.avatarZoom * v.t);
    const ax = mx(sx + fw * 0.52), ay = h * F.avatarY;
    const glow = ctx.createRadialGradient(ax, ay, size * 0.1, ax, ay, size * 0.7);
    glow.addColorStop(0, `rgba(255,255,255,${(0.14 * env).toFixed(3)})`);
    glow.addColorStop(0.55, hexA(v.tint, 0.2 * env));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(ax - size, ay - size, size * 2, size * 2);
    ctx.globalAlpha = env;
    ctx.drawImage(v.avatar, ax - size / 2, ay - size / 2, size, size);
    ctx.globalAlpha = 1;
  }
  // the name, running along the cut (bottom-up on the left card, top-down
  // on the right — the mirrored composition, nothing backwards)
  ctx.save();
  ctx.translate(mx(sx + fw - h * 0.048), h * 0.52);
  ctx.rotate(fromLeft ? -Math.PI / 2 : Math.PI / 2);
  const px = fitTitlePx(ctx, v.title, h * F.titleFrac, h * F.titleBudget);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = EYECATCH_VIS.font(px);
  ctx.globalAlpha = env;
  ctx.fillStyle = hexA(v.tint, 0.85);
  ctx.fillText(v.title, px * 0.06, px * 0.06);
  ctx.fillStyle = '#f4f6ff';
  ctx.fillText(v.title, 0, 0);
  ctx.restore();
  // the small line, grounded at the card's foot
  if (v.sub) {
    ctx.font = EYECATCH_VIS.font(h * EYECATCH_VIS.subFrac, 600, false);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = env;
    ctx.fillStyle = 'rgba(220,226,244,0.85)';
    ctx.fillText(v.sub, mx(sx + fw * 0.46), h * 0.955);
    ctx.globalAlpha = 1;
  }
  ctx.restore(); // the clip

  // 4 · the cut's lips — tint band inside, side-coded hairline on the edge
  ctx.beginPath();
  ctx.moveTo(mx(xTop - h * 0.011), -4);
  ctx.lineTo(mx(xBot - h * 0.011), h + 4);
  ctx.lineWidth = h * 0.014;
  ctx.strokeStyle = hexA(v.tint, 0.5 * env);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mx(xTop), -4);
  ctx.lineTo(mx(xBot), h + 4);
  ctx.lineWidth = h * 0.004;
  ctx.globalAlpha = env;
  ctx.strokeStyle = edge;
  ctx.stroke();
  ctx.restore();
};

/** 'shatter' — fractured crystal-prism panes radiating outward from an angled
 *  facet frame, with refractive hairline rays and sharp crystalline title bars. */
const shatter: EyecatchPainter = (ctx, v) => {
  const { w, h } = v;
  const { env, tin, tout } = eyecatchEnv(v.t);
  if (env <= 0) return;
  const fromLeft = v.side === 'ally';
  const edge = fromLeft ? EYECATCH_VIS.allyEdge : EYECATCH_VIS.enemyEdge;
  const cx = fromLeft ? w * 0.24 : w * 0.76;
  const cy = h * 0.48;
  const pop = backOut(tin) * tout;

  ctx.save();
  ctx.fillStyle = `rgba(6,10,18,${(0.32 * env).toFixed(3)})`;
  ctx.fillRect(0, 0, w, h);
  if (v.side === 'enemy') { ctx.fillStyle = EYECATCH_VIS.enemyWash; ctx.fillRect(0, 0, w, h); }

  // Faceted hexagonal shard backdrop + radiating fracture lines
  const rMain = h * 0.34 * pop;
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + (h01(i + 3) - 0.5) * 0.25;
    const len = rMain * (1.25 + h01(i + 19) * 0.75);
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang - 0.14) * rMain * 0.28, Math.sin(ang - 0.14) * rMain * 0.28);
    ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
    ctx.lineTo(Math.cos(ang + 0.12) * rMain * 0.52, Math.sin(ang + 0.12) * rMain * 0.52);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? hexA(v.tint, 0.22 * env) : `rgba(12,16,28,${(0.84 * env).toFixed(3)})`;
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, h * 0.0026);
    ctx.strokeStyle = i % 3 === 0 ? edge : hexA(v.tint, 0.75 * env);
    ctx.stroke();
  }
  // Central crystal hexagon frame + clipped avatar
  ctx.beginPath();
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2 - Math.PI / 6;
    const px = Math.cos(a) * rMain * 0.88;
    const py = Math.sin(a) * rMain * 0.88;
    if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = `rgba(8,12,22,${(0.92 * env).toFixed(3)})`;
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (v.avatar) {
    const av = rMain * 1.55 * (1 + v.t * 0.06);
    ctx.globalAlpha = env;
    ctx.drawImage(v.avatar, -av / 2, -av / 2, av, av);
  }
  ctx.restore();
  ctx.lineWidth = Math.max(2, h * 0.005);
  ctx.strokeStyle = hexA(v.tint, 0.9 * env);
  ctx.stroke();
  ctx.restore();

  // Sharp crystal title banner extending from the facet
  const tx = fromLeft ? w * 0.36 : w * 0.64;
  const ty = h * 0.78;
  const px = fitTitlePx(ctx, v.title, h * 0.086, w * 0.54);
  ctx.font = EYECATCH_VIS.font(px);
  ctx.textAlign = fromLeft ? 'left' : 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = env;
  ctx.fillStyle = hexA(v.tint, 0.88);
  ctx.fillText(v.title, tx + px * 0.05, ty + px * 0.05);
  ctx.fillStyle = '#f6f8ff';
  ctx.fillText(v.title, tx, ty);
  if (v.sub) {
    ctx.font = EYECATCH_VIS.font(h * EYECATCH_VIS.subFrac, 600, false);
    ctx.fillStyle = 'rgba(226,234,252,0.88)';
    ctx.fillText(v.sub, tx, ty + h * 0.048);
  }
  ctx.restore();
};

/** 'verdict' — vertical cathedral edict pillar dropping from the top edge with
 *  double-ruled seal borders, avatar medallion, and solemn proclamation type. */
const verdict: EyecatchPainter = (ctx, v) => {
  const { w, h } = v;
  const { env, tin, tout } = eyecatchEnv(v.t);
  if (env <= 0) return;
  const fromLeft = v.side === 'ally';
  const edge = fromLeft ? EYECATCH_VIS.allyEdge : EYECATCH_VIS.enemyEdge;
  const pw = w * 0.25;
  const px0 = fromLeft ? w * 0.055 : w - w * 0.055 - pw;
  const dropY = (1 - backOut(tin)) * -h + (1 - tout) * h * 0.45;

  ctx.save();
  ctx.fillStyle = `rgba(8,8,14,${(0.26 * env).toFixed(3)})`;
  ctx.fillRect(0, 0, w, h);
  if (v.side === 'enemy') { ctx.fillStyle = EYECATCH_VIS.enemyWash; ctx.fillRect(0, 0, w, h); }

  ctx.translate(0, dropY);
  // Vertical scroll / monolith body
  ctx.fillStyle = `rgba(10,11,18,${(0.94 * env).toFixed(3)})`;
  ctx.fillRect(px0, -12, pw, h + 24);
  ctx.strokeStyle = hexA(v.tint, 0.85 * env);
  ctx.lineWidth = Math.max(2, h * 0.005);
  ctx.strokeRect(px0 + h * 0.012, -12, pw - h * 0.024, h + 24);
  ctx.strokeStyle = edge;
  ctx.lineWidth = Math.max(1, h * 0.0022);
  ctx.strokeRect(px0, -12, pw, h + 24);

  // Medallion avatar at upper third
  const mCx = px0 + pw * 0.5;
  const mCy = h * 0.31;
  const mR = Math.min(pw * 0.38, h * 0.19);
  ctx.save();
  ctx.beginPath();
  ctx.arc(mCx, mCy, mR, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = hexA(v.tint, 0.22 * env);
  ctx.fillRect(mCx - mR, mCy - mR, mR * 2, mR * 2);
  if (v.avatar) {
    const av = mR * 2.15 * (1 + v.t * 0.05);
    ctx.globalAlpha = env;
    ctx.drawImage(v.avatar, mCx - av / 2, mCy - av / 2, av, av);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(mCx, mCy, mR, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(2, h * 0.0045);
  ctx.strokeStyle = hexA(v.tint, 0.9 * env);
  ctx.stroke();

  // Horizontal seal bar & title across the lower half
  const barY = h * 0.62;
  ctx.fillStyle = hexA(v.tint, 0.24 * env);
  ctx.fillRect(px0 - w * 0.02, barY - h * 0.065, pw + w * 0.34, h * 0.13);
  const titlePx = fitTitlePx(ctx, v.title, h * 0.078, pw + w * 0.30);
  ctx.font = EYECATCH_VIS.font(titlePx, 900, false);
  ctx.textAlign = fromLeft ? 'left' : 'right';
  ctx.textBaseline = 'middle';
  const tx = fromLeft ? px0 + h * 0.026 : px0 + pw - h * 0.026;
  ctx.globalAlpha = env;
  ctx.fillStyle = hexA(v.tint, 0.9);
  ctx.fillText(v.title, tx + 2, barY + 2);
  ctx.fillStyle = '#f8f6f0';
  ctx.fillText(v.title, tx, barY);
  if (v.sub) {
    ctx.font = EYECATCH_VIS.font(h * EYECATCH_VIS.subFrac, 600, true);
    ctx.fillStyle = 'rgba(232,228,218,0.88)';
    ctx.fillText(v.sub, tx, barY + h * 0.082);
  }
  ctx.restore();
};

/** 'horizon' — cinematic widescreen letterbox bars snapping onto top & bottom
 *  with a luminous equatorial horizon flare, keeping the battlefield framed
 *  center-stage while avatar and title ride the lower cinema band. */
const horizon: EyecatchPainter = (ctx, v) => {
  const { w, h } = v;
  const { env, tin, tout } = eyecatchEnv(v.t);
  if (env <= 0) return;
  const fromLeft = v.side === 'ally';
  const edge = fromLeft ? EYECATCH_VIS.allyEdge : EYECATCH_VIS.enemyEdge;
  const barH = h * 0.175 * Math.min(1.08, backOut(tin)) * tout;

  ctx.save();
  ctx.fillStyle = `rgba(6,8,14,${(0.18 * env).toFixed(3)})`;
  ctx.fillRect(0, 0, w, h);
  if (v.side === 'enemy') { ctx.fillStyle = EYECATCH_VIS.enemyWash; ctx.fillRect(0, 0, w, h); }

  // Top & bottom cinema letterbox bars
  ctx.fillStyle = `rgba(8,10,16,${(0.95 * env).toFixed(3)})`;
  ctx.fillRect(0, 0, w, barH);
  ctx.fillRect(0, h - barH, w, barH);

  // Glowing horizon lip lines
  ctx.fillStyle = hexA(v.tint, 0.85 * env);
  ctx.fillRect(0, barH - h * 0.005, w, h * 0.005);
  ctx.fillRect(0, h - barH, w, h * 0.005);
  ctx.fillStyle = edge;
  ctx.globalAlpha = env * 0.85;
  ctx.fillRect(0, barH, w, Math.max(1, h * 0.002));
  ctx.fillRect(0, h - barH - Math.max(1, h * 0.002), w, Math.max(1, h * 0.002));

  // Avatar medallion straddling the lower horizon seam
  const avSize = h * 0.28;
  const avX = fromLeft ? w * 0.13 : w * 0.87;
  const avY = h - barH * 0.72;
  if (v.avatar) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(avX, avY, avSize * 0.48, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = `rgba(10,14,24,${(0.92 * env).toFixed(3)})`;
    ctx.fillRect(avX - avSize / 2, avY - avSize / 2, avSize, avSize);
    ctx.globalAlpha = env;
    ctx.drawImage(v.avatar, avX - avSize / 2, avY - avSize / 2, avSize, avSize);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(avX, avY, avSize * 0.48, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(2, h * 0.0045);
    ctx.strokeStyle = hexA(v.tint, 0.9 * env);
    ctx.stroke();
  }

  // Title & sub inside the lower cinema band
  const tx = fromLeft ? w * 0.23 : w * 0.77;
  const ty = h - barH * 0.56;
  const titlePx = fitTitlePx(ctx, v.title, h * 0.076, w * 0.68);
  ctx.font = EYECATCH_VIS.font(titlePx);
  ctx.textAlign = fromLeft ? 'left' : 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = env;
  ctx.fillStyle = hexA(v.tint, 0.88);
  ctx.fillText(v.title, tx + 2, ty + 2);
  ctx.fillStyle = '#f4f7ff';
  ctx.fillText(v.title, tx, ty);
  if (v.sub) {
    ctx.font = EYECATCH_VIS.font(h * EYECATCH_VIS.subFrac, 600, false);
    ctx.fillStyle = 'rgba(220,228,246,0.86)';
    ctx.fillText(v.sub, tx, ty + h * 0.044);
  }
  ctx.restore();
};

/** Accent hex → rgba at alpha (tolerates #rgb/#rrggbb; else passes through). */
function hexA(hex: string, alpha: number): string {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  let c = m[1];
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const n = parseInt(c, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${clamp01(alpha).toFixed(3)})`;
}

/** THE OPEN REGISTRY — style id → painter. Data picks by id
 *  (UltimateSpec.style); unknown ids fall back to ULT_CFG.style upstream. */
export const EYECATCH_STYLES: Record<string, EyecatchPainter> = {
  flank,
  sunder,
  eclipse,
  shatter,
  verdict,
  horizon,
};

/** Register (or replace) a pane style — packages and mods welcome. */
export function registerEyecatchStyle(id: string, painter: EyecatchPainter): void {
  EYECATCH_STYLES[id] = painter;
}
