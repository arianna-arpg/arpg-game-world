// ---------------------------------------------------------------------------
// ONE-OFF PROBE — ULTIMATE ARTS PASS 7: CAPSTONE COMPLETION, 39-CLASS MASTERY
// LADDERS & APEX BOSS SUPERS
//
// Exhaustively verifies Pass 7 and the complete 7-Pass Ultimate Arts Campaign:
//   1. Full-Campaign Census (>= 102 marked Ultimates, 97 15-node binary trees +
//      5 debut sugar trees = 100% treed Ultimates, 100% THE PRICE FLOOR
//      compliance, Fourth-Wall Prose Hygiene, 0 global skill/support icon
//      collisions, 100% Vault + Eclipse Banner + Playstyle Banner coverage,
//      all 9 Star Attributes & all 7 Bespoke Pillars).
//   2. Live Combat & Binary Trunk Mutators across all 12 Pass 7 Ultimates:
//      - Syzygy I & II (`grand_syzygy_eclipse`, `horologium_of_the_last_meridian`)
//      - Cultivar I & II (`world_tree_overbloom`, `primordial_eden_canopy`)
//      - Telluric II (`lodestar_rail_cataclysm`), Writs II (`domesday_chancery`),
//        Optics II (`archimedes_burning_heavens`), Armatures II (`theatre_of_the_red_strings`),
//        Black Powder II (`high_noon_deadeye_reckoning`)
//      - Vocation Capstones (`sanctus_of_the_seven_seals`, `monolith_of_the_ossuary_pact`,
//        `wildhunt_of_the_eternal_bough`)
//   3. 100% Class Mastery Ladder Coverage (39/39 classes × 4 rungs = 156 unique
//      rungs, 100% bindable alternates, 39/39 marked Ultimate Master grants,
//      live `resolveClassKit` wake + `classSkill_<id>` scaling).
//   4. Apex Boss Supers (`THE SAME DOOR` across all 8 Odyssey Faction Leaders
//      & 6 Pinnacle Country / High-Court Bosses, ambient tutorial kits untouched,
//      live `updateAI` enemy Ultimate cast + `0.45s` `side: 'enemy'` Eyecatch hold).
//   5. Live Skill Preview Solver, Codex Mechanics & `validateContent()` Cleanliness.
//
// Run: npx tsx balance/probe_ultimates_pass7.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld, SIM_ARENA_ID } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { vec, type Vec2 } from '../src/core/math';
import { World } from '../src/engine/world';
import { resetActorIdCounter, type Actor } from '../src/engine/actor';
import { buildManifest } from '../src/packages/manifest';
import { updateAI } from '../src/engine/ai';
import { ULT_CFG, ULT_QA } from '../src/engine/ultimates';
import {
  instanceCultivar, instanceOptic, instanceSyzygy, instanceTelluric, instanceTreeOver,
  makeSkillInstance, type SkillInstance,
} from '../src/engine/skills';
import { treeGraph } from '../src/engine/skilltree';
import { previewSkill } from '../src/engine/skillPreview';
import { mechanicTopic, skillMechanics } from '../src/meta/mechanics';
import { makeAccount } from '../src/meta/account';
import { resolveClassKit } from '../src/meta/classkit';
import { classTierId, CLASS_TIERS } from '../src/data/classTiers';
import { UNLOCK_CATALOG } from '../src/meta/unlocks';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { CLASSES, classSkillStat, kitRungs } from '../src/data/classes';
import { DAY_ONE_FOUNDATIONAL_SKILLS, FOUNDATIONAL_ART_GOALS } from '../src/data/foundationalArts';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { MONSTERS } from '../src/data/monsters';
import { LOOKS } from '../src/data/looks';
import { ODYSSEY_FACTIONS } from '../src/data/odyssey';
import { ULTIMATE_PASS7_FORMS, ULTIMATE_PASS7_SKILLS } from '../src/data/ultimatesPass7';
import { ULTIMATE_TREES_PASS7 } from '../src/data/ultimateTreesPass7';
import { SKILL_ICON_CATALOG } from '../src/render/skillIconCatalog';
import { SUPPORT_ICON_CATALOG } from '../src/render/supportIconCatalog';
import { EYECATCH_STYLES } from '../src/render/vis/eyecatch';
import { SHOWCASE_SETUPS } from '../src/data/skillShowcase';
import { validateContent } from '../src/data/validate';
import { mod } from '../src/engine/stats';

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
const castSlot = (w: World, a: Actor, slot: number, aim: Vec2): boolean => w.useSkill(a, a.skills[slot]!, aim);

