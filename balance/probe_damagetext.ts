import { strict as assert } from 'node:assert';
import {
  DAMAGE_TEXT_CFG, DamageTextBursts, damageTypeColor, predominantDamageType,
  type DamageNumberScope, type DamageTextPopup,
} from '../src/world/damageText';
import { damageTextAlpha, damageTextRows } from '../src/render/vis/damageText';
import { VIS_CFG } from '../src/render/vis/visConfig';
import { makeSettings, serializeSettings, deserializeSettings } from '../src/meta/settings';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { makeSkillInstance } from '../src/engine/skills';
import { SKILLS } from '../src/data/skills';
import { DAMAGE_TYPES, mod } from '../src/engine/stats';
import { serializeSnapshot, applySnapshot } from '../src/net/snapshot';
import type { Actor } from '../src/engine/actor';

const cfg = DAMAGE_TEXT_CFG, bursts = new DamageTextBursts();
const popup = (amount: number, at: number, target = 1, color = '#ffffff', source = 'Strike'): DamageTextPopup => ({
  pos: { x: 97, y: 84 }, text: String(Math.round(amount)), color, size: 13,
  life: cfg.lifeSec, maxLife: cfg.lifeSec, kind: 'dmg', damage: bursts.record(target, amount, at, { x: 100, y: 100 }, source),
});
const late = cfg.lifeSec - 0.15;
const first = popup(1.4, 0), second = popup(1.4, late, 1, '#ffd24a', 'Impaled');
const neighbor = popup(9, late, 2);
const heal: DamageTextPopup = { ...first, damage: undefined, kind: 'gains', text: '+5' };
const texts = [first, second, neighbor, heal], before = JSON.stringify(texts);
assert.equal(damageTextRows(texts, false), texts, 'separate mode returns original popups unchanged');
const rows = damageTextRows(texts, true);
assert.deepEqual(rows.map(t => t.text), ['3', '9', '+5'], 'sum unrounded values; separate targets and healing');
assert.equal(rows[0].color, cfg.totalColor, 'mixed crit total has neutral styling');
assert.equal(rows[0].pos.x, 100, 'summed number has no per-hit horizontal jitter');
assert.equal(rows[0].life / rows[0].maxLife, 1, 'new hits refresh visibility');
assert.deepEqual(damageTextRows(texts, true), rows, 'rendering is repeatable');
assert.equal(JSON.stringify(texts), before, 'projection does not mutate simulation text');
assert.equal(first.damage!.total, 1.4, 'older receipts are immutable');
assert.equal(second.damage!.burst, first.damage!.burst, 'a strike in the fading tail extends the visible total');
const labelled = damageTextRows(texts, true, true);
assert.deepEqual(labelled.map(t => t.text), ['1 · Strike', '1 · Impaled', '9 · Strike', '+5']);
assert.ok(labelled[1].pos.y < labelled[0].pos.y, 'concurrent effects have independent lanes');
assert.deepEqual(damageTextRows(texts, false, true, 1.5).map(t => [t.text, t.size]),
  [['1 · Strike', 19.5], ['1 · Impaled', 19.5], ['9 · Strike', 19.5], ['+5', 13]]);
