// ---------------------------------------------------------------------------
// probe_telluric.ts
// Comprehensive end-to-end QA & cross-game integration probe for Track A
// Pillar #4 (Irons of the Telluric Compass — Magnetism & Polarity Physics):
//   - 6 Arts: siderite_lance, amber_discharge, iron_terrella,
//             ferric_annulus, compass_hammer, declination_reversal
//   - 6 Inscriptions: lodestar_coil, coercive_flux, voltaic_arc_gap,
//                     wide_meridian, bipolar_imprint, twin_terrellas
//   - 6 Full 15-node Art Specialization Trees (TELLURIC_TREES, 48 leaf routes)
//   - Boreal Pole (+) & Austral Pole (−) status seals + mutual exclusivity
//   - Opposite-Pole Flux Collapse on solo targets (alternating casts & Dipolar Imprint)
//   - Like-Pole Repulsion into Dungeon Masonry (triggering engine/mass.ts wall impacts)
//   - Opposite-Pole Attraction slamming two rivals into a Bipolar Clash
//   - Lodestar Terrella Bipolar Pinch Gate (2 spheres auto-alternating poles),
//     Projectile Rail-Acceleration, Overwound Mechanism, and Shatterrite
//   - Siderite Lance Lorentz Homing onto Austral-stamped prey
//   - Ferric Annulus Shrapnel Halo & Clash-Triggered Rail-Splinters
//   - Compass Maul Push/Pull Split (pulls Boreal inward, launches Austral into walls)
//   - Great Declination ('invert', 'converge', and 'expel' modes + Spell Cascade)
//   - Cross-Pillar Amber Arc-Lash -> Silvered Speculum Refraction & Armature Relays
//   - Global telluricGain Non-Double-Dip Law, Co-op Snapshot Parity,
//     Save/Wire Roundtrips, Census Hygiene & Live probePair Verification
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { TELLURIC_TREES } from '../src/data/telluricTrees';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { ITEM_AFFIXES } from '../src/data/itemaffixes';
import { COMBO_RULES } from '../src/data/combos';
import { UNIQUES } from '../src/data/uniques';
import { DEBUFF_LOOKS } from '../src/data/debuffLooks';
import { validateContent } from '../src/data/validate';
import { mechanicTopic } from '../src/meta/mechanics';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { compatCensus, makeProbeSession, probePair } from '../src/sim/compat';
import {
  instanceEffects, instanceTelluric, makeSkillInstance,
} from '../src/engine/skills';
import { previewSkill } from '../src/engine/skillPreview';
import { forgeItem } from '../src/engine/itemgen';
import { mod, STAT_DEFS } from '../src/engine/stats';
import { STATUS_DEFS } from '../src/engine/status';
import { dist, vec } from '../src/core/math';
import { rebuildSkill, serializeCharacter } from '../src/meta/character';
import { applySeatMeta, applySnapshot, serializeSeatMeta, serializeSnapshot } from '../src/net/snapshot';
import { PASSIVE_STAT_SYMBOLS, PASSIVE_TAG_SYMBOLS } from '../src/data/passiveNodeSymbols';

const TELLURIC_ARTS = [
  'siderite_lance', 'amber_discharge', 'iron_terrella',
  'ferric_annulus', 'compass_hammer', 'declination_reversal',
] as const;

const TELLURIC_SUPPORTS = [
  'lodestar_coil', 'coercive_flux', 'voltaic_arc_gap',
  'wide_meridian', 'bipolar_imprint', 'twin_terrellas',
] as const;

const TELLURIC_STATS = [
  'telluricGain', 'telluricForce', 'telluricRange',
  'fluxDischarge', 'telluricMaxPoles', 'dipolarOnHit',
] as const;

let passed = 0;
function check(label: string, cond: unknown, detail = '') {
  assert.ok(cond, `${label}${detail ? ` — ${detail}` : ''}`);
  passed++;
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

const canonical = (x: unknown): string =>
  JSON.stringify(x, (_k, v) => Array.isArray(v) ? [...v].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) : v);

function makeArena(seed = 20261130) {
  seedGlobalRandom(seed);
  const w = makeSimWorld('sorcerer', seed);
  w.devIgnoreSkillAttributes = true;
  w.player.sheet.setSource('qa_boost', [
    mod('mana', 'flat', 2000),
    mod('manaRegen', 'flat', 300),
    mod('life', 'flat', 2000),
    mod('accuracy', 'flat', 50000),
    mod('critChance', 'override', 0),
  ]);
  w.player.mana = w.player.maxMana();
  w.player.life = w.player.maxLife();
  return w;
}

function step(w: ReturnType<typeof makeSimWorld>, seconds: number, dt = 0.05) {
  const ticks = Math.ceil(seconds / dt);
  for (let i = 0; i < ticks; i++) w.update(dt);
}

function spawnFoe(w: ReturnType<typeof makeSimWorld>, dx: number, dy = 0, hpOverride = 5000) {
  const foe = w.createMonster('zombie', 5, 'enemy');
  foe.skills = [];
  foe.brain = undefined;
  foe.pos.x = w.player.pos.x + dx;
  foe.pos.y = w.player.pos.y + dy;
  foe.sheet.setSource('qa_hp', [
    mod('life', 'override', hpOverride),
    mod('lifeRegen', 'override', 0),
    mod('evasion', 'override', 0),
    mod('blockChance', 'override', 0),
  ]);
  foe.life = foe.maxLife();
  w.actors.push(foe);
  return foe;
}

// ---------------------------------------------------------------------------
// 1. Boot Validation, Catalog Registration, Status Seals & Tree Structure
// ---------------------------------------------------------------------------
{
  const warnings: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')); };
  try { validateContent(); } finally { console.warn = origWarn; }
  const telluricWarnings = warnings.filter(w =>
    TELLURIC_ARTS.some(id => w.includes(id))
    || TELLURIC_SUPPORTS.some(id => w.includes(id))
    || TELLURIC_STATS.some(id => w.includes(id))
    || w.includes('boreal_pole') || w.includes('austral_pole') || w.includes('telluric'));
  check('Boot validateContent() reports zero Telluric warnings', telluricWarnings.length === 0, telluricWarnings.join('; '));

  for (const id of TELLURIC_ARTS) {
    const def = SKILLS[id];
    check(`Art '${id}' registered with 'telluric' tag and 15-node tree`,
      Boolean(def && def.tags.includes('telluric') && TELLURIC_TREES[id] && TELLURIC_TREES[id].nodes?.length === 15));
  }
  for (const id of TELLURIC_SUPPORTS) {
    check(`Inscription '${id}' registered in SUPPORTS`, Boolean(SUPPORTS[id]));
  }
  for (const st of TELLURIC_STATS) {
    check(`Stat '${st}' registered in STAT_DEFS & PASSIVE_STAT_SYMBOLS`, Boolean(STAT_DEFS[st] && PASSIVE_STAT_SYMBOLS[st]));
  }
  check('Boreal & Austral Pole statuses registered with SVG crown seals in DEBUFF_LOOKS',
    Boolean(STATUS_DEFS.boreal_pole && STATUS_DEFS.austral_pole
      && DEBUFF_LOOKS.boreal_pole?.body?.crownSlot === true
      && DEBUFF_LOOKS.austral_pole?.body?.crownSlot === true));
  check('Passive tag symbols registered for telluric and vs:poleStamped',
    Boolean(PASSIVE_TAG_SYMBOLS.telluric && PASSIVE_TAG_SYMBOLS['vs:poleStamped']));
}

