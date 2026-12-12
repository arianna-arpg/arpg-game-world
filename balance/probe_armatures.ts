// Puppet deployment, spatial cast ownership, string control, co-op and specialization regressions.
import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { ARMATURE_TREES } from '../src/data/armatureTrees';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { ITEM_AFFIXES } from '../src/data/itemaffixes';
import { COMBO_RULES } from '../src/data/combos';
import { UNIQUES } from '../src/data/uniques';
import { validateContent } from '../src/data/validate';
import { mechanicTopic } from '../src/meta/mechanics';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { compatCensus, makeProbeSession, probePair } from '../src/sim/compat';
import {
  instanceArmature, instanceCastCycle, instanceChannel, instanceChargeCost,
  instanceDelivery, instanceEffects, makeSkillInstance, supportFitsInst,
} from '../src/engine/skills';
import { previewSkill } from '../src/engine/skillPreview';
import { forgeItem } from '../src/engine/itemgen';
import { mod, STAT_DEFS } from '../src/engine/stats';
import { comboStat } from '../src/engine/sequence';
import { GridWalkField } from '../src/world/gridWalk';
import { spanInDisk, spanPoint } from '../src/engine/puppetStrings';
import { dist, vec } from '../src/core/math';
import { rebuildSkill, serializeCharacter } from '../src/meta/character';
import { applySeatMeta, applySnapshot, serializeSeatMeta, serializeSnapshot } from '../src/net/snapshot';
import { PASSIVE_STAT_SYMBOLS, PASSIVE_TAG_SYMBOLS } from '../src/data/passiveNodeSymbols';

const ARMATURE_ARTS = [
  'iron_guignol', 'porcelain_manikin', 'voltaic_caryatid',
  'reel_the_strings', 'crux_pirouette', 'curtain_transposition',
] as const;

const ARMATURE_SUPPORTS = [
  'gilded_crux', 'twin_strings', 'razor_catenary',
  'long_skein', 'ventriloquist_rig', 'quicksilver_joints',
] as const;

const ARMATURE_STATS = [
  'armatureGain', 'armatureMaxCount', 'armatureRange', 'catenaryDamage', 'armatureOrigin',
] as const;

let passed = 0;
function check(label: string, cond: unknown, detail = '') {
  assert.ok(cond, `${label}${detail ? ` — ${detail}` : ''}`);
  passed++;
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

const canonical = (x: unknown): string =>
  JSON.stringify(x, (_k, v) => Array.isArray(v) ? [...v].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) : v);

