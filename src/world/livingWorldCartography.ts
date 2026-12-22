// ---------------------------------------------------------------------------
// LIVING-WORLD CARTOGRAPHY — `src/world/livingWorldCartography.ts`
//
// Subtle, fog-respecting World Map markers, node rings, and Zone Info rows for:
//   - Stage 2–4 Faction Settlements (`WorldSettlementSite`) & excavated `z = -1`
//     subterranean lairs / collapsed warren rubble.
//   - Systemic `BastionSite` soft Sanctuary wards (`warded` / `strained` /
//     `besieged` / `overrun`) and evacuated **Refugee Caravan** camps.
// ---------------------------------------------------------------------------

import { FACTIONS } from '../data/monsters';
import type { ZoneDef } from '../data/zones';
import type { World } from '../engine/world';
import { registerMarkerSource, type MapMarker } from './mapMarkers';
import { FACTION_COLORS, FALLBACK_FACTION_COLOR } from './palette';
import { registerZoneInfoSource, type ZoneInfoEntry } from './zoneInfo';

export function livingWorldMapSignature(world: World): string {
  let sig = 'lw:';
  for (const s of world.settlements.allSites()) {
    sig += `${s.regionId}:${s.faction}:${s.stage}:${s.lairEntranceId ? 1 : 0}:${s.lairCollapsed ? 1 : 0};`;
  }
  for (const b of world.bastions.all()) {
    sig += `b:${b.regionId}:${b.state}:${Math.round(b.wardIntegrity)}:${b.pylonsIntact}:${b.refugeeCaravanRegionId ?? ''};`;
  }
  return sig;
}

/** Render subtle pointer-transparent SVG rings on charted World Map nodes for
 *  growing faction strongholds (Stage 2–4) and `BastionSite` ward states. */
export function renderLivingWorldMapRingsSvg(world: World, knownZones: readonly ZoneDef[]): string {
  let svg = '';
  for (let i = 0; i < knownZones.length; i++) {
    const z = knownZones[i];
    const sites = world.settlements.sitesInRegion(z.id);
    for (let si = 0; si < sites.length; si++) {
      const s = sites[si];
      if (s.stage < 2) continue;
      const col = FACTION_COLORS[s.faction] ?? FALLBACK_FACTION_COLOR;
      const r = 13.5 + (s.stage - 2) * 2.2;
      const dash = s.stage >= 4 ? '' : s.stage === 3 ? ' stroke-dasharray="4.2 2.0"' : ' stroke-dasharray="2.2 2.8"';
      const op = (0.36 + (s.stage - 2) * 0.18).toFixed(2);
      svg += `<circle cx="${z.map.x.toFixed(1)}" cy="${z.map.y.toFixed(1)}" r="${r.toFixed(1)}" fill="none" stroke="${col}" stroke-width="${s.stage >= 4 ? 1.8 : 1.3}" stroke-opacity="${op}"${dash}/>`;
    }

    const bastion = world.bastions.forRegion(z.id);
    if (bastion) {
      if (bastion.state === 'besieged') {
        svg += `<circle cx="${z.map.x.toFixed(1)}" cy="${z.map.y.toFixed(1)}" r="17.5" fill="none" stroke="#ff7a48" stroke-width="1.7" stroke-dasharray="3.5 2.2">`
          + `<animate attributeName="stroke-opacity" values="0.35;0.9;0.35" dur="1.8s" repeatCount="indefinite"/></circle>`;
      } else if (bastion.state === 'overrun') {
        svg += `<circle cx="${z.map.x.toFixed(1)}" cy="${z.map.y.toFixed(1)}" r="18" fill="#5a1814" fill-opacity="0.22" stroke="#e24a3b" stroke-width="1.8" stroke-dasharray="2.5 2.5"/>`;
      } else if (bastion.state === 'strained') {
        svg += `<circle cx="${z.map.x.toFixed(1)}" cy="${z.map.y.toFixed(1)}" r="16.5" fill="none" stroke="#f0c86a" stroke-width="1.3" stroke-opacity="0.55" stroke-dasharray="4 2.5"/>`;
      } else if (bastion.isPlayerBastion) {
        svg += `<circle cx="${z.map.x.toFixed(1)}" cy="${z.map.y.toFixed(1)}" r="16" fill="none" stroke="#7ed8f0" stroke-width="1.3" stroke-opacity="0.55"/>`;
      }
    }
  }
  return svg;
}

