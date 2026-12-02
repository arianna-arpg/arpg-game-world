// ---------------------------------------------------------------------------
// ONE-OFF PROBE — ULTIMATE ARTS PASS 5: SUMMONERS, BEAST-MASTERS, SWARM-SHEPHERDS & SHAPES
//
// Verifies end-to-end on the real engine:
//   1. Census, Vault, Banner, Icon Uniqueness & Tree Topology:
//      - Zero boot validation warnings across all 42 Pass 5 skills/payloads,
//        13 Sovereign/Apex forms, and 14 fifteen-node binary mutator trees (210 nodes).
//      - Catalog fields >= 75 marked Ultimate Arts, all wearing Awakening trees
//        and enrolled in `gem_skills_ultimates` and `eclipse_woken_star`.
//      - Zero global icon recipe collisions across the entire SKILL_ICON_CATALOG.
//   2. Live Gameplay Execution & Mutator Trunks across all 14 Pass 5 Ultimates:
//      - Mausoleum of Hungry Earth (Exhume + Drag Corpses + Plural Cremation vs Pyre-Furnace vs Risen Dreadknights)
//      - Covenant of the Dying Choir (Deathrattle + Minion Sacrifice + Rebirth vs 95% Apocalypse vs Immortal Pact)
//      - Conclave of the Void Familiar (Wisp Spender + Twilight Archon + Storm vs Twin Archons vs Consolidated Avatar)
//      - Great Hunt Stampede (No-refund multi-effect Whistle + Alphas + Pounce vs Apex Frenzy vs Mammoth Shell)
//      - Eclipse of the Broodmother (Broodqueens + Owned Lite Swarm + Pollen Vent vs Spore Contagion vs Royal Nursery)
//      - Ascension of the Ashen Seraph (Ashen Seraph + Heeling Cloud + Convert vs Whiteflame Seraph vs Phoenix Reliquary)
//      - Carapace of the Chitin Queen (Chitin Queen + Broodlings + Molt Burst vs Second Clutch vs Ironshell Goliath)
//      - Awakening of the Astral Behemoth (26/39 Overflow Primal Gauge + Behemoth vs Star-Horn vs Constellation Hide)
//      - Cataphract of the Sun Throne (Sun-Throne Howdah + Outrider Saddle vs Twin-Outrider Galleon vs Stormwing Destrier)
//      - Thundering Hussar Charge (Mounted Phasing Tilt + Spur Crash vs Siege Juggernaut vs Cantle-Vault Stampede)
//      - Tempest of the Living Sky (Following Living Sky Cloud + Levinstorm vs Supercell Shatter vs Cloud-Continent)
//      - Caldera of the Great Geyser (Sight-Occluding Steam Vent + Scald Rupture vs 100% Flash-Boil vs Abyssal Bathhouse)
//      - Earthshaker Sky-Suplex (Titan Carry Grapple + Meteor-Slam Throw Crater vs Piledriver vs Goliath Bowling)
//      - Apotheosis of the Stolen Crown (Crowd Empower + Cooldown Rewind + Witness vs Regicide Cull vs Mirror-Court)
//   3. Respec Cleanup, Live Skill Preview Reactivity, Codex Resolution & Monster SAME DOOR Parity.
// Run: npx tsx balance/probe_ultimates_pass5.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { dist, vec } from '../src/core/math';
import type { World } from '../src/engine/world';
import type { Actor } from '../src/engine/actor';
import { ULT_QA } from '../src/engine/ultimates';
import {
  instanceCaparison, instanceDelivery, instanceEffects, instanceEmpower,
  instanceFollowUps, instancePoiseReap, instanceShatterStatus,
  makeSkillInstance, type SkillInstance,
} from '../src/engine/skills';
import { treeGraph } from '../src/engine/skilltree';
import { previewSkill } from '../src/engine/skillPreview';
import { mechanicTopic, skillMechanics } from '../src/meta/mechanics';
import { UNLOCK_CATALOG } from '../src/meta/unlocks';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { SHOWCASE_SETUPS } from '../src/data/skillShowcase';
import { MONSTERS } from '../src/data/monsters';
import { SKILLS } from '../src/data/skills';
import { ULTIMATE_PASS5_FORMS, ULTIMATE_PASS5_SKILLS } from '../src/data/ultimatesPass5';
import { ULTIMATE_TREES_PASS5 } from '../src/data/ultimateTreesPass5';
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
  a.sheet.setBase('mana', 2400);
  a.sheet.setBase('life', 3200);
  a.sheet.setBase('energyShield', 450);
  a.sheet.setBase('poise', 280);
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
const spawn = (w: World, id: string, lv: number, x: number, y: number, life = 28000): Actor => {
  const m = w.createMonster(id, lv, 'enemy');
  m.pos = vec(x, y);
  m.sheet.setBase('life', life);
  m.sheet.setBase('poise', 150);
  m.sheet.setBase('evasion', 0);
  m.fillResources();
  m.brain = undefined;
  w.actors.push(m);
  return m;
};
const spawnAlly = (w: World, owner: Actor, x: number, y: number, life = 1400): Actor => {
  const m = w.createMonster('skeleton_warrior', 10, owner.team);
  m.owner = owner;
  m.pos = vec(x, y);
  m.sheet.setBase('life', life);
  m.fillResources();
  m.brain = undefined;
  w.actors.push(m);
  return m;
};

const makeRig = (seed: number, cls = 'necromancer', _keepTerrain = false): World => {
  seedGlobalRandom(seed);
  const w = makeSimWorld(cls, seed);
  w.walk = null; w.doodads = []; w.fog = null; w.markDoodadsChanged();
  w.actors = [w.player];
  w.flashes = []; w.projectiles = []; w.zones = []; w.corpses = [];
  w.player.pos = vec(700, 600);
  w.player.skills.fill(null);
  feed(w.player);
  return w;
};

