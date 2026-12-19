import { defeatKey, defeatSeconds, type BossDefeatForm } from '../data/bossDefeatArt';
import { worldMoment } from '../data/worldMoments';
import type { KillCtx } from './killHandlers';

export function showBossDefeat(ctx: KillCtx, form: BossDefeatForm, news: string, color: string) {
  const { actor } = ctx;
  ctx.flash(actor.pos, actor.radius, color, defeatSeconds[form], worldMoment(defeatKey(form)), actor.tier, { facing: actor.facing });
  ctx.rememberNews?.(news);
}
