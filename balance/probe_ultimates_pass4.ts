// ---------------------------------------------------------------------------
// ONE-OFF PROBE — ULTIMATE ARTS PASS 4: ELEMENTAL, ARCANE, CHRONO & DEVOTED HOUSES
//
// Verifies end-to-end on the real engine:
//   1. Census, Vault, Banner & Tree Topology:
//      - Zero boot validation warnings across all 31 Pass 4 skills/payloads and
//        all 12 Pass 4 fifteen-node binary mutator trees (180 nodes).
//      - Catalog fields >= 61 marked Ultimate Arts, all wearing Awakening trees
//        and enrolled in `gem_skills_ultimates` and `eclipse_woken_star`.
//   2. Live Gameplay Execution & Mutator Trunks across all 12 Pass 4 Ultimates:
//      - Trinity Maelstrom (Remnant shedding + 3-stage tri-elemental rotation vs Super-Cell vs Fount of Remnants)
//      - Cataclysm Prism Ray (Channeled beam + Mana-Ward conduit vs Singularity Lance vs Mobile Persist Conduit)
//      - Coronal Prominence (Charge-up solar lance + Pillar Cascade vs 0.65s Flashpoint vs Supergiant Caldera Sea)
//      - Glacial Sarcophagus (8-obelisk breakable freeze ring + Shatter vs Lance Demolition vs Eternal Whiteout Dome)
//      - Lexicon of the First Word (6-Rune Scriptorium + Starfall vs Auto-Invoke Cataclysm vs Wandering Scriptorium)
//      - Cathedral of Still Hours (Team-exempt Time-Stop + Torpor Dome + Cooldown Rewind vs Grand Rewind vs Deflect Dome)
//      - Apotheosis of Dawn (Hallowed Basilica + Mass Mend/Cleanse + Solar Judgment vs Seraphim Wrath vs Walking Reliquary)
//      - Hundred-Palm Nirvana (Brim-gathered open-palm flurry + Mana-Poise conduit vs Auto-Release Lotus vs 360° Mandala)
//      - Carillon of Shattered Spheres (Tri-attuning bell-shrine + struck peals vs Grand Shatterchord vs Processional Dome)
//      - Panacea and Pestilence (Poison/Decay shatter + Contagion + Ally Restore Stream vs Plague Alembic vs Elixir Vitae)
//      - Abyssal Anathema (Fuse-delayed multi-curse Hex-Court + Curse Rupture vs 0.85s Guillotine vs Walking Miasma)
//      - Astral Conjunction (30/60 Overflow Star Gauge alignment + Remnants vs Syzygy Black-Star vs 24-Meteor Canopy)
//   3. Respec Cleanup, Live Skill Preview Reactivity, Codex Resolution & Monster SAME DOOR Parity.
// Run: npx tsx balance/probe_ultimates_pass4.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { dist, vec } from '../src/core/math';
import type { World } from '../src/engine/world';
import type { Actor } from '../src/engine/actor';
import { ULT_QA } from '../src/engine/ultimates';
import {
  instanceChannel, instanceChargeUp, instanceChrono, instanceConduits,
  instanceContagion, instanceDelivery, instanceEffects, instanceFollowUps,
  instanceFuse, instanceShatterStatus, makeSkillInstance, type SkillInstance,
} from '../src/engine/skills';
import { treeGraph } from '../src/engine/skilltree';
import { previewSkill } from '../src/engine/skillPreview';
import { mechanicTopic, skillMechanics } from '../src/meta/mechanics';
import { UNLOCK_CATALOG } from '../src/meta/unlocks';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { SKILLS } from '../src/data/skills';
import { ULTIMATE_PASS4_SKILLS } from '../src/data/ultimatesPass4';
import { ULTIMATE_TREES_PASS4 } from '../src/data/ultimateTreesPass4';
import { SKILL_ICON_CATALOG } from '../src/render/skillIconCatalog';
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
const hasStatus = (a: Actor, id: string): boolean => a.statuses.some(s => s.id === id);
const feed = (a: Actor): void => {
  a.sheet.setBase('mana', 2000);
  a.sheet.setBase('life', 2800);
  a.sheet.setBase('energyShield', 400);
  a.sheet.setBase('poise', 260);
  a.sheet.setBase('accuracy', 9500);
  a.sheet.setBase('strength', 120);
  a.sheet.setBase('dexterity', 120);
  a.sheet.setBase('finesse', 120);
  a.sheet.setBase('prowess', 120);
  a.sheet.setBase('fortitude', 120);
  a.sheet.setBase('intelligence', 120);
  a.sheet.setBase('willpower', 120);
  a.sheet.setBase('wisdom', 120);
  a.sheet.setBase('charisma', 120);
  a.fillResources();
};
const slotIn = (a: Actor, inst: SkillInstance): SkillInstance => {
  const i = a.skills.findIndex(s => !s);
  a.skills[i < 0 ? a.skills.length : i] = inst;
  return inst;
};
const spawn = (w: World, id: string, lv: number, x: number, y: number, life = 24000): Actor => {
  const m = w.createMonster(id, lv, 'enemy');
  m.pos = vec(x, y);
  m.sheet.setBase('life', life);
  m.sheet.setBase('poise', 140);
  m.sheet.setBase('evasion', 0);
  m.fillResources();
  m.brain = undefined;
  w.actors.push(m);
  return m;
};
const spawnAlly = (w: World, owner: Actor, x: number, y: number, life = 1200): Actor => {
  const m = w.createMonster('skeleton_warrior', 10, owner.team);
  m.owner = owner;
  m.pos = vec(x, y);
  m.sheet.setBase('life', life);
  m.fillResources();
  m.brain = undefined;
  w.actors.push(m);
  return m;
};

const makeRig = (seed: number, cls = 'magician'): World => {
  seedGlobalRandom(seed);
  const w = makeSimWorld(cls, seed);
  w.walk = null; w.doodads = []; w.markDoodadsChanged(); w.actors = [w.player];
  w.flashes = []; w.projectiles = []; w.zones = [];
  w.player.pos = vec(700, 600);
  w.player.skills.fill(null);
  feed(w.player);
  return w;
};

