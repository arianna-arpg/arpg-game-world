// ---------------------------------------------------------------------------
// probe_armatures.ts
// Comprehensive end-to-end QA & cross-game integration probe for Track A
// Pillar #3 (Strings of the Bone Armature — Articulated Proxy-Casting Figures):
//   - 6 Arts: iron_guignol, porcelain_manikin, voltaic_caryatid,
//             reel_the_strings, crux_pirouette, curtain_transposition
//   - 6 Inscriptions: gilded_crux, twin_strings, razor_catenary,
//                     long_skein, ventriloquist_rig, quicksilver_joints
//   - 6 Full 15-node Art Specialization Trees (ARMATURE_TREES, 48 leaf routes)
//   - Deploy Arrival Slam, Live Catenary Wire-Shear, Re-Press Glide-Sweep,
//     Alternating Twin-Crux Rotation & Leash Snap-Back
//   - Dual-Origin Pincer Relay (Melee, Nova, Projectile, Ground, Writ)
//   - Cross-Pillar Armature -> Optical Speculum Corner Refraction
//   - Ventriloquist's Rig Pure Proxy Origin Around Solid Walls
//   - Choreography Commands (Reel Scissor+Pull, Pirouette Cyclone+Overcharge,
//     Curtain Transposition Body-Swap+Dual Shatter+Ward)
//   - Global armatureGain Non-Double-Dip Law, Co-op Snapshot Parity,
//     Save/Wire Roundtrips, Census Hygiene & Live probePair Verification
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { ARMATURE_TREES } from '../src/data/armatureTrees';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { ITEM_AFFIXES } from '../src/data/itemaffixes';
import { COMBO_RULES } from '../src/data/combos';
import { UNIQUES } from '../src/data/uniques';
import { validateContent } from '../src/data/validate';
import { mechanicTopic } from '../src/meta/mechanics';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { compatCensus, makeProbeSession, probePair } from '../src/sim/compat';
import {
  instanceArmature, instanceCastCycle, instanceChannel, instanceChargeCost,
  instanceDelivery, instanceEffects, makeSkillInstance,
} from '../src/engine/skills';
import { previewSkill } from '../src/engine/skillPreview';
import { forgeItem } from '../src/engine/itemgen';
import { mod, STAT_DEFS } from '../src/engine/stats';
import { comboStat } from '../src/engine/sequence';
import { dist, vec } from '../src/core/math';
import { rebuildSkill, serializeCharacter } from '../src/meta/character';
import { applySeatMeta, applySnapshot, serializeSeatMeta, serializeSnapshot } from '../src/net/snapshot';
import { PASSIVE_STAT_SYMBOLS, PASSIVE_TAG_SYMBOLS } from '../src/data/passiveNodeSymbols';

const ARMATURE_ARTS = [
  'iron_guignol', 'porcelain_manikin', 'voltaic_caryatid',
  'reel_the_strings', 'crux_pirouette', 'curtain_transposition',
] as const;

const ARMATURE_SUPPORTS = [
  'gilded_crux', 'twin_strings', 'razor_catenary',
  'long_skein', 'ventriloquist_rig', 'quicksilver_joints',
] as const;

const ARMATURE_STATS = [
  'armatureGain', 'armatureMaxCount', 'armatureRange', 'catenaryDamage', 'armatureOrigin',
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
  foe.pos.x = w.player.pos.x + dx;
  foe.pos.y = w.player.pos.y + dy;
  foe.sheet.setSource('qa_foe', [
    mod('moveSpeed', 'override', 0),
    mod('lifeRegen', 'override', 0),
    mod('evasion', 'override', 0),
    mod('blockChance', 'override', 0),
    mod('life', 'override', hpOverride),
  ]);
  foe.fillResources();
  w.actors.push(foe);
  return foe;
}

// 1. Boot Content Validation, Banner, Codex, Passive Symbols, Affixes, Combo & Uniques
{
  validateContent();
  check('validateContent() passes cleanly with all Armature arts, trees, inscriptions, affixes & uniques', true);

  for (const id of ARMATURE_ARTS) {
    check(`Art '${id}' registered with 'armature' tag and specialization tree`,
      Boolean(SKILLS[id] && SKILLS[id].tags.includes('armature') && SKILLS[id].tree === ARMATURE_TREES[id]));
  }
  for (const id of ARMATURE_SUPPORTS) {
    check(`Inscription '${id}' registered in SUPPORTS`, Boolean(SUPPORTS[id]));
  }
  for (const st of ARMATURE_STATS) {
    check(`Stat '${st}' registered in STAT_DEFS & PASSIVE_STAT_SYMBOLS`,
      Boolean(STAT_DEFS[st] && PASSIVE_STAT_SYMBOLS[st] && mechanicTopic('stat/' + st)));
  }
  check(`Tag 'armature' registered in PASSIVE_TAG_SYMBOLS`, Boolean(PASSIVE_TAG_SYMBOLS['armature']));

  const banner = MEMORY_BANNERS.find(b => b.id === 'strings_of_the_armature');
  check('Memory Banner strings_of_the_armature registered with all 6 Armature arts & 6 Armature inscriptions',
    Boolean(banner
      && ARMATURE_ARTS.every(id => banner.featured.some(f => f.kind === 'skill' && f.id === id))
      && ARMATURE_SUPPORTS.every(id => banner.featured.some(f => f.kind === 'support' && f.id === id))));

  const topic = mechanicTopic('rule/boneArmature');
  check('Codex topic rule/boneArmature resolves with related Armature stats',
    Boolean(topic && topic.title.includes('Bone armatures') && topic.related.includes('stat/armatureGain')));

  const affixIds = Object.keys(ITEM_AFFIXES);
  check('Gear & Reliquary affixes dmg_armature, relic_dmg_armature, armature_rigging, armature_catenary registered',
    affixIds.some(k => k.startsWith('dmg_armature'))
    && affixIds.some(k => k.startsWith('relic_dmg_armature'))
    && affixIds.some(k => k.startsWith('armature_rigging'))
    && affixIds.some(k => k.startsWith('armature_catenary')));

  check('Combo rule pas_de_deux registered', Boolean(COMBO_RULES['pas_de_deux']));
  const u1 = forgeItem({ uniqueId: 'dramaturges_crux_grips', ilvl: 20 });
  const u2 = forgeItem({ uniqueId: 'visage_of_the_porcelain_troupe', ilvl: 20 });
  check('Uniques dramaturges_crux_grips and visage_of_the_porcelain_troupe forge cleanly',
    Boolean(UNIQUES['dramaturges_crux_grips'] && UNIQUES['visage_of_the_porcelain_troupe'] && u1 && u2));
}

