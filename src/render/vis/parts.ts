import { graveBloom } from './graveBloom';
// ---------------------------------------------------------------------------
// THE PART GRAMMAR — top-down anatomy as composable painters. A LOOK is an
// ordered stack of parts (skull, ribs, hood, scythe, claws, wisps…), each
// placed in body space (unit = body radius, +X = facing) with a palette ROLE
// (base/bone/metal/cloth/…) or explicit color. Looks bake into the body
// sprite; a handful of `live` parts (wisps, flames) animate per frame.
//
// The goal: a skeleton READS as a skeleton from directly overhead — skull
// dome, eye pits, rib spokes — and a reaper as a cowled scythe-bearer, even
// with the palette muted. Every part is parametric; new monsters are
// assembled from this kit in src/data/looks.ts without touching draw code.
// Add a painter only for a genuinely new LIMB of vocabulary.
// ---------------------------------------------------------------------------

import { drawFenBody, drawFenWick, drawGriefStone } from './spiritSigns';
import { FEN_LIGHTS, type FenForm } from '../../data/spiritArt';
import { paintClaimProp } from './claimSigns';
import { drawMemoryCache } from './containers';
import { drawMetalSpike, metalSpikePalette } from './metalSpikes';
import { statusInkPath } from './statusInk';
import { adjust, hash01, mix, shade, withAlpha } from './color';
import { drawCrystalFace, drawSlabCourse } from './propSurface';
import { mineralTrace, surfaceBeat, surfaceGlint } from './surfaceMotion';
import { materialOf, rampOf, type MaterialDef, type Ramp } from './materials';

import { REGALIA_ART } from './bossRegalia';
import { COLOSSUS_PHASE_ART } from './colossusPhases';
import type { UnfoldSpec } from '../../engine/tellMotion';

import { paintQuayBody } from './quaySignals';
import { paintConvoyBody } from './convoy';
import { convoyLoad } from '../../data/convoyArt';

export interface PartSpec {
  /** Optional pose transition when worn by a state-driven tell. */
  unfold?: UnfoldSpec;
  /** Attach in body space, then draw upright on screen (flames, hanging regalia). */
  uprightAt?: { x: number; y: number };
  kind: string;
  /** Optional joint driven by the native action clock. Units are body radii
   * and radians; ordinary static portraits keep the complete neutral pose. */
  action?: { pivotX: number; pivotY: number; windTurn: number; strikeTurn: number; reach?: number };
  /** Placement in body space: unit = body radius, +X = facing. */
  x?: number;
  y?: number;
  rot?: number;
  scale?: number;
  /** Palette role (each painter has a sensible default). */
  role?: PaletteRole;
  /** Explicit color override (its own ramp; wins over role). */
  color?: string;
  alpha?: number;
  /** Also draw mirrored across the facing axis. */
  mirror?: boolean;
  /** Painter-specific knobs (eye count, blade length, cap count…). */
  params?: Record<string, unknown>;
}

/** THE COLOR DRIFT binding (render/vis/colorDrift.ts): this look's base
 *  color is WEATHER, not identity — it morphs through a registered palette
 *  on a slow clock, and every derived tone (part ramps, glows, outlines)
 *  follows, because they all read off the one base color. */
export interface LookDrift {
  /** COLOR_DRIFTS palette id ('nightsky', 'aurora', 'starlight', …). */
  palette: string;
  /** Cycle override in seconds (default: the palette's own period). */
  period?: number;
  /** Per-body phase scatter override, as a fraction of the period. */
  desync?: number;
}

export type WalkPart = PartSpec & { phase?: number; hip?: { x: number; y: number; width: number } };
export interface WalkLook {
  /** Distance in body radii per full left/right cycle. */
  cycle: number;
  swing: number; sway: number; lift: number;
  /** Under-body anatomy. Phase signs alternate feet; portraits show rest. */
  parts: WalkPart[];
}

export interface LookDef {
  /** A planted structure stays upright while its aim can turn independently. */
  worldAligned?: boolean;
  griefWound?: 'stone' | 'veil';
  /** Native-body opacity when untargetable. Solid devices can opt out of
   * the spirit fade; concealment, emergence and sight rules still apply. */
  untargetableAlpha?: number;
  /** Optional ownership-mark parts, tinted with the actor's binding color.
   * Omitted keeps the legacy ring; [] suppresses it. Body-space like parts. */
  binding?: PartSpec[];
  /** Optional body tint from its live native attunement, clamped to [0,1]. */
  toneTint?: number;
  walk?: WalkLook;
  /** Baked stack, painted in order (under → over). */
  parts: PartSpec[];
  /** Animated overlay parts, drawn per frame in facing space. */
  live?: PartSpec[];
  /** Desynchronize stationary mineral reflections across instances of one look. */
  staggerLive?: boolean;
  /** Contact-shadow width multiplier (long bodies want more). */
  shadowScale?: number;
  /** The color drift — a body whose base color slowly morphs through a
   *  registered night-sky/aurora/… palette (the vesperkin debut). */
  drift?: LookDrift;
  /** Container BANDING drawn over the body (breakables read as containers):
   *  iron hoops (kegs) or cross-slats (crates). On the LOOK, not the monster
   *  id — any def wearing the look gets the banding, and a new container
   *  kind opts in with one word. */
  banding?: 'hoops' | 'cross';
}

export type PaletteRole =
  | 'base' | 'bone' | 'metal' | 'wood' | 'cloth' | 'dark' | 'glow' | 'accent';

/** The rampset a look paints from — derived once per (color, material). */
export interface LookPalette {
  base: Ramp;
  bone: Ramp;
  metal: Ramp;
  wood: Ramp;
  cloth: Ramp;
  accent: Ramp;
  dark: string;
  glow: string;
}

const rampMemo = new WeakMap<MaterialDef, Map<string, Ramp>>();
function cachedRampOf(color: string, mat: MaterialDef): Ramp {
  let byColor = rampMemo.get(mat);
  if (!byColor) {
    byColor = new Map<string, Ramp>();
    rampMemo.set(mat, byColor);
  }
  let ramp = byColor.get(color);
  if (!ramp) {
    ramp = rampOf(color, mat);
    if (byColor.size >= 512) byColor.delete(byColor.keys().next().value!);
    byColor.set(color, ramp);
  }
  return ramp;
}

const MAT_FLESH = materialOf('flesh');
const MAT_BONE = materialOf('bone');
const MAT_METAL = materialOf('metal');
const MAT_WOOD = materialOf('wood');
const MAT_CLOTH = materialOf('cloth');
const MAT_STONE = materialOf('stone');
const MAT_CRYSTAL = materialOf('crystal');
const MAT_SLIME = materialOf('slime');

const lookPaletteCache = new Map<string, LookPalette>();

export function lookPalette(color: string, material?: string): LookPalette {
  const key = `${color}|${material ?? ''}`;
  const hit = lookPaletteCache.get(key);
  if (hit !== undefined) return hit;
  const mat = materialOf(material);
  const pal: LookPalette = {
    base: cachedRampOf(color, mat),
    bone: cachedRampOf(mix('#ddd5bd', color, 0.12), MAT_BONE),
    metal: cachedRampOf(mix('#98a1ad', color, 0.15), MAT_METAL),
    wood: cachedRampOf(mix('#77572f', color, 0.1), MAT_WOOD),
    cloth: cachedRampOf(adjust(color, 0, 1.08, -0.05), MAT_CLOTH),
    accent: cachedRampOf(adjust(color, 0, 1.35, 0.09), mat),
    dark: '#16121c',
    glow: shade(color, 0.42),
  };
  if (lookPaletteCache.size >= 1024) lookPaletteCache.delete(lookPaletteCache.keys().next().value!);
  lookPaletteCache.set(key, pal);
  return pal;
}

function rampFor(spec: PartSpec, pal: LookPalette, def: PaletteRole): Ramp {
  if (spec.color) return cachedRampOf(spec.color, MAT_FLESH);
  const role = spec.role ?? def;
  if (role === 'dark') return cachedRampOf(pal.dark, MAT_STONE);
  if (role === 'glow') return cachedRampOf(pal.glow, MAT_CRYSTAL);
  return pal[role];
}

/** Painter context: r = BODY radius; parts scale off it. `t` is the clock
 *  for live painters (undefined during bakes). */
export type PartPainter = (
  ctx: CanvasRenderingContext2D, r: number, spec: PartSpec,
  pal: LookPalette, t?: number, facing?: number, opening?: number,
) => void;

const P = (spec: PartSpec, key: string, dflt: number): number => {
  const v = spec.params?.[key];
  return typeof v === 'number' ? v : dflt;
};
const PB = (spec: PartSpec, key: string, dflt: boolean): boolean => {
  const v = spec.params?.[key];
  return typeof v === 'boolean' ? v : dflt;
};
const PS = (spec: PartSpec, key: string): string | undefined => {
  const v = spec.params?.[key];
  return typeof v === 'string' ? v : undefined;
};

const PASS_SINGLE = [1] as const;
const PASS_MIRROR = [1, -1] as const;

/** Position/rotate/scale + mirror plumbing shared by every painter. */
function place(ctx: CanvasRenderingContext2D, r: number, spec: PartSpec,
  paint: (ctx: CanvasRenderingContext2D, R: number) => void): void {
  const passes = spec.mirror ? PASS_MIRROR : PASS_SINGLE;
  const sx = (spec.x ?? 0) * r;
  const sy = (spec.y ?? 0) * r;
  const srot = spec.rot ?? 0;
  const sa = spec.alpha ?? 1;
  const sR = r * (spec.scale ?? 1);
  for (let i = 0; i < passes.length; i++) {
    const m = passes[i];
    ctx.save();
    if (sx !== 0 || sy !== 0) ctx.translate(sx, sy * m);
    if (srot !== 0) ctx.rotate(srot * m);
    if (m < 0) ctx.scale(1, -1);
    if (sa !== 1) ctx.globalAlpha *= sa;
    paint(ctx, sR);
    ctx.restore();
  }
}

/** Mini volume pass clipped to the CURRENT path (light up-left). */
function volume(ctx: CanvasRenderingContext2D, R: number, ramp: Ramp, trace: () => void): void {
  ctx.save();
  trace();
  ctx.clip();
  const lg = ctx.createRadialGradient(-R * 0.38, -R * 0.38, R * 0.08, -R * 0.38, -R * 0.38, R * 1.4);
  lg.addColorStop(0, withAlpha(ramp.light, 0.5));
  lg.addColorStop(1, withAlpha(ramp.light, 0));
  ctx.fillStyle = lg;
  ctx.fillRect(-R * 2, -R * 2, R * 4, R * 4);
  const sg = ctx.createRadialGradient(R * 0.45, R * 0.45, R * 0.08, R * 0.45, R * 0.45, R * 1.5);
  sg.addColorStop(0, withAlpha(ramp.shadow, 0.5));
  sg.addColorStop(1, withAlpha(ramp.shadow, 0));
  ctx.fillStyle = sg;
  ctx.fillRect(-R * 2, -R * 2, R * 4, R * 4);
  ctx.restore();
}

function outlined(ctx: CanvasRenderingContext2D, ramp: Ramp, w = 1.4): void {
  ctx.strokeStyle = withAlpha(ramp.outline, 0.75);
  ctx.lineWidth = w;
  ctx.stroke();
}

// ============================================================== CORE BODIES

/** Round body disc with volume — the plain core. */
const disc: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    const trace = (): void => { c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, R, ramp, trace);
    trace(); outlined(c, ramp, 1.6);
  });
};

/** Irregular organic silhouette (zombies, fiends, oozes). */
const blob: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const seed = P(spec, 'seed', 7);
  const irr = P(spec, 'irr', 0.16);
  place(ctx, r, spec, (c, R) => {
    const trace = (): void => {
      c.beginPath();
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2;
        const rr = R * (1 - irr + irr * 2 * hash01(i, seed));
        const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.closePath();
    };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, R, ramp, trace);
    trace(); outlined(c, ramp, 1.6);
  });
};

/** Segmented shell oval (insects, crustaceans) — plates across the axis. */
const carapace: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const segs = Math.round(P(spec, 'segs', 3));
  place(ctx, r, spec, (c, R) => {
    const trace = (): void => {
      c.beginPath(); c.moveTo(R*1.06,0);
      c.bezierCurveTo(R*.99,-R*.83,R*.32,-R*.94,-R*.32,-R*.78);
      c.bezierCurveTo(-R*.80,-R*.66,-R*1.09,-R*.28,-R*1.08,0);
      c.bezierCurveTo(-R*.95,R*.62,-R*.29,R*.88,R*.21,R*.82);
      c.bezierCurveTo(R*.79,R*.79,R*1.04,R*.43,R*1.06,0); c.closePath();
    };
    trace(); c.fillStyle=ramp.base; c.fill(); volume(c,R,ramp,trace);
    c.save(); trace(); c.clip();
    const pitch=2.08*R/(segs+1);
    for(let i=0;i<=segs;i++) {
      const x=R-i*pitch;
      c.beginPath(); c.moveTo(x-R*.37,-R*.93); c.quadraticCurveTo(x+R*.15,-R*.35,x,0);
      c.quadraticCurveTo(x+R*.11,R*.35,x-R*.41,R*.93);
      c.lineTo(x+pitch*.35,R*.92); c.quadraticCurveTo(x+pitch*.40,0,x+pitch*.34,-R*.92); c.closePath();
      c.fillStyle=withAlpha(ramp.shadow,.49); c.fill();
      c.strokeStyle=withAlpha(ramp.light,.78); c.lineWidth=Math.max(.55,R*.047);
      c.beginPath(); c.moveTo(x-R*.29,-R*.75); c.quadraticCurveTo(x-R*.01,-R*.48,x+R*.005,-R*.14); c.stroke();
    }
    c.strokeStyle=withAlpha(ramp.outline,.63); c.lineWidth=Math.max(.55,R*.055);
    c.beginPath(); c.moveTo(-R*.98,0); c.quadraticCurveTo(-R*.06,-R*.08,R*.95,0); c.stroke();
    c.restore();
    trace(); outlined(c, ramp, 1.6);
  });
};

/** Head + shoulders from above — THE humanoid core. */
const torso: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const head = P(spec, 'head', 0.42);
  place(ctx, r, spec, (c, R) => {
    // Shoulders: a wide capsule perpendicular to facing, just behind center.
    const trace = (): void => {
      c.beginPath();
      c.moveTo(-R*.50,-R*.53); c.quadraticCurveTo(-R*.57,-R*.86,-R*.28,-R*.94);
      c.quadraticCurveTo(R*.08,-R*.97,R*.29,-R*.63); c.lineTo(R*.40,-R*.23);
      c.lineTo(R*.40,R*.27); c.quadraticCurveTo(R*.22,R*.83,-R*.10,R*.94);
      c.quadraticCurveTo(-R*.54,R*.98,-R*.57,R*.53); c.lineTo(-R*.43,R*.29);
      c.lineTo(-R*.54,-R*.22); c.closePath();
    };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, R, ramp, trace);
    trace(); outlined(c, ramp, 1.5);
    // Shoulder caps and the two folds running down the back remain legible under equipment.
    for(const s of [-1,1]) {
      c.fillStyle=withAlpha(ramp.shadow,.61); c.beginPath(); c.moveTo(-R*.42,s*R*.58);
      c.quadraticCurveTo(-R*.05,s*R*.81,R*.22,s*R*.54); c.lineTo(R*.08,s*R*.33); c.fill();
      c.strokeStyle=withAlpha(ramp.light,.71); c.lineWidth=Math.max(.55,R*.067);
      c.beginPath(); c.moveTo(-R*.41,s*R*.71); c.quadraticCurveTo(-R*.14,s*R*.88,R*.08,s*R*.72); c.stroke();
    }
    // Head disc forward of the shoulder line.
    const hr = R * head;
    const htrace = (): void => { c.beginPath(); c.arc(R * 0.38, 0, hr, 0, Math.PI * 2); };
    htrace(); c.fillStyle = shade(ramp.base, 0.1); c.fill();
    volume(c, hr, ramp, htrace);
    htrace(); outlined(c, ramp, 1.4);
  });
};

/** A boot/shin from overhead; the upper end tucks under the torso. */
const boot: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'dark');
  place(ctx, r, spec, (c, R) => {
    const length = P(spec, 'length', .68), width = P(spec, 'width', .23);
    const trace = (): void => {
      c.beginPath();
      c.roundRect(-R * length * .7, -R * width, R * length, R * width * 2, R * width * .7);
    };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, R * .7, ramp, trace);
    trace(); outlined(c, ramp, Math.max(.7, R * .055));
    c.strokeStyle = withAlpha(ramp.light, .6); c.lineWidth = Math.max(.6, R * .045);
    c.beginPath(); c.moveTo(-R * length * .36, -R * width * .65);
    c.lineTo(-R * length * .36, R * width * .65); c.stroke();
  });
};

/** Draped robe: wide rounded hem behind, narrowing toward the front. */
const robe: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'cloth');
  place(ctx, r, spec, (c, R) => {
    const trace = (): void => {
      c.beginPath();
      c.moveTo(R * 0.62, -R * 0.4);
      c.quadraticCurveTo(R * 0.85, 0, R * 0.62, R * 0.4);
      c.quadraticCurveTo(R * 0.15, R * 0.95, -R * 0.55, R * 0.85);
      // Scalloped hem across the back.
      c.quadraticCurveTo(-R * 0.8, R * 0.45, -R * 0.98, R * 0.3);
      c.quadraticCurveTo(-R * 0.86, 0, -R * 0.98, -R * 0.3);
      c.quadraticCurveTo(-R * 0.8, -R * 0.45, -R * 0.55, -R * 0.85);
      c.quadraticCurveTo(R * 0.15, -R * 0.95, R * 0.62, -R * 0.4);
      c.closePath();
    };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, R, ramp, trace);
    // Center fold.
    c.strokeStyle = withAlpha(ramp.shadow, 0.55);
    c.lineWidth = Math.max(1.2, R * 0.08);
    c.beginPath(); c.moveTo(R * 0.5, 0); c.lineTo(-R * 0.9, 0); c.stroke();
    trace(); outlined(c, ramp, 1.5);
  });
};

/** Serpent head wedge (worm bodies draw their own segment trail). */
const serpentHead: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    const trace = (): void => {
      c.beginPath();
      c.moveTo(R * 1.05, 0);
      c.quadraticCurveTo(R * 0.7, R * 0.72, -R * 0.4, R * 0.62);
      c.quadraticCurveTo(-R * 0.85, 0, -R * 0.4, -R * 0.62);
      c.quadraticCurveTo(R * 0.7, -R * 0.72, R * 1.05, 0);
      c.closePath();
    };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, R, ramp, trace);
    trace(); outlined(c, ramp, 1.5);
  });
};

// ================================================================= BONE KIT

/** Top-down skull: cranium dome, brow ridge, eye pits, nasal notch, jaw tip.
 *  params: glow (socket glow color key: 'glow' uses palette glow), jaw. */
const skull: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  const glowCol = PS(spec, 'glow') === 'glow' ? pal.glow : PS(spec, 'glow');
  place(ctx, r, spec, (c, R) => {
    const S = R * 0.52; // skull radius from body radius
    // Jaw tip peeking past the front rim.
    if (PB(spec, 'jaw', true)) {
      c.fillStyle = shade(ramp.base, -0.12);
      c.beginPath(); c.moveTo(S*.52,-S*.41); c.lineTo(S*.97,-S*.46);
      c.lineTo(S*1.29,-S*.28); c.lineTo(S*1.32,S*.24); c.lineTo(S*.95,S*.44); c.lineTo(S*.52,S*.32); c.closePath();
      c.fill();
      outlined(c, ramp, 1.1);
    }
    // Cranium dome.
    const trace = (): void => {
      c.beginPath(); c.moveTo(-S,-S*.02);
      c.bezierCurveTo(-S*1.03,-S*.59,-S*.67,-S*.90,-S*.21,-S*.91);
      c.quadraticCurveTo(S*.22,-S*.94,S*.48,-S*.68); c.lineTo(S*.73,-S*.73);
      c.lineTo(S*.90,-S*.57); c.lineTo(S*.71,-S*.34); c.lineTo(S*.95,-S*.18);
      c.lineTo(S*.97,S*.18); c.lineTo(S*.72,S*.34); c.lineTo(S*.87,S*.54); c.lineTo(S*.64,S*.73);
      c.lineTo(S*.42,S*.66); c.quadraticCurveTo(0,S*1.02,-S*.58,S*.78);
      c.quadraticCurveTo(-S,S*.56,-S,-S*.02); c.closePath();
    };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, S, ramp, trace);
    trace(); outlined(c, ramp, 1.3);
    c.strokeStyle=withAlpha(ramp.shadow,.64); c.lineWidth=Math.max(.48,S*.085);
    c.beginPath(); c.moveTo(-S*.76,-S*.23); c.lineTo(-S*.43,-S*.10); c.lineTo(-S*.36,-S*.20); c.lineTo(-S*.14,-S*.04); c.stroke();
    // Brow ridge — a shading arc where dome meets face.
    c.strokeStyle = withAlpha(ramp.shadow, 0.7);
    c.lineWidth = Math.max(1.2, S * 0.13);
    c.beginPath(); c.arc(0, 0, S * 0.62, -0.95, 0.95); c.stroke();
    // Eye pits (forward, splayed) — the read that says SKULL.
    for (const side of [-1, 1]) {
      const ex = S * 0.58, ey = side * S * 0.34;
      c.fillStyle = pal.dark;
      c.beginPath(); c.moveTo(ex-S*.25,ey-side*S*.09); c.quadraticCurveTo(ex-S*.14,ey+side*S*.22,ex+S*.16,ey+side*S*.18);
      c.lineTo(ex+S*.22,ey-side*S*.03); c.quadraticCurveTo(ex+S*.05,ey-side*S*.18,ex-S*.25,ey-side*S*.09); c.fill();
      if (glowCol) {
        c.fillStyle = glowCol;
        c.beginPath(); c.arc(ex + S * 0.03, ey, S * 0.09, 0, Math.PI * 2); c.fill();
      }
    }
    // Nasal notch.
    c.fillStyle = withAlpha(pal.dark, 0.85);
    c.beginPath();
    c.moveTo(S * 0.95, 0); c.lineTo(S * 0.72, S * 0.08); c.lineTo(S * 0.72, -S * 0.08);
    c.closePath(); c.fill();
  });
};

/** Rib spokes over a spine, top-down — pairs curving back along the body.
 *  params: pairs, span (rib length in R), under (dark backing disc). */
const ribs: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  const pairs = Math.round(P(spec, 'pairs', 4));
  const span = P(spec, 'span', 0.85);
  place(ctx, r, spec, (c, R) => {
    if (PB(spec, 'under', false)) {
      c.fillStyle = withAlpha(pal.dark, 0.4);
      c.beginPath(); c.ellipse(-R * 0.1, 0, R * 0.85, R * 0.75, 0, 0, Math.PI * 2); c.fill();
    }
    c.lineCap = 'round';
    // Spine along the facing axis.
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(2, R * 0.16);
    c.beginPath(); c.moveTo(R * 0.42, 0); c.lineTo(-R * 0.88, 0); c.stroke();
    // Vertebra knuckles.
    c.fillStyle = shade(ramp.base, 0.12);
    for (let i = 0; i <= pairs; i++) {
      const x = R * 0.42 - (i / pairs) * R * 1.2;
      c.beginPath(); c.arc(x, 0, R * 0.09, 0, Math.PI * 2); c.fill();
    }
    // Ribs: curved spokes, longest mid-body, sweeping backward.
    for (let i = 0; i < pairs; i++) {
      const x = R * 0.3 - (i / Math.max(1, pairs - 1)) * R * 1.05;
      const len = R * span * (0.72 + 0.28 * Math.sin((i + 0.5) / pairs * Math.PI));
      for(const side of [-1,1]) {
        c.beginPath(); c.moveTo(x+R*.08,side*R*.02);
        c.bezierCurveTo(x+R*.13,side*len*.35,x-R*.10,side*len*.79,x-len*.48,side*len*.96);
        c.quadraticCurveTo(x-len*.59,side*len*1.03,x-len*.55,side*len*.91);
        c.bezierCurveTo(x-len*.27,side*len*.73,x+R*.012,side*len*.37,x-R*.07,side*R*.045); c.closePath();
        c.fillStyle=ramp.base; c.fill();
        c.lineWidth=Math.max(.50,R*.043); c.strokeStyle=withAlpha(ramp.shadow,.83); c.stroke();
        c.strokeStyle=withAlpha(ramp.highlight,.84);
        c.beginPath(); c.moveTo(x+R*.063,side*len*.14);
        c.quadraticCurveTo(x+R*.03,side*len*.46,x-len*.21,side*len*.72); c.stroke();
      }
    }
    // Sternum highlight.
    c.strokeStyle = withAlpha(ramp.highlight, 0.5);
    c.lineWidth = Math.max(1, R * 0.06);
    c.beginPath(); c.moveTo(R * 0.42, 0); c.lineTo(-R * 0.2, 0); c.stroke();
  });
};

/** Trailing vertebrae dots (a bone tail). */
const spineTrail: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < 4; i++) {
      const R2 = R * (0.16 - i * 0.03);
      c.fillStyle = i % 2 ? ramp.base : shade(ramp.base, -0.1);
      c.beginPath();
      c.arc(-R * (1.05 + i * 0.28), Math.sin(i * 1.7) * R * 0.08, R2, 0, Math.PI * 2);
      c.fill();
    }
  });
};

/** Spiked crown ring (liches, chiefs). params: tines. */
const crown: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'metal');
  const tines = Math.round(P(spec, 'tines', 5));
  place(ctx, r, spec, (c, R) => {
    const cr = R * 0.5;
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(1.6, R * 0.11);
    c.beginPath(); c.arc(0, 0, cr, 0, Math.PI * 2); c.stroke();
    c.fillStyle = shade(ramp.base, 0.15);
    for (let i = 0; i < tines; i++) {
      const a = (i / tines) * Math.PI * 2;
      const bx = Math.cos(a) * cr, by = Math.sin(a) * cr;
      const tx = Math.cos(a) * cr * 1.55, ty = Math.sin(a) * cr * 1.55;
      const px = Math.cos(a + Math.PI / 2) * R * 0.09, py = Math.sin(a + Math.PI / 2) * R * 0.09;
      c.beginPath();
      c.moveTo(bx - px, by - py); c.lineTo(tx, ty); c.lineTo(bx + px, by + py);
      c.closePath(); c.fill();
    }
    c.strokeStyle = withAlpha(ramp.highlight, 0.7);
    c.lineWidth = Math.max(1, R * 0.05);
    c.beginPath(); c.arc(0, 0, cr * 0.82, -2.4, -0.6); c.stroke();
  });
};

// ================================================================ CLOTH KIT

/** Cowl with a shadowed opening toward the facing — the faceless hood.
 *  params: eyes (glow dots inside), eyeColor. */
const hood: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'cloth');
  place(ctx, r, spec, (c, R) => {
    const trace = (): void => {
      c.beginPath(); c.moveTo(-R*.73,-R*.15); c.quadraticCurveTo(-R*.38,-R*.64,R*.16,-R*.53);
      c.quadraticCurveTo(R*.64,-R*.40,R*.60,R*.10); c.quadraticCurveTo(R*.53,R*.64,-R*.06,R*.53);
      c.lineTo(-R*.42,R*.46); c.lineTo(-R*.35,R*.21); c.closePath();
    };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, R * 0.6, ramp, trace);
    trace(); outlined(c, ramp, 1.4);
    c.fillStyle=withAlpha(ramp.shadow,.7); c.beginPath(); c.moveTo(-R*.61,-R*.14);
    c.lineTo(-R*.23,-R*.36); c.lineTo(R*.07,-R*.41); c.lineTo(-R*.18,-R*.17); c.fill();
    c.strokeStyle=withAlpha(ramp.light,.74); c.lineWidth=Math.max(.5,R*.057);
    c.beginPath(); c.moveTo(-R*.48,-R*.15); c.lineTo(-R*.17,-R*.33); c.stroke();
    // The opening: a deep-shadow crescent facing forward.
    c.fillStyle = pal.dark;
    c.beginPath();
    c.ellipse(R * 0.22, 0, R * 0.33, R * 0.4, 0, 0, Math.PI * 2);
    c.fill();
    // Cowl lip over the opening's rear edge.
    c.strokeStyle = shade(ramp.base, 0.14);
    c.lineWidth = Math.max(1.4, R * 0.1);
    c.beginPath(); c.arc(R * 0.02, 0, R * 0.42, -1.15, 1.15); c.stroke();
    if (PB(spec, 'eyes', false)) {
      const col = PS(spec, 'eyeColor') ?? pal.glow;
      c.fillStyle = col;
      for (const side of [-1, 1]) {
        c.beginPath(); c.arc(R * 0.3, side * R * 0.14, R * 0.07, 0, Math.PI * 2); c.fill();
      }
    }
  });
};

/** Ragged cloak streamers trailing behind. params: n. */
const tatters: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'cloth');
  const n = Math.round(P(spec, 'n', 4));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const off = (i / (n - 1) - 0.5) * R * 1.15;
      const len = R * (0.9 + hash01(i, 31) * 0.55);
      c.fillStyle = withAlpha(i % 2 ? ramp.base : ramp.shadow, 0.88);
      c.beginPath();
      c.moveTo(-R * 0.25, off - R * 0.14);
      c.quadraticCurveTo(-R * 0.75, off + Math.sin(i * 2.4) * R * 0.16, -R * 0.25 - len, off + Math.sin(i * 3.1) * R * 0.2);
      c.lineTo(-R * 0.32, off + R * 0.14);
      c.closePath();
      c.fill();
    }
  });
};

/** Paired pauldrons on the shoulder line. */
const pauldrons: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'metal');
  place(ctx, r, spec, (c, R) => {
    for (const side of [-1, 1]) {
      const y = side * R * 0.68;
      const trace = (): void => { c.beginPath(); c.ellipse(-R * 0.05, y, R * 0.3, R * 0.34, 0, 0, Math.PI * 2); };
      trace(); c.fillStyle = ramp.base; c.fill();
      volume(c, R * 0.32, ramp, trace);
      trace(); outlined(c, ramp, 1.2);
      c.strokeStyle = withAlpha(ramp.highlight, 0.6);
      c.lineWidth = Math.max(1, R * 0.05);
      c.beginPath(); c.arc(-R * 0.1, y - R * 0.06, R * 0.18, -2.6, -0.9); c.stroke();
    }
  });
};

// ============================================================ FACE/CREATURE

/** Glow-dot eyes splayed toward the facing. params: n, spread, dist, size. */
const eyes: PartPainter = (ctx, r, spec, pal) => {
  const n = Math.round(P(spec, 'n', 2));
  const spread = P(spec, 'spread', 0.5);
  const dist = P(spec, 'dist', 0.72);
  const size = P(spec, 'size', 0.1);
  const col = spec.color ?? pal.glow;
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * spread * 2;
      const x = Math.cos(a) * R * dist, y = Math.sin(a) * R * dist;
      const g = c.createRadialGradient(x, y, 0, x, y, R * size * 2.6);
      g.addColorStop(0, withAlpha(col, 0.65));
      g.addColorStop(1, withAlpha(col, 0));
      c.fillStyle = g;
      c.fillRect(x - R * size * 3, y - R * size * 3, R * size * 6, R * size * 6);
      c.fillStyle = col;
      c.beginPath(); c.arc(x, y, R * size, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(x, y, R * size * 0.38, 0, Math.PI * 2); c.fill();
    }
  });
};

/** OBOL EYES — the ferryman's fare, paid and kept: two dull COINS where
 *  eyes should be. Deliberately the anti-'eyes': no glow, no white — a flat
 *  metal disc with a struck rim and one slanting glint. The River of Souls'
 *  family tell (nothing else in the roster wears currency for a face).
 *  params: n, spread, dist, size. */
const obolEyes: PartPainter = (ctx, r, spec, pal) => {
  const n = Math.round(P(spec, 'n', 2));
  const spread = P(spec, 'spread', 0.5);
  const dist = P(spec, 'dist', 0.72);
  const size = P(spec, 'size', 0.12);
  const col = spec.color ?? '#c8b878';
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * spread * 2;
      const x = Math.cos(a) * R * dist, y = Math.sin(a) * R * dist;
      const cr = R * size;
      c.fillStyle = col;
      c.beginPath(); c.arc(x, y, cr, 0, Math.PI * 2); c.fill();
      c.strokeStyle = withAlpha(shade(col, -0.35), 0.9);
      c.lineWidth = Math.max(0.8, cr * 0.28);
      c.stroke();
      // The struck face: a bar of the old king's profile, unreadable now.
      c.strokeStyle = withAlpha(shade(col, -0.2), 0.8);
      c.lineWidth = Math.max(0.7, cr * 0.2);
      c.beginPath(); c.moveTo(x - cr * 0.45, y + cr * 0.1); c.lineTo(x + cr * 0.4, y - cr * 0.15); c.stroke();
      // One slanting glint — metal, not light.
      c.strokeStyle = withAlpha('#f4ecd0', 0.75);
      c.lineWidth = Math.max(0.6, cr * 0.14);
      c.beginPath(); c.moveTo(x - cr * 0.35, y - cr * 0.45); c.lineTo(x + cr * 0.1, y - cr * 0.62); c.stroke();
    }
  });
};

/** SOUL GAUZE (LIVE) — the sheet that will not settle: a whole-body drape of
 *  translucent grave-cloth billowing on its own slow clock, hem trailing
 *  past the rim. Deliberately distinct from veilSashes (ribbons) and
 *  shroudWrap (bound bands): this is ONE loose veil over everything —
 *  the River of Souls' second family tell. params: layers. */
const soulGauze: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const col = spec.color ?? shade(pal.glow, 0.35);
  const layers = Math.round(P(spec, 'layers', 2));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < layers; i++) {
      const ph = t * (0.9 + i * 0.35) + i * 2.4;
      const bx = Math.sin(ph) * R * 0.16;
      const by = Math.cos(ph * 0.7) * R * 0.1;
      const hem = R * (1.02 + 0.1 * Math.sin(ph * 1.3));
      const g = c.createRadialGradient(bx, by, R * 0.1, bx, by, hem);
      g.addColorStop(0, withAlpha(col, 0.26 - i * 0.07));
      g.addColorStop(0.75, withAlpha(col, 0.16 - i * 0.05));
      g.addColorStop(1, withAlpha(col, 0));
      c.fillStyle = g;
      c.beginPath();
      // The hem: a soft pentagonal fall, corners drifting independently.
      const pts = 5;
      for (let k = 0; k <= pts; k++) {
        const a = (k / pts) * Math.PI * 2;
        const wob = 1 + 0.14 * Math.sin(ph + k * 1.9);
        const px = bx + Math.cos(a) * hem * wob;
        const py = by + Math.sin(a) * hem * wob * 0.92;
        if (k === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
      c.fill();
      // The trailing corner: one hem-tail streaming aft.
      c.strokeStyle = withAlpha(col, 0.22 - i * 0.06);
      c.lineWidth = Math.max(1.5, R * 0.14);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-R * 0.4, by);
      c.quadraticCurveTo(-R * 0.9, by + bx * 0.5, -R * (1.25 + 0.12 * Math.sin(ph)), by + bx);
      c.stroke();
      c.lineCap = 'butt';
    }
  });
};

/** Open maw wedge with teeth at the front rim. params: teeth, arc. */
const maw: PartPainter = (ctx, r, spec, pal) => {
  const arc = P(spec, 'arc', 0.62);
  place(ctx, r, spec, (c, R) => {
    c.fillStyle = withAlpha(pal.dark, 0.92);
    c.beginPath();
    c.moveTo(R * 0.1, 0);
    c.arc(0, 0, R * 0.95, -arc, arc);
    c.closePath();
    c.fill();
    if (PB(spec, 'teeth', true)) {
      c.fillStyle = shade(pal.bone.base, 0.15);
      const n = 5;
      for (let i = 0; i < n; i++) {
        const a = -arc + (i / (n - 1)) * arc * 2;
        const bx = Math.cos(a) * R * 0.9, by = Math.sin(a) * R * 0.9;
        const tx = Math.cos(a) * R * 0.62, ty = Math.sin(a) * R * 0.62;
        const px = Math.cos(a + Math.PI / 2) * R * 0.07, py = Math.sin(a + Math.PI / 2) * R * 0.07;
        c.beginPath();
        c.moveTo(bx - px, by - py); c.lineTo(tx, ty); c.lineTo(bx + px, by + py);
        c.closePath(); c.fill();
      }
    }
  });
};

