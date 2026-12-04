// ---------------------------------------------------------------------------
// PROBE — BIOME BREAKABLES & TACTICAL WRECKAGE (ALL 7 ARCHETYPES)
//
// End-to-end headless verification across all 10+ biome families:
//   1. Registry, Visuals, Painter Param Contracts, Show-Don't-Tell (zero text/
//      warn captions), and Biome Blueprint Clutter substitution.
//   2. Archetype I & VII: Hit-only low-cover Rubble Mounds, post-break `remains`
//      scree, `surface` proc triggering (Pathcutter's Stride), and deterministic
//      Under-Rubble Surprises (Vault-Glint vs. Buried Jaw-Snare; suppressed on
//      Ritual Altar cover).
//   3. Archetype II: Charnel Corpse Economy (`ossuary_bone_stack`,
//      `silken_web_cocoon`, `bog_wicker_effigy` tumbling raisable `w.corpses`).
//   4. Archetype III: Alchemical & Elemental Micro-Vessels (Pitch-Jar two-beat
//      tar-slick -> fire ignition combo, Brine burn/scorch douse + enemy soak,
//      Rime-Ewer chill pulse, and Gloam-Gourd light refill + stealth exposure).
//   5. Archetype IV: Living Clutches (Amber Sap root, Sanguine Blister life-orb
//      guarantee, and Peat-Grub Mound underfoot squish burst).
//   6. Archetype V: Sympathetic Domino Chain-Shatter (`singing_calcite_cluster`
//      & `chime_porcelain_vessel`) + Fulgurite Static Arc shock snap.
//   7. Archetype VI: Plied Heavy Strongboxes (light poke peels 1 ply vs. 1-shot
//      Heavy/Slam shatter), Knockback-Through-Clutter body-slam crush, natural
//      Biome Breakable Pocket seeding, and strict Mu exclusion.
//
// Run: npx tsx balance/probe_breakables.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { mulberry32, seedGlobalRandom } from '../src/sim/rng';
import { vec } from '../src/core/math';
import { DOODAD_VISUALS } from '../src/data/doodadVisuals';
import { PAINTERS, painterParamGaps } from '../src/render/vis/painters';
import { doodadRuleOf, hasDoodadRule, type Doodad } from '../src/engine/levelgen';
import { LOOKS } from '../src/data/looks';
import { MONSTERS } from '../src/data/monsters';
import { ITEM_BASES } from '../src/data/itembases';
import { LOOT_TABLES } from '../src/data/loottables';
import { BREAKABLE_LOOT_TABLES } from '../src/data/breakableLoot';
import { resolveLootTable } from '../src/engine/loot';
import { memoryKindOf } from '../src/engine/memories';
import { SKILLS } from '../src/data/skills';
import { makeSkillInstance, type SkillDef } from '../src/engine/skills';
import { procStat } from '../src/data/procs';
import { mod } from '../src/engine/stats';
import { sceneBegin } from '../src/engine/scenes';
import { worldMoment } from '../src/data/worldMoments';
import {
  BIOME_BREAKABLE_FAMILIES,
  BREAKABLE_CLUTTER_LOOKS,
  BREAKABLE_CLUTTER_MONSTERS,
  BREAKABLE_DOODAD_VISUALS,
  isBreakableClutterActorId,
  isHeavyClutterActorId,
  resolveBiomeClutterId,
} from '../src/data/breakables';
import { RITUAL_COVER_THEMES } from '../src/data/fieldCurios';
import {
  bootBiomeBreakablePockets,
  type ZoneActivitiesHost,
} from '../src/engine/zoneActivitiesRuntime';
import type { World } from '../src/engine/world';
import type { ZoneDef } from '../src/data/zones';

let failed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};

bootSimEngine();

const step = (w: World, secs: number): void => {
  const frames = Math.max(1, Math.round(secs * 60));
  for (let i = 0; i < frames; i++) w.update(1 / 60);
};

const getHost = (w: World): ZoneActivitiesHost =>
  (w as unknown as { zoneActivitiesHost(): ZoneActivitiesHost }).zoneActivitiesHost();

