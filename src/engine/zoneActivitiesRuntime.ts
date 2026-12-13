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

import { chance, clamp, dist, pointSegDist, segSegDist, vec, type Vec2 } from '../core/math';
import { Rng } from '../core/rng';
import { worldMoment } from '../data/worldMoments';
import { wellDoodadKindForCharges, wellFamiliesFor } from '../data/wells';
import { BIOME_BREAKABLE_FAMILIES } from '../data/breakables';
import {
  alchemistBrewForBiome,
  ALCHEMIST_BREWS,
  corneredCaravanForBiome,
  deadfallForBiome,
  FALLBACK_MUSTER_INSTRUMENT,
  fallenAdventurerForBiome,
  geodeChimeForBiome,
  geodeProngKind,
  glimmerGuideForBiome,
  rollGlitterCover,
  leyCapacitorDoodadKind,
  leyCapacitorRingKind,
  LEY_TONE_COLORS,
  musterInstrumentForBiome,
  ravenousMawForBiome,
  ravenousMawRingKind,
  ravenousMawStageForKills,
  ritualCoverForBiome,
  scryingPoolForBiome,
  sinkingCofferForBiome,
  volatileCaskForBiome,
  waystoneSealForBiome,
  weaponRackForBiome,
  WEAPON_RACKS,
  wildFontShardForBiome,
  type AlchemistBrewDef,
  type FallenAdventurerDef,
  type RitualCoverEntry,
  type RitualWaveRosterSpec,
  type WeaponRackDef,
} from '../data/fieldCurios';
import { ITEM_BASES } from '../data/itembases';
import { FACTIONS, MONSTERS } from '../data/monsters';
import { selectContainerLoot } from '../data/containerloot';
import type { ZoneDef } from '../data/zones';
import { transitRadius, type DwellReach } from '../data/transit';
import type { Actor } from './actor';
import { landTypedDamage, mitigateTyped } from './damage';
import { debitLife } from './deathRecap';
import { doodadRuleOf, type Doodad } from './levelgen';
import { sameStory } from './tiers';
import { localCoverKinds, rollActivityCover } from '../data/activityDisguises';
import { trackRider, type TrackSpec } from './tracks';
import { feedingCueFlash, restorationCueFlash } from './feedingCues';
import { attunedStatus, toneTint } from './tuning';
import { resolveLootTable, type LootResult } from './loot';
import { rollItem } from './itemgen';
import { isCarriableCategory, type ItemInstance, type ItemRarity } from './items';
import { presenceMul } from './presence';
import { DAMAGE_TYPES, mod, type DamageType, type SkillTag } from './stats';
import { baselineStatusDps } from './status';
import type { BuffLook } from '../data/buffLooks';
import type { Account } from '../meta/account';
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
  type VolatileCaskUnit,
} from './fieldCurios';

/** Narrow host interface implemented by World — keeps World lean and decoupled. */
export interface ZoneActivitiesHost {
  time: number;
  currentZoneSeed: number;
  zone: ZoneDef;
  account?: Account;
  doodads: Doodad[];
  actors: Actor[];
  flashes: unknown[];
  springWells: SpringWellSite[];
  fieldCurios: FieldCurioSite[];
  treasureCritters: TreasureCritterRuntime[];

  interactSpot(pois: Vec2[], rng: Rng, fallbackSpread: number, portalClear: number): Vec2 | null;
  clampPos(p: Vec2, radius: number, tier?: number): Vec2;
  isWalkReachable?(from: Vec2, to: Vec2, tier: number): boolean;
  pathStep?(from: Vec2, to: Vec2, tier: number): Vec2 | null;
  noteActorsMutated?(): void;
  spoilStoryAt(p: Vec2): number;
  markDoodadsChanged(d?: Doodad | readonly Doodad[]): void;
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
  isBowlingStepClear(pos: Vec2, radius: number, ignoreDoodad: Doodad): boolean;
  launchDeadfallTrack(spec: TrackSpec): void;
  alertEnemiesNear(pos: Vec2, radius: number, tier: number): void;
  spawnCaravanDefender(
    defId: string,
    allyName: string,
    level: number,
    pos: Vec2,
    tier: number,
    tag: string,
    regionId?: string,
  ): Actor | null;
  recordSoulSheltered(regionId?: string, pos?: Vec2): void;
  recordCurioHitFeedback(
    target: Actor,
    amount: number,
    type: DamageType,
    label: string,
    attacker?: Actor | null,
    poiseFrac?: number,
  ): void;
  strikeBlastEnvironment(striker: Actor | null, at: Vec2, reach: number, tier: number): void;
  popCurioBrittle(doodad: Doodad, striker: Actor | null, strikeAt: Vec2): void;
  isSceneActive(): boolean;
  isVoidPlane(def?: ZoneDef): boolean;
  spawnCurioBreakable(defId: string, level: number, pos: Vec2, tier: number, tag: string, regionId?: string): Actor | null;
  emitCurioSurfaceBreak(
    doodad: Doodad,
    material: 'wood' | 'stone' | 'iron' | 'crystal' | 'ice' | 'ceramic' | 'bone' | 'glass' | 'verdure' | 'pod',
    striker: Actor | null,
    strikeAt?: Vec2 | null,
    withDebris?: boolean,
  ): void;
  emitCurioResonance(doodad: Doodad, radius: number, color: string, voice?: string): void;
  relieveActorSurvival(
    actor: Actor,
    opts: { scorchDrop?: number; lightGain?: number; breathRefill?: boolean; soulRefill?: boolean; douseBurn?: boolean },
  ): void;
  spillCurioCorpses(pos: Vec2, tier: number, monsterId: string, count: number, rng: Rng, regionId?: string): void;
  findUnopenedWorldSecrets(
    from: Vec2,
    minDist: number,
    maxDist: number,
    tier: number,
  ): { pos: Vec2; kind: 'hollow' | 'annex' | 'puzzle' | 'chest' | 'harvest'; score: number }[];
  isWorldSecretIntact(
    kind: 'hollow' | 'annex' | 'puzzle' | 'chest' | 'harvest',
    targetPos: Vec2,
    tier: number,
  ): boolean;
  radiance(): number;
  isSkySheltered(def?: ZoneDef): boolean;
  transmuteActorMemory(
    actor: Actor,
    rng: Rng,
    pos: Vec2,
    tier: number,
    regionId?: string,
  ): 'upgraded_to_preformed' | 'upgraded_in_place' | 'minted_ground';
}

function resolveCreditOwner(striker: Actor | null): Actor | null {
  if (!striker) return null;
  return (striker.owner && !striker.owner.dead) ? striker.owner : striker;
}

function waystoneBuffLook(weakTo: DamageType): BuffLook {
  switch (weakTo) {
    case 'fire': return { subject: 'flame', pose: 'hand', color: '#ff8a3d' };
    case 'cold': return { subject: 'icicle', pose: 'hand', color: '#78dcff' };
    case 'lightning': return { subject: 'lightning', pose: 'hand', color: '#ffe46a' };
    case 'chaos': return { subject: 'void', pose: 'hand', color: '#cf74ff' };
    default: return { subject: 'sword', pose: 'hand', color: '#e6d7af' };
  }
}

