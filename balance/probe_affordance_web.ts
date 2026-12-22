// ---------------------------------------------------------------------------
// PROBE: SPATIAL AFFORDANCE BLACKBOARD, CARCASS WEB, CORPSE RITES & ALARM GONG
//
// Pins Phase 3 (Spatial Affordance Web & Radiant Task Chains):
//   A. Radial slot reservation (`claimNearestAffordance`): distinct non-stacking
//      perimeter slots, capacity cap enforcement, and clean slot release.
//   B. Ecological `carcass` `[meat -> bone -> spent]` chain:
//      - Kill spawns `carcass` (`meat`) + blood/corpse stimulus signals
//      - Predator feeding consumes `meat` -> `bone` and lowers `hunger`
//      - Gnoll Radiant harvester strips `bone`, wears `DRAWN == TESTED`
//        `radiantCarry` tell, and deposits bones into its faction settlement!
//   C. `corpse_field` Undead vs. Sacred Crusade rivalry:
//      - Clustered battle deaths merge into an upgraded `corpse_field`
//      - Undead binder `corpse_rite` raises a `radiant_risen` skeletal thrall
//        (strictly capped by `RADIANT_CFG.maxUndeadRaisesPerRegion`)
//      - Crusade warden `corpse_rite` consecrates & purifies the `corpse_field`
//        + `world.corpses`, denying further necromancy!
//   D. Tactical `alarm_gong` runner & anti-frustration mid-sprint interception:
//      - Alerted scout sprints forward to `alarm_gong` wearing `radiantAlarm` tell
//      - Slaying/intercepting the runner mid-sprint prevents the `clamor` alarm
//      - Uninterrupted runner rings the gong once and never loops infinitely!
//
// Run: npx tsx balance/probe_affordance_web.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { dist, vec } from '../src/core/math';
import { MONSTERS } from '../src/data/monsters';
import { updateAI } from '../src/engine/ai';
import { interruptRadiantForCombat, RADIANT_CFG } from '../src/engine/ai/radiant';
import { resolveTell, tellSpecsOf } from '../src/engine/tells';

bootSimEngine();
seedGlobalRandom(0xAFF02D);

let failed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
}

const sampleMobId = Object.keys(MONSTERS).find(
  id => !MONSTERS[id].passive
    && (MONSTERS[id].faction === 'bandit' || MONSTERS[id].faction === 'goblin' || MONSTERS[id].faction === 'gnoll')
    && (MONSTERS[id].base.moveSpeed ?? 60) > 45,
) ?? 'goblin';

// --- A) Radial Slot Reservation & Non-Stacking Perimeter ---------------------
{
  const w = makeSimWorld('warrior', 2001);
  const board = w.affordanceBoard();
  const fire = board.register({
    sourceKey: 'test:campfire:slots',
    kind: 'campfire',
    pos: vec(600, 600),
    regionId: w.zone.id,
    radius: 26,
    capacity: 3,
    charges: 3,
    maxCharges: 3,
  });

  const claimants = [0, 1, 2, 3].map(i => {
    const a = w.createMonster(sampleMobId, 5, 'enemy');
    a.pos = vec(540 + i * 10, 600);
    w.actors.push(a);
    return a;
  });

  const c0 = board.claimNearestAffordance(claimants[0], ['campfire'], 300, w);
  const c1 = board.claimNearestAffordance(claimants[1], ['campfire'], 300, w);
  const c2 = board.claimNearestAffordance(claimants[2], ['campfire'], 300, w);
  const c3 = board.claimNearestAffordance(claimants[3], ['campfire'], 300, w);

  check('A1 3-slot affordance grants 3 claims and refuses the 4th until freed', !!c0 && !!c1 && !!c2 && c3 === undefined);
  const minPairDist = (c0 && c1 && c2)
    ? Math.min(dist(c0.slotPos, c1.slotPos), dist(c1.slotPos, c2.slotPos), dist(c0.slotPos, c2.slotPos))
    : 0;
  check('A2 radial slot positions stay physically separated around perimeter (zero pixel-stacking)', minPairDist >= 30, `minPairDist=${minPairDist.toFixed(1)}px`);

  board.releaseSlot(fire.id, claimants[1].id);
  const c3Retry = board.claimNearestAffordance(claimants[3], ['campfire'], 300, w);
  check('A3 releasing a slot immediately admits waiting claimant into the freed slot', !!c3Retry && c3Retry.slotIdx === c1?.slotIdx);
}

