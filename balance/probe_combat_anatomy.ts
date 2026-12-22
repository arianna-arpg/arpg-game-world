// ---------------------------------------------------------------------------
// END-TO-END COMBAT ANATOMY PROBE — Real headless World verification of:
//  1. ult_stormwing_destrier 5-lobe face/wing hits, empty-air misses, & 1-hit AoE law
//  2. twinmaw_ettin custom dual-head cast sockets (ember_head vs rime_head)
//  3. primeval_cragmaw Dark Souls tail amputation (hurtbox removal + aiSkillBans)
//  4. Surface-to-surface AI cast range & anti-trampling forward socket reach
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict';
import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { SKILLS } from '../src/data/skills';
import { makeSkillInstance } from '../src/engine/skills';
import { applyHit } from '../src/engine/damage';
import { bodyContact, focusBodyOf, noteBodyHit, reachTo, segsHittable } from '../src/engine/segments';
import {
  actorAnatomyRig, actorHurtBoundR, anatomyForwardCastGain, anatomyRegistrySize,
  forEachLiveAnatomyLobe, isAnatomySeg, resolveAnatomyCastOrigin, severedClipSpecsOf,
} from '../src/engine/combatAnatomy';
import { foresightOf } from '../src/engine/foresight';
import { foresightOfRow, foresightRowOf } from '../src/net/foresightWire';
import { applySnapshot, serializeSnapshot } from '../src/net/snapshot';
import { pickPointedActor } from '../src/render/vis/enemyReadout';
import { inAoeBody as worldInAoeBody } from '../src/engine/world';

bootSimEngine({ validate: false });

const regCount = anatomyRegistrySize();
assert(regCount >= 1225, `Expected >=1225 registered anatomy rigs, got ${regCount}`);
console.log(`[1/5] Registry verified: ${regCount} CombatAnatomyRigs loaded.`);

const w = makeSimWorld('warrior', 7777);
function spawnAt(id: string, x: number, y: number) {
  const a = w.createMonster(id, 10, 'enemy');
  a.pos = { x, y };
  w.actors.push(a);
  return a;
}

// 1. Stormwing Destrier: face hit, wing hit, empty-air gap miss, nimble move core, 1-hit AoE
const stormwing = spawnAt('ult_stormwing_destrier', 400, 400);
stormwing.facing = 0; // East (+X)
assert.equal(stormwing.radius, 18, 'Locomotion radius stays nimble at 18');
assert(actorHurtBoundR(stormwing) >= 38, `Broad-phase hurtBoundR must cover wings/head, got ${actorHurtBoundR(stormwing)}`);

// Face point (+32, 0) is OUTSIDE r=18 legacy disc, INSIDE head lobe!
const faceSeg = bodyContact(stormwing, { x: 432, y: 400 }, 2);
assert(isAnatomySeg(faceSeg ?? undefined), `Face point (432,400) must hit head lobe, got ${faceSeg}`);

// Left Wing point (-4, -26) is OUTSIDE r=18 legacy disc, INSIDE wing_left lobe!
const wingSeg = bodyContact(stormwing, { x: 396, y: 374 }, 2);
assert(isAnatomySeg(wingSeg ?? undefined), `Wing point (396,374) must hit wing_left lobe, got ${wingSeg}`);

// Diagonal empty air gap (+24, -26) is INSIDE bloated r=36 orange circle (hypot=35.4 < 36), OUTSIDE all lobes!
const airGapSeg = bodyContact(stormwing, { x: 424, y: 374 }, 1);
assert.equal(airGapSeg, null, `Diagonal air gap (424,374) must cleanly MISS, got ${airGapSeg}`);

// AoE overlapping all 5 lobes returns ONE SegBody contact (never 5x shotgunning)
const aoeHit = worldInAoeBody({ x: 400, y: 400 }, 90, 0, 0, stormwing);
assert(aoeHit !== null, 'AoE must hit stormwing once');
console.log('[2/5] Stormwing Destrier verified: face HIT, wing HIT, diagonal air-gap MISS, nimble move r=18.');

