import type { Vec2 } from '../core/math';
import { DAMAGE_TYPES, type DamageType } from '../engine/stats';

export type DamageCadence = 'hit' | 'dot' | 'env';
export type DamageNumberScope = 'all' | 'hero' | 'outgoing' | 'incoming';

export const DAMAGE_NUMBER_SCOPES: readonly {
  id: DamageNumberScope;
  label: string;
  blurb: string;
}[] = [
  {
    id: 'all',
    label: 'ALL',
    blurb: 'Every combat wound: your arts, your companions and minions, and hits taken by your hero.',
  },
  {
    id: 'hero',
    label: 'HERO & INCOMING',
    blurb: 'Your own arts and wounds suffered by your hero, hiding minion and companion damage numbers.',
  },
  {
    id: 'outgoing',
    label: 'OUTGOING ONLY',
    blurb: 'Damage dealt to enemies, hiding incoming numbers over your own hero.',
  },
  {
    id: 'incoming',
    label: 'INCOMING ONLY',
    blurb: 'Only wounds suffered by your hero, hiding outgoing numbers on enemies.',
  },
];

export function sanitizeDamageScope(value: unknown): DamageNumberScope {
  return typeof value === 'string' && DAMAGE_NUMBER_SCOPES.some(s => s.id === value)
    ? (value as DamageNumberScope)
    : 'all';
}

export const DAMAGE_TEXT_CFG = {
  defaultSummed: false,
  defaultScope: 'all' as DamageNumberScope,
  lifeSec: 1.2,
  holdSec: 0.3,
  lift: 22,
  releaseRise: 7,
  totalColor: '#ffffff',
  totalSize: 9,
  sizePercent: { min: 50, max: 200, step: 5, default: 100 },
  /** Skill-aligned damage-type inks (matches VIS_CFG.castReadout.tagColors.palette). */
  palette: {
    physical: '#f4f5f7',
    fire: '#ef6255',
    cold: '#69b7ed',
    lightning: '#ffe14a',
    chaos: '#c45ae0',
  } satisfies Record<DamageType, string>,
  untypedColor: '#d87068',
  sizes: {
    hit: 9,
    crit: 12,
    dot: 8,
    dotCrit: 10,
    secondary: 8.5,
  },
  crit: {
    suffix: '!',
    popSec: 0.14,
    popPeakScale: 1.15,
  },
  incoming: {
    rimColor: 'rgba(176, 26, 38, 0.92)',
    coreColor: 'rgba(16, 4, 8, 0.90)',
    chevronColor: '#ef4d58',
    chevronShadow: 'rgba(12, 3, 6, 0.92)',
    chevronHalfWidth: 3.3,
    chevronDepth: 2.0,
    chevronGap: 2.5,
  },
  shield: {
    rimColor: 'rgba(110, 212, 250, 0.88)',
    coreColor: 'rgba(8, 16, 26, 0.90)',
  },
};

export function damageSizePercent(value: unknown): number {
  const size = DAMAGE_TEXT_CFG.sizePercent;
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(size.min, Math.min(size.max, Math.round(value / size.step) * size.step)) : size.default;
}

const ELEMENT_PRIORITY: readonly DamageType[] = ['fire', 'cold', 'lightning', 'chaos', 'physical'];

/** Resolve the predominant damage type from a typed breakdown (or explicit fallback). */
export function predominantDamageType(
  amounts?: Partial<Record<DamageType | 'untyped', number>>,
  fallback?: DamageType | 'untyped',
): DamageType | 'untyped' | undefined {
  if (amounts) {
    let best: DamageType | 'untyped' | undefined;
    let bestVal = 0;
    for (const type of ELEMENT_PRIORITY) {
      const val = amounts[type];
      if (val !== undefined && val > bestVal) {
        bestVal = val;
        best = type;
      }
    }
    const untyped = amounts.untyped;
    if (untyped !== undefined && untyped > bestVal) {
      bestVal = untyped;
      best = 'untyped';
    }
    if (best) return best;
  }
  return fallback;
}

/** Resolve the canonical UI color for a damage type. */
export function damageTypeColor(
  type: DamageType | 'untyped' | undefined,
  fallback = DAMAGE_TEXT_CFG.palette.physical,
): string {
  if (!type) return fallback;
  if (type === 'untyped') return DAMAGE_TEXT_CFG.untypedColor;
  return DAMAGE_TEXT_CFG.palette[type] ?? fallback;
}

