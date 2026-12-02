/** Artist-authored stops, expressed in the units of the input or output. */
export type VisualRange = readonly [number, number];

export function visualFraction(value: number, [low, high]: VisualRange): number {
  if (!Number.isFinite(value) || !(high > low)) return 0;
  return Math.max(0, Math.min(1, (value - low) / (high - low)));
}

export function visualValue([low, high]: VisualRange, fraction: number): number {
  return low + (high - low) * fraction;
}