assert.equal(damageTextRows(texts, true, false, 0.6)[0].size, cfg.totalSize * 0.6);
const struckAgain = popup(2.4, late + 0.3);
assert.equal(struckAgain.damage!.burst, first.damage!.burst);
assert.notEqual(struckAgain.damage!.sourceBurst, first.damage!.sourceBurst, 'a finished source can restart inside a continuing target total');
assert.equal(struckAgain.damage!.sourceLane, first.damage!.sourceLane);
assert.equal(struckAgain.damage!.sourceTotal, 2.4);
const third = popup(4, late + 0.3 + cfg.lifeSec + 0.001);
assert.notEqual(third.damage!.burst, second.damage!.burst, 'pause starts a new burst');
assert.equal(third.damage!.total, 4);
assert.equal(damageTextRows([second, third], true).length, 2, 'bursts finish independently');
const fading = damageTextRows([{ ...third, life: 0.1 }], true)[0];
assert.ok(fading.pos.y < 100 - cfg.lift, 'released totals rise');
const opacity = [cfg.lifeSec, cfg.lifeSec - cfg.holdSec, 0.6, 0.2, 0].map(life => damageTextAlpha({ ...third, life }));
assert.deepEqual(opacity.slice(0, 2), [1, 1], 'hold long enough to read');
assert.ok(opacity[1] > opacity[2] && opacity[2] > opacity[3] && opacity[3] > 0 && opacity[4] === 0);
assert.equal(damageTextAlpha(fading), damageTextAlpha({ ...third, life: 0.1 }), 'both modes fade alike');
assert.equal(damageTextRows([{ ...third, life: 0 }], true).length, 0, 'expired totals disappear');
assert.equal(bursts.record(1, NaN, 2, { x: 0, y: 0 }), undefined);
assert.equal(bursts.record(1, 0, 2, { x: 0, y: 0 }), undefined, 'zero damage cannot sustain a burst');
bursts.prune(20);
assert.equal(popup(7, 20).damage!.total, 7, 'idle bookkeeping expires');
bursts.clear();
assert.equal(popup(8, 20.1).damage!.total, 8, 'zone reset clears continuity');
assert.equal(popup(6, 0).damage!.total, 6, 'clock rewind resets continuity');
const settings = makeSettings();
assert.equal(settings.summedDamageText, false);
assert.equal(settings.damageEffectLabels, false);
assert.equal(settings.damageNumberSize, 100);
assert.equal(settings.damageNumberScope, 'all');
settings.summedDamageText = true;
settings.damageEffectLabels = true;
settings.damageNumberSize = 135;
settings.damageNumberScope = 'outgoing';
const saved = serializeSettings(settings);
assert.equal(deserializeSettings(saved)!.summedDamageText, true, 'preference persists');
assert.equal(deserializeSettings(saved)!.damageEffectLabels, true);
assert.equal(deserializeSettings(saved)!.damageNumberSize, 135);
assert.equal(deserializeSettings(saved)!.damageNumberScope, 'outgoing');
for (const [value, expected] of [[10, 50], [137, 135], [999, 200], [NaN, 100]]) {
  assert.equal(deserializeSettings({ ...saved, damageNumberSize: value })!.damageNumberSize, expected);
}
for (const [scopeVal, expectedScope] of [['all', 'all'], ['hero', 'hero'], ['outgoing', 'outgoing'], ['incoming', 'incoming'], ['bogus', 'all'], [undefined, 'all']] as const) {
  assert.equal(deserializeSettings({ ...saved, damageNumberScope: scopeVal as unknown as DamageNumberScope })!.damageNumberScope, expectedScope);
}
delete saved.damageNumberSize;
delete saved.damageEffectLabels;
delete saved.damageNumberScope;
assert.equal(deserializeSettings(saved)!.damageNumberSize, 100);
assert.equal(deserializeSettings(saved)!.damageEffectLabels, false);
assert.equal(deserializeSettings(saved)!.damageNumberScope, 'all');
delete saved.summedDamageText;
assert.equal(deserializeSettings(saved)!.summedDamageText, false, 'older saves retain separate mode');
saved.summedDamageText = 'yes' as unknown as boolean;
assert.equal(deserializeSettings(saved)!.summedDamageText, false, 'malformed preference falls back');
console.log('PASS per-target continuity, precise totals, immutable projection, lifecycle and settings');