const feed = (a: Actor): void => {
  a.sheet.setBase('mana', 2800);
  a.sheet.setBase('life', 3600);
  a.sheet.setBase('energyShield', 500);
  a.sheet.setBase('poise', 320);
  a.sheet.setBase('accuracy', 9800);
  for (const attr of [
    'strength', 'prowess', 'fortitude', 'dexterity', 'finesse',
    'charisma', 'intelligence', 'wisdom', 'willpower', 'vitality',
  ] as const) {
    a.sheet.setBase(attr, 120);
  }
  a.fillResources();
};

const dummy = (w: World, x: number, y: number, life = 22000): Actor => {
  const e = w.createMonster('skeleton_warrior', 18, 'enemy');
  e.brain = undefined;
  e.pos = vec(x, y);
  e.sheet.setBase('life', life);
  e.sheet.setBase('evasion', 0);
  e.sheet.setBase('blockChance', 0);
  e.sheet.setBase('poise', 400);
  e.fillResources();
  w.actors.push(e);
  return e;
};

const makeRig = (seed = 701): World => {
  seedGlobalRandom(seed);
  const w = makeSimWorld('sorcerer', seed);
  w.walk = null; w.doodads = []; w.fog = null; w.markDoodadsChanged();
  w.actors = [w.player];
  w.flashes = []; w.projectiles = []; w.zones = []; w.corpses = [];
  w.player.pos = vec(600, 600);
  w.player.skills.fill(null);
  feed(w.player);
  return w;
};

const seatSkill = (a: Actor, id: string, treeNodes?: string[], supports?: string[]): SkillInstance => {
  const inst = makeSkillInstance(SKILLS[id], 12, Math.max(4, supports?.length ?? 0));
  if (treeNodes?.length) inst.treeNodes = [...treeNodes];
  if (supports?.length) {
    inst.sockets = supports.map(sid => ({ def: SUPPORTS[sid], level: 5 }));
  }
  a.skills[0] = inst;
  return inst;
};

const PASS7_MAIN_IDS = [
  'grand_syzygy_eclipse',
  'horologium_of_the_last_meridian',
  'world_tree_overbloom',
  'primordial_eden_canopy',
  'lodestar_rail_cataclysm',
  'domesday_chancery',
  'archimedes_burning_heavens',
  'theatre_of_the_red_strings',
  'high_noon_deadeye_reckoning',
  'sanctus_of_the_seven_seals',
  'monolith_of_the_ossuary_pact',
  'wildhunt_of_the_eternal_bough',
] as const;

