// ---------------------------------------------------------------------------
// ONE-OFF PROBE — ULTIMATE ARTS PASS 2: MARTIAL, PRECISION & BASTION HOUSES
//
// Verifies end-to-end on the real engine:
//   1. Census, Vault, Banner & Tree Topology:
//      - Zero boot validation warnings on all 26 Pass 2 skills/payloads and
//        all 12 Pass 2 fifteen-node binary mutator trees.
//      - Catalog fields 36 marked Ultimate Arts, all wearing Awakening trees
//        and enrolled in `gem_skills_ultimates` and `eclipse_woken_star`.
//   2. Live Gameplay Execution & Mutator Trunks across all 12 Pass 2 Ultimates:
//      - Citadel of Raised Stone (ring fortress + owner breakable demolition vs Impregnable Keep dome)
//      - Spearhead Phalanx (drag-shove lance + crash followUp + Gore-Train trailZone)
//      - Worldbreaker Anvil (Telluric leap + converge Flux Collapse vs Rail-Gun Expulsion & Singularity Core)
//      - Banner of the Iron Hundred (cleanse + invulnerable volley pylon vs Marching Standard follows)
//      - Moon-Severing Draw (perfect-timing iai dash + sheathing cut + Three-Moon Zanshin + shatterStatus)
//      - Corrida of Crimson Sand (taunting cape decoy + banderilla fan + Estocada vs Solo Estocada)
//      - Eight-Gate Breaker (3-step comboChain super vs 4-step Hurricane vs One-Inch Obliteration null chain)
//      - Crimson Maelstrom (mobile quadratic ramp channel + Unbound Blood-Gale autonomous persist)
//      - Aegis of the Last Bastion (guard Ultimate eyecatch + mana->guard conduit + sanctuary pulse + 360° bash)
//      - Colossus Unbound (360° shellGuard + poiseOvercharge + Granite Monolith Quakestop onDeactivate)
//      - Bastion of Quills (enemy-struck AND owner-struck 16-quill ring + Walking Quill-Shrine follows)
//      - Sanguine Covenant (35% life sacrifice + life-seal DR lock + Sanguine Jubilee burst & mend)
//   3. Live Skill Preview Reactivity, Codex Resolution & Monster SAME DOOR Parity.
// Run: npx tsx balance/probe_ultimates_pass2.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { dist, vec } from '../src/core/math';
import type { World } from '../src/engine/world';
import type { Actor } from '../src/engine/actor';
import { ULT_QA } from '../src/engine/ultimates';
import {
  instanceComboChain, instanceDelivery, instanceFollowUps, instanceGuard,
  instancePoiseReap, instanceShatterStatus, makeSkillInstance, type SkillInstance,
} from '../src/engine/skills';
import { treeGraph } from '../src/engine/skilltree';
import { previewSkill } from '../src/engine/skillPreview';
import { mechanicTopic, skillMechanics } from '../src/meta/mechanics';
import { UNLOCK_CATALOG } from '../src/meta/unlocks';
import { SKILLS } from '../src/data/skills';
import { ULTIMATE_PASS2_SKILLS } from '../src/data/ultimatesPass2';
import { ULTIMATE_TREES_PASS2 } from '../src/data/ultimateTreesPass2';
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
  a.sheet.setBase('mana', 1200);
  a.sheet.setBase('life', 2000);
  a.sheet.setBase('poise', 200);
  a.sheet.setBase('accuracy', 9000);
  a.sheet.setBase('strength', 120);
  a.sheet.setBase('dexterity', 120);
  a.sheet.setBase('prowess', 120);
  a.sheet.setBase('fortitude', 120);
  a.sheet.setBase('willpower', 120);
  a.sheet.setBase('charisma', 120);
  a.fillResources();
};
const spawn = (w: World, id: string, lv: number, x: number, y: number, life = 12000): Actor => {
  const m = w.createMonster(id, lv, 'enemy');
  m.pos = vec(x, y);
  m.brain = undefined;
  m.sheet.setBase('life', life);
  m.sheet.setBase('evasion', 0);
  m.sheet.setBase('moveSpeed', 0);
  m.fillResources();
  w.actors.push(m);
  return m;
};

// ------------------------------------------------ 1. Census, Vault & Validation
{
  const warnings: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')); };
  try { validateContent(); } finally { console.warn = origWarn; }
  const pass2Ids = Object.keys(ULTIMATE_PASS2_SKILLS);
  const hitWarnings = warnings.filter(msg => pass2Ids.some(id => msg.includes(id)));
  check('validation: zero boot warnings across all 26 Pass 2 skills/payloads and 12 trees',
    hitWarnings.length === 0, hitWarnings.join(' | '));

  const marked = Object.values(SKILLS).filter(d => d.ultimate);
  const vaultRow = UNLOCK_CATALOG.find(u => u.id === 'gem_skills_ultimates');
  const vaultIds = new Set(vaultRow && 'skillIds' in vaultRow.payload ? vaultRow.payload.skillIds : []);
  check('census: catalog fields 36+ marked Ultimate Arts, all wearing Awakening trees & Vault row',
    marked.length >= 36 && marked.every(d => !!d.tree && vaultIds.has(d.id)),
    `marked=${marked.length}, vault=${vaultIds.size}`);

  for (const id of Object.keys(ULTIMATE_TREES_PASS2)) {
    const def = SKILLS[id];
    const g = def ? treeGraph(def) : undefined;
    check(`tree graph: ${id} has 15 nodes, 2 exclusive limbs, and 4-rank passive`,
      !!g && g.nodes.size === 15 && g.limbs.length === 2
      && [...g.nodes.values()].some(n => n.node.empowermentPassive && n.ranks === 4));
  }
}