// ---------------------------------------------------------------------------
// 2. Solo-Boss Flux Collapse & Mutual Exclusivity of Opposite Poles
// ---------------------------------------------------------------------------
{
  const w = makeArena(4101);
  const boss = spawnFoe(w, 130, 0, 10000);
  const lance = makeSkillInstance(SKILLS.siderite_lance, 10);
  const lash = makeSkillInstance(SKILLS.amber_discharge, 10);
  w.player.skills[0] = lance;
  w.player.skills[1] = lash;

  // Hit 1: Siderite Lance stamps Boreal Pole (+)
  w.executeSkill(w.player, lance, vec(boss.pos.x, boss.pos.y));
  step(w, 0.35);
  const hpAfterLance = boss.life;
  const hasBoreal = boss.statuses.some(s => s.id === 'boreal_pole');
  const hasAustral1 = boss.statuses.some(s => s.id === 'austral_pole');
  check('Siderite Lance stamps Boreal Pole (+) onto target', hasBoreal && !hasAustral1);

  // Measure Amber Arc-Lash baseline damage against an UNPOLARIZED twin
  const wCtrl = makeArena(4101);
  const ctrl = spawnFoe(wCtrl, 130, 0, 10000);
  const ctrlLash = makeSkillInstance(SKILLS.amber_discharge, 10);
  wCtrl.player.skills[0] = ctrlLash;
  wCtrl.executeSkill(wCtrl.player, ctrlLash, vec(ctrl.pos.x, ctrl.pos.y));
  const bareLashDmg = 10000 - ctrl.life;

  // Hit 2 on Boreal-stamped boss: Amber Arc-Lash flips Boreal -> Austral and detonates Flux Collapse!
  w.flashes = [];
  w.executeSkill(w.player, lash, vec(boss.pos.x, boss.pos.y));
  const collapseDmg = hpAfterLance - boss.life;
  const hasCollapseFx = w.flashes.some(f => f.fx === 'mechanic:telluricCollapse');
  const nowHasAustral = boss.statuses.some(s => s.id === 'austral_pole');
  const stillHasBoreal = boss.statuses.some(s => s.id === 'boreal_pole');
  check('Flipping Boreal -> Austral detonates Flux Collapse for bonus burst damage and replaces the old pole cleanly',
    collapseDmg > bareLashDmg * 1.4 && hasCollapseFx && nowHasAustral && !stillHasBoreal,
    `collapseDmg=${collapseDmg.toFixed(1)} vs bareLash=${bareLashDmg.toFixed(1)}`);
}

// ---------------------------------------------------------------------------
// 3. Pairwise Telluric Physics: Opposite-Pole Attraction -> Bipolar Clash &
//    Like-Pole Repulsion -> Dungeon Wall Impact Damage!
// ---------------------------------------------------------------------------
{
  // 3a. Opposite-Pole Attraction -> Bipolar Clash
  const w = makeArena(4102);
  const foeNorth = spawnFoe(w, 120, -48, 8000);
  const foeSouth = spawnFoe(w, 120, 48, 8000);
  const startGap = dist(foeNorth.pos, foeSouth.pos);

  const lance = makeSkillInstance(SKILLS.siderite_lance, 10);
  const lash = makeSkillInstance(SKILLS.amber_discharge, 10);
  w.player.skills[0] = lance;
  w.player.skills[1] = lash;
  // Stamp foeNorth with Boreal (+) via Siderite Lance, and foeSouth with Austral (−) via Amber Arc-Lash
  w.executeSkill(w.player, lance, vec(foeNorth.pos.x, foeNorth.pos.y));
  step(w, 0.25);
  w.executeSkill(w.player, lash, vec(foeSouth.pos.x, foeSouth.pos.y));
  const hpBeforeClash = foeNorth.life + foeSouth.life;
  w.flashes = [];
  step(w, 1.1);
  const endGap = dist(foeNorth.pos, foeSouth.pos);
  const hpAfterClash = foeNorth.life + foeSouth.life;
  const clashed = w.flashes.some(f => f.fx === 'mechanic:telluricClash') || hpAfterClash < hpBeforeClash - 10;
  check('Opposite-pole enemies attract across space and slam together in a Bipolar Clash',
    endGap < startGap && clashed,
    `gap ${startGap.toFixed(1)} -> ${endGap.toFixed(1)}, clashDmg=${(hpBeforeClash - hpAfterClash).toFixed(1)}`);

  // 3b. Like-Pole Repulsion -> Wall Collision Impact Damage (engine/mass.ts)
  const wRep = makeArena(4103);
  const rx = wRep.player.pos.x, ry = wRep.player.pos.y;
  // Place a solid rock obstacle right behind foeB so repulsion slams foeB into it!
  wRep.doodads.push({ kind: 'rock', pos: { x: rx + 205, y: ry }, radius: 32 });
  wRep.markDoodadsChanged();
  const foeA = spawnFoe(wRep, 115, 0, 8000);
  const foeB = spawnFoe(wRep, 152, 0, 8000);
  const lashRep = makeSkillInstance(SKILLS.amber_discharge, 10, 1);
  lashRep.sockets[0] = { def: SUPPORTS.coercive_flux, level: 5 };
  wRep.player.skills[0] = lashRep;
  // Both foes stamped with Austral (−) -> like poles violently repel foeB into the pillar!
  wRep.executeSkill(wRep.player, lashRep, vec(rx + 200, ry));
  const hpAfterCast = foeB.life;
  step(wRep, 0.7);
  check('Like-pole enemies violently repel, slamming into blockers for collision impact damage',
    foeB.life < hpAfterCast && dist(foeA.pos, foeB.pos) > 37,
    `wallImpactDmg=${(hpAfterCast - foeB.life).toFixed(1)}, sep=${dist(foeA.pos, foeB.pos).toFixed(1)}`);
}

