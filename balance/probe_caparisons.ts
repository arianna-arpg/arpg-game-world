// ---------------------------------------------------------------------------
// probe_caparisons.ts
// Comprehensive end-to-end QA & cross-game integration probe for Track A
// Pillar #5 (Reins of the Caparison — Player Cavalry & Howdah-Golem Mastery):
//   - Eight Arts, including the save-compatible Cantle Hook (peytral_cleave).
//   - 6 Inscriptions: scale_peytral, spurred_cantle, gilded_stirrups,
//                     ironshod_trample, outrider_reins, howdah_pulpit
//   - Eight 15-node specialization trees and 64 leaf routes.
//   - Sovereign Saddle Seating, 'mounted' condition, & WASD Reins Steering
//   - Horseback Cast Mobility (saddleCastMobility), Barding Interception (bardingIntercept),
//     and Stirrup Poise Unhorsed Mitigation + Bail-Out Ward (stirrupPoise)
//   - Passive Gallop Trample, Forehoof Shockwaves, Slag-Furnace Novas, & vs:trampled
//   - Twin-Seat Howdah Clockwork Outrider Crew + Lifeline Cleanup + Outrider Pair-Hitch
//   - Mounted lance windup, rearward Salvo, hook and throw, spur banking, cursor strokes and vaulting.
//   - Outrider's Bridle Cross-Pillar Horseback Casting (Telluric & Optic from Saddle)
//   - Global caparisonGain Exact 1.500x Non-Double-Dip Law across all 6 Arts
//   - Co-op Snapshot Mount Parity (ActorW.mt), Census Hygiene, & 6/6 'effective' probePair
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { CAPARISON_TREES } from '../src/data/caparisonTrees';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { ITEM_AFFIXES } from '../src/data/itemaffixes';
import { COMBO_RULES } from '../src/data/combos';
import { UNIQUES } from '../src/data/uniques';
import { DEBUFF_LOOKS } from '../src/data/debuffLooks';
import { statBlurbOf } from '../src/data/sheet';
import { validateContent } from '../src/data/validate';
import { mechanicTopic } from '../src/meta/mechanics';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { updateAI } from '../src/engine/ai';
import { compatCensus } from '../src/sim/compat';
import {
  instanceCaparison, instanceEffects, makeSkillInstance, supportFitsInst,
} from '../src/engine/skills';
import { previewSkill } from '../src/engine/skillPreview';
import { compileItemMods, forgeItem } from '../src/engine/itemgen';
import { mod, STAT_DEFS } from '../src/engine/stats';
import { STATUS_DEFS } from '../src/engine/status';
import { landLifeDamage } from '../src/engine/damage';
import { vec } from '../src/core/math';
import { rebuildSkill, serializeCharacter } from '../src/meta/character';
import { applySeatMeta, applySnapshot, serializeSeatMeta, serializeSnapshot } from '../src/net/snapshot';
import { PASSIVE_STAT_SYMBOLS, PASSIVE_TAG_SYMBOLS } from '../src/data/passiveNodeSymbols';
import { ESSENCES } from '../src/data/essences';
import { SHOWCASE_SETUPS } from '../src/data/skillShowcase';
import { greenProbes } from './proberoster';

const CAPARISON_ARTS = [
  'bridled_destrier', 'brass_howdah', 'couched_lancetilt',
  'parthian_salvo', 'peytral_cleave', 'cantle_vault', 'spur_turn', 'trailing_sabre',
] as const;

const CAPARISON_SUPPORTS = [
  'scale_peytral', 'spurred_cantle', 'gilded_stirrups',
  'ironshod_trample', 'outrider_reins', 'howdah_pulpit',
] as const;

const CAPARISON_STATS = [
  'caparisonGain', 'bardingIntercept', 'trampleForce',
  'saddleStride', 'stirrupPoise', 'saddleCastMobility',
] as const;

let passed = 0;
function check(label: string, cond: unknown, detail = '') {
  assert.ok(cond, `${label}${detail ? ` — ${detail}` : ''}`);
  passed++;
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

const canonical = (x: unknown): string =>
  JSON.stringify(x, (_k, v) => Array.isArray(v) ? [...v].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) : v);

function makeArena(seed = 20261201) {
  seedGlobalRandom(seed);
  const w = makeSimWorld('warrior', seed);
  w.devIgnoreSkillAttributes = true;
  w.walk = null;
  w.doodads = [];
  w.markDoodadsChanged();
  w.player.sheet.setSource('qa_boost', [
    mod('mana', 'flat', 2000),
    mod('manaRegen', 'flat', 300),
    mod('life', 'flat', 2000),
    mod('accuracy', 'flat', 50000),
    mod('critChance', 'override', 0),
  ]);
  w.player.mana = w.player.maxMana();
  w.player.life = w.player.maxLife();
  return w;
}

function step(w: ReturnType<typeof makeSimWorld>, seconds: number, dt = 0.05, ai = false) {
  const ticks = Math.ceil(seconds / dt);
  for (let i = 0; i < ticks; i++) {
    if (ai) for (const a of w.actors) if (a !== w.player) updateAI(a, w, dt);
    w.update(dt);
  }
}

function awaitRide(w: ReturnType<typeof makeArena>) {
  for (let i = 0; i < 140 && !w.steeredCaparisonSteed(w.player); i++) w.update(0.05);
  assert.ok(w.steeredCaparisonSteed(w.player), 'called mount reaches its rider');
}

