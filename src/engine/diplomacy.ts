// ---------------------------------------------------------------------------
// FACTION DIPLOMACY & ACTOR DISPOSITION ENGINE — O(1) Uint8Array matrix.
//
// Compiles three layers (highest priority first) into a flat `Uint8Array(N*N)`:
//   1. `RUN_STANCE_LAYERS` (first-inserted namespace wins — e.g. War Below pacts)
//   2. Explicit `RELATIONS` pairs (`data/monsters.ts` + package `addRelation`)
//   3. Declarative `FACTION_ONTOLOGY` ecological/ideological rules (`data/diplomacy.ts`)
//   4. `sanctuary` override (`roadwarden_toll`, `durance_toll`, `vacant`) —
//      always `DISP_NEUTRAL` in both directions by construction.
//
// Also owns the ONE shared actor-level `areActorsAllied` / `areActorsHostile`
// pair used across `World`, `ai.ts`, `brain.ts`, and seamless `nativeHostility.ts`.
// ---------------------------------------------------------------------------

import {
  DISP_ALLY, DISP_HOSTILE, DISP_NEUTRAL, DISP_OPPORTUNISTIC, DISP_PREDATORY,
  FACTION_ONTOLOGY, GRUDGE_CFG, OPPORTUNIST_CFG, PREDATION_CFG, PROTECTED_DORMANT_TAGS,
  type DispositionCode, type ElementalPole, type FactionOntology,
} from '../data/diplomacy';

export {
  DISP_ALLY, DISP_HOSTILE, DISP_NEUTRAL, DISP_OPPORTUNISTIC, DISP_PREDATORY,
  GRUDGE_CFG, OPPORTUNIST_CFG, PREDATION_CFG, PROTECTED_DORMANT_TAGS,
  type DispositionCode,
};

export type BasicFactionStance = 'hostile' | 'neutral' | 'ally';

let boundRelations: Record<string, BasicFactionStance> = {};
let boundRunLayers: Map<string, Record<string, BasicFactionStance>> = new Map();

let matrixDirty = true;
let factionCount = 0;
const factionToIdx = new Map<string, number>();
const idxToFaction: string[] = [];
let matrix = new Uint8Array(0);

/** Wire the backing `RELATIONS` record and `RUN_STANCE_LAYERS` map at module init. */
export function bindDiplomacyTables(
  relations: Record<string, BasicFactionStance>,
  runLayers: Map<string, Record<string, BasicFactionStance>>,
): void {
  boundRelations = relations;
  boundRunLayers = runLayers;
  matrixDirty = true;
}

/** Mark the compiled matrix dirty whenever `addRelation` or `setRunStances` mutates diplomacy. */
export function invalidateDiplomacyMatrix(): void {
  matrixDirty = true;
}

function registerFactionIdx(id: string): number {
  let idx = factionToIdx.get(id);
  if (idx === undefined) {
    idx = idxToFaction.length;
    factionToIdx.set(id, idx);
    idxToFaction.push(id);
  }
  return idx;
}

function polesOppose(a?: ElementalPole, b?: ElementalPole): boolean {
  if (!a || !b || a === b) return false;
  return (a === 'fire' && (b === 'cold' || b === 'water'))
    || ((a === 'cold' || a === 'water') && b === 'fire');
}

