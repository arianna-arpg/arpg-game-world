import type { BurstMotif } from './skillVisuals';

/** Local +x is the direction of travel, 10 units = one mark radius. Each
 * shape has a solid silhouette at small sizes and a separate light-facing cut.
 * Flex bends soft material across its axis. Hard surfaces stay rigid. */
interface Cut {
  small: string;
  body: string;
  light: string;
  flex?: number;
}
export const SKILL_MATERIALS: Readonly<Record<Exclude<BurstMotif,'tracks'>, Cut>> = {
  ice: {
    small: 'M-10 0L-3-1-5-6 1-2 12 0 1 2-5 6-3 1Z',
    body: 'M-11 0L-4-2-7-7 1-3 6-5 4-2 12 0 2 3-4 7-3 2Z',
    light: 'M-10 0L1-1 12 0 1 1ZM-6-6L0-1-3-2ZM-3 6L1 0 2 2Z',
  },
  flame: {
    small: 'M-10 0Q-6-7 2-5L12-7Q8-3 4 0Q3 9-10 0Z',
    body: 'M-11 1Q-7-1-9-6Q-6-3-5-5C-1-11 6-3 12-7Q11-3 5 0Q9 0 9 3C3 1 1 12-11 1Z',
    light: 'M-8 1Q-3-4 3-4L-1 0Q2-2 5 0C1 0-2 7-8 1Z', flex: .31,
  },
  cracks: {
    small: 'M-15 1L-7 0-3-4 4 0 11-2 4 2-3-1-7 3Z',
    body: 'M-17 1L-8 0-4-4 3-1 0-9 5-3 11-2 5 2-3-1-5 2 1 9-7 5-9 2Z',
    light: 'M-13 1L-7 0-4-3 4 0 11-2 4 1-4-1-6 2-3 6-8 1Z',
  },
  blades: {
    small: 'M-11 4Q-1-12 13-6Q0-4-5 6Z',
    body: 'M-11 4Q-1-12 13-6Q6-5 3 0L3-3Q-3-1-5 6L-7 4-9 7Z',
    light: 'M-10 4Q-2-10 13-6Q0-6-10 4ZM-7 2L-5 1-5 5Z',
  },
  arcs: {
    small: 'M-4-11Q12 0-4 11Q4 0-4-11Z',
    body: 'M-4-11Q12 0-4 11Q4 0-4-11ZM-9-8Q2 0-9 8Q-3 0-9-8Z',
    light: 'M-4-11Q12 0-4 11Q8 0-4-11ZM-7 0L-4-2-2 0-4 2Z',
  },
  runes: {
    small: 'M-11 0L0-7 11 0 0 7ZM-5 0L0 3 5 0 0-3Z',
    body: 'M-11 0L-2-6 0-10 2-6 11 0 2 6 0 10-2 6ZM-6 0L0 3 6 0 0-3Z',
    light: 'M0-9L1-4 7 0 1-2 0 9-1 2-7 0-1 0Z',
  },
  petals: {
    small: 'M-11 0Q-5-8 11-1Q0 10-11 0Z',
    body: 'M-11 1Q-6-4-7-7L-3-5Q4-8 12-2Q7 3 5 3L6 5Q-5 8-11 1Z',
    light: 'M-10 1L-4 0-5-4-2 0 3-1 2-4 5-1 11-2 0 2-2 5-2 2Z', flex: .17,
  },
  spores: {
    small: 'M-7 7L-5-1Q-10-8-2-7L0 0Q7-7 9 0L5 4Z',
    body: 'M-10 7Q-4 2-5-1C-14-4-5-12-1-6Q1-2-4-1L-5 3 2 0C1-9 13-5 10 1Q8 5 3 2L-2 4C5 2 5 11-1 9L-4 6Z',
    light: 'M-8-4Q-7-9-3-6L-6-3ZM4 0Q4-5 9-2L6 0ZM-2 6L0 4 2 6Z', flex: .11,
  },
  blood: {
    small: 'M-13 1Q10-10 10 0Q10 8-13 1Z',
    body: 'M-13 2C-5 1 6-10 10-3C15 6 3 7-2 5Q-6 3-13 2ZM-10-3Q-2-8-3-4Q-4-2-10-3Z',
    light: 'M-6 1Q5-8 9-3L7-1Q5-4-6 1Z', flex: .12,
  },
  souls: {
    small: 'M-14-5C-1 0 9-12 11 0Q3 13-14-5Z',
    body: 'M-14-6Q-11-2-6-3C1-7 11-8 11 0C11 7 1 9-6 5L0 5Q-13 4-14-6Z',
    light: 'M-12-3C-6 3 3-7 8-3C1-3-5 6-12-3ZM5 1L8-1 8 2 5 3Z', flex: .28,
  },
  rays: {
    small: 'M-12 0L-2-2 1-9 3-2 12 0 3 2 1 9-2 2Z',
    body: 'M-12 0L-2-2 1-9 3-2 12 0 3 2 1 9-2 2Z',
    light: 'M-9 0L0-1 1-5 2-1 10 0 2 1 1 5 0 1Z',
  },
  shields: {
    small: 'M-7-8L3-7 9 0 3 7-7 8-5 0Z',
    body: 'M-7-8Q-2-6 3-8L9 0 3 8Q-2 6-7 8L-5 0Z',
    light: 'M-6-7L3-6 9 0 3 6-6 7 2 4 5 0 2-4ZM-5 0L0-3 3 0 0 3Z',
  },
  teeth: {
    small: 'M-10-6Q-2-8 2-3L12 1Q4 6-7 5Z',
    body: 'M-10-6Q-5-9 0-4Q4 1 12 1Q3 7-7 5L-5 1-9 2Z',
    light: 'M-9-6Q-4-7 0-2L-3-3Q2 3 12 1Q3 5-5-1Z',
  },
  chimes: {
    small: 'M-8 0Q-7-5 0-5L6-9 6 9 0 5Q-7 5-8 0Z',
    body: 'M-8-2Q-6-6 0-5Q4-5 6-9L6 9Q4 5 0 5Q-6 6-8 2ZM7-2Q12 0 7 2Z',
    light: 'M4-6L6-9 6 9 4 6ZM-6-2Q-4-5 1-4L2-2Z', flex:.14,
  },
  sparks: {
    small: 'M-12 1L-3-6-4 0 6-4 4 1 12-1 1 6 2 1-6 4Z',
    body: 'M-12 1L-2-7-3-1 6-4 4 0 12-1 0 7 1 2-7 5-5 0Z',
    light: 'M-10 1L-3-5-5 2 4-2 2 3 11-1 1 5 2 0-6 4-5-1Z', flex:.23,
  },
  steam: {
    small: 'M-11-2Q-6-6 0-3Q6 0 11-3Q7 5 0 1Q-7-3-11-2Z',
    body: 'M-11 0Q-6-5 0-2Q6 1 11-3Q7 5 0 1Q-7-3-11 0ZM-9 6Q-4 1 1 4Q6 7 10 2Q7 10 0 7Q-7 4-9 6ZM-9-5Q-2-11 7-5Q-2-7-9-5Z',
    light: 'M-10 0Q-6-5 0-2Q6 1 11-3Q7 3 0 0Q-7-3-10 0Z', flex:.24,
  },
  facets: {
    small: 'M-11 0L-4-8 5-6 11 0 2 8-6 5Z',
    body: 'M-11 0L-4-8 5-6 11 0 2 8-6 5Z',
    light: 'M-11 0L-4-8 0-1 5-6 11 0 1-1 2 8-2 1Z',
  },
  rigging: {
    small: 'M-11-8L10-8-2 4 3 8-2 10-4 4ZM-5-5L-2 1 4-5Z',
    body: 'M-11-8L10-8 10-5 7-5 0 3 3 8-2 10-4 4-9-5-11-5ZM-6-5L-2 1 4-5Z',
    light: 'M-11-8H10L8-6H-10ZM-5 3L-2 0 1 3-2 6Z',
  },
  filings: {
    small: 'M-10-6L7-2-4-2ZM-10 2L12 0-8 6Z',
    body: 'M-11-7L-1-6 6-3-4-3ZM-10 0L4-2 12 0 4 2ZM-8 7L-3 3 7 3-1 6Z',
    light: 'M-10 0L4-2 12 0ZM-4-5L0-6 6-3ZM-2 4L6 3-1 5Z',
  },
  crescent: {
    small: 'M6-9C-13-13-15 10 6 9Q-7 1 6-9Z',
    body: 'M6-9C-13-13-15 10 6 9Q-7 1 6-9Z',
    light: 'M6-9C-10-11-12 9 6 9C-14 11-13-13 6-9ZM2 0L5-3 7 0 5 3Z',
  },
  stoneChips: {
    small: 'M-11-2L-4-8 6-5 10 2 4 7-8 5Z',
    body: 'M-11-2L-4-8 6-5 10 2 4 7-8 5ZM-8-8L-10-5-12-7ZM7 7L11 4 10 8Z',
    light: 'M-11-2L-4-8 6-5 0 0 9 2-2 1-6-4Z',
  },
};