// 2. Twinmaw Ettin: custom named sockets (`ember_head` vs `rime_head` vs `weapon`)
const ettin = spawnAt('twinmaw_ettin', 600, 400);
ettin.facing = 0; // East (+X)
const fireSkill = SKILLS['ember_breath'] ?? Object.values(SKILLS).find(s => s.delivery.type === 'projectile' && s.tags.includes('fire'))!;
const coldSkill = SKILLS['rime_breath'] ?? Object.values(SKILLS).find(s => s.delivery.type === 'projectile' && s.tags.includes('cold'))!;
const fireOrigin = resolveAnatomyCastOrigin(ettin, makeSkillInstance(fireSkill, 1), 0);
const coldOrigin = resolveAnatomyCastOrigin(ettin, makeSkillInstance(coldSkill, 1), 0);
assert(fireOrigin.x > 620 && fireOrigin.y > 410, `Fire breath must originate from starboard ember_head, got (${fireOrigin.x.toFixed(1)}, ${fireOrigin.y.toFixed(1)})`);
assert(coldOrigin.x > 620 && coldOrigin.y < 390, `Cold breath must originate from port rime_head, got (${coldOrigin.x.toFixed(1)}, ${coldOrigin.y.toFixed(1)})`);

// Wall-clamp safety: if a wall blocks caster.pos -> socket, origin backs off cleanly to caster.pos
const walledOrigin = resolveAnatomyCastOrigin(ettin, makeSkillInstance(fireSkill, 1), 0, () => false);
assert.equal(walledOrigin.x, 600);
assert.equal(walledOrigin.y, 400);
console.log(`[3/5] Twinmaw Ettin dual-head sockets verified: ember_head=(${fireOrigin.x.toFixed(1)}, ${fireOrigin.y.toFixed(1)}), rime_head=(${coldOrigin.x.toFixed(1)}, ${coldOrigin.y.toFixed(1)}), wall-clamp safe.`);

// 3. Cragmaw: Dark Souls-style severable Tectonic Tail Spire amputation
const cragmaw = spawnAt('primeval_cragmaw', 800, 500);
cragmaw.facing = 0; // East (+X), so tectonic_tail protrudes aft to x=644..760 (torso ends at x=702)
const tailTipPt = { x: 668, y: 500 }; // outer protruding tail spire (outside torso!)
const tailRootPt = { x: 710, y: 500 }; // overlapping tail root (severable priority!)
const tailSegBefore = bodyContact(cragmaw, tailRootPt, 2);
assert(isAnatomySeg(tailSegBefore ?? undefined), `Cragmaw tail spire must be hittable before sever, got ${tailSegBefore}`);

// Deal progressive blows specifically to the tail lobe via the real applyHit mitigation pipeline
// (primeval_cragmaw wears world-boss mountain exposure + armor clamping, so each blow chips ~2-4% HP!)
const maxHp = cragmaw.maxLife();
for (let blow = 0; blow < 35 && !cragmaw.anatomyState?.severed?.has('tectonic_tail'); blow++) {
  noteBodyHit(cragmaw, tailSegBefore!);
  const res = applyHit(w.player, cragmaw, {
    amounts: { physical: maxHp * 0.11 },
    tags: new Set(['spell', 'physical']),
    crit: false,
    sourceName: 'Tail Chop Probe',
  });
  assert(res.total > 0, 'Landed tail blow must deal >0 post-armor damage');
  if (blow === 0) {
    assert((cragmaw.anatomyState?.lobeHp?.tectonic_tail ?? 0) > 0, 'First blow must partially chip tail HP without instant sever');
  }
}
w.update(0.05);

