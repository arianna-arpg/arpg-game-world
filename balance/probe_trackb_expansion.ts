// ---------------------------------------------------------------------------
// probe_trackb_expansion.ts
// End-to-end live-combat & integration QA probe for all 26 Track B (Wave 1+2)
// arts and all 28 Track B inscriptions.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { makeSkillInstance, supportFitsInst, supportFitsInstOrCrew, MAX_SUPPORT_LEVEL } from '../src/engine/skills';
import { mod } from '../src/engine/stats';

const TRACK_B_ARTS = [
  // Wave 1 (12)
  'pyre_hex', 'rimechill_hex', 'fulgur_hex', 'stalkers_quarry',
  'glacial_cleave', 'tempest_thrust', 'fang_puncture', 'blightshaft',
  'voltaic_snare', 'blight_snare', 'rime_mine', 'storm_mine',
  // Wave 2 (14)
  'form_of_the_boar', 'form_of_the_hawk', 'form_of_the_serpent',
  'six_shooter', 'incendiary_carbine', 'frost_blunderbuss', 'voltaic_carbine',
  'barbed_grapple', 'iron_clinch', 'crushing_throw',
  'arc_conduit', 'leyline_web', 'summon_storm_acolyte', 'temporal_collapse',
] as const;

const TRACK_B_SUPPORTS = [
  // Wave 1 (16)
  'stormforged', 'blightforged', 'thermic_inversion', 'cryo_conduction', 'ashen_corruption',
  'shattering_reflex', 'voltaic_reflex', 'concussive_reflex',
  'cinder_penetration', 'glacial_penetration', 'tempest_penetration', 'umbral_penetration', 'armor_piercing',
  'sequenced_fuse', 'exerting_bellow', 'overpressure_load',
  // Wave 2 (12)
  'feral_momentum', 'wild_resilience', 'quick_draw', 'ricochet_rounds',
  'crushing_hold', 'living_missile', 'conductive_wire', 'siphoning_strand',
  'accelerated_decay', 'resounding_coda', 'stormbound_legion', 'rimebound_legion',
] as const;

