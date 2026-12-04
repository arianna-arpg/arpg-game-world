// ---------------------------------------------------------------------------
// probe_cultivars.ts
// Comprehensive end-to-end QA & cross-game integration probe for Track A
// Pillar #7 (Glasshouses of the Cultivar — Alchemical Arboriculture & Scion Grafting):
//   - 6 Arts: rootstock_bulb, espalier_briar, nectar_censer,
//             seed_volley, cambium_lash, pruning_shears
//   - 6 Inscriptions: forcing_bell, scion_wax, runner_rhizome,
//                     thorned_bark, epiphyte_spores, alchemical_mulch
//   - 6 Full 15-node Art Specialization Trees (CULTIVAR_TREES, 90 nodes, 48 leaf routes)
//   - 3-Stage Maturation (radicle -> sapling -> canopy) & Passive + Skill Nourishment
//   - Cross-Elemental Scion Grafting (Fire -> pyre_thorn, Cold -> rime_calyx,
//     Lightning -> fulgur_bough + chain arc, Chaos -> blight_pitcher + pull) + mutableScion
//   - Espalier Briar razor-vine networks, Dew-Bell Censer ally mend + Ward,
//     Dehiscent Seed-Volley Wild Radicles, & Cambium Lash Synchronized Briar Snaps
//   - Sovereign Harvest (harvest / consume_pollination / reseed) & Verdant Canopy buff
//   - Modular Cross-Catalog Inscriptions (Epiphyte Seed-Coat & Symbiotic Foliar Feed on
//     classic arts, Creeping Stolon on classic totems, + self-lifted 'cultivar' chaining)
//   - Exact 1.500x cultivarGain Non-Double-Dip Law across Flora, Sprouts, Snaps, & Harvest
//   - Banner/Affix/Unique Gating, Co-op ActorW.con.cul Snapshot Sync, Census, & 6/6 probePair
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { CULTIVAR_TREES } from '../src/data/cultivarTrees';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { ITEM_AFFIXES } from '../src/data/itemaffixes';
import { COMBO_RULES } from '../src/data/combos';
import { UNIQUES } from '../src/data/uniques';
import { DEBUFF_LOOKS } from '../src/data/debuffLooks';
import { GRANTED_BUFF_LOOKS } from '../src/data/buffLooks';
import { statBlurbOf } from '../src/data/sheet';
import { validateContent } from '../src/data/validate';
import { mechanicTopic } from '../src/meta/mechanics';
import { makeAccount } from '../src/meta/account';
import {
  isAffixUnlockedForAccount,
  isPillarUnlockedForAccount,
  isUniqueUnlockedForAccount,
} from '../src/engine/pillarUnlocks';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { compatCensus, makeProbeSession, probePair } from '../src/sim/compat';
import {
  bandPointsAt,
  instanceCultivar,
  instanceEffects,
  makeSkillInstance,
  MAX_SKILL_LEVEL,
  supportFitsInst,
  validTreeNodes,
} from '../src/engine/skills';
import { rollItem } from '../src/engine/itemgen';
import { supportMarks } from '../src/engine/supportPresentation';
import { treeGraph } from '../src/engine/skilltree';
import { previewSkill } from '../src/engine/skillPreview';
import { mod, STAT_DEFS } from '../src/engine/stats';
import { STATUS_DEFS } from '../src/engine/status';
import {
  cultivarCapacity,
  cultivarCodeToStage,
  cultivarCodeToStrain,
  cultivarRadiusMult,
  cultivarStageAndScionMult,
  cultivarStageToCode,
  cultivarStrainToCode,
  resolveCultivarStage,
  resolveScionFromTags,
  stepCultivarGrowth,
} from '../src/engine/cultivars';
import { dist, vec } from '../src/core/math';
import { rebuildSkill, serializeCharacter } from '../src/meta/character';
import { applySeatMeta, applySnapshot, serializeSeatMeta, serializeSnapshot } from '../src/net/snapshot';
import { PASSIVE_STAT_SYMBOLS, PASSIVE_TAG_SYMBOLS } from '../src/data/passiveNodeSymbols';
import { SKILL_ICON_CATALOG } from '../src/render/skillIconCatalog';
import { SUPPORT_ICON_CATALOG } from '../src/render/supportIconCatalog';
import { SHOWCASE_SETUPS } from '../src/data/skillShowcase';
import { greenProbes } from './proberoster';

const CULTIVAR_ARTS = [
  'rootstock_bulb', 'espalier_briar', 'nectar_censer',
  'seed_volley', 'cambium_lash', 'pruning_shears',
] as const;

const CULTIVAR_SUPPORTS = [
  'forcing_bell', 'scion_wax', 'runner_rhizome',
  'thorned_bark', 'epiphyte_spores', 'alchemical_mulch',
] as const;

const CULTIVAR_STATS = [
  'cultivarGain', 'cultivarGrowth', 'scionPotency',
  'canopyRadius', 'cultivarCap', 'verdantGraft',
] as const;

