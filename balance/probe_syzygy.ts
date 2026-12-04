// ---------------------------------------------------------------------------
// probe_syzygy.ts
// Comprehensive end-to-end QA & cross-game integration probe for Track A
// Pillar #6 (Scales of the Syzygy — Horological Duality & Eclipse Equilibrium):
//   - 6 Arts: heliacal_vesper, umbral_crescent, equinox_vespers,
//             armillary_escapement, meridian_sunder, syzygy_culmination
//   - 6 Inscriptions: lead_pendulum, verge_escapement, diamond_ring_corona,
//                     prolonged_totality, vesper_pendulum, bimetallic_coil
//   - 6 Full 15-node Art Specialization Trees (SYZYGY_TREES, 90 nodes, 48 leaf routes)
//   - Solar (+) & Lunar (−) Pendulum Math, Counterweight Rebounds, & Meridian (0) Equinox Transits
//   - ±100 Syzygy Totality Overdrive + Adaptive Equinox Vespers Twin-Aspect Echo
//   - Armillary Escapement Orrery Cadence, Counterweight Feed, & Synchronized Meridian Beams
//   - Perihelion Cleave Martial Alternation & Grand Culmination (culminate / eclipse / oscillate)
//   - Modular Cross-Catalog Inscriptions (Horologe Escapement on Fireball/Frostbolt,
//     Bimetallic Escapement on Cleave & Heliacal Ray, + self-lifted 'syzygy' support chaining)
//   - Exact 1.500x syzygyGain Non-Double-Dip Law across all 6 Arts & Transits
//   - Banner/Affix/Unique Gating, Co-op ActorW.syz Snapshot Sync, Census Hygiene, & 6/6 'effective' probePair
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { SYZYGY_TREES } from '../src/data/syzygyTrees';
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
  instanceEffects,
  instanceSyzygy,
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
import { SYZYGY_CFG, counterweightMultiplier, stepSyzygyNeedle } from '../src/engine/syzygy';
import { vec } from '../src/core/math';
import { rebuildSkill, serializeCharacter } from '../src/meta/character';
import { applySeatMeta, applySnapshot, serializeSeatMeta, serializeSnapshot } from '../src/net/snapshot';
import { PASSIVE_STAT_SYMBOLS, PASSIVE_TAG_SYMBOLS } from '../src/data/passiveNodeSymbols';
import { SKILL_ICON_CATALOG } from '../src/render/skillIconCatalog';
import { SUPPORT_ICON_CATALOG } from '../src/render/supportIconCatalog';
import { SHOWCASE_SETUPS } from '../src/data/skillShowcase';
import { greenProbes } from './proberoster';

const SYZYGY_ARTS = [
  'heliacal_vesper', 'umbral_crescent', 'equinox_vespers',
  'armillary_escapement', 'meridian_sunder', 'syzygy_culmination',
] as const;

const SYZYGY_SUPPORTS = [
  'lead_pendulum', 'verge_escapement', 'diamond_ring_corona',
  'prolonged_totality', 'vesper_pendulum', 'bimetallic_coil',
] as const;

const SYZYGY_STATS = [
  'syzygyGain', 'syzygySwing', 'equinoxBurst',
  'counterweightBonus', 'totalityDuration', 'escapementBridge',
] as const;

let passed = 0;
function check(label: string, cond: unknown, detail = '') {
  assert.ok(cond, `${label}${detail ? ` — ${detail}` : ''}`);
  passed++;
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

function makeArena(seed = 20261206) {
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
    mod('lifeRegen', 'override', 0),
    mod('armor', 'override', 0),
    mod('evasion', 'override', 0),
    mod('blockChance', 'override', 0),
  ]);
  d.life = d.maxLife();
  w.actors.push(d);
  return d;
}

// ===========================================================================
// 1. BOOT VALIDATION, REGISTRIES, ICONS, SHEET, CODEX & ROSTER ENROLLMENT
// ===========================================================================
{
  const warnings: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')); };
  try { validateContent(); } finally { console.warn = origWarn; }
  const syzWarn = warnings.filter(w =>
    /syzygy|heliacal_vesper|umbral_crescent|equinox_vespers|armillary_escapement|meridian_sunder|penumbra_marked|vesper_pendulum|bimetallic_coil/i.test(w));
  check('Zero content validation warnings across all Syzygy registries',
    syzWarn.length === 0, syzWarn.join('; '));

  for (const id of SYZYGY_ARTS) {
    const def = SKILLS[id];
    check(`Art '${id}' registered with 'syzygy' tag, tree, & vector icon`,
      !!def && def.tags.includes('syzygy') && !!def.tree && !!SKILL_ICON_CATALOG[id as keyof typeof SKILL_ICON_CATALOG]);
  }
  for (const id of SYZYGY_SUPPORTS) {
    const sup = SUPPORTS[id];
    check(`Inscription '${id}' registered with vector icon`,
      !!sup && !!SUPPORT_ICON_CATALOG[id as keyof typeof SUPPORT_ICON_CATALOG]);
  }
  for (const st of SYZYGY_STATS) {
    check(`Stat '${st}' has STAT_DEFS entry, Character Sheet blurb, & Passive symbol`,
      !!STAT_DEFS[st] && !!statBlurbOf(st) && (st === 'escapementBridge' || !!PASSIVE_STAT_SYMBOLS[st]));
  }
  check('penumbra_marked status, DEBUFF_LOOKS, syzygy_totality BUFF_LOOK, & passive tag symbols wired',
    !!STATUS_DEFS.penumbra_marked
    && !!DEBUFF_LOOKS.penumbra_marked
    && !!GRANTED_BUFF_LOOKS.syzygy_totality
    && !!PASSIVE_TAG_SYMBOLS.syzygy
    && !!PASSIVE_TAG_SYMBOLS['vs:penumbraMarked']);

  const ruleTopic = mechanicTopic('rule/syzygyEquilibrium');
  check('Codex mechanics topic rule/syzygyEquilibrium & Equinox Cadence combo registered',
    !!ruleTopic?.title && !!COMBO_RULES.equinox_cadence && !!SHOWCASE_SETUPS.syzygy_culmination);

  const banner = MEMORY_BANNERS.find(b => b.id === 'scales_of_the_syzygy');
  check('Debut Banner scales_of_the_syzygy features all 6 Syzygy Arts and all 6 Syzygy Inscriptions',
    !!banner
    && SYZYGY_ARTS.every(id => banner.featured.some(f => f.kind === 'skill' && f.id === id))
    && SYZYGY_SUPPORTS.every(id => banner.featured.some(f => f.kind === 'support' && f.id === id)));

  check('probe_syzygy.ts enrolled in greenProbes roster',
    greenProbes().some(p => p.probe === 'probe_syzygy.ts'));
}

