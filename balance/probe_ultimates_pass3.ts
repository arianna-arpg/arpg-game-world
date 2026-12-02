// ---------------------------------------------------------------------------
// ONE-OFF PROBE — ULTIMATE ARTS PASS 3: CUNNING, BALLISTICS, FIELD-CRAFT & CHORUS
//
// Verifies end-to-end on the real engine:
//   1. Census, Vault, Banner & Tree Topology:
//      - Zero boot validation warnings on all 38 Pass 3 skills/payloads and
//        all 13 Pass 3 fifteen-node binary mutator trees.
//      - Catalog fields 49 marked Ultimate Arts, all wearing Awakening trees
//        and enrolled in `gem_skills_ultimates` and `eclipse_woken_star`.
//   2. Live Gameplay Execution & Mutator Trunks across all 13 Pass 3 Ultimates:
//      - Sky-Lattice Barrage (parallel volley + planted beam anchors vs Heartseeker Salvo vs Wild Hunt Ring)
//      - Iron Crux Cage (8-lance impale ring + Faraday cage + Wrench vs Cone Disembowelment vs Faraday Thicket)
//      - Grand Battery Overdrive (Siege Autocannon + Minelayer vs Walking Gun-Carriage vs Carpet-Mine Mortar)
//      - Stoop of the Sky Sovereign (Sky-strike + Gale Cloud + Talons vs Apex Heart-Render vs Hurricane Eye)
//      - Prismatic Mirage Waltz (Tri-blink + Static Discharge + Hover Mirages vs Superconductor vs Six Blades)
//      - Gloaming Nocturne (Rear-target blink + Veil + 3 Shadow Cuts vs 5-Cut Execute vs Blackout Curtain)
//      - Broadside of the Black Flag (Zig-zag ricochet broadside vs Carronade Salvo vs Swivel Ring + Powder-Keg)
//      - Kiss of the Nightshade (Phase dash + Poison/Bleed Shatter + Contagion vs Guillotine Fuse vs Plague Trail)
//      - Dead Man's Hand (5-element wide-roll boomerang cards vs 13-Card Hurricane vs 3-Card Non-Returning Saws)
//      - Imperial Death Warrant (Warcry nova + Command + Volley vs Firing Squad vs Honor-Guard Legionaries)
//      - Ragnarok Refrain (All-Verse mobile pulse hymn vs Shattered Shields Dirge vs Verse-Preserving Valkyrie Chorus)
//      - Masquerade of Mirrors (3-clone mimic substitution + Madness Nova vs Hover Dagger Troupe vs 4 Volatile Clones)
//      - Pandemonium Riot Act (Maddened/Addled Riot Nova + Contagion + Firebombs vs Murder-Pit vs Pyre Ring)
//   3. Respec Cleanup, Live Skill Preview Reactivity, Codex Resolution & Monster SAME DOOR Parity.
// Run: npx tsx balance/probe_ultimates_pass3.ts
// ---------------------------------------------------------------------------

import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { dist, vec } from '../src/core/math';
import type { World } from '../src/engine/world';
import type { Actor } from '../src/engine/actor';
import { ULT_QA } from '../src/engine/ultimates';
import {
  instanceChargeCost, instanceContagion, instanceDelivery, instanceDischarge,
  instanceFollowUps, instanceFuse, instancePoiseReap,
  instanceShatterStatus, makeSkillInstance,
} from '../src/engine/skills';
import { treeGraph } from '../src/engine/skilltree';
import { previewSkill } from '../src/engine/skillPreview';
import { mechanicTopic, skillMechanics } from '../src/meta/mechanics';
import { UNLOCK_CATALOG } from '../src/meta/unlocks';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { SKILLS } from '../src/data/skills';
import { ULTIMATE_PASS3_SKILLS } from '../src/data/ultimatesPass3';
import { ULTIMATE_TREES_PASS3 } from '../src/data/ultimateTreesPass3';
import { validateContent } from '../src/data/validate';

let failed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};

ULT_QA.active = false;