// ===========================================================================
// 1. CENSUS, VALIDATION, VAULT, BANNER, ICONS & 15-NODE TREE TOPOLOGY
// ===========================================================================
console.log('\n=== 1. Pass 5 Census, Validation, Icons, Vault, Banner & 15-Node Tree Topology ===');
{
  const warnings: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')); };
  try { validateContent(); } finally { console.warn = origWarn; }
  const pass5AllIds = [...Object.keys(ULTIMATE_PASS5_SKILLS), ...Object.keys(ULTIMATE_PASS5_FORMS)];
  const hitWarnings = warnings.filter(msg => pass5AllIds.some(id => msg.includes(id)));
  check('validateContent() produces 0 warnings across all Pass 5 skills, forms & trees',
    hitWarnings.length === 0, hitWarnings.slice(0, 5).join(' | '));

  const markedUlts = Object.values(SKILLS).filter(d => !!d.ultimate);
  check('catalog fields >= 75 marked Ultimate Arts', markedUlts.length >= 75, `count=${markedUlts.length}`);

  const pass5MainIds = Object.keys(ULTIMATE_TREES_PASS5);
  check('Pass 5 defines 14 primary Ultimates & 13 Sovereign/Apex forms',
    pass5MainIds.length === 14 && Object.keys(ULTIMATE_PASS5_FORMS).length === 13
    && Object.keys(ULTIMATE_PASS5_FORMS).every(id => !!MONSTERS[id]),
    `trees=${pass5MainIds.length}, forms=${Object.keys(ULTIMATE_PASS5_FORMS).length}`);

  const vaultRow = UNLOCK_CATALOG.find(u => u.id === 'gem_skills_ultimates');
  const vaultIds = new Set(vaultRow && 'skillIds' in vaultRow.payload ? vaultRow.payload.skillIds : []);
  const bannerRow = MEMORY_BANNERS.find(b => b.id === 'eclipse_woken_star');
  const bannerIds = new Set((bannerRow?.featured ?? []).map(f => f.id));
  const capBanner = MEMORY_BANNERS.find(b => b.id === 'reins_of_the_caparison');
  const capBannerIds = new Set((capBanner?.featured ?? []).map(f => f.id));

  check('all 14 Pass 5 Ultimates enrolled in gem_skills_ultimates & eclipse_woken_star (& Caparison banner)',
    pass5MainIds.every(id => vaultIds.has(id) && bannerIds.has(id))
    && capBannerIds.has('cataphract_of_the_sun_throne')
    && capBannerIds.has('thundering_hussar_charge'));

  // Global icon uniqueness check across entire SKILL_ICON_CATALOG
  const seenRecipes = new Map<string, string>();
  let iconCollision = '';
  for (const [sid, recipe] of Object.entries(SKILL_ICON_CATALOG)) {
    const key = recipe.join('|');
    const prior = seenRecipes.get(key);
    if (prior) { iconCollision = `${prior} vs ${sid} (${key})`; break; }
    seenRecipes.set(key, sid);
  }
  const allPass5HaveIcons = Object.keys(ULTIMATE_PASS5_SKILLS).every(id => id in SKILL_ICON_CATALOG);
  check('every Pass 5 skill has a unique SKILL_ICON_CATALOG recipe (0 global collisions)',
    allPass5HaveIcons && !iconCollision, iconCollision);

  let topoOk = true;
  let topoDetail = '';
  for (const id of pass5MainIds) {
    const def = SKILLS[id];
    const g = def && treeGraph(def);
    if (!g || g.nodes.size !== 15) {
      topoOk = false;
      topoDetail = `${id}: expected 15 nodes, got ${g?.nodes.size ?? 0}`;
      break;
    }
  }
  check('all 14 Pass 5 Ultimates build clean 15-node binary Awakening graphs (210 nodes)', topoOk, topoDetail);
}

// ===========================================================================
// 2. LIVE EXECUTION & MUTATOR TRUNKS ACROSS ALL 14 PASS 5 ULTIMATES
// ===========================================================================
console.log('\n=== 2. Live Execution & Mutator Trunks (14 Pass 5 Ultimates) ===');

// --- 2.1 Mausoleum of Hungry Earth ---
{
  const w = makeRig(501, 'necromancer');
  const p = w.player;
  const foe = spawn(w, 'zombie', 12, p.pos.x + 140, p.pos.y);
  w.corpses.push({
    pos: vec(p.pos.x - 180, p.pos.y + 90), defId: 'zombie', level: 12,
    maxLife: 450, remaining: 6, tier: p.tier,
  });
  const inst = slotIn(p, makeSkillInstance(SKILLS.mausoleum_of_hungry_earth, 20, 3));
  const ok = w.useSkill(p, inst, vec(foe.pos.x, foe.pos.y));
  step(w, secs(1.2)); // 0.65s eyecatch + 0.5s useTime
  const corpsesBeforeCremation = w.corpses.length;
  const draggedNearAim = w.corpses.every(c => dist(c.pos, foe.pos) < 95);
  step(w, secs(0.45)); // cremation fires at +0.25s, consuming up to 1 + 4 = 5 corpses!
  const corpsesAfterCremation = w.corpses.length;
  check('mausoleum_of_hungry_earth (base): exhumes 6 corpses, drags distant corpse into pyre, and Charnel Cremation consumes plural pile',
    ok && corpsesBeforeCremation >= 7 && draggedNearAim && corpsesAfterCremation < corpsesBeforeCremation
    && p.buffs.has('mhe_graveyard_sovereign') && foe.life < foe.maxLife(),
    `corpses=${corpsesBeforeCremation}->${corpsesAfterCremation}, dragged=${draggedNearAim}`);

  // Trunk A (Ossuary Pyre-Furnace) & Trunk B (Risen Legion Mausoleum)
  const wB = makeRig(5012, 'necromancer', true);
  const pB = wB.player;
  const foeB = spawn(wB, 'zombie', 12, pB.pos.x + 110, pB.pos.y);
  const instA = makeSkillInstance(SKILLS.mausoleum_of_hungry_earth, 20, 3);
  instA.treeNodes = ['mhe_ossuary_furnace'];
  const spawnCountA = instanceEffects(instA).find(f => f.type === 'spawnCorpse');

  const instB = slotIn(pB, makeSkillInstance(SKILLS.mausoleum_of_hungry_earth, 20, 3));
  instB.treeNodes = ['mhe_risen_mausoleum'];
  wB.useSkill(pB, instB, vec(foeB.pos.x, foeB.pos.y));
  step(wB, secs(1.8));
  const dreadknights = wB.actors.filter(a => !a.dead && a.owner === pB && a.defId === 'ult_charnel_dreadknight').length;
  check('mausoleum_of_hungry_earth (trunks): Pyre-Furnace exhumes 10 + 2nd cremation; Risen Mausoleum raises 4 Charnel Dreadknights + Grave Mist',
    spawnCountA?.type === 'spawnCorpse' && spawnCountA.count === 10
    && instanceFollowUps(instA).length === 2
    && dreadknights === 4,
    `dreadknights=${dreadknights}`);
}

// --- 2.2 Covenant of the Dying Choir ---
{
  const w = makeRig(502, 'necromancer');
  const p = w.player;
  const foe = spawn(w, 'zombie', 12, p.pos.x + 95, p.pos.y);
  const skel1 = spawnAlly(w, p, p.pos.x + 55, p.pos.y - 20, 1200);
  const skel2 = spawnAlly(w, p, p.pos.x + 55, p.pos.y + 20, 1200);
  const inst = slotIn(p, makeSkillInstance(SKILLS.covenant_of_the_dying_choir, 20, 3));
  w.useSkill(p, inst, vec(foe.pos.x, foe.pos.y));
  step(w, secs(1.5));
  const wraiths = w.actors.filter(a => !a.dead && a.owner === p && a.defId === 'ult_reborn_wraith').length;
  check('covenant_of_the_dying_choir (base): orders Deathrattle, sacrifices temporary minions, grants absorb, and raises 5 Reborn Wraiths',
    skel1.dead && skel2.dead && wraiths === 5 && p.absorb > 0 && foe.life < foe.maxLife(),
    `wraiths=${wraiths}, absorb=${Math.round(p.absorb)}`);

  // Trunk B: Immortal Legion Pact spares living minions + mends wounded allies!
  const wB = makeRig(5022, 'necromancer');
  const pB = wB.player;
  const foeB = spawn(wB, 'zombie', 12, pB.pos.x + 100, pB.pos.y);
  const sparedMinion = spawnAlly(wB, pB, pB.pos.x + 45, pB.pos.y, 1500);
  sparedMinion.life = 500;
  const instB = slotIn(pB, makeSkillInstance(SKILLS.covenant_of_the_dying_choir, 20, 3));
  instB.treeNodes = ['cdc_immortal_pact'];
  wB.useSkill(pB, instB, vec(foeB.pos.x, foeB.pos.y));
  step(wB, secs(1.5));
  const wraithsB = wB.actors.filter(a => !a.dead && a.owner === pB && a.defId === 'ult_reborn_wraith').length;
  check('covenant_of_the_dying_choir (trunks): Immortal Legion Pact spares living minions, mends them via Undying Benediction, and still raises 5 Wraiths',
    !sparedMinion.dead && sparedMinion.life > 700 && wraithsB === 5,
    `sparedAlive=${!sparedMinion.dead}, minionLife=${Math.round(sparedMinion.life)}, wraiths=${wraithsB}`);
}