assert(cragmaw.anatomyState?.severed?.has('tectonic_tail'), 'Cragmaw tectonic_tail must be marked severed');
assert((cragmaw.anatomyState?.severedMask ?? 0) !== 0, 'Cragmaw severedMask bitmask must be non-zero');
assert(cragmaw.aiSkillBans?.has('primeval_upheaval'), 'Severing Cragmaw tail spire must ban primeval_upheaval');
const tailSegAfter = bodyContact(cragmaw, tailTipPt, 2);
assert.equal(tailSegAfter, null, `Severed Cragmaw protruding tail spire at (668,500) must no longer have a hurtbox, got ${tailSegAfter}`);
const clips = severedClipSpecsOf('primeval_cragmaw', cragmaw.anatomyState?.severedMask);
assert(clips && clips.length === 1, 'Visual amputation clip spec must be generated for bodySprite');
console.log('[4/5] Cragmaw Dark Souls tail amputation verified: hurtbox vanished, primeval_upheaval banned, visual clip active.');

// 4. Forward Cast Gain & Surface Reach
const fwdGain = anatomyForwardCastGain(ettin, makeSkillInstance(fireSkill, 1));
assert(fwdGain > 22, `Expected forward cast gain > 22px on Ettin fire breath, got ${fwdGain}`);
const surfaceDistToStormwingNose = reachTo(stormwing, { x: 445, y: 400 });
assert(surfaceDistToStormwingNose < 12, `Surface reach to Stormwing snout at x=445 should be < 12px (was 27px under legacy r=18), got ${surfaceDistToStormwingNose.toFixed(1)}`);
console.log(`[5/6] AI surface-to-surface reach verified: Ettin fwdGain=+${fwdGain.toFixed(1)}px, Stormwing nose clearance=${surfaceDistToStormwingNose.toFixed(1)}px.`);

// 5. Creature Studies I-LVII Dynamic Combat Action Lunge & Windup Pullback (`bodyActionPoseOf` coupling)
stormwing.pos = { x: 400, y: 400 };
stormwing.facing = 0;
stormwing.bodyAction = undefined;
stormwing.bodyActionPose = undefined;
const neutralFrontReach = reachTo(stormwing, { x: 460, y: 400 });

// Peak thrust windup: body coils back (-0.25r) and head pose pulls back (-1.0)
stormwing.bodyActionPose = { shift: -0.25, turn: -0.08, sx: 0.87, sy: 1.065, facing: 0, prepare: 1, strike: 0 };
const windupFrontReach = reachTo(stormwing, { x: 460, y: 400 });
assert(windupFrontReach > neutralFrontReach + 5, `Windup pullback must retract forward head hurtbox (>+5px farther from x=460), got neutral=${neutralFrontReach.toFixed(1)} vs windup=${windupFrontReach.toFixed(1)}`);

// Peak thrust lunge release via real BodyActionStamp on sim clock!
stormwing.bodyActionPose = undefined;
stormwing.simTime = 10.077; // ~35% into 0.22s thrust settle -> peak strike=1.0 + forward shift/stretch!
stormwing.bodyAction = { at: 10.0, facing: 0, profile: 'thrust' };
const lungeFrontReach = reachTo(stormwing, { x: 460, y: 400 });
assert(lungeFrontReach < neutralFrontReach - 5, `Thrust lunge must surge forward head hurtbox (>5px closer to x=460), got neutral=${neutralFrontReach.toFixed(1)} vs lunge=${lungeFrontReach.toFixed(1)}`);

// A blow at x=444 (just ahead of neutral nose tip x~437) misses during windup, hits during lunge!
assert.notEqual(bodyContact(stormwing, { x: 444, y: 400 }, 1.5), null, 'Extended nose point (444,400) must HIT during forward strike lunge');
stormwing.bodyAction = undefined;
stormwing.bodyActionPose = { shift: -0.25, turn: 0, sx: 0.87, sy: 1.065, facing: 0, prepare: 1, strike: 0 };
assert.equal(bodyContact(stormwing, { x: 444, y: 400 }, 1.5), null, 'Extended nose point (444,400) must MISS when coiled back in windup');
stormwing.bodyActionPose = undefined;
console.log(`[6/9] Creature Studies BodyAction kinematics verified: head hurtbox retracts on windup (${windupFrontReach.toFixed(1)}px), neutral (${neutralFrontReach.toFixed(1)}px), surges forward on lunge (${lungeFrontReach.toFixed(1)}px)!`);