/** Beast muzzle + ear pair. params: ears. */
const snout: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    // Muzzle wedge.
    const trace = (): void => {
      c.beginPath();
      c.moveTo(R * 1.0, 0);
      c.quadraticCurveTo(R * 0.85, R * 0.3, R * 0.3, R * 0.34);
      c.lineTo(R * 0.3, -R * 0.34);
      c.quadraticCurveTo(R * 0.85, -R * 0.3, R * 1.0, 0);
      c.closePath();
    };
    trace(); c.fillStyle = shade(ramp.base, -0.06); c.fill();
    trace(); outlined(c, ramp, 1.2);
    // Nose tip.
    c.fillStyle = pal.dark;
    c.beginPath(); c.ellipse(R * 0.92, 0, R * 0.1, R * 0.13, 0, 0, Math.PI * 2); c.fill();
    // Ears swept back.
    if (PB(spec, 'ears', true)) {
      c.fillStyle = ramp.base;
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(-R * 0.05, side * R * 0.4);
        c.lineTo(-R * 0.45, side * R * 0.78);
        c.lineTo(-R * 0.32, side * R * 0.28);
        c.closePath(); c.fill();
        outlined(c, ramp, 1.1);
        c.fillStyle = withAlpha(ramp.shadow, 0.6);
        c.beginPath();
        c.moveTo(-R * 0.14, side * R * 0.42);
        c.lineTo(-R * 0.36, side * R * 0.64);
        c.lineTo(-R * 0.3, side * R * 0.36);
        c.closePath(); c.fill();
        c.fillStyle = ramp.base;
      }
    }
  });
};

/** Paired chitin pincers curving inward ahead of the body. */
const mandibles: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    for (const side of [-1, 1]) {
      c.strokeStyle = shade(ramp.base, -0.15);
      c.lineWidth = Math.max(2, R * 0.16);
      c.beginPath();
      c.moveTo(R * 0.35, side * R * 0.42);
      c.quadraticCurveTo(R * 0.95, side * R * 0.4, R * 1.05, side * R * 0.06);
      c.stroke();
      c.strokeStyle = withAlpha(ramp.highlight, 0.5);
      c.lineWidth = Math.max(1, R * 0.06);
      c.beginPath();
      c.moveTo(R * 0.45, side * R * 0.4);
      c.quadraticCurveTo(R * 0.92, side * R * 0.36, R * 1.0, side * R * 0.1);
      c.stroke();
    }
  });
};

/** Forward-swept horns (ported from the adorn, part-ified). */
const horns: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    for (const side of [-1, 1]) {
      const ang = side * 0.9;
      c.strokeStyle = ramp.base;
      c.lineWidth = Math.max(2.5, R * 0.2);
      c.beginPath();
      c.moveTo(Math.cos(ang) * R * 0.7, Math.sin(ang) * R * 0.7);
      c.quadraticCurveTo(
        Math.cos(ang) * R * 1.5, Math.sin(ang) * R * 1.5,
        Math.cos(ang - side * 0.5) * R * 1.7, Math.sin(ang - side * 0.5) * R * 1.7);
      c.stroke();
      c.strokeStyle = withAlpha(ramp.highlight, 0.6);
      c.lineWidth = Math.max(1.2, R * 0.08);
      c.beginPath();
      c.moveTo(Math.cos(ang) * R * 1.3, Math.sin(ang) * R * 1.3);
      c.quadraticCurveTo(
        Math.cos(ang) * R * 1.5, Math.sin(ang) * R * 1.5,
        Math.cos(ang - side * 0.5) * R * 1.66, Math.sin(ang - side * 0.5) * R * 1.66);
      c.stroke();
    }
  });
};

/** Perky ear triangles (goblinoids) — the adorn, part-ified. */
const ears: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    for (const side of [-1, 1]) {
      const ang = side * 1.9;
      const bx = Math.cos(ang) * R * 0.85, by = Math.sin(ang) * R * 0.85;
      const tx = Math.cos(ang) * R * 1.7, ty = Math.sin(ang) * R * 1.7;
      const px = Math.cos(ang + Math.PI / 2) * R * 0.28, py = Math.sin(ang + Math.PI / 2) * R * 0.28;
      c.fillStyle = ramp.base;
      c.beginPath();
      c.moveTo(bx - px, by - py); c.lineTo(tx, ty); c.lineTo(bx + px, by + py);
      c.closePath(); c.fill();
      outlined(c, ramp, 1.1);
      c.fillStyle = withAlpha(ramp.shadow, 0.5);
      c.beginPath();
      c.moveTo(bx - px * 0.4, by - py * 0.4); c.lineTo(tx, ty); c.lineTo(bx + px * 0.4, by + py * 0.4);
      c.closePath(); c.fill();
    }
  });
};

/** Short tusk pair beside the jaw. */
const tusks: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(2, R * 0.14);
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(R * 0.42, side * R * 0.3);
      c.quadraticCurveTo(R * 0.72, side * R * 0.34, R * 0.8, side * R * 0.12);
      c.stroke();
    }
  });
};

/** Spike nub ring (trolls, briar things) — the adorn, part-ified. */
const spikes: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const n = Math.round(P(spec, 'n', 6));
  place(ctx, r, spec, (c, R) => {
    c.fillStyle = ramp.base;
    for (let s = 0; s < n; s++) {
      const ang = (s / n) * Math.PI * 2;
      c.beginPath();
      c.arc(Math.cos(ang) * R * 1.05, Math.sin(ang) * R * 1.05, R * 0.18, 0, Math.PI * 2);
      c.fill();
      outlined(c, ramp, 1);
    }
  });
};

/** Irregular shards seated inside the silhouette, extending past the rim.
 * Fixed in body space; no clock, orbit, RNG or per-stack particle work. */
const lodgedSpikes: PartPainter = (ctx, r, spec, pal) => {
  const palette = metalSpikePalette(spec.color ?? pal.metal.base);
  const n = Math.max(0, Math.min(32, Math.round(P(spec, 'n', 9))));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const angle = i * 2.399963 + 0.35;
      const root = R * (P(spec, 'root', 0.58) + (hash01(i, 17) - 0.5) * P(spec, 'scatter', 0.22));
      const len = R * P(spec, 'length', 0.95) * (0.65 + hash01(i, 71) * 0.45);
      c.save(); c.translate(Math.cos(angle) * root, Math.sin(angle) * root);
      c.rotate(angle + (hash01(i, 39) - 0.5) * P(spec, 'lean', 0.32));
      drawMetalSpike(c, len, R * P(spec, 'width', 0.16), palette); c.restore();
    }
  });
};

/** HYPNO-SPIRAL EYES — the confusion family's face: where an eye would sit,
 *  a tight drawn spiral (live: it slowly TURNS, counterclockwise of
 *  course). The at-a-glance promise on any body that unmakes your bearings
 *  — wear it beside disoriented/widdershins/addled kits so the player can
 *  read "controls are in danger" before the first hex lands. params:
 *  spread (lateral frac of R), dist (forward frac), size (frac of R),
 *  turns. */
const spiralEyes: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const ramp = rampFor(spec, pal, 'glow');
  place(ctx, r, spec, (c, R) => {
    const spread = P(spec, 'spread', 0.42), dist = P(spec, 'dist', 0.5);
    const size = P(spec, 'size', 0.16), turns = P(spec, 'turns', 2.5);
    for (const side of [-1, 1]) {
      c.save();
      c.translate(R * dist, R * spread * side);
      c.rotate(-t * 0.9); // widdershins, naturally
      c.strokeStyle = ramp.highlight;
      c.lineWidth = Math.max(1, R * 0.05);
      c.beginPath();
      const S = R * size, end = turns * Math.PI * 2;
      for (let a = 0; a <= end; a += 0.25) {
        const rr = S * (a / end);
        const x = Math.cos(-a) * rr, y = Math.sin(-a) * rr;
        if (a === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
      c.restore();
    }
  });
};

/** MOTH WINGS — broad powder lobes swept back, each wearing an EYESPOT
 *  (the false gaze every collector knows). Distinct on purpose from the
 *  demons' membrane `wings` and the raptors' `featherWings`: soft rounded
 *  silhouette, no ribs, dust flecks instead of sheen. params: span (lobe
 *  length frac of R), spot (eyespot size frac of the lobe). */
const mothWings: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    const span = P(spec, 'span', 1.7), spot = P(spec, 'spot', 0.3);
    const back = Math.PI;
    for (const side of [-1, 1]) {
      for (const [spread, len, w] of [[0.55, span, 0.62], [0.95, span * 0.72, 0.5]] as const) {
        const ang = back + side * spread;
        const tx = Math.cos(ang) * R * len, ty = Math.sin(ang) * R * len;
        c.fillStyle = withAlpha(ramp.base, 0.95);
        c.beginPath();
        c.moveTo(R * 0.1, side * R * 0.2);
        c.quadraticCurveTo(tx * 0.5 - side * R * 0.2 * Math.sin(ang), ty * 0.5 + R * 0.2 * Math.cos(ang), tx, ty);
        c.quadraticCurveTo(tx * 0.6 + side * R * w * Math.sin(ang), ty * 0.6 - R * w * 0.5 * Math.cos(ang), R * 0.02, side * R * 0.05);
        c.closePath();
        c.fill();
        outlined(c, ramp, 1.05);
        // The eyespot on the big lobe only: ring + dark pupil — the false
        // regard that makes a moth read as a WATCHER at a glance.
        if (len === span) {
          const ex = tx * 0.55, ey = ty * 0.55, er = R * len * spot * 0.32;
          c.strokeStyle = withAlpha(ramp.highlight, 0.85);
          c.lineWidth = Math.max(1, R * 0.06);
          c.beginPath(); c.arc(ex, ey, er, 0, Math.PI * 2); c.stroke();
          c.fillStyle = shade(ramp.base, -0.45);
          c.beginPath(); c.arc(ex, ey, er * 0.45, 0, Math.PI * 2); c.fill();
        }
      }
      // Powder: a few pale dust flecks off the trailing edge.
      c.fillStyle = withAlpha(ramp.highlight, 0.5);
      for (let i = 0; i < 3; i++) {
        const ang = back + side * (0.5 + i * 0.22);
        const dr = R * (span * 0.75 + i * 0.16);
        c.beginPath();
        c.arc(Math.cos(ang) * dr, Math.sin(ang) * dr, R * 0.045, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
};

/** Membrane wings swept back (the adorn, part-ified). */
const wings: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    const back = Math.PI;
    for (const side of [-1, 1]) {
      const bx = Math.cos(back + side * 0.45) * R * 0.5, by = Math.sin(back + side * 0.45) * R * 0.5;
      for (const [spread, len] of [[0.95, 1.7], [0.55, 2.1], [0.2, 1.6]] as const) {
        const ang = back + side * spread;
        const tx = Math.cos(ang) * R * len, ty = Math.sin(ang) * R * len;
        const mx = Math.cos(ang - side * 0.25) * R * (len * 0.6);
        const my = Math.sin(ang - side * 0.25) * R * (len * 0.6);
        c.fillStyle = withAlpha(ramp.base, 0.95);
        c.beginPath();
        c.moveTo(bx, by); c.lineTo(tx, ty); c.lineTo(mx, my);
        c.closePath(); c.fill();
        outlined(c, ramp, 1.1);
        c.strokeStyle = withAlpha(ramp.highlight, 0.35);
        c.lineWidth = 1;
        c.beginPath(); c.moveTo(bx, by); c.lineTo(tx, ty); c.stroke();
      }
    }
  });
};

// ============================================================ LIMBS/WEAPONS

/** Talon fans on paired forelimbs. params: len, talons. */
const claws: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  const body = rampFor({ ...spec, role: undefined, color: undefined }, pal, 'base');
  const len = P(spec, 'len', 0.42);
  const talons = Math.round(P(spec, 'talons', 3));
  place(ctx, r, spec, (c, R) => {
    for (const side of [-1, 1]) {
      const px = R * 0.32, py = side * R * 0.78;
      // Limb pad.
      c.fillStyle = shade(body.base, -0.08);
      c.beginPath(); c.arc(px, py, R * 0.24, 0, Math.PI * 2); c.fill();
      outlined(c, body, 1.1);
      // Talons fanning forward.
      c.lineCap = 'round';
      c.strokeStyle = ramp.base;
      c.lineWidth = Math.max(1.6, R * 0.09);
      for (let i = 0; i < talons; i++) {
        const a = (i / (talons - 1) - 0.5) * 0.7 + side * 0.12;
        c.beginPath();
        c.moveTo(px + Math.cos(a) * R * 0.16, py + Math.sin(a) * R * 0.16);
        c.lineTo(px + Math.cos(a) * (R * 0.16 + R * len), py + Math.sin(a) * (R * 0.16 + R * len));
        c.stroke();
      }
    }
  });
};

/** The reaper's scythe: diagonal haft + crescent blade. */
const scythe: PartPainter = (ctx, r, spec, pal) => {
  const wood = rampFor({ ...spec, role: undefined }, pal, 'wood');
  const metal = pal.metal;
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    // Haft across the body.
    c.strokeStyle = wood.base;
    c.lineWidth = Math.max(2, R * 0.12);
    c.beginPath();
    c.moveTo(-R * 0.72, R * 0.62);
    c.lineTo(R * 0.7, -R * 0.62);
    c.stroke();
    c.strokeStyle = withAlpha(wood.highlight, 0.5);
    c.lineWidth = Math.max(1, R * 0.05);
    c.beginPath();
    c.moveTo(-R * 0.6, R * 0.52);
    c.lineTo(R * 0.5, -R * 0.44);
    c.stroke();
    // Blade: a crescent sweeping forward from the haft's head.
    const hx = R * 0.7, hy = -R * 0.62;
    c.strokeStyle = metal.light;
    c.lineWidth = Math.max(2.4, R * 0.15);
    c.beginPath();
    c.arc(hx - R * 0.15, hy + R * 0.62, R * 0.68, -Math.PI * 0.42, Math.PI * 0.18);
    c.stroke();
    c.strokeStyle = withAlpha('#ffffff', 0.55);
    c.lineWidth = Math.max(1, R * 0.05);
    c.beginPath();
    c.arc(hx - R * 0.15, hy + R * 0.62, R * 0.74, -Math.PI * 0.4, Math.PI * 0.14);
    c.stroke();
  });
};

/** Caster's staff along the side. params: orb (color/'glow'), skullTip. */
const staff: PartPainter = (ctx, r, spec, pal) => {
  const wood = pal.wood;
  place(ctx, r, spec, (c, R) => {
    const y = R * 0.66;
    c.lineCap = 'round';
    c.strokeStyle = wood.base;
    c.lineWidth = Math.max(2, R * 0.11);
    c.beginPath(); c.moveTo(-R * 0.7, y); c.lineTo(R * 0.8, y); c.stroke();
    c.strokeStyle = withAlpha(wood.highlight, 0.45);
    c.lineWidth = Math.max(1, R * 0.045);
    c.beginPath(); c.moveTo(-R * 0.55, y - R * 0.02); c.lineTo(R * 0.6, y - R * 0.02); c.stroke();
    if (PB(spec, 'skullTip', false)) {
      // A shrunken skull crowning the staff — the necromancer's signature.
      const S = R * 0.24;
      c.fillStyle = pal.bone.base;
      c.beginPath(); c.arc(R * 0.88, y, S, 0, Math.PI * 2); c.fill();
      c.strokeStyle = withAlpha(pal.bone.outline, 0.8);
      c.lineWidth = 1;
      c.stroke();
      c.fillStyle = pal.dark;
      for (const side of [-1, 1]) {
        c.beginPath(); c.arc(R * 0.88 + S * 0.4, y + side * S * 0.34, S * 0.24, 0, Math.PI * 2); c.fill();
      }
    } else {
      const col = PS(spec, 'orb') === 'glow' || !PS(spec, 'orb') ? pal.glow : PS(spec, 'orb')!;
      const g = c.createRadialGradient(R * 0.86, y, 0, R * 0.86, y, R * 0.3);
      g.addColorStop(0, withAlpha(col, 0.8));
      g.addColorStop(1, withAlpha(col, 0));
      c.fillStyle = g;
      c.fillRect(R * 0.5, y - R * 0.36, R * 0.72, R * 0.72);
      c.fillStyle = col;
      c.beginPath(); c.arc(R * 0.86, y, R * 0.13, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(R * 0.83, y - R * 0.03, R * 0.05, 0, Math.PI * 2); c.fill();
    }
  });
};

/** Straight blade at the side. params: len, w (cleaver width), guard. */
const sword: PartPainter = (ctx, r, spec, pal) => {
  const metal = pal.metal;
  const len = P(spec, 'len', 1.0);
  const w = P(spec, 'w', 0.11);
  place(ctx, r, spec, (c, R) => {
    const y = R * 0.62;
    // Blade: tapered quad.
    c.fillStyle = metal.light;
    c.beginPath();
    c.moveTo(R * 0.1, y - R * w);
    c.lineTo(R * (0.1 + len), y - R * w * 0.35);
    c.lineTo(R * (0.16 + len), y);
    c.lineTo(R * (0.1 + len), y + R * w * 0.35);
    c.lineTo(R * 0.1, y + R * w);
    c.closePath();
    c.fill();
    c.strokeStyle = withAlpha(metal.outline, 0.7);
    c.lineWidth = 1;
    c.stroke();
    // Fuller line.
    c.strokeStyle = withAlpha(metal.shadow, 0.6);
    c.beginPath(); c.moveTo(R * 0.16, y); c.lineTo(R * (len - 0.02), y); c.stroke();
    if (PB(spec, 'guard', true)) {
      c.strokeStyle = pal.wood.base;
      c.lineWidth = Math.max(1.6, R * 0.08);
      c.beginPath(); c.moveTo(R * 0.1, y - R * 0.18); c.lineTo(R * 0.1, y + R * 0.18); c.stroke();
    }
  });
};

/** Paired short blades. Optional side (-1 or 1) exposes either native blade
 * separately for joints; omitted keeps the complete mirrored pair. */
const daggers: PartPainter = (ctx, r, spec, pal) => {
  const side = P(spec, 'side', 0);
  ctx.save();
  if (side < 0) ctx.scale(1, -1);
  sword(ctx, r, { ...spec, mirror: side === 0, params: { len: 0.5, w: 0.08, ...(spec.params ?? {}) } }, pal);
  ctx.restore();
};

/** THREE-TINED TRIDENT — pit regalia: a long haft into a crossbar crowned
 *  with a raked fork (legates, tormentors, sea-devils). params: len, w. */
const trident: PartPainter = (ctx, r, spec, pal) => {
  const metal = pal.metal;
  const len = P(spec, 'len', 1.1);
  const w = P(spec, 'w', 0.07);
  place(ctx, r, spec, (c, R) => {
    const y = R * 0.62;
    const bx = R * (len - 0.34);
    // Haft.
    c.strokeStyle = pal.wood.base;
    c.lineWidth = Math.max(1.5, R * w);
    c.beginPath(); c.moveTo(-R * 0.3, y); c.lineTo(bx, y); c.stroke();
    // Crossbar.
    c.strokeStyle = withAlpha(metal.shadow, 0.9);
    c.lineWidth = Math.max(1.3, R * 0.06);
    c.beginPath(); c.moveTo(bx, y - R * 0.2); c.lineTo(bx, y + R * 0.2); c.stroke();
    // The fork: a long center tine, the outer pair raked slightly outward.
    const tine = (dy: number, tl: number, rake: number): void => {
      c.save();
      c.translate(bx, y + dy);
      c.rotate(rake);
      c.fillStyle = metal.light;
      c.beginPath();
      c.moveTo(0, -R * 0.045);
      c.lineTo(R * tl, 0);
      c.lineTo(0, R * 0.045);
      c.closePath();
      c.fill();
      c.strokeStyle = withAlpha(metal.outline, 0.7);
      c.lineWidth = 1;
      c.stroke();
      c.restore();
    };
    tine(-R * 0.19, 0.34, -0.16);
    tine(0, 0.46, 0);
    tine(R * 0.19, 0.34, 0.16);
  });
};

/** Flanged mace at the side. */
const mace: PartPainter = (ctx, r, spec, pal) => {
  const metal = pal.metal;
  place(ctx, r, spec, (c, R) => {
    const y = R * 0.64;
    c.lineCap = 'round';
    c.strokeStyle = pal.wood.base;
    c.lineWidth = Math.max(2, R * 0.1);
    c.beginPath(); c.moveTo(-R * 0.35, y); c.lineTo(R * 0.6, y); c.stroke();
    c.fillStyle = metal.base;
    c.beginPath(); c.arc(R * 0.72, y, R * 0.19, 0, Math.PI * 2); c.fill();
    c.strokeStyle = withAlpha(metal.outline, 0.75);
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = metal.light;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      c.beginPath();
      c.arc(R * 0.72 + Math.cos(a) * R * 0.2, y + Math.sin(a) * R * 0.2, R * 0.06, 0, Math.PI * 2);
      c.fill();
    }
  });
};

/** Bearded axe at the side. */
const axe: PartPainter = (ctx, r, spec, pal) => {
  const metal = pal.metal;
  place(ctx, r, spec, (c, R) => {
    const y = R * 0.62;
    c.lineCap = 'round';
    c.strokeStyle = pal.wood.base;
    c.lineWidth = Math.max(2, R * 0.11);
    c.beginPath(); c.moveTo(-R * 0.5, y); c.lineTo(R * 0.66, y); c.stroke();
    c.fillStyle = metal.light;
    c.beginPath();
    c.moveTo(R * 0.62, y - R * 0.08);
    c.quadraticCurveTo(R * 1.05, y - R * 0.3, R * 1.02, y + R * 0.28);
    c.quadraticCurveTo(R * 0.8, y + R * 0.16, R * 0.62, y + R * 0.1);
    c.closePath();
    c.fill();
    c.strokeStyle = withAlpha(metal.outline, 0.7);
    c.lineWidth = 1;
    c.stroke();
  });
};

/** Round, kite or pavise shield on the off-side. params: kite, board.
 *  `board: true` is the PAVISE — a tall planked wall of a shield spanning
 *  the lateral axis, meant to be placed AHEAD of a body (or to BE a
 *  composite part's whole silhouette): plank seams, a center boss ridge. */
const shield: PartPainter = (ctx, r, spec, pal) => {
  const metal = rampFor(spec, pal, 'metal');
  place(ctx, r, spec, (c, R) => {
    if (PB(spec, 'board', false)) {
      // The pavise: a rounded-end slab across the body's lateral axis.
      const wood = rampFor(spec, pal, 'wood');
      const hw = R * 0.26, hh = R * 0.72;
      const trace = (): void => {
        c.beginPath();
        c.moveTo(-hw, -hh + hw);
        c.arc(0, -hh + hw, hw, Math.PI, 0);
        c.lineTo(hw, hh - hw);
        c.arc(0, hh - hw, hw, 0, Math.PI);
        c.closePath();
      };
      trace(); c.fillStyle = wood.base; c.fill();
      // Plank seams along the slab.
      c.strokeStyle = withAlpha(wood.shadow, 0.8);
      c.lineWidth = Math.max(1, R * 0.03);
      for (const t of [-0.45, 0, 0.45]) {
        c.beginPath(); c.moveTo(-hw * 0.85, hh * t - hw * 0.2); c.lineTo(hw * 0.85, hh * t + hw * 0.2); c.stroke();
      }
      // Center boss ridge in metal — the rim you brace behind.
      c.strokeStyle = metal.base;
      c.lineWidth = Math.max(1.4, R * 0.07);
      c.beginPath(); c.moveTo(0, -hh * 0.8); c.lineTo(0, hh * 0.8); c.stroke();
      c.fillStyle = metal.light;
      c.beginPath(); c.arc(0, 0, R * 0.09, 0, Math.PI * 2); c.fill();
      trace(); outlined(c, wood, 1.2);
      return;
    }
    const x = R * 0.28, y = -R * 0.7;
    if (PB(spec, 'kite', false)) {
      const trace = (): void => {
        c.beginPath();
        c.moveTo(x + R * 0.32, y);
        c.quadraticCurveTo(x + R * 0.2, y + R * 0.34, x - R * 0.3, y + R * 0.16);
        c.lineTo(x - R * 0.3, y - R * 0.16);
        c.quadraticCurveTo(x + R * 0.2, y - R * 0.34, x + R * 0.32, y);
        c.closePath();
      };
      trace(); c.fillStyle = metal.base; c.fill();
      volume(c, R * 0.32, metal, trace);
      trace(); outlined(c, metal, 1.2);
    } else {
      const trace = (): void => { c.beginPath(); c.arc(x, y, R * 0.34, 0, Math.PI * 2); };
      trace(); c.fillStyle = metal.base; c.fill();
      volume(c, R * 0.34, metal, trace);
      trace(); outlined(c, metal, 1.2);
      c.fillStyle = metal.light;
      c.beginPath(); c.arc(x, y, R * 0.09, 0, Math.PI * 2); c.fill();
    }
  });
};

/** Bow held on the off-side. */
const bow: PartPainter = (ctx, r, spec, pal) => {
  const wood = pal.wood;
  place(ctx, r, spec, (c, R) => {
    const x = R * 0.4, y = -R * 0.62;
    c.lineCap = 'round';
    c.strokeStyle = wood.base;
    c.lineWidth = Math.max(2, R * 0.1);
    c.beginPath();
    c.arc(x - R * 0.3, y, R * 0.62, -Math.PI * 0.32, Math.PI * 0.32);
    c.stroke();
    c.strokeStyle = withAlpha('#e8e4d8', 0.7);
    c.lineWidth = 1;
    const ax = x - R * 0.3 + Math.cos(-Math.PI * 0.32) * R * 0.62;
    const ay = y + Math.sin(-Math.PI * 0.32) * R * 0.62;
    const bx2 = x - R * 0.3 + Math.cos(Math.PI * 0.32) * R * 0.62;
    const by2 = y + Math.sin(Math.PI * 0.32) * R * 0.62;
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx2, by2); c.stroke();
  });
};

/** Long gun shouldered on the off-side — wooden stock, slim metal barrel,
 *  lock and muzzle glints where they meet and end. params: len (1 = the
 *  carbine; 1.3+ = the long rifle that outreaches its bearer). */
const musket: PartPainter = (ctx, r, spec, pal) => {
  const wood = rampFor(spec, pal, 'wood');
  const metal = pal.metal;
  const len = P(spec, 'len', 1);
  place(ctx, r, spec, (c, R) => {
    const x = R * 0.42, y = -R * 0.58;
    c.save();
    c.translate(x, y);
    c.rotate(-0.5); // shouldered diagonal, muzzle forward
    c.lineCap = 'round';
    // Stock: the rear reach, thick wood.
    c.strokeStyle = wood.base;
    c.lineWidth = Math.max(2.4, R * 0.16);
    c.beginPath(); c.moveTo(-R * 0.5 * len, 0); c.lineTo(R * 0.12, 0); c.stroke();
    // Barrel: the front reach, slim metal.
    c.strokeStyle = metal.base;
    c.lineWidth = Math.max(1.6, R * 0.09);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(R * 0.85 * len, 0); c.stroke();
    // Muzzle + lock glints.
    c.fillStyle = metal.light;
    c.beginPath(); c.arc(R * 0.85 * len, 0, Math.max(1, R * 0.05), 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(R * 0.08, 0, Math.max(1, R * 0.055), 0, Math.PI * 2); c.fill();
    c.restore();
  });
};

// ============================================================ ETHEREAL / FX

/** Glow ring (halos, wards). */
const halo: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? pal.glow;
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = withAlpha(col, 0.28);
    c.lineWidth = Math.max(3, R * 0.2);
    c.beginPath(); c.arc(0, 0, R * 0.8, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = withAlpha(col, 0.75);
    c.lineWidth = Math.max(1.2, R * 0.06);
    c.beginPath(); c.arc(0, 0, R * 0.8, 0, Math.PI * 2); c.stroke();
  });
};

/** Orbiting rune marks. params: n. */
const runes: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? pal.glow;
  const n = Math.round(P(spec, 'n', 4));
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = withAlpha(col, 0.85);
    c.lineWidth = Math.max(1.2, R * 0.06);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash01(i, 5) * 0.8;
      const x = Math.cos(a) * R * 0.92, y = Math.sin(a) * R * 0.92;
      const s = R * (0.09 + hash01(i, 9) * 0.05);
      c.beginPath();
      c.moveTo(x, y - s); c.lineTo(x + s, y); c.lineTo(x, y + s); c.lineTo(x - s, y);
      c.closePath();
      c.stroke();
    }
  });
};

/** LIVE: trailing spirit streamers swaying behind the body. params: n. */
const wisps: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const col = spec.color ?? pal.glow;
  const n = Math.round(P(spec, 'n', 3));
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const off = (i / Math.max(1, n - 1) - 0.5) * R * 0.9;
      const sway = Math.sin(t * 2.2 + i * 2.1) * R * 0.28;
      const len = R * (1.0 + 0.25 * Math.sin(t * 1.7 + i));
      c.strokeStyle = withAlpha(col, 0.4 - i * 0.06);
      c.lineWidth = Math.max(1.5, R * (0.16 - i * 0.03));
      c.beginPath();
      c.moveTo(-R * 0.3, off);
      c.quadraticCurveTo(-R * 0.75, off + sway * 0.5, -R * 0.3 - len, off + sway);
      c.stroke();
    }
  });
};

/** Outlined linework reads against both light armor and dark hides. */
const statusInk: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const source = PS(spec, 'path');
  if (!source) return;
  place(ctx, r, spec, (c, R) => {
    const orbit = P(spec, 'orbit', 0) * r;
    if (orbit) c.translate(Math.cos(t * 2.8) * orbit, Math.sin(t * 2.8) * orbit * .42);
    c.scale(R / 24, R / 24);
    c.translate(-12, -12);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const path = statusInkPath(source);
    const fill = PS(spec, 'fill');
    if (fill) { c.fillStyle = fill; c.fill(path); }
    c.lineWidth = 5; c.strokeStyle = '#211c27'; c.stroke(path);
    c.lineWidth = 2.35; c.strokeStyle = spec.color ?? pal.glow; c.stroke(path);
  });
};

/** Upright tongues anchored on the hide. Roots stay put as the tips curl. */
const wornFlames: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const count = Math.max(1, Math.min(6, Math.round(P(spec, 'n', 3))));
  const outerInk = spec.color ?? pal.glow;
  const drawTongues = (c: CanvasRenderingContext2D, R: number): void => {
    const w = R * .21;
    c.fillStyle = outerInk;
    c.beginPath();
    for (let i = 0; i < count; i++) {
      const angle = i * 2.399 + .24, phase = t * 5.2 + i * 2.3;
      const x = Math.cos(angle) * R * .58, y = Math.sin(angle) * R * .54;
      const h = R * (.79 + .15 * Math.sin(phase));
      const curl = Math.sin(phase * .73) * w;
      c.moveTo(x - w, y);
      c.bezierCurveTo(x - w * 1.2, y - h * .4, x + curl + w * .3, y - h * .66, x + curl, y - h);
      c.bezierCurveTo(x + w * .55, y - h * .72, x + w * 1.25, y - h * .38, x + w, y);
      c.quadraticCurveTo(x, y + w, x - w, y);
    }
    c.fill();
    const ws = w * .5, wy = w * .58;
    c.fillStyle = '#ffe3a0';
    c.beginPath();
    for (let i = 0; i < count; i++) {
      const angle = i * 2.399 + .24, phase = t * 5.2 + i * 2.3;
      const x = Math.cos(angle) * R * .58, y = Math.sin(angle) * R * .54;
      const hs = R * (.79 + .15 * Math.sin(phase)) * .58;
      const cs = Math.sin(phase * .73) * ws;
      c.moveTo(x - ws, y);
      c.bezierCurveTo(x - ws * 1.2, y - hs * .4, x + cs + ws * .3, y - hs * .66, x + cs, y - hs);
      c.bezierCurveTo(x + ws * .55, y - hs * .72, x + ws * 1.25, y - hs * .38, x + ws, y);
      c.quadraticCurveTo(x, y + wy, x - ws, y);
    }
    c.fill();
  };
  if (!spec.mirror && !spec.x && !spec.y && !spec.rot) {
    const prevA = ctx.globalAlpha;
    if (spec.alpha !== undefined && spec.alpha !== 1) ctx.globalAlpha = prevA * spec.alpha;
    drawTongues(ctx, r * (spec.scale ?? 1));
    ctx.globalAlpha = prevA;
    return;
  }
  place(ctx, r, spec, drawTongues);
};

/** A continuous, translucent shell with a crown, side planes and a cleft. */
const icePrism: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? pal.glow;
  place(ctx, r, spec, (c, R) => {
    c.scale(R, R);
    c.beginPath(); c.moveTo(-1, -.38); c.lineTo(-.42, -1.12); c.lineTo(.5, -1);
    c.lineTo(1, -.33); c.lineTo(.88, .66); c.lineTo(.16, 1.05);
    c.lineTo(-.79, .75); c.closePath();
    c.fillStyle = withAlpha(col, .24); c.fill();
    c.lineJoin = 'round'; c.lineWidth = .075; c.strokeStyle = '#d4f7ff'; c.stroke();
    c.beginPath(); c.moveTo(-1, -.38); c.lineTo(-.42, -1.12); c.lineTo(.5, -1);
    c.lineTo(.28, -.62); c.lineTo(-.59, -.53); c.closePath();
    c.fillStyle = withAlpha('#ebfbff', .59); c.fill();
    c.beginPath(); c.moveTo(.5, -1); c.lineTo(1, -.33); c.lineTo(.88, .66);
    c.lineTo(.16, 1.05); c.lineTo(.59, .47); c.lineTo(.68, -.3); c.closePath();
    c.fillStyle = withAlpha(col, .54); c.fill();
    c.beginPath(); c.moveTo(-.79, .75); c.lineTo(-.52, .5); c.lineTo(-.6, .23);
    c.lineTo(-.33, .02); c.moveTo(-.52, .5); c.lineTo(-.34, .48);
    c.lineWidth = .046; c.stroke();
  });
};

/** A quiet contact prong and a short, forked corona. Each beat has a
 * repeatable attachment point and length without consuming gameplay RNG. */
const currentArcs: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const period = Math.max(.15, P(spec, 'period', .94));
  const duty = Math.min(1, Math.max(.01, P(spec, 'duty', .34)));
  place(ctx, r, spec, (c, R) => {
    const clock = t / period, beat = Math.floor(clock), phase = clock - beat;
    const col = spec.color ?? pal.glow;
    c.rotate(hash01(beat, 83) * Math.PI * 2); c.scale(R, R);
    c.strokeStyle = col; c.lineWidth = .09; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(.56, -.15); c.lineTo(.83, -.05);
    c.lineTo(.74, .04); c.lineTo(1, .13); c.stroke();
    if (phase >= duty) return;
    c.globalAlpha *= Math.sin(Math.PI * phase / duty);
    c.beginPath(); c.moveTo(1, .13); c.lineTo(1.2, -.08); c.lineTo(1.12, -.15);
    c.lineTo(1.4 + .23 * hash01(beat, 91), -.37); c.moveTo(1.2, -.08); c.lineTo(1.48, .01);
    c.lineWidth = .13; c.stroke(); c.lineWidth = .052; c.strokeStyle = '#fffce7'; c.stroke();
  });
};

const woundDrops: PartPainter = (ctx, r, spec, pal, t = 0) => {
  place(ctx, r, spec, (c, R) => {
    c.scale(R, R); c.strokeStyle = '#48212c'; c.lineWidth = .17; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-.29, .24); c.lineTo(.22, -.2); c.stroke();
    c.strokeStyle = spec.color ?? pal.glow; c.lineWidth = .09; c.stroke();
    const phase = t % 1;
    c.translate(-.24, .2 + phase * phase * .8); c.globalAlpha *= 1 - phase * phase;
    c.beginPath(); c.moveTo(0, -.16); c.bezierCurveTo(.28, .15, -.27, .19, 0, -.16);
    c.fillStyle = spec.color ?? pal.glow; c.fill();
  });
};

const toxinBubbles: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const strokeCol = spec.color ?? pal.glow;
  place(ctx, r, spec, (c, R) => {
    const baseA = c.globalAlpha;
    c.lineWidth = Math.max(.8, R * .055);
    for (let i = 0; i < 3; i++) {
      const phase = (t * .64 + i / 3) % 1;
      const x = (.26 * Math.sin(i * 2.4 + phase * 2)) * R, y = (.41 - phase * 1.29) * R;
      const size = R * (.09 + phase * .115);
      c.globalAlpha = baseA * Math.sin(phase * Math.PI);
      c.beginPath(); c.arc(x, y, size, 0, Math.PI * 2);
      c.fillStyle = '#496632'; c.fill(); c.strokeStyle = strokeCol; c.stroke();
      c.fillStyle = '#e1f4af'; c.fillRect(x - size * .46, y - size * .57, size * .5, size * .42);
    }
    c.globalAlpha = baseA;
  });
};