// ---------------------------------------------------------------------------
// 1. BOOT VALIDATION, CENSUS, VAULT, BANNERS & 15-NODE TREE TOPOLOGY
// ---------------------------------------------------------------------------
{
  const warnings: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')); };
  try { validateContent(); } finally { console.warn = origWarn; }
  const pass4Ids = Object.keys(ULTIMATE_PASS4_SKILLS);
  const hitWarnings = warnings.filter(msg => pass4Ids.some(id => msg.includes(id)));
  check('validate: zero content validation warnings across all Pass 4 skills & trees',
    hitWarnings.length === 0, hitWarnings.slice(0, 3).join(' | '));

  const marked = Object.values(SKILLS).filter(d => d.ultimate);
  const pass4Marked = Object.values(ULTIMATE_PASS4_SKILLS).filter(d => d.ultimate);
  check('census: Pass 4 adds 12 marked Ultimates bringing total catalog to >= 61',
    pass4Marked.length === 12 && marked.length >= 61,
    `pass4=${pass4Marked.length}, total=${marked.length}`);

  const vaultRow = UNLOCK_CATALOG.find(u => u.id === 'gem_skills_ultimates');
  const vaultIds = new Set(vaultRow?.kind === 'skill' ? vaultRow.payload.skillIds : []);
  const banner = MEMORY_BANNERS.find(b => b.id === 'eclipse_woken_star');
  const bannerIds = new Set((banner?.featured ?? []).map(f => f.id));
  check('vault & banner: all 12 Pass 4 Ultimates enrolled in gem_skills_ultimates and eclipse_woken_star',
    pass4Marked.every(d => vaultIds.has(d.id) && bannerIds.has(d.id)));

  let topoOk = true;
  let topoDetail = '';
  for (const [id, spec] of Object.entries(ULTIMATE_TREES_PASS4)) {
    const def = SKILLS[id];
    const g = def ? treeGraph(def) : undefined;
    if (!def || def.tree !== spec || !g || g.nodes.size !== 15 || g.limbs.length !== 2
      || ![...g.nodes.values()].some(n => n.node.empowermentPassive && n.ranks === 4)) {
      topoOk = false;
      topoDetail = `${id}: nodes=${g?.nodes.size}, limbs=${g?.limbs.length}`;
      break;
    }
  }
  check('trees: all 12 Pass 4 trees have 15-node 2-exclusive + 4-rank passive binary topology', topoOk, topoDetail);

  const iconSeen = new Map<string, string>();
  let iconCollision = '';
  for (const [sid, recipe] of Object.entries(SKILL_ICON_CATALOG)) {
    const key = JSON.stringify(recipe);
    if (iconSeen.has(key)) { iconCollision = `${sid} collides with ${iconSeen.get(key)}: ${key}`; break; }
    iconSeen.set(key, sid);
  }
  const missingIcon = Object.keys(ULTIMATE_PASS4_SKILLS).find(id => !(id in SKILL_ICON_CATALOG));
  check('icons: all 31 Pass 4 skills have unique SKILL_ICON_CATALOG recipes with zero catalog collisions',
    !missingIcon && !iconCollision, missingIcon ?? iconCollision);
}

// ---------------------------------------------------------------------------
// 2. TRINITY MAELSTROM — Magician
// ---------------------------------------------------------------------------
{
  const w = makeRig(401, 'magician');
  const p = w.player; feed(p);
  const e1 = spawn(w, 'zombie', 12, p.pos.x + 120, p.pos.y);
  const e2 = spawn(w, 'zombie', 12, p.pos.x + 185, p.pos.y + 45);
  const life0 = e1.life + e2.life;
  const inst = slotIn(p, makeSkillInstance(SKILLS.trinity_maelstrom, 20, 3));
  check('trinity_maelstrom: base cast sheds 3 Remnants, grants Confluence, and runs 3-stage tri-elemental rotation',
    w.useSkill(p, inst, vec(e1.pos.x, e1.pos.y)) === true);
  step(w, secs(0.55));
  const remBase = w.remnants.length;
  step(w, secs(1.1));
  check('trinity_maelstrom: Remnants shed and follow-up frost/arc/meteor strike enemies',
    remBase === 3 && p.buffs.has('tm_archmage_confluence') && e1.life + e2.life < life0 - 200,
    `remnants=${remBase}, dmg=${(life0 - (e1.life + e2.life)).toFixed(0)}`);

  const cellInst = makeSkillInstance(SKILLS.trinity_maelstrom, 20, 3);
  cellInst.treeNodes = ['tm_prismatic_supercell'];
  const fountInst = makeSkillInstance(SKILLS.trinity_maelstrom, 20, 3);
  fountInst.treeNodes = ['tm_fount_of_remnants'];
  const shedFx = instanceEffects(fountInst).find(f => f.type === 'shedRemnants');
  check('trinity_maelstrom: Super-Cell adds elemental shatter + 5 follow-ups; Fount doubles Remnants to 6',
    instanceShatterStatus(cellInst)?.mult === 1.85
    && instanceFollowUps(cellInst).length === 5
    && shedFx?.type === 'shedRemnants' && shedFx.count === 6);
}

// ---------------------------------------------------------------------------
// 3. CATACLYSM PRISM RAY — Sorcerer
// ---------------------------------------------------------------------------
{
  const w = makeRig(402, 'sorcerer');
  const p = w.player; feed(p);
  const foe = spawn(w, 'zombie', 12, p.pos.x + 260, p.pos.y);
  const life0 = foe.life;
  const inst = slotIn(p, makeSkillInstance(SKILLS.cataclysm_prism_ray, 20, 3));
  const aim = vec(foe.pos.x, foe.pos.y);
  check('cataclysm_prism_ray: begins channeled prism beam', w.useSkill(p, inst, aim) === true && p.casting?.mode === 'channel');
  step(w, secs(1.2));
  const wardMid = p.ward;
  if (p.casting) p.casting.held = false;
  step(w, secs(0.25));
  check('cataclysm_prism_ray: sweeps beam damage, pumps Mana-to-Ward conduit, and fires release burst',
    wardMid > 15 && foe.life < life0 - 180,
    `ward=${wardMid.toFixed(1)}, dmg=${(life0 - foe.life).toFixed(0)}`);

  const lanceInst = makeSkillInstance(SKILLS.cataclysm_prism_ray, 20, 3);
  lanceInst.treeNodes = ['cpr_singularity_lance'];
  const ld = instanceDelivery(lanceInst);
  const conduitInst = slotIn(p, makeSkillInstance(SKILLS.cataclysm_prism_ray, 20, 3));
  conduitInst.treeNodes = ['cpr_tempest_conduit'];
  p.cooldowns.clear(); feed(p); foe.fillResources();
  w.useSkill(p, conduitInst, aim);
  step(w, secs(0.8));
  if (p.casting) p.casting.held = false;
  step(w, 2);
  const hasPersist = w.pendingPersists.some(pp => pp.inst === conduitInst);
  const lifeAtRelease = foe.life;
  // Turn caster 180° West while foe stands East: persisting ray-echo keeps its released Eastward bearing!
  p.facing = Math.PI;
  step(w, secs(0.45));
  const persistHitEastFoe = foe.life < lifeAtRelease;
  check('cataclysm_prism_ray: Singularity narrows to 560/6°; Tempest Conduit adds ES pump + directional persisting ray echo',
    ld.type === 'cone' && ld.range === 560 && ld.arcDeg === 6
    && instanceConduits(conduitInst).length === 2
    && hasPersist && persistHitEastFoe,
    `persistDmg=${(lifeAtRelease - foe.life).toFixed(0)}`);
}