const setZoneSeed = (w: World, seed: number): void => {
  (w as unknown as { currentZoneSeed: number }).currentZoneSeed = seed;
};

function configureZone(w: World, biome: string, seed = 71000): ZoneDef {
  setZoneSeed(w, seed);
  w.walk = null;
  w.zone = {
    ...w.zone,
    id: `probe_breakables_${biome}`,
    biome,
    level: 8,
    special: false,
    spoils: undefined,
    objective: { kind: 'none' },
    packs: {
      count: [2, 3],
      size: [2, 3],
      table: [{ id: 'zombie', weight: 1 }],
    },
  };
  return w.zone;
}

// ===========================================================================
// 1. REGISTRY, PAINTER PARAM CONTRACTS, SHOW LAW & CLUTTER SUBSTITUTION
// ===========================================================================
{
  const doodadKinds = Object.keys(BREAKABLE_DOODAD_VISUALS);
  const rulesAndVisualsOk = doodadKinds.length >= 30 && doodadKinds.every(k => {
    const vis = DOODAD_VISUALS[k];
    if (!hasDoodadRule(k) || !vis || !PAINTERS[vis.painter]) return false;
    return painterParamGaps(vis.painter, vis.params).length === 0;
  });
  check(
    'registry & painter contracts: all 30 breakable/remains doodads own a rule, visual, painter, and 0 param gaps',
    rulesAndVisualsOk,
    `${doodadKinds.length} doodad kinds`,
  );

  const showLawOk = doodadKinds.every(k => {
    const br = doodadRuleOf(k).brittle;
    return !br || (!br.text && !br.warn);
  });
  check(
    'show-dont-tell law: zero breakable doodads carry floating text or warn captions',
    showLawOk,
  );

  const clutterIds = Object.keys(BREAKABLE_CLUTTER_MONSTERS);
  const clutterOk = clutterIds.length >= 11 && clutterIds.every(id => {
    const m = MONSTERS[id];
    return !!m && m.passive === true && m.xp === 0 && m.remains === false
      && !!LOOKS[id] && !!BREAKABLE_CLUTTER_LOOKS[id] && isBreakableClutterActorId(id);
  });
  const substitutionOk = resolveBiomeClutterId('barrel', 'manor', true, 12) === 'barrel'
    && resolveBiomeClutterId('crate', 'crypt', false, 12) === 'reliquary_chest'
    && resolveBiomeClutterId('barrel', 'crypt', false, 12) === 'canopic_urn_stand'
    && resolveBiomeClutterId('crate', 'warfront', false, 12) === 'munition_strongbox'
    && resolveBiomeClutterId('barrel', 'gloamwood', false, 12) === 'mire_tar_cask'
    && resolveBiomeClutterId('crate', 'aether', false, 12) === 'gilded_sky_coffer'
    && resolveBiomeClutterId('drowned_coffer', 'crypt', false, 12) === 'drowned_coffer';
  const coverThemesOk = RITUAL_COVER_THEMES.length >= 11 && RITUAL_COVER_THEMES.every(
    t => t.entries.every(e => e.kind === 'doodad' ? !!doodadRuleOf(e.id).brittle : !!MONSTERS[e.id]?.passive),
  );
  check(
    'clutter actors & ritual cover: all 11 biome clutter actors + looks registered, blueprint substitution honors biome/safe gates, and all 11 Ritual Cover themes resolve',
    clutterOk && substitutionOk && coverThemesOk,
    `${clutterIds.length} clutter actors, ${RITUAL_COVER_THEMES.length} cover themes`,
  );
}

