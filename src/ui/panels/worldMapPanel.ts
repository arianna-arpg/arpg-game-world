import { mixHex } from '../../core/math';
import { questRewardHtml, questImbueHtml } from '../questRewards';
import { hydrateAbilityIcons } from '../../render/abilityArtwork';
import { MONSTERS } from '../../data/monsters';
import { uiPressHeld } from '../uiPressGuard';
import { CLASSES } from '../../data/classes';
import { VOCATIONS } from '../../data/vocations';
import { BIOMES, biomeOf } from '../../world/biomes';
import { boundaryGateOf } from '../../data/boundaryGates';
import { dimensionDef } from '../../world/dimensions';
import { collectMarkers } from '../../world/mapMarkers';
import { mapBearingsSvg } from '../mapBearings';
import { zoneInfoFor, type ZoneInfoEntry } from '../../world/zoneInfo';
import type { World } from '../../engine/world';
import { HOLD_CLASSES } from '../../data/harborholds';
import { isVaultAvailable } from '../../meta/account';
import { shroudedClassUnlocks, classRumorRead } from '../../meta/unlocks';
import { resolveBindTokens } from '../../meta/settings';
import { QUEST_CATEGORY_COLORS, type QuestCategory } from '../../quests/types';
import { objectiveRead, objectiveSeals, type ZoneDef } from '../../data/zones';
import { underSpanPolicyOf } from '../../data/underspans';
import { zoneKindOf } from '../../data/zoneKinds';
import { esc } from '../dom';
import { attachPanZoom, clampZoom, PANZOOM_DEFAULTS } from '../panzoom';
import { ATLAS_LAYER_CHIPS, MAP_CFG } from '../mapConfig';
import { explorationMapBounds, mapViewport, mapZoomLimits, mapZoomLabel } from '../mapViewport';
import { atlasChart, atlasKeep, atlasRaster, atlasRevision, type AtlasChartInput, type AtlasRaster, type AtlasWorkerSpec } from '../atlasPaint';
import { MAP_LENS } from '../mapLens';
import { ATLAS_CFG, climateWords, featuresAt, featuresInRect } from '../../world/atlas';
import { CLIMATE_CFG, climateAt } from '../../world/climate';
import { elevationAt, riverPathsInRect } from '../../world/relief';
import { tierMapTell, tierMapTint } from './sharedFormatters';
import { livingWorldMapSignature, renderLivingWorldMapRingsSvg } from '../../world/livingWorldCartography';
import type { UI } from '../panels';

/** Open the map panel on a tab — showing that tab already, close it (the
 *  menu's toggle grammar); showing the other, switch. */
export function openMapTab(this: UI, tab: 'map' | 'quests'): void {
  if (this.mapOpen && this.mapTab === tab) { this.toggleMap(); return; }
  this.mapTab = tab;
  if (this.mapOpen) this.refreshMap(); else this.toggleMap();
}

export function showQuestReward(this: UI): void {
  this.mapTab = 'quests';
  if (this.mapOpen) this.refreshMap(); else this.toggleMap();
}

// -------------------------------------------------------------- world map

export function toggleMap(this: UI, seatId = this.localSeatId() ?? ''): void {
  // The map's page id follows the tab it would open on (the journal is
  // its own menu row) — THE PANEL SEAL reads the same ids the tray does.
  if (!this.mapOpen && this.pageSealed(this.mapTab === 'quests' ? 'journal' : 'map', this.getWorld().localSeat)) return;
  if (this.inventoryPages.isIndependent('passives', seatId)) {
    this.closeTree();
    if (this.mapOpen) return;
  }
  this.mapOpen = !this.mapOpen;
  this.worldMap.classList.toggle('hidden', !this.mapOpen);
  // The hover/pin selection is per-viewing — start each open on the current zone.
  this.hoveredZone = null;
  this.pinnedZone = null;
  // Open on the dimension you STAND IN (standing in hell, see hell) — tabs
  // still flip freely once open; only the opening snaps.
  if (this.mapOpen) this.mapDimension = this.getWorld().zone.dimension ?? 'surface';
  if (this.mapOpen) this.refreshMap();
}

// (The Holdfast toll menu retired: an essence toll pays directly on the
// keeper dwell — the prompt over the keeper advertises the ask, and the
// zone-info panel prices sealed gates. No bargain surface to manage.)

export function isMapGestureHeld(this: UI): boolean {
  return this.mapDragging || this.mapWashDragging || uiPressHeld(this.worldMap);
}

/** State signature for LiveRefreshGuard's 0.5s periodic map/journal poll. */
export function mapLiveSignature(this: UI, world: World): string {
  const s = this.getSettings();
  let layersOff = '';
  for (const id of this.mapLayersOff) layersOff += id + ',';
  let quests = '';
  if (this.mapTab === 'quests') {
    const log = world.questLog();
    quests = `${log.active.length}/${log.completed.length}:`;
    for (let i = 0; i < log.active.length; i++) {
      const q = log.active[i];
      quests += `${q.id}:${q.standing}:${q.line}:${q.ask ?? ''}:${q.target ?? ''};`;
    }
  } else {
    quests = `${world.completedQuests.size}:${world.bountyHands?.length ?? 0}`;
  }
  return [
    this.mapTab,
    this.mapDimension,
    Math.floor(world.time / 5),
    world.zone.id,
    Object.keys(world.zoneMap).length,
    world.discoveredDimensions.size,
    world.visited.size,
    world.surveyed.size,
    world.discoveredWaypoints.size,
    this.hoveredZone ?? '',
    this.pinnedZone ?? '',
    Math.round(this.mapZoom * 1000),
    Math.round(this.mapPan.x * 10),
    Math.round(this.mapPan.y * 10),
    layersOff,
    s.mapChart,
    s.mapLabels,
    Math.round(s.mapWash * 100),
    MAP_LENS.omniscient ? 1 : 0,
    MAP_LENS.cursorRead ? 1 : 0,
    atlasRevision(),
    world.completedObjectives.size,
    world.completedQuests.size,
    world.account.deaths?.length ?? 0,
    world.charDeaths?.length ?? 0,
    world.odyssey.status(),
    world.odyssey.clues().length,
    world.reliquaryLesson() ? 1 : 0,
    world.seamlessSurfaceActive && world.seamless
      ? `${world.seamless.activeZ}:${seamlessOffSurfaceHost(world)?.id ?? ''}`
      : '',
    livingWorldMapSignature(world),
    quests,
  ].join('|');
}

function renderLiveHeroPin(this: UI, liveHeroG: SVGGElement, world: World): void {
  const isSurfaceDim = (this.mapDimension ?? (world.zone.dimension ?? 'surface')) === 'surface';
  const showLive = isSurfaceDim && ((world.seamlessSurfaceActive && !!world.seamless) || world.hasClientSeamlessSurface);
  if (!showLive) {
    this.setPanelHtml(liveHeroG, '');
    return;
  }
  const mapHero = this.panelSeat(this.worldMap)?.actor ?? world.player;
  const lp = world.seamlessSurfaceActive && world.seamless
    ? world.seamless.liveMapPos(mapHero.pos)
    : world.clientLiveMapPos(mapHero.pos);
  const cx = lp.x.toFixed(1), cy = lp.y.toFixed(1);
  const az = world.seamlessSurfaceActive && world.seamless ? world.seamless.activeZ : (world.clientPlaneZ ?? 0);
  if (az < 0) {
    this.setPanelHtml(liveHeroG,
      `<circle cx="${cx}" cy="${cy}" r="7.2" fill="#204858" fill-opacity="0.28" stroke="#7ad4e8" stroke-opacity="0.82" stroke-width="1.2" stroke-dasharray="2.4 1.8"/>`
      + `<circle cx="${cx}" cy="${cy}" r="2.8" fill="#b8f2ff" stroke="#102430" stroke-width="1.1"/>`);
  } else if (az > 0) {
    this.setPanelHtml(liveHeroG,
      `<circle cx="${cx}" cy="${cy}" r="7.0" fill="#ffd700" fill-opacity="0.22" stroke="#ffe39f" stroke-opacity="0.85" stroke-width="1.2"/>`
      + `<circle cx="${cx}" cy="${cy}" r="2.9" fill="#fff8d6" stroke="#2c2008" stroke-width="1.1"/>`);
  } else {
    this.setPanelHtml(liveHeroG,
      `<circle cx="${cx}" cy="${cy}" r="6.5" fill="#ffd700" fill-opacity="0.22" stroke="#ffd700" stroke-opacity="0.55" stroke-width="1"/>`
      + `<circle cx="${cx}" cy="${cy}" r="2.8" fill="#fff2b2" stroke="#2c2008" stroke-width="1.1"/>`);
  }
}

/** Lightweight 2Hz live hero pin + status clock update on the World Map without
 *  rebuilding `world.sim.mapLayers()` or `#map-under`/`#map-over` SVG DOM! */
export function syncMapHeroPinAndStatus(this: UI, world: World): void {
  if (!this.mapOpen || this.mapTab !== 'map') return;
  if (this.mapDragging || this.mapWashDragging || uiPressHeld(this.worldMap)) return;
  const svg = this.worldMap.querySelector<SVGSVGElement>('#world-map-svg');
  if (!svg) return;
  const seamlessOffSurface = !!(world.seamlessSurfaceActive && world.seamless && world.seamless.activeZ !== 0);
  const overHostDef = seamlessOffSurface ? seamlessOffSurfaceHost(world) : null;
  const statusEl = this.worldMap.querySelector('#map-status');
  if (statusEl) {
    const stratumPrefix = seamlessOffSurface && world.seamless
      ? `${world.zone.name} (${world.seamless.activeZ < 0
        ? `Stratum ${world.seamless.activeZ}${overHostDef ? ` · Beneath ${overHostDef.name}` : ''}`
        : `Upper Floor +${world.seamless.activeZ}${overHostDef ? ` · Above ${overHostDef.name}` : ''}`}) · `
      : '';
    const nextText = stratumPrefix + world.sim.hudLine(overHostDef ?? world.zone, world.time);
    if (statusEl.textContent !== nextText) statusEl.textContent = nextText;
  }
  const liveHeroG = svg.querySelector<SVGGElement>('#map-live-hero');
  if (liveHeroG) renderLiveHeroPin.call(this, liveHeroG, world);
  syncMapBearings.call(this, svg);
}