// ---------------------------------------------------------------------------
// 4. CORONAL PROMINENCE — Pyromancer
// ---------------------------------------------------------------------------
{
  const w = makeRig(403, 'pyromancer');
  const p = w.player; feed(p);
  const foeTap = spawn(w, 'zombie', 12, p.pos.x + 240, p.pos.y, 40000);
  const inst = slotIn(p, makeSkillInstance(SKILLS.coronal_prominence, 20, 3));
  const aim = vec(foeTap.pos.x, foeTap.pos.y);

  // Quick tap release
  const preTap = foeTap.life;
  w.useSkill(p, inst, aim);
  step(w, 2);
  if (p.casting) p.casting.held = false;
  step(w, secs(0.2));
  const tapDmg = preTap - foeTap.life;
  const tapFollowMult = w.pendingFollowUps.find(fu => fu.inst.def.id === 'coronal_pillar_cascade')?.dmgMult ?? 0;

  // Full 1.55s charge hold
  w.pendingFollowUps.length = 0;
  p.cooldowns.clear(); p.useLock = 0; feed(p);
  foeTap.fillResources(); foeTap.statuses = [];
  const preFull = foeTap.life;
  w.useSkill(p, inst, aim);
  step(w, secs(1.55));
  if (p.casting) p.casting.held = false;
  step(w, secs(0.2));
  const fullDmg = preFull - foeTap.life;
  const fullFollowMult = w.pendingFollowUps.find(fu => fu.inst.def.id === 'coronal_pillar_cascade')?.dmgMult ?? 0;
  step(w, secs(1.1));
  const afterPillarsDmg = preFull - foeTap.life;
  check('coronal_prominence: full solar charge deals >3× tap damage and scales Coronal Pillar Cascade follow-up',
    tapDmg > 50 && fullDmg > tapDmg * 3 && afterPillarsDmg > fullDmg && fullFollowMult > tapFollowMult * 3,
    `tap=${tapDmg.toFixed(0)} (fu=${tapFollowMult.toFixed(2)}×), full=${fullDmg.toFixed(0)} (fu=${fullFollowMult.toFixed(2)}×), withPillars=${afterPillarsDmg.toFixed(0)}`);

  const flashInst = makeSkillInstance(SKILLS.coronal_prominence, 20, 3);
  flashInst.treeNodes = ['cp_white_dwarf_flashpoint'];
  const seaInst = slotIn(p, makeSkillInstance(SKILLS.coronal_prominence, 20, 3));
  seaInst.treeNodes = ['cp_supergiant_caldera'];
  p.cooldowns.clear(); p.useLock = 0; feed(p); w.zones = [];
  w.useSkill(p, seaInst, aim);
  step(w, secs(0.2));
  if (p.casting) p.casting.held = false;
  step(w, secs(0.45));
  check('coronal_prominence: Flashpoint compresses chargeUp to 0.65s; Supergiant spawns lingering Caldera Sea',
    instanceChargeUp(flashInst)?.maxTime === 0.65
    && w.zones.some(z => z.inst?.def.id === 'coronal_caldera_sea' && z.linger > 0));
}

// ---------------------------------------------------------------------------
// 5. GLACIAL SARCOPHAGUS — Cryomancer
// ---------------------------------------------------------------------------
{
  const w = makeRig(404, 'cryomancer');
  const p = w.player; feed(p);
  const aim = vec(p.pos.x + 170, p.pos.y);
  const foe = spawn(w, 'zombie', 12, aim.x, aim.y);
  const life0 = foe.life;
  const inst = slotIn(p, makeSkillInstance(SKILLS.glacial_sarcophagus, 20, 3));
  check('glacial_sarcophagus: raises 8 breakable permafrost obelisks + Permafrost Crown + absorb',
    w.useSkill(p, inst, aim) === true);
  step(w, secs(1.25));
  const obelisks = w.actors.filter(a => !a.dead && a.owner === p && a.sourceSkillId === 'glacial_sarcophagus');
  step(w, secs(1.25));
  check('glacial_sarcophagus: 8 breakable obelisks stand, chill/freeze foes, and Absolute Shatter lands',
    obelisks.length === 8 && !!obelisks[0].construct?.breakable
    && p.buffs.has('gs_permafrost_crown') && p.absorb > 0 && foe.life < life0 - 120,
    `obelisks=${obelisks.length}, dmg=${(life0 - foe.life).toFixed(0)}`);

  // Avalanche Mausoleum fires Lance Volley that demolishes obelisks
  p.pos = vec(aim.x, aim.y);
  const avInst = slotIn(p, makeSkillInstance(SKILLS.glacial_sarcophagus, 20, 3));
  avInst.treeNodes = ['gs_avalanche_mausoleum'];
  p.cooldowns.clear(); p.useLock = 0; feed(p);
  w.useSkill(p, avInst, aim);
  step(w, secs(1.2));
  const preBreak = w.actors.filter(a => !a.dead && a.owner === p && a.sourceSkillId === 'glacial_sarcophagus').length;
  step(w, secs(0.8));
  const postBreak = w.actors.filter(a => !a.dead && a.owner === p && a.sourceSkillId === 'glacial_sarcophagus').length;

  const domeInst = makeSkillInstance(SKILLS.glacial_sarcophagus, 20, 3);
  domeInst.treeNodes = ['gs_eternal_whiteout_dome'];
  const dd = instanceDelivery(domeInst);
  check('glacial_sarcophagus: Avalanche Lance Ring shatters obelisks; Whiteout Dome removes breakable and projects 168 slow-dome',
    postBreak < preBreak
    && dd.type === 'construct' && dd.breakable === undefined && dd.domeRadius === 168 && dd.domeMode === 'slow',
    `preBreak=${preBreak} -> postBreak=${postBreak}`);
}

