import type { BearingArt } from '../data/wayfinding';

/** A receipt belongs to the seat that used the counter. Bearings are
 * screen-space radians from east, positive toward the bottom of the map. */
export type QuaySignal =
  | { kind: 'chart'; mark: BearingArt; angle: number }
  | { kind: 'short'; mark: BearingArt; price: number; carried: number }
  | { kind: 'pier'; angle: number }
  | { kind: 'alone' | 'dry'; pitch: number }
  | { kind: 'writs'; targets: readonly string[] }
  | { kind: 'quiet' | 'barred' };

/** Preserve the sentence as metadata for inspection and access tools.
 * Rendering never interprets the localized string. */
export interface CounterInvitation {
  pos: { x: number; y: number };
  text: string;
  mark: 'salvage' | 'oracle' | 'return' | 'collect' | 'shelf' | 'read';
  progress: number;
}
