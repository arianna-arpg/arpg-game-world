import assert from 'node:assert/strict';
import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { ELITE_AFFIXES, ELITE_AFFIX_CFG } from '../src/data/eliteAffixes';
import {
  eliteAffixErrors, eliteAffixWeight, rollEliteAffixes, commanderAffixOf,
  applyEliteAffixes, bindEliteRetinue, eliteAffixLinks,
} from '../src/engine/eliteAffixes';
import { RARITY_DEFS, type MonsterRarity } from '../src/engine/rarity';
import { SKILLS } from '../src/data/skills';
import { makeSkillInstance } from '../src/engine/skills';
import { MONSTERS } from '../src/data/monsters';
import { START_ZONE, type ZoneDef } from '../src/data/zones';
import { formNemesis, promoteNemesis, resolveNemesisSlain, touchSaga } from '../src/meta/nemesis';
import { serializeSnapshot, applySnapshot } from '../src/net/snapshot';
import { codexEntries } from '../src/meta/codex';
import { mod } from '../src/engine/stats';
import type { World } from '../src/engine/world';

bootSimEngine();
seedGlobalRandom(90421);
let seq = 0;
const makeWorld = (): World => {
  const w = makeSimWorld('warrior', 90421 + seq++);
  w.zoneMap.qa_elite_arena = {
    id: 'qa_elite_arena', name: 'Elite Arena', level: 50, size: { w: 1800, h: 1200 },
    theme: w.zone.theme, seed: 4412, layout: [], objective: { kind: 'clear', all: true }, exits: [], map: { x: 9100, y: 9100 },
  };
  w.loadZone('qa_elite_arena');
  w.visited.add(w.zone.id);
  w.actors = [w.player];
  w.player.pos = { x: 800, y: 600 };
  w.player.sheet.setSource('probe-tank', [mod('life', 'flat', 100000), mod('accuracy', 'flat', 5000)]);
  w.player.fillResources();
  return w;
};

const check = (label: string, fn: () => void): void => { fn(); console.log(`PASS ${label}`); };
const near = (a: number, b: number, eps = 1e-6): void => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);

check('registry completeness, zero stat-sticks, tapered weights, and Codex coverage', () => {
  assert.deepEqual(eliteAffixErrors(id => !!SKILLS[id]), []);
  const defs = Object.values(ELITE_AFFIXES);
  assert.equal(defs.length, 54);
  assert.equal(defs.filter(d => d.slot === 'signature').length, 16);
  assert.equal(defs.filter(d => d.slot === 'commander').length, 10);
  assert.equal(defs.filter(d => d.slot === 'defense').length, 11);
  assert.equal(defs.filter(d => d.slot === 'reactive').length, 11);
  assert.equal(defs.filter(d => d.slot === 'empowered').length, 6);

  for (const d of defs) {
    near(eliteAffixWeight(d, d.minLevel), d.weight * ELITE_AFFIX_CFG.debutMult);
    near(eliteAffixWeight(d, d.minLevel + ELITE_AFFIX_CFG.debutSpan), d.weight * ELITE_AFFIX_CFG.evergreenMult);
    assert.equal(eliteAffixWeight(d, d.minLevel - 1), 0);
  }

  const w = makeWorld();
  const codexRows = codexEntries(w.account, 'affixes');
  assert.equal(codexRows.length, 54);
});