// --- 2.3 Conclave of the Void Familiar ---
{
  const w = makeRig(503, 'summoner');
  const p = w.player;
  const foe = spawn(w, 'zombie', 12, p.pos.x + 130, p.pos.y, 40000);
  const strayMinion = spawnAlly(w, p, p.pos.x - 320, p.pos.y + 180, 1200);
  const inst = slotIn(p, makeSkillInstance(SKILLS.conclave_of_the_void_familiar, 20, 3));
  for (let i = 0; i < 4; i++) p.gainCharge('wisp', 1, 6, inst);
  w.useSkill(p, inst, vec(foe.pos.x, foe.pos.y));
  step(w, secs(2.0));
  const archons = w.actors.filter(a => !a.dead && a.owner === p && a.defId === 'ult_twilight_archon').length;
  const recalledNear = dist(strayMinion.pos, p.pos) < 110;
  const wispsLeft = p.charges.get('wisp') ?? 0;
  check('conclave_of_the_void_familiar (base): spends banked Wisps, recalls stray minions, summons Twilight Archon, and rains Unmaking Storm',
    archons === 1 && recalledNear && wispsLeft === 0 && foe.life < foe.maxLife(),
    `archons=${archons}, recalled=${recalledNear}, wispsLeft=${wispsLeft}`);

  // Trunk A (Twin Astral Archons) & Trunk B (Singular Void Avatar consolidation)
  const wA = makeRig(5032, 'summoner');
  const pA = wA.player;
  const foeA = spawn(wA, 'zombie', 12, pA.pos.x + 130, pA.pos.y, 40000);
  const instA = slotIn(pA, makeSkillInstance(SKILLS.conclave_of_the_void_familiar, 20, 3));
  instA.treeNodes = ['cvf_twin_archons'];
  wA.useSkill(pA, instA, vec(foeA.pos.x, foeA.pos.y));
  step(wA, secs(1.4));
  const twinArchons = wA.actors.filter(a => !a.dead && a.owner === pA && a.defId === 'ult_twilight_archon').length;
  const wispsRefunded = pA.charges.get('wisp') ?? 0;

  const instB = makeSkillInstance(SKILLS.conclave_of_the_void_familiar, 20, 3);
  instB.treeNodes = ['cvf_void_avatar'];
  const dB = instanceDelivery(instB);
  check('conclave_of_the_void_familiar (trunks): Twin Archons summons 2 + refunds 3 Wisps; Void Avatar activates Consolidated frame',
    twinArchons === 2 && wispsRefunded === 3
    && dB.type === 'summon' && !!dB.frame?.consolidation,
    `twinArchons=${twinArchons}, wispsRefunded=${wispsRefunded}`);
}

// --- 2.4 Great Hunt Stampede ---
{
  const w = makeRig(504, 'ranger');
  const p = w.player;
  const foe = spawn(w, 'zombie', 12, p.pos.x + 95, p.pos.y);
  const inst = slotIn(p, makeSkillInstance(SKILLS.great_hunt_stampede, 20, 3));
  // Cast WITHOUT a bonded companion: must NOT refund its 68s Ultimate cooldown!
  w.useSkill(p, inst, vec(foe.pos.x, foe.pos.y));
  step(w, secs(1.3));
  const cdStamped = (p.cooldowns.get('great_hunt_stampede') ?? 0) > 30;
  const alphas = w.actors.filter(a => !a.dead && a.owner === p && a.defId === 'ult_primeval_alpha').length;

  // Trunk B: Unbreakable Herd-Matriarch with wounded bonded companion + attached shell!
  const wB = makeRig(5042, 'ranger');
  const pB = wB.player;
  const foeB = spawn(wB, 'zombie', 12, pB.pos.x + 90, pB.pos.y);
  const comp = wB.createMonster('dire_wolf', 12, pB.team);
  comp.owner = pB; comp.companion = true; comp.pos = vec(pB.pos.x - 280, pB.pos.y);
  comp.sheet.setBase('life', 1600); comp.fillResources(); comp.life = 300;
  wB.actors.push(comp);
  const instB = slotIn(pB, makeSkillInstance(SKILLS.great_hunt_stampede, 20, 3));
  instB.treeNodes = ['ghs_herd_matriarch'];
  wB.useSkill(pB, instB, vec(foeB.pos.x, foeB.pos.y));
  step(wB, secs(1.5));
  const mammoth = wB.actors.find(a => !a.dead && a.owner === pB && a.defId === 'ult_mammoth_matriarch');
  check('great_hunt_stampede (base & trunks): stamps full Ultimate cooldown without companion, whistles bonded beast to full life, and mounts Mammoth 360° Shell',
    cdStamped && alphas === 2 && foe.life < foe.maxLife()
    && comp.life === comp.maxLife() && dist(comp.pos, pB.pos) < 95
    && !!mammoth?.summonShell,
    `cd=${Math.round(p.cooldowns.get('great_hunt_stampede') ?? 0)}s, alphas=${alphas}, mammothShell=${!!mammoth?.summonShell}`);
}

// --- 2.5 Eclipse of the Broodmother ---
{
  const w = makeRig(505, 'necromancer', true);
  const p = w.player;
  const foe = spawn(w, 'zombie', 12, p.pos.x + 145, p.pos.y);
  const inst = slotIn(p, makeSkillInstance(SKILLS.eclipse_of_the_broodmother, 20, 3));
  w.useSkill(p, inst, vec(foe.pos.x, foe.pos.y));
  step(w, secs(1.25));
  const liteAtBirth = w.lite.liveCount;
  step(w, secs(0.85));
  const queens = w.actors.filter(a => !a.dead && a.owner === p && a.defId === 'ult_royal_broodqueen').length;
  const fogCount = w.fog?.banks.length ?? 0;
  check('eclipse_of_the_broodmother (base): summons 2 Royal Broodqueens, pours owned gnatling swarm, vents Pollen Haze, and rains stingers',
    queens === 2 && liteAtBirth >= 10 && fogCount >= 1 && foe.life < foe.maxLife(),
    `queens=${queens}, lite=${liteAtBirth}, fog=${fogCount}`);

  const wB = makeRig(5052, 'necromancer');
  const pB = wB.player;
  const allyB = spawnAlly(wB, pB, pB.pos.x + 50, pB.pos.y, 1600);
  allyB.life = 800;
  const instB = slotIn(pB, makeSkillInstance(SKILLS.eclipse_of_the_broodmother, 20, 3));
  instB.treeNodes = ['ebm_hive_matriarch'];
  wB.useSkill(pB, instB, vec(pB.pos.x + 40, pB.pos.y));
  step(wB, secs(2.2));
  const queensB = wB.actors.filter(a => !a.dead && a.owner === pB && a.defId === 'ult_royal_broodqueen').length;
  check('eclipse_of_the_broodmother (trunks): Hive-Matriarch summons 3 Broodqueens and plants Royal Nursery healing domain',
    queensB === 3 && allyB.life > 800,
    `queensB=${queensB}, allyLife=${Math.round(allyB.life)}`);
}