// 2. Deploy Arrival Slam, Live Catenary Tether & Wire-Shear, Re-Press Glide-Sweep & Twin-Crux Rotation
{
  const w = makeArena(3001);
  const guignolInst = makeSkillInstance(SKILLS.iron_guignol, 10, 3);
  w.player.skills[0] = guignolInst;

  const arrivalFoe = spawnFoe(w, 220, 0);
  const wireFoe = spawnFoe(w, 110, 0);
  const transitFoe = spawnFoe(w, 220, 100);
  const glideEndFoe = spawnFoe(w, 220, 200);

  const ok1 = w.executeSkill(w.player, guignolInst, vec(w.player.pos.x + 220, w.player.pos.y));
  check('Iron Guignol deploys and Arrival Slam damages target at placement point',
    ok1 && arrivalFoe.life < arrivalFoe.maxLife(),
    `arrivalFoe hp=${arrivalFoe.life.toFixed(1)}/${arrivalFoe.maxLife()}`);

  const armActors = w.actors.filter(a => !a.dead && a.sourceSkillId === 'iron_guignol');
  const armId = armActors[0]?.id;
  const hasTether = w.tethers.some(t => (t.a === w.player && t.b === armActors[0]) || (t.b === w.player && t.a === armActors[0]));
  check('Deployed Armature spawns untargetable construct linked by live Catenary Tether',
    armActors.length === 1 && armActors[0].untargetable && hasTether);

  // Step 0.8s so Catenary Wire-Shear cuts wireFoe standing directly on the line between player and Guignol
  step(w, 0.8);
  check('Live Catenary Wire shears enemies standing between caster and Armature',
    wireFoe.life < wireFoe.maxLife(),
    `wireFoe hp=${wireFoe.life.toFixed(1)}/${wireFoe.maxLife()}`);

  // Re-press while at 1/1 capacity: glides SAME actor across transitFoe onto glideEndFoe!
  const ok2 = w.executeSkill(w.player, guignolInst, vec(w.player.pos.x + 220, w.player.pos.y + 200));
  step(w, 0.3);
  const armAfter = w.actors.filter(a => !a.dead && a.sourceSkillId === 'iron_guignol');
  check('Re-pressing Iron Guignol at capacity preserves the existing actor and glides it to new mark',
    ok2 && armAfter.length === 1 && armAfter[0].id === armId && dist(armAfter[0].pos, vec(w.player.pos.x + 220, w.player.pos.y + 200)) < 20);
  check('Armature glide-sweep carves enemies along the transit corridor AND slams at arrival',
    transitFoe.life < transitFoe.maxLife() && glideEndFoe.life < glideEndFoe.maxLife(),
    `transit=${transitFoe.life.toFixed(1)}, end=${glideEndFoe.life.toFixed(1)}`);

  // Socket Twin-Crux Rigging (+1 armatureMaxCount): deploys 2nd Guignol, then 3rd & 4th presses alternate!
  guignolInst.sockets[0] = { def: SUPPORTS.twin_strings, level: 5 };
  w.executeSkill(w.player, guignolInst, vec(w.player.pos.x - 180, w.player.pos.y));
  const twinList = w.actors.filter(a => !a.dead && a.sourceSkillId === 'iron_guignol');
  check('Twin-Crux Rigging raises active Armature capacity to 2 simultaneous figures', twinList.length === 2);

  const firstId = twinList[0].id;
  const secondId = twinList[1].id;
  w.executeSkill(w.player, guignolInst, vec(w.player.pos.x, w.player.pos.y - 160));
  step(w, 0.25);
  w.executeSkill(w.player, guignolInst, vec(w.player.pos.x, w.player.pos.y + 160));
  step(w, 0.25);
  const p1 = w.actors.find(a => a.id === firstId)!;
  const p2 = w.actors.find(a => a.id === secondId)!;
  check('Successive re-presses at 2/2 capacity alternate cleanly across both Armatures',
    dist(p1.pos, vec(w.player.pos.x, w.player.pos.y - 160)) < 25
    && dist(p2.pos, vec(w.player.pos.x, w.player.pos.y + 160)) < 25);
}

