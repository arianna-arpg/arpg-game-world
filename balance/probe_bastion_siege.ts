// ---------------------------------------------------------------------------
// PROBE: SYSTEMIC BASTION SOFT WARDS, SIEGE OVERRUN, REFUGEE CARAVAN & HOMESTEADS
//
// Pins Phase 5 (Systemic `BastionSite` Soft Sanctuary Wards & Player-Base Foundation):
//   A. Lastlight `BastionSite` soft Sanctuary Ward on Seamless:
//      - Boots `'warded'` (`wardIntegrity === 100`), `isSanctuaryAt === true`
//      - Minor stray brush drains regenerate cleanly back to `100%`
//   B. Stage-4 Siege Host & Pylon Sabotage (`warded -> strained -> besieged -> overrun`):
//      - Pylon destruction (`onBastionPylonDestroyed`) & Siege Host bombardment
//        step Lastlight through `'strained'` and `'besieged'` to `'overrun'` (`0%`)
//      - When `'overrun'`, `world.seamless.isSanctuaryAt` drops to `false`!
//   C. Transform, Never Soft-Lock Law:
//      - Overrun evacuates townsfolk to a **Refugee Caravan** in a valid neighbor
//        region (`refugeeCaravanActive === true`, cartography markers & zoneInfo rows)
//      - Clearing occupiers and standing beside Lastlight's Hearth-Stone for 2.5s
//        rekindles the hearth, restores `isSanctuaryAt === true`, and returns townsfolk!
//   D. Future Player Base-Building (`registerPlayerHomestead`) & save/load round-trip:
//      - Player-owned Homestead mounts on the exact same `BastionSite` ward,
//        Sanctuary radius, siege pressure, and `WorldStateSave` persistence runtime!
//
// Run: npx tsx balance/probe_bastion_siege.ts
// ---------------------------------------------------------------------------

import { bootSimEngine } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { vec } from '../src/core/math';
import { CLASSES } from '../src/data/classes';
import { START_ZONE } from '../src/data/zones';
import { World } from '../src/engine/world';
import { makeAccount } from '../src/meta/account';
import { buildManifest } from '../src/packages/manifest';
import { collectMarkers } from '../src/world/mapMarkers';
import { zoneInfoFor } from '../src/world/zoneInfo';

bootSimEngine();
seedGlobalRandom(0xBA5710);

let failed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
}

function makeSeamlessWorld(seed: number): World {
  const account = makeAccount();
  for (const c of CLASSES) account.unlockedClasses.add(c.id);
  const manifest = Object.freeze(buildManifest(account, seed));
  const w = new World(account, manifest, { seamless: true });
  const warrior = CLASSES.find(c => c.id === 'warrior') ?? CLASSES[0];
  w.createPlayer(warrior, { startingCompanions: false, startingFlasks: false });
  return w;
}