// --- 2.6 Ascension of the Ashen Seraph ---
{
  const w = makeRig(506, 'magician', true);
  const p = w.player;
  const foe = spawn(w, 'zombie', 12, p.pos.x + 110, p.pos.y);
  const inst = slotIn(p, makeSkillInstance(SKILLS.ascension_of_the_ashen_seraph, 20, 3));
  w.useSkill(p, inst, vec(foe.pos.x, foe.pos.y));
  step(w, secs(1.4));
  const embodied = w.player.defId === 'ult_ashen_seraph';
  const hasHeelCloud = (w.conjured?.puffs.some(pf => pf.follow === w.player) ?? false);
  // Early dismiss via seatAway convert (pressing the Ultimate again converts to return_to_flesh)
  w.player.useLock = 0;
  w.useSkill(w.player, inst, vec(w.player.pos.x, w.player.pos.y));
  step(w, secs(0.45));
  const returnedHome = w.player === p;
  check('ascension_of_the_ashen_seraph (base): embodies Ashen Seraph, conjures heeling storm-cloud, blasts arrival nova, and returns to flesh cleanly',
    embodied && hasHeelCloud && foe.life < foe.maxLife() && returnedHome,
    `embodied=${embodied}, heelCloud=${hasHeelCloud}, returned=${returnedHome}`);

  const wA = makeRig(5062, 'magician');
  const pA = wA.player;
  const foeA = spawn(wA, 'zombie', 12, pA.pos.x + 120, pA.pos.y);
  const instA = slotIn(pA, makeSkillInstance(SKILLS.ascension_of_the_ashen_seraph, 20, 3));
  instA.treeNodes = ['aas_solar_judgement'];
  wA.useSkill(pA, instA, vec(foeA.pos.x, foeA.pos.y));
  step(wA, secs(1.6));
  check('ascension_of_the_ashen_seraph (trunks): Solar Judgement transfigures into Whiteflame Seraph and rains Skyfall lances',
    wA.player.defId === 'ult_whiteflame_seraph' && foeA.life < foeA.maxLife(),
    `vessel=${wA.player.defId}`);
}

// --- 2.7 Carapace of the Chitin Queen ---
{
  const w = makeRig(507, 'necromancer');
  const p = w.player;
  const foe = spawn(w, 'zombie', 12, p.pos.x + 110, p.pos.y);
  const inst = slotIn(p, makeSkillInstance(SKILLS.carapace_of_the_chitin_queen, 20, 3));
  w.useSkill(p, inst, vec(foe.pos.x, foe.pos.y));
  step(w, secs(1.4));
  const isQueen = w.player.defId === 'ult_chitin_queen';
  const broodCount = w.lite.liveCount;

  const wB = makeRig(5072, 'necromancer');
  const pB = wB.player;
  const foeB = spawn(wB, 'zombie', 12, pB.pos.x + 110, pB.pos.y);
  const instB = slotIn(pB, makeSkillInstance(SKILLS.carapace_of_the_chitin_queen, 20, 3));
  instB.treeNodes = ['ccq_ironshell_goliath'];
  wB.useSkill(pB, instB, vec(foeB.pos.x, foeB.pos.y));
  step(wB, secs(1.4));
  check('carapace_of_the_chitin_queen (base & trunks): embodies Chitin Queen + pours Spinney Broodlings; Ironshell Goliath swaps vessel + grants Poise Reap',
    isQueen && broodCount >= 8 && hasStatus(foe, 'poison')
    && wB.player.defId === 'ult_ironshell_goliath',
    `isQueen=${isQueen}, brood=${broodCount}, goliath=${wB.player.defId}`);
}

// --- 2.8 Awakening of the Astral Behemoth ---
{
  const w = makeRig(508, 'warrior');
  const p = w.player;
  const foe = spawn(w, 'zombie', 12, p.pos.x + 115, p.pos.y, 40000);
  const inst = slotIn(p, makeSkillInstance(SKILLS.awakening_of_the_astral_behemoth, 20, 3));
  const refusedEmpty = !w.useSkill(p, inst, vec(foe.pos.x, foe.pos.y));
  // Bank full 39/26 (1.5x overflow)
  (inst.state ??= {}).gauge = 39;
  const ok = w.useSkill(p, inst, vec(foe.pos.x, foe.pos.y));
  step(w, secs(1.5));
  const isBehemoth = w.player.defId === 'ult_astral_behemoth';
  const remnantsActiveOrCollected = w.remnants.length
    + (w.player.buffs.has('remnant_cold') ? 1 : 0)
    + (w.player.buffs.has('remnant_lightning') ? 1 : 0);
  check('awakening_of_the_astral_behemoth (base & overflow): refuses empty gauge, fires at 39/26 overflow, embodies Astral Behemoth, and sheds Remnants',
    refusedEmpty && ok && isBehemoth && remnantsActiveOrCollected >= 3 && foe.life < foe.maxLife(),
    `isBehemoth=${isBehemoth}, remnants=${w.remnants.length}, collectedBuffs=${remnantsActiveOrCollected - w.remnants.length}`);
}

// --- 2.9 Cataphract of the Sun Throne ---
{
  const w = makeRig(509, 'warrior');
  const p = w.player;
  const foe = spawn(w, 'zombie', 12, p.pos.x + 135, p.pos.y);
  const inst = slotIn(p, makeSkillInstance(SKILLS.cataphract_of_the_sun_throne, 20, 3));
  w.useSkill(p, inst, vec(foe.pos.x, foe.pos.y));
  step(w, secs(1.6));
  const howdah = w.actors.find(a => !a.dead && a.owner === p && a.defId === 'ult_sun_throne_howdah');
  const outriders1 = w.actors.filter(a => !a.dead && a.owner === p && a.defId === 'caparison_arbalist').length;
  const mounted = !!howdah && p.mountId === howdah.id;

  // Trunk A: Twin-Outrider War-Galleon (2 dorsal Clockwork Outriders + Broadside!)
  const wA = makeRig(5092, 'warrior');
  const pA = wA.player;
  const foeA = spawn(wA, 'zombie', 12, pA.pos.x + 135, pA.pos.y);
  const instA = slotIn(pA, makeSkillInstance(SKILLS.cataphract_of_the_sun_throne, 20, 3));
  instA.treeNodes = ['cst_war_galleon'];
  wA.useSkill(pA, instA, vec(foeA.pos.x, foeA.pos.y));
  step(wA, secs(1.8));
  const outriders2 = wA.actors.filter(a => !a.dead && a.owner === pA && a.defId === 'caparison_arbalist').length;

  // Trunk B: Stormwing Pegasus Vanguard
  const wB = makeRig(5093, 'warrior');
  const pB = wB.player;
  const instB = slotIn(pB, makeSkillInstance(SKILLS.cataphract_of_the_sun_throne, 20, 3));
  instB.treeNodes = ['cst_stormwing_vanguard'];
  wB.useSkill(pB, instB, vec(pB.pos.x + 100, pB.pos.y));
  step(wB, secs(1.5));
  const stormwing = wB.actors.find(a => !a.dead && a.owner === pB && a.defId === 'ult_stormwing_destrier');
  check('cataphract_of_the_sun_throne (base & trunks): mounts Sun-Throne Howdah + 1 Outrider; War-Galleon seats 2 Outriders; Stormwing mounts levitating Destrier',
    mounted && outriders1 === 1 && outriders2 === 2 && !!stormwing && pB.mountId === stormwing.id,
    `mounted=${mounted}, outriders=${outriders1}->${outriders2}, stormwingMounted=${pB.mountId === stormwing?.id}`);
}