/** LIVE: licking flames rising off the body. params: n. */
const flames: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const col = spec.color ?? pal.glow;
  const n = Math.round(P(spec, 'n', 3));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * 0.6;
      const x = Math.cos(a) * R * 0.45;
      const y = Math.sin(a) * R * 0.45;
      const lick = R * (0.3 + 0.18 * Math.sin(t * 6 + i * 2.4));
      c.fillStyle = withAlpha(col, 0.5 + 0.2 * Math.sin(t * 8 + i));
      c.beginPath();
      c.ellipse(x, y, R * 0.14, lick, a + Math.PI / 2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = withAlpha('#ffe9b8', 0.4);
      c.beginPath();
      c.ellipse(x, y, R * 0.06, lick * 0.55, a + Math.PI / 2, 0, Math.PI * 2);
      c.fill();
    }
  });
};

/** EMBER SPARKS — live motes that break off the body and gutter out as they
 *  drift (the Legion's cinder-breath; `flames` licks, this SHEDS).
 *  params: n, drift (body-radii traveled over a mote's life). */
const emberSparks: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const col = spec.color ?? pal.glow;
  const n = Math.round(P(spec, 'n', 5));
  const drift = P(spec, 'drift', 0.9);
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const cycle = 1.1 + hash01(i, 41) * 0.9;
      const ph = ((t / cycle) + hash01(i, 43)) % 1;
      const a = hash01(i, 47) * Math.PI * 2 + ph * 0.8;
      const d = R * (0.35 + ph * drift);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      const fade = 1 - ph;
      c.fillStyle = withAlpha(col, 0.65 * fade);
      c.beginPath(); c.arc(x, y, Math.max(0.8, R * 0.09 * fade), 0, Math.PI * 2); c.fill();
      c.fillStyle = withAlpha('#ffe9b8', 0.5 * fade * fade);
      c.beginPath(); c.arc(x, y, Math.max(0.5, R * 0.045 * fade), 0, Math.PI * 2); c.fill();
    }
  });
};

/** PUFF MOTES — live spore-dust drifting off the body: slower and floatier
 *  than emberSparks, no hot core, swelling faintly before they fade (the
 *  Bloom's breath). params: n, drift. */
const puffMotes: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const col = spec.color ?? pal.accent.light;
  const n = Math.round(P(spec, 'n', 4));
  const drift = P(spec, 'drift', 0.7);
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const cycle = 2.4 + hash01(i, 137) * 1.6;
      const ph = ((t / cycle) + hash01(i, 139)) % 1;
      const a = hash01(i, 149) * Math.PI * 2 + Math.sin(t * 0.7 + i) * 0.3;
      const d = R * (0.4 + ph * drift);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      const swell = Math.sin(ph * Math.PI); // grows, then thins away
      c.fillStyle = withAlpha(col, 0.4 * swell);
      c.beginPath(); c.arc(x, y, Math.max(0.8, R * 0.11 * swell), 0, Math.PI * 2); c.fill();
    }
  });
};

// ============================================================== NATURE KIT

/** Plated dome shell. */
const shell: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    const trace = (): void => { c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, R, ramp, trace);
    c.save(); trace(); c.clip();
    c.strokeStyle = withAlpha(ramp.shadow, 0.55);
    c.lineWidth = Math.max(1.2, R * 0.07);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); c.stroke();
    }
    c.beginPath(); c.arc(0, 0, R * 0.55, 0, Math.PI * 2); c.stroke();
    c.restore();
    trace(); outlined(c, ramp, 1.6);
  });
};

/** Mushroom cap cluster. params: n. */
const caps: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'accent');
  const n = Math.round(P(spec, 'n', 3));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const a = hash01(i, 3) * Math.PI * 2;
      const d = hash01(i, 11) * R * 0.5;
      const cr = R * (0.3 + hash01(i, 17) * 0.28);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      c.fillStyle = i % 2 ? ramp.base : shade(ramp.base, -0.12);
      c.beginPath(); c.arc(x, y, cr, 0, Math.PI * 2); c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.6);
      c.lineWidth = 1.2;
      c.stroke();
      c.fillStyle = withAlpha(ramp.highlight, 0.65);
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.arc(x + (hash01(k, i * 7) - 0.5) * cr, y + (hash01(k, i * 13) - 0.5) * cr, cr * 0.14, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
};

/** THE MUSHROOM CAP — one broad dome worn as the body's crown: rim ring,
 *  pale spots, a dented top. `caps` scatters button-clusters; this is the
 *  single load-bearing silhouette of the cap-folk. params: spots, squash. */
const capDome: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'accent');
  const spots = Math.round(P(spec, 'spots', 5));
  const squash = P(spec, 'squash', 0.86);
  place(ctx, r, spec, (c, R) => {
    const trace = (): void => {
      c.beginPath(); c.ellipse(0, 0, R, R * squash, 0, 0, Math.PI * 2);
    };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, R, ramp, trace);
    // Rim ring — the cap's underside peeking past the dome.
    c.strokeStyle = withAlpha(ramp.shadow, 0.8);
    c.lineWidth = Math.max(1.4, R * 0.09);
    trace(); c.stroke();
    // Spots: pale flecks, denser toward the crown.
    c.fillStyle = withAlpha(ramp.highlight, 0.75);
    for (let i = 0; i < spots; i++) {
      const a = hash01(i, 23) * Math.PI * 2;
      const d = Math.sqrt(hash01(i, 29)) * R * 0.7;
      const sr = R * (0.08 + hash01(i, 31) * 0.09);
      c.beginPath();
      c.ellipse(Math.cos(a) * d, Math.sin(a) * d * squash, sr, sr * 0.8, a, 0, Math.PI * 2);
      c.fill();
    }
    // The dent — one soft crease so the dome reads domed, not flat.
    c.strokeStyle = withAlpha(ramp.shadow, 0.45);
    c.lineWidth = Math.max(1, R * 0.05);
    c.beginPath(); c.arc(R * 0.12, 0, R * 0.4, -0.9, 0.9); c.stroke();
  });
};

/** GILL FRILL — radial gill-lines fanning out past a cap's rim (drawn UNDER
 *  a capDome placed after it). params: n. */
const gillFrill: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  const n = Math.round(P(spec, 'n', 14));
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = withAlpha(ramp.shadow, 0.75);
    c.lineWidth = Math.max(1, R * 0.05);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      c.beginPath();
      c.moveTo(Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55);
      c.lineTo(Math.cos(a) * R * 1.0, Math.sin(a) * R * 1.0);
      c.stroke();
    }
    c.strokeStyle = withAlpha(ramp.base, 0.5);
    c.beginPath(); c.arc(0, 0, R * 0.98, 0, Math.PI * 2); c.stroke();
  });
};

/** BARK PLATES — rough slabs with dark seams over a trunk-body; the treant
 *  hide (crocodile scutes read wet, these read GRAIN). params: n. */
const barkPlates: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'wood');
  const n = Math.round(P(spec, 'n', 6));
  place(ctx, r, spec, (c, R) => {
    c.save();
    c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.clip();
    for (let i = 0; i < n; i++) {
      const x = (hash01(i, 53) - 0.5) * R * 1.5;
      const y = (hash01(i, 59) - 0.5) * R * 1.5;
      const w = R * (0.3 + hash01(i, 61) * 0.3);
      const h = R * (0.45 + hash01(i, 67) * 0.4);
      const rot = (hash01(i, 71) - 0.5) * 0.5;
      c.save();
      c.translate(x, y); c.rotate(rot);
      c.fillStyle = shade(ramp.base, (hash01(i, 73) - 0.5) * 0.16);
      c.beginPath();
      // A slab with clipped corners — bark, not brick.
      c.moveTo(-w / 2 + w * 0.12, -h / 2);
      c.lineTo(w / 2, -h / 2 + h * 0.1);
      c.lineTo(w / 2 - w * 0.1, h / 2);
      c.lineTo(-w / 2, h / 2 - h * 0.12);
      c.closePath(); c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.65);
      c.lineWidth = Math.max(1, R * 0.05);
      c.stroke();
      // One grain line down the slab.
      c.strokeStyle = withAlpha(ramp.shadow, 0.5);
      c.beginPath(); c.moveTo(-w * 0.1, -h * 0.4); c.lineTo(w * 0.06, h * 0.42); c.stroke();
      c.restore();
    }
    c.restore();
  });
};

/** BRANCH ARMS — a forking bough swept forward, twigs off the elbow; mirror
 *  for the pair. The treant's reach. params: forks, len. */
const branchArms: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'wood');
  const forks = Math.round(P(spec, 'forks', 3));
  const len = P(spec, 'len', 1.15);
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    const ex = R * len * 0.62, ey = R * 0.62; // the elbow
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(2, R * 0.14);
    c.beginPath();
    c.moveTo(R * 0.1, R * 0.35);
    c.quadraticCurveTo(R * 0.45, R * 0.72, ex, ey);
    c.stroke();
    for (let i = 0; i < forks; i++) {
      const a = -0.5 + (i / Math.max(1, forks - 1)) * 1.0 + (hash01(i, 79) - 0.5) * 0.3;
      const tl = R * (0.3 + hash01(i, 83) * 0.22);
      c.lineWidth = Math.max(1.2, R * 0.07);
      c.strokeStyle = i % 2 ? ramp.base : ramp.shadow;
      c.beginPath();
      c.moveTo(ex, ey);
      c.lineTo(ex + Math.cos(a) * tl, ey + Math.sin(a) * tl * 0.6);
      c.stroke();
    }
  });
};

/** STALACTITE CROWN — a ring of rock fangs jutting from the rim; the "that
 *  boulder just moved" silhouette. params: n. */
const stalactites: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const n = Math.round(P(spec, 'n', 6));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash01(i, 89) * 0.5;
      const base = R * 0.6;
      const tipLen = R * (0.4 + hash01(i, 97) * 0.35);
      const w = R * (0.14 + hash01(i, 101) * 0.1);
      const bx = Math.cos(a) * base, by = Math.sin(a) * base;
      const tx = Math.cos(a) * (base + tipLen), ty = Math.sin(a) * (base + tipLen);
      c.fillStyle = shade(ramp.base, (hash01(i, 103) - 0.5) * 0.2);
      c.beginPath();
      c.moveTo(bx + Math.cos(a + Math.PI / 2) * w, by + Math.sin(a + Math.PI / 2) * w);
      c.lineTo(tx, ty);
      c.lineTo(bx - Math.cos(a + Math.PI / 2) * w, by - Math.sin(a + Math.PI / 2) * w);
      c.closePath(); c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.6);
      c.lineWidth = 1;
      c.stroke();
    }
  });
};

/** NEST TWIGS — a woven ring of crosshatched sticks; every rookery's rim.
 *  params: n. */
const nestTwigs: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'wood');
  const n = Math.round(P(spec, 'n', 18));
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash01(i, 107) * 0.4;
      const lean = (hash01(i, 109) - 0.5) * 1.4;
      const d0 = R * (0.62 + hash01(i, 113) * 0.14);
      const len = R * (0.3 + hash01(i, 127) * 0.2);
      c.strokeStyle = shade(ramp.base, (hash01(i, 131) - 0.5) * 0.24);
      c.lineWidth = Math.max(1.1, R * 0.055);
      c.beginPath();
      c.moveTo(Math.cos(a) * d0 - Math.cos(a + lean) * len * 0.5,
        Math.sin(a) * d0 - Math.sin(a + lean) * len * 0.5);
      c.lineTo(Math.cos(a) * d0 + Math.cos(a + lean) * len * 0.5,
        Math.sin(a) * d0 + Math.sin(a + lean) * len * 0.5);
      c.stroke();
    }
    // The bowl shadow.
    c.fillStyle = withAlpha(ramp.shadow, 0.35);
    c.beginPath(); c.arc(0, 0, R * 0.5, 0, Math.PI * 2); c.fill();
  });
};

/** Leafy sprigs fanning off the back. params: n. */
const fronds: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'accent');
  const n = Math.round(P(spec, 'n', 5));
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i / (n - 1) - 0.5) * 1.6;
      c.strokeStyle = withAlpha(i % 2 ? ramp.base : ramp.shadow, 0.9);
      c.lineWidth = Math.max(1.6, R * 0.1);
      c.beginPath();
      c.moveTo(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5);
      c.quadraticCurveTo(
        Math.cos(a) * R * 1.0, Math.sin(a) * R * 1.0 + R * 0.1,
        Math.cos(a) * R * 1.35, Math.sin(a) * R * 1.35);
      c.stroke();
    }
  });
};

/** Tapering tail curve behind. params: len, tuft. */
const tail: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const len = P(spec, 'len', 0.9);
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    const steps: [number, number][] = [[0.18, 0], [0.12, 0.5], [0.07, 1]];
    for (const [w, f] of steps) {
      c.strokeStyle = f > 0.6 ? shade(ramp.base, -0.1) : ramp.base;
      c.lineWidth = Math.max(1.5, R * w);
      c.beginPath();
      c.moveTo(-R * (0.75 + f * len * 0.2), Math.sin(f * 2) * R * 0.12);
      c.quadraticCurveTo(
        -R * (0.9 + f * len * 0.5), R * 0.22,
        -R * (0.85 + len * (0.35 + f * 0.65)), Math.sin(f * 3) * R * 0.25);
      c.stroke();
    }
    if (PB(spec, 'tuft', false)) {
      c.fillStyle = shade(ramp.base, -0.18);
      c.beginPath();
      c.arc(-R * (0.85 + len), Math.sin(3) * R * 0.25, R * 0.14, 0, Math.PI * 2);
      c.fill();
    }
  });
};

/** Sharp stinger tip on a curled tail. */
const stinger: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(2, R * 0.14);
    c.beginPath();
    c.moveTo(-R * 0.7, 0);
    c.quadraticCurveTo(-R * 1.5, R * 0.15, -R * 1.55, -R * 0.4);
    c.stroke();
    c.fillStyle = shade(ramp.base, 0.2);
    c.beginPath();
    c.moveTo(-R * 1.55, -R * 0.4);
    c.lineTo(-R * 1.35, -R * 0.62);
    c.lineTo(-R * 1.42, -R * 0.3);
    c.closePath();
    c.fill();
  });
};

/** Swept side fins (the deep). */
const fins: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    for (const side of [-1, 1]) {
      c.fillStyle = withAlpha(ramp.base, 0.85);
      c.beginPath();
      c.moveTo(R * 0.1, side * R * 0.7);
      c.quadraticCurveTo(-R * 0.4, side * R * 1.5, -R * 0.95, side * R * 1.1);
      c.quadraticCurveTo(-R * 0.5, side * R * 0.85, -R * 0.35, side * R * 0.6);
      c.closePath();
      c.fill();
      outlined(c, ramp, 1.1);
      c.strokeStyle = withAlpha(ramp.shadow, 0.5);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(-R * 0.05, side * R * 0.72);
      c.lineTo(-R * 0.7, side * R * 1.12);
      c.stroke();
    }
  });
};

// =================================================================== GEAR

/** Work apron across the front (smiths, keeps). */
const apron: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'cloth');
  place(ctx, r, spec, (c, R) => {
    c.fillStyle = shade(ramp.base, 0.06);
    c.beginPath();
    c.moveTo(R * 0.6, -R * 0.36);
    c.lineTo(R * 0.62, R * 0.36);
    c.quadraticCurveTo(R * 0.2, R * 0.5, -R * 0.05, R * 0.36);
    c.lineTo(-R * 0.05, -R * 0.36);
    c.quadraticCurveTo(R * 0.2, -R * 0.5, R * 0.6, -R * 0.36);
    c.closePath();
    c.fill();
    outlined(c, ramp, 1.2);
    c.strokeStyle = withAlpha(ramp.shadow, 0.6);
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(R * 0.25, -R * 0.4); c.lineTo(R * 0.25, R * 0.4); c.stroke();
  });
};

/** Carried bundle on the back (caravanners, delvers). */
const pack: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'wood');
  place(ctx, r, spec, (c, R) => {
    const trace = (): void => {
      c.beginPath();
      c.moveTo(-R * 0.35, -R * 0.5);
      c.lineTo(-R * 1.0, -R * 0.42);
      c.quadraticCurveTo(-R * 1.12, 0, -R * 1.0, R * 0.42);
      c.lineTo(-R * 0.35, R * 0.5);
      c.closePath();
    };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, R * 0.6, ramp, trace);
    trace(); outlined(c, ramp, 1.3);
    c.strokeStyle = withAlpha(pal.cloth.shadow, 0.8);
    c.lineWidth = Math.max(1.4, R * 0.08);
    c.beginPath(); c.moveTo(-R * 0.68, -R * 0.46); c.lineTo(-R * 0.68, R * 0.46); c.stroke();
  });
};

/** A held lantern with its warm burn (delvers). */
const lantern: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? '#ffd898';
  place(ctx, r, spec, (c, R) => {
    const x = R * 0.55, y = R * 0.68;
    const g = c.createRadialGradient(x, y, 0, x, y, R * 0.5);
    g.addColorStop(0, withAlpha(col, 0.55));
    g.addColorStop(1, withAlpha(col, 0));
    c.fillStyle = g;
    c.fillRect(x - R * 0.5, y - R * 0.5, R, R);
    c.fillStyle = '#2c2013';
    c.fillRect(x - R * 0.09, y - R * 0.13, R * 0.18, R * 0.26);
    c.fillStyle = col;
    c.fillRect(x - R * 0.05, y - R * 0.08, R * 0.1, R * 0.16);
  });
};

/** BAKED curling tentacle ring (eldritch bodies; the live adorn still
 *  writhes — this is anatomy, not corruption). params: n, len. */
const tentacleRing: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const n = Math.round(P(spec, 'n', 6));
  const len = P(spec, 'len', 1.5);
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.3;
      const curl = (i % 2 ? 1 : -1) * 0.55;
      c.strokeStyle = i % 2 ? ramp.base : shade(ramp.base, -0.12);
      c.lineWidth = Math.max(2, R * 0.14);
      c.beginPath();
      c.moveTo(Math.cos(a) * R * 0.65, Math.sin(a) * R * 0.65);
      c.quadraticCurveTo(
        Math.cos(a + curl * 0.4) * R * len * 0.7, Math.sin(a + curl * 0.4) * R * len * 0.7,
        Math.cos(a + curl) * R * len, Math.sin(a + curl) * R * len);
      c.stroke();
      // Sucker dots down the arm.
      c.fillStyle = withAlpha(ramp.highlight, 0.5);
      const sx = Math.cos(a + curl * 0.5) * R * len * 0.62;
      const sy = Math.sin(a + curl * 0.5) * R * len * 0.62;
      c.beginPath(); c.arc(sx, sy, R * 0.05, 0, Math.PI * 2); c.fill();
    }
  });
};

/** A CARVED GOURD HEAD — the Carven Court's face: a ribbed pumpkin sphere,
 *  triangle eyes and a saw grin cut through to the candle (pal.glow or
 *  spec.color). params: grin 'saw'|'calm' (the king smiles differently),
 *  lit (false = the carving without the candle). */
const gourdHead: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const glow = spec.color ?? pal.glow;
  const calm = PS(spec, 'grin') === 'calm';
  const lit = PB(spec, 'lit', true);
  place(ctx, r, spec, (c, R) => {
    const trace = (): void => { c.beginPath(); c.ellipse(0, 0, R, R * 0.88, 0, 0, Math.PI * 2); };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, R, ramp, trace);
    // Rib seams over the sphere.
    c.strokeStyle = withAlpha(ramp.shadow, 0.8);
    c.lineWidth = Math.max(1, R * 0.06);
    for (let s = -1; s <= 1; s++) {
      c.beginPath();
      c.ellipse(s * R * 0.36, 0, R * 0.3, R * 0.84, 0, -1.2, 1.2);
      c.stroke();
    }
    // The stem, kinked forward of the crown.
    c.strokeStyle = shade(ramp.base, -0.45);
    c.lineWidth = Math.max(1.5, R * 0.12);
    c.beginPath();
    c.moveTo(-R * 0.05, -R * 0.8);
    c.lineTo(R * 0.12, -R * 1.05);
    c.stroke();
    // The carving: what the knife let out.
    const ink = lit ? glow : ramp.shadow;
    c.fillStyle = lit ? withAlpha(ink, 0.95) : withAlpha(ink, 0.9);
    const e = R * 0.22;
    c.beginPath();
    c.moveTo(-e * 1.5, -e * 0.3); c.lineTo(-e * 0.5, -e * 0.3); c.lineTo(-e, -e * 1.2); c.closePath();
    c.moveTo(e * 1.5, -e * 0.3); c.lineTo(e * 0.5, -e * 0.3); c.lineTo(e, -e * 1.2); c.closePath();
    c.fill();
    if (calm) {
      // The calm grin: one thin unbroken crescent — worse, somehow.
      c.strokeStyle = withAlpha(ink, 0.95);
      c.lineWidth = Math.max(1.5, R * 0.1);
      c.beginPath();
      c.arc(0, e * 0.4, R * 0.5, 0.35, Math.PI - 0.35);
      c.stroke();
    } else {
      for (let t = 0; t < 4; t++) {
        c.fillRect(-e * 1.7 + t * e * 0.9, e * (t % 2 ? 0.55 : 0.8), e * 0.6, e * 0.5);
      }
    }
  });
};

/** SPLAYED STRAW LIMBS — the scarecrow's cross-frame: pole arms flung wide,
 *  straw bursting from the wrists and collar. params: droop (arm sag). */
const strawLimbs: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'wood');
  const straw = shade(pal.cloth.light, 0.1);
  const droop = P(spec, 'droop', 0.18);
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    // The cross-pole: both arms in one bowed stroke.
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(2, R * 0.14);
    c.beginPath();
    c.moveTo(-R * 0.15, -R * 1.15);
    c.quadraticCurveTo(0, -R * (1.15 - droop) * 0.4, -R * 0.15, R * 1.15);
    c.stroke();
    // Straw fans at the wrists and the collar knot.
    c.strokeStyle = withAlpha(straw, 0.9);
    c.lineWidth = Math.max(1, R * 0.05);
    for (const wy of [-1.15, 1.15]) {
      for (let i = 0; i < 4; i++) {
        const a = (i - 1.5) * 0.35 + (wy < 0 ? -Math.PI / 2 : Math.PI / 2);
        c.beginPath();
        c.moveTo(-R * 0.15, R * wy);
        c.lineTo(-R * 0.15 + Math.cos(a) * R * 0.34, R * wy + Math.sin(a) * R * 0.34);
        c.stroke();
      }
    }
    c.beginPath();
    c.arc(0, 0, R * 0.16, 0, Math.PI * 2);
    c.strokeStyle = shade(ramp.base, -0.25);
    c.lineWidth = Math.max(1.5, R * 0.1);
    c.stroke();
  });
};

/** A floating glowing core — rift hearts, wisp bodies, construct nuclei. */
const orb: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? pal.glow;
  place(ctx, r, spec, (c, R) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.9);
    g.addColorStop(0, withAlpha(col, 0.75));
    g.addColorStop(0.5, withAlpha(col, 0.25));
    g.addColorStop(1, withAlpha(col, 0));
    c.fillStyle = g;
    c.fillRect(-R, -R, R * 2, R * 2);
    c.fillStyle = col;
    c.beginPath(); c.arc(0, 0, R * 0.32, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(-R * 0.08, -R * 0.08, R * 0.12, 0, Math.PI * 2); c.fill();
    c.strokeStyle = withAlpha(col, 0.6);
    c.lineWidth = Math.max(1, R * 0.05);
    c.beginPath(); c.arc(0, 0, R * 0.5, 0.4, 2.4); c.stroke();
  });
};

/** Chunky crab pincers held forward — unmistakably crustacean. */
const pincers: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    for (const side of [-1, 1]) {
      const bx = R * 0.55, by = side * R * 0.75;
      // Arm.
      c.strokeStyle = shade(ramp.base, -0.1);
      c.lineWidth = Math.max(2.5, R * 0.16);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(R * 0.15, side * R * 0.55);
      c.lineTo(bx, by);
      c.stroke();
      // The claw: two opposing crescents.
      c.fillStyle = ramp.base;
      c.beginPath();
      c.moveTo(bx, by);
      c.quadraticCurveTo(bx + R * 0.55, by - side * R * 0.05, bx + R * 0.62, by - side * R * 0.3);
      c.quadraticCurveTo(bx + R * 0.3, by - side * R * 0.22, bx, by);
      c.closePath(); c.fill();
      outlined(c, ramp, 1.1);
      c.fillStyle = shade(ramp.base, -0.12);
      c.beginPath();
      c.moveTo(bx + R * 0.05, by + side * R * 0.05);
      c.quadraticCurveTo(bx + R * 0.5, by + side * R * 0.18, bx + R * 0.55, by + side * R * 0.05);
      c.quadraticCurveTo(bx + R * 0.28, by - side * R * 0.02, bx + R * 0.05, by + side * R * 0.05);
      c.closePath(); c.fill();
    }
  });
};

/** Paired feelers sweeping forward. */
const antennae: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    c.strokeStyle = shade(ramp.base, 0.08);
    c.lineWidth = Math.max(1.2, R * 0.06);
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(R * 0.5, side * R * 0.2);
      c.quadraticCurveTo(R * 1.1, side * R * 0.3, R * 1.35, side * R * 0.7);
      c.stroke();
      c.fillStyle = shade(ramp.base, 0.2);
      c.beginPath();
      c.arc(R * 1.35, side * R * 0.7, R * 0.07, 0, Math.PI * 2);
      c.fill();
    }
  });
};

/** ARACHNID LEGS: paired arcs reaching out and forward — the spider read.
 *  params: pairs, or n = total legs (pairs wins if both); len = reach mult. */
const legs: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const pairs = Math.round(P(spec, 'pairs', P(spec, 'n', 8) / 2));
  const len = P(spec, 'len', 1);
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    const reach = R * len;
    for (let i = 0; i < pairs; i++) {
      const t = pairs === 1 ? 0.5 : i / (pairs - 1);
      const a0 = 0.9 - t * 1.9; // fan from forward to back
      for (const side of [-1, 1]) {
        const ang = side * a0 * -1 + (side < 0 ? Math.PI : 0);
        const bx = Math.cos(ang) * reach * 0.7, by = Math.sin(ang) * reach * 0.7;
        const kx = Math.cos(ang) * reach * 1.35, ky = Math.sin(ang) * reach * 1.35 - R * 0.12;
        const tx = Math.cos(ang) * reach * 1.7, ty = Math.sin(ang) * reach * 1.7 + R * 0.22;
        c.strokeStyle = i % 2 ? ramp.base : shade(ramp.base, -0.14);
        c.lineWidth = Math.max(1.6, R * 0.09);
        c.beginPath();
        c.moveTo(bx, by);
        c.quadraticCurveTo(kx, ky, tx, ty);
        c.stroke();
      }
    }
  });
};

/** A rallying banner: pole + waving flag in the accent. */
const banner: PartPainter = (ctx, r, spec, pal) => {
  const flag = rampFor(spec, pal, 'accent');
  place(ctx, r, spec, (c, R) => {
    const x = -R * 0.35, y = -R * 0.62;
    c.lineCap = 'round';
    c.strokeStyle = pal.wood.base;
    c.lineWidth = Math.max(2, R * 0.09);
    c.beginPath(); c.moveTo(x - R * 0.4, y); c.lineTo(x + R * 0.9, y); c.stroke();
    c.fillStyle = flag.base;
    c.beginPath();
    c.moveTo(x + R * 0.9, y);
    c.quadraticCurveTo(x + R * 0.75, y + R * 0.35, x + R * 0.85, y + R * 0.62);
    c.lineTo(x + R * 0.35, y + R * 0.5);
    c.quadraticCurveTo(x + R * 0.45, y + R * 0.2, x + R * 0.35, y);
    c.closePath(); c.fill();
    outlined(c, flag, 1.1);
  });
};

/** A two-handed maul — haft across, massive head. */
const hammer: PartPainter = (ctx, r, spec, pal) => {
  const metal = pal.metal;
  place(ctx, r, spec, (c, R) => {
    const y = R * 0.66;
    c.lineCap = 'round';
    c.strokeStyle = pal.wood.base;
    c.lineWidth = Math.max(2.2, R * 0.12);
    c.beginPath(); c.moveTo(-R * 0.6, y); c.lineTo(R * 0.68, y); c.stroke();
    const trace = (): void => {
      c.beginPath();
      c.rect(R * 0.55, y - R * 0.3, R * 0.42, R * 0.6);
    };
    trace(); c.fillStyle = metal.base; c.fill();
    volume(c, R * 0.35, metal, trace);
    trace(); outlined(c, metal, 1.3);
    c.strokeStyle = withAlpha(metal.highlight, 0.6);
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(R * 0.6, y - R * 0.22); c.lineTo(R * 0.92, y - R * 0.22); c.stroke();
  });
};

/** A held open tome — ritualists and scholars. */
const book: PartPainter = (ctx, r, spec, pal) => {
  const cover = rampFor(spec, pal, 'accent');
  place(ctx, r, spec, (c, R) => {
    const x = R * 0.58, y = R * 0.55;
    c.save();
    c.translate(x, y);
    c.rotate(0.3);
    c.fillStyle = cover.base;
    c.fillRect(-R * 0.3, -R * 0.22, R * 0.6, R * 0.44);
    c.fillStyle = '#e8e2d0';
    c.fillRect(-R * 0.25, -R * 0.17, R * 0.5, R * 0.34);
    c.strokeStyle = withAlpha(cover.outline, 0.8);
    c.lineWidth = 1;
    c.strokeRect(-R * 0.3, -R * 0.22, R * 0.6, R * 0.44);
    c.beginPath(); c.moveTo(0, -R * 0.17); c.lineTo(0, R * 0.17); c.stroke();
    c.strokeStyle = withAlpha('#8a8474', 0.7);
    for (const off of [-0.09, 0, 0.09]) {
      c.beginPath(); c.moveTo(-R * 0.2, off * R); c.lineTo(-R * 0.05, off * R); c.stroke();
      c.beginPath(); c.moveTo(R * 0.05, off * R); c.lineTo(R * 0.2, off * R); c.stroke();
    }
    c.restore();
  });
};

/** Mineral fixtures share the same cut faces as world crystals. */
const cutPrism: PartPainter = (ctx, r, spec, pal) => {
  const color = rampFor(spec, pal, 'accent').base;
  place(ctx, r, spec, (c, size) => {
    const width = size * P(spec, 'width', 0.40), height = size * P(spec, 'height', 0.90);
    drawCrystalFace(c, 0, 0, width, height, color);
    if(PB(spec,'striated',false)){
      // Repeated growth fronts are clipped by the taper of the parent crystal.
      for(let i=0;i<4;i++){
        const f=.38+i*.15,y=height*(f-1);
        c.beginPath();c.moveTo(-width*f*.91,y);c.lineTo(-width*.10,y+height*.13);
        c.lineTo(width*f*.82,y-height*.02);
        c.strokeStyle=withAlpha(i%2 ? '#eff6fa' : '#456278',.55);
        c.lineWidth=Math.max(.45,size*.027);c.stroke();
      }
    }
  });
};

/** Element flowing from the engraved seats into a living core. */
const runeCurrent: PartPainter = (ctx,r,spec,pal,t) => {
  if (t === undefined) return;
  const period = Math.max(.1,P(spec,'period',2.8));
  const seats = Math.max(1,Math.round(P(spec,'seats',4)));
  const color = spec.color ?? pal.glow;
  place(ctx,r,spec,(c,size) => {
    for (let i=0;i<seats;i++) {
      const u = (t/period+i/seats)%1;
      if (u < 0 || u > .72) continue;
      const age = u/.72;
      const a = i/seats*Math.PI*2+hash01(i,5)*.8;
      c.save(); c.rotate(a);
      c.strokeStyle = withAlpha(color,.76*Math.sin(Math.PI*age));
      c.lineWidth = Math.max(.8,size*.065);
      const reach = size*(.92-.62*age);
      c.beginPath(); c.moveTo(reach,0);
      c.quadraticCurveTo(reach+size*.07,size*.12,reach+size*.18,size*.05); c.stroke();
      c.restore();
    }
  });
};

const facetReflection: PartPainter = (ctx, r, spec, pal, t) => {
  if (t === undefined) return;
  const age = surfaceBeat(t, P(spec, 'seed', 17), 'mineral');
  if (age < 0) return;
  place(ctx, r, spec, (c, size) => {
    const h = size * P(spec, 'height', .9);
    const color = spec.color ?? pal.glow;
    mineralTrace(c, -size * .065, h * .1, size * .065, -h, Math.max(.95, size * .12), color, age);
    if (age > .5) surfaceGlint(c, 0, -h * .9, size * .20, color, (age - .5) * 2);
  });
};

const stoneCourse: PartPainter = (ctx, r, spec, pal) => {
  const color = rampFor(spec, pal, 'base').base;
  place(ctx, r, spec, (c, size) => {
    const w = size * P(spec, 'width', 1.65), h = size * P(spec, 'height', 0.94);
    drawSlabCourse(c, -w / 2, -h / 2, w, h, h * 0.27, color);
  });
};

/** An inset power gem — golem cores, caches, menhirs. */
const gem: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? pal.glow;
  place(ctx, r, spec, (c, R) => {
    const s = R * 0.3;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, s * 2.2);
    g.addColorStop(0, withAlpha(col, 0.5));
    g.addColorStop(1, withAlpha(col, 0));
    c.fillStyle = g;
    c.fillRect(-s * 2.2, -s * 2.2, s * 4.4, s * 4.4);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, -s); c.lineTo(s * 0.8, 0); c.lineTo(0, s); c.lineTo(-s * 0.8, 0);
    c.closePath(); c.fill();
    c.strokeStyle = withAlpha('#ffffff', 0.65);
    c.lineWidth = Math.max(1, s * 0.16);
    c.beginPath(); c.moveTo(-s * 0.3, -s * 0.35); c.lineTo(s * 0.15, -s * 0.1); c.stroke();
  });
};

/** Segmented armor strips across the torso — heavy plate reads at a glance. */
const armorPlates: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'metal');
  const n = Math.round(P(spec, 'n', 3));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const x = R * 0.28 - (i / Math.max(1, n - 1)) * R * 0.75;
      const w = R * (0.86 - i * 0.08);
      const trace = (): void => {
        c.beginPath();
        c.ellipse(x, 0, R * 0.14, w, 0, 0, Math.PI * 2);
      };
      trace();
      c.fillStyle = i % 2 ? ramp.base : shade(ramp.base, 0.08);
      c.fill();
      trace(); outlined(c, ramp, 1.1);
    }
    // A rivet line down the middle.
    c.fillStyle = withAlpha(ramp.highlight, 0.7);
    for (let i = 0; i < n; i++) {
      const x = R * 0.28 - (i / Math.max(1, n - 1)) * R * 0.75;
      c.beginPath(); c.arc(x, 0, R * 0.045, 0, Math.PI * 2); c.fill();
    }
  });
};

/** Pustule cluster — plague bloats, egg sacs. params: n. */
const bloatSacs: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'accent');
  const n = Math.round(P(spec, 'n', 5));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const a = hash01(i, 41) * Math.PI * 2;
      const d = Math.sqrt(hash01(i, 43)) * R * 0.62;
      const s = R * (0.14 + hash01(i, 47) * 0.16);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      c.fillStyle = i % 3 ? ramp.base : shade(ramp.base, 0.15);
      c.beginPath(); c.arc(x, y, s, 0, Math.PI * 2); c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.55);
      c.lineWidth = 1;
      c.stroke();
      c.fillStyle = withAlpha('#ffffff', 0.35);
      c.beginPath(); c.arc(x - s * 0.3, y - s * 0.3, s * 0.3, 0, Math.PI * 2); c.fill();
    }
  });
};

/** THE FILL SAC — a translucent reservoir that VISIBLY FILLS: the tell
 *  fabric's gauge-limb (engine/tells.ts binds `params.fill` to a live
 *  meter — a glut drive, banked blood, a brood clock). Empty reads as a
 *  slack membrane; the fluid grows AREA-honest (radius ∝ √fill) so half
 *  full LOOKS half full; near full the membrane strains with a taut
 *  highlight ring — "about to burst" at a glance. Static bakes (no fill)
 *  show the slack membrane. params: fill (0..1), ry (height ratio,
 *  default 0.82), fluid (color override for the contents). */
