import type { Actor } from './actor';
import type { World } from './world';
import { OdysseyRisings } from './odysseyRisings';
import { issueCommand } from './ai';
import { angleDiff, angleTo, dist, vec } from '../core/math';
import { START_ZONE } from '../data/zones';
import { MONSTERS } from '../data/monsters';
import { ATLAS_STYLE, type OdysseyAtlas } from '../data/odysseyAtlas';
import { ODYSSEY_SIGNS, odysseyKey, type OdysseySign } from '../data/odysseySignals';
import type { HarborWave } from '../data/quaySignals';
import { worldMoment, witnessMomentGaps } from '../data/worldMoments';
import { POWER_PROGRESSION, odysseyMilestoneKey } from '../data/powerProgression';
import { ORACLE_RESCUED } from '../data/oracle';
import { QUESTS } from '../quests/defs';
import { revengeFactionOf, revengeCullId, revengeCommanderId, oracleCommanderId } from '../quests/revenge';
import { ODYSSEY_CFG as C, ODYSSEY_SURVEY, ODYSSEY_TUTORIAL_RELEASE, odysseyFaction, odysseyQuestId } from '../data/odyssey';
import { odysseyPressureInterval, odysseyTierValue } from '../data/odysseyPressure';
import { odysseyPressureTier, retimeOdysseyPressure } from '../world/odysseyPressure';
import { newOdyssey, restoreOdyssey, defeatOdysseyLeader, clearDormantOdysseyPressure, odysseyAct, odysseyReadiness, odysseySurvives,
  type OdysseyState, type OdysseyBody } from '../world/odyssey';

/** Host-owned campaign state; bodies use ordinary combat, collision and flee AI.
 * Pressure bodies have their own exact save rows, never duplicate zone memory. */
export class OdysseyRuntime {
  state: OdysseyState | undefined;
  private scoutActor?: Actor;
  private bodies = new Map<string, Actor>();
  private readonly risings: OdysseyRisings;
  constructor(private readonly w: World) { this.risings = new OdysseyRisings(w); }

  restore(raw: OdysseyState | undefined): void {
    this.risings.clear();
    this.state = restoreOdyssey(raw, this.w.manifest.seed, this.w.account.ledger);
    this.recordPowerMilestones();
    this.scoutActor = undefined; this.bodies.clear();
  }
  snapshot(): OdysseyState | undefined {
    this.capture();
    return this.state ? structuredClone(this.state) : undefined;
  }
  private tell(line: string): void { this.w.notice(line, '#6ad8c0', 17, 'world'); }
  private signal(beat: OdysseySign, news: string, origin?: Pick<Actor, 'pos' | 'tier'>, options: {
    anchor?: number; facing?: number; duration?: number; remaining?: number; wave?: HarborWave;
  } = {}): void {
    if (news) this.w.rememberNews(news);
    const style = ODYSSEY_SIGNS[beat], duration = options.duration ?? style.seconds;
    const emit = (at: Pick<Actor, 'pos' | 'tier'>, anchor?: number) => {
      this.w.flashes.push({ fx: worldMoment(odysseyKey(beat)), pos: { ...at.pos }, recoveryCueTier: at.tier,
        radius: style.radius, color: style.color, life: options.remaining ?? duration, maxLife: duration,
        arrivalActorId: anchor, facing: options.facing ?? -.68, harborWave: options.wave });
    };
    if (origin) emit(origin, options.anchor);
    else for (const seat of this.w.seats) emit(seat.actor, seat.actor.id);
  }