seedGlobalRandom(0xda6a);
const w = makeSimWorld('magician', 0xda6a), p = w.player;
const enemy = w.createMonster('zombie', 1, 'enemy');
enemy.pos = { x: p.pos.x + 100, y: p.pos.y };
w.actors = [p, enemy];
for (const a of [p, enemy]) {
  a.sheet.setSource('damage-text-probe', [
    ...['armor', 'evasion', 'blockChance', 'critChance', 'lifeRegen', 'energyShield', 'fireRes'].map(s => mod(s, 'override', 0)),
    mod('life', 'override', 100000), mod('mana', 'override', 100000), mod('accuracy', 'override', 100000),
  ]);
  a.fillResources(); a.skills = []; a.casting = null;
}
p.invulnerable = true;
w.update(1 / 60);
w.texts = [];
const ray = makeSkillInstance({ ...SKILLS.infernal_ray, requirements: undefined, manaCost: 0 });
const internal = w as unknown as {
  updateCasting(a: Actor, dt: number): void;
  resolveHit(caster: Actor, skill: typeof ray, target: Actor): void;
  accumulateDotText(a: Actor, amount: number, dt: number, sources: ReadonlyMap<string, number>): void;
  applyEnvDamage(a: Actor, damage: { amount: number; canKill: boolean }): void;
};
assert.ok(w.useSkill(p, ray, enemy.pos, true), 'real Infernal Ray starts');
let emitted = 0;
const emit = w.text.bind(w);
w.text = (...args) => { if (args[6]) emitted++; emit(...args); };
let firstBurst: number | undefined;
for (let i = 0; i < 24; i++) {
  w.time += 0.15;
  for (const text of w.texts) text.life -= 0.15;
  w.texts = w.texts.filter(t => t.life > 0);
  internal.updateCasting(p, 0.15);
  const live = w.texts.filter(t => t.damage?.target === enemy.id);
  if (!live.length) continue;
  const last = live.at(-1)!;
  firstBurst ??= last.damage!.burst;
  assert.equal(last.damage!.burst, firstBurst, 'sustained channel keeps one burst beyond popup lifetime');
  assert.equal(damageTextRows(live, true).length, 1);
}
assert.ok(emitted >= 8, `real channel emits repeated numeric hits (${emitted})`);
const latest = w.texts.filter(t => t.damage?.target === enemy.id).at(-1)!;
assert.ok(latest.damage!.count > w.texts.length, 'total outlives expired individual hits');
assert.equal(latest.color, cfg.palette.fire, 'Infernal Ray ticks wear skill-aligned fire red');
const total = latest.damage!.total;
internal.accumulateDotText(enemy, 5.4, 0.5, new Map([['Burn', 3.2], ['Bleed', 2.2]]));
assert.ok(Math.abs(w.texts.at(-1)!.damage!.total - total - 5.4) < 1e-8, 'batched DoT joins channel damage');
assert.deepEqual(w.texts.slice(-2).map(t => [t.damage?.source, t.damage?.sourceTotal, t.color, t.damage?.cadence]), [
  ['Burn', 3.2, cfg.palette.fire, 'dot'],
  ['Bleed', 2.2, cfg.palette.physical, 'dot'],
]);
const fireball = makeSkillInstance({ ...SKILLS.fireball, requirements: undefined, effects: [{ type: 'damage' }] });
enemy.applyStatus('impaled', 0, 1, 'Probe', { rupture: 12, ruptureType: 'physical' });
const start = w.texts.length, lifeBefore = enemy.life;
internal.resolveHit(p, fireball, enemy);
const hit = w.texts.slice(start).filter(t => t.damage);
assert.deepEqual(hit.map(t => t.damage!.source), [fireball.def.name, 'Impaled']);
assert.ok(hit.every(t => t.kind === 'dmg' && /^\d+$/.test(t.text)), 'default damage is numeric');
assert.equal(hit[0].color, cfg.palette.fire);
assert.equal(hit[1].color, cfg.palette.physical);
assert.ok(Math.abs(enemy.life - lifeBefore + hit[1].damage!.total - total - 5.4) < 1e-7, 'each payout counted once');
assert.equal(damageTextRows(hit, true, true).at(-1)!.text, '12 · Impaled');
assert.equal(w.texts.at(-1)!.damage!.burst, firstBurst, 'another skill joins the same target total');
assert.ok(w.texts.at(-1)!.damage!.total > total + 5.4);
const beforeHazard = w.texts.at(-1)!.damage!.total;
internal.applyEnvDamage(enemy, { amount: 4.4, canKill: false });
assert.equal(w.texts.at(-1)!.text, '-4', 'environmental damage retains its individual format');
assert.equal(w.texts.at(-1)!.damage!.total, beforeHazard + 4.4, 'environmental damage joins the same total');
console.log('PASS actual Infernal Ray channel, DoT and mixed-skill aggregation across expired hits');

const snap = serializeSnapshot(w, 1), shipped = snap.texts.filter(t => t.damage).at(-1)!;
assert.notEqual(shipped.damage, w.texts.at(-1)!.damage);
assert.notEqual(shipped.damage!.at, w.texts.at(-1)!.damage!.at, 'wire copies nested position');
const expected = damageTextRows(w.texts, true);
const expectedSources = damageTextRows(w.texts, true, true);
applySnapshot(w, JSON.parse(JSON.stringify(snap)), null, 1);
assert.deepEqual(damageTextRows(w.texts, true), expected, 'snapshot retains complete totals');
applySnapshot(w, JSON.parse(JSON.stringify(snap)), null, 1);
assert.deepEqual(damageTextRows(w.texts, true), expected, 'duplicate snapshots never count damage twice');
assert.deepEqual(damageTextRows(w.texts, true, true), expectedSources, 'co-op preserves effect subtotals and placement');
const older = JSON.parse(JSON.stringify(snap));
for (const t of older.texts) delete t.damage;
applySnapshot(w, older, null, 1);
assert.deepEqual(damageTextRows(w.texts, true), w.texts, 'older hosts fall back to individual popups');
console.log('PASS co-op copy, duplicate-snapshot safety and older-host fallback');

