// ---------------------------------------------------------------------------
// ZONE ACTIVITIES RUNTIME — cohesive, self-contained driver for:
//   · Biome-Morphing Wells (2 charges, Thirst Guard, mild heal + flask refill)
//   · Obscured Ritual Altars (pot uncover -> 66/33 Sanctified vs. Cursed waves)
//   · Category I Field Curios (Ossuary Caskets, Element-Choked Waystones,
//     Scavenger-Circled Shallow Graves, Glitter-Hoard Rocks & Beetle Logs)
//
// SHOW, DON'T TELL: zero floating instructions, countdown captions, or text
// announcements. Every state transition communicates visually through doodad
// swaps, waterlines, igniting braziers & ley-spokes, cracking straps, flushing
// crows, and measured restoration arcs.
// ---------------------------------------------------------------------------

import { chance, clamp, dist, vec, type Vec2 } from '../core/math';
import { Rng } from '../core/rng';
import { worldMoment } from '../data/worldMoments';
import { wellDoodadKindForCharges, wellFamiliesFor } from '../data/wells';
import {
  alchemistBrewForBiome,
  ALCHEMIST_BREWS,
  FALLBACK_MUSTER_INSTRUMENT,
  glitterHoardKindForBiome,
  musterInstrumentForBiome,
  ritualCoverForBiome,
  sinkingCofferForBiome,
  waystoneSealForBiome,
  weaponRackForBiome,
  WEAPON_RACKS,
  type AlchemistBrewDef,
  type RitualWaveRosterSpec,
  type WeaponRackDef,
} from '../data/fieldCurios';
import { FACTIONS, MONSTERS } from '../data/monsters';
import { selectContainerLoot } from '../data/containerloot';
import type { ZoneDef } from '../data/zones';
import { transitRadius, type DwellReach } from '../data/transit';
import type { Actor } from './actor';
import { mitigateTyped } from './damage';
import type { Doodad } from './levelgen';
import { sameStory } from './tiers';
import { feedingCueFlash, restorationCueFlash } from './feedingCues';
import { attunedStatus, toneTint } from './tuning';
import { resolveLootTable, type LootResult } from './loot';
import { rollItem } from './itemgen';
import type { ItemInstance, ItemRarity } from './items';
import { presenceMul } from './presence';
import { mod, type DamageType, type SkillTag } from './stats';
import { baselineStatusDps } from './status';
import {
  actorNeedsWell,
  pickWellFamily,
  replenishActorFlaskBanks,
  syncWellDoodadKind,
  WELL_CFG,
  type SpringWellSite,
} from './wells';
import {
  CURIO_CFG,
  CURIO_MEMO_STATE,
  deriveCurioOutcomeRng,
  isHeavyCasketSmash,
  pickFieldCurioKind,
  strikeCountersWaystone,
  type FieldCurioKind,
  type FieldCurioSite,
  type TreasureCritterRuntime,
} from './fieldCurios';

/** Narrow host interface implemented by World — keeps World lean and decoupled. */
export interface ZoneActivitiesHost {
  time: number;
  currentZoneSeed: number;
  zone: ZoneDef;
  doodads: Doodad[];
  actors: Actor[];
  flashes: unknown[];
  springWells: SpringWellSite[];
  fieldCurios: FieldCurioSite[];
  treasureCritters: TreasureCritterRuntime[];

  interactSpot(pois: Vec2[], rng: Rng, fallbackSpread: number, portalClear: number): Vec2 | null;
  clampPos(p: Vec2, radius: number): Vec2;
  spoilStoryAt(p: Vec2): number;
  markDoodadsChanged(d?: Doodad): void;
  touchers(): Actor[];
  dwellReachable(from: Vec2, to: Vec2, reach: DwellReach, story: { from: number; to: number }): boolean;

  applyRestore(
    target: Actor,
    fx: { resource: 'life' | 'mana' | 'es' | 'poise'; amount: number },
    opts?: { noEvent?: boolean; tags?: SkillTag[] },
  ): number;

  spoilsSealed(regionId?: string, pos?: Vec2): boolean;
  regionDef?(regionId?: string, pos?: Vec2): ZoneDef;
  regionSeed?(regionId?: string): number;
  pushRegionDoodad?(regionId: string, d: Doodad): void;
  withSpoilStory<T>(story: number, fn: () => T): T;
  contentPotencyAt(pos: Vec2): number;
  mintLootResult(pos: Vec2, result: LootResult, owed?: boolean, provenance?: string): void;
  dropGearAt(pos: Vec2, item: ItemInstance): void;
  dropGemAt(pos: Vec2): void;
  dropEssenceAt(pos: Vec2, essence: 'coarse' | 'glimmering', count: number): void;
  shedOrb(kind: 'life' | 'mana', pos: Vec2, opts?: { scatter?: number; life?: number; tier?: number }): void;

  spawnCurioMonster(
    defId: string,
    level: number,
    pos: Vec2,
    tier: number,
    emergeMode?: 'host' | 'groundRising',
    promote?: 'magic' | 'rare',
    tag?: string,
    noBounty?: boolean,
    regionId?: string,
  ): Actor | null;

  hostileTo(a: Actor, b: Actor): boolean;
  pushActor(target: Actor, dir: number, strength: number, caster?: Actor): void;
  killActor(target: Actor, killer?: Actor): void;
  spawnRescuedCageAlly(
    defId: string,
    level: number,
    pos: Vec2,
    owner: Actor,
    baseDurationSec: number,
  ): Actor | null;
  triggerMusterLure(id: string, pos: Vec2, radius: number, tier: number): void;
}

function pushFlash(host: ZoneActivitiesHost, flash: Record<string, unknown>): void {
  (host.flashes as Record<string, unknown>[]).push(flash);
}

function zoneOf(host: ZoneActivitiesHost, regionId?: string, pos?: Vec2): ZoneDef {
  return host.regionDef ? host.regionDef(regionId, pos) : host.zone;
}

function seedOf(host: ZoneActivitiesHost, regionId?: string): number {
  return host.regionSeed ? host.regionSeed(regionId) : host.currentZoneSeed;
}

function pushDoodad(host: ZoneActivitiesHost, regionId: string, d: Doodad): void {
  if (regionId && !d.regionId) d.regionId = regionId;
  if (host.pushRegionDoodad) host.pushRegionDoodad(regionId, d);
  else host.doodads.push(d);
}

function swapDoodadKind(host: ZoneActivitiesHost, d: Doodad, nextKind: Doodad['kind']): void {
  if (d.kind === nextKind) return;
  host.markDoodadsChanged(d);
  d.kind = nextKind;
  host.markDoodadsChanged(d);
}

function isActorIdleForDwell(a: Actor): boolean {
  return !a.casting && (a.vel.x * a.vel.x + a.vel.y * a.vel.y) <= 4;
}

// ===========================================================================
// 1. BIOME-MORPHING WELLS
// ===========================================================================

export function bootSpringWells(
  host: ZoneActivitiesHost,
  def: ZoneDef,
  pois: Vec2[],
  savedCharges?: readonly number[],
): void {
  host.springWells = [];
  if (def.special || def.objective.kind === 'safe' || def.objective.kind === 'waves') return;

  const rng = new Rng((host.currentZoneSeed ^ WELL_CFG.salt) >>> 0);
  const stands = rng.next() < WELL_CFG.chance;
  const count = rng.int(WELL_CFG.count[0], WELL_CFG.count[1]);
  if (!stands) return;

  const pfx = def.id ? `${def.id}:` : '';
  const families = wellFamiliesFor(def.biome, def.tileset);
  for (let i = 0; i < count; i++) {
    const fam = pickWellFamily(families, rng);
    const raw = host.interactSpot(pois, rng, 560, WELL_CFG.portalClear);
    if (!raw) continue;
    const pos = host.clampPos(vec(raw.x, raw.y), WELL_CFG.nodeRadius);
    const tier = host.spoilStoryAt(pos);
    const saved = savedCharges?.[i];
    const charges = saved !== undefined && Number.isFinite(saved)
      ? clamp(Math.floor(saved), 0, WELL_CFG.maxCharges)
      : WELL_CFG.maxCharges;
    const id = `${pfx}well_${i}`;
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: WELL_CFG.nodeRadius,
      tier,
      kind: wellDoodadKindForCharges(fam, charges),
      curioNetId: id,
    };
    pushDoodad(host, def.id, doodad);
    host.springWells.push({
      id,
      regionId: def.id,
      pos: vec(pos.x, pos.y),
      def: fam,
      doodad,
      charges,
      maxCharges: WELL_CFG.maxCharges,
      dwell: 0,
      cooldownUntil: 0,
      lastFullShimmerAt: -Infinity,
    });
  }
  if (host.springWells.length > 0) host.markDoodadsChanged();
}

function canDrinkWell(host: ZoneActivitiesHost, actor: Actor, site: SpringWellSite): boolean {
  if (site.charges <= 0 || host.time < site.cooldownUntil) return false;
  if (!sameStory(actor, site.doodad)) return false;
  if (dist(actor.pos, site.pos) > WELL_CFG.dwellRadius + actor.radius) return false;
  if (!actorNeedsWell(actor)) return false;
  return host.dwellReachable(
    actor.pos,
    site.pos,
    'sight',
    { from: actor.tier ?? 0, to: site.doodad.tier ?? 0 },
  );
}

export function updateSpringWells(host: ZoneActivitiesHost, dt: number): void {
  if (!host.springWells.length) return;
  const hands = host.touchers();
  for (const site of host.springWells) {
    if (site.charges <= 0) {
      site.dwell = 0;
      continue;
    }
    const drinker = hands.find(h => isActorIdleForDwell(h) && canDrinkWell(host, h, site));
    if (!drinker) {
      site.dwell = Math.max(0, site.dwell - dt * 1.6);
      // Tactile Show-Don't-Tell touch: if a completely full hero steps right
      // beside a brimming well, play a whisper-soft water glint (0 charge spent).
      if (host.time - (site.lastFullShimmerAt ?? -Infinity) >= 3.2) {
        const fullVisitor = hands.find(
          h => sameStory(h, site.doodad)
            && dist(h.pos, site.pos) <= 40 + h.radius
            && !actorNeedsWell(h),
        );
        if (fullVisitor) {
          site.lastFullShimmerAt = host.time;
          pushFlash(host, {
            fx: 'sparkle',
            pos: vec(site.pos.x, site.pos.y),
            radius: 20,
            color: site.def.gleam,
            life: 0.25,
            maxLife: 0.25,
            recoveryCueTier: site.doodad.tier,
          });
        }
      }
      continue;
    }
    site.dwell += dt;
    if (site.dwell < WELL_CFG.dwellSec) continue;

    site.dwell = 0;
    site.charges = Math.max(0, site.charges - 1);
    site.cooldownUntil = host.time + WELL_CFG.sipCooldownSec;
    host.markDoodadsChanged(site.doodad);
    if (syncWellDoodadKind(site)) host.markDoodadsChanged(site.doodad);

    const healedLife = host.applyRestore(
      drinker,
      { resource: 'life', amount: drinker.maxLife() * WELL_CFG.lifePct },
      { tags: ['flask'] },
    );
    const healedMana = host.applyRestore(
      drinker,
      { resource: 'mana', amount: drinker.availableMaxMana() * WELL_CFG.manaPct },
      { tags: ['flask'] },
    );
    const gainedFlasks = replenishActorFlaskBanks(drinker);

    if (healedLife > 0 || healedMana > 0 || gainedFlasks > 0) {
      const arc = restorationCueFlash(
        site.pos,
        drinker,
        { profile: 'restoration', color: site.def.accent },
        site.doodad.tier ?? 0,
      );
      if (arc) pushFlash(host, arc as unknown as Record<string, unknown>);
    }
    pushFlash(host, {
      fx: worldMoment('shrineBlessing'),
      pos: vec(site.pos.x, site.pos.y),
      radius: 42,
      color: site.def.accent,
      life: 0.38,
      maxLife: 0.38,
      recoveryCueTier: site.doodad.tier,
    });
  }
}