let passed = 0;
function check(label: string, cond: unknown, detail = '') {
  assert.ok(cond, `${label}${detail ? ` — ${detail}` : ''}`);
  passed++;
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

function makeArena(seed = 1337) {
  seedGlobalRandom(seed);
  const w = makeSimWorld('warrior', seed);
  w.devIgnoreSkillAttributes = true;
  w.player.sheet.setSource('qa_boost', [
    mod('maxMana', 'flat', 500),
    mod('manaRegen', 'flat', 100),
    mod('maxLife', 'flat', 500),
  ]);
  w.player.mana = 500;
  w.player.life = 500;
  return w;
}

function step(w: ReturnType<typeof makeSimWorld>, seconds: number, dt = 0.05) {
  const ticks = Math.ceil(seconds / dt);
  for (let i = 0; i < ticks; i++) w.update(dt);
}

function spawnFoe(w: ReturnType<typeof makeSimWorld>, id: string, dx: number, dy = 0) {
  const foe = w.createMonster(id, 5, 'enemy');
  foe.pos.x = w.player.pos.x + dx;
  foe.pos.y = w.player.pos.y + dy;
  w.actors.push(foe);
  return foe;
}

// 1. Registry & Banner Coverage
{
  const featuredSkills = new Set<string>();
  const featuredSupports = new Set<string>();
  for (const b of MEMORY_BANNERS) {
    for (const f of b.featured) {
      if (f.kind === 'skill') featuredSkills.add(f.id);
      if (f.kind === 'support') featuredSupports.add(f.id);
    }
  }
  check('all 26 Track B arts exist and appear in at least one Banner',
    TRACK_B_ARTS.every(id => !!SKILLS[id] && featuredSkills.has(id)));
  check('all 28 Track B inscriptions exist and appear in at least one Banner',
    TRACK_B_SUPPORTS.every(id => !!SUPPORTS[id] && featuredSupports.has(id)));
}

// 2. Elemental Hexes & Stalker's Quarry
{
  const hexTests: Array<{ id: string; statuses: string[]; target?: boolean }> = [
    { id: 'pyre_hex', statuses: ['sunscorched', 'scorch'] },
    { id: 'rimechill_hex', statuses: ['chill', 'brittle'] },
    { id: 'fulgur_hex', statuses: ['shock', 'crit_vulnerability'] },
    { id: 'stalkers_quarry', statuses: ['prey_marked', 'armor_shred', 'crit_vulnerability'], target: true },
  ];
  for (const t of hexTests) {
    const w = makeArena(100);
    const foe = spawnFoe(w, 'zombie', 120, 0);
    const inst = makeSkillInstance(SKILLS[t.id], 1, 3);
    w.player.skills[0] = inst;
    const used = w.useSkill(w.player, inst, { ...foe.pos });
    step(w, 1.0);
    const applied = t.statuses.filter(st => foe.statuses.some(s => s.id === st));
    check(`${t.id} casts and applies all statuses`, used && applied.length === t.statuses.length,
      `used=${used} applied=[${applied.join(',')}] all=[${foe.statuses.map(s => s.id).join(',')}]`);
    check(`${t.id} fits Hexbrand (curse_on_hit)`, supportFitsInst(SUPPORTS.curse_on_hit, inst));
  }
}

// 3. Elemental & Chaos Martial Arts
{
  const martialTests = [
    { id: 'glacial_cleave', dx: 45 },
    { id: 'tempest_thrust', dx: 110 },
    { id: 'fang_puncture', dx: 38 },
    { id: 'blightshaft', dx: 160 },
  ];
  for (const t of martialTests) {
    const w = makeArena(200);
    const foe = spawnFoe(w, 'zombie', t.dx, 0);
    const hp0 = foe.life;
    const inst = makeSkillInstance(SKILLS[t.id], 1, 3);
    w.player.skills[0] = inst;
    const used = w.useSkill(w.player, inst, { ...foe.pos });
    step(w, 1.0);
    check(`${t.id} executes and deals damage`, used && foe.life < hp0, `hp ${hp0.toFixed(0)} -> ${foe.life.toFixed(0)}`);
  }
}

// 4. Saboteur Traps & Mines
{
  for (const trapId of ['voltaic_snare', 'blight_snare'] as const) {
    const w = makeArena(300);
    const foe = spawnFoe(w, 'zombie', 100, 0);
    const hp0 = foe.life;
    const inst = makeSkillInstance(SKILLS[trapId], 1, 3);
    w.player.skills[0] = inst;
    const used = w.useSkill(w.player, inst, { ...foe.pos });
    step(w, 2.5);
    check(`${trapId} places, arms, triggers, and damages foe`, used && foe.life < hp0,
      `hp ${hp0.toFixed(0)} -> ${foe.life.toFixed(0)}`);
  }
  for (const mineId of ['rime_mine', 'storm_mine'] as const) {
    const w = makeArena(310);
    const foe = spawnFoe(w, 'zombie', 110, 0);
    const hp0 = foe.life;
    const mineInst = makeSkillInstance(SKILLS[mineId], 1, 3);
    const detInst = makeSkillInstance(SKILLS.detonate_mines, 1, 0);
    w.player.skills[0] = mineInst;
    w.player.skills[1] = detInst;
    const placed = w.useSkill(w.player, mineInst, { ...foe.pos });
    step(w, 0.8);
    const det = w.useSkill(w.player, detInst, { ...foe.pos });
    step(w, 1.0);
    check(`${mineId} places and detonates via detonate_mines`, placed && det && foe.life < hp0,
      `hp ${hp0.toFixed(0)} -> ${foe.life.toFixed(0)}`);
    check(`${mineId} fits Sequenced Fuse`, supportFitsInst(SUPPORTS.sequenced_fuse, mineInst));
  }
}

// 5. Shapeshifter Forms
{
  for (const formId of ['form_of_the_boar', 'form_of_the_hawk', 'form_of_the_serpent'] as const) {
    const w = makeArena(400);
    const inst = makeSkillInstance(SKILLS[formId], 1, 3);
    w.player.skills[0] = inst;
    check(`${formId} fits Feral Momentum & Wild Resilience`,
      supportFitsInst(SUPPORTS.feral_momentum, inst) && supportFitsInst(SUPPORTS.wild_resilience, inst));
    const used = w.useSkill(w.player, inst, { x: w.player.pos.x + 80, y: w.player.pos.y });
    step(w, 0.8);
    const shifted = w.player.possession !== undefined || w.player.vacated !== undefined;
    check(`${formId} transforms player cleanly`, used && shifted, `shifted=${shifted} activeDef=${w.player.defId}`);
  }
}

// 6. Gunslinger Munitions
{
  const gunTests = [
    { id: 'six_shooter', dx: 180 },
    { id: 'incendiary_carbine', dx: 180 },
    { id: 'frost_blunderbuss', dx: 120 },
    { id: 'voltaic_carbine', dx: 200 },
  ];
  for (const t of gunTests) {
    const w = makeArena(500);
    const foe = spawnFoe(w, 'zombie', t.dx, 0);
    const hp0 = foe.life;
    const inst = makeSkillInstance(SKILLS[t.id], 1, 3);
    w.player.skills[0] = inst;
    check(`${t.id} fits Quick-Draw, Ricochet Rounds, Overpressure Load`,
      supportFitsInst(SUPPORTS.quick_draw, inst)
      && supportFitsInst(SUPPORTS.ricochet_rounds, inst)
      && supportFitsInst(SUPPORTS.overpressure_load, inst));
    const used = w.useSkill(w.player, inst, { ...foe.pos });
    step(w, 0.8);
    check(`${t.id} fires magazine round and damages target`, used && foe.life < hp0,
      `hp ${hp0.toFixed(0)} -> ${foe.life.toFixed(0)}`);
  }
}

// 7. Grappler & Thrower
{
  for (const grabId of ['barbed_grapple', 'iron_clinch'] as const) {
    const w = makeArena(600);
    const foe = spawnFoe(w, 'zombie', grabId === 'barbed_grapple' ? 140 : 45, 0);
    const grabInst = makeSkillInstance(SKILLS[grabId], 1, 3);
    const throwInst = makeSkillInstance(SKILLS.crushing_throw, 1, 3);
    w.player.skills[0] = grabInst;
    w.player.skills[1] = throwInst;
    check(`${grabId} fits Crushing Hold`, supportFitsInst(SUPPORTS.crushing_hold, grabInst));
    check(`crushing_throw fits Living Missile`, supportFitsInst(SUPPORTS.living_missile, throwInst));
    const grabbed = w.useSkill(w.player, grabInst, { ...foe.pos });
    step(w, 0.7);
    const holding = !!w.player.gripping;
    check(`${grabId} seizes foe`, grabbed && holding, `holding=${holding}`);
    const thrown = w.useSkill(w.player, throwInst, { x: w.player.pos.x + 400, y: w.player.pos.y });
    step(w, 0.6);
    check(`${grabId} -> crushing_throw hurls held foe`, thrown && !w.player.gripping);
  }
}

// 8. Native Tethers (Arc Conduit & Leyline Web)
{
  {
    const w = makeArena(700);
    const foe = spawnFoe(w, 'zombie', 90, 0);
    const hp0 = foe.life;
    const inst = makeSkillInstance(SKILLS.arc_conduit, 1, 3);
    w.player.skills[0] = inst;
    check('arc_conduit fits Conductive Wire & Siphoning Strand & Taut Wire',
      supportFitsInst(SUPPORTS.conductive_wire, inst)
      && supportFitsInst(SUPPORTS.siphoning_strand, inst)
      && supportFitsInst(SUPPORTS.taut_wire, inst));
    const placed = w.useSkill(w.player, inst, { x: w.player.pos.x + 180, y: w.player.pos.y });
    step(w, 1.4);
    check('arc_conduit tether damages enemy standing on the wire', placed && foe.life < hp0,
      `hp ${hp0.toFixed(0)} -> ${foe.life.toFixed(0)}`);
  }
  {
    const w = makeArena(710);
    const foe = spawnFoe(w, 'zombie', 120, 0);
    const hp0 = foe.life;
    const inst = makeSkillInstance(SKILLS.leyline_web, 1, 3);
    w.player.skills[0] = inst;
    const p1 = w.useSkill(w.player, inst, { x: w.player.pos.x + 120, y: w.player.pos.y - 80 });
    step(w, 2.7);
    const p2 = w.useSkill(w.player, inst, { x: w.player.pos.x + 120, y: w.player.pos.y + 80 });
    step(w, 1.4);
    check('leyline_web network tether between sibling nodes damages foe', p1 && p2 && foe.life < hp0,
      `hp ${hp0.toFixed(0)} -> ${foe.life.toFixed(0)}`);
  }
}

// 9. Lightning Summon & Temporal Collapse
{
  const w = makeArena(800);
  const foe = spawnFoe(w, 'zombie', 180, 0);
  const inst = makeSkillInstance(SKILLS.summon_storm_acolyte, 1, 3);
  w.player.skills[0] = inst;
  check('summon_storm_acolyte fits Stormbound & Rimebound Legion',
    supportFitsInst(SUPPORTS.stormbound_legion, inst) && supportFitsInst(SUPPORTS.rimebound_legion, inst));
  const used = w.useSkill(w.player, inst, { ...w.player.pos });
  step(w, 1.2);
  const acolyte = w.actors.find(a => a.team === 'player' && a.defId === 'storm_acolyte' && !a.dead);
  check('summon_storm_acolyte spawns friendly Storm Acolyte', used && !!acolyte, `name=${acolyte?.name}`);

  const chronoInst = makeSkillInstance(SKILLS.temporal_collapse, 1, 3);
  w.player.skills[1] = chronoInst;
  check('temporal_collapse fits Accelerated Decay', supportFitsInst(SUPPORTS.accelerated_decay, chronoInst));
  const hp0 = foe.life;
  const cUsed = w.useSkill(w.player, chronoInst, { ...foe.pos });
  step(w, 1.0);
  check('temporal_collapse deals damage and applies temporal_drag + time_rot',
    cUsed && foe.life < hp0 && foe.statuses.some(s => s.id === 'temporal_drag') && foe.statuses.some(s => s.id === 'time_rot'));
}

// 10. Conversion Supports (50% at Lv1 -> 100% at Max Level) & Penetration & Triggers & Warcry/Song
{
  const convPairs: Array<[string, string, string]> = [
    ['stormforged', 'cleave', 'firebolt'],
    ['blightforged', 'cleave', 'firebolt'],
    ['thermic_inversion', 'frostbolt', 'firebolt'],
    ['cryo_conduction', 'lightning_bolt', 'frostbolt'],
    ['ashen_corruption', 'firebolt', 'frostbolt'],
  ];
  for (const [supId, goodHost, badHost] of convPairs) {
    const goodInst = makeSkillInstance(SKILLS[goodHost], 1, 2);
    const badInst = makeSkillInstance(SKILLS[badHost], 1, 2);
    check(`${supId} fits ${goodHost} and refuses ${badHost}`,
      supportFitsInst(SUPPORTS[supId], goodInst) && !supportFitsInst(SUPPORTS[supId], badInst));
    const baseVal = SUPPORTS[supId].mods[0].value;
    const perLv = SUPPORTS[supId].perLevel?.[0]?.value ?? 0;
    const atMax = baseVal + (MAX_SUPPORT_LEVEL - 1) * perLv;
    check(`${supId} reaches 100% conversion at max level (${MAX_SUPPORT_LEVEL})`,
      Math.abs(atMax - 1) < 1e-6, `atMax=${atMax}`);
  }

  // Penetration supports increase damage against resistant/armored target
  const penPairs: Array<[string, string, string]> = [
    ['cinder_penetration', 'firebolt', 'fireRes'],
    ['glacial_penetration', 'frostbolt', 'coldRes'],
    ['tempest_penetration', 'lightning_bolt', 'lightningRes'],
    ['umbral_penetration', 'ruin', 'chaosRes'],
    ['armor_piercing', 'cleave', 'armor'],
  ];
  for (const [supId, hostId, resStat] of penPairs) {
    const runHit = (withSup: boolean) => {
      const w = makeArena(900);
      const foe = spawnFoe(w, 'zombie', hostId === 'cleave' ? 45 : 140, 0);
      foe.sheet.setSource('qa_res', [mod(resStat, 'flat', resStat === 'armor' ? 300 : 0.5)]);
      const hp0 = foe.life;
      const inst = makeSkillInstance(SKILLS[hostId], 1, 2);
      if (withSup) inst.sockets[0] = { def: SUPPORTS[supId], level: 1 };
      w.player.skills[0] = inst;
      const used = w.useSkill(w.player, inst, { ...foe.pos });
      step(w, 1.5);
      return { dmg: hp0 - foe.life, used };
    };
    const bare = runHit(false);
    const penned = runHit(true);
    check(`${supId} increases ${hostId} damage vs ${resStat}`, penned.dmg > bare.dmg,
      `used=${bare.used}/${penned.used} bare=${bare.dmg.toFixed(1)} penned=${penned.dmg.toFixed(1)}`);
  }

  // Trigger supports: fit triggerable short-cast host and refuse long-cast/aura hosts
  for (const trigId of ['shattering_reflex', 'voltaic_reflex', 'concussive_reflex'] as const) {
    const shortInst = makeSkillInstance(SKILLS.firebolt, 1, 2);
    const auraInst = makeSkillInstance(SKILLS.determination, 1, 2);
    check(`${trigId} fits firebolt and refuses aura`,
      supportFitsInst(SUPPORTS[trigId], shortInst) && !supportFitsInst(SUPPORTS[trigId], auraInst));
  }

  // Warcry & Song supports
  check('exerting_bellow fits war_cry and refuses firebolt',
    supportFitsInst(SUPPORTS.exerting_bellow, makeSkillInstance(SKILLS.war_cry, 1, 2))
    && !supportFitsInst(SUPPORTS.exerting_bellow, makeSkillInstance(SKILLS.firebolt, 1, 2)));
  check('resounding_coda fits coda and refuses firebolt',
    supportFitsInst(SUPPORTS.resounding_coda, makeSkillInstance(SKILLS.coda, 1, 2))
    && !supportFitsInst(SUPPORTS.resounding_coda, makeSkillInstance(SKILLS.firebolt, 1, 2)));
}

// 11. Deep Attribute-Scaling & Stat-Honesty Checks
{
  // No pure attack skill (lacking 'spell') may demand Intelligence (which scales spell damage/crit only)
  for (const id of TRACK_B_ARTS) {
    const def = SKILLS[id];
    if (def.tags.includes('attack') && !def.tags.includes('spell')) {
      check(`${id} (pure attack) does not require spell-only Intelligence`,
        !def.requirements?.intelligence,
        `reqs=${JSON.stringify(def.requirements)}`);
    }
  }

  // Real tether duration, width & DPS deltas for conductive_wire, siphoning_strand, and taut_wire on arc_conduit
  const measureTether = (supId?: string) => {
    const w = makeArena(950);
    const foe = spawnFoe(w, 'zombie', 90, 0);
    const hp0 = foe.life;
    const inst = makeSkillInstance(SKILLS.arc_conduit, 1, 2);
    if (supId) inst.sockets[0] = { def: SUPPORTS[supId], level: 1 };
    w.player.skills[0] = inst;
    w.useSkill(w.player, inst, { x: w.player.pos.x + 180, y: w.player.pos.y });
    step(w, 0.6);
    step(w, 0.8);
    const band = w.tethers.find(t => t.skillId === 'arc_conduit');
    const width = band?.width ?? 0;
    const phasing = !!band?.phase;
    return { dealt: hp0 - foe.life, width, phasing };
  };
  const bareTether = measureTether();
  const condTether = measureTether('conductive_wire');
  const siphTether = measureTether('siphoning_strand');
  const tautTether = measureTether('taut_wire');
  check('conductive_wire grants real arc_conduit tether wall-phasing and taut_wire increases tether damage dealt',
    !bareTether.phasing && condTether.phasing && tautTether.dealt > bareTether.dealt,
    `phasing ${bareTether.phasing}->${condTether.phasing}, dmg ${bareTether.dealt.toFixed(1)}->${tautTether.dealt.toFixed(1)}`);
  check('siphoning_strand increases real arc_conduit tether width',
    siphTether.width > bareTether.width,
    `width ${bareTether.width.toFixed(1)}->${siphTether.width.toFixed(1)}`);

  // Construct crew-forwarding: elemental penetrations board traps & mines via their payload skills
  {
    const w = makeArena(960);
    const vsnare = makeSkillInstance(SKILLS.voltaic_snare, 1, 2);
    const rmine = makeSkillInstance(SKILLS.rime_mine, 1, 2);
    const smine = makeSkillInstance(SKILLS.storm_mine, 1, 2);
    check('tempest_penetration boards voltaic_snare and storm_mine via payload crew check',
      supportFitsInstOrCrew(SUPPORTS.tempest_penetration, vsnare, w.summonCrewSkills(vsnare))
      && supportFitsInstOrCrew(SUPPORTS.tempest_penetration, smine, w.summonCrewSkills(smine)));
    check('glacial_penetration boards rime_mine via payload crew check',
      supportFitsInstOrCrew(SUPPORTS.glacial_penetration, rmine, w.summonCrewSkills(rmine)));
  }

  // Minion elemental supports fit both summon skills and non-summon minion bonds (tame_beast)
  {
    const tame = makeSkillInstance(SKILLS.tame_beast, 1, 2);
    check('stormbound_legion and rimebound_legion fit minion-tagged tame_beast as well as summons',
      supportFitsInst(SUPPORTS.stormbound_legion, tame)
      && supportFitsInst(SUPPORTS.rimebound_legion, tame));
  }
}

console.log(`\nALL PASS (${passed} checks)`);
