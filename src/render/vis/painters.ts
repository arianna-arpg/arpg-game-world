import { paintDockHoist } from './portsOfCall';
import { drawFoldFixture } from './fold';
import { drawTollStand } from './holdfast';
import { drawBoroughFixture } from './borough';
import { paintWardSeat } from './arenaBindings';
import { paintSwarmHabitat } from './swarmRise';
import { drawIronBrazier } from './ironBrazier';
import { surfaceBeat, surfaceGlint, surfaceSeat, type SurfaceMotion } from './surfaceMotion';
import { drawEarthwork, type EarthForm } from './earthworks';
import { drawArchedMarker, drawBoneHeap, drawBoundSheaf, drawVolcanicGlass, drawWeatheredStele } from './sceneryBodies';
import { plankTop } from './joinery';
import { fallenTimber, fallenRoll, fieldStone, knuckledBone, rootedStump } from './terrainProps';
import { tornGround } from './worldTears';
import { drawCrystalFace, drawCutStone, drawFaultSeam, drawSlabCourse, propSurface } from './propSurface';
import { paintRockFaceEntrance } from './rockFaceEntrance';
import { paintWaterSurface } from './waterSurface';
// ---------------------------------------------------------------------------
// DOODAD PAINTERS — the parametric painter library. Every doodad kind maps
// (in src/data/doodadVisuals.ts) to one of these painters plus params; the
// renderer just sorts groups by paint order and dispatches. Adding a LOOK is
// adding a data entry; adding a whole new VOCABULARY of look is adding one
// painter here. No draw code enumerates kinds.
//
// Painters run per frame (they animate); anything static-and-expensive should
// bake via vis/sprites.ts instead. Colors in params are ColorSpec strings:
// '#rrggbb' literal, or 'theme:<key>' / 'theme:<key>|#fallback' to read the
// zone theme — so one data entry skins itself per biome.
// ---------------------------------------------------------------------------

import { creatureTerrain } from './creatureTerrain';
import { paintStatue } from './statue';
import { paintNeedleCrown, type NeedleCrownSpec } from './needleCrown';
import { paintBroadleafCrown, type BroadleafCrownSpec } from './broadleafCrown';
import { doodadRuleOf, PALISADE_FACE, type Doodad } from '../../engine/levelgen';
import { registerDoodadFamily } from '../../engine/doodadFamilies';
import { isDoodadGround } from '../../world/regions';
import { rockFormBodies, rockSeedOf } from '../../engine/rockForms';
import type { World } from '../../engine/world';
import type { ZoneTheme } from '../../data/zones';
import { BIOMES } from '../../world/biomes';
import { hash01, mix, shade, withAlpha } from './color';
import { materialOf, rampOf, type Ramp } from './materials';
import { LightSightCache, polygonPath } from './sight';
import { musterHorn as drawMusterHorn } from './harborGate';
import { baked, drawGlow, drawGroupShadows, BAKE_SCALE, releaseCanvas, touchBaked } from './sprites';
import { paintBoneGrave } from './bonework';
import { registerVisCache } from './caches';
import { VIS_CFG } from './visConfig';

export interface PaintEnv {
  ctx: CanvasRenderingContext2D;
  theme: ZoneTheme;
  /** The sim clock (deterministic anims; never performance.now()). */
  time: number;
  world: World;
  /** THE SHADOW GOVERNOR (VIS_CFG.shadows): per-frame draw allowance shared
   *  by every shadow family — painters that cast decrement `left` and skip
   *  bodies under `minR` (world units, screen threshold pre-divided by
   *  zoom). Absent = ungoverned (bakes, portraits, forges). */
  shadowGate?: { left: number; minR: number };
  /** Active world-space camera rectangle during live world rendering; group-wide
   *  surface passes (water ripples, bog murk strands, ice glass sheen) clamp to
   *  this viewport so multi-region culled groups never scan off-screen spans. */
  view?: { x: number; y: number; w: number; h: number };
  /** THE WORD LAYER's sink (the renderer's private queueLabelAt, lent as a
   *  closure): queue one world-anchored line drawn at (x, y) AFTER the
   *  veils, revealed by whatever covers `probe` — one gate for every word
   *  on the field (roofs, crowns, room + sight veils); `key` dedups the
   *  per-frame reveal lookup. Absent = wordless (bakes, portraits, forges):
   *  a label is a LIVE read, so sites SKIP it rather than fillText — pixels
   *  frozen into a cached sprite could never honor the reveal gate. */
  labelSink?: (key: object, probe: { x: number; y: number }, x: number, y: number,
    text: string, color: string, opts?: { font?: string; stroke?: boolean }) => void;
}

/** CANOPY EYES spec (DoodadVisualDef.canopy.eyes → vis/canopyEyes.ts): the
 *  regard a sealed crown wears when nobody is looking. All fields default
 *  from VIS_CFG.canopyEyes. */
export interface CrownEyesSpec {
  /** Eye-pairs per crown. */
  count?: number;
  /** Pupil radius (px-ish; each pair jitters around it). */
  size?: number;
  color?: string;
  /** Blink cycles per second-ish (each pair phase-offset). */
  blinkRate?: number;
  /** Hero distance inside which the eyes are NEVER there (fade out). */
  reach?: number;
}

/** '#hex' literal or 'theme:key' / 'theme:key|#fallback'. */
export type ColorSpec = string;

export function resolveColor(spec: ColorSpec | undefined, theme: ZoneTheme, fallback = '#9a9aa0'): string {
  if (!spec) return fallback;
  if (!spec.startsWith('theme:')) return spec;
  const [key, fb] = spec.slice(6).split('|');
  const v = (theme as unknown as Record<string, string | undefined>)[key];
  return v ?? fb ?? fallback;
}

/** Resolve a color ONLY if the spec actually yields one: a 'theme:key' with no
 *  fallback resolves to undefined when the theme lacks the key. Biome-conditional
 *  accents ride this — moss on grove stone simply skips in the desert instead of
 *  painting the grey placeholder. */
export function resolveColorOpt(spec: ColorSpec | undefined, theme: ZoneTheme): string | undefined {
  if (!spec) return undefined;
  if (!spec.startsWith('theme:')) return spec;
  const [key, fb] = spec.slice(6).split('|');
  return (theme as unknown as Record<string, string | undefined>)[key] ?? fb ?? undefined;
}

export type GroupPainter = (env: PaintEnv, group: readonly Doodad[], def: DoodadVisualDef) => void;

/** Bounded 8-variant sprite cache for static multi-stroke painters (statues,
 *  bone piles, cairns, slabs, graves, pots) using the shared `sprites.ts` LRU.
 *  Caps cold GPU RenderTarget creation to ≤8 shared sprites per kind/radius
 *  so scrolling across new terrain chunks never allocates fresh RenderTargets. */
export function paintCachedDoodadGroup(
  env: PaintEnv,
  group: readonly Doodad[],
  def: DoodadVisualDef,
  halfFor: (o: Doodad) => number,
  paintOne: (ctx: CanvasRenderingContext2D, o: Doodad) => void,
  overlayOne?: (ctx: CanvasRenderingContext2D, o: Doodad) => void,
): void {
  const { ctx, theme, world } = env;
  const canCache = !!world && typeof document !== 'undefined' && VIS_CFG.ground.bakeDoodads;
  const spins = def.painter !== 'potCluster';
  for (let i = 0; i < group.length; i++) {
    const o = group[i];
    if (!canCache || o.kind === '__bake') {
      paintOne(ctx, o);
      overlayOne?.(ctx, o);
      continue;
    }
    const rq = Math.max(4, Math.round(o.radius / 4) * 4);
    const variant = wholeVariantOf(o);
    const key = `dg|${def.painter}|${paramsIdOf(def)}|${paramsIdOf(theme)}|${rq}|${variant}`;
    const fakeRadiusObj = { radius: rq } as Doodad;
    const half = halfFor(fakeRadiusObj);
    const spr = baked(key, half * 2, half * 2, (bctx) => {
      const fake = {
        kind: '__bake',
        radius: rq,
        rot: 0,
        pos: { x: variant * 1531.77 + 7.9, y: variant * 691.13 + 3.1 },
      } as unknown as Doodad;
      bctx.translate(-fake.pos.x, -fake.pos.y);
      paintOne(bctx, fake);
    });
    const scale = o.radius / rq;
    const drawHalf = half * scale;
    const rot = spins && o.rot !== undefined ? o.rot : 0;
    if (rot === 0) {
      ctx.drawImage(spr, o.pos.x - drawHalf, o.pos.y - drawHalf, drawHalf * 2, drawHalf * 2);
    } else {
      ctx.save();
      ctx.translate(o.pos.x, o.pos.y);
      ctx.rotate(rot);
      ctx.drawImage(spr, -drawHalf, -drawHalf, drawHalf * 2, drawHalf * 2);
      ctx.restore();
    }
    overlayOne?.(ctx, o);
  }
}

// --- THE PARAM CONTRACT ------------------------------------------------------
// A painter reads `def.params` through an UNCHECKED cast (`as unknown as
// XParams`) — TypeScript vouches for nothing, so an omitted required key is
// `undefined` at the read site and NaN geometry a line later: a body that
// silently fails to draw, with no witness anywhere. The contract used to live
// only in prose beside the data rows (doodadVisuals.ts, caul_sac).
//
// So it becomes DATA. Each painter that consumes a required key declares it
// here, beside its own interface; `painterParamGaps` is THE resolver, shared
// by boot validation (data/validate.ts) and the probe (probe_painterparams.ts)
// so the gate and the test can never read different contracts. Registration is
// OPT-IN: a painter whose params are all optional declares nothing and is
// simply never checked — the registry names obligations, never kinds.
//
// The read sites also carry `?? default` fallbacks now, so a miss DEGRADES to
// a drawn body instead of a blank frame. That is the mercy; this is the gate.

/** What a required param key must BE. 'color' is a ColorSpec string — the
 *  intent is worth naming in the warning even though the test is `typeof`. */
export type PainterParamType = 'number' | 'color' | 'string' | 'object';

/** Required keys of one painter's params, key → expected type. Optional keys
 *  are deliberately absent: this declares the FLOOR, not the shape. */
export type PainterParamSpec = Readonly<Record<string, PainterParamType>>;

const PAINTER_PARAMS: Record<string, PainterParamSpec> = {};

/** Declare a painter's required params. Sited beside the painter it speaks
 *  for; the id is the painter's key in PAINTERS (what a data row names). */
export function registerPainterParams(painter: string, required: PainterParamSpec): void {
  PAINTER_PARAMS[painter] = required;
}

export function painterParamSpec(painter: string): PainterParamSpec | undefined {
  return PAINTER_PARAMS[painter];
}

/** Every painter that has declared a contract. */
export function painterParamIds(): string[] {
  return Object.keys(PAINTER_PARAMS);
}

/** THE RESOLVER: what a params record OWES its painter. Returns one human
 *  phrase per violation (empty = the row satisfies its contract). A painter
 *  that declared nothing owes nothing. */
export function painterParamGaps(painter: string, params: Record<string, unknown> | undefined): string[] {
  const spec = PAINTER_PARAMS[painter];
  if (!spec) return [];
  const gaps: string[] = [];
  for (const [key, want] of Object.entries(spec)) {
    const v = params?.[key];
    if (v === undefined || v === null) { gaps.push(`missing '${key}' (${want})`); continue; }
    const ok = want === 'number' ? (typeof v === 'number' && Number.isFinite(v))
      : want === 'object' ? (typeof v === 'object' && !Array.isArray(v))
        : typeof v === 'string' && v.length > 0;
    if (!ok) gaps.push(`'${key}' should be ${want}, got ${Array.isArray(v) ? 'array' : typeof v}`);
  }
  return gaps;
}

export interface LightSpec {
  /** Light reach in world units (absolute), or negative = multiple of the
   *  doodad's radius (-2.5 → 2.5 × radius). */
  radius: number;
  color: ColorSpec;
  /** 0..1 punch through the darkness + bloom strength. */
  intensity: number;
  /** Flicker speed (campfires); 0/undefined = steady. */
  flicker?: number;
  /** THE BREATHING LIGHT — reach + intensity multiplier lerped on the sky's
   *  radiance (World.radiance()): `at0` applies in full dark, `at1` at high
   *  noon; an absent end defaults to 1, absent whole = steady. A NOCTURNAL
   *  lamp is `{ at1: 0 }` (lantern-blooms that open at dusk); a diurnal
   *  gleam is `{ at0: 0 }`. Under shelter radiance reads the flat cave
   *  twilight, so bioluminescence keeps glowing underground by
   *  construction. Composes with flicker exactly as flicker composes with
   *  the base (multiplied at collect; occlusion stays cached at the
   *  un-breathed widest reach). */
  radiance?: { at0?: number; at1?: number };
}

export interface DoodadVisualDef {
  painter: string;
  /** Live, local attachments drawn over the finished body, outside its sprite cache. */
  surfaceMotion?: SurfaceMotion;
  /** Ascending paint order. Liquids/grounds 6–38, chasm 40, bridge 44,
   *  standing objects 46–56, interactives/ritual 57–59. */
  order: number;
  params?: Record<string, unknown>;
  /** Sparse standing art repainted above its OWN ground shadow (0..1).
   * Other sight blockers still veil it; actors/ground underneath stay hidden.
   * Use for opaque solid-object painters, not ground, crowns or labels. */
  raisedSurface?: number;
  /** TERRAIN BLEND — mesh this ground-family kind into the land around it.
   *  The group's merged silhouette grows soft rings outward (feather world
   *  units) fading from `strength` to nothing, so a gravel road beds into
   *  the terrain instead of reading as a chain of stamped circles. Pure
   *  data per kind: a bog melds harder than grass, grass harder than
   *  gravel. Painted UNDER the kind's own painter.
   *  `mode` picks the silhouette: 'blob' (default) merges the discs as an
   *  organic patch — pools, grass, mud; 'path' strokes round-capped
   *  segments through CONSECUTIVE discs — the smooth band a chained stamp
   *  (a road) actually means, with breaks wherever the chain truly gaps.
   *  Beds are static, so they BAKE into the floor chunks by default
   *  (VIS_CFG.ground.bakeBlend); `live` opts a kind back into the per-frame
   *  pass — for a future kind whose bed must move or breathe. */
  blend?: { strength: number; feather: number; color: ColorSpec; mode?: 'blob' | 'path'; live?: boolean };
  /** Soft contact shadow under each doodad (alpha multiplier). */
  shadow?: number;
  /** DIRECTIONAL day-cycle shadow (sunCast): the body's cast reach as a
   *  multiplier on its radius. Trees stretch long; stones squat. */
  longShadow?: number;
  /** Emissive light contributed to the light layer. */
  light?: LightSpec;
  /** Canopy crown painter (occluding kinds draw this ABOVE actors). `live`
   *  opts THIS KIND's crowns out of the variant-sprite bake so the painter
   *  runs per frame (time-driven motion — THE CUT CONTRACT: what yields to
   *  the blade breathes). Reserve it for sparse kinds: a sealed forest
   *  holds hundreds of crowns and live-painting them was the frame drop.
   *  `eyes` opts the kind into the CANOPY EYES overlay (vis/canopyEyes.ts):
   *  pinprick regard blinking in the sealed roof that exists only where
   *  nobody is near enough to check — a LIVE overlay pass, so the crown
   *  itself keeps its bake and its composite slices. */
  canopy?: { painter: string; params?: Record<string, unknown>; live?: true; eyes?: CrownEyesSpec };
  /** Whole-doodad sprite baking for GROUND kinds whose painter is time-free
   *  ('static': brush clumps) or whose only time input is sway ('sway':
   *  ferns — baked at rest, swayed by a whole-sprite shear at blit). The
   *  painter still authors every pixel (wholeKindSprite runs it at bake);
   *  this flag only moves WHEN it runs. */
  bakeWhole?: 'static' | 'sway';
  /** Bake-canvas reach as a multiple of the doodad radius (default 1.7 —
   *  fern fronds arcing past the disc). A painter whose dressing fans wider
   *  (a mouth's stain skirt) raises it or the bake CLIPS the skirt; the blit
   *  centers itself off the sprite size, so no other seam moves. */
  bakeScope?: number;
}

// --- Shared path helpers -----------------------------------------------------

function blobPath(ctx: CanvasRenderingContext2D, group: readonly Doodad[], grow = 0): void {
  ctx.beginPath();
  for (const d of group) {
    ctx.moveTo(d.pos.x + d.radius + grow, d.pos.y);
    ctx.arc(d.pos.x, d.pos.y, Math.max(0.1, d.radius + grow), 0, Math.PI * 2);
  }
}

/** Stroke round-capped segments through CONSECUTIVE discs — the smooth band
 *  a chained stamp (a road) means. Per-segment width follows the two discs'
 *  radii (+grow); a jump wider than a body-and-a-half is a REAL gap (or a
 *  cull gap, or the next chain of the same kind) and breaks the stroke. */
export function pathBand(ctx: CanvasRenderingContext2D, group: readonly Doodad[], grow = 0): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  let curW = -1;
  let inChain = false;
  for (let i = 0; i < group.length; i++) {
    const a = group[i], b = group[i + 1];
    if (!b || Math.hypot(b.pos.x - a.pos.x, b.pos.y - a.pos.y) > (a.radius + b.radius) * 1.35) {
      if (inChain) {
        ctx.stroke();
        inChain = false;
        curW = -1;
      } else {
        // Lone disc (not already capped by an incoming segment): paint round dot.
        ctx.lineWidth = 0.1;
        ctx.beginPath();
        ctx.arc(a.pos.x, a.pos.y, Math.max(0.1, a.radius + grow), 0, Math.PI * 2);
        ctx.fill();
      }
      continue;
    }
    const w = Math.round(Math.max(0.2, a.radius + b.radius + grow * 2) * 2) * 0.5;
    if (!inChain) {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(a.pos.x, a.pos.y);
      ctx.lineTo(b.pos.x, b.pos.y);
      curW = w;
      inChain = true;
    } else if (Math.abs(w - curW) > 1.5) {
      ctx.stroke();
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(a.pos.x, a.pos.y);
      ctx.lineTo(b.pos.x, b.pos.y);
      curW = w;
    } else {
      ctx.lineTo(b.pos.x, b.pos.y);
    }
  }
  if (inChain) ctx.stroke();
}

// --- Cached gradient pool ------------------------------------------------------
// createRadialGradient per frame is an allocation + parse the hot painters
// (pods breathing every frame in bog country) cannot afford. Gradients are
// plain paint objects, reusable across frames ON THE SAME CONTEXT and they
// live in the CURRENT TRANSFORM at fill time — so local-space gradients pool
// perfectly. Keyed by full geometry+stops signature; callers quantize any
// breathing radii so a pulsing bulb cycles 2-3 entries instead of minting
// forever. Stops build lazily (only on a miss).
const gradPools = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>>();

export function cachedRadial(ctx: CanvasRenderingContext2D, key: string,
  x0: number, y0: number, r0: number, x1: number, y1: number, r1: number,
  stops: () => [number, string][]): CanvasGradient {
  let pool = gradPools.get(ctx);
  if (!pool) { pool = new Map(); gradPools.set(ctx, pool); }
  let g = pool.get(key);
  if (!g) {
    g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
    for (const [at, col] of stops()) g.addColorStop(at, col);
    if (pool.size > 512) pool.clear(); // palette shift / zone churn resets
    pool.set(key, g);
  }
  return g;
}

/** THE BLEND UNDERLAY (DoodadVisualDef.blend): paints a group's merged
 *  silhouette as stacked outward rings — a discrete gradient from `strength`
 *  at the body to nothing at `feather` — so ground kinds MESH into the
 *  terrain. 'blob' mode reuses blobPath (organic patches); 'path' mode rides
 *  pathBand (chained stamps read as one smooth band). Runs before the kind's
 *  own painter; the painter details over the bed. */
export function paintBlendUnderlay(env: PaintEnv, group: readonly Doodad[],
  def: DoodadVisualDef): void {
  const b = def.blend;
  if (!b || b.strength <= 0) return;
  const { ctx, theme } = env;
  const RINGS = 4;
  const color = resolveColor(b.color, theme);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.globalAlpha = b.strength / RINGS;
  for (let k = RINGS; k >= 1; k--) {
    const grow = b.feather * (k / RINGS);
    if (b.mode === 'path') {
      pathBand(ctx, group, grow);
    } else {
      blobPath(ctx, group, grow);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function jaggedPoly(ctx: CanvasRenderingContext2D, n: number, r: number, irr: number, seed: number, squashY = 1): void {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 - irr + irr * 2 * hash01(i, seed));
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr * squashY;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// --- Per-disc SPRITE BAKES ----------------------------------------------------
// The liquid painter used to allocate canvas gradients PER DISC PER FRAME
// (melt hearts, crawl glows, ford melds) and rasterize crust polygons inside a
// merged clip of the whole group — measured at ~170ms/frame on a caldera whose
// spiral pours ~2,600 lava discs. Every periodic look here is a fixed alpha
// PROFILE scaled by a scalar, so it bakes once (vis/sprites.ts LRU) and the
// runtime becomes drawImage-per-disc with globalAlpha carrying the animation.

/** A radial alpha-falloff disc of `color`: stops are [t, alphaFrac] pairs.
 *  Unit sprite (64px), blit scaled; animate via ctx.globalAlpha. */
function alphaDiscSprite(color: string, stops: readonly (readonly [number, number])[], key: string): HTMLCanvasElement {
  return baked(`ad|${key}|${color}`, 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 32);
    for (const [t, a] of stops) g.addColorStop(t, withAlpha(color, a));
    ctx.fillStyle = g;
    ctx.fillRect(-32, -32, 64, 64);
  });
}

/** How many seeded looks each per-disc bake family rolls: enough that no two
 *  neighbouring discs visibly repeat, few enough that the LRU stays warm. */
const DISC_VARIANTS = 12;

/** One lava disc's crust plates — fill and burning-seam stroke share the
 *  geometry; the caller decides which to emit. Original per-disc seeding, so
 *  a poured flow never tiles. Drawn only at BAKE time (inside the union
 *  clip), where its polygon raster is paid once per chunk, not per frame. */
function meltCrustPlates(ctx: CanvasRenderingContext2D, d: Doodad,
  mode: 'fill' | 'stroke'): void {
  const seed = ((d.pos.x * 7 + d.pos.y * 13) | 0) >>> 0;
  for (let i = 0; i < 3 + (seed % 3); i++) {
    const a = hash01(i, seed) * Math.PI * 2;
    const dd = Math.sqrt(hash01(i, seed + 7)) * d.radius * 0.7;
    const cx = d.pos.x + Math.cos(a) * dd, cy = d.pos.y + Math.sin(a) * dd;
    const pr = d.radius * (0.2 + hash01(i, seed + 11) * 0.22);
    ctx.beginPath();
    for (let k = 0; k <= 7; k++) {
      const ka = (k / 7) * Math.PI * 2;
      const kr = pr * (0.78 + 0.22 * Math.abs(Math.sin(ka * 2.5 + i + seed)));
      const px = cx + Math.cos(ka) * kr, py = cy + Math.sin(ka) * kr;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (mode === 'fill') ctx.fill(); else ctx.stroke();
  }
}

/** One whole grass/hedgerow tuft (5 clumps × 5 blades + chance flowers),
 *  variant-seeded and radius-bucketed. Sway rides a whole-sprite shear at
 *  draw time — one drawImage per tuft instead of 25 stroked curves. */
function tuftSprite(base: string, lit: string, flower: string | null,
  variant: number, r: number): HTMLCanvasElement {
  return baked(`tuft|${variant}|${r}|${base}|${flower ?? ''}`, r * 2 + 26, r * 2 + 26, (ctx) => {
    const seed = 104729 * (variant + 1);
    ctx.lineCap = 'round';
    const clumps = 5;
    for (let i = 0; i < clumps; i++) {
      const a = (i / clumps) * Math.PI * 2 + hash01(i, seed);
      const cx = Math.cos(a) * r * (0.3 + hash01(i, seed + 3) * 0.35);
      const cy = Math.sin(a) * r * (0.3 + hash01(i, seed + 5) * 0.35);
      for (let b = 0; b < 5; b++) {
        const off = (b - 2) * 1.7;
        const h = 5 + hash01(b, seed + i) * 4;
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = b % 2 ? base : lit;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx + off, cy + 3);
        ctx.quadraticCurveTo(cx + off, cy - h * 0.5, cx + off + (b - 2) * 0.8, cy - h);
        ctx.stroke();
      }
      if (flower && hash01(i, seed + 11) > 0.72) {
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = flower;
        ctx.beginPath();
        ctx.arc(cx, cy - 7, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  });
}

/** LILY PADS are static geometry (seeded off the pool's own discs), but they
 *  were re-derived per frame with an O(group²) coastline test — ~900k hypots
 *  a frame on an isle. Computed once per pool disc against the FULL kind
 *  group (culling can hide a neighbour and fake a coastline) and cached. */
interface PadSpot { x: number; y: number; r: number; dark: boolean; notch: number }
const padCache = new WeakMap<Doodad, PadSpot[]>();
const fullGroupCache = new WeakMap<readonly Doodad[], { rev: number; len: number; byKind: Map<string, Doodad[]> }>();

function fullKindGroup(world: World, kind: string): Doodad[] {
  const rev = world.doodadRev ?? 0;
  const len = world.doodads.length;
  let m = fullGroupCache.get(world.doodads);
  if (!m || m.rev !== rev || m.len !== len) {
    m = { rev, len, byKind: new Map() };
    fullGroupCache.set(world.doodads, m);
  }
  let list = m.byKind.get(kind);
  if (!list) {
    list = world.doodads.filter(d => !d.gone && d.kind === kind);
    m.byKind.set(kind, list);
  }
  return list;
}

function padsOf(world: World, w: Doodad): PadSpot[] {
  const hit = padCache.get(w);
  if (hit) return hit;
  const group = fullKindGroup(world, w.kind);
  const out: PadSpot[] = [];
  const seed = ((w.pos.x * 13 + w.pos.y * 29) | 0) >>> 0;
  const candidates = 10;
  for (let i = 0; i < candidates; i++) {
    if (hash01(i, seed) > 0.4) continue; // sparse and irregular
    const a = (i / candidates) * Math.PI * 2 + hash01(i, seed + 7) * 0.6;
    const ox = w.pos.x + Math.cos(a) * (w.radius + 9);
    const oy = w.pos.y + Math.sin(a) * (w.radius + 9);
    let interior = false;
    for (const o of group) {
      if (o === w) continue;
      const dd = Math.hypot(ox - o.pos.x, oy - o.pos.y);
      if (dd < o.radius) { interior = true; break; }
    }
    if (interior) continue; // mid-lake seam, not a shore
    const px = w.pos.x + Math.cos(a) * (w.radius - 7);
    const py = w.pos.y + Math.sin(a) * (w.radius - 7);
    const clump = 1 + Math.floor(hash01(i, seed + 13) * 3);
    for (let j = 0; j < clump; j++) {
      const off = (j - (clump - 1) / 2) * 7.5;
      out.push({
        x: px + Math.cos(a + Math.PI / 2) * off,
        y: py + Math.sin(a + Math.PI / 2) * off,
        r: 2.8 + hash01(i * 5 + j, seed) * 1.9,
        dark: j % 2 === 0,
        notch: a + Math.PI + (hash01(j, seed + i) - 0.5),
      });
    }
  }
  padCache.set(w, out);
  return out;
}

// --- LIQUID / GROUND BLOBS ---------------------------------------------------

export interface LiquidParams {
  /** Rim pass (grown silhouette under the core). */
  rim?: { color: ColorSpec; alpha: number; grow: number };
  /** The body fill. `grow` shrinks/grows PER DISC before the union: keep it
   *  ≥ 0 on poured kinds — a negative grow pulls lattice cells apart and the
   *  one body fragments into visible circles (use `heart` for inset tones). */
  core: { color: ColorSpec; alpha: number; grow?: number };
  /** An inset pass — same per-disc grow hazard as `core`: poured kinds
   *  should reach for `heart` instead of a negative grow. */
  inner?: { color: ColorSpec; alpha: number; grow: number };
  /** Soft murk WELLS: seeded, jittered radial lightening per disc, blitted
   *  inside the merged-silhouette clip at bake time — the union-safe inset
   *  that `core.grow < 0` used to fake on big single discs. The jitter keeps
   *  a pour's checker lattice from ever reading as a dot grid. */
  heart?: { color: ColorSpec; alpha?: number };
  /** Expanding rings over deep liquid (water). */
  ripples?: { color: ColorSpec };
  /** Drifting sine squiggles (bog murk): a GROUP pass — world-anchored rows
   *  clipped to the merged body, so a poured lattice never reads as circles
   *  and a whole marsh costs ONE stroke (the per-disc rows were the seam-
   *  revealing cousin of the ice sheen's per-disc storm). */
  squiggles?: { color: ColorSpec; spacing?: number; amp?: number };
  /** Ford overlay on `shallow` discs. `lighten` derives the tone from the
   *  CORE color (one hue family, depth told by tone); the fill is a soft
   *  per-disc radial gradient so shallows MELD into the deep, never a
   *  hard-cut second water. */
  fords?: { color?: ColorSpec; alpha: number; grow?: number; lighten?: number };
  /** Lily pads on the COASTLINE of pools: candidate rim spots that face
   *  open ground (not another water disc) grow pads — randomized, with
   *  natural clumps. Gated to lush biomes (data-listed). */
  pads?: { color: ColorSpec; biomes: string[] };
  /** Slow ember pulse over the body (cinder). */
  emberPulse?: { color: ColorSpec };
  /** Blade tufts scattered on the blob (grass) — clumped, two-tone, swaying. */
  tufts?: { color: ColorSpec; flower?: ColorSpec };
  /** Drifting surface highlight arcs (deep water's living sheen). */
  sheen?: { color: ColorSpec };
  /** Shared geographic waves, clipped to the merged ordinary-water body. */
  waterMotion?: boolean;
  /** Sliding diagonal glass bands (ice). */
  glassSheen?: { color: ColorSpec };
  /** Slow-orbiting molten glow blobs under the crust (lava). */
  crawl?: { color: ColorSpec };
  /** Static crust cracks (lava, dried beds). */
  crackle?: { color: ColorSpec };
  /** A slow swelling bubble that POPS on its cycle (bog). `density` scales
   *  each disc's chance of hosting one by its AREA, so a poured lattice
   *  breathes a few scattered wells — never one bubble per lattice cell. */
  bubbles?: { color: ColorSpec; density?: number };
  /** Wet darker blotches (mud). */
  blotch?: { color: ColorSpec };
  /** Pale floating scum patches (swamp). */
  scum?: { color: ColorSpec };
  /** Wet specular glints (gore). */
  glisten?: { color: ColorSpec };
  /** MOLTEN treatment (lava): per-well hot hearts glowing up through the
   *  body, under seeded dark crust PLATES with melt seams burning at their
   *  edges — pack ice over fire, spanning the merged flow. */
  melt?: { hot: ColorSpec; crust: ColorSpec };
  /** EMBER BED (cinder): dense coal glints across the merged body, each
   *  pulsing on its own clock, brightest at the bed's heart. */
  embers?: { color: ColorSpec; density?: number };
  /** ILLUSION FLICKER (the mirage's tell): a rare, brief blink — the disc's
   *  whole body dips translucent under a sideways shear for a beat, its
   *  sheen cutting out with it, on a seeded per-disc clock (periods jitter,
   *  so two illusions never sync). Outside the blink the draw is EXACTLY
   *  the shared statics + sheen a true pool uses — the tell is the blink,
   *  never the body. Implies a LIVE body (liquidBodyIsLive returns true for
   *  flicker kinds by construction: a chunk-baked body could neither blink
   *  nor vanish cleanly when a brittle pop calls the lie). Any liquid kind
   *  may wear one — a false lava seam or phantom blood pool is one row away. */
  flicker?: { every?: number; len?: number; dip?: number };
}

// The liquid family's floor: `core` is read bare (p.core.color/.alpha) at four
// sites including the blink's dimLiquid re-derive — an omitted one THROWS
// rather than merely drawing nothing.
registerPainterParams('liquid', { core: 'object' });

/** THE MERCY: a liquid missing its `core` still pours SOMETHING — the generic
 *  grey body, visible and obviously undressed — instead of throwing mid-frame.
 *  The gate above is what actually names the mistake. */
const LIQUID_CORE_FALLBACK = { color: '#9a9aa0', alpha: 0.85 } as const;
const liquidCore = (p: LiquidParams): LiquidParams['core'] => p.core ?? LIQUID_CORE_FALLBACK;

/** The STATIC body of a liquid group — rim silhouette, core fill, inset pass.
 *  Time-free, so it bakes into the ground chunks by default (the merged
 *  union path of a big pool rasterized most of the screen TWICE a frame;
 *  an isle's water ring alone measured ~17ms). Exported for the chunk
 *  baker; the live painter calls it only when baking is off (or a kind
 *  opts out via params.liveBody). */
export function paintLiquidBody(env: PaintEnv, group: readonly Doodad[],
  def: DoodadVisualDef): void {
  const p = (def.params ?? {}) as unknown as LiquidParams;
  const { ctx, theme } = env;
  if (p.rim) {
    ctx.globalAlpha = p.rim.alpha;
    ctx.fillStyle = resolveColor(p.rim.color, theme);
    blobPath(ctx, group, p.rim.grow);
    ctx.fill();
  }
  const core = liquidCore(p);
  ctx.globalAlpha = core.alpha;
  ctx.fillStyle = resolveColor(core.color, theme);
  blobPath(ctx, group, core.grow ?? 0);
  ctx.fill();
  if (p.inner) {
    ctx.globalAlpha = p.inner.alpha;
    ctx.fillStyle = resolveColor(p.inner.color, theme);
    blobPath(ctx, group, p.inner.grow);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Should this liquid kind's body render live (not baked)? One shared gate
 *  for the painter and the chunk baker so they can never both (or neither)
 *  paint it. */
export function liquidBodyIsLive(def: DoodadVisualDef): boolean {
  const p = def.params as { liveBody?: boolean; flicker?: unknown } | undefined;
  // A flickering body is live BY CONSTRUCTION — the blink re-draws it.
  return !VIS_CFG.ground.bakeLiquidBody || !!p?.liveBody || !!p?.flicker;
}

/** EVERYTHING about a liquid group that never moves: the body fills, the
 *  ford melds, and the molten crust (plates + seams + heart BASE glow, all
 *  inside the merged-silhouette clip — pack ice over fire, one body). The
 *  chunk baker calls this once per repaint; only the pulse/crawl/sparkle
 *  layers stay per-frame. */
export function paintLiquidStatics(env: PaintEnv, group: readonly Doodad[],
  def: DoodadVisualDef): void {
  const p = (def.params ?? {}) as unknown as LiquidParams;
  const { ctx, theme } = env;
  paintLiquidBody(env, group, def);
  if (p.fords) {
    const coreCol = resolveColor(liquidCore(p).color, theme);
    const fordCol = p.fords.lighten !== undefined
      ? shade(coreCol, p.fords.lighten)
      : resolveColor(p.fords.color, theme, coreCol);
    const spr = alphaDiscSprite(fordCol, [[0, 1], [0.62, 0.75], [1, 0]], 'ford');
    ctx.globalAlpha = p.fords.alpha;
    for (const d of group) {
      if (!d.shallow) continue;
      const r = Math.max(4, d.radius + (p.fords.grow ?? 0));
      ctx.drawImage(spr, d.pos.x - r, d.pos.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }
  if (p.heart) {
    // Murk wells: jittered soft lightening per disc, clipped to the merged
    // body — organic mottling over a pour, a soft heart on a lone stamp.
    const spr = alphaDiscSprite(resolveColor(p.heart.color, theme), [[0, 1], [1, 0]], 'heart');
    ctx.save();
    blobPath(ctx, group);
    ctx.clip();
    ctx.globalAlpha = p.heart.alpha ?? 0.3;
    for (const d of group) {
      const seed = ((d.pos.x * 7 + d.pos.y * 11) | 0) >>> 0;
      const r = d.radius * (0.8 + hash01(seed, 3) * 0.5);
      const x = d.pos.x + (hash01(seed, 7) - 0.5) * d.radius * 0.6;
      const y = d.pos.y + (hash01(seed, 11) - 0.5) * d.radius * 0.6;
      ctx.drawImage(spr, x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  if (p.melt) {
    const hot = resolveColor(p.melt.hot, theme);
    const crust = resolveColor(p.melt.crust, theme);
    ctx.save();
    blobPath(ctx, group);
    ctx.clip();
    // Heart BASE glow (the live pass breathes 0..0.3 on top → 0.35..0.65,
    // the original pulse band).
    const heart = alphaDiscSprite(hot, [[0, 1], [1, 0]], 'meltH');
    ctx.globalAlpha = 0.35;
    for (const d of group) {
      const r = d.radius * 0.95;
      ctx.drawImage(heart, d.pos.x - r, d.pos.y - r, r * 2, r * 2);
    }
    // Crust plates spanning the flow, their edges burning at rest strength.
    ctx.globalAlpha = 1;
    ctx.fillStyle = withAlpha(crust, 0.85);
    for (const d of group) meltCrustPlates(ctx, d, 'fill');
    ctx.strokeStyle = withAlpha(hot, 0.35);
    ctx.lineWidth = 1.4;
    for (const d of group) meltCrustPlates(ctx, d, 'stroke');
    ctx.restore();
  }
}

/** Reusable scratch span array for scanline circle-union clipping (bog murk strands). */
const squiggleIntervals: { lo: number; hi: number }[] = [];

/** Deep-water sheen: two bright arcs drifting across each pool — one home
 *  for the plain group pass and the illusion lane's per-disc draw. */
function paintLiquidSheen(env: PaintEnv, group: readonly Doodad[], p: LiquidParams): void {
  if (p.waterMotion && group.length) {
    const { ctx, view } = env;
    let x = Infinity, y = Infinity, right = -Infinity, bottom = -Infinity;
    for (const d of group) {
      x = Math.min(x, d.pos.x - d.radius); y = Math.min(y, d.pos.y - d.radius);
      right = Math.max(right, d.pos.x + d.radius); bottom = Math.max(bottom, d.pos.y + d.radius);
    }
    if (view) {
      x = Math.max(x, view.x - 48);
      y = Math.max(y, view.y - 48);
      right = Math.min(right, view.x + view.w + 48);
      bottom = Math.min(bottom, view.y + view.h + 48);
    }
    if (right > x && bottom > y) {
      paintWaterSurface(ctx, { x, y, w: right - x, h: bottom - y }, env.time, undefined, group);
    }
    return;
  }
  if (!p.sheen) return;
  const { ctx, theme, time } = env;
  const col = resolveColor(p.sheen.color, theme);
  ctx.lineCap = 'round';
  for (const d of group) {
    if (d.shallow) continue;
    for (let k = 0; k < 2; k++) {
      const drift = time * 0.35 + d.pos.x * 0.013 + k * 2.4;
      const a0 = (drift % (Math.PI * 2));
      ctx.globalAlpha = 0.13 + 0.06 * Math.sin(time * 1.1 + k);
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.5, d.radius * 0.06);
      ctx.beginPath();
      ctx.arc(d.pos.x, d.pos.y, d.radius * (0.45 + k * 0.24), a0, a0 + 1.1);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

/** Where a disc sits in its illusion-blink cycle (LiquidParams.flicker):
 *  k = 0 at rest, a 0→1→0 sine envelope through the blink; n = the blink
 *  ordinal (per-blink shear direction rolls off it). Pure clock math off
 *  the disc's own seed — deterministic, stateless, jittered per disc. */
function flickerAt(d: Doodad, time: number, f: NonNullable<LiquidParams['flicker']>): { k: number; n: number } {
  const seed = ((d.pos.x * 23 + d.pos.y * 47) | 0) >>> 0;
  const every = (f.every ?? 3.2) * (0.75 + hash01(seed, 29) * 0.5);
  const base = time + hash01(seed, 31) * every;
  const ph = base % every;
  const len = f.len ?? 0.12;
  const n = Math.floor(base / every);
  return { k: ph < len ? Math.sin(Math.PI * (ph / len)) : 0, n };
}

/** A def whose body alphas are scaled by `mul` — the blink's dimmed re-draw
 *  (allocated on blink frames only; the rest path never runs this). */
function dimLiquid(def: DoodadVisualDef, mul: number): DoodadVisualDef {
  const p = (def.params ?? {}) as unknown as LiquidParams;
  const params: LiquidParams = {
    ...p,
    rim: p.rim && { ...p.rim, alpha: p.rim.alpha * mul },
    core: { ...liquidCore(p), alpha: liquidCore(p).alpha * mul },
    inner: p.inner && { ...p.inner, alpha: p.inner.alpha * mul },
    heart: p.heart && { ...p.heart, alpha: (p.heart.alpha ?? 0.3) * mul },
  };
  return { ...def, params: params as unknown as Record<string, unknown> };
}

const liquid: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as LiquidParams;
  const { ctx, theme, time } = env;
  // THE ILLUSION LANE (params.flicker): each disc draws ALONE so its blink
  // can wrap everything it shows. At rest the draw IS the shared statics +
  // sheen every true pool uses (the reskin doctrine: the lie cannot drift
  // from the water it mimics); through the blink the body re-draws dimmed
  // under a sideways shear and the sheen cuts out for the beat.
  if (p.flicker) {
    for (const d of group) {
      const one = [d];
      const fl = flickerAt(d, time, p.flicker);
      if (fl.k <= 0) {
        paintLiquidStatics(env, one, def);
        paintLiquidSheen(env, one, p);
        continue;
      }
      const dip = 1 - (1 - (p.flicker.dip ?? 0.45)) * fl.k;
      const seed = ((d.pos.x * 23 + d.pos.y * 47) | 0) >>> 0;
      const dir = hash01(fl.n, seed + 5) < 0.5 ? -1 : 1;
      ctx.save();
      ctx.translate(d.pos.x, d.pos.y);
      ctx.transform(1, 0, dir * 0.13 * fl.k, 1, 0, 0);
      ctx.translate(-d.pos.x, -d.pos.y);
      paintLiquidStatics(env, one, dimLiquid(def, dip));
      ctx.restore();
    }
    return;
  }
  // Body + fords + molten crust normally bake with the floor chunks; a kind
  // that opted out (params.liveBody) — or a bakeLiquidBody=false fallback —
  // paints them here, exactly as the chunk baker would.
  if (liquidBodyIsLive(def)) paintLiquidStatics(env, group, def);
  const coreCol = resolveColor(liquidCore(p).color, theme);
  if (p.ripples) {
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = resolveColor(p.ripples.color, theme);
    ctx.lineWidth = 1.2;
    for (const d of group) {
      if (d.shallow) continue;
      const phase = (time * 0.5 + d.pos.x * 0.01) % 1;
      for (let k = 0; k < 2; k++) {
        const rr = ((phase + k * 0.5) % 1) * d.radius * 0.92;
        ctx.beginPath();
        ctx.arc(d.pos.x, d.pos.y, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  if (p.squiggles) {
    // Murk strands: WORLD-anchored sine rows analytically clipped to the merged
    // circle union per scanline `yy` — avoids rasterizing a full-screen non-convex
    // Skia GPU alpha clip mask over 40–100 discs every frame while producing the
    // exact same continuous strands in one unclipped stroke!
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const d of group) {
      x0 = Math.min(x0, d.pos.x - d.radius); y0 = Math.min(y0, d.pos.y - d.radius);
      x1 = Math.max(x1, d.pos.x + d.radius); y1 = Math.max(y1, d.pos.y + d.radius);
    }
    if (env.view) {
      x0 = Math.max(x0, env.view.x - 32);
      y0 = Math.max(y0, env.view.y - 32);
      x1 = Math.min(x1, env.view.x + env.view.w + 32);
      y1 = Math.min(y1, env.view.y + env.view.h + 32);
    }
    if (x1 > x0 && y1 > y0) {
      const S = p.squiggles.spacing ?? 32, amp = p.squiggles.amp ?? 2.6;
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = resolveColor(p.squiggles.color, theme);
      ctx.lineWidth = 1.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let yy = (Math.floor(y0 / S) + 0.5) * S; yy <= y1; yy += S) {
        let count = 0;
        for (let di = 0; di < group.length; di++) {
          const d = group[di];
          const dy = yy - d.pos.y;
          const r = d.radius - 0.8;
          if (r <= 1 || Math.abs(dy) >= r) continue;
          const dx = Math.sqrt(r * r - dy * dy);
          const lo = Math.max(x0, d.pos.x - dx);
          const hi = Math.min(x1, d.pos.x + dx);
          if (hi <= lo) continue;
          if (count < squiggleIntervals.length) {
            squiggleIntervals[count].lo = lo;
            squiggleIntervals[count].hi = hi;
          } else {
            squiggleIntervals.push({ lo, hi });
          }
          count++;
        }
        if (count === 0) continue;
        // Insertion-sort tiny active interval prefix [0..count-1] by `lo`.
        for (let i = 1; i < count; i++) {
          const loI = squiggleIntervals[i].lo, hiI = squiggleIntervals[i].hi;
          let j = i - 1;
          while (j >= 0 && squiggleIntervals[j].lo > loI) {
            squiggleIntervals[j + 1].lo = squiggleIntervals[j].lo;
            squiggleIntervals[j + 1].hi = squiggleIntervals[j].hi;
            j--;
          }
          squiggleIntervals[j + 1].lo = loI;
          squiggleIntervals[j + 1].hi = hiI;
        }
        const k = Math.round(yy / S);
        const phase = time * 1.5 + k * 1.7;
        let curLo = squiggleIntervals[0].lo;
        let curHi = squiggleIntervals[0].hi;
        const emitSpan = (lo: number, hi: number): void => {
          if (hi - lo < 2) return;
          ctx.moveTo(lo, yy + Math.sin(lo * 0.12 + phase) * amp);
          const firstX = Math.ceil(lo / 8) * 8;
          for (let x = firstX; x < hi; x += 8) {
            if (x > lo + 0.5) ctx.lineTo(x, yy + Math.sin(x * 0.12 + phase) * amp);
          }
          ctx.lineTo(hi, yy + Math.sin(hi * 0.12 + phase) * amp);
        };
        for (let i = 1; i < count; i++) {
          const iv = squiggleIntervals[i];
          if (iv.lo <= curHi + 1) {
            if (iv.hi > curHi) curHi = iv.hi;
          } else {
            emitSpan(curLo, curHi);
            curLo = iv.lo;
            curHi = iv.hi;
          }
        }
        emitSpan(curLo, curHi);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  if (p.pads) {
    // Lily pads live on the COASTLINE: candidate rim spots that face open
    // ground (the point just outside is covered by NO other disc of this
    // body) grow a pad clump. The coastline derivation is static per pool,
    // so it computes ONCE per disc (against the FULL kind group — see
    // padsOf) and per-frame work is just the cached spots' fills.
    const padCol = resolveColor(p.pads.color, theme);
    const padLit = shade(padCol, 0.14);
    for (const w of group) {
      if (w.shallow) continue;
      const wBiome = env.world.regionDefAt(w.pos, w.regionId).biome ?? '';
      if (!p.pads.biomes.includes(wBiome)) continue;
      for (const s of padsOf(env.world, w)) {
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = s.dark ? padLit : padCol;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        // The notch: a thin wedge of open water cut toward the deep.
        ctx.fillStyle = coreCol;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + Math.cos(s.notch - 0.3) * s.r * 1.1, s.y + Math.sin(s.notch - 0.3) * s.r * 1.1);
        ctx.lineTo(s.x + Math.cos(s.notch + 0.3) * s.r * 1.1, s.y + Math.sin(s.notch + 0.3) * s.r * 1.1);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  if (p.emberPulse) {
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(time * 1.9);
    ctx.fillStyle = resolveColor(p.emberPulse.color, theme);
    blobPath(ctx, group, -8);
    ctx.fill();
  }
  if (p.melt) {
    // MOLTEN PULSE: the hearts' baked base glow (chunk statics) breathes up
    // and down here — a soft-edged radial blit per disc whose alpha rides
    // the old pulse band (0.35 base + 0..0.3 live = 0.35..0.65). The crust
    // plates and seams are baked; only the fire moves.
    const hot = resolveColor(p.melt.hot, theme);
    const heart = alphaDiscSprite(hot, [[0, 1], [1, 0]], 'meltH');
    for (const d of group) {
      const a = 0.15 + 0.15 * Math.sin(time * 1.3 + d.pos.x * 0.02);
      if (a <= 0.01) continue;
      ctx.globalAlpha = a;
      const r = d.radius * 0.95;
      ctx.drawImage(heart, d.pos.x - r, d.pos.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }
  if (p.embers) {
    // EMBER BED: a cooling coal field — dense little glints, each on its
    // own clock, brightest toward each well's heart. Glints sit within
    // their own disc by construction, so no merged-group clip is needed.
    const col = resolveColor(p.embers.color, theme);
    for (const d of group) {
      const seed = ((d.pos.x * 11 + d.pos.y * 3) | 0) >>> 0;
      const n = Math.max(6, Math.round(d.radius * (p.embers.density ?? 0.3)));
      for (let i = 0; i < n; i++) {
        const a = hash01(i, seed) * Math.PI * 2;
        const dd = Math.sqrt(hash01(i, seed + 7)) * d.radius * 0.9;
        const beat = 0.5 + 0.5 * Math.sin(time * (0.8 + hash01(i, seed + 11) * 1.6) + i * 2.1);
        ctx.globalAlpha = Math.max(0, 0.2 + 0.6 * beat * (1 - dd / (d.radius * 1.1)));
        ctx.fillStyle = i % 4 ? col : shade(col, 0.3);
        ctx.beginPath();
        ctx.arc(d.pos.x + Math.cos(a) * dd, d.pos.y + Math.sin(a) * dd,
          0.8 + hash01(i, seed + 13) * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  paintLiquidSheen(env, group, p);
  if (p.glassSheen) {
    // Ice: diagonal glass bands sliding slowly — the frozen mirror. Drawn
    // per GROUP, not per disc: a few long diagonal bands sweep the whole
    // clipped sheet at CONSTANT cost. The old per-disc version (2 gradient
    // allocations + fills per disc per frame) turned a frozen RIVER — one
    // group, hundreds of lattice discs — into a per-frame stroke storm; the
    // harness caught it as a tundra hitch cluster.
    const col = resolveColor(p.glassSheen.color, theme);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const d of group) {
      x0 = Math.min(x0, d.pos.x - d.radius); y0 = Math.min(y0, d.pos.y - d.radius);
      x1 = Math.max(x1, d.pos.x + d.radius); y1 = Math.max(y1, d.pos.y + d.radius);
    }
    const span = Math.max(x1 - x0, y1 - y0);
    const bands = Math.min(4, 2 + (span > 600 ? 1 : 0) + (span > 1400 ? 1 : 0));
    ctx.save();
    blobPath(ctx, group);
    ctx.clip();
    ctx.lineCap = 'round';
    ctx.strokeStyle = col;
    // Bands run along the (1,1) diagonal and drift across the sheet's
    // anti-diagonal extent; each keeps its own phase.
    const reach = (x1 - x0) + (y1 - y0);
    for (let k = 0; k < bands; k++) {
      const drift = ((time * 26 + k * reach / bands + x0 * 0.3) % reach);
      const bx = x0 + drift, by = y1 - drift;
      ctx.beginPath();
      ctx.moveTo(bx - span, by - span);
      ctx.lineTo(bx + span, by + span);
      ctx.globalAlpha = 0.06;
      ctx.lineWidth = 30;
      ctx.stroke();
      ctx.globalAlpha = 0.08;
      ctx.lineWidth = 12;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  if (p.crawl) {
    // Molten crawl: glow blobs orbiting slowly beneath the crust — a baked
    // radial falloff blitted twice per disc (orbit ≤ 0.82r keeps it inside).
    const col = resolveColor(p.crawl.color, theme);
    const spr = alphaDiscSprite(col, [[0, 0.4], [1, 0]], 'crawl');
    ctx.globalAlpha = 1;
    for (const d of group) {
      for (let k = 0; k < 2; k++) {
        const a = time * (0.22 + k * 0.13) * (k % 2 ? -1 : 1) + d.pos.x * 0.02 + k * 2.6;
        const ox = d.pos.x + Math.cos(a) * d.radius * 0.42;
        const oy = d.pos.y + Math.sin(a) * d.radius * 0.42;
        const rr = d.radius * 0.4;
        ctx.drawImage(spr, ox - rr, oy - rr, rr * 2, rr * 2);
      }
    }
  }
  if (p.crackle) {
    // Crust cracks: static jagged seams over the cooled skin.
    const col = resolveColor(p.crackle.color, theme);
    ctx.strokeStyle = withAlpha(col, 0.55);
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    for (const d of group) {
      const seed = ((d.pos.x * 5 + d.pos.y * 11) | 0) >>> 0;
      for (let i = 0; i < 3; i++) {
        let x = d.pos.x + (hash01(i, seed) - 0.5) * d.radius;
        let y = d.pos.y + (hash01(i, seed + 3) - 0.5) * d.radius;
        const ang0 = hash01(i, seed + 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 3; s++) {
          const ang = ang0 + (hash01(i * 5 + s, seed) - 0.5) * 1.6;
          x += Math.cos(ang) * d.radius * 0.3;
          y += Math.sin(ang) * d.radius * 0.3;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
  }
  if (p.bubbles) {
    // The bog breathes: a bubble swells on its own clock, POPS (a fading
    // ring), and starts again. Growing rings batch into one stroke!
    const col = resolveColor(p.bubbles.color, theme);
    const dens = p.bubbles.density ?? 0.35;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    let anyGrow = false;
    for (const d of group) {
      const seed = ((d.pos.x * 3 + d.pos.y * 13) | 0) >>> 0;
      if (hash01(seed, 29) > (d.radius * d.radius * dens) / 3200) continue;
      const period = 2.6 + hash01(seed, 5) * 2.2;
      const cyc = ((time + hash01(seed, 9) * period) % period) / period;
      if (cyc >= 0.8) continue;
      const bx = d.pos.x + (hash01(seed, 13) - 0.5) * d.radius * 0.9;
      const by = d.pos.y + (hash01(seed, 17) - 0.5) * d.radius * 0.9;
      const br = 1.5 + cyc * 4.5;
      ctx.moveTo(bx + br, by);
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      anyGrow = true;
    }
    if (anyGrow) ctx.stroke();
    ctx.lineWidth = 1.2;
    for (const d of group) {
      const seed = ((d.pos.x * 3 + d.pos.y * 13) | 0) >>> 0;
      if (hash01(seed, 29) > (d.radius * d.radius * dens) / 3200) continue;
      const period = 2.6 + hash01(seed, 5) * 2.2;
      const cyc = ((time + hash01(seed, 9) * period) % period) / period;
      if (cyc < 0.8) continue;
      const bx = d.pos.x + (hash01(seed, 13) - 0.5) * d.radius * 0.9;
      const by = d.pos.y + (hash01(seed, 17) - 0.5) * d.radius * 0.9;
      const pop = (cyc - 0.8) / 0.2;
      ctx.globalAlpha = 0.5 * (1 - pop);
      ctx.beginPath();
      ctx.arc(bx, by, 5 + pop * 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (p.blotch) {
    // Wet mud patches: darker irregular pools inside the bed.
    const col = resolveColor(p.blotch.color, theme);
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.24;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      for (const d of group) {
        const seed = ((d.pos.x * 17 + d.pos.y * 7) | 0) >>> 0;
        const a = hash01(i, seed) * Math.PI * 2;
        const rr = Math.sqrt(hash01(i, seed + 3)) * d.radius * 0.6;
        const cx = d.pos.x + Math.cos(a) * rr, cy = d.pos.y + Math.sin(a) * rr;
        const rx = d.radius * (0.16 + hash01(i, seed + 7) * 0.14), ry = d.radius * 0.12;
        const rot = hash01(i, seed + 9) * 3;
        ctx.moveTo(cx + Math.cos(rot) * rx, cy + Math.sin(rot) * rx);
        ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (const d of group) {
      const cx = d.pos.x - d.radius * 0.24, cy = d.pos.y - d.radius * 0.24;
      const rx = d.radius * 0.18, ry = d.radius * 0.07;
      ctx.moveTo(cx + Math.cos(-0.6) * rx, cy + Math.sin(-0.6) * rx);
      ctx.ellipse(cx, cy, rx, ry, -0.6, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  if (p.scum) {
    // Swamp scum: pale mats adrift on the standing murk (batched into 2 fills!).
    const col = resolveColor(p.scum.color, theme);
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.2;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      for (const d of group) {
        const seed = ((d.pos.x * 9 + d.pos.y * 5) | 0) >>> 0;
        const a = hash01(i, seed) * Math.PI * 2 + time * 0.06 * (i % 2 ? 1 : -1);
        const rr = d.radius * (0.3 + hash01(i, seed + 3) * 0.25);
        const cx = d.pos.x + Math.cos(a) * d.radius * 0.4;
        const cy = d.pos.y + Math.sin(a) * d.radius * 0.4;
        ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        ctx.ellipse(cx, cy, rr, rr * 0.6, a, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }
  if (p.glisten) {
    // Gore glisten: wet specular pinpricks, faintly pulsing.
    const col = resolveColor(p.glisten.color, theme);
    ctx.fillStyle = col;
    for (const d of group) {
      const seed = ((d.pos.x * 11 + d.pos.y * 3) | 0) >>> 0;
      for (let i = 0; i < 4; i++) {
        const a = hash01(i, seed) * Math.PI * 2;
        const rr = Math.sqrt(hash01(i, seed + 5)) * d.radius * 0.7;
        ctx.globalAlpha = 0.25 + 0.2 * Math.sin(time * 2.2 + i * 1.8 + seed);
        ctx.beginPath();
        ctx.arc(d.pos.x + Math.cos(a) * rr, d.pos.y + Math.sin(a) * rr, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (p.tufts) {
    // RICH TUFTS: clumps of curved blades, two-tone, gently SWAYING. Each
    // tuft is a baked variant sprite (see tuftSprite) and the sway rides a
    // whole-sprite shear — one blit per tuft instead of 25 stroked curves
    // per tuft per frame, which is what dragged the Fields' hedgerows down.
    const base = resolveColor(p.tufts.color, theme);
    const lit = shade(base, 0.22);
    const flower = p.tufts.flower ? resolveColor(p.tufts.flower, theme) : null;
    ctx.globalAlpha = 1;
    for (const g of group) {
      const seed = ((g.pos.x * 13 + g.pos.y * 5) | 0) >>> 0;
      const rq = Math.max(6, Math.round(g.radius / 4) * 4); // radius bucket
      const spr = tuftSprite(base, lit, flower, seed % DISC_VARIANTS, rq);
      const sway = Math.sin(time * 1.7 + g.pos.x * 0.05) * 1.6;
      const half = spr.width / 2;
      // Mirroring (not rotating — blades must stay upright) breaks repeats.
      const flip = hash01(seed, 3) > 0.5 ? -1 : 1;
      ctx.save();
      ctx.translate(g.pos.x, g.pos.y);
      ctx.transform(flip, 0, -sway / 12, 1, 0, 0);      // the lean (blade-tip px → shear)
      ctx.drawImage(spr, -half, -half);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
};

// --- STANDING OBJECTS --------------------------------------------------------

export interface MoundParams {
  earth?: EarthForm;
  surface?: ColorSpec;
  /** Displaced masonry or fieldstone on an opened earthwork. */
  rubble?: ColorSpec;
  color: ColorSpec;
  edge?: ColorSpec;
  material?: string;
  /** Diagonal cross-hatch inside the disc (stone). */
  hatch?: boolean;
  /** Pale barnacle blotch (sea rock). */
  barnacle?: ColorSpec;
}

registerPainterParams('mound', { color: 'color' });

/** A lit mound with ramp-based volume — rocks stop being flat pancakes. */
const mound: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as MoundParams;
  const { ctx, theme } = env;
  for (const o of group) {
    const base = resolveColor(p.color, theme);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot !== undefined) ctx.rotate(o.rot);
    if (p.earth) {
      const stone = p.rubble ? resolveColor(p.rubble, theme) : undefined;
      drawEarthwork(ctx, o.radius, Math.floor(hash01(o.pos.x,o.pos.y)*65536), p.earth,
        base, resolveColor(p.surface, theme, base), theme.floor, stone);
      ctx.restore();
      continue;
    }
    const ramp = rampOf(base, materialOf(p.material ?? 'stone'));
    const seed = Math.floor(hash01(o.pos.x,o.pos.y)*65536);
    const r = o.radius;
    ctx.beginPath();
    for (let i=0;i<15;i++) {
      const a=i*Math.PI*2/15, extent=r*(.83+.17*hash01(seed,i));
      const x=Math.cos(a)*extent, y=Math.sin(a)*extent*.87;
      if (i) ctx.lineTo(x,y); else ctx.moveTo(x,y);
    }
    ctx.closePath();
    ctx.fillStyle=propSurface(ctx,base,p.material ?? 'stone',r); ctx.fill();
    ctx.strokeStyle=p.edge ? resolveColor(p.edge,theme) : ramp.outline;
    ctx.lineWidth=Math.max(.65,r*.042); ctx.stroke();
    ctx.save(); ctx.clip();
    for(let i=0;i<5;i++) {
      const y=r*(-.69+i*.30);
      ctx.beginPath(); ctx.moveTo(-r,y+r*.16);
      ctx.bezierCurveTo(-r*.53,y-r*.24,r*.18,y+r*.29,r,y-r*.15);
      ctx.strokeStyle=withAlpha(i%2 ? ramp.light : ramp.shadow,.68);
      ctx.lineWidth=r*(i%2 ? .085 : .135); ctx.stroke();
    }
    if (p.hatch) {
      ctx.globalAlpha = 0.15;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.2;
      const sp = Math.max(5, o.radius * 0.5);
      for (let d = -o.radius; d <= o.radius; d += sp) {
        ctx.beginPath(); ctx.moveTo(d, -o.radius); ctx.lineTo(d + o.radius * 2, o.radius); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(d, o.radius); ctx.lineTo(d + o.radius * 2, -o.radius); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (p.barnacle) {
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = resolveColor(p.barnacle, theme);
      ctx.beginPath();
      ctx.arc(-o.radius * 0.3, -o.radius * 0.3, o.radius * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    ctx.restore();
  }
};

// --- THE ROCK GRAMMAR ---------------------------------------------------------
// Rocks stopped being circles. Every stone rolls a deterministic FORM from its
// position — mono boulder, split pair, or a clustered outcrop with shoulder
// stones — builds an angular low-frequency silhouette, and shades it facet by
// facet against the one shared sun (VIS_CFG.lightAngle). Everything else is a
// composable accent on params, each one CHANCE-ROLLED per stone so no two
// neighbours dress alike: strata bedding, fracture seams, mineral grain, moss
// and lichen (theme-gated — they skip biomes without the key), quartz glints,
// barnacle crusts, wet surf-shine, pebble skirts, and a snow cap that follows
// World.snowCover. One painter, every biome's stone: a new rock look is a
// params row, never new code.

export interface RockParams {
  color: ColorSpec;
  edge?: ColorSpec;
  material?: string;
  /** Facet light/shadow swing multiplier (spires push past 1). */
  contrast?: number;
  /** Chance a stone renders as a split pair / shoulder outcrop (default 0.45). */
  cluster?: number;
  /** PINNACLE mode: one tight body, harder apex light, a bright sun-catch. */
  spire?: boolean;
  /** Sedimentary bedding bands (~30% of stones). */
  strata?: { color?: ColorSpec; alpha?: number };
  /** Dark fracture seams (approximate count per stone). */
  cracks?: number;
  /** Mineral stipple. */
  grain?: boolean;
  /** Soft moss blotches hugging the shade side (~55% of stones where the
   *  theme resolves the color). */
  moss?: { color: ColorSpec };
  /** Pale lichen rosettes on the weather side (~40% of stones). */
  lichen?: { color?: ColorSpec };
  /** Crusted tide-line rings on the low side (sea stones). */
  barnacle?: ColorSpec;
  /** A glinting mineral vein catching the light on a slow cycle (~18%). */
  quartz?: { color?: ColorSpec };
  /** Wet specular arcs (surf-washed stone). */
  wet?: boolean;
  /** Ground-contact scatter: a dust shadow + pebbles tying the stone down. */
  skirt?: { color?: ColorSpec; alpha?: number };
  /** Snow settles on the crown as World.snowCover builds — taiga stones whiten
   *  under a falling front and shed it again as the melt runs. */
  snowCap?: { color?: ColorSpec };
}

registerPainterParams('boulder', { color: 'color' });

interface RockBody { cx: number; cy: number; r: number; seed: number; squash: number }

/** Trace one stone's silhouette path and return its rim points. Low-frequency
 *  bulges + per-vert jitter: craggy but MASSIVE — never star-spiky. */
function traceRock(ctx: CanvasRenderingContext2D, b: RockBody): { x: number; y: number }[] {
  const verts = 9 + (b.seed % 3);
  const bulgeA = hash01(b.seed, 51) * Math.PI * 2;
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < verts; i++) {
    const a = (i / verts) * Math.PI * 2;
    const bulge = 0.11 * Math.sin(a * 2 + bulgeA) + 0.07 * Math.sin(a * 3 - bulgeA * 1.7);
    const jit = (hash01(i, b.seed) - 0.5) * 0.18;
    const rr = b.r * (0.88 + bulge + jit);
    pts.push({ x: b.cx + Math.cos(a) * rr, y: b.cy + Math.sin(a) * rr * b.squash });
  }
  ctx.beginPath();
  pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.closePath();
  return pts;
}

/** One stone body: silhouette, sun-keyed facets, ridge seams, apex sun-catch,
 *  rim stroke. Returns the rim points for accent placement. */
function drawRockBody(ctx: CanvasRenderingContext2D, b: RockBody, ramp: Ramp,
  edge: string, contrast: number, spire: boolean): { x: number; y: number }[] {
  const pts = traceRock(ctx, b);
  ctx.fillStyle = ramp.base;
  ctx.fill();
  // FACETS: wedges from a sun-side apex, each toned by its outward bearing —
  // the up-left faces catch light, the down-right faces fall into shade.
  const L = VIS_CFG.lightAngle;
  const ax = b.cx + Math.cos(L) * b.r * (spire ? 0.14 : 0.28);
  const ay = b.cy + Math.sin(L) * b.r * (spire ? 0.14 : 0.28) * b.squash;
  for (let i = 0; i < pts.length; i++) {
    const v0 = pts[i], v1 = pts[(i + 1) % pts.length];
    const mid = Math.atan2((v0.y + v1.y) / 2 - b.cy, (v0.x + v1.x) / 2 - b.cx);
    const lit = Math.cos(mid - L) + (hash01(i, b.seed + 7) - 0.5) * 0.55;
    ctx.fillStyle = shade(ramp.base, lit * (lit >= 0 ? 0.2 : 0.26) * contrast);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(v0.x, v0.y);
    ctx.lineTo(v1.x, v1.y);
    ctx.closePath();
    ctx.fill();
  }
  // Ridge seams running off the apex, then the crown's bright sun-catch.
  ctx.strokeStyle = withAlpha(ramp.outline, 0.3);
  ctx.lineWidth = 1;
  for (let i = 0; i < pts.length; i += 3) {
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
  }
  ctx.fillStyle = withAlpha(ramp.highlight, spire ? 0.5 : 0.26);
  ctx.beginPath();
  ctx.ellipse(ax, ay, b.r * (spire ? 0.3 : 0.24), b.r * (spire ? 0.2 : 0.16) * b.squash, L, 0, Math.PI * 2);
  ctx.fill();
  traceRock(ctx, b);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  return pts;
}

interface RockBakeEntry {
  canvas: HTMLCanvasElement;
  half: number;
  size: number;
  x: number;
  y: number;
  r: number;
  rot: number;
  theme: ZoneTheme;
  def: DoodadVisualDef;
  snowStep: number;
  os: number;
  hasQuartz: boolean;
  squash: number;
  mainCx: number;
  mainCy: number;
  mainR: number;
}

const MAX_ROCK_BAKES = 450;
const rockBakeMap = new WeakMap<Doodad, RockBakeEntry>();
const rockBakeQueue: Doodad[] = [];

function sweepGoneRockBakes(): void {
  let write = 0;
  for (let i = 0; i < rockBakeQueue.length; i++) {
    const d = rockBakeQueue[i];
    if (d.gone) {
      const old = rockBakeMap.get(d);
      if (old) {
        releaseCanvas(old.canvas);
        rockBakeMap.delete(d);
      }
    } else {
      rockBakeQueue[write++] = d;
    }
  }
  rockBakeQueue.length = write;
}

function trimRockBakes(keep: number): void {
  sweepGoneRockBakes();
  const cap = Math.max(0, keep);
  while (rockBakeQueue.length > cap) {
    const d = rockBakeQueue.shift()!;
    const old = rockBakeMap.get(d);
    if (old) {
      releaseCanvas(old.canvas);
      rockBakeMap.delete(d);
    }
  }
}

registerVisCache({
  id: 'rockBakes',
  count: () => rockBakeQueue.length,
  bytes: () => {
    let b = 0;
    for (const d of rockBakeQueue) {
      const e = rockBakeMap.get(d);
      if (e) b += e.canvas.width * e.canvas.height * 4;
    }
    return b;
  },
  onRegionSwap: () => sweepGoneRockBakes(),
  onZoneSwap: () => trimRockBakes(200),
  onRunSwap: () => trimRockBakes(0),
});

function paintBoulderBody(
  ctx: CanvasRenderingContext2D,
  o: Doodad,
  p: RockParams,
  theme: ZoneTheme,
  base: string,
  ramp: Ramp,
  edgeCol: string,
  contrast: number,
  seed: number,
  squash: number,
  snowCover: number,
): { mainCx: number; mainCy: number; mainR: number } {
  if (p.skirt) {
    ctx.globalAlpha = p.skirt.alpha ?? 0.16;
    ctx.fillStyle = p.skirt.color ? resolveColor(p.skirt.color, theme) : shade(base, -0.4);
    ctx.beginPath();
    ctx.ellipse(0, o.radius * 0.06, o.radius * 1.12, o.radius * 0.98, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const rf = doodadRuleOf(o.kind).rockForm;
  const spec = rf ?? {
    ...(p.cluster !== undefined ? { cluster: p.cluster } : {}),
    ...(p.spire ? { spire: true } : {}),
  };
  const rawBodies = rockFormBodies(seed, o.radius, spec);
  let mainPts: { x: number; y: number }[] = [];
  let mainCx = 0, mainCy = 0, mainR = o.radius;
  for (let bi = 0; bi < rawBodies.length; bi++) {
    const rb = rawBodies[bi];
    const b: RockBody = { cx: rb.cx, cy: rb.cy, r: rb.r, seed: rb.seed, squash };
    const pts = drawRockBody(ctx, b, ramp, edgeCol, contrast * (bi === 0 ? 1 : 0.85), !!p.spire);
    if (bi === 0) {
      mainPts = pts;
      mainCx = b.cx; mainCy = b.cy; mainR = b.r;
    }
  }
  const main: RockBody = { cx: mainCx, cy: mainCy, r: mainR, seed: rawBodies[0].seed, squash };
  if (p.strata && main.r > 10 && hash01(seed, 101) < 0.3) {
    ctx.save();
    traceRock(ctx, main);
    ctx.clip();
    const sc = p.strata.color ? resolveColor(p.strata.color, theme) : shade(base, -0.3);
    const sa = hash01(seed, 61) * Math.PI;
    ctx.strokeStyle = withAlpha(sc, p.strata.alpha ?? 0.3);
    ctx.lineWidth = Math.max(1.2, main.r * 0.08);
    for (let k = -2; k <= 2; k++) {
      const off = k * main.r * 0.3 + (hash01(k + 2, seed + 67) - 0.5) * main.r * 0.12;
      const px = Math.cos(sa + Math.PI / 2) * off, py = Math.sin(sa + Math.PI / 2) * off;
      ctx.beginPath();
      ctx.moveTo(main.cx + px - Math.cos(sa) * main.r * 1.1, main.cy + py - Math.sin(sa) * main.r * 1.1);
      ctx.quadraticCurveTo(main.cx + px + Math.cos(sa + Math.PI / 2) * main.r * 0.12,
        main.cy + py + Math.sin(sa + Math.PI / 2) * main.r * 0.12,
        main.cx + px + Math.cos(sa) * main.r * 1.1, main.cy + py + Math.sin(sa) * main.r * 1.1);
      ctx.stroke();
    }
    ctx.restore();
  }
  const crackN = Math.round((p.cracks ?? 0) * (0.4 + hash01(seed, 71) * 1.3));
  if (crackN > 0 && mainPts.length) {
    ctx.strokeStyle = withAlpha(ramp.outline, 0.55);
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    for (let i = 0; i < crackN; i++) {
      const start = mainPts[(seed + i * 4) % mainPts.length];
      let x = start.x, y = start.y;
      let ang = Math.atan2(main.cy - y, main.cx - x);
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 3; s++) {
        ang += (hash01(i * 5 + s, seed + 77) - 0.5) * 1.2;
        x += Math.cos(ang) * main.r * 0.3;
        y += Math.sin(ang) * main.r * 0.3;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      if (hash01(i, seed + 83) > 0.6) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang + 1.1) * main.r * 0.18, y + Math.sin(ang + 1.1) * main.r * 0.18);
        ctx.stroke();
      }
    }
  }
  if (p.grain && main.r > 8) {
    ctx.save();
    traceRock(ctx, main);
    ctx.clip();
    const n = Math.min(18, Math.max(5, Math.round(main.r * 0.55)));
    for (let i = 0; i < n; i++) {
      const a = hash01(i, seed + 111) * Math.PI * 2;
      const d = Math.sqrt(hash01(i, seed + 117)) * main.r * 0.85;
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = i % 2 ? shade(base, 0.3) : shade(base, -0.32);
      ctx.fillRect(main.cx + Math.cos(a) * d, main.cy + Math.sin(a) * d, 1.2, 1.2);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  if (p.moss && main.r > 9 && hash01(seed, 121) < 0.55) {
    const mc = resolveColorOpt(p.moss.color, theme);
    if (mc) {
      const shadeSide = VIS_CFG.lightAngle + Math.PI;
      for (let i = 0; i < 2 + (seed % 2); i++) {
        const a = shadeSide + (hash01(i, seed + 127) - 0.5) * 1.8;
        const d = main.r * (0.4 + hash01(i, seed + 131) * 0.4);
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = mc;
        ctx.beginPath();
        ctx.ellipse(main.cx + Math.cos(a) * d, main.cy + Math.sin(a) * d * squash,
          main.r * (0.2 + hash01(i, seed + 137) * 0.16), main.r * 0.14,
          hash01(i, seed + 139) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = mc;
      ctx.lineWidth = Math.max(1.4, main.r * 0.1);
      ctx.beginPath();
      ctx.arc(main.cx, main.cy, main.r * 0.86, shadeSide - 0.7, shadeSide + 0.7);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  if (p.lichen && main.r > 9 && hash01(seed, 151) < 0.4) {
    const lc = resolveColor(p.lichen.color, theme, '#aab89a');
    for (let i = 0; i < 2 + (seed % 3); i++) {
      const a = hash01(i, seed + 157) * Math.PI * 2;
      const d = Math.sqrt(hash01(i, seed + 163)) * main.r * 0.6;
      const cx = main.cx + Math.cos(a) * d, cy = main.cy + Math.sin(a) * d;
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = lc;
      ctx.beginPath();
      ctx.arc(cx, cy, 1.1, 0, Math.PI * 2);
      ctx.fill();
      for (let k = 0; k < 5; k++) {
        const ka = (k / 5) * Math.PI * 2 + i;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ka) * 2.4, cy + Math.sin(ka) * 2.4, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  if (p.barnacle) {
    const bc = resolveColor(p.barnacle, theme);
    const n = 4 + (seed % 4);
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + (hash01(i, seed + 191) - 0.5) * 2;
      const d = main.r * (0.55 + hash01(i, seed + 197) * 0.32);
      const cx = main.cx + Math.cos(a) * d, cy = main.cy + Math.sin(a) * d * squash;
      const br = 1.2 + hash01(i, seed + 199) * 1.4;
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = bc;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, br, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = shade(bc, -0.3);
      ctx.beginPath();
      ctx.arc(cx, cy, br * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (p.wet) {
    ctx.strokeStyle = withAlpha('#eef8ff', 0.28);
    ctx.lineCap = 'round';
    for (const f of [0.56, 0.74]) {
      ctx.lineWidth = Math.max(1.2, main.r * 0.07);
      ctx.beginPath();
      ctx.arc(main.cx, main.cy, main.r * f, VIS_CFG.lightAngle - 0.7, VIS_CFG.lightAngle + 0.5);
      ctx.stroke();
    }
  }
  if (p.snowCap && snowCover > 0.04) {
    const sc = resolveColor(p.snowCap.color, theme, '#edf5fb');
    ctx.save();
    traceRock(ctx, main);
    ctx.clip();
    const L = VIS_CFG.lightAngle;
    const sx = main.cx + Math.cos(L) * main.r * 0.32;
    const sy = main.cy + Math.sin(L) * main.r * 0.32 * squash;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, main.r * 1.02);
    g.addColorStop(0, withAlpha(sc, 0.85 * snowCover));
    g.addColorStop(0.6, withAlpha(sc, 0.5 * snowCover));
    g.addColorStop(1, withAlpha(sc, 0));
    ctx.fillStyle = g;
    ctx.fillRect(main.cx - main.r, main.cy - main.r, main.r * 2, main.r * 2);
    ctx.restore();
  }
  if (p.skirt && o.radius > 10) {
    const n = 3 + (seed % 4);
    for (let i = 0; i < n; i++) {
      const a = hash01(i, seed + 211) * Math.PI * 2;
      const d = o.radius * (0.95 + hash01(i, seed + 217) * 0.18);
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = shade(base, hash01(i, seed + 223) * 0.36 - 0.16);
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d, 1.5 + hash01(i, seed + 227) * 1.6,
        1.1 + hash01(i, seed + 229), a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  return { mainCx, mainCy, mainR };
}

function paintBoulderQuartz(
  ctx: CanvasRenderingContext2D,
  p: RockParams,
  theme: ZoneTheme,
  ramp: Ramp,
  seed: number,
  squash: number,
  mainCx: number,
  mainCy: number,
  mainR: number,
  time: number,
): void {
  const qc = resolveColor(p.quartz?.color, theme, ramp.highlight);
  const a0 = hash01(seed, 177) * Math.PI * 2;
  let x = mainCx + Math.cos(a0) * mainR * 0.7, y = mainCy + Math.sin(a0) * mainR * 0.7 * squash;
  let ang = a0 + Math.PI;
  ctx.strokeStyle = withAlpha(qc, 0.32 + 0.24 * Math.sin(time * 1.1 + seed));
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let s = 0; s < 3; s++) {
    ang += (hash01(s, seed + 181) - 0.5) * 0.9;
    x += Math.cos(ang) * mainR * 0.42;
    y += Math.sin(ang) * mainR * 0.42;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
}

const boulder: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as RockParams;
  const { ctx, theme, time, world } = env;
  const base = resolveColor(p.color, theme);
  const ramp = rampOf(base, materialOf(p.material ?? 'stone'));
  const edgeCol = p.edge ? resolveColor(p.edge, theme) : withAlpha(ramp.outline, 0.9);
  const contrast = p.contrast ?? 1;
  const baseSnow = world ? world.snowCover : 0;
  const seamlessSnow = !!(world && world.seamlessSurfaceActive);
  const canBake = typeof document !== 'undefined' && VIS_CFG.ground.bakeDoodads;
  const os = Math.max(1.25, BAKE_SCALE.value);

  for (const o of group) {
    const rawSnow = p.snowCap && world ? (seamlessSnow ? world.seamlessSnowCoverAt(o.pos.x, o.pos.y) : baseSnow) : 0;
    const snowStep = p.snowCap && rawSnow > 0.04 ? Math.round(Math.min(1, rawSnow) * 16) : 0;
    const qSnow = snowStep / 16;
    const seed = rockSeedOf(o.pos.x, o.pos.y);
    const rot = o.rot ?? 0;
    if (canBake) {
      let entry = rockBakeMap.get(o);
      if (!entry || entry.x !== o.pos.x || entry.y !== o.pos.y || entry.r !== o.radius
        || entry.rot !== rot || entry.theme !== theme || entry.def !== def
        || entry.snowStep !== snowStep || entry.os !== os) {
        const squash = 0.86 + hash01(seed, 3) * 0.14;
        const half = Math.max(8, Math.ceil(o.radius * 1.48 + 8));
        const size = half * 2;
        const canvas = entry?.canvas ?? document.createElement('canvas');
        canvas.width = Math.ceil(size * os);
        canvas.height = Math.ceil(size * os);
        const bctx = canvas.getContext('2d')!;
        bctx.setTransform(os, 0, 0, os, half * os, half * os);
        if (rot !== 0) bctx.rotate(rot);
        const { mainCx, mainCy, mainR } = paintBoulderBody(
          bctx, o, p, theme, base, ramp, edgeCol, contrast, seed, squash, qSnow,
        );
        const hasQuartz = !!(p.quartz && mainR > 10 && hash01(seed, 171) < 0.18);
        const isNew = !entry;
        entry = {
          canvas, half, size, x: o.pos.x, y: o.pos.y, r: o.radius, rot,
          theme, def, snowStep, os, hasQuartz, squash, mainCx, mainCy, mainR,
        };
        rockBakeMap.set(o, entry);
        if (isNew) {
          rockBakeQueue.push(o);
          if (rockBakeQueue.length > MAX_ROCK_BAKES) trimRockBakes(MAX_ROCK_BAKES);
        }
      }
      ctx.drawImage(entry.canvas, o.pos.x - entry.half, o.pos.y - entry.half, entry.size, entry.size);
      if (entry.hasQuartz) {
        ctx.save();
        ctx.translate(o.pos.x, o.pos.y);
        if (rot !== 0) ctx.rotate(rot);
        paintBoulderQuartz(ctx, p, theme, ramp, seed, entry.squash, entry.mainCx, entry.mainCy, entry.mainR, time);
        ctx.restore();
      }
      continue;
    }

    const squash = 0.86 + hash01(seed, 3) * 0.14;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (rot !== 0) ctx.rotate(rot);
    const { mainCx, mainCy, mainR } = paintBoulderBody(
      ctx, o, p, theme, base, ramp, edgeCol, contrast, seed, squash, rawSnow,
    );
    if (p.quartz && mainR > 10 && hash01(seed, 171) < 0.18) {
      paintBoulderQuartz(ctx, p, theme, ramp, seed, squash, mainCx, mainCy, mainR, time);
    }
    ctx.restore();
  }
};

/** A CAIRN — somebody STACKED these: courses of rounded stones tightening to a
 *  lit capstone. Deliberately regular against the rock grammar's wild outcrops —
 *  a waymark on moors, passes and pilgrim roads. */
const cairnHalf = (o: Doodad): number => Math.ceil(o.radius * 1.15) + 4;
const cairnPainter: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec; edge?: ColorSpec; form?: 'shot'|'bone' };
  const { theme } = env;
  const base = resolveColor(p.color, theme, theme.obstacle);
  const ramp = rampOf(base, materialOf('stone'));
  const edge = p.edge ? resolveColor(p.edge, theme) : ramp.outline;
  paintCachedDoodadGroup(env, group, def, cairnHalf, (ctx, o) => {
    const seed = ((o.pos.x * 11 + o.pos.y * 3) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot !== undefined) ctx.rotate(o.rot);
    // Courses climb inward — higher stones draw LIGHTER (closer to the sun).
    const courses: { n: number; ring: number; r: number; tone: string }[] = [
      { n: 4 + (seed % 2), ring: o.radius * 0.56, r: o.radius * 0.4, tone: shade(ramp.base, -0.08) },
      { n: 3, ring: o.radius * 0.27, r: o.radius * 0.36, tone: shade(ramp.base, 0.07) },
      { n: 1, ring: 0, r: o.radius * 0.34, tone: shade(ramp.base, 0.2) },
    ];
    for (let ci = 0; ci < courses.length; ci++) {
      const c = courses[ci];
      for (let i = 0; i < c.n; i++) {
        const a = (i / c.n) * Math.PI * 2 + ci * 0.6 + hash01(i, seed + ci) * 0.3;
        const x = Math.cos(a) * c.ring, y = Math.sin(a) * c.ring;
        const rr = c.r * (0.85 + hash01(i * 3 + ci, seed) * 0.3);
        if(p.form==='shot'){
          const g=ctx.createRadialGradient(x-rr*.32,y-rr*.44,0,x,y,rr);
          g.addColorStop(0,shade(c.tone,.54));g.addColorStop(.34,c.tone);g.addColorStop(1,edge);
          ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,rr,0,Math.PI*2);ctx.fill();
        }else if(p.form==='bone'){
          ctx.save();ctx.translate(x,y-ci*rr*.4);ctx.rotate(a*.91);
          knuckledBone(ctx,rr*2.35,c.tone);ctx.restore();
        }else{
          fieldStone(ctx,x,y-ci*o.radius*.15,rr*1.16,rr*.84,mix(c.tone,edge,.14),seed+i+ci*4);
        }
      }
    }
    ctx.restore();
  });
};

/** SCREE — a walkable spill of weather-rounded gravel: the mountain's loose
 *  change. Two-tone pebbles with sun-side crescents over a faint bed wash —
 *  rounder and denser than masonry rubble; natural where rubble is ruin. */
const scree: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec };
  const { ctx, theme } = env;
  const base = resolveColor(p.color, theme, theme.obstacle);
  // The gaps between angular stones expose the actual ground.
  for (const d of group) {
    const seed = ((d.pos.x * 29 + d.pos.y * 11) | 0) >>> 0;
    const n = Math.min(22, Math.max(6, Math.round(d.radius * 0.38)));
    for (let i = 0; i < n; i++) {
      const a = hash01(i, seed) * Math.PI * 2;
      const dd = Math.sqrt(hash01(i, seed + 5)) * d.radius * 0.9;
      const x = d.pos.x + Math.cos(a) * dd, y = d.pos.y + Math.sin(a) * dd;
      const pr = 1.6 + hash01(i, seed + 9) * 2.6;
      ctx.globalAlpha = .92;
      fieldStone(ctx,x,y,pr*1.32,pr*.87,base,seed+i*53);
    }
    // Fine grit between the stones.
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = shade(base, -0.3);
    for (let i = 0; i < n >> 1; i++) {
      const a = hash01(i, seed + 31) * Math.PI * 2;
      const dd = Math.sqrt(hash01(i, seed + 37)) * d.radius * 0.85;
      ctx.fillRect(d.pos.x + Math.cos(a) * dd, d.pos.y + Math.sin(a) * dd, 1.1, 1.1);
    }
    ctx.globalAlpha = 1;
  }
};

export interface ShardParams {
  points: number;
  color: ColorSpec;
  material?: string;
  /** A chipped volcanic glass outcrop. */
  glass?: ColorSpec;
  /** Pulsing lit core (crystal). */
  coreGlow?: { color: ColorSpec };
  /** Accent-stroked facet edge (obsidian). */
  edgeGlow?: { color: ColorSpec; alpha: number };
  /** Light MOTES rising off the crystals, each on its own cycle (the
   *  Descent's light spots — any glowing kind may opt in). */
  motes?: { color: ColorSpec; count?: number };
}

// `points` feeds jaggedPoly's vertex count — omitted, the whole silhouette is
// NaN and the crystal simply is not there.
registerPainterParams('shard', { points: 'number', color: 'color' });

/** Faceted crystalline/volcanic shards. */
const shard: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as ShardParams;
  const { ctx, theme, time } = env;
  const points = p.points ?? 6; // THE MERCY: a crystal, not a NaN silhouette
  for (const o of group) {
    const base = resolveColor(p.color, theme);
    const ramp = rampOf(base, materialOf(p.material ?? 'crystal'));
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    const ridgeX = -o.radius * 0.18, ridgeY = -o.radius * 0.28;
    if (p.glass) {
      drawVolcanicGlass(ctx, o.radius, Math.floor(hash01(o.pos.x, o.pos.y) * 65536), base, resolveColor(p.glass, theme));
    } else {
      // Each plane terminates at an actual vertex of the seeded silhouette.
      const seed = (o.pos.x * 7 + o.pos.y) | 0;
      const step = Math.PI * 2 / points;
      let x = o.radius * (0.7 + 0.6 * hash01(0, seed)), y = 0;
      for (let i = 1; i <= points; i++) {
        const a = i * step, rad = o.radius * (0.7 + 0.6 * hash01(i % points, seed));
        const nextX = Math.cos(a) * rad, nextY = Math.sin(a) * rad;
        const light = Math.cos(a - step * 0.5 - VIS_CFG.lightAngle);
        ctx.fillStyle = light > 0.45 ? ramp.light : light < -0.45 ? ramp.shadow : ramp.base;
        ctx.beginPath(); ctx.moveTo(ridgeX, ridgeY); ctx.lineTo(x, y); ctx.lineTo(nextX, nextY);
        ctx.closePath(); ctx.fill();
        x = nextX; y = nextY;
      }
    }
    if (p.edgeGlow) {
      ctx.globalAlpha = p.edgeGlow.alpha;
      ctx.strokeStyle = resolveColor(p.edgeGlow.color, theme);
      ctx.lineWidth = 1.5;
      jaggedPoly(ctx, points, o.radius, 0.3, (o.pos.x * 7 + o.pos.y) | 0);
      ctx.stroke();
    }
    if (p.coreGlow) {
      // The core sits at its mid glow — the LIVE pulse rides the kind's
      // light.flicker (the glow_cap doctrine: ambient pulses belong to the
      // light layer, at parity with every other emissive). This keeps the
      // body time-free, so moteless shard kinds may bakeWhole; motes below
      // are the one live element left, and mote-bearing kinds stay live.
      const core = resolveColor(p.coreGlow.color, theme);
      ctx.globalAlpha = 1;
      drawGlow(ctx, ridgeX, ridgeY, o.radius * 0.65, core, 0.46);
      drawCrystalFace(ctx, ridgeX, ridgeY, o.radius * 0.14, o.radius * 0.29, core, p.material);
    }
    if (p.motes) {
      // Motes drift up off the facets, brightest mid-rise, reborn each cycle.
      const col = resolveColor(p.motes.color, theme);
      const seed = ((o.pos.x * 11 + o.pos.y * 5) | 0) >>> 0;
      ctx.fillStyle = col;
      for (let i = 0; i < (p.motes.count ?? 4); i++) {
        const period = 2.2 + hash01(i, seed) * 1.8;
        const cyc = ((time + hash01(i, seed + 3) * period) / period) % 1;
        const a = hash01(i, seed + 7) * Math.PI * 2;
        const dd = o.radius * (0.3 + hash01(i, seed + 11) * 0.6);
        ctx.globalAlpha = 0.7 * Math.sin(cyc * Math.PI);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * dd, Math.sin(a) * dd - cyc * o.radius * 1.1,
          0.9 + hash01(i, seed + 13) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

export interface VentParams {
  rim: ColorSpec; throat: ColorSpec; hot: ColorSpec; core: ColorSpec;
}

registerPainterParams('vent', { rim: 'color', throat: 'color', hot: 'color', core: 'color' });

/** Molten vents: obsidian rim, pulsing throat, bright core. */
/** VENTS — a CRATER, not circles-in-circles: a scorched apron fan, a
 *  form-rolled crust rim of wedge slabs, a throat that falls away down a
 *  real depth gradient to the melt breathing at the bottom, crawl-flecks
 *  orbiting in it, spatter freckles cooling on the apron. Geysers wear the
 *  same bones in spring-water colors; palettes stay pure params. */
const vent: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as VentParams;
  const { ctx, theme, time } = env;
  const rimCol = resolveColor(p.rim, theme);
  const throatCol = resolveColor(p.throat, theme);
  const hotCol = resolveColor(p.hot, theme);
  const coreCol = resolveColor(p.core, theme);
  for (const v of group) {
    const seed = ((v.pos.x * 13 + v.pos.y * 7) | 0) >>> 0;
    const r = v.radius;
    const glow = 0.5 + 0.5 * Math.sin(time * 3.3 + seed * 0.1);
    ctx.save();
    ctx.translate(v.pos.x, v.pos.y);
    // Scorched apron fanning out around the mouth.
    const ag = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.6);
    ag.addColorStop(0, withAlpha(shade(rimCol, -0.2), 0.35));
    ag.addColorStop(1, withAlpha(shade(rimCol, -0.2), 0));
    ctx.fillStyle = ag;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2); ctx.fill();
    // Cooled spatter freckles on the apron.
    for (let i = 0; i < 4 + (seed % 3); i++) {
      const a = hash01(i, seed + 61) * Math.PI * 2;
      const d = r * (1.15 + hash01(i, seed + 67) * 0.45);
      ctx.fillStyle = withAlpha(shade(hotCol, -0.25), 0.5);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 1 + hash01(i, seed + 71) * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // The crust rim: a jagged ring of heaved slabs, seamed into wedges.
    const verts = 11 + (seed % 3);
    const rimPts: { x: number; y: number }[] = [];
    for (let i = 0; i < verts; i++) {
      const a = (i / verts) * Math.PI * 2;
      const rr = r * (1.06 + hash01(i, seed) * 0.22);
      rimPts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr });
    }
    ctx.fillStyle = shade(rimCol, 0.08);
    ctx.beginPath();
    rimPts.forEach((pt, i) => { if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(rimCol, -0.5), 0.9);
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // Wedge seams radiating across the rim ring.
    ctx.strokeStyle = withAlpha(shade(rimCol, -0.45), 0.55);
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 6 + (seed % 3); i++) {
      const a = hash01(i, seed + 17) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88);
      ctx.lineTo(Math.cos(a) * r * 1.24, Math.sin(a) * r * 1.24);
      ctx.stroke();
    }
    // The THROAT: rock lip falling away to the melt at the bottom.
    const tg = ctx.createRadialGradient(0, 0, r * 0.06, 0, 0, r * 0.92);
    tg.addColorStop(0, hotCol);
    tg.addColorStop(0.34, shade(hotCol, -0.3));
    tg.addColorStop(0.72, throatCol);
    tg.addColorStop(1, shade(throatCol, 0.22));
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2); ctx.fill();
    // Crawl-flecks orbiting slowly in the melt.
    for (let k = 0; k < 3; k++) {
      const a = time * (0.3 + k * 0.14) * (k % 2 ? -1 : 1) + hash01(k, seed + 23) * Math.PI * 2;
      const d = r * (0.14 + hash01(k, seed + 29) * 0.18);
      ctx.globalAlpha = 0.4 + 0.4 * glow;
      ctx.fillStyle = shade(hotCol, 0.25);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, Math.max(1, r * 0.05), 0, Math.PI * 2);
      ctx.fill();
    }
    // The breathing core — and its white-hot pinprick.
    ctx.globalAlpha = 0.45 + 0.5 * glow;
    const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.3);
    cg.addColorStop(0, coreCol);
    cg.addColorStop(1, withAlpha(coreCol, 0));
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.5 + 0.45 * glow;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, Math.max(1, r * 0.05), 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

export interface PodParams {
  form?: 'sac' | 'bloom' | 'resin' | 'wisp' | 'hive';
  body: ColorSpec; glow: ColorSpec;
  aspectY: number; glowY: number; glowR: number; pulseRate: number;
  /** Horizontal band seams (a woven hive says 3); disables mottle. */
  bands?: number;
  /** Vein tracery crawling the membrane (flesh pods). */
  veins?: ColorSpec;
}

// THE KNOWN OFFENDER, the one the prose beside caul_sac warned about: four
// bare numerics feeding the breath, the aspect and the inner gradient. Any
// one missing was a NaN gradient and a dead frame with no witness.
registerPainterParams('pod', {
  body: 'color', glow: 'color',
  aspectY: 'number', glowY: 'number', glowR: 'number', pulseRate: 'number',
});

/** PODS — one membrane, five biomes: a bulb that BREATHES (the whole body
 *  swells on its pulse), shaded to a sun-side pole, seated by a basal
 *  collar with root ticks, mottled or banded or veined by params, its glow
 *  an internal gradient shining THROUGH the skin instead of a pasted disc.
 *  Serves spore pods, flesh pods, gas bladders, burst sacs, beehives. */
const pod: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as PodParams;
  const { ctx, theme, time } = env;
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    // THE MERCY (the param contract's fallbacks): a pod short a numeric still
    // breathes as a plain bulb instead of collapsing to NaN geometry.
    const pulse = 0.5 + 0.5 * Math.sin(time * (p.pulseRate ?? 1) + seed * 0.1);
    const body = resolveColor(p.body, theme);
    const glowCol = resolveColor(p.glow, theme);
    const r = o.radius * (0.97 + 0.05 * pulse); // the whole bulb breathes
    const ry = r * (p.aspectY ?? 1);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    if (p.form === 'wisp') {
      const y=ry*(p.glowY ?? 0);
      const extent=r*(p.glowR ?? .5);
      drawGlow(ctx,0,y,r*1.18,glowCol,.28+.14*pulse);
      ctx.fillStyle=withAlpha(glowCol,.48+.22*pulse);
      ctx.beginPath(); ctx.moveTo(-extent*.42,y);
      ctx.bezierCurveTo(-extent*.77,y-ry*.39,extent*.39,y-ry*.43,extent*.28,y-ry*.92);
      ctx.quadraticCurveTo(extent*.95,y-ry*.25,extent*.36,y+ry*.08);
      ctx.quadraticCurveTo(0,y+ry*.27,-extent*.42,y); ctx.fill();
      drawGlow(ctx,0,y,extent*.6,glowCol,.94);
      ctx.restore(); continue;
    }
    if (p.form === 'bloom') {
      // Open in overlapping whorls; the mature flower carries its light in the stamens.
      for(let tier=0;tier<2;tier++) for(let k=0;k<7-tier;k++) {
        ctx.save(); ctx.rotate(k*Math.PI*2/(7-tier)+tier*.43+seed%5);
        const tip=ry*(tier?.58:1.00)*(.95+.05*pulse), w=r*(tier?.17:.28);
        ctx.beginPath(); ctx.moveTo(0,r*.10); ctx.quadraticCurveTo(-w*1.7,-tip*.5,-w*.35,-tip);
        ctx.bezierCurveTo(w*.52,-tip*.94,w*1.55,-tip*.39,0,r*.10);
        ctx.fillStyle=tier ? mix(body,glowCol,.28) : body; ctx.fill();
        ctx.fillStyle=withAlpha(shade(body,-.48),.72);
        ctx.beginPath(); ctx.moveTo(0,r*.09); ctx.quadraticCurveTo(-w*.56,-tip*.48,-w*.35,-tip);
        ctx.quadraticCurveTo(w*.9,-tip*.38,0,r*.09); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle=shade(body,-.52); ctx.beginPath(); ctx.ellipse(0,0,r*.24,r*.19,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle=glowCol;
      for(let i=0;i<6;i++) {
        const a=i*2.4, d=r*Math.sqrt(i)*.067;
        ctx.beginPath(); ctx.arc(d*Math.cos(a),d*Math.sin(a),r*.049,0,Math.PI*2); ctx.fill();
      }
      drawGlow(ctx,0,ry*(p.glowY ?? 0)*.35,r*(p.glowR ?? .5),glowCol,.18+.2*pulse);
      ctx.restore(); continue;
    }
    if (p.form === 'resin') {
      // Bark cradles translucent amber lobes; the warm seam is the breathing part.
      for(let i=0;i<3;i++) {
        ctx.save(); ctx.translate((i-1)*r*.50,Math.abs(i-1)*ry*.20); ctx.rotate((i-1)*.32);
        ctx.fillStyle=propSurface(ctx,mix(body,'#433227',.69),'wood',r);
        ctx.beginPath(); ctx.moveTo(-r*.32,ry*.60); ctx.lineTo(-r*.43,-ry*.34);
        ctx.lineTo(-r*.19,-ry*.78); ctx.lineTo(r*.08,-ry*.45); ctx.lineTo(r*.29,-ry*.61);
        ctx.lineTo(r*.38,ry*.59); ctx.closePath(); ctx.fill();
        ctx.strokeStyle=withAlpha(shade(body,.35),.73); ctx.lineWidth=Math.max(.6,r*.038);
        ctx.beginPath(); ctx.moveTo(-r*.29,ry*.48); ctx.lineTo(-r*.32,-ry*.30); ctx.lineTo(-r*.17,-ry*.61); ctx.stroke();
        const resin=ctx.createRadialGradient(-r*.13,ry*.21,r*.025,0,ry*.23,r*.48);
        resin.addColorStop(0,mix(glowCol,'#fff4c9',.28)); resin.addColorStop(.45,mix(body,glowCol,.40)); resin.addColorStop(1,shade(body,-.23));
        ctx.fillStyle=resin;
        ctx.beginPath(); ctx.moveTo(0,-ry*.45); ctx.bezierCurveTo(-r*.05,-ry*.12,-r*.42,ry*.28,-r*.28,ry*.43);
        ctx.bezierCurveTo(0,ry*.82,r*.49,ry*.46,r*.25,ry*.09); ctx.closePath(); ctx.fill();
        ctx.strokeStyle=withAlpha(glowCol,.51+.30*pulse); ctx.lineWidth=Math.max(.6,r*.061);
        ctx.beginPath(); ctx.moveTo(-r*.03,-ry*.28); ctx.lineTo(-r*.19,ry*.14); ctx.lineTo(-r*.13,ry*.23); ctx.stroke(); ctx.restore();
      }
      drawGlow(ctx,0,ry*(p.glowY ?? 0),r*(p.glowR ?? .5),glowCol,.17+.13*pulse);
      ctx.restore(); continue;
    }
    // Basal collar: the pod is rooted, not resting.
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = shade(body, -0.45);
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.55, r * 0.78, ry * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = withAlpha(shade(body, -0.4), 0.8);
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.2, r * 0.07);
    for (let i = 0; i < 3; i++) {
      const a = Math.PI * 0.5 + (i - 1) * 0.7 + (hash01(i, seed) - 0.5) * 0.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * ry * 0.6);
      ctx.lineTo(Math.cos(a) * r * (0.95 + hash01(i, seed + 7) * 0.2),
        Math.sin(a) * ry * (0.95 + hash01(i, seed + 7) * 0.2));
      ctx.stroke();
    }
    // The membrane: a sun-poled gradient over the whole bulb. POOLED (the
    // breathing radius quantizes to whole px, so a pulsing pod cycles a few
    // cached gradients instead of allocating two per frame).
    const L = VIS_CFG.lightAngle;
    const rq = Math.round(r), ryq = Math.round(ry);
    const px = Math.round(Math.cos(L) * rq * 0.3), py = Math.round(Math.sin(L) * ryq * 0.3);
    const mg = cachedRadial(ctx, `pod|${body}|${rq}|${ryq}`,
      px, py, 0, 0, 0, Math.max(rq, ryq),
      () => [[0, shade(body, 0.2)], [0.62, body], [1, shade(body, -0.3)]]);
    ctx.fillStyle = mg;
    const skin = () => {
      ctx.beginPath(); ctx.moveTo(-r*.12,-ry);
      ctx.bezierCurveTo(-r*.29,-ry*.72,-r*.95,-ry*.72,-r*.91,ry*.16);
      ctx.bezierCurveTo(-r*.89,ry*.77,-r*.35,ry*.91,-r*.10,ry*.95);
      ctx.bezierCurveTo(r*.39,ry*1.01,r*.93,ry*.67,r*.90,-ry*.03);
      ctx.quadraticCurveTo(r*.87,-ry*.60,r*.36,-ry*.74); ctx.lineTo(r*.07,-ry*.95); ctx.closePath();
    };
    skin(); ctx.fill(); ctx.save(); ctx.clip();
    // Mottle blotches — unless the skin is woven in bands.
    if (!p.bands) {
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = shade(body, -0.35);
      for (let i = 0; i < 3 + (seed % 3); i++) {
        const a = hash01(i, seed + 11) * Math.PI * 2;
        const d = Math.sqrt(hash01(i, seed + 13)) * 0.7;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r * d, Math.sin(a) * ry * d,
          r * (0.12 + hash01(i, seed + 17) * 0.12), r * 0.1,
          hash01(i, seed + 19) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      // Woven courses following the bulb's curve.
      ctx.strokeStyle = withAlpha(shade(body, -0.32), 0.8);
      ctx.lineWidth = Math.max(1, r * 0.06);
      for (let i = 1; i <= p.bands; i++) {
        const f = -1 + (i / (p.bands + 1)) * 2;
        const w = Math.sqrt(Math.max(0.08, 1 - f * f));
        ctx.beginPath();
        ctx.ellipse(0, ry * f, r * w, ry * 0.1 * w, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Vein tracery crawling up from the collar.
    if (p.veins) {
      const vc = resolveColorOpt(p.veins, theme);
      if (vc) {
        ctx.strokeStyle = withAlpha(vc, 0.5 + 0.2 * pulse);
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
          const a0 = Math.PI * 0.5 + (i - 1) * 0.8;
          let x = Math.cos(a0) * r * 0.7, y = Math.sin(a0) * ry * 0.7;
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (let s = 0; s < 3; s++) {
            x += (hash01(i * 3 + s, seed + 23) - 0.5) * r * 0.4;
            y -= ry * 0.34;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
    }
    // The glow INSIDE the membrane — light through skin, not a pasted disc.
    // POOLED with the pulse factored into globalAlpha (profile baked at the
    // pulse-1 peak; 0.588+0.412·pulse reproduces the old stop-0 curve
    // exactly, the mid stop lands within a few percent — invisible in play).
    const gyq = Math.round(ry * (p.glowY ?? 0));
    const grq = Math.max(1, Math.round(r * (p.glowR ?? 0.5) * 1.5));
    const gg = cachedRadial(ctx, `podglow|${glowCol}|${grq}|${gyq}`,
      0, gyq, 0, 0, gyq, grq,
      () => [[0, withAlpha(glowCol, 0.85)], [0.6, withAlpha(glowCol, 0.33)], [1, withAlpha(glowCol, 0)]]);
    ctx.fillStyle = gg;
    ctx.globalAlpha = 0.588 + 0.412 * pulse;
    ctx.beginPath(); ctx.ellipse(0, 0, r, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    if (p.form === 'hive') {
      ctx.fillStyle=shade(body,-.70); ctx.beginPath(); ctx.ellipse(r*.15,ry*.35,r*.23,ry*.13,-.21,0,Math.PI*2); ctx.fill();
    } else {
      for (const s of [-1,1]) {
        ctx.beginPath(); ctx.moveTo(-r*.08,-ry*.93);
        ctx.bezierCurveTo(s*r*.52,-ry*.54,s*r*.67,ry*.23,s*r*.15,ry*.86);
        ctx.strokeStyle=withAlpha(shade(body,-.49),.69); ctx.lineWidth=Math.max(.7,r*.062); ctx.stroke();
        ctx.strokeStyle=withAlpha(glowCol,.33+.20*pulse); ctx.lineWidth=Math.max(.45,r*.028);
        ctx.beginPath(); ctx.moveTo(s*r*.43,-ry*.30); ctx.quadraticCurveTo(s*r*.58,ry*.05,s*r*.39,ry*.38); ctx.stroke();
      }
    }
    ctx.restore();
    skin(); ctx.strokeStyle=withAlpha(shade(body,-.52),.84); ctx.lineWidth=Math.max(.65,r*.05); ctx.stroke();
    ctx.restore();
  }
};

/** GLOW CAPS — real little mushrooms lit from within, seen from above: a
 *  domed cap over a ring of gill-light escaping under the rim, a bright
 *  pole where the flesh runs thinnest, spore motes drifting up on the
 *  breath. The big halo wash is GONE — the light LAYER carries the ambient
 *  glow now (the entry's light spec), so the pulse reads at parity with
 *  every other emissive in the fabric. */
const dome: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { halo?: ColorSpec; cap?: ColorSpec };
  const { ctx, theme, time } = env;
  const glowCol = resolveColor(p.halo, theme, '#c8ffa0');
  const capCol = resolveColor(p.cap, theme, '#8fd06f');
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    const r = o.radius;
    const breath = 0.5 + 0.5 * Math.sin(time * 1.8 + seed * 0.1);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // A cluster: one proud cap and 1-2 buttons huddling at its foot.
    const buttons = 1 + (seed % 2);
    const capAt = (cx: number, cy: number, cr: number, ci: number): void => {
      // Gill-light escaping under the rim — the mushroom's own lamp.
      const ug = ctx.createRadialGradient(cx, cy, cr * 0.55, cx, cy, cr * 1.35);
      ug.addColorStop(0, withAlpha(glowCol, 0.34 + 0.2 * breath));
      ug.addColorStop(1, withAlpha(glowCol, 0));
      ctx.fillStyle = ug;
      ctx.beginPath(); ctx.arc(cx, cy, cr * 1.35, 0, Math.PI * 2); ctx.fill();
      // Gill spokes at the rim, back-lit.
      ctx.strokeStyle = withAlpha(glowCol, 0.55 + 0.25 * breath);
      ctx.lineWidth = Math.max(0.8, cr * 0.07);
      const gills = Math.max(7, Math.round(cr / 2.4));
      for (let g = 0; g < gills; g++) {
        const a = (g / gills) * Math.PI * 2 + ci;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * cr * 0.8, cy + Math.sin(a) * cr * 0.8);
        ctx.lineTo(cx + Math.cos(a) * cr * 1.02, cy + Math.sin(a) * cr * 1.02);
        ctx.stroke();
      }
      // The dome, translucent flesh over the light.
      const L = VIS_CFG.lightAngle;
      const px = cx + Math.cos(L) * cr * 0.2, py = cy + Math.sin(L) * cr * 0.2;
      const dg = ctx.createRadialGradient(px, py, 0, cx, cy, cr);
      dg.addColorStop(0, shade(capCol, 0.3));
      dg.addColorStop(0.6, capCol);
      dg.addColorStop(1, shade(capCol, -0.26));
      ctx.fillStyle = dg;
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = withAlpha(shade(capCol, -0.5), 0.75);
      ctx.lineWidth = 1;
      ctx.stroke();
      // The thin crown where the inner light bleeds through, breathing.
      ctx.globalAlpha = 0.35 + 0.35 * breath;
      ctx.fillStyle = glowCol;
      ctx.beginPath(); ctx.arc(px, py, cr * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    };
    capAt(0, 0, r * 0.78, 0);
    for (let i = 0; i < buttons; i++) {
      const a = hash01(i, seed + 31) * Math.PI * 2;
      capAt(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, r * (0.3 + hash01(i, seed + 37) * 0.12), i + 1);
    }
    // Spore motes drifting up on the breath.
    for (let i = 0; i < 2; i++) {
      const cyc = (time * 0.4 + hash01(i, seed + 41)) % 1;
      ctx.globalAlpha = (1 - cyc) * 0.6;
      ctx.fillStyle = glowCol;
      ctx.beginPath();
      ctx.arc(Math.sin(time * 1.3 + i * 2.4) * r * 0.4, -cyc * r * 1.6, 1 + (1 - cyc), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

// --- The bone vocabulary ------------------------------------------------------
// One long bone: a capsule shaft with a sun-lit edge and a settled shadow edge,
// knobbed epiphyses at both ends, hairline weather cracks. Every bone painter
// builds from this so the `bone` MATERIAL ramp (cool shadows, crack texture)
// reads on the floor exactly as it does on skeleton bodies.

function drawLongBone(ctx: CanvasRenderingContext2D, ramp: Ramp, seed: number,
  x0: number, y0: number, x1: number, y1: number, w: number): void {
  const ang = Math.atan2(y1 - y0, x1 - x0);
  const px = Math.cos(ang + Math.PI / 2), py = Math.sin(ang + Math.PI / 2);
  const L = VIS_CFG.lightAngle;
  // Which long edge faces the sun decides where the light lands.
  const lit = Math.cos(ang + Math.PI / 2 - L) >= 0 ? 1 : -1;
  ctx.lineCap = 'round';
  ctx.strokeStyle = ramp.base;
  ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = withAlpha(ramp.light, 0.8);
  ctx.lineWidth = Math.max(1, w * 0.3);
  ctx.beginPath();
  ctx.moveTo(x0 + px * lit * w * 0.26, y0 + py * lit * w * 0.26);
  ctx.lineTo(x1 + px * lit * w * 0.26, y1 + py * lit * w * 0.26);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(ramp.shadow, 0.7);
  ctx.lineWidth = Math.max(1, w * 0.26);
  ctx.beginPath();
  ctx.moveTo(x0 - px * lit * w * 0.28, y0 - py * lit * w * 0.28);
  ctx.lineTo(x1 - px * lit * w * 0.28, y1 - py * lit * w * 0.28);
  ctx.stroke();
  // Knobbed epiphyses: paired lobes at each end, the sunward lobe brighter.
  for (const [ex, ey, s] of [[x0, y0, 1], [x1, y1, -1]] as const) {
    for (const k of [-1, 1]) {
      ctx.fillStyle = shade(ramp.base, k === lit ? 0.14 : -0.04);
      ctx.beginPath();
      ctx.arc(ex + px * k * w * 0.34 - Math.cos(ang) * s * w * 0.1,
        ey + py * k * w * 0.34 - Math.sin(ang) * s * w * 0.1,
        w * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Weather cracks ticking across the shaft (the material's word made visible).
  if (hash01(seed, 5) < 0.6) {
    ctx.strokeStyle = withAlpha(ramp.outline, 0.5);
    ctx.lineWidth = 0.9;
    const n = 1 + (seed % 2);
    for (let i = 0; i < n; i++) {
      const f = 0.28 + hash01(i, seed + 9) * 0.44;
      const cx = x0 + (x1 - x0) * f, cy = y0 + (y1 - y0) * f;
      ctx.beginPath();
      ctx.moveTo(cx - px * w * 0.4, cy - py * w * 0.4);
      ctx.lineTo(cx + px * w * (0.1 + hash01(i, seed + 11) * 0.3), cy + py * w * 0.42);
      ctx.stroke();
    }
  }
}

/** A weathered skull lying where it rolled: dome with a sun-side lift, jaw
 *  shelf, eye pits under the brow, a wandering suture crack. */
function drawSkull(ctx: CanvasRenderingContext2D, ramp: Ramp, seed: number,
  cx: number, cy: number, r: number, rot: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = ramp.base;
  ctx.beginPath(); ctx.ellipse(0, -r * 0.12, r, r * 0.88, 0, 0, Math.PI * 2); ctx.fill();
  const L = VIS_CFG.lightAngle;
  ctx.fillStyle = withAlpha(ramp.light, 0.6);
  ctx.beginPath();
  ctx.ellipse(Math.cos(L) * r * 0.3, -r * 0.12 + Math.sin(L) * r * 0.26,
    r * 0.5, r * 0.38, L, 0, Math.PI * 2);
  ctx.fill();
  // Jaw shelf tucked below the dome.
  ctx.fillStyle = shade(ramp.base, -0.06);
  ctx.beginPath(); ctx.ellipse(0, r * 0.6, r * 0.54, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();
  // The face: eye pits, nasal notch, suture.
  ctx.fillStyle = withAlpha(ramp.outline, 0.9);
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(k * r * 0.34, r * 0.04, r * 0.19, r * 0.23, k * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath(); ctx.ellipse(0, r * 0.36, r * 0.09, r * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = withAlpha(ramp.outline, 0.45);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, -r * 0.4);
  ctx.quadraticCurveTo((hash01(seed, 3) - 0.5) * r * 0.5, -r * 0.72, r * 0.42, -r * 0.34);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(ramp.outline, 0.7);
  ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.ellipse(0, -r * 0.12, r, r * 0.88, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

/** Loose bone chips scattered round a remains pile — ties it into the ground. */
function drawBoneChips(ctx: CanvasRenderingContext2D, ramp: Ramp, seed: number,
  r: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const a = hash01(i, seed + 211) * Math.PI * 2;
    const d = r * (0.55 + hash01(i, seed + 217) * 0.55);
    ctx.fillStyle = shade(ramp.base, hash01(i, seed + 223) * 0.3 - 0.18);
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d,
      1.4 + hash01(i, seed + 227) * 1.6, 1 + hash01(i, seed + 229) * 0.8,
      a, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** BONE REMAINS — every pile FORM-ROLLS its own account of the dead: scattered
 *  long-bones, a crossed pair beneath a skull, a half-buried rib sprawl, or the
 *  classic spine-and-crossbars. All of it shades through the `bone` material
 *  ramp, so the cracked, cool-shadowed identity skeletons wear extends to the
 *  floor they fell on. */
const bonesHalf = (o: Doodad): number => Math.ceil(o.radius * 1.35) + 4;
const bones: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec; material?: string };
  const { theme } = env;
  const col = resolveColor(p.color, theme, '#d8cdb8');
  const ramp = rampOf(col, materialOf(p.material ?? 'bone'));
  paintCachedDoodadGroup(env, group, def, bonesHalf, (ctx, o) => {
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    const r = o.radius;
    const prevAlpha = ctx.globalAlpha;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // Dust shadow first: the remains settled here a long time ago.
    ctx.globalAlpha = prevAlpha * 0.14;
    ctx.fillStyle = shade(col, -0.5);
    ctx.beginPath(); ctx.ellipse(0, r * 0.08, r * 1.05, r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = prevAlpha;
    const roll = hash01(seed, 91);
    if (roll < 0.3) {
      // SCATTER: long bones flung at angles, chips between them.
      const n = 2 + (seed % 2);
      for (let i = 0; i < n; i++) {
        const a = hash01(i, seed + 31) * Math.PI * 2;
        const cx = (hash01(i, seed + 37) - 0.5) * r * 0.9;
        const cy = (hash01(i, seed + 41) - 0.5) * r * 0.9;
        const len = r * (0.55 + hash01(i, seed + 43) * 0.35);
        drawLongBone(ctx, ramp, seed + i * 17,
          cx - Math.cos(a) * len, cy - Math.sin(a) * len,
          cx + Math.cos(a) * len, cy + Math.sin(a) * len,
          Math.max(2.6, r * 0.22));
      }
      drawBoneChips(ctx, ramp, seed, r, 3 + (seed % 3));
    } else if (roll < 0.56) {
      // MEMENTO MORI: a crossed pair under a skull, staring at the sky.
      const a = hash01(seed, 47) * Math.PI;
      for (const k of [-1, 1]) {
        const ba = a + k * 0.42;
        drawLongBone(ctx, ramp, seed + k * 23,
          -Math.cos(ba) * r * 0.82, -Math.sin(ba) * r * 0.82,
          Math.cos(ba) * r * 0.82, Math.sin(ba) * r * 0.82,
          Math.max(2.6, r * 0.2));
      }
      drawSkull(ctx, ramp, seed, 0, -r * 0.18, r * 0.52, (hash01(seed, 53) - 0.5) * 0.8);
      drawBoneChips(ctx, ramp, seed, r, 2 + (seed % 2));
    } else if (roll < 0.78) {
      // RIB SPRAWL: a half-buried spine arc with rib hooks fading into the dirt.
      const bend = (hash01(seed, 57) - 0.5) * 0.8;
      ctx.strokeStyle = ramp.base;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2.4, r * 0.16);
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, bend * r * 0.5);
      ctx.quadraticCurveTo(0, -bend * r, r * 0.85, bend * r * 0.5);
      ctx.stroke();
      ctx.strokeStyle = withAlpha(ramp.shadow, 0.6);
      ctx.lineWidth = Math.max(1, r * 0.06);
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, bend * r * 0.5 + r * 0.05);
      ctx.quadraticCurveTo(0, -bend * r + r * 0.05, r * 0.8, bend * r * 0.5 + r * 0.05);
      ctx.stroke();
      const ribs = 4 + (seed % 2);
      for (let i = 0; i < ribs; i++) {
        const f = -0.7 + (i / (ribs - 1)) * 1.4;
        const sx = f * r * 0.8;
        const sy = (1 - Math.abs(f) / 0.9) * -bend * r + Math.abs(f) * bend * r * 0.4;
        const side = i % 2 ? 1 : -1;
        const len = r * (0.5 - Math.abs(f) * 0.22) * (0.8 + hash01(i, seed + 61) * 0.4);
        const tone = shade(ramp.base, (hash01(i, seed + 67) - 0.6) * 0.16);
        ctx.strokeStyle = tone;
        ctx.lineWidth = Math.max(1.8, r * 0.11);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + side * len * 0.4, sy + len * 0.65, sx + side * len * 0.72, sy + len);
        ctx.stroke();
        // Lit crest on the sun side of each hoop.
        ctx.strokeStyle = withAlpha(ramp.light, 0.5);
        ctx.lineWidth = Math.max(0.8, r * 0.04);
        ctx.beginPath();
        ctx.moveTo(sx, sy - r * 0.03);
        ctx.quadraticCurveTo(sx + side * len * 0.4, sy + len * 0.62 - r * 0.03,
          sx + side * len * 0.7, sy + len * 0.96);
        ctx.stroke();
      }
      drawBoneChips(ctx, ramp, seed, r, 2 + (seed % 3));
    } else {
      // THE CLASSIC: spine and crossbars — the original field marker, now
      // built from real long bones instead of flat strokes.
      const w = Math.max(2.8, r * 0.24);
      drawLongBone(ctx, ramp, seed, 0, -r * 0.92, 0, r * 0.92, w);
      drawLongBone(ctx, ramp, seed + 7, -r * 0.66, -r * 0.4, r * 0.66, -r * 0.4, w * 0.86);
      drawLongBone(ctx, ramp, seed + 13, -r * 0.6, r * 0.16, r * 0.6, r * 0.16, w * 0.8);
      drawBoneChips(ctx, ramp, seed, r, 2 + (seed % 2));
    }
    ctx.restore();
  });
};

export interface SlabParams {
  material?: string;
  shape: 'arch' | 'monolith' | 'stele';
  fill: ColorSpec; edge: ColorSpec;
  /** Carved cross lines (tombstones). */
  engraving?: ColorSpec;
  /** Pulsing gem inset (obelisks). */
  gem?: { color: ColorSpec };
}

// `shape` picks the silhouette outright — the arch branch or the monolith one.
registerPainterParams('slab', { shape: 'string', fill: 'color', edge: 'color' });

const surgicalGrave:GroupPainter=(env,group)=>{
  // The asset browser also paints these stones without a running world.
  for(const d of group){
    const spent=d.kind==='bonewright_grave_spent';
    const flight=spent?env.world?.flashes?.find(f=>{
      const at=f.bonework?.target;
      return f.fx==='world:bonework_graft'&&at&&Math.hypot(at.x-d.pos.x,at.y-d.pos.y)<=1;
    }):undefined;
    paintBoneGrave(env.ctx,d.pos,d.radius,spent,flight?1-flight.life/flight.maxLife:undefined);
  }
};

const slabHalf = (o: Doodad): number => Math.ceil(o.radius * 1.55) + 4;

/** Standing stones: rounded tombstones and jagged monoliths. */
const slab: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as SlabParams;
  const { theme, time } = env;
  const fill = resolveColor(p.fill, theme);
  const edge = resolveColor(p.edge, theme);
  const eng = p.engraving ? resolveColor(p.engraving, theme) : undefined;
  const gemCol = p.gem ? resolveColor(p.gem.color, theme) : undefined;
  const paintGem = gemCol ? (ctx: CanvasRenderingContext2D, o: Doodad): void => {
    const r = o.radius;
    const prevAlpha = ctx.globalAlpha;
    const gl = 0.4 + 0.3 * Math.sin(time * 2.2 + o.pos.x);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot !== undefined) ctx.rotate(o.rot);
    ctx.globalAlpha = prevAlpha * gl;
    ctx.fillStyle = gemCol;
    ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } : undefined;
  paintCachedDoodadGroup(env, group, def, slabHalf, (ctx, o) => {
    const r = o.radius;
    const prevAlpha = ctx.globalAlpha;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot !== undefined) ctx.rotate(o.rot);
    ctx.fillStyle = propSurface(ctx, fill, p.material ?? 'stone', r);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    if (p.shape === 'stele') {
      drawWeatheredStele(ctx,r,Math.floor(hash01(o.pos.x,o.pos.y)*65536),fill,edge);
    } else if (p.shape === 'arch') {
      drawArchedMarker(ctx, r, Math.floor(hash01(o.pos.x,o.pos.y)*65536), fill, edge,
        eng, p.material);
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.4); ctx.lineTo(r * 0.7, -r * 0.2); ctx.lineTo(r * 0.45, r);
      ctx.lineTo(-r * 0.45, r); ctx.lineTo(-r * 0.7, -r * 0.2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Lit left face.
      ctx.globalAlpha = prevAlpha * 0.22;
      ctx.fillStyle = shade(fill, 0.4);
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.4); ctx.lineTo(-r * 0.7, -r * 0.2); ctx.lineTo(-r * 0.45, r); ctx.lineTo(0, r * 0.6);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = prevAlpha;
    }
    ctx.restore();
  }, paintGem);
};

/** Charged mineral flakes bridged by short discharges. The GLOW is
 *  the light layer's job (LightSpec, flicker at parity with every emissive)
 *  — the old painted halo disc doubled it as a flat geometric circle. */
const sparkle: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { fill?: ColorSpec; edge?: ColorSpec };
  const { ctx, theme, time } = env;
  for (const o of group) {
    const r = o.radius, seed = Math.floor(hash01(o.pos.x, o.pos.y, 3)*65536);
    const edge = resolveColor(p.edge, theme, '#ffd060'), fill = resolveColor(p.fill, theme, '#fff2c0');
    ctx.save(); ctx.translate(o.pos.x,o.pos.y); ctx.rotate(o.rot ?? 0);
    for (let i=0;i<4;i++) {
      const a = i*Math.PI*.5 + hash01(i,seed)*.6;
      ctx.save(); ctx.rotate(a); ctx.translate(r*.44,0);
      ctx.fillStyle = shade(edge,-.38); ctx.beginPath();
      ctx.moveTo(-r*.30,r*.06); ctx.lineTo(r*.36,-r*.18); ctx.lineTo(r*.18,r*.13);
      ctx.lineTo(-r*.10,r*.17); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = edge; ctx.lineWidth = .9;
      ctx.beginPath(); ctx.moveTo(-r*.21,r*.06); ctx.lineTo(r*.28,-r*.11); ctx.stroke(); ctx.restore();
    }
    const age = surfaceBeat(time,seed,'static');
    if (age >= 0) {
      ctx.rotate(surfaceSeat(time,seed,'static',4)*Math.PI*.5);
      ctx.strokeStyle = withAlpha(fill,Math.sin(age*Math.PI)); ctx.lineWidth = Math.max(.85,r*.08);
      ctx.beginPath(); ctx.moveTo(r*.50,0); ctx.lineTo(r*.26,-r*.21);
      ctx.lineTo(r*.14,-r*.12); ctx.lineTo(0,-r*.55); ctx.stroke();
      surfaceGlint(ctx,r*.50,0,r*.21,fill,age);
    }
    ctx.restore();
  }
};

/** The Descent's ringed dwell platform. */
const platformRing: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec };
  const { ctx, theme, time } = env;
  const col = resolveColor(p.color, theme, '#7fe0d8');
  for (const o of group) {
    const r = o.radius, pulse = 0.5 + 0.5 * Math.sin(time * 2);
    ctx.save();
    ctx.globalAlpha = 0.85; ctx.strokeStyle = col; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(o.pos.x, o.pos.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.3 + 0.3 * pulse; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(o.pos.x, o.pos.y, r * 0.62, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.5; ctx.fillStyle = '#040810';
    ctx.beginPath(); ctx.arc(o.pos.x, o.pos.y, r * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1; ctx.restore();
  }
};

/** A POOL OF POWER: a dark opening ringed by rim stones, skinned with a
 *  luminous breathing film and slow rising motes — the extraction seam's
 *  well, and any future font of anything (ley pools, blood springs) via the
 *  color params. `spent: true` stills it: the film drains, cracks radiate,
 *  the motes die — the same geometry, emptied (the ward-seal doctrine). */
const marrowWell: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec; rim?: ColorSpec; spent?: boolean };
  const { ctx, theme, time } = env;
  const col = resolveColor(p.color, theme, '#a5e3b4');
  const rim = resolveColor(p.rim, theme, '#4a5648');
  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // The opening — dark water-table black, slightly oval (a ground feature).
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#050a08';
    ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
    if (!p.spent) {
      // The living film: a breathing sheet of marrow-light + a brighter core.
      const pulse = 0.5 + 0.5 * Math.sin(time * 1.6 + seed % 7);
      ctx.globalAlpha = 0.30 + 0.22 * pulse;
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.86, r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.35 + 0.3 * pulse;
      ctx.fillStyle = shade(col, 0.35);
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.38, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      // Rising motes, each on its own clock, drifting up and dying.
      for (let i = 0; i < 4; i++) {
        const ph = (time * (0.5 + hash01(i, seed) * 0.5) + hash01(i, seed + 3)) % 1;
        const mx = (hash01(i, seed + 9) - 0.5) * r * 1.1;
        ctx.globalAlpha = (1 - ph) * 0.5;
        ctx.fillStyle = shade(col, 0.5);
        ctx.beginPath(); ctx.arc(mx, -ph * r * 1.5, 1.6, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // Spent: a dry pan with radiating cracks — the scar remembers the shape.
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = shade(rim, -0.25);
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 5; i++) {
        const a = hash01(i, seed) * Math.PI * 2;
        const len = r * (0.5 + hash01(i, seed + 4) * 0.45);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.16);
        ctx.lineTo(Math.cos(a + 0.25) * len, Math.sin(a + 0.25) * len * 0.82);
        ctx.stroke();
      }
    }
    // Rim stones: a broken ring of worn stone lips (shared by both faces).
    ctx.globalAlpha = 0.95;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + hash01(i, seed + 11) * 0.4;
      const sr = 2.2 + hash01(i, seed + 13) * 2.4;
      ctx.fillStyle = shade(rim, hash01(i, seed + 17) * 0.3 - 0.1);
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r, Math.sin(a) * r * 0.82, sr, sr * 0.75, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

/** Swaying translucent kelp blades. */
/** KELP STANDS (and reed beds, params.reed): tapered RIBBON blades — two
 *  curved edges filled, a lit midrib, a slow current sway. Kelp floats gas
 *  bladders where the blade narrows; reeds stand straighter, thinner, and
 *  carry cattail seed heads at the tip. One painter, both waterlines. */
const kelp: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec; reed?: boolean; bladder?: ColorSpec };
  const { ctx, theme, time } = env;
  const col = resolveColor(p.color, theme, '#2f7a4a');
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // Root shadow tying the stand into its bed.
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = shade(col, -0.5);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42, r * 0.8, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.85;
    const blades = 3 + (seed % 3);
    for (let i = 0; i < blades; i++) {
      const bx = ((i + 0.5) / blades - 0.5) * r * 1.3 + (hash01(i, seed) - 0.5) * r * 0.2;
      const len = r * (p.reed ? 0.95 + hash01(i, seed + 7) * 0.45 : 0.85 + hash01(i, seed + 7) * 0.55);
      const sway = Math.sin(time * (p.reed ? 1.1 : 1.6) + seed * 0.1 + i * 1.7) * r * (p.reed ? 0.07 : 0.19);
      const w0 = r * (p.reed ? 0.045 : 0.085 + hash01(i, seed + 11) * 0.04);
      const tone = shade(col, (hash01(i, seed + 13) - 0.4) * 0.3);
      const baseY = r * 0.42;
      const tipX = bx + sway, tipY = baseY - len;
      const cX = bx + sway * 0.5, cY = baseY - len * 0.55;
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.moveTo(bx - w0, baseY);
      ctx.quadraticCurveTo(cX - w0 * 0.8, cY, tipX, tipY);
      ctx.quadraticCurveTo(cX + w0 * 0.8, cY, bx + w0, baseY);
      ctx.closePath();
      ctx.fill();
      // The lit midrib running up the blade.
      ctx.strokeStyle = withAlpha(shade(col, 0.3), 0.6);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx, baseY - r * 0.03);
      ctx.quadraticCurveTo(cX, cY, tipX, tipY);
      ctx.stroke();
      if (p.reed) {
        // Cattail seed head nodding at the tip.
        ctx.fillStyle = shade('#8a6a42', hash01(i, seed + 17) * 0.2 - 0.1);
        ctx.beginPath();
        ctx.ellipse(tipX, tipY + r * 0.07, r * 0.05, r * 0.13, sway * 0.03, 0, Math.PI * 2);
        ctx.fill();
      } else if (i % 2 === 0) {
        // A gas bladder float where the blade narrows.
        const bl = resolveColor(p.bladder, theme, shade(col, 0.42));
        ctx.fillStyle = withAlpha(bl, 0.9);
        ctx.beginPath();
        ctx.arc(bx + sway * 0.55, baseY - len * 0.6, Math.max(1.4, r * 0.055), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

/** CORAL HEADS — every head FORM-ROLLS its colony: a recursive STAGHORN
 *  antler (knob tips, polyp specks), a BRAIN boule scored with meander
 *  grooves, or a GORGONIAN FAN (spokes laced by concentric ribs). Two hue
 *  families roll per head so a reef never reads monochrome. */
const coral: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { base?: ColorSpec; branch?: ColorSpec; branch2?: ColorSpec };
  const { ctx, theme } = env;
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    const r = o.radius;
    const baseCol = resolveColor(p.base, theme, '#16323c');
    const br = hash01(seed, 5) < 0.6
      ? resolveColor(p.branch, theme, '#e87aa0')
      : resolveColor(p.branch2, theme, '#e8b06a');
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // The reef base: a knobby dark mound the colony grew over.
    ctx.fillStyle = baseCol;
    ctx.beginPath();
    for (let k = 0; k <= 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      const rr = r * 0.68 * (0.86 + 0.14 * Math.abs(Math.sin(a * 3 + seed)));
      const x = Math.cos(a) * rr, y = r * 0.12 + Math.sin(a) * rr * 0.82;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(baseCol, -0.45), 0.8);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    const form = hash01(seed, 9);
    if (form < 0.45) {
      // STAGHORN: recursive antlers off three main stems.
      ctx.lineCap = 'round';
      const drawBranch = (x: number, y: number, a: number, len: number, w: number, depth: number): void => {
        const nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len;
        ctx.strokeStyle = shade(br, -depth * 0.08);
        ctx.lineWidth = Math.max(1.2, w);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
        if (depth < 2) {
          drawBranch(nx, ny, a - 0.5 - hash01(depth, seed + 21) * 0.3, len * 0.62, w * 0.66, depth + 1);
          drawBranch(nx, ny, a + 0.45 + hash01(depth, seed + 23) * 0.3, len * 0.62, w * 0.66, depth + 1);
        } else {
          // Knob tip catching the light.
          ctx.fillStyle = shade(br, 0.32);
          ctx.beginPath(); ctx.arc(nx, ny, Math.max(1.2, w * 0.55), 0, Math.PI * 2); ctx.fill();
        }
      };
      const stems = 3;
      for (let i = 0; i < stems; i++) {
        const a = -Math.PI / 2 + (i - 1) * 0.62 + (hash01(i, seed + 27) - 0.5) * 0.3;
        drawBranch(Math.cos(a) * r * 0.2, r * 0.1 + Math.sin(a) * r * 0.2, a,
          r * (0.4 + hash01(i, seed + 31) * 0.14), Math.max(2, r * 0.14), 0);
      }
      // Polyp specks feeding along the arms.
      ctx.fillStyle = withAlpha(shade(br, 0.5), 0.8);
      for (let i = 0; i < 6 + (seed % 4); i++) {
        const a = -Math.PI / 2 + (hash01(i, seed + 37) - 0.5) * 2.2;
        const d = r * (0.3 + hash01(i, seed + 41) * 0.6);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * d, r * 0.1 + Math.sin(a) * d, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (form < 0.75) {
      // BRAIN: a boule scored by meander grooves.
      const cy = -r * 0.08, cr = r * 0.58;
      ctx.fillStyle = shade(br, -0.06);
      ctx.beginPath(); ctx.arc(0, cy, cr, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.arc(0, cy, cr, 0, Math.PI * 2); ctx.clip();
      ctx.strokeStyle = withAlpha(shade(br, -0.48), 0.75);
      ctx.lineWidth = Math.max(1, r * 0.05);
      const rows = 4 + (seed % 3);
      for (let i = 0; i < rows; i++) {
        const gy = cy - cr + ((i + 0.5) / rows) * cr * 2;
        ctx.beginPath();
        for (let s = 0; s <= 10; s++) {
          const gx = -cr + (s / 10) * cr * 2;
          const wob = Math.sin(s * 1.9 + i * 2.3 + seed) * r * 0.05;
          if (s === 0) ctx.moveTo(gx, gy + wob); else ctx.lineTo(gx, gy + wob);
        }
        ctx.stroke();
      }
      ctx.restore();
      // Sun-catch on the boule's crown.
      const L = VIS_CFG.lightAngle;
      ctx.strokeStyle = withAlpha(shade(br, 0.4), 0.55);
      ctx.lineWidth = Math.max(1.2, r * 0.07);
      ctx.beginPath();
      ctx.arc(0, cy, cr * 0.82, L - 0.8, L + 0.8);
      ctx.stroke();
    } else {
      // GORGONIAN FAN: spokes laced with concentric ribs.
      const ox = 0, oy = r * 0.24;
      const spokes = 5 + (seed % 3);
      const span = 1.7;
      ctx.lineCap = 'round';
      for (let i = 0; i < spokes; i++) {
        const a = -Math.PI / 2 + (i / (spokes - 1) - 0.5) * span;
        const len = r * (0.85 + hash01(i, seed + 47) * 0.25);
        ctx.strokeStyle = shade(br, (hash01(i, seed + 51) - 0.5) * 0.16);
        ctx.lineWidth = Math.max(1.2, r * 0.05);
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(a) * len, oy + Math.sin(a) * len);
        ctx.stroke();
        ctx.fillStyle = shade(br, 0.34);
        ctx.beginPath();
        ctx.arc(ox + Math.cos(a) * len, oy + Math.sin(a) * len, Math.max(1, r * 0.04), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = withAlpha(shade(br, -0.2), 0.7);
      ctx.lineWidth = 1;
      for (const f of [0.45, 0.7, 0.92]) {
        ctx.beginPath();
        ctx.arc(ox, oy, r * f, -Math.PI / 2 - span / 2, -Math.PI / 2 + span / 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
};

/** Young transient trees that wilt away (the terraform growths). */
const sapling: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { crown?: ColorSpec; stem?: ColorSpec };
  const { ctx, theme } = env;
  const crown = resolveColor(p.crown, theme, '#2c4424');
  const stem = resolveColor(p.stem, theme, '#5a4630');
  for (const d of group) {
    const vigor = 1 - Math.min(1, Math.max(0, d.wilt ?? 0));
    const r = d.radius * (0.45 + 0.55 * vigor);
    const seed = Math.floor(hash01(d.pos.x,d.pos.y)*65536);
    ctx.save(); ctx.translate(d.pos.x,d.pos.y);
    ctx.globalAlpha = .25+.65*vigor;
    ctx.lineCap = 'round'; ctx.strokeStyle = stem; ctx.lineWidth = Math.max(1,r*.11);
    ctx.beginPath(); ctx.moveTo(0,r*.90); ctx.quadraticCurveTo(-r*.12,0,r*.08,-r*1.23); ctx.stroke();
    for (let i=0;i<7;i++) {
      const s=i%2 ? 1 : -1, y=r*(.38-i*.17), x=s*r*(.85-i*.06);
      ctx.strokeStyle=stem; ctx.lineWidth=Math.max(.6,r*.054);
      ctx.beginPath(); ctx.moveTo(0,y); ctx.quadraticCurveTo(x*.64,y-r*.14,x,y-r*.43); ctx.stroke();
      for (let k=3;k>=1;k--) {
        const f=k/3, ly=y-r*(.44*f), lx=x*f;
        ctx.fillStyle=shade(crown,hash01(seed,5*i+k)*.40-.10);
        ctx.beginPath(); ctx.moveTo(lx,ly); ctx.quadraticCurveTo(lx-r*.22,ly-r*.13,lx+s*r*.13,ly-r*.44);
        ctx.quadraticCurveTo(lx+r*.19,ly-r*.16,lx,ly); ctx.fill();
      }
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
};

/** Planks spanning a gap (bridges): baked into variant sprites so 50–120
 *  marsh/chasm crossings blit via single drawImage calls instead of 5–9
 *  procedural fills/strokes + save/restore per plank! */
function paintPlankRaw(ctx: CanvasRenderingContext2D, theme: ZoneTheme,
  p: { fill?: ColorSpec; line?: ColorSpec; rot?: boolean }, radius: number, seed: number): void {
  const fill = resolveColor(p.fill, theme, '#5e4730');
  // Board ends run across the direction of travel, including on rotten spans.
  ctx.save();
  ctx.rotate(Math.PI / 2);
  plankTop(ctx, -radius * 0.82, -radius, radius * 1.64, radius * 2, fill, seed, 5);
  ctx.restore();
  if (p.rot) {
    const gaps = 1 + (seed % 2);
    for (let i = 0; i < gaps; i++) {
      const gx = -radius + (0.18 + hash01(i, seed + 7) * 0.6) * radius * 2;
      const gw = radius * (0.1 + hash01(i, seed + 11) * 0.12);
      ctx.fillStyle = withAlpha('#07070c', 0.88);
      ctx.fillRect(gx, -radius * 0.82, gw, radius * 1.64);
    }
    ctx.strokeStyle = withAlpha(shade(fill, -0.5), 0.8);
    ctx.lineWidth = 1;
    const sx = -radius + hash01(seed, 17) * radius * 1.6;
    ctx.beginPath();
    ctx.moveTo(sx, -radius * 0.7);
    ctx.lineTo(sx + radius * 0.3, radius * (0.2 + hash01(seed, 19) * 0.5));
    ctx.stroke();
    const mossCol = resolveColorOpt('theme:tree', theme);
    if (mossCol && hash01(seed, 23) < 0.55) {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = mossCol;
      for (let i = 0; i < 3; i++) {
        const mx = -radius + hash01(i, seed + 29) * radius * 2;
        ctx.beginPath();
        ctx.ellipse(mx, radius * (0.6 + hash01(i, seed + 31) * 0.2) * (i % 2 ? 1 : -1),
          2.2 + hash01(i, seed + 37) * 2, 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
}

const plank: GroupPainter = (env, group, def) => {
  if (!group.length) return;
  const p = (def.params ?? {}) as { fill?: ColorSpec; line?: ColorSpec; rot?: boolean };
  const { ctx, theme } = env;
  const fill = resolveColor(p.fill, theme, '#5e4730');
  const line = resolveColor(p.line, theme, '#3c2c1c');
  const mossKey = p.rot ? (resolveColorOpt('theme:tree', theme) ?? '') : '';
  const baseT = ctx.getTransform();
  const ta = baseT.a, tb = baseT.b, tc = baseT.c, td = baseT.d, te = baseT.e, tf = baseT.f;
  ctx.globalAlpha = 1;
  let transformed = false;
  for (const b of group) {
    const rq = Math.max(8, Math.round(b.radius / 4) * 4);
    const variant = (((b.pos.x * 13 + b.pos.y * 7) | 0) >>> 0) % DISC_VARIANTS;
    const size = rq * 2 + 8;
    const spr = baked(`plank|${fill}|${line}|${p.rot ? 1 : 0}|${mossKey}|${rq}|${variant}`, size, size, (bctx) => {
      paintPlankRaw(bctx, theme, p, rq, variant * 977 + 17);
    });
    const scale = b.radius / rq;
    const half = (size * 0.5) * scale;
    const dir = b.dir ?? 0;
    if (dir === 0) {
      if (transformed) {
        ctx.setTransform(ta, tb, tc, td, te, tf);
        transformed = false;
      }
      ctx.drawImage(spr, b.pos.x - half, b.pos.y - half, size * scale, size * scale);
    } else {
      const cos = Math.cos(dir), sin = Math.sin(dir);
      const ex = ta * b.pos.x + tc * b.pos.y + te;
      const ey = tb * b.pos.x + td * b.pos.y + tf;
      ctx.setTransform(
        ta * cos + tc * sin,
        tb * cos + td * sin,
        -ta * sin + tc * cos,
        -tb * sin + td * cos,
        ex,
        ey,
      );
      transformed = true;
      ctx.drawImage(spr, -half, -half, size * scale, size * scale);
    }
  }
  if (transformed) ctx.setTransform(ta, tb, tc, td, te, tf);
};

/** The harbor dock: planks + posts + lantern + the Sail prompt. */
const dock: GroupPainter = (env, group, def) => {
  const { ctx, time, world, theme } = env;
  const p = (def.params ?? {}) as { wood?: ColorSpec; light?: ColorSpec };
  const wood=resolveColor(p.wood,theme,'#685139'), light=resolveColor(p.light,theme,'#ffd898');
  for (const o of group) {
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.save(); ctx.rotate(Math.PI/2);
    plankTop(ctx,-o.radius*.5,-o.radius,o.radius,o.radius*2,wood,o.pos.x+o.pos.y,6);
    ctx.restore();
    for(const side of [-1,1]) {
      ctx.save(); ctx.translate(side*o.radius,0);
      plankTop(ctx,-4,-6,8,12,wood,side+8,2,true); ctx.restore();
    }
    const glow = 0.5 + 0.4 * Math.sin(time * 2.2);
    ctx.globalAlpha = 0.25 * glow;
    ctx.fillStyle = light;
    ctx.beginPath(); ctx.arc(0, -o.radius * 0.9, 16, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = light;
    ctx.beginPath(); ctx.arc(0, -o.radius * 0.9, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (world.sailHoist > 0) paintDockHoist(ctx, o.pos.x, o.pos.y, o.radius, world.sailHoist, time);
  }
};

/** Palisade wall posts — material-aware built segments: timber posts wear
 *  vertical grain and a sun-lit cap; stone courses wear running-bond seams.
 *  Per-post weathering off the position hash, so a wall run reads as many
 *  hands' work instead of one tiling texture. */
const palisade: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { fill?: ColorSpec; edge?: ColorSpec; material?: string };
  const { ctx, theme } = env;
  const fill = resolveColor(p.fill, theme, '#5e4c34');
  const mat = p.material ?? 'wood';
  const ramp = rampOf(fill, materialOf(mat));
  const edgeCol = p.edge ? resolveColor(p.edge, theme) : withAlpha(ramp.outline, 0.95);
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    const r = o.radius;
    const x0 = o.pos.x - r * PALISADE_FACE.hw, y0 = o.pos.y - r * PALISADE_FACE.hh, s = r * PALISADE_FACE.hw * 2;
    ctx.save(); ctx.translate(x0+s/2,y0+s/2);
    if(mat==='wood') {
      ctx.rotate(Math.PI/2);
      plankTop(ctx,-s/2,-s/2,s,s,fill,seed,4);
    } else {
      drawSlabCourse(ctx,-s/2,-s/2,s,s,s*.19,fill,mat);
    }
    ctx.restore();
    // Sun-lit cap along the top, settled shadow along the foot.
    ctx.fillStyle = withAlpha(ramp.light, 0.30);
    ctx.fillRect(x0, y0, s, s * 0.24);
    ctx.fillStyle = withAlpha(ramp.shadow, 0.55);
    ctx.fillRect(x0, y0 + s * 0.8, s, s * 0.2);
    if (mat === 'stone') {
      // Running-bond seams: a mid course line, verticals staggered per segment.
      ctx.strokeStyle = withAlpha(ramp.outline, 0.5);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + s * 0.52); ctx.lineTo(x0 + s, y0 + s * 0.52);
      const stagger = (seed % 2) ? 0.33 : 0.62;
      ctx.moveTo(x0 + s * stagger, y0 + s * 0.24); ctx.lineTo(x0 + s * stagger, y0 + s * 0.52);
      ctx.moveTo(x0 + s * (1.02 - stagger), y0 + s * 0.52); ctx.lineTo(x0 + s * (1.02 - stagger), y0 + s);
      ctx.stroke();
    } else {
      // Timber grain: vertical strokes wandering slightly off-plumb.
      ctx.strokeStyle = withAlpha(ramp.outline, 0.3);
      ctx.lineWidth = 1;
      const n = 2 + (seed % 2);
      for (let i = 0; i < n; i++) {
        const gx = x0 + s * ((i + 0.7) / (n + 0.6));
        ctx.beginPath();
        ctx.moveTo(gx, y0 + s * 0.26);
        ctx.quadraticCurveTo(gx + (hash01(i, seed + 7) - 0.5) * s * 0.14, y0 + s * 0.6, gx, y0 + s * 0.96);
        ctx.stroke();
      }
    }
    // A weather crack on the odd post.
    if (hash01(seed, 51) < 0.3) {
      ctx.strokeStyle = withAlpha(ramp.outline, 0.55);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x0 + s * hash01(seed, 57), y0 + s * 0.3);
      ctx.lineTo(x0 + s * (hash01(seed, 57) + (hash01(seed, 61) - 0.5) * 0.3), y0 + s * (0.6 + hash01(seed, 67) * 0.3));
      ctx.stroke();
    }
    ctx.strokeStyle = edgeCol;
    ctx.lineWidth = 2;
    ctx.strokeRect(x0, y0, s, s);
  }
};

export interface ChasmParams {
  seam?: { width: number; color: ColorSpec; rocky?: boolean; span?: number; sealed?: boolean };
  /** Lip stone ringing the drop. */
  rim?: { color?: ColorSpec; alpha?: number; grow?: number };
  /** The dark itself. */
  core: { color: ColorSpec };
  /** A descending shelf terrace between lip and dark (0 to skip, default 1). */
  bands?: number;
  /** Ground-fracture cracks radiating out from the lip. */
  cracks?: { color?: ColorSpec; chance?: number };
  /** Broken slabs left overhanging the drop (~30% of mouths). */
  ledges?: { color?: ColorSpec };
  /** Slow pale breath drifting deep inside (big drops only). */
  mist?: { color?: ColorSpec; alpha?: number };
  /** Faint pulsing inner glow — the unnatural pits say so themselves. */
  glow?: { color: ColorSpec; alpha?: number };
}

// The dark itself: read bare on the painter's first line, and every other
// tone (rim, bands) mixes toward it.
registerPainterParams('chasmPit', { core: 'object' });

/** A walkable hairline in the floor. Keep the floor visible between the
 * branches; a solid pit silhouette would advertise an obstacle. */
const groundFissure: GroupPainter = ({ctx,theme,time},group,def) => {
  const tone = resolveColor(def.params?.vein as ColorSpec,theme,'#ab79c8');
  for (const o of group) {
    const seed = Math.floor(o.pos.x * 13 + o.pos.y * 7), r = o.radius;
    const kink = (hash01(1,seed) - .5) * .42;
    ctx.save();ctx.translate(o.pos.x,o.pos.y);
    ctx.rotate(o.rot ?? hash01(2,seed)*Math.PI);ctx.scale(r,r);
    ctx.beginPath();ctx.moveTo(-1,.15);
    ctx.lineTo(-.60,-.05);ctx.lineTo(-.31,.12+kink);ctx.lineTo(.09,-.14);
    ctx.lineTo(.37,-.04);ctx.lineTo(.63,-.22);ctx.lineTo(1,-.16);
    ctx.moveTo(-.31,.12+kink);ctx.lineTo(-.32,.40);ctx.lineTo(-.56,.58);
    ctx.moveTo(.37,-.04);ctx.lineTo(.42,.22);ctx.lineTo(.72,.39);
    ctx.lineJoin='bevel';ctx.strokeStyle='#201922';ctx.lineWidth=.19;ctx.stroke();
    ctx.strokeStyle=withAlpha(tone,.58+.16*Math.sin(time*2+seed));ctx.lineWidth=.065;ctx.stroke();
    ctx.restore();
  }
};

/** CHASMS — a real drop instead of a flat disc: lip stone, a descending shelf
 *  terrace, per-well depth gradients pulling the eye down, fracture cracks
 *  radiating into the ground, chance-rolled overhang slabs, and a slow mist
 *  breathing far below. Merged-blob silhouettes throughout, so a chasm CHAIN
 *  reads as one wound and never as stamped circles. */
const CHASM_SLICE_PX = 512;
const CHASM_SLICE_CAP = 72;
const CHASM_POOL_CAP = 8;
interface MassSliceEntry {
  canvas: HTMLCanvasElement;
  rev: number;
  sig: number;
}
const chasmSlices = new Map<string, MassSliceEntry>();
const chasmSlicePool: HTMLCanvasElement[] = [];
let chasmSliceZoneRef: unknown = null;

function clearChasmSlices(releaseAll = false): void {
  for (const e of chasmSlices.values()) {
    if (!releaseAll && chasmSlicePool.length < CHASM_POOL_CAP) chasmSlicePool.push(e.canvas);
    else releaseCanvas(e.canvas);
  }
  chasmSlices.clear();
  if (releaseAll) {
    while (chasmSlicePool.length) releaseCanvas(chasmSlicePool.pop()!);
  }
}

function trimChasmSlicesOnRegionSwap(): void {
  while (chasmSlices.size > 48) {
    const oldestKey = chasmSlices.keys().next().value;
    if (oldestKey === undefined) break;
    const old = chasmSlices.get(oldestKey)!;
    chasmSlices.delete(oldestKey);
    if (chasmSlicePool.length < 4) chasmSlicePool.push(old.canvas);
    else releaseCanvas(old.canvas);
  }
  while (chasmSlicePool.length > 4) releaseCanvas(chasmSlicePool.pop()!);
}

registerVisCache({
  id: 'chasmSlices',
  count: () => chasmSlices.size,
  bytes: () => {
    let b = 0;
    for (const e of chasmSlices.values()) b += e.canvas.width * e.canvas.height * 4;
    for (const p of chasmSlicePool) b += p.width * p.height * 4;
    return b;
  },
  onRegionSwap: () => trimChasmSlicesOnRegionSwap(),
  onZoneSwap: () => clearChasmSlices(false),
  onRunSwap: () => clearChasmSlices(true),
});

registerDoodadFamily('static-slice', (k) => !isDoodadGround(k));

function drawStaticMassSlices(
  env: PaintEnv,
  group: readonly Doodad[],
  def: DoodadVisualDef,
  padGrow: number,
  paintSlice: (sctx: CanvasRenderingContext2D, sub: readonly Doodad[]) => void,
): boolean {
  const { ctx, theme, world, view } = env;
  if (!world || !view || group.length < 6) return false;
  const zRef = world.groundCacheToken ?? world.zone;
  if (chasmSliceZoneRef !== zRef) {
    clearChasmSlices(false);
    chasmSliceZoneRef = zRef;
  }
  const kind = group[0].kind;
  let gx0 = Infinity, gy0 = Infinity, gx1 = -Infinity, gy1 = -Infinity;
  for (let i = 0; i < group.length; i++) {
    const d = group[i];
    if (d.kind !== kind) return false;
    const reach = d.radius + padGrow;
    if (d.pos.x - reach < gx0) gx0 = d.pos.x - reach;
    if (d.pos.y - reach < gy0) gy0 = d.pos.y - reach;
    if (d.pos.x + reach > gx1) gx1 = d.pos.x + reach;
    if (d.pos.y + reach > gy1) gy1 = d.pos.y + reach;
  }
  const vx0 = Math.max(gx0, view.x - 32), vy0 = Math.max(gy0, view.y - 32);
  const vx1 = Math.min(gx1, view.x + view.w + 32), vy1 = Math.min(gy1, view.y + view.h + 32);
  if (vx1 <= vx0 || vy1 <= vy0) return true;

  const cx0 = Math.floor(vx0 / CHASM_SLICE_PX), cx1 = Math.floor(vx1 / CHASM_SLICE_PX);
  const cy0 = Math.floor(vy0 / CHASM_SLICE_PX), cy1 = Math.floor(vy1 / CHASM_SLICE_PX);
  const tTok = themeTokenOf(theme);
  const pTok = paramsIdOf(def);
  const rev = world.doodadFamilyRev('static-slice') * 131071 + world.doodads.length;
  const qR = CHASM_SLICE_PX * Math.SQRT1_2 * 0.5 + 180;
  ctx.globalAlpha = 1;
  for (let cy = cy0; cy <= cy1; cy++) {
    for (let cx = cx0; cx <= cx1; cx++) {
      const ox = cx * CHASM_SLICE_PX, oy = cy * CHASM_SLICE_PX;
      const key = `${kind}|${pTok}|${tTok}|${cx},${cy}`;
      let entry = chasmSlices.get(key);
      if (entry && entry.rev === rev) {
        if (chasmSlices.size > ((CHASM_SLICE_CAP * 3) >> 2)) {
          chasmSlices.delete(key);
          chasmSlices.set(key, entry);
        }
        ctx.drawImage(entry.canvas, ox, oy);
        continue;
      }
      const sub: Doodad[] = [];
      let sig = 2166136261;
      for (const d of world.doodadsNear(ox + CHASM_SLICE_PX * 0.5, oy + CHASM_SLICE_PX * 0.5, qR)) {
        if (d.gone || d.felled || d.kind !== kind) continue;
        if ((d.regionTheme ?? world.zone.theme) !== theme) continue;
        const reach = d.radius + padGrow;
        if (d.pos.x + reach < ox || d.pos.x - reach > ox + CHASM_SLICE_PX
          || d.pos.y + reach < oy || d.pos.y - reach > oy + CHASM_SLICE_PX) continue;
        sub.push(d);
        sig = Math.imul(sig ^ (Math.round(d.pos.x * 8) | 0), 16777619) >>> 0;
        sig = Math.imul(sig ^ (Math.round(d.pos.y * 8) | 0), 16777619) >>> 0;
        sig = Math.imul(sig ^ (Math.round(d.radius * 8) | 0), 16777619) >>> 0;
      }
      if (entry && entry.sig === sig) {
        entry.rev = rev;
        chasmSlices.delete(key);
        chasmSlices.set(key, entry);
        ctx.drawImage(entry.canvas, ox, oy);
        continue;
      }
      const slice = entry?.canvas ?? chasmSlicePool.pop() ?? document.createElement('canvas');
      slice.width = CHASM_SLICE_PX;
      slice.height = CHASM_SLICE_PX;
      if (sub.length > 0) {
        const sctx = slice.getContext('2d')!;
        sctx.translate(-ox, -oy);
        paintSlice(sctx, sub);
      }
      entry = { canvas: slice, rev, sig };
      chasmSlices.set(key, entry);
      while (chasmSlices.size > CHASM_SLICE_CAP) {
        const oldestKey = chasmSlices.keys().next().value;
        if (oldestKey === undefined) break;
        const old = chasmSlices.get(oldestKey)!;
        chasmSlices.delete(oldestKey);
        if (chasmSlicePool.length < CHASM_POOL_CAP) chasmSlicePool.push(old.canvas);
        else releaseCanvas(old.canvas);
      }
      ctx.drawImage(slice, ox, oy);
    }
  }
  return true;
}

function paintChasmStatics(ctx: CanvasRenderingContext2D, group: readonly Doodad[],
  theme: ZoneTheme, p: ChasmParams): void {
  const coreCol = resolveColor(p.core?.color, theme, '#0a0a0c');
  const rimCol = resolveColor(p.rim?.color, theme, shade(coreCol, 0.4));
  const rimGrow = p.rim?.grow ?? 6;
  // The lip: weathered stone ringing the whole merged silhouette.
  if (p.rim) {
    ctx.globalAlpha = p.rim.alpha ?? 0.5;
    ctx.fillStyle = rimCol;
    blobPath(ctx, group, rimGrow);
    ctx.fill();
  }
  const bands = p.bands ?? 1;
  for (let k = 0; k < bands; k++) {
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = mix(rimCol, coreCol, (k + 1) / (bands + 1));
    blobPath(ctx, group, rimGrow * (1 - (k + 1) / (bands + 1)));
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = coreCol;
  blobPath(ctx, group, 0);
  ctx.fill();
  const dgSpr = alphaDiscSprite('#000000', [[0, 0.7], [1, 0]], 'chasmDg');
  for (const d of group) {
    const dr = d.radius * 0.85;
    ctx.drawImage(dgSpr, d.pos.x - dr, d.pos.y - dr, dr * 2, dr * 2);
  }
  if (p.cracks) {
    const chance = p.cracks.chance ?? 0.5;
    const cc = p.cracks.color ? resolveColor(p.cracks.color, theme) : withAlpha(shade(rimCol, -0.35), 0.5);
    ctx.strokeStyle = cc;
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    let anyCracks = false;
    for (const d of group) {
      const seed = ((d.pos.x * 13 + d.pos.y * 7) | 0) >>> 0;
      if (hash01(seed, 21) >= chance) continue;
      const r = d.radius;
      const n = 2 + (seed % 2);
      for (let i = 0; i < n; i++) {
        const a0 = hash01(i, seed + 27) * Math.PI * 2;
        let x = d.pos.x + Math.cos(a0) * (r + rimGrow * 0.6);
        let y = d.pos.y + Math.sin(a0) * (r + rimGrow * 0.6);
        let ang = a0;
        ctx.moveTo(x, y);
        for (let s = 0; s < 2; s++) {
          ang += (hash01(i * 3 + s, seed + 31) - 0.5) * 1.0;
          x += Math.cos(ang) * r * (0.2 + hash01(s, seed + 37) * 0.16);
          y += Math.sin(ang) * r * (0.2 + hash01(s, seed + 37) * 0.16);
          ctx.lineTo(x, y);
        }
        anyCracks = true;
      }
    }
    if (anyCracks) ctx.stroke();
  }
  if (p.ledges) {
    const lc = p.ledges.color ? resolveColor(p.ledges.color, theme) : shade(rimCol, 0.08);
    ctx.fillStyle = withAlpha('#000000', 0.5);
    ctx.beginPath();
    let anyLedge = false;
    for (const d of group) {
      const r = d.radius;
      if (r <= 20) continue;
      const seed = ((d.pos.x * 13 + d.pos.y * 7) | 0) >>> 0;
      if (hash01(seed, 41) >= 0.3) continue;
      const a = hash01(seed, 47) * Math.PI * 2;
      const bx = d.pos.x + Math.cos(a) * r * 0.92, by = d.pos.y + Math.sin(a) * r * 0.92;
      const inx = -Math.cos(a), iny = -Math.sin(a);
      const w = r * (0.16 + hash01(seed, 53) * 0.1), len = r * (0.22 + hash01(seed, 57) * 0.14);
      const ex = bx + inx * len * 0.7 + w * 0.2, ey = by + iny * len * 0.7 + w * 0.3;
      const rx = len * 0.7, ry = w * 0.9;
      ctx.moveTo(ex + Math.cos(a) * rx, ey + Math.sin(a) * rx);
      ctx.ellipse(ex, ey, rx, ry, a, 0, Math.PI * 2);
      anyLedge = true;
    }
    if (anyLedge) {
      ctx.fill();
      ctx.fillStyle = lc;
      ctx.strokeStyle = withAlpha(shade(lc, -0.45), 0.8);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const d of group) {
        const r = d.radius;
        if (r <= 20) continue;
        const seed = ((d.pos.x * 13 + d.pos.y * 7) | 0) >>> 0;
        if (hash01(seed, 41) >= 0.3) continue;
        const a = hash01(seed, 47) * Math.PI * 2;
        const bx = d.pos.x + Math.cos(a) * r * 0.92, by = d.pos.y + Math.sin(a) * r * 0.92;
        const inx = -Math.cos(a), iny = -Math.sin(a);
        const w = r * (0.16 + hash01(seed, 53) * 0.1), len = r * (0.22 + hash01(seed, 57) * 0.14);
        const px = Math.cos(a + Math.PI / 2), py = Math.sin(a + Math.PI / 2);
        ctx.moveTo(bx + px * w, by + py * w);
        ctx.lineTo(bx - px * w, by - py * w);
        ctx.lineTo(bx + inx * len - px * w * 0.55, by + iny * len - py * w * 0.55);
        ctx.lineTo(bx + inx * len + px * w * 0.55, by + iny * len + py * w * 0.55);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

const chasmPit: GroupPainter = (env, group, def) => {
  if (!group.length) return;
  const p = (def.params ?? {}) as unknown as ChasmParams;
  const { ctx, theme, time } = env;
  if (p.seam?.rocky) {
    const coreCol = resolveColor(p.core?.color, theme, '#0a0a0c');
    const rimCol = resolveColor(p.rim?.color, theme, shade(coreCol, 0.4));
    const vein = resolveColor(p.seam.color, theme);
    const rock = mix(theme.obstacleEdge, rimCol, 0.26);
    for (const d of group) {
      const seed = Math.floor(d.pos.x * 13 + d.pos.y * 7), angle = (d.rot ?? 0) - 0.38;
      tornGround(ctx, d.pos, d.radius * (p.seam.span ?? 1.30), d.radius * p.seam.width, angle, rock, vein, seed, p.seam.sealed);
      if (!p.seam.sealed) {
        ctx.save(); ctx.translate(d.pos.x, d.pos.y); ctx.rotate(angle);
        for (let i = 0; i < 3; i++) {
          const rise = (time * 0.42 + i / 3 + hash01(i, seed)) % 1;
          ctx.globalAlpha = Math.sin(rise * Math.PI) * 0.72;
          drawCrystalFace(ctx, (i - 1) * d.radius * 0.42, -d.radius * (0.06 + rise * 0.56), 1.3, 2.5, vein);
        }
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    return;
  }
  const rimGrow = (p.rim?.grow ?? 6) + 28;
  if (!drawStaticMassSlices(env, group, def, rimGrow, (sctx, sub) => paintChasmStatics(sctx, sub, theme, p))) {
    paintChasmStatics(ctx, group, theme, p);
  }
  if (p.mist) {
    const mc = resolveColor(p.mist.color, theme, '#8a92a2');
    const ma = p.mist.alpha ?? 0.06;
    const mistSpr = alphaDiscSprite(mc, [[0, 1], [1, 0]], 'chasmMist');
    for (const d of group) {
      const r = d.radius;
      if (r <= 34) continue;
      const seed = ((d.pos.x * 13 + d.pos.y * 7) | 0) >>> 0;
      const mr = r * 0.42;
      for (let i = 0; i < 2; i++) {
        const cyc = (time * 0.05 + hash01(i, seed + 61)) % 1;
        const mx = d.pos.x + Math.cos(cyc * Math.PI * 2) * r * 0.4;
        const my = d.pos.y + Math.sin(cyc * Math.PI * 2 + i * 2.4) * r * 0.34;
        ctx.globalAlpha = ma * (0.7 + 0.3 * Math.sin(time * 0.7 + i));
        ctx.drawImage(mistSpr, mx - mr, my - mr, mr * 2, mr * 2);
      }
    }
    ctx.globalAlpha = 1;
  }
  if (p.glow) {
    const gc = resolveColor(p.glow.color, theme);
    const baseA = p.glow.alpha ?? 0.12;
    const glowSpr = alphaDiscSprite(gc, [[0, 1], [1, 0]], 'chasmGlow');
    for (const d of group) {
      const seed = ((d.pos.x * 13 + d.pos.y * 7) | 0) >>> 0;
      const pulse = 0.6 + 0.4 * Math.sin(time * 1.1 + seed * 0.1);
      const gr = d.radius * 0.6;
      ctx.globalAlpha = baseA * pulse;
      ctx.drawImage(glowSpr, d.pos.x - gr, d.pos.y - gr, gr * 2, gr * 2);
    }
    ctx.globalAlpha = 1;
  }
  if (p.seam) {
    const seamCol = resolveColor(p.seam.color, theme);
    for (const d of group) {
      const seed = ((d.pos.x * 13 + d.pos.y * 7) | 0) >>> 0;
      drawFaultSeam(ctx, d.pos.x, d.pos.y, d.radius * 0.95, d.radius * p.seam.width,
        (d.rot ?? 0) - 0.38, seamCol, seed);
    }
  }
};

export interface CragParams {
  /** Optional BY THE READ SITE: an omitted color falls back to the biome's
   *  own `theme.obstacle`, which is why this painter registers no param
   *  contract — a bare crag still draws correct stone. */
  color?: ColorSpec;
  edge?: ColorSpec;
  material?: string;
  /** Flank band width before the plateau top (world units, default 7). */
  inset?: number;
  contrast?: number;
  /** Sedimentary banding along the leeward flank (~30% of crowns). */
  strata?: { color?: ColorSpec; alpha?: number };
  /** Approximate plateau fracture count per crown. */
  cracks?: number;
  /** Shade-side moss (theme-gated — skips biomes without the key). */
  moss?: { color: ColorSpec };
  /** Scree pebbles shed at the foot. */
  skirt?: { color?: ColorSpec; alpha?: number };
  /** Snow settling on the plateau as World.snowCover builds. */
  snowCap?: { color?: ColorSpec };
}

/** CLIFF MASSES — the chasm's inverse, drawn RAISED: a sun-thrown ground
 *  shadow, a shaded flank band under an inset plateau bevel, lit and sunk
 *  rims keyed to the shared sun (interior crowns read as summit domes along
 *  the ridge), leeward flank striations, and chance-rolled accents through
 *  the material ramp. Merged-blob passes throughout, so a wandering cliff
 *  chain reads as ONE crag and never as stamped circles. */
function paintCliffStatics(ctx: CanvasRenderingContext2D, group: readonly Doodad[],
  theme: ZoneTheme, p: CragParams): void {
  const base = resolveColor(p.color, theme, theme.obstacle ?? '#5a5248');
  const ramp = rampOf(base, materialOf(p.material ?? 'stone'));
  const edgeCol = p.edge ? resolveColor(p.edge, theme) : withAlpha(ramp.outline, 0.95);
  const contrast = p.contrast ?? 1;
  const inset = p.inset ?? 7;
  const L = VIS_CFG.lightAngle;
  // Ground shadow thrown away from the sun: the mass STANDS on the land.
  ctx.save();
  ctx.translate(-Math.cos(L) * 7, -Math.sin(L) * 7);
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#000000';
  blobPath(ctx, group, 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  // The EDGE as a merged fill ring.
  ctx.fillStyle = edgeCol;
  blobPath(ctx, group, 0);
  ctx.fill();
  // The FLANK: the rock face you see past the top's edge.
  ctx.fillStyle = shade(ramp.base, -0.2 * contrast);
  blobPath(ctx, group, -1.6);
  ctx.fill();
  // The PLATEAU: the lit top, inset — the bevel that says RAISED.
  ctx.fillStyle = ramp.base;
  blobPath(ctx, group, -inset);
  ctx.fill();
  const litStroke = withAlpha(ramp.light, 0.4 * contrast);
  const shStroke = withAlpha(ramp.shadow, 0.35 * contrast);
  const seamStroke = withAlpha(ramp.outline, 0.4);
  const crackStroke = withAlpha(ramp.outline, 0.5);
  const strataCol = p.strata ? withAlpha(p.strata.color ? resolveColor(p.strata.color, theme) : shade(base, -0.34), p.strata.alpha ?? 0.4) : null;
  const mossCol = p.moss ? resolveColorOpt(p.moss.color, theme) : null;
  for (const d of group) {
    const seed = ((d.pos.x * 13 + d.pos.y * 7) | 0) >>> 0;
    const r = Math.max(2, d.radius - inset);
    // Sun-keyed rims: a lit crescent sunward, a sunk crescent leeward.
    ctx.strokeStyle = litStroke;
    ctx.lineWidth = Math.max(1.5, d.radius * 0.09);
    ctx.beginPath();
    ctx.arc(d.pos.x, d.pos.y, r * 0.94, L - 1.0, L + 1.0);
    ctx.stroke();
    ctx.strokeStyle = shStroke;
    ctx.beginPath();
    ctx.arc(d.pos.x, d.pos.y, r * 0.94, L + Math.PI - 0.9, L + Math.PI + 0.9);
    ctx.stroke();
    // Leeward FLANK STRIATIONS: carved seams down the shaded face.
    ctx.strokeStyle = seamStroke;
    ctx.lineWidth = 1.1;
    const seams = 2 + (seed % 3);
    ctx.beginPath();
    for (let i = 0; i < seams; i++) {
      const a = L + Math.PI + (hash01(i, seed + 17) - 0.5) * 1.6;
      ctx.moveTo(d.pos.x + Math.cos(a) * r, d.pos.y + Math.sin(a) * r);
      ctx.lineTo(d.pos.x + Math.cos(a) * (d.radius - 1), d.pos.y + Math.sin(a) * (d.radius - 1));
    }
    ctx.stroke();
    // Sedimentary banding riding the leeward flank.
    if (strataCol && hash01(seed, 101) < 0.3) {
      ctx.strokeStyle = strataCol;
      ctx.lineWidth = Math.max(1, d.radius * 0.045);
      ctx.beginPath();
      for (const f of [0.985, 0.93]) {
        ctx.arc(d.pos.x, d.pos.y, r + (d.radius - r) * f, L + Math.PI - 1.1, L + Math.PI + 1.1);
      }
      ctx.stroke();
    }
    // Plateau fractures wandering in from the rim.
    const crackN = Math.round((p.cracks ?? 0) * (0.4 + hash01(seed, 71) * 1.3));
    if (crackN > 0) {
      ctx.strokeStyle = crackStroke;
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < crackN; i++) {
        const a0 = hash01(i, seed + 77) * Math.PI * 2;
        let x = d.pos.x + Math.cos(a0) * r * 0.9, y = d.pos.y + Math.sin(a0) * r * 0.9;
        let ang = a0 + Math.PI;
        ctx.moveTo(x, y);
        for (let s = 0; s < 3; s++) {
          ang += (hash01(i * 5 + s, seed + 83) - 0.5) * 1.2;
          x += Math.cos(ang) * r * 0.26;
          y += Math.sin(ang) * r * 0.26;
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }
    // Moss hugging the shade side, where the biome grows any.
    if (mossCol && hash01(seed, 121) < 0.5) {
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = mossCol;
      ctx.beginPath();
      for (let i = 0; i < 2 + (seed % 2); i++) {
        const a = L + Math.PI + (hash01(i, seed + 127) - 0.5) * 1.6;
        const dd = r * (0.55 + hash01(i, seed + 131) * 0.35);
        const cx = d.pos.x + Math.cos(a) * dd, cy = d.pos.y + Math.sin(a) * dd;
        const rx = r * (0.16 + hash01(i, seed + 137) * 0.12), ry = r * 0.1;
        const rot = hash01(i, seed + 139) * 3;
        ctx.moveTo(cx + Math.cos(rot) * rx, cy + Math.sin(rot) * rx);
        ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Scree shed at the foot.
    if (p.skirt && hash01(seed, 211) < 0.55) {
      const n = 3 + (seed % 3);
      for (let i = 0; i < n; i++) {
        const a = hash01(i, seed + 217) * Math.PI * 2;
        const dd = d.radius * (1.02 + hash01(i, seed + 223) * 0.14);
        ctx.globalAlpha = p.skirt.alpha ?? 0.75;
        ctx.fillStyle = shade(base, hash01(i, seed + 227) * 0.36 - 0.2);
        ctx.beginPath();
        ctx.ellipse(d.pos.x + Math.cos(a) * dd, d.pos.y + Math.sin(a) * dd,
          1.5 + hash01(i, seed + 229) * 1.6, 1.1 + hash01(i, seed + 231), a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
}

const cliffMass: GroupPainter = (env, group, def) => {
  if (!group.length) return;
  const p = (def.params ?? {}) as unknown as CragParams;
  const { ctx, theme, world } = env;
  if (!drawStaticMassSlices(env, group, def, 24, (sctx, sub) => paintCliffStatics(sctx, sub, theme, p))) {
    paintCliffStatics(ctx, group, theme, p);
  }
  // Snow settles on the plateau as the cover builds.
  const seamlessSnow = !!(world && world.seamlessSurfaceActive);
  if (p.snowCap && world && (seamlessSnow || world.snowCover > 0.04)) {
    const inset = p.inset ?? 7;
    const L = VIS_CFG.lightAngle;
    const sc = resolveColor(p.snowCap.color, theme, '#edf5fb');
    let snowSpr: HTMLCanvasElement | null = null;
    for (const d of group) {
      const cover = seamlessSnow ? world.seamlessSnowCoverAt(d.pos.x, d.pos.y) : world.snowCover;
      if (cover <= 0.04) continue;
      if (!snowSpr) snowSpr = alphaDiscSprite(sc, [[0, 0.85], [0.6, 0.5], [1, 0]], 'cliffSnow');
      ctx.globalAlpha = cover;
      const r = Math.max(2, d.radius - inset);
      const sx = d.pos.x + Math.cos(L) * r * 0.15, sy = d.pos.y + Math.sin(L) * r * 0.15;
      ctx.drawImage(snowSpr, sx - r, sy - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }
};

/** Arrow-slit window dressing (the region beneath renders via the grid). */
const windowSlit: GroupPainter = (env, group) => {
  const { ctx } = env;
  for (const o of group) {
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot !== undefined) ctx.rotate(o.rot);
    ctx.fillStyle = '#11141c';
    ctx.fillRect(-o.radius * 0.7, -o.radius * 0.28, o.radius * 1.4, o.radius * 0.56);
    ctx.strokeStyle = '#6a7080';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-o.radius * 0.7, -o.radius * 0.28, o.radius * 1.4, o.radius * 0.56);
    ctx.restore();
  }
};

export interface CaveMouthParams {
  /** Horizontal passage in an upright rock face; omission retains a downward mouth. */
  rockFace?: boolean;
  /** Brow/jamb stone color (default the biome's own obstacle rock). */
  color?: ColorSpec;
  edge?: ColorSpec;
  material?: string;
  /** Interior torch-glow licking the throat wall. */
  glow?: ColorSpec;
  /** Underground black at the center of the throat. */
  throat?: ColorSpec;
  /** Chance a mouth renders as a jumbled rockfall ring instead of a browed
   *  arch (default 0.35). */
  tumble?: number;
  /** Stalactite fangs hanging into the opening (~55% of mouths). */
  teeth?: { color?: ColorSpec };
  /** Fallen threshold stones at the approach (~60%). */
  rubble?: { color?: ColorSpec };
  /** Hanging growth trailing over the lip — theme-gated, so verdant biomes
   *  drape their caves and deserts stay bare (~45%). */
  vines?: { color?: ColorSpec };
  /** THE SEATED APRON (opt-in — the under-tier bore mouths): widen the
   *  threshold apron by `scale` and scatter `flecks`-toned dressing (chips
   *  + short fibrous hairs) around the lip, so a mouth stamped on OPEN
   *  ground tessellates into it instead of floating. Absent = the classic
   *  apron, pixel-exact — every gate and cave door keeps its face. */
  apron?: { scale?: number; flecks?: ColorSpec };
  label?: string;
}

/** CAVE MOUTHS — geology, not an icon: every entrance FORM-ROLLS its portal
 *  (a browed arch of real form-rolled stones, or a tumbled rockfall ring), the
 *  throat falls away down a true depth gradient with torchlight licking up
 *  from below, and chance-rolled accents (stalactite fangs, threshold rubble,
 *  theme-gated hanging vines) dress each one differently. Same entry, every
 *  biome, no two mouths alike. */
const caveMouth: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as CaveMouthParams;
  const { ctx, theme, time } = env;
  const base = resolveColor(p.color, theme, theme.obstacle ?? '#6a625a');
  const ramp = rampOf(base, materialOf(p.material ?? 'stone'));
  const edgeCol = p.edge ? resolveColor(p.edge, theme) : withAlpha(ramp.outline, 0.9);
  const glowCol = resolveColor(p.glow, theme, '#caa860');
  const throatCol = resolveColor(p.throat, theme, '#0a0a0c');
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    const r = o.radius;
    const flick = 0.85 + 0.15 * Math.sin(time * 5 + o.pos.x);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // Threshold apron: worn dust fanning from the mouth, seating it in the land.
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = shade(base, -0.35);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.3, r * 1.5, r * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // THE SEATED APRON (opt-in): a wider, fainter second fan + fleck chips
    // + short fibrous hairs creeping from the lip — the bore mouths' seat
    // on open ground. Everything hash-rolled, nothing shared with the
    // classic apron above, so param-less mouths stay pixel-exact.
    if (p.apron) {
      const asc = p.apron.scale ?? 1.8;
      const ag = ctx.createRadialGradient(0, r * 0.25, r * 0.6, 0, r * 0.25, r * 1.5 * asc);
      ag.addColorStop(0, withAlpha(shade(base, -0.35), 0.14));
      ag.addColorStop(1, withAlpha(shade(base, -0.35), 0));
      ctx.globalAlpha = 1;
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.25, r * 1.5 * asc, r * 1.05 * asc, 0, 0, Math.PI * 2);
      ctx.fill();
      const fc = resolveColorOpt(p.apron.flecks, theme) ?? shade(base, -0.15);
      for (let i = 0; i < 9; i++) {
        const a = hash01(i, seed + 211) * Math.PI * 2;
        const d = r * (1.15 + hash01(i, seed + 217) * 0.85) * asc * 0.72;
        ctx.globalAlpha = 0.3 + hash01(i, seed + 223) * 0.25;
        ctx.fillStyle = shade(fc, hash01(i, seed + 227) * 0.24 - 0.12);
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.88,
          1.1 + hash01(i, seed + 229) * 2.0, 0.9 + hash01(i, seed + 233) * 1.4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = shade(fc, -0.1);
      for (let i = 0; i < 6; i++) {
        const a = hash01(i, seed + 241) * Math.PI * 2;
        const d0 = r * (0.98 + hash01(i, seed + 243) * 0.2);
        const len = r * (0.35 + hash01(i, seed + 247) * 0.5) * asc * 0.55;
        const bend = (hash01(i, seed + 251) - 0.5) * r * 0.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * d0, Math.sin(a) * d0 * 0.9);
        ctx.quadraticCurveTo(
          Math.cos(a) * (d0 + len * 0.55) - Math.sin(a) * bend,
          (Math.sin(a) * (d0 + len * 0.55) + Math.cos(a) * bend) * 0.9,
          Math.cos(a) * (d0 + len) - Math.sin(a) * bend * 1.5,
          (Math.sin(a) * (d0 + len) + Math.cos(a) * bend * 1.5) * 0.9);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    const mouthSeal = env.world?.sidezoneMouthSeal?.(o.kind, o) ?? null;
    const drawMouthSeal = (): void => {
      if (mouthSeal === 'hour') {
        // Shuttered slab across a time-gated mouth (e.g. barrow by day), bearing a crescent mark.
        ctx.fillStyle = ramp.shadow;
        ctx.beginPath(); ctx.ellipse(0, r * 0.04, r * 0.78, r * 0.68, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = ramp.base;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.72, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = edgeCol;
        ctx.lineWidth = Math.max(1.3, r * 0.07);
        ctx.stroke();
        const cr = r * 0.26;
        ctx.fillStyle = withAlpha(glowCol, 0.78);
        ctx.beginPath();
        ctx.arc(0, 0, cr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ramp.base;
        ctx.beginPath();
        ctx.arc(cr * 0.48, -cr * 0.18, cr * 0.86, 0, Math.PI * 2);
        ctx.fill();
      } else if (mouthSeal === 'seal') {
        // Warded lattice across a puzzle-sealed mouth until its stones are answered.
        const wardAlpha = 0.68 + 0.18 * flick;
        ctx.strokeStyle = withAlpha(glowCol, wardAlpha);
        ctx.lineWidth = Math.max(1.5, r * 0.09);
        ctx.beginPath();
        ctx.moveTo(-r * 0.66, 0); ctx.lineTo(r * 0.66, 0);
        ctx.moveTo(0, -r * 0.58); ctx.lineTo(0, r * 0.58);
        ctx.stroke();
        ctx.lineWidth = Math.max(1.3, r * 0.07);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = withAlpha(glowCol, wardAlpha * 0.85);
        const dr = r * 0.18;
        ctx.beginPath();
        ctx.moveTo(0, -dr); ctx.lineTo(dr, 0); ctx.lineTo(0, dr); ctx.lineTo(-dr, 0);
        ctx.closePath();
        ctx.fill();
      }
    };
    if (p.rockFace) {
      paintRockFaceEntrance(ctx, r, seed, base, edgeCol, throatCol, glowCol, flick, p,
        resolveColorOpt(p.vines?.color, theme));
      drawMouthSeal();
      if (p.label) env.labelSink?.(o, o.pos, o.pos.x, o.pos.y + r + 14,
        p.label, '#d8d4c8', { font: '11px Verdana' });
      ctx.restore();
      continue;
    }
    // A broken lip and exposed inner wall give the shaft depth. The near slope
    // stays open so it can also read as a descending passage.
    const mouth = () => {
      ctx.beginPath();
      ctx.moveTo(-r*.94,-r*.16);
      ctx.bezierCurveTo(-r,-r*.69,-r*.56,-r*.94,-r*.14,-r*.90);
      ctx.lineTo(r*.41,-r*.87); ctx.lineTo(r*.78,-r*.58);
      ctx.quadraticCurveTo(r*1.08,-r*.05,r*.81,r*.38);
      ctx.lineTo(r*.54,r*.71); ctx.quadraticCurveTo(-r*.04,r*.88,-r*.54,r*.62); ctx.closePath();
    };
    mouth(); ctx.fillStyle=throatCol; ctx.fill(); ctx.save(); ctx.clip();
    const slope=ctx.createLinearGradient(0,-r*.20,0,r*.77);
    slope.addColorStop(0,throatCol); slope.addColorStop(.53,mix(throatCol,base,.25)); slope.addColorStop(1,base);
    ctx.fillStyle=slope; ctx.fillRect(-r,-r,r*2,r*2);
    for(let i=0;i<4;i++) {
      const t=i/3, y=r*(.21+t*.60), w=r*(.24+.53*t);
      ctx.beginPath(); ctx.moveTo(-w,y); ctx.lineTo(-w*.23,y-r*.053);
      ctx.lineTo(w*.41,y+r*.03); ctx.lineTo(w,y-r*.025);
      ctx.strokeStyle=withAlpha(mix(base,glowCol,.22),.30+.34*t);
      ctx.lineWidth=Math.max(.64,r*(.026+.022*t)); ctx.stroke();
    }
    const lamp=ctx.createRadialGradient(r*.15,-r*.18,0,r*.15,-r*.18,r*.72);
    lamp.addColorStop(0,withAlpha(glowCol,.24*flick*(mouthSeal ? .28 : 1))); lamp.addColorStop(1,withAlpha(glowCol,0));
    ctx.fillStyle=lamp; ctx.fillRect(-r,-r,r*2,r*2); ctx.restore();
    ctx.lineWidth=Math.max(.6,r*.056); mouth(); ctx.strokeStyle=withAlpha(ramp.shadow,.74); ctx.stroke();
    drawMouthSeal();
    // Stalactite fangs hanging into the opening.
    if (p.teeth && hash01(seed, 141) < 0.55) {
      const tc = p.teeth.color ? resolveColor(p.teeth.color, theme) : shade(base, -0.22);
      const n = 2 + (seed % 3);
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (1.2 + ((i + 0.5) / n) * 0.6) + (hash01(i, seed + 147) - 0.5) * 0.14;
        const bx = Math.cos(a) * r * 0.92, by = Math.sin(a) * r * 0.92;
        const len = r * (0.26 + hash01(i, seed + 151) * 0.22);
        const wid = r * (0.09 + hash01(i, seed + 157) * 0.05);
        ctx.fillStyle = tc;
        ctx.beginPath();
        ctx.moveTo(bx - wid, by);
        ctx.lineTo(bx + wid, by);
        ctx.lineTo(bx + (hash01(i, seed + 163) - 0.5) * wid, by + len);
        ctx.closePath();
        ctx.fill();
        // The fang's lit flank catches the interior glow.
        ctx.strokeStyle = withAlpha(glowCol, 0.28 * flick);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(bx + wid * 0.6, by + len * 0.16);
        ctx.lineTo(bx + (hash01(i, seed + 163) - 0.5) * wid * 0.8, by + len * 0.88);
        ctx.stroke();
      }
    }
    // FORM ROLL: a browed arch of real stones, or a tumbled rockfall ring.
    const squash = 0.86 + hash01(seed, 3) * 0.14;
    const bodies: RockBody[] = [];
    if (hash01(seed, 91) < (p.tumble ?? 0.35)) {
      const n = 4 + (seed % 3);
      for (let i = 0; i < n; i++) {
        // Ring the top arc only — the approach side stays open.
        const a = Math.PI + ((i + 0.5) / n) * Math.PI + (hash01(i, seed + 27) - 0.5) * 0.22;
        const d = r * (0.94 + hash01(i, seed + 31) * 0.14);
        bodies.push({
          cx: Math.cos(a) * d, cy: Math.sin(a) * d * 0.92,
          r: r * (0.3 + hash01(i, seed + 37) * 0.18), seed: seed + i * 7 + 3, squash,
        });
      }
    } else {
      // One heavy brow over the crown, a jamb stone at each shoulder.
      bodies.push({ cx: 0, cy: -r * 0.82, r: r * 0.62, seed, squash: squash * 0.72 });
      bodies.push({ cx: -r * 0.92, cy: -r * 0.18, r: r * 0.4, seed: seed + 13, squash });
      bodies.push({ cx: r * 0.92, cy: -r * 0.18, r: r * 0.38, seed: seed + 29, squash });
    }
    // A continuous brow carries the separate outcrops; behind it the rock drops into shadow.
    ctx.beginPath(); ctx.moveTo(-r*1.20,r*.25); ctx.lineTo(-r*1.21,-r*.50);
    ctx.lineTo(-r*.78,-r*.98); ctx.lineTo(-r*.24,-r*1.17); ctx.lineTo(r*.40,-r*1.12);
    ctx.lineTo(r*1.03,-r*.79); ctx.lineTo(r*1.24,-r*.26); ctx.lineTo(r*1.08,r*.25);
    ctx.lineTo(r*.83,r*.06); ctx.lineTo(r*.67,-r*.60); ctx.lineTo(r*.19,-r*.82);
    ctx.lineTo(-r*.40,-r*.70); ctx.lineTo(-r*.83,-r*.36); ctx.lineTo(-r*.88,r*.10); ctx.closePath();
    ctx.fillStyle=propSurface(ctx,base,p.material ?? 'stone',r); ctx.fill();
    const lipColor = p.edge ? mix(base,resolveColor(p.edge,theme),.55) : ramp.outline;
    for (const b of bodies) drawRockBody(ctx, b, ramp, withAlpha(lipColor,.78), 1.22, false);
    // Threshold rubble: what the mountain shed onto the doorstep.
    if (p.rubble && hash01(seed, 171) < 0.6) {
      const rc = p.rubble.color ? resolveColor(p.rubble.color, theme) : base;
      const n = 2 + (seed % 3);
      for (let i = 0; i < n; i++) {
        const a = Math.PI * 0.5 + (hash01(i, seed + 177) - 0.5) * 1.6;
        const d = r * (1.0 + hash01(i, seed + 181) * 0.35);
        ctx.fillStyle = shade(rc, hash01(i, seed + 187) * 0.3 - 0.2);
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.9,
          1.8 + hash01(i, seed + 191) * 2.6, 1.4 + hash01(i, seed + 193) * 1.8,
          a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Hanging growth over the lip — only where the biome grows any.
    if (p.vines && hash01(seed, 201) < 0.45) {
      const vc = resolveColorOpt(p.vines.color, theme);
      if (vc) {
        ctx.strokeStyle = withAlpha(vc, 0.75);
        ctx.lineCap = 'round';
        const n = 3 + (seed % 3);
        for (let i = 0; i < n; i++) {
          const a = Math.PI * (1.14 + ((i + 0.5) / n) * 0.72);
          const bx = Math.cos(a) * r * 0.98, by = Math.sin(a) * r * 0.98;
          const len = r * (0.3 + hash01(i, seed + 207) * 0.34);
          const sway = Math.sin(time * 0.8 + i * 2.1 + seed) * r * 0.03;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(bx + sway, by + len * 0.6, bx + sway * 1.6, by + len);
          ctx.stroke();
          ctx.fillStyle = withAlpha(vc, 0.75);
          ctx.beginPath();
          ctx.arc(bx + sway * 1.6, by + len, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    if (p.label) env.labelSink?.(o, o.pos, o.pos.x, o.pos.y + r + 14,
      p.label, '#d8d4c8', { font: '11px Verdana' });
    ctx.restore();
  }
};

/** Campfires + braziers: a fire-ring of jittered stones (or an iron bowl,
 *  params.bowl) round a char bed and crossed ember-cracked logs, petal flame
 *  licks wheeling over a molten core, live ember motes spiraling off — and a
 *  warm ground halo that CLIPS to the lit polygon (vis/sight.ts), so the glow
 *  pools against a wall instead of melting into or through it. */
const pastureSignal: GroupPainter = (env,group) => {
  for(const d of group)drawFoldFixture(env.ctx,d,env.world,env.time);
};
const holdfastStand: GroupPainter = (env, group) => {
  for (const d of group) drawTollStand(env.ctx,d,env.world);
};
const boroughSignal: GroupPainter = (env, group) => {
  for (const d of group) drawBoroughFixture(env.ctx, d, env.world, env.time);
};

const campfire: GroupPainter = (env, group, def) => {
  const { ctx, world, time, theme } = env;
  const p = (def.params ?? {}) as { bowl?: boolean; flame?: ColorSpec; fuel?: ColorSpec; cold?: boolean };
  // FLAME family: one param retints the whole fire (halo, licks, core, embers)
  // — soulfire braziers, witch-lights. Unset = the classic warm hexes verbatim.
  const fl = p.flame ? resolveColor(p.flame, theme) : null;
  const fuel = p.fuel ? resolveColor(p.fuel, theme) : undefined;
  const F = (dflt: string, lift: number): string => (fl ? shade(fl, lift) : dflt);
  for (const o of group) {
    const R = o.radius;
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    const flick = 0.82 + 0.12 * Math.sin(time * 11 + o.pos.x * 0.7)
      + 0.06 * Math.sin(time * 23.7 + o.pos.y);
    // COLD (params.cold): the vessel without its fire — bowl/ring and char
    // bed only, a grey ash heap where the core would burn. An unlit talisman
    // (the Unsealing), a doused camp: the same kind, one word.
    if (p.cold) {
      if (p.bowl) {
        drawIronBrazier(ctx,o.pos.x,o.pos.y,R,null,time,seed%53);
        continue;
      }
      ctx.fillStyle = '#2a2724';
      ctx.beginPath(); ctx.arc(o.pos.x, o.pos.y, R * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a453e';
      ctx.beginPath(); ctx.arc(o.pos.x - R * 0.12, o.pos.y - R * 0.08, R * 0.3, 0, Math.PI * 2); ctx.fill();
      continue;
    }
    // Warm ground halo, pooled at the walls.
    const haloR = R * 2.3;
    const poly = painterLightSight.read(world, o, o.pos.x, o.pos.y, haloR, o.tier ?? 0);
    ctx.save();
    if (poly) ctx.clip(polygonPath(poly));
    const g = ctx.createRadialGradient(o.pos.x, o.pos.y, R * 0.3, o.pos.x, o.pos.y, haloR * flick);
    g.addColorStop(0, withAlpha(F('#ffae52', 0.12), 0.26 * flick));
    g.addColorStop(0.6, withAlpha(F('#ff8838', 0), 0.12 * flick));
    g.addColorStop(1, withAlpha(F('#ff8838', 0), 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(o.pos.x, o.pos.y, haloR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (p.bowl) {
      drawIronBrazier(ctx,o.pos.x,o.pos.y,R,fl ?? '#ff993d',time,seed%53,fuel);
      continue;
    }
    // The fire-ring: tone-jittered stones, each its own shape and set.
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + hash01(i, seed) * 0.5;
      const sr = R * (0.17 + hash01(i, seed + 3) * 0.09);
      const sx = o.pos.x + Math.cos(a) * R * 0.98, sy = o.pos.y + Math.sin(a) * R * 0.98;
      ctx.fillStyle = shade('#6a6058', (hash01(i, seed + 5) - 0.5) * 0.3);
      ctx.beginPath();
      ctx.ellipse(sx, sy, sr * 1.2, sr, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = withAlpha('#241f1a', 0.7);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Char bed + crossed logs, ember cracks glowing along them.
    ctx.fillStyle = '#241d16';
    ctx.beginPath(); ctx.arc(o.pos.x, o.pos.y, R * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI + 0.35 + hash01(i, seed + 9) * 0.3;
      ctx.strokeStyle = '#3a2c1e';
      ctx.lineWidth = Math.max(2.5, R * 0.2);
      ctx.beginPath();
      ctx.moveTo(o.pos.x - Math.cos(a) * R * 0.58, o.pos.y - Math.sin(a) * R * 0.58);
      ctx.lineTo(o.pos.x + Math.cos(a) * R * 0.58, o.pos.y + Math.sin(a) * R * 0.58);
      ctx.stroke();
      ctx.strokeStyle = withAlpha(F('#ff6a2a', -0.08), 0.4 + 0.4 * flick);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(o.pos.x - Math.cos(a) * R * 0.3, o.pos.y - Math.sin(a) * R * 0.3);
      ctx.lineTo(o.pos.x + Math.cos(a) * R * 0.34, o.pos.y + Math.sin(a) * R * 0.34);
      ctx.stroke();
    }
    // The flame: petal licks wheeling round a molten core (top-down).
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + time * (0.8 + (i % 2) * 0.35);
      const lick = 0.55 + 0.45 * Math.sin(time * 9 + i * 2.1);
      const lr = R * (0.26 + 0.28 * lick) * flick;
      const lx = o.pos.x + Math.cos(a) * R * 0.22, ly = o.pos.y + Math.sin(a) * R * 0.22;
      ctx.globalAlpha = 0.5 + 0.3 * lick;
      ctx.fillStyle = i % 2 ? F('#ff8838', 0) : F('#ffb84a', 0.18);
      ctx.beginPath();
      ctx.ellipse(lx, ly, lr, lr * 0.62, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = F('#ffd24a', 0.35);
    ctx.beginPath(); ctx.arc(o.pos.x, o.pos.y, R * 0.3 * flick, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = withAlpha(F('#fff4c8', 0.75), 0.9);
    ctx.beginPath(); ctx.arc(o.pos.x, o.pos.y, R * 0.15 * flick, 0, Math.PI * 2); ctx.fill();
    // Live embers: motes spiral off the fire and die (deterministic phases).
    for (let i = 0; i < 6; i++) {
      const phase = (time * (0.35 + hash01(i, seed + 21) * 0.25) + i / 6) % 1;
      const ea = hash01(i, seed + 17) * Math.PI * 2 + time * 0.4 + phase * 1.8;
      const ed = R * (0.35 + phase * 1.5);
      ctx.globalAlpha = (1 - phase) * (0.55 + 0.35 * flick);
      ctx.fillStyle = phase < 0.4 ? F('#ffc25e', 0.25) : F('#ff7a3a', -0.02);
      ctx.beginPath();
      ctx.arc(o.pos.x + Math.cos(ea) * ed, o.pos.y + Math.sin(ea) * ed,
        1.1 + (1 - phase) * 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
};

/** Trunk shadows for canopy kinds (crowns draw in the canopy pass). */
const groundShadow: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec; scale?: number };
  const { ctx, theme } = env;
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = resolveColor(p.color, theme, '#241c12');
  for (const o of group) {
    ctx.beginPath();
    ctx.arc(o.pos.x, o.pos.y, o.radius * (p.scale ?? 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

/** A REAL TRUNK on the forest floor — bark disc with growth rings and root
 *  flares, sized to the kind's PHYSICAL body (walk-under trees). The crown
 *  rides the canopy pass above; this is what you see standing beneath it. */
const trunk: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec; scale?: number; roots?: number };
  const { ctx, theme } = env;
  const bark = resolveColor(p.color, theme, '#5a4630');
  const scale = p.scale ?? 0.3;
  for (const o of group) {
    const r = o.radius * scale;
    const seed = ((o.pos.x * 11 + o.pos.y * 5) | 0) >>> 0;
    // The crown's soft ground shadow first (the floor still reads occupied).
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#12100a';
    ctx.beginPath();
    ctx.arc(o.pos.x, o.pos.y, o.radius * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Root flares: short buttress nubs around the bole.
    const roots = Math.round(p.roots ?? 4);
    ctx.strokeStyle = shade(bark, -0.22);
    ctx.lineWidth = Math.max(2.5, r * 0.4);
    ctx.lineCap = 'round';
    for (let i = 0; i < roots; i++) {
      const a = (i / roots) * Math.PI * 2 + hash01(i, seed) * 0.9;
      ctx.beginPath();
      ctx.moveTo(o.pos.x + Math.cos(a) * r * 0.6, o.pos.y + Math.sin(a) * r * 0.6);
      ctx.lineTo(o.pos.x + Math.cos(a) * r * 1.5, o.pos.y + Math.sin(a) * r * 1.5);
      ctx.stroke();
    }
    // The bole: bark disc + growth rings + a lit edge.
    ctx.fillStyle = bark;
    ctx.beginPath();
    ctx.arc(o.pos.x, o.pos.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(bark, -0.45), 0.8);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = withAlpha(shade(bark, -0.3), 0.6);
    ctx.lineWidth = 1;
    for (const f of [0.62, 0.34]) {
      ctx.beginPath();
      ctx.arc(o.pos.x, o.pos.y, r * f, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = withAlpha(shade(bark, 0.28), 0.7);
    ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.beginPath();
    ctx.arc(o.pos.x, o.pos.y, r * 0.82, -2.5, -1.1);
    ctx.stroke();
  }
};

export interface VineMatParams {
  /** The tangle bed the weave sits on. */
  mat?: ColorSpec;
  /** Creeper strand stroke (a darker sibling alternates). */
  strand?: ColorSpec;
  /** Leaf fill (the lit tone derives). */
  leaf?: ColorSpec;
  /** Chance-rolled blooms riding the weave — pure data accent. */
  bloom?: { color: ColorSpec; chance?: number };
}

/** A VINE MAT — the jungle wall you fire through: a lobed tangle bed, a
 *  woven ring of creeper strands with tendrils curling out past the rim,
 *  leaf pairs riding the weave. Replaces the last flat gradient-disc look
 *  (a single liquid disc drew the thicket's mat as a geometric circle).
 *  Seeded per disc so no two mats repeat; fully static, so bakeWhole blits
 *  it — tendril reach stays inside the bake frame (≤ 1.6 × radius). */
const vineMat: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as VineMatParams;
  const { ctx, theme } = env;
  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    const mat = resolveColor(p.mat, theme, '#1f3a1c');
    const strand = resolveColor(p.strand, theme, '#3a6428');
    const leaf = resolveColor(p.leaf, theme, '#4a7a30');
    const leafLit = shade(leaf, 0.2);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot !== undefined) ctx.rotate(o.rot);
    // The tangle bed: a lobed dark mass — never a geometric circle.
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = mat;
    ctx.beginPath();
    const lobes = 9;
    for (let k = 0; k <= lobes; k++) {
      const a = (k / lobes) * Math.PI * 2;
      const rr = r * (0.72 + 0.2 * Math.abs(Math.sin(a * 2.7 + seed % 7)) + hash01(k % lobes, seed) * 0.1);
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.quadraticCurveTo(Math.cos(a - 0.35) * rr * 1.14, Math.sin(a - 0.35) * rr * 1.14, x, y);
    }
    ctx.closePath();
    ctx.fill();
    // Shadowed heart — depth under the weave.
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = shade(mat, -0.4);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2); ctx.fill();
    // THE WEAVE: creeper strands looping through the mat, the first two
    // escaping the rim as curling tendrils (the tangle's proof it GROWS).
    ctx.globalAlpha = 1;
    ctx.lineCap = 'round';
    const strands = 5 + (seed % 2);
    for (let i = 0; i < strands; i++) {
      const a0 = (i / strands) * Math.PI * 2 + hash01(i, seed + 3) * 1.2;
      const esc = i < 2;
      const reach = r * (esc ? 1.2 + hash01(i, seed + 5) * 0.25 : 0.8 + hash01(i, seed + 5) * 0.15);
      const cx = Math.cos(a0 + 1.1) * r * (0.65 + hash01(i, seed + 7) * 0.3);
      const cy = Math.sin(a0 + 1.1) * r * (0.65 + hash01(i, seed + 9) * 0.3);
      ctx.strokeStyle = i % 2 ? strand : shade(strand, -0.18);
      ctx.lineWidth = Math.max(1.4, r * 0.07);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a0 + 2.4) * r * 0.4, Math.sin(a0 + 2.4) * r * 0.4);
      ctx.quadraticCurveTo(cx, cy, Math.cos(a0) * reach, Math.sin(a0) * reach);
      ctx.stroke();
      if (esc) {
        // The tendril CURL: a hook spiraling off the strand's end.
        ctx.lineWidth = Math.max(1, r * 0.045);
        ctx.beginPath();
        ctx.arc(Math.cos(a0) * reach + Math.cos(a0 + 1.2) * r * 0.09,
          Math.sin(a0) * reach + Math.sin(a0 + 1.2) * r * 0.09,
          r * 0.09, a0 - 2.6, a0 + 1.8);
        ctx.stroke();
      }
    }
    // Leaf pairs riding the weave (+ chance-rolled blooms).
    const leaves = 9 + (seed % 4);
    for (let i = 0; i < leaves; i++) {
      const a = hash01(i, seed + 17) * Math.PI * 2;
      const dd = r * (0.3 + hash01(i, seed + 19) * 0.62);
      const lx = Math.cos(a) * dd, ly = Math.sin(a) * dd;
      const rot = hash01(i, seed + 23) * Math.PI * 2;
      const lr = r * (0.1 + hash01(i, seed + 29) * 0.06);
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = i % 3 ? leaf : leafLit;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(lx + Math.cos(rot + s * 0.9) * lr, ly + Math.sin(rot + s * 0.9) * lr,
          lr, lr * 0.45, rot + s * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      if (p.bloom && hash01(i, seed + 31) < (p.bloom.chance ?? 0.12)) {
        ctx.fillStyle = resolveColor(p.bloom.color, theme);
        ctx.beginPath();
        ctx.arc(lx, ly, Math.max(1.2, lr * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

export interface BrushParams {
  color?: ColorSpec;
  /** DISCRETE LEAF OVERLAY: pointed ovals with midribs scattered over the
   *  lobes — the high-frequency texture tree crowns deliberately LACK, so a
   *  bush clumped against a canopy still reads as a bush. Count multiplier
   *  (default 1; 0 disables). */
  leaves?: number;
  /** Woody sprigs poking through the silhouette (default on). */
  sprigs?: boolean;
  /** Berry clusters: chance-rolled per bush (chance defaults to 0.55). */
  berries?: { color: ColorSpec; chance?: number };
}

/** A TRUE BUSH — overlapping scallop-edged leaf lobes with vein strokes,
 *  sun-side highlights and a shadowed heart you can vanish into, finished
 *  with DISCRETE LEAVES, poking sprigs and (sometimes) berries. Reads LEAFY
 *  and LOW at a glance: never a bog, never a slime — and never a canopy. */
const brush: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as BrushParams;
  const { ctx, theme } = env;
  for (const b of group) {
    const base = resolveColor(p.color, theme, '#2c4424');
    const lobeDark = shade(base, -0.22);
    const lobeLight = shade(base, 0.16);
    const seed = ((b.pos.x * 13 + b.pos.y * 7) | 0) >>> 0;
    ctx.save();
    ctx.translate(b.pos.x, b.pos.y);
    if (b.rot !== undefined) ctx.rotate(b.rot);
    // The shadowed heart first — depth you could hide in.
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = shade(base, -0.45);
    ctx.beginPath();
    ctx.arc(0, 0, b.radius * 0.82, 0, Math.PI * 2);
    ctx.fill();
    // Leaf lobes: a ring of scallop-edged clumps + a crown clump, each with
    // veins and a lit rim on the sun side.
    const lobes = 5 + (seed % 2);
    const drawLobe = (lx: number, ly: number, lr: number, i: number): void => {
      const tone = i % 2 ? base : lobeDark;
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = tone;
      ctx.beginPath();
      // Scalloped silhouette: 7 bumps around the lobe.
      for (let k = 0; k <= 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const rr = lr * (0.82 + 0.18 * Math.abs(Math.sin(a * 3.5 + i)));
        const x = lx + Math.cos(a) * rr, y = ly + Math.sin(a) * rr;
        if (k === 0) ctx.moveTo(x, y); else ctx.quadraticCurveTo(
          lx + Math.cos(a - 0.45) * rr * 1.12, ly + Math.sin(a - 0.45) * rr * 1.12, x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = withAlpha(shade(base, -0.5), 0.5);
      ctx.lineWidth = 1;
      ctx.stroke();
      // Center vein + two side veins.
      ctx.strokeStyle = withAlpha(lobeLight, 0.6);
      ctx.lineWidth = Math.max(1, lr * 0.08);
      ctx.beginPath();
      ctx.moveTo(lx - lr * 0.5, ly + lr * 0.3);
      ctx.quadraticCurveTo(lx, ly - lr * 0.1, lx + lr * 0.55, ly - lr * 0.4);
      ctx.stroke();
      // Sun-side lit rim.
      ctx.strokeStyle = withAlpha(lobeLight, 0.5);
      ctx.lineWidth = Math.max(1.2, lr * 0.12);
      ctx.beginPath();
      ctx.arc(lx, ly, lr * 0.72, -2.6, -1.1);
      ctx.stroke();
    };
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2 + (seed % 7) * 0.3;
      const d = b.radius * 0.52;
      drawLobe(Math.cos(a) * d, Math.sin(a) * d, b.radius * (0.42 + hash01(i, seed) * 0.12), i);
    }
    drawLobe(-b.radius * 0.08, -b.radius * 0.08, b.radius * 0.5, 1);
    // WOODY SPRIGS: thin twigs breaking the silhouette — proof of a shrub's
    // branching body under the leaves (crowns float; bushes GROW).
    if (p.sprigs !== false) {
      ctx.strokeStyle = withAlpha('#4a3a24', 0.75);
      ctx.lineCap = 'round';
      const sprigs = 3 + (seed % 3);
      for (let i = 0; i < sprigs; i++) {
        const a = (i / sprigs) * Math.PI * 2 + hash01(i, seed + 31) * 1.2;
        const r0 = b.radius * 0.45, r1 = b.radius * (0.98 + hash01(i, seed + 37) * 0.18);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        const ex = Math.cos(a) * r1, ey = Math.sin(a) * r1;
        ctx.quadraticCurveTo(Math.cos(a + 0.12) * r1 * 0.7, Math.sin(a + 0.12) * r1 * 0.7, ex, ey);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex + Math.cos(a + 0.9) * b.radius * 0.12, ey + Math.sin(a + 0.9) * b.radius * 0.12);
        ctx.stroke();
      }
    }
    // THE LEAF OVERLAY: discrete pointed ovals with midribs, angled outward —
    // the detail frequency that separates a shrub from a distant crown.
    const leafMul = p.leaves ?? 1;
    if (leafMul > 0) {
      const n = Math.round((7 + (seed % 5)) * leafMul * Math.min(1.6, b.radius / 22));
      for (let i = 0; i < n; i++) {
        const a = hash01(i, seed + 41) * Math.PI * 2;
        const d = b.radius * (0.3 + Math.sqrt(hash01(i, seed + 43)) * 0.62);
        const lx = Math.cos(a) * d, ly = Math.sin(a) * d;
        const la = a + (hash01(i, seed + 47) - 0.5) * 0.9; // points outward-ish
        const len = b.radius * (0.24 + hash01(i, seed + 53) * 0.14);
        const wid = len * 0.42;
        const tone = i % 3 === 0 ? lobeLight : i % 3 === 1 ? base : shade(base, -0.1);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(la);
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = tone;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(len * 0.5, -wid, len, 0);
        ctx.quadraticCurveTo(len * 0.5, wid, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = withAlpha(shade(tone, 0.3), 0.7);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(len * 0.08, 0);
        ctx.lineTo(len * 0.9, 0);
        ctx.stroke();
        ctx.restore();
      }
    }
    // BERRIES: bright clustered dots with a glint — the forager's tell.
    if (p.berries && hash01(seed, 61) < (p.berries.chance ?? 0.55)) {
      const bc = resolveColor(p.berries.color, theme, '#c8425a');
      const clusters = 2 + (seed % 2);
      for (let c = 0; c < clusters; c++) {
        const a = hash01(c, seed + 67) * Math.PI * 2;
        const d = b.radius * (0.34 + hash01(c, seed + 71) * 0.34);
        const cx = Math.cos(a) * d, cy = Math.sin(a) * d;
        const dots = 3 + ((seed + c) % 3);
        for (let k = 0; k < dots; k++) {
          const ka = hash01(k, seed + c * 7 + 73) * Math.PI * 2;
          const kd = hash01(k, seed + c * 7 + 79) * b.radius * 0.12;
          const bx = cx + Math.cos(ka) * kd, by = cy + Math.sin(ka) * kd;
          const br = 1.3 + hash01(k, seed + c + 83) * 0.9;
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = k % 3 ? bc : shade(bc, -0.18);
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.8;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(bx - br * 0.3, by - br * 0.3, br * 0.28, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

/** A FERN CLUMP — arching fronds of paired leaflets shrinking to the tip,
 *  swaying on a slow breath. The understory's OWN silhouette: feathery where
 *  bushes are lobed and grass is bladed — three floras, three reads. */
const fern: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec };
  const { ctx, theme, time } = env;
  const base = resolveColor(p.color, theme, theme.tree ?? '#2c4424');
  ctx.lineCap = 'round';
  for (const o of group) {
    const seed = ((o.pos.x * 19 + o.pos.y * 7) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot !== undefined) ctx.rotate(o.rot);
    // A dark rooting heart so the clump sits in the ground.
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = shade(base, -0.45);
    ctx.beginPath();
    ctx.arc(0, 0, o.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
    const fronds = 5 + (seed % 3);
    for (let i = 0; i < fronds; i++) {
      const a = (i / fronds) * Math.PI * 2 + hash01(i, seed) * 0.7;
      const len = o.radius * (0.72 + hash01(i, seed + 5) * 0.36);
      const sway = Math.sin(time * 1.3 + o.pos.x * 0.03 + i * 1.9) * 0.1;
      const tone = i % 2 ? base : shade(base, 0.14);
      // The rachis: a curved spine bowing outward.
      const steps = 6;
      let px = 0, py = 0;
      const pts: { x: number; y: number; t: number }[] = [{ x: 0, y: 0, t: 0 }];
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const ang = a + sway + t * 0.5 * (hash01(i, seed + 9) - 0.5);
        px = Math.cos(ang) * len * t;
        py = Math.sin(ang) * len * t;
        pts.push({ x: px, y: py, t });
      }
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = shade(tone, -0.2);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      pts.forEach((q, qi) => { if (qi === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); });
      ctx.stroke();
      // Paired leaflets, longest mid-frond, vanishing at the tip.
      ctx.strokeStyle = tone;
      for (let s = 1; s < steps; s++) {
        const q = pts[s], q2 = pts[s + 1];
        const da = Math.atan2(q2.y - q.y, q2.x - q.x);
        const ll = len * 0.16 * Math.sin(Math.PI * Math.min(1, q.t + 0.15)) * (1 - q.t * 0.4);
        ctx.lineWidth = 1.1;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(q.x, q.y);
          ctx.lineTo(q.x + Math.cos(da + side * 1.15) * ll, q.y + Math.sin(da + side * 1.15) * ll);
          ctx.stroke();
        }
      }
      // An unfurling fiddlehead on the youngest frond.
      if (i === fronds - 1) {
        ctx.strokeStyle = shade(tone, 0.24);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.6, len * 0.07), 0, Math.PI * 1.5);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

/** THE BUTTRESS ROOT — a great tree's anchor fins heaved out of the loam:
 *  4-6 tapered woody blades radiating from a low heart, each a curved wedge
 *  with a sun-keyed ridge highlight, bark seams along the flanks, and moss
 *  eating the shade side. The jungle's low solid (blocks feet, not arrows) —
 *  and any future mangrove/swamp giant says different params. */
const buttressRoot: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { bark?: ColorSpec; moss?: ColorSpec };
  const { ctx, theme } = env;
  const bark = resolveColor(p.bark, theme, '#4a3a24');
  const moss = resolveColor(p.moss, theme, theme.tree ?? '#2c4424');
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 29) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? hash01(seed, 1) * Math.PI * 2);
    // The heart: a low rounded stump-knee the fins grow from.
    ctx.fillStyle = shade(bark, -0.3);
    ctx.beginPath();
    ctx.arc(0, 0, o.radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    const fins = 4 + (seed % 3);
    for (let i = 0; i < fins; i++) {
      const a = (i / fins) * Math.PI * 2 + hash01(i, seed + 3) * 0.5;
      const len = o.radius * (0.8 + hash01(i, seed + 7) * 0.35);
      const half = 0.34 + hash01(i, seed + 11) * 0.12; // fin's angular half-width at the heart
      const bow = (hash01(i, seed + 13) - 0.5) * 0.5;  // each blade leans its own way
      const tipA = a + bow * 0.4;
      const tip = { x: Math.cos(tipA) * len, y: Math.sin(tipA) * len };
      const bl = { x: Math.cos(a - half) * o.radius * 0.3, y: Math.sin(a - half) * o.radius * 0.3 };
      const br = { x: Math.cos(a + half) * o.radius * 0.3, y: Math.sin(a + half) * o.radius * 0.3 };
      // Sun-keyed faces: the fin's two flanks read as lit + shaded wood.
      const litSide = Math.cos(a - Math.PI * 0.75) > 0 ? 0.16 : -0.1;
      ctx.fillStyle = shade(bark, litSide);
      ctx.beginPath();
      ctx.moveTo(bl.x, bl.y);
      ctx.quadraticCurveTo((bl.x + tip.x) * 0.5 + Math.cos(a + Math.PI / 2) * bow * len * 0.5,
        (bl.y + tip.y) * 0.5 + Math.sin(a + Math.PI / 2) * bow * len * 0.5, tip.x, tip.y);
      ctx.quadraticCurveTo((br.x + tip.x) * 0.55, (br.y + tip.y) * 0.55, br.x, br.y);
      ctx.closePath();
      ctx.fill();
      // The ridge line: a bright spine along the blade's crest.
      ctx.strokeStyle = shade(bark, 0.28);
      ctx.lineWidth = 1.1;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo((bl.x + br.x) * 0.5, (bl.y + br.y) * 0.5);
      ctx.lineTo(tip.x * 0.94, tip.y * 0.94);
      ctx.stroke();
      ctx.globalAlpha = 1;
      // Moss creeps up the shade flank of the older fins.
      if (hash01(i, seed + 17) < 0.55) {
        ctx.fillStyle = moss;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(tip.x * 0.42 + Math.cos(a + Math.PI / 2) * 2, tip.y * 0.42 + Math.sin(a + Math.PI / 2) * 2,
          Math.max(1.6, o.radius * 0.12 * hash01(i, seed + 19) + 1.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }
};

/** WALL FRONDS — the verdure wall's overhang: a fan of broad leaf blades
 *  arching OUT of the wall face into the lane (rot = the outward normal),
 *  a dark base clump where they root against the mass. The fringe that
 *  turns a carved corridor edge into a treeline — placed by the thicket
 *  recipes along lane-facing wall cells; any carved biome can wear it in
 *  its own tones. Time-free (bakeWhole 'static'). */
const wallFronds: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec; deep?: ColorSpec };
  const { ctx, theme } = env;
  const base = resolveColor(p.color, theme, theme.tree ?? '#2c4424');
  const deep = resolveColor(p.deep, theme, shade(base, -0.35));
  ctx.lineCap = 'round';
  for (const o of group) {
    const seed = ((o.pos.x * 17 + o.pos.y * 9) | 0) >>> 0;
    const out = o.rot ?? 0; // the outward normal: fronds reach INTO the lane
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(out);
    // The root clump: dark mass hugging the wall side (-x).
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = deep;
    ctx.beginPath();
    ctx.ellipse(-o.radius * 0.35, 0, o.radius * 0.55, o.radius * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Broad blades fanning outward, each a tapered bowed stroke + midrib.
    const blades = 3 + (seed % 3);
    for (let i = 0; i < blades; i++) {
      const t = blades === 1 ? 0.5 : i / (blades - 1);
      const a = (t - 0.5) * 1.5 + (hash01(i, seed + 3) - 0.5) * 0.24;
      const len = o.radius * (1.0 + hash01(i, seed + 7) * 0.55);
      const tone = i % 2 ? base : shade(base, 0.14);
      const tipX = Math.cos(a) * len, tipY = Math.sin(a) * len;
      const bowX = Math.cos(a + 0.35) * len * 0.5, bowY = Math.sin(a + 0.35) * len * 0.5;
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = tone;
      ctx.lineWidth = Math.max(2.2, o.radius * 0.3 * (1 - t * 0.25));
      ctx.beginPath();
      ctx.moveTo(-o.radius * 0.2, 0);
      ctx.quadraticCurveTo(bowX, bowY, tipX, tipY);
      ctx.stroke();
      // The midrib: a darker vein down the blade.
      ctx.strokeStyle = shade(tone, -0.3);
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(-o.radius * 0.1, 0);
      ctx.quadraticCurveTo(bowX, bowY, tipX * 0.96, tipY * 0.96);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

/** THE VINE COIL — one segment of a larger organism: a woven bundle of
 *  strands drawn ELONGATED along the doodad's rot (length ≈ 2.3r), so a
 *  chain of coils laid by the vine_mass formation reads as ONE continuous
 *  body. Each coil is individually cuttable (the brittle rule) — the mass
 *  yields a path where it's cut and keeps its form everywhere else. Pale
 *  leaf-tips ride the cut contract: it yields, so it wears the bright. */
const vineCoil: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as {
    vine?: ColorSpec; deep?: ColorSpec; leaf?: ColorSpec; tip?: ColorSpec;
  };
  const { ctx, theme } = env;
  const vine = resolveColor(p.vine, theme, '#3f6a2c');
  const deep = resolveColor(p.deep, theme, shade(vine, -0.32));
  const leaf = resolveColor(p.leaf, theme, shade(vine, 0.22));
  const tip = resolveColor(p.tip, theme, shade(vine, 0.5));
  ctx.lineCap = 'round';
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    const half = o.radius * 1.15; // half-LENGTH along the chain
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0); // +x runs along the mass
    // Underside shadow so the bundle sits ON the ground.
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.ellipse(0, o.radius * 0.28, half * 0.95, o.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Three woven strands, phase-shifted sines braided down the length.
    const strands = 3;
    for (let s = 0; s < strands; s++) {
      const phase = (s / strands) * Math.PI * 2 + hash01(s, seed) * 0.6;
      const amp = o.radius * (0.3 + s * 0.08);
      const tone = s === 0 ? deep : s === 1 ? vine : shade(vine, 0.12);
      ctx.strokeStyle = tone;
      ctx.lineWidth = Math.max(3, o.radius * (0.42 - s * 0.06));
      ctx.beginPath();
      const steps = 8;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const x = -half + t * half * 2;
        const y = Math.sin(t * Math.PI * 2.2 + phase) * amp;
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // The knuckle: a pale joint ring mid-segment (the coil's own anatomy —
    // and the natural place a blade reads "here").
    ctx.strokeStyle = shade(vine, 0.34);
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 0, o.radius * 0.34, o.radius * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Leaf bursts at both ends + pale tips (the cut-contract palette).
    for (const end of [-1, 1]) {
      const ex = end * half * 0.92;
      const n = 2 + ((seed >> (end + 2)) % 2);
      for (let i = 0; i < n; i++) {
        const a = (hash01(i, seed + end * 5 + 9) - 0.5) * 1.6 + (end < 0 ? Math.PI : 0);
        const lx = ex + Math.cos(a) * o.radius * 0.5;
        const ly = Math.sin(a) * o.radius * 0.5;
        ctx.fillStyle = i === 0 ? tip : leaf;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.ellipse(lx, ly, o.radius * 0.3, o.radius * 0.15, a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

// --- THE FUNGAL KIT -----------------------------------------------------------
// Mycelia's identity vocabulary: the floor is a NETWORK (hyphae with nutrient
// pulses traveling the strands), the walls grow SHELVES, and the fairy rings
// crowd with speckled TOADSTOOLS. Every color is a param — any biome can grow
// its own fungus by saying different words.

/** THE HYPHAL NETWORK — the mycelial mat as living tissue: a translucent loam
 *  wash, branching luminous filaments crawling out of each disc's heart, and
 *  bright PULSES traveling the strands — nutrients on the move. The fungal
 *  floor becomes a circuit you can read. */
const hyphae: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { base?: ColorSpec; strand?: ColorSpec; pulse?: ColorSpec };
  const { ctx, theme, time } = env;
  const baseCol = resolveColor(p.base, theme, '#6fae4a');
  const strandCol = resolveColor(p.strand, theme, '#9fd47a');
  const pulseCol = resolveColor(p.pulse, theme, '#d8ffb0');
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = shade(baseCol, -0.4);
  blobPath(ctx, group, 3);
  ctx.fill();
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = baseCol;
  blobPath(ctx, group, -4);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineCap = 'round';
  for (const d of group) {
    const seed = ((d.pos.x * 23 + d.pos.y * 9) | 0) >>> 0;
    const strands = Math.min(12, Math.max(4, Math.round(d.radius / 9)));
    for (let i = 0; i < strands; i++) {
      const a0 = (i / strands) * Math.PI * 2 + hash01(i, seed) * 0.8;
      const pts: { x: number; y: number }[] = [{
        x: d.pos.x + Math.cos(a0) * d.radius * 0.1,
        y: d.pos.y + Math.sin(a0) * d.radius * 0.1,
      }];
      let ang = a0;
      for (let s = 0; s < 3; s++) {
        ang += (hash01(i * 5 + s, seed + 7) - 0.5) * 0.9;
        pts.push({
          x: pts[s].x + Math.cos(ang) * d.radius * 0.27,
          y: pts[s].y + Math.sin(ang) * d.radius * 0.27,
        });
      }
      ctx.globalAlpha = 0.42;
      ctx.strokeStyle = strandCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      pts.forEach((q, qi) => { if (qi === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); });
      ctx.stroke();
      // One fork off the elbow, thinner.
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[2].x + Math.cos(ang + 1) * d.radius * 0.18,
        pts[2].y + Math.sin(ang + 1) * d.radius * 0.18);
      ctx.stroke();
      // THE PULSE: a bright nutrient packet sliding root-to-tip on its own clock.
      const cyc = (time * (0.22 + hash01(i, seed + 11) * 0.18) + hash01(i, seed + 13)) % 1;
      const fs = cyc * (pts.length - 1);
      const si = Math.min(pts.length - 2, Math.floor(fs));
      const ft = fs - si;
      const px = pts[si].x + (pts[si + 1].x - pts[si].x) * ft;
      const py = pts[si].y + (pts[si + 1].y - pts[si].y) * ft;
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = pulseCol;
      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(px, py, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
};

/** BRACKET SHELVES — half-disc fungal steps fanned off a woody heart, each
 *  growth-ringed like the tree it ate, rim-lit by a faint breathing glow. */
const shelfFungus: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { wood?: ColorSpec; shelf?: ColorSpec; ring?: ColorSpec; glow?: ColorSpec };
  const { ctx, theme, time } = env;
  const wood = resolveColor(p.wood, theme, '#4a3626');
  const shelf = resolveColor(p.shelf, theme, '#c8a05a');
  const ring = resolveColor(p.ring, theme, '#8a6a3a');
  const glow = resolveColor(p.glow, theme, '#e8c87f');
  for (const o of group) {
    const seed = ((o.pos.x * 17 + o.pos.y * 5) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot !== undefined) ctx.rotate(o.rot);
    // The woody heart the shelves stepped out of.
    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.arc(0, 0, o.radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(wood, -0.4), 0.8);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    const shelves = 3 + (seed % 3);
    const breathe = 0.5 + 0.5 * Math.sin(time * 1.4 + o.pos.x * 0.05);
    for (let i = 0; i < shelves; i++) {
      const a = (i / shelves) * Math.PI * 2 + hash01(i, seed) * 0.6;
      const sr = o.radius * (0.42 + hash01(i, seed + 5) * 0.24);
      const sx = Math.cos(a) * o.radius * 0.32, sy = Math.sin(a) * o.radius * 0.32;
      // The bracket: a D-shaped half-disc opening outward.
      ctx.fillStyle = shade(shelf, (hash01(i, seed + 9) - 0.5) * 0.2);
      ctx.beginPath();
      ctx.ellipse(sx, sy, sr, sr * 0.66, a, -Math.PI / 2, Math.PI / 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = withAlpha(shade(shelf, -0.45), 0.8);
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // Growth bands following the rim.
      ctx.strokeStyle = withAlpha(ring, 0.7);
      ctx.lineWidth = 1;
      for (const f of [0.72, 0.45]) {
        ctx.beginPath();
        ctx.ellipse(sx, sy, sr * f, sr * f * 0.66, a, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
      // The lip's living glow.
      ctx.globalAlpha = 0.25 + 0.3 * breathe;
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(sx, sy, sr * 0.94, sr * 0.62, a, -Math.PI / 2.4, Math.PI / 2.4);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
};

/** A TOADSTOOL CLUMP — little speckled caps huddling two-to-four: the fairy
 *  ring's citizens. Cap tone jitters per cap; specks ring the crown. */
/** A CROOK-HUNG BELL — the widdershin court's chapel furniture: a leaning
 *  post, a curled crook, the bell under it, mouth down. The chime is for
 *  the inner ear (the confusion kin and the maddercap do the actual
 *  arguing); this is the landmark that says WHOSE wood you are in.
 *  params: wood, metal. */
const hungBell: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { wood?: ColorSpec; metal?: ColorSpec };
  const { ctx, theme } = env;
  const wood = resolveColor(p.wood, theme, '#4c3e2c');
  const metal = resolveColor(p.metal, theme, '#7a8a86');
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    const R = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate((hash01(1, seed) - 0.5) * 0.24);
    // The post, up from the ground anchor, curling into the crook.
    ctx.strokeStyle = propSurface(ctx, wood, 'wood', R * 1.8);
    ctx.lineWidth = Math.max(2, R * 0.18);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, R * 0.2);
    ctx.lineTo(0, -R * 1.5);
    ctx.quadraticCurveTo(R * 0.05, -R * 1.95, R * 0.55, -R * 1.85);
    ctx.stroke();
    // The bell at the crook's tip.
    const bx = R * 0.55, by = -R * 1.55;
    ctx.fillStyle = propSurface(ctx, metal, 'metal', R);
    ctx.beginPath();
    ctx.moveTo(bx - R * 0.16, by - R * 0.16);
    ctx.quadraticCurveTo(bx - R * 0.24, by + R * 0.18, bx - R * 0.34, by + R * 0.28);
    ctx.lineTo(bx + R * 0.34, by + R * 0.28);
    ctx.quadraticCurveTo(bx + R * 0.24, by + R * 0.18, bx + R * 0.16, by - R * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(metal, -0.5), 0.9);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = withAlpha(shade(metal, 0.35), 0.7);
    ctx.beginPath();
    ctx.moveTo(bx - R * 0.26, by + R * 0.22);
    ctx.lineTo(bx + R * 0.26, by + R * 0.22);
    ctx.stroke();
    ctx.fillStyle = shade(metal, -0.4);
    ctx.beginPath(); ctx.ellipse(bx, by + R * 0.27, R * 0.30, R * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    // The clapper peeking under the mouth.
    ctx.fillStyle = shade(metal, -0.55);
    ctx.beginPath();
    ctx.arc(bx, by + R * 0.34, R * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};

/** A SPIRAL-CARVED STANDING STONE — the country's oldest warning about
 *  directions: a tapered, leaning monolith wearing one deep widdershins
 *  groove (wound counterclockwise, like everything else in that court).
 *  params: stone, carve. */
const spiralStone: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { stone?: ColorSpec; carve?: ColorSpec };
  const { ctx, theme } = env;
  const stone = resolveColor(p.stone, theme, '#6a6e6a');
  const carve = resolveColor(p.carve, theme, '#3c443f');
  for (const o of group) {
    const seed = ((o.pos.x * 11 + o.pos.y * 5) | 0) >>> 0;
    const R = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate((hash01(2, seed) - 0.5) * 0.2);
    // The monolith: a tapered slab, lit side toward the sun.
    const L = VIS_CFG.lightAngle;
    const g = ctx.createLinearGradient(Math.cos(L) * R, Math.sin(L) * R, -Math.cos(L) * R, -Math.sin(L) * R);
    g.addColorStop(0, shade(stone, 0.18));
    g.addColorStop(1, shade(stone, -0.22));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-R * 0.5, R * 0.3);
    ctx.lineTo(-R * 0.34, -R * 1.4);
    ctx.quadraticCurveTo(0, -R * 1.72, R * 0.3, -R * 1.34);
    ctx.lineTo(R * 0.52, R * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(stone, -0.5), 0.85);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // The carve: a widdershins spiral incised at the heart.
    ctx.strokeStyle = carve;
    ctx.lineWidth = Math.max(1.2, R * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    const cy0 = -R * 0.6, S = R * 0.34, end = 2.6 * Math.PI * 2;
    for (let a = 0; a <= end; a += 0.3) {
      const rr = S * (a / end);
      const x = Math.cos(-a) * rr, y = cy0 + Math.sin(-a) * rr * 0.8;
      if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
};

const toadstools: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { cap?: ColorSpec; speck?: ColorSpec };
  const { ctx, theme, world } = env;
  const cap = resolveColor(p.cap, theme, '#b8434e');
  const speck = resolveColor(p.speck, theme, '#f0e6d8');
  const canBake = !!world && typeof document !== 'undefined' && VIS_CFG.ground.bakeDoodads;
  for (let gi = 0; gi < group.length; gi++) {
    const o = group[gi];
    const seed = ((o.pos.x * 7 + o.pos.y * 19) | 0) >>> 0;
    if (canBake && o.kind !== '__bake') {
      const rq = Math.max(4, Math.round(o.radius / 4) * 4);
      const variant = seed & 7;
      const key = `toadstools|${cap}|${speck}|${rq}|${variant}`;
      const half = Math.ceil(rq * 1.25) + 4;
      const spr = baked(key, half * 2, half * 2, (bctx) => {
        const vSeed = (variant * 2654435761) >>> 0;
        const n = 2 + (variant % 3);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + hash01(i, vSeed) * 1.1;
          const d = i === 0 ? 0 : rq * (0.4 + hash01(i, vSeed + 3) * 0.3);
          const cr = rq * (0.3 + hash01(i, vSeed + 7) * 0.16);
          const cx = Math.cos(a) * d, cy = Math.sin(a) * d;
          const tone = shade(cap, (hash01(i, vSeed + 9) - 0.4) * 0.24);
          const L = VIS_CFG.lightAngle;
          const px = cx + Math.cos(L) * cr * 0.24, py = cy + Math.sin(L) * cr * 0.24;
          const dg = bctx.createRadialGradient(px, py, 0, cx, cy, cr);
          dg.addColorStop(0, shade(tone, 0.28));
          dg.addColorStop(0.6, tone);
          dg.addColorStop(1, shade(tone, -0.3));
          bctx.fillStyle = dg;
          bctx.beginPath();
          bctx.arc(cx, cy, cr, 0, Math.PI * 2);
          bctx.fill();
          bctx.strokeStyle = withAlpha(shade(cap, -0.5), 0.75);
          bctx.lineWidth = 1;
          bctx.stroke();
          bctx.fillStyle = speck;
          bctx.globalAlpha = 0.85;
          const specks = 3 + ((variant + i) % 3);
          for (let k = 0; k < specks; k++) {
            const ka = hash01(k, vSeed + i * 11) * Math.PI * 2;
            const kd = Math.sqrt(hash01(k, vSeed + i * 13)) * cr * 0.7;
            bctx.beginPath();
            bctx.arc(cx + Math.cos(ka) * kd, cy + Math.sin(ka) * kd, 0.5 + cr * 0.09, 0, Math.PI * 2);
            bctx.fill();
          }
          bctx.globalAlpha = 1;
        }
      });
      const scale = o.radius / rq;
      const drawHalf = half * scale;
      ctx.drawImage(spr, o.pos.x - drawHalf, o.pos.y - drawHalf, drawHalf * 2, drawHalf * 2);
      continue;
    }
    const prevAlpha = ctx.globalAlpha;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    const n = 2 + (seed % 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash01(i, seed) * 1.1;
      const d = i === 0 ? 0 : o.radius * (0.4 + hash01(i, seed + 3) * 0.3);
      const cr = o.radius * (0.3 + hash01(i, seed + 7) * 0.16);
      const cx = Math.cos(a) * d, cy = Math.sin(a) * d;
      const tone = shade(cap, (hash01(i, seed + 9) - 0.4) * 0.24);
      const L = VIS_CFG.lightAngle;
      const px = cx + Math.cos(L) * cr * 0.24, py = cy + Math.sin(L) * cr * 0.24;
      const dg = ctx.createRadialGradient(px, py, 0, cx, cy, cr);
      dg.addColorStop(0, shade(tone, 0.28));
      dg.addColorStop(0.6, tone);
      dg.addColorStop(1, shade(tone, -0.3));
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = withAlpha(shade(cap, -0.5), 0.75);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = speck;
      ctx.globalAlpha = prevAlpha * 0.85;
      const specks = 3 + ((seed + i) % 3);
      for (let k = 0; k < specks; k++) {
        const ka = hash01(k, seed + i * 11) * Math.PI * 2;
        const kd = Math.sqrt(hash01(k, seed + i * 13)) * cr * 0.7;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ka) * kd, cy + Math.sin(ka) * kd, 0.5 + cr * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = prevAlpha;
    }
    ctx.restore();
  }
};

// --- THE FLESH KIT ------------------------------------------------------------
// The warren is ONE CREATURE, and everything here says so: membranes breathe
// and veins pulse to the SAME shared heartbeat, eye stalks track the hero,
// rib arches remember a tenant, tooth rows remember a mouth. All palette on
// params — any organic horror biome can borrow the vocabulary.

/** The warren's shared pulse: a lub-dub heartbeat on one clock — two beats
 *  per cycle, the second softer. Everything living here throbs to the SAME
 *  heart, which is the unsettling part. (Exported: the creep layer breathes
 *  on this clock too — one organism, one pulse.) */
export function heartbeat(t: number, rate = 0.85): number {
  const c = (t * rate) % 1;
  const beat = (at: number, w: number, amp: number): number => {
    const d = (c - at) / w;
    return amp * Math.exp(-d * d * 4);
  };
  return Math.min(1, beat(0.12, 0.09, 1) + beat(0.34, 0.11, 0.55));
}

/** LIVING MEMBRANE — a stretched skin sheet breathing to the shared
 *  heartbeat: striations radiating from a puckered sphincter heart, a welt
 *  rim, one wet sheen. Ground you'd rather not stand on. */
const membrane: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { skin?: ColorSpec; rim?: ColorSpec; stria?: ColorSpec };
  const { ctx, theme, time } = env;
  const skin = resolveColor(p.skin, theme, '#7a2a38');
  const rim = resolveColor(p.rim, theme, '#8a3848');
  const stria = resolveColor(p.stria, theme, '#4a0f1c');
  const hb = heartbeat(time);
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = rim;
  blobPath(ctx, group, 3);
  ctx.fill();
  ctx.globalAlpha = 0.3 + 0.12 * hb; // the sheet TIGHTENS on the beat
  ctx.fillStyle = skin;
  blobPath(ctx, group, -3);
  ctx.fill();
  ctx.globalAlpha = 1;
  for (const d of group) {
    const seed = ((d.pos.x * 27 + d.pos.y * 13) | 0) >>> 0;
    // Striations: stretched tissue fanning out of the pucker.
    ctx.strokeStyle = withAlpha(stria, 0.35);
    ctx.lineWidth = 1.2;
    const rays = Math.max(7, Math.round(d.radius / 7));
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + hash01(i, seed) * 0.4;
      const r0 = d.radius * 0.16, r1 = d.radius * (0.68 + hash01(i, seed + 5) * 0.2);
      ctx.beginPath();
      ctx.moveTo(d.pos.x + Math.cos(a) * r0, d.pos.y + Math.sin(a) * r0);
      ctx.quadraticCurveTo(
        d.pos.x + Math.cos(a + 0.14) * r1 * 0.6, d.pos.y + Math.sin(a + 0.14) * r1 * 0.6,
        d.pos.x + Math.cos(a) * r1, d.pos.y + Math.sin(a) * r1);
      ctx.stroke();
    }
    // The pucker: concentric wrinkle rings closing on a dark heart.
    ctx.strokeStyle = withAlpha(stria, 0.55);
    for (const f of [0.16, 0.11, 0.06]) {
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(d.pos.x, d.pos.y, d.radius * f * (1 + hb * 0.12), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = withAlpha('#2a060c', 0.8);
    ctx.beginPath();
    ctx.arc(d.pos.x, d.pos.y, d.radius * 0.035 + 1, 0, Math.PI * 2);
    ctx.fill();
    // One wet sheen arc.
    ctx.globalAlpha = 0.14 + 0.1 * hb;
    ctx.strokeStyle = '#f0c8cc';
    ctx.lineWidth = Math.max(1.4, d.radius * 0.05);
    ctx.beginPath();
    ctx.arc(d.pos.x, d.pos.y, d.radius * 0.5, VIS_CFG.lightAngle - 0.7, VIS_CFG.lightAngle + 0.5);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
};

/** VEIN CLUSTERS — vessels branching off a heart-node, the PULSE riding them
 *  outward on the same lub-dub the membranes breathe to. The floor has a
 *  circulatory system, and you can watch it work. */
const veins: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { vessel?: ColorSpec; pulse?: ColorSpec; node?: ColorSpec };
  const { ctx, theme, time } = env;
  const vessel = resolveColor(p.vessel, theme, '#5a1522');
  const pulseCol = resolveColor(p.pulse, theme, '#ff7a86');
  const nodeCol = resolveColor(p.node, theme, '#6a1a28');
  const hb = heartbeat(time);
  const cyc = (time * 0.85) % 1; // the front's travel clock — one heart, one wave
  ctx.lineCap = 'round';
  for (const d of group) {
    const seed = ((d.pos.x * 31 + d.pos.y * 7) | 0) >>> 0;
    const vesselsN = 4 + (seed % 3);
    const paths: { x: number; y: number }[][] = [];
    for (let i = 0; i < vesselsN; i++) {
      const a0 = (i / vesselsN) * Math.PI * 2 + hash01(i, seed) * 0.7;
      const pts: { x: number; y: number }[] = [{ x: d.pos.x, y: d.pos.y }];
      let ang = a0;
      for (let s = 0; s < 3; s++) {
        ang += (hash01(i * 7 + s, seed + 9) - 0.5) * 0.8;
        pts.push({
          x: pts[s].x + Math.cos(ang) * d.radius * 0.3,
          y: pts[s].y + Math.sin(ang) * d.radius * 0.3,
        });
      }
      paths.push(pts);
      // The vessel: thick near the node, tapering out, one fork.
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = vessel;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.stroke();
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[2].x + Math.cos(ang + 1) * d.radius * 0.18,
        pts[2].y + Math.sin(ang + 1) * d.radius * 0.18);
      ctx.stroke();
    }
    // The heart-node, swelling on the beat.
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = nodeCol;
    ctx.beginPath();
    ctx.arc(d.pos.x, d.pos.y, d.radius * 0.13 * (1 + hb * 0.3), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = shade(nodeCol, 0.35);
    ctx.beginPath();
    ctx.arc(d.pos.x - d.radius * 0.03, d.pos.y - d.radius * 0.03, d.radius * 0.05, 0, Math.PI * 2);
    ctx.fill();
    // THE PULSE FRONT: each thump radiates node → tips along every vessel.
    for (let i = 0; i < paths.length; i++) {
      const pts = paths[i];
      const fs = cyc * (pts.length - 1);
      const si = Math.min(pts.length - 2, Math.floor(fs));
      const ft = fs - si;
      const px = pts[si].x + (pts[si + 1].x - pts[si].x) * ft;
      const py = pts[si].y + (pts[si + 1].y - pts[si].y) * ft;
      ctx.globalAlpha = 0.5 * hb + 0.08;
      ctx.fillStyle = pulseCol;
      ctx.beginPath();
      ctx.arc(px, py, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.14 * hb;
      ctx.beginPath();
      ctx.arc(px, py, 4.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
};

/** AN EYE STALK — the warren looks back: a fleshy nub whose iris TRACKS the
 *  hero live, blinking on its own clock, bloodshot at the edges. The flesh
 *  biome's signature "this place is one creature" tell. */
const eyeStalk: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { flesh?: ColorSpec; sclera?: ColorSpec; iris?: ColorSpec;
    swayReach?: number; closeReach?: number };
  const { ctx, theme, time, world } = env;
  const flesh = resolveColor(p.flesh, theme, '#8a3848');
  const sclera = resolveColor(p.sclera, theme, '#e8dcd0');
  const iris = resolveColor(p.iris, theme, '#d8b04a');
  const hero = world.player;
  // AWARE of the walker: brushing past agitates the sway; pressing close
  // makes the eye FLINCH SHUT (mirrors the gaze lane's closeReach — a shut
  // eye builds nothing, and the render tells you so).
  const swayReach = p.swayReach ?? 150;
  const closeT = p.closeReach ?? 64;
  for (const o of group) {
    const seed = ((o.pos.x * 9 + o.pos.y * 23) | 0) >>> 0;
    const r = o.radius;
    const hd = Math.hypot(hero.pos.x - o.pos.x, hero.pos.y - o.pos.y);
    const agitate = Math.max(0, 1 - hd / swayReach);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(Math.sin(time * (1.1 + agitate * 2.4) + seed * 0.7) * (0.035 + 0.15 * agitate));
    // The stalk nub: stacked flesh rolls with wrinkle rings.
    ctx.fillStyle = shade(flesh, -0.12);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(flesh, -0.5), 0.8);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = flesh;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(flesh, -0.4), 0.6);
    ctx.lineWidth = 1;
    for (const f of [0.86, 0.62]) {
      ctx.beginPath();
      ctx.arc(0, 0, r * f, 0.4, 2.4);
      ctx.stroke();
    }
    // The eye. Blink rides its own clock; the iris rides the hero; the
    // NEAR-LID rides your feet — walk right up and it squeezes shut.
    const blinkCyc = (time * 0.32 + hash01(seed, 5)) % 1;
    const blinkLid = blinkCyc > 0.92 ? Math.sin(((blinkCyc - 0.92) / 0.08) * Math.PI) : 0;
    const nearLid = Math.min(1, Math.max(0, (closeT * 1.8 - hd) / (closeT * 0.8)));
    const lid = Math.max(blinkLid, nearLid);
    ctx.fillStyle = sclera;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
    // Bloodshot squiggles creeping in from the rim.
    ctx.strokeStyle = withAlpha('#b83a42', 0.55);
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 3; i++) {
      const a = hash01(i, seed + 11) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48);
      ctx.quadraticCurveTo(Math.cos(a + 0.3) * r * 0.36, Math.sin(a + 0.3) * r * 0.36,
        Math.cos(a + 0.1) * r * 0.26, Math.sin(a + 0.1) * r * 0.26);
      ctx.stroke();
    }
    // Iris + pupil, offset toward whoever's watching it back.
    const la = Math.atan2(hero.pos.y - o.pos.y, hero.pos.x - o.pos.x);
    const ix = Math.cos(la) * r * 0.16, iy = Math.sin(la) * r * 0.16;
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.arc(ix, iy, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14080a';
    ctx.beginPath();
    ctx.arc(ix, iy, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = withAlpha('#ffffff', 0.85);
    ctx.beginPath();
    ctx.arc(ix - r * 0.06, iy - r * 0.07, r * 0.045, 0, Math.PI * 2);
    ctx.fill();
    // The lid: flesh sweeping over the eye mid-blink.
    if (lid > 0.02) {
      ctx.fillStyle = flesh;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.5 * (1 - lid), r * 0.52, r * 0.52 * lid, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
};

// --- THE FLESH COUNTRY KIT (Sanguine / Gutworks / Ocular faces) -------------
// One vocabulary, three moods. Everything soft rides the shared heartbeat or
// the hero's own proximity — the country is AWARE of who walks it.

/** CLOT MOUND — a coagulate bank, dark and dense, glistening where it is
 *  still wet. Dead-still ON PURPOSE: the one flesh thing that doesn't move. */
const clotMound: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { body?: ColorSpec; sheen?: ColorSpec };
  const { ctx, theme } = env;
  const body = resolveColor(p.body, theme, '#4a0e16');
  const sheen = resolveColor(p.sheen, theme, '#a03844');
  for (const o of group) {
    const seed = ((o.pos.x * 7 + o.pos.y * 19) | 0) >>> 0;
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    for (let i = 0; i < 3; i++) {
      const a = hash01(i, seed) * Math.PI * 2;
      const rr = r * (0.55 + 0.25 * hash01(i, seed + 3));
      ctx.fillStyle = shade(body, -0.08 * i);
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.22, rr, rr * 0.78, a, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fibrin strands webbing the crust.
    ctx.strokeStyle = withAlpha(shade(body, 0.25), 0.5);
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 4; i++) {
      const a = hash01(i, seed + 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.55);
      ctx.quadraticCurveTo(0, 0, Math.cos(a + 2.4) * r * 0.6, Math.sin(a + 2.4) * r * 0.5);
      ctx.stroke();
    }
    // The wet gleam.
    ctx.fillStyle = withAlpha(sheen, 0.35);
    ctx.beginPath();
    ctx.ellipse(-r * 0.2, -r * 0.24, r * 0.3, r * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};

/** ARTERY STALK — a severed standing vessel that SPURTS on the shared
 *  heartbeat: wrap-ringed tube, open mouth, droplets thrown on the beat
 *  (deterministic from time — no particle state). */
const arteryStalk: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { vessel?: ColorSpec; blood?: ColorSpec };
  const { ctx, theme, time } = env;
  const vessel = resolveColor(p.vessel, theme, '#6a1a26');
  const blood = resolveColor(p.blood, theme, '#c62e3e');
  const hb = heartbeat(time);
  for (const o of group) {
    const seed = ((o.pos.x * 11 + o.pos.y * 3) | 0) >>> 0;
    const r = o.radius;
    const h = r * 2.6;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate((hash01(seed, 2) - 0.5) * 0.5 + Math.sin(time * 0.9 + seed) * 0.02 + hb * 0.05);
    ctx.fillStyle = vessel;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, 0);
    ctx.quadraticCurveTo(-r * 0.62, -h * 0.55, -r * 0.3, -h);
    ctx.lineTo(r * 0.3, -h);
    ctx.quadraticCurveTo(r * 0.62, -h * 0.55, r * 0.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(vessel, -0.4), 0.8);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Wrap rings up the tube.
    ctx.strokeStyle = withAlpha(shade(vessel, -0.3), 0.6);
    ctx.lineWidth = 1;
    for (const f of [0.3, 0.55, 0.8]) {
      ctx.beginPath();
      ctx.ellipse(0, -h * f, r * (0.52 - f * 0.2), r * 0.12, 0, 0, Math.PI);
      ctx.stroke();
    }
    // The open mouth, welling.
    ctx.fillStyle = blood;
    ctx.beginPath();
    ctx.ellipse(0, -h, r * 0.34, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    // The spurt: a few droplets arcing off the beat.
    if (hb > 0.25) {
      for (let i = 0; i < 3; i++) {
        const ph = hash01(i, seed + 5);
        const t2 = hb * (0.6 + ph * 0.4);
        const dx = (ph - 0.5) * r * 1.6 * t2;
        const dy = -h - t2 * r * (1.4 + ph) + t2 * t2 * r * 1.3;
        ctx.globalAlpha = Math.max(0, 1 - t2) * 0.9;
        ctx.beginPath();
        ctx.arc(dx, dy, r * (0.09 + 0.05 * ph), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
};

/** Only live transitions carry a clock. A restored or already-open door draws at rest. */
function doorMotion(world: World | undefined): Map<string, number> | undefined {
  let motion: Map<string, number> | undefined;
  for (const f of world?.flashes ?? []) {
    if (f.doorId && f.maxLife > 0) {
      (motion ??= new Map()).set(f.doorId, Math.max(0, Math.min(1, 1 - f.life / f.maxLife)));
    }
  }
  return motion;
}

/** SPHINCTER — the puckering door. The rule blocks everything; the DOOR
 *  state opens it. Drawn as radial flesh folds around an aperture that
 *  CLENCHES on the heartbeat, teases a crack wider as you approach, and
 *  DILATES fully once the dwell-open flips — the flesh admits you. */
const sphincterDoor: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { flesh?: ColorSpec; rim?: ColorSpec; throat?: ColorSpec };
  const { ctx, theme, time, world } = env;
  const flesh = resolveColor(p.flesh, theme, '#7a2a34');
  const rim = resolveColor(p.rim, theme, '#a84850');
  const throat = resolveColor(p.throat, theme, '#160608');
  const hero = world.player;
  const motion = doorMotion(world);
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    const r = o.radius;
    const open = !!(o.door?.open || o.door?.broken);
    const hd = Math.hypot(hero.pos.x - o.pos.x, hero.pos.y - o.pos.y);
    const tease = Math.max(0, 1 - hd / (r * 3)) * 0.16;
    const clench = heartbeat(time, 0.6) * 0.05;
    const closed = Math.min(0.34, 0.12 + tease + clench);
    const t = open ? (motion?.get(o.door!.id) ?? 1) : 0;
    const ap = closed + (0.78 - closed) * t * (2 - t);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.dir) ctx.rotate(o.dir);
    // The muscle ring filling the throat.
    ctx.fillStyle = shade(flesh, -0.1);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Radial pucker folds, alternating shade, converging on the aperture.
    const folds = 11;
    for (let i = 0; i < folds; i++) {
      const a0 = (i / folds) * Math.PI * 2 + hash01(i, seed) * 0.2;
      const wobble = Math.sin(time * 0.8 + i * 1.7 + seed) * 0.03;
      ctx.strokeStyle = withAlpha(shade(flesh, i % 2 ? -0.35 : 0.14), 0.75);
      ctx.lineWidth = Math.max(1.2, r * 0.09);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * r * 0.94, Math.sin(a0) * r * 0.85);
      ctx.quadraticCurveTo(
        Math.cos(a0 + 0.24 + wobble) * r * 0.55, Math.sin(a0 + 0.24 + wobble) * r * 0.5,
        Math.cos(a0 + 0.4) * r * ap * 1.12, Math.sin(a0 + 0.4) * r * ap * 1.02);
      ctx.stroke();
    }
    // The aperture: shut = a pucker seam; open = the way through.
    ctx.fillStyle = open ? withAlpha(throat, 0.92) : throat;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * ap, r * ap * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = withAlpha(rim, 0.85);
    ctx.lineWidth = Math.max(1.2, r * 0.07);
    ctx.stroke();
    ctx.restore();
  }
};

/** MEMBRANE SEAL — the gross little door: a drum of stretched skin sealing
 *  a narrow throat. Taut radial tension wrinkles off rim anchors, a wet
 *  sheen, and the whole drum BULGES faintly on the heartbeat — something on
 *  the far side is breathing. Translucent by rule (blocksSight false): you
 *  can almost see what it's keeping. Bursts to a hit or a body pressing in
 *  (the brittle rule carries that; this is only the skin). */
const membraneSeal: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { skin?: ColorSpec; rim?: ColorSpec; sheen?: ColorSpec };
  const { ctx, theme, time } = env;
  const skin = resolveColor(p.skin, theme, '#b06a72');
  const rim = resolveColor(p.rim, theme, '#7a2a34');
  const sheen = resolveColor(p.sheen, theme, '#e8b8bc');
  const hb = heartbeat(time, 0.6);
  for (const o of group) {
    const seed = ((o.pos.x * 17 + o.pos.y * 23) | 0) >>> 0;
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.dir) ctx.rotate(o.dir + Math.PI / 2); // drum spans ACROSS the throat
    const bulge = 1 + hb * 0.05;
    // The taut skin, dim enough to tease what's behind it.
    ctx.fillStyle = withAlpha(skin, 0.82);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.5 * bulge, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(rim, -0.25), 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    // Rim anchors: fold knuckles where the skin grips the jambs.
    for (const sgn of [-1, 1]) {
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.ellipse(sgn * r * 0.92, 0, r * 0.18, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tension wrinkles fanning off the anchors toward the drum's heart.
    ctx.strokeStyle = withAlpha(shade(skin, -0.35), 0.7);
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 5; i++) {
      const f = -0.7 + i * 0.35 + (hash01(i, seed) - 0.5) * 0.12;
      ctx.beginPath();
      ctx.moveTo(-r * 0.88, f * r * 0.12);
      ctx.quadraticCurveTo(0, f * r * 0.5 * bulge, r * 0.88, f * r * 0.12);
      ctx.stroke();
    }
    // The wet catch of light, riding the bulge.
    ctx.fillStyle = withAlpha(sheen, 0.2 + hb * 0.14);
    ctx.beginPath();
    ctx.ellipse(-r * 0.24, -r * 0.16 * bulge, r * 0.3, r * 0.1, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};

/** VILLUS BED — a mucosa patch of fat absorptive fronds. PURE painter (no
 *  time, no world) so the sway BAKE can shear the whole sprite. */
const villusBed: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { skin?: ColorSpec; frond?: ColorSpec; tip?: ColorSpec };
  const { ctx, theme } = env;
  const skin = resolveColor(p.skin, theme, '#5a2430');
  const frond = resolveColor(p.frond, theme, '#8a4444');
  const tip = resolveColor(p.tip, theme, '#c47a6a');
  for (const o of group) {
    const seed = ((o.pos.x * 17 + o.pos.y * 5) | 0) >>> 0;
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.fillStyle = withAlpha(skin, 0.3);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    const n = Math.max(6, Math.round(r / 4));
    for (let i = 0; i < n; i++) {
      const a = hash01(i, seed) * Math.PI * 2;
      const d = Math.sqrt(hash01(i, seed + 3)) * r * 0.8;
      const x = Math.cos(a) * d, y = Math.sin(a) * d * 0.8;
      const fh = r * (0.16 + hash01(i, seed + 9) * 0.16);
      const lean = (hash01(i, seed + 13) - 0.5) * 0.8;
      ctx.strokeStyle = frond;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2, fh * 0.42);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + lean * fh, y - fh);
      ctx.stroke();
      ctx.fillStyle = tip;
      ctx.beginPath();
      ctx.arc(x + lean * fh, y - fh, Math.max(1.2, fh * 0.24), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineCap = 'butt';
    ctx.restore();
  }
};

/** LASH BED — a fringe of ground-lashes that SHY APART around a walker:
 *  each lash sways on its own, and tips within reach bend away from the
 *  hero (the ground itself declining to be stepped on). */
const lashBed: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { skin?: ColorSpec; lash?: ColorSpec };
  const { ctx, theme, time, world } = env;
  const skin = resolveColor(p.skin, theme, '#3c1a26');
  const lash = resolveColor(p.lash, theme, '#1e0c14');
  const hero = world.player;
  for (const o of group) {
    const seed = ((o.pos.x * 3 + o.pos.y * 29) | 0) >>> 0;
    const r = o.radius;
    const hd = Math.hypot(hero.pos.x - o.pos.x, hero.pos.y - o.pos.y);
    const push = Math.max(0, 1 - hd / (r * 2.2));
    const ha = Math.atan2(hero.pos.y - o.pos.y, hero.pos.x - o.pos.x);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.fillStyle = withAlpha(skin, 0.28);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    const n = 12;
    ctx.strokeStyle = lash;
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash01(i, seed) * 0.4;
      const bx = Math.cos(a) * r * 0.35, by = Math.sin(a) * r * 0.28;
      const len = r * (0.5 + hash01(i, seed + 5) * 0.3);
      const sway = Math.sin(time * 1.4 + seed + i * 1.9) * 0.14;
      // The flinch: lashes on the hero's side curl away from the boot.
      const away = push * Math.max(0, Math.cos(a - ha)) * 0.9;
      const ta = a + sway + away * Math.sign(Math.sin(a - ha) || 1) * 0.7;
      const tx = bx + Math.cos(ta) * len * (1 - away * 0.35);
      const ty = by + Math.sin(ta) * len * 0.8 * (1 - away * 0.35);
      ctx.lineWidth = Math.max(1.4, r * 0.06);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + Math.cos(a) * len * 0.5, by + Math.sin(a) * len * 0.4, tx, ty);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    ctx.restore();
  }
};

/** GUT KNUCKLE — a clenched haustral fold of the tract wall: stacked
 *  half-tori ridges with crease shadows. Big, mute, load-bearing. */
const gutKnuckle: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { body?: ColorSpec };
  const { ctx, theme } = env;
  const body = resolveColor(p.body, theme, '#6e2a30');
  for (const o of group) {
    const seed = ((o.pos.x * 23 + o.pos.y * 11) | 0) >>> 0;
    const r = o.radius;
    const rot = hash01(seed, 1) * Math.PI;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(rot);
    for (let i = 2; i >= 0; i--) {
      const rr = r * (0.5 + i * 0.25);
      ctx.fillStyle = shade(body, -0.06 + i * -0.07);
      ctx.beginPath();
      ctx.ellipse(0, (i - 1) * r * 0.16, rr, rr * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = withAlpha(shade(body, -0.45), 0.7);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, (i - 1) * r * 0.16 + rr * 0.5, rr * 0.9, rr * 0.16, 0, 0, Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle = withAlpha(shade(body, 0.22), 0.4);
    ctx.beginPath();
    ctx.ellipse(-r * 0.22, -r * 0.4, r * 0.34, r * 0.14, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};

/** OCULAR KNOT — a wall-knot of mismatched eyes, all of them watching:
 *  pupils meander DREARILY around the hero's true bearing (stateless lag),
 *  each eye blinks on its own clock, and the whole knot squeezes shut when
 *  you press close (the gaze lane's closeReach, mirrored in paint). */
const ocularKnot: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { flesh?: ColorSpec; sclera?: ColorSpec; iris?: ColorSpec;
    closeReach?: number };
  const { ctx, theme, time, world } = env;
  const flesh = resolveColor(p.flesh, theme, '#5e2030');
  const sclera = resolveColor(p.sclera, theme, '#e4d6c8');
  const iris = resolveColor(p.iris, theme, '#b8863a');
  const hero = world.player;
  const closeT = p.closeReach ?? 64;
  for (const o of group) {
    const seed = ((o.pos.x * 19 + o.pos.y * 13) | 0) >>> 0;
    const r = o.radius;
    const hd = Math.hypot(hero.pos.x - o.pos.x, hero.pos.y - o.pos.y);
    const nearLid = Math.min(1, Math.max(0, (closeT * 1.8 - hd) / (closeT * 0.8)));
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // The meat knot.
    for (let i = 0; i < 3; i++) {
      const a = hash01(i, seed + 21) * Math.PI * 2;
      ctx.fillStyle = shade(flesh, -0.05 * i);
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.24, Math.sin(a) * r * 0.2,
        r * (0.6 + 0.2 * hash01(i, seed + 27)), r * (0.5 + 0.18 * hash01(i, seed + 31)), a, 0, Math.PI * 2);
      ctx.fill();
    }
    // The eyes: odd sizes, packed, every one of them on you.
    const n = 5 + (seed % 4);
    for (let i = 0; i < n; i++) {
      const a = hash01(i, seed + 41) * Math.PI * 2;
      const d = Math.sqrt(hash01(i, seed + 43)) * r * 0.62;
      const ex = Math.cos(a) * d, ey = Math.sin(a) * d * 0.85;
      const er = r * (0.1 + hash01(i, seed + 47) * 0.14);
      const la = Math.atan2(hero.pos.y - (o.pos.y + ey), hero.pos.x - (o.pos.x + ex));
      // Dreary pursuit: the pupil wanders around the true bearing.
      const aim = la + Math.sin(time * 0.35 + i * 2.1 + seed * 0.3) * 0.22;
      const blinkCyc = (time * 0.26 + hash01(i, seed + 53)) % 1;
      const lid = Math.max(blinkCyc > 0.9 ? Math.sin(((blinkCyc - 0.9) / 0.1) * Math.PI) : 0, nearLid);
      ctx.fillStyle = withAlpha(shade(flesh, -0.4), 0.9);
      ctx.beginPath();
      ctx.arc(ex, ey, er * 1.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sclera;
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();
      if (lid < 0.92) {
        const px = ex + Math.cos(aim) * er * 0.34, py = ey + Math.sin(aim) * er * 0.34;
        ctx.fillStyle = iris;
        ctx.beginPath();
        ctx.arc(px, py, er * 0.52, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#120a0c';
        ctx.beginPath();
        ctx.arc(px, py, er * 0.26, 0, Math.PI * 2);
        ctx.fill();
      }
      if (lid > 0.02) {
        ctx.fillStyle = shade(flesh, 0.06);
        ctx.beginPath();
        ctx.ellipse(ex, ey - er * (1 - lid), er * 1.05, er * 1.05 * lid, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
};

/** WATCHER STONE — the Karst Country's gaze fabric made visible: a worked
 *  standing slab with ONE carved eye that TRACKS the hero (ocularKnot's
 *  dreary-lag pursuit) and LIDS SHUT as you press inside closeReach — the
 *  render half of the gaze counterplay: a shut eye builds nothing, and the
 *  stone tells you so. Stone ramp body so it reads as karst, not flesh. */
const watcherStone: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec; edge?: ColorSpec; iris?: ColorSpec;
    closeReach?: number };
  const { ctx, theme, time, world } = env;
  const stone = resolveColor(p.color, theme, '#8a8578');
  const edge = resolveColor(p.edge, theme, '#45413a');
  const iris = resolveColor(p.iris, theme, '#b8a44a');
  const ramp = rampOf(stone, materialOf('stone'));
  const hero = world.player;
  const closeT = p.closeReach ?? 64;
  const motion = doorMotion(world);
  for (const o of group) {
    const seed = ((o.pos.x * 23 + o.pos.y * 11) | 0) >>> 0;
    const r = o.radius;
    const hd = Math.hypot(hero.pos.x - o.pos.x, hero.pos.y - o.pos.y);
    const nearLid = Math.min(1, Math.max(0, (closeT * 1.8 - hd) / (closeT * 0.8)));
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate((hash01(seed, 5) - 0.5) * 0.5);
    // The slab: an upright worked stone — long oval body, chiseled rim.
    ctx.fillStyle = ramp.shadow;
    ctx.beginPath();
    ctx.ellipse(r * 0.06, r * 0.08, r * 0.92, r * 0.68, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ramp.base;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.88, r * 0.62, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = Math.max(1.2, r * 0.07);
    ctx.stroke();
    // Chisel grooves ringing the eye — the carving that names the maker.
    ctx.strokeStyle = withAlpha(ramp.outline, 0.55);
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 3; i++) {
      const gr = r * (0.44 + i * 0.14);
      ctx.beginPath();
      ctx.arc(0, 0, gr, 0.6 + hash01(i, seed + 7) * 0.8, Math.PI * (1.3 + hash01(i, seed + 9) * 0.4));
      ctx.stroke();
    }
    // Sunward lit crest.
    ctx.strokeStyle = withAlpha(ramp.highlight, 0.6);
    ctx.lineWidth = Math.max(1.2, r * 0.05);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.82, r * 0.56, 0.2, -2.5, -1.2);
    ctx.stroke();
    // THE EYE: carved socket, tracking iris, and the lid that answers your
    // approach (blink cycle for idle life; nearLid overrides — pressed
    // close, the watcher cannot bear to look).
    const er = r * 0.3;
    const la = Math.atan2(hero.pos.y - o.pos.y, hero.pos.x - o.pos.x);
    const aim = la + Math.sin(time * 0.3 + seed * 0.7) * 0.18;
    const blinkCyc = (time * 0.22 + hash01(seed, 13)) % 1;
    const lid = o.door?.open ? 1 : Math.max(blinkCyc > 0.92 ? Math.sin(((blinkCyc - 0.92) / 0.08) * Math.PI) : 0, nearLid);
    ctx.fillStyle = ramp.outline;
    ctx.beginPath();
    ctx.ellipse(0, 0, er * 1.28, er * 1.02, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ded8c8';
    ctx.beginPath();
    ctx.ellipse(0, 0, er * 1.06, er * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    if (lid < 0.92) {
      const px = Math.cos(aim) * er * 0.3, py = Math.sin(aim) * er * 0.3;
      ctx.fillStyle = iris;
      ctx.beginPath();
      ctx.arc(px, py, er * 0.46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#141210';
      ctx.beginPath();
      // A serpent's slit pupil — the basilisk signature, carved or not.
      ctx.ellipse(px, py, er * 0.1, er * 0.3, aim, 0, Math.PI * 2);
      ctx.fill();
    }
    if (lid > 0.02) {
      ctx.fillStyle = ramp.base;
      ctx.beginPath();
      ctx.ellipse(0, -er * (1 - lid) * 0.8, er * 1.1, er * 0.86 * lid, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (o.door?.mode === 'pull') {
      const pullT = o.door.open ? (motion?.get(o.door.id) ?? 1) : 0;
      const ease = pullT * (2 - pullT);
      const ang = (-1 + 2 * ease) * 0.68;
      const len = er + r * 0.64;
      const gripX = Math.sin(ang) * len;
      const gripY = er - Math.cos(ang) * len;
      ctx.strokeStyle = ramp.outline; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, er); ctx.lineTo(gripX, gripY); ctx.stroke();
      ctx.fillStyle = iris;
      ctx.beginPath(); ctx.arc(gripX, gripY, Math.max(2, r * 0.2), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
};

/** COLOSSAL HEART — the country's own heart at chamber scale: a two-lobed
 *  mass swelling on the shared beat, aorta stub, rooted surface vessels.
 *  Compositions seat ONE — the room arranges itself around it. */
const colossalHeart: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { body?: ColorSpec; vein?: ColorSpec; glow?: ColorSpec };
  const { ctx, theme, time } = env;
  const body = resolveColor(p.body, theme, '#8a2434');
  const vein = resolveColor(p.vein, theme, '#5a1220');
  const glow = resolveColor(p.glow, theme, '#f08a96');
  const hb = heartbeat(time, 0.7);
  for (const o of group) {
    const seed = ((o.pos.x * 31 + o.pos.y * 7) | 0) >>> 0;
    const r = o.radius * (1 + hb * 0.055);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate((hash01(seed, 3) - 0.5) * 0.4);
    // The two lobes + the taper.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.95);
    ctx.quadraticCurveTo(-r * 1.05, r * 0.25, -r * 0.62, -r * 0.55);
    ctx.quadraticCurveTo(-r * 0.34, -r * 0.95, -r * 0.04, -r * 0.6);
    ctx.quadraticCurveTo(r * 0.3, -r * 1.0, r * 0.64, -r * 0.52);
    ctx.quadraticCurveTo(r * 1.05, r * 0.28, 0, r * 0.95);
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(body, -0.45), 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    // The aorta stub, cut and tied.
    ctx.fillStyle = shade(body, -0.18);
    ctx.beginPath();
    ctx.ellipse(r * 0.18, -r * 0.78, r * 0.22, r * 0.3, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(body, -0.5), 0.8);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(r * 0.22, -r * 0.92, r * 0.16, r * 0.06, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    // Rooted surface vessels, branching down the lobes.
    ctx.strokeStyle = withAlpha(vein, 0.8);
    for (let i = 0; i < 5; i++) {
      const a = -0.9 + i * 0.45 + hash01(i, seed + 9) * 0.2;
      ctx.lineWidth = Math.max(1.2, r * 0.05 * (1 - i * 0.1));
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 1.2) * r * 0.2, -r * 0.5);
      ctx.quadraticCurveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.2,
        Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.6 + r * 0.2);
      ctx.stroke();
    }
    // The living sheen, brightest at the peak of the beat.
    ctx.fillStyle = withAlpha(glow, 0.16 + hb * 0.22);
    ctx.beginPath();
    ctx.ellipse(-r * 0.26, -r * 0.3, r * 0.34, r * 0.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};

/** RIB ARCHES — the last tenant's cage jutting from the meat: paired bone
 *  hoops with knuckled ends, aged down the middle. */
const ribArch: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { bone?: ColorSpec; material?: string };
  const { ctx, theme } = env;
  const bone = resolveColor(p.bone, theme, '#d8cdb8');
  const ramp = rampOf(bone, materialOf(p.material ?? 'bone'));
  for (const o of group) {
    const seed = ((o.pos.x * 5 + o.pos.y * 17) | 0) >>> 0;
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    ctx.lineCap = 'round';
    const ribs = 2 + (seed % 2);
    for (let i = 0; i < ribs; i++) {
      const off = (i - (ribs - 1) / 2) * r * 0.62;
      const rr = r * (0.72 - Math.abs(i - (ribs - 1) / 2) * 0.14);
      const tone = shade(ramp.base, (hash01(i, seed) - 0.6) * 0.16);
      ctx.strokeStyle = tone;
      ctx.lineWidth = Math.max(3, r * 0.16);
      ctx.beginPath();
      ctx.arc(off, 0, rr, Math.PI * 0.82, Math.PI * 2.18);
      ctx.stroke();
      // Aged shadow along each hoop (the ramp's cool bone shadow).
      ctx.strokeStyle = withAlpha(ramp.shadow, 0.55);
      ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.beginPath();
      ctx.arc(off, r * 0.04, rr, Math.PI * 0.9, Math.PI * 2.1);
      ctx.stroke();
      // A lit crest where the hoop faces the sun.
      const L = VIS_CFG.lightAngle;
      ctx.strokeStyle = withAlpha(ramp.light, 0.55);
      ctx.lineWidth = Math.max(1, r * 0.045);
      ctx.beginPath();
      ctx.arc(off, -r * 0.03, rr, L - 0.55, L + 0.55);
      ctx.stroke();
      // Knuckled ends where the bone sinks back into the floor.
      ctx.fillStyle = shade(tone, 0.12);
      for (const ea of [Math.PI * 0.82, Math.PI * 2.18]) {
        ctx.beginPath();
        ctx.arc(off + Math.cos(ea) * rr, Math.sin(ea) * rr, Math.max(2, r * 0.1), 0, Math.PI * 2);
        ctx.fill();
      }
      // Weather cracks ticking across the hoop.
      if (hash01(i, seed + 73) < 0.45) {
        const ca = Math.PI * (1.1 + hash01(i, seed + 79) * 0.8);
        ctx.strokeStyle = withAlpha(ramp.outline, 0.5);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(off + Math.cos(ca) * (rr - r * 0.09), Math.sin(ca) * (rr - r * 0.09));
        ctx.lineTo(off + Math.cos(ca) * (rr + r * 0.09), Math.sin(ca) * (rr + r * 0.09));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
};

/** A TOOTH ROW — enamel cones erupting along an arc of raw gum: the floor
 *  remembering it has a mouth somewhere. One is always cracked. */
const teethRow: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { gum?: ColorSpec; enamel?: ColorSpec; material?: string };
  const { ctx, theme } = env;
  const gum = resolveColor(p.gum, theme, '#6a1a28');
  const eRamp = rampOf(resolveColor(p.enamel, theme, '#e8e0d0'), materialOf(p.material ?? 'bone'));
  const enamel = eRamp.base;
  for (const o of group) {
    const seed = ((o.pos.x * 21 + o.pos.y * 3) | 0) >>> 0;
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // The gum bed: a raw ridge following the arc.
    const a0 = -Math.PI * 0.55, a1 = Math.PI * 0.55;
    ctx.strokeStyle = gum;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(5, r * 0.34);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.66, a0, a1);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(shade(gum, -0.4), 0.7);
    ctx.lineWidth = Math.max(1.4, r * 0.07);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, a0, a1);
    ctx.stroke();
    // The teeth: cones leaning inward, one of them cracked short.
    const teeth = 5 + (seed % 3);
    const cracked = seed % teeth;
    for (let i = 0; i < teeth; i++) {
      const a = a0 + ((i + 0.5) / teeth) * (a1 - a0);
      const bx = Math.cos(a) * r * 0.66, by = Math.sin(a) * r * 0.66;
      const len = r * (i === cracked ? 0.2 : 0.4 + hash01(i, seed) * 0.14);
      const wid = r * 0.13;
      const tx = bx - Math.cos(a) * len, ty = by - Math.sin(a) * len;
      ctx.fillStyle = i % 2 ? enamel : shade(enamel, -0.08);
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(a + Math.PI / 2) * wid, by + Math.sin(a + Math.PI / 2) * wid);
      ctx.lineTo(bx - Math.cos(a + Math.PI / 2) * wid, by - Math.sin(a + Math.PI / 2) * wid);
      ctx.lineTo(tx, ty);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = withAlpha(eRamp.outline, 0.6);
      ctx.lineWidth = 0.9;
      ctx.stroke();
      if (i !== cracked) {
        ctx.strokeStyle = withAlpha(eRamp.highlight, 0.75);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx + Math.cos(a) * len * 0.2, ty + Math.sin(a) * len * 0.2);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
};

// THE CAUL KIT — the flesh kit's biomechanical sibling (the Giger key):
// hard black chitin where the warren is wet meat, cold violet light where
// the warren glows ember. Same shared heartbeat, same "all palette on
// params" contract — any invaded biome can borrow the vocabulary.

/** CHITIN FINS — angular black blade-plates heaved out of the ground in
 *  overlapping rows, glossed by the chitin material ramp: hell's bone
 *  replaced by something harder that grew on purpose. */
const chitinFin: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { plate?: ColorSpec; rim?: ColorSpec; material?: string };
  const { ctx, theme } = env;
  const ramp = rampOf(resolveColor(p.plate, theme, '#2c2136'), materialOf(p.material ?? 'chitin'));
  const rim = resolveColor(p.rim, theme, '#6a5478');
  for (const o of group) {
    const seed = ((o.pos.x * 17 + o.pos.y * 29) | 0) >>> 0;
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? (hash01(1, seed) - 0.5) * 0.9);
    const blades = 2 + (seed % 3);
    for (let i = 0; i < blades; i++) {
      const bx = (i - (blades - 1) / 2) * r * 0.62;
      const h = r * (0.85 + hash01(i, seed) * 0.5);
      const w = r * (0.34 + hash01(i, seed + 3) * 0.14);
      const lean = (hash01(i, seed + 7) - 0.5) * 0.5;
      // The blade: an angular sail — base chord, one hard back edge, a
      // notched leading edge (two facets so the light can pick a side).
      const tipX = bx + Math.sin(lean) * h * 0.6, tipY = -h;
      const notchX = bx + w * 0.55, notchY = -h * 0.45;
      ctx.fillStyle = i % 2 ? ramp.base : ramp.shadow;
      ctx.beginPath();
      ctx.moveTo(bx - w, 0);
      ctx.lineTo(bx - w * 0.5, -h * 0.3);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(notchX, notchY);
      ctx.lineTo(bx + w, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = withAlpha(ramp.outline, 0.85);
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // The lit facet: the leading edge catches the world's one light.
      ctx.fillStyle = withAlpha(ramp.highlight, 0.5);
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(notchX, notchY);
      ctx.lineTo(bx + w, 0);
      ctx.lineTo(bx + w * 0.72, 0);
      ctx.lineTo(notchX - w * 0.2, notchY + h * 0.06);
      ctx.closePath();
      ctx.fill();
      // One gloss streak down the back edge + the rim welt at the root.
      ctx.strokeStyle = withAlpha(ramp.highlight, 0.9);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx - w * 0.5, -h * 0.3);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      ctx.strokeStyle = withAlpha(rim, 0.5);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(bx - w, 0);
      ctx.lineTo(bx + w, 0);
      ctx.stroke();
    }
    ctx.restore();
  }
};

/** THE BLACK UMBILIC — a great twisted cable rising out of frame, seen
 *  top-down: a coiled trunk of braided cords over a rootlet skirt, one dim
 *  ring of light where it meets the floor. It goes somewhere. Nobody asks. */
const umbilic: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { cord?: ColorSpec; rim?: ColorSpec; glow?: ColorSpec };
  const { ctx, theme, time } = env;
  const cord = resolveColor(p.cord, theme, '#241a2c');
  const rim = resolveColor(p.rim, theme, '#5a4468');
  const glow = resolveColor(p.glow, theme, '#8a6ab0');
  const hb = heartbeat(time, 0.6);
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 23) | 0) >>> 0;
    const r = o.radius;
    // Rootlet skirt: tapering cords gripping the floor.
    ctx.lineCap = 'round';
    const roots = 7 + (seed % 3);
    for (let i = 0; i < roots; i++) {
      const a = (i / roots) * Math.PI * 2 + hash01(i, seed) * 0.5;
      const len = r * (0.5 + hash01(i, seed + 4) * 0.45);
      ctx.strokeStyle = withAlpha(shade(cord, -0.15), 0.8);
      ctx.lineWidth = Math.max(2, r * 0.09);
      ctx.beginPath();
      ctx.moveTo(o.pos.x + Math.cos(a) * r * 0.7, o.pos.y + Math.sin(a) * r * 0.7);
      ctx.quadraticCurveTo(
        o.pos.x + Math.cos(a + 0.2) * r * 1.05, o.pos.y + Math.sin(a + 0.2) * r * 1.05,
        o.pos.x + Math.cos(a + 0.12) * (r * 0.7 + len), o.pos.y + Math.sin(a + 0.12) * (r * 0.7 + len));
      ctx.stroke();
    }
    // The trunk: stacked discs darkening inward (a column read from above).
    for (const [f, t] of [[1, -0.2], [0.82, 0], [0.62, 0.1], [0.4, 0.22]] as const) {
      ctx.fillStyle = shade(cord, t);
      ctx.beginPath();
      ctx.arc(o.pos.x, o.pos.y, r * f, 0, Math.PI * 2);
      ctx.fill();
    }
    // The braid: spiral cords wound around the trunk — phase creeps so the
    // cable is ALIVE, far too slowly to ever catch it moving.
    const twist = time * 0.03 + hash01(3, seed) * 6;
    ctx.strokeStyle = withAlpha(rim, 0.4);
    ctx.lineWidth = Math.max(1.4, r * 0.07);
    for (let i = 0; i < 4; i++) {
      const a = twist + (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(o.pos.x, o.pos.y, r * 0.72, a, a + 1.1);
      ctx.stroke();
    }
    // The floor weld: a dim pulse ring — the cable is a vessel, and it's on.
    ctx.strokeStyle = withAlpha(glow, 0.16 + 0.1 * hb);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(o.pos.x, o.pos.y, r * 0.95, 0, Math.PI * 2);
    ctx.stroke();
    // Rim light on the lit side.
    ctx.strokeStyle = withAlpha(rim, 0.7);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(o.pos.x, o.pos.y, r * 0.99, VIS_CFG.lightAngle - 1.1, VIS_CFG.lightAngle + 0.9);
    ctx.stroke();
  }
};

/** THE MAW PIT — an orifice in the floor: a dark gullet ringed by inward
 *  teeth, breathing on the shared heartbeat. The doodad-effect maw_reel is
 *  the verb; this is the face it wears. */
const mawPit: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { gum?: ColorSpec; enamel?: ColorSpec; gullet?: ColorSpec };
  const { ctx, theme, time } = env;
  const gum = resolveColor(p.gum, theme, '#4a2438');
  const eRamp = rampOf(resolveColor(p.enamel, theme, '#c8bfae'), materialOf('bone'));
  const gullet = resolveColor(p.gullet, theme, '#0a060e');
  const hb = heartbeat(time, 0.7);
  for (const o of group) {
    const seed = ((o.pos.x * 19 + o.pos.y * 11) | 0) >>> 0;
    const r = o.radius * (1 + hb * 0.035); // the gape breathes
    // The lip: a raw welt ring bedding the pit into the floor.
    ctx.fillStyle = withAlpha(gum, 0.55);
    ctx.beginPath();
    ctx.arc(o.pos.x, o.pos.y, r * 1.12, 0, Math.PI * 2);
    ctx.fill();
    // The gullet: down, and down.
    const g = ctx.createRadialGradient(o.pos.x, o.pos.y, r * 0.1, o.pos.x, o.pos.y, r);
    g.addColorStop(0, gullet);
    g.addColorStop(0.65, shade(gum, -0.45));
    g.addColorStop(1, gum);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(o.pos.x, o.pos.y, r, 0, Math.PI * 2);
    ctx.fill();
    // The teeth: cones leaning INTO the hole, staggered heights, one gap
    // (every mouth has a story).
    const teeth = 9 + (seed % 4);
    const gap = seed % teeth;
    for (let i = 0; i < teeth; i++) {
      if (i === gap) continue;
      const a = (i / teeth) * Math.PI * 2 + hash01(i, seed) * 0.14;
      const bx = o.pos.x + Math.cos(a) * r * 0.94, by = o.pos.y + Math.sin(a) * r * 0.94;
      const len = r * (0.3 + hash01(i, seed + 5) * 0.18);
      const wid = r * 0.09;
      const tx = bx - Math.cos(a) * len, ty = by - Math.sin(a) * len;
      ctx.fillStyle = i % 2 ? eRamp.base : eRamp.shadow;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(a + Math.PI / 2) * wid, by + Math.sin(a + Math.PI / 2) * wid);
      ctx.lineTo(bx - Math.cos(a + Math.PI / 2) * wid, by - Math.sin(a + Math.PI / 2) * wid);
      ctx.lineTo(tx, ty);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = withAlpha(eRamp.outline, 0.5);
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    // One wet sheen on the lit inner wall.
    ctx.globalAlpha = 0.16 + 0.1 * hb;
    ctx.strokeStyle = '#d8c8dc';
    ctx.lineWidth = Math.max(1.6, r * 0.07);
    ctx.beginPath();
    ctx.arc(o.pos.x, o.pos.y, r * 0.72, VIS_CFG.lightAngle - 0.8, VIS_CFG.lightAngle + 0.6);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
};

/** HEAT SHIMMER — wavering desert air: rising serpentine heat-lines and a
 *  faint hot lens over the ground. Barely-there by design; the scorch bar
 *  it feeds is the teeth (World.updateScorch). */
const shimmer: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec };
  const { ctx, time } = env;
  const col = resolveColor(p.color, env.theme, '#ffe8c0');
  // The hot lens: a soft warm wash that marks the field's true extent —
  // constant falloff, so it bakes once and blits per disc.
  const lens = alphaDiscSprite(col, [[0, 0.11], [0.2, 0.11], [1, 0]], 'lens');
  for (const d of group) {
    ctx.globalAlpha = 1;
    ctx.drawImage(lens, d.pos.x - d.radius, d.pos.y - d.radius, d.radius * 2, d.radius * 2);
    // Rising heat-lines: short serpentine strokes drifting upward, wrapping.
    const seed = ((d.pos.x * 7 + d.pos.y * 13) | 0) >>> 0;
    const n = Math.max(3, Math.round(d.radius / 22));
    ctx.strokeStyle = withAlpha(col, 0.16);
    ctx.lineWidth = 1.4;
    for (let i = 0; i < n; i++) {
      const bx = d.pos.x + (hash01(i, seed) - 0.5) * d.radius * 1.5;
      const rise = d.radius * 1.1;
      const phase = ((time * 26 + hash01(i, seed + 3) * rise * 2) % rise);
      const by = d.pos.y + d.radius * 0.55 - phase;
      const len = d.radius * 0.34;
      ctx.globalAlpha = 0.5 * (1 - phase / rise) + 0.1;
      ctx.beginPath();
      for (let s = 0; s <= 5; s++) {
        const t = s / 5;
        const x = bx + Math.sin(t * Math.PI * 2 + time * 3 + i) * 3.2;
        const y = by - t * len;
        if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
};

/** A DESERT CACTUS from above: a swollen central lobe ringed by arms, rib
 *  lines, and a halo of fine spines. */
const cactus: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec };
  const { ctx, theme } = env;
  const base = resolveColor(p.color, theme, '#4a7a3c');
  for (const o of group) {
    const seed = ((o.pos.x * 7 + o.pos.y * 3) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    const arms = 2 + (seed % 3);
    // Arm lobes first, then the crown lobe over them.
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2 + hash01(i, seed);
      const d = o.radius * 0.58;
      const r = o.radius * (0.34 + hash01(i, seed + 3) * 0.14);
      ctx.fillStyle = shade(base, -0.12);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = withAlpha(shade(base, -0.45), 0.7);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.arc(0, 0, o.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(base, -0.45), 0.8);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Ribs radiating from the crown + a lit edge.
    ctx.strokeStyle = withAlpha(shade(base, -0.3), 0.6);
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * o.radius * 0.12, Math.sin(a) * o.radius * 0.12);
      ctx.lineTo(Math.cos(a) * o.radius * 0.5, Math.sin(a) * o.radius * 0.5);
      ctx.stroke();
    }
    ctx.strokeStyle = withAlpha(shade(base, 0.3), 0.6);
    ctx.lineWidth = Math.max(1, o.radius * 0.08);
    ctx.beginPath();
    ctx.arc(0, 0, o.radius * 0.42, -2.6, -1.1);
    ctx.stroke();
    // Spines: a fine pale halo of ticks.
    ctx.strokeStyle = withAlpha('#e8e4c8', 0.55);
    ctx.lineWidth = 1;
    const spines = 10;
    for (let i = 0; i < spines; i++) {
      const a = (i / spines) * Math.PI * 2 + hash01(i, seed) * 0.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * o.radius * 0.58, Math.sin(a) * o.radius * 0.58);
      ctx.lineTo(Math.cos(a) * o.radius * 0.74, Math.sin(a) * o.radius * 0.74);
      ctx.stroke();
    }
    ctx.restore();
  }
};

/** A DUNE CREST from above: the ridge's bright windward comb over a soft lee
 *  shadow, laid along the doodad's rot so the dunefield recipe's rails read
 *  as one marching ridge line (local -y = windward, +y = the lee the recipe
 *  aims downwind). Time-free on purpose — bakeWhole:'static' blits it. */
const duneCrest: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { sand?: ColorSpec };
  const { ctx, theme } = env;
  const base = resolveColor(p.sand, theme, '#c9a86a');
  const lit = mix(base, '#fff8e0', 0.42);
  const dark = shade(base, -0.52);
  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 13 + o.pos.y * 29) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // Lee apron: the shed slope falling downwind.
    ctx.fillStyle = withAlpha(dark, 0.42);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.34, r * 1.2, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    // The ridge segment's body.
    ctx.fillStyle = withAlpha(shade(base, -0.16), 0.9);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.16, r * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    // The windward face takes the light.
    ctx.fillStyle = withAlpha(base, 0.85);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.16, r * 1.02, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    // The comb: a serrated bright crest line.
    ctx.strokeStyle = withAlpha(lit, 0.9);
    ctx.lineWidth = Math.max(1.4, r * 0.09);
    ctx.beginPath();
    const teeth = 4 + (seed % 3);
    for (let i = 0; i <= teeth; i++) {
      const t = i / teeth;
      const x = (t - 0.5) * r * 2;
      const y = -r * (0.3 + 0.1 * Math.sin(t * Math.PI)) + (hash01(i, seed) - 0.5) * r * 0.12;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Spill streaks: sand the crest let go down the lee.
    ctx.strokeStyle = withAlpha(dark, 0.5);
    ctx.lineWidth = 1.1;
    const spills = 2 + (seed % 3);
    for (let i = 0; i < spills; i++) {
      const x = (hash01(i, seed + 5) - 0.5) * r * 1.7;
      ctx.beginPath();
      ctx.moveTo(x, -r * 0.06);
      ctx.lineTo(x + (hash01(i, seed + 9) - 0.5) * r * 0.3, r * (0.5 + hash01(i, seed + 13) * 0.3));
      ctx.stroke();
    }
    ctx.restore();
  }
};

/** A SALT PILLAR: the dead lake's congregation — a squat wind-eroded column,
 *  waisted where the grit works hardest, its crown still bright. Time-free. */
const saltPillar: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { salt?: ColorSpec };
  const { ctx, theme } = env;
  const base = resolveColor(p.salt, theme, '#e0d4a8');
  const lit = mix(base, '#ffffff', 0.4);
  const dark = shade(base, -0.42);
  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 11 + o.pos.y * 23) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // Skirt: the spread of salt the pillar sheds around its foot.
    ctx.fillStyle = withAlpha(dark, 0.35);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.16, r * 1.15, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // The column body (seen from above: a rough disc), sun-keyed.
    ctx.fillStyle = shade(base, -0.1);
    roughDisc(ctx, 0, 0, r * 0.72, seed, 0.16);
    ctx.fill();
    ctx.strokeStyle = withAlpha(dark, 0.8);
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // Erosion waist-lines: the wind's ledger.
    ctx.strokeStyle = withAlpha(dark, 0.5);
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const rr = r * (0.3 + i * 0.14 + hash01(i, seed) * 0.05);
      ctx.beginPath();
      ctx.arc(0, 0, rr, hash01(i, seed + 3) * Math.PI * 2, hash01(i, seed + 3) * Math.PI * 2 + Math.PI * (0.7 + hash01(i, seed + 5) * 0.8));
      ctx.stroke();
    }
    // The crown: a bright cap the sun bleaches.
    ctx.fillStyle = withAlpha(lit, 0.9);
    roughDisc(ctx, -r * 0.08, -r * 0.1, r * 0.34, seed + 7, 0.2);
    ctx.fill();
    ctx.restore();
  }
};

/** An irregular closed disc: eight jittered spokes — the hand-cut circle
 *  every eroded thing wants (local helper; blobPath is the GROUP union). */
function roughDisc(ctx: CanvasRenderingContext2D, x: number, y: number,
  r: number, seed: number, wob: number): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = r * (1 + (hash01(i, seed) - 0.5) * 2 * wob);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** A COLOSSUS RIB breaking the pan: two long bone shafts arched side by side,
 *  joint-knobbed at both ends — laid along o.rot (the ribcage_run formation
 *  chains them square to its spine). Time-free. */
const boneArch: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { bone?: ColorSpec };
  const { ctx, theme } = env;
  const base = resolveColor(p.bone, theme, '#d8ccb0');
  const lit = mix(base, '#fffdf0', 0.35);
  const dark = shade(base, -0.5);
  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 17 + o.pos.y * 31) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? hash01(seed, 1) * Math.PI * 2);
    // Ground shadow through the arch's gap.
    ctx.fillStyle = withAlpha('#000000', 0.18);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.1, r * 1.5, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    // Two rib shafts, gently bowed, the far one a shade darker.
    for (let s = 0; s < 2; s++) {
      const oy = (s === 0 ? -1 : 1) * r * 0.2;
      const tone = s === 0 ? base : shade(base, -0.14);
      ctx.strokeStyle = tone;
      ctx.lineWidth = r * (0.24 - s * 0.03);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 1.45, oy + r * 0.1);
      ctx.quadraticCurveTo(0, oy - r * (0.24 + hash01(s, seed) * 0.1), r * 1.45, oy + r * 0.1);
      ctx.stroke();
      // The sun-side ridge line.
      ctx.strokeStyle = withAlpha(lit, 0.7);
      ctx.lineWidth = r * 0.06;
      ctx.beginPath();
      ctx.moveTo(-r * 1.3, oy + r * 0.02);
      ctx.quadraticCurveTo(0, oy - r * (0.3 + hash01(s, seed) * 0.1), r * 1.3, oy + r * 0.02);
      ctx.stroke();
    }
    // Joint knobs at the buried ends.
    ctx.fillStyle = shade(base, -0.06);
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * r * 1.42, r * 0.08, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = withAlpha(dark, 0.7);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    // Weather cracks.
    ctx.strokeStyle = withAlpha(dark, 0.55);
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const x = (hash01(i, seed + 9) - 0.5) * r * 2.2;
      const oy = (hash01(i, seed + 13) < 0.5 ? -1 : 1) * r * 0.2;
      ctx.beginPath();
      ctx.moveTo(x, oy - r * 0.08);
      ctx.lineTo(x + (hash01(i, seed + 17) - 0.5) * r * 0.2, oy + r * 0.08);
      ctx.stroke();
    }
    ctx.restore();
  }
};

/** A MIRAGE: the desert's lie, drawn as LIGHT rather than matter — a pale
 *  silhouette stack floating above a shimmer line, breathing and shearing
 *  with the heat (live on purpose: the wobble IS the tell for anyone who
 *  has been burned before). params.form picks the promise: 'oasis' palms
 *  over water, 'bastion' walls and a tower, 'caravan' laden carts. */
const mirageGhost: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { form?: string; tint?: ColorSpec };
  const { ctx, time, theme } = env;
  const tint = resolveColor(p.tint, theme, '#dff2f6');
  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 19 + o.pos.y * 41) | 0) >>> 0;
    const breathe = 0.16 + 0.1 * (0.5 + 0.5 * Math.sin(time * 0.9 + seed * 0.37));
    const shear = Math.sin(time * 1.7 + seed) * 0.06;
    const lift = 6 + Math.sin(time * 0.6 + seed * 0.11) * 2.5;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y - lift);
    ctx.transform(1, 0, shear, 1, 0, 0);
    ctx.globalAlpha = breathe;
    // The false water-line every mirage floats on.
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.34, r * 1.05, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = tint;
    ctx.lineWidth = 2;
    if (p.form === 'bastion') {
      // Crenellated wall + one tower, hollow strokes only — walls of heat.
      ctx.strokeRect(-r * 0.9, -r * 0.34, r * 1.5, r * 0.6);
      for (let i = 0; i < 5; i++) ctx.strokeRect(-r * 0.9 + i * r * 0.32, -r * 0.46, r * 0.16, r * 0.12);
      ctx.strokeRect(r * 0.62, -r * 0.72, r * 0.34, r * 0.98);
    } else if (p.form === 'caravan') {
      // Two laden humps and their poles, waiting exactly like rest.
      for (const sx of [-0.45, 0.35]) {
        ctx.beginPath();
        ctx.ellipse(sx * r, -r * 0.08, r * 0.4, r * 0.26, 0, Math.PI, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx * r - r * 0.3, r * 0.2);
        ctx.lineTo(sx * r + r * 0.3, r * 0.2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(r * 0.82, r * 0.2); ctx.lineTo(r * 0.82, -r * 0.5);
      ctx.stroke();
    } else {
      // Palms leaning over water that isn't.
      for (const [sx, lean] of [[-0.5, -0.24], [0.1, 0.18], [0.6, -0.1]] as const) {
        const bx = sx * r, by = r * 0.26;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + lean * r, by - r * 0.5, bx + lean * r * 1.6, by - r * 0.82);
        ctx.stroke();
        for (let f = 0; f < 4; f++) {
          const a = -Math.PI / 2 + (f - 1.5) * 0.55 + lean;
          ctx.beginPath();
          ctx.moveTo(bx + lean * r * 1.6, by - r * 0.82);
          ctx.lineTo(bx + lean * r * 1.6 + Math.cos(a) * r * 0.3, by - r * 0.82 + Math.sin(a) * r * 0.3);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
};

/** A SUN AWNING's ground story: four pole feet and the cloth's thrown
 *  shade — the shadow IS the promise (drawn under actors; the cloth above
 *  rides the canopy pass with the SAME rotation). */
const awningPoles: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { pole?: ColorSpec };
  const { ctx, theme } = env;
  const pole = resolveColor(p.pole, theme, '#6a5636');
  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 7 + o.pos.y * 13) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? hash01(seed, 1) * Math.PI * 2);
    // The thrown shade, offset sunward-away.
    ctx.fillStyle = withAlpha('#000000', 0.22);
    ctx.beginPath();
    ctx.moveTo(-r * 0.94 + 7, -r * 0.56 + 9);
    ctx.lineTo(r * 0.94 + 7, -r * 0.56 + 9);
    ctx.lineTo(r * 0.88 + 7, r * 0.56 + 9);
    ctx.lineTo(-r * 0.88 + 7, r * 0.56 + 9);
    ctx.closePath();
    ctx.fill();
    // Pole feet.
    ctx.fillStyle = pole;
    for (const [px, py] of [[-r * 0.94, -r * 0.58], [r * 0.94, -r * 0.58], [r * 0.88, r * 0.58], [-r * 0.88, r * 0.58]]) {
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2, r * 0.07), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
};

/** A SPIDER WEB sheet: radial spokes + sagging rings, pale and sticky. */
const web: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec };
  const { ctx, theme } = env;
  const col = resolveColor(p.color, theme, '#d8d4c8');
  for (const o of group) {
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(0, 0, o.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1;
    const spokes = 7;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * o.radius, Math.sin(a) * o.radius);
      ctx.stroke();
    }
    // Sagging rings: arcs bowing between spokes.
    for (let ring = 1; ring <= 3; ring++) {
      const rr = o.radius * ring / 3.4;
      ctx.beginPath();
      for (let i = 0; i <= spokes; i++) {
        const a = (i / spokes) * Math.PI * 2;
        const mid = a - Math.PI / spokes;
        const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.quadraticCurveTo(Math.cos(mid) * rr * 0.86, Math.sin(mid) * rr * 0.86, x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

/** A DEAD SNAG: bare branching limbs off a dark bole — no canopy, no life. */
const deadTree: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec };
  const { ctx, theme } = env;
  const bark = resolveColor(p.color, theme, '#4a4038');
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 3) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    ctx.lineCap = 'round';
    // Limbs: gnarled two-segment branches radiating.
    const limbs = 5 + (seed % 3);
    for (let i = 0; i < limbs; i++) {
      const a = (i / limbs) * Math.PI * 2 + hash01(i, seed) * 0.6;
      const bend = (hash01(i, seed + 5) - 0.5) * 1.1;
      const l1 = o.radius * (0.45 + hash01(i, seed + 9) * 0.25);
      const l2 = o.radius * (0.3 + hash01(i, seed + 13) * 0.3);
      ctx.strokeStyle = i % 2 ? bark : shade(bark, -0.14);
      ctx.lineWidth = Math.max(2, o.radius * 0.11);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * o.radius * 0.16, Math.sin(a) * o.radius * 0.16);
      const mx = Math.cos(a) * l1, my = Math.sin(a) * l1;
      ctx.lineTo(mx, my);
      ctx.lineTo(mx + Math.cos(a + bend) * l2, my + Math.sin(a + bend) * l2);
      ctx.stroke();
      // A twig off the elbow.
      ctx.lineWidth = Math.max(1, o.radius * 0.05);
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + Math.cos(a - bend) * l2 * 0.5, my + Math.sin(a - bend) * l2 * 0.5);
      ctx.stroke();
    }
    // The bole.
    ctx.fillStyle = shade(bark, -0.2);
    ctx.beginPath();
    ctx.arc(0, 0, o.radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = withAlpha('#141210', 0.8);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }
};

/** A CUT STUMP: growth rings and a split — feet stop, arrows don't. */
const stump: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec; wax?: boolean };
  const { ctx, theme, world } = env;
  const wood = resolveColor(p.color, theme, '#8a6e48');
  const canBake = !!world && typeof document !== 'undefined' && VIS_CFG.ground.bakeDoodads;
  for (let gi = 0; gi < group.length; gi++) {
    const o = group[gi];
    if (canBake && o.kind !== '__bake') {
      const rq = Math.max(4, Math.round(o.radius / 4) * 4);
      const key = `stump|${wood}|${rq}`;
      const half = Math.ceil(rq * 1.1) + 4;
      const spr = baked(key, half * 2, half * 2, (bctx) => {
        bctx.fillStyle = shade(wood, -0.35);
        bctx.beginPath();
        bctx.arc(0, 0, rq, 0, Math.PI * 2);
        bctx.fill();
        bctx.fillStyle = wood;
        bctx.beginPath();
        bctx.arc(0, 0, rq * 0.82, 0, Math.PI * 2);
        bctx.fill();
        bctx.strokeStyle = withAlpha(shade(wood, -0.4), 0.7);
        bctx.lineWidth = 1;
        for (const f of [0.62, 0.42, 0.22]) {
          bctx.beginPath();
          bctx.arc(0, 0, rq * f, 0, Math.PI * 2);
          bctx.stroke();
        }
        bctx.strokeStyle = withAlpha(shade(wood, -0.5), 0.85);
        bctx.lineWidth = Math.max(1.4, rq * 0.09);
        bctx.beginPath();
        bctx.moveTo(0, 0);
        bctx.lineTo(rq * 0.8, rq * 0.25);
        bctx.stroke();
      });
      const scale = o.radius / rq;
      const drawHalf = half * scale;
      const rot = o.rot ?? 0;
      if (rot === 0) {
        ctx.drawImage(spr, o.pos.x - drawHalf, o.pos.y - drawHalf, drawHalf * 2, drawHalf * 2);
      } else {
        ctx.save();
        ctx.translate(o.pos.x, o.pos.y);
        ctx.rotate(rot);
        ctx.drawImage(spr, -drawHalf, -drawHalf, drawHalf * 2, drawHalf * 2);
        ctx.restore();
      }
      continue;
    }
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    if(p.wax){
      const r=o.radius;
      ctx.fillStyle=propSurface(ctx,wood,'slime',r);ctx.beginPath();ctx.ellipse(0,0,r*.78,r*.86,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=shade(wood,.22);ctx.beginPath();ctx.ellipse(0,-r*.27,r*.70,r*.48,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#40372b';ctx.fillRect(-r*.045,-r*.50,r*.10,r*.27);
      ctx.fillStyle='#ffcf78';ctx.beginPath();ctx.ellipse(0,-r*.56,r*.09,r*.20,.14,0,Math.PI*2);ctx.fill();
    }else rootedStump(ctx,o.radius,wood,Math.floor(o.pos.x+o.pos.y*11));
    ctx.restore();
  }
};

/** A FALLEN LOG: an elongated mossy trunk lying across the ground. */
const log: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec; moss?: ColorSpec; form?: 'roll'|'column'; hollow?: boolean; material?: string };
  const { ctx, theme, world } = env;
  const bark = resolveColor(p.color, theme, '#5e4a32');
  const moss = resolveColor(p.moss, theme, theme.tree ?? '#3c5c2e');
  const canBake = !!world && typeof document !== 'undefined' && VIS_CFG.ground.bakeDoodads;
  for (let gi = 0; gi < group.length; gi++) {
    const o = group[gi];
    if (canBake && o.kind !== '__bake') {
      const rq = Math.max(4, Math.round(o.radius / 4) * 4);
      const key = `log|${bark}|${moss}|${rq}`;
      const half = Math.ceil(rq * 1.9) + 4;
      const spr = baked(key, half * 2, half * 2, (bctx) => {
        const L = rq * 1.7, W = rq * 0.62;
        bctx.fillStyle = bark;
        bctx.beginPath();
        bctx.roundRect(-L, -W, L * 2, W * 2, W);
        bctx.fill();
        bctx.strokeStyle = withAlpha(shade(bark, -0.45), 0.8);
        bctx.lineWidth = 1.4;
        bctx.stroke();
        bctx.strokeStyle = withAlpha(shade(bark, -0.3), 0.6);
        bctx.lineWidth = 1;
        for (const f of [-0.4, 0, 0.4]) {
          bctx.beginPath();
          bctx.moveTo(-L * 0.85, W * f);
          bctx.lineTo(L * 0.85, W * f);
          bctx.stroke();
        }
        bctx.fillStyle = shade(bark, 0.22);
        bctx.beginPath();
        bctx.ellipse(L, 0, W * 0.42, W, 0, 0, Math.PI * 2);
        bctx.fill();
        bctx.strokeStyle = withAlpha(shade(bark, -0.35), 0.7);
        bctx.beginPath();
        bctx.ellipse(L, 0, W * 0.24, W * 0.55, 0, 0, Math.PI * 2);
        bctx.stroke();
        bctx.globalAlpha = 0.6;
        bctx.fillStyle = moss;
        bctx.beginPath();
        bctx.ellipse(-L * 0.3, -W * 0.3, L * 0.42, W * 0.5, 0.2, 0, Math.PI * 2);
        bctx.fill();
        bctx.globalAlpha = 1;
      });
      const scale = o.radius / rq;
      const drawHalf = half * scale;
      const rot = o.rot ?? 0;
      if (rot === 0) {
        ctx.drawImage(spr, o.pos.x - drawHalf, o.pos.y - drawHalf, drawHalf * 2, drawHalf * 2);
      } else {
        ctx.save();
        ctx.translate(o.pos.x, o.pos.y);
        ctx.rotate(rot);
        ctx.drawImage(spr, -drawHalf, -drawHalf, drawHalf * 2, drawHalf * 2);
        ctx.restore();
      }
      continue;
    }
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    if(p.form) fallenRoll(ctx,o.radius,bark,moss,p.form==='roll');
    else fallenTimber(ctx,o.radius*1.7,o.radius*.62,bark,Math.floor(o.pos.x+o.pos.y*13),moss,p.hollow,p.material);
    ctx.restore();
  }
};

/** FOG FLOOR — the bank's faint ground wash (the VOLUME rides the canopy
 *  pass as fogCloud; this just roots it to the terrain). */
const fogFloor: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec };
  const { ctx, theme } = env;
  const col = resolveColor(p.color, theme, '#aab6c2');
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = col;
  blobPath(ctx, group, 4);
  ctx.fill();
  ctx.globalAlpha = 1;
};

function gravelGritSprite(base: string, variant: number, r: number): HTMLCanvasElement {
  const pad = 6;
  const side = r * 2 + pad * 2;
  return baked(`gravelGrit|${variant}|${r}|${base}`, side, side, (bctx) => {
    const seed = Math.imul(variant + 1, 2654435761) >>> 0;
    const gritDark = shade(base, -0.25);
    const gritLight = shade(base, 0.28);
    const kerbCol = shade(base, -0.35);

    bctx.globalAlpha = 0.4;
    bctx.fillStyle = gritDark;
    bctx.beginPath();
    for (let i = 0; i < 7; i += 2) {
      const a = hash01(i, seed) * Math.PI * 2;
      const rr = Math.sqrt(hash01(i, seed + 5)) * r * 0.8;
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      const rx = 1.6 + hash01(i, seed + 9) * 1.6;
      const ry = 1.2 + hash01(i, seed + 13);
      bctx.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * rx);
      bctx.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
    }
    bctx.fill();

    bctx.fillStyle = gritLight;
    bctx.beginPath();
    for (let i = 1; i < 7; i += 2) {
      const a = hash01(i, seed) * Math.PI * 2;
      const rr = Math.sqrt(hash01(i, seed + 5)) * r * 0.8;
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      const rx = 1.6 + hash01(i, seed + 9) * 1.6;
      const ry = 1.2 + hash01(i, seed + 13);
      bctx.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * rx);
      bctx.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
    }
    bctx.fill();

    bctx.globalAlpha = 0.5;
    bctx.fillStyle = kerbCol;
    bctx.beginPath();
    const n = Math.max(4, Math.round(r / 9));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash01(i, seed + 21) * 0.5;
      const kx = Math.cos(a) * r * 0.94;
      const ky = Math.sin(a) * r * 0.94;
      const kr = 1.4 + hash01(i, seed + 27) * 1.4;
      bctx.moveTo(kx + kr, ky);
      bctx.arc(kx, ky, kr, 0, Math.PI * 2);
    }
    bctx.fill();
  });
}

/** A GRAVEL PATH — packed track with deterministic grit, worn pale center,
 *  and edge stones so the road reads maintained, not spilled. */
const gravelPath: GroupPainter = (env, group, def) => {
  if (!group.length) return;
  const p = (def.params ?? {}) as { color?: ColorSpec };
  const { ctx, theme } = env;
  const base = resolveColor(p.color, theme, '#574f44');
  // Bed + worn center (the two-pass rim/core). A 'path'-blended kind draws
  // both as ROUND-CAPPED BANDS through the chain (pathBand) — one continuous
  // road, never a caterpillar of discs; other users keep the blob fill.
  const band = def.blend?.mode === 'path';
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = base;
  ctx.strokeStyle = base;
  if (band) pathBand(ctx, group); else { blobPath(ctx, group); ctx.fill(); }
  ctx.globalAlpha = 0.45;
  const worn = shade(base, 0.16);
  ctx.fillStyle = worn;
  ctx.strokeStyle = worn;
  if (band) pathBand(ctx, group, -7); else { blobPath(ctx, group, -7); ctx.fill(); }

  // Deterministic grit + kerb stones blitted from pre-baked variant sprites
  // (eliminates ~380 live ellipse/arc subpaths per frame along roads).
  ctx.globalAlpha = 1;
  for (let i = 0; i < group.length; i++) {
    const d = group[i];
    const seed = ((d.pos.x * 31 + d.pos.y * 17) | 0) >>> 0;
    const rBucket = Math.max(12, Math.round(d.radius / 6) * 6);
    const spr = gravelGritSprite(base, seed % DISC_VARIANTS, rBucket);
    const scale = d.radius / rBucket;
    const w = spr.width * scale;
    ctx.drawImage(spr, d.pos.x - w * 0.5, d.pos.y - w * 0.5, w, w);
  }
};

/** Writhing eldritch tentacle patches. */
/** TENTACLE FIELDS — the incursion's ensnaring patches, brought onto the
 *  modern fabric: a graded pool bedding into the floor, ramped arms (soft
 *  glow under-stroke + shaded core + pale tip-curl) that writhe on slow
 *  personal clocks, sucker freckles on the two longest, and one dim heart
 *  node. Reads as the blightgrowth's reaching edge — the creep layer grows
 *  the skin, these are its fingers. */
const tentacleField: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { fill?: ColorSpec; arm?: ColorSpec; glow?: ColorSpec };
  const { ctx, theme, time } = env;
  const fill = resolveColor(p.fill, theme, '#1c3a24');
  const arm = resolveColor(p.arm, theme, '#3c6a44');
  const glow = resolveColor(p.glow, theme, '#7fce6a');
  ctx.lineCap = 'round';
  for (const o of group) {
    const seed = ((o.pos.x * 23 + o.pos.y * 17) | 0) >>> 0;
    // The pool: graded, darkest at heart, thinning into the floor. (Plain
    // gradient — a zone holds a handful of patches; nothing to pool.)
    const g = ctx.createRadialGradient(o.pos.x, o.pos.y, 0, o.pos.x, o.pos.y, o.radius);
    g.addColorStop(0, withAlpha(shade(fill, -0.25), 0.5));
    g.addColorStop(0.55, withAlpha(fill, 0.34));
    g.addColorStop(1, withAlpha(fill, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(o.pos.x, o.pos.y, o.radius, 0, Math.PI * 2);
    ctx.fill();
    // The arms: each on its own slow clock, curling at the tip.
    const arms = 6 + (seed % 3);
    for (let s = 0; s < arms; s++) {
      const wave = Math.sin(time * (0.9 + hash01(s, seed) * 0.7) + s * 2.1);
      const ang = (s / arms) * Math.PI * 2 + hash01(s, seed + 3) * 0.8 + wave * 0.3;
      const len = o.radius * (0.5 + 0.38 * (0.5 + 0.5 * Math.sin(time * 1.3 + s * 1.7 + seed * 0.01)));
      const midX = o.pos.x + Math.cos(ang + 0.5 * wave) * len * 0.5;
      const midY = o.pos.y + Math.sin(ang + 0.5 * wave) * len * 0.5;
      const tipA = ang - 0.7 * wave;
      const ex = o.pos.x + Math.cos(ang) * len, ey = o.pos.y + Math.sin(ang) * len;
      const curlX = ex + Math.cos(tipA + Math.PI / 2) * len * 0.14;
      const curlY = ey + Math.sin(tipA + Math.PI / 2) * len * 0.14;
      const trace = (): void => {
        ctx.beginPath();
        ctx.moveTo(o.pos.x, o.pos.y);
        ctx.quadraticCurveTo(midX, midY, ex, ey);
        ctx.quadraticCurveTo(
          ex + Math.cos(tipA) * len * 0.12, ey + Math.sin(tipA) * len * 0.12,
          curlX, curlY);
      };
      // Soft glow bed, shaded core, pale lit edge at the tip third.
      trace();
      ctx.strokeStyle = withAlpha(glow, 0.16);
      ctx.lineWidth = 5.2;
      ctx.stroke();
      trace();
      ctx.strokeStyle = withAlpha(shade(arm, -0.15), 0.9);
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.strokeStyle = withAlpha(shade(arm, 0.3), 0.8);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.quadraticCurveTo(
        ex + Math.cos(tipA) * len * 0.12, ey + Math.sin(tipA) * len * 0.12,
        curlX, curlY);
      ctx.stroke();
      // Sucker freckles down the two longest arms.
      if (s < 2) {
        ctx.fillStyle = withAlpha(glow, 0.4);
        for (const f of [0.35, 0.55, 0.75]) {
          ctx.beginPath();
          ctx.arc(o.pos.x + (ex - o.pos.x) * f, o.pos.y + (ey - o.pos.y) * f, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // The heart node: something under the pool is paying attention.
    ctx.fillStyle = withAlpha(glow, 0.28 + 0.12 * Math.sin(time * 1.1 + seed * 0.1));
    ctx.beginPath();
    ctx.arc(o.pos.x, o.pos.y, Math.max(2.5, o.radius * 0.07), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

/** The conclave's ritual pentagram — heat rides the incubation counter. */
const pentagram: GroupPainter = (env, group) => {
  const { ctx, time, world } = env;
  const cf = world.sim.conclaveField;
  const counter = cf?.incubationCounter ?? 0;
  const threshold = Math.max(1, cf?.surge().eldritch.incubationThreshold ?? 6);
  const n = Math.max(3, cf?.surge().ritual.cultistCount ?? 5);
  const heat = Math.min(1, Math.max(0, counter / threshold));
  const glow = 0.35 + 0.65 * heat;
  const pulse = 0.55 + 0.45 * Math.sin(time * 2.2);
  const rr = Math.round(168 + heat * 48), gg = Math.round(90 - heat * 58), bb = Math.round(216 - heat * 150);
  const line = `rgb(${rr},${gg},${bb})`;
  for (const o of group) {
    const R = o.radius;
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (o.rot ?? 0) + (i / n) * Math.PI * 2;
      pts.push({ x: o.pos.x + Math.cos(a) * R, y: o.pos.y + Math.sin(a) * R });
    }
    const grad = ctx.createRadialGradient(o.pos.x, o.pos.y, R * 0.1, o.pos.x, o.pos.y, R);
    grad.addColorStop(0, `rgba(${rr},${gg},${bb},${(0.16 + 0.34 * heat) * pulse})`);
    grad.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);
    ctx.globalAlpha = 1;
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(o.pos.x, o.pos.y, R, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.4 + 0.45 * glow;
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.5 + 2.5 * glow;
    ctx.beginPath(); ctx.arc(o.pos.x, o.pos.y, R, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.5 + 0.5 * glow;
    ctx.lineWidth = 1.5 + 2 * glow;
    ctx.beginPath();
    const order = n === 5 ? [0, 2, 4, 1, 3] : pts.map((_, i) => i);
    for (let k = 0; k <= order.length; k++) {
      const pt = pts[order[k % order.length]];
      if (k === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#b89ad8';
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, 3, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
};

/** CROWD ROW — a bench of spectators on the colosseum stands, facing `rot`
 *  (the pit): two staggered ranks of heads over a bench strip, every head
 *  bobbing on its own beat, torches of excitement in the theme's accent.
 *  Respects `wilt` (the transient fade — the stands EMPTY when the crown
 *  falls: rows sink and thin as their ttl runs). Params: bench, skins[],
 *  garb[], accent. */
const crowdRow: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { bench?: string; skins?: string[]; garb?: string[]; accent?: string };
  const { ctx, theme, time } = env;
  const bench = resolveColor(p.bench, theme, '#4a3f30');
  const skins = p.skins ?? ['#d8b090', '#c89a74', '#a87858', '#8a6248'];
  const garb = p.garb ?? ['#7a4a3a', '#5a6a44', '#4a5a7a', '#7a6a3a', '#6a4a6a'];
  const accent = resolveColor(p.accent, theme, '#e8c85a');
  for (const o of group) {
    const seed = ((o.pos.x * 19 + o.pos.y * 3) | 0) >>> 0;
    const R = o.radius;
    const fade = 1 - (o.wilt ?? 0);          // the dispersal: rows thin + sink
    if (fade <= 0.02) continue;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate((o.rot ?? 0) + Math.PI / 2);  // bench runs perpendicular to the facing
    ctx.globalAlpha = 0.85 * fade;
    // The bench strip.
    ctx.fillStyle = bench;
    ctx.fillRect(-R, -R * 0.16, R * 2, R * 0.34);
    // Two staggered ranks of heads, bobbing (the near rank leans toward the pit).
    for (let rank = 0; rank < 2; rank++) {
      const n = 4 - rank;
      for (let i = 0; i < n; i++) {
        const hx = -R + R * 2 * ((i + 0.5 + rank * 0.5) / (n + rank * 0.5));
        const phase = hash01(i + rank * 7, seed) * Math.PI * 2;
        const bob = Math.sin(time * (1.6 + hash01(i, seed + 5) * 1.2) + phase) * 1.6;
        const hy = -R * 0.3 - rank * R * 0.34 + bob * fade + (1 - fade) * R * 0.5;
        const hr = R * (0.13 + hash01(i + rank * 3, seed + 9) * 0.035);
        ctx.globalAlpha = (rank === 0 ? 0.95 : 0.8) * fade;
        // Garb (shoulders) then the head.
        ctx.fillStyle = garb[(seed + i * 5 + rank * 11) % garb.length];
        ctx.beginPath(); ctx.ellipse(hx, hy + hr * 0.9, hr * 1.4, hr * 0.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = skins[(seed + i * 7 + rank * 13) % skins.length];
        ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
      }
    }
    // A raised favor now and then — the crowd's colors catching light.
    if (hash01(3, seed) > 0.55) {
      const wave = Math.sin(time * 2.2 + seed * 0.2);
      ctx.globalAlpha = (0.4 + 0.3 * wave) * fade;
      ctx.fillStyle = accent;
      ctx.fillRect(-R * 0.1, -R * 0.72 - wave * 2, R * 0.2, R * 0.3);
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
};

/** LEY CHANNEL — a flowing energy conduit underfoot (the leyline kit): a dark
 *  groove, a bright CORE line whose dashes stream along the channel (animated
 *  dashOffset — the current visibly FLOWS), soft side-glow. Faces its `rot`
 *  (formations lay chains with rot:'chain', so runs read as one leyline).
 *  Params: color (the element — author 'theme:accent' and every themed face
 *  tints it free), depth (groove tone). */
const leyLine: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: string; depth?: string };
  const { ctx, theme, time } = env;
  const col = resolveColor(p.color, theme, '#60d0ff');
  const depth = resolveColor(p.depth, theme, '#05080c');
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 31) | 0) >>> 0;
    const R = o.radius;
    const L = R * 2.2, W = Math.max(6, R * 0.34);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // The groove: a dark bed the current runs in.
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = depth;
    ctx.beginPath(); ctx.ellipse(0, 0, L / 2, W, 0, 0, Math.PI * 2); ctx.fill();
    // Side-glow pooling out of the channel.
    const grad = ctx.createRadialGradient(0, 0, W * 0.4, 0, 0, L * 0.52);
    grad.addColorStop(0, withAlpha(col, 0.16));
    grad.addColorStop(1, withAlpha(col, 0));
    ctx.globalAlpha = 1;
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(0, 0, L * 0.52, W * 2.1, 0, 0, Math.PI * 2); ctx.fill();
    // The current: a streaming dashed core + a faint steady rail.
    ctx.strokeStyle = withAlpha(col, 0.35);
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(L / 2, 0); ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([9, 13]);
    ctx.lineDashOffset = -time * 34 - (seed % 22); // the flow (seed staggers runs)
    ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(L / 2, 0); ctx.stroke();
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
    // Breathing motes drifting the channel.
    for (let i = 0; i < 2; i++) {
      const f = ((time * 0.22 + i * 0.5 + (seed % 7) * 0.1) % 1);
      ctx.globalAlpha = 0.5 * Math.sin(f * Math.PI);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(-L / 2 + L * f, 0, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
};

/** Interleaved long bones, vertebrae and ribs. Depth controls the number
 * of bones under the rib cage; skull density scales with the footprint. */
const bonePileHalf = (o: Doodad): number => Math.ceil(o.radius * 1.35) + 4;
const bonePile: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as {
    bone?: ColorSpec;
    dark?: ColorSpec;
    skulls?: number;
    depth?: number;
  };
  const { theme } = env;
  const bone = resolveColor(p.bone, theme, '#cfc4a8'), dark = resolveColor(p.dark, theme, '#655a49');
  const ramp = rampOf(bone, materialOf('bone'));
  paintCachedDoodadGroup(env, group, def, bonePileHalf, (ctx, o) => {
    const seed = Math.floor(hash01(o.pos.x, o.pos.y) * 65536), r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    drawBoneHeap(ctx, r, seed, bone, dark, p.depth ?? 2);
    const count = Math.max(0, Math.round((p.skulls ?? 2) * r / 36));
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + .32, size = r * (.19 + hash01(i, seed) * .07);
      drawSkull(ctx, ramp, seed + i, Math.cos(a) * r * .76, Math.sin(a) * r * .48, size, a + .42);
    }
    ctx.restore();
  });
};

/** OSSUARY NICHE — a reliquary shelf-wall from above: a thick coursed bar of
 *  stacked long bones, a skull row set down its spine, darker mortar seams and
 *  end caps. Faces its `rot` (formations lay them with rot:'chain', so rows
 *  read as corridors). Params: bone, dark, skulls (row density). */
const boneShelfHalf = (o: Doodad): number => Math.ceil(o.radius * 1.3) + 4;
const boneShelf: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { bone?: string; dark?: string; skulls?: number };
  const { theme } = env;
  const bone = resolveColor(p.bone, theme, '#c9bda0');
  const dark = resolveColor(p.dark, theme, '#57503f');
  paintCachedDoodadGroup(env, group, def, boneShelfHalf, (ctx, o) => {
    const seed = ((o.pos.x * 23 + o.pos.y * 7) | 0) >>> 0;
    const R = o.radius;
    const L = R * 1.9, W = R * 0.92; // the shelf bar: long along the row
    const prevAlpha = ctx.globalAlpha;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // Footing shadow-pan, then the bar body.
    ctx.globalAlpha = prevAlpha * 0.3;
    ctx.fillStyle = shade(dark, -0.4);
    ctx.beginPath(); ctx.ellipse(0, 0, L * 0.6, W * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = prevAlpha;
    ctx.fillStyle = shade(bone, -0.1);
    ctx.beginPath();
    ctx.roundRect(-L / 2, -W / 2, L, W, W * 0.2);
    ctx.fill();
    ctx.strokeStyle = shade(dark, 0.05);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Long-bone courses: lengthwise seams with knuckle ends per course.
    const courses = 3;
    for (let cI = 0; cI < courses; cI++) {
      const y = -W / 2 + W * ((cI + 0.5) / courses);
      ctx.strokeStyle = shade(dark, 0.18);
      ctx.globalAlpha = prevAlpha * 0.55;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-L / 2 + 3, y); ctx.lineTo(L / 2 - 3, y); ctx.stroke();
      ctx.globalAlpha = prevAlpha;
      // Knuckle nubs punctuating the course (stacked femur ends).
      const nubs = 3 + ((seed + cI) % 2);
      for (let i = 0; i < nubs; i++) {
        const x = -L / 2 + L * ((i + 0.5 + hash01(i, seed + cI * 13) * 0.3) / nubs);
        ctx.fillStyle = shade(bone, 0.16);
        ctx.beginPath(); ctx.arc(x, y - W / (courses * 2) * 0.5, W * 0.07, 0, Math.PI * 2); ctx.fill();
      }
    }
    // The skull row down the spine.
    const skulls = Math.max(2, Math.round((p.skulls ?? 4) * (R / 22)));
    for (let i = 0; i < skulls; i++) {
      const x = -L / 2 + L * ((i + 0.5) / skulls) + (hash01(i, seed + 41) - 0.5) * 4;
      const sr = W * (0.16 + hash01(i, seed + 43) * 0.04);
      ctx.fillStyle = shade(bone, 0.26);
      ctx.beginPath(); ctx.arc(x, 0, sr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shade(dark, -0.2);
      ctx.beginPath();
      ctx.arc(x - sr * 0.35, -sr * 0.1, sr * 0.24, 0, Math.PI * 2);
      ctx.arc(x + sr * 0.35, -sr * 0.1, sr * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
    // End caps: the row's darker binding posts.
    ctx.fillStyle = shade(dark, 0.12);
    ctx.fillRect(-L / 2 - 1.5, -W / 2, 3.5, W);
    ctx.fillRect(L / 2 - 2, -W / 2, 3.5, W);
    ctx.restore();
  });
};

/** ARENA WARD SEALS (data/arenas.ts) — the ritual anchors gating a realm's
 *  boss. A ground sigil: scorched pan, twin rune rings (the outer binding
 *  slowly orbits), a bound star rolled five- or six-pointed per seal, and a
 *  breathing ember heart. `broken: true` params draw the shattered face —
 *  greyed, still, cracked through, heart dark. */
const wardSeal: GroupPainter = (env, group, def) => {
  const material = def.params?.material as import('../../data/arenaBindingArt').ArenaBinding | undefined;
  if (material) {
    for (const d of group) paintWardSeat(env.ctx, d, material, !!def.params?.broken, !!def.params?.tally, env.time);
    return;
  }
  const p = (def.params ?? {}) as { ring?: string; sigil?: string; ember?: string; broken?: boolean };
  const { ctx, theme, time } = env;
  const broken = !!p.broken;
  const ring = resolveColor(p.ring, theme, broken ? '#584f46' : '#c8763a');
  const sigil = resolveColor(p.sigil, theme, broken ? '#463f38' : '#ffb066');
  const ember = resolveColor(p.ember, theme, '#ff9a50');
  for (const o of group) {
    const seed = ((o.pos.x * 17 + o.pos.y * 5) | 0) >>> 0;
    const R = o.radius;
    const pulse = broken ? 0 : 0.5 + 0.5 * Math.sin(time * 2.6 + seed * 0.13);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // Scorched pan under the sigil.
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = shade(ring, -0.7);
    ctx.beginPath(); ctx.ellipse(0, 0, R * 1.2, R * 0.98, 0, 0, Math.PI * 2); ctx.fill();
    // Twin rune rings — the dashed binding orbits while the seal lives.
    ctx.globalAlpha = broken ? 0.5 : 0.7 + 0.25 * pulse;
    ctx.strokeStyle = ring; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 6]); ctx.lineDashOffset = broken ? 0 : -time * 9;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.76, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // The bound star — five or six points, no two rites alike.
    const n = 5 + (seed % 2);
    const rot = hash01(seed, 7) * Math.PI * 2;
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * Math.PI * 2;
      pts.push({ x: Math.cos(a) * R * 0.72, y: Math.sin(a) * R * 0.72 });
    }
    ctx.strokeStyle = sigil; ctx.lineWidth = 1.8;
    ctx.globalAlpha = broken ? 0.4 : 0.55 + 0.35 * pulse;
    ctx.beginPath();
    if (n === 5) {
      for (let k = 0; k <= 5; k++) { const pt = pts[[0, 2, 4, 1, 3][k % 5]]; if (k === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); }
    } else {
      for (const tri of [[0, 2, 4], [1, 3, 5]]) {
        ctx.moveTo(pts[tri[0]].x, pts[tri[0]].y);
        ctx.lineTo(pts[tri[1]].x, pts[tri[1]].y);
        ctx.lineTo(pts[tri[2]].x, pts[tri[2]].y);
        ctx.closePath();
      }
    }
    ctx.stroke();
    if (broken) {
      // Cracked through: two dead fracture strokes across the face.
      ctx.strokeStyle = shade(ring, -0.3); ctx.lineWidth = 2.2; ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(-R * 0.9, -R * 0.28); ctx.lineTo(-R * 0.2, 0); ctx.lineTo(R * 0.85, R * 0.4);
      ctx.moveTo(-R * 0.35, R * 0.8); ctx.lineTo(0, R * 0.1); ctx.lineTo(R * 0.3, -R * 0.85);
      ctx.stroke();
      // The heart, gone dark.
      ctx.globalAlpha = 0.8; ctx.fillStyle = shade(ring, -0.75);
      ctx.beginPath(); ctx.arc(0, 0, R * 0.2, 0, Math.PI * 2); ctx.fill();
    } else {
      // The ember heart, breathing.
      const hg = ctx.createRadialGradient(0, 0, R * 0.04, 0, 0, R * 0.4);
      hg.addColorStop(0, withAlpha(ember, 0.85));
      hg.addColorStop(1, withAlpha(ember, 0));
      ctx.globalAlpha = 0.55 + 0.4 * pulse;
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(0, 0, R * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = ember;
      ctx.beginPath(); ctx.arc(0, 0, R * (0.09 + 0.03 * pulse), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
};

/** Structure doors — closed bar / swung open / splintered stubs. */
const door: GroupPainter = (env, group, def) => {
  const { ctx } = env;
  const motion = doorMotion(env.world);
  const { swingAngle = 1.42 } = (def.params ?? {}) as { swingAngle?: number };
  for (const o of group) {
    const d = o.door;
    const normal = o.dir ?? 0;
    const along = normal + Math.PI / 2;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(along);
    const span = o.radius * 2;
    const t = d ? (motion?.get(d.id) ?? 1) : 1;
    if (d?.broken) {
      ctx.fillStyle = '#4a3620';
      ctx.fillRect(-span / 2, -5, span * 0.18, 10);
      ctx.fillRect(span / 2 - span * 0.18, -5, span * 0.18, 10);
      ctx.strokeStyle = '#2c2013';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-span / 2, -5, span * 0.18, 10);
      ctx.strokeRect(span / 2 - span * 0.18, -5, span * 0.18, 10);
      if (t < 1) {
        ctx.globalAlpha *= 1 - t * t;
        for (let i = 0; i < 5; i++) {
          const side = i % 2 ? 1 : -1;
          ctx.save();
          ctx.translate((i - 2) * span * (0.13 + t * 0.055), side * t * (9 + i * 2) - 9 * Math.sin(Math.PI * t));
          ctx.rotate(side * t * (1.6 + i * 0.4));
          ctx.fillStyle = i % 2 ? '#a47c49' : '#74522e';
          ctx.beginPath(); ctx.moveTo(-span * 0.07, -3); ctx.lineTo(span * 0.07, -1);
          ctx.lineTo(span * 0.03, 3); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }
    } else {
      ctx.fillStyle = '#3a2c18';
      ctx.fillRect(-span / 2 - 3, -7, 6, 14);
      ctx.fillRect(span / 2 - 3, -7, 6, 14);
      ctx.translate(-span / 2, 0);
      if (d?.open) ctx.rotate((d.swing ?? 1) * swingAngle * t * (2 - t));
      ctx.translate(span / 2, 0);
      ctx.fillStyle = '#5a4426';
      ctx.fillRect(-span / 2, -6, span, 12);
      ctx.strokeStyle = '#2c2013';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-span / 2, -6, span, 12);
      ctx.strokeStyle = '#3a2c18';
      ctx.lineWidth = 1;
      for (let x = -span / 2 + span / 5; x < span / 2; x += span / 5) {
        ctx.beginPath(); ctx.moveTo(x, -6); ctx.lineTo(x, 6); ctx.stroke();
      }
      ctx.strokeStyle = '#8a8f9a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-span / 2 + 3, 0); ctx.lineTo(span / 2 - 3, 0); ctx.stroke();
      if (d?.mode === 'switched' && !d.open) {
        ctx.fillStyle = '#cb9953';
        ctx.fillRect(span * 0.23, -7, 4, 14);
      }
    }
    ctx.restore();
  }
};

export interface BreachParams {
  /** The molten tear color. */
  edge?: ColorSpec;
  /** Charred crust-stone color heaved up round the wound (default a scorched
   *  take on the biome's own rock). */
  rock?: ColorSpec;
  /** Crust-stone material (default 'ember' — cracked skin over inner glow). */
  material?: string;
  /** The underworld black at the center. */
  throat?: ColorSpec;
  /** Approximate radiating ground-crack count (default 5). */
  cracks?: number;
  /** Rising ember motes (default on; pass null-ish color off via 0 count). */
  motes?: { color?: ColorSpec; count?: number };
  label?: string;
}

/** THE BREACH — the torn way into the Underworld, drawn like a wound the
 *  ground can't close: a form-rolled tear over a molten under-rim, heaved
 *  ember-crusted slag stones, ground cracks radiating heat-light, and embers
 *  forever drifting up out of the dark. Dwell at the lip to cross. */
const breach: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as BreachParams;
  const { ctx, theme, time } = env;
  const edge = resolveColor(p.edge, theme, '#d84a2a');
  const throatCol = resolveColor(p.throat, theme, '#0a0508');
  const rockBase = p.rock ? resolveColor(p.rock, theme) : shade(resolveColor('theme:obstacle', theme, '#4a4442'), -0.35);
  const rockRamp = rampOf(rockBase, materialOf(p.material ?? 'ember'));
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    const r = o.radius;
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.8 + seed * 0.1);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // Scorch halo: the ground round the wound burnt bare.
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = shade(throatCol, 0.12);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.45, r * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Radiating ground cracks, lit from below and breathing with the pulse.
    const crackN = Math.max(0, Math.round((p.cracks ?? 5) * (0.7 + hash01(seed, 11) * 0.6)));
    ctx.lineCap = 'round';
    for (let i = 0; i < crackN; i++) {
      const a0 = hash01(i, seed + 17) * Math.PI * 2;
      let x = Math.cos(a0) * r * 0.72, y = Math.sin(a0) * r * 0.62;
      let ang = a0;
      ctx.strokeStyle = withAlpha(edge, 0.24 + 0.3 * pulse * hash01(i, seed + 19));
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const segs = 2 + (i % 2);
      for (let s = 0; s < segs; s++) {
        ang += (hash01(i * 3 + s, seed + 23) - 0.5) * 1.1;
        x += Math.cos(ang) * r * (0.3 + hash01(s, seed + 29) * 0.2);
        y += Math.sin(ang) * r * (0.24 + hash01(s, seed + 31) * 0.16);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // The TEAR: a form-rolled ragged polygon — no two breaches rip alike.
    const verts = 8 + (seed % 4);
    const rim: { x: number; y: number }[] = [];
    for (let i = 0; i < verts; i++) {
      const a = (i / verts) * Math.PI * 2;
      const rr = r * (0.62 + hash01(i, seed + 37) * 0.36);
      rim.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr * 0.72 });
    }
    const tracePath = () => {
      ctx.beginPath();
      rim.forEach((v, i) => { if (i === 0) ctx.moveTo(v.x, v.y); else ctx.lineTo(v.x, v.y); });
      ctx.closePath();
    };
    // Molten under-rim first: the wound's heat bleeding past its lip.
    tracePath();
    ctx.strokeStyle = withAlpha(edge, 0.3 + 0.25 * pulse);
    ctx.lineWidth = 6 + pulse * 3;
    ctx.stroke();
    // The drop itself: a depth gradient falling to underworld black.
    const dg = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r * 0.9);
    dg.addColorStop(0, throatCol);
    dg.addColorStop(0.62, throatCol);
    dg.addColorStop(1, shade(edge, -0.55));
    tracePath();
    ctx.fillStyle = dg;
    ctx.fill();
    // The living edge: bright tear-line, pulsing.
    tracePath();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.6 + pulse * 1.8;
    ctx.globalAlpha = 0.55 + 0.4 * pulse;
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Heaved slag stones crusting the rim — ember-cracked, form-rolled.
    const stoneN = 2 + (seed % 3);
    for (let i = 0; i < stoneN; i++) {
      const a = hash01(i, seed + 43) * Math.PI * 2;
      const d = r * (0.86 + hash01(i, seed + 47) * 0.22);
      drawRockBody(ctx, {
        cx: Math.cos(a) * d, cy: Math.sin(a) * d * 0.74,
        r: r * (0.16 + hash01(i, seed + 53) * 0.12),
        seed: seed + i * 11 + 5, squash: 0.9,
      }, rockRamp, withAlpha(rockRamp.outline, 0.9), 1.1, false);
      // Each stone's wound-side face catches the glow.
      ctx.fillStyle = withAlpha(edge, 0.16 + 0.14 * pulse);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d * 0.88, Math.sin(a) * d * 0.64, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    // The molten heart, breathing under everything that fell in.
    ctx.globalAlpha = 0.18 + 0.2 * pulse;
    const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.42);
    hg.addColorStop(0, shade(edge, 0.25));
    hg.addColorStop(1, withAlpha(edge, 0));
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    // Embers drifting up out of the dark, forever.
    const moteN = p.motes?.count ?? 5;
    const moteCol = resolveColor(p.motes?.color, theme, shade(edge, 0.3));
    for (let i = 0; i < moteN; i++) {
      const cyc = (time * (0.16 + hash01(i, seed + 61) * 0.12) + hash01(i, seed + 67)) % 1;
      const mx = (hash01(i, seed + 71) - 0.5) * r * 1.1 + Math.sin(time * 1.7 + i * 2.3) * r * 0.06;
      const my = r * 0.5 - cyc * r * 1.6;
      ctx.globalAlpha = (1 - cyc) * 0.7;
      ctx.fillStyle = moteCol;
      ctx.beginPath();
      ctx.arc(mx, my, 1 + (1 - cyc) * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (p.label) {
      ctx.textAlign = 'center';
      ctx.font = '9px Verdana';
      ctx.fillStyle = '#d88a6a';
      ctx.fillText(p.label, 0, r + 14);
    }
    ctx.restore();
  }
};

/** The Voyage's streamed coastline blobs, biome-tinted with a surf rim. */
const landmass: GroupPainter = (env, group) => {
  const { ctx } = env;
  for (const o of group) {
    const bi = o.land ? BIOMES[o.land.biome] : undefined;
    const fill = o.land?.bridge ? '#b8a06a' : (bi?.mapColor ?? '#7a9a5a');
    const variant=Math.floor(hash01(o.pos.x,o.pos.y)*8), bridge=!!o.land?.bridge;
    const radius=Math.max(20,Math.min(144,Math.round(o.radius/8)*8)), half=Math.ceil(radius*1.09);
    const sprite=baked(`coast|${fill}|${bridge}|${variant}|${radius}`,half*2,half*2,c=>{
      const seed=variant*137+29, r=radius;
      // The surf stays within a few pixels of the sampled blocking edge.
      const coast=(scale:number) => {
        c.beginPath();
        for(let i=0;i<25;i++) {
          const a=i*Math.PI*2/25,d=r*(.96+.04*hash01(seed,i))*scale;
          if(i) c.lineTo(Math.cos(a)*d,Math.sin(a)*d); else c.moveTo(Math.cos(a)*d,Math.sin(a)*d);
        }
        c.closePath();
      };
      coast(1.04); c.fillStyle=withAlpha('#b7d3c6',.58); c.fill();
      coast(1); c.fillStyle=propSurface(c,fill,bridge?'wood':'earth',r); c.fill(); c.save(); c.clip();
      if(bridge) plankTop(c,-r,-r*.52,2*r,r*1.04,fill,seed,5);
      else {
        for(let i=0;i<14;i++) {
          const band=i%2, a=(band*Math.PI+.42+hash01(seed,i+44)*1.32);
          const d=r*(.60+.40*hash01(seed,i+72)), size=r*(.12+.18*hash01(seed,i+98));
          fieldStone(c,Math.cos(a)*d,Math.sin(a)*d,size,size*.65,mix(fill,'#827d6e',.44),seed+i);
        }
        for(let i=0;i<9;i++) {
          const a=hash01(seed,60+i)*Math.PI*2,d=r*.79*Math.sqrt(hash01(seed,81+i));
          const x=d*Math.cos(a),y=d*Math.sin(a);
          c.fillStyle=withAlpha(shade(fill,-.38),.57);
          c.beginPath(); c.moveTo(x-r*.17,y); c.quadraticCurveTo(x-r*.09,y-r*.15,x,y-r*.10);
          c.quadraticCurveTo(x+r*.04,y-r*.20,x+r*.13,y-r*.08); c.lineTo(x+r*.20,y); c.fill();
        }
      }
      c.restore();
    });
    const reach=half*o.radius/radius;
    ctx.drawImage(sprite,o.pos.x-reach,o.pos.y-reach,reach*2,reach*2);
  }
};

/** A Voyage island's guiding beacon: pulsing pillar of its own tint + name. */
const beacon: GroupPainter = (env, group) => {
  const { ctx, time } = env;
  for (const o of group) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + o.pos.x * 0.01);
    const col = o.adorn ?? '#7fd0ff';
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    drawGlow(ctx, 0, 0, 46 + pulse * 10, col, 0.22 + 0.1 * pulse);
    drawCutStone(ctx, 9, 0.60, 2.5, '#635c4e');
    ctx.fillStyle = propSurface(ctx, '#6a5036', 'wood', 18);
    ctx.fillRect(-2.5, -34, 5, 34);
    ctx.fillStyle = '#514939';
    ctx.fillRect(-6, -33, 12, 2.6);
    drawGlow(ctx, 0, -38, 16 + pulse * 3, col, 0.55);
    drawCrystalFace(ctx, 0, -38, 4.8, 6 + pulse, col);
    if (o.label) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px Verdana';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(o.label, 0, 24);
      ctx.fillStyle = '#d8ecf4';
      ctx.fillText(o.label, 0, 24);
    }
    ctx.restore();
  }
};

/** The SURVEY SPIRE (the 'beacon' zone objective): a stepped stone plinth, a
 *  tapered needle, and the scrying gem at its tip. One painter, two dressings:
 *  `lit: false` is the dormant monument (a slow dull glint — something sleeps
 *  in the stone); `lit: true` blazes — halo breathing wide, a light shaft up
 *  the needle, spark motes ringing the tip. The engine swaps the doodad KIND
 *  (survey_spire → survey_spire_lit) at full charge; both kinds land here. */
const surveySpire: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { stone?: ColorSpec; gem?: ColorSpec; lit?: boolean };
  const { ctx, theme, time } = env;
  const stone = resolveColor(p.stone, theme, '#646c7a');
  const gem = resolveColor(p.gem, theme, '#8fd4ff');
  for (const o of group) {
    const r = o.radius;
    const pulse = p.lit
      ? 0.55 + 0.45 * Math.sin(time * 3.1 + o.pos.x * 0.013)
      : 0.35 + 0.25 * Math.sin(time * 1.1 + o.pos.x * 0.013);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // Diffuse spill on the stone and a small, brighter source at the crown.
    if (p.lit) {
      drawGlow(ctx, 0, 0, r * 2.8, gem, .23 + pulse * .11);
    }
    drawCutStone(ctx,r,.66,r*.26,stone);
    ctx.save(); ctx.translate(0,-r*.20);
    drawCutStone(ctx,r*.72,.68,r*.18,shade(stone,.12)); ctx.restore();
    // The needle: a tall taper up-screen, lit on its left face.
    const h = r * 2.9;
    ctx.fillStyle = propSurface(ctx, stone, 'stone', r*2);
    ctx.strokeStyle = shade(stone,-.56); ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -h); ctx.lineTo(r * 0.30, -r * 0.2); ctx.lineTo(-r * 0.30, -r * 0.2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = shade(stone, 0.45);
    ctx.beginPath();
    ctx.moveTo(0, -h); ctx.lineTo(-r * 0.30, -r * 0.2); ctx.lineTo(-r * 0.06, -r * 0.2);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    // Rune seams up the taper — they catch the gem's tint as it wakes.
    ctx.strokeStyle = withAlpha(gem, p.lit ? 0.5 + 0.4 * pulse : 0.25 + 0.2 * pulse);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.92); ctx.lineTo(0, -r * 0.3);
    ctx.moveTo(-r * 0.12, -h * 0.55); ctx.lineTo(r * 0.12, -h * 0.55);
    ctx.moveTo(-r * 0.09, -h * 0.34); ctx.lineTo(r * 0.09, -h * 0.34);
    ctx.stroke();
    // The scrying gem at the tip.
    const gr = r * (p.lit ? 0.34 : 0.26) + pulse * r * 0.08;
    if (p.lit) {
      drawGlow(ctx,0,-h,gr*3.2,gem,.4+.25*pulse);
      // Spark motes ringing the tip.
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = gem;
      for (let k = 0; k < 3; k++) {
        const a = time * 1.7 + k * (Math.PI * 2 / 3) + o.pos.y * 0.01;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * gr * 3.1, -h + Math.sin(a) * gr * 1.6, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = p.lit ? 0.95 : 0.5 + 0.3 * pulse;
    drawCrystalFace(ctx,0,-h,gr,gr*1.4,gem);
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

/** SOMEONE BUILT A SNOWMAN — two stacked snowballs from above, coal eyes
 *  toward the facing, stick arms akimbo. Winter's most important doodad. */
const snowman: GroupPainter = (env, group) => {
  const { ctx } = env;
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // Base ball, then the head overlapping forward.
    for (const [f, off] of [[1, -0.15], [0.62, 0.3]] as const) {
      const R = r * f;
      const cx = r * off;
      const g = ctx.createRadialGradient(cx - R * 0.3, -R * 0.3, R * 0.15, cx, 0, R * 1.25);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.7, '#dfe9f0');
      g.addColorStop(1, '#b8c9d6');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, 0, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,110,128,0.55)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    // Stick arms off the base ball.
    ctx.strokeStyle = '#4a3826';
    ctx.lineWidth = Math.max(1.5, r * 0.09);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, side * r * 0.8);
      ctx.lineTo(-r * 0.5, side * r * 1.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.38, side * r * 1.2);
      ctx.lineTo(-r * 0.55, side * r * 1.1);
      ctx.stroke();
    }
    // Coal eyes + the carrot, looking wherever it was left looking.
    ctx.fillStyle = '#1a1c22';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(r * 0.7, side * r * 0.2, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e08a3a';
    ctx.beginPath();
    ctx.moveTo(r * 0.88, -r * 0.05);
    ctx.lineTo(r * 1.18, 0);
    ctx.lineTo(r * 0.88, r * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
};

/** A fingerboard SIGNPOST: post + two weathered boards pointing old ways. */
const serviceSign: GroupPainter = (env, group, def) => {
  const p = def.params ?? {}, { ctx } = env;
  for (const o of group) {
    const r = o.radius, x = o.pos.x, y = o.pos.y;
    ctx.save(); ctx.fillStyle = '#423328'; ctx.fillRect(x - 3, y - r, 6, r * 2);
    ctx.fillStyle = '#211f27'; ctx.fillRect(x - r, y - r, r * 2, r * 1.5);
    ctx.strokeStyle = String(p.color ?? '#dbc59a'); ctx.lineWidth = 1.5; ctx.strokeRect(x - r, y - r, r * 2, r * 1.5);
    ctx.fillStyle = ctx.strokeStyle; ctx.font = `bold ${r}px Verdana`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(p.glyph ?? '◆'), x, y - r * .25); ctx.restore();
    if (Math.hypot(env.world.player.pos.x - x, env.world.player.pos.y - y) < Number(p.labelRadius ?? 280)) {
      env.labelSink?.(o, o.pos, x, y - r - 10, String(p.name ?? ''), String(p.color ?? '#dbc59a'), { font: 'bold 12px Verdana', stroke: true });
    }
  }
};

const signpost: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { wood?: ColorSpec };
  const { ctx, theme } = env;
  const wood = resolveColor(p.wood, theme, '#6a5236');
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // The post's top-down footprint + boards fanned at heights we imagine.
    ctx.fillStyle = shade(wood, -0.25);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    for (const [ang, len, tone] of [[0.35, 1.35, 0.12], [2.6, 1.1, -0.05]] as const) {
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = propSurface(ctx, shade(wood, tone), 'wood', r);
      ctx.fillRect(0, -r * 0.16, r * len, r * 0.32);
      ctx.strokeStyle = withAlpha(shade(wood, -0.4), 0.8);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(0, -r * 0.16, r * len, r * 0.32);
      // The pointed tip.
      ctx.fillStyle = propSurface(ctx, shade(wood, tone), 'wood', r);
      ctx.beginPath();
      ctx.moveTo(r * len, -r * 0.16);
      ctx.lineTo(r * (len + 0.22), 0);
      ctx.lineTo(r * len, r * 0.16);
      ctx.closePath();
      ctx.fill();
      // Faded lettering scratches.
      ctx.strokeStyle = withAlpha('#1c140c', 0.5);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(r * 0.2, 0); ctx.lineTo(r * (len - 0.15), 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
};

/** Cut billets rest across the two short sleepers that keep them off the mud. */
const splitWoodStack: GroupPainter = ({ ctx, theme }, group, def) => {
  const p = (def.params ?? {}) as {
    wood?: ColorSpec;
  };
  const wood = resolveColor(p.wood, theme, '#725239');
  for (const o of group) {
    const r = o.radius, seed = Math.floor(hash01(o.pos.x, o.pos.y) * 65536);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    for (const x of [-.63, .62]) {
      ctx.save();
      ctx.translate(x * r, r * .12);
      ctx.rotate(1.48);
      fallenTimber(ctx, r * .65, r * .12, shade(wood, -.24), seed);
      ctx.restore();
    }
    for (const [i, y] of [-.51, -.12, .34, .04].entries()) {
      ctx.save();
      ctx.translate(r * (hash01(seed, i) - .5) * .21, r * y);
      ctx.rotate((hash01(i, seed + 6) - .5) * .18);
      fallenTimber(ctx, r * (1.04 - .06 * i), r * (i === 3 ? .17 : .21), shade(wood, (i - 1) * .054), seed + i);
      ctx.restore();
    }
    ctx.restore();
  }
};

/** Bundled charges with the round ends facing out. */
const firewoodPile: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { wood?: ColorSpec };
  const { ctx, theme } = env;
  const wood = resolveColor(p.wood, theme, '#7a5a34');
  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 7 + o.pos.y * 3) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // Two courses of log ends (circles with ring + split-line).
    let i = 0;
    for (const [row, count] of [[0, 4], [1, 3]] as const) {
      for (let k = 0; k < count; k++) {
        const lr = r * (0.26 + hash01(i, seed) * 0.06);
        const x = (k - (count - 1) / 2) * r * 0.52;
        const y = (row - 0.5) * r * 0.5;
        ctx.fillStyle = shade(wood, hash01(i, seed + 3) * 0.16 - 0.05);
        ctx.beginPath();
        ctx.arc(x, y, lr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = withAlpha(shade(wood, -0.45), 0.85);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // Growth ring + split.
        ctx.strokeStyle = withAlpha(shade(wood, -0.3), 0.6);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, lr * 0.55, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - lr * 0.8, y);
        ctx.lineTo(x + lr * 0.8, y);
        ctx.stroke();
        i++;
      }
    }
    ctx.restore();
  }
};

/** THE TOWN FOUNTAIN — ringed stone basin, living water, a soft sparkle. */
const fountain: GroupPainter = (env, group) => {
  const { ctx, time } = env;
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // Outer rim → walk ledge → water.
    drawCutStone(ctx, r * 1.10, 0.96, r * 0.14, '#5c564a');
    ctx.fillStyle = propSurface(ctx, '#5c564a', 'stone', r);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2e2a22';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#6c6656';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = propSurface(ctx, '#28536a', 'ice', r);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2); ctx.fill();
    // Center plinth + upwelling shimmer rings.
    drawGlow(ctx, 0, 0, r * 0.42, '#9dccdd', 0.28);
    ctx.fillStyle = '#565044';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = withAlpha('#bfe8f4', 0.5);
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 2; k++) {
      const rr = ((time * 0.35 + k * 0.5) % 1) * r * 0.44 + r * 0.18;
      ctx.globalAlpha = 0.5 * (1 - (rr - r * 0.18) / (r * 0.48));
      ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const seed = Math.floor(hash01(o.pos.x, o.pos.y, 81) * 65536);
    const beat = surfaceBeat(time, seed, 'water');
    if (beat >= 0) {
      const a = surfaceSeat(time, seed, 'water', 7) * 2.4;
      surfaceGlint(ctx, Math.cos(a)*r*.43, Math.sin(a)*r*.37, r*.18, '#dff8ff', beat);
    }
    ctx.restore();
  }
};

/** A village WELL: stone ring over the dark shaft, crossbar + bucket rope. */
const well: GroupPainter = (env, group) => {
  const { ctx } = env;
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    ctx.scale(1, 0.9);
    drawCutStone(ctx, r * 1.06, 0.98, r * 0.18, '#726b5e');
    // Stone segmenting.
    ctx.strokeStyle = withAlpha('#2c2822', 0.6);
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = '#060a10';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.fill();
    // Crossbar + the rope into the dark.
    drawSlabCourse(ctx, -r * 0.9, -r * 0.26, r * 0.24, r * 0.55, r * 0.08, '#604c35', 'wood');
    drawSlabCourse(ctx, r * 0.66, -r * 0.26, r * 0.24, r * 0.55, r * 0.08, '#604c35', 'wood');
    ctx.strokeStyle = propSurface(ctx, '#7a5e3e', 'wood', r);
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.beginPath(); ctx.moveTo(-r * 1.05, 0); ctx.lineTo(r * 1.05, 0); ctx.stroke();
    ctx.strokeStyle = '#8a7a5c';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.18, r * 0.3); ctx.stroke();
    ctx.restore();
  }
};

/** A LANTERN POST — the town's standing warmth (light layer carries the glow). */
const lanternPost: GroupPainter = (env, group) => {
  const { ctx, time } = env;
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // The warm pool the lamp throws (the light layer amplifies at night).
    const flick = 0.9 + 0.1 * Math.sin(time * 6 + o.pos.x);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.6 * flick);
    g.addColorStop(0, withAlpha('#ffd898', 0.22));
    g.addColorStop(1, withAlpha('#ffd898', 0));
    ctx.fillStyle = g;
    ctx.fillRect(-r * 2.8, -r * 2.8, r * 5.6, r * 5.6);
    // Post base + arm + the lamp box.
    ctx.fillStyle = '#2e2a26';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2e2a26';
    ctx.lineWidth = Math.max(2, r * 0.18);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.75, -r * 0.4); ctx.stroke();
    ctx.fillStyle = '#3a342c';
    ctx.fillRect(r * 0.55, -r * 0.62, r * 0.42, r * 0.46);
    ctx.fillStyle = `rgba(255,220,150,${0.75 + 0.25 * Math.sin(time * 6 + o.pos.x)})`;
    ctx.fillRect(r * 0.62, -r * 0.55, r * 0.28, r * 0.32);
    ctx.restore();
  }
};

/** A BENCH: two worn planks on stone feet. */
const bench: GroupPainter = (env, group, def) => {
  const { ctx, theme } = env;
  const p=(def.params ?? {}) as { wood?:ColorSpec };
  const wood=resolveColor(p.wood,theme,'#786246');
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    ctx.fillStyle = shade(wood,-.36);
    ctx.fillRect(-r * 0.95, -r * 0.42, r * 0.24, r * 0.84);
    ctx.fillRect(r * 0.71, -r * 0.42, r * 0.24, r * 0.84);
    for (const off of [-0.18, 0.14]) {
      plankTop(ctx,-r,r*off,r*2,r*.27,wood,o.pos.x+off,1);
    }
    ctx.restore();
  }
};

/** A MARKET STALL: trader's table under a striped awning. */
const marketStall: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { stripe?: ColorSpec };
  const { ctx, theme } = env;
  const stripe = resolveColor(p.stripe, theme, '#a84a3a');
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // The table peeking out front.
    ctx.fillStyle = '#5c4a32';
    ctx.fillRect(r * 0.3, -r * 0.7, r * 0.55, r * 1.4);
    // The awning: striped canopy with a scalloped front edge.
    const stripes = 5;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 ? '#e8dcc2' : stripe;
      ctx.fillRect(-r * 0.9, -r * 0.85 + (i / stripes) * r * 1.7, r * 1.1, r * 1.7 / stripes + 0.5);
    }
    ctx.strokeStyle = withAlpha('#2c2013', 0.8);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-r * 0.9, -r * 0.85, r * 1.1, r * 1.7);
    // Scallops on the leading edge.
    ctx.fillStyle = stripe;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(r * 0.2, -r * 0.85 + (i + 0.5) * r * 0.425, r * 0.1, -Math.PI / 2, Math.PI / 2);
      ctx.fill();
    }
    ctx.restore();
  }
};

/** A BROKEN CART: tilted bed, spilled boards, one wheel off and resting. */
const brokenCart: GroupPainter = (env, group) => {
  const { ctx } = env;
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate((o.rot ?? 0) + 0.22); // always slumped a little off-true
    // The bed.
    ctx.fillStyle = '#5a4630';
    ctx.fillRect(-r * 0.8, -r * 0.5, r * 1.6, r);
    ctx.strokeStyle = '#2c2013';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-r * 0.8, -r * 0.5, r * 1.6, r);
    for (let x = -r * 0.5; x < r * 0.8; x += r * 0.32) {
      ctx.beginPath(); ctx.moveTo(x, -r * 0.5); ctx.lineTo(x, r * 0.5); ctx.stroke();
    }
    // The surviving wheel + the one that rolled off.
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = Math.max(2, r * 0.12);
    ctx.beginPath(); ctx.arc(-r * 0.85, r * 0.35, r * 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 1.05, r * 0.55, r * 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.75, r * 0.25); ctx.lineTo(r * 1.35, r * 0.85);
    ctx.moveTo(r * 1.35, r * 0.25); ctx.lineTo(r * 0.75, r * 0.85);
    ctx.stroke();
    // A spilled board.
    ctx.fillStyle = '#4c3a26';
    ctx.save();
    ctx.rotate(-0.5);
    ctx.fillRect(-r * 1.15, r * 0.4, r * 0.7, r * 0.16);
    ctx.restore();
    ctx.restore();
  }
};

/** THE PLAGUE CART: the dead-cart stalled mid-round — a heaped dray under
 *  sagging canvas, rope-lashed, one limp arm past the sideboard and flies
 *  for a halo. The Corpse Wagon made scenery; struck, its load spills
 *  (BrittleSpec.corpses in data/formations.ts). */
const plagueCart: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { wood?: ColorSpec; cloth?: ColorSpec; flesh?: ColorSpec };
  const { ctx, theme } = env;
  const wood = resolveColor(p.wood, theme, '#54422c');
  const cloth = resolveColor(p.cloth, theme, '#6e6650');
  const flesh = resolveColor(p.flesh, theme, '#9a8a72');
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate((o.rot ?? 0) + 0.1); // settled a hair off-true, axle-deep
    // The bed — longer and heavier than a market dray.
    ctx.fillStyle = wood;
    ctx.fillRect(-r * 0.95, -r * 0.52, r * 1.9, r * 1.04);
    ctx.strokeStyle = '#2a2012';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-r * 0.95, -r * 0.52, r * 1.9, r * 1.04);
    // Both wheels still on — it was working right up until it wasn't.
    ctx.strokeStyle = '#382a1a';
    ctx.lineWidth = Math.max(2, r * 0.13);
    ctx.beginPath(); ctx.arc(-r * 0.55, r * 0.62, r * 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 0.55, r * 0.62, r * 0.3, 0, Math.PI * 2); ctx.stroke();
    // Yoke poles, dropped and waiting for a horse that bolted.
    ctx.lineWidth = Math.max(1.5, r * 0.08);
    ctx.beginPath(); ctx.moveTo(r * 0.95, -r * 0.3); ctx.lineTo(r * 1.55, -r * 0.12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r * 0.95, r * 0.3); ctx.lineTo(r * 1.55, r * 0.42); ctx.stroke();
    // The LOAD: canvas humped in two swells over whatever it keeps.
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 0.05, r * 0.52, r * 0.42, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.32, 0, r * 0.46, r * 0.38, -0.1, 0, Math.PI * 2);
    ctx.fill();
    // Rope lashings biting into the canvas.
    ctx.strokeStyle = withAlpha('#c8b488', 0.55);
    ctx.lineWidth = Math.max(1, r * 0.05);
    for (const x of [-r * 0.55, -r * 0.05, r * 0.45]) {
      ctx.beginPath(); ctx.moveTo(x, -r * 0.48); ctx.lineTo(x + r * 0.1, r * 0.48); ctx.stroke();
    }
    // One limp arm past the sideboard — the load is what you think it is.
    ctx.strokeStyle = flesh;
    ctx.lineWidth = Math.max(2, r * 0.11);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, r * 0.3);
    ctx.quadraticCurveTo(-r * 0.85, r * 0.55, -r * 0.8, r * 0.82);
    ctx.stroke();
    ctx.lineCap = 'butt';
    // Flies — a sparse standing halo (deterministic; bakes stay stable).
    ctx.fillStyle = withAlpha('#1a1610', 0.7);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + 0.6;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.8, -r * 0.35 + Math.sin(a) * r * 0.3, Math.max(1, r * 0.045), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
};

/** THE SHALLOW GRAVE: a fresh-turned mound, a half-sunk marker plank, one
 *  bone breaking the soil — brittle; the earth gives up its dead. */
const shallowGraveHalf = (o: Doodad): number => Math.ceil(o.radius * 1.25) + 4;
const shallowGrave: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { soil?: ColorSpec; plank?: ColorSpec; bone?: ColorSpec };
  const { theme } = env;
  const soil = resolveColor(p.soil, theme, '#4c4030');
  const plank = resolveColor(p.plank, theme, '#6a5638');
  const bone = resolveColor(p.bone, theme, '#cfc4a8');
  paintCachedDoodadGroup(env, group, def, shallowGraveHalf, (ctx, o) => {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    const seed=Math.floor(hash01(o.pos.x,o.pos.y)*65536);
    drawEarthwork(ctx, r, seed, 'turned', soil, mix(soil, plank, .55), theme.floor);
    // Split, hand-nailed offcuts form a leaning marker at the head.
    ctx.save();
    ctx.translate(-r * .91, -r * .06);
    ctx.rotate(-.17);
    ctx.scale(r, r);
    ctx.fillStyle = propSurface(ctx, plank, 'wood', 1);
    ctx.beginPath(); ctx.moveTo(-.085,.09); ctx.lineTo(-.12,-.88);
    ctx.lineTo(-.04,-.84); ctx.lineTo(.013,-.96); ctx.lineTo(.105,-.91);
    ctx.lineTo(.076,.04); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(plank,.29); ctx.lineWidth = .032;
    ctx.beginPath(); ctx.moveTo(-.079,-.79); ctx.lineTo(-.044,-.21); ctx.stroke();
    ctx.fillStyle = shade(plank,.13);
    ctx.beginPath(); ctx.moveTo(-.34,-.62); ctx.lineTo(.33,-.71); ctx.lineTo(.30,-.56);
    ctx.lineTo(-.31,-.48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(plank,-.60); ctx.fillRect(-.021,-.62,.062,.055);
    ctx.restore();
    // One bone the soil failed to keep.
    ctx.translate(r*.43,r*.05);ctx.rotate(.39);knuckledBone(ctx,r*.52,bone);
    ctx.restore();
  });
};

/** The SCARECROW: cross-frame, straw head, a coat the wind never fills. */
const scarecrow: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { coat?: ColorSpec };
  const { ctx, theme, time } = env;
  const coat = resolveColor(p.coat, theme, '#5a4a5e');
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // Cross arms + the coat draped square.
    ctx.strokeStyle = '#4a3826';
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-r * 1.1, 0); ctx.lineTo(r * 1.1, 0); ctx.stroke();
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, -r * 0.14);
    ctx.lineTo(r * 0.85, -r * 0.14);
    ctx.lineTo(r * 0.55, r * 0.5);
    ctx.lineTo(-r * 0.55, r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha('#241c26', 0.8);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Straw head + hat brim; a few straws poking loose, twitching.
    ctx.fillStyle = '#c8a85c';
    ctx.beginPath(); ctx.arc(0, -r * 0.3, r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6c34';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.4 + Math.sin(time * 2 + i) * 0.06;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.28, -r * 0.3 + Math.sin(a) * r * 0.28);
      ctx.lineTo(Math.cos(a) * r * 0.48, -r * 0.3 + Math.sin(a) * r * 0.48);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3a2e1c';
    ctx.lineWidth = Math.max(1.5, r * 0.1);
    ctx.beginPath(); ctx.arc(0, -r * 0.3, r * 0.38, -Math.PI * 0.95, -Math.PI * 0.05); ctx.stroke();
    ctx.restore();
  }
};

/** Cut hay gathered into a bound sheaf. */
const hayBale: GroupPainter = ({ ctx, theme }, group, def) => {
  const p = (def.params ?? {}) as {
    straw?: ColorSpec;
    cord?: ColorSpec;
  };
  const straw = resolveColor(p.straw, theme, '#ba995a'), cord = resolveColor(p.cord, theme, '#886c42');
  for (const o of group) {
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    drawBoundSheaf(ctx, o.radius, Math.floor(hash01(o.pos.x, o.pos.y) * 65536), straw, cord);
    ctx.restore();
  }
};

/** Clay POTS huddled together (markets, crypts, kitchens of the dead). */
const potClusterHalf = (o: Doodad): number => Math.ceil(o.radius * 1.25) + 4;
const potCluster: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as {
    clay?: ColorSpec; material?: string; lid?: ColorSpec; strap?: ColorSpec; shell?: boolean;
  };
  const { theme } = env;
  const clay = resolveColor(p.clay, theme, '#9a6a44');
  const lid = p.lid ? resolveColor(p.lid, theme) : undefined;
  paintCachedDoodadGroup(env, group, def, potClusterHalf, (ctx, o) => {
    const r = o.radius;
    const seed = ((o.pos.x * 3 + o.pos.y * 7) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    const n = 2 + (seed % 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash01(i, seed) * 1.2;
      const d = i === 0 ? 0 : r * 0.5;
      const pr = r * (0.4 + hash01(i, seed + 3) * 0.18);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      ctx.save(); ctx.translate(x, y);
      if (p.shell) ctx.scale(0.85, 1.12);
      ctx.fillStyle = propSurface(ctx, clay, p.material ?? 'ceramic', pr);
      ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = withAlpha(shade(clay, -0.45), 0.85);
      ctx.lineWidth = 1.3;
      ctx.stroke();
      if (p.strap) {
        const strap = resolveColor(p.strap, theme);
        ctx.strokeStyle = shade(strap, -0.26); ctx.lineWidth = Math.max(1.4, pr * 0.24);
        ctx.beginPath(); ctx.moveTo(-pr * 0.82, pr * 0.40);
        ctx.quadraticCurveTo(pr * 0.08, pr * 0.18, pr * 0.87, -pr * 0.36); ctx.stroke();
        ctx.fillStyle = shade(strap, 0.22);
        ctx.fillRect(-pr * 0.16, -pr * 0.04, pr * 0.32, pr * 0.23);
      } else if (lid) {
        // SEALED: a lid disc with a knob — grave clay keeps its own counsel.
        ctx.fillStyle = shade(lid, hash01(i, seed + 9) * 0.14 - 0.04);
        ctx.beginPath(); ctx.ellipse(0, -pr * 0.12, pr * 0.66, pr * 0.52, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = withAlpha(shade(lid, -0.4), 0.8);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = shade(lid, 0.18);
        ctx.beginPath(); ctx.arc(0, -pr * 0.16, pr * 0.16, 0, Math.PI * 2); ctx.fill();
      } else if (!p.shell) {
        // The rolled lip stands proud of the dark interior.
        ctx.fillStyle = shade(clay, -0.55);
        ctx.beginPath(); ctx.ellipse(0, -pr * 0.15, pr * 0.50, pr * 0.34, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = shade(clay, 0.22);
        ctx.lineWidth = Math.max(0.8, pr * 0.13); ctx.stroke();
      }
      // A lip highlight either way.
      ctx.strokeStyle = withAlpha(shade(clay, 0.3), 0.6);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(-pr * 0.2, -pr * 0.2, pr * 0.62, -2.4, -1.1); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  });
};

/** RUBBLE: walkable ruin-scatter — angular masonry chips underfoot. */
const rubble: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { stone?: ColorSpec };
  const { ctx, theme } = env;
  const stone = resolveColor(p.stone, theme, theme.obstacle);
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = prevAlpha * 0.75;
  for (let gi = 0; gi < group.length; gi++) {
    const o = group[gi];
    const seed = ((o.pos.x * 13 + o.pos.y * 5) | 0) >>> 0;
    const n = Math.max(4, Math.round(o.radius * 0.22));
    for (let i = 0; i < n; i++) {
      const a = hash01(i, seed) * Math.PI * 2;
      const d = Math.sqrt(hash01(i, seed + 3)) * o.radius * 0.9;
      const x = o.pos.x + Math.cos(a) * d, y = o.pos.y + Math.sin(a) * d;
      const s = 2.5 + hash01(i, seed + 7) * 4.5;
      const rot = hash01(i, seed + 11) * Math.PI;
      ctx.fillStyle = shade(stone, hash01(i, seed + 13) * 0.24 - 0.08);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillRect(-s / 2, -s / 3, s, s * 0.66);
      ctx.restore();
    }
  }
  ctx.globalAlpha = prevAlpha;
};

/** A BANNER POST: a pole flying somebody's cloth (faction-tintable). */
const bannerPost: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { cloth?: ColorSpec };
  const { ctx, theme, time } = env;
  const cloth = resolveColor(p.cloth, theme, theme.accent);
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.fillStyle = '#3a3028';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2); ctx.fill();
    // The cloth streams with the moment (a lazy ripple even in calm).
    const sway = Math.sin(time * 1.8 + o.pos.x * 0.05) * r * 0.2;
    ctx.fillStyle = withAlpha(cloth, 0.92);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.1);
    ctx.quadraticCurveTo(r * 0.7, -r * 0.35 + sway * 0.5, r * 1.35, -r * 0.15 + sway);
    ctx.lineTo(r * 1.28, r * 0.12 + sway);
    ctx.quadraticCurveTo(r * 0.65, r * 0.2 + sway * 0.4, 0, r * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(cloth, -0.4), 0.7);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
};

/** Any kind with no registry entry: a themed disc + rim + rot tick, visible
 *  engine-wide before (or without) ever earning a real look. */
const fallback: GroupPainter = (env, group) => {
  const { ctx, theme } = env;
  for (const o of group) {
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    if (o.rot !== undefined) ctx.rotate(o.rot);
    ctx.fillStyle = theme.obstacle;
    ctx.beginPath(); ctx.arc(0, 0, o.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = theme.obstacleEdge;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, o.radius, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(o.radius * 0.8, 0); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

interface HatchParams {
  wood?: ColorSpec; seam?: ColorSpec; frame?: ColorSpec; ring?: ColorSpec;
  label?: string;
}

/** A CELLAR HATCH: a plank trapdoor set flush in the floor — wooden leaves in
 *  a shadowed frame, a cross-batten, an iron pull-ring. The quiet door down. */
const hatch: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as HatchParams;
  const { ctx, theme } = env;
  const wood = resolveColor(p.wood, theme, '#5c4630');
  const seam = resolveColor(p.seam, theme, '#3a2c1c');
  const frame = resolveColor(p.frame, theme, '#2e2418');
  const ring = resolveColor(p.ring, theme, '#8a8578');
  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // The frame: the dark rebate the leaves sit into.
    ctx.fillStyle = propSurface(ctx, frame, 'metal', r);
    ctx.fillRect(-r, -r * 0.82, r * 2, r * 1.64);
    // Plank leaves, each its own weathered tone.
    const n = 4;
    const pw = (r * 2 - 4) / n;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = shade(wood, (hash01(i, seed) - 0.5) * 0.16);
      ctx.fillRect(-r + 2 + i * pw, -r * 0.82 + 2, pw - 1, r * 1.64 - 4);
    }
    // Seams: the frame line + the cross-batten holding the leaves.
    ctx.strokeStyle = seam;
    ctx.lineWidth = 1;
    ctx.strokeRect(-r + 2, -r * 0.82 + 2, r * 2 - 4, r * 1.64 - 4);
    ctx.fillStyle = withAlpha(seam, 0.9);
    ctx.fillRect(-r + 2, -1.4, r * 2 - 4, 2.6);
    // The iron pull-ring, resting toward the near edge.
    ctx.strokeStyle = ring;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, r * 0.3, r * 0.24, 0, Math.PI * 2); ctx.stroke();
    if (p.label) env.labelSink?.(o, o.pos, o.pos.x, o.pos.y + r + 14,
      p.label, '#d8d4c8', { font: '11px Verdana' });
    ctx.restore();
  }
};

/** Standing-object contact shadows, driven by DoodadVisualDef.shadow. */
export function paintGroupShadows(env: PaintEnv, group: readonly Doodad[], alphaMul: number): void {
  drawGroupShadows(env.ctx, group, env.shadowGate, alphaMul);
}

// Shared carved-stone vocabulary; material and relief live in the visual registry.
const statue: GroupPainter = paintStatue;

/** A WAYSHRINE: a stone niche with a pitched cap and the votive candle the
 *  road still keeps lit (the glow itself rides the def's LightSpec). */
const wayshrine: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { stone?: ColorSpec; roof?: ColorSpec; flame?: ColorSpec };
  const { ctx, theme, time } = env;
  const stone = resolveColor(p.stone, theme, '#7e7668');
  const roof = resolveColor(p.roof, theme, '#4e4438');
  const flame = resolveColor(p.flame, theme, '#ffd890');
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // Stone body + the niche's shadowed mouth.
    drawSlabCourse(ctx, -r * 0.72, r * 0.46, r * 1.44, r * 0.34, r * 0.13, stone);
    drawSlabCourse(ctx, -r * 0.62, -r * 0.70, r * 1.24, r * 1.40, r * 0.16, stone);
    ctx.fillStyle = withAlpha('#141210', 0.75);
    ctx.fillRect(-r * 0.3, -r * 0.16, r * 0.6, r * 0.62);
    // The pitched cap: two shaded slopes meeting on a ridge.
    ctx.fillStyle = shade(roof, 0.1);
    ctx.fillRect(-r * 0.78, -r * 0.86, r * 0.78, r * 0.38);
    ctx.fillStyle = shade(roof, -0.16);
    ctx.fillRect(0, -r * 0.86, r * 0.78, r * 0.38);
    ctx.strokeStyle = withAlpha(shade(roof, -0.45), 0.9);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-r * 0.78, -r * 0.86, r * 1.56, r * 0.38);
    // The candle: a breathing pinpoint in the niche.
    const breathe = 0.75 + Math.sin(time * 5.1 + o.pos.x) * 0.25;
    drawGlow(ctx, 0, r * 0.12, r * 0.43, flame, 0.55 * breathe);
    ctx.fillStyle = withAlpha(flame, 0.9 * breathe);
    ctx.beginPath();
    ctx.arc(0, r * 0.12, r * 0.1 * (0.8 + breathe * 0.3), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};

/** THE GALLOWS: platform boards, the post's shadowed bulk, and a crossbeam
 *  reaching out with its rope stilled mid-sway. Grim road punctuation. */
const gallows: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { wood?: ColorSpec; rope?: ColorSpec };
  const { ctx, theme, time } = env;
  const wood = resolveColor(p.wood, theme, '#5c4a34');
  const rope = resolveColor(p.rope, theme, '#a89468');
  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 13 + o.pos.y * 11) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // The platform: weathered boards, gaps where feet learned the drop.
    const n = 5;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = shade(wood, -0.05 + (hash01(i, seed) - 0.5) * 0.18);
      ctx.fillRect(-r + i * (r * 2 / n) + 1, -r * 0.8, r * 2 / n - 2, r * 1.6);
    }
    ctx.strokeStyle = withAlpha(shade(wood, -0.5), 0.7);
    ctx.lineWidth = 1;
    ctx.strokeRect(-r, -r * 0.8, r * 2, r * 1.6);
    // Post + crossbeam, top-down: the beam reaches over the trap.
    ctx.fillStyle = shade(wood, -0.35);
    ctx.beginPath();
    ctx.arc(-r * 0.55, 0, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(wood, -0.22);
    ctx.fillRect(-r * 0.55, -r * 0.09, r * 1.15, r * 0.18);
    // The rope: a loop drifting a hand's width in whatever wind there is.
    const sway = Math.sin(time * 1.3 + seed) * r * 0.06;
    ctx.strokeStyle = withAlpha(rope, 0.9);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(r * 0.42 + sway, r * 0.05, r * 0.13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
};

/** A FISHING RACK: two posts, rails between, split fish drying tail-up —
 *  the coast's pantry, hung out where the wind does the work. */
const fishingRack: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { wood?: ColorSpec; fish?: ColorSpec };
  const { ctx, theme } = env;
  const wood = resolveColor(p.wood, theme, '#6a5a40');
  const fish = resolveColor(p.fish, theme, '#b0a284');
  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 19 + o.pos.y * 7) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // End posts + the two rails they carry.
    ctx.fillStyle = shade(wood, -0.3);
    ctx.beginPath(); ctx.arc(-r, 0, r * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r, 0, r * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = shade(wood, 0.05);
    ctx.lineWidth = 2.2;
    for (const y of [-r * 0.16, r * 0.16]) {
      ctx.beginPath(); ctx.moveTo(-r, y); ctx.lineTo(r, y); ctx.stroke();
    }
    // The catch: tapered splits hung along the rails, no two the same size.
    const count = 4 + (seed % 3);
    for (let i = 0; i < count; i++) {
      const x = -r * 0.8 + (i / (count - 1)) * r * 1.6;
      const y = (i % 2 === 0 ? -1 : 1) * r * 0.16;
      const len = r * (0.26 + hash01(i, seed) * 0.14);
      ctx.fillStyle = shade(fish, (hash01(i + 4, seed) - 0.5) * 0.2);
      ctx.beginPath();
      ctx.ellipse(x, y + len * 0.5, r * 0.09, len * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
};

/** A KENNEL HUT: a gabled plank box with a dark mouth at the gable end —
 *  where kept beasts sleep. Reads from above as two roof slopes off a
 *  ridge, the doorway a worn hollow at +X. */
const kennelHut: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { wood?: ColorSpec; roof?: ColorSpec };
  const { ctx, theme } = env;
  const wood = resolveColor(p.wood, theme, '#5e4a34');
  const roof = resolveColor(p.roof, theme, '#4a3a28');
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // The worn threshold patch in front of the mouth (drawn first, under all).
    ctx.fillStyle = withAlpha(shade(wood, -0.35), 0.35);
    ctx.beginPath(); ctx.ellipse(r * 1.05, 0, r * 0.38, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    // Footprint walls.
    ctx.fillStyle = shade(wood, -0.2);
    ctx.fillRect(-r * 0.95, -r * 0.82, r * 1.9, r * 1.64);
    // Roof: two slopes off a ridge running the hut's length.
    ctx.fillStyle = shade(roof, 0.14);
    ctx.fillRect(-r * 0.95, -r * 0.82, r * 1.9, r * 0.82);
    ctx.fillStyle = shade(roof, -0.2);
    ctx.fillRect(-r * 0.95, 0, r * 1.9, r * 0.82);
    ctx.strokeStyle = shade(roof, 0.34);
    ctx.lineWidth = Math.max(1.4, r * 0.07);
    ctx.beginPath(); ctx.moveTo(-r * 0.95, 0); ctx.lineTo(r * 0.95, 0); ctx.stroke();
    // Plank seams across the slopes.
    ctx.strokeStyle = withAlpha('#000000', 0.15);
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      const x = i * r * 0.38;
      ctx.beginPath(); ctx.moveTo(x, -r * 0.82); ctx.lineTo(x, r * 0.82); ctx.stroke();
    }
    // The dark mouth at the gable end.
    ctx.fillStyle = withAlpha('#140d08', 0.92);
    ctx.beginPath(); ctx.ellipse(r * 0.8, 0, r * 0.18, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    // Silhouette outline.
    ctx.strokeStyle = withAlpha(shade(wood, -0.5), 0.85);
    ctx.lineWidth = 2;
    ctx.strokeRect(-r * 0.95, -r * 0.82, r * 1.9, r * 1.64);
    ctx.restore();
  }
};

/** A FEEDING TROUGH: a hollowed long box on stub feet, feed heaped along
 *  it and spilling at one end — the working smell of a kept yard. */
const feedTrough: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { wood?: ColorSpec; feed?: ColorSpec };
  const { ctx, theme } = env;
  const wood = resolveColor(p.wood, theme, '#6a5238');
  const feed = resolveColor(p.feed, theme, '#b09a5a');
  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 13 + o.pos.y * 29) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // Outer box.
    ctx.fillStyle = shade(wood, -0.12);
    ctx.fillRect(-r, -r * 0.4, r * 2, r * 0.8);
    // Hollow.
    ctx.fillStyle = shade(wood, -0.5);
    ctx.fillRect(-r * 0.86, -r * 0.26, r * 1.72, r * 0.52);
    // The feed: overlapping soft heaps, no two alike.
    const heaps = 5 + (seed % 3);
    for (let i = 0; i < heaps; i++) {
      const x = -r * 0.72 + (i / (heaps - 1)) * r * 1.44;
      ctx.fillStyle = shade(feed, (hash01(i, seed) - 0.5) * 0.24);
      ctx.beginPath();
      ctx.ellipse(x, (hash01(i + 9, seed) - 0.5) * r * 0.16, r * 0.19, r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Spill at the +X end.
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = withAlpha(shade(feed, -0.1), 0.8);
      ctx.beginPath();
      ctx.arc(r * (1.06 + hash01(i + 3, seed) * 0.2), (hash01(i + 7, seed) - 0.5) * r * 0.5, r * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rim + outline.
    ctx.strokeStyle = withAlpha(shade(wood, -0.55), 0.85);
    ctx.lineWidth = 1.8;
    ctx.strokeRect(-r, -r * 0.4, r * 2, r * 0.8);
    ctx.restore();
  }
};

/** A TETHER POST: a driven stake with an iron ring and the slack line
 *  coiled at its foot — something is meant to be tied here (or was). */
const tetherPost: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { wood?: ColorSpec; rope?: ColorSpec };
  const { ctx, theme } = env;
  const wood = resolveColor(p.wood, theme, '#5a4630');
  const rope = resolveColor(p.rope, theme, '#a89468');
  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 31 + o.pos.y * 17) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // The coiled slack: a lazy spiral around the foot.
    ctx.strokeStyle = withAlpha(rope, 0.85);
    ctx.lineWidth = Math.max(1.6, r * 0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    const turns = 2.4;
    for (let t = 0; t <= 1; t += 0.05) {
      const a = t * turns * Math.PI * 2 + hash01(1, seed) * 6.28;
      const rr = r * (0.3 + t * 0.42);
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // The loose end wanders off.
    const ea = hash01(2, seed) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ea) * r * 0.7, Math.sin(ea) * r * 0.7);
    ctx.quadraticCurveTo(
      Math.cos(ea + 0.5) * r * 1.1, Math.sin(ea + 0.5) * r * 1.1,
      Math.cos(ea + 0.3) * r * 1.5, Math.sin(ea + 0.3) * r * 1.5);
    ctx.stroke();
    // The post itself: a stout stake head with a lit rim.
    ctx.fillStyle = shade(wood, -0.1);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = shade(wood, 0.18);
    ctx.beginPath(); ctx.arc(-r * 0.05, -r * 0.05, r * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = withAlpha(shade(wood, -0.5), 0.9);
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2); ctx.stroke();
    // The iron ring, hung to one side.
    ctx.strokeStyle = '#7a7e88';
    ctx.lineWidth = Math.max(1.4, r * 0.08);
    ctx.beginPath(); ctx.arc(r * 0.3, r * 0.08, r * 0.14, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
};

/** A CHARCOAL MOUND: the burner's turf-clad kiln — a dark dome seamed with
 *  ember cracks that breathe while the burn holds (glow rides the LightSpec). */
const kilnMound: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { earth?: ColorSpec; ember?: ColorSpec };
  const { ctx, theme, time } = env;
  const earth = resolveColor(p.earth, theme, '#3c342a');
  const ember = resolveColor(p.ember, theme, '#ff9a48');
  for (const o of group) {
    const r = o.radius;
    const seed = ((o.pos.x * 23 + o.pos.y * 3) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // The turf dome, darkest at the crown where the smoke hole vents.
    ctx.fillStyle = shade(earth, -0.05);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = shade(earth, -0.3);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = withAlpha('#100c08', 0.85);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2); ctx.fill();
    // Ember seams: radial cracks that brighten and dim with the burn.
    const pulse = 0.55 + Math.sin(time * 2.3 + seed) * 0.3;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + hash01(i, seed) * 0.7;
      ctx.strokeStyle = withAlpha(ember, (0.35 + hash01(i + 5, seed) * 0.4) * pulse);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
      ctx.lineTo(Math.cos(a + 0.25) * r * (0.6 + hash01(i + 2, seed) * 0.3),
        Math.sin(a + 0.25) * r * (0.6 + hash01(i + 2, seed) * 0.3));
      ctx.stroke();
    }
    ctx.restore();
  }
};

// --- The hell-steppes kit ------------------------------------------------------

export interface FinBladeParams {
  color?: ColorSpec;
  material?: string;
  /** An ember seam bleeding up the concave face — the heat below showing through. */
  emberEdge?: { color: ColorSpec; alpha?: number };
}

/** HELL FINS — curved basalt horn-blades heaved out of the scorch (the outer
 *  steppes' skyline): a swept claw silhouette hooked left or right by seed,
 *  facet-shaded against the shared sun, growth ridges following the curl, a
 *  heaved rubble footing — and, where the params say so, an ember seam on the
 *  concave face. The doodad's rot only LEANS the blade (these stand). */
const finBlade: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as FinBladeParams;
  const { ctx, theme } = env;
  const base = resolveColor(p.color, theme, '#241318');
  const ramp = rampOf(base, materialOf(p.material ?? 'stone'));
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    const r = o.radius;
    const h = r * (2.0 + hash01(seed, 13) * 0.9);
    const curl = r * (0.8 + hash01(seed, 17) * 0.55);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(Math.sin(o.rot ?? 0) * 0.16);
    if (hash01(seed, 19) < 0.5) ctx.scale(-1, 1); // hooks break both ways
    // Root footing: heaved rubble the blade erupted through.
    ctx.fillStyle = ramp.shadow;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.92, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    const horn = (): void => {
      ctx.beginPath();
      ctx.moveTo(-r * 0.66, r * 0.08);
      ctx.quadraticCurveTo(-r * 0.78, -h * 0.62, -r * 0.16 + curl * 0.35, -h * 0.98);
      ctx.quadraticCurveTo(curl * 0.95, -h * 1.04, curl, -h * 0.82);
      ctx.quadraticCurveTo(r * 0.34, -h * 0.48, r * 0.6, r * 0.06);
      ctx.closePath();
    };
    ctx.fillStyle = ramp.base;
    horn();
    ctx.fill();
    // Facets vs the shared sun: windward face lit, lee face sunk.
    ctx.save();
    horn();
    ctx.clip();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = ramp.light;
    ctx.fillRect(-r * 1.3, -h * 1.15, r * 0.95, h * 1.3);
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = ramp.shadow;
    ctx.fillRect(r * 0.1, -h * 1.15, r * 1.4, h * 1.3 + r);
    ctx.restore();
    // Growth ridges sweeping with the curl.
    ctx.strokeStyle = withAlpha(ramp.outline, 0.45);
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.62 + i * r * 0.28, r * 0.02);
      ctx.quadraticCurveTo(-r * 0.3 + i * r * 0.14, -h * (0.52 + i * 0.03),
        curl * (0.42 + i * 0.16), -h * (0.86 - i * 0.06));
      ctx.stroke();
    }
    horn();
    ctx.strokeStyle = withAlpha(ramp.outline, 0.9);
    ctx.lineWidth = 1.3;
    ctx.stroke();
    if (p.emberEdge) {
      ctx.strokeStyle = withAlpha(resolveColor(p.emberEdge.color, theme), p.emberEdge.alpha ?? 0.5);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(r * 0.54, r * 0.02);
      ctx.quadraticCurveTo(r * 0.32, -h * 0.48, curl * 0.9, -h * 0.8);
      ctx.stroke();
    }
    ctx.restore();
  }
};

export interface ImpalerParams {
  wood?: ColorSpec;
  husk?: ColorSpec;
  wrap?: ColorSpec;
}

/** IMPALER STAKES — a leaning sharpened shaft and the dried husk the legions
 *  left on it: slumped remains at two-thirds height, arms surrendered to
 *  gravity, wrappings trailing below. Grim silhouette dressing — bone-dry,
 *  long past gore. The rot only leans the stake. */
const impaler: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as ImpalerParams;
  const { ctx, theme } = env;
  const wood = resolveColor(p.wood, theme, '#382018');
  const husk = resolveColor(p.husk, theme, '#191013');
  const wrap = resolveColor(p.wrap, theme, '#3a3026');
  for (const o of group) {
    const seed = ((o.pos.x * 11 + o.pos.y * 5) | 0) >>> 0;
    const r = o.radius;
    const h = r * (3.1 + hash01(seed, 3) * 0.9);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(Math.sin(o.rot ?? 0) * 0.24);
    // Packed spoil at the foot.
    ctx.fillStyle = shade(wood, -0.45);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.7, r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    // The shaft, tapering to the point; sun catches its left face and the tip.
    const wBase = r * 0.3, wTip = r * 0.08;
    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.moveTo(-wBase / 2, 0);
    ctx.lineTo(-wTip / 2, -h);
    ctx.lineTo(wTip / 2, -h);
    ctx.lineTo(wBase / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(wood, -0.5), 0.8);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = withAlpha(shade(wood, 0.3), 0.6);
    ctx.beginPath();
    ctx.moveTo(-wBase / 2, 0);
    ctx.lineTo(-wTip / 2, -h);
    ctx.lineTo(0, -h);
    ctx.lineTo(-wBase / 6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shade(wood, 0.45);
    ctx.beginPath();
    ctx.moveTo(-wTip, -h);
    ctx.lineTo(0, -h - r * 0.34);
    ctx.lineTo(wTip, -h);
    ctx.closePath();
    ctx.fill();
    // THE HUSK: torso mass, a dropped head, hanging arms.
    const hy = -h * (0.58 + hash01(seed, 7) * 0.12);
    ctx.fillStyle = husk;
    ctx.beginPath();
    ctx.ellipse(0, hy, r * 0.5, r * 0.72, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.18, hy - r * 0.66, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = husk;
    ctx.lineWidth = r * 0.16;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * r * 0.34, hy - r * 0.2);
      ctx.quadraticCurveTo(s * r * (0.5 + hash01(seed + s + 1, 11) * 0.14), hy + r * 0.5,
        s * r * 0.3, hy + r * 0.95);
      ctx.stroke();
    }
    // Wrappings trailing in the wind that isn't there.
    ctx.strokeStyle = withAlpha(wrap, 0.8);
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.1 + i * r * 0.2, hy + r * 0.4);
      ctx.quadraticCurveTo(r * (0.4 + i * 0.2), hy + r * (0.9 + i * 0.3),
        r * (0.2 + i * 0.3), hy + r * (1.4 + i * 0.2));
      ctx.stroke();
    }
    ctx.restore();
  }
};

export interface GroundChainParams {
  iron?: ColorSpec;
  rust?: ColorSpec;
  plate?: ColorSpec;
}

/** TITAN CHAINS — a bolted anchor plate and a run of massive links marching
 *  off toward whatever they hold below: drawn flat on the floor (the doodad's
 *  rot IS the run's bearing), links alternating aspect like a chain laid
 *  down, rust blooming at the welds, the last link half-swallowed by the
 *  crust. */
const groundChain: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as GroundChainParams;
  const { ctx, theme } = env;
  const iron = resolveColor(p.iron, theme, '#3c3a40');
  const rust = resolveColor(p.rust, theme, '#7a3a1e');
  const plate = resolveColor(p.plate, theme, '#2c2a30');
  for (const o of group) {
    const seed = ((o.pos.x * 17 + o.pos.y * 3) | 0) >>> 0;
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // The anchor plate: bolted iron biting the crust.
    ctx.fillStyle = withAlpha('#000000', 0.28);
    ctx.beginPath();
    ctx.ellipse(2, 3, r * 0.5, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    const pw = r * 0.72, ph = r * 0.6;
    ctx.fillStyle = plate;
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.strokeStyle = withAlpha(shade(plate, -0.5), 0.9);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-pw / 2, -ph / 2, pw, ph);
    ctx.fillStyle = shade(plate, 0.3);
    for (const [bx, by] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      ctx.beginPath();
      ctx.arc(bx * pw * 0.32, by * ph * 0.3, r * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    // The run: links tapering off along the bearing, sagging with the ground.
    const links = 5 + (seed % 3);
    let x = pw / 2 + r * 0.18;
    for (let i = 0; i < links; i++) {
      const t = i / Math.max(1, links - 1);
      const lr = r * (0.34 - t * 0.08);
      const y = Math.sin(i * 1.7 + hash01(i, seed) * 2) * r * 0.14;
      const upright = i % 2 === 0;
      ctx.globalAlpha = i === links - 1 ? 0.55 : 1; // the last link sinks in
      ctx.strokeStyle = hash01(i, seed + 23) < 0.4 ? mix(iron, rust, 0.55) : iron;
      ctx.lineWidth = lr * 0.5;
      ctx.beginPath();
      ctx.ellipse(x + lr, y, lr, lr * (upright ? 0.62 : 0.36), 0, 0, Math.PI * 2);
      ctx.stroke();
      // A lit crescent on each link's sunward rim.
      ctx.strokeStyle = withAlpha(shade(iron, 0.4), 0.5);
      ctx.lineWidth = lr * 0.18;
      ctx.beginPath();
      ctx.ellipse(x + lr, y, lr, lr * (upright ? 0.62 : 0.36), 0, Math.PI * 1.1, Math.PI * 1.7);
      ctx.stroke();
      x += lr * (upright ? 1.5 : 1.72);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

export interface StairFlightParams {
  stone?: ColorSpec;
  edge?: ColorSpec;
  /** Treads in the flight (default 7). */
  treads?: number;
  /** Ember light seeping from the riser seams. */
  glow?: { color: ColorSpec; alpha?: number };
}

/** GATE STAIRS — a broad flight descending along the doodad's rot: treads
 *  step darker as they drop, risers cut hard seam shadows, low stringer curbs
 *  flank the run, and the last tread feathers into the ground it arrives on.
 *  Pseudo-elevation for the top-down camera — the descent reads at a glance,
 *  coming or going. */
const stairFlight: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as unknown as StairFlightParams;
  const { ctx, theme } = env;
  const stone = resolveColor(p.stone, theme, '#4a4550');
  const edgeCol = resolveColor(p.edge, theme, '#16131d');
  for (const o of group) {
    const r = o.radius;
    const L = r * 2.0;  // the run, along the descent
    const W = r * 1.42; // width across
    const n = Math.max(3, p.treads ?? 7);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0); // +x = down the stairs
    // The cut: a hard shadow under the whole run so it sits INTO the ground.
    ctx.fillStyle = withAlpha('#000000', 0.32);
    ctx.fillRect(-L / 2 - 2, -W / 2 - 3, L + 6, W + 6);
    // Treads, stepping darker as they descend.
    const tw = L / n;
    for (let i = 0; i < n; i++) {
      const x0 = -L / 2 + i * tw;
      const t = i / (n - 1);
      ctx.fillStyle = mix(shade(stone, 0.22), shade(stone, -0.5), t);
      ctx.fillRect(x0, -W / 2, tw + 0.5, W);
      // The lip catches light; the riser under it cuts shadow.
      ctx.fillStyle = withAlpha(shade(stone, 0.5), 0.5 * (1 - t * 0.6));
      ctx.fillRect(x0, -W / 2, 1.6, W);
      ctx.fillStyle = withAlpha(edgeCol, 0.85);
      ctx.fillRect(x0 + tw - 1.4, -W / 2, 1.4, W);
      if (p.glow) {
        ctx.fillStyle = withAlpha(resolveColor(p.glow.color, theme),
          (p.glow.alpha ?? 0.2) * (0.4 + t * 0.6));
        ctx.fillRect(x0 + tw - 2.2, -W / 2 + 2, 0.9, W - 4);
      }
    }
    // Stringer curbs: low stone rails flanking the run.
    for (const s of [-1, 1]) {
      const sy = s > 0 ? W / 2 : -W / 2 - 4.5;
      ctx.fillStyle = shade(stone, -0.18);
      ctx.fillRect(-L / 2 - 2, sy, L + 4, 4.5);
      ctx.fillStyle = withAlpha(shade(stone, 0.34), 0.6);
      ctx.fillRect(-L / 2 - 2, sy, L + 4, 1.3);
    }
    // The arrival: the last tread feathers into the field.
    const fg = ctx.createLinearGradient(L / 2, 0, L / 2 + r * 0.5, 0);
    fg.addColorStop(0, withAlpha(shade(stone, -0.5), 0.5));
    fg.addColorStop(1, withAlpha(shade(stone, -0.5), 0));
    ctx.fillStyle = fg;
    ctx.fillRect(L / 2, -W / 2, r * 0.5, W);
    ctx.restore();
  }
};

// --- THE RIVER-OF-FLAME KIT (hell's artery: the forge, the toll, the road) -------

/** A BONE-PYRE burning pale: a mounded heap of the counted dead, soul-fire
 *  standing off it — the banks keep their own lights. Colors are params so a
 *  future rite can burn any shade (default: cold soulfire over old bone). */
const pyre: GroupPainter = (env, group, def) => {
  const { ctx, world, time, theme } = env;
  const p = (def.params ?? {}) as { flame?: ColorSpec; bone?: ColorSpec };
  const flame = resolveColor(p.flame, theme, '#9fd4ff');
  const bone = resolveColor(p.bone, theme, '#cfc4ac');
  for (const o of group) {
    const R = o.radius;
    const seed = ((o.pos.x * 17 + o.pos.y * 5) | 0) >>> 0;
    const flick = 0.8 + 0.14 * Math.sin(time * 9 + seed * 0.13) + 0.06 * Math.sin(time * 21 + o.pos.y);
    // Pale halo, pooled at the walls (the campfire discipline).
    const haloR = R * 2.1;
    const poly = painterLightSight.read(world, o, o.pos.x, o.pos.y, haloR, o.tier ?? 0);
    ctx.save();
    if (poly) ctx.clip(polygonPath(poly));
    const g = ctx.createRadialGradient(o.pos.x, o.pos.y, R * 0.3, o.pos.x, o.pos.y, haloR * flick);
    g.addColorStop(0, withAlpha(flame, 0.2 * flick));
    g.addColorStop(1, withAlpha(flame, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(o.pos.x, o.pos.y, haloR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Char bed, then the mounded dead: lumps shading paler toward the crown.
    ctx.fillStyle = '#1c1512';
    ctx.beginPath(); ctx.ellipse(o.pos.x, o.pos.y + R * 0.12, R * 1.02, R * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 7; i++) {
      const a = hash01(i, seed) * Math.PI * 2;
      const d = (0.15 + hash01(i, seed + 2) * 0.55) * R;
      const lr = R * (0.24 + hash01(i, seed + 4) * 0.2) * (1 - d / (R * 1.6));
      const lx = o.pos.x + Math.cos(a) * d, ly = o.pos.y + Math.sin(a) * d * 0.55 - (0.5 - d / (R * 1.4)) * R * 0.34;
      ctx.fillStyle = shade(bone, -0.28 + (1 - d / R) * 0.3 + (hash01(i, seed + 6) - 0.5) * 0.14);
      ctx.beginPath(); ctx.ellipse(lx, ly, lr * 1.25, lr * 0.85, a, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = withAlpha('#241d16', 0.5); ctx.lineWidth = 1; ctx.stroke();
    }
    // Soul-fire tongues off the crown — cold light, no smoke.
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i - 1) * 0.42 + 0.1 * Math.sin(time * 5 + i * 2.1 + seed);
      const fh = R * (0.7 + 0.28 * Math.sin(time * 7.3 + i * 1.7 + seed * 0.31));
      const bx = o.pos.x + (i - 1) * R * 0.24, by = o.pos.y - R * 0.4;
      ctx.fillStyle = withAlpha(flame, (0.34 + 0.2 * flick) * (1 - i * 0.18));
      ctx.beginPath();
      ctx.moveTo(bx - R * 0.14, by);
      ctx.quadraticCurveTo(bx + Math.cos(a) * fh * 0.4, by + Math.sin(a) * fh * 0.7, bx + Math.cos(a) * fh * 0.2, by + Math.sin(a) * fh);
      ctx.quadraticCurveTo(bx + R * 0.1, by + Math.sin(a) * fh * 0.5, bx + R * 0.14, by);
      ctx.closePath(); ctx.fill();
    }
  }
};

/** A GIBBET CAGE on a leaning post — the river's toll. The cage sways on its
 *  chain; a faint pale wisp still burns inside (the brittle rule pops it). */
const hangingCage: GroupPainter = (env, group, def) => {
  const { ctx, time, theme } = env;
  const p = (def.params ?? {}) as { iron?: ColorSpec; wisp?: ColorSpec; wood?: ColorSpec };
  const iron = resolveColor(p.iron, theme, '#2a2622');
  const wisp = resolveColor(p.wisp, theme, '#9fd4ff');
  const wood = resolveColor(p.wood, theme, '#33201a');
  for (const o of group) {
    const seed = ((o.pos.x * 7 + o.pos.y * 13) | 0) >>> 0;
    const r = o.radius;
    const h = r * (3.4 + hash01(seed, 2) * 0.7);
    const lean = (hash01(seed, 5) - 0.5) * 0.3;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(lean);
    // Post + arm (the impaler's shaft grammar, with a gallows crook).
    ctx.strokeStyle = wood; ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2.5, r * 0.3);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.lineTo(r * 1.1, -h + r * 0.18); ctx.stroke();
    ctx.strokeStyle = withAlpha(shade(wood, 0.3), 0.6);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-r * 0.08, 0); ctx.lineTo(-r * 0.08, -h); ctx.stroke();
    // The cage swings from the arm's end — chain, ribs, and what's left inside.
    const sway = Math.sin(time * 1.1 + seed * 0.37) * 0.09;
    ctx.translate(r * 1.1, -h + r * 0.18);
    ctx.rotate(sway);
    const cw = r * 0.62, chh = r * 1.05, top = r * 0.5;
    ctx.strokeStyle = shade(iron, 0.12); ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) { // chain links
      ctx.beginPath(); ctx.ellipse(0, top * (0.2 + i * 0.3), r * 0.07, r * 0.11, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // Wisp glow THROUGH the bars first, so the iron reads in front of it.
    const wa = 0.22 + 0.14 * Math.sin(time * 2.3 + seed * 0.61);
    const g = ctx.createRadialGradient(0, top + chh * 0.55, 0, 0, top + chh * 0.55, cw * 1.5);
    g.addColorStop(0, withAlpha(wisp, wa));
    g.addColorStop(1, withAlpha(wisp, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, top + chh * 0.55, cw * 1.5, 0, Math.PI * 2); ctx.fill();
    // The cage: crown ring, rib bars meeting at the foot, a girdle band.
    ctx.strokeStyle = iron; ctx.lineWidth = Math.max(1.6, r * 0.12);
    ctx.beginPath(); ctx.ellipse(0, top, cw * 0.72, cw * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cw * 0.34, top + cw * 0.1);
      ctx.quadraticCurveTo(i * cw * 0.5, top + chh * 0.55, 0, top + chh);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(0, top + chh * 0.52, cw * 0.56, cw * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
};

/** A LEGION WAR-BANNER: scorched pole, ragged pennant combing in the heat,
 *  a lit glyph smouldering on the cloth. Cloth/trim/glyph are params — every
 *  legion flies its own colors off one painter. */
const warBanner: GroupPainter = (env, group, def) => {
  const { ctx, time, theme } = env;
  const p = (def.params ?? {}) as { cloth?: ColorSpec; pole?: ColorSpec; glyph?: ColorSpec };
  const cloth = resolveColor(p.cloth, theme, '#6e1418');
  const pole = resolveColor(p.pole, theme, '#241a14');
  const glyph = resolveColor(p.glyph, theme, '#ff8a4a');
  for (const o of group) {
    const seed = ((o.pos.x * 19 + o.pos.y * 3) | 0) >>> 0;
    const r = o.radius;
    const h = r * (3.6 + hash01(seed, 1) * 0.8);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate((hash01(seed, 7) - 0.5) * 0.14);
    // Footing spoil + the pole with its cross-arm.
    ctx.fillStyle = shade(pole, -0.3);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.6, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pole; ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2.5, r * 0.24);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    ctx.lineWidth = Math.max(2, r * 0.18);
    ctx.beginPath(); ctx.moveTo(-r * 0.95, -h + r * 0.3); ctx.lineTo(r * 0.95, -h + r * 0.3); ctx.stroke();
    // The pennant: hangs from the arm, torn hem, a slow heat-comb wave.
    const wv = Math.sin(time * 1.6 + seed * 0.41) * r * 0.12;
    const top = -h + r * 0.34, drop = r * 1.7, wHalf = r * 0.88;
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(-wHalf, top);
    ctx.lineTo(wHalf, top);
    ctx.lineTo(wHalf * 0.9 + wv, top + drop * 0.72);
    // Torn hem: three tongues, each combed by the wave.
    for (let i = 2; i >= -2; i -= 2) {
      ctx.lineTo(i * wHalf * 0.33 + wv * (1 + 0.3 * i), top + drop * (0.95 + hash01(i + 3, seed) * 0.12));
      ctx.lineTo((i - 1) * wHalf * 0.33 + wv, top + drop * 0.78);
    }
    ctx.lineTo(-wHalf * 0.9 + wv * 0.6, top + drop * 0.72);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = withAlpha(shade(cloth, -0.4), 0.8); ctx.lineWidth = 1; ctx.stroke();
    // Sun side + the smouldering glyph.
    ctx.fillStyle = withAlpha(shade(cloth, 0.25), 0.5);
    ctx.beginPath(); ctx.moveTo(-wHalf, top); ctx.lineTo(-wHalf * 0.2, top); ctx.lineTo(-wHalf * 0.3 + wv * 0.5, top + drop * 0.7); ctx.lineTo(-wHalf * 0.85 + wv * 0.6, top + drop * 0.6); ctx.closePath(); ctx.fill();
    const ga = 0.5 + 0.3 * Math.sin(time * 3.1 + seed * 0.53);
    ctx.strokeStyle = withAlpha(glyph, ga); ctx.lineWidth = Math.max(1.2, r * 0.09);
    ctx.beginPath();
    ctx.moveTo(-r * 0.22 + wv * 0.4, top + drop * 0.28);
    ctx.lineTo(r * 0.2 + wv * 0.4, top + drop * 0.4);
    ctx.moveTo(r * 0.18 + wv * 0.4, top + drop * 0.24);
    ctx.lineTo(-r * 0.18 + wv * 0.4, top + drop * 0.46);
    ctx.stroke();
    ctx.restore();
  }
};

/** THE HELLFORGE: the demons' great forge-altar — a slag plinth, the iron
 *  mass, an ember throat that breathes, chain draped off its horn. The
 *  terminus monument of the River of Flame (one per landing; spacing keeps
 *  it singular). */
const hellforge: GroupPainter = (env, group, def) => {
  const { ctx, world, time, theme } = env;
  const p = (def.params ?? {}) as { iron?: ColorSpec; ember?: ColorSpec };
  const iron = resolveColor(p.iron, theme, '#1c1714');
  const ember = resolveColor(p.ember, theme, '#ff6a22');
  for (const o of group) {
    const R = o.radius;
    const seed = ((o.pos.x * 29 + o.pos.y * 11) | 0) >>> 0;
    const breathe = 0.75 + 0.2 * Math.sin(time * 2.2 + seed * 0.19) + 0.05 * Math.sin(time * 9.7);
    // Forge-light halo, pooled at the walls.
    const haloR = R * 2.6;
    const poly = painterLightSight.read(world, o, o.pos.x, o.pos.y, haloR, o.tier ?? 0);
    ctx.save();
    if (poly) ctx.clip(polygonPath(poly));
    const g = ctx.createRadialGradient(o.pos.x, o.pos.y, R * 0.4, o.pos.x, o.pos.y, haloR * breathe);
    g.addColorStop(0, withAlpha(ember, 0.24 * breathe));
    g.addColorStop(1, withAlpha(ember, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(o.pos.x, o.pos.y, haloR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    // The slag plinth: a heaped dark base, cooled runnels streaking it.
    ctx.fillStyle = '#14100d';
    ctx.beginPath(); ctx.ellipse(0, R * 0.18, R * 1.05, R * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = withAlpha(shade(ember, -0.25), 0.35);
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      const a = hash01(i, seed) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * R * 0.5, R * 0.1 + Math.sin(a) * R * 0.2);
      ctx.lineTo(Math.cos(a) * R * 1.0, R * 0.22 + Math.sin(a) * R * 0.4);
      ctx.stroke();
    }
    // The iron mass: beveled block + the horn, edges catching the throat-light.
    const bw = R * 1.3, bh = R * 1.0, topY = -R * 0.9;
    ctx.fillStyle = iron;
    ctx.beginPath();
    ctx.moveTo(-bw * 0.5, R * 0.05);
    ctx.lineTo(-bw * 0.42, topY);
    ctx.lineTo(bw * 0.34, topY);
    ctx.lineTo(bw * 0.62, topY + bh * 0.24); // the horn's shoulder
    ctx.lineTo(bw * 0.95, topY + bh * 0.16); // the horn
    ctx.lineTo(bw * 0.88, topY + bh * 0.38);
    ctx.lineTo(bw * 0.5, topY + bh * 0.44);
    ctx.lineTo(bw * 0.44, R * 0.05);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(iron, 0.35); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = withAlpha(shade(iron, 0.5), 0.35);
    ctx.beginPath(); ctx.moveTo(-bw * 0.42, topY); ctx.lineTo(bw * 0.34, topY); ctx.lineTo(bw * 0.3, topY + bh * 0.1); ctx.lineTo(-bw * 0.38, topY + bh * 0.1); ctx.closePath(); ctx.fill();
    // The ember throat: a breathing maw in the block's face.
    const tg = ctx.createRadialGradient(-bw * 0.02, topY + bh * 0.62, 0, -bw * 0.02, topY + bh * 0.62, R * 0.52 * breathe);
    tg.addColorStop(0, withAlpha('#fff3c8', 0.9 * breathe));
    tg.addColorStop(0.35, withAlpha(ember, 0.8 * breathe));
    tg.addColorStop(1, withAlpha(ember, 0));
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.ellipse(-bw * 0.02, topY + bh * 0.62, R * 0.46, R * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    // Sparks climbing off the throat.
    for (let i = 0; i < 3; i++) {
      const ph = (time * (0.7 + i * 0.23) + hash01(i, seed) * 7) % 1;
      ctx.fillStyle = withAlpha('#ffd9a0', (1 - ph) * 0.8);
      ctx.beginPath();
      ctx.arc(-bw * 0.02 + Math.sin((time + i) * 3.1) * R * 0.16, topY + bh * 0.5 - ph * R * 1.1, Math.max(0.8, R * 0.04 * (1 - ph)), 0, Math.PI * 2);
      ctx.fill();
    }
    // Chain off the horn (the hell_chain grammar, hung).
    ctx.strokeStyle = shade(iron, 0.2); ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(bw * 0.9, topY + bh * (0.42 + i * 0.14), R * 0.05, R * 0.08, 0.2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
};

// --- THE BOUNDARY-GATE KIT (enclave façades: the mouth a walled biome shows) ----

/** A MONUMENTAL ARCH spanning a gate mouth: jamb stacks, a voussoir curve,
 *  the keystone, chains off the soffit, and a cold under-glow breathing in
 *  the opening. rot aligns the span across the throat; every color is a
 *  param so each enclave's stone answers its own biome. */
const gateArch: GroupPainter = (env, group, def) => {
  const { ctx, time, theme } = env;
  const p = (def.params ?? {}) as { stone?: ColorSpec; edge?: ColorSpec; glow?: ColorSpec };
  const stone = resolveColor(p.stone, theme, '#211d2b');
  const edge = resolveColor(p.edge, theme, '#3d3750');
  const glow = resolveColor(p.glow, theme, '#7de84a');
  for (const o of group) {
    const R = o.radius; // half-span of the mouth
    const seed = ((o.pos.x * 31 + o.pos.y * 7) | 0) >>> 0;
    const breathe = 0.65 + 0.25 * Math.sin(time * 1.7 + seed * 0.23);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // The cold light standing in the opening (under the arch, over the lane).
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.1 * breathe);
    g.addColorStop(0, withAlpha(glow, 0.22 * breathe));
    g.addColorStop(1, withAlpha(glow, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, R * 1.1, R * 0.7, 0, 0, Math.PI * 2); ctx.fill();
    // Jamb stacks at both ends of the span: coursed blocks, sun-caught edges.
    for (const s of [-1, 1]) {
      const jx = s * R;
      ctx.fillStyle = stone;
      ctx.beginPath();
      ctx.roundRect(jx - R * 0.16, -R * 0.5, R * 0.32, R * 1.0, 3);
      ctx.fill();
      ctx.strokeStyle = edge; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.strokeStyle = withAlpha(shade(stone, 0.35), 0.7);
      ctx.lineWidth = 1;
      for (let c = -1; c <= 1; c++) {
        ctx.beginPath();
        ctx.moveTo(jx - R * 0.15, c * R * 0.26);
        ctx.lineTo(jx + R * 0.15, c * R * 0.26 + (hash01(c + 2, seed) - 0.5) * 2);
        ctx.stroke();
      }
    }
    // The SPAN: a heavy lintel bowing over the mouth (top-down foreshortening:
    // an arc bowed "north" in local space), voussoir ticks, the keystone.
    const bow = R * 0.55;
    ctx.strokeStyle = stone;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(6, R * 0.3);
    ctx.beginPath();
    ctx.moveTo(-R, -R * 0.1);
    ctx.quadraticCurveTo(0, -bow - R * 0.1, R, -R * 0.1);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(edge, 0.9);
    ctx.lineWidth = 1.2;
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      const ax = -R + 2 * R * t;
      const ay = -R * 0.1 - (4 * bow * t * (1 - t)) * 0.5; // along the quad curve
      const na = Math.atan2(-(1 - 2 * t) * bow, R); // curve normal-ish
      ctx.beginPath();
      ctx.moveTo(ax - Math.sin(na) * R * 0.14, ay - Math.cos(na) * R * 0.14);
      ctx.lineTo(ax + Math.sin(na) * R * 0.14, ay + Math.cos(na) * R * 0.14);
      ctx.stroke();
    }
    ctx.fillStyle = shade(stone, 0.25);
    ctx.beginPath();
    ctx.roundRect(-R * 0.13, -bow - R * 0.24, R * 0.26, R * 0.3, 2);
    ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = 1.2; ctx.stroke();
    // Chains off the soffit — the toll's hooks, swaying a breath.
    ctx.strokeStyle = shade(stone, 0.45);
    ctx.lineWidth = 1.3;
    for (const s of [-0.45, 0.45]) {
      const sway = Math.sin(time * 1.3 + s * 5 + seed * 0.31) * R * 0.04;
      for (let l = 0; l < 3; l++) {
        ctx.beginPath();
        ctx.ellipse(s * R + sway * (l / 3), -R * 0.06 + l * R * 0.09, R * 0.03, R * 0.045, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
};

/** A TORTURE RACK: the frame, the rollers, the straps — and the stain
 *  beneath it. Inert furniture that makes a hall confess what it is. */
const tortureRack: GroupPainter = (env, group, def) => {
  const { ctx, theme } = env;
  const p = (def.params ?? {}) as { wood?: ColorSpec; iron?: ColorSpec; stain?: ColorSpec };
  const wood = resolveColor(p.wood, theme, '#2e2118');
  const iron = resolveColor(p.iron, theme, '#3a3630');
  const stain = resolveColor(p.stain, theme, '#3a0a12');
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 17) | 0) >>> 0;
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // The stain first — older than the frame's current tenant.
    ctx.fillStyle = withAlpha(stain, 0.55);
    ctx.beginPath();
    ctx.ellipse(r * 0.15, r * 0.2, r * 0.8, r * 0.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // The bed: two long rails + cross-slats.
    const L = r * 1.5, W = r * 0.8;
    ctx.strokeStyle = wood; ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(3, r * 0.18);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(-L / 2, s * W / 2); ctx.lineTo(L / 2, s * W / 2); ctx.stroke();
    }
    ctx.lineWidth = Math.max(2, r * 0.11);
    for (let i = 0; i < 4; i++) {
      const x = -L / 2 + (i + 0.5) * (L / 4);
      ctx.strokeStyle = shade(wood, (hash01(i, seed) - 0.5) * 0.2);
      ctx.beginPath(); ctx.moveTo(x, -W / 2); ctx.lineTo(x + r * 0.05, W / 2); ctx.stroke();
    }
    // Rollers at both ends + the crank cross.
    ctx.strokeStyle = iron;
    ctx.lineWidth = Math.max(2.5, r * 0.14);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * L / 2, -W / 2 - r * 0.1); ctx.lineTo(s * L / 2, W / 2 + r * 0.1); ctx.stroke();
    }
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(L / 2 + r * 0.16, -r * 0.22); ctx.lineTo(L / 2 + r * 0.16, r * 0.22); ctx.stroke();
    ctx.beginPath(); ctx.arc(L / 2 + r * 0.16, 0, r * 0.1, 0, Math.PI * 2); ctx.stroke();
    // Straps: taut lines toward the head roller.
    ctx.strokeStyle = withAlpha(shade(wood, 0.4), 0.8);
    ctx.lineWidth = 1.2;
    for (const s of [-0.3, 0.3]) {
      ctx.beginPath(); ctx.moveTo(-L * 0.2, s * W); ctx.lineTo(-L / 2, s * W * 0.4); ctx.stroke();
    }
    ctx.restore();
  }
};

// --- THE TRACK FABRIC's kit (engine/tracks.ts + vis/trackLayer.ts) -----------

/** CARVED HAZARD GROOVE — the lane a track rider grinds, laid as a way
 *  (layTraveledWay kind 'track_groove') so it bakes with the ground: a dark
 *  scored channel with twin ruts and chipped lips. Learnable at a glance
 *  before the blade ever arrives — readability guarantee #1. */
const trackGroove: GroupPainter = (env, group, def) => {
  const { ctx, theme } = env;
  const p = (def.params ?? {}) as { base?: ColorSpec; rut?: ColorSpec; lip?: ColorSpec };
  const base = resolveColor(p.base, theme, shade(theme.floor, -0.34));
  const rut = resolveColor(p.rut, theme, shade(base, -0.4));
  const lip = resolveColor(p.lip, theme, withAlpha(shade(theme.floor, 0.24), 0.5));
  ctx.save();
  // The channel body — one smooth band through the chained discs.
  ctx.strokeStyle = base;
  ctx.fillStyle = base;
  pathBand(ctx, group, -2);
  // Twin ruts: parallel scores riding each segment's direction.
  ctx.lineCap = 'round';
  for (let i = 0; i < group.length - 1; i++) {
    const a = group[i], b = group[i + 1];
    const dx = b.pos.x - a.pos.x, dy = b.pos.y - a.pos.y;
    const len = Math.hypot(dx, dy);
    if (len < 1 || len > (a.radius + b.radius) * 1.35) continue;
    const nx = -dy / len, ny = dx / len;
    const off = Math.min(a.radius, b.radius) * 0.42;
    ctx.strokeStyle = rut;
    ctx.lineWidth = 2.6;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(a.pos.x + nx * off * s, a.pos.y + ny * off * s);
      ctx.lineTo(b.pos.x + nx * off * s, b.pos.y + ny * off * s);
      ctx.stroke();
    }
    // Chipped lip: a faint bright edge on one shoulder, occasional cross-score.
    ctx.strokeStyle = lip;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(a.pos.x + nx * (off + 5), a.pos.y + ny * (off + 5));
    ctx.lineTo(b.pos.x + nx * (off + 5), b.pos.y + ny * (off + 5));
    ctx.stroke();
    if (((a.pos.x * 7 + a.pos.y * 13) | 0) % 5 === 0) {
      ctx.beginPath();
      ctx.moveTo(a.pos.x + nx * off, a.pos.y + ny * off);
      ctx.lineTo(a.pos.x - nx * off, a.pos.y - ny * off);
      ctx.stroke();
    }
  }
  ctx.restore();
};

/** SHEAR DISC — the grinding buzzsaw: a spun ring of jagged teeth around a
 *  scored hub. Drawn to d.radius under d.rot, which the track layer sets
 *  from the SAME pose the contact sweep tested — drawn == tested. */
const shearDisc: GroupPainter = (env, group, def) => {
  const { ctx, theme } = env;
  const p = (def.params ?? {}) as { body?: ColorSpec; edge?: ColorSpec; hub?: ColorSpec; teeth?: number };
  const body = resolveColor(p.body, theme, '#b8dcec');
  const edge = resolveColor(p.edge, theme, '#eaf6fc');
  const hub = resolveColor(p.hub, theme, shade(body, -0.45));
  const teeth = p.teeth ?? 10;
  for (const d of group) {
    const r = d.radius;
    ctx.save();
    ctx.translate(d.pos.x, d.pos.y);
    // Ground shadow — the blade sits IN its groove.
    ctx.fillStyle = 'rgba(6, 10, 16, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 2, r * 1.02, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    if (d.rot !== undefined) ctx.rotate(d.rot);
    // The toothed wheel: body disc + triangular shear teeth.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = edge;
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = a0 + (Math.PI * 2 / teeth) * 0.45;
      const aT = a0 + (Math.PI * 2 / teeth) * 0.72;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * r * 0.74, Math.sin(a0) * r * 0.74);
      ctx.lineTo(Math.cos(aT) * r, Math.sin(aT) * r);
      ctx.lineTo(Math.cos(a1) * r * 0.74, Math.sin(a1) * r * 0.74);
      ctx.closePath();
      ctx.fill();
    }
    // Hub + radial scores: the spin read even in a still frame.
    ctx.fillStyle = hub;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(body, -0.3), 0.85);
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3);
      ctx.lineTo(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68);
      ctx.stroke();
    }
    ctx.strokeStyle = withAlpha(edge, 0.9);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
};

/** RIME FLAIL — the revolving blade arm: a crystalline beam of chained ice
 *  blocks with a bright leading edge, drawn oriented by d.rot. The beam's
 *  half-extents come from params and are VALIDATION-PINNED to the rider's
 *  rect surface (the DoodadRule.surface agreement doctrine) — the drawn
 *  beam IS the tested rect. */
const rimeFlail: GroupPainter = (env, group, def) => {
  const { ctx, theme } = env;
  const p = (def.params ?? {}) as { beamHw?: number; beamHh?: number; body?: ColorSpec; edge?: ColorSpec; material?: string };
  const body = resolveColor(p.body, theme, '#a8d4e8');
  const edge = resolveColor(p.edge, theme, '#f0fafe');
  for (const d of group) {
    const hw = p.beamHw ?? d.radius;
    const hh = p.beamHh ?? Math.max(7, d.radius * 0.16);
    ctx.save();
    ctx.translate(d.pos.x, d.pos.y);
    ctx.fillStyle = 'rgba(6, 10, 16, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 2, hw, Math.max(hh * 1.4, hw * 0.2), d.rot ?? 0, 0, Math.PI * 2);
    ctx.fill();
    if (d.rot !== undefined) ctx.rotate(d.rot);
    const pitch = Math.max(hh*1.8,hw*2/12);
    const blocks = Math.max(3,Math.round(hw*2/pitch));
    const step = hw*2/blocks;
    const metal = p.material ?? 'crystal';
    // A continuous spine connects the plates across the entire contact surface.
    ctx.fillStyle=shade(body,-.45);
    ctx.fillRect(-hw,-hh*.31,hw*2,hh*.62);
    for(let i=0;i<blocks;i++) {
      const x=-hw+i*step, right=x+step*.95;
      ctx.beginPath(); ctx.moveTo(x,-hh*.58); ctx.lineTo(x+step*.24,-hh);
      ctx.lineTo(right,-hh*.83); ctx.lineTo(right,hh*.57);
      ctx.lineTo(right-step*.22,hh); ctx.lineTo(x,hh*.72); ctx.closePath();
      ctx.fillStyle=propSurface(ctx,body,metal,hh*2); ctx.fill();
      ctx.fillStyle=withAlpha(edge,.78); ctx.beginPath();
      ctx.moveTo(x,-hh*.58); ctx.lineTo(x+step*.24,-hh); ctx.lineTo(right,-hh*.83);
      ctx.lineTo(x+step*.33,-hh*.52); ctx.fill();
      ctx.strokeStyle=shade(body,-.51); ctx.lineWidth=Math.max(.7,hh*.10);
      ctx.beginPath(); ctx.moveTo(x+step*.28,-hh*.51); ctx.lineTo(right-step*.18,hh*.61); ctx.stroke();
      ctx.fillStyle=shade(body,-.39); ctx.beginPath(); ctx.arc(x+step*.52,0,hh*.16,0,Math.PI*2); ctx.fill();
    }
    // Hub boss at the pivot end.
    ctx.fillStyle = shade(body, -0.4);
    ctx.beginPath();
    ctx.arc(-hw * 0.92, 0, hh * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};

/** BUMPER DOME — the squat glazed knockback dome: a low ice boss with a
 *  bright live rim (the BOUNCE read) breathing on the shared clock. Its
 *  disc is its hit surface — drawn == tested at the doodad rule's radius. */
const bumperDome: GroupPainter = (env, group, def) => {
  const { ctx, theme, time } = env;
  const p = (def.params ?? {}) as { body?: ColorSpec; rim?: ColorSpec; core?: ColorSpec };
  const body = resolveColor(p.body, theme, '#8ec8e0');
  const rim = resolveColor(p.rim, theme, '#eaf8ff');
  const core = resolveColor(p.core, theme, shade(body, 0.3));
  for (const d of group) {
    const r = d.radius;
    const pulse = 0.55 + 0.25 * Math.sin(time * 2.1 + (d.pos.x + d.pos.y) * 0.02);
    ctx.save();
    ctx.translate(d.pos.x, d.pos.y);
    ctx.fillStyle = 'rgba(6, 10, 16, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.14, r * 1.04, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle=shade(body,-.48); ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill();
    const dome = ctx.createRadialGradient(-r*.31,-r*.41,r*.03,0,0,r*.92);
    dome.addColorStop(0,core); dome.addColorStop(.38,body); dome.addColorStop(.87,shade(body,-.38)); dome.addColorStop(1,shade(body,-.55));
    ctx.fillStyle=dome; ctx.beginPath(); ctx.arc(0,-r*.035,r*.86,0,Math.PI*2); ctx.fill();
    for(let k=0;k<5;k++) {
      const a=k*Math.PI*2/5;
      ctx.save(); ctx.rotate(a); ctx.fillStyle=shade(body,-.46);
      ctx.beginPath(); ctx.moveTo(r*.61,-r*.10); ctx.lineTo(r*.92,-r*.13); ctx.lineTo(r*.94,r*.12); ctx.lineTo(r*.65,r*.08); ctx.fill();
      ctx.strokeStyle=withAlpha(rim,.74); ctx.lineWidth=Math.max(.65,r*.041);
      ctx.beginPath(); ctx.moveTo(r*.66,-r*.09); ctx.lineTo(r*.89,-r*.11); ctx.stroke(); ctx.restore();
    }
    // The LIVE rim — the "this thing answers back" ring.
    ctx.strokeStyle = withAlpha(rim, pulse);
    ctx.lineWidth = Math.max(2.2, r * 0.12);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.stroke();
    // Radial score marks: the sprung-coil read.
    ctx.strokeStyle = withAlpha(shade(body, -0.35), 0.8);
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.26;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
      ctx.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
      ctx.stroke();
    }
    ctx.restore();
  }
};

/** ROLLING STONE — the loosed boulder in motion (the trapworks kit): one
 *  round mass whose crack seams and chip scars turn WITH d.rot, so the roll
 *  reads at a glance (the boulder painter re-seeds its lobes from position —
 *  right for standing rock, shape-morphing for a mover; this one is
 *  rotation-stable by construction). Drawn to d.radius under d.rot —
 *  the tested disc exactly. */
const rollingStone: GroupPainter = (env, group, def) => {
  const { ctx, theme } = env;
  const p = (def.params ?? {}) as { body?: ColorSpec; edge?: ColorSpec; scar?: ColorSpec };
  const body = resolveColor(p.body, theme, '#8a8168');
  const edge = resolveColor(p.edge, theme, '#b8ac86');
  const scar = resolveColor(p.scar, theme, shade(body, -0.4));
  for (const d of group) {
    const r = d.radius;
    ctx.save();
    ctx.translate(d.pos.x, d.pos.y);
    // Ground shadow — heavy, tight under the mass.
    ctx.fillStyle = 'rgba(6, 10, 16, 0.46)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.16, r * 1.04, r * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
    if (d.rot !== undefined) ctx.rotate(d.rot);
    ctx.fillStyle=shade(body,-.36);
    ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill();
    fieldStone(ctx,0,0,r*1.02,r*.97,body,73);
    // Crack seams + chip scars, all in rotating space — the roll's read.
    ctx.strokeStyle = withAlpha(scar, 0.9);
    ctx.lineWidth = Math.max(1.6, r * 0.07);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22);
      ctx.quadraticCurveTo(
        Math.cos(a + 0.5) * r * 0.55, Math.sin(a + 0.5) * r * 0.55,
        Math.cos(a + 0.34) * r * 0.9, Math.sin(a + 0.34) * r * 0.9);
      ctx.stroke();
    }
    ctx.fillStyle = withAlpha(edge, 0.55);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 2.1;
      ctx.beginPath();
      const x=Math.cos(a)*r*.58, y=Math.sin(a)*r*.58;
      ctx.moveTo(x-r*.12,y); ctx.lineTo(x+r*.08,y-r*.07); ctx.lineTo(x+r*.04,y+r*.05);
      ctx.fill();
    }
    ctx.strokeStyle=withAlpha(edge,.66); ctx.lineWidth=Math.max(.7,r*.045);
    ctx.beginPath(); ctx.arc(0,0,r*.96,-2.53,-1.27); ctx.stroke();
    ctx.restore();
  }
};

/** FLOOR PLATE — the pressure plate (the trapworks kit): a flat inset slab
 *  a shade off the floor, rim-scored, with a worn center boss. `sink`
 *  alphas the whole tell toward the floor — the hidden variant's whole
 *  difference is its palette sitting nearly flush (render/vis/trapLayer.ts
 *  adds the close-up resolve for those). Flat by design: no shadow — a
 *  plate is IN the floor, not on it. */
const floorPlate: GroupPainter = (env, group, def) => {
  const { ctx, theme } = env;
  const p = (def.params ?? {}) as { body?: ColorSpec; rim?: ColorSpec; boss?: ColorSpec; sink?: number };
  const body = resolveColor(p.body, theme, '#7a7260');
  const rim = resolveColor(p.rim, theme, '#4a443a');
  const boss = resolveColor(p.boss, theme, '#948a6e');
  const sink = p.sink ?? 1;
  for (const d of group) {
    const r = d.radius;
    ctx.save();
    ctx.translate(d.pos.x, d.pos.y);
    ctx.globalAlpha *= sink;
    // The inset: dark seam ring, then the plate a half-tone off the floor.
    ctx.strokeStyle = withAlpha(rim, 0.85);
    ctx.lineWidth = Math.max(1.6, r * 0.14);
    ctx.beginPath();
    ctx.rect(-r * 0.92, -r * 0.92, r * 1.84, r * 1.84);
    ctx.stroke();
    drawSlabCourse(ctx, -r * 0.8, -r * 0.8, r * 1.6, r * 1.6, r * 0.13, body, 'metal');
    // Worn boss + corner pins — the "this square answers" grammar.
    ctx.fillStyle = propSurface(ctx, boss, 'metal', r * 0.3);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = withAlpha(rim, 0.9);
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      ctx.beginPath();
      ctx.arc(sx * r * 0.62, sy * r * 0.62, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
};

/** DART BOLT — the volley's bolt in flight (the trapworks kit): a short
 *  heavy quarrel oriented by d.rot (circle riders carry the lane bearing),
 *  bright head, dark fletch. Tiny on purpose — the RAKE telegraph did the
 *  warning; the bolt itself is consequence. */
const dartBolt: GroupPainter = (env, group, def) => {
  const { ctx, theme } = env;
  const p = (def.params ?? {}) as { body?: ColorSpec; head?: ColorSpec; fletch?: ColorSpec };
  const body = resolveColor(p.body, theme, '#6e5a3a');
  const head = resolveColor(p.head, theme, '#d8cba0');
  const fletch = resolveColor(p.fletch, theme, '#3a4a3a');
  for (const d of group) {
    const r = Math.max(4, d.radius);
    const len = r * 3.2;
    ctx.save();
    ctx.translate(d.pos.x, d.pos.y);
    if (d.rot !== undefined) ctx.rotate(d.rot);
    ctx.lineCap='round'; ctx.strokeStyle=shade(body,-.42); ctx.lineWidth=Math.max(1.6,r*.28);
    ctx.beginPath(); ctx.moveTo(-len*.5,0); ctx.lineTo(len*.35,0); ctx.stroke();
    ctx.strokeStyle=shade(body,.23); ctx.lineWidth=Math.max(.6,r*.09); ctx.stroke();
    for(const side of [-1,1]) {
      ctx.fillStyle=side<0 ? head : shade(head,-.34);
      ctx.beginPath(); ctx.moveTo(len*.56,0); ctx.lineTo(len*.21,side*r*.40);
      ctx.lineTo(len*.27,0); ctx.closePath(); ctx.fill();
      ctx.fillStyle=shade(fletch,side<0?.25:-.13);
      ctx.beginPath(); ctx.moveTo(-len*.49,side*r*.06); ctx.lineTo(-len*.56,side*r*.47);
      ctx.lineTo(-len*.43,side*r*.43); ctx.lineTo(-len*.29,side*r*.24); ctx.lineTo(-len*.23,0); ctx.fill();
      ctx.strokeStyle=withAlpha(head,.58); ctx.lineWidth=Math.max(.46,r*.037);
      for(let i=0;i<3;i++) {
        const x=(-.44+i*.045)*len;
        ctx.beginPath(); ctx.moveTo(x,side*r*.075); ctx.lineTo(x-len*.05,side*r*(.36-i*.04)); ctx.stroke();
      }
    }
    ctx.restore();
  }
};

// --- THE SETTLED BELT KIT --------------------------------------------------------

/** Stable 0..1 hash off world position — the settled kit's only "random":
 *  every painter below is time-free (bake-eligible) unless declared live. */
const settledHash = (x: number, y: number, salt = 0): number => {
  const n = Math.sin(x * 12.9898 + y * 78.233 + salt * 37.719) * 43758.5453;
  return n - Math.floor(n);
};

/** WHEAT/CORN STALK BASE: the rooted tuft under a crop crown — a leaning fan
 *  of stalks off a position-seeded bearing (the crown itself rides the canopy
 *  pass: wheatTops). Params: stalk. */
// TILLED EARTH — the parcel pass's furrowed soil strip (engine/settled.ts):
// a low soil ellipse stretched along the plow bearing (`rot`), scored with
// parallel furrow lines, so a lattice of strips laid on one bearing merges
// into one worked field under the crops. Deterministic — no per-draw hash.
const tilledEarth: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { soil?: ColorSpec; furrow?: ColorSpec };
  const { ctx, theme } = env;
  const soil = resolveColor(p.soil, theme, '#4a3c28');
  const furrow = resolveColor(p.furrow, theme, '#2e2517');
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = soil;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.05, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    // The plow grain: furrow scores along the long axis, clipped to the lobe.
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = furrow;
    ctx.lineWidth = Math.max(1, r * 0.09);
    for (let i = 0; i < 3; i++) {
      const fy = ((i + 0.5) / 3 - 0.5) * r * 1.15;
      const reach = r * Math.sqrt(Math.max(0.08, 1 - Math.pow(fy / (r * 0.85), 2)));
      ctx.beginPath();
      ctx.moveTo(-reach, fy);
      ctx.lineTo(reach, fy);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
};

const wheatStalk: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { stalk?: ColorSpec };
  const { ctx, theme } = env;
  const stalk = resolveColor(p.stalk, theme, '#a8924a');
  const dark = shade(stalk, -0.35);
  for (const o of group) {
    const r = o.radius;
    const h = settledHash(o.pos.x, o.pos.y);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.8, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    const n = 6 + Math.floor(h * 4);
    ctx.strokeStyle = stalk;
    ctx.lineWidth = Math.max(1, r * 0.07);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + h * 6.28;
      const lean = 0.35 + settledHash(o.pos.x, o.pos.y, i + 1) * 0.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.18, Math.sin(a) * r * 0.12);
      ctx.lineTo(Math.cos(a) * r * lean, Math.sin(a) * r * lean * 0.7 - r * 0.25);
      ctx.stroke();
    }
    ctx.restore();
  }
};

/** THE WINDMILL TOWER: a coursed stone drum, cap boss and door notch — the
 *  sails are the LIVE canopy wheeling above it (windmillSails). */
const windmillTower: GroupPainter = (env, group) => {
  const { ctx } = env;
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.fillStyle = '#4a443a';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = withAlpha('#2c2820', 0.7);
    ctx.lineWidth = Math.max(1, r * 0.06);
    for (const f of [0.5, 0.72, 0.92]) { ctx.beginPath(); ctx.arc(0, 0, r * f, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#6a6152';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
    const a = o.rot ?? 0;
    ctx.fillStyle = '#241c12';
    ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, r * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
};

/** A CHIMNEY STACK: the tenement crest's roofline silhouette — a mortared
 *  brick rect with its cap and flue shadow (inert art on the wall mass). */
const chimneyStack: GroupPainter = (env, group) => {
  const { ctx } = env;
  for (const o of group) {
    const r = o.radius;
    const h = settledHash(o.pos.x, o.pos.y);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(h * 0.5 - 0.25);
    ctx.fillStyle = '#5a3a2a';
    ctx.fillRect(-r * 0.5, -r * 0.7, r, r * 1.4);
    ctx.strokeStyle = withAlpha('#2e1c12', 0.8);
    ctx.lineWidth = 1;
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(-r * 0.5, k * r * 0.28); ctx.lineTo(r * 0.5, k * r * 0.28); ctx.stroke(); }
    ctx.fillStyle = '#6e564a';
    ctx.fillRect(-r * 0.6, -r * 0.85, r * 1.2, r * 0.22);
    ctx.fillStyle = '#181210';
    ctx.beginPath(); ctx.ellipse(0, -r * 0.3, r * 0.26, r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
};

/** THE SKINNER'S RACK: two posts and the hide stretched between them, laced
 *  taut — the trade read from across the yard. Oriented by rot. */
const hideRack: GroupPainter = (env, group, def) => {
  const { ctx, theme } = env;
  const p = (def.params ?? {}) as { wood?: ColorSpec; hide?: ColorSpec; lacing?: ColorSpec };
  const wood = resolveColor(p.wood,theme,'#513b28'), hide = resolveColor(p.hide,theme,'#ad865d');
  const lacing = resolveColor(p.lacing,theme,'#d4b78b');
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    ctx.lineWidth = Math.max(1.6,r*.145); ctx.strokeStyle=wood;
    ctx.strokeRect(-r*.9,-r*.53,r*1.8,r*1.06);
    ctx.strokeStyle=shade(wood,.30); ctx.lineWidth=Math.max(.6,r*.045);
    ctx.strokeRect(-r*.92,-r*.56,r*1.8,r*1.06);
    ctx.beginPath(); ctx.moveTo(-r*.78,-r*.41);
    ctx.bezierCurveTo(-r*.35,-r*.23,-r*.22,-r*.60,0,-r*.34);
    ctx.quadraticCurveTo(r*.40,-r*.17,r*.76,-r*.42);
    ctx.quadraticCurveTo(r*.54,-r*.04,r*.78,r*.38);
    ctx.bezierCurveTo(r*.37,r*.16,r*.20,r*.54,-r*.04,r*.36);
    ctx.quadraticCurveTo(-r*.48,r*.19,-r*.75,r*.41);
    ctx.quadraticCurveTo(-r*.47,0,-r*.78,-r*.41); ctx.closePath();
    ctx.fillStyle=propSurface(ctx,hide,'fur',r); ctx.fill();
    ctx.strokeStyle=shade(hide,-.36); ctx.lineWidth=Math.max(.6,r*.045); ctx.stroke();
    ctx.strokeStyle=lacing; ctx.lineWidth=Math.max(.5,r*.036);
    for(const s of [-1,1]) for(const x of [-.71,-.27,.20,.72]) {
      ctx.beginPath(); ctx.moveTo(x*r,s*r*.30); ctx.lineTo((x+.09)*r,s*r*.54); ctx.stroke();
    }
    ctx.strokeStyle=withAlpha(shade(hide,.40),.72);
    ctx.beginPath(); ctx.moveTo(-r*.61,r*.07); ctx.bezierCurveTo(-r*.10,-r*.17,r*.20,r*.11,r*.55,-r*.03); ctx.stroke();
    ctx.restore();
  }
};

/** THE FLETCHER'S BUTT: a straw roundel on its stake — concentric rings and
 *  a stuck shaft or two (position-seeded). */
const targetButt: GroupPainter = (env, group) => {
  const { ctx } = env;
  for (const o of group) {
    const r = o.radius;
    const h = settledHash(o.pos.x, o.pos.y);
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(-r * 0.08, 0, r * 0.16, r * 0.8);
    ctx.fillStyle = '#c8b06a';
    ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a744a';
    ctx.lineWidth = Math.max(1, r * 0.07);
    for (const f of [0.52, 0.32]) { ctx.beginPath(); ctx.arc(0, -r * 0.1, r * f, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#5a1e1e';
    ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.14, 0, Math.PI * 2); ctx.fill();
    const shafts = h > 0.4 ? (h > 0.75 ? 2 : 1) : 0;
    ctx.strokeStyle = '#2c241a';
    ctx.lineWidth = Math.max(1, r * 0.06);
    for (let k = 0; k < shafts; k++) {
      const a = settledHash(o.pos.x, o.pos.y, 5 + k) * Math.PI * 2;
      const px = Math.cos(a) * r * 0.3, py = -r * 0.1 + Math.sin(a) * r * 0.3;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + r * 0.4, py - r * 0.3); ctx.stroke();
    }
    ctx.restore();
  }
};

/** A SEWER GRATE: the undercity's door — a ringed iron grille set into the
 *  paving, dark between the bars (what's down there is not the street's
 *  business until you dwell on it). */
const sewerGrate: GroupPainter = (env, group) => {
  const { ctx } = env;
  for (const o of group) {
    const r = o.radius;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.fillStyle = '#101410';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a3f3a';
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = Math.max(1, r * 0.09);
    const h = settledHash(o.pos.x, o.pos.y);
    ctx.rotate(h * Math.PI);
    for (let k = -2; k <= 2; k++) {
      const x = k * r * 0.3;
      const half = Math.sqrt(Math.max(0, r * 0.8 * r * 0.8 - x * x));
      ctx.beginPath(); ctx.moveTo(x, -half); ctx.lineTo(x, half); ctx.stroke();
    }
    ctx.restore();
  }
};

/** GRATE-LIGHT: the shaft of street-day falling into the dark — a soft cool
 *  pool with a brighter core (the light layer amplifies it at need). */
const lightShaft: GroupPainter = (env, group) => {
  const { ctx } = env;
  for (const o of group) {
    const r = o.radius;
    const g2 = ctx.createRadialGradient(o.pos.x, o.pos.y, 0, o.pos.x, o.pos.y, r * 1.4);
    g2.addColorStop(0, withAlpha('#d8e8f0', 0.28));
    g2.addColorStop(0.5, withAlpha('#b8d0dc', 0.12));
    g2.addColorStop(1, withAlpha('#b8d0dc', 0));
    ctx.fillStyle = g2;
    ctx.fillRect(o.pos.x - r * 1.5, o.pos.y - r * 1.5, r * 3, r * 3);
    ctx.fillStyle = withAlpha('#e8f4f8', 0.2);
    ctx.beginPath(); ctx.ellipse(o.pos.x, o.pos.y, r * 0.5, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    // Specks cross the illuminated patch and disappear at its edges.
    for (let i=0;i<3;i++) {
      const seat = hash01(o.pos.x,o.pos.y,54+i);
      const u = (env.time*(.19+seat*.08)+seat+i/3)%1;
      ctx.fillStyle = withAlpha('#f1e9c9',.59*Math.sin(Math.PI*u));
      ctx.beginPath(); ctx.arc(o.pos.x+(u-.5)*r*1.05, o.pos.y+(seat-.5)*r*.79-r*u*.36,
        Math.max(.65,r*.04),0,Math.PI*2); ctx.fill();
    }
  }
};

/** THE CULVERT STAIR: the drain-mouth the sewer lane's wells wear — a
 *  kerbstone ring sunk into the paving, worked treads descending ALONG the
 *  doodad's rot (the tunnel's first bearing) so the street reads which way
 *  the drain runs before anyone climbs down. Form-rolled like the cave
 *  mouths (no two alike): real voussoir stones with the course BROKEN over
 *  the treads' exit and the odd slumped block, a damp stain + moss flecks
 *  skirting the lip into the surrounding paving. Time-free (bakeWhole
 *  'static'); the skirt fans past the disc, so the visual row carries
 *  bakeScope. */
interface CulvertStairParams {
  /** Kerb ring stone. */
  stone?: ColorSpec;
  /** Moss/damp accent — fleck skirt, kerb seams. */
  moss?: ColorSpec;
  /** The dark past the last tread. */
  throat?: ColorSpec;
}
const culvertStair: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as CulvertStairParams;
  const { ctx, theme } = env;
  const stone = resolveColor(p.stone, theme, '#3f5248');
  const moss = resolveColor(p.moss, theme, '#54745c');
  const throatCol = resolveColor(p.throat, theme, '#070b08');
  const ramp = rampOf(stone, materialOf('stone'));
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 7) | 0) >>> 0;
    const r = o.radius;
    const R = r * 1.3;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    // THE SKIRT: damp stain fanning off the lip, moss flecks seeding the
    // paving seams — the mouth's tessellation into the street around it.
    ctx.globalAlpha = 0.2;
    const sg = ctx.createRadialGradient(r * 0.2, 0, r * 0.5, r * 0.2, 0, r * 2.5);
    sg.addColorStop(0, shade(stone, -0.4));
    sg.addColorStop(1, withAlpha(shade(stone, -0.4), 0));
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.ellipse(r * 0.2, 0, r * 2.5, r * 2.1, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = hash01(i, seed + 11) * Math.PI * 2;
      const d = r * (1.5 + hash01(i, seed + 17) * 0.9);
      ctx.globalAlpha = 0.3 + hash01(i, seed + 23) * 0.25;
      ctx.fillStyle = shade(moss, hash01(i, seed + 29) * 0.2 - 0.25);
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.9,
        1.2 + hash01(i, seed + 31) * 2.2, 1 + hash01(i, seed + 37) * 1.6, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // THE THROAT: the drain's own dark, rim-lifted so the hole reads round.
    const tg = ctx.createRadialGradient(0, 0, R * 0.15, 0, 0, R);
    tg.addColorStop(0, throatCol);
    tg.addColorStop(0.72, throatCol);
    tg.addColorStop(1, shade(throatCol, 0.35));
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    // TREADS: worked slabs marching +X into the tunnel, each darker and the
    // channel narrowing, edges wobbled by hash — the descent reads.
    const steps = 5;
    for (let s = 0; s < steps; s++) {
      const t = s / (steps - 1);
      const x0 = -R * 0.72 + t * R * 1.28;
      const hw = R * (0.62 - t * 0.2);
      const wob = (hash01(s, seed + 41) - 0.5) * R * 0.06;
      ctx.fillStyle = shade(stone, 0.24 - t * 0.5);
      ctx.beginPath();
      ctx.moveTo(x0, -hw + wob);
      ctx.lineTo(x0 + R * 0.24, -hw * 0.92 + wob);
      ctx.lineTo(x0 + R * 0.24, hw * 0.92 + wob);
      ctx.lineTo(x0, hw + wob);
      ctx.closePath();
      ctx.fill();
      // The riser lip in shadow.
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(x0 + R * 0.19, -hw * 0.92 + wob, R * 0.05, hw * 1.84);
    }
    // The dark past the last tread — the duct swallowing the stair.
    ctx.fillStyle = throatCol;
    ctx.beginPath();
    ctx.moveTo(R * 0.56, -R * 0.42);
    ctx.lineTo(R * 1.02, -R * 0.3);
    ctx.lineTo(R * 1.02, R * 0.3);
    ctx.lineTo(R * 0.56, R * 0.42);
    ctx.closePath();
    ctx.fill();
    // THE KERB RING: real form-rolled stones around the lip, the course
    // broken over the treads' exit and the odd block slumped outward —
    // built once, settled since.
    const n = 7 + (seed % 3);
    const gap = 0.62;
    const squash = 0.88 + hash01(seed, 3) * 0.12;
    for (let i = 0; i < n; i++) {
      const a = gap + ((i + 0.5) / n) * (Math.PI * 2 - gap * 2)
        + (hash01(i, seed + 47) - 0.5) * 0.12;
      const d = R * (0.98 + (hash01(i, seed + 53) < 0.18 ? 0.16 : 0) + hash01(i, seed + 59) * 0.08);
      drawRockBody(ctx, {
        cx: Math.cos(a) * d, cy: Math.sin(a) * d * 0.96,
        r: r * (0.3 + hash01(i, seed + 61) * 0.14), seed: seed + i * 7 + 5, squash,
      }, ramp, withAlpha(shade(moss, -0.08), 0.6), 1, false);
    }
    // Moss dabs riding a couple of kerb seams.
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = moss;
    for (let i = 0; i < 3; i++) {
      const a = gap + hash01(i, seed + 67) * (Math.PI * 2 - gap * 2);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * R, Math.sin(a) * R * 0.96, r * (0.06 + hash01(i, seed + 71) * 0.08), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

// --- THE ROOT LATTICE KIT (engine/massif.ts layRootLattice's tier ladder) ----

/** THE TAPROOT RUN — the lattice's heavy tier: an elongated root knuckle
 *  along the run's own bearing. The drawn capsule IS the hit surface
 *  (DoodadRule.surface hw 1.4 / hh 0.55 of the radius — keep them in
 *  agreement): a knobbed rope of wood, bark-grained, lit along its crest,
 *  moss-flecked on the shade side. Time-free (bakeWhole 'static'). */
const rootRun: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { bark?: ColorSpec; moss?: ColorSpec; pale?: ColorSpec };
  const { ctx, theme } = env;
  const bark = resolveColor(p.bark, theme, '#4a3a24');
  const moss = resolveColor(p.moss, theme, shade(bark, -0.18));
  const pale = resolveColor(p.pale, theme, shade(bark, 0.3));
  for (const o of group) {
    const seed = ((o.pos.x * 13 + o.pos.y * 31) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    const L = o.radius * 1.4, W = o.radius * 0.55;
    // The rope: a rounded capsule, then knuckle bulges strung along it so
    // adjacent segments merge into one knobbed run instead of a hose.
    ctx.fillStyle = bark;
    ctx.beginPath();
    ctx.roundRect(-L, -W, L * 2, W * 2, W);
    ctx.fill();
    const knots = 2 + (seed % 2);
    for (let i = 0; i < knots; i++) {
      const kx = (hash01(i, seed + 3) * 2 - 1) * L * 0.7;
      const kr = W * (0.85 + hash01(i, seed + 7) * 0.5);
      ctx.fillStyle = shade(bark, hash01(i, seed + 11) * 0.12 - 0.04);
      ctx.beginPath();
      ctx.arc(kx, (hash01(i, seed + 13) - 0.5) * W * 0.5, kr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Shade keel + lit crest: a body you read as ROUND at a glance.
    ctx.strokeStyle = withAlpha(shade(bark, -0.42), 0.85);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-L * 0.9, W * 0.62);
    ctx.quadraticCurveTo(0, W * 0.95, L * 0.9, W * 0.62);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(pale, 0.7);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-L * 0.82, -W * 0.5);
    ctx.quadraticCurveTo(0, -W * 0.85, L * 0.82, -W * 0.5);
    ctx.stroke();
    // Bark grain along the run.
    ctx.strokeStyle = withAlpha(shade(bark, -0.28), 0.55);
    ctx.lineWidth = 1;
    for (const f of [-0.15, 0.28]) {
      ctx.beginPath();
      ctx.moveTo(-L * 0.75, W * f);
      ctx.quadraticCurveTo(0, W * (f + 0.18), L * 0.75, W * f);
      ctx.stroke();
    }
    // Moss on the shade flank of older runs.
    if (hash01(1, seed + 17) < 0.5) {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = moss;
      ctx.beginPath();
      ctx.ellipse((hash01(2, seed + 19) - 0.5) * L, W * 0.3, L * 0.28, W * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
};

/** THE FEEDER ROOT — the lattice's low tier: a half-buried walk-over cord.
 *  A soil-shadow understroke, the cord itself, one lit ridge — flat enough
 *  to read as floor relief, oriented so chained discs run as one line. */
const rootCord: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { bark?: ColorSpec; shadow?: ColorSpec };
  const { ctx, theme } = env;
  const bark = resolveColor(p.bark, theme, '#3e321f');
  const soil = resolveColor(p.shadow, theme, shade(bark, -0.4));
  ctx.lineCap = 'round';
  for (const o of group) {
    const seed = ((o.pos.x * 7 + o.pos.y * 23) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    const L = o.radius * 1.55, W = o.radius * 0.42;
    // Soil shadow: the ground taking the cord.
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = soil;
    ctx.beginPath();
    ctx.roundRect(-L, -W * 0.7 + 1.6, L * 2, W * 1.8, W);
    ctx.fill();
    // The cord, bowed a touch so runs read grown, not drafted.
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = shade(bark, hash01(1, seed) * 0.1 - 0.05);
    ctx.beginPath();
    ctx.roundRect(-L, -W, L * 2, W * 1.7, W);
    ctx.fill();
    // The lit ridge.
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = shade(bark, 0.32);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-L * 0.8, -W * 0.35);
    ctx.quadraticCurveTo(0, -W * 0.7, L * 0.8, -W * 0.35);
    ctx.stroke();
    // Side rootlets, sparse.
    if (hash01(2, seed + 5) < 0.6) {
      ctx.strokeStyle = withAlpha(shade(bark, -0.15), 0.7);
      ctx.lineWidth = 1;
      const a = hash01(3, seed + 9) < 0.5 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(L * (hash01(4, seed + 13) - 0.5), W * 0.4 * a);
      ctx.quadraticCurveTo(L * 0.3, W * 1.6 * a, L * 0.55, W * 2.3 * a);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
};

/** THE ROOT HAIR — the fuzz tier: a splay of fine feeder-hairs, pale for
 *  want of sun, with a nodule or two where the hair meets the loam. */
const rootHairs: GroupPainter = (env, group, def) => {
  const p = (def.params ?? {}) as { color?: ColorSpec; pale?: ColorSpec };
  const { ctx, theme } = env;
  const base = resolveColor(p.color, theme, '#584a30');
  const pale = resolveColor(p.pale, theme, shade(base, 0.42));
  ctx.lineCap = 'round';
  for (const o of group) {
    const seed = ((o.pos.x * 19 + o.pos.y * 11) | 0) >>> 0;
    ctx.save();
    ctx.translate(o.pos.x, o.pos.y);
    ctx.rotate(o.rot ?? 0);
    const hairs = 4 + (seed % 3);
    for (let i = 0; i < hairs; i++) {
      const a = (i / hairs) * Math.PI * 2 + hash01(i, seed) * 0.8;
      const len = o.radius * (0.75 + hash01(i, seed + 5) * 0.5);
      const bow = (hash01(i, seed + 9) - 0.5) * len * 0.8;
      ctx.strokeStyle = withAlpha(i % 2 ? pale : base, 0.8);
      ctx.lineWidth = 1 + hash01(i, seed + 13) * 0.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(
        Math.cos(a) * len * 0.5 + Math.cos(a + Math.PI / 2) * bow,
        Math.sin(a) * len * 0.5 + Math.sin(a + Math.PI / 2) * bow,
        Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }
    // Nodules at the heart.
    ctx.fillStyle = withAlpha(shade(base, -0.2), 0.85);
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.6, o.radius * 0.16), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};

const harborHorn:GroupPainter=({ctx},group)=>{
  for(const o of group){
    ctx.save();ctx.translate(o.pos.x,o.pos.y);ctx.rotate(o.rot??0);
    drawMusterHorn(ctx,o.radius);ctx.restore();
  }
};

export const PAINTERS: Record<string, GroupPainter> = {
  harborHorn,
  altarBody: () => {}, // drawAltars owns the slab and field together; never paint a second body here.
  creatureTerrain,
  wheatStalk, windmillTower, chimneyStack, hideRack, targetButt, sewerGrate, lightShaft, culvertStair,
  trackGroove, shearDisc, rimeFlail, bumperDome, rollingStone, floorPlate, dartBolt,
  liquid, chasmPit, groundFissure, cliffMass, mound, boulder, cairn: cairnPainter, scree,
  shard, vent, pod, dome, bones, surgicalGrave, slab, sparkle, platformRing, marrowWell,
  kelp, coral, sapling, plank, dock, palisade, windowSlit, caveMouth, hatch,
  pastureSignal, holdfastStand, boroughSignal, campfire, groundShadow, trunk, brush, fern, vineMat, gravelPath, tilledEarth, shimmer, fogFloor,
  hyphae, shelfFungus, toadstools,
  membrane, veins, eyeStalk, ribArch, teethRow,
  clotMound, arteryStalk, sphincterDoor, membraneSeal, villusBed, lashBed, gutKnuckle, ocularKnot, colossalHeart,
  watcherStone, hungBell, spiralStone,
  chitinFin, umbilic, mawPit, swarmHabitat: paintSwarmHabitat,
  finBlade, impaler, groundChain, stairFlight,
  cactus, duneCrest, saltPillar, boneArch, awningPoles, mirageGhost, web, deadTree, stump, log, snowman, signpost, serviceSign, firewoodPile, splitWoodStack,
  fountain, well, lanternPost, bench, marketStall, brokenCart,
  plagueCart, shallowGrave,
  scarecrow, hayBale, potCluster, rubble, bannerPost,
  statue, wayshrine, gallows, fishingRack, kilnMound,
  tentacleField, pentagram, wardSeal, bonePile, boneShelf, leyLine, crowdRow, door, breach, landmass, beacon, surveySpire, fallback,
  pyre, hangingCage, warBanner, hellforge,
  gateArch, tortureRack, buttressRoot, wallFronds, vineCoil,
  kennelHut, feedTrough, tetherPost,
  rootRun, rootCord, rootHairs,
};

// --- CANOPY CROWN PAINTERS (drawn ABOVE actors, proximity-faded) -------------

export type CanopyPainter = (env: PaintEnv, o: Doodad, alpha: number, params: Record<string, unknown>) => void;

/** The BRAMBLE MASS — a thicket's crown as a real tangle: scallop-lobed
 *  silhouette (seeded, no two alike), crossing vine strokes bowing out past
 *  the rim, thorn barbs studding the outer arcs, chance-rolled dark berry
 *  clusters, a sun-side dapple. Briarwood crowns ride the same painter a
 *  size up. Everything multiplies the walk-under fade alpha. */
const bramble: CanopyPainter = (env, o, alpha, params) => {
  const p = params as {
    fill?: ColorSpec; edge?: ColorSpec; spine?: ColorSpec;
    thorns?: boolean; berries?: { color?: ColorSpec; chance?: number };
    /** Whole-crown breath in radians — REQUIRES the kind's canopy `live`
     *  flag (a baked crown never moves). The cut contract's tell. */
    sway?: number;
  };
  const { ctx, theme, time } = env;
  const fill = resolveColor(p.fill, theme, '#2c4424');
  const edge = resolveColor(p.edge, theme, 'rgba(0,0,0,0.4)');
  const spine = resolveColor(p.spine, theme, shade(fill, 0.28));
  const seed = ((o.pos.x * 11 + o.pos.y * 5) | 0) >>> 0;
  ctx.save();
  ctx.translate(o.pos.x, o.pos.y);
  if (o.rot !== undefined) ctx.rotate(o.rot);
  if (p.sway) ctx.rotate(Math.sin(time * 1.15 + seed * 0.7) * p.sway);
  ctx.globalAlpha = alpha;
  // Under-heart: the tangle's own dark depth.
  ctx.fillStyle = shade(fill, -0.42);
  ctx.beginPath();
  ctx.arc(0, 0, o.radius * 0.88, 0, Math.PI * 2);
  ctx.fill();
  // Scalloped tangle lobes ringing the mass.
  const lobes = 6 + (seed % 3);
  const lobe = (lx: number, ly: number, lr: number, tone: string): void => {
    ctx.fillStyle = tone;
    ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const rr = lr * (0.82 + 0.18 * Math.abs(Math.sin(a * 3 + lx + ly)));
      const x = lx + Math.cos(a) * rr, y = ly + Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.quadraticCurveTo(lx + Math.cos(a - 0.4) * rr * 1.08, ly + Math.sin(a - 0.4) * rr * 1.08, x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(fill, -0.52), 0.4);
    ctx.lineWidth = 1;
    ctx.stroke();
  };
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2 + hash01(i, seed) * 0.5;
    const d = o.radius * (0.5 + hash01(i, seed + 7) * 0.14);
    lobe(Math.cos(a) * d, Math.sin(a) * d,
      o.radius * (0.36 + hash01(i, seed + 11) * 0.14),
      i % 2 ? fill : shade(fill, -0.13));
  }
  lobe(-o.radius * 0.08, -o.radius * 0.08, o.radius * 0.46, shade(fill, 0.04));
  // THE TANGLE: vine strokes crossing the mass and bowing out past the rim —
  // the thicket escaping itself.
  ctx.lineCap = 'round';
  const vines = 8 + (seed % 4);
  for (let i = 0; i < vines; i++) {
    const a0 = hash01(i, seed + 31) * Math.PI * 2;
    const a1 = a0 + 1.6 + hash01(i, seed + 37) * 2.2;
    const r0 = o.radius * (0.2 + hash01(i, seed + 41) * 0.55);
    const r1 = o.radius * (0.2 + hash01(i, seed + 43) * 0.6);
    const mid = (a0 + a1) / 2;
    const bow = o.radius * (0.88 + hash01(i, seed + 53) * 0.3);
    ctx.strokeStyle = withAlpha(i % 3 ? shade(fill, -0.32) : spine, 0.75);
    ctx.lineWidth = 1.2 + hash01(i, seed + 47) * 1.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0);
    ctx.quadraticCurveTo(Math.cos(mid) * bow, Math.sin(mid) * bow,
      Math.cos(a1) * r1, Math.sin(a1) * r1);
    ctx.stroke();
  }
  // THORNS: barbs studding the outer arcs.
  if (p.thorns !== false) {
    ctx.fillStyle = withAlpha(shade(fill, 0.45), 0.9);
    const n = 7 + (seed % 4);
    for (let i = 0; i < n; i++) {
      const a = hash01(i, seed + 61) * Math.PI * 2;
      const rr = o.radius * (0.84 + hash01(i, seed + 67) * 0.2);
      const bx = Math.cos(a) * rr, by = Math.sin(a) * rr;
      const ta = a + (hash01(i, seed + 71) - 0.5) * 1.0;
      const len = o.radius * 0.1;
      const px = Math.cos(ta + Math.PI / 2) * len * 0.32;
      const py = Math.sin(ta + Math.PI / 2) * len * 0.32;
      ctx.beginPath();
      ctx.moveTo(bx - px, by - py);
      ctx.lineTo(bx + px, by + py);
      ctx.lineTo(bx + Math.cos(ta) * len, by + Math.sin(ta) * len);
      ctx.closePath();
      ctx.fill();
    }
  }
  // BERRIES: dark clusters where the sun reaches (chance-rolled).
  if (p.berries && hash01(seed, 81) < (p.berries.chance ?? 0.35)) {
    const bc = resolveColor(p.berries.color, theme, '#3a1830');
    const clusters = 2 + (seed % 2);
    for (let c = 0; c < clusters; c++) {
      const a = VIS_CFG.lightAngle + (hash01(c, seed + 87) - 0.5) * 1.8;
      const d = o.radius * (0.42 + hash01(c, seed + 91) * 0.3);
      const cx = Math.cos(a) * d, cy = Math.sin(a) * d;
      for (let k = 0; k < 4 + (c % 2); k++) {
        const ka = hash01(k, seed + c * 13 + 97) * Math.PI * 2;
        const kd = hash01(k, seed + c * 13 + 101) * o.radius * 0.08;
        const bx2 = cx + Math.cos(ka) * kd, by2 = cy + Math.sin(ka) * kd;
        ctx.fillStyle = bc;
        ctx.beginPath(); ctx.arc(bx2, by2, 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = withAlpha('#ffffff', 0.4);
        ctx.beginPath(); ctx.arc(bx2 - 0.5, by2 - 0.5, 0.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Sun-side dapple + the mass's outer edge.
  ctx.globalAlpha = alpha * 0.28;
  ctx.fillStyle = shade(fill, 0.32);
  ctx.beginPath();
  ctx.ellipse(Math.cos(VIS_CFG.lightAngle) * o.radius * 0.34,
    Math.sin(VIS_CFG.lightAngle) * o.radius * 0.34,
    o.radius * 0.5, o.radius * 0.36, VIS_CFG.lightAngle, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, o.radius * 0.97, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
};

/** Palm crowns: radiating fronds over the trunk. */
const palmCrown: CanopyPainter = (env, o, alpha) => {
  const { ctx, theme } = env;
  ctx.save();
  ctx.translate(o.pos.x, o.pos.y);
  if (o.rot !== undefined) ctx.rotate(o.rot);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#5a4326';
  ctx.fillRect(-o.radius * 0.1, -o.radius * 0.2, o.radius * 0.2, o.radius * 0.6);
  ctx.strokeStyle = theme.tree ?? '#2c7a3a';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(0, -o.radius * 0.15);
    ctx.quadraticCurveTo(
      Math.cos(a) * o.radius * 0.7, -o.radius * 0.4 + Math.sin(a) * o.radius * 0.5,
      Math.cos(a) * o.radius * 1.1, -o.radius * 0.2 + Math.sin(a) * o.radius * 0.8);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a6a2a';
  ctx.beginPath();
  ctx.arc(0, -o.radius * 0.2, o.radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
};

/** Fungal crowns (giant mushroom / fruiting tower) — the whole palette rides
 *  params now (cap/glow/stalk/speck), plus GILL fringes under each rim and
 *  wart SPECKS on the dome: one crown painter, every biome's mushroom. */
const mushroomCrown: CanopyPainter = (env, o, alpha, params) => {
  const p = params as {
    caps?: number; cap?: ColorSpec; glow?: ColorSpec; stalk?: ColorSpec;
    speck?: ColorSpec; specks?: boolean; gills?: boolean;
  };
  const { ctx, theme } = env;
  const caps = p.caps ?? 1;
  const capCol = resolveColor(p.cap, theme, '#5a8a3a');
  const glowCol = resolveColor(p.glow, theme, '#8fd06f');
  const gillCol = shade(resolveColor(p.stalk, theme, '#3a2a5a'), 0.3);
  const seed = ((o.pos.x * 13 + o.pos.y * 11) | 0) >>> 0;
  // The breath lives in the LIGHT LAYER now (the kind's light.flicker — the
  // glow_cap doctrine: ambient pulses ride the light pass at parity with
  // every other emissive). The painted bloom bakes at mid-breath, which is
  // what CANOPY_STATIC membership asserts: no time reads, pure
  // (radius, position seed, params, theme).
  const breath = 0.55;
  ctx.save();
  ctx.translate(o.pos.x, o.pos.y);
  // The CAP ITSELF is the canopy, seen from ABOVE: a shaded dome with its
  // gill spokes peeking past the rim and the bioluminescence seeping out
  // under the edge. The stalk lives on the GROUND (the trunk painter) —
  // nothing floats on top of anything.
  const drawCap = (cx: number, cy: number, cr: number, ci: number): void => {
    // Under-rim bloom: the light escaping the gills.
    ctx.globalAlpha = alpha * (0.16 + 0.12 * breath);
    const ug = ctx.createRadialGradient(cx, cy, cr * 0.7, cx, cy, cr * 1.25);
    ug.addColorStop(0, withAlpha(glowCol, 0.5));
    ug.addColorStop(1, withAlpha(glowCol, 0));
    ctx.fillStyle = ug;
    ctx.beginPath(); ctx.arc(cx, cy, cr * 1.25, 0, Math.PI * 2); ctx.fill();
    // Gill spokes peeking past the dome's rim.
    if (p.gills !== false) {
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = gillCol;
      ctx.lineWidth = Math.max(1, cr * 0.05);
      const gills = Math.max(9, Math.round(cr / 3.2));
      for (let g = 0; g < gills; g++) {
        const a = (g / gills) * Math.PI * 2 + ci * 0.7;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * cr * 0.84, cy + Math.sin(a) * cr * 0.84);
        ctx.lineTo(cx + Math.cos(a) * cr, cy + Math.sin(a) * cr);
        ctx.stroke();
      }
    }
    // The dome: bright pole offset sunward, falling to a shaded rim.
    ctx.globalAlpha = alpha;
    const L = VIS_CFG.lightAngle;
    const px = cx + Math.cos(L) * cr * 0.22, py = cy + Math.sin(L) * cr * 0.22;
    const dg = ctx.createRadialGradient(px, py, 0, cx, cy, cr);
    dg.addColorStop(0, shade(capCol, 0.24));
    dg.addColorStop(0.62, capCol);
    dg.addColorStop(1, shade(capCol, -0.3));
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = withAlpha(shade(capCol, -0.5), 0.8);
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // Wart specks riding the dome.
    if (p.specks) {
      const sc = resolveColor(p.speck, theme, '#e8f2da');
      ctx.fillStyle = withAlpha(sc, 0.85);
      const n = 4 + ((seed + ci * 7) % 4);
      for (let k = 0; k < n; k++) {
        const ka = hash01(k, seed + ci * 17) * Math.PI * 2;
        const kd = Math.sqrt(hash01(k, seed + ci * 19)) * cr * 0.72;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(ka) * kd, cy + Math.sin(ka) * kd,
          cr * 0.07 + 0.6, cr * 0.05 + 0.5, ka, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // The glow bleeding through the dome's thin crown.
    ctx.globalAlpha = alpha * (0.2 + 0.18 * breath);
    ctx.fillStyle = glowCol;
    ctx.beginPath(); ctx.arc(px, py, cr * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = alpha;
  };
  if (caps <= 1) {
    drawCap(0, 0, o.radius * 0.96, 0);
  } else {
    // A fruiting TOWER from above: the big crown, smaller caps stepping off.
    drawCap(0, 0, o.radius * 0.8, 0);
    for (let i = 1; i < caps; i++) {
      const a = hash01(i, seed + 29) * Math.PI * 2;
      const d = o.radius * (0.55 + 0.14 * i);
      drawCap(Math.cos(a) * d, Math.sin(a) * d, o.radius * (0.46 - i * 0.08), i);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
};

/** A LUSH DECIDUOUS CROWN — layered scallop-edged leaf lobes (the bush's
 *  grammar at canopy scale) with a sun-lit side and a dark under-heart. */
const leafCrown: CanopyPainter = (env, o, alpha, params) => {
  const p = params as { fill?: ColorSpec; broadleaf?: BroadleafCrownSpec };
  const { ctx, theme } = env;
  const base = resolveColor(p.fill, theme, theme.tree ?? '#2c4424');
  const seed = ((o.pos.x * 17 + o.pos.y * 3) | 0) >>> 0;
  ctx.save();
  ctx.translate(o.pos.x, o.pos.y);
  if (o.rot !== undefined) ctx.rotate(o.rot);
  ctx.globalAlpha = alpha;
  if (p.broadleaf) {
    paintBroadleafCrown(ctx, o.radius, base, seed, p.broadleaf);
    ctx.restore(); return;
  }
  // Under-heart: the crown's own depth.
  ctx.fillStyle = shade(base, -0.4);
  ctx.beginPath();
  ctx.arc(0, 0, o.radius * 0.92, 0, Math.PI * 2);
  ctx.fill();
  // Leaf lobes ringing the crown + a center clump, scallop-edged.
  const lobes = 6 + (seed % 3);
  const lobe = (lx: number, ly: number, lr: number, tone: string): void => {
    ctx.fillStyle = tone;
    ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const rr = lr * (0.84 + 0.16 * Math.abs(Math.sin(a * 4 + lx)));
      const x = lx + Math.cos(a) * rr, y = ly + Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.quadraticCurveTo(lx + Math.cos(a - 0.4) * rr * 1.1, ly + Math.sin(a - 0.4) * rr * 1.1, x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(base, -0.5), 0.4);
    ctx.lineWidth = 1;
    ctx.stroke();
  };
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2 + (seed % 5) * 0.4;
    const d = o.radius * 0.55;
    lobe(Math.cos(a) * d, Math.sin(a) * d, o.radius * (0.4 + hash01(i, seed) * 0.12),
      i % 2 ? base : shade(base, -0.14));
  }
  lobe(-o.radius * 0.1, -o.radius * 0.1, o.radius * 0.5, shade(base, 0.05));
  // CANOPY DAPPLE: soft dark wells where the crown opens toward the floor —
  // the broad low-frequency depth a BUSH deliberately lacks (bushes carry
  // discrete leaf detail instead; that contrast is the clump-clarity rule).
  for (let i = 0; i < 3 + (seed % 3); i++) {
    const a = hash01(i, seed + 91) * Math.PI * 2;
    const d = Math.sqrt(hash01(i, seed + 97)) * o.radius * 0.6;
    ctx.globalAlpha = alpha * 0.22;
    ctx.fillStyle = shade(base, -0.55);
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d,
      o.radius * (0.12 + hash01(i, seed + 101) * 0.1), o.radius * 0.09,
      hash01(i, seed + 103) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = alpha;
  // Sun-side lit rim.
  ctx.globalAlpha = alpha * 0.5;
  ctx.strokeStyle = shade(base, 0.3);
  ctx.lineWidth = Math.max(1.5, o.radius * 0.07);
  ctx.beginPath();
  ctx.arc(-o.radius * 0.12, -o.radius * 0.12, o.radius * 0.7, -2.7, -1.0);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
};

/** A PETRIFIED CROWN from above: the broadleaf mass turned to STONE — flat
 *  fracture FACETS with straight edges where leafCrown scallops, fissure
 *  cracks radiating between the plates, a dusting of lichen where weather
 *  found purchase. Reads as dead mineral beside any living green at a
 *  glance (the Karst clarity rule: you must know what shatters). Time-free
 *  and world-free on purpose — CANOPY_STATIC bakes it, so a sealed weald
 *  roof costs what any forest roof costs. `elder: true` runs paler and
 *  carries a full ring-fissure (the never-breaking anchor's tell). */
const stoneCrown: CanopyPainter = (env, o, alpha, params) => {
  const p = params as { fill?: ColorSpec; elder?: boolean };
  const { ctx, theme } = env;
  const base = resolveColor(p.fill, theme, '#8a857a');
  const seed = ((o.pos.x * 17 + o.pos.y * 3) | 0) >>> 0;
  ctx.save();
  ctx.translate(o.pos.x, o.pos.y);
  if (o.rot !== undefined) ctx.rotate(o.rot);
  ctx.globalAlpha = alpha;
  // Under-heart: the crown's own shadowed mass.
  ctx.fillStyle = shade(base, -0.42);
  ctx.beginPath();
  ctx.arc(0, 0, o.radius * 0.9, 0, Math.PI * 2);
  ctx.fill();
  // Fracture facets: an angular plate ring — STRAIGHT edges, no scallops.
  // Each plate is a wedge polygon; alternating tones + a sunward bias give
  // the crown its broken-mineral volume.
  const plates = 5 + (seed % 3);
  for (let i = 0; i < plates; i++) {
    const a0 = (i / plates) * Math.PI * 2 + (seed % 7) * 0.31;
    const a1 = ((i + 1) / plates) * Math.PI * 2 + (seed % 7) * 0.31;
    const rOut = o.radius * (0.78 + hash01(i, seed + 11) * 0.18);
    const rMid = o.radius * (0.34 + hash01(i, seed + 13) * 0.14);
    const am = (a0 + a1) / 2 + (hash01(i, seed + 17) - 0.5) * 0.3;
    const sun = Math.cos(am + 0.8) * 0.14; // sunward plates catch light
    ctx.fillStyle = shade(base, (i % 2 ? -0.1 : 0.04) + sun);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a0) * rMid, Math.sin(a0) * rMid);
    ctx.lineTo(Math.cos(a0 + 0.12) * rOut * 0.92, Math.sin(a0 + 0.12) * rOut * 0.92);
    ctx.lineTo(Math.cos(am) * rOut, Math.sin(am) * rOut);
    ctx.lineTo(Math.cos(a1 - 0.12) * rOut * 0.94, Math.sin(a1 - 0.12) * rOut * 0.94);
    ctx.lineTo(Math.cos(a1) * rMid, Math.sin(a1) * rMid);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(base, -0.55), 0.55);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  // The crown cap: a smaller offset plate cluster (the mass's high point).
  ctx.fillStyle = shade(base, 0.1);
  ctx.beginPath();
  const capN = 6;
  for (let k = 0; k <= capN; k++) {
    const a = (k / capN) * Math.PI * 2;
    const rr = o.radius * (0.32 + 0.08 * hash01(k % capN, seed + 23));
    const x = -o.radius * 0.08 + Math.cos(a) * rr, y = -o.radius * 0.08 + Math.sin(a) * rr;
    if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  // Fissures: dark cracks radiating between plates — the elder carries a
  // full ring-fissure besides (its unbreakable tell).
  ctx.strokeStyle = withAlpha(shade(base, -0.6), 0.7);
  ctx.lineWidth = Math.max(1, o.radius * 0.03);
  for (let i = 0; i < 3 + (seed % 3); i++) {
    const a = hash01(i, seed + 31) * Math.PI * 2;
    const r0 = o.radius * (0.18 + hash01(i, seed + 37) * 0.2);
    const r1 = o.radius * (0.62 + hash01(i, seed + 41) * 0.24);
    const kink = (hash01(i, seed + 43) - 0.5) * 0.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a + kink * 0.5) * (r0 + r1) * 0.5, Math.sin(a + kink * 0.5) * (r0 + r1) * 0.5);
    ctx.lineTo(Math.cos(a + kink) * r1, Math.sin(a + kink) * r1);
    ctx.stroke();
  }
  if (p.elder) {
    ctx.strokeStyle = withAlpha(shade(base, -0.5), 0.5);
    ctx.lineWidth = Math.max(1, o.radius * 0.035);
    ctx.beginPath();
    ctx.arc(0, 0, o.radius * 0.55, 0.4, Math.PI * 1.7);
    ctx.stroke();
  }
  // Lichen: sparse sage flecks where weather sat — the one living note.
  ctx.globalAlpha = alpha * 0.5;
  ctx.fillStyle = '#6a7a5a';
  for (let i = 0; i < 3 + (seed % 4); i++) {
    const a = hash01(i, seed + 53) * Math.PI * 2;
    const d = Math.sqrt(hash01(i, seed + 59)) * o.radius * 0.7;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, o.radius * (0.03 + hash01(i, seed + 61) * 0.04), 0, Math.PI * 2);
    ctx.fill();
  }
  // Sun-side lit rim, straight-segmented (mineral, not leaf).
  ctx.globalAlpha = alpha * 0.45;
  ctx.strokeStyle = shade(base, 0.32);
  ctx.lineWidth = Math.max(1.5, o.radius * 0.06);
  ctx.beginPath();
  ctx.arc(-o.radius * 0.1, -o.radius * 0.1, o.radius * 0.68, -2.6, -1.05);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
};

/** Evergreen crowns share native cached canopy placement. Optional needle
 *  boughs add seeded detail; omitting them retains the original star rings. */
const pineCrown: CanopyPainter = (env, o, alpha, params) => {
  const p = params as { fill?: ColorSpec; needles?: NeedleCrownSpec };
  const { ctx, theme } = env;
  const base = resolveColor(p.fill, theme, theme.tree ?? '#1e3a28');
  ctx.save();
  ctx.translate(o.pos.x, o.pos.y);
  ctx.rotate(o.rot ?? 0);
  ctx.globalAlpha = alpha;
  if(p.needles){
    paintNeedleCrown(ctx,o.radius,base,((o.pos.x*11+o.pos.y*5)|0)>>>0,p.needles);
    ctx.restore();return;
  }
  const layers: [number, string][] = [
    [1.0, shade(base, -0.18)],
    [0.66, base],
    [0.36, shade(base, 0.14)],
  ];
  for (const [f, tone] of layers) {
    ctx.fillStyle = tone;
    ctx.beginPath();
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const rr = o.radius * f * (i % 2 === 0 ? 1 : 0.62);
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(shade(base, -0.5), 0.45);
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = shade(base, 0.32);
  ctx.beginPath();
  ctx.arc(0, 0, o.radius * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
};

/** VOLUMETRIC FOG CLOUD — layered soft billows swirling and BREATHING over
 *  the bank (the dynamic murk). Rides the canopy fade, so it parts around
 *  the hero while covering everyone else inside. */
const fogCloud: CanopyPainter = (env, o, alpha, params) => {
  const p = params as { fill?: ColorSpec };
  const { ctx, theme, time } = env;
  const col = resolveColor(p.fill, theme, '#aab6c2');
  const seed = ((o.pos.x * 3 + o.pos.y * 7) | 0) >>> 0;
  // The whole bank breathes: radius swells and relaxes on a slow clock.
  const breathe = 1 + 0.07 * Math.sin(time * 0.5 + seed);
  ctx.save();
  ctx.translate(o.pos.x, o.pos.y);
  // Billow falloffs are constant profiles scaled by alpha — baked sprites
  // (see alphaDiscSprite), so the swirl costs six blits, not six gradient
  // allocations per bank per frame.
  const billow = alphaDiscSprite(col, [[0, 0.34], [0.7, 0.16], [1, 0]], 'fogB');
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + time * (0.1 + hash01(i, seed) * 0.08) * (i % 2 ? 1 : -1);
    const d = o.radius * 0.42 * breathe;
    const x = Math.cos(a) * d, y = Math.sin(a) * d;
    const r = o.radius * (0.5 + hash01(i, seed + 3) * 0.22) * breathe;
    ctx.drawImage(billow, x - r, y - r, r * 2, r * 2);
  }
  // A brighter core wisp so the bank reads as weather, not a paint smear.
  const core = alphaDiscSprite(shade(col, 0.25), [[0, 0.2], [1, 0]], 'fogC');
  const cr = o.radius * 0.5 * breathe;
  ctx.drawImage(core, -cr, -cr, cr * 2, cr * 2);
  ctx.globalAlpha = 1;
  ctx.restore();
};

/** A data-registered canopy kind with no bespoke crown: a translucent disc. */
const discCrown: CanopyPainter = (env, o, alpha) => {
  const { ctx, theme } = env;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = theme.tree ?? theme.obstacle;
  ctx.beginPath(); ctx.arc(o.pos.x, o.pos.y, o.radius, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
};

/** A SUN AWNING's cloth fly, riding the canopy pass: a taut striped
 *  rectangle canted on its poles, a bright sun-edge on the windward hem.
 *  Time-free (CANOPY_STATIC bakes it); the walk-under fade is the shade
 *  promise made visible — step beneath and the cloth ghosts open. */
const awningCloth: CanopyPainter = (env, o, alpha, params) => {
  const p = params as { cloth?: ColorSpec; stripe?: ColorSpec };
  const { ctx, theme } = env;
  const cloth = resolveColor(p.cloth, theme, '#b8683a');
  const stripe = resolveColor(p.stripe, theme, '#e8d8b0');
  const seed = ((o.pos.x * 7 + o.pos.y * 13) | 0) >>> 0;
  const r = o.radius;
  ctx.save();
  ctx.translate(o.pos.x, o.pos.y);
  ctx.rotate((o.rot ?? hash01(seed, 1) * Math.PI * 2));
  ctx.globalAlpha = alpha * 0.92;
  // The cloth: a slightly trapezoid quad (one edge sags off its shorter pole).
  const sag = r * (0.06 + hash01(seed, 3) * 0.08);
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(-r, -r * 0.62);
  ctx.lineTo(r, -r * 0.62 + sag);
  ctx.lineTo(r * 0.94, r * 0.62);
  ctx.lineTo(-r * 0.94, r * 0.62 - sag);
  ctx.closePath();
  ctx.fill();
  // Stripes along the weave.
  ctx.fillStyle = withAlpha(stripe, 0.8);
  for (let i = -2; i <= 2; i += 2) {
    ctx.fillRect(-r * 0.96, i * r * 0.18 - r * 0.07, r * 1.9, r * 0.14);
  }
  // The sun hem.
  ctx.strokeStyle = withAlpha(mix(cloth, '#ffffff', 0.45), 0.9);
  ctx.lineWidth = Math.max(1.2, r * 0.06);
  ctx.beginPath();
  ctx.moveTo(-r, -r * 0.62);
  ctx.lineTo(r, -r * 0.62 + sag);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
};

/** The KELP CROWN — a giant kelp's frond whorl riding the canopy pass: two
 *  LAYERS of tapered ribbon fronds (broad dark unders, bright narrow overs)
 *  radiating off-phase from the stipe, each swaying on its own current beat,
 *  the whole crown drifting slowly. The gaps BETWEEN ribbons are the design:
 *  the forest hides what stands in it in glimpses, never behind a solid
 *  disc — and the walk-under fade opens it the moment you step beneath. */
const kelpCrown: CanopyPainter = (env, o, alpha, params) => {
  const p = params as { color?: ColorSpec; rib?: ColorSpec; bladder?: ColorSpec };
  const { ctx, theme, time } = env;
  const base = resolveColor(p.color, theme, '#2f7a4a');
  const rib = resolveColor(p.rib, theme, shade(base, 0.34));
  const seed = ((o.pos.x * 7 + o.pos.y * 13) | 0) >>> 0;
  ctx.save();
  ctx.translate(o.pos.x, o.pos.y);
  ctx.rotate(Math.sin(time * 0.3 + seed * 0.1) * 0.06 + hash01(seed, 3) * Math.PI * 2);
  // The frond MAT first: a translucent scalloped under-disc that gives the
  // crown its mass — the ribbons above leave glimpse-gaps only at the rim.
  ctx.globalAlpha = alpha * 0.38;
  ctx.fillStyle = shade(base, -0.32);
  ctx.beginPath();
  for (let k = 0; k <= 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    const rr = o.radius * 0.78 * (0.86 + 0.14 * Math.abs(Math.sin(a * 3 + seed)));
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  const frond = (a: number, len: number, w0: number, tone: string, sway: number, la: number): void => {
    const tipA = a + sway;
    const tx = Math.cos(tipA) * len, ty = Math.sin(tipA) * len;
    const cx = Math.cos(a + sway * 0.5) * len * 0.55, cy = Math.sin(a + sway * 0.5) * len * 0.55;
    const px = Math.cos(a + Math.PI / 2) * w0, py = Math.sin(a + Math.PI / 2) * w0;
    ctx.globalAlpha = la;
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.moveTo(px * 0.5, py * 0.5);
    ctx.quadraticCurveTo(cx + px * 0.7, cy + py * 0.7, tx, ty);
    ctx.quadraticCurveTo(cx - px * 0.7, cy - py * 0.7, -px * 0.5, -py * 0.5);
    ctx.closePath();
    ctx.fill();
    // The midrib catching what light gets down here.
    ctx.strokeStyle = withAlpha(rib, 0.55);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(cx, cy, tx, ty);
    ctx.stroke();
  };
  // Under-layer: broad dark fronds.
  const under = 7 + (seed % 2);
  for (let i = 0; i < under; i++) {
    const a = (i / under) * Math.PI * 2 + hash01(i, seed) * 0.4;
    frond(a, o.radius * (0.82 + hash01(i, seed + 7) * 0.25),
      o.radius * (0.24 + hash01(i, seed + 11) * 0.06),
      shade(base, -0.3 + (hash01(i, seed + 13) - 0.5) * 0.1),
      Math.sin(time * 0.9 + i * 1.9 + seed) * 0.14, alpha * 0.85);
  }
  // Over-layer: brighter ribbons, off-phase.
  const over = 8 + (seed % 3);
  for (let i = 0; i < over; i++) {
    const a = (i / over) * Math.PI * 2 + 0.32 + hash01(i, seed + 17) * 0.4;
    frond(a, o.radius * (0.6 + hash01(i, seed + 19) * 0.32),
      o.radius * (0.16 + hash01(i, seed + 23) * 0.05),
      shade(base, 0.06 + (hash01(i, seed + 29) - 0.5) * 0.14),
      Math.sin(time * 1.15 + i * 2.3 + seed * 0.7) * 0.18, alpha);
  }
  // Gas bladders crowding the crown's heart.
  const bl = resolveColor(p.bladder, theme, shade(base, 0.45));
  ctx.globalAlpha = alpha * 0.9;
  ctx.fillStyle = bl;
  for (let i = 0; i < 3 + (seed % 3); i++) {
    const a = hash01(i, seed + 31) * Math.PI * 2;
    const d = o.radius * (0.12 + hash01(i, seed + 37) * 0.2);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 1.6 + hash01(i, seed + 41) * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
};

/** THE LIANA CURTAIN — a bough slung across the lane trailing hanging vine
 *  strands: bodies part it (walk-through), eyes do not (its rule blocks
 *  sight), and the occlude fade IS the parting — the strands ghost open for
 *  whoever stands beneath. Strands sway live off-phase; paired leaves ride
 *  each fall; a chance bloom hangs where the light never reaches. */
const lianaCurtain: CanopyPainter = (env, o, alpha, params) => {
  const p = params as { vine?: ColorSpec; leaf?: ColorSpec; bloom?: ColorSpec };
  const { ctx, theme, time } = env;
  const vine = resolveColor(p.vine, theme, shade(theme.tree ?? '#2c4424', -0.12));
  const leaf = resolveColor(p.leaf, theme, shade(theme.tree ?? '#2c4424', 0.2));
  const seed = ((o.pos.x * 11 + o.pos.y * 23) | 0) >>> 0;
  ctx.save();
  ctx.translate(o.pos.x, o.pos.y);
  ctx.rotate(o.rot ?? hash01(seed, 1) * Math.PI);
  ctx.lineCap = 'round';
  // The bough: the dark bar the curtain hangs from.
  ctx.globalAlpha = alpha * 0.9;
  ctx.strokeStyle = shade(vine, -0.35);
  ctx.lineWidth = Math.max(2.4, o.radius * 0.1);
  ctx.beginPath();
  ctx.moveTo(-o.radius, 0);
  ctx.quadraticCurveTo(0, -o.radius * 0.14, o.radius, 0);
  ctx.stroke();
  // The strands: each falls from its own point on the bough, bows with its
  // own sway phase, and carries paired leaves sized to its reach.
  const strands = 7 + (seed % 4);
  for (let i = 0; i < strands; i++) {
    const t = (i + 0.5) / strands;
    const x0 = -o.radius + t * o.radius * 2;
    const fall = o.radius * (0.55 + hash01(i, seed + 5) * 0.6);
    const sway = Math.sin(time * 1.1 + i * 1.7 + seed * 0.3) * o.radius * 0.07;
    const tone = i % 2 ? vine : shade(vine, 0.12);
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = tone;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.quadraticCurveTo(x0 + sway * 0.6, fall * 0.55, x0 + sway, fall);
    ctx.stroke();
    // Leaf pairs down the fall.
    ctx.fillStyle = leaf;
    const leaves = 2 + (((seed >> i) & 3) % 2);
    for (let l = 1; l <= leaves; l++) {
      const lt = l / (leaves + 1);
      const lx = x0 + sway * lt * lt, ly = fall * lt;
      const ls = Math.max(1.5, o.radius * 0.07 * (1 - lt * 0.3));
      ctx.globalAlpha = alpha * 0.8;
      ctx.beginPath();
      ctx.ellipse(lx - ls, ly, ls, ls * 0.5, 0.6, 0, Math.PI * 2);
      ctx.ellipse(lx + ls, ly + 1, ls, ls * 0.5, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // The one hanging bloom a curtain sometimes keeps.
    if (p.bloom && hash01(i, seed + 27) < 0.12) {
      ctx.fillStyle = resolveColor(p.bloom, theme, '#c8b0e0');
      ctx.globalAlpha = alpha * 0.9;
      ctx.beginPath();
      ctx.arc(x0 + sway, fall + 2, Math.max(1.8, o.radius * 0.06), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
};

/** WHEAT TOPS: the crop crown (wheat gold or corn green, per params) — a
 *  position-seeded spray of heads over the crown mass. Time-free on purpose:
 *  a crop sea is DENSE, and CANOPY_STATIC bakes it like any forest roof.
 *  Params: head, tassel, tall. */
const wheatTops: CanopyPainter = (env, o, alpha, params) => {
  const p = params as { head?: ColorSpec; tassel?: ColorSpec; tall?: number; form?: 'ear' | 'blade' | 'tassel' | 'bloom' };
  const { ctx, theme } = env;
  const head = resolveColor(p.head, theme, '#c8a84a');
  const tassel = resolveColor(p.tassel, theme, '#e0cc7a');
  const r = o.radius * (1 + 0.22 * ((p.tall ?? 1) - 1));
  const seed = Math.floor(settledHash(o.pos.x,o.pos.y)*65536);
  const form = p.form ?? 'ear';
  ctx.save(); ctx.translate(o.pos.x,o.pos.y); ctx.globalAlpha = alpha;
  const dark = shade(head,-.46), light = shade(head,.26);
  // Layer from the far row toward the viewer. Each stem has its own root and lean.
  for (let i=0; i<21; i++) {
    const angle = hash01(seed,i+23)*Math.PI*2;
    const spread = Math.sqrt(hash01(seed,i+47));
    const x = Math.cos(angle)*r*spread*.84, y = r*(-.16 + (i/20)*.95);
    const tipX = x + r*(x/r*.26 + .22*(hash01(seed,i+75)-.4));
    const tipY = y-r*(.55 + .47*hash01(seed,i+102));
    ctx.strokeStyle = i%3 ? head : dark; ctx.lineWidth = Math.max(.55,r*.035);
    ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x,tipY+r*.2,tipX,tipY); ctx.stroke();
    const side = i%2 ? -1 : 1;
    ctx.fillStyle = i%3 ? shade(head,-.18) : light;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x+side*r*.09,y-r*.38,x+side*r*.37,y-r*.56);
    ctx.quadraticCurveTo(x+side*r*.18,y-r*.17,x,y); ctx.fill();
    if (form === 'blade') continue;
    ctx.save(); ctx.translate(tipX,tipY); ctx.rotate((tipX-x)/r + .15);
    if (form === 'bloom') {
      ctx.fillStyle = head;
      for(let k=0;k<5;k++) {
        ctx.rotate(Math.PI*2/5); ctx.beginPath(); ctx.ellipse(0,-r*.065,r*.057,r*.079,0,0,2*Math.PI); ctx.fill();
      }
      ctx.fillStyle = tassel; ctx.fillRect(-r*.035,-r*.035,r*.07,r*.07);
    } else {
      for (let k=0;k<3;k++) {
        const yy=-r*k*.073;
        for (const s of [-1,1]) {
          ctx.fillStyle = s<0 ? tassel : head;
          ctx.beginPath(); ctx.ellipse(s*r*.048,yy,r*.043,r*.094,s*.54,0,2*Math.PI); ctx.fill();
          ctx.strokeStyle = tassel; ctx.lineWidth = Math.max(.42,r*.021);
          ctx.beginPath(); ctx.moveTo(s*r*.07,yy-r*.04); ctx.lineTo(s*r*(form==='tassel'?.20:.115),yy-r*.19); ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  ctx.restore();
};

/** THE WINDMILL SAILS (LIVE — never baked): four lattice vanes wheeling on
 *  the tower cap. A decoration is never a hazard: no track lane, no payload —
 *  the turn is this painter reading time, and that is ALL it is. */
const windmillSails: CanopyPainter = (env, o, alpha) => {
  const { ctx, time } = env;
  const rot = time * 0.4 + settledHash(o.pos.x, o.pos.y) * 6.28;
  const len = o.radius * 2.3;
  ctx.save();
  ctx.translate(o.pos.x, o.pos.y);
  ctx.globalAlpha = alpha;
  ctx.rotate(rot);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = '#3a3228';
    ctx.lineWidth = Math.max(2, o.radius * 0.12);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
    ctx.fillStyle = withAlpha('#d8d0bc', 0.85);
    ctx.fillRect(len * 0.25, -o.radius * 0.34, len * 0.62, o.radius * 0.3);
    ctx.strokeStyle = withAlpha('#8a8272', 0.8);
    ctx.lineWidth = 1;
    for (let k = 1; k <= 4; k++) {
      const x = len * (0.25 + 0.62 * (k / 5));
      ctx.beginPath(); ctx.moveTo(x, -o.radius * 0.34); ctx.lineTo(x, -o.radius * 0.04); ctx.stroke();
    }
  }
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#241c12';
  ctx.beginPath(); ctx.arc(0, 0, o.radius * 0.18, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
};

export const CANOPY_PAINTERS: Record<string, CanopyPainter> = {
  bramble, palmCrown, mushroomCrown, discCrown, leafCrown, pineCrown, fogCloud,
  kelpCrown, lianaCurtain, awningCloth, stoneCrown,
  wheatTops, windmillSails,
};

/** Canopy painters whose pixels are a pure function of (radius, position
 *  seed, params, theme) — no `time` reads — and so bake to variant sprites
 *  (see crownSprite). fogCloud swirls and kelpCrown sways stay live; a new
 *  static painter earns baking by joining this list. A deep forest holds
 *  300-600 crowns in a fullscreen viewport and repainting their lobed
 *  silhouettes live every frame WAS the forest FPS drop — the only per-frame
 *  variable, the veil/proximity fade, is exactly what globalAlpha on a
 *  cached blit expresses. */
export const CANOPY_STATIC: Record<string, boolean> = {
  bramble: true, discCrown: true, leafCrown: true, pineCrown: true,
  // palmCrown is pure (theme + radius + rot, no time, no seed) — it simply
  // never joined the list, so every palm in a sealed jungle live-stroked six
  // quadratic fronds per frame while its neighbors blitted sprites.
  palmCrown: true,
  // mushroomCrown's only time input was two breath-pulsed alphas; the pulse
  // moved to the light layer (the kind's light.flicker), so the dome, gills
  // and specks — 2 radial gradients + up to ~20 stroked spokes per cap,
  // live-stroked per frame across every fungal grove until now — bake.
  mushroomCrown: true,
  // stoneCrown is time-free by construction (fracture facets + fissures are
  // pure position-seed) — a sealed petrified weald bakes like any forest.
  stoneCrown: true,
  // wheatTops is pure position-seed (the crop sea is the DENSEST canopy in
  // the settled belt — baking it is the whole perf posture). windmillSails
  // stays live by declaration (it turns).
  wheatTops: true,
};

/** Stable small integer for a params object (registry defs are singletons) —
 *  folds param identity into bake keys without stringifying per frame. */
const paramsIds = new WeakMap<object, number>();
let nextParamsId = 1;
function paramsIdOf(p: object): number {
  let id = paramsIds.get(p);
  if (!id) { id = nextParamsId++; paramsIds.set(p, id); }
  return id;
}

/** Theme identity token for bake keys: the palette inputs crown/foliage
 *  painters actually resolve against. */
function themeTokenOf(theme: ZoneTheme): string {
  return `${theme.tree ?? ''}~${theme.grass ?? ''}~${theme.floor}`;
}

const CROWN_VARIANTS = 8;

/** Per-crown variant pick — hash01 (not raw modulo) so lattice-planted
 *  forests can't alias into repeats (the lava-crust tiling lesson). */
export function crownVariantOf(o: Doodad): number {
  return (hash01(o.pos.x * 0.7311, o.pos.y * 0.3917) * CROWN_VARIANTS) | 0;
}

/** Fetch-or-bake one crown sprite by running the REAL canopy painter once
 *  with a fake origin doodad whose position encodes the variant — the
 *  painter's own seed math mints the look, so baked crowns are pixel-true
 *  to the live ones with zero painter changes. */
export function crownSprite(name: string, painter: CanopyPainter, theme: ZoneTheme,
  params: Record<string, unknown>, radius: number, variant: number): HTMLCanvasElement {
  const rq = Math.max(8, Math.round(radius / 5) * 5); // 5px radius buckets
  const size = rq * 2 * 1.5;                          // vines/thorns overreach the disc
  const key = `crown|${name}|${paramsIdOf(params)}|${variant}|${rq}|${themeTokenOf(theme)}`;
  return baked(key, size, size, (ctx) => {
    const fake = {
      kind: '__bake', radius: rq,
      pos: { x: variant * 1327.31 + 11.7, y: variant * 883.57 + 5.3 },
    } as unknown as Doodad;
    // The painter translates to o.pos itself — cancel it so the crown lands
    // at the (already centered) bake origin. time:0 / world:null are safe:
    // static painters read neither (that is what CANOPY_STATIC asserts).
    ctx.translate(-fake.pos.x, -fake.pos.y);
    painter({ ctx, theme, time: 0, world: null as unknown as World }, fake, 1, params);
  });
}

/** Fetch-or-bake a whole GROUND doodad sprite (brush clumps, fern whorls)
 *  through its real group painter — same fake-doodad trick as crownSprite.
 *  Used by the renderer for kinds tagged DoodadVisualDef.bakeWhole. */
export function wholeKindSprite(def: DoodadVisualDef, theme: ZoneTheme,
  radius: number, variant: number): HTMLCanvasElement {
  const painter = PAINTERS[def.painter] ?? PAINTERS.fallback;
  const rq = Math.max(6, Math.round(radius / 4) * 4);
  const original = Math.ceil(rq * 2 * (def.bakeScope ?? 1.7));
  let size = original; // fern fronds arc past the disc
  if (def.painter === 'trunk' && def.bakeScope === undefined) {
    // Trunks occupy a fraction of their crown's radius. Include the ground
    // shadow, round root caps and bark stroke, plus one antialiasing pixel.
    const r = rq * ((def.params?.scale as number | undefined) ?? 0.3);
    const reach = Math.max(rq * 0.5, r * 1.5 + Math.max(2.5, r * 0.4) / 2, r + 0.75) + 1;
    let tight = Math.ceil(reach * 2);
    // Preserve the old center's integer/half-pixel alignment exactly.
    if ((tight & 1) !== (original & 1)) tight++;
    size = Math.min(original, tight);
  }
  const key = `wk|${def.painter}|${paramsIdOf(def)}|${variant}|${rq}|${themeTokenOf(theme)}`;
  return baked(key, size, size, (ctx) => {
    const fake = {
      kind: '__bake', radius: rq,
      pos: { x: variant * 1531.77 + 7.9, y: variant * 691.13 + 3.1 },
    } as unknown as Doodad;
    ctx.translate(-fake.pos.x, -fake.pos.y);
    painter({ ctx, theme, time: 0, world: null as unknown as World }, [fake], def);
  });
}

/** Painters that draw sun-anchored or upright (ignore o.rot): their baked
 *  blits must not rotate either — a trunk's lit edge would spin off the
 *  global light, a reed stand's blades would tip sideways off the fake-2D
 *  upright convention. */
const PAINTER_IGNORES_ROT: Record<string, boolean> = { trunk: true, kelp: true };

/** The whole-doodad sprite VARIANT a bakeWhole kind blits at this seat — the
 *  ONE derivation paintBakedWhole draws by, exported so THE DISSOLUTION
 *  GRAMMAR's fragment engine (vis/dissolveLayer.ts) cuts the EXACT sprite
 *  the player was looking at (drawn == broken). */
export function wholeVariantOf(o: Doodad): number {
  return (hash01(o.pos.x * 0.531, o.pos.y * 0.877) * CROWN_VARIANTS) | 0;
}

/** Does this bakeWhole painter honor the instance's own rot at blit (the
 *  dissolve layer's bitmap must rotate exactly as the blit did)? */
export function wholeSpriteSpins(def: DoodadVisualDef): boolean {
  return !PAINTER_IGNORES_ROT[def.painter];
}

interface CachedWholeBlit {
  theme: ZoneTheme;
  bakeScale: number;
  radius: number;
  spr: HTMLCanvasElement;
  w: number;
  h: number;
  half: number;
}
const wholeBlitMemo = new WeakMap<Doodad, CachedWholeBlit>();
const wholeBatchBuckets = new Map<HTMLCanvasElement, Doodad[]>();
const wholeBatchActive: HTMLCanvasElement[] = [];
const wholeBatchArrayPool: Doodad[][] = [];

function resolveWholeBlit(o: Doodad, def: DoodadVisualDef, theme: ZoneTheme): CachedWholeBlit {
  const bs = BAKE_SCALE.value;
  let m = wholeBlitMemo.get(o);
  if (!m || m.theme !== theme || m.bakeScale !== bs || m.radius !== o.radius || !touchBaked(m.spr)) {
    const spr = wholeKindSprite(def, theme, o.radius, wholeVariantOf(o));
    const rq = Math.max(6, Math.round(o.radius / 4) * 4);
    const scale = o.radius / rq;
    const w = spr.width * scale;
    const h = spr.height * scale;
    m = { theme, bakeScale: bs, radius: o.radius, spr, w, h, half: w * 0.5 };
    wholeBlitMemo.set(o, m);
  }
  return m;
}

function paintStaticWholeUnrotated(ctx: CanvasRenderingContext2D, group: readonly Doodad[],
  def: DoodadVisualDef, theme: ZoneTheme): void {
  if (group.length < 8) {
    for (let i = 0; i < group.length; i++) {
      const o = group[i];
      const m = resolveWholeBlit(o, def, theme);
      ctx.drawImage(m.spr, o.pos.x - m.half, o.pos.y - m.half, m.w, m.h);
    }
    return;
  }
  wholeBatchActive.length = 0;
  wholeBatchBuckets.clear();
  for (let i = 0; i < group.length; i++) {
    const o = group[i];
    const m = resolveWholeBlit(o, def, theme);
    let arr = wholeBatchBuckets.get(m.spr);
    if (!arr) {
      arr = wholeBatchArrayPool.pop() ?? [];
      wholeBatchBuckets.set(m.spr, arr);
      wholeBatchActive.push(m.spr);
    }
    arr.push(o);
  }
  for (let bi = 0; bi < wholeBatchActive.length; bi++) {
    const spr = wholeBatchActive[bi];
    const arr = wholeBatchBuckets.get(spr)!;
    if (spr.width > 0 && spr.height > 0) {
      for (let i = 0; i < arr.length; i++) {
        const o = arr[i];
        const m = wholeBlitMemo.get(o)!;
        ctx.drawImage(spr, o.pos.x - m.half, o.pos.y - m.half, m.w, m.h);
      }
    } else {
      for (let i = 0; i < arr.length; i++) {
        const o = arr[i];
        const m = resolveWholeBlit(o, def, theme);
        if (m.spr.width > 0 && m.spr.height > 0) {
          ctx.drawImage(m.spr, o.pos.x - m.half, o.pos.y - m.half, m.w, m.h);
        }
      }
    }
    arr.length = 0;
    if (wholeBatchArrayPool.length < 64) wholeBatchArrayPool.push(arr);
  }
  wholeBatchBuckets.clear();
  wholeBatchActive.length = 0;
}

/** Blit a bakeWhole kind group: one image per doodad, sway (if declared) as
 *  a whole-sprite shear — the tuft recipe, generalized to any ground kind
 *  whose painter is time-free (or whose only time input is sway).
 *  Dense static non-rotating trunks (`forest_oak`, `tree`, `conifer`, `gloam_oak`)
 *  also composite into 512x512 world-space slices, collapsing 700+ multi-texture
 *  GPU binds per frame in deep forests into ~12 cached slice blits! */
export function paintBakedWhole(env: PaintEnv, group: readonly Doodad[],
  def: DoodadVisualDef): void {
  if (!group.length) return;
  const { ctx, theme, time } = env;
  const sway = def.bakeWhole === 'sway';
  const spins = !PAINTER_IGNORES_ROT[def.painter];
  ctx.globalAlpha = 1;
  if (!sway && !spins) {
    if (def.painter === 'trunk' && !def.raisedSurface && group.length >= 20) {
      if (drawStaticMassSlices(env, group, def, 38, (sctx, sub) => paintStaticWholeUnrotated(sctx, sub, def, theme))) {
        return;
      }
    }
    paintStaticWholeUnrotated(ctx, group, def, theme);
    return;
  }
  const baseT = ctx.getTransform();
  let transformed = false;
  for (let i = 0; i < group.length; i++) {
    const o = group[i];
    const m = resolveWholeBlit(o, def, theme);
    const rot = spins && o.rot !== undefined ? o.rot : 0;
    if (rot === 0 && !sway) {
      if (transformed) {
        ctx.setTransform(baseT.a, baseT.b, baseT.c, baseT.d, baseT.e, baseT.f);
        transformed = false;
      }
      ctx.drawImage(m.spr, o.pos.x - m.half, o.pos.y - m.half, m.w, m.h);
      continue;
    }
    const ta = baseT.a, tb = baseT.b, tc = baseT.c, td = baseT.d;
    const ex = ta * o.pos.x + tc * o.pos.y + baseT.e;
    const ey = tb * o.pos.x + td * o.pos.y + baseT.f;
    let a1 = ta, b1 = tb, c1 = tc, d1 = td;
    if (sway) {
      const sh = -(Math.sin(time * 1.6 + o.pos.x * 0.05) * 1.4) / 12;
      c1 = tc + ta * sh;
      d1 = td + tb * sh;
    }
    if (rot !== 0) {
      const cos = Math.cos(rot), sin = Math.sin(rot);
      ctx.setTransform(
        a1 * cos + c1 * sin,
        b1 * cos + d1 * sin,
        -a1 * sin + c1 * cos,
        -b1 * sin + d1 * cos,
        ex,
        ey,
      );
    } else {
      ctx.setTransform(a1, b1, c1, d1, ex, ey);
    }
    transformed = true;
    ctx.drawImage(m.spr, -m.half, -m.half, m.w, m.h);
  }
  if (transformed) {
    ctx.setTransform(baseT.a, baseT.b, baseT.c, baseT.d, baseT.e, baseT.f);
  }
}

// Source identities are weakly held; stationary halos share terrain invalidation.
const painterLightSight = new LightSightCache();