export function refreshMap(this: UI): void {
  if (!this.mapOpen) return;
  // The 0.5s auto-refresh must NOT tear out the SVG mid drag-pan (it would kill
  // the gesture and misfire the pin guard) — skip the rebuild while dragging; the
  // selection/box don't change during a pan anyway. Same courtesy for the wash
  // slider: a rebuild would replace the very element under the pointer. And the
  // same courtesy for ANY held press (THE PRESS GUARD) — a rebuild between a
  // tab's mousedown and mouseup swallows the click ("dimension tabs need two
  // clicks"); deliberate refreshes fire on click, after release, unharmed.
  if (this.mapDragging || this.mapWashDragging || uiPressHeld(this.worldMap)) return;
  const world = this.getWorld();
  if (this.mapTab === 'quests') { renderQuestsTab.call(this, world); return; }
  const visited = world.visited;
  // ONE DIMENSION PER VIEW: the map shows the active dimension's worldmass;
  // the tabs (below) flip between discovered ones. If the run hasn't
  // breached the shown dimension anymore (new run), snap back to surface.
  if (!world.discoveredDimensions.has(this.mapDimension)) this.mapDimension = 'surface';
  const dim = this.mapDimension;
  const inDim = (z: ZoneDef): boolean => (z.dimension ?? 'surface') === dim;
  const zones = Object.values(world.zoneMap).filter(inDim);
  // THE PAINTED CHART (Settings.mapChart): the atlas raster stands in for the
  // flat biome wash, and roads wear a halo so they read on any ground.
  const painted = this.getSettings().mapChart === 'painted';
  // THE KNOWLEDGE LAW's one read for the chart (World.visible: walked, beside
  // walked ground, surveyed, told, heard of) — or THE DEV LENS, which sees all.
  const lens = MAP_LENS;
  const labelMode = this.getSettings().mapLabels;
  const seamlessOffSurface = !!(world.seamlessSurfaceActive && world.seamless && world.seamless.activeZ !== 0);
  const overHostDef = seamlessOffSurfaceHost(world);
  let graphHash = 0x811c9dc5;
  for (let zi = 0; zi < zones.length; zi++) {
    const z = zones[zi];
    graphHash ^= (Math.round(z.map.x * 4) << 12) ^ Math.round(z.map.y * 4);
    graphHash = Math.imul(graphHash, 0x01000193);
    graphHash ^= (z.veiled ? 17 : 3) ^ (z.exits.length << 4) ^ ((z.searoutes?.length ?? 0) << 10) ^ ((z.underways?.length ?? 0) << 15);
    graphHash = Math.imul(graphHash, 0x01000193);
    if (z.harborhold) {
      graphHash ^= z.harborhold.state.charCodeAt(0) ^ (z.harborhold.prosperity << 8);
      graphHash = Math.imul(graphHash, 0x01000193);
    }
    if (z.complex?.bountyPassage) {
      graphHash ^= z.complex.bountyPassage.opened ? 97 : 41;
      graphHash = Math.imul(graphHash, 0x01000193);
    }
    for (let ei = 0; ei < z.exits.length; ei++) {
      const e = z.exits[ei];
      const locked = e.lock ? (world.sim.holdfastField?.isLocked(z.id, e.lock) ? 1 : 0) : 0;
      graphHash ^= (e.to.length << 2) ^ locked ^ (e.to.charCodeAt(0) || 0);
      graphHash = Math.imul(graphHash, 0x01000193);
    }
  }
  const graphCacheKey = `${dim}|${painted ? 1 : 0}|${labelMode}|${lens.omniscient ? 1 : 0}|${world.zone.id}|${overHostDef?.id ?? ''}|${world.seamless?.activeZ ?? 0}|${this.pinnedZone ?? ''}|${zones.length}|${visited.size}|${world.surveyed.size}|${world.discoveredWaypoints.size}|${world.completedObjectives.size}|${graphHash >>> 0}`;

  let visibleSet: Set<string>;
  let edgesAndStubs = '';
  let nodes = '';
  let cards = '';
  let veilClip = '';
  let shown: ZoneDef[];
  let known: ZoneDef[];
  const graphHit = this.mapGraphCache !== null
    && this.mapGraphCache.world === world
    && this.mapGraphCache.key === graphCacheKey;

  if (graphHit) {
    const g = this.mapGraphCache!;
    visibleSet = g.visibleSet;
    edgesAndStubs = g.edgesAndStubs;
    nodes = g.nodes;
    cards = g.cards;
    veilClip = g.veilClip;
    shown = g.shown;
    known = g.known;
  } else {
  visibleSet = new Set<string>();
  for (const z of zones) {
    if (lens.omniscient || world.visible(z)) visibleSet.add(z.id);
  }
  const seen = (z: ZoneDef): boolean => visibleSet.has(z.id);
  const STUB_DIR = { n: { x: 0, y: -42 }, s: { x: 0, y: 42 }, e: { x: 46, y: 0 }, w: { x: -46, y: 0 } };

  // Roads between zones (each connection drawn once). Routes out of
  // unvisited territory stay dim — you know a road exists, not where it leads.
  // BERTH SNAP (ZoneDef.berths — one zone, several mouths): an edge meets a
  // many-mouthed zone at its NEAREST anchor (primary node or berth), so a
  // long zone's roads land at their true geography instead of converging
  // on one dot. Zones without berths resolve to their node untouched.
  const anchorOf = (za: ZoneDef, toward: { x: number; y: number }): { x: number; y: number } => {
    let ax = za.map.x, ay = za.map.y;
    let bd = (toward.x - ax) ** 2 + (toward.y - ay) ** 2;
    for (const p of za.berths ?? []) {
      const d = (toward.x - p.x) ** 2 + (toward.y - p.y) ** 2;
      if (d < bd) { bd = d; ax = p.x; ay = p.y; }
    }
    return { x: ax, y: ay };
  };
  const drawn = new Set<string>();
  let edges = '';
  let stubs = '';
  for (const z of zones) {
    for (const e of z.exits) {
      if (e.to === '?') {
        // A frontier nobody has stepped through yet.
        if (!visited.has(z.id)) continue;
        const sx = z.map.x + STUB_DIR[e.side].x;
        const sy = z.map.y + STUB_DIR[e.side].y;
        stubs += `
          <line x1="${z.map.x}" y1="${z.map.y}" x2="${sx}" y2="${sy}"
            stroke="#3a3a4e" stroke-width="2" stroke-dasharray="3 5"/>
          <circle cx="${sx}" cy="${sy}" r="6" fill="#1c1c26" stroke="#4a4a5e" stroke-width="1.5"/>
          <text x="${sx}" y="${sy + 3.5}" text-anchor="middle" font-size="9" fill="#8a8678">?</text>`;
        continue;
      }
      const b = world.zoneMap[e.to];
      if (!b) continue;
      if (!inDim(b)) continue; // a cross-dimension edge (the hellgate's way home) draws in neither view
      // BOTH ends must be visible: a road drawn into a veiled node would
      // leak the forechart's ahead-minted ground (a line to blank map is a
      // coordinate spoiler). Fully-fogged pairs never drew anyway.
      if (!seen(z) || !seen(b)) continue;
      const key = z.id < e.to ? z.id + '|' + e.to : e.to + '|' + z.id;
      if (drawn.has(key)) continue;
      drawn.add(key);
      const known = visited.has(z.id) || visited.has(e.to);
      const za = anchorOf(z, b.map), bb = anchorOf(b, z.map);
      // A road touching a LANES-kinded zone (data/zoneKinds.ts — the
      // inland sea) is a water crossing: it wears the sea-lane stroke,
      // not the land road's, so the chart reads the ferry's ways exactly
      // like the surface's naval lanes.
      const laneKind = zoneKindOf(z)?.lanes ?? zoneKindOf(b)?.lanes;
      if (laneKind) {
        edges += `<line x1="${za.x}" y1="${za.y}" x2="${bb.x}" y2="${bb.y}"
          stroke="${laneKind.color ?? '#4a8ac8'}" stroke-width="2" stroke-dasharray="6 5" stroke-opacity="${known ? 0.8 : 0.45}"/>`;
        continue;
      }
      // A road crossing an ENCLAVE biome's wall wears the gate's accent —
      // the map telegraphs "that way lies the Durance" the same way the
      // portal itself does (derived inline: both endpoint defs are in hand).
      const enGate = (BIOMES[b.biome ?? '']?.enclave && !BIOMES[z.biome ?? '']?.enclave)
        ? BIOMES[b.biome ?? '']?.enclave
        : (BIOMES[z.biome ?? '']?.enclave && !BIOMES[b.biome ?? '']?.enclave)
          ? BIOMES[z.biome ?? '']?.enclave : undefined;
      const enAccent = enGate ? boundaryGateOf(enGate.gate)?.accent : undefined;
      const revEx = b.exits.find(x => x.to === z.id);
      const holdfastLocked = !!(e.lock && world.sim.holdfastField?.isLocked(z.id, e.lock))
        || !!(revEx?.lock && world.sim.holdfastField?.isLocked(b.id, revEx.lock));
      const holdfastEdge = holdfastLocked || !!z.pocket || !!b.pocket;
      const bpOnZ = z.complex?.bountyPassage?.to === b.id ? z.complex.bountyPassage : undefined;
      const bpOnB = b.complex?.bountyPassage?.to === z.id ? b.complex.bountyPassage : undefined;
      const bp = bpOnZ ?? bpOnB;
      const bpLocked = !!bp && !bp.opened;
      const harborLocked = (e.lock === 'harborhold' && !!z.harborhold && z.harborhold.state !== 'open')
        || (revEx?.lock === 'harborhold' && !!b.harborhold && b.harborhold.state !== 'open');
      const roadBarred = holdfastLocked || bpLocked || harborLocked;
      const roadUnbarredGate = !roadBarred && (holdfastEdge || !!bp);
      const roadStroke = roadBarred && known
        ? '#c4863c'
        : (enAccent && known ? enAccent : known ? '#5a5a72' : '#2c2c3a');
      if (painted) edges += `<line x1="${za.x}" y1="${za.y}" x2="${bb.x}" y2="${bb.y}" stroke="#0b0b12" stroke-width="4.4" stroke-opacity="0.5"/>`;
      edges += `<line x1="${za.x}" y1="${za.y}" x2="${bb.x}" y2="${bb.y}"
        stroke="${roadStroke}" stroke-width="${(enAccent || roadBarred) && known ? 2.6 : 2}"
        ${known ? (roadBarred ? 'stroke-dasharray="5 3"' : '') : 'stroke-dasharray="4 5"'}${enAccent && known && !roadBarred ? ' stroke-opacity="0.75"' : ''}/>`;
      if (known && (roadBarred || roadUnbarredGate)) {
        const mx = ((za.x + bb.x) * 0.5).toFixed(1);
        const my = ((za.y + bb.y) * 0.5).toFixed(1);
        const mxN = (za.x + bb.x) * 0.5;
        const myN = (za.y + bb.y) * 0.5;
        if (roadBarred) {
          edges += `<g class="map-gate-badge" data-gate="barred" pointer-events="none">`
            + `<circle cx="${mx}" cy="${my}" r="5.6" fill="#141118" stroke="#e29b46" stroke-width="1.4"/>`
            + `<line x1="${(mxN - 2.3).toFixed(1)}" y1="${(myN - 2.8).toFixed(1)}" x2="${(mxN - 2.3).toFixed(1)}" y2="${(myN + 2.8).toFixed(1)}" stroke="#f0b868" stroke-width="1.1"/>`
            + `<line x1="${mx}" y1="${(myN - 3.1).toFixed(1)}" x2="${mx}" y2="${(myN + 3.1).toFixed(1)}" stroke="#f0b868" stroke-width="1.1"/>`
            + `<line x1="${(mxN + 2.3).toFixed(1)}" y1="${(myN - 2.8).toFixed(1)}" x2="${(mxN + 2.3).toFixed(1)}" y2="${(myN + 2.8).toFixed(1)}" stroke="#f0b868" stroke-width="1.1"/>`
            + `<line x1="${(mxN - 3.2).toFixed(1)}" y1="${my}" x2="${(mxN + 3.2).toFixed(1)}" y2="${my}" stroke="#e29b46" stroke-width="1.1"/></g>`;
        } else {
          edges += `<g class="map-gate-badge" data-gate="open" pointer-events="none" opacity="0.82">`
            + `<circle cx="${mx}" cy="${my}" r="5.0" fill="#111816" stroke="#6ec89b" stroke-width="1.2"/>`
            + `<line x1="${(mxN - 2.5).toFixed(1)}" y1="${(myN - 2.4).toFixed(1)}" x2="${(mxN - 2.5).toFixed(1)}" y2="${(myN + 2.4).toFixed(1)}" stroke="#8fe0b6" stroke-width="1.2"/>`
            + `<line x1="${(mxN + 2.5).toFixed(1)}" y1="${(myN - 2.4).toFixed(1)}" x2="${(mxN + 2.5).toFixed(1)}" y2="${(myN + 2.4).toFixed(1)}" stroke="#8fe0b6" stroke-width="1.2"/></g>`;
        }
      }
    }
    // SEA LANES: crossings you have sailed (searoutes, recorded on landing)
    // — a dashed blue arc over the water, the naval half of the road graph.
    for (const to of z.searoutes ?? []) {
      const b = world.zoneMap[to];
      if (!b || !inDim(b)) continue;
      // Same veil law as the roads: a lane to a veiled harbor is the
      // HARBOR's knowledge (the Sail menu lists it), never the map's.
      if (!seen(z) || !seen(b)) continue;
      const key = 'sea:' + (z.id < to ? z.id + '|' + to : to + '|' + z.id);
      if (drawn.has(key)) continue;
      drawn.add(key);
      const za = anchorOf(z, b.map), bb = anchorOf(b, z.map);
      edges += `<line x1="${za.x}" y1="${za.y}" x2="${bb.x}" y2="${bb.y}"
        stroke="#4a8ac8" stroke-width="2" stroke-dasharray="6 5" stroke-opacity="0.8"/>`;
    }
    // THE UNDER-ROADS (ZoneDef.underways — the rooted web): a spanning
    // under-zone joins these nodes BELOW the surface — a DOTTED stroke in
    // the country's OWN voice (underSpanPolicyOf(z.biome).omen.color, the
    // omen fabric's exact read: members are same-biome by the pass's law,
    // so either end names the row) — the garden's warm root-tan, the lych
    // way's bone-pale. A row without a voice (or no row — a grandfathered
    // edge) keeps the classic root-brown byte-exact, distinct from every
    // surface face (and from the sea lane's long dash) either way. The
    // veil law holds twice over: a far mouth still veiled draws nothing,
    // and the key prefix keeps an under-road from collapsing into a
    // surface road between the same pair.
    for (const u of z.underways ?? []) {
      const b = world.zoneMap[u.to];
      if (!b || !inDim(b)) continue;
      if (!seen(z) || !seen(b)) continue;
      const key = 'ug:' + (z.id < u.to ? z.id + '|' + u.to : u.to + '|' + z.id);
      if (drawn.has(key)) continue;
      drawn.add(key);
      const za = anchorOf(z, b.map), bb = anchorOf(b, z.map);
      const voice = underSpanPolicyOf(z.biome ?? '')?.omen?.color ?? '#7a5a38';
      edges += `<line x1="${za.x}" y1="${za.y}" x2="${bb.x}" y2="${bb.y}"
        stroke="${voice}" stroke-width="2" stroke-dasharray="2 4" stroke-opacity="0.75"/>`;
    }
  }

  // THE INTERACTIVITY CONTRACT (ui/mapConfig.ts): only zone GEOMETRY answers
  // the cursor — the disc, the waypoint diamond, and their invisible hit
  // halos. Every OTHER layer rides pointer-transparent groups at the
  // assembly below, and the map carries NO native <title> tooltips — an
  // icon's words live in the ZONE PANE (zoneInfo) instead, so a badge can
  // never intercept or flicker a hover, and a label can never steal a
  // neighbor's waypoint click (the clustered-map dead-waypoint bug). NAME
  // CARDS render as a separate top layer and obey the player's
  // Settings.mapLabels mode ('hover' = rise under the cursor; 'always' = the
  // classic full chart) — except pinLabel kinds (data/zoneKinds.ts — towns),
  // the pinned zone, and the zone you stand in, whose cards stay FIXED on.
  for (const z of zones) {
    if (!seen(z)) continue; // THE KNOWLEDGE LAW (World.visible) — or the dev lens
    const known = visited.has(z.id);
    // RECON INTEL (world.surveyed — a survey spire's pulse): ground you know
    // OF but haven't walked. Reads like charted terrain (real name, biome,
    // level) at a scouting remove — washed fill, a dashed rim in the
    // spire's tint — so the flare visibly buys you the lay of the land.
    const scouted = !known && (world.surveyed.has(z.id) || lens.omniscient);
    const current = world.zone.id === z.id;
    const stratumHost = !current && seamlessOffSurface && overHostDef?.id === z.id;
    const wp = world.discoveredWaypoints.has(z.id);
    const canTravel = wp && !current;
    // Charted ground reads as its biome (a terrain map); the faction washes
    // from the sim sit on top, so you see both the land and who holds it.
    const bi = known || scouted ? biomeOf(z) : null;
    const tierTintBase = known || scouted ? (bi?.mapColor ?? z.theme.accent) : '#26262e';
    // THE TIER TINT (tierMapTint above): stacked ground shades its whole
    // disc — a summit lifts toward the crown's pale, a drained city sinks
    // toward the dark — through the SAME fog gate as the tell below.
    // Storyless ground keeps its fill byte-identical (the helper returns
    // the input string untouched).
    const fill = tierMapTint(z, known || scouted, tierTintBase);
    // ZONE-KIND identity (data/zoneKinds.ts — the town's ring + glyph). Fog
    // gates it exactly like the name: an unvisited minted town keeps its secret.
    const kd = known || scouted ? zoneKindOf(z) : undefined;
    const lvText = z.objective.kind === 'waves' && z.objective.waves === 0
      ? 'endless waves' : `monster lv ${z.level}`;
    const sub = kd ? `${kd.label}${kd.subLabel ? ` — ${kd.subLabel}` : ''}${kd.keepLevel ? ` · ${lvText}` : ''}`
      : bi ? `${bi.label} · ${lvText}` : lvText;
    // Each node is one <g data-zone> so a delegated hover handler can identify
    // the zone with no geometry math (the browser hit-tests the SVG for us); the
    // existing .wp-node click + the drag-guard still target the inner elements.
    const pinned = this.pinnedZone === z.id;
    const r = current ? 13 : 10;
    const travelAttrs = canTravel ? ` class="wp-node" data-wp="${z.id}" style="cursor:var(--cursor-point, pointer)"` : '';
    // THE TIER TELL (tierMapTell above — ZoneDef.tiers distilled): multi-
    // story ground wears UNDER-DISCS peeking below the node, one per extra
    // story — solid rims for 'open' exposure (both layers visible: buttes,
    // summits), dashed for 'covered' (sewer ducts, stacked floors) — laid
    // BEFORE the main disc so only the lower crescents show. Same fog gate
    // as the fill and the kind glyph; pointer-transparent and <title>-free
    // like every other badge (THE INTERACTIVITY CONTRACT above), so the
    // node's hit shape never grows.
    const tt = tierMapTell(z, known || scouted);
    let tierMark = '';
    if (tt) {
      const underFill = bi ? mixHex(bi.mapColor, '#000000', 0.45) : '#1c1c26';
      for (let i = tt.floors - 1; i >= 1; i--) {
        tierMark += `<circle cx="${z.map.x}" cy="${z.map.y + i * 3.2}" r="${r}"
        fill="${underFill}" fill-opacity="${known ? 0.85 : 0.55}" stroke="${tt.tint}" stroke-width="1.4"
        ${tt.mark === 'covered' ? 'stroke-dasharray="2.6 2.2" ' : ''}pointer-events="none"/>`;
      }
    }
    // A FIELD zone renders like any other node: ONE circle, centred on the region (its
    // def.map is the blob centre). The region BOUNDS live on def.field but are NOT drawn —
    // the player understands a Field is a single zone, and the bbox stays available as the
    // Field's spatial "event node" (a stormfront / incursion can later target/show over it).
    nodes += `<g data-zone="${z.id}" style="cursor:var(--cursor-help, help)">
      <circle cx="${z.map.x}" cy="${z.map.y}" r="${MAP_CFG.nodeHitR}" fill="none" pointer-events="all"${travelAttrs}/>${tierMark}
      <circle cx="${z.map.x}" cy="${z.map.y}" r="${r}"
        fill="${fill}" fill-opacity="${known ? 0.85 : scouted ? 0.55 : 1}"
        stroke="${pinned ? '#5ad8d8' : current ? '#ffd700' : known ? '#d8d4c8' : scouted ? '#8fd4ff' : '#4a4a5e'}"
        stroke-width="${pinned ? 3 : current ? 3 : 1.5}" ${scouted ? 'stroke-dasharray="3 3"' : ''}${travelAttrs}/>
      ${kd?.ring ? `<circle cx="${z.map.x}" cy="${z.map.y}" r="${r + (kd.ring.gap ?? 3.5)}" fill="none"
        stroke="${kd.ring.color}" stroke-width="${kd.ring.width ?? 1.6}" pointer-events="none"/>` : ''}
      ${kd?.glyph ? `<text x="${z.map.x}" y="${(z.map.y + (kd.glyph.dy ?? 3.5)).toFixed(1)}" text-anchor="middle"
        font-size="${kd.glyph.size ?? 10}" fill="${kd.glyph.color}" pointer-events="none">${kd.glyph.char}</text>` : ''}
      ${wp ? `<rect x="${z.map.x - 16.5}" y="${z.map.y - 16.5}" width="9" height="9"
        fill="#5ad8d8" transform="rotate(45 ${z.map.x - 12} ${z.map.y - 12})"${travelAttrs}/>
      <circle cx="${z.map.x - 12}" cy="${z.map.y - 12}" r="${MAP_CFG.wpHitR}" fill="none" pointer-events="all"${travelAttrs}/>` : ''}
      ${z.port ? `<text x="${z.map.x + 14}" y="${z.map.y - 10}" text-anchor="middle"
        font-size="11" fill="#9ad0e8" pointer-events="none">⚓</text>` : ''}
      ${stratumHost ? `<circle cx="${z.map.x}" cy="${z.map.y}" r="${r + 4.5}" fill="none"
        stroke="${world.seamless!.activeZ < 0 ? '#7ad4e8' : '#ffe39f'}" stroke-width="1.6" stroke-dasharray="3 2.5" pointer-events="none"/>` : ''}
      ${current ? `<text x="${z.map.x}" y="${z.map.y - 18}" text-anchor="middle"
        font-size="9" fill="#ffd700" pointer-events="none">YOU ARE HERE</text>`
        : stratumHost ? `<text x="${z.map.x}" y="${z.map.y - 18}" text-anchor="middle"
        font-size="8.5" fill="${world.seamless!.activeZ < 0 ? '#7ad4e8' : '#ffe39f'}" pointer-events="none">${world.seamless!.activeZ < 0 ? 'BELOW HERE' : 'ABOVE HERE'}</text>` : ''}</g>`;

    // BERTHS (ZoneDef.berths): the zone's other MOUTHS — small discs of
    // the SAME zone at their true chart positions (the river's landings
    // along its ribbon). Same data-zone id, so hover/click/travel behave
    // exactly like the node; one sitting on the primary node is skipped.
    for (const p of z.berths ?? []) {
      if (Math.hypot(p.x - z.map.x, p.y - z.map.y) < 26) continue;
      nodes += `<g data-zone="${z.id}" style="cursor:var(--cursor-help, help)">
        <circle cx="${p.x}" cy="${p.y}" r="${MAP_CFG.nodeHitR * 0.7}" fill="none" pointer-events="all"${travelAttrs}/>
        <circle cx="${p.x}" cy="${p.y}" r="5.5" fill="${fill}" fill-opacity="${known ? 0.8 : scouted ? 0.5 : 0.9}"
          stroke="${kd?.ring?.color ?? (known ? '#d8d4c8' : '#4a4a5e')}" stroke-width="1.3"${travelAttrs}/></g>`;
    }

    // The NAME CARD: fixed (always-mode / pinLabel kind / pinned / you-are-
    // here), else hover-revealed by wireMapControls flipping `display` — no
    // rebuild on hover. A BACKDROP makes a card a card (hover tooltips, the
    // pin, towns); blanket always-mode labels stay bare text — the classic
    // chart, minus its hitboxes.
    const name = known || scouted ? z.name : '???';
    const fixed = labelMode === 'always' || !!kd?.pinLabel || pinned || current || stratumHost;
    const backdrop = labelMode !== 'always' || pinned || !!kd?.pinLabel;
    const showSub = known || scouted;
    const C = MAP_CFG.card;
    const cw = Math.max(name.length * C.charW, (showSub ? sub.length : 0) * C.subCharW) + C.padX * 2;
    cards += `<g class="zone-card" data-zl="${z.id}"${fixed ? ' data-fixed="1"' : ''}
      ${fixed ? '' : 'display="none"'} pointer-events="none">
      ${backdrop ? `<rect x="${(z.map.x - cw / 2).toFixed(1)}" y="${z.map.y + C.top}" width="${cw.toFixed(1)}"
        height="${showSub ? C.hWithSub : C.h}" rx="${C.rx}" fill="${C.fill}"
        stroke="${kd?.ring?.color ?? C.stroke}" stroke-width="1"/>` : ''}
      <text x="${z.map.x}" y="${z.map.y + 26}" text-anchor="middle"
        font-size="11" fill="${kd?.labelColor ?? (known ? '#d8d4c8' : scouted ? '#a8c4d8' : '#55555f')}">${esc(name)}</text>
      ${showSub ? `<text x="${z.map.x}" y="${z.map.y + 38}" text-anchor="middle"
        font-size="9" fill="${kd ? kd.labelColor ?? '#8a8678' : bi ? bi.mapColor : '#8a8678'}">${esc(sub)}</text>` : ''}</g>`;
  }
  edgesAndStubs = edges + stubs;
  shown = zones.filter(z => visibleSet.has(z.id));
  known = zones.filter(z => visited.has(z.id) && (z.dimension ?? 'surface') === dim);
  const veilR = ATLAS_CFG.reveal.radius + ATLAS_CFG.reveal.feather;
  veilClip = '';
  if (!lens.omniscient) {
    for (const z of shown) {
      veilClip += `<circle cx="${z.map.x}" cy="${z.map.y}" r="${veilR}"/>`;
      for (const b of z.berths ?? []) veilClip += `<circle cx="${b.x}" cy="${b.y}" r="${veilR}"/>`;
    }
  }
  this.mapGraphCache = {
    world,
    key: graphCacheKey,
    edgesAndStubs,
    nodes,
    cards,
    veilClip,
    shown,
    known,
    visibleSet,
  };
  }
  const seen = (z: ZoneDef): boolean => visibleSet.has(z.id);

  // World-sim overlays: drifting weather fronts and faction territory.
  // Washes sit under the roads/nodes; contest badges ride on top. Territory
  // only paints ground you've charted; the sky (weather) drifts everywhere.
  // SURFACE ONLY: the world-sim doesn't govern other dimensions (hell zones
  // never seed it — see chartFrontier), so its fronts/territory/biome wash
  // must not drift over the underworld tab.
  const hiddenLayers = new Set(this.mapLayersOff);
  if (painted) hiddenLayers.add('biomefield');
  const allLayers = world.sim.mapLayers(known, dim, hiddenLayers);
  // The painted chart IS the biome layer: the flat wash + its river threads
  // stand down under it (their chip too); the atlas chips take their place.
  const chipLayers = painted ? allLayers.filter(l => l.id !== 'biomefield') : allLayers;
  const layers = chipLayers.filter(l => !this.mapLayersOff.has(l.id));
  // WASH INTENSITY (Settings.mapWash — rails in MAP_CFG.wash): every overlay
  // WASH rides one alpha-slope filter, so the territory gradient can be
  // dimmed for a clean chart or CRANKED to read a warfront's exact reach
  // (the QA dial that ships). Badges/sigils/markers (the over layers) never
  // scale. Always mounted (slope 1 = the authored look) so the slider
  // live-tunes the standing SVG without a rebuild under the pointer.
  const washMul = this.getSettings().mapWash;
  const simUnder = `<defs><filter id="map-wash-fx"><feComponentTransfer>`
    + `<feFuncA type="linear" slope="${washMul.toFixed(2)}"/></feComponentTransfer></filter></defs>`
    + `<g filter="url(#map-wash-fx)">${layers.map(l => l.under).join('')}</g>`;
  const simOver = layers.map(l => l.over).join('')
    + (dim === 'surface' ? renderLivingWorldMapRingsSvg(world, known) : '');

  // NON-SURFACE SUBSTRATE WASH: another dimension's map paints its OWN biome
  // palette over the visible box (hell reads as rift/volcanic/flesh ground).
  // The SURFACE needs nothing here — its biome-field sim overlay paints land
  // AND the imposed OCEAN biome in one wash (the sea is a biome, not an
  // overlay stacked on a land heat-map).
  let ocean = '';
  // The painted chart rides the ATLAS LAYER (synced in place by syncAtlas —
  // never part of this html); the classic non-surface wash stays here.
  if (!painted && dim !== 'surface') {
    const xs0 = zones.filter(z => seen(z)).map(z => z.map.x);
    const ys0 = zones.filter(z => seen(z)).map(z => z.map.y);
    if (xs0.length) {
      const pad = 320;
      const spanW = Math.max(...xs0) - Math.min(...xs0) + pad * 2;
      const spanH = Math.max(...ys0) - Math.min(...ys0) + pad * 2;
      // The step climbs a LADDER (130 × 2^k, ≤ ~4096 cells) so a run that
      // charts far and wide coarsens the wash instead of growing the sweep
      // unbounded — and, unlike a continuous formula, the lattice holds
      // PERFECTLY STILL between doublings (origins snap below): charting new
      // ground only adds rows/columns, it never re-tiles the whole wash.
      let step = 130;
      while (spanW / step > 64 || spanH / step > 64) step *= 2;
      // Snap the origin to the step lattice: growth only ADDS rows/columns,
      // so existing rects (and the cache key) hold still between charts.
      const ox0 = Math.floor((Math.min(...xs0) - pad) / step) * step;
      const oy0 = Math.floor((Math.min(...ys0) - pad) / step) * step;
      const ox1 = Math.max(...xs0) + pad, oy1 = Math.max(...ys0) + pad;
      // The dimension field is PURE per seed — the wash changes only when the
      // box (or tab) does, yet refreshMap rebuilds twice a second. Cache on
      // the box; seed in the key because a Start New Game re-rolls the world
      // while this Panels instance (and its cache) lives on.
      const key = `${dim},${world.sim.biomeField.fieldSeed},${ox0},${oy0},${ox1.toFixed(0)},${oy1.toFixed(0)},${step}`;
      if (this.oceanCache?.key === key) {
        ocean = this.oceanCache.svg;
      } else {
        for (let y = oy0; y <= oy1; y += step) {
          for (let x = ox0; x <= ox1; x += step) {
            const info = BIOMES[world.dimensionBiomeAtMap(dim, { x: x + step / 2, y: y + step / 2 })];
            if (!info) continue;
            // Honor the per-biome wash lever (surface parity): a course-
            // painted artery pops against the palette wash instead of every
            // biome flattening to one hardcoded opacity.
            ocean += `<rect x="${x}" y="${y}" width="${step}" height="${step}" fill="${info.mapColor}" opacity="${(info.washOpacity ?? 0.12).toFixed(2)}"/>`;
          }
        }
        this.oceanCache = { key, svg: ocean };
      }
    }
  }

  // MAP MARKERS: one generic pass over every registered source (quest "?",
  // corpse skull, …). 'charted' markers gate on a visited anchor (no spoilers);
  // 'always' markers (the quest target) pierce the fog. Adding a marker is a
  // registerMarkerSource() call — no edit here. Anchors on a zone node, or a
  // raw coordinate when the target isn't yet a charted node.
  // Markers are PAINT (the interactivity contract — ui/mapConfig.ts): the
  // whole layer renders inside a pointer-transparent group below, so a badge
  // on a zone passes hover/click/travel straight through to the node
  // geometry beneath it, and its words (title/detail) reach the player
  // through the ZONE PANE's marker fold (world/zoneInfo.ts) — never a
  // native tooltip fighting the hover card.
  this.mapBearings = [];
  this.mapMarkersByZone.clear();
  this.mapMarkersSynced = true;
  for (const m of collectMarkers(world)) {
    if (m.zoneId) {
      let bucket = this.mapMarkersByZone.get(m.zoneId);
      if (!bucket) { bucket = []; this.mapMarkersByZone.set(m.zoneId, bucket); }
      bucket.push(m);
    }
    const node = m.zoneId ? world.zoneMap[m.zoneId] : undefined;
    if ((node?.dimension ?? m.dimension ?? 'surface') !== dim) continue;
    if (m.fog === 'charted' && (!node || !visited.has(node.id))) continue;
    const at = node?.map ?? m.coord;
    if (!at) continue;
    this.mapBearings.push({ marker: m, ...at, unknown: !lens.omniscient && (node ? !seen(node) : !m.knownPosition) });
  }

  const home = zones.find(z => visited.has(z.id))?.map ?? { x: 0, y: 0 };
  const nextBox = explorationMapBounds(zones, visited, world.surveyed, home, lens.omniscient);
  if (lens.omniscient) for (const l of layers) for (const p of l.extent) {
    const maxX = Math.max(nextBox.minX + nextBox.w, p.x + 95);
    const maxY = Math.max(nextBox.minY + nextBox.h, p.y + 85);
    nextBox.minX = Math.min(nextBox.minX, p.x - 95); nextBox.minY = Math.min(nextBox.minY, p.y - 80);
    nextBox.w = maxX - nextBox.minX; nextBox.h = maxY - nextBox.minY;
  }
  if (this.mapBox.w > 1 && this.mapBoxDimension === dim) {
    this.mapPan.x += this.mapBox.minX + this.mapBox.w / 2 - (nextBox.minX + nextBox.w / 2);
    this.mapPan.y += this.mapBox.minY + this.mapBox.h / 2 - (nextBox.minY + nextBox.h / 2);
  } else this.mapPan = { x: 0, y: 0 };
  this.mapBox = nextBox;
  this.mapBoxDimension = dim;

  // Preserve side-box scroll when its live contents change.
  const prevAsideScroll = this.worldMap.querySelector<HTMLElement>('#map-aside')?.scrollTop ?? 0;
  // The SVG ASSEMBLY enforces the interactivity contract STRUCTURALLY: every
  // layer but the nodes rides a pointer-events:none group (under: ocean/
  // washes/roads/stubs; over: markers/overlay badges/name cards). Paint
  // order is unchanged — but no overlay layer, shipped or future, can ever
  // hit-test over a zone or pop a native tooltip, with zero per-overlay
  // audits (an overlay-authored <title> inside a transparent group is inert
  // markup: no hit target, no tooltip).
  const html = `
    ${this.closeGlyphHtml()}<h2>World Map
      <span style="float:right;color:#8a8678;font-size:11px;font-weight:normal">
        <span class="map-zoom-grp">
          <button class="map-zoom" data-mz="out" title="zoom out">−</button>
          <button class="map-zoom" data-mz="reset" title="reset zoom">100%</button>
          <button class="map-zoom" data-mz="in" title="zoom in">＋</button>
        </span>
        &nbsp; <span id="map-charted"></span> charted · <span style="color:#5ad8d8">◆</span> = travel</span></h2>
    <div id="map-tabs"></div>
    <div style="font-size:11px;color:#9ab0c8;margin:-4px 0 6px 0"><span id="map-status"></span>
      <span style="color:#6a6a78"> · scroll to zoom, drag to pan · hover a zone, click to pin</span></div>
    <div id="map-chips"></div>
    <div id="map-here" style="font-size:10px;color:#8a8678;margin:-3px 0 5px 0;height:13px;line-height:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" hidden></div>
    <div class="map-body">
      <svg id="world-map-svg" viewBox="0 0 100 100" style="cursor:var(--cursor-grab, grab);touch-action:none"><g id="atlas-layer" pointer-events="none"><image id="atlas-base" preserveAspectRatio="none" display="none"/><image id="atlas-window" preserveAspectRatio="none" display="none"/></g><defs><clipPath id="map-veil-clip"></clipPath></defs><g id="map-under" pointer-events="none"></g><g id="map-links" pointer-events="none"></g><g id="map-nodes"></g><g id="map-over" pointer-events="none"></g><g id="atlas-labels" pointer-events="none"></g><g id="map-cards" pointer-events="none"></g><g id="map-live-hero" pointer-events="none"></g><g id="map-bearings" pointer-events="none"></g></svg>
      <aside id="map-aside"></aside>
    </div>`;
  // Keep the shell, SVG, decoded terrain and controls mounted. Live weather,
  // clock text, pins and graph growth update only their own sections; none
  // may tear down the chart and wait for a deferred tick to put it back.
  const rebuilt = this.setPanelHtml(this.worldMap, html);
  if (rebuilt) this.atlasLabelsHtml = '';
  const section = (id: string, markup: string): boolean =>
    this.setPanelHtml(this.worldMap.querySelector(`#${id}`)!, markup);
  const text = (id: string, value: string): void => {
    const el = this.worldMap.querySelector(`#${id}`)!;
    if (el.textContent !== value) el.textContent = value;
  };
  text('map-charted', String(visited.size));
  const stratumPrefix = seamlessOffSurface && world.seamless
    ? `${world.zone.name} (${world.seamless.activeZ < 0
      ? `Stratum ${world.seamless.activeZ}${overHostDef ? ` · Beneath ${overHostDef.name}` : ''}`
      : `Upper Floor +${world.seamless.activeZ}${overHostDef ? ` · Above ${overHostDef.name}` : ''}`}) · `
    : '';
  text('map-status', stratumPrefix + world.sim.hudLine(overHostDef ?? world.zone, world.time));
  this.worldMap.querySelector<HTMLElement>('#map-here')!.hidden = !lens.cursorRead;
  if (section('map-tabs', mapTabsHtml.call(this))) wireMapTabs.call(this, this.worldMap.querySelector('#map-tabs')!);
  if (section('map-chips', mapLayerChipsHtml.call(this, chipLayers, painted ? ATLAS_LAYER_CHIPS : []))) {
    wireMapTabs.call(this, this.worldMap.querySelector('#map-chips')!);
  }
  if (rebuilt || !graphHit) {
    section('map-veil-clip', veilClip);
    const under = this.worldMap.querySelector('#map-under')!;
    if (veilClip) under.setAttribute('clip-path', 'url(#map-veil-clip)');
    else under.removeAttribute('clip-path');
  }
  section('map-under', ocean + simUnder);
  if (rebuilt || !graphHit) {
    section('map-links', edgesAndStubs);
  }
  section('map-over', simOver);
  if (rebuilt || !graphHit) {
    section('map-cards', cards);
    section('map-nodes', nodes);
  }
  syncMapLive.call(this, world, prevAsideScroll);
  if (rebuilt) wireMapControls.call(this);
}

