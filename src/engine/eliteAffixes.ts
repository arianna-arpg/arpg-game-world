import { paidRecovery } from './mendCue';
// ---------------------------------------------------------------------------
// ELITE AFFIXES — visual-first, slot-budgeted mechanics for Rare, Champion
// (Empowered Rare), and exceptional Crowned enemies, plus curated replayable
// boss affixes and persistent Nemesis affix memory.
//
// DESIGN LAWS:
//  1. ZERO INVISIBLE STAT-STICKS: every affix expresses through spatial
//     geometry, carried effects, directional shells, plies, wakes, props,
//     tethers, or state-tells (Show, Don't Tell; hover keywords are addendum).
//  2. SLOT BUDGETS:
//      - signature: lone monstrosity spatial/personal puzzle (spawns solo)
//      - commander: monarch-and-retinue puzzle (spawns with 2–5 bound kin)
//      - defense:   directional/layered/dome/chromatic body architecture
//      - reactive:  retaliation, cadence, wound-spoor, siphon or death-orb
//      - empowered: miniboss keystone (Champion / exceptional Crowned)
//  3. DEBUT SURGE + EVERGREEN TAPER: new affixes enter at 3.5× weight over
//     their 18-level debut band, tapering smoothly to 1.2× evergreen weight.
//  4. PERSISTENT IDENTITY: rolled affix IDs live on Actor.eliteAffixes and
//     round-trip losslessly through ZoneMemory, Nemesis sagas, CompanionBonds,
//     and co-op snapshots.
// ---------------------------------------------------------------------------

import type { Actor } from './actor';
import type { CurveKind } from './curves';
import { angleDiff, clamp, pointSegDist, type Vec2 } from '../core/math';
import { DAMAGE_TYPES, mod, STAT_DEFS, type DamageType, type Modifier } from './stats';
import type { MonsterRarity } from './rarity';
import type { DeathBurstDef } from '../data/monsters';
import { packLinks, PACK_CFG, type BondLinkStyle, type PackLink } from './pack';
import { sameStory } from './tiers';
import { ELITE_AFFIXES, ELITE_AFFIX_CFG } from '../data/eliteAffixes';

export type EliteAffixSlot = 'signature' | 'commander' | 'defense' | 'reactive' | 'empowered';
export type EliteAffixParadigm =
  | 'Pocket' | 'Angle' | 'Footing' | 'LoS' | 'Physics'
  | 'Tempo' | 'Props' | 'Tethers' | 'Social' | 'Light';

export type BossAffixPolicy = false | number | { count: number; pool?: string[] };

export interface EliteShellSpec {
  side: 'front' | 'rear' | 'all';
  arcDeg?: number;
  /** Pool as a fraction of the actor's maxLife(). */
  maxFrac: number;
  regenDelay?: number;
  regenRateFrac?: number;
  color?: string;
  breathe?: { period: number; minFrac?: number; curve?: CurveKind };
  turnMul?: number;
}

export interface EliteCommanderSpec {
  retinueCount: [number, number];
  radius: number;
  linkStyle?: BondLinkStyle['style'];
  followerMods?: Modifier[];
  leaderWardMods?: Modifier[];
  followerShell?: EliteShellSpec;
  tether?: { maxLen: number; panicOnLeaderDeath: boolean };
  devour?: { belowLife: number; cooldown: number; warning: number; range: number; healFrac: number; buffMods: Modifier[]; buffSec: number };
  revive?: { cooldown: number; warning: number; range: number; lifeFrac: number };
  martyr?: { warning: number; radius: number; skill: string; buffMods: Modifier[]; buffSec: number; maxStacks: number };
  artillery?: { cooldown: number; warning: number; range: number; radius: number; skill: string };
  echoCast?: { cooldown: number; warning: number; radius: number; skill: string };
  heir?: { mods: Modifier[]; healFrac: number };
}

export interface EliteCycleSpec {
  kind: 'mortar' | 'rush' | 'pylon' | 'ring' | 'shrine' | 'sniper' | 'spindle' | 'graviton' | 'blink' | 'gaze' | 'ricochet' | 'chronoWake';
  cooldown: number;
  initialDelay: number;
  warning: number;
  range: number;
  radius?: number;
  innerRadius?: number;
  count?: number;
  duration?: number;
  skill?: string;
  plies?: number;
  wardHealFrac?: number;
  spokes?: number;
  turnSpeed?: number;
  tick?: number;
}

export interface EliteKeystoneSpec {
  kind: 'soul_eater' | 'chrono_anchor' | 'crucible_court' | 'twin_vessel' | 'fourfold_seal' | 'eclipse_monarch';
  radius?: number;
  skill?: string;
  altSkill?: string;
}

export interface EliteAffixDef {
  id: string;
  name: string;
  hint: string;
  slot: EliteAffixSlot;
  paradigm: EliteAffixParadigm;
  minLevel: number;
  weight: number;
  color: string;
  bossSafe?: boolean;
  excludeStationary?: boolean;
  mods?: Modifier[];
  shell?: EliteShellSpec;
  plies?: { count: number; reformSec: number };
  poise?: { mult: number; drBonus: number; sunderVuln: number; sunderSec: number };
  wake?: { skill: string; everyDist: number; dmgMult?: number };
  deathBurst?: DeathBurstDef;
  tune?: { resistBonus: number };
  dome?: { radius: number; outsideDmgMul: number; projSlow?: number; litWaiver?: boolean; color: string };
  commander?: EliteCommanderSpec;
  cycle?: EliteCycleSpec;
  cycleState?: {
    coolSec: number; coolMods: Modifier[];
    hotSec: number; hotMods: Modifier[]; hotScale?: number;
    belowLife?: number;
  };
  retaliate?: {
    icd: number; windup: number; skill: string; count?: number; spread?: number;
    parryWindow?: { every: number; duration: number; frontOnly?: boolean };
  };
  cadence?: {
    everyActions?: number;
    rapidStruck?: { count: number; window: number };
    warning: number; radius: number; skill: string;
  };
  threshold?: {
    stepFrac: number; warning?: number; radius?: number; skill: string; count?: number; mode: 'ring' | 'pool' | 'projectile';
  };
  siphon?: { range: number; breakRange: number; tickSec: number; skill: string; healFrac: number; cooldown: number };
  billiards?: { cooldown: number; initialDelay: number; fuse: number; radius: number; skill: string };
  keystone?: EliteKeystoneSpec;
}

/** Visual primitive emitted by the host conductor and shipped over co-op snapshots. */
export interface EliteAffixVisual {
  kind: 'ring' | 'line' | 'beam' | 'dome' | 'shrine' | 'gaze' | 'halo' | 'spindle' | 'orb';
  color: string;
  tier: number;
  x: number;
  y: number;
  bx?: number;
  by?: number;
  radius?: number;
  innerRadius?: number;
  width?: number;
  warning?: boolean;
  progress?: number;
  /** Optional directional angle (rush arrows, parry arcs, eclipse phases). */
  angle?: number;
  sub?: string;
  /** Optional body anchor for stealth/sight-veil fade on personal cues. */
  actorId?: number;
}

interface PendingMark {
  affixId: string;
  kind: 'mortar' | 'ring' | 'rush' | 'sniper' | 'gravitonPull' | 'gravitonSlam' | 'blink' | 'gaze' | 'chrono' | 'martyr' | 'artillery' | 'echoCast' | 'hoarfrost' | 'crushing' | 'doom' | 'thorn' | 'rewind' | 'eclipseSolar' | 'eclipseLunar';
  x: number;
  y: number;
  bx?: number;
  by?: number;
  radius: number;
  innerRadius?: number;
  left: number;
  total: number;
  skill?: string;
  color: string;
  targetId?: number;
  pawnId?: number;
  angle?: number;
  count?: number;
  spread?: number;
  holdCaster?: boolean;
  castX?: number;
  castY?: number;
  /** Locked aim before terrain clips the charge. bx/by carry the reachable end. */
  rushAim?: Vec2;
  originX?: number;
  originY?: number;
}

interface SpindleInstance {
  x: number; y: number; tier: number; angle: number; warmup: number; left: number;
  tickLeft: number; radius: number; spokes: number; turnSpeed: number; tick: number;
  skill: string; color: string; followOwner?: boolean;
}

interface ShrineInstance {
  x: number; y: number; radius: number; left: number; total: number; playerDwell: number; color: string;
}

interface BilliardBomb {
  actorId: number; left: number; total: number; radius: number; skill: string; color: string; punted: boolean; vx: number; vy: number;
}

interface FallenRetinueSlot {
  defId: string; level: number; x: number; y: number; tier: number;
}

export interface EliteRuntimeState {
  timers: Record<string, number>;
  marks: PendingMark[];
  spindles: SpindleInstance[];
  shrines: ShrineInstance[];
  bombs: BilliardBomb[];
  propIds: Record<string, number[]>;
  // Plies reform
  plyQuietSec: number;
  // Poise sunder tracking
  wasPoiseBroken: boolean;
  sunderLeft: number;
  // Tune tracking
  lastTone?: DamageType;
  // CycleState (Thermic / Overdriven)
  stateClock: number;
  stateHot: boolean;
  // Retaliate / Mirror-Bell
  retaliateReadyAt: number;
  parryClock: number;
  parryActiveLeft: number;
  parryFiredThisWindow: boolean;
  // Cadence (Crushing / Doom-Marked)
  lastCastCheck: boolean;
  actionCount: number;
  struckTimes: number[];
  // Threshold (Hoarfrost / Mire-Blood / Arc-Blood)
  lowestLifeFrac: number;
  thresholdsFired: Record<string, number>;
  // Siphon
  siphonTargetId?: number;
  siphonTickLeft: number;
  siphonCdLeft: number;
  // Chrono-Wake position history
  chronoSampleLeft: number;
  // Commander state
  fallenRetinue: FallenRetinueSlot[];
  martyrStacks: number;
  martyrDecayLeft: number;
  devourBuffLeft: number;
  // Empowered Keystones
  soulStacks: number;
  rewindUsed: boolean;
  twinSpawned: boolean;
  seals60Used: boolean;
  seals30Used: boolean;
  sealWardLeft: number;
  eclipseClock: number;
  // Re-promotion cleanup bookkeeping
  installedPlies?: boolean;
  installedWake?: boolean;
  installedDeathBurst?: boolean;
  installedTune?: boolean;
  turnMulApplied?: number;
}

export interface EliteAffixContext {
  time: number;
  actorById?(id: number): Actor | undefined;
  dormant?(a: Actor): boolean;
  elapsed?(a: Actor, dt: number): number;
  enemies(a: Actor): Actor[];
  clear(a: Vec2, b: Vec2, tier: number): boolean;
  clip(a: Vec2, b: Vec2, tier: number): Vec2;
  walkable(x: number, y: number, radius: number, tier: number, mover?: Actor, from?: Vec2): Vec2;
  pointSolid(x: number, y: number, radius: number, tier: number): boolean;
  hit(caster: Actor, skillId: string, victim: Actor, dmgMult?: number): void;
  fireProjectile(caster: Actor, skillId: string, angle: number, dmgMult?: number): void;
  placeZone(caster: Actor, skillId: string, at: Vec2, dmgMult?: number): void;
  slowEnemyProjectilesIn(owner: Actor, center: Vec2, radius: number, factor: number): void;
  spawnProp(owner: Actor, opts: {
    name: string; pos: Vec2; radius: number; color: string; plies: number;
    anchored?: boolean; look?: string; material?: Actor['material'];
    onStruck?: (attacker: Actor, prop: Actor) => void;
  }): Actor;
  spawnMonster(defId: string, level: number, team: Actor['team'], pos: Vec2, tier: number, owner?: Actor): Actor | null;
  killSilent(a: Actor): void;
  killCredited(a: Actor, killer: Actor): void;
  grantPlayerShrineBuff(player: Actor): void;
  flash?(pos: Vec2, radius: number, color: string, tier: number, opts?: {
    skill?: string;
    moment?: import('../data/worldMoments').WorldMoment;
    innerRadius?: number;
    seg?: { ax: number; ay: number; bx: number; by: number };
    life?: number;
  }): void;
}

