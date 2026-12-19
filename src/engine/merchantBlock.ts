import type { EssenceCost } from '../data/essences';

/** Transient description, independent of localization, input method and seller. */
export type MerchantBlock =
  | { kind: 'raid' | 'trade' | 'full' | 'service' | 'awakening' | 'proof' | 'odds' }
  | { kind: 'ledger' }
  | { kind: 'cost'; price: EssenceCost; have: number }
  | { kind: 'depth' | 'tier' | 'finds' | 'reserve'; have: number; need: number };
