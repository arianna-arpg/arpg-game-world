import { VOCATIONS, vocationStepKey } from '../data/vocations';
import type { QuestFieldCue } from '../data/questFieldArt';
import type { QuestDef } from '../quests/types';

/** A transient receipt, separate from both the payout and the field art.
 *  A future objective tracker can use the source quest without matching a label. */
export interface Waystar {
  quest: string;
  born: number;
  entry: 'journal' | 'passives';
  /** World-map radians. Zero (east) is a valid bearing. */
  bearing?: number;
  returning?: boolean;
  award?: 'passive' | 'vocation';
  amount: number;
  proof?: QuestFieldCue;
  cargo?: string;
  step: number;
  total: number;
  accent?: string;
}

function mark(q: QuestDef, born: number): Waystar {
  const v = q.vocation ? VOCATIONS[q.vocation] : undefined;
  const step = v ? v.quest.steps.findIndex((_, i) => !!q.reward.ledger?.[vocationStepKey(v.id, i + 1)]) + 1 : 0;
  return {
    quest: q.id, born, entry: 'journal', amount: 0, proof: q.fieldCue,
    cargo: q.collect?.baseId, step, total: v?.quest.steps.length ?? 0, accent: v?.color,
  };
}

function enqueue(queue: Waystar[], sign: Waystar): void {
  queue.push(sign);
  // No HUD consumer in headless simulations.
  if (queue.length > 8) queue.shift();
}

export function queueLodestar(queue: Waystar[], q: QuestDef, born: number,
  route: { bearing: number } | { returning: true }): void {
  enqueue(queue, { ...mark(q,born), ...route });
}

export function queueWaystar(queue: Waystar[], q: QuestDef, born: number, needsReceipt: boolean): void {
  const { passivePoints, vocationPoints } = q.reward;
  if (!passivePoints && !vocationPoints && !needsReceipt) return;
  const sign = mark(q,born);
  if (passivePoints) enqueue(queue, {...sign, entry:'passives', award:'passive', amount:passivePoints});
  if (vocationPoints) enqueue(queue, {...sign, entry:'passives', award:'vocation', amount:vocationPoints});
  if (!passivePoints && !vocationPoints) enqueue(queue, sign);
}