{
  const w = makeSeamlessWorld(5202);
  w.update(1 / 60);

  // --- A) Active Lastlight Soft Sanctuary Ward & Natural Regen ---------------
  const lastlight = w.bastions.forRegion(START_ZONE)!;
  check('A1 Lastlight boots as an active Freehold BastionSite at 100% wardIntegrity',
    !!lastlight && lastlight.state === 'warded' && lastlight.wardIntegrity === 100);
  check('A2 Seamless isSanctuaryAt protects Lastlight while its Bastion ward stands',
    w.seamless!.isSanctuaryAt(lastlight.hearthPos.x, lastlight.hearthPos.y) === true);

  // Minor stray skirmish drain -> regenerates smoothly after grace period!
  w.bastions.applySiegePressure(START_ZONE, 10, 'goblin', w);
  const afterBrush = lastlight.wardIntegrity;
  w.time += 6.0;
  w.bastions.update(w, 10.0);
  check('A3 minor ward strain regenerates back to 100% once siege pressure subsides',
    afterBrush < 100 && lastlight.wardIntegrity === 100 && lastlight.state === 'warded',
    `${afterBrush.toFixed(1)} -> ${lastlight.wardIntegrity.toFixed(1)}`);

  // --- B) Pylon Sabotage & Stage-4 Siege Host Overrun ------------------------
  w.onBastionPylonDestroyed(START_ZONE, lastlight.hearthPos);
  w.bastions.applySiegePressure(START_ZONE, 20, 'gnoll', w);
  const sawStrained = lastlight.state === 'strained' || lastlight.state === 'besieged';

  w.onBastionPylonDestroyed(START_ZONE, lastlight.hearthPos);
  w.bastions.applySiegePressure(START_ZONE, 35, 'gnoll', w);
  const sawBesieged = lastlight.state === 'besieged' || lastlight.state === 'overrun';

  w.bastions.applySiegePressure(START_ZONE, 80, 'gnoll', w);
  check('B1 concentrated Siege Host & pylon sabotage drive Bastion through strained/besieged to overrun',
    sawStrained && sawBesieged && lastlight.state === 'overrun' && lastlight.wardIntegrity === 0);
  check('B2 overrun Bastion drops its Seamless Sanctuary ward so occupiers can contest the town',
    w.seamless!.isSanctuaryAt(lastlight.hearthPos.x, lastlight.hearthPos.y) === false);

  // --- C) Refugee Caravan Evacuation & Hearth-Stone Liberation ---------------
  const caravanReg = lastlight.refugeeCaravanRegionId;
  w.visited.add(START_ZONE);
  if (caravanReg) w.visited.add(caravanReg);
  const markers = collectMarkers(w);
  const hasOverrunMarker = markers.some(m => m.id === `bastion_siege:${lastlight.id}`);
  const hasCaravanMarker = markers.some(m => m.id === `refugee_caravan:${lastlight.id}` && m.zoneId === caravanReg);
  const infoRows = zoneInfoFor(w, START_ZONE);
  check(
    'C1 Transform-Never-Soft-Lock: townsfolk evacuate to a charted Refugee Caravan with live map & Zone Info readouts',
    lastlight.refugeeCaravanActive && !!caravanReg && !!w.zoneMap[caravanReg] && hasOverrunMarker && hasCaravanMarker && infoRows.length > 0,
    `caravanRegion=${String(caravanReg)}`,
  );

  // Stand hero on ground story (tier 0) beside Lastlight's uncontested Hearth-Stone for 2.7s -> liberates Bastion!
  w.player.tier = 0;
  w.player.pos = vec(lastlight.hearthPos.x + 24, lastlight.hearthPos.y);
  for (let i = 0; i < 90; i++) {
    w.update(1 / 30);
  }
  check(
    'C2 dwelling beside the uncontested Hearth-Stone liberates Lastlight, restores Sanctuary ward, and brings Refugee Caravan home',
    lastlight.state !== 'overrun'
      && lastlight.wardIntegrity >= 50
      && !lastlight.refugeeCaravanActive
      && w.seamless!.isSanctuaryAt(lastlight.hearthPos.x, lastlight.hearthPos.y) === true,
    `state=${lastlight.state}, integrity=${lastlight.wardIntegrity.toFixed(1)}, prog=${lastlight.hearthRekindleProgress.toFixed(2)}, hero=(${Math.round(w.player.pos.x)},${Math.round(w.player.pos.y)},t=${w.player.tier ?? 0}), hearth=(${Math.round(lastlight.hearthPos.x)},${Math.round(lastlight.hearthPos.y)}), scene=${!!w.scene}, zone=${w.zone.id}`,
  );

  // --- D) Future Player Homestead Foundation & Save/Load Round-Trip ----------
  const frontierId = Object.keys(w.zoneMap).find(id => id !== START_ZONE && !w.zoneMap[id].special) ?? 'crossroads';
  const homeWorldPos = w.seamless!.toWorld(frontierId, vec(600, 500));
  const homestead = w.bastions.registerPlayerHomestead(frontierId, 'Ashen Homestead', homeWorldPos, 2);
  check(
    'D1 registerPlayerHomestead mounts a player-owned Sanctuary ward on the exact same BastionSite runtime',
    homestead.isPlayerBastion
      && homestead.ownerFaction === 'player'
      && w.seamless!.isSanctuaryAt(homeWorldPos.x, homeWorldPos.y) === true,
  );

  w.bastions.applySiegePressure(frontierId, 45, 'bandit', w);
  const saved = w.serializeWorldState();
  const w2 = makeSeamlessWorld(5202);
  const adopted = w2.adoptWorldState(saved);
  const restoredHome = w2.bastions.forRegion(frontierId);
  check(
    'D2 WorldStateSave round-trip preserves player Homestead BastionSite ownership and ward integrity',
    adopted
      && !!restoredHome
      && restoredHome.isPlayerBastion === true
      && Math.abs(restoredHome.wardIntegrity - homestead.wardIntegrity) < 0.01,
  );
}

if (failed > 0) {
  console.error(`\nFAILED: ${failed} bastion siege check(s)`);
  process.exit(1);
}
console.log('\nALL BASTION SIEGE CHECKS PASSED');
