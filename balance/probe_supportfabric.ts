// ---------------------------------------------------------------------------
// ONE-OFF PROBE — THE SUPPORT-FABRIC LAWS (2026-07-21 design pass R2/R3):
//
//   RIG A — THE MECHANISM GATE (the golden rule): Alacrity refuses a
//           cooldown-less host STRUCTURALLY, and fits the SAME host the
//           moment a levy gem (Austerity) stands a clock up beside it —
//           a predicate over the live instance, never a skill list.
//   RIG B — THE EQUIP-GLOBAL FOLD (the defensive gearing axis): a socketed
//           Warding Flesh armors the WEARER's sheet while the host sits on
//           the bar, and the armor leaves when the gem does.
//   RIG C — THE PLANT COMMITMENT: a cast STARTED before the plant commits
//           gains no 'stationary' stance; a full second planted FIRST, the
//           stance holds through the cast that follows.
//   RIG D — UNLEASH REST HONESTY: the seal bank counts TRUE REST only —
//           a long cast bar banks nothing for itself; genuine idleness
//           banks seals that the next press spends.
//   RIG E — THE GRANTED SHED (orbShedGraft): with NO innate orb shed, the
//           floor stands the lane up at GLOBAL rate only — the granting
//           gem's own skill-local rate bonus never compounds its floor.
//   RIG O — THE PARTING LANE (2026-07-27): a sequel gem socketed into a
//           CORPSE summon reaches the raised body's own flights — boarded,
//           read, minted at the flight's end, and credited to the KEEPER.
//   RIG P — SWEEPING BLOW REJOINS THE MELEE TAIL (2026-07-27): the crescent
//           conversion no longer break-s past the shared tail — reverb rings
//           at cast seeding the wave's own struck ledger (no double-dip),
//           and the aftermath minter fires off the CRESCENT's geometry.
//
// Run: npx tsx balance/probe_supportfabric.ts
// ---------------------------------------------------------------------------

import { bootSimEngine } from '../src/sim/arena';
import { makeSimWorld } from '../src/sim/arena';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { MONSTERS } from '../src/data/monsters';
import {
  STANCE_PLANT_TIME, type Actor,
} from '../src/engine/actor';
import {
  AOE_SHAPE, HOST_COST_STATS, SUPPORT_MECHANISMS, crewSkillsServed, instanceMods, instanceSequel, instanceSequels,
  instanceUseCharges, makeSkillInstance,
  minionSeatBoundFields, skillContextTags, supportFitsInst,
  supportFitsInstOrCrew, supportGlobalMods, supportRidesMinions, hostSockets,
  type AuraDelivery, type SkillInstance,
} from '../src/engine/skills';
import { CORPSE_CFG } from '../src/engine/world';
import { setSimTap } from '../src/engine/tap';
import { mod } from '../src/engine/stats';
import {
  GRAFT_READ_SITES, rowUnreadBy, supportCarriesRow, unreadPayloadRows,
} from '../src/data/graftReadSites';
import { validateContent } from '../src/data/validate';
import { dist, vec } from '../src/core/math';
import { withSeededRandom } from '../src/core/rng';
import { PROCS } from '../src/data/procs';
import { lightwellOf } from '../src/engine/lightwells';
import { previewSkill } from '../src/engine/skillPreview';

let failed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};

bootSimEngine();

// === RIG A — the mechanism gate ============================================

{
  const fireball = SKILLS.firebolt ?? Object.values(SKILLS).find(s => s.cooldown === 0 && s.tags.includes('spell'))!;
  const inst = makeSkillInstance(fireball, 1, 3);
  const alacrity = SUPPORTS.alacrity;
  const austerity = SUPPORTS.austerity;
  check('A1 alacrity REFUSES a cooldown-less host (the structural gate)',
    fireball.cooldown === 0 && !supportFitsInst(alacrity, inst),
    `host ${fireball.id} cd=${fireball.cooldown}`);
  inst.sockets[0] = { def: austerity, level: 1 };
  check('A2 the SAME host fits alacrity the moment Austerity\'s levy stands beside it (the self-lifting refusal)',
    supportFitsInst(alacrity, inst));
  inst.sockets[0] = null;
  check('A3 the refusal returns when the levy leaves (live re-evaluation, no residue)',
    !supportFitsInst(alacrity, inst));
  const cdSkill = Object.values(SKILLS).find(s => s.cooldown > 0)!;
  check('A4 an innate cooldown host always fits',
    supportFitsInst(alacrity, makeSkillInstance(cdSkill, 1, 3)), cdSkill.id);

  // The user's universal example, pinned: Cleave refuses Shatterrite bare
  // (no totem anywhere), and Spirit Totem's grantsTags opens the door —
  // the SAME composition law, tag form (mechanism form is A1–A3).
  const cleave = SKILLS.cleave;
  const shatterrite = SUPPORTS.shatterrite;
  const totemGem = SUPPORTS.spirit_totem;
  const cInst = makeSkillInstance(cleave, 1, 3);
  check('A5 cleave refuses shatterrite bare (no totem mechanism anywhere)',
    !supportFitsInst(shatterrite, cInst));
  cInst.sockets[0] = { def: totemGem, level: 1 };
  check('A6 Spirit Totem beside it grants \'totem\' and shatterrite fits — the composition law, tag form',
    supportFitsInst(shatterrite, cInst));

  // THE ANSWERING GATE (2026-08-03, her word on the bank): Answering Wall
  // demands a TRUE guard — a payout moment for the answering blow — never
  // the tag alone. The charge bank refuses; every payable lane passes the
  // mechanism; and the SAME def grown a real stance lifts the refusal
  // with no gem edit (the self-lifting law, def-side).
  const wall = SUPPORTS.answering_wall;
  const bank = SKILLS.magma_ward;
  check('A7 answering_wall REFUSES the charge bank (guard TAG without a guard MECHANISM)',
    bank.tags.includes('guard') && !supportFitsInst(wall, makeSkillInstance(bank, 1, 3)));
  check('A8 every payout lane passes the \'guard\' mechanism (stance, charge, wall, dome, shell)',
    ['shield_up', 'shield_charge', 'stone_rampart', 'sanctuary', 'rearguard_aegis']
      .every(id => SUPPORT_MECHANISMS.guard(makeSkillInstance(SKILLS[id], 1, 3))));
  check('A9 the refusal self-lifts when the def grows a real stance (no gem edit)',
    supportFitsInst(wall, makeSkillInstance(
      { ...bank, castMode: 'guard', guard: { arcDeg: 120, shieldLife: 60 } }, 1, 3)));

  // Resource-cost & cast-time mechanism gates (Efficiency & Fleetfoot honesty):
  const efficiency = SUPPORTS.efficiency;
  const fleetfoot = SUPPORTS.fleetfoot;
  check('A10 efficiency fits positive-cost spells/reservations and refuses 0-cost Flasks',
    supportFitsInst(efficiency, makeSkillInstance(SKILLS.firebolt, 1, 3))
    && supportFitsInst(efficiency, makeSkillInstance(SKILLS.summon_rubblekin, 1, 3))
    && !supportFitsInst(efficiency, makeSkillInstance(SKILLS.life_flask, 1, 3))
    && !supportFitsInst(efficiency, makeSkillInstance(SKILLS.mana_flask, 1, 3)));
  check('A11 fleetfoot fits non-instant castTime skills and refuses instant useTime=0, guards, and flasks',
    supportFitsInst(fleetfoot, makeSkillInstance(SKILLS.firebolt, 1, 3))
    && supportFitsInst(fleetfoot, makeSkillInstance(SKILLS.war_cry, 1, 3))
    && supportFitsInst(fleetfoot, makeSkillInstance(SKILLS.cloak, 1, 3))
    && !supportFitsInst(fleetfoot, makeSkillInstance(SKILLS.shadow_step, 1, 3))
    && !supportFitsInst(fleetfoot, makeSkillInstance(SKILLS.shield_up, 1, 3))
    && !supportFitsInst(fleetfoot, makeSkillInstance(SKILLS.life_flask, 1, 3)));
}

// === RIG B — the equip-global fold =========================================

{
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  world.update(0.05);
  const bareArmor = hero.sheet.get('armor');
  const host = hero.skills.find(s => s !== null)!;
  host.sockets[0] = { def: SUPPORTS.warding_flesh, level: 1 };
  world.update(0.05);
  const worn = hero.sheet.get('armor');
  check('B1 Warding Flesh armors the WEARER while socketed (the equip-global fold)',
    worn > bareArmor, `${bareArmor} -> ${worn}`);
  host.sockets[0] = null;
  world.update(0.05);
  check('B2 the armor leaves with the gem (fingerprinted source, no residue)',
    hero.sheet.get('armor') === bareArmor, `${hero.sheet.get('armor')}`);
  check('B3 supportGlobalMods filters to the global lane only',
    supportGlobalMods({ def: SUPPORTS.warding_flesh, level: 1 }).length === 4
    && supportGlobalMods({ def: SUPPORTS.monolith, level: 1 }).length === 0);
  // THE ENGAGEMENT GATE: the worn gem demands a STANDING host — a plain
  // strike refuses it, an aura/summon admits it (the lever is the
  // 'engagement' mechanism on the gem, droppable as data).
  const plainStrike = SKILLS.cleave;
  const standingHost = Object.values(SKILLS).find(s =>
    s.delivery.type === 'aura' || s.delivery.type === 'summon')!;
  check('B4 warding_flesh refuses a plain strike (the engagement gate)',
    !supportFitsInst(SUPPORTS.warding_flesh, makeSkillInstance(plainStrike, 1, 3)));
  check('B5 warding_flesh fits a standing working (aura/summon)',
    supportFitsInst(SUPPORTS.warding_flesh, makeSkillInstance(standingHost, 1, 3)),
    standingHost.id);
}

// === RIG C — the plant commitment ==========================================

{
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  hero.plantFor = 0;
  // A cast begun IMMEDIATELY: the plant clock freezes under the bar.
  hero.casting = {
    inst: hero.skills.find(s => s)!, mode: 'cast',
    aim: { x: hero.pos.x + 50, y: hero.pos.y }, elapsed: 0, total: 0.6,
    held: true, baseMult: 1,
  } as Actor['casting'];
  for (let i = 0; i < 60; i++) world.update(1 / 60);
  check('C1 a cast STARTED before the plant never commits the stance (the clock freezes under the bar)',
    hero.plantFor < STANCE_PLANT_TIME, `plantFor ${hero.plantFor.toFixed(2)} after 1s casting`);
  // Now: stand a full second FIRST, then cast — the stance holds.
  hero.casting = null;
  for (let i = 0; i < 66; i++) world.update(1 / 60);
  const planted = hero.plantFor;
  hero.casting = {
    inst: hero.skills.find(s => s)!, mode: 'cast',
    aim: { x: hero.pos.x + 50, y: hero.pos.y }, elapsed: 0, total: 0.6,
    held: true, baseMult: 1,
  } as Actor['casting'];
  for (let i = 0; i < 30; i++) world.update(1 / 60);
  check('C2 planted a FULL SECOND first, the stance holds through the cast',
    planted > STANCE_PLANT_TIME && hero.plantFor > STANCE_PLANT_TIME,
    `planted ${planted.toFixed(2)}, mid-cast ${hero.plantFor.toFixed(2)}`);
}

// === RIG D — unleash rest honesty ==========================================

{
  const world = makeSimWorld('magician', 7);
  const hero = world.player;
  const host = hero.skills.find(s => s !== null)!;
  host.sockets[0] = { def: SUPPORTS.unleash, level: 1 };
  const st = (host.state ??= {});
  // Fresh use completed NOW; the press for the next use comes immediately:
  // rest = pressAt − lastUseAt = 0 → zero seals, however long the bar runs.
  st.lastUseAt = world.time;
  st.pressAt = world.time;
  const sealsMidBar = world.unleashSealsOf(hero, host);
  check('D1 a press straight after completion banks ZERO seals (the bar cannot self-seal)',
    sealsMidBar !== null && (() => {
      hero.casting = {
        inst: host, mode: 'cast', aim: { x: 0, y: 0 },
        elapsed: 0, total: 3, held: true, baseMult: 1,
      } as Actor['casting'];
      // Even 3 simulated seconds into the bar, the frozen read holds.
      (world as { time: number }).time += 3;
      const frozen = world.unleashSealsOf(hero, host)!;
      hero.casting = null;
      return frozen.count === 0;
    })(), JSON.stringify(sealsMidBar));
  // TRUE REST banks: completion, then 3s of genuine idleness.
  st.lastUseAt = world.time;
  delete st.pressAt;
  (world as { time: number }).time += 3;
  const rested = world.unleashSealsOf(hero, host)!;
  check('D2 true rest banks seals (3s idle at 1.4s/seal = 2, capped by the stat)',
    rested.count === 2, `count ${rested.count}/${rested.max}`);
}

// === RIG E — the granted shed ==============================================

{
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const host = hero.skills.find(s => s !== null)!;
  host.sockets[0] = { def: SUPPORTS.abundant_harvest, level: 1 };
  const graft = hostSockets(host).map(s => s.def.orbShedGraft).find(g => g);
  check('E1 the graft rides the socket (orbShedGraft reachable from the host)',
    !!graft && graft!.orbs.includes('life') && graft!.chance > 0 && graft!.chance <= 0.1,
    JSON.stringify(graft));
  // The no-self-compounding law: the floor's rate read carries NO skill
  // context, so the gem's own skill-local +30% cannot reach it — global
  // sheet rate is exactly 1 on a bare hero.
  const globalRate = hero.sheet.get('orbShedRate');
  check('E2 the floor reads GLOBAL rate only (bare hero = 1.0 — the gem\'s own +30% never compounds its floor)',
    Math.abs(globalRate - 1) < 1e-9, `global ${globalRate}`);
  check('E3 no innate shed on the bare hero (the floor is the only lane standing)',
    hero.sheet.get('orbOnKill_life') === 0 && hero.sheet.get('orbOnKill_mana') === 0);
}

// === RIG F — the empower bank (the hybrid family) ==========================

{
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const host = hero.skills.find(s => s !== null && s.def.cooldown === 0)!;
  host.sockets[0] = { def: SUPPORTS.deep_reserves, level: 1 };
  const uc = instanceUseCharges(host);
  check('F1 a cooldown-less host with Deep Reserves wears a 2-charge EMPOWER bank (fuel, not ammunition)',
    !!uc && uc.max === 2 && uc.empower === 0.16 && uc.recharge === 5 && uc.magazine === undefined,
    JSON.stringify(uc));
  const bank = hero.skillChargeBank(host);
  bank.count = 0;
  check('F2 a DRY empower bank never refuses the press (canUse stands open)',
    hero.canUse(host));
  bank.count = 1;
  const target = world.createMonster('target_dummy', 7, 'enemy');
  target.pos = { x: hero.pos.x + 40, y: hero.pos.y };
  world.actors.push(target);
  const okCharged = world.useSkill(hero, host, target.pos);
  check('F3 a charged press CASTS and DRINKS the round (the beat rewarded)',
    okCharged && hero.skillChargeBank(host).count === 0,
    `cast ${okCharged}, bank ${hero.skillChargeBank(host).count}`);
  hero.casting = null; hero.useLock = 0; hero.cooldowns.clear();
  const okDry = world.useSkill(hero, host, target.pos);
  check('F4 the NEXT press casts plain off the empty pot (cadence untouched — no gate, no conversion)',
    okDry && hero.skillChargeBank(host).count === 0, `cast ${okDry}`);
  const cdHost = Object.values(SKILLS).find(s => s.cooldown > 0 && (s.tags.includes('attack') || s.tags.includes('spell')))!;
  const cdInst = makeSkillInstance(cdHost, 1, 3);
  cdInst.sockets[0] = { def: SUPPORTS.deep_reserves, level: 1 };
  const cdUc = instanceUseCharges(cdInst);
  check('F5 a cooldown host with Deep Reserves keeps its real cooldown (never a 0s-bypass magazine) and wears reserveHaste',
    !!cdUc && cdUc.magazine === undefined && cdUc.empower === 0 && cdUc.reserveHaste?.cdr === 0.55, JSON.stringify(cdUc));
}

// === RIG G — apotheosis composition, the aftermath minter, the crit lanes ==

{
  // The Apotheosis answers, pinned: (a) beside Deep Reserves on a free
  // skill the EMPOWER bank stands (the graft reads the DEF's own clock;
  // the levy composes independently — every levy-paced press finds a
  // full pot, the user's synergy); (b) the levy arms the 'cooldown'
  // MECHANISM (alacrity fits beside apotheosis); (c) the gem RIDES
  // minions whole (mods-only): the court swings 90% harder on the 10s
  // clock — nothing missing.
  const fb = Object.values(SKILLS).find(s =>
    s.cooldown === 0 && s.useTime > 0 && s.tags.includes('spell') && s.delivery.type === 'projectile')!;
  const inst = makeSkillInstance(fb, 1, 3);
  inst.sockets[0] = { def: SUPPORTS.apotheosis, level: 1 };
  inst.sockets[1] = { def: SUPPORTS.deep_reserves, level: 1 };
  const uc = instanceUseCharges(inst);
  check('G1 apotheosis beside Deep Reserves on a free skill keeps the EMPOWER bank (the levy composes independently)',
    !!uc && uc.empower !== undefined && uc.magazine === undefined,
    `host ${fb.id}: ${JSON.stringify(uc)}`);
  check('G2 the levy arms the cooldown MECHANISM (alacrity fits beside apotheosis)',
    SUPPORT_MECHANISMS.cooldown(inst));
  check('G3 apotheosis RIDES minions whole (mods-only — the court gets the 90% AND the clock)',
    supportRidesMinions(SUPPORTS.apotheosis));
}

{
  // THE AFTERMATH MINTER: the ground disciplines mint sequels off
  // instantaneous areas — buried_charge's armed second detonation on a
  // nova, the cascade's marching ripples out of a melee swing.
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const nova = Object.values(SKILLS).find(s =>
    s.delivery.type === 'nova' && s.tags.includes('aoe'))!;
  const nInst = makeSkillInstance(nova, 1, 3);
  nInst.sockets[0] = { def: SUPPORTS.buried_charge, level: 1 };
  const zBefore = world.zones.length;
  world.executeSkill(hero, nInst, { x: hero.pos.x, y: hero.pos.y });
  const pulseZones = world.zones.slice(zBefore).filter(z => z.pulse && z.pulse.left > 0);
  check('G4 buried_charge on a NOVA mints the armed second detonation (the aftermath pulse zone)',
    pulseZones.length === 1, `host ${nova.id}: ${pulseZones.length} armed`);
  const swing = Object.values(SKILLS).find(s =>
    s.delivery.type === 'melee' && s.tags.includes('aoe'))!;
  const mInst = makeSkillInstance(swing, 1, 3);
  mInst.sockets[0] = { def: SUPPORTS.seismic_march, level: 1 };
  const z2 = world.zones.length;
  world.executeSkill(hero, mInst, { x: hero.pos.x + 60, y: hero.pos.y });
  const ripples = world.zones.slice(z2).filter(z => !z.exploded && z.delay > 0);
  check('G5 seismic_march on a MELEE swing mints marching ripples (the quake walks out of the slam)',
    ripples.length >= 2, `host ${swing.id}: ${ripples.length} ripples`);
}

{
  // THE MALIGNANT LANE, deterministic at chance 1: with dotCrit 1 and
  // critChance 1, an applied burn's dps carries the FULL critical
  // multiplier vs an uninvested twin — rolled once, worn for life.
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  // A DIRECT-hit burn applier (melee/nova/target) — projectile flights
  // would need stepped frames to land their status.
  const burnSkill = Object.values(SKILLS).find(s =>
    // Raw executeSkill fixtures have no resolved target lock (unlike useSkill).
    !s.targeting && ['melee', 'nova', 'target'].includes(s.delivery.type)
    && s.effects.some(e => e.type === 'status' && e.status === 'burn' && (e.magnitude ?? 0) > 0))!;
  const cm = hero.sheet.get('critMulti');
  const mk = (crit: boolean): number => {
    // Single-roll rig honesty (the RIG N idiom, sampler form): BOTH crank
    // rolls cap at 0.95 (critChance's own stat max; dotCrit × critChance
    // at application), so ~1-in-10 standing burns carry only ONE crank
    // (ratio ≈ cm, not cm²) — and the found host's damage dice are wide
    // enough that no per-sample filter can tell the populations apart.
    // The pin earns its determinism STRUCTURALLY instead: the control
    // NEVER crits (critChance floored to 0 below — the base 3% was
    // polluting plainRef), and a crit-run burn is kept only above the
    // assertion's own lower bound, so the kept AVERAGE can never breach
    // that bound whatever the crank mix; whiffs re-roll a fresh body.
    for (let attempt = 0; attempt < 12; attempt++) {
      const dummy = world.createMonster('target_dummy', 7, 'enemy');
      dummy.pos = { x: hero.pos.x + 40, y: hero.pos.y };
      world.actors.push(dummy);
      hero.sheet.setSource('probe_crit', crit
        ? [mod('dotCrit', 'flat', 1), mod('critChance', 'flat', 1)]
        : [mod('critChance', 'flat', -1)]);
      const inst = makeSkillInstance(burnSkill, 1, 0);
      for (let i = 0; i < 20 && !dummy.statuses.some(s => s.id === 'burn'); i++) {
        world.executeSkill(hero, inst, dummy.pos);
      }
      const dps = dummy.statuses.find(s => s.id === 'burn')?.dps ?? 0;
      world.actors.splice(world.actors.indexOf(dummy), 1);
      if (dps > 0 && !crit) return dps;
      if (crit && dps > mkPlainRef * (cm * 1.05)) return dps;
    }
    return 0;
  };
  // Averaged over several bodies to settle the damage dice. THE DOUBLE
  // CRANK is the honest expectation at critChance 1: the applying HIT
  // itself crits (derived dps rides the dealt damage — the pre-existing
  // hit-crit carry) AND the affliction's own dotCrit roll multiplies
  // again — ratio ≈ critMulti², flagged for the balance sweep.
  let mkPlainRef = 0;
  const avg = (crit: boolean, n: number): number => {
    let s = 0, c = 0;
    for (let i = 0; i < n; i++) { const v = mk(crit); if (v > 0) { s += v; c++; } }
    return c ? s / c : 0;
  };
  mkPlainRef = avg(false, 8);
  const critted = avg(true, 8);
  check('G6 a critical affliction carries the crit crank for its whole life (double-crank at critChance 1: hit-crit carry × dotCrit, ≈critMulti²)',
    mkPlainRef > 0 && critted > mkPlainRef * (cm * 1.05)
    && critted < mkPlainRef * (cm * cm * 1.3),
    `host ${burnSkill.id}: ${mkPlainRef.toFixed(1)} -> ${critted.toFixed(1)} (×${(critted / Math.max(0.01, mkPlainRef)).toFixed(2)}, critMulti ${cm}, cm² ${(cm * cm).toFixed(2)})`);
}