// ------------------------------------------------ 2. Citadel of Raised Stone
{
  seedGlobalRandom(201);
  const w = makeSimWorld('warrior', 201);
  w.walk = null; w.doodads = []; w.markDoodadsChanged(); w.actors = [w.player];
  const p = w.player; p.pos = vec(340, 480); feed(p);
  const foe = spawn(w, 'zombie', 10, 480, 480, 15000);

  const inst = makeSkillInstance(SKILLS.citadel_of_raised_stone, 10);
  p.skills[0] = inst;
  w.useSkill(p, inst, vec(480, 480));
  step(w, secs(0.8));
  const walls = w.actors.filter(a => a.owner === p && a.sourceSkillId === 'citadel_of_raised_stone' && !a.dead);
  check('citadel_of_raised_stone: raises 10 breakable stone ring segments and bursts on arrival',
    walls.length === 10 && walls.every(seg => !!seg.construct?.breakable && !!seg.construct?.deathBurst) && foe.life < foe.maxLife(),
    `walls=${walls.length}, foeLife=${foe.life.toFixed(0)}/${foe.maxLife()}`);

  // Owner melee blow demolishes a segment and triggers deathBurst on nearby enemy
  const seg0 = walls[0];
  foe.pos = vec(seg0.pos.x + 28, seg0.pos.y);
  const preBurstLife = foe.life;
  seg0.sheet.setBase('life', 20); seg0.life = 20;
  const heavy = makeSkillInstance(SKILLS.heavy_strike, 15);
  p.pos = vec(seg0.pos.x - 24, seg0.pos.y);
  w.executeSkill(p, heavy, seg0.pos);
  step(w, 4);
  check('citadel_of_raised_stone: owner slam demolishes breakable segment and fires deathBurst',
    seg0.dead && foe.life < preBurstLife, `segDead=${seg0.dead}, foeDelta=${preBurstLife - foe.life}`);

  // Impregnable Keep mutator disables owner demolition and projects deflecting bastion wards
  const keepInst = makeSkillInstance(SKILLS.citadel_of_raised_stone, 10);
  keepInst.treeNodes = ['crs_impregnable_keep'];
  const keepDel = instanceDelivery(keepInst);
  p.cooldowns.clear(); p.useLock = 0; p.casting = null; p.skills[0] = keepInst; feed(p);
  for (const old of walls) old.dead = true;
  p.pos = vec(340, 480);
  w.executeSkill(p, keepInst, vec(480, 480));
  step(w, 4);
  const keepWalls = w.actors.filter(a => a.owner === p && a.sourceSkillId === 'citadel_of_raised_stone' && !a.dead);
  const kSeg = keepWalls[0]!;
  const kSegPreLife = kSeg?.life ?? 0;
  p.pos = vec(kSeg.pos.x - 24, kSeg.pos.y);
  w.executeSkill(p, heavy, kSeg.pos);
  step(w, 2);
  const ownerIgnoredKeep = kSeg.life === kSegPreLife && !kSeg.construct?.breakable;
  // Enemy projectile entering the 68-radius bastion ward reflects 180° onto player ownership
  w.projectiles = [];
  p.pos = vec(300, 480);
  foe.pos = vec(kSeg.pos.x + 105, kSeg.pos.y);
  feed(foe);
  const bolt = makeSkillInstance(SKILLS.firebolt, 5);
  w.executeSkill(foe, bolt, kSeg.pos);
  let reflected = false;
  for (let i = 0; i < secs(0.35); i++) {
    w.update(DT);
    if (w.projectiles.some(pr => pr.caster === p)) { reflected = true; break; }
  }
  check('citadel_of_raised_stone/Impregnable Keep: disables owner demolition (ownerMult 0) and deflects enemy projectiles in runtime',
    keepDel.type === 'construct' && keepDel.domeMode === 'deflect'
    && keepDel.domeRadius === 68 && keepWalls.length === 10 && ownerIgnoredKeep && reflected,
    `keepWalls=${keepWalls.length}, ownerIgnored=${ownerIgnoredKeep}, reflected=${reflected}`);
}

// ------------------------------------------------ 3. Spearhead Phalanx
{
  seedGlobalRandom(202);
  const w = makeSimWorld('warrior', 202);
  w.walk = null; w.doodads = []; w.markDoodadsChanged(); w.actors = [w.player];
  const p = w.player; p.pos = vec(400, 600); feed(p);
  const foe = spawn(w, 'zombie', 10, 520, 600, 20000);

  const inst = makeSkillInstance(SKILLS.spearhead_phalanx, 10);
  inst.treeNodes = ['sp_gore_train'];
  p.skills[0] = inst;
  w.useSkill(p, inst, vec(950, 600));
  step(w, secs(1.0));
  check('spearhead_phalanx/Gore-Train: dashes ~500 distance, drags enemy forward, lays trail zones, and grants Golden Wedge',
    p.pos.x > 820 && foe.pos.x > 620 && w.zones.length > 0 && p.buffs.has('sp_golden_wedge') && foe.life < foe.maxLife(),
    `px=${p.pos.x.toFixed(0)}, fx=${foe.pos.x.toFixed(0)}, zones=${w.zones.length}`);
}

