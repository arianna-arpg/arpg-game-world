// ---------------------------------------------------------------------------
// SPATIAL AFFORDANCE & ECOLOGICAL SIGNAL BLACKBOARD — `src/engine/ai/affordances.ts`
//
// Per-plane O(1) spatial-hash registry of world affordances and decaying
// sensory/ecological signals (`clamor`, `blood`, `corpse`, `heat`, `light`, `mana`).
//
// Every physical prop, carcass, corpse-field, campfire, alarm gong, stash chest,
// build site, dig site, and Bastion ward-pylon registers radial interaction
// slots (`capacity: 1..6`) so wildlife and Radiant faction agents reserve
// distinct perimeter positions instead of stacking onto one pixel or scanning
// O(N^2) doodad arrays every frame.
// ---------------------------------------------------------------------------

import { clamp, dist, vec, type Vec2 } from '../../core/math';
import { defLeavesRemains, MONSTERS } from '../../data/monsters';
import type { Actor } from '../actor';
import type { Doodad } from '../levelgen';
import type { DropItem, World } from '../world';
import type { TropismStimulus } from './profiles';

export type AffordanceKind =
  | 'forage_patch'
  | 'water_edge'
  | 'basking_stone'
  | 'shelter_den'
  | 'carcass'
  | 'corpse_field'
  | 'campfire'
  | 'stash_chest'
  | 'supply_pile'
  | 'alarm_gong'
  | 'watch_brazier'
  | 'dig_site'
  | 'build_site'
  | 'ward_pylon'
  | 'totem_seat';

export type CarcassStage = 'meat' | 'bone' | 'spent';

export interface AffordanceSlotClaim {
  actorId: number;
  slotIdx: number;
  until: number;
}

export interface WorldAffordance {
  readonly id: number;
  readonly sourceKey: string;
  kind: AffordanceKind;
  pos: Vec2;
  tier: number;
  regionId: string;
  faction?: string;
  settlementId?: string;
  workId?: string;
  radius: number;
  capacity: number;
  charges: number;
  maxCharges: number;
  regenPerSec: number;
  /** Two-stage ecological carcass lifecycle: `meat` (wolves/carrion) -> `bone` (gnolls/necromancers/crusade). */
  carcassStage?: CarcassStage;
  /** Alarm gong / brazier state (`lit`, `rungUntil`, etc.). */
  lit?: boolean;
  rungUntil?: number;
  /** Conserved physical spoils stored inside a `stash_chest` affordance. */
  storedItems?: DropItem[];
  storedEssence?: Record<string, number>;
  createdAt: number;
  expiresAt: number; // Infinity for permanent terrain affordances
  readonly claims: AffordanceSlotClaim[];
}

export interface StimulusSignal {
  readonly id: number;
  kind: TropismStimulus;
  x: number;
  y: number;
  tier: number;
  weight: number;
  radius: number;
  faction?: string;
  bornAt: number;
  expiresAt: number;
}

export interface AffordanceClaimResult {
  affordance: WorldAffordance;
  slotIdx: number;
  slotPos: Vec2;
}

export const AFFORDANCE_CFG = {
  cellPx: 240,
  claimTtlSec: 12.0,
  maxSignalsPerPlane: 96,
  carcassTtlSec: 85.0,
  corpseFieldMergePx: 175,
  alarmClamorRadiusPx: 740,
  alarmCooldownSec: 18.0,
} as const;

function packCell(cx: number, cy: number): number {
  return (((cx + 32768) & 0xffff) << 16) | ((cy + 32768) & 0xffff);
}

export class AffordanceBlackboard {
  private nextId = 1;
  private nextSignalId = 1;
  private readonly byId = new Map<number, WorldAffordance>();
  private readonly byKey = new Map<string, WorldAffordance>();
  private readonly grid = new Map<number, WorldAffordance[]>();
  private readonly signals: StimulusSignal[] = [];
  private readonly syncedRegions = new Set<string>();
  private lastPruneAt = -999;

  clear(): void {
    this.byId.clear();
    this.byKey.clear();
    this.grid.clear();
    this.signals.length = 0;
    this.syncedRegions.clear();
    this.lastPruneAt = -999;
  }