// 3. Leash Span Snap-Back Law + Porcelain Manikin Stage-Rime Pulse
{
  const w = makeArena(3002);
  const manikinInst = makeSkillInstance(SKILLS.porcelain_manikin, 10, 3);
  w.player.skills[0] = manikinInst;
  const rimeFoe = spawnFoe(w, 180, 0);

  w.executeSkill(w.player, manikinInst, vec(w.player.pos.x + 180, w.player.pos.y));
  const hpAfterArrival = rimeFoe.life;
  // Move rimeFoe slightly off the catenary line (at 180, 55 — within 100 pulseRadius, outside 14 catenaryWidth)
  rimeFoe.pos.y = w.player.pos.y + 55;
  step(w, 1.5);
  check('Porcelain Manikin emits periodic Stage-Rime pulses that chill and damage nearby foes',
    rimeFoe.life < hpAfterArrival && rimeFoe.statuses.some(s => s.id === 'chill'));

  // Walk player 620px away (exceeding 520 leashRange) -> Manikin snaps back to shoulder!
  const doll = w.actors.find(a => !a.dead && a.sourceSkillId === 'porcelain_manikin')!;
  w.player.pos.x -= 620;
  step(w, 0.1);
  check('Walking beyond Catenary Span snaps Armature back to orbit caster shoulder',
    dist(w.player.pos, doll.pos) < 85, `dist=${dist(w.player.pos, doll.pos).toFixed(1)}`);
}

// 4. Dual-Origin Pincer Relay across Melee, Nova, Projectile, Ground & Living Writ
{
  const w = makeArena(3003);
  const caryatidInst = makeSkillInstance(SKILLS.voltaic_caryatid, 10, 3);
  const cleaveInst = makeSkillInstance(SKILLS.cleave, 10, 3);
  const novaInst = makeSkillInstance(SKILLS.frost_nova, 10, 3);
  const boltInst = makeSkillInstance(SKILLS.firebolt, 10, 3);
  const writInst = makeSkillInstance(SKILLS.fulgur_writ, 10, 3);
  w.player.skills[0] = caryatidInst;
  w.player.skills[1] = cleaveInst;
  w.player.skills[2] = novaInst;
  w.player.skills[3] = boltInst;
  w.player.skills[4] = writInst;

  // Place Caryatid 320px North at (0, -320)
  w.executeSkill(w.player, caryatidInst, vec(w.player.pos.x, w.player.pos.y - 320));
  const localFoe = spawnFoe(w, 55, 0);
  const proxyFoe = spawnFoe(w, 55, -320);

  // 4a. Melee relay (Cleave)
  w.executeSkill(w.player, cleaveInst, vec(w.player.pos.x + 120, w.player.pos.y - 320));
  check('Direct Melee (Cleave) relays through distant Armature to strike enemies at Armature origin',
    proxyFoe.life < proxyFoe.maxLife(), `proxyFoe hp=${proxyFoe.life.toFixed(1)}`);

  // 4b. Nova relay (Frost Nova)
  step(w, 0.45);
  const localBeforeNova = localFoe.life;
  const proxyBeforeNova = proxyFoe.life;
  w.executeSkill(w.player, novaInst, vec(w.player.pos.x + 55, w.player.pos.y));
  check('Direct Nova (Frost Nova) erupts simultaneously around both caster AND distant Armature',
    localFoe.life < localBeforeNova && proxyFoe.life < proxyBeforeNova);

  // 4c. Projectile pincer convergence (Firebolt)
  step(w, 0.45);
  const crossFoe = spawnFoe(w, 220, -160);
  w.executeSkill(w.player, boltInst, vec(crossFoe.pos.x, crossFoe.pos.y));
  const projs = w.projectiles.filter(p => p.inst === boltInst);
  check('Direct Projectile (Firebolt) fires converging crossfire from both caster and Armature',
    projs.length >= 2);
  step(w, 0.9);
  check('Converging Firebolt crossfire strikes target', crossFoe.life < crossFoe.maxLife());

  // 4d. Living Writ relay (Fulgur Writ)
  step(w, 0.45);
  const farWritFoe = spawnFoe(w, 0, -560); // 560px North: beyond player's 460 castRange, inside Caryatid's 460 castRange!
  w.executeSkill(w.player, writInst, vec(farWritFoe.pos.x, farWritFoe.pos.y));
  step(w, 0.8);
  check('Living Writ relayed through distant Armature reaches and binds foes beyond player castRange',
    farWritFoe.life < farWritFoe.maxLife());
}

// 5. Cross-Pillar Synergy: Armature Relay -> Silvered Speculum Corner Refraction!
{
  const w = makeArena(3004);
  const px = w.player.pos.x, py = w.player.pos.y;
  const caryatidInst = makeSkillInstance(SKILLS.voltaic_caryatid, 10, 3);
  const specInst = makeSkillInstance(SKILLS.silvered_speculum, 10, 3);
  const rayInst = makeSkillInstance(SKILLS.heliostat_ray, 10, 3);
  w.player.skills[0] = caryatidInst;
  w.player.skills[1] = specInst;
  w.player.skills[2] = rayInst;

  // Plant from the northwest so the pane banks the proxy's eastbound ray north.
  // The two legs spend 130 + 86 of the ray's 264 reach.
  w.executeSkill(w.player, caryatidInst, vec(px, py - 100));
  w.player.pos = vec(px + 80, py - 150);
  const pane = vec(px + 130, py - 100);
  w.executeSkill(w.player, specInst, pane);
  w.player.pos = vec(px, py);
  w.doodads.push(
    { pos: vec(px + 65, py - 143), radius: 24, kind: 'rock' },
    { pos: vec(px + 65, py - 50), radius: 24, kind: 'rock' },
  );
  w.markDoodadsChanged();
  const hiddenFoe = spawnFoe(w, 130, -186);
  assert.ok(!w.lineOfFire(w.player.pos, pane) && !w.lineOfFire(vec(px, py - 100), hiddenFoe.pos));
  w.executeSkill(w.player, rayInst, pane);
  check('Cross-Pillar: a Caryatid relays Surveyor’s Ray into an angled Silvered Speculum around cover',
    hiddenFoe.life < hiddenFoe.maxLife(), `hiddenFoe hp=${hiddenFoe.life.toFixed(1)}`);
}