export function wellDwellTargets(host: ZoneActivitiesHost): { pos: Vec2; frac: number; kind: string }[] {
  const out: { pos: Vec2; frac: number; kind: string }[] = [];
  if (!host.springWells.length) return out;
  const hands = host.touchers();
  if (!hands.length) return out;
  for (const site of host.springWells) {
    if (site.charges <= 0 || host.time < site.cooldownUntil) continue;
    if (!hands.some(h => canDrinkWell(host, h, site))) continue;
    out.push({
      pos: site.pos,
      frac: clamp(site.dwell / WELL_CFG.dwellSec, 0, 1),
      kind: `well:${site.def.id}`,
    });
  }
  return out;
}

// ===========================================================================
// 2. OBSCURED RITUAL ALTARS & CATEGORY I FIELD CURIOS
// ===========================================================================

export function bootFieldCurios(
  host: ZoneActivitiesHost,
  def: ZoneDef,
  pois: Vec2[],
  savedStates?: readonly number[],
): void {
  host.fieldCurios = [];
  host.treasureCritters = [];
  if (def.special || def.objective.kind === 'safe' || def.objective.kind === 'waves' || def.spoils === 'none') {
    return;
  }

  const rng = new Rng((host.currentZoneSeed ^ CURIO_CFG.salt) >>> 0);
  const stands = rng.next() < CURIO_CFG.chance;
  const count = rng.int(CURIO_CFG.count[0], CURIO_CFG.count[1]);
  if (!stands) return;

  const chosenKinds = new Set<FieldCurioKind>();
  for (let i = 0; i < count; i++) {
    let kind = pickFieldCurioKind(rng, def.biome);
    if (chosenKinds.has(kind)) {
      const retry = pickFieldCurioKind(rng, def.biome);
      if (!chosenKinds.has(retry)) kind = retry;
    } else {
      rng.next();
    }
    chosenKinds.add(kind);

    const raw = host.interactSpot(pois, rng, 580, CURIO_CFG.portalClear);
    if (!raw) continue;
    const radius = kind === 'ritual_altar' ? CURIO_CFG.ritual.plinthRadius : 15;
    const pos = host.clampPos(vec(raw.x, raw.y), radius);
    const tier = host.spoilStoryAt(pos);
    const siteSeed = (host.currentZoneSeed ^ Math.imul(i + 1, 0x9e3779b1) ^ CURIO_CFG.salt) >>> 0;
    const saved = savedStates?.[i];
    const memoState = saved !== undefined && Number.isFinite(saved)
      ? clamp(Math.floor(saved), 0, 30)
      : CURIO_MEMO_STATE.UNTOUCHED;

    const site = createCurioSite(host, def, i, kind, pos, tier, siteSeed, memoState);
    host.fieldCurios.push(site);
  }
  if (host.fieldCurios.length > 0) host.markDoodadsChanged();
}

function createCurioSite(
  host: ZoneActivitiesHost,
  zoneDef: ZoneDef,
  index: number,
  kind: FieldCurioKind,
  pos: Vec2,
  tier: number,
  siteSeed: number,
  memoState: number,
): FieldCurioSite {
  const regionId = zoneDef.id;
  const pfx = regionId ? `${regionId}:` : '';
  const id = `${pfx}curio_${index}_${kind}`;
  const outRng = deriveCurioOutcomeRng(siteSeed, 0x2f71a5);
  const auxDoodads: Doodad[] = [];

  if (kind === 'ritual_altar') {
    const outcome = outRng.next() < CURIO_CFG.ritual.sanctifiedChance ? 'sanctified' : 'cursed';
    const retried = memoState === CURIO_MEMO_STATE.TRIAL_RETRIED;
    const effectiveMemo = retried ? CURIO_MEMO_STATE.UNCOVERED : memoState;
    const plinthKind = effectiveMemo === CURIO_MEMO_STATE.SPENT ? 'ritual_plinth_spent'
      : effectiveMemo === CURIO_MEMO_STATE.UNCOVERED ? 'ritual_plinth_ready'
        : 'ritual_plinth_buried';
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.ritual.plinthRadius,
      tier,
      kind: plinthKind,
      curioNetId: `${id}_plinth`,
    };
    pushDoodad(host, regionId, doodad);

    if (effectiveMemo === CURIO_MEMO_STATE.UNTOUCHED) {
      const coverTheme = ritualCoverForBiome(zoneDef.biome);
      const potCount = outRng.int(CURIO_CFG.ritual.coverCount[0], CURIO_CFG.ritual.coverCount[1]);
      for (let p = 0; p < potCount; p++) {
        const a = (p / potCount) * Math.PI * 2 + outRng.range(-0.22, 0.22);
        const d = p === 0 ? outRng.range(0, 5) : outRng.range(CURIO_CFG.ritual.coverRing[0], CURIO_CFG.ritual.coverRing[1] * 0.85);
        const potPos = host.clampPos(vec(pos.x + Math.cos(a) * d, pos.y + Math.sin(a) * d), 13);
        const pot: Doodad = {
          pos: potPos,
          radius: outRng.range(10.5, 13.5),
          tier,
          kind: coverTheme.potKind,
          rot: outRng.range(0, Math.PI * 2),
          curioCoverId: id,
          curioNetId: `${id}_pot_${p}`,
        };
        pushDoodad(host, regionId, pot);
        auxDoodads.push(pot);
      }
    }

    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads, memoState: effectiveMemo, dwell: 0, lastStruckAt: -Infinity,
      ritual: {
        outcome,
        roster: CURIO_CFG.ritual.roster,
        trialActive: false,
        retried,
        waveIndex: 0,
        waveStartedAt: 0,
        braziers: [],
        bornTag: `curio_ritual:${id}`,
      },
    };
  }

  if (kind === 'ossuary_casket') {
    const roll = outRng.next();
    const outcome = roll < CURIO_CFG.casket.hoardChance ? 'hoard'
      : roll < CURIO_CFG.casket.hoardChance + CURIO_CFG.casket.scarabChance ? 'scarabs'
        : 'sentinel';
    const spent = memoState === CURIO_MEMO_STATE.SPENT;
    const straps = spent ? 0 : memoState === 21 ? 1 : memoState === 22 ? 2 : CURIO_CFG.casket.maxStraps;
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.casket.radius,
      tier,
      rot: outRng.range(-0.35, 0.35),
      kind: spent ? 'casket_open' : `casket_strapped_${straps}`,
      curioNetId: `${id}_casket`,
      ...(spent ? {} : { curioStrikeId: id }),
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads, memoState: spent ? CURIO_MEMO_STATE.SPENT : memoState,
      dwell: 0, lastStruckAt: -Infinity,
      casket: { straps, outcome },
    };
  }

  if (kind === 'sealed_waystone') {
    const sealDef = waystoneSealForBiome(zoneDef.biome);
    const spent = memoState === CURIO_MEMO_STATE.SPENT;
    const wear = spent
      ? CURIO_CFG.waystone.maxHits
      : (memoState >= 23 && memoState <= 25)
        ? (memoState - 22)
        : 0;
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.waystone.radius,
      tier,
      kind: spent ? sealDef.unsealedKind : (sealDef.wearKinds[wear] ?? sealDef.wearKinds[0]),
      curioNetId: `${id}_waystone`,
      ...(spent ? {} : { curioStrikeId: id }),
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads, memoState: spent ? CURIO_MEMO_STATE.SPENT : memoState,
      dwell: 0, lastStruckAt: -Infinity,
      waystone: { sealDef, wear },
    };
  }

  if (kind === 'shallow_grave') {
    const ambush = outRng.next() < CURIO_CFG.grave.ambushChance;
    const spent = memoState === CURIO_MEMO_STATE.SPENT;
    const flushed = memoState >= CURIO_MEMO_STATE.UNCOVERED;
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.grave.radius,
      tier,
      rot: outRng.range(-0.4, 0.4),
      kind: spent ? 'scavenger_grave_dug' : 'scavenger_grave',
      curioNetId: `${id}_grave`,
    };
    pushDoodad(host, regionId, doodad);
    if (!flushed) {
      const crows = outRng.int(CURIO_CFG.grave.crowCount[0], CURIO_CFG.grave.crowCount[1]);
      for (let c = 0; c < crows; c++) {
        const a = (c / crows) * Math.PI * 2 + outRng.range(0, 0.9);
        const d = outRng.range(20, 32);
        const cPos = vec(pos.x + Math.cos(a) * d, pos.y + Math.sin(a) * d);
        const crow: Doodad = {
          pos: cPos,
          radius: 7,
          tier,
          kind: 'grave_perched_crow',
          rot: Math.atan2(pos.y - cPos.y, pos.x - cPos.x),
          curioNetId: `${id}_crow_${c}`,
        };
        pushDoodad(host, regionId, crow);
        auxDoodads.push(crow);
      }
    }
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads, memoState: spent ? CURIO_MEMO_STATE.SPENT : flushed ? CURIO_MEMO_STATE.UNCOVERED : CURIO_MEMO_STATE.UNTOUCHED,
      dwell: 0, lastStruckAt: -Infinity,
      grave: { crowsFlushed: flushed, ambush },
    };
  }

  if (kind === 'alchemist_still') {
    const brewDef = alchemistBrewForBiome(zoneDef.biome);
    const spent = memoState === CURIO_MEMO_STATE.SPENT;
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.still.radius,
      tier,
      rot: outRng.range(-0.22, 0.22),
      kind: spent ? brewDef.kindSpent : brewDef.kindReady,
      curioNetId: `${id}_still`,
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads, memoState: spent ? CURIO_MEMO_STATE.SPENT : CURIO_MEMO_STATE.UNTOUCHED,
      dwell: 0, lastStruckAt: -Infinity,
      still: { brewDef },
    };
  }

  if (kind === 'weapon_rack') {
    const rackDef = weaponRackForBiome(zoneDef.biome);
    const spent = memoState === CURIO_MEMO_STATE.SPENT;
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.rack.radius,
      tier,
      rot: outRng.range(-0.25, 0.25),
      kind: spent ? rackDef.kindSpent : rackDef.kindReady,
      curioNetId: `${id}_rack`,
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads, memoState: spent ? CURIO_MEMO_STATE.SPENT : CURIO_MEMO_STATE.UNTOUCHED,
      dwell: 0, lastStruckAt: -Infinity,
      rack: { rackDef },
    };
  }

  if (kind === 'wayfarer_hearth') {
    const lit = memoState === CURIO_MEMO_STATE.SPENT;
    const hasVisitor = outRng.next() < CURIO_CFG.hearth.visitorChance;
    const visitorOutcome: 'none' | 'cache' | 'stalkers' = !hasVisitor
      ? 'none'
      : outRng.next() < CURIO_CFG.hearth.stalkerShare
        ? 'stalkers'
        : 'cache';
    let emberRing: Doodad | undefined;
    if (lit) {
      emberRing = {
        pos: vec(pos.x, pos.y),
        radius: CURIO_CFG.hearth.warmRadius,
        tier,
        kind: 'wayfarer_ember_ring',
        curioNetId: `${id}_hearth_ring`,
      };
      pushDoodad(host, regionId, emberRing);
    }
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.hearth.radius,
      tier,
      rot: outRng.range(0, Math.PI * 2),
      kind: lit ? 'wayfarer_fire_lit' : 'wayfarer_fire_cold',
      curioNetId: `${id}_hearth`,
      ...(lit ? {} : { curioStrikeId: id }),
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads, memoState: lit ? CURIO_MEMO_STATE.SPENT : CURIO_MEMO_STATE.UNTOUCHED,
      dwell: 0, lastStruckAt: -Infinity,
      hearth: {
        lit,
        kindledAt: lit ? -100 : -Infinity,
        visitorOutcome,
        visitorResolved: lit, // re-entering a saved lit hearth doesn't re-roll its visitor
        emberRing,
        warmPulseAcc: 0,
      },
    };
  }

  if (kind === 'blood_chalice') {
    const wakesAvatar = outRng.next() < CURIO_CFG.chalice.avatarChance;
    const taps = memoState === CURIO_MEMO_STATE.SPENT ? 3
      : memoState === 12 ? 2
      : memoState === 11 ? 1
      : 0;
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.chalice.radius,
      tier,
      rot: outRng.range(-0.2, 0.2),
      kind: taps >= 3 ? 'blood_chalice_spent' : `blood_chalice_${taps}`,
      curioNetId: `${id}_chalice`,
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads, memoState: taps >= 3 ? CURIO_MEMO_STATE.SPENT : memoState,
      dwell: 0, lastStruckAt: -Infinity,
      chalice: { taps, cooldownUntil: -Infinity, wakesAvatar },
    };
  }

  if (kind === 'iron_cage') {
    const visualMood: 'calm' | 'feral' = outRng.next() < CURIO_CFG.cage.calmChance ? 'calm' : 'feral';
    const isMimic = visualMood === 'calm' && outRng.next() < CURIO_CFG.cage.mimicChance;
    const outcome: 'ally' | 'abomination' = (visualMood === 'calm' && !isMimic) ? 'ally' : 'abomination';
    const spent = memoState === CURIO_MEMO_STATE.SPENT;
    const chains = spent ? 0 : memoState === 26 ? 1 : memoState === 27 ? 2 : CURIO_CFG.cage.maxChains;
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.cage.radius,
      tier,
      rot: outRng.range(-0.18, 0.18),
      kind: spent ? 'iron_cage_open' : `iron_cage_${visualMood}_${chains}`,
      curioNetId: `${id}_cage`,
      ...(spent ? {} : { curioStrikeId: id }),
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads, memoState: spent ? CURIO_MEMO_STATE.SPENT : memoState,
      dwell: 0, lastStruckAt: -Infinity,
      cage: { chains, visualMood, outcome },
    };
  }

  if (kind === 'muster_instrument') {
    const instDef = musterInstrumentForBiome(zoneDef.biome) ?? FALLBACK_MUSTER_INSTRUMENT;
    const rung = memoState === CURIO_MEMO_STATE.SPENT;
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.muster.radius,
      tier,
      rot: outRng.range(-0.2, 0.2),
      kind: rung ? instDef.kindSpent : instDef.kindReady,
      curioNetId: `${id}_muster`,
      ...(rung ? {} : { curioStrikeId: id }),
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads, memoState: rung ? CURIO_MEMO_STATE.SPENT : CURIO_MEMO_STATE.UNTOUCHED,
      dwell: 0, lastStruckAt: -Infinity,
      muster: { instDef, rung, rungAt: -Infinity },
    };
  }

  if (kind === 'sinking_coffer') {
    const theme = sinkingCofferForBiome(zoneDef.biome);
    const state: 'dormant' | 'opened' | 'submerged' =
      memoState === CURIO_MEMO_STATE.SPENT ? 'opened'
      : memoState === 4 ? 'submerged'
      : 'dormant';
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.coffer.radius,
      tier,
      rot: outRng.range(-0.25, 0.25),
      kind: state === 'opened' ? theme.openedKind
        : state === 'submerged' ? theme.submergedKind
        : theme.stageKinds[0],
      curioNetId: `${id}_coffer`,
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads, memoState,
      dwell: 0, lastStruckAt: -Infinity,
      coffer: {
        theme,
        woken: state !== 'dormant',
        sunkElapsed: state === 'submerged' ? CURIO_CFG.coffer.sinkDurationSec : 0,
        state,
      },
    };
  }

  // 'glitter_hoard'
  const outcome = outRng.next() < CURIO_CFG.glitter.scuttlerChance ? 'scuttler' : 'beetles';
  const hoardKind = glitterHoardKindForBiome(zoneDef.biome);
  const spent = memoState === CURIO_MEMO_STATE.SPENT;
  const doodad: Doodad = {
    pos: vec(pos.x, pos.y),
    radius: CURIO_CFG.glitter.radius,
    tier,
    rot: outRng.range(0, Math.PI * 2),
    kind: spent
      ? (hoardKind === 'glitter_hoard_log' ? 'debris_splinters' : 'debris_rubble')
      : hoardKind,
    curioNetId: `${id}_glitter`,
    ...(spent ? {} : { curioCoverId: id }),
  };
  pushDoodad(host, regionId, doodad);
  return {
    id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
    doodad, auxDoodads, memoState: spent ? CURIO_MEMO_STATE.SPENT : CURIO_MEMO_STATE.UNTOUCHED,
    dwell: 0, lastStruckAt: -Infinity,
    glitter: { outcome },
  };
}

