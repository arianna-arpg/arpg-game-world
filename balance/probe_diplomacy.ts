// ---------------------------------------------------------------------------
// PROBE: FACTION DIPLOMACY MATRIX, CROSS-FACTION AI & OFF-STREAM MOTOR RNG
//
// Pins Phase 1 of the AI & Behavioral Overhaul on the real engine:
//   A. O(1) 72-faction disposition matrix: ontology coverage over FACTIONS,
//      Undead vs living universal hostility, Sacred Orders vs Undead/Demon/Occult,
//      opposing Elemental poles, Sanctuary neutrality (roadwarden_toll / durance_toll),
//      RESERVED_KIN auto-ally bar, and first-inserted RUN_STANCE_LAYERS precedence.
//   B. Opportunistic & Predatory dispositions + squad-shared cross-faction grudges:
//      Bandits ignore full-HP Gnolls, pounce on bloodied (<60% HP) or lootSack/wayfarer
//      targets, and trigger squad-shared retaliation grudges that decay cleanly.
//      Predators hunt herbivore factions when hungry (>=0.45) or during open-sky twilight.
//   C. Cross-faction `.team` fixes on live updateAI & World:
//      - Menders heal wounded allies & coalition partners, NEVER hostile Undead.
//      - breakOutnumbered counts hostile Undead as foes (not friends) and latches once.
//      - focusLeader adopts a squad leader's cross-faction enemy target.
//      - interpose shields `'ally'`-stance coalition casters, never hostile casters.
//      - panicOnAllyDeath ignores hostile enemy deaths and fires on allied deaths.
//   D. Seamless tell-spec parity (`tellSpecsOf === bodyTellSpecs`) across all MONSTERS
//      and off-stream `aiMotorRng` isolation (updateAI consumes zero global Math.random()).
//
// Run: npx tsx balance/probe_diplomacy.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { vec } from '../src/core/math';
import {
  FACTIONS, MONSTERS, RESERVED_KIN, WAR_PAIRS, factionStance, setRunStances,
} from '../src/data/monsters';
import {
  DISP_ALLY, DISP_HOSTILE, DISP_OPPORTUNISTIC, DISP_PREDATORY,
  FACTION_ONTOLOGY, OPPORTUNIST_CFG, PREDATION_CFG,
} from '../src/data/diplomacy';
import {
  areActorsAllied, areEnemyFactionsHostile, factionDisposition, noteCrossFactionGrudge,
} from '../src/engine/diplomacy';
import { updateAI } from '../src/engine/ai';
import { bodyTellSpecs } from '../src/engine/intent';
import { tellSpecsOf } from '../src/engine/tells';
import { DAY_LENGTH } from '../src/world/daynight';
import { makeSkillInstance } from '../src/engine/skills';
import { SKILLS } from '../src/data/skills';
import type { Actor } from '../src/engine/actor';

bootSimEngine();
seedGlobalRandom(0xD1910);

let failed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
}