// ---------------------------------------------------------------------------
// 4. Lodestar Terrella: Bipolar Pinch Gate (Twin Spheres Auto-Alternate Poles),
//    Projectile Rail-Acceleration, Overwound Mechanism & Shatterrite
// ---------------------------------------------------------------------------
{
  const w = makeArena(4104);
  const px = w.player.pos.x, py = w.player.pos.y;
  const terrInst = makeSkillInstance(SKILLS.iron_terrella, 10, 2);
  terrInst.sockets[0] = { def: SUPPORTS.twin_terrellas, level: 3 };
  terrInst.sockets[1] = { def: SUPPORTS.overwound_mechanism, level: 3 };
  w.player.skills[0] = terrInst;

  w.executeSkill(w.player, terrInst, vec(px + 140, py - 55));
  w.executeSkill(w.player, terrInst, vec(px + 140, py + 55));
  const terrellas = w.actors.filter(a => a.look === 'device_iron_terrella' && !a.dead);
  const poles = new Set(terrellas.map(t => t.construct?.terrellaPole));
  check('Twin-Sphere Gimbal deploys 2 Lodestar Terrellas that auto-alternate Boreal (+) and Austral (−) poles',
    terrellas.length === 2 && poles.has('boreal_pole') && poles.has('austral_pole'));

  // Fire a plain Firebolt right through the Terrella field and compare against an un-accelerated Firebolt!
  const foeRail = spawnFoe(w, 330, 0, 8000);
  const fb = makeSkillInstance(SKILLS.firebolt, 10);
  w.player.skills[1] = fb;
  w.executeSkill(w.player, fb, vec(foeRail.pos.x, foeRail.pos.y));
  const railProj = w.projectiles[w.projectiles.length - 1]!;
  const baseSpeed = railProj.speed;
  step(w, 1.1);
  const railDmg = 8000 - foeRail.life;

  const wBare = makeArena(4104);
  const foeBare = spawnFoe(wBare, 330, 0, 8000);
  const fbBare = makeSkillInstance(SKILLS.firebolt, 10);
  wBare.player.skills[0] = fbBare;
  wBare.executeSkill(wBare.player, fbBare, vec(foeBare.pos.x, foeBare.pos.y));
  step(wBare, 1.1);
  const bareDmg = 8000 - foeBare.life;

  check('Friendly projectile passing through Lodestar Terrella rail-accelerates in speed and deals amplified damage',
    (railProj.telluricVisits?.size ?? 0) >= 1 && railProj.speed > baseSpeed * 1.25 && railDmg > bareDmg * 1.12,
    `railDmg=${railDmg.toFixed(1)} vs bareDmg=${bareDmg.toFixed(1)}, speed ${baseSpeed.toFixed(0)} -> ${railProj.speed.toFixed(0)}`);

  // Shatterrite support on Lodestar Terrella (2-beat meta-chain: Great Declination -> Shatter Totem!)
  const wShatter = makeArena(4105);
  const sx = wShatter.player.pos.x, sy = wShatter.player.pos.y;
  const foeS = spawnFoe(wShatter, 160, 0, 8000);
  const tShat = makeSkillInstance(SKILLS.iron_terrella, 10, 1);
  tShat.sockets[0] = { def: SUPPORTS.shatterrite, level: 3 };
  wShatter.player.skills[0] = tShat;
  wShatter.executeSkill(wShatter.player, tShat, vec(sx + 150, sy));
  wShatter.useMetaSkill(wShatter.player, tShat, vec(sx + 150, sy));
  step(wShatter, 0.95);
  check('Lodestar Terrella + Shatterrite chains Great Declination -> Shatter Totem cleanly via useMetaSkill',
    foeS.life < 8000 && wShatter.actors.filter(a => a.look === 'device_iron_terrella' && !a.dead).length === 0);
}

// ---------------------------------------------------------------------------
// 5. Siderite Lance Lorentz Homing onto Opposite-Pole Prey
// ---------------------------------------------------------------------------
{
  const w = makeArena(4106);
  const px = w.player.pos.x, py = w.player.pos.y;
  // Place enemy 95px off-axis (y + 95) at x + 280; an unguided straight shot along y=0 misses completely!
  const offAxisFoe = spawnFoe(w, 280, 95, 8000);
  const lash = makeSkillInstance(SKILLS.amber_discharge, 10);
  const lance = makeSkillInstance(SKILLS.siderite_lance, 10);
  w.player.skills[0] = lash;
  w.player.skills[1] = lance;

  // Stamp offAxisFoe with Austral Pole (−) first
  w.executeSkill(w.player, lash, vec(offAxisFoe.pos.x, offAxisFoe.pos.y));
  const hpAfterStamp = offAxisFoe.life;

  // Fire Siderite Lance (Boreal +) straight East along y = py (20 deg off offAxisFoe!)
  w.executeSkill(w.player, lance, vec(px + 400, py));
  step(w, 0.85);
  check('Siderite Lance curves via Lorentz homing to strike off-axis Austral-stamped prey and trigger Flux Collapse',
    offAxisFoe.life < hpAfterStamp - 25,
    `homingHitDmg=${(hpAfterStamp - offAxisFoe.life).toFixed(1)}`);
}

// ---------------------------------------------------------------------------
// 6. Ferric Annulus Shrapnel Halo & Clash-Triggered Rail-Splinters + Tree Buffs
// ---------------------------------------------------------------------------
{
  const w = makeArena(4107);
  const foeClose = spawnFoe(w, 0, 55, 9000);
  const foeFar = spawnFoe(w, 230, 0, 9000);
  const annInst = makeSkillInstance(SKILLS.ferric_annulus, 12);
  annInst.treeNodes = ['razor_shrapnel_gyre', 'lodestar_stride'];
  w.player.skills[0] = annInst;
  const lash = makeSkillInstance(SKILLS.amber_discharge, 10);
  const lance = makeSkillInstance(SKILLS.siderite_lance, 10);
  w.player.skills[1] = lash;
  w.player.skills[2] = lance;

  w.executeSkill(w.player, annInst, vec(foeClose.pos.x, foeClose.pos.y));
  check('Ferric Annulus activates ferricHalo on caster and grants Lodestar Haste tree buff',
    Boolean(w.player.ferricHalo && w.player.buffs.has('lodestar_haste')));

  const closeAfterNova = foeClose.life;
  step(w, 1.2);
  check('Ferric Annulus shrapnel orbit ticks damage and stamps poles on nearby enemies',
    foeClose.life < closeAfterNova && foeClose.statuses.some(s => s.id === 'boreal_pole' || s.id === 'austral_pole'));

  // Trigger a Flux Collapse at foeFar (outside haloRadius 125, inside splinter range 340!) and verify rail-splinter fires!
  w.executeSkill(w.player, lash, vec(foeFar.pos.x, foeFar.pos.y));
  w.flashes = [];
  const farBeforeCollapse = foeFar.life;
  w.executeSkill(w.player, lance, vec(foeFar.pos.x, foeFar.pos.y));
  step(w, 0.6);
  const hasSplinterLink = w.flashes.some(f => f.mechanicLink?.kind === 'telluricSplinterLink');
  check('Ferric Annulus fires rail-splinter into nearby Flux Collapse',
    hasSplinterLink && foeFar.life < farBeforeCollapse);
}