// ---------------------------------------------------------------------------
// 6. LEXICON OF THE FIRST WORD — Runeweaver
// ---------------------------------------------------------------------------
{
  const w = makeRig(405, 'runeweaver');
  const p = w.player; feed(p);
  p.runes = [];
  const aim = vec(p.pos.x + 180, p.pos.y);
  const foe = spawn(w, 'zombie', 12, aim.x, aim.y);
  const life0 = foe.life;
  const inst = slotIn(p, makeSkillInstance(SKILLS.lexicon_of_the_first_word, 20, 3));
  w.useSkill(p, inst, aim);
  step(w, secs(0.55));
  const runesBase = p.runes.length;
  step(w, secs(1.0));
  check('lexicon_of_the_first_word: weaves 6 Runes into bank, grants Living Manuscript, and rains Tri-Starfall',
    runesBase === 6 && p.buffs.has('lfw_living_manuscript') && foe.life < life0 - 150,
    `runes=${runesBase}, dmg=${(life0 - foe.life).toFixed(0)}`);

  // Simultaneous Catastrophe auto-invokes Cataclysm while keeping 3 runes
  p.cooldowns.clear(); feed(p); p.runes = [];
  const cataInst = slotIn(p, makeSkillInstance(SKILLS.lexicon_of_the_first_word, 20, 3));
  cataInst.treeNodes = ['lfw_simultaneous_catastrophe'];
  const lifeBeforeCata = foe.life;
  w.useSkill(p, cataInst, aim);
  step(w, secs(0.8));
  const wanderInst = makeSkillInstance(SKILLS.lexicon_of_the_first_word, 20, 3);
  wanderInst.treeNodes = ['lfw_wandering_scriptorium'];
  const wd = instanceDelivery(wanderInst);
  check('lexicon_of_the_first_word: Simultaneous Catastrophe auto-invokes while keeping 3 runes; Wandering binds follow domain',
    p.runes.length === 3 && foe.life < lifeBeforeCata - 80
    && wd.type === 'ground' && wd.follow === true);
}

// ---------------------------------------------------------------------------
// 7. CATHEDRAL OF STILL HOURS — Chronomancer
// ---------------------------------------------------------------------------
{
  const w = makeRig(406, 'chronomancer');
  const p = w.player; feed(p);
  const ally = spawnAlly(w, p, p.pos.x - 40, p.pos.y);
  const foe = spawn(w, 'zombie', 12, p.pos.x + 150, p.pos.y);
  const life0 = foe.life;
  p.cooldowns.set('fireball', 20);
  const inst = slotIn(p, makeSkillInstance(SKILLS.cathedral_of_still_hours, 20, 3));
  w.useSkill(p, inst, vec(foe.pos.x, foe.pos.y));
  step(w, secs(0.55));
  const cdLeft = p.cooldowns.get('fireball') ?? 0;
  const foeScale = w.timeflow.scaleFor(foe);
  const allyScale = w.timeflow.scaleFor(ally);
  step(w, secs(1.5));
  check('cathedral_of_still_hours: freezes enemy time while team acts freely, rewinds cooldowns (20s -> <=8.5s), and tolls Twelfth Stroke',
    foeScale === 0 && allyScale === 1 && cdLeft <= 8.6 && foe.life < life0 - 150,
    `foeScale=${foeScale}, allyScale=${allyScale}, cdLeft=${cdLeft.toFixed(2)}`);

  const rewindInst = makeSkillInstance(SKILLS.cathedral_of_still_hours, 20, 3);
  rewindInst.treeNodes = ['csh_grand_rewind_paradox'];
  const sanctInst = makeSkillInstance(SKILLS.cathedral_of_still_hours, 20, 3);
  sanctInst.treeNodes = ['csh_event_horizon_sanctuary'];
  const sd = instanceDelivery(sanctInst);
  check('cathedral_of_still_hours: Grand Rewind extends chrono to 2.8s; Sanctuary makes dome mobile + deflecting',
    instanceChrono(rewindInst)?.duration === 2.8
    && sd.type === 'construct' && sd.follows === true && sd.domeMode === 'deflect');
}

// ---------------------------------------------------------------------------
// 8. APOTHEOSIS OF DAWN — Cleric
// ---------------------------------------------------------------------------
{
  const w = makeRig(407, 'cleric');
  const p = w.player; feed(p);
  const ally = spawnAlly(w, p, p.pos.x + 60, p.pos.y, 1600);
  p.life = p.maxLife() * 0.4;
  ally.life = ally.maxLife() * 0.35;
  ally.applyStatus('poison', 15, 5, 'test');
  const foe = spawn(w, 'zombie', 12, p.pos.x + 170, p.pos.y);
  const foeLife0 = foe.life;
  const inst = slotIn(p, makeSkillInstance(SKILLS.apotheosis_of_dawn, 20, 3));
  w.useSkill(p, inst, vec(foe.pos.x, foe.pos.y));
  step(w, secs(2.0));
  check('apotheosis_of_dawn: heals/cleanses/shields allies, grants Seraphic Grace, and calls Solar Judgment',
    p.life > p.maxLife() * 0.7 && ally.life > ally.maxLife() * 0.65
    && !hasStatus(ally, 'poison') && ally.absorb > 0
    && ally.buffs.has('aod_seraphic_grace') && foe.life < foeLife0 - 180,
    `allyLife=${ally.life.toFixed(0)}/${ally.maxLife().toFixed(0)}, allyAbsorb=${ally.absorb.toFixed(0)}`);

  const seraphInst = makeSkillInstance(SKILLS.apotheosis_of_dawn, 20, 3);
  seraphInst.treeNodes = ['aod_wrath_of_seraphim'];
  const relInst = makeSkillInstance(SKILLS.apotheosis_of_dawn, 20, 3);
  relInst.treeNodes = ['aod_walking_reliquary'];
  const rd = instanceDelivery(relInst);
  check('apotheosis_of_dawn: Seraphim adds shatter + 2nd Judgment; Reliquary anchors mobile pulsing basilica',
    instanceShatterStatus(seraphInst)?.mult === 1.8
    && instanceFollowUps(seraphInst).length === 3
    && rd.type === 'ground' && rd.follow === true && rd.pulse?.count === 5);
}