// --- A) O(1) Faction Disposition Matrix & Ontology Coverage ------------------
{
  const missingOntology = Object.keys(FACTIONS).filter(f => !FACTION_ONTOLOGY[f]);
  check('A1 every registered faction in FACTIONS has an explicit FACTION_ONTOLOGY profile',
    missingOntology.length === 0, missingOntology.join(', '));

  const livingSample = ['goblin', 'gnoll', 'bandit', 'wild', 'freehold', 'sylvan', 'rootwild', 'bloomkin'];
  const undeadHostileAll = livingSample.every(
    f => factionDisposition('undead', f) === DISP_HOSTILE && factionDisposition(f, 'undead') === DISP_HOSTILE,
  );
  check('A2 risen undead are symmetrically hostile to all living factions', undeadHostileAll);

  const sacredTargets = ['undead', 'demon', 'occult', 'sarcophate', 'bandit', 'goblin'];
  check('A3 sacred orders (seraphic, crusade) purge undead, demons, occultists & raiders',
    sacredTargets.every(f => factionStance('seraphic', f) === 'hostile' && factionStance('crusade', f) === 'hostile'));

  check('A4 opposing elemental poles clash (emberkin vs rimebound) while kindred elementals stay at peace',
    factionStance('emberkin', 'rimebound') === 'hostile'
    && factionStance('rimebound', 'emberkin') === 'hostile'
    && factionStance('emberkin', 'elemental') !== 'hostile');

  const sanctuaries = ['roadwarden_toll', 'durance_toll'];
  const sanctuaryClean = sanctuaries.every(s =>
    Object.keys(FACTIONS).every(f => f === s || (factionStance(s, f) === 'neutral' && factionStance(f, s) === 'neutral'))
    && !WAR_PAIRS.some(([a, b]) => a === s || b === s),
  );
  check('A5 sanctuary calm stamps (roadwarden_toll, durance_toll) stay neutral both ways and off WAR_PAIRS', sanctuaryClean);

  const reservedAutoAllies: string[] = [];
  for (const r of Object.keys(RESERVED_KIN)) {
    for (const f of Object.keys(FACTIONS)) {
      if (r !== f && factionDisposition(r, f) === DISP_ALLY) {
        // Explicit static RELATIONS allies are legal if authored; verify none leaked from ontology auto-ally.
        reservedAutoAllies.push(`${r}|${f}`);
      }
    }
  }
  check('A6 RESERVED_KIN factions are never auto-allied across factions by ontology',
    reservedAutoAllies.length === 0, reservedAutoAllies.join(', '));

  try {
    setRunStances('probe_first', { 'goblin|gnoll': 'ally' });
    setRunStances('probe_second', { 'goblin|gnoll': 'hostile' });
    check('A7 first-inserted RUN_STANCE_LAYERS namespace wins over later layers and base relations',
      factionStance('goblin', 'gnoll') === 'ally' && factionDisposition('goblin', 'gnoll') === DISP_ALLY);
  } finally {
    setRunStances('probe_first', {});
    setRunStances('probe_second', {});
  }
}

// --- B) Opportunism, Ecological Predation & Retaliation Grudges --------------
{
  const w = makeSimWorld('warrior', 0xB41D17);
  w.player.pos = vec(-9000, -9000); // keep player out of the NPC-vs-NPC stage

  const bandit = w.createMonster('bandit_cutthroat', 10, 'enemy');
  const gnoll = w.createMonster('gnoll_ravener', 10, 'enemy');
  const gnollMate = w.createMonster('gnoll_skinner', 10, 'enemy');
  bandit.pos = vec(400, 400);
  gnoll.pos = vec(460, 400);
  gnollMate.pos = vec(500, 420);
  gnoll.squadId = 77;
  gnollMate.squadId = 77;
  w.actors.push(bandit, gnoll, gnollMate);

  check('B1 bandit has OPPORTUNISTIC disposition toward gnoll and holds fire while gnoll is healthy',
    factionDisposition('bandit', 'gnoll') === DISP_OPPORTUNISTIC
    && !w.hostileTo(bandit, gnoll)
    && !w.hostileTo(gnoll, bandit));

  gnoll.life = gnoll.maxLife() * (OPPORTUNIST_CFG.bloodiedFrac - 0.05);
  check('B2 bandit turns hostile the instant a non-allied living target becomes bloodied (<60% HP)',
    w.hostileTo(bandit, gnoll) && !w.hostileTo(gnoll, bandit));

  gnoll.life = gnoll.maxLife();
  gnoll.lootSack = [{ id: 'gold_pouch' } as any];
  check('B3 bandit turns hostile against a loot-carrying NPC', w.hostileTo(bandit, gnoll));
  gnoll.lootSack = undefined;

  noteCrossFactionGrudge(gnoll, bandit, w.actors);
  check('B4 wounding strike stamps a squad-shared retaliation grudge so both gnolls fight back',
    w.hostileTo(gnoll, bandit) && w.hostileTo(gnollMate, bandit) && w.hostileTo(bandit, gnoll));

  // Tick past the grudge timer when out of combat and verify peaceful expiry.
  gnoll.aiGrudgeTimer = 0.05;
  gnollMate.aiGrudgeTimer = 0.05;
  bandit.pos = vec(2500, 2500);
  updateAI(gnoll, w, 0.1);
  updateAI(gnollMate, w, 0.1);
  check('B5 cross-faction grudge decays via relative timer so calm packs return to neutral',
    gnoll.aiGrudgeTimer === 0 && !w.hostileTo(gnoll, bandit) && !w.hostileTo(gnollMate, bandit));

  // Ecological food-chain predation: predator faction ('wild') vs herbivore faction ('beast')
  const wolf = w.createMonster('fen_hound', 8, 'enemy');
  const grazer = w.createMonster('migration_strider', 8, 'enemy');
  wolf.faction = 'wild';
  grazer.faction = 'beast';
  wolf.brain = { type: 'basic' }; // isolate faction predation from explicit target.prey
  wolf.drives.set('hunger', 0.1);
  // Midday open sky (light peak at ~0.35 of DAY_LENGTH = 'day')
  w.zone.sky = 'open';
  w.time = DAY_LENGTH * 0.35;
  check('B6 sated predator ignores herbivore faction at midday',
    factionDisposition('wild', 'beast') === DISP_PREDATORY
    && !areEnemyFactionsHostile(wolf, grazer, false)
    && !w.hostileTo(wolf, grazer));

  wolf.drives.set('hunger', PREDATION_CFG.hungerThreshold + 0.05);
  check('B7 hungry predator hunts herbivore faction', w.hostileTo(wolf, grazer));

  wolf.drives.set('hunger', 0.1);
  check('B8 crepuscular twilight triggers predator hunting even before hunger peaks',
    areEnemyFactionsHostile(wolf, grazer, true));
}

