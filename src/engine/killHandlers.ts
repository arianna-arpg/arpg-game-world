// ---------------------------------------------------------------------------
// KILL HANDLERS — the per-kind bounty registry consumed by World.kill().
//
// When an enemy falls, every registered rule whose tag/predicate matches runs
// with a KillCtx: the kill-time window onto the world (credit, the zone, the
// sim's overlay fields) plus the bounty verbs (xp, gems, toasts, ledger bumps,
// flashes, spawns). Core rows (the warlord, the Crowned, the Eldritch cleanse)
// self-seed below; a content package contributes its own kill-bounty from its
// def file with ONE registerKillHandler call — no engine edits. Rows whose
// bodies must close over World RUN-STATE (realm contexts, the dive's haul, the
// hunt's beast ref, the built-boss site) live on World.worldKillRules instead —
// same KillRule shape, the rouseRules pattern — because module rows must stay
// STATELESS (one registry serves every World the process boots, sim arenas
// included).
//
// Rules are independent by contract: a multi-matching actor (a Crowned,
// corrupted miniboss...) runs every matching row, and no row may read another
// row's effects or rely on dispatch order.
// ---------------------------------------------------------------------------

import type { Vec2 } from '../core/math';
import { worldMoment } from '../data/worldMoments';
import { WORLD_DRIVES } from '../world/drives';
import { FACTIONS, MONSTERS, factionStance } from '../data/monsters';
import { LEDGER_BOSS_SLAIN, bossSlainKey } from '../meta/account';
import { LEDGER_RUN_BOSS_SLAIN } from '../data/foundationalArts';
import type { ZoneDef } from '../data/zones';
import type { OverlayView } from '../world/overlay';
import type { WorldSim } from '../world/sim';
import type { Actor } from './actor';

/** The kill-time window a bounty row acts through — a facade over World, so
 *  rows never touch engine internals beyond these verbs. */