/** THE STANDING CHART's live sync — everything the map's html deliberately
 *  leaves out, applied IN PLACE on the standing SVG: the viewBox (zoom +
 *  pan), the zoom label, the hovered name card, the side box's text and the
 *  atlas rasters. Runs after every refresh, rebuilt or not — so a hover, a
 *  zoom, a pan or a chart tick never rebuilds the node graph. */
function syncMapLive(this: UI, world: World, asideScroll: number): void {
  const svg = this.worldMap.querySelector<SVGSVGElement>('#world-map-svg');
  if (!svg) return;
  resetAtlasContext.call(this, svg, world);
  svg.setAttribute('viewBox', this.mapViewBox());
  syncMapBearings.call(this, svg);
  const lbl = this.worldMap.querySelector<HTMLElement>('[data-mz="reset"]');
  if (lbl) lbl.textContent = mapZoomLabel(this.mapZoom);
  showZoneCard.call(this, svg, this.hoveredZone, true);
  const liveHeroG = svg.querySelector<SVGGElement>('#map-live-hero');
  if (liveHeroG) renderLiveHeroPin.call(this, liveHeroG, world);
  const aside = this.worldMap.querySelector<HTMLElement>('#map-aside');
  if (aside) {
    const next = zoneBoxHtml.call(this, world);
    if (aside.childElementCount === 0 || next !== this.asideHtml) {
      this.asideHtml = next;
      aside.innerHTML = next;
      aside.scrollTop = asideScroll;
    }
  }
  if (performance.now() < this.atlasInteractionUntil) scheduleAtlasTick.call(this);
  else this.syncAtlas(svg);
}

