// ---------------------------------------------------------------------------
// CIRCADIAN ROUTINES & TERRITORIAL WARNING POSTURES — causal living-world AI.
//
// Evaluates creature daily habits (diurnal grazers, crepuscular hunters,
// nocturnal stalkers, ectotherm baskers, rotating camp watches) purely
// functionally from (skyTime, radiance, weather, sheltered, actor.id, hunger)
// with zero timers, zero buffs/statuses, and zero linked objects so seamless
// MassDormancy retires unengaged native cohorts cleanly.
//
// Visual readability follows Show, Don't Tell (DRAWN == TESTED):
//   - SLEEP_TELLS (`source: 'asleep'`) curls & shades sleeping wildlife/campers
//   - TERRITORIAL_TELLS (`source: 'territorial'`) lowers horns & flares amber
//     while an unprovoked territorial beast stands planted and warning in place
// ---------------------------------------------------------------------------

import type { Actor } from './actor';
import { registerExtraDefTells, type TellSpec } from './tells';
import { WATCH_CFG, watchValueOf, type WatchSpec } from './watch';
import { dayCycle, sceneSkyTime, type DayPhase } from '../world/daynight';
import { radianceOf } from '../world/radiance';
import { skyOf, type ZoneDef } from '../data/zones';

export type RoutineId =
  | 'diurnal_grazer'
  | 'crepuscular_hunter'
  | 'nocturnal_stalker'
  | 'ectotherm_basker'
  | 'camp_shift';

export interface RoutineWorldView {
  time: number;
  zone: ZoneDef;
  scene?: { zoneId: string; skyTime?: number } | null;
  sim: { weather: { sample(zone: ZoneDef): { kind: string } | null } };
  radiance?: () => number;
  skyFront?: () => { kind: string } | null;
}

export interface RoutineState {
  asleep: boolean;
  paceMul: number;
  detectMul: number;
  skittishMul: number;
}

export const ROUTINE_CFG = {
  /** Non-negative per-actor clock lead (0..12s) so herds desynchronize sleep/wake
   *  gradually without shifting `world.time = 0` out of the 'day' window. */
  maxJitterSec: 12,
  /** Distance from `aiAnchor` inside which a drowsing creature settles to sleep. */
  sleepHomeRadius: 75,
  /** Recent wound window (sec) during which a roused creature never re-sleeps. */
  wakeAfterHitSec: 10,
  /** Extra reach multiplier against a sleeping body when an intruder creeps slowly. */
  sleepCreepReachMul: 0.55,
  /** Camp-shift night sleep divisor: 1 in N unposted non-leader hands sleep per shift. */
  campSleepMod: 3,
} as const;

/** Curled, hushed slumber dress (`portrait: 0` so bestiary portraits stay awake). */
export const SLEEP_TELLS: TellSpec[] = [
  { source: 'asleep', steps: 1, portrait: 0, channel: { kind: 'scale', amp: -0.09 } },
  { source: 'asleep', steps: 1, portrait: 0, channel: { kind: 'tint', color: '#2b3248', max: 0.34 } },
  { source: 'asleep', steps: 1, portrait: 0, channel: { kind: 'lean', amp: -0.45 } },
];

/** Lowered-horn warning crouch + amber ground-flare before a territorial charge. */
export const TERRITORIAL_TELLS: TellSpec[] = [
  { source: 'territorial', steps: 1, portrait: 0, channel: { kind: 'lean', amp: 0.78 } },
  { source: 'territorial', steps: 1, portrait: 0, channel: { kind: 'glow', color: '#e89a38', max: 0.34 } },
  { source: 'territorial', steps: 1, portrait: 0, channel: { kind: 'scale', amp: 0.08 } },
];

registerExtraDefTells(def => {
  const d = def as { routine?: RoutineId; watch?: WatchSpec };
  const hasSleep = d.routine !== undefined;
  const hasTerritorial = d.watch?.posture === 'territorial';
  if (hasSleep && hasTerritorial) return [...SLEEP_TELLS, ...TERRITORIAL_TELLS];
  if (hasSleep) return SLEEP_TELLS;
  if (hasTerritorial) return TERRITORIAL_TELLS;
  return undefined;
});

/** Resolve sky state across both full `World` and seamless `NativeSceneAIHost`. */
export function skyEnvironmentOf(world: RoutineWorldView): {
  skyTime: number;
  phase: DayPhase;
  sheltered: boolean;
  weatherKind: string | null;
  radiance: number;
} {
  const skyTime = sceneSkyTime(world);
  const sheltered = skyOf(world.zone) === 'sheltered';
  const weatherKind = sheltered
    ? null
    : (world.skyFront ? world.skyFront()?.kind ?? null : world.sim.weather.sample(world.zone)?.kind ?? null);
  const radiance = world.radiance && world.scene?.skyTime === undefined
    ? world.radiance()
    : radianceOf(skyTime, weatherKind, sheltered);
  return { skyTime, phase: dayCycle(skyTime).phase, sheltered, weatherKind, radiance };
}

const routineScratch: RoutineState = {
  asleep: false,
  paceMul: 1,
  detectMul: 1,
  skittishMul: 1,
};

