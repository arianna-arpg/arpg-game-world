// ---------------------------------------------------------------------------
// SYSTEMIC BASTION WARDS & SIEGE LIFECYCLE — `src/world/bastions.ts`
//
// Replaces hardcoded permanent town invulnerability with a faction-agnostic
// `BastionSite` runtime (`ownerFaction: 'freehold' | 'crusade' | 'player' | ...`),
// laying the exact architectural foundation for future Player Base Building:
//
//   - Normal beasts and lone raiding packs bounce off a Bastion's active Ward
//     (`wardIntegrity > 0`, `wardRegenPerSec` effortlessly out-healing stray
//     brushes).
//   - An unchecked Stage-4 hostile Siege Host (or Radiant siege sappers
//     attacking physical `bastion_ward_pylon`s) drains `wardIntegrity`:
//       `warded` (>= 75%) -> `strained` (40–75%) -> `besieged` (< 40%) -> `overrun` (0%).
//   - Transform, Never Soft-Lock Law:
//       When `state === 'overrun'`, the Sanctuary ward collapses so raiders can
//       occupy the town, while vendors & townsfolk evacuate intact to a
//       **Refugee Caravan** camp in the nearest safe neighbor region!
//       Clearing occupying enemies and dwelling near the Hearth-Stone
//       (`rekindleHearth`) liberates the Bastion, restores `wardIntegrity`,
//       and returns all townsfolk home with zero progression soft-lock.
// ---------------------------------------------------------------------------

import { clamp, dist, vec, type Vec2 } from '../core/math';
import { MONSTERS } from '../data/monsters';
import { START_ZONE } from '../data/zones';
import type { Actor } from '../engine/actor';
import { combatCueFlash } from '../engine/combatCues';
import type { World } from '../engine/world';
import type { WorldSettlementSite } from './settlements';

export type BastionWardState = 'warded' | 'strained' | 'besieged' | 'overrun';

export interface BastionSite {
  id: string;
  regionId: string;
  name: string;
  ownerFaction: string;
  isPlayerBastion: boolean;
  localHearthPos?: Vec2;
  hearthPos: Vec2;
  wardIntegrity: number;
  wardMax: number;
  wardRegenPerSec: number;
  pylonsIntact: number;
  pylonsMax: number;
  garrisonStrength: number;
  state: BastionWardState;
  occupierFaction?: string;
  refugeeCaravanActive: boolean;
  refugeeCaravanRegionId?: string;
  refugeeCaravanPos?: Vec2;
  hearthRekindleProgress: number;
  lastSiegeHitAt: number;
}

export interface SavedBastionSnapshot {
  sites: {
    id: string;
    regionId: string;
    name: string;
    ownerFaction: string;
    isPlayerBastion: boolean;
    localHearthPos?: Vec2;
    hearthPos: Vec2;
    wardIntegrity: number;
    wardMax: number;
    wardRegenPerSec: number;
    pylonsIntact: number;
    pylonsMax: number;
    garrisonStrength: number;
    state: BastionWardState;
    occupierFaction?: string;
    refugeeCaravanActive: boolean;
    refugeeCaravanRegionId?: string;
    hearthRekindleProgress: number;
  }[];
}

export const BASTION_CFG = {
  lastlightWardMax: 100,
  lastlightRegenPerSec: 1.4,
  siegeGraceBeforeRegenSec: 4.5,
  pylonBreakDrain: 24,
  hearthRekindleRadiusPx: 145,
  hearthRekindleSec: 2.5,
  strainedFrac: 0.75,
  besiegedFrac: 0.4,
} as const;

function isHostileBastionOccupier(f: Actor, world: World): boolean {
  if (f.dead || f.team !== 'enemy' || f.passive || f.doorId || f.worldWorkId || f.invulnerable || f.fromFieldCurio) {
    return false;
  }
  if (world.isAmbientTag(f.tag)) return false;
  const def = f.defId ? MONSTERS[f.defId] : undefined;
  if (def && (def.immortal || def.passive || def.noObjective || def.npcRole)) {
    return false;
  }
  return true;
}

const bastionNearScratch: Actor[] = [];

export class BastionManager {
  private readonly byRegion = new Map<string, BastionSite>();

  clear(): void {
    this.byRegion.clear();
  }

  all(): IterableIterator<BastionSite> {
    return this.byRegion.values();
  }

  forRegion(regionId: string): BastionSite | undefined {
    return this.byRegion.get(regionId);
  }