function dropCurioSpoils(
  host: ZoneActivitiesHost,
  regionId: string | undefined,
  pos: Vec2,
  tier: number,
  spoilSeed: number,
  opts: { potencyBonus?: number; guaranteedRarity?: ItemRarity; gemChance?: number; orbs?: number },
): void {
  const spoilRng = deriveCurioOutcomeRng(spoilSeed, 0x77b10c);
  const z = zoneOf(host, regionId, pos);
  host.withSpoilStory(tier, () => {
    const potency = host.contentPotencyAt(pos) + (opts.potencyBonus ?? 0);
    if (!host.spoilsSealed(regionId, pos)) {
      const results = resolveLootTable(selectContainerLoot('chest', z), {
        ilvl: Math.max(1, z.level),
        sourceId: 'chest',
        ...(potency > 0 ? { potency } : {}),
      });
      for (const r of results) {
        host.mintLootResult(pos, r, false, 'chest');
      }
      if (opts.guaranteedRarity) {
        const gear = rollItem({
          ilvl: Math.max(1, z.level),
          rarityWeights: { [opts.guaranteedRarity]: 1 },
          ...(potency > 0 ? { potency } : {}),
        });
        if (gear) host.dropGearAt(vec(pos.x + 8, pos.y + 6), gear);
      }
      if (opts.gemChance && spoilRng.next() < opts.gemChance) {
        host.dropGemAt(vec(pos.x - 6, pos.y + 6));
      }
    }
    const orbCount = opts.orbs ?? 2;
    for (let i = 0; i < orbCount; i++) {
      host.shedOrb(i % 2 === 0 ? 'life' : 'mana', pos, { scatter: 24, life: 14, tier });
    }
  });
}

/** Encode a site's ZoneMemory integer code, flagging active abandoned trials
 *  as `TRIAL_RETRIED` so returning players can still complete the trial fairly
 *  without infinite XP farming on wave 1/2. */
export function persistedCurioMemoState(site: FieldCurioSite): number {
  if (site.kind === 'ritual_altar' && site.ritual && (site.ritual.trialActive || site.ritual.retried)
    && site.memoState !== CURIO_MEMO_STATE.SPENT) {
    return CURIO_MEMO_STATE.TRIAL_RETRIED;
  }
  if (site.kind === 'blood_chalice' && site.chalice) {
    if (site.chalice.taps >= CURIO_CFG.chalice.maxTaps) return CURIO_MEMO_STATE.SPENT;
    if (site.chalice.taps === 2) return 12;
    if (site.chalice.taps === 1) return 11;
    return CURIO_MEMO_STATE.UNTOUCHED;
  }
  if (site.kind === 'sinking_coffer' && site.coffer) {
    if (site.coffer.state === 'opened') return CURIO_MEMO_STATE.SPENT;
    if (site.coffer.state === 'submerged') return 4;
  }
  if (site.kind === 'ossuary_casket' && site.casket) {
    if (site.casket.straps <= 0) return CURIO_MEMO_STATE.SPENT;
    if (site.casket.straps === 1) return 21;
    if (site.casket.straps === 2) return 22;
  }
  if (site.kind === 'sealed_waystone' && site.waystone) {
    if (site.waystone.wear >= CURIO_CFG.waystone.maxHits) return CURIO_MEMO_STATE.SPENT;
    if (site.waystone.wear >= 1 && site.waystone.wear <= 3) return 22 + site.waystone.wear;
  }
  if (site.kind === 'iron_cage' && site.cage) {
    if (site.cage.chains <= 0) return CURIO_MEMO_STATE.SPENT;
    if (site.cage.chains === 1) return 26;
    if (site.cage.chains === 2) return 27;
  }
  return site.memoState;
}

/** Called from World.popBrittle whenever a doodad wearing `curioCoverId` breaks. */
export function onCurioBrittlePopped(host: ZoneActivitiesHost, popped: Doodad): void {
  const cid = popped.curioCoverId;
  if (!cid) return;
  const site = host.fieldCurios.find(s => s.id === cid);
  if (!site) return;

  if (site.kind === 'glitter_hoard' && site.memoState < CURIO_MEMO_STATE.SPENT && site.glitter) {
    site.memoState = CURIO_MEMO_STATE.SPENT;
    const rng = deriveCurioOutcomeRng(site.seed, 0x81e4b3);
    const zLvl = Math.max(1, zoneOf(host, site.regionId, site.pos).level);
    if (site.glitter.outcome === 'scuttler') {
      const scuttler = host.spawnCurioMonster(
        'gilded_scuttler',
        zLvl,
        site.pos,
        site.tier,
        'host',
        undefined,
        undefined,
        undefined,
        site.regionId,
      );
      if (scuttler) {
        host.treasureCritters.push({
          actorId: scuttler.id,
          regionId: site.regionId,
          kind: 'scuttler',
          despawnAt: host.time + CURIO_CFG.glitter.scuttlerLifespanSec,
          lastHitDropAt: -Infinity,
        });
      }
    } else {
      const n = rng.int(CURIO_CFG.glitter.beetleCount[0], CURIO_CFG.glitter.beetleCount[1]);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rng.range(-0.25, 0.25);
        const d = rng.range(16, 36);
        const at = host.clampPos(vec(site.pos.x + Math.cos(a) * d, site.pos.y + Math.sin(a) * d), 6);
        const b = host.spawnCurioMonster('jewel_beetle', zLvl, at, site.tier, 'host', undefined, undefined, undefined, site.regionId);
        if (b) {
          host.treasureCritters.push({
            actorId: b.id,
            regionId: site.regionId,
            kind: 'beetle',
            despawnAt: host.time + CURIO_CFG.glitter.beetleLifespanSec + rng.range(0, 1.8),
            lastHitDropAt: -Infinity,
          });
        }
      }
    }
    pushFlash(host, {
      fx: 'sparkle',
      pos: vec(site.pos.x, site.pos.y),
      radius: 44,
      color: '#ffe066',
      life: 0.35,
      maxLife: 0.35,
      recoveryCueTier: site.tier,
    });
    return;
  }

  if (site.kind === 'ritual_altar' && site.memoState === CURIO_MEMO_STATE.UNTOUCHED) {
    const remaining = site.auxDoodads.filter(d => !d.gone && host.doodads.includes(d));
    if (remaining.length <= CURIO_CFG.ritual.unveilAtRemaining) {
      for (const rem of remaining) {
        rem.gone = true;
        const idx = host.doodads.indexOf(rem);
        if (idx >= 0) host.doodads.splice(idx, 1);
      }
      site.auxDoodads = [];
      site.memoState = CURIO_MEMO_STATE.UNCOVERED;
      swapDoodadKind(host, site.doodad, 'ritual_plinth_ready');
      host.markDoodadsChanged();
      pushFlash(host, {
        fx: worldMoment('shrineBlessing'),
        pos: vec(site.pos.x, site.pos.y),
        radius: 48,
        color: '#e88a4e',
        life: 0.42,
        maxLife: 0.42,
        recoveryCueTier: site.tier,
      });
    }
  }
}