const fillSac: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const ramp = rampFor(spec, pal, 'accent');
  const fill = Math.max(0, Math.min(1, P(spec, 'fill', 0)));
  const ry = P(spec, 'ry', 0.82);
  const fluidC = PS(spec, 'fluid');
  place(ctx, r, spec, (c, R) => {
    const membrane = (): void => { c.beginPath(); c.ellipse(0, 0, R, R * ry, 0, 0, Math.PI * 2); };
    // The slack membrane — see THROUGH an empty sac.
    membrane();
    c.fillStyle = withAlpha(ramp.base, 0.16 + 0.1 * fill);
    c.fill();
    // The contents: area-honest radius, a slow deterministic slosh.
    if (fill > 0.02) {
      const fr = Math.sqrt(fill) * 0.9;
      const sx = Math.sin(t * 2.1) * R * 0.05 * (1 - fill);
      const sy = Math.cos(t * 1.7) * R * ry * 0.05 * (1 - fill);
      const fc = fluidC ? cachedRampOf(fluidC, MAT_SLIME) : ramp;
      c.save();
      membrane();
      c.clip();
      c.beginPath();
      c.ellipse(sx, sy, R * fr, R * ry * fr, 0, 0, Math.PI * 2);
      c.fillStyle = withAlpha(fc.base, 0.78);
      c.fill();
      c.beginPath();
      c.ellipse(sx, sy, R * fr, R * ry * fr, 0, 0, Math.PI * 2);
      c.strokeStyle = withAlpha(fc.shadow, 0.5);
      c.lineWidth = Math.max(1, R * 0.05);
      c.stroke();
      // The gleam rides the fluid, not the membrane.
      c.fillStyle = withAlpha('#ffffff', 0.22 + 0.1 * fill);
      c.beginPath();
      c.ellipse(sx - R * fr * 0.3, sy - R * ry * fr * 0.3, R * fr * 0.28, R * ry * fr * 0.2, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    // The membrane's own edge — strains taut as the sac nears full.
    membrane();
    c.strokeStyle = withAlpha(ramp.outline, 0.6 + 0.3 * fill);
    c.lineWidth = 1.2 + fill * 0.8;
    c.stroke();
    if (fill >= 0.85) {
      membrane();
      c.strokeStyle = withAlpha(ramp.highlight, (fill - 0.85) / 0.15 * 0.8);
      c.lineWidth = 2.4;
      c.stroke();
    }
  });
};

/** THE BELLOWS LUNG — a pleated air bladder that visibly DEFLATES: the
 *  reserve fabric's flagship gauge-limb (engine/reserves.ts binds
 *  `params.fill` to a live pool). Full, the pleats stand apart and the
 *  bladder is a taut barrel; spent, they collapse into a stack of slack
 *  folds and the vent slit at the nose GAPES — the punish window's own
 *  silhouette. Pleats are the new limb here: nothing else in the kit
 *  reads as "a thing that holds air", which is exactly why a body wearing
 *  one is legible across a room. params: fill, n (pleats), ry, vent. */
const bellowsLung: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const ramp = rampFor(spec, pal, 'accent');
  const fill = Math.max(0, Math.min(1, P(spec, 'fill', 0)));
  const n = Math.max(2, Math.round(P(spec, 'n', 5)));
  const ry = P(spec, 'ry', 0.74);
  place(ctx, r, spec, (c, R) => {
    // The body's extent along the facing collapses with the fill — an
    // empty bellows is a flat stack, a full one a barrel. Area-honest
    // enough to read instantly, and never a hitbox claim (the breathe law).
    const ex = R * (0.42 + 0.58 * fill);
    const ey = R * ry * (0.78 + 0.22 * fill);
    // A slow working breath, deepest when there is air left to move.
    const puff = 1 + Math.sin(t * 2.4) * 0.035 * fill;
    const hull = (): void => {
      c.beginPath();
      c.ellipse(0, 0, ex * puff, ey * puff, 0, 0, Math.PI * 2);
    };
    hull();
    c.fillStyle = withAlpha(ramp.base, 0.34 + 0.4 * fill);
    c.fill();
    // THE PLEATS: evenly spaced across the facing axis, bunching toward
    // the tail as the air goes. The GAP between them IS the reading.
    c.strokeStyle = withAlpha(ramp.shadow, 0.5 + 0.3 * fill);
    c.lineWidth = Math.max(1, R * 0.045);
    c.save();
    hull();
    c.clip();
    for (let i = 1; i < n; i++) {
      const f = i / n;
      // Squeezed toward -X when slack: the folds pile up at the hinge.
      const px = (-1 + 2 * Math.pow(f, 1 + (1 - fill) * 1.4)) * ex;
      c.beginPath();
      c.moveTo(px, -ey);
      c.quadraticCurveTo(px + ex * 0.08 * fill, 0, px, ey);
      c.stroke();
    }
    c.restore();
    hull();
    c.strokeStyle = withAlpha(ramp.outline, 0.75);
    c.lineWidth = 1.1 + fill * 0.7;
    c.stroke();
    // THE VENT SLIT at the nose — shut while there is breath, gaping and
    // pale once there is not. The empty state has to read at a glance,
    // because that is the state the player is playing for.
    if (P(spec, 'vent', 1) > 0) {
      const gape = 1 - fill;
      const vy = ey * (0.12 + 0.46 * gape);
      c.beginPath();
      c.ellipse(ex * 0.94, 0, Math.max(1, R * 0.06), vy, 0, 0, Math.PI * 2);
      c.fillStyle = withAlpha(gape > 0.5 ? ramp.highlight : ramp.shadow, 0.4 + 0.5 * gape);
      c.fill();
    }
  });
};

/** THE WICK TAPER — a taper that BURNS ITSELF DOWN: length, flame and
 *  glow all ∝ `fill`, with the spent stub sitting in its own ash. The
 *  reserve fabric's second gauge-limb, and the inverse read of the sac:
 *  where a filling sac says "soon", a shortening wick says "not for much
 *  longer". Distinct from `candles` (static ornament — a rack that does
 *  not burn) by the whole point: this one is a clock you can outlast.
 *  params: fill, n, h. */
const wickTaper: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const ramp = rampFor(spec, pal, 'bone');
  const fill = Math.max(0, Math.min(1, P(spec, 'fill', 0)));
  const n = Math.max(1, Math.round(P(spec, 'n', 1)));
  const h = P(spec, 'h', 0.95);
  const flameC = PS(spec, 'flame') ?? ramp.highlight;
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const spread = n === 1 ? 0 : (i / (n - 1) - 0.5);
      const cy = spread * R * 1.25;
      const cx = -Math.abs(spread) * R * 0.22;
      const w = Math.max(1.5, R * 0.16);
      // THE STUB: what is left. A burned-out wick is a nub, not nothing —
      // the body keeps its silhouette, only its clock runs out.
      const len = R * h * (0.16 + 0.84 * fill);
      c.fillStyle = ramp.base;
      c.fillRect(cx - w / 2, cy - w / 2, len, w);
      c.strokeStyle = withAlpha(ramp.outline, 0.6);
      c.lineWidth = 1;
      c.strokeRect(cx - w / 2, cy - w / 2, len, w);
      // THE ASH the taper has already spent, pooled at the hinge — the
      // reading works even on a still frame: long stub, little ash.
      const ash = (1 - fill) * R * h * 0.7;
      if (ash > 0.5) {
        c.fillStyle = withAlpha(ramp.shadow, 0.5);
        c.beginPath();
        c.ellipse(cx - w * 0.4, cy, ash * 0.32, w * 0.72, 0, 0, Math.PI * 2);
        c.fill();
      }
      // THE FLAME: shrinks and gutters as the fuel goes.
      if (fill > 0.02) {
        const fl = w * (0.7 + 1.5 * fill);
        const flick = 1 + Math.sin(t * 9 + i * 2.1) * 0.16 * fill;
        const fx = cx + len + fl * 0.4;
        c.fillStyle = withAlpha(flameC, 0.35 + 0.5 * fill);
        c.beginPath();
        c.ellipse(fx, cy, fl * 0.85 * flick, fl * 0.55, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = withAlpha('#fff6e0', 0.3 + 0.45 * fill);
        c.beginPath();
        c.ellipse(fx, cy, fl * 0.36 * flick, fl * 0.26, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
};

/** Draped chains swinging off the frame — jailers, wardens, the bound. */
const chains: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'metal');
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(1.2, R * 0.06);
    for (const side of [-1, 1]) {
      const sag = R * 0.3;
      c.beginPath();
      c.moveTo(R * 0.2, side * R * 0.55);
      c.quadraticCurveTo(-R * 0.35, side * R * 0.75 + sag * 0.4, -R * 0.9, side * R * 0.6);
      c.stroke();
      // Links.
      c.fillStyle = shade(ramp.base, 0.12);
      for (let i = 1; i <= 3; i++) {
        const t = i / 4;
        const x = R * 0.2 + (-R * 0.9 - R * 0.2) * t;
        const y = side * (R * 0.55 + Math.sin(t * Math.PI) * sag * 0.35);
        c.beginPath(); c.arc(x, y, R * 0.055, 0, Math.PI * 2); c.fill();
      }
    }
  });
};

/** RAPTOR ARMS — the mantis's folded scythe-forelimbs: two segments hinged
 *  at a raised elbow, blade tucked inward, held COCKED. Draws both sides
 *  (a mantis prays with the pair). params: len, fold (elbow lift). */
const raptorArms: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const len = P(spec, 'len', 0.9);
  const fold = P(spec, 'fold', 0.55);
  // side: 0 = both arms (the classic pair); 1 / -1 = that arm alone — the
  // asymmetric builds (a duelist's single scythe, a tell's one raised arm).
  const side = P(spec, 'side', 0);
  place(ctx, r, spec, (c, R) => {
    for (const m of [1, -1]) {
      if (side !== 0 && m !== side) continue;
      const sx = R * 0.35, sy = m * R * 0.4;                        // shoulder
      const ex = R * (0.35 + len * 0.5), ey = m * R * (0.4 + fold); // raised elbow
      const tx = R * (0.35 + len), ty = m * R * 0.18;               // tip, tucked in
      c.lineCap = 'round';
      c.strokeStyle = ramp.base;
      c.lineWidth = Math.max(1.8, R * 0.12);
      c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
      // The scythe forearm: a tapered blade folding back toward the face.
      c.fillStyle = ramp.light;
      c.beginPath();
      c.moveTo(ex, ey + m * R * 0.05);
      c.quadraticCurveTo((ex + tx) / 2, (ey + ty) / 2 + m * R * 0.12, tx, ty);
      c.lineTo(tx - R * 0.06, ty - m * R * 0.06);
      c.quadraticCurveTo((ex + tx) / 2 - R * 0.05, (ey + ty) / 2, ex - R * 0.04, ey - m * R * 0.04);
      c.closePath(); c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.7);
      c.lineWidth = 1;
      c.stroke();
    }
  });
};

/** SEGMENT RINGS — larval body bands across a soft body (maggots, grubs,
 *  worms): the anatomy IS the repetition. params: n. */
const segmentRings: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const n = Math.round(P(spec, 'n', 5));
  place(ctx, r, spec, (c, R) => {
    c.save();
    c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.clip();
    for (let i = 0; i < n; i++) {
      const x = -R * 0.8 + (i / Math.max(1, n - 1)) * R * 1.6;
      const half = Math.sqrt(Math.max(0.08, 1 - (x / R) * (x / R))) * R;
      c.strokeStyle = withAlpha(ramp.shadow, 0.5);
      c.lineWidth = Math.max(1.2, R * 0.07);
      c.beginPath();
      c.moveTo(x, -half * 0.92);
      c.quadraticCurveTo(x - R * 0.1, 0, x, half * 0.92);
      c.stroke();
      c.strokeStyle = withAlpha(ramp.highlight, 0.28);
      c.lineWidth = Math.max(1, R * 0.04);
      c.beginPath();
      c.moveTo(x + R * 0.05, -half * 0.85);
      c.quadraticCurveTo(x - R * 0.05, 0, x + R * 0.05, half * 0.85);
      c.stroke();
    }
    c.restore();
  });
};

/** OOZE LOBES — live pseudopod bulges rolling around the rim: the body
 *  never agrees on its own outline. params: n. */
const oozeLobes: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const ramp = rampFor(spec, pal, 'base');
  const n = Math.round(P(spec, 'n', 5));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * 0.25;
      const throb = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.1);
      const d = R * (0.72 + 0.16 * throb);
      const lr = R * (0.16 + 0.14 * throb);
      c.fillStyle = withAlpha(ramp.base, 0.55 + 0.2 * throb);
      c.beginPath();
      c.ellipse(Math.cos(a) * d, Math.sin(a) * d, lr, lr * 0.75, a, 0, Math.PI * 2);
      c.fill();
    }
  });
};

/** FLESH FOLDS — slack wrinkle-bands sagging across the body; meat that has
 *  settled. params: n. */
const fleshFolds: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const n = Math.round(P(spec, 'n', 4));
  place(ctx, r, spec, (c, R) => {
    c.save();
    c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.clip();
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const y = -R * 0.6 + (i / Math.max(1, n - 1)) * R * 1.2;
      const sag = R * (0.14 + hash01(i, 151) * 0.12);
      const half = Math.sqrt(Math.max(0.1, 1 - (y / R) * (y / R))) * R * 0.9;
      c.strokeStyle = withAlpha(ramp.shadow, 0.55);
      c.lineWidth = Math.max(1.4, R * 0.08);
      c.beginPath();
      c.moveTo(-half, y);
      c.quadraticCurveTo(0, y + sag, half, y);
      c.stroke();
      c.strokeStyle = withAlpha(ramp.highlight, 0.3);
      c.lineWidth = Math.max(1, R * 0.04);
      c.beginPath();
      c.moveTo(-half * 0.9, y + R * 0.05);
      c.quadraticCurveTo(0, y + sag + R * 0.05, half * 0.9, y + R * 0.05);
      c.stroke();
    }
    c.restore();
  });
};

/** EYE CLUSTER — a knot of small unblinking eyes in odd sizes (cavern
 *  horrors, flesh that watches). params: n, spread, dist. */
const eyeCluster: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? pal.glow;
  const n = Math.round(P(spec, 'n', 5));
  const spread = P(spec, 'spread', 0.3);
  const dist = P(spec, 'dist', 0.5);
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const a = (hash01(i, 157) - 0.5) * spread * Math.PI * 2;
      const d = R * dist * (0.8 + hash01(i, 163) * 0.5);
      const er = R * (0.05 + hash01(i, 167) * 0.06);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      c.fillStyle = withAlpha('#16121c', 0.9);
      c.beginPath(); c.arc(x, y, er * 1.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = col;
      c.beginPath(); c.arc(x, y, er, 0, Math.PI * 2); c.fill();
      c.fillStyle = withAlpha('#ffffff', 0.55);
      c.beginPath(); c.arc(x - er * 0.3, y - er * 0.3, er * 0.35, 0, Math.PI * 2); c.fill();
    }
  });
};

/** A quill/bramble row along the spine — barbed beasts. params: n. */
const barbs: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  const n = Math.round(P(spec, 'n', 5));
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(1.6, R * 0.09);
    for (let i = 0; i < n; i++) {
      const x = R * 0.45 - (i / (n - 1)) * R * 1.15;
      const lean = -0.5 - (i / n) * 0.5;
      const len = R * (0.34 + 0.14 * Math.sin((i + 0.5) / n * Math.PI));
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + Math.cos(lean + Math.PI / 2) * 0, -len);
      c.stroke();
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, len);
      c.stroke();
    }
  });
};

/** A coiled whip at the hip — lashers. */
const whip: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'wood');
  place(ctx, r, spec, (c, R) => {
    const x = R * 0.3, y = R * 0.68;
    c.lineCap = 'round';
    c.strokeStyle = shade(ramp.base, -0.15);
    c.lineWidth = Math.max(1.6, R * 0.08);
    c.beginPath();
    c.arc(x, y, R * 0.22, 0, Math.PI * 1.8);
    c.stroke();
    c.beginPath();
    c.moveTo(x + R * 0.2, y);
    c.quadraticCurveTo(x + R * 0.6, y + R * 0.1, x + R * 0.85, y - R * 0.18);
    c.stroke();
    c.fillStyle = shade(ramp.base, 0.15);
    c.beginPath(); c.arc(x + R * 0.85, y - R * 0.18, R * 0.05, 0, Math.PI * 2); c.fill();
  });
};

/** A barrel from above: staves, two iron bands, a lid boss. */
const keg: PartPainter = (ctx, r, spec, pal) => {
  const wood = rampFor(spec, pal, 'wood');
  place(ctx, r, spec, (c, R) => {
    const trace = (): void => { c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); };
    trace(); c.fillStyle = wood.base; c.fill();
    volume(c, R, wood, trace);
    // Staves radiating from the bung.
    c.save(); trace(); c.clip();
    c.strokeStyle = withAlpha(wood.shadow, 0.55);
    c.lineWidth = Math.max(1, R * 0.05);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.beginPath(); c.moveTo(Math.cos(a) * R * 0.25, Math.sin(a) * R * 0.25);
      c.lineTo(Math.cos(a) * R, Math.sin(a) * R); c.stroke();
    }
    c.restore();
    // Iron bands.
    c.strokeStyle = pal.metal.shadow;
    c.lineWidth = Math.max(1.5, R * 0.09);
    c.beginPath(); c.arc(0, 0, R * 0.72, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(0, 0, R * 0.38, 0, Math.PI * 2); c.stroke();
    trace(); outlined(c, wood, 1.5);
  });
};

/** A crate from above: boarded square + cross braces. */
const crateBox: PartPainter = (ctx, r, spec, pal) => {
  const wood = rampFor(spec, pal, 'wood');
  place(ctx, r, spec, (c, R) => {
    const s = R * 0.88;
    const trace = (): void => { c.beginPath(); c.rect(-s, -s, s * 2, s * 2); };
    trace(); c.fillStyle = wood.base; c.fill();
    volume(c, s, wood, trace);
    c.strokeStyle = withAlpha(wood.shadow, 0.6);
    c.lineWidth = Math.max(1, R * 0.05);
    for (const off of [-0.33, 0.33]) {
      c.beginPath(); c.moveTo(-s, off * s * 2); c.lineTo(s, off * s * 2); c.stroke();
    }
    c.strokeStyle = shade(wood.base, 0.14);
    c.lineWidth = Math.max(1.4, R * 0.08);
    c.beginPath(); c.moveTo(-s, -s); c.lineTo(s, s); c.moveTo(-s, s); c.lineTo(s, -s); c.stroke();
    trace(); outlined(c, wood, 1.5);
  });
};

// ======================================================= THE ANIMAL KINGDOM

/** Branching antlers swept back off the brow (stags, forest spirits). */
const antlers: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    for (const side of [-1, 1]) {
      const baseA = side * 0.75;
      c.strokeStyle = ramp.base;
      c.lineWidth = Math.max(1.8, R * 0.11);
      // The main beam: brow → back-and-out.
      const bx = Math.cos(baseA) * R * 0.6, by = Math.sin(baseA) * R * 0.6;
      const mx = -R * 0.3, my = side * R * 1.15;
      const tx = -R * 1.1, ty = side * R * 1.35;
      c.beginPath();
      c.moveTo(bx, by);
      c.quadraticCurveTo(mx * 0.3, my * 0.85, mx, my);
      c.quadraticCurveTo((mx + tx) / 2, (my + ty) / 2 + side * R * 0.1, tx, ty);
      c.stroke();
      // Tines forking UP off the beam.
      c.lineWidth = Math.max(1.2, R * 0.07);
      for (const f of [0.35, 0.65, 0.9]) {
        const px = bx + (tx - bx) * f, py = by + (ty - by) * f;
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(px + R * 0.32, py + side * R * 0.18);
        c.stroke();
      }
    }
  });
};

/** Curled ram horns spiraling at the temples. */
const ramHorns: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  place(ctx, r, spec, (c, R) => {
    for (const side of [-1, 1]) {
      const cx = R * 0.15, cy = side * R * 0.85;
      c.strokeStyle = ramp.base;
      c.lineWidth = Math.max(2.2, R * 0.16);
      c.lineCap = 'round';
      c.beginPath();
      c.arc(cx, cy, R * 0.34, side > 0 ? -1.2 : 1.2 - Math.PI, side > 0 ? Math.PI * 0.9 : Math.PI * 0.9 - Math.PI);
      c.stroke();
      c.strokeStyle = withAlpha(ramp.shadow, 0.6);
      c.lineWidth = Math.max(1, R * 0.05);
      c.beginPath();
      c.arc(cx, cy, R * 0.26, side > 0 ? -1.0 : 1.0 - Math.PI, side > 0 ? Math.PI * 0.8 : Math.PI * 0.8 - Math.PI);
      c.stroke();
    }
  });
};

/** A hooked raptor beak — birds of prey, not snouts. */
const beak: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  place(ctx, r, spec, (c, R) => {
    c.fillStyle = shade(ramp.base, 0.08);
    c.beginPath();
    c.moveTo(R * 0.45, -R * 0.16);
    c.quadraticCurveTo(R * 0.95, -R * 0.1, R * 1.02, R * 0.05);
    c.quadraticCurveTo(R * 0.9, R * 0.03, R * 0.82, R * 0.14);
    c.quadraticCurveTo(R * 0.6, R * 0.16, R * 0.45, R * 0.16);
    c.closePath();
    c.fill();
    outlined(c, ramp, 1.1);
    c.strokeStyle = withAlpha(ramp.shadow, 0.7);
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(R * 0.5, 0);
    c.lineTo(R * 0.92, R * 0.02);
    c.stroke();
  });
};

/** FEATHERED wings: layered plume rows (vs the demons' membrane). */
const featherWings: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    for (const side of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        const len = R * (1.7 - row * 0.35);
        const tone = row === 0 ? ramp.shadow : row === 1 ? ramp.base : shade(ramp.base, 0.16);
        c.fillStyle = withAlpha(tone, 0.95);
        const feathers = 5 - row;
        for (let i = 0; i < feathers; i++) {
          const a = Math.PI + side * (0.25 + (i / feathers) * 0.85);
          const fx = Math.cos(a) * len, fy = Math.sin(a) * len;
          const px = Math.cos(a + Math.PI / 2) * R * 0.1;
          const py = Math.sin(a + Math.PI / 2) * R * 0.1;
          c.beginPath();
          c.moveTo(-R * 0.15 - px, side * R * 0.3 - py);
          c.quadraticCurveTo(fx * 0.55, fy * 0.55 - R * 0.08, fx, fy);
          c.quadraticCurveTo(fx * 0.55 + px * 2, fy * 0.55 + py * 2, -R * 0.15 + px, side * R * 0.3 + py);
          c.closePath();
          c.fill();
        }
      }
    }
  });
};

/** A sail crest running down the spine (lizards, drakes). params: n. */
const crest: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'accent');
  const n = Math.round(P(spec, 'n', 5));
  place(ctx, r, spec, (c, R) => {
    c.fillStyle = withAlpha(ramp.base, 0.92);
    for (let i = 0; i < n; i++) {
      const x = R * 0.5 - (i / (n - 1)) * R * 1.3;
      const h = R * (0.26 + 0.16 * Math.sin((i + 0.5) / n * Math.PI));
      c.beginPath();
      c.moveTo(x + R * 0.1, 0);
      c.lineTo(x, -h);
      c.lineTo(x - R * 0.12, 0);
      c.closePath();
      c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.6);
      c.lineWidth = 1;
      c.stroke();
    }
  });
};

/** A neck frill fanned behind the head. */
const frill: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'accent');
  place(ctx, r, spec, (c, R) => {
    const cx = R * 0.3;
    c.fillStyle = withAlpha(ramp.base, 0.9);
    c.beginPath();
    c.arc(cx, 0, R * 0.62, Math.PI * 0.62, Math.PI * 1.38);
    c.closePath();
    c.fill();
    outlined(c, ramp, 1.2);
    c.strokeStyle = withAlpha(ramp.shadow, 0.6);
    c.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.66 + (i / 4) * 0.68);
      c.beginPath();
      c.moveTo(cx, 0);
      c.lineTo(cx + Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.6);
      c.stroke();
    }
  });
};

/** Gill slits raked along the flanks (the deep's children). */
const gills: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = withAlpha(ramp.shadow, 0.85);
    c.lineWidth = Math.max(1.2, R * 0.07);
    c.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = R * 0.25 - i * R * 0.2;
        c.beginPath();
        c.moveTo(x, side * R * 0.5);
        c.quadraticCurveTo(x - R * 0.06, side * R * 0.72, x - R * 0.16, side * R * 0.88);
        c.stroke();
      }
    }
  });
};

/** A trunk/proboscis curling ahead (mammoths at scale 1, mosquitos thin). */
const trunkNose: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const w = P(spec, 'w', 0.16);
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(2, R * w);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(R * 0.5, 0);
    c.quadraticCurveTo(R * 1.05, R * 0.1, R * 1.15, R * 0.42);
    c.stroke();
    c.strokeStyle = withAlpha(ramp.shadow, 0.5);
    c.lineWidth = Math.max(1, R * w * 0.4);
    c.beginPath();
    c.moveTo(R * 0.6, R * 0.02);
    c.quadraticCurveTo(R * 1.0, R * 0.12, R * 1.1, R * 0.38);
    c.stroke();
  });
};

/** Armored back scutes in offset rows (crocodilians). */
const scutes: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    c.fillStyle = shade(ramp.base, -0.12);
    for (let row = -1; row <= 1; row++) {
      for (let i = 0; i < 4; i++) {
        const x = R * 0.45 - i * R * 0.32 + (row === 0 ? R * 0.14 : 0);
        const y = row * R * 0.3;
        c.beginPath();
        c.ellipse(x, y, R * 0.13, R * 0.1, 0, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = withAlpha(ramp.outline, 0.5);
        c.lineWidth = 1;
        c.stroke();
      }
    }
    // Center keel highlights.
    c.fillStyle = withAlpha(ramp.highlight, 0.5);
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(R * 0.59 - i * R * 0.32, 0, R * 0.035, 0, Math.PI * 2);
      c.fill();
    }
  });
};

/** A forked FISH TAIL sweeping behind (the mer, the deep). */
const tailFin: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    c.fillStyle = withAlpha(ramp.base, 0.92);
    c.beginPath();
    c.moveTo(-R * 0.6, 0);
    c.quadraticCurveTo(-R * 1.1, -R * 0.1, -R * 1.5, -R * 0.55);
    c.quadraticCurveTo(-R * 1.18, -R * 0.08, -R * 1.28, 0);
    c.quadraticCurveTo(-R * 1.18, R * 0.08, -R * 1.5, R * 0.55);
    c.quadraticCurveTo(-R * 1.1, R * 0.1, -R * 0.6, 0);
    c.closePath();
    c.fill();
    outlined(c, ramp, 1.2);
    c.strokeStyle = withAlpha(ramp.shadow, 0.55);
    c.lineWidth = 1;
    for (const f of [-0.35, 0, 0.35]) {
      c.beginPath();
      c.moveTo(-R * 0.7, f * R * 0.15);
      c.lineTo(-R * 1.35, f * R * 1.2);
      c.stroke();
    }
  });
};

/** Stalked eyes periscoping forward (crabs, snails). */
const eyestalks: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const col = spec.color ?? pal.glow;
  place(ctx, r, spec, (c, R) => {
    for (const side of [-1, 1]) {
      c.strokeStyle = shade(ramp.base, -0.08);
      c.lineWidth = Math.max(1.6, R * 0.09);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(R * 0.35, side * R * 0.22);
      c.quadraticCurveTo(R * 0.65, side * R * 0.3, R * 0.8, side * R * 0.42);
      c.stroke();
      c.fillStyle = col;
      c.beginPath();
      c.arc(R * 0.8, side * R * 0.42, R * 0.09, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(R * 0.78, side * R * 0.4, R * 0.035, 0, Math.PI * 2);
      c.fill();
    }
  });
};

/** A ruffed mane ringing the head (lions, alphas). */
const mane: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'accent');
  place(ctx, r, spec, (c, R) => {
    const cx = R * 0.32;
    c.fillStyle = withAlpha(ramp.base, 0.9);
    c.beginPath();
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const rr = R * (0.52 + 0.1 * (i % 2));
      const x = cx + Math.cos(a) * rr, y = Math.sin(a) * rr;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
    c.fill();
    c.strokeStyle = withAlpha(ramp.shadow, 0.6);
    c.lineWidth = 1.2;
    c.stroke();
  });
};

/** A clutch egg / brood bulb carried behind. */
const egg: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  place(ctx, r, spec, (c, R) => {
    const trace = (): void => { c.beginPath(); c.ellipse(0, 0, R * 0.42, R * 0.55, 0, 0, Math.PI * 2); };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, R * 0.5, ramp, trace);
    trace(); outlined(c, ramp, 1.2);
    c.fillStyle = withAlpha(ramp.shadow, 0.4);
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc((hash01(i, 3) - 0.5) * R * 0.5, (hash01(i, 7) - 0.5) * R * 0.7, R * 0.05, 0, Math.PI * 2);
      c.fill();
    }
  });
};

/** A silk cocoon wrap — banded, slightly translucent. */
const cocoon: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  place(ctx, r, spec, (c, R) => {
    const trace = (): void => { c.beginPath(); c.ellipse(0, 0, R * 0.9, R * 0.62, 0, 0, Math.PI * 2); };
    trace(); c.fillStyle = withAlpha(ramp.base, 0.92); c.fill();
    volume(c, R * 0.75, ramp, trace);
    c.strokeStyle = withAlpha(ramp.shadow, 0.5);
    c.lineWidth = Math.max(1, R * 0.06);
    for (const f of [-0.5, -0.15, 0.2, 0.55]) {
      c.beginPath();
      c.ellipse(f * R * 0.8, 0, R * 0.16, R * 0.6, 0.25, -Math.PI / 2, Math.PI / 2);
      c.stroke();
    }
    trace(); outlined(c, ramp, 1.2);
  });
};

/** A carved war-mask over the face — elites and the masked orders. */
const mask: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  place(ctx, r, spec, (c, R) => {
    const cx = R * 0.42;
    const trace = (): void => { c.beginPath(); c.ellipse(cx, 0, R * 0.32, R * 0.4, 0, 0, Math.PI * 2); };
    trace(); c.fillStyle = ramp.base; c.fill();
    trace(); outlined(c, ramp, 1.2);
    // Eye slits + a carved line.
    c.fillStyle = pal.dark;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.ellipse(cx + R * 0.1, side * R * 0.15, R * 0.09, R * 0.05, side * 0.4, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = withAlpha(ramp.shadow, 0.7);
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(cx - R * 0.05, -R * 0.32);
    c.lineTo(cx - R * 0.05, R * 0.32);
    c.stroke();
  });
};

/** A back quiver of fletched arrows (archers). */
const quiver: PartPainter = (ctx, r, spec, pal) => {
  const wood = pal.wood;
  place(ctx, r, spec, (c, R) => {
    c.save();
    c.translate(-R * 0.45, -R * 0.35);
    c.rotate(-0.5);
    c.fillStyle = wood.base;
    c.fillRect(-R * 0.12, -R * 0.3, R * 0.24, R * 0.6);
    c.strokeStyle = withAlpha(wood.outline, 0.8);
    c.lineWidth = 1;
    c.strokeRect(-R * 0.12, -R * 0.3, R * 0.24, R * 0.6);
    // Fletching tips poking out.
    c.fillStyle = pal.accent.base;
    for (const off of [-0.06, 0.02, 0.1]) {
      c.beginPath();
      c.moveTo(off * R, -R * 0.3);
      c.lineTo(off * R - R * 0.04, -R * 0.44);
      c.lineTo(off * R + R * 0.04, -R * 0.44);
      c.closePath();
      c.fill();
    }
    c.restore();
  });
};

/** A clean flowing cape (heroes, commanders — the tatters' tidy cousin). */
const cape: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'accent');
  place(ctx, r, spec, (c, R) => {
    c.fillStyle = withAlpha(ramp.base, 0.94);
    c.beginPath();
    c.moveTo(-R * 0.1, -R * 0.62);
    c.quadraticCurveTo(-R * 0.9, -R * 0.5, -R * 1.15, 0);
    c.quadraticCurveTo(-R * 0.9, R * 0.5, -R * 0.1, R * 0.62);
    c.quadraticCurveTo(-R * 0.45, 0, -R * 0.1, -R * 0.62);
    c.closePath();
    c.fill();
    outlined(c, ramp, 1.3);
    c.strokeStyle = withAlpha(ramp.shadow, 0.55);
    c.lineWidth = 1;
    for (const f of [-0.3, 0, 0.3]) {
      c.beginPath();
      c.moveTo(-R * 0.25, f * R * 0.5);
      c.quadraticCurveTo(-R * 0.7, f * R * 0.65, -R * 1.05, f * R * 0.35);
      c.stroke();
    }
  });
};

/** A knobbed TAIL CLUB (ankylosaurs, bruisers). */
const tailClub: PartPainter = (ctx, r, spec, pal) => {
  const body = rampFor(spec, pal, 'base');
  const bone = pal.bone;
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = body.base;
    c.lineWidth = Math.max(2.4, R * 0.16);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-R * 0.7, 0);
    c.quadraticCurveTo(-R * 1.15, R * 0.08, -R * 1.45, -R * 0.05);
    c.stroke();
    const trace = (): void => { c.beginPath(); c.arc(-R * 1.55, -R * 0.08, R * 0.26, 0, Math.PI * 2); };
    trace(); c.fillStyle = bone.base; c.fill();
    volume(c, R * 0.26, bone, trace);
    trace(); outlined(c, bone, 1.1);
    c.fillStyle = shade(bone.base, 0.15);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.5;
      c.beginPath();
      c.arc(-R * 1.55 + Math.cos(a) * R * 0.27, -R * 0.08 + Math.sin(a) * R * 0.27, R * 0.06, 0, Math.PI * 2);
      c.fill();
    }
  });
};

// ==================================================== ANGELIC / DEMONIC

/** A radiant SUNBURST behind the body — divine presence in spokes. */
const sunburst: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? pal.glow;
  const n = Math.round(P(spec, 'n', 8));
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / n;
      const inner = R * 0.75, outer = R * (i % 2 ? 1.15 : 1.4);
      c.strokeStyle = withAlpha(col, i % 2 ? 0.35 : 0.55);
      c.lineWidth = Math.max(1.4, R * (i % 2 ? 0.05 : 0.08));
      c.beginPath();
      c.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      c.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      c.stroke();
    }
    const g = c.createRadialGradient(0, 0, R * 0.6, 0, 0, R * 1.4);
    g.addColorStop(0, withAlpha(col, 0.14));
    g.addColorStop(1, withAlpha(col, 0));
    c.fillStyle = g;
    c.fillRect(-R * 1.5, -R * 1.5, R * 3, R * 3);
  });
};

/** A laurel wreath ringing the brow — leaf pairs along a circlet. */
const laurel: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'accent');
  place(ctx, r, spec, (c, R) => {
    const cr = R * 0.5;
    c.strokeStyle = withAlpha(ramp.shadow, 0.75);
    c.lineWidth = Math.max(1, R * 0.05);
    c.beginPath();
    c.arc(0, 0, cr, 0.5, Math.PI * 2 - 0.5);
    c.stroke();
    c.fillStyle = ramp.base;
    for (let i = 0; i < 8; i++) {
      const a = 0.7 + (i / 7) * (Math.PI * 2 - 1.4);
      for (const side of [-1, 1]) {
        const la = a + side * 0.12;
        c.beginPath();
        c.ellipse(Math.cos(la) * cr, Math.sin(la) * cr, R * 0.1, R * 0.045, la + side * 0.7, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
};

/** A chained censer swinging at the hip, coal aglow (the holy orders). */
const censer: PartPainter = (ctx, r, spec, pal) => {
  const metal = pal.metal;
  const col = spec.color ?? '#ffd898';
  place(ctx, r, spec, (c, R) => {
    const x = R * 0.42, y = R * 0.72;
    c.strokeStyle = metal.shadow;
    c.lineWidth = Math.max(1, R * 0.05);
    c.beginPath();
    c.moveTo(R * 0.1, R * 0.45);
    c.quadraticCurveTo(x - R * 0.1, y - R * 0.2, x, y);
    c.stroke();
    const g = c.createRadialGradient(x, y, 0, x, y, R * 0.34);
    g.addColorStop(0, withAlpha(col, 0.5));
    g.addColorStop(1, withAlpha(col, 0));
    c.fillStyle = g;
    c.fillRect(x - R * 0.34, y - R * 0.34, R * 0.68, R * 0.68);
    c.fillStyle = metal.base;
    c.beginPath();
    c.arc(x, y, R * 0.12, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = withAlpha(metal.outline, 0.8);
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, R * 0.05, 0, Math.PI * 2);
    c.fill();
  });
};

/** The devil's tail: a whipping curve ending in a SPADE tip. */
const tailSpade: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(1.8, R * 0.1);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-R * 0.7, 0);
    c.quadraticCurveTo(-R * 1.25, R * 0.3, -R * 1.45, -R * 0.15);
    c.stroke();
    // The spade.
    c.fillStyle = shade(ramp.base, -0.08);
    c.beginPath();
    c.moveTo(-R * 1.45, -R * 0.32);
    c.quadraticCurveTo(-R * 1.28, -R * 0.18, -R * 1.32, -R * 0.02);
    c.quadraticCurveTo(-R * 1.5, -R * 0.1, -R * 1.62, -R * 0.02);
    c.quadraticCurveTo(-R * 1.62, -R * 0.2, -R * 1.45, -R * 0.32);
    c.closePath();
    c.fill();
    outlined(c, ramp, 1);
  });
};

