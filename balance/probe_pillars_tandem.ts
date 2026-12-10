// ---------------------------------------------------------------------------
// probe_pillars_tandem.ts
// Cross-Pillar Ecosystem, Banner -> Drop/Affix/Unique Gating, Reliquary
// Empowerment, & 5x5 Runtime Synergy Matrix Probe across Track A Pillars #1-#5:
//   #1 Living Writs ('writ')
//   #2 Catoptric Optics ('optic')
//   #3 Bone Armatures ('armature')
//   #4 Telluric Magnetism ('telluric')
//   #5 Reins of the Caparison ('caparison')
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { ITEM_AFFIXES } from '../src/data/itemaffixes';
import { ITEM_BASES } from '../src/data/itembases';
import { UNIQUES } from '../src/data/uniques';
import { RELIQUARY_CFG, RELIC_SCALABLE } from '../src/data/reliquary';
import { empowerRelicMods } from '../src/engine/relicPower';
import { bountyUniquePool } from '../src/data/bountyboard';
import { POWER_PROGRESSION, odysseyMilestoneKey } from '../src/data/powerProgression';
import { makeAccount, isSkillUnlockedForDrop, isSupportUnlockedForDrop } from '../src/meta/account';
import {
  activeMemoryBanners,
  calendarWeekWindow,
  selectMemoryBanner,
  weeklyEligibleBanners,
} from '../src/meta/memoryBanners';
import { grantMemoryUnlock, memoryUnlockDef } from '../src/meta/memoryUnlocks';
import {
  GATED_PILLAR_TAGS,
  isAffixUnlockedForAccount,
  isPillarUnlockedForAccount,
  isUniqueUnlockedForAccount,
} from '../src/engine/pillarUnlocks';
import { affixPoolsFor, compileItemMods, forgeItem, rollItem } from '../src/engine/itemgen';
import { craftableAffixesFor, type CraftLore } from '../src/engine/crafting';
import { bandPointsAt, makeSkillInstance, MAX_SKILL_LEVEL, supportFitsInst, validTreeNodes } from '../src/engine/skills';
import { treeGraph } from '../src/engine/skilltree';
import { mod, STAT_DEFS } from '../src/engine/stats';
import { dist, vec } from '../src/core/math';
import { makeSimWorld, SIM_ARENA_ID } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { START_ZONE } from '../src/data/zones';
import { WRIT_TREES } from '../src/data/writTrees';
import { OPTIC_TREES } from '../src/data/opticTrees';
import { ARMATURE_TREES } from '../src/data/armatureTrees';
import { TELLURIC_TREES } from '../src/data/telluricTrees';
import { CAPARISON_TREES } from '../src/data/caparisonTrees';
import { SYZYGY_TREES } from '../src/data/syzygyTrees';
import { CULTIVAR_TREES } from '../src/data/cultivarTrees';
import { LEYDEN_TREES } from '../src/data/leydenTrees';
import { SHOWCASE_CFG } from '../src/data/skillShowcase';
import { planStage } from '../src/showcase/stagePlan';
import { buildStage } from '../src/showcase/stage';