// ===========================================================================
// 2. 6×15-NODE SPECIALIZATION TREES (90 NODES, 48 LEAF ROUTES) & SAVE/LOAD
// ===========================================================================
{
  const canonical = (x: unknown): string =>
    JSON.stringify(x, (_k, v) => Array.isArray(v) ? [...v].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) : v);

  let totalNodes = 0;
  let totalRoutes = 0;
  for (const id of SYZYGY_ARTS) {
    const def = SKILLS[id];
    const nodes = SYZYGY_TREES[id].nodes!;
    totalNodes += nodes.length;
    assert.equal(nodes.length, 15, `${id} has 15 nodes`);
    const g = treeGraph(def)!;
    assert.equal(g.limbs.length, 2, `${id} has 2 exclusive limbs`);
    const roots = nodes.filter(n => !n.links?.length && nodes.some(c => c.links?.includes(n.id)));
    for (const root of roots) {
      const mids = nodes.filter(n => n.links?.includes(root.id));
      for (const mid of mids) {
        const leaves = nodes.filter(n => n.links?.includes(mid.id));
        for (const leaf of leaves) {
          totalRoutes++;
          const w = makeArena(9600 + totalRoutes);
          const inst = makeSkillInstance(def, MAX_SKILL_LEVEL, 2);
          w.meta.knownSkills.set(id, inst);
          w.player.skills[0] = inst;
          for (const nid of [root.id, mid.id, leaf.id]) {
            w.pickTreeNode(id, nid);
            assert.ok(inst.treeNodes?.includes(nid), `pick ${id}:${nid}`);
          }
          const valid = validTreeNodes(def, inst.treeNodes ?? []);
          assert.equal(valid?.length, bandPointsAt(MAX_SKILL_LEVEL) - 1);
          const saved = rebuildSkill(serializeCharacter(w).knownSkills.find(k => k.skillId === id)!)!;
          assert.equal(canonical(instanceSyzygy(saved)), canonical(instanceSyzygy(inst)));
          assert.equal(canonical(instanceEffects(saved)), canonical(instanceEffects(inst)));
          const other = makeArena(9700 + totalRoutes);
          applySeatMeta(other, other.localSeat, serializeSeatMeta(w.localSeat));
          const wired = other.meta.knownSkills.get(id)!;
          assert.equal(canonical(instanceSyzygy(wired)), canonical(instanceSyzygy(inst)));
          assert.equal(canonical(instanceEffects(wired)), canonical(instanceEffects(inst)));
        }
      }
    }
  }
  check('All 6 Syzygy Specialization Trees (90 nodes, 48 leaf routes) survive w.pickTreeNode, save & co-op wire roundtrips',
    totalNodes === 90 && totalRoutes === 48, `nodes=${totalNodes}, routes=${totalRoutes}`);

  const rayInst = makeSkillInstance(SKILLS.heliacal_vesper, 20);
  rayInst.treeNodes = ['bimetallic_heliostat'];
  check('Bimetallic Heliostat keystone folds aspect -> equinox onto Heliacal Ray',
    instanceSyzygy(rayInst)?.aspect === 'equinox' && instanceSyzygy(rayInst)?.swing === 42);

  const culmInst = makeSkillInstance(SKILLS.syzygy_culmination, 20);
  culmInst.treeNodes = ['total_occultation'];
  const culmFx = instanceEffects(culmInst).find(e => e.type === 'syzygyCommand');
  check('Total Occultation keystone folds mode -> eclipse onto Grand Culmination',
    culmFx?.type === 'syzygyCommand' && culmFx.mode === 'eclipse');
}

