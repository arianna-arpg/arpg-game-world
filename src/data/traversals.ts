// ---------------------------------------------------------------------------
// TRAVERSAL KINDS — the data half of the traversal fabric (engine/traversal.ts).
//
// Each row is one vertical crossing's whole feel: phase timings, the veil
// that hides the zone swap, how the body leaves its shadow, streaks, landing
// status. A new way up or down anywhere in the game is one row here — no
// engine edits.
//
// Side-effect module: import it wherever content registries must exist
// (main.ts, sim/arena.ts, balance/genqa.ts, data/validate.ts).
// ---------------------------------------------------------------------------

import { registerTraversal } from '../engine/traversal';

/** SKY LAUNCH — an Aetherial geyser takes you. The ground trembles, the spout
 *  gathers, and the hero is hurled UP toward the camera: the body swells, the
 *  shadow shrinks to a pin on the abandoned ground, cloud-wisps streak
 *  downward past the view, and the world whites out as you punch through the
 *  deck. The veil clears on cloud-stuff underfoot and the launch's uplift
 *  clings to your heels for a few strides. */
registerTraversal({
  id: 'sky_launch',
  departure: 'geyser',
  windup: 1.1,
  rise: 1.35,
  land: 1.0,
  veil: '#eef3fb',
  veilPeak: 1,
  scaleTo: 2.6,
  lift: 46,
  streaks: { count: 26, color: '#ffffff', dir: 1 },
  shake: 7,
  status: { id: 'windswept' },
  text: 'the geyser takes you…',
  textColor: '#9fd8ff',
});

/** FIRMAMENT ASCENT — the ascendant gate takes you the rest of the way. The
 *  same upward hurl as the geyser but STEADIER: a longer, calmer rise, the
 *  white-gold of the sanctum instead of raw spray, barely a tremor — the
 *  body is being RECEIVED, not thrown, condensing into a more stabilized
 *  cloud-form as it climbs. The swap behind the veil is enterDimension, so
 *  the veil clears on the Firmament's heart: this row is WHY the player
 *  stands at the realm's center rather than popping into existence there
 *  (DimensionEntry.traversal on the aetherial row). */
registerTraversal({
  id: 'firmament_ascent',
  departure: 'ascent',
  windup: 0.9,
  rise: 1.6,
  land: 1.1,
  veil: '#f6f1e2',
  veilPeak: 1,
  scaleTo: 2.4,
  lift: 52,
  streaks: { count: 30, color: '#ffe9a8', dir: 1 },
  shake: 3.5,
  status: { id: 'windswept' },
  text: 'the Firmament receives you…',
  textColor: '#ffe9a8',
});

/** SKY FALL — the cloud gives way. A blink of teetering, then the body drops
 *  AWAY from the camera, tumbling, wisps rushing upward past the view; the
 *  white swallows you and clears on the land you once launched from — knees
 *  bent, winded, alive. The clouds are kind; the spec's fall damage (if any)
 *  is the zone's own CollapseSpec, not this row. */
registerTraversal({
  id: 'sky_fall',
  departure: 'cloudfall',
  windup: 0.25,
  rise: 1.1,
  land: 0.9,
  veil: '#eef3fb',
  veilPeak: 1,
  scaleTo: 0.34,
  lift: -30,
  spin: 3.6,
  streaks: { count: 22, color: '#ffffff', dir: -1 },
  status: { id: 'winded' },
  text: 'the cloud gives way!',
  textColor: '#c8d4ea',
});

/** CHASM FALL — the sky fall's dark sibling (the pitfall fabric's descend):
 *  the lip lets go and the body drops away from the camera into the pit's
 *  own night — tumbling, pale dust and rim-grit rushing UP past the view,
 *  the world going to black instead of white — and the veil clears one
 *  stratum down, in the hollow the pit was always the mouth of. Knees bent,
 *  winded, alive; the landing toll is the zone's pitfall policy (or
 *  PIT_CFG.fallDamage), never this row. */
registerTraversal({
  id: 'chasm_fall',
  departure: 'chasm',
  windup: 0.22,
  rise: 1.05,
  land: 0.9,
  veil: '#08060a',
  veilPeak: 1,
  scaleTo: 0.3,
  lift: -34,
  spin: 3.2,
  streaks: { count: 18, color: '#8d8672', dir: -1 },
  shake: 3,
  status: { id: 'winded' },
  text: 'the lip gives way!',
  textColor: '#b8a888',
});