/** Called from strikeSurfaces / updateProjectiles / resolveImpactHit when a curio doodad is hit. */
export function onCurioDoodadStruck(
  host: ZoneActivitiesHost,
  d: Doodad,
  striker: Actor | null,
  dominantType: DamageType | null | undefined,
  forceHeavy = false,
): void {
  const sid = d.curioStrikeId;
  if (!sid || d.gone) return;
  const site = host.fieldCurios.find(s => s.id === sid);
  if (!site || site.memoState === CURIO_MEMO_STATE.SPENT) return;

  if (site.kind === 'ossuary_casket' && site.casket) {
    const heavy = forceHeavy || (striker ? isHeavyCasketSmash(striker.effectiveWeight(), false) : false);
    if (!heavy && host.time - site.lastStruckAt < CURIO_CFG.casket.hitIcdSec) return;
    site.lastStruckAt = host.time;

    site.casket.straps = heavy ? 0 : Math.max(0, site.casket.straps - 1);
    pushFlash(host, {
      fx: worldMoment('doodadBreak'),
      pos: vec(site.pos.x, site.pos.y),
      radius: site.casket.straps === 0 ? 52 : 30,
      color: site.casket.straps === 0 ? '#ffd884' : '#a8b0bc',
      life: 0.3,
      maxLife: 0.3,
      recoveryCueTier: site.tier,
    });

    if (site.casket.straps > 0) {
      swapDoodadKind(host, site.doodad, `casket_strapped_${site.casket.straps}`);
      return;
    }

    site.doodad.curioStrikeId = undefined;
    site.memoState = CURIO_MEMO_STATE.SPENT;
    swapDoodadKind(host, site.doodad, 'casket_open');

    const rng = deriveCurioOutcomeRng(site.seed, 0x55c21d);
    const zLvl = Math.max(1, zoneOf(host, site.regionId, site.pos).level);
    if (site.casket.outcome === 'hoard') {
      dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed, {
        potencyBonus: 0.55,
        guaranteedRarity: 'magic',
        gemChance: 0.5,
        orbs: 2,
      });
    } else if (site.casket.outcome === 'scarabs') {
      const n = rng.int(CURIO_CFG.casket.scarabCount[0], CURIO_CFG.casket.scarabCount[1]);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rng.range(-0.2, 0.2);
        const distR = rng.range(16, 36);
        const at = host.clampPos(vec(site.pos.x + Math.cos(a) * distR, site.pos.y + Math.sin(a) * distR), 6);
        const b = host.spawnCurioMonster('jewel_beetle', zLvl, at, site.tier, 'host', undefined, undefined, undefined, site.regionId);
        if (b) {
          host.treasureCritters.push({
            actorId: b.id,
            regionId: site.regionId,
            kind: 'beetle',
            despawnAt: host.time + CURIO_CFG.glitter.beetleLifespanSec,
            lastHitDropAt: -Infinity,
          });
        }
      }
    } else {
      const sentinelId = zLvl >= 9 && MONSTERS.barrow_swordsaint ? 'barrow_swordsaint'
        : zLvl >= 5 && MONSTERS.sarcophate_legionary ? 'sarcophate_legionary'
          : 'skeleton_warrior';
      host.spawnCurioMonster(sentinelId, zLvl, site.pos, site.tier, 'host', 'magic', undefined, undefined, site.regionId);
      dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed ^ 0x19, { potencyBonus: 0.25, orbs: 1 });
    }
    return;
  }

  if (site.kind === 'sealed_waystone' && site.waystone) {
    const sealDef = site.waystone.sealDef;
    const countered = strikeCountersWaystone(sealDef, dominantType);
    if (!countered && host.time - site.lastStruckAt < CURIO_CFG.waystone.hitIcdSec) return;
    site.lastStruckAt = host.time;

    site.waystone.wear = countered
      ? CURIO_CFG.waystone.maxHits
      : Math.min(CURIO_CFG.waystone.maxHits, site.waystone.wear + 1);

    pushFlash(host, {
      fx: countered ? worldMoment('shrineBlessing') : worldMoment('doodadBreak'),
      pos: vec(site.pos.x, site.pos.y),
      radius: site.waystone.wear >= CURIO_CFG.waystone.maxHits ? 64 : 28,
      color: countered ? sealDef.coreColor : sealDef.shellColor,
      life: site.waystone.wear >= CURIO_CFG.waystone.maxHits ? 0.45 : 0.24,
      maxLife: site.waystone.wear >= CURIO_CFG.waystone.maxHits ? 0.45 : 0.24,
      recoveryCueTier: site.tier,
    });

    if (site.waystone.wear < CURIO_CFG.waystone.maxHits) {
      swapDoodadKind(host, site.doodad, sealDef.wearKinds[site.waystone.wear] ?? sealDef.wearKinds[3]);
      return;
    }

    site.doodad.curioStrikeId = undefined;
    site.memoState = CURIO_MEMO_STATE.SPENT;
    swapDoodadKind(host, site.doodad, sealDef.unsealedKind);

    const statusId = attunedStatus(sealDef.weakTo);
    const tint = toneTint(sealDef.weakTo);
    for (const a of host.actors) {
      if (a.dead || a.downed || a.team !== 'player') continue;
      if (!sameStory(a, site.doodad)) continue;
      if (dist(a.pos, site.pos) > CURIO_CFG.waystone.buffRadius + a.radius) continue;
      a.applyStatus(statusId, 0, 6, sealDef.name);
      a.addBuff({
        type: 'buff',
        id: `waystone_${sealDef.id}`,
        label: sealDef.name,
        duration: CURIO_CFG.waystone.buffDurationSec,
        mods: sealDef.buffMods,
      });
    }
    pushFlash(host, {
      fx: worldMoment('shrineBlessing'),
      pos: vec(site.pos.x, site.pos.y),
      radius: CURIO_CFG.waystone.buffRadius,
      color: tint,
      life: 0.4,
      maxLife: 0.4,
      recoveryCueTier: site.tier,
    });
    host.withSpoilStory(site.tier, () => {
      if (!host.spoilsSealed(site.regionId, site.pos)) host.dropGemAt(vec(site.pos.x, site.pos.y + 10));
      host.shedOrb('mana', site.pos, { scatter: 20, tier: site.tier });
    });
    return;
  }

  // Category II #7: Striking an unlit Wayfarer Fire-Ring with Fire damage kindles it instantly!
  if (site.kind === 'wayfarer_hearth' && site.hearth && !site.hearth.lit) {
    if (dominantType === 'fire') {
      kindleWayfarerHearth(host, site);
    } else if (host.time - site.lastStruckAt >= 0.25) {
      site.lastStruckAt = host.time;
      pushFlash(host, {
        fx: 'sparkle',
        pos: vec(site.pos.x, site.pos.y),
        radius: 16,
        color: '#c8a878',
        life: 0.2,
        maxLife: 0.2,
        recoveryCueTier: site.tier,
      });
    }
    return;
  }

  // Category III #9: Three-Chain Iron Cages (3 hits or 1 heavy smash frees prisoner!)
  if (site.kind === 'iron_cage' && site.cage) {
    const heavy = forceHeavy || (striker ? isHeavyCasketSmash(striker.effectiveWeight(), false) : false);
    if (!heavy && host.time - site.lastStruckAt < CURIO_CFG.cage.hitIcdSec) return;
    site.lastStruckAt = host.time;

    site.cage.chains = heavy ? 0 : Math.max(0, site.cage.chains - 1);
    pushFlash(host, {
      fx: worldMoment('sealBroken'),
      pos: vec(site.pos.x, site.pos.y),
      radius: site.cage.chains === 0 ? 58 : 30,
      color: site.cage.outcome === 'ally' ? '#7ce8ff' : '#ff3848',
      life: 0.34,
      maxLife: 0.34,
      recoveryCueTier: site.tier,
    });

    if (site.cage.chains > 0) {
      swapDoodadKind(host, site.doodad, `iron_cage_${site.cage.visualMood}_${site.cage.chains}`);
      return;
    }

    site.doodad.curioStrikeId = undefined;
    site.memoState = CURIO_MEMO_STATE.SPENT;
    swapDoodadKind(host, site.doodad, 'iron_cage_open');

    const cageRng = deriveCurioOutcomeRng(site.seed, 0x99a41b);
    const lvl = Math.max(1, zoneOf(host, site.regionId, site.pos).level);
    if (site.cage.outcome === 'ally') {
      const allyPool = ['wayfarer_hunter', 'plains_wolf', 'stone_golem'].filter(id => !!MONSTERS[id]);
      const allyId = allyPool[cageRng.int(0, Math.max(0, allyPool.length - 1))] ?? 'wayfarer_hunter';
      const owner = (striker && striker.team === 'player') ? striker : host.touchers()[0];
      if (owner) {
        host.spawnRescuedCageAlly(allyId, lvl, site.pos, owner, CURIO_CFG.cage.allyBaseDurationSec);
      }
      pushFlash(host, {
        fx: worldMoment('summoned'),
        pos: vec(site.pos.x, site.pos.y),
        radius: 52,
        color: '#7ce8ff',
        life: 0.42,
        maxLife: 0.42,
        recoveryCueTier: site.tier,
      });
      host.withSpoilStory(site.tier, () => {
        host.shedOrb('life', site.pos, { scatter: 18, tier: site.tier });
      });
    } else {
      const abomPool = ['brute', 'pain_hound', 'abyssal_vanguard'].filter(id => !!MONSTERS[id]);
      const abomId = abomPool[cageRng.int(0, Math.max(0, abomPool.length - 1))] ?? 'brute';
      const abom = host.spawnCurioMonster(abomId, lvl, site.pos, site.tier, 'host', 'rare', undefined, undefined, site.regionId);
      if (abom) abom.aiAwakened = true;
      pushFlash(host, {
        fx: worldMoment('abyssBreach'),
        pos: vec(site.pos.x, site.pos.y),
        radius: 74,
        color: '#ff3848',
        life: 0.44,
        maxLife: 0.44,
        recoveryCueTier: site.tier,
      });
      dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed ^ 0x44d1, {
        potencyBonus: 0.65,
        guaranteedRarity: 'rare',
        gemChance: 0.65,
        orbs: 2,
      });
    }
    return;
  }

  // Category III #10: Biome-Native Muster Instruments (Gong / Bone-Chime / Drum / Spire / Flesh Nerve-Tympanum!)
  if (site.kind === 'muster_instrument' && site.muster && !site.muster.rung) {
    const { instDef } = site.muster;
    site.muster.rung = true;
    site.muster.rungAt = host.time;
    site.memoState = CURIO_MEMO_STATE.SPENT;
    site.doodad.curioStrikeId = undefined;
    swapDoodadKind(host, site.doodad, instDef.kindSpent);

    const ring: Doodad = {
      pos: vec(site.pos.x, site.pos.y),
      radius: CURIO_CFG.muster.challengeRadius,
      tier: site.tier,
      kind: instDef.ringKind,
      curioNetId: `${site.id}_muster_ring`,
    };
    pushDoodad(host, site.regionId, ring);
    site.muster.challengeRing = ring;
    host.markDoodadsChanged();

    // Biome-authentic acoustic or visceral squelch wave (drawn == tested lure radius!)
    pushFlash(host, {
      fx: instDef.voice,
      pos: vec(site.pos.x, site.pos.y),
      radius: CURIO_CFG.muster.lureRadius,
      color: instDef.accentColor,
      life: 0.85,
      maxLife: 0.85,
      recoveryCueTier: site.tier,
    });
    if (instDef.extraMoment === 'bloodContact') {
      pushFlash(host, {
        fx: worldMoment('bloodContact'),
        pos: vec(site.pos.x, site.pos.y),
        radius: 64,
        color: '#d9386a',
        life: 0.45,
        maxLife: 0.45,
        recoveryCueTier: site.tier,
      });
      pushFlash(host, {
        fx: worldMoment('amalgamRises'),
        pos: vec(site.pos.x, site.pos.y),
        radius: 52,
        color: '#ff487a',
        life: 0.4,
        maxLife: 0.4,
        recoveryCueTier: site.tier,
      });
    }

    host.triggerMusterLure(site.id, site.pos, CURIO_CFG.muster.lureRadius, site.tier);

    for (const a of host.actors) {
      if (a.dead || a.downed || a.team !== 'player' || !sameStory(a, site.doodad)) continue;
      if (dist(a.pos, site.pos) > CURIO_CFG.muster.lureRadius + a.radius) continue;
      a.addBuff({
        type: 'buff',
        id: 'curio_muster_challenge',
        label: instDef.name,
        duration: CURIO_CFG.muster.challengeDurationSec,
        mods: [
          mod('damage', 'increased', 0.22),
          mod('attackSpeed', 'increased', 0.15),
          mod('castSpeed', 'increased', 0.15),
          mod('moveSpeed', 'increased', 0.15),
        ],
      });
    }
  }
}

