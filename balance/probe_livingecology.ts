// ---------------------------------------------------------------------------
// ONE-OFF PROBE — CAUSAL LIVING-WORLD ECOLOGY & DORMANT RETIREMENT COMPLIANCE
//
// Verifies that AI is the bottom-up CAUSE of a living, breathing world:
//   A) Predator-Prey Food Chain: a hungry `plains_wolf` seeks & kills a
//      `meadow_hare`, `onKill` drops `hunger` below `0.35`, `aiPrey` clears,
//      and the sated wolf peacefully ignores a second hare nearby.
//   B) Battle Clamor Convergence: real combat blows (`resolveHit` ->
//      `combatClamorAt`) draw nearby unengaged mindless Undead shamblers
//      (`pathing: 'none'`) toward the clash without polluting watcher Din meters.
//   C) Bandit Opportunism & Pillage: when a third-party NPC battle bloodies a
//      fighter (`< 60%` HP), nearby non-dormant Bandits converge on the clamor
//      and engage the weakened NPC survivor via `OPPORTUNISTIC` diplomacy.
//   D) Seamless `MassDormancy` Retirement Invariants: unengaged routine &
//      territorial actors across both day and night carry zero statuses/buffs/
//      charges/cooldowns, keep `aiPhase` in `'' | 'idle' | 'wander'`, stamp
//      zero future `/(At|Until)$/` timers outside the dormancy whitelist, and
//      preserve canonical `tellSpecsOf` parity.
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { MONSTERS } from '../src/data/monsters';
import { updateAI } from '../src/engine/ai';
import { tellSpecsOf } from '../src/engine/tells';
import { DAY_LENGTH } from '../src/world/daynight';
import { dist, vec } from '../src/core/math';
import type { Actor } from '../src/engine/actor';

let failed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};

bootSimEngine();
seedGlobalRandom(0xec01);

const DT = 1 / 60;
type SimWorld = ReturnType<typeof makeSimWorld>;

function makeRig(seed = 0xec10): SimWorld {
  const w = makeSimWorld('warrior', seed);
  w.player.pos = vec(80, 80);
  w.player.sheet.setBase('detectability', 0);
  w.player.invulnerable = true;
  return w;
}

function spawn(w: SimWorld, id: string, x: number, y: number, lvl = 6, team: 'enemy' | 'player' = 'enemy'): Actor {
  const a = w.createMonster(id, lvl, team);
  a.pos = vec(x, y);
  a.aiAnchor = vec(x, y);
  w.actors.push(a);
  return a;
}

function tick(w: SimWorld, sec: number): void {
  for (let t = 0; t < sec; t += DT) {
    for (const a of w.actors) updateAI(a, w, DT);
    w.update(DT);
  }
}

// --- A) Bottom-Up Predator-Prey Food Chain -----------------------------------
{
  const w = makeRig(0xec11);
  const wolf = spawn(w, 'plains_wolf', 650, 600, 6);
  const hare1 = spawn(w, 'meadow_hare', 715, 600, 1);
  hare1.sheet.setBase('moveSpeed', 18); // slow prey so the catch completes deterministically in <3.5s
  tick(w, 0.2); // seed initial drive map
  wolf.drives.set('hunger', 0.92);
  wolf.facing = 0; // face eastward toward hare1 so the hungry predator sights its quarry
  tick(w, 4.0);
  const hungerAfterMeal = wolf.drives.get('hunger') ?? 1;
  check('A1 hungry wolf hunts & slays critter prey, dropping hunger below satiation threshold',
    hare1.dead && hungerAfterMeal < 0.35 && !(wolf.aiPrey?.includes('critter') ?? false),
    `hareDead=${hare1.dead} hunger=${hungerAfterMeal.toFixed(2)} prey=${JSON.stringify(wolf.aiPrey)}`);

  // Spawn a second hare right beside the sated wolf: it must NOT hunt it!
  const hare2 = spawn(w, 'meadow_hare', wolf.pos.x + 55, wolf.pos.y, 1);
  hare2.sheet.setBase('moveSpeed', 0);
  tick(w, 2.0);
  check('A2 sated wolf peacefully ignores a second hare standing nearby',
    !hare2.dead && wolf.aiTargetId !== hare2.id);
}

// --- B) Combat Clamor Draws Mindless Undead Shamblers ------------------------
{
  const w = makeRig(0xec12);
  // Two non-undead fighters clash at (600, 600); a mindless zombie stands 210px away facing away (+X)!
  const goblin = spawn(w, 'goblin_brute', 600, 600, 6);
  const dummy = spawn(w, 'goblin_brute', 632, 600, 6, 'player');
  dummy.skills = [];
  const zombie = spawn(w, 'zombie', 775, 600, 6);
  zombie.facing = 0; // looking away (+X) so (600, 600) is outside its sight cone & ~65px rear hearing!
  // Also place a watcher outside rear hearing to confirm plain blows don't pollute watcher meters without Din:
  const watcher = spawn(w, 'barrow_watchman', 940, 600, 6);
  watcher.facing = 0;
  watcher.aiPostFacing = 0;

  const startDist = dist(zombie.pos, goblin.pos);
  tick(w, 3.0);
  const endDist = dist(zombie.pos, goblin.pos);
  check('B1 combat clamor draws nearby unengaged Undead shamblers toward the battle',
    endDist < startDist - 35,
    `zombieDist ${startDist.toFixed(0)} -> ${endDist.toFixed(0)}`);
  check('B2 plain combat clamor without Din support leaves distant watcher meter unpolluted',
    watcher.watchS === 0, `watcher.watchS=${watcher.watchS}`);
}

