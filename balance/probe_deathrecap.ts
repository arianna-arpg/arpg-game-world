import assert from 'node:assert/strict';
import { withSeededRandom } from '../src/core/rng';
import { Actor } from '../src/engine/actor';
import { RECAP, WoundHistory } from '../src/engine/deathRecap';
import { applyDot, applyHit, landTypedDamage } from '../src/engine/damage';
import { mod } from '../src/engine/stats';
import { NullInput } from '../src/net/intent';
import { makeSimWorld } from '../src/sim/arena';
import { deathRecapHtml } from '../src/ui/deathRecap';

const w = makeSimWorld('warrior', 781);
const foe = new Actor('Cinder <Warden>', 'enemy', { ...w.player.pos });
w.actors.push(foe);
const p = w.player;
const strike = (target: Actor, amount: number, name: string) => applyHit(foe, target, {
  amounts: { fire: amount }, tags: new Set(['spell', 'fire']), crit: false, sourceName: name, assaultGuaranteed: true,
});
p.life = 50;
p.es = 0;
p.ward = 20;
strike(p, 10, 'Ember');
assert.equal(p.life, 50);
w.time++;
strike(p, 24, 'Cinderfall');
assert.ok(p.life < 50 && p.life > 0);
const before = p.life;
p.applyStatus('burn', 100000, 3, foe.name, { casterId: foe.id });
w.update(1 / 30);
assert.ok(w.gameOver);
const report = p.woundHistory!.recap!;
assert.equal(report.final?.source, foe.name);
assert.equal(report.final?.periodic, true);
assert.equal(report.final?.type, 'fire');
assert.ok(report.final!.readings![0].incoming > 0, 'pooled status tick retains its measured defense stage');
assert.ok(Math.abs(report.final!.life - before) < 1);
assert.equal(report.final!.after, 0);
assert.ok(report.totalLife < 51, 'overkill does not inflate life lost');
assert.equal(report.totalShield, 20);
assert.ok(report.final!.overkill! > 0);
assert.equal(report.defenses?.maxLife, p.maxLife());
assert.equal(report.timeline.at(-1)?.effect, 'Ember');
assert.equal(report.timeline.at(-1)?.life, 0);
assert.match(deathRecapHtml(report), /Cinder &lt;Warden&gt;/);
assert.doesNotMatch(deathRecapHtml(report), /<Warden>|<details[^>]* open/);

// A downed host keeps their own cause through a much later party wipe.
const party = makeSimWorld('warrior', 782);
const ally = party.addSeat('p1', party.meta.classDef, new NullInput());
strike(party.player, 100000, 'Falling star');
party.kill(party.player, false, foe);
const down = party.player.woundHistory!.recap!;
assert.ok(party.player.downed && !party.gameOver);
party.time += 25;
strike(ally.actor, 100000, 'Aftershock');
party.kill(ally.actor, false, foe);
assert.ok(party.gameOver);
assert.equal(party.player.woundHistory!.recap, down);
assert.equal(down.final?.effect, 'Falling star');
assert.equal(ally.actor.woundHistory!.recap?.final?.effect, 'Aftershock');

const revived = makeSimWorld('warrior', 784);
const friend = revived.addSeat('p1', revived.meta.classDef, new NullInput());
strike(revived.player, 100000, 'First fall');
revived.kill(revived.player, false, foe);
friend.actor.pos = { ...revived.player.pos };
for (let i = 0; i < 120 && revived.player.downed; i++) revived.update(1 / 30);
assert.equal(revived.player.downed, false);
assert.equal(revived.player.woundHistory!.recap, undefined);
strike(revived.player, 100000, 'Second fall');
revived.kill(revived.player, false, foe);
assert.deepEqual(revived.player.woundHistory!.recap!.timeline.map(r => r.effect), ['Second fall']);

