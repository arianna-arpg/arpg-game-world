// ---------------------------------------------------------------------------
// PROBE: ANTI-BACKOFF DISCIPLINE, WALL-PIN COUNTER-STANCE & OPEN-GROUND PREY ESCAPE
//
// Pins Phase 2 of the AI & Behavioral Overhaul on the real engine:
//   A. Open-ground melee catchability (zero level geometry required):
//      Faster kiters, hitAndRun skirmishers, and backstab assassins give honest
//      melee contact windows on flat open ground across 30/60/120 Hz.
//   B. Abolished hidden threat-throttling backoff:
//      - Approaching a non-token packmate in a `squad.tokens: 1` squad preempts
//        the distant holder and engages immediately — never backing away!
//      - Closing onto a mustering pack hunter breaks `prowl` immediately.
//      - Resting/unaffordable ranged skills (`intent.waiting`) never force backpedal.
//   C. Universal Wall-Pin Detection -> Cornered Counter-Stance (`DRAWN == TESTED`):
//      Armed combatants whose retreat/withdraw/rout hits a wall or corner enter
//      `aiCorneredTimer > 0` within ~0.25s, cancel retreat/rout, render the
//      `source: 'cornered'` crouch/glint with ZERO captions, fight back fiercely,
//      and end in a Burnout breather (`aiWindedUntil > w.time`).
//   D. 8-Ray Open-Ground Prey Flight & Exitless `fleeStep`:
//      - Skittish/juking prey driven toward a 90° arena corner steer laterally
//        onto open ground instead of wedging into the corner vertex.
//      - Exitless `flee` actors (`aiFleeGoal === undefined`) run open-ground
//        escape and resolve cleanly instead of freezing catatonic.
//
// Run: npx tsx balance/probe_antibackoff.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { dist, vec } from '../src/core/math';
import { updateAI } from '../src/engine/ai';
import { mod } from '../src/engine/stats';
import { tellDressOf } from '../src/engine/tells';
import type { Actor } from '../src/engine/actor';

bootSimEngine();
seedGlobalRandom(0xA171B4);

let failed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
}

// --- A) Open-Ground Melee Catchability (No Walls Required) -------------------
{
  for (const id of ['bandit_matchlock', 'goblin_skirmisher', 'bandit_cutthroat']) {
    for (const hz of [30, 60, 120]) {
      const w = makeSimWorld('warrior', 0x5100 + hz);
      // Center in the 1600x1200 open arena floor so walls play zero role in initial catch windows.
      const p = w.player;
      p.pos = vec(420, 600);
      p.invulnerable = true;
      const foe = w.createMonster(id, 10, 'enemy');
      foe.pos = vec(640, 600);
      foe.facing = Math.PI;
      foe.aggroed = true;
      foe.sheet.setSource('probe-tank', [mod('life', 'override', 1e6)]);
      foe.fillResources();
      w.actors = [p, foe];

      let meleeContactSec = 0;
      let foeAttacks = 0;
      let lastSkillAt = -1;
      const dt = 1 / hz;
      for (let i = 0; i < hz * 16; i++) {
        updateAI(foe, w, dt);
        if (foe.aiLastSkill && foe.aiLastSkill.at !== lastSkillAt) {
          foeAttacks++;
          lastSkillAt = foe.aiLastSkill.at;
        }
        const d = dist(p.pos, foe.pos);
        if (d <= 82) meleeContactSec += dt;
        if (d > 38) w.moveActor(p, foe.pos.x - p.pos.x, foe.pos.y - p.pos.y, dt);
        w.update(dt);
      }
      check(`A1 ${id} gives open-ground melee catch windows & fights at ${hz} Hz`,
        meleeContactSec >= 1.5 && foeAttacks >= 3,
        `contact=${meleeContactSec.toFixed(2)}s, attacks=${foeAttacks}`);
    }
  }
}