  /** Register or ensure a BastionSite (Lastlight at boot, Freehold/Crusade
   *  Stage 2–4 settlements, or future Player Homesteads via `isPlayerBastion: true`). */
  registerBastion(spec: {
    regionId: string;
    name: string;
    ownerFaction: string;
    hearthPos: Vec2;
    localHearthPos?: Vec2;
    wardMax?: number;
    wardRegenPerSec?: number;
    pylonsMax?: number;
    garrisonStrength?: number;
    isPlayerBastion?: boolean;
  }): BastionSite {
    const existing = this.byRegion.get(spec.regionId);
    if (existing) {
      existing.hearthPos = vec(spec.hearthPos.x, spec.hearthPos.y);
      if (spec.localHearthPos) {
        existing.localHearthPos = vec(spec.localHearthPos.x, spec.localHearthPos.y);
      }
      if (spec.pylonsMax !== undefined && spec.pylonsMax > existing.pylonsMax) {
        const diff = spec.pylonsMax - existing.pylonsMax;
        existing.pylonsMax = spec.pylonsMax;
        existing.pylonsIntact = Math.min(existing.pylonsMax, existing.pylonsIntact + diff);
      }
      return existing;
    }

    const wardMax = spec.wardMax ?? BASTION_CFG.lastlightWardMax;
    const pylonsMax = spec.pylonsMax ?? 3;
    const site: BastionSite = {
      id: `bastion:${spec.regionId}`,
      regionId: spec.regionId,
      name: spec.name,
      ownerFaction: spec.ownerFaction,
      isPlayerBastion: !!spec.isPlayerBastion,
      ...(spec.localHearthPos ? { localHearthPos: vec(spec.localHearthPos.x, spec.localHearthPos.y) } : {}),
      hearthPos: vec(spec.hearthPos.x, spec.hearthPos.y),
      wardIntegrity: wardMax,
      wardMax,
      wardRegenPerSec: spec.wardRegenPerSec ?? BASTION_CFG.lastlightRegenPerSec,
      pylonsIntact: pylonsMax,
      pylonsMax,
      garrisonStrength: spec.garrisonStrength ?? 100,
      state: 'warded',
      refugeeCaravanActive: false,
      hearthRekindleProgress: 0,
      lastSiegeHitAt: -999,
    };
    this.byRegion.set(spec.regionId, site);
    return site;
  }

  /** Future Player Base-Building entry point: mounts a player-owned Homestead
   *  on the exact same `BastionSite` ward & siege runtime with zero engine rewrite! */
  registerPlayerHomestead(regionId: string, name: string, hearthPos: Vec2, pylons = 2): BastionSite {
    return this.registerBastion({
      regionId,
      name,
      ownerFaction: 'player',
      hearthPos,
      wardMax: 80 + pylons * 20,
      wardRegenPerSec: 1.1,
      pylonsMax: pylons,
      garrisonStrength: 60,
      isPlayerBastion: true,
    });
  }

  ensureLastlightBastion(world: World): BastionSite {
    const def = world.zoneMap[START_ZONE];
    const localHearth = vec(730, 630); // Lastlight's `plaza_square` hearth centerpiece
    const onDiscreteSurface = !world.seamlessSurfaceActive
      && !world.inCave
      && !world.zone?.special
      && (world.zone?.dimension ?? 'surface') === 'surface'
      && world.zone?.id === START_ZONE;
    const surfaceWorldHearth = world.seamlessSurfaceActive && world.seamless
      ? world.seamless.toSurfaceWorld(START_ZONE, localHearth)
      : onDiscreteSurface
        ? localHearth
        : (this.byRegion.get(START_ZONE)?.hearthPos ?? localHearth);
    const site = this.registerBastion({
      regionId: START_ZONE,
      name: def?.name ?? 'Lastlight',
      ownerFaction: 'freehold',
      hearthPos: surfaceWorldHearth,
      localHearthPos: localHearth,
      wardMax: BASTION_CFG.lastlightWardMax,
      wardRegenPerSec: BASTION_CFG.lastlightRegenPerSec,
      pylonsMax: 3,
      garrisonStrength: 100,
    });

    // Ensure physical `ward_pylon` affordances stand outside Lastlight's gates on `z = 0` so
    // Stage-4 Siege Hosts have tangible ward-stones to assail and defenders can rally!
    const isSurfaceMounted = world.seamlessSurfaceActive && world.seamless
      ? (world.seamless.activeZ === 0 && world.seamless.isMounted(START_ZONE))
      : onDiscreteSurface;
    if (isSurfaceMounted && site.pylonsIntact > 0) {
      const board = world.affordanceBoard(0);
      const box = world.seamlessSurfaceActive && world.seamless
        ? world.seamless.surfaceSeatOf(START_ZONE)
        : undefined;
      const ox = box?.originPx.x ?? 0;
      const oy = box?.originPx.y ?? 0;
      const w = box?.w ?? (def?.size.w ?? 1400);
      const h = box?.h ?? (def?.size.h ?? 1000);
      const pad = world.seamlessSurfaceActive ? 36 : -36;
      const gatePylons = [
        vec(ox + w + pad, oy + h * 0.5),
        vec(ox + w * 0.5, oy - pad),
        vec(ox + w * 0.5, oy + h + pad),
      ];
      for (let i = 0; i < Math.min(site.pylonsIntact, gatePylons.length); i++) {
        board.register({
          sourceKey: `${site.id}:gate_pylon:${i}`,
          kind: 'ward_pylon',
          pos: gatePylons[i],
          regionId: START_ZONE,
          faction: site.ownerFaction,
          radius: 26,
          capacity: 3,
          charges: 99,
          maxCharges: 99,
          createdAt: world.time,
        });
      }
    }
    return site;
  }