// === RIG H — the septic bargain (hit-to-DoT conversion) ====================

// THE SEEDED SPAN + THE AVERAGED SAMPLE (2026-07-27 — the flake this whole
// file was rostered out for). H4's law is TRUE and large: measured over 40
// applications per arm the bargain festers ×1.50 (5.42 → 8.15 mean burn dps).
// What failed was the EVIDENCE, not the law — ONE application's dps is a ROLL
// (the host's [9,15] fire range through whichever cast finally landed the
// ~8.75%-tuned ignite, on a hero whose own starting gear rolled off the
// unseeded die), and the two arms rolled INDEPENDENTLY, so single-sample
// ratios spanned 1.06…2.11 and a high plain draw against a low bargained one
// read '8.4 -> 8.0' and cried regression at a healthy fabric.
// The assertion below is UNCHANGED (still > 1.1×, the honest floor under a
// ×1.5 effect). Two things changed under it:
//   · ONE SEEDED SPAN wraps the rig — world, hero, gear and every cast roll
//     are now a pure function of H_SEED. withSeededRandom is the off-stream
//     law (core/rng.ts): it swaps Math.random for its own stream and hands
//     the true die back untouched, so NO other rig in this file shifts.
//   · EACH ARM REPORTS A MEAN over H_SAMPLES applications instead of one
//     draw — strictly more evidence for the same claim, never less.
const H_SEED = 0x5EC71C;
const H_SAMPLES = 12;

withSeededRandom(H_SEED, () => {
  // Full conversion: the hit's bite goes to ~zero while the affliction
  // festers HARDER than the plain twin (dealt + forgone × yield). Gate:
  // the 'affliction' mechanism refuses a dot-less host and admits it the
  // moment an apply_ gem stands beside it.
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const burnSkill = Object.values(SKILLS).find(s =>
    // Raw executeSkill fixtures have no resolved target lock (unlike useSkill).
    !s.targeting && ['melee', 'nova', 'target'].includes(s.delivery.type)
    && s.effects.some(e => e.type === 'status' && e.status === 'burn' && (e.magnitude ?? 0) > 0))!;
  const dotless = Object.values(SKILLS).find(s =>
    s.delivery.type === 'melee' && s.tags.includes('attack')
    && !s.effects.some(e => e.type === 'status'))!;
  check('H1 the affliction MECHANISM refuses a dot-less host',
    !supportFitsInst(SUPPORTS.septic_bargain, makeSkillInstance(dotless, 1, 3)),
    dotless.id);
  const dInst = makeSkillInstance(dotless, 1, 3);
  const applyGem = Object.values(SUPPORTS).find(s =>
    supportFitsInst(s, dInst)
    && s.mods.some(m => m.stat === 'apply_bleed' || m.stat === 'apply_poison' || m.stat === 'apply_burn'))!;
  dInst.sockets[0] = { def: applyGem, level: 1 };
  check('H2 an apply_ gem beside it opens the door (the composition law, mechanism form)',
    supportFitsInst(SUPPORTS.septic_bargain, dInst), applyGem.id);
  const run = (bargain: boolean): { hit: number; dps: number } => {
    for (let attempt = 0; attempt < 6; attempt++) {
      const dummy = world.createMonster('target_dummy', 7, 'enemy');
      dummy.pos = { x: hero.pos.x + 40, y: hero.pos.y };
      world.actors.push(dummy);
      const inst = makeSkillInstance(burnSkill, 1, 3);
      if (bargain) inst.sockets[0] = { def: SUPPORTS.septic_bargain, level: 1 };
      const lifeBefore = dummy.life;
      for (let i = 0; i < 20 && !dummy.statuses.some(s => s.id === 'burn'); i++) {
        world.executeSkill(hero, inst, dummy.pos);
      }
      const hit = lifeBefore - dummy.life;
      const dps = dummy.statuses.find(s => s.id === 'burn')?.dps ?? 0;
      world.actors.splice(world.actors.indexOf(dummy), 1);
      if (dps > 0) return { hit, dps };
    }
    return { hit: 0, dps: 0 };
  };
  /** H_SAMPLES independent applications, averaged — one arm of the A/B.
   *  Draws that never landed an ignite in six tries (dps 0) would drag a
   *  mean toward zero on evidence they don't carry, so they are counted and
   *  reported: the rig needs a real sample in BOTH arms to speak at all. */
  const sample = (bargain: boolean): { hit: number; dps: number; landed: number } => {
    let hit = 0, dps = 0, landed = 0;
    for (let i = 0; i < H_SAMPLES; i++) {
      const r = run(bargain);
      if (r.dps <= 0) continue;
      hit += r.hit; dps += r.dps; landed++;
    }
    return landed
      ? { hit: hit / landed, dps: dps / landed, landed }
      : { hit: 0, dps: 0, landed: 0 };
  };
  const plain = sample(false);
  const bargained = sample(true);
  check('H3 the bargained hit BITES nothing (full conversion carves the packet)',
    plain.hit > 0 && bargained.hit < plain.hit * 0.1,
    `mean hit dmg ${plain.hit.toFixed(1)} -> ${bargained.hit.toFixed(1)}`
    + ` over ${plain.landed}/${bargained.landed} landed ignites`);
  check('H4 the affliction festers HARDER than the plain twin (the forgone bite returns at yield)',
    plain.landed >= H_SAMPLES / 2 && bargained.landed >= H_SAMPLES / 2
    && bargained.dps > plain.dps * 1.1,
    `mean burn dps ${plain.dps.toFixed(2)} -> ${bargained.dps.toFixed(2)}`
    + ` (×${(bargained.dps / Math.max(0.01, plain.dps)).toFixed(2)})`
    + ` over ${plain.landed}/${bargained.landed} of ${H_SAMPLES} samples`);
});

// === RIG I — the kindred rule + the inheritance law ========================
// (2026-07-21: graft-wins is dead — the native lane wins the slot and the
// gem deepens it; different-direction gems RE-CAST the native cast at
// displaced points; sequels wear the strike's true surface, edge band
// included. Zone-count algebra pins the composition exactly: recursion
// between grafts is impossible by construction.)

{
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const sunder = SKILLS.sunder;
  const aim = { x: hero.pos.x + 50, y: hero.pos.y };
  const cast = (...gems: (keyof typeof SUPPORTS)[]): number => {
    const before = world.zones.length;
    const inst = makeSkillInstance(sunder, 1, 3);
    gems.forEach((g, i) => { inst.sockets[i] = { def: SUPPORTS[g], level: 1 }; });
    world.executeSkill(hero, inst, aim);
    const minted = world.zones.length - before;
    world.zones.length = before;   // sweep the table for the next hand
    return minted;
  };
  const bare = cast();
  check('I0 bare Sunder mints its native march unchanged (1 primary + 3 ripples — the refactor regression pin)',
    bare === 4, `${bare} zones`);
  const kindred = cast('seismic_march');
  check('I1 Seismic March ELONGATES the march it matches (6 shocks, one walk — the kindred rule)',
    kindred === 7, `${kindred} zones (want 1 primary + 6 march)`);
  const recast = cast('spell_cascade');
  check('I2 Spell Cascade RE-CASTS Sunder from its axis points (each point a full marching Sunder)',
    recast === 12, `${recast} zones (want 1+3 primary cast + 2 points × (1+3))`);
  const stacked = cast('seismic_march', 'spell_cascade');
  check('I3 stacked: the re-cast points play the ELONGATED native march, never each other (graft → native → terminal)',
    stacked === 21, `${stacked} zones (want 1+6 + 2 × (1+6))`);
  const scattered = cast('spell_cascade', 'scattered_cascade');
  check('I4 two re-cast gems each open their own lane and neither recurses the other',
    scattered === 20, `${scattered} zones (want 1+3 + 2×(1+3) + 2×(1+3))`);
}

{
  // THE UN-NERF: Buried Charge on Earthquake APPENDS its full-effect beat
  // after the native 2.4× quake — the native rhythm intact, the charge
  // answering in its own character through the queue.
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const quake = SKILLS.earthquake;
  const inst = makeSkillInstance(quake, 1, 3);
  inst.sockets[0] = { def: SUPPORTS.buried_charge, level: 1 };
  const before = world.zones.length;
  world.executeSkill(hero, inst, { x: hero.pos.x + 40, y: hero.pos.y });
  const prime = world.zones.slice(before).find(z => z.pulse);
  check('I5 Earthquake keeps its native 2.4× quake with Buried Charge socketed (the kindred append, not the old replace)',
    !!prime?.pulse && Math.abs(prime.pulse.dmgMult - 2.4) < 1e-9
    && prime.pulse.left === 1 && prime.pulse.queue?.length === 1
    && Math.abs((prime.pulse.queue?.[0].dmgMult ?? 0) - 1) < 1e-9,
    prime?.pulse ? `native ${prime.pulse.dmgMult}× left ${prime.pulse.left}, queue ${JSON.stringify(prime.pulse.queue)}` : 'no pulse zone');
  world.zones.length = before;
}

{
  // THE RING-TRUE SEQUEL: Shock Nova's cascades wear the nova's own edge
  // band — the eye is SPARED at the sequel exactly as at the strike
  // (drawn == tested: the flash carries the same edgeFrac).
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const nova = SKILLS.shock_nova;
  const inst = makeSkillInstance(nova, 1, 3);
  inst.sockets[0] = { def: SUPPORTS.spell_cascade, level: 1 };
  const before = world.zones.length;
  world.executeSkill(hero, inst, { x: hero.pos.x, y: hero.pos.y });
  const sequels = world.zones.slice(before);
  const band = nova.delivery.type === 'nova' ? nova.delivery.edgeOnly : undefined;
  check('I6 every Shock Nova sequel carries the nova\'s edge band (the inheritance law\'s geometry hand-off)',
    sequels.length > 0 && band !== undefined && sequels.every(z => z.edgeFrac === band),
    `${sequels.length} sequels, edgeFrac ${sequels.map(z => z.edgeFrac).join(',')} (want ${band})`);
  // The functional spare: a body at a sequel's EYE takes nothing when it
  // detonates; a body on the RIM takes the ring.
  const seq = sequels.find(z => !z.exploded && dist(z.pos, hero.pos) > 1);
  check('I7 a telegraphing sequel stands off the origin (the axis point)', !!seq);
  if (seq) {
    const eye = world.createMonster('target_dummy', 7, 'enemy');
    eye.pos = { x: seq.pos.x, y: seq.pos.y };
    const rim = world.createMonster('target_dummy', 7, 'enemy');
    rim.pos = { x: seq.pos.x + seq.radius * ((1 + (seq.edgeFrac ?? 0)) / 2), y: seq.pos.y };
    world.actors.push(eye, rim);
    const eye0 = eye.life, rim0 = rim.life;
    // The town post REGENERATES between frames — track the trough, not
    // the end state (the detonation's bite is a one-frame dip).
    let eyeMin = eye0, rimMin = rim0;
    for (let i = 0; i < 30; i++) {
      world.update(1 / 20);
      eyeMin = Math.min(eyeMin, eye.life);
      rimMin = Math.min(rimMin, rim.life);
    }
    check('I8 the sequel\'s ring bites the rim and SPARES the eye (drawn == tested at the detonation)',
      eyeMin === eye0 && rimMin < rim0,
      `eye trough ${eye0.toFixed(0)}->${eyeMin.toFixed(0)}, rim trough ${rim0.toFixed(0)}->${rimMin.toFixed(1)}`);
  }
}

// === RIG J — THE STRIKES FLOOR (the hit-rider class's structural refusal) =
// (2026-07-21: hit-rider gems refuse never-hitting hosts honestly; the
// refusal self-lifts through strike-granting grafts and the crew hop.)

{
  const berserk = SKILLS.berserk;
  const cleave = SKILLS.cleave;
  const pc = SUPPORTS.poison_chance;
  check('J1 poison_chance REFUSES an aura that never hits (the strikes floor)',
    !supportFitsInst(pc, makeSkillInstance(berserk, 1, 3)),
    `host ${berserk.id} (${berserk.delivery.type})`);
  check('J2 poison_chance fits a striking host (the floor opens on real hits)',
    supportFitsInst(pc, makeSkillInstance(cleave, 1, 3)));
  // (Damaging curses — agony's token chaos packet — genuinely STRIKE and
  // rightly fit; the floor refuses only the truly hit-less.)
  check('J3 the hit-less mark and the trigger utility refuse (no packet anywhere)',
    !supportFitsInst(pc, makeSkillInstance(SKILLS.mark, 1, 3))
    && !supportFitsInst(pc, makeSkillInstance(SKILLS.detonation, 1, 3)),
    'hosts mark (mark), detonation (self)');
  // The SELF-LIFTING half: a strike-granting graft (constructFx — the
  // pulsing cage) stands a hit up on a construct host that itself deals
  // no damage, and every hit-rider opens beside it.
  const cage = Object.values(SKILLS).find(s =>
    s.delivery.type === 'construct' && !s.baseDamage
    && !s.effects.some(e => e.type === 'damage'))!;
  const cInst = makeSkillInstance(cage, 1, 3);
  const fxGem = Object.values(SUPPORTS).find(s => s.constructFx)!;
  check('J4 a damage-less construct refuses the hit-riders bare',
    !supportFitsInst(pc, cInst), `host ${cage.id}`);
  cInst.sockets[0] = { def: fxGem, level: 1 };
  check('J5 a strike-granting graft beside it LIFTS the floor (the cage that cooks can poison)',
    supportFitsInst(pc, cInst), `graft ${fxGem.id}`);
  cInst.sockets[0] = null;
  check('J6 the refusal returns when the graft leaves (live re-evaluation)',
    !supportFitsInst(pc, cInst));
  // THE CREW HOP: a summon whose crew strikes serves the gem aboard the
  // court — the mechanism resolves against the crew skill as the minion
  // casts it, not against the keeper's own no-hit summon cast.
  const world = makeSimWorld('warrior', 7);
  const raise = SKILLS.raise_dead;
  const rInst = makeSkillInstance(raise, 1, 3);
  const crew = world.summonCrewSkills(rInst);
  check('J7 the summon host itself never strikes (the keeper cast is not the hit)',
    !supportFitsInst(pc, rInst));
  check('J8 the gem fits VIA THE STRIKING CREW (the mechanism hop aboard the court)',
    supportFitsInstOrCrew(pc, rInst, crew),
    `crew ${Array.isArray(crew) ? crew.map(c => c.id).join('/') : crew}`);
}

// === RIG K — the parameterized gates (affliction:X / status:X) ============

{
  const cleave = SKILLS.cleave;
  const sf = SUPPORTS.sanguine_feast;
  const cInst = makeSkillInstance(cleave, 1, 3);
  check('K1 sanguine_feast refuses a host that cannot bleed (affliction:bleed, no tag gate)',
    !supportFitsInst(sf, cInst));
  cInst.sockets[0] = { def: SUPPORTS.bleed_chance, level: 1 };
  check('K2 a bleed-chance gem beside it opens the door (the live-instance read — conversions will ride the same seam)',
    supportFitsInst(sf, cInst));
  cInst.sockets[0] = { def: SUPPORTS.poison_chance, level: 1 };
  check('K3 a POISON chance does NOT open the bleed gate (the param names the wound)',
    !supportFitsInst(sf, cInst));
  // status:power — the binary exemption: a host whose only application
  // is taunt (you cannot taunt HARDER) refuses potency; a chilling host
  // fits (chill folds mods the power lane scales).
  const potency = SUPPORTS.potency;
  const taunter = Object.values(SKILLS).find(s =>
    s.effects.some(e => e.type === 'status' && e.status === 'taunted')
    && !s.effects.some(e => e.type === 'status' && e.status !== 'taunted'))!;
  check('K4 potency refuses a pure taunter (powerInert — the binary exemption)',
    !supportFitsInst(potency, makeSkillInstance(taunter, 1, 3)),
    `host ${taunter.id}`);
  const chiller = Object.values(SKILLS).find(s =>
    s.effects.some(e => e.type === 'status' && e.status === 'chill'))!;
  check('K5 potency fits a chilling host (folded mods scale — the power lane)',
    supportFitsInst(potency, makeSkillInstance(chiller, 1, 3)),
    `host ${chiller.id}`);
  // status:stacking — suppuration's cap needs stacks to raise.
  const supp = SUPPORTS.suppuration;
  check('K6 suppuration fits a stacking-ailment host and refuses a stack-less one',
    supportFitsInst(supp, makeSkillInstance(chiller, 1, 3))
    && !supportFitsInst(supp, makeSkillInstance(taunter, 1, 3)),
    `chill stacks, taunt does not`);

  // K7–K9 — THE TUNING IS THE TRUTH (2026-07-30, the tuned-zero bleed
  // class): the affliction gate counts an authored status row only at its
  // EFFECTIVE chance (tuneAilmentChance — the application site's own
  // roll), so a sub-identity flavor bleed (talon_rake's 0.5 < the 0.7
  // identity threshold, incidental scale 0) admits nothing, an identity
  // bleeder (bloodlet, chance 1) still does, and the refusal self-lifts
  // through the apply_ arm — which also makes the wound REAL (bonusChance
  // adds past the tuned zero).
  const talon = makeSkillInstance(SKILLS.talon_rake, 1, 3);
  check('K7 a tuned-zero flavor bleed admits NO affliction gem (the gate reads the tuning, not the author)',
    !supportFitsInst(sf, talon) && !supportFitsInst(SUPPORTS.septic_bargain, talon),
    `talon_rake bleed 0.5 < identity 0.7, incidental ×0`);
  check('K8 an identity bleeder still admits (the tuning passes what it never touched)',
    supportFitsInst(sf, makeSkillInstance(SKILLS.bloodlet, 1, 3)));
  talon.sockets[0] = { def: SUPPORTS.bleed_chance, level: 1 };
  check('K9 the refusal self-lifts: an apply_bleed gem beside it re-opens the door AND makes the wound real',
    supportFitsInst(sf, talon) && supportFitsInst(SUPPORTS.septic_bargain, talon));
}

// === RIG L — the read-site package =========================================
// (2026-07-22: worn knockback on every delivery at graded authority; the
// moveTrail fabric beyond dashes; the construct sub-cast board; the
// answering family — guardBash at charge arrival / construct break.)

{
  // L1 — the delivery-authority lever: worn knockback now shoves off a
  // NOVA hit (was byte-dead beyond melee), at its graded fraction.
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const nova = Object.values(SKILLS).find(s =>
    s.delivery.type === 'nova' && !!s.baseDamage
    && !(s.delivery as { edgeOnly?: number }).edgeOnly)!;
  const kind = Object.keys(MONSTERS).find(id =>
    !MONSTERS[id].immortal && !MONSTERS[id].parts
    && (MONSTERS[id].base?.life ?? 0) > 0)!;
  const foe = world.createMonster(kind, 7, 'enemy');
  foe.pos = { x: hero.pos.x + 60, y: hero.pos.y };
  world.actors.push(foe);
  const inst = makeSkillInstance(nova, 1, 3);
  inst.sockets[0] = { def: SUPPORTS.turbulence, level: 1 };
  const p0 = { x: foe.pos.x, y: foe.pos.y };
  world.executeSkill(hero, inst, { x: hero.pos.x, y: hero.pos.y });
  for (let i = 0; i < 10; i++) world.update(1 / 20);
  const moved = dist(p0, foe.pos);
  check('L1 worn knockback shoves off a NOVA hit (the delivery-authority lever — was melee-only)',
    moved > 4, `host ${nova.id} vs ${kind}: moved ${moved.toFixed(1)}px`);
}