function musterBuffLook(instId: string, accentColor: string): BuffLook {
  switch (instId) {
    case 'flesh': return { subject: 'nerve', pose: 'crown', color: accentColor };
    case 'drum': return { subject: 'drum', pose: 'crown', color: accentColor };
    case 'chime': return { subject: 'skull', pose: 'crown', color: accentColor };
    case 'spire': return { subject: 'prism', pose: 'crown', color: accentColor };
    default: return { subject: 'tollingBell', pose: 'crown', color: accentColor };
  }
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

function sweptActorTouchesWire(
  a: Actor,
  dt: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  pad: number,
): boolean {
  if (pointSegDist(a.pos.x, a.pos.y, ax, ay, bx, by) <= pad) return true;
  const pushScale = Math.exp(5.5 * Math.min(dt, 0.1));
  const vx = a.vel.x + (a.push ? a.push.vx * pushScale : 0);
  const vy = a.vel.y + (a.push ? a.push.vy * pushScale : 0);
  if (vx * vx + vy * vy < 1) return false;
  const prevX = a.pos.x - vx * dt;
  const prevY = a.pos.y - vy * dt;
  return segSegDist(prevX, prevY, a.pos.x, a.pos.y, ax, ay, bx, by) <= pad;
}

// ===========================================================================
// 1. BIOME-MORPHING WELLS
// ===========================================================================

/** Shared plane-sovereignty gate: Wells and Field Curios NEVER spawn in Mu,
 *  active scripted scenes, rewardless stages, cast-sealed planes, sanctuaries,
 *  wave arenas, or any plane devoid of matter (biome-less empty layout) — while
 *  remaining welcome on curated-cohort overworld zones (e.g. outskirts) and
 *  taskless exploration side-grounds (`objective.kind === 'none'`). */
export function zoneAllowsFieldActivities(host: ZoneActivitiesHost, def: ZoneDef): boolean {
  if (host.isSceneActive() || host.isVoidPlane(def)) return false;
  if (def.id.startsWith('scene_') || def.special || def.spoils === 'none') return false;
  if (def.castSeal && (!def.castSeal.mode || def.castSeal.mode === 'shut')) return false;
  const ok = def.objective.kind;
  if (ok === 'safe' || ok === 'waves') return false;
  return true;
}

function pickRitualCoverEntry(entries: readonly RitualCoverEntry[], rng: Rng): RitualCoverEntry {
  let total = 0;
  for (const e of entries) total += e.weight;
  let roll = rng.next() * total;
  for (const e of entries) {
    roll -= e.weight;
    if (roll <= 0) return e;
  }
  return entries[entries.length - 1]!;
}

export function bootSpringWells(
  host: ZoneActivitiesHost,
  def: ZoneDef,
  pois: Vec2[],
  savedCharges?: readonly number[],
): void {
  host.springWells = [];
  if (!zoneAllowsFieldActivities(host, def)) return;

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
    const tier = host.spoilStoryAt(raw);
    const pos = host.clampPos(vec(raw.x, raw.y), WELL_CFG.nodeRadius, tier);
    const wellIdx = host.springWells.length;
    const saved = savedCharges?.[wellIdx];
    const charges = saved !== undefined && Number.isFinite(saved)
      ? clamp(Math.floor(saved), 0, WELL_CFG.maxCharges)
      : WELL_CFG.maxCharges;
    const id = `${pfx}well_${wellIdx}`;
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
            fx: worldMoment('wellSurface'),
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
    host.relieveActorSurvival(drinker, {
      douseBurn: true,
      scorchDrop: 4.5,
      breathRefill: true,
      soulRefill: true,
      lightGain: 35,
    });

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
      fx: worldMoment('wellDraw'),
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
  scenery?: ReadonlySet<string>,
): void {
  host.fieldCurios = [];
  host.treasureCritters = [];
  if (!zoneAllowsFieldActivities(host, def)) return;

  const rng = new Rng((host.currentZoneSeed ^ CURIO_CFG.salt) >>> 0);
  const stands = rng.next() < CURIO_CFG.chance;
  const count = rng.int(CURIO_CFG.count[0], CURIO_CFG.count[1]);
  if (!stands) return;

  const chosenKinds = new Set<FieldCurioKind>();
  const local = scenery ?? localCoverKinds(host.doodads);
  const skySheltered = host.isSkySheltered(def);
  for (let i = 0; i < count; i++) {
    let kind = pickFieldCurioKind(rng, def.biome, skySheltered);
    if (chosenKinds.has(kind)) {
      const retry = pickFieldCurioKind(rng, def.biome, skySheltered);
      if (!chosenKinds.has(retry)) kind = retry;
    } else {
      rng.next();
    }
    chosenKinds.add(kind);

    const raw = host.interactSpot(pois, rng, 580, CURIO_CFG.portalClear);
    if (!raw) continue;
    const radius = kind === 'ritual_altar' ? CURIO_CFG.ritual.plinthRadius : 15;
    const tier = host.spoilStoryAt(raw);
    const pos = host.clampPos(vec(raw.x, raw.y), radius, tier);
    const slotIdx = host.fieldCurios.length;
    const siteSeed = (host.currentZoneSeed ^ Math.imul(i + 1, 0x9e3779b1) ^ CURIO_CFG.salt) >>> 0;
    const saved = savedStates?.[slotIdx];
    const memoState = saved !== undefined && Number.isFinite(saved)
      ? clamp(Math.floor(saved), 0, 63)
      : CURIO_MEMO_STATE.UNTOUCHED;

    const site = createCurioSite(host, def, slotIdx, kind, pos, tier, siteSeed, memoState);
    if (site.memoState === CURIO_MEMO_STATE.UNTOUCHED) {
      site.doodad.kind = rollActivityCover(site.doodad.kind,local,deriveCurioOutcomeRng(siteSeed,0x5b8d21));
    }
    host.fieldCurios.push(site);
  }
  if (host.fieldCurios.length > 0) host.markDoodadsChanged();
}

/** Seeds 2–4 natural biome-matched breakable pockets (rubble mounds, bone-stacks,
 *  resin nodules, brine amphorae, rime ewers, gloam gourds, calcite/porcelain
 *  domino clusters) on its own salted RNG stream — zero layout/curio stream drift,
 *  zero spawns in Mu/scenes/towns, and seamless visual camouflage for Altars. */
export function bootBiomeBreakablePockets(
  host: ZoneActivitiesHost,
  def: ZoneDef,
  pois: Vec2[],
): void {
  if (!zoneAllowsFieldActivities(host, def)) return;
  const fam = BIOME_BREAKABLE_FAMILIES.find(f => f.biomes.includes(def.biome ?? ''))
    ?? BIOME_BREAKABLE_FAMILIES[0];
  if (!fam || fam.doodads.length === 0) return;

  const rng = new Rng((host.currentZoneSeed ^ 0x7b4c91e3) >>> 0);
  const pocketCount = rng.int(2, 4);
  let placedAny = false;

  for (let p = 0; p < pocketCount; p++) {
    const center = host.interactSpot(pois, rng, 340, 80);
    if (!center) continue;
    const tier = host.spoilStoryAt(center);
    const pieceCount = rng.int(2, 4);
    for (let k = 0; k < pieceCount; k++) {
      const kind = fam.doodads[rng.int(0, fam.doodads.length - 1)]!;
      const a = (k / pieceCount) * Math.PI * 2 + rng.range(-0.35, 0.35);
      const distR = k === 0 ? rng.range(0, 10) : rng.range(18, 36);
      const radius = rng.range(11.5, 14.5);
      const cand = host.clampPos(
        vec(center.x + Math.cos(a) * distR, center.y + Math.sin(a) * distR),
        radius,
        tier,
      );
      const probeDoodad: Doodad = { pos: cand, radius, tier, kind };
      if (!host.isBowlingStepClear(cand, radius + 3, probeDoodad)) continue;
      pushDoodad(host, def.id, {
        pos: cand,
        radius,
        tier,
        kind,
        rot: rng.range(0, Math.PI * 2),
        curioNetId: `brk_pkt_${p}_${k}`,
      });
      placedAny = true;
    }
  }
  if (placedAny) host.markDoodadsChanged();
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

    const coverActorTag = `curio_ritual_cover:${id}`;
    if (effectiveMemo === CURIO_MEMO_STATE.UNTOUCHED) {
      const coverTheme = ritualCoverForBiome(zoneDef.biome);
      const potCount = outRng.int(CURIO_CFG.ritual.coverCount[0], CURIO_CFG.ritual.coverCount[1]);
      const lvl = Math.max(1, zoneDef.level);
      for (let p = 0; p < potCount; p++) {
        const entry = pickRitualCoverEntry(coverTheme.entries, outRng);
        const a = (p / potCount) * Math.PI * 2 + outRng.range(-0.22, 0.22);
        if (entry.kind === 'actor' && MONSTERS[entry.id]) {
          const d = outRng.range(Math.max(14, CURIO_CFG.ritual.coverRing[0]), CURIO_CFG.ritual.coverRing[1] + 6);
          const bPos = host.clampPos(vec(pos.x + Math.cos(a) * d, pos.y + Math.sin(a) * d), 13, tier);
          host.spawnCurioBreakable(entry.id, lvl, bPos, tier, coverActorTag, regionId);
        } else {
          const kindId = (entry.kind === 'doodad' ? entry.id : 'clay_pots') as Doodad['kind'];
          const blocks = !!doodadRuleOf(kindId).blocksMove;
          const d = p === 0 && !blocks
            ? outRng.range(0, 5)
            : outRng.range(
              blocks ? 11 : CURIO_CFG.ritual.coverRing[0],
              CURIO_CFG.ritual.coverRing[1] * (blocks ? 1.0 : 0.85),
            );
          const radBand = entry.radius ?? [10.5, 13.5];
          const rad = outRng.range(radBand[0], radBand[1]);
          const potPos = host.clampPos(vec(pos.x + Math.cos(a) * d, pos.y + Math.sin(a) * d), rad, tier);
          const pot: Doodad = {
            pos: potPos,
            radius: rad,
            tier,
            kind: kindId,
            rot: outRng.range(0, Math.PI * 2),
            curioCoverId: id,
            curioNetId: `${id}_pot_${p}`,
          };
          pushDoodad(host, regionId, pot);
          auxDoodads.push(pot);
        }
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
        coverActorTag,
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
    const retried = memoState === CURIO_MEMO_STATE.COFFER_RETRIED;
    const state: 'dormant' | 'opened' | 'submerged' =
      memoState === CURIO_MEMO_STATE.SPENT ? 'opened'
      : memoState === 4 ? 'submerged'
      : 'dormant';
    const initFrac = state === 'submerged' ? 1 : retried ? 0.5 : 0;
    const initStage = Math.min(3, Math.floor(initFrac * 4));
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.coffer.radius,
      tier,
      rot: outRng.range(-0.25, 0.25),
      kind: state === 'opened' ? theme.openedKind
        : state === 'submerged' ? theme.submergedKind
        : theme.stageKinds[initStage]!,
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
        retried,
        sunkElapsed: state === 'submerged'
          ? CURIO_CFG.coffer.sinkDurationSec
          : retried ? CURIO_CFG.coffer.sinkDurationSec * 0.5 : 0,
        state,
      },
    };
  }

  if (kind === 'volatile_cask') {
    const caskDef = volatileCaskForBiome(zoneDef.biome);
    const totalCount = outRng.int(CURIO_CFG.cask.clusterCount[0], CURIO_CFG.cask.clusterCount[1]);
    // Codes 41..46 encode exact per-unit spent bitmask (bits 0..2); legacy 28/29 fall back to prefix counts.
    const spentMask = memoState === CURIO_MEMO_STATE.SPENT
      ? ((1 << totalCount) - 1)
      : (memoState >= 41 && memoState <= 47)
        ? (memoState - 40)
        : memoState === 29 ? 0b011
        : memoState === 28 ? 0b001
        : 0;
    const units: VolatileCaskUnit[] = [];
    let spentCount = 0;
    for (let u = 0; u < totalCount; u++) {
      let cPos = vec(pos.x, pos.y);
      if (u > 0) {
        const ang = ((u - 1) / Math.max(1, totalCount - 1)) * Math.PI * 1.4 + outRng.range(-0.3, 0.3);
        const rad = outRng.range(CURIO_CFG.cask.clusterRing[0], CURIO_CFG.cask.clusterRing[1]);
        const cand = host.clampPos(vec(pos.x + Math.cos(ang) * rad, pos.y + Math.sin(ang) * rad), CURIO_CFG.cask.radius, tier);
        const dummy: Doodad = { pos: cand, radius: CURIO_CFG.cask.radius, tier, kind: caskDef.kindIntact };
        if (host.isBowlingStepClear(cand, CURIO_CFG.cask.radius, dummy)) {
          cPos = cand;
        }
      }
      const isSpent = ((spentMask >>> u) & 1) === 1;
      if (isSpent) spentCount++;
      const uDoodad: Doodad = {
        pos: cPos,
        radius: CURIO_CFG.cask.radius,
        tier,
        rot: outRng.range(0, Math.PI * 2),
        kind: isSpent ? caskDef.kindSpent : caskDef.kindIntact,
        curioNetId: `${id}_cask_${u}`,
        ...(isSpent ? {} : { curioStrikeId: id }),
      };
      pushDoodad(host, regionId, uDoodad);
      if (u > 0) auxDoodads.push(uDoodad);
      units.push({
        index: u,
        doodad: uDoodad,
        state: isSpent ? 'spent' : 'intact',
        fuseRemaining: 0,
        vel: vec(0, 0),
      });
    }
    const primary = units[0]!.doodad;
    return {
      id, regionId, index, kind, pos: vec(primary.pos.x, primary.pos.y), tier, seed: siteSeed,
      doodad: primary, auxDoodads,
      memoState: spentCount >= totalCount ? CURIO_MEMO_STATE.SPENT : memoState,
      dwell: 0, lastStruckAt: -Infinity,
      cask: { caskDef, units },
    };
  }

  if (kind === 'ley_capacitor') {
    const fused = memoState === CURIO_MEMO_STATE.SPENT;
    // Codes 31..40 preserve both partial charge (1 or 2) AND exact attuned DamageType!
    let savedCharge = 0;
    let tone: DamageType = 'physical';
    if (fused) {
      savedCharge = 4;
    } else if (memoState >= 31 && memoState <= 40) {
      const idx = memoState - 31;
      savedCharge = Math.floor(idx / 5) + 1;
      tone = DAMAGE_TYPES[idx % 5] ?? 'physical';
    } else if (memoState === 14) {
      savedCharge = 2;
    } else if (memoState === 13) {
      savedCharge = 1;
    }
    const stage = (fused ? 4 : savedCharge) as 0 | 1 | 2 | 4;
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.capacitor.radius,
      tier,
      kind: leyCapacitorDoodadKind(stage, tone),
      curioNetId: `${id}_leycap`,
      ...(fused ? {} : { curioStrikeId: id }),
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads,
      memoState: fused ? CURIO_MEMO_STATE.SPENT : memoState,
      dwell: 0, lastStruckAt: -Infinity,
      capacitor: {
        charge: fused ? CURIO_CFG.capacitor.maxCharge : savedCharge,
        tone,
        active: false,
        fused,
        expiresAt: 0,
        nextShotAt: 0,
      },
    };
  }

  if (kind === 'chocked_deadfall') {
    const dfDef = deadfallForBiome(zoneDef.biome);
    const sprung = memoState === CURIO_MEMO_STATE.SPENT;
    const baseAngle = outRng.range(0, Math.PI * 2);
    let bestDir = baseAngle;
    let bestClearSteps = -1;
    const probeDummy: Doodad = { pos: vec(pos.x, pos.y), radius: 14, tier, kind: dfDef.cradleKind };
    for (let k = 0; k < 8; k++) {
      const candDir = baseAngle + (k / 8) * Math.PI * 2;
      let stepsOk = 0;
      for (let step = 48; step <= dfDef.laneLength; step += 42) {
        const pt = vec(pos.x + Math.cos(candDir) * step, pos.y + Math.sin(candDir) * step);
        if (!host.isBowlingStepClear(pt, 15, probeDummy)) break;
        stepsOk++;
      }
      if (stepsOk > bestClearSteps) {
        bestClearSteps = stepsOk;
        bestDir = candDir;
      }
    }
    const from = vec(pos.x, pos.y);
    const effectiveLen = Math.max(120, Math.min(dfDef.laneLength, (bestClearSteps + 1) * 42));
    const to = host.clampPos(
      vec(pos.x + Math.cos(bestDir) * effectiveLen, pos.y + Math.sin(bestDir) * effectiveLen),
      18,
      tier,
    );
    const actualRunLen = Math.max(48, Math.round(dist(from, to)));
    const grooveDoodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: actualRunLen,
      tier,
      rot: bestDir,
      kind: dfDef.grooveKind,
      curioNetId: `${id}_df_groove`,
    };
    pushDoodad(host, regionId, grooveDoodad);
    auxDoodads.push(grooveDoodad);

    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.deadfall.radius,
      tier,
      rot: bestDir,
      kind: sprung ? dfDef.spentKind : dfDef.cradleKind,
      curioNetId: `${id}_df_cradle`,
      ...(sprung ? {} : { curioStrikeId: id }),
    };
    pushDoodad(host, regionId, doodad);

    let chockDoodad: Doodad | undefined;
    if (!sprung) {
      const chockPos = host.clampPos(
        vec(pos.x + Math.cos(bestDir) * dfDef.chockOffset, pos.y + Math.sin(bestDir) * dfDef.chockOffset),
        11,
        tier,
      );
      chockDoodad = {
        pos: chockPos,
        radius: 11,
        tier,
        rot: bestDir,
        kind: dfDef.chockKind,
        curioNetId: `${id}_df_chock`,
        curioCoverId: id,
        curioStrikeId: id,
      };
      pushDoodad(host, regionId, chockDoodad);
      auxDoodads.push(chockDoodad);
    }

    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads,
      memoState: sprung ? CURIO_MEMO_STATE.SPENT : CURIO_MEMO_STATE.UNTOUCHED,
      dwell: 0, lastStruckAt: -Infinity,
      deadfall: {
        dfDef,
        sprung,
        dir: bestDir,
        from,
        to,
        chockDoodad,
        grooveDoodad,
      },
    };
  }

  if (kind === 'fallen_adventurer') {
    const rollOffset = outRng.int(0, 7);
    const faDef = fallenAdventurerForBiome(zoneDef.biome, rollOffset);
    const rousesEcho = outRng.next() < CURIO_CFG.fallen.echoChance;
    const spent = memoState === CURIO_MEMO_STATE.SPENT;
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.fallen.radius,
      tier,
      rot: outRng.range(-0.35, 0.35),
      kind: spent ? faDef.kindSpent : faDef.kindReady,
      curioNetId: `${id}_fallen`,
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads,
      memoState: spent ? CURIO_MEMO_STATE.SPENT : CURIO_MEMO_STATE.UNTOUCHED,
      dwell: 0, lastStruckAt: -Infinity,
      fallen: { faDef, rousesEcho },
    };
  }

  if (kind === 'cornered_caravan') {
    const cvDef = corneredCaravanForBiome(zoneDef.biome);
    const sheltersBonusSoul = cvDef.sheltersSoul || outRng.next() < CURIO_CFG.caravan.bonusSoulChance;
    const retried = memoState === CURIO_MEMO_STATE.CARAVAN_RETRIED;
    const state: 'dormant' | 'saved' | 'wrecked' =
      memoState === CURIO_MEMO_STATE.SPENT ? 'saved'
      : memoState === 5 ? 'wrecked'
      : 'dormant';
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.caravan.radius,
      tier,
      rot: outRng.range(-0.28, 0.28),
      kind: state === 'saved' ? cvDef.kindSaved
        : state === 'wrecked' ? cvDef.kindWrecked
        : cvDef.kindIntact,
      curioNetId: `${id}_caravan`,
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads,
      memoState: state === 'saved' ? CURIO_MEMO_STATE.SPENT : state === 'wrecked' ? 5 : memoState,
      dwell: 0, lastStruckAt: -Infinity,
      caravan: {
        cvDef,
        state,
        retried,
        allyTag: `curio_caravan_ally:${id}`,
        raiderTag: `curio_caravan_raider:${id}`,
        sheltersBonusSoul,
      },
    };
  }

  if (kind === 'ravenous_maw') {
    const mawDef = ravenousMawForBiome(zoneDef.biome);
    const bloomed = memoState === CURIO_MEMO_STATE.SPENT;
    const kills = bloomed
      ? CURIO_CFG.maw.requiredKills
      : (memoState >= 15 && memoState <= 19)
        ? Math.min(CURIO_CFG.maw.requiredKills - 1, memoState - 14)
        : 0;
    const st = ravenousMawStageForKills(kills, CURIO_CFG.maw.requiredKills);
    let feedRing: Doodad | undefined;
    if (!bloomed) {
      feedRing = {
        pos: vec(pos.x, pos.y),
        radius: CURIO_CFG.maw.feedRadius,
        tier,
        kind: ravenousMawRingKind(mawDef, kills),
        curioNetId: `${id}_maw_ring`,
      };
      pushDoodad(host, regionId, feedRing);
      auxDoodads.push(feedRing);
    }
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.maw.radius,
      tier,
      rot: outRng.range(0, Math.PI * 2),
      kind: bloomed ? mawDef.bloomKind : mawDef.stageKinds[st]!,
      curioNetId: `${id}_maw`,
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads,
      memoState: bloomed ? CURIO_MEMO_STATE.SPENT : memoState,
      dwell: 0, lastStruckAt: -Infinity,
      maw: { mawDef, kills, bloomed, feedRing },
    };
  }

  if (kind === 'smuggler_camp') {
    const rigged = outRng.next() < CURIO_CFG.smuggler.riggedChance;
    const baseWireDir = outRng.range(0, Math.PI * 2);
    const state: 'ready' | 'disarmed' | 'looted' | 'sprung' =
      memoState === CURIO_MEMO_STATE.SPENT ? 'looted'
      : memoState === 6 ? 'sprung'
      : (memoState === CURIO_MEMO_STATE.UNCOVERED || !rigged) ? 'disarmed'
      : 'ready';
    let wireDir = baseWireDir;
    let pegPos = host.clampPos(
      vec(pos.x + Math.cos(wireDir) * CURIO_CFG.smuggler.pegOffset, pos.y + Math.sin(wireDir) * CURIO_CFG.smuggler.pegOffset),
      10,
      tier,
    );
    let bestWireLen = dist(pos, pegPos);
    const pegProbe: Doodad = { pos: vec(pos.x, pos.y), radius: 10, tier, kind: 'smuggler_rig_peg' };
    for (let k = 0; k < 8; k++) {
      const candDir = baseWireDir + (k / 8) * Math.PI * 2;
      const rawCand = vec(
        pos.x + Math.cos(candDir) * CURIO_CFG.smuggler.pegOffset,
        pos.y + Math.sin(candDir) * CURIO_CFG.smuggler.pegOffset,
      );
      if (!host.isBowlingStepClear(rawCand, 10, pegProbe)) continue;
      const clampedCand = host.clampPos(rawCand, 10, tier);
      const len = dist(pos, clampedCand);
      if (len >= CURIO_CFG.smuggler.pegOffset - 1 || len > bestWireLen) {
        wireDir = candDir;
        pegPos = clampedCand;
        bestWireLen = len;
        if (len >= CURIO_CFG.smuggler.pegOffset - 1) break;
      }
    }
    const actualWireLen = dist(pos, pegPos);
    const actualPegRot = actualWireLen > 1
      ? Math.atan2(pos.y - pegPos.y, pos.x - pegPos.x)
      : (wireDir + Math.PI);
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.smuggler.radius,
      tier,
      rot: wireDir,
      kind: state === 'looted' ? 'smuggler_stash_looted'
        : state === 'sprung' ? 'smuggler_stash_sprung'
        : 'smuggler_stash_ready',
      curioNetId: `${id}_smuggler_stash`,
    };
    pushDoodad(host, regionId, doodad);

    let pegDoodad: Doodad | undefined;
    if (rigged && state !== 'sprung') {
      const armed = state === 'ready';
      pegDoodad = {
        pos: vec(pegPos.x, pegPos.y),
        radius: 10,
        tier,
        rot: actualPegRot,
        kind: armed ? 'smuggler_rig_peg' : 'smuggler_rig_cut',
        curioNetId: `${id}_smuggler_peg`,
        ...(armed ? { curioCoverId: id, curioStrikeId: id } : {}),
      };
      pushDoodad(host, regionId, pegDoodad);
      auxDoodads.push(pegDoodad);
    }

    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads,
      memoState: state === 'looted' ? CURIO_MEMO_STATE.SPENT
        : state === 'sprung' ? 6
        : (rigged && state === 'disarmed') ? CURIO_MEMO_STATE.UNCOVERED
        : CURIO_MEMO_STATE.UNTOUCHED,
      dwell: 0, lastStruckAt: -Infinity,
      smuggler: { rigged, state, wireDir, wireLen: actualWireLen, pegPos, pegDoodad },
    };
  }

  if (kind === 'scrying_pool') {
    const poolDef = scryingPoolForBiome(zoneDef.biome);
    const retried = memoState === CURIO_MEMO_STATE.SCRYING_RETRIED;
    const spent = memoState === CURIO_MEMO_STATE.SPENT;
    const daylit = host.radiance() >= CURIO_CFG.scrying.dayThreshold;
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.scrying.radius,
      tier,
      rot: outRng.range(0, Math.PI * 2),
      kind: spent ? poolDef.kindSpent : (daylit ? poolDef.kindDay : poolDef.kindNight),
      curioNetId: `${id}_scrying`,
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads,
      memoState: spent ? CURIO_MEMO_STATE.SPENT : CURIO_MEMO_STATE.UNTOUCHED,
      dwell: 0, lastStruckAt: -Infinity,
      scrying: {
        poolDef,
        state: spent ? 'spent' : 'ready',
        retried,
        shadeTag: `curio_mirror_shade:${id}`,
        lastDaylit: daylit,
      },
    };
  }

  if (kind === 'glimmer_guide') {
    const guideDef = glimmerGuideForBiome(zoneDef.biome);
    const spent = memoState === CURIO_MEMO_STATE.SPENT;
    const stoneDoodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: 13,
      tier,
      rot: outRng.range(0, Math.PI * 2),
      kind: 'guide_wayside_stone',
      curioNetId: `${id}_guide_stone`,
    };
    pushDoodad(host, regionId, stoneDoodad);
    auxDoodads.push(stoneDoodad);

    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: spent ? 20 : CURIO_CFG.guide.radius,
      tier,
      rot: outRng.range(-Math.PI, Math.PI),
      kind: spent ? 'guide_mote_ring' : guideDef.kindPerched,
      curioNetId: `${id}_guide`,
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads,
      memoState: spent ? CURIO_MEMO_STATE.SPENT : CURIO_MEMO_STATE.UNTOUCHED,
      dwell: 0, lastStruckAt: -Infinity,
      guide: {
        guideDef,
        state: spent ? 'spent' : 'perched',
        hopIndex: 0,
        waypoints: [],
        moteTimer: 0,
        stoneDoodad,
      },
    };
  }

  if (kind === 'wild_font_shard') {
    const shardDef = wildFontShardForBiome(zoneDef.biome);
    const shattersIntoCustodian = outRng.next() < CURIO_CFG.fontShard.custodianChance;
    const shattered = memoState === 50;
    const spent = shattered || memoState === CURIO_MEMO_STATE.SPENT;
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.fontShard.radius,
      tier,
      rot: outRng.range(0, Math.PI * 2),
      kind: shattered ? shardDef.kindShattered : spent ? shardDef.kindSpent : shardDef.kindReady,
      curioNetId: `${id}_font_shard`,
    };
    pushDoodad(host, regionId, doodad);
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads,
      memoState: spent ? CURIO_MEMO_STATE.SPENT : CURIO_MEMO_STATE.UNTOUCHED,
      dwell: 0, lastStruckAt: -Infinity,
      fontShard: {
        shardDef,
        shattersIntoCustodian,
        shattered,
      },
    };
  }

  if (kind === 'geode_chime') {
    const chimeDef = geodeChimeForBiome(zoneDef.biome);
    const order: [number, number, number] = [0, 1, 2];
    for (let k = 2; k > 0; k--) {
      const j = outRng.int(0, k);
      const tmp = order[k]!;
      order[k] = order[j]!;
      order[j] = tmp;
    }
    const baseAngle = outRng.range(0, Math.PI * 2);
    const progress = memoState === CURIO_MEMO_STATE.SPENT
      ? 3
      : memoState === 49
        ? 2
        : memoState === 48
          ? 1
          : 0;
    const spent = progress >= 3;
    const doodad: Doodad = {
      pos: vec(pos.x, pos.y),
      radius: CURIO_CFG.geodeChime.radius,
      tier,
      rot: baseAngle,
      kind: spent ? chimeDef.heartOpenKind : chimeDef.heartSealedKind,
      curioNetId: `${id}_geode_heart`,
    };
    pushDoodad(host, regionId, doodad);

    const prongsList: Doodad[] = [];
    for (let p = 0; p < 3; p++) {
      const rank = order.indexOf(p);
      const lit = rank < progress;
      const ang = baseAngle + (p / 3) * Math.PI * 2;
      const pPos = host.clampPos(
        vec(
          pos.x + Math.cos(ang) * CURIO_CFG.geodeChime.prongRingDist,
          pos.y + Math.sin(ang) * CURIO_CFG.geodeChime.prongRingDist,
        ),
        CURIO_CFG.geodeChime.prongRadius,
        tier,
      );
      const prong: Doodad = {
        pos: pPos,
        radius: CURIO_CFG.geodeChime.prongRadius,
        tier,
        rot: ang,
        kind: geodeProngKind(chimeDef, rank, lit),
        curioNetId: `${id}_prong_${p}`,
        ...(spent ? {} : { curioStrikeId: id }),
      };
      pushDoodad(host, regionId, prong);
      auxDoodads.push(prong);
      prongsList.push(prong);
    }
    const syncStart = host.time + 0.45;
    return {
      id, regionId, index, kind, pos: vec(pos.x, pos.y), tier, seed: siteSeed,
      doodad, auxDoodads,
      memoState: spent ? CURIO_MEMO_STATE.SPENT : progress === 2 ? 49 : progress === 1 ? 48 : CURIO_MEMO_STATE.UNTOUCHED,
      dwell: 0, lastStruckAt: -Infinity,
      geodeChime: {
        chimeDef,
        order,
        progress,
        pulseAt: [syncStart, syncStart, syncStart],
        prongs: prongsList as [Doodad, Doodad, Doodad],
      },
    };
  }

  // 'glitter_hoard'
  const outcome = outRng.next() < CURIO_CFG.glitter.scuttlerChance ? 'scuttler' : 'beetles';
  // Independent appearance stream preserves outcome, orientation and revisit rolls.
  const cover = rollGlitterCover(zoneDef.biome, deriveCurioOutcomeRng(siteSeed, 0x9d731b));
  const spent = memoState === CURIO_MEMO_STATE.SPENT;
  const doodad: Doodad = {
    pos: vec(pos.x, pos.y),
    radius: CURIO_CFG.glitter.radius,
    tier,
    rot: outRng.range(0, Math.PI * 2),
    kind: spent ? cover.remains : cover.kind,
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
          ...(host.account ? { account: host.account } : {}),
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
  if (site.kind === 'wild_font_shard' && site.fontShard?.shattered) return 50;
  if (site.memoState === CURIO_MEMO_STATE.SPENT) return CURIO_MEMO_STATE.SPENT;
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
    if (site.coffer.state === 'sinking') {
      return site.coffer.sunkElapsed >= CURIO_CFG.coffer.sinkDurationSec * 0.75
        ? 4
        : CURIO_MEMO_STATE.COFFER_RETRIED;
    }
    if (site.coffer.retried) return CURIO_MEMO_STATE.COFFER_RETRIED;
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
  if (site.kind === 'volatile_cask' && site.cask) {
    // Any barrel already spent OR actively mid-fuse when leaving the zone counts as spent
    // (prevents portaling out to cancel a lit barrel, and preserves exact unit indices via bitmask 41..46).
    let mask = 0;
    let spentCount = 0;
    for (let u = 0; u < site.cask.units.length; u++) {
      const st = site.cask.units[u]!.state;
      if (st === 'spent' || st === 'primed') {
        mask |= (1 << u);
        spentCount++;
      }
    }
    if (spentCount >= site.cask.units.length) return CURIO_MEMO_STATE.SPENT;
    if (mask > 0) return 40 + (mask & 0b111);
    return CURIO_MEMO_STATE.UNTOUCHED;
  }
  if (site.kind === 'ley_capacitor' && site.capacitor) {
    if (site.capacitor.fused || site.capacitor.active) return CURIO_MEMO_STATE.SPENT;
    if (site.capacitor.charge === 1 || site.capacitor.charge === 2) {
      const tIdx = Math.max(0, DAMAGE_TYPES.indexOf(site.capacitor.tone));
      return 31 + (site.capacitor.charge - 1) * 5 + tIdx;
    }
    return CURIO_MEMO_STATE.UNTOUCHED;
  }
  if (site.kind === 'chocked_deadfall' && site.deadfall) {
    return site.deadfall.sprung ? CURIO_MEMO_STATE.SPENT : CURIO_MEMO_STATE.UNTOUCHED;
  }
  if (site.kind === 'cornered_caravan' && site.caravan) {
    if (site.caravan.state === 'saved') return CURIO_MEMO_STATE.SPENT;
    if (site.caravan.state === 'wrecked') return 5;
    if (site.caravan.state === 'active' || site.caravan.retried) return CURIO_MEMO_STATE.CARAVAN_RETRIED;
    return CURIO_MEMO_STATE.UNTOUCHED;
  }
  if (site.kind === 'ravenous_maw' && site.maw) {
    if (site.maw.bloomed || site.maw.kills >= CURIO_CFG.maw.requiredKills) return CURIO_MEMO_STATE.SPENT;
    if (site.maw.kills >= 1 && site.maw.kills <= 5) return 14 + site.maw.kills;
    return CURIO_MEMO_STATE.UNTOUCHED;
  }
  if (site.kind === 'smuggler_camp' && site.smuggler) {
    if (site.smuggler.state === 'looted') return CURIO_MEMO_STATE.SPENT;
    if (site.smuggler.state === 'sprung') return 6;
    if (site.smuggler.rigged && site.smuggler.state === 'disarmed') return CURIO_MEMO_STATE.UNCOVERED;
    return CURIO_MEMO_STATE.UNTOUCHED;
  }
  if (site.kind === 'scrying_pool' && site.scrying) {
    if (site.scrying.state === 'spent') return CURIO_MEMO_STATE.SPENT;
    if (site.scrying.state === 'active_shade' || site.scrying.retried) return CURIO_MEMO_STATE.SCRYING_RETRIED;
    return CURIO_MEMO_STATE.UNTOUCHED;
  }
  if (site.kind === 'glimmer_guide' && site.guide) {
    return site.guide.state === 'spent' ? CURIO_MEMO_STATE.SPENT : CURIO_MEMO_STATE.UNTOUCHED;
  }
  if (site.kind === 'wild_font_shard' && site.fontShard) {
    if (site.fontShard.shattered) return 50;
    return site.memoState === CURIO_MEMO_STATE.SPENT ? CURIO_MEMO_STATE.SPENT : CURIO_MEMO_STATE.UNTOUCHED;
  }
  if (site.kind === 'geode_chime' && site.geodeChime) {
    if (site.geodeChime.progress >= 3) return CURIO_MEMO_STATE.SPENT;
    if (site.geodeChime.progress === 2) return 49;
    if (site.geodeChime.progress === 1) return 48;
    return CURIO_MEMO_STATE.UNTOUCHED;
  }
  return site.memoState;
}