check('slot budget ladder across Lv 1-100+, stationary/solitary exclusions, and bossSafe policies', () => {
  let seed = 11;
  const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; };

  for (let i = 0; i < 40; i++) {
    const early = rollEliteAffixes('rare', 5, { rng });
    assert.equal(early.length, 2);
    assert.equal(early.filter(id => ELITE_AFFIXES[id].slot === 'signature' || ELITE_AFFIXES[id].slot === 'commander').length, 1);

    const mid = rollEliteAffixes('rare', 45, { rng });
    assert.equal(mid.length, 3);
    assert.equal(mid.filter(id => ELITE_AFFIXES[id].slot === 'defense').length, 1);
    assert.equal(mid.filter(id => ELITE_AFFIXES[id].slot === 'reactive').length, 1);

    const champ = rollEliteAffixes('champion', 50, { rng });
    assert.equal(champ.length, 4);
    assert.equal(champ.filter(id => ELITE_AFFIXES[id].slot === 'empowered').length, 1);

    const apexChamp = rollEliteAffixes('champion', 85, { rng });
    assert.equal(apexChamp.length, 5);

    const soloOnly = rollEliteAffixes('rare', 60, { solitary: true, rng });
    assert.ok(soloOnly.every(id => ELITE_AFFIXES[id].slot !== 'commander'));

    const statOnly = rollEliteAffixes('rare', 80, { stationary: true, rng });
    assert.ok(statOnly.every(id => !ELITE_AFFIXES[id].excludeStationary));
  }

  // Boss policies: tutorial/arena bosses opt out; promoted bosses get 1 (Lv<=35) or 2 (Lv>=36) bossSafe affixes
  assert.deepEqual(rollEliteAffixes('crowned', 50, { isBoss: true, bossAffixes: false, rng }), []);
  assert.equal(MONSTERS.arena_boss_organ.bossAffixes, false);
  const bossEarly = rollEliteAffixes('crowned', 20, { isBoss: true, rng });
  assert.equal(bossEarly.length, 1);
  assert.ok(bossEarly.every(id => ELITE_AFFIXES[id].bossSafe));
  const bossLate = rollEliteAffixes('crowned', 50, { isBoss: true, rng });
  assert.equal(bossLate.length, 2);
  assert.ok(bossLate.every(id => ELITE_AFFIXES[id].bossSafe));
});

check('ambient spawnPacks routes Lone Signatures to n=1 solo and Commander Signatures to bound retinues', () => {
  const savedWeights = Object.fromEntries(Object.entries(RARITY_DEFS).map(([k, v]) => [k, v.weight]));
  try {
    for (const k of Object.keys(RARITY_DEFS) as MonsterRarity[]) RARITY_DEFS[k].weight = k === 'rare' ? 1 : 0;
    let sawSolo = false, sawRetinue = false;
    for (let trial = 0; trial < 50 && (!sawSolo || !sawRetinue); trial++) {
      const w = makeWorld();
      const z: ZoneDef = { ...w.zone, level: 20, packs: { count: [1, 1], size: [4, 4], table: [{ id: 'skeleton_warrior', weight: 1 }] } };
      (w as unknown as { spawnPacks(z: ZoneDef): void }).spawnPacks(z);
      const enemies = w.actors.filter(a => a.team === 'enemy');
      const rares = enemies.filter(a => a.rarity === 'rare');
      assert.equal(rares.length, 1);
      const leader = rares[0];
      const cmd = commanderAffixOf(leader.eliteAffixes);
      if (!cmd) {
        assert.equal(enemies.length, 1, 'Lone Signature Rare must spawn completely solo');
        sawSolo = true;
      } else {
        assert.ok(enemies.length >= 1 + cmd.commander!.retinueCount[0]);
        assert.equal(leader.eliteGroup?.leader, 1);
        assert.ok(enemies.slice(1).every(f => f.eliteGroup?.id === leader.eliteGroup!.id));
        sawRetinue = true;
      }
    }
    assert.ok(sawSolo && sawRetinue, 'both solo and commander rare spawns exercised');
  } finally {
    for (const [k, v] of Object.entries(savedWeights)) RARITY_DEFS[k as MonsterRarity].weight = v;
  }
});

