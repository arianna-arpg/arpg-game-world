// ---------------------------------------------------------------------------
// TIER 0: TROPISM STEERING — `src/engine/ai/tropism.ts`
//
// Ultra-lightweight (< 4 µs/body) stimulus-gradient steering for oozes, slimes,
// spores, mindless shamblers, and simple constructs. No utility goal scorer,
// no HTN task queue, and no squad blackboard overhead.
//
// Out of combat, samples physical stimuli (blood/wounded bodies, corpses,
// heat/firelight, mana fonts, or combat clamor) on a staggered 0.55s cadence
// and caches the resulting drift vector across intermediate frames. When no
// stimulus gradient is active, returns `false` so empty arenas preserve
// byte-identical baseline idle RNG streams.
// ---------------------------------------------------------------------------

import type { Actor } from '../actor';
import { aiMotorRange } from '../aiRng';
import type { World } from '../world';
import type { CognitiveProfile, TropismStimulus } from './profiles';

export const TROPISM_CFG = {
  sampleCadenceSec: 0.55,
  senseRadiusPx: 420,
  arriveRadiusPx: 38,
  stimulusPace: 0.42,
} as const;

const tropismActorsScratch: Actor[] = [];

function sampleStimulusVector(
  actor: Actor,
  world: World,
  stimuli: readonly TropismStimulus[],
): { dx: number; dy: number; active: boolean } {
  let accX = 0;
  let accY = 0;
  let totalW = 0;
  const r = TROPISM_CFG.senseRadiusPx;

  // 1. Ecological / Affordance signal query when available on the world plane.
  const affordanceBoard = world.affordanceBoard?.();
  if (affordanceBoard) {
    for (let si = 0; si < stimuli.length; si++) {
      const st = stimuli[si];
      const sig = affordanceBoard.strongestStimulusNear(actor.pos.x, actor.pos.y, r, st, actor.tier);
      if (sig) {
        const d = Math.hypot(sig.x - actor.pos.x, sig.y - actor.pos.y);
        if (d > TROPISM_CFG.arriveRadiusPx && d <= r) {
          const w = sig.weight * (1 - d / (r + 60));
          accX += ((sig.x - actor.pos.x) / d) * w;
          accY += ((sig.y - actor.pos.y) / d) * w;
          totalW += w;
        }
      }
    }
  }

  // 2. Direct physical corpse / blood / clamor / mana checks from nearby world state.
  let wantsBlood = false;
  let wantsCorpse = false;
  let wantsClamor = false;
  let wantsMana = false;
  for (let i = 0; i < stimuli.length; i++) {
    const s = stimuli[i];
    if (s === 'blood') wantsBlood = true;
    else if (s === 'corpse') wantsCorpse = true;
    else if (s === 'clamor') wantsClamor = true;
    else if (s === 'mana') wantsMana = true;
  }

  if (wantsCorpse && world.corpses.length > 0) {
    const actorTier = actor.tier ?? 0;
    for (let i = 0; i < world.corpses.length; i++) {
      const c = world.corpses[i];
      if (c.remaining <= 0 || (c.tier ?? 0) !== actorTier) continue;
      const dx = c.pos.x - actor.pos.x;
      const dy = c.pos.y - actor.pos.y;
      const d = Math.hypot(dx, dy);
      if (d > TROPISM_CFG.arriveRadiusPx && d <= r) {
        const w = 1.15 * (1 - d / r);
        accX += (dx / d) * w;
        accY += (dy / d) * w;
        totalW += w;
      }
    }
  }

  if (wantsBlood || wantsClamor) {
    const near = world.actorsNear(actor.pos.x, actor.pos.y, r, tropismActorsScratch);
    for (let i = 0; i < near.length; i++) {
      const o = near[i];
      if (o === actor || o.dead || o.passive || o.tier !== actor.tier) continue;
      const dx = o.pos.x - actor.pos.x;
      const dy = o.pos.y - actor.pos.y;
      const d = Math.hypot(dx, dy);
      if (d <= TROPISM_CFG.arriveRadiusPx || d > r) continue;
      let w = 0;
      if (wantsBlood && o.team !== actor.team && o.life < o.maxLife() * 0.85) {
        w += 1.1 * (1 - o.life / Math.max(1, o.maxLife()));
      }
      if (wantsClamor && (o.casting || o.useLock > 0) && o.team !== actor.team) {
        w += 0.85;
      }
      if (w > 0) {
        const falloff = 1 - d / r;
        accX += (dx / d) * w * falloff;
        accY += (dy / d) * w * falloff;
        totalW += w * falloff;
      }
    }
  }

  if (wantsMana && world.fonts.length > 0) {
    for (let i = 0; i < world.fonts.length; i++) {
      const f = world.fonts[i];
      const dx = f.pos.x - actor.pos.x;
      const dy = f.pos.y - actor.pos.y;
      const d = Math.hypot(dx, dy);
      if (d > TROPISM_CFG.arriveRadiusPx && d <= r) {
        const w = 0.9 * (1 - d / r);
        accX += (dx / d) * w;
        accY += (dy / d) * w;
        totalW += w;
      }
    }
  }

  if (totalW <= 0.05) return { dx: 0, dy: 0, active: false };
  const len = Math.hypot(accX, accY);
  if (len <= 1e-4) return { dx: 0, dy: 0, active: false };
  return { dx: accX / len, dy: accY / len, active: true };
}

/** Execute Tier-0 out-of-combat stimulus tropism. Returns `true` only when a
 *  physical stimulus vector is actively drawing the body. */
export function evaluateTropismIdle(
  actor: Actor,
  world: World,
  profile: CognitiveProfile,
  steerFn: (a: Actor, w: World, dx: number, dy: number, dt: number) => void,
  dt: number,
  paceMul = 1,
): boolean {
  if (actor.isMinion() || actor.anchoredImmobile || actor.aiAsleep) return false;
  let state = actor.aiTropismState;
  if (state) state.timer -= dt;
  if (!state || state.timer <= 0) {
    const jitter = aiMotorRange(actor, world, -0.1, 0.12);
    const nextTimer = Math.max(0.15, TROPISM_CFG.sampleCadenceSec + jitter);
    const stim = sampleStimulusVector(actor, world, profile.tropismStimuli);
    state = actor.aiTropismState = stim.active
      ? { dx: stim.dx, dy: stim.dy, pace: TROPISM_CFG.stimulusPace, timer: nextTimer }
      : { dx: 0, dy: 0, pace: 0, timer: nextTimer };
  }

  if (state.pace <= 0 || (state.dx === 0 && state.dy === 0)) {
    return false;
  }
  actor.facing = Math.atan2(state.dy, state.dx);
  steerFn(actor, world, state.dx, state.dy, dt * state.pace * paceMul);
  return true;
}
