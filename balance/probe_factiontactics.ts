// ---------------------------------------------------------------------------
// PROBE: FACTION TACTICAL DOCTRINES & HIERARCHY (`balance/probe_factiontactics.ts`)
//
// Pins Phase 3 of the AI & Behavioral Overhaul end-to-end on the live engine:
//   A. Gnoll 3-Rung Savage Hierarchy:
//      - Killing the Matron/Howler promotes AT MOST ONE surviving Enforcer
//        (`onLeaderDeath: 'succeed'`), wearing `ALPHA_SUCCESSION_TELLS`
//        (`DRAWN == TESTED`, zero captions) and holding the pack's nerve.
//      - Felling that 1 promoted successor triggers ZERO chained promotions and
//        shatters the remaining pack (`scatter`).
//      - Shared `bloodlust` drive + `targetBleedingOrLow` surge + `gnoll_bonepicker`
//        corpse scavenging (`carrion`).
//   B. Goblin Opportunistic Horde & Chained Gnasher Beast-Train:
//      - `outnumbering` mob-frenzy surge (`direct` charge in a horde of 5 vs
//        cowardly break when isolated and hurt).
//      - `gnasher_prodder` <-> `cave_gnasher` drawn `'chain'` bond & `WARDED_LIFT`.
//   C. Undead 3-Tier Split:
//      - `crypt_warden` (`protector`) interposes in front of `grave_shaman`.
//      - Slaying the `grave_shaman` squad leader severs thrall focus into
//        `onLeaderDeath: 'daze'`, and striking a dazed thrall snaps it awake.
//   D. Bandit Cunning Highwaymen & Loot-Pouch Bounty:
//      - `bandit_cutthroat` (`lurk`, `prefer: 'lowestLife'`, `looter`) prioritizes
//        wounded prey, snatches ground loot, visibly wears `LOOT_POUCH_TELLS`,
//        continues fighting in melee without runaway backoff while carrying loot,
//        and spills 100% of snatched spoils + a bonus highwayman essence purse on death.
//      - `bulwark_thane` (`protector`) interposes in front of `bandit_matchlock`.
//   E. Freehold Pastoral Defense:
//      - Panicked `crofter` (`wardTo: { kin: 'freehold' }`) flees TOWARD its
//        `croft_warden` guardian rather than bolting blindly away.
//
// Run: npx tsx balance/probe_factiontactics.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { dist, vec } from '../src/core/math';
import { ESSENCE_IDS } from '../src/data/essences';
import { MONSTERS } from '../src/data/monsters';
import { updateAI } from '../src/engine/ai';
import { evalCondition } from '../src/engine/brain';
import { packLinks, type LinkStyleOf, type PackLinkBody } from '../src/engine/pack';
import { mod } from '../src/engine/stats';
import { tellDressOf } from '../src/engine/tells';

bootSimEngine();
seedGlobalRandom(0xFA71C5);

let failed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
}

const STYLE_OF: LinkStyleOf = defId => (defId ? MONSTERS[defId]?.bond?.link : undefined);