function spawnDummy(w: ReturnType<typeof makeSimWorld>, x: number, y: number, hp = 50000) {
  const d = w.createMonster('zombie', 10, 'enemy');
  d.pos = vec(x, y);
  d.brain = undefined;
  d.skills = [];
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
// 1. BOOT VALIDATION & CATALOG REGISTRATION
// ===========================================================================
{
  const warnings: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')); };
  try { validateContent(); } finally { console.warn = origWarn; }
  const capWarnings = warnings.filter(msg =>
    CAPARISON_ARTS.some(id => msg.includes(id))
    || CAPARISON_SUPPORTS.some(id => msg.includes(id))
    || CAPARISON_STATS.some(id => msg.includes(id))
    || msg.includes('hoof_trampled') || msg.includes('caparison'));
  check('Boot validateContent() reports zero Caparison warnings', capWarnings.length === 0, capWarnings.join('; '));

  for (const id of CAPARISON_ARTS) {
    const def = SKILLS[id];
    check(`Art '${id}' registered with 'caparison' tag & 15-node tree`,
      Boolean(def && def.tags.includes('caparison') && CAPARISON_TREES[id]?.nodes?.length === 15));
  }
  for (const id of CAPARISON_SUPPORTS) {
    check(`Inscription '${id}' registered`, Boolean(SUPPORTS[id]));
  }
  for (const st of CAPARISON_STATS) {
    check(`Stat '${st}' registered with Sheet blurb & Passive symbol`, Boolean(statBlurbOf(st) && STAT_DEFS[st]?.desc && PASSIVE_STAT_SYMBOLS[st]));
  }
  check(`Status 'hoof_trampled' & ironHorseshoe debuff look registered`,
    Boolean(STATUS_DEFS.hoof_trampled && DEBUFF_LOOKS.hoof_trampled));
  check(`Passive tag symbols registered for caparison & vs:trampled`,
    Boolean(PASSIVE_TAG_SYMBOLS.caparison && PASSIVE_TAG_SYMBOLS['vs:trampled']));
  check(`Codex rule 'rule/caparisonMounts' resolves`, Boolean(mechanicTopic('rule/caparisonMounts')?.description));
  check(`Combo 'thundering_cavalcade' registered`, Boolean(COMBO_RULES.thundering_cavalcade));

  const u1 = forgeItem({ uniqueId: 'peytral_of_the_gilded_chamfron', ilvl: 20 });
  const u2 = forgeItem({ uniqueId: 'spurs_of_the_iron_cataphract', ilvl: 20 });
  check(`Uniques 'peytral_of_the_gilded_chamfron' & 'spurs_of_the_iron_cataphract' forge cleanly`,
    Boolean(UNIQUES.peytral_of_the_gilded_chamfron && UNIQUES.spurs_of_the_iron_cataphract
      && u1 && compileItemMods(u1).length >= 5
      && u2 && compileItemMods(u2).length >= 5));
  check(`Gear & Reliquary affixes registered`,
    Boolean(ITEM_AFFIXES.dmg_caparison && ITEM_AFFIXES.relic_dmg_caparison
      && ITEM_AFFIXES.vs_trampled && ITEM_AFFIXES.caparison_barding && ITEM_AFFIXES.caparison_spurs));
  check(`Memory Banner 'reins_of_the_caparison' registered`,
    MEMORY_BANNERS.some(b => b.id === 'reins_of_the_caparison'));
}

// ===========================================================================
// 2. 90 SPECIALIZATION TREE NODES (6 x 15), 48 LEAF ROUTES & SAVE/WIRE PARITY
// ===========================================================================
{
  let totalNodes = 0;
  let leafRoutes = 0;
  for (const id of CAPARISON_ARTS) {
    const def = SKILLS[id];
    const nodes = def.tree!.nodes!;
    totalNodes += nodes.length;
    const roots = nodes.filter(n => !n.links?.length && nodes.some(c => c.links?.includes(n.id)));
    for (const root of roots) {
      const mids = nodes.filter(n => n.links?.includes(root.id));
      for (const mid of mids) {
        const leaves = nodes.filter(n => n.links?.includes(mid.id));
        for (const leaf of leaves) {
          leafRoutes++;
          const w = makeArena(9100 + leafRoutes);
          const inst = makeSkillInstance(def, 20, 2);
          w.meta.knownSkills.set(id, inst);
          w.player.skills[0] = inst;
          for (const nid of [root.id, mid.id, leaf.id]) {
            w.pickTreeNode(id, nid);
            assert.ok(inst.treeNodes?.includes(nid), `pick ${id}:${nid}`);
          }
          const saved = rebuildSkill(serializeCharacter(w).knownSkills.find(k => k.skillId === id)!)!;
          assert.equal(canonical(instanceCaparison(saved)), canonical(instanceCaparison(inst)));
          assert.equal(canonical(instanceEffects(saved)), canonical(instanceEffects(inst)));
          const other = makeArena(9200 + leafRoutes);
          applySeatMeta(other, other.localSeat, serializeSeatMeta(w.localSeat));
          const wired = other.meta.knownSkills.get(id)!;
          assert.equal(canonical(instanceCaparison(wired)), canonical(instanceCaparison(inst)));
          assert.equal(canonical(instanceEffects(wired)), canonical(instanceEffects(inst)));
        }
      }
    }
  }
  check(`All ${totalNodes} Caparison tree nodes & ${leafRoutes} leaf routes survive w.pickTreeNode, save & co-op wire roundtrips`,
    totalNodes === 120 && leafRoutes === 64);
}

// ===========================================================================
// 3. SKILL PREVIEWS ACROSS ALL 6 CAPARISON ARTS
// ===========================================================================
{
  const w = makeArena(9105);
  for (const id of CAPARISON_ARTS) {
    const inst = makeSkillInstance(SKILLS[id], 15, 2);
    if (id === 'bridled_destrier') inst.sockets[0] = { def: SUPPORTS.howdah_pulpit, level: 3 };
    const prev = previewSkill(w.player, inst);
    check(`SkillPreview resolves live Caparison rows for '${id}'`,
      prev.rows.some(r => r.key.startsWith('caparison')),
      prev.rows.filter(r => r.key.startsWith('caparison')).map(r => `${r.label}=${r.value}`).join(', '));
  }
}

// ===========================================================================
// 4. SADDLE SEATING, 'mounted' CONDITION, WASD REINS STEERING & MOUNT SWAP
// ===========================================================================
{
  const w = makeArena(9201);
  w.player.pos = vec(0, 0);
  const courserInst = makeSkillInstance(SKILLS.bridled_destrier, 12, 2);
  w.player.skills[0] = courserInst;
  w.player.refreshConditions();
  assert.equal(w.player.sheet.hasCondition('mounted'), false);

  w.useSkill(w.player, courserInst, vec(100, 0));
  step(w, 0.6);

  const courser = w.actors.find(a => !a.dead && a.caparisonSteed && a.owner === w.player)!;
  check('Courser runs in while the player can move', courser?.caparisonSteed?.phase === 'approaching' && w.player.mountId === undefined);
  w.moveActor(w.player, 1, 0, 0.1);
  awaitRide(w);
  check('Courser reaches the player and seats them',
    Boolean(courser && w.player.mountId === courser.id && w.player.sheet.hasCondition('mounted')));

  w.player.sheet.setSource('stride_test', [mod('strideReach', 'flat', 400), mod('saddleStride', 'increased', 0.25)]);
  const startX = courser.pos.x;
  for (let i = 0; i < 16; i++) {
    w.moveActor(w.player, 1, 0, 0.05);
    w.update(0.05);
  }
  check('WASD moveActor steers Caparison steed without unseating rider & accrues stride odometer',
    w.player.mountId === courser.id && courser.pos.x - startX > 85 && w.player.strideDist > 85,
    `dx=${(courser.pos.x - startX).toFixed(1)}, strideDist=${w.player.strideDist.toFixed(1)}`);

  const gallop = courser.caparisonSteed!.speed;
  const heading = courser.caparisonSteed!.heading;
  w.moveActor(w.player, -1, 0, 0.05);
  w.update(0.05);
  check('Reversing starts with a turn while momentum carries the horse forward',
    Math.abs(courser.caparisonSteed!.heading - heading) < 0.3 && courser.vel.x > 0);
  w.update(0.05);
  check('Releasing the reins brakes over distance', courser.caparisonSteed!.speed > 0 && courser.caparisonSteed!.speed < gallop);
  step(w, 0.9);
  const stationary = spawnDummy(w, courser.pos.x + 38, courser.pos.y);
  const restingLife = stationary.life;
  step(w, 1.5);
  check('A resting Courser cannot trample or pulse', courser.caparisonSteed!.speed === 0 && stationary.life === restingLife);
  const arrow = makeSkillInstance(SKILLS.piercing_arrow, 1);
  const forward = courser.caparisonSteed!.heading;
  w.executeSkill(w.player, arrow, vec(w.player.pos.x - Math.cos(forward) * 150, w.player.pos.y - Math.sin(forward) * 150));
  const shot = w.projectiles.find(p => p.inst.def.id === arrow.def.id)!;
  check('Rearward projectile aim releases at the allowed forward edge', !!shot && Math.abs(Math.cos(shot.dir - forward) - Math.cos(55 * Math.PI / 180)) < 0.001);
  const poleaxe = makeSkillInstance(SKILLS.peytral_cleave, 1);
  w.executeSkill(w.player, poleaxe, vec(w.player.pos.x + Math.cos(forward + 1.6) * 100, w.player.pos.y + Math.sin(forward + 1.6) * 100));
  check('A rider can aim a melee strike across the flank', Math.cos(w.player.facing - forward - 1.6) > 0.999);

  // Swap to Pyre-Forge Howdah — Courser is cleanly dismissed and Howdah seats player
  const howdahInst = makeSkillInstance(SKILLS.brass_howdah, 12, 2);
  w.player.skills[1] = howdahInst;
  w.useSkill(w.player, howdahInst, vec(100, 0));
  step(w, 0.7);
  const howdah = w.actors.find(a => !a.dead && a.defId === 'cinder_howdah' && a.owner === w.player)!;
  check('Summoning Pyre-Forge Howdah cleanly swaps steed & seats rider on dorsal howdah',
    Boolean(howdah && (courser.dead || courser.caparisonSteed?.phase === 'leaving') && w.player.mountId === howdah.id && w.player.sheet.hasCondition('mounted')));
}

// ===========================================================================
// 5. HORSEBACK CAST MOBILITY (saddleCastMobility)
// ===========================================================================
{
  const w = makeArena(9210);
  w.player.pos = vec(0, 0);
  const courserInst = makeSkillInstance(SKILLS.bridled_destrier, 12, 2);
  const fb = makeSkillInstance(SKILLS.fireball, 12, 2);
  w.player.skills = [courserInst, fb];
  w.useSkill(w.player, courserInst, vec(80, 0));
  step(w, 0.6);
  awaitRide(w);
  const steed = w.steeredCaparisonSteed(w.player)!;
  assert.ok(steed);

  // Start casting Fireball (normally castMove 0 = rooted on foot!) and steer mid-cast!
  w.useSkill(w.player, fb, vec(300, 0));
  assert.ok(w.player.casting, 'Fireball cast bar should be active');
  const castStartX = steed.pos.x;
  w.moveActor(w.player, 1, 0, 0.1);
  w.update(0.1);
  check('Mounted rider steers steed mid-cast via saddleCastMobility without rooting',
    steed.pos.x > castStartX + 1 && w.player.mountId === steed.id,
    `moved ${(steed.pos.x - castStartX).toFixed(2)} px during cast bar`);
}

// ===========================================================================
// 6. BARDING INTERCEPTION & STIRRUP POISE UNHORSED MITIGATION + BAIL-OUT WARD
// ===========================================================================
{
  const w = makeArena(9220);
  w.player.pos = vec(0, 0);
  const courserInst = makeSkillInstance(SKILLS.bridled_destrier, 12, 2);
  courserInst.sockets[0] = { def: SUPPORTS.scale_peytral, level: 1 }; // 30% native + 10% from the plate
  w.player.sheet.setSource('poiseFixture', [mod('stirrupPoise', 'flat', .4)]);
  w.player.skills = [courserInst];
  w.update(0.01);
  w.useSkill(w.player, courserInst, vec(60, 0));
  step(w, 0.6);
  awaitRide(w);

  const steed = w.steeredCaparisonSteed(w.player)!;
  const foe = spawnDummy(w, 120, 0);
  const riderBefore = w.player.life;
  const steedBefore = steed.lifespan;
  landLifeDamage(w.player, 100, {
    attacker: foe,
    intercepted: 0,
    packet: { amounts: { physical: 100 }, crit: false, tags: new Set(['attack']), sourceName: 'Test Blow' },
  });
  const riderLost = riderBefore - w.player.life;
  const steedLost = steedBefore - steed.lifespan;
  check('Scale Peytral barding intercepts 40% of incoming rider life wound onto steed',
    steedLost > 0 && Math.abs(riderLost - 60) < 0.5 && steed.lifespanTotal === 8,
    `steedLost=${steedLost.toFixed(1)}, riderLost=${riderLost.toFixed(1)}`);

  // Voluntary resourceHit bypasses barding interception
  const steedBeforeCost = steed.lifespan;
  landLifeDamage(w.player, 50, {
    attacker: w.player,
    intercepted: 0,
    packet: { amounts: { physical: 50 }, crit: false, resourceHit: true, tags: new Set(), sourceName: 'Blood Cost' },
  });
  check('Voluntary resourceHit life cost bypasses barding interception',
    Math.abs(steed.lifespan - steedBeforeCost) < 0.01);

  // Kill steed -> triggers mountUnhorse with +40% stirrupPoise mitigation & Bail-Out Ward
  w.kill(steed);
  step(w, 0.05);
  const unhorsed = w.player.statuses.find(s => s.id === 'unhorsed');
  check('Unhorsed daze shortened by Stirrup Poise & grants Bail-Out Ward while clearing mounted condition',
    !w.player.sheet.hasCondition('mounted')
    && w.player.ward > 12
    && Boolean(unhorsed && unhorsed.remaining < STATUS_DEFS.unhorsed.duration * 0.7),
    `ward=${w.player.ward.toFixed(1)}, unhorsedRem=${unhorsed?.remaining.toFixed(2)}s`);
}

// ===========================================================================
// 7. GALLOP TRAMPLE, FOREHOOF SHOCKWAVE, SLAG-FURNACE NOVA & vs:trampled
// ===========================================================================
{
  const w = makeArena(9230);
  w.player.pos = vec(0, 0);
  const courserInst = makeSkillInstance(SKILLS.bridled_destrier, 12, 2);
  w.player.skills = [courserInst];
  w.useSkill(w.player, courserInst, vec(50, 0));
  step(w, 0.6);
  awaitRide(w);
  const steed = w.steeredCaparisonSteed(w.player)!;
  const foe = spawnDummy(w, steed.pos.x + 35, steed.pos.y);
  const hp0 = foe.life;
  for (let i = 0; i < 6; i++) {
    w.moveActor(w.player, 1, 0, 0.05);
    w.update(0.05);
  }
  const trampled = foe.statuses.find(s => s.id === 'hoof_trampled');
  check('Galloping through foe deals passive Trample hit & applies Hoof-Trampled debuff',
    foe.life < hp0 && Boolean(trampled), `lost=${(hp0 - foe.life).toFixed(1)}`);

  // Pyre-Forge Howdah autonomous Slag-Furnace Nova at kiting standoff (145 px)
  const w2 = makeArena(9235);
  w2.player.pos = vec(0, 0);
  const howdahInst = makeSkillInstance(SKILLS.brass_howdah, 12, 2);
  w2.player.skills = [howdahInst];
  w2.useSkill(w2.player, howdahInst, vec(80, 0));
  const farFoe = spawnDummy(w2, 48, 12);
  const farHp0 = farFoe.life;
  step(w2, 2.0);
  check('Pyre-Forge Howdah walks forward without input and vents a compact furnace blast applying Burn & Hoof-Trampled',
    farFoe.life < farHp0 && farFoe.statuses.some(s => s.id === 'burn') && farFoe.statuses.some(s => s.id === 'hoof_trampled'),
    `lost=${(farHp0 - farFoe.life).toFixed(1)}`);
}

// ===========================================================================
// 8. TWIN-SEAT HOWDAH OUTRIDER CREW + LIFELINE CLEANUP + OUTRIDER PAIR-HITCH
// ===========================================================================
{
  const w = makeArena(9240);
  w.player.pos = vec(400, 400);
  const howdahInst = makeSkillInstance(SKILLS.brass_howdah, 12, 2);
  howdahInst.sockets[0] = { def: SUPPORTS.howdah_pulpit, level: 1 };
  w.player.skills = [howdahInst];
  w.update(0.01);
  w.useSkill(w.player, howdahInst, vec(480, 400));
  step(w, 0.7);

  const howdah = w.steeredCaparisonSteed(w.player)!;
  const outrider = w.actors.find(a => !a.dead && a.defId === 'caparison_arbalist' && a.owner === w.player)!;
  check('Twin-Seat Howdah mounts Clockwork Outrider in Seat 1 alongside player in Seat 0',
    Boolean(howdah && outrider && outrider.mountId === howdah.id && (howdah.riderIds?.length ?? 0) === 2
      && outrider.lifelineId === howdah.id));

  const target = spawnDummy(w, 620, 400);
  const tHp0 = target.life;
  step(w, 2.2, 0.05, true);
  check('Dorsal Clockwork Outrider fires repeating arbalest bolts from Seat 1', target.life < tHp0);

  // Killing the steed unmakes the outrider automatically via lifelineId
  w.kill(howdah, true);
  step(w, 0.2);
  check('Killing steed automatically unmakes dorsal Clockwork Outrider via lifeline', outrider.dead);

  // Outrider Pair-Hitch (maxActive: 2 on Caparisoned Courser)
  const wPair = makeArena(9245);
  const pairInst = makeSkillInstance(SKILLS.bridled_destrier, 15, 2);
  pairInst.treeNodes = ['outrider_pair_hitch'];
  wPair.player.skills = [pairInst];
  wPair.useSkill(wPair.player, pairInst, vec(60, 0));
  step(wPair, 0.6);
  awaitRide(wPair);
  wPair.player.cooldowns.clear();
  wPair.useSkill(wPair.player, pairInst, vec(60, 40));
  step(wPair, 0.6);
  awaitRide(wPair);
  const coursers = wPair.actors.filter(a => !a.dead && a.defId === 'caparison_destrier' && a.owner === wPair.player);
  check('Outrider Pair-Hitch fields 2 simultaneous Caparisoned Coursers (1 ridden + 1 flanking)',
    coursers.length === 2 && wPair.player.mountId === coursers[0].id);
}

// ===========================================================================
// 9. COUCHED TILT (MOUNTED CHARGE + VAULT-INTO-SADDLE + CINDER-PENNON WAKE)
// ===========================================================================
{
  const w = makeArena(9250);
  w.player.pos = vec(0, 0);
  const courserInst = makeSkillInstance(SKILLS.bridled_destrier, 12, 2);
  const tilt = makeSkillInstance(SKILLS.couched_lancetilt, 12, 2);
  tilt.treeNodes = ['cinder_pennon_charge'];
  w.player.skills = [courserInst, tilt];
  w.useSkill(w.player, courserInst, vec(60, 0));
  step(w, 0.6);
  awaitRide(w);

  const steed = w.steeredCaparisonSteed(w.player)!;
  const foe = spawnDummy(w, w.player.pos.x + 40, w.player.pos.y);
  const hp0 = foe.life;
  const start = steed.pos.x;
  w.useSkill(w.player, tilt, vec(300, 0));
  w.moveActor(w.player, 1, 0, 0.05);
  w.update(0.05);
  check('Lowered lance hits during the mounted windup and the mount keeps steering',
    w.player.casting && foe.life < hp0 && steed.pos.x > start && !steed.dash);
  const afterTip = foe.life;
  step(w, 0.6);
  check('The finishing thrust strikes again', foe.life < afterTip);
  w.mountUnlink(w.player);
  const foot = { ...w.player.pos };
  w.executeSkill(w.player, tilt, foe.pos);
  check('On-foot thrust leaves the rider on foot and in place', w.player.mountId === undefined && w.player.pos.x === foot.x && !w.player.dash);
}

// ===========================================================================
// 10. PARTHIAN SALVO GALLOP MOMENTUM & STIRRUP CLEAVE SYNCHRONIZED HOOF-QUAKE
// ===========================================================================
{
  const w = makeArena(9260);
  w.player.pos = vec(500, 500);
  const salvo = makeSkillInstance(SKILLS.parthian_salvo, 10, 2);
  w.player.skills = [salvo];
  w.executeSkill(w.player, salvo, w.player.pos);
  const shots = () => w.projectiles.filter(p => p.inst === salvo).length;
  check('Readying the bow produces no shot', w.player.activeAuras.has(salvo.def.id) && !shots());
  const enemy = spawnDummy(w, 540, 500);
  enemy.aiTargetId = w.player.id;
  const strike = makeSkillInstance(SKILLS.claw, 1);
  enemy.skills = [strike];
  assert.ok(w.useSkill(enemy, strike, { ...w.player.pos }));
  w.player.pos.y += 90;
  for (let n = 0; n < 60 && enemy.casting; n++) w.update(0.02);
  check('Sidestepping a swing aimed at the rider fires one counter', shots() === 1);
  step(w, 0.8);
  w.executeSkill(enemy, strike, vec(640, 500));
  check('A swing at empty space cannot trigger the bow', !shots());
  enemy.pos = vec(w.player.pos.x + 28, w.player.pos.y);
  w.player.slipstreamDodgeLeft = 1;
  enemy.aiTargetId = w.player.id;
  const original = w.player.life;
  w.executeSkill(enemy, strike, { ...w.player.pos });
  check('An aimed attack evaded by the defender fires a counter', shots() === 1 && w.player.life === original);
  w.player.sheet.setSource('qa_upkeep', [mod('manaRegen', 'override', 0)]);
  w.player.mana = 0.1;
  step(w, 0.15);
  check('The stance falls when its upkeep empties mana', !w.player.activeAuras.has(salvo.def.id));

  // Test the three Arts from the same saddle. Frame updates, cast holds and
  // release follow the player entry points so the starting arc is meaningful.
  const wCleave = makeArena(9265);
  wCleave.player.pos = vec(500, 500);
  const courserInst = makeSkillInstance(SKILLS.bridled_destrier, 12, 2);
  const cleave = makeSkillInstance(SKILLS.peytral_cleave, 12, 2);
  wCleave.player.skills = [courserInst, cleave];
  wCleave.useSkill(wCleave.player, courserInst, vec(540, 500));
  step(wCleave, 0.6);
  awaitRide(wCleave);
  const steed = wCleave.steeredCaparisonSteed(wCleave.player)!;
  steed.caparisonSteed!.jawAt = wCleave.time + 99;
  const p = wCleave.player;
  const prey = spawnDummy(wCleave, p.pos.x, p.pos.y + 33);
  const second = spawnDummy(wCleave, p.pos.x, p.pos.y + 54);
  const hp0 = prey.life, hp1 = second.life;
  p.aimPos = { ...prey.pos };
  assert.ok(wCleave.useSkill(p, cleave, p.aimPos));
  step(wCleave, 0.16, 0.02);
  const old = { ...prey.pos };
  for (let n = 0; n < 12; n++) { wCleave.moveActor(p, 1, 0.35, 0.02); wCleave.update(0.02); }
  check('Hook catches the first foe alone and carries it on the moving flank',
    prey.life < hp0 && second.life === hp1 && Math.hypot(prey.pos.x-old.x, prey.pos.y-old.y) > 5);
  p.casting!.held = false;
  wCleave.update(0.02);
  check('Releasing the hook throws along the current heading', !!prey.push && prey.push.vx > 0 && prey.push.vy >= 0);
  const spur = makeSkillInstance(SKILLS.spur_turn, 1);
  const reins = steed.caparisonSteed!;
  const speed = reins.speed, direction = reins.heading;
  wCleave.executeSkill(p, spur, vec(p.pos.x, p.pos.y + 55));
  check('Spur Turn spends actual speed up front', speed > 0 && Math.abs(reins.speed - speed * 0.4) < 0.001);
  for (let n = 0; n < 8; n++) { wCleave.moveActor(p, 1, 0, 0.02); wCleave.update(0.02); }
  check('A fast Spur Turn banks in the chosen direction over several frames', reins.heading > direction + 0.3);
  const back = spawnDummy(wCleave, p.pos.x - Math.cos(reins.heading)*30, p.pos.y - Math.sin(reins.heading)*30);
  p.skills.push(salvo);
  wCleave.executeSkill(p, salvo, p.pos);
  p.slipstreamDodgeLeft = 1;
  back.aiTargetId = p.id;
  wCleave.executeSkill(back, strike, { ...p.pos });
  const rear = wCleave.projectiles.find(pr => pr.inst === salvo);
  check('Salvo counters a rider’s attacker directly behind the saddle', !!rear && Math.cos(rear.dir - reins.heading) < -0.99);
  for (const [id, ride, cooldown] of [['bridled_destrier',10,24], ['brass_howdah',12,30]] as const) {
    const def = SKILLS[id];
    check(`${def.name} keeps its tactical ride and cooldown`, def.delivery.type === 'summon' && def.delivery.duration === ride && def.cooldown === cooldown);
  }
}
{
  const w = makeArena(9266), p = w.player;
  p.pos = vec(500, 500);
  const blade = makeSkillInstance(SKILLS.trailing_sabre, 8);
  p.skills = [blade];
  const right = spawnDummy(w, 542, 500), top = spawnDummy(w, 500, 454), far = spawnDummy(w, 500, 380);
  p.aimPos = { ...right.pos };
  assert.ok(w.useSkill(p, blade, p.aimPos));
  step(w, 0.4, 0.02);
  const first = right.life;
  check('The drawn edge hits within reach and leaves the opposite side untouched', first < right.maxLife() && top.life === top.maxLife());
  p.aimPos = { ...far.pos };
  step(w, 0.38, 0.02);
  p.aimPos = { ...right.pos };
  step(w, 0.42, 0.02);
  check('Steering the same stroke hits a new target once and respects reach', top.life < top.maxLife() && right.life === first && far.life === far.maxLife());
  const hook = makeSkillInstance(SKILLS.peytral_cleave, 1);
  p.casting = null;
  p.aimPos = { ...right.pos };
  const foot = { ...p.pos };
  w.executeSkill(p, hook, p.aimPos);
  check('On foot the hook sidesteps and trips its first target', p.pos.y > foot.y && right.statuses.some(s => s.id === 'stun'));
  right.dead = true;
  const kick = makeSkillInstance(SKILLS.spur_turn, 1);
  const heelTarget = spawnDummy(w, p.pos.x + 40, p.pos.y);
  w.executeSkill(p, kick, heelTarget.pos);
  const opening = p.facing;
  step(w, 0.22, 0.015);
  check('The on-foot heel pivots through its arc and hits a foe on the sweep',
    p.facing > opening + 0.9 && heelTarget.life < heelTarget.maxLife());
}
{
  const w = makeArena(9267), p = w.player;
  p.pos = vec(500, 500);
  const horse = makeSkillInstance(SKILLS.bridled_destrier, 1), blade = makeSkillInstance(SKILLS.trailing_sabre, 1);
  p.skills = [horse, blade];
  w.executeSkill(p, horse, vec(620, 500));
  awaitRide(w);
  const from = { ...p.pos };
  const target = spawnDummy(w, from.x + 72, from.y + 44);
  p.aimPos = vec(p.pos.x, p.pos.y + 46);
  assert.ok(w.useSkill(p, blade, p.aimPos));
  for (let i = 0; i < 42; i++) {
    p.aimPos = vec(p.pos.x, p.pos.y + 46);
    w.moveActor(p, 1, 0, 0.02);
    w.update(0.02);
  }
  check('Riding draws a world-space sabre cut past a foe outside the original reach',
    p.pos.x > from.x + 60 && target.life < target.maxLife() && target.pos.y > from.y + 35);
}

// ===========================================================================
// 11. CANTLE VAULT 3-WAY ACROBATICS & CLARION SPUR-CALL BRANCH
// ===========================================================================
{
  const w = makeArena(9270);
  w.player.pos = vec(500, 500);
  const courserInst = makeSkillInstance(SKILLS.bridled_destrier, 12, 2);
  const vault = makeSkillInstance(SKILLS.cantle_vault, 12, 2);
  w.player.skills = [courserInst, vault];
  w.useSkill(w.player, courserInst, vec(540, 500));
  step(w, 0.6);
  awaitRide(w);

  const steed = w.steeredCaparisonSteed(w.player)!;
  steed.caparisonSteed!.jawAt = w.time + 99;
  const startSteedX = steed.pos.x;
  const foe = spawnDummy(w, startSteedX + 45, 500);
  const hp0 = foe.life;

  // 1) Mounted press -> dismount backflip + steed stampede charge!
  w.executeSkill(w.player, vault, vec(startSteedX + 140, 500));
  step(w, 0.45);
  check('Cantle Vault while mounted backflips rider off & sends steed forward in Stampede Slam',
    w.player.mountId === undefined && steed.pos.x > startSteedX + 25 && w.player.pos.x < startSteedX && foe.life < hp0);

  check('Vault leaves the steed as a timed companion', steed.caparisonSteed?.phase === 'companion' && steed.lifespan > 0);
  const before = w.player.pos.x;
  w.executeSkill(w.player, vault, vec(before + 80, w.player.pos.y));
  step(w, 0.25);
  check('A second vault jumps backward on foot', w.player.mountId === undefined && w.player.pos.x < before);
  vault.treeNodes = ['clarion_spur_call'];
  w.executeSkill(w.player, vault, steed.pos);
  check('Clarion rallies a loose companion', w.player.buffs.has('cavalcade_rush') && !w.player.mountId);
  steed.lifespan = 0.05;
  step(w, 0.1);
  check('An expired companion runs out', steed.caparisonSteed?.phase === 'leaving' && !steed.dead);
  step(w, 7);
  check('Departed mount has left the field', steed.dead);
}

// ===========================================================================
// 12. CROSS-PILLAR SYNERGY: TELLURIC & OPTIC SPELLS CAST FROM HORSEBACK
// ===========================================================================
{
  const w = makeArena(9280);
  w.player.pos = vec(500, 500);
  const courserInst = makeSkillInstance(SKILLS.bridled_destrier, 12, 2);
  const lance = makeSkillInstance(SKILLS.siderite_lance, 12, 2);
  const spec = makeSkillInstance(SKILLS.silvered_speculum, 12, 2);
  w.player.skills = [courserInst, lance, spec];

  w.useSkill(w.player, courserInst, vec(500, 500));
  step(w, 0.6);
  awaitRide(w);
  const py = w.player.pos.y;
  w.executeSkill(w.player, spec, vec(620, py));
  // A face-on pane sends the rider's lance back along its incoming line.
  const foe = spawnDummy(w, 450, py);
  const hp0 = foe.life;
  w.executeSkill(w.player, lance, vec(620, py));
  const flight = w.projectiles.find(p => p.inst.def.id === lance.def.id)!;
  step(w, 0.75, 0.01);
  check("Cross-Pillar: a mounted Siderite Lance banks off Silvered Speculum and pole-stamps a foe behind the rider",
    w.player.sheet.hasCondition('mounted') && flight.opticBounces === 1 && foe.life < hp0 && foe.statuses.some(s => s.id === 'boreal_pole'),
    `rider=${w.player.pos.x}, bank=${flight.opticBounces}, flight=${flight.pos.x}, foe=${foe.life}`);
}

// ===========================================================================
// 13. EXACT 1.500x caparisonGain NON-DOUBLE-DIP LAW ACROSS ALL 6 ARTS
// ===========================================================================
{
  const measureArtDamage = (artId: typeof CAPARISON_ARTS[number], gainBonus: number) => {
    const w = makeArena(9300);
    const def = SKILLS[artId];
    w.player.pos = vec(500, 500);
    if (gainBonus > 0) {
      w.player.sheet.setSource('gain_probe', [mod('caparisonGain', 'increased', gainBonus)]);
    }
    const inst = makeSkillInstance(def, 10, 2);
    w.player.skills = [inst];

    if (artId === 'bridled_destrier' || artId === 'brass_howdah') {
      w.executeSkill(w.player, inst, vec(540, 500));
      awaitRide(w);
      const foe = spawnDummy(w, 540, 500);
      const hp0 = foe.life;
      const steed = w.steeredCaparisonSteed(w.player)!;
      steed.caparisonSteed!.jawAt = w.time;
      seedGlobalRandom(77777);
      for (let i = 0; i < 8; i++) { w.moveActor(w.player, 1, 0, 0.05); w.update(0.05); }
      return hp0 - foe.life;
    }

    if (artId === 'peytral_cleave') {
      const courserInst = makeSkillInstance(SKILLS.bridled_destrier, 10, 2);
      w.player.skills = [inst, courserInst];
      w.executeSkill(w.player, courserInst, vec(520, 500));
        awaitRide(w);
      const steed = w.steeredCaparisonSteed(w.player)!;
      steed.caparisonSteed!.jawAt = w.time + 999;
      w.update(0.01);
    }

    const py = w.player.pos.y;
    const foe = spawnDummy(w, w.player.pos.x + (artId === 'cantle_vault' ? -80 : 40), py);
    const hp0 = foe.life;
    seedGlobalRandom(88888);
    w.executeSkill(w.player, inst, vec(w.player.pos.x + 65, py));
    if (artId === 'parthian_salvo') {
      foe.aiTargetId = w.player.id;
      const claw = makeSkillInstance(SKILLS.claw, 1);
      foe.skills = [claw];
      assert.ok(w.useSkill(foe, claw, { ...w.player.pos }));
      w.player.pos.y += 65;
      for (let i = 0; i < 120 && foe.casting; i++) w.update(0.01);
    }
    for (let i = 0; i < 10; i++) {
      foe.statuses = foe.statuses.filter(s => !STATUS_DEFS[s.id]?.dotType);
      w.update(0.04);
    }
    return hp0 - foe.life;
  };

  for (const id of CAPARISON_ARTS) {
    const d1 = measureArtDamage(id, 0);
    const d15 = measureArtDamage(id, 0.5);
    const ratio = d15 / Math.max(0.001, d1);
    check(`caparisonGain +50% scales '${id}' at exact 1.500x (no 2.25x double-dip)`,
      d1 > 0 && Math.abs(ratio - 1.5) < 0.02,
      `base=${d1.toFixed(2)}, +50%=${d15.toFixed(2)}, ratio=${ratio.toFixed(3)}x`);
  }
}

// ===========================================================================
// 14. CO-OP SNAPSHOT PARITY (ActorW.mt)
// ===========================================================================
{
  const wHost = makeArena(9400);
  const wClient = makeArena(9401);
  const courserInst = makeSkillInstance(SKILLS.bridled_destrier, 12, 2);
  wHost.player.skills = [courserInst];
  wHost.executeSkill(wHost.player, courserInst, vec(40, 0));
  awaitRide(wHost);
  const hostSteed = wHost.steeredCaparisonSteed(wHost.player)!;
  assert.equal(wHost.player.mountId, hostSteed.id);

  const snap = serializeSnapshot(wHost, 1);
  applySnapshot(wClient, snap);
  const clientRider = wClient.actors.find(a => a.kind === 'player')!;
  const clientSteed = wClient.actors.find(a => a.defId === 'caparison_destrier')!;
  check('Co-op snapshot serializes & restores mounted rider -> steed link (ActorW.mt)',
    Boolean(clientRider && clientSteed
      && clientRider.mountId === clientSteed.id
      && clientSteed.riderIds?.includes(clientRider.id)
      && clientSteed.lifespanTotal === hostSteed.lifespanTotal && Math.abs(clientSteed.lifespan - hostSteed.lifespan) < 0.1
      && clientRider.sheet.hasCondition('mounted')));
}

// ===========================================================================
// 15. CENSUS HYGIENE & LIVE probePair VERDICTS FOR ALL 6 INSCRIPTIONS
// ===========================================================================
{
  const census = compatCensus();
  const capSuspects = census.rows.filter(r =>
    r.suspect?.length && (CAPARISON_ARTS.some(id => r.skillId === id || r.skillId.startsWith(id + '@'))
      || CAPARISON_SUPPORTS.includes(r.supportId as typeof CAPARISON_SUPPORTS[number])));
  const capUnread = census.rows.filter(r =>
    r.fit === 'host' && !r.skillId.includes('@') && r.unread?.length
    && CAPARISON_SUPPORTS.includes(r.supportId as typeof CAPARISON_SUPPORTS[number]));
  check('Compat census reports 0 tag-hygiene suspects on Caparison arts & 0 unread Caparison support rows',
    capSuspects.length === 0 && capUnread.length === 0,
    `suspects=${capSuspects.length}, unread=${capUnread.map(r => `${r.skillId}|${r.supportId}`).join(',')}`);

  const fits = (gem: string, art: string) => supportFitsInst(SUPPORTS[gem], makeSkillInstance(SKILLS[art], 1, 2));
  check('Companion plate accepts bonds and steeds and refuses ordinary minions',
    fits('scale_peytral', 'tame_beast') && fits('scale_peytral', 'brass_howdah') && !fits('scale_peytral', 'raise_spectre'));
  check('Movement sockets accept the vault and steeds, and refuse a stationary melee strike',
    ['spurred_cantle', 'ironshod_trample'].every(g => fits(g, 'cantle_vault') && fits(g, 'bridled_destrier') && !fits(g, 'cleave')));
  check('Stirrups fit a melee windup and refuse a steed or a projectile spell',
    fits('gilded_stirrups', 'cleave') && !fits('gilded_stirrups', 'brass_howdah') && !fits('gilded_stirrups', 'firebolt'));
  check('Gunner accepts arrows and steeds and refuses projectile spells and an unbridled bond',
    fits('howdah_pulpit', 'piercing_arrow') && fits('howdah_pulpit', 'bridled_destrier') && !fits('howdah_pulpit', 'fireball')
    && !fits('howdah_pulpit', 'tame_beast'));
}

{
  const w = makeArena(9490), p = w.player;
  p.pos = vec(500,500);
  const vault = makeSkillInstance(SKILLS.cantle_vault, 1, 2);
  vault.sockets = [{def: SUPPORTS.spurred_cantle, level: 1}, {def: SUPPORTS.ironshod_trample, level: 3}];
  p.skills = [vault];
  const aim = vec(680,500);
  assert.ok(w.useSkill(p, vault, aim));
  step(w,.75,.025);
  const spikes = w.flashes.filter(f => f.fx === 'horseshoeCaltrop' && f.life > 0);
  check('An on-foot backward Vault leaves separated caltrops only along the traveled path',
    spikes.length >= 2 && spikes.every(f => f.pos.x < 500 && f.pos.x >= p.pos.x - 2));
  const foe = spawnDummy(w,spikes[0].pos.x,spikes[0].pos.y);
  const hp = foe.life;
  step(w,.025,.025);
  check('Stepping on a caltrop deals a hit, snares its victim, and spends the spike',
    foe.life < hp && foe.buffs.has('caltrop_snare') && spikes[0].life <= 0);
  const initial = p.cooldowns.get(vault.def.id)!;
  const mana = p.mana;
  assert.ok(w.useSkill(p,vault,aim));
  check('Rowel charges normal mana for the reprise', p.mana < mana);
  step(w,.7,.025);
  check('Rowel allows exactly one reuse and keeps the original cooldown',
    !w.useSkill(p,vault,aim) && p.cooldowns.get(vault.def.id)! < initial);
  step(w,4);
  assert.ok(w.useSkill(p,vault,aim));
  step(w,3.5,.025);
  check('The next Rowel opening closes after three seconds', p.cooldowns.has(vault.def.id) && !w.useSkill(p,vault,aim));
}

{
  const w = makeArena(9491), p = w.player;
  p.pos = vec(500,500);
  const bond = makeSkillInstance(SKILLS.tame_beast,1,4);
  p.skills = [bond];
  const pet = w.createMonster('dire_wolf',1,'enemy');
  pet.pos = vec(720,500); w.actors.push(pet);
  w.tameCompanion(p,pet,bond.def.id);
  const full = pet.maxLife();
  bond.sockets[0] = {def: SUPPORTS.scale_peytral, level: 1};
  bond.sockets[1] = {def: SUPPORTS.outrider_reins, level: 1};
  check('Bridle opens both the Horseshoes and the gunner on Beastbond', supportFitsInst(SUPPORTS.howdah_pulpit, bond)
    && supportFitsInst(SUPPORTS.ironshod_trample, bond));
  bond.sockets[3] = {def: SUPPORTS.ironshod_trample, level: 1};
  bond.sockets[2] = {def: SUPPORTS.howdah_pulpit, level: 3};
  w.companionBonds.refresh();
  const before = pet.life, keeperLife = p.life;
  landLifeDamage(p,20);
  check('The plate reduces actual companion maximum life and shares one keeper wound',
    Math.abs(pet.maxLife()-full*.8)<.01 && Math.abs(pet.life-before+2)<.01 && Math.abs(p.life-keeperLife+18)<.01);
  const arrow = makeSkillInstance(SKILLS.piercing_arrow,1,1);
  for(let i=0;i<48;i++) w.executeSkill(pet,arrow,vec(800,500));
  const bolts = w.projectiles.filter(shot=>shot.inst.def.id === 'howdah_crossbolt');
  const frame = w.viewRectFor(p);
  check('The unmounted companion calls supporting bolts from off-screen aimed through its keeper',
    bolts.length > 0 && bolts.length < 48 && bolts.every(b => (b.pos.x < frame.x || b.pos.x > frame.x + frame.w ||
      b.pos.y < frame.y || b.pos.y > frame.y + frame.h) && Math.abs(Math.sin(b.dir-Math.atan2(p.pos.y-b.pos.y,p.pos.x-b.pos.x)))<.001));
  w.projectiles = [];
  w.kill(pet);
  const fell = {...pet.pos};
  assert.ok(w.useSkill(p,bond,p.pos,true)); // the full bond casts its Whistle
  step(w,.02,.01);
  check('Whistle revives a bridled pet at its fallen body and starts the approach',
    !pet.downed && pet.caparisonSteed?.phase==='approaching' && Math.abs(pet.pos.x-fell.x)<24 && p.mountId===undefined);
  check('The rush to the keeper leaves no caltrops', !w.flashes.some(f => f.fx === 'horseshoeCaltrop'));
  awaitRide(w);
  const crew = w.actors.find(a=>a.defId==='caparison_arbalist' && !a.dead);
  check('Revived companion takes the reins and only then gains its second seat',
    p.mountId === pet.id && crew?.mountId === pet.id && pet.lifespanTotal === 4.5);
  const rideTime = pet.lifespan, shelteredLife = pet.life;
  const wound = (amount: number) => {
    const old = p.life;
    landLifeDamage(p, amount);
    return old - p.life;
  };
  check('The sheltered mount absorbs the plated share while its rider takes the other 90%',
    pet.invulnerable && !p.invulnerable && Math.abs(wound(100) - 90) < .001 && pet.life === shelteredLife && pet.lifespan === rideTime);
  for (let i = 0; i < 16; i++) { w.moveActor(p,1,0,.05); w.update(.05); }
  check('A moving bridled companion scatters Horseshoes behind its rider',
    w.flashes.some(f => f.fx === 'horseshoeCaltrop' && f.pos.x < p.pos.x));
  step(w, 2.3, .025);
  const afterShelter = pet.life, remainingRide = pet.lifespan;
  check('After shelter the same plate pays from companion life, once, without wearing the saddle',
    !pet.invulnerable && Math.abs(wound(20)-18) < .001 && Math.abs(pet.life-afterShelter+2) < .001 && pet.lifespan === remainingRide);
  step(w,1.6,.025);
  check('When the saddle expires the same pet survives, the gunner leaves, and the duration resets',
    !pet.dead && !pet.downed && !pet.caparisonSteed && p.mountId===undefined && !!crew?.dead && pet.lifespan===0);
  w.executeSkill(p,makeSkillInstance(SKILLS.companion_whistle),p.pos);
  check('Whistling for a healthy beast cannot refresh a ride', !pet.caparisonSteed);
  bond.sockets[0] = null;
  w.kill(pet); w.reviveCompanion(pet);
  awaitRide(w);
  const bareRide = pet.lifespan, bareLife = pet.life;
  check('A hard hit against an unplated Bridle rider lands in full and leaves the ride intact',
    wound(500) === 500 && pet.life === bareLife && pet.lifespan === bareRide && p.mountId === pet.id);
  bond.sockets[1] = null;
  check('Removing the Bridle closes the Horseshoes and gunner sockets on the bond',
    !supportFitsInst(SUPPORTS.ironshod_trample, bond) && !supportFitsInst(SUPPORTS.howdah_pulpit, bond));
  w.update(.025);
  check('Removing the Bridle releases its keeper and gunner and preserves the companion',
    !pet.dead && !pet.caparisonSteed && p.mountId===undefined && !w.actors.some(a=>!a.dead && a.defId==='caparison_arbalist'));
}

{
  const w = makeArena(9492), p = w.player;
  p.pos = vec(500,500);
  const bow = makeSkillInstance(SKILLS.piercing_arrow,1,1);
  bow.sockets = [{def: SUPPORTS.howdah_pulpit, level: 4}];
  const aim = vec(850,500);
  for (let i=0;i<32;i++) w.executeSkill(p,bow,aim);
  const shot = w.projectiles.find(s=>s.inst.def.id==='howdah_crossbolt');
  assert.ok(shot);
  const victim = spawnDummy(w, shot.pos.x+Math.cos(shot.dir)*40, shot.pos.y+Math.sin(shot.dir)*40);
  w.projectiles = [shot];
  step(w,.2,.01);
  check('An off-screen gunner bolt deals a real physical hit along its approach', victim.life < victim.maxLife() && !shot.hits.has(p.id));

  const courser = makeSkillInstance(SKILLS.bridled_destrier,1,1);
  courser.sockets=[{def: SUPPORTS.ironshod_trample, level: 1}];
  p.skills=[courser];
  w.executeSkill(p,courser,p.pos);
  awaitRide(w);
  step(w,.3);
  check('Caltrop Horseshoes stay quiet at rest and while the Courser approaches', !w.flashes.some(f=>f.fx==='horseshoeCaltrop'));
  for(let i=0;i<16;i++){w.moveActor(p,1,0,.05);w.update(.05);}
  const steed=w.steeredCaparisonSteed(p)!;
  check('A galloping Courser leaves its caltrops in the pursuit lane',
    w.flashes.some(f=>f.fx==='horseshoeCaltrop' && f.pos.x<steed.pos.x-steed.radius/2 && Math.abs(f.pos.y-steed.pos.y)<5));
}

{
  const w = makeArena(9493), p = w.player;
  p.pos = vec(700, 500);
  const aim = vec(820, 500), victim = spawnDummy(w, aim.x, aim.y);
  const rain = makeSkillInstance(SKILLS.arrowfall, 1, 3);
  rain.sockets = [SUPPORTS.howdah_pulpit, SUPPORTS.volley, SUPPORTS.piercing].map(def => ({ def, level: 1 }));
  p.skills = [rain];
  let calls = 0;
  const fire = w.fireProjectilePattern.bind(w);
  w.fireProjectilePattern = (...args) => {
    if (args[1].def.id === 'howdah_crossbolt') calls++;
    return fire(...args);
  };
  for (let i = 0; i < 24; i++) {
    const before = calls;
    assert.ok(w.useSkill(p, rain, aim));
    assert.equal(calls, before);
    for (let tick = 0; tick < 100 && p.casting; tick++) w.update(.02);
    assert.ok(!p.casting);
    const atRelease = calls;
    assert.ok(atRelease - before <= 1);
    if (atRelease > before) {
      const bolts = w.projectiles.filter(b => b.inst.def.id === 'howdah_crossbolt');
      assert.equal(bolts.length, 3);
      assert.equal(new Set(bolts.map(b => b.dir)).size, 3);
      assert.ok(bolts.every(b => b.pierce > 0 && b.radius < 4 && b.inst.sockets.every(g => !g?.def.caparisonOutrider)));
    }
    step(w,2.4,.04);
    assert.equal(calls, atRelease, 'falling arrows must never call another gunner');
    w.projectiles = [];
  }
  check('Arrowfall can call one three-bolt piercing volley at cast completion and storm impacts never reroll it',
    calls > 0 && calls < 24 && victim.life < victim.maxLife());
}

// ===========================================================================
// 16. DEEP POLISH: LIFECYCLE, SADDLE-TREE STATS, MULTI-TIER, FOOTPRINT & SHOWCASE
// ===========================================================================
{
  // (a) Showcase setups & official green probe roster registration
  check('Salvo showcase supplies a live melee attacker', SHOWCASE_SETUPS.parthian_salvo.foe?.id === 'zombie');
  for (const id of ['couched_lancetilt', 'peytral_cleave', 'cantle_vault'] as const) {
    check(`SkillShowcase stages '${id}' from horseback via bridled_destrier prep`,
      SHOWCASE_SETUPS[id]?.prep?.skill === 'bridled_destrier');
  }
  check('probe_caparisons.ts registered in greenProbes() official roster',
    greenProbes().some(p => p.probe === 'probe_caparisons.ts'));

  // (b) Saddle-tree modifiers (riveted_peytral + lancers_stirrup_brace) & violent death Bail-Out Ward
  {
    const w = makeArena(9500);
    w.player.pos = vec(500, 500);
    const courserInst = makeSkillInstance(SKILLS.bridled_destrier, 12, 2);
    courserInst.treeNodes = ['cataphract_barding', 'riveted_peytral', 'lancers_stirrup_brace'];
    w.player.skills = [courserInst];
    // Preview while unmounted reflects riveted_peytral (+16% on top of 46% cataphract = 62%):
    const unmountedPrev = previewSkill(w.player, courserInst);
    check('Unmounted previewSkill reflects Cataphract + Riveted Peytral barding share (62%)',
      unmountedPrev.rows.some(r => r.key === 'caparisonBarding' && r.value === '62%'));

    w.executeSkill(w.player, courserInst, vec(500, 500));
    awaitRide(w);
    w.update(0.02);
    const steed = w.steeredCaparisonSteed(w.player)!;
    assert.ok(Math.abs(w.player.sheet.get('bardingIntercept') - 0.16) < 1e-6);
    assert.ok(Math.abs(w.player.sheet.get('stirrupPoise') - 0.35) < 1e-6);

    const riderLife0 = w.player.life;
    const steedLife0 = steed.lifespan;
    landLifeDamage(w.player, 100);
    check('Mounted saddle-tree Riveted Peytral raises live barding interception to 62%',
      steed.lifespan < steedLife0 && Math.abs((riderLife0 - w.player.life) - 38) < 0.5,
      `steedLost=${(steedLife0 - steed.lifespan).toFixed(1)}, riderLost=${(riderLife0 - w.player.life).toFixed(1)}`);

    // Violent steed death reads tree-node stirrupPoise BEFORE mountUnlink strips caparison_saddle:
    w.player.ward = 0;
    w.kill(steed, false);
    w.update(0.05);
    check("Violent steed death grants Bail-Out Ward from steed-tree Lancer's Stirrup-Brace & clears saddle source",
      w.player.ward > 15 && w.player.sheet.get('bardingIntercept') === 0 && w.player.sheet.get('stirrupPoise') === 0,
      `ward=${w.player.ward.toFixed(1)}`);
  }

  // Gyroscopic Stirrups change the authoritative shove and grapple mass only during the strike.
  {
    const w = makeArena(9510), p = w.player;
    const punch = makeSkillInstance(SKILLS.cleave,1,1);
    punch.sockets[0]={def:SUPPORTS.gilded_stirrups,level:1};
    p.skills=[punch];
    const mass = p.effectiveWeight();
    assert.ok(w.useSkill(p,punch,vec(p.pos.x+50,p.pos.y)));
    check('Gyroscopic Stirrups double windup mass', Math.abs(p.effectiveWeight()-mass*2)<.001);
    step(w,1);
    check('Releasing the strike restores normal mass', Math.abs(p.effectiveWeight()-mass)<.001);
  }

  // (d) Silent unlearn / bar-swap never triggers violent mountUnhorse daze
  {
    const w = makeArena(9520);
    w.player.pos = vec(500, 500);
    const howdahInst = makeSkillInstance(SKILLS.brass_howdah, 12, 2);
    howdahInst.sockets[0] = { def: SUPPORTS.howdah_pulpit, level: 3 };
    w.player.skills = [howdahInst];
    w.executeSkill(w.player, howdahInst, vec(500, 500));
    w.update(0.02);
    assert.ok(w.player.mountId !== undefined);
    // Unequip brass_howdah from skill bar -> updateMinionMeta silently unmakes steed + dorsal outrider!
    w.player.skills = [];
    step(w, 0.5);
    check('Unequipping steed skill from hotbar silently dismounts rider & unmakes dorsal outrider without unhorsed daze',
      w.player.mountId === undefined
      && !w.player.statuses.some(s => s.id === 'unhorsed')
      && !w.actors.some(a => !a.dead && (a.defId === 'cinder_howdah' || a.defId === 'caparison_arbalist')));
  }

  // (e) landPartyAt + Multi-Tier Story Sovereignty (tier 1 vs tier 0) + Cryo-Boiler Condenser
  {
    const w = makeArena(9530);
    w.player.pos = vec(500, 500);
    const howdahInst = makeSkillInstance(SKILLS.brass_howdah, 12, 2);
    howdahInst.treeNodes = ['cryo_boiler_condenser'];
    howdahInst.sockets[0] = { def: SUPPORTS.howdah_pulpit, level: 2 };
    w.player.skills = [howdahInst];

    const prev = previewSkill(w.player, howdahInst);
    check('Cryo-Boiler Condenser updates previewSkill row to Cryo-condenser nova',
      prev.rows.some(r => r.key === 'caparisonJaw' && r.label === 'Cryo-condenser nova'));

    w.executeSkill(w.player, howdahInst, vec(500, 500));
    w.update(0.02);
    w.landPartyAt(vec(640, 620), { tier: 1 });
    const howdah = w.steeredCaparisonSteed(w.player)!;
    const outrider = w.actors.find(a => !a.dead && a.defId === 'caparison_arbalist')!;
    check('landPartyAt keeps ridden steed un-scattered at party landing & syncs tier=1 across steed, rider & outrider',
      Math.hypot(howdah.pos.x - 640, howdah.pos.y - 620) < 1
      && howdah.tier === 1 && w.player.tier === 1 && outrider.tier === 1);

    const groundFoe = spawnDummy(w, 690, 620);
    groundFoe.tier = 0; // different story!
    const upperFoe = spawnDummy(w, 690, 620);
    upperFoe.tier = 1;  // same story!
    const gHp0 = groundFoe.life;
    const uHp0 = upperFoe.life;
    howdah.caparisonSteed!.jawAt = w.time;
    w.update(0.05);
    check('Cryo-Boiler Nova enforces sameStory(tier) & inflicts Chill instead of Burn with frost flash',
      groundFoe.life === gHp0
      && upperFoe.life < uHp0
      && upperFoe.statuses.some(s => s.id === 'chill')
      && !upperFoe.statuses.some(s => s.id === 'burn')
      && w.flashes.some(f => f.color === '#7ed4ff'));
  }

  // (f) Outrider's Bridle preview rows & Howdah southern door/currency ground-footprint reach
  {
    const w = makeArena(9540);
    w.player.pos = vec(500, 500);
    const fb = makeSkillInstance(SKILLS.fireball, 10, 2);
    check("Bridle is reserved for a revivable bond", !supportFitsInst(SUPPORTS.outrider_reins,fb)
      && supportFitsInst(SUPPORTS.outrider_reins,makeSkillInstance(SKILLS.tame_beast)));

    const howdahInst = makeSkillInstance(SKILLS.brass_howdah, 12, 2);
    w.player.skills = [howdahInst];
    w.executeSkill(w.player, howdahInst, vec(500, 500));
    w.update(0.02);
    const howdah = w.steeredCaparisonSteed(w.player)!;
    howdah.pos = vec(500, 500);
    w.update(0.02);
    // Rider is at y = 482 (lifted -18px), while a southern dwell door stands at y = 548 (touching Howdah's r=28 hull!)
    w.doodads.push({
      pos: vec(500, 548), radius: 20, kind: 'wooden_door',
      door: { id: 'south_gate', open: false, broken: false, mode: 'dwell', dwell: 0.15 },
    });
    // Also drop essence under the Howdah's southern tread at y = 526 (44px from lifted rider, 26px from Howdah center):
    const essId = Object.keys(ESSENCES)[0] as keyof typeof ESSENCES;
    const ess0 = w.localSeat.meta.essences[essId] ?? 0;
    w.drops.push({ pos: vec(500, 526), item: { kind: 'essence', essence: essId, count: 3 }, bob: 0, tier: 0 });
    step(w, 0.25);
    const doorOpen = w.doodads.find(d => d.door?.id === 'south_gate')?.door?.open === true;
    const essAfter = w.localSeat.meta.essences[essId] ?? 0;
    check('Howdah ground footprint opens southern dwell doors & vacuums currency under treads despite -18px saddle lift',
      doorOpen && essAfter === ess0 + 3, `doorOpen=${doorOpen}, ess=${ess0}->${essAfter}`);
  }
}

console.log(`\nALL ${passed}/${passed} CAPARISON PROBE CHECKS PASSED!`);
