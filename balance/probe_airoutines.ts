// ---------------------------------------------------------------------------
// ONE-OFF PROBE — CIRCADIAN ROUTINES, SKY CONDITIONS & TERRITORIAL WARNINGS
//
// Verifies:
//   A) Sky/Environment Condition DSL (`dayPhase`, `radiance`, `weather`, `sheltered`)
//      evaluated through `evalCondition` & live `updateAI` rules.
//   B) `diurnal_grazer` (`roe_deer`, `meadow_hare`): awake by day, curls up and
//      sleeps at deep night (`aiAsleep === true`, `DRAWN == TESTED` `asleep`
//      tell dress tint/scale/lean, tightened skittish earshot, instant wake on
//      wound or close sprint, and indoor `sheltered` cave exemption).
//   C) `crepuscular_hunter` (`plains_wolf`): dusk surge (`detectMul: 1.25`,
//      `paceMul: 1.14`), deep-night slumber when sated (`hunger < 0.45`), and
//      causal hunger override (`hunger >= 0.45` keeps prowling through the night).
//   D) `nocturnal_stalker` (`snow_owl`) noon slumber vs night keenness, and
//      `ectotherm_basker` (`horned_viper`) high-sun basking speed vs cold torpor.
//   E) `camp_shift` (`bandit_cutthroat`): rotating night watch where leaders and
//      posted sentries stay awake while ~1/3 of off-duty camp hands sleep, waking
//      instantly on alarm shout or `noiseAt`.
//   F) Territorial Warning Rung (`watch.posture: 'territorial'` on `feral_aurochs`
//      / `bell_ram`): plants feet and flares `TERRITORIAL_TELLS` (`source:
//      'territorial'`, lowered-horn lean + amber glow) without chasing across the
//      pasture at `search`; peaceful backoff decays cleanly; lingering locks and
//      charges; uncommanded player minions hold fire until provoked.
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { MONSTERS } from '../src/data/monsters';
import { updateAI } from '../src/engine/ai';
import { evalCondition, type AICtx } from '../src/engine/brain';
import { evalActorRoutine } from '../src/engine/aiRoutines';
import { tellDressOf, tellSpecsOf } from '../src/engine/tells';
import { validateWatch, WATCH_CFG, watchValueOf } from '../src/engine/watch';
import { minionPreyInReach } from '../src/engine/minionTargets';
import { DAY_LENGTH, dayCycle } from '../src/world/daynight';
import { vec } from '../src/core/math';
import type { Actor } from '../src/engine/actor';

let failed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};

bootSimEngine();
seedGlobalRandom(0x41a0);

const DT = 1 / 60;
type SimWorld = ReturnType<typeof makeSimWorld>;

function makeRig(seed = 0x51a0): SimWorld {
  const w = makeSimWorld('warrior', seed);
  w.player.pos = vec(80, 80);
  w.player.sheet.setBase('detectability', 0);
  w.player.invulnerable = true;
  return w;
}