// 1. World Map Markers (strictly `fog: 'charted'` for wild settlements; no spoilers!)
registerMarkerSource((world): MapMarker[] => {
  const out: MapMarker[] = [];

  for (const s of world.settlements.allSites()) {
    if (s.stage < 3) continue; // Only entrenched Strongholds (Stage 3) & Apex Seats (Stage 4) earn a badge
    const doc = world.settlements.doctrineOf(s);
    const stDef = doc.stages[s.stage - 1];
    const facName = FACTIONS[s.faction]?.name ?? s.faction;
    const col = FACTION_COLORS[s.faction] ?? FALLBACK_FACTION_COLOR;
    const burrowNote = s.lairCollapsed
      ? 'Subterranean entrance collapsed into rubble'
      : s.lairEntranceId
        ? (s.deepVaultExcavated ? 'Walk-in deep under-warren & hoard vault open below' : 'Walk-in subterranean lair excavated below')
        : 'Fortified surface works';
    out.push({
      id: `settlement_marker:${s.id}`,
      zoneId: s.regionId,
      glyph: s.stage >= 4 ? '♜' : '▲',
      fill: '#1b1918',
      stroke: col,
      text: col,
      r: s.stage >= 4 ? 8.5 : 7.5,
      title: `${stDef.title} (${facName})`,
      detail: `Stage ${s.stage}/4 · ${burrowNote}`,
      fog: 'charted',
      z: 18 + s.stage,
    });
  }

  for (const b of world.bastions.all()) {
    if (b.state === 'besieged' || b.state === 'overrun') {
      const isOverrun = b.state === 'overrun';
      out.push({
        id: `bastion_siege:${b.id}`,
        zoneId: b.regionId,
        glyph: isOverrun ? '⚔' : '◈',
        fill: isOverrun ? '#381210' : '#2a2216',
        stroke: isOverrun ? '#ff5c48' : '#ffb85c',
        text: isOverrun ? '#ffd2c8' : '#ffe6b8',
        r: 9,
        title: isOverrun ? `${b.name} — Overrun!` : `${b.name} — Ward Besieged`,
        detail: isOverrun
          ? 'Sanctuary ward fallen · Clear occupiers and stand by the Hearth-Stone to liberate'
          : `Ward Integrity ${Math.round((b.wardIntegrity / Math.max(1, b.wardMax)) * 100)}% · ${b.pylonsIntact}/${b.pylonsMax} ward-pylons intact`,
        fog: 'charted',
        z: 42,
      });
    }
    if (b.refugeeCaravanActive && b.refugeeCaravanRegionId) {
      out.push({
        id: `refugee_caravan:${b.id}`,
        zoneId: b.refugeeCaravanRegionId,
        glyph: '⛺',
        fill: '#1c2830',
        stroke: '#8cd8f0',
        text: '#d8f6ff',
        r: 8.5,
        title: `${b.name} Refugee Caravan`,
        detail: `Townsfolk & vendors evacuated safely here until ${b.name}'s Hearth-Stone is rekindled`,
        fog: 'charted',
        z: 40,
      });
    }
  }

  return out;
});

// 2. Zone Info Pane Rows (detailed readout on hover/pin of charted nodes)
registerZoneInfoSource((world, zoneId): ZoneInfoEntry[] => {
  if (!world.visited.has(zoneId)) return [];
  const out: ZoneInfoEntry[] = [];

  const sites = world.settlements.sitesInRegion(zoneId);
  for (let i = 0; i < sites.length; i++) {
    const s = sites[i];
    if (s.stage < 2) continue;
    const doc = world.settlements.doctrineOf(s);
    const stDef = doc.stages[s.stage - 1];
    const col = FACTION_COLORS[s.faction] ?? FALLBACK_FACTION_COLOR;
    const intactWorks = s.works.filter(w => !w.destroyed).length;
    const lairText = s.lairCollapsed
      ? ' · warren collapsed'
      : s.lairEntranceId
        ? ' · subterranean entrance open'
        : '';
    out.push({
      kind: 'modifier',
      icon: s.stage >= 4 ? '♜' : s.stage === 3 ? '▲' : '⛺',
      color: col,
      label: `${stDef.title} (Stage ${s.stage}/4)`,
      detail: `${intactWorks} standing works${lairText}${s.storedSpoils.length > 0 && !s.stashOpened ? ` · ${s.storedSpoils.length} stashed spoils` : ''}`,
      z: 20 + s.stage,
    });
  }

  const bastion = world.bastions.forRegion(zoneId);
  if (bastion) {
    const pct = Math.round((bastion.wardIntegrity / Math.max(1, bastion.wardMax)) * 100);
    const col = bastion.state === 'overrun' ? '#ff5c48'
      : bastion.state === 'besieged' ? '#ffb85c'
        : bastion.state === 'strained' ? '#f0d278'
          : '#7ed8f0';
    out.push({
      kind: 'modifier',
      icon: bastion.state === 'overrun' ? '⚔' : '◈',
      color: col,
      label: `${bastion.name} Sanctuary Ward (${bastion.state})`,
      detail: bastion.state === 'overrun'
        ? `Evacuated to ${world.zoneMap[bastion.refugeeCaravanRegionId ?? '']?.name ?? 'Refugee Caravan'} · Rekindle Hearth-Stone to liberate`
        : `${pct}% ward integrity · ${bastion.pylonsIntact}/${bastion.pylonsMax} ward-pylons standing`,
      z: 30,
    });
  }

  return out;
});