/** Directed ontology disposition of `a` toward `b` before explicit `RELATIONS` overrides. */
function deriveOntologyDisposition(fa: string, fb: string, a?: FactionOntology, b?: FactionOntology): DispositionCode {
  if (fa === fb) return DISP_ALLY;
  if (a?.sanctuary || b?.sanctuary) return DISP_NEUTRAL;
  if (!a || !b) return DISP_NEUTRAL;
  const allowAutoAlly = !a.reserved && !b.reserved;

  // 1. Symbiotic / Coalition Kinships
  if (allowAutoAlly && a.verdant && b.verdant) return DISP_ALLY;
  if (allowAutoAlly && a.sacredOrder && b.sacredOrder) return DISP_ALLY;
  if (allowAutoAlly && (a.sacredOrder && b.civilized || a.civilized && b.sacredOrder)) return DISP_ALLY;
  if (allowAutoAlly && a.civilized && b.civilized) return DISP_ALLY;
  if (allowAutoAlly && a.undeadUniversal && b.undeadUniversal) return DISP_ALLY;
  if (allowAutoAlly && ((a.undeadUniversal && b.deathCourt) || (a.deathCourt && b.undeadUniversal))) return DISP_ALLY;
  if (a.elemental && b.elemental) {
    if (polesOppose(a.pole, b.pole)) return DISP_HOSTILE;
    if (allowAutoAlly && !a.predator && !b.predator && (!a.pole || !b.pole || a.pole === b.pole)) return DISP_ALLY;
  }

  // 2. Mindless / Risen Undead vs All Living & Custodial Orders (symmetric: the living defend themselves;
  //    inert elemental/construct matter is non-living and remains neutral unless explicit RELATIONS override)
  if ((a.undeadUniversal && (b.living || b.sacredOrder))
    || (b.undeadUniversal && (a.living || a.sacredOrder))) {
    return DISP_HOSTILE;
  }

  // 3. Sacred / Custodial Orders Purge Death Courts, Corruptors & Outlaws
  if ((a.sacredOrder && (b.deathCourt || b.planarCorrupt || b.opportunist || b.raider))
    || (b.sacredOrder && (a.deathCourt || a.planarCorrupt || a.opportunist || a.raider))) {
    return DISP_HOSTILE;
  }

  // 4. Planar / Abyssal / Corruptive Invaders
  if (a.hellHost && b.hellHost) return DISP_HOSTILE;
  if ((a.planarCorrupt && !b.planarCorrupt) || (b.planarCorrupt && !a.planarCorrupt)) {
    return DISP_HOSTILE;
  }

  // 5. Death Courts vs Civilized & Verdant Life
  if ((a.deathCourt && (b.civilized || b.verdant))
    || (b.deathCourt && (a.civilized || a.verdant))) {
    return DISP_HOSTILE;
  }

  // 6. Civilized Folk vs Raiders & Outlaws
  if ((a.civilized && (b.raider || b.opportunist))
    || (b.civilized && (a.raider || a.opportunist))) {
    return DISP_HOSTILE;
  }

  // 7. Raiders vs Verdant Groves
  if ((a.raider && b.verdant) || (b.raider && a.verdant)) {
    return DISP_HOSTILE;
  }

  // 8. Directed Opportunistic Predation (Bandits, Magpies, Coven -> non-allied living & travelers)
  if (a.opportunist && !b.opportunist && (b.living || b.elemental || b.colony)) {
    return DISP_OPPORTUNISTIC;
  }

  // 9. Directed Ecological Food-Chain Predation (Predators -> Herbivores / Critter factions)
  if (a.predator && b.herbivore) {
    return DISP_PREDATORY;
  }

  return DISP_NEUTRAL;
}

function stanceToCode(s: BasicFactionStance): DispositionCode {
  return s === 'ally' ? DISP_ALLY : s === 'hostile' ? DISP_HOSTILE : DISP_NEUTRAL;
}

