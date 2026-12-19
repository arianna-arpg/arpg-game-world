import type { KillCtx } from '../engine/killHandlers';
import { CLAIM_SIGNS, claimKey, type ClaimSign } from '../data/claimSigns';
import { worldMoment } from '../data/worldMoments';

/** Use the actual fallen body's footprint and elevation; gossip survives in the news history. */
export function claimAftermath(ctx: KillCtx, sign: ClaimSign, color: string, news?: string): void {
  const style = CLAIM_SIGNS[sign];
  ctx.flash(ctx.actor.pos, Math.max(style.reach,ctx.actor.radius*1.7), color, style.seconds, worldMoment(claimKey(sign)), ctx.actor.tier);
  if (news) ctx.rememberNews?.(news);
}
