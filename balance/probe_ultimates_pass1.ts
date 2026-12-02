// ---------------------------------------------------------------------------
// ONE-OFF PROBE — ULTIMATE ARTS PASS 1 & 19 BINARY MUTATOR TREES
//
// Verifies end-to-end on the real engine:
//   1. Census & Cover Law: all 24 marked Ultimates carry Awakening trees; all
//      19 binary mutator trees (7 legacy + 12 Pass 1) field 15 nodes (2
//      exclusive keystone limbs + 4-rank empowermentPassive) with zero boot
//      validation warnings on our skills/trees/vessels.
//   2. Legacy Ultimate Mutator Seams:
//      - Hundred Partings: Single-Thread Execution cycles all 14 cuts onto a
//        lone boss; Suspended Verdict banks cuts on a fuse & frees team.
//      - Hollow Star: Wandering Singularity follows the caster & suppresses
//        Collapse; Binary Supernova compresses implosion & fires early Collapse.
//      - Woken Hollow: Solar Archon & Ravenous Husk vessels + eyecatch avatar
//        override matching the chosen vessel.
//      - Last Rites: Blood Martyr lifts the <50% life gate and pays 30% life.
//      - Stormcrown: Eye of the Tempest disables indiscriminate sky self-harm.
//   3. All 12 Pass 1 Ultimate Arts & Mutator Trunks:
//      - Zenith Cataclysm (native Overcharge + Hyper-Spark vs World-Breaker)
//      - Glass Cathedral (frameBounce + Sealed Horizon vs Unsealed Shatterpane)
//      - Sovereign Meteor (Carom + Sealed Crucible vs Unbound Starfall)
//      - Crimson Deluge (DamagePool + Ruptured Chalice burst vs Walking Pestilence vent)
//      - Court of Ashes (Fuse + triple Ailment Rupture + Summary Execution)
//      - Forest of Iron (Impale storm + Great Wrench recallImpales followUp)
//      - Tectonic Verdict (Closing fissure + AoE poiseReap on broken targets)
//      - Ossuary Apotheosis (Channeled Amalgam into Leviathan vs Choir Seraph)
//      - Brood Eclipse (Owned Lite-swarm pour + Sanguine Locusts conversion)
//      - Martyr's Ledger (Iron Ward pain storage + room Taunt)
//      - Supreme Indictment (Sovereign Writ + Grand Foreclosure writRevoke)
//      - Grand Orrery (Dual Optic Convergence + Bone Armature choreography)
// Run: npx tsx balance/probe_ultimates_pass1.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { vec } from '../src/core/math';
import type { World } from '../src/engine/world';
import type { Actor } from '../src/engine/actor';
import { ULT_QA } from '../src/engine/ultimates';
import {
  essenceTierForLevel, instanceAmalgam, instanceChrono, instanceDelivery, instanceFollowUps,
  instanceFuse, instanceGates, instanceOvercharge, instancePoiseReap,
  instancePool, makeSkillInstance, type SkillInstance,
} from '../src/engine/skills';
import { treeGraph } from '../src/engine/skilltree';
import { previewSkill } from '../src/engine/skillPreview';
import { mechanicTopic, skillMechanics } from '../src/meta/mechanics';
import { ATTRIBUTE_IDS, mod } from '../src/engine/stats';
import { SKILLS } from '../src/data/skills';
import { ULTIMATE_TREES } from '../src/data/ultimateTrees';
import { validateContent } from '../src/data/validate';

let failed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};

bootSimEngine();
ULT_QA.active = false;

const DT = 1 / 60;
const step = (w: World, n = 1): void => { for (let i = 0; i < n; i++) w.update(DT); };
const secs = (s: number): number => Math.ceil(s / DT);
const feed = (a: Actor): void => {
  a.sheet.setBase('mana', 800);
  a.sheet.setBase('life', 1200);
  a.sheet.setBase('accuracy', 8000);
  a.fillResources();
};
const spawn = (w: World, id: string, lv: number, x: number, y: number, life = 6000): Actor => {
  const m = w.createMonster(id, lv, 'enemy');
  m.pos = vec(x, y);
  m.sheet.setBase('life', life);
  m.sheet.setBase('moveSpeed', 0);
  m.fillResources();
  w.actors.push(m);
  return m;
};
const slotIn = (a: Actor, inst: SkillInstance, slot = 0): SkillInstance => {
  a.skills[slot] = inst;
  return inst;
};