export function freshEliteRuntime(): EliteRuntimeState {
  return {
    timers: {}, marks: [], spindles: [], shrines: [], bombs: [], propIds: {},
    plyQuietSec: 0, wasPoiseBroken: false, sunderLeft: 0,
    stateClock: 0, stateHot: false,
    retaliateReadyAt: 0, parryClock: 2.5, parryActiveLeft: 0, parryFiredThisWindow: false,
    lastCastCheck: false, actionCount: 0, struckTimes: [],
    lowestLifeFrac: 1, thresholdsFired: {},
    siphonTickLeft: 0, siphonCdLeft: 0, chronoSampleLeft: 1.8,
    fallenRetinue: [], martyrStacks: 0, martyrDecayLeft: 0, devourBuffLeft: 0,
    soulStacks: 0, rewindUsed: false, twinSpawned: false, seals60Used: false, seals30Used: false,
    sealWardLeft: 0, eclipseClock: 0,
  };
}

/** Debut-surge + evergreen-taper weight at a given monster/zone level. */
export function eliteAffixWeight(def: EliteAffixDef, atLevel: number): number {
  if (atLevel < def.minLevel || def.weight <= 0) return 0;
  const span = Math.max(1, ELITE_AFFIX_CFG.debutSpan);
  const t = clamp((atLevel - def.minLevel) / span, 0, 1);
  const mult = ELITE_AFFIX_CFG.debutMult + (ELITE_AFFIX_CFG.evergreenMult - ELITE_AFFIX_CFG.debutMult) * t;
  return def.weight * mult;
}

function pickWeighted(pool: EliteAffixDef[], atLevel: number, rng: () => number, exclude: Set<string>): EliteAffixDef | undefined {
  const eligible = pool.filter(d => !exclude.has(d.id) && eliteAffixWeight(d, atLevel) > 0);
  if (!eligible.length) return undefined;
  let total = 0;
  for (const d of eligible) total += eliteAffixWeight(d, atLevel);
  let r = rng() * total;
  for (const d of eligible) {
    r -= eliteAffixWeight(d, atLevel);
    if (r <= 0) return d;
  }
  return eligible[eligible.length - 1];
}

export interface RollEliteAffixOpts {
  isBoss?: boolean;
  bossAffixes?: BossAffixPolicy;
  solitary?: boolean;
  stationary?: boolean;
  composite?: boolean;
  rng?: () => number;
}

/** Roll a categorized, non-overlapping affix loadout for an elite or opted-in boss. */
export function rollEliteAffixes(rarity: MonsterRarity, atLevel: number, opts: RollEliteAffixOpts = {}): string[] {
  if (rarity === 'normal') return [];
  const rng = opts.rng ?? Math.random;
  const lvl = Math.max(1, atLevel);
  const all = Object.values(ELITE_AFFIXES).filter(d =>
    !(opts.stationary && d.excludeStationary)
    && !(opts.composite && (d.shell || d.plies)),
  );
  const picked = new Set<string>();
  const add = (pool: EliteAffixDef[]): void => {
    const d = pickWeighted(pool, lvl, rng, picked);
    if (d) picked.add(d.id);
  };

  // Curated Boss Replayability Policy
  if (opts.isBoss) {
    if (opts.bossAffixes === false) return [];
    const bossPool = all.filter(d => d.bossSafe);
    if (typeof opts.bossAffixes === 'object' && opts.bossAffixes) {
      const custom = opts.bossAffixes.pool
        ? bossPool.filter(d => opts.bossAffixes && typeof opts.bossAffixes === 'object' && opts.bossAffixes.pool!.includes(d.id))
        : bossPool;
      for (let i = 0; i < opts.bossAffixes.count; i++) add(custom);
      return [...picked];
    }
    const want = typeof opts.bossAffixes === 'number' ? opts.bossAffixes : (lvl >= 36 ? 2 : 1);
    if (want >= 1) add(bossPool.filter(d => d.slot === 'signature' || d.slot === 'defense'));
    if (want >= 2) add(bossPool.filter(d => d.slot === 'reactive' || d.slot === 'defense'));
    for (let i = picked.size; i < want; i++) add(bossPool);
    return [...picked];
  }

  // Single-body Magic fallback (ambient magic packs use cohort recipes instead)
  if (rarity === 'magic') {
    add(all.filter(d => d.slot === 'defense' || d.slot === 'reactive'));
    return [...picked];
  }

  // Slot A: 1 Guaranteed Signature (Lone Spatial OR Retinue Commander)
  const slotAPool = all.filter(d => d.slot === 'signature' || (d.slot === 'commander' && !opts.solitary));
  add(slotAPool);

  const defPool = all.filter(d => d.slot === 'defense');
  const reactPool = all.filter(d => d.slot === 'reactive');
  const traitPool = [...defPool, ...reactPool];

  if (lvl <= 9) {
    add(traitPool);
  } else if (lvl <= 39) {
    const bothChance = lvl >= 25 ? 0.75 : 0.45;
    if (rng() < bothChance) {
      add(defPool);
      add(reactPool);
    } else {
      add(traitPool);
    }
  } else {
    add(defPool);
    add(reactPool);
  }

  // Champion (Empowered Rare) & Exceptional Crowned: +1 Empowered Keystone
  // (plus a 2nd non-commander Signature or Keystone at Apex Lv 75+)
  if (rarity === 'champion' || rarity === 'crowned') {
    const empPool = all.filter(d => d.slot === 'empowered');
    add(empPool);
    if (lvl >= 75) {
      add(all.filter(d => d.slot === 'empowered' || d.slot === 'signature'));
    }
  }

  return [...picked];
}

/** Does this affix loadout carry a Commander / Retinue signature? */
export function commanderAffixOf(affixIds: readonly string[] | undefined): EliteAffixDef | undefined {
  if (!affixIds) return undefined;
  for (const id of affixIds) {
    const d = ELITE_AFFIXES[id];
    if (d?.commander) return d;
  }
  return undefined;
}

/** Sanitize a saved affix ID list against the live registry. */
export function readEliteAffixes(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out = raw.filter((x): x is string => typeof x === 'string' && Object.hasOwn(ELITE_AFFIXES, x));
  return out.length ? [...new Set(out)] : undefined;
}

/** Deed-matched affix granted when a Nemesis promotes in rank. */
export function nemesisDeedAffix(deedKind: string, existing: readonly string[] | undefined, level = 25): string | undefined {
  const held = new Set(existing ?? []);
  const prefs: Record<string, string[]> = {
    cheated_death: ['chrono_anchor', 'volatile_ember', 'front_aegis'],
    slayer: ['crushing_cadence', 'crimson_siphon', 'soul_eater'],
    escaped: ['phase_stalker', 'frost_wake', 'graveglass_ward'],
    felled_hireling: ['sniper_deadlock', 'thorn_vent', 'iron_orbit'],
  };
  const candidates = prefs[deedKind] ?? ['iron_orbit', 'volatile_ember', 'graveglass_ward'];
  for (const id of candidates) {
    const def = ELITE_AFFIXES[id];
    if (def && !held.has(id) && held.size < 4 && (level >= def.minLevel || candidates.indexOf(id) > 0)) return id;
  }
  return candidates.find(id => ELITE_AFFIXES[id] && !held.has(id) && held.size < 4);
}

/** Clear all EliteAffix sources, hooks and props from an actor. */
export function clearEliteAffixes(a: Actor, killProp?: (id: number) => void): void {
  for (const s of a.sheet.sourceNames()) {
    if (s.startsWith('eliteAffix:')) a.sheet.removeSource(s);
  }
  if (a.shellGuard?.fromAura === '__eliteAffix') a.shellGuard = undefined;
  if (a.lifeDamageInterceptors) {
    for (const k of [...a.lifeDamageInterceptors.keys()]) {
      if (k.startsWith('eliteAffix:')) a.lifeDamageInterceptors.delete(k);
    }
  }
  if (a.hitObservers) {
    for (const k of [...a.hitObservers.keys()]) {
      if (k.startsWith('eliteAffix:')) a.hitObservers.delete(k);
    }
  }
  if (a.eliteState) {
    if (a.eliteState.installedPlies) { a.pliesMax = 0; a.plies = 0; }
    if (a.eliteState.installedWake) a.wake = undefined;
    if (a.eliteState.installedDeathBurst) a.deathBurst = undefined;
    if (a.eliteState.installedTune) a.tune = undefined;
    if (a.eliteState.turnMulApplied && a.turnSpeed > 0) a.turnSpeed /= a.eliteState.turnMulApplied;
    if (killProp) {
      for (const ids of Object.values(a.eliteState.propIds)) {
        for (const pid of ids) killProp(pid);
      }
    }
  }
  a.eliteAffixes = undefined;
  a.eliteState = undefined;
}

function installShell(a: Actor, spec: EliteShellSpec): number | undefined {
  const max = Math.max(12, Math.round(a.maxLife() * spec.maxFrac));
  a.shellGuard = {
    side: spec.side,
    arcDeg: spec.arcDeg ?? (spec.side === 'all' ? 360 : 155),
    max,
    pool: max,
    regenDelay: spec.regenDelay ?? 4,
    regenRate: Math.max(2, max * (spec.regenRateFrac ?? 0.2)),
    lastHitAt: -999,
    broken: false,
    color: spec.color ?? '#98b8d8',
    fromAura: '__eliteAffix',
    breathe: spec.breathe,
  };
  if (spec.turnMul && a.turnSpeed > 0) {
    a.turnSpeed *= spec.turnMul;
    return spec.turnMul;
  }
  return undefined;
}