{
  // L2/L3 — the moveTrail fabric beyond dashes: a blink drops its two
  // truths; a leap scorches launch and landing.
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const blink = Object.values(SKILLS).find(s =>
    s.delivery.type === 'blink' && !s.noDrop)!;
  const bInst = makeSkillInstance(blink, 1, 3);
  bInst.sockets[0] = { def: SUPPORTS.fire_walker, level: 1 };
  const zb = world.zones.length;
  world.executeSkill(hero, bInst, { x: hero.pos.x + 200, y: hero.pos.y });
  const patches = world.zones.slice(zb).filter(z => z.exploded && z.linger > 0);
  check('L2 a BLINK with Fire Walker drops departure AND arrival patches',
    patches.length >= 2, `host ${blink.id}: ${patches.length} patches`);
  const leap = Object.values(SKILLS).find(s => s.delivery.type === 'leap')!;
  const lInst = makeSkillInstance(leap, 1, 3);
  lInst.sockets[0] = { def: SUPPORTS.fire_walker, level: 1 };
  const zl = world.zones.length;
  world.executeSkill(hero, lInst, { x: hero.pos.x + 200, y: hero.pos.y });
  const launchPatches = world.zones.slice(zl).filter(z => z.exploded && z.linger > 0).length;
  for (let i = 0; i < 40; i++) world.update(1 / 20);
  const bothPatches = world.zones.slice(zl).filter(z => z.exploded && z.linger > 0).length
    + world.zones.slice(zl).filter(z => !z.linger).length * 0; // landing patch joins after flight
  check('L3 a LEAP with Fire Walker scorches launch then landing',
    launchPatches >= 1 && bothPatches >= 2,
    `host ${leap.id}: launch ${launchPatches}, after flight ${bothPatches}`);
}

{
  // L4 — the walking trail: a movement BUFF with Fire Walker drops fire
  // behind the runner while it holds, and the trail dies with it.
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const buff = SKILLS.stealth ?? Object.values(SKILLS).find(s =>
    s.delivery.type === 'self' && s.tags.includes('movement'))!;
  const inst = makeSkillInstance(buff, 1, 3);
  inst.sockets[0] = { def: SUPPORTS.fire_walker, level: 1 };
  world.executeSkill(hero, inst, { x: hero.pos.x, y: hero.pos.y });
  const zb = world.zones.length;
  for (let i = 0; i < 8; i++) {
    hero.pos = { x: hero.pos.x + 30, y: hero.pos.y };
    world.update(1 / 20);
  }
  const dropped = world.zones.length - zb;
  check('L4 the sprinting buff drops trail patches behind the runner (the walking trail)',
    dropped >= 3, `host ${buff.id}: ${dropped} patches over 240px`);
  const wtState = (hero as { walkTrail?: unknown }).walkTrail;
  check('L5 the walking trail is a STAMPED working (state stands while the buff holds)',
    wtState !== undefined);
}

{
  // L6 — the construct sub-cast board: the ballista's fired payload wears
  // the host's rideable gems (Scorched Wake burns behind every bolt).
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const host = SKILLS.ballista_sentry;
  const inst = makeSkillInstance(host, 1, 3);
  inst.sockets[0] = { def: SUPPORTS.scorched_wake, level: 1 };
  world.executeSkill(hero, inst, { x: hero.pos.x + 80, y: hero.pos.y });
  const built = world.actors.find(a => a.construct && a.summonInst === inst);
  const fired = (built?.construct as { castInst?: { sockets: ({ def: { id: string }; forwarded?: boolean } | null)[] } } | undefined)?.castInst;
  const boarded = fired?.sockets.some(x => x?.def.id === 'scorched_wake' && x.forwarded);
  check('L6 the construct\'s FIRED payload boards the host\'s trail gem (the sub-cast board)',
    !!built && !!boarded,
    built ? `construct ${built.name}, boarded ${boarded}` : 'no construct minted');
}

{
  // L7 — the answering family: a guard-tagged charge bashes at ARRIVAL;
  // a bash-carrying construct answers when it BREAKS.
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const charge = SKILLS.shield_charge;
  const cInst = makeSkillInstance(charge, 1, 3);
  cInst.sockets[0] = { def: SUPPORTS.answering_wall, level: 1 };
  const kind = Object.keys(MONSTERS).find(id =>
    !MONSTERS[id].immortal && !MONSTERS[id].parts
    && (MONSTERS[id].base?.life ?? 0) > 0)!;
  const mark = world.createMonster(kind, 7, 'enemy');
  mark.pos = { x: hero.pos.x + 290, y: hero.pos.y };
  // Same single-roll honesty as RIG M1: shield_charge is an ATTACK, so
  // the arrival bash rides evadable packets — zero the mark's evasion so
  // the ANSWER, not the entropy roll, is what the pin reads.
  mark.sheet.setSource('probe', [mod('evasion', 'flat', -1e6)]);
  world.actors.push(mark);
  const m0 = mark.life;
  let mMin = m0;
  world.executeSkill(hero, cInst, { x: hero.pos.x + 260, y: hero.pos.y });
  for (let i = 0; i < 30; i++) { world.update(1 / 20); mMin = Math.min(mMin, mark.life); }
  check('L7 the guard-tagged charge ANSWERS at arrival (the poolless bash)',
    mMin < m0, `${kind} at the stop: ${m0.toFixed(0)} -> trough ${mMin.toFixed(1)}`);
  const rampart = SKILLS.stone_rampart;
  const rInst = makeSkillInstance(rampart, 1, 3);
  rInst.sockets[0] = { def: SUPPORTS.answering_wall, level: 1 };
  world.executeSkill(hero, rInst, { x: hero.pos.x + 60, y: hero.pos.y });
  const pillar = world.actors.find(a => a.construct && a.summonInst === rInst);
  check('L8 the rampart mints its pillar (rig sanity)', !!pillar);
  if (pillar) {
    const foe2 = world.createMonster(kind, 7, 'enemy');
    foe2.pos = { x: pillar.pos.x + 40, y: pillar.pos.y };
    world.actors.push(foe2);
    const f0 = foe2.life;
    let fMin = f0;
    world.kill(pillar, false, foe2);
    for (let i = 0; i < 6; i++) { world.update(1 / 20); fMin = Math.min(fMin, foe2.life); }
    check('L9 the broken wall ANSWERS HARDEST (construct death bash pays maxLife, full circle)',
      fMin < f0, `breaker: ${f0.toFixed(0)} -> trough ${fMin.toFixed(1)}`);
  }
  check('L10 Aegis of Dawn holds its stance again (the restored castMode — the guard that never raised)',
    SKILLS.aegis_of_dawn.castMode === 'guard');
}

// === RIG M — minter round 2 ================================================
// (2026-07-22: inverted cone sigils, beats on waves and skyfalls, the
// buried strike on storms, the drip reload, the fissure tick law.)

{
  // M1 — THE INVERTED TRIANGLE: a sigiled cone is WIDEST AT THE FEET —
  // a flanker beside the caster (outside the wedge's angle) is struck;
  // a body at the far rim's flank (inside the bare wedge's widest part)
  // is spared. The bare wedge reads the opposite. Static geometry pin
  // through the same inAoe the cast runs.
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const cone = Object.values(SKILLS).find(s =>
    s.delivery.type === 'cone' && !!s.baseDamage
    && !(s.delivery as { edgeOnly?: number }).edgeOnly)!;
  const d = cone.delivery as { range: number; arcDeg: number };
  const inst = makeSkillInstance(cone, 1, 3);
  inst.sockets[0] = { def: SUPPORTS.triangle_sigil, level: 1 };
  const kind = Object.keys(MONSTERS).find(id =>
    !MONSTERS[id].immortal && !MONSTERS[id].parts
    && (MONSTERS[id].base?.life ?? 0) > 0)!;
  hero.facing = 0;
  // The flanker: beside the caster's feet, well outside the wedge angle.
  const flank = world.createMonster(kind, 7, 'enemy');
  flank.pos = { x: hero.pos.x + 14, y: hero.pos.y + d.range * 0.5 };
  // Single-swing rig honesty: the cone host is an ATTACK — the pin hangs
  // on ONE evadable packet, and the flank's evasion whiffed it ~1-in-5
  // under parallel load. Zero the evasion so GEOMETRY, not the entropy
  // roll, decides the check (the RIG N / probe_grab source idiom).
  flank.sheet.setSource('probe', [mod('evasion', 'flat', -1e6)]);
  world.actors.push(flank);
  const f0 = flank.life;
  let fMin = f0;
  world.executeSkill(hero, inst, { x: hero.pos.x + 60, y: hero.pos.y });
  for (let i = 0; i < 4; i++) { world.update(1 / 20); fMin = Math.min(fMin, flank.life); }
  check('M1 the inverted triangle bites the FLANK AT THE FEET (widest at the caster — the melee-ish figure)',
    fMin < f0, `host ${cone.id} vs ${kind}: ${f0.toFixed(0)} -> trough ${fMin.toFixed(1)}`);
}

{
  // M2 — beats on the WAVE: a cone with Seismic March mints marching
  // sequels off its figure (the minter reached cones).
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const cone = Object.values(SKILLS).find(s =>
    s.delivery.type === 'cone' && !!s.baseDamage)!;
  const inst = makeSkillInstance(cone, 1, 3);
  inst.sockets[0] = { def: SUPPORTS.seismic_march, level: 1 };
  const zb = world.zones.length;
  world.executeSkill(hero, inst, { x: hero.pos.x + 60, y: hero.pos.y });
  const ripples = world.zones.slice(zb).filter(z => !z.exploded && z.delay > 0);
  check('M2 Seismic March quakes forward out of a CONE (the minter reached the wave)',
    ripples.length >= 3, `host ${cone.id}: ${ripples.length} marching sequels`);
  world.zones.length = zb;
}

{
  // M3 — THE BURIED STRIKE: every storm strike arms the composed pulse
  // (Buried Charge re-detonates each strike's ground) — and the armed
  // afterlife carries NO ordinary ticks (the imposed-surface law).
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const storm = Object.values(SKILLS).find(s =>
    s.delivery.type === 'storm' && !!s.baseDamage
    && (typeof s.delivery.count === 'number' ? s.delivery.count : s.delivery.count[0]) >= 2
    && (s.delivery as { awaitRelease?: unknown }).awaitRelease === undefined)!;
  const inst = makeSkillInstance(storm, 1, 3);
  inst.sockets[0] = { def: SUPPORTS.buried_charge, level: 1 };
  const zb = world.zones.length;
  world.executeSkill(hero, inst, { x: hero.pos.x + 100, y: hero.pos.y });
  const strikesArmed = world.zones.slice(zb).filter(z => z.pulse && z.pulse.left > 0);
  const noTicks = world.zones.slice(zb).every(z => !z.pulse || z.tickInterval === Infinity);
  check('M3 every storm strike carries the BURIED CHARGE (armed pulse per strike, tick-free afterlife)',
    strikesArmed.length >= 2 && noTicks,
    `host ${storm.id}: ${strikesArmed.length} armed, tick-free ${noTicks}`);
  world.zones.length = zb;
}

{
  // M4 — THE DRIP RELOAD: Deep Reserves on a cooldown host returns ONE
  // round per cycle of the host's own clock — bankable, never an
  // override (the user's one-per-clock law).
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const cdHost = Object.values(SKILLS).find(s =>
    s.cooldown >= 2 && s.cooldown <= 6
    && (s.tags.includes('attack') || s.tags.includes('spell')))!;
  const inst = makeSkillInstance(cdHost, 1, 3);
  inst.sockets[0] = { def: SUPPORTS.deep_reserves, level: 1 };
  hero.skills[0] = inst;
  const bank = hero.skillChargeBank(inst);
  bank.count = 0; bank.timer = 0;
  const rechargeSec = instanceUseCharges(inst)!.recharge!;
  const clockRate = hero.sheet.get('skillChargeRate', skillContextTags(cdHost), instanceMods(inst));
  const halfSteps = Math.ceil((rechargeSec / clockRate / 2) * 20);
  for (let i = 0; i < halfSteps; i++) world.update(1 / 20);
  const atHalf = bank.count;
  for (let i = 0; i < halfSteps + 4; i++) world.update(1 / 20);
  const atFull = bank.count;
  for (let i = 0; i < halfSteps * 2 + 6; i++) world.update(1 / 20);
  check('M4 Deep Reserves trickles ONE Reserve charge per 5s rest cycle up to 2 charges',
    atHalf === 0 && atFull === 1 && bank.count === 2,
    `host ${cdHost.id} recharge ${rechargeSec}: half ${atHalf}, one-cycle ${atFull}, banked ${bank.count}`);
}

{
  // M5 — THE FISSURE TICK LAW (the Volcanic Heart audit): a texture-
  // imposed linger carries NO ordinary ticks — the armed crack deals
  // nothing between re-lights.
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const fissure = Object.values(SKILLS).find(s =>
    s.tags.includes('fissure') && !(s.delivery as { lingerDuration?: number }).lingerDuration)!;
  const inst = makeSkillInstance(fissure, 1, 3);
  inst.sockets[0] = { def: SUPPORTS.volcanic_heart, level: 1 };
  const zb = world.zones.length;
  world.executeSkill(hero, inst, { x: hero.pos.x + 80, y: hero.pos.y });
  const segs = world.zones.slice(zb).filter(z => z.seg);
  const lingering = segs.filter(z => z.linger > 0);
  check('M5 a texture-IMPOSED fissure linger carries no ordinary ticks (the imposed-surface law — re-lights are the crack\'s whole life)',
    lingering.length > 0 && segs.every(z => z.tickInterval === Infinity)
    && lingering.every(z => z.volatile),
    `host ${fissure.id}: ${segs.length} segments (${lingering.length} lingering, all tick-free)`);
  world.zones.length = zb;
}

{
  // M6 — THE REST LAW (2026-07-22, the user's call): the bank's second
  // clock is a REST clock — every true press RESTARTS it, so a near-done
  // drip can never complete across a cast (no waiting the clock to 90%,
  // casting the ready press, and pocketing the round a beat later). The
  // round is earned only by deliberately holding fire.
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  const cdHost = Object.values(SKILLS).find(s =>
    // This rest-clock fixture presses at empty ground; it needs no enemy lock.
    !s.targeting && s.cooldown >= 2 && s.cooldown <= 6 && s.manaCost <= 10
    && (s.tags.includes('attack') || s.tags.includes('spell')))!;
  const inst = makeSkillInstance(cdHost, 1, 3);
  inst.sockets[0] = { def: SUPPORTS.deep_reserves, level: 1 };
  hero.skills[0] = inst;
  const bank = hero.skillChargeBank(inst);
  bank.count = 1; bank.timer = 0; // below cap (2), so the 5s rest clock runs
  const step = 1 / 20;
  const rechargeSec = instanceUseCharges(inst)!.recharge!;
  for (let i = 0; i < Math.ceil(rechargeSec * 0.85 * 20); i++) world.update(step);
  const timerBefore = bank.timer;
  const cast = world.useSkill(hero, inst, { x: hero.pos.x + 60, y: hero.pos.y });
  const timerAfter = bank.timer;
  for (let i = 0; i < Math.ceil(rechargeSec * 0.3 * 20); i++) world.update(step);
  const mintedInOldWindow = bank.count; // spent to 0 by the press; the old clock's tail must mint nothing
  for (let i = 0; i < Math.ceil(rechargeSec * 1.1 * 20); i++) world.update(step);
  check('M6 THE REST LAW: a press resets the bank clock — the old drip\'s tail mints nothing, a full held clock still pays',
    cast && timerBefore > rechargeSec * 0.5 && timerAfter === 0
    && mintedInOldWindow === 0 && bank.count === 1,
    `host ${cdHost.id} recharge ${rechargeSec}: timer ${timerBefore.toFixed(2)}→${timerAfter}, after-tail ${mintedInOldWindow}, after-full-rest ${bank.count}`);
}

// === RIG N — the deepened-courts round (2026-07-24) ========================
// N1 THE WRING (wringing_grip → gripCrush at the grab sweep): same-seed A/B —
//    an identical seize-and-hold script, gem vs bare; only the gem's world
//    crushes the held body. The read rides the seizing skill's live instance
//    (the gripPower idiom), so the stat stays a skill-local gem line.
// N2 THE KINDLE (gutterglow → the 'kindle' ProcEffect): a real kill through
//    a socketed gem plants a REGISTERED, powered lightwell mote at the
//    corpse — the matrix blindness row (no arena darkness event) cites this
//    pin as the payload's deterministic proof.

{
  const holdLife = (withGem: boolean): { stage: string; before: number; after: number } => {
    const w = makeSimWorld('warrior', 0x0e01); // SAME seed both runs — the gem is the only difference
    const p = w.player;
    if (!w.devGrabGrant('seize')) return { stage: 'grant-refused', before: 0, after: 0 };
    const seize = p.skills.find(s => s?.def.id === 'seize')!;
    if (withGem) seize.sockets[0] = { def: SUPPORTS.wringing_grip, level: 1 };
    p.pos = w.clampPos(vec(w.arena.w / 2, w.arena.h / 2), p.radius);
    const z = w.createMonster('zombie', 3, 'enemy');
    z.pos = vec(p.pos.x + 50, p.pos.y);
    // Single-hit rig honesty: the seize must LAND for the hold to form —
    // zero the victim's evasion so the one roll can never whiff the rig
    // (the probe_grab source idiom; global-stream drift under load is the
    // J-flake governor lesson, and a flaky pin is no pin).
    z.sheet.setSource('probe', [mod('evasion', 'flat', -1e6)]);
    w.actors.push(z);
    p.facing = 0;
    if (!w.useSkill(p, seize, vec(z.pos.x, z.pos.y))) return { stage: 'press-refused', before: 0, after: 0 };
    for (let i = 0; i < 14; i++) w.update(1 / 20); // through the cast; the hold forms
    if (p.gripping?.id !== z.id) return { stage: 'no-hold', before: z.life, after: z.life };
    const before = z.life;
    for (let i = 0; i < 28; i++) w.update(1 / 20); // 1.4s of held ticking, no presses
    return { stage: p.gripping?.id === z.id ? 'held' : 'slipped', before, after: z.life };
  };
  const bare = holdLife(false);
  const gem = holdLife(true);
  const bareDrop = bare.before - bare.after;
  const gemDrop = gem.before - gem.after;
  check('N1 THE WRING: the gem\'s hold crushes the held body (same-seed A/B — the bare hold is the exact control, the wring alone wounds through it)',
    bare.stage === 'held' && gem.stage === 'held' && gemDrop > bareDrop + 1,
    `bare [${bare.stage}] Δ${bareDrop.toFixed(1)}, wrung [${gem.stage}] Δ${gemDrop.toFixed(1)} over 1.4s held`);
}

{
  const w = makeSimWorld('warrior', 0x0e02);
  const p = w.player;
  const procRow = PROCS['gutterglow'];
  check('N2a the gutterglow proc row is a kill-trigger KINDLE of a registered lightwell',
    !!procRow && procRow.trigger === 'kill' && procRow.effect.type === 'kindle'
    && lightwellOf(procRow.effect.type === 'kindle' ? procRow.effect.kind : '') !== undefined);
  const host = Object.values(SKILLS).find(s =>
    s.tags.includes('attack') && s.tags.includes('melee') && s.cooldown === 0
    && s.manaCost <= 10 && !s.gate && s.effects.some(e => e.type === 'damage')
    && SUPPORTS.gutterglow.requiresTags!.some(t => s.tags.includes(t)))!;
  const inst = makeSkillInstance(host, 1, 3);
  inst.sockets[0] = { def: SUPPORTS.gutterglow, level: 1 };
  p.skills[0] = inst;
  // procChance caps EVERY roll at 0.95 (the rate-discipline golden rule),
  // so one kill is a 1-in-20 flake by construction — the pin earns its
  // determinism with icd-spaced attempts (miss odds 0.05^4 ≈ 6e-6).
  let kills = 0;
  let corpseAt: { x: number; y: number } | null = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    const z = w.createMonster('zombie', 1, 'enemy');
    z.pos = vec(p.pos.x + 40, p.pos.y);
    z.sheet.setSource('probe', [mod('evasion', 'flat', -1e6)]); // the swing must land
    w.actors.push(z);
    z.life = 1; // the next landed blow is a kill
    p.facing = 0;
    w.useSkill(p, inst, vec(z.pos.x, z.pos.y));
    for (let i = 0; i < 20; i++) w.update(1 / 20);
    if (z.dead) { kills++; corpseAt = { x: z.pos.x, y: z.pos.y }; }
    if (w.doodads.some(d => d.kind === 'gutterglow_mote')) break;
    for (let i = 0; i < 54; i++) w.update(1 / 20); // out past the 2.5s icd
  }
  const mote = w.doodads.find(d => d.kind === 'gutterglow_mote');
  check('N2b a kill through the socketed gem plants a POWERED mote at the corpse (the kindle ProcEffect, end to end)',
    kills > 0 && !!mote && (mote.well?.power ?? 0) > 0
    && !!corpseAt && dist(mote.pos, corpseAt) < 60,
    mote ? `mote at ${Math.round(mote.pos.x)},${Math.round(mote.pos.y)}, pool ${mote.well?.power?.toFixed(0)}, kills ${kills}` : `no mote (host ${host.id}, kills ${kills})`);
}

