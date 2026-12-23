// ---------------------------------------------------------------------------
// FACTION SETTLEMENTS & LIVING-LANDSCAPE WORKS — `src/world/settlements.ts`
//
// Manages the 4-stage faction settlement lifecycle (`1: foothold -> 2: outpost ->
// 3: stronghold -> 4: apex_seat`) across Seamless surface regions and offline
// LOD-2 simulation:
//
//   - Faction-authentic doctrines (`SETTLEMENT_DOCTRINES`): Bandits build
//     surface timber/stone holdfasts & toll-chains (never burrowing!), Goblins
//     & Trogs excavate walk-in `z = -1 / -2` Under-Warrens with collapsible
//     shoring timbers & Deep Hoard chests, Chitin colonies burrow Brood
//     Sinkholes & warp terrain with resin, Gnolls raise surface rib-bone kraals
//     & bloodlust-radiating `gnoll_bone_totem`s, Undead raise soul-braziers &
//     ossuary crypts, and Freehold/Crusade erect warded `BastionSite`s.
//   - Conserved loot economy: `DropItem`s deposited by Radiant looters into a
//     settlement's `stash_chest` persist on the settlement record and spill in
//     full (plus hoard bonus) when the player raids the surface strongbox or
//     subterranean Deep Hoard Vault!
// ---------------------------------------------------------------------------

import { clamp, vec, type Vec2 } from '../core/math';
import { ESSENCES } from '../data/essences';
import { FIXTURE_IDS } from '../data/monsters';
import { VESTIGES } from '../data/vestiges';
import {
  packSkillGemPayload,
  packSupportGemPayload,
  rebuildAnyItem,
  skillOfGemItem,
  supportOfGemItem,
} from '../engine/gemitems';
import type { GemPayload, ItemInstance } from '../engine/items';
import {
  SETTLEMENT_DOCTRINES,
  settlementDoctrineForFaction,
  type FactionSettlementDoctrine,
  type LairEntranceKind,
  type SettlementStage,
  type StageWorkBlueprint,
  type WorldWorkKind,
} from '../data/settlementDoctrines';
import { sidezoneOf } from '../data/sidezones';
import { START_ZONE } from '../data/zones';
import type { Actor } from '../engine/actor';
import { combatCueFlash } from '../engine/combatCues';
import type { Doodad } from '../engine/levelgen';
import type { Chest, DropItem, World } from '../engine/world';
import {
  ensureWorldWorksRegistered,
  GNOLL_TOTEM_AURA_MODS,
  UNDEAD_BRAZIER_AURA_MODS,
  WORLD_WORK_META,
} from '../engine/worldWorks';

export interface WorldWorkRecord {
  id: string;
  settlementId: string;
  regionId: string;
  kind: WorldWorkKind;
  localOffset: Vec2;
  worldPos: Vec2;
  stageBuilt: SettlementStage;
  hpFrac: number;
  destroyed: boolean;
  auraKind?: 'gnoll_bloodlust' | 'bastion_ward' | 'undead_blight';
  affordanceId?: number;
}

export interface WorldSettlementSite {
  id: string;
  regionId: string;
  faction: string;
  doctrineId: string;
  stage: SettlementStage;
  stockpile: number;
  buildProgress: number;
  excavationProgress: number;
  /** Local coordinates inside `regionId` (`0..w, 0..h`) so seamless & discrete coordinates both resolve cleanly. */
  localCenter: Vec2;
  /** Live world-space coordinates on the current plane. */
  center: Vec2;
  works: WorldWorkRecord[];
  lairEntranceKind?: LairEntranceKind;
  lairEntranceId?: string;
  lairLocalOffset?: Vec2;
  lairCaveSeed?: number;
  lairCollapsed: boolean;
  deepVaultExcavated: boolean;
  stashOpened: boolean;
  /** Conserved spoils physically deposited by looters into this settlement's `stash_chest` / Deep Hoard. */
  storedSpoils: DropItem[];
  smokeIntensity: number;
  createdAt: number;
  lastUpdatedAt: number;
}

export interface SettlementRuntimeView {
  id: string;
  regionId: string;
  faction: string;
  stage: SettlementStage;
  stockpile: number;
  nextUpgradeCost: number;
  canExcavateLair: boolean;
  lairEntranceId?: string;
  lairCollapsed: boolean;
  center: Vec2;
  smokeIntensity: number;
}

type SavedSpoilDropItem =
  | Exclude<DropItem, { kind: 'skill' | 'support' }>
  | { kind: 'gem'; gem: GemPayload; locked?: boolean };

export interface SavedSettlementSnapshot {
  sites: {
    id: string;
    regionId: string;
    faction: string;
    doctrineId: string;
    stage: SettlementStage;
    stockpile: number;
    buildProgress: number;
    excavationProgress: number;
    localCenter: Vec2;
    works: {
      id: string;
      kind: WorldWorkKind;
      localOffset: Vec2;
      stageBuilt: SettlementStage;
      hpFrac: number;
      destroyed: boolean;
      auraKind?: 'gnoll_bloodlust' | 'bastion_ward' | 'undead_blight';
    }[];
    lairEntranceKind?: LairEntranceKind;
    lairEntranceId?: string;
    lairLocalOffset?: Vec2;
    lairCaveSeed?: number;
    lairCollapsed: boolean;
    deepVaultExcavated: boolean;
    stashOpened: boolean;
    storedSpoils?: SavedSpoilDropItem[];
    smokeIntensity: number;
  }[];
}

