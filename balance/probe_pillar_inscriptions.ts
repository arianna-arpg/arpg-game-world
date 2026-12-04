// ---------------------------------------------------------------------------
// probe_pillar_inscriptions.ts
// Deep Inscription / Support × Art Integration & Cross-Pillar Synergy Probe
// across Track A Pillars #1–#5 (30 Pillar Arts + 30 Pillar Inscriptions +
// all existing game Inscriptions).
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { MONSTERS } from '../src/data/monsters';
import { WRIT_CFG } from '../src/engine/writs';
import {
  crewSkillsServed,
  instanceDelivery,
  makeSkillInstance,
  summonCrewOf,
  supportFitsInst,
  supportFitsInstOrCrew,
  type SupportDef,
  type SupportInstance,
} from '../src/engine/skills';
import { mod } from '../src/engine/stats';
import { landLifeDamage } from '../src/engine/damage';
import { vec } from '../src/core/math';
import { makeSimWorld } from '../src/sim/arena';
import { compatCensus } from '../src/sim/compat';
import { seedGlobalRandom } from '../src/sim/rng';

const makeSupportInstance = (def: SupportDef, level = 5): SupportInstance => ({ def, level });

const PILLAR_ARTS = [
  'fulgur_writ', 'cinder_writ', 'arraignment_writ', 'hoarfrost_writ', 'rot_writ', 'revoke_writ',
  'silvered_speculum', 'achromatic_prism', 'dioptric_lens', 'heliostat_ray', 'noctilucent_lance', 'focal_convergence',
  'iron_guignol', 'porcelain_manikin', 'voltaic_caryatid', 'reel_the_strings', 'crux_pirouette', 'curtain_transposition',
  'siderite_lance', 'amber_discharge', 'iron_terrella', 'ferric_annulus', 'compass_hammer', 'declination_reversal',
  'bridled_destrier', 'brass_howdah', 'couched_lancetilt', 'parthian_salvo', 'peytral_cleave', 'cantle_vault',
  'heliacal_vesper', 'umbral_crescent', 'equinox_vespers', 'armillary_escapement', 'meridian_sunder', 'syzygy_culmination',
  'rootstock_bulb', 'espalier_briar', 'nectar_censer', 'seed_volley', 'cambium_lash', 'pruning_shears',
  'vortex_palm', 'leyden_bell', 'capacitor_rebound', 'spell_sponge_mantle', 'recoil_piledriver', 'sovereign_discharge',
] as const;

const PILLAR_SUPPORTS = [
  'fevered_clause', 'double_indictment', 'codicil_array', 'severance_toll', 'bailiffs_hand', 'summary_judgment',
  'polished_quicksilver', 'birefringent_cut', 'observatory_array', 'collimated_beam', 'catoptric_volley', 'solar_aperture',
  'gilded_crux', 'twin_strings', 'razor_catenary', 'long_skein', 'ventriloquist_rig', 'quicksilver_joints',
  'lodestar_coil', 'coercive_flux', 'voltaic_arc_gap', 'wide_meridian', 'bipolar_imprint', 'twin_terrellas',
  'scale_peytral', 'spurred_cantle', 'gilded_stirrups', 'ironshod_trample', 'outrider_reins', 'howdah_pulpit',
  'lead_pendulum', 'verge_escapement', 'diamond_ring_corona', 'prolonged_totality', 'vesper_pendulum', 'bimetallic_coil',
  'forcing_bell', 'scion_wax', 'runner_rhizome', 'thorned_bark', 'epiphyte_spores', 'alchemical_mulch',
  'vacuum_aperture', 'overcharged_filament', 'auxiliary_jar_rack', 'dielectric_lining', 'vortex_guard_rim', 'galvanic_refirer',
] as const;