// ---------------------------------------------------------------------------
// 9. HUNDRED-PALM NIRVANA — Ascetic
// ---------------------------------------------------------------------------
{
  const w = makeRig(408, 'ascetic');
  const p = w.player; feed(p);
  p.poise = 40;
  const foe = spawn(w, 'zombie', 12, p.pos.x + 120, p.pos.y);
  const life0 = foe.life;
  const inst = slotIn(p, makeSkillInstance(SKILLS.hundred_palm_nirvana, 20, 3));
  const aim = vec(foe.pos.x, foe.pos.y);
  w.useSkill(p, inst, aim);
  step(w, secs(1.3));
  const poiseMid = p.poise;
  const brimMid = p.brims?.get('hundred_palm_nirvana')?.fill ?? 0;
  const stacksMid = inst.state?.stackN ?? 0;
  if (p.casting) p.casting.held = false;
  step(w, secs(0.45));
  check('hundred_palm_nirvana: pumps Mana-to-Poise conduit, fills Brim gauge, builds multi-pulse Mantra stacks, and releases Lotus Wave',
    poiseMid > 90 && brimMid > 0.4 && stacksMid >= 6 && (inst.state?.stackN ?? 0) >= 7 && foe.life < life0 - 250,
    `poise=40->${poiseMid.toFixed(0)}, brim=${brimMid.toFixed(2)}, stacksMid=${stacksMid}, stacksEnd=${inst.state?.stackN ?? 0}, dmg=${(life0 - foe.life).toFixed(0)}`);

  const lotusInst = slotIn(p, makeSkillInstance(SKILLS.hundred_palm_nirvana, 20, 3));
  lotusInst.treeNodes = ['hpn_one_breath_lotus'];
  p.cooldowns.clear(); feed(p); p.brims?.clear();
  w.useSkill(p, lotusInst, aim);
  step(w, secs(1.25)); // autoRelease triggers when 1.05s brim fills!
  const mandalaInst = makeSkillInstance(SKILLS.hundred_palm_nirvana, 20, 3);
  mandalaInst.treeNodes = ['hpn_eightfold_mandala'];
  const md = instanceDelivery(mandalaInst);
  check('hundred_palm_nirvana: One-Breath Lotus auto-releases at full Brim; Eightfold Mandala widens to 360° mobile hurricane',
    p.casting === null
    && md.type === 'cone' && md.arcDeg === 360 && instanceChannel(mandalaInst)?.move === 'normal');
}

// ---------------------------------------------------------------------------
// 10. CARILLON OF SHATTERED SPHERES — Resonator
// ---------------------------------------------------------------------------
{
  const w = makeRig(409, 'resonator');
  const p = w.player; feed(p);
  const aim = vec(p.pos.x + 130, p.pos.y);
  const foe = spawn(w, 'zombie', 12, aim.x + 50, aim.y);
  const life0 = foe.life;
  const inst = slotIn(p, makeSkillInstance(SKILLS.carillon_of_shattered_spheres, 20, 3));
  w.useSkill(p, inst, aim);
  step(w, secs(0.6));
  const bell = w.actors.find(a => !a.dead && a.owner === p && a.sourceSkillId === 'carillon_of_shattered_spheres');
  const triAttuned = hasStatus(foe, 'attuned_fire') && hasStatus(foe, 'attuned_cold') && hasStatus(foe, 'attuned_lightning');
  const lifeBeforeMallet = foe.life;
  // 1) Strike the bell with a player nova to trigger castOnStruck
  if (bell) {
    p.pos = vec(bell.pos.x - 30, bell.pos.y);
    w.executeSkill(p, makeSkillInstance(SKILLS.shock_nova, 15, 2), bell.pos);
  }
  const hitByOwnerStrike = foe.life < lifeBeforeMallet;
  // 2) Advance past bell ICD and verify an ENEMY blow striking the taunting bell ALSO rings Harmonic Peal!
  step(w, secs(0.65));
  const lifeBeforeEnemyStrike = foe.life;
  if (bell) {
    bell.construct!.timer = w.time + 99; // pause autonomous tick so only ringBell fires
    w.executeSkill(foe, makeSkillInstance(SKILLS.heavy_strike, 10, 0), bell.pos);
  }
  const hitByEnemyStrike = foe.life < lifeBeforeEnemyStrike;
  check('carillon_of_shattered_spheres: taunts foes and rings Harmonic Peals autonomously, from owner swings, AND from enemy blows',
    !!bell && bell.taunt === true && !bell.invulnerable && triAttuned
    && hitByOwnerStrike && hitByEnemyStrike && foe.life < life0 - 150,
    `taunt=${bell?.taunt}, ownerRing=${hitByOwnerStrike}, enemyRing=${hitByEnemyStrike}, dmg=${(life0 - foe.life).toFixed(0)}`);

  const codaInst = makeSkillInstance(SKILLS.carillon_of_shattered_spheres, 20, 3);
  codaInst.treeNodes = ['css_shattering_grand_coda'];
  const procInst = makeSkillInstance(SKILLS.carillon_of_shattered_spheres, 20, 3);
  procInst.treeNodes = ['css_processional_bell'];
  const pd = instanceDelivery(procInst);
  check('carillon_of_shattered_spheres: Grand Coda adds Grand Shatterchord; Processional Bell adds mobile slow-dome',
    instanceFollowUps(codaInst).some(f => f.skillId === 'carillon_grand_shatterchord')
    && pd.type === 'construct' && pd.follows === true && pd.domeRadius === 165);
}