// 6. Ventriloquist's Rig (armatureOrigin) Pure Proxy Origin Around Solid Stone Walls
{
  const w = makeArena(3005);
  const px = w.player.pos.x, py = w.player.pos.y;
  const manikinInst = makeSkillInstance(SKILLS.porcelain_manikin, 10, 3);
  const novaInst = makeSkillInstance(SKILLS.frost_nova, 10, 3);
  novaInst.sockets[0] = { def: SUPPORTS.ventriloquist_rig, level: 5 };
  w.player.skills[0] = manikinInst;
  w.player.skills[1] = novaInst;

  w.executeSkill(w.player, manikinInst, vec(px + 200, py));
  w.doodads.push({ pos: vec(px + 110, py), radius: 40, kind: 'rock' });
  const nearPlayerFoe = spawnFoe(w, 35, 0);
  const nearManikinFoe = spawnFoe(w, 245, 0);

  w.executeSkill(w.player, novaInst, vec(nearManikinFoe.pos.x, nearManikinFoe.pos.y));
  check("Ventriloquist's Rig originates Frost Nova directly out of Porcelain Manikin (hitting distant foe, not player feet)",
    nearManikinFoe.life < nearManikinFoe.maxLife() && nearPlayerFoe.life === nearPlayerFoe.maxLife());
}

// 7. Choreography Commands: Reel the Strings, Crux Pirouette, Curtain Transposition + Pas de Deux Combo
{
  const w = makeArena(3006);
  w.player.sheet.setSource('combo_test', [mod(comboStat('pas_de_deux'), 'flat', 1)]);
  const guignolInst = makeSkillInstance(SKILLS.iron_guignol, 10, 3);
  guignolInst.sockets[0] = { def: SUPPORTS.twin_strings, level: 5 };
  const reelInst = makeSkillInstance(SKILLS.reel_the_strings, 10, 3);
  const pirouetteInst = makeSkillInstance(SKILLS.crux_pirouette, 10, 3);
  const transposeInst = makeSkillInstance(SKILLS.curtain_transposition, 10, 3);
  w.player.skills[0] = guignolInst;
  w.player.skills[1] = reelInst;
  w.player.skills[2] = pirouetteInst;
  w.player.skills[3] = transposeInst;

  // Deploy 2 Guignols wide apart: (200, -140) and (200, +140)
  w.executeSkill(w.player, guignolInst, vec(w.player.pos.x + 200, w.player.pos.y - 140));
  w.executeSkill(w.player, guignolInst, vec(w.player.pos.x + 200, w.player.pos.y + 140));

  const dragFoe = spawnFoe(w, 200, -80);
  const focalPt = vec(w.player.pos.x + 200, w.player.pos.y);
  const distBefore = dist(dragFoe.pos, focalPt);

  w.executeSkill(w.player, reelInst, focalPt);
  const distAfter = dist(dragFoe.pos, focalPt);
  check('Reel the Strings drags enemies along wire corridors toward focal intersection and deals Cross-Wire Scissor damage',
    distAfter < distBefore && dragFoe.life < dragFoe.maxLife(),
    `dist ${distBefore.toFixed(1)} -> ${distAfter.toFixed(1)}`);
  check('Pas de Deux combo triggers taut_strings buff after casting two distinct Armature arts',
    w.player.buffs.has('taut_strings'));

  // Crux Pirouette: hits enemy near player AND enemy near Guignol, and overcharges Catenary Wires!
  const playerSideFoe = spawnFoe(w, -60, 0);
  const hpDragBeforePirouette = dragFoe.life;
  w.executeSkill(w.player, pirouetteInst, focalPt);
  const arms = w.actors.filter(a => !a.dead && a.sourceSkillId === 'iron_guignol');
  check('Crux Pirouette whirls around both caster and active Armatures while overcharging Catenary Wires',
    playerSideFoe.life < playerSideFoe.maxLife()
    && dragFoe.life < hpDragBeforePirouette
    && arms.every(a => (a.construct?.armatureOverchargeUntil ?? 0) > w.time));

  // Curtain Transposition: swaps player with Armature closest to aim, shatters BOTH endpoints, grants Ward!
  const startPlayerPos = vec(w.player.pos.x, w.player.pos.y);
  const targetArm = arms[0];
  const startArmPos = vec(targetArm.pos.x, targetArm.pos.y);
  const hpPlayerSideBeforeSwap = playerSideFoe.life;
  const hpDragBeforeSwap = dragFoe.life;
  w.executeSkill(w.player, transposeInst, startArmPos);
  check('Curtain Transposition exchanges positions between caster and active Armature',
    dist(w.player.pos, startArmPos) < 20 && dist(targetArm.pos, startPlayerPos) < 20);
  check('Curtain Transposition shatters enemies at both endpoints and grants Ward',
    playerSideFoe.life < hpPlayerSideBeforeSwap
    && dragFoe.life < hpDragBeforeSwap
    && w.player.ward > 0);
}