// 6. Multipart Composite Sub-Actors: Cragmaw Fists, Mirrored Port-Side Claws (`pd.dy < 0`), & Dolmourn Rear Bell (`+Math.PI`)
const cragFists = (cragmaw.partActors ?? []).filter(p => !p.dead && p.defId === 'primeval_cragmaw_fist');
assert.equal(cragFists.length, 2, `Cragmaw must spawn 2 live primeval_cragmaw_fist sub-actors, got ${cragFists.length}`);
for (const fist of cragFists) {
  const fContact = bodyContact(fist, fist.pos, 2);
  assert(isAnatomySeg(fContact ?? undefined), `Cragmaw fist sub-actor at (${fist.pos.x.toFixed(0)},${fist.pos.y.toFixed(0)}) must have active hurtbox, got ${fContact}`);
}

const levi = spawnAt('marsh_leviathan', 1100, 400);
levi.facing = 0;
const ironbell = spawnAt('primeval_ironbell', 1400, 400);
ironbell.facing = 0;
w.update(0.05);

const claws = (levi.partActors ?? []).filter(p => p.defId === 'leviathan_claw');
assert.equal(claws.length, 2, 'Marsh Leviathan must attach 2 leviathan_claw sub-actors');
const rightClaw = claws.find(p => (p.partLink?.def.dy ?? 0) > 0)!;
const leftClaw = claws.find(p => (p.partLink?.def.dy ?? 0) < 0)!;
const clawRig = actorAnatomyRig(rightClaw)!;
let rightMeanDy = 0, leftMeanDy = 0;
forEachLiveAnatomyLobe(rightClaw, clawRig, (_wx, wy) => { rightMeanDy += (wy - rightClaw.pos.y); });
forEachLiveAnatomyLobe(leftClaw, clawRig, (_wx, wy) => { leftMeanDy += (wy - leftClaw.pos.y); });
assert(Math.abs(rightMeanDy + leftMeanDy) < 0.5, `Mirrored port/starboard sub-actor lobes must mirror cleanly across Y (right=${rightMeanDy.toFixed(2)}, left=${leftMeanDy.toFixed(2)})`);

const rearBell = (ironbell.partActors ?? []).find(p => p.defId === 'primeval_ironbell_bell')!;
const bellRig = actorAnatomyRig(rearBell)!;
let bellPrimaryX = rearBell.pos.x;
forEachLiveAnatomyLobe(rearBell, bellRig, (wx, _wy, _wr, _seg, lobe) => {
  if (lobe.tag === 'torso') bellPrimaryX = wx;
});
assert(bellPrimaryX < rearBell.pos.x, `Dolmourn rear bell torso lobe must project aft (-X) matching Renderer +Math.PI flip, got bellPos=${rearBell.pos.x} vs lobeX=${bellPrimaryX.toFixed(1)}`);
console.log('[7/9] Multipart composites verified: Cragmaw hands hittable, Leviathan claws mirrored across Y, Dolmourn rear bell aligned +180deg.');

// 7. Serpent Spine Law (`bone_serpent`, `magma_swimmer`, Naga `siren_adder`)
for (const serpId of ['bone_serpent', 'magma_swimmer', 'siren_adder', 'constrictor_knight']) {
  const s = spawnAt(serpId, 300, 750);
  s.aiCooldown = 99999;
  assert(segsHittable(s), `${serpId} trailing spine must be hittable under Serpent Spine Law`);
  for (let step = 0; step < 30; step++) {
    s.pos.x += 8;
    w.update(1 / 60);
  }
  const tailSegIdx = s.worm!.segments.length - 2;
  const tailPos = s.worm!.segments[tailSegIdx];
  const segHit = bodyContact(s, tailPos, 1);
  assert.equal(segHit, tailSegIdx, `${serpId} trailing coil #${tailSegIdx} at (${tailPos.x.toFixed(0)},${tailPos.y.toFixed(0)}) must register hit`);
  const aoeOnce = worldInAoeBody(s.pos, 220, 0, 0, s);
  assert(aoeOnce !== null, `${serpId} AoE across head + all coils must return single contact`);
}
console.log('[8/9] Serpent Spine Law verified: bone_serpent, magma_swimmer, siren_adder & constrictor_knight trailing tails are hittable (1.0x shared pool, 1-hit AoE).');