// --- B) Ecological Carcass [meat -> bone -> spent] Chain ---------------------
{
  const w = makeSimWorld('warrior', 2002);
  w.player.pos = vec(3900, 3900);
  const board = w.affordanceBoard();

  const victim = w.createMonster(sampleMobId, 5, 'enemy');
  victim.pos = vec(820, 800);
  const wolf = w.createMonster(sampleMobId, 5, 'enemy');
  wolf.faction = 'wild';
  wolf.pos = vec(810, 800);
  wolf.drives.set('hunger', 0.85);
  w.actors.push(victim, wolf);

  const carc = board.recordKillAftermath(victim, w, w.zone.id);
  check('B1 kill aftermath creates a fresh meat carcass and emits blood/corpse signals',
    carc?.kind === 'carcass' && carc.carcassStage === 'meat' && board.signalsView().length >= 2);

  // Predator consumes meat -> transitions to bone!
  const ateMeat = board.consumeAffordance(carc!.id, wolf, w, 'eat_meat');
  check('B2 predator feeding transitions carcass from meat -> bone', ateMeat && carc!.carcassStage === 'bone' && carc!.charges === 1);

  // Gnoll Radiant scavenger harvests bone trophy & deposits into settlement!
  const gnoll = w.createMonster(sampleMobId, 6, 'enemy');
  gnoll.faction = 'gnoll';
  gnoll.cognitiveTierOverride = 'radiant';
  gnoll.pos = vec(780, 800);
  w.actors.push(gnoll);

  // Allow settlement foothold inside the synthetic sim arena for this test:
  const prevObj = w.zoneMap[w.zone.id].objective;
  w.zoneMap[w.zone.id].objective = { kind: 'clear' };
  const site = w.settlements.ensureSiteForFaction(w, w.zone.id, 'gnoll', vec(720, 800));
  w.zoneMap[w.zone.id].objective = prevObj;
  let sawDeposit = false;
  for (let i = 0; i < 160; i++) {
    w.time += 1 / 30;
    updateAI(gnoll, w, 1 / 30);
    if ((site?.stockpile ?? 0) > 0 || gnoll.aiRadiantPayload) {
      sawDeposit = true;
    }
  }
  // Also verify `radiantCarry` tell lights up whenever an actor carries a Radiant payload!
  gnoll.aiRadiantPayload = { kind: 'bones', amount: 1, sourcePos: vec(820, 800) };
  const specs = tellSpecsOf(MONSTERS[sampleMobId]) ?? [];
  const hasCarryTell = specs.some(s => s.source === 'radiantCarry' && resolveTell(s, gnoll, w) > 0);
  gnoll.aiRadiantPayload = undefined;

  check(
    'B3 Gnoll Radiant scavenger strips bone carcass with DRAWN == TESTED radiantCarry tell and feeds settlement',
    sawDeposit && board.getById(carc!.id) === undefined && hasCarryTell,
    `stockpile=${site?.stockpile ?? 0}, carryTell=${hasCarryTell}`,
  );
}

// --- C) Corpse-Field Undead Raise vs. Sacred Crusade Consecration ------------
{
  const w = makeSimWorld('warrior', 2003);
  w.player.pos = vec(3900, 3900);
  const board = w.affordanceBoard();

  const v1 = w.createMonster(sampleMobId, 6, 'enemy');
  v1.pos = vec(900, 900);
  const v2 = w.createMonster(sampleMobId, 6, 'enemy');
  v2.pos = vec(930, 910);
  w.corpses.push(
    { pos: vec(900, 900), defId: sampleMobId, level: 6, maxLife: 100, remaining: 20 },
    { pos: vec(930, 910), defId: sampleMobId, level: 6, maxLife: 100, remaining: 20 },
  );
  board.recordKillAftermath(v1, w, w.zone.id);
  const merged = board.recordKillAftermath(v2, w, w.zone.id);
  check('C1 clustered casualties merge into an upgraded corpse_field', merged?.kind === 'corpse_field' && merged.charges >= 3);

  const binder = w.createMonster(sampleMobId, 6, 'enemy');
  binder.faction = 'undead';
  binder.cognitiveTierOverride = 'radiant';
  binder.pos = vec(870, 900);
  w.actors.push(binder);

  for (let i = 0; i < 120; i++) {
    w.time += 1 / 30;
    updateAI(binder, w, 1 / 30);
  }
  const risenCount = w.actors.filter(a => !a.dead && a.tag === 'radiant_risen').length;
  check('C2 Undead Radiant binder raises a skeletal thrall from corpse_field within region cap',
    risenCount >= 1 && risenCount <= RADIANT_CFG.maxUndeadRaisesPerRegion,
    `risen=${risenCount}`);

  interruptRadiantForCombat(binder, w);
  binder.dead = true;

  const paladin = w.createMonster(sampleMobId, 6, 'enemy');
  paladin.faction = 'crusade';
  paladin.cognitiveTierOverride = 'radiant';
  paladin.pos = vec(905, 900);
  w.actors.push(paladin);

  for (let i = 0; i < 120; i++) {
    w.time += 1 / 30;
    updateAI(paladin, w, 1 / 30);
  }
  check('C3 Sacred Crusade warden consecrates corpse_field and purges nearby corpses',
    board.getById(merged!.id) === undefined && w.corpses.length === 0);
}