// ---------------------------------------------------------------------------
// 11. PANACEA AND PESTILENCE — Apothecary
// ---------------------------------------------------------------------------
{
  const w = makeRig(410, 'apothecary');
  const p = w.player; feed(p);
  const ally = spawnAlly(w, p, p.pos.x + 55, p.pos.y, 1600);
  ally.life = 500;
  ally.applyStatus('burn', 20, 5, 'test');
  const foe1 = spawn(w, 'zombie', 12, p.pos.x + 150, p.pos.y);
  const foe2 = spawn(w, 'zombie', 12, p.pos.x + 215, p.pos.y + 30);
  foe1.applyStatus('poison', 40, 6, 'prep');
  foe1.applyStatus('decay', 30, 6, 'prep');
  const life0 = foe1.life + foe2.life;
  const inst = slotIn(p, makeSkillInstance(SKILLS.panacea_and_pestilence, 20, 3));
  w.useSkill(p, inst, vec(foe1.pos.x, foe1.pos.y));
  step(w, secs(1.4));
  const allyStreams = ally.restoreStreams.length;
  const baseStreamPerSec = ally.restoreStreams[0]?.perSec ?? 0;
  step(w, secs(1.2));
  check('panacea_and_pestilence: shatters Poison/Decay, spreads Spore Contagion, lays Blight Mire, and pours Restore Stream on allies',
    allyStreams >= 1 && ally.life > 900 && !hasStatus(ally, 'burn')
    && w.zones.some(z => z.inst?.def.id === 'pestilence_blight_mire')
    && foe1.life + foe2.life < life0 - 200,
    `allyStreams=${allyStreams}, allyLife=${ally.life.toFixed(0)}, dmg=${(life0 - (foe1.life + foe2.life)).toFixed(0)}`);

  const plagueInst = makeSkillInstance(SKILLS.panacea_and_pestilence, 20, 3);
  plagueInst.treeNodes = ['pap_black_plague_alembic'];
  const vitaeInst = slotIn(p, makeSkillInstance(SKILLS.panacea_and_pestilence, 20, 3));
  vitaeInst.treeNodes = ['pap_elixir_vitae', 'pap_potent_draught'];
  p.cooldowns.clear(); p.useLock = 0; feed(p);
  ally.restoreStreams = []; ally.life = 500;
  w.useSkill(p, vitaeInst, vec(foe1.pos.x, foe1.pos.y));
  step(w, secs(0.8));
  const boostedStreamPerSec = ally.restoreStreams[0]?.perSec ?? 0;
  check('panacea_and_pestilence: Plague Alembic upgrades contagion to 100%/3-gen; Elixir Vitae + Sovereign Remedy scale restorePower & pour 2nd wave',
    instanceContagion(plagueInst)?.maxGenerations === 3
    && instanceFollowUps(vitaeInst).filter(f => f.skillId === 'panacea_elixir_wave').length === 2
    && boostedStreamPerSec > baseStreamPerSec * 1.25,
    `streamPerSec=${baseStreamPerSec.toFixed(1)}->${boostedStreamPerSec.toFixed(1)}`);
}

// ---------------------------------------------------------------------------
// 12. ABYSSAL ANATHEMA — Occult Hex-Hierophant
// ---------------------------------------------------------------------------
{
  const w = makeRig(411, 'necromancer');
  const p = w.player; feed(p);
  const aim = vec(p.pos.x + 200, p.pos.y);
  const foe = spawn(w, 'zombie', 12, aim.x + 80, aim.y);
  const startDist = dist(aim, foe.pos);
  const life0 = foe.life;
  const inst = slotIn(p, makeSkillInstance(SKILLS.abyssal_anathema, 20, 3));
  w.useSkill(p, inst, aim);
  step(w, secs(1.6));
  // Before 1.5s fuse expires (after 0.5s useTime + 0.65s holdSec = 1.15s), foe is pulled inward; after ~2.9s fuse + Soul Collapse resolve!
  const midDist = dist(aim, foe.pos);
  step(w, secs(1.6));
  check('abyssal_anathema: drags foes into Hex-Court, detonates 1.5s Abyssal Knell fuse + multi-curses + Soul Collapse',
    midDist < startDist - 10
    && (hasStatus(foe, 'despair') || hasStatus(foe, 'vulnerable') || hasStatus(foe, 'doom'))
    && foe.life < life0 - 180,
    `pull=${startDist.toFixed(0)}->${midDist.toFixed(0)}, dmg=${(life0 - foe.life).toFixed(0)}`);

  const guilInst = makeSkillInstance(SKILLS.abyssal_anathema, 20, 3);
  guilInst.treeNodes = ['aa_guillotine_of_unmaking'];
  const miasmaInst = makeSkillInstance(SKILLS.abyssal_anathema, 20, 3);
  miasmaInst.treeNodes = ['aa_walking_miasma'];
  const md = instanceDelivery(miasmaInst);
  check('abyssal_anathema: Guillotine compresses fuse to 0.85s + curse shatter; Walking Miasma binds mobile court',
    instanceFuse(guilInst)?.delay === 0.85 && instanceShatterStatus(guilInst)?.mult === 1.9
    && md.type === 'ground' && md.follow === true);
}