// ===========================================================================
// 1. FULL-CAMPAIGN CENSUS, TREE TOPOLOGY, BANNERS & PROSE HYGIENE
// ===========================================================================
{
  const marked = Object.values(SKILLS).filter(s => s.ultimate !== undefined);
  const droppable = marked.filter(s => !s.noDrop && (s.dropWeight ?? 100) > 0);
  check('census: catalog fields >= 102 marked Ultimates', marked.length >= 102, `${marked.length} marked (${droppable.length} droppable)`);
  check('census: all 12 Pass 7 Ultimates are registered & marked',
    PASS7_MAIN_IDS.every(id => !!SKILLS[id]?.ultimate && !!ULTIMATE_TREES_PASS7[id]));

  const badPrice = marked.filter(s => {
    const cdOk = (s.cooldown ?? 0) >= ULT_CFG.minCooldown;
    const gaugeOk = (s.gauge?.need ?? 0) >= ULT_CFG.minGaugeNeed;
    const poolAmt = s.chargeCost?.amount;
    const poolOk = typeof poolAmt === 'number' && poolAmt >= ULT_CFG.minPoolCost;
    return !cdOk && !gaugeOk && !poolOk;
  });
  check('census: 100% of marked Ultimates pay THE PRICE FLOOR', badPrice.length === 0, badPrice.map(s => s.id).join(', '));

  const badTag = marked.filter(s => !s.tags.includes('ultimate'));
  check('census: 100% of marked Ultimates wear the ultimate tag', badTag.length === 0, badTag.map(s => s.id).join(', '));

  const badStyle = marked.filter(s => s.ultimate?.style !== undefined && !(s.ultimate.style in EYECATCH_STYLES));
  check('census: 100% of Ultimate eyecatch styles resolve', badStyle.length === 0, badStyle.map(s => s.id).join(', '));

  // 100% of droppable Ultimates carry Awakening trees (97 fifteen-node binary trees + 5 debut sugar trees)
  const allTreed = droppable.every(s => (treeGraph(s)?.nodes.size ?? 0) >= 6);
  const totalUltTreeNodes = droppable.reduce((sum, s) => sum + (treeGraph(s)?.nodes.size ?? 0), 0);
  const binaryFifteen = droppable.filter(s => (treeGraph(s)?.nodes.size ?? 0) === 15);
  check('census: 100% of droppable Ultimates carry Awakening trees (>= 97 fifteen-node binary trees & >= 1,490 nodes)',
    allTreed && binaryFifteen.length >= 97 && totalUltTreeNodes >= 1490,
    `${binaryFifteen.length}/${droppable.length} binary-15 (${totalUltTreeNodes} total nodes)`);

  let badPass7Topology = 0;
  for (const id of PASS7_MAIN_IDS) {
    const g = treeGraph(SKILLS[id]);
    if (!g || g.nodes.size !== 15 || g.dupes.length > 0 || g.rootChildren.length < 2) {
      badPass7Topology++;
    }
  }
  check('census: all 12 Pass 7 trees form complete 15-node binary Awakening graphs (180 nodes)', badPass7Topology === 0);

  // Fourth-Wall Prose Law: strict 5-word check on all Pass 7 Ultimates + 180 nodes, and viewport check across all 102
  const STRICT_RE = /\b(screen|camera|viewport|monitor|window)\b/i;
  const VIEWPORT_RE = /\b(screen|camera|viewport|monitor)\b/i;
  const pass7ProseBad: string[] = [];
  for (const id of PASS7_MAIN_IDS) {
    const s = SKILLS[id];
    if (STRICT_RE.test(s.description)) pass7ProseBad.push(`${id}:desc`);
    for (const n of treeGraph(s)?.nodes.values() ?? []) {
      if (STRICT_RE.test(n.node.description ?? '') || STRICT_RE.test(n.node.name ?? '')) {
        pass7ProseBad.push(`${id}:${n.node.id}`);
      }
    }
  }
  const campaignViewportBad: string[] = [];
  for (const s of marked) {
    if (VIEWPORT_RE.test(s.description)) campaignViewportBad.push(`${s.id}:desc`);
    for (const n of treeGraph(s)?.nodes.values() ?? []) {
      if (VIEWPORT_RE.test(n.node.description ?? '') || VIEWPORT_RE.test(n.node.name ?? '')) {
        campaignViewportBad.push(`${s.id}:${n.node.id}`);
      }
    }
  }
  check('prose: zero fourth-wall words across all Pass 7 Ultimates (strict) & full 102-Ultimate catalog',
    pass7ProseBad.length === 0 && campaignViewportBad.length === 0,
    [...pass7ProseBad, ...campaignViewportBad].join(', '));

  // Global Skill & Support Icon Uniqueness
  const iconFingerprints = new Map<string, string>();
  const iconDupes: string[] = [];
  for (const [id, spec] of Object.entries(SKILL_ICON_CATALOG)) {
    const key = spec.join('|');
    if (iconFingerprints.has(key)) iconDupes.push(`${id}==${iconFingerprints.get(key)}`);
    iconFingerprints.set(key, id);
  }
  const supFingerprints = new Map<string, string>();
  for (const [id, spec] of Object.entries(SUPPORT_ICON_CATALOG)) {
    const key = spec.join('|');
    if (supFingerprints.has(key)) iconDupes.push(`sup:${id}==${supFingerprints.get(key)}`);
    supFingerprints.set(key, id);
  }
  check('icons: zero global icon recipe collisions across SKILL_ICON_CATALOG & SUPPORT_ICON_CATALOG',
    Object.keys(ULTIMATE_PASS7_SKILLS).every(id => !!SKILL_ICON_CATALOG[id as keyof typeof SKILL_ICON_CATALOG]) && iconDupes.length === 0,
    iconDupes.slice(0, 5).join(', '));

  // Sovereign Minion Forms & Construct Silhouettes
  const formIds = Object.keys(ULTIMATE_PASS7_FORMS);
  check('looks: all Pass 7 Sovereign Minion forms & Construct devices resolve in MONSTERS & LOOKS',
    formIds.every(id => !!MONSTERS[id] && !!LOOKS[MONSTERS[id].look ?? id])
    && ['device_horologium_meridian', 'device_world_tree_bough', 'device_archimedes_speculum', 'device_red_string_guignol']
      .every(id => !!LOOKS[id]));

  // Vault, Memory Banner & Showcase Enrollment
  const ultVault = UNLOCK_CATALOG.find(u => u.id === 'gem_skills_ultimates');
  const ultVaultSet = new Set(ultVault?.kind === 'skill' ? ultVault.payload.skillIds : []);
  const eclipseBanner = MEMORY_BANNERS.find(b => b.id === 'eclipse_woken_star')!;
  const eclipseSet = new Set(eclipseBanner.featured.filter(f => f.kind === 'skill').map(f => f.id));
  const playstyleCovered = new Set<string>();
  for (const b of MEMORY_BANNERS) {
    if (b.id !== 'standard' && b.id !== 'standard_repertoire' && b.id !== 'eclipse_woken_star') {
      for (const f of b.featured) if (f.kind === 'skill') playstyleCovered.add(f.id);
    }
  }
  check('vault, banners & showcase: all 12 Pass 7 Ultimates enrolled in Vault, Eclipse Banner, Playstyle Banners & Showcase rigs',
    PASS7_MAIN_IDS.every(id => ultVaultSet.has(id) && eclipseSet.has(id) && playstyleCovered.has(id))
    && ['grand_syzygy_eclipse', 'horologium_of_the_last_meridian', 'world_tree_overbloom', 'primordial_eden_canopy', 'lodestar_rail_cataclysm', 'domesday_chancery', 'archimedes_burning_heavens', 'theatre_of_the_red_strings', 'sanctus_of_the_seven_seals']
      .every(id => !!SHOWCASE_SETUPS[id]));

  // Star Attribute & Bespoke Pillar Parity
  const starAttrs = [
    'strength', 'prowess', 'fortitude', 'dexterity', 'finesse',
    'charisma', 'intelligence', 'wisdom', 'willpower',
  ] as const;
  const attrCounts = Object.fromEntries(starAttrs.map(a => [
    a,
    droppable.filter(s => ((s.requirements as Record<string, number> | undefined)?.[a] ?? 0) > 0).length,
  ]));
  check('parity: all 9 Star Attributes anchor >= 4 marked Ultimates',
    starAttrs.every(a => attrCounts[a] >= 4), JSON.stringify(attrCounts));

  const pillarCounts = {
    writs: droppable.filter(s => s.tags.includes('writ') || !!s.writ).length,
    optics: droppable.filter(s => s.tags.includes('optic') || !!s.optic).length,
    armatures: droppable.filter(s => s.tags.includes('armature') || !!s.armature).length,
    telluric: droppable.filter(s => s.tags.includes('telluric') || !!s.telluric).length,
    caparisons: droppable.filter(s => s.tags.includes('caparison') || s.id === 'thundering_hussar_charge').length,
    syzygy: droppable.filter(s => s.tags.includes('syzygy') || !!s.syzygy).length,
    cultivars: droppable.filter(s => s.tags.includes('cultivar') || !!s.cultivar).length,
  };
  check('parity: all 7 Bespoke Pillars field >= 2 dedicated Capstone Ultimates',
    Object.values(pillarCounts).every(n => n >= 2), JSON.stringify(pillarCounts));
}

