import type { BountyPayLane, BountyReceipt } from '../data/bountyboard';
import type { ContractMark } from '../data/contractArt';

export interface SlateSignal {
  action: 'take' | 'forfeit' | 'pin' | 'release' | 'paid' | 'failed'
    | 'busy' | 'vanished' | 'barred' | 'reprice' | 'broken' | 'doused' | 'unowned' | 'full' | 'unfinished';
  id: string;
  boardId: string;
  mark: ContractMark;
  lane: BountyPayLane;
  pins: number;
  choice: boolean;
  receipt?: BountyReceipt;
}
