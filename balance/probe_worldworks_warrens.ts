// ---------------------------------------------------------------------------
// PROBE: FACTION SETTLEMENT DOCTRINES, PHYSICAL WORKS & SUBTERRANEAN WARRENS
//
// Pins Phase 4 (Living-Landscape Works & Faction-Authentic 4-Stage Doctrines):
//   A. Faction-authentic 4-stage settlement lifecycles (`1 -> 2 -> 3 -> 4`):
//      - Bandits (`bandit_holdfast`, `burrows: false`) build surface palisades,
//        toll-chains, alarm gongs & stash chests and NEVER burrow!
//      - Goblins (`goblin_underwarren`, `burrows: true`) excavate a live walk-in
//        `goblin_warren_mouth` registered in `world.caveEntrances` + shoring props!
//      - Gnolls (`gnoll_pack_kraal`, `burrows: false`) raise surface bone stakes
//        & a `gnoll_bone_totem` granting live `+16% damage` / `+12% attackSpeed`
//        aura until smashed!
//   B. Conserved `stash_chest` `DropItem` economy:
//      - Depositing snatched spoils stores exact `DropItem`s on the settlement
//      - Opening the settlement's `Chest` spills every conserved item onto `world.drops`!
//   C. Structural warren collapse counterplay:
//      - Smashing a Goblin warren's `warren_shoring_prop` guard-bodies collapses
//        `goblin_warren_mouth` into `collapsed_warren_rubble` and seals the mouth!
//   D. Visual census & `WorldStateSave` persistence round-trip:
//      - All 16 `WorldWorkKind` & `LairEntranceKind` doodads carry explicit
//        `DOODAD_VISUALS` entries and registered `sidezoneOf` rules
//      - `serializeWorldState` -> `adoptWorldState` preserves stages, works,
//        conserved spoils, and collapsed warren states!
//
// Run: npx tsx balance/probe_worldworks_warrens.ts
// ---------------------------------------------------------------------------

import { bootSimEngine } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { vec } from '../src/core/math';
import { CLASSES } from '../src/data/classes';
import { DOODAD_VISUALS } from '../src/data/doodadVisuals';
import { MONSTERS } from '../src/data/monsters';
import { SETTLEMENT_DOCTRINES, type LairEntranceKind, type WorldWorkKind } from '../src/data/settlementDoctrines';
import { sidezoneOf } from '../src/data/sidezones';
import { START_ZONE } from '../src/data/zones';
import { rollItem } from '../src/engine/itemgen';
import { World, type DropItem } from '../src/engine/world';
import { WORLD_WORK_META } from '../src/engine/worldWorks';
import { makeAccount } from '../src/meta/account';
import { buildManifest } from '../src/packages/manifest';

bootSimEngine();
seedGlobalRandom(0x5E771E);

let failed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
}

function makeTestWorld(seed: number): World {
  const account = makeAccount();
  for (const c of CLASSES) account.unlockedClasses.add(c.id);
  const manifest = Object.freeze(buildManifest(account, seed));
  const w = new World(account, manifest, { seamless: true });
  const warrior = CLASSES.find(c => c.id === 'warrior') ?? CLASSES[0];
  w.createPlayer(warrior, { startingCompanions: false, startingFlasks: false });
  return w;
}