const tickWorld = makeSimWorld('magician', 12);
const victim = tickWorld.createMonster('zombie', 1, 'enemy');
victim.brain = undefined;
victim.sheet.setSource('probe-life', [mod('life', 'override', 100000)]);
victim.fillResources();
tickWorld.actors = [tickWorld.player, victim];
victim.applyStatus('burn', 20, 1, 'Probe');
victim.applyStatus('bleed', 10, 1, 'Probe');
for (let i = 0; i < 40 && !tickWorld.texts.some(t => t.damage?.source === 'Burning'); i++) tickWorld.update(1 / 60);
const ticks = tickWorld.texts.filter(t => t.damage?.target === victim.id);
assert.deepEqual(ticks.map(t => t.damage!.source).sort(), ['Bleeding', 'Burning']);
assert.equal(ticks[0].life, cfg.lifeSec, 'a number minted during the update gets its complete visible lifetime');
assert.ok(Math.abs(ticks.at(-1)!.damage!.total - ticks.reduce((sum, t) => sum + t.damage!.sourceTotal!, 0)) < 1e-8);
const projectedTicks = damageTextRows(ticks, false);
assert.ok(projectedTicks.every(t => t.italic === true && !t.crit && /^\d+$/.test(t.text)), 'DoT ticks project italic posture without exclamation');
console.log('PASS live status ticks preserve effect attribution, italic posture, batch total and full fade window');

// --- Palette alignment, predominant post-mitigation type, crits, dotCrit, shields, zero suppression, and scopes ---
for (const dt of DAMAGE_TYPES) {
  assert.equal(cfg.palette[dt], VIS_CFG.castReadout.tagColors.palette[dt], `damage palette aligns with skill cast-bar palette for ${dt}`);
  assert.equal(damageTypeColor(dt), cfg.palette[dt]);
}
assert.equal(damageTypeColor('untyped'), cfg.untypedColor);
assert.equal(predominantDamageType({ physical: 15, cold: 40, fire: 20 }), 'cold');

seedGlobalRandom(0x71c0);
const gw = makeSimWorld('magician', 0x71c0), hero = gw.player;
const dummy = gw.createMonster('zombie', 1, 'enemy');
dummy.pos = { x: hero.pos.x + 90, y: hero.pos.y };
dummy.brain = undefined;
gw.actors = [hero, dummy];
const gwInternal = gw as unknown as {
  resolveHit(caster: Actor, skill: ReturnType<typeof makeSkillInstance>, target: Actor): void;
};
const resetCombatants = (): void => {
  for (const a of [hero, dummy]) {
    for (const src of ['grammar-fire-wall', 'grammar-crit', 'grammar-dotcrit', 'grammar-es', 'grammar-block']) {
      a.sheet.removeSource(src);
    }
    a.sheet.setSource('grammar-probe', [
      ...['armor', 'evasion', 'blockChance', 'critChance', 'lifeRegen', 'energyShield', 'fireRes', 'coldRes', 'lightningRes', 'chaosRes'].map(s => mod(s, 'override', 0)),
      mod('life', 'override', 50000), mod('mana', 'override', 50000), mod('accuracy', 'override', 100000),
    ]);
    a.ward = 0; a.absorb = 0; a.plies = 0; a.statuses = [];
    a.fillResources(); a.skills = []; a.casting = null;
  }
  hero.invulnerable = false;
  gw.texts = [];
};

// 1. Predominant damage type honors post-mitigation amounts (high fireRes shifts mixed Fire+Cold hit to Cold blue)
resetCombatants();
const mixedSpell = makeSkillInstance({
  ...SKILLS.fireball,
  id: 'probe_mixed_elem',
  name: 'Twin Bolt',
  tags: ['spell', 'projectile', 'fire', 'cold'],
  baseDamage: { fire: [50, 50], cold: [40, 40] },
  effects: [{ type: 'damage' }],
});
dummy.sheet.setSource('grammar-fire-wall', [mod('fireRes', 'override', 0.75)]);
gwInternal.resolveHit(hero, mixedSpell, dummy);
assert.equal(gw.texts.length, 1);
assert.equal(gw.texts[0].color, cfg.palette.cold, 'post-resistance predominant Cold damage colors popup Cold blue');
assert.match(gw.texts[0].text, /^\d+$/, 'non-crit mixed hit is solid unsigned digits');

