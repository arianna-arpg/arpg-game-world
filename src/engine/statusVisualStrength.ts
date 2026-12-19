import { visualFraction, type VisualRange } from '../core/visualRange';
import type { ActiveStatus } from './status';

export interface StatusVisualResponse {
  source: 'potency' | 'applicationDamageShare' | 'stacks' | 'bankFraction' | (string & {});
  input: VisualRange;
  /** Multipliers on the chosen appearance, including cosmetic overrides. */
  opacity?: VisualRange;
  size?: VisualRange;
  count?: VisualRange;
  screen?: VisualRange;
}

type Signal = (status: Readonly<ActiveStatus>) => number | undefined;
const signals = new Map<string, Signal>([
  ['potency', s => s.power ?? 1],
  // Linear paint over a quadratic recovery. Timed Arts have no contact signal.
  ['footing', s => s.footing === undefined ? undefined : Math.sqrt(s.footing)],
  ['stacks', s => s.stacks],
  ['bankFraction', s => s.bankFrac ?? 0],
  ['applicationDamageShare', s => s.visualBasis && s.visualBasis.life > 0
    ? s.dps * s.stacks * s.visualBasis.duration / s.visualBasis.life : undefined],
]);

/** Content packages can expose a pure derived quantity under a namespaced key.
 * Profiles reference the key as data. A peer can draw the host's resolved level. */
export function registerStatusVisualSignal(id: string, read: Signal): void {
  signals.set(id, read);
}

// The same bounded levels drive the native painter, the client and its cache.
export const VISUAL_STEPS = 32;
export function statusVisualStep(s: ActiveStatus, response?: StatusVisualResponse): number | undefined {
  if (!response) return;
  if (s.visualStep !== undefined)
    return Number.isFinite(s.visualStep) ? Math.max(0, Math.min(VISUAL_STEPS, Math.floor(s.visualStep))) : undefined;
  const value = signals.get(response.source)?.(s);
  if (value === undefined || !Number.isFinite(value)) return;
  // Reserve the final level for applications that actually reach the high stop.
  return Math.floor(visualFraction(value, response.input) * VISUAL_STEPS);
}