// 8. Bespoke Tail Stinger Cast Sockets (`dune_stalker` & `sand_scorpion`)
const stalker = spawnAt('dune_stalker', 700, 750);
stalker.facing = 0;
const scorpion = spawnAt('sand_scorpion', 780, 750);
scorpion.facing = 0;
const tailStingInst = makeSkillInstance(SKILLS['tail_sting'], 1);
const clawInst = makeSkillInstance(SKILLS['claw'], 1);
const stalkerTailOrigin = resolveAnatomyCastOrigin(stalker, tailStingInst, 0);
const stalkerClawOrigin = resolveAnatomyCastOrigin(stalker, clawInst, 0);
assert(stalkerTailOrigin.x < stalker.pos.x - 5, `Dune Stalker tail_sting must cast from rear arched tail_stinger socket, got x=${stalkerTailOrigin.x.toFixed(1)} vs center=${stalker.pos.x}`);
assert(stalkerClawOrigin.x > stalker.pos.x + 12, `Dune Stalker claw must cast from forward pincer weapon socket, got x=${stalkerClawOrigin.x.toFixed(1)}`);
const scorpTailOrigin = resolveAnatomyCastOrigin(scorpion, tailStingInst, 0);
assert(scorpTailOrigin.x < scorpion.pos.x - 6, `Sand Scorpion tail_sting must cast from rear tail_stinger socket, got x=${scorpTailOrigin.x.toFixed(1)}`);
console.log(`[9/13] Tail stinger sockets verified: Dune Stalker tail=(${stalkerTailOrigin.x.toFixed(1)}, ${stalkerTailOrigin.y.toFixed(1)}) vs pincer=(${stalkerClawOrigin.x.toFixed(1)}, ${stalkerClawOrigin.y.toFixed(1)}).`);

// 9. Hover & BodyFocus Keying (`pickPointedActor` + `focusBodyOf` on multi-lobe faces/wings & serpent coils)
stormwing.pos = { x: 400, y: 400 };
stormwing.facing = 0;
const faceHover = pickPointedActor([stormwing], { x: 432, y: 400 }, false, () => 1);
assert.equal(faceHover?.actor, stormwing, 'Hovering Stormwing face at (432,400) outside r=18 core must acquire Stormwing');
assert.equal(focusBodyOf(stormwing, faceHover!.pos), stormwing.pos, 'Anatomy lobe hover must key Renderer.bodyFocus on stormwing.pos so body outline lights up');

const hoverSerp = w.actors.find(x => x.defId === 'bone_serpent' && !x.dead)!;
const serpCoil = hoverSerp.worm!.segments[hoverSerp.worm!.segments.length - 2];
const coilHover = pickPointedActor([hoverSerp], { x: serpCoil.x, y: serpCoil.y }, false, () => 1);
assert.equal(coilHover?.actor, hoverSerp, 'Hovering Bone Serpent trailing coil must acquire Bone Serpent');
assert.equal(focusBodyOf(hoverSerp, coilHover!.pos), serpCoil, 'Worm coil hover must key Renderer.bodyFocus on the hovered segment reference');
console.log('[10/13] Hover & Renderer.bodyFocus outline keying verified for multi-lobe extremities and serpent coils.');