// ---------------------------------------------------------------------------
// 13. ASTRAL CONJUNCTION — Star-Caller (Overflow Gauge)
// ---------------------------------------------------------------------------
{
  const w = makeRig(412, 'magician');
  const p = w.player; feed(p);
  const aim = vec(p.pos.x + 220, p.pos.y);
  const foe = spawn(w, 'zombie', 12, aim.x, aim.y, 60000);
  const inst = slotIn(p, makeSkillInstance(SKILLS.astral_conjunction, 20, 3));

  (inst.state ??= {}).gauge = 20;
  check('astral_conjunction: refuses below 30 stars', p.unmetGate(inst) !== null && w.useSkill(p, inst, aim) === false);

  inst.state.gauge = 30;
  p.absorb = 0;
  const pre30 = foe.life;
  w.useSkill(p, inst, aim);
  step(w, secs(2.4));
  const dmg30 = pre30 - foe.life;
  const rem30 = w.remnants.length;
  const abs30 = p.absorb;

  // Clear lockout and fire at full 60-star overflow (2.0× gaugePower!)
  inst.state.gaugeLock = 0;
  inst.state.gauge = 60;
  p.useLock = 0; p.absorb = 0;
  foe.fillResources(); foe.statuses = []; w.remnants.length = 0;
  const pre60 = foe.life;
  w.useSkill(p, inst, aim);
  const power60 = inst.state.gaugePower ?? 0;
  step(w, secs(3.4));
  const dmg60 = pre60 - foe.life;
  const rem60 = w.remnants.length;
  const abs60 = p.absorb;
  check('astral_conjunction: 30 stars calls alignment + 3 Remnants + 220 absorb; 60-star overflow doubles power (2.0×), Remnants (6), absorb (440), and damage',
    rem30 === 3 && rem60 === 6 && abs60 > abs30 * 1.9
    && dmg30 > 200 && Math.abs(power60 - 2) < 1e-6 && dmg60 > dmg30 * 1.6,
    `rem=${rem30}->${rem60}, abs=${abs30.toFixed(0)}->${abs60.toFixed(0)}, dmg30=${dmg30.toFixed(0)}, dmg60=${dmg60.toFixed(0)}`);

  const syzInst = makeSkillInstance(SKILLS.astral_conjunction, 20, 3);
  syzInst.treeNodes = ['ac_syzygy_singularity'];
  const canopyInst = makeSkillInstance(SKILLS.astral_conjunction, 20, 3);
  canopyInst.treeNodes = ['ac_celestial_canopy'];
  const cd = instanceDelivery(canopyInst);
  check('astral_conjunction: Syzygy queues Black-Star implosion; Celestial Canopy expands to 24-meteor 295-radius vault',
    instanceFollowUps(syzInst).some(f => f.skillId === 'astral_syzygy_implosion')
    && cd.type === 'storm' && cd.count === 24 && cd.areaRadius === 295 && !cd.sky);
}

