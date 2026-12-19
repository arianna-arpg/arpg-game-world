import { packSkillGemPayload } from '../engine/gemitems';
// ---------------------------------------------------------------------------
// DEATH RECORDS — the corpse-run layer that COMPOUNDS on permadeath.
//
// When a character dies, the run still ends and the character is wiped — but we
// first snapshot WHERE it fell (the death zone's world-graph map coordinate +
// in-zone position) and WHAT it carried (a serialized, EXTENSIBLE loot payload)
// onto the ACCOUNT, which survives the wipe. The next run coordinate-matches the
// record, spawns a corpse in that zone, marks it on the world map, and lets the
// player dwell on it to reclaim their EXACT lost gems — a corpse run.
//
// The two extensibility hinges the design turns on:
//  (1) WHAT drops is a configurable DeathLootPolicy, never hardcoded. THE GEAR
//      ERA RULE: only EQUIPPED items ride the corpse — skills, supports, and
//      the carried bag are lost to the death (a build's knowledge dies with
//      its bearer; only worn steel survives). Yesterday's skills-drop rule is
//      one flag away, as is adding future carries (currency, relics, idols…).
//  (2) WHAT is recorded is gated by a run-end REASON (only 'death' for now) — a
//      future "Retire" event (corpse → mercenary) or re-including forfeit is just
//      another reason, not a rewrite.
//
// Pure policy and capture; skill cargo shares the gem packer, including empowerment.
// ---------------------------------------------------------------------------

import type { ItemInstance, SkillGemPayload } from '../engine/items';
import type { SkillInstance } from '../engine/skills';
import type { PlayerMeta } from '../engine/world';
import { ITEM_BASES } from '../data/itembases';

export const DEATH_SCHEMA = 1;
/** Newest-first ring buffer of recent deaths kept on the account. */
export const MAX_DEATH_RECORDS = 3;
/** A GENERATED/quest zone death (its id churns each run) re-binds by coordinate:
 *  the corpse spawns in a new-run zone whose node is within this radius. Kept
 *  below the worldgen anti-crowd floor (52) so it can't reach a neighbour. STATIC
 *  zone deaths ignore this and re-match by their stable id (see world.ts). */
export const CORPSE_MATCH_RADIUS = 40;

/** A socketed support, captured by id+level (same shape as character.ts).
 *  `rolled` = THE CUT (the support base — engine/supportbase.ts): a
 *  chassis gem's vein roll, fixed forever, carried verbatim. */
export interface SavedSocket { supportId: string; level: number; locked?: boolean; rolled?: Record<string, string> }

/** One recoverable loot item. A DISCRIMINATED UNION so future kinds (equipment,
 *  currency, flasks…) are PURELY ADDITIVE — one arm here, one branch in
 *  captureLoot, one branch in the engine's drop rebuild. */
export type SavedLoot =
  | (SkillGemPayload & { locked?: boolean }) // empowerment and its passive allocations travel together
  | { kind: 'support'; supportId: string; level: number; rolled?: Record<string, string> }
  // Equipped gear rides VERBATIM (ItemInstance is already pure JSON — ids +
  // 0..1 rolls); the reclaim rebuilds it through rebuildItem, so a data patch
  // between death and reclaim retunes (or tolerantly drops) it like any load.
  | { kind: 'gear'; item: ItemInstance };

/** The carried bundle — a flat ordered array the corpse drops one by one. */
export interface LootPayload { items: SavedLoot[]; }

/** Which sources of the character's carry are captured into the corpse. NOT
 *  hardcoded so the design can change (drop no skills, drop items instead). */
export interface DeathLootPolicy {
  /** The rack: learned gems WITH their socketed supports. */
  knownSkills: boolean;
  /** THE RESIDENCE (skill-items M1): the carried bag — gear tiles AND loose
   *  gem wrappers alike (the old skillInv/inventory lanes fold in here; a
   *  wrapper rides the 'gear' loot arm verbatim, payload and all). */
  bagItems: boolean;
  /** EQUIPPED gear (the doll — never the carried bag). */
  equipment: boolean;
  /** Pieces in character-owned side boards. Relics never enter corpse loot:
   * equipped/stored Relics persist; pack Relics are destroyed by death. */
  containers: boolean;
  // FUTURE: currency?: boolean; …
}