const saved = makeSimWorld('warrior', 785);
saved.player.sheet.setSource('gasp', [mod('lastGasp', 'override', 1), mod('lastGaspLife', 'override', 0.2)]);
strike(saved.player, 100000, 'Averted');
assert.ok(saved.player.life > 0);
assert.equal(Boolean(saved.player.woundHistory!.recap), false);
saved.player.sheet.removeSource('gasp');
strike(saved.player, 100000, 'Fatal');
saved.kill(saved.player, false, foe);
assert.equal(saved.player.woundHistory!.recap?.final?.effect, 'Fatal');
assert.equal(saved.player.woundHistory!.recap?.timeline[1].overkill, undefined);

const terrain = makeSimWorld('warrior', 786);
terrain.player.life = 1;
terrain['applyEnvDamage'](terrain.player, { amount: 100, type: 'physical', canKill: false });
assert.equal(terrain.player.life, 1);
terrain['applyEnvDamage'](terrain.player, { amount: 4, type: 'physical', canKill: true });
assert.equal(terrain.player.woundHistory?.recap?.final?.effect, 'Environmental damage');
assert.equal(terrain.player.woundHistory?.recap?.final?.overkill, 3);

const protectedWorld = makeSimWorld('warrior', 789);
const protectedHero = protectedWorld.player;
protectedHero.sheet.setSource('recap-build', [mod('manaShield', 'override', 0.5), mod('staggerFrac', 'override', 0.5)]);
protectedHero.ward = 0;
protectedHero.es = 0;
protectedHero.mana = 200;
const protection = strike(protectedHero, 140, 'Shared wound');
assert.ok(protection.manaPaid! > 0 && protection.deferred! > 0);
protectedHero.sheet.removeSource('recap-build');
protectedHero.life = 0.01;
protectedWorld.update(1 / 30);
assert.equal(protectedHero.woundHistory?.recap?.final?.effect, 'Staggered damage',
  `life ${protectedHero.life}, stagger ${protectedHero.stagger?.perSec}, dead ${protectedHero.dead}`);
assert.equal(protectedHero.woundHistory?.recap?.timeline[1].mana, protection.manaPaid);
assert.equal(protectedHero.woundHistory?.recap?.timeline[1].deferred, protection.deferred);

const fallen = makeSimWorld('warrior', 787);
fallen.meta.modeId = 'immortal';
fallen.meta.modeStage = 1;
strike(fallen.player, 100000, 'Covenant test');
fallen.kill(fallen.player, false, foe);
assert.equal(fallen.runEndReason, 'fall');
assert.ok(fallen.player.life > 0);
assert.equal(fallen.player.woundHistory?.recap?.final?.effect, 'Covenant test');

const voluntary = makeSimWorld('warrior', 788);
strike(voluntary.player, 5, 'Recent wound');
voluntary.endRun();
assert.equal(voluntary.player.woundHistory?.recap, undefined);

const unknown = makeSimWorld('warrior', 783);
strike(unknown.player, 8, 'Earlier hit');
unknown.kill(unknown.player);
assert.equal(unknown.player.woundHistory!.recap?.final, undefined, 'unrelated hit never becomes fatal');

let now = 0;
const journal = new WoundHistory(() => now);
journal.record(10, 8, { effect: 'Expired' });
now = RECAP.seconds + 1;
for (let i = 0; i < 8; i++) {
  now += 0.01;
  for (const effect of ['Burn', 'Poison']) journal.record(8, 7.9, { effect, periodic: true });
}
journal.record(1, -700, { effect: 'Burn', periodic: true });
const ticks = journal.finish(-700);
assert.deepEqual(ticks.timeline.map(r => r.count), [1, 8, 8]);
assert.equal(ticks.sources.length, 2);
assert.equal(ticks.final!.life, 1);
journal.reset();
for (let i = 0; i < RECAP.capacity + 8; i++) journal.record(3, 2, { effect: 'Dense field' });
const full = journal.finish(2);
assert.equal(full.totalLife, RECAP.capacity);
assert.equal(full.timeline.length, RECAP.timelineRows);
assert.equal(full.clipped, true);
assert.equal(full.final, undefined);
assert.equal(full.chart!.buckets.at(-1)!.life, RECAP.capacity, 'chart includes every retained event, even beyond the detail log');
assert.equal(full.chart!.incompleteThrough, RECAP.intervals - 1);
journal.reset();
assert.equal(journal.finish(0).timeline.length, 0);

