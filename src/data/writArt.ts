export const WRIT_RIGS = ['wax', 'iron', 'bone', 'bark'] as const;
export type WritRig = typeof WRIT_RIGS[number];
export interface WritToken { rig: WritRig; rank: number; color: string }
export const WRIT_SECONDS = { issue: 2.25, raise: 2.35, expire: 2.35, display: 2.1, track: 2.05, settle: 2.3 };
export type WritBeat = keyof typeof WRIT_SECONDS;
export interface WritNews {
  text: string; color: string; id: string; faction: string; tier: number;
  beat: 'issue' | 'raise' | 'expire' | 'settle';
}
const seals = [1, 2, 3] as const;
function sealCount(rank: number): typeof seals[number] { return rank >= 3 ? 3 : rank >= 2 ? 2 : 1; }
export const writKey = (rig: WritRig, beat: WritBeat, rank: number) => `writ_${rig}_${beat}_${sealCount(rank)}` as const;
export interface WritArt {
  kind: 'writ'; rig: WritRig; beat: WritBeat; rank: number; worn: boolean; upright: boolean; raised: boolean; witnessGap?: number;
}
export const WRIT_MOMENTS = Object.fromEntries(WRIT_RIGS.flatMap(rig =>
  (Object.keys(WRIT_SECONDS) as WritBeat[]).flatMap(beat => seals.map(rank => [
    writKey(rig, beat, rank), { kind: 'writ', rig, beat, rank, worn: beat === 'display', upright: true, raised: true,
      witnessGap: beat === 'issue' || beat === 'raise' || beat === 'expire' ? 22 : undefined },
  ]))
)) as Record<ReturnType<typeof writKey>, WritArt>;
