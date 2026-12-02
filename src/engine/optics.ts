// ---------------------------------------------------------------------------
// GLASSWORKS OF THE SPECULUM — Catoptric & Dioptric Optics (Pure Leaf)
//
// Optical Apparatuses (Silvered Speculums, Achromatic Prisms, and Burning
// Condensers) stand on the battlefield as constructs carrying an `OpticSpec`.
// Friendly beams (narrow spell cones / `beamFx` rays) and projectiles striking
// an Optical Apparatus are reflected toward priority targets around corners,
// dispersed into multi-ray fans, or condensed with amplified reach and Focal
// Flares — and all active Apparatuses answer `Focal Convergence` simultaneously.
// ---------------------------------------------------------------------------

export type OpticKind = 'speculum' | 'prism' | 'lens';

export interface OpticSpec {
  kind: OpticKind;
  /** Damage multiplier applied to beams, projectiles, and ambient glints routed through this apparatus. */
  gain: number;
  /** Target acquisition & ambient glint reach (default OPTIC_CFG.aimRadius). */
  aimRadius?: number;
  /** Base number of outgoing rays/bolts emitted (default 1 for speculum/lens, 3 for prism). */
  splitCount?: number;
  /** Angular spacing (radians) between dispersed rays when splitCount + opticSplitCount > 1. */
  spreadRad?: number;
  /** Outgoing beam/flight range multiplier (default 1). */
  rangeMult?: number;
  /** Innate AoE flare damage fraction around the apparatus when triggered (default 0; stacked with opticFlareDamage). */
  flareScale?: number;
  /** Base radius of the AoE aperture flare around the apparatus (default OPTIC_CFG.flareRadius). */
  flareRadius?: number;
}

export const OPTIC_CFG = {
  /** Base maximum number of distinct Optical Apparatuses one beam or projectile can chain across. */
  defaultBounces: 2,
  /** Extra capture padding around an Optical Apparatus's body radius so aiming into mirrors feels crisp. */
  touchPad: 20,
  /** Default auto-aim / glint reach for Optical Apparatuses. */
  aimRadius: 420,
  /** Default aperture flare radius around an Optical Apparatus. */
  flareRadius: 62,
  /**Default angular step (radians) for multi-ray dispersion. */
  spreadRad: 0.34,
} as const;

/** Compute `count` evenly centered ray angles around `centerAngle` with spacing `spreadRad`. */
export function opticFanAngles(centerAngle: number, count: number, spreadRad: number = OPTIC_CFG.spreadRad): number[] {
  const n = Math.max(1, Math.round(count));
  if (n === 1) return [centerAngle];
  const out: number[] = [];
  const half = (n - 1) / 2;
  for (let i = 0; i < n; i++) {
    out.push(centerAngle + (i - half) * spreadRad);
  }
  return out;
}