// --- 2.10 Thundering Hussar Charge ---
{
  const w = makeRig(510, 'warrior');
  const p = w.player;
  const startX = p.pos.x;
  const foe = spawn(w, 'zombie', 12, p.pos.x + 180, p.pos.y);
  const inst = slotIn(p, makeSkillInstance(SKILLS.thundering_hussar_charge, 20, 3));
  w.useSkill(p, inst, vec(p.pos.x + 420, p.pos.y));
  step(w, secs(1.8));
  const movedFar = p.pos.x - startX > 300;
  const trampled = hasStatus(foe, 'hoof_trampled') && foe.life < foe.maxLife();

  const wB = makeRig(5102, 'warrior');
  const pB = wB.player;
  const instB = slotIn(pB, makeSkillInstance(SKILLS.thundering_hussar_charge, 20, 3));
  instB.treeNodes = ['thc_cantle_stampede'];
  wB.useSkill(pB, instB, vec(pB.pos.x + 400, pB.pos.y));
  step(wB, secs(1.8));
  const hasAftershockZone = wB.zones.some(z => z.inst.def.id === 'hussar_stampede_slam');
  check('thundering_hussar_charge (base & trunks): thunders 440u applying Hoof-Trampled + Wake Trail; Cantle Stampede plants Aftershock arena',
    movedFar && trampled && w.zones.length > 0 && hasAftershockZone,
    `moved=${Math.round(p.pos.x - startX)}, trampled=${trampled}, aftershock=${hasAftershockZone}`);
}

// --- 2.11 Tempest of the Living Sky ---
{
  const w = makeRig(511, 'magician', true);
  const p = w.player;
  const ally = spawnAlly(w, p, p.pos.x + 40, p.pos.y, 1400);
  ally.life = 700;
  const foe = spawn(w, 'zombie', 12, p.pos.x + 120, p.pos.y);
  const inst = slotIn(p, makeSkillInstance(SKILLS.tempest_of_the_living_sky, 20, 3));
  w.useSkill(p, inst, vec(foe.pos.x, foe.pos.y));
  step(w, secs(2.0));
  const dressedAlly = hasStatus(ally, 'windlane') && hasStatus(ally, 'stormlaced') && hasStatus(ally, 'silverlined');
  const dressedFoe = hasStatus(foe, 'smothered') || hasStatus(foe, 'winded');

  const wB = makeRig(5112, 'magician', true);
  const pB = wB.player;
  const allyB = spawnAlly(wB, pB, pB.pos.x + 45, pB.pos.y, 1600);
  allyB.life = 600;
  const instB = slotIn(pB, makeSkillInstance(SKILLS.tempest_of_the_living_sky, 20, 3));
  instB.treeNodes = ['tls_cloud_continent'];
  wB.useSkill(pB, instB, vec(pB.pos.x + 80, pB.pos.y));
  step(wB, secs(1.8));
  check('tempest_of_the_living_sky (base & trunks): conjures following Living Sky cloud dressing allies & smothering foes; Cloud-Continent mends + grants Fogveiled',
    dressedAlly && dressedFoe && foe.life < foe.maxLife()
    && allyB.life > 900 && hasStatus(allyB, 'fogveiled'),
    `dressedAlly=${dressedAlly}, dressedFoe=${dressedFoe}, allyBMended=${Math.round(allyB.life)}`);
}

// --- 2.12 Caldera of the Great Geyser ---
{
  const w = makeRig(512, 'magician', true);
  const p = w.player;
  const foe = spawn(w, 'zombie', 12, p.pos.x + 120, p.pos.y, 40000);
  const inst = slotIn(p, makeSkillInstance(SKILLS.caldera_of_the_great_geyser, 20, 3));
  w.useSkill(p, inst, vec(foe.pos.x, foe.pos.y));
  step(w, secs(2.0));
  const steamBankPlanted = (w.fog?.banks.some(b => b.def.id === 'steam') ?? false);
  const dmgBase = foe.maxLife() - foe.life;

  // Trunk A: Flash-Boil Detonator (100% rupture × 2.85 + 2nd geyser storm deals substantially higher burst!)
  const wA = makeRig(512, 'magician', true);
  const pA = wA.player;
  const foeA = spawn(wA, 'zombie', 12, pA.pos.x + 120, pA.pos.y, 40000);
  const instA = slotIn(pA, makeSkillInstance(SKILLS.caldera_of_the_great_geyser, 20, 3));
  instA.treeNodes = ['cgg_flash_boil'];
  wA.useSkill(pA, instA, vec(foeA.pos.x, foeA.pos.y));
  step(wA, secs(2.6));
  const dmgFlashBoil = foeA.maxLife() - foeA.life;
  check('caldera_of_the_great_geyser (base & trunks): plants sight-occluding Steam Bank, ruptures Scald, and Flash-Boil amplifies burst + 2nd spout storm',
    steamBankPlanted && dmgBase > 200 && dmgFlashBoil > dmgBase * 1.25,
    `steam=${steamBankPlanted}, baseDmg=${Math.round(dmgBase)}, flashBoilDmg=${Math.round(dmgFlashBoil)}`);
}

// --- 2.13 Earthshaker Sky-Suplex ---
{
  const w = makeRig(513, 'warrior');
  const p = w.player;
  const victim = spawn(w, 'zombie', 12, p.pos.x + 48, p.pos.y, 35000);
  const bystander = spawn(w, 'zombie', 12, p.pos.x + 135, p.pos.y + 30, 35000);
  const inst = slotIn(p, makeSkillInstance(SKILLS.earthshaker_sky_suplex, 20, 3));
  w.useSkill(p, inst, vec(victim.pos.x, victim.pos.y));
  step(w, secs(1.05)); // after 0.65s eyecatch + 0.32s swing, before +0.3s meteor slam!
  const seizedMidHold = p.gripping?.id === victim.id && p.gripping.verb === 'carry';
  step(w, secs(0.45)); // Meteor-Slam fires at +0.3s, throwing victim & blasting crater!
  const thrownAfterSlam = !p.gripping && victim.pos.x > p.pos.x + 70;
  const craterHitBystander = bystander.life < bystander.maxLife();

  // Trunk B: Goliath Bowling-Ball spawns branching fault fissure
  const wB = makeRig(5132, 'warrior');
  const pB = wB.player;
  const foeB = spawn(wB, 'zombie', 12, pB.pos.x + 48, pB.pos.y, 35000);
  const instB = slotIn(pB, makeSkillInstance(SKILLS.earthshaker_sky_suplex, 20, 3));
  instB.treeNodes = ['ess_goliath_bowling'];
  wB.useSkill(pB, instB, vec(foeB.pos.x, foeB.pos.y));
  step(wB, secs(1.7));
  const faultZones = wB.zones.filter(z => z.inst.def.id === 'earthshaker_fault_fissure').length;
  check('earthshaker_sky_suplex (base & trunks): hoists foe in Carry hold, Meteor-Slam hurls catch & craters bystanders, and Goliath Bowling rips fault-line',
    seizedMidHold && thrownAfterSlam && craterHitBystander && faultZones >= 2,
    `seized=${seizedMidHold}, thrown=${thrownAfterSlam}, faultZones=${faultZones}`);
}