/** Format a numeric damage value according to cadence and critical state (always unsigned except 'env'). */
export function formatDamageNumber(
  amount: number,
  cadence: DamageCadence = 'hit',
  crit = false,
): string {
  const rounded = Math.round(amount);
  if (cadence === 'env') return '-' + rounded;
  return crit ? rounded + DAMAGE_TEXT_CFG.crit.suffix : String(rounded);
}

/** Deterministic horizontal spread (-10..+10 px) that never touches the simulation RNG stream. */
export function deterministicPopupJitter(targetId: number, salt: number): number {
  const h = Math.imul((targetId * 73856093) ^ (salt * 19349663) ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  return ((h & 0xffff) / 0xffff) * 20 - 10;
}

export interface DamageTextInputMeta {
  symbolSource?: string;
  amounts?: Partial<Record<DamageType, number>>;
  type?: DamageType | 'untyped';
  cadence?: DamageCadence;
  crit?: boolean;
  /** True when 100% of this payout was absorbed by Ward / Absorb / Energy Shield (0 life lost). */
  shielded?: boolean;
  /** Struck hero's seat id when `target` is a player seat's actor. */
  targetSeat?: string;
  /** Attacking hero's (or minion owner's) seat id when player-affiliated. */
  ownerSeat?: string;
  /** True when dealt by a minion, construct, or companion rather than the hero directly. */
  minion?: boolean;
  /** True when dealt to an enemy body (for Outgoing scope curation). */
  outgoing?: boolean;
}

export interface DamageTextSummary {
  mixedSymbols?: boolean;
  mixedLane?: boolean;
  symbolSource?: string;
  burst: number;
  target: number;
  total: number;
  count: number;
  at: Vec2;
  /** Host time of this hit, so expiry and burst continuity share the same clock. */
  hitAt?: number;
  /** Optional on older snapshots. Each source has its own visible lifetime. */
  source?: string;
  sourceBurst?: number;
  sourceTotal?: number;
  sourceCount?: number;
  sourceLane?: number;
  /** Individual payout metadata. */
  type?: DamageType | 'untyped';
  cadence?: DamageCadence;
  crit?: boolean;
  shielded?: boolean;
  /** Cumulative burst metadata (target-wide and source-lane) for Summed mode. */
  burstType?: DamageType | 'untyped';
  sourceType?: DamageType | 'untyped';
  burstCadence?: DamageCadence;
  sourceCadence?: DamageCadence;
  burstCrit?: boolean;
  sourceCrit?: boolean;
  burstShielded?: boolean;
  sourceShielded?: boolean;
  /** Per-seat scope curation metadata (client-filtered at draw). */
  targetSeat?: string;
  ownerSeat?: string;
  minion?: boolean;
  sourceMinion?: boolean;
  burstHero?: boolean;
  outgoing?: boolean;
}

export interface DamageTextPopup {
  symbolSource?: string;
  pos: Vec2; text: string; color: string; life: number; maxLife: number; size: number;
  kind?: string;
  damage?: DamageTextSummary;
  /** Render-projected visual flags (populated immutably by damageTextRows, never on World.texts). */
  italic?: boolean;
  crit?: boolean;
  incoming?: boolean;
  shielded?: boolean;
  popScale?: number;
}

type TypeTotals = Partial<Record<DamageType | 'untyped', number>>;

interface Burst {
  symbolSource?: string;
  id: number;
  total: number;
  last: number;
  byType: TypeTotals;
  hasTyped: boolean;
  allDot: boolean;
  anyCrit: boolean;
  allShielded: boolean;
}

interface SourceBurst extends Burst {
  lane: number;
  count: number;
  allMinion: boolean;
}

interface TargetBurst extends Burst {
  count: number;
  anyHero: boolean;
  sources: Map<string, SourceBurst>;
}

function active(row: { last: number }, now: number): boolean {
  return now >= row.last && now - row.last < DAMAGE_TEXT_CFG.lifeSec;
}

function addTypedContribution(
  dest: TypeTotals,
  amount: number,
  meta?: DamageTextInputMeta,
): DamageType | 'untyped' | undefined {
  if (!meta) return undefined;
  if (meta.amounts) {
    let sum = 0;
    for (const t of DAMAGE_TYPES) sum += Math.max(0, meta.amounts[t] ?? 0);
    if (sum > 0) {
      const scale = amount / sum;
      for (const t of DAMAGE_TYPES) {
        const v = meta.amounts[t];
        if (v && v > 0) dest[t] = (dest[t] ?? 0) + v * scale;
      }
      return predominantDamageType(meta.amounts, meta.type);
    }
  }
  if (meta.type) {
    dest[meta.type] = (dest[meta.type] ?? 0) + amount;
    return meta.type;
  }
  return undefined;
}

/** Cumulative snapshots let clients change display modes mid-burst, even after earlier hits expire. */
export class DamageTextBursts {
  private nextBurst = 0;
  private targets = new Map<number, TargetBurst>();

  record(
    target: number,
    amount: number,
    now: number,
    at: Vec2,
    source = 'Hit',
    meta?: DamageTextInputMeta,
  ): DamageTextSummary | undefined {
    if (!Number.isFinite(amount) || amount <= 0) return undefined;
    let row = this.targets.get(target);
    if (!row || !active(row, now)) {
      row = {
        id: ++this.nextBurst, total: 0, count: 0, last: now,
        byType: {}, hasTyped: false, allDot: true, anyCrit: false, allShielded: true,
        anyHero: false, sources: new Map(),
      };
      this.targets.set(target, row);
    }
    let part = row.sources.get(source);
    if (!part || !active(part, now)) {
      const lanes = new Set<number>();
      for (const [name, other] of row.sources) {
        if (active(other, now)) lanes.add(other.lane);
        else row.sources.delete(name);
      }
      let lane = 0;
      while (lanes.has(lane)) lane++;
      part = {
        id: ++this.nextBurst, total: 0, last: now, lane, count: 0,
        byType: {}, hasTyped: false, allDot: true, anyCrit: false, allShielded: true,
        allMinion: true,
      };
      row.sources.set(source, part);
    }

    // An aggregate can name one Art only when every constituent agrees.
    if (!row.count) row.symbolSource=meta?.symbolSource;
    else if (row.symbolSource!==meta?.symbolSource) row.symbolSource=undefined;
    if (!part.count) part.symbolSource=meta?.symbolSource;
    else if (part.symbolSource!==meta?.symbolSource) part.symbolSource=undefined;
    row.total += amount;
    row.count++;
    part.total += amount;
    part.count++;
    row.last = part.last = now;

    const hitType = addTypedContribution(row.byType, amount, meta);
    addTypedContribution(part.byType, amount, meta);
    if (hitType) {
      row.hasTyped = true;
      part.hasTyped = true;
    }

    const cadence = meta?.cadence;
    if (cadence !== 'dot') {
      row.allDot = false;
      part.allDot = false;
    }
    if (meta?.crit) {
      row.anyCrit = true;
      part.anyCrit = true;
    }
    if (!meta?.shielded) {
      row.allShielded = false;
      part.allShielded = false;
    }
    if (meta?.ownerSeat && !meta.minion) {
      row.anyHero = true;
    }
    if (!meta?.minion) {
      part.allMinion = false;
    }

    const summary: DamageTextSummary = {
      burst: row.id,
      target,
      total: row.total,
      count: row.count,
      hitAt: now,
      at: { ...at },
      source,
      ...(meta?.symbolSource ? {symbolSource:meta.symbolSource,
        ...(!row.symbolSource ? {mixedSymbols:true} : {}), ...(!part.symbolSource ? {mixedLane:true} : {})} : {}),
      sourceBurst: part.id,
      sourceTotal: part.total,
      sourceCount: part.count,
      sourceLane: part.lane,
    };

    if (hitType) summary.type = hitType;
    if (cadence && cadence !== 'hit') summary.cadence = cadence;
    if (meta?.crit) summary.crit = true;
    if (meta?.shielded) summary.shielded = true;
    if (row.hasTyped) summary.burstType = predominantDamageType(row.byType);
    if (part.hasTyped) summary.sourceType = predominantDamageType(part.byType);
    if (row.allDot && cadence === 'dot') summary.burstCadence = 'dot';
    if (part.allDot && cadence === 'dot') summary.sourceCadence = 'dot';
    if (row.anyCrit) summary.burstCrit = true;
    if (part.anyCrit) summary.sourceCrit = true;
    if (row.allShielded && meta?.shielded) summary.burstShielded = true;
    if (part.allShielded && meta?.shielded) summary.sourceShielded = true;
    if (meta?.targetSeat) summary.targetSeat = meta.targetSeat;
    if (meta?.ownerSeat) summary.ownerSeat = meta.ownerSeat;
    if (meta?.minion) summary.minion = true;
    if (part.allMinion && meta?.minion) summary.sourceMinion = true;
    if (row.anyHero) summary.burstHero = true;
    if (meta?.outgoing !== undefined) summary.outgoing = meta.outgoing;

    return summary;
  }

  prune(now: number): void {
    for (const [target, row] of this.targets) if (!active(row, now)) this.targets.delete(target);
  }

  clear(): void { this.targets.clear(); }
}
