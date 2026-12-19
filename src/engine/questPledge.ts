/** The UI chooses the surface. No caption or item name drives the art. */
export type QuestPledge =
  | { kind: 'pack' | 'imbue'; base: string }
  | { kind: 'rest'; remaining: number };