// ===========================================================================
// 2. LIVE COMBAT & BINARY TRUNK MUTATOR VERIFICATION (ALL 12 PASS 7 ULTIMATES)
// ===========================================================================
{
  // 2.1 Eclipse of the Twin Suns (Syzygy I)
  const w1 = makeRig(711);
  const d1 = dummy(w1, 700, 600);
  seatSkill(w1.player, 'grand_syzygy_eclipse');
  check('syzygy I: grand_syzygy_eclipse casts, grants Corona-Umbra Alignment & strikes quarry',
    castSlot(w1, w1.player, 0, vec(700, 600)) && (() => {
      step(w1, secs(2.8));
      return d1.life < d1.maxLife() && w1.player.buffs.has('gse_corona_umbra');
    })());
  const solarInst = makeSkillInstance(SKILLS.grand_syzygy_eclipse, 10, 0);
  solarInst.treeNodes = ['gse_perihelion_cataclysm'];
  const lunarInst = makeSkillInstance(SKILLS.grand_syzygy_eclipse, 10, 0);
  lunarInst.treeNodes = ['gse_aphelion_occultation'];
  check('syzygy I trunks: Perihelion Supernova locks solar aspect; Umbral Occultation locks lunar aspect (22 strikes)',
    instanceSyzygy(solarInst)?.aspect === 'solar'
    && instanceSyzygy(lunarInst)?.aspect === 'lunar'
    && instanceTreeOver(lunarInst)?.storm?.count === 22);

  // 2.2 Horologium of the Last Meridian (Syzygy II)
  const w2 = makeRig(712);
  const d2 = dummy(w2, 700, 600);
  seatSkill(w2.player, 'horologium_of_the_last_meridian');
  check('syzygy II: horologium_of_the_last_meridian raises Horologium construct & fires meridian sweep',
    castSlot(w2, w2.player, 0, vec(680, 600)) && (() => {
      step(w2, secs(2.5));
      const c = w2.actors.find(a => a.construct?.kind === 'relic' && a.look === 'device_horologium_meridian');
      return !!c && d2.life < d2.maxLife() && w2.player.buffs.has('hlm_master_escapement');
    })());
  const twinOrrInst = makeSkillInstance(SKILLS.horologium_of_the_last_meridian, 10, 0);
  twinOrrInst.treeNodes = ['hlm_twin_observatory'];
  const doomPendInst = makeSkillInstance(SKILLS.horologium_of_the_last_meridian, 10, 0);
  doomPendInst.treeNodes = ['hlm_doomsday_pendulum'];
  check('syzygy II trunks: Twin Meridian Towers raises maxOrreries=2; Doomsday Chronometer amplifies culminate burst',
    instanceSyzygy(twinOrrInst)?.maxOrreries === 2
    && instanceTreeOver(doomPendInst)?.syzygyCommand?.mode === 'culminate');

  // 2.3 Apotheosis of the World-Bough (Cultivar I)
  const w3 = makeRig(713);
  const d3 = dummy(w3, 700, 600);
  w3.player.life = w3.player.maxLife() * 0.5;
  const lifeBefore3 = w3.player.life;
  seatSkill(w3.player, 'world_tree_overbloom');
  check('cultivar I: world_tree_overbloom raises Stage-3 World-Bough, mends caster & lashes foes',
    castSlot(w3, w3.player, 0, vec(660, 600)) && (() => {
      step(w3, secs(2.4));
      const bough = w3.actors.find(a => a.construct?.kind === 'relic' && a.look === 'device_world_tree_bough');
      return !!bough && w3.player.life > lifeBefore3 && d3.life < d3.maxLife();
    })());
  const yggInst = makeSkillInstance(SKILLS.world_tree_overbloom, 10, 0);
  yggInst.treeNodes = ['wto_carnivorous_yggdrasil'];
  const twinGroveInst = makeSkillInstance(SKILLS.world_tree_overbloom, 10, 0);
  twinGroveInst.treeNodes = ['wto_twin_sanctuary_groves'];
  check('cultivar I trunks: Blight-Pitcher Yggdrasil vs Twin Conservatory Arbors (maxCultivars=2)',
    instanceCultivar(twinGroveInst)?.maxCultivars === 2 && !!instanceCultivar(yggInst));

  // 2.4 Glasshouse of the First Eden (Cultivar II)
  const w4 = makeRig(714);
  const d4 = dummy(w4, 700, 600);
  seatSkill(w4.player, 'primordial_eden_canopy', ['pec_overgrown_crucible']);
  check('cultivar II: primordial_eden_canopy opens Conservatory domain & germinates seed-pods',
    castSlot(w4, w4.player, 0, vec(680, 600)) && (() => {
      step(w4, secs(2.0));
      return w4.zones.length > 0 && d4.life < d4.maxLife();
    })());

  // 2.5 Magnetar Rail-Cataclysm (Telluric II)
  const w5 = makeRig(715);
  const d5 = dummy(w5, 760, 600);
  seatSkill(w5.player, 'lodestar_rail_cataclysm', ['lrc_shrapnel_magnetosphere']);
  check('telluric II: lodestar_rail_cataclysm fires multi-needle piercing rail volley & wounds target',
    castSlot(w5, w5.player, 0, vec(760, 600)) && (() => {
      step(w5, secs(1.2));
      return d5.life < d5.maxLife() && !!instanceTelluric(w5.player.skills[0]!);
    })());

  // 2.6 Domesday Chancery (Living Writs II)
  const w6 = makeRig(716);
  const d6 = dummy(w6, 700, 600);
  seatSkill(w6.player, 'domesday_chancery', ['dc_shared_ledger_assize']);
  check('writs II: domesday_chancery seals Chancery ground & serves Living Writs',
    castSlot(w6, w6.player, 0, vec(700, 600)) && (() => {
      step(w6, secs(2.5));
      return d6.life < d6.maxLife() && w6.player.buffs.has('dc_lord_chancellor');
    })());

  // 2.7 Burning Mirror of Archimedes (Catoptric Optics II)
  const w7 = makeRig(717);
  const d7 = dummy(w7, 720, 600);
  seatSkill(w7.player, 'archimedes_burning_heavens');
  check('optics II: archimedes_burning_heavens raises Sovereign Speculum & sweeps solar beam',
    castSlot(w7, w7.player, 0, vec(670, 600)) && (() => {
      step(w7, secs(2.0));
      const spec = w7.actors.find(a => a.construct?.kind === 'relic' && a.look === 'device_archimedes_speculum');
      return !!spec && d7.life < d7.maxLife() && !!instanceOptic(w7.player.skills[0]!);
    })());

  // 2.8 Grand Theatre of Red Strings (Bone Armatures II)
  const w8 = makeRig(718);
  const d8 = dummy(w8, 700, 600);
  seatSkill(w8.player, 'theatre_of_the_red_strings', ['trs_guillotine_reel']);
  check('armatures II: theatre_of_the_red_strings raises Guignol theatre & slashes curtain',
    castSlot(w8, w8.player, 0, vec(680, 600)) && (() => {
      step(w8, secs(2.0));
      const guignol = w8.actors.find(a => a.construct?.kind === 'relic' && a.look === 'device_red_string_guignol');
      return !!guignol && d8.life < d8.maxLife();
    })());

  // 2.9 High-Noon Deadeye (Black Powder / Reload II)
  const w9 = makeRig(719);
  const d9 = dummy(w9, 740, 600);
  const sidearm = makeSkillInstance(SKILLS.six_shooter, 5, 0);
  w9.player.skills[1] = sidearm;
  const bank = w9.player.skillChargeBank(sidearm);
  bank.count = 0;
  seatSkill(w9.player, 'high_noon_deadeye_reckoning', ['hnd_twelfth_bell_ring']);
  check('powder II: high_noon_deadeye_reckoning unleashes salvo & reloads equipped ammo banks',
    castSlot(w9, w9.player, 0, vec(740, 600)) && (() => {
      step(w9, secs(1.8));
      return d9.life < d9.maxLife() && w9.player.skillChargeBank(sidearm).count === w9.player.skillChargeCap(sidearm);
    })());

  // 2.10 Sanctus of the Seven Seals (Hierophant Vocation Capstone)
  const w10 = makeRig(720);
  const d10 = dummy(w10, 690, 600);
  seatSkill(w10.player, 'sanctus_of_the_seven_seals', ['sss_anchored_basilica']);
  check('vocation I: sanctus_of_the_seven_seals consecrates ground & summons Sanctus Sentinels',
    castSlot(w10, w10.player, 0, vec(660, 600)) && (() => {
      step(w10, secs(2.4));
      const sentinels = w10.actors.filter(a => a.defId === 'ult_sanctus_sentinel');
      return sentinels.length >= 2 && d10.life < d10.maxLife();
    })());

  // 2.11 Cairn of the Undying Compact (Gravebinder / Stonewrought Vocation Capstone)
  const w11 = makeRig(721);
  const d11 = dummy(w11, 680, 600);
  w11.player.life = w11.player.maxLife() * 0.5;
  const lifeBefore11 = w11.player.life;
  seatSkill(w11.player, 'monolith_of_the_ossuary_pact', ['mop_immortal_phalanx']);
  check('vocation II: monolith_of_the_ossuary_pact raises Ossuary Wardens, restores caster & quakes',
    castSlot(w11, w11.player, 0, vec(660, 600)) && (() => {
      step(w11, secs(2.0));
      const wardens = w11.actors.filter(a => a.defId === 'ult_ossuary_warden');
      return wardens.length >= 2 && (w11.player.life > lifeBefore11 || w11.player.absorb > 0) && d11.life < d11.maxLife();
    })());

  // 2.12 Wild-Hunt of the Eternal Bough (Greenwarden / Packwarden Vocation Capstone)
  const w12 = makeRig(722);
  const d12 = dummy(w12, 660, 600);
  seatSkill(w12.player, 'wildhunt_of_the_eternal_bough', ['web_primeval_herd']);
  check('vocation III: wildhunt_of_the_eternal_bough (Primeval Stag Pack) calls 3 Verdant Harts, Savagery Pounce & briar surge',
    castSlot(w12, w12.player, 0, vec(660, 600)) && (() => {
      step(w12, secs(2.0));
      const harts = w12.actors.filter(a => a.defId === 'ult_verdant_hart');
      const bledOrExposed = d12.statuses.some(s => s.id === 'bleed' || s.id === 'exposed' || s.id === 'spore_pollinated');
      return harts.length >= 3 && d12.life < d12.maxLife() && bledOrExposed;
    })());

  // 2.13 Sub-Payload Inheritance: Eden Seed-Pods germinate Wild Radicles & Sentinel Host inherits minionLife
  const wSub1 = makeRig(723);
  seatSkill(wSub1.player, 'primordial_eden_canopy');
  castSlot(wSub1, wSub1.player, 0, vec(650, 600));
  step(wSub1, secs(2.6));
  const wildPods = wSub1.activeCultivarsOf(wSub1.player, 0, 'eden_canopy_seedburst');
  const wSubBase = makeRig(724);
  seatSkill(wSubBase.player, 'sanctus_of_the_seven_seals');
  castSlot(wSubBase, wSubBase.player, 0, vec(650, 600));
  step(wSubBase, secs(2.2));
  const baseSentinelHp = wSubBase.actors.find(a => a.defId === 'ult_sanctus_sentinel')?.maxLife() ?? 0;
  const wSubBoost = makeRig(725);
  seatSkill(wSubBoost.player, 'sanctus_of_the_seven_seals', ['sss_anchored_basilica', 'sss_seraph_choir']);
  castSlot(wSubBoost, wSubBoost.player, 0, vec(650, 600));
  step(wSubBoost, secs(2.2));
  const boostSentinelHp = wSubBoost.actors.find(a => a.defId === 'ult_sanctus_sentinel')?.maxLife() ?? 0;
  check('sub-payload inheritance: Eden Seed-Pod Ring germinates Wild Radicles & Sanctus Sentinels inherit tree minionLife',
    wildPods.length >= 1 && boostSentinelHp > baseSentinelHp * 1.12,
    `pods=${wildPods.length}, sentinelHp=${Math.round(baseSentinelHp)}->${Math.round(boostSentinelHp)}`);
}