// ------------------------------------------------ 4. Worldbreaker Anvil
{
  seedGlobalRandom(203);
  const w = makeSimWorld('warrior', 203);
  w.walk = null; w.doodads = []; w.markDoodadsChanged(); w.actors = [w.player];
  const p = w.player; p.pos = vec(450, 600); feed(p);
  const foeA = spawn(w, 'zombie', 10, 680, 600, 25000);
  const foeB = spawn(w, 'zombie', 10, 990, 640, 25000);
  foeB.applyStatus('austral_pole', 0, 6, 'qa');

  const inst = makeSkillInstance(SKILLS.worldbreaker_anvil, 10);
  p.skills[0] = inst;
  w.useSkill(p, inst, vec(680, 600));
  step(w, secs(1.12));
  check('worldbreaker_anvil: leaps to crater, flips Boreal->Austral convergence, and pulls polarized foe inward',
    dist(p.pos, vec(680, 600)) < 35 && foeA.life < foeA.maxLife()
    && foeB.pos.x < 980 && foeA.statuses.some(s => s.id === 'austral_pole'),
    `foeBx=${foeB.pos.x.toFixed(1)}, foeALife=${foeA.life.toFixed(0)}`);

  const expelInst = makeSkillInstance(SKILLS.worldbreaker_anvil, 10);
  expelInst.treeNodes = ['wa_rail_expulsion'];
  const coreInst = makeSkillInstance(SKILLS.worldbreaker_anvil, 10);
  coreInst.treeNodes = ['wa_singularity_core'];
  check('worldbreaker_anvil mutators: Rail-Gun Expulsion swaps followUp & Singularity Core adds 2.4x poiseReap',
    instanceFollowUps(expelInst)[0]?.skillId === 'worldbreaker_expel'
    && instancePoiseReap(coreInst)?.mult === 2.4);
}

// ------------------------------------------------ 5. Banner of the Iron Hundred
{
  seedGlobalRandom(204);
  const w = makeSimWorld('warrior', 204);
  w.walk = null; w.doodads = []; w.markDoodadsChanged(); w.actors = [w.player];
  const p = w.player; p.pos = vec(500, 600); feed(p);
  p.applyStatus('bleed', 10, 5, 'qa');
  const foe = spawn(w, 'zombie', 10, 740, 600, 20000);

  const inst = makeSkillInstance(SKILLS.banner_of_the_iron_hundred, 10);
  inst.treeNodes = ['bih_marching_standard'];
  p.skills[0] = inst;
  w.useSkill(p, inst, vec(540, 600));
  step(w, secs(0.6));
  const banner = w.actors.find(a => a.owner === p && a.sourceSkillId === 'banner_of_the_iron_hundred' && !a.dead);
  p.pos = vec(660, 600);
  step(w, secs(1.4));
  check('banner_of_the_iron_hundred/Marching Standard: cleanses bleed, follows moving owner, and fires javelin volleys',
    !p.statuses.some(s => s.id === 'bleed') && !!banner && dist(banner.pos, p.pos) < 120 && foe.life < foe.maxLife(),
    `bannerDist=${banner ? dist(banner.pos, p.pos).toFixed(1) : 'none'}, foeLife=${foe.life.toFixed(0)}`);

  // Last-Stand Redoubt plants a 240-radius projectile-slowing pylon ward
  if (banner) banner.dead = true;
  const redoubtInst = makeSkillInstance(SKILLS.banner_of_the_iron_hundred, 10);
  redoubtInst.treeNodes = ['bih_last_stand_redoubt'];
  p.cooldowns.clear(); p.useLock = 0; p.casting = null; p.skills[0] = redoubtInst; feed(p);
  w.executeSkill(p, redoubtInst, vec(660, 600));
  step(w, 4);
  w.projectiles = [];
  foe.pos = vec(840, 600);
  w.executeSkill(foe, makeSkillInstance(SKILLS.firebolt, 5), vec(660, 600));
  step(w, 6);
  const slowedShot = w.projectiles.find(pr => pr.caster === foe);
  check('banner_of_the_iron_hundred/Last-Stand Redoubt: stalls enemy projectiles inside its 240-radius banner dome',
    !!slowedShot && (slowedShot.stall ?? 1) <= 0.41,
    `stall=${slowedShot?.stall}`);
}

// ------------------------------------------------ 6. Moon-Severing Draw
{
  seedGlobalRandom(205);
  const w = makeSimWorld('rogue', 205);
  w.walk = null; w.doodads = []; w.markDoodadsChanged(); w.actors = [w.player];
  const p = w.player; p.pos = vec(400, 600); feed(p);
  const foe = spawn(w, 'zombie', 10, 580, 600, 30000);

  const inst = makeSkillInstance(SKILLS.moon_severing_draw, 10);
  inst.treeNodes = ['msd_three_moon_zanshin'];
  p.skills[0] = inst;
  w.executeSkill(p, inst, vec(600, 600));
  step(w, secs(0.35));
  const midLife = foe.life;
  step(w, secs(1.4));
  check('moon_severing_draw/Three-Moon Zanshin: phases past foe, bleeds/exposes, and lands 3 delayed sheathing cuts',
    p.pos.x > 750 && p.buffs.has('msd_zanshin_focus')
    && instanceFollowUps(inst).length === 3 && midLife < foe.maxLife() && foe.life < midLife,
    `px=${p.pos.x.toFixed(0)}, mid=${midLife.toFixed(0)}, final=${foe.life.toFixed(0)}`);

  // Flash of the Unseen shatters Bleed/Disarm/Exposed for 1.75x damage
  const flashInst = makeSkillInstance(SKILLS.moon_severing_draw, 10);
  flashInst.treeNodes = ['msd_unseen_flash'];
  check('moon_severing_draw/Flash of the Unseen: configures 1.75x shatterStatus on bleed/disarm/exposed',
    instanceShatterStatus(flashInst)?.mult === 1.75);
}

// ------------------------------------------------ 7. Corrida of Crimson Sand
{
  seedGlobalRandom(206);
  const w = makeSimWorld('rogue', 206);
  w.walk = null; w.doodads = []; w.markDoodadsChanged(); w.actors = [w.player];
  const p = w.player; p.pos = vec(500, 600); feed(p);
  const foe = spawn(w, 'zombie', 10, 650, 600, 30000);

  const inst = makeSkillInstance(SKILLS.corrida_of_crimson_sand, 10);
  p.skills[0] = inst;
  w.useSkill(p, inst, vec(760, 600));
  step(w, secs(0.6));
  const decoy = w.actors.find(a => a.owner === p && a.construct?.kind === 'decoy' && !a.dead);
  const afterFanLife = foe.life;
  step(w, secs(1.8));
  check('corrida_of_crimson_sand: leaves cape decoy, flings taunting banderillas, then lands delayed Estocada',
    !!decoy && foe.statuses.some(s => s.id === 'taunted' || s.id === 'exposed')
    && afterFanLife < foe.maxLife() && foe.life < afterFanLife,
    `decoy=${!!decoy}, afterFan=${afterFanLife.toFixed(0)}, afterEstocada=${foe.life.toFixed(0)}`);
}