// ===========================================================================
// 2. ARCHETYPE I & VII — LOW-COVER RUBBLE, SURFACE PROCS & UNDER-RUBBLE SURPRISES
// ===========================================================================
{
  seedGlobalRandom(801);
  const w = makeSimWorld('warrior', 801);
  configureZone(w, 'manor', 80100);
  const host = getHost(w);

  // Grant Pathcutter's Stride ('surface' proc, 100% chance) on hero sheet
  w.player.sheet.setSource('test_surface_proc', [mod(procStat('pathcutter_stride'), 'flat', 1.0)]);

  const cobble: Doodad = { pos: vec(500, 500), radius: 14, tier: 0, kind: 'cobble_heap' };
  w.doodads = [cobble];
  w.markDoodadsChanged();

  // Brushing beside a hit-only solid rubble mound must NOT pop it!
  w.player.pos = vec(526, 500);
  step(w, 0.1);
  const survivedBrush = !cobble.gone && doodadRuleOf('cobble_heap').blocksMove === true && !doodadRuleOf('cobble_heap').blocksShot;

  // Cleaving/striking pops it, triggers Pathcutter's Stride, records stone crumble dissolve, and leaves cobble_scree remains!
  host.popCurioBrittle(cobble, w.player, w.player.pos);
  const leftScree = w.doodads.some(d => d.kind === 'cobble_scree' && !!d.evap);
  const proccedPathcutter = w.player.buffs.has('pathcutter_stride');
  const crumbledStone = w.dissolves.some(dv => dv.kind === 'cobble_heap' && dv.spec.motion === 'crumble');

  // Archetype VII: Scan deterministic mound positions to verify BOTH Vault-Glint (gem/essence) and Jaw-Snare ('rusted_snare') fire,
  // while curioCoverId mounds NEVER spawn under-rubble surprises!
  let sawLootSurprise = false;
  let sawSnareSurprise = false;
  for (let i = 0; i < 120 && (!sawLootSurprise || !sawSnareSurprise); i++) {
    const px = 300 + i * 17;
    const py = 400 + (i % 7) * 23;
    const testMound: Doodad = { pos: vec(px, py), radius: 14, tier: 0, kind: 'masonry_heap' };
    const rule = doodadRuleOf('masonry_heap');
    // Force orb/gem base chance out of the comparison by checking snare vs altarGems flash
    w.flashes = [];
    w.doodads = [testMound];
    w.markDoodadsChanged();
    host.popCurioBrittle(testMound, w.player, w.player.pos);
    if (w.flashes.some(f => f.fx === worldMoment('altarGems'))) sawLootSurprise = true;
    if (w.doodads.some(d => d.kind === 'rusted_snare')) sawSnareSurprise = true;
    void rule;
  }

  // Verify curioCoverId suppresses under-rubble surprises 100% of the time!
  let coverLeakedSurprise = false;
  for (let i = 0; i < 60; i++) {
    const covered: Doodad = {
      pos: vec(300 + i * 17, 400 + (i % 7) * 23),
      radius: 14,
      tier: 0,
      kind: 'masonry_heap',
      curioCoverId: 'test_altar_cover',
    };
    w.doodads = [covered];
    w.markDoodadsChanged();
    host.popCurioBrittle(covered, w.player, w.player.pos);
    if (w.doodads.some(d => d.kind === 'rusted_snare')) coverLeakedSurprise = true;
  }

  check(
    'rubble low cover, surface procs & under-rubble surprises: blocks feet not shots, fires Pathcutter\'s Stride + scree remains on hit, rolls vault-glint & snare surprises, and spares Altar cover',
    survivedBrush && leftScree && proccedPathcutter && crumbledStone && sawLootSurprise && sawSnareSurprise && !coverLeakedSurprise,
    `brushSafe=${survivedBrush}, scree=${leftScree}, proc=${proccedPathcutter}, glint=${sawLootSurprise}, snare=${sawSnareSurprise}, altarClean=${!coverLeakedSurprise}`,
  );
}