export function actorNeedsBrew(actor: Actor, brewDef: AlchemistBrewDef): boolean {
  const cur = actor.buffs.get(brewDef.buffId);
  return !cur || cur.stacks < brewDef.stacks || cur.remaining <= 0;
}

export function actorNeedsCoating(actor: Actor, rackDef: WeaponRackDef): boolean {
  const cur = actor.buffs.get(rackDef.buffId);
  return !cur || cur.stacks < rackDef.charges || cur.remaining <= 0;
}

function kindleWayfarerHearth(host: ZoneActivitiesHost, site: FieldCurioSite): void {
  const hearth = site.hearth;
  if (!hearth || hearth.lit) return;
  hearth.lit = true;
  hearth.kindledAt = host.time;
  site.dwell = 0;
  site.memoState = CURIO_MEMO_STATE.SPENT;
  site.doodad.curioStrikeId = undefined;
  swapDoodadKind(host, site.doodad, 'wayfarer_fire_lit');

  if (!hearth.emberRing) {
    const emberRing: Doodad = {
      pos: vec(site.pos.x, site.pos.y),
      radius: CURIO_CFG.hearth.warmRadius,
      tier: site.tier,
      kind: 'wayfarer_ember_ring',
      curioNetId: `${site.id}_hearth_ring`,
    };
    pushDoodad(host, site.regionId, emberRing);
    hearth.emberRing = emberRing;
  }
  host.markDoodadsChanged();
  pushFlash(host, {
    fx: worldMoment('shrineBlessing'),
    pos: vec(site.pos.x, site.pos.y),
    radius: 78,
    color: '#ffa24a',
    life: 0.48,
    maxLife: 0.48,
    recoveryCueTier: site.tier,
  });
}

function pickHearthStalkerId(z: ZoneDef, rng: Rng): string {
  const level = Math.max(1, z.level);
  const localTable = z.packs?.table ?? [];
  const eligible = localTable
    .map(e => ({ id: e.id, w: e.weight * presenceMul(e.presence, level) * presenceMul(MONSTERS[e.id]?.presence, level) }))
    .filter(e => e.w > 0 && MONSTERS[e.id] && !MONSTERS[e.id].boss && !MONSTERS[e.id].passive);
  if (eligible.length > 0) {
    let tot = 0;
    for (const e of eligible) tot += e.w;
    let r = rng.next() * tot;
    for (const e of eligible) { r -= e.w; if (r <= 0) return e.id; }
  }
  for (const fb of ['shadow_stalker', 'dire_wolf', 'wraith', 'wolf', 'zombie']) {
    if (MONSTERS[fb]) return fb;
  }
  return 'zombie';
}

function pickRitualMonsterId(z: ZoneDef, roster: RitualWaveRosterSpec, rng: Rng): string {
  const level = Math.max(1, z.level);
  if (roster.blendBiomeShare && roster.blendBiomeShare > 0 && rng.next() < roster.blendBiomeShare) {
    const localTable = z.packs?.table ?? [];
    const eligible = localTable
      .map(e => ({ id: e.id, w: e.weight * presenceMul(e.presence, level) * presenceMul(MONSTERS[e.id]?.presence, level) }))
      .filter(e => e.w > 0 && MONSTERS[e.id] && !MONSTERS[e.id].boss && !MONSTERS[e.id].passive);
    if (eligible.length > 0) {
      let tot = 0;
      for (const e of eligible) tot += e.w;
      let r = rng.next() * tot;
      for (const e of eligible) { r -= e.w; if (r <= 0) return e.id; }
    }
  }

  if (roster.faction && FACTIONS[roster.faction]) {
    const members = Object.values(MONSTERS).filter(
      m => m.faction === roster.faction && !m.boss && !m.passive && presenceMul(m.presence, level) > 0,
    );
    if (members.length > 0) {
      return members[rng.int(0, members.length - 1)].id;
    }
  }

  const rows = (roster.kin ?? [])
    .map(k => ({ id: k.id, w: k.weight * presenceMul(k.presence, level) }))
    .filter(k => k.w > 0 && !!MONSTERS[k.id]);
  if (!rows.length) return 'abyssal_crawler';
  let total = 0;
  for (const r of rows) total += r.w;
  let roll = rng.next() * total;
  for (const r of rows) {
    roll -= r.w;
    if (roll <= 0) return r.id;
  }
  return rows[rows.length - 1].id;
}

function spawnRitualWave(host: ZoneActivitiesHost, site: FieldCurioSite, waveIdx: number): void {
  const rit = site.ritual;
  if (!rit) return;
  const rng = deriveCurioOutcomeRng(site.seed, 0x9100 + waveIdx * 977);
  const band = CURIO_CFG.ritual.waveCounts[Math.min(waveIdx - 1, CURIO_CFG.ritual.waveCounts.length - 1)];
  const count = rng.int(band[0], band[1]);
  const z = zoneOf(host, site.regionId, site.pos);
  const level = Math.max(1, z.level);

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rng.range(-0.3, 0.3);
    const d = rng.range(CURIO_CFG.ritual.spawnBand[0], CURIO_CFG.ritual.spawnBand[1]);
    const at = host.clampPos(vec(site.pos.x + Math.cos(a) * d, site.pos.y + Math.sin(a) * d), 14);
    const defId = pickRitualMonsterId(z, rit.roster, rng);
    const promote = waveIdx === CURIO_CFG.ritual.waves && i === 0 ? 'rare' : undefined;
    host.spawnCurioMonster(defId, level, at, site.tier, 'groundRising', promote, rit.bornTag, rit.retried, site.regionId);
  }
  rit.waveStartedAt = host.time;
  pushFlash(host, {
    fx: worldMoment('abyssBreach'),
    pos: vec(site.pos.x, site.pos.y),
    radius: 110,
    color: '#c84aff',
    life: 0.45,
    maxLife: 0.45,
    recoveryCueTier: site.tier,
  });
}

function igniteRitualBrazier(host: ZoneActivitiesHost, brazier: Doodad | undefined, tier: number): void {
  if (!brazier || brazier.kind === 'ritual_brazier_lit') return;
  swapDoodadKind(host, brazier, 'ritual_brazier_lit');
  pushFlash(host, {
    fx: worldMoment('riftPour'),
    pos: vec(brazier.pos.x, brazier.pos.y),
    radius: 34,
    color: '#d848ff',
    life: 0.35,
    maxLife: 0.35,
    recoveryCueTier: tier,
  });
}