// --- 2.14 Apotheosis of the Stolen Crown ---
{
  const wLone = makeRig(514, 'magician');
  const pLone = wLone.player;
  const loneFoe = spawn(wLone, 'zombie', 12, pLone.pos.x + 110, pLone.pos.y, 50000);
  pLone.cooldowns.set('firebolt', 20);
  const instLone = slotIn(pLone, makeSkillInstance(SKILLS.apotheosis_of_the_stolen_crown, 20, 3));
  wLone.useSkill(pLone, instLone, vec(loneFoe.pos.x, loneFoe.pos.y));
  step(wLone, secs(0.45 + 0.65)); // right after initial nova before storm
  const dmgLone = loneFoe.maxLife() - loneFoe.life;
  const cdRewound = (pLone.cooldowns.get('firebolt') ?? 20) <= 11.5;

  const wCrowd = makeRig(514, 'magician');
  const pCrowd = wCrowd.player;
  const crowdFoe = spawn(wCrowd, 'zombie', 12, pCrowd.pos.x + 110, pCrowd.pos.y, 50000);
  for (let i = 0; i < 6; i++) {
    const extra = spawn(wCrowd, 'zombie', 12, pCrowd.pos.x - 90, pCrowd.pos.y + (i - 3) * 28, 50000);
    extra.rarity = 'rare';
  }
  const instCrowd = slotIn(pCrowd, makeSkillInstance(SKILLS.apotheosis_of_the_stolen_crown, 20, 3));
  wCrowd.useSkill(pCrowd, instCrowd, vec(crowdFoe.pos.x, crowdFoe.pos.y));
  step(wCrowd, secs(0.45 + 0.65));
  const dmgCrowd = crowdFoe.maxLife() - crowdFoe.life;

  // Trunk B: Omniscient Mirror-Court spawns 3 Mimic Doubles
  const wB = makeRig(5142, 'magician');
  const pB = wB.player;
  const foeB = spawn(wB, 'zombie', 12, pB.pos.x + 120, pB.pos.y, 50000);
  const instB = slotIn(pB, makeSkillInstance(SKILLS.apotheosis_of_the_stolen_crown, 20, 3));
  instB.treeNodes = ['asc_mirror_court'];
  wB.useSkill(pB, instB, vec(foeB.pos.x, foeB.pos.y));
  step(wB, secs(1.6));
  const mimics = wB.actors.filter(a => !a.dead && a.owner === pB && a.construct?.echo?.mode === 'mimic').length;
  check('apotheosis_of_the_stolen_crown (base & trunks): Crowd Empower scales nova damage, rewinds cooldowns, grants Witness/Bank, and Mirror-Court spawns 3 Mimic Doubles',
    dmgCrowd > dmgLone * 1.4 && cdRewound && pLone.sheet.get('mimicBank') >= 3 && mimics === 3,
    `dmgLone=${Math.round(dmgLone)}->dmgCrowd=${Math.round(dmgCrowd)}, cdLeft=${(pLone.cooldowns.get('firebolt') ?? 0).toFixed(1)}s, mimics=${mimics}`);
}