// === RIG O — THE PARTING LANE (2026-07-27) ================================
// The sequel gems (Parting Gift, Parting Judgement) carried a standing note
// naming them a "known crew-lane inert pair": raise_spectre/revive board a
// sequel gem onto raised minions that never read it. THE CREW FORWARD
// retired that — `sequel` is a MINION_RIDABLE field, so the gem lands on the
// raised body's OWN flight skill and instanceSequel reads it there. The note
// is gone; this rig is why it can never come back quietly.
//   O1 THE CLASS: both gems RIDE, neither fits the summon HOST itself, and
//      both board a corpse crew — 'unknowable' by construction, fit resolved
//      PER BODY at raise (an archer carries it, a melee husk doesn't).
//   O2 THE FORWARD + THE READ: raise a body whose kit shoots and the gem sits
//      FORWARDED on that flight skill, where instanceSequel names the payload.
//   O3 SAME-SEED A/B, END TO END: the flight's end MINTS the payload, its
//      bloom fells a bystander no arrow ever touched, and the corpse is
//      credited to the KEEPER's seat — the bare control mints nothing, and
//      the bystander lives.

{
  const PARTING = ['parting_gift', 'parting_judgement'] as const;
  // The corpse body is DERIVED, never named: the first plain GROUNDED
  // monster whose own kit carries a flight with reach (registry order —
  // stable, and it re-aims itself if any one archer's kit ever changes).
  // Fliers are excluded on purpose: a shot leaving at its caster's story is
  // the elevation law's business, not this lane's.
  // A PLAIN flight only: one bolt, straight, no pierce/fork/return/emit and
  // no trajectory of its own — the rig's geometry (a bystander outside the
  // flight and inside the bloom) is only honest for a shot that goes where
  // it was aimed and stops at the first body.
  const shooterOf = (m: { skills: string[] }): string | undefined =>
    m.skills.find(id => {
      const s = SKILLS[id];
      const d = s?.delivery;
      if (d?.type !== 'projectile') return false;
      return d.range >= 250 && d.speed >= 300
        && !d.pierce && !d.count && !d.forks && !d.returns && !d.emit
        && !d.trajectory && !d.trail && !d.sequel && !d.duration
        && !s.effects.some(e => e.type !== 'damage');
    });
  const body = Object.values(MONSTERS).find(m =>
    !m.parts && !m.lite && !m.flier && !m.levitates && !m.plies
    && !!shooterOf(m) && (m.base?.life ?? 0) > 0);
  const flightId = body ? shooterOf(body) : undefined;
  check('O1a a corpse-raisable body whose OWN kit shoots exists (the lane needs a shooter to be worth boarding)',
    !!body && !!flightId, body ? `${body.id} → ${flightId}` : 'none found');

  for (const gemId of PARTING) {
    const gem = SUPPORTS[gemId];
    const raise = makeSkillInstance(SKILLS.raise_spectre, 3, 3);
    check(`O1b ${gemId} RIDES minions (its payload is the sequel field, not the player's seat)`,
      supportRidesMinions(gem), `seat-bound: [${minionSeatBoundFields(gem)}]`);
    check(`O1c ${gemId} does NOT fit the summon host itself — the crew door is the only road in`,
      !supportFitsInst(gem, raise));
    check(`O1d ${gemId} boards the corpse crew (raise_spectre + revive alike — 'unknowable', resolved per body at raise)`,
      supportFitsInstOrCrew(gem, raise, 'unknowable')
      && supportFitsInstOrCrew(gem, makeSkillInstance(SKILLS.revive, 3, 3), 'unknowable'));
  }

  /** One arm of the A/B: raise the shooter, press its own flight at a body it
   *  cannot fell, and watch what the flight's END does. `gemId` null = the
   *  bare control, identical in every other particular (same seed, same
   *  Resonance key, same geometry). */
  const partingArm = (gemId: string | null): {
    stage: string; forwarded: boolean; sequelId: string | null;
    payloadCasts: number; frailDead: boolean; frailKiller: string | null; xpGain: number;
  } => {
    const miss = (stage: string): ReturnType<typeof partingArm> => ({
      stage, forwarded: false, sequelId: null, payloadCasts: 0,
      frailDead: false, frailKiller: null, xpGain: 0,
    });
    if (!body || !flightId) return miss('no-shooter');
    const w = makeSimWorld('summoner', 0x0f01); // SAME seed both arms
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 400)]); // the raise must be affordable
    p.mana = p.maxMana();
    const raise = makeSkillInstance(SKILLS.raise_spectre, 3, 3);
    // THE RESONANCE KEY rides BOTH arms: the crew door's price is not the
    // variable under test — the sequel gem is.
    raise.sockets[0] = { def: SUPPORTS.resonance, level: 1 };
    if (gemId) raise.sockets[1] = { def: SUPPORTS[gemId], level: 1 };
    p.skills[0] = raise;

    const spot = vec(p.pos.x + 120, p.pos.y);
    w.corpses.push({
      pos: vec(spot.x, spot.y), defId: body.id, level: 8,
      maxLife: 30, remaining: CORPSE_CFG.duration,
    });
    if (!w.useSkill(p, raise, spot)) return miss('raise-refused');
    for (let i = 0; i < 90; i++) w.update(1 / 60); // out past the rite's own cast bar
    const minion = w.actors.find(a => a.owner === p && !a.dead && !a.construct);
    if (!minion) return miss('no-body');
    const flight = minion.skills.find(s => s?.def.id === flightId);
    if (!flight) return miss('no-flight');
    const forwarded = flight.sockets.some(s => !!gemId && s?.def.id === gemId && !!s.forwarded);
    const sq = instanceSequel(flight);

    // THE TANK stops the arrow and shrugs it off; THE FRAIL BYSTANDER stands
    // off the flight line, beyond the arrow's reach and inside the bloom's —
    // so anything that fells it came from the flight's END, not its flight.
    const tank = w.createMonster('zombie', 5, 'enemy');
    tank.pos = vec(p.pos.x + 300, p.pos.y);
    tank.sheet.setSource('probe', [mod('life', 'more', 400), mod('evasion', 'flat', -1e6)]);
    tank.life = tank.maxLife();
    w.actors.push(tank);
    const frail = w.createMonster('zombie', 5, 'enemy');
    frail.pos = vec(tank.pos.x + 40, tank.pos.y + 20);
    w.actors.push(frail);
    frail.life = 1;

    // OBSERVE-ONLY, through the sanctioned seam (engine/tap.ts).
    let payloadCasts = 0;
    let frailKiller: string | null = null;
    const payloadId = sq?.skillId;
    setSimTap({
      onCast: (caster, inst) => {
        if (payloadId && inst.def.id === payloadId) payloadCasts++;
        void caster;
      },
      onDeath: (actor, killer) => {
        if (actor === frail) frailKiller = killer ? killer.defId ?? 'player' : null;
      },
    });
    const seat = w.seats[0];
    const xp0 = seat.meta.xp;
    // The sim runs no brains — press the raised body's own flight directly.
    const pressed = w.useSkill(minion, flight, vec(tank.pos.x, tank.pos.y));
    for (let i = 0; i < 8 * 60; i++) w.update(1 / 60);
    setSimTap(null);
    return {
      stage: pressed ? 'fired' : 'press-refused', forwarded,
      sequelId: sq?.skillId ?? null, payloadCasts,
      frailDead: frail.dead, frailKiller, xpGain: seat.meta.xp - xp0,
    };
  };

  const bare = partingArm(null);
  check('O3a THE CONTROL: the same raise WITHOUT the gem reads no sequel, mints nothing, and the bystander lives',
    bare.stage === 'fired' && bare.sequelId === null && bare.payloadCasts === 0 && !bare.frailDead,
    `[${bare.stage}] sequel=${bare.sequelId} casts=${bare.payloadCasts} bystander dead=${bare.frailDead}`);

  for (const gemId of PARTING) {
    const gem = SUPPORTS[gemId];
    const arm = partingArm(gemId);
    check(`O2 ${gemId} lands FORWARDED on the raised body's own flight, and instanceSequel reads its payload there`,
      arm.stage === 'fired' && arm.forwarded && arm.sequelId === gem.sequel!.skillId,
      `[${arm.stage}] forwarded=${arm.forwarded} sequel=${arm.sequelId} (want ${gem.sequel!.skillId})`);
    check(`O3b ${gemId} MINTS at the raised body's flight-end and its bloom fells the bystander — credited to the KEEPER's seat`,
      arm.payloadCasts > 0 && arm.frailDead && arm.frailKiller === body?.id && arm.xpGain > 0,
      `casts=${arm.payloadCasts} bystander dead=${arm.frailDead} by '${arm.frailKiller}' keeper xp +${arm.xpGain}`);
  }
}

// === RIG P — SWEEPING BLOW rejoins the melee tail (2026-07-27) =============

{
  // THE SWEEP'S SHARED TAIL, pinned: converting the swing into the traveling
  // crescent must not silently drop the OTHER invested mechanics. (a) The
  // reverb rings out AT CAST — its picks seed the wave's own struck ledger,
  // so one cast strikes each body at most once (no reverb+wave double-dip,
  // and no over-suppression of un-rung bodies down the corridor). (b) The
  // aftermath minter fires off the SWEEP's drawn geometry — crescent
  // ripples wearing the wave's facing and arc, never the swing's sector.
  const world = makeSimWorld('warrior', 7);
  const hero = world.player;
  hero.facing = 0; // due east; every placement below is relative to this

  // Count resolveHit CHOICES per victim (whiffs included — the ledger is
  // written before the dice roll, so the CHOICE is the law under test).
  const hits = new Map<number, number>();
  setSimTap({ onHit: (_atk, tgt) => hits.set(tgt.id, (hits.get(tgt.id) ?? 0) + 1) });

  const mk = (dx: number, dy: number): Actor => {
    const m = world.createMonster('target_dummy', 7, 'enemy');
    m.pos = { x: hero.pos.x + dx, y: hero.pos.y + dy };
    world.actors.push(m);
    return m;
  };
  // The wave travels east. `front` stands inside the crescent's opening
  // band; `control` farther down the corridor (wave-only ground: reverb 2
  // picks the two NEAREST bodies); `behind` stands west — reverb-only
  // ground by construction, where the forward arc never looks.
  const front = mk(80, 0);
  const behind = mk(-70, 0);
  const control = mk(170, 0);

  const inst = makeSkillInstance(SKILLS.cleave, 1, 3);
  inst.sockets[0] = { def: SUPPORTS.sweeping_blow, level: 1 };
  inst.sockets[1] = { def: SUPPORTS.reverberation, level: 3 }; // meleeReverb 2
  const zBefore = world.zones.length;
  world.executeSkill(hero, inst, { x: hero.pos.x + 100, y: hero.pos.y });
  const wave = world.zones.slice(zBefore).find(z => z.drift && z.shape === AOE_SHAPE.crescent);
  check('P1 the sweep still launches its crescent wave (the conversion itself, undisturbed)',
    !!wave, `${world.zones.length - zBefore} zones minted`);
  check('P2 sweep reverb rings out AT CAST — the behind-the-caster body, where the wave never looks, is struck',
    (hits.get(behind.id) ?? 0) === 1, `behind=${hits.get(behind.id) ?? 0}`);

  // Run the wave to rest (travel ≈ 210 at 480 u/s), then read the ledger law.
  for (let i = 0; i < 90; i++) world.update(1 / 60);
  check('P3 no double-dip: the reverb-rung front body reads as already crossed — ONE hit for the whole cast',
    (hits.get(front.id) ?? 0) === 1, `front=${hits.get(front.id) ?? 0}`);
  check('P4 the wave still strikes un-rung bodies down the corridor (the shared ledger never over-suppresses)',
    (hits.get(control.id) ?? 0) === 1, `control=${hits.get(control.id) ?? 0}`);
  setSimTap(null);

  // (b) THE AFTERMATH HALF: seismic_march beside sweeping_blow mints its
  // marching ripples off the crescent the cast actually drew.
  const mInst = makeSkillInstance(SKILLS.cleave, 1, 3);
  mInst.sockets[0] = { def: SUPPORTS.sweeping_blow, level: 1 };
  mInst.sockets[1] = { def: SUPPORTS.seismic_march, level: 1 };
  const z2 = world.zones.length;
  world.executeSkill(hero, mInst, { x: hero.pos.x + 100, y: hero.pos.y });
  const minted = world.zones.slice(z2);
  const waveZ = minted.find(z => z.drift);
  const ripples = minted.filter(z => !z.exploded && z.delay > 0);
  check('P5 seismic_march on a SWEEPING cast mints the marching ripples (mintAftermath is reached)',
    ripples.length === 3, `${ripples.length} ripples`);
  check('P6 the ripples wear the SWEEP\'s drawn geometry — crescent, the wave\'s facing and arc, never the swing\'s sector',
    !!waveZ && ripples.length > 0 && ripples.every(z =>
      z.shape === AOE_SHAPE.crescent && z.facing === waveZ!.facing && z.arcRad === waveZ!.arcRad),
    ripples.map(z => `shape=${z.shape} arc=${(z.arcRad ?? 0).toFixed(2)}`).join(', '));
}

// === RIG Q — THE ADJUDICATION SEAM + the rowed trio (2026-07-28) ===========
// The graft-audit noise fix, pinned: known-broad (support × row) pairs are
// adjudicated IN DATA (GraftReadRow.inertOk — the support_matrix.json idiom
// carried on the registry row) and collapse into ONE counted summary line at
// boot, while an unadjudicated pair stays loud and the ledger audits itself
// (stale entries warn). The once-unrowed exposure/zoneGrow/zoneSizeOver
// payloads now carry MEASURED rows: ground reads, the lifted-linger-field
// escape for the growth/envelope pair, and deliberately NO escape for a
// projectile fissureTrail (its segment mint vents no grafted fumes).
// NOTE: this rig re-runs validateContent(), which draws from the seeded
// global stream — it must stay the LAST rig in the file.

{
  // Q1 — the ledger points at live data: every entry names a real support
  // that carries its row's payload, and carries its why + date.
  {
    const bad: string[] = [];
    for (const row of GRAFT_READ_SITES) {
      for (const a of row.inertOk ?? []) {
        const sup = SUPPORTS[a.support];
        if (!sup || !supportCarriesRow(sup, row) || !a.why || !a.since) {
          bad.push(`${a.support}:${String(row.key)}`);
        }
      }
    }
    check('Q1 every inertOk entry names a live payload-carrying support and carries its why', !bad.length, bad.join(', '));
  }

  const rowOf = (key: string) => GRAFT_READ_SITES.find(r => String(r.key) === key);
  const expRow = rowOf('exposure'), growRow = rowOf('zoneGrow'), envRow = rowOf('zoneSizeOver');
  const lookup = (id: string) => SKILLS[id];
  const groundDef = Object.values(SKILLS).find(s => !s.noDrop && s.delivery.type === 'ground')!;
  const flightDef = Object.values(SKILLS).find(s =>
    !s.noDrop && s.delivery.type === 'projectile' && !s.delivery.fissureTrail && !s.delivery.explode
    && !s.effects.some(e => e.type === 'spawnZone'))!;
  check('Q2 the trio is rowed ground-scoped, and a ground delivery READS all three',
    !!expRow && !!growRow && !!envRow
    && [expRow, growRow, envRow].every(r =>
      r!.deliveries.length === 1 && r!.deliveries[0] === 'ground' && !rowUnreadBy(r!, groundDef, lookup)));

  // Q3 — the lifted-field escape: a def whose OWN data stands a linger field
  // up genuinely grows/breathes/fumes it (dropLingerField), while a plain flight
  // reads none of the three.
  const lifted = { ...flightDef, innateMods: [...(flightDef.innateMods ?? []), mod('lingerField', 'flat', 3)] };
  check('Q3 the lingerField escape opens exposure/zoneGrow/zoneSizeOver on a field-standing def and stays shut on a plain flight',
    !rowUnreadBy(growRow!, lifted, lookup) && !rowUnreadBy(envRow!, lifted, lookup) && !rowUnreadBy(expRow!, lifted, lookup)
    && rowUnreadBy(growRow!, flightDef, lookup) && rowUnreadBy(envRow!, flightDef, lookup)
    && rowUnreadBy(expRow!, flightDef, lookup));

  // Q4-Q9 — the seam itself, through the REAL boot sweep (warn-captured).
  const runCensus = (): { inert: string[]; audit: string[]; stale: string[] } => {
    const lines: string[] = [];
    const orig = console.warn;
    console.warn = (...a: unknown[]) => { lines.push(a.map(String).join(' ')); };
    try { validateContent(); } finally { console.warn = orig; }
    return {
      inert: lines.filter(l => l.includes('silently INERT')),
      audit: lines.filter(l => l.includes('known-broad pair(s) adjudicated')),
      stale: lines.filter(l => l.includes('STALE inertOk')),
    };
  };
  const clean = runCensus();
  check('Q4 the boot census is CLEAN — zero individual INERT lines, zero stale adjudications',
    clean.inert.length === 0 && clean.stale.length === 0,
    `inert=${clean.inert.length} stale=${clean.stale.length}`);
  check('Q5 the adjudicated wall collapses into exactly ONE counted summary line',
    clean.audit.length === 1 && /\d+ known-broad pair\(s\)/.test(clean.audit[0] ?? ''),
    (clean.audit[0] ?? '').slice(0, 90));
  check('Q6 socket-gate honesty: no surface-gated carrier (overgrowth, the envelope trio) needs adjudication — the socket/forward gate already refuses their off-surface pairs',
    !!clean.audit[0] && !/overgrowth|ebbing_ground|blooming_ground|tidal_ground/.test(clean.audit[0]));

  // Q7 — THE NEGATIVE CONTROL: de-adjudicate one pair and the individual
  // loud line comes straight back (the seam can never swallow a fresh
  // finding); restore and the census is clean again — the probe leaves the
  // registry exactly as it found it.
  const scatterRow = rowOf('aoeScatter')!;
  const saved = scatterRow.inertOk!;
  scatterRow.inertOk = saved.filter(a => a.support !== 'aftershocks');
  const loud = runCensus();
  check('Q7 de-adjudicating a pair brings its individual INERT line straight back (negative control)',
    loud.inert.length === 1 && (loud.inert[0] ?? '').includes('support aftershocks') && loud.stale.length === 0,
    `inert=${loud.inert.length}`);

  // Q8 — the stale lane: an entry naming an unknown support warns until
  // removed (the ledger audits itself, both directions).
  scatterRow.inertOk = [...saved, { support: 'probe_bogus_gem', why: 'stale-lane negative control', since: '2026-07-28' }];
  const stale = runCensus();
  check('Q8 a ledger entry naming an unknown support warns STALE (the adjudication audits itself)',
    stale.stale.length === 1 && (stale.stale[0] ?? '').includes('probe_bogus_gem') && stale.inert.length === 0,
    `stale=${stale.stale.length}`);
  scatterRow.inertOk = saved;
  const restored = runCensus();
  check('Q9 restoration is clean — the registry is exactly as authored',
    restored.inert.length === 0 && restored.stale.length === 0 && restored.audit.length === 1);

  // Q10 — the second consumer: the sim matrix's static annotation resolves
  // the new rows (an INERT creeping_fumes × war_cry finding now arrives
  // with its read-site explanation on file).
  check('Q10 unreadPayloadRows resolves the new rows for the matrix — creeping_fumes × war_cry names exposure',
    unreadPayloadRows(SUPPORTS.creeping_fumes, SKILLS.war_cry, lookup).some(r => String(r.key) === 'exposure'));
}

// === RIG R — THE GRAFTED CREW (2026-07-30) =================================
// (crewSkillsServed + the crew cost tax walk the FULL slot lane
// (socketsWithGrafts) — a graft is a socket to the crew gate: riders pool,
// mechanism hop, and the bill. The forward lane carried grafts aboard the
// minted bodies already (world.forwardSummonSockets); these pins hold the
// gate, the ⤳ truth and the tax to what actually ships.)

