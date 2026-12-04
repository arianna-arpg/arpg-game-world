import type { DamageType } from './stats';
import type { WoundPools } from './damage';

/** Keep the combat clock, including pauses, and bound both sustained tick traffic and the wire payload. */
export const RECAP = { seconds: 8, intervals: 8, capacity: 1024, timelineRows: 18, sourceRows: 5, effectsPerGroup: 4 } as const;

export interface DefenseAmounts { incoming: number; through: number }
/** Observed at the typed defense step. Weight is the type's wound just before shared modifiers/pools. */
export interface DefenseReading extends DefenseAmounts { type: DamageType; weight: number }

export interface WoundCause {
  effect: string;
  skillId?: string;
  source?: string;
  type?: DamageType;
  mixed?: boolean;
  otherTypes?: DamageType[];
  periodic?: boolean;
  crit?: boolean;
  culled?: boolean;
}

export interface RecapWound extends WoundCause {
  at: number;
  before: number;
  after: number;
  life: number;
  shield: number;
  blocked: number;
  mana: number;
  deferred: number;
  overkill?: number;
  readings?: DefenseReading[];
  beforePools?: number;
}
export interface RecapRow extends RecapWound { count: number }
interface Loss { life: number; shield: number }
export interface RecapEffect extends Loss {
  effect: string; source?: string; skillId?: string; count: number; mana: number; blocked: number; deferred: number;
}
export interface SourceContribution extends RecapGroup { index: number; count: number; defense?: DefenseAmounts & { measured: number } }
export interface RecapBucket extends RecapGroup { contributors: SourceContribution[]; typeContributors?: SourceContribution[] }
export interface RecapGroup extends Loss {
  detail?: { count: number; mana: number; blocked: number; deferred: number; types: DamageType[]; effects: RecapEffect[]; omittedEffects: number;
    defense?: DefenseAmounts & { measured: number }; apportioned?: boolean };
}
export interface RecapSource extends RecapGroup { label: string; remainder?: boolean }
export interface DeathRecap {
  at: number;
  final?: RecapWound;
  killer?: string;
  terminalEffect?: string;
  defenses?: { maxLife: number; armor: number; resists: Partial<Record<DamageType, number>> };
  sources: RecapSource[];
  damageTypes?: RecapSource[];
  /** Old hosts can send source totals and the short log without a chart. */
  chart?: { seconds: number; buckets: RecapBucket[]; incompleteThrough?: number; fatalBucket?: number };
  timeline: RecapRow[];
  totalLife: number;
  totalShield: number;
  omittedRows: number;
  clipped: boolean;
}

export const poolLoss = (row: Loss): number => row.life + row.shield;

function groupWounds(wounds: readonly RecapWound[], indexOf: (wound: RecapWound) => number): Map<number, RecapWound[]> {
  const groups = new Map<number, RecapWound[]>();
  for (const wound of wounds) {
    const index = indexOf(wound);
    const rows = groups.get(index);
    if (rows) rows.push(wound);
    else groups.set(index, [wound]);
  }
  return groups;
}

function summarize(wounds: readonly RecapWound[]): RecapGroup {
  const effects = new Map<string, RecapEffect>();
  const types = new Set<DamageType>();
  let life = 0, shield = 0, mana = 0, blocked = 0, deferred = 0;
  let incoming = 0, through = 0, measured = 0;
  for (const w of wounds) {
    life += w.life;
    shield += w.shield;
    mana += w.mana;
    blocked += w.blocked;
    deferred += w.deferred;
    if (w.readings?.length) {
      measured++;
      for (const r of w.readings) { incoming += r.incoming; through += r.through; }
    }
    if (w.type) types.add(w.type);
    if (w.otherTypes) for (const type of w.otherTypes) types.add(type);
    const key = JSON.stringify([w.source, w.effect, w.skillId]);
    const effect = effects.get(key) ?? { source: w.source, effect: w.effect, skillId: w.skillId,
      life: 0, shield: 0, mana: 0, blocked: 0, deferred: 0, count: 0 };
    effect.life += w.life;
    effect.shield += w.shield;
    effect.mana += w.mana;
    effect.blocked += w.blocked;
    effect.deferred += w.deferred;
    effect.count++;
    effects.set(key, effect);
  }
  const ranked = [...effects.values()].sort((a, b) => poolLoss(b) - poolLoss(a) || b.count - a.count);
  return { life, shield, detail: { count: wounds.length, mana, blocked, deferred, types: [...types],
    effects: ranked.slice(0, RECAP.effectsPerGroup), omittedEffects: Math.max(0, ranked.length - RECAP.effectsPerGroup),
    defense: measured ? { incoming, through, measured } : undefined } };
}