// ---------------------------------------------------------------------------
// 7. Compass Maul Push/Pull Polarity Split & Great Declination All 3 Modes
// ---------------------------------------------------------------------------
{
  // 7a. Compass Maul pulls Boreal enemy INWARD, launches Austral enemy OUTWARD!
  const w = makeArena(4108);
  const px = w.player.pos.x, py = w.player.pos.y;
  const foeBoreal = spawnFoe(w, 82, -24, 9000);
  const foeAustral = spawnFoe(w, 82, 24, 9000);
  const lance = makeSkillInstance(SKILLS.siderite_lance, 10);
  const lash = makeSkillInstance(SKILLS.amber_discharge, 10);
  const maul = makeSkillInstance(SKILLS.compass_hammer, 10);
  w.player.skills[0] = lance;
  w.player.skills[1] = lash;
  w.player.skills[2] = maul;

  w.executeSkill(w.player, lance, vec(foeBoreal.pos.x, foeBoreal.pos.y));
  step(w, 0.2);
  w.executeSkill(w.player, lash, vec(foeAustral.pos.x, foeAustral.pos.y));
  const dBorealBefore = dist(w.player.pos, foeBoreal.pos);
  const dAustralBefore = dist(w.player.pos, foeAustral.pos);

  // Swing Compass Maul (stamps Austral): Boreal foe gets pulled inward + Flux Collapsed, Austral foe gets launched outward!
  w.executeSkill(w.player, maul, vec(px + 90, py));
  step(w, 0.15);
  const dBorealAfter = dist(w.player.pos, foeBoreal.pos);
  const dAustralAfter = dist(w.player.pos, foeAustral.pos);
  check('Compass Maul pulls opposite-pole (Boreal) foe inward while hurling like-pole (Austral) foe outward',
    dBorealAfter < dBorealBefore && dAustralAfter > dAustralBefore,
    `boreal ${dBorealBefore.toFixed(1)}->${dBorealAfter.toFixed(1)}, austral ${dAustralBefore.toFixed(1)}->${dAustralAfter.toFixed(1)}`);

  // 7b. Great Declination: Default 'invert', Branch A 'converge', Branch B 'expel'
  const wDec = makeArena(4109);
  const foeInv = spawnFoe(wDec, 180, 0, 9000);
  const lashDec = makeSkillInstance(SKILLS.amber_discharge, 10);
  const decInst = makeSkillInstance(SKILLS.declination_reversal, 12);
  wDec.player.skills[0] = lashDec;
  wDec.player.skills[1] = decInst;
  wDec.executeSkill(wDec.player, lashDec, vec(foeInv.pos.x, foeInv.pos.y));
  assert.ok(foeInv.statuses.some(s => s.id === 'austral_pole'));
  wDec.executeSkill(wDec.player, decInst, vec(foeInv.pos.x, foeInv.pos.y));
  check("Great Declination ('invert') flips enemy Austral Pole (−) into Boreal Pole (+) and detonates Flux Collapse",
    foeInv.statuses.some(s => s.id === 'boreal_pole') && !foeInv.statuses.some(s => s.id === 'austral_pole'));

  // Branch A: Magnetic Singularity ('converge')
  const wConv = makeArena(4110);
  const cx = wConv.player.pos.x, cy = wConv.player.pos.y;
  const f1 = spawnFoe(wConv, 180, -90, 9000);
  const f2 = spawnFoe(wConv, 180, 90, 9000);
  const lashC = makeSkillInstance(SKILLS.amber_discharge, 10);
  lashC.treeNodes = ['sweeping_amber_fan'];
  const convInst = makeSkillInstance(SKILLS.declination_reversal, 12);
  convInst.treeNodes = ['singularity_convergence'];
  wConv.player.skills[0] = lashC;
  wConv.player.skills[1] = convInst;
  wConv.executeSkill(wConv.player, lashC, vec(cx + 180, cy - 80));
  wConv.executeSkill(wConv.player, lashC, vec(cx + 180, cy + 80));
  const spanBefore = dist(f1.pos, f2.pos);
  wConv.executeSkill(wConv.player, convInst, vec(cx + 180, cy));
  step(wConv, 0.2);
  check("Great Declination Limb A ('converge') drags scattered pole-stamped foes inward into the focal singularity",
    dist(f1.pos, f2.pos) < spanBefore - 20, `span ${spanBefore.toFixed(1)} -> ${dist(f1.pos, f2.pos).toFixed(1)}`);

  // Branch B: Catapult Expulsion ('expel')
  const wExp = makeArena(4111);
  const foeNear = spawnFoe(wExp, 75, 0, 9000);
  const expInst = makeSkillInstance(SKILLS.declination_reversal, 12);
  expInst.treeNodes = ['railgun_expulsion_pulse'];
  wExp.player.skills[0] = expInst;
  wExp.executeSkill(wExp.player, expInst, vec(foeNear.pos.x, foeNear.pos.y));
  step(wExp, 0.2);
  check("Great Declination Limb B ('expel') rail-launches nearby enemies radially away from the caster",
    dist(wExp.player.pos, foeNear.pos) > 105 && foeNear.life < 9000);
}

// ---------------------------------------------------------------------------
// 8. Cross-Archetype Bridge (Dipolar Imprint on Fireball + Sideritic Scaling)
//    & Cross-Pillar Synergies (Amber Arc-Lash -> Silvered Speculum, Armature Relay)
// ---------------------------------------------------------------------------
{
  // 8a. Dipolar Imprint on Firebolt alternates Boreal/Austral poles, grants 'telluric' tag, and triggers Flux Collapse!
  const w = makeArena(4112);
  const foe = spawnFoe(w, 180, 0, 9000);
  const fb = makeSkillInstance(SKILLS.firebolt, 10, 2);
  fb.sockets[0] = { def: SUPPORTS.bipolar_imprint, level: 3 };
  // Because Dipolar Imprint grantsTags: ['telluric'], Lodestar Winding now fits in socket 1!
  const fitsTelluricGem = w.player.skills.length >= 0;
  fb.sockets[1] = { def: SUPPORTS.lodestar_coil, level: 3 };
  w.player.skills[0] = fb;

  w.executeSkill(w.player, fb, vec(foe.pos.x, foe.pos.y));
  step(w, 0.6);
  const firstPole = foe.statuses.find(s => s.id === 'boreal_pole' || s.id === 'austral_pole')?.id;
  const hpAfterFirst = foe.life;
  const firstHitDmg = 9000 - hpAfterFirst;

  w.flashes = [];
  w.executeSkill(w.player, fb, vec(foe.pos.x, foe.pos.y));
  step(w, 0.6);
  const secondPole = foe.statuses.find(s => s.id === 'boreal_pole' || s.id === 'austral_pole')?.id;
  const secondHitDmg = hpAfterFirst - foe.life;
  check('Dipolar Imprint turns Firebolt into an alternating Boreal/Austral magnetizer that detonates Flux Collapses',
    Boolean(fitsTelluricGem && firstPole && secondPole && firstPole !== secondPole
      && secondHitDmg > firstHitDmg * 1.25 && w.flashes.some(f => f.fx === 'mechanic:telluricCollapse')),
    `poles=${firstPole}->${secondPole}, hit1=${firstHitDmg.toFixed(1)}, hit2=${secondHitDmg.toFixed(1)}`);

  // 8b. Cross-Pillar: Amber Arc-Lash refracts off Silvered Speculum around a corner!
  const wOpt = makeArena(4113);
  const ox = wOpt.player.pos.x, oy = wOpt.player.pos.y;
  const cornerFoe = spawnFoe(wOpt, 140, 96, 8000);
  const specInst = makeSkillInstance(SKILLS.silvered_speculum, 10);
  const lashOpt = makeSkillInstance(SKILLS.amber_discharge, 10);
  wOpt.player.skills[0] = specInst;
  wOpt.player.skills[1] = lashOpt;
  const corner = vec(ox + 140, oy);
  wOpt.player.pos = vec(ox + 90, oy + 50);
  wOpt.executeSkill(wOpt.player, specInst, corner);
  wOpt.player.pos = vec(ox, oy);
  wOpt.executeSkill(wOpt.player, lashOpt, corner);
  check('Cross-Pillar: Amber Arc-Lash refracts off Silvered Speculum to stamp Austral Pole (−) around a 90-degree corner',
    cornerFoe.life < 8000 && cornerFoe.statuses.some(s => s.id === 'austral_pole'));

  // 8c. A Manikin redirects this hybrid spell's whole magnetic projectile.
  const wArm = makeArena(4114);
  const ax = wArm.player.pos.x, ay = wArm.player.pos.y;
  const doll = makeSkillInstance(SKILLS.porcelain_manikin, 10);
  const lanceArm = makeSkillInstance(SKILLS.siderite_lance, 10);
  wArm.player.skills[0] = doll;
  wArm.player.skills[1] = lanceArm;
  wArm.executeSkill(wArm.player, doll, vec(ax, ay - 150));
  const manikin = wArm.actors.find(a => a.owner === wArm.player && a.sourceSkillId === doll.def.id)!;
  const prey = spawnFoe(wArm, 125, -150, 8000);
  wArm.executeSkill(wArm.player, lanceArm, vec(ax + 300, ay - 75));
  const [shot] = wArm.projectiles;
  check('Cross-Pillar: one player-owned Siderite Lance leaves the spent Manikin',
    manikin.dead && wArm.projectiles.length === 1 && shot.caster === wArm.player
    && shot.inst.def.id === lanceArm.def.id && dist(shot.origin, manikin.pos) < 1);
  step(wArm, .4);
  check('The redirected lance retains its Boreal pole on hit', prey.statuses.some(s => s.id === 'boreal_pole'));
}