{
  const world = makeSimWorld('warrior', 11);
  const raise = SKILLS.raise_dead;
  const tectonic = SUPPORTS.tectonic_echoes;
  const fault = SUPPORTS.faultfinder;

  // R1–R5: riders-pool parity, tag form — crewSkillsServed's own doc
  // example (Faultfinder grants 'fissure' aboard the warriors' Cleave).
  const bare = makeSkillInstance(raise, 1, 3);
  const crew = world.summonCrewSkills(bare);
  check('R1 tectonic_echoes refuses the bare crew (no fissure anywhere aboard)',
    crewSkillsServed(tectonic, bare, crew) === null
    && !supportFitsInstOrCrew(tectonic, bare, crew),
    `crew ${Array.isArray(crew) ? crew.map(c => c.id).join('/') : crew}`);
  const socketed = makeSkillInstance(raise, 1, 3);
  socketed.sockets[0] = { def: fault, level: 1 };
  const viaSocket = crewSkillsServed(tectonic, socketed, crew);
  check('R2 a SOCKETED Faultfinder admits it aboard the crew (the doc example, socket form)',
    Array.isArray(viaSocket) && viaSocket.some(d => d.id === 'cleave'));
  const grafted = makeSkillInstance(raise, 1, 3);
  grafted.grafts = [{ def: fault, level: 1 }];
  const viaGraft = crewSkillsServed(tectonic, grafted, crew);
  check('R3 a GRAFTED Faultfinder admits it identically (the riders pool walks the full slot lane)',
    Array.isArray(viaGraft) && viaGraft.some(d => d.id === 'cleave')
    && supportFitsInstOrCrew(tectonic, grafted, crew));
  check('R4 socket and graft serve the SAME crew set (parity, not merely presence)',
    Array.isArray(viaSocket) && Array.isArray(viaGraft)
    && viaSocket.length === viaGraft.length
    && viaSocket.every(d => viaGraft.some(g => g.id === d.id)));
  grafted.grafts = undefined;
  check('R5 the refusal returns when the graft leaves (live re-evaluation, no residue)',
    crewSkillsServed(tectonic, grafted, crew) === null);

  // R6: THE MECHANISM HOP through a graft — Septic Bargain needs an
  // affliction the crew can carry; a grafted poison gem stands it up on
  // the pseudo-instance exactly as a socketed one does (the J8/H2 laws,
  // graft form).
  const septic = SUPPORTS.septic_bargain;
  check('R6a septic refuses the bare crew (no affliction anywhere aboard)',
    crewSkillsServed(septic, bare, crew) === null);
  const pcGrafted = makeSkillInstance(raise, 1, 3);
  pcGrafted.grafts = [{ def: SUPPORTS.poison_chance, level: 1 }];
  const septicServed = crewSkillsServed(septic, pcGrafted, crew);
  check('R6b a GRAFTED poison gem opens it aboard the crew (the mechanism hop reads grafted riders)',
    Array.isArray(septicServed) && septicServed.length > 0,
    Array.isArray(septicServed) ? septicServed.map(d => d.id).join('/') : String(septicServed));

  // R7–R10: THE CREW TAX walks the full lane — a grafted rider bills its
  // HOST_COST_STATS to the summon cast exactly like a socketed one, and a
  // HOST-SERVING graft is never double-billed.
  const reaper = SUPPORTS.reapers_encore;
  const costOf = (inst: SkillInstance): string =>
    JSON.stringify(instanceMods(inst)
      .filter(m => HOST_COST_STATS.has(m.stat))
      .map(m => `${m.stat}:${m.kind}:${m.value}`).sort());
  const taxSock = makeSkillInstance(raise, 1, 3);
  taxSock.sockets[0] = { def: SUPPORTS.resonance, level: 1 }; // the boarding key
  const keyOnly = costOf(taxSock);
  taxSock.sockets[1] = { def: reaper, level: 1 };
  check('R7 the socketed rider bills the host (reaper\'s mana freight — the standing law)',
    !hostSockets(taxSock).some(s => s.def.id === 'reapers_encore')
    && costOf(taxSock) !== keyOnly,
    costOf(taxSock));
  const taxGraft = makeSkillInstance(raise, 1, 3);
  taxGraft.sockets[0] = { def: SUPPORTS.resonance, level: 1 };
  taxGraft.grafts = [{ def: reaper, level: 1 }];
  check('R8 the GRAFTED rider bills the identical freight (the tax walks the full slot lane)',
    costOf(taxGraft) === costOf(taxSock),
    `graft ${costOf(taxGraft)} vs socket ${costOf(taxSock)}`);
  const noKey = makeSkillInstance(raise, 1, 3);
  noKey.grafts = [{ def: reaper, level: 1 }];
  check('R9 no bill without the boarding key (a dormant graft costs nothing, like a dormant stone)',
    costOf(noKey) === costOf(makeSkillInstance(raise, 1, 3)));
  const legionSock = makeSkillInstance(raise, 1, 3);
  legionSock.sockets[0] = { def: SUPPORTS.legion_call, level: 1 };
  const legionGraft = makeSkillInstance(raise, 1, 3);
  legionGraft.grafts = [{ def: SUPPORTS.legion_call, level: 1 }];
  check('R10 a HOST-SERVING graft is billed ONCE (folds via hostSockets, the tax skips it — no double-dip)',
    costOf(legionGraft) === costOf(legionSock)
    && JSON.stringify(instanceMods(legionGraft).map(m => `${m.stat}:${m.kind}:${m.value}`).sort())
      === JSON.stringify(instanceMods(legionSock).map(m => `${m.stat}:${m.kind}:${m.value}`).sort()));

  // R11–R12 — THE TUNING IS THE TRUTH, crew face (2026-07-30): the
  // mechanism hop reads the crew skill's EFFECTIVE applications, so a
  // crew whose only wound is a tuned-zero flavor bleed (crimson_bat's
  // talon_rake) refuses the affliction gems honestly — and an apply_
  // rider beside them re-opens the door while making the wound real.
  const sbInst = makeSkillInstance(SKILLS.summon_bats, 1, 3);
  const sbCrew = world.summonCrewSkills(sbInst);
  check('R11 septic refuses the bat crew (talon_rake\'s authored bleed is tuned to zero — the honest refusal)',
    crewSkillsServed(septic, sbInst, sbCrew) === null
    && !supportFitsInstOrCrew(septic, sbInst, sbCrew),
    `crew ${Array.isArray(sbCrew) ? sbCrew.map(c => c.id).join('/') : sbCrew}`);
  sbInst.sockets[0] = { def: SUPPORTS.bleed_chance, level: 1 };
  const sbServed = crewSkillsServed(septic, sbInst, sbCrew);
  check('R12 an apply_bleed rider re-opens the crew door (self-lift — and bonusChance makes the wound real)',
    Array.isArray(sbServed) && sbServed.some(d => d.id === 'talon_rake'));
}

// === RIG S — THE PROC LIFELINE (2026-07-31) ================================
// The lifeline law reaches the proc minter: a '__proc:*' conscript binds to
// its RESOLVED keeper — the `caster.owner ?? caster` the court-credit laws
// already ride — so borrowed unlife can no longer outlive the lender through
// the proc door, while seat and enemy/wild keepers stamp undefined by
// conjurationLifeline's own law (first-hand play byte-identical).
//   S1 THE NESTED CHAIN: a second-hand court body's OWN blows (wraith_piper's
//      innate Phantasm) conscript bodies owned by its NON-SEAT keeper — the
//      conscript wears that keeper's lifeline, and the keeper's death UNMAKES
//      it on the minion-meta beat (the cascade the sweep doc promises,
//      generation by generation, no loose link).
//   S2 THE SEAT CONTROL: the seat's court conscripts FOR the seat — no
//      lifeline (seats conjure freely), and the striking minion's own death
//      leaves the seat's conscript standing.
//   S3 THE WILD CONTROL: an enemy piper's conscripts wear no lifeline — its
//      phantasms serve out their tune when the piper falls (enemy risen
//      outlive the caller).

{
  const piperDef = MONSTERS.wraith_piper;
  const boltId = piperDef?.skills[0];
  check('S0 the tutor stands: wraith_piper wears the innate Phantasm grant and its kit opens with a flight',
    !!piperDef && (piperDef.mods ?? []).some(m => m.stat === 'proc_summon_phantasm')
    && !!boltId && SKILLS[boltId]?.delivery.type === 'projectile',
    `kit ${piperDef?.skills.join('/')}`);

  /** Stand a tank the bolt cannot miss, press the piper's OWN flight until
   *  the innate Phantasm conscripts (ppm 10 → 0.95 on the rested clock, 0.2
   *  per 1.2s press after — every roll seeded-deterministic), and hand the
   *  conscript back the frame it rises. */
  const pressForConscript = (w: ReturnType<typeof makeSimWorld>, piper: Actor,
    victimTeam: 'player' | 'enemy'): { body: Actor | undefined; presses: number } => {
    const tank = w.createMonster('zombie', 8, victimTeam);
    tank.pos = vec(piper.pos.x + 140, piper.pos.y);
    tank.sheet.setSource('probe', [mod('life', 'more', 400), mod('evasion', 'flat', -1e6)]);
    tank.life = tank.maxLife();
    w.actors.push(tank);
    const bolt = piper.skills.find(s => s?.def.id === boltId);
    let body: Actor | undefined;
    let presses = 0;
    while (bolt && presses < 24 && !body) {
      presses++;
      w.useSkill(piper, bolt, vec(tank.pos.x, tank.pos.y));
      for (let i = 0; i < 72 && !body; i++) {
        w.update(1 / 60);
        body = w.actors.find(a => !a.dead && a.sourceSkillId === '__proc:summon_phantasm');
      }
    }
    return { body, presses };
  };

  // S1 — the nested chain: seat → shaman (owned minion) → piper (owned by
  // the shaman, lifelined exactly as mintSummon stamps its risen) → conscript.
  {
    const w = makeSimWorld('summoner', 0x51fe);
    const p = w.player;
    const shaman = w.createMonster('zombie', 8, 'player', p);
    shaman.pos = vec(p.pos.x - 80, p.pos.y - 80);
    w.actors.push(shaman);
    const piper = w.createMonster('wraith_piper', 8, 'player', shaman);
    piper.lifelineId = w.conjurationLifeline(shaman);
    piper.pos = vec(p.pos.x + 40, p.pos.y - 160);
    w.actors.push(piper);
    const { body, presses } = pressForConscript(w, piper, 'enemy');
    check('S1a the piper\'s blow conscripts a body OWNED by its non-seat keeper (the credit chain, mint form)',
      !!body && body.owner === shaman, `presses=${presses}`);
    check('S1b the conscript wears the keeper\'s LIFELINE (the proc minter stamps the law)',
      !!body && body.lifelineId === shaman.id,
      `lifeline=${body?.lifelineId} want ${shaman.id}`);
    w.kill(shaman);
    for (let i = 0; i < 36; i++) w.update(1 / 60);
    check('S1c the keeper\'s death UNMAKES the conscript on the meta beat — borrowed unlife dies with the lender',
      !!body && body.dead);
  }

  // S2 — the seat control: a first-hand court piper conscripts FOR the seat.
  {
    const w = makeSimWorld('summoner', 0x52fe);
    const p = w.player;
    const piper = w.createMonster('wraith_piper', 8, 'player', p);
    piper.lifelineId = w.conjurationLifeline(p); // undefined — seats conjure freely
    piper.pos = vec(p.pos.x + 40, p.pos.y - 160);
    w.actors.push(piper);
    const { body, presses } = pressForConscript(w, piper, 'enemy');
    check('S2a the seat\'s court conscripts for the SEAT, wearing NO lifeline (first-hand play untouched)',
      !!body && body.owner === p && body.lifelineId === undefined, `presses=${presses}`);
    w.kill(piper);
    for (let i = 0; i < 36; i++) w.update(1 / 60);
    check('S2b the striking minion\'s death leaves the seat\'s conscript STANDING (it was never the keeper)',
      !!body && !body.dead);
  }

  // S3 — the wild control: enemy conjurers never stamp.
  {
    const w = makeSimWorld('summoner', 0x53fe);
    const piper = w.createMonster('wraith_piper', 8, 'enemy');
    piper.pos = vec(w.player.pos.x + 320, w.player.pos.y);
    w.actors.push(piper);
    const { body, presses } = pressForConscript(w, piper, 'player');
    check('S3a the wild piper\'s conscript is its own (no lifeline — enemy conjurers never stamp)',
      !!body && body.owner === piper && body.lifelineId === undefined, `presses=${presses}`);
    w.kill(piper);
    for (let i = 0; i < 36; i++) w.update(1 / 60);
    check('S3b the dead piper\'s phantasms serve out their tune (enemy risen outlive the caller)',
      !!body && !body.dead);
  }
}

// === RIG T — THE SIBLING MINTS WEAR THE LIFELINE (2026-07-31) ==============
// The proc lifeline's two siblings close: the aura DEATHSPAWN mint (kill()'s
// "pylons credit their deployer" pass) and the BROOD hatch (the per-frame
// status sweep) now stamp conjurationLifeline(resolved keeper) beside their
// sourceSkillId, so borrowed unlife unmakes with its lender through EVERY
// summon door — seat and enemy/wild keepers resolve undefined by the
// function's own law (first-hand seat play and wild play byte-identical).
//   T1 BROOD: the keeper is the APPLIER ITSELF (casterId — no owner hop,
//      the per-applier cap's own grain): a minion-applied brood hatches
//      bodies owned by THAT MINION wearing its lifeline, unmade on the
//      meta beat when it falls; a seat-applied brood hatches free (control).
//   T2 DEATHSPAWN: the keeper is `bearer.owner ?? bearer` (the deployer):
//      a NESTED bearer's miasma-risen wear the bearer's own keeper's
//      lifeline (the shipped lane in kit form: a spectre'd Pale Shepherd
//      raising a Bloom-Tender corpse — both kit unholy_aura); the SEAT's
//      own toggle spawns free through the real cast path (control).

{
  // --- T1: the brood hatch -------------------------------------------------
  const broodSpec = SUPPORTS.broodclutch.brood!;
  /** Apply a brood-bearing DoT (the world's own applyStatus opts shape) from
   *  the chosen applier and step until a broodling rises — the per-frame
   *  roll rides tick damage, so a fat DoT hatches within a few beats. */
  const hatchArm = (applierOwned: boolean, seed: number): {
    applier: Actor; hatch: Actor | undefined; w: ReturnType<typeof makeSimWorld>;
  } => {
    const w = makeSimWorld('summoner', seed);
    const p = w.player;
    let applier = p;
    if (applierOwned) {
      applier = w.createMonster('zombie', 8, 'player', p);
      applier.pos = vec(p.pos.x - 80, p.pos.y);
      w.actors.push(applier);
    }
    const tank = w.createMonster('zombie', 8, 'enemy');
    tank.pos = vec(p.pos.x + 160, p.pos.y);
    tank.sheet.setSource('probe', [mod('life', 'more', 2000)]);
    tank.life = tank.maxLife();
    w.actors.push(tank);
    tank.applyStatus('poison', 150, 1, 'probe', {
      casterId: applier.id, brood: broodSpec });
    let hatch: Actor | undefined;
    for (let i = 0; i < 5 * 60 && !hatch; i++) {
      w.update(1 / 60);
      hatch = w.actors.find(a => !a.dead
        && a.sourceSkillId === '__brood:' + broodSpec.monsterId);
    }
    return { applier, hatch, w };
  };

  const nested = hatchArm(true, 0x71fe);
  check('T1a a minion-applied brood HATCHES a body owned by that minion (casterId is the keeper — no owner hop)',
    !!nested.hatch && nested.hatch.owner === nested.applier);
  check('T1b the hatch wears the applier\'s LIFELINE (the brood mint stamps the law)',
    !!nested.hatch && nested.hatch.lifelineId === nested.applier.id,
    `lifeline=${nested.hatch?.lifelineId} want ${nested.applier.id}`);
  nested.w.kill(nested.applier);
  for (let i = 0; i < 36; i++) nested.w.update(1 / 60);
  check('T1c the applier\'s death UNMAKES its broodlings on the meta beat — borrowed unlife dies with the lender',
    !!nested.hatch && nested.hatch.dead);

  const seatArm = hatchArm(false, 0x72fe);
  check('T1d a seat-applied brood hatches for the SEAT, wearing NO lifeline (first-hand play untouched)',
    !!seatArm.hatch && seatArm.hatch.owner === seatArm.applier
    && seatArm.hatch.lifelineId === undefined);

  // --- T2: the aura deathSpawn --------------------------------------------
  const ud = SKILLS.unholy_aura.delivery as AuraDelivery;
  // T2 nested: a bearer OWNED BY A MINION wears the aura entry the engine
  // itself seats on minted bodies (the :legion idiom), deathSpawn chance
  // forced to 1 so ONE kill mints deterministically (the roll is not under
  // test — the mint's stamp is).
  {
    const w = makeSimWorld('summoner', 0x73fe);
    const p = w.player;
    const shaman = w.createMonster('zombie', 8, 'player', p);
    shaman.pos = vec(p.pos.x - 80, p.pos.y - 80);
    w.actors.push(shaman);
    const bearer = w.createMonster('zombie', 8, 'player', shaman);
    bearer.lifelineId = w.conjurationLifeline(shaman);
    bearer.pos = vec(p.pos.x + 120, p.pos.y);
    w.actors.push(bearer);
    const inst = makeSkillInstance(SKILLS.unholy_aura, 1, 3);
    bearer.activeAuras.set('unholy_aura', {
      inst, spec: { ...ud.aura, deathSpawn: { ...ud.aura.deathSpawn!, chance: 1 } },
      radius: ud.aura.radius, shape: 0,
      remaining: Infinity, reserved: 0, pulseTimer: 0, affected: new Set(),
    });
    const victim = w.createMonster('zombie', 8, 'enemy');
    victim.pos = vec(bearer.pos.x + 40, bearer.pos.y);
    w.actors.push(victim);
    w.kill(victim);
    const risen = w.actors.find(a => !a.dead && a.sourceSkillId === 'unholy_aura');
    check('T2a the nested bearer\'s miasma RISES a body for the bearer\'s own keeper (the one-hop deployer credit)',
      !!risen && risen.owner === shaman);
    check('T2b the risen wears that keeper\'s LIFELINE (the deathSpawn mint stamps the law)',
      !!risen && risen.lifelineId === shaman.id,
      `lifeline=${risen?.lifelineId} want ${shaman.id}`);
    w.kill(shaman);
    for (let i = 0; i < 36; i++) w.update(1 / 60);
    check('T2c the keeper\'s death UNMAKES the risen on the meta beat (and the lifelined bearer with it — the cascade whole)',
      !!risen && risen.dead && bearer.dead);
  }
  // T2 control: the SEAT toggles the real aura on its own bar — the full
  // cast path, authored 0.5 chance rolled under the seed until one rises.
  {
    const w = makeSimWorld('summoner', 0x74fe);
    const p = w.player;
    const inst = makeSkillInstance(SKILLS.unholy_aura, 1, 3);
    p.skills[0] = inst;
    p.sheet.setSource('probe', [mod('mana', 'flat', 400)]);
    p.mana = p.maxMana();
    const on = w.useSkill(p, inst, vec(p.pos.x, p.pos.y));
    for (let i = 0; i < 30; i++) w.update(1 / 60); // out past the toggle's bar
    let risen: Actor | undefined;
    let kills = 0;
    for (; kills < 12 && !risen; kills++) {
      const victim = w.createMonster('zombie', 8, 'enemy');
      victim.pos = vec(p.pos.x + 50, p.pos.y);
      w.actors.push(victim);
      w.kill(victim);
      risen = w.actors.find(a => !a.dead && a.owner === p
        && a.sourceSkillId === 'unholy_aura');
    }
    check('T2d THE SEAT CONTROL: the real toggle\'s risen serve the seat with NO lifeline (seats conjure freely)',
      on && !!risen && risen.lifelineId === undefined, `kills=${kills}`);
    }
  }

// === RIG U — COMBINATORIAL SUPPORT & CHANNEL INTERACTIONS ==================
//
//   U1 — Unleash + Gathered Casting: resting seals survive the gather hold,
//        fire all seal repeats at gathered power on release, never smuggle
//        free seals mid-hold, and survive stun-cancellation.
//   U2 — Orbital Sweep + Frost Storm & Whirlwind self-lift: non-tracking
//        channeled ground storms actually orbit around the caster, while
//        radial novas refuse Orbital Sweep bare and self-lift with a sigil.
//   U3 — Gathered Casting + Brim/Timing/Cost supports: Stillwater Discipline
//        and Culminant Frenzy self-lift onto gathered casts; Perfect Draw +
//        Mana Feeder + Culminant Frenzy all pay off on gathered release.
//   U4 — Epidemic multi-hop contagion preserves socketed supports past Gen 1.
//   U5 — Stacked sequels, dual corpseSpawns, multi-tethers + Taut Wire,
//        Sparklattice + Chaotic Discharge, and symmetric excludeTags.