/** Mixed hits spend one shared pool. Attribute that cost by the mix that actually reached it. */
function groupDamageTypes(wounds: readonly RecapWound[]) {
  const groups = new Map<DamageType | undefined, RecapWound[]>();
  const apportioned = new Set<RecapWound>();
  function summarizeType(rows: readonly RecapWound[], type?: DamageType): RecapGroup {
    const group = summarize(rows);
    const detail = group.detail!;
    detail.types = type ? [type] : [];
    if (rows.some(w => apportioned.has(w))) detail.apportioned = true;
    return group;
  }
  function add(type: DamageType | undefined, wound: RecapWound): void {
    const group = groups.get(type);
    if (group) group.push(wound);
    else groups.set(type, [wound]);
  }
  for (const w of wounds) {
    if (!w.readings || w.readings.length <= 1) {
      add(w.readings?.[0]?.type ?? (w.mixed ? undefined : w.type), w);
      continue;
    }
    const total = w.readings.reduce((sum, r) => sum + r.weight, 0);
    for (const r of w.readings) {
      const share = total > 0 ? r.weight / total : 0;
      const part = { ...w, type: r.type, mixed: false, otherTypes: undefined, readings: [r],
        life: w.life * share, shield: w.shield * share, mana: w.mana * share, blocked: w.blocked * share, deferred: w.deferred * share };
      add(r.type, part);
      if (share > 0 && share < 1) apportioned.add(part);
    }
    if (!total && (poolLoss(w) || w.mana || w.deferred || w.blocked))
      add(undefined, { ...w, readings: undefined, type: undefined, otherTypes: undefined });
  }
  return [...groups].map(([type, rows]) => {
    const group = summarizeType(rows, type);
    const label = type ? type[0].toUpperCase() + type.slice(1) : 'Unattributed';
    return { source: { label, ...group }, rows, summarizeInterval: (interval: RecapWound[]) => summarizeType(interval, type) };
  }).sort((a, b) => poolLoss(b.source) - poolLoss(a.source));
}

/** One journal per hero body. Freeze at the down, even when the rest of the party survives longer. */
export class WoundHistory {
  private wounds: RecapWound[] = [];
  private next = 0;
  private evictedAt = -Infinity;
  recap?: DeathRecap;

  constructor(private readonly now: () => number) {}

  reset(): void {
    this.wounds.length = 0;
    this.next = 0;
    this.evictedAt = -Infinity;
    this.recap = undefined;
  }

  record(before: number, after: number, cause: WoundCause, pools?: WoundPools & { blockedAmount?: number }): void {
    if (this.recap || before <= 0) return;
    const life = Math.max(0, before - Math.max(0, after));
    const shield = pools?.shieldDealt ?? 0, blocked = pools?.blockedAmount ?? 0;
    const mana = pools?.manaPaid ?? 0, deferred = pools?.deferred ?? 0;
    if (!(life > 0 || shield > 0 || blocked > 0 || mana > 0 || deferred > 0 || pools?.readings?.length)) return;
    if (this.wounds.length === RECAP.capacity) this.evictedAt = this.wounds[this.next].at;
    this.wounds[this.next] = { ...cause, at: this.now(), before, after: Math.max(0, after), life, shield, blocked, mana, deferred,
      overkill: after < 0 ? -after : undefined, readings: pools?.readings, beforePools: pools?.beforePools };
    this.next = (this.next + 1) % RECAP.capacity;
  }