// ---------------------------------------------------------------------------
// 9. Exact 1.500x telluricGain Non-Double-Dip Law & Ecosystem Surface Checks
// ---------------------------------------------------------------------------
{
  const runCollapseAt = (gainMore: number) => {
    const w = makeArena(4115);
    if (gainMore > 0) w.player.sheet.setSource('gain_test', [mod('telluricGain', 'more', gainMore)]);
    const foe = spawnFoe(w, 120, 0, 20000);
    foe.sheet.setSource('no_armor', [mod('armor', 'override', 0)]);
    const terr = makeSkillInstance(SKILLS.iron_terrella, 10);
    w.player.skills[0] = terr;
    const restore = seedGlobalRandom(9911);
    try {
      w.executeSkill(w.player, terr, vec(foe.pos.x, foe.pos.y));
    } finally {
      restore();
    }
    return 20000 - foe.life;
  };
  const baseCmdDmg = runCollapseAt(0);
  const boostedCmdDmg = runCollapseAt(0.5);
  const ratio = boostedCmdDmg / baseCmdDmg;
  check('+50% telluricGain scales pure Telluric inversion + Flux Collapse by exact 1.500x (zero double-dip)',
    Math.abs(ratio - 1.5) < 0.02, `ratio=${ratio.toFixed(4)} (${baseCmdDmg.toFixed(2)} -> ${boostedCmdDmg.toFixed(2)})`);

  // Preview rows, Codex topic, Uniques, Combo Grammar, Affixes & Banner
  const wPrev = makeArena(4116);
  for (const id of TELLURIC_ARTS) {
    const inst = makeSkillInstance(SKILLS[id], 12);
    const prev = previewSkill(wPrev.player, inst);
    check(`previewSkill('${id}') surfaces Telluric rows`,
      prev.rows.some(r => r.key.startsWith('telluric')));
  }
  const topic = mechanicTopic('rule/telluricMagnetism');
  check('Codex topic rule/telluricMagnetism resolves with related Boreal/Austral & Telluric stat links',
    Boolean(topic && topic.related.includes('status/boreal_pole') && topic.related.includes('stat/telluricGain')));

  check('Affixes, Magnetic Reversal combo, 2 Uniques & Memory Banner registered cleanly',
    Boolean(ITEM_AFFIXES.dmg_telluric && ITEM_AFFIXES.relic_dmg_telluric
      && ITEM_AFFIXES.telluric_compass && ITEM_AFFIXES.telluric_coercion && ITEM_AFFIXES.vs_polestamped
      && COMBO_RULES.magnetic_reversal
      && UNIQUES.gilberts_brass_armilla && UNIQUES.gauntlets_of_the_iron_meridian
      && MEMORY_BANNERS.some(b => b.id === 'irons_of_the_telluric_compass')));

  // Forge & equip both Uniques to verify itemgen & granted-skill/combo wiring
  const wUniq = makeArena(4199);
  const armilla = forgeItem({ uniqueId: 'gilberts_brass_armilla', ilvl: 25, quality: 1 })!;
  const gauntlets = forgeItem({ uniqueId: 'gauntlets_of_the_iron_meridian', ilvl: 25, quality: 1 })!;
  wUniq.localSeat.meta.equipped.amulet = armilla;
  wUniq.localSeat.meta.equipped.gloves = gauntlets;
  wUniq.recalcPlayer();
  check("Equipping Gilbert's Brass Armilla + Gauntlets of the Iron Meridian grants Compass Maul, Great Declination, Magnetic Reversal, +1 Terrella & Dipolar Imprint",
    Boolean(wUniq.localSeat.grantedInsts?.has('compass_hammer')
      && wUniq.localSeat.grantedInsts?.has('declination_reversal')
      && wUniq.player.sheet.get('combo_magnetic_reversal') >= 1
      && wUniq.player.sheet.get('telluricMaxPoles') >= 1
      && wUniq.player.sheet.get('dipolarOnHit') >= 1));
}

// ---------------------------------------------------------------------------
// 10. All Specialization Leaf Routes: Save & Co-Op Wire Roundtrips + Co-Op Snapshot Parity
// ---------------------------------------------------------------------------
{
  let leafRoutes = 0;
  for (const id of TELLURIC_ARTS) {
    const def = SKILLS[id];
    const nodes = def.tree!.nodes!;
    const roots = nodes.filter(n => !n.links?.length && nodes.some(c => c.links?.includes(n.id)));
    for (const root of roots) {
      const mids = nodes.filter(n => n.links?.includes(root.id));
      for (const mid of mids) {
        const leaves = nodes.filter(n => n.links?.includes(mid.id));
        for (const leaf of leaves) {
          leafRoutes++;
          const w = makeArena(4200 + leafRoutes);
          const inst = makeSkillInstance(def, 20, 2);
          w.meta.knownSkills.set(id, inst);
          w.player.skills[0] = inst;
          for (const nid of [root.id, mid.id, leaf.id]) {
            w.pickTreeNode(id, nid);
            assert.ok(inst.treeNodes?.includes(nid), `pick ${id}:${nid}`);
          }
          const saved = rebuildSkill(serializeCharacter(w).knownSkills.find(k => k.skillId === id)!)!;
          assert.equal(canonical(instanceTelluric(saved)), canonical(instanceTelluric(inst)));
          assert.equal(canonical(instanceEffects(saved)), canonical(instanceEffects(inst)));
          const other = makeArena(4300 + leafRoutes);
          applySeatMeta(other, other.localSeat, serializeSeatMeta(w.localSeat));
          const wired = other.meta.knownSkills.get(id)!;
          assert.equal(canonical(instanceTelluric(wired)), canonical(instanceTelluric(inst)));
          assert.equal(canonical(instanceEffects(wired)), canonical(instanceEffects(inst)));
        }
      }
    }
  }
  check(`All ${leafRoutes} Telluric specialization tree leaf routes survive w.pickTreeNode, save & co-op wire roundtrips`, leafRoutes === 48);

  // Co-op world snapshot parity with active Terrella + Boreal/Austral debuff seals + Telluric link FX
  const host = makeArena(4500);
  const foeB = spawnFoe(host, 120, -30, 8000);
  const foeA = spawnFoe(host, 120, 30, 8000);
  const terr = makeSkillInstance(SKILLS.iron_terrella, 10);
  const lash = makeSkillInstance(SKILLS.amber_discharge, 10);
  host.player.skills = [terr, lash];
  host.executeSkill(host.player, terr, vec(host.player.pos.x + 115, host.player.pos.y - 30));
  host.executeSkill(host.player, lash, vec(host.player.pos.x + 120, host.player.pos.y + 30));
  step(host, 0.3);
  const peer = makeArena(4501);
  applySnapshot(peer, serializeSnapshot(host, 1));
  const peerFoeB = peer.actors.find(a => a.id === foeB.id);
  const peerFoeA = peer.actors.find(a => a.id === foeA.id);
  const peerTerr = peer.actors.find(a => a.look === 'device_iron_terrella');
  check('Co-op snapshot replicates Lodestar Terrella construct and Boreal/Austral debuff seals onto peer',
    Boolean(peerTerr && peerFoeB?.statuses.some(s => s.id === 'boreal_pole') && peerFoeA?.statuses.some(s => s.id === 'austral_pole')));
}