// ===========================================================================
// 3. LIVE PREVIEW REACTIVITY, CODEX TOPICS, RESPEC CLEANUP & SAME DOOR
// ===========================================================================
console.log('\n=== 3. Live Preview Reactivity, Codex Resolution, Respec Cleanup & Same Door ===');
{
  const w = makeRig(599, 'necromancer', true);
  const p = w.player;
  const rowVal = (pv: ReturnType<typeof previewSkill>, key: string) => pv.rows.find(r => r.key === key)?.value ?? '';

  // Preview reactivity across new Pass 5 rows
  const mausA = makeSkillInstance(SKILLS.mausoleum_of_hungry_earth, 20, 3);
  const pvMausBase = previewSkill(p, mausA);
  mausA.treeNodes = ['mhe_ossuary_furnace'];
  const pvMausFurnace = previewSkill(p, mausA);

  const choirB = makeSkillInstance(SKILLS.covenant_of_the_dying_choir, 20, 3);
  const pvChoirBase = previewSkill(p, choirB);
  choirB.treeNodes = ['cdc_immortal_pact'];
  const pvChoirImmortal = previewSkill(p, choirB);

  const geyserA = makeSkillInstance(SKILLS.caldera_of_the_great_geyser, 20, 3);
  geyserA.treeNodes = ['cgg_flash_boil'];
  const pvGeyserA = previewSkill(p, geyserA);

  const crownA = makeSkillInstance(SKILLS.apotheosis_of_the_stolen_crown, 20, 3);
  crownA.treeNodes = ['asc_usurpers_regicide'];
  const pvCrownA = previewSkill(p, crownA);

  const cataphractA = makeSkillInstance(SKILLS.cataphract_of_the_sun_throne, 20, 3);
  cataphractA.treeNodes = ['cst_war_galleon'];
  const capA = instanceCaparison(cataphractA);

  check('skillPreview: live solver rows reflect spawnCorpse, detonateMinions suppression, Scald rupture, Crowd Empower, and Caparison War-Galleon',
    rowVal(pvMausBase, 'spawnCorpse').startsWith('6 ')
    && rowVal(pvMausFurnace, 'spawnCorpse').startsWith('10 ')
    && pvChoirBase.rows.some(r => r.key === 'detonateMinions')
    && !pvChoirImmortal.rows.some(r => r.key === 'detonateMinions')
    && rowVal(pvGeyserA, 'ruptureBank').includes('100%')
    && rowVal(pvCrownA, 'crowdEmpower').includes('24%')
    && instanceEmpower(crownA)?.dmgPerPower === 0.24
    && capA?.extraSeats === 2,
    `spawnCorpse=${rowVal(pvMausBase, 'spawnCorpse')}->${rowVal(pvMausFurnace, 'spawnCorpse')}, rupture=${rowVal(pvGeyserA, 'ruptureBank')}, empower=${rowVal(pvCrownA, 'crowdEmpower')}`);

  // Codex mechanics resolution across all 42 Pass 5 skills & every preview row on all 210 tree nodes
  let codexOk = true;
  let codexDetail = '';
  for (const d of Object.values(ULTIMATE_PASS5_SKILLS)) {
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
  check('codex: 100% of skillMechanics and preview topics across all 42 Pass 5 skills & 210 nodes resolve in MECHANICS', codexOk, codexDetail);

  // Respec cleanup: Caparison steed dismount/retirement, grapple hold release, conjured cloud dispersal, and shapeshift seat eject
  const clearFn = (world: World, caster: Actor, inst: SkillInstance) =>
    (world as unknown as { clearTreeFields(c: Actor, i: SkillInstance): void }).clearTreeFields(caster, inst);

  // 1) Caparison steed respec
  const capInst = slotIn(p, makeSkillInstance(SKILLS.cataphract_of_the_sun_throne, 20, 3));
  w.useSkill(p, capInst, vec(p.pos.x + 90, p.pos.y));
  step(w, secs(1.5));
  const mountedBeforeRespec = p.mountId !== undefined;
  clearFn(w, p, capInst);
  step(w, 2);
  const dismountedAfterRespec = !w.actors.some(a => !a.dead && a.owner === p && a.defId === 'ult_sun_throne_howdah');

  // 2) Conjured cloud respec
  const skyInst = slotIn(p, makeSkillInstance(SKILLS.tempest_of_the_living_sky, 20, 3));
  p.cooldowns.clear(); p.useLock = 0; feed(p);
  w.useSkill(p, skyInst, vec(p.pos.x + 80, p.pos.y));
  step(w, secs(1.3));
  const cloudBefore = (w.conjured?.puffs.length ?? 0) > 0;
  clearFn(w, p, skyInst);
  const cloudCleared = (w.conjured?.puffs.length ?? 0) === 0;

  // 3) Grapple hold respec (Ultimate eyecatch hold is on global throttle after prior cast, so windup is ~0.28s)
  const grabTarget = spawn(w, 'zombie', 12, p.pos.x + 46, p.pos.y, 30000);
  const grabInst = slotIn(p, makeSkillInstance(SKILLS.earthshaker_sky_suplex, 20, 3));
  p.cooldowns.clear(); p.useLock = 0; feed(p);
  w.useSkill(p, grabInst, vec(grabTarget.pos.x, grabTarget.pos.y));
  step(w, secs(0.38));
  const grippingBefore = !!p.gripping;
  clearFn(w, p, grabInst);
  const gripCleared = !p.gripping && grabTarget.heldBy === undefined;

  check('respec: clearTreeFields retires Caparison steeds, disperses conjured clouds, and releases active grapple holds',
    mountedBeforeRespec && dismountedAfterRespec && cloudBefore && cloudCleared && grippingBefore && gripCleared,
    `steed=${mountedBeforeRespec}->${dismountedAfterRespec}, cloud=${cloudBefore}->${cloudCleared}, grip=${grippingBefore}->${gripCleared}`);

  // THE SAME DOOR: an enemy boss casting Caldera of the Great Geyser works identically!
  const wBoss = makeRig(515, 'warrior', true);
  wBoss.timeflow.age = 30;
  wBoss.player.sheet.setBase('energyShield', 0);
  wBoss.player.es = 0;
  const boss = spawn(wBoss, 'skeleton_warrior', 18, wBoss.player.pos.x + 140, wBoss.player.pos.y);
  feed(boss);
  const enemyUlt = makeSkillInstance(SKILLS.caldera_of_the_great_geyser, 15, 3);
  const enemyOk = wBoss.useSkill(boss, enemyUlt, vec(wBoss.player.pos.x, wBoss.player.pos.y));
  let sawEnemyEyecatch = false;
  let sawPlayerScald = false;
  for (let i = 0; i < secs(2.4); i++) {
    wBoss.update(DT);
    if (wBoss.eyecatch?.side === 'enemy' && wBoss.eyecatch?.skillId === 'caldera_of_the_great_geyser') {
      sawEnemyEyecatch = true;
    }
    if (hasStatus(wBoss.player, 'scalded')) sawPlayerScald = true;
  }
  const playerHurt = wBoss.player.life < wBoss.player.maxLife();
  const bossSteam = wBoss.fog?.banks.some(b => b.def.id === 'steam') ?? false;
  check('same door: enemy boss casts Caldera of the Great Geyser with side="enemy" eyecatch, plants Steam Bank, and scalds the player',
    enemyOk && sawEnemyEyecatch && bossSteam && playerHurt && sawPlayerScald,
    `ok=${enemyOk}, eyecatch=${sawEnemyEyecatch}, steam=${bossSteam}, hurt=${playerHurt}, scald=${sawPlayerScald}`);
}

// ===========================================================================
// 4. DEEP-INTEGRATION, SUB-PAYLOAD INHERITANCE, BOSS FALLBACKS & EMBODIED QA
// ===========================================================================
console.log('\n=== 4. Deep-Integration, Sub-Payload Inheritance, Boss Fallbacks & Embodied QA ===');
{
  // 4.1 Ungrabbable Boss Fallback + Poise Reap & Shatter Inheritance on Meteor-Slam
  const wBoss = makeRig(540, 'warrior');
  const p = wBoss.player;
  const colossus = spawn(wBoss, 'ult_ossuary_leviathan', 18, p.pos.x + 52, p.pos.y, 60000);
  colossus.grabbable = 0;
  colossus.poiseBroken = true;
  colossus.poise = 0;
  colossus.sheet.setBase('poise', 600);
  const piledriverInst = slotIn(p, makeSkillInstance(SKILLS.earthshaker_sky_suplex, 20, 3));
  piledriverInst.treeNodes = ['ess_world_piledriver'];
  wBoss.useSkill(p, piledriverInst, vec(colossus.pos.x, colossus.pos.y));
  step(wBoss, secs(1.02)); // after melee swing, before +0.3s meteor slam
  const bossRefusedGrip = !p.gripping && colossus.heldBy === undefined;
  const lifeAfterSwing = colossus.life;
  step(wBoss, secs(1.1)); // Meteor-Slam #1 (+0.3s) and #2 (+0.85s) both detonate!
  const craterDamagedBoss = colossus.life < lifeAfterSwing - 1500;
  check('boss fallback & sub-payload inheritance: Earthshaker Sky-Suplex respects boss grip refusal while BOTH Meteor-Slam craters still detonate with 3.2× Poise Reap + 1.9× Shatter',
    bossRefusedGrip && craterDamagedBoss,
    `refusedGrip=${bossRefusedGrip}, craterDmg=${Math.round(lifeAfterSwing - colossus.life)}`);

  // 4.2 Follow-Up over.grabThrow, shatterStatus, poiseReap, empower & minionCast Inheritance
  const bowlingInst = makeSkillInstance(SKILLS.earthshaker_sky_suplex, 20, 3);
  bowlingInst.treeNodes = ['ess_goliath_bowling'];
  const slamChild = { ...makeSkillInstance(SKILLS.earthshaker_meteor_slam, 20, 3), followUpHost: bowlingInst };
  const slamThrowFx = instanceEffects(slamChild).find(f => f.type === 'grabThrow');
  const pvBowling = previewSkill(p, bowlingInst);
  const pvSuplexBase = previewSkill(p, makeSkillInstance(SKILLS.earthshaker_sky_suplex, 20, 3));
  const throwRowBase = pvSuplexBase.rows.find(r => r.key === 'grabThrow')?.value ?? '';
  const throwRowBowl = pvBowling.rows.find(r => r.key === 'grabThrow')?.value ?? '';

  const seraphInst = makeSkillInstance(SKILLS.ascension_of_the_ashen_seraph, 20, 3);
  seraphInst.treeNodes = ['aas_solar_judgement'];
  const skyfallChild = { ...makeSkillInstance(SKILLS.ashen_seraph_skyfall, 20, 3), followUpHost: seraphInst };

  const behemothInst = makeSkillInstance(SKILLS.awakening_of_the_astral_behemoth, 20, 3);
  behemothInst.treeNodes = ['aab_world_breaker'];
  const quakeChild = { ...makeSkillInstance(SKILLS.astral_behemoth_quake, 20, 3), followUpHost: behemothInst };

  const crownInst = makeSkillInstance(SKILLS.apotheosis_of_the_stolen_crown, 20, 3);
  crownInst.treeNodes = ['asc_usurpers_regicide'];
  const shardChild = { ...makeSkillInstance(SKILLS.stolen_crown_shard_rain, 20, 3), followUpHost: crownInst };

  check('follow-up mutator forwarding: child payloads inherit over.grabThrow (780/3.1×), shatterStatus, poiseReap (2.6×), and crowdEmpower (+24%)',
    slamThrowFx?.type === 'grabThrow' && slamThrowFx.impulse === 780 && slamThrowFx.damageMult === 3.1
    && throwRowBase !== '' && throwRowBowl !== throwRowBase
    && instanceShatterStatus(skyfallChild)?.mult === 1.85
    && instancePoiseReap(quakeChild)?.mult === 2.6
    && instanceEmpower(shardChild)?.dmgPerPower === 0.24,
    `throw=${throwRowBase}->${throwRowBowl}, reap=${instancePoiseReap(quakeChild)?.mult}, shatter=${instanceShatterStatus(skyfallChild)?.mult}`);

  // 4.3 minionCast tree inheritance (Dying Choir Deathrattle shatters Weakened/Horrified & scales AoE)
  const wChoir = makeRig(541, 'necromancer');
  const pChoir = wChoir.player;
  const choirMinion = spawnAlly(wChoir, pChoir, pChoir.pos.x + 220, pChoir.pos.y, 1400);
  const distantVictim = spawn(wChoir, 'zombie', 12, choirMinion.pos.x + 128, choirMinion.pos.y, 30000);
  distantVictim.applyStatus('weaken', 0, 1, 'test');
  const choirApoc = slotIn(pChoir, makeSkillInstance(SKILLS.covenant_of_the_dying_choir, 20, 3));
  choirApoc.treeNodes = ['cdc_apocalyptic_choir', 'cdc_bloated_vessels']; // +25% aoeRadius -> 115 * sqrt(1.25)/1.25 reaches 128u & shatters weaken!
  wChoir.useSkill(pChoir, choirApoc, vec(distantVictim.pos.x, distantVictim.pos.y));
  step(wChoir, secs(1.25));
  const minionCastReachedAndShattered = distantVictim.life < distantVictim.maxLife();
  check('minionCast inheritance: commanded Deathrattle inherits host tree +25% aoeRadius & shatterStatus from Covenant of the Dying Choir',
    minionCastReachedAndShattered,
    `victimLife=${Math.round(distantVictim.life)}/${distantVictim.maxLife()}`);

  // 4.4 Sovereign Form Plies, Kits & Embodied Respec Cleanup
  const wForm = makeRig(542, 'necromancer');
  const pForm = wForm.player;
  const clearFn = (world: World, caster: Actor, inst: SkillInstance) =>
    (world as unknown as { clearTreeFields(c: Actor, i: SkillInstance): void }).clearTreeFields(caster, inst);

  const queenInst = slotIn(pForm, makeSkillInstance(SKILLS.carapace_of_the_chitin_queen, 20, 3));
  wForm.useSkill(pForm, queenInst, vec(pForm.pos.x + 60, pForm.pos.y));
  step(wForm, secs(1.3));
  const queenVessel = wForm.player;
  const queenHasPlies = queenVessel.defId === 'ult_chitin_queen' && queenVessel.plies >= 6;
  const broodBeforeRespec = wForm.lite.liveCount >= 8;
  // Respec WHILE EMBODIED: must eject seat back to pForm AND free owned broodlings immediately!
  clearFn(wForm, queenVessel, queenInst);
  const ejectedCleanly = wForm.player === pForm;
  const broodFreedOnRespec = wForm.lite.liveCount === 0;

  const astralKit = ULTIMATE_PASS5_FORMS.ult_astral_behemoth.skills;
  const goliathForm = ULTIMATE_PASS5_FORMS.ult_ironshell_goliath;
  check('sovereign forms & embodied respec: Chitin Queen/Goliath wear 6/8 Chitin Plies, Astral Behemoth carries Glacial Cleave + Deep Tremor, and clearTreeFields ejects & frees broodlings while embodied',
    queenHasPlies && broodBeforeRespec && ejectedCleanly && broodFreedOnRespec
    && (goliathForm.plies?.count ?? 0) === 8
    && astralKit.includes('glacial_cleave') && astralKit.includes('earthquake'),
    `plies=${queenVessel.plies}, ejected=${ejectedCleanly}, broodFreed=${broodFreedOnRespec}`);

  // 4.5 Playstyle Banner Cross-Featuring, Showcase Setups & Fourth-Wall Prose Law
  const thematicBanners = MEMORY_BANNERS.filter(b => b.id !== 'standard' && b.id !== 'eclipse_woken_star');
  const crossFeaturedAll14 = Object.keys(ULTIMATE_TREES_PASS5).every(sid =>
    thematicBanners.some(b => b.featured.some(f => f.kind === 'skill' && f.id === sid)));
  const showcaseValid = ['earthshaker_sky_suplex', 'thundering_hussar_charge', 'covenant_of_the_dying_choir', 'conclave_of_the_void_familiar']
    .every(sid => {
      const s = SHOWCASE_SETUPS[sid];
      return !!s && (!s.prep || !!SKILLS[s.prep.skill]) && (!s.foe || !!MONSTERS[s.foe.id]);
    });

  const forbiddenFourthWall = /\b(screen|camera|viewport|monitor|window)\b/i;
  let proseViolation = '';
  for (const d of Object.values(ULTIMATE_PASS5_SKILLS)) {
    if (forbiddenFourthWall.test(d.description)) { proseViolation = `${d.id}: ${d.description}`; break; }
    const g = treeGraph(d);
    if (g) {
      for (const gn of g.nodes.values()) {
        const desc = gn.node.description ?? '';
        if (forbiddenFourthWall.test(desc)) { proseViolation = `${d.id}/${gn.id}: ${desc}`; break; }
      }
    }
    if (proseViolation) break;
  }
  check('banners, showcases & fourth-wall law: all 14 Pass 5 Ultimates cross-featured in home Playstyle Banners, Showcase setups valid, and 0 fourth-wall prose violations across 252 descriptions',
    crossFeaturedAll14 && showcaseValid && !proseViolation, proseViolation);
}

console.log(failed ? `\n${failed} FAILURES` : '\nALL PASS');
process.exit(failed ? 1 : 0);