  finish(lifeAtDeath: number, killer?: string, terminalEffect?: string): DeathRecap {
    if (this.recap) return this.recap;
    const at = this.now();
    const start = at - RECAP.seconds;
    const recent: RecapWound[] = [];
    const offset = this.wounds.length === RECAP.capacity ? this.next : 0;
    for (let i = 0; i < this.wounds.length; i++) {
      const wound = this.wounds[(offset + i) % this.wounds.length];
      if (wound.at >= start) recent.push(wound);
    }
    const last = recent[recent.length - 1];
    const final = !terminalEffect && lifeAtDeath <= 0 && last?.after === 0 ? last : undefined;
    const sourceOf = (w: RecapWound) => w.source ?? (w === final ? killer : undefined) ?? w.effect;
    const bySource = new Map<string, RecapWound[]>();
    const buckets = Array.from({ length: RECAP.intervals }, (): RecapWound[] => []);
    const bucketOf = (time: number) => Math.min(buckets.length - 1, Math.max(0, Math.floor((time - start) / RECAP.seconds * buckets.length)));
    const timeline: RecapRow[] = [];
    const ticks = new Map<string, RecapRow>();
    let totalLife = 0, totalShield = 0;
    for (const wound of recent) {
      const label = sourceOf(wound);
      const group = bySource.get(label);
      if (group) group.push(wound);
      else bySource.set(label, [wound]);
      const bucket = bucketOf(wound.at);
      buckets[bucket].push(wound);
      totalLife += wound.life;
      totalShield += wound.shield;
      // Simultaneous ailments interleave every frame. Group each source separately by second.
      const key = wound.periodic && wound !== final
        ? JSON.stringify([bucket, wound.effect, wound.source, wound.type]) : undefined;
      const previous = key ? ticks.get(key) : undefined;
      if (previous) {
        previous.at = wound.at;
        previous.after = wound.after;
        previous.life += wound.life;
        previous.shield += wound.shield;
        previous.blocked += wound.blocked;
        previous.mana += wound.mana;
        previous.deferred += wound.deferred;
        previous.count++;
        previous.beforePools = previous.beforePools !== undefined && wound.beforePools !== undefined
          ? previous.beforePools + wound.beforePools : undefined;
        // Periodic rows share an element. Accumulate copies, leaving the ring and fatal event untouched.
        if (previous.readings && wound.readings && previous.readings.length === 1 && wound.readings.length === 1) {
          const a = previous.readings[0], b = wound.readings[0];
          previous.readings = [{ type: a.type, incoming: a.incoming + b.incoming, through: a.through + b.through, weight: a.weight + b.weight }];
        } else previous.readings = undefined;
      } else {
        const row = { ...wound, count: 1 };
        timeline.push(row);
        if (key) ticks.set(key, row);
      }
    }
    const ranked = [...bySource.entries()].map(([label, wounds]) => ({ label, ...summarize(wounds) }))
      .sort((a, b) => poolLoss(b) - poolLoss(a) || b.life - a.life);
    const sources: RecapSource[] = ranked.slice(0, RECAP.sourceRows);
    const sourceIndices = new Map(sources.map((s, index) => [s.label, index]));
    if (ranked.length > sources.length) {
      const remaining = ranked.slice(sources.length);
      sources.push({ label: 'Other sources', remainder: true, ...summarize(remaining.flatMap(s => bySource.get(s.label)!)) });
    }
    const typeGroups = groupDamageTypes(recent);
    const typeShares = buckets.map((): SourceContribution[] => []);
    for (const [index, group] of typeGroups.entries()) {
      const intervals = groupWounds(group.rows, w => bucketOf(w.at));
      for (const [bin, rows] of intervals) {
        const part = group.summarizeInterval(rows);
        typeShares[bin].push({ index, ...part, count: rows.length, defense: part.detail?.defense });
      }
    }
    const chartBuckets = buckets.map((wounds, bin) => {
      const shares = groupWounds(wounds, w => sourceIndices.get(sourceOf(w)) ?? sources.length - 1);
      const contributors = [...shares].map(([index, rows]) => ({ index, count: rows.length, ...summarize(rows) }));
      return { ...summarize(wounds), contributors, typeContributors: typeShares[bin] };
    });
    this.recap = {
      at, final, killer, terminalEffect, totalLife, totalShield, clipped: this.evictedAt >= start,
      sources, damageTypes: typeGroups.map(g => g.source), chart: { seconds: RECAP.seconds, buckets: chartBuckets,
        incompleteThrough: this.evictedAt >= start ? bucketOf(this.evictedAt) : undefined,
        fatalBucket: final ? bucketOf(final.at) : undefined },
      timeline: timeline.reverse().sort((a, b) => b.at - a.at).slice(0, RECAP.timelineRows),
      omittedRows: Math.max(0, timeline.length - RECAP.timelineRows),
    };
    return this.recap;
  }
}

/** For direct life debits which have already been priced by their own combat rule. */
export function debitLife(target: { life: number; woundHistory?: WoundHistory }, amount: number,
  effect: string, type?: DamageType, source?: string, periodic = false, shield = 0): void {
  const before = target.life;
  target.life -= amount;
  target.woundHistory?.record(before, target.life, { effect, type, source, periodic }, { shieldDealt: shield });
}