/** Called from World.popBrittle whenever a doodad wearing `curioCoverId` breaks. */
export function onCurioBrittlePopped(host: ZoneActivitiesHost, popped: Doodad, striker: Actor | null = null): void {
  const cid = popped.curioCoverId;
  if (!cid) return;
  const site = host.fieldCurios.find(s => s.id === cid);
  if (!site) return;

  if (site.kind === 'chocked_deadfall' && site.deadfall && !site.deadfall.sprung) {
    springChockedDeadfall(host, site, striker);
    return;
  }

  if (site.kind === 'smuggler_camp' && site.smuggler && site.smuggler.state === 'ready') {
    disarmSmugglerCamp(host, site);
    return;
  }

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
        const at = host.clampPos(vec(site.pos.x + Math.cos(a) * d, site.pos.y + Math.sin(a) * d), 6, site.tier);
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
      fx: worldMoment('hoardStirs'),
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
    evaluateRitualAltarCover(host, site);
  }
}

function evaluateRitualAltarCover(host: ZoneActivitiesHost, site: FieldCurioSite, justKilled?: Actor): void {
  if (site.kind !== 'ritual_altar' || !site.ritual || site.memoState !== CURIO_MEMO_STATE.UNTOUCHED) return;
  const remDoodads = site.auxDoodads.filter(d => !d.gone && host.doodads.includes(d));
  const remActors = host.actors.filter(a => a !== justKilled && !a.dead && a.tag === site.ritual!.coverActorTag);
  if (remDoodads.length + remActors.length <= CURIO_CFG.ritual.unveilAtRemaining) {
    site.auxDoodads = [];
    site.memoState = CURIO_MEMO_STATE.UNCOVERED;
    swapDoodadKind(host, site.doodad, 'ritual_plinth_ready');
    pushFlash(host, {
      fx: worldMoment('plinthUncovered'),
      pos: vec(site.pos.x, site.pos.y),
      radius: 48,
      color: '#e88a4e',
      life: 0.42,
      maxLife: 0.42,
      recoveryCueTier: site.tier,
    });
  }
}