// ===========================================================================
// 3. PURE PENDULUM MATH, COUNTERWEIGHT REBOUND, EQUINOX TRANSIT & PASSIVE DECAY
// ===========================================================================
{
  const cwSame = counterweightMultiplier(60, 'solar', 0.25);
  const cwOpp = counterweightMultiplier(-80, 'solar', 0.25);
  check('Counterweight Rebound is 1.0x on same-pole push and scales proportionally on opposing excursion',
    cwSame === 1 && Math.abs(cwOpp - (1 + 0.8 * (SYZYGY_CFG.reboundMaxBonus + 0.25))) < 1e-6,
    `same=${cwSame}, opp=${cwOpp.toFixed(4)}`);

  const s1 = stepSyzygyNeedle(30, 'lunar', 45);
  check('stepSyzygyNeedle detects Meridian (0) crossing cleanly',
    s1.crossedZero && s1.nextNeedle === -15 && s1.reachedTotality === null);

  const sTot = stepSyzygyNeedle(75, 'solar', 38);
  check('stepSyzygyNeedle detects +100 Solar Totality and resets needle cleanly to 0',
    sTot.reachedTotality === 'solar' && sTot.nextNeedle === 0);

  // Live combat: Solar build-up -> Lunar Counterweight Rebound -> Meridian Crossing Equinox Transit!
  const wBase = makeArena(20261208);
  const foeBase = spawnDummy(wBase, 560, 400, 50000);
  const cresBase = makeSkillInstance(SKILLS.umbral_crescent, 10);
  wBase.executeSkill(wBase.player, cresBase, vec(560, 400));
  step(wBase, 0.35); // hit on outbound leg only before return
  const dmgFromZero = foeBase.maxLife() - foeBase.life;

  const wReb = makeArena(20261208);
  wReb.player.syzygyNeedle = 80; // deep Solar excursion!
  const foeReb = spawnDummy(wReb, 560, 400, 50000);
  const cresReb = makeSkillInstance(SKILLS.umbral_crescent, 10);
  wReb.executeSkill(wReb.player, cresReb, vec(560, 400));
  step(wReb, 0.35);
  const dmgFromSolar80 = foeReb.maxLife() - foeReb.life;
  check('Nocturnal Crescent cast from +80 Solar deals amplified Counterweight Rebound damage vs cast from 0',
    dmgFromSolar80 > dmgFromZero * 1.28 && wReb.player.syzygyNeedle === 42,
    `from0=${dmgFromZero.toFixed(1)}, from+80=${dmgFromSolar80.toFixed(1)}, needle=${wReb.player.syzygyNeedle}`);

  // Second Nocturnal Crescent from +42 crosses 0 (+42 - 38 = +4, third crosses +4 - 38 = -34)!
  wReb.executeSkill(wReb.player, cresReb, vec(560, 400)); // +42 -> +4
  wReb.player.mana = wReb.player.maxMana() - 40;
  const manaBeforeTransit = wReb.player.mana;
  const wardBeforeTransit = wReb.player.ward;
  wReb.executeSkill(wReb.player, cresReb, vec(560, 400)); // +4 -> -34 (CROSSES ZERO!)
  const sawEquinoxBurst = wReb.flashes.some(f => f.fx === 'mechanic:syzygyEquinox');
  const markedFoe = foeReb.statuses.some(s => s.id === 'penumbra_marked' && s.stacks > 0);
  check('Crossing the Meridian (0) fires Equinox Transit burst, restores Mana + Ward, and stamps Penumbra Marked',
    wReb.player.syzygyNeedle < 0
    && sawEquinoxBurst
    && wReb.player.mana > manaBeforeTransit
    && wReb.player.ward > wardBeforeTransit
    && markedFoe,
    `needle=${wReb.player.syzygyNeedle}, ward=${wReb.player.ward.toFixed(1)}`);

  // Passive decay after SYZYGY_CFG.decayDelaySec & zone load reset:
  const needleAt3s = (step(wReb, 3.0), wReb.player.syzygyNeedle);
  check('Syzygy needle holds steady during active combat window (< 6s)',
    needleAt3s === -34);
  step(wReb, 6.5);
  check('Syzygy needle settles smoothly back to 0 after idle decay window',
    wReb.player.syzygyNeedle === 0);

  wReb.player.syzygyNeedle = 64;
  wReb.loadZone(wReb.zone.id);
  check('loadZone resets actor Syzygy needle cleanly to 0',
    wReb.player.syzygyNeedle === 0 && wReb.player.syzygyTotalityUntil === 0);
}

// ===========================================================================
// 4. ±100 SYZYGY TOTALITY OVERDRIVE & EQUINOX VESPERS TWIN-ASPECT ECHO
// ===========================================================================
{
  const w = makeArena(20261209);
  const foe = spawnDummy(w, 560, 400, 80000);
  const ray = makeSkillInstance(SKILLS.heliacal_vesper, 10);
  const baseCastSpeed = w.player.sheet.get('castSpeed');

  w.executeSkill(w.player, ray, vec(560, 400)); // 0 -> +38
  w.executeSkill(w.player, ray, vec(560, 400)); // +38 -> +76
  w.flashes = [];
  w.executeSkill(w.player, ray, vec(560, 400)); // +76 + 38 = +114 -> +100 SOLAR TOTALITY -> resets to 0!

  check('Reaching +100 ignites Solar Corona Totality, grants syzygy_totality haste buff, & resets needle to 0',
    w.player.syzygyNeedle === 0
    && w.player.buffs.has('syzygy_totality')
    && w.player.syzygyTotalityPole === 'solar'
    && w.player.sheet.get('castSpeed') > baseCastSpeed
    && w.flashes.some(f => f.fx === 'mechanic:syzygyCorona'));

  // Cast Equinox Vespers DURING Syzygy Totality -> fires Twin-Aspect Echo (2 ground blasts from 1 cast)!
  const hpBeforeVespers = foe.life;
  const vespers = makeSkillInstance(SKILLS.equinox_vespers, 10);
  w.executeSkill(w.player, vespers, vec(560, 400));
  step(w, 0.2); // primary ground blast lands (delay 0.14s)
  const hpAfterFirstRing = foe.life;
  step(w, 0.35); // Twin-Aspect Echo repeat lands!
  const hpAfterSecondRing = foe.life;
  check('Equinox Vespers manifests Twin-Aspect secondary ring automatically during Syzygy Totality',
    hpAfterFirstRing < hpBeforeVespers && hpAfterSecondRing < hpAfterFirstRing,
    `firstDrop=${(hpBeforeVespers - hpAfterFirstRing).toFixed(1)}, echoDrop=${(hpAfterFirstRing - hpAfterSecondRing).toFixed(1)}`);
}