// ------------------------------------------------ 8. Eight-Gate Breaker
{
  seedGlobalRandom(207);
  const w = makeSimWorld('warrior', 207);
  w.walk = null; w.doodads = []; w.markDoodadsChanged(); w.actors = [w.player];
  const p = w.player; p.pos = vec(550, 600); feed(p);
  const foe = spawn(w, 'zombie', 10, 660, 600, 40000);

  const inst = makeSkillInstance(SKILLS.eight_gate_breaker, 10);
  p.skills[0] = inst;
  // Press 1: Eight-Gate Breaker (nova clinch + +3 Fury — stamps 60s cooldown on base, yet combo steps stay open!)
  w.useSkill(p, inst, foe.pos);
  step(w, secs(0.5));
  const life1 = foe.life;
  const step2Ready = w.comboQueuedStep(p, inst)?.def.id === 'eight_gate_barrage';
  // Press 2: Pneumatic Barrage (cone sunder/vulnerable — fires straight through base cooldown!)
  w.useSkill(p, inst, foe.pos);
  step(w, secs(0.5));
  const life2 = foe.life;
  const step3Ready = w.comboQueuedStep(p, inst)?.def.id === 'eight_gate_cataclysm';
  // Press 3: Meteor Haymaker (leap finisher, resets chain)
  w.useSkill(p, inst, foe.pos);
  step(w, secs(0.85));
  const life3 = foe.life;
  check('eight_gate_breaker: walks 3-press fighting-game super chain (clinch -> barrage -> meteor haymaker)',
    step2Ready && step3Ready && w.comboQueuedStep(p, inst) === null
    && life1 < foe.maxLife() && life2 < life1 && life3 < life2,
    `l1=${life1.toFixed(0)}, l2=${life2.toFixed(0)}, l3=${life3.toFixed(0)}`);

  // One-Inch Obliteration sets comboChain to null (single cataclysmic blow)
  const oneInch = makeSkillInstance(SKILLS.eight_gate_breaker, 10);
  oneInch.treeNodes = ['egb_one_inch_obliteration'];
  check('eight_gate_breaker/One-Inch Obliteration: collapses comboChain to null with 3.2x poiseReap',
    instanceComboChain(oneInch) === undefined && instancePoiseReap(oneInch)?.mult === 3.2);
}

// ------------------------------------------------ 9. Crimson Maelstrom
{
  seedGlobalRandom(208);
  const w = makeSimWorld('warrior', 208);
  w.walk = null; w.doodads = []; w.markDoodadsChanged(); w.actors = [w.player];
  const p = w.player; p.pos = vec(550, 600); feed(p);
  p.life = 900;
  const foe = spawn(w, 'zombie', 10, 660, 600, 40000);

  const inst = makeSkillInstance(SKILLS.crimson_maelstrom, 10);
  inst.treeNodes = ['cm_unbound_blood_gale'];
  p.skills[0] = inst;
  w.useSkill(p, inst, foe.pos);
  // Hold channel for 1.0s, then release so Unbound Blood-Gale persists autonomously!
  for (let i = 0; i < secs(1.0); i++) {
    if (p.casting) p.casting.held = true;
    w.update(DT);
  }
  const lifeAtRelease = foe.life;
  const healedDuringSpin = p.life > 900;
  if (p.casting) p.casting.held = false;
  step(w, 4);
  const freeToAct = p.casting === null;
  const afterReleaseLife = foe.life;
  step(w, secs(0.8));
  check('crimson_maelstrom/Unbound Blood-Gale: siphons life while channeling and persists autonomously after release',
    healedDuringSpin && lifeAtRelease < foe.maxLife() && freeToAct && foe.life < afterReleaseLife,
    `pLife=${p.life.toFixed(0)}, release=${afterReleaseLife.toFixed(0)}, postPersist=${foe.life.toFixed(0)}`);
}

// ------------------------------------------------ 10. Aegis of the Last Bastion
{
  seedGlobalRandom(209);
  const w = makeSimWorld('warrior', 209);
  w.walk = null; w.doodads = []; w.markDoodadsChanged(); w.actors = [w.player];
  const p = w.player; p.pos = vec(550, 600); feed(p);
  p.life = 1200;
  const foe = spawn(w, 'zombie', 10, 660, 600, 30000);

  const inst = makeSkillInstance(SKILLS.aegis_of_the_last_bastion, 10);
  p.skills[0] = inst;
  w.eyecatch = null;
  w.useSkill(p, inst, foe.pos);
  const flashedOnRaise = (w.eyecatch as { skillId?: string } | null)?.skillId === 'aegis_of_the_last_bastion';
  for (let i = 0; i < secs(1.2); i++) {
    if (p.casting) p.casting.held = true;
    w.update(DT);
  }
  const pulsedSanctuary = foe.life < foe.maxLife() && p.life > 1200;
  const preBashLife = foe.life;
  if (p.casting) p.casting.held = false;
  step(w, 4);
  check('aegis_of_the_last_bastion: flashes eyecatch on guard raise, pulses mending sanctuary, and bashes 360° on release',
    flashedOnRaise && pulsedSanctuary && foe.life < preBashLife,
    `flashed=${flashedOnRaise}, preBash=${preBashLife.toFixed(0)}, postBash=${foe.life.toFixed(0)}`);

  const domeInst = makeSkillInstance(SKILLS.aegis_of_the_last_bastion, 10);
  domeInst.treeNodes = ['alb_mobile_phalanx_dome'];
  check('aegis_of_the_last_bastion/Mobile Phalanx Dome: widens guard to 360° at 1.0 moveFactor',
    instanceGuard(domeInst)?.arcDeg === 360 && instanceGuard(domeInst)?.moveFactor === 1.0);
}