// ------------------------------------------------ 1. Census & Boot Validation
{
  const warnings: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')); };
  try { validateContent(); } finally { console.warn = origWarn; }
  const ourIds = Object.keys(ULTIMATE_TREES);
  const ourWarnings = warnings.filter(msg =>
    ourIds.some(id => msg.includes(id))
    || msg.includes('ult_solar_archon')
    || msg.includes('ult_ravenous_husk')
    || msg.includes('ult_ossuary_leviathan')
    || msg.includes('ult_choir_seraph'));
  check('validation: zero boot warnings on all 19 Ultimate trees, skills, and vessels',
    ourWarnings.length === 0, ourWarnings.join(' | '));

  const marked = Object.values(SKILLS).filter(d => d.ultimate);
  check('census: catalog fields 24 marked Ultimate Arts, all wearing Awakening trees',
    marked.length >= 24 && marked.every(d => !!d.tree),
    `${marked.length} marked`);

  for (const id of ourIds) {
    const def = SKILLS[id];
    const g = def ? treeGraph(def) : undefined;
    check(`tree graph: ${id} has 15 nodes, 2 exclusive limbs, and 4-rank passive`,
      !!g && g.nodes.size === 15 && g.limbs.length === 2
      && [...g.nodes.values()].some(n => n.node.empowermentPassive && n.ranks === 4));
  }
}

// ------------------------------------------------ 2. Legacy Tree Mutators
{
  // Hundred Partings — Single-Thread Execution vs Suspended Verdict
  seedGlobalRandom(101);
  const w = makeSimWorld('rogue', 101);
  const p = w.player; feed(p);
  const boss = spawn(w, 'zombie', 5, p.pos.x + 220, p.pos.y, 12000);
  const bossMax = boss.life;

  const plain = makeSkillInstance(SKILLS.hundred_partings, 20, 2);
  w.useSkill(p, plain, vec(boss.pos.x, boss.pos.y));
  step(w, secs(2.2));
  const plainLoss = bossMax - boss.life;

  boss.life = bossMax; p.cooldowns.clear(); feed(p);
  seedGlobalRandom(101);
  const cycled = makeSkillInstance(SKILLS.hundred_partings, 20, 2);
  cycled.treeNodes = ['hp_single_thread'];
  w.useSkill(p, cycled, vec(boss.pos.x, boss.pos.y));
  step(w, secs(2.2));
  const cycledLoss = bossMax - boss.life;
  check('hundred_partings: Single-Thread Execution concentrates significantly more cuts onto a lone boss',
    cycledLoss > plainLoss * 1.4, `plain ${plainLoss.toFixed(0)} vs cycled ${cycledLoss.toFixed(0)}`);

  const suspended = makeSkillInstance(SKILLS.hundred_partings, 20, 2);
  suspended.treeNodes = ['hp_suspended_verdict'];
  check('hundred_partings: Suspended Verdict grants team-exempt chrono and delayed fuse',
    instanceChrono(suspended)?.exempt === 'team' && (instanceFuse(suspended)?.delay ?? 0) > 1.5);
}

{
  // Hollow Star — Wandering Singularity vs Binary Supernova
  const w = makeSimWorld('magician', 103);
  const p = w.player; feed(p);
  const wander = makeSkillInstance(SKILLS.hollow_star, 20, 2);
  wander.treeNodes = ['hs_wandering_horizon'];
  const wd = instanceDelivery(wander);
  check('hollow_star: Wandering Singularity follows caster, projects domain, and suppresses Collapse',
    wd.type === 'ground' && wd.follow === true && !!wd.domain && instanceFollowUps(wander).length === 0);

  const binary = makeSkillInstance(SKILLS.hollow_star, 20, 2);
  binary.treeNodes = ['hs_binary_supernova', 'hs_twin_collapse'];
  check('hollow_star: Binary Supernova + Echoing Collapse queues twin rapid collapses',
    instanceFollowUps(binary).length === 2 && instanceFollowUps(binary).some(f => f.delay === 1.35));
}

{
  // Woken Hollow — Solar Archon & Eyecatch Avatar Override
  seedGlobalRandom(107);
  const w = makeSimWorld('cleric', 107);
  const p = w.player; feed(p);
  const seat = w.seats[0];
  const archon = makeSkillInstance(SKILLS.woken_hollow, 20, 2);
  archon.treeNodes = ['wh_solar_archon'];
  check('woken_hollow: Solar Archon cast accepted', w.useSkill(p, archon, vec(p.pos.x, p.pos.y)));
  step(w, secs(0.6));
  check('woken_hollow: seat transforms into ult_solar_archon and eyecatch wears matching avatar',
    seat.actor.defId === 'ult_solar_archon' && w.eyecatch?.avatarDefId === 'ult_solar_archon');
}