// --- B) Abolished Hidden Token / Muster / Cooldown Backoff -------------------
{
  // B1: squad.tokens=1 — approaching the "wrong" non-token packmate NEVER pushes it away!
  const w = makeSimWorld('warrior', 0xB100);
  const p = w.player;
  p.pos = vec(800, 600);
  p.invulnerable = true;

  const distantHolder = w.createMonster('goblin_brute', 10, 'enemy');
  const approachedMate = w.createMonster('goblin_brute', 10, 'enemy');
  distantHolder.squadId = approachedMate.squadId = 808;
  distantHolder.brain = { type: 'basic', squad: { tokens: 1 } };
  approachedMate.brain = { type: 'basic', squad: { tokens: 1 } };
  distantHolder.pos = vec(500, 600); // 300px West, claims the 1 sticky token first
  approachedMate.pos = vec(925, 600); // 125px East — player walks straight at THIS one
  distantHolder.facing = 0;
  approachedMate.facing = Math.PI;
  distantHolder.aggroed = approachedMate.aggroed = true;
  w.actors = [p, distantHolder, approachedMate];

  // Tick 1: distantHolder claims the sole token first
  updateAI(distantHolder, w, 1 / 60);
  const startGap = dist(p.pos, approachedMate.pos);
  let maxGap = startGap;
  let swings = 0, lastAt = -1;
  for (let i = 0; i < 120; i++) {
    updateAI(distantHolder, w, 1 / 60);
    updateAI(approachedMate, w, 1 / 60);
    if (approachedMate.aiLastSkill && approachedMate.aiLastSkill.at !== lastAt) {
      swings++;
      lastAt = approachedMate.aiLastSkill.at;
    }
    const g = dist(p.pos, approachedMate.pos);
    if (g > maxGap) maxGap = g;
    if (g > 36) w.moveActor(p, approachedMate.pos.x - p.pos.x, approachedMate.pos.y - p.pos.y, 1 / 60);
    w.update(1 / 60);
  }
  check('B1 approaching a non-token packmate NEVER forces it to back away into a waiting ring',
    maxGap <= startGap + 2 && swings >= 1,
    `startGap=${startGap.toFixed(1)}, maxGap=${maxGap.toFixed(1)}, swings=${swings}`);

  // B2: squad.muster — closing within 135px breaks prowl immediately
  const w2 = makeSimWorld('warrior', 0xB200);
  const wolfA = w2.createMonster('fen_hound', 10, 'enemy');
  const wolfB = w2.createMonster('fen_hound', 10, 'enemy');
  wolfA.squadId = wolfB.squadId = 909;
  wolfA.brain = wolfB.brain = {
    type: 'pack',
    squad: { muster: { count: 2, radius: 220, patience: 20 } },
  };
  wolfA.pos = vec(w2.player.pos.x + 110, w2.player.pos.y); // right in front of player!
  wolfB.pos = vec(w2.player.pos.x + 600, w2.player.pos.y); // far behind
  wolfA.facing = Math.PI;
  wolfA.aggroed = true;
  w2.player.invulnerable = true;
  w2.actors = [w2.player, wolfA, wolfB];
  let wolfAttacked = false;
  for (let i = 0; i < 90; i++) {
    updateAI(wolfA, w2, 1 / 60);
    w2.update(1 / 60);
    if (wolfA.aiLastSkill) wolfAttacked = true;
  }
  check('B2 closing within melee range of a mustering pack hunter breaks prowl immediately',
    wolfAttacked && dist(wolfA.pos, w2.player.pos) < 90);

  // B3: resting/unaffordable ranged skill (`intent.waiting`) never causes backpedal
  const w3 = makeSimWorld('warrior', 0xB300);
  const caster = w3.createMonster('imp', 10, 'enemy');
  // Leave only fireball on long cooldown so intent enters `waiting: true`
  caster.skills = caster.skills.filter(s => s?.def.id === 'fireball');
  caster.cooldowns.set('fireball', 12);
  caster.pos = vec(w3.player.pos.x + 90, w3.player.pos.y);
  caster.facing = Math.PI;
  caster.aggroed = true;
  w3.actors = [w3.player, caster];
  const xBefore = caster.pos.x;
  for (let i = 0; i < 45; i++) {
    updateAI(caster, w3, 1 / 60);
    w3.update(1 / 60);
  }
  check('B3 kiter whose ranged skill is on cooldown (intent.waiting) does not backpedal',
    caster.pos.x <= xBefore + 1, `xBefore=${xBefore.toFixed(1)}, xAfter=${caster.pos.x.toFixed(1)}`);
}

