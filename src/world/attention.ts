// ---------------------------------------------------------------------------
// ATTENTION POINTER REGISTRY — generic IN-ZONE "it's over there" edge chevrons.
//
// The world map (mapMarkers.ts) answers "which ZONE is it in"; this fabric
// answers the next question — "where in THIS zone" — for anything live that the
// player must find before a clock or an opportunity runs out. Every pointer is
// an AttentionSource: a pure function of world state, resolved fresh each frame
// by the renderer's single generic pass, which draws a screen-edge chevron (+
// glyph + label) toward any point currently OFF-screen and nothing at all when
// the target is visible (the in-world visuals own it then). Adding one is
// `registerAttentionSource(...)` from the feature's own module — NO renderer
// edit per feature (the mapMarkers contract, in-zone).
//
// First rider: the Fracture run (a diverted fracture surfaces across a zone the
// player hasn't crossed yet — without a pointer, a timer they can't find reads
// as "it never spawned"). Built for the Hunt beast, a Descent shaft, or any
// future must-find event to join with one registration.
// ---------------------------------------------------------------------------

import type { World } from '../engine/world';
import { transitRing } from '../data/transit';
import type { HoldSignal, HoldKind } from '../engine/holdSignal';

const holdPointerId:Record<HoldKind,string>={
  beacon:'survey_spire',rift:'rift_tear',pyre:'night_pyre',digsite:'burial_mound',
};

export interface AttentionPoint {
  /** A stateful field bearing. Label and glyph remain available for inspection. */
  waymark?: import('./waymark').Waymark;
  hold?: HoldSignal;
  /** Optional animated scene heraldry inside the directional disc. */
  crest?: { motif: import('../data/worldMoments').ReinforcementMotif; age: number };
  /** Stable id (dedup/debug; one live pointer per id). */
  id: string;
  /** WORLD-space position the chevron points toward. */
  pos: { x: number; y: number };
  /** Chevron + disc + label colour (the owning event's palette). */
  color: string;
  /** Short glyph inside the edge disc (matches the event's map-marker glyph). */
  glyph: string;
  /** Small text under the disc (what it is / what to do). Keep it short. */
  label?: string;
  /** Draw/priority order when over the cap (higher wins). */
  z?: number;
}

export type AttentionSource = (world: World) => AttentionPoint[];

/** Fabric levers (the renderer reads these — one place to tune, never inline). */
export const ATTENTION_CFG = {
  /** Most pointers shown at once (highest-z win; beyond this is noise). */
  max: 4,
  /** Screen-edge inset the chevron disc hugs (px, screen-space). */
  margin: 34,
  /** Header and road objective height in virtual HUD units. */
  sceneHeaderHeight: 86,
  /** Points within this many px of the viewport edge (world-space, projected)
   *  count as "visible" and draw no pointer — the world visuals own them. */
  onScreenSlack: 24,
  /** GLOBAL draw scale on every pointer's whole assembly — wedge, disc,
   *  glyph and label shrink together around the clamped edge point (screen
   *  POSITION, per-source z and colors untouched). 1 = the original size;
   *  under 1 the pointers read at a glance without shouting over the scene.
   *  FLAGGED: 0.8 unblessed. */
  chevronScale: 0.8,
};

const SOURCES: AttentionSource[] = [];

/** Register an attention source (called once at boot per feature). */
export function registerAttentionSource(s: AttentionSource): void { SOURCES.push(s); }

const EMPTY_ATTENTION: AttentionPoint[] = [];

/** Resolve every source into a capped, priority-ordered pointer list (a source
 *  that throws is skipped so one bad source can't blank the pass). */
export function collectAttention(world: World, onOverflow?: (point:AttentionPoint)=>boolean): AttentionPoint[] {
  let out: AttentionPoint[] | null = null;
  for (let i = 0; i < SOURCES.length; i++) {
    try {
      const pts = SOURCES[i](world);
      if (pts.length > 0) {
        if (!out) out = pts.slice();
        else for (let j = 0; j < pts.length; j++) out.push(pts[j]);
      }
    } catch { /* a bad source never blanks the pass */ }
  }
  if (!out && world.inCave && world.seamlessSurfaceActive && world.seamless && world.seamless.activeZ !== 0) {
    const parentId = world.caveReturn?.zoneId;
    if (parentId && (world.objectiveDone || world.zone.objective.kind === 'none')
      && world.activeQuests.some(q => !q.fieldDone && q.zoneId === parentId)) {
      const upExit = world.exits.find(ex => ex.to === parentId);
      if (upExit) {
        out = [{ id: 'seamless_climb_out', pos: upExit.pos, color: '#d8c488', glyph: '↑', z: 0 }];
      }
    }
  }
  // The host has an authored source with a descriptive label (also used
  // for reference). A replica can lack its objective definition. In both
  // cases point to the exact unfinished site selected by the local view.
  const hold=world.holdFocus?.();
  if(hold){
    const id=holdPointerId[hold.kind];
    const point=out?.find(p=>p.id===id);
    if(point){point.hold=hold;point.pos=hold.pos;}
    else if(world.appliedZoneId || world.clientActionHook){
      (out??=[]).push({id,pos:hold.pos,hold,color:transitRing(hold.kind).color??world.zone.theme.accent,glyph:'',z:2});
    }
  }
  if (!out) {
    EMPTY_ATTENTION.length = 0;
    return EMPTY_ATTENTION;
  }
  // The same creature can be both a posted writ and a remaining combatant.
  // Prefer its named writ. Keep it in the live population count.
  if(out.length>1&&out.some(p=>p.waymark?.kind==='writ')){
    const writs=new Set<number>();
    for(const p of out)if(p.waymark?.kind==='writ')writs.add(p.waymark.actorId);
    out=out.filter(p=>p.waymark?.kind!=='straggler'||!writs.has(p.waymark.actorId));
  }
  // A visible site already has its world art. Don't let it evict an
  // off-screen destination when a stand contains more nodes than slots.
  if (onOverflow && out.length > ATTENTION_CFG.max) out=out.filter(onOverflow);
  if (out.length > 1) out.sort((a, b) => (b.z ?? 0) - (a.z ?? 0));
  if (out.length > ATTENTION_CFG.max) out.length = ATTENTION_CFG.max;
  return out;
}