// ===========================================================================
// 5. ARMILLARY ESCAPEMENT ORRERY, COUNTERWEIGHT FEED & MERIDIAN BEAMS
// ===========================================================================
{
  const w = makeArena(20261210);
  const foe = spawnDummy(w, 510, 400, 80000);
  const orreryInst = makeSkillInstance(SKILLS.armillary_escapement, 10);
  w.player.skills[0] = orreryInst;

  w.executeSkill(w.player, orreryInst, vec(480, 400));
  w.executeSkill(w.player, orreryInst, vec(500, 430));
  w.executeSkill(w.player, orreryInst, vec(500, 370)); // 3rd cast reuses oldest at cap 2!
  const activeOrreries = w.actors.filter(a => !a.dead && a.construct && a.summonInst?.def.id === 'armillary_escapement');
  check('Armillary Escapement enforces maxActive cap of 2 (and Tri-Ring Observatory raises cap to 3)',
    activeOrreries.length === 2);

  orreryInst.treeNodes = ['tri_ring_observatory'];
  w.executeSkill(w.player, orreryInst, vec(500, 360));
  const triOrreries = w.actors.filter(a => !a.dead && a.construct && a.summonInst?.def.id === 'armillary_escapement');
  check('Tri-Ring Observatory keystone fields 3 simultaneous Armillary Escapements',
    triOrreries.length === 3);

  w.player.syzygyNeedle = 40;
  const hpBeforePulse = foe.life;
  step(w, 1.35);
  check('Armillary Escapements pulse autonomously and feed opposing counterweight ticks toward 0',
    foe.life < hpBeforePulse && w.player.syzygyNeedle < 40,
    `needle=40 -> ${w.player.syzygyNeedle}`);

  // Crossing 0 triggers Synchronized Meridian Beams from all active Armillaries!
  w.player.syzygyNeedle = 18;
  w.flashes = [];
  const cres = makeSkillInstance(SKILLS.umbral_crescent, 10);
  w.executeSkill(w.player, cres, vec(510, 400)); // +18 -> -20 (crosses 0!)
  const meridianLinks = w.flashes.filter(f => f.mechanicLink?.kind === 'syzygyMeridianLink');
  check('Active Armillary Escapements fire Synchronized Meridian Beams on owner Equinox Transit',
    meridianLinks.length === 3, `beams=${meridianLinks.length}`);
}

// ===========================================================================
// 6. PERIHELION CLEAVE ALTERNATION & GRAND CULMINATION (3 MODES)
// ===========================================================================
{
  const w = makeArena(20261211);
  const foe = spawnDummy(w, 465, 400, 90000);
  const cleave = makeSkillInstance(SKILLS.meridian_sunder, 10);

  w.executeSkill(w.player, cleave, vec(465, 400)); // 0 -> +42 (or -42)
  const firstNeedle = w.player.syzygyNeedle;
  w.flashes = [];
  w.executeSkill(w.player, cleave, vec(465, 400)); // flips sign -> returns to 0 (>= 15 opposing excursion -> Equinox Transit!)
  const secondNeedle = w.player.syzygyNeedle;
  check('Perihelion Cleave alternates Solar and Lunar swings and triggers Equinox Transit on 2nd strike',
    Math.abs(firstNeedle) === 42
    && secondNeedle === 0
    && w.flashes.some(f => f.fx === 'mechanic:syzygyEquinox'));

  // Grand Culmination ('culminate') from +76 -> snaps across 0 & ignites instant Totality!
  w.player.syzygyNeedle = 76;
  w.player.buffs.clear();
  w.player.syzygyTotalityUntil = 0;
  const culm = makeSkillInstance(SKILLS.syzygy_culmination, 10);
  const hpBeforeCulm = foe.life;
  w.executeSkill(w.player, culm, vec(465, 400));
  check('Grand Culmination from |needle| >= 72 detonates burst, fires Equinox Transit, & ignites Syzygy Totality',
    foe.life < hpBeforeCulm && w.player.buffs.has('syzygy_totality'));

  // Total Occultation ('eclipse') consumes Penumbra Marked stacks for amplified burst:
  const wEcl = makeArena(20261212);
  const foePlain = spawnDummy(wEcl, 470, 400, 90000);
  const eclInst = makeSkillInstance(SKILLS.syzygy_culmination, 10);
  eclInst.treeNodes = ['total_occultation'];
  wEcl.player.syzygyNeedle = 40;
  wEcl.executeSkill(wEcl.player, eclInst, vec(470, 400));
  const plainDrop = foePlain.maxLife() - foePlain.life;

  const wEcl3 = makeArena(20261212);
  const foeMarked = spawnDummy(wEcl3, 470, 400, 90000);
  for (let s = 0; s < 3; s++) foeMarked.applyStatus('penumbra_marked', 0, 1, 'qa'); // 3 stacks!
  const eclInst3 = makeSkillInstance(SKILLS.syzygy_culmination, 10);
  eclInst3.treeNodes = ['total_occultation'];
  wEcl3.player.syzygyNeedle = 40;
  wEcl3.executeSkill(wEcl3.player, eclInst3, vec(470, 400));
  const markedDrop = foeMarked.maxLife() - foeMarked.life;
  check('Total Occultation consumes Penumbra Marked stacks for massive bonus damage & ignites Totality at 3+ stacks',
    markedDrop > plainDrop * 1.7
    && !foeMarked.statuses.some(s => s.id === 'penumbra_marked')
    && wEcl3.player.buffs.has('syzygy_totality'),
    `plain=${plainDrop.toFixed(1)}, 3stacks=${markedDrop.toFixed(1)}`);
}