{
  // Last Rites — Blood Martyr lifts <50% life gate and pays 30% current life
  seedGlobalRandom(109);
  const w = makeSimWorld('warrior', 109);
  const p = w.player; feed(p);
  const rites = makeSkillInstance(SKILLS.last_rites, 20, 2);
  rites.treeNodes = ['lr_blood_martyr'];
  check('last_rites: Blood Martyr lifts the low-life gate', instanceGates(rites).length === 0);
  const fullLife = p.life;
  const cost = p.skillCost(rites);
  check('last_rites: Blood Martyr levies 30% current life cost and casts at full life',
    cost.life >= Math.floor(fullLife * 0.29) && w.useSkill(p, rites, vec(p.pos.x, p.pos.y)));
}

{
  // Stormcrown — Eye of the Tempest spares caster from sky friendly fire
  seedGlobalRandom(113);
  const w = makeSimWorld('magician', 113);
  const p = w.player; feed(p);
  const z = spawn(w, 'zombie', 5, p.pos.x, p.pos.y, 8000);
  const zLife0 = z.life;
  const crown = makeSkillInstance(SKILLS.stormcrown, 20, 2);
  crown.treeNodes = ['sc_lightning_rod'];
  const pLife0 = p.life;
  w.useSkill(p, crown, vec(p.pos.x, p.pos.y));
  step(w, secs(5.5));
  check('stormcrown: Eye of the Tempest strikes enemies while sparing the caster standing at ground zero',
    z.life < zLife0 - 150 && p.life === pLife0, `player ${pLife0} -> ${p.life}, enemy ${zLife0.toFixed(0)} -> ${z.life.toFixed(0)}`);
}

// ------------------------------------------------ 3. Pass 1 Ultimate Arts
{
  // 1. Zenith Cataclysm — Native Overcharge
  seedGlobalRandom(127);
  const w = makeSimWorld('magician', 127);
  const p = w.player; feed(p);
  const z = spawn(w, 'zombie', 5, p.pos.x + 260, p.pos.y, 10000);
  const zLife0 = z.life;
  const cat = makeSkillInstance(SKILLS.zenith_cataclysm, 20, 2);
  check('zenith_cataclysm: press begins overcharge hold', w.useSkill(p, cat, vec(z.pos.x, z.pos.y)) && p.casting?.mode === 'overcharge');
  step(w, secs(1.3));
  if (p.casting) p.casting.held = false;
  step(w, secs(0.6));
  check('zenith_cataclysm: releasing overcharged beam sears target', z.life < zLife0 - 120, `life ${zLife0.toFixed(0)} -> ${z.life.toFixed(0)}`);
  cat.treeNodes = ['zc_hyper_spark'];
  check('zenith_cataclysm: Hyper-Spark Prism mutates stage count to 6', instanceOvercharge(cat)?.stages === 6);
}

{
  // 2. Glass Cathedral — frameBounce + Sealed Horizon
  seedGlobalRandom(131);
  const w = makeSimWorld('rogue', 131);
  const p = w.player; feed(p);
  const z = spawn(w, 'zombie', 5, p.pos.x + 220, p.pos.y, 10000);
  const zLife0 = z.life;
  const gc = makeSkillInstance(SKILLS.glass_cathedral, 20, 2);
  check('glass_cathedral: cast accepted', w.useSkill(p, gc, vec(z.pos.x, z.pos.y)));
  step(w, secs(1.1));
  check('glass_cathedral: Sealed Horizon status locks governing frame and lances carry frameBounces',
    p.statuses.some(s => s.id === 'sealed_horizon') && !!p.frameLockRect
    && w.projectiles.some(pr => (pr.frameBounces ?? 0) >= 2));
  step(w, secs(2.5));
  check('glass_cathedral: rebounding crystal lances wound target', z.life < zLife0 - 80, `life ${zLife0.toFixed(0)} -> ${z.life.toFixed(0)}`);
}

{
  // 3. Sovereign Meteor — Carom + Unbound Starfall free-frame conversion
  seedGlobalRandom(137);
  const w = makeSimWorld('warrior', 137);
  const p = w.player; feed(p);
  const z = spawn(w, 'zombie', 5, p.pos.x + 180, p.pos.y, 10000);
  const zLife0 = z.life;
  const met = slotIn(p, makeSkillInstance(SKILLS.sovereign_meteor, 20, 2));
  met.treeNodes = ['sm_unbound_starfall'];
  (met.state ??= {}).gauge = 24;
  check('sovereign_meteor: Unbound Starfall launches at full Momentum', w.useSkill(p, met, vec(z.pos.x, z.pos.y)));
  step(w, secs(1.2)); // 0.25s cast + 0.35s eyecatch hold + flight contact
  check('sovereign_meteor: Unbound Starfall wears lockless caroming_free status and wounds target in flight',
    p.statuses.some(s => s.id === 'caroming_free') && !p.frameLockRect && z.life < zLife0 - 40,
    `life ${zLife0.toFixed(0)} -> ${z.life.toFixed(0)}`);
}