  clearRegion(regionId: string): void {
    this.syncedRegions.delete(regionId);
    for (const [id, aff] of [...this.byId.entries()]) {
      if (aff.regionId === regionId) this.removeById(id);
    }
  }

  private cellKeyAt(x: number, y: number): number {
    const cx = Math.floor(x / AFFORDANCE_CFG.cellPx);
    const cy = Math.floor(y / AFFORDANCE_CFG.cellPx);
    return packCell(cx, cy);
  }

  register(spec: {
    sourceKey: string;
    kind: AffordanceKind;
    pos: Vec2;
    tier?: number;
    regionId: string;
    faction?: string;
    settlementId?: string;
    workId?: string;
    radius?: number;
    capacity?: number;
    charges?: number;
    maxCharges?: number;
    regenPerSec?: number;
    carcassStage?: CarcassStage;
    lit?: boolean;
    createdAt?: number;
    expiresAt?: number;
  }): WorldAffordance {
    const existing = this.byKey.get(spec.sourceKey);
    if (existing) {
      existing.kind = spec.kind;
      existing.faction = spec.faction ?? existing.faction;
      existing.settlementId = spec.settlementId ?? existing.settlementId;
      existing.workId = spec.workId ?? existing.workId;
      if (spec.charges !== undefined) existing.charges = spec.charges;
      if (spec.maxCharges !== undefined) existing.maxCharges = spec.maxCharges;
      if (spec.lit !== undefined) existing.lit = spec.lit;
      if (spec.expiresAt !== undefined) existing.expiresAt = spec.expiresAt;
      return existing;
    }

    const maxCharges = spec.maxCharges ?? spec.charges ?? 3;
    const aff: WorldAffordance = {
      id: this.nextId++,
      sourceKey: spec.sourceKey,
      kind: spec.kind,
      pos: vec(spec.pos.x, spec.pos.y),
      tier: spec.tier ?? 0,
      regionId: spec.regionId,
      faction: spec.faction,
      settlementId: spec.settlementId,
      workId: spec.workId,
      radius: spec.radius ?? 28,
      capacity: Math.max(1, Math.min(8, spec.capacity ?? 3)),
      charges: spec.charges ?? maxCharges,
      maxCharges,
      regenPerSec: spec.regenPerSec ?? 0,
      carcassStage: spec.carcassStage,
      lit: spec.lit,
      createdAt: spec.createdAt ?? 0,
      expiresAt: spec.expiresAt ?? Infinity,
      claims: [],
    };
    this.byId.set(aff.id, aff);
    this.byKey.set(aff.sourceKey, aff);
    const ck = this.cellKeyAt(aff.pos.x, aff.pos.y);
    const bucket = this.grid.get(ck);
    if (bucket) bucket.push(aff);
    else this.grid.set(ck, [aff]);
    return aff;
  }

  getById(id: number): WorldAffordance | undefined {
    return this.byId.get(id);
  }

  getByKey(sourceKey: string): WorldAffordance | undefined {
    return this.byKey.get(sourceKey);
  }

  all(): IterableIterator<WorldAffordance> {
    return this.byId.values();
  }

  countByKind(kind: AffordanceKind, regionId?: string): number {
    let n = 0;
    for (const a of this.byId.values()) {
      if (a.kind === kind && (!regionId || a.regionId === regionId)) n++;
    }
    return n;
  }

  removeById(id: number): boolean {
    const aff = this.byId.get(id);
    if (!aff) return false;
    this.byId.delete(id);
    this.byKey.delete(aff.sourceKey);
    const ck = this.cellKeyAt(aff.pos.x, aff.pos.y);
    const bucket = this.grid.get(ck);
    if (bucket) {
      const idx = bucket.indexOf(aff);
      if (idx >= 0) bucket.splice(idx, 1);
      if (bucket.length === 0) this.grid.delete(ck);
    }
    return true;
  }

  removeByKey(sourceKey: string): boolean {
    const aff = this.byKey.get(sourceKey);
    return aff ? this.removeById(aff.id) : false;
  }