export interface KillCtx {
  /** The slain enemy. */
  readonly actor: Actor;
  /** Whoever landed the killing blow (a hero, a minion, a rival monster), or
   *  null for environmental / decay deaths. */
  readonly killer: Actor | null;
  /** Player-side credit: no killer, or the killer fights for the player. Most
   *  bounties pay whoever lands the blow; credit-gated rows test this. */
  readonly credit: boolean;
  readonly zone: ZoneDef;
  /** The living-world sim — package overlay fields (typed caches), warlords,
   *  incursions, reputation. */
  readonly sim: WorldSim;
  readonly time: number;
  grantXp(amount: number): void;
  /** One gem DROP at `at` through World.dropGemAt's whole policy — under
   *  THE MEMORY LAW it lands as a Memory whose provenance the facade binds
   *  to the SLAIN BODY (its def id + rolled elite tier), so a row's payout
   *  leans toward the kit of the thing that fell; a body without a def
   *  wears the found word. Rows name no provenance of their own. */
  dropGemAt(at: Vec2): void;
  /** Resolve a LOOT TABLE (a data/loottables.ts id) and lay every result on
   *  the ground at `at` — THE spoils verb. A named payout is a table id on the
   *  paying def's own row, never a mint spelled out inside a rule: a rule that
   *  wants themed gear names its table, and the economy stays in one file.
   *  The results route through the ordinary drop primitives, so THE SPOILS LAW
   *  (sealed ground mints nothing) and every other drop policy hold for free —
   *  this verb owns no policy of its own. Unknown ids warn once and drop
   *  nothing (resolveLootTable's law); packages should validate their ids. */
  dropLootTable(tableId: string, at: Vec2): void;
  text(at: Vec2, msg: string, color: string, size?: number): void;
  /** World news (an event's epilogue, a front turning) onto THE NOTICE
   *  FEED — screen-anchored, channel-muted; never a floater at a body. */
  rememberNews?(msg: string): void;
  /** Place the consequence at the slain actor and keep its full account in world news. */
  reportStudy(form:'mastery'|'bounty', subject:string|undefined, news:string, color:string):void;
  reportFall(beat: import('../data/encounterOmens').EncounterOmen, news: string, color: string): void;
  chartDestination?(effect:import('../data/worldMoments').WorldMoment,destination:string,color:string,seconds:number,group:string):void;
  retireMoments?(group: string): void;
  notice(msg: string, color?: string, size?: number, channel?: string): void;
  /** Run-ledger bump. KEYS ARE CROSS-FILE CONTRACTS — unlock predicates read
   *  them verbatim (hunt tiers, Warbands' crowned_killed, the Conclave's
   *  eldritch_repelled...); never rename one. */
  bumpLedger(key: string, by?: number): void;
  /** LIFETIME-ledger bump: writes the ACCOUNT ledger directly (knowledge that
   *  outlives the run — the craft-lore stance), gated on the mode stage's
   *  metaProgression policy (returns the current count unchanged when meta is
   *  off). `flush` also marks the account save dirty — reserve it for the
   *  moments worth a durable write (first sighting, tier crossings, mastery);
   *  routine counts ride the next scheduled account save. */
  bumpAccountLedger(key: string, by?: number, flush?: boolean): number;
  flash(at: Vec2, radius: number, color: string, life?: number, flashVisual?: string, tier?: number, details?: {facing?:number;bonework?:import('../data/boneworkArt').BoneworkCue;seetheCue?:import('../data/seetheArt').SeetheCue}): void;
  /** Spawn a hostile at a clamped position (the cultist's blood-demon verb). */
  spawnHostileAt(defId: string, level: number, at: Vec2): Actor;
  /** Force-recede every creep-fabric source heart within `r` of `at` (the
   *  cleanse payoff verb — an epicenter falls, the skin recoils). Returns
   *  how many patches began recoiling; 0 where no field lives. `kind`
   *  scopes the purge to one registered creep id (growCreepAt's twin dial
   *  — an event's cure purges its OWN skin, never the land's). */
  cleanseCreepAt(at: Vec2, r: number, kind?: string): number;
  /** THE GROW VERB — cleanseCreepAt's symmetric twin: feed the creep fabric
   *  instead of purging it. Revives recoiling patches of the KIND within
   *  `r` of `at`, and plants a fresh patch there when no live one claims
   *  the ground (through World.creepEnsure — the field is built on demand,
   *  so any zone can take the skin; `announce` prints the lane grammar's
   *  arrival line once per visit, on the kind's first patch). Returns how
   *  many patches began growing; 0 where the kind is unregistered, the
   *  zone builds no field (boundless), or the field is saturated — the
   *  refusal is always polite. Event rows: gate the call on the event's
   *  LIVE state and tear down via cleanseCreepAt — grown skin is borrowed
   *  weather, never a scar (the fabric itself rebuilds clean each visit). */
  growCreepAt(at: Vec2, kindId: string, r: number,
    opts?: { reach?: number; bornFrac?: number; tier?: number; onFirstPlant?: () => void; announce?: { text: string; color?: string } }): number;
  /** The sim's overlay view (the warlord power-break feeds it). */
  simView(): OverlayView;
}

/** One per-kind kill bounty. `tag` is the fast path (actor.tag equality);
 *  `when` AND-composes for the non-tag facts (rarity, faction, credit gates).
 *  A tag may carry SEVERAL rows (the warlord's credited bounty + its
 *  always-fires power-break are two). */
export interface KillRule {
  /** Stable id — re-registering an id replaces that row in place (HMR-safe),
   *  mirroring registerStamp's override behavior. */
  id: string;
  /** Fires when actor.tag equals this (omit for predicate-only rows). */
  tag?: string;
  /** Extra predicate, AND-composed with `tag`. */
  when?(ctx: KillCtx): boolean;
  run(ctx: KillCtx): void;
}

const KILL_RULES: KillRule[] = [];

/** Register a per-kind kill bounty (see KillRule). Package def files call this
 *  at module scope; rows must be STATELESS — a package's run-state belongs on
 *  its overlay field, reached through ctx.sim. */
export function registerKillHandler(rule: KillRule): void {
  const i = KILL_RULES.findIndex(r => r.id === rule.id);
  if (i >= 0) {
    console.warn(`[kill] re-registering rule '${rule.id}' — overriding`);
    KILL_RULES[i] = rule;
    return;
  }
  KILL_RULES.push(rule);
}

export function killRules(): readonly KillRule[] { return KILL_RULES; }