// ------------------------------------------------ 11. Colossus Unbound
{
  seedGlobalRandom(210);
  const w = makeSimWorld('warrior', 210);
  w.walk = null; w.doodads = []; w.markDoodadsChanged(); w.actors = [w.player];
  const p = w.player; p.pos = vec(550, 600); feed(p);
  const foe = spawn(w, 'zombie', 10, 660, 600, 40000);

  const inst = makeSkillInstance(SKILLS.colossus_unbound, 10);
  inst.treeNodes = ['cu_granite_monolith'];
  p.skills[0] = inst;
  w.useSkill(p, inst, foe.pos);
  step(w, secs(1.5));
  const aura = p.activeAuras.get('colossus_unbound');
  const shellPool = p.shellGuard?.pool ?? 0;
  const shellUp = shellPool >= 600;
  const poiseVal = p.poise;
  const poiseOvercharged = poiseVal > p.maxPoise();
  const auraHurtFoe = foe.life < foe.maxLife();
  const furyHeld = p.charges.get('fury') ?? 0;
  // Advance past expiry so Granite Monolith's Quakestop onDeactivate fires!
  const beforeEnd = foe.life;
  if (aura) aura.remaining = 0.05;
  step(w, 10);
  check('colossus_unbound/Granite Monolith: grants 680 shellGuard, poiseOvercharge, +5 Fury, and Quakestop detonation on end',
    shellUp && poiseOvercharged && furyHeld >= 5
    && auraHurtFoe && foe.life < beforeEnd && foe.statuses.some(s => s.id === 'stun'),
    `shell=${shellPool}, poise=${poiseVal.toFixed(0)}/${p.maxPoise()}, fury=${furyHeld}, endDelta=${(beforeEnd - foe.life).toFixed(0)}`);
}

// ------------------------------------------------ 12. Bastion of Quills
{
  seedGlobalRandom(211);
  const w = makeSimWorld('warrior', 211);
  w.walk = null; w.doodads = []; w.markDoodadsChanged(); w.actors = [w.player];
  const p = w.player; p.pos = vec(550, 600); feed(p);
  const foe = spawn(w, 'zombie', 10, 740, 600, 35000);
  feed(foe);

  const inst = makeSkillInstance(SKILLS.bastion_of_quills, 10);
  p.skills[0] = inst;
  w.useSkill(p, inst, vec(595, 600));
  step(w, secs(1.2));
  const totem = w.actors.find(a => a.owner === p && a.sourceSkillId === 'bastion_of_quills' && !a.dead);
  // 1) Owner melee swing strikes the obelisk surface (`strikeSurfaces`) -> rings 16-quill nova!
  const cleave = makeSkillInstance(SKILLS.cleave, 10);
  w.projectiles = [];
  w.executeSkill(p, cleave, totem!.pos);
  const ownerRungQuills = w.projectiles.length;
  // 2) Wait past 0.35s ICD, then enemy strike against obelisk ALSO rings 16-quill nova!
  step(w, secs(0.5));
  w.projectiles = [];
  const zHit = makeSkillInstance(SKILLS.heavy_strike, 5);
  foe.pos = vec(totem!.pos.x + 28, totem!.pos.y);
  foe.facing = Math.PI;
  w.executeSkill(foe, zHit, totem!.pos);
  const enemyRungQuills = w.projectiles.length;
  check('bastion_of_quills: rings 16-quill piercing ring from BOTH owner melee swings AND enemy hits',
    !!totem && ownerRungQuills >= 16 && enemyRungQuills >= 16,
    `ownerQuills=${ownerRungQuills}, enemyQuills=${enemyRungQuills}`);

  // Hair-Trigger Iron Maiden lowers strike-retaliation ICD to 0.18s in live ringBell
  if (totem) totem.dead = true;
  const maidenInst = makeSkillInstance(SKILLS.bastion_of_quills, 10);
  maidenInst.treeNodes = ['boq_iron_maiden'];
  p.cooldowns.clear(); p.useLock = 0; p.casting = null; p.skills[0] = maidenInst; feed(p);
  w.executeSkill(p, maidenInst, vec(595, 600));
  step(w, 4);
  const maiden = w.actors.find(a => a.owner === p && a.sourceSkillId === 'bastion_of_quills' && !a.dead);
  w.projectiles = [];
  w.executeSkill(p, cleave, maiden!.pos);
  const firstBurst = w.projectiles.length;
  step(w, secs(0.22)); // > 0.18s Iron Maiden ICD, < 0.35s base ICD
  w.projectiles = [];
  w.executeSkill(p, cleave, maiden!.pos);
  const secondBurst = w.projectiles.length;
  check('bastion_of_quills/Hair-Trigger Iron Maiden: rings again after 0.22s (0.18s live ICD override)',
    !!maiden && firstBurst >= 16 && secondBurst >= 16,
    `first=${firstBurst}, secondAt0.22s=${secondBurst}`);
}