  syncFromSettlement(site: WorldSettlementSite): BastionSite {
    const pylons = Math.max(1, site.works.filter(w => w.kind === 'bastion_ward_pylon' && !w.destroyed).length);
    return this.registerBastion({
      regionId: site.regionId,
      name: `Bastion (${site.regionId})`,
      ownerFaction: site.faction,
      hearthPos: site.center,
      localHearthPos: site.localCenter,
      wardMax: 60 + site.stage * 20,
      wardRegenPerSec: 0.9 + site.stage * 0.2,
      pylonsMax: pylons,
      garrisonStrength: 50 + site.stage * 20,
    });
  }

  /** Is `regionId`'s Sanctuary Ward currently standing and repelling normal hostiles? */
  isSanctuaryWarded(regionId: string): boolean {
    const site = this.byRegion.get(regionId);
    if (!site) return true; // default safe fallback for unregistered refuge islands
    return site.state !== 'overrun' && site.wardIntegrity > 0;
  }

  private recomputeState(site: BastionSite, world: World, attackerFaction?: string): void {
    const frac = site.wardMax > 0 ? site.wardIntegrity / site.wardMax : 0;
    if (site.wardIntegrity <= 0) {
      const newlyOverrun = site.state !== 'overrun';
      site.wardIntegrity = 0;
      site.state = 'overrun';
      site.occupierFaction = attackerFaction ?? site.occupierFaction ?? 'bandit';
      if (newlyOverrun) {
        this.evacuateToRefugeeCaravan(site, world);
      }
      return;
    }
    if (frac < BASTION_CFG.besiegedFrac) site.state = 'besieged';
    else if (frac < BASTION_CFG.strainedFrac) site.state = 'strained';
    else site.state = 'warded';
  }

  private evacuateToRefugeeCaravan(site: BastionSite, world: World): void {
    site.refugeeCaravanActive = true;
    site.hearthRekindleProgress = 0;
    const def = world.zoneMap[site.regionId];
    let safeNeighborId: string | undefined;
    if (def) {
      for (let i = 0; i < def.exits.length; i++) {
        const to = def.exits[i].to;
        if (to && to !== '?' && world.zoneMap[to]) {
          safeNeighborId = to;
          break;
        }
      }
    }
    site.refugeeCaravanRegionId = safeNeighborId ?? 'crossroads';
    const nbDef = world.zoneMap[site.refugeeCaravanRegionId];
    const localCamp = vec((nbDef?.size.w ?? 1600) * 0.25, (nbDef?.size.h ?? 1200) * 0.5);
    site.refugeeCaravanPos = world.seamlessSurfaceActive && world.seamless
      ? world.seamless.toSurfaceWorld(site.refugeeCaravanRegionId, localCamp)
      : localCamp;
    const siteVisibleHere = world.seamlessSurfaceActive && world.seamless
      ? (world.seamless.activeZ === 0 && world.seamless.isMounted(site.regionId))
      : (!world.inCave && !world.zone?.special && (world.zone?.dimension ?? 'surface') === 'surface' && world.zone?.id === site.regionId);
    if (siteVisibleHere) {
      world.flashes.push(combatCueFlash(site.hearthPos, 'ward_break', 120, 0, '#ff6848'));
    }
  }