/** Does a rule match this kill? (Shared by module rows and World.worldKillRules.) */
export function killRuleMatches(rule: KillRule, ctx: KillCtx): boolean {
  if (rule.tag && ctx.actor.tag !== rule.tag) return false;
  return rule.when ? rule.when(ctx) : true;
}

// --- Core rows (engine-owned kinds) -----------------------------------------

// FACTION DRIVES (world/drives.ts): a member's death feeds its faction's
// registered meters — dread climbs with the bodies, and any monster rule
// can read it (AICondition.drive, scope 'faction'). Meter-driven nerve,
// no script fires.
registerKillHandler({
  id: 'faction_drive_feed',
  when: ctx => !!ctx.actor.faction,
  run: ctx => {
    for (const spec of Object.values(WORLD_DRIVES)) {
      if (spec.scope === 'faction' && spec.onMemberDeath) {
        ctx.sim.drives.bump(spec.id, spec.onMemberDeath, ctx.actor.faction!);
      }
    }
  },
});

// THE GILDED HOARD: a hoard-bearer's death pays a gem burst on top of
// whatever its sack spills (the sack itself returns in World.kill — nothing
// a scamp snatched is ever lost; this is the chase's own prize). Tag-keyed
// like every sibling row: any def wearing 'gilded_hoard' joins the payout.
registerKillHandler({
  id: 'scamp_hoard',
  when: ctx => ctx.actor.tag === 'gilded_hoard' && ctx.credit,
  run: ctx => {
    for (let i = 0; i < 3; i++) ctx.dropGemAt(ctx.actor.pos); // the gems spilling ARE the read (M-SPILL: no caption)
  },
});

// A slain warlord pays the player a bounty and a rival's gratitude.
// (Its faction's power breaks in the next row — credit or not, the body counts.)
registerKillHandler({
  id: 'warlord_bounty',
  tag: 'warlord',
  when: ctx => ctx.credit && !!ctx.actor.faction,
  run: ctx => {
    ctx.grantXp(200 + ctx.zone.level * 40);
    ctx.dropGemAt(ctx.actor.pos);
    ctx.dropGemAt(ctx.actor.pos);
    const rival = Object.keys(FACTIONS).find(o => factionStance(ctx.actor.faction!, o) === 'hostile');
    if (rival) ctx.sim.reputation.add(rival, 25);
  },
});

// Whoever lands the blow, a warlord's fall breaks its faction's power and
// stills its wars — the field state must track the body, credit or not.
registerKillHandler({
  id: 'warlord_break',
  tag: 'warlord',
  when: ctx => !!ctx.actor.faction,
  run: ctx => {
    ctx.sim.warlord.onWarlordKilled(ctx.actor.faction!, ctx.time, ctx.simView());
    ctx.bumpLedger('warlords_killed'); // → unlocks Demon Invasions
    const fname = (FACTIONS[ctx.actor.faction!]?.name ?? ctx.actor.faction!).replace(/^the /, '');
    ctx.reportFall('sceptre', `${fname} warlord slain! Their power breaks.`, '#d6ae67');
  },
});

// A Crowned champion's fall drives the Warbands package unlock (counts
// whoever lands the blow, like a warlord).
registerKillHandler({
  id: 'crowned',
  when: ctx => ctx.actor.rarity === 'crowned',
  run: ctx => {
    ctx.bumpLedger('crowned_killed');
    ctx.flash(ctx.actor.pos, ctx.actor.radius + 8, '#e64db4', 0.45, worldMoment('crownBreak'));
  },
});

// THE OBJECTIVE WEB's boss tally (meta/account.ts LEDGER_BOSS_SLAIN): a
// credited kill of any BOSS-flagged kind (MonsterDef.boss — the marquee's
// own classification, never the presentation-only bossBar) counts once for
// all bosses and once under the body's LIVE faction (event/war spawns
// re-flag it) — the Necromancer's "five bosses of the undead" reads the
// latter. ACCOUNT-DIRECT (the bestiary stance, flushed): a deed must never
// wait on a merge, nor double through one. Scene spawns (noBounty) teach
// nothing here, as in the bestiary — a rewardless stage stays rewardless.
registerKillHandler({
  id: 'boss_slain_tally',
  when: ctx => ctx.credit && !ctx.actor.noBounty && ctx.actor.team === 'enemy'
    && !!ctx.actor.defId && !!MONSTERS[ctx.actor.defId]?.boss,
  run: ctx => {
    ctx.bumpLedger(LEDGER_RUN_BOSS_SLAIN);
    ctx.bumpAccountLedger(LEDGER_BOSS_SLAIN, 1, true);
    if (ctx.actor.faction) ctx.bumpAccountLedger(bossSlainKey(ctx.actor.faction), 1, true);
  },
});