// ------------------------------------------------ 13. Sanguine Covenant
{
  seedGlobalRandom(212);
  const w = makeSimWorld('warrior', 212);
  w.walk = null; w.doodads = []; w.markDoodadsChanged(); w.actors = [w.player];
  const p = w.player; p.pos = vec(550, 600); feed(p);
  const foe = spawn(w, 'zombie', 10, 660, 600, 40000);

  const inst = makeSkillInstance(SKILLS.sanguine_covenant, 10);
  inst.treeNodes = ['sc_shared_covenant'];
  p.skills[0] = inst;
  const fullLife = p.life;
  w.useSkill(p, inst, foe.pos);
  step(w, secs(1.2));
  const sealedLife = p.life;
  // Life seal locks life: direct healBy cannot raise p.life while sealed!
  p.healBy(500);
  const stillLocked = Math.abs(p.life - sealedLife) < 1;
  // Let 4.0s Shared Covenant expire -> Sanguine Jubilee bursts enemy AND mends p!
  const preJubileeFoe = foe.life;
  step(w, secs(4.0));
  check('sanguine_covenant/Shared Covenant: pays 35% life, locks life under seal, then detonates Jubilee & heals on expiry',
    sealedLife < fullLife * 0.7 && stillLocked && foe.life < preJubileeFoe && p.life > sealedLife + 300,
    `full=${fullLife.toFixed(0)}, sealed=${sealedLife.toFixed(0)}, postJubilee=${p.life.toFixed(0)}`);
}