/** Flip a hover-revealed name card in place. Fixed cards (towns, the pin,
 *  always-mode, you-are-here) carry data-fixed and never flip. */
function showZoneCard(this: UI, svg: SVGSVGElement, zid: string | null, show: boolean): void {
  if (!zid) return;
  const card = svg.querySelector<SVGGElement>(`.zone-card[data-zl="${zid}"]:not([data-fixed])`);
  if (!card) return;
  if (show) card.removeAttribute('display');
  else card.setAttribute('display', 'none');
}

/** THE ATLAS INPUTS: the BASE chart (the whole known country) and, zoomed
 *  past the threshold, the zoom WINDOW (the view with a margin) — both keyed
 *  on the dimension, the box, the layer chips, the known set and the lens,
 *  so a raster asked for again comes straight back from the painter's
 *  cache. The known set is THE KNOWLEDGE LAW's read (World.visible) unless
 *  the dev lens is omniscient. */
export function atlasInputs(this: UI, world: World, dim: string): { preview: AtlasChartInput; base: AtlasChartInput; window: AtlasChartInput | null } | null {
  const lens = MAP_LENS;
  const reveal: { x: number; y: number }[] = [];
  for (const z of Object.values(world.zoneMap)) {
    if ((z.dimension ?? 'surface') !== dim) continue;
    if (!lens.omniscient && !world.visible(z)) continue;
    reveal.push({ ...z.map });
    for (const b of z.berths ?? []) reveal.push({ ...b });
  }
  if (!reveal.length) return null;
  const pad = ATLAS_CFG.reveal.radius + ATLAS_CFG.reveal.feather + 60;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of reveal) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const snap = 160;
  const full = {
    minX: Math.floor((minX - pad) / snap) * snap, minY: Math.floor((minY - pad) / snap) * snap,
    maxX: Math.ceil((maxX + pad) / snap) * snap, maxY: Math.ceil((maxY + pad) / snap) * snap,
  };
  const seed = world.sim.biomeField.fieldSeed;
  const surface = dim === 'surface';
  const sig = reveal.map(p => `${p.x},${p.y}`).join(';');
  const off = (id: string): boolean => this.mapLayersOff.has(id);
  const layers = { relief: !off('atlas:relief'), rivers: !off('atlas:rivers'), features: !off('atlas:features'), glyphs: !off('atlas:glyphs') };
  const tag = [dim, seed, atlasRevision(), reveal.length, sig, +layers.relief, +layers.rivers, +layers.features, +layers.glyphs,
    lens.omniscient ? 'all' : 'veil', surface ? world.sim.biomeField.warpSignature() : ''].join('|');
  const anchorsCopy: Record<string, { x: number; y: number } | null> = {};
  for (const [k, v] of Object.entries(CLIMATE_CFG.anchors)) anchorsCopy[k] = v ? { x: v.x, y: v.y } : null;
  const gateId = surface ? undefined : dimensionDef(dim).entry?.gate.id;
  const gateZone = gateId ? world.zoneMap[gateId] : undefined;
  const workerSpec: AtlasWorkerSpec = {
    dim,
    seed,
    origin: { x: CLIMATE_CFG.origin.x, y: CLIMATE_CFG.origin.y },
    anchors: anchorsCopy,
    warps: surface ? world.sim.biomeField.warpsSnapshot() : [],
    gateAnchor: gateZone ? { x: gateZone.map.x, y: gateZone.map.y } : undefined,
  };
  const make = (box: AtlasChartInput['box'], lane: string): AtlasChartInput => {
    const min = { x: box.minX, y: box.minY }, max = { x: box.maxX, y: box.maxY };
    const maxPx = lane === 'preview' ? MAP_CFG.mapPerformance.previewMaxPx
      : lane === 'base' ? MAP_CFG.mapPerformance.baseMaxPx : ATLAS_CFG.raster.maxPx;
    const key = `${lane}/${maxPx}|${box.minX},${box.minY},${box.maxX},${box.maxY}|${tag}`;
    return this.atlasInputsMemo.get(world, key, () => ({
      key, maxPx,
      box, seed, reveal, layers, noVeil: lens.omniscient,
      biomeAt: surface ? (c) => world.sim.biomeField.composedBiome(c).biome : (c) => world.dimensionBiomeAtMap(dim, c),
      elevAt: surface ? (c) => elevationAt(c, seed) : null,
      kindAt: surface ? (c) => world.continentAtMap(c).kind : () => 'land',
      rivers: [],
      features: [],
      resolveGeo: () => ({
        rivers: surface && layers.rivers ? riverPathsInRect(min, max, seed) : [],
        features: surface && layers.features ? featuresInRect(min, max, seed) : [],
      }),
      worker: workerSpec,
    }));
  };
  // THE ZOOM WINDOW (ATLAS_CFG.raster): zoomed in past the threshold, the
  // view with a margin renders at full resolution OVER the base; the window
  // snaps to a coarse lattice so small pans re-use its raster.
  let window: AtlasChartInput | null = null;
  const viewSide = MAP_CFG.viewport.startSide / this.mapZoom;
  if (Math.max(this.mapBox.w, this.mapBox.h) / viewSide >= ATLAS_CFG.raster.zoomWindowFrom && this.mapBox.w > 1) {
    const side = viewSide;
    const cx = this.mapBox.minX + this.mapBox.w / 2 + this.mapPan.x;
    const cy = this.mapBox.minY + this.mapBox.h / 2 + this.mapPan.y;
    const half = side * 0.5 * ATLAS_CFG.raster.zoomWindowPad;
    const snapW = Math.max(40, Math.round(side * 0.25 / 40) * 40);
    const wb = {
      minX: Math.max(full.minX, Math.floor((cx - half) / snapW) * snapW),
      minY: Math.max(full.minY, Math.floor((cy - half) / snapW) * snapW),
      maxX: Math.min(full.maxX, Math.ceil((cx + half) / snapW) * snapW),
      maxY: Math.min(full.maxY, Math.ceil((cy + half) / snapW) * snapW),
    };
    if (wb.maxX - wb.minX > 40 && wb.maxY - wb.minY > 40) window = make(wb, 'window');
  }
  return { preview: make(full, 'preview'), base: make(full, 'base'), window };
}