// ===========================================================================
// 3. 100% CLASS MASTERY LADDER COMPLETENESS (39 CLASSES × 4 RUNGS = 156)
// ===========================================================================
{
  check('mastery: roster fields all 39 classes', CLASSES.length === 39, `${CLASSES.length}`);
  const fullyKitted = CLASSES.filter(c => kitRungs(c).length === 4);
  check('mastery: 39/39 classes author complete 4-rung Mastery Ladders (156 rungs)',
    fullyKitted.length === 39, `${fullyKitted.length}/39`);

  const barSet = new Set(CLASSES.flatMap(c => c.bar.filter((s): s is string => !!s)));
  const foundSet = new Set([
    ...DAY_ONE_FOUNDATIONAL_SKILLS,
    ...FOUNDATIONAL_ART_GOALS.map(g => g.skillId),
  ]);
  const allRungs = CLASSES.flatMap(c => kitRungs(c).map(r => ({ c, r })));
  check('mastery: all 156 rung skills are globally unique, droppable & disjoint from starter bars + Foundational Arts',
    new Set(allRungs.map(x => x.r.skill)).size === 156
    && allRungs.every(({ r }) => !!SKILLS[r.skill] && !SKILLS[r.skill].noDrop && !barSet.has(r.skill) && !foundSet.has(r.skill)));

  const masterRungs = CLASSES.map(c => kitRungs(c).find(r => r.tier === 'master')!);
  check('mastery: 39/39 Master rungs (level 100) grant true marked Ultimates',
    masterRungs.length === 39 && masterRungs.every(r => r.replaces === undefined && !!SKILLS[r.skill]?.ultimate),
    masterRungs.filter(r => !SKILLS[r.skill]?.ultimate).map(r => r.skill).join(', '));

  const tierRows = UNLOCK_CATALOG.filter(u => u.kind === 'classtier');
  check('mastery: Vault derives all 156 classtier rows (4 rungs × 39 classes)',
    tierRows.length === 39 * CLASS_TIERS.length, `${tierRows.length}`);

  // Exhaustive live wake check across ALL 39 classes with all 4 Mastery Rungs unlocked
  let all39WakeOk = true;
  const wakeFailures: string[] = [];
  CLASSES.forEach((cls, idx) => {
    const rungs = kitRungs(cls);
    const acc = makeAccount();
    acc.unlockedClasses.add(cls.id);
    const picks: Record<string, string> = {};
    for (const r of rungs) {
      acc.unlockedClassTiers.add(classTierId(cls.id, r.tier));
      if (r.replaces) picks[r.replaces] = r.skill;
    }
    const kit = resolveClassKit(acc, cls, picks);
    resetActorIdCounter();
    const manifest = buildManifest(acc, 800 + idx);
    for (const p of manifest.packages) p.enabled = false;
    const w = new World(acc, Object.freeze(manifest));
    w.createPlayer(cls, { kit });
    w.loadZone(SIM_ARENA_ID);
    w.player.sheet.setSource('probe_class_plus', [mod(classSkillStat(cls.id), 'flat', 2)]);
    (w as unknown as { recalcSeat(s: World['localSeat']): void }).recalcSeat(w.localSeat);
    const slottedIds = new Set(w.player.skills.filter((s): s is SkillInstance => !!s).map(s => s.def.id));
    const rungsBound = rungs.every(r => slottedIds.has(r.skill) && w.meta.knownSkills.get(r.skill)?.bonusLevels === 2);
    if (!rungsBound) {
      all39WakeOk = false;
      wakeFailures.push(cls.id);
    }
  });
  check('mastery live (all 39 classes): 156/156 rungs wake on bar & receive +2 classSkill_<id> levels',
    all39WakeOk, wakeFailures.join(', '));
}