function personalJitterSec(actorId: number): number {
  return ((((actorId * 2654435761) >>> 12) & 1023) / 1023) * ROUTINE_CFG.maxJitterSec;
}

function isForcedAwake(actor: Actor, now: number): boolean {
  if (actor.isMinion() || actor.owner !== undefined || actor.noBounty) return true;
  if (actor.mountId !== undefined || !!actor.riderIds?.length) return true;
  if (actor.aggroed || actor.aiTargetId !== undefined) return true;
  if (now < actor.alertUntil) return true;
  if (actor.aiHitAt >= 0 && now - actor.aiHitAt < ROUTINE_CFG.wakeAfterHitSec) return true;
  if (actor.aiMoraleUntil > now || actor.isPanicked()) return true;
  if (actor.watch && watchValueOf(actor, actor.watch, now) >= WATCH_CFG.rungs.stir) return true;
  return false;
}

/** Evaluate an actor's circadian routine for this tick and sync `actor.aiAsleep`. */
export function evalActorRoutine(
  actor: Actor,
  world: RoutineWorldView,
  routine: RoutineId,
): RoutineState {
  const out = routineScratch;
  out.asleep = false;
  out.paceMul = 1;
  out.detectMul = 1;
  out.skittishMul = 1;

  const env = skyEnvironmentOf(world);
  const forcedAwake = isForcedAwake(actor, world.time);
  const localPhase = dayCycle(env.skyTime + personalJitterSec(actor.id)).phase;
  const hunger = actor.drives.get('hunger');

  if (!env.sheltered) {
    switch (routine) {
      case 'diurnal_grazer': {
        if (localPhase === 'night') {
          if (!forcedAwake) out.asleep = true;
          out.paceMul = forcedAwake ? 1 : 0;
          out.detectMul = forcedAwake ? 0.9 : 0.45;
          out.skittishMul = forcedAwake ? 1 : 0.52;
        } else if (localPhase === 'dusk') {
          out.paceMul = forcedAwake ? 1 : 0.85;
          out.detectMul = 0.88;
          out.skittishMul = 0.88;
        }
        break;
      }
      case 'crepuscular_hunter': {
        if (localPhase === 'dawn' || localPhase === 'dusk') {
          out.paceMul = 1.14;
          out.detectMul = 1.25;
        } else if (localPhase === 'night') {
          const sated = (hunger ?? 0.3) < 0.45;
          if (sated && !forcedAwake) {
            out.asleep = true;
            out.paceMul = 0;
            out.detectMul = 0.48;
          } else {
            out.paceMul = 0.96;
            out.detectMul = 1.08;
          }
        }
        break;
      }
      case 'nocturnal_stalker': {
        if (localPhase === 'night') {
          out.paceMul = 1.1;
          out.detectMul = 1.22;
        } else if (localPhase === 'dusk' || localPhase === 'dawn') {
          out.paceMul = 1.05;
          out.detectMul = 1.12;
        } else if (env.radiance >= 0.80) {
          const starving = (hunger ?? 0) >= 0.78;
          if (!starving && !forcedAwake) {
            out.asleep = true;
            out.paceMul = 0;
            out.detectMul = 0.45;
          } else {
            out.paceMul = 0.88;
            out.detectMul = 0.82;
          }
        }
        break;
      }
      case 'ectotherm_basker': {
        const chillWeather = env.weatherKind === 'snow' || env.weatherKind === 'rain' || env.weatherKind === 'storm';
        if (!chillWeather && env.radiance >= 0.72) {
          out.paceMul = 1.16;
          out.detectMul = 1.15;
        } else if (chillWeather || env.radiance <= 0.35) {
          if (env.radiance <= 0.22 && !forcedAwake) {
            out.asleep = true;
            out.paceMul = 0;
            out.detectMul = 0.45;
            out.skittishMul = 0.55;
          } else {
            out.paceMul = 0.74;
            out.detectMul = 0.78;
            out.skittishMul = 0.8;
          }
        }
        break;
      }
      case 'camp_shift': {
        if (localPhase === 'night' && !forcedAwake) {
          const onDuty = actor.squadLeader || !!actor.postSpec || !!actor.watch
            || !!actor.patrolRoute?.length || actor.patrolFollow !== undefined;
          if (onDuty) {
            out.detectMul = 1.06;
          } else if ((actor.id % ROUTINE_CFG.campSleepMod) === 0) {
            out.asleep = true;
            out.paceMul = 0;
            out.detectMul = 0.48;
          }
        }
        break;
      }
    }
  } else if (routine === 'camp_shift' && localPhase === 'night' && !forcedAwake) {
    // Underground/indoor camps still keep a rotating watch shift by the clock.
    const onDuty = actor.squadLeader || !!actor.postSpec || !!actor.watch
      || !!actor.patrolRoute?.length || actor.patrolFollow !== undefined;
    if (!onDuty && (actor.id % ROUTINE_CFG.campSleepMod) === 0) {
      out.asleep = true;
      out.paceMul = 0;
      out.detectMul = 0.48;
    }
  }

  if (actor.aiAsleep !== out.asleep) {
    actor.aiAsleep = out.asleep;
    actor.tellNextAt = 0;
  }
  return out;
}