function spawn(w: SimWorld, id: string, x: number, y: number, lvl = 6, team: 'enemy' | 'player' = 'enemy', owner?: Actor): Actor {
  const a = w.createMonster(id, lvl, team, owner);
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

// --- A) Sky & Environment AICondition DSL ------------------------------------
{
  const w = makeRig(0x5101);
  const a = spawn(w, 'plains_wolf', 600, 600);
  let fakePhase: 'dawn' | 'day' | 'dusk' | 'night' = 'dusk';
  let fakeRad = 0.32;
  let fakeWeather: string | null = 'rain';
  let fakeSheltered = false;
  const ctx: AICtx = {
    time: 0,
    actors: [a],
    lineOfSight: () => true,
    factionDrive: () => 0,
    dayPhase: () => fakePhase,
    radiance: () => fakeRad,
    weather: () => fakeWeather,
    sheltered: () => fakeSheltered,
  };
  check('A1 AICondition.dayPhase matches single phase and phase arrays',
    evalCondition({ dayPhase: 'dusk' }, a, null, ctx)
    && evalCondition({ dayPhase: ['dawn', 'dusk'] }, a, null, ctx)
    && !evalCondition({ dayPhase: 'day' }, a, null, ctx));
  check('A2 AICondition.radiance matches above/below light bands',
    evalCondition({ radiance: { above: 0.25, below: 0.5 } }, a, null, ctx)
    && !evalCondition({ radiance: { above: 0.7 } }, a, null, ctx));
  check('A3 AICondition.weather matches active front and clear fallback',
    evalCondition({ weather: 'rain' }, a, null, ctx)
    && evalCondition({ weather: ['rain', 'storm'] }, a, null, ctx)
    && !evalCondition({ weather: 'snow' }, a, null, ctx));
  fakeWeather = null;
  fakeSheltered = true;
  check('A4 AICondition.sheltered & null-weather clear fallback hold',
    evalCondition({ weather: 'clear', sheltered: true }, a, null, ctx)
    && !evalCondition({ sheltered: false }, a, null, ctx));
}

// --- B) Diurnal Grazer: Day Wake vs Night Sleep (DRAWN == TESTED) + Shelter ---
{
  const w = makeRig(0x5102);
  const deer = spawn(w, 'roe_deer', 700, 600);
  // High noon: t = 0.20 * DAY_LENGTH = 48s
  w.time = DAY_LENGTH * 0.20;
  tick(w, 0.35);
  const noonDress = tellDressOf(deer);
  check('B1 diurnal_grazer is awake and upright at midday',
    !deer.aiAsleep && (noonDress?.lean ?? 0) === 0 && !noonDress?.tint);

  // Deep midnight: t = 0.70 * DAY_LENGTH = 168s
  w.time = DAY_LENGTH * 0.70;
  tick(w, 0.35);
  const nightDress = tellDressOf(deer);
  check('B2 diurnal_grazer sleeps at deep night with DRAWN == TESTED slumber dress',
    deer.aiAsleep
    && (nightDress?.scale ?? 1) < 0.96
    && (nightDress?.lean ?? 0) < -0.3
    && !!nightDress?.tint,
    `asleep=${deer.aiAsleep} scale=${nightDress?.scale?.toFixed(2)} lean=${nightDress?.lean?.toFixed(2)}`);

  // Sleeping skittish bubble is tightened ( roe_deer skittish radius 220 -> ~114 at night ):
  // an intruder at 165px does NOT spook the sleeping deer, whereas sprinting inside 90px wakes & bolts it!
  const walker = spawn(w, 'bandit_cutthroat', 700 + 165, 600, 6, 'player');
  walker.skills = [];
  tick(w, 0.25);
  const sleptThroughFarFootstep = deer.aiAsleep && deer.aiMoraleUntil <= w.time;
  walker.pos = vec(deer.pos.x + 75, deer.pos.y);
  tick(w, 0.25);
  const wokeAndBoltedNear = !deer.aiAsleep && deer.aiMoraleUntil > w.time;
  check('B3 sleeping grazer ignores distant passerby (tightened earshot) and wakes+bolts on close intrusion',
    sleptThroughFarFootstep && wokeAndBoltedNear,
    `quietAt165=${sleptThroughFarFootstep} boltedAt75=${wokeAndBoltedNear}`);

  // Indoor / cave shelter exemption: sky='sheltered' keeps grazers awake regardless of midnight clock.
  const wCave = makeRig(0x5103);
  wCave.time = DAY_LENGTH * 0.70;
  (wCave.zone as { sky?: 'open' | 'sheltered' }).sky = 'sheltered';
  const caveHare = spawn(wCave, 'meadow_hare', 700, 600);
  tick(wCave, 0.3);
  check('B4 sheltered indoor/cave sky exempts wildlife from outdoor circadian sleep',
    !caveHare.aiAsleep);
}

// --- C) Crepuscular Hunter: Dusk Surge & Hunger-Gated Night Slumber ----------
{
  const w = makeRig(0x5104);
  const wolf = spawn(w, 'plains_wolf', 700, 600);
  // Dusk: t = 0.44 * DAY_LENGTH (well inside [0.40, 0.50) even with +12s max jitter: 0.44 + 0.05 = 0.49)
  w.time = DAY_LENGTH * 0.44;
  const duskState = evalActorRoutine(wolf, w, 'crepuscular_hunter');
  check('C1 crepuscular_hunter surges in pace and detection at dusk',
    dayCycle(w.time).phase === 'dusk'
    && !duskState.asleep && duskState.detectMul >= 1.24 && duskState.paceMul >= 1.12,
    `detectMul=${duskState.detectMul} paceMul=${duskState.paceMul}`);

  // Deep night when sated (hunger = 0.15 < 0.45): curls up and sleeps!
  w.time = DAY_LENGTH * 0.70;
  wolf.drives.set('hunger', 0.15);
  tick(w, 0.3);
  const sleptWhenSated = wolf.aiAsleep;

  // Deep night when hungry (hunger = 0.80 >= 0.45): hunger overrides sleep!
  wolf.drives.set('hunger', 0.80);
  tick(w, 0.3);
  const prowlsWhenHungry = !wolf.aiAsleep;
  check('C2 sated wolf sleeps in deep night while hungry wolf stays awake on the prowl',
    sleptWhenSated && prowlsWhenHungry,
    `satedAsleep=${sleptWhenSated} hungryAwake=${prowlsWhenHungry}`);
}

// --- D) Nocturnal Stalker & Ectotherm Basker ---------------------------------
{
  const w = makeRig(0x5105);
  const owl = spawn(w, 'snow_owl', 650, 600);
  const viper = spawn(w, 'horned_viper', 850, 600);
  viper.ambushArmed = false;

  // High noon (t = 0.20 -> radiance = 1.0): owl sleeps, viper basks at peak speed!
  w.time = DAY_LENGTH * 0.20;
  owl.drives.set('hunger', 0.3);
  const owlNoon = { ...evalActorRoutine(owl, w, 'nocturnal_stalker') };
  const viperNoon = { ...evalActorRoutine(viper, w, 'ectotherm_basker') };
  check('D1 high noon: nocturnal_stalker sleeps while ectotherm_basker basks at peak speed',
    owlNoon.asleep && viperNoon.paceMul >= 1.15 && !viperNoon.asleep,
    `owlAsleep=${owlNoon.asleep} viperPace=${viperNoon.paceMul}`);

  // Deep midnight (t = 0.70 -> radiance ~ 0.0): owl hunts keenly, viper grows torpid/asleep!
  w.time = DAY_LENGTH * 0.70;
  const owlNight = { ...evalActorRoutine(owl, w, 'nocturnal_stalker') };
  const viperNight = { ...evalActorRoutine(viper, w, 'ectotherm_basker') };
  check('D2 midnight: nocturnal_stalker prowls keenly while ectotherm_basker goes cold-torpid',
    !owlNight.asleep && owlNight.detectMul >= 1.2 && viperNight.asleep,
    `owlDetect=${owlNight.detectMul} viperAsleep=${viperNight.asleep}`);
}

// --- E) Camp Shift: Rotating Night Watch & Instant Clamor Wake ---------------
{
  const w = makeRig(0x5106);
  w.time = DAY_LENGTH * 0.70; // midnight
  const leader = spawn(w, 'bandit_cutthroat', 700, 600);
  leader.squadId = 77;
  leader.squadLeader = true;
  const hands: Actor[] = [];
  for (let i = 0; i < 6; i++) {
    const h = spawn(w, 'bandit_cutthroat', 730 + i * 24, 600);
    h.squadId = 77;
    hands.push(h);
  }
  tick(w, 0.3);
  const sleepingHands = hands.filter(h => h.aiAsleep);
  const awakeHands = hands.filter(h => !h.aiAsleep);
  check('E1 camp_shift keeps leader + watch hands awake at night while rotating ~1/3 of hands to sleep',
    !leader.aiAsleep && sleepingHands.length >= 1 && awakeHands.length >= 2,
    `leaderAsleep=${leader.aiAsleep} asleep=${sleepingHands.length}/${hands.length}`);

  // Ring a loud bang nearby: every sleeping camp hand wakes immediately!
  w.noiseAt(vec(740, 560), 260, w.player);
  tick(w, 0.15);
  check('E2 noiseAt clamor wakes every sleeping camp hand onto immediate alert',
    hands.every(h => !h.aiAsleep && h.alertUntil > w.time));
}

// --- F) Territorial Warning Rung & Minion Hold-Fire --------------------------
{
  const faults = validateWatch(MONSTERS);
  check('F1 validateWatch passes across all newly authored territorial watchers',
    faults.length === 0, faults.slice(0, 3).join(' | '));

  const w = makeRig(0x5107);
  const ram = spawn(w, 'bell_ram', 700, 600);
  ram.facing = 0;
  // Park an uncommanded player minion right next to the peaceful ram + keeper:
  w.player.pos = vec(560, 600);
  const pet = spawn(w, 'skeleton_warrior', 665, 600, 6, 'player', w.player);
  check('F2 uncommanded player minion holds fire against unprovoked territorial wildlife',
    !minionPreyInReach(pet, ram));

  // Now reveal a visible intruder inside the ram's sight cone (140px ahead) for ~1.1s (mid-ladder: warning!)
  w.actors.splice(w.actors.indexOf(pet), 1);
  w.player.pos = vec(830, 600);
  w.player.sheet.setBase('detectability', 1);
  const startX = ram.pos.x;
  tick(w, 1.05);
  const midVal = watchValueOf(ram, ram.watch!, w.time);
  const warnDress = tellDressOf(ram);
  check('F3 territorial beast plants its feet (no chase walk) and flares lowered-horn warning dress',
    ram.aiTerritorialWarn
    && midVal >= WATCH_CFG.rungs.stir && midVal < 1
    && !ram.aggroed && ram.aiTargetId === undefined
    && ram.alertFrom === null
    && Math.abs(ram.pos.x - startX) < 12
    && (warnDress?.lean ?? 0) >= 0.7 && !!warnDress?.glow,
    `warn=${ram.aiTerritorialWarn} v=${midVal.toFixed(2)} moved=${Math.abs(ram.pos.x - startX).toFixed(1)} lean=${warnDress?.lean?.toFixed(2)}`);

  // Respect the warning: player backs off out of sight -> suspicion decays peacefully!
  w.player.pos = vec(80, 80);
  w.player.sheet.setBase('detectability', 0);
  tick(w, 6.2);
  check('F4 backing off lets territorial warning decay peacefully without combat',
    !ram.aiTerritorialWarn && !ram.aggroed && watchValueOf(ram, ram.watch!, w.time) === 0);

  // Ignore the warning: player lingers close in front -> meter fills to 1.0, ram locks & charges, and minion defense unlocks!
  w.player.pos = vec(ram.pos.x + Math.cos(ram.facing) * 110, ram.pos.y + Math.sin(ram.facing) * 110);
  w.player.sheet.setBase('detectability', 1);
  tick(w, 2.6);
  check('F5 ignoring territorial warning triggers full lock + charge and opens minion engagement',
    ram.aggroed && ram.aiTargetId === w.player.id && !ram.aiTerritorialWarn
    && minionPreyInReach(pet, ram),
    `aggro=${ram.aggroed} target=${ram.aiTargetId} movedTo=${ram.pos.x.toFixed(0)}`);

  // Verify tellSpecsOf identity stability on routine + territorial defs
  check('F6 tellSpecsOf is memoized by reference on combined routine + territorial defs',
    tellSpecsOf(MONSTERS.bell_ram) === tellSpecsOf(MONSTERS.bell_ram)
    && (tellSpecsOf(MONSTERS.bell_ram)?.some(t => t.source === 'asleep') ?? false)
    && (tellSpecsOf(MONSTERS.bell_ram)?.some(t => t.source === 'territorial') ?? false));
}

console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