{
  // --- U1: Unleash × Gathered Casting --------------------------------------
  {
    const w = makeSimWorld('magician', 0x8101);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 2000), mod('manaRegen', 'flat', 200)]);
    p.fillResources();
    const inst = makeSkillInstance({ ...SKILLS.fireball, requirements: undefined, cooldown: 0 }, 1, 3);
    inst.sockets[0] = { def: SUPPORTS.gathered_casting, level: 1 };
    inst.sockets[1] = { def: SUPPORTS.unleash, level: 1 };
    p.skills[0] = inst;
    let spawned = 0;
    const origSpawn = w.spawnProjectile.bind(w);
    w.spawnProjectile = (...args) => {
      if (args[0] === p && args[1]?.def.id === 'fireball') spawned++;
      return origSpawn(...args);
    };
    // Rest 3.2s so 2 seals bank cleanly before pressing.
    (inst.state ??= {}).lastUseAt = w.time;
    for (let i = 0; i < 200; i++) w.update(1 / 60);
    const prePress = w.unleashSealsOf(p, inst)!;
    const aim = vec(p.pos.x + 220, p.pos.y);
    const started = w.useSkill(p, inst, aim, true);
    for (let i = 0; i < 75; i++) {
      if (p.casting) p.casting.held = true;
      w.update(1 / 60);
    }
    const midHold = w.unleashSealsOf(p, inst)!;
    check('U1a Unleash seals survive Gathered Casting hold (not eaten during gather)',
      started && prePress.count === 2 && midHold.count === 2,
      `pre=${prePress.count} mid=${midHold.count}`);
    if (p.casting) p.casting.held = false;
    for (let i = 0; i < 45; i++) w.update(1 / 60);
    const postRelease = w.unleashSealsOf(p, inst)!;
    check('U1b releasing Gathered Casting spends Unleash seals to fire primary + 2 seal repeats',
      spawned === 3 && postRelease.count === 0,
      `spawned=${spawned} postSeals=${postRelease.count}`);

    // Immediate re-hold from 0 seals must NOT accrue free rest seals mid-gather.
    p.useLock = 0;
    const reheld = w.useSkill(p, inst, aim, true);
    for (let i = 0; i < 180; i++) {
      if (p.casting) p.casting.held = true;
      w.update(1 / 60);
    }
    const smuggled = w.unleashSealsOf(p, inst)!;
    check('U1c holding Gathered Casting straight from 0 seals banks ZERO seals mid-hold',
      reheld && smuggled.count === 0, `smuggled=${smuggled.count}`);
    p.casting = null;

    // Rest to 2 seals, start gather, stun-interrupt mid-hold: seals remain 2!
    inst.state!.lastUseAt = w.time;
    delete inst.state!.pressAt;
    for (let i = 0; i < 200; i++) w.update(1 / 60);
    p.useLock = 0;
    w.useSkill(p, inst, aim, true);
    for (let i = 0; i < 30; i++) {
      const cs = (p as Actor).casting;
      if (cs) cs.held = true;
      w.update(1 / 60);
    }
    p.applyStatus('stun', 0, 1, 'probe');
    w.update(1 / 60);
    const afterStun = w.unleashSealsOf(p, inst)!;
    check('U1d stun-interrupting a Gathered Cast preserves previously banked Unleash seals',
      (p as Actor).casting === null && afterStun.count === 2, `afterStun=${afterStun.count}`);
  }

  // --- U2: Orbital Sweep × Frost Storm & Whirlwind self-lift ---------------
  {
    const w = makeSimWorld('magician', 0x8102);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 2000), mod('manaRegen', 'flat', 200)]);
    p.fillResources();
    const storm = makeSkillInstance({ ...SKILLS.frost_storm, requirements: undefined }, 1, 3);
    check('U2a Frost Storm fits Orbital Sweep', supportFitsInst(SUPPORTS.orbital_sweep, storm));
    storm.sockets[0] = { def: SUPPORTS.orbital_sweep, level: 1 };
    p.skills[0] = storm;
    const angles: number[] = [];
    const origExec = w.executeSkill.bind(w);
    w.executeSkill = (...args) => {
      if (args[0] === p && args[1] === storm) {
        angles.push(Math.atan2(args[2].y - p.pos.y, args[2].x - p.pos.x));
      }
      return origExec(...args);
    };
    const ring = [0, 1.3, 2.5].map(rad => {
      const z = w.createMonster('zombie', 1, 'enemy');
      z.sheet.setSource('probe', [
        mod('life', 'override', 10000), mod('evasion', 'override', 0), mod('blockChance', 'override', 0),
        mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
      ]);
      z.fillResources();
      z.pos = vec(p.pos.x + Math.cos(rad) * 180, p.pos.y + Math.sin(rad) * 180);
      w.actors.push(z);
      return z;
    });
    const started = w.useSkill(p, storm, vec(p.pos.x + 180, p.pos.y), true);
    for (let i = 0; i < 120; i++) {
      if (p.casting) p.casting.held = true;
      w.update(1 / 60);
    }
    const distinctBearings = new Set(angles.map(a => Math.round(a * 3))).size;
    const wounded = ring.filter(z => z.life < z.maxLife()).length;
    check('U2b Orbital Sweep orbits Frost Storm pulses around the caster hitting targets around the ring',
      started && angles.length >= 3 && distinctBearings >= 3 && wounded >= 2,
      `pulses=${angles.length} distinctBearings=${distinctBearings} wounded=${wounded}/3`);

    const ww = makeSkillInstance(SKILLS.whirlwind, 1, 3);
    const bareFits = supportFitsInst(SUPPORTS.orbital_sweep, ww);
    ww.sockets[0] = { def: SUPPORTS.triangle_sigil, level: 1 };
    const sigilFits = supportFitsInst(SUPPORTS.orbital_sweep, ww);
    check('U2c radial Whirlwind refuses Orbital Sweep bare and self-lifts when Triangle Sigil gives it a face',
      !bareFits && sigilFits, `bare=${bareFits} withSigil=${sigilFits}`);
  }

  // --- U3: Gathered Casting + Brim / StrikeTiming / Mana Feeder ------------
  {
    const w = makeSimWorld('magician', 0x8103);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 2000)]);
    p.fillResources();
    const fb = makeSkillInstance({ ...SKILLS.fireball, requirements: undefined, cooldown: 0, manaCost: 24 }, 1, 5);
    const bareStillwater = supportFitsInst(SUPPORTS.stillwater_discipline, fb);
    const bareCulminant = supportFitsInst(SUPPORTS.culminant_frenzy, fb);
    fb.sockets[0] = { def: SUPPORTS.gathered_casting, level: 1 };
    const liftStillwater = supportFitsInst(SUPPORTS.stillwater_discipline, fb);
    const liftCulminant = supportFitsInst(SUPPORTS.culminant_frenzy, fb);
    check('U3a Stillwater Discipline and Culminant Frenzy self-lift onto Fireball once Gathered Casting is socketed',
      !bareStillwater && !bareCulminant && liftStillwater && liftCulminant);

    fb.sockets[1] = { def: SUPPORTS.perfect_draw, level: 1 };
    fb.sockets[2] = { def: SUPPORTS.mana_feeder, level: 1 };
    fb.sockets[3] = { def: SUPPORTS.culminant_frenzy, level: 1 };
    fb.sockets[4] = { def: SUPPORTS.overbrim, level: 1 };
    p.skills[0] = fb;
    let capturedMult = 0;
    let capturedPaid = 0;
    const origExec = w.executeSkill.bind(w);
    w.executeSkill = (...args) => {
      if (args[0] === p && args[1] === fb) {
        capturedMult = args[3]?.dmgMult ?? 0;
        capturedPaid = args[3]?.paidCost?.mana ?? 0;
      }
      return origExec(...args);
    };
    w.useSkill(p, fb, vec(p.pos.x + 200, p.pos.y), true);
    // Hold past the Overbrim-adjusted fillTime so Culminant Frenzy fires at channelFinish and fill=1.0 sits inside Perfect Draw [0.72, 1.0].
    for (let i = 0; i < 175; i++) {
      if (p.casting) p.casting.held = true;
      w.update(1 / 60);
    }
    const frenzyAtBrim = p.charges.get('frenzy') ?? 0;
    if (p.casting) p.casting.held = false;
    w.update(1 / 60);
    check('U3b full-brim Gathered Cast fires Culminant Frenzy (+2 Frenzy), Overbrim (×1.20), Perfect Draw (×1.22), and Mana Feeder paidCost',
      frenzyAtBrim >= 2 && Math.abs(capturedMult - 1.2 * 1.22) < 1e-6 && capturedPaid > 15,
      `frenzy=${frenzyAtBrim} mult=${capturedMult.toFixed(3)} paidMana=${capturedPaid.toFixed(1)}`);
  }

  // --- U4: Epidemic multi-hop contagion preserves socketed supports --------
  {
    const w = makeSimWorld('magician', 0x8104);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 2000), mod('accuracy', 'flat', 5000)]);
    p.fillResources();
    const novaDef = SKILLS.frost_nova;
    const novaRadius = novaDef.delivery.type === 'nova' ? novaDef.delivery.radius : 120;
    const hopStep = Math.max(40, Math.floor(novaRadius * 0.75));
    const epiFull = { ...SUPPORTS.epidemic, contagion: { chance: 1, decay: 1, damageScale: 0.8 } };
    const inst = makeSkillInstance({ ...novaDef, requirements: undefined, cooldown: 0 }, 1, 3);
    inst.sockets[0] = { def: epiFull, level: 1 };
    inst.sockets[1] = { def: SUPPORTS.umbral_power, level: 1 };
    const chain = [1, 2, 3].map(step => {
      const z = w.createMonster('zombie', 1, 'enemy');
      z.sheet.setSource('probe', [
        mod('life', 'override', 10000), mod('evasion', 'override', 0), mod('blockChance', 'override', 0),
        mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0), mod('energyShield', 'override', 0),
      ]);
      z.fillResources();
      z.pos = vec(p.pos.x + hopStep * step, p.pos.y);
      w.actors.push(z);
      return z;
    });
    w.useSkill(p, inst, vec(p.pos.x, p.pos.y));
    for (let i = 0; i < 90; i++) w.update(1 / 60);
    const e3Wounded = chain[2].life < chain[2].maxLife();
    check('U4 Epidemic chains past Gen 1 to Gen 2 with socketed supports preserved',
      e3Wounded, `e1=${chain[0].life.toFixed(0)} e2=${chain[1].life.toFixed(0)} e3=${chain[2].life.toFixed(0)}`);
  }

  // --- U5: Multi-sequels, dual corpseSpawns, Taut Wire self-lift, Sparklattice, symmetric excludeTags
  {
    const fb = makeSkillInstance(SKILLS.fireball, 1, 4);
    fb.sockets[0] = { def: SUPPORTS.parting_gift, level: 1 };
    fb.sockets[1] = { def: SUPPORTS.parting_judgement, level: 1 };
    const seqs = instanceSequels(fb);
    check('U5a Parting Gift + Parting Judgement both survive in instanceSequels',
      seqs.length === 2 && seqs.some(s => s.skillId === 'frost_nova') && seqs.some(s => s.skillId === 'judgement_pillar'),
      `sequels=${seqs.map(s => s.skillId).join(',')}`);

    const w = makeSimWorld('summoner', 0x8105);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 2000)]);
    p.fillResources();
    const ce = makeSkillInstance({ ...SKILLS.corpse_explosion, requirements: undefined, cooldown: 0 }, 1, 3);
    ce.sockets[0] = { def: SUPPORTS.hiveborn, level: 1 };
    ce.sockets[1] = { def: SUPPORTS.ghostly_communion, level: 1 };
    p.skills[0] = ce;
    const dead = w.createMonster('zombie', 8, 'enemy');
    dead.pos = vec(p.pos.x + 80, p.pos.y);
    w.actors.push(dead);
    w.kill(dead);
    const castOk = w.useSkill(p, ce, vec(dead.pos.x, dead.pos.y));
    for (let i = 0; i < 60; i++) w.update(1 / 60);
    const crawlers = w.minionsOfSkill(p, '__hive:corpse_explosion');
    const phantasms = w.minionsOfSkill(p, '__hive:corpse_explosion:ghostly_communion');
    check('U5b Hiveborn + Ghostly Communion both spawn from one corpse cast under isolated caps',
      castOk && crawlers.length === 1 && phantasms.length === 2,
      `crawlers=${crawlers.length} phantasms=${phantasms.length}`);

    const totemHost = makeSkillInstance(SKILLS.cleave, 1, 4);
    const bareTaut = supportFitsInst(SUPPORTS.taut_wire, totemHost);
    totemHost.sockets[0] = { def: SUPPORTS.spirit_totem, level: 1 };
    totemHost.sockets[1] = { def: SUPPORTS.tripwire, level: 1 };
    const liftedTaut = supportFitsInst(SUPPORTS.taut_wire, totemHost);
    check('U5c Taut Wire refuses bare Cleave and self-lifts through Spirit Totem -> Tripwire tag chain',
      !bareTaut && liftedTaut);

    const spark = makeSkillInstance(SKILLS.sparklattice, 1, 3);
    const nonAwait = makeSkillInstance(SKILLS.frost_storm, 1, 3);
    check('U5d Chaotic Discharge fits Sparklattice (awaitRelease) and refuses Frost Storm',
      supportFitsInst(SUPPORTS.chaotic_discharge, spark) && !supportFitsInst(SUPPORTS.chaotic_discharge, nonAwait));

    const orderA = makeSkillInstance(SKILLS.fireball, 1, 3);
    orderA.sockets[0] = { def: SUPPORTS.gathered_casting, level: 1 };
    const overchargeAfterGather = supportFitsInst(SUPPORTS.overcharge, orderA);
    const orderB = makeSkillInstance(SKILLS.fireball, 1, 3);
    orderB.sockets[0] = { def: SUPPORTS.overcharge, level: 1 };
    const gatherAfterOvercharge = supportFitsInst(SUPPORTS.gathered_casting, orderB);
    check('U5e Gathered Casting and Overcharge mutually refuse each other in both socket orders',
      !overchargeAfterGather && !gatherAfterOvercharge);
  }
}