// 8. Global armatureGain Non-Double-Dip Law
{
  function measureRelayDamage(globalBonus: number, socketBonus: boolean): number {
    const w = makeArena(3008);
    if (globalBonus > 0) {
      w.player.sheet.setSource('global_arm', [mod('armatureGain', 'increased', globalBonus)]);
    }
    const gInst = makeSkillInstance(SKILLS.iron_guignol, 1, 3);
    if (socketBonus) gInst.sockets[0] = { def: SUPPORTS.gilded_crux, level: 1 };
    const nInst = makeSkillInstance(SKILLS.frost_nova, 1, 3);
    w.player.skills[0] = gInst;
    w.player.skills[1] = nInst;
    w.executeSkill(w.player, gInst, vec(w.player.pos.x + 260, w.player.pos.y));
    const foe = spawnFoe(w, 260, 45, 10000);
    seedGlobalRandom(9999);
    w.executeSkill(w.player, nInst, vec(foe.pos.x, foe.pos.y));
    return foe.maxLife() - foe.life;
  }
  const baseDmg = measureRelayDamage(0, false);
  const global50Dmg = measureRelayDamage(0.5, false);
  const bothDmg = measureRelayDamage(0.5, true);
  const ratioGlobal = global50Dmg / baseDmg;
  check('Global armatureGain (+50%) applies 1.5x once without double-dipping (not 2.25x)',
    Math.abs(ratioGlobal - 1.5) < 0.04, `ratio=${ratioGlobal.toFixed(3)}`);
  check('Skill-local Gilded Crux-Wire stacks multiplicatively on top of global armatureGain',
    bothDmg > global50Dmg * 1.15, `both=${bothDmg.toFixed(1)} vs global50=${global50Dmg.toFixed(1)}`);
}

// 9. Live previewSkill Rows & Co-op Snapshot Parity
{
  const w = makeArena(3009);
  const gInst = makeSkillInstance(SKILLS.porcelain_manikin, 10, 3);
  gInst.sockets[0] = { def: SUPPORTS.twin_strings, level: 5 };
  w.player.skills[0] = gInst;
  const rows = previewSkill(w.player, gInst).rows.map(r => r.key);
  check('previewSkill on Porcelain Manikin exposes cap, relay, arrival, sweep, catenary, span & stage pulse rows',
    ['armatureCap', 'armatureRelay', 'armatureArrival', 'armatureSweep', 'armatureCatenary', 'armatureSpan', 'armaturePulse']
      .every(k => rows.includes(k)), `keys=${rows.join(',')}`);

  const novaVent = makeSkillInstance(SKILLS.frost_nova, 10, 3);
  novaVent.sockets[0] = { def: SUPPORTS.ventriloquist_rig, level: 3 };
  const ventRows = previewSkill(w.player, novaVent).rows.map(r => r.key);
  check("previewSkill on Ventriloquist-rigged skill exposes 'armatureOrigin' row", ventRows.includes('armatureOrigin'));

  for (const cid of ['reel_the_strings', 'crux_pirouette', 'curtain_transposition'] as const) {
    const cRows = previewSkill(w.player, makeSkillInstance(SKILLS[cid], 10, 3)).rows.map(r => r.key);
    check(`previewSkill on '${cid}' exposes armatureCmdBurst & armatureCmdRange`,
      cRows.includes('armatureCmdBurst') && cRows.includes('armatureCmdRange'));
  }

  // Co-op snapshot parity: deploy Porcelain Manikin, serializeSnapshot -> applySnapshot onto peer world!
  w.executeSkill(w.player, gInst, vec(w.player.pos.x + 190, w.player.pos.y));
  const peer = makeArena(3010);
  const snap = serializeSnapshot(w, 1);
  applySnapshot(peer, snap);
  const peerHasDoll = peer.actors.some(a => a.look === 'device_porcelain_manikin');
  const peerHasWire = (peer.remoteSkillTethers ?? []).some(t => t.voice === 'catenary_silk');
  check('Co-op serializeSnapshot/applySnapshot replicates Armature construct look and Catenary Silk tether visual',
    peerHasDoll && peerHasWire);
}

// 10. All 48 Specialization Tree Leaf Routes Save & Co-op Seat Wire Roundtrips + Tree Buffs & Equipped Uniques
{
  let leafRoutes = 0;
  for (const id of ARMATURE_ARTS) {
    const def = SKILLS[id];
    const nodes = def.tree!.nodes!;
    const roots = nodes.filter(n => !n.links?.length && nodes.some(c => c.links?.includes(n.id)));
    for (const root of roots) {
      const mids = nodes.filter(n => n.links?.includes(root.id));
      for (const mid of mids) {
        const leaves = nodes.filter(n => n.links?.includes(mid.id));
        for (const leaf of leaves) {
          leafRoutes++;
          const w = makeArena(3100 + leafRoutes);
          const inst = makeSkillInstance(def, 20, 2);
          w.meta.knownSkills.set(id, inst);
          w.player.skills[0] = inst;
          for (const nid of [root.id, mid.id, leaf.id]) {
            w.pickTreeNode(id, nid);
            assert.ok(inst.treeNodes?.includes(nid), `pick ${id}:${nid}`);
          }
          const saved = rebuildSkill(serializeCharacter(w).knownSkills.find(k => k.skillId === id)!)!;
          assert.equal(canonical(instanceArmature(saved)), canonical(instanceArmature(inst)));
          assert.equal(canonical(instanceEffects(saved)), canonical(instanceEffects(inst)));
          const other = makeArena(3200 + leafRoutes);
          applySeatMeta(other, other.localSeat, serializeSeatMeta(w.localSeat));
          const wired = other.meta.knownSkills.get(id)!;
          assert.equal(canonical(instanceArmature(wired)), canonical(instanceArmature(inst)));
          assert.equal(canonical(instanceEffects(wired)), canonical(instanceEffects(inst)));
          assert.equal(canonical(instanceDelivery(wired)), canonical(instanceDelivery(inst)));
          assert.equal(canonical(instanceChannel(wired)), canonical(instanceChannel(inst)));
          assert.equal(canonical(instanceCastCycle(wired)), canonical(instanceCastCycle(inst)));
          assert.equal(canonical(instanceChargeCost(wired)), canonical(instanceChargeCost(inst)));
        }
      }
    }
  }
  check('All 48 Armature Art Tree leaf routes pass save & co-op wire roundtrips',
    leafRoutes === 48, `routes=${leafRoutes}`);

  // Tree buff verification (Curtain Transposition -> Stage-Wing Shroud -> stage_shroud)
  {
    const w = makeArena(3301);
    const inst = makeSkillInstance(SKILLS.curtain_transposition, 20, 2);
    w.meta.knownSkills.set('curtain_transposition', inst);
    w.player.skills[0] = inst;
    w.pickTreeNode('curtain_transposition', 'quick_change_act');
    w.pickTreeNode('curtain_transposition', 'stage_shroud_veil');
    w.executeSkill(w.player, inst, vec(w.player.pos.x + 120, w.player.pos.y));
    check('Curtain Transposition tree grants Stage Shroud (stage_shroud) buff on cast',
      w.player.buffs.has('stage_shroud'));
  }

  // Equipped Uniques verification
  {
    const wUniq = makeArena(3302);
    const grips = forgeItem({ uniqueId: 'dramaturges_crux_grips', ilvl: 20, quality: 1 })!;
    const mask = forgeItem({ uniqueId: 'visage_of_the_porcelain_troupe', ilvl: 20, quality: 1 })!;
    wUniq.localSeat.meta.equipped.gloves = grips;
    wUniq.localSeat.meta.equipped.helmet = mask;
    wUniq.recalcPlayer();
    check('Equipping Dramaturge\'s Crux-Grips + Visage of the Porcelain Troupe grants Porcelain Manikin, Curtain Transposition, +1 Armature, and Pas de Deux',
      Boolean(wUniq.localSeat.grantedInsts?.has('porcelain_manikin')
        && wUniq.localSeat.grantedInsts?.has('curtain_transposition')
        && wUniq.player.sheet.get('combo_pas_de_deux') >= 1
        && wUniq.player.sheet.get('armatureMaxCount') >= 1));
  }
}

