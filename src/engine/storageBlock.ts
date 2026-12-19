/** Hover copy remains available. The panel never parses prose to pick a cue. */
export const RELIQUARY_HINT = {
  host: 'Available in your own hosted journey.',
  fallen: 'Unavailable while fallen.',
  cast: 'Finish casting before changing the Reliquary.',
  hot: 'Leave combat before changing the Reliquary.',
  foe: 'Leave combat before changing the Reliquary.',
};

export type ReliquaryBlock = keyof typeof RELIQUARY_HINT;
export interface StorageBlock {
  kind: ReliquaryBlock | 'pack' | 'locker' | 'reserve' | 'board' | 'duplicate' | 'exchange'
    | 'cell' | 'edge' | 'private' | 'account';
  size?: { w: number; h: number };
  /** Portion inside the destination, in cells relative to the grabbed piece. */
  clip?: { left: number; top: number; right: number; bottom: number };
}

/** Exact grid drops have different remedies from a failed first fit. */
export function gridBlock(size: NonNullable<StorageBlock['size']>, x: number, y: number,
  board: { w: number; h: number }): StorageBlock {
  const outside = x < 0 || y < 0 || x + size.w > board.w || y + size.h > board.h;
  if (!outside) return { kind: 'cell', size };
  return { kind: 'edge', size, clip: {
    left: Math.max(0, -x), top: Math.max(0, -y),
    right: Math.min(size.w, board.w - x), bottom: Math.min(size.h, board.h - y),
  } };
}
