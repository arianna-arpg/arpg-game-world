// ---------------------------------------------------------------------------
// BIOME-MORPHING WELLS — engine contract, Thirst Guard, and flask refill math.
//
// Pure sim-safe logic (no World cycle). World owns the live SpringWellSite[]
// array, dwell accumulation, and ZoneMemory.springWellCharges persistence.
// ---------------------------------------------------------------------------

import type { Vec2 } from '../core/math';
import type { Rng } from '../core/rng';
import type { Actor } from './actor';
import type { Doodad } from './levelgen';
import { CHARGE_DEFS } from './charges';
import { instanceChargeCost, instanceChargeGain } from './skills';
import { FALLBACK_WELL_FAMILY, wellDoodadKindForCharges, type WellFamilyDef } from '../data/wells';

export const WELL_CFG = {
  /** Salted placement stream at zone load (zero shift to layout/spawn RNG). */
  salt: 0x62d91f,
  /** Probability a non-safe, non-special, non-waves zone spawns wells. */
  chance: 0.72,
  /** Number of wells rolled when a zone stands wells. */
  count: [1, 2] as [number, number],
  /** Initial charges per newly discovered well (Diablo-II two-draught rhythm). */
  maxCharges: 2,
  /** Mild restoration per draught (fraction of max life / available max mana). */
  lifePct: 0.32,
  manaPct: 0.25,
  /** Flask replenishment per draught: ceil(cap * flaskCapFrac), min 1 charge. */
  flaskCapFrac: 0.5,
  flaskMinGain: 1,
  /** Physical footprint & interaction reach. */
  nodeRadius: 15,
  portalClear: 120,
  dwellRadius: 68,
  dwellSec: 0.55,
  /** Short grace between consecutive sips so 1/2 isn't accidentally double-drunk
   *  in a single unintended pause; stepping slightly or holding past grace drinks #2. */
  sipCooldownSec: 1.15,
} as const;

export interface SpringWellSite {
  /** One draw, one charge to one equipped bank. No spring restoration. */
  flaskOnly?: boolean;
  id: string;
  pos: Vec2;
  def: WellFamilyDef;
  doodad: Doodad;
  charges: number;
  maxCharges: number;
  dwell: number;
  cooldownUntil: number;
  lastFullShimmerAt?: number;
}

/** Weighted pick across matched biome well families; falls back safely. */
export function pickWellFamily(rows: readonly WellFamilyDef[], rng: Rng): WellFamilyDef {
  if (!rows.length) return FALLBACK_WELL_FAMILY;
  let total = 0;
  for (const r of rows) total += r.weight ?? 1;
  let roll = rng.next() * total;
  for (const r of rows) {
    roll -= r.weight ?? 1;
    if (roll <= 0) return r;
  }
  return rows[rows.length - 1] ?? FALLBACK_WELL_FAMILY;
}

/** Does this actor have any missing flask charge across slotted flask skills? */
export function actorHasMissingFlaskCharges(actor: Actor): boolean {
  for (const inst of actor.skills) {
    if (!inst || !inst.def.tags.includes('flask')) continue;
    const cost = instanceChargeCost(inst);
    if (!cost) continue;
    const cap = actor.chargeCapFor(cost.charge, inst);
    const cur = actor.charges.get(cost.charge) ?? 0;
    if (cur < cap) return true;
  }
  return false;
}

/** THE THIRST GUARD: prevents accidentally burning a well charge when the
 *  hero is already at full life, full available mana, capped on all equipped
 *  flask charge banks, and free of burning/survival distress. */
export function actorNeedsWell(actor: Actor): boolean {
  if (actor.dead || actor.downed) return false;
  if (actor.life < actor.maxLife() - 0.5) return true;
  if (actor.mana < actor.availableMaxMana() - 0.5) return true;
  if (actorHasMissingFlaskCharges(actor)) return true;
  if (actor.statuses.some(s => s.id === 'burn' || s.id === 'ignite' || s.id === 'burning' || s.id === 'sunscorched' || s.id === 'heatstroke')) {
    return true;
  }
  if (actor.survival) {
    if ((actor.survival.get('scorch') ?? 0) >= 1.0) return true;
    const breath = actor.survival.get('breath');
    if (breath !== undefined && breath < 10.5) return true;
    const soul = actor.survival.get('soul');
    if (soul !== undefined && soul < 8.5) return true;
    const light = actor.survival.get('light');
    if (light !== undefined && light < 85) return true;
  }
  return false;
}

/** Replenish slotted flask charge banks by `ceil(cap * flaskCapFrac)` (min 1).
 *  Uses `actor.gainCharge` so Sympathy links echo naturally to companions. */
export function replenishActorFlaskBanks(actor: Actor, budget = Infinity): number {
  let gainedTotal = 0;
  const seenBanks = new Set<string>();
  for (const inst of actor.skills) {
    if (!inst || !inst.def.tags.includes('flask')) continue;
    const cost = instanceChargeCost(inst);
    if (!cost || seenBanks.has(cost.charge)) continue;
    seenBanks.add(cost.charge);
    const cap = actor.chargeCapFor(cost.charge, inst);
    const cur = actor.charges.get(cost.charge) ?? 0;
    if (cur >= cap) continue;
    const add = Math.min(budget - gainedTotal, Math.max(WELL_CFG.flaskMinGain, Math.ceil(cap * WELL_CFG.flaskCapFrac)));
    let baseMax = 0;
    for (const cg of instanceChargeGain(inst)) {
      if (cg.charge === cost.charge) baseMax = Math.max(baseMax, cg.max);
    }
    if (baseMax <= 0) baseMax = CHARGE_DEFS[cost.charge]?.baseCap ?? cap;
    actor.gainCharge(cost.charge, add, baseMax, inst);
    const after = actor.charges.get(cost.charge) ?? cur;
    gainedTotal += Math.max(0, after - cur);
    if (gainedTotal >= budget) break;
  }
  return gainedTotal;
}

/** Synchronize a well site's doodad visual kind to its live remaining charges. */
export function syncWellDoodadKind(site: SpringWellSite): boolean {
  const nextKind = site.flaskOnly ? (site.charges ? 'commons_well' : 'commons_well_dry')
    : wellDoodadKindForCharges(site.def, site.charges);
  if (site.doodad.kind === nextKind) return false;
  site.doodad.kind = nextKind;
  return true;
}