// The source shares, chart and drill-down must reconcile even when the killer ranks last,
// a lone blocked event has no height, and pressure peaked before the visible log.
journal.reset();
now = 0;
journal.record(100, 100, { effect: 'Block' }, { blockedAmount: 7 });
now = 1;
journal.record(100, 70, { effect: 'Old spike', source: 'Archer' }, { shieldDealt: 5 });
for (let i = 0; i < 35; i++) {
  now = 4 + i / 100;
  journal.record(10, 9, { effect: 'Art ' + i, source: 'Foe ' + (i % 7) });
}
now = RECAP.seconds;
journal.record(1, -99, { effect: 'Last spark', source: 'Spirit' });
const dashboard = journal.finish(0);
const chart = dashboard.chart!;
assert.equal(chart.buckets.length, RECAP.intervals);
assert.equal(chart.buckets[0].detail!.blocked, 7);
assert.equal(chart.buckets[1].detail!.effects[0].effect, 'Old spike');
assert.equal(chart.buckets.reduce((n, b) => n + b.life, 0), dashboard.totalLife);
assert.equal(dashboard.sources.reduce((n, s) => n + s.shield, 0), dashboard.totalShield);
assert.equal(dashboard.sources.reduce((n, s) => n + s.life, 0), dashboard.totalLife);
assert.equal(chart.fatalBucket, chart.buckets.length - 1);
assert.equal(chart.buckets[chart.fatalBucket!].life, 1);
assert.equal(dashboard.sources.at(-1)?.remainder, true);
assert.equal(dashboard.sources[0].label, 'Archer');
assert.equal(dashboard.timeline.some(w => w.effect === 'Old spike'), false);
assert.equal(chart.buckets[4].detail!.omittedEffects, 35 - RECAP.effectsPerGroup);
assert.equal(chart.buckets[4].detail!.count, 35);
for (const [i, s] of dashboard.sources.entries()) {
  const column = chart.buckets.flatMap(b => b.contributors.filter(c => c.index === i));
  assert.equal(column.reduce((n, c) => n + c.life, 0), s.life);
  assert.equal(column.reduce((n, c) => n + c.shield, 0), s.shield);
  assert.equal(column.reduce((n, c) => n + c.count, 0), s.detail!.count);
}
assert.equal(JSON.parse(JSON.stringify(dashboard)).chart.buckets[1].detail.effects[0].effect, 'Old spike');
assert.equal(dashboard.damageTypes![0].label, 'Unattributed');

// Damage received as fire, attack-specific penetration and vulnerability resolve before pools.
const measured = makeSimWorld('warrior', 790);
const hero = measured.player;
hero.sheet.setSource('recap-reception', [mod('takenAs_physical_fire', 'override', 1), mod('fireRes', 'override', .75),
  mod('coldRes', 'override', -.25), mod('blockChance', 'override', 0)]);
foe.sheet.setSource('recap-penetration', [mod('firePen', 'override', .25)]);
hero.life = 30; hero.es = 0; hero.ward = 5;
applyHit(foe, hero, { amounts: { physical: 100, cold: 40 }, tags: new Set(['spell']), crit: false,
  sourceName: 'Winter flame', assaultGuaranteed: true });