/** Called from strikeSurfaces / updateProjectiles / resolveImpactHit when a curio doodad is hit. */
export function onCurioDoodadStruck(
  host: ZoneActivitiesHost,
  d: Doodad,
  striker: Actor | null,
  dominantType: DamageType | null | undefined,
  forceHeavy = false,
  originPos?: Vec2,
): void {
  const sid = d.curioStrikeId;
  if (!sid || d.gone) return;
  const site = host.fieldCurios.find(s => s.id === sid);
  if (!site || site.memoState === CURIO_MEMO_STATE.SPENT) return;

  // Player-sovereignty gate: stray hostile strikes/arrows may trigger physical hazards
  // (Volatile Casks & Chocked Deadfalls), never player riddles, chargers, or wagers!
  const strikeOwner = resolveCreditOwner(striker);
  if (
    striker != null
    && strikeOwner?.team !== 'player'
    && site.kind !== 'volatile_cask'
    && site.kind !== 'chocked_deadfall'
  ) {
    return;
  }

  if (site.kind === 'ossuary_casket' && site.casket) {
    const heavy = forceHeavy || (striker ? isHeavyCasketSmash(striker.effectiveWeight(), false) : false);
    if (!heavy && host.time - site.lastStruckAt < CURIO_CFG.casket.hitIcdSec) return;
    site.lastStruckAt = host.time;

    site.casket.straps = heavy ? 0 : Math.max(0, site.casket.straps - 1);
    pushFlash(host, {
      fx: worldMoment(site.casket.straps === 0 ? 'casketOpens' : 'casketStrap'),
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

    host.emitCurioSurfaceBreak(site.doodad, 'iron', striker, originPos ?? striker?.pos);
    site.doodad.curioStrikeId = undefined;
    site.memoState = CURIO_MEMO_STATE.SPENT;
    swapDoodadKind(host, site.doodad, 'casket_open');

    const rng = deriveCurioOutcomeRng(site.seed, 0x55c21d);
    const zLvl = Math.max(1, zoneOf(host, site.regionId, site.pos).level);
    host.spillCurioCorpses(site.pos, site.tier, 'skeleton_warrior', 1, rng, site.regionId);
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
        const at = host.clampPos(vec(site.pos.x + Math.cos(a) * distR, site.pos.y + Math.sin(a) * distR), 8, site.tier);
        const useTombScarab = i < 2 && !!MONSTERS.tomb_scarab;
        const b = host.spawnCurioMonster(useTombScarab ? 'tomb_scarab' : 'jewel_beetle', zLvl, at, site.tier, 'host', undefined, undefined, undefined, site.regionId);
        if (b && !useTombScarab) {
          host.treasureCritters.push({
            actorId: b.id,
            regionId: site.regionId,
            kind: 'beetle',
            despawnAt: host.time + CURIO_CFG.glitter.beetleLifespanSec,
            lastHitDropAt: -Infinity,
          });
        } else if (b) {
          b.aiAwakened = true;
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

    const broken = site.waystone.wear >= CURIO_CFG.waystone.maxHits;
    pushFlash(host, {
      fx: worldMoment(broken ? (sealDef.breakCues?.release ?? 'waystoneShatters') : (sealDef.breakCues?.chip ?? 'waystoneChip')),
      pos: vec(site.pos.x, site.pos.y),
      radius: broken ? 64 : 28,
      color: broken ? (sealDef.breakCues?.releaseColor ?? sealDef.shellColor) : sealDef.shellColor,
      life: broken ? 0.45 : 0.24,
      maxLife: broken ? 0.45 : 0.24,
      recoveryCueTier: site.tier,
    });

    if (site.waystone.wear < CURIO_CFG.waystone.maxHits) {
      swapDoodadKind(host, site.doodad, sealDef.wearKinds[site.waystone.wear] ?? sealDef.wearKinds[3]);
      return;
    }

    const sealMat = sealDef.seal === 'briar' ? 'verdure'
      : sealDef.seal === 'rime' ? 'ice'
        : sealDef.seal === 'bonewax' ? 'bone'
          : sealDef.seal === 'lattice' ? 'crystal'
            : 'stone';
    host.emitCurioSurfaceBreak(site.doodad, sealMat, striker, originPos ?? striker?.pos);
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
        buffLook: waystoneBuffLook(sealDef.weakTo),
      });
    }
    pushFlash(host, {
      fx: worldMoment('waystoneGift'),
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
        fx: worldMoment('hearthCold'),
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
      fx: worldMoment('cageLink'),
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

    host.emitCurioSurfaceBreak(site.doodad, 'iron', striker, originPos ?? striker?.pos);
    site.doodad.curioStrikeId = undefined;
    site.memoState = CURIO_MEMO_STATE.SPENT;
    swapDoodadKind(host, site.doodad, 'iron_cage_open');

    const cageRng = deriveCurioOutcomeRng(site.seed, 0x99a41b);
    const lvl = Math.max(1, zoneOf(host, site.regionId, site.pos).level);
    if (site.cage.outcome === 'ally') {
      const allyPool = ['wayfarer_hunter', 'plains_wolf', 'stone_golem'].filter(id => !!MONSTERS[id]);
      const allyId = allyPool[cageRng.int(0, Math.max(0, allyPool.length - 1))] ?? 'wayfarer_hunter';
      const creditOwner = resolveCreditOwner(striker);
      const owner = (creditOwner && creditOwner.team === 'player') ? creditOwner : host.touchers()[0];
      if (owner) {
        host.spawnRescuedCageAlly(allyId, lvl, site.pos, owner, CURIO_CFG.cage.allyBaseDurationSec);
      }
      pushFlash(host, {
        fx: worldMoment('captiveFreed'),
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
      const abomPool = ['brute', 'abyssal_render', 'abyssal_vanguard'].filter(id => !!MONSTERS[id]);
      const abomId = abomPool[cageRng.int(0, Math.max(0, abomPool.length - 1))] ?? 'brute';
      const abom = host.spawnCurioMonster(abomId, lvl, site.pos, site.tier, 'host', 'rare', undefined, undefined, site.regionId);
      if (abom) abom.aiAwakened = true;
      pushFlash(host, {
        fx: worldMoment('captiveLoose'),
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
        buffLook: musterBuffLook(instDef.id, instDef.accentColor),
      });
    }
    return;
  }

  // Category IV #12: Biome Volatile Casks & Spore-Bladders (Strike-to-Fuse or Bowl-and-Detonate!)
  if (site.kind === 'volatile_cask' && site.cask) {
    const unit = site.cask.units.find(u => u.doodad === d);
    if (!unit || unit.state === 'spent') return;
    const creditOwner = resolveCreditOwner(striker);
    const heavy = forceHeavy || (striker != null && isHeavyCasketSmash(striker.effectiveWeight(), false));
    if (creditOwner) unit.igniterId = creditOwner.id;
    primeVolatileCaskUnit(host, site, unit, CURIO_CFG.cask.fuseSec);
    if (heavy) {
      const src = originPos ?? striker?.pos;
      const ang = src && (src.x !== unit.doodad.pos.x || src.y !== unit.doodad.pos.y)
        ? Math.atan2(unit.doodad.pos.y - src.y, unit.doodad.pos.x - src.x)
        : (unit.doodad.rot ?? 0);
      unit.vel = vec(
        Math.cos(ang) * CURIO_CFG.cask.bowlSpeed,
        Math.sin(ang) * CURIO_CFG.cask.bowlSpeed,
      );
      pushFlash(host, {
        fx: worldMoment('caskShoved'),
        pos: vec(unit.doodad.pos.x, unit.doodad.pos.y),
        radius: 30,
        color: site.cask.caskDef.glowColor,
        life: 0.22,
        maxLife: 0.22,
        recoveryCueTier: site.tier,
      });
    }
    return;
  }

  // Category IV #13: Dormant Ley-Capacitors (Player-Charged Elemental Arc-Turrets!)
  if (site.kind === 'ley_capacitor' && site.capacitor && !site.capacitor.active && !site.capacitor.fused) {
    if (host.time - site.lastStruckAt < CURIO_CFG.capacitor.hitIcdSec) return;
    site.lastStruckAt = host.time;

    const cap = site.capacitor;
    const creditOwner = resolveCreditOwner(striker);
    const newTone: DamageType = dominantType ?? cap.tone ?? 'physical';
    cap.tone = newTone;
    const gain = forceHeavy ? 2 : 1;
    cap.charge = Math.min(CURIO_CFG.capacitor.maxCharge, cap.charge + gain);
    if (creditOwner) cap.ownerId = creditOwner.id;

    const pal = LEY_TONE_COLORS[newTone];
    pushFlash(host, {
      fx: worldMoment('capacitorTuned'),
      pos: vec(site.pos.x, site.pos.y),
      radius: cap.charge >= CURIO_CFG.capacitor.maxCharge ? 62 : 36,
      color: pal.core,
      life: 0.3,
      maxLife: 0.3,
      recoveryCueTier: site.tier,
    });

    if (cap.charge < CURIO_CFG.capacitor.maxCharge) {
      const stage = clamp(cap.charge, 1, 2) as 1 | 2;
      swapDoodadKind(host, site.doodad, leyCapacitorDoodadKind(stage, newTone));
      return;
    }

    // Fully charged -> Activate Allied Elemental Arc-Turret!
    cap.active = true;
    site.doodad.curioStrikeId = undefined;
    swapDoodadKind(host, site.doodad, leyCapacitorDoodadKind(3, newTone));
    const durScale = creditOwner
      ? clamp(creditOwner.sheet.get('effectDuration'), 0.5, 2.5)
      : 1;
    cap.expiresAt = host.time + CURIO_CFG.capacitor.turretBaseDurationSec * durScale;
    cap.nextShotAt = host.time + CURIO_CFG.capacitor.fireIntervalSec;

    const ring: Doodad = {
      pos: vec(site.pos.x, site.pos.y),
      radius: CURIO_CFG.capacitor.turretRadius,
      tier: site.tier,
      kind: leyCapacitorRingKind(newTone),
      curioNetId: `${site.id}_ley_ring`,
    };
    pushDoodad(host, site.regionId, ring);
    cap.turretRing = ring;
    host.markDoodadsChanged();

    pushFlash(host, {
      fx: 'tune',
      pos: vec(site.pos.x, site.pos.y),
      radius: CURIO_CFG.capacitor.turretRadius,
      color: pal.core,
      life: 0.45,
      maxLife: 0.45,
      recoveryCueTier: site.tier,
    });

    // Cross-category synergy: Inaugural discharge automatically shatters nearby
    // Element-Choked Waystones whose seal is countered by the capacitor's tone,
    // and a Fire-attuned Ley-Capacitor kindles nearby unlit Wayfarer Hearths!
    for (const other of host.fieldCurios) {
      if (!sameStory(other.doodad, site.doodad)) continue;
      if (dist(other.pos, site.pos) > CURIO_CFG.capacitor.turretRadius + other.doodad.radius) continue;
      if (other.kind === 'sealed_waystone' && other.waystone && other.memoState !== CURIO_MEMO_STATE.SPENT) {
        if (strikeCountersWaystone(other.waystone.sealDef, newTone)) {
          onCurioDoodadStruck(host, other.doodad, creditOwner, newTone, true);
        }
      } else if (newTone === 'fire' && other.kind === 'wayfarer_hearth' && other.hearth && !other.hearth.lit) {
        kindleWayfarerHearth(host, other);
      }
    }

    // Fire inaugural pulse right away for crisp responsiveness!
    fireLeyCapacitorPulse(host, site);
    return;
  }

  // Category IV #14: Chocked Deadfalls & Suspended Chandeliers
  if (site.kind === 'chocked_deadfall' && site.deadfall && !site.deadfall.sprung) {
    const heavy = forceHeavy || (striker != null && isHeavyCasketSmash(striker.effectiveWeight(), false));
    if (d === site.deadfall.chockDoodad || heavy) {
      springChockedDeadfall(host, site, striker);
    }
    return;
  }

  // Category V #18: Clipping the Tripwire Peg disarms a Booby-Trapped Smuggler Camp!
  if (site.kind === 'smuggler_camp' && site.smuggler && site.smuggler.state === 'ready') {
    if (d === site.smuggler.pegDoodad) {
      disarmSmugglerCamp(host, site);
    }
    return;
  }

  // Category VI #22: 3-Spire Geode Chimes (whack slow -> medium -> fast on the stride!)
  if (site.kind === 'geode_chime' && site.geodeChime && site.geodeChime.progress < 3) {
    strikeGeodeChimeProng(host, site, d, striker, originPos);
    return;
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
    fx: worldMoment('kindle'),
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
  const fallbacks = ['thicket_stalker', 'plains_wolf', 'dire_wolf', 'abyssal_crawler', 'zombie'].filter(id => !!MONSTERS[id]);
  if (fallbacks.length > 0) return fallbacks[rng.int(0, fallbacks.length - 1)]!;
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
    const at = host.clampPos(vec(site.pos.x + Math.cos(a) * d, site.pos.y + Math.sin(a) * d), 14, site.tier);
    const defId = pickRitualMonsterId(z, rit.roster, rng);
    const promote = waveIdx === CURIO_CFG.ritual.waves && i === 0 ? 'rare' : undefined;
    host.spawnCurioMonster(defId, level, at, site.tier, 'groundRising', promote, rit.bornTag, rit.retried, site.regionId);
  }
  rit.waveStartedAt = host.time;
  pushFlash(host, {
    fx: worldMoment('ritualWave'),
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
    fx: worldMoment('brazierKindled'),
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
          h => sameStory(h, site.doodad)
            && dist(h.pos, site.pos) <= CURIO_CFG.grave.crowFlushRadius
            && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
        );
        if (approached) {
          site.grave.crowsFlushed = true;
          swapDoodadKind(host, site.doodad, 'scavenger_grave');
          site.memoState = CURIO_MEMO_STATE.UNCOVERED;
          for (const crow of site.auxDoodads) {
            crow.gone = true;
            const idx = host.doodads.indexOf(crow);
            if (idx >= 0) host.doodads.splice(idx, 1);
            pushFlash(host, {
              fx: worldMoment('carrionTakesFlight'),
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
            const gRng = deriveCurioOutcomeRng(site.seed, 0x77b21a);
            host.spillCurioCorpses(site.pos, site.tier, 'zombie', gRng.int(1, 2), gRng, site.regionId);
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
                fx: worldMoment('plinthSanctified'),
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
                  pos: host.clampPos(vec(site.pos.x + Math.cos(a) * d, site.pos.y + Math.sin(a) * d), 14, site.tier),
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
                  site.tier,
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
          if (!a.dead && a.team === 'enemy' && a.tag === rit.bornTag) liveBorn++;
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
            fx: worldMoment('ritualCleared'),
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
      let anyInRange = false;
      let drinker: Actor | undefined;
      for (let hi = 0; hi < hands.length; hi++) {
        const h = hands[hi];
        if (!isActorIdleForDwell(h) || !sameStory(h, site.doodad)) continue;
        if (dist(h.pos, site.pos) > CURIO_CFG.still.dwellRadius + h.radius) continue;
        if (!host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier })) continue;
        anyInRange = true;
        if (!drinker && actorNeedsBrew(h, brewDef)) { drinker = h; break; }
      }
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
          const brewLook: BuffLook = brewDef.id === 'cinder'
            ? { subject: 'bottle', pose: 'hand', color: brewDef.liquidColor }
            : brewDef.id === 'quicksilver'
              ? { subject: 'twinFlask', pose: 'trail', color: brewDef.liquidColor }
              : { subject: 'bottle', pose: 'shoulder', color: brewDef.liquidColor };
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
            buffLook: brewLook,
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
            fx: worldMoment('stillBottled'),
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
        if (anyInRange && host.time - (site.still.lastFullShimmerAt ?? -Infinity) >= 2.6) {
          site.still.lastFullShimmerAt = host.time;
          pushFlash(host, {
            fx: worldMoment('stillVapor'),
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
      let anyInRange = false;
      let bearer: Actor | undefined;
      for (let hi = 0; hi < hands.length; hi++) {
        const h = hands[hi];
        if (!isActorIdleForDwell(h) || !sameStory(h, site.doodad)) continue;
        if (dist(h.pos, site.pos) > CURIO_CFG.rack.dwellRadius + h.radius) continue;
        if (!host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier })) continue;
        anyInRange = true;
        if (!bearer && actorNeedsCoating(h, rackDef)) { bearer = h; break; }
      }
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
          const rackLook: BuffLook = rackDef.id === 'whetstone'
            ? { subject: 'dagger', pose: 'hand', color: rackDef.accentColor }
            : rackDef.id === 'oil'
              ? { subject: 'flame', pose: 'hand', color: rackDef.accentColor }
              : { subject: 'hammer', pose: 'hand', color: rackDef.accentColor };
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
            buffLook: rackLook,
          });
          pushFlash(host, {
            fx: worldMoment(rackDef.prepareMoment),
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
        if (anyInRange && host.time - (site.rack.lastFullShimmerAt ?? -Infinity) >= 2.6) {
          site.rack.lastFullShimmerAt = host.time;
          pushFlash(host, {
            fx: worldMoment('rackGlint'),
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

        const warmBox = CURIO_CFG.hearth.warmRadius + 64;
        for (const a of host.actors) {
          if (a.dead || a.downed || a.team !== 'player') continue;
          if (Math.abs(a.pos.x - site.pos.x) > warmBox || Math.abs(a.pos.y - site.pos.y) > warmBox) continue;
          if (!sameStory(a, site.doodad)) continue;
          if (dist(a.pos, site.pos) > CURIO_CFG.hearth.warmRadius + a.radius) continue;

          a.applyStatus('hearthglow', 0, 1.5, 'Wayfarer Hearth');
          host.relieveActorSurvival(a, { lightGain: 18 * dt });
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
              fx: worldMoment('hearthGift'),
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
              const at = host.clampPos(vec(site.pos.x + Math.cos(a) * d, site.pos.y + Math.sin(a) * d), 14, site.tier);
              const defId = pickHearthStalkerId(z, visRng);
              const m = host.spawnCurioMonster(defId, lvl, at, site.tier, 'groundRising', i === 0 ? 'magic' : undefined, undefined, undefined, site.regionId);
              if (m) m.aiAwakened = true;
            }
            pushFlash(host, {
              fx: worldMoment('hearthAmbush'),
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
        let anyInRange = false;
        let offerer: Actor | undefined;
        for (let hi = 0; hi < hands.length; hi++) {
          const h = hands[hi];
          if (!isActorIdleForDwell(h) || !sameStory(h, site.doodad)) continue;
          if (dist(h.pos, site.pos) > CURIO_CFG.chalice.dwellRadius + h.radius) continue;
          if (!host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier })) continue;
          anyInRange = true;
          if (h.life > h.maxLife() * CURIO_CFG.chalice.minSafeLifeFrac) { offerer = h; break; }
        }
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
              fx: worldMoment('chalicePaid'),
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
                const avatarId = MONSTERS.chalice_blood_avatar ? 'chalice_blood_avatar'
                  : MONSTERS.blood_golem ? 'blood_golem' : 'brute';
                const zLvl = Math.max(1, zoneOf(host, site.regionId, site.pos).level);
                const av = host.spawnCurioMonster(avatarId, zLvl, site.pos, site.tier, 'groundRising', 'rare', undefined, undefined, site.regionId);
                if (av) av.aiAwakened = true;
                pushFlash(host, {
                  fx: worldMoment('chaliceAvatar'),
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
          if (anyInRange && host.time - (ch.lastRefusalShimmerAt ?? -Infinity) >= 2.2) {
            ch.lastRefusalShimmerAt = host.time;
            pushFlash(host, {
              fx: worldMoment('chaliceRefused'),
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
          h => sameStory(h, site.doodad)
            && dist(h.pos, site.pos) <= CURIO_CFG.coffer.wakeRadius
            && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
        );
        if (spotted) {
          cf.woken = true;
          cf.state = 'sinking';
          if (site.doodad.kind !== cf.theme.stageKinds[0] && !cf.retried) {
            swapDoodadKind(host, site.doodad, cf.theme.stageKinds[0]);
          }
          const gRng = deriveCurioOutcomeRng(site.seed, 0x71cc42);
          const guards = gRng.int(CURIO_CFG.coffer.guardCount[0], CURIO_CFG.coffer.guardCount[1]);
          const z = zoneOf(host, site.regionId, site.pos);
          const lvl = Math.max(1, z.level);
          for (let g = 0; g < guards; g++) {
            const a = (g / guards) * Math.PI * 2 + gRng.range(-0.3, 0.3);
            const d = gRng.range(38, 62);
            const at = host.clampPos(vec(site.pos.x + Math.cos(a) * d, site.pos.y + Math.sin(a) * d), 14, site.tier);
            const defId = pickHearthStalkerId(z, gRng);
            const m = host.spawnCurioMonster(defId, lvl, at, site.tier, 'groundRising', undefined, undefined, cf.retried, site.regionId);
            if (m) m.aiAwakened = true;
          }
          pushFlash(host, {
            fx: worldMoment('cofferSinks'),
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
              fx: worldMoment('cofferSalvaged'),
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
            fx: worldMoment('cofferSubmerged'),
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

    // 8b. Category IV #12: Tick Volatile Cask bowling & swelling fuse detonations!
    if (site.kind === 'volatile_cask' && site.cask && site.memoState !== CURIO_MEMO_STATE.SPENT) {
      for (const unit of site.cask.units) {
        if (unit.state !== 'primed') continue;
        const vx = unit.vel.x, vy = unit.vel.y;
        const speed = Math.hypot(vx, vy);
        if (speed > 8) {
          const nextPos = vec(unit.doodad.pos.x + vx * dt, unit.doodad.pos.y + vy * dt);
          let arrested = false;

          // Check collision with other curio doodads (Caskets, Cages, Pegs, Chocks, Cover Pots, sibling Casks!)
          const bowlIgniter = unit.igniterId !== undefined
            ? (host.actors.find(a => a.id === unit.igniterId) ?? null)
            : null;
          for (const otherSite of host.fieldCurios) {
            if (otherSite.kind === 'geode_chime') continue;
            const cands = otherSite.kind === 'volatile_cask' && otherSite.cask
              ? otherSite.cask.units.map(u => u.doodad)
              : [otherSite.doodad, ...otherSite.auxDoodads];
            for (const od of cands) {
              if (od === unit.doodad || od.gone || (!od.curioStrikeId && !od.curioCoverId) || !sameStory(od, unit.doodad)) {
                continue;
              }
              if (dist(nextPos, od.pos) <= unit.doodad.radius + od.radius + 4) {
                if (od.curioStrikeId) {
                  onCurioDoodadStruck(host, od, bowlIgniter, site.cask.caskDef.primaryType, true, unit.doodad.pos);
                } else if (od.curioCoverId) {
                  host.popCurioBrittle(od, bowlIgniter, unit.doodad.pos);
                }
                arrested = true;
              }
            }
          }

          // Check collision with living hostile actors (plow & trigger impact detonation!)
          const igniter = bowlIgniter;
          const moveAng = Math.atan2(vy, vx);
          for (const actor of host.actors) {
            if (actor.dead || actor.invulnerable || !sameStory(actor, unit.doodad)) continue;
            if (actor === igniter) continue;
            if (igniter ? !host.hostileTo(igniter, actor) : actor.team !== 'enemy') continue;
            if (dist(nextPos, actor.pos) <= unit.doodad.radius + actor.radius + 5) {
              host.pushActor(actor, moveAng, 210, igniter ?? undefined);
              unit.fuseRemaining = Math.min(unit.fuseRemaining, CURIO_CFG.cask.impactFuseSec);
              arrested = true;
            }
          }

          if (!arrested && host.isBowlingStepClear(nextPos, unit.doodad.radius, unit.doodad)) {
            host.markDoodadsChanged(unit.doodad);
            unit.doodad.pos.x = nextPos.x;
            unit.doodad.pos.y = nextPos.y;
            unit.doodad.rot = (unit.doodad.rot ?? 0) + speed * dt * 0.045;
            host.markDoodadsChanged(unit.doodad);
            if (unit.ringDoodad) {
              host.markDoodadsChanged(unit.ringDoodad);
              unit.ringDoodad.pos.x = nextPos.x;
              unit.ringDoodad.pos.y = nextPos.y;
              host.markDoodadsChanged(unit.ringDoodad);
            }
            const damp = Math.exp(-CURIO_CFG.cask.bowlDrag * dt);
            unit.vel.x *= damp;
            unit.vel.y *= damp;
          } else {
            unit.vel.x = 0;
            unit.vel.y = 0;
            unit.fuseRemaining = Math.min(unit.fuseRemaining, CURIO_CFG.cask.impactFuseSec);
          }
        }

        unit.fuseRemaining -= dt;
        if (unit.fuseRemaining <= 0) {
          detonateVolatileCaskUnit(host, site, unit);
        }
      }
      if (site.cask.units.every(u => u.state === 'spent')) {
        site.memoState = CURIO_MEMO_STATE.SPENT;
      }
    }

    // 8c. Category IV #13: Tick active Dormant Ley-Capacitor elemental arc-turrets!
    if (site.kind === 'ley_capacitor' && site.capacitor?.active) {
      const cap = site.capacitor;
      if (host.time >= cap.expiresAt) {
        cap.active = false;
        cap.fused = true;
        site.memoState = CURIO_MEMO_STATE.SPENT;
        swapDoodadKind(host, site.doodad, leyCapacitorDoodadKind(4, cap.tone));
        if (cap.turretRing) {
          cap.turretRing.gone = true;
          const rIdx = host.doodads.indexOf(cap.turretRing);
          if (rIdx >= 0) host.doodads.splice(rIdx, 1);
          cap.turretRing = undefined;
        }
        host.markDoodadsChanged();
        pushFlash(host, {
          fx: worldMoment('capacitorCracks'),
          pos: vec(site.pos.x, site.pos.y),
          radius: 52,
          color: LEY_TONE_COLORS[cap.tone].core,
          life: 0.36,
          maxLife: 0.36,
          recoveryCueTier: site.tier,
        });
        dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed ^ 0x61a9, {
          potencyBonus: 0.45,
          guaranteedRarity: 'magic',
          gemChance: 0.45,
          orbs: 2,
        });
      } else if (host.time >= cap.nextShotAt) {
        cap.nextShotAt = host.time + CURIO_CFG.capacitor.fireIntervalSec;
        fireLeyCapacitorPulse(host, site);
      }
    }

    // 8d. Category V #15: Fallen Adventurer Micro-Scenes (Archetype-Targeted Gear + Restless Echo!)
    if (site.kind === 'fallen_adventurer' && site.fallen && site.memoState < CURIO_MEMO_STATE.SPENT) {
      const searcher = hands.find(
        h => isActorIdleForDwell(h)
          && sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.fallen.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      if (searcher) {
        site.dwell += dt;
        if (site.dwell >= CURIO_CFG.fallen.dwellSec) {
          site.dwell = 0;
          site.memoState = CURIO_MEMO_STATE.SPENT;
          const { faDef, rousesEcho } = site.fallen;
          swapDoodadKind(host, site.doodad, faDef.kindSpent);

          pushFlash(host, {
            fx: worldMoment('relicRecovered'),
            pos: vec(site.pos.x, site.pos.y),
            radius: 52,
            color: faDef.accentColor,
            life: 0.4,
            maxLife: 0.4,
            recoveryCueTier: site.tier,
          });

          const fRng = deriveCurioOutcomeRng(site.seed, 0x41e9a3);
          const z = zoneOf(host, site.regionId, site.pos);
          const lvl = Math.max(1, z.level);
          host.withSpoilStory(site.tier, () => {
            if (!host.spoilsSealed(site.regionId, site.pos)) {
              const potency = host.contentPotencyAt(site.pos) + 0.5;
              const targeted = rollFallenAdventurerGear(faDef, lvl, potency, fRng, undefined, host.account);
              if (targeted) host.dropGearAt(vec(site.pos.x + 6, site.pos.y + 4), targeted);
              const bonusPiece = rollFallenAdventurerGear(faDef, lvl, potency * 0.7, fRng, 'magic', host.account);
              if (bonusPiece && fRng.next() < 0.55) {
                host.dropGearAt(vec(site.pos.x - 7, site.pos.y + 5), bonusPiece);
              }
              if (faDef.guaranteesGem) {
                host.dropGemAt(vec(site.pos.x, site.pos.y - 6));
              }
              if (faDef.guaranteesEssence) {
                host.dropEssenceAt(site.pos, fRng.next() < 0.35 ? 'glimmering' : 'coarse', 1);
              }
            }
            host.shedOrb('life', site.pos, { scatter: 18, tier: site.tier });
            host.shedOrb('mana', site.pos, { scatter: 18, tier: site.tier });
          });

          if (rousesEcho) {
            const echoCandidates = faDef.echoPool.filter(id => !!MONSTERS[id]);
            const echoId = echoCandidates[fRng.int(0, Math.max(0, echoCandidates.length - 1))] ?? 'skeleton_warrior';
            const echo = host.spawnCurioMonster(echoId, lvl, site.pos, site.tier, 'groundRising', 'magic', undefined, undefined, site.regionId);
            if (echo) echo.aiAwakened = true;
            pushFlash(host, {
              fx: worldMoment('echoRises'),
              pos: vec(site.pos.x, site.pos.y),
              radius: 64,
              color: '#9ad8ff',
              life: 0.42,
              maxLife: 0.42,
              recoveryCueTier: site.tier,
            });
          } else {
            const corpseId = faDef.echoPool.find(id => !!MONSTERS[id]) ?? 'skeleton_warrior';
            host.spillCurioCorpses(site.pos, site.tier, corpseId, 1, fRng, site.regionId);
          }
        }
      } else {
        site.dwell = Math.max(0, site.dwell - dt * 1.5);
      }
    }

    // 8e. Category V #16: Active Turf-Clashes & Cornered Mules (Wake-on-Sight Live Rescue!)
    if (site.kind === 'cornered_caravan' && site.caravan) {
      const cv = site.caravan;
      if (cv.state === 'dormant') {
        const spotted = hands.some(
          h => sameStory(h, site.doodad)
            && dist(h.pos, site.pos) <= CURIO_CFG.caravan.wakeRadius
            && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
        );
        if (spotted) {
          cv.state = 'active';
          const z = zoneOf(host, site.regionId, site.pos);
          const lvl = Math.max(1, z.level);
          const allyPos = host.clampPos(vec(site.pos.x + 20, site.pos.y + 8), 15, site.tier);
          const ally = host.spawnCaravanDefender(
            cv.cvDef.allyMonsterId,
            cv.cvDef.allyName,
            lvl,
            allyPos,
            site.tier,
            cv.allyTag,
            site.regionId,
          );
          cv.allyActorId = ally?.id;

          const cRng = deriveCurioOutcomeRng(site.seed, 0x52c871);
          const rCount = cRng.int(CURIO_CFG.caravan.raiderCount[0], CURIO_CFG.caravan.raiderCount[1]);
          for (let r = 0; r < rCount; r++) {
            const ang = (r / rCount) * Math.PI * 2 + cRng.range(-0.25, 0.25);
            const rad = cRng.range(48, 78);
            const rPos = host.clampPos(vec(allyPos.x + Math.cos(ang) * rad, allyPos.y + Math.sin(ang) * rad), 13, site.tier);
            const raiderId = pickHearthStalkerId(z, cRng);
            const raider = host.spawnCurioMonster(
              raiderId,
              lvl,
              rPos,
              site.tier,
              'host',
              r === 0 ? 'magic' : undefined,
              cv.raiderTag,
              cv.retried,
              site.regionId,
            );
            if (raider) {
              raider.aiAwakened = true;
              if (ally) {
                raider.aiTargetId = ally.id;
                raider.aggroed = true;
                raider.addThreat(ally.id, 120);
              }
            }
          }
          pushFlash(host, {
            fx: worldMoment('caravanStirs'),
            pos: vec(site.pos.x, site.pos.y),
            radius: 68,
            color: cv.cvDef.accentColor,
            life: 0.38,
            maxLife: 0.38,
            recoveryCueTier: site.tier,
          });
        }
      } else if (cv.state === 'active') {
        evaluateCorneredCaravan(host, site);
      }
    }

    // 8f. Category V #18: Booby-Trapped Smuggler Camps (Observant Tripwire Disarm vs. Snare Ambush!)
    if (site.kind === 'smuggler_camp' && site.smuggler && (site.smuggler.state === 'ready' || site.smuggler.state === 'disarmed')) {
      const sm = site.smuggler;
      if (sm.state === 'ready' && sm.rigged) {
        const trippedHero = hands.find(
          h => sameStory(h, site.doodad)
            && sweptActorTouchesWire(
              h,
              dt,
              site.pos.x,
              site.pos.y,
              sm.pegPos.x,
              sm.pegPos.y,
              CURIO_CFG.smuggler.wireTouchWidth + h.radius,
            ),
        );
        if (trippedHero) {
          springSmugglerCamp(host, site, trippedHero);
          continue;
        }
        // Tactical shove counterplay: knocking/shoving a hostile body across the armed wire springs the snare on THEM!
        const shovedEnemy = host.actors.find(
          a => !a.dead
            && a.team === 'enemy'
            && !!a.push
            && sameStory(a, site.doodad)
            && sweptActorTouchesWire(
              a,
              dt,
              site.pos.x,
              site.pos.y,
              sm.pegPos.x,
              sm.pegPos.y,
              CURIO_CFG.smuggler.wireTouchWidth + a.radius,
            ),
        );
        if (shovedEnemy) {
          springSmugglerCamp(host, site, shovedEnemy);
          continue;
        }
      }

      const looter = hands.find(
        h => isActorIdleForDwell(h)
          && sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.smuggler.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      if (looter) {
        site.dwell += dt;
        // Rushing the bag while the tripwire is still armed springs the snare immediately at 35% dwell!
        if (sm.state === 'ready' && sm.rigged && site.dwell >= CURIO_CFG.smuggler.dwellSec * 0.35) {
          site.dwell = 0;
          springSmugglerCamp(host, site, looter);
        } else if (site.dwell >= CURIO_CFG.smuggler.dwellSec) {
          site.dwell = 0;
          sm.state = 'looted';
          site.memoState = CURIO_MEMO_STATE.SPENT;
          swapDoodadKind(host, site.doodad, 'smuggler_stash_looted');

          pushFlash(host, {
            fx: worldMoment('stashLooted'),
            pos: vec(site.pos.x, site.pos.y),
            radius: 56,
            color: '#ffd86b',
            life: 0.4,
            maxLife: 0.4,
            recoveryCueTier: site.tier,
          });
          dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed ^ 0x73d4, {
            potencyBonus: sm.rigged ? 0.75 : 0.45,
            guaranteedRarity: sm.rigged ? 'rare' : 'magic',
            gemChance: sm.rigged ? 0.8 : 0.45,
            orbs: 2,
          });
          host.withSpoilStory(site.tier, () => {
            if (!host.spoilsSealed(site.regionId, site.pos) && sm.rigged) {
              host.dropEssenceAt(site.pos, 'coarse', 1);
            }
          });
        }
      } else {
        site.dwell = Math.max(0, site.dwell - dt * 1.5);
      }
    }

    // 8g. Category VI #19: Sky-Reflecting Scrying Pools (Day vs. Night Radiance Dualism!)
    if (site.kind === 'scrying_pool' && site.scrying && site.scrying.state !== 'spent') {
      const sc = site.scrying;
      if (sc.state === 'ready') {
        const daylit = host.radiance() >= CURIO_CFG.scrying.dayThreshold;
        if (sc.lastDaylit !== daylit) {
          sc.lastDaylit = daylit;
          site.dwell = 0;
          swapDoodadKind(host, site.doodad, daylit ? sc.poolDef.kindDay : sc.poolDef.kindNight);
        }

        const seer = hands.find(
          h => isActorIdleForDwell(h)
            && sameStory(h, site.doodad)
            && dist(h.pos, site.pos) <= CURIO_CFG.scrying.dwellRadius + h.radius
            && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
        );
        if (seer) {
          site.dwell += dt;
          if (site.dwell >= CURIO_CFG.scrying.dwellSec) {
            site.dwell = 0;
            if (daylit) {
              // Daylight: Radiant Clarity blessing + Life/Mana wash across nearby allies!
              sc.state = 'spent';
              site.memoState = CURIO_MEMO_STATE.SPENT;
              swapDoodadKind(host, site.doodad, sc.poolDef.kindSpent);

              for (const a of host.actors) {
                if (a.dead || a.downed || a.team !== 'player' || !sameStory(a, site.doodad)) continue;
                if (dist(a.pos, site.pos) > CURIO_CFG.scrying.clarityRadius + a.radius) continue;
                const durScale = clamp(a.sheet.get('effectDuration'), 0.5, 2.5);
                host.applyRestore(a, { resource: 'life', amount: a.maxLife() * CURIO_CFG.scrying.restoreLifeFrac });
                host.applyRestore(a, { resource: 'mana', amount: a.availableMaxMana() * CURIO_CFG.scrying.restoreManaFrac });
                host.relieveActorSurvival(a, {
                  douseBurn: true,
                  scorchDrop: 3.0,
                  lightGain: 100,
                  soulRefill: true,
                });
                a.addBuff({
                  type: 'buff',
                  id: 'curio_scrying_clarity',
                  label: 'Radiant Clarity',
                  duration: CURIO_CFG.scrying.clarityDurationSec * durScale,
                  mods: [
                    mod('critChance', 'flat', 0.06),
                    mod('castSpeed', 'increased', 0.18),
                    mod('attackSpeed', 'increased', 0.18),
                    mod('survivalEase_light', 'flat', 0.25),
                    mod('insight', 'increased', 0.25),
                  ],
                  buffLook: { subject: 'sun', pose: 'crown', color: sc.poolDef.dayColor },
                });
                const arc = restorationCueFlash(
                  site.pos,
                  a,
                  { profile: 'restoration', color: sc.poolDef.dayColor },
                  site.tier,
                );
                if (arc) pushFlash(host, arc as unknown as Record<string, unknown>);
              }
              pushFlash(host, {
                fx: worldMoment('shrineBlessing'),
                pos: vec(site.pos.x, site.pos.y),
                radius: 74,
                color: sc.poolDef.dayColor,
                life: 0.45,
                maxLife: 0.45,
                recoveryCueTier: site.tier,
              });
              host.withSpoilStory(site.tier, () => {
                host.shedOrb('life', site.pos, { scatter: 18, tier: site.tier });
                host.shedOrb('mana', site.pos, { scatter: 18, tier: site.tier });
              });
            } else {
              // Dusk / Night / Dark Storm: Starlight ripples shatter & pull a Mirror-Shade from the basin!
              sc.state = 'active_shade';
              swapDoodadKind(host, site.doodad, sc.poolDef.kindRippled);

              const lvl = Math.max(1, zoneOf(host, site.regionId, site.pos).level);
              const shadeId = MONSTERS.quicksilver_shade ? 'quicksilver_shade'
                : MONSTERS.mirrorkin_reflection ? 'mirrorkin_reflection'
                : 'blade_wraith';
              const shadePos = host.clampPos(vec(site.pos.x + 18, site.pos.y - 12), 13, site.tier);
              const shade = host.spawnCurioMonster(
                shadeId,
                lvl,
                shadePos,
                site.tier,
                'groundRising',
                'rare',
                sc.shadeTag,
                !!sc.retried,
                site.regionId,
              );
              if (shade) {
                shade.name = 'Mirror-Shade';
                shade.aiAwakened = true;
              }
              const echoId = MONSTERS.mirrorkin_reflection ? 'mirrorkin_reflection' : 'lumen_wisp';
              if (lvl >= 3 && MONSTERS[echoId]) {
                const ePos = host.clampPos(vec(site.pos.x - 22, site.pos.y + 16), 12, site.tier);
                const echo = host.spawnCurioMonster(
                  echoId,
                  lvl,
                  ePos,
                  site.tier,
                  'groundRising',
                  undefined,
                  sc.shadeTag,
                  !!sc.retried,
                  site.regionId,
                );
                if (echo) echo.aiAwakened = true;
              }

              pushFlash(host, {
                fx: worldMoment('abyssBreach'),
                pos: vec(site.pos.x, site.pos.y),
                radius: 72,
                color: sc.poolDef.nightColor,
                life: 0.46,
                maxLife: 0.46,
                recoveryCueTier: site.tier,
              });
              host.alertEnemiesNear(site.pos, 220, site.tier);
            }
          }
        } else {
          site.dwell = Math.max(0, site.dwell - dt * 1.5);
        }
      } else if (sc.state === 'active_shade') {
        evaluateScryingPool(host, site);
      }
    }

    // 8h. Category VI #20: Glimmer-Foxes, Lantern-Moths & Starlight Owlets ("Follow Me" Guides!)
    if (site.kind === 'glimmer_guide' && site.guide && site.guide.state !== 'spent') {
      const gg = site.guide;
      if (gg.state === 'perched' || gg.state === 'waiting') {
        const follower = hands.find(
          h => sameStory(h, site.doodad)
            && dist(h.pos, site.doodad.pos) <= CURIO_CFG.guide.approachRadius + h.radius
            && host.dwellReachable(h.pos, site.doodad.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
        );
        if (follower) {
          if (gg.waypoints.length === 0) {
            resolveGlimmerGuideWaypoints(host, site);
          }
          if (gg.hopIndex >= gg.waypoints.length) {
            completeGlimmerGuide(host, site);
          } else {
            gg.hopIndex++;
            gg.state = 'hopping';
            gg.moteTimer = 0;
            const dest = gg.waypoints[gg.hopIndex - 1]!;
            site.doodad.rot = Math.atan2(dest.y - site.doodad.pos.y, dest.x - site.doodad.pos.x);
            swapDoodadKind(host, site.doodad, gg.guideDef.kindBound);
            pushFlash(host, {
              fx: worldMoment('puzzleBeat'),
              pos: vec(site.doodad.pos.x, site.doodad.pos.y),
              radius: 28,
              color: gg.guideDef.glowColor,
              life: 0.28,
              maxLife: 0.28,
              recoveryCueTier: site.tier,
            });
          }
        }
      } else if (gg.state === 'hopping') {
        const dest = gg.waypoints[gg.hopIndex - 1];
        if (!dest) {
          completeGlimmerGuide(host, site);
        } else {
          const dx = dest.x - site.doodad.pos.x;
          const dy = dest.y - site.doodad.pos.y;
          const rem = Math.hypot(dx, dy);
          const step = CURIO_CFG.guide.hopSpeed * dt;
          gg.moteTimer += dt;
          if (gg.moteTimer >= CURIO_CFG.guide.moteTrailInterval) {
            gg.moteTimer = 0;
            pushFlash(host, {
              fx: worldMoment('wellSurface'),
              pos: vec(site.doodad.pos.x, site.doodad.pos.y),
              radius: 14,
              color: gg.guideDef.glowColor,
              life: 0.24,
              maxLife: 0.24,
              recoveryCueTier: site.tier,
            });
          }

          if (rem <= step + 2) {
            host.markDoodadsChanged(site.doodad);
            site.doodad.pos.x = dest.x;
            site.doodad.pos.y = dest.y;
            site.pos.x = dest.x;
            site.pos.y = dest.y;
            host.markDoodadsChanged(site.doodad);
            if (gg.hopIndex >= gg.waypoints.length) {
              // At final destination: if a follower is already right alongside, bow & gift immediately;
              // otherwise glance back and wait for them to catch up!
              const rightHere = hands.some(
                h => sameStory(h, site.doodad)
                  && dist(h.pos, site.doodad.pos) <= 92 + h.radius
                  && host.dwellReachable(h.pos, site.doodad.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
              );
              if (rightHere) {
                completeGlimmerGuide(host, site);
              } else {
                gg.state = 'waiting';
                const nearestHero = hands.find(h => sameStory(h, site.doodad)) ?? hands[0];
                if (nearestHero) {
                  site.doodad.rot = Math.atan2(
                    nearestHero.pos.y - site.doodad.pos.y,
                    nearestHero.pos.x - site.doodad.pos.x,
                  );
                }
                swapDoodadKind(host, site.doodad, gg.guideDef.kindWait);
              }
            } else {
              // Glance back toward the player with a beckoning chime!
              gg.state = 'waiting';
              const nearestHero = hands.find(h => sameStory(h, site.doodad)) ?? hands[0];
              if (nearestHero) {
                site.doodad.rot = Math.atan2(
                  nearestHero.pos.y - site.doodad.pos.y,
                  nearestHero.pos.x - site.doodad.pos.x,
                );
              }
              swapDoodadKind(host, site.doodad, gg.guideDef.kindWait);
              pushFlash(host, {
                fx: worldMoment('puzzleListen'),
                pos: vec(site.doodad.pos.x, site.doodad.pos.y),
                radius: 24,
                color: gg.guideDef.glowColor,
                life: 0.26,
                maxLife: 0.26,
                recoveryCueTier: site.tier,
              });
            }
          } else {
            host.markDoodadsChanged(site.doodad);
            site.doodad.pos.x += (dx / rem) * step;
            site.doodad.pos.y += (dy / rem) * step;
            site.doodad.rot = Math.atan2(dy, dx);
            site.pos.x = site.doodad.pos.x;
            site.pos.y = site.doodad.pos.y;
            host.markDoodadsChanged(site.doodad);
          }
        }
      }
    }

    // 8i. Category VI #21: Wild Font Shards (Field Memory Transmuter!)
    if (site.kind === 'wild_font_shard' && site.fontShard && site.memoState < CURIO_MEMO_STATE.SPENT) {
      const fs = site.fontShard;
      const channeler = hands.find(
        h => isActorIdleForDwell(h)
          && sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.fontShard.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      if (channeler) {
        site.dwell += dt;
        if (site.dwell >= CURIO_CFG.fontShard.dwellSec) {
          site.dwell = 0;
          site.memoState = CURIO_MEMO_STATE.SPENT;
          const fRng = deriveCurioOutcomeRng(site.seed, 0x59e1c4);
          host.transmuteActorMemory(channeler, fRng, site.pos, site.tier, site.regionId);

          const arc = restorationCueFlash(
            site.pos,
            channeler,
            { profile: 'restoration', color: fs.shardDef.coreColor },
            site.tier,
          );
          if (arc) pushFlash(host, arc as unknown as Record<string, unknown>);

          host.withSpoilStory(site.tier, () => {
            if (!host.spoilsSealed(site.regionId, site.pos)) {
              host.dropEssenceAt(site.pos, 'glimmering', 1);
            }
            host.shedOrb('mana', site.pos, { scatter: 18, tier: site.tier });
            host.shedOrb('life', site.pos, { scatter: 18, tier: site.tier });
          });

          if (fs.shattersIntoCustodian) {
            fs.shattered = true;
            host.emitCurioSurfaceBreak(site.doodad, 'crystal', channeler, channeler.pos);
            swapDoodadKind(host, site.doodad, fs.shardDef.kindShattered);

            const lvl = Math.max(1, zoneOf(host, site.regionId, site.pos).level);
            const custId = MONSTERS.awakened_custodian ? 'awakened_custodian'
              : MONSTERS.abyssal_seer ? 'abyssal_seer'
              : 'stone_golem';
            const cPos = host.clampPos(vec(site.pos.x + 24, site.pos.y - 16), 14, site.tier);
            const custodian = host.spawnCurioMonster(
              custId,
              lvl,
              cPos,
              site.tier,
              'groundRising',
              lvl >= 6 ? 'rare' : 'magic',
              undefined,
              undefined,
              site.regionId,
            );
            if (custodian) {
              custodian.name = 'Void-Touched Custodian';
              custodian.aiAwakened = true;
            }
            pushFlash(host, {
              fx: worldMoment('seamShattered'),
              pos: vec(site.pos.x, site.pos.y),
              radius: 78,
              color: fs.shardDef.crystalColor,
              life: 0.48,
              maxLife: 0.48,
              recoveryCueTier: site.tier,
            });
            host.alertEnemiesNear(site.pos, 220, site.tier);
          } else {
            swapDoodadKind(host, site.doodad, fs.shardDef.kindSpent);
            pushFlash(host, {
              fx: worldMoment('seamDrained'),
              pos: vec(site.pos.x, site.pos.y),
              radius: 64,
              color: fs.shardDef.coreColor,
              life: 0.42,
              maxLife: 0.42,
              recoveryCueTier: site.tier,
            });
          }
        }
      } else {
        site.dwell = Math.max(0, site.dwell - dt * 1.5);
      }
    }

    // 8j. Category VI #22: 3-Spire Geode Chimes (Synchronized Slow / Med / Fast Tempo Pulses!)
    if (site.kind === 'geode_chime' && site.geodeChime && site.geodeChime.progress < 3) {
      const gc = site.geodeChime;
      const inEarshot = hands.some(
        h => sameStory(h, site.doodad) && dist(h.pos, site.pos) <= CURIO_CFG.geodeChime.earshot,
      );
      if (!inEarshot) {
        // Hold phase alignment while out of earshot (the puzzles.ts tempo law!)
        gc.pulseAt[0] += dt;
        gc.pulseAt[1] += dt;
        gc.pulseAt[2] += dt;
      } else {
        for (let p = 0; p < 3; p++) {
          if (host.time < gc.pulseAt[p]!) continue;
          const rank = gc.order.indexOf(p);
          const period = CURIO_CFG.geodeChime.periods[rank] ?? 1.0;
          gc.pulseAt[p] = host.time + period;
          if (rank < gc.progress) continue; // settled spires hold steady crystal glow
          const prong = gc.prongs[p]!;
          pushFlash(host, {
            fx: worldMoment('tempoBeat'),
            pos: vec(prong.pos.x, prong.pos.y),
            radius: prong.radius + 14 + (2 - rank) * 3,
            color: gc.chimeDef.glowColor,
            life: 0.22,
            maxLife: 0.22,
            recoveryCueTier: site.tier,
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
      if (idx >= 0) {
        host.actors.splice(idx, 1);
        host.noteActorsMutated?.();
      }
      host.treasureCritters.splice(i, 1);
      pushFlash(host, {
        fx: worldMoment('burrowDust'),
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
      const brewDef = nd.kind === 'curio:alchemist_still'
        ? ALCHEMIST_BREWS.find(b => b.kindReady === d.kind)
        : undefined;
      const rackDef = nd.kind === 'curio:weapon_rack'
        ? WEAPON_RACKS.find(r => r.kindReady === d.kind)
        : undefined;
      const inRange = hands.some(
        h => sameStory(h, d)
          && dist(h.pos, d.pos) <= reachR + h.radius
          && (!nd.kind.startsWith('well:') || actorNeedsWell(h))
          && (!brewDef || actorNeedsBrew(h, brewDef))
          && (!rackDef || actorNeedsCoating(h, rackDef))
          && (nd.kind !== 'curio:blood_chalice' || h.life > h.maxLife() * CURIO_CFG.chalice.minSafeLifeFrac)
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
    } else if (site.kind === 'fallen_adventurer' && site.fallen && site.memoState < CURIO_MEMO_STATE.SPENT) {
      const inRange = hands.some(
        h => sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.fallen.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      if (inRange) {
        out.push({
          pos: site.pos,
          frac: clamp(site.dwell / CURIO_CFG.fallen.dwellSec, 0, 1),
          kind: 'curio:fallen_adventurer',
        });
      }
    } else if (
      site.kind === 'smuggler_camp'
      && site.smuggler
      && (site.smuggler.state === 'ready' || site.smuggler.state === 'disarmed')
    ) {
      const inRange = hands.some(
        h => sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.smuggler.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      if (inRange) {
        out.push({
          pos: site.pos,
          frac: clamp(site.dwell / CURIO_CFG.smuggler.dwellSec, 0, 1),
          kind: 'curio:smuggler_camp',
        });
      }
    } else if (site.kind === 'scrying_pool' && site.scrying && site.scrying.state === 'ready') {
      const inRange = hands.some(
        h => sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.scrying.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      if (inRange) {
        out.push({
          pos: site.pos,
          frac: clamp(site.dwell / CURIO_CFG.scrying.dwellSec, 0, 1),
          kind: 'curio:scrying_pool',
        });
      }
    } else if (site.kind === 'wild_font_shard' && site.fontShard && site.memoState < CURIO_MEMO_STATE.SPENT) {
      const inRange = hands.some(
        h => sameStory(h, site.doodad)
          && dist(h.pos, site.pos) <= CURIO_CFG.fontShard.dwellRadius + h.radius
          && host.dwellReachable(h.pos, site.pos, 'sight', { from: h.tier ?? 0, to: site.tier }),
      );
      if (inRange) {
        out.push({
          pos: site.pos,
          frac: clamp(site.dwell / CURIO_CFG.fontShard.dwellSec, 0, 1),
          kind: 'curio:wild_font_shard',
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
      const landed = landTypedDamage(target, { fire: baseFire }, { attacker: caster, tags: new Set<SkillTag>(['fire']) },
        target.woundHistory && { effect: 'Cinder-Brew', source: caster.name, type: 'fire' });
      if (landed > 0) {
        target.hitFlash = 0.14;
        target.hitFlashType = 'fire';
        host.recordCurioHitFeedback(target, landed, 'fire', 'Cinder-Brew', caster, 0.18);
      }
      target.applyStatus('burn', burnDps, 4.5, caster.name, { casterId: caster.id });
      const ang = Math.atan2(target.pos.y - caster.pos.y, target.pos.x - caster.pos.x);
      host.pushActor(target, ang, 155, caster);
      if (target.life <= 0 && !target.dead) {
        host.killActor(target, caster);
      }
    }
    pushFlash(host, {
      fx: worldMoment('brewCinder'),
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
      buffLook: { subject: 'feather', pose: 'trail', color: '#66ecff' },
    }, 1, 0, ['flask']);
    pushFlash(host, {
      fx: worldMoment('brewQuicksilver'),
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
      buffLook: { subject: 'plate', pose: 'shoulder', color: '#56d878' },
    }, 1, 0, ['flask']);
    pushFlash(host, {
      fx: worldMoment('brewIronbark'),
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
      fx: worldMoment('scuttlerHoard'),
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

  // Category III #10 & Category V #16/#17: Muster Challenge tribute, Ravenous Root-Maw feeding & Caravan resolution!
  if (victim.tag?.startsWith('curio_caravan_ally:')) {
    for (const site of host.fieldCurios) {
      if (site.kind === 'cornered_caravan' && site.caravan?.state === 'active' && site.caravan.allyTag === victim.tag) {
        evaluateCorneredCaravan(host, site, true);
      }
    }
  }

  if (victim.team === 'enemy') {
    for (const site of host.fieldCurios) {
      if (site.kind === 'cornered_caravan' && site.caravan?.state === 'active' && victim.tag === site.caravan.raiderTag) {
        evaluateCorneredCaravan(host, site, false, victim);
      } else if (site.kind === 'scrying_pool' && site.scrying?.state === 'active_shade' && victim.tag === site.scrying.shadeTag) {
        evaluateScryingPool(host, site, victim);
      } else if (
        site.kind === 'ritual_altar'
        && site.memoState === CURIO_MEMO_STATE.UNTOUCHED
        && site.ritual
        && victim.tag === site.ritual.coverActorTag
      ) {
        evaluateRitualAltarCover(host, site, victim);
      }
    }
  }

  if (victim.team === 'enemy' && !victim.passive && !victim.noBounty && !victim.isMinion()) {
    let nearestMaw: FieldCurioSite | null = null;
    let nearestMawDist = Infinity;
    for (const site of host.fieldCurios) {
      if (site.kind === 'muster_instrument' && site.muster?.challengeRing) {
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
        }
      } else if (site.kind === 'ravenous_maw' && site.maw && !site.maw.bloomed) {
        if (!sameStory(victim, site.doodad)) continue;
        const d = dist(victim.pos, site.pos);
        if (d <= CURIO_CFG.maw.feedRadius + victim.radius && d < nearestMawDist) {
          nearestMawDist = d;
          nearestMaw = site;
        }
      }
    }
    if (nearestMaw) {
      feedRavenousMaw(host, nearestMaw, victim);
    }
  }
}

// ===========================================================================
// 3. CATEGORY IV HELPERS: VOLATILE CASKS, LEY-CAPACITORS & CHOCKED DEADFALLS
// ===========================================================================

function primeVolatileCaskUnit(
  host: ZoneActivitiesHost,
  site: FieldCurioSite,
  unit: VolatileCaskUnit,
  fuseSec: number,
): void {
  if (!site.cask || unit.state === 'spent') return;
  if (unit.state === 'intact') {
    unit.state = 'primed';
    unit.fuseRemaining = fuseSec;
    swapDoodadKind(host, unit.doodad, site.cask.caskDef.kindPrimed);
    const ring: Doodad = {
      pos: vec(unit.doodad.pos.x, unit.doodad.pos.y),
      radius: CURIO_CFG.cask.blastRadius,
      tier: site.tier,
      kind: site.cask.caskDef.ringKind,
      curioNetId: `${site.id}_cask_ring_${unit.index}`,
    };
    pushDoodad(host, site.regionId, ring);
    unit.ringDoodad = ring;
    host.markDoodadsChanged();
  } else {
    unit.fuseRemaining = Math.min(unit.fuseRemaining, fuseSec);
  }
}

function detonateVolatileCaskUnit(
  host: ZoneActivitiesHost,
  site: FieldCurioSite,
  unit: VolatileCaskUnit,
): void {
  if (!site.cask || unit.state === 'spent') return;
  const { caskDef } = site.cask;
  const center = vec(unit.doodad.pos.x, unit.doodad.pos.y);
  const blastR = CURIO_CFG.cask.blastRadius;

  const igniter = unit.igniterId !== undefined
    ? (host.actors.find(a => a.id === unit.igniterId) ?? null)
    : null;
  const caskMat = caskDef.id === 'arc_cell'
    ? 'crystal'
    : caskDef.id === 'magma_pod'
      ? 'stone'
      : caskDef.id === 'spore_bladder' || caskDef.id === 'bile_cyst'
        ? 'pod'
        : 'wood';
  host.emitCurioSurfaceBreak(unit.doodad, caskMat, igniter, center);

  unit.state = 'spent';
  unit.vel = vec(0, 0);
  unit.doodad.curioStrikeId = undefined;
  swapDoodadKind(host, unit.doodad, caskDef.kindSpent);
  if (unit.ringDoodad) {
    unit.ringDoodad.gone = true;
    const rIdx = host.doodads.indexOf(unit.ringDoodad);
    if (rIdx >= 0) host.doodads.splice(rIdx, 1);
    unit.ringDoodad = undefined;
  }
  host.markDoodadsChanged();
  const lvl = Math.max(1, zoneOf(host, site.regionId, center).level);
  const baseBlast = 36 + lvl * 10.5;
  const statusDps = baselineStatusDps(caskDef.statusId as 'burn', lvl) * 1.65;

  // Honest blast ring flash (drawn == tested: radius == blastR!) + acoustic pack alert
  pushFlash(host, {
    fx: worldMoment(caskDef.burstMoment),
    pos: vec(center.x, center.y),
    radius: blastR,
    color: caskDef.glowColor,
    life: 0.42,
    maxLife: 0.42,
    recoveryCueTier: site.tier,
  });
  host.alertEnemiesNear(center, 240, site.tier);

  // Damage & launch actors inside exact blastR
  for (const target of [...host.actors]) {
    if (target.dead || target.invulnerable || !sameStory(target, unit.doodad)) continue;
    if (dist(center, target.pos) > blastR + target.radius) continue;

    const isFriendly = target.team === 'player';
    const isCaravanAlly = isFriendly && !!target.tag?.startsWith('curio_caravan_ally:');
    const rawTotal = isCaravanAlly
      ? target.maxLife() * 0.05
      : isFriendly
        ? target.maxLife() * CURIO_CFG.cask.heroSelfFrac
        : baseBlast + target.maxLife() * 0.14;
    const packet: Partial<Record<DamageType, number>> = caskDef.secondaryType
      ? { [caskDef.primaryType]: rawTotal * 0.65, [caskDef.secondaryType]: rawTotal * 0.35 }
      : { [caskDef.primaryType]: rawTotal };

    const opts = !isFriendly && igniter ? { attacker: igniter } : undefined;
    const landed = isCaravanAlly ? mitigateTyped(target, packet, opts) : landTypedDamage(target, packet, opts,
      target.woundHistory && { effect: caskDef.name, type: caskDef.primaryType, mixed: !!caskDef.secondaryType, source: igniter?.name });
    if (landed > 0) {
      if (isCaravanAlly) target.life = Math.max(1, target.life - landed);
      target.hitFlash = 0.16;
      target.hitFlashType = caskDef.primaryType;
      host.recordCurioHitFeedback(
        target,
        landed,
        caskDef.primaryType,
        caskDef.name,
        !isFriendly ? igniter : null,
        isFriendly ? 0 : 0.32,
      );
    }

    if (!isFriendly) {
      if (chance(caskDef.statusChance)) {
        target.applyStatus(
          caskDef.statusId,
          statusDps,
          4.5,
          igniter?.name ?? caskDef.name,
          igniter ? { casterId: igniter.id } : undefined,
        );
      }
      if (caskDef.secondaryStatusId) {
        target.applyStatus(caskDef.secondaryStatusId, 0, 3.0, igniter?.name ?? caskDef.name);
      }
    }

    const pushAng = target.pos.x === center.x && target.pos.y === center.y
      ? 0
      : Math.atan2(target.pos.y - center.y, target.pos.x - center.x);
    host.pushActor(
      target,
      pushAng,
      isFriendly ? caskDef.blastImpulse * 0.45 : caskDef.blastImpulse,
      !isFriendly && igniter ? igniter : undefined,
    );

    if (target.life <= 0 && !target.dead) {
      host.killActor(target, !isFriendly && igniter ? igniter : undefined);
    }
  }

  // Sympathetic chain-reactions across nearby Casks, Caskets, Cages, Waystones, Hearths, Deadfalls & Smuggler Pegs!
  for (const other of host.fieldCurios) {
    if (!sameStory(other.doodad, unit.doodad)) continue;
    if (other.kind === 'volatile_cask' && other.cask) {
      for (const sibling of other.cask.units) {
        if (sibling === unit || sibling.state === 'spent') continue;
        if (dist(center, sibling.doodad.pos) <= blastR + sibling.doodad.radius) {
          if (unit.igniterId !== undefined && sibling.igniterId === undefined) {
            sibling.igniterId = unit.igniterId;
          }
          primeVolatileCaskUnit(host, other, sibling, CURIO_CFG.cask.chainFuseSec);
        }
      }
    } else if (other.memoState !== CURIO_MEMO_STATE.SPENT && other.kind !== 'geode_chime') {
      const strikeables = [other.doodad, ...other.auxDoodads];
      for (const sd of strikeables) {
        if (sd.gone || !sd.curioStrikeId) continue;
        if (dist(center, sd.pos) <= blastR + sd.radius) {
          onCurioDoodadStruck(host, sd, igniter, caskDef.primaryType, true, center);
          break;
        }
      }
    }
  }

  // Shatter brittle scenery/pots/secret-hollow plugs, toll resonant stones & mow lite swarm critters!
  host.strikeBlastEnvironment(igniter, center, blastR, site.tier);
}

function fireLeyCapacitorPulse(host: ZoneActivitiesHost, site: FieldCurioSite): void {
  const cap = site.capacitor;
  if (!cap || !cap.active) return;
  const owner = cap.ownerId !== undefined
    ? (host.actors.find(a => a.id === cap.ownerId && !a.dead) ?? null)
    : null;
  const tone = cap.tone;
  const pal = LEY_TONE_COLORS[tone];
  const lvl = Math.max(1, zoneOf(host, site.regionId, site.pos).level);
  const dmgMult = owner
    ? Math.max(0.5, owner.sheet.get('damage', new Set<SkillTag>([tone as SkillTag])))
    : 1;
  const rawArc = (22 + lvl * 6.8) * dmgMult;
  const statusDps = baselineStatusDps(pal.statusId as 'burn', lvl) * 1.4;

  const candidates = host.actors
    .filter(a =>
      !a.dead
      && !a.invulnerable
      && sameStory(a, site.doodad)
      && (owner ? host.hostileTo(owner, a) : a.team === 'enemy')
      && dist(site.pos, a.pos) <= CURIO_CFG.capacitor.turretRadius + a.radius,
    )
    .sort((a, b) => dist(site.pos, a.pos) - dist(site.pos, b.pos));

  let fired = 0;
  for (const foe of candidates) {
    const landed = landTypedDamage(
      foe,
      { [tone]: rawArc },
      owner ? { attacker: owner, tags: new Set<SkillTag>([tone as SkillTag]) } : undefined,
      foe.woundHistory && { effect: 'Ley-Capacitor', source: owner?.name, type: tone },
    );
    if (landed > 0) {
      foe.hitFlash = 0.14;
      foe.hitFlashType = tone;
      host.recordCurioHitFeedback(foe, landed, tone, 'Ley-Capacitor', owner, 0.14);
    }
    if (chance(pal.statusChance)) {
      foe.applyStatus(
        pal.statusId,
        statusDps,
        4.0,
        owner?.name ?? 'Ley-Capacitor',
        owner ? { casterId: owner.id } : undefined,
      );
    }
    if (tone === 'physical') {
      const ang = Math.atan2(foe.pos.y - site.pos.y, foe.pos.x - site.pos.x);
      host.pushActor(foe, ang, 110, owner ?? undefined);
    }

    const bolt = feedingCueFlash(site.pos, foe, { color: pal.core }, 'ritual', site.tier);
    if (bolt) pushFlash(host, bolt as unknown as Record<string, unknown>);
    pushFlash(host, {
      fx: worldMoment('leyBoltStrikes'),
      pos: vec(foe.pos.x, foe.pos.y),
      radius: foe.radius + 10,
      color: pal.core,
      life: 0.2,
      maxLife: 0.2,
      recoveryCueTier: site.tier,
    });

    if (foe.life <= 0 && !foe.dead) {
      host.killActor(foe, owner ?? undefined);
    }
    if (++fired >= CURIO_CFG.capacitor.targetsPerPulse) break;
  }
}

function springChockedDeadfall(
  host: ZoneActivitiesHost,
  site: FieldCurioSite,
  striker: Actor | null,
): void {
  const df = site.deadfall;
  if (!df || df.sprung) return;
  df.sprung = true;
  site.memoState = CURIO_MEMO_STATE.SPENT;
  site.doodad.curioStrikeId = undefined;
  swapDoodadKind(host, site.doodad, df.dfDef.spentKind);

  const releaseAt = df.chockDoodad?.pos ?? df.from;
  if (df.chockDoodad && !df.chockDoodad.gone) {
    df.chockDoodad.gone = true;
    const cIdx = host.doodads.indexOf(df.chockDoodad);
    if (cIdx >= 0) host.doodads.splice(cIdx, 1);
  }
  df.chockDoodad = undefined;
  host.markDoodadsChanged();

  pushFlash(host, {
    fx: worldMoment(df.dfDef.releaseCue),
    pos: vec(releaseAt.x, releaseAt.y),
    radius: 48,
    color: df.dfDef.accentColor,
    life: 0.36,
    maxLife: 0.36,
    recoveryCueTier: site.tier,
  });
  host.alertEnemiesNear(df.from, 240, site.tier);

  const creditOwner = resolveCreditOwner(striker);
  const bornAt = host.time + df.dfDef.delaySec;
  host.launchDeadfallTrack({
    path: [vec(df.from.x, df.from.y), vec(df.to.x, df.to.y)],
    mode: 'once',
    speed: df.dfDef.speed,
    riders: [{ kind: df.dfDef.riderId }],
    bornAt,
    groove: false,
    ...(creditOwner ? { ownerId: creditOwner.id } : {}),
    ...(site.tier ? { tier: site.tier } : {}),
    tag: site.id,
  });

  // Cross-category synergy: Smash any Ossuary Casket, Iron Cage, or Volatile Cask
  // sitting directly in the deadfall's crush corridor!
  const rDef = trackRider(df.dfDef.riderId);
  const sweepHalfW = rDef
    ? (rDef.surface.kind === 'circle' ? rDef.surface.r : Math.max(rDef.surface.hw, rDef.surface.hh))
    : 26;
  const hitElem: DamageType = df.dfDef.id === 'slag_ladle' ? 'fire' : 'physical';
  for (const other of host.fieldCurios) {
    if (other === site || other.kind === 'geode_chime' || !sameStory(other.doodad, site.doodad)) continue;
    const targets = other.kind === 'volatile_cask' && other.cask
      ? other.cask.units.map(u => u.doodad)
      : [other.doodad, ...other.auxDoodads];
    for (const td of targets) {
      if (td.gone || !td.curioStrikeId) continue;
      if (pointSegDist(td.pos.x, td.pos.y, df.from.x, df.from.y, df.to.x, df.to.y) <= sweepHalfW + td.radius) {
        onCurioDoodadStruck(host, td, creditOwner, hitElem, true, df.from);
        if (other.kind !== 'volatile_cask') break;
      }
    }
  }
}

// ===========================================================================
// 4. CATEGORY V HELPERS: FALLEN ADVENTURERS, CARAVANS, MAWS & SMUGGLER CAMPS
// ===========================================================================

function rollFallenAdventurerGear(
  faDef: FallenAdventurerDef,
  ilvl: number,
  potency: number,
  rng: Rng,
  forcedRarity?: ItemRarity,
  account?: Account,
): ItemInstance | null {
  const candidates = Object.values(ITEM_BASES).filter(
    b => b.dropWeight > 0
      && isCarriableCategory(b.category)
      && faDef.targetCategories.includes(b.category)
      && (b.minIlvl === undefined || ilvl >= b.minIlvl),
  );
  let chosenBaseId: string | undefined;
  if (candidates.length > 0) {
    const weighted = candidates.map(b => {
      const defBonus = faDef.preferredDefense && b.defense?.[faDef.preferredDefense] ? 3.5 : 1;
      return { id: b.id, w: b.dropWeight * defBonus };
    });
    let total = 0;
    for (const row of weighted) total += row.w;
    let pick = rng.next() * total;
    for (const row of weighted) {
      pick -= row.w;
      if (pick <= 0) {
        chosenBaseId = row.id;
        break;
      }
    }
    chosenBaseId ??= weighted[weighted.length - 1]?.id;
  }

  return rollItem({
    ilvl,
    ...(chosenBaseId ? { baseId: chosenBaseId } : {}),
    ...(forcedRarity ? { rarity: forcedRarity } : { rarityWeights: { magic: 0.45, rare: 0.52, unique: 0.03 } }),
    ...(potency > 0 ? { potency } : {}),
    ...(account ? { account } : {}),
    rng: () => rng.next(),
  });
}

function evaluateCorneredCaravan(
  host: ZoneActivitiesHost,
  site: FieldCurioSite,
  allyJustDied = false,
  dyingRaider?: Actor,
): void {
  const cv = site.caravan;
  if (!cv || cv.state !== 'active') return;

  const ally = cv.allyActorId !== undefined
    ? host.actors.find(a => a.id === cv.allyActorId)
    : host.actors.find(a => a.tag === cv.allyTag);
  const allyDead = allyJustDied || !ally || ally.dead || ally.life <= 0;

  if (allyDead) {
    cv.state = 'wrecked';
    site.memoState = 5;
    swapDoodadKind(host, site.doodad, cv.cvDef.kindWrecked);

    // Remaining victorious raiders fly into a looting frenzy!
    for (const r of host.actors) {
      if (r.dead || r === dyingRaider || r.team !== 'enemy' || r.tag !== cv.raiderTag) continue;
      r.addBuff({
        type: 'buff',
        id: 'enraged',
        label: 'Plunder Frenzy',
        duration: 14,
        mods: [
          mod('damage', 'increased', 0.22),
          mod('moveSpeed', 'increased', 0.18),
        ],
      });
    }

    pushFlash(host, {
      fx: worldMoment('caravanWrecks'),
      pos: vec(site.pos.x, site.pos.y),
      radius: 62,
      color: '#b84838',
      life: 0.42,
      maxLife: 0.42,
      recoveryCueTier: site.tier,
    });
    host.withSpoilStory(site.tier, () => {
      if (!host.spoilsSealed(site.regionId, site.pos)) host.dropEssenceAt(site.pos, 'coarse', 1);
      host.shedOrb('life', site.pos, { scatter: 16, tier: site.tier });
    });
    return;
  }

  let liveRaiders = 0;
  for (const a of host.actors) {
    if (a.dead || a === dyingRaider || a.life <= 0 || a.team !== 'enemy') continue;
    if (a.tag === cv.raiderTag) liveRaiders++;
  }

  if (liveRaiders === 0) {
    cv.state = 'saved';
    site.memoState = CURIO_MEMO_STATE.SPENT;
    swapDoodadKind(host, site.doodad, cv.cvDef.kindSaved);

    if (ally) {
      ally.life = ally.maxLife();
      ally.invulnerable = true;
      ally.untargetable = true;
      ally.passive = true;
      const arc = restorationCueFlash(
        site.pos,
        ally,
        { profile: 'restoration', color: cv.cvDef.accentColor },
        site.tier,
      );
      if (arc) pushFlash(host, arc as unknown as Record<string, unknown>);
    }

    if (cv.sheltersBonusSoul) {
      host.recordSoulSheltered(site.regionId, site.pos);
    }

    pushFlash(host, {
      fx: worldMoment('caravanSaved'),
      pos: vec(site.pos.x, site.pos.y),
      radius: 82,
      color: cv.cvDef.accentColor,
      life: 0.5,
      maxLife: 0.5,
      recoveryCueTier: site.tier,
    });

    dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed ^ 0x68f2, {
      potencyBonus: 0.8,
      guaranteedRarity: 'rare',
      gemChance: 0.85,
      orbs: 3,
    });
    host.withSpoilStory(site.tier, () => {
      if (!host.spoilsSealed(site.regionId, site.pos)) {
        host.dropEssenceAt(site.pos, cv.cvDef.sheltersSoul ? 'glimmering' : 'coarse', 1);
      }
    });
  }
}

function feedRavenousMaw(host: ZoneActivitiesHost, site: FieldCurioSite, victim: Actor): void {
  const maw = site.maw;
  if (!maw || maw.bloomed) return;

  maw.kills = Math.min(CURIO_CFG.maw.requiredKills, maw.kills + 1);
  const siphon = feedingCueFlash(
    victim.pos,
    { pos: site.pos, tier: site.tier } as Actor,
    { profile: maw.mawDef.siphonProfile, color: maw.mawDef.gulletColor },
    maw.mawDef.siphonProfile,
    site.tier,
  );
  if (siphon) pushFlash(host, siphon as unknown as Record<string, unknown>);

  if (maw.kills < CURIO_CFG.maw.requiredKills) {
    const st = ravenousMawStageForKills(maw.kills, CURIO_CFG.maw.requiredKills);
    const nextKind = maw.mawDef.stageKinds[st]!;
    if (site.doodad.kind !== nextKind) {
      swapDoodadKind(host, site.doodad, nextKind);
    }
    if (maw.feedRing) {
      const nextRingKind = ravenousMawRingKind(maw.mawDef, maw.kills);
      if (maw.feedRing.kind !== nextRingKind) {
        swapDoodadKind(host, maw.feedRing, nextRingKind);
      }
    }
    pushFlash(host, {
      fx: worldMoment(maw.mawDef.siphonProfile === 'flesh' ? 'mawFeeds' : 'mawDrinks'),
      pos: vec(site.pos.x, site.pos.y),
      radius: 26 + st * 8,
      color: maw.mawDef.gulletColor,
      life: 0.3,
      maxLife: 0.3,
      recoveryCueTier: site.tier,
    });
    return;
  }

  // Gorged to capacity (6/6 kills) -> Blooms open & regurgitates digested Rare+ hoard!
  maw.bloomed = true;
  site.memoState = CURIO_MEMO_STATE.SPENT;
  swapDoodadKind(host, site.doodad, maw.mawDef.bloomKind);
  if (maw.feedRing) {
    maw.feedRing.gone = true;
    const rIdx = host.doodads.indexOf(maw.feedRing);
    if (rIdx >= 0) host.doodads.splice(rIdx, 1);
    maw.feedRing = undefined;
  }
  host.markDoodadsChanged();

  pushFlash(host, {
    fx: worldMoment('mawSated'),
    pos: vec(site.pos.x, site.pos.y),
    radius: 78,
    color: '#ffe07a',
    life: 0.5,
    maxLife: 0.5,
    recoveryCueTier: site.tier,
  });

  dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed ^ 0x94c7, {
    potencyBonus: 0.85,
    guaranteedRarity: 'rare',
    gemChance: 1.0,
    orbs: 3,
  });
  host.withSpoilStory(site.tier, () => {
    if (!host.spoilsSealed(site.regionId, site.pos)) {
      host.dropEssenceAt(site.pos, 'glimmering', 1);
    }
  });
}

function disarmSmugglerCamp(host: ZoneActivitiesHost, site: FieldCurioSite): void {
  const sm = site.smuggler;
  if (!sm || sm.state !== 'ready') return;
  sm.state = 'disarmed';
  swapDoodadKind(host, site.doodad, 'smuggler_stash_ready');
  site.memoState = CURIO_MEMO_STATE.UNCOVERED;
  if (sm.pegDoodad) {
    sm.pegDoodad.gone = false;
    sm.pegDoodad.curioCoverId = undefined;
    sm.pegDoodad.curioStrikeId = undefined;
    swapDoodadKind(host, sm.pegDoodad, 'smuggler_rig_cut');
    if (!host.doodads.includes(sm.pegDoodad)) {
      pushDoodad(host, site.regionId ?? '', sm.pegDoodad);
    }
  }
  host.markDoodadsChanged();

  pushFlash(host, {
    fx: worldMoment('pegReleased'),
    pos: vec(sm.pegPos.x, sm.pegPos.y),
    radius: 34,
    color: '#ffe08a',
    life: 0.34,
    maxLife: 0.34,
    recoveryCueTier: site.tier,
  });
}

function springSmugglerCamp(host: ZoneActivitiesHost, site: FieldCurioSite, victim: Actor): void {
  const sm = site.smuggler;
  if (!sm || sm.state !== 'ready') return;
  sm.state = 'sprung';
  site.dwell = 0;
  site.memoState = 6;
  swapDoodadKind(host, site.doodad, 'smuggler_stash_sprung');
  if (sm.pegDoodad) {
    sm.pegDoodad.gone = true;
    const pIdx = host.doodads.indexOf(sm.pegDoodad);
    if (pIdx >= 0) host.doodads.splice(pIdx, 1);
    sm.pegDoodad = undefined;
  }
  host.markDoodadsChanged();

  // Snare-net & shrapnel burst (non-lethal graze + brief root/reel)
  const shrapnel = mitigateTyped(victim, { physical: victim.maxLife() * CURIO_CFG.smuggler.heroShrapnelFrac });
  if (shrapnel > 0) {
    const actual = Math.max(0, victim.life - Math.max(1, victim.life - shrapnel));
    if (actual > 0) debitLife(victim, actual, 'Smuggler Snare', 'physical', 'Smuggler Snare');
    victim.hitFlash = 0.16;
    victim.hitFlashType = 'physical';
    host.recordCurioHitFeedback(victim, shrapnel, 'physical', 'Smuggler Snare', null, 0);
  }
  victim.applyStatus('rooted', 0, CURIO_CFG.smuggler.snareDurationSec, 'Smuggler Snare');
  victim.applyStatus('sundered', 0, CURIO_CFG.smuggler.snareDurationSec, 'Smuggler Snare');

  pushFlash(host, {
    fx: worldMoment('snareTightens'),
    pos: vec(victim.pos.x, victim.pos.y),
    radius: 66,
    color: '#ff8242',
    life: 0.42,
    maxLife: 0.42,
    recoveryCueTier: site.tier,
  });
  host.alertEnemiesNear(site.pos, 220, site.tier);

  const sRng = deriveCurioOutcomeRng(site.seed, 0x85b19d);
  const aCount = sRng.int(CURIO_CFG.smuggler.ambushCount[0], CURIO_CFG.smuggler.ambushCount[1]);
  const z = zoneOf(host, site.regionId, site.pos);
  const lvl = Math.max(1, z.level);
  for (let i = 0; i < aCount; i++) {
    const ang = (i / aCount) * Math.PI * 2 + sRng.range(-0.25, 0.25);
    const rad = sRng.range(46, 74);
    const aPos = host.clampPos(vec(site.pos.x + Math.cos(ang) * rad, site.pos.y + Math.sin(ang) * rad), 13, site.tier);
    const cutthroatId = pickHearthStalkerId(z, sRng);
    const ambusher = host.spawnCurioMonster(
      cutthroatId,
      lvl,
      aPos,
      site.tier,
      'groundRising',
      i === 0 ? 'magic' : undefined,
      undefined,
      undefined,
      site.regionId,
    );
    if (ambusher) ambusher.aiAwakened = true;
  }

  // Scattered salvage still drops so even a sprung camp isn't empty-handed
  dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed ^ 0x33e2, {
    potencyBonus: 0.2,
    orbs: 1,
  });
}

// ===========================================================================
// 5. CATEGORY VI HELPERS: SCRYING POOLS, GLIMMER GUIDES & GEODE CHIMES
// ===========================================================================

function rollScryingJewelry(
  ilvl: number,
  potency: number,
  rng: Rng,
  guaranteedRarity: ItemRarity,
  account?: Account,
): ItemInstance | null {
  const candidates = Object.values(ITEM_BASES).filter(
    b => b.dropWeight > 0
      && isCarriableCategory(b.category)
      && (b.category === 'ring' || b.category === 'amulet')
      && (b.minIlvl === undefined || ilvl >= b.minIlvl),
  );
  let chosenBaseId: string | undefined;
  if (candidates.length > 0) {
    let total = 0;
    for (const b of candidates) total += b.dropWeight;
    let pick = rng.next() * total;
    for (const b of candidates) {
      pick -= b.dropWeight;
      if (pick <= 0) {
        chosenBaseId = b.id;
        break;
      }
    }
    chosenBaseId ??= candidates[candidates.length - 1]?.id;
  }
  return rollItem({
    ilvl,
    ...(chosenBaseId ? { baseId: chosenBaseId } : {}),
    rarityWeights: guaranteedRarity === 'rare'
      ? { rare: 0.94, unique: 0.06 }
      : { magic: 0.55, rare: 0.43, unique: 0.02 },
    ...(potency > 0 ? { potency } : {}),
    ...(account ? { account } : {}),
    rng: () => rng.next(),
  });
}

function evaluateScryingPool(
  host: ZoneActivitiesHost,
  site: FieldCurioSite,
  dyingShade?: Actor,
): void {
  const sc = site.scrying;
  if (!sc || sc.state !== 'active_shade') return;

  let liveShades = 0;
  for (const a of host.actors) {
    if (a.dead || a === dyingShade || a.life <= 0 || a.team !== 'enemy') continue;
    if (a.tag === sc.shadeTag) liveShades++;
  }
  if (liveShades > 0) return;

  sc.state = 'spent';
  site.memoState = CURIO_MEMO_STATE.SPENT;
  swapDoodadKind(host, site.doodad, sc.poolDef.kindSpent);

  pushFlash(host, {
    fx: worldMoment('shrineBlessing'),
    pos: vec(site.pos.x, site.pos.y),
    radius: 82,
    color: sc.poolDef.nightColor,
    life: 0.5,
    maxLife: 0.5,
    recoveryCueTier: site.tier,
  });

  const jRng = deriveCurioOutcomeRng(site.seed, 0x91a7e2);
  const ilvl = Math.max(1, zoneOf(host, site.regionId, site.pos).level);
  host.withSpoilStory(site.tier, () => {
    const potency = host.contentPotencyAt(site.pos) + 0.9;
    if (!host.spoilsSealed(site.regionId, site.pos)) {
      const rareJewel = rollScryingJewelry(ilvl, potency, jRng, 'rare', host.account);
      if (rareJewel) host.dropGearAt(vec(site.pos.x - 8, site.pos.y + 6), rareJewel);
      const secondJewel = rollScryingJewelry(ilvl, potency, jRng, 'magic', host.account);
      if (secondJewel) host.dropGearAt(vec(site.pos.x + 8, site.pos.y + 6), secondJewel);
      host.dropGemAt(vec(site.pos.x, site.pos.y - 6));
      host.dropEssenceAt(site.pos, 'glimmering', 1);
    }
    host.shedOrb('life', site.pos, { scatter: 20, tier: site.tier });
    host.shedOrb('mana', site.pos, { scatter: 20, tier: site.tier });
    host.shedOrb('mana', site.pos, { scatter: 20, tier: site.tier });
  });
}

function resolveGlimmerGuideWaypoints(host: ZoneActivitiesHost, site: FieldCurioSite): void {
  const gg = site.guide;
  if (!gg) return;
  const start = vec(site.doodad.pos.x, site.doodad.pos.y);
  const minD = CURIO_CFG.guide.landmarkSearchMin;
  const maxD = CURIO_CFG.guide.landmarkSearchMax;

  let bestTarget: Vec2 | null = null;
  let bestKind: 'hollow' | 'annex' | 'ritual_altar' | 'well' | 'curio' | 'puzzle' | 'chest' | 'harvest' | 'trove' = 'trove';
  let bestScore = Infinity;

  const worldSecrets = host.findUnopenedWorldSecrets(start, minD, maxD, site.tier);
  const canGuideReach = (candPos: Vec2): boolean => {
    if (!host.isWalkReachable) return true;
    const dx = candPos.x - start.x, dy = candPos.y - start.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const standD = Math.max(48, len - 36);
    const stop = host.clampPos(
      vec(start.x + (dx / len) * standD, start.y + (dy / len) * standD),
      site.doodad.radius,
      site.tier,
    );
    return host.isWalkReachable(start, stop, site.tier);
  };

  // Priority 1: Unrevealed Secret Hollow wall seam or hidden Annex wall on the same story!
  for (const s of worldSecrets) {
    if (s.kind !== 'hollow' && s.kind !== 'annex') continue;
    if (s.score < bestScore && canGuideReach(s.pos)) {
      bestScore = s.score;
      bestTarget = vec(s.pos.x, s.pos.y);
      bestKind = s.kind;
    }
  }

  // Priority 2: Obscured Ritual Altar, high-value untouched Curio, or unsolved Puzzle on the same story!
  if (!bestTarget) {
    for (const other of host.fieldCurios) {
      if (other === site || other.memoState !== CURIO_MEMO_STATE.UNTOUCHED) continue;
      if (!sameStory(other.doodad, site.doodad)) continue;
      const isAltar = other.kind === 'ritual_altar';
      const isRich = isAltar
        || other.kind === 'scrying_pool'
        || other.kind === 'wild_font_shard'
        || other.kind === 'sinking_coffer'
        || other.kind === 'fallen_adventurer'
        || (other.kind === 'geode_chime' && other.geodeChime?.progress === 0)
        || (other.kind === 'iron_cage' && other.cage?.chains === CURIO_CFG.cage.maxChains);
      if (!isRich) continue;
      const dd = dist(start, other.pos);
      if (dd < minD * 0.75 || dd > maxD) continue;
      const score = isAltar ? dd * 0.75 : dd;
      if (score < bestScore && canGuideReach(other.pos)) {
        bestScore = score;
        bestTarget = vec(other.pos.x, other.pos.y);
        bestKind = isAltar ? 'ritual_altar' : 'curio';
      }
    }
    for (const s of worldSecrets) {
      if (s.kind !== 'puzzle') continue;
      if (s.score < bestScore && canGuideReach(s.pos)) {
        bestScore = s.score;
        bestTarget = vec(s.pos.x, s.pos.y);
        bestKind = 'puzzle';
      }
    }
  }

  // Priority 3: Brimming Biome Well, unopened Chest, or rich Harvest Node on the same story!
  if (!bestTarget) {
    for (const w of host.springWells) {
      if (w.charges <= 0 || !sameStory(w.doodad, site.doodad)) continue;
      const dd = dist(start, w.pos);
      if (dd < minD * 0.75 || dd > maxD) continue;
      if (dd < bestScore && canGuideReach(w.pos)) {
        bestScore = dd;
        bestTarget = vec(w.pos.x, w.pos.y);
        bestKind = 'well';
      }
    }
    for (const s of worldSecrets) {
      if (s.kind !== 'chest' && s.kind !== 'harvest') continue;
      if (s.score < bestScore && canGuideReach(s.pos)) {
        bestScore = s.score;
        bestTarget = vec(s.pos.x, s.pos.y);
        bestKind = s.kind;
      }
    }
  }

  const gRng = deriveCurioOutcomeRng(site.seed, 0x3b6c94);
  const waypoints: Vec2[] = [];

  if (bestTarget) {
    // Stop ~36px in front of the landmark so the guide points straight into it without sitting inside solid stone!
    const totalDx = bestTarget.x - start.x;
    const totalDy = bestTarget.y - start.y;
    const totalLen = Math.max(1, Math.hypot(totalDx, totalDy));
    const standDist = Math.max(48, totalLen - 36);
    const finalStop = host.clampPos(
      vec(start.x + (totalDx / totalLen) * standDist, start.y + (totalDy / totalLen) * standDist),
      site.doodad.radius,
      site.tier,
    );
    const hops = clamp(Math.round(standDist / CURIO_CFG.guide.hopStep), 2, 4);
    const perpX = -totalDy / totalLen;
    const perpY = totalDx / totalLen;
    let marchCursor = vec(start.x, start.y);
    for (let h = 1; h <= hops; h++) {
      const t = h / hops;
      if (h === hops) {
        waypoints.push(finalStop);
      } else {
        let baseX = start.x + (finalStop.x - start.x) * t;
        let baseY = start.y + (finalStop.y - start.y) * t;
        if (host.pathStep) {
          const hopGoalDist = Math.max(48, standDist / hops);
          let traveled = 0;
          for (let s = 0; s < 16 && traveled < hopGoalDist && dist(marchCursor, finalStop) > 36; s++) {
            const nxt = host.pathStep(marchCursor, finalStop, site.tier);
            if (!nxt) break;
            const stepD = dist(marchCursor, nxt);
            if (stepD < 1) break;
            marchCursor = nxt;
            traveled += stepD;
          }
          baseX = marchCursor.x;
          baseY = marchCursor.y;
        }
        const sway = (h % 2 === 1 ? 1 : -1) * gRng.range(16, 30);
        let chosen = host.clampPos(
          vec(baseX + perpX * sway, baseY + perpY * sway),
          site.doodad.radius,
          site.tier,
        );
        if (!host.isBowlingStepClear(chosen, site.doodad.radius, site.doodad)) {
          for (const lat of [28, -28, 52, -52, 76, -76]) {
            const alt = host.clampPos(
              vec(baseX + perpX * lat, baseY + perpY * lat),
              site.doodad.radius,
              site.tier,
            );
            if (host.isBowlingStepClear(alt, site.doodad.radius, site.doodad)) {
              chosen = alt;
              break;
            }
          }
        }
        waypoints.push(chosen);
      }
    }
    gg.targetKind = bestKind;
    gg.targetPos = bestTarget;
    gg.waypoints = waypoints;
    return;
  }

  // Priority 4 (Fallback): Plot a playful 3-hop walkable trail to a tucked-away Glimmer-Trove!
  let cur = vec(start.x, start.y);
  let heading = gRng.range(0, Math.PI * 2);
  for (let h = 0; h < CURIO_CFG.guide.hopCount; h++) {
    let chosen = host.clampPos(
      vec(cur.x + Math.cos(heading) * CURIO_CFG.guide.hopStep, cur.y + Math.sin(heading) * CURIO_CFG.guide.hopStep),
      site.doodad.radius,
      site.tier,
    );
    for (let k = 0; k < 8; k++) {
      const candAng = heading + (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 4);
      const rawCand = vec(
        cur.x + Math.cos(candAng) * CURIO_CFG.guide.hopStep,
        cur.y + Math.sin(candAng) * CURIO_CFG.guide.hopStep,
      );
      if (host.isBowlingStepClear(rawCand, site.doodad.radius, site.doodad)) {
        chosen = host.clampPos(rawCand, site.doodad.radius, site.tier);
        heading = candAng + gRng.range(-0.35, 0.35);
        break;
      }
    }
    waypoints.push(chosen);
    cur = chosen;
  }
  gg.targetKind = 'trove';
  gg.targetPos = waypoints[waypoints.length - 1] ?? start;
  gg.waypoints = waypoints;
}

function completeGlimmerGuide(host: ZoneActivitiesHost, site: FieldCurioSite): void {
  const gg = site.guide;
  if (!gg || gg.state === 'spent') return;
  gg.state = 'spent';
  site.memoState = CURIO_MEMO_STATE.SPENT;
  const endPos = vec(site.doodad.pos.x, site.doodad.pos.y);

  // Co-op / mid-chase landmark validation: if a partner already cracked the hollow/annex,
  // solved the puzzle, opened the chest, unveiled the curio, or drained the well mid-chase,
  // seamlessly promote arrival into a full Glimmer-Trove bloom so the follower is never shorted!
  if (gg.targetKind && gg.targetKind !== 'trove' && gg.targetPos) {
    let landmarkStillIntact = false;
    if (gg.targetKind === 'ritual_altar' || gg.targetKind === 'curio') {
      landmarkStillIntact = host.fieldCurios.some(
        c => c !== site
          && c.memoState === CURIO_MEMO_STATE.UNTOUCHED
          && sameStory(c.doodad, site.doodad)
          && dist(c.pos, gg.targetPos!) <= 24,
      );
    } else if (gg.targetKind === 'well') {
      landmarkStillIntact = host.springWells.some(
        w => w.charges > 0 && sameStory(w.doodad, site.doodad) && dist(w.pos, gg.targetPos!) <= 24,
      );
    } else {
      landmarkStillIntact = host.isWorldSecretIntact(gg.targetKind, gg.targetPos, site.tier);
    }
    if (!landmarkStillIntact) {
      gg.targetKind = 'trove';
    }
  }

  if (gg.targetPos && (gg.targetPos.x !== endPos.x || gg.targetPos.y !== endPos.y)) {
    site.doodad.rot = Math.atan2(gg.targetPos.y - endPos.y, gg.targetPos.x - endPos.x);
  }
  site.doodad.radius = 20;
  swapDoodadKind(host, site.doodad, gg.targetKind === 'trove' ? 'glimmer_trove_bloom' : 'guide_mote_ring');

  // Gift of motes: mend nearby followers & grant Glimmer's Tailwind!
  const graceSubject = gg.guideDef.id === 'glimmer_fox'
    ? 'paw'
    : gg.guideDef.id === 'lantern_moth'
      ? 'wings'
      : 'feather';
  for (const a of host.actors) {
    if (a.dead || a.downed || a.team !== 'player' || !sameStory(a, site.doodad)) continue;
    if (dist(a.pos, endPos) > 190 + a.radius) continue;
    const durScale = clamp(a.sheet.get('effectDuration'), 0.5, 2.5);
    host.applyRestore(a, { resource: 'life', amount: a.maxLife() * 0.20 });
    host.applyRestore(a, { resource: 'mana', amount: a.availableMaxMana() * 0.20 });
    a.addBuff({
      type: 'buff',
      id: 'curio_glimmer_grace',
      label: gg.guideDef.name,
      duration: CURIO_CFG.guide.graceDurationSec * durScale,
      mods: [
        mod('moveSpeed', 'increased', 0.22),
        mod('evasion', 'increased', 0.18),
      ],
      buffLook: { subject: graceSubject, pose: 'trail', color: gg.guideDef.glowColor },
    });
    const arc = restorationCueFlash(
      endPos,
      a,
      { profile: 'restoration', color: gg.guideDef.glowColor },
      site.tier,
    );
    if (arc) pushFlash(host, arc as unknown as Record<string, unknown>);
  }

  pushFlash(host, {
    fx: worldMoment(gg.targetKind === 'hollow' || gg.targetKind === 'annex' ? 'hollowRevealed' : 'altarGems'),
    pos: endPos,
    radius: 62,
    color: gg.guideDef.glowColor,
    life: 0.45,
    maxLife: 0.45,
    recoveryCueTier: site.tier,
  });
  if (gg.targetKind && gg.targetKind !== 'trove' && gg.targetPos) {
    pushFlash(host, {
      fx: worldMoment('puzzleBeat'),
      pos: vec(gg.targetPos.x, gg.targetPos.y),
      radius: 30,
      color: gg.guideDef.glowColor,
      life: 0.42,
      maxLife: 0.42,
      recoveryCueTier: site.tier,
    });
  }

  if (gg.targetKind === 'trove') {
    dropCurioSpoils(host, site.regionId, endPos, site.tier, site.seed ^ 0x42c9, {
      potencyBonus: 0.65,
      guaranteedRarity: 'rare',
      gemChance: 0.85,
      orbs: 2,
    });
  } else {
    const giftRng = deriveCurioOutcomeRng(site.seed, 0x62f1a8);
    host.withSpoilStory(site.tier, () => {
      if (!host.spoilsSealed(site.regionId, endPos)) {
        host.dropEssenceAt(endPos, giftRng.next() < 0.35 ? 'glimmering' : 'coarse', 1);
        if (giftRng.next() < 0.55) {
          host.dropGemAt(vec(endPos.x + 6, endPos.y - 4));
        }
      }
      host.shedOrb('life', endPos, { scatter: 16, tier: site.tier });
      host.shedOrb('mana', endPos, { scatter: 16, tier: site.tier });
    });
  }
}

function strikeGeodeChimeProng(
  host: ZoneActivitiesHost,
  site: FieldCurioSite,
  struckDoodad: Doodad,
  striker: Actor | null,
  originPos?: Vec2,
): void {
  const gc = site.geodeChime;
  if (!gc || gc.progress >= 3) return;
  if (host.time - site.lastStruckAt < CURIO_CFG.geodeChime.hitIcdSec) return;

  let pIdx = gc.prongs.indexOf(struckDoodad);
  if (pIdx < 0) return;
  let rank = gc.order.indexOf(pIdx);
  // Already-settled spires ignore stray AoE overlap without consuming ICD!
  if (rank < gc.progress) return;

  // Wide-cleave ergonomics: if a melee swing clipped multiple unlit prongs simultaneously,
  // answer with whichever unlit prong sits closest to the strike origin!
  const strikeSrc = originPos ?? striker?.pos;
  if (strikeSrc) {
    let bestDist = dist(strikeSrc, struckDoodad.pos);
    for (let k = 0; k < 3; k++) {
      const candRank = gc.order.indexOf(k);
      if (candRank < gc.progress) continue;
      const candDoodad = gc.prongs[k]!;
      const cd = dist(strikeSrc, candDoodad.pos);
      if (cd <= 72 && cd + 6 < bestDist) {
        bestDist = cd;
        pIdx = k;
        rank = candRank;
      }
    }
  }

  site.lastStruckAt = host.time;
  const targetProng = gc.prongs[pIdx]!;

  if (rank === gc.progress) {
    gc.progress++;
    swapDoodadKind(host, targetProng, geodeProngKind(gc.chimeDef, rank, true));
    site.memoState = gc.progress >= 3
      ? CURIO_MEMO_STATE.SPENT
      : gc.progress === 2
        ? 49
        : 48;

    host.emitCurioResonance(targetProng, 220, gc.chimeDef.glowColor, 'toll');
    pushFlash(host, {
      fx: worldMoment('tempoAnswer'),
      pos: vec(targetProng.pos.x, targetProng.pos.y),
      radius: targetProng.radius + 20,
      color: gc.chimeDef.glowColor,
      life: 0.28,
      maxLife: 0.28,
      recoveryCueTier: site.tier,
    });

    if (gc.progress < 3) {
      return;
    }

    // All 3 spires answered in tempo order (1 -> 2 -> 3) -> Crack the Geode Heart open on the stride!
    host.emitCurioSurfaceBreak(site.doodad, 'crystal', striker, strikeSrc ?? site.pos);
    swapDoodadKind(host, site.doodad, gc.chimeDef.heartOpenKind);
    for (const pr of gc.prongs) pr.curioStrikeId = undefined;
    host.markDoodadsChanged(gc.prongs);

    pushFlash(host, {
      fx: worldMoment('puzzleAnswer'),
      pos: vec(site.pos.x, site.pos.y),
      radius: 76,
      color: gc.chimeDef.glowColor,
      life: 0.48,
      maxLife: 0.48,
      recoveryCueTier: site.tier,
    });
    pushFlash(host, {
      fx: worldMoment('geodeHarvest'),
      pos: vec(site.pos.x, site.pos.y),
      radius: 52,
      color: gc.chimeDef.crystalColor,
      life: 0.38,
      maxLife: 0.38,
      recoveryCueTier: site.tier,
    });

    for (const a of host.actors) {
      if (a.dead || a.downed || a.team !== 'player' || !sameStory(a, site.doodad)) continue;
      if (dist(a.pos, site.pos) > CURIO_CFG.geodeChime.harmonyRadius + a.radius) continue;
      const durScale = clamp(a.sheet.get('effectDuration'), 0.5, 2.5);
      a.addBuff({
        type: 'buff',
        id: 'curio_geode_harmony',
        label: gc.chimeDef.name,
        duration: CURIO_CFG.geodeChime.harmonyBuffSec * durScale,
        mods: [
          mod('attackSpeed', 'increased', 0.15),
          mod('castSpeed', 'increased', 0.15),
          mod('manaRegen', 'increased', 0.18),
        ],
        buffLook: { subject: 'tuningFork', pose: 'crown', color: gc.chimeDef.glowColor },
      });
    }

    dropCurioSpoils(host, site.regionId, site.pos, site.tier, site.seed ^ 0x5d19, {
      potencyBonus: 0.7,
      guaranteedRarity: 'rare',
      gemChance: 1.0,
      orbs: 3,
    });
    host.withSpoilStory(site.tier, () => {
      if (!host.spoilsSealed(site.regionId, site.pos)) {
        host.dropEssenceAt(site.pos, 'glimmering', 1);
      }
    });
    return;
  }

  // Out-of-order strike: discordant shudder resets the spires & re-syncs the pulse bar!
  gc.progress = 0;
  site.memoState = CURIO_MEMO_STATE.UNTOUCHED;
  const resetAt = host.time + 0.55;
  gc.pulseAt = [resetAt, resetAt, resetAt];
  for (let k = 0; k < 3; k++) {
    const r = gc.order.indexOf(k);
    swapDoodadKind(host, gc.prongs[k]!, geodeProngKind(gc.chimeDef, r, false));
  }

  pushFlash(host, {
    fx: worldMoment('tempoBreak'),
    pos: vec(targetProng.pos.x, targetProng.pos.y),
    radius: targetProng.radius + 26,
    color: '#ff8e72',
    life: 0.34,
    maxLife: 0.34,
    recoveryCueTier: site.tier,
  });
}