/** THE ATLAS LAYER, synced in place: the BASE raster (the whole known
 *  country) always stands; the zoom WINDOW overlays it crisp when zoomed
 *  in — while a window builds, the last one stays where it still helps and
 *  the base covers the rest, so panning never shows blank ground. Labels
 *  print from the base (the complete set). A build in flight schedules its
 *  own next tick — nothing here ever rebuilds the panel's html. */
export function syncAtlas(this: UI, svg: SVGSVGElement): void {
  const base = svg.querySelector<SVGImageElement>('#atlas-base');
  const win = svg.querySelector<SVGImageElement>('#atlas-window');
  const labels = svg.querySelector<SVGGElement>('#atlas-labels');
  if (!base || !win || !labels) return;
  const world = this.getWorld();
  const painted = this.getSettings().mapChart === 'painted';
  resetAtlasContext.call(this, svg, world);
  const inputs = painted ? this.atlasInputs(world, this.mapDimension) : null;
  if (!inputs) {
    base.setAttribute('display', 'none');
    win.setAttribute('display', 'none');
    if (this.atlasLabelsHtml) { labels.innerHTML = ''; this.atlasLabelsHtml = ''; }
    this.atlasShown = { base: '', window: '' };
    return;
  }
  // A job for a raster nobody wants any more (a window the view has left)
  // is dropped, so the wanted one starts at once.
  atlasKeep(inputs.window ? [inputs.preview.key, inputs.base.key, inputs.window.key] : [inputs.preview.key, inputs.base.key]);
  const place = (el: SVGImageElement, r: AtlasRaster): void => {
    if (el.getAttribute('href') !== r.href) el.setAttribute('href', r.href);
    el.setAttribute('x', r.x.toFixed(1)); el.setAttribute('y', r.y.toFixed(1));
    el.setAttribute('width', r.w.toFixed(1)); el.setAttribute('height', r.h.toFixed(1));
    el.removeAttribute('display');
  };
  let building = false;
  const started = performance.now();
  const preview = atlasChart(inputs.preview, ATLAS_CFG.raster.budgetMs);
  const baseBudget = ATLAS_CFG.raster.budgetMs - (performance.now() - started);
  const b = preview.raster && baseBudget > 0 ? atlasChart(inputs.base, baseBudget)
    : { raster: atlasRaster(inputs.base.key), building: true };
  building ||= preview.building;
  building ||= b.building;
  const baseR = b.raster ?? preview.raster ?? (this.atlasShown.base ? atlasRaster(this.atlasShown.base) : null);
  if (baseR) { place(base, baseR); this.atlasShown.base = baseR.key; }
  if (inputs.window) {
    const remaining = ATLAS_CFG.raster.budgetMs - (performance.now() - started);
    const w = remaining > 0 ? atlasChart(inputs.window, remaining) : { raster: atlasRaster(inputs.window.key), building: true };
    building ||= w.building;
    const winR = w.raster ?? (this.atlasShown.window ? atlasRaster(this.atlasShown.window) : null);
    if (winR) { place(win, winR); this.atlasShown.window = winR.key; }
    else win.setAttribute('display', 'none');
  } else {
    win.setAttribute('display', 'none');
    this.atlasShown.window = '';
  }
  let html = '';
  if (baseR) {
    for (const l of baseR.labels) {
      html += `<text x="${l.x.toFixed(1)}" y="${l.y.toFixed(1)}" text-anchor="middle" font-size="${ATLAS_CFG.labels.font}"`
        + ` font-style="italic" fill="${l.color}" stroke="#0b0b12" stroke-width="2.4" paint-order="stroke" stroke-linejoin="round">${esc(l.text)}</text>`;
    }
  }
  if (html !== this.atlasLabelsHtml) { labels.innerHTML = html; this.atlasLabelsHtml = html; }
  if (building) scheduleAtlasTick.call(this);
}