function ensureCompiled(): void {
  if (!matrixDirty) return;
  for (const id in FACTION_ONTOLOGY) registerFactionIdx(id);
  for (const key in boundRelations) {
    const sep = key.indexOf('|');
    if (sep > 0) {
      registerFactionIdx(key.slice(0, sep));
      registerFactionIdx(key.slice(sep + 1));
    }
  }
  for (const layer of boundRunLayers.values()) {
    for (const key in layer) {
      const sep = key.indexOf('|');
      if (sep > 0) {
        registerFactionIdx(key.slice(0, sep));
        registerFactionIdx(key.slice(sep + 1));
      }
    }
  }

  const n = idxToFaction.length;
  factionCount = n;
  if (matrix.length < n * n) matrix = new Uint8Array(n * n);
  else matrix.fill(0);

  // Layer 1 (base): Declarative ontology rules
  for (let i = 0; i < n; i++) {
    const fa = idxToFaction[i];
    const oa = FACTION_ONTOLOGY[fa];
    const row = i * n;
    for (let j = 0; j < n; j++) {
      const fb = idxToFaction[j];
      matrix[row + j] = deriveOntologyDisposition(fa, fb, oa, FACTION_ONTOLOGY[fb]);
    }
  }

  // Layer 2: Explicit static/boot RELATIONS override ontology rules symmetrically
  for (const key in boundRelations) {
    const sep = key.indexOf('|');
    if (sep <= 0) continue;
    const fa = key.slice(0, sep), fb = key.slice(sep + 1);
    if (FACTION_ONTOLOGY[fa]?.sanctuary || FACTION_ONTOLOGY[fb]?.sanctuary) continue;
    const ia = factionToIdx.get(fa)!, ib = factionToIdx.get(fb)!;
    const code = stanceToCode(boundRelations[key]);
    matrix[ia * n + ib] = code;
    matrix[ib * n + ia] = code;
  }

  // Layer 3: Run-scoped stance layers (first-inserted layer wins, matching HellWar floor contract)
  const layers = [...boundRunLayers.values()];
  for (let li = layers.length - 1; li >= 0; li--) {
    const layer = layers[li];
    for (const key in layer) {
      const sep = key.indexOf('|');
      if (sep <= 0) continue;
      const fa = key.slice(0, sep), fb = key.slice(sep + 1);
      if (FACTION_ONTOLOGY[fa]?.sanctuary || FACTION_ONTOLOGY[fb]?.sanctuary) continue;
      const ia = factionToIdx.get(fa)!, ib = factionToIdx.get(fb)!;
      const code = stanceToCode(layer[key]);
      matrix[ia * n + ib] = code;
      matrix[ib * n + ia] = code;
    }
  }

  matrixDirty = false;
}

/** O(1) directed disposition lookup of faction `a` toward faction `b` (zero string allocation). */
export function factionDisposition(a: string | undefined, b: string | undefined): DispositionCode {
  if (!a || !b) return DISP_NEUTRAL;
  if (a === b) return DISP_ALLY;
  ensureCompiled();
  const ia = factionToIdx.get(a);
  const ib = factionToIdx.get(b);
  if (ia === undefined || ib === undefined) {
    // Unknown runtime-minted faction id: register lazily and recompile once.
    registerFactionIdx(a);
    registerFactionIdx(b);
    matrixDirty = true;
    ensureCompiled();
    return matrix[factionToIdx.get(a)! * factionCount + factionToIdx.get(b)!] as DispositionCode;
  }
  return matrix[ia * factionCount + ib] as DispositionCode;
}

/** Symmetric 3-state diplomatic stance read (`'ally' | 'hostile' | 'neutral'`) for map overlays & probes. */
export function compiledFactionStance(a: string, b: string): BasicFactionStance {
  if (a === b) return 'ally';
  const d = factionDisposition(a, b);
  if (d === DISP_ALLY) return 'ally';
  if (d === DISP_HOSTILE) return 'hostile';
  return 'neutral';
}

// --- Actor-Level Alliance & Hostility Chokepoints ----------------------------

export interface DiplomacyActor {
  readonly id: number;
  readonly team: 'player' | 'enemy';
  readonly faction?: string;
  readonly tag?: string;
  readonly owner?: DiplomacyActor;
  readonly dead?: boolean;
  readonly passive?: boolean;
  readonly aiAwakened?: boolean;
  readonly life: number;
  maxLife(): number;
  readonly lootSack?: readonly unknown[];
  readonly drives?: ReadonlyMap<string, number>;
  readonly squadId?: number;
  readonly pos: { readonly x: number; readonly y: number };
  aiGrudgeFaction?: string;
  aiGrudgeTimer?: number;
}

/** True when `b` is an un-roused set-piece dormant actor protected from NPC-vs-NPC pre-wipes. */
export function isProtectedDormantActor(b: Pick<DiplomacyActor, 'tag' | 'aiAwakened' | 'faction'>): boolean {
  if (b.faction && FACTION_ONTOLOGY[b.faction]?.sanctuary) return true;
  return b.tag !== undefined && PROTECTED_DORMANT_TAGS.has(b.tag) && !b.aiAwakened;
}

/** Are `a` and `b` genuine comrades (mends, alert shouts, outnumbered friends, interpose, focusLeader)?
 *  Fixes all 13 `a.team === b.team` cross-faction bugs across `ai.ts`, `brain.ts`, and `world.ts`. */