{
  // 4. Crimson Deluge — DamagePool burst vs Walking Pestilence vent
  seedGlobalRandom(139);
  const w = makeSimWorld('rogue', 139);
  const p = w.player; feed(p);
  const z = spawn(w, 'zombie', 5, p.pos.x + 140, p.pos.y, 10000);
  const zLife0 = z.life;
  const deluge = slotIn(p, makeSkillInstance(SKILLS.crimson_deluge, 20, 2));
  p.pools.set('ichor', 600);
  check('crimson_deluge: Burst mode expends banked ichor to wound nearby enemies',
    w.useSkill(p, deluge, vec(p.pos.x, p.pos.y)));
  step(w, secs(0.9));
  check('crimson_deluge: ichor spent and blast landed',
    (p.pools.get('ichor') ?? 0) === 0 && z.life < zLife0 - 200,
    `life ${zLife0.toFixed(0)} -> ${z.life.toFixed(0)}`);

  // Switch to Walking Pestilence vent trunk
  p.cooldowns.clear(); p.useLock = 0; feed(p);
  deluge.treeNodes = ['cd_walking_pestilence'];
  check('crimson_deluge: Walking Pestilence switches pool release to vent mode',
    instancePool(deluge)?.release.mode === 'vent');
  p.pools.set('ichor', 1200);
  const lifeMid = z.life;
  w.useSkill(p, deluge, vec(p.pos.x, p.pos.y));
  step(w, secs(0.85));
  check('crimson_deluge: Walking Pestilence vents sustained miasma damage over time',
    (p.pools.get('ichor') ?? 0) < 1200 && z.life < lifeMid - 100,
    `pool ${p.pools.get('ichor')?.toFixed(0)}, life ${lifeMid.toFixed(0)} -> ${z.life.toFixed(0)}`);
}

{
  // 5. Court of Ashes — Delayed Fuse + Scald Bank Rupture
  seedGlobalRandom(149);
  const w = makeSimWorld('rogue', 149);
  const p = w.player; feed(p);
  const z = spawn(w, 'zombie', 5, p.pos.x + 200, p.pos.y, 12000);
  z.applyStatus('scalded', 150, 5, 'test');
  const court = makeSkillInstance(SKILLS.court_of_ashes, 20, 2);
  court.treeNodes = ['ca_summary_execution']; // 0.75s fuse, 100% scald rupture
  w.useSkill(p, court, vec(z.pos.x, z.pos.y));
  step(w, secs(0.95)); // 0.55s cast + 0.35s eyecatch hold -> fuse now ticking
  const beforePop = z.life;
  step(w, secs(1.0)); // 0.75s fuse resolves & ruptures scalded bank
  check('court_of_ashes: Summary Execution resolves fuse and ruptures stacked Scald',
    z.life < beforePop - 120,
    `life ${beforePop.toFixed(0)} -> ${z.life.toFixed(0)}`);
}

{
  // 6. Forest of Iron — Impale Storm + Great Wrench FollowUp
  seedGlobalRandom(151);
  const w = makeSimWorld('rogue', 151);
  const p = w.player; feed(p);
  const z = spawn(w, 'zombie', 5, p.pos.x + 220, p.pos.y, 15000);
  const zLife0 = z.life;
  const forest = makeSkillInstance(SKILLS.forest_of_iron, 20, 2);
  forest.treeNodes = ['fi_heart_skewer'];
  w.useSkill(p, forest, vec(z.pos.x, z.pos.y));
  step(w, secs(2.8)); // cast + eyecatch + storm pikes + 1.45s Great Wrench followUp
  check('forest_of_iron: sky-pikes and Great Wrench follow-up heavily wound and extract impales',
    z.life < zLife0 - 250 && !z.statuses.some(s => s.id === 'impaled'),
    `life ${zLife0.toFixed(0)} -> ${z.life.toFixed(0)}`);
}