/** Incompatible views clear immediately, before the deferred painter runs.
 *  Ordinary refreshes preserve the displayed pixels and labels. */
function resetAtlasContext(this: UI, svg: SVGSVGElement, world: World): void {
  const context = `${this.mapDimension}/${world.sim.biomeField.fieldSeed}/${MAP_LENS.omniscient}/${this.getSettings().mapChart}/${atlasRevision()}`;
  if (this.atlasWorld === world && this.atlasContext === context) return;
  this.atlasWorld = world; this.atlasContext = context;
  this.atlasShown = { base: '', window: '' }; this.atlasLabelsHtml = '';
  for (const el of svg.querySelectorAll('#atlas-base, #atlas-window')) {
    el.removeAttribute('href'); el.setAttribute('display', 'none');
  }
  svg.querySelector('#atlas-labels')!.replaceChildren();
}

/** One bounded painter tick: advance the job in flight and re-sync the
 *  standing SVG's atlas layer; re-arms itself while a build is in flight. */
function scheduleAtlasTick(this: UI): void {
  if (this.chartTimer) return;
  this.chartTimer = window.setTimeout(() => {
    this.chartTimer = 0;
    if (!this.mapOpen || this.mapTab !== 'map' || document.hidden) return;
    if (performance.now() < this.atlasInteractionUntil) { scheduleAtlasTick.call(this); return; }
    const svg = this.worldMap.querySelector<SVGSVGElement>('#world-map-svg');
    if (svg) this.syncAtlas(svg);
  }, MAP_CFG.mapPerformance.tickMs);
}

/** THE CURSOR READ (#map-here — THE DEV LENS only): the ground under the
 *  pointer, from the same fields the chart paints — biome, elevation, the
 *  climate bands' own words, and any feature within reach. The honest
 *  chart carries the same read per ZONE in the side box (the ground row). */
function updateMapHere(this: UI, svg: SVGSVGElement, e: PointerEvent | null): void {
  const el = this.worldMap.querySelector<HTMLElement>('#map-here');
  if (!el) return;
  if (!e) { el.textContent = ''; return; }
  const ctm = svg.getScreenCTM();
  if (!ctm) return;
  const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
  const c = { x: pt.x, y: pt.y };
  const world = this.getWorld();
  const dim = this.mapDimension;
  const parts: string[] = [];
  if (dim === 'surface') {
    const seed = world.sim.biomeField.fieldSeed;
    const biome = world.sim.biomeField.composedBiome(c).biome;
    parts.push(BIOMES[biome]?.label ?? biome);
    if (world.continentAtMap(c).kind !== 'ocean') {
      const cl = climateAt(c, seed);
      parts.push('elevation ' + cl.elevation.toFixed(2));
      parts.push(...climateWords(cl));
    }
    for (const h of featuresAt(c, seed)) parts.push(h.def.icon + ' ' + h.feature.name + ' (' + h.def.label + ')');
  } else {
    const biome = world.dimensionBiomeAtMap(dim, c);
    parts.push(BIOMES[biome]?.label ?? biome);
  }
  el.textContent = 'here: ' + parts.join(' · ');
}

/** The Map | Quests tab row (shared by both views of the world-map panel). */
function mapTabsHtml(this: UI): string {
  const tab = (id: 'map' | 'quests', label: string): string =>
    `<button class="book-tab ${this.mapTab === id ? 'active' : ''}" data-mtab="${id}">${label}</button>`;
  // DIMENSION TABS (the PoE Acts pattern): appear once a run has breached a
  // second worldmass — each tab is its own explorable map to flip through.
  const world = this.getWorld();
  let dims = '';
  if (this.mapTab === 'map' && world.discoveredDimensions.size > 1) {
    dims = [...world.discoveredDimensions].map(id => {
      const d = dimensionDef(id);
      return `<button class="book-tab ${this.mapDimension === id ? 'active' : ''}"
        data-mdim="${id}" style="color:${this.mapDimension === id ? d.color : ''}">${d.label}</button>`;
    }).join('');
    dims = `<span style="margin-left:14px;border-left:1px solid #3a3a4e;padding-left:10px">${dims}</span>`;
  }
  return `<div class="book-tabs" style="margin:2px 0 6px 0">${tab('map', 'Map')}${tab('quests', 'Quests')}${dims}</div>`;
}

function wireMapTabs(this: UI, root: ParentNode = this.worldMap): void {
  root.querySelectorAll<HTMLButtonElement>('.book-tab[data-mtab]').forEach(btn => {
    btn.addEventListener('click', () => { this.mapTab = btn.dataset.mtab as 'map' | 'quests'; this.refreshMap(); });
  });
  root.querySelectorAll<HTMLButtonElement>('.book-tab[data-mdim]').forEach(btn => {
    btn.addEventListener('click', () => { this.mapDimension = btn.dataset.mdim!; this.refreshMap(); });
  });
  root.querySelectorAll<HTMLButtonElement>('button[data-mlayer]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.mlayer!;
      if (this.mapLayersOff.has(id)) this.mapLayersOff.delete(id); else this.mapLayersOff.add(id);
      this.refreshMap();
    });
  });
  // THE WASH SLIDER: live-tune the standing SVG's filter slope (no rebuild
  // under the pointer — the auto-refresh holds while dragging), persist on
  // release. The filter is always mounted, so every input lands instantly.
  const washEl = root.querySelector<HTMLInputElement>('#map-wash-mul');
  if (washEl) {
    washEl.addEventListener('pointerdown', () => { this.mapWashDragging = true; });
    washEl.addEventListener('input', () => {
      const st = this.getSettings();
      st.mapWash = +washEl.value;
      this.worldMap.querySelector('#map-wash-fx feFuncA')?.setAttribute('slope', st.mapWash.toFixed(2));
      const val = this.worldMap.querySelector<HTMLElement>('#map-wash-val');
      if (val) { val.textContent = `${st.mapWash.toFixed(2)}×`; val.style.color = st.mapWash !== 1 ? '#b8d8a8' : '#6a6a78'; }
    });
    const release = (): void => { this.mapWashDragging = false; this.saveSettings(); this.refreshMap(); };
    washEl.addEventListener('pointerup', release);
    washEl.addEventListener('change', release);
  }
}

/** LAYER TOGGLE CHIPS — one per sim overlay currently painting the map (plus
 *  any the user toggled off, so they can be re-lit). Auto-derived from the
 *  tagged mapLayers: a new overlay's layer gets its chip with zero edits
 *  here. The point is ATTRIBUTION — with weather/territory silenceable, a
 *  drifting front can never read as "the biome heat map changed". */
function mapLayerChipsHtml(this: UI, allLayers: { id: string; label: string; under: string; over: string }[], extra: { id: string; label: string }[] = []): string {
  const shown: { id: string; label: string }[] = [...allLayers.filter(l => l.under || l.over || this.mapLayersOff.has(l.id)), ...extra];
  if (!shown.length) return '';
  const chips = shown.map(l => {
    const off = this.mapLayersOff.has(l.id);
    return `<button data-mlayer="${esc(l.id)}" title="toggle this map layer"
      style="font-size:9px;padding:1px 7px;margin:0 3px 0 0;border-radius:8px;cursor:var(--cursor-point, pointer);
      border:1px solid ${off ? '#33333e' : '#4a4a5e'};background:${off ? '#141418' : '#22222e'};
      color:${off ? '#55555e' : '#b8b4a8'};${off ? 'text-decoration:line-through;' : ''}">${esc(l.label)}</button>`;
  }).join('');
  // The WASH slider rides the chip row: one intensity dial over every layer's
  // territory/weather wash (MAP_CFG.wash rails; Settings.mapWash persists).
  const wash = this.getSettings().mapWash;
  const washUi = `<span style="margin-left:10px;white-space:nowrap">wash
    <input id="map-wash-mul" type="range" min="${MAP_CFG.wash.min}" max="${MAP_CFG.wash.max}"
      step="${MAP_CFG.wash.step}" value="${wash}" style="width:76px;vertical-align:middle"
      title="Territory/weather wash intensity: crank it to read a warfront's exact reach and gradient; 1× is the authored look. Badges and markers never scale.">
    <span id="map-wash-val" style="color:${wash !== 1 ? '#b8d8a8' : '#6a6a78'}">${wash.toFixed(2)}×</span></span>`;
  return `<div style="font-size:9px;color:#6a6a78;margin:-2px 0 6px 0">layers: ${chips}${washUi}</div>`;
}