  /** Apply concentrated Siege Host pressure against a Bastion's ward.
   *  Normal lone stragglers deal zero siege drain; only Stage-4 Siege Hosts or
   *  pylon-sabotage sappers overwhelm `wardRegenPerSec`! */
  applySiegePressure(
    regionId: string,
    amount: number,
    attackerFaction: string,
    world: World,
    atPos?: Vec2,
  ): BastionSite | undefined {
    const site = this.byRegion.get(regionId);
    if (!site || amount <= 0) return site;
    site.lastSiegeHitAt = world.time;
    const pylonShield = 1 + site.pylonsIntact * 0.15;
    const drain = amount / pylonShield;
    site.wardIntegrity = Math.max(0, site.wardIntegrity - drain);
    if (atPos) {
      world.flashes.push(combatCueFlash(atPos, 'ward_break', 44, 0, '#7ed8f0'));
    }
    this.recomputeState(site, world, attackerFaction);
    return site;
  }

  onPylonDestroyed(regionId: string, world: World, atPos?: Vec2): void {
    const site = this.byRegion.get(regionId);
    if (!site) return;
    site.pylonsIntact = Math.max(0, site.pylonsIntact - 1);
    this.applySiegePressure(regionId, BASTION_CFG.pylonBreakDrain, site.occupierFaction ?? 'goblin', world, atPos);
  }

  /** Liberate an overrun Bastion by clearing occupying enemies around its Hearth-Stone
   *  and dwelling beside the hearth (or calling `liberateBastion` directly).
   *  Restores Sanctuary Ward protection and brings the Refugee Caravan home! */
  liberateBastion(regionId: string, world: World): boolean {
    const site = this.byRegion.get(regionId);
    if (!site || site.state !== 'overrun') return false;

    site.wardIntegrity = Math.max(site.wardMax * 0.68, 50);
    site.pylonsIntact = Math.max(1, site.pylonsIntact);
    site.state = 'strained';
    site.occupierFaction = undefined;
    site.refugeeCaravanActive = false;
    site.refugeeCaravanRegionId = undefined;
    site.refugeeCaravanPos = undefined;
    site.hearthRekindleProgress = 0;
    this.recomputeState(site, world);

    // Expel or fell any lingering hostile occupiers inside the rekindled Sanctuary!
    const box = world.seamlessSurfaceActive && world.seamless
      ? world.seamless.seatOf(regionId)
      : undefined;
    for (let i = 0; i < world.actors.length; i++) {
      const a = world.actors[i];
      if (!isHostileBastionOccupier(a, world)) continue;
      const inBastion = box
        ? (a.pos.x >= box.originPx.x && a.pos.x <= box.originPx.x + box.w
          && a.pos.y >= box.originPx.y && a.pos.y <= box.originPx.y + box.h)
        : world.zone?.id === regionId;
      if (inBastion) {
        a.aiMoraleUntil = world.time + 5.0;
      }
    }

    world.flashes.push(combatCueFlash(site.hearthPos, 'ward_break', 135, 0, '#ffe394'));
    return true;
  }

  /** Per-tick regeneration & Hearth-Stone liberation dwell check! */
  update(world: World, dt: number): void {
    if (world.scene) return;
    const onDiscreteSurface = !world.inCave
      && !world.zone?.special
      && (world.zone?.dimension ?? 'surface') === 'surface'
      && !!world.zoneMap[world.zone?.id ?? ''];
    if (world.seamlessSurfaceActive || (onDiscreteSurface && world.zone?.id === START_ZONE)) {
      this.ensureLastlightBastion(world);
    }

    for (const site of this.byRegion.values()) {
      if (site.localHearthPos && world.seamlessSurfaceActive && world.seamless) {
        if (world.seamless.surfaceSeatOf(site.regionId)) {
          site.hearthPos = world.seamless.toSurfaceWorld(site.regionId, site.localHearthPos);
        }
      }
      if (site.state === 'overrun') {
        const sitePresentHere = world.seamlessSurfaceActive && world.seamless
          ? (world.seamless.activeZ === 0 && world.seamless.isMounted(site.regionId))
          : (onDiscreteSurface && world.zone?.id === site.regionId);
        if (!sitePresentHere) continue;
        // Check if a living player hero stands near the Hearth-Stone with nearby occupiers cleared!
        let heroNear = false;
        for (let si = 0; si < world.seats.length; si++) {
          const hero = world.seats[si].actor;
          if (!hero.dead && !hero.downed && (hero.tier ?? 0) === 0
            && dist(hero.pos, site.hearthPos) <= BASTION_CFG.hearthRekindleRadiusPx) {
            heroNear = true;
            break;
          }
        }
        if (heroNear) {
          const foes = world.actorsNear(site.hearthPos.x, site.hearthPos.y, 260, bastionNearScratch);
          let contested = false;
          for (let fi = 0; fi < foes.length; fi++) {
            const f = foes[fi];
            if (isHostileBastionOccupier(f, world)) {
              contested = true;
              break;
            }
          }
          if (!contested) {
            site.hearthRekindleProgress += dt;
            if (site.hearthRekindleProgress >= BASTION_CFG.hearthRekindleSec) {
              this.liberateBastion(site.regionId, world);
            }
          }
        } else if (site.hearthRekindleProgress > 0) {
          site.hearthRekindleProgress = Math.max(0, site.hearthRekindleProgress - dt * 0.5);
        }
        continue;
      }

      // Regenerate Ward Integrity when not under active Siege Host bombardment!
      if (site.wardIntegrity < site.wardMax
        && world.time - site.lastSiegeHitAt >= BASTION_CFG.siegeGraceBeforeRegenSec) {
        const pylonMul = site.pylonsMax > 0 ? (0.35 + 0.65 * (site.pylonsIntact / site.pylonsMax)) : 1;
        site.wardIntegrity = Math.min(
          site.wardMax,
          site.wardIntegrity + site.wardRegenPerSec * pylonMul * dt,
        );
        this.recomputeState(site, world);
      }
    }
  }