/** A CROWN OF HORNS — a ring of curved points around the brow. */
const crownOfHorns: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  const n = Math.round(P(spec, 'n', 6));
  place(ctx, r, spec, (c, R) => {
    const cr = R * 0.48;
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / n;
      c.strokeStyle = i % 2 ? ramp.base : shade(ramp.base, -0.15);
      c.lineWidth = Math.max(1.6, R * 0.09);
      c.beginPath();
      c.moveTo(Math.cos(a) * cr, Math.sin(a) * cr);
      c.quadraticCurveTo(
        Math.cos(a + 0.18) * cr * 1.5, Math.sin(a + 0.18) * cr * 1.5,
        Math.cos(a + 0.42) * cr * 1.75, Math.sin(a + 0.42) * cr * 1.75);
      c.stroke();
    }
  });
};

/** A BRAND seared into the body — a glowing sigil (mark of pact or seal). */
const brand: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? pal.glow;
  place(ctx, r, spec, (c, R) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.5);
    g.addColorStop(0, withAlpha(col, 0.3));
    g.addColorStop(1, withAlpha(col, 0));
    c.fillStyle = g;
    c.fillRect(-R * 0.5, -R * 0.5, R, R);
    c.strokeStyle = withAlpha(col, 0.9);
    c.lineWidth = Math.max(1.2, R * 0.06);
    const s = R * 0.3;
    // An angular rune: triangle + bisecting stroke + a crossbar.
    c.beginPath();
    c.moveTo(0, -s); c.lineTo(s * 0.85, s * 0.6); c.lineTo(-s * 0.85, s * 0.6);
    c.closePath();
    c.stroke();
    c.beginPath();
    c.moveTo(0, -s); c.lineTo(0, s * 0.95);
    c.moveTo(-s * 0.45, s * 0.1); c.lineTo(s * 0.45, s * 0.1);
    c.stroke();
  });
};

// ============================================== ANIMAL KINGDOM, CONTINUED

/** Pelt STRIPES raked across the back (tigers, zebra-kin). params: n. */
const stripes: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'dark');
  const n = Math.round(P(spec, 'n', 5));
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = withAlpha(ramp.base, 0.65);
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = R * 0.55 - (i / (n - 1)) * R * 1.2;
      const half = R * (0.5 + 0.28 * Math.sin((i + 0.5) / n * Math.PI));
      c.lineWidth = Math.max(1.6, R * (0.1 - 0.008 * i));
      c.beginPath();
      c.moveTo(x + R * 0.08, -half);
      c.quadraticCurveTo(x - R * 0.1, 0, x + R * 0.08, half);
      c.stroke();
    }
  });
};

/** Pelt SPOTS scattered over the back (leopards, fawns). params: n. */
const spots: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'dark');
  const n = Math.round(P(spec, 'n', 9));
  place(ctx, r, spec, (c, R) => {
    c.fillStyle = withAlpha(ramp.base, 0.55);
    for (let i = 0; i < n; i++) {
      const a = hash01(i, 53) * Math.PI * 2;
      const d = Math.sqrt(hash01(i, 59)) * R * 0.72;
      const s = R * (0.06 + hash01(i, 61) * 0.06);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      // Rosette: a broken ring of 3 dabs.
      for (let k = 0; k < 3; k++) {
        const ka = hash01(i * 7 + k, 67) * Math.PI * 2;
        c.beginPath();
        c.arc(x + Math.cos(ka) * s, y + Math.sin(ka) * s, s * 0.75, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
};

/** A nose HORN rising off the snout (rhino-kin). */
const rhinoHorn: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  place(ctx, r, spec, (c, R) => {
    c.fillStyle = ramp.base;
    c.beginPath();
    c.moveTo(R * 0.62, -R * 0.13);
    c.quadraticCurveTo(R * 1.15, -R * 0.05, R * 1.22, 0);
    c.quadraticCurveTo(R * 1.15, R * 0.05, R * 0.62, R * 0.13);
    c.closePath();
    c.fill();
    outlined(c, ramp, 1.1);
    c.fillStyle = shade(ramp.base, 0.2);
    c.beginPath();
    c.arc(R * 0.72, -R * 0.04, R * 0.05, 0, Math.PI * 2);
    c.fill();
  });
};

/** Tufted lynx ears — the adorn ears with feathered tips. */
const tuftEars: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    for (const side of [-1, 1]) {
      const ang = side * 1.75;
      const bx = Math.cos(ang) * R * 0.8, by = Math.sin(ang) * R * 0.8;
      const tx = Math.cos(ang) * R * 1.45, ty = Math.sin(ang) * R * 1.45;
      const px = Math.cos(ang + Math.PI / 2) * R * 0.24, py = Math.sin(ang + Math.PI / 2) * R * 0.24;
      c.fillStyle = ramp.base;
      c.beginPath();
      c.moveTo(bx - px, by - py); c.lineTo(tx, ty); c.lineTo(bx + px, by + py);
      c.closePath(); c.fill();
      outlined(c, ramp, 1);
      // The tuft: two fine hairs off the tip.
      c.strokeStyle = withAlpha(pal.dark, 0.8);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(tx, ty);
      c.lineTo(tx + Math.cos(ang) * R * 0.22, ty + Math.sin(ang) * R * 0.22);
      c.moveTo(tx, ty);
      c.lineTo(tx + Math.cos(ang + 0.35) * R * 0.16, ty + Math.sin(ang + 0.35) * R * 0.16);
      c.stroke();
    }
  });
};

/** Whiskers fanning off the muzzle. */
const whiskers: PartPainter = (ctx, r, spec, pal) => {
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = withAlpha('#e8e4d8', 0.5);
    c.lineWidth = 1;
    for (const side of [-1, 1]) {
      for (const lift of [-0.16, 0, 0.16]) {
        c.beginPath();
        c.moveTo(R * 0.62, side * R * 0.1);
        c.quadraticCurveTo(R * 0.95, side * R * (0.32 + lift), R * 1.2, side * R * (0.5 + lift * 2));
        c.stroke();
      }
    }
  });
};

/** A spiral shell carried on the back (snails, shelled things). */
const shellSpiral: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  place(ctx, r, spec, (c, R) => {
    const cx = -R * 0.25;
    const trace = (): void => { c.beginPath(); c.arc(cx, 0, R * 0.72, 0, Math.PI * 2); };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, R * 0.72, ramp, trace);
    // The spiral: a shrinking arc walk.
    c.strokeStyle = withAlpha(ramp.shadow, 0.7);
    c.lineWidth = Math.max(1.2, R * 0.06);
    c.beginPath();
    let ang = 0, rad = R * 0.68;
    c.moveTo(cx + rad, 0);
    while (rad > R * 0.08) {
      ang += 0.5;
      rad *= 0.92;
      c.lineTo(cx + Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    c.stroke();
    trace(); outlined(c, ramp, 1.4);
  });
};

/** A back hump (camels, brutes bred for the wastes). */
const hump: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    const trace = (): void => { c.beginPath(); c.ellipse(-R * 0.2, 0, R * 0.42, R * 0.34, 0, 0, Math.PI * 2); };
    trace(); c.fillStyle = shade(ramp.base, 0.06); c.fill();
    volume(c, R * 0.4, ramp, trace);
    trace(); outlined(c, ramp, 1.2);
  });
};

// ================================================================ WINTER

/** ICICLES rimed along the brow/back — hanging frost fangs. params: n. */
const icicles: PartPainter = (ctx, r, spec, _pal) => {
  const n = Math.round(P(spec, 'n', 5));
  const fillCol = withAlpha('#cfe8f6', 0.9);
  const strokeCol = withAlpha('#ffffff', 0.5);
  place(ctx, r, spec, (c, R) => {
    c.fillStyle = fillCol;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 0.5 + (i / (n - 1) - 0.5) * 1.8; // draped over the rear arc
      const ca = Math.cos(a), sa = Math.sin(a);
      const bx = ca * R * 0.88, by = sa * R * 0.88;
      const len = R * (0.22 + hash01(i, 41) * 0.22);
      const tx = bx + ca * len, ty = by + sa * len;
      const px = -sa * R * 0.07, py = ca * R * 0.07;
      c.moveTo(bx - px, by - py); c.lineTo(tx, ty); c.lineTo(bx + px, by + py);
      c.closePath();
    }
    c.fill();
    c.strokeStyle = strokeCol;
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 0.5 + (i / (n - 1) - 0.5) * 1.8;
      const ca = Math.cos(a), sa = Math.sin(a);
      const bx = ca * R * 0.88, by = sa * R * 0.88;
      const len = R * (0.22 + hash01(i, 41) * 0.22);
      c.moveTo(bx, by); c.lineTo(bx + ca * len, by + sa * len);
    }
    c.stroke();
  });
};

/** A thick FUR RUFF collaring the shoulders (winter beasts). */
/** Domestic coats stay compact against the ground. The court's feral bodies retain
 *  their separate spread-wing, ruff and tusk silhouettes when a stray turns. */
const fenLamp: PartPainter = (ctx,r,spec,_pal,t) => {
  const form=PS(spec,'form')??'frost';
  if(form in FEN_LIGHTS)place(ctx,r,spec,(c,size)=>drawFenBody(c,size,form as FenForm,t??0));
};
const fenWick: PartPainter = (ctx,r,spec,_pal,t) => {
  const form=PS(spec,'form')??'frost';
  if(form in FEN_LIGHTS)place(ctx,r,spec,(c,size)=>drawFenWick(c,size,form as FenForm,t??0));
};
const griefStone: PartPainter = (ctx,r,spec) => place(ctx,r,spec,(c,size)=>drawGriefStone(c,size));

const territoryProp: PartPainter = (ctx,r,spec,_pal,t) => {
  place(ctx,r,spec,(c,size)=>paintClaimProp(c,size,PS(spec,'form') ?? 'votive',t ?? 0));
};

const pastureCoat: PartPainter = (ctx,r,spec,pal) => {
  const coat=rampFor(spec,pal,'base');
  place(ctx,r,spec,(c,R)=>{
    c.scale(R,R);c.lineJoin='round';c.lineCap='round';
    const oval=(x:number,y:number,rx:number,ry:number,rot:number,fill:string,edge?:string)=>{
      c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.fillStyle=fill;c.fill();
      if(edge){c.strokeStyle=edge;c.lineWidth=.07;c.stroke();}
    };
    const curve=(x:number,y:number,cx:number,cy:number,ex:number,ey:number,color:string,width:number)=>{
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(cx,cy,ex,ey);c.strokeStyle=color;c.lineWidth=width;c.stroke();
    };
    const variant=spec.params?.animal;
    if(variant==='feather'){
      for(let i=-1;i<=1;i++)oval(-.73,i*.16,.52,.13,-i*.33,coat.shadow,coat.outline);
      oval(-.08,0,.94,.69,0,coat.base,coat.outline);
      for(const side of [-1,1]){
        oval(-.23,side*.38,.59,.20,side*.18,coat.light);
        curve(-.69,side*.34,-.31,side*.60,.18,side*.43,coat.shadow,.065);
      }
      oval(.58,0,.44,.46,0,coat.light,coat.shadow);
      c.fillStyle='#dbad69';c.beginPath();c.moveTo(.88,-.16);c.lineTo(1.34,.02);c.lineTo(.9,.13);c.fill();
      for(let i=0;i<3;i++)oval(.47+i*.16,-.04,.14,.12+i*.022,0,'#a74733');
      oval(.83,-.22,.075,.075,0,'#342a25');
    }else if(variant==='yoke'){
      for(const side of [-1,1]){
        oval(-.52,side*.57,.22,.12,0,coat.shadow);oval(.48,side*.58,.20,.12,0,coat.shadow);
        curve(.64,side*.26,.65,side*.95,1.10,side*.94,'#695b45',.16);
        curve(.67,side*.35,.68,side*.91,1.08,side*.93,'#dfc998',.10);
      }
      oval(-.19,0,1.02,.67,0,coat.base,coat.outline);oval(.16,0,.61,.71,0,coat.light);
      oval(.72,.01,.48,.43,0,coat.base,coat.shadow);oval(1.02,.01,.25,.32,0,coat.shadow);
      for(const side of [-1,1]){
        oval(.57,side*.47,.25,.115,side*.32,coat.outline);
        oval(.81,side*.25,.062,.067,0,'#30271f');
      }
      curve(-1.05,.1,-1.38,.18,-1.30,.48,coat.shadow,.09);oval(-1.3,.51,.1,.14,-.34,coat.outline);
      curve(.09,-.73,-.04,0,.14,.75,'#594035',.20);curve(.09,-.73,-.04,0,.14,.75,'#b78d5c',.13);
    }else{
      oval(-.2,0,.95,.71,0,coat.shadow,coat.outline);
      // Overlap the curls, so the outer edge reads as fleece at actual gameplay scale.
      for(let i=0;i<11;i++){
        const a=i*2*Math.PI/11;oval(-.22+.67*Math.cos(a),.47*Math.sin(a),.32,.28,a*.16,coat.base);
      }
      oval(-.18,-.05,.66,.47,0,coat.light);
      for(let i=0;i<4;i++){const x=-.68+i*.29;curve(x,-.05+(i%2)*.14,x+.04,-.2,x+.18,-.11,coat.base,.075);}
      oval(.60,-.35,.32,.12,-.43,'#ada18a');oval(.61,.34,.32,.12,.45,'#a29780');
      oval(.72,0,.39,.31,0,'#827765','#635d52');oval(.95,.01,.21,.22,0,'#665f54');
      oval(.77,-.19,.055,.06,0,'#302d27');oval(.76,.19,.055,.06,0,'#302d27');
      if(spec.params?.changed){
        // The court's ewe still has its fleece. A split in the coat and two
        // weathered horn curls make the changed shape readable from either side.
        for(const side of [-1,1]){
          curve(-.79,side*.45,-.38,side*.67,-.12,side*.35,'#81786c',.17);
          curve(.53,side*.21,.40,side*.88,.82,side*.90,'#655345',.25);
          curve(.82,side*.90,1.24,side*.84,.99,side*.57,'#ab9377',.17);
          curve(.49,side*.33,.49,side*.67,.71,side*.77,'#d5bea1',.095);
          oval(.78,side*.19,.077,.065,0,'#cc9d66');
        }
      }
    }
  });
};

const strayTack: PartPainter = (ctx,r,spec) => {
  place(ctx,r,spec,(c,R)=>{
    c.scale(R,R);c.lineCap='round';c.lineJoin='round';
    c.strokeStyle='#6e5239';c.lineWidth=.115;c.beginPath();c.moveTo(.48,-.29);c.quadraticCurveTo(.27,.08,.43,.39);c.stroke();
    c.fillStyle=spec.params?.home?'#99ae72':'#cbab68';
    c.strokeStyle='#65533e';c.lineWidth=.065;c.beginPath();c.moveTo(.43,.32);
    if(spec.params?.home){c.quadraticCurveTo(.77,.21,.73,.34);c.quadraticCurveTo(.58,.59,.43,.42);}
    else{c.lineTo(.56,.34);c.lineTo(.65,.58);c.quadraticCurveTo(.48,.68,.32,.59);c.lineTo(.40,.42);}
    c.closePath();c.fill();c.stroke();
  });
};

const furRuff: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r0 = R * 0.62, r1 = R * (0.92 + hash01(i, 73) * 0.2);
      c.strokeStyle = withAlpha(i % 2 ? shade(ramp.base, 0.2) : shade(ramp.base, -0.1), 0.85);
      c.lineWidth = Math.max(1.6, R * 0.11);
      c.beginPath();
      c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      c.lineTo(Math.cos(a + 0.1) * r1, Math.sin(a + 0.1) * r1);
      c.stroke();
    }
  });
};

/** LIVE: breath in facing space. Existing cold-breath looks keep their
 * slow defaults; tell rows can tune period, effortPeriod, duty and opacity.
 * `fill` changes the breathing rate, while the tell's alpha owns lifetime. */
const breathPuff: PartPainter = (ctx, r, spec, pal, t = 0) => {
  if (spec.alpha === 0) return;
  const col = spec.color ?? '#e8f4fa';
  place(ctx, r, spec, (c, R) => {
    const fill = Math.max(0, Math.min(1, P(spec, 'fill', 0)));
    const period = P(spec, 'period', 2.8);
    const PERIOD = Math.max(0.1, period + (P(spec, 'effortPeriod', period) - period) * fill);
    const duty = Math.max(0.05, Math.min(1, P(spec, 'duty', 0.55)));
    const cyc = ((t + R) % PERIOD) / PERIOD;
    if (cyc > duty) return; // between breaths
    const k = cyc / duty;
    const x = R * (0.85 + k * 0.55);
    const size = R * (0.1 + k * 0.22);
    c.globalAlpha *= (1 - k) * Math.max(0, Math.min(1, P(spec, 'opacity', 0.4)));
    c.fillStyle = col;
    if (PB(spec, 'liquid', false)) {
      // reserveVent's liquid profile: material beads taper from their outlet.
      c.beginPath(); c.moveTo(x - size * 1.8, 0);
      c.bezierCurveTo(x, -size, x + size, -size, x + size, 0);
      c.bezierCurveTo(x + size, size, x, size, x - size * 1.8, 0);
      c.fill(); return;
    }
    c.beginPath();
    c.arc(x, R * 0.06 * Math.sin(t * 2), size, 0, Math.PI * 2);
    c.arc(x - size * 0.7, -R * 0.05, size * 0.7, 0, Math.PI * 2);
    c.fill();
  });
};

// ================================================================== GEAR

/** WARPAINT stripes raked across the face/brow. params: n. */
const warpaint: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? pal.glow;
  const n = Math.round(P(spec, 'n', 3));
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = withAlpha(col, 0.75);
    c.lineCap = 'round';
    c.lineWidth = Math.max(1.5, R * 0.08);
    for (let i = 0; i < n; i++) {
      const y = (i - (n - 1) / 2) * R * 0.22;
      c.beginPath();
      c.moveTo(R * 0.32, y - R * 0.06);
      c.lineTo(R * 0.72, y + R * 0.06);
      c.stroke();
    }
  });
};

/** A BANDOLIER strapped across the torso, pouches riding it. */
const bandolier: PartPainter = (ctx, r, spec, pal) => {
  const leather = pal.wood;
  place(ctx, r, spec, (c, R) => {
    const ax = R * 0.5, ay = -R * 0.62, bx = -R * 0.5, by = R * 0.62;
    c.strokeStyle = shade(leather.base, -0.15);
    c.lineWidth = Math.max(2, R * 0.13);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    c.stroke();
    for (const f of [0.25, 0.5, 0.75]) {
      const x = ax + (bx - ax) * f, y = ay + (by - ay) * f;
      c.fillStyle = shade(leather.base, 0.08);
      c.fillRect(x - R * 0.09, y - R * 0.09, R * 0.18, R * 0.18);
      c.strokeStyle = withAlpha(shade(leather.base, -0.4), 0.8);
      c.lineWidth = 1;
      c.strokeRect(x - R * 0.09, y - R * 0.09, R * 0.18, R * 0.18);
    }
  });
};

/** A DORSAL RIDGE of plates down the spine (drakes, ridgebacks). params: n. */
const dorsalRidge: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  const n = Math.round(P(spec, 'n', 4));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const x = R * 0.45 - (i / Math.max(1, n - 1)) * R * 1.15;
      const s = R * (0.16 + 0.08 * Math.sin((i + 0.5) / n * Math.PI));
      c.fillStyle = i % 2 ? ramp.base : shade(ramp.base, -0.12);
      c.beginPath();
      c.moveTo(x - s, 0);
      c.lineTo(x, -s * 1.4);
      c.lineTo(x + s, 0);
      c.closePath();
      c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.7);
      c.lineWidth = 1;
      c.stroke();
    }
  });
};

/** SABRE FANGS overhanging the jaw (dire cats, vampire things). */
const fangs: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  place(ctx, r, spec, (c, R) => {
    c.fillStyle = shade(ramp.base, 0.12);
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(R * 0.62, side * R * 0.22);
      c.quadraticCurveTo(R * 0.95, side * R * 0.24, R * 1.0, side * R * 0.08);
      c.lineTo(R * 0.78, side * R * 0.12);
      c.closePath();
      c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.7);
      c.lineWidth = 1;
      c.stroke();
    }
  });
};

/** A feather PLUME crowning the head (chiefs, champions). params: n. */
const plume: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? pal.glow;
  const n = Math.round(P(spec, 'n', 4));
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i / (n - 1) - 0.5) * 0.9;
      const len = R * (0.55 + 0.2 * Math.sin((i + 0.5) / n * Math.PI));
      c.strokeStyle = withAlpha(i % 2 ? col : shade(col, -0.25), 0.9);
      c.lineWidth = Math.max(2, R * 0.12);
      c.beginPath();
      c.moveTo(R * 0.28 + Math.cos(a) * R * 0.1, Math.sin(a) * R * 0.1);
      c.quadraticCurveTo(
        R * 0.28 + Math.cos(a) * len * 0.6, Math.sin(a) * len * 0.8,
        R * 0.28 + Math.cos(a) * len, Math.sin(a) * len * 1.1);
      c.stroke();
    }
  });
};

/** An elder's BEARD flowing from the chin. */
const beard: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? '#cfc8ba';
  place(ctx, r, spec, (c, R) => {
    c.fillStyle = withAlpha(col, 0.92);
    c.beginPath();
    c.moveTo(R * 0.5, -R * 0.2);
    c.quadraticCurveTo(R * 0.95, 0, R * 0.5, R * 0.2);
    c.quadraticCurveTo(R * 0.78, R * 0.05, R * 0.92, 0);
    c.quadraticCurveTo(R * 0.78, -R * 0.05, R * 0.5, -R * 0.2);
    c.closePath();
    c.fill();
    c.strokeStyle = withAlpha(shade(col, -0.4), 0.6);
    c.lineWidth = 1;
    for (const off of [-0.08, 0, 0.08]) {
      c.beginPath();
      c.moveTo(R * 0.55, off * R);
      c.quadraticCurveTo(R * 0.75, off * R * 1.4, R * 0.9, off * R * 0.6);
      c.stroke();
    }
  });
};

/** TAIL FEATHERS fanned behind (birds, quetzal things). params: n. */
const tailFeathers: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? pal.glow;
  const n = Math.round(P(spec, 'n', 5));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i / (n - 1) - 0.5) * 0.85;
      const len = R * (0.9 + 0.3 * Math.sin((i + 0.5) / n * Math.PI));
      c.fillStyle = withAlpha(i % 2 ? col : shade(col, -0.2), 0.9);
      c.beginPath();
      c.ellipse(Math.cos(a) * len * 0.7, Math.sin(a) * len * 0.7,
        len * 0.42, R * 0.11, a, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = withAlpha(shade(col, -0.45), 0.6);
      c.lineWidth = 1;
      c.stroke();
    }
  });
};

/** A held TORCH — flame + halo (village watch, cult processions). */
const torch: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? '#ff9a42';
  place(ctx, r, spec, (c, R) => {
    const x = R * 0.6, y = R * 0.66;
    const g = c.createRadialGradient(x, y, 0, x, y, R * 0.55);
    g.addColorStop(0, withAlpha(col, 0.5));
    g.addColorStop(1, withAlpha(col, 0));
    c.fillStyle = g;
    c.fillRect(x - R * 0.55, y - R * 0.55, R * 1.1, R * 1.1);
    c.strokeStyle = pal.wood.base;
    c.lineWidth = Math.max(1.6, R * 0.09);
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - R * 0.28, y + R * 0.14); c.lineTo(x, y); c.stroke();
    c.fillStyle = col;
    c.beginPath(); c.arc(x, y, R * 0.12, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffe9b8';
    c.beginPath(); c.arc(x, y, R * 0.05, 0, Math.PI * 2); c.fill();
  });
};

/** A fishing NET slung over the shoulder (coast folk, deep cultists). */
const net: PartPainter = (ctx, r, spec, pal) => {
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = withAlpha(pal.wood.shadow, 0.75);
    c.lineWidth = 1;
    const x0 = -R * 0.75, y0 = R * 0.1, w = R * 0.7, h = R * 0.62;
    for (let i = 0; i <= 4; i++) {
      c.beginPath(); c.moveTo(x0 + (i / 4) * w, y0); c.lineTo(x0 + (i / 4) * w - R * 0.12, y0 + h); c.stroke();
      c.beginPath(); c.moveTo(x0, y0 + (i / 4) * h); c.lineTo(x0 + w, y0 + (i / 4) * h * 0.85); c.stroke();
    }
    // A couple of cork floats.
    c.fillStyle = pal.wood.light;
    c.beginPath(); c.arc(x0 + w * 0.2, y0 + 2, R * 0.06, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x0 + w * 0.75, y0 + 1, R * 0.06, 0, Math.PI * 2); c.fill();
  });
};

/** Metal helm cap with a nose ridge (knights). */
const helm: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'metal');
  place(ctx, r, spec, (c, R) => {
    const hr = R * 0.46;
    const trace = (): void => { c.beginPath(); c.arc(R * 0.38, 0, hr, 0, Math.PI * 2); };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, hr, ramp, trace);
    trace(); outlined(c, ramp, 1.3);
    // Crest ridge along the facing.
    c.strokeStyle = shade(ramp.base, 0.2);
    c.lineWidth = Math.max(1.6, R * 0.09);
    c.beginPath(); c.moveTo(R * 0.38 - hr * 0.8, 0); c.lineTo(R * 0.38 + hr * 0.95, 0); c.stroke();
  });
};

// ==================================================== THE ORGANIC-HORROR WAVE
// Ten new limbs of vocabulary for the entity creator: fungal vents and moss,
// flesh maws and veins, deep-sea lures and polyps, ooze trails, sails, horns
// and drowned drapes. Same contract as everything above — parametric, role-
// paletted, composed from data.

/** A LAMPREY MAW: concentric gum rings around a dark gullet, inward-leaning
 *  teeth all the way round. params: teeth. */
const mawRing: PartPainter = (ctx, r, spec, pal) => {
  const gum = rampFor(spec, pal, 'base');
  const teeth = Math.round(P(spec, 'teeth', 9));
  place(ctx, r, spec, (c, R) => {
    c.fillStyle = shade(gum.base, -0.18);
    c.beginPath(); c.arc(0, 0, R * 0.62, 0, Math.PI * 2); c.fill();
    outlined(c, gum, 1.2);
    c.strokeStyle = withAlpha(gum.shadow, 0.7);
    c.lineWidth = 1;
    for (const f of [0.5, 0.38]) {
      c.beginPath(); c.arc(0, 0, R * f, 0, Math.PI * 2); c.stroke();
    }
    c.fillStyle = '#0c0508';
    c.beginPath(); c.arc(0, 0, R * 0.2, 0, Math.PI * 2); c.fill();
    // The tooth ring, every point aimed at the middle.
    c.fillStyle = pal.bone.light;
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const bx = Math.cos(a) * R * 0.42, by = Math.sin(a) * R * 0.42;
      const tx = Math.cos(a) * R * 0.16, ty = Math.sin(a) * R * 0.16;
      const w = R * 0.07;
      c.beginPath();
      c.moveTo(bx + Math.cos(a + Math.PI / 2) * w, by + Math.sin(a + Math.PI / 2) * w);
      c.lineTo(bx - Math.cos(a + Math.PI / 2) * w, by - Math.sin(a + Math.PI / 2) * w);
      c.lineTo(tx, ty);
      c.closePath();
      c.fill();
    }
  });
};

/** LIVE: the angler's LURE — a stalk arcing ahead of the face, glow bulb
 *  bobbing on the current. params: len. */
const lure: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const col = spec.color ?? pal.glow;
  const len = P(spec, 'len', 1.15);
  place(ctx, r, spec, (c, R) => {
    const bob = Math.sin(t * 1.9) * R * 0.14;
    const ex = R * len, ey = bob;
    c.strokeStyle = withAlpha(pal.dark, 0.85);
    c.lineWidth = Math.max(1.2, R * 0.07);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(R * 0.3, 0);
    c.quadraticCurveTo(R * (0.3 + len * 0.5), -R * 0.42 + bob * 0.4, ex, ey);
    c.stroke();
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.1);
    c.fillStyle = withAlpha(col, 0.22 + 0.2 * pulse);
    c.beginPath(); c.arc(ex, ey, R * 0.3, 0, Math.PI * 2); c.fill();
    c.fillStyle = withAlpha(col, 0.95);
    c.beginPath(); c.arc(ex, ey, R * 0.1 + pulse * R * 0.03, 0, Math.PI * 2); c.fill();
  });
};

/** LIVE: SPORE VENTS — paired blowholes puffing rings on their own clocks.
 *  params: n. */
const sporeVents: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const col = spec.color ?? pal.glow;
  const ramp = rampFor(spec, pal, 'accent');
  const n = Math.round(P(spec, 'n', 2));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const side = n === 1 ? 0 : (i / (n - 1) - 0.5) * 2;
      const x = -R * 0.3, y = side * R * 0.42;
      c.fillStyle = shade(ramp.base, -0.3);
      c.beginPath(); c.ellipse(x, y, R * 0.14, R * 0.11, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.7);
      c.lineWidth = 1;
      c.stroke();
      c.fillStyle = '#100a14';
      c.beginPath(); c.ellipse(x, y, R * 0.06, R * 0.045, 0, 0, Math.PI * 2); c.fill();
      // The puff: an expanding fading ring + a mote or two riding it.
      const cyc = (t * 0.55 + i * 0.37) % 1;
      if (cyc < 0.55) {
        const grow = cyc / 0.55;
        c.globalAlpha = 0.5 * (1 - grow);
        c.strokeStyle = col;
        c.lineWidth = 1.3;
        c.beginPath(); c.arc(x, y, R * (0.08 + grow * 0.4), 0, Math.PI * 2); c.stroke();
        c.globalAlpha = 0.6 * (1 - grow);
        c.fillStyle = col;
        c.beginPath();
        c.arc(x - grow * R * 0.3, y - grow * R * 0.24, R * 0.035, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;
      }
    }
  });
};

/** MOSS PATCHES — velvet growth blotches with spore-dot freckles: the body
 *  something else has started living on. params: n. */
const mossPatch: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'accent');
  const n = Math.round(P(spec, 'n', 3));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const a = hash01(i, 53) * Math.PI * 2;
      const d = Math.sqrt(hash01(i, 59)) * R * 0.55;
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      const s = R * (0.16 + hash01(i, 61) * 0.14);
      c.globalAlpha = 0.65;
      c.fillStyle = i % 2 ? ramp.base : shade(ramp.base, -0.14);
      c.beginPath();
      c.ellipse(x, y, s, s * 0.7, hash01(i, 67) * 3, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 0.8;
      c.fillStyle = ramp.highlight;
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.arc(x + (hash01(k, i * 9 + 1) - 0.5) * s * 1.4, y + (hash01(k, i * 9 + 5) - 0.5) * s, R * 0.02 + 0.5, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  });
};

/** LIVE: VEINWEB — surface vessels webbing the body, throbbing brighter on
 *  the beat. params: n. */
/** MAGMA SEAMS — a cooled-crust fissure web with a molten core, clipped to
 *  the body disc (pyre titans, hellforged hulks, magma golems). Baked: the
 *  crust doesn't crawl — heat reads from the glow ramp alone. params: n. */
const lavaCracks: PartPainter = (ctx, r, spec, pal) => {
  const glow = spec.color ?? pal.glow;
  const n = Math.round(P(spec, 'n', 4));
  place(ctx, r, spec, (c, R) => {
    c.save();
    c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.clip();
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + hash01(i, 31) * 1.2;
      const x0 = Math.cos(a0) * R * 0.92, y0 = Math.sin(a0) * R * 0.92;
      // One wandering polyline from the rim inward, drawn three times:
      // wide dark crust split, molten seam, white-hot core.
      const pass = (wMul: number, col: string, alpha: number): void => {
        c.strokeStyle = withAlpha(col, alpha);
        c.lineWidth = Math.max(0.8, R * wMul);
        let px = x0, py = y0, ang = a0 + Math.PI;
        c.beginPath(); c.moveTo(px, py);
        for (let s = 0; s < 3; s++) {
          ang += (hash01(i * 7 + s, 37) - 0.5) * 0.9;
          px += Math.cos(ang) * R * 0.34;
          py += Math.sin(ang) * R * 0.34;
          c.lineTo(px, py);
        }
        c.stroke();
      };
      pass(0.1, pal.dark, 0.85);
      pass(0.045, glow, 0.9);
      pass(0.02, '#ffe9b8', 0.75);
    }
    c.restore();
  });
};

const veinweb: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const col = spec.color ?? pal.accent.light;
  const n = Math.round(P(spec, 'n', 5));
  place(ctx, r, spec, (c, R) => {
    const throb = 0.5 + 0.5 * Math.sin(t * 2.6);
    c.strokeStyle = withAlpha(col, 0.3 + 0.25 * throb);
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + hash01(i, 71) * 0.8;
      let x = Math.cos(a0) * R * 0.16, y = Math.sin(a0) * R * 0.16;
      let ang = a0;
      c.lineWidth = Math.max(1, R * 0.05);
      c.beginPath();
      c.moveTo(x, y);
      for (let s = 0; s < 3; s++) {
        ang += (hash01(i * 5 + s, 77) - 0.5) * 1.1;
        x += Math.cos(ang) * R * 0.26;
        y += Math.sin(ang) * R * 0.26;
        c.lineTo(x, y);
      }
      c.stroke();
      c.lineWidth = Math.max(0.8, R * 0.03);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(ang + 0.9) * R * 0.14, y + Math.sin(ang + 0.9) * R * 0.14);
      c.stroke();
    }
  });
};

/** POLYPS — glow-tipped nubs clustered like an anemone bed. params: n. */
const polyps: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const glow = spec.color ?? pal.glow;
  const n = Math.round(P(spec, 'n', 6));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const a = hash01(i, 83) * Math.PI * 2;
      const d = Math.sqrt(hash01(i, 89)) * R * 0.6;
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      const s = R * (0.08 + hash01(i, 97) * 0.07);
      c.fillStyle = shade(ramp.base, (hash01(i, 101) - 0.5) * 0.2);
      c.beginPath(); c.arc(x, y, s, 0, Math.PI * 2); c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.5);
      c.lineWidth = 0.8;
      c.stroke();
      c.fillStyle = withAlpha(glow, 0.85);
      c.beginPath(); c.arc(x, y, s * 0.4, 0, Math.PI * 2); c.fill();
    }
  });
};

/** LIVE: SLIME TRAIL — ooze blobs shed behind the body, sagging and fading
 *  as they age. params: n. */
const slimeTrail: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const col = spec.color ?? pal.base.base;
  const n = Math.round(P(spec, 'n', 4));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const age = ((t * 0.5 + i / n) % 1);
      const x = -R * (0.6 + age * 1.5);
      const y = Math.sin(i * 2.7 + Math.floor(t * 0.5 + i / n) * 3.3) * R * 0.3;
      const s = R * 0.2 * (1 - age * 0.6);
      c.globalAlpha = 0.4 * (1 - age);
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, y, s * 1.25, s * 0.85, 0, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 0.3 * (1 - age);
      c.fillStyle = shade(col, 0.3);
      c.beginPath(); c.arc(x - s * 0.3, y - s * 0.25, s * 0.3, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 1;
    }
  });
};

/** A SAILFIN — a spined membrane running the spine, translucent between the
 *  rays: the silhouette you see coming across the water. params: spines. */
const sailfin: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'accent');
  const spines = Math.round(P(spec, 'spines', 5));
  place(ctx, r, spec, (c, R) => {
    // The membrane: a scalloped ridge from tail to crown along the axis.
    c.beginPath();
    c.moveTo(-R * 0.95, 0);
    for (let i = 0; i < spines; i++) {
      const f = i / (spines - 1);
      const x = -R * 0.95 + f * R * 1.25;
      const h = R * (0.26 + Math.sin(f * Math.PI) * 0.3);
      c.quadraticCurveTo(x - R * 0.06, -h, x, -h * (i === spines - 1 ? 0.4 : 0.72));
    }
    c.lineTo(R * 0.3, 0);
    c.closePath();
    c.globalAlpha = 0.55;
    c.fillStyle = ramp.base;
    c.fill();
    c.globalAlpha = 1;
    outlined(c, ramp, 1);
    // The rays.
    c.strokeStyle = withAlpha(ramp.outline, 0.7);
    c.lineWidth = Math.max(1, R * 0.045);
    for (let i = 0; i < spines; i++) {
      const f = i / (spines - 1);
      const x = -R * 0.95 + f * R * 1.25;
      const h = R * (0.26 + Math.sin(f * Math.PI) * 0.3);
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, -h);
      c.stroke();
    }
  });
};