// --- A) Gnoll 3-Rung Hierarchy, 1-Cap Alpha Succession & Bloodlust -----------
{
  const w = makeSimWorld('warrior', 0xA101);
  const captions: string[] = [];
  const origText = w.text.bind(w);
  w.text = (...args) => { captions.push(args[1]); origText(...args); };

  const p = w.player;
  p.pos = vec(600, 600);
  p.invulnerable = true;

  const matron = w.createMonster('gnoll_matron', 12, 'enemy');
  const butcher = w.createMonster('gnoll_butcher', 12, 'enemy');
  const impaler = w.createMonster('gnoll_impaler', 12, 'enemy');
  const prowler = w.createMonster('gnoll_prowler', 12, 'enemy');

  const sq = w.nextSquadId();
  matron.squadId = butcher.squadId = impaler.squadId = prowler.squadId = sq;
  matron.squadLeader = true;
  // Disable random panicOnAllyDeath so we isolate leader-death succession vs scatter deterministically
  prowler.brain = {
    ...prowler.brain,
    morale: { ...prowler.brain?.morale, panicOnAllyDeath: undefined },
  };

  matron.pos = vec(820, 600);
  butcher.pos = vec(780, 580);
  impaler.pos = vec(810, 630);
  prowler.pos = vec(770, 620);
  w.actors = [p, matron, butcher, impaler, prowler];

  // Kill Rung-1 leader (`gnoll_matron`): ONE Enforcer (`butcher`) must succeed!
  w.kill(matron, false, p);
  w.update(1 / 60);

  const leadersAfterFirst = [butcher, impaler, prowler].filter(a => a.squadLeader);
  const dress = tellDressOf(butcher);
  const successionCaptions = captions.filter(c => /alpha|succeed|leader|promote|frenzy|enrage/i.test(c));
  check('A1 slaying Gnoll Matron promotes exactly 1 surviving Enforcer (Butcher) and holds Prowler morale',
    leadersAfterFirst.length === 1
    && leadersAfterFirst[0] === butcher
    && butcher.buffs.has('alpha_succession')
    && prowler.aiMoraleUntil <= w.time,
    `leaders=${leadersAfterFirst.map(a => a.defId).join(',')}, prowlerRout=${prowler.aiMoraleUntil > w.time}`);
  check('A2 promoted Gnoll Alpha wears visual swell & glow tell (DRAWN == TESTED) with zero succession captions',
    (dress?.scale ?? 1) > 1.05 && (dress?.glow?.a ?? 0) > 0.1 && successionCaptions.length === 0,
    `scale=${dress?.scale?.toFixed(2)}, glow=${dress?.glow?.a?.toFixed(2)}, captions=${successionCaptions.length}`);

  // Kill the 1 promoted successor (`butcher`): STRICT 1-CAP — zero second promotion, pack scatters!
  w.kill(butcher, false, p);
  w.update(1 / 60);

  const leadersAfterSecond = [impaler, prowler].filter(a => a.squadLeader);
  check('A3 felling the 1 promoted Gnoll successor triggers ZERO chained promotion and scatters the pack',
    leadersAfterSecond.length === 0
    && !impaler.buffs.has('alpha_succession')
    && impaler.aiMoraleUntil > w.time
    && prowler.aiMoraleUntil > w.time,
    `leadersAfterSecond=${leadersAfterSecond.length}, impalerRout=${impaler.aiMoraleUntil > w.time}, prowlerRout=${prowler.aiMoraleUntil > w.time}`);

  // A4: targetBleedingOrLow + shared bloodlust + gnoll_bonepicker carrion scavenging
  const ctx = { time: w.time, actors: w.actors, lineOfSight: () => true, factionDrive: () => 0 };
  p.life = p.maxLife();
  p.statuses = [];
  const condHealthy = evalCondition({ targetBleedingOrLow: 0.5 }, prowler, p, ctx);
  p.applyStatus('bleed', 5, 3, 'probe');
  const condBleed = evalCondition({ targetBleedingOrLow: 0.5 }, prowler, p, ctx);
  p.statuses = [];
  p.life = p.maxLife() * 0.4;
  const condLow = evalCondition({ targetBleedingOrLow: 0.5 }, prowler, p, ctx);
  check('A4 targetBleedingOrLow fires on either bleeding or bloodied prey and stays quiet on healthy prey',
    !condHealthy && condBleed && condLow);

  const w2 = makeSimWorld('warrior', 0xA104);
  const picker = w2.createMonster('gnoll_bonepicker', 10, 'enemy');
  picker.pos = vec(800, 600);
  picker.life = picker.maxLife() * 0.7;
  w2.player.pos = vec(100, 100); // far out of sight so picker is idle
  w2.actors = [w2.player, picker];
  w2.corpses.push({ pos: vec(830, 600), defId: 'meadow_hare', level: 5, maxLife: 20, remaining: 20, tier: picker.tier });
  const lifeBefore = picker.life;
  for (let i = 0; i < 220; i++) {
    updateAI(picker, w2, 1 / 60);
    w2.update(1 / 60);
  }
  check('A5 gnoll_bonepicker scavenges nearby corpses out of combat, consuming remains and healing',
    w2.corpses.length === 0 && picker.life > lifeBefore,
    `corpses=${w2.corpses.length}, life ${lifeBefore.toFixed(1)} -> ${picker.life.toFixed(1)}`);
}