// ===========================================================================
// 3. ARCHETYPE II — CHARNEL CORPSE ECONOMY (M-SPILL NECROMANCER FUEL)
// ===========================================================================
{
  seedGlobalRandom(802);
  const w = makeSimWorld('warrior', 802);
  configureZone(w, 'ossuary', 80200);
  const host = getHost(w);
  w.corpses = [];

  for (let i = 0; i < 6; i++) {
    const stack: Doodad = { pos: vec(420 + i * 30, 500), radius: 13, tier: 0, kind: 'ossuary_bone_stack' };
    const cocoon: Doodad = { pos: vec(420 + i * 30, 550), radius: 14, tier: 0, kind: 'silken_web_cocoon' };
    const effigy: Doodad = { pos: vec(420 + i * 30, 600), radius: 14, tier: 0, kind: 'bog_wicker_effigy' };
    w.doodads.push(stack, cocoon, effigy);
    host.popCurioBrittle(stack, w.player, w.player.pos);
    host.popCurioBrittle(cocoon, w.player, w.player.pos);
    host.popCurioBrittle(effigy, w.player, w.player.pos);
  }
  const spilledSkel = w.corpses.some(c => c.defId === 'skeleton_warrior' && !!c.from);
  const spilledZombie = w.corpses.some(c => c.defId === 'zombie' && !!c.from);

  check(
    'charnel corpse-spilling breakables: Ossuary Bone-Stacks, Web-Cocoons, and Bog-Wicker Effigies tumble raisable M-SPILL corpses',
    w.corpses.length >= 6 && spilledSkel && spilledZombie,
    `corpses=${w.corpses.length}`,
  );
}

// ===========================================================================
// 4. ARCHETYPE III — ALCHEMICAL & ELEMENTAL MICRO-VESSELS
// ===========================================================================
{
  seedGlobalRandom(803);
  const w = makeSimWorld('magician', 803);
  configureZone(w, 'warfront', 80300);
  const host = getHost(w);

  const foe = w.createMonster('skeleton_warrior', 8, 'enemy');
  foe.aiAwakened = true;
  foe.pos = vec(520, 500);
  w.actors.push(foe);

  // 4a. Pitch-Jar Two-Beat Combo: non-fire break spills tar_slick_puddle + Tars foe; Fire projectile ignites slick!
  const pitchJar: Doodad = { pos: vec(500, 500), radius: 12, tier: 0, kind: 'tallow_pitch_jar' };
  w.doodads = [pitchJar];
  w.markDoodadsChanged();
  host.popCurioBrittle(pitchJar, w.player, w.player.pos);

  const spawnedTarSlick = w.doodads.some(d => d.kind === 'tar_slick_puddle' && !!d.evap);
  const tarredEnemy = foe.buffs.has('breakable_tar_slick');

  // Cast a Fire projectile across (500, 500) to ignite the standing tar_slick_puddle!
  const fireSkill = SKILLS.fireball ?? Object.values(SKILLS).find(s => s.delivery.type === 'projectile' && s.tags.includes('fire'))!;
  const fireInst = makeSkillInstance(fireSkill, 1);
  w.player.pos = vec(440, 500);
  w.executeSkill(w.player, fireInst, vec(500, 500), { noCooldown: true, noRepeat: true });
  step(w, 0.25);

  const slickIgnitedAway = !w.doodads.some(d => d.kind === 'tar_slick_puddle');
  const burnedEnemyAndSpawnedFireZone = foe.statuses.some(s => s.id === 'burn') && w.zones.length > 0;

  // 4b. Barnacle Amphora ('brine'): douses hero burn/scorch + applies 'soaked' to enemy!
  w.player.pos = vec(600, 500);
  w.player.survival = new Map([['scorch', 5.0]]);
  w.player.applyStatus('burn', 10, 4, 'test_burn');
  const foe2 = w.createMonster('zombie', 8, 'enemy');
  foe2.pos = vec(625, 500);
  w.actors.push(foe2);
  const brineJar: Doodad = { pos: vec(610, 500), radius: 12, tier: 0, kind: 'barnacle_amphora' };
  w.doodads.push(brineJar);
  host.popCurioBrittle(brineJar, w.player, w.player.pos);
  const brineWorked = !w.player.statuses.some(s => s.id === 'burn')
    && (w.player.survival.get('scorch') ?? 99) <= 1.6
    && foe2.statuses.some(s => s.id === 'soaked');

  // 4c. Rime-Glazed Ewer ('frost') & Gloam-Lantern Gourd ('gloam_light'):
  const rimeJar: Doodad = { pos: vec(610, 500), radius: 12, tier: 0, kind: 'rime_glazed_ewer' };
  w.doodads.push(rimeJar);
  host.popCurioBrittle(rimeJar, w.player, w.player.pos);
  const frostedEnemy = foe2.statuses.some(s => s.id === 'chill');

  w.player.survival.set('light', 40);
  const gourd: Doodad = { pos: vec(610, 500), radius: 12, tier: 0, kind: 'gloam_lantern_gourd' };
  w.doodads.push(gourd);
  host.popCurioBrittle(gourd, w.player, w.player.pos);
  const gloamWorked = (w.player.survival.get('light') ?? 0) >= 62
    && foe2.concealmentExposedUntil > w.time
    && w.doodads.some(d => d.kind === 'gloam_pollen_patch');

  check(
    'elemental micro-vessels: Pitch-Jar tars foes & ignites on fire, Barnacle Amphora douses hero burn/scorch & soaks foes, Rime-Ewer chills, and Gloam-Gourd refills light + exposes stealth',
    spawnedTarSlick && tarredEnemy && slickIgnitedAway && burnedEnemyAndSpawnedFireZone && brineWorked && frostedEnemy && gloamWorked,
    `tar=${spawnedTarSlick}/${tarredEnemy}, ignite=${slickIgnitedAway}/${burnedEnemyAndSpawnedFireZone}, brine=${brineWorked}, frost=${frostedEnemy}, gloam=${gloamWorked}`,
  );
}