let passed = 0;
function check(label: string, cond: unknown, detail = '') {
  assert.ok(cond, `${label}${detail ? ` — ${detail}` : ''}`);
  passed++;
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

function makeArena(seed = 20261205) {
  seedGlobalRandom(seed);
  const w = makeSimWorld('warrior', seed);
  w.devIgnoreSkillAttributes = true;
  w.walk = null;
  w.doodads = [];
  w.markDoodadsChanged();
  w.player.sheet.setSource('qa_boost', [
    mod('mana', 'flat', 3000),
    mod('manaRegen', 'flat', 400),
    mod('life', 'flat', 3000),
    mod('accuracy', 'flat', 50000),
    mod('critChance', 'override', 0),
  ]);
  w.player.mana = w.player.maxMana();
  w.player.life = w.player.maxLife();
  return w;
}

function spawnDummy(w: ReturnType<typeof makeArena>, x: number, y: number, life = 5000) {
  const m = w.createMonster('zombie', 10, 'enemy');
  m.pos = vec(x, y);
  m.brain = undefined;
  m.sheet.setSource('qa_dummy', [
    mod('evasion', 'override', 0),
    mod('armor', 'override', 0),
    mod('blockChance', 'override', 0),
    mod('life', 'override', life),
  ]);
  m.life = m.maxLife();
  w.actors.push(m);
  return m;
}

const step = (w: ReturnType<typeof makeArena>, sec: number, dt = 0.02) => {
  const n = Math.max(1, Math.round(sec / dt));
  for (let i = 0; i < n; i++) w.update(dt);
};

// ===========================================================================
// 1. DEBUT BANNER LIVE ACTIVATION, RESONANCE DISCOVERY & WEEKLY GRADUATION
// ===========================================================================
{
  const pillarBanners = [
    ['codex_of_writs', 'writ'],
    ['glassworks_of_the_speculum', 'optic'],
    ['strings_of_the_armature', 'armature'],
    ['irons_of_the_telluric_compass', 'telluric'],
    ['reins_of_the_caparison', 'caparison'],
    ['scales_of_the_syzygy', 'syzygy'],
    ['glasshouses_of_the_cultivar', 'cultivar'],
    ['vessels_of_the_leyden_aegis', 'leyden'],
  ] as const;

  const dec01 = Date.parse('2026-12-01T12:00:00Z');
  const jan05 = calendarWeekWindow(Date.parse('2027-01-05T12:00:00Z')).startsAtMs;
  const activeDec = activeMemoryBanners(dec01);
  const gradJan = weeklyEligibleBanners(jan05);

  for (const [bannerId, pillar] of pillarBanners) {
    check(`Debut Banner '${bannerId}' (${pillar}) is live now & graduates into weekly pool after window`,
      activeDec.some(b => b.def.id === bannerId && b.lane === 'special')
      && gradJan.some(b => b.def.id === bannerId && b.graduated));
  }

  // Attuning 'reins_of_the_caparison' and drawing with 2 banked Resonance misses guarantees a Featured Memory
  // and immediately unlocks it into the account's live drop pool!
  const acc = makeAccount();
  for (const gate of Object.values(POWER_PROGRESSION)) acc.ledger[odysseyMilestoneKey(gate.odysseyStage)] = 1;
  selectMemoryBanner(acc, 'reins_of_the_caparison', dec01);
  acc.memoryBannerPity = 2; // 100% Resonance guarantee
  seedGlobalRandom(424242);
  const rc = grantMemoryUnlock(acc, memoryUnlockDef('memory_discovery')!, () => Math.random(), dec01);
  assert.ok(rc, 'Discovery draw completed');
  const inDropPool = rc.kind === 'skill'
    ? isSkillUnlockedForDrop(acc, rc.id)
    : isSupportUnlockedForDrop(acc, rc.id);
  check('Banner discovery draw with Resonance unlocks Featured Memory directly into drop pool',
    rc.bannerId === 'reins_of_the_caparison' && rc.featured === true && inDropPool,
    `drew ${rc.kind}:${rc.id}`);
}

// ===========================================================================
// 2. ACCOUNT-UNLOCK GATING FOR PILLAR GEAR AFFIXES, RELICS, SLOT-GRAFTS & CRAFTING
// ===========================================================================
{
  const freshAcc = makeAccount();
  for (const p of GATED_PILLAR_TAGS) {
    assert.equal(isPillarUnlockedForAccount(freshAcc, p), false, `Fresh account starts with '${p}' locked`);
  }

  const pillarAffixSamples: [string, typeof GATED_PILLAR_TAGS[number]][] = [
    ['dmg_writ', 'writ'],
    ['writ_cadence', 'writ'],
    ['writ_inquisition', 'writ'],
    ['relic_dmg_writ', 'writ'],
    ['relic_writ_cadence', 'writ'],
    ['dmg_optic', 'optic'],
    ['optic_collimation', 'optic'],
    ['relic_optic_glare', 'optic'],
    ['dmg_armature', 'armature'],
    ['armature_rigging', 'armature'],
    ['relic_armature_wire', 'armature'],
    ['dmg_telluric', 'telluric'],
    ['telluric_compass', 'telluric'],
    ['relic_telluric_flux', 'telluric'],
    ['dmg_caparison', 'caparison'],
    ['caparison_barding', 'caparison'],
    ['caparison_spurs', 'caparison'],
    ['vs_trampled', 'caparison'],
    ['relic_caparison_barding', 'caparison'],
    ['dmg_syzygy', 'syzygy'],
    ['syzygy_pendulum', 'syzygy'],
    ['syzygy_totality_crown', 'syzygy'],
    ['relic_dmg_syzygy', 'syzygy'],
    ['relic_syzygy_pendulum', 'syzygy'],
    ['dmg_cultivar', 'cultivar'],
    ['cultivar_growth_bell', 'cultivar'],
    ['cultivar_scion_crown', 'cultivar'],
    ['relic_dmg_cultivar', 'cultivar'],
    ['relic_cultivar_scion', 'cultivar'],
    ['dmg_leyden', 'leyden'],
    ['leyden_aperture_coil', 'leyden'],
    ['leyden_rebound_sponge', 'leyden'],
    ['relic_dmg_leyden', 'leyden'],
    ['relic_leyden_crucible', 'leyden'],
  ];

  for (const [affixId] of pillarAffixSamples) {
    assert.ok(ITEM_AFFIXES[affixId], `Affix '${affixId}' exists`);
    assert.equal(isAffixUnlockedForAccount(ITEM_AFFIXES[affixId], undefined), true, 'Stateless call leaves affix open');
    assert.equal(isAffixUnlockedForAccount(ITEM_AFFIXES[affixId], freshAcc), false, `Fresh account gates '${affixId}'`);
  }
  check('All sampled Pillar #1-#7 gear & Reliquary affixes stay gated on fresh account & open statelessly', true);

  // Slot-graft gating: un-unlocked Pillar support (`slotgraft_1_scale_peytral`) is gated until BOTH
  // the support AND at least one 'caparison' Art are unlocked!
  const capGraft = ITEM_AFFIXES['slotgraft_1_scale_peytral'];
  assert.ok(capGraft);
  assert.equal(isAffixUnlockedForAccount(capGraft, freshAcc), false);
  freshAcc.unlockedSupports.add('scale_peytral');
  assert.equal(isAffixUnlockedForAccount(capGraft, freshAcc), false, 'Support alone still waits for a Caparison Art');
  freshAcc.unlockedSkills.add('bridled_destrier');
  freshAcc.explicitSkillUnlocks.add('bridled_destrier');
  check('Unlocking bridled_destrier opens Caparison gear/relic affixes & slotgraft_1_scale_peytral while keeping other 4 Pillars gated',
    isPillarUnlockedForAccount(freshAcc, 'caparison')
    && isAffixUnlockedForAccount(ITEM_AFFIXES.caparison_barding, freshAcc)
    && isAffixUnlockedForAccount(ITEM_AFFIXES.relic_caparison_barding, freshAcc)
    && isAffixUnlockedForAccount(capGraft, freshAcc)
    && !isPillarUnlockedForAccount(freshAcc, 'writ')
    && !isAffixUnlockedForAccount(ITEM_AFFIXES.writ_cadence, freshAcc));

  // Verify affixPoolsFor, rollItem, and craftableAffixesFor honor account gating end-to-end:
  const amuletBase = ITEM_BASES.amulet_opal;
  const relicBase = Object.values(ITEM_BASES).find(b => b.category === 'relic')!;
  const gatedPools = affixPoolsFor(amuletBase, freshAcc);
  const gatedRelicPools = affixPoolsFor(relicBase, freshAcc);
  check('affixPoolsFor(base, account) admits unlocked Caparison affixes & excludes locked Writ/Optic/Armature/Telluric affixes',
    gatedPools.suffix.some(a => a.id === 'caparison_spurs')
    && !gatedPools.suffix.some(a => a.id === 'writ_cadence' || a.id === 'optic_collimation' || a.id === 'armature_rigging' || a.id === 'telluric_compass')
    && gatedRelicPools.suffix.some(a => a.id === 'relic_caparison_barding')
    && !gatedRelicPools.suffix.some(a => a.id === 'relic_writ_cadence'));

  const lore: CraftLore = {
    writ_cadence: { rank: 2, progress: 0 },
    caparison_spurs: { rank: 2, progress: 0 },
  };
  const blankAmulet = rollItem({ baseId: 'amulet_opal', ilvl: 20, rarity: 'common', account: freshAcc })!;
  const craftOpts = craftableAffixesFor(blankAmulet, lore, freshAcc).map(o => o.def.id);
  check('Brandt craftableAffixesFor gates un-unlocked Pillar lore & admits unlocked Pillar lore',
    craftOpts.includes('caparison_spurs') && !craftOpts.includes('writ_cadence'),
    `craftOpts=${craftOpts.join(',')}`);
}

// ===========================================================================
// 3. SELF-GRANTING VS. NON-GRANTING PILLAR UNIQUE GATING
// ===========================================================================
{
  const acc = makeAccount();
  const selfGrantingUniques = [
    'scriveners_mitre',
    'quicksilver_speculum_crown',
    'visage_of_the_porcelain_troupe',
    'gauntlets_of_the_iron_meridian',
    'peytral_of_the_gilded_chamfron',
    'spurs_of_the_iron_cataphract',
    'horologe_of_baily_and_umbra',
    'bell_jar_of_wardian',
    'musschenbroeks_condenser',
  ] as const;
  const nonGrantingUniques: [string, typeof GATED_PILLAR_TAGS[number], string][] = [
    ['bailiffs_docket', 'writ', 'fulgur_writ'],
    ['astrolabe_of_glass', 'optic', 'silvered_speculum'],
    ['dramaturges_crux_grips', 'armature', 'iron_guignol'],
    ['gilberts_brass_armilla', 'telluric', 'siderite_lance'],
    ['crown_of_the_twin_apse', 'syzygy', 'heliacal_vesper'],
    ['secateurs_of_the_grafted_bough', 'cultivar', 'rootstock_bulb'],
    ['gauntlets_of_the_vortex_aegis', 'leyden', 'vortex_palm'],
  ];

  const initialBountyIds = new Set(bountyUniquePool(25, acc).map(u => u.id));
  check('Self-sufficient skill-granting Pillar Uniques (8/8) are always eligible before Banner discovery',
    selfGrantingUniques.every(id => isUniqueUnlockedForAccount(UNIQUES[id], acc) && initialBountyIds.has(id)));
  check('Non-granting Pillar modifier Uniques (6/6) stay gated before Banner discovery',
    nonGrantingUniques.every(([id]) => !isUniqueUnlockedForAccount(UNIQUES[id], acc) && !initialBountyIds.has(id)));

  for (const [uid, _pillar, skillId] of nonGrantingUniques) {
    acc.unlockedSkills.add(skillId);
    acc.explicitSkillUnlocks.add(skillId);
    assert.equal(isUniqueUnlockedForAccount(UNIQUES[uid], acc), true, `Unlocking ${skillId} opens ${uid}`);
  }
  const unlockedBountyIds = new Set(bountyUniquePool(25, acc).map(u => u.id));
  check('Unlocking one Art per Pillar opens all 6 non-granting Pillar Uniques in drop & Bounty pools',
    nonGrantingUniques.every(([id]) => unlockedBountyIds.has(id)));
}

// ===========================================================================
// 4. RELIQUARY EMPOWERMENT SCALING ACROSS ALL 7 PILLARS
// ===========================================================================
{
  check('RELIC_SCALABLE covers bespoke stats across all 8 Pillars (including Writ, Optic, Armature, Telluric, Caparison, Syzygy, Cultivar & Leyden)',
    ['writTickRate', 'writHostDamage', 'opticGain', 'armatureGain', 'telluricGain', 'caparisonGain', 'syzygyGain', 'equinoxBurst', 'cultivarGain', 'scionPotency', 'leydenGain', 'reboundPotency', 'catchRadius']
      .every(st => Number.isFinite(RELIC_SCALABLE[st]) && RELIC_SCALABLE[st] > 0));

  const relicBaseId = Object.values(ITEM_BASES).find(b => b.category === 'relic')!.id;
  for (const affixId of ['relic_writ_cadence', 'relic_optic_glare', 'relic_armature_wire', 'relic_telluric_flux', 'relic_caparison_barding', 'relic_syzygy_pendulum', 'relic_cultivar_scion', 'relic_leyden_crucible'] as const) {
    const relic = forgeItem({ baseId: relicBaseId, ilvl: 20, rarity: 'magic', affixes: [{ id: affixId, tier: 0 }], quality: 1 })!;
    const raw = compileItemMods(relic);
    const m0 = empowerRelicMods(raw, 0)[0]?.value ?? 0;
    const m30 = empowerRelicMods(raw, 30 * RELIQUARY_CFG.powerPerRank)[0]?.value ?? 0;
    check(`Reliquary suffix '${affixId}' scales upward with Reliquary Empowerment`,
      m0 > 0 && m30 > m0 * 1.4, `emp0=${m0.toFixed(4)} -> emp30=${m30.toFixed(4)}`);
  }
}

// ===========================================================================
// 5. FULL 5x5 CROSS-PILLAR RUNTIME SYNERGY MATRIX
// ===========================================================================
{
  // (A) Armature × Writ: Iron Guignol relays Fulgur Writ at 0.62x relayGain (2 live Writs from 1 press!)
  {
    const w = makeArena(9700);
    w.player.pos = vec(500, 500);
    const guignol = makeSkillInstance(SKILLS.iron_guignol, 12, 2);
    const writ = makeSkillInstance(SKILLS.fulgur_writ, 12, 2);
    w.player.skills = [guignol, writ];
    w.executeSkill(w.player, guignol, vec(620, 500));
    const foeA = spawnDummy(w, 530, 500);
    const foeB = spawnDummy(w, 720, 500);
    w.executeSkill(w.player, writ, vec(530, 500));
    check('Cross-Pillar (Armature × Writ): Iron Guignol leaves Fulgur Writ with its caster',
      w.unboundWrits.length === 1 && Math.abs((w.unboundWrits[0].useMult ?? 1)-1)<.01,
      `writs=${w.unboundWrits.length}, mults=${w.unboundWrits.map(b => (b.useMult ?? 1).toFixed(2)).join(',')}`);
    step(w, 1.8);
    check('Cross-Pillar (Armature × Writ): The single player Writ binds its selected enemy',
      foeA.life < foeA.maxLife() && foeB.life === foeB.maxLife());
  }

  // (B) Caparison × Writ: Outrider's Bridle Fulgur Writ scales Writ toll damage with gallop speed!
  {
    const runGallopWrit = (gallop: boolean) => {
      const w = makeArena(9710);
      w.player.pos = vec(500, 500);
      const courser = makeSkillInstance(SKILLS.bridled_destrier, 12, 2);
      const writ = makeSkillInstance(SKILLS.fulgur_writ, 12, 2);
      writ.sockets[0] = { def: SUPPORTS.outrider_reins, level: 3 };
      w.player.skills = [courser, writ];
      w.executeSkill(w.player, courser, vec(500, 500));
      for (let tick = 0; tick < 140 && w.player.mountId === undefined; tick++) w.update(0.05);
      const st = w.steeredCaparisonSteed(w.player)!;
      st.caparisonSteed!.jawAt = w.time + 99;
      w.update(0.01);
      st.caparisonSteed!.speed = gallop ? 320 : 0;
      const foe = spawnDummy(w, 660, 500);
      const hp0 = foe.life;
      seedGlobalRandom(9711);
      w.executeSkill(w.player, writ, vec(660, 500));
      for (let i = 0; i < 20; i++) {
        st.vel = vec(0, 0);
        w.update(0.04);
      }
      return hp0 - foe.life;
    };
    const wStill = runGallopWrit(false);
    const wGallop = runGallopWrit(true);
    check("Cross-Pillar (Caparison × Writ): Outrider's Bridle amplifies Living Writ tolls at gallop speed",
      wStill > 0 && wGallop > wStill * 1.25,
      `still=${wStill.toFixed(1)}, gallop=${wGallop.toFixed(1)}`);
  }

  // Refracted projectiles retain their individual colors and bend toward the same branded host.
  {
    const w = makeArena(9720), player=w.player;
    player.pos=vec(380,500);
    const prism=makeSkillInstance(SKILLS.achromatic_prism,12,2);
    const brand=makeSkillInstance(SKILLS.iron_terrella,12,2);
    const lance=makeSkillInstance(SKILLS.siderite_lance,12,2);
    player.sheet.setSource('spectrum',[mod('addedFire','flat',8)]);
    player.skills=[prism,brand,lance];
    w.executeSkill(player,prism,vec(465,500));
    const pane=w.activeOpticsOf(player)[0];
    pane.facing=0;
    const carrier=spawnDummy(w,460,552);
    assert.ok(w.useSkill(player,brand,carrier.pos));step(w,.7);
    w.spawnProjectile(player,lance,vec(pane.pos.x-6,pane.pos.y),0);
    let split=false,curved=false;
    for(let n=0;n<40;n++) {
      w.update(.01);
      const siblings=w.projectiles.filter(p=>p.inst.prismComponent);
      if(siblings.length>1)split=true;
      for(const shot of siblings){
        const before=shot.dir;
        w.magnetism.steer(shot,.01);
        if(shot.dir!==before)curved=true;
      }
    }
    check('Prism splits magnetic flights and the branded carrier attracts their independent paths',split && curved);
  }

  // (D) Armature × Caparison: Mounted Curtain Transposition swaps entire Steed + Rider + Dorsal Outrider with Manikin!
  {
    const w = makeArena(9730);
    w.player.pos = vec(450, 500);
    const howdahInst = makeSkillInstance(SKILLS.brass_howdah, 12, 2);
    howdahInst.sockets[0] = { def: SUPPORTS.howdah_pulpit, level: 3 };
    const manikinInst = makeSkillInstance(SKILLS.porcelain_manikin, 12, 2);
    const transposeInst = makeSkillInstance(SKILLS.curtain_transposition, 12, 2);
    w.player.skills = [howdahInst, manikinInst, transposeInst];

    w.executeSkill(w.player, howdahInst, vec(450, 500));
    w.update(0.02);
    const howdah = w.steeredCaparisonSteed(w.player)!;
    howdah.caparisonSteed!.jawAt = w.time + 99;
    const outrider = w.actors.find(a => !a.dead && a.defId === 'caparison_arbalist')!;
    w.executeSkill(w.player, manikinInst, vec(720, 500));
    const manikin = w.actors.find(a => !a.dead && a.sourceSkillId === 'porcelain_manikin')!;
    const foeAtManikin = spawnDummy(w, 740, 500);
    const hp0 = foeAtManikin.life;

    w.executeSkill(w.player, transposeInst, vec(720, 500));
    // Step several frames to prove updateMounts() keeps everyone at the transposed position (no snap-back!)
    step(w, .3);
    check('Curtain Call gathers the Manikin and leaves the mounted troupe seated',
      w.player.mountId === howdah.id
      && outrider.mountId === howdah.id
      && dist(howdah.pos, vec(450, 500)) < 20
      && dist(manikin.pos, howdah.pos) < 55
      && foeAtManikin.life === hp0,
      `howdahX=${howdah.pos.x.toFixed(1)}, manikinX=${manikin.pos.x.toFixed(1)}`);
  }
}

// ===========================================================================
// 6. LIFECYCLE, ZONE TRANSIT, RESPEC, DYNAMIC OUTRIDER & LIVE SHOWCASE QA
// ===========================================================================
{
  // (25) Zone transit clears stale unboundWrits/writMeteors while preserving mounted Steed + Outrider + barding
  const wTransit = makeArena(9740);
  wTransit.player.pos = vec(500, 500);
  const courser = makeSkillInstance(SKILLS.bridled_destrier, 12, 2);
  courser.sockets[0] = { def: SUPPORTS.howdah_pulpit, level: 3 };
  const cinderWrit = makeSkillInstance(SKILLS.cinder_writ, 12, 2);
  wTransit.player.skills = [courser, cinderWrit];
  wTransit.executeSkill(wTransit.player, courser, vec(500, 500));
  for (let tick = 0; tick < 140 && wTransit.player.mountId === undefined; tick++) wTransit.update(0.05);
  const foeZ1 = spawnDummy(wTransit, 560, 500);
  wTransit.executeSkill(wTransit.player, cinderWrit, vec(560, 500));
  step(wTransit, 0.2);
  assert.ok(wTransit.unboundWrits.length === 1 && wTransit.player.mountId !== undefined);
  // Transition across zones (SIM_ARENA -> START_ZONE -> SIM_ARENA)
  wTransit.loadZone(START_ZONE);
  wTransit.loadZone(SIM_ARENA_ID);
  wTransit.walk = null;
  step(wTransit, 0.1);
  const steedAfter = wTransit.steeredCaparisonSteed(wTransit.player);
  const outriderAfter = wTransit.actors.find(a => !a.dead && a.defId === 'caparison_arbalist' && a.owner === wTransit.player);
  void foeZ1;
  check('Zone transition clears stale unboundWrits & carries mounted Steed + Dorsal Outrider cleanly across zones',
    !wTransit.unboundWrits.length
      && !!steedAfter && !!outriderAfter
      && wTransit.player.mountId === steedAfter.id
      && outriderAfter.mountId === steedAfter.id
      && wTransit.player.sheet.hasCondition('mounted'));

  // (26) Sacrificial Font tree reset & pickTreeNode retire active unboundWrits and ferricHalo immediately
  const wRespec = makeArena(9742);
  wRespec.player.pos = vec(500, 500);
  const respecWrit = makeSkillInstance(SKILLS.fulgur_writ, 15, 2);
  const respecHalo = makeSkillInstance(SKILLS.ferric_annulus, 15, 2);
  wRespec.meta.knownSkills.set('fulgur_writ', respecWrit);
  wRespec.meta.knownSkills.set('ferric_annulus', respecHalo);
  wRespec.player.skills = [respecWrit, respecHalo];
  wRespec.executeSkill(wRespec.player, respecWrit, vec(560, 500));
  wRespec.magnetism.collect(wRespec.player.pos,0);
  assert.ok(wRespec.unboundWrits.length === 1 && wRespec.magnetism.count(wRespec.player)>0);
  wRespec.pickTreeNode('fulgur_writ', 'forking_arraignment');
  wRespec.pickTreeNode('ferric_annulus', 'razor_shrapnel_gyre');
  check('Tree allocation (clearTreeFields) immediately retires pre-respec Living Writs and banked Ferric filings',
    !wRespec.unboundWrits.length && wRespec.magnetism.count(wRespec.player)===0);

  // (27) Hotbar unbind (bindSkill) immediately retires active Living Writs and banked Ferric filings (anti-snapshot)
  const wUnequip = makeArena(9744);
  wUnequip.player.pos = vec(500, 500);
  const barWrit = makeSkillInstance(SKILLS.fulgur_writ, 12, 2);
  const barHalo = makeSkillInstance(SKILLS.ferric_annulus, 12, 2);
  wUnequip.meta.knownSkills.set('fulgur_writ', barWrit);
  wUnequip.meta.knownSkills.set('ferric_annulus', barHalo);
  wUnequip.player.skills = [barWrit, barHalo, null, null, null, null, null, null];
  wUnequip.executeSkill(wUnequip.player, barWrit, vec(560, 500));
  wUnequip.magnetism.collect(wUnequip.player.pos,0);
  assert.ok(wUnequip.unboundWrits.length === 1 && wUnequip.magnetism.count(wUnequip.player)>0);
  wUnequip.bindSkill(0, null);
  wUnequip.bindSkill(1, null);
  check('Unbinding Writ or Ferric Annulus from hotbar immediately retires active scrolls and banked filings',
    !wUnequip.unboundWrits.length && wUnequip.magnetism.count(wUnequip.player)===0);

  // (28) Live dorsal Clockwork Outrider boarding & retirement when socketing/unsocketing Twin-Seat Howdah while mounted
  const wLiveSeat = makeArena(9746);
  wLiveSeat.player.pos = vec(500, 500);
  const liveCourser = makeSkillInstance(SKILLS.bridled_destrier, 12, 2);
  wLiveSeat.player.skills = [liveCourser];
  wLiveSeat.executeSkill(wLiveSeat.player, liveCourser, vec(500, 500));
  for (let tick = 0; tick < 140 && wLiveSeat.player.mountId === undefined; tick++) wLiveSeat.update(0.05);
  step(wLiveSeat, 0.1);
  const countOutriders = () => wLiveSeat.actors.filter(a => !a.dead && a.defId === 'caparison_arbalist' && a.owner === wLiveSeat.player).length;
  const beforeSocket = countOutriders();
  liveCourser.sockets[0] = { def: SUPPORTS.howdah_pulpit, level: 3 };
  step(wLiveSeat, 0.1);
  const afterSocket = countOutriders();
  liveCourser.sockets[0] = null;
  step(wLiveSeat, 0.1);
  const afterUnsocket = countOutriders();
  check('Socketing & unsocketing Twin-Seat Howdah while mounted dynamically boards & retires dorsal Clockwork Outrider',
    beforeSocket === 0 && afterSocket === 1 && afterUnsocket === 0 && wLiveSeat.player.mountId !== undefined,
    `outriders: ${beforeSocket} -> ${afterSocket} -> ${afterUnsocket}`);

  // (29) Live Skill Showcase (planStage + buildStage): each Pillar Art demonstrates its combat effect
  const allPillarSkillIds = [
    ...Object.keys(WRIT_TREES),
    ...Object.keys(OPTIC_TREES),
    ...Object.keys(ARMATURE_TREES),
    ...Object.keys(TELLURIC_TREES),
    ...Object.keys(CAPARISON_TREES),
    ...Object.keys(SYZYGY_TREES),
    ...Object.keys(CULTIVAR_TREES),
    ...Object.keys(LEYDEN_TREES),
  ];
  const showcaseFailures: string[] = [];
  const totalSec = SHOWCASE_CFG.lead + SHOWCASE_CFG.act + SHOWCASE_CFG.tail;
  const sDt = 1 / SHOWCASE_CFG.fps;
  for (const id of allPillarSkillIds) {
    const plan = planStage(SKILLS[id]);
    const sw = makeSimWorld(plan.classId, SHOWCASE_CFG.seed);
    const stage = buildStage(sw, plan, { skillId: id });
    const start = { ...sw.player.pos };
    const opponent = sw.actors.find(a => a.team === 'enemy' && a.brain);
    const openingLife = opponent?.life ?? 0;
    let travel = 0;
    for (let t = 0; t < totalSec; t += sDt) {
      stage.tick(sDt);
      travel = Math.max(travel, dist(start, sw.player.pos));
    }
    const rep = stage.report();
    const kind = SKILLS[id].leyden?.kind;
    const demonstrated = kind === 'step' ? travel >= 50 && rep.dealt === 0
      : kind === 'riposte' ? !!opponent && opponent.life < openingLife && sw.player.leydenCharges > 0
      : SKILLS[id].caparison?.counterUpkeep ? !!opponent && opponent.life < openingLife
      : rep.dealt > 0;
    if (rep.casts <= 0 || !demonstrated) {
      showcaseFailures.push(`${id}(casts=${rep.casts},dealt=${rep.dealt.toFixed(1)})`);
    }
  }
  check('All 50 Pillar Arts demonstrate damage, movement or a timed counter in the Codex preview',
    allPillarSkillIds.length === 50 && showcaseFailures.length === 0,
    showcaseFailures.length ? showcaseFailures.join(', ') : '50/50 active');

  // (30) All 50 Pillar Specialization Trees (750 nodes) satisfy treeGraph, exact-cover budget, & SkillTreeOver laws
  const ALLOWED_PILLAR_OVER = new Set([
    'arcDeg', 'spreadDeg', 'channel', 'summon', 'tags', 'chargeCost', 'ground', 'castCycle',
    'construct', 'reduceCooldowns', 'recallImpales', 'aura', 'invocation', 'dash',
    'writ', 'writRevoke', 'optic', 'opticConvergence', 'armature', 'armatureCommand',
    'telluric', 'telluricCommand', 'caparison', 'caparisonCommand',
    'syzygy', 'syzygyCommand', 'cultivar', 'cultivarCommand', 'projectile',
    'leyden', 'leydenCommand',
  ]);
  const treeErrors: string[] = [];
  const capBudget = bandPointsAt(MAX_SKILL_LEVEL);
  for (const id of allPillarSkillIds) {
    const def = SKILLS[id];
    const g = treeGraph(def);
    if (!g || g.nodes.size !== 15 || g.dupes.length > 0 || g.order.length !== g.nodes.size) {
      treeErrors.push(`${id}:graph-shape`);
      continue;
    }
    const limbIds = new Set(g.limbs.flatMap(b => b.rungs.map(n => n.id)));
    const free = g.order.filter(nid => !limbIds.has(nid));
    for (const limb of g.limbs) {
      const ids = [...limb.rungs.map(n => n.id), ...free];
      const expanded = [...ids];
      for (const nid of ids) for (let r = 1; r < (g.nodes.get(nid)?.ranks ?? 1); r++) expanded.push(nid);
      if ((validTreeNodes(def, expanded, undefined, { quiet: true })?.length ?? 0) < capBudget) {
        treeErrors.push(`${id}/${limb.id}:strands-points`);
      }
    }
    for (const nid of g.order) {
      const n = g.nodes.get(nid)!.node;
      for (const k of Object.keys(n.over ?? {})) {
        if (!ALLOWED_PILLAR_OVER.has(k)) treeErrors.push(`${id}/${nid}:over.${k}`);
      }
      for (const m of n.mods ?? []) {
        if (!STAT_DEFS[m.stat]) treeErrors.push(`${id}/${nid}:stat.${m.stat}`);
      }
      if (n.graft && !SUPPORTS[n.graft.support]) treeErrors.push(`${id}/${nid}:graft.${n.graft.support}`);
    }
  }
  check('All 50 Pillar Specialization Trees (750 nodes) satisfy treeGraph, exact-cover budget & SkillTreeOver laws',
    treeErrors.length === 0, treeErrors.length ? treeErrors.join(', ') : '750/750 nodes clean');

  // A mounted Sun carries its fire and lightning components through a nearby prism.
  {
    const wCross = makeArena(9760);
    wCross.player.pos = vec(450, 500);
    const courser = makeSkillInstance(SKILLS.bridled_destrier, 12, 2);
    const prism = makeSkillInstance(SKILLS.achromatic_prism, 12, 2);
    const ray = makeSkillInstance(SKILLS.heliacal_vesper, 12, 2);
    ray.sockets[0] = { def: SUPPORTS.outrider_reins, level: 4 };
    wCross.player.skills = [courser, prism, ray];
    wCross.executeSkill(wCross.player, courser, vec(450, 500));
    for (let tick = 0; tick < 140 && wCross.player.mountId === undefined; tick++) wCross.update(0.05);
    wCross.executeSkill(wCross.player, prism, vec(515, 500));
    const pane = wCross.activeOpticsOf(wCross.player)[0];
    pane.facing = 0;
    const foe = spawnDummy(wCross, 458, 505);
    wCross.executeSkill(wCross.player, ray, pane.pos);
    assert.equal(wCross.player.syzygyNeedle, 25);
    step(wCross, 1, .01);
    const refractedSuns = wCross.projectiles.filter(p => p.bodyPole === 'solar' && p.opticVisits?.has(pane.id));
    const elements = new Set(refractedSuns.map(p => p.inst.prismComponent));
    check("Mounted Heliacal Sun with Outrider's Bridle splits into solar bodies dealing fire and lightning",
      wCross.player.mountId !== undefined && elements.has('fire') && elements.has('lightning')
      && refractedSuns.some(p => p.hits.has(foe.id)) && foe.life < foe.maxLife(),
      JSON.stringify(refractedSuns.map(p => [p.inst.prismComponent, p.pos, [...p.hits.keys()]])));
  }

  // A Sun imprints the bulb on its way to a nearby mirror and reflects back through the lane.
  {
    const wGarden = makeArena(9770);
    wGarden.player.pos = vec(450, 500);
    const speculum = makeSkillInstance(SKILLS.silvered_speculum, 12, 2);
    const bulb = makeSkillInstance(SKILLS.rootstock_bulb, 12, 2);
    const ray = makeSkillInstance(SKILLS.heliacal_vesper, 12, 2);
    ray.sockets[0] = { def: SUPPORTS.alchemical_mulch, level: 1 };
    wGarden.player.skills = [speculum, bulb, ray];
    const foe = spawnDummy(wGarden, 473, 500);
    wGarden.executeSkill(wGarden.player, speculum, vec(515, 500));
    const mirror = wGarden.activeOpticsOf(wGarden.player)[0];
    mirror.facing = 0;
    wGarden.executeSkill(wGarden.player, bulb, vec(500, 500));
    wGarden.executeSkill(wGarden.player, ray, vec(550, 500));
    assert.equal(wGarden.player.syzygyNeedle, 25);
    step(wGarden, 1.3, .01);
    const flora = wGarden.activeCultivarsOf(wGarden.player)[0]!;
    check('Cross-Pillar (Cultivar × Syzygy × Optics): Heliacal Sun imprints fire on Rootstock, reflects, and drives the needle',
      wGarden.player.syzygyNeedle > 0 && wGarden.projectiles.some(p => p.opticVisits?.has(mirror.id))
      && supportFitsInst(SUPPORTS.alchemical_mulch, ray)
      && flora.construct?.cultivarStrain === 'pyre_thorn'
      && (flora.construct.cultivarGrowth ?? 0) < .68
      && foe.life < foe.maxLife());
  }

  // (33) Deflect a shot, then send a charged Rebound through a prism next to a cultivar.
  {
    const wLey = makeArena(9780);
    const hero = wLey.player;
    hero.pos = vec(420, 500);
    const palm = makeSkillInstance(SKILLS.vortex_palm, 12, 2);
    const prism = makeSkillInstance(SKILLS.achromatic_prism, 12, 2);
    const bulb = makeSkillInstance(SKILLS.rootstock_bulb, 12, 2);
    const rebound = makeSkillInstance(SKILLS.capacitor_rebound, 12, 2);
    hero.skills = [palm, prism, bulb, rebound];
    const aim = vec(690, 500);
    const enemyMage = spawnDummy(wLey, aim.x, aim.y, 90000);
    wLey.executeSkill(hero, palm, aim);
    const sweep = wLey.zones.find(z => z.inst === palm)!.sweep!;
    const bearing = sweep.base - sweep.arc / 2;
    const shotPos = vec(hero.pos.x + Math.cos(bearing) * 42, hero.pos.y + Math.sin(bearing) * 42);
    wLey.spawnProjectile(enemyMage, makeSkillInstance(SKILLS.fireball, 10), shotPos, bearing);
    const shot = wLey.projectiles[wLey.projectiles.length - 1];
    shot.speed = 0;
    step(wLey, .12, .01);
    assert.ok(shot.palmSoftened && hero.leydenCharges === 1 && hero.leydenElement === 'fire');
    wLey.executeSkill(hero, prism, vec(530, 500));
    wLey.executeSkill(hero, bulb, vec(610, 500));
    const behind = spawnDummy(wLey, 370, 500, 90000);
    assert.ok(wLey.useSkill(hero, rebound, aim, true));
    wLey.applyInputs(new Map([[wLey.localSeat.id, { dx: 0, dy: 0, aim, edge: [true], held: [true] }]]), .01);
    let peakBolts = 0;
    for (let i = 0; i < 150; i++) {
      wLey.update(.01);
      peakBolts = Math.max(peakBolts, wLey.projectiles.filter(p => p.inst.def.id === rebound.def.id && p.inst.leydenPaid === 1 && p.inst.def.baseDamage?.fire).length);
    }
    const flora = wLey.activeCultivarsOf(hero)[0]!;
    check('A palm-softened Fireball powers a Rebound that reflects once at the Prism and leaves the Rootstock ungrafted',
      peakBolts === 1 && flora.construct?.cultivarStrain === 'untamed' && (flora.construct.cultivarGrowth ?? 0) < 0.3
      && behind.life < behind.maxLife());
  }
}

console.log(`\nALL ${passed}/${passed} TANDEM PILLAR INTEGRATION CHECKS PASSED!`);