// ===========================================================================
// 7. MODULAR CROSS-CATALOG INSCRIPTIONS (HOROLOGE & BIMETALLIC ESCAPEMENTS)
// ===========================================================================
{
  const w = makeArena(20261213);
  const foe = spawnDummy(w, 540, 400, 90000);

  // Classic Fireball + Horologe Escapement (vesper_pendulum) -> drives +Solar, self-lifts 'syzygy' supports!
  const fb = makeSkillInstance(SKILLS.fireball, 10, 2);
  assert.ok(supportFitsInst(SUPPORTS.vesper_pendulum, fb), 'Horologe Escapement fits Fireball');
  assert.ok(!supportFitsInst(SUPPORTS.lead_pendulum, fb), 'Weighted Bob refuses bare Fireball');
  fb.sockets = [{ def: SUPPORTS.vesper_pendulum, level: 5 }, null];
  check('Socketing Horologe Escapement into classic Fireball self-lifts Syzygy supports (Weighted Bob) into slot 2',
    supportFitsInst(SUPPORTS.lead_pendulum, fb));

  const frost = makeSkillInstance(SKILLS.frostbolt, 10, 1);
  frost.sockets = [{ def: SUPPORTS.vesper_pendulum, level: 5 }];

  w.executeSkill(w.player, fb, vec(540, 400)); // Fireball drives +34 Solar!
  const afterFb = w.player.syzygyNeedle;
  w.executeSkill(w.player, fb, vec(540, 400)); // +68 Solar!
  w.executeSkill(w.player, frost, vec(540, 400)); // Frostbolt rebounds -34 -> +34!
  w.flashes = [];
  w.executeSkill(w.player, frost, vec(540, 400)); // +34 -> 0 (Equinox Transit on classic Frostbolt!)
  check('Horologe Escapement couples classic Fireball (+Solar) and Frostbolt (−Lunar) into Counterweight Rebounds & Equinox Transits',
    afterFb === 34
    && w.player.syzygyNeedle === 0
    && w.flashes.some(f => f.fx === 'mechanic:syzygyEquinox'));

  // Classic Cleave + Bimetallic Escapement (bimetallic_coil) -> mono-skill self-oscillation!
  const cleave = makeSkillInstance(SKILLS.cleave, 10, 1);
  cleave.sockets = [{ def: SUPPORTS.bimetallic_coil, level: 5 }];
  w.player.pos = vec(480, 400);
  w.executeSkill(w.player, cleave, vec(540, 400));
  const c1 = w.player.syzygyNeedle;
  w.flashes = [];
  w.executeSkill(w.player, cleave, vec(540, 400));
  const c2 = w.player.syzygyNeedle;
  check('Bimetallic Escapement turns classic mono-skill Cleave into a self-oscillating Solar ↔ Lunar Equinox engine',
    Math.abs(c1) === 34 && c2 === 0 && w.flashes.some(f => f.fx === 'mechanic:syzygyEquinox'));

  // Mono-pole Heliacal Ray + Bimetallic Escapement -> overrides fixed Solar into alternating!
  const altRay = makeSkillInstance(SKILLS.heliacal_vesper, 10, 1);
  altRay.sockets = [{ def: SUPPORTS.bimetallic_coil, level: 5 }];
  w.executeSkill(w.player, altRay, vec(540, 400));
  const r1 = w.player.syzygyNeedle;
  w.executeSkill(w.player, altRay, vec(540, 400));
  const r2 = w.player.syzygyNeedle;
  check('Bimetallic Escapement also overrides mono-pole Heliacal Ray into alternating Solar ↔ Lunar swings',
    Math.abs(r1) === 38 && r2 === 0);
  void foe;
}