// KILL THE MOTHER, HEAR THE HIVE — putting down any brood-queen kind stamps
// the discovery ledger the Hivecaller's Vault rumor resolves on (the
// discovery web, meta/unlocks.ts): the swarm outlives its mother, and it
// listens for a new caller. Counts whoever lands the blow, like a Crowned.
const BROODMOTHER_KINDS = new Set(['broodmother', 'chrysalid_broodmother', 'brood_sovereign']);
registerKillHandler({
  id: 'broodmother_fall',
  when: ctx => BROODMOTHER_KINDS.has(ctx.actor.defId ?? ''),
  run: ctx => {
    ctx.bumpLedger('broodmothers_slain');
    ctx.reportFall('brood', 'The brood-mother falls — and the swarm keeps humming.', '#b8c84a');
  },
});

// THE OBSERVER at an Eldritch Incursion's epicenter — felling it COLLAPSES that
// epicenter (and the whole incursion once its last falls), for festering-scaled
// spoils. The deep payoff for tracking the blight to its hidden source.
registerKillHandler({
  id: 'eldritch_observer',
  tag: 'eldritch_observer',
  run: ctx => {
    const mul = ctx.sim.incursionField.resolveEpicenter(ctx.zone.id);
    ctx.bumpLedger('eldritch_repelled');
    ctx.grantXp(Math.round((300 + ctx.zone.level * 52) * mul));
    const gems = 3 + Math.floor(mul);
    for (let i = 0; i < gems; i++) ctx.dropGemAt(ctx.actor.pos);
    // The epicenter falls, the skin EVERYWHERE recoils — the blightgrowth
    // the incursion's events grew here visibly lets go of the floor.
    ctx.cleanseCreepAt(ctx.actor.pos, 1e9);
    ctx.reportFall('recoil', `The Eldritch presence recoils! (×${mul.toFixed(1)} spoils)`, '#7fce6a');
  },
});

// CLEANSE: culling a corrupted foe or an Eldritch spawn RETRACTS the reach in
// this zone — fighting the blight pushes the tentacles back (the tug-of-war),
// and the nearest patch of its ground-skin recoils with it.
registerKillHandler({
  id: 'eldritch_cleanse',
  when: ctx => ctx.actor.corrupted || ctx.actor.tag === 'eldritch_spawn',
  run: ctx => {
    const ectx = ctx.sim.incursionField.eventContext(ctx.zone.id);
    if (ectx?.archetype.termination.cleanseRetract) {
      ctx.sim.incursionField.cleanse(ctx.zone.id, ectx.archetype.termination.cleanseRetract);
      ctx.cleanseCreepAt(ctx.actor.pos, 260);
    }
  },
});

// THE FALLEN STAR BREAKS: the Starfall Court's standing heart pays out —
// the sky's own bounty, and the account remembers the night it fell.
registerKillHandler({
  id: 'fallen_star_broken',
  tag: 'fallen_star',
  run: ctx => {
    ctx.bumpLedger('fallen_stars_broken');
    ctx.grantXp(60 + ctx.zone.level * 14);
    ctx.dropGemAt(ctx.actor.pos);
    ctx.flash(ctx.actor.pos, ctx.actor.radius + 8, '#9ad4e8', 0.5, worldMoment('latticeBreak'));
  },
});

// THE LADY IS LAID TO REST: the haunted manor's attic finale pays out — the
// climb's own gem, and the account remembers the house (the manor_entered
// pools unlock at the Vault; this ledger is for whatever wants the FINISH:
// future packages, epitaphs, bragging rights).
registerKillHandler({
  id: 'manor_lady_laid_to_rest',
  tag: 'manor_lady',
  run: ctx => {
    ctx.bumpLedger('manor_lady_faced');
    ctx.dropGemAt(ctx.actor.pos);
    ctx.reportFall('repose', 'The house exhales. Somewhere below, a door unlocks itself.', '#d8c8f0');
  },
});