  private showAtlas(cue: OdysseyAtlas): void {
    const style = ATLAS_STYLE[cue.kind];
    for (const seat of this.w.seats) {
      // Keep a single unfolding chart for a briefing or successive field discoveries.
      const open = this.w.flashes.find(f => f.odysseyAtlas?.kind === 'lead' && f.arrivalActorId === seat.actor.id && f.life > 0);
      if (open?.odysseyAtlas && cue.kind === 'lead') {
        const age = open.maxLife - open.life;
        open.odysseyAtlas.marks.push(...cue.marks.map(mark => ({...mark, enteredAt:age})));
        const extension = Math.max(0, style.seconds - open.life);
        open.life += extension; open.maxLife += extension;
        continue;
      }
      let facing = -.72;
      if (open?.odysseyAtlas && cue.kind === 'victory') {
        const recovered = cue.marks[cue.marks.length-1].relic;
        if (open.maxLife-open.life < .08) {
          // A killing blow can identify its own leader. Preserve any other new leads.
          open.odysseyAtlas.marks = open.odysseyAtlas.marks.filter(mark => mark.relic !== recovered);
          if (!open.odysseyAtlas.marks.length) this.w.flashes.splice(this.w.flashes.indexOf(open),1);
        }
        if (open.odysseyAtlas.marks.length) facing = -2.42;
      } else if (cue.kind === 'lead' && this.w.flashes.some(f => f.odysseyAtlas?.kind === 'victory' && f.arrivalActorId === seat.actor.id)) facing = -2.42;
      // A leader can award cosmetics and a campaign shard on the same tick.
      // Pick a clear quadrant once, so a fading reward never moves the chart.
      if (cue.kind === 'victory') {
        const occupied = this.w.flashes.filter(f => f.arrivalActorId === seat.actor.id && f.life > 0 &&
          f.fx && witnessMomentGaps.has(f.fx) && f.facing !== undefined);
        const choices = [facing, facing === -.72 ? -2.42 : -.72, .72, 2.42];
        facing = choices.find(a => occupied.every(f => Math.cos(a - f.facing!) < .35)) ?? facing;
      }
      this.w.flashes.push({ fx: worldMoment('odyssey_atlas'), pos: {...seat.actor.pos}, arrivalActorId: seat.actor.id,
        facing, recoveryCueTier: seat.actor.tier, radius: style.radius, color: '#dbc99d',
        life: style.seconds, maxLife: style.seconds, odysseyAtlas: {...cue, marks:[...cue.marks]} });
    }
  }

  private mapBearing(zoneId: string): number | undefined {
    const target = this.w.zoneMap[zoneId]?.map, here = this.w.zone.map;
    return target && (target.x !== here.x || target.y !== here.y) ? angleTo(here, target) : undefined;
  }

  private dirty(): void { this.w.markMetaDirty(this.w.localSeat); }

  /** Validated saved receipts also upgrade existing live campaigns. Never infer
   * depth from account faction totals: two first victories are not stage two. */
  private recordPowerMilestones(): void {
    if (!this.state || !this.w.metaProgressionActive()) return;
    for (let stage = 1; stage <= odysseyAct(this.state); stage++) {
      const key = odysseyMilestoneKey(stage);
      if (this.w.account.ledger[key]) continue;
      this.w.account.ledger[key] = 1;
      this.w.accountDirty = true;
      if (stage === POWER_PROGRESSION.awakening.odysseyStage) this.w.noteGlobalAwakeningOpened();
    }
  }

  update(): void {
    const w = this.w;
    if (w.clientActionHook || w.scene || !w.player || w.player.dead || w.player.downed) { this.risings.clear(); return; }
    // A safe off-world arena is not a new journey. Real runs begin in Lastlight
    // or resume in the field; the tutorial has stamped its faction by then.
    if (!this.state && w.zone.id !== START_ZONE && w.zone.objective.kind === 'safe') return;
    const s = this.state ??= newOdyssey(w.manifest.seed, w.account.ledger);
    if (!s.initialized) {
      w.questRescues.reconcile();
      s.initialized = true;
      for (const id of s.roster) {
        w.enrollOdysseyQuest(QUESTS[odysseyQuestId(id, 'operation')], false);
        w.enrollOdysseyQuest(QUESTS[odysseyQuestId(id, 'leader')], false);
      }
      if (!w.account.ledger[ORACLE_RESCUED]) {
        const revenge = revengeFactionOf(w.account.ledger);
        w.enrollOdysseyQuest(QUESTS[revengeCullId(revenge)], true);
        w.enrollOdysseyQuest(QUESTS[revengeCommanderId(revenge)], false);
        this.tell('Your old enemy holds the Oracle captive. Follow the old-road lead, or find the commander’s camp.');
      }
      this.reconcileGrounds();
      this.tell('Your Odyssey has four leaders. Explore their operations or seek leads from the Quartermaster. Choose any pursuit in the quest journal.');
      this.dirty();
    }
    // Older initialized campaigns may predate the rescue lead. Enrollment is
    // idempotent and preserves any existing target, directions and progress.
    if (!w.account.ledger[ORACLE_RESCUED]) {
      const revenge = revengeFactionOf(w.account.ledger);
      w.enrollOdysseyQuest(QUESTS[revengeCullId(revenge)], true);
      w.enrollOdysseyQuest(QUESTS[revengeCommanderId(revenge)], false);
    }
    // One commander opportunity per life: rescue OR remembrance, never both.
    const rescuedThisLife = !!w.ledger[ORACLE_RESCUED] || !!w.ledger.revenge_taken
      || w.activeQuests.some(a => !!QUESTS[a.questId]?.rescue)
      || [...w.completedQuests].some(id => !!QUESTS[id]?.rescue);
    if (w.account.ledger[ORACLE_RESCUED] && !rescuedThisLife) {
      w.enrollOdysseyQuest(QUESTS[oracleCommanderId(revengeFactionOf(w.account.ledger))], true);
    }
    // Discover the operation by walking it; local faction kills and the giver
    // are independent ways to learn its target before reaching it.
    for (const id of s.roster) {
      if (w.zone.id === `quest_${odysseyQuestId(id, 'operation')}`) this.reveal(id);
    }
    clearDormantOdysseyPressure(s);
    this.updateScouts(); this.updateSiege(); this.risings.update(s); this.capture();
  }