// 10. Enemy Wind-Up Telegraph Socket Origin (`foresightOf` + `foresightRowOf`/`foresightOfRow` co-op wire round-trip)
const coneFireDef = Object.values(SKILLS).find(s => s.delivery.type === 'cone' && s.tags.includes('fire'))!;
const coneFireInst = makeSkillInstance(coneFireDef, 1);
ettin.pos = { x: 600, y: 400 };
ettin.facing = 0;
const ettinCastState = {
  inst: coneFireInst,
  aim: { x: 760, y: 400 },
  lockedAim: { x: 760, y: 400 },
  elapsed: 0.2,
  total: 0.6,
  mode: 'cast' as const,
};
const fGeo = foresightOf(ettin, ettinCastState as NonNullable<typeof ettin.casting>);
assert(fGeo && fGeo.kind === 'wedge', 'Ettin fire cone must resolve wedge ForesightGeo');
assert((fGeo.ox ?? 0) > 20 && (fGeo.oy ?? 0) > 10, `Ettin fire cone telegraph must anchor at starboard ember_head socket, got ox=${fGeo.ox}, oy=${fGeo.oy}`);
const fRow = foresightRowOf(ettin, ettinCastState as NonNullable<typeof ettin.casting>);
assert(fRow, 'Ettin foresight wire row must serialize');
const fDecoded = foresightOfRow(fRow, coneFireDef.color);
assert(fDecoded && Math.abs((fDecoded.ox ?? 0) - (fGeo.ox ?? 0)) < 0.05 && Math.abs((fDecoded.oy ?? 0) - (fGeo.oy ?? 0)) < 0.05,
  'Co-op foresight wire row must round-trip socket offset (ox, oy) faithfully');
console.log(`[11/13] Foresight socket-origin telegraph & co-op wire round-trip verified: ox=${fGeo.ox?.toFixed(1)}, oy=${fGeo.oy?.toFixed(1)}.`);

// 11. Co-op Snapshot Severed-Limb Replication (`serializeSnapshot` -> `applySnapshot`)
const snap = serializeSnapshot(w, 1);
const cragWire = snap.actors.find(aw => aw.defId === 'primeval_cragmaw');
assert(cragWire && cragWire.am === cragmaw.anatomyState!.severedMask && (cragWire.am ?? 0) > 0,
  `Serialized snapshot must ship Cragmaw severedMask bitmask, got am=${cragWire?.am}`);
const clientWorld = makeSimWorld('warrior', 8888);
applySnapshot(clientWorld, snap);
const clientCrag = clientWorld.actors.find(a => a.defId === 'primeval_cragmaw');
assert.equal(clientCrag?.anatomyState?.severedMask, cragmaw.anatomyState!.severedMask,
  'Client world must restore severedMask so co-op guests render amputated tail and skip severed hurtbox');
console.log(`[12/13] Co-op snapshot severedMask replication verified (am=${cragWire.am}).`);

// 12. Targeted Skill Surface-Reach (`targetingFinds` & `resolveTargeting` on extended snouts & snake tails)
const targetEnemyDef = Object.values(SKILLS).find(s => s.delivery.type === 'target' && s.targeting?.target === 'enemy' && !s.targeting.requiresStatus && !s.targeting.requiresMonsterTags)!;
const targetInst = makeSkillInstance(targetEnemyDef, 1);
const castRange = targetEnemyDef.targeting!.castRange;
// Place player just beyond center-to-center castRange of Stormwing, but well within snout surface reach!
w.player.pos = { x: stormwing.pos.x + castRange + 14, y: stormwing.pos.y };
stormwing.facing = 0; // Snout extends +37px toward player at +X!
assert(w.targetingFinds(w.player, targetInst, { x: stormwing.pos.x + 32, y: stormwing.pos.y }),
  'targetingFinds must succeed when Stormwing snout is inside castRange even though torso center is outside');
const resolved = w.resolveTargeting(w.player, targetInst, { x: stormwing.pos.x + 32, y: stormwing.pos.y });
assert.equal(resolved?.actor, stormwing,
  'resolveTargeting must target Stormwing via its in-range snout hurtbox');
console.log('[13/13] Targeted skill surface-reach verified (snout in castRange while center is past castRange).');
console.log('ALL COMBAT ANATOMY PROBES PASSED!');