/** Install a concrete list of EliteAffixes onto an Actor. */
export function applyEliteAffixes(a: Actor, affixIds: readonly string[], killProp?: (id: number) => void): void {
  clearEliteAffixes(a, killProp);
  const valid = affixIds.filter(id => Object.hasOwn(ELITE_AFFIXES, id));
  if (!valid.length) return;
  a.eliteAffixes = [...new Set(valid)];
  const st = freshEliteRuntime();
  a.eliteState = st;

  for (const id of a.eliteAffixes) {
    const def = ELITE_AFFIXES[id];
    if (!def) continue;
    if (def.mods?.length) a.sheet.setSource(`eliteAffix:${id}`, def.mods);
    if (def.shell && !a.shellGuard) {
      const tm = installShell(a, def.shell);
      if (tm) st.turnMulApplied = (st.turnMulApplied ?? 1) * tm;
    }
    if (def.plies && a.pliesMax === 0) {
      a.pliesMax = def.plies.count;
      a.plies = def.plies.count;
      st.installedPlies = true;
    }
    if (def.poise) {
      const poisePool = Math.max(25, Math.round(a.maxLife() * 0.35 * def.poise.mult));
      a.sheet.setSource(`eliteAffix:${id}:poise`, [
        mod('poise', 'flat', poisePool),
        mod('poiseDR', 'flat', def.poise.drBonus),
        mod('poiseCcAvoid', 'flat', 0.45),
      ]);
      a.poise = a.maxPoise();
      a.poiseBroken = false;
    }
    if (def.wake && !a.wake) {
      a.wake = { skillId: def.wake.skill, everyDist: def.wake.everyDist, dmgMult: def.wake.dmgMult ?? 1 };
      st.installedWake = true;
    }
    if (def.deathBurst && !a.deathBurst) {
      a.deathBurst = { ...def.deathBurst };
      st.installedDeathBurst = true;
    }
    if (def.tune && !a.tune) {
      a.tune = { pulse: false };
      st.installedTune = true;
    }
    if (def.dome) {
      const dome = def.dome;
      (a.lifeDamageInterceptors ??= new Map()).set(`eliteAffix:${id}:dome`, (amt: number, ev?: import('./damage').LifeWoundEvent) => {
        if (!ev?.attacker) return amt;
        if (dome.litWaiver && a.statuses.some(s => s.id === 'burn' || s.id === 'shock' || s.id === 'sunscorched')) return amt;
        const d = Math.hypot(ev.attacker.pos.x - a.pos.x, ev.attacker.pos.y - a.pos.y);
        return d > dome.radius + ev.attacker.radius ? amt * dome.outsideDmgMul : amt;
      });
    }
    if (def.cycle) st.timers[id] = def.cycle.initialDelay;
    if (def.billiards) st.timers[id] = def.billiards.initialDelay;
    if (def.commander?.devour) st.timers[id + ':devour'] = 3.5;
    if (def.commander?.revive) st.timers[id + ':revive'] = 4.0;
    if (def.commander?.artillery) st.timers[id + ':artillery'] = 4.0;
    if (def.commander?.echoCast) st.timers[id + ':echo'] = 3.5;

    // Hit observers for reactive affixes (Spined, Mirror-Bell, Doom-Marked, Plies reset)
    if (def.retaliate || def.cadence?.rapidStruck || def.plies) {
      (a.hitObservers ??= new Map()).set(`eliteAffix:${id}:hit`, (attacker: Actor, _pkt: import('./damage').DamagePacket, res: import('./damage').HitResult) => {
        if (!a.eliteState || a.dead || a.owner || res.evaded) return;
        const s = a.eliteState;
        if (def.plies) s.plyQuietSec = 0;
        if (def.retaliate) {
          if (def.retaliate.parryWindow) {
            if (s.parryActiveLeft > 0 && !s.parryFiredThisWindow) {
              const angToAtk = Math.atan2(attacker.pos.y - a.pos.y, attacker.pos.x - a.pos.x);
              const frontOk = !def.retaliate.parryWindow.frontOnly || Math.abs(angleDiff(a.facing, angToAtk)) <= Math.PI * 0.52;
              if (frontOk) {
                s.parryFiredThisWindow = true;
                s.marks.push({
                  affixId: id, kind: 'ring', x: a.pos.x, y: a.pos.y, radius: 110,
                  left: Math.max(0.15, def.retaliate.windup), total: Math.max(0.15, def.retaliate.windup),
                  skill: def.retaliate.skill, color: def.color,
                });
              }
            }
          } else if (s.retaliateReadyAt <= 0 && !s.marks.some(m => m.kind === 'thorn')) {
            s.retaliateReadyAt = def.retaliate.icd;
            const ang = Math.atan2(attacker.pos.y - a.pos.y, attacker.pos.x - a.pos.x);
            s.marks.push({
              affixId: id, kind: 'thorn', x: a.pos.x, y: a.pos.y, radius: a.radius + 14,
              left: def.retaliate.windup, total: def.retaliate.windup,
              skill: def.retaliate.skill, color: def.color, angle: ang,
              count: def.retaliate.count ?? 3, spread: def.retaliate.spread ?? 0.34,
            });
          }
        }
        if (def.cadence?.rapidStruck && attacker.team !== a.team) {
          const cfg = def.cadence.rapidStruck;
          const now = s.timers.__clock ?? 0;
          s.struckTimes.push(now);
          while (s.struckTimes.length && now - s.struckTimes[0] > cfg.window) s.struckTimes.shift();
          if (s.struckTimes.length >= cfg.count) {
            s.struckTimes.length = 0;
            s.marks.push({
              affixId: id, kind: 'doom', x: attacker.pos.x, y: attacker.pos.y,
              radius: def.cadence.radius, left: def.cadence.warning, total: def.cadence.warning,
              skill: def.cadence.skill, color: def.color,
            });
          }
        }
      });
    }
  }
}

/** Bind spawned retinue followers to their Commander Rare leader. */
export function bindEliteRetinue(leader: Actor, followers: readonly Actor[], groupId: number): void {
  leader.eliteGroup = { id: groupId, leader: 1, slot: 0 };
  const cmdDef = commanderAffixOf(leader.eliteAffixes);
  const cmd = cmdDef?.commander;
  followers.forEach((f, idx) => {
    f.eliteGroup = { id: groupId, slot: idx + 1 };
    if (cmd?.followerShell && !f.shellGuard) installShell(f, cmd.followerShell);
    if (cmd?.tether) {
      f.movementTether = {
        spec: {
          length: cmd.tether.maxLen,
          returnSpeed: 220,
          color: cmdDef?.color ?? '#d8a45c',
          style: 'chain',
          onAnchorLost: 'release',
        },
        point: { ...leader.pos },
        safe: { ...f.pos },
        tier: leader.tier,
        anchorId: leader.id,
        returning: false,
      };
    }
  });
}

function activeElite(a: Actor): boolean {
  return !!a.eliteAffixes?.length && !a.dead && !a.owner && a.team === 'enemy';
}

/** Death hook: handles retinue casualties (Martyr-Sworn, Death-Caller corpses),
 *  Commander leader death (Houndmaster panic, Heir-Bound inheritance), Soul-Gorged
 *  soul feeding, and cleanup of owned props. */
export function eliteAffixDeath(victim: Actor, actors: readonly Actor[], ctx: Pick<EliteAffixContext, 'killSilent'>): void {
  if (victim.eliteState) {
    for (const ids of Object.values(victim.eliteState.propIds)) {
      for (const pid of ids) {
        const p = actors.find(x => x.id === pid && !x.dead);
        if (p) ctx.killSilent(p);
      }
    }
  }
  if (victim.team !== 'enemy' || victim.owner || victim.passive) return;

  // 1. Nearby Soul-Gorged Champions feed on non-passive enemy deaths
  for (const champ of actors) {
    if (champ === victim || !activeElite(champ) || !champ.eliteState || !sameStory(champ, victim)) continue;
    if (!champ.eliteAffixes!.includes('soul_eater')) continue;
    const d = Math.hypot(champ.pos.x - victim.pos.x, champ.pos.y - victim.pos.y);
    if (d <= 320 && champ.eliteState.soulStacks < 6) {
      champ.eliteState.soulStacks++;
      const s = champ.eliteState.soulStacks;
      champ.sheet.setSource('eliteAffix:soul_eater:stacks', [
        mod('attackSpeed', 'increased', 0.08 * s),
        mod('castSpeed', 'increased', 0.08 * s),
        mod('moveSpeed', 'increased', 0.04 * s),
      ]);
      champ.radius *= 1.035;
      paidRecovery(champ, champ.healBy(champ.maxLife() * 0.06), 'champion');
    }
  }

  // 2. Commander Leader died → Houndmaster panic OR Usurper Heir-Bound promotion
  if (victim.eliteGroup?.leader === 1 && victim.eliteAffixes) {
    const gid = victim.eliteGroup.id;
    const kin = actors.filter(b => !b.dead && !b.owner && b.team === 'enemy' && b.eliteGroup?.id === gid && !b.eliteGroup.leader);
    const cmdDef = commanderAffixOf(victim.eliteAffixes);
    const cmd = cmdDef?.commander;
    if (cmd?.tether?.panicOnLeaderDeath) {
      for (const f of kin) {
        f.movementTether = undefined;
        f.applyStatus('horrified', 0, 1.5, 'houndmaster_broken');
      }
    }
    if (cmd?.heir && kin.length > 0) {
      const heir = [...kin].sort((a, b) => (b.life / b.maxLife()) - (a.life / a.maxLife()))[0];
      heir.sheet.setSource('eliteAffix:heir_crown', cmd.heir.mods);
      heir.radius *= 1.12;
      paidRecovery(heir, heir.healBy(heir.maxLife() * cmd.heir.healFrac), 'succession');
      if (!heir.rarity || heir.rarity === 'normal') heir.rarity = 'rare';
    }
    for (const f of kin) f.sheet.removeSource('eliteCommander:follower');
    return;
  }

  // 3. Bound Retinue Follower died → record for Death-Caller & trigger Martyr-Sworn
  if (victim.eliteGroup && !victim.eliteGroup.leader) {
    const gid = victim.eliteGroup.id;
    const leader = actors.find(b => activeElite(b) && b.eliteGroup?.id === gid && b.eliteGroup.leader === 1);
    if (!leader?.eliteState) return;
    const cmdDef = commanderAffixOf(leader.eliteAffixes);
    const cmd = cmdDef?.commander;
    if (cmd?.revive && victim.defId && !victim.noBounty && leader.eliteState.fallenRetinue.length < 6) {
      leader.eliteState.fallenRetinue.push({
        defId: victim.defId, level: victim.level, x: victim.pos.x, y: victim.pos.y, tier: victim.tier,
      });
    }
    if (cmd?.martyr && sameStory(leader, victim)) {
      leader.eliteState.marks.push({
        affixId: cmdDef!.id, kind: 'martyr', x: victim.pos.x, y: victim.pos.y,
        radius: cmd.martyr.radius, left: cmd.martyr.warning, total: cmd.martyr.warning,
        skill: cmd.martyr.skill, color: cmdDef!.color,
      });
      leader.eliteState.martyrStacks = Math.min(cmd.martyr.maxStacks, leader.eliteState.martyrStacks + 1);
      leader.eliteState.martyrDecayLeft = cmd.martyr.buffSec;
      const st = leader.eliteState.martyrStacks;
      leader.sheet.setSource('eliteAffix:martyr:stacks', cmd.martyr.buffMods.map(m => ({ ...m, value: m.value * st })));
    }
  }
}

/** Deterministic link list for Commander Rares and their live bound retinues. */
export function eliteAffixLinks(actors: readonly Actor[], view: Vec2, limit: number = PACK_CFG.links.max): PackLink[] {
  const leaders = new Map<number, Actor>();
  for (const a of actors) {
    if (activeElite(a) && a.eliteGroup?.leader === 1 && commanderAffixOf(a.eliteAffixes)) {
      leaders.set(a.eliteGroup.id, a);
    }
  }
  if (!leaders.size) return [];
  const bodies: { id: number; dead: boolean; pos: Vec2; radius: number; defId: string; bondHeld: boolean; bondFrom: Actor }[] = [];
  for (const f of actors) {
    if (f.dead || f.owner || f.team !== 'enemy' || !f.eliteGroup || f.eliteGroup.leader) continue;
    const leader = leaders.get(f.eliteGroup.id);
    if (!leader || !sameStory(f, leader)) continue;
    const cmdDef = commanderAffixOf(leader.eliteAffixes)!;
    const d = Math.hypot(f.pos.x - leader.pos.x, f.pos.y - leader.pos.y);
    if (d <= cmdDef.commander!.radius) {
      bodies.push({ id: f.id, dead: f.dead, pos: f.pos, radius: f.radius, defId: cmdDef.id, bondHeld: true, bondFrom: leader });
    }
  }
  return packLinks(bodies, id => ({
    color: ELITE_AFFIXES[id ?? '']?.color ?? '#ffd34d',
    style: ELITE_AFFIXES[id ?? '']?.commander?.linkStyle ?? 'banner',
  }), view).slice(0, Math.max(0, limit));
}

const GRAVITON_CORE_RADIUS = 20;
const gap = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.y - b.y);

const eliteByIdScratch = new Map<number, Actor>();
const threatByIdScratch = new Map<number, Actor>();