{
  // 7. Tectonic Verdict — Closing Fissure + AoE Poise Reap
  seedGlobalRandom(157);
  const w = makeSimWorld('warrior', 157);
  const p = w.player; feed(p);
  const z = spawn(w, 'zombie', 5, p.pos.x + 180, p.pos.y, 15000);
  const zLife0 = z.life;
  z.poiseBroken = true;
  const tv = makeSkillInstance(SKILLS.tectonic_verdict, 20, 2);
  tv.treeNodes = ['tv_continental_sunder'];
  check('tectonic_verdict: Continental Sundering upgrades poiseReap to 3.6x',
    instancePoiseReap(tv)?.mult === 3.6);
  w.useSkill(p, tv, vec(z.pos.x, z.pos.y));
  step(w, secs(2.5));
  check('tectonic_verdict: opening and closing fault-line reaps broken poise',
    z.life < zLife0 - 200 && z.statuses.some(s => s.id === 'sundered'),
    `life ${zLife0.toFixed(0)} -> ${z.life.toFixed(0)}`);
}

{
  // 8. Ossuary Apotheosis — Channeled Amalgam into Choir Seraph
  seedGlobalRandom(163);
  const w = makeSimWorld('magician', 163);
  const p = w.player; feed(p);
  for (let i = 0; i < 3; i++) {
    const sk = w.createMonster('skeleton_warrior', 5, 'player', p);
    sk.pos = vec(p.pos.x + 40 + i * 20, p.pos.y);
    w.actors.push(sk);
  }
  const apoth = makeSkillInstance(SKILLS.ossuary_apotheosis, 20, 2);
  apoth.treeNodes = ['oa_choir_seraph'];
  check('ossuary_apotheosis: Choir Seraph overrides amalgam vessel to ult_choir_seraph',
    instanceAmalgam(apoth)?.monsterId === 'ult_choir_seraph');
  w.useSkill(p, apoth, vec(p.pos.x, p.pos.y));
  step(w, secs(1.5));
  if (p.casting) p.casting.held = false;
  step(w, secs(0.35));
  check('ossuary_apotheosis: releasing channel fuses consumed minions into Choir Seraph',
    w.actors.some(a => a.owner === p && !a.dead && a.defId === 'ult_choir_seraph'));
}

{
  // 9. Brood Eclipse — Owned Lite-Tier Swarm Pour + Sanguine Locusts
  seedGlobalRandom(167);
  const w = makeSimWorld('magician', 167);
  const p = w.player; feed(p);
  const brood = makeSkillInstance(SKILLS.brood_eclipse, 20, 2);
  brood.treeNodes = ['be_sanguine_locusts'];
  const liteBefore = w.lite.liveCount;
  w.useSkill(p, brood, vec(p.pos.x + 180, p.pos.y));
  step(w, secs(1.4));
  check('brood_eclipse: Sanguine Locusts pours 18+ owned lite-tier Blood Mites',
    w.lite.liveCount >= liteBefore + 18, `lite ${liteBefore} -> ${w.lite.liveCount}`);
}

{
  // 10. Martyr's Ledger — Room Taunt + Iron Ward Detonation
  seedGlobalRandom(173);
  const w = makeSimWorld('warrior', 173);
  const p = w.player; feed(p);
  const z = spawn(w, 'zombie', 5, p.pos.x + 140, p.pos.y, 10000);
  const zLife0 = z.life;
  const ledger = makeSkillInstance(SKILLS.martyrs_ledger, 20, 2);
  ledger.treeNodes = ['ml_hair_trigger']; // 3.0s duration, 2.75x ratio
  w.useSkill(p, ledger, vec(p.pos.x, p.pos.y));
  step(w, secs(0.75));
  check('martyrs_ledger: arms ironWard and taunts nearby foes',
    !!p.ironWard && z.statuses.some(s => s.id === 'taunted'));
  p.ironWard!.stored = 400;
  step(w, secs(3.0));
  check('martyrs_ledger: expiring ward detonates stored pain at multiplied ratio',
    !p.ironWard && z.life < zLife0 - 400, `life ${zLife0.toFixed(0)} -> ${z.life.toFixed(0)}`);
}

{
  // 11. Supreme Indictment — Sovereign Writ + Grand Foreclosure
  seedGlobalRandom(179);
  const w = makeSimWorld('cleric', 179);
  const p = w.player; feed(p);
  const z = spawn(w, 'zombie', 5, p.pos.x + 200, p.pos.y, 10000);
  const zLife0 = z.life;
  const si = makeSkillInstance(SKILLS.supreme_indictment, 20, 2);
  w.useSkill(p, si, vec(z.pos.x, z.pos.y));
  step(w, secs(1.8));
  check('supreme_indictment: inscribes Sovereign Writ and executes Grand Foreclosure damage',
    w.unboundWrits.length >= 1 && z.life < zLife0 - 30,
    `writs ${w.unboundWrits.length}, life ${zLife0.toFixed(0)} -> ${z.life.toFixed(0)}`);
}

