import type { UnfoldSpec } from '../engine/tellMotion';
import type { FRACTURE_PHASE_GLYPHS } from './fracturePhaseGlyphs';
import type { FRACTURE_STANCE_GLYPHS } from './fractureStanceGlyphs';

type FracturePart = keyof typeof FRACTURE_PHASE_GLYPHS | keyof typeof FRACTURE_STANCE_GLYPHS;
const unfold = (openSec: number, closeSec: number, foldedX: number, foldedY: number, pivotX: number): UnfoldSpec =>
  ({openSec, closeSec, foldedX, foldedY, pivotX});

export const FRACTURE_PURSUIT_WINDUP = .46;

// The iris stretches along the facing axis, shells open across it, and the core seats from its center.
const motion = {
  seerSlipstream: unfold(0.2, 0.18, 0.25, 0.76, 0.44),
  vanguardVanes: unfold(0.38, 0.22, 0.85, 0.16, 0.15),
  horrorGape: unfold(0.23, 0.22, 0.57, 0.2, 0.42),
  tyrantShears: unfold(0.26, 0.21, 0.2, 0.83, 0),
  sovereignFork: unfold(0.22, 0.19, 0.21, 0.6, 0.25),
  hellionExhaust: unfold(0.19, 0.23, 0.14, 0.8, -0.42),
  riftMantle: unfold(0.34, 0.22, 0.88, 0.2, -0.24),
  rimeSails: unfold(0.4, 0.24, 0.72, 0.12, -0.2),
  sternumMaw: unfold(0.34, 0.22, 0.85, 0.08, 0.02),
  leyHeart: unfold(0.32, 0.22, 0.26, 0.26, 0),
  prismSight: unfold(0.36, 0.2, 0.13, 0.84, -0.52),
  unwovenLattice: unfold(0.43, 0.26, 0.28, 0.24, 0.1),
  riftCrust: unfold(0.34, 0.22, 0.5, 0.22, -0.35),
  brimstoneMortars: unfold(0.37, 0.23, 0.38, 0.18, 0.05),
  forgeBellows: unfold(0.33, 0.22, 0.32, 0.66, -0.65),
} satisfies Record<FracturePart, UnfoldSpec>;

export const fracturePart = (kind: FracturePart) => ({kind, unfold:motion[kind]});