/** The corpse carries worn ordinary gear. Skills, supports and pack contents
 * are lost; account Relics are handled separately and never enter corpse loot. */
export const DEFAULT_LOOT_POLICY: DeathLootPolicy = {
  knownSkills: false,
  bagItems: false,
  equipment: true,
  containers: true,
};

/** The persistent, attributable death spot carried on the account across the
 *  character wipe. Matched to a new run by MAP COORDINATE (id is just a static-
 *  zone fast path), so generated/quest zone-id churn is irrelevant. */
export interface DeathRecord {
  /** Physical floor at death. Older records infer their floor from the destination terrain. */
  tier?: number;
  schema: number;
  /** Death zone's world-graph node coordinate — THE durable anchor. */
  mapX: number; mapY: number;
  /** Local-to-zone position (clamped on spawn against a reshaped arena). */
  pos: { x: number; y: number };
  /** Informational; trusted only as an exact-match fast path for STATIC zones. */
  zoneId: string;
  loot: LootPayload;
  // Attribution — feeds the map tooltip + a future death-screen line.
  classId: string; charLevel: number; zoneName: string;
  /** The name at death. Older records have no reliable character identity. */
  charName?: string;
  /** Optional killer monster/skill id (future). */
  cause?: string;
  /** Multiplayer seat that owns the corpse; 'p0' single-player (gates reclaim). */
  owner: string;
  /** Wall-clock at capture — FIFO ordering + "fell N runs ago" UI. */
  timestamp: number;
}

/** A missing or malformed old name must never borrow the current hero's name. */
export function fallenName(name: unknown): string | undefined {
  return typeof name==='string' ? name.trim().replace(/[\r\n\t]+/g,' ') || undefined : undefined;
}

/** Pack one learned/inventory skill instance into a SavedLoot 'skill' (the exact
 *  shape character.ts already serializes — socketed supports ride in sockets[]).
 *  Exported: THE PATRON'S HOLD serializes reserved counter rows through the
 *  same one packer (one spelling of "a skill, saved"). */
export function skillToLoot(inst: SkillInstance): SavedLoot {
  return { ...packSkillGemPayload(inst), ...(inst.locked ? { locked: true } : {}) };
}

/** Snapshot the character's carried loot per the policy. Empty if nothing
 *  qualifies (the caller then skips recording — an empty corpse is pointless). */
export function captureLoot(meta: PlayerMeta, policy: DeathLootPolicy = DEFAULT_LOOT_POLICY): LootPayload {
  const items: SavedLoot[] = [];
  const relic = (i: ItemInstance): boolean => !!i.relicKey || ITEM_BASES[i.baseId]?.category === 'relic';
  if (policy.knownSkills) for (const inst of meta.knownSkills.values()) items.push(skillToLoot(inst));
  // The bag lane: gear tiles and gem wrappers together — the wrapper's pure
  // JSON payload rides the 'gear' arm, and the reclaim's rebuild validates
  // it like any load (rebuildAnyItem in engine/gemitems.ts).
  if (policy.bagItems) {
    for (const bagged of meta.items) {
      if (relic(bagged)) continue;
      const { x: _bx, y: _by, ...item } = bagged; // a corpse item has no bag cell
      items.push({ kind: 'gear', item });
    }
  }
  if (policy.equipment) {
    for (const worn of Object.values(meta.equipped)) {
      if (!worn || relic(worn)) continue;
      const { x: _x, y: _y, ...item } = worn; // a corpse item has no bag cell
      items.push({ kind: 'gear', item });
    }
  }
  // Ordinary side-board equipment follows the policy. Relics are exempt,
  // including legacy instances which have not acquired an account key yet.
  if (policy.containers) {
    for (const held of Object.values(meta.containers ?? {})) {
      for (const seated of held) {
        if (relic(seated)) continue;
        const { x: _cx, y: _cy, ...item } = seated;
        items.push({ kind: 'gear', item });
      }
    }
  }
  return { items };
}