// --- B) Goblin Opportunistic Mob Horde & Chained Gnasher Beast-Train ---------
{
  const w = makeSimWorld('warrior', 0xB201);
  const p = w.player;
  p.pos = vec(800, 600);
  p.invulnerable = true;

  // Lone hurt goblin skirmisher breaks morale
  const lone = w.createMonster('goblin_skirmisher', 10, 'enemy');
  lone.pos = vec(870, 600);
  lone.aggroed = true;
  lone.life = lone.maxLife() * 0.25;
  w.actors = [p, lone];
  updateAI(lone, w, 1 / 60);
  const loneBroke = lone.aiMoraleUntil > w.time;

  // Mob of 5 hurt goblin skirmishers outnumbering hero by 4 (>= 3) surges directly without breaking!
  const wMob = makeSimWorld('warrior', 0xB202);
  wMob.player.pos = vec(800, 600);
  wMob.player.invulnerable = true;
  const mob = Array.from({ length: 5 }, (_, idx) => {
    const g = wMob.createMonster('goblin_skirmisher', 10, 'enemy');
    const ang = (idx / 5) * Math.PI * 2;
    g.pos = vec(800 + Math.cos(ang) * 95, 600 + Math.sin(ang) * 95);
    g.aggroed = true;
    g.life = g.maxLife() * 0.25;
    return g;
  });
  wMob.actors = [wMob.player, ...mob];
  for (let i = 0; i < 30; i++) {
    for (const g of mob) updateAI(g, wMob, 1 / 60);
    wMob.update(1 / 60);
  }
  const mobRouting = mob.filter(g => g.aiMoraleUntil > wMob.time).length;
  check('B1 Goblin skirmishers rout when isolated & hurt, but surge fearlessly when outnumbering as a horde',
    loneBroke && mobRouting === 0, `loneBroke=${loneBroke}, mobRouting=${mobRouting}/5`);

  // B2: gnasher_prodder <-> cave_gnasher visible chain bond
  const wBond = makeSimWorld('warrior', 0xB203);
  wBond.player.pos = vec(100, 100);
  const prodder = wBond.createMonster('gnasher_prodder', 10, 'enemy');
  const gnasher = wBond.createMonster('cave_gnasher', 10, 'enemy');
  prodder.pos = vec(800, 600);
  gnasher.pos = vec(860, 600);
  wBond.actors = [wBond.player, prodder, gnasher];
  for (let i = 0; i < 20; i++) wBond.update(1 / 60);
  const linksAlive = packLinks(wBond.actors as readonly PackLinkBody[], STYLE_OF, { x: 800, y: 600 });
  const bondedBeforeKill = gnasher.bondHeld && linksAlive.length === 1 && linksAlive[0].style === 'chain';
  wBond.kill(prodder, false, wBond.player);
  wBond.update(1 / 60);
  const linksAfterKill = packLinks(wBond.actors as readonly PackLinkBody[], STYLE_OF, { x: 800, y: 600 });
  check('B2 gnasher_prodder holds a visible chain bond to cave_gnasher that snaps immediately on prodder death',
    bondedBeforeKill && !gnasher.bondHeld && linksAfterKill.length === 0);
}