/** A WARHORN slung at the flank — a curled spiral with a banded mouth: the
 *  raid about to be announced. */
const warhorn: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(2.5, R * 0.16);
    c.beginPath();
    c.arc(-R * 0.35, R * 0.55, R * 0.3, -0.6, Math.PI * 1.05);
    c.stroke();
    c.strokeStyle = ramp.light;
    c.lineWidth = Math.max(1, R * 0.05);
    c.beginPath();
    c.arc(-R * 0.35, R * 0.55, R * 0.36, -0.4, 0.9);
    c.stroke();
    // The bell mouth + binding band.
    c.fillStyle = shade(ramp.base, -0.25);
    c.beginPath();
    c.ellipse(-R * 0.06, R * 0.48, R * 0.11, R * 0.08, -0.5, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = withAlpha(pal.metal.base, 0.9);
    c.lineWidth = Math.max(1.2, R * 0.06);
    c.beginPath();
    c.arc(-R * 0.35, R * 0.55, R * 0.3, Math.PI * 0.55, Math.PI * 0.8);
    c.stroke();
  });
};

/** DRAPE — limp weed/cloth strands trailing off the body: the drowned look,
 *  or a banner nobody washed. params: n. */
const drape: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'cloth');
  const n = Math.round(P(spec, 'n', 5));
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const off = (i / Math.max(1, n - 1) - 0.5) * R * 1.1;
      const len = R * (0.5 + hash01(i, 103) * 0.5);
      const droop = (hash01(i, 107) - 0.3) * R * 0.3;
      c.strokeStyle = shade(ramp.base, (hash01(i, 109) - 0.6) * 0.24);
      c.lineWidth = Math.max(1.4, R * (0.09 - i * 0.008));
      c.beginPath();
      c.moveTo(-R * 0.3, off);
      c.quadraticCurveTo(-R * 0.7, off + droop, -R * 0.3 - len, off + droop * 1.6);
      c.stroke();
    }
  });
};

// ====================================================== DEPLOYED CONSTRUCTS

/** A BARRIER ROW — stakes/slabs rammed side-by-side across the facing
 *  (top-down: a footing bar under a line of studded heads). The wall-segment
 *  limb: bone palisades, stone ramparts, ice walls — one painter, the
 *  palette does the material. params: n (stakes), span (full width in
 *  radii). */
const stakeRow: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  const n = Math.round(P(spec, 'n', 4));
  const span = P(spec, 'span', 1.9);
  place(ctx, r, spec, (c, R) => {
    const w = R * span;
    // The packed footing bar.
    c.fillStyle = shade(ramp.base, -0.25);
    c.fillRect(-R * 0.28, -w / 2, R * 0.56, w);
    c.strokeStyle = ramp.outline;
    c.lineWidth = 1.2;
    c.strokeRect(-R * 0.28, -w / 2, R * 0.56, w);
    // Stake heads, shoulder to shoulder.
    for (let i = 0; i < n; i++) {
      const y = -w / 2 + (i + 0.5) * (w / n);
      const rr = (w / n) * 0.46;
      c.fillStyle = shade(ramp.base, (hash01(i, 7) - 0.5) * 0.2);
      c.beginPath(); c.arc(0, y, rr, 0, Math.PI * 2); c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.8);
      c.lineWidth = 1;
      c.stroke();
      // The lit point of each head.
      c.fillStyle = withAlpha(ramp.highlight, 0.75);
      c.beginPath(); c.arc(rr * 0.24, y - rr * 0.3, rr * 0.34, 0, Math.PI * 2); c.fill();
    }
  });
};

/** A CARVED TOTEM POST from above: stacked ring courses, radial carve
 *  notches, a glowing sigil eye at heart. params: rings; glow (color). */
const totemPost: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'wood');
  const rings = Math.round(P(spec, 'rings', 3));
  place(ctx, r, spec, (c, R) => {
    for (let i = rings; i >= 1; i--) {
      const rr = R * (0.35 + 0.65 * (i / rings));
      c.fillStyle = shade(ramp.base, i % 2 ? -0.12 : 0.06);
      c.beginPath(); c.arc(0, 0, rr, 0, Math.PI * 2); c.fill();
      if (i === rings) {
        c.strokeStyle = ramp.outline;
        c.lineWidth = 1.3;
        c.stroke();
      }
    }
    // Radial carve notches.
    c.strokeStyle = withAlpha(ramp.shadow, 0.9);
    c.lineWidth = Math.max(1.2, R * 0.07);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      c.beginPath();
      c.moveTo(Math.cos(a) * R * 0.4, Math.sin(a) * R * 0.4);
      c.lineTo(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92);
      c.stroke();
    }
    // The sigil eye.
    const glow = PS(spec, 'glow') ?? pal.glow;
    c.fillStyle = withAlpha(glow, 0.9);
    c.beginPath(); c.arc(0, 0, R * 0.22, 0, Math.PI * 2); c.fill();
    c.fillStyle = withAlpha('#ffffff', 0.8);
    c.beginPath(); c.arc(0, 0, R * 0.1, 0, Math.PI * 2); c.fill();
  });
};

// --- Hazard-kit kin: library fill for the entity creator ---------------------

/** CRYSTAL GROWTHS — faceted shards erupting from the hide (gem-crusted
 *  beasts, lattice golems). Each shard is two faces meeting at a spine; in a
 *  look's live[] the glint walks the spine, baked it freezes mid-gleam.
 *  params: n. */
const crystalGrowths: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const ramp = rampFor(spec, pal, 'accent');
  const n = Math.round(P(spec, 'n', 4));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const a = hash01(i, 61) * Math.PI * 2;
      const d = Math.sqrt(hash01(i, 67)) * R * 0.5;
      const bx = Math.cos(a) * d, by = Math.sin(a) * d;
      const len = R * (0.3 + hash01(i, 71) * 0.3);
      const ta = a + (hash01(i, 73) - 0.5) * 0.8;
      const tx = bx + Math.cos(ta) * len, ty = by + Math.sin(ta) * len;
      const pw = R * (0.08 + hash01(i, 79) * 0.05);
      const px = Math.cos(ta + Math.PI / 2) * pw, py = Math.sin(ta + Math.PI / 2) * pw;
      c.fillStyle = shade(ramp.base, -0.18);
      c.beginPath(); c.moveTo(bx - px, by - py); c.lineTo(tx, ty); c.lineTo(bx, by); c.closePath(); c.fill();
      c.fillStyle = shade(ramp.base, 0.22);
      c.beginPath(); c.moveTo(bx + px, by + py); c.lineTo(tx, ty); c.lineTo(bx, by); c.closePath(); c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.7);
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(bx - px, by - py); c.lineTo(tx, ty); c.lineTo(bx + px, by + py); c.stroke();
      const gl = (t * 0.4 + hash01(i, 83)) % 1;
      c.fillStyle = withAlpha('#ffffff', 0.7 * Math.max(0, Math.sin(gl * Math.PI)));
      c.beginPath();
      c.arc(bx + (tx - bx) * gl, by + (ty - by) * gl, R * 0.045, 0, Math.PI * 2);
      c.fill();
    }
  });
};

/** FLOATING SHARDS — detached fragments orbiting the body on their own slow
 *  clocks (LIVE — feed it t): the unmade, the warded, anything reality has
 *  only a loose grip on. The one crystal painter that is NOT attached —
 *  crystalGrowths roots on the hide; these never touch it.
 *  params: n, orbit (ring radius in body-r units), spin (rad/s). */
const floatingShards: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const ramp = rampFor(spec, pal, 'accent');
  const n = Math.round(P(spec, 'n', 5));
  const orbit = P(spec, 'orbit', 1.05);
  const spin = P(spec, 'spin', 0.5);
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const a0 = hash01(i, 97) * Math.PI * 2;
      const a = a0 + t * spin * (0.7 + hash01(i, 101) * 0.6);
      const bob = Math.sin(t * (0.8 + hash01(i, 103) * 0.7) + a0 * 7) * R * 0.07;
      const d = R * orbit * (0.88 + hash01(i, 107) * 0.24) + bob;
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      const s = R * (0.1 + hash01(i, 109) * 0.08);
      const ra = a + hash01(i, 113) * Math.PI;
      c.save(); c.translate(x, y); c.rotate(ra);
      c.fillStyle = shade(ramp.base, -0.15);
      c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * 0.5, s * 0.6); c.lineTo(-s * 0.5, -s * 0.6); c.closePath(); c.fill();
      c.fillStyle = shade(ramp.base, 0.25);
      c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * 0.5, -s * 0.6); c.lineTo(-s * 0.15, 0); c.closePath(); c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.6); c.lineWidth = 1;
      c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * 0.5, s * 0.6); c.lineTo(-s * 0.5, -s * 0.6); c.closePath(); c.stroke();
      c.restore();
    }
  });
};

/** ROOTS — kinked, tapering root tendrils trailing off the rear arc (treants,
 *  shamblers, anything recently uprooted). params: n. */
const roots: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'wood');
  const n = Math.round(P(spec, 'n', 5));
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i / Math.max(1, n - 1) - 0.5) * 2.2;
      let x = Math.cos(a) * R * 0.7, y = Math.sin(a) * R * 0.7;
      let ang = a;
      let w = Math.max(1.6, R * 0.11);
      c.strokeStyle = shade(ramp.base, (hash01(i, 31) - 0.5) * 0.2);
      for (let s = 0; s < 3; s++) {
        const nx = x + Math.cos(ang) * R * (0.2 + hash01(i * 3 + s, 37) * 0.16);
        const ny = y + Math.sin(ang) * R * (0.2 + hash01(i * 3 + s, 37) * 0.16);
        c.lineWidth = w;
        c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke();
        x = nx; y = ny;
        ang += (hash01(i * 5 + s, 41) - 0.5) * 1.1;
        w *= 0.66;
      }
    }
  });
};

/** STITCH SEAMS — puckered surgical seams crossed by their stitches: sewn
 *  abominations, flesh-golems, anything assembled in a hurry. params: n. */
const stitchSeams: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'dark');
  const n = Math.round(P(spec, 'n', 3));
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a0 = hash01(i, 91) * Math.PI * 2;
      const d = Math.sqrt(hash01(i, 93)) * R * 0.45;
      const cx = Math.cos(a0) * d, cy = Math.sin(a0) * d;
      const ang = hash01(i, 97) * Math.PI;
      const len = R * (0.3 + hash01(i, 101) * 0.24);
      const dx = Math.cos(ang), dy = Math.sin(ang);
      c.strokeStyle = withAlpha(ramp.shadow, 0.9);
      c.lineWidth = Math.max(1.2, R * 0.05);
      c.beginPath();
      c.moveTo(cx - dx * len, cy - dy * len);
      c.lineTo(cx + dx * len, cy + dy * len);
      c.stroke();
      const ticks = 3 + (i % 2);
      c.lineWidth = Math.max(1, R * 0.035);
      c.strokeStyle = withAlpha(ramp.base, 0.9);
      for (let k = 0; k < ticks; k++) {
        const f = -0.7 + (k / (ticks - 1)) * 1.4;
        const px = cx + dx * len * f, py = cy + dy * len * f;
        c.beginPath();
        c.moveTo(px - dy * R * 0.08, py + dx * R * 0.08);
        c.lineTo(px + dy * R * 0.08, py - dx * R * 0.08);
        c.stroke();
      }
    }
  });
};

/** An UNOPENED CHEST — plank body with a rounded lid end, the lid seam (and
 *  the light that leaks through it), iron straps with rivets, a hasp lock
 *  waiting at the facing end. The strongboxes to come ride params: straps,
 *  lock, glow / glowColor. */
const memoryCache: PartPainter = (ctx, r, spec, pal) => {
  place(ctx, r, spec, (c, R) => drawMemoryCache(c, R, spec.color ?? pal.glow));
};

const chest: PartPainter = (ctx, r, spec, pal) => {
  const wood = rampFor(spec, pal, 'wood');
  const iron = rampFor(spec, pal, 'metal');
  const straps = Math.round(P(spec, 'straps', 2));
  const glow = P(spec, 'glow', 0.5);
  place(ctx, r, spec, (c, R) => {
    const hw = R * 0.8, hh = R * 0.56;
    c.fillStyle = wood.base;
    c.beginPath();
    c.moveTo(-hw, -hh);
    c.lineTo(hw * 0.66, -hh);
    c.quadraticCurveTo(hw, -hh, hw, 0);
    c.quadraticCurveTo(hw, hh, hw * 0.66, hh);
    c.lineTo(-hw, hh);
    c.closePath();
    c.fill();
    outlined(c, wood, 1.2);
    // Plank lines.
    c.strokeStyle = withAlpha(wood.shadow, 0.55);
    c.lineWidth = 1;
    for (const fy of [-0.68, 0.68]) {
      c.beginPath();
      c.moveTo(-hw * 0.96, hh * fy);
      c.lineTo(hw * 0.9, hh * fy);
      c.stroke();
    }
    // The lid seam — and whatever's inside, leaking through it.
    c.strokeStyle = withAlpha(wood.outline, 0.8);
    c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(hw * 0.3, -hh); c.lineTo(hw * 0.3, hh); c.stroke();
    if (glow > 0) {
      c.strokeStyle = withAlpha(PS(spec, 'glowColor') ?? pal.glow, glow * 0.55);
      c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(hw * 0.3, -hh * 0.78); c.lineTo(hw * 0.3, hh * 0.78); c.stroke();
    }
    // Iron straps, each riveted and catching an edge of light.
    for (let i = 0; i < straps; i++) {
      const sx = -hw + ((i + 0.6) / (straps + 0.4)) * hw * 1.2;
      c.fillStyle = iron.base;
      c.fillRect(sx - R * 0.055, -hh - 1, R * 0.11, hh * 2 + 2);
      c.fillStyle = withAlpha(iron.highlight, 0.7);
      c.fillRect(sx - R * 0.055, -hh - 1, R * 0.035, hh * 2 + 2);
      c.fillStyle = iron.shadow;
      for (const fy of [-0.72, 0.72]) {
        c.beginPath(); c.arc(sx, hh * fy, R * 0.035, 0, Math.PI * 2); c.fill();
      }
    }
    // The hasp and its lock, waiting at the lid end.
    if (P(spec, 'lock', 1) > 0) {
      c.beginPath();
      c.rect(hw * 0.56, -R * 0.1, R * 0.3, R * 0.2);
      c.fillStyle = iron.base;
      c.fill();
      outlined(c, iron, 1);
      c.strokeStyle = iron.shadow;
      c.lineWidth = 1.2;
      c.beginPath(); c.arc(hw * 0.88, 0, R * 0.07, 0, Math.PI * 2); c.stroke();
      c.fillStyle = iron.shadow;
      c.beginPath(); c.arc(hw * 0.88, 0, R * 0.025, 0, Math.PI * 2); c.fill();
    }
  });
};

/** TRAILING VEIL-SASHES — the Sirocco Court's cloth in a wind that never
 *  quits. Live (reads t for the stream); params: sashes (count). The
 *  entity-creator's "always in motion" cloth word. */
const veilSashes: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const ramp = rampFor(spec, pal, 'cloth');
  const sashes = P(spec, 'sashes', 3);
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    for (let i = 0; i < sashes; i++) {
      const a = Math.PI + (i - (sashes - 1) / 2) * 0.55;
      const sway = Math.sin(t * 2.3 + i * 1.9) * 0.35;
      c.strokeStyle = withAlpha(i % 2 ? ramp.light : ramp.base, 0.85);
      c.lineWidth = Math.max(1.2, R * (0.11 - i * 0.015));
      c.beginPath();
      c.moveTo(Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3);
      c.quadraticCurveTo(
        Math.cos(a + sway) * R * 0.85, Math.sin(a + sway) * R * 0.85,
        Math.cos(a + sway * 1.6) * R * 1.3, Math.sin(a + sway * 1.6) * R * 1.3);
      c.stroke();
    }
  });
};

/** TRANSLUCENT GLASS FINS — light going through a body the wrong way (the
 *  glasspan's ambusher). Static; params: fins (count). */
const glassFins: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'accent');
  const fins = P(spec, 'fins', 4);
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < fins; i++) {
      const a = (i / fins) * Math.PI * 2 + 0.4;
      c.save();
      c.rotate(a);
      c.fillStyle = withAlpha(ramp.light, 0.32);
      c.beginPath();
      c.moveTo(R * 0.3, 0);
      c.lineTo(R * 1.12, -R * 0.16);
      c.lineTo(R * 0.98, R * 0.1);
      c.closePath();
      c.fill();
      c.strokeStyle = withAlpha(ramp.highlight, 0.75);
      c.lineWidth = 1;
      c.stroke();
      c.restore();
    }
  });
};

/** A hanging BELL under its yoke — doom-heralds, plague criers, the tolling
 *  faithful. In live[] it sways; params: swing. */
const bell: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const ramp = rampFor(spec, pal, 'metal');
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = shade(ramp.base, -0.25);
    c.lineWidth = Math.max(1.4, R * 0.07);
    c.beginPath(); c.moveTo(-R * 0.3, 0); c.lineTo(R * 0.3, 0); c.stroke();
    c.save();
    c.rotate(Math.sin(t * 2.1) * P(spec, 'swing', 0.14));
    c.fillStyle = ramp.base;
    c.beginPath();
    c.moveTo(-R * 0.16, R * 0.08);
    c.quadraticCurveTo(-R * 0.2, R * 0.42, -R * 0.3, R * 0.52);
    c.lineTo(R * 0.3, R * 0.52);
    c.quadraticCurveTo(R * 0.2, R * 0.42, R * 0.16, R * 0.08);
    c.closePath();
    c.fill();
    outlined(c, ramp, 1.1);
    c.strokeStyle = withAlpha(ramp.highlight, 0.6);
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(-R * 0.24, R * 0.4); c.lineTo(R * 0.24, R * 0.4); c.stroke();
    c.fillStyle = shade(ramp.base, -0.4);
    c.beginPath(); c.arc(0, R * 0.6, R * 0.07, 0, Math.PI * 2); c.fill();
    c.restore();
  });
};

/** THE BEAT PIPS — a carried measure made visible: n small pips in a
 *  shallow fan that kindle ONE AFTER ANOTHER on the clock. The cadence
 *  kin's grammar-tell (their combo rules ARE the player's — the pips say
 *  "this one keeps time" at a glance), and any future music/beat kit's:
 *  a skald's verses, a metronome construct. Static bakes (no t) show the
 *  fan dim. params: n (default 3), rate (beats/s, default 1.6). */
const beatPips: PartPainter = (ctx, r, spec, pal, t) => {
  const ramp = rampFor(spec, pal, 'glow');
  const n = Math.max(2, Math.round(P(spec, 'n', 3)));
  const rate = P(spec, 'rate', 1.6);
  // THE HONEST MEASURE: when a TELL feeds this part (the tells fabric's
  // `params.fill` — data/combos.ts's `combo:<rule>` source), the pips are a
  // METER, not a clock face: the first round(fill × n) stand lit — the
  // count struck so far toward the grammar's close — the newest pulsing.
  // Drawn == tested: the pip that reads lit IS the cast in the ring. A
  // fill-less part keeps the free-running kindle (byte-identical).
  const fill = P(spec, 'fill', -1);
  const metered = fill >= 0;
  const litN = metered ? Math.round(Math.min(1, fill) * n) : 0;
  place(ctx, r, spec, (c, R) => {
    const span = Math.PI * 0.5;
    const beat = metered || t === undefined ? -1 : Math.floor(t * rate) % n;
    const frac = t === undefined ? 0 : (t * rate) % 1;
    for (let i = 0; i < n; i++) {
      const a = -span / 2 + (i / (n - 1)) * span;
      const px = Math.cos(a) * R * 0.85;
      const py = Math.sin(a) * R * 0.85;
      const live = metered
        ? (i < litN ? (i === litN - 1 ? 0.7 + 0.3 * Math.abs(Math.sin((t ?? 0) * 5)) : 1) : 0)
        : (i === beat ? Math.max(0, 1 - frac) : 0);
      c.fillStyle = withAlpha(ramp.base, 0.35 + live * 0.65);
      c.beginPath();
      c.arc(px, py, R * (0.1 + live * 0.06), 0, Math.PI * 2);
      c.fill();
      if (live > 0.4) {
        c.strokeStyle = withAlpha(ramp.highlight, live * 0.8);
        c.lineWidth = 1;
        c.beginPath(); c.arc(px, py, R * 0.16, 0, Math.PI * 2); c.stroke();
      }
    }
  });
};

// ===================================================== THE KEEPER'S TACK
// Adornment parts for kept, worked, and bonded beasts — collars, straps,
// bags, cages. They read at a glance ON TOP of any body (the entity
// creator's dress-up drawer), and the tamed-claim stamps 'collar' onto
// claimed companions at runtime (TAME_CFG.claimParts).

/** Neck band worn forward of center: strap ring + studs + a hanging tag.
 *  params: studs (n, default 4), tag (bool, default true). */
/** THE SHROUD WRAP: burial cloth wound across the body in sagging bands,
 *  loose tails trailing off the hip — the charnel kit's dress for anything
 *  that should read as "buried once already". (params: bands) */
const shroudWrap: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'cloth');
  const bands = Math.round(P(spec, 'bands', 3));
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    c.strokeStyle = ramp.base;
    for (let i = 0; i < bands; i++) {
      const t = (i + 0.5) / bands;
      const x = R * (0.55 - t * 1.05);
      const sag = R * (0.08 + 0.05 * ((i * 7) % 3));
      c.lineWidth = Math.max(2, R * (0.17 - 0.02 * i));
      c.beginPath();
      c.moveTo(x, -R * 0.6);
      c.quadraticCurveTo(x - sag, 0, x, R * 0.6);
      c.stroke();
    }
    // The dark seams between windings.
    c.strokeStyle = withAlpha('#14100c', 0.4);
    c.lineWidth = Math.max(1, R * 0.04);
    for (let i = 1; i < bands; i++) {
      const x = R * (0.55 - (i / bands) * 1.05) + R * 0.08;
      c.beginPath(); c.moveTo(x, -R * 0.46); c.lineTo(x, R * 0.46); c.stroke();
    }
    // Loose tails — the wrapping stopped caring near the end.
    c.strokeStyle = ramp.highlight;
    c.lineWidth = Math.max(1.5, R * 0.07);
    c.beginPath();
    c.moveTo(-R * 0.5, R * 0.2);
    c.quadraticCurveTo(-R * 0.85, R * 0.42, -R * 0.78, R * 0.64);
    c.stroke();
    c.beginPath();
    c.moveTo(-R * 0.52, -R * 0.16);
    c.quadraticCurveTo(-R * 0.92, -R * 0.22, -R * 1.0, -R * 0.02);
    c.stroke();
    c.lineCap = 'butt';
  });
};

/** CANOPIC JAR: a lidded funerary urn — ovoid body, banded shoulder, and a
 *  STOPPER whose shape names its ward at a glance (params.stopper: 0 plain
 *  knob / 1 eared jackal / 2 beaked falcon / 3 domed ape / 4 human brow).
 *  One jar per part instance — looks compose hip arcs with x/y/mirror. */
const canopicJar: PartPainter = (ctx, r, spec, pal) => {
  const body = rampFor(spec, pal, 'bone');
  const lid = rampFor(spec, pal, 'metal');
  const stopper = Math.round(P(spec, 'stopper', 0));
  place(ctx, r, spec, (c, R) => {
    // The vessel: a shouldered ovoid, foot narrower than the belly.
    c.fillStyle = body.base;
    c.beginPath();
    c.moveTo(-R * 0.34, -R * 0.18);
    c.quadraticCurveTo(-R * 0.46, R * 0.28, -R * 0.2, R * 0.52);
    c.lineTo(R * 0.2, R * 0.52);
    c.quadraticCurveTo(R * 0.46, R * 0.28, R * 0.34, -R * 0.18);
    c.closePath();
    c.fill();
    outlined(c, body, 1.1);
    // The shoulder band + a scored ward-line (the embalmer's script).
    c.strokeStyle = withAlpha(lid.base, 0.85);
    c.lineWidth = Math.max(1.2, R * 0.09);
    c.beginPath(); c.moveTo(-R * 0.33, -R * 0.1); c.lineTo(R * 0.33, -R * 0.1); c.stroke();
    c.strokeStyle = withAlpha(body.shadow, 0.6);
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(-R * 0.26, R * 0.18); c.lineTo(R * 0.26, R * 0.18); c.stroke();
    // The stopper: gilded, shaped to its ward.
    c.fillStyle = lid.base;
    c.beginPath(); c.ellipse(0, -R * 0.26, R * 0.24, R * 0.18, 0, 0, Math.PI * 2); c.fill();
    outlined(c, lid, 1);
    if (stopper === 1) { // jackal: two up-pricked ears
      c.beginPath();
      c.moveTo(-R * 0.18, -R * 0.3); c.lineTo(-R * 0.26, -R * 0.56); c.lineTo(-R * 0.04, -R * 0.38);
      c.moveTo(R * 0.18, -R * 0.3); c.lineTo(R * 0.26, -R * 0.56); c.lineTo(R * 0.04, -R * 0.38);
      c.fillStyle = lid.base; c.fill();
    } else if (stopper === 2) { // falcon: a hooked beak forward
      c.beginPath();
      c.moveTo(R * 0.1, -R * 0.32); c.quadraticCurveTo(R * 0.4, -R * 0.34, R * 0.34, -R * 0.14);
      c.lineTo(R * 0.12, -R * 0.2); c.closePath();
      c.fillStyle = lid.base; c.fill();
    } else if (stopper === 3) { // ape: a high dome
      c.beginPath(); c.arc(0, -R * 0.34, R * 0.16, Math.PI, 0); c.fillStyle = lid.highlight; c.fill();
    } else if (stopper === 4) { // human: a brow line over painted eyes
      c.strokeStyle = pal.dark; c.lineWidth = Math.max(1, R * 0.05);
      c.beginPath(); c.moveTo(-R * 0.14, -R * 0.28); c.lineTo(R * 0.14, -R * 0.28); c.stroke();
    } else { // plain knob
      c.beginPath(); c.arc(0, -R * 0.34, R * 0.08, 0, Math.PI * 2); c.fillStyle = lid.highlight; c.fill();
    }
  });
};

/** SARCOPHAGUS LID: the anthropoid case — a round-headed slab with a carved
 *  gilt face and crossed-arm band lines. Worn on the back it makes a body a
 *  walking tomb; scaled down it serves as a lid-shield. (params: face 0|1
 *  carves the visage, cracks 0..1 scores battle damage.) */
const sarcophagusLid: PartPainter = (ctx, r, spec, pal) => {
  const stone = rampFor(spec, pal, 'bone');
  const gilt = rampFor(spec, pal, 'metal');
  const face = P(spec, 'face', 1);
  const cracks = P(spec, 'cracks', 0);
  place(ctx, r, spec, (c, R) => {
    const hw = R * 0.46, hh = R * 0.78;
    // The slab: head-end (facing +X) rounded wide, foot-end tapered.
    c.fillStyle = stone.base;
    c.beginPath();
    c.moveTo(-hh, -hw * 0.72);
    c.lineTo(hh * 0.28, -hw);
    c.quadraticCurveTo(hh, -hw, hh, 0);
    c.quadraticCurveTo(hh, hw, hh * 0.28, hw);
    c.lineTo(-hh, hw * 0.72);
    c.closePath();
    c.fill();
    outlined(c, stone, 1.3);
    // The gilt rim inside the edge.
    c.strokeStyle = withAlpha(gilt.base, 0.8);
    c.lineWidth = Math.max(1.2, R * 0.06);
    c.beginPath();
    c.moveTo(-hh * 0.88, -hw * 0.6);
    c.lineTo(hh * 0.26, -hw * 0.84);
    c.quadraticCurveTo(hh * 0.84, -hw * 0.84, hh * 0.84, 0);
    c.quadraticCurveTo(hh * 0.84, hw * 0.84, hh * 0.26, hw * 0.84);
    c.lineTo(-hh * 0.88, hw * 0.6);
    c.closePath();
    c.stroke();
    // Crossed-arm bands over the chest third.
    c.strokeStyle = withAlpha(gilt.shadow, 0.75);
    c.lineWidth = Math.max(1.2, R * 0.07);
    c.beginPath(); c.moveTo(-hh * 0.1, -hw * 0.7); c.lineTo(hh * 0.3, hw * 0.55); c.stroke();
    c.beginPath(); c.moveTo(-hh * 0.1, hw * 0.7); c.lineTo(hh * 0.3, -hw * 0.55); c.stroke();
    if (face > 0) {
      // The carved visage at the head end: gilt mask oval, painted eyes.
      c.fillStyle = gilt.base;
      c.beginPath(); c.ellipse(hh * 0.62, 0, R * 0.22, R * 0.17, 0, 0, Math.PI * 2); c.fill();
      outlined(c, gilt, 1);
      c.fillStyle = pal.dark;
      for (const s of [-1, 1]) {
        c.beginPath(); c.ellipse(hh * 0.66, s * R * 0.07, R * 0.045, R * 0.028, 0, 0, Math.PI * 2); c.fill();
      }
    }
    if (cracks > 0) {
      // Battle scoring: the case remembers being opened the hard way.
      c.strokeStyle = withAlpha(stone.shadow, 0.55 + 0.35 * cracks);
      c.lineWidth = Math.max(1, R * 0.045);
      c.beginPath();
      c.moveTo(-hh * 0.55, -hw * 0.3);
      c.lineTo(-hh * 0.2, hw * 0.05);
      c.lineTo(-hh * 0.34, hw * 0.5);
      c.stroke();
    }
  });
};

// ============================================================= SERPENT KIT

/** COBRA HOOD: the flared neck-shield behind a serpent's head — a broad
 *  spade widest just behind the skull, ribbed like stretched skin, with an
 *  optional pair of "spectacle" eyespots (the classic warning). THE naga
 *  tell: scale it slight for a skirmisher's half-flare, huge for a spitter
 *  in full threat. (params: flare width mul, ribs, spectacle 0|1) */
const cobraHood: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const flare = P(spec, 'flare', 1);
  const ribs = Math.round(P(spec, 'ribs', 4));
  const spectacle = P(spec, 'spectacle', 1);
  place(ctx, r, spec, (c, R) => {
    const w = R * 0.92 * flare;
    const trace = (): void => {
      c.beginPath();
      c.moveTo(R * 0.42, 0);
      c.quadraticCurveTo(R * 0.34, -w * 0.85, -R * 0.28, -w);
      c.quadraticCurveTo(-R * 0.95, -w * 0.5, -R * 1.05, 0);
      c.quadraticCurveTo(-R * 0.95, w * 0.5, -R * 0.28, w);
      c.quadraticCurveTo(R * 0.34, w * 0.85, R * 0.42, 0);
      c.closePath();
    };
    trace(); c.fillStyle = ramp.base; c.fill();
    volume(c, R, ramp, trace);
    // Stretched-skin ribs fanning back from the throat.
    c.strokeStyle = withAlpha(ramp.shadow, 0.55);
    c.lineWidth = Math.max(1, R * 0.05);
    for (let i = 1; i <= ribs; i++) {
      const t = i / (ribs + 1);
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(R * 0.34, 0);
        c.quadraticCurveTo(-R * 0.1, s * w * t * 0.9, -R * (0.5 + 0.4 * t), s * w * t * 0.55);
        c.stroke();
      }
    }
    if (spectacle > 0) {
      // The warning eyespots, one per wing of the hood.
      const eye = pal.accent;
      c.lineWidth = Math.max(1, R * 0.06);
      for (const s of [-1, 1]) {
        c.strokeStyle = withAlpha(eye.highlight, 0.8);
        c.beginPath(); c.arc(-R * 0.38, s * w * 0.52, R * 0.15, 0, Math.PI * 2); c.stroke();
        c.fillStyle = withAlpha(eye.shadow, 0.75);
        c.beginPath(); c.arc(-R * 0.38, s * w * 0.52, R * 0.065, 0, Math.PI * 2); c.fill();
      }
    }
    trace(); outlined(c, ramp, 1.2);
  });
};

/** FANG JAW: the unhinged strike-gape — a dark open throat notched into the
 *  muzzle with paired recurved fangs hooking inward. The fang-priest's icon;
 *  every venom-kin's threat display. (params: gape half-width frac, venom
 *  0..1 beads the tips from the glow tone) */
const fangJaw: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const bone = pal.bone;
  const gape = P(spec, 'gape', 0.5);
  const venom = P(spec, 'venom', 0);
  place(ctx, r, spec, (c, R) => {
    // The open throat: a dark wedge swallowing the muzzle line.
    c.fillStyle = pal.dark;
    c.beginPath();
    c.moveTo(R * 0.15, 0);
    c.lineTo(R * 1.02, -R * gape);
    c.quadraticCurveTo(R * 1.18, 0, R * 1.02, R * gape);
    c.closePath();
    c.fill();
    c.strokeStyle = withAlpha(ramp.outline, 0.8);
    c.lineWidth = 1.2;
    c.stroke();
    // Recurved fangs off each jaw tip, curving back toward the throat.
    for (const s of [-1, 1]) {
      c.fillStyle = bone.highlight;
      c.beginPath();
      c.moveTo(R * 0.94, s * R * gape * 0.92);
      c.quadraticCurveTo(R * 1.1, s * R * gape * 0.42, R * 0.8, s * R * gape * 0.14);
      c.lineTo(R * 0.78, s * R * gape * 0.5);
      c.closePath();
      c.fill();
      c.strokeStyle = withAlpha(bone.outline, 0.7);
      c.lineWidth = 1;
      c.stroke();
    }
    if (venom > 0) {
      // Venom beading where the fangs bite down.
      c.fillStyle = withAlpha(pal.glow, 0.5 + 0.4 * venom);
      for (const s of [-1, 1]) {
        c.beginPath(); c.arc(R * 0.84, s * R * gape * 0.3, R * 0.06, 0, Math.PI * 2); c.fill();
      }
    }
  });
};

/** COIL: the gathered serpent underbody — nested tube arcs sweeping behind
 *  the torso, opening toward the facing so the body reads as RISEN from its
 *  own resting coil. Stationary naga (priests, charmers, matriarchs) wear it
 *  under the torso stack. (params: loops) */
const coil: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const loops = Math.round(P(spec, 'loops', 3));
  place(ctx, r, spec, (c, R) => {
    c.lineCap = 'round';
    for (let i = loops; i >= 1; i--) {
      const t = i / loops;
      const rr = R * (0.34 + 0.52 * t);
      const lw = Math.max(2, R * (0.34 - 0.05 * i));
      const gap = 0.5 + 0.24 * (loops - i); // inner loops open wider toward the rise
      // Tube edge first, body tone over it — each loop reads as its own coil.
      c.strokeStyle = withAlpha(ramp.outline, 0.8);
      c.lineWidth = lw + Math.max(1.5, R * 0.05) * 2;
      c.beginPath(); c.arc(-R * 0.16 * t, 0, rr, gap, Math.PI * 2 - gap); c.stroke();
      c.strokeStyle = i % 2 ? ramp.shadow : ramp.base;
      c.lineWidth = lw;
      c.beginPath(); c.arc(-R * 0.16 * t, 0, rr, gap, Math.PI * 2 - gap); c.stroke();
    }
    // The tail tip slipping free of the stack.
    c.strokeStyle = withAlpha(ramp.outline, 0.8);
    c.lineWidth = Math.max(1.5, R * 0.12) + 2;
    c.beginPath();
    c.moveTo(-R * 0.82, R * 0.4);
    c.quadraticCurveTo(-R * 1.22, R * 0.18, -R * 1.08, -R * 0.1);
    c.stroke();
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(1.5, R * 0.12);
    c.beginPath();
    c.moveTo(-R * 0.82, R * 0.4);
    c.quadraticCurveTo(-R * 1.22, R * 0.18, -R * 1.08, -R * 0.1);
    c.stroke();
  });
};

/** CARRION FLIES: a sparse standing orbit of specks with a faint shimmer
 *  ring — the charnel halo. Deterministic placement, no clock: bakes stay
 *  stable. (params: flies) */
const carrionFlies: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'dark');
  const n = Math.round(P(spec, 'flies', 5));
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = withAlpha(ramp.highlight, 0.2);
    c.lineWidth = Math.max(0.8, R * 0.03);
    c.beginPath(); c.ellipse(0, -R * 0.15, R * 0.8, R * 0.5, 0.3, 0, Math.PI * 2); c.stroke();
    c.fillStyle = withAlpha(ramp.base, 0.9);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + 1.7;
      const rr = R * (0.55 + 0.1 * (i % 3));
      c.beginPath();
      c.arc(Math.cos(a) * rr, -R * 0.15 + Math.sin(a) * rr * 0.55, Math.max(1, R * 0.045), 0, Math.PI * 2);
      c.fill();
    }
  });
};