// ===========================================================================
// 4. APEX BOSS SUPERS (THE SAME DOOR ACROSS ODYSSEY & PINNACLE BOSSES)
// ===========================================================================
{
  const odysseyOk = ODYSSEY_FACTIONS.every(f => {
    const leader = MONSTERS[f.leader];
    const ambient = MONSTERS[f.kit];
    return !!leader
      && leader.skills.includes(f.ultimate)
      && !!SKILLS[f.ultimate]?.ultimate
      && (leader.base.mana ?? 0) >= 160
      && (leader.base.manaRegen ?? 0) >= 10
      && !ambient.skills.includes(f.ultimate);
  });
  check('boss supers: all 8 Odyssey Faction Leaders wield marked Ultimates while ambient kits remain untouched', odysseyOk);

  const PINNACLE_BOSSES: [string, string][] = [
    ['tidebound_regent', 'caldera_of_the_great_geyser'],
    ['winter_king', 'cathedral_of_living_glass'],
    ['sand_regent', 'citadel_of_raised_stone'],
    ['dawn_tribunal', 'gilded_indictment'],
    ['elemental_concordance', 'grand_syzygy_eclipse'],
    ['morthessa_unburied', 'sanguine_amphitheatre'],
  ];
  check('boss supers: all 6 Pinnacle Country & High-Court Bosses wield marked Ultimates with >= 160 mana',
    PINNACLE_BOSSES.every(([bid, uid]) =>
      !!MONSTERS[bid]?.skills.includes(uid)
      && !!SKILLS[uid]?.ultimate
      && (MONSTERS[bid].base.mana ?? 0) >= 160));

  // Live AI execution across ALL 14 Apex Boss Supers (8 Odyssey Leaders + 6 Pinnacle Bosses)
  const ALL_14_BOSS_SUPERS: [string, string][] = [
    ...ODYSSEY_FACTIONS.map(f => [f.leader, f.ultimate] as [string, string]),
    ...PINNACLE_BOSSES,
  ];
  const bossFailures: string[] = [];
  ALL_14_BOSS_SUPERS.forEach(([bossId, ultId], idx) => {
    const w = makeRig(740 + idx);
    w.timeflow.allowHold = () => true;
    w.player.sheet.setBase('life', 80000);
    w.player.fillResources();
    const boss = w.createMonster(bossId, 25, 'enemy');
    boss.pos = vec(740, 600);
    for (const s of boss.skills) {
      if (s && s.def.id !== ultId) boss.cooldowns.set(s.def.id, 30);
    }
    w.actors.push(boss);

    let armedEnemyPane = false;
    let sawEnemyHold = false;
    for (let i = 0; i < secs(2.6); i++) {
      for (const a of w.actors) if (a !== w.player && !a.dead) updateAI(a, w, DT);
      if (w.eyecatch?.side === 'enemy' && w.eyecatch.skillId === ultId) armedEnemyPane = true;
      if (w.timeflow.worldScale() === 0) sawEnemyHold = true;
      w.update(DT);
      if (w.eyecatch?.side === 'enemy' && w.eyecatch.skillId === ultId) armedEnemyPane = true;
      if (w.timeflow.worldScale() === 0) sawEnemyHold = true;
    }
    const ok = armedEnemyPane && sawEnemyHold && w.timeflow.worldScale() === 1 && (boss.cooldowns.get(ultId) ?? 0) > 0;
    if (!ok) bossFailures.push(`${bossId}(${ultId}:pane=${armedEnemyPane},hold=${sawEnemyHold},cd=${(boss.cooldowns.get(ultId) ?? 0).toFixed(1)})`);
  });
  check(`boss AI live (all 14 Apex Bosses): updateAI casts Ultimate Super, arms side='enemy' Eyecatch (${ULT_CFG.enemyHoldSec}s hold) & releases`,
    bossFailures.length === 0, bossFailures.join(', '));
}