/** Host-authoritative tick across all active EliteAffixes. */
export function stepEliteAffixes(actors: readonly Actor[], dt: number, ctx: EliteAffixContext): EliteAffixVisual[] {
  const visuals: EliteAffixVisual[] = [];
  const byId = eliteByIdScratch;
  let byIdBuilt = false;
  const ensureById = (): Map<number, Actor> => {
    if (!byIdBuilt) {
      byId.clear();
      for (let i = 0; i < actors.length; i++) {
        const x = actors[i];
        byId.set(x.id, x);
      }
      byIdBuilt = true;
    }
    return byId;
  };
  const lookup = (id: number): Actor | undefined => ensureById().get(id) ?? ctx.actorById?.(id);

  // Clean up follower buffs on orphaned/claimed/story-split followers
  for (const f of actors) {
    if (f.eliteGroup && !f.eliteGroup.leader) {
      const leader = actors.find(l => activeElite(l) && l.eliteGroup?.id === f.eliteGroup!.id && l.eliteGroup.leader === 1);
      const cmdDef = leader ? commanderAffixOf(leader.eliteAffixes) : undefined;
      const inReach = !!leader && !!cmdDef && !f.dead && !f.owner && f.team === 'enemy'
        && sameStory(f, leader) && gap(f.pos, leader.pos) <= cmdDef.commander!.radius;
      if (inReach && cmdDef!.commander!.followerMods?.length) {
        if (!f.sheet.getSourceMods('eliteCommander:follower')) {
          f.sheet.setSource('eliteCommander:follower', cmdDef!.commander!.followerMods);
        }
      } else if (f.sheet.getSourceMods('eliteCommander:follower')) {
        f.sheet.removeSource('eliteCommander:follower');
      }
      if (inReach && cmdDef!.commander!.tether && f.movementTether) {
        f.movementTether.point = { ...leader!.pos };
        f.movementTether.tier = leader!.tier;
      }
    }
    if (!f.dead && !f.owner && f.team === 'enemy' && f.sheet.hasSource('eliteAffix:heir_crown') && !ctx.dormant?.(f)) {
      visuals.push({ kind: 'halo', color: '#f2c14e', tier: f.tier, x: f.pos.x, y: f.pos.y, radius: f.radius + 10, sub: 'armed' });
    }
  }

  for (const a of actors) {
    if (!a.eliteAffixes?.length) continue;
    if (!activeElite(a)) {
      if (a.sheet.getSourceMods('eliteAffix:hold')) a.sheet.removeSource('eliteAffix:hold');
      if (a.eliteState) {
        ensureById();
        for (const ids of Object.values(a.eliteState.propIds)) {
          for (const pid of ids) {
            const p = lookup(pid);
            if (p && !p.dead) ctx.killSilent(p);
          }
        }
        a.eliteState.propIds = {};
        a.eliteState.marks.length = 0;
        a.eliteState.spindles.length = 0;
        a.eliteState.shrines.length = 0;
        a.eliteState.bombs.length = 0;
      }
      continue;
    }
    const st = (a.eliteState ??= freshEliteRuntime());
    st.timers.__clock = ctx.time;
    const isAsleep = !!ctx.dormant?.(a);
    const hasInFlight = st.marks.length > 0 || st.spindles.length > 0 || st.shrines.length > 0 || st.bombs.length > 0 || st.sealWardLeft > 0;
    const actorDt = Math.max(0, ctx.elapsed ? ctx.elapsed(a, dt) : dt);
    const rawEnemies = (isAsleep && !hasInFlight) ? [] : ctx.enemies(a);
    let nearest: Actor | undefined;
    let nearestDist = Infinity;
    for (let ei = 0; ei < rawEnemies.length; ei++) {
      const e = rawEnemies[ei];
      if (e.dead || e.untargetable || !sameStory(a, e)) continue;
      const d = gap(a.pos, e.pos);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = e;
      }
    }
    let sortedFoes: Actor[] | undefined;
    const getFoes = (): Actor[] => {
      if (!sortedFoes) {
        sortedFoes = rawEnemies
          .filter(e => !e.dead && !e.untargetable && sameStory(a, e))
          .sort((x, y) => gap(a.pos, x.pos) - gap(a.pos, y.pos));
      }
      return sortedFoes;
    };
    const engaged = !isAsleep && !!nearest && nearestDist <= ELITE_AFFIX_CFG.engageRadius;
    const step = engaged ? actorDt : 0;
    const lifeFrac = a.life / Math.max(1, a.maxLife());
    const preMarkCount = st.marks.length;
    let holdFeet = false;

    if (st.retaliateReadyAt > 0) st.retaliateReadyAt = Math.max(0, st.retaliateReadyAt - actorDt);
    if (st.martyrDecayLeft > 0) {
      st.martyrDecayLeft -= Math.max(0, dt);
      if (st.martyrDecayLeft <= 0) {
        st.martyrStacks = 0;
        a.sheet.removeSource('eliteAffix:martyr:stacks');
      } else if (!isAsleep && st.martyrStacks > 0) {
        visuals.push({ kind: 'halo', color: '#ff785a', tier: a.tier, x: a.pos.x, y: a.pos.y, radius: a.radius + 10, sub: 'hot' });
      }
    }
    if (st.devourBuffLeft > 0) {
      st.devourBuffLeft -= Math.max(0, dt);
      if (st.devourBuffLeft <= 0) {
        a.sheet.removeSource('eliteAffix:usurperClaim');
        for (const sName of a.sheet.sourceNames()) {
          if (sName.endsWith(':devourBuff')) a.sheet.removeSource(sName);
        }
      } else if (!isAsleep) {
        visuals.push({ kind: 'halo', color: '#f5cb5c', tier: a.tier, x: a.pos.x, y: a.pos.y, radius: a.radius + 10, sub: 'armed' });
      }
    }

    for (const id of a.eliteAffixes) {
      const def = ELITE_AFFIXES[id];
      if (!def) continue;

      // --- Plies Reform (Carapaced) ---
      if (def.plies && a.plies < a.pliesMax && !isAsleep) {
        st.plyQuietSec += actorDt;
        if (st.plyQuietSec >= def.plies.reformSec) {
          a.plies = a.pliesMax;
          st.plyQuietSec = 0;
        }
      }

      // --- Poise Sunder Window (Unstoppable) ---
      if (def.poise) {
        if (a.poiseBroken && !st.wasPoiseBroken) st.sunderLeft = def.poise.sunderSec;
        st.wasPoiseBroken = a.poiseBroken;
        if (st.sunderLeft > 0) {
          st.sunderLeft = Math.max(0, st.sunderLeft - actorDt);
          if (!a.sheet.getSourceMods(`eliteAffix:${id}:sunder`)) {
            a.sheet.setSource(`eliteAffix:${id}:sunder`, [mod('damageTaken', 'more', def.poise.sunderVuln)]);
          }
          if (!isAsleep) visuals.push({ kind: 'halo', color: '#ff8855', tier: a.tier, x: a.pos.x, y: a.pos.y, radius: a.radius + 9, sub: 'sunder' });
        } else if (a.sheet.getSourceMods(`eliteAffix:${id}:sunder`)) {
          a.sheet.removeSource(`eliteAffix:${id}:sunder`);
        }
      }

      // --- Chromatic Attunement (Chromatic) ---
      if (def.tune) {
        if (a.tone !== st.lastTone) {
          st.lastTone = a.tone;
          if (a.tone && a.tone !== 'physical' && DAMAGE_TYPES.includes(a.tone)) {
            a.sheet.setSource(`eliteAffix:${id}:tone`, [mod(`${a.tone}Res`, 'flat', def.tune.resistBonus)]);
          } else {
            a.sheet.removeSource(`eliteAffix:${id}:tone`);
          }
        }
      }

      // --- Dome / Shadow Shroud ---
      if (def.dome && !isAsleep) {
        const waived = !!def.dome.litWaiver && a.statuses.some(s => s.id === 'burn' || s.id === 'shock' || s.id === 'sunscorched');
        if (!waived) {
          if (def.dome.projSlow) ctx.slowEnemyProjectilesIn(a, a.pos, def.dome.radius, def.dome.projSlow);
          const eyeMark = def.id === 'eye_of_the_storm' ? st.marks.find(m => m.affixId === id) : undefined;
          visuals.push({
            kind: 'dome', color: def.dome.color, tier: a.tier, x: a.pos.x, y: a.pos.y,
            radius: def.dome.radius, sub: def.dome.litWaiver ? 'veil' : 'dome',
            ...(eyeMark ? { progress: clamp(1 - eyeMark.left / Math.max(0.01, eyeMark.total), 0, 1) } : {}),
          });
        }
      }

      // --- CycleState (Thermic / Overdriven) ---
      if (def.cycleState) {
        const cs = def.cycleState;
        const gateOk = cs.belowLife === undefined || lifeFrac <= cs.belowLife;
        if (gateOk && engaged) {
          st.stateClock += step;
          const dur = st.stateHot ? cs.hotSec : cs.coolSec;
          if (st.stateClock >= dur) { st.stateClock = 0; st.stateHot = !st.stateHot; }
          const modsNow = st.stateHot ? cs.hotMods : cs.coolMods;
          a.sheet.setSource(`eliteAffix:${id}:phase`, modsNow);
          visuals.push({
            kind: 'halo', color: st.stateHot ? '#ff6a42' : '#74b8ff', tier: a.tier,
            x: a.pos.x, y: a.pos.y, radius: a.radius + (st.stateHot ? 11 : 7),
            sub: st.stateHot ? 'hot' : 'cool',
          });
        } else if (a.sheet.getSourceMods(`eliteAffix:${id}:phase`)) {
          a.sheet.removeSource(`eliteAffix:${id}:phase`);
        }
      }

      // --- Retaliate / Mirror-Bell ---
      if (def.retaliate?.parryWindow && engaged) {
        const pw = def.retaliate.parryWindow;
        if (st.parryActiveLeft > 0) {
          st.parryActiveLeft = Math.max(0, st.parryActiveLeft - step);
          visuals.push({
            kind: 'halo', color: def.color, tier: a.tier, x: a.pos.x, y: a.pos.y,
            radius: a.radius + 13, angle: a.facing, sub: 'parry',
          });
        } else {
          st.parryClock -= step;
          if (st.parryClock <= 0) {
            st.parryActiveLeft = pw.duration;
            st.parryFiredThisWindow = false;
            st.parryClock = pw.every;
          }
        }
      } else if (def.retaliate && !def.retaliate.parryWindow && st.retaliateReadyAt <= 0 && !isAsleep) {
        visuals.push({ kind: 'halo', color: def.color, tier: a.tier, x: a.pos.x, y: a.pos.y, radius: a.radius + 8, sub: 'spines' });
      }

      // --- Cadence: Crushing every Nth action ---
      if (def.cadence?.everyActions) {
        const isCasting = !!a.casting;
        if (isCasting && !st.lastCastCheck) {
          st.actionCount++;
          if (st.actionCount >= def.cadence.everyActions) {
            st.actionCount = 0;
            const aim = nearest ? { ...nearest.pos } : { x: a.pos.x + Math.cos(a.facing) * 55, y: a.pos.y + Math.sin(a.facing) * 55 };
            st.marks.push({
              affixId: id, kind: 'crushing', x: aim.x, y: aim.y, radius: def.cadence.radius,
              left: def.cadence.warning, total: def.cadence.warning, skill: def.cadence.skill, color: def.color,
            });
          }
        }
        if (!isAsleep && st.actionCount === def.cadence.everyActions - 1) {
          visuals.push({ kind: 'halo', color: def.color, tier: a.tier, x: a.pos.x, y: a.pos.y, radius: a.radius + 10, sub: 'armed' });
        }
      }

      // --- Wound Thresholds (Hoarfrost / Mire-Blood / Arc-Blood) ---
      if (def.threshold && lifeFrac < st.lowestLifeFrac) {
        const prevBand = Math.floor((1 - st.lowestLifeFrac + 1e-6) / def.threshold.stepFrac);
        const curBand = Math.floor((1 - lifeFrac + 1e-6) / def.threshold.stepFrac);
        const fired = st.thresholdsFired[id] ?? 0;
        if (curBand > Math.max(prevBand, fired)) {
          st.thresholdsFired[id] = curBand;
          if (def.threshold.mode === 'ring') {
            st.marks.push({
              affixId: id, kind: 'hoarfrost', x: a.pos.x, y: a.pos.y, radius: def.threshold.radius ?? 105,
              left: def.threshold.warning ?? 1.1, total: def.threshold.warning ?? 1.1,
              skill: def.threshold.skill, color: def.color,
            });
          } else if (def.threshold.mode === 'pool') {
            const cnt = def.threshold.count ?? 2;
            for (let k = 0; k < cnt; k++) {
              const ang = (Math.PI * 2 * k) / cnt + (a.id % 5) * 0.4;
              const p = ctx.walkable(a.pos.x + Math.cos(ang) * 34, a.pos.y + Math.sin(ang) * 34, 16, a.tier);
              ctx.placeZone(a, def.threshold.skill, p, 1);
            }
          } else if (def.threshold.mode === 'projectile') {
            const cnt = def.threshold.count ?? 3;
            for (let k = 0; k < cnt; k++) {
              ctx.fireProjectile(a, def.threshold.skill, a.facing + (Math.PI * 2 * k) / cnt, 1);
            }
          }
        }
      }

      // --- Crimson Siphon ---
      if (def.siphon) {
        if (st.siphonCdLeft > 0) st.siphonCdLeft = Math.max(0, st.siphonCdLeft - actorDt);
        else if (a.isStunned() || isAsleep) {
          if (st.siphonTargetId !== undefined) { st.siphonTargetId = undefined; st.siphonCdLeft = def.siphon.cooldown; }
        } else {
          let tgt = st.siphonTargetId !== undefined ? lookup(st.siphonTargetId) : undefined;
          if (!tgt || tgt.dead || tgt.untargetable || !sameStory(a, tgt) || gap(a.pos, tgt.pos) > def.siphon.breakRange || !ctx.clear(a.pos, tgt.pos, a.tier)) {
            if (st.siphonTargetId !== undefined) { st.siphonTargetId = undefined; st.siphonCdLeft = def.siphon.cooldown; tgt = undefined; }
            else if (nearest && gap(a.pos, nearest.pos) <= def.siphon.range && ctx.clear(a.pos, nearest.pos, a.tier)) {
              st.siphonTargetId = nearest.id; st.siphonTickLeft = def.siphon.tickSec; tgt = nearest;
            }
          }
          if (tgt) {
            st.siphonTickLeft -= actorDt;
            visuals.push({ kind: 'beam', color: def.color, tier: a.tier, x: a.pos.x, y: a.pos.y, bx: tgt.pos.x, by: tgt.pos.y, width: 3, sub: 'siphon' });
            if (st.siphonTickLeft <= 0) {
              st.siphonTickLeft = def.siphon.tickSec;
              ctx.hit(a, def.siphon.skill, tgt, 1);
              paidRecovery(a, a.healBy(a.maxLife() * def.siphon.healFrac), 'siphon');
            }
          }
        }
      }

      // --- Cinder-Seed Bowling ---
      if (def.billiards && engaged && nearest) {
        st.timers[id] = (st.timers[id] ?? def.billiards.initialDelay) - step;
        if (st.timers[id] <= 0 && st.bombs.length < 2) {
          st.timers[id] = def.billiards.cooldown;
          const mid = ctx.walkable((a.pos.x + nearest.pos.x) * 0.5, (a.pos.y + nearest.pos.y) * 0.5, 12, a.tier);
          const bombState: BilliardBomb = {
            actorId: 0, left: def.billiards.fuse, total: def.billiards.fuse,
            radius: def.billiards.radius, skill: def.billiards.skill, color: def.color,
            punted: false, vx: 0, vy: 0,
          };
          const prop = ctx.spawnProp(a, {
            name: 'Cinder-Seed', pos: mid, radius: 12, color: def.color, plies: 3, anchored: false,
            look: 'construct_sun', material: 'ember',
            onStruck: (attacker, self) => {
              if (attacker.team === a.team) return;
              const ang = Math.atan2(self.pos.y - attacker.pos.y, self.pos.x - attacker.pos.x);
              bombState.punted = true;
              bombState.vx = Math.cos(ang) * 340;
              bombState.vy = Math.sin(ang) * 340;
              bombState.left = Math.min(bombState.left, 0.9);
            },
          });
          bombState.actorId = prop.id;
          if (byIdBuilt) byId.set(prop.id, prop);
          (st.propIds[id] ??= []).push(prop.id);
          st.bombs.push(bombState);
        }
      }

      // --- Commander / Retinue Conductor ---
      if (def.commander) {
        const cmd = def.commander;
        const gid = a.eliteGroup?.id;
        const kin = gid !== undefined
          ? actors.filter(b => !b.dead && !b.owner && b.team === 'enemy' && b.eliteGroup?.id === gid && !b.eliteGroup.leader && sameStory(a, b))
          : [];
        const nearKin = kin.filter(b => gap(a.pos, b.pos) <= cmd.radius);
        if (cmd.leaderWardMods?.length) {
          if (nearKin.length > 0) {
            if (!a.sheet.getSourceMods(`eliteAffix:${id}:ward`)) a.sheet.setSource(`eliteAffix:${id}:ward`, cmd.leaderWardMods);
            if (!isAsleep) visuals.push({ kind: 'halo', color: '#64a8ff', tier: a.tier, x: a.pos.x, y: a.pos.y, radius: a.radius + 9, sub: 'ward' });
          } else if (a.sheet.getSourceMods(`eliteAffix:${id}:ward`)) {
            a.sheet.removeSource(`eliteAffix:${id}:ward`);
          }
        }
        if (cmd.devour && engaged && lifeFrac <= cmd.devour.belowLife && nearKin.length > 0) {
          st.timers[id + ':devour'] = (st.timers[id + ':devour'] ?? 3) - step;
          if (st.timers[id + ':devour'] <= 0) {
            st.timers[id + ':devour'] = cmd.devour.cooldown;
            const pawn = nearKin[0];
            st.marks.push({
              affixId: id, kind: 'ring', x: pawn.pos.x, y: pawn.pos.y, radius: pawn.radius + 14,
              left: cmd.devour.warning, total: cmd.devour.warning, color: def.color, pawnId: pawn.id, holdCaster: true,
            });
          }
        }
        if (cmd.revive && engaged && st.fallenRetinue.length > 0) {
          st.timers[id + ':revive'] = (st.timers[id + ':revive'] ?? 4) - step;
          if (st.timers[id + ':revive'] <= 0) {
            const idx = st.fallenRetinue.findIndex(r => r.tier === a.tier && gap(a.pos, r) <= cmd.revive!.range);
            if (idx >= 0) {
              const corpse = st.fallenRetinue.splice(idx, 1)[0];
              st.timers[id + ':revive'] = cmd.revive.cooldown;
              st.marks.push({
                affixId: id, kind: 'ring', x: corpse.x, y: corpse.y, radius: 28,
                left: cmd.revive.warning, total: cmd.revive.warning, color: def.color,
                skill: `__revive:${corpse.defId}:${corpse.level}`, holdCaster: true,
                originX: a.pos.x, originY: a.pos.y,
              });
            } else st.timers[id + ':revive'] = 2;
          }
        }
        if (cmd.artillery && engaged && nearest && nearKin.length > 0) {
          st.timers[id + ':artillery'] = (st.timers[id + ':artillery'] ?? 4) - step;
          if (st.timers[id + ':artillery'] <= 0 && gap(a.pos, nearest.pos) <= cmd.artillery.range) {
            st.timers[id + ':artillery'] = cmd.artillery.cooldown;
            const pawn = nearKin[0];
            const land = ctx.walkable(nearest.pos.x, nearest.pos.y, pawn.radius, a.tier);
            st.marks.push({
              affixId: id, kind: 'artillery', x: land.x, y: land.y, radius: cmd.artillery.radius,
              left: cmd.artillery.warning, total: cmd.artillery.warning, skill: cmd.artillery.skill,
              color: def.color, pawnId: pawn.id, originX: pawn.pos.x, originY: pawn.pos.y,
            });
          }
        }
        if (cmd.echoCast && engaged && nearKin.length > 0) {
          st.timers[id + ':echo'] = (st.timers[id + ':echo'] ?? 3.5) - step;
          if (st.timers[id + ':echo'] <= 0) {
            st.timers[id + ':echo'] = cmd.echoCast.cooldown;
            for (const body of [a, ...nearKin]) {
              st.marks.push({
                affixId: id, kind: 'echoCast', x: body.pos.x, y: body.pos.y,
                radius: body === a ? cmd.echoCast.radius : Math.round(cmd.echoCast.radius * 0.6),
                left: cmd.echoCast.warning, total: cmd.echoCast.warning, skill: cmd.echoCast.skill, color: def.color,
              });
            }
          }
        }
      }

      // --- Spatial / Prop / Gaze / Charge Cycles ---
      if (def.cycle && engaged) {
        const cyc = def.cycle;
        if (cyc.kind === 'chronoWake') {
          st.chronoSampleLeft -= step;
          if (st.chronoSampleLeft <= 0) {
            st.chronoSampleLeft = cyc.cooldown;
            st.marks.push({
              affixId: id, kind: 'chrono', x: a.pos.x, y: a.pos.y, radius: cyc.radius ?? 62,
              left: cyc.warning, total: cyc.warning, skill: cyc.skill, color: def.color,
            });
          }
        } else {
          // Maintain live Ward Totem healing / stun backlash
          if (cyc.kind === 'pylon' && cyc.wardHealFrac) {
            const pids = st.propIds[id] ?? [];
            const liveTotem = pids.map(pid => lookup(pid)).find(p => p && !p.dead && sameStory(a, p) && gap(a.pos, p.pos) <= 260);
            if (liveTotem) {
              paidRecovery(a, a.healBy(a.maxLife() * cyc.wardHealFrac * Math.max(0, dt)), 'pylon');
              visuals.push({ kind: 'beam', color: def.color, tier: a.tier, x: liveTotem.pos.x, y: liveTotem.pos.y, bx: a.pos.x, by: a.pos.y, width: 2.5, sub: 'totem' });
            }
          }
          st.timers[id] = (st.timers[id] ?? cyc.initialDelay) - step;
          if (st.timers[id] <= 0 && nearest && gap(a.pos, nearest.pos) <= cyc.range) {
            st.timers[id] = cyc.cooldown;
            if (cyc.kind === 'mortar') {
              const cnt = cyc.count ?? 3;
              for (let k = 0; k < cnt; k++) {
                const ang = (Math.PI * 2 * k) / cnt + (ctx.time % 3);
                const spread = k === 0 ? 0 : 58;
                const pt = ctx.walkable(nearest.pos.x + Math.cos(ang) * spread, nearest.pos.y + Math.sin(ang) * spread, 14, a.tier);
                st.marks.push({
                  affixId: id, kind: 'mortar', x: pt.x, y: pt.y, radius: cyc.radius ?? 52,
                  left: cyc.warning + k * 0.22, total: cyc.warning + k * 0.22,
                  skill: cyc.skill, color: def.color, originX: a.pos.x, originY: a.pos.y,
                });
              }
            } else if (cyc.kind === 'rush') {
              const ang = Math.atan2(nearest.pos.y - a.pos.y, nearest.pos.x - a.pos.x);
              const dist = Math.min(260, gap(a.pos, nearest.pos) + 55);
              st.marks.push({
                affixId: id, kind: 'rush', x: a.pos.x, y: a.pos.y,
                bx: a.pos.x + Math.cos(ang) * dist, by: a.pos.y + Math.sin(ang) * dist,
                radius: cyc.radius ?? 42, left: cyc.warning, total: cyc.warning,
                skill: cyc.skill, color: def.color, angle: ang, holdCaster: true,
              });
            } else if (cyc.kind === 'pylon') {
              // Retire prior pylon for this affix before planting a fresh one
              for (const pid of st.propIds[id] ?? []) { const old = lookup(pid); if (old && !old.dead) ctx.killSilent(old); }
              const ang = Math.atan2(nearest.pos.y - a.pos.y, nearest.pos.x - a.pos.x) + 0.65;
              const spot = ctx.walkable(a.pos.x + Math.cos(ang) * 145, a.pos.y + Math.sin(ang) * 145, 12, a.tier);
              const isTotem = !!cyc.wardHealFrac;
              const prop = ctx.spawnProp(a, {
                name: isTotem ? 'Ward Totem' : 'Storm Pylon', pos: spot, radius: 13,
                color: def.color, plies: cyc.plies ?? 3, anchored: true,
                look: isTotem ? 'construct_totem' : 'construct_pylon',
                material: isTotem ? 'wood' : 'metal',
                onStruck: (_atk, self) => {
                  if (isTotem && self.life <= 0 && !a.dead) {
                    a.applyStatus('stun', 0, 1.1, 'totem_shatter');
                  }
                },
              });
              st.propIds[id] = [prop.id];
              if (byIdBuilt) byId.set(prop.id, prop);
              if (cyc.skill) {
                st.marks.push({
                  affixId: id, kind: 'sniper', x: spot.x, y: spot.y, radius: 14,
                  left: cyc.warning, total: cyc.warning, skill: cyc.skill, color: def.color, pawnId: prop.id,
                });
              }
            } else if (cyc.kind === 'ring') {
              st.marks.push({
                affixId: id, kind: 'ring', x: a.pos.x, y: a.pos.y, radius: cyc.radius ?? 210,
                innerRadius: cyc.innerRadius ?? 95, left: cyc.warning, total: cyc.warning,
                skill: cyc.skill, color: def.color, holdCaster: true,
              });
            } else if (cyc.kind === 'shrine') {
              const mid = ctx.walkable((a.pos.x + nearest.pos.x) * 0.5, (a.pos.y + nearest.pos.y) * 0.5, 20, a.tier);
              st.shrines.push({ x: mid.x, y: mid.y, radius: cyc.radius ?? 85, left: cyc.duration ?? 2.4, total: cyc.duration ?? 2.4, playerDwell: 0, color: def.color });
            } else if (cyc.kind === 'sniper') {
              if (ctx.clear(a.pos, nearest.pos, a.tier)) {
                st.marks.push({
                  affixId: id, kind: 'sniper', x: nearest.pos.x, y: nearest.pos.y, radius: 18,
                  left: cyc.warning, total: cyc.warning, skill: cyc.skill, color: def.color,
                  targetId: nearest.id, holdCaster: true,
                });
              }
            } else if (cyc.kind === 'spindle') {
              const spot = ctx.walkable((a.pos.x + nearest.pos.x) * 0.5, (a.pos.y + nearest.pos.y) * 0.5, 14, a.tier);
              st.spindles.push({
                x: spot.x, y: spot.y, tier: a.tier, angle: a.facing, warmup: cyc.warning,
                left: (cyc.duration ?? 6) + cyc.warning, tickLeft: cyc.tick ?? 0.45,
                radius: cyc.radius ?? 135, spokes: cyc.spokes ?? 3, turnSpeed: cyc.turnSpeed ?? 0.75,
                tick: cyc.tick ?? 0.45, skill: cyc.skill!, color: def.color,
              });
            } else if (cyc.kind === 'graviton') {
              st.marks.push({
                affixId: id, kind: 'gravitonPull', x: a.pos.x, y: a.pos.y, radius: cyc.radius ?? 210,
                innerRadius: cyc.innerRadius ?? 95, left: cyc.warning, total: cyc.warning,
                skill: cyc.skill, color: def.color, holdCaster: true,
              });
            } else if (cyc.kind === 'blink') {
              if (gap(a.pos, nearest.pos) > 175) {
                const behindAng = nearest.facing + Math.PI;
                const dest = ctx.walkable(nearest.pos.x + Math.cos(behindAng) * (nearest.radius + a.radius + 26),
                  nearest.pos.y + Math.sin(behindAng) * (nearest.radius + a.radius + 26), a.radius, a.tier, a, a.pos);
                st.marks.push({
                  affixId: id, kind: 'blink', x: dest.x, y: dest.y, radius: a.radius + 8,
                  left: cyc.warning, total: cyc.warning, color: def.color, originX: a.pos.x, originY: a.pos.y,
                });
              }
            } else if (cyc.kind === 'gaze') {
              st.marks.push({
                affixId: id, kind: 'gaze', x: a.pos.x, y: a.pos.y, radius: cyc.range,
                left: cyc.warning, total: cyc.warning, skill: cyc.skill, color: def.color, holdCaster: true,
              });
            } else if (cyc.kind === 'ricochet' && cyc.skill) {
              const baseAng = Math.atan2(nearest.pos.y - a.pos.y, nearest.pos.x - a.pos.x);
              const cnt = cyc.count ?? 3;
              if (cyc.warning > 0) {
                st.marks.push({
                  affixId: id, kind: 'thorn', x: a.pos.x, y: a.pos.y, radius: a.radius + 14,
                  left: cyc.warning, total: cyc.warning, skill: cyc.skill, color: def.color,
                  angle: baseAng, count: cnt, spread: 0.28,
                });
              } else {
                for (let k = 0; k < cnt; k++) {
                  ctx.fireProjectile(a, cyc.skill, baseAng + (k - (cnt - 1) / 2) * 0.28, 1);
                }
              }
            }
          }
        }
      }

      // --- Empowered Keystones (Champion / Crowned) ---
      if (def.keystone && engaged) {
        const ks = def.keystone;
        if (ks.kind === 'soul_eater' && st.soulStacks > 0) {
          visuals.push({ kind: 'halo', color: def.color, tier: a.tier, x: a.pos.x, y: a.pos.y, radius: a.radius + 11, progress: st.soulStacks / 6, sub: 'souls' });
        } else if (ks.kind === 'chrono_anchor') {
          if (!st.propIds[id]?.length && !st.rewindUsed) {
            const spot = ctx.walkable(a.pos.x - Math.cos(a.facing) * 110, a.pos.y - Math.sin(a.facing) * 110, 14, a.tier);
            const hg = ctx.spawnProp(a, {
              name: 'Chrono Hourglass', pos: spot, radius: 14, color: def.color, plies: 4, anchored: true,
              look: 'construct_relic', material: 'crystal',
            });
            if (byIdBuilt) byId.set(hg.id, hg);
            st.propIds[id] = [hg.id];
          }
          const hg = st.propIds[id]?.[0] !== undefined ? lookup(st.propIds[id][0]) : undefined;
          if (hg && !hg.dead && sameStory(a, hg)) {
            visuals.push({ kind: 'line', color: def.color, tier: a.tier, x: a.pos.x, y: a.pos.y, bx: hg.pos.x, by: hg.pos.y, width: 1.8, warning: true, sub: 'chrono' });
            if (!st.rewindUsed && lifeFrac <= 0.32 && !st.marks.some(m => m.kind === 'rewind')) {
              st.rewindUsed = true;
              st.marks.push({
                affixId: id, kind: 'rewind', x: hg.pos.x, y: hg.pos.y, radius: a.radius + 16,
                left: 1.6, total: 1.6, color: def.color, pawnId: hg.id, holdCaster: true,
              });
            }
          }
        } else if (ks.kind === 'crucible_court' && ks.skill) {
          if (!st.spindles.some(sp => sp.followOwner)) {
            st.spindles.push({
              x: a.pos.x, y: a.pos.y, tier: a.tier, angle: 0, warmup: 1.4, left: 999999,
              tickLeft: 0.5, radius: ks.radius ?? 245, spokes: 2, turnSpeed: 0.62, tick: 0.5,
              skill: ks.skill, color: def.color, followOwner: true,
            });
          }
          visuals.push({ kind: 'dome', color: def.color, tier: a.tier, x: a.pos.x, y: a.pos.y, radius: ks.radius ?? 245, sub: 'crucible' });
        } else if (ks.kind === 'twin_vessel' && !st.twinSpawned && lifeFrac <= 0.5 && a.defId) {
          st.twinSpawned = true;
          const spot = ctx.walkable(a.pos.x + 48, a.pos.y - 36, a.radius, a.tier, a, a.pos);
          const twin = ctx.spawnMonster(a.defId, a.level, a.team, spot, a.tier, a);
          if (twin) {
            twin.noBounty = true;
            twin.name = `${a.name} (Shade)`;
            twin.color = '#7ae4ff';
            twin.sheet.setSource('eliteAffix:twinShade', [mod('life', 'more', -0.45), mod('damage', 'more', -0.55)]);
            twin.fillResources();
            ctx.flash?.(spot, twin.radius + 18, '#7ae4ff', a.tier, { moment: 'apparitionArrives' });
          }
        } else if (ks.kind === 'fourfold_seal') {
          const trigger60 = !st.seals60Used && lifeFrac <= 0.6;
          const trigger30 = !st.seals30Used && lifeFrac <= 0.3;
          if (trigger60 || trigger30) {
            if (trigger60) st.seals60Used = true; else st.seals30Used = true;
            const map = ensureById();
            for (const pid of st.propIds[id] ?? []) { const old = lookup(pid); if (old && !old.dead) ctx.killSilent(old); }
            const spawned: number[] = [];
            for (let k = 0; k < 3; k++) {
              const ang = (Math.PI * 2 * k) / 3 + 0.5;
              const pt = ctx.walkable(a.pos.x + Math.cos(ang) * 145, a.pos.y + Math.sin(ang) * 145, 12, a.tier);
              const seal = ctx.spawnProp(a, {
                name: 'Seal Crystal', pos: pt, radius: 12, color: def.color, plies: 1, anchored: true,
                look: 'lattice_crystal', material: 'crystal',
              });
              map.set(seal.id, seal);
              spawned.push(seal.id);
            }
            st.propIds[id] = spawned;
            st.sealWardLeft = 7.5;
          }
          if (st.sealWardLeft > 0) {
            const liveSeals = (st.propIds[id] ?? []).map(pid => lookup(pid)).filter((p): p is Actor => !!p && !p.dead && sameStory(a, p));
            st.sealWardLeft -= Math.max(0, dt);
            if (!liveSeals.length) {
              // Player shattered all 3 Seal Crystals → crack the Champion into Sundered Stagger!
              st.sealWardLeft = 0;
              a.sheet.removeSource(`eliteAffix:${id}:sealWard`);
              a.sheet.setSource(`eliteAffix:${id}:sealBroken`, [mod('damageTaken', 'more', 0.35)]);
              st.timers[id + ':sealBrokenLeft'] = 3.2;
              a.applyStatus('stun', 0, 2.2, 'fourfold_shatter');
              ctx.flash?.(a.pos, a.radius + 32, def.color, a.tier, { moment: 'sealBroken' });
            } else {
              a.sheet.setSource(`eliteAffix:${id}:sealWard`, [mod('damageTaken', 'more', -0.7)]);
              for (const s of liveSeals) {
                visuals.push({ kind: 'beam', color: def.color, tier: a.tier, x: s.pos.x, y: s.pos.y, bx: a.pos.x, by: a.pos.y, width: 2.5, sub: 'seal' });
              }
              visuals.push({ kind: 'halo', color: def.color, tier: a.tier, x: a.pos.x, y: a.pos.y, radius: a.radius + 12, sub: 'ward' });
            }
            if (st.sealWardLeft <= 0) {
              for (const s of liveSeals) ctx.killSilent(s);
              a.sheet.removeSource(`eliteAffix:${id}:sealWard`);
            }
          }
          if ((st.timers[id + ':sealBrokenLeft'] ?? 0) > 0) {
            st.timers[id + ':sealBrokenLeft'] -= Math.max(0, dt);
            if (st.timers[id + ':sealBrokenLeft'] <= 0) a.sheet.removeSource(`eliteAffix:${id}:sealBroken`);
          }
        } else if (ks.kind === 'eclipse_monarch' && ks.skill && ks.altSkill) {
          const prevPhase = Math.floor(st.eclipseClock / 8) % 2;
          st.eclipseClock += step;
          const phase = Math.floor(st.eclipseClock / 8) % 2; // 0 = Solar (close safe), 1 = Lunar (far safe)
          if (phase !== prevPhase || (st.timers[id + ':eclipsePulse'] ?? 0) <= 0) {
            st.timers[id + ':eclipsePulse'] = 4.0;
            st.marks.push({
              affixId: id,
              kind: phase === 0 ? 'eclipseSolar' : 'eclipseLunar',
              x: a.pos.x, y: a.pos.y,
              radius: phase === 0 ? 215 : 105,
              innerRadius: phase === 0 ? 92 : undefined,
              left: 1.5, total: 1.5,
              skill: phase === 0 ? ks.skill : ks.altSkill,
              color: phase === 0 ? '#ffcf66' : '#9ab8ff',
            });
          } else {
            st.timers[id + ':eclipsePulse'] -= step;
          }
          visuals.push({
            kind: 'halo', color: phase === 0 ? '#ffcf66' : '#9ab8ff', tier: a.tier,
            x: a.pos.x, y: a.pos.y, radius: a.radius + 14, sub: phase === 0 ? 'solar' : 'lunar',
          });
        }
      }
    }

    st.lowestLifeFrac = Math.min(st.lowestLifeFrac, lifeFrac);
    st.lastCastCheck = !!a.casting;

    if (st.marks.length > 0 || st.spindles.length > 0 || st.shrines.length > 0 || st.bombs.length > 0) {
      ensureById();
      const foes = getFoes();
    // --- Advance Pending Marks (new warnings never consume the frame that created them) ---
    const nextMarks: PendingMark[] = [];
    for (let mi = 0; mi < st.marks.length; mi++) {
      const m = st.marks[mi];
      if (m.holdCaster) {
        m.castX ??= a.pos.x;
        m.castY ??= a.pos.y;
        const displaced = gap(a.pos, { x: m.castX, y: m.castY }) > 32;
        if (a.isStunned() || a.heldBy !== undefined || isAsleep || displaced) continue;
        holdFeet = true;
      }
      if (mi < preMarkCount) m.left -= actorDt;

      // Update live sniper tracking / break on LoS loss
      if (m.kind === 'sniper' && m.targetId !== undefined) {
        const tgt = lookup(m.targetId);
        if (!tgt || tgt.dead || !sameStory(a, tgt) || gap(a.pos, tgt.pos) > 540 || !ctx.clear(a.pos, tgt.pos, a.tier)) continue;
        m.x = tgt.pos.x; m.y = tgt.pos.y;
      }
      // Cancel pylon arc if pylon was shattered!
      if (m.kind === 'sniper' && m.pawnId !== undefined) {
        const pyl = lookup(m.pawnId);
        if (!pyl || pyl.dead || !sameStory(a, pyl)) continue;
        m.x = pyl.pos.x; m.y = pyl.pos.y;
      }
      // Cancel chrono rewind if Hourglass was shattered!
      if (m.kind === 'rewind' && m.pawnId !== undefined) {
        const hg = lookup(m.pawnId);
        if (!hg || hg.dead) continue;
      }

      let rushHitsWall = false;
      if (m.kind === 'rush') {
        const aim = m.rushAim ??= { x: m.bx ?? m.x, y: m.by ?? m.y };
        const clipped = ctx.clip(a.pos, aim, a.tier);
        const dest = ctx.walkable(clipped.x, clipped.y, a.radius, a.tier, a, a.pos);
        m.bx = dest.x;
        m.by = dest.y;
        if (m.left <= 0) rushHitsWall = gap(clipped, aim) > 14 || ctx.pointSolid(aim.x, aim.y, a.radius * 0.7, a.tier);
      }
      if (m.left > 0) {
        const progress = clamp(1 - m.left / Math.max(0.01, m.total), 0, 1);
        if (m.kind === 'sniper' || m.kind === 'rush' || m.kind === 'rewind') {
          visuals.push({
            kind: 'line', color: m.color, tier: a.tier,
            x: a.pos.x, y: a.pos.y, bx: m.bx ?? m.x, by: m.by ?? m.y,
            width: m.kind === 'rush' ? m.radius : 3, warning: true, progress, sub: m.kind,
          });
        } else if (m.kind === 'gaze') {
          visuals.push({ kind: 'gaze', color: m.color, tier: a.tier, x: a.pos.x, y: a.pos.y, radius: m.radius, warning: true, progress });
        } else if (m.kind === 'thorn') {
          visuals.push({ kind: 'halo', color: m.color, tier: a.tier, x: a.pos.x, y: a.pos.y, radius: m.radius, angle: m.angle, warning: true, progress, sub: 'thorn' });
        } else {
          visuals.push({
            kind: 'ring', color: m.color, tier: a.tier, x: m.x, y: m.y,
            bx: m.originX, by: m.originY, radius: m.radius,
              innerRadius: m.kind === 'gravitonPull' ? GRAVITON_CORE_RADIUS : m.innerRadius,
            warning: true, progress, sub: m.kind,
          });
        }
        nextMarks.push(m);
        continue;
      }

      // Resolve completed mark!
      if (m.kind === 'thorn' && m.skill) {
        const cnt = m.count ?? 3, sp = m.spread ?? 0.34, base = m.angle ?? a.facing;
        for (let k = 0; k < cnt; k++) ctx.fireProjectile(a, m.skill, base + (k - (cnt - 1) / 2) * sp, 1);
      } else if (m.kind === 'rush' && m.skill) {
        const startX = a.pos.x, startY = a.pos.y;
        const dest = { x: m.bx ?? m.x, y: m.by ?? m.y };
        for (const v of foes) {
          if (pointSegDist(v.pos.x, v.pos.y, startX, startY, dest.x, dest.y) <= m.radius + v.radius) {
            ctx.hit(a, m.skill, v, 1);
          }
        }
        a.pos.x = dest.x; a.pos.y = dest.y;
        ctx.flash?.(dest, m.radius, m.color, a.tier, {
          skill: m.skill, seg: { ax: startX, ay: startY, bx: dest.x, by: dest.y },
        });
        if (rushHitsWall) {
          a.applyStatus('stun', 0, 1.8, 'stampede_crash');
          ctx.flash?.(dest, a.radius + 18, m.color, a.tier, { moment: 'collision' });
        }
      } else if (m.kind === 'sniper' && m.skill) {
        if (m.targetId !== undefined) {
          const tgt = lookup(m.targetId);
          if (tgt && !tgt.dead && ctx.clear(a.pos, tgt.pos, a.tier)) {
            ctx.hit(a, m.skill, tgt, 1);
            ctx.flash?.(tgt.pos, m.radius, m.color, a.tier, { skill: m.skill });
          }
        } else if (m.pawnId !== undefined) {
          const pyl = lookup(m.pawnId);
          if (pyl && !pyl.dead) {
            for (const v of foes) {
              if (pointSegDist(v.pos.x, v.pos.y, a.pos.x, a.pos.y, pyl.pos.x, pyl.pos.y) <= m.radius + v.radius) {
                ctx.hit(a, m.skill, v, 1);
              }
            }
            ctx.flash?.(pyl.pos, m.radius, m.color, a.tier, {
              skill: m.skill, seg: { ax: a.pos.x, ay: a.pos.y, bx: pyl.pos.x, by: pyl.pos.y },
            });
          }
        }
      } else if (m.kind === 'gravitonPull') {
        for (const v of foes) {
          const d = gap(a.pos, v.pos);
          if (d <= m.radius + v.radius && d > GRAVITON_CORE_RADIUS && ctx.clear(a.pos, v.pos, a.tier)) {
            const to = ctx.walkable(v.pos.x + (a.pos.x - v.pos.x) * 0.45, v.pos.y + (a.pos.y - v.pos.y) * 0.45, v.radius, v.tier, v, v.pos);
            v.pos.x = to.x; v.pos.y = to.y;
          }
        }
        ctx.flash?.(a.pos, m.radius, m.color, a.tier, { moment: 'anchorSet', innerRadius: GRAVITON_CORE_RADIUS });
        nextMarks.push({
          affixId: m.affixId, kind: 'gravitonSlam', x: a.pos.x, y: a.pos.y,
          radius: m.innerRadius ?? 95, left: 0.75, total: 0.75, skill: m.skill, color: m.color,
        });
      } else if (m.kind === 'blink') {
        ctx.flash?.({ x: m.originX ?? a.pos.x, y: m.originY ?? a.pos.y }, a.radius + 10, m.color, a.tier, { moment: 'decoySwap' });
        a.pos.x = m.x; a.pos.y = m.y;
        a.aiPlantUntil = Math.max(a.aiPlantUntil, ctx.time + 0.5);
        ctx.flash?.({ x: m.x, y: m.y }, m.radius, m.color, a.tier, { moment: 'apparitionArrives' });
      } else if (m.kind === 'gaze' && m.skill) {
        ctx.flash?.(a.pos, 48, m.color, a.tier, { skill: m.skill });
        for (const v of foes) {
          if (gap(a.pos, v.pos) > m.radius || !ctx.clear(a.pos, v.pos, a.tier)) continue;
          const angToRare = Math.atan2(a.pos.y - v.pos.y, a.pos.x - v.pos.x);
          if (Math.abs(angleDiff(v.facing, angToRare)) < 1.35) ctx.hit(a, m.skill, v, 1);
        }
      } else if (m.kind === 'rewind') {
        const hg = m.pawnId !== undefined ? lookup(m.pawnId) : undefined;
        if (hg && !hg.dead) {
          a.pos.x = hg.pos.x; a.pos.y = hg.pos.y;
          paidRecovery(a, a.healBy(a.maxLife() * 0.3), 'rewind');
          ctx.flash?.(hg.pos, m.radius, m.color, a.tier, { moment: 'delayedCast' });
          ctx.killSilent(hg);
        }
      } else if (m.kind === 'artillery' && m.skill) {
        const pawn = m.pawnId !== undefined ? lookup(m.pawnId) : undefined;
        if (pawn && !pawn.dead) { pawn.pos.x = m.x; pawn.pos.y = m.y; pawn.applyStatus('stun', 0, 1.0, 'hurled_pawn'); }
        ctx.flash?.({ x: m.x, y: m.y }, m.radius, m.color, a.tier, { skill: m.skill });
        for (const v of foes) {
          if (gap(v.pos, m) <= m.radius + v.radius) ctx.hit(a, m.skill, v, 1);
        }
      } else if (m.pawnId !== undefined && !m.skill) {
        // Taskmaster devour completion
        const pawn = lookup(m.pawnId);
        const cmd = ELITE_AFFIXES[m.affixId]?.commander?.devour;
        if (pawn && !pawn.dead && cmd && sameStory(a, pawn) && gap(a.pos, pawn.pos) <= cmd.range) {
          ctx.flash?.(pawn.pos, pawn.radius + 16, m.color, a.tier, { moment: 'graftTakes' });
          ctx.killCredited(pawn, a);
          paidRecovery(a, a.healBy(a.maxLife() * cmd.healFrac), 'devour');
          a.sheet.setSource(`eliteAffix:${m.affixId}:devourBuff`, cmd.buffMods);
          st.devourBuffLeft = cmd.buffSec;
        }
      } else if (m.skill?.startsWith('__revive:')) {
        const [, defId, lvlStr] = m.skill.split(':');
        const cmd = ELITE_AFFIXES[m.affixId]?.commander?.revive;
        const raised = ctx.spawnMonster(defId, Number(lvlStr) || a.level, a.team, { x: m.x, y: m.y }, a.tier, a);
        if (raised && cmd) {
          raised.noBounty = true;
          raised.life = Math.max(1, raised.maxLife() * cmd.lifeFrac);
          if (a.eliteGroup) bindEliteRetinue(a, [raised], a.eliteGroup.id);
          ctx.flash?.({ x: m.x, y: m.y }, m.radius, m.color, a.tier, { moment: 'corpsesRaised' });
        }
      } else if (m.skill) {
        ctx.flash?.({ x: m.x, y: m.y }, m.radius, m.color, a.tier, { skill: m.skill, innerRadius: m.innerRadius });
        for (const v of foes) {
          const d = gap(v.pos, m);
          if (d >= (m.innerRadius ?? 0) && d <= m.radius + v.radius && ctx.clear(m, v.pos, a.tier)) {
            ctx.hit(a, m.skill, v, 1);
          }
        }
      }
    }
    st.marks = nextMarks;

    // --- Advance Spindles (Prism-Spindle & Crucible-Bound) ---
    const nextSpindles: SpindleInstance[] = [];
    for (const sp of st.spindles) {
      const spDt = sp.followOwner ? actorDt : Math.max(0, dt);
      if (sp.followOwner) { sp.x = a.pos.x; sp.y = a.pos.y; sp.tier = a.tier; }
      sp.left -= spDt;
      if (sp.left <= 0) continue;
      const warn = sp.warmup > 0;
      if (warn) sp.warmup = Math.max(0, sp.warmup - spDt);
      else sp.angle = (sp.angle + sp.turnSpeed * spDt) % (Math.PI * 2);
      sp.tickLeft -= warn ? 0 : spDt;
      const fire = !warn && spDt > 0 && sp.tickLeft <= 0;
      if (fire) sp.tickLeft = sp.tick;
      const hitIds = new Set<number>();
      for (let i = 0; i < sp.spokes; i++) {
        const ang = sp.angle + (i * Math.PI * 2) / sp.spokes;
        const rawEnd = { x: sp.x + Math.cos(ang) * sp.radius, y: sp.y + Math.sin(ang) * sp.radius };
        const end = ctx.clip(sp, rawEnd, sp.tier);
        visuals.push({
          kind: 'spindle', color: sp.color, tier: sp.tier,
          x: sp.x, y: sp.y, bx: end.x, by: end.y, radius: sp.radius, width: 10,
          warning: warn, progress: warn ? 1 - sp.warmup / 1.5 : 1,
        });
        if (fire) {
          for (const v of foes) {
            if (hitIds.has(v.id) || pointSegDist(v.pos.x, v.pos.y, sp.x, sp.y, end.x, end.y) > 10 + v.radius) continue;
            hitIds.add(v.id);
            ctx.hit(a, sp.skill, v, 1);
          }
        }
      }
      nextSpindles.push(sp);
    }
    st.spindles = nextSpindles;

    // --- Advance Contested Dominion Shrines (Usurper) ---
    const nextShrines: ShrineInstance[] = [];
    for (const sh of st.shrines) {
      sh.left -= Math.max(0, dt);
      const heroIn = foes.find(v => !v.isMinion() && gap(v.pos, sh) <= sh.radius);
      if (heroIn) sh.playerDwell += Math.max(0, dt);
      if (sh.playerDwell >= 1.0) {
        if (heroIn) ctx.grantPlayerShrineBuff(heroIn);
        ctx.flash?.({ x: sh.x, y: sh.y }, sh.radius, '#7ef7b8', a.tier, { moment: 'shrineBlessing' });
        continue;
      }
      if (sh.left <= 0) {
        a.sheet.setSource('eliteAffix:usurperClaim', [
          mod('damage', 'increased', 0.2), mod('attackSpeed', 'increased', 0.22), mod('moveSpeed', 'increased', 0.18),
        ]);
        st.devourBuffLeft = Math.max(st.devourBuffLeft, 6);
        ctx.flash?.({ x: sh.x, y: sh.y }, sh.radius, sh.color, a.tier, { moment: 'regentRises' });
        continue;
      }
      visuals.push({
        kind: 'shrine', color: sh.color, tier: a.tier, x: sh.x, y: sh.y, radius: sh.radius,
        progress: sh.playerDwell > 0 ? sh.playerDwell : 1 - sh.left / sh.total,
        sub: sh.playerDwell > 0 ? 'player' : 'enemy',
      });
      nextShrines.push(sh);
    }
    st.shrines = nextShrines;

    // --- Advance Cinder-Seed Bowling Bombs ---
    const nextBombs: BilliardBomb[] = [];
    for (const b of st.bombs) {
      const prop = lookup(b.actorId);
      if (!prop || prop.dead) continue;
      b.left -= Math.max(0, dt);
      if (b.punted && dt > 0) {
        const nx = prop.pos.x + b.vx * dt, ny = prop.pos.y + b.vy * dt;
        const clamped = ctx.walkable(nx, ny, prop.radius, prop.tier, prop, prop.pos);
        prop.pos.x = clamped.x; prop.pos.y = clamped.y;
        const hitEnemy = actors.find(e => !e.dead && !e.passive && e.team === a.team && e !== prop && sameStory(e, prop) && gap(e.pos, prop.pos) <= e.radius + prop.radius + 14);
        if (hitEnemy) b.left = 0;
      }
      if (b.left <= 0) {
        ctx.flash?.(prop.pos, b.radius, b.punted ? '#88ff99' : b.color, prop.tier, { skill: b.skill });
        if (b.punted) {
          const ownerDmg = Math.max(1, a.sheet.get('damage'));
          for (const e of actors) {
            if (!e.dead && !e.passive && e.team === a.team && e !== prop && sameStory(e, prop) && gap(e.pos, prop.pos) <= b.radius + e.radius) {
              ctx.hit(foes[0] ?? a, b.skill, e, 2.0 * ownerDmg);
            }
          }
        } else {
          for (const v of foes) {
            if (gap(v.pos, prop.pos) <= b.radius + v.radius) ctx.hit(a, b.skill, v, 1);
          }
        }
        ctx.killSilent(prop);
        continue;
      }
      visuals.push({
        kind: 'orb', color: b.punted ? '#88ff99' : b.color, tier: prop.tier,
        x: prop.pos.x, y: prop.pos.y, radius: b.radius, warning: true, progress: 1 - b.left / b.total,
      });
      nextBombs.push(b);
    }
    st.bombs = nextBombs;
    }

    if (holdFeet) {
      if (!a.sheet.getSourceMods('eliteAffix:hold')) a.sheet.setSource('eliteAffix:hold', [mod('moveSpeed', 'more', -1)]);
    } else if (a.sheet.getSourceMods('eliteAffix:hold')) {
      a.sheet.removeSource('eliteAffix:hold');
    }
  }

  if (byIdBuilt) byId.clear();
  return visuals;
}