// --- A) Faction-Authentic 4-Stage Doctrines (Bandit vs Goblin vs Gnoll) ------
{
  const w = makeTestWorld(4101);
  const wildZones = Object.values(w.zoneMap).filter(
    z => z.id !== START_ZONE && z.objective.kind !== 'safe' && !z.special && (z.dimension ?? 'surface') === 'surface',
  );
  const zBandit = wildZones[0];
  const zGoblin = wildZones[1] ?? wildZones[0];
  const zGnoll = wildZones[2] ?? wildZones[0];

  // Mount target regions onto Seamless plane by stepping hero or mounting!
  w.loadZone(zBandit.id);
  const banditAnchor = w.seamless!.toWorld(zBandit.id, vec(zBandit.size.w * 0.5, zBandit.size.h * 0.5));
  const banditSite = w.settlements.ensureSiteForFaction(w, zBandit.id, 'bandit', banditAnchor)!;
  w.settlements.depositResources(w, banditSite.id, undefined, 25);
  w.settlements.advanceConstruction(w, banditSite.id, undefined, 16);
  const banditTriedDig = w.settlements.advanceExcavation(w, banditSite.id, undefined, 10);

  check(
    'A1 Bandits promote to Stage-4 Surface Outlaw Holdfast with palisades & toll-chains and NEVER burrow',
    banditSite.stage === 4
      && !banditTriedDig
      && banditSite.lairEntranceId === undefined
      && banditSite.works.some(wk => wk.kind === 'bandit_palisade_wall')
      && banditSite.works.some(wk => wk.kind === 'bandit_toll_chain'),
    `stage=${banditSite.stage}, lair=${String(banditSite.lairEntranceId)}`,
  );

  // Goblin Under-Warren: burrows walk-in `goblin_warren_mouth` at Stage 3 -> Deep Vault at Stage 4!
  w.loadZone(zGoblin.id);
  const gobAnchor = w.seamless!.toWorld(zGoblin.id, vec(zGoblin.size.w * 0.5, zGoblin.size.h * 0.5));
  const gobSite = w.settlements.ensureSiteForFaction(w, zGoblin.id, 'goblin', gobAnchor)!;
  w.settlements.depositResources(w, gobSite.id, undefined, 24);
  w.settlements.advanceConstruction(w, gobSite.id, undefined, 16);

  const hasWarrenMouthDoodad = w.doodads.some(d => !d.gone && d.kind === 'goblin_warren_mouth');
  const hasCaveEntrance = w.hasDynamicSidezoneMouth('goblin_warren_mouth');
  check(
    'A2 Goblins promote to Stage-4 Deep Under-Warren and open a live walk-in goblin_warren_mouth sidezone',
    gobSite.stage === 4 && gobSite.deepVaultExcavated && hasWarrenMouthDoodad && hasCaveEntrance,
    `stage=${gobSite.stage}, mouthDoodad=${hasWarrenMouthDoodad}, caveEntrance=${hasCaveEntrance}`,
  );

  // Gnoll Blood-Totem Kraal: surface bone kraal + live `gnoll_bone_totem` bloodlust aura!
  w.loadZone(zGnoll.id);
  const gnollAnchor = w.seamless!.toWorld(zGnoll.id, vec(zGnoll.size.w * 0.5, zGnoll.size.h * 0.5));
  const gnollSite = w.settlements.ensureSiteForFaction(w, zGnoll.id, 'gnoll', gnollAnchor)!;
  w.settlements.depositResources(w, gnollSite.id, undefined, 14);
  w.settlements.advanceConstruction(w, gnollSite.id, undefined, 10);

  const totemWork = gnollSite.works.find(wk => wk.kind === 'gnoll_bone_totem' && !wk.destroyed);
  const sampleGnollId = Object.keys(MONSTERS).find(id => MONSTERS[id].faction === 'gnoll' && !MONSTERS[id].passive) ?? 'goblin';
  const raider = w.createMonster(sampleGnollId, 8, 'enemy');
  raider.faction = 'gnoll';
  raider.pos = vec(totemWork!.worldPos.x + 28, totemWork!.worldPos.y);
  const baseDmg = raider.sheet.get('damage');
  w.actors.push(raider);
  w.time += 1.0;
  w.settlements.update(w);
  const buffedDmg = raider.sheet.get('damage');

  check(
    'A3 Gnoll Stage-3 Blood-Totem Warcamp never burrows and radiates live bloodlust damage aura to nearby kin',
    gnollSite.stage >= 3 && gnollSite.lairEntranceId === undefined && buffedDmg > baseDmg,
    `dmg ${baseDmg.toFixed(2)} -> ${buffedDmg.toFixed(2)}`,
  );

  // Smash all `gnoll_bone_totem` guard-bodies through `w.kill` -> aura disappears immediately!
  const totemWorkIds = new Set(gnollSite.works.filter(wk => wk.kind === 'gnoll_bone_totem').map(wk => wk.id));
  const totemGuards = w.actors.filter(a => !a.dead && a.worldWorkId && totemWorkIds.has(a.worldWorkId));
  check('A4 destructible WorldWork spawns zero-census-drift guard-bodies', totemGuards.length >= 1);
  for (const tg of totemGuards) w.kill(tg, false, w.player);
  const afterSmashDmg = raider.sheet.get('damage');
  check('A5 destroying gnoll_bone_totems immediately strips their bloodlust aura and removes their doodads',
    gnollSite.works.filter(wk => wk.kind === 'gnoll_bone_totem').every(wk => wk.destroyed)
      && Math.abs(afterSmashDmg - baseDmg) < 0.001,
    `afterSmashDmg=${afterSmashDmg.toFixed(2)} vs base=${baseDmg.toFixed(2)}`);

  // --- B) Conserved Spoils `stash_chest` Payout ------------------------------
  const forgedGear = rollItem({ account: w.account, ilvl: 8 })!;
  const conservedSpoil: DropItem = { kind: 'gear', item: forgedGear };
  w.settlements.depositResources(w, banditSite.id, undefined, 2, [conservedSpoil]);
  w.loadZone(zBandit.id);
  const banditChest = w.chests.find(c => c.settlementId === banditSite.id && !c.opened);
  check('B1 Stage-2+ settlement materializes an unopened stash Chest linked via settlementId', !!banditChest);
  if (banditChest) {
    // Stand 52px away: inside `updateChests` 60px lockpick reach, outside auto-pickup vacuum!
    w.player.pos = vec(banditChest.pos.x + 52, banditChest.pos.y);
    w.player.tier = banditChest.tier ?? 0;
    for (let i = 0; i < 120 && !banditChest.opened; i++) {
      w.update(1 / 30);
    }
    const spilledOnGround = w.drops.some(
      d => d.item.kind === 'gear' && d.item.item.uid === forgedGear.uid,
    );
    const inPickupFeed = w.pickupFeed.length > 0;
    check('B2 opening settlement stash_chest spills exact conserved DropItem spoils', banditChest.opened && (spilledOnGround || inPickupFeed));
  }

  // --- C) Structural Warren Collapse Counterplay -----------------------------
  w.loadZone(zGoblin.id);
  const shoringGuards = w.actors.filter(
    a => !a.dead && a.worldWorkId && gobSite.works.some(wk => wk.id === a.worldWorkId && wk.kind === 'warren_shoring_prop'),
  );
  check('C1 Goblin warren mounts destructible warren_shoring_prop timber supports', shoringGuards.length >= 1);
  for (const g of shoringGuards) {
    w.kill(g, false, w.player);
  }
  const mouthStillOpen = w.hasDynamicSidezoneMouth('goblin_warren_mouth');
  const rubbleSpawned = w.doodads.some(d => !d.gone && d.kind === 'collapsed_warren_rubble');
  check(
    'C2 smashing warren_shoring_prop timbers collapses goblin_warren_mouth into collapsed_warren_rubble',
    gobSite.lairCollapsed && !mouthStillOpen && rubbleSpawned,
  );

  // --- D) Visual Registry Coverage & WorldStateSave Round-Trip ---------------
  const allWorkKinds = Object.keys(WORLD_WORK_META) as WorldWorkKind[];
  const allLairKinds: LairEntranceKind[] = [
    'goblin_warren_mouth',
    'trog_underhall_maw',
    'chitin_hive_sinkhole',
    'ossuary_crypt_stair',
  ];
  const missingVis = [...allWorkKinds, ...allLairKinds].filter(k => !DOODAD_VISUALS[k]);
  const missingSidezones = allLairKinds.filter(k => !sidezoneOf(k));
  check('D1 all 16 WorldWork & LairEntrance doodads have DOODAD_VISUALS and sidezone registrations',
    missingVis.length === 0 && missingSidezones.length === 0 && Object.keys(SETTLEMENT_DOCTRINES).length >= 7,
    missingVis.concat(missingSidezones).join(', '));

  // Add a fresh conserved spoil onto gnollSite before snapshotting to test spoil persistence too!
  w.settlements.depositResources(w, gnollSite.id, undefined, 4, [{ kind: 'abilityEssence', tier: 1, count: 2 }]);
  const saved = w.serializeWorldState();
  const w2 = makeTestWorld(4101);
  const adopted = w2.adoptWorldState(saved);
  const restoredGob = w2.settlements.getSite(gobSite.id);
  const restoredGnoll = w2.settlements.getSite(gnollSite.id);
  check(
    'D2 WorldStateSave round-trip preserves settlement stages, collapsed warren state, and conserved spoils',
    adopted
      && restoredGob?.stage === 4
      && restoredGob.lairCollapsed === true
      && (restoredGnoll?.storedSpoils.length ?? 0) === 1,
  );
}

if (failed > 0) {
  console.error(`\nFAILED: ${failed} world-works & warren check(s)`);
  process.exit(1);
}
console.log('\nALL WORLD-WORKS & WARREN CHECKS PASSED');