// --- C) Undead 3-Tier Split (Interpose Shieldwall & Binder Death-Daze) -------
{
  const w = makeSimWorld('warrior', 0xC301);
  const p = w.player;
  p.pos = vec(640, 600);
  p.invulnerable = true;

  const shaman = w.createMonster('grave_shaman', 12, 'enemy');
  const warden = w.createMonster('crypt_warden', 12, 'enemy');
  const skel = w.createMonster('skeleton_warrior', 12, 'enemy');
  const zomb = w.createMonster('zombie', 12, 'enemy');
  const sq = w.nextSquadId();
  shaman.squadId = warden.squadId = skel.squadId = zomb.squadId = sq;
  shaman.squadLeader = true;

  shaman.pos = vec(900, 600);
  warden.pos = vec(880, 720); // off to the side initially
  skel.pos = vec(720, 580);
  zomb.pos = vec(720, 620);
  shaman.facing = warden.facing = skel.facing = zomb.facing = Math.PI;
  warden.alertUntil = shaman.alertUntil = w.time + 10;
  warden.cooldowns.set('shield_up', 10); // test interpose footwork directly without a 2.5s stationary guard hold
  shaman.aggroed = warden.aggroed = skel.aggroed = zomb.aggroed = true;
  skel.aiTargetId = zomb.aiTargetId = warden.aiTargetId = shaman.aiTargetId = p.id;
  w.actors = [p, shaman, warden, skel, zomb];

  // Run 1.5s: crypt_warden (`protector`) moves onto the line between shaman (900,600) and player (550,600)
  for (let i = 0; i < 90; i++) {
    updateAI(warden, w, 1 / 60);
    w.update(1 / 60);
  }
  check('C1 crypt_warden interposes toward the threat line in front of grave_shaman',
    warden.pos.x < shaman.pos.x - 20 && Math.abs(warden.pos.y - 600) < 75,
    `warden=(${warden.pos.x.toFixed(0)},${warden.pos.y.toFixed(0)}), shaman=(${shaman.pos.x.toFixed(0)},${shaman.pos.y.toFixed(0)})`);

  // Kill the Binder (`grave_shaman`): bound skeleton & zombie sever lock into `daze`!
  skel.aiTargetId = p.id;
  skel.aggroed = true;
  zomb.aiTargetId = p.id;
  zomb.aggroed = true;
  w.kill(shaman, false, p);
  check('C2 slaying Undead Binder severs bound thralls into a vacant daze (onLeaderDeath: daze)',
    skel.aiTargetId === undefined && skel.aiDazeUntil > w.time
    && zomb.aiTargetId === undefined && zomb.aiDazeUntil > w.time);

  // Striking a dazed thrall snaps it awake immediately
  skel.lastCombatAt = w.time + 0.01;
  w.update(0.02);
  updateAI(skel, w, 1 / 60);
  check('C3 striking a binder-dazed thrall immediately lifts its daze so combat stays responsive',
    skel.aiDazeUntil === 0);
}