  /** The giver recognizes existing opportunities; never mints a second target. */
  hasLocalLeads(): boolean { return !!this.state && this.state.leads.length < this.state.roster.length; }
  localLeads(): void {
    const s = this.state;
    if (!s) return;
    for (const id of s.roster) this.reveal(id);
    this.revealRevenge();
  }
  private revealRevenge(): void {
    this.w.learnQuestDirections(`quest_${revengeCommanderId(revengeFactionOf(this.w.account.ledger))}`);
  }
  reveal(id: string, showChart = true): void {
    const s = this.state;
    if (!s || s.leads.includes(id) || !s.roster.includes(id)) return;
    s.leads.push(id);
    for (const step of ['operation', 'leader'] as const) {
      this.w.learnQuestDirections(`quest_${odysseyQuestId(id, step)}`);
    }
    const f = odysseyFaction(id);
    if (id === revengeFactionOf(this.w.account.ledger)) this.revealRevenge();
    this.w.rememberNews(`${f.name}: ${f.operation} to remove the leader's escort, or pursue ${f.leaderName} directly. Bearings on your map point toward their country.`);
    if (showChart) {
      const zoneId = `quest_${odysseyQuestId(id, 'operation')}`;
      this.showAtlas({kind:'lead', marks:[{relic:f.campaignRelic, bearing:this.mapBearing(zoneId), atSite:this.w.zone.id === zoneId}]});
    }
    this.dirty();
  }

  questCompleted(questId: string): boolean {
    const w = this.w, s = this.state;
    if (!s) return false;
    let illustrated = false;
    if (questId === revengeCullId(revengeFactionOf(w.account.ledger))) {
      this.revealRevenge(); this.reveal(revengeFactionOf(w.account.ledger));
    }
    if (questId === ODYSSEY_SURVEY) {
      s.surveyDone = true;
      this.showAtlas({kind:'survey', marks:s.defeated.map(id=>({relic:odysseyFaction(id).campaignRelic}))});
      illustrated = true;
      w.rememberNews('The signal is charted. The four fragments agree on its bearing. Your preparations stand; the final undertaking is still to come.');
    }
    for (const id of s.roster) {
      if (questId === odysseyQuestId(id, 'operation') && !s.prepared.includes(id)) {
        s.prepared.push(id); this.reveal(id, false); this.reconcileGrounds();
        const faction = odysseyFaction(id);
        this.signal(faction.operationSign, `${faction.name}: preparations complete. The leader loses its escort; this work will survive later acts.`);
        illustrated = true;
      }
      if (questId !== odysseyQuestId(id, 'leader') || !defeatOdysseyLeader(s, id)) continue;
      this.recordPowerMilestones();
      // Receipt first, then pay. Neither ordinary warlords nor account kill
      // counters can enter this path; the active objective supplies the writer.
      w.meta.vocationPoints += C.pointsPerLeader;
      w.meta.passivePoints += C.passivePointsPerLeader;
      w.grantXp(2000 * odysseyAct(s));
      for (let i = 0; i < C.gemsPerLeader; i++) w.dropGemAt(w.player.pos, undefined, true, 'quest');
      w.ledger[`odyssey_leader:${id}`] = 1;
      w.ledger.hero_renowned = 1;
      const tutorial = revengeFactionOf(w.account.ledger);
      if (id === tutorial && w.metaProgressionActive()) {
        w.account.ledger[ODYSSEY_TUTORIAL_RELEASE] = 1;
        w.accountDirty = true;
      }
      w.rememberNews(`${odysseyFaction(id).leaderName} falls. ${this.leaderRewardText()}.`);
      w.rememberNews(odysseyFaction(id).clue);
      const claims = odysseyPressureTier(s, C.bandit) !== null ? this.expandBanditTurf() : 0;
      illustrated = true;
      this.reconcileGrounds();
      if (odysseyAct(s) === 4) {
        w.enrollOdysseyQuest(QUESTS[ODYSSEY_SURVEY], true, 'journal');
        w.rememberNews('Four fragments share one bearing. Secure the marked survey ground when ready, around level 80.');
      } else w.rememberNews(`Act ${odysseyAct(s) + 1}: surviving leaders prepare their grounds. Expected readiness: level ${odysseyReadiness(s)}. Your completed preparations remain.`);
      this.showAtlas({kind:'victory', marks:s.defeated.map(group=>({relic:odysseyFaction(group).campaignRelic})),
        claims, surveyBearing:odysseyAct(s) === 4 ? this.mapBearing(`quest_${ODYSSEY_SURVEY}`) : undefined});
    }
    this.dirty();
    return illustrated;
  }