function hashSettlementSeed(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const auraNearScratch: Actor[] = [];

export class SettlementManager {
  private readonly sites = new Map<string, WorldSettlementSite>();
  private readonly byRegion = new Map<string, WorldSettlementSite[]>();
  private readonly workDoodads = new Map<string, Doodad>();
  private readonly lairDoodads = new Map<string, Doodad>();
  private readonly activeTotemBuffed = new Map<string, Set<number>>();
  private lastAuraTickAt = -999;

  constructor() {
    ensureWorldWorksRegistered();
  }

  clear(): void {
    this.sites.clear();
    this.byRegion.clear();
    this.workDoodads.clear();
    this.lairDoodads.clear();
    this.activeTotemBuffed.clear();
    this.lastAuraTickAt = -999;
  }

  allSites(): IterableIterator<WorldSettlementSite> {
    return this.sites.values();
  }

  sitesInRegion(regionId: string): readonly WorldSettlementSite[] {
    return this.byRegion.get(regionId) ?? [];
  }

  getSite(id: string): WorldSettlementSite | undefined {
    return this.sites.get(id);
  }

  doctrineOf(site: WorldSettlementSite): FactionSettlementDoctrine {
    return SETTLEMENT_DOCTRINES[site.doctrineId]
      ?? settlementDoctrineForFaction(site.faction)
      ?? SETTLEMENT_DOCTRINES.bandit_holdfast;
  }

  toView(site: WorldSettlementSite): SettlementRuntimeView {
    const doc = this.doctrineOf(site);
    const nextIdx = (site.stage < 4 ? site.stage : 3) as 0 | 1 | 2 | 3;
    const nextStageDef = doc.stages[nextIdx];
    return {
      id: site.id,
      regionId: site.regionId,
      faction: site.faction,
      stage: site.stage,
      stockpile: site.stockpile,
      nextUpgradeCost: nextStageDef.stockpileCost,
      canExcavateLair: doc.burrows && !site.lairCollapsed,
      lairEntranceId: site.lairEntranceId,
      lairCollapsed: site.lairCollapsed,
      center: site.center,
      smokeIntensity: site.smokeIntensity,
    };
  }

  clearTransientObjects(): void {
    this.workDoodads.clear();
    this.lairDoodads.clear();
    this.activeTotemBuffed.clear();
  }

  onRegionUnmounted(regionId: string, world?: World): void {
    if (world) this.syncMountedWorkHealth(world, regionId);
    const list = this.byRegion.get(regionId);
    if (!list) return;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      this.lairDoodads.delete(s.id);
      this.activeTotemBuffed.delete(`${s.id}:gnoll_bloodlust`);
      this.activeTotemBuffed.delete(`${s.id}:undead_blight`);
      for (let wi = 0; wi < s.works.length; wi++) {
        this.workDoodads.delete(s.works[wi].id);
      }
    }
  }

  syncMountedWorkHealth(world: World, onlyRegionId?: string): void {
    for (let i = 0; i < world.actors.length; i++) {
      const a = world.actors[i];
      if (!a.worldWorkId || a.dead) continue;
      if (onlyRegionId && a.homeRegionId && a.homeRegionId !== onlyRegionId) continue;
      for (const s of this.sites.values()) {
        if (onlyRegionId && s.regionId !== onlyRegionId) continue;
        const wk = s.works.find(w => w.id === a.worldWorkId);
        if (wk && !wk.destroyed) {
          wk.hpFrac = clamp(a.life / Math.max(1, a.maxLife()), 0.01, 1);
          break;
        }
      }
    }
  }

  private resolveWorldPos(world: World, regionId: string, localPos: Vec2): Vec2 {
    if (world.seamlessSurfaceActive && world.seamless) {
      return world.seamless.toSurfaceWorld(regionId, localPos);
    }
    return vec(localPos.x, localPos.y);
  }

  private resolveLocalPos(world: World, regionId: string, worldPos: Vec2): Vec2 {
    if (world.seamlessSurfaceActive && world.seamless) {
      return world.seamless.toSurfaceLocal(regionId, worldPos);
    }
    return vec(worldPos.x, worldPos.y);
  }

  /** Find or establish a Stage-1 faction foothold in `regionId` near `worldAnchor`
   *  when a settlement-capable faction holds presence on hostile wild ground. */
  ensureSiteForFaction(
    world: World,
    regionId: string,
    faction: string,
    worldAnchor: Vec2,
  ): WorldSettlementSite | undefined {
    if (!regionId || regionId === START_ZONE) return undefined;
    const def = world.zoneMap[regionId];
    if (!def || def.kind === 'town' || def.objective.kind === 'safe' || def.special) return undefined;
    const doc = settlementDoctrineForFaction(faction);
    if (!doc) return undefined;

    const existingList = this.byRegion.get(regionId);
    if (existingList) {
      const sameFac = existingList.find(s => s.faction === faction);
      if (sameFac) {
        sameFac.center = this.resolveWorldPos(world, regionId, sameFac.localCenter);
        return sameFac;
      }
      if (existingList.length >= 2) return undefined;
    }

    const localCenter = this.resolveLocalPos(world, regionId, worldAnchor);
    const margin = 220;
    const clampedLocal = vec(
      clamp(localCenter.x, margin, Math.max(margin, def.size.w - margin)),
      clamp(localCenter.y, margin, Math.max(margin, def.size.h - margin)),
    );
    const id = `settlement:${regionId}:${faction}`;
    const site: WorldSettlementSite = {
      id,
      regionId,
      faction,
      doctrineId: doc.id,
      stage: 1,
      stockpile: 0,
      buildProgress: 0,
      excavationProgress: 0,
      localCenter: clampedLocal,
      center: this.resolveWorldPos(world, regionId, clampedLocal),
      works: [],
      lairEntranceKind: doc.lairEntranceKind,
      lairCollapsed: false,
      deepVaultExcavated: false,
      stashOpened: false,
      storedSpoils: [],
      smokeIntensity: doc.stages[0].smokeIntensity,
      createdAt: world.time,
      lastUpdatedAt: world.time,
    };

    this.sites.set(id, site);
    const bucket = this.byRegion.get(regionId);
    if (bucket) bucket.push(site);
    else this.byRegion.set(regionId, [site]);

    this.planWorksThroughStage(site, 1, world);
    this.materializeSiteInWorld(site, world);
    return site;
  }

  /** Lookup or lazily create a settlement site for a live Tier-3 Radiant actor. */
  settlementForActor(actor: Actor, world: World): WorldSettlementSite | undefined {
    if (!actor.faction || actor.isMinion() || actor.team !== 'enemy') return undefined;
    const doc = settlementDoctrineForFaction(actor.faction);
    if (!doc) return undefined;
    const regionId = actor.homeRegionId
      ?? (world.seamlessSurfaceActive && world.seamless
        ? (world.seamless.regionIdAt(actor.pos.x, actor.pos.y) ?? world.zone.id)
        : world.zone.id);
    const list = this.byRegion.get(regionId);
    const hit = list?.find(s => s.faction === actor.faction);
    if (hit) {
      hit.center = this.resolveWorldPos(world, regionId, hit.localCenter);
      return hit;
    }
    // Only establish a camp when on a valid surface region (never inside tiny pocket caves
    // or for unanchored ad-hoc test spawns).
    if (!world.zoneMap[regionId]) return undefined;
    if (!actor.aiAnchor && !actor.homeRegionId && !actor.fromZoneGen) return undefined;
    return this.ensureSiteForFaction(world, regionId, actor.faction, actor.aiAnchor ?? actor.pos);
  }

  private planWorksThroughStage(site: WorldSettlementSite, targetStage: SettlementStage, world: World): void {
    const doc = this.doctrineOf(site);
    for (let st = 1 as SettlementStage; st <= targetStage; st = (st + 1) as SettlementStage) {
      const stDef = doc.stages[st - 1];
      this.planStageBlueprints(site, st, stDef.works, world);
    }
    site.smokeIntensity = doc.stages[targetStage - 1].smokeIntensity;
  }

  private planStageBlueprints(
    site: WorldSettlementSite,
    stage: SettlementStage,
    blueprints: readonly StageWorkBlueprint[],
    world: World,
  ): void {
    for (let bi = 0; bi < blueprints.length; bi++) {
      const bp = blueprints[bi];
      const existingOfKind = site.works.filter(w => w.kind === bp.workKind && !w.destroyed).length;
      const toAdd = Math.max(0, bp.count - existingOfKind);
      for (let k = 0; k < toAdd; k++) {
        const idx = existingOfKind + k;
        const seed = hashSettlementSeed(`${site.id}:${bp.workKind}:${idx}`);
        const baseAng = ((idx / Math.max(1, bp.count)) * Math.PI * 2) + ((seed & 0xff) / 255) * 0.45;
        const r = bp.ringRadiusPx;
        const off = vec(Math.round(Math.cos(baseAng) * r), Math.round(Math.sin(baseAng) * r));
        const localPos = vec(site.localCenter.x + off.x, site.localCenter.y + off.y);
        const worldPos = this.resolveWorldPos(world, site.regionId, localPos);
        const workId = `${site.id}:work:${bp.workKind}:${site.works.length}`;
        site.works.push({
          id: workId,
          settlementId: site.id,
          regionId: site.regionId,
          kind: bp.workKind,
          localOffset: off,
          worldPos,
          stageBuilt: stage,
          hpFrac: 1,
          destroyed: false,
          auraKind: bp.auraKind,
        });
      }
    }
  }

  /** Deposit hauled salvage/plunder/bones/biomass into `site` (and store any
   *  conserved `DropItem`s), automatically triggering stage promotion when
   *  stockpile + construction thresholds are met! */
  depositResources(
    world: World,
    siteId: string | undefined,
    actor: Actor | undefined,
    amount: number,
    extraSpoils?: readonly DropItem[],
  ): WorldSettlementSite | undefined {
    const site = (siteId ? this.sites.get(siteId) : undefined)
      ?? (actor ? this.settlementForActor(actor, world) : undefined);
    if (!site) return undefined;

    site.stockpile += Math.max(0, amount);
    site.lastUpdatedAt = world.time;
    if (extraSpoils?.length) {
      let addedAny = false;
      for (let i = 0; i < extraSpoils.length; i++) {
        if (!site.storedSpoils.includes(extraSpoils[i])) {
          site.storedSpoils.push(extraSpoils[i]);
          addedAny = true;
        }
      }
      if (addedAny) site.stashOpened = false;
    }
    this.tryPromoteStage(site, world);
    return site;
  }

  /** Advance active construction or repair damaged fortifications on `site`. */
  advanceConstruction(
    world: World,
    siteId: string | undefined,
    actor: Actor | undefined,
    workUnits: number,
  ): WorldSettlementSite | undefined {
    const site = (siteId ? this.sites.get(siteId) : undefined)
      ?? (actor ? this.settlementForActor(actor, world) : undefined);
    if (!site) return undefined;

    site.buildProgress += Math.max(0, workUnits);
    site.lastUpdatedAt = world.time;

    // Repair any damaged non-destroyed work first.
    for (let i = 0; i < site.works.length; i++) {
      const w = site.works[i];
      if (!w.destroyed && w.hpFrac < 1) {
        w.hpFrac = Math.min(1, w.hpFrac + 0.25 * workUnits);
      }
    }

    if (!this.tryPromoteStage(site, world)) {
      const doc = this.doctrineOf(site);
      if (doc.burrows && site.stage >= 3 && !site.lairEntranceId && !site.lairCollapsed) {
        this.advanceExcavation(world, site.id, actor, workUnits * 0.5);
      }
    }
    return site;
  }

  private tryPromoteStage(site: WorldSettlementSite, world: World): boolean {
    if (site.stage >= 4) return false;
    const doc = this.doctrineOf(site);
    let promoted = false;
    while (site.stage < 4) {
      const nextStage = (site.stage + 1) as SettlementStage;
      const nextDef = doc.stages[nextStage - 1];
      if (site.stockpile < nextDef.stockpileCost) break;
      if (site.buildProgress < nextDef.buildWorkRequired && site.stockpile < nextDef.stockpileCost + 3) break;

      site.stage = nextStage;
      site.buildProgress = Math.max(0, site.buildProgress - nextDef.buildWorkRequired);
      this.planWorksThroughStage(site, nextStage, world);
      promoted = true;

      if (doc.burrows && nextDef.opensSubterraneanLair && !site.lairEntranceId && !site.lairCollapsed) {
        this.excavateSubterraneanLair(site, world);
      }
      if (doc.burrows && nextDef.deepensSubterraneanVault) {
        site.deepVaultExcavated = true;
      }
    }
    if (promoted) {
      this.materializeSiteInWorld(site, world);
    }
    return promoted;
  }

  /** Advance subterranean lair excavation for burrowing factions (Goblins, Trogs,
   *  Chitin, Undead). Surface-only factions (Bandits, Gnolls, Freehold) NEVER burrow! */
  advanceExcavation(
    world: World,
    siteId: string | undefined,
    actor: Actor | undefined,
    workUnits: number,
  ): boolean {
    const site = (siteId ? this.sites.get(siteId) : undefined)
      ?? (actor ? this.settlementForActor(actor, world) : undefined);
    if (!site || site.lairCollapsed) return false;
    const doc = this.doctrineOf(site);
    if (!doc.burrows || !doc.lairEntranceKind) return false;

    site.excavationProgress += Math.max(0, workUnits);
    if (site.stage >= 3 && site.excavationProgress >= 2.0 && !site.lairEntranceId) {
      return this.excavateSubterraneanLair(site, world);
    }
    return false;
  }

  /** Open a live walk-in `z = -1` subterranean lair mouth (`goblin_warren_mouth`,
   *  `trog_underhall_maw`, `chitin_hive_sinkhole`, `ossuary_crypt_stair`) using
   *  Hollow Wake's canonical `registerSidezone` + `pushSeamlessPrivateFixtures` seam! */
  excavateSubterraneanLair(site: WorldSettlementSite, world: World): boolean {
    const doc = this.doctrineOf(site);
    if (!doc.burrows || !doc.lairEntranceKind || site.lairCollapsed) return false;
    if (site.lairEntranceId && this.lairDoodads.has(site.id)) return true;

    site.lairEntranceKind = doc.lairEntranceKind;
    site.lairLocalOffset ??= vec(18, -14);
    site.lairEntranceId ??= `${site.id}:lair:${doc.lairEntranceKind}`;
    this.materializeSiteInWorld(site, world);
    return true;
  }

  /** Materialize a settlement's physical works, destructible guard-bodies,
   *  `AffordanceBlackboard` slots, conserved `stash_chest` `Chest`, `BiomeField`
   *  terrain warps, and subterranean `z = -1` entrance in the live world! */
  materializeSiteInWorld(site: WorldSettlementSite, world: World): void {
    const isMounted = world.seamlessSurfaceActive && world.seamless
      ? (world.seamless.activeZ === 0 && world.seamless.isMounted(site.regionId))
      : (!world.inCave && world.zone?.id === site.regionId);

    // 1. Update World Map `BiomeField` warp even when off-screen!
    const doc = this.doctrineOf(site);
    const zDef = world.zoneMap[site.regionId];
    if (doc.biomeWarpBiome && zDef && world.sim?.biomeField) {
      if (site.stage >= 3) {
        world.sim.biomeField.setWarp(`settlement_warp:${site.id}`, {
          center: { x: zDef.map.x, y: zDef.map.y },
          radius: site.stage >= 4 ? 105 : 75,
          biome: doc.biomeWarpBiome,
          strength: site.stage >= 4 ? 0.85 : 0.6,
          label: `${doc.label} — ${doc.stages[site.stage - 1].title}`,
        });
      } else {
        world.sim.biomeField.release(`settlement_warp:${site.id}`);
      }
    }

    // 2. Register Freehold/Crusade `BastionSite` ward when applicable.
    if (doc.createsBastion && site.stage >= 2) {
      world.syncSettlementBastion?.(site);
    }

    if (!isMounted) return;

    site.center = this.resolveWorldPos(world, site.regionId, site.localCenter);
    const board = world.affordanceBoard();
    const level = Math.max(1, zDef?.level ?? world.zone.level);
    const liveSeamless = world.seamlessSurfaceActive && !!world.seamless;

    // 3. Base camp hearth, build site, and (if burrowing) dig site affordances.
    board.register({
      sourceKey: `${site.id}:campfire`,
      kind: 'campfire',
      pos: site.center,
      regionId: site.regionId,
      faction: site.faction,
      settlementId: site.id,
      radius: 30,
      capacity: 5,
      charges: 5,
      maxCharges: 5,
      lit: true,
      createdAt: world.time,
    });
    board.register({
      sourceKey: `${site.id}:build_site`,
      kind: 'build_site',
      pos: vec(site.center.x + 32, site.center.y + 24),
      regionId: site.regionId,
      faction: site.faction,
      settlementId: site.id,
      radius: 34,
      capacity: 4,
      charges: 99,
      maxCharges: 99,
      createdAt: world.time,
    });
    if (doc.burrows && !site.lairCollapsed && !site.lairEntranceId) {
      const digPos = this.resolveWorldPos(
        world,
        site.regionId,
        vec(site.localCenter.x + 18, site.localCenter.y - 14),
      );
      board.register({
        sourceKey: `${site.id}:dig_site`,
        kind: 'dig_site',
        pos: digPos,
        regionId: site.regionId,
        faction: site.faction,
        settlementId: site.id,
        radius: 28,
        capacity: 3,
        charges: 99,
        maxCharges: 99,
        createdAt: world.time,
      });
    } else {
      board.removeByKey(`${site.id}:dig_site`);
    }

    // 4. Conserved `stash_chest` container & affordance (Stage 2+)!
    const stageDef = doc.stages[site.stage - 1];
    if (stageDef.hasStashChest && !site.stashOpened) {
      const chestPos = world.clampPos(vec(site.center.x - 34, site.center.y + 18), 16);
      const stashAff = board.register({
        sourceKey: `${site.id}:stash_chest`,
        kind: 'stash_chest',
        pos: chestPos,
        regionId: site.regionId,
        faction: site.faction,
        settlementId: site.id,
        radius: 24,
        capacity: 3,
        charges: 99,
        maxCharges: 99,
        createdAt: world.time,
      });
      stashAff.storedItems = site.storedSpoils;

      const hasChest = world.chests.some(c => c.settlementId === site.id && !c.opened);
      if (!hasChest) {
        const chest: Chest = {
          pos: chestPos,
          kind: 'timed',
          mimic: false,
          opened: false,
          lockTime: 1.5,
          maxLock: 1.5,
          settlementId: site.id,
          ...(site.stage >= 4 ? { rarity: 'rare' } : {}),
        };
        world.chests.push(chest);
        if (liveSeamless) world.seamless!.tagObject(chest, site.regionId);
      }
    }

    // 5. Physical `WorldWork` doodads, walk-grid blockers, and destructible guard-bodies!
    for (let i = 0; i < site.works.length; i++) {
      const w = site.works[i];
      if (w.destroyed) continue;
      const localPos = vec(site.localCenter.x + w.localOffset.x, site.localCenter.y + w.localOffset.y);
      w.worldPos = world.clampPos(this.resolveWorldPos(world, site.regionId, localPos), 20);
      const meta = WORLD_WORK_META[w.kind];

      let doodad = this.workDoodads.get(w.id);
      if (!doodad || doodad.gone || !world.doodads.includes(doodad)) {
        doodad = {
          pos: vec(w.worldPos.x, w.worldPos.y),
          radius: meta.radius,
          kind: w.kind,
          regionId: site.regionId,
          curioNetId: `${site.regionId}:work:${w.id}`,
        };
        world.doodads.push(doodad);
        if (liveSeamless) world.seamless!.tagObject(doodad, site.regionId);
        this.workDoodads.set(w.id, doodad);
        world.markDoodadsChanged(doodad);
      }

      if (meta.destructible && !world.actors.some(a => !a.dead && a.worldWorkId === w.id)) {
        const guard = world.createMonster(FIXTURE_IDS.door_timber, level, 'enemy');
        guard.pos = vec(w.worldPos.x, w.worldPos.y);
        guard.radius = meta.radius;
        guard.name = meta.label;
        guard.color = meta.color;
        guard.faction = site.faction;
        guard.worldWorkId = w.id;
        guard.noBounty = true;
        guard.fromZoneGen = false;
        if (liveSeamless) guard.homeRegionId = site.regionId;
        const maxHp = Math.max(30, guard.maxLife());
        guard.life = Math.max(1, maxHp * w.hpFrac);
        world.actors.push(guard);
      }

      // Register matching affordance (`alarm_gong`, `watch_brazier`, `totem_seat`, `ward_pylon`).
      const affKind = w.kind === 'camp_alarm_gong' ? 'alarm_gong'
        : w.kind === 'camp_watch_brazier' ? 'watch_brazier'
          : w.kind === 'bastion_ward_pylon' ? 'ward_pylon'
            : (w.kind === 'gnoll_bone_totem' || w.kind === 'undead_soul_brazier') ? 'totem_seat'
              : undefined;
      if (affKind) {
        const aff = board.register({
          sourceKey: `${w.id}:aff`,
          kind: affKind,
          pos: w.worldPos,
          regionId: site.regionId,
          faction: site.faction,
          settlementId: site.id,
          workId: w.id,
          radius: meta.radius + 6,
          capacity: 3,
          charges: 99,
          maxCharges: 99,
          lit: affKind === 'watch_brazier' ? true : undefined,
          createdAt: world.time,
        });
        w.affordanceId = aff.id;
      }
    }

    // 6. Excavated subterranean `z = -1` lair entrance (`goblin_warren_mouth`, etc.)!
    if (doc.burrows && site.lairEntranceId && site.lairEntranceKind && !site.lairCollapsed) {
      const existingMouth = this.lairDoodads.get(site.id);
      if ((!existingMouth || existingMouth.gone || !world.doodads.includes(existingMouth))
        && sidezoneOf(site.lairEntranceKind)) {
        const off = site.lairLocalOffset ?? vec(18, -14);
        const localMouth = vec(site.localCenter.x + off.x, site.localCenter.y + off.y);
        const worldMouth = world.clampPos(this.resolveWorldPos(world, site.regionId, localMouth), 28);
        const mouthDoodad: Doodad = {
          pos: vec(worldMouth.x, worldMouth.y),
          radius: 26,
          kind: site.lairEntranceKind,
          regionId: site.regionId,
          curioNetId: `${site.regionId}:lair:${site.id}`,
        };
        world.doodads.push(mouthDoodad);
        if (liveSeamless) world.seamless!.tagObject(mouthDoodad, site.regionId);
        this.lairDoodads.set(site.id, mouthDoodad);
        world.markDoodadsChanged(mouthDoodad);

        const seed = site.lairCaveSeed ?? hashSettlementSeed(`${site.regionId}:${site.lairEntranceKind}:${Math.round(localMouth.x)},${Math.round(localMouth.y)}`);
        site.lairCaveSeed = seed;
        world.registerDynamicSidezoneMouth(site.regionId, mouthDoodad, seed);
      }
    }
  }

  /** Furnish a freshly entered subterranean faction warren (`z = -1` / `z = -2`)
   *  with its Deep Hoard Vault `Chest` (carrying conserved `storedSpoils`!) and
   *  destructible `warren_shoring_prop` timbers! */
  furnishEnteredSubterraneanLair(world: World, parentRegionId: string, entranceKind: string, caveSeed?: number): void {
    const list = this.byRegion.get(parentRegionId);
    if (!list) return;
    const site = (caveSeed !== undefined
      ? list.find(s => !s.lairCollapsed && s.lairCaveSeed === caveSeed)
      : undefined)
      ?? list.find(s => s.lairEntranceKind === entranceKind && !s.lairCollapsed);
    if (!site) return;

    const rbox = world.activeRegionBox();
    const liveSeamless = world.seamlessSurfaceActive && !!world.seamless;
    if (!site.stashOpened) {
      const hoardPos = world.clampPos(vec(rbox.cx + 48, rbox.cy - 32), 20);
      if (!world.chests.some(c => c.settlementId === site.id && !c.opened)) {
        const hoardChest: Chest = {
          pos: hoardPos,
          kind: 'timed',
          mimic: false,
          opened: false,
          lockTime: 1.8,
          maxLock: 1.8,
          rarity: site.stage >= 4 ? 'rare' : 'magic',
          settlementId: site.id,
        };
        world.chests.push(hoardChest);
        if (liveSeamless) world.seamless!.tagObject(hoardChest, world.zone.id);
      }
    }

    const shoringWorks = site.works.filter(w => w.kind === 'warren_shoring_prop' && !w.destroyed);
    if (shoringWorks.length > 0 && !world.doodads.some(d => !d.gone && d.kind === 'warren_shoring_prop' && d.regionId === world.zone.id)) {
      const sw = shoringWorks[0];
      const meta = WORLD_WORK_META.warren_shoring_prop;
      const propPos = world.clampPos(vec(rbox.cx - 42, rbox.cy + 26), meta.radius + 4);
      const propDoodad: Doodad = {
        pos: vec(propPos.x, propPos.y),
        radius: meta.radius,
        kind: 'warren_shoring_prop',
        regionId: world.zone.id,
        curioNetId: `${world.zone.id}:interior_work:${sw.id}`,
      };
      world.doodads.push(propDoodad);
      if (liveSeamless) world.seamless!.tagObject(propDoodad, world.zone.id);
      world.markDoodadsChanged(propDoodad);
      if (!world.actors.some(a => !a.dead && a.worldWorkId === sw.id && a.homeRegionId === world.zone.id)) {
        const guard = world.createMonster(FIXTURE_IDS.door_timber, Math.max(1, world.zone.level), 'enemy');
        guard.pos = vec(propPos.x, propPos.y);
        guard.radius = meta.radius;
        guard.name = meta.label;
        guard.color = meta.color;
        guard.faction = site.faction;
        guard.worldWorkId = sw.id;
        guard.noBounty = true;
        guard.fromZoneGen = false;
        if (liveSeamless) guard.homeRegionId = world.zone.id;
        guard.life = Math.max(1, Math.max(30, guard.maxLife()) * sw.hpFrac);
        world.actors.push(guard);
      }
    }
  }

  /** Handle destruction of a physical `WorldWork` guard-body by the player or a rival faction!
   *  - Clears blocking doodad & walk-grid obstacle immediately.
   *  - Removes totem/pylon aura (`gnoll_bone_totem`, `bastion_ward_pylon`).
   *  - If `warren_shoring_prop` is smashed, collapses the settlement's subterranean
   *    lair entrance into `collapsed_warren_rubble` and seals warren reinforcements! */
  onWorkDestroyed(workId: string, world: World, _killer?: Actor): void {
    let ownerSite: WorldSettlementSite | undefined;
    let targetWork: WorldWorkRecord | undefined;
    for (const s of this.sites.values()) {
      const hit = s.works.find(w => w.id === workId);
      if (hit) { ownerSite = s; targetWork = hit; break; }
    }
    if (!ownerSite || !targetWork || targetWork.destroyed) return;

    targetWork.destroyed = true;
    targetWork.hpFrac = 0;

    const d = this.workDoodads.get(workId);
    if (d) {
      d.gone = true;
      const idx = world.doodads.indexOf(d);
      if (idx >= 0) world.doodads.splice(idx, 1);
      this.workDoodads.delete(workId);
      world.markDoodadsChanged(d);
    }

    if (targetWork.affordanceId !== undefined) {
      world.affordanceBoard().removeById(targetWork.affordanceId);
      targetWork.affordanceId = undefined;
    }

    // Reconcile totem/brazier aura immediately when a totem falls!
    if (targetWork.auraKind && targetWork.auraKind !== 'bastion_ward') {
      this.reconcileSiteAura(ownerSite, targetWork.auraKind, world);
    }

    world.flashes.push(combatCueFlash(targetWork.worldPos, 'ward_break', 48, 0, WORLD_WORK_META[targetWork.kind].color));

    // Bastion ward-pylon loss weakens the owning BastionSite!
    if (targetWork.kind === 'bastion_ward_pylon') {
      world.onBastionPylonDestroyed?.(ownerSite.regionId, targetWork.worldPos);
    }

    // Smashing a warren's shoring props collapses the subterranean mouth into rubble!
    if (targetWork.kind === 'warren_shoring_prop' && !ownerSite.lairCollapsed) {
      const remainingProps = ownerSite.works.filter(w => w.kind === 'warren_shoring_prop' && !w.destroyed).length;
      if (remainingProps === 0) {
        this.collapseSettlementLair(ownerSite, world);
      }
    }
  }

  /** Collapse a burrowed `goblin_warren_mouth` / `trog_underhall_maw` / `chitin_hive_sinkhole`
   *  into `collapsed_warren_rubble`, sealing the sidezone entrance and dropping salvage! */
  collapseSettlementLair(site: WorldSettlementSite, world: World): void {
    if (site.lairCollapsed) return;
    site.lairCollapsed = true;
    const mouth = this.lairDoodads.get(site.id);
    const off = site.lairLocalOffset ?? vec(18, -14);
    const fallbackWorld = this.resolveWorldPos(world, site.regionId, vec(site.localCenter.x + off.x, site.localCenter.y + off.y));
    const collapsePos = mouth ? vec(mouth.pos.x, mouth.pos.y) : fallbackWorld;

    if (mouth) {
      mouth.gone = true;
      const idx = world.doodads.indexOf(mouth);
      if (idx >= 0) world.doodads.splice(idx, 1);
      this.lairDoodads.delete(site.id);
      world.removeDynamicSidezoneMouth(mouth);
    }

    const isSurfaceHere = world.seamlessSurfaceActive && world.seamless
      ? (world.seamless.activeZ === 0 && world.seamless.isMounted(site.regionId))
      : (!world.inCave && world.zone?.id === site.regionId);
    if (isSurfaceHere) {
      const rubble: Doodad = {
        pos: world.clampPos(collapsePos, WORLD_WORK_META.collapsed_warren_rubble.radius),
        radius: WORLD_WORK_META.collapsed_warren_rubble.radius,
        kind: 'collapsed_warren_rubble',
        regionId: site.regionId,
        curioNetId: `${site.regionId}:rubble:${site.id}`,
      };
      world.doodads.push(rubble);
      if (world.seamlessSurfaceActive && world.seamless) {
        world.seamless.tagObject(rubble, site.regionId);
      }
      world.markDoodadsChanged(rubble);
      world.flashes.push(combatCueFlash(rubble.pos, 'ward_break', 76, 0, '#b89664'));
    }
  }

  /** Drain and spill all conserved `storedSpoils` from `site` when the player
   *  opens its surface `stash_chest` or subterranean Deep Hoard Vault `Chest`! */
  claimConservedSpoils(siteId: string): DropItem[] {
    const site = this.sites.get(siteId);
    if (!site) return [];
    site.stashOpened = true;
    if (site.storedSpoils.length === 0) return [];
    const out = [...site.storedSpoils];
    site.storedSpoils.length = 0;
    return out;
  }

  private reconcileSiteAura(
    site: WorldSettlementSite,
    auraKind: 'gnoll_bloodlust' | 'undead_blight',
    world: World,
  ): void {
    const key = `${site.id}:${auraKind}`;
    const src = `settlementAura:${key}`;
    const mods = auraKind === 'gnoll_bloodlust' ? GNOLL_TOTEM_AURA_MODS : UNDEAD_BRAZIER_AURA_MODS;
    const intactWorks = site.works.filter(w => !w.destroyed && w.auraKind === auraKind);
    let prev = this.activeTotemBuffed.get(key);

    if (intactWorks.length === 0) {
      if (prev) {
        for (const oldId of prev) {
          world.actorById(oldId)?.sheet.removeSource(src);
        }
        this.activeTotemBuffed.delete(key);
      }
      return;
    }

    if (!prev) {
      prev = new Set();
      this.activeTotemBuffed.set(key, prev);
    }
    const current = new Set<number>();
    for (let wi = 0; wi < intactWorks.length; wi++) {
      const w = intactWorks[wi];
      const near = world.actorsNear(w.worldPos.x, w.worldPos.y, 260, auraNearScratch);
      for (let ni = 0; ni < near.length; ni++) {
        const a = near[ni];
        if (a.dead || a.isMinion() || a.team !== 'enemy' || a.faction !== site.faction) continue;
        current.add(a.id);
        if (!prev.has(a.id)) a.sheet.setSource(src, mods);
        if (auraKind === 'gnoll_bloodlust') {
          const bl = a.drives.get('bloodlust') ?? 0;
          if (bl < 0.65) a.drives.set('bloodlust', Math.min(1, bl + 0.14));
        }
      }
    }
    for (const oldId of prev) {
      if (!current.has(oldId)) world.actorById(oldId)?.sheet.removeSource(src);
    }
    this.activeTotemBuffed.set(key, current);
  }

  /** Periodic 2 Hz update: maintains `gnoll_bone_totem` bloodlust auras and
   *  `undead_soul_brazier` blight wards on nearby allied kin (non-stacking per
   *  camp; multiple totems provide physical redundancy!). */
  update(world: World): void {
    if (world.scene) return;
    if (world.time - this.lastAuraTickAt < 0.5) return;
    this.lastAuraTickAt = world.time;

    for (const site of this.sites.values()) {
      const mounted = world.seamlessSurfaceActive && world.seamless
        ? (world.seamless.activeZ === 0 && world.seamless.isMounted(site.regionId))
        : (!world.inCave && world.zone?.id === site.regionId);
      if (!mounted) continue;

      if (site.works.some(w => w.auraKind === 'gnoll_bloodlust')) {
        this.reconcileSiteAura(site, 'gnoll_bloodlust', world);
      }
      if (site.works.some(w => w.auraKind === 'undead_blight')) {
        this.reconcileSiteAura(site, 'undead_blight', world);
      }
    }
  }

  /** Advance unmounted/offline regional entrenchment deterministically during LOD-2
   *  `WorldSim` ticks so settlements evolve organically while the player explores elsewhere! */
  advanceOfflineRegionLedger(
    regionId: string,
    dominantFaction: string | null,
    factionPower: number,
    stockpileDelta: number,
    world: World,
  ): void {
    if (!dominantFaction || factionPower < 45 || regionId === START_ZONE) return;
    const def = world.zoneMap[regionId];
    if (!def || def.kind === 'town' || def.objective.kind === 'safe' || def.special) return;
    const doc = settlementDoctrineForFaction(dominantFaction);
    if (!doc) return;

    let site = this.byRegion.get(regionId)?.find(s => s.faction === dominantFaction);
    if (!site && factionPower >= 58) {
      const anchor = vec(def.size.w * 0.52, def.size.h * 0.48);
      site = this.ensureSiteForFaction(world, regionId, dominantFaction, this.resolveWorldPos(world, regionId, anchor));
    }
    if (!site) return;

    site.stockpile += stockpileDelta;
    site.buildProgress += stockpileDelta * 0.65;
    if (doc.burrows) site.excavationProgress += stockpileDelta * 0.5;
    this.tryPromoteStage(site, world);
  }

  snapshot(): SavedSettlementSnapshot {
    const sites: SavedSettlementSnapshot['sites'] = [];
    for (const s of this.sites.values()) {
      sites.push({
        id: s.id,
        regionId: s.regionId,
        faction: s.faction,
        doctrineId: s.doctrineId,
        stage: s.stage,
        stockpile: s.stockpile,
        buildProgress: s.buildProgress,
        excavationProgress: s.excavationProgress,
        localCenter: { x: s.localCenter.x, y: s.localCenter.y },
        works: s.works.map(w => ({
          id: w.id,
          kind: w.kind,
          localOffset: { x: w.localOffset.x, y: w.localOffset.y },
          stageBuilt: w.stageBuilt,
          hpFrac: w.hpFrac,
          destroyed: w.destroyed,
          auraKind: w.auraKind,
        })),
        lairEntranceKind: s.lairEntranceKind,
        lairEntranceId: s.lairEntranceId,
        lairLocalOffset: s.lairLocalOffset ? { x: s.lairLocalOffset.x, y: s.lairLocalOffset.y } : undefined,
        ...(s.lairCaveSeed !== undefined ? { lairCaveSeed: s.lairCaveSeed } : {}),
        lairCollapsed: s.lairCollapsed,
        deepVaultExcavated: s.deepVaultExcavated,
        stashOpened: s.stashOpened,
        ...(s.storedSpoils.length > 0 ? {
          storedSpoils: JSON.parse(JSON.stringify(s.storedSpoils.map(it =>
            it.kind === 'skill'
              ? { kind: 'gem' as const, gem: packSkillGemPayload(it.inst), locked: it.inst.locked }
              : it.kind === 'support'
                ? { kind: 'gem' as const, gem: packSupportGemPayload(it.gem), locked: it.gem.locked }
                : it))),
        } : {}),
        smokeIntensity: s.smokeIntensity,
      });
    }
    return { sites };
  }

  restore(raw: unknown, world: World): void {
    this.clear();
    if (!raw || typeof raw !== 'object') return;
    const rows = (raw as Partial<SavedSettlementSnapshot>).sites;
    if (!Array.isArray(rows)) return;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r || typeof r.id !== 'string' || typeof r.regionId !== 'string' || typeof r.faction !== 'string') continue;
      const doc = SETTLEMENT_DOCTRINES[r.doctrineId] ?? settlementDoctrineForFaction(r.faction);
      if (!doc) continue;
      const stage = (r.stage >= 1 && r.stage <= 4 ? r.stage : 1) as SettlementStage;
      const lc = vec(Number(r.localCenter?.x) || 600, Number(r.localCenter?.y) || 500);
      const site: WorldSettlementSite = {
        id: r.id,
        regionId: r.regionId,
        faction: r.faction,
        doctrineId: doc.id,
        stage,
        stockpile: Math.max(0, Number(r.stockpile) || 0),
        buildProgress: Math.max(0, Number(r.buildProgress) || 0),
        excavationProgress: Math.max(0, Number(r.excavationProgress) || 0),
        localCenter: lc,
        center: this.resolveWorldPos(world, r.regionId, lc),
        works: Array.isArray(r.works)
          ? r.works.map(w => ({
              id: w.id,
              settlementId: r.id,
              regionId: r.regionId,
              kind: w.kind in WORLD_WORK_META ? w.kind : 'goblin_scrap_barricade',
              localOffset: vec(Number(w.localOffset?.x) || 0, Number(w.localOffset?.y) || 0),
              worldPos: this.resolveWorldPos(world, r.regionId, vec(lc.x + (Number(w.localOffset?.x) || 0), lc.y + (Number(w.localOffset?.y) || 0))),
              stageBuilt: (w.stageBuilt >= 1 && w.stageBuilt <= 4 ? w.stageBuilt : 1) as SettlementStage,
              hpFrac: clamp(Number(w.hpFrac) || 1, 0, 1),
              destroyed: !!w.destroyed,
              auraKind: w.auraKind,
            }))
          : [],
        lairEntranceKind: doc.burrows ? (r.lairEntranceKind ?? doc.lairEntranceKind) : undefined,
        lairEntranceId: doc.burrows ? r.lairEntranceId : undefined,
        lairLocalOffset: r.lairLocalOffset ? vec(Number(r.lairLocalOffset.x) || 18, Number(r.lairLocalOffset.y) || -14) : undefined,
        ...(r.lairCaveSeed !== undefined ? { lairCaveSeed: Number(r.lairCaveSeed) >>> 0 } : {}),
        lairCollapsed: !!r.lairCollapsed,
        deepVaultExcavated: !!r.deepVaultExcavated,
        stashOpened: !!r.stashOpened,
        storedSpoils: Array.isArray(r.storedSpoils)
          ? r.storedSpoils.flatMap((it): DropItem[] => {
              if (!it || typeof it !== 'object') return [];
              try {
                if (it.kind === 'gem') {
                  const wrapper = { gem: it.gem, locked: it.locked } as ItemInstance;
                  if (it.gem?.kind === 'skill') {
                    const inst = skillOfGemItem(wrapper);
                    return inst ? [{ kind: 'skill', inst }] : [];
                  }
                  if (it.gem?.kind === 'support') {
                    const gem = supportOfGemItem(wrapper);
                    return gem ? [{ kind: 'support', gem }] : [];
                  }
                  return [];
                }
                if (it.kind === 'gear') {
                  const gear = rebuildAnyItem(it.item);
                  return gear ? [{ kind: 'gear', item: gear }] : [];
                }
                if (it.kind === 'vestige' && VESTIGES[it.id] && it.count > 0) return [it];
                if (it.kind === 'essence' && ESSENCES[it.essence] && it.count > 0) return [it];
                if (it.kind === 'abilityEssence' && Number.isFinite(it.tier) && it.tier >= 1 && it.count > 0) return [it];
              } catch {
                // Ignore malformed saved spoils gracefully.
              }
              return [];
            })
          : [],
        smokeIntensity: Number(r.smokeIntensity) || doc.stages[stage - 1].smokeIntensity,
        createdAt: 0,
        lastUpdatedAt: 0,
      };
      this.sites.set(site.id, site);
      const bucket = this.byRegion.get(site.regionId);
      if (bucket) bucket.push(site);
      else this.byRegion.set(site.regionId, [site]);
    }
  }
}