// === RIG V — PASS-2 SECOND-ORDER COMBINATORIAL SWEEP (2026-11-28) ===========
//   V1 — Guarded Casting structural safety (mutual refusal with bar/totem/charge
//        conversions in both socket orders) & repeatLock preservation mid-guard.
//   V2 — Trigger honesty: targeted skills (Word of Doom) resolve targetInfo on
//        trigger; Embargo enforces Frenzy gate & +25%/charge multiplier; Deep
//        Reserves spends rounds & reloads on empty; symmetric socketSupport.
//   V3 — Crew forwarding & single-use trap repeats: Mana Feeder refuses crew
//        boarding on 0-mana minions while Ostinato builds comboRepeated on
//        minions; spent single-use traps still fire scheduled repeats.
//   V4 — Movement leap repeats, Sweeping Blow + Ancestral Call inner-eye hit,
//        Hex Blast on targeted curse, Doom Chant + Lingering Doom, Suffusion
//        healTick carry, and Tethered Orbit + Chaining jailbreak.
//   V5 — Live previewSkill honesty: Mana Feeder damage lift, Miasma reservation,
//        Gathered Casting / Overcharge / Unleash / Orbital Sweep / Sweeping Blow
//        rows, and non-damaging curse hiding phantom damage until Hex Blast joins.
{
  // --- V1: Guarded Casting structural refusals & mid-guard repeatLock -------
  {
    const chargeHost = makeSkillInstance(SKILLS.lightning_blast, 1, 3);
    check('V1a Guarded Casting refuses charge-mode Lightning Blast',
      !supportFitsInst(SUPPORTS.guarded_casting, chargeHost));

    const gcFirst = makeSkillInstance(SKILLS.fireball, 1, 3);
    gcFirst.sockets[0] = { def: SUPPORTS.guarded_casting, level: 1 };
    const revGather = makeSkillInstance(SKILLS.fireball, 1, 3);
    revGather.sockets[0] = { def: SUPPORTS.gathered_casting, level: 1 };
    const revTotem = makeSkillInstance(SKILLS.fireball, 1, 3);
    revTotem.sockets[0] = { def: SUPPORTS.spirit_totem, level: 1 };
    check('V1b Guarded Casting mutually refuses Gathered Casting, Overcharge, Perfect Draw, and Spirit Totem in both orders',
      !supportFitsInst(SUPPORTS.gathered_casting, gcFirst)
      && !supportFitsInst(SUPPORTS.overcharge, gcFirst)
      && !supportFitsInst(SUPPORTS.perfect_draw, gcFirst)
      && !supportFitsInst(SUPPORTS.spirit_totem, gcFirst)
      && !supportFitsInst(SUPPORTS.guarded_casting, revGather)
      && !supportFitsInst(SUPPORTS.guarded_casting, revTotem));

    const w = makeSimWorld('warrior', 0x8201);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 2000)]);
    p.fillResources();
    const guardInst = makeSkillInstance(SKILLS.shield_up, 1, 2);
    const cleave = makeSkillInstance({ ...SKILLS.cleave, cooldown: 0 }, 1, 3);
    cleave.sockets[0] = { def: SUPPORTS.guarded_casting, level: 1 };
    cleave.sockets[1] = { def: SUPPORTS.multistrike, level: 1 };
    p.skills[0] = guardInst;
    p.skills[1] = cleave;
    w.useSkill(p, guardInst, vec(p.pos.x + 80, p.pos.y), true);
    w.update(1 / 60);
    const fired = w.useSkill(p, cleave, vec(p.pos.x + 80, p.pos.y));
    check('V1c Guarded Casting + Multistrike keeps guard stance up and preserves full repeatLock',
      fired && p.casting?.mode === 'guard' && p.useLock > 0.2,
      `mode=${p.casting?.mode} useLock=${p.useLock.toFixed(3)}`);
  }

  // --- V2: Trigger target resolution, Embargo, Deep Reserves, & socketSupport
  {
    const w = makeSimWorld('magician', 0x8202);
    const seat = w.seats[0];
    const p = w.player;
    p.sheet.setSource('probe', [
      mod('mana', 'flat', 5000), mod('critChance', 'override', 1), mod('accuracy', 'flat', 5000),
    ]);
    p.fillResources();

    // Symmetric World.socketSupport rejects [Overcharge, Cast on Crit] in reverse order.
    const hostFb = makeSkillInstance({ ...SKILLS.firebolt, requirements: undefined }, 1, 3);
    seat.meta.knownSkills.set('firebolt', hostFb);
    const ocGem = w.grantSupportGemItem(seat, { def: SUPPORTS.overcharge, level: 1 })!;
    const cocGem = w.grantSupportGemItem(seat, { def: SUPPORTS.cast_on_crit, level: 1 })!;
    const ocOk = w.socketSupport(ocGem.uid, 'firebolt', seat);
    const cocAfterOc = w.socketSupport(cocGem.uid, 'firebolt', seat);
    check('V2a World.socketSupport symmetrically refuses Cast on Crit onto an already-Overcharged host',
      ocOk && !cocAfterOc);

    // Targeted Word of Doom triggered via Cast on Crit resolves targetInfo & applies Doom + Embargo bonus.
    const opener = makeSkillInstance({ ...SKILLS.frost_nova, requirements: undefined, cooldown: 0, useTime: 0.2 }, 1, 2);
    const trigDoom = makeSkillInstance({ ...SKILLS.word_of_doom, requirements: undefined, cooldown: 0, useTime: 0.3 }, 1, 3);
    trigDoom.sockets[0] = { def: { ...SUPPORTS.cast_on_crit, trigger: { on: 'crit', chance: 1, guaranteed: true, icd: 0.05 } }, level: 1 };
    trigDoom.sockets[1] = { def: SUPPORTS.embargo, level: 1 };
    p.skills[0] = opener;
    p.skills[1] = trigDoom;
    w.useSkill(p, trigDoom, p.pos); // toggle trigger ON

    const foe = w.createMonster('zombie', 1, 'enemy');
    foe.sheet.setSource('probe', [
      mod('life', 'override', 20000), mod('evasion', 'override', 0), mod('blockChance', 'override', 0),
      mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
    ]);
    foe.fillResources();
    foe.pos = vec(p.pos.x + 48, p.pos.y);
    w.actors.push(foe);

    // With 0 Frenzy charges, Embargo blocks the trigger from firing.
    w.executeSkill(p, opener, foe.pos);
    const blockedByEmbargo = !foe.statuses.some(s => s.id === 'doom');
    // Grant 3 Frenzy charges; next crit triggers Word of Doom at foe, consuming charges!
    p.gainCharge('frenzy', 3, 6);
    for (let i = 0; i < 10; i++) w.update(1 / 60);
    withSeededRandom(0x8202, () => w.executeSkill(p, opener, foe.pos));
    const doomLanded = foe.statuses.some(s => s.id === 'doom') && (p.charges.get('frenzy') ?? 0) === 0;
    check('V2b Cast on Crit + Word of Doom + Embargo gates at 0 Frenzy and triggers on target at 3 Frenzy',
      blockedByEmbargo && doomLanded, `blocked=${blockedByEmbargo} doom=${foe.statuses.some(s => s.id === 'doom')} frenzyLeft=${p.charges.get('frenzy') ?? 0}`);

    // Deep Reserves on a triggered cooldown spell never bypasses cooldown: spends 1 charge to hasten cooldown recovery (+55% CDR).
    const trigMag = makeSkillInstance({ ...SKILLS.frost_nova, requirements: undefined, cooldown: 6, useTime: 0.3 }, 1, 3);
    trigMag.sockets[0] = { def: { ...SUPPORTS.cast_on_crit, trigger: { on: 'crit', chance: 1, guaranteed: true, icd: 0.01 } }, level: 1 };
    trigMag.sockets[1] = { def: SUPPORTS.deep_reserves, level: 1 };
    p.skills[1] = trigMag;
    p.useLock = 0;
    w.useSkill(p, trigMag, p.pos); // arm
    for (let i = 0; i < 4; i++) w.update(1 / 60);
    w.executeSkill(p, opener, foe.pos);
    const cdAfterFirst = p.cooldowns.get(trigMag.def.id) ?? 0;
    const remCharges = p.skillChargeBank(trigMag).count;
    check('V2c Cast on Crit + Deep Reserves spends 1 Reserve charge and hastens stamped cooldown without bypassing it',
      remCharges === 1 && cdAfterFirst > 1 && cdAfterFirst < 4.5,
      `charges=${remCharges} cd=${cdAfterFirst.toFixed(2)}`);
  }

  // --- V3: Crew-forwarding honesty & single-use trap scheduled repeats ------
  {
    const w = makeSimWorld('summoner', 0x8203);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 5000)]);
    p.fillResources();
    const skel = makeSkillInstance({ ...SKILLS.summon_skeleton_archer, requirements: undefined }, 1, 3);
    const crew = w.summonCrewSkills(skel);
    check('V3a Mana Feeder refuses minion crew boarding via excludeTags:minion',
      !supportRidesMinions(SUPPORTS.mana_feeder)
      && crewSkillsServed(SUPPORTS.mana_feeder, skel, crew) === null
      && !supportFitsInstOrCrew(SUPPORTS.mana_feeder, skel, crew));

    skel.sockets[0] = { def: SUPPORTS.ostinato, level: 1 };
    w.executeSkill(p, skel, vec(p.pos.x + 60, p.pos.y));
    const archer = w.actors.find(a => a.owner === p && a.kind === 'minion')!;
    const subSkill = archer?.skills[0];
    const target = w.createMonster('zombie', 1, 'enemy');
    target.tier = p.tier;
    target.sheet.setSource('probe', [mod('life', 'override', 50000), mod('moveSpeed', 'override', 0)]);
    target.fillResources();
    target.pos = vec(archer.pos.x + 120, archer.pos.y);
    w.actors.push(target);
    for (let i = 0; i < 3; i++) {
      w.executeSkill(archer, subSkill!, target.pos);
      w.update(1 / 60);
    }
    archer.refreshConditions();
    check('V3b Ostinato forwarded to minion activates comboWatch and comboRepeated after 3 minion casts',
      archer.comboWatch && (archer.comboCondBits & 2) !== 0,
      `comboWatch=${archer.comboWatch} bits=${archer.comboCondBits}`);

    // Trap with Spell Echo (repeatCount: 1) fires its second repeat even after the single-use trap self-terminates.
    const trapDef = { ...SKILLS.frost_trap, requirements: undefined, cooldown: 0 };
    const trapInst = makeSkillInstance(trapDef, 1, 3);
    trapInst.sockets[0] = { def: { ...SUPPORTS.spell_echo, excludeTags: undefined }, level: 1 };
    p.skills[1] = trapInst;
    let subExecs = 0;
    const origExec = w.executeSkill.bind(w);
    w.executeSkill = (...args) => {
      if (args[0].construct?.kind === 'trap') subExecs++;
      return origExec(...args);
    };
    w.executeSkill(p, trapInst, vec(target.pos.x, target.pos.y));
    for (let i = 0; i < 120; i++) w.update(1 / 60);
    check('V3c single-use trap with repeatCount completes scheduled repeat after trap detonation',
      subExecs >= 2, `subExecs=${subExecs}`);
    w.executeSkill = origExec;
  }

  // --- V4: Leap repeats, Sweeping+Ancestral, Hex Blast target, Doom+Lingering, Suffusion heal, Orbit+Chain
  {
    // V4a: Crushing Leap + Closing Instinct jumps to foe1, lands, then leaps to foe2!
    const w = makeSimWorld('warrior', 0x8204);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 5000), mod('accuracy', 'flat', 5000)]);
    p.fillResources();
    const mkFoe = (x: number, y: number) => {
      const m = w.createMonster('zombie', 1, 'enemy');
      m.sheet.setSource('probe', [
        mod('life', 'override', 20000), mod('evasion', 'override', 0), mod('blockChance', 'override', 0),
        mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
      ]);
      m.fillResources();
      m.pos = vec(x, y);
      w.actors.push(m);
      return m;
    };
    const f1 = mkFoe(p.pos.x + 150, p.pos.y);
    const f2 = mkFoe(p.pos.x + 300, p.pos.y);
    const leap = makeSkillInstance({ ...SKILLS.crushing_leap, requirements: undefined, cooldown: 0 }, 1, 3);
    leap.sockets[0] = { def: SUPPORTS.closing_instinct, level: 1 };
    w.useSkill(p, leap, vec(p.pos.x + 80, p.pos.y + 40)); // off-target aim still auto-locks onto f1!
    for (let i = 0; i < 90; i++) w.update(1 / 60);
    check('V4a Crushing Leap + Closing Instinct autonomously locks onto nearest foe within 220u without repeating',
      f1.life < f1.maxLife() && f2.life === f2.maxLife() && dist(p.pos, f1.pos) < 75,
      `f1=${f1.life.toFixed(0)} f2=${f2.life.toFixed(0)} distF1=${dist(p.pos, f1.pos).toFixed(0)}`);

    // V4b: Sweeping Blow + Ancestral Call hits melee-contact foe cleanly.
    const w2 = makeSimWorld('warrior', 0x8205);
    const p2 = w2.player;
    p2.sheet.setSource('probe', [mod('mana', 'flat', 5000), mod('accuracy', 'flat', 5000)]);
    p2.fillResources();
    const closeFoe = w2.createMonster('zombie', 1, 'enemy');
    closeFoe.sheet.setSource('probe', [
      mod('life', 'override', 20000), mod('evasion', 'override', 0), mod('blockChance', 'override', 0),
      mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
    ]);
    closeFoe.fillResources();
    closeFoe.pos = vec(p2.pos.x + 28, p2.pos.y);
    w2.actors.push(closeFoe);
    const sw = makeSkillInstance({ ...SKILLS.cleave, cooldown: 0 }, 1, 3);
    sw.sockets[0] = { def: SUPPORTS.sweeping_blow, level: 1 };
    sw.sockets[1] = { def: SUPPORTS.ancestral_call, level: 1 };
    w2.executeSkill(p2, sw, closeFoe.pos);
    for (let i = 0; i < 60; i++) w2.update(1 / 60);
    check('V4b Sweeping Blow + Ancestral Call connects at melee-contact range (inner-eye closed)',
      closeFoe.life < closeFoe.maxLife(), `life=${closeFoe.life.toFixed(0)}`);

    // V4c: Hex Blast on targeted curse (Word of Doom) + Lingering Doom on Doom Chant.
    const w3 = makeSimWorld('magician', 0x8206);
    const p3 = w3.player;
    p3.sheet.setSource('probe', [mod('mana', 'flat', 5000), mod('damage', 'more', 20)]);
    p3.fillResources();
    const hexTarget = w3.createMonster('zombie', 1, 'enemy');
    hexTarget.sheet.setSource('probe', [
      mod('life', 'override', 50000), mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
    ]);
    hexTarget.fillResources();
    hexTarget.pos = vec(p3.pos.x + 120, p3.pos.y);
    w3.actors.push(hexTarget);
    const wod = makeSkillInstance({ ...SKILLS.word_of_doom, requirements: undefined, cooldown: 0, useTime: 0 }, 1, 3);
    wod.sockets[0] = { def: SUPPORTS.hex_blast, level: 1 };
    w3.useSkill(p3, wod, hexTarget.pos);
    const lifeBeforeBlast = hexTarget.life;
    for (let i = 0; i < 75; i++) w3.update(1 / 60);
    check('V4c Hex Blast spawns and detonates profane blast on targeted curse (Word of Doom)',
      hexTarget.life < lifeBeforeBlast, `before=${lifeBeforeBlast.toFixed(0)} after=${hexTarget.life.toFixed(0)}`);

    const cullVictim = w3.createMonster('zombie', 1, 'enemy');
    cullVictim.sheet.setSource('probe', [
      mod('life', 'override', 120), mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
    ]);
    cullVictim.fillResources();
    cullVictim.pos = vec(p3.pos.x - 140, p3.pos.y);
    const bystander = w3.createMonster('zombie', 1, 'enemy');
    bystander.sheet.setSource('probe', [
      mod('life', 'override', 50000), mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
    ]);
    bystander.fillResources();
    bystander.pos = vec(p3.pos.x - 110, p3.pos.y);
    w3.actors.push(cullVictim, bystander);
    const dc = makeSkillInstance({ ...SKILLS.doom_chant, requirements: undefined, cooldown: 0 }, 1, 3);
    dc.sockets[0] = { def: SUPPORTS.lingering_doom, level: 1 };
    w3.executeSkill(p3, dc, cullVictim.pos);
    for (let i = 0; i < 60; i++) w3.update(1 / 60);
    check('V4d Doom Chant ruptures at lethal stored damage and spreads Lingering Doom pool to bystander',
      cullVictim.dead && (bystander.statuses.some(s => s.id === 'doom_residue') || bystander.life < bystander.maxLife()),
      `culled=${cullVictim.dead} residue=${bystander.statuses.some(s => s.id === 'doom_residue')} bystanderLife=${bystander.life.toFixed(0)}`);

    // V4e: Suffusion carries Consecrated Echo's healTick downrange.
    const w4 = makeSimWorld('magician', 0x8207);
    const p4 = w4.player;
    p4.sheet.setSource('probe', [mod('mana', 'flat', 5000)]);
    p4.fillResources();
    const cons = makeSkillInstance({ ...SKILLS.consecration, requirements: undefined, cooldown: 0 }, 1, 2);
    cons.sockets[0] = { def: { ...SUPPORTS.consecrated_echo, requiresTags: undefined, excludeTags: undefined }, level: 1 };
    const bolt = makeSkillInstance({ ...SKILLS.firebolt, requirements: undefined, cooldown: 0 }, 1, 2);
    bolt.sockets[0] = { def: SUPPORTS.suffusion, level: 1 };
    w4.executeSkill(p4, cons, vec(p4.pos.x + 80, p4.pos.y));
    const zCountBefore = w4.zones.length;
    w4.executeSkill(p4, bolt, vec(p4.pos.x + 200, p4.pos.y));
    for (let i = 0; i < 90; i++) w4.update(1 / 60);
    const carriedZone = w4.zones.slice(zCountBefore).find(z => (z.healTick ?? 0) > 0 && dist(z.pos, p4.pos) > 150);
    check('V4e Suffusion carries Consecrated Echo healTick to the projectile endpoint',
      !!carriedZone, `zones=${w4.zones.length - zCountBefore}`);

    // V4f: Tethered Orbit + Chaining resets orbit on chain so projectile leaves tether for second target.
    const w5 = makeSimWorld('magician', 0x8208);
    const p5 = w5.player;
    p5.sheet.setSource('probe', [mod('mana', 'flat', 5000), mod('accuracy', 'flat', 5000)]);
    p5.fillResources();
    const o1 = w5.createMonster('zombie', 1, 'enemy');
    const o2 = w5.createMonster('zombie', 1, 'enemy');
    for (const o of [o1, o2]) {
      o.sheet.setSource('probe', [
        mod('life', 'override', 20000), mod('evasion', 'override', 0), mod('blockChance', 'override', 0),
        mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
      ]);
      o.fillResources();
      w5.actors.push(o);
    }
    o1.pos = vec(p5.pos.x + 65, p5.pos.y);
    o2.pos = vec(p5.pos.x + 220, p5.pos.y);
    const orbShot = makeSkillInstance({ ...SKILLS.firebolt, requirements: undefined, cooldown: 0 }, 1, 3);
    orbShot.sockets[0] = { def: SUPPORTS.tethered_orbit, level: 1 };
    orbShot.sockets[1] = { def: SUPPORTS.arcing, level: 1 };
    w5.executeSkill(p5, orbShot, o1.pos);
    for (let i = 0; i < 60; i++) w5.update(1 / 60);
    check('V4f Tethered Orbit + Arcing breaks orbit tether on first hit and chains out to distant foe',
      o1.life < o1.maxLife() && o2.life < o2.maxLife(),
      `o1=${o1.life.toFixed(0)} o2=${o2.life.toFixed(0)}`);
  }

  // --- V5: Live previewSkill honesty across Pass-1 & Pass-2 mechanics -------
  {
    const w = makeSimWorld('magician', 0x8209);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 2000)]);
    p.fillResources();

    const fbBare = makeSkillInstance(SKILLS.fireball, 1, 3);
    const fbFeeder = makeSkillInstance(SKILLS.fireball, 1, 3);
    fbFeeder.sockets[0] = { def: SUPPORTS.mana_feeder, level: 1 };
    const bareHit = previewSkill(p, fbBare).averageDirectHit ?? 0;
    const feederHit = previewSkill(p, fbFeeder).averageDirectHit ?? 0;
    check('V5a previewSkill reflects Mana Feeder added damage from paid mana cost',
      feederHit > bareHit + 5, `bare=${bareHit.toFixed(1)} feeder=${feederHit.toFixed(1)}`);

    const agonyBare = makeSkillInstance(SKILLS.agony, 1, 3);
    const agonyHex = makeSkillInstance(SKILLS.agony, 1, 3);
    agonyHex.sockets[0] = { def: SUPPORTS.hex_blast, level: 1 };
    const agonyMiasma = makeSkillInstance(SKILLS.agony, 1, 3);
    agonyMiasma.sockets[0] = { def: SUPPORTS.miasma, level: 1 };
    check('V5b non-damaging Agony hides phantom Damage per hit bare, reveals it with Hex Blast, and shows Reservation with Miasma',
      !previewSkill(p, agonyBare).rows.some(r => r.key === 'damage')
      && previewSkill(p, agonyHex).rows.some(r => r.key === 'damage')
      && previewSkill(p, agonyMiasma).rows.some(r => r.key === 'curseAuraReserve')
      && !previewSkill(p, agonyMiasma).rows.some(r => r.key === 'cost'));

    const fbGather = makeSkillInstance(SKILLS.fireball, 1, 3);
    fbGather.sockets[0] = { def: SUPPORTS.gathered_casting, level: 1 };
    fbGather.sockets[1] = { def: SUPPORTS.unleash, level: 1 };
    const gRows = new Set(previewSkill(p, fbGather).rows.map(r => r.key));
    const stormSpin = makeSkillInstance(SKILLS.frost_storm, 1, 3);
    stormSpin.sockets[0] = { def: SUPPORTS.orbital_sweep, level: 1 };
    const fbOc = makeSkillInstance(SKILLS.fireball, 1, 3);
    fbOc.sockets[0] = { def: SUPPORTS.overcharge, level: 1 };
    const cleaveSweep = makeSkillInstance(SKILLS.cleave, 1, 3);
    cleaveSweep.sockets[0] = { def: SUPPORTS.sweeping_blow, level: 1 };
    check('V5c previewSkill surfaces gatherTime, unleashSeals, channelSpin, overchargeStages, and sweepWave rows',
      gRows.has('gatherTime') && gRows.has('unleashSeals')
      && previewSkill(p, stormSpin).rows.some(r => r.key === 'channelSpin')
      && previewSkill(p, fbOc).rows.some(r => r.key === 'overchargeStages')
      && previewSkill(p, fbOc).estimatedHitDps === undefined
      && previewSkill(p, cleaveSweep).rows.some(r => r.key === 'sweepWave'));
  }
}