/** The QUESTS view of the map panel: the journal of active + completed quests. */
function renderQuestsTab(this: UI, world: World): void {
  const log = world.questLog();
  const discoveries = CLASSES.filter(c => world.account.pendingClassUnlocks.has(c.id));
  // Like the Vault, only expose ordinal references in markup. Capture the
  // displayed rumor in the listener so a claim cannot retarget a stale click.
  const offers=world.metaProgressionActive()?shroudedClassUnlocks(world.account):[];
  const view=offers.length?world.ledgerView():undefined;
  const rumorJournal=offers.length?`<details data-class-rumors style="padding:6px 9px;margin-bottom:6px;background:#191721">
    <summary style="color:#ebc682;cursor:pointer">Class rumors · ${offers.length} available${world.account.trackedClass?' · 1 tracked':''}</summary>
    <p style="font-size:11px;color:#ded5bd">Track one rumor on the gold bar beside XP. Complete any one deed to discover the class. Its clues become clearer as you progress.</p>
    ${offers.map((u,i)=>{
      if(u.kind!=='class')return '';
      const chosen=world.account.trackedClass===u.payload.classId;
      const read=classRumorRead(world.account,u,view);
      return `<div style="padding:8px;border-left:2px solid ${chosen?'#ffcf66':'#52435f'};margin:4px 0;background:#10101a">
        <button style="float:right;margin-left:8px" data-track-rumor="${i}" aria-pressed="${chosen}">${chosen?'Stop tracking':'Track'}</button>
        <b style="color:#ebc682">Rumor ${i+1}</b> · ${esc(read.body)}
        ${read.rows.map(r=>`<div style="font-size:11px;color:#ded5bd;margin-top:4px;clear:both">
          ${esc(r.label)} · ${Math.floor(r.frac*100)}%
          <div style="height:4px;background:#42384b;margin-top:2px"><div style="height:100%;width:${r.frac*100}%;background:#efba5d"></div></div>
        </div>`).join('')}
        ${read.detail?`<small>${esc(read.detail)}</small>`:''}</div>`;
    }).join('')}</details>`:'';
  const ascentRewardJournal = discoveries.length ? `<details style="padding:6px 9px;margin-bottom:6px;background:#191721">
    <summary style="color:#d6c1ec;cursor:pointer">New classes (${discoveries.length})</summary>
    <div style="color:#ede5d2">${discoveries.map(c => esc(c.name)).join(' · ')}</div>
    <div style="font-size:11px;color:#d8d4c8">Their Arts can now drop. ${isVaultAvailable(world.account) ? 'Unlock these classes for free in the Vault.' : 'Unlock them for free when the Vault opens.'}</div></details>` : '';
  const callings = this.panelSeat(this.worldMap).meta.vocations.map(id => VOCATIONS[id]).filter(Boolean);
  const treeKey = resolveBindTokens('{bind:panelTree}', this.getSettings(), this.getPadActive?.() ?? false);
  const callingJournal = callings.length ? `<div style="padding:6px 9px;margin-bottom:6px;background:#191721">
    <b style="color:#dfcea3">Vocations</b> &nbsp; ${callings.map(v => `<span style="color:${v.color}">${esc(v.name)}</span>`).join(' · ')}
    <div style="font-size:11px;color:#d8d4c8">Find your crests at the heart of the passive tree${treeKey && treeKey !== '—' ? ' ['+esc(treeKey)+']' : ''}.</div></div>` : '';
  const badge = (c: string): string => c
    ? `<span style="font-size:9px;padding:1px 6px;border-radius:7px;background:#241f30;color:${QUEST_CATEGORY_COLORS[c as QuestCategory] ?? QUEST_CATEGORY_COLORS.campaign};margin-left:6px">${c}</span>`
    : '';
  const activeHtml = log.active.length
    ? log.active.map(e => {
      // THE READINESS LAW: the row wears the ONE standing every tell reads
      // (afield / ready / failed) and speaks THE STANDING'S WORDS — the
      // same fold the map pin and the board's card resolve through, so
      // the journal can never call a hand done that the counter refuses.
      const color = e.standing === 'ready' ? '#7ec46a' : e.standing === 'failed' ? '#d05050' : '#8a6ad0';
      const ink = e.standing === 'ready' ? '#9ed88a' : e.standing === 'failed' ? '#e8a0a0' : '#8a8678';
      const sub = e.standing === 'ready' ? `✓ ${esc(e.line)}`
        : e.standing === 'failed' ? `✗ ${esc(e.line)}`
          : e.ask ? esc(e.ask) : (e.target ? `target: ${esc(e.target)}` : 'in progress');
      return `<div style="padding:7px 9px;margin:0 0 5px 0;background:#16161e;border-left:3px solid ${color};border-radius:4px">
        <div style="font-size:12px;color:#d8d4c8">${esc(e.label)}${badge(e.category)}</div>
        <div style="font-size:10px;color:${ink};margin-top:2px">${sub}</div></div>`;
    }).join('')
    : '<div style="color:#8a8678;font-size:11px;padding:6px 2px">No active quests. Linger by the quartermaster for work.</div>';
  const doneHtml = log.completed.length
    ? log.completed.map(e => `<div style="padding:6px 9px;margin:0 0 4px 0;background:#13130f;border-left:3px solid #4a4a40;border-radius:4px;opacity:0.7">
        <div style="font-size:12px;color:#9a968a;text-decoration:line-through">${esc(e.label)}${badge(e.category)}</div></div>`).join('')
    : '<div style="color:#8a8678;font-size:11px;padding:6px 2px">None yet.</div>';
  // Preserve scroll across the 0.5s auto-refresh (else a scrolled journal snaps to
  // the top twice a second) — same pattern as the map's #map-aside.
  const rumorsOpen=this.worldMap.querySelector<HTMLDetailsElement>('[data-class-rumors]')?.open;
  const prevScroll = this.worldMap.querySelector<HTMLElement>('#quest-scroll')?.scrollTop ?? 0;
  const html = `
    ${this.closeGlyphHtml()}<h2>Quest Journal</h2>
    ${mapTabsHtml.call(this)}
    <div style="color:#6ad8c0;font-size:12px;padding:8px">${esc(world.odyssey.status())}</div>
    <div id="quest-scroll" style="overflow-y:auto;max-height:calc(64vh / var(--ui-scale, 1));padding:2px 4px 8px 2px">
      ${questRewardHtml(world)}
      ${questImbueHtml(world)}
      ${callingJournal}
      ${ascentRewardJournal}
      ${rumorJournal}
      <h3 style="font-size:12px;color:#c8a8e8;margin:4px 0 6px 0">Active (${log.active.length})</h3>
      ${activeHtml}
      <h3 style="font-size:12px;color:#8a8678;margin:14px 0 6px 0">Completed (${log.completed.length})</h3>
      ${doneHtml}
      ${world.odyssey.state?.defeated.length ? `<p>Reward per Odyssey leader · ${esc(world.odyssey.leaderRewardText())}</p>` : ''}
      ${world.odyssey.clues().map(line => `<p style="color:#9ebdb5;font-size:11px">${esc(line)}</p>`).join('')}
    </div>`;
  // Same skip-if-unchanged discipline as the map view (setPanelHtml).
  if (!this.setPanelHtml(this.worldMap, html)) return;
  const qs = this.worldMap.querySelector<HTMLElement>('#quest-scroll');
  const rumors=this.worldMap.querySelector<HTMLDetailsElement>('[data-class-rumors]');
  if(rumors&&rumorsOpen)rumors.open=true;
  if (qs) qs.scrollTop = prevScroll;
  this.worldMap.querySelectorAll<HTMLButtonElement>('[data-track-rumor]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const u=offers[Number(btn.dataset.trackRumor)];
      if(u?.kind!=='class'||!shroudedClassUnlocks(world.account).includes(u))return;
      const id=u.payload.classId;
      if(world.account.trackedClass===id)delete world.account.trackedClass;
      else world.account.trackedClass=id;
      world.accountDirty=true;
      this.refreshMap();
    });
  });
  hydrateAbilityIcons(this.worldMap);
  const questPledge = (btn: HTMLElement, act: () => void): boolean => {
    const seat = world.localSeat, before = world.lastPledge.get(seat);
    this.pledgeMotion.stop();
    act();
    const cue = world.lastPledge.get(seat);
    if (!cue || cue === before) return false;
    this.pledgeMotion.show(cue, this.worldMap, btn, () => this.mapOpen && this.mapTab === 'quests'
      && this.getWorld() === world && this.folioDrawn(this.worldMap) && world.lastPledge.get(seat) === cue);
    return cue.kind === 'pack';
  };
  this.worldMap.querySelectorAll<HTMLButtonElement>('[data-quest-reward]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (questPledge(btn, () => world.requestMeta({ t: 'questReward',
        questId: btn.dataset.questReward!, choiceId: btn.dataset.rewardChoice! }))) return;
      if (world.completedQuests.has(btn.dataset.questReward!) && world.reliquaryLesson()) {
        if (this.mapOpen) this.toggleMap();
        this.containerPane.openFromMenu('reliquary');
      } else this.refreshMap();
    });
  });
  this.worldMap.querySelectorAll<HTMLButtonElement>('[data-quest-imbue]').forEach(btn => {
    btn.addEventListener('click', () => {
      questPledge(btn, () => world.requestMeta({ t: 'questImbue', questId: btn.dataset.questImbue!,
        uid: Number(btn.dataset.itemUid), affixId: btn.dataset.affixId! }));
      this.refreshMap();
    });
  });
  this.worldMap.querySelectorAll<HTMLInputElement>('[data-reward-search]').forEach(input => {
    input.addEventListener('input', () => {
      const query = input.value.trim().toLocaleLowerCase();
      input.closest('section')?.querySelectorAll<HTMLButtonElement>('[data-quest-reward]').forEach(btn => {
        btn.hidden = !btn.textContent?.toLocaleLowerCase().includes(query);
        btn.style.display = btn.hidden ? 'none' : 'block';
      });
    });
  });
  wireMapTabs.call(this);
}

function seamlessOffSurfaceHost(world: World): ZoneDef | null {
  if (!world.seamlessSurfaceActive || !world.seamless || world.seamless.activeZ === 0) return null;
  const atPos = world.seamless.surfaceOverworldDefAt(world.player.pos.x, world.player.pos.y);
  if (atPos && world.zoneMap[atPos.id]) return atPos;
  const anchor = world.surfaceAnchorZoneId();
  return anchor ? (world.zoneMap[anchor] ?? null) : null;
}

/** The zone the info box is describing: the pinned zone, else the hovered zone,
 *  else the zone the player stands in (or the surface host region when on a
 *  Seamless subterranean / upper Z-level). */
function boxZoneId(this: UI, world: World): string {
  const pick = this.pinnedZone ?? this.hoveredZone;
  if (pick && world.zoneMap[pick]) return pick;
  const overHost = seamlessOffSurfaceHost(world);
  if (overHost && !world.zoneMap[world.zone.id]) return overHost.id;
  return world.zone.id;
}

/** Render the right-hand zone-info box for the current selection. Pure HTML —
 *  the icons reuse each event's map glyph/colour for instant correspondence. */