  /** Record a fresh ecological carcass or battleground `corpse_field` when a
   *  living body falls, emitting blood and carrion signals into the plane. */
  recordKillAftermath(victim: Actor, world: World, regionId: string): WorldAffordance | undefined {
    const remDef = victim.defId ? MONSTERS[victim.defId] : undefined;
    if (victim.construct || victim.doorId || victim.worldWorkId || (remDef && !defLeavesRemains(remDef))) {
      return undefined;
    }
    const now = world.time;
    this.emitStimulus('blood', victim.pos.x, victim.pos.y, 1.0, 340, 14, victim.tier);
    this.emitStimulus('corpse', victim.pos.x, victim.pos.y, 1.15, 460, 35, victim.tier);

    // Merge closely clustered battle casualties into an upgraded `corpse_field`!
    const nearby = this.queryNear(
      victim.pos.x,
      victim.pos.y,
      AFFORDANCE_CFG.corpseFieldMergePx,
      ['carcass', 'corpse_field'],
      victim.tier,
    );
    if (nearby.length > 0) {
      const host = nearby[0];
      host.kind = 'corpse_field';
      host.capacity = Math.min(6, host.capacity + 1);
      host.charges = Math.min(8, host.charges + 2);
      host.maxCharges = Math.max(host.maxCharges, host.charges);
      host.carcassStage = 'meat';
      host.expiresAt = Math.max(host.expiresAt, now + AFFORDANCE_CFG.carcassTtlSec * 1.25);
      return host;
    }

    return this.register({
      sourceKey: `carcass:${victim.id}:${Math.round(now * 10)}`,
      kind: 'carcass',
      pos: victim.pos,
      tier: victim.tier,
      regionId,
      radius: Math.max(20, victim.radius + 8),
      capacity: 3,
      charges: 2,
      maxCharges: 2,
      carcassStage: 'meat',
      createdAt: now,
      expiresAt: now + AFFORDANCE_CFG.carcassTtlSec,
    });
  }

  /** Emit a decaying sensory/ecological stimulus (`clamor`, `blood`, `corpse`,
   *  `heat`, `light`, `mana`) into the spatial signal field. */
  emitStimulus(
    kind: TropismStimulus,
    x: number,
    y: number,
    weight: number,
    radius: number,
    ttlSec: number,
    tier = 0,
    faction?: string,
    now = 0,
  ): void {
    // Coalesce nearby identical signals to stay compact and O(1).
    for (let i = 0; i < this.signals.length; i++) {
      const s = this.signals[i];
      if (s.kind === kind && s.tier === tier && Math.hypot(s.x - x, s.y - y) <= 95) {
        s.weight = Math.min(3.5, Math.max(s.weight, weight));
        s.radius = Math.max(s.radius, radius);
        s.expiresAt = Math.max(s.expiresAt, now + ttlSec);
        return;
      }
    }
    if (this.signals.length >= AFFORDANCE_CFG.maxSignalsPerPlane) {
      this.signals.shift();
    }
    this.signals.push({
      id: this.nextSignalId++,
      kind,
      x,
      y,
      tier,
      weight,
      radius,
      faction,
      bornAt: now,
      expiresAt: now + ttlSec,
    });
  }

  strongestStimulusNear(
    x: number,
    y: number,
    radius: number,
    kind: TropismStimulus,
    tier = 0,
  ): { x: number; y: number; weight: number; faction?: string } | undefined {
    let best: StimulusSignal | undefined;
    let bestScore = 0;
    for (let i = 0; i < this.signals.length; i++) {
      const s = this.signals[i];
      if (s.kind !== kind || s.tier !== tier) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      const reach = Math.max(radius, s.radius);
      if (d > reach) continue;
      const sc = s.weight * (1 - d / (reach + 40));
      if (sc > bestScore) {
        bestScore = sc;
        best = s;
      }
    }
    return best ? { x: best.x, y: best.y, weight: bestScore, faction: best.faction } : undefined;
  }

  signalsView(): readonly StimulusSignal[] {
    return this.signals;
  }