  private reconcileGrounds(): void {
    const s = this.state;
    if (!s) return;
    for (const id of s.roster) {
      if (!odysseySurvives(s, id)) continue;
      this.w.prepareOdysseyGround(id, odysseyReadiness(s), s.prepared.includes(id), odysseyAct(s));
    }
  }
  /** A surviving road faction presses its operation's existing neighbouring
   * ground through the territory simulator, once per player-caused act. */
  private expandBanditTurf(): number {
    const w = this.w, c = C.bandit;
    const home = w.zoneMap[`quest_${odysseyQuestId('bandit', 'operation')}`];
    if (!home) return 0;
    const candidates = Object.values(w.zoneMap).filter(z => z.objective.kind !== 'safe'
      && !z.special && !z.id.startsWith('quest_') && !z.floating && !z.concealed)
      .sort((a, b) => Math.hypot(a.map.x - home.map.x, a.map.y - home.map.y)
        - Math.hypot(b.map.x - home.map.x, b.map.y - home.map.y) || a.id.localeCompare(b.id));
    const claimed = candidates.slice(0, c.turfPerAct * odysseyAct(this.state!));
    for (const z of claimed) w.sim.faction.reinforce(z.id, 'bandit', c.turfInfluence);
    if (!claimed.length) return 0;
    w.rememberNews('Bandits press their claims around the dispatch route. Watch their roads for messengers.');
    return claimed.length;
  }

  killed(a: Actor, credited: boolean): void {
    const s = this.state;
    if (!s) return;
    if (a.tag === 'odyssey_scout') {
      delete s.scout; this.scoutActor = undefined;
      this.signal('intercept', 'Messenger intercepted — no report leaves this zone.', a, { facing: a.facing });
    }
    for (const group of [s.report, s.siege]) {
      if (!group || !a.tag || !group.remaining.includes(a.tag)) continue;
      group.remaining = group.remaining.filter(id => id !== a.tag);
      this.bodies.delete(a.tag);
      if (group === s.report && !group.remaining.length) {
        this.signal('hunt', 'The reported-zone hunt is broken.', a);
        delete s.report;
      }
      if (group === s.siege && !group.remaining.length) s.siege.nextWaveAt = this.w.time + C.goblin.waveGapSec;
    }
    if (credited && a.faction && s.roster.includes(a.faction) && !a.owner && !a.noBounty) {
      s.kills[a.faction] = (s.kills[a.faction] ?? 0) + 1;
      if (s.kills[a.faction] >= C.leadsFromKills) this.reveal(a.faction);
    }
  }