function makeArena(seed = 20261130) {
  seedGlobalRandom(seed);
  const w = makeSimWorld('sorcerer', seed);
  w.devIgnoreSkillAttributes = true;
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

function step(w: ReturnType<typeof makeSimWorld>, seconds: number, dt = 0.05) {
  const ticks = Math.ceil(seconds / dt);
  for (let i = 0; i < ticks; i++) w.update(dt);
}

function spawnFoe(w: ReturnType<typeof makeSimWorld>, dx: number, dy = 0, hpOverride = 5000) {
  const foe = w.createMonster('zombie', 5, 'enemy');
  foe.skills = [];
  foe.pos.x = w.player.pos.x + dx;
  foe.pos.y = w.player.pos.y + dy;
  foe.sheet.setSource('qa_foe', [
    mod('moveSpeed', 'override', 0),
    mod('lifeRegen', 'override', 0),
    mod('evasion', 'override', 0),
    mod('blockChance', 'override', 0),
    mod('life', 'override', hpOverride),
  ]);
  foe.fillResources();
  w.actors.push(foe);
  return foe;
}

// 1. Boot Content Validation, Banner, Codex, Passive Symbols, Affixes, Combo & Uniques
{
  validateContent();
  check('validateContent() passes cleanly with all Armature arts, trees, inscriptions, affixes & uniques', true);

  for (const id of ARMATURE_ARTS) {
    check(`Art '${id}' registered with 'armature' tag and specialization tree`,
      Boolean(SKILLS[id] && SKILLS[id].tags.includes('armature') && SKILLS[id].tree === ARMATURE_TREES[id]));
  }
  for (const id of ARMATURE_SUPPORTS) {
    check(`Inscription '${id}' registered in SUPPORTS`, Boolean(SUPPORTS[id]));
  }
  for (const st of ARMATURE_STATS) {
    check(`Stat '${st}' registered in STAT_DEFS & PASSIVE_STAT_SYMBOLS`,
      Boolean(STAT_DEFS[st] && PASSIVE_STAT_SYMBOLS[st] && mechanicTopic('stat/' + st)));
  }
  check(`Tag 'armature' registered in PASSIVE_TAG_SYMBOLS`, Boolean(PASSIVE_TAG_SYMBOLS['armature']));

  const banner = MEMORY_BANNERS.find(b => b.id === 'strings_of_the_armature');
  check('Memory Banner strings_of_the_armature registered with all 6 Armature arts & 6 Armature inscriptions',
    Boolean(banner
      && ARMATURE_ARTS.every(id => banner.featured.some(f => f.kind === 'skill' && f.id === id))
      && ARMATURE_SUPPORTS.every(id => banner.featured.some(f => f.kind === 'support' && f.id === id))));

  const topic = mechanicTopic('rule/boneArmature');
  check('Codex topic rule/boneArmature resolves with related Armature stats',
    Boolean(topic && topic.title.includes('Bone armatures') && topic.related.includes('stat/armatureGain')));

  const affixIds = Object.keys(ITEM_AFFIXES);
  check('Gear & Reliquary affixes dmg_armature, relic_dmg_armature, armature_rigging, armature_catenary registered',
    affixIds.some(k => k.startsWith('dmg_armature'))
    && affixIds.some(k => k.startsWith('relic_dmg_armature'))
    && affixIds.some(k => k.startsWith('armature_rigging'))
    && affixIds.some(k => k.startsWith('armature_catenary')));

  check('Combo rule pas_de_deux registered', Boolean(COMBO_RULES['pas_de_deux']));
  const u1 = forgeItem({ uniqueId: 'dramaturges_crux_grips', ilvl: 20 });
  const u2 = forgeItem({ uniqueId: 'visage_of_the_porcelain_troupe', ilvl: 20 });
  check('Uniques dramaturges_crux_grips and visage_of_the_porcelain_troupe forge cleanly',
    Boolean(UNIQUES['dramaturges_crux_grips'] && UNIQUES['visage_of_the_porcelain_troupe'] && u1 && u2));
}

// 2. Deploy Arrival Slam, Live Catenary Tether & Wire-Shear, Re-Press Glide-Sweep & Twin-Crux Rotation
{
  const w = makeArena(3001);
  const guignolInst = makeSkillInstance(SKILLS.iron_guignol, 10, 3);
  w.player.skills[0] = guignolInst;

  const arrivalFoe = spawnFoe(w, 220, 0);
  const wireFoe = spawnFoe(w, 110, 0);
  const transitFoe = spawnFoe(w, 220, 100);
  const glideEndFoe = spawnFoe(w, 220, 200);
  const offPath = spawnFoe(w, 255, 200);

  const ok1 = w.executeSkill(w.player, guignolInst, vec(w.player.pos.x + 220, w.player.pos.y));
  check('Iron Guignol deploys and Arrival Slam damages target at placement point',
    ok1 && arrivalFoe.life < arrivalFoe.maxLife(),
    `arrivalFoe hp=${arrivalFoe.life.toFixed(1)}/${arrivalFoe.maxLife()}`);

  const armActors = w.actors.filter(a => !a.dead && a.sourceSkillId === 'iron_guignol');
  const armId = armActors[0]?.id;
  const hasTether = w.tethers.some(t => (t.a === w.player && t.b === armActors[0]) || (t.b === w.player && t.a === armActors[0]));
  check('Deployed Armature spawns untargetable construct linked by live Catenary Tether',
    armActors.length === 1 && armActors[0].untargetable && hasTether);

  // Step 0.8s so Catenary Wire-Shear cuts wireFoe standing directly on the line between player and Guignol
  step(w, 0.8);
  check('The idle puppet string deals no damage',
    wireFoe.life === wireFoe.maxLife(),
    `wireFoe hp=${wireFoe.life.toFixed(1)}/${wireFoe.maxLife()}`);

  // Re-press while at 1/1 capacity: glides SAME actor across transitFoe onto glideEndFoe!
  const ok2 = w.executeSkill(w.player, guignolInst, vec(w.player.pos.x + 220, w.player.pos.y + 200));
  step(w, 0.3);
  const armAfter = w.actors.filter(a => !a.dead && a.sourceSkillId === 'iron_guignol');
  check('Re-pressing Iron Guignol at capacity preserves the existing actor and glides it to new mark',
    ok2 && armAfter.length === 1 && armAfter[0].id === armId && dist(armAfter[0].pos, vec(w.player.pos.x + 220, w.player.pos.y + 200)) < 20);
  check('Armature glide-sweep carves enemies along the transit corridor without a second arrival slam',
    transitFoe.life < transitFoe.maxLife() && glideEndFoe.life < glideEndFoe.maxLife() && offPath.life === offPath.maxLife(),
    `transit=${transitFoe.life.toFixed(1)}, end=${glideEndFoe.life.toFixed(1)}`);

  // Two Guignols form an ordered chain once the second has been placed.
  guignolInst.sockets[0] = { def: SUPPORTS.twin_strings, level: 5 };
  w.executeSkill(w.player, guignolInst, vec(w.player.pos.x - 180, w.player.pos.y));
  const twinList = w.actors.filter(a => !a.dead && a.sourceSkillId === 'iron_guignol');
  check('Twin-Crux Rigging raises active Armature capacity to 2 simultaneous figures', twinList.length === 2);

  const firstId = twinList[0].id;
  const secondId = twinList[1].id;
  w.executeSkill(w.player, guignolInst, vec(w.player.pos.x, w.player.pos.y - 160));
  step(w, 0.25);
  w.executeSkill(w.player, guignolInst, vec(w.player.pos.x, w.player.pos.y + 160));
  step(w, 0.25);
  const p1 = w.actors.find(a => a.id === firstId)!;
  const p2 = w.actors.find(a => a.id === secondId)!;
  check('Successive recasts move the same head forward and the tail into its previous square',
    dist(p1.pos, vec(w.player.pos.x, w.player.pos.y + 160)) < 25
    && dist(p2.pos, vec(w.player.pos.x, w.player.pos.y - 160)) < 25);
}

// Puppets redirect the player's paid delivery and carry its original targeting and sockets.
{
  const w = makeArena(3003), p = w.player;
  const at = (x: number, y = 0) => vec(p.pos.x + x, p.pos.y + y);
  const iron = makeSkillInstance(SKILLS.iron_guignol), doll = makeSkillInstance(SKILLS.porcelain_manikin, 1, 2);
  p.skills[0] = iron; p.skills[1] = doll;
  doll.sockets[0] = { def: SUPPORTS.twin_strings, level: 1 };
  w.executeSkill(p, iron, at(180)); w.executeSkill(p, doll, at(-180)); w.executeSkill(p, doll, at(-180, 120));
  const near = spawnFoe(w, 18), far = spawnFoe(w, 198);
  w.executeSkill(p, makeSkillInstance(SKILLS.one_two), at(-250));
  check('One-Two jabs only from the Guignol and chooses the foe near its fist', far.life < far.maxLife() && near.life === near.maxLife() && p.charges.get('fury') === 1);
  w.executeSkill(p, makeSkillInstance(SKILLS.firebolt), at(250));
  check('Firebolt leaves one Manikin, once, with player hit ownership', w.projectiles.length === 1 && w.projectiles[0].caster === p && dist(w.projectiles[0].origin, at(-180)) < 2
    && w.actors.filter(a => !a.dead && a.sourceSkillId === 'porcelain_manikin').length === 1);
  const second = w.actors.find(a => !a.dead && a.sourceSkillId === 'porcelain_manikin')!;
  const prey = spawnFoe(w, -155, 120), life = prey.life; step(w, 1.4);
  check('The waiting Manikin has no ambient pulse', prey.life === life);
  const nearHP = near.life;
  w.executeSkill(p, makeSkillInstance(SKILLS.frost_nova), near.pos);
  check('The remaining Manikin casts the nova and breaks', second.dead && prey.life < life && near.life === nearHP);
  w.useMetaSkill(p, iron, at(0)); step(w, .1);
  check('Cut the Strings dismisses the iron troupe', !w.actors.some(a => !a.dead && a.sourceSkillId === 'iron_guignol'));
}

// Moving attacks use the puppet's body, while the player owns the cast and its damage.
{
  const w = makeArena(3030), p = w.player, start = { ...p.pos };
  const at = (x: number, y = 0) => vec(start.x + x, start.y + y);
  const iron = makeSkillInstance(SKILLS.iron_guignol), doll = makeSkillInstance(SKILLS.porcelain_manikin);
  p.skills = [iron, doll];
  w.executeSkill(p, iron, at(180));
  const ironBody = w.actors.find(a => a.sourceSkillId === iron.def.id)!;
  const far = spawnFoe(w, 260), life = far.life;
  w.executeSkill(p, makeSkillInstance(SKILLS.panther_pounce), at(-160));
  check('Panther Pounce launches the Guignol and leaves the player grounded', ironBody.leap && !p.leap);
  step(w, .55);
  check('The Guignol lands its attack on its nearest foe', far.life < life && dist(p.pos, start) < 1 && dist(ironBody.pos, at(260)) < 25);
  w.executeSkill(p, doll, at(-160));
  const porcelain = w.actors.find(a => a.sourceSkillId === doll.def.id)!;
  w.executeSkill(p, makeSkillInstance(SKILLS.warp), at(-260));
  check('A delayed Warp travels with the porcelain vessel', w.pendingBlinks.some(b => b.actor === porcelain) && !porcelain.dead);
  step(w, 1.1);
  check('The spent vessel breaks after arrival and leaves its caster in place', porcelain.dead && dist(p.pos, start) < 1);
}

{
  const w = makeArena(3031), p = w.player, start = { ...p.pos }, aim = vec(start.x + 300, start.y);
  const doll = makeSkillInstance(SKILLS.porcelain_manikin, 1, 2), channel = makeSkillInstance(SKILLS.inferno);
  doll.sockets[0] = { def: SUPPORTS.twin_strings, level: 1 };
  p.skills = [channel, doll];
  w.executeSkill(p, doll, vec(start.x + 140, start.y));
  w.executeSkill(p, doll, vec(start.x - 140, start.y));
  p.useLock = 0; assert.ok(w.useSkill(p, channel, aim, true));
  const origins: number[] = [];
  for (let i = 0; i < 32; i++) {
    w.applyInputs(new Map([[w.localSeat.id, { dx: 0, dy: 0, aim, edge: [], held: [true] }]]), .02);
    w.update(.02);
    for (const shot of w.projectiles) origins.push(shot.origin.x);
  }
  check('Held Inferno keeps one Manikin origin for every pulse and spends only one vessel',
    origins.length > 3 && origins.every(x => Math.abs(x - start.x - 140) < 2)
    && w.actors.filter(a => a.sourceSkillId === doll.def.id && !a.dead).length === 1);
}

// One paid spin reaches every puppet. Curtain releases successive ring positions clockwise.
{
  const w = makeArena(3032), p = w.player, base = { ...p.pos };
  const at = (x: number, y = 0) => vec(base.x + x, base.y + y);
  const iron = makeSkillInstance(SKILLS.iron_guignol), doll = makeSkillInstance(SKILLS.porcelain_manikin, 1, 1);
  doll.sockets[0] = { def: SUPPORTS.twin_strings, level: 1 };
  p.skills = [iron, doll];
  w.executeSkill(p, iron, at(150));
  w.executeSkill(p, doll, at(-130, 70)); w.executeSkill(p, doll, at(-130, -70));
  const bodies = w.actors.filter(a => a.owner === p && a.construct);
  const foes = bodies.map(body => spawnFoe(w, body.pos.x - base.x + 7, body.pos.y - base.y));
  const playerFoe = spawnFoe(w, 16);
  w.executeSkill(p, makeSkillInstance(SKILLS.crux_pirouette), base);
  check('Crux reaches every puppet, consumes each Manikin and spares the target at player feet',
    bodies.length === 3 && foes.every(f => f.life < f.maxLife()) && playerFoe.life === playerFoe.maxLife()
    && bodies.every(b => b.dead === (b.sourceSkillId === doll.def.id)));
  const bulb = makeSkillInstance(SKILLS.rootstock_bulb); p.skills.push(bulb);
  w.executeSkill(p, bulb, at(-150));
  w.executeSkill(p, makeSkillInstance(SKILLS.curtain_transposition), base);
  step(w, .4, .01);
  const ring = w.actors.filter(a => a.construct && a.owner === p && !a.dead).sort((a, b) => a.pos.y - b.pos.y);
  assert.equal(ring.length, 2);
  check('Curtain gathers the Guignol and an independently placed Rootstock', ring.every(a => dist(base, a.pos) < 45));
  step(w, .52, .01);
  check('The north construct departs while the next clockwise position still holds', dist(base, ring[0].pos) > 51 && dist(base, ring[1].pos) < 40);
}

// 6. Selecting one vessel redirects the paid cast and the other vessel’s repeat.
{
  const w = makeArena(3005);
  const px = w.player.pos.x, py = w.player.pos.y;
  const manikinInst = makeSkillInstance(SKILLS.porcelain_manikin, 10, 3);
  const novaInst = makeSkillInstance(SKILLS.frost_nova, 10, 3);
  novaInst.sockets[0] = { def: SUPPORTS.ventriloquist_rig, level: 5 };
  w.player.skills[0] = manikinInst;
  w.player.skills[1] = novaInst;

  w.executeSkill(w.player, manikinInst, vec(px + 200, py));
  manikinInst.sockets[0] = { def: SUPPORTS.twin_strings, level: 1 };
  w.executeSkill(w.player, manikinInst, vec(px + 190, py + 80));
  const dolls = w.actors.filter(a => !a.dead && a.owner === w.player && a.sourceSkillId === 'porcelain_manikin');
  const nearPlayerFoe = spawnFoe(w, 35, 0);
  const nearManikinFoe = spawnFoe(w, 245, 0);

  w.executeSkill(w.player, novaInst, dolls[0].pos);
  const firstDamage = nearManikinFoe.maxLife() - nearManikinFoe.life; step(w, .18);
  check('The selected Manikin survives and its partner repeats the spell at the selected body', !dolls[0].dead && dolls[1].dead && firstDamage > 0 && nearManikinFoe.maxLife() - nearManikinFoe.life > firstDamage);
  check("Ventriloquist's Rig originates Frost Nova directly out of Porcelain Manikin (hitting distant foe, not player feet)",
    nearManikinFoe.life < nearManikinFoe.maxLife() && nearPlayerFoe.life === nearPlayerFoe.maxLife());
}

// The same physical cords carry voltage, bow under the cursor, and retain their charged sections.
{
  const w = makeArena(3006), p = w.player, base = { ...p.pos }, at = (x: number, y = 0) => vec(base.x + x, base.y + y);
  p.sheet.setSource('combo_test', [mod(comboStat('pas_de_deux'), 'flat', 1)]);
  const iron = makeSkillInstance(SKILLS.iron_guignol), cast = (id: string, point = at(200)) => w.executeSkill(p, makeSkillInstance(SKILLS[id]), point);
  p.skills[1] = iron; w.executeSkill(p, iron, at(200)); const puppet = w.actors.find(a => a.sourceSkillId === 'iron_guignol')!;
  const wireFoe = spawnFoe(w, 150), near = spawnFoe(w, 32, 14);
  cast('voltaic_caryatid'); const before = wireFoe.life;
  step(w, .08, .01); assert.equal(wireFoe.life, before); step(w, .24, .01);
  check('A traveling volt hits along the remote cord after the near enemy is tethered', wireFoe.life < before && near.life < near.maxLife());
  check('Pas de Deux reads the two distinct Armature casts', p.buffs.has('taut_strings'));
  const cord = w.tethers.find(t => t.b === puppet)!;
  const reel = makeSkillInstance(SKILLS.reel_the_strings); p.skills[0] = reel;
  check('Quicksilver requires an Art with a movable subject', !supportFitsInst(SUPPORTS.quicksilver_joints, reel));
  p.useLock = 0; p.casting = null;
  assert.ok(w.useSkill(p, reel, at(100, 100), true));
  for (let i = 0; i < 25; i++) {
    w.applyInputs(new Map([[w.localSeat.id, { dx: 0, dy: 0, aim: at(100, 100), edge: [], held: [true] }]]), .02); w.update(.02);
  }
  check('Reel bends the puppet cord toward the held cursor within its displacement limit', cord.bend && cord.bend.y > base.y + 12 && cord.bend.y <= base.y + 49);
  const bentSnapshot = serializeSnapshot(w, 1), bendY = cord.bend!.y;
  w.applyInputs(new Map([[w.localSeat.id, { dx: 0, dy: 0, aim: at(0), edge: [], held: [] }]]), .02); step(w, 1);
  const edge = spawnFoe(w, 175), outside = spawnFoe(w, 65);
  cast('crux_pirouette'); const edgeHP = edge.life, outsideHP = outside.life; step(w, 1.3);
  check('Only the segment of cosmetic cord inside the puppet spin keeps cutting', edge.life < edgeHP && outside.life === outsideHP);
  const floor = new GridWalkField(1800, 1300, 24); floor.fillRegion(0, 0, 1799, 1299, 'ground');
  floor.fillDisc(1100, 900, 36, 'wall'); w.walk = floor;
  cast('curtain_transposition'); step(w, .35);
  check('Curtain gathers the puppet and preserves the caster and terrain', dist(p.pos, base) < 1 && dist(p.pos, puppet.pos) < 52 && w.walk === floor);
  step(w, .9); check('Curtain pushes the construct out after its gathering beat', dist(p.pos, puppet.pos) > 90);
  const peer = makeArena(); applySnapshot(peer, bentSnapshot);
  check('Co-op receives the same bent wire', peer.remoteSkillTethers?.some(t => t.bend && t.bend.y === bendY));

}

// Exercise real cultivar and network producers in one channel, including a sprung bend's own contacts.
{
  const w = makeArena(3007), p = w.player, at = (x: number, y = 0) => vec(p.pos.x + x, p.pos.y + y);
  const bulb = makeSkillInstance(SKILLS.rootstock_bulb, 1, 1), briar = makeSkillInstance(SKILLS.espalier_briar);
  const totem = makeSkillInstance(SKILLS.flame_totem, 1, 1), reel = makeSkillInstance(SKILLS.reel_the_strings);
  bulb.sockets[0] = { def: SUPPORTS.runner_rhizome, level: 1 };
  totem.sockets[0] = { def: SUPPORTS.tripwire_web, level: 1 };
  p.skills = [reel, bulb, briar, totem];
  w.executeSkill(p, bulb, at(90)); w.executeSkill(p, briar, at(130, 40));
  p.sheet.setSource('extra_devices', [mod('constructMaxCount', 'flat', 1)]);
  w.executeSkill(p, totem, at(-110, -50)); w.executeSkill(p, totem, at(-90, 55)); step(w, 3);
  const plant = w.activeCultivarsOf(p, 0, 'rootstock_bulb')[0];
  const vine = w.tethers.find(t => t.visual === 'espalier_briar'), network = w.tethers.find(t => t.link === 'network');
  assert.ok(vine && network && plant.garden?.runners.length);
  p.casting = null; p.useLock = 0;
  const aim = at(5, -110); w.useSkill(p, reel, aim, true);
  for (let i = 0; i < 24; i++) {
    w.applyInputs(new Map([[w.localSeat.id, { dx: 0, dy: 0, aim, held: [true], edge: [] }]]), .02);
    w.update(.02);
  }
  check('Reel steers an Espalier attachment, a totem tripwire and a live Creeping Stolon', vine.bend && network.bend && plant.garden!.runners.every(r => r.bend));
  const tip = spawnFoe(w, 0, -75);
  for (let i = 0; i < 24; i++) {
    w.applyInputs(new Map([[w.localSeat.id, { dx: 0, dy: 0, aim, held: [true], edge: [] }]]), .02);
    w.update(.02);
  }
  check('The hand-grown whip makes live contact along its cursor path', tip.life < tip.maxLife());
  const ranges = spanInDisk(vec(0, 0), vec(100, 0), undefined, vec(50, 0), 10);
  assert.equal(spanPoint(vec(0, 0), vec(200, 0), undefined, ranges[0][0]).x, 80);
  assert.equal(spanPoint(vec(0, 0), vec(200, 0), undefined, ranges.at(-1)![1]).x, 120);
}

// 8. Global armatureGain Non-Double-Dip Law
{
  function measureRelayDamage(globalBonus: number, socketBonus: boolean): number {
    const w = makeArena(3008);
    if (globalBonus > 0) {
      w.player.sheet.setSource('global_arm', [mod('armatureGain', 'increased', globalBonus)]);
    }
    const gInst = makeSkillInstance(SKILLS.iron_guignol, 1, 3);
    if (socketBonus) gInst.sockets[0] = { def: SUPPORTS.gilded_crux, level: 1 };
    const foe=spawnFoe(w,260,0,10000);
    seedGlobalRandom(9999);
    w.executeSkill(w.player,gInst,foe.pos);
    return foe.maxLife() - foe.life;
  }
  const baseDmg = measureRelayDamage(0, false);
  const global50Dmg = measureRelayDamage(0.5, false);
  const bothDmg = measureRelayDamage(0.5, true);
  const ratioGlobal = global50Dmg / baseDmg;
  check('Global armatureGain (+50%) applies 1.5x once without double-dipping (not 2.25x)',
    Math.abs(ratioGlobal - 1.5) < 0.04, `ratio=${ratioGlobal.toFixed(3)}`);
  check('Gilded Eyelet leaves base puppet projection damage intact',
    Math.abs(bothDmg - global50Dmg) < .001, `both=${bothDmg.toFixed(1)} vs global50=${global50Dmg.toFixed(1)}`);
}

// Placement, slack and hooks are spatial effects. Exercise them with moving endpoints.
{
  const w = makeArena(3042), p = w.player, base = { ...p.pos };
  const at = (x: number, y = 0) => vec(base.x+x, base.y+y);
  const totem = makeSkillInstance(SKILLS.flame_totem, 1, 5);
  for (const [i, id] of ['transient_inferno','razor_catenary','long_skein','gilded_crux'].entries()) {
    check(id + ' fits the fire-bond totem', supportFitsInst(SUPPORTS[id],totem));
    totem.sockets[i] = { def: SUPPORTS[id], level: 1 };
  }
  p.skills[0] = totem; w.executeSkill(p,totem,at(150)); step(w,.2);
  const band = w.tethers.find(t => t.visual === 'transient_inferno')!;
  const firePost = w.actors.find(a => a.owner === p && a.summonInst === totem)!;
  firePost.construct!.castInst = undefined; firePost.casting = null;
  const mid = spanPoint(band.a.pos,band.b.pos,undefined,.5);
  const hookCount = Math.min(6,Math.max(1,Math.round(dist(band.a.pos,band.b.pos)/42)));
  const hook = spanPoint(band.a.pos,band.b.pos,undefined,.5/hookCount);
  const foe = spawnFoe(w,hook.x-base.x,hook.y-base.y);
  step(w,.15);
  check('A fire-bond barb hooks a crossing foe', foe.statuses.some(s=>s.id==='barb_caught'));
  const beforeReconnect = { age: band.visualAge, tick: band.tickTimer, a: band.a };
  const rigApi = w as unknown as { addTether: (a: typeof p, b: typeof p, spec: NonNullable<typeof SUPPORTS.transient_inferno.tether>, inst: typeof totem, owner: typeof p) => void };
  rigApi.addTether(band.b, band.a, SUPPORTS.transient_inferno.tether!, totem, p);
  check('Reconnecting a rigged fire bond keeps its hook, orientation and damage cadence',
    w.tethers.find(t => t.visual === 'transient_inferno') === band && band.a === beforeReconnect.a
    && band.ax === band.a.pos.x && band.bx === band.b.pos.x
    && band.visualAge === beforeReconnect.age && band.tickTimer === beforeReconnect.tick);
  foe.pos.y += 20; const heldLife=foe.life; step(w,.62);
  check('Caught enemies keep receiving fire bond damage off the original line',foe.life<heldLife);
  const hp=foe.life; foe.pos.y+=75; step(w,.035,.01);
  check('Forcing a hooked enemy away deals the physical tear immediately',foe.life<hp);
  const returning = spawnFoe(w, hook.x-base.x, hook.y-base.y);
  step(w,.25);
  check('A torn barb is dormant during regrowth', !returning.statuses.some(s=>s.id==='barb_caught'));
  step(w,1.85);
  check('A regrown barb can catch another enemy', returning.statuses.some(s=>s.id==='barb_caught'));
  const oldFoe=spawnFoe(w,mid.x-base.x,mid.y-base.y);
  p.pos = at(0,120); step(w,.2);
  const oldHp=oldFoe.life; step(w,.62);
  check('Slack carries the fire bond at its old position',oldFoe.life<oldHp);
  // Slack unwinds; wait until the sampled span has expired.
  step(w,1.35); const fadedHp=oldFoe.life; step(w,.55);
  check('Expired slack stops applying the original contact damage',oldFoe.life===fadedHp,JSON.stringify({before:fadedHp,after:oldFoe.life,pos:oldFoe.pos,a:band.a.pos,b:band.b.pos,bend:band.bend,status:oldFoe.statuses.map(s=>s.id),radius:oldFoe.radius}));
  // A second end at the old position gives the walker a stationary cord to cross.
  const web = makeSkillInstance(SKILLS.leyline_web,1,1);
  web.sockets[0]={def:SUPPORTS.gilded_crux,level:1}; p.skills[1]=web;
  w.executeSkill(p,web,at(-55,70)); w.executeSkill(p,web,at(55,70)); step(w,.12);
  p.pos=at(0,35); step(w,.04);
  const pinned=w.tethers.find(t=>t.inst===web && t.bend);
  check('Crossing a stationary web pins its bend at the crossing point',pinned?.bend && Math.abs(pinned.bend.y-at(0,70).y)<3);
  const originalPin = { ...pinned!.bend! };
  p.pos=at(35,35); step(w,.35); p.pos=at(35,95); step(w,.04);
  check('A second crossing moves the existing eyelet',dist(originalPin,pinned!.bend!)>20);
  const packet = serializeSnapshot(w, 3);
  check('The peer snapshot carries the routed shape', packet.tethers.some(t => t.bend
    && Math.abs(t.bend.x - pinned!.bend!.x) < .1));
}
{
  const w=makeArena(3043), p=w.player, base={...p.pos}, at=(x:number,y=0)=>vec(base.x+x,base.y+y);
  const bulb=makeSkillInstance(SKILLS.rootstock_bulb,1,3);
  bulb.sockets[0]={def:SUPPORTS.tinkers_arsenal,level:1}; bulb.sockets[1]={def:SUPPORTS.twin_strings,level:1};
  p.skills[0]=bulb;
  for(const x of [45,85,125]) w.executeSkill(p,bulb,at(x));
  const bodies=w.activeCultivarsOf(p).sort((a,b)=>a.id-b.id);
  check('Tinker and Twin each add one plant',bodies.length===3);
  bodies[0].construct!.cultivarGrowth=1.25;
  w.executeSkill(p,bulb,at(155));
  check('Snake placement keeps all identities, stages and predecessor positions',
    bodies.every((b,i)=>!b.dead && dist(b.pos,at([155,45,85][i]))<2) && bodies[0].construct!.cultivarGrowth===1.25);
}
{
  const w=makeArena(3044), p=w.player, base={...p.pos}, at=(x:number)=>vec(base.x+x,base.y);
  const doll=makeSkillInstance(SKILLS.iron_guignol,1,2);
  doll.sockets[0]={def:SUPPORTS.quicksilver_joints,level:1}; p.skills[0]=doll;
  w.executeSkill(p,doll,at(45)); const body=w.actors.find(a => !a.dead && a.owner === p && a.summonInst === doll)!, foe=spawnFoe(w,115);
  p.useLock=0; assert.ok(w.useMetaSkill(p,doll,body.pos));
  for(let i=0;i<25;i++) {
    w.applyInputs(new Map([[w.localSeat.id,{dx:0,dy:0,aim:at(175),edge:[],held:[true]}]]),.025); w.update(.025);
  }
  check('Holding Silver Leading moves the selected living puppet and deals contact damage',
    !body.dead && body.pos.x>at(120).x && foe.life<foe.maxLife(),
    JSON.stringify({x:body.pos.x-base.x,hp:foe.life,active:p.casting?.inst.def.id,held:p.casting?.held,aim:p.aimPos}));
  w.applyInputs(new Map([[w.localSeat.id,{dx:0,dy:0,aim:at(220),edge:[],held:[]}]]),.04); step(w,.12);
  const stopped={...body.pos}; step(w,.2); p.useLock=0;
  check('Release leaves the puppet where it stopped and starts its command cooldown',
    dist(stopped,body.pos)<1 && !w.useMetaSkill(p,doll,body.pos));
}

{
  const w = makeArena(3045), p = w.player;
  const summon = makeSkillInstance(SKILLS.summon_skeleton, 1, 1);
  summon.sockets[0] = { def: SUPPORTS.quicksilver_joints, level: 1 };
  p.skills[0] = summon;
  w.executeSkill(p, summon, p.pos);
  const body = w.actors.find(a => !a.dead && a.owner === p && a.summonInst === summon)!;
  const goal = vec(body.pos.x + 90, body.pos.y + 30);
  p.useLock = 0;
  check('A summoned skeleton accepts the same held lead', w.useMetaSkill(p, summon, body.pos));
  for (let i = 0; i < 24; i++) {
    w.applyInputs(new Map([[w.localSeat.id, {dx:0,dy:0,aim:goal,edge:[],held:[true]}]]), .025);
    w.update(.025);
  }
  check('The selected minion reaches the cursor while its own walking input is suppressed', dist(body.pos,goal)<6);
  w.applyInputs(new Map([[w.localSeat.id,{dx:0,dy:0,aim:goal,edge:[],held:[]}]]),.04);
  step(w,.12);
  const old = { ...body.pos };
  w.moveActor(body, 0, 1, .1);
  check('Releasing the lead restores ordinary minion movement', dist(old,body.pos)>1);
}

// 9. Live previewSkill Rows & Co-op Snapshot Parity
{
  const w = makeArena(3009);
  const gInst = makeSkillInstance(SKILLS.porcelain_manikin, 10, 3);
  gInst.sockets[0] = { def: SUPPORTS.twin_strings, level: 5 };
  w.player.skills[0] = gInst;
  const rows = previewSkill(w.player, gInst).rows.map(r => r.key);
  check('previewSkill on Porcelain Manikin exposes cap, relay, arrival, sweep and span',
    ['armatureCap', 'armatureRelay', 'armatureArrival', 'armatureSweep', 'armatureSpan']
      .every(k => rows.includes(k)) && !rows.includes('armaturePulse') && !rows.includes('armatureCatenary'), `keys=${rows.join(',')}`);

  const novaVent = makeSkillInstance(SKILLS.frost_nova, 10, 3);
  novaVent.sockets[0] = { def: SUPPORTS.ventriloquist_rig, level: 3 };
  const ventRows = previewSkill(w.player, novaVent).rows.map(r => r.key);
  check("previewSkill on Ventriloquist-rigged skill exposes 'armatureOrigin' row", ventRows.includes('armatureOrigin'));

  for (const cid of ['reel_the_strings', 'crux_pirouette', 'curtain_transposition'] as const) {
    const cRows = previewSkill(w.player, makeSkillInstance(SKILLS[cid], 10, 3)).rows.map(r => r.key);
    check(`previewSkill on '${cid}' exposes armatureCmdBurst & armatureCmdRange`,
      cRows.includes('armatureCmdBurst') && cRows.includes('armatureCmdRange'));
  }

  // Co-op snapshot parity: deploy Porcelain Manikin, serializeSnapshot -> applySnapshot onto peer world!
  w.executeSkill(w.player, gInst, vec(w.player.pos.x + 190, w.player.pos.y));
  const peer = makeArena(3010);
  const snap = serializeSnapshot(w, 1);
  applySnapshot(peer, snap);
  const peerHasDoll = peer.actors.some(a => a.look === 'device_porcelain_manikin');
  const peerHasWire = (peer.remoteSkillTethers ?? []).some(t => t.voice === 'catenary_silk');
  check('Co-op serializeSnapshot/applySnapshot replicates Armature construct look and Catenary Silk tether visual',
    peerHasDoll && peerHasWire);
}

// 10. All 48 Specialization Tree Leaf Routes Save & Co-op Seat Wire Roundtrips + Tree Buffs & Equipped Uniques
{
  let leafRoutes = 0;
  for (const id of ARMATURE_ARTS) {
    const def = SKILLS[id];
    const nodes = def.tree!.nodes!;
    const roots = nodes.filter(n => !n.links?.length && nodes.some(c => c.links?.includes(n.id)));
    for (const root of roots) {
      const mids = nodes.filter(n => n.links?.includes(root.id));
      for (const mid of mids) {
        const leaves = nodes.filter(n => n.links?.includes(mid.id));
        for (const leaf of leaves) {
          leafRoutes++;
          const w = makeArena(3100 + leafRoutes);
          const inst = makeSkillInstance(def, 20, 2);
          w.meta.knownSkills.set(id, inst);
          w.player.skills[0] = inst;
          for (const nid of [root.id, mid.id, leaf.id]) {
            w.pickTreeNode(id, nid);
            assert.ok(inst.treeNodes?.includes(nid), `pick ${id}:${nid}`);
          }
          const saved = rebuildSkill(serializeCharacter(w).knownSkills.find(k => k.skillId === id)!)!;
          assert.equal(canonical(instanceArmature(saved)), canonical(instanceArmature(inst)));
          assert.equal(canonical(instanceEffects(saved)), canonical(instanceEffects(inst)));
          const other = makeArena(3200 + leafRoutes);
          applySeatMeta(other, other.localSeat, serializeSeatMeta(w.localSeat));
          const wired = other.meta.knownSkills.get(id)!;
          assert.equal(canonical(instanceArmature(wired)), canonical(instanceArmature(inst)));
          assert.equal(canonical(instanceEffects(wired)), canonical(instanceEffects(inst)));
          assert.equal(canonical(instanceDelivery(wired)), canonical(instanceDelivery(inst)));
          assert.equal(canonical(instanceChannel(wired)), canonical(instanceChannel(inst)));
          assert.equal(canonical(instanceCastCycle(wired)), canonical(instanceCastCycle(inst)));
          assert.equal(canonical(instanceChargeCost(wired)), canonical(instanceChargeCost(inst)));
        }
      }
    }
  }
  check('All 48 Armature Art Tree leaf routes pass save & co-op wire roundtrips',
    leafRoutes === 48, `routes=${leafRoutes}`);

  // Tree buff verification (Curtain Transposition -> Stage-Wing Shroud -> stage_shroud)
  {
    const w = makeArena(3301);
    const inst = makeSkillInstance(SKILLS.curtain_transposition, 20, 2);
    w.meta.knownSkills.set('curtain_transposition', inst);
    w.player.skills[0] = inst;
    w.pickTreeNode('curtain_transposition', 'quick_change_act');
    w.pickTreeNode('curtain_transposition', 'stage_shroud_veil');
    w.executeSkill(w.player, inst, vec(w.player.pos.x + 120, w.player.pos.y));
    check('Curtain Transposition tree grants Stage Shroud (stage_shroud) buff on cast',
      w.player.buffs.has('stage_shroud'));
  }

  // Equipped Uniques verification
  {
    const wUniq = makeArena(3302);
    const grips = forgeItem({ uniqueId: 'dramaturges_crux_grips', ilvl: 20, quality: 1 })!;
    const mask = forgeItem({ uniqueId: 'visage_of_the_porcelain_troupe', ilvl: 20, quality: 1 })!;
    wUniq.localSeat.meta.equipped.gloves = grips;
    wUniq.localSeat.meta.equipped.helmet = mask;
    wUniq.recalcPlayer();
    check('Equipping Dramaturge\'s Crux-Grips + Visage of the Porcelain Troupe grants Porcelain Manikin, Curtain Transposition, +1 Armature, and Pas de Deux',
      Boolean(wUniq.localSeat.grantedInsts?.has('porcelain_manikin')
        && wUniq.localSeat.grantedInsts?.has('curtain_transposition')
        && wUniq.player.sheet.get('combo_pas_de_deux') >= 1
        && wUniq.player.sheet.get('armatureMaxCount') >= 1));
  }
}

// 11. Socket compatibility and support payload coverage.
{
  const census = compatCensus();
  const armSuspects = census.rows.filter(r =>
    ARMATURE_ARTS.some(id => r.skillId === id || r.skillId.startsWith(id + '@'))
    && r.suspect && r.suspect.length > 0);
  check('Zero tag-hygiene suspects on all 6 Armature arts & 90 tree nodes across entire support catalog',
    armSuspects.length === 0, armSuspects.map(s => `${s.skillId}|${s.supportId}`).join(', '));

  const armUnread = census.rows.filter(r =>
    r.fit === 'host' && !r.skillId.includes('@')
    && (ARMATURE_SUPPORTS as readonly string[]).includes(r.supportId)
    && r.unread && r.unread.length > 0);
  check('Zero unread support payload rows across all 6 Armature inscriptions',
    armUnread.length === 0, armUnread.map(u => `${u.skillId}|${u.supportId}`).join(', '));

  const session = makeProbeSession({ seeds: 2 });
  const pairs: [string, string][] = [
    ['iron_guignol', 'gilded_crux'],
    ['porcelain_manikin', 'twin_strings'],
    ['voltaic_caryatid', 'razor_catenary'],
    ['reel_the_strings', 'long_skein'],
    ['frost_nova', 'ventriloquist_rig'],
    ['iron_guignol', 'quicksilver_joints'],
    ['iron_guignol', 'conductive_wire'],
    ['iron_guignol', 'siphoning_strand'],
    ['flame_totem', 'overwound_mechanism'],
  ];
  for (const [skillId, supId] of pairs) {
    const row = census.rows.find(r => r.skillId === skillId && r.supportId === supId);
    check(`compatCensus fits ${skillId} + ${supId}`, Boolean(row && row.fit === 'host'));
    // Spatial inscriptions are exercised with moving actors and deliberate aim above.
    if ((ARMATURE_SUPPORTS as readonly string[]).includes(supId)) continue;
    const res = probePair(session, row!).result;
    check(`probePair('${skillId}', '${supId}') proves effective`,
      res.verdict === 'effective',
      `verdict=${res.verdict}, moved=[${res.moved.map(m => m.key).join(',')}]`);
  }
}



{
  for (const [id, ailment] of [['reel_the_strings','bleed'],['voltaic_caryatid','shock']]) {
    const w=makeArena(661),p=w.player,inst=makeSkillInstance(SKILLS[id]);
    p.skills=[inst];
    for (let i=0;i<20;i++) w.executeSkill(p,inst,{x:p.pos.x+32,y:p.pos.y});
    check(id+' cannot afflict the caster on an empty cast',!p.statuses.some(s=>s.id===ailment));
    step(w,9);
    const foe=spawnFoe(w,24);
    p.sheet.setSource('hit_rider_probe',[mod('statusChance','flat',1)]);
    if (id==='reel_the_strings') {
      assert.ok(w.useSkill(p,inst,foe.pos,true));
      for(let i=0;i<70;i++){
        w.applyInputs(new Map([[w.localSeat.id,{dx:0,dy:0,aim:foe.pos,edge:[],held:[true]}]]),.02);
        w.update(.02);
      }
    } else {
      for(let i=0;i<12;i++){w.executeSkill(p,inst,foe.pos);step(w,.12);}
    }
    check(id+' still afflicts enemies struck by the wire',foe.statuses.some(s=>s.id===ailment) && !p.statuses.some(s=>s.id===ailment));
  }
}
console.log(`\nALL ${passed}/${passed} ARMATURE CHECKS PASSED!`);