const collar: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'cloth');
  const metal = pal.metal;
  const studs = Math.round(P(spec, 'studs', 4));
  place(ctx, r, spec, (c, R) => {
    // The band: an open ellipse ring sitting where neck meets shoulders.
    const nx = R * 0.34;                    // band center, forward of body center
    const bw = R * 0.5, bh = R * 0.62;      // band footprint
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(2, R * 0.16);
    c.beginPath(); c.ellipse(nx, 0, bw * 0.6, bh, 0, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = withAlpha(ramp.highlight, 0.5);
    c.lineWidth = Math.max(1, R * 0.05);
    c.beginPath(); c.ellipse(nx, 0, bw * 0.6, bh, 0, -2.2, -0.9); c.stroke();
    // Studs ride the band.
    c.fillStyle = metal.base;
    for (let i = 0; i < studs; i++) {
      const a = (i / studs) * Math.PI * 2 + 0.4;
      c.beginPath();
      c.arc(nx + Math.cos(a) * bw * 0.6, Math.sin(a) * bh, Math.max(1, R * 0.06), 0, Math.PI * 2);
      c.fill();
    }
    // The tag hangs toward the muzzle.
    if (PB(spec, 'tag', true)) {
      c.fillStyle = metal.base;
      c.beginPath(); c.arc(nx + bw * 0.72, 0, R * 0.11, 0, Math.PI * 2); c.fill();
      c.strokeStyle = withAlpha(metal.outline, 0.7); c.lineWidth = 1; c.stroke();
      c.fillStyle = withAlpha(metal.highlight, 0.8);
      c.beginPath(); c.arc(nx + bw * 0.72 - R * 0.03, -R * 0.03, R * 0.04, 0, Math.PI * 2); c.fill();
    }
  });
};

/** Working straps crossed over the torso, cinched by a center ring —
 *  the draft-beast X. params: ring (bool, default true). */
const harness: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'cloth');
  const metal = pal.metal;
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(2, R * 0.13);
    c.lineCap = 'round';
    for (const s of [1, -1]) {
      c.beginPath();
      c.moveTo(-R * 0.62, -R * 0.5 * s);
      c.quadraticCurveTo(0, R * 0.1 * s * -0.2, R * 0.62, R * 0.5 * s);
      c.stroke();
    }
    c.strokeStyle = withAlpha(ramp.highlight, 0.4);
    c.lineWidth = Math.max(1, R * 0.04);
    c.beginPath(); c.moveTo(-R * 0.58, -R * 0.46); c.quadraticCurveTo(0, 0, R * 0.58, R * 0.46); c.stroke();
    if (PB(spec, 'ring', true)) {
      c.strokeStyle = metal.base;
      c.lineWidth = Math.max(1.6, R * 0.07);
      c.beginPath(); c.arc(0, 0, R * 0.16, 0, Math.PI * 2); c.stroke();
    }
  });
};

/** Flank panniers on a spine strap — the pack-beast's luggage (mirrored
 *  pair). params: flap (bool, default true). */
const saddlebags: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'cloth');
  const wood = pal.wood;
  place(ctx, r, spec, (c, R) => {
    // The spanning strap.
    c.strokeStyle = wood.base;
    c.lineWidth = Math.max(1.6, R * 0.09);
    c.beginPath(); c.moveTo(-R * 0.1, -R * 0.72); c.lineTo(-R * 0.1, R * 0.72); c.stroke();
    // A pannier per flank.
    for (const s of [1, -1]) {
      const py = R * 0.74 * s;
      const trace = (): void => {
        c.beginPath();
        c.moveTo(-R * 0.42, py - R * 0.26 * s);
        c.quadraticCurveTo(-R * 0.5, py + R * 0.3 * s, -R * 0.1, py + R * 0.34 * s);
        c.quadraticCurveTo(R * 0.28, py + R * 0.3 * s, R * 0.22, py - R * 0.26 * s);
        c.closePath();
      };
      trace(); c.fillStyle = ramp.base; c.fill();
      volume(c, R * 0.5, ramp, trace);
      trace(); outlined(c, ramp, 1.2);
      if (PB(spec, 'flap', true)) {
        c.fillStyle = shade(ramp.base, -0.18);
        c.beginPath();
        c.moveTo(-R * 0.4, py - R * 0.24 * s);
        c.lineTo(R * 0.2, py - R * 0.24 * s);
        c.lineTo(R * 0.16, py + R * 0.02 * s);
        c.lineTo(-R * 0.36, py + R * 0.02 * s);
        c.closePath(); c.fill();
      }
    }
  });
};

/** Muzzle cage over the snout tip: hoops + a jaw strap — the kept jaw.
 *  params: hoops (n, default 3). */
const muzzle: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'metal');
  const hoops = Math.round(P(spec, 'hoops', 3));
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = ramp.base;
    c.lineWidth = Math.max(1.4, R * 0.07);
    // Cage hoops shrink toward the nose (+X).
    for (let i = 0; i < hoops; i++) {
      const fx = R * (0.66 + 0.18 * i);
      const hh = R * (0.34 - 0.07 * i);
      c.beginPath(); c.ellipse(fx, 0, hh * 0.4, hh, 0, 0, Math.PI * 2); c.stroke();
    }
    // The spine bar + jaw strap back to the head.
    c.beginPath(); c.moveTo(R * 0.6, 0); c.lineTo(R * (0.66 + 0.18 * (hoops - 1)) + R * 0.05, 0); c.stroke();
    c.strokeStyle = shade(ramp.base, -0.2);
    c.beginPath(); c.moveTo(R * 0.62, -R * 0.3); c.lineTo(R * 0.4, -R * 0.5); c.stroke();
    c.beginPath(); c.moveTo(R * 0.62, R * 0.3); c.lineTo(R * 0.4, R * 0.5); c.stroke();
  });
};

/** SPHINCTER MAW — a puckered radial mouth: fold creases converging on a
 *  clenched dark seam (the flesh country's door, worn as a face).
 *  params: n (folds), gape (0..1 aperture; default clenched). */
const sphincterMaw: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const n = Math.round(P(spec, 'n', 9));
  const gape = P(spec, 'gape', 0.16);
  place(ctx, r, spec, (c, R) => {
    const S = R * 0.5;
    c.fillStyle = shade(ramp.base, -0.08);
    c.beginPath(); c.arc(0, 0, S, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash01(i, 311) * 0.2;
      c.strokeStyle = withAlpha(shade(ramp.base, i % 2 ? -0.34 : 0.14), 0.8);
      c.lineWidth = Math.max(1, S * 0.16);
      c.beginPath();
      c.moveTo(Math.cos(a) * S * 0.95, Math.sin(a) * S * 0.95);
      c.quadraticCurveTo(Math.cos(a + 0.3) * S * 0.55, Math.sin(a + 0.3) * S * 0.55,
        Math.cos(a + 0.5) * S * gape * 1.3, Math.sin(a + 0.5) * S * gape * 1.3);
      c.stroke();
    }
    c.fillStyle = pal.dark;
    c.beginPath(); c.arc(0, 0, S * Math.max(0.06, gape), 0, Math.PI * 2); c.fill();
    c.strokeStyle = withAlpha(shade(ramp.base, 0.2), 0.7);
    c.lineWidth = Math.max(1, S * 0.08);
    c.stroke();
  });
};

/** HAUSTRA FOLDS — segmented gut-ridge bands clenching across the body:
 *  the tract wall worn as anatomy. params: n (bands). */
const haustraFolds: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'base');
  const n = Math.round(P(spec, 'n', 4));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const x = -R * 0.62 + (i + 0.5) * (R * 1.24 / n);
      const hw = (R * 1.24 / n) * 0.44;
      const hh = R * Math.sqrt(Math.max(0.08, 1 - (x / R) * (x / R))) * 0.82;
      c.fillStyle = shade(ramp.base, i % 2 ? -0.06 : 0.04);
      c.beginPath();
      c.ellipse(x, 0, hw, hh, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = withAlpha(ramp.shadow, 0.65);
      c.lineWidth = Math.max(1, R * 0.05);
      c.beginPath();
      c.moveTo(x + hw * 0.9, -hh * 0.85);
      c.quadraticCurveTo(x + hw * 1.15, 0, x + hw * 0.9, hh * 0.85);
      c.stroke();
    }
  });
};

/** LASH FRINGE — a ring of curved lashes around the body rim (the eye
 *  country's eyelash, worn as trim). params: n, len (× body radius). */
const lashFringe: PartPainter = (ctx, r, spec, pal) => {
  const col = spec.color ?? pal.dark;
  const n = Math.round(P(spec, 'n', 12));
  const len = P(spec, 'len', 0.34);
  place(ctx, r, spec, (c, R) => {
    c.strokeStyle = col;
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash01(i, 421) * 0.18;
      const L = R * len * (0.75 + hash01(i, 431) * 0.5);
      const bx = Math.cos(a) * R * 0.98, by = Math.sin(a) * R * 0.98;
      const curl = 0.55 * (i % 2 ? 1 : -1);
      c.lineWidth = Math.max(1, R * 0.05);
      c.beginPath();
      c.moveTo(bx, by);
      c.quadraticCurveTo(
        Math.cos(a) * (R + L * 0.6), Math.sin(a) * (R + L * 0.6),
        Math.cos(a + curl * L / R) * (R + L), Math.sin(a + curl * L / R) * (R + L));
      c.stroke();
    }
    c.lineCap = 'butt';
  });
};

/** IRIS EYE — ONE great eye worn as the face: sclera, banded iris, a pupil
 *  (round or slit), a wet catchlight. The flesh country's stare at monster
 *  scale — pair with eyeCluster for the retinue. params: slit (bool),
 *  iris (color key: default palette glow). */
const irisEye: PartPainter = (ctx, r, spec, pal) => {
  const irisCol = spec.color ?? pal.glow;
  const slit = PB(spec, 'slit', false);
  place(ctx, r, spec, (c, R) => {
    const S = R * 0.56;
    c.fillStyle = '#e6dacc';
    c.beginPath(); c.ellipse(0, 0, S, S * 0.82, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = withAlpha('#8a3040', 0.5);
    c.lineWidth = Math.max(1, S * 0.05);
    c.stroke();
    // Bloodshot creep from the corners.
    c.strokeStyle = withAlpha('#b83a42', 0.5);
    c.lineWidth = Math.max(0.8, S * 0.03);
    for (let i = 0; i < 4; i++) {
      const a = (i < 2 ? 0 : Math.PI) + (hash01(i, 611) - 0.5) * 0.7;
      c.beginPath();
      c.moveTo(Math.cos(a) * S * 0.95, Math.sin(a) * S * 0.7);
      c.quadraticCurveTo(Math.cos(a) * S * 0.6, Math.sin(a) * S * 0.5,
        Math.cos(a) * S * 0.42, Math.sin(a) * S * 0.3);
      c.stroke();
    }
    // Banded iris + the pupil.
    c.fillStyle = irisCol;
    c.beginPath(); c.arc(S * 0.1, 0, S * 0.44, 0, Math.PI * 2); c.fill();
    c.strokeStyle = withAlpha('#120a0c', 0.45);
    c.lineWidth = Math.max(0.8, S * 0.03);
    for (const f of [0.36, 0.28]) {
      c.beginPath(); c.arc(S * 0.1, 0, S * f, 0, Math.PI * 2); c.stroke();
    }
    c.fillStyle = '#120a0c';
    c.beginPath();
    if (slit) c.ellipse(S * 0.1, 0, S * 0.08, S * 0.34, 0, 0, Math.PI * 2);
    else c.arc(S * 0.1, 0, S * 0.2, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = withAlpha('#ffffff', 0.85);
    c.beginPath(); c.arc(S * 0.02, -S * 0.12, S * 0.07, 0, Math.PI * 2); c.fill();
  });
};

/** COACH WHEELS — a pair of tall spoked cartwheels flanking the body
 *  (top-down: two long dark treads at ±Y, pale spoke ticks, a proud hub).
 *  The carriage limb of the vocabulary — coaches, wagons, siege engines.
 *  params: spokes (ticks per wheel), span (tread length ÷ body radius). */
const wheels: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'wood');
  const spokes = Math.max(3, Math.round(P(spec, 'spokes', 5)));
  const span = P(spec, 'span', 1.5);
  place(ctx, r, spec, (c, R) => {
    for (const side of [-1, 1]) {
      const wy = side * R * 0.95;
      const half = R * span * 0.5;
      const ww = R * 0.15; // half-width of the tread's footprint
      c.fillStyle = shade(ramp.base, -0.12);
      c.beginPath();
      c.rect(-half, wy - ww, half * 2, ww * 2);
      c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.8);
      c.lineWidth = 1.2;
      c.stroke();
      // Spokes: pale ticks across the tread.
      c.strokeStyle = withAlpha(ramp.light, 0.55);
      c.lineWidth = Math.max(1, R * 0.05);
      for (let i = 0; i < spokes; i++) {
        const x = -half + ((i + 0.5) / spokes) * half * 2;
        c.beginPath();
        c.moveTo(x, wy - ww * 0.7);
        c.lineTo(x, wy + ww * 0.7);
        c.stroke();
      }
      // The hub, sitting proud at the axle.
      c.fillStyle = shade(ramp.base, 0.14);
      c.beginPath(); c.arc(0, wy, ww * 0.75, 0, Math.PI * 2); c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.7);
      c.lineWidth = 1;
      c.stroke();
    }
  });
};

/** SHIP'S ANCHOR — the drowned court's burden worn as a weapon: a straight
 *  shank with a ring at the crown, a crossed stock, and two curved flukes at
 *  the foot. Reads at a glance from any angle (the silhouette is the whole
 *  argument). params: len (shank length ÷ body radius). */
const anchor: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'metal');
  const len = P(spec, 'len', 1.15);
  place(ctx, r, spec, (c, R) => {
    const L = R * len;         // half-length of the shank
    const w = Math.max(1.6, R * 0.11);
    c.strokeStyle = ramp.base;
    c.lineCap = 'round';
    c.lineWidth = w;
    // The shank: crown (ring end) at -Y, flukes at +Y.
    c.beginPath(); c.moveTo(0, -L); c.lineTo(0, L * 0.72); c.stroke();
    // The stock: the crossbar just under the ring.
    c.beginPath(); c.moveTo(-L * 0.42, -L * 0.66); c.lineTo(L * 0.42, -L * 0.66); c.stroke();
    // The arms: two flukes curving up and out from the foot.
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(0, L * 0.72);
      c.quadraticCurveTo(s * L * 0.52, L * 0.78, s * L * 0.5, L * 0.22);
      c.stroke();
      // Fluke tips: small triangular palms.
      c.fillStyle = shade(ramp.base, 0.1);
      c.beginPath();
      c.moveTo(s * L * 0.5, L * 0.22);
      c.lineTo(s * L * 0.66, L * 0.4);
      c.lineTo(s * L * 0.36, L * 0.44);
      c.closePath(); c.fill();
    }
    // The ring at the crown.
    c.lineWidth = Math.max(1.2, w * 0.6);
    c.strokeStyle = shade(ramp.base, 0.16);
    c.beginPath(); c.arc(0, -L - R * 0.1, R * 0.14, 0, Math.PI * 2); c.stroke();
    c.lineCap = 'butt';
  });
};

// ===================================================== THE GRIP KIN'S TACK
// The grab fabric's silhouette tells (engine/grab.ts — one verb per part,
// so the player reads WHICH hold is coming at a glance): the grapnel
// drags, the yoke pins, the gulletsack swallows. All reusable by any
// future holdsman, angler, or devourer kit.

/** GRAPNEL-AND-LINE — a barbed J-hook resting against a coiled throwing
 *  line: the DRAGGER's tell (gaff wranglers, whalers, wall-scalers).
 *  params: len (hook reach ÷ body radius). */
const grapnel: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'metal');
  const len = P(spec, 'len', 0.9);
  place(ctx, r, spec, (c, R) => {
    const L = R * len;
    // The coil: three loops of waxed line, read as rope not ring.
    c.strokeStyle = shade(ramp.base, -0.3);
    c.lineWidth = Math.max(1.2, R * 0.07);
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(-L * 0.28, L * 0.2, R * (0.26 + i * 0.09), 0.3, Math.PI * 2 - 0.2);
      c.stroke();
    }
    // The shank up out of the coil...
    c.strokeStyle = ramp.base;
    c.lineCap = 'round';
    c.lineWidth = Math.max(1.6, R * 0.1);
    c.beginPath(); c.moveTo(-L * 0.28, L * 0.1); c.lineTo(L * 0.3, -L * 0.55); c.stroke();
    // ...into the J-hook, barb cocked outward.
    c.beginPath();
    c.arc(L * 0.44, -L * 0.42, L * 0.24, Math.PI * 0.75, Math.PI * 1.95);
    c.stroke();
    c.fillStyle = shade(ramp.base, 0.14);
    c.beginPath();
    c.moveTo(L * 0.62, -L * 0.58);
    c.lineTo(L * 0.78, -L * 0.72);
    c.lineTo(L * 0.68, -L * 0.44);
    c.closePath(); c.fill();
    c.lineCap = 'butt';
  });
};

/** THE OX-YOKE — a shoulder-borne double-bow beam: the PINNER's tell
 *  (pit maulers, beast-tamed brutes, anything that puts weight ON you).
 *  Drawn across the body axis so the silhouette widens unmistakably.
 *  params: span (beam half-width ÷ body radius). */
const yoke: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'wood');
  const span = P(spec, 'span', 1.25);
  place(ctx, r, spec, (c, R) => {
    const W = R * span;
    // The beam: a worn timber bar with a slight working bow.
    c.strokeStyle = ramp.base;
    c.lineCap = 'round';
    c.lineWidth = Math.max(2.2, R * 0.16);
    c.beginPath();
    c.moveTo(-W, -R * 0.06);
    c.quadraticCurveTo(0, -R * 0.2, W, -R * 0.06);
    c.stroke();
    // The two oxbows: U-loops hanging under the beam (empty — whatever
    // wore this yoke, the mauler is what is left).
    c.lineWidth = Math.max(1.4, R * 0.09);
    c.strokeStyle = shade(ramp.base, -0.18);
    for (const s of [-0.55, 0.55]) {
      c.beginPath();
      c.arc(W * s, R * 0.08, R * 0.22, Math.PI * 1.05, Math.PI * 1.95, true);
      c.stroke();
    }
    // End knobs: the carry-worn stubs.
    c.fillStyle = shade(ramp.base, 0.12);
    for (const s of [-1, 1]) {
      c.beginPath(); c.arc(W * s, -R * 0.06, R * 0.11, 0, Math.PI * 2); c.fill();
    }
    c.lineCap = 'butt';
  });
};

/** THE GULLETSACK — a distended under-jaw throat sac: the SWALLOWER's
 *  tell (gorge gulpers, pelican-things, any devourer that keeps what it
 *  takes). In live[] it works — a slow digestive squeeze; static bakes
 *  show it slack. params: bulge (sac radius ÷ body radius), rate. */
/** THE WRITHE MASS — the colony pass's "I am MANY" tell: a carpet of
 *  squirming grubs matted across the lower body. Nothing else in the
 *  roster is a surface that CRAWLS — one glance says collective, not
 *  creature. params: n (bodies), spread (lateral span, R frac), rise
 *  (vertical seat, +down), size (each grub, R frac), rate (wriggle Hz). */
const writheMass: PartPainter = (ctx, r, spec, pal, t) => {
  const ramp = rampFor(spec, pal, 'base');
  const n = Math.round(P(spec, 'n', 9));
  const spread = P(spec, 'spread', 0.72);
  const rise = P(spec, 'rise', 0.22);
  const size = P(spec, 'size', 0.15);
  const rate = P(spec, 'rate', 0.8);
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      // Deterministic per-grub seat off the index (no rand in painters).
      const h = Math.imul(i + 1, 0x9e3779b1) >>> 0;
      const gx = (((h & 0xff) / 255) * 2 - 1) * R * spread;
      const gy = R * rise + ((((h >>> 8) & 0xff) / 255) * 2 - 1) * R * 0.3;
      const ga = (((h >>> 16) & 0xff) / 255) * Math.PI;
      const wig = t === undefined ? 0
        : Math.sin(t * Math.PI * 2 * rate + i * 2.39996) * 0.35;
      const gr = R * size * (0.75 + ((h >>> 24) & 0xff) / 512);
      c.save();
      c.translate(gx, gy);
      c.rotate(ga + wig);
      c.fillStyle = i % 3 === 0 ? shade(ramp.base, 0.12) : shade(ramp.base, -0.1 - (i % 2) * 0.08);
      c.beginPath();
      c.ellipse(0, 0, gr, gr * 0.52, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    // A few catching backs — the sheen that reads WET and ALIVE.
    c.fillStyle = withAlpha(ramp.highlight, 0.5);
    for (let i = 0; i < Math.min(3, n); i++) {
      const h = Math.imul(i + 5, 0x85ebca6b) >>> 0;
      const gx = (((h & 0xff) / 255) * 2 - 1) * R * spread * 0.8;
      const gy = R * rise + ((((h >>> 8) & 0xff) / 255) * 2 - 1) * R * 0.24;
      c.beginPath();
      c.ellipse(gx, gy - R * 0.03, R * size * 0.45, R * size * 0.2, 0.4, 0, Math.PI * 2);
      c.fill();
    }
  });
};

/** THE HATCH PORES — the colony pass's "it POURS" tell: a rim of puckered
 *  birth-holes, lips raised, breathing on offset clocks. Distinct from
 *  sporeVents (chimney stacks that puff) — these are wet mouths in the
 *  body itself. params: n, ring (radial seat, R frac), size (pore R frac),
 *  arc (radians the rim spans, default full), rate (dilation Hz). */
const hatchPores: PartPainter = (ctx, r, spec, pal, t) => {
  const ramp = rampFor(spec, pal, 'base');
  const n = Math.round(P(spec, 'n', 5));
  const ring = P(spec, 'ring', 0.6);
  const size = P(spec, 'size', 0.16);
  const arc = P(spec, 'arc', Math.PI * 2);
  const rate = P(spec, 'rate', 0.55);
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const a = arc >= Math.PI * 2 - 0.01
        ? (i / n) * Math.PI * 2
        : -arc / 2 + (n === 1 ? 0 : (i / (n - 1)) * arc);
      const px = Math.cos(a) * R * ring, py = Math.sin(a) * R * ring;
      const breathe = t === undefined ? 0
        : (Math.sin(t * Math.PI * 2 * rate + i * 1.7) * 0.5 + 0.5) * 0.3;
      const pr = R * size * (0.85 + breathe);
      // The raised lip, then the dark throat — depth in two strokes.
      c.fillStyle = shade(ramp.base, 0.14);
      c.beginPath();
      c.ellipse(px, py, pr * 1.35, pr * 1.1, a, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = shade(ramp.shadow, -0.5);
      c.beginPath();
      c.ellipse(px, py, pr * 0.8, pr * 0.62, a, 0, Math.PI * 2);
      c.fill();
      // The wet ring where lip meets dark.
      c.strokeStyle = withAlpha(ramp.highlight, 0.4);
      c.lineWidth = Math.max(0.8, R * 0.02);
      c.beginPath();
      c.ellipse(px, py, pr * 0.95, pr * 0.76, a, -2.6, -0.4);
      c.stroke();
    }
  });
};

const gulletSac: PartPainter = (ctx, r, spec, pal, t) => {
  const ramp = rampFor(spec, pal, 'base');
  const bulge = P(spec, 'bulge', 0.62);
  const rate = P(spec, 'rate', 0.9);
  place(ctx, r, spec, (c, R) => {
    const work = t === undefined ? 0 : Math.sin(t * Math.PI * 2 * rate) * 0.08;
    const B = R * bulge * (1 + work);
    // The sac: a soft teardrop slung low and forward.
    c.fillStyle = shade(ramp.base, -0.06);
    c.beginPath();
    c.ellipse(R * 0.18, R * 0.3, B, B * (0.82 - work * 0.5), 0.3, 0, Math.PI * 2);
    c.fill();
    outlined(c, ramp, 1.1);
    // The stretch-sheen: taut skin catches light along the swell.
    c.strokeStyle = withAlpha(ramp.highlight, 0.5);
    c.lineWidth = 1;
    c.beginPath();
    c.arc(R * 0.14, R * 0.24, B * 0.7, -1.9, -0.6);
    c.stroke();
    // Sag creases at the throat root.
    c.strokeStyle = withAlpha(shade(ramp.base, -0.35), 0.7);
    for (let i = 0; i < 2; i++) {
      c.beginPath();
      c.arc(R * 0.2, R * 0.28, B * (0.36 + i * 0.22), 0.7, 2.1);
      c.stroke();
    }
  });
};

/** THE HOWDAH RIG — a railed war-platform lashed across a beast's back:
 *  plank deck, corner rail posts, a girth strap over the spine. The
 *  siege-mount's tell (anything carrying archer parts wants one). Sits
 *  aft of center by default. params: w (deck half-width ÷ R), l (deck
 *  half-length ÷ R). */
const howdahRig: PartPainter = (ctx, r, spec, pal) => {
  const wood = rampFor(spec, pal, 'wood');
  const metal = pal.metal;
  const hw = P(spec, 'w', 0.62);
  const hl = P(spec, 'l', 0.44);
  place(ctx, r, spec, (c, R) => {
    const W = R * hw, L = R * hl;
    // Girth strap crossing the body under the deck.
    c.strokeStyle = shade(metal.shadow, -0.1);
    c.lineWidth = Math.max(1.6, R * 0.09);
    c.beginPath(); c.moveTo(0, -R * 0.95); c.lineTo(0, R * 0.95); c.stroke();
    // The deck: planked, slightly aft.
    c.fillStyle = wood.base;
    c.fillRect(-L, -W, L * 2, W * 2);
    c.strokeStyle = withAlpha(wood.shadow, 0.85);
    c.lineWidth = Math.max(1, R * 0.03);
    for (const t of [-0.34, 0.02, 0.38]) {
      c.beginPath(); c.moveTo(L * t * 2 - L * 0.3, -W); c.lineTo(L * t * 2 - L * 0.3, W); c.stroke();
    }
    c.strokeStyle = wood.outline;
    c.lineWidth = 1.2;
    c.strokeRect(-L, -W, L * 2, W * 2);
    // Rail posts: corners + rail midpoints, read as studs from overhead.
    c.fillStyle = shade(wood.base, -0.28);
    for (const [px, py] of [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, -1], [0, 1]] as const) {
      c.beginPath(); c.arc(L * px, W * py, Math.max(1.4, R * 0.06), 0, Math.PI * 2); c.fill();
    }
  });
};

/** THE MORTAR MAW — a stubby bombard tube: thick barrel forward, breech
 *  band at the root, a dark bore with a warning glow. The living-artillery
 *  tell (the whelk's shell gun; any lobber that should read "stand off").
 *  params: len (muzzle reach ÷ R), w (barrel half-width ÷ R), glow. */
const mortarMaw: PartPainter = (ctx, r, spec, pal) => {
  const metal = rampFor(spec, pal, 'metal');
  const len = P(spec, 'len', 0.78);
  const w = P(spec, 'w', 0.2);
  const glow = PS(spec, 'glow') ?? pal.glow;
  place(ctx, r, spec, (c, R) => {
    const L = R * len, W = R * w;
    // Barrel: a thick capsule from the body out along facing.
    c.fillStyle = metal.base;
    c.beginPath();
    c.moveTo(R * 0.05, -W);
    c.lineTo(L - W * 0.4, -W);
    c.arc(L - W * 0.4, 0, W, -Math.PI / 2, Math.PI / 2);
    c.lineTo(R * 0.05, W);
    c.closePath();
    c.fill();
    outlined(c, metal, 1.2);
    // Breech band at the root.
    c.strokeStyle = shade(metal.base, -0.3);
    c.lineWidth = Math.max(1.6, R * 0.08);
    c.beginPath(); c.moveTo(R * 0.14, -W * 1.1); c.lineTo(R * 0.14, W * 1.1); c.stroke();
    // The bore: dark mouth, an ember ring breathing inside.
    c.fillStyle = '#16121c';
    c.beginPath(); c.arc(L - W * 0.4, 0, W * 0.62, 0, Math.PI * 2); c.fill();
    c.strokeStyle = withAlpha(glow, 0.85);
    c.lineWidth = Math.max(1, R * 0.035);
    c.beginPath(); c.arc(L - W * 0.4, 0, W * 0.4, 0, Math.PI * 2); c.stroke();
  });
};

/** THE TREBUCHET RIG — a war engine's chassis from overhead: two heavy
 *  timber side-trusses on ground skids, an iron axle crossbeam, corner
 *  strap-plates. The siege-STRUCTURE tell (the Warfront's engines; anything
 *  that should read "demolish me, don't duel me"). params: w (truss half-
 *  spread ÷ R), l (skid half-length ÷ R). */
const trebuchetRig: PartPainter = (ctx, r, spec, pal) => {
  const wood = rampFor(spec, pal, 'wood');
  const metal = pal.metal;
  const hw = P(spec, 'w', 0.78);
  const hl = P(spec, 'l', 0.92);
  place(ctx, r, spec, (c, R) => {
    const W = R * hw, L = R * hl;
    // Ground skids: two long runners the frame stands on.
    c.fillStyle = shade(wood.base, -0.22);
    c.fillRect(-L, -W - R * 0.09, L * 2, R * 0.18);
    c.fillRect(-L, W - R * 0.09, L * 2, R * 0.18);
    // Side trusses: A-frames read as thick chevron beams from above.
    c.strokeStyle = wood.base;
    c.lineWidth = Math.max(2, R * 0.16);
    c.lineCap = 'round';
    for (const s of [-1, 1] as const) {
      c.beginPath();
      c.moveTo(-L * 0.72, W * s);
      c.lineTo(0, W * s * 0.34);
      c.lineTo(L * 0.72, W * s);
      c.stroke();
    }
    // The axle crossbeam the arm pivots on.
    c.strokeStyle = shade(metal.shadow, -0.05);
    c.lineWidth = Math.max(1.8, R * 0.11);
    c.beginPath(); c.moveTo(0, -W * 0.4); c.lineTo(0, W * 0.4); c.stroke();
    // Corner strap-plates: iron studs where skid meets truss.
    c.fillStyle = metal.base;
    for (const [px, py] of [[-0.72, -1], [-0.72, 1], [0.72, -1], [0.72, 1]] as const) {
      c.beginPath(); c.arc(L * px, W * py, Math.max(1.5, R * 0.07), 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = wood.outline;
    c.lineWidth = 1;
    c.strokeRect(-L, -W - R * 0.09, L * 2, R * 0.18);
    c.strokeRect(-L, W - R * 0.09, L * 2, R * 0.18);
  });
};

/** THE TREBUCHET ARM — the throwing beam along facing: counterweight box
 *  aft, tapered beam forward to a sling cradle. The engine's WORKING part
 *  (break it and the barrage stops — author it as the part body, so the
 *  wreck reads armless at a glance). params: len (beam reach ÷ R), cw
 *  (counterweight box scale). */
const trebuchetArm: PartPainter = (ctx, r, spec, pal) => {
  const wood = rampFor(spec, pal, 'wood');
  const metal = pal.metal;
  const len = P(spec, 'len', 1.5);
  const cw = P(spec, 'cw', 0.52);
  place(ctx, r, spec, (c, R) => {
    const L = R * len, CW = R * cw;
    // Counterweight: an iron-bound box hung aft.
    c.fillStyle = shade(metal.base, -0.15);
    c.fillRect(-L * 0.62 - CW, -CW * 0.8, CW * 1.35, CW * 1.6);
    c.strokeStyle = shade(metal.shadow, -0.2);
    c.lineWidth = Math.max(1.2, R * 0.06);
    c.strokeRect(-L * 0.62 - CW, -CW * 0.8, CW * 1.35, CW * 1.6);
    // The beam: tapered timber, thick at the pivot, thin at the sling.
    c.fillStyle = wood.base;
    c.beginPath();
    c.moveTo(-L * 0.62, -R * 0.17);
    c.lineTo(L * 0.82, -R * 0.07);
    c.lineTo(L * 0.82, R * 0.07);
    c.lineTo(-L * 0.62, R * 0.17);
    c.closePath();
    c.fill();
    outlined(c, wood, 1.1);
    // Pivot boss at the axle.
    c.fillStyle = metal.base;
    c.beginPath(); c.arc(0, 0, Math.max(2, R * 0.14), 0, Math.PI * 2); c.fill();
    // Sling cradle: two lines to a loose pouch past the beam tip.
    c.strokeStyle = shade(wood.shadow, -0.15);
    c.lineWidth = Math.max(1, R * 0.045);
    c.beginPath();
    c.moveTo(L * 0.82, -R * 0.06); c.lineTo(L * 1.04, 0);
    c.moveTo(L * 0.82, R * 0.06); c.lineTo(L * 1.04, 0);
    c.stroke();
    c.fillStyle = shade(wood.base, -0.3);
    c.beginPath(); c.arc(L * 1.04, 0, Math.max(1.6, R * 0.1), 0, Math.PI * 2); c.fill();
  });
};

/** THE SHOT HOPPER — a shallow crib of glowing ammunition: ember-lit shot
 *  stacked in a timber frame. The munition tell (a gun's ready rack, a
 *  hauler's load, a dump's heart) — the glow says "this pile fights back".
 *  params: n (visible shot), glow. */
const shotHopper: PartPainter = (ctx, r, spec, pal) => {
  const wood = rampFor(spec, pal, 'wood');
  const glow = PS(spec, 'glow') ?? pal.glow;
  const n = Math.max(1, Math.round(P(spec, 'n', 4)));
  place(ctx, r, spec, (c, R) => {
    const W = R * 0.55, L = R * 0.42;
    c.fillStyle = shade(wood.base, -0.18);
    c.fillRect(-L, -W, L * 2, W * 2);
    c.strokeStyle = wood.outline;
    c.lineWidth = 1.1;
    c.strokeRect(-L, -W, L * 2, W * 2);
    // The shot: nested spheres, each with a breathing ember ring.
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.7;
      const sx = Math.cos(a) * L * 0.45, sy = Math.sin(a) * W * 0.55;
      const sr = Math.max(1.8, R * 0.16);
      c.fillStyle = '#2a2226';
      c.beginPath(); c.arc(sx, sy, sr, 0, Math.PI * 2); c.fill();
      c.strokeStyle = withAlpha(glow, 0.8);
      c.lineWidth = Math.max(0.8, sr * 0.28);
      c.beginPath(); c.arc(sx, sy, sr * 0.55, 0, Math.PI * 2); c.stroke();
    }
  });
};

// ================================================== THE ANIMATE ARMORY
// The Hollowborn's loose pieces (the muster pass): armor that fights on
// with nobody inside. Reusable by any construct, poltergeist-armory or
// living-arsenal kit.

/** GAUNTLETS — n mailed fists flying in loose formation (n=1: one fist,
 *  centered — the single disembodied hand). Knuckle plates forward: the
 *  silhouette says PUNCH from across the room. params: n (fists, 1-4),
 *  size (fist radius ÷ body radius). */
const gauntlets: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'metal');
  const n = Math.max(1, Math.round(P(spec, 'n', 3)));
  const size = P(spec, 'size', 0.42);
  place(ctx, r, spec, (c, R) => {
    const F = R * size;
    for (let i = 0; i < n; i++) {
      // One centered; a flight offsets around the body's midline.
      const a = n === 1 ? 0 : (i / n) * Math.PI * 2 + 0.6;
      const cx = n === 1 ? 0 : Math.cos(a) * R * 0.55;
      const cy = n === 1 ? 0 : Math.sin(a) * R * 0.55;
      // The cuff: a flared wrist plate trailing the punch.
      c.fillStyle = shade(ramp.base, -0.22);
      c.beginPath();
      c.moveTo(cx - F * 1.1, cy - F * 0.62);
      c.lineTo(cx - F * 0.3, cy - F * 0.48);
      c.lineTo(cx - F * 0.3, cy + F * 0.48);
      c.lineTo(cx - F * 1.1, cy + F * 0.62);
      c.closePath(); c.fill();
      // The fist: a rounded knuckle block, leading edge highlit.
      c.fillStyle = ramp.base;
      c.beginPath();
      c.ellipse(cx + F * 0.15, cy, F * 0.62, F * 0.5, 0, 0, Math.PI * 2);
      c.fill();
      // Knuckle ridges: three short bars across the leading face.
      c.strokeStyle = shade(ramp.base, 0.18);
      c.lineWidth = Math.max(1, F * 0.14);
      for (let k = -1; k <= 1; k++) {
        c.beginPath();
        c.moveTo(cx + F * 0.42, cy + k * F * 0.3 - F * 0.08);
        c.lineTo(cx + F * 0.62, cy + k * F * 0.3);
        c.stroke();
      }
    }
  });
};