// ===========================================================================
// 5. ARCHETYPE IV & V — LIVING CLUTCHES, SYMPATHETIC DOMINO & STATIC ARCS
// ===========================================================================
{
  seedGlobalRandom(804);
  const w = makeSimWorld('ranger', 804);
  configureZone(w, 'cavern', 80400);
  const host = getHost(w);

  const foe = w.createMonster('skeleton_warrior', 8, 'enemy');
  foe.pos = vec(535, 500);
  w.actors.push(foe);

  // Amber Resin-Nodule roots adjacent foe; Sanguine Blister guarantees a life orb; Peat-Grub Mound bursts squishable beetles!
  const amber: Doodad = { pos: vec(500, 500), radius: 13, tier: 0, kind: 'amber_resin_nodule' };
  const blister: Doodad = { pos: vec(500, 560), radius: 12, tier: 0, kind: 'sanguine_blister' };
  const grubMound: Doodad = { pos: vec(500, 620), radius: 13, tier: 0, kind: 'peat_grub_mound' };
  w.orbs = [];
  w.doodads = [amber, blister, grubMound];
  w.markDoodadsChanged();

  host.popCurioBrittle(amber, w.player, w.player.pos);
  const sapRooted = foe.statuses.some(s => s.id === 'rooted');

  host.popCurioBrittle(blister, w.player, w.player.pos);
  const lifeOrbDropped = w.orbs.some(o => o.kind === 'life');

  host.popCurioBrittle(grubMound, w.player, w.player.pos);
  const spawnedGrubs = w.actors.filter(a => !a.dead && a.defId === 'jewel_beetle');
  if (spawnedGrubs[0]) {
    w.player.pos = vec(spawnedGrubs[0].pos.x, spawnedGrubs[0].pos.y);
    step(w, 0.05);
  }
  const squishedGrub = spawnedGrubs.length >= 3 && spawnedGrubs.some(g => g.dead);

  // Sympathetic Domino Chain-Shatter: 3 Singing Calcite Clusters spaced 42px apart!
  const c1: Doodad = { pos: vec(700, 500), radius: 13, tier: 0, kind: 'singing_calcite_cluster' };
  const c2: Doodad = { pos: vec(742, 500), radius: 13, tier: 0, kind: 'singing_calcite_cluster' };
  const c3: Doodad = { pos: vec(784, 500), radius: 13, tier: 0, kind: 'singing_calcite_cluster' };
  w.doodads = [c1, c2, c3];
  w.markDoodadsChanged();
  host.popCurioBrittle(c1, w.player, vec(685, 500));
  const dominoShatteredAllThree = !!c1.gone && !!c2.gone && !!c3.gone;

  // Charged Fulgurite Reed: snaps static lightning arc onto nearest foe within 74px!
  const lifeBeforeArc = foe.life;
  const reed: Doodad = { pos: vec(500, 500), radius: 12, tier: 0, kind: 'charged_fulgurite_reed' };
  w.doodads = [reed];
  w.markDoodadsChanged();
  host.popCurioBrittle(reed, w.player, w.player.pos);
  const fulguriteZapped = foe.life < lifeBeforeArc && foe.statuses.some(s => s.id === 'shock');

  check(
    'living clutches, sympathetic domino shatter & fulgurite static arc: Amber roots, Blister drops life orb, Grubs squish underfoot, Calcite domino-chains 1->2->3, and Fulgurite shocks nearest foe',
    sapRooted && lifeOrbDropped && squishedGrub && dominoShatteredAllThree && fulguriteZapped,
    `sap=${sapRooted}, lifeOrb=${lifeOrbDropped}, squish=${squishedGrub}, domino=${dominoShatteredAllThree}, zap=${fulguriteZapped}`,
  );
}