// --- C) Cross-Faction `.team` Bug Fixes on Live AI & World -------------------
{
  // C1: Mender pre-pass never heals hostile Undead, heals wounded Goblin & coalition ally
  const w = makeSimWorld('warrior', 0xC1A1);
  w.player.pos = vec(-9000, -9000);
  const shaman = w.createMonster('gnoll_matron', 12, 'enemy');
  shaman.faction = 'goblin';
  shaman.pos = vec(500, 500);
  const mend = shaman.skills.find(s => s?.def.targeting?.target === 'ally')
    ?? makeSkillInstance(SKILLS.greater_mending ?? SKILLS.mend, 1);
  shaman.skills = [mend];

  const skeleton = w.createMonster('skeleton_warrior', 12, 'enemy');
  skeleton.faction = 'undead';
  skeleton.pos = vec(530, 500);
  skeleton.sheet.setBase('lifeRegen', 0);
  skeleton.life = skeleton.maxLife() * 0.25;
  w.actors = [w.player, shaman, skeleton];

  const skelBefore = skeleton.life;
  shaman.aiTargetId = undefined;
  for (let i = 0; i < 60; i++) { updateAI(shaman, w, 1 / 60); w.update(1 / 60); }
  check('C1 mender pre-pass NEVER heals a wounded hostile Undead on team="enemy"',
    skeleton.life <= skelBefore + 1e-6 && shaman.aiLastSkill?.id !== mend.def.id);

  const allyGoblin = w.createMonster('goblin_brute', 12, 'enemy');
  allyGoblin.faction = 'goblin';
  allyGoblin.pos = vec(525, 510);
  allyGoblin.life = allyGoblin.maxLife() * 0.3;
  w.actors = [w.player, shaman, allyGoblin];
  shaman.cooldowns.clear();
  shaman.aiCooldown = 0;
  shaman.casting = null;
  const gobBefore = allyGoblin.life;
  for (let i = 0; i < 60; i++) { updateAI(shaman, w, 1 / 60); w.update(1 / 60); }
  check('C2 mender pre-pass heals a wounded same-faction comrade', allyGoblin.life > gobBefore);

  // C3: breakOutnumbered counts hostile Undead as foes (not friends!) and latches once
  const w2 = makeSimWorld('warrior', 0xC300);
  w2.player.pos = vec(-9000, -9000);
  const coward = w2.createMonster('goblin_skirmisher', 10, 'enemy');
  coward.faction = 'goblin';
  coward.pos = vec(600, 600);
  coward.brain = {
    type: 'basic',
    morale: { breakOutnumbered: { deficit: 2, radius: 260 }, rallyAfter: 0.4 },
  };
  const foes: Actor[] = [];
  for (let i = 0; i < 3; i++) {
    const sk = w2.createMonster('skeleton_warrior', 10, 'enemy');
    sk.faction = 'undead';
    sk.pos = vec(640 + i * 15, 600);
    foes.push(sk);
  }
  w2.actors = [w2.player, coward, ...foes];
  updateAI(coward, w2, 1 / 60);
  check('C3 breakOutnumbered counts hostile Undead as foes (not friends) and triggers rout',
    coward.aiMoraleUntil > w2.time && coward.aiMoraleBroke);

  // Advance past rallyAfter while still outnumbered: latch must prevent infinite re-routing!
  w2.time = coward.aiMoraleUntil + 0.1;
  updateAI(coward, w2, 1 / 60);
  check('C4 breakOutnumbered latches once per crossing instead of re-routing infinitely',
    coward.aiMoraleUntil <= w2.time);

  // C5: focusLeader adopts leader's cross-faction enemy target
  const w3 = makeSimWorld('warrior', 0xC500);
  w3.player.pos = vec(-9000, -9000);
  const leader = w3.createMonster('goblin_brute', 10, 'enemy');
  const grunt = w3.createMonster('goblin_skirmisher', 10, 'enemy');
  const undeadA = w3.createMonster('skeleton_warrior', 10, 'enemy');
  const undeadB = w3.createMonster('skeleton_warrior', 10, 'enemy');
  leader.faction = grunt.faction = 'goblin';
  undeadA.faction = undeadB.faction = 'undead';
  leader.squadId = grunt.squadId = 501;
  leader.squadLeader = true;
  grunt.brain = { type: 'basic', squad: { focusLeader: true } };
  leader.pos = vec(400, 400);
  grunt.pos = vec(420, 400);
  undeadA.pos = vec(470, 400); // nearer to grunt
  undeadB.pos = vec(540, 400); // leader's chosen mark
  leader.aiTargetId = undeadB.id;
  w3.actors = [w3.player, leader, grunt, undeadA, undeadB];
  updateAI(grunt, w3, 1 / 60);
  check('C5 squad.focusLeader focuses the leader\'s cross-faction enemy target',
    grunt.aiTargetId === undeadB.id);

  // C6: interpose shields an `'ally'`-stance coalition caster, never a hostile caster
  try {
    setRunStances('probe_coalition', { 'goblin|gnoll': 'ally' });
    const w4 = makeSimWorld('warrior', 0xC600);
    const guard = w4.createMonster('skeleton_warrior', 10, 'enemy');
    guard.faction = 'goblin';
    guard.skills = [];
    guard.brain = { type: 'protector', move: { style: 'interpose' } };
    guard.pos = vec(400, 460);
    guard.facing = -Math.PI / 2;
    guard.aggroed = true;
    const allyCaster = w4.createMonster('imp', 10, 'enemy');
    allyCaster.faction = 'gnoll';
    allyCaster.brain = { type: 'caster' };
    allyCaster.pos = vec(400, 520);
    w4.player.pos = vec(400, 300);
    w4.actors = [w4.player, guard, allyCaster];
    guard.aiTargetId = w4.player.id;
    guard.aiTargetRef = w4.player;
    for (let i = 0; i < 30; i++) { updateAI(guard, w4, 1 / 60); w4.update(1 / 60); }
    // Post between allyCaster (400, 520) and player (400, 300) is near y = 432
    check('C6 interpose bodyguard moves onto the line shielding an allied coalition caster',
      areActorsAllied(guard, allyCaster) && Math.abs(guard.pos.y - 432) < 28,
      `guard.y=${guard.pos.y.toFixed(1)}`);
  } finally {
    setRunStances('probe_coalition', {});
  }

  // C7: onSquadDeath panicOnAllyDeath ignores hostile faction deaths
  const w5 = makeSimWorld('warrior', 0xC700);
  w5.player.pos = vec(-9000, -9000);
  const skittishGob = w5.createMonster('goblin_skirmisher', 10, 'enemy');
  skittishGob.faction = 'goblin';
  skittishGob.pos = vec(400, 400);
  skittishGob.brain = { type: 'basic', morale: { panicOnAllyDeath: { chance: 1, radius: 240, duration: 2 } } };
  const deadSkel = w5.createMonster('skeleton_warrior', 10, 'enemy');
  deadSkel.faction = 'undead';
  deadSkel.pos = vec(430, 400);
  w5.actors = [w5.player, skittishGob, deadSkel];
  w5.kill(deadSkel);
  check('C7 panicOnAllyDeath ignores the death of a hostile Undead nearby',
    skittishGob.aiMoraleUntil <= w5.time);
  const deadKin = w5.createMonster('goblin_brute', 10, 'enemy');
  deadKin.faction = 'goblin';
  deadKin.pos = vec(430, 400);
  w5.actors.push(deadKin);
  w5.kill(deadKin);
  check('C8 panicOnAllyDeath fires when an actual allied comrade dies nearby',
    skittishGob.aiMoraleUntil > w5.time);
}

