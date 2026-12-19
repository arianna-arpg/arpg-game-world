// ---------------------------------------------------------------------------
// PARTY TRANSIT & GATHER LAW (1–4P Local Co-op + Online Co-op)
//
// Governs discrete world transitions (bounded zone exits, cave/sidezone mouths,
// and realm gates) as well as shared world interactions (arena ward seals,
// holdfast toll keepers):
//
//   • Solo (≤1 living human seat): returns `baseDwell` untouched with zero
//     pips — 100% byte-identical to classic single-player.
//   • Co-op (2+ living human seats): ANY living, non-downed, idle, un-pushed
//     human seat (`!seat.merc`) can initiate a transition.
//   • When all living human teammates stand within `gatherRadius` of the
//     threshold, the transition completes at normal speed (`baseDwell`, ~0.5s).
//   • When teammates are split across the zone, the dwell stretches to
//     `splitDwellSec` (2.4s) and renders per-seat visual gather pips on the
//     world ring (SHOW, DON'T TELL — filled pip = gathered, hollow = distant),
//     completing immediately the moment distant teammates step close.
//   • Seamless-ready: continuous terrain streaming uses no exit dwell, while
//     discrete caves, sidezones, realm gates, and bounded exits automatically
//     uphold party gather.
// ---------------------------------------------------------------------------

import { couchPlayerInfo } from '../data/couch';
import type { Seat } from './world';

export const PARTY_TRANSIT_CFG = {
  /** World-unit radius around a portal/mouth/gate within which teammates count as gathered. */
  gatherRadius: 260,
  /** Extended dwell seconds when ≥1 living human teammate is still outside gatherRadius. */
  splitDwellSec: 2.4,
} as const;

export interface PartyGatherPip {
  color: string;
  near: boolean;
}

export interface PartyGatherEval {
  requiredSec: number;
  gathered: boolean;
  pips?: PartyGatherPip[];
}

/** Human party seats eligible to trigger portals, caves, realm gates, and seals
 *  (excludes hired AI mercenaries; keeps localSeat first for solo invariance). */
export function humanTransitSeats(seats: readonly Seat[]): Seat[] {
  const out: Seat[] = [];
  for (let i = 0; i < seats.length; i++) {
    const s = seats[i];
    if (!s.merc) out.push(s);
  }
  return out;
}

/** Compute the required dwell duration and visual per-seat gather pips for a
 *  party-wide threshold at `targetPos`. */
export function evaluatePartyGather(
  seats: readonly Seat[],
  targetPos: { x: number; y: number },
  baseDwell: number,
): PartyGatherEval {
  const humans = humanTransitSeats(seats);
  const living = humans.filter(s => !s.actor.dead && !s.actor.downed);
  if (living.length <= 1) {
    return { requiredSec: baseDwell, gathered: true };
  }

  const hasCouch = seats.some(s => !!s.couch);
  const hostId = seats[0]?.id;
  const r = PARTY_TRANSIT_CFG.gatherRadius;
  let allNear = true;
  const pips: PartyGatherPip[] = [];

  for (let i = 0; i < living.length; i++) {
    const s = living[i];
    const d = Math.hypot(s.actor.pos.x - targetPos.x, s.actor.pos.y - targetPos.y);
    const near = d <= r;
    if (!near) allNear = false;
    const color = s.couch?.playerNum
      ? couchPlayerInfo(s.couch.playerNum).color
      : (hasCouch && s.id === hostId)
        ? couchPlayerInfo(1).color
        : s.meta.classDef.color;
    pips.push({ color, near });
  }

  return {
    requiredSec: allNear ? baseDwell : Math.max(baseDwell, PARTY_TRANSIT_CFG.splitDwellSec),
    gathered: allNear,
    pips,
  };
}