// ------------------------------------------------ 14. Preview, Codex & SAME DOOR
{
  const w = makeSimWorld('warrior', 299);
  const p = w.player; feed(p);
  const rowVal = (inst: SkillInstance, key: string) =>
    previewSkill(p, inst).rows.find(r => r.key === key)?.value;

  const egb = makeSkillInstance(SKILLS.eight_gate_breaker, 10);
  const egbBase = rowVal(egb, 'comboChain');
  egb.treeNodes = ['egb_hundred_fist_hurricane'];
  const egbFour = rowVal(egb, 'comboChain');
  egb.treeNodes = ['egb_one_inch_obliteration'];
  const egbNull = rowVal(egb, 'comboChain');
  check('preview: Eight-Gate Breaker combo sequence updates live (3-step -> 4-step -> collapsed null)',
    egbBase?.split(' → ').length === 3 && egbFour?.split(' → ').length === 4 && egbNull === undefined,
    `${egbBase} -> ${egbFour} -> ${String(egbNull)}`);

  const msd = makeSkillInstance(SKILLS.moon_severing_draw, 10);
  const msdBase = rowVal(msd, 'shatterStatus');
  msd.treeNodes = ['msd_unseen_flash'];
  const msdFlash = rowVal(msd, 'shatterStatus');
  check('preview: Moon-Severing Draw status shatter row appears live when Flash of the Unseen is allocated',
    msdBase === undefined && msdFlash?.includes('75%') === true, `${String(msdBase)} -> ${msdFlash}`);

  const alb = makeSkillInstance(SKILLS.aegis_of_the_last_bastion, 10);
  const albNoteBase = previewSkill(p, alb).rows.find(r => r.key === 'guardArtCapacity')?.note;
  const albParryBase = rowVal(alb, 'guardParry');
  const albBashBase = rowVal(alb, 'guardBash');
  alb.treeNodes = ['alb_mobile_phalanx_dome'];
  const albNoteDome = previewSkill(p, alb).rows.find(r => r.key === 'guardArtCapacity')?.note;
  const albPulseDome = rowVal(alb, 'guardPulse');
  alb.treeNodes = ['alb_inverted_vengeance', 'alb_parry_thunder'];
  p.sheet.setSource('probeInvert', [{ stat: 'bashInvert', kind: 'flat', value: 1 }]);
  const albParryThunder = rowVal(alb, 'guardParry');
  const albBashInv = rowVal(alb, 'guardBash');
  p.sheet.removeSource('probeInvert');
  check('preview: Aegis of the Last Bastion guard arc, parry, bash, and sanctuary pulse rows update live',
    albNoteBase === '180° block arc' && albNoteDome === '360° block arc'
    && albParryBase === '3× counter' && albParryThunder === '4× counter'
    && albBashBase?.includes('remaining guard') === true && albBashInv?.includes('absorbed damage') === true
    && albPulseDome?.includes('0.75s') === true,
    `${albParryBase}->${albParryThunder}, ${albBashBase}->${albBashInv}, ${albPulseDome}`);

  const crs = makeSkillInstance(SKILLS.citadel_of_raised_stone, 10);
  const crsRingBase = rowVal(crs, 'constructRing');
  const crsBreakBase = rowVal(crs, 'constructBreakable');
  crs.treeNodes = ['crs_battering_breach', 'crs_dense_ring'];
  const crsRing12 = rowVal(crs, 'constructRing');
  const crsBreak4 = rowVal(crs, 'constructBreakable');
  crs.treeNodes = ['crs_impregnable_keep'];
  const crsKeepBreak = rowVal(crs, 'constructBreakable');
  const crsKeepDome = rowVal(crs, 'constructDome');
  check('preview: Citadel of Raised Stone ring, owner-demolition, and projectile-ward rows update live',
    crsRingBase === '10 segments' && crsRing12 === '12 segments'
    && crsBreakBase?.startsWith('2.5×') === true && crsBreak4?.startsWith('4×') === true
    && crsKeepBreak === undefined && crsKeepDome === 'Deflects enemy projectiles',
    `${crsRingBase}->${crsRing12}, ${crsBreakBase}->${crsBreak4}, keepDome=${crsKeepDome}`);

  const sp = makeSkillInstance(SKILLS.spearhead_phalanx, 10);
  const spDistBase = rowVal(sp, 'dashDistance');
  sp.treeNodes = ['sp_gore_train'];
  const spDistGore = rowVal(sp, 'dashDistance');
  const spTrailGore = rowVal(sp, 'dashTrail');
  sp.treeNodes = ['sp_living_shieldwall'];
  const spDecoyWall = rowVal(sp, 'dashDecoy');
  check('preview: Spearhead Phalanx dash distance, wake trail, and taunting decoy rows update live',
    spDistBase === '360' && spDistGore === '500' && !!spTrailGore && spDecoyWall === '3.5s',
    `${spDistBase}->${spDistGore}, trail=${spTrailGore}, decoy=${spDecoyWall}`);

  const wa = makeSkillInstance(SKILLS.worldbreaker_anvil, 10);
  const waFuBase = previewSkill(p, wa).rows.find(r => r.key.startsWith('followUp_0_'))?.value;
  wa.treeNodes = ['wa_rail_expulsion'];
  const waFuExpel = previewSkill(p, wa).rows.find(r => r.key.startsWith('followUp_0_'))?.value;
  wa.treeNodes = ['wa_singularity_core'];
  const waHalo = rowVal(wa, 'telluricHalo');
  check('preview: Worldbreaker Anvil follow-up payload and Singularity Core Ferric Halo rows update live',
    waFuBase?.includes('Convergence') === true && waFuExpel?.includes('Expulsion') === true && !!waHalo,
    `${waFuBase} -> ${waFuExpel}, halo=${waHalo}`);

  const cm = makeSkillInstance(SKILLS.crimson_maelstrom, 10);
  const cmRampBase = rowVal(cm, 'channelRamp');
  const cmPulseBase = rowVal(cm, 'pulseTime');
  cm.treeNodes = ['cm_blood_iron_cyclone', 'cm_cataclysmic_release'];
  const cmRampCyc = rowVal(cm, 'channelRamp');
  const cmRelCyc = rowVal(cm, 'channelRelease');
  cm.treeNodes = ['cm_unbound_blood_gale', 'cm_blood_frenzy'];
  const cmPersist = rowVal(cm, 'channelPersist');
  const cmPulseFast = rowVal(cm, 'pulseTime');
  check('preview: Crimson Maelstrom ramp, release finale, autonomous persist, and pulse interval rows update live',
    cmRampBase === 'Up to +220% more' && cmRampCyc === 'Up to +260% more'
    && cmRelCyc === 'Up to +340% more' && cmPersist === 'Up to 4.4s'
    && !!cmPulseBase && !!cmPulseFast && cmPulseFast !== cmPulseBase,
    `ramp=${cmRampBase}->${cmRampCyc}, rel=${cmRelCyc}, persist=${cmPersist}, pulse=${cmPulseBase}->${cmPulseFast}`);

  const cu = makeSkillInstance(SKILLS.colossus_unbound, 10);
  const cuShellBase = rowVal(cu, 'auraShellGuard');
  cu.treeNodes = ['cu_granite_monolith'];
  const cuShellMono = rowVal(cu, 'auraShellGuard');
  const cuDeactMono = rowVal(cu, 'auraDeactivate');
  const sc = makeSkillInstance(SKILLS.sanguine_covenant, 10);
  const scSealBase = rowVal(sc, 'auraLifeSeal');
  sc.treeNodes = ['sc_abyssal_martyrdom'];
  const scSealAbyss = rowVal(sc, 'auraLifeSeal');
  check('preview: Colossus Unbound carapace shell / Quakestop and Sanguine Covenant life seal rows update live',
    cuShellBase?.startsWith('340') === true && cuShellMono?.startsWith('680') === true
    && cuDeactMono?.includes('Quakestop') === true
    && scSealBase?.includes('70%') === true && scSealAbyss?.includes('80%') === true,
    `shell=${cuShellBase}->${cuShellMono}, deact=${cuDeactMono}, seal=${scSealBase}->${scSealAbyss}`);

  // Codex resolution across all 36 marked Ultimates (base + every Pass 2 tree node)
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
    const p2Tree = ULTIMATE_TREES_PASS2[def.id];
    if (p2Tree) {
      for (const node of p2Tree.nodes ?? []) {
        inst.treeNodes = [node.id];
        for (const row of previewSkill(p, inst).rows) {
          for (const mk of row.mechanics) {
            if (!mechanicTopic(mk)) badTopics.push(`${def.id}@${node.id}:${row.key}:${mk}`);
          }
        }
        for (const mk of skillMechanics(def, inst)) {
          if (!mechanicTopic(mk)) badTopics.push(`${def.id}@${node.id}:skillMechanics:${mk}`);
        }
      }
    }
  }
  check('codex: 100% of preview and skillMechanics topics across all 36 Ultimates & 180 Pass 2 nodes resolve cleanly',
    badTopics.length === 0, badTopics.join(', '));

  // Tree-allocation / Font cleanup (`pickTreeNode` -> `clearTreeFields`) retires transient state quietly
  {
    const passiveIdOf = (sid: string): string =>
      [...treeGraph(SKILLS[sid])!.nodes.values()].find(n => n.node.empowermentPassive)!.node.id;
    const makeCleanRig = (seed: number) => {
      const wClean = makeSimWorld('warrior', seed);
      wClean.devIgnoreSkillAttributes = true;
      wClean.walk = null; wClean.doodads = []; wClean.markDoodadsChanged(); wClean.actors = [wClean.player];
      const seat = wClean.localSeat;
      const hero = seat.actor; hero.pos = vec(480, 480); feed(hero);
      const dummy = spawn(wClean, 'zombie', 10, 580, 480, 50000);
      const pickInSanctuary = (sid: string): void => {
        const prev = wClean.zone.objective;
        wClean.zone.objective = { kind: 'safe' };
        wClean.pickTreeNode(sid, passiveIdOf(sid), seat);
        wClean.zone.objective = prev;
      };
      return { wClean, seat, hero, dummy, pickInSanctuary };
    };

    // 1) Singularity Core ferricHalo cleared on tree allocation
    {
      const { wClean, seat, hero, dummy, pickInSanctuary } = makeCleanRig(301);
      const waClean = makeSkillInstance(SKILLS.worldbreaker_anvil, 20);
      waClean.treeNodes = ['wa_singularity_core'];
      seat.meta.knownSkills.set(waClean.def.id, waClean);
      hero.skills[0] = waClean;
      wClean.executeSkill(hero, waClean, dummy.pos);
      const hadHalo = !!hero.ferricHalo;
      pickInSanctuary('worldbreaker_anvil');
      check('respec cleanup: allocating node on Worldbreaker Anvil retires active ferricHalo cleanly',
        hadHalo && hero.ferricHalo === undefined);
    }

    // 2) Unbound Blood-Gale autonomous pendingPersists cleared on tree allocation
    {
      const { wClean, seat, hero, dummy, pickInSanctuary } = makeCleanRig(302);
      const cmClean = makeSkillInstance(SKILLS.crimson_maelstrom, 14);
      cmClean.treeNodes = ['cm_unbound_blood_gale'];
      seat.meta.knownSkills.set(cmClean.def.id, cmClean);
      hero.skills[0] = cmClean;
      wClean.useSkill(hero, cmClean, dummy.pos);
      for (let i = 0; i < secs(0.8); i++) {
        if (hero.casting) hero.casting.held = true;
        wClean.update(DT);
      }
      if (hero.casting) hero.casting.held = false;
      step(wClean, 2);
      const hadPersist = wClean.pendingPersists.length > 0;
      pickInSanctuary('crimson_maelstrom');
      check('respec cleanup: allocating node on Crimson Maelstrom retires autonomous pendingPersists whirlwind',
        hadPersist && wClean.pendingPersists.length === 0,
        `hadPersist=${hadPersist}, after=${wClean.pendingPersists.length}, texts=${wClean.texts.map(t => t.text).join('|')}`);
    }

    // 3) Eight-Gate Breaker mid-chain comboCursor cleared on tree allocation
    {
      const { wClean, seat, hero, dummy, pickInSanctuary } = makeCleanRig(303);
      const egbClean = makeSkillInstance(SKILLS.eight_gate_breaker, 14);
      seat.meta.knownSkills.set(egbClean.def.id, egbClean);
      hero.skills[0] = egbClean;
      wClean.useSkill(hero, egbClean, dummy.pos);
      step(wClean, secs(0.45));
      const hadStep2 = wClean.comboQueuedStep(hero, egbClean)?.def.id === 'eight_gate_barrage';
      pickInSanctuary('eight_gate_breaker');
      check('respec cleanup: allocating node on Eight-Gate Breaker resets active comboCursor cleanly',
        hadStep2 && wClean.comboQueuedStep(hero, egbClean) === null && (egbClean.state?.comboIdx ?? 0) === 0,
        `hadStep2=${hadStep2}, after=${wClean.comboQueuedStep(hero, egbClean)?.def.id}, texts=${wClean.texts.map(t => t.text).join('|')}`);
    }

    // 4) Citadel of Raised Stone & Sanguine Covenant retire constructs/seals WITHOUT firing deathBurst or Jubilee!
    {
      const { wClean, seat, hero, dummy, pickInSanctuary } = makeCleanRig(304);
      const crsClean = makeSkillInstance(SKILLS.citadel_of_raised_stone, 20);
      seat.meta.knownSkills.set(crsClean.def.id, crsClean);
      hero.skills[0] = crsClean;
      wClean.executeSkill(hero, crsClean, dummy.pos);
      step(wClean, 4);
      const liveRing = wClean.actors.filter(a => a.owner === hero && a.sourceSkillId === 'citadel_of_raised_stone' && !a.dead);
      dummy.pos = vec(liveRing[0]!.pos.x + 18, liveRing[0]!.pos.y);
      const preQuietLife = dummy.life;
      pickInSanctuary('citadel_of_raised_stone');
      const ringRetired = wClean.actors.filter(a => a.owner === hero && a.sourceSkillId === 'citadel_of_raised_stone' && !a.dead).length === 0;

      const r2 = makeCleanRig(305);
      const scClean = makeSkillInstance(SKILLS.sanguine_covenant, 20);
      r2.seat.meta.knownSkills.set(scClean.def.id, scClean);
      r2.hero.skills[0] = scClean;
      r2.wClean.executeSkill(r2.hero, scClean, r2.dummy.pos);
      step(r2.wClean, 4);
      const hadSeal = r2.hero.lifeSealAt !== undefined;
      const preSealQuietLife = r2.dummy.life;
      r2.pickInSanctuary('sanguine_covenant');
      check('respec cleanup: Citadel & Sanguine Covenant retire walls and life-seals quietly without firing deathBurst or Jubilee',
        liveRing.length === 10 && ringRetired && dummy.life === preQuietLife
        && hadSeal && r2.hero.lifeSealAt === undefined && !r2.hero.activeAuras.has('sanguine_covenant') && r2.dummy.life === preSealQuietLife);
    }
  }

  // Monster SAME DOOR parity
  const wEnemy = makeSimWorld('warrior', 300);
  wEnemy.walk = null; wEnemy.doodads = []; wEnemy.markDoodadsChanged(); wEnemy.actors = [wEnemy.player];
  feed(wEnemy.player);
  const boss = spawn(wEnemy, 'zombie', 15, 760, 600, 30000);
  feed(boss);
  const bossUlt = makeSkillInstance(SKILLS.spearhead_phalanx, 10);
  boss.skills[0] = bossUlt;
  wEnemy.useSkill(boss, bossUlt, wEnemy.player.pos);
  step(wEnemy, secs(0.4));
  check('same door: enemy caster firing Pass 2 Ultimate triggers enemy-side telegraph eyecatch',
    wEnemy.eyecatch?.skillId === 'spearhead_phalanx' && wEnemy.eyecatch?.side === 'enemy',
    JSON.stringify(wEnemy.eyecatch));
}

console.log(failed ? `\n${failed} FAILURES` : '\nALL PASS');
process.exit(failed ? 1 : 0);