const DT = 1 / 60;
const step = (w: World, n = 1): void => { for (let i = 0; i < n; i++) w.update(DT); };
const secs = (s: number): number => Math.ceil(s / DT);
const hasStatus = (a: Actor, id: string): boolean => a.statuses.some(s => s.id === id);
const chargeCount = (a: Actor, id: string): number => a.charges.get(id) ?? 0;
const feed = (a: Actor): void => {
  a.sheet.setBase('mana', 1500);
  a.sheet.setBase('life', 2500);
  a.sheet.setBase('poise', 240);
  a.sheet.setBase('accuracy', 9000);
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
const spawn = (w: World, id: string, lv: number, x: number, y: number, life = 18000): Actor => {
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
const makeRig = (seed: number, cls = 'ranger') => {
  seedGlobalRandom(seed);
  const w = makeSimWorld(cls, seed);
  w.walk = null; w.doodads = []; w.markDoodadsChanged(); w.actors = [w.player];
  w.flashes = []; w.projectiles = []; w.zones = [];
  w.player.pos = vec(700, 600);
  w.player.skills.fill(null);
  feed(w.player);
  return w;
};

// ------------------------------------------------ 1. Census, Vault & Validation
{
  const wBoot = makeRig(101);
  void wBoot;
  const warnings: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')); };
  try { validateContent(); } finally { console.warn = origWarn; }
  const pass3Ids = Object.keys(ULTIMATE_PASS3_SKILLS);
  const hitWarnings = warnings.filter(msg => pass3Ids.some(id => msg.includes(id)));
  check('validation: zero boot warnings across all 38 Pass 3 skills/payloads and 13 trees',
    hitWarnings.length === 0, hitWarnings.join(' | '));

  const marked = Object.values(SKILLS).filter(d => d.ultimate);
  const vaultRow = UNLOCK_CATALOG.find(u => u.id === 'gem_skills_ultimates');
  const vaultSkillIds = vaultRow?.kind === 'skill' ? vaultRow.payload.skillIds : [];
  const eclipseBanner = MEMORY_BANNERS.find(b => b.id === 'eclipse_woken_star');
  const bannerSkillIds = new Set((eclipseBanner?.featured ?? []).filter(f => f.kind === 'skill').map(f => f.id));

  const pass3Marked = Object.values(ULTIMATE_PASS3_SKILLS).filter(d => d.ultimate).map(d => d.id);
  check('census: 13 Pass 3 Ultimates bring total marked Ultimates to 49+, all in Vault & Eclipse Banner',
    pass3Marked.length === 13
    && marked.length >= 49
    && marked.every(d => !!d.tree && vaultSkillIds.includes(d.id))
    && pass3Marked.every(id => vaultSkillIds.includes(id) && bannerSkillIds.has(id) && !!SKILLS[id]?.tree),
    `marked=${marked.length}, pass3Marked=${pass3Marked.length}`);

  let treesValid = true;
  const treeIssues: string[] = [];
  for (const skillId of Object.keys(ULTIMATE_TREES_PASS3)) {
    const def = SKILLS[skillId];
    const g = def ? treeGraph(def) : undefined;
    if (!g || g.nodes.size !== 15 || g.limbs.length !== 2
      || ![...g.nodes.values()].some(n => n.node.empowermentPassive && n.ranks === 4)) {
      treesValid = false;
      treeIssues.push(`${skillId}: nodes=${g?.nodes.size}, limbs=${g?.limbs.length}`);
    }
  }
  check('topology: all 13 Pass 3 Awakening trees have 15 nodes, 2 exclusive limbs, and 4-rank passive',
    treesValid, treeIssues.join('; '));
}

// ------------------------------------------------ 2. Live Execution Across All 13 Pass 3 Ultimates
{
  // 1) SKY-LATTICE BARRAGE (Ranger)
  {
    const w = makeRig(201, 'ranger');
    const dummy = spawn(w, 'zombie', 12, 920, 600, 25000);
    const inst = makeSkillInstance(SKILLS.sky_lattice_barrage, 15);
    w.player.skills[0] = inst;
    const preLife = dummy.life;
    w.executeSkill(w.player, inst, dummy.pos);
    const launched = w.projectiles.length;
    step(w, secs(1.25));
    const anchors = w.actors.filter(a => a.owner === w.player && a.sourceSkillId === 'sky_lattice_barrage' && !a.dead);
    const postVolleyLife = dummy.life;
    // Place dummy across the planted anchor line so embed beams slice it
    if (anchors.length >= 2) {
      dummy.pos = vec((anchors[0]!.pos.x + anchors[1]!.pos.x) / 2, (anchors[0]!.pos.y + anchors[1]!.pos.y) / 2);
    }
    step(w, secs(0.9));

    const salvoInst = makeSkillInstance(SKILLS.sky_lattice_barrage, 15);
    salvoInst.treeNodes = ['slb_heartseeker_salvo'];
    const sd = instanceDelivery(salvoInst);

    const wRing = makeRig(202, 'ranger');
    const ringFoe = spawn(wRing, 'zombie', 12, 1045, 600, 25000);
    const ringInst = makeSkillInstance(SKILLS.sky_lattice_barrage, 15);
    ringInst.treeNodes = ['slb_wild_hunt_snare'];
    wRing.player.skills[0] = ringInst;
    wRing.executeSkill(wRing.player, ringInst, ringFoe.pos);
    step(wRing, secs(1.2));
    const ringAnchors = wRing.actors.filter(a => a.owner === wRing.player && a.sourceSkillId === 'sky_lattice_barrage' && !a.dead);
    step(wRing, secs(1.8));
    const rootedBySnap = hasStatus(ringFoe, 'rooted') || ringFoe.life < ringFoe.maxLife();

    check('sky_lattice_barrage: 9-arrow volley plants beam-linked anchors; Heartseeker Salvo suppresses plant; Wild Hunt rings 12 snare anchors',
      launched === 9 && anchors.length === 9 && postVolleyLife < preLife && dummy.life < postVolleyLife
      && sd.type === 'projectile' && sd.fire === 'salvo' && sd.count === 14 && sd.plantOnLand === undefined && !!sd.trajectory?.recurve
      && ringAnchors.length === 12 && rootedBySnap,
      `launched=${launched}, anchors=${anchors.length}, ringAnchors=${ringAnchors.length}`);
  }

  // 2) IRON CRUX CAGE (Lancer)
  {
    const w = makeRig(203, 'lancer');
    const foe = spawn(w, 'zombie', 12, 820, 600, 28000);
    const inst = makeSkillInstance(SKILLS.iron_crux_cage, 15);
    w.player.skills[0] = inst;
    w.executeSkill(w.player, inst, foe.pos);
    const ringShots = w.projectiles.length;
    step(w, secs(1.2));
    const lances = w.actors.filter(a => a.owner === w.player && a.sourceSkillId === 'iron_crux_cage' && !a.dead);
    const hadImpale = foe.statuses.some(s => s.id.startsWith('impaled'));
    const lifeBeforeWrench = foe.life;
    step(w, secs(1.8));
    const wrenched = foe.life < lifeBeforeWrench;

    const coneInst = makeSkillInstance(SKILLS.iron_crux_cage, 15);
    coneInst.treeNodes = ['icc_instant_disembowelment'];
    const cd = instanceDelivery(coneInst);

    const wFaraday = makeRig(204, 'lancer');
    const fInst = makeSkillInstance(SKILLS.iron_crux_cage, 15);
    fInst.treeNodes = ['icc_faraday_thicket', 'icc_static_battery'];
    wFaraday.player.skills[0] = fInst;
    wFaraday.executeSkill(wFaraday.player, fInst, vec(900, 600));
    step(wFaraday, secs(1.8));
    const fLances = wFaraday.actors.filter(a => a.owner === wFaraday.player && a.sourceSkillId === 'iron_crux_cage' && !a.dead);
    if (fLances[0]) {
      wFaraday.player.pos = vec(fLances[0].pos.x, fLances[0].pos.y);
      wFaraday.actorGridRev++;
    }
    step(wFaraday, secs(0.25));
    const collectedStatic = chargeCount(wFaraday.player, 'static') >= 1;

    check('iron_crux_cage: 8-lance ring impales, plants Faraday cage, and wrenches; Disembowelment cones 7; Faraday Thicket suppresses wrench & collects Static',
      ringShots === 8 && lances.length === 8 && (hadImpale || wrenched)
      && cd.type === 'projectile' && cd.ring === undefined && cd.count === 7 && instanceFollowUps(coneInst)[0]?.delay === 0.55
      && instanceFollowUps(fInst).length === 0 && fLances.length === 10 && collectedStatic && !!instanceDischarge(fInst),
      `ringShots=${ringShots}, lances=${lances.length}, fLances=${fLances.length}, static=${chargeCount(wFaraday.player, 'static')}`);
  }

  // 3) GRAND BATTERY OVERDRIVE (Trapper)
  {
    const w = makeRig(205, 'trapper');
    const foe = spawn(w, 'zombie', 12, 920, 600, 28000);
    const inst = makeSkillInstance(SKILLS.grand_battery_overdrive, 15);
    w.player.skills[0] = inst;
    w.executeSkill(w.player, inst, vec(800, 600));
    step(w, secs(1.8));
    const sentry = w.actors.find(a => a.owner === w.player && a.sourceSkillId === 'grand_battery_overdrive' && !a.dead);
    const hasBuff = w.player.buffs.has('gbo_master_artificer');

    const walkInst = makeSkillInstance(SKILLS.grand_battery_overdrive, 15);
    walkInst.treeNodes = ['gbo_walking_carriage'];
    const wd = instanceDelivery(walkInst);

    const mortarInst = makeSkillInstance(SKILLS.grand_battery_overdrive, 15);
    mortarInst.treeNodes = ['gbo_carpet_cataclysm'];
    const md = instanceDelivery(mortarInst);

    check('grand_battery_overdrive: deploys Siege Autocannon + minelayer + Master Artificer; Walking Carriage follows; Carpet Cataclysm swaps to Mortar x2',
      !!sentry && hasBuff && foe.life < foe.maxLife()
      && wd.type === 'construct' && wd.follows === true && instanceFollowUps(walkInst).length === 0
      && md.type === 'construct' && md.castSkillId === 'grand_battery_mortar' && md.maxActive === 2 && instanceFollowUps(mortarInst).length === 2,
      `sentry=${!!sentry}, foeLife=${foe.life.toFixed(0)}/${foe.maxLife().toFixed(0)}`);
  }

  // 4) STOOP OF THE SKY SOVEREIGN (Falconer)
  {
    const w = makeRig(206, 'falconer');
    const foe = spawn(w, 'zombie', 12, 860, 600, 28000);
    const inst = makeSkillInstance(SKILLS.stoop_of_the_sky_sovereign, 15);
    w.player.skills[0] = inst;
    w.executeSkill(w.player, inst, foe.pos);
    step(w, secs(2.0));
    const galeBuff = w.player.buffs.has('sss_updraft_gale');

    const apexInst = makeSkillInstance(SKILLS.stoop_of_the_sky_sovereign, 15);
    apexInst.treeNodes = ['sss_apex_heart_render'];
    const eyeInst = makeSkillInstance(SKILLS.stoop_of_the_sky_sovereign, 15);
    eyeInst.treeNodes = ['sss_eye_of_the_hurricane'];
    const ed = instanceDelivery(eyeInst);

    check('stoop_of_the_sky_sovereign: sky-strike + gale buff + talon storm hit foes; Apex adds shatter/poiseReap/2nd stoop; Hurricane anchors mobile pull cyclone',
      galeBuff && foe.life < foe.maxLife() && (hasStatus(foe, 'exposed') || hasStatus(foe, 'blind'))
      && instanceShatterStatus(apexInst)?.mult === 1.85 && instancePoiseReap(apexInst)?.mult === 1.8 && instanceFollowUps(apexInst).length === 2
      && ed.type === 'ground' && ed.follow === true && ed.pull === 95,
      `foeLife=${foe.life.toFixed(0)}/${foe.maxLife().toFixed(0)}, gale=${galeBuff}`);
  }

  // 5) PRISMATIC MIRAGE WALTZ (Spellblade)
  {
    const w = makeRig(207, 'spellblade');
    const foe = spawn(w, 'zombie', 12, 880, 600, 28000);
    const inst = makeSkillInstance(SKILLS.prismatic_mirage_waltz, 15);
    w.player.skills[0] = inst;
    w.executeSkill(w.player, inst, foe.pos);
    const chargesBanked = chargeCount(w.player, 'static');
    step(w, secs(1.8));
    const dancers = w.actors.filter(a => a.owner === w.player && a.sourceSkillId === 'prismatic_mirage_dancers' && !a.dead);
    const staticSpent = chargeCount(w.player, 'static') < chargesBanked;

    const superInst = makeSkillInstance(SKILLS.prismatic_mirage_waltz, 15);
    superInst.treeNodes = ['pmw_trinity_superconductor'];
    const hallInst = makeSkillInstance(SKILLS.prismatic_mirage_waltz, 15);
    hallInst.treeNodes = ['pmw_hall_of_six_blades'];
    const hd = instanceDelivery(hallInst);

    check('prismatic_mirage_waltz: arrival moveExplode damages foe, spawns 2 hover mirages, and discharges Static; trunks wire superconductor & 440-range storm',
      dist(w.player.pos, foe.pos) < 40 && foe.life < foe.maxLife() && chargesBanked >= 4 && dancers.length === 2 && staticSpent
      && instanceChargeCost(superInst)?.charge === 'static' && instanceShatterStatus(superInst)?.mult === 1.85
      && hd.type === 'blink' && hd.range === 440 && instanceDischarge(hallInst)?.interval === 0.24,
      `dancers=${dancers.length}, charges=${chargesBanked}->${chargeCount(w.player, 'static')}`);
  }

  // 6) GLOAMING NOCTURNE (Rogue)
  {
    const w = makeRig(208, 'rogue');
    const foe = spawn(w, 'zombie', 12, 900, 600, 28000);
    foe.facing = foe.facingPrev = Math.PI; // facing left toward player at x=700
    const inst = makeSkillInstance(SKILLS.gloaming_nocturne, 15);
    w.player.skills[0] = inst;
    w.useSkill(w.player, inst, foe.pos);
    step(w, secs(1.6));
    const arrivedBehind = w.player.pos.x > foe.pos.x;

    const sevenInst = makeSkillInstance(SKILLS.gloaming_nocturne, 15);
    sevenInst.treeNodes = ['gn_seven_shadow_assassination'];
    const curtainInst = makeSkillInstance(SKILLS.gloaming_nocturne, 15);
    curtainInst.treeNodes = ['gn_blackout_curtain'];

    check('gloaming_nocturne: blinks behind enemy, cloaks in Gloaming Veil, and lands 3 Shadow Cuts; Seven-Shadow scales to 5 cuts; Blackout drops smoke curtain',
      arrivedBehind && w.player.buffs.has('gn_gloaming_veil') && foe.life < foe.maxLife()
      && instanceFollowUps(sevenInst).length === 5 && instancePoiseReap(sevenInst)?.mult === 2.2
      && instanceFollowUps(curtainInst).some(f => f.skillId === 'gloaming_smoke_curtain'),
      `playerX=${w.player.pos.x.toFixed(1)}, foeX=${foe.pos.x.toFixed(1)}, foeLife=${foe.life.toFixed(0)}/${foe.maxLife().toFixed(0)}`);
  }

  // 7) BROADSIDE OF THE BLACK FLAG (Swashbuckler)
  {
    const w = makeRig(209, 'swashbuckler');
    const foe = spawn(w, 'zombie', 12, 820, 600, 28000);
    const inst = makeSkillInstance(SKILLS.broadside_of_the_black_flag, 15);
    w.player.skills[0] = inst;
    w.executeSkill(w.player, inst, foe.pos);
    const broadsideShots = w.projectiles.length;
    step(w, secs(1.4));

    const carronade = makeSkillInstance(SKILLS.broadside_of_the_black_flag, 15);
    carronade.treeNodes = ['bbf_chain_shot_carronade'];
    const cd = instanceDelivery(carronade);

    const wKeg = makeRig(210, 'swashbuckler');
    const kegFoe = spawn(wKeg, 'zombie', 12, 790, 600, 28000);
    const kegInst = makeSkillInstance(SKILLS.broadside_of_the_black_flag, 15);
    kegInst.treeNodes = ['bbf_riposte_and_keg'];
    wKeg.player.skills[0] = kegInst;
    wKeg.executeSkill(wKeg.player, kegInst, kegFoe.pos);
    step(wKeg, secs(1.1));
    const plantedKeg = wKeg.actors.some(a => a.owner === wKeg.player && a.sourceSkillId === 'black_flag_powder_keg' && !a.dead);
    const preBlastLife = kegFoe.life;
    step(wKeg, secs(1.8));
    const kegHatched = !wKeg.actors.some(a => a.sourceSkillId === 'black_flag_powder_keg' && !a.dead) && kegFoe.life < preBlastLife;

    check('broadside_of_the_black_flag: 7 zig-zag shells + Panache + Riposte Lunge; Carronade fires 9-shot salvo; Swivel-Ring plants & hatches Powder-Keg',
      broadsideShots === 7 && w.player.buffs.has('bbf_corsair_panache') && foe.life < foe.maxLife()
      && cd.type === 'projectile' && cd.fire === 'salvo' && cd.count === 9 && cd.explode?.radius === 86
      && plantedKeg && kegHatched,
      `shots=${broadsideShots}, plantedKeg=${plantedKeg}, kegHatched=${kegHatched}`);
  }

  // 8) KISS OF THE NIGHTSHADE (Assassin)
  {
    const w = makeRig(211, 'assassin');
    const host = spawn(w, 'zombie', 12, 820, 600, 28000);
    const neighbor = spawn(w, 'zombie', 12, 910, 600, 28000);
    host.applyStatus('poison', 40, 6, 'qa');
    host.applyStatus('bleed', 30, 6, 'qa');
    const inst = makeSkillInstance(SKILLS.kiss_of_the_nightshade, 15);
    w.player.skills[0] = inst;
    w.executeSkill(w.player, inst, vec(980, 600));
    step(w, secs(1.5));
    const neighborInfected = neighbor.life < neighbor.maxLife() || hasStatus(neighbor, 'poison');

    const guillo = makeSkillInstance(SKILLS.kiss_of_the_nightshade, 15);
    guillo.treeNodes = ['kotn_arterial_guillotine'];
    const plague = makeSkillInstance(SKILLS.kiss_of_the_nightshade, 15);
    plague.treeNodes = ['kotn_plague_masquerade'];
    const pd = instanceDelivery(plague);

    check('kiss_of_the_nightshade: phase-dash shatters Poison/Bleed, applies Doom, and spreads Nightshade Bloom contagion; trunks wire Fuse & Decoy+Trail',
      host.life < host.maxLife() && hasStatus(host, 'doom') && neighborInfected
      && instanceContagion(guillo) === undefined && instanceFuse(guillo)?.delay === 1.15 && instanceShatterStatus(guillo)?.mult === 1.75
      && pd.type === 'dash' && pd.decoyDuration === 5 && !!pd.trailZone,
      `hostLife=${host.life.toFixed(0)}/${host.maxLife().toFixed(0)}, neighborLife=${neighbor.life.toFixed(0)}/${neighbor.maxLife().toFixed(0)}`);
  }

  // 9) DEAD MAN'S HAND (Sharper)
  {
    const w = makeRig(212, 'sharper');
    const foe = spawn(w, 'zombie', 12, 880, 600, 28000);
    const inst = makeSkillInstance(SKILLS.dead_mans_hand, 15);
    w.player.skills[0] = inst;
    w.executeSkill(w.player, inst, foe.pos);
    const cardsOut = w.projectiles.length;
    step(w, secs(1.2));
    const outboundLife = foe.life;
    step(w, secs(1.0));
    const boomerangHit = foe.life < outboundLife || outboundLife < foe.maxLife();

    const pickup = makeSkillInstance(SKILLS.dead_mans_hand, 15);
    pickup.treeNodes = ['dmh_fifty_two_pickup'];
    const pd = instanceDelivery(pickup);

    const flush = makeSkillInstance(SKILLS.dead_mans_hand, 15);
    flush.treeNodes = ['dmh_all_in_royal_flush'];
    const fd = instanceDelivery(flush);

    check("dead_mans_hand: 5 returning 5-element cards + House Always Wins buff; Fifty-Two Pickup throws 13-card ring; Royal Flush throws 3 non-returning saws",
      cardsOut === 5 && w.player.buffs.has('dmh_house_always_wins') && boomerangHit
      && pd.type === 'projectile' && pd.count === 13 && !!pd.ring && pd.returns === 'caster'
      && fd.type === 'projectile' && fd.count === 3 && fd.returns === undefined && fd.duration === 3.6 && fd.rehit === 0.25,
      `cardsOut=${cardsOut}, foeLife=${foe.life.toFixed(0)}/${foe.maxLife().toFixed(0)}`);
  }

  // 10) IMPERIAL DEATH WARRANT (Warlord)
  {
    const w = makeRig(213, 'warlord');
    const foe = spawn(w, 'zombie', 12, 840, 600, 28000);
    const inst = makeSkillInstance(SKILLS.imperial_death_warrant, 15);
    w.player.skills[0] = inst;
    w.executeSkill(w.player, inst, foe.pos);
    step(w, secs(2.0));

    const squad = makeSkillInstance(SKILLS.imperial_death_warrant, 15);
    squad.treeNodes = ['idw_firing_squad'];

    const wCrown = makeRig(214, 'warlord');
    const crownFoe = spawn(wCrown, 'zombie', 12, 840, 600, 28000);
    const crown = makeSkillInstance(SKILLS.imperial_death_warrant, 15);
    crown.treeNodes = ['idw_phalanx_of_the_crown'];
    wCrown.player.skills[0] = crown;
    wCrown.executeSkill(wCrown.player, crown, crownFoe.pos);
    step(wCrown, secs(1.8));
    const guards = wCrown.actors.filter(a => a.owner === wCrown.player && a.defId === 'ult_imperial_legionary' && !a.dead);

    check('imperial_death_warrant: warcry nova + Mandate + absorb + Archers Volley; Firing Squad adds shatter + 2nd volley; Phalanx summons 3 Honor-Guards',
      w.player.buffs.has('idw_imperial_mandate') && w.player.absorb > 0 && foe.life < foe.maxLife()
      && instanceShatterStatus(squad)?.mult === 1.8 && instanceFollowUps(squad).length === 2
      && guards.length === 3,
      `foeLife=${foe.life.toFixed(0)}/${foe.maxLife().toFixed(0)}, guards=${guards.length}`);
  }

  // 11) RAGNAROK REFRAIN (Skald)
  {
    const w = makeRig(215, 'skald');
    const foe = spawn(w, 'zombie', 12, 810, 600, 28000);
    w.player.gainCharge('verse', 5, 6);
    const inst = makeSkillInstance(SKILLS.ragnarok_refrain, 15);
    w.player.skills[0] = inst;
    w.useSkill(w.player, inst, foe.pos);
    step(w, secs(2.2));
    const spentAllVerses = chargeCount(w.player, 'verse') === 0;

    const dirge = makeSkillInstance(SKILLS.ragnarok_refrain, 15);
    dirge.treeNodes = ['rr_dirge_of_shattered_shields'];

    const wValk = makeRig(216, 'skald');
    const valkFoe = spawn(wValk, 'zombie', 12, 810, 600, 28000);
    wValk.player.gainCharge('verse', 2, 6);
    const valk = makeSkillInstance(SKILLS.ragnarok_refrain, 15);
    valk.treeNodes = ['rr_immortal_valkyrie_chorus'];
    wValk.player.skills[0] = valk;
    wValk.useSkill(wValk.player, valk, valkFoe.pos);
    step(wValk, secs(1.2));
    const versesAfterValk = chargeCount(wValk.player, 'verse');

    check('ragnarok_refrain: spends all Verses for mobile pulsing battle-hymn; Dirge boosts to +48%/Verse; Valkyrie Chorus suppresses spend (chargeCost: null) & banks +3 Verses',
      spentAllVerses && foe.life < foe.maxLife()
      && instanceChargeCost(dirge)?.damagePerCharge === 0.48
      && instanceChargeCost(valk) === undefined && versesAfterValk === 5,
      `spentAll=${spentAllVerses}, versesAfterValk=${versesAfterValk}`);
  }

    // 12) MASQUERADE OF MIRRORS (Beguiler)
  {
    const w = makeRig(217, 'beguiler');
    const foe = spawn(w, 'zombie', 12, 1050, 600, 28000);
    const startX = w.player.pos.x;
    const inst = makeSkillInstance(SKILLS.masquerade_of_mirrors, 15);
    const bolt = makeSkillInstance({ ...SKILLS.firebolt, useTime: 0 }, 10);
    w.player.skills[0] = inst;
    w.player.skills[1] = bolt;
    w.executeSkill(w.player, inst, foe.pos);
    const steppedBack = w.player.pos.x < startX;
    step(w, secs(1.5));
    const clones = w.actors.filter(a => a.owner === w.player && a.sourceSkillId === 'masquerade_of_mirrors' && !a.dead);
    // Cast instant firebolt and verify mimic clones replay projectiles (0.2s pendingRepeats delay)!
    w.player.useLock = 0;
    w.projectiles = [];
    w.useSkill(w.player, bolt, foe.pos);
    step(w, secs(0.25));
    const totalBolts = w.projectiles.length;
    step(w, secs(0.9));

    const wPuppet = makeRig(218, 'beguiler');
    const pFoe = spawn(wPuppet, 'zombie', 12, 850, 600, 28000);
    const puppet = makeSkillInstance(SKILLS.masquerade_of_mirrors, 15);
    puppet.treeNodes = ['mom_assassins_puppet_show'];
    const pd = instanceDelivery(puppet);
    wPuppet.player.skills[0] = puppet;
    wPuppet.executeSkill(wPuppet.player, puppet, pFoe.pos);
    step(wPuppet, secs(1.8));

    const wHall = makeRig(219, 'beguiler');
    const hFoe = spawn(wHall, 'zombie', 12, 720, 600, 28000);
    const hall = makeSkillInstance(SKILLS.masquerade_of_mirrors, 15);
    hall.treeNodes = ['mom_grand_hall_of_delusions'];
    wHall.player.skills[0] = hall;
    wHall.executeSkill(wHall.player, hall, hFoe.pos);
    step(wHall, secs(1.2));
    const hallClones = wHall.actors.filter(a => a.owner === wHall.player && a.sourceSkillId === 'masquerade_of_mirrors' && !a.dead);
    const preDeathBurstLife = hFoe.life;
    if (hallClones[0]) {
      hFoe.pos = vec(hallClones[0].pos.x + 25, hallClones[0].pos.y);
      wHall.kill(hallClones[0]);
    }

    check('masquerade_of_mirrors: 3 mimic clones step caster back, trigger Curtain Call, and replay casts; Puppet-Show hovers daggers; Hall spawns 4 taunting deathBurst clones',
      steppedBack && clones.length === 3 && totalBolts >= 2 && foe.life < foe.maxLife()
      && pd.type === 'construct' && pd.echo?.mode === 'hover' && pFoe.life < pFoe.maxLife()
      && hallClones.length === 4 && !!hallClones[0]?.taunt && hFoe.life < preDeathBurstLife,
      `clones=${clones.length}, totalBolts=${totalBolts}, hallClones=${hallClones.length}, burstDmg=${(preDeathBurstLife - hFoe.life).toFixed(0)}`);
  }

  // 13) PANDEMONIUM RIOT ACT (Firebrand)
  {
    const w = makeRig(220, 'firebrand');
    const r1 = spawn(w, 'zombie', 12, 820, 600, 28000);
    const r2 = spawn(w, 'zombie', 12, 910, 600, 28000);
    const inst = makeSkillInstance(SKILLS.pandemonium_riot_act, 15);
    w.player.skills[0] = inst;
    w.executeSkill(w.player, inst, r1.pos);
    step(w, secs(2.0));

    const pit = makeSkillInstance(SKILLS.pandemonium_riot_act, 15);
    pit.treeNodes = ['pra_fratricidal_murder_pit'];
    const barricade = makeSkillInstance(SKILLS.pandemonium_riot_act, 15);
    barricade.treeNodes = ['pra_barricade_rout'];

    check('pandemonium_riot_act: inflicts Maddened + Revolutionary Fervor + Echo Peal contagion + Firebomb Rain; trunks wire 3-gen Murder-Pit & Barricade Pyre Ring',
      hasStatus(r1, 'maddened') && w.player.buffs.has('pra_revolutionary_fervor') && r1.life < r1.maxLife() && r2.life < r2.maxLife()
      && instanceContagion(pit)?.maxGenerations === 3 && instanceFollowUps(pit).length === 2
      && instanceFollowUps(barricade).some(f => f.skillId === 'pandemonium_pyre_ring'),
      `r1Life=${r1.life.toFixed(0)}/${r1.maxLife().toFixed(0)}, r2Life=${r2.life.toFixed(0)}/${r2.maxLife().toFixed(0)}`);
  }
}

// ------------------------------------------------ 3. Preview, Codex, Respec Cleanup & Same Door
{
  const wPrev = makeRig(301, 'ranger');
  // Preview reactivity across new Pass 3 preview rows
  const slbBase = makeSkillInstance(SKILLS.sky_lattice_barrage, 15);
  const slbSalvo = makeSkillInstance(SKILLS.sky_lattice_barrage, 15);
  slbSalvo.treeNodes = ['slb_heartseeker_salvo'];
  const pSlbBase = previewSkill(wPrev.player, slbBase);
  const pSlbSalvo = previewSkill(wPrev.player, slbSalvo);
  check('preview: Sky-Lattice Barrage swaps live between Parallel Volley + Planted Anchor and Rapid Salvo + Recurve',
    pSlbBase.rows.some(r => r.key === 'projFireStyle' && r.value.toLowerCase().includes('volley'))
    && pSlbBase.rows.some(r => r.key === 'projPlant')
    && pSlbSalvo.rows.some(r => r.key === 'projFireStyle' && r.value.toLowerCase().includes('salvo'))
    && pSlbSalvo.rows.some(r => r.key === 'projRecurve')
    && !pSlbSalvo.rows.some(r => r.key === 'projPlant'));

  const rrBase = makeSkillInstance(SKILLS.ragnarok_refrain, 15);
  const rrValk = makeSkillInstance(SKILLS.ragnarok_refrain, 15);
  rrValk.treeNodes = ['rr_immortal_valkyrie_chorus'];
  check('preview: Ragnarok Refrain shows Verse chargeCost row on base and removes it on Immortal Valkyrie Chorus',
    previewSkill(wPrev.player, rrBase).rows.some(r => r.key === 'chargeCost')
    && !previewSkill(wPrev.player, rrValk).rows.some(r => r.key === 'chargeCost'));

  const pmwHall = makeSkillInstance(SKILLS.prismatic_mirage_waltz, 15);
  pmwHall.treeNodes = ['pmw_hall_of_six_blades'];
  const kotnBase = makeSkillInstance(SKILLS.kiss_of_the_nightshade, 15);
  const momHall = makeSkillInstance(SKILLS.masquerade_of_mirrors, 15);
  momHall.treeNodes = ['mom_grand_hall_of_delusions'];
  check('preview: Blink range, Static discharge, Contagion spread, and Echo mirage rows all render live',
    previewSkill(wPrev.player, pmwHall).rows.some(r => r.key === 'blinkRange' && r.value === '440')
    && previewSkill(wPrev.player, pmwHall).rows.some(r => r.key === 'discharge')
    && previewSkill(wPrev.player, kotnBase).rows.some(r => r.key === 'contagion')
    && previewSkill(wPrev.player, momHall).rows.some(r => r.key === 'echoMirages' && r.value.includes('4')));

  // 100% Codex mechanicTopic resolution across all 38 Pass 3 skills & all 195 Pass 3 tree nodes
  const unresolved: string[] = [];
  for (const def of Object.values(ULTIMATE_PASS3_SKILLS)) {
    const baseInst = makeSkillInstance(def, 15);
    const variants: { label: string; inst: typeof baseInst }[] = [{ label: def.id, inst: baseInst }];
    const g = treeGraph(def);
    if (g) {
      for (const entry of g.nodes.values()) {
        const nInst = makeSkillInstance(def, 15);
        nInst.treeNodes = [entry.node.id];
        variants.push({ label: `${def.id}@${entry.node.id}`, inst: nInst });
      }
    }
    for (const { label, inst } of variants) {
      for (const key of skillMechanics(def, inst)) {
        if (!mechanicTopic(key)) unresolved.push(`${label}:${key}`);
      }
      for (const row of previewSkill(wPrev.player, inst).rows) {
        for (const t of row.mechanics ?? []) {
          if (!mechanicTopic(t)) unresolved.push(`${label}:preview:${t}`);
        }
      }
    }
  }
  check('codex: 100% of Pass 3 skillMechanics and preview topics across 38 skills & 195 tree nodes resolve in mechanicTopic',
    unresolved.length === 0, unresolved.join(', '));

  // Sanctuary Font respec cleanup: Masquerade volatile clones retire quietly WITHOUT deathBurst, and dischargeAt clears
  {
    const passiveIdOf = (sid: string): string =>
      [...treeGraph(SKILLS[sid])!.nodes.values()].find(n => n.node.empowermentPassive)!.node.id;
    const makeCleanRig = (cls: string, seed: number) => {
      const wClean = makeSimWorld(cls, seed);
      wClean.devIgnoreSkillAttributes = true;
      wClean.walk = null; wClean.doodads = []; wClean.markDoodadsChanged(); wClean.actors = [wClean.player];
      const seat = wClean.localSeat;
      const hero = seat.actor;
      hero.pos = vec(480, 480);
      feed(hero);
      const pickInSanctuary = (sid: string): void => {
        const prevObj = wClean.zone.objective;
        wClean.zone.objective = { kind: 'safe' };
        wClean.pickTreeNode(sid, passiveIdOf(sid), seat);
        wClean.zone.objective = prevObj;
      };
      return { wClean, seat, hero, pickInSanctuary };
    };

    {
      const { wClean, seat, hero, pickInSanctuary } = makeCleanRig('beguiler', 302);
      const dummy = spawn(wClean, 'zombie', 12, 520, 480, 28000);
      const momClean = makeSkillInstance(SKILLS.masquerade_of_mirrors, 20);
      momClean.treeNodes = ['mom_grand_hall_of_delusions'];
      seat.meta.knownSkills.set(momClean.def.id, momClean);
      hero.skills[0] = momClean;
      hero.dischargeAt.set('masquerade_of_mirrors', 1.5);
      wClean.executeSkill(hero, momClean, dummy.pos);
      step(wClean, secs(0.9));
      const liveClones = wClean.actors.filter(a => a.owner === hero && a.sourceSkillId === 'masquerade_of_mirrors' && !a.dead);
      if (liveClones[0]) dummy.pos = vec(liveClones[0].pos.x + 15, liveClones[0].pos.y);
      const preRespecLife = dummy.life;
      pickInSanctuary('masquerade_of_mirrors');
      const retiredClones = wClean.actors.filter(a => a.owner === hero && a.sourceSkillId === 'masquerade_of_mirrors' && !a.dead).length === 0;
      check('respec cleanup: allocating tree node retires volatile Mirror-Clones quietly without deathBurst and clears dischargeAt',
        liveClones.length === 4 && retiredClones && dummy.life === preRespecLife && !hero.dischargeAt.has('masquerade_of_mirrors'),
        `liveClones=${liveClones.length}, retired=${retiredClones}, dmg=${preRespecLife - dummy.life}`);
    }

    // Contagion & Powder-Keg & Planted Snare respec cleanups
    {
      const { wClean, seat, hero, pickInSanctuary } = makeCleanRig('assassin', 304);
      const host = spawn(wClean, 'zombie', 12, 560, 480, 28000);
      const kotnClean = makeSkillInstance(SKILLS.kiss_of_the_nightshade, 20);
      kotnClean.treeNodes = ['kotn_plague_masquerade'];
      seat.meta.knownSkills.set(kotnClean.def.id, kotnClean);
      hero.skills[0] = kotnClean;
      wClean.executeSkill(hero, kotnClean, vec(680, 480));
      step(wClean, secs(0.12));
      const pendingContagions = () => (wClean as unknown as { pendingContagions: unknown[] }).pendingContagions;
      const hadPendingContagion = pendingContagions().length > 0;
      pickInSanctuary('kiss_of_the_nightshade');
      check('respec cleanup: allocating tree node on Kiss of the Nightshade cancels queued pendingContagions',
        hadPendingContagion && pendingContagions().length === 0,
        `before=${hadPendingContagion}, after=${pendingContagions().length}, hostLife=${host.life.toFixed(0)}`);
    }

    {
      const { wClean, seat, hero, pickInSanctuary } = makeCleanRig('swashbuckler', 305);
      const dummy = spawn(wClean, 'zombie', 12, 520, 480, 28000);
      const bbfClean = makeSkillInstance(SKILLS.broadside_of_the_black_flag, 20);
      bbfClean.treeNodes = ['bbf_riposte_and_keg'];
      seat.meta.knownSkills.set(bbfClean.def.id, bbfClean);
      hero.skills[0] = bbfClean;
      wClean.executeSkill(hero, bbfClean, dummy.pos);
      step(wClean, secs(1.1));
      const liveKeg = wClean.actors.find(a => a.owner === hero && a.sourceSkillId === 'black_flag_powder_keg' && !a.dead);
      if (liveKeg) dummy.pos = vec(liveKeg.pos.x + 15, liveKeg.pos.y);
      const preKegRespecLife = dummy.life;
      pickInSanctuary('broadside_of_the_black_flag');
      step(wClean, secs(1.2));
      const kegGone = !wClean.actors.some(a => a.sourceSkillId === 'black_flag_powder_keg' && !a.dead);
      check('respec cleanup: allocating tree node retires planted Powder-Keg quietly without detonating Magazine Blast',
        !!liveKeg && kegGone && dummy.life >= preKegRespecLife - 0.01,
        `hadKeg=${!!liveKeg}, kegGone=${kegGone}, dmg=${(preKegRespecLife - dummy.life).toFixed(2)}`);
    }
  }

  // ------------------------------------------------ 4. Polish & Deep-Integration Proofs
  // Sub-payload tree-mod inheritance: +1 summonCount on Imperial Death Warrant -> 4 Honor-Guards; +2 projectileCount on Prismatic Waltz -> 5-blade mirage waves
  {
    const wLegion = makeRig(306, 'warlord');
    const foe = spawn(wLegion, 'zombie', 12, 840, 600, 28000);
    const inst = makeSkillInstance(SKILLS.imperial_death_warrant, 15);
    inst.treeNodes = ['idw_phalanx_of_the_crown', 'idw_legion_discipline'];
    wLegion.player.skills[0] = inst;
    wLegion.executeSkill(wLegion.player, inst, foe.pos);
    step(wLegion, secs(1.5));
    const guards = wLegion.actors.filter(a => a.owner === wLegion.player && a.defId === 'ult_imperial_legionary' && !a.dead);

    const wMirage = makeRig(307, 'spellblade');
    const mFoe = spawn(wMirage, 'zombie', 12, 920, 600, 28000);
    const mInst = makeSkillInstance(SKILLS.prismatic_mirage_waltz, 15);
    mInst.treeNodes = ['pmw_hall_of_six_blades', 'pmw_wide_arcs'];
    wMirage.player.skills[0] = mInst;
    wMirage.executeSkill(wMirage.player, mInst, vec(760, 600));
    let maxWaveProjectiles = 0;
    for (let i = 0; i < secs(1.5); i++) {
      wMirage.update(DT);
      const waves = wMirage.projectiles.filter(p => p.inst.def.id === 'prismatic_mirage_wave').length;
      if (waves > maxWaveProjectiles) maxWaveProjectiles = waves;
    }

    check('sub-payload tree mods: Iron Cohort spawns 4 Honor-Guards and Sweeping Prism-Waves fires 5+ mirage arc-blades per volley',
      guards.length === 4 && maxWaveProjectiles >= 5 && mFoe.life <= mFoe.maxLife(),
      `guards=${guards.length}, maxWaveProjectiles=${maxWaveProjectiles}`);
  }

  // 360-degree off-axis target tracking on Grand Battery Overdrive (Autocannon & Siege Mortar)
  {
    const wBat = makeRig(308, 'trapper');
    const inst = makeSkillInstance(SKILLS.grand_battery_overdrive, 15);
    wBat.player.skills[0] = inst;
    // Deploy battery facing east (800, 600), then spawn foe DUE WEST (560, 600) behind both player and battery!
    wBat.executeSkill(wBat.player, inst, vec(800, 600));
    step(wBat, secs(0.75));
    const rearFoe = spawn(wBat, 'zombie', 12, 560, 600, 28000);
    const preRearLife = rearFoe.life;
    step(wBat, secs(1.4));

    const wMortar = makeRig(309, 'trapper');
    const mInst = makeSkillInstance(SKILLS.grand_battery_overdrive, 15);
    mInst.treeNodes = ['gbo_carpet_cataclysm'];
    wMortar.player.skills[0] = mInst;
    wMortar.executeSkill(wMortar.player, mInst, vec(800, 600));
    step(wMortar, secs(0.75));
    const flankFoe = spawn(wMortar, 'zombie', 12, 800, 380, 28000);
    const preFlankLife = flankFoe.life;
    step(wMortar, secs(1.6));

    check('grand_battery_overdrive 360° tracking: Autocannon swivels 180° onto rear enemies and Siege Mortar lobs shells onto flankers',
      rearFoe.life < preRearLife && flankFoe.life < preFlankLife,
      `rearDmg=${(preRearLife - rearFoe.life).toFixed(0)}, flankDmg=${(preFlankLife - flankFoe.life).toFixed(0)}`);
  }

  // Interactive early shot-detonation on Black-Flag Powder-Keg
  {
    const wKegShot = makeRig(310, 'swashbuckler');
    const dummy = spawn(wKegShot, 'zombie', 12, 810, 600, 28000);
    const bbf = makeSkillInstance(SKILLS.broadside_of_the_black_flag, 15);
    bbf.treeNodes = ['bbf_riposte_and_keg'];
    const slash = makeSkillInstance(SKILLS.heavy_strike, 20);
    wKegShot.player.skills[0] = bbf;
    wKegShot.player.skills[1] = slash;
    wKegShot.executeSkill(wKegShot.player, bbf, dummy.pos);
    step(wKegShot, secs(1.1)); // keg spawns at 0.65s hold + 0.38s delay = 1.03s
    const keg = wKegShot.actors.find(a => a.owner === wKegShot.player && a.sourceSkillId === 'black_flag_powder_keg' && !a.dead);
    const preSlashLife = dummy.life;
    if (keg) {
      wKegShot.player.pos = vec(keg.pos.x - 20, keg.pos.y);
      dummy.pos = vec(keg.pos.x + 90, keg.pos.y); // outside heavy_strike range, inside 195 keg blast radius!
      wKegShot.actorGridRev++;
      wKegShot.executeSkill(wKegShot.player, slash, keg.pos);
      wKegShot.executeSkill(wKegShot.player, slash, keg.pos);
    }
    const earlyDetonated = !!keg && keg.dead && dummy.life < preSlashLife;
    check('black_flag_powder_keg: striking your own Powder-Keg breaks it and immediately triggers Magazine Detonation',
      earlyDetonated,
      `hadKeg=${!!keg}, kegDead=${keg?.dead}, blastDmg=${(preSlashLife - dummy.life).toFixed(0)}`);
  }

  // Embed beam tetherDamage scaling & embedIcd re-arming on Sky-Lattice Barrage
  {
    const measureBeamDmg = (nodes: string[]): number => {
      const wB = makeRig(311, 'ranger');
      const inst = makeSkillInstance(SKILLS.sky_lattice_barrage, 15);
      inst.treeNodes = nodes;
      wB.player.skills[0] = inst;
      wB.executeSkill(wB.player, inst, vec(1000, 600));
      step(wB, secs(1.15));
      const anchors = wB.actors.filter(a => a.owner === wB.player && a.sourceSkillId === 'sky_lattice_barrage' && !a.dead);
      const midX = (anchors[0].pos.x + anchors[1].pos.x) * 0.5;
      const midY = (anchors[0].pos.y + anchors[1].pos.y) * 0.5;
      const victim = spawn(wB, 'zombie', 12, midX, midY, 50000);
      const pre = victim.life;
      step(wB, secs(0.95));
      return pre - victim.life;
    };
    const baseBeamDmg = measureBeamDmg(['slb_wild_hunt_snare']);
    const tautBeamDmg = measureBeamDmg(['slb_wild_hunt_snare', 'slb_taut_bowstrings']);

    const wRearm = makeRig(312, 'ranger');
    const rInst = makeSkillInstance(SKILLS.sky_lattice_barrage, 15);
    rInst.treeNodes = ['slb_wild_hunt_snare', 'slb_rearming_wires'];
    wRearm.player.skills[0] = rInst;
    wRearm.executeSkill(wRearm.player, rInst, vec(1000, 600));
    step(wRearm, secs(1.15));
    const anchor = wRearm.actors.find(a => a.owner === wRearm.player && a.sourceSkillId === 'sky_lattice_barrage' && !a.dead)!;
    const snareVictim = spawn(wRearm, 'zombie', 12, anchor.pos.x + 30, anchor.pos.y, 28000);
    const preSnapLife = snareVictim.life;
    wRearm.player.pos = vec(anchor.pos.x, anchor.pos.y);
    wRearm.actorGridRev++;
    step(wRearm, secs(0.1));
    const survivedStepOn = !anchor.dead && snareVictim.life < preSnapLife;

    check('sky_lattice_barrage polish: Taut Razor-Strings scales beam damage (+35% more) and Enduring Trip-Loom re-arms stepped-on anchors without consuming them',
      baseBeamDmg > 0 && tautBeamDmg > baseBeamDmg * 1.25 && survivedStepOn,
      `baseBeam=${baseBeamDmg.toFixed(1)}, tautBeam=${tautBeamDmg.toFixed(1)}, survivedStepOn=${survivedStepOn}`);
  }

  // All-In Royal Flush multi-saw physics & expanded Pass 3 preview rows
  {
    const wSaw = makeRig(313, 'sharper');
    const boss = spawn(wSaw, 'zombie', 15, 855, 600, 80000);
    const flush = makeSkillInstance(SKILLS.dead_mans_hand, 15);
    flush.treeNodes = ['dmh_all_in_royal_flush'];
    wSaw.player.skills[0] = flush;
    wSaw.executeSkill(wSaw.player, flush, boss.pos);
    let damageFrames = 0;
    let lastLife = boss.life;
    for (let i = 0; i < secs(3.9); i++) {
      wSaw.update(DT);
      if (boss.life < lastLife - 0.01) {
        damageFrames++;
        lastLife = boss.life;
      }
    }

    const dmhBase = makeSkillInstance(SKILLS.dead_mans_hand, 15);
    const pDmhBase = previewSkill(wPrev.player, dmhBase);
    const pDmhFlush = previewSkill(wPrev.player, flush);
    const slbRearm = makeSkillInstance(SKILLS.sky_lattice_barrage, 15);
    slbRearm.treeNodes = ['slb_wild_hunt_snare', 'slb_taut_bowstrings', 'slb_rearming_wires'];
    const pSlbRearm = previewSkill(wPrev.player, slbRearm);
    const gnBase = makeSkillInstance(SKILLS.gloaming_nocturne, 15);
    const pGn = previewSkill(wPrev.player, gnBase);
    const kegPrev = previewSkill(wPrev.player, makeSkillInstance(SKILLS.black_flag_powder_keg, 15));

    check("dead_mans_hand Royal Flush & tooltip polish: slow-homing razor-saws hit 5+ times and preview swaps Return Flight -> Projectile Duration + Re-hit, Backstab, Hatch, and Re-arm",
      damageFrames >= 5
      && pDmhBase.rows.some(r => r.key === 'projReturnMode')
      && !pDmhFlush.rows.some(r => r.key === 'projReturnMode')
      && pDmhFlush.rows.some(r => r.key === 'projectileDuration' && (r.note ?? '').includes('re-hits every'))
      && pSlbRearm.rows.some(r => r.key === 'projPlant' && (r.note ?? '').includes('re-arms every'))
      && pGn.rows.some(r => r.key === 'backstabMult')
      && pGn.rows.some(r => r.key === 'blinkRange' && (r.note ?? '').includes('erupts on departure'))
      && kegPrev.rows.some(r => r.key === 'constructHatch'),
      `sawHitFrames=${damageFrames}`);
  }

  // Monster SAME DOOR parity
  {
    const wEnemy = makeRig(303, 'warrior');
    const boss = spawn(wEnemy, 'zombie', 15, 780, 600, 30000);
    feed(boss);
    const bossUlt = makeSkillInstance(SKILLS.imperial_death_warrant, 10);
    boss.skills[0] = bossUlt;
    wEnemy.useSkill(boss, bossUlt, wEnemy.player.pos);
    step(wEnemy, secs(0.5));
    check('same door: enemy caster firing Pass 3 Ultimate triggers enemy-side telegraph eyecatch',
      wEnemy.eyecatch?.skillId === 'imperial_death_warrant' && wEnemy.eyecatch?.side === 'enemy',
      JSON.stringify(wEnemy.eyecatch));
  }
}

console.log(failed ? `\n${failed} FAILURES` : '\nALL PASS');
process.exit(failed ? 1 : 0);
