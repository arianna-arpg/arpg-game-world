import type { World } from './world';
import { showQuestFieldCue } from './questFieldCue';
import type { QuestDef, QuestRescue } from '../quests/types';
import { MONSTERS } from '../data/monsters';
import { START_ZONE } from '../data/zones';
import { QUESTS } from '../quests/defs';

/** Authored rescue objectives use ordinary NPC bodies, dialogue and account
 * receipts. A return reward, a random kill or a developer-spawned boss cannot
 * free a prisoner: only the owning quest's completed ground can do so. */
export class QuestRescues {
  constructor(private readonly w: World) {}

  /** Upgrade old saves from actual quest receipts, never level/crafting totals. */
  reconcile(): void {
    const w = this.w;
    if (w.clientActionHook || w.scene || !w.metaProgressionActive()) return;
    let changed = false;
    for (const q of Object.values(QUESTS)) {
      const r = q.rescue;
      if (!r) continue;
      const cleared = w.activeQuests.some(a => a.questId === q.id && a.fieldDone && w.completedObjectives.has(a.zoneId));
      if (!w.account.ledger[r.ledger] && !(r.legacyLedger && w.account.ledger[r.legacyLedger] > 0)
        && !w.completedQuests.has(q.id) && !cleared) continue;
      if (!w.account.ledger[r.ledger] || r.features.some(f => !w.account.features.has(f))) {
        w.account.ledger[r.ledger] = 1;
        for (const feature of r.features) w.account.features.add(feature);
        w.accountDirty = true;
        changed = true;
      }
    }
    if (changed && w.seamlessSurfaceActive) {
      w.seamless?.reconcileRegion(START_ZONE);
    }
  }

  private isRescueZoneMounted(zoneId: string): boolean {
    const w = this.w;
    return w.seamlessSurfaceActive && w.seamless ? w.seamless.isMounted(zoneId) : w.zone.id === zoneId;
  }

  free(q: QuestDef): void {
    const w = this.w, r = q.rescue;
    if (!r || w.clientActionHook || w.scene) return;
    const aq = w.activeQuests.find(a => a.questId === q.id && a.fieldDone);
    if (!aq || !w.completedObjectives.has(aq.zoneId)) return;
    if (w.account.ledger[r.ledger] || w.ledger[r.ledger]) return;
    // Presence receipts are deliberately idempotent under the death merge.
    w.ledger[r.ledger] = 1;
    if (w.metaProgressionActive()) {
      w.account.ledger[r.ledger] = 1;
      for (const feature of r.features) w.account.features.add(feature);
      w.accountDirty = true;
    }
    w.markMetaDirty(w.localSeat);
    if (q.fieldCue?.kind === 'release') {
      if (this.isRescueZoneMounted(aq.zoneId)) {
        const npc = this.body(q, r, aq.zoneId);
        npc.questBinding = undefined;
        showQuestFieldCue(w, q.fieldCue, npc);
      }
      w.rememberNews(r.message);
    } else w.notice(r.message, '#c7adeb', 17, 'civic');
    if (w.seamlessSurfaceActive) {
      w.seamless?.reconcileRegion(START_ZONE);
    }
  }

  update(): void {
    const w = this.w;
    if (w.clientActionHook || w.scene || !w.player || w.player.dead || w.player.downed) return;
    const freedGlobal = (r: QuestRescue) => !!(w.account.ledger[r.ledger] || w.ledger[r.ledger]);
    for (let i = 0; i < w.activeQuests.length; i++) {
      const aq = w.activeQuests[i];
      if (!this.isRescueZoneMounted(aq.zoneId)) continue;
      const q = w.questDefOf(aq.questId), r = q?.rescue;
      if (!q || !r) continue;
      if (aq.fieldDone) this.free(q); // a saved field completion heals the same receipt
      const freed = freedGlobal(r);
      // A resident is never recaptured in a later life.
      if (freed && !w.ledger[r.ledger]) continue;
      const npc = this.body(q, r, aq.zoneId);
      npc.name = freed ? MONSTERS[r.npc].name : r.captiveName;
      npc.look = freed ? r.freeLook : r.captiveLook;
      npc.questBinding = !freed && q.fieldCue?.kind === 'release' ? q.fieldCue.device : undefined;
    }
  }

  private body(q: QuestDef, r: QuestRescue, zoneId = this.w.zone.id) {
    const w = this.w, tag = `quest_rescue:${q.id}`;
    let npc = w.actors.find(a => a.tag === tag && !a.dead && w.inRegion(a, zoneId));
    if (!npc) {
      npc = w.createMonster(r.npc, 1, 'player');
      const zDef = w.zoneMap[zoneId] ?? w.zone;
      const bossId = zDef.objective.kind === 'boss' ? zDef.objective.id : undefined;
      const boss = w.actors.find(a => a.defId === bossId && w.inRegion(a, zoneId));
      let anchor = boss?.pos;
      if (!anchor) {
        if (w.seamlessSurfaceActive && w.seamless) {
          const seat = w.seamless.seatOf(zoneId);
          anchor = seat ? { x: seat.originPx.x + seat.w * 0.5, y: seat.originPx.y + seat.h * 0.5 } : w.player.pos;
        } else {
          anchor = w.player.pos;
        }
      }
      npc.pos = w.findFreeSpot({ x: anchor.x + r.offset.x, y: anchor.y + r.offset.y }, npc.radius);
      npc.tag = tag; npc.fromZoneGen = false;
      if (w.seamlessSurfaceActive) npc.homeRegionId = zoneId;
      w.actors.push(npc);
    }
    return npc;
  }
}