// ===========================================================================
// 6. ARCHETYPE VI — PLIED HEAVY STRONGBOXES, SHOVE-CRUSH & POCKET SEEDING
// ===========================================================================
{
  seedGlobalRandom(805);
  const w = makeSimWorld('warrior', 805);
  const z = configureZone(w, 'warfront', 80500);
  const host = getHost(w);
  w.player.sheet.setSource('probe_acc', [mod('accuracy', 'increased', 30)]);

  // 6a. Light poke peels 1 ply on Munition Strongbox; Heavy Slam shatters a fresh Strongbox in 1 hit!
  const boxLight = w.createMonster('munition_strongbox', 8, 'enemy');
  boxLight.pos = vec(500, 500);
  w.actors.push(boxLight);
  const probePoke: SkillDef = {
    id: 'probe_breakable_poke',
    name: 'Probe Poke',
    noDrop: true,
    description: '',
    tags: ['spell'],
    color: '#fff',
    manaCost: 0,
    cooldown: 0,
    useTime: 0,
    baseDamage: { physical: [30, 30] },
    delivery: { type: 'melee', range: 80, arcDeg: 180 },
    effects: [{ type: 'damage' }],
  };
  w.player.pos = vec(472, 500);
  w.executeSkill(w.player, makeSkillInstance(probePoke, 1), vec(500, 500), { noCooldown: true, noRepeat: true });
  const lightPeeledOnePly = !boxLight.dead && boxLight.plies === 1 && isHeavyClutterActorId('munition_strongbox');

  const boxHeavy = w.createMonster('munition_strongbox', 8, 'enemy');
  boxHeavy.pos = vec(500, 580);
  w.actors.push(boxHeavy);
  const realHeavySkill = Object.values(SKILLS).find(
    s => s.delivery.type === 'melee' && s.effects.some(e => e.type === 'knockback'),
  ) ?? probePoke;
  w.player.sheet.setSource('probe_heavy_kb', [mod('knockback', 'flat', 40)]);
  w.player.pos = vec(478, 580);
  w.executeSkill(w.player, makeSkillInstance(realHeavySkill, 1), vec(500, 580), { noCooldown: true, noRepeat: true });
  w.player.sheet.setSource('probe_heavy_kb', []);
  const heavyOneShotStrongbox = boxHeavy.dead;

  // 6b. Knockback / Shove an enemy body straight through a Banded Reliquary Chest -> crushes chest & staggers enemy!
  const chestClutter = w.createMonster('reliquary_chest', 8, 'enemy');
  chestClutter.pos = vec(636, 500);
  const victim = w.createMonster('skeleton_warrior', 8, 'enemy');
  victim.aiAwakened = true;
  victim.sheet.setBase('poise', 60);
  victim.fillResources();
  victim.pos = vec(612, 500);
  const poiseBefore = victim.poise;
  const lifeBefore = victim.life;
  w.actors.push(chestClutter, victim);
  w.pushActor(victim, 0, 760, w.player);
  step(w, 0.2);
  const shoveCrushedClutterAndStaggered = chestClutter.dead && (victim.dead || (victim.poise < poiseBefore && victim.life < lifeBefore));

  // 6c. Natural Biome Breakable Pockets spawn in wild zones across all 11 families & NEVER spawn in Mu!
  w.doodads = [];
  w.markDoodadsChanged();
  bootBiomeBreakablePockets(host, z, [vec(380, 420), vec(640, 420), vec(500, 680)]);
  const warfrontFam = BIOME_BREAKABLE_FAMILIES.find(f => f.id === 'burning_warfront')!;
  const seededWarfrontPockets = w.doodads.some(d => warfrontFam.doodads.includes(d.kind) && d.curioNetId?.startsWith('brk_pkt_'));

  const wMu = makeSimWorld('warrior', 806);
  sceneBegin(wMu, 'mu');
  step(wMu, 0.2);
  const zeroBreakablesInMu = !wMu.doodads.some(d => d.curioNetId?.startsWith('brk_pkt_') || !!BREAKABLE_DOODAD_VISUALS[d.kind]);

  check(
    'plied strongboxes, shove-crush & pocket seeding: light hit peels 1 ply, slam 1-shots strongbox, shoving foes through clutter shatters it + staggers poise, and pockets spawn in wilds but never in Mu',
    lightPeeledOnePly && heavyOneShotStrongbox && shoveCrushedClutterAndStaggered && seededWarfrontPockets && zeroBreakablesInMu,
    `ply1=${lightPeeledOnePly}, slam1Shot=${heavyOneShotStrongbox}, shoveCrush=${shoveCrushedClutterAndStaggered}, pockets=${seededWarfrontPockets}, muClean=${zeroBreakablesInMu}`,
  );
}