check('commander mechanics: Soul-Bound ward, Houndmaster fear on leader death, and Heir-Bound crown pass', () => {
  // Soul-Bound: Rare takes -45% damage while retinue lives near it, losing ward when retinue dies
  const w = makeWorld();
  const leader = w.createMonster('skeleton_warrior', 25, 'enemy');
  leader.pos = { x: 750, y: 600 }; w.actors.push(leader);
  const f1 = w.createMonster('skeleton_warrior', 25, 'enemy');
  f1.pos = { x: 790, y: 600 }; w.actors.push(f1);
  w.promoteMonster(leader, 'rare', 1, { affixes: ['soul_conduit', 'volatile_ember'] });
  bindEliteRetinue(leader, [f1], 77);
  w.refreshEliteAffixes(1 / 60);
  near(leader.sheet.get('damageTaken'), 0.55);
  assert.equal(eliteAffixLinks(w.actors, leader.pos).length, 1);
  w.kill(f1, false, w.player);
  w.refreshEliteAffixes(1 / 60);
  near(leader.sheet.get('damageTaken'), 1.0);

  // Houndmaster: slaying the leader snaps movement tethers and panics surviving hounds
  const w2 = makeWorld();
  const hm = w2.createMonster('skeleton_warrior', 30, 'enemy');
  const hound = w2.createMonster('skeleton_warrior', 30, 'enemy');
  hm.pos = { x: 750, y: 600 }; hound.pos = { x: 790, y: 600 };
  w2.actors.push(hm, hound);
  w2.promoteMonster(hm, 'rare', 1, { affixes: ['pack_houndmaster', 'volatile_ember'] });
  bindEliteRetinue(hm, [hound], 88);
  assert.ok(hound.movementTether);
  w2.kill(hm, false, w2.player);
  assert.equal(hound.movementTether, undefined);
  assert.ok(hound.isPanicked());

  // Heir-Bound: killing the monarch first passes half the crown to the healthiest surviving follower
  const w3 = makeWorld();
  const king = w3.createMonster('skeleton_warrior', 82, 'enemy');
  const heir = w3.createMonster('skeleton_warrior', 82, 'enemy');
  king.pos = { x: 750, y: 600 }; heir.pos = { x: 790, y: 600 };
  w3.actors.push(king, heir);
  const baseHeirMax = heir.maxLife();
  w3.promoteMonster(king, 'rare', 1, { affixes: ['usurper_throne', 'volatile_ember'] });
  bindEliteRetinue(king, [heir], 99);
  w3.kill(king, false, w3.player);
  assert.ok(heir.maxLife() > baseHeirMax * 1.5);
  assert.equal(heir.rarity, 'rare');
});

check('live combat counterplay: Dampening dome, Stone-Gaze facing, Cinder-Seed punt, and Four-Seated crystals', () => {
  // Dampening Dome: distant attacker deals 60% damage; stepping inside deals 100%
  const w = makeWorld();
  const rare = w.createMonster('skeleton_warrior', 40, 'enemy');
  rare.pos = { x: 800, y: 600 };
  rare.sheet.setBase('life', 10000); rare.sheet.setBase('armor', 0); rare.sheet.setBase('evasion', 0);
  w.actors.push(rare);
  w.promoteMonster(rare, 'rare', 1, { affixes: ['dampening_dome'] });
  const intercept = rare.lifeDamageInterceptors!.get('eliteAffix:dampening_dome:dome')!;
  const pkt = { amounts: { physical: 100 }, crit: false, tags: new Set<'physical'>(['physical']), sourceName: 'Strike' };
  w.player.pos = { x: 1100, y: 600 };
  near(intercept(100, { attacker: w.player, packet: pkt, intercepted: 0 }), 60);
  w.player.pos = { x: 850, y: 600 };
  near(intercept(100, { attacker: w.player, packet: pkt, intercepted: 0 }), 100);

  // Stone-Gaze: looking away avoids petrification; looking directly at the Rare roots the player
  const w2 = makeWorld();
  const medusa = w2.createMonster('skeleton_warrior', 60, 'enemy');
  medusa.pos = { x: 900, y: 600 }; w2.actors.push(medusa);
  w2.promoteMonster(medusa, 'rare', 1, { affixes: ['medusa_glare'] });
  w2.player.pos = { x: 750, y: 600 };
  w2.player.facing = Math.PI; // looking AWAY from medusa (+x)
  for (let i = 0; i < 320; i++) w2.refreshEliteAffixes(1 / 60);
  assert.ok(!w2.player.statuses.some(s => s.id === 'rooted'));
  w2.player.facing = 0; // looking AT medusa (+x)
  for (let i = 0; i < 660; i++) w2.refreshEliteAffixes(1 / 60);
  assert.ok(w2.player.statuses.some(s => s.id === 'rooted'));

  // Cinder-Seed Bowling: striking the spawned bomb punts it back into the Rare for bonus damage
  const w3 = makeWorld();
  const bowler = w3.createMonster('skeleton_warrior', 65, 'enemy');
  bowler.pos = { x: 920, y: 600 }; w3.actors.push(bowler);
  w3.promoteMonster(bowler, 'rare', 1, { affixes: ['cinder_bowling'] });
  w3.player.pos = { x: 760, y: 600 };
  for (let i = 0; i < 180; i++) w3.refreshEliteAffixes(1 / 60);
  const bomb = w3.actors.find(a => a.name === 'Cinder-Seed' && !a.dead);
  assert.ok(bomb);
  const beforeLife = bowler.life;
  w3.companionPulseHit(w3.player, w3.player.skills[0]!, bomb!, 1);
  for (let i = 0; i < 60; i++) w3.refreshEliteAffixes(1 / 60);
  assert.ok(bowler.life < beforeLife, 'punted Cinder-Seed detonated onto Rare');

  // Four-Seated Empowered Keystone: shattering all 3 Seal Crystals cracks the ward into stunned sunder
  const w4 = makeWorld();
  const champ = w4.createMonster('skeleton_warrior', 70, 'enemy');
  champ.pos = { x: 860, y: 600 }; w4.actors.push(champ);
  w4.promoteMonster(champ, 'champion', 1, { affixes: ['fourfold_seal'] });
  champ.life = champ.maxLife() * 0.55;
  w4.refreshEliteAffixes(1 / 60);
  const seals = w4.actors.filter(a => a.name === 'Seal Crystal' && !a.dead);
  assert.equal(seals.length, 3);
  near(champ.sheet.get('damageTaken'), 0.3);
  for (const s of seals) w4.companionPulseHit(w4.player, w4.player.skills[0]!, s, 1);
  w4.refreshEliteAffixes(1 / 60);
  assert.ok(champ.isStunned());
  near(champ.sheet.get('damageTaken'), 1.35);
});