function zoneBoxHtml(this: UI, world: World): string {
  const zoneId = boxZoneId.call(this, world);
  const zone = world.zoneMap[zoneId];
  const charted = world.visited.has(zoneId);
  // RECON parity with the chart: a surveyed zone shows its real name and
  // identity here too — the old visited-only gate said '???' in the box
  // while the map plainly printed the name beside it.
  const scouted = !charted && (world.surveyed.has(zoneId) || MAP_LENS.omniscient);
  const revealed = (charted || scouted) && !!zone;
  const name = revealed ? zone!.name : '???';
  const pinned = this.pinnedZone === zoneId;
  // IDENTITY CHIPS — what this ground IS at a glance, mirroring the chart's
  // own glyphs: kind (Town), biome · monster level, waypoint, port.
  const kd = revealed ? zoneKindOf(zone!) : undefined;
  const bi = revealed ? biomeOf(zone!) : null;
  const chips: string[] = [];
  if (kd) {
    const kc = kd.ring?.color ?? '#ffd700';
    chips.push(`<span class="zi-chip" style="color:${kc};border-color:${kc}">${kd.glyph ? esc(kd.glyph.char) + ' ' : ''}${esc(kd.label)}${kd.subLabel ? ` — ${esc(kd.subLabel)}` : ''}</span>`);
  } else if (revealed) {
    // Plain level line — the ask itself (endless waves included) now lives
    // on the OBJECTIVE chip below, so the two never say the same thing.
    // The SUB-BIOME face (ZoneDef.variantName) surfaces HERE and only here
    // — the bare-name law keeps it off the walking name; the map supplies
    // the exact typing deliberately.
    const face = zone!.variantName ? `${esc(zone!.variantName)} · ` : '';
    chips.push(`<span class="zi-chip">${bi ? esc(bi.label) + ' · ' : ''}${face}monster lv ${zone!.level}</span>`);
  }
  // THE OBJECTIVE READ — "what this ground asks", straight from the data
  // vocabulary (objectiveRead / OBJECTIVE_READS, data/zones.ts). Same fog
  // gate as the name; 'safe' stays silent (the kind chip already says
  // sanctuary). WALKED ground names a lair's master; merely scouted ground
  // keeps the mystery. A sealing ask says so — the one fact that reroutes a
  // run — and a met one wears its ✓.
  if (revealed && zone!.objective.kind !== 'safe') {
    const o = zone!.objective;
    const or = objectiveRead(o);
    const done = world.completedObjectives.has(zoneId);
    const bossName = o.kind === 'boss' && charted ? MONSTERS[o.id]?.name : undefined;
    const label = bossName ? `${or.read}: ${bossName}` : or.read;
    const tail = done ? ' ✓' : objectiveSeals(o) ? ' · exits seal' : '';
    chips.push(`<span class="zi-chip"${done ? ' style="color:#7ec46a;border-color:#3a5a3e"' : ''}>${esc(or.glyph)} ${esc(label)}${esc(tail)}</span>`);
  }
  if (world.discoveredWaypoints.has(zoneId)) {
    chips.push(`<span class="zi-chip" style="color:#5ad8d8;border-color:#3a7a7a">◆ waypoint${zoneId !== world.zone.id ? ' — click its node to travel' : ''}</span>`);
  }
  if (revealed && zone!.port) {
    // The sea fabric's identity chip: which WATER this harbor serves, and
    // whether it's the sea's haven (world.seaNameOf re-derives pure).
    const seaName = world.seaNameOf(zone!);
    const tier = zone!.portTier === 'haven' ? 'haven' : 'port';
    chips.push(`<span class="zi-chip" style="color:#9ad0e8;border-color:#4a7a9a">⚓ ${tier}${seaName ? ` — ${esc(seaName)}` : ''}</span>`);
    // The harborhold's standing chip (data/harborholds.ts): the town's
    // state at a glance — besieged red, burned ember, open harbor-blue.
    const hh = zone!.harborhold;
    if (hh) {
      const label = HOLD_CLASSES[hh.cls]?.label ?? hh.cls;
      chips.push(hh.state === 'besieged'
        ? `<span class="zi-chip" style="color:#e88a8a;border-color:#9a4a4a">⚔ ${esc(label)} — besieged</span>`
        : hh.state === 'fallen'
          ? `<span class="zi-chip" style="color:#e8b07a;border-color:#9a6a3a">🔥 ${esc(label)} — burned</span>`
          : `<span class="zi-chip" style="color:#9ad0e8;border-color:#4a7a9a">⚑ ${esc(label)} — open · standing ${hh.prosperity}</span>`);
    }
  }
  const overHost = seamlessOffSurfaceHost(world);
  const isStratumHost = !!overHost && overHost.id === zoneId && !world.zoneMap[world.zone.id];
  if (isStratumHost && world.seamless) {
    const az = world.seamless.activeZ;
    const zColor = az < 0 ? '#7ad4e8' : '#ffe39f';
    const zBorder = az < 0 ? '#356878' : '#7a6838';
    const zGlyph = az < 0 ? '▾' : '▴';
    chips.push(`<span class="zi-chip" style="color:${zColor};border-color:${zBorder}">${zGlyph} ${esc(world.zone.name)} · lv ${world.zone.level}</span>`);
  }
  const hintText = zoneId === world.zone.id
    ? 'you are here'
    : pinned
      ? 'pinned'
      : isStratumHost && !this.hoveredZone && world.seamless
        ? (world.seamless.activeZ < 0 ? `below here — ${esc(world.zone.name)}` : `above here — ${esc(world.zone.name)}`)
        : scouted
          ? 'scouted from afar, unwalked'
          : 'hovering';
  const head = `<div class="zi-zone">${esc(name)}`
    + (pinned ? ` <span class="zi-pin" data-unpin="1">📌 unpin</span>` : '')
    + `</div>`
    + `<div class="zi-hint">${hintText}</div>`
    + (chips.length ? `<div class="zi-chips">${chips.join('')}</div>` : '');

  const entries = zoneInfoFor(
    world,
    zoneId,
    this.mapMarkersSynced ? (this.mapMarkersByZone.get(zoneId) ?? []) : undefined,
  );
  if (entries.length === 0) {
    const msg = charted ? 'Nothing of note here.'
      : scouted ? 'Scouted from afar; walk its ground to learn more.'
        : 'Uncharted; explore to reveal.';
    return head + `<div class="zi-empty">${msg}</div>`;
  }
  const groups: { kind: ZoneInfoEntry['kind']; title: string }[] = [
    { kind: 'event', title: 'Events' },
    { kind: 'modifier', title: 'Modifiers' },
    { kind: 'condition', title: 'Conditions' },
  ];
  let body = '';
  for (const g of groups) {
    const rows = entries.filter(e => e.kind === g.kind);
    if (!rows.length) continue;
    body += `<div class="zi-group">${g.title}</div>`;
    for (const r of rows) {
      // A marker-mirroring row wears the SAME BADGE the chart draws (disc
      // fill + ring + glyph). Map icons are pointer-transparent paint, so
      // this row is the icon's one info surface — the correspondence must
      // be visual, not just a matching glyph.
      const icon = r.fill
        ? `<span class="zi-badge" style="background:${r.fill};border-color:${r.color ?? '#d8d4c8'};color:${r.glyphColor ?? r.color ?? '#d8d4c8'}">${esc(r.icon)}</span>`
        : `<span class="zi-icon" style="color:${r.color ?? '#d8d4c8'}">${esc(r.icon)}</span>`;
      body += `<div class="zi-row">` + icon
        + `<span class="zi-txt">${esc(r.label)}`
        + (r.detail ? ` <span class="zi-detail">— ${esc(r.detail)}</span>` : '')
        + `</span></div>`;
    }
  }
  return head + body;
}

/** Re-render ONLY the side box (never a full refreshMap, which would reset the
 *  hover/pan/scroll). Called from the hover/pin handlers. */
function renderZoneBox(this: UI): void {
  const aside = this.worldMap.querySelector<HTMLElement>('#map-aside');
  if (!aside) return;
  const html = zoneBoxHtml.call(this, this.getWorld());
  this.asideHtml = html;
  aside.innerHTML = html;
}

function syncMapBearings(this: UI, svg: SVGSVGElement): void {
  const layer = svg.querySelector('#map-bearings');
  if (!layer) return;
  const view = mapViewport(this.mapBox, this.mapZoom, this.mapPan);
  const world = this.getWorld();
  const origin = (world.zone.dimension ?? 'surface') === this.mapDimension
    ? (world.seamlessSurfaceActive ? world.seamless!.liveMapPos() : world.zone.map)
    : { x: view.cx, y: view.cy };
  this.setPanelHtml(layer, mapBearingsSvg(this.mapBearings, view, origin));
}

/** Compute the world-map viewBox from the fitted box + the live zoom/pan,
 *  clamping the pan so the window can't slide off the charted graph. */
export function mapViewBox(this: UI): string {
  const view = mapViewport(this.mapBox, this.mapZoom, this.mapPan);
  this.mapZoom = view.zoom; this.mapPan = view.pan;
  return `${(view.cx - view.side / 2).toFixed(1)} ${(view.cy - view.side / 2).toFixed(1)} ${view.side.toFixed(1)} ${view.side.toFixed(1)}`;
}

/** Wire the map's zoom buttons + wheel-zoom + drag-pan once per mounted
 *  shell. All gesture listeners live ON THE SVG, and pointer-capture keeps a drag alive off the
 *  edge, so we never attach a leaky window-level listener. Gesture rules
 *  (pan buttons, chord/capture-loss self-healing) live in attachPanZoom —
 *  the self-healing is what guarantees mapDragging always returns to false,
 *  so the 0.5s auto-refresh can never be wedged off permanently. */
function wireMapControls(this: UI): void {
  const svg = this.worldMap.querySelector<SVGSVGElement>('#world-map-svg');
  if (!svg) return;
  const apply = (): void => {
    svg.setAttribute('viewBox', this.mapViewBox());
    syncMapBearings.call(this, svg);
    const lbl = this.worldMap.querySelector<HTMLElement>('[data-mz="reset"]');
    if (lbl) lbl.textContent = mapZoomLabel(this.mapZoom);
    // A zoom or pan re-aims the ATLAS LAYER in place (the zoom window) —
    // never a rebuild: the standing SVG stays exactly as it stands.
    this.atlasInteractionUntil = performance.now() + MAP_CFG.mapPerformance.interactionDelayMs;
    scheduleAtlasTick.call(this);
  };
  this.worldMap.querySelectorAll<HTMLButtonElement>('.map-zoom').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const mz = btn.dataset.mz;
      const cfg = { ...PANZOOM_DEFAULTS, ...mapZoomLimits(this.mapBox) };
      if (mz === 'in') this.mapZoom = clampZoom(this.mapZoom * PANZOOM_DEFAULTS.buttonFactor, cfg);
      else if (mz === 'out') this.mapZoom = clampZoom(this.mapZoom / PANZOOM_DEFAULTS.buttonFactor, cfg);
      else { this.mapZoom = 1; this.mapPan = { x: 0, y: 0 }; }
      apply();
    });
  });
  const zoneAt = (e: Event): string | null =>
    (e.target as Element).closest('[data-zone]')?.getAttribute('data-zone') ?? null;
  // Flip a hover-revealed name card in place (no rebuild — a rebuild would
  // reset zoom/pan). Fixed cards (towns, the pin, always-mode, you-are-here)
  // carry data-fixed and never flip.
  const hoverCard = (zid: string | null, show: boolean): void => showZoneCard.call(this, svg, zid, show);
  attachPanZoom(svg, {
    getZoom: () => this.mapZoom,
    setZoom: (z) => { this.mapZoom = z; },
    panBy: (dx, dy) => { this.mapPan.x += dx; this.mapPan.y += dy; },
    box: () => ({ w: MAP_CFG.viewport.startSide, h: MAP_CFG.viewport.startSide }),
    apply,
    ignore: '.wp-node', // let waypoint travel-clicks through
    // HOVER preview — raise the zone's name card and update the side box (a
    // pin, if set, takes precedence inside boxZoneId, so hovering elsewhere
    // while pinned leaves the box alone; the card still follows the cursor).
    onIdleMove: (e) => {
      if (MAP_LENS.cursorRead) updateMapHere.call(this, svg, e);
      const zid = zoneAt(e);
      if (zid !== this.hoveredZone) {
        hoverCard(this.hoveredZone, false);
        hoverCard(zid, true);
        this.hoveredZone = zid;
        renderZoneBox.call(this);
      }
    },
    onLeave: () => {
      if (MAP_LENS.cursorRead) updateMapHere.call(this, svg, null);
      if (this.hoveredZone !== null) {
        hoverCard(this.hoveredZone, false);
        this.hoveredZone = null;
        renderZoneBox.call(this);
      }
    },
    // CLICK a zone to PIN it (toggle) — so the cursor can leave to scroll the box.
    // Drag-ending clicks are already swallowed by attachPanZoom; waypoint nodes
    // keep their travel click. Pin flips a node highlight, so a full refresh is OK
    // here (it's a click, not the hover path) and preserves zoom/pan.
    onClick: (e) => {
      if ((e.target as Element).closest('.wp-node')) return;
      const zid = zoneAt(e);
      if (!zid) return;
      this.pinnedZone = this.pinnedZone === zid ? null : zid;
      this.refreshMap();
    },
    onDragState: (d) => { this.mapDragging = d; },
  }, { ...PANZOOM_DEFAULTS, minZoom: Number.MIN_VALUE, maxZoom: 1 });

  // UNPIN via the box's "unpin" affordance (delegated once on the aside,
  // retained with the map shell).
  const aside = this.worldMap.querySelector<HTMLElement>('#map-aside');
  aside?.addEventListener('click', (e) => {
    if ((e.target as Element).closest('[data-unpin]')) { this.pinnedZone = null; this.refreshMap(); }
  });
}