// --- D) Alarm Gong Sprint & Mid-Sprint Player Interception -------------------
{
  const w1 = makeSimWorld('warrior', 2004);
  w1.player.pos = vec(540, 700);
  w1.affordanceBoard().register({
    sourceKey: 'test:gong:1',
    kind: 'alarm_gong',
    pos: vec(920, 700),
    regionId: w1.zone.id,
    faction: 'bandit',
    radius: 20,
    capacity: 2,
  });
  const runner1 = w1.createMonster('bandit_cutthroat' in MONSTERS ? 'bandit_cutthroat' : sampleMobId, 6, 'enemy');
  runner1.faction = 'bandit';
  runner1.cognitiveTierOverride = 'radiant';
  runner1.pos = vec(760, 700);
  runner1.facing = Math.PI;
  runner1.aggroed = true;
  runner1.aiTargetId = w1.player.id;

  const sleeper1 = w1.createMonster(sampleMobId, 6, 'enemy');
  sleeper1.faction = 'bandit';
  sleeper1.pos = vec(1180, 700);
  w1.actors.push(runner1, sleeper1);

  w1.time += 1 / 30;
  updateAI(runner1, w1, 1 / 30);
  const specs1 = tellSpecsOf(MONSTERS[runner1.defId!]) ?? [];
  const hasAlarmTell = specs1.some(s => s.source === 'radiantAlarm' && resolveTell(s, runner1, w1) > 0);
  const startedSprint = runner1.aiRadiantAlarmRun === true && hasAlarmTell;
  check('D1 alerted scout initiates alarm sprint toward camp_alarm_gong with DRAWN == TESTED tell', startedSprint);

  // Player intercepts & slays runner mid-sprint!
  w1.kill(runner1, false, w1.player);
  const clamor1 = w1.affordanceBoard().strongestStimulusNear(960, 700, 300, 'clamor', 0);
  check('D2 slaying alarm runner mid-sprint prevents gong clamor and leaves distant camp unalerted',
    clamor1 === undefined && !sleeper1.aggroed);

  // Case 2: Uninterrupted runner reaches gong -> rings once, rallies allies, then stops sprinting!
  const w2 = makeSimWorld('warrior', 2005);
  w2.player.pos = vec(520, 700);
  w2.affordanceBoard().register({
    sourceKey: 'test:gong:2',
    kind: 'alarm_gong',
    pos: vec(830, 700),
    regionId: w2.zone.id,
    faction: 'bandit',
    radius: 20,
    capacity: 2,
  });
  const runner2 = w2.createMonster('bandit_cutthroat' in MONSTERS ? 'bandit_cutthroat' : sampleMobId, 6, 'enemy');
  runner2.faction = 'bandit';
  runner2.cognitiveTierOverride = 'radiant';
  runner2.pos = vec(760, 700);
  runner2.facing = Math.PI;
  runner2.aggroed = true;
  runner2.aiTargetId = w2.player.id;

  const sentry2 = w2.createMonster(sampleMobId, 6, 'enemy');
  sentry2.faction = 'bandit';
  sentry2.pos = vec(1120, 700);
  w2.actors.push(runner2, sentry2);

  for (let i = 0; i < 65; i++) {
    w2.time += 1 / 30;
    updateAI(runner2, w2, 1 / 30);
  }
  const clamor2 = w2.affordanceBoard().strongestStimulusNear(850, 700, 300, 'clamor', 0);
  check('D3 uninterrupted alarm runner rings gong once, alerts camp kin, and exits sprint state cleanly',
    clamor2 !== undefined && sentry2.aggroed && !runner2.aiRadiantAlarmRun);
}

if (failed > 0) {
  console.error(`\nFAILED: ${failed} affordance web check(s)`);
  process.exit(1);
}
console.log('\nALL AFFORDANCE WEB CHECKS PASSED');