const mixedReport = hero.woundHistory!.finish(hero.life);
assert.deepEqual(mixedReport.final!.readings?.map(r => [r.type, r.incoming, r.through]).sort(), [['cold', 40, 50], ['fire', 100, 50]]);
assert.equal(mixedReport.final!.overkill, 65);
assert.equal(mixedReport.damageTypes?.length, 2);
for (const type of mixedReport.damageTypes!) {
  assert.equal(type.life, 15); assert.equal(type.shield, 2.5);
  assert.equal(type.detail!.apportioned, true);
}
assert.match(deathRecapHtml(mixedReport), /25% amplified/);
assert.match(deathRecapHtml(mixedReport), /140 incoming · 29% reduced · 100 through/);
const dotHero = makeSimWorld('warrior', 791).player;
dotHero.es = 40;
dotHero.ward = 0;
dotHero.sheet.setSource('dot-guard', [mod('esDotResist', 'override', .5)]);
applyDot(dotHero, 10, 'chaos'); applyDot(dotHero, 20, 'chaos');
const tickReport = dotHero.woundHistory!.finish(dotHero.life);
assert.equal(tickReport.timeline[0].count, 2);
assert.deepEqual(tickReport.timeline[0].readings?.map(r => [r.incoming, r.through]), [[30, 15]]);
assert.equal(tickReport.totalShield, 15);
const hazard = makeSimWorld('warrior', 792).player;
hazard.ward = 100; hazard.es = 0;
hazard.sheet.setSource('hazard-resist', [mod('lightningRes', 'override', .5)]);
landTypedDamage(hazard, { lightning: 20 }, undefined, { effect: 'Arc', type: 'lightning' });
const hazardReport = hazard.woundHistory!.finish(hazard.life);
assert.equal(hazardReport.damageTypes![0].shield, 10);
assert.equal(hazardReport.totalLife, 0);
assert.equal(hazardReport.timeline[0].readings![0].through, 10);
const ledger = new WoundHistory(() => now);
now = 0.75;
ledger.record(100, 90, { effect: 'Flare', type: 'fire' }, { readings: [{ type: 'fire', incoming: 100, through: 10, weight: 10 }] });
now = 2;
ledger.record(90, 60, { effect: 'Flare', type: 'fire' }, { readings: [{ type: 'fire', incoming: 30, through: 30, weight: 30 }] });
ledger.record(60, 55, { effect: 'Direct debit', type: 'fire' });
const partial = ledger.finish(55);
assert.deepEqual(partial.damageTypes![0].detail!.defense, { incoming: 130, through: 40, measured: 2 });
assert.equal(partial.damageTypes![0].detail!.count, 3);
assert.equal(partial.chart!.buckets.at(-1)!.typeContributors![0].defense!.measured, 1);
assert.equal(partial.chart!.buckets.flatMap(b => b.typeContributors!).reduce((sum, s) => sum + s.life, 0), 45);
const finalInterval = partial.chart!.buckets.at(-1)!;
assert.deepEqual(finalInterval.contributors.map(c => c.detail!.effects[0].effect).sort(), ['Direct debit', 'Flare']);
const scopedFlare = finalInterval.contributors.find(c => partial.sources[c.index].label === 'Flare')!;
assert.equal(scopedFlare.life, 30);
assert.equal(scopedFlare.detail!.count, 1, 'an older Flare stays out of the selected interval');
assert.equal(finalInterval.typeContributors![0].detail!.count, 2);
assert.equal(chart.buckets[0].contributors[0].detail!.blocked, 7, 'zero-loss defense events remain inspectable');
const legacy = { ...partial, damageTypes: undefined, chart: undefined };
assert.doesNotMatch(deathRecapHtml(legacy), /data-recap-mode/);
assert.doesNotMatch(deathRecapHtml(terrain.player.woundHistory!.recap!), /class="recap-stage-label"/);
const guardHero = makeSimWorld('warrior', 793).player;
guardHero.sheet.setSource('block', [mod('blockChance', 'override', 1), mod('blockValue', 'override', 1000), mod('fireRes', 'override', .5)]);
foe.sheet.removeSource('recap-penetration');
assert.ok(withSeededRandom(6, () => strike(guardHero, 20, 'Blocked ember')).blocked);
const guarded = guardHero.woundHistory!.finish(guardHero.life);
assert.equal(guarded.totalLife + guarded.totalShield, 0);
assert.equal(guarded.timeline[0].blocked, 10);
assert.equal(guarded.timeline[0].readings![0].through, 10);
console.log('PASS death recap: real hits and pooled afflictions, shield/overkill accounting, shared wipe, bounded history and escaped disclosure');