  private toLocal(zoneId: string, p: { x: number; y: number }): { x: number; y: number } {
    return this.w.seamlessSurfaceActive && this.w.seamless ? this.w.seamless.toLocal(zoneId, vec(p.x, p.y)) : { x: p.x, y: p.y };
  }
  private toWorld(zoneId: string, p: { x: number; y: number }): { x: number; y: number } {
    return this.w.seamlessSurfaceActive && this.w.seamless ? this.w.seamless.toWorld(zoneId, vec(p.x, p.y)) : { x: p.x, y: p.y };
  }
  private exitsFor(zoneId: string) {
    return this.w.seamlessSurfaceActive && this.w.seamless ? this.w.seamless.exitAnchorsFor(zoneId) : this.w.activeExitAnchors();
  }

  private scoutExit(a: Actor, zoneId = this.w.zone.id) {
    const field = this.w.pathField(a.tier);
    return this.exitsFor(zoneId).filter(e => e.to !== '?' && e.to !== START_ZONE && !e.locked
      && this.w.zoneMap[e.to] && this.w.zoneMap[e.to].objective.kind !== 'safe'
      && (!field?.reachable || field.reachable(a.pos, e.pos)))
      .sort((a1, b) => dist(a.pos, a1.pos) - dist(a.pos, b.pos))[0];
  }
  private updateScouts(): void {
    const w = this.w, s = this.state!, c = C.bandit, tier = odysseyPressureTier(s, c);
    if (tier === null) { s.nextScoutAt = 0; delete s.scoutInterval; return; }
    const interval = odysseyPressureInterval(c, tier, s.prepared.includes(c.faction));
    s.nextScoutAt = retimeOdysseyPressure(s.nextScoutAt, s.scoutInterval, interval, w.time);
    s.scoutInterval = interval;
    const field = w.zone.objective.kind !== 'safe' && !w.zone.special && !w.zone.id.startsWith('quest_');
    const territory = w.sim.faction.owner(w.zone.id).faction === 'bandit'
      || w.zone.packs?.table.some(e => MONSTERS[e.id]?.faction === 'bandit')
      || w.actors.some(a => !a.dead && a.faction === 'bandit'
        && (!w.seamlessSurfaceActive || (a.homeRegionId ?? w.zone.id) === w.zone.id));
    if (!s.scout && !s.report && field && territory && w.time >= s.nextScoutAt) {
      const exit = this.scoutExit(w.player, w.zone.id);
      if (exit) {
        const at = w.findFreeSpot(vec(w.player.pos.x + Math.cos(angleTo(w.player.pos, exit.pos)) * c.spawnDistance,
          w.player.pos.y + Math.sin(angleTo(w.player.pos, exit.pos)) * c.spawnDistance), 14);
        const loc = this.toLocal(w.zone.id, at);
        s.scout = { id: 'odyssey_messenger', zoneId: w.zone.id, x: loc.x, y: loc.y, life: 1, phase: 'watch' };
        this.scoutActor = undefined;
        s.nextScoutAt = w.time + interval;
      }
    }
    const scout = s.scout;
    const scoutMounted = !!scout && (w.seamlessSurfaceActive && w.seamless ? w.seamless.isMounted(scout.zoneId) : scout.zoneId === w.zone.id);
    if (scout && scoutMounted) {
      const scoutLevel = w.zoneMap[scout.zoneId]?.level ?? w.zone.level;
      let a = this.scoutActor;
      if (!a || !w.actors.includes(a)) {
        a = this.spawn(scout.id, 'odyssey_scout', scoutLevel, scout, scout.zoneId);
        a.facing = angleTo(a.pos, w.player.pos); this.scoutActor = a;
        if (scout.phase === 'spotted' && (scout.fleeAt ?? 0) > w.time) {
          const exitWorld = this.toWorld(scout.zoneId, { x: scout.exitX!, y: scout.exitY! });
          this.signal('spotted', '', a, { anchor: a.id, facing: angleTo(a.pos, exitWorld),
            duration: c.warningSec, remaining: Math.min(c.warningSec, scout.fleeAt! - w.time) });
        }
      }
      if (scout.phase === 'watch') {
        const seen = w.seats.find(seat => !seat.actor.dead && !seat.actor.downed
          && !seat.actor.untargetable && seat.actor.sheet.get('invisible') <= 0
          && dist(a!.pos, seat.actor.pos) <= c.sightRange * Math.max(0, seat.actor.sheet.get('detectability'))
          && Math.abs(angleDiff(a!.facing, angleTo(a!.pos, seat.actor.pos))) <= c.sightArc / 2
          && w.losCached(a!, seat.actor));
        const exit = seen ? this.scoutExit(a, scout.zoneId) : undefined;
        if (seen && exit) {
          const locExit = this.toLocal(scout.zoneId, exit.pos);
          const locSeen = this.toLocal(scout.zoneId, w.player.pos);
          scout.phase = 'spotted'; scout.fleeAt = w.time + c.warningSec;
          scout.exitX = locExit.x; scout.exitY = locExit.y; scout.exitTo = exit.to;
          scout.seenX = locSeen.x; scout.seenY = locSeen.y;
          this.signal('spotted', 'A Bandit messenger spotted you! Intercept it before it reaches the exit.', a,
            { anchor: a.id, facing: angleTo(a.pos, exit.pos), duration: c.warningSec });
        }
      }
      if (scout.phase === 'spotted' && w.time >= (scout.fleeAt ?? Infinity)) scout.phase = 'flee';
      a.aiFleeing = scout.phase === 'flee';
      if (a.aiFleeing) {
        const goal = this.toWorld(scout.zoneId, { x: scout.exitX!, y: scout.exitY! });
        a.aiFleeGoal = vec(goal.x, goal.y);
      }
    }
    const reportMounted = !!s.report && (w.seamlessSurfaceActive && w.seamless ? w.seamless.isMounted(s.report.zoneId) : s.report.zoneId === w.zone.id);
    if (s.report && reportMounted && w.time >= s.report.arrivesAt) {
      const reportLevel = w.zoneMap[s.report.zoneId]?.level ?? w.zone.level;
      const reportGoal = this.toWorld(s.report.zoneId, { x: s.report.x, y: s.report.y });
      this.spawnGroup(s.report.remaining, s.report.bodies, c.huntRoster, reportLevel, vec(reportGoal.x, reportGoal.y), s.report.zoneId);
      if (!s.report.remaining.length) {
        this.signal('hunt', 'The reported-zone hunt is broken.', { pos: reportGoal, tier: w.player.tier });
        delete s.report;
      }
    }
  }