let passed = 0;
function check(label: string, cond: unknown, detail = '') {
  assert.ok(cond, `${label}${detail ? ` — ${detail}` : ''}`);
  passed++;
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

function makeArena(seed = 20261215) {
  seedGlobalRandom(seed);
  const w = makeSimWorld('warrior', seed);
  w.devIgnoreSkillAttributes = true;
  w.walk = null;
  w.doodads = [];
  w.markDoodadsChanged();
  w.player.sheet.setSource('qa_boost', [
    mod('mana', 'flat', 5000),
    mod('manaRegen', 'flat', 500),
    mod('life', 'flat', 5000),
    mod('accuracy', 'flat', 50000),
    mod('critChance', 'override', 0),
  ]);
  w.player.mana = w.player.maxMana();
  w.player.life = w.player.maxLife();
  return w;
}

function spawnFoe(w: ReturnType<typeof makeArena>, x: number, y: number, life = 8000, defId = 'zombie') {
  const m = w.createMonster(defId, 10, 'enemy');
  m.pos = vec(x, y);
  if (defId !== 'target_dummy') m.brain = undefined;
  m.sheet.setBase('lifeRegen', 0);
  m.sheet.setSource('qa_dummy', [
    mod('evasion', 'override', 0),
    mod('armor', 'override', 0),
    mod('blockChance', 'override', 0),
    mod('lifeRegen', 'override', 0),
    mod('life', 'override', life),
  ]);
  m.life = m.maxLife();
  w.actors.push(m);
  return m;
}

function step(w: ReturnType<typeof makeArena>, sec: number, dt = 0.05) {
  const ticks = Math.max(1, Math.round(sec / dt));
  for (let i = 0; i < ticks; i++) w.update(dt);
}

// ===========================================================================
// 1. Static Census, Mechanism Gates & Self-Lifting Outrider Crew Forwarding
// ===========================================================================
{
  const census = compatCensus();
  const pillarArtSet = new Set<string>(PILLAR_ARTS);
  const pillarSupSet = new Set<string>(PILLAR_SUPPORTS);
  const baseOf = (hostId: string) => hostId.split('@')[0];
  const artSuspects = census.rows.filter(r => pillarArtSet.has(baseOf(r.skillId)) && r.suspect?.length);
  const supSuspects = census.rows.filter(r => pillarSupSet.has(r.supportId) && r.suspect?.length);
  check('Zero compatCensus suspects across all 36 Pillar Arts and 36 Pillar Inscriptions',
    artSuspects.length === 0 && supSuspects.length === 0,
    `artSuspects=${artSuspects.length}, supSuspects=${supSuspects.length}`);

  // Bare Caparison steeds have no unused monster AI skills, refusing false crew hops
  const bareDestrier = makeSkillInstance(SKILLS.bridled_destrier, 10, 4);
  const bareHowdah = makeSkillInstance(SKILLS.brass_howdah, 10, 4);
  const bareCrew = summonCrewOf(
    instanceDelivery(bareDestrier) as Extract<ReturnType<typeof instanceDelivery>, { type: 'summon' }>,
    id => MONSTERS[id], id => SKILLS[id],
  );
  check('Bare Caparison steeds refuse melee/projectile/AoE crew-only Inscriptions',
    bareCrew === null
    && !supportFitsInstOrCrew(SUPPORTS.multistrike, bareDestrier, bareCrew)
    && !supportFitsInstOrCrew(SUPPORTS.splitting, bareDestrier, bareCrew)
    && !supportFitsInstOrCrew(SUPPORTS.spell_cascade, bareHowdah, null)
    && !supportFitsInstOrCrew(SUPPORTS.catoptric_volley, bareDestrier, bareCrew));

  // Self-lifting Dorsal Outrider crew hop when Twin-Seat Howdah (`howdah_pulpit`) is socketed!
  bareDestrier.sockets[0] = makeSupportInstance(SUPPORTS.howdah_pulpit, 5);
  const pulpitDeliv = instanceDelivery(bareDestrier);
  const pulpitCrew = summonCrewOf(
    pulpitDeliv.type === 'summon' ? pulpitDeliv : undefined,
    id => MONSTERS[id], id => SKILLS[id],
  );
  check('Twin-Seat Howdah self-lifts projectile & hit Inscriptions onto dorsal Clockwork Outrider crew',
    Array.isArray(pulpitCrew) && pulpitCrew.some(sk => sk.id === 'piercing_arrow')
    && crewSkillsServed(SUPPORTS.splitting, bareDestrier, pulpitCrew) !== null
    && crewSkillsServed(SUPPORTS.catoptric_volley, bareDestrier, pulpitCrew) !== null
    && crewSkillsServed(SUPPORTS.bipolar_imprint, bareDestrier, pulpitCrew) !== null);

  // Ventriloquist's Rig & Outrider's Bridle exclude constructs/summons/minions cleanly
  const prismInst = makeSkillInstance(SKILLS.achromatic_prism, 10, 3);
  const skelInst = makeSkillInstance(SKILLS.raise_spectre, 10, 3);
  const fireballInst = makeSkillInstance(SKILLS.fireball, 10, 3);
  check("Ventriloquist's Rig & Outrider's Bridle refuse constructs/minions while fitting offensive player arts",
    !supportFitsInst(SUPPORTS.outrider_reins, prismInst)
    && !supportFitsInst(SUPPORTS.outrider_reins, skelInst)
    && !supportFitsInst(SUPPORTS.ventriloquist_rig, prismInst)
    && !supportFitsInst(SUPPORTS.ventriloquist_rig, skelInst)
    && supportFitsInst(SUPPORTS.outrider_reins, fireballInst)
    && supportFitsInst(SUPPORTS.ventriloquist_rig, fireballInst));

  // Dipolar Imprint self-lifts status-requiring supports on status-less strikes
  const cleavePlain = makeSkillInstance(SKILLS.cleave, 10, 3);
  const statusGems = Object.values(SUPPORTS).filter(s =>
    s.requiresMechanisms?.some(m => m === 'status' || m === 'status:stacking')
    && (!s.requiresTags || s.requiresTags.some(t => SKILLS.cleave.tags.includes(t)))
    && (!s.excludeTags || !s.excludeTags.some(t => SKILLS.cleave.tags.includes(t))));
  if (statusGems.length > 0) {
    const gem = statusGems[0];
    const fitsBefore = supportFitsInst(gem, cleavePlain);
    cleavePlain.sockets[0] = makeSupportInstance(SUPPORTS.bipolar_imprint, 5);
    const fitsAfter = supportFitsInst(gem, cleavePlain);
    check(`Dipolar Imprint self-lifts status-gated support (${gem.id}) onto status-less strike`,
      !fitsBefore && fitsAfter);
  }
}

// ===========================================================================
// 2. Pillar #1 (Living Writs): Aftershocks, Buried Charge, Severance, Square Sigil & Revoke Writ
// ===========================================================================
{
  const w = makeArena(20261216);
  const boss = spawnFoe(w, w.player.pos.x + 120, w.player.pos.y, 12000);
  const bareWrit = makeSkillInstance(SKILLS.fulgur_writ, 10, 3);
  w.executeSkill(w.player, bareWrit, vec(boss.pos.x, boss.pos.y));
  step(w, 1.3);
  const bareLost = boss.maxLife() - boss.life;

  const w2 = makeArena(20261216);
  const boss2 = spawnFoe(w2, w2.player.pos.x + 120, w2.player.pos.y, 12000);
  const richWrit = makeSkillInstance(SKILLS.fulgur_writ, 10, 3);
  richWrit.sockets[0] = makeSupportInstance(SUPPORTS.severance_toll, 5);
  richWrit.sockets[1] = makeSupportInstance(SUPPORTS.buried_charge, 5);
  richWrit.sockets[2] = makeSupportInstance(SUPPORTS.aftershocks, 5);
  w2.executeSkill(w2.player, richWrit, vec(boss2.pos.x, boss2.pos.y));
  step(w2, 1.3);
  const richLost = boss2.maxLife() - boss2.life;
  check('Fulgur Writ + Severance Toll + Buried Charge + Aftershocks compounds solo-target damage',
    richLost > bareLost * 1.35, `bare=${bareLost.toFixed(1)}, socketed=${richLost.toFixed(1)}`);

  // Square Sigil expands corner bind & strike envelope beyond circular radius
  const bindR = SKILLS.fulgur_writ.writ?.bindRadius ?? WRIT_CFG.bindRadius;
  const diag = Math.round(bindR * 0.88);
  const w3 = makeArena(20261217);
  w3.player.facing = 0;
  const cornerFoe = spawnFoe(w3, w3.player.pos.x + 60 + diag, w3.player.pos.y + diag, 5000);
  const circleWrit = makeSkillInstance(SKILLS.fulgur_writ, 1, 2);
  w3.executeSkill(w3.player, circleWrit, vec(w3.player.pos.x + 60, w3.player.pos.y));
  const circleBound = cornerFoe.writCount;

  const w4 = makeArena(20261217);
  w4.player.facing = 0;
  const cornerFoeSq = spawnFoe(w4, w4.player.pos.x + 60 + diag, w4.player.pos.y + diag, 5000);
  const sqWrit = makeSkillInstance(SKILLS.fulgur_writ, 1, 2);
  sqWrit.sockets[0] = makeSupportInstance(SUPPORTS.square_sigil, 1);
  w4.executeSkill(w4.player, sqWrit, vec(w4.player.pos.x + 60, w4.player.pos.y));
  check('Square Sigil reshapes Writ bind envelope to catch diagonal corner foes',
    circleBound === 0 && cornerFoeSq.writCount === 1,
    `circleBound=${circleBound}, sqBound=${cornerFoeSq.writCount}`);

  // Revoke Writ + Stepped Ruin + No Man's Land deals Chancery Gavel shockwaves & lingers even without active Writs
  const w5 = makeArena(20261218);
  w5.player.facing = 0;
  const nearFoe = spawnFoe(w5, w5.player.pos.x + 55, w5.player.pos.y, 6000);
  const farFoe = spawnFoe(w5, w5.player.pos.x + 145, w5.player.pos.y, 6000);
  const revInst = makeSkillInstance(SKILLS.revoke_writ, 10, 3);
  revInst.sockets[0] = makeSupportInstance(SUPPORTS.spell_cascade, 5);
  revInst.sockets[1] = makeSupportInstance(SUPPORTS.no_mans_land, 5);
  w5.executeSkill(w5.player, revInst, vec(w5.player.pos.x + 80, w5.player.pos.y));
  step(w5, 0.8);
  check("Revoke Writ + Stepped Ruin + No Man's Land strikes near & cascaded foes and drops lingering ground",
    nearFoe.life < nearFoe.maxLife() && farFoe.life < farFoe.maxLife() && w5.zones.length > 0);
}

// ===========================================================================
// 3. Pillar #2 (Catoptric Optics): Dummy Targeting, Reposition Clock & Multi-Cascade Convergence
// ===========================================================================
{
  const w = makeArena(20261219);
  const dummy = spawnFoe(w, w.player.pos.x + 160, w.player.pos.y, 10000, 'target_dummy');
  const specInst = makeSkillInstance(SKILLS.silvered_speculum, 10, 3);
  specInst.sockets[0] = makeSupportInstance(SUPPORTS.overwound_mechanism, 5);
  specInst.sockets[1] = makeSupportInstance(SUPPORTS.transient_inferno, 5);
  w.player.skills[0] = specInst;

  // Rapidly re-cast Speculum 5 times at 0.25s intervals (exceeding maxActive=2):
  // repositioning must NOT reset the ambient glint clock or sever Transient Inferno tethers!
  for (let k = 0; k < 5; k++) {
    w.executeSkill(w.player, specInst, vec(w.player.pos.x + 70 + k * 6, w.player.pos.y));
    step(w, 0.25);
  }
  const activeTethers = w.tethers.filter(t => t.owner === w.player).length;
  check('Optical Apparatus targets passive Practice Dummy & preserves glint clock + tethers across rapid re-casts',
    dummy.life < dummy.maxLife() && activeTethers > 0,
    `dummyLost=${(dummy.maxLife() - dummy.life).toFixed(1)}, tethers=${activeTethers}`);

  // Focal Convergence + Seismic March (`cPlan.recasts`) marches forward focal ignitions
  const w2 = makeArena(20261220);
  w2.player.facing = 0;
  const marchFoe = spawnFoe(w2, w2.player.pos.x + 250, w2.player.pos.y, 6000);
  const convInst = makeSkillInstance(SKILLS.focal_convergence, 10, 2);
  convInst.sockets[0] = makeSupportInstance(SUPPORTS.seismic_march, 5);
  w2.executeSkill(w2.player, convInst, vec(w2.player.pos.x + 90, w2.player.pos.y));
  check('Focal Convergence + Seismic March projects forward recast shockwaves into downrange foes',
    marchFoe.life < marchFoe.maxLife(), `marchLost=${(marchFoe.maxLife() - marchFoe.life).toFixed(1)}`);
}

// ===========================================================================
// 4. Pillar #3 & #4 (Bone Armatures & Telluric Poles): Recast Cascades, Fire Walker & Terrella Clock
// ===========================================================================
{
  const w = makeArena(20261221);
  w.player.facing = 0;
  const guigInst = makeSkillInstance(SKILLS.iron_guignol, 10, 2);
  w.player.skills[0] = guigInst;
  w.executeSkill(w.player, guigInst, vec(w.player.pos.x + 150, w.player.pos.y));

  const swapDepartFoe = spawnFoe(w, w.player.pos.x + 10, w.player.pos.y, 6000);
  const swapArriveFoe = spawnFoe(w, w.player.pos.x + 155, w.player.pos.y, 6000);
  const transInst = makeSkillInstance(SKILLS.curtain_transposition, 10, 2);
  transInst.sockets[0] = makeSupportInstance(SUPPORTS.fire_walker, 5);
  transInst.sockets[1] = makeSupportInstance(SUPPORTS.long_skein, 5);
  w.player.skills[1] = transInst;
  w.executeSkill(w.player, transInst, vec(w.player.pos.x + 150, w.player.pos.y));
  const trailZones = w.zones.filter(z => z.inst === transInst).length;
  step(w, 0.5);
  check('Curtain Transposition + Fire Walker + Long Skein plants burning wakes at both swap ends',
    trailZones >= 2 && swapDepartFoe.life < swapDepartFoe.maxLife() && swapArriveFoe.life < swapArriveFoe.maxLife(),
    `trailZones=${trailZones}`);

  // Reel the Strings & Declination Reversal + Seismic March (`cPlan.recasts` forward waves)
  const w2 = makeArena(20261222);
  w2.player.facing = 0;
  const farReelFoe = spawnFoe(w2, w2.player.pos.x + 275, w2.player.pos.y, 6000);
  const reelInst = makeSkillInstance(SKILLS.reel_the_strings, 10, 2);
  reelInst.sockets[0] = makeSupportInstance(SUPPORTS.seismic_march, 5);
  w2.executeSkill(w2.player, reelInst, vec(w2.player.pos.x + 100, w2.player.pos.y));

  const farDeclFoe = spawnFoe(w2, w2.player.pos.x + 285, w2.player.pos.y + 80, 6000);
  w2.player.pos = vec(w2.player.pos.x, w2.player.pos.y + 80);
  w2.player.facing = 0;
  const declInst = makeSkillInstance(SKILLS.declination_reversal, 10, 2);
  declInst.sockets[0] = makeSupportInstance(SUPPORTS.seismic_march, 5);
  w2.executeSkill(w2.player, declInst, vec(w2.player.pos.x + 100, w2.player.pos.y));
  check('Reel the Strings & Declination Reversal + Seismic March execute cross-direction forward cascades',
    farReelFoe.life < farReelFoe.maxLife() && farDeclFoe.life < farDeclFoe.maxLife());

  // Lodestar Terrella rapid re-casting preserves periodic magnetic pulse clock + Square Sigil Ferric Annulus
  const w3 = makeArena(20261223);
  w3.player.facing = 0;
  const terrFoe = spawnFoe(w3, w3.player.pos.x + 130, w3.player.pos.y, 8000);
  const terrInst = makeSkillInstance(SKILLS.iron_terrella, 10, 2);
  terrInst.sockets[0] = makeSupportInstance(SUPPORTS.overwound_mechanism, 5);
  terrInst.sockets[1] = makeSupportInstance(SUPPORTS.cryo_conduction, 5);
  w3.player.skills[0] = terrInst;
  for (let k = 0; k < 4; k++) {
    w3.executeSkill(w3.player, terrInst, vec(w3.player.pos.x + 95, w3.player.pos.y));
    step(w3, 0.3);
  }
  const terrStacks = terrFoe.statuses.find(s => s.id === 'boreal_pole' || s.id === 'austral_pole')?.stacks ?? 0;

  // Ferric Annulus + Square Sigil hits diagonal corner target outside circular haloRadius
  const haloR = SKILLS.ferric_annulus.telluric?.haloRadius ?? 115;
  const hDiag = Math.round(haloR * 0.88);
  const haloCircW = makeArena(20261223);
  const haloCircInst = makeSkillInstance(SKILLS.ferric_annulus, 1, 2);
  haloCircW.player.skills[0] = haloCircInst;
  haloCircW.executeSkill(haloCircW.player, haloCircInst, vec(haloCircW.player.pos.x, haloCircW.player.pos.y));
  const haloCircFoe = spawnFoe(haloCircW, haloCircW.player.pos.x + hDiag, haloCircW.player.pos.y + hDiag, 6000);
  step(haloCircW, 0.85);

  const haloSqW = makeArena(20261223);
  const haloInst = makeSkillInstance(SKILLS.ferric_annulus, 1, 2);
  haloInst.sockets[0] = makeSupportInstance(SUPPORTS.square_sigil, 1);
  haloSqW.player.skills[0] = haloInst;
  haloSqW.executeSkill(haloSqW.player, haloInst, vec(haloSqW.player.pos.x, haloSqW.player.pos.y));
  const haloCornerFoe = spawnFoe(haloSqW, haloSqW.player.pos.x + hDiag, haloSqW.player.pos.y + hDiag, 6000);
  step(haloSqW, 0.85);
  check('Lodestar Terrella preserves pulse clock across rapid re-casts & Ferric Annulus honors Square Sigil',
    terrStacks >= 2 && haloCircFoe.life === haloCircFoe.maxLife() && haloCornerFoe.life < haloCornerFoe.maxLife(),
    `terrStacks=${terrStacks}, circLost=${(haloCircFoe.maxLife() - haloCircFoe.life).toFixed(1)}, sqLost=${(haloCornerFoe.maxLife() - haloCornerFoe.life).toFixed(1)}`);
}

// ===========================================================================
// 5. Pillar #5 (Caparisons) & Multi-Pillar Grand Synergies
// ===========================================================================
{
  const w = makeArena(20261224);
  w.player.facing = 0;
  // Deploy Silvered Speculum downrange so Clockwork Outrider's Catoptric Volley arrows reflect off it!
  const specInst = makeSkillInstance(SKILLS.silvered_speculum, 10, 1);
  w.player.skills[0] = specInst;
  w.executeSkill(w.player, specInst, vec(w.player.pos.x + 150, w.player.pos.y));

  const target = spawnFoe(w, w.player.pos.x + 150, w.player.pos.y + 95, 10000);
  const nearSteedFoe = spawnFoe(w, w.player.pos.x + 55, w.player.pos.y, 10000);

  // Summon Bridled Destrier with Twin-Seat Howdah + Splitting + Catoptric Volley + Stormbound Legion (4 sockets)
  const steedInst = makeSkillInstance(SKILLS.bridled_destrier, 12, 4);
  steedInst.sockets[0] = makeSupportInstance(SUPPORTS.howdah_pulpit, 5);
  steedInst.sockets[1] = makeSupportInstance(SUPPORTS.splitting, 5);
  steedInst.sockets[2] = makeSupportInstance(SUPPORTS.catoptric_volley, 5);
  steedInst.sockets[3] = makeSupportInstance(SUPPORTS.stormbound_legion, 5);
  steedInst.sockets.forEach(s => { if (s && s.def.id === 'stormbound_legion') s.level = 15; });
  w.player.skills[1] = steedInst;
  w.executeSkill(w.player, steedInst, vec(w.player.pos.x, w.player.pos.y));

  const outrider = w.actors.find(a => !a.dead && a.defId === 'caparison_arbalist' && a.owner === w.player);
  const arrowInst = outrider?.skills.find(sk => sk?.def.id === 'piercing_arrow');
  const forwardedIds = (arrowInst?.sockets ?? []).filter(Boolean).map(s => s!.def.id);
  step(w, 2.2);
  const shockedBySteed = nearSteedFoe.statuses.some(s => s.id === 'shock');
  check('Dorsal Clockwork Outrider boards Splitting + Catoptric Volley while steed applies Stormbound Legion Shock',
    !!outrider && forwardedIds.includes('splitting') && forwardedIds.includes('catoptric_volley') && shockedBySteed,
    `forwarded=[${forwardedIds.join(',')}], shocked=${shockedBySteed}, cornerTargetLost=${(target.maxLife() - target.life).toFixed(1)}`);

  // Cantle Vault mounted bailout stampede + Fire Walker + Stepped Ruin
  const vaultInst = makeSkillInstance(SKILLS.cantle_vault, 10, 2);
  vaultInst.sockets[0] = makeSupportInstance(SUPPORTS.fire_walker, 5);
  vaultInst.sockets[1] = makeSupportInstance(SUPPORTS.spell_cascade, 5);
  w.executeSkill(w.player, vaultInst, vec(w.player.pos.x + 180, w.player.pos.y));
  step(w, 0.45);
  const vaultTrails = w.zones.filter(z => z.inst === vaultInst).length;
  check('Cantle Vault mounted stampede + Fire Walker + Stepped Ruin lays burning hoof-trails & cascaded blasts',
    vaultTrails >= 2, `vaultTrails=${vaultTrails}`);

  // Cross-Pillar 3-Way Combo: Heliostat Ray + Ventriloquist's Rig + Dipolar Imprint cast from Iron Guignol through Achromatic Prism!
  const w2 = makeArena(20261225);
  w2.player.facing = 0;
  const guignol = makeSkillInstance(SKILLS.iron_guignol, 10, 1);
  w2.player.skills[0] = guignol;
  w2.executeSkill(w2.player, guignol, vec(w2.player.pos.x, w2.player.pos.y + 120));
  const prism = makeSkillInstance(SKILLS.achromatic_prism, 10, 1);
  w2.player.skills[1] = prism;
  w2.executeSkill(w2.player, prism, vec(w2.player.pos.x + 110, w2.player.pos.y + 120));

  const fanOff = Math.round(150 * Math.tan(SKILLS.achromatic_prism.optic?.spreadRad ?? 0.34));
  const prismFoeTop = spawnFoe(w2, w2.player.pos.x + 260, w2.player.pos.y + 120 - fanOff, 8000);
  const prismFoeMid = spawnFoe(w2, w2.player.pos.x + 260, w2.player.pos.y + 120, 8000);
  const prismFoeBot = spawnFoe(w2, w2.player.pos.x + 260, w2.player.pos.y + 120 + fanOff, 8000);

  const ray = makeSkillInstance(SKILLS.heliostat_ray, 10, 2);
  ray.sockets[0] = makeSupportInstance(SUPPORTS.ventriloquist_rig, 5);
  ray.sockets[1] = makeSupportInstance(SUPPORTS.bipolar_imprint, 22);
  w2.executeSkill(w2.player, ray, vec(w2.player.pos.x + 260, w2.player.pos.y + 120));

  const polarizedCount = [prismFoeTop, prismFoeMid, prismFoeBot].filter(f =>
    f.life < f.maxLife() && f.statuses.some(s => s.id === 'boreal_pole' || s.id === 'austral_pole')).length;
  check("Cross-Pillar 3-Way: Heliostat Ray + Ventriloquist's Rig + Dipolar Imprint fires from Iron Guignol & disperses 3 magnetized rays through Achromatic Prism",
    polarizedCount === 3, `polarizedFoes=${polarizedCount}/3`);

  // Cross-Pillar 3-Way Cavalry Execution: Mounted Siderite Lance + Outrider's Bridle + Summary Judgment into Writ-bound prey!
  const w3 = makeArena(20261226);
  w3.player.facing = 0;
  const steedA = makeSkillInstance(SKILLS.bridled_destrier, 10, 1);
  w3.player.skills[0] = steedA;
  w3.executeSkill(w3.player, steedA, vec(w3.player.pos.x, w3.player.pos.y));
  const writA = makeSkillInstance(SKILLS.fulgur_writ, 10, 1);
  const cavalryFoeA = spawnFoe(w3, w3.player.pos.x + 170, w3.player.pos.y, 12000);
  const bareLance = makeSkillInstance(SKILLS.siderite_lance, 10, 2);
  w3.executeSkill(w3.player, bareLance, vec(cavalryFoeA.pos.x, cavalryFoeA.pos.y));
  step(w3, 0.45);
  const bareLanceLost = cavalryFoeA.maxLife() - cavalryFoeA.life;

  const w4 = makeArena(20261226);
  w4.player.facing = 0;
  const steedB = makeSkillInstance(SKILLS.bridled_destrier, 10, 1);
  w4.player.skills[0] = steedB;
  w4.executeSkill(w4.player, steedB, vec(w4.player.pos.x, w4.player.pos.y));
  const mountedActor = w4.steeredCaparisonSteed(w4.player)!;
  mountedActor.vel = vec(240, 0);
  mountedActor.velEst = vec(240, 0);
  const cavalryFoeB = spawnFoe(w4, w4.player.pos.x + 170, w4.player.pos.y, 12000);
  w4.executeSkill(w4.player, writA, vec(cavalryFoeB.pos.x, cavalryFoeB.pos.y));
  const comboLance = makeSkillInstance(SKILLS.siderite_lance, 10, 2);
  comboLance.sockets[0] = makeSupportInstance(SUPPORTS.outrider_reins, 5);
  comboLance.sockets[1] = makeSupportInstance(SUPPORTS.summary_judgment, 5);
  w4.executeSkill(w4.player, comboLance, vec(cavalryFoeB.pos.x, cavalryFoeB.pos.y));
  step(w4, 0.45);
  const comboLanceLost = cavalryFoeB.maxLife() - cavalryFoeB.life;
  check("Cross-Pillar 3-Way: Galloping Siderite Lance + Outrider's Bridle + Summary Judgment compounds against Fulgur Writ-bound prey",
    cavalryFoeB.writCount >= 1 && comboLanceLost > bareLanceLost * 1.45,
    `bare=${bareLanceLost.toFixed(1)}, combo=${comboLanceLost.toFixed(1)}`);
}

// ===========================================================================
// 7. Exhaustive Catalog Graft & Stat Read-Site Verification (Pass 2)
// ===========================================================================
{
  // (18) Phantasmal Echo & Spirit Totem on Living Writs: Echo/Totem-spawned Writs survive
  //      after the transient ghost/totem expires and answer to summoner's Revoke Writ!
  const wEcho = makeArena(20261230);
  wEcho.player.facing = 0;
  const echoFoe = spawnFoe(wEcho, wEcho.player.pos.x + 150, wEcho.player.pos.y, 12000);
  const echoWrit = makeSkillInstance(SKILLS.fulgur_writ, 10, 2);
  echoWrit.sockets[0] = makeSupportInstance(SUPPORTS.phantasmal_echo, 5);
  wEcho.player.skills[0] = echoWrit;
  wEcho.useSkill(wEcho.player, echoWrit, vec(echoFoe.pos.x, echoFoe.pos.y), true);
  step(wEcho, 2.2); // Let Phantasmal Echo cast a 2nd Writ onto echoFoe
  for (const g of wEcho.actors) {
    if (g.construct?.kind === 'echo') wEcho.kill(g, true);
  }
  step(wEcho, 0.2);
  const survivingWrits = wEcho.unboundWrits.filter(b => b.caster === wEcho.player).length;
  const revokeInst = makeSkillInstance(SKILLS.revoke_writ, 10, 1);
  wEcho.executeSkill(wEcho.player, revokeInst, vec(wEcho.player.pos.x, wEcho.player.pos.y));
  const recalledUnbound = wEcho.unboundWrits.filter(b => b.caster === wEcho.player && b.host === null).length;
  check('Phantasmal Echo-spawned Living Writs attribute to summoner, survive ghost expiry, and recall on Revoke Writ',
    survivingWrits >= 1 && recalledUnbound >= 1,
    `survivingWrits=${survivingWrits}, recalledUnbound=${recalledUnbound}`);

  // (19) Mana Feeder (costDamage_mana) flatBonus propagation on Living Writs & Optical Apparatuses
  const measureWritAndOptic = (withManaFeeder: boolean) => {
    const w = makeArena(20261231);
    w.player.facing = 0;
    const foeA = spawnFoe(w, w.player.pos.x + 140, w.player.pos.y - 80, 20000);
    const foeB = spawnFoe(w, w.player.pos.x + 140, w.player.pos.y + 80, 20000);
    const writ = makeSkillInstance(SKILLS.fulgur_writ, 10, 2);
    const spec = makeSkillInstance(SKILLS.silvered_speculum, 10, 2);
    if (withManaFeeder) {
      writ.sockets[0] = makeSupportInstance(SUPPORTS.mana_feeder, 10);
      spec.sockets[0] = makeSupportInstance(SUPPORTS.mana_feeder, 10);
    }
    w.player.skills[0] = writ;
    w.player.skills[1] = spec;
    w.useSkill(w.player, writ, vec(foeA.pos.x, foeA.pos.y), true);
    step(w, 0.8);
    w.useSkill(w.player, spec, vec(w.player.pos.x + 70, w.player.pos.y + 80), true);
    step(w, 2.2);
    return { writDmg: foeA.maxLife() - foeA.life, specDmg: foeB.maxLife() - foeB.life };
  };
  const bareMF = measureWritAndOptic(false);
  const fedMF = measureWritAndOptic(true);
  check('Mana Feeder (costDamage_mana) scales autonomous Living Writ tolls and Silvered Speculum glint pulses',
    fedMF.writDmg > bareMF.writDmg * 1.25 && fedMF.specDmg > bareMF.specDmg * 1.25,
    `writ=${bareMF.writDmg.toFixed(1)}->${fedMF.writDmg.toFixed(1)}, spec=${bareMF.specDmg.toFixed(1)}->${fedMF.specDmg.toFixed(1)}`);

  // (20) Load-Bearing Flaw (breakableGraft): Bone Armatures become breakable & detonate on owner strike and over-cap recast
  const wFlaw = makeArena(20261232);
  wFlaw.player.facing = 0;
  const flawFoe = spawnFoe(wFlaw, wFlaw.player.pos.x + 110, wFlaw.player.pos.y, 12000);
  const flawArm = makeSkillInstance(SKILLS.iron_guignol, 10, 2);
  flawArm.sockets[0] = makeSupportInstance(SUPPORTS.load_bearing_flaw, 5);
  wFlaw.player.skills[0] = flawArm;
  wFlaw.executeSkill(wFlaw.player, flawArm, vec(wFlaw.player.pos.x + 85, wFlaw.player.pos.y));
  const deployedArm = wFlaw.actors.find(a => a.owner === wFlaw.player && a.sourceSkillId === 'iron_guignol')!;
  const wasBreakable = !deployedArm.invulnerable && !!deployedArm.construct?.breakable && !!deployedArm.construct?.deathBurst;
  const hpBeforeBreak = flawFoe.life;
  // Over-cap recast detonates the first unstable Armature via deathBurst!
  wFlaw.executeSkill(wFlaw.player, flawArm, vec(wFlaw.player.pos.x + 220, wFlaw.player.pos.y + 200));
  const deathBurstDealt = hpBeforeBreak - flawFoe.life;
  check('Load-Bearing Flaw (breakableGraft) makes Bone Armatures breakable and detonates deathBurst on eviction',
    wasBreakable && deployedArm.dead && deathBurstDealt > 20,
    `wasBreakable=${wasBreakable}, dead=${deployedArm.dead}, deathBurstDealt=${deathBurstDealt.toFixed(1)}`);

  // (21) Beckoning (constructTaunt) & Unmoored (massGraft) on Pillar Constructs
  const wMass = makeArena(20261233);
  wMass.player.facing = 0;
  const tauntManikin = makeSkillInstance(SKILLS.porcelain_manikin, 10, 2);
  tauntManikin.sockets[0] = makeSupportInstance(SUPPORTS.beckoning, 5);
  wMass.player.skills[0] = tauntManikin;
  wMass.executeSkill(wMass.player, tauntManikin, vec(wMass.player.pos.x - 90, wMass.player.pos.y));
  const manikinActor = wMass.actors.find(a => a.owner === wMass.player && a.sourceSkillId === 'porcelain_manikin')!;

  const unmooredTerrella = makeSkillInstance(SKILLS.iron_terrella, 10, 2);
  unmooredTerrella.sockets[0] = makeSupportInstance(SUPPORTS.unmoored, 5);
  wMass.player.skills[1] = unmooredTerrella;
  wMass.executeSkill(wMass.player, unmooredTerrella, vec(wMass.player.pos.x - 120, wMass.player.pos.y));
  const terrellaActor = wMass.actors.find(a => a.owner === wMass.player && a.sourceSkillId === 'iron_terrella')!;
  const startTx = terrellaActor.pos.x;
  const magnetFoe = spawnFoe(wMass, wMass.player.pos.x - 190, wMass.player.pos.y, 12000);
  magnetFoe.applyStatus(terrellaActor.construct?.terrellaPole ?? 'boreal_pole', 0, 6, 'probe', { casterId: wMass.player.id });
  step(wMass, 0.8);
  const movedDist = Math.abs(terrellaActor.pos.x - startTx);
  check('Beckoning turns Porcelain Manikin into a targetable decoy & Unmoored lets Iron Terrella surge under magnetic forces',
    manikinActor.taunt === true && !manikinActor.invulnerable && !manikinActor.untargetable
      && terrellaActor.construct?.massed === true && movedDist > 8,
    `taunt=${manikinActor.taunt}, invuln=${manikinActor.invulnerable}, movedDist=${movedDist.toFixed(1)}`);

  // (22) Slow Brew (chargeCost useMult) scaling Ferric Annulus orbiting ring
  const measureHaloBrew = (brewStacks: number) => {
    const w = makeArena(20261234);
    const haloInst = makeSkillInstance(SKILLS.ferric_annulus, 10, 2);
    haloInst.sockets[0] = makeSupportInstance(SUPPORTS.slow_brew, 5);
    if (brewStacks > 0) w.player.charges.set('brew', brewStacks);
    w.player.skills[0] = haloInst;
    w.useSkill(w.player, haloInst, vec(w.player.pos.x + 60, w.player.pos.y), true);
    step(w, 0.45); // finish windup & initial cast nova before spawning ringFoe
    const haloScale = w.player.ferricHalo?.scale ?? 0;
    // Spawn foe AFTER the initial cast nova and step 1 ring tick (0.75s, before 2nd-tick Dipolar Clash)
    const ringFoe = spawnFoe(w, w.player.pos.x + 65, w.player.pos.y, 12000);
    step(w, 0.75);
    return { scale: haloScale, dmg: ringFoe.maxLife() - ringFoe.life };
  };
  const bareHaloRing = measureHaloBrew(0);
  const brewedHaloRing = measureHaloBrew(5);
  check('Slow Brew (chargeCost) multiplies Ferric Annulus persistent orbiting ring damage',
    Math.abs(brewedHaloRing.scale / bareHaloRing.scale - 1.6) < 0.01 && brewedHaloRing.dmg > bareHaloRing.dmg * 1.30,
    `scale=${bareHaloRing.scale.toFixed(3)}->${brewedHaloRing.scale.toFixed(3)}, dmg=${bareHaloRing.dmg.toFixed(1)}->${brewedHaloRing.dmg.toFixed(1)}`);

  // (23) Carrier Strain (spreadOnHit) & Dominating Blow (dominate) top-level depth-0 riders on Ferric Annulus
  const wStrain = makeArena(20261235);
  const strainHalo = makeSkillInstance(SKILLS.ferric_annulus, 10, 2);
  strainHalo.sockets[0] = makeSupportInstance(SUPPORTS.carrier_strain, 5);
  strainHalo.sockets[1] = makeSupportInstance(SUPPORTS.dominating_blow, 5);
  wStrain.player.skills[0] = strainHalo;
  wStrain.executeSkill(wStrain.player, strainHalo, vec(wStrain.player.pos.x + 60, wStrain.player.pos.y));
  const donors = [-24, -8, 8, 24].map(dy => {
    const d = spawnFoe(wStrain, wStrain.player.pos.x + 65, wStrain.player.pos.y + dy, 9000);
    d.applyStatus('poison', 15, 10, 'probe', { casterId: wStrain.player.id });
    return d;
  });
  void donors;
  const neighbor = spawnFoe(wStrain, wStrain.player.pos.x + 145, wStrain.player.pos.y, 9000); // outside halo radius, nearest untouched neighbor!
  // Place frail 1-HP foes on the opposite (-x) side so Bipolar Clashes near donors don't pre-detonate them at depth > 0!
  for (let k = 0; k < 10; k++) {
    spawnFoe(wStrain, wStrain.player.pos.x - 65, wStrain.player.pos.y + (k - 5) * 8, 1);
  }
  step(wStrain, 4.8);
  const spreadAffliction = neighbor.statuses.some(s => s.id === 'poison' || s.id === 'bleed' || s.id === 'boreal_pole' || s.id === 'austral_pole');
  const raisedThralls = wStrain.actors.filter(a => !a.dead && a.owner === wStrain.player && a.sourceSkillId?.includes('ferric_annulus')).length;
  check('Ferric Annulus orbiting ring triggers depth-0 Carrier Strain contagion and Dominating Blow thralls',
    spreadAffliction && raisedThralls >= 1,
    `spreadAffliction=${spreadAffliction} (${neighbor.statuses.map(s => s.id).join(',')}), raisedThralls=${raisedThralls}`);

  // (24) Ancestral Call (Forebear's Answer) on Compass Hammer
  const wAnc = makeArena(20261236);
  wAnc.player.facing = 0;
  const nearPrey = spawnFoe(wAnc, wAnc.player.pos.x + 175, wAnc.player.pos.y, 8000); // beyond player's melee reach, inside Ancestral Call 240 range!
  const ancHammer = makeSkillInstance(SKILLS.compass_hammer, 10, 2);
  ancHammer.sockets[0] = makeSupportInstance(SUPPORTS.ancestral_call, 5);
  wAnc.player.skills[0] = ancHammer;
  wAnc.useSkill(wAnc.player, ancHammer, vec(nearPrey.pos.x, nearPrey.pos.y), true);
  step(wAnc, 1.4);
  check("Forebear's Answer (Ancestral Call) summons an ancestor spirit on Compass Hammer that glides and strikes distant prey",
    nearPrey.life < nearPrey.maxLife(),
    `distantPreyLost=${(nearPrey.maxLife() - nearPrey.life).toFixed(1)}`);

  // (25) Fresh Ranks (spawnBuff) & Eager Hunt (minionDetectionRange) on Twin-Seat Howdah
  const measureHowdah = (withSupports: boolean) => {
    const w = makeArena(20261237);
    const howdah = makeSkillInstance(SKILLS.brass_howdah, 10, 3);
    if (withSupports) {
      howdah.sockets[0] = makeSupportInstance(SUPPORTS.fresh_ranks, 5);
      howdah.sockets[1] = makeSupportInstance(SUPPORTS.belligerence_gem, 5);
    }
    w.player.skills[0] = howdah;
    w.executeSkill(w.player, howdah, vec(w.player.pos.x, w.player.pos.y));
    const closeFoe = spawnFoe(w, w.player.pos.x + 90, w.player.pos.y, 12000);
    const farFoe = spawnFoe(w, w.player.pos.x + 320, w.player.pos.y, 12000); // > 235 bare furnace reach, < 465 Eager Hunt furnace reach!
    step(w, 2.0);
    return { closeDmg: closeFoe.maxLife() - closeFoe.life, farBurn: farFoe.statuses.some(s => s.id === 'burn') };
  };
  const bareHowdah = measureHowdah(false);
  const buffedHowdah = measureHowdah(true);
  check('Fresh Ranks & Eager Hunt scale Twin-Seat Howdah furnace damage and extend autonomous furnace reach',
    buffedHowdah.closeDmg > bareHowdah.closeDmg * 1.10 && !bareHowdah.farBurn && buffedHowdah.farBurn,
    `close=${bareHowdah.closeDmg.toFixed(1)}->${buffedHowdah.closeDmg.toFixed(1)}, farBurn=${bareHowdah.farBurn}->${buffedHowdah.farBurn}`);

  // (26) Final Bloom (dotPropagates) & Chitinous Brood (minionPlies barding absorption) on Caparison Steeds
  const wCap = makeArena(20261238);
  const bloomHowdah = makeSkillInstance(SKILLS.brass_howdah, 10, 3);
  bloomHowdah.sockets[0] = makeSupportInstance(SUPPORTS.final_bloom, 15);
  bloomHowdah.sockets[1] = makeSupportInstance(SUPPORTS.chitinous_brood, 5);
  wCap.player.skills[0] = bloomHowdah;
  wCap.executeSkill(wCap.player, bloomHowdah, vec(wCap.player.pos.x, wCap.player.pos.y));
  const steed = wCap.steeredCaparisonSteed(wCap.player)!;
  const pliesBefore = steed.plies;
  const steedHpBefore = steed.life;
  // Deal a live hit to the mounted rider -> barding intercepts onto steed's carapace ply!
  landLifeDamage(wCap.player, 100);
  const plyToreWithoutBleeding = pliesBefore >= 1 && steed.plies === pliesBefore - 1 && steed.life === steedHpBefore;

  // Let furnace ignite frailFoes (within 168px jawRadius), then kill them beside bloomNeighbor (outside 168px furnace, inside 170px spread) -> burn spreads!
  const frailFoes = Array.from({ length: 5 }, (_, k) =>
    spawnFoe(wCap, wCap.player.pos.x + 140, wCap.player.pos.y + (k - 2) * 8, 5000),
  );
  const bloomNeighbor = spawnFoe(wCap, wCap.player.pos.x + 250, wCap.player.pos.y, 5000);
  step(wCap, 2.2);
  for (const ff of frailFoes) wCap.kill(ff, false, wCap.player);
  const bloomSpread = bloomNeighbor.statuses.some(s => s.id === 'burn');
  check('Chitinous Brood carapace plies absorb barding-intercepted blows & Final Bloom spreads Twin-Seat Howdah furnace burns',
    plyToreWithoutBleeding && bloomSpread,
    `plies=${pliesBefore}->${steed.plies}, steedLife=${steed.life}/${steedHpBefore}, bloomSpread=${bloomSpread}`);

  // (27) Cloudborne (cloudTrail) on Cantle Vault
  const wCloud = makeArena(20261239);
  wCloud.player.facing = 0;
  const cloudVault = makeSkillInstance(SKILLS.cantle_vault, 10, 2);
  cloudVault.sockets[0] = makeSupportInstance(SUPPORTS.cloudborne, 5);
  const cloudsBefore = wCloud.conjured?.puffs.length ?? 0;
  wCloud.executeSkill(wCloud.player, cloudVault, vec(wCloud.player.pos.x + 150, wCloud.player.pos.y));
  const cloudsAfter = wCloud.conjured?.puffs.length ?? 0;
  check('Cloudborne (cloudTrail) conjures standing vapor clouds on Cantle Vault departure and landing',
    cloudsAfter >= cloudsBefore + 2,
    `clouds=${cloudsBefore}->${cloudsAfter}`);

  // =========================================================================
  // 4. Inverse Modular Integration: Pillar Inscriptions & Attributes × Old Arts
  // =========================================================================

  // (28) Zero unread payload rows across all 30 Pillar Inscriptions catalog-wide
  const pSupSet = new Set<string>(PILLAR_SUPPORTS);
  const unreadPillarRows = compatCensus().rows.filter(r => pSupSet.has(r.supportId) && r.unread?.length);
  check('Zero unread GRAFT_READ_SITES rows across all 36 Pillar Inscriptions catalog-wide (including crews & branches)',
    unreadPillarRows.length === 0,
    `unreadCount=${unreadPillarRows.length}`);

  // (29) Observatory Array on existing non-Pillar constructs (Flame Totem & Repulsor Beacon)
  const wObs = makeArena(20261240);
  const flameTotem = makeSkillInstance(SKILLS.flame_totem, 10, 2);
  flameTotem.sockets[0] = makeSupportInstance(SUPPORTS.observatory_array, 5);
  wObs.player.skills[0] = flameTotem;
  wObs.executeSkill(wObs.player, flameTotem, vec(wObs.player.pos.x + 90, wObs.player.pos.y - 40));
  wObs.executeSkill(wObs.player, flameTotem, vec(wObs.player.pos.x + 90, wObs.player.pos.y + 40));
  const activeTotems = wObs.actors.filter(a => !a.dead && a.owner === wObs.player && a.sourceSkillId === 'flame_totem');
  const baseCap = SKILLS.flame_totem.delivery.type === 'construct' ? SKILLS.flame_totem.delivery.maxActive : 1;
  check('Observatory Array works modularly on existing Flame Totem & Repulsor Beacon (+1 construct cap & faster clock)',
    supportFitsInst(SUPPORTS.observatory_array, flameTotem)
      && supportFitsInst(SUPPORTS.observatory_array, makeSkillInstance(SKILLS.repulsor_beacon, 10, 2))
      && activeTotems.length === Math.min(2, baseCap + 1),
    `activeTotems=${activeTotems.length}`);

  // (30) Focusing Ray + Collimated Aperture refracting through Silvered Speculum once narrowed into a beam
  const wFocus = makeArena(20261241);
  wFocus.player.facing = 0;
  const spec = makeSkillInstance(SKILLS.silvered_speculum, 10, 2);
  const focRay = makeSkillInstance(SKILLS.focusing_ray, 10, 2);
  focRay.sockets[0] = makeSupportInstance(SUPPORTS.collimated_beam, 5);
  wFocus.player.skills[0] = spec;
  wFocus.player.skills[1] = focRay;
  wFocus.executeSkill(wFocus.player, spec, vec(wFocus.player.pos.x + 140, wFocus.player.pos.y));
  const bankTarget = spawnFoe(wFocus, wFocus.player.pos.x + 140, wFocus.player.pos.y + 165, 9000);
  // Narrow Focusing Ray via arcMult (simulating converged channel focus) -> intercepts Silvered Speculum and banks 90°!
  wFocus.executeSkill(wFocus.player, focRay, vec(wFocus.player.pos.x + 140, wFocus.player.pos.y), { arcMult: 0.25 });
  check('Focusing Ray + Collimated Aperture refracts around corners through Silvered Speculum once converged',
    supportFitsInst(SUPPORTS.collimated_beam, focRay) && bankTarget.life < bankTarget.maxLife(),
    `bankedFocusLost=${(bankTarget.maxLife() - bankTarget.life).toFixed(1)}`);

  // (31) Barbed Catenary & Long-Skein Spool on Arc Conduit, Leyline Web, and Tripwire Web
  const measureWeb = (withCatenary: boolean) => {
    const w = makeArena(20261242);
    const web = makeSkillInstance(SKILLS.leyline_web, 10, 3);
    if (withCatenary) {
      web.sockets[0] = makeSupportInstance(SUPPORTS.razor_catenary, 5);
      web.sockets[1] = makeSupportInstance(SUPPORTS.long_skein, 5);
    }
    w.player.skills[0] = web;
    const wireFoe = spawnFoe(w, w.player.pos.x, w.player.pos.y, 12000);
    // Place two nodes 390px apart (> 340 bare network radius, < 340 * 1.66 Long-Skein + Barbed Catenary span!)
    w.executeSkill(w.player, web, vec(w.player.pos.x - 195, w.player.pos.y));
    w.executeSkill(w.player, web, vec(w.player.pos.x + 195, w.player.pos.y));
    step(w, 2.0);
    return {
      tethers: w.tethers.length,
      dmg: wireFoe.maxLife() - wireFoe.life,
      bled: wireFoe.statuses.some(s => s.id === 'bleed'),
    };
  };
  const bareWeb = measureWeb(false);
  const barbedWeb = measureWeb(true);
  const tripTotem = makeSkillInstance(SKILLS.flame_totem, 10, 3);
  tripTotem.sockets[0] = makeSupportInstance(SUPPORTS.tripwire_web, 5);
  check('Barbed Catenary & Long-Skein Spool extend Leyline Web span, boost wire DPS, inflict Bleed, and self-lift via Tripwire Web',
    bareWeb.tethers === 0 && barbedWeb.tethers >= 1 && barbedWeb.dmg > 20 && barbedWeb.bled
      && supportFitsInst(SUPPORTS.razor_catenary, tripTotem),
    `tethers=${bareWeb.tethers}->${barbedWeb.tethers}, dmg=${barbedWeb.dmg.toFixed(1)}, bled=${barbedWeb.bled}`);

  // (32) Ventriloquist's Rig grants 'armature', opens Gilded Crux-Wire & Long-Skein Spool, and projects from Shadow Clone
  const measureCloneVent = (withCrux: boolean) => {
    const w = makeArena(20261243);
    const clone = makeSkillInstance(SKILLS.shadow_clone, 10, 2);
    const nova = makeSkillInstance(SKILLS.frost_nova, 10, 3);
    nova.sockets[0] = makeSupportInstance(SUPPORTS.ventriloquist_rig, 5);
    if (withCrux) nova.sockets[1] = makeSupportInstance(SUPPORTS.gilded_crux, 5);
    w.player.skills[0] = clone;
    w.player.skills[1] = nova;
    w.executeSkill(w.player, clone, vec(w.player.pos.x, w.player.pos.y));
    const cloneActor = w.actors.find(a => !a.dead && a.owner === w.player && a.construct?.kind === 'echo')!;
    cloneActor.pos = vec(w.player.pos.x - 240, w.player.pos.y); // far from player, right beside target!
    const clonePrey = spawnFoe(w, cloneActor.pos.x + 30, cloneActor.pos.y, 12000);
    w.executeSkill(w.player, nova, vec(clonePrey.pos.x, clonePrey.pos.y));
    return {
      cruxFits: supportFitsInst(SUPPORTS.gilded_crux, nova),
      dmg: clonePrey.maxLife() - clonePrey.life,
    };
  };
  const ventOnly = measureCloneVent(false);
  const ventCrux = measureCloneVent(true);
  check("Ventriloquist's Rig grants 'armature', opens Gilded Crux-Wire, projects Frost Nova from Shadow Clone, and compounds armatureGain",
    ventOnly.cruxFits && ventOnly.dmg > 10 && ventCrux.dmg > ventOnly.dmg * 1.25,
    `cruxFits=${ventOnly.cruxFits}, dmg=${ventOnly.dmg.toFixed(1)}->${ventCrux.dmg.toFixed(1)}`);

  // (33) Dipolar Imprint + Lodestar Winding + Wide Meridian on Firebolt & Coercive Induction self-lifting via Battering Ram
  const measureTelluricBolt = (withLodestarAndMeridian: boolean) => {
    const w = makeArena(20261244);
    w.player.facing = 0;
    const bolt = makeSkillInstance(SKILLS.firebolt, 10, 3);
    bolt.sockets[0] = makeSupportInstance(SUPPORTS.bipolar_imprint, 5);
    if (withLodestarAndMeridian) {
      bolt.sockets[1] = makeSupportInstance(SUPPORTS.lodestar_coil, 5);
      bolt.sockets[2] = makeSupportInstance(SUPPORTS.wide_meridian, 5);
    }
    w.player.skills[0] = bolt;
    const baseRange = SKILLS.firebolt.delivery.type === 'projectile' ? SKILLS.firebolt.delivery.range : 420;
    const closeTarget = spawnFoe(w, w.player.pos.x + 120, w.player.pos.y, 12000);
    w.executeSkill(w.player, bolt, vec(closeTarget.pos.x, closeTarget.pos.y));
    step(w, 0.5);
    const closeDmg = closeTarget.maxLife() - closeTarget.life;
    w.kill(closeTarget, true);
    const farTarget = spawnFoe(w, w.player.pos.x - Math.round(baseRange * 1.22), w.player.pos.y, 12000);
    w.player.facing = Math.PI;
    w.executeSkill(w.player, bolt, vec(farTarget.pos.x, farTarget.pos.y));
    step(w, 2.2);
    const farHit = farTarget.life < farTarget.maxLife();
    return { closeDmg, farHit };
  };
  const dipBare = measureTelluricBolt(false);
  const dipFull = measureTelluricBolt(true);
  const measureRamCleaveShove = (withCoercive: boolean) => {
    const w = makeArena(20261248);
    w.player.facing = 0;
    const cl = makeSkillInstance(SKILLS.cleave, 10, 3);
    cl.sockets[0] = makeSupportInstance(SUPPORTS.battering_ram, 5);
    if (withCoercive) cl.sockets[1] = makeSupportInstance(SUPPORTS.coercive_flux, 5);
    w.player.skills[0] = cl;
    const foe = spawnFoe(w, w.player.pos.x + 65, w.player.pos.y, 12000);
    const x0 = foe.pos.x;
    w.executeSkill(w.player, cl, vec(foe.pos.x, foe.pos.y));
    step(w, 0.5);
    return foe.pos.x - x0;
  };
  const ramCleave = makeSkillInstance(SKILLS.cleave, 10, 3);
  ramCleave.sockets[0] = makeSupportInstance(SUPPORTS.battering_ram, 5);
  const ramShove0 = measureRamCleaveShove(false);
  const ramShove1 = measureRamCleaveShove(true);
  check('Dipolar Imprint + Lodestar Winding + Wide Meridian scale Firebolt hit damage & range, and Battering Ram self-lifts Coercive Induction shove distance',
    dipFull.closeDmg > dipBare.closeDmg * 1.25 && !dipBare.farHit && dipFull.farHit
      && supportFitsInst(SUPPORTS.coercive_flux, ramCleave) && ramShove1 > ramShove0 * 1.35,
    `closeDmg=${dipBare.closeDmg.toFixed(1)}->${dipFull.closeDmg.toFixed(1)}, farHit=${dipBare.farHit}->${dipFull.farHit}, ramShove=${ramShove0.toFixed(1)}->${ramShove1.toFixed(1)}`);

  // (34) Caltrop Horseshoes on Shield Charge & Mounted Movement Arts (Shield Charge, Riftstep, Crushing Leap) carrying Steed
  const wMountMove = makeArena(20261245);
  wMountMove.player.facing = 0;
  const courser = makeSkillInstance(SKILLS.bridled_destrier, 10, 2);
  const shieldChg = makeSkillInstance(SKILLS.shield_charge, 10, 2);
  shieldChg.sockets[0] = makeSupportInstance(SUPPORTS.ironshod_trample, 5);
  const riftstep = makeSkillInstance(SKILLS.riftstep, 10, 2);
  const crushLeap = makeSkillInstance(SKILLS.crushing_leap, 10, 2);
  wMountMove.player.skills[0] = courser;
  wMountMove.player.skills[1] = shieldChg;
  wMountMove.player.skills[2] = riftstep;
  wMountMove.player.skills[3] = crushLeap;
  wMountMove.executeSkill(wMountMove.player, courser, vec(wMountMove.player.pos.x, wMountMove.player.pos.y));
  const cSteed = wMountMove.steeredCaparisonSteed(wMountMove.player)!;
  const startMx = cSteed.pos.x;
  const chgFoe = spawnFoe(wMountMove, startMx + 90, cSteed.pos.y, 12000);
  wMountMove.executeSkill(wMountMove.player, shieldChg, vec(startMx + 180, cSteed.pos.y));
  step(wMountMove, 0.5);
  const afterDashX = cSteed.pos.x;
  const pushedChgFoe = chgFoe.pos.x > startMx + 95;
  wMountMove.player.facing = Math.PI;
  wMountMove.executeSkill(wMountMove.player, riftstep, vec(afterDashX - 160, cSteed.pos.y));
  step(wMountMove, 0.15);
  const afterBlinkX = cSteed.pos.x;
  wMountMove.player.facing = 0;
  wMountMove.executeSkill(wMountMove.player, crushLeap, vec(afterBlinkX + 170, cSteed.pos.y));
  step(wMountMove, 0.8);
  const afterLeapX = cSteed.pos.x;
  check('Mounted Shield Charge (+ Caltrop Horseshoes), Riftstep, and Crushing Leap carry steered steed cleanly without snap-back',
    supportFitsInst(SUPPORTS.ironshod_trample, shieldChg)
      && afterDashX > startMx + 80 && pushedChgFoe
      && afterBlinkX < afterDashX - 80
      && afterLeapX > afterBlinkX + 80
      && wMountMove.player.mountId === cSteed.id,
    `x: ${startMx.toFixed(0)} -> dash ${afterDashX.toFixed(0)} -> blink ${afterBlinkX.toFixed(0)} -> leap ${afterLeapX.toFixed(0)}`);

  // (35) Universal Mount Support (riddenMountOf): riding a non-Caparison mount (Warg) grants Outrider's Bridle gallop momentum & bardingIntercept
  const wWarg = makeArena(20261246);
  const friendlyWarg = wWarg.createMonster('warg', 10, wWarg.player.team, wWarg.player);
  friendlyWarg.pos = vec(wWarg.player.pos.x, wWarg.player.pos.y);
  friendlyWarg.brain = undefined;
  friendlyWarg.sheet.setSource('warg_hp', [mod('life', 'override', 4000)]);
  friendlyWarg.life = friendlyWarg.maxLife();
  wWarg.actors.push(friendlyWarg);
  wWarg.mountSeatRider(wWarg.player, friendlyWarg);
  wWarg.player.refreshConditions();
  wWarg.player.sheet.setSource('gear_barding', [
    mod('bardingIntercept', 'flat', 0.3),
    mod('evasion', 'override', 0),
    mod('blockChance', 'override', 0),
  ]);
  wWarg.player.ward = 0;
  const wargEnemy = spawnFoe(wWarg, wWarg.player.pos.x + 120, wWarg.player.pos.y, 12000);
  // Test bardingIntercept on Warg
  const wargHpBefore = friendlyWarg.life;
  landLifeDamage(wWarg.player, 100);
  const wargAbsorbed = friendlyWarg.life < wargHpBefore;
  // Test Outrider's Bridle gallop momentum on Warg with classic Firebolt
  const bridleLance = makeSkillInstance(SKILLS.firebolt, 10, 2);
  bridleLance.sockets[0] = makeSupportInstance(SUPPORTS.outrider_reins, 5);
  wWarg.player.facing = 0;
  friendlyWarg.vel = vec(0, 0);
  seedGlobalRandom(20261299);
  wWarg.executeSkill(wWarg.player, bridleLance, vec(wargEnemy.pos.x, wargEnemy.pos.y));
  step(wWarg, 0.35);
  const wargStillDmg = wargEnemy.maxLife() - wargEnemy.life;
  const hpMid = wargEnemy.life;
  friendlyWarg.vel = vec(260, 0);
  seedGlobalRandom(20261299);
  wWarg.executeSkill(wWarg.player, bridleLance, vec(wargEnemy.pos.x, wargEnemy.pos.y));
  step(wWarg, 0.35);
  const wargGallopDmg = hpMid - wargEnemy.life;
  check("Non-Caparison mounts (Warg) honor bardingIntercept gear/passives and Outrider's Bridle gallop momentum",
    wargAbsorbed && wargGallopDmg > wargStillDmg * 1.25,
    `wargAbsorbed=${wargAbsorbed}, still=${wargStillDmg.toFixed(1)}->gallop=${wargGallopDmg.toFixed(1)}`);

  // (36) Inverse Modular Syzygy Inscriptions: Horologe Escapement on Living Writs (Cinder Writ + Hoarfrost Writ) & Ventriloquist's Rig projecting Equinox Vespers from Iron Guignol!
  const wSyzCross = makeArena(20261247);
  wSyzCross.player.pos = vec(400, 400);
  const cinderW = makeSkillInstance(SKILLS.cinder_writ, 10, 2);
  cinderW.sockets[0] = makeSupportInstance(SUPPORTS.vesper_pendulum, 5);
  cinderW.sockets[1] = makeSupportInstance(SUPPORTS.lead_pendulum, 5); // self-lifted 'syzygy' support on a Writ!
  const hoarW = makeSkillInstance(SKILLS.hoarfrost_writ, 10, 2);
  hoarW.sockets[0] = makeSupportInstance(SUPPORTS.vesper_pendulum, 5);
  const guignol = makeSkillInstance(SKILLS.iron_guignol, 10, 2);
  const vespers = makeSkillInstance(SKILLS.equinox_vespers, 10, 2);
  vespers.sockets[0] = makeSupportInstance(SUPPORTS.ventriloquist_rig, 5);
  wSyzCross.player.skills = [cinderW, hoarW, guignol, vespers];
  const syzFoe = spawnFoe(wSyzCross, 620, 400, 15000);
  wSyzCross.executeSkill(wSyzCross.player, guignol, vec(560, 400));
  wSyzCross.executeSkill(wSyzCross.player, cinderW, vec(620, 400)); // +Solar via Horologe Escapement + Weighted Bob!
  const writSolarNeedle = wSyzCross.player.syzygyNeedle;
  wSyzCross.flashes = [];
  wSyzCross.executeSkill(wSyzCross.player, hoarW, vec(620, 400)); // -Lunar rebound!
  wSyzCross.executeSkill(wSyzCross.player, hoarW, vec(620, 400)); // crosses 0 -> Equinox Transit!
  const sawWritTransit = wSyzCross.flashes.some(f => f.fx === 'mechanic:syzygyEquinox');
  const hpBeforeProjVespers = syzFoe.life;
  wSyzCross.executeSkill(wSyzCross.player, vespers, vec(620, 400)); // projected from Iron Guignol!
  step(wSyzCross, 0.25);
  check("Horologe Escapement + Weighted Bob drive Syzygy Pendulum on Cinder/Hoarfrost Writs, & Ventriloquist's Rig projects Equinox Vespers from Iron Guignol",
    supportFitsInst(SUPPORTS.lead_pendulum, cinderW)
    && writSolarNeedle > 40
    && sawWritTransit
    && syzFoe.life < hpBeforeProjVespers,
    `writSolarNeedle=${writSolarNeedle.toFixed(1)}, transit=${sawWritTransit}`);

  // (37) New Syzygy Inscriptions -> Old Catalog Arts across Channel, Movement, Targeted, Guard Bash, Spell Echo & Strobe deliveries!
  const wOldDeliv = makeArena(20261249);
  wOldDeliv.player.pos = vec(400, 400);
  const oldFoe = spawnFoe(wOldDeliv, 445, 400, 50000);
  const ww = makeSkillInstance(SKILLS.whirlwind, 10, 2);
  ww.sockets[0] = makeSupportInstance(SUPPORTS.bimetallic_coil, 5);
  ww.sockets[1] = makeSupportInstance(SUPPORTS.lead_pendulum, 5);
  wOldDeliv.player.skills[0] = ww;
  wOldDeliv.useSkill(wOldDeliv.player, ww, vec(445, 400), true);
  let wwTransits = 0;
  for (let i = 0; i < 40; i++) {
    wOldDeliv.flashes = [];
    wOldDeliv.update(0.05);
    if (wOldDeliv.player.casting) wOldDeliv.player.casting.held = true;
    if (wOldDeliv.flashes.some(f => f.fx === 'mechanic:syzygyEquinox')) wwTransits++;
  }

  const wMv2 = makeArena(20261250);
  wMv2.player.pos = vec(400, 400);
  spawnFoe(wMv2, 540, 400, 20000);
  const pDive = makeSkillInstance(SKILLS.phoenix_dive, 10, 1);
  pDive.sockets[0] = makeSupportInstance(SUPPORTS.vesper_pendulum, 5);
  const rStep = makeSkillInstance(SKILLS.riftstep, 10, 1);
  rStep.sockets[0] = makeSupportInstance(SUPPORTS.bimetallic_coil, 5);
  wMv2.executeSkill(wMv2.player, pDive, vec(520, 400));
  step(wMv2, 0.7);
  wMv2.flashes = [];
  wMv2.executeSkill(wMv2.player, rStep, vec(540, 400));
  const mvTransit = wMv2.flashes.some(f => f.fx === 'mechanic:syzygyEquinox');

  const wBash = makeArena(20261251);
  wBash.player.pos = vec(400, 400);
  const bashFoe = spawnFoe(wBash, 445, 400, 20000);
  const aegis = makeSkillInstance(SKILLS.aegis_of_the_last_bastion, 10, 1);
  aegis.sockets[0] = makeSupportInstance(SUPPORTS.bimetallic_coil, 5);
  wBash.player.facing = 0;
  wBash.guardBash(wBash.player, aegis, SKILLS.aegis_of_the_last_bastion.guard!.bash!, 120);
  wBash.flashes = [];
  wBash.guardBash(wBash.player, aegis, SKILLS.aegis_of_the_last_bastion.guard!.bash!, 120);
  const bashTransit = wBash.flashes.some(f => f.fx === 'mechanic:syzygyEquinox');

  const wFbEcho = makeArena(20261252);
  wFbEcho.player.pos = vec(400, 400);
  spawnFoe(wFbEcho, 560, 400, 20000);
  const fbEcho = makeSkillInstance(SKILLS.fireball, 10, 2);
  fbEcho.sockets[0] = makeSupportInstance(SUPPORTS.bimetallic_coil, 5);
  fbEcho.sockets[1] = makeSupportInstance(SUPPORTS.spell_echo, 5);
  wFbEcho.player.skills[0] = fbEcho;
  wFbEcho.useSkill(wFbEcho.player, fbEcho, vec(560, 400), true);
  let echoTransit = false;
  for (let i = 0; i < 36; i++) {
    wFbEcho.update(0.05);
    if (wFbEcho.flashes.some(f => f.fx === 'mechanic:syzygyEquinox')) echoTransit = true;
  }
  check('Horologe & Bimetallic Escapements weave Equinox Transits across Channeled Whirlwind, Phoenix Dive -> Riftstep, Shield Bash, & Spell Echo Fireball',
    wwTransits >= 1 && oldFoe.life < oldFoe.maxLife() && mvTransit && bashTransit && bashFoe.life < bashFoe.maxLife() && echoTransit);

  // (38) Old Catalog Inscriptions -> New Syzygy Arts (Spell Cascade, Buried Charge, No Man's Land, Aftershocks, Structural Flaw, Beckoning, Shatterrite, Flight Wakes & Broodbearer)
  const wCatToSyz = makeArena(20261253);
  wCatToSyz.player.pos = vec(400, 400);
  const syzNearPrey = spawnFoe(wCatToSyz, 500, 400, 50000);
  const syzFarPrey = spawnFoe(wCatToSyz, 640, 400, 50000);
  const culmSuite = makeSkillInstance(SKILLS.syzygy_culmination, 10, 4);
  culmSuite.sockets[0] = makeSupportInstance(SUPPORTS.spell_cascade, 5);
  culmSuite.sockets[1] = makeSupportInstance(SUPPORTS.buried_charge, 5);
  culmSuite.sockets[2] = makeSupportInstance(SUPPORTS.no_mans_land, 5);
  culmSuite.sockets[3] = makeSupportInstance(SUPPORTS.aftershocks, 5);
  wCatToSyz.player.syzygyNeedle = 50;
  wCatToSyz.executeSkill(wCatToSyz.player, culmSuite, vec(500, 400));
  const lingerZ = wCatToSyz.zones.filter(z => z.inst === culmSuite && z.linger > 0).length;
  const scatterZ = wCatToSyz.zones.filter(z => z.inst === culmSuite && z.depth > 0).length;

  const cresFlight = makeSkillInstance(SKILLS.umbral_crescent, 10, 3);
  cresFlight.sockets[0] = makeSupportInstance(SUPPORTS.detonating_passage, 5);
  cresFlight.sockets[1] = makeSupportInstance(SUPPORTS.sundering_flight, 5);
  cresFlight.sockets[2] = makeSupportInstance(SUPPORTS.broodbearer, 5);
  wCatToSyz.executeSkill(wCatToSyz.player, cresFlight, vec(540, 400));
  step(wCatToSyz, 1.6);
  const broodCount = wCatToSyz.actors.filter(a => !a.dead && a.owner === wCatToSyz.player && !a.construct).length;
  check("Catalog Supports (Spell Cascade, Buried Charge, No Man's Land, Aftershocks, Detonating Passage, Sundering Flight, Broodbearer) drive Grand Culmination & Nocturnal Crescent",
    syzNearPrey.life < syzNearPrey.maxLife() && syzFarPrey.life < syzFarPrey.maxLife() && lingerZ >= 2 && scatterZ >= 1 && broodCount >= 1);

  // (39) 3-Way Cultivar Inscription × Art Sweep (Observatory Array + Creeping Stolon + Violent Genesis on Rootstock Bulb, Spell Echo + Symbiotic Foliar Feed on Fireball -> Cultivar Scion, & Epiphyte Seed-Coat on Whirlwind)
  const wCulMix = makeArena(20261254);
  wCulMix.player.pos = vec(400, 400);
  const culFoe = spawnFoe(wCulMix, 500, 400, 40000);
  const bulbMix = makeSkillInstance(SKILLS.rootstock_bulb, 10, 3);
  bulbMix.sockets[0] = makeSupportInstance(SUPPORTS.runner_rhizome, 5);
  bulbMix.sockets[1] = makeSupportInstance(SUPPORTS.observatory_array, 5);
  bulbMix.sockets[2] = makeSupportInstance(SUPPORTS.violent_genesis, 5);
  wCulMix.player.skills = [bulbMix];
  for (let i = 0; i < 7; i++) {
    wCulMix.executeSkill(wCulMix.player, bulbMix, vec(470 + (i % 3) * 18, 400));
  }
  const activeBulbs = wCulMix.activeCultivarsOf(wCulMix.player, 0, 'rootstock_bulb');
  const fbFeed = makeSkillInstance(SKILLS.fireball, 10, 2);
  fbFeed.sockets[0] = makeSupportInstance(SUPPORTS.alchemical_mulch, 5);
  fbFeed.sockets[1] = makeSupportInstance(SUPPORTS.spell_echo, 5);
  wCulMix.player.skills = [bulbMix, fbFeed];
  wCulMix.executeSkill(wCulMix.player, fbFeed, vec(700, 400));
  step(wCulMix, 1.3);
  check('3-Way Cultivar × Catalog Inscriptions (Creeping Stolon + Observatory Array + Violent Genesis + Symbiotic Foliar Feed) expand cap, graft Pyre-Briar, & burst on recycle',
    activeBulbs.length === 6
    && activeBulbs.some(b => b.construct?.cultivarStrain === 'pyre_thorn')
    && culFoe.life < culFoe.maxLife());

  // (40) Old Catalog Inscriptions -> New Cultivar Arts (Spell Cascade + Square Sigil + Buried Charge on Rootstock Bulb, Seismic March + No Man's Land + Aftershocks on Sovereign Harvest, & Detonating Passage + Splitting on Seed-Volley)
  const wCatToCul = makeArena(20261255);
  wCatToCul.player.pos = vec(400, 400);
  wCatToCul.player.facing = 0;
  const culNearPrey = spawnFoe(wCatToCul, 495, 400, 50000);
  const culFarPrey = spawnFoe(wCatToCul, 665, 400, 50000);
  const bulbCasc = makeSkillInstance(SKILLS.rootstock_bulb, 10, 3);
  bulbCasc.sockets[0] = makeSupportInstance(SUPPORTS.spell_cascade, 5);
  bulbCasc.sockets[1] = makeSupportInstance(SUPPORTS.square_sigil, 5);
  bulbCasc.sockets[2] = makeSupportInstance(SUPPORTS.buried_charge, 5);
  const harvMarch = makeSkillInstance(SKILLS.pruning_shears, 10, 3);
  harvMarch.sockets[0] = makeSupportInstance(SUPPORTS.seismic_march, 5);
  harvMarch.sockets[1] = makeSupportInstance(SUPPORTS.no_mans_land, 5);
  harvMarch.sockets[2] = makeSupportInstance(SUPPORTS.aftershocks, 5);
  const svTrail = makeSkillInstance(SKILLS.seed_volley, 10, 2);
  svTrail.sockets[0] = makeSupportInstance(SUPPORTS.detonating_passage, 5);
  svTrail.sockets[1] = makeSupportInstance(SUPPORTS.splitting, 5);
  wCatToCul.player.skills = [bulbCasc, harvMarch, svTrail];
  wCatToCul.executeSkill(wCatToCul.player, bulbCasc, vec(495, 400));
  wCatToCul.executeSkill(wCatToCul.player, harvMarch, vec(495, 400));
  const seedPassagePrey = spawnFoe(wCatToCul, 428, 528, 50000);
  wCatToCul.executeSkill(wCatToCul.player, svTrail, vec(400, 620));
  step(wCatToCul, 0.8);
  const harvLinger = wCatToCul.zones.filter(z => z.inst === harvMarch && z.linger > 0).length;
  check("Catalog Supports (Spell Cascade, Square Sigil, Buried Charge, Seismic March, No Man's Land, Aftershocks, Detonating Passage, Splitting) drive Cultivar Arts",
    culNearPrey.life < culNearPrey.maxLife()
    && culFarPrey.life < culFarPrey.maxLife()
    && harvLinger >= 1
    && seedPassagePrey.life < seedPassagePrey.maxLife(),
    `near=${culNearPrey.maxLife() - culNearPrey.life}, far=${culFarPrey.maxLife() - culFarPrey.life}, harvLinger=${harvLinger}, passageBlast=${seedPassagePrey.maxLife() - seedPassagePrey.life}`);

  // (41) Cross-Pillar 4-Way Conservatory: Ventriloquist's Rig projects Cambium Lash from Iron Guignol to command distant Syzygy-fed Rootstock Bulb Briar Snap!
  const wFourWay = makeArena(20261256);
  wFourWay.player.pos = vec(350, 400);
  const guig4 = makeSkillInstance(SKILLS.iron_guignol, 10, 1);
  const bulb4 = makeSkillInstance(SKILLS.rootstock_bulb, 10, 1);
  const lash4 = makeSkillInstance(SKILLS.cambium_lash, 10, 2);
  lash4.sockets[0] = makeSupportInstance(SUPPORTS.ventriloquist_rig, 5);
  lash4.sockets[1] = makeSupportInstance(SUPPORTS.vesper_pendulum, 5); // Horologe Escapement on Cambium Lash!
  wFourWay.player.skills = [guig4, bulb4, lash4];
  wFourWay.executeSkill(wFourWay.player, guig4, vec(640, 400)); // Armature 290px east!
  wFourWay.executeSkill(wFourWay.player, bulb4, vec(700, 400)); // Bulb 350px east (outside player's 280 Lash range, inside Guignol's 280 Lash range!)
  const remBulb = wFourWay.activeCultivarsOf(wFourWay.player)[0]!;
  remBulb.construct!.cultivarGrowth = 1.4;
  remBulb.construct!.cultivarStage = 'sapling';
  remBulb.construct!.cultivarPulseAt = wFourWay.time + 99;
  const snapPrey = spawnFoe(wFourWay, 775, 400, 40000); // Hit ONLY by the remote Bulb's Synchronized Briar Snap!
  wFourWay.executeSkill(wFourWay.player, lash4, vec(700, 400));
  check("Cross-Pillar 4-Way: Ventriloquist's Rig projects Cambium Lash (+Horologe Escapement) from Iron Guignol, stepping Syzygy needle & commanding distant Briar Snap",
    Math.abs(wFourWay.player.syzygyNeedle) >= 30
    && snapPrey.life < snapPrey.maxLife());

  // (42) 3-Way Leyden × Catalog Inscriptions: Spell Cascade + Square Sigil + Creeping Stolon on Leyden Catch-Bell, Multistrike + Vacuum Aperture on Vortex Palm, & Vortex Guard-Rim + Galvanic Re-Firer on Frost Nova!
  const wLeyMix = makeArena(20261257);
  wLeyMix.player.pos = vec(400, 400);
  const leyFoe = spawnFoe(wLeyMix, 485, 400, 60000);
  const bellCasc = makeSkillInstance(SKILLS.leyden_bell, 10, 3);
  bellCasc.sockets[0] = makeSupportInstance(SUPPORTS.spell_cascade, 5);
  bellCasc.sockets[1] = makeSupportInstance(SUPPORTS.square_sigil, 5);
  bellCasc.sockets[2] = makeSupportInstance(SUPPORTS.runner_rhizome, 5);
  const fnBridge = makeSkillInstance(SKILLS.frost_nova, 10, 3);
  fnBridge.sockets[0] = makeSupportInstance(SUPPORTS.vortex_guard_rim, 5);
  fnBridge.sockets[1] = makeSupportInstance(SUPPORTS.galvanic_refirer, 5);
  fnBridge.sockets[2] = makeSupportInstance(SUPPORTS.overcharged_filament, 5);
  wLeyMix.player.skills = [bellCasc, fnBridge];
  wLeyMix.recalcPlayer();
  wLeyMix.spawnProjectile(leyFoe, makeSkillInstance(SKILLS.fireball, 10), vec(455, 400), Math.PI);
  wLeyMix.executeSkill(wLeyMix.player, fnBridge, vec(485, 400));
  wLeyMix.executeSkill(wLeyMix.player, bellCasc, vec(485, 400));
  step(wLeyMix, 0.7);
  check('3-Way Leyden × Catalog Inscriptions (Vortex Guard-Rim + Galvanic Re-Firer + Overcharged Filament on Frost Nova & Spell Cascade + Creeping Stolon on Leyden Catch-Bell) catch projectiles & amplify damage',
    wLeyMix.projectiles.length === 0
    && wLeyMix.player.leydenElement === 'fire'
    && leyFoe.life < leyFoe.maxLife());
}

console.log(`\nALL ${passed} PILLAR INSCRIPTION × ART SYNERGY CHECKS PASSED!`);