{
  // 12. Grand Orrery — Dual Optical Convergence + Bone Armature Reel
  seedGlobalRandom(181);
  const w = makeSimWorld('magician', 181);
  const p = w.player; feed(p);
  const z = spawn(w, 'zombie', 5, p.pos.x + 240, p.pos.y, 12000);
  const zLife0 = z.life;
  w.executeSkill(p, makeSkillInstance(SKILLS.silvered_speculum, 10), vec(p.pos.x + 120, p.pos.y - 90), { noCooldown: true });
  w.executeSkill(p, makeSkillInstance(SKILLS.iron_guignol, 10), vec(p.pos.x + 120, p.pos.y + 90), { noCooldown: true });
  step(w, secs(0.2));
  const orrery = makeSkillInstance(SKILLS.grand_orrery, 20, 2);
  orrery.treeNodes = ['go_grand_guignol'];
  w.useSkill(p, orrery, vec(z.pos.x, z.pos.y));
  step(w, secs(1.6));
  check('grand_orrery: simultaneously triggers Optic Convergence and Armature Scissor Reel onto target court',
    z.life < zLife0 - 150 && z.statuses.some(s => s.id === 'exposed'),
    `life ${zLife0.toFixed(0)} -> ${z.life.toFixed(0)}`);
}

// ------------------------------------------------ 4. Polish & Regression Gates
{
  const prepSeat = (w: World) => {
    w.netMemoryAccess = { progression: true, tree: null, commission: null };
    const seat = w.seats[0];
    seat.actor.sheet.setSource('probeAttrs', ATTRIBUTE_IDS.map(a => mod(a, 'flat', 40)));
    w.grantAbilityEssence(seat, essenceTierForLevel(20), 60);
    return seat;
  };

  // A. Shapeshift Embodiment Routing (wh_astral_wake on form, wh_eruption_entry from form, wh_husk_mend on home)
  seedGlobalRandom(191);
  const w = makeSimWorld('cleric', 191);
  const seat = prepSeat(w);
  const hero = w.player; feed(hero);
  const wh = slotIn(hero, makeSkillInstance(SKILLS.woken_hollow, 20, 2));
  wh.devGift = true;
  seat.meta.knownSkills.set('woken_hollow', wh);
  wh.treeNodes = ['wh_solar_archon', 'wh_astral_wake'];
  w.useSkill(hero, wh, vec(hero.pos.x, hero.pos.y));
  step(w, secs(0.95)); // 0.5s cast + 0.35s eyecatch hold
  check('polish/shapeshift: wh_astral_wake lands on embodied Solar Archon vessel, not withdrawn home husk',
    seat.actor.defId === 'ult_solar_archon' && seat.actor.buffs.has('wh_astral_wake') && !hero.buffs.has('wh_astral_wake'));

  // Font respec mid-embodiment ejects back to home cleanly
  w.fonts = [{ pos: { ...seat.actor.pos }, tier: seat.actor.tier }];
  check('polish/respec: fontResetTree on woken_hollow mid-form ejects back to home body',
    w.fontResetTree('woken_hollow', seat) && seat.actor === hero && !seat.home);

  // Ravenous Husk + Violent Shedding followUp + Marrow Mend heal on real body
  hero.cooldowns.clear(); hero.useLock = 0; feed(hero);
  hero.life = hero.maxLife() * 0.4;
  const damagedLife = hero.life;
  const foe = spawn(w, 'zombie', 5, hero.pos.x + 90, hero.pos.y, 8000);
  const foeLife0 = foe.life;
  wh.treeNodes = ['wh_ravenous_husk', 'wh_eruption_entry', 'wh_husk_mend'];
  w.useSkill(hero, wh, vec(hero.pos.x, hero.pos.y));
  step(w, secs(1.25));
  check('polish/shapeshift: Ravenous Husk mends real body while Violent Shedding erupts from transformed vessel',
    seat.actor.defId === 'ult_ravenous_husk' && hero.life > damagedLife + 100 && foe.life < foeLife0 - 30,
    `home life ${damagedLife.toFixed(0)} -> ${hero.life.toFixed(0)}, foe ${foeLife0.toFixed(0)} -> ${foe.life.toFixed(0)}`);
}