export function updateFieldCurios(host: ZoneActivitiesHost, dt: number): void {
  const hands = host.touchers();

  for (const site of host.fieldCurios) {
    // 1. Shallow Grave crow flush & dwell excavation
    if (site.kind === 'shallow_grave' && site.grave && site.memoState < CURIO_MEMO_STATE.SPENT) {
      if (!site.grave.crowsFlushed) {
        const approached = hands.some(
          h => sameStory(h, site.doodad) && dist(h.pos, site.pos) <= CURIO_CFG.grave.crowFlushRadius,
        );
        if (approached) {
          site.grave.crowsFlushed = true;
          site.memoState = CURIO_MEMO_STATE.UNCOVERED;
          for (const crow of site.auxDoodads) {
            crow.gone = true;
            const idx = host.doodads.indexOf(crow);
            if (idx >= 0) host.doodads.splice(idx, 1);
            pushFlash(host, {
              fx: worldMoment('doodadBreak'),
              pos: vec(crow.pos.x, crow.pos.y - 8),
              radius: 22,
              color: '#2d323e',
              life: 0.32,
              maxLife: 0.32,
              recoveryCueTier: site.tier,
            });
          }
          site.auxDoodads = [];
          host.markDoodadsChanged();
        }
      }

      if (site.grave.crowsFlushed) {
        const digger = hands.find(
          h => isActorIdleForDwell(h)
            && sameStory(h, site.doodad)
            && dist(h.pos, site.pos) <= CURIO_CFG.grave.dwellRadius + h.radius
            && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
        );
        if (digger) {
          site.dwell += dt;
          if (site.dwell >= CURIO_CFG.grave.dwellSec) {
            site.dwell = 0;
            site.memoState = CURIO_MEMO_STATE.SPENT;
            swapDoodadKind(host, site.doodad, 'scavenger_grave_dug');

            dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed, {
              potencyBonus: 0.35,
              guaranteedRarity: 'magic',
              gemChance: 0.25,
              orbs: 1,
            });
            if (site.grave.ambush) {
              const zLvl = Math.max(1, zoneOf(host, site.regionId, site.pos).level);
              const undeadId = zLvl >= 6 ? 'skeleton_warrior' : 'zombie';
              host.spawnCurioMonster(undeadId, zLvl, site.pos, site.tier, 'groundRising', undefined, undefined, undefined, site.regionId);
            }
          }
        } else {
          site.dwell = Math.max(0, site.dwell - dt * 1.5);
        }
      }
      continue;
    }

    // 2. Obscured Ritual Altar dwell & Cursed Dreadspawn waves
    if (site.kind === 'ritual_altar' && site.ritual && site.memoState === CURIO_MEMO_STATE.UNCOVERED) {
      const rit = site.ritual;
      if (!rit.trialActive) {
        const activator = hands.find(
          h => isActorIdleForDwell(h)
            && sameStory(h, site.doodad)
            && dist(h.pos, site.pos) <= CURIO_CFG.ritual.dwellRadius + h.radius
            && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
        );
        if (activator) {
          site.dwell += dt;
          if (site.dwell >= CURIO_CFG.ritual.dwellSec) {
            site.dwell = 0;
            if (rit.outcome === 'sanctified') {
              site.memoState = CURIO_MEMO_STATE.SPENT;
              swapDoodadKind(host, site.doodad, 'ritual_plinth_sanctified');
              pushFlash(host, {
                fx: worldMoment('shrineBlessing'),
                pos: vec(site.pos.x, site.pos.y),
                radius: 75,
                color: '#ffd878',
                life: 0.5,
                maxLife: 0.5,
                recoveryCueTier: site.tier,
              });
              dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed, {
                potencyBonus: 0.35,
                gemChance: 0.55,
                orbs: 2,
              });
            } else {
              // Cursed Dreadspawn Trial begins!
              rit.trialActive = true;
              rit.waveIndex = 1;
              swapDoodadKind(host, site.doodad, 'ritual_plinth_cursed');
              const sigilRing: Doodad = {
                pos: vec(site.pos.x, site.pos.y),
                radius: CURIO_CFG.ritual.brazierRing + 2,
                tier: site.tier,
                kind: 'ritual_sigil_ring_0',
                curioNetId: `${site.id}_sigil`,
              };
              pushDoodad(host, site.regionId, sigilRing);
              rit.sigilRing = sigilRing;

              const scarRng = deriveCurioOutcomeRng(site.seed, 0x33aa91);
              for (let k = 0; k < 4; k++) {
                const a = (k / 4) * Math.PI * 2 + scarRng.range(-0.2, 0.2);
                const d = scarRng.range(28, 48);
                pushDoodad(host, site.regionId, {
                  pos: host.clampPos(vec(site.pos.x + Math.cos(a) * d, site.pos.y + Math.sin(a) * d), 14),
                  radius: scarRng.range(13, 19),
                  tier: site.tier,
                  kind: 'abyss_crack',
                  rot: scarRng.range(0, Math.PI * 2),
                  curioNetId: `${site.id}_crack_${k}`,
                });
              }
              rit.braziers = [];
              for (let b = 0; b < 3; b++) {
                const a = -Math.PI / 2 + (b / 3) * Math.PI * 2;
                const bPos = host.clampPos(
                  vec(site.pos.x + Math.cos(a) * CURIO_CFG.ritual.brazierRing, site.pos.y + Math.sin(a) * CURIO_CFG.ritual.brazierRing),
                  11,
                );
                const brazier: Doodad = {
                  pos: bPos,
                  radius: 10,
                  tier: site.tier,
                  kind: 'ritual_brazier_cold',
                  curioNetId: `${site.id}_brazier_${b}`,
                };
                pushDoodad(host, site.regionId, brazier);
                rit.braziers.push(brazier);
              }
              host.markDoodadsChanged();
              spawnRitualWave(host, site, 1);
            }
          }
        } else {
          site.dwell = Math.max(0, site.dwell - dt * 1.5);
        }
      } else {
        // Drive active cursed waves, perimeter braziers, and sigil ley-spokes
        let liveBorn = 0;
        for (const a of host.actors) {
          if (!a.dead && a.tag === rit.bornTag) liveBorn++;
        }
        const mercyReady = liveBorn <= 1 && host.time - rit.waveStartedAt >= CURIO_CFG.ritual.waveMercySec;
        if (rit.waveIndex < CURIO_CFG.ritual.waves && (liveBorn === 0 || mercyReady)) {
          igniteRitualBrazier(host, rit.braziers[rit.waveIndex - 1], site.tier);
          if (rit.sigilRing) {
            swapDoodadKind(host, rit.sigilRing, `ritual_sigil_ring_${rit.waveIndex}`);
          }
          rit.waveIndex++;
          spawnRitualWave(host, site, rit.waveIndex);
        } else if (rit.waveIndex >= CURIO_CFG.ritual.waves && liveBorn === 0) {
          for (const b of rit.braziers) igniteRitualBrazier(host, b, site.tier);
          if (rit.sigilRing) {
            swapDoodadKind(host, rit.sigilRing, 'ritual_sigil_spent');
          }
          rit.trialActive = false;
          site.memoState = CURIO_MEMO_STATE.SPENT;
          swapDoodadKind(host, site.doodad, 'ritual_plinth_spent');
          host.markDoodadsChanged();
          pushFlash(host, {
            fx: worldMoment('shrineBlessing'),
            pos: vec(site.pos.x, site.pos.y),
            radius: 120,
            color: '#ffd878',
            life: 0.6,
            maxLife: 0.6,
            recoveryCueTier: site.tier,
          });
          dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed ^ 0xa3f1, {
            potencyBonus: CURIO_CFG.ritual.cursedPotencyBonus,
            guaranteedRarity: 'rare',
            gemChance: 1.0,
            orbs: 3,
          });
        }
      }
    }

    // 3. Category II #5: Wild Alchemist's Stills & Witch-Pots (3-sip Flask Brew Infusers)
    if (site.kind === 'alchemist_still' && site.still && site.memoState < CURIO_MEMO_STATE.SPENT) {
      const { brewDef } = site.still;
      const inRangeHands = hands.filter(
        h => isActorIdleForDwell(h)
          && sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.still.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      const drinker = inRangeHands.find(h => actorNeedsBrew(h, brewDef));
      if (drinker) {
        site.dwell += dt;
        if (site.dwell >= CURIO_CFG.still.dwellSec) {
          site.dwell = 0;
          site.memoState = CURIO_MEMO_STATE.SPENT;
          swapDoodadKind(host, site.doodad, brewDef.kindSpent);

          // Ensure one unambiguous Flask Brew infusion rides the belt at a time.
          for (const other of ALCHEMIST_BREWS) {
            if (other.buffId !== brewDef.buffId && drinker.buffs.has(other.buffId)) {
              drinker.buffs.delete(other.buffId);
            }
          }
          const cueProfile = brewDef.id === 'cinder' ? 'fire' : brewDef.id === 'quicksilver' ? 'cold' : 'physical';
          drinker.addBuff({
            type: 'buff',
            id: brewDef.buffId,
            label: brewDef.name,
            duration: CURIO_CFG.still.buffDurationSec,
            maxStacks: brewDef.stacks,
            stacksOnApply: brewDef.stacks,
            mods: [],
            consumeOnUse: { tags: ['flask'] },
            storedCue: { profile: cueProfile, color: brewDef.liquidColor },
          }, 1, 0, ['flask']);
          // Top off slotted flasks so even a dry belt can test its new brew.
          replenishActorFlaskBanks(drinker);
          const arc = restorationCueFlash(
            site.pos,
            drinker,
            { profile: 'restoration', color: brewDef.liquidColor },
            site.doodad.tier ?? 0,
          );
          if (arc) pushFlash(host, arc as unknown as Record<string, unknown>);
          pushFlash(host, {
            fx: worldMoment('shrineBlessing'),
            pos: vec(site.pos.x, site.pos.y),
            radius: 56,
            color: brewDef.liquidColor,
            life: 0.4,
            maxLife: 0.4,
            recoveryCueTier: site.tier,
          });
        }
      } else {
        site.dwell = Math.max(0, site.dwell - dt * 1.6);
        if (inRangeHands.length > 0 && host.time - (site.still.lastFullShimmerAt ?? -Infinity) >= 2.6) {
          site.still.lastFullShimmerAt = host.time;
          pushFlash(host, {
            fx: 'sparkle',
            pos: vec(site.pos.x, site.pos.y),
            radius: 20,
            color: brewDef.vaporColor,
            life: 0.34,
            maxLife: 0.34,
            recoveryCueTier: site.tier,
          });
        }
      }
    }

    // 4. Category II #6: Battlefield Whetstones, Pitch-Oil Braziers & Frost-Anvils
    if (site.kind === 'weapon_rack' && site.rack && site.memoState < CURIO_MEMO_STATE.SPENT) {
      const { rackDef } = site.rack;
      const inRangeHands = hands.filter(
        h => isActorIdleForDwell(h)
          && sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.rack.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      const bearer = inRangeHands.find(h => actorNeedsCoating(h, rackDef));
      if (bearer) {
        site.dwell += dt;
        if (site.dwell >= CURIO_CFG.rack.dwellSec) {
          site.dwell = 0;
          site.memoState = CURIO_MEMO_STATE.SPENT;
          swapDoodadKind(host, site.doodad, rackDef.kindSpent);

          for (const other of WEAPON_RACKS) {
            if (other.buffId !== rackDef.buffId && bearer.buffs.has(other.buffId)) {
              bearer.buffs.delete(other.buffId);
            }
          }
          const flatAdded = Math.max(3, Math.round(Math.max(1, zoneOf(host, site.regionId, site.pos).level) * 1.65));
          const mods = rackDef.id === 'whetstone'
            ? [mod('addedPhysical', 'flat', flatAdded), mod('damage', 'increased', 0.14)]
            : rackDef.id === 'oil'
              ? [mod('addedFire', 'flat', flatAdded), mod('damage', 'increased', 0.14)]
              : [
                mod('addedCold', 'flat', flatAdded),
                mod('shoveAuthority', 'increased', 0.45),
                mod('impactDamage', 'increased', 0.35),
              ];
          bearer.addBuff({
            type: 'buff',
            id: rackDef.buffId,
            label: rackDef.name,
            duration: CURIO_CFG.rack.buffDurationSec,
            maxStacks: rackDef.charges,
            stacksOnApply: rackDef.charges,
            mods,
            nextHit: { status: rackDef.statusId, statusScale: 1.45 },
            storedCue: { profile: rackDef.damageType, color: rackDef.accentColor },
          });
          pushFlash(host, {
            fx: worldMoment('shrineBlessing'),
            pos: vec(site.pos.x, site.pos.y),
            radius: 52,
            color: rackDef.accentColor,
            life: 0.36,
            maxLife: 0.36,
            recoveryCueTier: site.tier,
          });
        }
      } else {
        site.dwell = Math.max(0, site.dwell - dt * 1.6);
        if (inRangeHands.length > 0 && host.time - (site.rack.lastFullShimmerAt ?? -Infinity) >= 2.6) {
          site.rack.lastFullShimmerAt = host.time;
          pushFlash(host, {
            fx: 'sparkle',
            pos: vec(site.pos.x, site.pos.y),
            radius: 18,
            color: rackDef.accentColor,
            life: 0.3,
            maxLife: 0.3,
            recoveryCueTier: site.tier,
          });
        }
      }
    }

    // 5. Category II #7: Unlit & Kindled Wayfarer Fire-Rings
    if (site.kind === 'wayfarer_hearth' && site.hearth) {
      const hearth = site.hearth;
      if (!hearth.lit) {
        const lighter = hands.find(
          h => isActorIdleForDwell(h)
            && sameStory(h, site.doodad)
            && dist(h.pos, site.pos) <= CURIO_CFG.hearth.dwellRadius + h.radius
            && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
        );
        if (lighter) {
          site.dwell += dt;
          if (site.dwell >= CURIO_CFG.hearth.dwellSec) {
            kindleWayfarerHearth(host, site);
          }
        } else {
          site.dwell = Math.max(0, site.dwell - dt * 1.5);
        }
      } else {
        // Sanctuary Warmth: melt cold/bleed/poison stacks & warm gentle regen inside warmRadius.
        hearth.warmPulseAcc += dt;
        const doWarmRestore = hearth.warmPulseAcc >= 1.0;
        if (doWarmRestore) hearth.warmPulseAcc -= 1.0;

        for (const a of host.actors) {
          if (a.dead || a.downed || a.team !== 'player') continue;
          if (!sameStory(a, site.doodad)) continue;
          if (dist(a.pos, site.pos) > CURIO_CFG.hearth.warmRadius + a.radius) continue;

          for (let si = a.statuses.length - 1; si >= 0; si--) {
            const st = a.statuses[si];
            if (st.id === 'chill' || st.id === 'frozen' || st.id === 'poison' || st.id === 'bleed') {
              st.remaining -= dt * CURIO_CFG.hearth.ailmentThawRate;
              if (st.remaining <= 0) a.statuses.splice(si, 1);
            }
          }
          if (doWarmRestore) {
            const maxL = a.maxLife();
            if (a.life < maxL - 0.5) {
              host.applyRestore(a, { resource: 'life', amount: maxL * CURIO_CFG.hearth.lifeWarmthPctPerSec }, { noEvent: true });
            }
            const maxM = a.availableMaxMana();
            if (maxM > 0 && a.mana < maxM - 0.5) {
              host.applyRestore(a, { resource: 'mana', amount: maxM * CURIO_CFG.hearth.manaWarmthPctPerSec }, { noEvent: true });
            }
          }
        }

        // Drawn-to-the-Flame wilderness surprise (traveler's cache vs. nocturnal stalkers)
        if (!hearth.visitorResolved && hearth.visitorOutcome !== 'none' && host.time - hearth.kindledAt >= CURIO_CFG.hearth.visitorDelaySec) {
          hearth.visitorResolved = true;
          if (hearth.visitorOutcome === 'cache') {
            pushFlash(host, {
              fx: 'sparkle',
              pos: vec(site.pos.x + 14, site.pos.y - 10),
              radius: 44,
              color: '#ffe078',
              life: 0.42,
              maxLife: 0.42,
              recoveryCueTier: site.tier,
            });
            dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed ^ 0x51c3, {
              potencyBonus: 0.35,
              guaranteedRarity: 'magic',
              gemChance: 0.5,
              orbs: 2,
            });
          } else {
            const visRng = deriveCurioOutcomeRng(site.seed, 0x62f8);
            const count = visRng.int(CURIO_CFG.hearth.stalkerCount[0], CURIO_CFG.hearth.stalkerCount[1]);
            const z = zoneOf(host, site.regionId, site.pos);
            const lvl = Math.max(1, z.level);
            for (let i = 0; i < count; i++) {
              const a = (i / count) * Math.PI * 2 + visRng.range(-0.28, 0.28);
              const d = visRng.range(132, 168);
              const at = host.clampPos(vec(site.pos.x + Math.cos(a) * d, site.pos.y + Math.sin(a) * d), 14);
              const defId = pickHearthStalkerId(z, visRng);
              const m = host.spawnCurioMonster(defId, lvl, at, site.tier, 'groundRising', i === 0 ? 'magic' : undefined, undefined, undefined, site.regionId);
              if (m) m.aiAwakened = true;
            }
            pushFlash(host, {
              fx: worldMoment('abyssBreach'),
              pos: vec(site.pos.x, site.pos.y),
              radius: 86,
              color: '#ff7048',
              life: 0.4,
              maxLife: 0.4,
              recoveryCueTier: site.tier,
            });
          }
        }
      }
    }

    // 6. Category III #8: Blood Tithe Chalices (Tap Up to 3x — 20% Max Life per pour!)
    if (site.kind === 'blood_chalice' && site.chalice && site.chalice.taps < CURIO_CFG.chalice.maxTaps) {
      const ch = site.chalice;
      if (host.time >= ch.cooldownUntil) {
        const inRangeHands = hands.filter(
          h => isActorIdleForDwell(h)
            && sameStory(h, site.doodad)
            && dist(h.pos, site.pos) <= CURIO_CFG.chalice.dwellRadius + h.radius
            && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
        );
        const offerer = inRangeHands.find(h => h.life > h.maxLife() * CURIO_CFG.chalice.minSafeLifeFrac);
        if (offerer) {
          site.dwell += dt;
          if (site.dwell >= CURIO_CFG.chalice.dwellSec) {
            site.dwell = 0;
            ch.taps++;
            ch.cooldownUntil = host.time + CURIO_CFG.chalice.tapCooldownSec;

            // Pay the 20% Max Life blood tithe (clamped >= 1 HP so never self-lethal)
            const tithe = offerer.maxLife() * CURIO_CFG.chalice.lifeCostFrac;
            offerer.life = Math.max(1, offerer.life - tithe);
            offerer.hitFlash = 0.16;
            offerer.hitFlashType = 'physical';

            // Visible crimson blood siphon arc streaming FROM the offerer INTO the chalice!
            const siphon = feedingCueFlash(
              offerer.pos,
              { pos: site.pos, tier: site.tier } as Actor,
              { profile: 'flesh', color: '#e62848' },
              'flesh',
              offerer.tier ?? 0,
            );
            if (siphon) pushFlash(host, siphon as unknown as Record<string, unknown>);

            pushFlash(host, {
              fx: worldMoment('bloodContact'),
              pos: vec(site.pos.x, site.pos.y),
              radius: 38 + ch.taps * 14,
              color: '#e62848',
              life: 0.38,
              maxLife: 0.38,
              recoveryCueTier: site.tier,
            });

            if (ch.taps === 1) {
              site.memoState = 11;
              swapDoodadKind(host, site.doodad, 'blood_chalice_1');
              dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed ^ 0x1101, {
                potencyBonus: 0.15,
                orbs: 1,
              });
            } else if (ch.taps === 2) {
              site.memoState = 12;
              swapDoodadKind(host, site.doodad, 'blood_chalice_2');
              dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed ^ 0x2202, {
                potencyBonus: 0.45,
                guaranteedRarity: 'magic',
                gemChance: 0.35,
                orbs: 1,
              });
            } else {
              site.memoState = CURIO_MEMO_STATE.SPENT;
              swapDoodadKind(host, site.doodad, 'blood_chalice_spent');
              dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed ^ 0x3303, {
                potencyBonus: 0.9,
                guaranteedRarity: 'rare',
                gemChance: 1.0,
                orbs: 2,
              });
              if (ch.wakesAvatar) {
                const avatarId = MONSTERS.blood_golem ? 'blood_golem' : 'brute';
                const zLvl = Math.max(1, zoneOf(host, site.regionId, site.pos).level);
                const av = host.spawnCurioMonster(avatarId, zLvl, site.pos, site.tier, 'groundRising', 'rare', undefined, undefined, site.regionId);
                if (av) av.aiAwakened = true;
                pushFlash(host, {
                  fx: worldMoment('amalgamRises'),
                  pos: vec(site.pos.x, site.pos.y),
                  radius: 82,
                  color: '#ff2448',
                  life: 0.48,
                  maxLife: 0.48,
                  recoveryCueTier: site.tier,
                });
              }
            }
          }
        } else {
          site.dwell = Math.max(0, site.dwell - dt * 1.6);
          if (inRangeHands.length > 0 && host.time - (ch.lastRefusalShimmerAt ?? -Infinity) >= 2.2) {
            ch.lastRefusalShimmerAt = host.time;
            pushFlash(host, {
              fx: worldMoment('bloodContact'),
              pos: vec(site.pos.x, site.pos.y),
              radius: 18,
              color: '#7a1828',
              life: 0.25,
              maxLife: 0.25,
              recoveryCueTier: site.tier,
            });
          }
        }
      } else {
        site.dwell = 0;
      }
    }

    // 7. Category III #10: Retire expired Muster Challenge ground rings cleanly
    if (site.kind === 'muster_instrument' && site.muster?.rung && site.muster.challengeRing) {
      if (host.time - site.muster.rungAt >= CURIO_CFG.muster.challengeDurationSec) {
        const ring = site.muster.challengeRing;
        ring.gone = true;
        const idx = host.doodads.indexOf(ring);
        if (idx >= 0) host.doodads.splice(idx, 1);
        site.muster.challengeRing = undefined;
        host.markDoodadsChanged();
      }
    }

    // 8. Category III #11: Sinking / Crumbling Spoil-Coffers (Beat the Clock!)
    if (site.kind === 'sinking_coffer' && site.coffer) {
      const cf = site.coffer;
      if (cf.state === 'dormant') {
        const spotted = hands.some(
          h => sameStory(h, site.doodad) && dist(h.pos, site.pos) <= CURIO_CFG.coffer.wakeRadius,
        );
        if (spotted) {
          cf.woken = true;
          cf.state = 'sinking';
          const gRng = deriveCurioOutcomeRng(site.seed, 0x71cc42);
          const guards = gRng.int(CURIO_CFG.coffer.guardCount[0], CURIO_CFG.coffer.guardCount[1]);
          const z = zoneOf(host, site.regionId, site.pos);
          const lvl = Math.max(1, z.level);
          for (let g = 0; g < guards; g++) {
            const a = (g / guards) * Math.PI * 2 + gRng.range(-0.3, 0.3);
            const d = gRng.range(38, 62);
            const at = host.clampPos(vec(site.pos.x + Math.cos(a) * d, site.pos.y + Math.sin(a) * d), 14);
            const defId = pickHearthStalkerId(z, gRng);
            const m = host.spawnCurioMonster(defId, lvl, at, site.tier, 'groundRising', undefined, undefined, undefined, site.regionId);
            if (m) m.aiAwakened = true;
          }
          pushFlash(host, {
            fx: worldMoment('burrowDust'),
            pos: vec(site.pos.x, site.pos.y),
            radius: 56,
            color: cf.theme.rimColor,
            life: 0.4,
            maxLife: 0.4,
            recoveryCueTier: site.tier,
          });
        }
      } else if (cf.state === 'sinking') {
        cf.sunkElapsed += dt;
        const frac = clamp(cf.sunkElapsed / CURIO_CFG.coffer.sinkDurationSec, 0, 1);
        const stageIdx = Math.min(3, Math.floor(frac * 4));
        const desiredKind = cf.theme.stageKinds[stageIdx];
        if (site.doodad.kind !== desiredKind) {
          swapDoodadKind(host, site.doodad, desiredKind);
        }

        const rescuer = hands.find(
          h => isActorIdleForDwell(h)
            && sameStory(h, site.doodad)
            && dist(h.pos, site.pos) <= CURIO_CFG.coffer.dwellRadius + h.radius
            && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
        );
        if (rescuer) {
          site.dwell += dt;
          if (site.dwell >= CURIO_CFG.coffer.dwellSec) {
            site.dwell = 0;
            cf.state = 'opened';
            site.memoState = CURIO_MEMO_STATE.SPENT;
            swapDoodadKind(host, site.doodad, cf.theme.openedKind);
            pushFlash(host, {
              fx: worldMoment('shrineBlessing'),
              pos: vec(site.pos.x, site.pos.y),
              radius: 64,
              color: '#ffd86b',
              life: 0.42,
              maxLife: 0.42,
              recoveryCueTier: site.tier,
            });
            const early = frac < 0.55;
            dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed ^ 0x88e1, {
              potencyBonus: early ? 0.8 : 0.35,
              guaranteedRarity: early ? 'rare' : 'magic',
              gemChance: early ? 0.85 : 0.35,
              orbs: early ? 2 : 1,
            });
          }
        } else {
          site.dwell = Math.max(0, site.dwell - dt * 1.5);
        }

        if (cf.state === 'sinking' && frac >= 1) {
          cf.state = 'submerged';
          site.dwell = 0;
          site.memoState = 4;
          swapDoodadKind(host, site.doodad, cf.theme.submergedKind);
          pushFlash(host, {
            fx: worldMoment('mireContact'),
            pos: vec(site.pos.x, site.pos.y),
            radius: 48,
            color: cf.theme.rimColor,
            life: 0.4,
            maxLife: 0.4,
            recoveryCueTier: site.tier,
          });
          host.withSpoilStory(site.tier, () => {
            if (!host.spoilsSealed(site.regionId, site.pos)) host.dropEssenceAt(site.pos, 'coarse', 1);
            host.shedOrb('mana', site.pos, { scatter: 16, tier: site.tier });
          });
        }
      }
    }
  }

  // 9. Tick fleeing treasure critters (burrow away cleanly on timeout)
  for (let i = host.treasureCritters.length - 1; i >= 0; i--) {
    const tc = host.treasureCritters[i];
    const actor = host.actors.find(a => a.id === tc.actorId);
    if (!actor || actor.dead) {
      host.treasureCritters.splice(i, 1);
      continue;
    }
    if (host.time >= tc.despawnAt) {
      actor.dead = true;
      const idx = host.actors.indexOf(actor);
      if (idx >= 0) host.actors.splice(idx, 1);
      host.treasureCritters.splice(i, 1);
      pushFlash(host, {
        fx: worldMoment('doodadBreak'),
        pos: vec(actor.pos.x, actor.pos.y),
        radius: tc.kind === 'scuttler' ? 28 : 16,
        color: '#8c7654',
        life: 0.28,
        maxLife: 0.28,
        recoveryCueTier: actor.tier,
      });
    }
  }
}