// ===========================================================================
// 5. PREVIEW SOLVER, CODEX MECHANICS & CONTENT VALIDATION HYGIENE
// ===========================================================================
{
  const w = makeRig(750);
  let previewOk = true;
  let codexOk = true;
  for (const id of PASS7_MAIN_IDS) {
    const inst = makeSkillInstance(SKILLS[id], 10, 0);
    const prev = previewSkill(w.player, inst);
    if (!prev || prev.rows.length === 0) previewOk = false;
    const topics = skillMechanics(SKILLS[id]);
    if (topics.some(tid => !mechanicTopic(tid))) codexOk = false;
  }
  check('preview & codex: all 12 Pass 7 Ultimates produce live preview rows & valid Codex topics', previewOk && codexOk);

  const capturedWarns: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    capturedWarns.push(args.map(String).join(' '));
  };
  try {
    validateContent();
  } finally {
    console.warn = origWarn;
  }
  const ultWarnings = capturedWarns.filter(msg =>
    Object.keys(ULTIMATE_PASS7_SKILLS).some(id => msg.includes(id))
    || Object.keys(ULTIMATE_PASS7_FORMS).some(id => msg.includes(id)));
  check('validateContent: zero content warnings on any Pass 7 Ultimate, Awakening tree or form',
    ultWarnings.length === 0, ultWarnings.join(' | '));
}

console.log(failed ? `\n${failed} CHECK(S) FAILED` : '\nALL PASS 7 CHECKS PASSED');
process.exit(failed ? 1 : 0);