{
  // B. Respec Cleanup for Venting Pools, Amalgam Colossi, and Empower Buffs
  seedGlobalRandom(193);
  const w = makeSimWorld('magician', 193);
  w.netMemoryAccess = { progression: true, tree: null, commission: null };
  const seat = w.seats[0];
  seat.actor.sheet.setSource('probeAttrs', ATTRIBUTE_IDS.map(a => mod(a, 'flat', 40)));
  w.grantAbilityEssence(seat, essenceTierForLevel(20), 60);
  const p = w.player; feed(p);
  w.fonts = [{ pos: { ...p.pos }, tier: p.tier }];

  // 1) Respeccing Crimson Deluge stops active venting without erasing banked pool
  const deluge = slotIn(p, makeSkillInstance(SKILLS.crimson_deluge, 20, 2), 0);
  deluge.devGift = true;
  seat.meta.knownSkills.set('crimson_deluge', deluge);
  deluge.treeNodes = ['cd_walking_pestilence'];
  p.pools.set('ichor', 900);
  w.useSkill(p, deluge, vec(p.pos.x, p.pos.y));
  step(w, secs(0.85));
  check('polish/respec: Crimson Deluge is actively venting before respec', p.venting.has('ichor'));
  check('polish/respec: fontResetTree stops active venting while preserving remaining reservoir',
    w.fontResetTree('crimson_deluge', seat) && !p.venting.has('ichor') && (p.pools.get('ichor') ?? 0) > 0);

  // 2) Respeccing Ossuary Apotheosis retires the fused Choir Seraph colossus
  for (let i = 0; i < 2; i++) {
    const sk = w.createMonster('skeleton_warrior', 5, 'player', p);
    sk.pos = vec(p.pos.x + 40 + i * 20, p.pos.y);
    w.actors.push(sk);
  }
  const apoth = slotIn(p, makeSkillInstance(SKILLS.ossuary_apotheosis, 20, 2), 1);
  apoth.devGift = true;
  seat.meta.knownSkills.set('ossuary_apotheosis', apoth);
  apoth.treeNodes = ['oa_choir_seraph'];
  p.useLock = 0; p.cooldowns.clear(); feed(p);
  w.useSkill(p, apoth, vec(p.pos.x, p.pos.y));
  step(w, secs(1.2));
  if (p.casting) p.casting.held = false;
  step(w, secs(0.35));
  check('polish/respec: Choir Seraph stands before respec',
    w.actors.some(a => a.owner === p && !a.dead && a.defId === 'ult_choir_seraph'));
  check('polish/respec: fontResetTree retires fused Choir Seraph colossus',
    w.fontResetTree('ossuary_apotheosis', seat)
    && !w.actors.some(a => a.owner === p && !a.dead && a.defId === 'ult_choir_seraph'));

  // 3) Respeccing Doom Bell strips db_iron_knell empower stacks
  spawn(w, 'zombie', 5, p.pos.x + 120, p.pos.y, 10000);
  const bell = slotIn(p, makeSkillInstance(SKILLS.doom_bell, 20, 2), 2);
  bell.devGift = true;
  seat.meta.knownSkills.set('doom_bell', bell);
  bell.treeNodes = ['db_crushing_knell'];
  p.useLock = 0; p.cooldowns.clear(); feed(p);
  w.useSkill(p, bell, vec(p.pos.x, p.pos.y));
  step(w, secs(1.2));
  check('polish/respec: Doom Bell grants db_iron_knell before respec and strips it on fontResetTree',
    p.buffs.has('db_iron_knell') && w.fontResetTree('doom_bell', seat) && !p.buffs.has('db_iron_knell'));
}

{
  // C. Carom Mid-Flight Mutators (over.carom read live by a.caromRun)
  seedGlobalRandom(197);
  const w = makeSimWorld('warrior', 197);
  const seat = w.seats[0];
  seat.actor.sheet.setSource('probeAttrs', ATTRIBUTE_IDS.map(a => mod(a, 'flat', 40)));
  const p = w.player; feed(p);
  const met = slotIn(p, makeSkillInstance(SKILLS.sovereign_meteor, 20, 2));
  met.treeNodes = ['sm_sealed_crucible']; // maxBounceStacks: 10, bounceSpeedPct: 0.16
  (met.state ??= {}).gauge = 24;
  w.useSkill(p, met, vec(p.pos.x + 500, p.pos.y));
  step(w, secs(0.35));
  if (p.caromRun) {
    p.caromRun.bounces = 8;
    // Force a frame-edge reflection on next tick so speed recomputes at bounce 9 (capped at 10, NOT 5!)
    const rect = w.viewRectFor(p);
    p.pos.x = rect.x + rect.w + 20;
    p.caromRun.dir = 0;
  }
  step(w, 2);
  const expectedMinSpeed = 1020 * (1 + 9 * 0.16) - 5; // 2488 vs old 5-stack cap 1020*(1+5*0.1)=1530
  check('polish/carom: Sealed Crucible applies 10-stack 16%/bank speed escalation mid-flight',
    !!p.caromRun && p.caromRun.speed >= expectedMinSpeed,
    `speed ${p.caromRun?.speed.toFixed(0)} (expected >= ${expectedMinSpeed.toFixed(0)})`);
}