  /** Called only by the real flee-path arrival, validated against the chosen
   *  connected portal. Leaving a zone or merely being seen is never escape. */
  escaped(a: Actor): boolean {
    if (a.tag !== 'odyssey_scout') return false;
    const s = this.state, scout = s?.scout;
    const scoutMounted = !!scout && (this.w.seamlessSurfaceActive && this.w.seamless
      ? this.w.seamless.isMounted(scout.zoneId) : scout.zoneId === this.w.zone.id);
    if (!s || !scout || scout.phase !== 'flee' || a.dead || !scoutMounted) return true;
    const tier = odysseyPressureTier(s, C.bandit);
    if (tier === null) return true;
    const exitWorld = this.toWorld(scout.zoneId, { x: scout.exitX!, y: scout.exitY! });
    const exit = this.exitsFor(scout.zoneId).find(e => e.to === scout.exitTo && e.to !== '?'
      && dist(e.pos, vec(exitWorld.x, exitWorld.y)) < 2);
    if (!exit || dist(a.pos, exit.pos) >= 70) return true;
    const count = Math.max(1, odysseyTierValue(C.bandit.hunters, tier) - (s.prepared.includes('bandit') ? 2 : 0));
    const fallbackLoc = this.toLocal(scout.zoneId, this.w.player.pos);
    s.report = { zoneId: scout.zoneId, arrivesAt: this.w.time + C.bandit.responseDelaySec,
      x: scout.seenX ?? fallbackLoc.x, y: scout.seenY ?? fallbackLoc.y,
      remaining: Array.from({ length: count }, (_, i) => `odyssey_hunt:${i}`) };
    const zoneName = this.w.zoneMap[scout.zoneId]?.name ?? this.w.zone.name;
    delete s.scout; this.scoutActor = undefined;
    this.w.removeDepartingBody(a);
    this.signal('escaped', `The messenger escaped. A Bandit hunting party is coming to ${zoneName}.`, a, { facing: a.facing });
    this.dirty(); return true;
  }