/** CANDLES — a rank of standing tapers with worked drip-skirts: the Wax
 *  Court's silhouette word (crowns, candelabrum arms, shrine rows). The
 *  flames themselves are the separate live 'flames' painter — this is the
 *  STANDING wax, so an unlit body still reads. params: n (tapers, 1-6),
 *  h (taper height ÷ body radius). */
const candles: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  const n = Math.max(1, Math.round(P(spec, 'n', 3)));
  const h = P(spec, 'h', 0.85);
  place(ctx, r, spec, (c, R) => {
    const H = R * h;
    for (let i = 0; i < n; i++) {
      // Fan the rank across the body's midline, tallest at center.
      const t = n === 1 ? 0 : i / (n - 1) - 0.5;
      const cx = -Math.abs(t) * R * 0.35;
      const cy = t * R * 1.5;
      const th = H * (1 - Math.abs(t) * 0.35);
      const w = Math.max(1.6, R * 0.14);
      // The taper: a pale column...
      c.fillStyle = ramp.base;
      c.fillRect(cx - w / 2, cy - w * 0.9, th, w * 1.8);
      // ...its lip (the melted crown, facing +X)...
      c.fillStyle = shade(ramp.base, 0.16);
      c.beginPath();
      c.ellipse(cx + th - w * 0.2, cy, w * 0.7, w * 1.05, 0, 0, Math.PI * 2);
      c.fill();
      // ...and the drip-skirt sagging off the base.
      c.strokeStyle = shade(ramp.base, -0.18);
      c.lineWidth = Math.max(1, w * 0.4);
      c.beginPath();
      c.moveTo(cx, cy + w * 0.9);
      c.quadraticCurveTo(cx - w * 0.6, cy + w * 1.6, cx - w * 0.2, cy + w * 2.1);
      c.stroke();
    }
  });
};

// ====================================================== THE SCALD KIT (K1)
// THE NEW-PIECES PREFERENCE (her word at the kit charter's walk): when a
// theme wants a part that does not exist, BUILD it — new pieces compound
// across the bestiary. The geyserkin's sinter weaponry, the pressure organs
// of the kettle kin, and a body made of steam (charter docs/design/
// scald-kit.md §5; wearers in data/looks.ts).

/** THE SINTER LANCE — the scald lancer's spear: a long haft tipped with a
 *  pale travertine CRUST (a mineral head, not a metal one — the basin forges
 *  nothing), a bead-ring of sinter behind the tip, a steam gleam at the
 *  point. params: len (default 1.3, tip at +X), w (haft width, default
 *  0.07). Wear it lowered (y) like the trident. */
const sinterLance: PartPainter = (ctx, r, spec, pal) => {
  const bone = pal.bone;
  const len = P(spec, 'len', 1.3);
  const w = P(spec, 'w', 0.07);
  place(ctx, r, spec, (c, R) => {
    const y = R * 0.6;
    const tipX = R * len;
    const headX = tipX - R * 0.42;
    // Haft.
    c.strokeStyle = pal.wood.base;
    c.lineWidth = Math.max(1.5, R * w);
    c.beginPath(); c.moveTo(-R * 0.45, y); c.lineTo(headX, y); c.stroke();
    // The sinter bead-ring where head meets haft (three pale beads).
    for (let i = 0; i < 3; i++) {
      const bx = headX - R * 0.05 - i * R * 0.09;
      c.fillStyle = i % 2 ? bone.light : bone.base;
      c.beginPath(); c.arc(bx, y, Math.max(1.2, R * 0.06), 0, Math.PI * 2); c.fill();
      c.strokeStyle = withAlpha(bone.outline, 0.6); c.lineWidth = 1; c.stroke();
    }
    // The crust head: a long pale spearhead with a mineral facet line.
    c.fillStyle = bone.light;
    c.beginPath();
    c.moveTo(headX, y - R * 0.1);
    c.lineTo(tipX, y);
    c.lineTo(headX, y + R * 0.1);
    c.lineTo(headX + R * 0.08, y);
    c.closePath();
    c.fill();
    c.strokeStyle = withAlpha(bone.outline, 0.75);
    c.lineWidth = 1;
    c.stroke();
    c.strokeStyle = withAlpha(bone.shadow, 0.6);
    c.beginPath(); c.moveTo(headX + R * 0.08, y); c.lineTo(tipX - R * 0.06, y); c.stroke();
    // The steam gleam at the point.
    c.fillStyle = withAlpha('#eafcff', 0.75);
    c.beginPath(); c.arc(tipX - R * 0.05, y, Math.max(1, R * 0.045), 0, Math.PI * 2); c.fill();
  });
};

/** THE PRESSURE-PACK — a back-worn sinter tank with a gauge: a banded
 *  cylinder across the shoulders, a nozzle aft, and a round GAUGE whose
 *  needle and hot wash read `params.fill` (the tells fabric's 'rounds:'
 *  read — a full pack is a loaded finisher). Static bakes show an empty
 *  gauge. params: fill (0..1), w (tank half-length, default 0.62). */
const pressurePack: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  const fill = Math.max(0, Math.min(1, P(spec, 'fill', 0)));
  const hw = P(spec, 'w', 0.62);
  place(ctx, r, spec, (c, R) => {
    const tk = R * 0.24; // tank half-height
    // The tank: a rounded bar across the back.
    c.fillStyle = ramp.base;
    c.beginPath();
    c.moveTo(-tk * 0.3, -R * hw); c.lineTo(tk * 0.3, -R * hw); c.lineTo(tk * 0.3, R * hw); c.lineTo(-tk * 0.3, R * hw); c.closePath();
    c.fill();
    c.beginPath(); c.arc(0, -R * hw, tk * 0.3, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(0, R * hw, tk * 0.3, 0, Math.PI * 2); c.fill();
    c.strokeStyle = withAlpha(ramp.outline, 0.7); c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-tk * 0.3, -R * hw); c.lineTo(-tk * 0.3, R * hw); c.stroke();
    c.beginPath(); c.moveTo(tk * 0.3, -R * hw); c.lineTo(tk * 0.3, R * hw); c.stroke();
    // Bands.
    c.strokeStyle = withAlpha(ramp.shadow, 0.8);
    c.lineWidth = Math.max(1, R * 0.04);
    for (const b of [-0.35, 0, 0.35]) {
      c.beginPath(); c.moveTo(-tk * 0.34, R * hw * b); c.lineTo(tk * 0.34, R * hw * b); c.stroke();
    }
    // The nozzle aft (−X).
    c.fillStyle = ramp.shadow;
    c.beginPath(); c.moveTo(-tk * 0.3, -R * 0.08); c.lineTo(-tk * 0.9, -R * 0.05); c.lineTo(-tk * 0.9, R * 0.05); c.lineTo(-tk * 0.3, R * 0.08); c.closePath(); c.fill();
    // The gauge: a dial over the tank's heart, needle sweeping with the fill,
    // the face washing hot as the pack fills.
    const gr = Math.max(2, R * 0.17);
    c.fillStyle = withAlpha('#ffffff', 0.85);
    c.beginPath(); c.arc(0, 0, gr, 0, Math.PI * 2); c.fill();
    if (fill > 0.02) {
      c.fillStyle = withAlpha('#ff8a3a', 0.18 + 0.5 * fill);
      c.beginPath(); c.arc(0, 0, gr, 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = withAlpha(ramp.outline, 0.9); c.lineWidth = 1;
    c.beginPath(); c.arc(0, 0, gr, 0, Math.PI * 2); c.stroke();
    const ang = -Math.PI * 0.75 + fill * Math.PI * 1.5; // empty = 7 o'clock, full = 5 o'clock
    c.strokeStyle = '#2a1a12'; c.lineWidth = Math.max(1, R * 0.035);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ang) * gr * 0.8, Math.sin(ang) * gr * 0.8); c.stroke();
    if (fill >= 0.95) {
      // Loaded: the gauge rings hot.
      c.strokeStyle = withAlpha('#ffb070', 0.9); c.lineWidth = 2;
      c.beginPath(); c.arc(0, 0, gr + 1.5, 0, Math.PI * 2); c.stroke();
    }
  });
};

/** THE VAPOR BODY — a body MADE of steam (the vaporling): a stack of soft
 *  translucent lobes that drift and breathe around the heart, no outline,
 *  the rim wisping away. A LIVE part (drift by clock) that still bakes as
 *  a soft cloud. params: n (lobes, default 6), alpha (peak, default 0.55). */
const vaporBody: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const col = spec.color ?? pal.accent.light;
  const n = Math.round(P(spec, 'n', 6));
  const peak = P(spec, 'alpha', 0.55);
  place(ctx, r, spec, (c, R) => {
    // The heart: densest, slightly forward.
    c.fillStyle = withAlpha(col, peak);
    c.beginPath(); c.ellipse(R * 0.05, 0, R * 0.62, R * 0.52, 0, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < n; i++) {
      const ang = hash01(i, 311) * Math.PI * 2 + Math.sin(t * 0.6 + i * 1.3) * 0.35;
      const d = R * (0.28 + 0.32 * hash01(i, 313)) * (1 + 0.12 * Math.sin(t * 1.1 + i));
      const lr = R * (0.3 + 0.22 * hash01(i, 317)) * (1 + 0.1 * Math.sin(t * 0.9 + i * 2.1));
      c.fillStyle = withAlpha(col, peak * (0.5 + 0.3 * hash01(i, 331)));
      c.beginPath(); c.ellipse(Math.cos(ang) * d, Math.sin(ang) * d, lr, lr * 0.82, 0, 0, Math.PI * 2); c.fill();
    }
    // The rim wisps: thin, peeling off the body's edge.
    c.fillStyle = withAlpha('#ffffff', peak * 0.4);
    for (let i = 0; i < 4; i++) {
      const cyc = ((t * 0.5 + hash01(i, 337)) % 1 + 1) % 1;
      const ang = hash01(i, 347) * Math.PI * 2;
      const d = R * (0.8 + cyc * 0.5);
      c.beginPath(); c.arc(Math.cos(ang) * d, Math.sin(ang) * d, R * 0.12 * (1 - cyc) + 0.6, 0, Math.PI * 2); c.fill();
    }
  });
};

/** THE STEAM TRAIL — puffs peeling off a body's wake (−X): a LIVE part that
 *  streams back and thins. params: n (puffs, default 4), len (trail reach in
 *  body radii, default 1.4). */
const steamTrail: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const col = spec.color ?? pal.accent.light;
  const n = Math.round(P(spec, 'n', 4));
  const len = P(spec, 'len', 1.4);
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const cycle = 1.6 + hash01(i, 401) * 0.9;
      const ph = (((t / cycle) + hash01(i, 409)) % 1 + 1) % 1;
      const x = -R * (0.5 + ph * len);
      const y = (hash01(i, 419) - 0.5) * R * 0.7 + Math.sin(t * 1.7 + i) * R * 0.08;
      const swell = Math.sin(ph * Math.PI);
      c.fillStyle = withAlpha(col, 0.42 * swell);
      c.beginPath(); c.arc(x, y, Math.max(0.8, R * (0.1 + 0.16 * ph)), 0, Math.PI * 2); c.fill();
    }
  });
};

/** THE PRESSURE BLADDER — a veined, translucent pressure organ that FILLS
 *  (the kettle bladder's whole body; the fillSac's hotter cousin): the
 *  membrane with visible veins, a NOZZLE at +X, hot fluid rising AREA-honest
 *  (radius ∝ √fill) with a glow, the veins reddening and the wall straining
 *  taut near the brim — "back off" at a glance. params: fill (0..1), ry
 *  (height ratio, default 0.86), fluid (color override, default hot). */
const pressureBladder: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const ramp = rampFor(spec, pal, 'accent');
  const fill = Math.max(0, Math.min(1, P(spec, 'fill', 0)));
  const ry = P(spec, 'ry', 0.86);
  const fluidC = PS(spec, 'fluid') ?? '#ff9a4a';
  place(ctx, r, spec, (c, R) => {
    const membrane = (): void => { c.beginPath(); c.ellipse(0, 0, R, R * ry, 0, 0, Math.PI * 2); };
    // The nozzle at +X (a short stubby spout).
    c.fillStyle = ramp.shadow;
    c.beginPath(); c.moveTo(R * 0.85, -R * 0.14); c.lineTo(R * 1.18, -R * 0.08); c.lineTo(R * 1.18, R * 0.08); c.lineTo(R * 0.85, R * 0.14); c.closePath(); c.fill();
    // The slack membrane.
    membrane();
    c.fillStyle = withAlpha(ramp.base, 0.2 + 0.1 * fill);
    c.fill();
    // The hot contents: area-honest, glowing.
    if (fill > 0.02) {
      const fr = Math.sqrt(fill) * 0.92;
      const sx = Math.sin(t * 1.9) * R * 0.04 * (1 - fill);
      c.save();
      membrane(); c.clip();
      c.fillStyle = withAlpha(fluidC, 0.55 + 0.3 * fill);
      c.beginPath(); c.ellipse(sx, 0, R * fr, R * ry * fr, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = withAlpha('#ffe0b0', 0.25 + 0.2 * fill);
      c.beginPath(); c.ellipse(sx - R * fr * 0.25, -R * ry * fr * 0.3, R * fr * 0.3, R * ry * fr * 0.2, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    // The veins: a web over the membrane, reddening with the fill.
    c.strokeStyle = withAlpha(fill > 0.5 ? '#c83a3a' : ramp.shadow, 0.35 + 0.45 * fill);
    c.lineWidth = Math.max(0.8, R * 0.04);
    for (let i = 0; i < 5; i++) {
      const a0 = hash01(i, 503) * Math.PI * 2;
      const a1 = a0 + 0.9 + hash01(i, 509) * 0.8;
      c.beginPath();
      c.moveTo(Math.cos(a0) * R * 0.3, Math.sin(a0) * R * ry * 0.3);
      c.quadraticCurveTo(Math.cos((a0 + a1) / 2) * R * 0.65, Math.sin((a0 + a1) / 2) * R * ry * 0.65,
        Math.cos(a1) * R * 0.95, Math.sin(a1) * R * ry * 0.95);
      c.stroke();
    }
    // The wall: strains taut, then rings hot at the brim.
    membrane();
    c.strokeStyle = withAlpha(ramp.outline, 0.6 + 0.3 * fill);
    c.lineWidth = 1.2 + fill;
    c.stroke();
    if (fill >= 0.85) {
      membrane();
      c.strokeStyle = withAlpha('#ffd0a0', (fill - 0.85) / 0.15 * 0.85);
      c.lineWidth = 2.6;
      c.stroke();
    }
  });
};

/** THE SPOUT ORGAN — a dorsal spout (the spout-hopper's vent): a short
 *  funnel rising from the back with a steam curl at its lip. Wear at the
 *  back (x −0.3..−0.5); the tells 'part' channel scales/fades it with the
 *  rounds read. params: lip (funnel width, default 0.34). */
const spoutOrgan: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const ramp = rampFor(spec, pal, 'bone');
  const lip = P(spec, 'lip', 0.34);
  place(ctx, r, spec, (c, R) => {
    // The funnel: a cone seen from above — a ring with a dark throat.
    c.fillStyle = ramp.base;
    c.beginPath(); c.ellipse(0, 0, R * lip, R * lip * 0.8, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = withAlpha(ramp.outline, 0.8); c.lineWidth = 1.2; c.stroke();
    c.fillStyle = withAlpha('#1a2a2c', 0.85);
    c.beginPath(); c.ellipse(0, 0, R * lip * 0.45, R * lip * 0.36, 0, 0, Math.PI * 2); c.fill();
    // The steam curl at the lip (a slow puff).
    const cyc = ((t * 0.7) % 1 + 1) % 1;
    c.fillStyle = withAlpha('#f0fbfd', 0.5 * (1 - cyc));
    c.beginPath(); c.arc(R * 0.1 * cyc, -R * lip * (0.6 + cyc * 0.8), R * lip * (0.25 + 0.3 * cyc), 0, Math.PI * 2); c.fill();
  });
};

/** THE STEAM-JET LEGS — legs with nozzled hocks (the spout-hopper's stilts):
 *  `n` leg stubs splayed at the sides, each ending in a small jet that PUFFS
 *  steam at an intensity of `params.fill` (the tells fabric's 'rounds:' read
 *  — banked hops show as live jets; dry legs stand cold). LIVE. params: n
 *  (default 4), fill (0..1, default 0). */
const steamJetLegs: PartPainter = (ctx, r, spec, pal, t = 0) => {
  const ramp = rampFor(spec, pal, 'base');
  const n = Math.round(P(spec, 'n', 4));
  const fill = Math.max(0, Math.min(1, P(spec, 'fill', 0)));
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const k = Math.floor(i / 2) - (n / 2 - 1) / 2;
      const hipX = R * 0.25 * k;
      const hipY = side * R * 0.5;
      const footX = hipX - R * 0.35;
      const footY = side * R * 1.1;
      // The leg: a bent stilt.
      c.strokeStyle = ramp.shadow;
      c.lineWidth = Math.max(1.4, R * 0.12);
      c.lineCap = 'round';
      c.beginPath(); c.moveTo(hipX, hipY); c.lineTo(hipX + R * 0.15, side * R * 0.85); c.lineTo(footX, footY); c.stroke();
      // The hock nozzle.
      c.fillStyle = ramp.light;
      c.beginPath(); c.arc(hipX + R * 0.15, side * R * 0.85, Math.max(1.2, R * 0.1), 0, Math.PI * 2); c.fill();
      // The jet: a puff streaming back (−X) from the nozzle, by the fill.
      if (fill > 0.05) {
        const ph = (((t * 1.6) + i * 0.23) % 1 + 1) % 1;
        c.fillStyle = withAlpha('#eef9fb', 0.55 * fill * (1 - ph));
        c.beginPath();
        c.arc(hipX + R * 0.15 - ph * R * 0.55, side * R * (0.85 + ph * 0.25), Math.max(0.8, R * (0.06 + 0.12 * ph)), 0, Math.PI * 2);
        c.fill();
      }
    }
  });
};

/** THE SINTER PLATES — mineral plate armor (the terrace warden): overlapping
 *  travertine scutes banded across the back, facet-lined, a crust that takes
 *  the color it is given (the tells 'part' channel re-draws it in the worn
 *  attunement's tone — the plates wear the last blow). params: n (bands,
 *  default 5), spread (half-width in radii, default 0.8). */
const sinterPlates: PartPainter = (ctx, r, spec, pal) => {
  const ramp = rampFor(spec, pal, 'bone');
  const n = Math.round(P(spec, 'n', 5));
  const spread = P(spec, 'spread', 0.8);
  place(ctx, r, spec, (c, R) => {
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : 0.5;
      const x = R * (0.45 - u * 1.05);
      const hw = R * spread * (0.55 + 0.45 * Math.sin(Math.PI * (0.15 + 0.7 * u)));
      // One banded plate: a shallow arc across the back, facet-lit.
      c.fillStyle = i % 2 ? ramp.base : ramp.light;
      c.beginPath();
      c.moveTo(x + R * 0.16, -hw);
      c.quadraticCurveTo(x + R * 0.3, 0, x + R * 0.16, hw);
      c.lineTo(x - R * 0.08, hw * 0.92);
      c.quadraticCurveTo(x + R * 0.04, 0, x - R * 0.08, -hw * 0.92);
      c.closePath();
      c.fill();
      c.strokeStyle = withAlpha(ramp.outline, 0.7);
      c.lineWidth = 1;
      c.stroke();
      // The facet line.
      c.strokeStyle = withAlpha(ramp.shadow, 0.45);
      c.beginPath(); c.moveTo(x + R * 0.1, -hw * 0.6); c.lineTo(x + R * 0.1, hw * 0.6); c.stroke();
    }
  });
};

/** A reusable iron enclosure drawn over an immobile captive's body. The freed
 * look removes the enclosure; actor look replication also updates portraits. */
const captiveCage: PartPainter = (ctx, r, spec) => {
  const p = spec.params ?? {}, w = r * Number(p.width ?? 1.7), h = r * Number(p.height ?? 1.5);
  const bars = Math.max(3, Math.min(12, Number(p.bars ?? 5)));
  ctx.save();
  ctx.strokeStyle = '#252932'; ctx.lineWidth = Math.max(3, r * .24);
  ctx.strokeRect(-w, -h, w * 2, h * 2);
  ctx.strokeStyle = spec.color ?? '#858c98'; ctx.lineWidth = Math.max(1.2, r * .1);
  ctx.strokeRect(-w, -h, w * 2, h * 2);
  for (let i = 1; i < bars; i++) {
    const x = -w + 2 * w * i / bars;
    ctx.beginPath(); ctx.moveTo(x, -h); ctx.lineTo(x, h); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-w, h * .6); ctx.lineTo(w, h * .6); ctx.stroke();
  ctx.fillStyle = '#bd9651'; ctx.fillRect(-r * .23, h * .55, r * .46, r * .55);
  ctx.fillStyle = '#292521'; ctx.beginPath(); ctx.arc(0, h * .82, r * .08, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
};

function regaliaPainter(draw:(c:CanvasRenderingContext2D,t:number,facing:number,opening:number)=>void):PartPainter {
  return (ctx,r,spec,_pal,t=0,facing=0,opening=1)=>place(ctx,r,spec,(c,R)=>{
    c.scale(R/18,R/18);c.lineJoin='round';c.lineCap='round';draw(c,t,facing,opening);
  });
}
export const PART_PAINTERS: Record<string, PartPainter> = {
  quayInstrument: (ctx,r,spec) => place(ctx,r,spec,(c,size)=>{
    const kit=spec.params?.instrument;
    paintQuayBody(c,size,kit==='flags'||kit==='bell'?kit:'lantern',spec.params?.settled===true,
      {current:P(spec,'current',0),total:P(spec,'total',1)});
  }),
  convoyWagon: (ctx,r,spec) => place(ctx,r,spec,(c,size)=>paintConvoyBody(c,size,
    convoyLoad(spec.params?.load),spec.params?.waiting===true)),
  ...Object.fromEntries(Object.entries({...REGALIA_ART,...COLOSSUS_PHASE_ART}).map(([id,draw])=>[id,regaliaPainter(draw)])),
  graveBud: (ctx,r,spec) => place(ctx,r,spec,(c,R)=>graveBloom(c,R,P(spec,'fill',1))),
  statusInk, wornFlames, icePrism, currentArcs, woundDrops, toxinBubbles,
  captiveCage,
  disc, blob, carapace, torso, boot, robe, serpentHead,
  skull, ribs, spineTrail, crown,
  hood, tatters, pauldrons,
  eyes, obolEyes, maw, snout, mandibles, horns, ears, tusks, spikes, lodgedSpikes, wings,
  claws, scythe, staff, sword, daggers, trident, mace, axe, shield, bow, musket,
  halo, runes, wisps, flames, emberSparks, lavaCracks, puffMotes, veilSashes, soulGauze, glassFins,
  gourdHead, strawLimbs,
  shell, caps, capDome, gillFrill, fronds, tail, stinger, fins,
  barkPlates, branchArms, stalactites, nestTwigs,
  oozeLobes, fleshFolds, eyeCluster, raptorArms, segmentRings,
  sphincterMaw, haustraFolds, lashFringe, irisEye,
  apron, pack, lantern, helm,
  tentacleRing, orb, pincers, antennae, legs, banner, hammer, book, gem,
  armorPlates, bloatSacs, fillSac, bellowsLung, wickTaper, chains, barbs, whip, keg, crateBox,
  antlers, ramHorns, beak, featherWings, crest, frill, gills,
  trunkNose, scutes, tailFin, eyestalks, mane, egg, cocoon, mask,
  quiver, cape, tailClub,
  sunburst, laurel, censer, tailSpade, crownOfHorns, brand,
  stripes, spots, rhinoHorn, tuftEars, whiskers, shellSpiral, hump,
  icicles, furRuff, breathPuff, warpaint, bandolier, dorsalRidge,
  fangs, plume, beard, tailFeathers, torch, net,
  mawRing, lure, sporeVents, mossPatch, veinweb, polyps, slimeTrail,
  sailfin, warhorn, drape,
  stakeRow, totemPost,
  crystalGrowths, cutPrism, facetReflection, runeCurrent, stoneCourse, roots, stitchSeams, bell, beatPips, chest, memoryCache,
  fenLamp, fenWick, griefStone, territoryProp, pastureCoat, strayTack, collar, harness, saddlebags, muzzle,
  floatingShards,
  shroudWrap, carrionFlies,
  wheels,
  canopicJar, sarcophagusLid,
  cobraHood, fangJaw, coil,
  anchor,
  grapnel, yoke, gulletSac,
  gauntlets, candles,
  spiralEyes, mothWings,
  writheMass, hatchPores,
  howdahRig, mortarMaw,
  trebuchetRig, trebuchetArm, shotHopper,
  // THE SCALD KIT (K1 — the new pieces): the geyserkin's sinter weaponry,
  // the kettle kin's pressure organs, the vaporling's body of steam.
  sinterLance, pressurePack, vaporBody, steamTrail, pressureBladder, spoutOrgan, steamJetLegs, sinterPlates,
};

/** Shared anatomical link for the static portrait and animated foot. */
export function paintWalkLink(ctx: CanvasRenderingContext2D, r: number, spec: WalkPart,
  pal: LookPalette, dx = 0, dy = 0): void {
  if (!spec.hip) return;
  const ramp = rampFor(spec, pal, 'dark'), hip = spec.hip;
  ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha *= spec.alpha ?? 1;
  for (const side of spec.mirror ? [1, -1] : [1]) {
    ctx.beginPath(); ctx.moveTo(hip.x * r, hip.y * r * side);
    ctx.lineTo((spec.x ?? 0) * r + dx, (spec.y ?? 0) * r * side + dy);
    ctx.strokeStyle = ramp.outline; ctx.lineWidth = hip.width * r + 1.2; ctx.stroke();
    ctx.strokeStyle = ramp.base; ctx.lineWidth = hip.width * r; ctx.stroke();
  }
  ctx.restore();
}

/** Paint a look's baked stack (local space, +X = facing, r = body radius). */
export function paintLook(ctx: CanvasRenderingContext2D, r: number,
  look: LookDef, pal: LookPalette): void {
  for (const spec of look.walk?.parts ?? []) {
    paintWalkLink(ctx, r, spec, pal);
    PART_PAINTERS[spec.kind]?.(ctx, r, spec, pal);
  }
  for (const spec of look.parts) {
    const painter = PART_PAINTERS[spec.kind];
    if (painter) painter(ctx, r, spec, pal);
  }
}

/** Paint a look's LIVE parts (call per frame inside the facing rotation). */
export function paintLiveParts(ctx: CanvasRenderingContext2D, r: number,
  look: LookDef, pal: LookPalette, t: number): void {
  if (!look.live) return;
  for (const spec of look.live) {
    const painter = PART_PAINTERS[spec.kind];
    if (painter) painter(ctx, r, spec, pal, t);
  }
}

// ===========================================================================
// THE GLYPH FABRIC — painters as DATA (the Part Forge's substrate).
//
// A GlyphDef is a list of vector ops in body space (unit = R, +X = facing)
// executed by ONE interpreter through the same place() wrapper every
// hand-written painter opens with — so a hand-drawn part inherits the whole
// row-transform fabric (x/y/rot/scale/alpha/mirror), palette-role
// recoloring, material ramps, baking and live animation EXACTLY like a
// shipped kind; paintLook / paintLiveParts / paintTack dispatch it with zero
// edits. The op vocabulary is the measured 80% of the painter corpus (filled
// smoothed polys + paths, discs, arc rings, per-op ±y mirror, role+shade+
// alpha color, px-or-R-relative stroke widths, the outlined() edge); the
// long tail (volume() gradients, expression loops) stays hand-written code.
//
// registerGlyphPart() slots a glyph into PART_PAINTERS at runtime — the
// record is deliberately mutable, and every dispatch site already guards
// unknown kinds — under the workshop's namespace law: only 'custom_' kinds
// may be created or replaced, so a drawn part can never shadow a shipped
// painter (prefix parity with meta/workshop's WORKSHOP_PREFIX is probe-
// pinned; render code deliberately does not import the meta layer).
// ===========================================================================

export interface GlyphOp {
  kind: 'poly' | 'path' | 'disc' | 'ring';
  /** poly/path vertices in R units (+X = facing). */
  pts?: [number, number][];
  /** disc/ring center + radii in R units (ry defaults to rx). */
  x?: number;
  y?: number;
  rx?: number;
  ry?: number;
  /** ring only: arc span in radians (defaults to the full circle). */
  a0?: number;
  a1?: number;
  /** Quadratic midpoint smoothing over the vertices (hand-drawn curves). */
  smooth?: boolean;
  /** Close the vertex loop (poly defaults closed, path defaults open). */
  closed?: boolean;
  /** Palette role (rampFor semantics; explicit color wins), tone nudge
   *  (-1..1 via shade()), and alpha (withAlpha — the house idiom). */
  role?: PaletteRole;
  color?: string;
  shade?: number;
  alpha?: number;
  /** poly/disc FILL by default; path/ring STROKE by default. Width is w px,
   *  or wR × R with the 1px floor — both regimes the painters use. */
  fill?: boolean;
  stroke?: boolean;
  w?: number;
  wR?: number;
  /** The outlined() pass after the fill (the standard part edge). */
  outline?: boolean;
  /** Draw a second y-mirrored pass (the ±side loop fangs/ears use). */
  mirror?: boolean;
  /** Live drift: a sin(t·freq + phase) offset in R units. Animates where a
   *  clock flows (live rows); baked stacks freeze at t = 0 — deterministic. */
  sway?: { ax?: number; ay?: number; freq?: number; phase?: number };
}

export interface GlyphDef {
  ops: GlyphOp[];
}

/** Glyph dials — caps keep a drawn part bake-cheap and save-small. */
export const GLYPH_CFG = {
  maxOps: 128,
  maxPts: 96,
  outlineW: 1.4,   // the outlined() default the corpus uses
  strokeFloor: 1,  // px floor under R-relative widths (Math.max regime)
} as const;

const GLYPH_PREFIX = 'custom_';

function traceGlyphOp(c: CanvasRenderingContext2D, R: number, op: GlyphOp): void {
  c.beginPath();
  if (op.kind === 'disc' || op.kind === 'ring') {
    const rx = Math.abs(op.rx ?? 0.1) * R;
    const ry = Math.abs(op.ry ?? op.rx ?? 0.1) * R;
    c.ellipse((op.x ?? 0) * R, (op.y ?? 0) * R, rx, ry, 0,
      op.kind === 'ring' ? (op.a0 ?? 0) : 0,
      op.kind === 'ring' ? (op.a1 ?? Math.PI * 2) : Math.PI * 2);
    return;
  }
  const pts = (op.pts ?? []).slice(0, GLYPH_CFG.maxPts);
  if (pts.length < 2) return;
  const closed = op.closed ?? op.kind === 'poly';
  if (op.smooth && pts.length > 2) {
    // Quadratic midpoint smoothing: vertices become control points, the
    // curve flows through segment midpoints — hand-clicked points read as
    // drawn strokes, the corpus's quadraticCurveTo idiom.
    const mid = (a: [number, number], b: [number, number]): [number, number] =>
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (closed) {
      const m0 = mid(pts[pts.length - 1], pts[0]);
      c.moveTo(m0[0] * R, m0[1] * R);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const m = mid(p, pts[(i + 1) % pts.length]);
        c.quadraticCurveTo(p[0] * R, p[1] * R, m[0] * R, m[1] * R);
      }
      c.closePath();
    } else {
      c.moveTo(pts[0][0] * R, pts[0][1] * R);
      for (let i = 1; i < pts.length - 1; i++) {
        const p = pts[i];
        const m = mid(p, pts[i + 1]);
        c.quadraticCurveTo(p[0] * R, p[1] * R, m[0] * R, m[1] * R);
      }
      const last = pts[pts.length - 1];
      c.lineTo(last[0] * R, last[1] * R);
    }
  } else {
    c.moveTo(pts[0][0] * R, pts[0][1] * R);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0] * R, pts[i][1] * R);
    if (closed) c.closePath();
  }
}

function drawGlyphOp(c: CanvasRenderingContext2D, R: number, op: GlyphOp,
  spec: PartSpec, pal: LookPalette, t: number | undefined): void {
  // Glyph placement colors/roles tint the unassigned base strokes. Explicit
  // operation accents keep their own bone/metal/glow palette or literal color.
  const ramp = rampFor({ kind: '', color: op.color ?? (op.role ? undefined : spec.color),
    role: op.role ?? spec.role }, pal, 'base');
  const tone = withAlpha(shade(ramp.base, op.shade ?? 0), op.alpha ?? 1);
  const sw = op.sway;
  const dx = sw ? Math.sin((t ?? 0) * (sw.freq ?? 2) + (sw.phase ?? 0)) * (sw.ax ?? 0) * R : 0;
  const dy = sw ? Math.sin((t ?? 0) * (sw.freq ?? 2) + (sw.phase ?? 0)) * (sw.ay ?? 0) * R : 0;
  c.save();
  if (dx || dy) c.translate(dx, dy);
  traceGlyphOp(c, R, op);
  const strokeDefault = op.kind === 'path' || op.kind === 'ring';
  const doFill = op.fill ?? !strokeDefault;
  const doStroke = op.stroke ?? strokeDefault;
  if (doFill) {
    c.fillStyle = tone;
    c.fill();
  }
  if (doStroke) {
    c.strokeStyle = tone;
    c.lineWidth = op.w ?? (op.wR !== undefined
      ? Math.max(GLYPH_CFG.strokeFloor, R * op.wR) : 1);
    c.stroke();
  }
  if (op.outline) outlined(c, ramp, GLYPH_CFG.outlineW);
  c.restore();
}

/** Execute a glyph through the ordinary part plumbing (place() transform +
 *  per-op ±y mirror passes — scale(1,-1) flips arcs consistently, the same
 *  mechanism place() uses for whole-part mirror). */
export function paintGlyph(ctx: CanvasRenderingContext2D, r: number, spec: PartSpec,
  pal: LookPalette, glyph: GlyphDef, t?: number): void {
  place(ctx, r, spec, (c, R) => {
    const len = Math.min(glyph.ops.length, GLYPH_CFG.maxOps);
    for (let i = 0; i < len; i++) {
      const op = glyph.ops[i];
      const passes = op.mirror ? PASS_MIRROR : PASS_SINGLE;
      for (let j = 0; j < passes.length; j++) {
        const m = passes[j];
        c.save();
        if (m < 0) c.scale(1, -1);
        drawGlyphOp(c, R, op, spec, pal, t);
        c.restore();
      }
    }
  });
}

/** Register a hand-drawn part kind (the Part Forge's seam). NAMESPACE LAW:
 *  only 'custom_' kinds may be created or replaced — a drawn part can never
 *  shadow a shipped painter. Returns an error string, or null on success. */
export function registerGlyphPart(kind: string, glyph: GlyphDef): string | null {
  if (!kind.startsWith(GLYPH_PREFIX)) {
    return `glyph part kind must start with '${GLYPH_PREFIX}' (got '${kind || '<empty>'}')`;
  }
  if (!glyph || !Array.isArray(glyph.ops)) return 'glyph needs an ops array';
  const g: GlyphDef = { ops: glyph.ops.slice(0, GLYPH_CFG.maxOps) };
  PART_PAINTERS[kind] = (ctx, r, spec, pal, t) => paintGlyph(ctx, r, spec, pal, g, t);
  return null;
}

/** Un-register a drawn part kind (prefix-guarded like the workshop's
 *  ungraft — shipped painters are untouchable through this seam). Looks
 *  still naming the kind simply skip it (the dispatch guard). */
export function unregisterGlyphPart(kind: string): void {
  if (kind.startsWith(GLYPH_PREFIX)) delete PART_PAINTERS[kind];
}

/** Register a SHIPPED glyph row (data/glyphParts.ts — the promotion home):
 *  any kind name, but collisions REFUSE loudly — a promoted glyph can never
 *  clobber a hand-written painter or another glyph. Boot-time data lane. */
export function registerShippedGlyph(kind: string, glyph: GlyphDef): void {
  if (PART_PAINTERS[kind]) {
    console.warn(`[parts] shipped glyph '${kind}' collides with an existing painter — refused`);
    return;
  }
  const g: GlyphDef = { ops: (glyph.ops ?? []).slice(0, GLYPH_CFG.maxOps) };
  PART_PAINTERS[kind] = (ctx, r, spec, pal, t) => paintGlyph(ctx, r, spec, pal, g, t);
}