{
  // D. Live Skill Preview Reactivity & Codex Mechanic Link Resolution
  const w = makeSimWorld('magician', 199);
  const p = w.player;
  const rowVal = (inst: SkillInstance, key: string) =>
    previewSkill(p, inst).rows.find(r => r.key === key)?.value;

  const gc = makeSkillInstance(SKILLS.glass_cathedral, 10);
  const gcBase = rowVal(gc, 'projFrameBounce');
  gc.treeNodes = ['gc_infinite_mirrors'];
  check('polish/preview: Glass Cathedral vision-edge rebounds update live (4 -> 6)',
    gcBase === '4 times' && rowVal(gc, 'projFrameBounce') === '6 times', `${gcBase} -> ${rowVal(gc, 'projFrameBounce')}`);

  const sm = makeSkillInstance(SKILLS.sovereign_meteor, 10);
  const smBase = rowVal(sm, 'caromStacks');
  sm.treeNodes = ['sm_sealed_crucible'];
  check('polish/preview: Sovereign Meteor max rebound stacks update live (7 -> 10)',
    smBase === '7' && rowVal(sm, 'caromStacks') === '10', `${smBase} -> ${rowVal(sm, 'caromStacks')}`);

  const cd = makeSkillInstance(SKILLS.crimson_deluge, 10);
  const cdBurst = rowVal(cd, 'poolRelease') ?? '';
  cd.treeNodes = ['cd_walking_pestilence'];
  const cdVent = rowVal(cd, 'poolRelease') ?? '';
  check('polish/preview: Crimson Deluge reservoir release switches from burst % to /s vent',
    cdBurst.includes('banked pool') && cdVent.includes('/s vent'), `${cdBurst} -> ${cdVent}`);

  const ca = makeSkillInstance(SKILLS.court_of_ashes, 10);
  const caBase = rowVal(ca, 'fuseDelay');
  ca.treeNodes = ['ca_summary_execution'];
  check('polish/preview: Court of Ashes fuse delay updates live (2.5s -> 0.75s)',
    caBase === '2.5s' && rowVal(ca, 'fuseDelay') === '0.75s', `${caBase} -> ${rowVal(ca, 'fuseDelay')}`);

  const tv = makeSkillInstance(SKILLS.tectonic_verdict, 10);
  const tvBase = rowVal(tv, 'poiseReap');
  tv.treeNodes = ['tv_continental_sunder'];
  check('polish/preview: Tectonic Verdict poise reap updates live (220% -> 360%)',
    tvBase?.includes('220%') === true && rowVal(tv, 'poiseReap')?.includes('360%') === true,
    `${tvBase} -> ${rowVal(tv, 'poiseReap')}`);

  const wh = makeSkillInstance(SKILLS.woken_hollow, 10);
  const whBase = rowVal(wh, 'embodiedVessel');
  wh.treeNodes = ['wh_solar_archon'];
  check('polish/preview: Woken Hollow embodied vessel updates live to Solar Archon',
    whBase !== rowVal(wh, 'embodiedVessel') && rowVal(wh, 'embodiedVessel') === 'the Solar Archon',
    `${whBase} -> ${rowVal(wh, 'embodiedVessel')}`);

  const oa = makeSkillInstance(SKILLS.ossuary_apotheosis, 10);
  const oaBase = rowVal(oa, 'amalgamColossus');
  oa.treeNodes = ['oa_choir_seraph'];
  check('polish/preview: Ossuary Apotheosis fused colossus updates live to Choir Seraph',
    oaBase === 'Ossuary Leviathan' && rowVal(oa, 'amalgamColossus') === 'Choir Seraph',
    `${oaBase} -> ${rowVal(oa, 'amalgamColossus')}`);

  // Every preview row & skillMechanics topic across all 24 Ultimates resolves in Codex
  const badTopics: string[] = [];
  for (const def of Object.values(SKILLS).filter(s => s.ultimate)) {
    const inst = makeSkillInstance(def, 10);
    for (const row of previewSkill(p, inst).rows) {
      for (const mk of row.mechanics) {
        if (!mechanicTopic(mk)) badTopics.push(`${def.id}:${row.key}:${mk}`);
      }
    }
    for (const mk of skillMechanics(def, inst)) {
      if (!mechanicTopic(mk)) badTopics.push(`${def.id}:skillMechanics:${mk}`);
    }
  }
  check('polish/codex: 100% of preview and skillMechanics topics across all 24 Ultimates resolve cleanly',
    badTopics.length === 0, badTopics.join(', '));
}

console.log(failed ? `\n${failed} FAILURES` : '\nALL PASS');
process.exit(failed ? 1 : 0);