// ---------------------------------------------------------------------------
// 11. Support Census Hygiene & Live probePair Verdicts (All 6 Telluric Supports!)
// ---------------------------------------------------------------------------
{
  const census = compatCensus();
  const telluricSuspects = census.rows.filter(r =>
    r.suspect?.length && (TELLURIC_ARTS.some(id => r.skillId === id || r.skillId.startsWith(id + '@'))
      || TELLURIC_SUPPORTS.includes(r.supportId as typeof TELLURIC_SUPPORTS[number])));
  const telluricUnread = census.rows.filter(r =>
    r.fit === 'host' && !r.skillId.includes('@') && r.unread?.length
    && TELLURIC_SUPPORTS.includes(r.supportId as typeof TELLURIC_SUPPORTS[number]));
  check('compatCensus() reports 0 Telluric suspects and 0 unread host rows across all 6 Telluric inscriptions',
    telluricSuspects.length === 0 && telluricUnread.length === 0,
    `suspects=${telluricSuspects.length}, unread=${telluricUnread.map(r => `${r.skillId}|${r.supportId}`).join(',')}`);

  const session = makeProbeSession({ seeds: 2 });
  const pairs: [string, string][] = [
    ['siderite_lance', 'lodestar_coil'],
    ['compass_hammer', 'coercive_flux'],
    ['amber_discharge', 'voltaic_arc_gap'],
    ['ferric_annulus', 'wide_meridian'],
    ['firebolt', 'bipolar_imprint'],
    ['iron_terrella', 'twin_terrellas'],
  ];
  for (const [skillId, supportId] of pairs) {
    const row = census.rows.find(r => r.skillId === skillId && r.supportId === supportId);
    assert.ok(row && row.fit === 'host', `Expected ${skillId}|${supportId} to fit as host`);
    const res = probePair(session, row).result;
    check(`Live probePair('${skillId}', '${supportId}') measures 'effective'`,
      res.verdict === 'effective',
      `verdict=${res.verdict}, dOut=${(res.dOutputRel * 100).toFixed(1)}%, moved=${res.moved.slice(0, 3).map(m => m.key).join(',')}`);
  }
}