let passed = 0;
function check(label: string, cond: unknown, detail = '') {
  assert.ok(cond, `${label}${detail ? ` — ${detail}` : ''}`);
  passed++;
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

function makeArena(seed = 20261207) {
  seedGlobalRandom(seed);
  const w = makeSimWorld('warrior', seed);
  w.devIgnoreSkillAttributes = true;
  w.walk = null;
  w.doodads = [];
  w.markDoodadsChanged();
  w.player.sheet.setSource('qa_boost', [
    mod('mana', 'flat', 4000),
    mod('manaRegen', 'flat', 500),
    mod('life', 'flat', 4000),
    mod('accuracy', 'flat', 50000),
    mod('critChance', 'override', 0),
  ]);
  w.player.mana = w.player.maxMana();
  w.player.life = w.player.maxLife();
  w.player.pos = vec(400, 400);
  return w;
}

function step(w: ReturnType<typeof makeSimWorld>, seconds: number, dt = 0.05) {
  const ticks = Math.max(1, Math.ceil(seconds / dt));
  for (let i = 0; i < ticks; i++) w.update(dt);
}

function spawnDummy(w: ReturnType<typeof makeSimWorld>, x: number, y: number, hp = 50000) {
  const d = w.createMonster('zombie', 10, 'enemy');
  d.pos = vec(x, y);
  d.brain = undefined;
  d.skills = [];
  d.sheet.setBase('lifeRegen', 0);
  d.sheet.setSource('qa_hp', [
    mod('life', 'override', hp),
    mod('evasion', 'override', 0),
    mod('armor', 'override', 0),
    mod('blockChance', 'override', 0),
  ]);
  d.life = d.maxLife();
  w.actors.push(d);
  return d;
}

// ===========================================================================
// 1. REGISTRY, CONTENT VALIDATION, SHEET, SYMBOLS, ICONS, CODEX & ROSTER
// ===========================================================================
{
  const warnings: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')); };
  try { validateContent(); } finally { console.warn = origWarn; }
  const culWarn = warnings.filter(w =>
    /cultivar|rootstock_bulb|espalier_briar|nectar_censer|seed_volley|cambium_lash|pruning_shears|spore_pollinated|forcing_bell|scion_wax|runner_rhizome|thorned_bark|epiphyte_spores|alchemical_mulch/i.test(w));
  check('Zero content validation warnings across all Cultivar registries & Banners',
    culWarn.length === 0, culWarn.join('; '));

  check('All 6 Cultivar Arts exist and carry the folded cultivar tag',
    CULTIVAR_ARTS.every(id => SKILLS[id] && SKILLS[id].tags.includes('cultivar')));

  check('All 6 Cultivar Inscriptions exist with non-empty descriptions & icons',
    CULTIVAR_SUPPORTS.every(id => SUPPORTS[id] && SUPPORTS[id].description.length > 20 && SUPPORT_ICON_CATALOG[id]));

  check('All 6 Cultivar Stats exist in STAT_DEFS, Character Sheet blurbs, and Passive Symbols',
    CULTIVAR_STATS.every(st => STAT_DEFS[st] && (statBlurbOf(st)?.length ?? 0) > 20 && PASSIVE_STAT_SYMBOLS[st]));

  check('Spore-Pollinated status, debuff look, buff looks, passive tag symbols, & Skill Icons exist',
    !!STATUS_DEFS.spore_pollinated
    && STATUS_DEFS.spore_pollinated.maxStacks === 3
    && !!DEBUFF_LOOKS.spore_pollinated
    && !!GRANTED_BUFF_LOOKS.verdant_canopy
    && !!GRANTED_BUFF_LOOKS.vernal_graft
    && !!PASSIVE_TAG_SYMBOLS.cultivar
    && !!PASSIVE_TAG_SYMBOLS['vs:pollinated']
    && CULTIVAR_ARTS.every(id => !!SKILL_ICON_CATALOG[id]));

  const topic = mechanicTopic('rule/cultivarAlchemy');
  check('Codex topic rule/cultivarAlchemy, Vernal Graft Cadence combo, Showcase setups, & proberoster enrollment',
    !!topic
    && topic.title.length > 10
    && topic.description.length > 40
    && !!COMBO_RULES.vernal_graft
    && !!SHOWCASE_SETUPS.cambium_lash
    && !!SHOWCASE_SETUPS.pruning_shears
    && greenProbes().some(p => p.probe === 'probe_cultivars.ts'));
}

// ===========================================================================
// 2. PURE-LEAF CULTIVAR ENGINE MATH & WIRE CODE ROUNDTRIPS
// ===========================================================================
{
  check('resolveCultivarStage & stepCultivarGrowth step cleanly through radicle -> sapling -> canopy',
    resolveCultivarStage(0) === 'radicle'
    && resolveCultivarStage(1.0) === 'sapling'
    && resolveCultivarStage(2.0) === 'canopy'
    && stepCultivarGrowth(0.4, 0.7, 1).ascended === true
    && stepCultivarGrowth(0.4, 0.7, 1).nextStage === 'sapling'
    && stepCultivarGrowth(1.5, 0.8, 1).nextStage === 'canopy');

  check('resolveScionFromTags maps Fire/Cold/Lightning/Chaos & leaves pure Physical neutral',
    resolveScionFromTags(new Set(['fire'])) === 'pyre_thorn'
    && resolveScionFromTags(new Set(['cold'])) === 'rime_calyx'
    && resolveScionFromTags(new Set(['lightning'])) === 'fulgur_bough'
    && resolveScionFromTags(new Set(['chaos'])) === 'blight_pitcher'
    && resolveScionFromTags(new Set(['physical'])) === null);

  check('cultivarStageAndScionMult, cultivarRadiusMult, cultivarCapacity & wire codes behave monotonically',
    cultivarStageAndScionMult('canopy', 'pyre_thorn', 1.4) > cultivarStageAndScionMult('sapling', 'pyre_thorn', 1.0)
    && cultivarStageAndScionMult('sapling', 'pyre_thorn', 1.0) > cultivarStageAndScionMult('radicle', 'untamed', 1.0)
    && cultivarRadiusMult('canopy', 1.2) > cultivarRadiusMult('radicle', 1.0)
    && cultivarCapacity(3, 1, 1) === 5
    && (['radicle', 'sapling', 'canopy'] as const).every(s => cultivarCodeToStage(cultivarStageToCode(s)) === s)
    && (['untamed', 'pyre_thorn', 'rime_calyx', 'fulgur_bough', 'blight_pitcher'] as const)
      .every(st => cultivarCodeToStrain(cultivarStrainToCode(st)) === st));
}

// ===========================================================================
// 3. 6 × 15-NODE SPECIALIZATION TREES (90 NODES, 48 LEAF ROUTES)
// ===========================================================================
{
  let totalNodes = 0;
  let routeCount = 0;
  const maxPts = bandPointsAt(MAX_SKILL_LEVEL);
  for (const id of CULTIVAR_ARTS) {
    const def = SKILLS[id];
    assert.ok(CULTIVAR_TREES[id], `Tree exists for ${id}`);
    const g = treeGraph(def);
    assert.ok(g && g.nodes.size === 15 && g.dupes.length === 0, `${id} has 15 unique nodes`);
    totalNodes += g.nodes.size;
    const limbIds = new Set(g.limbs.flatMap(b => b.rungs.map(n => n.id)));
    const free = g.order.filter(nid => !limbIds.has(nid));
    for (const limb of g.limbs) {
      const ids = [...limb.rungs.map(n => n.id), ...free];
      const expanded = [...ids];
      for (const nid of ids) for (let r = 1; r < (g.nodes.get(nid)?.ranks ?? 1); r++) expanded.push(nid);
      const valid = validTreeNodes(def, expanded, undefined, { quiet: true }) ?? [];
      assert.ok(valid.length >= maxPts, `${id}/${limb.id} covers max skill points`);
      routeCount += 4;
    }
  }
  check('All 6 Cultivar Specialization Trees (90 nodes, 48 routes) pass graph & point-budget invariants',
    totalNodes === 90 && routeCount === 48);
}

// ===========================================================================
// 4. 3-STAGE MATURATION, CLOCCHE ACCELERATION & 4-ELEMENT SCION ALCHEMY
// ===========================================================================
{
  const wBase = makeArena(20261210);
  const wFast = makeArena(20261210);
  const bulbBase = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  const bulbFast = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  bulbFast.sockets[0] = { def: SUPPORTS.forcing_bell, level: 5 };
  wBase.player.skills = [bulbBase];
  wFast.player.skills = [bulbFast];
  wBase.executeSkill(wBase.player, bulbBase, vec(480, 400));
  wFast.executeSkill(wFast.player, bulbFast, vec(480, 400));
  step(wBase, 4.6);
  step(wFast, 4.6);
  const b0 = wBase.activeCultivarsOf(wBase.player)[0]!;
  const b1 = wFast.activeCultivarsOf(wFast.player)[0]!;
  check('Glasshouse Cloche accelerates Rootstock Bulb from Sapling into full Stage 3 Canopy ahead of baseline',
    b0.construct?.cultivarStage === 'sapling'
    && b1.construct?.cultivarStage === 'canopy'
    && (b1.construct?.cultivarGrowth ?? 0) > (b0.construct?.cultivarGrowth ?? 0),
    `base=${b0.construct?.cultivarStage}(${b0.construct?.cultivarGrowth?.toFixed(2)}), cloche=${b1.construct?.cultivarStage}(${b1.construct?.cultivarGrowth?.toFixed(2)})`);

  // Verify all 4 Elemental Scion grafts + their distinct combat riders:
  // (a) Fire -> pyre_thorn (Burn)
  const wFire = makeArena(20261211);
  const foeFire = spawnDummy(wFire, 520, 400);
  const bulbF = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  const fb = makeSkillInstance(SKILLS.fireball, 10, 1);
  wFire.player.skills = [bulbF, fb];
  wFire.executeSkill(wFire.player, bulbF, vec(470, 400));
  wFire.executeSkill(wFire.player, fb, vec(470, 400));
  step(wFire, 1.3);
  const cFire = wFire.activeCultivarsOf(wFire.player)[0]!;
  check('Fireball grafts Rootstock Bulb into Pyre-Briar Scion (pyre_thorn) & inflicts Burn + Spore-Pollinated',
    cFire.construct?.cultivarStrain === 'pyre_thorn'
    && foeFire.statuses.some(s => s.id === 'burn')
    && foeFire.statuses.some(s => s.id === 'spore_pollinated'));

  // (b) Cold -> rime_calyx (Chill)
  const wCold = makeArena(20261212);
  const foeCold = spawnDummy(wCold, 510, 400);
  const bulbC = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  const fn = makeSkillInstance(SKILLS.frost_nova, 10, 1);
  wCold.player.skills = [bulbC, fn];
  wCold.executeSkill(wCold.player, bulbC, vec(450, 400));
  wCold.executeSkill(wCold.player, fn, vec(450, 400));
  step(wCold, 1.3);
  const cCold = wCold.activeCultivarsOf(wCold.player)[0]!;
  check('Frost Nova grafts Rootstock Bulb into Rime-Calyx Scion (rime_calyx) & inflicts Chill',
    cCold.construct?.cultivarStrain === 'rime_calyx'
    && foeCold.statuses.some(s => s.id === 'chill'));

  // (c) Lightning -> fulgur_bough (Shock + secondary chain arc!)
  const wBolt = makeArena(20261213);
  const foePrimary = spawnDummy(wBolt, 515, 400);
  const foeChain = spawnDummy(wBolt, 635, 400); // Outside canopy pulse radius, reached only by Fulgur-Bough chain arc!
  const bulbL = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  const arcSpell = makeSkillInstance(SKILLS.shock_nova, 10, 1);
  wBolt.player.skills = [bulbL, arcSpell];
  wBolt.executeSkill(wBolt.player, bulbL, vec(445, 400));
  wBolt.executeSkill(wBolt.player, arcSpell, vec(445, 400));
  step(wBolt, 1.3);
  const cBolt = wBolt.activeCultivarsOf(wBolt.player)[0]!;
  check('Shock Nova grafts Rootstock Bulb into Fulgur-Bough Scion (fulgur_bough), Shocks primary & arcs to distant foe',
    cBolt.construct?.cultivarStrain === 'fulgur_bough'
    && foePrimary.statuses.some(s => s.id === 'shock')
    && foeChain.life < foeChain.maxLife());

  // (d) Chaos -> blight_pitcher (Poison + peristome pull!) & Chimerical Cambium mutable re-graft
  const wChaos = makeArena(20261214);
  const foeChaos = spawnDummy(wChaos, 535, 400);
  const startDist = dist(vec(455, 400), foeChaos.pos);
  const bulbCh = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  bulbCh.treeNodes = ['chimerical_cambium'];
  const pNova = makeSkillInstance(SKILLS.poison_nova, 10, 1);
  wChaos.player.skills = [bulbCh, pNova, fb];
  wChaos.executeSkill(wChaos.player, bulbCh, vec(455, 400));
  wChaos.executeSkill(wChaos.player, pNova, vec(455, 400));
  step(wChaos, 1.3);
  const cChaos = wChaos.activeCultivarsOf(wChaos.player)[0]!;
  const pulledCloser = dist(cChaos.pos, foeChaos.pos) < startDist - 4;
  const wasBlight = cChaos.construct?.cultivarStrain === 'blight_pitcher';
  // Re-graft with Fireball thanks to Chimerical Cambium (`mutableScion: true`)!
  wChaos.executeSkill(wChaos.player, fb, vec(455, 400));
  step(wChaos, 0.25);
  check('Poison Nova grafts Carrion-Pitcher (Poison + inward pull) & Chimerical Cambium re-grafts to Pyre-Briar',
    wasBlight
    && foeChaos.statuses.some(s => s.id === 'poison')
    && pulledCloser
    && cChaos.construct?.cultivarStrain === 'pyre_thorn');
}

// ===========================================================================
// 5. ESPALIER BRIAR VINES, DEW-BELL CENSER MEND, SEED-VOLLEY SPROUTS & CAMBIUM LASH SNAPS
// ===========================================================================
{
  // Espalier Briar weaves razor-vine network tethers between twin stocks & shears foes between them
  const wEsp = makeArena(20261215);
  const esp = makeSkillInstance(SKILLS.espalier_briar, 10, 1);
  wEsp.player.skills = [esp];
  wEsp.executeSkill(wEsp.player, esp, vec(440, 320));
  wEsp.executeSkill(wEsp.player, esp, vec(440, 520));
  const midFoe = spawnDummy(wEsp, 440, 420); // Directly on the vine line!
  const beforeVineHp = midFoe.life;
  step(wEsp, 0.9);
  check('Espalier Briar weaves living razor-vine tethers between sibling stocks & shears foes crossing the line',
    wEsp.tethers.some(t => t.visual === 'espalier_briar')
    && midFoe.life < beforeVineHp);

  // Dew-Bell Censer mends wounded allies & grants Ward while chilling foes
  const wCen = makeArena(20261216);
  wCen.player.life = wCen.player.maxLife() * 0.5;
  wCen.player.ward = 0;
  const lifeStart = wCen.player.life;
  const cenFoe = spawnDummy(wCen, 450, 400);
  const cen = makeSkillInstance(SKILLS.nectar_censer, 10, 1);
  wCen.player.skills = [cen];
  wCen.executeSkill(wCen.player, cen, vec(420, 400));
  step(wCen, 1.3);
  check('Dew-Bell Censer mends ally Life, grants Ward, and chills & pollinates foes beneath its canopy',
    wCen.player.life > lifeStart
    && wCen.player.ward > 0
    && cenFoe.life < cenFoe.maxLife()
    && cenFoe.statuses.some(s => s.id === 'chill'));

  // Dehiscent Seed-Volley germinates a Wild Radicle bulb on primary impact & Cambium Lash triggers Briar Snaps
  const wSeed = makeArena(20261217);
  const seedFoe = spawnDummy(wSeed, 565, 400); // 165px from player (outside 112px melee reach, inside 280px Lash command range!)
  const sv = makeSkillInstance(SKILLS.seed_volley, 10, 1);
  const lash = makeSkillInstance(SKILLS.cambium_lash, 10, 1);
  wSeed.player.skills = [sv, lash];
  wSeed.executeSkill(wSeed.player, sv, vec(565, 400));
  step(wSeed, 0.6);
  const wildSprouts = wSeed.activeCultivarsOf(wSeed.player, 0, 'seed_volley');
  assert.equal(wildSprouts.length, 1, '1 Wild Radicle germinated per 3-seed fan');
  const hitByVolley = seedFoe.life < seedFoe.maxLife();
  // Advance 1.6s (just after pulse) then cast Cambium Lash to nourish Sprout -> Sapling & command immediate Briar Snap!
  step(wSeed, 1.6);
  const snapHpBefore = seedFoe.life;
  wSeed.executeSkill(wSeed.player, lash, vec(480, 400));
  check('Dehiscent Seed-Volley germinates Wild Radicle & Cambium Lash commands mature Cultivar Briar Snaps',
    hitByVolley
    && cultivarStageToCode(wildSprouts[0].construct?.cultivarStage ?? 'radicle') >= 2
    && seedFoe.life < snapHpBefore);
}

// ===========================================================================
// 6. SOVEREIGN HARVEST (HARVEST / CONSUME_POLLINATION / COPPICE RESEED)
// ===========================================================================
{
  // Base 'harvest': Overbloom around active Cultivars, ascends Sprouts to Canopy, & grants Verdant Canopy
  const wHarv = makeArena(20261218);
  const distantFoe = spawnDummy(wHarv, 660, 400);
  const bulb = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  const shears = makeSkillInstance(SKILLS.pruning_shears, 10, 1);
  wHarv.player.skills = [bulb, shears];
  wHarv.executeSkill(wHarv.player, bulb, vec(630, 400));
  const planted = wHarv.activeCultivarsOf(wHarv.player)[0]!;
  assert.equal(planted.construct?.cultivarStage, 'radicle');
  const hpBefore = distantFoe.life;
  wHarv.executeSkill(wHarv.player, shears, vec(630, 400));
  const harvestedStage = wHarv.activeCultivarsOf(wHarv.player)[0]?.construct?.cultivarStage;
  check('Sovereign Harvest detonates Overbloom around distant Cultivar, ascends it to Canopy, & grants Verdant Canopy',
    distantFoe.life < hpBefore
    && harvestedStage === 'canopy'
    && wHarv.player.buffs.has('verdant_canopy'));

  // 'consume_pollination' (Alchemical Distillation): consumes Spore-Pollinated stacks for +28%/stack burst!
  const measureDistill = (stacks: number) => {
    const w = makeArena(20261219);
    const foe = spawnDummy(w, 460, 400);
    for (let i = 0; i < stacks; i++) foe.applyStatus('spore_pollinated', 0, 1, 'qa');
    const sh = makeSkillInstance(SKILLS.pruning_shears, 10, 1);
    sh.treeNodes = ['alchemical_distillation'];
    w.player.skills = [sh];
    const before = foe.life;
    w.executeSkill(w.player, sh, vec(460, 400));
    return { dealt: before - foe.life, remStacks: foe.statuses.find(s => s.id === 'spore_pollinated')?.stacks ?? 0 };
  };
  const d0 = measureDistill(0);
  const d3 = measureDistill(3);
  check('Alchemical Distillation consumes all 3 Spore-Pollinated stacks and multiplies Harvest burst damage',
    d3.remStacks === 0 && d3.dealt > d0.dealt * 1.85,
    `0-stack=${d0.dealt.toFixed(1)}, 3-stack=${d3.dealt.toFixed(1)}`);

  // 'reseed' (Coppice Regrowth): shatters Canopy Cultivar & replants a Stage 2 Sapling keeping parent Scion!
  const wReseed = makeArena(20261220);
  const rsBulb = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  const rsShears = makeSkillInstance(SKILLS.pruning_shears, 10, 1);
  rsShears.treeNodes = ['coppice_regrowth'];
  const fb = makeSkillInstance(SKILLS.fireball, 10, 1);
  wReseed.player.skills = [rsBulb, rsShears, fb];
  wReseed.executeSkill(wReseed.player, rsBulb, vec(520, 400));
  wReseed.executeSkill(wReseed.player, fb, vec(520, 400));
  step(wReseed, 0.35);
  const origBulb = wReseed.activeCultivarsOf(wReseed.player)[0]!;
  origBulb.construct!.cultivarGrowth = 2.4;
  origBulb.construct!.cultivarStage = 'canopy';
  const rsFoe = spawnDummy(wReseed, 550, 400);
  const beforeRs = rsFoe.life;
  wReseed.executeSkill(wReseed.player, rsShears, vec(520, 400));
  const afterBulbs = wReseed.activeCultivarsOf(wReseed.player);
  check('Coppice Regrowth shatters Canopy Pyre-Briar & immediately replants a Stage 2 Pyre-Briar Sapling',
    origBulb.dead
    && afterBulbs.length === 1
    && afterBulbs[0].id !== origBulb.id
    && afterBulbs[0].construct?.cultivarStage === 'sapling'
    && afterBulbs[0].construct?.cultivarStrain === 'pyre_thorn'
    && rsFoe.life < beforeRs);
}

// ===========================================================================
// 7. MODULAR 3-WAY INSCRIPTIONS & EXACT 1.500x cultivarGain NON-DOUBLE-DIP LAW
// ===========================================================================
{
  // Epiphyte Seed-Coat (`epiphyte_spores`) on classic Cleave: grants 'cultivar', chains Grafting Wax, & bursts Spore-Pods!
  const wEpi = makeArena(20261221);
  const cleave = makeSkillInstance(SKILLS.cleave, 10, 2);
  assert.ok(supportFitsInst(SUPPORTS.epiphyte_spores, cleave), 'Epiphyte Seed-Coat fits Cleave');
  cleave.sockets[0] = { def: SUPPORTS.epiphyte_spores, level: 5 };
  assert.ok(supportFitsInst(SUPPORTS.scion_wax, cleave), 'Self-lifted cultivar tag unlocks Grafting Wax on Cleave');
  cleave.sockets[1] = { def: SUPPORTS.scion_wax, level: 5 };
  wEpi.player.skills = [cleave];
  const epiFoe1 = spawnDummy(wEpi, 440, 400);
  const epiFoe2 = spawnDummy(wEpi, 495, 400); // Hit by the 68px Epiphyte Spore-Pod AoE!
  wEpi.flashes = [];
  wEpi.executeSkill(wEpi.player, cleave, vec(440, 400));
  check('Epiphyte Seed-Coat on Cleave germinates Spore-Pod AoE, dusts Spore-Pollinated, & chains Cultivar supports',
    epiFoe1.life < epiFoe1.maxLife()
    && epiFoe2.life < epiFoe2.maxLife()
    && epiFoe1.statuses.some(s => s.id === 'spore_pollinated')
    && wEpi.flashes.some(f => f.fx === 'mechanic:cultivarBloom'));

  // Symbiotic Foliar Feed (`alchemical_mulch`) on classic Frostbolt: projects remote Foliar Scion Wave 360px away!
  const wMulch = makeArena(20261222);
  const farBulb = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  const frostbolt = makeSkillInstance(SKILLS.frostbolt, 10, 1);
  frostbolt.sockets[0] = { def: SUPPORTS.alchemical_mulch, level: 5 };
  wMulch.player.skills = [farBulb, frostbolt];
  wMulch.executeSkill(wMulch.player, farBulb, vec(400, 740)); // 340px south, completely away from east-aimed Frostbolt!
  wMulch.flashes = [];
  wMulch.executeSkill(wMulch.player, frostbolt, vec(700, 400));
  const remoteFlora = wMulch.activeCultivarsOf(wMulch.player)[0]!;
  check('Symbiotic Foliar Feed on Frostbolt remotely grafts Rime-Calyx & surges growth on distant Rootstock Bulb',
    remoteFlora.construct?.cultivarStrain === 'rime_calyx'
    && (remoteFlora.construct?.cultivarGrowth ?? 0) >= 0.65
    && wMulch.flashes.some(f => f.mechanicLink?.kind === 'cultivarFoliarLink'));

  // Creeping Stolon (`runner_rhizome`) on classic Flame Totem expands active construct cap!
  const wTotem = makeArena(20261223);
  const fTotem = makeSkillInstance(SKILLS.flame_totem, 10, 1);
  assert.ok(supportFitsInst(SUPPORTS.runner_rhizome, fTotem), 'Creeping Stolon fits classic Flame Totem');
  fTotem.sockets[0] = { def: SUPPORTS.runner_rhizome, level: 5 };
  wTotem.player.skills = [fTotem];
  wTotem.executeSkill(wTotem.player, fTotem, vec(450, 360));
  wTotem.executeSkill(wTotem.player, fTotem, vec(450, 400));
  wTotem.executeSkill(wTotem.player, fTotem, vec(450, 440));
  const liveFlameTotems = wTotem.actors.filter(a => !a.dead && a.owner === wTotem.player && a.summonInst === fTotem).length;
  check('Creeping Stolon expands classic Brazier Totem active construct limit from 2 to 3',
    liveFlameTotems === 3);

  // Exact 1.500x cultivarGain Non-Double-Dip Law across Rootstock Bulb, Seed-Volley + Sprout, & Sovereign Harvest:
  const measureGainRatio = (mode: 'bulb' | 'sprout' | 'harvest') => {
    const run = (gainInc: number) => {
      const w = makeArena(20261224);
      if (gainInc > 0) w.player.sheet.setSource('qa_gain', [mod('cultivarGain', 'more', gainInc)]);
      const foe = spawnDummy(w, 500, 400);
      if (mode === 'bulb') {
        const inst = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
        w.player.skills = [inst];
        w.executeSkill(w.player, inst, vec(470, 400));
        step(w, 1.2);
      } else if (mode === 'sprout') {
        const inst = makeSkillInstance(SKILLS.seed_volley, 10, 1);
        w.player.skills = [inst];
        w.executeSkill(w.player, inst, vec(470, 400));
        step(w, 0.25);
        const hpAfterProj = foe.life;
        step(w, 1.3);
        return hpAfterProj - foe.life; // Pure Wild Radicle pulse damage!
      } else {
        const inst = makeSkillInstance(SKILLS.pruning_shears, 10, 1);
        w.player.skills = [inst];
        w.executeSkill(w.player, inst, vec(500, 400));
      }
      return foe.maxLife() - foe.life;
    };
    return run(0.5) / run(0);
  };
  const rBulb = measureGainRatio('bulb');
  const rSprout = measureGainRatio('sprout');
  const rHarv = measureGainRatio('harvest');
  check('Exact 1.500x cultivarGain non-double-dip holds across Rootstock Bulb, Wild Radicle Sprout, & Sovereign Harvest',
    Math.abs(rBulb - 1.5) < 0.02 && Math.abs(rSprout - 1.5) < 0.02 && Math.abs(rHarv - 1.5) < 0.02,
    `bulb=${rBulb.toFixed(3)}x, sprout=${rSprout.toFixed(3)}x, harvest=${rHarv.toFixed(3)}x`);
}

// ===========================================================================
// 8. BANNER, AFFIX/UNIQUE GATING, PREVIEW, SAVE/LOAD, CO-OP SNAPSHOT, CENSUS & PROBEPAIR
// ===========================================================================
{
  const banner = MEMORY_BANNERS.find(b => b.id === 'glasshouses_of_the_cultivar');
  check('Debut Banner glasshouses_of_the_cultivar features all 6 Cultivar Arts & all 6 Cultivar Inscriptions',
    !!banner
    && CULTIVAR_ARTS.every(id => banner!.featured.some(f => f.kind === 'skill' && f.id === id))
    && CULTIVAR_SUPPORTS.every(id => banner!.featured.some(f => f.kind === 'support' && f.id === id)));

  const acc = makeAccount();
  check('Fresh account gates Cultivar affixes & Secateurs Unique while keeping skill-granting Wardian Bell-Jar open',
    !isPillarUnlockedForAccount(acc, 'cultivar')
    && !isAffixUnlockedForAccount(ITEM_AFFIXES.dmg_cultivar, acc)
    && !isAffixUnlockedForAccount(ITEM_AFFIXES.cultivar_growth_bell, acc)
    && !isAffixUnlockedForAccount(ITEM_AFFIXES.cultivar_scion_crown, acc)
    && !isAffixUnlockedForAccount(ITEM_AFFIXES.relic_cultivar_scion, acc)
    && isUniqueUnlockedForAccount(UNIQUES.bell_jar_of_wardian, acc)
    && !isUniqueUnlockedForAccount(UNIQUES.secateurs_of_the_grafted_bough, acc));

  acc.unlockedSkills.add('rootstock_bulb');
  acc.explicitSkillUnlocks.add('rootstock_bulb');
  check('Unlocking rootstock_bulb opens all Cultivar gear/Reliquary affixes & Secateurs of the Grafted Bough',
    isPillarUnlockedForAccount(acc, 'cultivar')
    && isAffixUnlockedForAccount(ITEM_AFFIXES.dmg_cultivar, acc)
    && isAffixUnlockedForAccount(ITEM_AFFIXES.relic_cultivar_scion, acc)
    && isUniqueUnlockedForAccount(UNIQUES.secateurs_of_the_grafted_bough, acc));

  // Skill Preview, Save/Load, & Co-op Snapshot roundtrip (`ActorW.con.cul`)
  const wSnap = makeArena(20261225);
  const bulbInst = makeSkillInstance(SKILLS.rootstock_bulb, 12, 2);
  bulbInst.treeNodes = ['chimerical_cambium'];
  bulbInst.sockets[0] = { def: SUPPORTS.forcing_bell, level: 4 };
  wSnap.meta.knownSkills.set('rootstock_bulb', bulbInst);
  wSnap.player.skills[0] = bulbInst;
  const prevRows = previewSkill(wSnap.player, bulbInst).rows;
  check('previewSkill surfaces Active cultivars, Sprout -> Canopy pulse, & Natural canopy maturity rows',
    prevRows.some(r => r.key === 'cultivarCapRow')
    && prevRows.some(r => r.key === 'cultivarPulseRow')
    && prevRows.some(r => r.key === 'cultivarGrowthRow'));

  const savedChar = serializeCharacter(wSnap);
  const savedBulb = savedChar.knownSkills.find(s => s.skillId === 'rootstock_bulb')!;
  const rebuilt = rebuildSkill(savedBulb);
  check('Character save/load preserves Cultivar skill level, treeNodes, and socketed Inscriptions',
    rebuilt?.def.id === 'rootstock_bulb'
    && rebuilt.treeNodes?.includes('chimerical_cambium')
    && rebuilt.sockets[0]?.def.id === 'forcing_bell');

  wSnap.executeSkill(wSnap.player, bulbInst, vec(470, 400));
  const hostFlora = wSnap.activeCultivarsOf(wSnap.player)[0]!;
  hostFlora.construct!.cultivarStage = 'canopy';
  hostFlora.construct!.cultivarStrain = 'fulgur_bough';
  const wire = serializeSnapshot(wSnap, 1);
  const guest = makeArena(20261226);
  applySnapshot(guest, wire);
  const guestFlora = guest.actors.find(a => a.construct?.cultivarStage !== undefined);
  check('Co-op serializeSnapshot / applySnapshot mirrors Cultivar Stage (canopy) & Scion (fulgur_bough) via con.cul',
    guestFlora?.construct?.cultivarStage === 'canopy'
    && guestFlora?.construct?.cultivarStrain === 'fulgur_bough');

  // Hotbar unbind cleanup (`bindSkill(0, null)`) immediately retires standing Cultivar flora!
  wSnap.bindSkill(0, null);
  check('Unbinding Rootstock Bulb from hotbar immediately retires standing Cultivar flora',
    wSnap.activeCultivarsOf(wSnap.player).length === 0);

  // compatCensus & 6/6 probePair effectiveness
  const census = compatCensus();
  const baseOf = (sid: string) => sid.split('@')[0];
  const culArtSet = new Set<string>(CULTIVAR_ARTS);
  const culSupSet = new Set<string>(CULTIVAR_SUPPORTS);
  const artSuspects = census.rows.filter(r => culArtSet.has(baseOf(r.skillId)) && r.suspect?.length);
  const supSuspects = census.rows.filter(r => culSupSet.has(r.supportId) && r.suspect?.length);
  const unreadRows = census.rows.filter(r => culSupSet.has(r.supportId) && r.unread?.length);
  check('compatCensus reports 0 suspects & 0 unread GRAFT_READ_SITES rows across all 6 Cultivar Arts & Inscriptions',
    artSuspects.length === 0 && supSuspects.length === 0 && unreadRows.length === 0,
    `artSuspects=${artSuspects.length}, supSuspects=${supSuspects.length}, unread=${unreadRows.length}`);

  const session = makeProbeSession({ seeds: 2 });
  const pairs: [string, string][] = [
    ['rootstock_bulb', 'forcing_bell'],
    ['espalier_briar', 'scion_wax'],
    ['nectar_censer', 'runner_rhizome'],
    ['pruning_shears', 'thorned_bark'],
    ['cleave', 'epiphyte_spores'],
    ['fireball', 'alchemical_mulch'],
  ];
  const verdicts = pairs.map(([sk, sp]) => {
    const row = census.rows.find(r => r.skillId === sk && r.supportId === sp)!;
    assert.ok(row && row.fit === 'host', `Expected ${sk}|${sp} to fit as host`);
    return `${sp}@${sk}:${probePair(session, row).result.verdict}`;
  });
  check("All 6 Cultivar Inscriptions achieve 'effective' verdict in live probePair arena trials",
    verdicts.every(v => v.endsWith(':effective')), verdicts.join(', '));
}

// ===========================================================================
// 9. DEEP-DIVE EDGE CASES, PROXY HOSTS, SPATIAL GEOMETRY, HUD COUNTERS & CROSS-PILLAR MATRIX
// ===========================================================================
{
  const gem = (id: keyof typeof SUPPORTS, level = 5) => ({ def: SUPPORTS[id], level });
  const canonical = (x: unknown): string =>
    JSON.stringify(x, (_k, v) => Array.isArray(v) ? [...v].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) : v);

  // 9A. All 48 Specialization Leaf Routes survive w.pickTreeNode, character save/load, & co-op SeatMeta wire sync
  let verifiedRoutes = 0;
  for (const id of CULTIVAR_ARTS) {
    const def = SKILLS[id];
    const nodes = CULTIVAR_TREES[id].nodes!;
    const roots = nodes.filter(n => !n.links?.length && nodes.some(c => c.links?.includes(n.id)));
    for (const root of roots) {
      const mids = nodes.filter(n => n.links?.includes(root.id));
      for (const mid of mids) {
        const leaves = nodes.filter(n => n.links?.includes(mid.id));
        for (const leaf of leaves) {
          verifiedRoutes++;
          const w = makeArena(9800 + verifiedRoutes);
          const inst = makeSkillInstance(def, MAX_SKILL_LEVEL, 2);
          w.meta.knownSkills.set(id, inst);
          w.player.skills[0] = inst;
          for (const nid of [root.id, mid.id, leaf.id]) {
            w.pickTreeNode(id, nid);
            assert.ok(inst.treeNodes?.includes(nid), `pick ${id}:${nid}`);
          }
          const saved = rebuildSkill(serializeCharacter(w).knownSkills.find(k => k.skillId === id)!)!;
          assert.equal(canonical(instanceCultivar(saved)), canonical(instanceCultivar(inst)));
          assert.equal(canonical(instanceEffects(saved)), canonical(instanceEffects(inst)));
          const peer = makeArena(9900 + verifiedRoutes);
          applySeatMeta(peer, peer.localSeat, serializeSeatMeta(w.localSeat));
          const wired = peer.meta.knownSkills.get(id)!;
          assert.equal(canonical(instanceCultivar(wired)), canonical(instanceCultivar(inst)));
          assert.equal(canonical(instanceEffects(wired)), canonical(instanceEffects(inst)));
        }
      }
    }
  }
  check('All 48 Cultivar Specialization leaf routes survive w.pickTreeNode, save/load, & co-op SeatMeta roundtrips',
    verifiedRoutes === 48);

  // 9B. Exact 1.500x cultivarGain Non-Double-Dip across ALL 6 Cultivar Arts + Multistrike Briar Snaps + Totem Seed-Volley
  for (const artId of CULTIVAR_ARTS) {
    const measureSingleArt = (gainMore: number) => {
      const w = makeArena(20261230);
      if (gainMore > 0) w.player.sheet.setSource('qa_gain', [mod('cultivarGain', 'more', gainMore)]);
      const foe = spawnDummy(w, 465, 400, 120000);
      const inst = makeSkillInstance(SKILLS[artId], 1, 1);
      w.player.skills = [inst];
      seedGlobalRandom(20261230);
      w.executeSkill(w.player, inst, vec(465, 400));
      if (artId === 'espalier_briar') {
        w.executeSkill(w.player, inst, vec(465, 450));
      }
      step(w, artId === 'cambium_lash' || artId === 'pruning_shears' ? 0.25 : 1.35);
      return foe.maxLife() - foe.life;
    };
    const d0 = measureSingleArt(0);
    const d50 = measureSingleArt(0.5);
    const ratio = d50 / Math.max(1e-6, d0);
    check(`Exact 1.500x cultivarGain scaling (zero double-dip) on '${artId}'`,
      d0 > 0 && Math.abs(ratio - 1.5) < 0.02,
      `base=${d0.toFixed(2)}, +50%=${d50.toFixed(2)}, ratio=${ratio.toFixed(4)}x`);
  }

  const measureMultistrikeLashSnap = (gainMore: number) => {
    const w = makeArena(20261231);
    if (gainMore > 0) w.player.sheet.setSource('qa_gain', [mod('cultivarGain', 'more', gainMore)]);
    const foe = spawnDummy(w, 465, 400, 200000);
    const bulb = makeSkillInstance(SKILLS.rootstock_bulb, 1, 1);
    const lash = makeSkillInstance(SKILLS.cambium_lash, 1, 2);
    lash.sockets[0] = gem('multistrike');
    w.player.skills = [bulb, lash];
    w.executeSkill(w.player, bulb, vec(525, 400));
    const planted = w.activeCultivarsOf(w.player)[0]!;
    planted.construct!.cultivarGrowth = 1.4;
    planted.construct!.cultivarStage = 'sapling';
    planted.construct!.cultivarPulseAt = w.time + 99; // isolate Lash + Synchronized Briar Snap damage!
    const hpAfterPlant = foe.life;
    seedGlobalRandom(20261231);
    w.useSkill(w.player, lash, vec(465, 400), true);
    step(w, 0.9);
    return hpAfterPlant - foe.life;
  };
  const ml0 = measureMultistrikeLashSnap(0);
  const ml50 = measureMultistrikeLashSnap(0.5);
  check('Cambium Lash + Multistrike + Synchronized Briar Snaps maintain exact 1.500x cultivarGain across all repeats',
    ml0 > 0 && Math.abs(ml50 / ml0 - 1.5) < 0.02,
    `ratio=${(ml50 / ml0).toFixed(4)}x`);

  // 9C. Totemic Vessel (spirit_totem) preserves discrete verdantGraft modes (1 & 2) under 0.7x construct forwardScale!
  const wTotPod = makeArena(20261232);
  const totPodFoe1 = spawnDummy(wTotPod, 530, 400, 80000);
  const totPodFoe2 = spawnDummy(wTotPod, 575, 400, 80000); // hit only by the 68px Epiphyte Spore-Pod AoE!
  const totBolt = makeSkillInstance(SKILLS.firebolt, 10, 2);
  totBolt.sockets[0] = gem('spirit_totem');
  totBolt.sockets[1] = gem('epiphyte_spores');
  wTotPod.player.skills = [totBolt];
  wTotPod.useSkill(wTotPod.player, totBolt, vec(460, 400), true);
  step(wTotPod, 2.6);
  check('Totemic Vessel + Firebolt + Epiphyte Seed-Coat preserves verdantGraft=1 & detonates Pyre-Briar Spore-Pods',
    totPodFoe1.life < totPodFoe1.maxLife()
    && totPodFoe2.life < totPodFoe2.maxLife()
    && totPodFoe2.statuses.some(s => s.id === 'spore_pollinated'));

  const wTotFeed = makeArena(20261233);
  spawnDummy(wTotFeed, 580, 400, 80000);
  const feedBulb = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  const totFrost = makeSkillInstance(SKILLS.frostbolt, 10, 2);
  totFrost.sockets[0] = gem('spirit_totem');
  totFrost.sockets[1] = gem('alchemical_mulch');
  wTotFeed.player.skills = [feedBulb, totFrost];
  wTotFeed.executeSkill(wTotFeed.player, feedBulb, vec(400, 680)); // 280px south, away from east-firing totem!
  wTotFeed.useSkill(wTotFeed.player, totFrost, vec(450, 400), true);
  step(wTotFeed, 2.6);
  const totGraftedBulb = wTotFeed.activeCultivarsOf(wTotFeed.player)[0]!;
  check('Totemic Vessel + Frostbolt + Symbiotic Foliar Feed preserves verdantGraft=2 & remotely grafts Rime-Calyx',
    totGraftedBulb.construct?.cultivarStrain === 'rime_calyx'
    && (totGraftedBulb.construct?.cultivarGrowth ?? 0) > 0.9);

  // 9D. Dual-socketed Epiphyte Seed-Coat + Symbiotic Foliar Feed (verdantGraft=3 bitmask) & Native Cultivar Strike Fit
  const wDualBridge = makeArena(20261234);
  const dualBulb = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  const dualFb = makeSkillInstance(SKILLS.fireball, 10, 2);
  dualFb.sockets[0] = gem('epiphyte_spores');
  dualFb.sockets[1] = gem('alchemical_mulch');
  const lashFitCheck = makeSkillInstance(SKILLS.cambium_lash, 10, 1);
  wDualBridge.player.skills = [dualBulb, dualFb];
  const dualPrevKeys = previewSkill(wDualBridge.player, dualFb).rows.map(r => r.key);
  wDualBridge.executeSkill(wDualBridge.player, dualBulb, vec(400, 700)); // far south bulb
  const dualFoe = spawnDummy(wDualBridge, 560, 400, 80000);
  wDualBridge.flashes = [];
  wDualBridge.executeSkill(wDualBridge.player, dualFb, vec(560, 400));
  const sawFoliarOnCast = wDualBridge.flashes.some(f => f.mechanicLink?.kind === 'cultivarFoliarLink');
  let sawPodOnHit = false;
  for (let i = 0; i < 9; i++) {
    wDualBridge.update(0.05);
    if (wDualBridge.flashes.some(f => f.fx === 'mechanic:cultivarPyre')) sawPodOnHit = true;
  }
  check('Dual Epiphyte Seed-Coat + Symbiotic Foliar Feed (verdantGraft=3) fires BOTH Foliar Wave & Spore-Pod + previews both rows',
    sawFoliarOnCast
    && sawPodOnHit
    && dualFoe.statuses.some(s => s.id === 'spore_pollinated')
    && dualPrevKeys.includes('cultivarPodBridge')
    && dualPrevKeys.includes('cultivarFoliarBridge')
    && supportFitsInst(SUPPORTS.epiphyte_spores, lashFitCheck));

  // 9E. Status Mechanism Gate & Heartwood Bark (+1 ailmentStacks) raising Spore-Pollinated stack cap from 3 -> 4!
  const wStacks = makeArena(20261235);
  const stackFoe = spawnDummy(wStacks, 475, 400, 80000);
  const barkBulb = makeSkillInstance(SKILLS.rootstock_bulb, 10, 2);
  assert.ok(supportFitsInst(SUPPORTS.suppuration, barkBulb), 'Rootstock Bulb admits status:stacking Suppuration');
  barkBulb.sockets[0] = gem('thorned_bark'); // +1 ailmentStacks
  wStacks.player.skills = [barkBulb];
  wStacks.executeSkill(wStacks.player, barkBulb, vec(470, 400));
  step(wStacks, 3.6);
  const pollenStacks = stackFoe.statuses.find(s => s.id === 'spore_pollinated')?.stacks ?? 0;
  check('Rootstock Bulb admits status:stacking Inscriptions & Heartwood Bark raises Spore-Pollinated cap from 3 to 4',
    pollenStacks === 4, `stacks=${pollenStacks}`);

  // 9F. True Spatial Geometry: Mid-beam Cone, Leap Path, Melee Reach Honesty, Reflected Optic Beam, & Armature Relay
  const wGeom = makeArena(20261236);
  const bBeam = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  const helioBeam = makeSkillInstance(SKILLS.heliostat_ray, 10, 1);
  const pDive = makeSkillInstance(SKILLS.phoenix_dive, 10, 1);
  const shortCleave = makeSkillInstance(SKILLS.cleave, 10, 1);
  wGeom.player.skills = [bBeam, helioBeam, pDive, shortCleave];

  // 1) Cone beam (Heliostat Ray) aimed at (760, 400) brushes Rootstock Bulb standing mid-beam at (565, 400)!
  wGeom.executeSkill(wGeom.player, bBeam, vec(565, 400));
  const midBeamBulb = wGeom.activeCultivarsOf(wGeom.player)[0]!;
  wGeom.player.facing = 0;
  wGeom.executeSkill(wGeom.player, helioBeam, vec(760, 400));
  const beamGrafted = midBeamBulb.construct?.cultivarStrain === 'pyre_thorn';

  // 2) Short melee (Cleave) swung from (400, 400) while aiming at (700, 620) does NOT brush distant Bulb at (680, 620)!
  wGeom.executeSkill(wGeom.player, bBeam, vec(680, 620));
  const farBulb = wGeom.activeCultivarsOf(wGeom.player).find(b => b !== midBeamBulb)!;
  const gBeforeCleave = farBulb.construct?.cultivarGrowth ?? 0;
  wGeom.executeSkill(wGeom.player, shortCleave, vec(700, 620));
  const cleaveHonest = (farBulb.construct?.cultivarGrowth ?? 0) === gBeforeCleave;

  // 3) Phoenix Dive leaping from (400, 400) -> (600, 520) right over a Bulb at (500, 460) grafts it to Pyre-Briar!
  wGeom.executeSkill(wGeom.player, bBeam, vec(500, 460));
  const pathBulb = wGeom.activeCultivarsOf(wGeom.player).find(b => b !== midBeamBulb && b !== farBulb)!;
  wGeom.executeSkill(wGeom.player, pDive, vec(600, 520));
  step(wGeom, 0.65);
  check('Spatial geometry: mid-lane Cone Beams & Leap travel paths graft Cultivars while short Melee swings respect reach',
    beamGrafted && cleaveHonest && pathBulb.construct?.cultivarStrain === 'pyre_thorn');

  // 4) Reflected Catoptric Cone Beam (Heliostat Ray -> Silvered Speculum 90° bank) & Bone Armature Relay (Iron Guignol -> Frost Nova)
  const wCrossGeom = makeArena(20261237);
  const speculum = makeSkillInstance(SKILLS.silvered_speculum, 10, 1);
  const guignol = makeSkillInstance(SKILLS.iron_guignol, 10, 1);
  const fNova = makeSkillInstance(SKILLS.frost_nova, 10, 1);
  wCrossGeom.player.skills = [bBeam, speculum, helioBeam, guignol, fNova];
  wCrossGeom.executeSkill(wCrossGeom.player, speculum, vec(540, 400));
  spawnDummy(wCrossGeom, 540, 620, 50000); // steers Speculum 90° south!
  wCrossGeom.executeSkill(wCrossGeom.player, bBeam, vec(540, 530)); // Bulb on the reflected 90° beam leg!
  const cornerBulb = wCrossGeom.activeCultivarsOf(wCrossGeom.player)[0]!;
  wCrossGeom.player.facing = 0;
  wCrossGeom.executeSkill(wCrossGeom.player, helioBeam, vec(540, 400));
  const cornerReflectedGraft = cornerBulb.construct?.cultivarStrain === 'pyre_thorn';

  wCrossGeom.executeSkill(wCrossGeom.player, guignol, vec(400, 650));
  wCrossGeom.executeSkill(wCrossGeom.player, bBeam, vec(440, 650)); // Bulb right beside Iron Guignol!
  const relayBulb = wCrossGeom.activeCultivarsOf(wCrossGeom.player).find(b => b !== cornerBulb)!;
  wCrossGeom.executeSkill(wCrossGeom.player, fNova, vec(400, 400)); // Cast at player -> relayed at Iron Guignol!
  check('Reflected Catoptric Cone Beams around corners & Bone Armature Relays both graft nearby Cultivar Scions',
    cornerReflectedGraft && relayBulb.construct?.cultivarStrain === 'rime_calyx');

  // 9G. Compound Flora-Local + Command-Local Investment (Rootstock Bulb + Grafting Wax + Heartwood Bark -> Briar Snaps & Harvest)
  const measureHarvestWithSocketedBulb = (socketBulb: boolean) => {
    const w = makeArena(20261238);
    const foe = spawnDummy(w, 600, 400, 100000);
    const bulb = makeSkillInstance(SKILLS.rootstock_bulb, 10, 2);
    if (socketBulb) {
      bulb.sockets[0] = gem('scion_wax', 8);
      bulb.sockets[1] = gem('thorned_bark', 8);
    }
    const shears = makeSkillInstance(SKILLS.pruning_shears, 10, 1);
    const fb = makeSkillInstance(SKILLS.fireball, 10, 1);
    w.player.skills = [bulb, shears, fb];
    w.executeSkill(w.player, bulb, vec(575, 400));
    w.executeSkill(w.player, fb, vec(575, 400));
    step(w, 0.35);
    const fl = w.activeCultivarsOf(w.player)[0]!;
    fl.construct!.cultivarGrowth = 2.2;
    fl.construct!.cultivarStage = 'canopy';
    const hpBefore = foe.life;
    seedGlobalRandom(20261238);
    w.executeSkill(w.player, shears, vec(400, 400)); // caster is 200px away; foe at 600 is hit ONLY by the Bulb's Overbloom!
    return hpBefore - foe.life;
  };
  const plainBulbHarv = measureHarvestWithSocketedBulb(false);
  const waxedBulbHarv = measureHarvestWithSocketedBulb(true);
  check('Rootstock Bulb socketed with Grafting Wax + Heartwood Bark empowers its Sovereign Harvest Overbloom detonation',
    waxedBulbHarv > plainBulbHarv * 1.25,
    `plain=${plainBulbHarv.toFixed(1)}, socketed=${waxedBulbHarv.toFixed(1)}`);

  // 9H. All 6 Cultivar Arts surface bespoke previewSkill rows + Live HUD 'sprouts' Support Counter on Bulb & Flame Totem!
  const wHud = makeArena(20261239);
  for (const id of CULTIVAR_ARTS) {
    const prev = previewSkill(wHud.player, makeSkillInstance(SKILLS[id], 10));
    check(`previewSkill surfaces bespoke Cultivar rows for '${id}'`,
      prev.rows.some(r => r.key.startsWith('cultivar')));
  }
  const countedBulb = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  countedBulb.sockets[0] = gem('runner_rhizome');
  const countedTotem = makeSkillInstance(SKILLS.flame_totem, 10, 1);
  countedTotem.sockets[0] = gem('runner_rhizome');
  wHud.player.skills = [countedBulb, countedTotem];
  wHud.executeSkill(wHud.player, countedBulb, vec(450, 380));
  wHud.executeSkill(wHud.player, countedBulb, vec(450, 420));
  wHud.executeSkill(wHud.player, countedTotem, vec(490, 360));
  wHud.executeSkill(wHud.player, countedTotem, vec(490, 400));
  wHud.executeSkill(wHud.player, countedTotem, vec(490, 440));
  const bulbMark = supportMarks(wHud, wHud.player, countedBulb)[0];
  const totemMark = supportMarks(wHud, wHud.player, countedTotem)[0];
  check("Creeping Stolon renders live 'sprouts' HUD population counters on both Rootstock Bulb (2/5) and Brazier Totem (3/3)",
    bulbMark?.counter === 'sprouts' && bulbMark.meter?.count === 2 && bulbMark.meter?.cap === 5
    && totemMark?.counter === 'sprouts' && totemMark.meter?.count === 3 && totemMark.meter?.cap === 3,
    `bulb=${bulbMark?.meter?.count}/${bulbMark?.meter?.cap}, totem=${totemMark?.meter?.count}/${totemMark?.meter?.cap}`);

  // 9I. Worn Slotgraft, Shift-Meta Harvest, Seed-Volley Unbind Cleanup, Espalier Tether Cleanup, Vernal Graft Combo, & Shatterrite
  const wMeta = makeArena(20261240);
  wMeta.player.sheet.setSource('qa_combo', [mod('combo_vernal_graft', 'flat', 1)]);
  const metaBulb = makeSkillInstance(SKILLS.rootstock_bulb, 10, 2);
  metaBulb.sockets[0] = gem('load_bearing_flaw');
  metaBulb.sockets[1] = gem('beckoning');
  const svClean = makeSkillInstance(SKILLS.seed_volley, 10, 1);
  const espClean = makeSkillInstance(SKILLS.espalier_briar, 10, 1);
  const shatterRite = makeSkillInstance(SKILLS.shatter_totem, 10, 1);
  wMeta.meta.knownSkills.set('rootstock_bulb', metaBulb);
  wMeta.meta.knownSkills.set('seed_volley', svClean);
  wMeta.meta.knownSkills.set('espalier_briar', espClean);
  wMeta.player.skills = [metaBulb, svClean, espClean, shatterRite];

  // Plant Breakable + Taunting Rootstock Bulb, Seed-Volley Wild Radicle, and 2 Espalier Briars:
  const metaFoe = spawnDummy(wMeta, 490, 400, 90000);
  wMeta.useSkill(wMeta.player, metaBulb, vec(470, 400), true);
  step(wMeta, 0.45);
  wMeta.useSkill(wMeta.player, svClean, vec(490, 400), true);
  step(wMeta, 0.55);
  assert.ok(wMeta.player.buffs.has('vernal_graft'), 'Using 2 distinct Cultivar arts triggers Vernal Graft Cadence');
  assert.equal(wMeta.activeCultivarsOf(wMeta.player, 0, 'seed_volley').length, 1);
  wMeta.bindSkill(1, null); // unbind seed_volley -> Wild Radicle retires immediately!
  const wildAfterUnbind = wMeta.activeCultivarsOf(wMeta.player, 0, 'seed_volley').length;

  wMeta.executeSkill(wMeta.player, espClean, vec(440, 320));
  wMeta.executeSkill(wMeta.player, espClean, vec(440, 480));
  step(wMeta, 0.1);
  assert.ok(wMeta.tethers.some(t => t.visual === 'espalier_briar'));
  wMeta.bindSkill(2, null); // unbind espalier_briar -> both Briars AND their razor-vine tether vanish immediately!
  const tethersAfterUnbind = wMeta.tethers.filter(t => t.visual === 'espalier_briar').length;

  // Breakable + Taunting Rootstock Bulb detonates via Shatterrite (shatterConstructs)!
  const liveBreakableBulb = wMeta.activeCultivarsOf(wMeta.player, 0, 'rootstock_bulb')[0]!;
  const breakableAndTaunt = !liveBreakableBulb.invulnerable && liveBreakableBulb.taunt === true;
  const hpBeforeShatter = metaFoe.life;
  wMeta.executeSkill(wMeta.player, shatterRite, vec(470, 400));
  check('Vernal Graft Cadence, Wild Radicle & Espalier tether unbind cleanup, Load-Bearing Flaw + Beckoning, & Shatterrite all hold',
    wildAfterUnbind === 0
    && tethersAfterUnbind === 0
    && breakableAndTaunt
    && liveBreakableBulb.dead
    && metaFoe.life < hpBeforeShatter);

  // Worn slotgraft_1_epiphyte_spores grafts onto Slot 1 Cleave, self-lifts Grafting Wax, & bursts Spore-Pods!
  const wGraft = makeArena(20261241);
  const cleaveGraft = makeSkillInstance(SKILLS.cleave, 10, 2);
  wGraft.meta.knownSkills.set('cleave', cleaveGraft);
  wGraft.player.skills[0] = cleaveGraft;
  const glove = rollItem({ ilvl: 25, rarity: 'magic', baseId: 'gloves_evasion', withFamily: 'slotgraft_1_epiphyte_spores' })!;
  wGraft.meta.equipped.gloves = glove;
  wGraft.recalcSeat(wGraft.localSeat);
  const slotLiftsWax = supportFitsInst(SUPPORTS.scion_wax, cleaveGraft);
  cleaveGraft.sockets[0] = gem('scion_wax');
  const graftFoe = spawnDummy(wGraft, 445, 400, 50000);
  wGraft.flashes = [];
  wGraft.executeSkill(wGraft.player, cleaveGraft, vec(445, 400));
  check('Worn slotgraft_1_epiphyte_spores grafts onto Slot 1 Cleave, self-lifts Grafting Wax, & detonates Spore-Pod',
    slotLiftsWax
    && graftFoe.statuses.some(s => s.id === 'spore_pollinated')
    && wGraft.flashes.some(f => f.fx === 'mechanic:cultivarBloom'));
}

console.log(`\nALL ${passed}/${passed} CULTIVAR PILLAR #7 CHECKS PASSED!`);