// --- D) Bandit Cunning Highwaymen & Loot-Pouch Bounty ------------------------
{
  const w = makeSimWorld('warrior', 0xD401);
  const captions: string[] = [];
  const origText = w.text.bind(w);
  w.text = (...args) => { captions.push(args[1]); origText(...args); };

  const p = w.player;
  p.pos = vec(700, 600);
  p.invulnerable = true;

  // Two player-allied targets at equal distance: healthy minion vs bloodied minion
  const healthyAlly = w.createMonster('skeleton_warrior', 10, 'player');
  const woundedAlly = w.createMonster('skeleton_warrior', 10, 'player');
  healthyAlly.owner = woundedAlly.owner = p;
  healthyAlly.pos = vec(820, 560);
  woundedAlly.pos = vec(820, 640);
  woundedAlly.life = woundedAlly.maxLife() * 0.25;

  const cutthroat = w.createMonster('bandit_cutthroat', 10, 'enemy');
  cutthroat.pos = vec(920, 600);
  cutthroat.facing = Math.PI;
  cutthroat.sheet.setSource('probe-tank', [mod('life', 'override', 1e5)]);
  cutthroat.fillResources();
  w.actors = [p, healthyAlly, woundedAlly, cutthroat];

  updateAI(cutthroat, w, 1 / 60);
  check('D1 bandit_cutthroat cunningly prioritizes wounded targets (prefer: lowestLife)',
    cutthroat.aiTargetId === woundedAlly.id, `picked=${cutthroat.aiTargetId}, wounded=${woundedAlly.id}`);

  // Drop an essence packet at cutthroat's feet -> snatches into lootSack, wears LOOT_POUCH_TELLS, keeps fighting!
  w.drops.push({
    pos: vec(cutthroat.pos.x + 8, cutthroat.pos.y),
    item: { kind: 'essence', essence: ESSENCE_IDS[0], count: 3 },
    bob: 0,
    bornAt: w.time,
    tier: cutthroat.tier,
  });
  w.update(0.2); // runs updateLooters + updateTells
  const pouchDress = tellDressOf(cutthroat);
  const snatchedOk = (cutthroat.lootSack?.length ?? 0) === 1
    && (pouchDress?.scale ?? 1) > 1.01
    && (pouchDress?.glow?.a ?? 0) > 0.05
    && captions.length === 0;
  check('D2 bandit looter snatches ground spoils and wears bulging gold LOOT_POUCH_TELLS (DRAWN == TESTED)',
    snatchedOk, `sack=${cutthroat.lootSack?.length ?? 0}, scale=${pouchDress?.scale?.toFixed(3)}, glow=${pouchDress?.glow?.a?.toFixed(2)}`);

  // Verify carrying loot NEVER causes passive runaway loop: cutthroat engages hero in melee!
  w.actors = [p, cutthroat];
  cutthroat.pos = vec(780, 600);
  cutthroat.aiTargetId = p.id;
  cutthroat.aggroed = true;
  let swings = 0, lastAt = -1;
  for (let i = 0; i < 120; i++) {
    updateAI(cutthroat, w, 1 / 60);
    if (cutthroat.aiLastSkill && cutthroat.aiLastSkill.at !== lastAt) {
      swings++;
      lastAt = cutthroat.aiLastSkill.at;
    }
    w.update(1 / 60);
  }
  check('D3 loot-carrying bandit stays committed in melee instead of entering a passive runaway loop',
    swings >= 1 && dist(cutthroat.pos, p.pos) < 95, `swings=${swings}, dist=${dist(cutthroat.pos, p.pos).toFixed(1)}`);

  // Slay loot-carrying bandit: spills 100% of snatched spoils PLUS highwayman bonus essence purse!
  const dropsBeforeKill = w.drops.length;
  w.kill(cutthroat, false, p);
  const essenceDrops = w.drops.slice(dropsBeforeKill).filter(d => d.item.kind === 'essence');
  check('D4 slaying a loot-carrying bandit spills 100% of snatched items PLUS a bonus highwayman essence purse',
    essenceDrops.length >= 2, `essenceDrops=${essenceDrops.length}`);

  // D5: bulwark_thane interposes in front of bandit_matchlock
  const wBandit = makeSimWorld('warrior', 0xD405);
  wBandit.player.pos = vec(640, 600);
  wBandit.player.invulnerable = true;
  const matchlock = wBandit.createMonster('bandit_matchlock', 10, 'enemy');
  const thane = wBandit.createMonster('bulwark_thane', 10, 'enemy');
  matchlock.pos = vec(900, 600);
  thane.pos = vec(880, 710);
  matchlock.facing = thane.facing = Math.PI;
  matchlock.alertUntil = thane.alertUntil = wBandit.time + 10;
  thane.cooldowns.set('challenging_shout', 10);
  thane.cooldowns.set('marching_bulwark', 10);
  matchlock.aggroed = thane.aggroed = true;
  thane.aiTargetId = matchlock.aiTargetId = wBandit.player.id;
  wBandit.actors = [wBandit.player, matchlock, thane];
  for (let i = 0; i < 90; i++) {
    updateAI(thane, wBandit, 1 / 60);
    wBandit.update(1 / 60);
  }
  check('D5 bulwark_thane interposes onto the firing line in front of bandit_matchlock',
    thane.pos.x < matchlock.pos.x - 20 && Math.abs(thane.pos.y - 600) < 75,
    `thane=(${thane.pos.x.toFixed(0)},${thane.pos.y.toFixed(0)})`);
}

// --- E) Freehold Crofter Ward-Flight (`wardTo: freehold`) --------------------
{
  const w = makeSimWorld('warrior', 0xE501);
  w.player.pos = vec(100, 100);
  const wolf = w.createMonster('fen_hound', 8, 'enemy');
  const crofter = w.createMonster('crofter', 8, 'enemy');
  const warden = w.createMonster('croft_warden', 8, 'enemy');
  wolf.pos = vec(720, 600);
  crofter.pos = vec(800, 600);
  warden.pos = vec(820, 420); // North of crofter (whereas straight away from wolf is due East!)
  crofter.life = crofter.maxLife() * 0.8; // hurt -> morale break triggers wardTo!
  w.actors = [w.player, wolf, crofter, warden];

  const startDistToWarden = dist(crofter.pos, warden.pos);
  for (let i = 0; i < 75; i++) {
    updateAI(crofter, w, 1 / 60);
    w.update(1 / 60);
  }
  const endDistToWarden = dist(crofter.pos, warden.pos);
  check('E1 panicked Freehold crofter flees TOWARD nearby croft_warden guardian instead of bolting blindly',
    endDistToWarden < startDistToWarden - 45,
    `distToWarden ${startDistToWarden.toFixed(1)} -> ${endDistToWarden.toFixed(1)}`);
}

console.log(failed ? `\n${failed} FAILURE(S)` : '\nALL PASS');
process.exit(failed ? 1 : 0);