// 2. Critical direct hit: predominant type color + '!' + larger size + brief popScale easing to 1
resetCombatants();
hero.sheet.setSource('grammar-crit', [mod('critChance', 'override', 1), mod('critMulti', 'override', 2)]);
const coldCritSkill = makeSkillInstance({
  ...SKILLS.frostbolt,
  baseDamage: { cold: [60, 60] },
  effects: [{ type: 'damage' }],
});
gwInternal.resolveHit(hero, coldCritSkill, dummy);
assert.equal(gw.texts.length, 1);
assert.equal(gw.texts[0].color, cfg.palette.cold, 'critical hit preserves predominant Cold blue fill');
assert.match(gw.texts[0].text, /^\d+!$/, 'critical hit appends exclamation mark');
assert.ok(parseInt(gw.texts[0].text, 10) >= 120, 'critical hit deals multiplied damage');
assert.equal(gw.texts[0].size, cfg.sizes.crit);
const freshCritRow = damageTextRows(gw.texts, false)[0];
assert.equal(freshCritRow.crit, true);
assert.ok((freshCritRow.popScale ?? 1) > 1.1, 'fresh crit starts with impact pop scale');
const settledCritRow = damageTextRows([{ ...gw.texts[0], life: gw.texts[0].maxLife - cfg.crit.popSec - 0.02 }], false)[0];
assert.equal(settledCritRow.popScale, undefined, 'crit pop scale settles cleanly after popSec');

// 3. Critical ailment (dotCrit): italic + '!' + predominant ailment color
resetCombatants();
hero.sheet.setSource('grammar-dotcrit', [
  mod('critChance', 'override', 1),
  mod('critMulti', 'override', 2),
  mod('dotCrit', 'flat', 1),
]);
const poisonSkill = makeSkillInstance({
  ...SKILLS.fireball,
  id: 'probe_crit_poison',
  name: 'Venom Dart',
  tags: ['spell', 'chaos'],
  baseDamage: { chaos: [40, 40] },
  effects: [{ type: 'damage' }, { type: 'status', status: 'poison', chance: 1, magnitude: 0.6 }],
});
gwInternal.resolveHit(hero, poisonSkill, dummy);
assert.equal(dummy.statuses.find(s => s.id === 'poison')?.crit, true, 'dotCrit stamps crit on active ailment');
gw.texts = [];
for (let i = 0; i < 40 && !gw.texts.length; i++) gw.update(1 / 60);
const critDotPopup = gw.texts.find(t => t.damage?.cadence === 'dot');
assert.ok(critDotPopup, 'critical poison emits DoT popup');
assert.equal(critDotPopup!.color, cfg.palette.chaos, 'chaos ailment wears chaos violet');
assert.match(critDotPopup!.text, /^\d+!$/, 'dotCrit popup ends with !');
const critDotRow = damageTextRows([critDotPopup!], false)[0];
assert.equal(critDotRow.italic, true, 'dotCrit renders italic');
assert.equal(critDotRow.crit, true, 'dotCrit carries crit flag');

// 4. Shield-soaked hit reports pool damage with shielded: true while HitResult.total / life stays untouched; Ply-eaten & Evade emit zero text
resetCombatants();
dummy.sheet.setSource('grammar-es', [mod('energyShield', 'override', 500)]);
dummy.fillResources();
const dummyLifeBeforeEs = dummy.life;
const fireHit = makeSkillInstance({
  ...SKILLS.fireball,
  baseDamage: { fire: [45, 45] },
  effects: [{ type: 'damage' }],
});
gwInternal.resolveHit(hero, fireHit, dummy);
assert.equal(dummy.life, dummyLifeBeforeEs, '100% ES-soaked hit leaves Life untouched');
assert.ok(dummy.es < 500, 'ES absorbed the incoming hit');
assert.equal(gw.texts.length, 1, 'ES-soaked hit still emits pool damage popup');
assert.equal(gw.texts[0].text, String(Math.round(500 - dummy.es)));
assert.equal(gw.texts[0].color, cfg.palette.fire);
assert.equal(damageTextRows(gw.texts, false)[0].shielded, true, '100% shield-soaked hit projects shielded rim flag');

resetCombatants();
dummy.plies = 2; dummy.pliesMax = 2;
gwInternal.resolveHit(hero, fireHit, dummy);
assert.equal(dummy.plies, 1, 'ply absorbed the hit');
assert.equal(gw.texts.length, 0, 'ply-eaten zero-damage hit emits no "0" popup and no prose');