// ===========================================================================
// 8. EXACT 1.500x syzygyGain NON-DOUBLE-DIP LAW ACROSS ALL 6 ARTS
// ===========================================================================
{
  function measureArtDamage(artId: typeof SYZYGY_ARTS[number], gainBonus: number): number {
    const w = makeArena(20261214);
    if (gainBonus > 0) {
      w.player.sheet.setSource('qa_gain', [mod('syzygyGain', 'more', gainBonus)]);
    }
    const foe = spawnDummy(w, 480, 400, 100000);
    const inst = makeSkillInstance(SKILLS[artId], 1);
    w.player.skills[0] = inst;
    if (artId === 'syzygy_culmination') w.player.syzygyNeedle = 50;
    seedGlobalRandom(20261214);
    w.executeSkill(w.player, inst, vec(480, 400));
    step(w, artId === 'armillary_escapement' ? 1.4 : 0.3);
    return foe.maxLife() - foe.life;
  }

  for (const artId of SYZYGY_ARTS) {
    const base = measureArtDamage(artId, 0);
    const boosted = measureArtDamage(artId, 0.5);
    const ratio = boosted / Math.max(1e-6, base);
    check(`Exact 1.500x syzygyGain scaling (zero double-dip) on '${artId}'`,
      base > 0 && Math.abs(ratio - 1.5) < 0.02,
      `base=${base.toFixed(2)}, +50%=${boosted.toFixed(2)}, ratio=${ratio.toFixed(4)}x`);
  }
}

// ===========================================================================
// 9. BANNER/AFFIX/UNIQUE GATING, CO-OP SNAPSHOT, PREVIEW, CENSUS & PROBEPAIR
// ===========================================================================
{
  const freshAcc = makeAccount();
  check('Syzygy Pillar is locked on fresh account: pure-modifier affixes & Crown of the Twin Apse gated, skill-granting Horologe of Baily & Umbra eligible',
    !isPillarUnlockedForAccount(freshAcc, 'syzygy')
    && !isAffixUnlockedForAccount(ITEM_AFFIXES.dmg_syzygy, freshAcc)
    && !isAffixUnlockedForAccount(ITEM_AFFIXES.syzygy_pendulum, freshAcc)
    && !isAffixUnlockedForAccount(ITEM_AFFIXES.relic_syzygy_pendulum, freshAcc)
    && !isUniqueUnlockedForAccount(UNIQUES.crown_of_the_twin_apse, freshAcc)
    && isUniqueUnlockedForAccount(UNIQUES.horologe_of_baily_and_umbra, freshAcc));

  freshAcc.unlockedSkills.add('heliacal_vesper');
  freshAcc.explicitSkillUnlocks.add('heliacal_vesper');
  check('Unlocking any Syzygy Art opens Syzygy affixes and Crown of the Twin Apse in drop pools',
    isPillarUnlockedForAccount(freshAcc, 'syzygy')
    && isAffixUnlockedForAccount(ITEM_AFFIXES.dmg_syzygy, freshAcc)
    && isAffixUnlockedForAccount(ITEM_AFFIXES.syzygy_pendulum, freshAcc)
    && isUniqueUnlockedForAccount(UNIQUES.crown_of_the_twin_apse, freshAcc));

  // Co-op ActorW.syz wire roundtrip:
  const host = makeArena(20261215);
  host.player.syzygyNeedle = -62;
  host.player.syzygyTotalityUntil = host.time + 3.0;
  host.player.syzygyTotalityPole = 'lunar';
  const snap = serializeSnapshot(host, 1);
  const client = makeArena(20261216);
  applySnapshot(client, snap);
  check('Co-op snapshot replicates ActorW.syz needle and Totality pole accurately',
    client.player.syzygyNeedle === -62
    && client.player.syzygyTotalityPole === 'lunar'
    && client.player.syzygyTotalityUntil > client.time);

  // previewSkill rows across all 6 Syzygy Arts + Bridged Fireball:
  const wPrev = makeArena(20261217);
  for (const id of SYZYGY_ARTS) {
    const prev = previewSkill(wPrev.player, makeSkillInstance(SKILLS[id], 10));
    check(`previewSkill surfaces bespoke Syzygy rows for '${id}'`,
      prev.rows.some(r => r.key.startsWith('syzygy')));
  }
  const bridgedFb = makeSkillInstance(SKILLS.fireball, 10, 1);
  bridgedFb.sockets = [{ def: SUPPORTS.vesper_pendulum, level: 5 }];
  check('previewSkill surfaces Escapement swing row on Horologe-bridged Fireball',
    previewSkill(wPrev.player, bridgedFb).rows.some(r => r.key === 'syzygyBridgeRow'));

  // compatCensus: 0 suspects across all 6 Arts & 6 Supports
  const census = compatCensus();
  const syzArtSet = new Set<string>(SYZYGY_ARTS);
  const syzSupSet = new Set<string>(SYZYGY_SUPPORTS);
  const artSuspects = census.rows.filter(r => syzArtSet.has(r.skillId.split('@')[0]) && r.suspect?.length);
  const supSuspects = census.rows.filter(r => syzSupSet.has(r.supportId) && r.suspect?.length);
  check('Zero compatCensus suspects across all 6 Syzygy Arts and 6 Syzygy Inscriptions',
    artSuspects.length === 0 && supSuspects.length === 0,
    `artSuspects=${artSuspects.length}, supSuspects=${supSuspects.length}`);

  // 6/6 'effective' probePair runs:
  const session = makeProbeSession({ seeds: 2 });
  const pairTargets: [string, string][] = [
    ['heliacal_vesper', 'lead_pendulum'],
    ['umbral_crescent', 'verge_escapement'],
    ['equinox_vespers', 'diamond_ring_corona'],
    ['armillary_escapement', 'prolonged_totality'],
    ['fireball', 'vesper_pendulum'],
    ['cleave', 'bimetallic_coil'],
  ];
  for (const [skId, spId] of pairTargets) {
    const row = census.rows.find(r => r.skillId === skId && r.supportId === spId)!;
    assert.ok(row && row.fit === 'host', `Expected ${skId}|${spId} to fit as host`);
    const res = probePair(session, row).result;
    check(`probePair('${skId}', '${spId}') resolves 'effective'`,
      res.verdict === 'effective', `verdict=${res.verdict}`);
  }
}