/** Stable imminent-threat query for AI / Companion / Veteran / Sim-Agent dodge
 *  minds (`World.imminentThreatTo`). Returns persistent state references (`m` or
 *  `b`) so `actor.aiDodgeRef` rolls its reaction once per telegraph. */
export function eliteAffixThreatTo(
  actors: readonly Actor[],
  actor: Actor,
  pad: number,
  horizon: number,
  hostileTo: (caster: Actor, target: Actor) => boolean,
  actorById?: (id: number) => Actor | undefined,
): { ref: object; pos: Vec2; radius: number; eta: number; casterPos?: Vec2 } | null {
  let best: { ref: object; pos: Vec2; radius: number; eta: number; casterPos?: Vec2 } | null = null;
  let byIdBuilt = false;

  for (let ei = 0; ei < actors.length; ei++) {
    const e = actors[ei];
    if (e === actor || !activeElite(e) || !e.eliteState || !sameStory(e, actor) || !hostileTo(e, actor)) continue;
    const st = e.eliteState;
    for (let mi = 0; mi < st.marks.length; mi++) {
      const m = st.marks[mi];
      if (m.left <= 0 || m.left > horizon) continue;
      if (m.kind === 'blink' || m.kind === 'rewind' || m.kind === 'thorn' || (!m.skill && m.pawnId !== undefined) || m.skill?.startsWith('__revive:')) continue;
      if (m.kind === 'rush') {
        const ax = e.pos.x, ay = e.pos.y, bx = m.bx ?? m.x, by = m.by ?? m.y;
        const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
        const t = len2 > 1e-6 ? clamp(((actor.pos.x - ax) * dx + (actor.pos.y - ay) * dy) / len2, 0, 1) : 0;
        const cx = ax + dx * t, cy = ay + dy * t;
        const r = m.radius + pad;
        if (gap(actor.pos, { x: cx, y: cy }) <= r && (!best || m.left < best.eta)) {
          best = { ref: m, pos: { x: cx, y: cy }, radius: r, eta: m.left, casterPos: { x: e.pos.x, y: e.pos.y } };
        }
        continue;
      }
      if (m.kind === 'sniper') {
        if (m.targetId === actor.id && (!best || m.left < best.eta)) {
          best = { ref: m, pos: { x: actor.pos.x, y: actor.pos.y }, radius: m.radius + pad, eta: m.left, casterPos: { x: e.pos.x, y: e.pos.y } };
        }
        continue;
      }
      if (m.kind === 'gaze') continue; // countered by facing/LoS rather than a ground disc
      const d = gap(actor.pos, m);
      if (m.innerRadius !== undefined && d < Math.max(0, m.innerRadius - pad)) continue; // safely inside the eye!
      const r = m.radius + pad;
      if (d <= r && (!best || m.left < best.eta)) {
        best = { ref: m, pos: { x: m.x, y: m.y }, radius: r, eta: m.left, casterPos: { x: e.pos.x, y: e.pos.y } };
      }
    }
    for (let bi = 0; bi < st.bombs.length; bi++) {
      const b = st.bombs[bi];
      if (b.punted || b.left <= 0 || b.left > horizon) continue;
      if (!byIdBuilt) {
        threatByIdScratch.clear();
        for (let xi = 0; xi < actors.length; xi++) {
          const x = actors[xi];
          threatByIdScratch.set(x.id, x);
        }
        byIdBuilt = true;
      }
      const prop = threatByIdScratch.get(b.actorId) ?? actorById?.(b.actorId);
      if (!prop || prop.dead) continue;
      const r = b.radius + pad;
      if (gap(actor.pos, prop.pos) <= r && (!best || b.left < best.eta)) {
        best = { ref: b, pos: { x: prop.pos.x, y: prop.pos.y }, radius: r, eta: b.left, casterPos: { x: e.pos.x, y: e.pos.y } };
      }
    }
  }
  if (byIdBuilt) threatByIdScratch.clear();
  return best;
}