check('lossless persistence across ZoneMemory, JSON save, Nemesis deed evolution, Companions, and Co-op', () => {
  // 1. ZoneMemory + JSON worldstate round-trip preserves exact affixes & maxLife without rerolling
  const w = makeWorld();
  const origin = w.zone.id;
  const rare = w.createMonster('skeleton_warrior', 50, 'enemy');
  rare.pos = { x: 850, y: 600 }; rare.fromZoneGen = true;
  w.actors.push(rare);
  const pinned = ['thunder_obelisk', 'graveglass_ward', 'crimson_siphon'];
  w.promoteMonster(rare, 'rare', 1, { distinctName: 'Goresnap', affixes: pinned });
  rare.life = rare.maxLife() * 0.6;
  const expectLife = rare.life, expectMax = rare.maxLife();
  w.loadZone(START_ZONE);
  const rawSave = JSON.parse(JSON.stringify(w.serializeWorldState()));
  const resumed = makeWorld();
  resumed.zoneMap.qa_elite_arena = w.zoneMap.qa_elite_arena;
  assert.ok(resumed.adoptWorldState(rawSave));
  resumed.loadZone(origin);
  const restored = resumed.actors.find(a => a.name === 'Goresnap')!;
  assert.ok(restored);
  assert.deepEqual(restored.eliteAffixes, pinned);
  near(restored.maxLife(), expectMax);
  near(restored.life, expectLife);

  // 2. Nemesis bornAffixes persistence & deed-affix evolution on rank promotion / cheat death
  const saga = touchSaga(w.account, 'Arianna');
  const nem = formNemesis(saga, 'skeleton_warrior', 'undead', 'slayer', () => 0.2,
    { name: 'Vorgath', bornRarity: 'rare', bornAffixes: ['iron_orbit', 'front_aegis'] });
  assert.deepEqual(nem.bornAffixes, ['iron_orbit', 'front_aegis']);
  promoteNemesis(nem, 'escaped');
  assert.ok(nem.bornAffixes!.includes('phase_stalker'));
  assert.equal(resolveNemesisSlain(saga, nem.id, () => 0.01), 'cheated');
  assert.equal(nem.bornAffixes!.length, 4);

  // 3. Companion save/restore preserves eliteAffixes
  const beast = w.createMonster('skeleton_warrior', 25, 'enemy');
  w.actors.push(beast);
  w.promoteMonster(beast, 'rare', 1, { distinctName: 'Frostmaw', affixes: ['iron_orbit', 'graveglass_ward'] });
  w.meta.knownSkills.set('tame_beast', makeSkillInstance(SKILLS.tame_beast));
  w.tameCompanion(w.player, beast, 'tame_beast');
  const savedComp = w.companionBonds.saved(beast);
  assert.deepEqual(savedComp.eliteAffixes, ['iron_orbit', 'graveglass_ward']);
  const wComp = makeWorld();
  wComp.meta.knownSkills.set('tame_beast', makeSkillInstance(SKILLS.tame_beast));
  wComp.restoreCompanions([savedComp]);
  const restoredBeast = wComp.actors.find(a => a.companion)!;
  assert.deepEqual(restoredBeast.eliteAffixes, ['iron_orbit', 'graveglass_ward']);

  // 4. Co-op snapshot replicates eliteAffixes, eliteGroup, and eliteEffects
  const host = makeWorld();
  const hRare = host.createMonster('skeleton_warrior', 35, 'enemy');
  hRare.pos = { x: 860, y: 600 }; host.actors.push(hRare);
  host.promoteMonster(hRare, 'rare', 1, { distinctName: 'Stormcrown', affixes: ['dampening_dome'] });
  host.refreshEliteAffixes(1 / 60);
  assert.ok(host.eliteEffects.length > 0);
  const client = makeWorld();
  applySnapshot(client, serializeSnapshot(host, 1));
  const cRare = client.actors.find(a => a.name === 'Stormcrown')!;
  assert.deepEqual(cRare.eliteAffixes, ['dampening_dome']);
  assert.equal(client.eliteEffects.length, host.eliteEffects.length);
});