resetCombatants();
dummy.sheet.setSource('grammar-block', [mod('blockChance', 'override', 0.75), mod('blockValue', 'override', 999)]);
const meleeStrike = makeSkillInstance({
  ...SKILLS.cleave,
  tags: ['attack', 'melee', 'physical'],
  baseDamage: { physical: [80, 80] },
  effects: [{ type: 'damage' }],
});
let coldBlocks = 0;
for (let i = 0; i < 12; i++) {
  const textsBefore: number = gw.texts.length, lifeBeforeBlock = dummy.life;
  gwInternal.resolveHit(hero, meleeStrike, dummy);
  if (dummy.life === lifeBeforeBlock) {
    coldBlocks++;
    assert.equal(gw.texts.length, textsBefore, 'Show, Don\'t Tell: cold block emits zero prose or "0" text');
  }
}
assert.ok(coldBlocks >= 1, 'at least one cold block triggered');

dummy.sheet.setSource('grammar-block', [mod('blockChance', 'override', 0.75), mod('blockValue', 'override', 999), mod('blockPower', 'override', 0.5)]);
let seepBlocks = 0;
for (let i = 0; i < 12; i++) {
  const textsBefore: number = gw.texts.length, lifeBeforeSeep = dummy.life;
  gwInternal.resolveHit(hero, meleeStrike, dummy);
  const lost = lifeBeforeSeep - dummy.life;
  if (lost > 0 && lost < 70) {
    seepBlocks++;
    assert.equal(gw.texts.length, textsBefore + 1, 'seeping passive block emits numeric seep popup');
    assert.equal(gw.texts.at(-1)!.text, String(Math.round(lost)));
    assert.equal(gw.texts.at(-1)!.color, cfg.palette.physical);
  }
}
assert.ok(seepBlocks >= 1, 'at least one seeping passive block triggered');

// 5. Incoming hero wound + Minion hit + Scope curation ('all', 'hero', 'outgoing', 'incoming')
resetCombatants();
const minion = gw.createMonster('zombie', 1, 'player', hero);
minion.pos = { x: hero.pos.x + 40, y: hero.pos.y + 30 };
minion.brain = undefined;
gw.actors.push(minion);
minion.sheet.setSource('minion-probe', [mod('accuracy', 'override', 100000), mod('critChance', 'override', 0)]);
gwInternal.resolveHit(hero, fireHit, dummy);
gwInternal.resolveHit(minion, meleeStrike, dummy);
const enemyBolt = makeSkillInstance({
  ...SKILLS.spark,
  tags: ['spell', 'lightning'],
  baseDamage: { lightning: [33, 33] },
  effects: [{ type: 'damage' }],
});
gwInternal.resolveHit(dummy, enemyBolt, hero);
assert.equal(gw.texts.length, 3, 'hero hit, minion hit, and incoming hero wound all recorded');
const seatId = gw.localSeat?.id;
const allRows = damageTextRows(gw.texts, false, false, 1, { scope: 'all', seatId, heroId: hero.id });
assert.equal(allRows.length, 3);
assert.equal(allRows[2].incoming, true, 'enemy hit on hero projects incoming framing');
assert.equal(allRows[2].color, cfg.palette.lightning, 'incoming hit preserves lightning fill color');
assert.match(allRows[2].text, /^\d+$/, 'incoming hit stays unsigned');

const heroScopeRows = damageTextRows(gw.texts, false, false, 1, { scope: 'hero', seatId, heroId: hero.id });
assert.deepEqual(heroScopeRows.map(r => r.damage?.source), [fireHit.def.name, enemyBolt.def.name], 'hero scope hides minion numbers');
const outgoingScopeRows = damageTextRows(gw.texts, false, false, 1, { scope: 'outgoing', seatId, heroId: hero.id });
assert.deepEqual(outgoingScopeRows.map(r => r.damage?.source), [fireHit.def.name, meleeStrike.def.name], 'outgoing scope hides incoming hero wounds');
const incomingScopeRows = damageTextRows(gw.texts, false, false, 1, { scope: 'incoming', seatId, heroId: hero.id });
assert.deepEqual(incomingScopeRows.map(r => r.damage?.source), [enemyBolt.def.name], 'incoming scope isolates hero wounds');

console.log('PASS skill-aligned palette, post-mitigation predominant type, ! crits, italic DoTs & dotCrits, shield rim, zero suppression, incoming framing, and scope curation');