// --- C) Wall-Pin Detection -> Cornered Counter-Stance (`DRAWN == TESTED`) ----
{
  const w = makeSimWorld('warrior', 0xC100);
  const captions: string[] = [];
  const origText = w.text.bind(w);
  w.text = (...args) => { captions.push(args[1]); origText(...args); };

  const p = w.player;
  p.invulnerable = true;
  // Place morale-broken armed fighter right against the East arena boundary wall!
  const rightWallX = w.zone.size.w - 28;
  const corneredFoe = w.createMonster('bandit_cutthroat', 10, 'enemy');
  corneredFoe.brain = {
    type: 'skirmish',
    morale: { breakAtLife: 0.5, rallyAfter: 6 },
  };
  corneredFoe.pos = vec(rightWallX, 600);
  corneredFoe.facing = Math.PI;
  corneredFoe.aggroed = true;
  corneredFoe.life = corneredFoe.maxLife() * 0.35; // triggers breakAtLife rout into the wall!
  p.pos = vec(rightWallX - 52, 600);
  w.actors = [p, corneredFoe];

  let sawCornered = false;
  let sawCorneredLean = false;
  let swingsWhileCornered = 0;
  let sawBurnout = false;
  let lastCastAt = -1;

  for (let i = 0; i < 240; i++) {
    updateAI(corneredFoe, w, 1 / 60);
    w.update(1 / 60);
    if (corneredFoe.aiCorneredTimer > 0) {
      sawCornered = true;
      corneredFoe.tellNextAt = 0;
      w.update(0.01);
      if ((tellDressOf(corneredFoe)?.lean ?? 0) > 0.3) sawCorneredLean = true;
      if (corneredFoe.aiLastSkill && corneredFoe.aiLastSkill.at !== lastCastAt) {
        swingsWhileCornered++;
        lastCastAt = corneredFoe.aiLastSkill.at;
      }
    } else if (sawCornered && corneredFoe.aiWindedUntil > w.time) {
      sawBurnout = true;
    }
  }

  check('C1 wall-pinned routing/withdrawing combatant cancels rout and enters Cornered Counter-Stance',
    sawCornered && swingsWhileCornered >= 1, `swings=${swingsWhileCornered}`);
  check('C2 Cornered Counter-Stance wears forward crouch lean tell (`DRAWN == TESTED`) with zero captions',
    sawCorneredLean && captions.length === 0, `leanSeen=${sawCorneredLean}, captions=${captions.length}`);
  check('C3 Cornered Counter-Stance transitions into a post-flurry Burnout catch window',
    sawBurnout);
}

// --- D) 8-Ray Open-Ground Prey Escape & Exitless `fleeStep` ------------------
{
  // D1: Skittish prey pushed diagonally into the top-right 90° arena corner curves out!
  const w = makeSimWorld('warrior', 0xD100);
  const cornerX = w.zone.size.w - 36;
  const cornerY = 36;
  const prey = w.createMonster('wayfarer_pilgrim', 6, 'enemy');
  prey.aiAwakened = true; // rouse dormant tag so skittish flight runs
  prey.pos = vec(cornerX - 24, cornerY + 24);
  w.player.pos = vec(cornerX - 130, cornerY + 130); // diagonal push straight into corner!
  w.actors = [w.player, prey];

  const startCornerDist = Math.hypot(cornerX - prey.pos.x, prey.pos.y - cornerY);
  for (let i = 0; i < 90; i++) {
    updateAI(prey, w, 1 / 60);
    w.update(1 / 60);
  }
  const endCornerDist = Math.hypot(cornerX - prey.pos.x, prey.pos.y - cornerY);
  check('D1 skittish prey steers out of a 90° corner along open ground instead of wedging',
    endCornerDist > startCornerDist + 40,
    `cornerDist ${startCornerDist.toFixed(1)} -> ${endCornerDist.toFixed(1)}`);

  // D2: Exitless `fleeStep` (aiFleeGoal === undefined, as in MASS_ZONE / sealed arenas)
  const w2 = makeSimWorld('warrior', 0xD200);
  const runner: Actor = w2.createMonster('goblin_skirmisher', 6, 'enemy');
  runner.brain = { type: 'flee' };
  runner.aiFleeGoal = undefined;
  runner.pos = vec(w2.player.pos.x + 120, w2.player.pos.y);
  w2.actors = [w2.player, runner];
  const startPos = vec(runner.pos.x, runner.pos.y);
  for (let i = 0; i < 60; i++) {
    updateAI(runner, w2, 1 / 60);
    w2.update(1 / 60);
  }
  check('D2 exitless fleeStep moves onto open ground instead of freezing catatonic when aiFleeGoal is absent',
    dist(startPos, runner.pos) > 45, `moved=${dist(startPos, runner.pos).toFixed(1)}px`);
}

console.log(failed ? `\n${failed} FAILURE(S)` : '\nALL PASS');
process.exit(failed ? 1 : 0);