export function areActorsAllied(a: DiplomacyActor, b: DiplomacyActor): boolean {
  if (a === b) return true;
  if (a.team !== b.team) return false;
  if (a.team === 'player') return true;
  // Owned enemy summons cooperate with their summoner and sibling summons.
  const rootA = a.owner ?? a;
  const rootB = b.owner ?? b;
  if (rootA === rootB) return true;
  if (a.squadId !== undefined && a.squadId === b.squadId) return true;
  const fa = rootA.faction, fb = rootB.faction;
  if (!fa || !fb) return fa === fb;
  if (fa === fb) return true;
  return factionDisposition(fa, fb) === DISP_ALLY;
}

/** Evaluate whether enemy-team actor `a` considers enemy-team actor `b` hostile right now
 *  through faction disposition + dynamic retaliation grudges (excluding `isPrey`, tier, guise, burrow). */
export function areEnemyFactionsHostile(
  a: DiplomacyActor,
  b: DiplomacyActor,
  isTwilightHunt = false,
): boolean {
  if (a === b || a.team !== 'enemy' || b.team !== 'enemy') return false;
  if (a.squadId !== undefined && a.squadId === b.squadId) return false;
  if (isProtectedDormantActor(a) || isProtectedDormantActor(b)) return false;

  const fa = (a.owner ?? a).faction;
  const fb = (b.owner ?? b).faction;
  if (!fa || !fb || fa === fb) return false;

  const disp = factionDisposition(fa, fb);
  if (disp === DISP_ALLY) return false;
  if (disp === DISP_HOSTILE) return true;

  // Dynamic cross-faction grudge (stray grenade / opportunistic backstab retaliation)
  if ((a.aiGrudgeTimer ?? 0) > 0 && a.aiGrudgeFaction === fb) return true;
  if ((b.aiGrudgeTimer ?? 0) > 0 && b.aiGrudgeFaction === fa) return true;

  if (disp === DISP_OPPORTUNISTIC) {
    // Highwaymen & opportunists strike road travelers, loot-bearers, or bloodied belligerents.
    if (b.tag === 'wayfarer' || b.tag === 'caravan' || b.tag === 'cart_guard') return true;
    if (b.lootSack && b.lootSack.length > 0) return true;
    const max = b.maxLife();
    if (max > 0 && b.life / max < OPPORTUNIST_CFG.bloodiedFrac) return true;
    return false;
  }

  if (disp === DISP_PREDATORY) {
    const hunger = a.drives?.get('hunger') ?? 0;
    if (hunger >= PREDATION_CFG.hungerThreshold || isTwilightHunt) return true;
    return false;
  }

  return false;
}

/** Record a temporary squad-shared cross-faction retaliation grudge when one enemy faction wounds another.
 *  Uses a relative countdown (`aiGrudgeTimer`) rather than `*Until` so calm actors still retire cleanly into MassDormancy. */
export function noteCrossFactionGrudge(
  victim: DiplomacyActor,
  attacker: DiplomacyActor,
  nearbySquadmates?: Iterable<DiplomacyActor>,
): void {
  if (victim === attacker || victim.team !== 'enemy' || attacker.team !== 'enemy') return;
  if (isProtectedDormantActor(victim)) return;
  const vf = (victim.owner ?? victim).faction;
  const af = (attacker.owner ?? attacker).faction;
  if (!vf || !af || vf === af) return;
  if (factionDisposition(vf, af) === DISP_ALLY) return;

  victim.aiGrudgeFaction = af;
  victim.aiGrudgeTimer = GRUDGE_CFG.durationSec;

  if (!nearbySquadmates) return;
  const r2 = GRUDGE_CFG.squadShareRadius * GRUDGE_CFG.squadShareRadius;
  for (const mate of nearbySquadmates) {
    if (mate === victim || mate.dead || mate.passive || mate.team !== 'enemy') continue;
    const samePack = (victim.squadId !== undefined && mate.squadId === victim.squadId)
      || mate.faction === vf;
    if (!samePack) continue;
    const dx = mate.pos.x - victim.pos.x, dy = mate.pos.y - victim.pos.y;
    if (dx * dx + dy * dy <= r2) {
      mate.aiGrudgeFaction = af;
      mate.aiGrudgeTimer = Math.max(mate.aiGrudgeTimer ?? 0, GRUDGE_CFG.durationSec);
    }
  }
}