  private updateSiege(): void {
    const w = this.w, s = this.state!, c = C.goblin, tier = odysseyPressureTier(s, c);
    if (tier === null) { s.nextSiegeAt = 0; delete s.siegeInterval; return; }
    const interval = odysseyPressureInterval(c, tier, s.prepared.includes(c.faction));
    s.nextSiegeAt = retimeOdysseyPressure(s.nextSiegeAt, s.siegeInterval, interval, w.time);
    s.siegeInterval = interval;
    if (!s.siege && w.time >= s.nextSiegeAt) {
      s.siege = { phase: 'warning', deadline: w.time + c.warningSec, wave: 0,
        waves: Math.max(1, odysseyTierValue(c.waves, tier) - (s.prepared.includes(c.faction) ? c.preparedWaveReduction : 0)),
        remaining: [], nextWaveAt: 0, level: odysseyTierValue(C.readiness, tier - 1) };
      this.signal('march', `Goblins march on Lastlight! Return within ${c.warningSec} seconds to defend town. Town portals remain open.`);
    }
    const siege = s.siege;
    if (!siege) return;
    if (siege.phase === 'warning' && w.time >= siege.deadline) {
      siege.phase = 'active'; siege.deadline = w.time + c.defenseSec;
      this.signal('assault', 'Lastlight is under attack! Return and break the Goblin waves before the stores fall.');
    }
    if (siege.phase === 'active' && w.time >= siege.deadline) {
      siege.phase = 'raided'; s.raids++;
      this.signal('raided', 'Goblins raided Lastlight’s stores. Trade is closed until you return and defeat the remaining raiders.');
    }
    const townMounted = w.seamlessSurfaceActive
      ? !!w.seamless?.isMounted(START_ZONE)
      : w.zone.id === START_ZONE;
    if (siege.phase === 'warning' || !townMounted) return;
    let raisedStandard = false;
    if (!siege.remaining.length && w.time >= siege.nextWaveAt) {
      if (siege.wave >= siege.waves) {
        s.defenses++; delete s.siege;
        s.nextSiegeAt = w.time + interval;
        for (let i = 0; i < c.rewardGems; i++) w.dropGemAt(w.player.pos, undefined, true, 'quest');
        this.signal('secure', 'Lastlight is secure. Trade resumes; the recovered supplies are yours. The Goblins withdraw for a time.');
        this.dirty(); return;
      }
      siege.wave++;
      siege.remaining = Array.from({ length: c.waveSize }, (_, i) => `odyssey_siege:${siege.wave}:${i}`);
      siege.bodies = undefined;
      raisedStandard = true;
    }
    const seat = w.seamlessSurfaceActive ? w.seamless?.seatOf(START_ZONE) : undefined;
    const box = seat
      ? { cx: seat.originPx.x + seat.w / 2, cy: seat.originPx.y + seat.h / 2 }
      : w.activeRegionBox();
    this.spawnGroup(siege.remaining, siege.bodies, c.roster, siege.level, vec(box.cx, box.cy), START_ZONE);
    if (raisedStandard) {
      const vanguard = this.bodies.get(siege.remaining[0])!;
      this.signal('wave', `Defend Lastlight — Goblin wave ${siege.wave}/${siege.waves}.`, vanguard,
        { wave: { current: siege.wave, total: siege.waves } });
    }
  }