// 11. Census Hygiene & Live probePair Verification across all 6 Armature Inscriptions
{
  const census = compatCensus();
  const armSuspects = census.rows.filter(r =>
    ARMATURE_ARTS.some(id => r.skillId === id || r.skillId.startsWith(id + '@'))
    && r.suspect && r.suspect.length > 0);
  check('Zero tag-hygiene suspects on all 6 Armature arts & 90 tree nodes across entire support catalog',
    armSuspects.length === 0, armSuspects.map(s => `${s.skillId}|${s.supportId}`).join(', '));

  const armUnread = census.rows.filter(r =>
    r.fit === 'host' && !r.skillId.includes('@')
    && (ARMATURE_SUPPORTS as readonly string[]).includes(r.supportId)
    && r.unread && r.unread.length > 0);
  check('Zero unread support payload rows across all 6 Armature inscriptions',
    armUnread.length === 0, armUnread.map(u => `${u.skillId}|${u.supportId}`).join(', '));

  const session = makeProbeSession({ seeds: 2 });
  const pairs: [string, string][] = [
    ['iron_guignol', 'gilded_crux'],
    ['porcelain_manikin', 'twin_strings'],
    ['voltaic_caryatid', 'razor_catenary'],
    ['crux_pirouette', 'long_skein'],
    ['frost_nova', 'ventriloquist_rig'],
    ['reel_the_strings', 'quicksilver_joints'],
    ['voltaic_caryatid', 'conductive_wire'],
    ['iron_guignol', 'siphoning_strand'],
    ['voltaic_caryatid', 'overwound_mechanism'],
  ];
  for (const [skillId, supId] of pairs) {
    const row = census.rows.find(r => r.skillId === skillId && r.supportId === supId);
    check(`compatCensus fits ${skillId} + ${supId}`, Boolean(row && row.fit === 'host'));
    const res = probePair(session, row!).result;
    check(`probePair('${skillId}', '${supId}') proves effective`,
      res.verdict === 'effective',
      `verdict=${res.verdict}, moved=[${res.moved.map(m => m.key).join(',')}]`);
  }
}