  snapshot(): SavedBastionSnapshot {
    const sites: SavedBastionSnapshot['sites'] = [];
    for (const s of this.byRegion.values()) {
      sites.push({
        id: s.id,
        regionId: s.regionId,
        name: s.name,
        ownerFaction: s.ownerFaction,
        isPlayerBastion: s.isPlayerBastion,
        ...(s.localHearthPos ? { localHearthPos: { x: s.localHearthPos.x, y: s.localHearthPos.y } } : {}),
        hearthPos: { x: s.hearthPos.x, y: s.hearthPos.y },
        wardIntegrity: s.wardIntegrity,
        wardMax: s.wardMax,
        wardRegenPerSec: s.wardRegenPerSec,
        pylonsIntact: s.pylonsIntact,
        pylonsMax: s.pylonsMax,
        garrisonStrength: s.garrisonStrength,
        state: s.state,
        occupierFaction: s.occupierFaction,
        refugeeCaravanActive: s.refugeeCaravanActive,
        refugeeCaravanRegionId: s.refugeeCaravanRegionId,
        hearthRekindleProgress: s.hearthRekindleProgress,
      });
    }
    return { sites };
  }

  restore(raw: unknown): void {
    this.clear();
    if (!raw || typeof raw !== 'object') return;
    const rows = (raw as Partial<SavedBastionSnapshot>).sites;
    if (!Array.isArray(rows)) return;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r || typeof r.regionId !== 'string') continue;
      const wardMax = Math.max(10, Number(r.wardMax) || 100);
      const wardIntegrity = clamp(Number(r.wardIntegrity) ?? wardMax, 0, wardMax);
      this.byRegion.set(r.regionId, {
        id: r.id || `bastion:${r.regionId}`,
        regionId: r.regionId,
        name: r.name || r.regionId,
        ownerFaction: r.ownerFaction || 'freehold',
        isPlayerBastion: !!r.isPlayerBastion,
        ...(r.localHearthPos ? { localHearthPos: vec(Number(r.localHearthPos.x) || 730, Number(r.localHearthPos.y) || 630) } : {}),
        hearthPos: vec(Number(r.hearthPos?.x) || 730, Number(r.hearthPos?.y) || 630),
        wardIntegrity,
        wardMax,
        wardRegenPerSec: Math.max(0.1, Number(r.wardRegenPerSec) || BASTION_CFG.lastlightRegenPerSec),
        pylonsIntact: Math.max(0, Number(r.pylonsIntact) || 0),
        pylonsMax: Math.max(1, Number(r.pylonsMax) || 3),
        garrisonStrength: Math.max(0, Number(r.garrisonStrength) || 100),
        state: r.state === 'overrun' || wardIntegrity <= 0
          ? 'overrun'
          : r.state === 'besieged' || r.state === 'strained'
            ? r.state
            : 'warded',
        occupierFaction: r.occupierFaction,
        refugeeCaravanActive: !!r.refugeeCaravanActive,
        refugeeCaravanRegionId: r.refugeeCaravanRegionId,
        hearthRekindleProgress: Math.max(0, Number(r.hearthRekindleProgress) || 0),
        lastSiegeHitAt: -999,
      });
    }
  }
}