// ---------------------------------------------------------------------------
// 14. LIVE SKILL PREVIEW, CODEX MECHANICS, RESPEC CLEANUP & MONSTER PARITY
// ---------------------------------------------------------------------------
{
  const w = makeRig(413, 'chronomancer');
  const p = w.player; feed(p);

  // Preview reactivity across new Pass 4 preview rows
  const promA = makeSkillInstance(SKILLS.coronal_prominence, 20, 3);
  const promB = makeSkillInstance(SKILLS.coronal_prominence, 20, 3);
  promB.treeNodes = ['cp_white_dwarf_flashpoint'];
  const pvPromA = previewSkill(p, promA);
  const pvPromB = previewSkill(p, promB);
  const rowVal = (pv: ReturnType<typeof previewSkill>, key: string): string => {
    const r = pv.rows.find(x => x.key === key);
    return r ? `${r.value}${r.note ? ' ' + r.note : ''}` : '';
  };

  const cathA = makeSkillInstance(SKILLS.cathedral_of_still_hours, 20, 3);
  const cathB = makeSkillInstance(SKILLS.cathedral_of_still_hours, 20, 3);
  cathB.treeNodes = ['csh_grand_rewind_paradox'];
  const pvCathA = previewSkill(p, cathA);
  const pvCathB = previewSkill(p, cathB);

  const lexB = makeSkillInstance(SKILLS.lexicon_of_the_first_word, 20, 3);
  lexB.treeNodes = ['lfw_simultaneous_catastrophe'];
  const pvLexB = previewSkill(p, lexB);

  const trinB = makeSkillInstance(SKILLS.trinity_maelstrom, 20, 3);
  trinB.treeNodes = ['tm_fount_of_remnants'];
  const pvTrinB = previewSkill(p, trinB);

  const nirvA = makeSkillInstance(SKILLS.hundred_palm_nirvana, 20, 3);
  const pvNirvA = previewSkill(p, nirvA);

  const prismA = makeSkillInstance(SKILLS.cataclysm_prism_ray, 20, 3);
  const prismB = makeSkillInstance(SKILLS.cataclysm_prism_ray, 20, 3);
  prismB.treeNodes = ['cpr_tempest_conduit', 'cpr_ward_dynamo'];
  const pvPrismA = previewSkill(p, prismA);
  const pvPrismB = previewSkill(p, prismB);

  const astA = makeSkillInstance(SKILLS.astral_conjunction, 20, 3);
  const astB = makeSkillInstance(SKILLS.astral_conjunction, 20, 3);
  astB.treeNodes = ['ac_celestial_canopy'];
  const pvAstA = previewSkill(p, astA);
  const pvAstB = previewSkill(p, astB);

  const elixA = makeSkillInstance(SKILLS.panacea_elixir_wave, 20, 3);
  const pvElixA = previewSkill(p, elixA);

  const carA = makeSkillInstance(SKILLS.carillon_of_shattered_spheres, 20, 3);
  const pvCarA = previewSkill(p, carA);

  check('preview: live rows react to chargeUpTime, beamReach, chronoStop, reduceCooldowns, weaveRunes, shedRemnants, channelBrim, conduits, selfStack, ultimateGauge, and restoreStream',
    rowVal(pvPromA, 'chargeUpTime').includes('tapers')
    && rowVal(pvPromA, 'chargeUpTime') !== rowVal(pvPromB, 'chargeUpTime')
    && rowVal(pvPromA, 'beamReach') !== rowVal(pvPromB, 'beamReach')
    && rowVal(pvCathA, 'chronoStop').includes('allies act freely')
    && rowVal(pvCathA, 'chronoStop') !== rowVal(pvCathB, 'chronoStop')
    && rowVal(pvCathA, 'reduceCooldowns') !== rowVal(pvCathB, 'reduceCooldowns')
    && rowVal(pvLexB, 'weaveRunes').includes('triggers free Invocation release')
    && rowVal(pvTrinB, 'shedRemnants').includes('6')
    && rowVal(pvNirvA, 'channelBrim').includes('220%')
    && rowVal(pvNirvA, 'selfStack').includes('Up to 8 stacks')
    && rowVal(pvNirvA, 'conduit_0').includes('Mana → Poise')
    && rowVal(pvPrismA, 'conduit_0') !== rowVal(pvPrismB, 'conduit_0')
    && rowVal(pvPrismB, 'conduit_1').includes('Mana → Energy shield')
    && rowVal(pvAstA, 'ultimateGauge').includes('overflows up to 60')
    && rowVal(pvAstB, 'ultimateGauge').includes('+25% gain rate')
    && rowVal(pvElixA, 'restoreStream_life').includes('life over')
    && rowVal(pvCarA, 'constructCast').includes('& when struck'),
    `gauge=${rowVal(pvAstB, 'ultimateGauge')}, conduit0=${rowVal(pvPrismB, 'conduit_0')}, conduit1=${rowVal(pvPrismB, 'conduit_1')}`);

  // Codex mechanics resolution across all 31 Pass 4 skills & every preview row on all 180 tree nodes
  let codexOk = true;
  let codexDetail = '';
  for (const d of Object.values(ULTIMATE_PASS4_SKILLS)) {
    for (const m of skillMechanics(d)) {
      if (!mechanicTopic(m)) { codexOk = false; codexDetail = `${d.id}: missing skillMechanics topic ${m}`; break; }
    }
    const basePv = previewSkill(p, makeSkillInstance(d, 20, 3));
    for (const r of basePv.rows) {
      for (const m of r.mechanics) {
        if (!mechanicTopic(m)) { codexOk = false; codexDetail = `${d.id}/${r.key}: missing preview topic ${m}`; break; }
      }
    }
    const g = treeGraph(d);
    if (g) {
      for (const nid of g.nodes.keys()) {
        const nodeInst = makeSkillInstance(d, 20, 3);
        nodeInst.treeNodes = [nid];
        for (const m of skillMechanics(d, nodeInst)) {
          if (!mechanicTopic(m)) { codexOk = false; codexDetail = `${d.id}[${nid}]: missing skillMechanics topic ${m}`; break; }
        }
        for (const r of previewSkill(p, nodeInst).rows) {
          for (const m of r.mechanics) {
            if (!mechanicTopic(m)) { codexOk = false; codexDetail = `${d.id}[${nid}]/${r.key}: missing preview topic ${m}`; break; }
          }
        }
      }
    }
    if (!codexOk) break;
  }
  check('codex: 100% of skillMechanics and preview topics across all 31 Pass 4 skills & 180 nodes resolve in MECHANICS', codexOk, codexDetail);

  // Respec cleanup: clearing tree nodes cleans standing constructs, chrono holds, brims, Mantra stacks, and allied restoreStreams
  const foeRespec = spawn(w, 'zombie', 12, p.pos.x + 120, p.pos.y);
  const chronoObserver = spawn(w, 'zombie', 12, p.pos.x - 420, p.pos.y);
  const respecInst = slotIn(p, makeSkillInstance(SKILLS.cathedral_of_still_hours, 20, 3));
  respecInst.treeNodes = ['csh_event_horizon_sanctuary'];
  p.cooldowns.clear(); feed(p);
  w.useSkill(p, respecInst, vec(p.pos.x + 80, p.pos.y));
  step(w, secs(0.6));
  const domeAlive = w.actors.some(a => !a.dead && a.owner === p && a.sourceSkillId === 'cathedral_of_still_hours');
  const chronoFrozenBefore = w.timeflow.scaleFor(chronoObserver) === 0;
  (w as unknown as { clearTreeFields(c: Actor, i: SkillInstance): void }).clearTreeFields(p, respecInst);
  const domeCleared = !w.actors.some(a => !a.dead && a.owner === p && a.sourceSkillId === 'cathedral_of_still_hours');
  const chronoReleasedAfter = w.timeflow.scaleFor(chronoObserver) === 1;

  const nirvRespec = slotIn(p, makeSkillInstance(SKILLS.hundred_palm_nirvana, 20, 3));
  (p.brims ??= new Map()).set('hundred_palm_nirvana', { fill: 0.85, inst: nirvRespec, spec: SKILLS.hundred_palm_nirvana.channel!.brim! });
  (nirvRespec.state ??= {}).stackN = 6;
  (w as unknown as { clearTreeFields(c: Actor, i: SkillInstance): void }).clearTreeFields(p, nirvRespec);
  const brimAndStacksCleared = !p.brims?.has('hundred_palm_nirvana') && (nirvRespec.state?.stackN ?? 0) === 0;

  const allyRespec = spawnAlly(w, p, p.pos.x + 45, p.pos.y, 1600);
  const papRespec = slotIn(p, makeSkillInstance(SKILLS.panacea_and_pestilence, 20, 3));
  papRespec.treeNodes = ['pap_elixir_vitae'];
  p.cooldowns.clear(); p.useLock = 0; feed(p);
  w.useSkill(p, papRespec, vec(foeRespec.pos.x, foeRespec.pos.y));
  step(w, secs(0.8));
  const hadStream = allyRespec.restoreStreams.length > 0;
  (w as unknown as { clearTreeFields(c: Actor, i: SkillInstance): void }).clearTreeFields(p, papRespec);
  const streamCleared = allyRespec.restoreStreams.length === 0;

  check('respec: clearTreeFields sweeps standing Pass 4 constructs, chrono holds, brims, Mantra stacks, and allied restoreStreams',
    domeAlive && domeCleared && chronoFrozenBefore && chronoReleasedAfter && brimAndStacksCleared && hadStream && streamCleared,
    `dome=${domeAlive}->${!domeCleared}, chrono=${chronoFrozenBefore}->${!chronoReleasedAfter}, brimCleared=${brimAndStacksCleared}, stream=${hadStream}->${!streamCleared}`);

  // THE SAME DOOR: an enemy boss casting Pass 4 Ultimates (instant AND charge-up) flashes side 'enemy' eyecatch immediately on press!
  const wBoss = makeRig(414, 'magician');
  const boss = spawn(wBoss, 'skeleton_warrior', 18, wBoss.player.pos.x + 220, wBoss.player.pos.y);
  feed(boss);
  const enemyChargeUlt = makeSkillInstance(SKILLS.coronal_prominence, 15, 3);
  const enemyChargeOk = wBoss.useSkill(boss, enemyChargeUlt, vec(wBoss.player.pos.x, wBoss.player.pos.y));
  const chargeTelegraphedOnFrame1 = wBoss.eyecatch?.side === 'enemy'
    && wBoss.eyecatch?.skillId === 'coronal_prominence'
    && boss.casting?.mode === 'charge';
  step(wBoss, secs(1.6));
  check('same door: enemy charging Coronal Prominence arms side="enemy" eyecatch telegraph on frame 1 of charge and executes cleanly',
    enemyChargeOk && chargeTelegraphedOnFrame1 && wBoss.player.life < wBoss.player.maxLife());
}

console.log(failed ? `\n${failed} FAILURES` : '\nALL PASS');
process.exit(failed ? 1 : 0);