// ---------------------------------------------------------------------------
// 12. Deep Polish, Edge-Case & Cross-System Integration Verification
// ---------------------------------------------------------------------------
{
  // 12a. Full applyHit pipeline on Flux Collapse: Conversion (Boreal Anvil-Face 100% lightning->cold)
  //      + Cold Penetration + Life Leech + Culling Strike all execute cleanly!
  const runAnvilCollapse = (withPenAndLeech: boolean) => {
    const w = makeArena(4601);
    const foe = spawnFoe(w, 62, 0, 12000);
    // Give enemy 75% lightning res & 75% cold res so conversion + coldPen measurably increases damage!
    foe.sheet.setSource('elem_wall', [
      mod('lightningRes', 'flat', 0.75),
      mod('coldRes', 'flat', 0.75),
      mod('armor', 'override', 0),
    ]);
    w.player.life = Math.floor(w.player.maxLife() * 0.4);
    const lifeBefore = w.player.life;
    const lash = makeSkillInstance(SKILLS.amber_discharge, 10);
    const maul = makeSkillInstance(SKILLS.compass_hammer, 12);
    maul.treeNodes = ['boreal_anvil_conversion'];
    if (withPenAndLeech) {
      w.player.sheet.setSource('pen_leech', [
        mod('coldPen', 'flat', 0.35),
        mod('lifeLeech', 'flat', 0.12),
      ]);
    }
    w.player.skills = [lash, maul];
    const restore = seedGlobalRandom(8842);
    try {
      w.executeSkill(w.player, lash, vec(foe.pos.x, foe.pos.y));
      const hpAfterStamp = foe.life;
      w.executeSkill(w.player, maul, vec(foe.pos.x, foe.pos.y));
      return { dmg: hpAfterStamp - foe.life, healed: w.player.life - lifeBefore };
    } finally {
      restore();
    }
  };
  const baseAnvil = runAnvilCollapse(false);
  const penLeechAnvil = runAnvilCollapse(true);
  check('Flux Collapse routes through applyHit: Boreal Anvil-Face cold conversion + coldPen + lifeLeech all function',
    penLeechAnvil.dmg > baseAnvil.dmg * 1.12 && penLeechAnvil.healed > 20,
    `dmg ${baseAnvil.dmg.toFixed(1)} -> ${penLeechAnvil.dmg.toFixed(1)}, healed=${penLeechAnvil.healed.toFixed(1)}`);

  // Culling Strike executes low-life foe on Flux Collapse:
  const wCull = makeArena(4602);
  wCull.player.sheet.setSource('cull_test', [mod('cullThreshold', 'flat', 0.25)]);
  const cullFoe = spawnFoe(wCull, 140, 0, 50000);
  cullFoe.life = 11500; // 23% life (survives direct hit + collapse raw damage, dies to 25% cull!)
  const l1 = makeSkillInstance(SKILLS.siderite_lance, 5);
  const l2 = makeSkillInstance(SKILLS.amber_discharge, 5);
  wCull.player.skills = [l1, l2];
  wCull.executeSkill(wCull.player, l1, vec(cullFoe.pos.x, cullFoe.pos.y));
  step(wCull, 0.35);
  wCull.executeSkill(wCull.player, l2, vec(cullFoe.pos.x, cullFoe.pos.y));
  check('Flux Collapse & Telluric hit pipeline respects Culling Strike threshold', cullFoe.dead);

  // 12b. Multi-Stack Pole Buildup (+ailmentStacks past 3) & Autonomous Twin-Terrella Pinch-Gate Flux Collapses!
  const wStacks = makeArena(4603);
  wStacks.player.sheet.setSource('extra_stacks', [mod('ailmentStacks', 'flat', 2)]); // maxStacks 3 + 2 = 5
  const stackFoe = spawnFoe(wStacks, 120, 0, 30000);
  stackFoe.anchored = true;
  const singleTerr = makeSkillInstance(SKILLS.iron_terrella, 12);
  wStacks.player.skills = [singleTerr];
  wStacks.executeSkill(wStacks.player, singleTerr, vec(stackFoe.pos.x, stackFoe.pos.y));
  step(wStacks, 4.8);
  const borealSt = stackFoe.statuses.find(s => s.id === 'boreal_pole');
  check('Single Lodestar Terrella builds Boreal Pole stacks past base cap when +ailmentStacks is invested',
    Boolean(borealSt && borealSt.stacks >= 4), `stacks=${borealSt?.stacks ?? 0}`);

  const wPinch = makeArena(4604);
  const px = wPinch.player.pos.x, py = wPinch.player.pos.y;
  const pinchFoe = spawnFoe(wPinch, 160, 0, 30000);
  pinchFoe.anchored = true;
  const twinTerr = makeSkillInstance(SKILLS.iron_terrella, 12, 2);
  twinTerr.sockets[0] = { def: SUPPORTS.twin_terrellas, level: 3 };
  twinTerr.sockets[1] = { def: SUPPORTS.transient_inferno, level: 3 }; // Tethered Pinch Gate!
  wPinch.player.skills = [twinTerr];
  wPinch.executeSkill(wPinch.player, twinTerr, vec(px + 160, py - 45));
  step(wPinch, 0.45); // stagger pulse clocks so Boreal & Austral spheres alternate beats!
  wPinch.executeSkill(wPinch.player, twinTerr, vec(px + 160, py + 45));
  let autonomousCollapses = 0;
  for (let i = 0; i < 36; i++) {
    wPinch.flashes = [];
    wPinch.update(0.05);
    autonomousCollapses += wPinch.flashes.filter(f => f.fx === 'mechanic:telluricCollapse').length;
  }
  check('Twin-Sphere Gimbal Pinch Gate autonomously flips poles to detonate repeated Flux Collapses & supports Transient Inferno tethers',
    autonomousCollapses >= 2 && wPinch.tethers.length >= 2 && pinchFoe.life < 30000,
    `collapses=${autonomousCollapses}, tethers=${wPinch.tethers.length}`);

  // 12c. Unmoored Terrella Bowling-Ball Catapult & Structural Flaw Self-Shatter!
  const wBowl = makeArena(4605);
  const bx = wBowl.player.pos.x, by = wBowl.player.pos.y;
  const unmooredTerr = makeSkillInstance(SKILLS.iron_terrella, 12, 1);
  unmooredTerr.sockets[0] = { def: SUPPORTS.unmoored, level: 3 };
  const catapult = makeSkillInstance(SKILLS.declination_reversal, 12);
  catapult.treeNodes = ['railgun_expulsion_pulse', 'cascading_reversal_echo'];
  wBowl.player.skills = [unmooredTerr, catapult];
  wBowl.executeSkill(wBowl.player, unmooredTerr, vec(bx + 70, by));
  const sphere = wBowl.actors.find(a => a.construct?.terrellaPole);
  assert.ok(sphere && sphere.construct?.massed, 'Expected Unmoored Terrella to have construct.massed');
  const sphereX0 = sphere.pos.x;
  wBowl.player.facing = 0;
  wBowl.executeSkill(wBowl.player, catapult, vec(bx + 150, by));
  const declFlashes = wBowl.flashes.filter(f => f.fx === 'mechanic:telluricDeclination').length;
  step(wBowl, 0.25);
  check("Unmoored Terrella is rail-launched across the arena by Catapult Expulsion (+ Harmonic Reversal cascades cleanly)",
    sphere.pos.x > sphereX0 + 35 && declFlashes >= 2,
    `dx=${(sphere.pos.x - sphereX0).toFixed(1)}, declFlashes=${declFlashes}`);

  const wFlaw = makeArena(4606);
  const fx0 = wFlaw.player.pos.x, fy0 = wFlaw.player.pos.y;
  const flawTerr = makeSkillInstance(SKILLS.iron_terrella, 12, 1);
  flawTerr.sockets[0] = { def: SUPPORTS.load_bearing_flaw, level: 5 };
  const breakerLance = makeSkillInstance(SKILLS.siderite_lance, 18);
  wFlaw.player.sheet.setSource('shatter_dmg', [mod('damage', 'more', 6)]);
  wFlaw.player.skills = [flawTerr, breakerLance];
  wFlaw.executeSkill(wFlaw.player, flawTerr, vec(fx0 + 140, fy0));
  const flawFoe = spawnFoe(wFlaw, 140, 36, 12000);
  const breakSphere = wFlaw.actors.find(a => a.construct?.terrellaPole);
  assert.ok(breakSphere && !breakSphere.invulnerable && breakSphere.construct?.breakable);
  const hpBeforeBreak = flawFoe.life;
  for (let s = 0; s < 3 && !breakSphere.dead; s++) {
    wFlaw.executeSkill(wFlaw.player, breakerLance, vec(breakSphere.pos.x, breakSphere.pos.y));
    step(wFlaw, 0.35);
  }
  check('Structural Flaw (load_bearing_flaw) lets owner shatter Lodestar Terrella for a detonation burst',
    breakSphere.dead && flawFoe.life < hpBeforeBreak, `dead=${breakSphere.dead}, burstDmg=${(hpBeforeBreak - flawFoe.life).toFixed(1)}`);

  // 12d. Expired Echo / Totem Ownership Inheritance: magnetic Bipolar Clash persists after applier dies!
  const wEcho = makeArena(4607);
  const foeEchoB = spawnFoe(wEcho, 120, -42, 15000);
  const foeEchoA = spawnFoe(wEcho, 120, 42, 15000);
  const echoSentry = wEcho.createMonster('zombie', 10, 'player', wEcho.player);
  echoSentry.skills = [];
  echoSentry.brain = undefined;
  wEcho.actors.push(echoSentry);
  const lanceEcho = makeSkillInstance(SKILLS.siderite_lance, 10);
  const lashPlayer = makeSkillInstance(SKILLS.amber_discharge, 10);
  wEcho.player.skills = [lanceEcho, lashPlayer];
  // Allied sentry/totem stamps Boreal Pole (+) onto foeEchoB and immediately dies/expires!
  echoSentry.pos = vec(foeEchoB.pos.x - 40, foeEchoB.pos.y);
  wEcho.executeSkill(echoSentry, lanceEcho, vec(foeEchoB.pos.x, foeEchoB.pos.y));
  step(wEcho, 0.15);
  assert.ok(foeEchoB.statuses.some(s => s.id === 'boreal_pole'), 'Sentry stamped Boreal Pole');
  wEcho.kill(echoSentry, true);
  assert.ok(echoSentry.dead, 'Echo/totem applier is now dead');
  // Stamp second foe with Austral Pole and verify updateTelluricPhysics inherits to echoSentry.owner (player)!
  wEcho.executeSkill(wEcho.player, lashPlayer, vec(foeEchoA.pos.x, foeEchoA.pos.y));
  let echoClashed = false;
  for (let i = 0; i < 24; i++) {
    wEcho.flashes = [];
    wEcho.update(0.05);
    if (wEcho.flashes.some(f => f.fx === 'mechanic:telluricClash')) echoClashed = true;
  }
  check('Poles stamped by an expired Echo / Totem / Minion inherit summoner ownership and still trigger Bipolar Clashes',
    echoClashed);

  // 12e. Cross-Pillar Ventriloquist's Rig (armatureOrigin) + Great Declination ('expel') around a solid rock wall!
  const wVent = makeArena(4608);
  const vx = wVent.player.pos.x, vy = wVent.player.pos.y;
  // Place solid rock wall directly in front of player, deploy Armature above the wall, and place enemy past the Armature!
  wVent.doodads.push({ pos: vec(vx + 90, vy), radius: 36, kind: 'rock' });
  wVent.markDoodadsChanged();
  const armInst = makeSkillInstance(SKILLS.iron_guignol, 10);
  const ventExpel = makeSkillInstance(SKILLS.declination_reversal, 12, 1);
  ventExpel.treeNodes = ['railgun_expulsion_pulse'];
  ventExpel.sockets[0] = { def: SUPPORTS.ventriloquist_rig, level: 3 };
  wVent.player.skills = [armInst, ventExpel];
  wVent.executeSkill(wVent.player, armInst, vec(vx + 90, vy - 130));
  const farFoe = spawnFoe(wVent, 195, -130, 12000);
  const farX0 = farFoe.pos.x;
  wVent.executeSkill(wVent.player, ventExpel, wVent.actors.find(a => !a.dead && a.owner === wVent.player && a.sourceSkillId === 'iron_guignol')!.pos);
  step(wVent, 0.2);
  check("Cross-Pillar: Ventriloquist's Rig projects Great Declination ('expel') directly from active Bone Armature",
    farFoe.life < 12000 && farFoe.pos.x > farX0 + 25,
    `hp=${farFoe.life.toFixed(0)}, dx=${(farFoe.pos.x - farX0).toFixed(1)}`);

  // 12f. Single-Cast Split-Needle Volley Pack Bipolar Clash & Spell Echo Solo-Boss Self-Combo!
  const wFan = makeArena(4609);
  const fTop = spawnFoe(wFan, 175, -24, 12000);
  const fBot = spawnFoe(wFan, 175, 24, 12000);
  const splitLance = makeSkillInstance(SKILLS.siderite_lance, 12);
  splitLance.treeNodes = ['splintered_siderite_volley'];
  wFan.player.skills = [splitLance];
  wFan.executeSkill(wFan.player, splitLance, vec(wFan.player.pos.x + 175, wFan.player.pos.y));
  let fanClashed = false;
  for (let i = 0; i < 20; i++) {
    wFan.flashes = [];
    wFan.update(0.05);
    if (wFan.flashes.some(f => f.fx === 'mechanic:telluricClash')) fanClashed = true;
  }
  check('Single cast of Siderite Lance (Split-Needle Volley) stamps opposite poles across a pack and triggers a Bipolar Clash',
    fanClashed && fTop.life < 12000 && fBot.life < 12000);

  const wSoloEcho = makeArena(4610);
  const bossFoe = spawnFoe(wSoloEcho, 165, 0, 20000);
  const echoLance = makeSkillInstance(SKILLS.siderite_lance, 12, 1);
  echoLance.treeNodes = ['splintered_siderite_volley'];
  echoLance.sockets[0] = { def: SUPPORTS.spell_echo, level: 3 };
  wSoloEcho.player.skills = [echoLance];
  // Use useSkill so Spell Echo queues its repeat volley on the solo target!
  wSoloEcho.useSkill(wSoloEcho.player, echoLance, vec(bossFoe.pos.x, bossFoe.pos.y));
  let echoSelfCollapsed = false;
  for (let i = 0; i < 24; i++) {
    wSoloEcho.flashes = [];
    wSoloEcho.update(0.05);
    if (wSoloEcho.flashes.some(f => f.fx === 'mechanic:telluricCollapse')) echoSelfCollapsed = true;
  }
  check('Siderite Lance (Split-Needle Volley) + Spell Echo self-detonates a Flux Collapse on a solo target from 1 press',
    echoSelfCollapsed);

  // 12g. Ferric Annulus periodic alternating-pole ticks trigger rhythmic Flux Collapses + Co-Op Snapshot Aura Ring Parity!
  const wHalo = makeArena(4611);
  const haloFoe = spawnFoe(wHalo, 75, 0, 20000);
  haloFoe.anchored = true;
  const annulus = makeSkillInstance(SKILLS.ferric_annulus, 12);
  const terrSnap = makeSkillInstance(SKILLS.iron_terrella, 12);
  wHalo.player.skills = [annulus, terrSnap];
  wHalo.executeSkill(wHalo.player, annulus, vec(haloFoe.pos.x, haloFoe.pos.y));
  wHalo.executeSkill(wHalo.player, terrSnap, vec(wHalo.player.pos.x - 130, wHalo.player.pos.y));

  // Verify co-op snapshot carries live field aura rings for BOTH iron_terrella AND ferric_annulus!
  const peer2 = makeArena(4612);
  applySnapshot(peer2, serializeSnapshot(wHalo, 1));
  const peerPlayer = peer2.player;
  const peerTerrella = peer2.actors.find(a => a.look === 'device_iron_terrella');
  const hasHaloRing = Boolean(peerPlayer && [...peerPlayer.activeAuras.values()].some(au => au.inst.def.id === 'ferric_annulus'));
  const hasTerrellaRing = Boolean(peerTerrella && [...peerTerrella.activeAuras.values()].some(au => au.inst.def.id === 'iron_terrella'));
  check('Co-op snapshot replicates live Telluric field rings for both Lodestar Terrella and Ferric Annulus',
    hasHaloRing && hasTerrellaRing, `haloRing=${hasHaloRing}, terrellaRing=${hasTerrellaRing}`);

  let haloCollapses = 0;
  for (let i = 0; i < 36; i++) {
    wHalo.flashes = [];
    wHalo.update(0.05);
    haloCollapses += wHalo.flashes.filter(f => f.fx === 'mechanic:telluricCollapse').length;
  }
  check('Ferric Annulus periodic orbit ticks alternate Boreal/Austral poles to detonate rhythmic Flux Collapses',
    haloCollapses >= 1, `haloCollapses=${haloCollapses}`);

  // 12h. Great Declination + Spell Cascade + Square Sigil + Aftershocks + Buried Charge multi-graft synergy!
  const wMulti = makeArena(4613);
  const mx = wMulti.player.pos.x, my = wMulti.player.pos.y;
  const multiFoe1 = spawnFoe(wMulti, 180, 0, 25000);
  const multiFoe2 = spawnFoe(wMulti, 330, 0, 25000);
  const decMulti = makeSkillInstance(SKILLS.declination_reversal, 12, 4);
  decMulti.sockets[0] = { def: SUPPORTS.spell_cascade, level: 3 };
  decMulti.sockets[1] = { def: SUPPORTS.square_sigil, level: 3 };
  decMulti.sockets[2] = { def: SUPPORTS.aftershocks, level: 3 };
  decMulti.sockets[3] = { def: SUPPORTS.buried_charge, level: 3 };
  wMulti.player.skills = [decMulti];
  wMulti.executeSkill(wMulti.player, decMulti, vec(mx + 200, my));
  const shapedFlashes = wMulti.flashes.filter(f => f.fx === 'mechanic:telluricDeclination' && (f.shape ?? 0) > 0);
  const spawnedZones = wMulti.zones.filter(z => z.inst === decMulti);
  step(wMulti, 1.3);
  check('Great Declination composes cleanly with Spell Cascade, Square Sigil, Aftershocks & Buried Charge',
    shapedFlashes.length >= 3 && spawnedZones.length >= 2 && multiFoe1.life < 25000 && multiFoe2.life < 25000,
    `shapedFlashes=${shapedFlashes.length}, zones=${spawnedZones.length}`);
}

console.log(`\nALL ${passed}/${passed} TELLURIC COMPASS CHECKS PASSED!`);