export function curioDwellTargets(host: ZoneActivitiesHost): { pos: Vec2; frac: number; kind: string }[] {
  const out: { pos: Vec2; frac: number; kind: string }[] = [];
  const hands = host.touchers();
  if (!hands.length) return out;

  // Co-op guest mirror: when host-side arrays are absent, read replicated dwell
  // targets directly off synced curioNetId doodads so guests see identical
  // pulsing invitation rings and live dwell progress fills!
  if (!host.fieldCurios.length && !host.springWells.length) {
    for (const d of host.doodads) {
      const nd = d.curioNetDwell;
      if (!nd || d.gone) continue;
      const reachR = transitRadius(nd.kind, 68);
      const inRange = hands.some(
        h => sameStory(h, d)
          && dist(h.pos, d.pos) <= reachR + h.radius
          && host.dwellReachable(h.pos, d.pos, 'sight', { from: h.tier ?? 0, to: d.tier ?? 0 }),
      );
      if (inRange) {
        out.push({ pos: d.pos, frac: clamp(nd.frac, 0, 1), kind: nd.kind });
      }
    }
    return out;
  }

  for (const site of host.fieldCurios) {
    if (site.kind === 'ritual_altar' && site.ritual && site.memoState === CURIO_MEMO_STATE.UNCOVERED && !site.ritual.trialActive) {
      const inRange = hands.some(
        h => sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.ritual.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      if (inRange) {
        out.push({
          pos: site.pos,
          frac: clamp(site.dwell / CURIO_CFG.ritual.dwellSec, 0, 1),
          kind: 'curio:ritual_altar',
        });
      }
    } else if (site.kind === 'shallow_grave' && site.grave?.crowsFlushed && site.memoState < CURIO_MEMO_STATE.SPENT) {
      const inRange = hands.some(
        h => sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.grave.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      if (inRange) {
        out.push({
          pos: site.pos,
          frac: clamp(site.dwell / CURIO_CFG.grave.dwellSec, 0, 1),
          kind: 'curio:shallow_grave',
        });
      }
    } else if (site.kind === 'alchemist_still' && site.still && site.memoState < CURIO_MEMO_STATE.SPENT) {
      const brewDef = site.still.brewDef;
      const inRange = hands.some(
        h => actorNeedsBrew(h, brewDef)
          && sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.still.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      if (inRange) {
        out.push({
          pos: site.pos,
          frac: clamp(site.dwell / CURIO_CFG.still.dwellSec, 0, 1),
          kind: 'curio:alchemist_still',
        });
      }
    } else if (site.kind === 'weapon_rack' && site.rack && site.memoState < CURIO_MEMO_STATE.SPENT) {
      const rackDef = site.rack.rackDef;
      const inRange = hands.some(
        h => actorNeedsCoating(h, rackDef)
          && sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.rack.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      if (inRange) {
        out.push({
          pos: site.pos,
          frac: clamp(site.dwell / CURIO_CFG.rack.dwellSec, 0, 1),
          kind: 'curio:weapon_rack',
        });
      }
    } else if (site.kind === 'wayfarer_hearth' && site.hearth && !site.hearth.lit) {
      const inRange = hands.some(
        h => sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.hearth.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      if (inRange) {
        out.push({
          pos: site.pos,
          frac: clamp(site.dwell / CURIO_CFG.hearth.dwellSec, 0, 1),
          kind: 'curio:wayfarer_hearth',
        });
      }
    } else if (
      site.kind === 'blood_chalice'
      && site.chalice
      && site.chalice.taps < CURIO_CFG.chalice.maxTaps
      && host.time >= site.chalice.cooldownUntil
    ) {
      const inRange = hands.some(
        h => h.life > h.maxLife() * CURIO_CFG.chalice.minSafeLifeFrac
          && sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.chalice.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      if (inRange) {
        out.push({
          pos: site.pos,
          frac: clamp(site.dwell / CURIO_CFG.chalice.dwellSec, 0, 1),
          kind: 'curio:blood_chalice',
        });
      }
    } else if (site.kind === 'sinking_coffer' && site.coffer?.state === 'sinking') {
      const inRange = hands.some(
        h => sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.coffer.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      if (inRange) {
        out.push({
          pos: site.pos,
          frac: clamp(site.dwell / CURIO_CFG.coffer.dwellSec, 0, 1),
          kind: 'curio:sinking_coffer',
        });
      }
    }
  }
  return out;
}

/** Fired when an actor completes a real Flask sip while carrying an Alchemist's Still brew! */
export function onCurioFlaskSipped(host: ZoneActivitiesHost, caster: Actor): void {
  if (caster.dead) return;
  const casterZoneLvl = Math.max(1, zoneOf(host, undefined, caster.pos).level);

  if (caster.buffs.has('curio_brew_cinder')) {
    const r = CURIO_CFG.still.cinderNovaRadius;
    const lvl = casterZoneLvl;
    const baseFire = 18 + lvl * 7.5;
    const burnDps = baselineStatusDps('burn', lvl) * 1.55;
    for (const target of [...host.actors]) {
      if (target.dead || target.invulnerable || target === caster) continue;
      if (!sameStory(caster, target) || !host.hostileTo(caster, target)) continue;
      const d = dist(caster.pos, target.pos);
      if (d > r + target.radius) continue;
      const landed = mitigateTyped(target, { fire: baseFire }, { attacker: caster, tags: new Set<SkillTag>(['fire']) });
      if (landed > 0) {
        target.life -= landed;
        target.hitFlash = 0.14;
        target.hitFlashType = 'fire';
      }
      target.applyStatus('burn', burnDps, 4.5, caster.name, { casterId: caster.id });
      const ang = Math.atan2(target.pos.y - caster.pos.y, target.pos.x - caster.pos.x);
      host.pushActor(target, ang, 155, caster);
      if (target.life <= 0 && !target.dead) {
        host.killActor(target, caster);
      }
    }
    pushFlash(host, {
      fx: worldMoment('shrineBlessing'),
      pos: vec(caster.pos.x, caster.pos.y),
      radius: r,
      color: '#ff7828',
      life: 0.36,
      maxLife: 0.36,
      recoveryCueTier: caster.tier,
    });
  }

  if (caster.buffs.has('curio_brew_quicksilver')) {
    caster.addBuff({
      type: 'buff',
      id: 'curio_brew_quicksilver_surge',
      label: 'Quicksilver Wash',
      duration: CURIO_CFG.still.quicksilverSurgeSec,
      mods: [
        mod('phasing', 'flat', 1),
        mod('moveSpeed', 'increased', 0.32),
        mod('attackSpeed', 'increased', 0.18),
        mod('castSpeed', 'increased', 0.18),
      ],
    }, 1, 0, ['flask']);
    pushFlash(host, {
      fx: worldMoment('shrineBlessing'),
      pos: vec(caster.pos.x, caster.pos.y),
      radius: 48,
      color: '#66ecff',
      life: 0.3,
      maxLife: 0.3,
      recoveryCueTier: caster.tier,
    });
  }

  if (caster.buffs.has('curio_brew_ironbark')) {
    const wardGrant = caster.maxLife() * 0.30;
    caster.ward = Math.min(caster.maxLife() * 0.85, caster.ward + wardGrant);
    host.applyRestore(caster, { resource: 'poise', amount: caster.maxPoise() * 0.45 }, { noEvent: true });
    caster.addBuff({
      type: 'buff',
      id: 'curio_brew_ironbark_bastion',
      label: 'Ironbark Decoction',
      duration: CURIO_CFG.still.ironbarkBastionSec,
      mods: [
        mod('armor', 'flat', 50 + casterZoneLvl * 6),
        mod('shoveAuthority', 'increased', 0.35),
        mod('weight', 'increased', 0.25),
      ],
    }, 1, 0, ['flask']);
    pushFlash(host, {
      fx: worldMoment('shrineBlessing'),
      pos: vec(caster.pos.x, caster.pos.y),
      radius: 52,
      color: '#56d878',
      life: 0.34,
      maxLife: 0.34,
      recoveryCueTier: caster.tier,
    });
  }
}

/** Fired when a Rime-Quench Anvil coated strike lands, bowling the target back with frost force! */
export function onCurioCoatedHit(host: ZoneActivitiesHost, buffId: string, caster: Actor, target: Actor): void {
  if (buffId !== 'curio_rack_anvil' || target.dead || !sameStory(caster, target)) return;
  const ang = Math.atan2(target.pos.y - caster.pos.y, target.pos.x - caster.pos.x);
  host.pushActor(target, ang, CURIO_CFG.rack.anvilShoveStrength, caster);
}

/** Shed orbs when a Gilded Scuttler takes damage mid-chase. */
export function onTreasureCritterDamaged(host: ZoneActivitiesHost, victim: Actor): void {
  if (victim.defId !== 'gilded_scuttler' || victim.dead) return;
  const tc = host.treasureCritters.find(t => t.actorId === victim.id);
  if (!tc || host.time - tc.lastHitDropAt < CURIO_CFG.glitter.scuttlerHitDropIcd) return;
  tc.lastHitDropAt = host.time;
  host.shedOrb(chance(0.5) ? 'life' : 'mana', victim.pos, { scatter: 18, tier: victim.tier });
}

/** Bonus hoard burst when a Gilded Scuttler or squished Jewel Beetle dies. */
export function onTreasureCritterKilled(host: ZoneActivitiesHost, victim: Actor): void {
  const tc = host.treasureCritters.find(t => t.actorId === victim.id);
  const critterRegionId = tc?.regionId ?? victim.homeRegionId;
  if (victim.defId === 'gilded_scuttler') {
    pushFlash(host, {
      fx: 'sparkle',
      pos: vec(victim.pos.x, victim.pos.y),
      radius: 56,
      color: '#ffe066',
      life: 0.42,
      maxLife: 0.42,
      recoveryCueTier: victim.tier,
    });
    const baseSeed = seedOf(host, critterRegionId);
    dropCurioSpoils(host, critterRegionId, victim.pos, victim.tier ?? 0, (baseSeed ^ Math.imul(victim.id + 7, 0x85ebca6b)) >>> 0, {
      potencyBonus: 0.65,
      guaranteedRarity: 'magic',
      gemChance: 0.85,
      orbs: 2,
    });
  } else if (victim.defId === 'jewel_beetle') {
    host.withSpoilStory(victim.tier ?? 0, () => {
      if (chance(0.24)) {
        host.shedOrb(chance(0.5) ? 'life' : 'mana', victim.pos, { scatter: 12, tier: victim.tier });
      }
      if (!host.spoilsSealed(critterRegionId, victim.pos)) {
        if (chance(0.16)) host.dropEssenceAt(victim.pos, 'coarse', 1);
        if (chance(0.06)) host.dropGemAt(vec(victim.pos.x, victim.pos.y));
      }
    });
  }

  // Category III #10: Enemies felled inside an active Muster Challenge ring pay bonus tribute!
  if (victim.team === 'enemy' && !victim.noBounty) {
    for (const site of host.fieldCurios) {
      if (site.kind !== 'muster_instrument' || !site.muster?.challengeRing) continue;
      if (!sameStory(victim, site.doodad)) continue;
      if (dist(victim.pos, site.pos) <= CURIO_CFG.muster.challengeRadius + victim.radius) {
        host.withSpoilStory(site.tier, () => {
          if (chance(0.35)) {
            host.shedOrb(chance(0.5) ? 'life' : 'mana', victim.pos, { scatter: 16, tier: site.tier });
          }
          if (!host.spoilsSealed(site.regionId, site.pos) && chance(0.22)) {
            host.dropEssenceAt(victim.pos, chance(0.25) ? 'glimmering' : 'coarse', 1);
          }
        });
        break;
      }
    }
  }
}