// --- D) Seamless Tell-Spec Parity & Off-Stream Motor RNG Isolation -----------
{
  let mismatches = 0;
  for (const id of Object.keys(MONSTERS)) {
    const def = MONSTERS[id];
    if (tellSpecsOf(def) !== bodyTellSpecs(def)) mismatches++;
    if (def.brainVariants) {
      for (let vi = 0; vi < def.brainVariants.length; vi++) {
        if (tellSpecsOf(def, vi) !== bodyTellSpecs(def, vi)) mismatches++;
      }
    }
  }
  check('D1 tellSpecsOf(def, variant) === bodyTellSpecs(def, variant) across all MONSTERS (seamless dormancy parity)',
    mismatches === 0, `${mismatches} mismatches`);

  const w = makeSimWorld('warrior', 0xD200);
  const a = w.createMonster('frost_elemental', 10, 'enemy');
  const b = w.createMonster('bandit_cutthroat', 10, 'enemy');
  a.pos = vec(w.player.pos.x + 140, w.player.pos.y);
  b.pos = vec(w.player.pos.x - 220, w.player.pos.y + 40);
  w.actors = [w.player, a, b];
  const { aiMotorRange, aiRoll } = await import('../src/engine/aiRng');
  const { noteRetreatDisplacement, stepHarmonicCadence, tickCadenceTimers } = await import('../src/engine/aiCadence');
  const { evalActorRoutine } = await import('../src/engine/aiRoutines');
  const realRandom = Math.random;
  let globalDraws = 0;
  Math.random = () => { globalDraws++; return realRandom(); };
  let seamlessMatch = false;
  try {
    for (let i = 0; i < 180; i++) {
      tickCadenceTimers(a, w, 1 / 60);
      stepHarmonicCadence(a, w, 1 / 60, i % 40 === 0);
      noteRetreatDisplacement(b, w, 0.1, 2.0, 1 / 60, b.brain);
      if (MONSTERS.fen_hound?.routine) evalActorRoutine(b, w, MONSTERS.fen_hound.routine);
      aiMotorRange(a, w, 0.5, 1.5);
      aiRoll(b, w);
      w.time += 1 / 60;
    }
    const c1 = { id: 77 } as { id: number; aiDie?: number };
    const c2 = { id: 77 } as { id: number; aiDie?: number };
    seamlessMatch = aiRoll(c1, { manifest: { seed: 0xD200 } }) === aiRoll(c2, { zone: { seed: 0xD200 } });
  } finally {
    Math.random = realRandom;
  }
  check('D2 aiRng + harmonic/cornered/routine cadence ticks consume zero global Math.random() draws & match seamless zone.seed',
    globalDraws === 0 && seamlessMatch, `globalDraws=${globalDraws}, seamlessMatch=${seamlessMatch}`);
}

console.log(failed ? `\n${failed} FAILURE(S)` : '\nALL PASS');
process.exit(failed ? 1 : 0);