// Verify applyEliteAffixes is idempotent and clears cleanly
{
  const w = makeWorld();
  const m = w.createMonster('skeleton_warrior', 20, 'enemy');
  applyEliteAffixes(m, ['iron_orbit', 'plated_plies']);
  assert.equal(m.pliesMax, 4);
  applyEliteAffixes(m, ['graveglass_ward']);
  assert.equal(m.sheet.getSourceMods('eliteAffix:iron_orbit'), undefined);
  assert.equal(m.pliesMax, 0);
  assert.ok(m.sheet.getSourceMods('eliteAffix:graveglass_ward'));
}

check('cross-system seams: standalone solitary gate, re-promotion idempotency, dormancy, displacement, AI dodge, and allegiance cleanup', () => {
  // 1. Standalone promoteMonster('rare' / 'champion') NEVER rolls an inert retinue-less commander affix
  const w = makeWorld();
  for (let i = 0; i < 60; i++) {
    const solo = w.createMonster('skeleton_warrior', 45, 'enemy');
    w.promoteMonster(solo, i % 3 === 0 ? 'champion' : 'rare');
    assert.ok(solo.eliteAffixes && solo.eliteAffixes.length >= 2);
    assert.equal(commanderAffixOf(solo.eliteAffixes), undefined, `standalone promotion rolled commander affix: ${solo.eliteAffixes}`);
  }
  // Whereas hasRetinue: true CAN roll commander affixes
  let sawCmd = false;
  for (let i = 0; i < 60; i++) {
    const ldr = w.createMonster('skeleton_warrior', 45, 'enemy');
    w.promoteMonster(ldr, 'rare', 1, { hasRetinue: true });
    if (commanderAffixOf(ldr.eliteAffixes)) sawCmd = true;
  }
  assert.ok(sawCmd, 'hasRetinue promotions must remain eligible for commander affixes');

  // 2. Re-promoting magic -> rare -> champion -> normal never compounds radius/xpValue and cleans up sources/props
  const base = w.createMonster('skeleton_warrior', 30, 'enemy');
  const nativeR = base.radius, nativeXp = base.xpValue;
  w.actors.push(base);
  w.promoteMonster(base, 'magic');
  near(base.radius, nativeR * RARITY_DEFS.magic.sizeMul);
  w.promoteMonster(base, 'rare', 2, { affixes: ['thunder_obelisk', 'plated_plies', 'frost_wake'] });
  near(base.radius, nativeR * RARITY_DEFS.rare.sizeMul);
  assert.equal(base.xpValue, Math.round(nativeXp * RARITY_DEFS.rare.xpMul));
  assert.ok(base.sheet.getSourceMods('rarityStack1'));
  w.promoteMonster(base, 'champion', 1);
  near(base.radius, nativeR * RARITY_DEFS.champion.sizeMul);
  assert.equal(base.xpValue, Math.round(nativeXp * RARITY_DEFS.champion.xpMul));
  assert.equal(base.sheet.getSourceMods('rarityStack1'), undefined);
  assert.equal(base.name, `Champion ${MONSTERS.skeleton_warrior.name}`);
  w.promoteMonster(base, 'normal');
  near(base.radius, nativeR);
  assert.equal(base.xpValue, nativeXp);
  assert.equal(base.eliteAffixes, undefined);
  assert.equal(base.pliesMax, 0);
  assert.equal(base.wake, undefined);

  // 3. Dormant / burrowed / grabbed elites stay quiet until freed, and forced displacement >32u cancels holdCaster channels
  const w2 = makeWorld();
  w2.player.pos = { x: 700, y: 600 };
  const sniper = w2.createMonster('skeleton_warrior', 40, 'enemy');
  sniper.pos = { x: 840, y: 600 };
  sniper.burrow = { phase: 'travel', t: 0, to: { x: 840, y: 600 }, speed: 200, damageFrac: 0, emergeRadius: 30, dustAcc: 0, color: '#886644' };
  w2.actors.push(sniper);
  w2.promoteMonster(sniper, 'rare', 1, { affixes: ['sniper_deadlock', 'dampening_dome'] });
  w2.refreshEliteAffixes(4.0);
  assert.equal(sniper.eliteState!.marks.length, 0, 'burrowed Rare must not begin sniper channels');
  assert.equal(w2.eliteEffects.length, 0, 'burrowed Rare must not leak dome visuals underground');

  // Wake up -> begins sniper deadlock -> shove > 32u cancels the lock!
  sniper.burrow = undefined;
  w2.refreshEliteAffixes(3.5);
  assert.equal(sniper.eliteState!.marks.length, 1, 'awakened Rare begins sniper deadlock');
  sniper.pos.x += 50; // knocked back > 32u!
  w2.refreshEliteAffixes(0.1);
  assert.equal(sniper.eliteState!.marks.length, 0, 'forced displacement >32u interrupts holdCaster channel');

  // 4. imminentThreatTo perceives Rare telegraphs with stable ref AND respects Tempest-Eye inner safe pocket
  const w3 = makeWorld();
  w3.player.pos = { x: 860, y: 600 };
  const storm = w3.createMonster('skeleton_warrior', 40, 'enemy');
  storm.pos = { x: 700, y: 600 }; // dist = 160 -> inside [95..210] outer storm ring!
  w3.actors.push(storm);
  w3.promoteMonster(storm, 'rare', 1, { affixes: ['eye_of_the_storm'] });
  w3.refreshEliteAffixes(4.0);
  const t1 = w3.imminentThreatTo(w3.player, 8);
  assert.ok(t1, 'imminentThreatTo detects outer Tempest-Eye ring');
  w3.refreshEliteAffixes(0.1);
  const t2 = w3.imminentThreatTo(w3.player, 8);
  assert.ok(t2 && t2.ref === t1.ref, 'threat ref stays stable across frames for AI reaction rolls');
  // Step inside the safe eye (dist = 40 < innerRadius 95 - pad 8) -> no longer threatened!
  w3.player.pos = { x: 740, y: 600 };
  assert.equal(w3.imminentThreatTo(w3.player, 8), null, 'safe inner pocket of Tempest-Eye is not flagged as threat');

  // 5. Allegiance swap (charm / tame) immediately retires active hostile props
  const w4 = makeWorld();
  w4.player.pos = { x: 700, y: 600 };
  const obelisk = w4.createMonster('skeleton_warrior', 30, 'enemy');
  obelisk.pos = { x: 820, y: 600 };
  w4.actors.push(obelisk);
  w4.promoteMonster(obelisk, 'rare', 1, { affixes: ['thunder_obelisk'] });
  w4.refreshEliteAffixes(3.0);
  const pylon = w4.actors.find(a => a.name === 'Storm Pylon' && !a.dead);
  assert.ok(pylon, 'Storm Pylon planted while hostile');
  obelisk.team = 'player';
  w4.refreshEliteAffixes(0.1);
  assert.ok(pylon.dead, 'Storm Pylon retired immediately when owner changes allegiance');
});

console.log('PASS elite affixes integration');
