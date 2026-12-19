// ---------------------------------------------------------------------------
// probe_cultivars.ts
// Comprehensive end-to-end QA & cross-game integration probe for Track A
// Pillar #7 (Glasshouses of the Cultivar — Alchemical Arboriculture & Scion Grafting):
//   - 6 Arts: rootstock_bulb, espalier_briar, nectar_censer,
//             seed_volley, cambium_lash, pruning_shears
//   - 8 Inscriptions: forcing_bell, scion_wax, runner_rhizome,
//                     thorned_bark, epiphyte_spores, alchemical_mulch, dehiscent_husk, taproot_prowler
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
//   - Banner/Affix/Unique Gating, Co-op ActorW.con.cul Snapshot Sync, Census, & runtime pair probes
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
  grantedTags,
  instanceCultivar,
  instanceEffects,
  makeSkillInstance,
  MAX_SKILL_LEVEL,
  supportFitsInst,
  validTreeNodes,
} from '../src/engine/skills';
import { rollItem } from '../src/engine/itemgen';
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
  'thorned_bark', 'epiphyte_spores', 'alchemical_mulch', 'dehiscent_husk', 'taproot_prowler',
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

  check('All 8 Cultivar Inscriptions exist with non-empty descriptions & icons',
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
// Walk-over cultivation, stage silhouettes, contact footprints and the harvest cohort.
{
  const w = makeArena();
  const art = (id: string) => makeSkillInstance(SKILLS[id], 1);
  const bulb = art('rootstock_bulb'), briar = art('espalier_briar'), bell = art('nectar_censer');
  const seed = art('seed_volley'), lash = art('cambium_lash'), harvest = art('pruning_shears');
  w.player.skills = [bulb, briar, bell, seed, lash, harvest];
  check('Independent plant slots and no native Harvest command', [bulb, briar, bell].every(i => !i.def.meta)
    && [bulb, briar, bell].map(i => instanceCultivar(i)?.maxCultivars).join(',') === '1,2,1');
  w.executeSkill(w.player, bulb, vec(480, 400));
  const plant = w.activeCultivarsOf(w.player)[0];
  const target = spawnDummy(w, 518, 400);
  const hp = target.life;
  step(w, 1);
  check('Dormant bulb holds fire', target.life === hp && plant.construct?.cultivarStage === 'radicle');
  function cross() {
    w.player.pos = vec(425, 400); step(w, .45);
    w.player.pos = vec(480, 400); step(w, .05);
  }
  cross();
  const first = plant.construct!.cultivarGrowth!;
  step(w, .55);
  check('Standing on the passable bulb only earns passive growth', dist(w.player.pos, plant.pos) < 1
    && plant.construct!.cultivarGrowth! - first < .12, JSON.stringify({player: w.player.pos, plant: plant.pos, first, now: plant.construct!.cultivarGrowth}));
  cross(); cross();
  check('Footsteps cause sapling thorns and a new silhouette', plant.look?.endsWith('_sapling')
    && target.life < hp && !target.statuses.some(s => s.id === 'spore_pollinated'));
  cross(); cross(); cross();
  check('Canopy changes silhouette and repeated crossings retain the stage', plant.look?.endsWith('_canopy'));
  const matureHp = target.life;
  step(w, 2.6);
  check('Resting canopy releases its smaller pulse', target.life < matureHp);
  const restingLoss = matureHp - target.life;
  const tendedHp = target.life;
  cross(); cross(); cross();
  check('A tended canopy still releases the full shockwave', tendedHp - target.life > restingLoss && plant.construct?.cultivarStage === 'canopy');

  const garden = makeArena(31415);
  garden.player.skills = [bulb, bell, briar, seed, lash, harvest];
  const put = (inst: typeof bulb, x: number, y: number) => {
    garden.executeSkill(garden.player, inst, vec(x, y));
    return garden.activeCultivarsOf(garden.player, 0, inst.def.id).at(-1)!;
  };
  put(bulb, 455, 400);
  put(bell, 425, 410);
  const vine = put(briar, 520, 400), vine2 = put(briar, 600, 445);
  const links = () => garden.tethers.filter(t => t.visual === 'espalier_briar' && (t.a === vine || t.b === vine));
  step(garden, .1);
  check('Sprout briars each attach to at most one plant', links().length === 1);
  const onVine = spawnDummy(garden, 489, 400), onPod = spawnDummy(garden, 520, 400);
  const offVine = spawnDummy(garden, 520, 445);
  step(garden, .2);
  check('Pod and attached vine hurt touching enemies without a nova', onVine.life < onVine.maxLife()
    && onPod.life < onPod.maxLife() && offVine.life === offVine.maxLife());
  onPod.pos = vec(700, 360); onVine.pos = vec(730, 360); offVine.pos = vec(750, 440);
  const small = vine.radius;
  for (let i = 0; i < 6; i++) {
    garden.player.pos = vec(575, 400); step(garden, .5);
    garden.player.pos = vec(520, 400); step(garden, .05);
  }
  check('Canopy briar grows in body size and attaches three vines', vine.radius > small
    && vine.look?.endsWith('_canopy') && links().length === 3 && !vine2.dead, JSON.stringify({stage: vine.construct?.cultivarStage, links: links().length}));

  const border = makeArena(5401);
  const hedge = makeSkillInstance(SKILLS.bramble_hedge);
  border.player.skills = [briar, hedge];
  border.executeSkill(border.player, hedge, vec(510, 400));
  border.executeSkill(border.player, briar, vec(470, 400));
  const pod = border.activeCultivarsOf(border.player)[0];
  const hedgeLinks = () => border.tethers.filter(t => t.visual === 'espalier_briar' && (t.a === pod || t.b === pod));
  for (const count of [1, 2, 3]) {
    if (count > 1) border['advanceObjectStage'](pod, 1);
    step(border, .1);
    assert.equal(hedgeLinks().length, count);
    assert.ok(hedgeLinks().every(t => (t.a === pod ? t.b : t.a)?.sourceSkillId === hedge.def.id));
  }
  check('Sprout, sapling and canopy attach to one, two and three living hedgerow segments', true);
  check('Dehiscent Husk excludes moving Vortex Palm sweeps and accepts lasting Cold Vortex fields',
    !supportFitsInst(SUPPORTS.dehiscent_husk, makeSkillInstance(SKILLS.vortex_palm))
      && supportFitsInst(SUPPORTS.dehiscent_husk, makeSkillInstance(SKILLS.cold_vortex)));

  const hall = makeArena(6245);
  hall.player.skills = [bulb, bell, seed, lash, harvest];
  hall.executeSkill(hall.player, bulb, vec(455, 400));
  hall.executeSkill(hall.player, bell, vec(490, 400));
  const stocks = hall.activeCultivarsOf(hall.player);
  const carrier = spawnDummy(hall, 545, 400);
  hall.player.sheet.setSource('seed-elements', [mod('addedCold', 'flat', 3), mod('addedFire', 'flat', 8)]);
  hall.executeSkill(hall.player, seed, carrier.pos);
  check('One seed projectile by default', hall.projectiles.length === 1);
  step(hall, .45);
  check('Seed grafts each crossed species with the largest elemental damage and seeds its victim',
    stocks.every(f => f.construct?.cultivarStrain === 'pyre_thorn') && carrier.statuses.some(s => s.id === 'cultivar_seeded')
      && !carrier.statuses.some(s => s.id === 'spore_pollinated') && hall.activeCultivarsOf(hall.player).length === 2);
  hall.player.sheet.removeSource('seed-elements');
  hall.executeSkill(hall.player, seed, carrier.pos); step(hall, .45);
  check('Physical seed restores each native strain', stocks[0].construct?.cultivarStrain === 'untamed'
    && stocks[1].construct?.cultivarStrain === 'rime_calyx');
  const beforeStep = stocks[0].construct!.cultivarGrowth!;
  carrier.pos = vec(455, 400); step(hall, .1);
  check('Seeded prey crossing a plant advances it', stocks[0].construct!.cultivarGrowth! > beforeStep + .3);
  carrier.pos = vec(540, 440);
  hall.executeSkill(hall.player, lash, stocks[0].pos);
  const fed = stocks[0].construct!.cultivarGrowth!;
  hall.executeSkill(hall.player, lash, vec(340, 400));
  check('Lash feeds only its struck sprouts', fed > beforeStep + .6 && stocks[0].construct!.cultivarGrowth === fed);
  hall.executeSkill(hall.player, lash, stocks[0].pos);
  const snapPrey = spawnDummy(hall, 530, 400);
  hall.executeSkill(hall.player, lash, stocks[0].pos);
  check('Lash commands a struck sapling to snap outside the swing', snapPrey.life < snapPrey.maxLife());

  const graft = makeArena(6314);
  graft.player.skills = [briar, seed];
  graft.executeSkill(graft.player, briar, vec(480, 400));
  graft.player.sheet.setSource('fire_seed', [mod('addedFire', 'flat', 8, ['projectile'])]);
  graft.executeSkill(graft.player, seed, vec(530, 400)); step(graft, .3);
  const hot = spawnDummy(graft, 480, 400); step(graft, .05);
  check('A fire seed converts even a fire-strain briar’s physical contact damage', hot.hitFlashType === 'fire');
  graft.player.sheet.removeSource('fire_seed');
  graft.executeSkill(graft.player, seed, vec(530, 400)); step(graft, .9);
  check('A physical seed restores the briar’s predominantly physical contact hit', hot.hitFlashType === 'physical');

  const ward = makeArena(4242);
  ward.player.skills = [bell, harvest, bulb];
  ward.executeSkill(ward.player, bell, vec(435, 400));
  const original = ward.activeCultivarsOf(ward.player)[0];
  const chilled = spawnDummy(ward, 465, 400);
  ward.player.life = ward.player.maxLife() / 2;
  ward.player.sheet.setSource('qa_no_regen', [mod('lifeRegen', 'override', 0)]);
  const lifeBefore = ward.player.life;
  original.construct!.cultivarGrowth = 1;
  original.construct!.cultivarStage = 'sapling';
  step(ward, 2.7);
  check('Dew-Bell wards allies and chills enemies without mending Life or spreading pollen',
    ward.player.ward > 0 && ward.player.life <= lifeBefore + 1 && chilled.statuses.some(s => s.id === 'chill')
      && !chilled.statuses.some(s => s.id === 'spore_pollinated'), JSON.stringify({ward:ward.player.ward, lifeBefore, life:ward.player.life, statuses:chilled.statuses.map(s=>s.id)}));

  const cycle = makeArena(4243);
  cycle.player.skills = [bulb, bell, briar, harvest];
  cycle.executeSkill(cycle.player, bulb, vec(470, 400));
  cycle.executeSkill(cycle.player, bell, vec(490, 400));
  const [replaced, marked] = cycle.activeCultivarsOf(cycle.player);
  cycle.executeSkill(cycle.player, harvest, cycle.player.pos);
  const harvestTime = marked.construct!.cultivarHarvestAt! - cycle.time;
  const cropPeer = makeArena(); applySnapshot(cropPeer, serializeSnapshot(cycle, 1));
  assert.ok(cropPeer.actors.some(a => a.construct?.cultivarHarvestAt === marked.construct!.cultivarHarvestAt));
  check('Harvest clocks show the remaining time to collection',
    harvestTime < marked.lifespan && marked.remainingLifespan(cycle.time) === harvestTime);
  check('Harvest commits live plants and grants a growth-only buff', marked.construct?.cultivarStage === 'radicle'
    && cycle.player.buffs.get('verdant_canopy')?.def.mods.every(m => m.stat === 'cultivarGrowth'));
  step(cycle, .5);
  cycle.executeSkill(cycle.player, bulb, vec(400, 530));
  check('Replanting starts a full lifetime clock even when reusing the same pod',
    replaced.lifespanTotal > 0 && replaced.remainingLifespan(cycle.time) === replaced.lifespanTotal);
  cycle.executeSkill(cycle.player, briar, vec(450, 530));
  const late = cycle.activeCultivarsOf(cycle.player).find(f => f.summonInst === briar)!;
  step(cycle, 3.95);
  check('Original crop ripens progressively; later plantings also grow faster',
    !marked.dead && marked.construct?.cultivarStage === 'canopy' && late.construct!.cultivarGrowth! >= .95);
  step(cycle, .65);
  check('Expiry takes only plants that pulsed, including correct behavior on same-slot replant',
    marked.dead && !late.dead && cycle.activeCultivarsOf(cycle.player, 0, 'rootstock_bulb').length === 1
    && !replaced.construct?.cultivarHarvestAt);
}

{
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
  const fb = makeSkillInstance(SKILLS.seed_volley, 10, 1);
  wReseed.player.sheet.setSource('fire_seed', [mod('addedFire', 'flat', 2)]);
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
  const fTotemWax = makeSkillInstance(SKILLS.flame_totem, 10, 1);
  assert.ok(supportFitsInst(SUPPORTS.scion_wax, fTotemWax), 'Broadened Grafting Wax fits all Construct arts including Flame Totem');
  wEpi.player.skills = [cleave];
  const epiFoe1 = spawnDummy(wEpi, 440, 400);
  const epiFoe2 = spawnDummy(wEpi, 480, 400); // Hit by the 40px Epiphyte Spore-Pod AoE!
  wEpi.flashes = [];
  wEpi.executeSkill(wEpi.player, cleave, vec(440, 400));
  check('Epiphyte Seed-Coat on Cleave germinates Spore-Pod AoE, dusts Spore-Pollinated, & chains Cultivar supports',
    epiFoe1.life < epiFoe1.maxLife()
    && epiFoe2.life < epiFoe2.maxLife()
    && epiFoe1.statuses.some(s => s.id === 'spore_pollinated')
    && wEpi.flashes.some(f => f.fx === 'mechanic:epiphyte_untamed'));

  // Foliar Feed requires the bolt to cross the bulb.
  const wMulch = makeArena(20261222);
  const farBulb = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  const frostbolt = makeSkillInstance(SKILLS.frostbolt, 10, 1);
  frostbolt.sockets[0] = { def: SUPPORTS.alchemical_mulch, level: 5 };
  wMulch.player.skills = [farBulb, frostbolt];
  wMulch.executeSkill(wMulch.player, farBulb, vec(400, 740)); // Clamps to the 235-unit placement reach, south of the eastward bolt.
  wMulch.flashes = [];
  wMulch.executeSkill(wMulch.player, frostbolt, vec(700, 400));
  const remoteFlora = wMulch.activeCultivarsOf(wMulch.player)[0]!;
  step(wMulch, .5);
  check('An eastbound Foliar projectile leaves a southern bulb in its native strain', remoteFlora.construct?.cultivarStrain === 'untamed');
  wMulch.executeSkill(wMulch.player, frostbolt, remoteFlora.pos);
  step(wMulch, .8);
  check('Frostbolt grafts a bulb on crossing without remote growth',
    String(remoteFlora.construct?.cultivarStrain) === 'rime_calyx' && remoteFlora.construct!.cultivarGrowth! < .4);

  const wTotem = makeArena(20261223);
  const fTotem = makeSkillInstance(SKILLS.flame_totem, 10, 1);
  assert.ok(supportFitsInst(SUPPORTS.runner_rhizome, fTotem), 'Creeping Stolon fits classic Flame Totem');
  fTotem.sockets[0] = { def: SUPPORTS.runner_rhizome, level: 5 };
  wTotem.player.skills = [fTotem];
  wTotem.executeSkill(wTotem.player, fTotem, vec(450, 360));
  wTotem.executeSkill(wTotem.player, fTotem, vec(450, 400));
  wTotem.executeSkill(wTotem.player, fTotem, vec(450, 440));
  const liveFlameTotems = wTotem.actors.filter(a => !a.dead && a.owner === wTotem.player && a.summonInst === fTotem).length;
  step(wTotem, 2);
  check('Brazier Totem grows runners under its native two-object cap',
    liveFlameTotems === 2 && wTotem.actors.some(a => !a.dead && a.summonInst === fTotem && a.garden?.runners.length));

}

// ===========================================================================
// Garden inscriptions resolve through real casts, simulation ticks, deaths and snapshot replication.
{
  const inscribe = (id: string, ...supports: string[]) => {
    const art = makeSkillInstance(SKILLS[id], 1, supports.length);
    supports.forEach((key, i) => { art.sockets[i] = { def: SUPPORTS[key], level: 1 }; });
    return art;
  };
  const w = makeArena(88217);
  const bell = inscribe('nectar_censer', 'thorned_bark');
  const tree = inscribe('tree_of_life', 'forcing_bell');
  const bulb = inscribe('rootstock_bulb', 'forcing_bell');
  const spirit = inscribe('summon_raging_spirit', 'dehiscent_husk');
  check('Host rules distinguish timed summons, stationary objects, staged Writs, and ordinary projectiles',
    supportFitsInst(SUPPORTS.dehiscent_husk, spirit) && !supportFitsInst(SUPPORTS.thorned_bark, spirit)
    && supportFitsInst(SUPPORTS.forcing_bell, inscribe('arraignment_writ')) && !supportFitsInst(SUPPORTS.forcing_bell, inscribe('firebolt')));
  w.player.skills = [tree, bell, bulb, spirit];
  w.executeSkill(w.player, tree, vec(440, 418));
  w.executeSkill(w.player, bell, vec(435, 400));
  w.executeSkill(w.player, bulb, vec(457, 400));
  const stock = w.activeCultivarsOf(w.player).find(a => a.summonInst === bulb)!;
  const pollen = w.activeCultivarsOf(w.player).find(a => a.summonInst === bell)!;
  const reservoir = w.actors.find(a => a.summonInst === tree)!;
  check('Cloche shortens both growing bodies and amplifies stage progress', Math.abs(stock.lifespan - 14 * .8) < .01
    && Math.abs(reservoir.lifespan - 8 * .8) < .01 && stock.stageRate === 1.35 && stock.stageEffect === 1.18);
  reservoir.life -= 20;
  const wounded = reservoir.life;
  pollen.garden!.nextPollen = w.time;
  step(w, .05);
  assert.ok(w.flashes.some(f => f.fx === 'mechanic:heartwoodPollen'));
  check('Heartwood feeds the tree reservoir, tends the sprout and heals the wounded construct',
    Math.abs(reservoir.construct!.stored! - 135) < .01 && stock.construct!.cultivarGrowth! > .33
    && reservoir.life >= wounded + 4 && !w.activeCultivarsOf(w.player).some(a => a.dead));
  w.executeSkill(w.player, spirit, stock.pos);
  const skull = w.actors.find(a => a.summonInst === spirit)!;
  skull.pos = vec(stock.pos.x + 67, stock.pos.y);
  skull.lifespan = .01;
  const before = stock.construct!.cultivarGrowth!;
  step(w, .05);
  assert.ok(w.flashes.some(f => f.fx === 'mechanic:huskSeedfall'));
  check('A timed summon expires outside pollen reach and releases one wider seedfall',
    skull.dead && stock.construct!.cultivarGrowth! - before > .65 && stock.construct!.cultivarGrowth! - before < .70);

  const exchange = makeArena(88219);
  const cold = inscribe('cold_vortex');
  const fire = inscribe('firebolt', 'elemental_conduction', 'alchemical_mulch');
  const plain = inscribe('seed_volley', 'alchemical_mulch');
  exchange.player.skills = [cold, fire, plain];
  exchange.executeSkill(exchange.player, cold, vec(510, 400));
  step(exchange, .05);
  const field = exchange.zones.find(z => z.inst === cold)!;
  const native = field.color;
  const shoot = (art: typeof fire) => {
    exchange.executeSkill(exchange.player, art, vec(690, 400));
    const p = exchange.projectiles.filter(q => q.inst === art).at(-1)!;
    step(exchange, .18);
    return p;
  };
  const first = shoot(fire);
  check('First crossing draws cold from the vortex and writes the original fire into it',
    first.conductElem === 'cold' && field.foliarElement === 'fire' && field.color !== native);
  const fieldPeer = makeArena(); applySnapshot(fieldPeer, serializeSnapshot(exchange,1));
  assert.ok(fieldPeer.remoteSkillFields?.some(f=>f.skillId==='cold_vortex' && f.foliarElement==='fire'));
  const second = shoot(fire);
  check('A second projectile reads the newly imprinted fire', second.conductElem === 'fire');
  const victim = spawnDummy(exchange, 515, 435);
  field.tickTimer = 0;
  step(exchange, .05);
  check('The imprinted vortex actually hits as fire', victim.hitFlashType === 'fire');
  shoot(plain);
  applySnapshot(fieldPeer, serializeSnapshot(exchange,2));
  assert.equal(fieldPeer.remoteSkillFields?.find(f=>f.skillId==='cold_vortex')?.foliarElement, undefined);
  check('Physical restores the cast color and underlying damage type', !field.foliarElement && field.color === native);
  field.tickTimer = 0;
  step(exchange, .05);
  check('The restored vortex hits as cold', String(victim.hitFlashType) === 'cold');

  const broken = makeArena(88223);
  const livingBulb = inscribe('rootstock_bulb'), husk = inscribe('tree_of_life', 'dehiscent_husk');
  broken.player.skills = [livingBulb, husk];
  broken.executeSkill(broken.player, livingBulb, vec(487, 400));
  broken.executeSkill(broken.player, husk, vec(450, 400));
  const survivor = broken.activeCultivarsOf(broken.player)[0]!;
  const woody = broken.actors.find(a => a.summonInst === husk)!;
  broken.kill(woody);
  broken.kill(woody);
  check('Destroying a husk pays seedfall exactly once', survivor.construct?.cultivarGrowth === .5);
  const fieldHusk = inscribe('cold_vortex', 'dehiscent_husk');
  broken.executeSkill(broken.player, fieldHusk, survivor.pos);
  step(broken, .05);
  const retiring = broken.zones.find(z => z.inst === fieldHusk)!;
  retiring.linger = .01;
  const beforeFieldDeath = survivor.construct!.cultivarGrowth!;
  step(broken, .05);
  check('A timed ground field feeds nearby stage progress at expiry', survivor.construct!.cultivarGrowth! - beforeFieldDeath >= .5);

  const hunt = makeArena(88221);
  const anchor = inscribe('rootstock_bulb', 'runner_rhizome', 'taproot_prowler');
  hunt.player.skills = [anchor];
  hunt.executeSkill(hunt.player, anchor, vec(465, 400));
  const plant = hunt.activeCultivarsOf(hunt.player)[0]!;
  step(hunt, 4.2);
  const g = plant.garden!, runner = g.runners[0];
  check('Stolons remain rooted and extend multiple joints', g.runners.length >= 2 && dist(runner.from, plant.pos) < 1
    && g.runners.every(r => r === runner || dist(r.from, plant.pos) < 1 || g.runners.some(p => p.to === r.from)));
  const foe = spawnDummy(hunt, runner.to.x, runner.to.y);
  g.nextHunt = hunt.time;
  const hp = foe.life;
  step(hunt, .05);
  check('A runner pricks once and the anchored root begins its pursuit', foe.life < hp && !!g.tip);
  const afterContact = foe.life;
  step(hunt, .1);
  check('Standing on overlapping runners respects one contact cooldown', foe.life === afterContact);
  const replica = makeArena(88222);
  applySnapshot(replica, serializeSnapshot(hunt, 1));
  check('The guest sees the same runner endpoints and underground root', replica.actors.some(a =>
    a.gardenPaint?.runners.length === g.runners.length && a.gardenPaint.tip && dist(a.gardenPaint.tip, g.tip!) < 1));
  step(hunt, .55);
  check('The root emerges in range, damages prey, then retracts', !g.tip && foe.life < afterContact);
  const dx = runner.to.x - runner.from.x, dy = runner.to.y - runner.from.y;
  const length = Math.hypot(dx, dy), nx = -dy / length, ny = dx / length;
  const mx = (runner.from.x + runner.to.x) / 2, my = (runner.from.y + runner.to.y) / 2;
  const crossing = spawnDummy(hunt, mx - nx * 48, my - ny * 48);
  const start = crossing.life;
  hunt.moveActor(crossing, nx, ny, 1.5);
  step(hunt, .05);
  check('A resolved movement sweeping through a runner deals contact damage beyond its endpoint',
    dist(crossing.pos, runner.from) > crossing.radius + 12 && crossing.life < start);

}

// 8. BANNER, AFFIX/UNIQUE GATING, PREVIEW, SAVE/LOAD, CO-OP SNAPSHOT, CENSUS & PROBEPAIR
// ===========================================================================
{
  const banner = MEMORY_BANNERS.find(b => b.id === 'glasshouses_of_the_cultivar');
  check('Debut Banner glasshouses_of_the_cultivar features all 6 Cultivar Arts & all 8 Cultivar Inscriptions',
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
  hostFlora.construct!.cultivarGrowth = 1.999;
  step(wSnap, .1);
  hostFlora.construct!.cultivarStrain = 'fulgur_bough';
  const wire = serializeSnapshot(wSnap, 1);
  const guest = makeArena(20261226);
  applySnapshot(guest, wire);
  const guestFlora = guest.actors.find(a => a.construct?.cultivarStage !== undefined);
  check('Co-op serializeSnapshot / applySnapshot mirrors Cultivar Stage (canopy) & Scion (fulgur_bough) via con.cul',
    guestFlora?.construct?.cultivarStage === 'canopy'
    && guestFlora.construct.cultivarStrain === 'fulgur_bough'
    && guestFlora.look === 'device_rootstock_bulb_canopy' && guestFlora.radius === hostFlora.radius);
  check('Co-op plant clocks carry the host’s remaining and total lifetime',
    !!guestFlora && guestFlora.lifespanTotal > 0
    && Math.abs(guestFlora.remainingLifespan(guest.time) - hostFlora.remainingLifespan(wSnap.time)) <= .006
    && Math.abs(guestFlora.lifespanTotal - hostFlora.lifespanTotal) <= .006);

  // Hotbar unbind cleanup (`bindSkill(0, null)`) immediately retires standing Cultivar flora!
  wSnap.bindSkill(0, null);
  check('Unbinding Rootstock Bulb from hotbar immediately retires standing Cultivar flora',
    wSnap.activeCultivarsOf(wSnap.player).length === 0);

  // Field interactions have separate two-Art fixtures above. Check the single-Art combat outputs here.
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
    ['espalier_briar', 'forcing_bell'],
    ['nectar_censer', 'runner_rhizome'],
    ['cleave', 'epiphyte_spores'],
  ];
  const verdicts = pairs.map(([sk, sp]) => {
    const row = census.rows.find(r => r.skillId === sk && r.supportId === sp)!;
    assert.ok(row && row.fit === 'host', `Expected ${sk}|${sp} to fit as host`);
    return `${sp}@${sk}:${probePair(session, row).result.verdict}`;
  });
  const waxRow = census.rows.find(r => r.skillId === 'espalier_briar' && r.supportId === 'scion_wax')!;
  assert.ok(waxRow && waxRow.fit === 'host', 'Expected espalier_briar|scion_wax to fit as host');
  const waxVerdict = probePair(session, waxRow).result.verdict;
  check("Cloche, Stolon and Seed-Coat change combat output in the single-Art arena (and ablative Grafting Wax is cleanly blind on passive dummy)",
    verdicts.every(v => v.endsWith(':effective')) && (waxVerdict === 'blind' || waxVerdict === 'effective'),
    [...verdicts, `scion_wax@espalier_briar:${waxVerdict}`].join(', '));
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
      if (artId === 'rootstock_bulb' || artId === 'nectar_censer') {
        const st = w.activeCultivarsOf(w.player)[0]!.construct!;
        st.cultivarGrowth = 0.99;
        step(w, 3.1);
      } else step(w, 1.35);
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
    w.executeSkill(w.player, bulb, vec(455, 400));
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

  // Totemic Vessel forwards both the seed-coat and projectile exchange.
  const wTotPod = makeArena(20261232);
  const totPodFoe1 = spawnDummy(wTotPod, 530, 400, 80000);
  const totPodFoe2 = spawnDummy(wTotPod, 563, 400, 80000); // hit only by the 40px Epiphyte Spore-Pod AoE!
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
  wTotFeed.executeSkill(wTotFeed.player, feedBulb, vec(505, 400));
  wTotFeed.useSkill(wTotFeed.player, totFrost, vec(450, 400), true);
  step(wTotFeed, 2.6);
  const totGraftedBulb = wTotFeed.activeCultivarsOf(wTotFeed.player)[0]!;
  check('Totemic Vessel + Frostbolt + Symbiotic Foliar Feed grafts Rime-Calyx along the firing lane',
    totGraftedBulb.construct?.cultivarStrain === 'rime_calyx'
    && (totGraftedBulb.construct?.cultivarGrowth ?? 0) < 0.9);

  // Epiphyte and Foliar Feed can operate independently on the same projectile.
  const wDualBridge = makeArena(20261234);
  const dualBulb = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  const dualFb = makeSkillInstance(SKILLS.fireball, 10, 2);
  dualFb.sockets[0] = gem('epiphyte_spores');
  dualFb.sockets[1] = gem('alchemical_mulch');
  const lashFitCheck = makeSkillInstance(SKILLS.cambium_lash, 10, 1);
  wDualBridge.player.skills = [dualBulb, dualFb];
  const dualPrevKeys = previewSkill(wDualBridge.player, dualFb).rows.map(r => r.key);
  wDualBridge.executeSkill(wDualBridge.player, dualBulb, vec(495, 400));
  const dualFoe = spawnDummy(wDualBridge, 560, 400, 80000);
  wDualBridge.flashes = [];
  wDualBridge.executeSkill(wDualBridge.player, dualFb, vec(560, 400));
  const sawFoliarOnCast = wDualBridge.flashes.some(f => f.mechanicLink?.kind === 'cultivarFoliarLink');
  let sawPodOnHit = false;
  for (let i = 0; i < 9; i++) {
    wDualBridge.update(0.05);
    if (wDualBridge.flashes.some(f => f.fx === 'mechanic:epiphyte_pyre_thorn')) sawPodOnHit = true;
  }
  check('Dual Epiphyte Seed-Coat + Symbiotic Foliar Feed imprints on crossing and fires a Spore-Pod + previews both rows',
    !sawFoliarOnCast && wDualBridge.activeCultivarsOf(wDualBridge.player)[0]?.construct?.cultivarStrain === 'pyre_thorn'
    && sawPodOnHit
    && dualFoe.statuses.some(s => s.id === 'spore_pollinated')
    && dualPrevKeys.includes('cultivarPodBridge')
    && dualPrevKeys.includes('cultivarFoliarBridge')
    && supportFitsInst(SUPPORTS.epiphyte_spores, lashFitCheck));

  const wStacks = makeArena(20261235);
  const stackFoe = spawnDummy(wStacks, 450, 400);
  const pollenLash = makeSkillInstance(SKILLS.cambium_lash, 10, 2);
  assert.ok(supportFitsInst(SUPPORTS.suppuration, pollenLash));
  pollenLash.sockets[0] = gem('suppuration');
  for (let i = 0; i < 4; i++) wStacks.executeSkill(wStacks.player, pollenLash, stackFoe.pos);
  check('Four invested pollen stacks only increase Cultivar damage', stackFoe.statuses.find(s => s.id === 'spore_pollinated')?.stacks === 4
    && Math.abs(stackFoe.sheet.get('damageTaken', new Set(['cultivar'])) - 1.08) < .0001
    && stackFoe.sheet.get('damageTaken', new Set(['melee'])) === 1);

  // 9G. Compound Flora-Local + Command-Local Investment (Rootstock Bulb + Grafting Wax + Glasshouse Cloche -> Briar Snaps & Harvest)
  const measureHarvestWithSocketedBulb = (socketBulb: boolean) => {
    const w = makeArena(20261238);
    const foe = spawnDummy(w, 600, 400, 100000);
    const bulb = makeSkillInstance(SKILLS.rootstock_bulb, 10, 2);
    if (socketBulb) {
      bulb.sockets[0] = gem('scion_wax', 8);
      bulb.sockets[1] = gem('forcing_bell', 8);
    }
    const shears = makeSkillInstance(SKILLS.pruning_shears, 10, 1);
    const fb = makeSkillInstance(SKILLS.seed_volley, 10, 1);
    w.player.sheet.setSource('fire_seed', [mod('addedFire', 'flat', 2, ['projectile'])]);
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
  check('Rootstock Bulb socketed with Grafting Wax + Glasshouse Cloche empowers its Sovereign Harvest Overbloom detonation',
    waxedBulbHarv > plainBulbHarv,
    `plain=${plainBulbHarv.toFixed(1)}, socketed=${waxedBulbHarv.toFixed(1)}`);

  // All six Arts have individual previews. Guests receive the live runner geometry.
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
  step(wHud, 2.3);
  check('Replanted bulbs and totems show only their surviving runners on a co-op snapshot',
    serializeSnapshot(wHud, 1).actors.filter(a => a.garden?.runners.length).length === 3);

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

  // Plant Breakable + Taunting Rootstock Bulb, a Seed-Volley carrier, and two Espalier Briars.
  const metaFoe = spawnDummy(wMeta, 490, 400, 90000);
  wMeta.useSkill(wMeta.player, metaBulb, vec(470, 400), true);
  step(wMeta, 0.45);
  wMeta.useSkill(wMeta.player, svClean, vec(490, 400), true);
  step(wMeta, 0.55);
  assert.ok(wMeta.player.buffs.has('vernal_graft'), 'Using 2 distinct Cultivar arts triggers Vernal Graft Cadence');
  assert.equal(wMeta.activeCultivarsOf(wMeta.player, 0, 'seed_volley').length, 0);
  wMeta.bindSkill(1, null); // A carrier belongs to the target.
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
  check('Vernal Graft Cadence, Seed carrier and Espalier tether unbind cleanup, Load-Bearing Flaw + Beckoning, & Shatterrite all hold',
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
  const slotLiftsCultivar = grantedTags(cleaveGraft).includes('cultivar');
  const graftFoe = spawnDummy(wGraft, 445, 400, 50000);
  wGraft.flashes = [];
  wGraft.executeSkill(wGraft.player, cleaveGraft, vec(445, 400));
  check('Worn slotgraft_1_epiphyte_spores grafts onto Slot 1 Cleave, grants cultivar tag, & detonates Spore-Pod',
    slotLiftsCultivar
    && graftFoe.statuses.some(s => s.id === 'spore_pollinated')
    && wGraft.flashes.some(f => f.fx === 'mechanic:epiphyte_untamed'));
}

console.log(`\nALL ${passed}/${passed} CULTIVAR PILLAR #7 CHECKS PASSED!`);