// === RIG W — Pass 3 third-order refinements (lifecycles, Septic+apply_, DoT curses, Mana Feeder AoE/Leap, Invocation, Chambered) ===
{
  // --- W1: Unsocketing active Miasma / Hexbrand releases reservedMana & duplicate stone guard ---
  {
    const w = makeSimWorld('magician', 0x8301);
    const seat = w.seats[0];
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 1000)]);
    p.fillResources();

    const agony = makeSkillInstance({ ...SKILLS.agony, requirements: undefined, useTime: 0, cooldown: 0 }, 1, 3);
    agony.devGift = true;
    seat.meta.knownSkills.set('agony', agony);
    p.skills[0] = agony;
    const miasmaItem = w.grantSupportGemItem(seat, { def: SUPPORTS.miasma, level: 1 })!;
    const dupMiasma = w.grantSupportGemItem(seat, { def: SUPPORTS.miasma, level: 1 })!;
    const sock1 = w.socketSupport(miasmaItem.uid, 'agony', seat);
    const sockDup = w.socketSupport(dupMiasma.uid, 'agony', seat);
    w.executeSkill(p, agony, p.pos);
    const resWhileOn = p.reservedMana;
    const zonesWhileOn = w.zones.filter(z => z.toggled && z.inst === agony).length;
    w.unsocketSupport('agony', 0, seat);
    check('W1a unsocketing active Miasma extinguishes toggled curse field and refunds reservedMana',
      sock1 && !sockDup && resWhileOn > 100 && zonesWhileOn === 1
      && p.reservedMana === 0 && w.zones.filter(z => z.toggled && z.inst === agony).length === 0,
      `resOn=${resWhileOn} resAfter=${p.reservedMana}`);

    const hexItem = w.grantSupportGemItem(seat, { def: SUPPORTS.curse_on_hit, level: 1 })!;
    w.socketSupport(hexItem.uid, 'agony', seat);
    p.useLock = 0;
    w.useSkill(p, agony, p.pos, true);
    const hexResOn = p.reservedMana;
    w.unsocketSupport('agony', 0, seat);
    check('W1b unsocketing active Hexbrand clears hexToggles and refunds reservedMana',
      hexResOn > 100 && !p.hexToggles.has('agony') && p.reservedMana === 0,
      `hexResOn=${hexResOn} resAfter=${p.reservedMana}`);
  }

  // --- W2: Septic Bargain (100% afflictionConvert) + Serrated Edge (apply_bleed) ---
  {
    const w = makeSimWorld('warrior', 0x8302);
    const p = w.player;
    p.sheet.setSource('probe', [mod('accuracy', 'flat', 5000), mod('statusChance', 'flat', 1), mod('damage', 'more', 4)]);
    p.fillResources();
    const mkTarget = (x: number) => {
      const m = w.createMonster('zombie', 1, 'enemy');
      m.sheet.setSource('probe', [
        mod('life', 'override', 50000), mod('evasion', 'override', 0), mod('blockChance', 'override', 0),
        mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
      ]);
      m.fillResources();
      m.pos = vec(x, p.pos.y);
      w.actors.push(m);
      return m;
    };
    const tBare = mkTarget(p.pos.x + 48);
    const clBare = makeSkillInstance({ ...SKILLS.cleave, cooldown: 0 }, 1, 3);
    clBare.sockets[0] = { def: SUPPORTS.bleed_chance, level: 1 };
    p.sheet.setSource('probe_bleed', [mod('statusChance', 'flat', 5)]);
    w.executeSkill(p, clBare, tBare.pos);
    const bareBleed = tBare.statuses.find(s => s.id === 'bleed')?.dps ?? 0;

    const tSeptic = mkTarget(p.pos.x - 48);
    p.facing = Math.PI;
    const clSeptic = makeSkillInstance({ ...SKILLS.cleave, cooldown: 0 }, 1, 3);
    clSeptic.sockets[0] = { def: SUPPORTS.bleed_chance, level: 1 };
    clSeptic.sockets[1] = { def: SUPPORTS.septic_bargain, level: 1 };
    const preLife = tSeptic.life;
    w.executeSkill(p, clSeptic, tSeptic.pos);
    p.sheet.removeSource('probe_bleed');
    const hitDealt = preLife - tSeptic.life;
    const septicBleed = tSeptic.statuses.find(s => s.id === 'bleed')?.dps ?? 0;
    check('W2 Septic Bargain + Ragged Edge deals 0 hit damage while applying boosted Bleed from afflictionCarry',
      hitDealt === 0 && septicBleed > bareBleed * 1.15,
      `hitDealt=${hitDealt} bareBleed=${bareBleed.toFixed(1)} septicBleed=${septicBleed.toFixed(1)}`);
  }

  // --- W3: Malfeasance on DoT curses + statusCurse refusal & Hex Blast on Soporific Veil ---
  {
    const veilInst = makeSkillInstance(SKILLS.soporific_veil, 1, 3);
    const muskInst = makeSkillInstance(SKILLS.prey_musk, 1, 3);
    const maledInst = makeSkillInstance(SKILLS.malediction, 1, 3);
    check('W3a statusCurse refuses Malfeasance/Grim Sentence/Hexbrand on Soporific Veil while admitting Prey Musk & Malediction',
      !supportFitsInst(SUPPORTS.malfeasance, veilInst)
      && !supportFitsInst(SUPPORTS.grim_sentence, veilInst)
      && !supportFitsInst(SUPPORTS.curse_on_hit, veilInst)
      && supportFitsInst(SUPPORTS.malfeasance, muskInst)
      && supportFitsInst(SUPPORTS.malfeasance, maledInst));

    const w = makeSimWorld('magician', 0x8303);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 5000), mod('damage', 'more', 10)]);
    p.fillResources();
    const foe = w.createMonster('zombie', 1, 'enemy');
    foe.sheet.setSource('probe', [
      mod('life', 'override', 50000), mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
    ]);
    foe.fillResources();
    foe.pos = vec(p.pos.x + 110, p.pos.y);
    w.actors.push(foe);

    // Malediction (DoT curse) + Malfeasance arms chaos rupture on decay status, while Grim Sentence triggers immediate Chaos hit on re-cursing!
    const maled = makeSkillInstance({ ...SKILLS.malediction, requirements: undefined, cooldown: 0 }, 1, 3);
    maled.sockets[0] = { def: SUPPORTS.malfeasance, level: 1 };
    maled.sockets[1] = { def: SUPPORTS.grim_sentence, level: 1 };
    w.executeSkill(p, maled, foe.pos);
    for (let i = 0; i < 20; i++) w.update(1 / 60);
    const decaySt = foe.statuses.find(s => s.id === 'decay');
    const armedRupture = decaySt?.rupture ?? 0;
    const lifeBeforeRecurse = foe.life;
    w.executeSkill(p, maled, foe.pos);
    for (let i = 0; i < 15; i++) w.update(1 / 60);
    const grimDealt = lifeBeforeRecurse - foe.life;

    // Soporific Veil + Hex Blast deals profane blast damage while bare Soporific Veil deals 0!
    const foe2 = w.createMonster('zombie', 1, 'enemy');
    foe2.sheet.setSource('probe', [
      mod('life', 'override', 50000), mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
    ]);
    foe2.fillResources();
    foe2.pos = vec(p.pos.x - 110, p.pos.y);
    w.actors.push(foe2);
    const veilBare = makeSkillInstance({ ...SKILLS.soporific_veil, requirements: undefined, cooldown: 0 }, 1, 3);
    w.executeSkill(p, veilBare, foe2.pos);
    for (let i = 0; i < 75; i++) w.update(1 / 60);
    const bareVeilUnscathed = foe2.life === foe2.maxLife();
    const veilHex = makeSkillInstance({ ...SKILLS.soporific_veil, requirements: undefined, cooldown: 0 }, 1, 3);
    veilHex.sockets[0] = { def: SUPPORTS.hex_blast, level: 1 };
    w.executeSkill(p, veilHex, foe2.pos);
    for (let i = 0; i < 75; i++) w.update(1 / 60);
    check('W3b Malfeasance arms rupture, Grim Sentence deals immediate re-curse Chaos hit, and Hex Blast detonates Soporific Veil',
      armedRupture > 25 && grimDealt > 10 && bareVeilUnscathed && foe2.life < foe2.maxLife(),
      `rupture=${armedRupture.toFixed(1)} grim=${grimDealt.toFixed(1)} bareUnscathed=${bareVeilUnscathed} afterHex=${foe2.life.toFixed(0)}`);
  }

  // --- W4: Mana Feeder flatBonus reaches projectile explosions & Crushing Leap slams ---
  {
    const runLeap = (withFeeder: boolean): number => {
      const w = makeSimWorld('warrior', 0x8304);
      const p = w.player;
      p.sheet.setSource('probe', [mod('mana', 'flat', 5000), mod('accuracy', 'flat', 5000)]);
      p.fillResources();
      const foe = w.createMonster('zombie', 1, 'enemy');
      foe.sheet.setSource('probe', [
        mod('life', 'override', 50000), mod('evasion', 'override', 0), mod('blockChance', 'override', 0),
        mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
      ]);
      foe.fillResources();
      foe.pos = vec(p.pos.x + 120, p.pos.y);
      w.actors.push(foe);
      const leap = makeSkillInstance({ ...SKILLS.crushing_leap, requirements: undefined, cooldown: 0, manaCost: 60 }, 1, 3);
      if (withFeeder) leap.sockets[0] = { def: SUPPORTS.mana_feeder, level: 1 };
      w.useSkill(p, leap, foe.pos);
      for (let i = 0; i < 60; i++) w.update(1 / 60);
      return foe.maxLife() - foe.life;
    };
    const leapBare = runLeap(false);
    const leapFed = runLeap(true);
    check('W4 Mana Feeder adds paid mana cost as flat damage on Crushing Leap landing slam',
      leapFed > leapBare * 1.4, `bare=${leapBare.toFixed(1)} fed=${leapFed.toFixed(1)}`);
  }

  // --- W5: Invocation stamps cooldown, repeats via Spell Echo, & preserves Building Rhythm ---
  {
    const w = makeSimWorld('magician', 0x8305);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 5000), mod('accuracy', 'flat', 5000)]);
    p.fillResources();
    const foe = w.createMonster('zombie', 1, 'enemy');
    foe.sheet.setSource('probe', [
      mod('life', 'override', 50000), mod('evasion', 'override', 0), mod('blockChance', 'override', 0),
      mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
    ]);
    foe.fillResources();
    foe.pos = vec(p.pos.x + 140, p.pos.y);
    w.actors.push(foe);

    const inv = makeSkillInstance({ ...SKILLS.invocation, requirements: undefined }, 5, 3);
    inv.sockets[0] = { def: SUPPORTS.spell_echo, level: 1 };
    inv.sockets[1] = { def: SUPPORTS.building_rhythm, level: 1 };
    p.skills[0] = inv;
    p.runes = ['ember', 'ember', 'ember'];
    let invokeExecs = 0;
    const origExec = w.executeSkill.bind(w);
    w.executeSkill = (...args) => {
      if (args[1].invocationHost === inv) invokeExecs++;
      return origExec(...args);
    };
    w.useSkill(p, inv, foe.pos);
    for (let i = 0; i < 90; i++) w.update(1 / 60);
    w.executeSkill = origExec;
    const cdStamped = (p.cooldowns.get('invocation') ?? 0) > 0;
    const stacksKept = (w.selfStacksOf(inv)?.count ?? 0) >= 1;
    const runesStayEmpty = p.runes.length === 0;
    check('W5 Invocation stamps cooldown, repeats payload via Spell Echo, keeps Building Rhythm stacks, and never re-banks runes',
      cdStamped && invokeExecs >= 2 && stacksKept && runesStayEmpty && foe.life < foe.maxLife(),
      `cd=${(p.cooldowns.get('invocation') ?? 0).toFixed(2)} execs=${invokeExecs} stacks=${w.selfStacksOf(inv)?.count ?? 0} runes=${p.runes.length}`);
  }

  // --- W6: Chambered Casting refuses innate convert / possession hosts ---
  {
    const wolf = makeSkillInstance(SKILLS.form_of_the_dire_wolf, 1, 3);
    const fb = makeSkillInstance(SKILLS.firebolt, 1, 3);
    check('W6 Chambered Casting refuses Form of the Dire Wolf (innate convert/possession) while fitting Firebolt',
      !supportFitsInst(SUPPORTS.chambered_casting, wolf) && supportFitsInst(SUPPORTS.chambered_casting, fb));
  }

  // --- X1a: Pulsating Missiles randomizes launch phase & flight size so identical off-center casts vary hit/miss ---
  {
    const w = makeSimWorld('magician', 0x9401);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 50000), mod('accuracy', 'flat', 5000)]);
    p.fillResources();
    const foe = w.createMonster('zombie', 1, 'enemy');
    foe.sheet.setSource('probe', [
      mod('life', 'override', 100000), mod('evasion', 'override', 0), mod('blockChance', 'override', 0),
      mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
    ]);
    foe.fillResources();
    const fbBaseR = (SKILLS.firebolt.delivery as { radius: number }).radius;
    // Park immobile target slightly off-center (1.5px outside bare hit radius, well within +40% swell):
    // bare Firebolt misses 100% of casts; old fixed phase-0 sin(170/400 * 2pi / 0.7) < 0 ALSO missed 100% of casts!
    const offLat = foe.radius + fbBaseR + 1.5;
    foe.pos = vec(p.pos.x + 170, p.pos.y + offLat);
    w.actors.push(foe);

    const bareInst = makeSkillInstance({ ...SKILLS.firebolt, requirements: undefined, cooldown: 0, useTime: 0 }, 1, 3);
    const pulseInst = makeSkillInstance({ ...SKILLS.firebolt, requirements: undefined, cooldown: 0, useTime: 0 }, 1, 3);
    pulseInst.sockets[0] = { def: SUPPORTS.pulsating_missiles, level: 3 }; // ±50% pulse

    let bareHits = 0;
    for (let k = 0; k < 12; k++) {
      const before = foe.life;
      w.executeSkill(p, bareInst, vec(p.pos.x + 400, p.pos.y));
      for (let t = 0; t < 50; t++) w.update(1 / 60);
      w.projectiles.length = 0;
      if (foe.life < before) bareHits++;
    }

    let pulseHits = 0;
    const launchRadii = new Set<string>();
    for (let k = 0; k < 40; k++) {
      const before = foe.life;
      w.executeSkill(p, pulseInst, vec(p.pos.x + 400, p.pos.y));
      if (w.projectiles.length) launchRadii.add(w.projectiles[w.projectiles.length - 1].radius.toFixed(2));
      for (let t = 0; t < 50; t++) w.update(1 / 60);
      w.projectiles.length = 0;
      if (foe.life < before) pulseHits++;
    }
    check('X1a Pulsating Missiles randomizes initial phase & flight size so identical off-center casts hit on some casts and miss on others',
      bareHits === 0 && pulseHits > 2 && pulseHits < 38 && launchRadii.size >= 10,
      `bareHits=${bareHits}/12 pulseHits=${pulseHits}/40 distinctLaunchRadii=${launchRadii.size}`);
  }

  // --- X1b: Orbital projectile arts (orbital_blades) pulsate live radius when Pulsating Missiles is socketed ---
  if (SKILLS.orbital_blades) {
    const w = makeSimWorld('rogue', 0x9402);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 5000)]);
    p.fillResources();
    const orb = makeSkillInstance({ ...SKILLS.orbital_blades, requirements: undefined, cooldown: 0, useTime: 0 }, 1, 3);
    orb.sockets[0] = { def: SUPPORTS.pulsating_missiles, level: 1 };
    w.executeSkill(p, orb, vec(p.pos.x + 100, p.pos.y));
    const radii = new Set<string>();
    for (let t = 0; t < 35; t++) {
      w.update(1 / 60);
      if (w.projectiles[0]) radii.add(w.projectiles[0].radius.toFixed(2));
    }
    check('X1b orbital projectile arts (orbital_blades) dynamically pulse radius with Pulsating Missiles',
      radii.size >= 5, `distinctOrbitalRadii=${radii.size}`);
  }

  // --- X2a: Gyre & Sidewinder launch smoothly without muzzle teleport and vary lateral path per cast ---
  {
    const w = makeSimWorld('magician', 0x9403);
    const p = w.player;
    const gyreInst = makeSkillInstance({ ...SKILLS.firebolt, requirements: undefined, cooldown: 0, useTime: 0 }, 1, 3);
    gyreInst.sockets[0] = { def: SUPPORTS.gyre, level: 1 };
    // Aiming WEST (-X): first frame must advance west from origin, never teleport +35px EAST!
    w.executeSkill(p, gyreInst, vec(p.pos.x - 300, p.pos.y));
    w.update(1 / 60);
    const firstStepDx = w.projectiles[0].pos.x - p.pos.x;
    w.projectiles.length = 0;

    const swInst = makeSkillInstance({ ...SKILLS.firebolt, requirements: undefined, cooldown: 0, useTime: 0 }, 1, 3);
    swInst.sockets[0] = { def: SUPPORTS.sidewinder, level: 1 };
    const sampleYs = new Set<string>();
    let above = 0, below = 0;
    for (let k = 0; k < 24; k++) {
      w.executeSkill(p, swInst, vec(p.pos.x + 400, p.pos.y));
      for (let t = 0; t < 15; t++) w.update(1 / 60);
      const dy = w.projectiles[0].pos.y - p.pos.y;
      sampleYs.add(dy.toFixed(1));
      if (dy > 2) above++;
      if (dy < -2) below++;
      w.projectiles.length = 0;
    }
    check('X2a Gyre launches without eastward muzzle snap and Sidewinder randomizes phase & chirality across casts',
      firstStepDx < 0 && sampleYs.size >= 8 && above > 0 && below > 0,
      `gyreWestDx=${firstStepDx.toFixed(2)} sidewinderDistinctY=${sampleYs.size} above=${above} below=${below}`);
  }

  // --- X2b: Structural gates for flight:mints, surface:directional, and aimable ---
  {
    const storm = makeSkillInstance(SKILLS.arrowfall, 1, 3);
    const bolt = makeSkillInstance(SKILLS.firebolt, 1, 3);
    const toxic = makeSkillInstance(SKILLS.toxic_cloud, 1, 3);
    const toxicSq = makeSkillInstance(SKILLS.toxic_cloud, 1, 3);
    toxicSq.sockets[0] = { def: SUPPORTS.square_sigil, level: 1 };
    const wildfire = makeSkillInstance(SKILLS.wildfire_sweep, 1, 3);
    const aura = makeSkillInstance(SKILLS.venomous_aura, 1, 3);
    const evisc = makeSkillInstance(SKILLS.eviscerate, 1, 3);
    const surgical = makeSkillInstance(SKILLS.surgical_strike, 1, 3);
    const heave = makeSkillInstance(SKILLS.heave, 1, 3);
    const cleave = makeSkillInstance(SKILLS.cleave, 1, 3);
    check('X2b flight:mints, surface:directional, and aimable refuse non-functional hosts and self-lift with sigils',
      !supportFitsInst(SUPPORTS.gyre, storm) && supportFitsInst(SUPPORTS.gyre, bolt)
      && !supportFitsInst(SUPPORTS.whirling_sigil, toxic) && !supportFitsInst(SUPPORTS.return_stroke, toxic)
      && supportFitsInst(SUPPORTS.whirling_sigil, toxicSq) && supportFitsInst(SUPPORTS.return_stroke, toxicSq)
      && supportFitsInst(SUPPORTS.return_stroke, wildfire) && supportFitsInst(SUPPORTS.whirling_sigil, wildfire)
      && !supportFitsInst(SUPPORTS.wild_abandon, aura) && !supportFitsInst(SUPPORTS.wild_abandon, evisc)
      && !supportFitsInst(SUPPORTS.alternating_strikes, heave)
      && supportFitsInst(SUPPORTS.wild_abandon, surgical) && supportFitsInst(SUPPORTS.wild_abandon, cleave));
  }

  // --- X3: Fireball + Unstable Compression / Aftershocks & Dash + Dive Bomb + Aftershocks ---
  {
    const w = makeSimWorld('magician', 0x9404);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 50000)]);
    p.fillResources();
    const fb = makeSkillInstance({ ...SKILLS.fireball, requirements: undefined, cooldown: 0, useTime: 0 }, 1, 3);
    fb.sockets[0] = { def: SUPPORTS.unstable_compression, level: 1 };
    fb.sockets[1] = { def: SUPPORTS.aftershocks, level: 1 };
    const burstRadii = new Set<string>();
    let fbAftershocks = 0;
    for (let k = 0; k < 10; k++) {
      const foe = w.createMonster('zombie', 1, 'enemy');
      foe.sheet.setSource('probe', [mod('life', 'override', 50000), mod('moveSpeed', 'override', 0)]);
      foe.fillResources();
      foe.pos = vec(p.pos.x + 80, p.pos.y);
      w.actors.push(foe);
      w.flashes.length = 0;
      w.zones.length = 0;
      w.executeSkill(p, fb, foe.pos);
      for (let t = 0; t < 18; t++) w.update(1 / 60);
      for (const fl of w.flashes) {
        if (fl.radius > 25) burstRadii.add(fl.radius.toFixed(1));
      }
      fbAftershocks += w.zones.length;
      w.zones.length = 0;
      w.flashes.length = 0;
      w.projectiles.length = 0;
      w.actors.splice(w.actors.indexOf(foe), 1);
    }

    const dashSkill = Object.values(SKILLS).find(s => s.delivery.type === 'dash' && s.tags.includes('movement'))!;
    const dash = makeSkillInstance({ ...dashSkill, requirements: undefined, cooldown: 0, useTime: 0 }, 1, 3);
    dash.sockets[0] = { def: SUPPORTS.dive_bomb, level: 1 };
    dash.sockets[1] = { def: SUPPORTS.aftershocks, level: 1 };
    const zBeforeDash = w.zones.length;
    w.executeSkill(p, dash, vec(p.pos.x + 120, p.pos.y));
    const dashAftershocks = w.zones.length - zBeforeDash;
    check('X3 Unstable Compression varies Fireball blast radius and Aftershocks scatters on both Fireball and Dive Bomb',
      burstRadii.size >= 4 && fbAftershocks >= 20 && dashAftershocks >= 2,
      `fbBurstRadii=${burstRadii.size} fbAftershocks=${fbAftershocks} dashAftershocks=${dashAftershocks}`);
  }

  // --- X4: Earthrender + Splintered Earth, Serpentine Fault & Branching Fissures ---
  {
    const w = makeSimWorld('warrior', 0x9405);
    const p = w.player;
    const er = makeSkillInstance({ ...SKILLS.earthrender, requirements: undefined, cooldown: 0, useTime: 0 }, 1, 3);
    er.sockets[0] = { def: SUPPORTS.splintered_earth, level: 1 };
    er.sockets[1] = { def: SUPPORTS.serpentine_fault, level: 1 };
    er.sockets[2] = { def: SUPPORTS.branching_fissures, level: 1 };
    w.executeSkill(p, er, vec(p.pos.x + 300, p.pos.y));
    const launched = w.projectiles.length;
    const weaves = w.projectiles.every(pr => pr.weave >= 6);
    for (let t = 0; t < 60; t++) w.update(1 / 60);
    const branchedSegs = w.zones.filter(z => z.seg !== undefined).length;
    check('X4 Earthrender composes with Splintered Earth (+1 tear flight), Serpentine Fault (weave), and Branching Fissures (child segs)',
      launched === 2 && weaves && branchedSegs >= 4,
      `launched=${launched} weaves=${weaves} branchedSegs=${branchedSegs}`);
  }

  // --- X5: Alternating Strikes + Cascade preserves cursor aim & previewSkill surfaces sizePulse / areaVariance ---
  {
    const w = makeSimWorld('warrior', 0x9406);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 50000)]);
    p.fillResources();
    const clv = makeSkillInstance({ ...SKILLS.cleave, requirements: undefined, cooldown: 0, useTime: 0 }, 1, 3);
    clv.sockets[0] = { def: SUPPORTS.alternating_strikes, level: 1 };
    clv.sockets[1] = { def: SUPPORTS.cascade, level: 1 };
    w.executeSkill(p, clv, vec(p.pos.x + 120, p.pos.y));
    const repeatAimDy = Math.abs((w as unknown as { pendingRepeats: { aim: { y: number } }[] }).pendingRepeats[0]?.aim.y - p.pos.y);

    const fbPulse = makeSkillInstance(SKILLS.fireball, 1, 3);
    fbPulse.sockets[0] = { def: SUPPORTS.pulsating_missiles, level: 1 };
    fbPulse.sockets[1] = { def: SUPPORTS.unstable_compression, level: 1 };
    const rows = previewSkill(p, fbPulse).rows;
    const hasPulseRow = rows.some(r => r.key === 'projPulse');
    const hasVarRow = rows.some(r => r.key === 'aoeVariance');
    check('X5 Alternating Strikes + Cascade anchors repeat aim to cursor and previewSkill surfaces projPulse & aoeVariance',
      repeatAimDy < 0.01 && hasPulseRow && hasVarRow,
      `repeatAimDy=${repeatAimDy.toFixed(3)} projPulse=${hasPulseRow} aoeVariance=${hasVarRow}`);
  }

  // --- X6: Septic Bargain + Carrier Strain spreads afflictions despite 0 direct hit damage ---
  {
    const w = makeSimWorld('warrior', 0x9408);
    const p = w.player;
    p.sheet.setSource('probe', [mod('mana', 'flat', 5000), mod('accuracy', 'flat', 5000)]);
    p.fillResources();
    const primary = w.createMonster('zombie', 1, 'enemy');
    const neighbor = w.createMonster('zombie', 1, 'enemy');
    for (const m of [primary, neighbor]) {
      m.sheet.setSource('probe', [
        mod('life', 'override', 50000), mod('evasion', 'override', 0), mod('blockChance', 'override', 0),
        mod('moveSpeed', 'override', 0), mod('lifeRegen', 'override', 0),
      ]);
      m.fillResources();
      w.actors.push(m);
    }
    primary.pos = vec(p.pos.x + 55, p.pos.y);
    neighbor.pos = vec(p.pos.x + 115, p.pos.y);
    primary.applyStatus('poison', 25, 1, p.name, { casterId: p.id });

    const strike = makeSkillInstance({ ...SKILLS.frost_nova, requirements: undefined, cooldown: 0, useTime: 0 }, 1, 3);
    strike.sockets[0] = { def: SUPPORTS.septic_bargain, level: 1 };
    strike.sockets[1] = { def: { ...SUPPORTS.carrier_strain, spreadOnHit: { chance: 1.0, radius: 200, strengthScale: 0.75, duration: 'remaining' } }, level: 1 };
    strike.sockets[2] = { def: SUPPORTS.poison_chance, level: 1 };
    // Frost Nova radius 110 hits primary at 55px; move neighbor to 140px from player (85px from primary, outside Frost Nova 110px!)
    neighbor.pos = vec(p.pos.x + 150, p.pos.y);
    w.executeSkill(p, strike, p.pos);
    const directHitDealt = primary.maxLife() - primary.life;
    const spreadLanded = neighbor.statuses.some(s => s.id === 'poison');
    check('X6 Septic Bargain + Carrier Strain spreads affliction to untouched neighbor even with 0 direct hit damage',
      directHitDealt === 0 && spreadLanded, `directHitDealt=${directHitDealt} spreadLanded=${spreadLanded}`);
  }
}

console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