// --- C) Bandit Opportunistic Vulture Convergence on Bloodied NPCs ------------
{
  const w = makeRig(0xec13);
  // A goblin brute fights a gnoll butcher (Wait: goblin & gnoll are allied! Use sylvan_warden vs goblin_brute!)
  const sylvan = spawn(w, 'sylvan_warden', 600, 600, 7);
  const goblin = spawn(w, 'goblin_brute', 636, 600, 5);
  // Bandit cutthroat lurks 195px away facing away (+X) — outside rear hearing, inside 220px battle clamor:
  const bandit = spawn(w, 'bandit_cutthroat', 795, 600, 7);
  bandit.facing = 0;

  check('C1 bandit is NOT hostile to healthy (>60% HP) goblin or sylvan before the fight bloodies them',
    !w.hostileTo(bandit, goblin) && !w.hostileTo(bandit, sylvan));

  // Wound goblin to 45% HP and let sylvan strike it -> clamor pulls bandit in, and OPPORTUNISTIC locks the bloodied survivor!
  goblin.life = goblin.maxLife() * 0.45;
  const strike = sylvan.skills.find(s => s?.def.id === 'cleave') ?? sylvan.skills.find(s => s !== null);
  if (strike) w.useSkill(sylvan, strike, goblin.pos);
  tick(w, 2.8);
  check('C2 bandit converges on bloodied NPC skirmish and engages the weakened target',
    w.hostileTo(bandit, goblin)
    && (bandit.aiTargetId === goblin.id || dist(bandit.pos, goblin.pos) < 165),
    `target=${bandit.aiTargetId} dist=${dist(bandit.pos, goblin.pos).toFixed(0)}`);
}

// --- D) Seamless MassDormancy Structural Compliance Audit --------------------
{
  const WHITELIST_TIMERS = new Set(['tellNextAt', 'aiRescanAt', 'aiTempoUntil']);
  const ALLOWED_PHASES = new Set(['', 'idle', 'wander']);
  const SAMPLE_DEFS = [
    'meadow_hare', 'roe_deer', 'wool_sheep', 'plains_wolf', 'lynx',
    'snow_owl', 'horned_viper', 'bandit_cutthroat', 'goblin_skirmisher',
    'gnoll_prowler', 'feral_aurochs', 'bell_ram', 'sounder_boar',
  ] as const;

  const violations: string[] = [];
  for (const phaseTime of [DAY_LENGTH * 0.20, DAY_LENGTH * 0.44, DAY_LENGTH * 0.70]) {
    const w = makeRig(0xec14);
    for (let i = 0; i < SAMPLE_DEFS.length; i++) {
      w.actors.length = 1; // keep only parked undetectable player so cross-faction monsters don't brawl during idle audit
      w.time = phaseTime;
      const a = spawn(w, SAMPLE_DEFS[i], 700, 600, 6);
      if (a.drives) a.drives.set('hunger', 0.2);
      tick(w, 0.5);
      if (a.statuses.length > 0) violations.push(`${a.defId}@${phaseTime}: statuses=${a.statuses.length}`);
      if (a.buffs.size > 0) violations.push(`${a.defId}@${phaseTime}: buffs=${a.buffs.size}`);
      if (a.charges.size > 0) violations.push(`${a.defId}@${phaseTime}: charges=${a.charges.size}`);
      if (a.cooldowns.size > 0) violations.push(`${a.defId}@${phaseTime}: cooldowns=${a.cooldowns.size}`);
      if (!ALLOWED_PHASES.has(a.aiPhase)) violations.push(`${a.defId}@${phaseTime}: aiPhase='${a.aiPhase}'`);
      if (a.hauntSeat !== undefined) violations.push(`${a.defId}@${phaseTime}: hauntSeat linked`);
      for (const [k, v] of Object.entries(a)) {
        if (typeof v === 'number' && /(At|Until)$/.test(k) && !WHITELIST_TIMERS.has(k) && v > w.time) {
          violations.push(`${a.defId}@${phaseTime}: future timer ${k}=${v.toFixed(2)} > ${w.time.toFixed(2)}`);
        }
      }
      const def = MONSTERS[a.defId!];
      const expectedSpecs = tellSpecsOf(def, a.brainVariant) ?? [];
      if (JSON.stringify(a.tellSpecs ?? []) !== JSON.stringify(expectedSpecs)) {
        violations.push(`${a.defId}@${phaseTime}: tellSpecs mismatch vs tellSpecsOf`);
      }
    }
  }
  check('D1 unengaged routine & territorial actors satisfy every seamless MassDormancy retirement law',
    violations.length === 0, violations.slice(0, 3).join(' | '));

  // Verify post-combat aiPhase cleanup (e.g. lynx `lurk_rush` clears back to '' once quarry dies)
  const wClean = makeRig(0xec15);
  const lynx = spawn(wClean, 'lynx', 650, 600, 6);
  const hare = spawn(wClean, 'meadow_hare', 705, 600, 1);
  hare.sheet.setBase('moveSpeed', 0);
  tick(wClean, 0.15);
  lynx.drives.set('hunger', 0.9);
  tick(wClean, 2.2);
  check('D2 post-hunt predator clears transient combat aiPhase back to dormancy-safe idle',
    hare.dead && ALLOWED_PHASES.has(lynx.aiPhase),
    `hareDead=${hare.dead} aiPhase='${lynx.aiPhase}'`);
}

console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