// ===========================================================================
// 10. 3-WAY INSCRIPTION × ART INTEGRATION MATRIX (NEW<->NEW, NEW->OLD, OLD->NEW)
// ===========================================================================
{
  const gem = (id: keyof typeof SUPPORTS, level = 5) => ({ def: SUPPORTS[id], level });

  // 10A. Grand Culmination + Bimetallic Escapement cold-starts needle from 0 & triggers Equinox Transit
  const wCold = makeArena(20261220);
  const foeCold = spawnDummy(wCold, 480, 400);
  const culmCold = makeSkillInstance(SKILLS.syzygy_culmination, 10, 2);
  culmCold.sockets[0] = gem('bimetallic_coil');
  wCold.flashes = [];
  wCold.executeSkill(wCold.player, culmCold, vec(480, 400));
  check('Grand Culmination + Bimetallic Escapement cold-starts needle from 0 & fires Equinox Transit',
    Math.abs(wCold.player.syzygyNeedle) >= 30
    && wCold.flashes.some(f => f.fx === 'mechanic:syzygyEquinox')
    && foeCold.life < foeCold.maxLife());

  // 10B. Multistrike & Spell Echo step Syzygy pendulum per repeat WITH exact 1.500x syzygyGain (zero double-dip!)
  const measureMultistrikeSunder = (gainMore: number) => {
    const w = makeArena(20261221);
    if (gainMore > 0) w.player.sheet.setSource('qa_gain', [mod('syzygyGain', 'more', gainMore)]);
    const f = spawnDummy(w, 465, 400, 200000);
    const cl = makeSkillInstance(SKILLS.meridian_sunder, 1, 2);
    cl.sockets[0] = gem('multistrike');
    w.player.skills[0] = cl;
    seedGlobalRandom(20261221);
    w.useSkill(w.player, cl, vec(465, 400), true);
    let transits = 0;
    for (let i = 0; i < 36; i++) {
      w.flashes = [];
      w.update(0.05);
      if (w.flashes.some(fl => fl.fx === 'mechanic:syzygyEquinox')) transits++;
    }
    return { dmg: f.maxLife() - f.life, needle: w.player.syzygyNeedle, transits };
  };
  const ms0 = measureMultistrikeSunder(0);
  const ms50 = measureMultistrikeSunder(0.5);
  check('Perihelion Cleave + Multistrike steps pendulum across repeats, fires Equinox Transit, & keeps exact 1.500x syzygyGain',
    ms0.transits >= 1 && Math.abs(ms0.needle) === 42 && Math.abs(ms50.dmg / ms0.dmg - 1.5) < 0.02,
    `ratio=${(ms50.dmg / ms0.dmg).toFixed(4)}x, transits=${ms0.transits}`);

  const measureEchoRay = (gainMore: number) => {
    const w = makeArena(20261222);
    if (gainMore > 0) w.player.sheet.setSource('qa_gain', [mod('syzygyGain', 'more', gainMore)]);
    const f = spawnDummy(w, 540, 400, 200000);
    const ray = makeSkillInstance(SKILLS.heliacal_vesper, 1, 2);
    ray.sockets[0] = gem('spell_echo');
    w.player.skills[0] = ray;
    seedGlobalRandom(20261222);
    w.useSkill(w.player, ray, vec(540, 400), true);
    step(w, 1.0);
    return { dmg: f.maxLife() - f.life, needle: w.player.syzygyNeedle };
  };
  const er0 = measureEchoRay(0);
  const er50 = measureEchoRay(0.5);
  check('Heliacal Ray + Spell Echo steps needle twice (+76) & keeps exact 1.500x syzygyGain',
    er0.needle === 76 && Math.abs(er50.dmg / er0.dmg - 1.5) < 0.02,
    `ratio=${(er50.dmg / er0.dmg).toFixed(4)}x`);

  // 10C. Twin-Aspect Equinox Vespers preserves per-zone Solar (Burn) & Lunar (Penumbra) identities & upstream dmgMult
  const wTwin = makeArena(20261223);
  wTwin.player.sheet.setSource('qa_ail', [mod('statusChance', 'flat', 1.0)]);
  const twinFoe = spawnDummy(wTwin, 520, 400, 200000);
  const vespTwin = makeSkillInstance(SKILLS.equinox_vespers, 10, 2);
  wTwin.player.syzygyTotalityUntil = wTwin.time + 5.0;
  wTwin.player.syzygyTotalityPole = 'solar';
  wTwin.player.addBuff({ type: 'buff', id: 'syzygy_totality', duration: 5.0, mods: [] });
  wTwin.player.syzygyNeedle = -30;
  wTwin.executeSkill(wTwin.player, vespTwin, vec(520, 400), { dmgMult: 2.5 });
  step(wTwin, 0.18);
  const burnedR1 = twinFoe.statuses.some(s => s.id === 'burn');
  twinFoe.statuses = [];
  const hpMid = twinFoe.life;
  step(wTwin, 0.25);
  const r2Dmg = hpMid - twinFoe.life;
  check('Equinox Vespers Twin-Aspect Totality Echo isolates Ring 1 Solar Burn & Ring 2 Lunar Penumbra while preserving upstream mults',
    burnedR1
    && twinFoe.statuses.some(s => s.id === 'penumbra_marked')
    && !twinFoe.statuses.some(s => s.id === 'burn')
    && r2Dmg > 150);

  // 10D. Totemic Vessel (castAsTotem) & Forebear's Answer (Ancestral Call) inherit owner syzygyGain & feed owner needle
  const measureTotemRay = (gainMore: number) => {
    const w = makeArena(20261224);
    if (gainMore > 0) w.player.sheet.setSource('qa_gain', [mod('syzygyGain', 'more', gainMore)]);
    const f = spawnDummy(w, 540, 400, 200000);
    const totemRay = makeSkillInstance(SKILLS.heliacal_vesper, 1, 2);
    totemRay.sockets[0] = gem('spirit_totem');
    w.player.skills[0] = totemRay;
    seedGlobalRandom(20261224);
    w.useSkill(w.player, totemRay, vec(460, 400), true);
    step(w, 2.2);
    return { dmg: f.maxLife() - f.life, ownerNeedle: w.player.syzygyNeedle };
  };
  const tot0 = measureTotemRay(0);
  const tot50 = measureTotemRay(0.5);
  check('Totemic Vessel + Heliacal Ray inherits owner 1.500x syzygyGain & feeds pendulum ticks to owner',
    tot0.dmg > 0 && tot0.ownerNeedle > 0 && Math.abs(tot50.dmg / tot0.dmg - 1.5) < 0.03,
    `ownerNeedle=${tot0.ownerNeedle}, ratio=${(tot50.dmg / tot0.dmg).toFixed(4)}x`);

  // 10E. Sustained Totality + effectDuration & buff removal synchronization
  const wDur = makeArena(20261225);
  wDur.player.sheet.setSource('qa_dur', [mod('effectDuration', 'increased', 0.30)]);
  const rayDur = makeSkillInstance(SKILLS.heliacal_vesper, 10, 2);
  rayDur.sockets[0] = gem('prolonged_totality');
  wDur.player.syzygyNeedle = 80;
  wDur.executeSkill(wDur.player, rayDur, vec(520, 400));
  const extDur = wDur.player.buffs.get('syzygy_totality')?.remaining ?? 0;
  wDur.player.buffs.delete('syzygy_totality');
  step(wDur, 0.05);
  check('Sustained Totality + effectDuration extends syzygy_totality (> 7.5s) & buff cleanse syncs syzygyTotalityUntil',
    extDur > 7.5 && wDur.player.syzygyTotalityUntil === 0);

  // 10F. Armillary Escapement + Violent Genesis recycle burst, Structural Flaw + Beckoning deathBurst, Shatterrite, & hotbar unbind cleanup
  const wArm = makeArena(20261226);
  const armFoe = spawnDummy(wArm, 485, 400, 120000);
  const geyserArm = makeSkillInstance(SKILLS.armillary_escapement, 10, 2);
  geyserArm.sockets[0] = gem('violent_genesis');
  geyserArm.sockets[1] = gem('mana_feeder', 10);
  wArm.meta.knownSkills.set('armillary_escapement', geyserArm);
  wArm.player.skills[0] = geyserArm;
  wArm.executeSkill(wArm.player, geyserArm, vec(480, 400));
  wArm.executeSkill(wArm.player, geyserArm, vec(480, 430));
  wArm.flashes = [];
  wArm.executeSkill(wArm.player, geyserArm, vec(480, 400));
  const sawRecycleBurst = wArm.flashes.some(f => f.fx === 'mechanic:summonImpact');
  wArm.bindSkill(0, null);
  const leftAfterUnbind = wArm.actors.filter(a => !a.dead && a.summonInst?.def.id === 'armillary_escapement').length;
  check('Armillary Escapement fires Violent Genesis burst on recycle & retires cleanly on bindSkill(0, null)',
    sawRecycleBurst && leftAfterUnbind === 0 && armFoe.life < armFoe.maxLife());

  // 10G. Worn Slot-Graft (slotgraft_1_vesper_pendulum) self-lifting Weighted Bob & stepping pendulum
  const wGraft = makeArena(20261227);
  const fbGraft = makeSkillInstance(SKILLS.fireball, 10, 2);
  wGraft.meta.knownSkills.set('fireball', fbGraft);
  wGraft.player.skills[0] = fbGraft;
  const glove = rollItem({ ilvl: 25, rarity: 'magic', baseId: 'gloves_evasion', withFamily: 'slotgraft_1_vesper_pendulum' })!;
  wGraft.meta.equipped.gloves = glove;
  wGraft.recalcSeat(wGraft.localSeat);
  const slotLiftsBob = supportFitsInst(SUPPORTS.lead_pendulum, fbGraft);
  fbGraft.sockets[0] = gem('lead_pendulum');
  wGraft.executeSkill(wGraft.player, fbGraft, vec(540, 400));
  check('Worn slotgraft_1_vesper_pendulum grafts onto Slot 1 Fireball, self-lifts Weighted Bob, & steps pendulum',
    slotLiftsBob && wGraft.player.syzygyNeedle > 45);
}

console.log(`\nALL ${passed} SYZYGY PILLAR #6 PROBE CHECKS PASSED`);