// 12. Deep Polish & Cross-System Integration Suite
{
  // 12a. Directional Ground Line Relay: Flame Wall relayed from flanking Armature aligns perpendicular to Armature->aim bearing!
  {
    const w = makeArena(5001);
    const px = w.player.pos.x, py = w.player.pos.y;
    const armInst = makeSkillInstance(SKILLS.iron_guignol, 10);
    const wallInst = makeSkillInstance(SKILLS.flame_wall, 10);
    w.player.skills[0] = armInst;
    w.player.skills[1] = wallInst;
    // Place Iron Guignol due NORTH of player (px, py - 200), then aim Flame Wall due EAST of the Guignol (px + 180, py - 200)
    // Player->aim angle is ~-48 deg, whereas Guignol->aim angle is 0 deg (due East -> wall segments span North-South at x = px + 180!)
    w.executeSkill(w.player, armInst, vec(px, py - 200));
    w.executeSkill(w.player, wallInst, vec(px + 180, py - 200));
    const wallZones = w.zones.filter(z => z.inst === wallInst);
    const relayedSegs = wallZones.filter(z => Math.abs(z.pos.x - (px + 180)) < 25);
    const ySpan = relayedSegs.length > 1
      ? Math.max(...relayedSegs.map(z => z.pos.y)) - Math.min(...relayedSegs.map(z => z.pos.y))
      : 0;
    check('Relayed Flame Wall orients segments perpendicular to the Armature->aim bearing (not caster facing)',
      relayedSegs.length >= 2 && ySpan > 35,
      `relayedSegs=${relayedSegs.length}, ySpan=${ySpan.toFixed(1)}`);
  }

  // 12b. Summoned Minion Relay Isolation: Skeleton Archer casts never hijack the player's Armature relay cooldown!
  {
    const w = makeArena(5002);
    const px = w.player.pos.x, py = w.player.pos.y;
    const foe = spawnFoe(w, 260, -140, 5000);
    const archerInst = makeSkillInstance(SKILLS.summon_skeleton_archer, 10);
    const armInst = makeSkillInstance(SKILLS.voltaic_caryatid, 10);
    w.player.skills[0] = archerInst;
    w.player.skills[1] = armInst;
    w.executeSkill(w.player, archerInst, vec(px + 40, py));
    w.executeSkill(w.player, armInst, vec(px + 180, py - 140));
    const skel = w.actors.find(a => a.owner === w.player && !a.construct && !a.dead)!;
    const caryatid = w.actors.find(a => a.look === 'device_voltaic_caryatid')!;
    w.executeSkill(skel, skel.skills[0]!, vec(foe.pos.x, foe.pos.y));
    check('Summoned Skeleton Archer attacks do not consume the player\'s Armature relay cooldown',
      (caryatid.construct?.armatureRelayReadyAt ?? 0) === 0);
  }

  // 12c. Shadow Clone + Bone Armature Simultaneous Triple-Origin Synergy (zero infinite recursion!)
  {
    const w = makeArena(5003);
    const px = w.player.pos.x, py = w.player.pos.y;
    const cloneInst = makeSkillInstance(SKILLS.shadow_clone, 10);
    const armInst = makeSkillInstance(SKILLS.voltaic_caryatid, 10);
    const fbInst = makeSkillInstance(SKILLS.firebolt, 10);
    w.player.skills[0] = cloneInst;
    w.player.skills[1] = armInst;
    w.player.skills[2] = fbInst;
    w.executeSkill(w.player, cloneInst, vec(px - 90, py));
    w.executeSkill(w.player, armInst, vec(px + 90, py));
    w.executeSkill(w.player, fbInst, vec(px, py - 240));
    // Immediately: player shot + Armature relay shot = 2 projectiles; after 0.25s Shadow Clone fires its 3rd shot!
    const immCount = w.projectiles.length;
    step(w, 0.25, 0.05);
    check('Shadow Clone + Bone Armature fire triple-origin crossfire cleanly with zero infinite recursion',
      immCount === 2 && w.projectiles.length === 3,
      `immediate=${immCount}, afterCloneEcho=${w.projectiles.length}`);
  }

  // 12d. Corpse-Consumer Safety & Structural Socket Gate on Ventriloquist's Rig
  {
    const ceRow = compatCensus().rows.find(r => r.skillId === 'corpse_explosion' && r.supportId === 'ventriloquist_rig');
    check('Ventriloquist\'s Rig structurally refuses corpse-anchored Corpse Explosion',
      Boolean(!ceRow || ceRow.fit === 'refused'));
  }

  // 12e. Tether Coexistence: Transient Inferno + Catenary Wire coexist without visual clobbering, and Siphoning Strand widens Catenary Wire!
  {
    const w = makeArena(5005);
    const px = w.player.pos.x, py = w.player.pos.y;
    const armInst = makeSkillInstance(SKILLS.iron_guignol, 10, 2);
    armInst.sockets[0] = { def: SUPPORTS.transient_inferno, level: 3 };
    armInst.sockets[1] = { def: SUPPORTS.siphoning_strand, level: 5 };
    w.player.skills[0] = armInst;
    w.executeSkill(w.player, armInst, vec(px + 200, py));
    const catWire = w.tethers.find(t => t.visual === 'catenary_iron');
    const infWire = w.tethers.find(t => t.visual === 'transient_inferno');
    const prevRows = previewSkill(w.player, armInst).rows;
    const catRow = prevRows.find(r => r.key === 'armatureCatenary');
    check('Transient Inferno coexists beside Catenary Wire without visual clobbering, and Siphoning Strand widens Catenary Wire',
      Boolean(catWire && infWire && catWire.width > 18 && catRow?.note?.includes('width')),
      `catWidth=${catWire?.width.toFixed(1)}, hasInferno=${Boolean(infWire)}, note=${catRow?.note}`);
  }

  // 12f. Overwound Mechanism Compatibility on Both Bone Armatures & Optical Apparatuses
  {
    const cRows = compatCensus().rows;
    const armFit = cRows.find(r => r.skillId === 'porcelain_manikin' && r.supportId === 'overwound_mechanism');
    const optFit = cRows.find(r => r.skillId === 'silvered_speculum' && r.supportId === 'overwound_mechanism');
    check('Overwound Mechanism boards both Porcelain Manikin and Silvered Speculum via periodicConstruct',
      armFit?.fit === 'host' && optFit?.fit === 'host');
  }

  // 12g. Two-Beat Meta-Chain Combo: Iron Guignol + Shatterrite + Tinker's Arsenal -> Reel into Shatter Ordnance!
  {
    const w = makeArena(5007);
    const px = w.player.pos.x, py = w.player.pos.y;
    const foe = spawnFoe(w, 200, 60, 5000);
    const armInst = makeSkillInstance(SKILLS.iron_guignol, 10, 2);
    armInst.sockets[0] = { def: SUPPORTS.shatterrite, level: 3 };
    armInst.sockets[1] = { def: SUPPORTS.tinkers_arsenal, level: 3 };
    w.player.skills[0] = armInst;
    w.executeSkill(w.player, armInst, vec(px + 200, py + 120));
    const guignol = w.actors.find(a => a.look === 'device_iron_guignol')!;
    const scaledLife = guignol.maxLife();
    // Press Shift+Art (useMetaSkill): Beat 1 reels foe & Guignol to (px+200, py); Beat 2 shatters Guignol on top of foe!
    w.useMetaSkill(w.player, armInst, vec(px + 200, py));
    step(w, 0.45, 0.05);
    const afterBeat1Life = foe.life;
    step(w, 0.5, 0.05);
    check('Shift-casting Iron Guignol + Shatterrite chains Reel the Strings -> Shatter Totem with minionLife-scaled ordnance',
      scaledLife > 70 && afterBeat1Life < 5000 && foe.life < afterBeat1Life && guignol.dead,
      `guignolLife=${scaledLife.toFixed(1)}, hpAfterReel=${afterBeat1Life.toFixed(1)}, hpAfterShatter=${foe.life.toFixed(1)}`);
  }

  // 12h. Violent Genesis Re-Press Glide Arrival + Cost-as-Damage flatBonus + Square Sigil & Aftershocks
  {
    const w = makeArena(5008);
    const px = w.player.pos.x, py = w.player.pos.y;
    const foe = spawnFoe(w, 220, 0, 5000);
    const armInst = makeSkillInstance(SKILLS.iron_guignol, 10, 3);
    armInst.sockets[0] = { def: SUPPORTS.violent_genesis, level: 3 };
    armInst.sockets[1] = { def: SUPPORTS.square_sigil, level: 3 };
    armInst.sockets[2] = { def: SUPPORTS.aftershocks, level: 3 };
    w.player.skills[0] = armInst;
    w.player.sheet.setSource('qa_cost_dmg', [mod('manaCostAsDamage', 'flat', 0.8)]);
    // Deploy away from foe, then re-press onto foe with paidCost so glide landing triggers Arrival Slam + Violent Genesis + Aftershocks + flatBonus!
    w.executeSkill(w.player, armInst, vec(px, py - 180));
    const zonesBefore = w.zones.length;
    w.executeSkill(w.player, armInst, vec(foe.pos.x, foe.pos.y), { paidCost: { mana: 60, life: 0 } });
    step(w, 0.3, 0.02);
    const vgFlashes = w.flashes.filter(f => f.fx === 'mechanic:summonImpact');
    const sqSlams = w.flashes.filter(f => f.fx === 'mechanic:armatureSlam' && f.shape === 1);
    check('Re-press glide arrival triggers Violent Genesis burst, Square Sigil geometry, Aftershocks zone, and paidCost flatBonus',
      vgFlashes.length >= 1 && sqSlams.length >= 1 && w.zones.length > zonesBefore && foe.life < 4900,
      `vgFlashes=${vgFlashes.length}, sqSlams=${sqSlams.length}, aftershockZones=${w.zones.length - zonesBefore}, foeHp=${foe.life.toFixed(1)}`);
  }

  // 12i. Reel the Strings + Spell Cascade + No Man's Land Multi-Point Cross-Wire Scissor & Linger Field
  {
    const w = makeArena(5009);
    const px = w.player.pos.x, py = w.player.pos.y;
    const foeNear = spawnFoe(w, 180, 0, 5000);
    const foeFar = spawnFoe(w, 290, 0, 5000);
    const armInst = makeSkillInstance(SKILLS.iron_guignol, 10);
    const reelInst = makeSkillInstance(SKILLS.reel_the_strings, 10, 2);
    reelInst.sockets[0] = { def: SUPPORTS.spell_cascade, level: 3 };
    reelInst.sockets[1] = { def: SUPPORTS.no_mans_land, level: 3 };
    w.player.skills[0] = armInst;
    w.player.skills[1] = reelInst;
    w.executeSkill(w.player, armInst, vec(px + 140, py - 100));
    w.executeSkill(w.player, reelInst, vec(px + 180, py));
    check('Reel the Strings + Spell Cascade + No Man\'s Land hits cascaded outer target and plants lingering field',
      foeNear.life < 5000 && foeFar.life < 5000 && w.zones.length >= 1,
      `nearHp=${foeNear.life.toFixed(1)}, farHp=${foeFar.life.toFixed(1)}, zones=${w.zones.length}`);
  }

  // 12j. Curtain Transposition + Dive Bomb + Afterspray + Walk/Dash Clear + Instant Tether Sync
  {
    const w = makeArena(5010);
    const px = w.player.pos.x, py = w.player.pos.y;
    const foeDepart = spawnFoe(w, 25, 0, 5000);
    const foeArrive = spawnFoe(w, 225, 0, 5000);
    const armInst = makeSkillInstance(SKILLS.porcelain_manikin, 10);
    const swapInst = makeSkillInstance(SKILLS.curtain_transposition, 10, 2);
    swapInst.sockets[0] = { def: SUPPORTS.dive_bomb, level: 3 };
    swapInst.sockets[1] = { def: SUPPORTS.afterspray, level: 3 };
    w.player.skills[0] = armInst;
    w.player.skills[1] = swapInst;
    w.executeSkill(w.player, armInst, vec(px + 200, py));
    w.player.dash = { dir: Math.PI, speed: 300, remaining: 0.5 }; // Active dash state that swap should cleanly cancel!
    w.executeSkill(w.player, swapInst, vec(px + 200, py));
    const silkWire = w.tethers.find(t => t.visual === 'catenary_silk')!;
    check('Curtain Transposition + Dive Bomb + Afterspray fires departure/arrival blasts, cancels stale dash, and syncs tether immediately',
      w.player.dash === null
      && Math.abs(silkWire.ax - w.player.pos.x) < 1
      && foeDepart.life < 5000 && foeArrive.life < 5000,
      `dash=${w.player.dash}, departHp=${foeDepart.life.toFixed(1)}, arriveHp=${foeArrive.life.toFixed(1)}`);
  }
}

console.log(`\nALL ${passed}/${passed} ARMATURE CHECKS PASSED!`);