/** Boot-time & probe registry validation. */
export function eliteAffixErrors(skillExists?: (id: string) => boolean): string[] {
  const errors: string[] = [];
  for (const [id, def] of Object.entries(ELITE_AFFIXES)) {
    if (id !== def.id || !def.name || !def.hint || !def.color || def.minLevel < 1 || def.weight < 0) {
      errors.push(`eliteAffix ${id}: invalid metadata`);
    }
    for (const m of [
      ...(def.mods ?? []), ...(def.cycleState?.coolMods ?? []), ...(def.cycleState?.hotMods ?? []),
      ...(def.commander?.followerMods ?? []), ...(def.commander?.leaderWardMods ?? []),
      ...(def.commander?.devour?.buffMods ?? []), ...(def.commander?.martyr?.buffMods ?? []),
      ...(def.commander?.heir?.mods ?? []),
    ]) {
      if (!Object.hasOwn(STAT_DEFS, m.stat) || !Number.isFinite(m.value)) {
        errors.push(`eliteAffix ${id}: invalid modifier stat '${m.stat}'`);
      }
    }
    const skills = [
      def.wake?.skill, def.cycle?.skill, def.retaliate?.skill, def.cadence?.skill,
      def.threshold?.skill, def.siphon?.skill, def.billiards?.skill,
      def.commander?.martyr?.skill, def.commander?.artillery?.skill, def.commander?.echoCast?.skill,
      def.keystone?.skill, def.keystone?.altSkill,
    ];
    for (const s of skills) {
      if (s && skillExists && !skillExists(s)) errors.push(`eliteAffix ${id}: unknown skill '${s}'`);
    }
  }
  return errors;
}
