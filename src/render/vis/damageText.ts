import {
  DAMAGE_TEXT_CFG as cfg,
  damageTypeColor,
  formatDamageNumber,
  type DamageCadence,
  type DamageNumberScope,
  type DamageTextPopup,
  type DamageTextSummary,
} from '../../world/damageText';

export interface DamageTextViewer {
  scope?: DamageNumberScope;
  seatId?: string;
  heroId?: number;
}

function fadeProgress(t: DamageTextPopup): number {
  const hold = Math.min(cfg.holdSec, t.maxLife / 2);
  return 1 - Math.max(0, Math.min(1, t.life / Math.max(0.001, t.maxLife - hold)));
}

export function damageTextAlpha(t: DamageTextPopup): number {
  const p = fadeProgress(t);
  return 1 - p * p * (3 - 2 * p);
}

function isIncomingToViewer(d: DamageTextSummary, viewer?: DamageTextViewer): boolean {
  if (!viewer) return false;
  if (viewer.seatId && d.targetSeat) return d.targetSeat === viewer.seatId;
  if (viewer.heroId !== undefined) return d.target === viewer.heroId;
  return false;
}

function passesScope(
  d: DamageTextSummary,
  viewer: DamageTextViewer | undefined,
  summed: boolean,
  labels: boolean,
): boolean {
  const scope = viewer?.scope ?? 'all';
  if (scope === 'all') return true;
  const incoming = isIncomingToViewer(d, viewer);
  if (scope === 'incoming') return incoming;
  if (scope === 'outgoing') {
    if (incoming) return false;
    return d.outgoing !== false;
  }
  // scope === 'hero': viewer's own non-minion arts + incoming hits on viewer
  if (incoming) return true;
  if (summed) {
    const isPureMinion = labels ? !!d.sourceMinion : (!d.burstHero && !!d.minion);
    if (isPureMinion) return false;
  } else if (d.minion) {
    return false;
  }
  if (viewer?.seatId && d.ownerSeat && d.ownerSeat !== viewer.seatId) return false;
  return d.outgoing !== false;
}

function critPopScale(t: DamageTextPopup, crit: boolean): number | undefined {
  if (!crit) return undefined;
  const age = t.maxLife - t.life;
  if (!(age >= 0 && age < cfg.crit.popSec)) return undefined;
  const u = age / cfg.crit.popSec;
  const ease = 1 - u * u;
  return 1 + (cfg.crit.popPeakScale - 1) * ease;
}

function needsProjectedFlags(t: DamageTextPopup, viewer?: DamageTextViewer): boolean {
  const d = t.damage;
  if (!d) return false;
  return d.cadence === 'dot' || !!d.crit || !!d.shielded || isIncomingToViewer(d, viewer);
}

/** No renderer-side accumulation. The newest receipt owns each visible total. */
export function damageTextRows(
  texts: readonly DamageTextPopup[],
  summed: boolean,
  labels = false,
  scale = 1,
  viewer?: DamageTextViewer,
): readonly DamageTextPopup[] {
  const scope = viewer?.scope ?? 'all';
  if (!summed && !labels && scale === 1 && scope === 'all' && !texts.some(t => needsProjectedFlags(t, viewer))) {
    return texts;
  }
  const latest = new Map<number, DamageTextPopup>();
  if (summed) {
    for (const text of texts) {
      const d = text.damage;
      if (!d || text.life <= 0) continue;
      if (!passesScope(d, viewer, true, labels)) continue;
      const id = labels ? d.sourceBurst ?? d.burst : d.burst;
      if (d.count >= (latest.get(id)?.damage?.count ?? 0)) latest.set(id, text);
    }
  }
  const rows: DamageTextPopup[] = [];
  for (const t of texts) {
    const d = t.damage;
    if (!d) {
      rows.push(t.kind === 'dmg' && scale !== 1 ? { ...t, size: t.size * scale } : t);
      continue;
    }
    if (!passesScope(d, viewer, summed, labels)) continue;
    const label = labels && d.source ? ' · ' + d.source : '';
    const incoming = isIncomingToViewer(d, viewer);
    if (!summed) {
      const italic = d.cadence === 'dot';
      const crit = !!d.crit;
      const shielded = !!d.shielded;
      const popScale = critPopScale(t, crit);
      rows.push({
        ...t,
        text: t.text + label,
        size: t.size * scale,
        ...(italic ? { italic: true } : {}),
        ...(crit ? { crit: true } : {}),
        ...(incoming ? { incoming: true } : {}),
        ...(shielded ? { shielded: true } : {}),
        ...(popScale !== undefined ? { popScale } : {}),
      });
      continue;
    }
    if (latest.get(labels ? d.sourceBurst ?? d.burst : d.burst) !== t) continue;
    const total = labels ? d.sourceTotal ?? d.total : d.total;
    const count = labels ? d.sourceCount ?? d.count : d.count;
    const effCadence: DamageCadence = (labels ? d.sourceCadence : d.burstCadence) ?? (count === 1 && d.cadence === 'dot' ? 'dot' : 'hit');
    const effCrit = !!(labels ? d.sourceCrit : d.burstCrit) || (count === 1 && !!d.crit);
    const effShielded = !!(labels ? d.sourceShielded : d.burstShielded) || (count === 1 && !!d.shielded);
    const effType = (labels ? d.sourceType : d.burstType) ?? d.type;
    const italic = effCadence === 'dot';
    const baseSize = effCrit ? (italic ? cfg.sizes.dotCrit : cfg.sizes.crit) : cfg.totalSize;
    const size = baseSize * scale;
    const lane = labels ? d.sourceLane ?? 0 : 0;
    const color = effType
      ? damageTypeColor(effType)
      : (count > 1 ? cfg.totalColor : t.color);
    const popScale = critPopScale(t, !!d.crit);
    rows.push({
      ...t,
      text: formatDamageNumber(total, effCadence, effCrit) + label,
      kind: 'dmg',
      size,
      color,
      pos: { x: d.at.x, y: d.at.y - cfg.lift - lane * (size + 3) - fadeProgress(t) * cfg.releaseRise },
      ...(italic ? { italic: true } : {}),
      ...(effCrit ? { crit: true } : {}),
      ...(incoming ? { incoming: true } : {}),
      ...(effShielded ? { shielded: true } : {}),
      ...(popScale !== undefined ? { popScale } : {}),
    });
  }
  return rows;
}