  /** Fast O(cells) spatial-hash query for affordances matching `kinds` within `radius`. */
  queryNear(
    x: number,
    y: number,
    radius: number,
    kinds?: readonly AffordanceKind[],
    tier?: number,
    into: WorldAffordance[] = [],
  ): WorldAffordance[] {
    into.length = 0;
    const c0x = Math.floor((x - radius) / AFFORDANCE_CFG.cellPx);
    const c1x = Math.floor((x + radius) / AFFORDANCE_CFG.cellPx);
    const c0y = Math.floor((y - radius) / AFFORDANCE_CFG.cellPx);
    const c1y = Math.floor((y + radius) / AFFORDANCE_CFG.cellPx);
    const r2 = radius * radius;

    for (let cy = c0y; cy <= c1y; cy++) {
      for (let cx = c0x; cx <= c1x; cx++) {
        const bucket = this.grid.get(packCell(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const aff = bucket[i];
          if (tier !== undefined && aff.tier !== tier) continue;
          if (kinds && !kinds.includes(aff.kind)) continue;
          const dx = aff.pos.x - x;
          const dy = aff.pos.y - y;
          if (dx * dx + dy * dy <= r2) into.push(aff);
        }
      }
    }
    return into;
  }

  private pruneClaimsOf(aff: WorldAffordance, now: number, world?: World): void {
    for (let i = aff.claims.length - 1; i >= 0; i--) {
      const cl = aff.claims[i];
      if (cl.until <= now) {
        aff.claims.splice(i, 1);
        continue;
      }
      if (world) {
        const holder = world.actorById(cl.actorId);
        if (!holder || holder.dead) aff.claims.splice(i, 1);
      }
    }
  }

  slotPosOf(aff: WorldAffordance, slotIdx: number): Vec2 {
    const ang = ((slotIdx % aff.capacity) / aff.capacity) * Math.PI * 2 + (aff.id * 0.6180339) % (Math.PI * 2);
    const ringR = aff.radius + 14;
    return vec(aff.pos.x + Math.cos(ang) * ringR, aff.pos.y + Math.sin(ang) * ringR);
  }

  /** Claim an available radial interaction slot on the highest-scoring matching
   *  affordance within `radius`. Prevents N actors from piling onto one point! */
  claimNearestAffordance(
    actor: Actor,
    kinds: readonly AffordanceKind[],
    radius: number,
    world?: World,
    filter?: (aff: WorldAffordance) => boolean,
  ): AffordanceClaimResult | undefined {
    const now = world?.time ?? 0;
    const cands = this.queryNear(actor.pos.x, actor.pos.y, radius, kinds, actor.tier);
    let bestAff: WorldAffordance | undefined;
    let bestSlot = -1;
    let bestDist = Infinity;

    const checkLockedSeam = !!world && world.seamlessSurfaceActive && !!world.seamless?.hasMountedLockedGateOrPocket;
    for (let i = 0; i < cands.length; i++) {
      const aff = cands[i];
      if (world && !world.seamlessSurfaceActive && aff.regionId && aff.regionId !== world.zone.id) continue;
      if (checkLockedSeam && world!.seamless!.isLockedSeamBetweenPoints(actor.pos.x, actor.pos.y, aff.pos.x, aff.pos.y)) {
        continue;
      }
      if (aff.charges <= 0 && aff.regenPerSec <= 0 && aff.kind !== 'campfire'
        && aff.kind !== 'basking_stone' && aff.kind !== 'shelter_den'
        && aff.kind !== 'stash_chest' && aff.kind !== 'alarm_gong'
        && aff.kind !== 'build_site' && aff.kind !== 'dig_site'
        && aff.kind !== 'ward_pylon' && aff.kind !== 'totem_seat') {
        continue;
      }
      if (filter && !filter(aff)) continue;
      this.pruneClaimsOf(aff, now, world);

      // Check if this actor already holds a slot on `aff`.
      const own = aff.claims.find(c => c.actorId === actor.id);
      if (own) {
        own.until = now + AFFORDANCE_CFG.claimTtlSec;
        return { affordance: aff, slotIdx: own.slotIdx, slotPos: this.slotPosOf(aff, own.slotIdx) };
      }

      if (aff.claims.length >= aff.capacity) continue;
      const d = dist(actor.pos, aff.pos);
      if (d < bestDist) {
        let freeSlot = -1;
        for (let s = 0; s < aff.capacity; s++) {
          if (!aff.claims.some(c => c.slotIdx === s)) { freeSlot = s; break; }
        }
        if (freeSlot >= 0) {
          bestDist = d;
          bestAff = aff;
          bestSlot = freeSlot;
        }
      }
    }

    if (!bestAff || bestSlot < 0) return undefined;
    bestAff.claims.push({
      actorId: actor.id,
      slotIdx: bestSlot,
      until: now + AFFORDANCE_CFG.claimTtlSec,
    });
    return {
      affordance: bestAff,
      slotIdx: bestSlot,
      slotPos: this.slotPosOf(bestAff, bestSlot),
    };
  }

  releaseSlot(affordanceId: number, actorId: number): void {
    const aff = this.byId.get(affordanceId);
    if (!aff) return;
    for (let i = aff.claims.length - 1; i >= 0; i--) {
      if (aff.claims[i].actorId === actorId) aff.claims.splice(i, 1);
    }
  }

  /** Consume a charge or advance carcass stage (`meat -> bone -> spent`) when an
   *  actor completes an interaction at `affordanceId`. */
  consumeAffordance(
    affordanceId: number,
    actor: Actor,
    world: World,
    mode: 'eat_meat' | 'harvest_bone' | 'consecrate' | 'generic' = 'generic',
  ): boolean {
    const aff = this.byId.get(affordanceId);
    if (!aff) return false;
    this.releaseSlot(affordanceId, actor.id);

    if (aff.kind === 'carcass' || aff.kind === 'corpse_field') {
      const affTier = aff.tier ?? 0;
      if (mode === 'consecrate') {
        // Sacred consecration purifies the entire corpse site and denies necromancy/scavenging!
        for (let i = world.corpses.length - 1; i >= 0; i--) {
          if ((world.corpses[i].tier ?? 0) === affTier && dist(world.corpses[i].pos, aff.pos) <= 130) {
            world.corpses.splice(i, 1);
          }
        }
        this.removeById(aff.id);
        return true;
      }
      if (aff.carcassStage === 'meat' && (mode === 'eat_meat' || mode === 'generic')) {
        aff.charges = Math.max(1, aff.charges - 1);
        aff.carcassStage = 'bone';
        return true;
      }
      // Bone harvest or undead raising consumes a remaining charge (and nearby World.corpses entry).
      for (let i = world.corpses.length - 1; i >= 0; i--) {
        if ((world.corpses[i].tier ?? 0) === affTier && dist(world.corpses[i].pos, aff.pos) <= 130) {
          world.corpses.splice(i, 1);
          break;
        }
      }
      aff.charges -= 1;
      if (aff.charges <= 0) {
        aff.carcassStage = 'spent';
        this.removeById(aff.id);
      }
      return true;
    }

    if (aff.charges <= 0) return false;
    aff.charges = Math.max(0, aff.charges - 1);
    return true;
  }

  /** Periodic maintenance (1 Hz): regrows renewable forage patches, expires old
   *  carcasses, and decays transient stimulus signals. */
  update(now: number, dt: number, world?: World): void {
    for (let i = this.signals.length - 1; i >= 0; i--) {
      const s = this.signals[i];
      if (now >= s.expiresAt) {
        this.signals.splice(i, 1);
      } else {
        s.weight = Math.max(0.05, s.weight * (1 - 0.04 * dt));
      }
    }

    if (now - this.lastPruneAt < 1.0) return;
    const stepDt = clamp(now - (this.lastPruneAt < 0 ? now - 1 : this.lastPruneAt), 0.1, 4.0);
    this.lastPruneAt = now;

    for (const [id, aff] of [...this.byId.entries()]) {
      if (now >= aff.expiresAt) {
        this.removeById(id);
        continue;
      }
      if (aff.regenPerSec > 0 && aff.charges < aff.maxCharges) {
        aff.charges = Math.min(aff.maxCharges, aff.charges + aff.regenPerSec * stepDt);
      }
      if (aff.claims.length > 0) {
        this.pruneClaimsOf(aff, now, world);
      }
    }
  }

  /** Idempotently index natural & camp affordances from a region's doodads and wells. */
  syncRegionDoodads(regionId: string, doodads: readonly Doodad[], now = 0): void {
    if (this.syncedRegions.has(regionId)) return;
    this.syncedRegions.add(regionId);

    let forageCount = 0;
    let waterCount = 0;
    let baskCount = 0;
    let fireCount = 0;
    let supplyCount = 0;

    for (let i = 0; i < doodads.length; i++) {
      const d = doodads[i];
      if (d.gone || (d.regionId && d.regionId !== regionId)) continue;
      const k = d.kind;

      if (forageCount < 14 && (k.includes('bush') || k.includes('shrub') || k.includes('fern') || k.includes('herb') || k.includes('mushroom') || k.includes('crop'))) {
        forageCount++;
        this.register({
          sourceKey: `prop:${regionId}:${k}:${Math.round(d.pos.x)},${Math.round(d.pos.y)}`,
          kind: 'forage_patch',
          pos: d.pos,
          regionId,
          radius: Math.max(18, d.radius),
          capacity: 3,
          charges: 3,
          maxCharges: 3,
          regenPerSec: 0.04,
          createdAt: now,
        });
      } else if (waterCount < 10 && (k.includes('well') || k.includes('pond') || k.includes('pool') || k.includes('trough') || k.includes('fountain') || k.includes('spring'))) {
        waterCount++;
        this.register({
          sourceKey: `prop:${regionId}:${k}:${Math.round(d.pos.x)},${Math.round(d.pos.y)}`,
          kind: 'water_edge',
          pos: d.pos,
          regionId,
          radius: Math.max(24, d.radius),
          capacity: 4,
          charges: 6,
          maxCharges: 6,
          regenPerSec: 0.2,
          createdAt: now,
        });
      } else if (fireCount < 10 && (k.includes('campfire') || k.includes('firepit') || k.includes('hearth') || k.includes('cookfire'))) {
        fireCount++;
        this.register({
          sourceKey: `prop:${regionId}:${k}:${Math.round(d.pos.x)},${Math.round(d.pos.y)}`,
          kind: 'campfire',
          pos: d.pos,
          regionId,
          radius: Math.max(28, d.radius + 10),
          capacity: 5,
          charges: 5,
          maxCharges: 5,
          lit: true,
          createdAt: now,
        });
        this.emitStimulus('heat', d.pos.x, d.pos.y, 1.0, 280, 9999, 0, undefined, now);
      } else if (k.includes('brazier') || k.includes('torch')) {
        this.register({
          sourceKey: `prop:${regionId}:${k}:${Math.round(d.pos.x)},${Math.round(d.pos.y)}`,
          kind: 'watch_brazier',
          pos: d.pos,
          regionId,
          radius: Math.max(20, d.radius + 6),
          capacity: 2,
          charges: 1,
          maxCharges: 1,
          lit: true,
          createdAt: now,
        });
      } else if (supplyCount < 12 && (k.includes('crate') || k.includes('scrap') || k.includes('timber') || k.includes('bone_pile') || k.includes('cart') || k.includes('barrel'))) {
        supplyCount++;
        this.register({
          sourceKey: `prop:${regionId}:${k}:${Math.round(d.pos.x)},${Math.round(d.pos.y)}`,
          kind: 'supply_pile',
          pos: d.pos,
          regionId,
          radius: Math.max(22, d.radius),
          capacity: 3,
          charges: 4,
          maxCharges: 4,
          regenPerSec: 0.025,
          createdAt: now,
        });
      } else if (baskCount < 10 && (k === 'boulder' || k === 'rock' || k.includes('sunstone') || k.includes('vent'))) {
        baskCount++;
        this.register({
          sourceKey: `prop:${regionId}:${k}:${Math.round(d.pos.x)},${Math.round(d.pos.y)}`,
          kind: 'basking_stone',
          pos: d.pos,
          regionId,
          radius: Math.max(24, d.radius),
          capacity: 2,
          charges: 4,
          maxCharges: 4,
          regenPerSec: 0.2,
          createdAt: now,
        });
      }
    }
  }
}