// ===========================================================================
// 7. UNIFIED LEVELED BREAKABLE LOOT LISTS & STRICT THEME-GATED MI POOLS
// ===========================================================================
{
  // 7a. Census: every brittle breakable (23 biome + clay_pots/burial_urn/kiln_urn) and
  // every clutter actor (11 biome + barrel/crate) uses a registered BREAKABLE_LOOT_TABLES
  // list with zero legacy orbChance/gemChance/orbDrops!
  const brittleKinds = [
    'clay_pots', 'burial_urn', 'kiln_urn',
    ...Object.keys(BREAKABLE_DOODAD_VISUALS).filter(k => !!doodadRuleOf(k).brittle),
  ];
  let allBrittleUnified = true;
  for (const k of brittleKinds) {
    const br = doodadRuleOf(k).brittle;
    if (!br?.loot || !LOOT_TABLES[br.loot.table] || !BREAKABLE_LOOT_TABLES[br.loot.table]) allBrittleUnified = false;
    if (br?.orbChance !== undefined || br?.gemChance !== undefined) allBrittleUnified = false;
  }

  const clutterActorIds = ['barrel', 'crate', ...Object.keys(BREAKABLE_CLUTTER_MONSTERS)];
  let allClutterUnified = true;
  for (const id of clutterActorIds) {
    const def = MONSTERS[id];
    if (!def || def.drops !== 0 || !def.loot || !BREAKABLE_LOOT_TABLES[def.loot] || def.orbDrops !== undefined) {
      allClutterUnified = false;
    }
  }

  // 7b. Strict Theme Priority Law: mundane human/natural breakables & clutter carry NO miTheme
  // and 600 live draws yield orbs, low Essence, Common/Magic gear, and rare Rough Memories —
  // with ZERO Monster Infrequents and ZERO Preformed Memories!
  const mundaneDoodads = [
    'clay_pots', 'cobble_heap', 'masonry_heap', 'cairn_tumble', 'mudbrick_tumble',
    'driftwood_wrack', 'hollowed_rot_stump', 'tallow_pitch_jar', 'wicker_grain_hamper',
    'barnacle_amphora', 'peat_grub_mound',
  ];
  const mundaneClutter = [
    'barrel', 'crate', 'provision_trunk', 'reed_hamper', 'caravan_bale',
    'frost_supply_sled', 'waterlogged_cargo',
  ];
  const mundaneUnthemed = mundaneDoodads.every(k => doodadRuleOf(k).brittle?.loot?.miTheme === undefined)
    && mundaneClutter.every(id => MONSTERS[id]?.infrequentTheme === undefined);

  const rngMundane = mulberry32(0x445566);
  let sawOrb = 0, sawEssence = 0, sawGear = 0, sawRough = 0, sawPreformed = 0, sawStrayMi = 0;
  for (let i = 0; i < 800; i++) {
    for (const res of resolveLootTable('breakable_mundane', { ilvl: 18, rng: rngMundane })) {
      if (res.kind === 'orb') sawOrb++;
      else if (res.kind === 'essence') sawEssence++;
      else if (res.kind === 'item') {
        const mk = memoryKindOf(res.item);
        if (mk === 'rough') sawRough++;
        else if (mk === 'preformed') sawPreformed++;
        else {
          sawGear++;
          if ((ITEM_BASES[res.item.baseId]?.tags ?? []).some(t => t.startsWith('mi_'))) sawStrayMi++;
        }
      }
    }
  }
  const mundaneDistributionSound = mundaneUnthemed
    && sawOrb > 40 && sawEssence > 20 && sawGear > 8 && sawRough >= 1
    && sawPreformed === 0 && sawStrayMi === 0;

  // 7c. Power-emanating & faction-linked curios/strongboxes pull from all 9 MI themes
  // (5 shipped + 4 new biome-native: carven, verdant, rime, cinder) with 0 cross-leaks!
  const expectedThemes: [string, string][] = [
    ['ossuary_bone_stack', 'undead'],
    ['siege_gabion', 'bandit'],
    ['collapsed_shoring', 'goblin'],
    ['bog_wicker_effigy', 'gnoll'],
    ['sanguine_blister', 'abyssal'],
    ['singing_calcite_cluster', 'carven'],
    ['amber_resin_nodule', 'verdant'],
    ['rime_glazed_ewer', 'rime'],
    ['cracked_slag_crucible', 'cinder'],
  ];
  const rngThemed = mulberry32(0x778899);
  let allNineThemesMinted = true;
  for (const [kind, expectedTheme] of expectedThemes) {
    const lootSpec = doodadRuleOf(kind).brittle?.loot;
    if (!lootSpec || lootSpec.miTheme !== expectedTheme) { allNineThemesMinted = false; break; }
    let hits = 0, leaks = 0;
    for (let i = 0; i < 600; i++) {
      for (const res of resolveLootTable(lootSpec.table, { ilvl: 22, miTheme: lootSpec.miTheme, rng: rngThemed })) {
        if (res.kind !== 'item' || memoryKindOf(res.item) !== null) continue;
        const miTags = (ITEM_BASES[res.item.baseId]?.tags ?? []).filter(t => t.startsWith('mi_'));
        if (miTags.includes(`mi_${expectedTheme}`)) hits++;
        else if (miTags.length > 0) leaks++;
      }
    }
    if (hits === 0 || leaks > 0) allNineThemesMinted = false;
  }

  check(
    'unified leveled breakable loot lists & theme-gated Monster Infrequents: all 41 breakables/clutter unified, mundane human breakables mint 0 MIs, and all 9 faction/power MI themes mint cleanly',
    allBrittleUnified && allClutterUnified && mundaneDistributionSound && allNineThemesMinted,
    `brittle=${allBrittleUnified}, clutter=${allClutterUnified}, mundane=(orb:${sawOrb},ess:${sawEssence},gear:${sawGear},rough:${sawRough},mi:${sawStrayMi}), mi9=${allNineThemesMinted}`,
  );
}

if (failed > 0) {
  console.error(`\n${failed} breakables check(s) FAILED`);
  process.exit(1);
} else {
  console.log('\nALL BIOME BREAKABLES CHECKS PASSED');
}