  lastlightSiegeActive(): boolean {
    return !!this.state?.siege && this.state.siege.phase !== 'warning';
  }
  tradeRefusal(): string | null {
    const inTown = this.w.seamlessSurfaceActive
      ? (this.w.seamless?.regionIdAt(this.w.player.pos.x, this.w.player.pos.y) ?? this.w.zone.id) === START_ZONE
      : this.w.zone.id === START_ZONE;
    return inTown && this.state?.siege?.phase === 'raided'
      ? 'Goblins hold the stores — defeat the remaining raiders in Lastlight to reopen trade.' : null;
  }
  pressureText(): string | null {
    const siege = this.state?.siege;
    if (!siege) return null;
    const sec = Math.max(0, Math.ceil(siege.deadline - this.w.time));
    if (siege.phase === 'warning') return `Return to Lastlight — Goblins arrive in ${sec}s`;
    if (siege.phase === 'raided') return 'Lastlight raided — defeat the Goblin waves to restore trade';
    return `Defend Lastlight — ${sec}s to save the stores (${siege.wave}/${siege.waves} waves)`;
  }
  status(): string {
    const s = this.state;
    if (!s) return 'Your Odyssey begins after the prologue.';
    const siege = s.siege;
    const pressure = siege ? ` Lastlight: ${siege.phase === 'warning' ? `Goblins arrive in ${Math.max(0, Math.ceil(siege.deadline - this.w.time))}s` : siege.phase === 'raided' ? 'stores raided — clear the remaining waves to restore trade' : `under attack — ${Math.max(0, Math.ceil(siege.deadline - this.w.time))}s to save the stores`}.` : '';
    return `${s.defeated.length}/4 leaders defeated. ${s.defeated.length < 4 ? `Expected leader readiness: level ${odysseyReadiness(s)}; any order. Optional operations remove escorts.` : s.surveyDone ? 'Signal charted; final undertaking to come.' : 'Trace the shared signal at the marked survey ground.'}${pressure} ${this.w.meta.vocationPoints} unspent Vocation points${this.w.meta.vocations.length ? '' : ' banked for a future Vocation'}.`;
  }
  leaderRewardText(): string {
    const bank = this.w.meta.vocations.length ? '' : ' banked for a future Vocation';
    const passive = C.passivePointsPerLeader === 1 ? 'point' : 'points';
    return `+${C.pointsPerLeader} Vocation points${bank}, +${C.passivePointsPerLeader} passive ${passive}, and ${C.gemsPerLeader} Memories`;
  }
  clues(): string[] { return this.state?.defeated.map(id => `${odysseyFaction(id).name}: ${odysseyFaction(id).clue}`) ?? []; }
  private spawn(id: string, tag: string, level: number, saved?: OdysseyBody, zoneId = this.w.zone.id): Actor {
    const w = this.w, a = w.createMonster(id, level, 'enemy');
    const seat = w.seamlessSurfaceActive && w.seamless ? w.seamless.seatOf(zoneId) : undefined;
    const box = seat ? { ox: seat.originPx.x, oy: seat.originPx.y, w: seat.w, h: seat.h } : w.activeRegionBox();
    const exits = this.exitsFor(zoneId);
    const savedWorld = saved ? this.toWorld(zoneId, { x: saved.x, y: saved.y }) : undefined;
    const at = savedWorld ? vec(savedWorld.x, savedWorld.y) : exits[0]?.pos ?? vec(box.ox + box.w * 0.75, box.oy + box.h * 0.5);
    a.pos = w.findFreeSpot(at, a.radius); a.tag = tag; a.fromZoneGen = false;
    a.homeRegionId = zoneId;
    a.life = a.maxLife() * Math.max(0.001, Math.min(1, saved?.life ?? 1));
    a.aiTargetId = w.player.id;
    w.actors.push(a); return a;
  }
  private spawnGroup(ids: string[], saved: OdysseyBody[] | undefined, roster: string[], level: number, goal: { x: number; y: number }, zoneId = this.w.zone.id): void {
    ids.forEach(tag => {
      const existing = this.bodies.get(tag);
      if (existing && this.w.actors.includes(existing)) return;
      // Casualties must not change surviving hunters' kits on zone re-entry.
      const slot = Number(tag.slice(tag.lastIndexOf(':') + 1));
      const a = this.spawn(roster[slot % roster.length], tag, level, saved?.find(b => b.id === tag), zoneId);
      issueCommand(a, { kind: 'assault', pos: { ...goal }, until: this.w.time + C.bandit.orderSec });
      this.bodies.set(tag, a);
    });
  }
  capture(): void {
    const s = this.state;
    if (!s) return;
    const save = (a: Actor, id: string, zoneId: string): OdysseyBody => {
      const loc = this.toLocal(zoneId, a.pos);
      return { id, x: loc.x, y: loc.y, life: a.life / a.maxLife() };
    };
    if (s.scout && this.scoutActor && this.w.actors.includes(this.scoutActor) && !this.scoutActor.dead)
      Object.assign(s.scout, { ...save(this.scoutActor, 'odyssey_messenger', s.scout.zoneId) });
    if (s.report) {
      const live = s.report.remaining.map(id => this.bodies.get(id)).filter((a): a is Actor => !!a && !a.dead && this.w.actors.includes(a));
      if (live.length) s.report.bodies = live.map(a => save(a, a.tag!, s.report!.zoneId));
    }
    if (s.siege) {
      const live = s.siege.remaining.map(id => this.bodies.get(id)).filter((a): a is Actor => !!a && !a.dead && this.w.actors.includes(a));
      if (live.length) s.siege.bodies = live.map(a => save(a, a.tag!, START_ZONE));
    }
  }
  leaveZone(): void { this.capture(); this.risings.clear(); this.scoutActor = undefined; this.bodies.clear(); }
}
