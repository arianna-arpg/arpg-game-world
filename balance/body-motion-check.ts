// Real deaths, co-op handoff, and both wind layers against the sim's own displacement.
import assert from 'node:assert/strict';
import { MONSTERS } from '../src/data/monsters';
import { makeSimWorld } from '../src/sim/arena';
import { serializeSnapshot, applySnapshot } from '../src/net/snapshot';
import { BODY_FALL_SECONDS } from '../src/engine/bodyVoices';
import { bodyWalkPoseOf, markBodyWalk } from '../src/engine/bodyWalk';
import { HAUNT_CFG } from '../src/engine/brain';
import { CORPSE_CFG } from '../src/engine/world';
import { WindFlow, drawWeatherFx, drawWindLines } from '../src/render/vis/weatherFx';
import { MOTION, hasHoverLift, motionKind, postRecoil } from '../src/render/vis/bodyMotion';
import { fieldDesign } from '../src/render/fieldbook/art';
import { emberDrift, firelight, wheelBands } from '../src/render/fieldbook/vigilMotion';
import { wingBeat } from '../src/render/fieldbook/wingMotion';
import { hoofPose, swingTrunk } from '../src/render/fieldbook/herdMotion';
import { soundWaves } from '../src/render/fieldbook/soundWaves';
import { ink } from '../src/render/fieldbook/portraitInk';
import { articulated, carrierOffset, fatherPeriods, sharesPulse, BEATS, cycleProgress, flightPeriods, footfall, swimLine, springLegs, golemStep, stokerPump, swingChain, grubRing, hoofStep, marchPeriods, independentPeriods, idleSamples, livingBeat, livingPeriods, scaleBeat, trailBeat, STRIDE_FRAMES, strideFrame, strideSamples } from '../src/render/fieldbook/livingMotion';
import { ambientField, AMBIENT_FIELDS } from '../src/render/vis/ambientField';
import { checkStudies } from './creature-studies';
import { resolveBodyPose } from '../src/render/vis/creaturePose';
import { BODY_ACTION_PROFILES } from '../src/data/bodyAction';

checkStudies();
// Exercise the same arbitration as the scene, including future registrations.
// Use another world so this roster sweep cannot perturb the death fixtures.
{
  const scene = makeSimWorld('warrior', 4421);
  let attacks = 0, walks = 0;
  for (const id of livingPeriods.keys()) {
    const a = scene.createMonster(id, 3, 'enemy');
    const kind = motionKind(id, fieldDesign(id)!.family, a.flying || a.levitates);
    const cycle = MOTION[kind].cycle;
    const options = { id, kind, cycle, idlePhase: .8, player: false, animate: true, sailing: false, traversal: false };
    const read = (time: number) => resolveBodyPose(a, time, options);
    const at = 10;
    const rest = read(at).field!;
    assert.ok(rest.beat !== undefined && rest.step === undefined && rest.pose === 0, id + ' idle');
    if (articulated.has(id)) {
      markBodyWalk(a, a.radius * cycle / 4, 0, at);
      const step = read(at).field!;
      assert.ok(step.step === 3 && step.beat === undefined && step.pose === 0, id + ' quarter stride');
      const afloat = resolveBodyPose(a, at, { ...options, sailing: true });
      assert.equal(afloat.field?.step, undefined, id + ' stepped while sailing');
      walks++;
    }
    const disabled = resolveBodyPose(a, at, { ...options, animate: false });
    assert.equal(disabled.walkPose, undefined, id);
    assert.ok(disabled.field?.pose === 0 && disabled.field.beat === undefined && disabled.field.step === undefined, id);
    a.bodyAction = { profile: 'thrust', at, facing: 0 };
    const attack = read(at);
    if (!a.passive) {
      assert.ok(attack.actionPose && attack.field?.pose === -1 && attack.field.beat === undefined &&
        attack.field.step === undefined, id + ' attack precedence');
      const end = at + BODY_ACTION_PROFILES.thrust.settle + .001;
      if (articulated.has(id)) markBodyWalk(a, a.radius * cycle / 2, 0, end);
      const resumed = read(end);
      assert.equal(resumed.actionPose, undefined, id);
      assert.ok(articulated.has(id) ? resumed.field?.step === 9 : resumed.field?.beat !== undefined, id + ' recovery');
      attacks++;
    } else assert.equal(attack.actionPose, undefined, id);
    assert.ok(read(at + 1).field?.beat !== undefined, id + ' failed to settle');
    for (const lock of ['downed', 'dead'] as const) {
      a[lock] = true;
      const stopped = read(at);
      assert.ok(!stopped.actionPose && !stopped.walkPose && stopped.field?.pose === 0 &&
        stopped.field.step === undefined && stopped.field.beat === undefined, id + ' ' + lock);
      a[lock] = false;
    }
  }
  console.log('PASS pose selection for', livingPeriods.size, 'models,', walks, 'strides and', attacks, 'action recoveries');
}
// A remote body is a pooled render shell, with its own actor id. Carry the
// motion of the correct parent across JSON, including parts with no break cue.
{
  const host = makeSimWorld('warrior', 4470), guest = makeSimWorld('warrior', 4471);
  const root = host.createMonster('primeval_ironbell', 3, 'enemy');
  const twin = host.createMonster('twinmaw_ettin', 3, 'enemy');
  const bat = host.createMonster('cave_bat', 3, 'enemy');
  host.actors = [host.player, root, twin, bat];
  for (const a of [root, twin]) for (const def of MONSTERS[a.defId!].parts!) host.graftPart(a, def);
  const graft = host.graftPart(twin, { monster: 'pavise_board', dx: .4, dy: -.7, breakCue: false })!;
  host.time = 5;
  markBodyWalk(root, 30, 4, host.time);
  const snap = JSON.parse(JSON.stringify(serializeSnapshot(host, 1))) as ReturnType<typeof serializeSnapshot>;
  snap.actors.reverse(); // child may precede parent
  applySnapshot(guest, snap);
  const copyOf = (a: typeof root) => guest.actors[snap.actors.findIndex(row => row.id === a.id)];
  const pose = (a: typeof root) => {
    const id = a.defId!, kind = motionKind(id, fieldDesign(id)!.family, a.flying || a.levitates);
    return resolveBodyPose(a, host.time, { id, kind, cycle: MOTION[kind].cycle, idlePhase: .3,
      player: false, animate: true, traversal: false, sailing: false });
  };
  for (const part of [...root.partActors!, ...twin.partActors!]) {
    const remote = copyOf(part);
    assert.equal(remote.partLink, undefined, 'no simulation links on a mirror');
    assert.deepEqual(pose(remote).mountedWalk, pose(part).mountedWalk, part.defId + ' carrier');
    assert.deepEqual(pose(remote).field, pose(part).field, part.defId + ' mirrored frame');
  }
  assert.equal(copyOf(bat).flying, true);
  const oldPart = copyOf(graft), oldBat = copyOf(bat);
  const head = twin.partActors![0];
  head.life = 0;
  host.kill(head, false, host.player);
  applySnapshot(guest, serializeSnapshot(host, 2), snap, .5);
  assert.ok(!guest.actors.some(a => a.defId === head.defId), 'broken head must not linger');
  assert.ok(guest.actors.some(a => a.defId === 'ogre_maw_rime' && pose(a).field?.mirror),
    'surviving head retains its side');
  bat.flying = false;
  graft.partLink = undefined;
  host.actors = host.actors.filter(a => a !== root);
  applySnapshot(guest, serializeSnapshot(host, 3));
  assert.equal(oldBat.flying, false, 'a landed flier stays grounded');
  assert.equal(pose(oldPart).field?.mirror, false, 'pooled shell lost its socket');
  const orphan = guest.actors.find(a => a.defId === 'primeval_ironbell_leg')!;
  assert.equal(pose(orphan).mountedWalk, undefined, 'no motion from a missing parent');
  console.log('PASS remote carrier stride, mirrored heads, breakage, graft removal, missing parents and landing');
}
const w = makeSimWorld('warrior', 447);
const p = w.player;
w.actors = [p];
w.corpses = [];
const spawn = (id: string) => {
  const actor = w.createMonster(id, 3, 'enemy');
  actor.pos = { ...p.pos };
  w.actors.push(actor);
  return actor;
};
// Follow each visible wave through two complete loops. A visible crest
// advances monotonically and a replacement starts at the mouth or horn.
const waveCounts = { wail: 3, obol: 4, siren: 4, shriek: 3, horn: 3, howl: 2 };
for (const call of Object.keys(waveCounts) as (keyof typeof waveCounts)[]) {
  const ctx = {globalAlpha: .8, save() {}, restore() { this.globalAlpha = .8; }};
  const brush = ink(ctx as CanvasRenderingContext2D, 0);
  let now: number[] = [], last: number[] = [], starts = 0, stops = 0;
  brush.ring = (_color, _w, x, _y, radius) => {
    assert.ok(ctx.globalAlpha >= 0 && ctx.globalAlpha <= .8);
    if (ctx.globalAlpha > .005) now.push(x + radius);
  };
  soundWaves(brush, call, 0, '#ffffff');
  assert.equal(now.length, 0);
  for (let frame = 0; frame <= 960; frame++) {
    now = [];
    brush.phase = 2 * Math.PI * (frame % 480) / 480;
    soundWaves(brush, call, 0, '#ffffff');
    if (frame) {
      for (const x of now) if (!last.some(p => x > p && x - p < 1)) {
        assert.ok(x < 17, call + ' crest appeared mid-flight');
        starts++;
      }
      for (const x of last) if (!now.some(p => p > x && p - x < 1)) {
        assert.ok(x > 75, call + ' wave turned back or vanished early');
        stops++;
      }
    }
    last = now;
  }
  assert.equal(starts, 2 * waveCounts[call], call);
  assert.equal(stops, starts);
}
// The lancer can dismount. Only the ridden cycle comes from the hound.
assert.equal(MONSTERS.hoarfrost_lancer.mount?.on, 'rime_hound');
assert.equal(motionKind('rime_hound', fieldDesign('rime_hound')!.family, false), 'bound');
const hound = MONSTERS.rime_hound;
assert.ok(strideSamples('hoarfrost_lancer') * hound.base.moveSpeed! / (hound.radius * MOTION.bound.cycle) >= 60);

for (const id of [
  'amalgam_necromancer', 'skeletal_phylactery', 'conclave_cultist', 'descent_delver',
  'stillwater_basin', 'marrow_wellspring', 'marrow_brinepool', 'mooring_stone',
  'marrow_bole', 'marrow_sporecrown', 'marrow_gorebloom', 'pack_stone',
  'marrow_gloamheart', 'marrow_cinderseam', 'barrow_stone', 'stonefather_menhir',
  'townsfolk_smith', 'townsfolk_innkeep', 'townsfolk_resident_scribe',
  'townsfolk_questgiver', 'townsfolk_tracker', 'townsfolk_oracle',
  'townsfolk_caravanner', 'townsfolk_resident_matron', 'townsfolk_resident_crofter',
  'townsfolk_harbormaster', 'townsfolk_chandler', 'merc_captain',
]) {
  assert.equal(MONSTERS[id].base.moveSpeed, 0);
  assert.ok(independentPeriods.has(id) && !articulated.has(id), id + ' should stay rooted');
}
// Inn guests stroll at half speed. Their idle gestures resume at furniture.
for (const id of ['townsfolk_lodger', 'townsfolk_patron', 'townsfolk_innkeep']) {
  const a = w.createMonster(id, 3, 'enemy');
  const def = MONSTERS[id];
  const stroll = def.brain?.behavior?.haunt;
  assert.ok(a.passive);
  markBodyWalk(a, a.radius, 0, w.time);
  const pose = bodyWalkPoseOf(a, w.time);
  if (stroll) {
    const speed = def.base.moveSpeed! * (stroll.pace ?? HAUNT_CFG.pace);
    assert.ok(strideSamples(id) * speed / (a.radius * MOTION.step.cycle) >= 60, id);
    assert.equal(pose?.travel, 1);
    assert.equal(bodyWalkPoseOf(a, w.time + 1), undefined);
    a.bodyWalk = undefined;
    a.bodyWalkPose = pose;
    assert.deepEqual(bodyWalkPoseOf(a, w.time), pose);
  } else assert.equal(pose, undefined);
}
// Shared cadence for the processional dead. Prop clocks can still differ.
for (const id of ['hollow_bannerman', 'thurible_bearer', 'cistern_warden', 'tomb_regent']) {
  assert.equal(motionKind(id, fieldDesign(id)!.family, false), 'step');
  assert.equal(articulated.get(id), articulated.get('hollow_bannerman'));
}
// The two mount painters may be viewed separately, but share the root's
// quantized idle and travel phases in play. Only the carrier owns a gait.
for (const [id, period] of fatherPeriods) {
  assert.equal(motionKind(id, fieldDesign(id)!.family, false), 'carry');
  const def = MONSTERS[id];
  assert.equal(def.parts?.length, 2, id);
  assert.ok(strideSamples(id) * def.base.moveSpeed! / (def.radius * MOTION.carry.cycle) >= 60, id);
  for (const part of def.parts!) {
    const key = part.monster;
    const ratio = fieldDesign(key)!.radius / fieldDesign(id)!.radius;
    assert.ok(ratio >= .32 && ratio <= .41, key + ' must read at shoulder scale');
    assert.equal(def.radius, 46, id);
    assert.equal(MONSTERS[key].radius, part.dy > 0 ? 11 : 10, key + ' combat target');
    assert.equal(carrierOffset(key, part.dx, part.dy), 0, key);
    assert.ok(sharesPulse(key), key);
    assert.equal(independentPeriods.get(key), period, key);
    for (let i = 0; i < 60; i++) {
      assert.equal(livingBeat(key, i / 17, 11), livingBeat(id, i / 17, 11), key);
    }
  }
}
// The socket tips on these paintings are in units of the host's radius.
for (const id of ['primeval_wyrm_head', 'hunt_chimera', 'twinmaw_ettin', 'roost_dragon', 'goblin_colossus',
  'siegeback_aurochs', 'hell_trebuchet', 'pavise_crab', 'ordnance_master', 'hollow_bannerman', 'thurible_bearer',
  'effigy_porter', 'arena_boss_organ', 'stormcrown_caller', 'cistern_warden', 'tomb_regent',
  'primeval_ironbell', 'panoply_saint', 'first_chord', 'glassguard_sentinel',
  'primeval_velketh', 'sloughed_colossus', 'fruiting_titan', 'canopic_palanquin', 'powder_wagon', 'frost_bier']) {
  const actor = w.createMonster(id, 3, 'enemy');
  assert.equal(fieldDesign(id)!.radius, actor.radius, id + ' painting would miss its sockets');
}
for (const [id, expected] of Object.entries({
  bone_steed: 'bound', dusk_rider: 'bound', caparison_destrier: 'bound',
  warg: 'bound', goblin_wolfrider: 'scamper', goblin_whelpsling: 'step',
  taiga_elk: 'bound', sapbleeder: 'march', whistle_marmot: 'scamper',
  perigee_hound: 'scamper', grave_mite: 'dash',
  emberling: 'dash', smoulderling: 'dash', cinderling: 'dash',
  cinderkin: 'dash', ash_wretch: 'scurry', the_ashmother: 'march',
  ashling: 'hover', court_ember: 'hover', court_vigil_flame: 'hover',
  quiet_sibyl: 'hover', taperwight: 'hover', court_reaper_wraith: 'hover',
  gloam: 'hover', gloomling: 'hover', lash_maiden: 'scurry',
  quicksilver_shade: 'hover', skinshed_dervish: 'glide', stygian_doll: 'dash',
  kettle_minnow: 'skip', depthkin_lurker: 'glide', bog_dweller: 'crawl',
  stilt_strider: 'wade', spout_hopper: 'spring', rime_skater: 'wade',
  mesa_baboon: 'scurry', baboon_king: 'scurry', yeti: 'march', yeti_alpha: 'march',
  werewolf: 'scurry', hunt_wendigo: 'wade', dooryard_hen: 'dash', feral_hen: 'dash',
  tomb_dove: 'hover', cherub: 'hover', pale_watcher: 'hover', cloud_grazer: 'hover',
  rat_king: 'bound', gutter_rat: 'scamper', warren_rat: 'scamper', fester_rat: 'scamper',
  vermin_tide: 'scamper', squirrel: 'scamper', sounder_boar: 'bound', muck_sow: 'march',
  muck_farrow: 'scamper', pit_mauler: 'bound', the_long_yoke: 'march', cave_gnasher: 'spring',
  gnasher_whelp: 'spring', great_gnasher: 'spring', crag_chorister: 'scurry',
  veilstalker: 'scurry', gloom_stalker: 'scurry',
  bell_ram: 'bound', the_bellwether: 'bound', bell_penitent: 'step', barrow_colossus: 'step',
  glacier_shaman: 'step', chain_warden: 'step', chained_tormentor: 'step',
  anchor_wight: 'step', pit_champion: 'step', goetic_binder: 'step', hellbore_engine: 'default',
  bellows_stoker: 'step', skeletal_mortarman: 'step', chainwright: 'step',
  colossus_shard: 'crawl', fern_stalker: 'bound', verdant_tyrant: 'bound', rootlash_snapper: 'glide',
  court_abomination: 'step', amalgam_horror: 'step', bone_colossus: 'step', deadwake_gravemaw: 'step',
  zombie_crawler: 'crawl', ult_ravenous_husk: 'scurry',
  lumen_wisp: 'hover', palewisp: 'hover', spirit_wisp: 'hover', soul_mote: 'hover',
  mender_sprite: 'hover', lampad_chorister: 'hover', emberwisp: 'hover', ember_wisp: 'hover',
  cinder_sprite: 'hover', flame_sprite: 'hover', flame_core: 'hover', primeval_cinder: 'hover',
  rimewick: 'hover', rimewick_matron: 'hover', soot_veil: 'hover', heat_double: 'hover', lorn_shade: 'hover',
  abyssal_tyrant: 'hover', abyssal_broodling: 'hover', abyssal_crawler: 'dash', abyssal_wretch: 'glide',
  abyssal_render: 'scurry', abyssal_vanguard: 'scurry', imp: 'hover', fulgur_imp: 'hover',
  demonkin_darter: 'hover', archfiend_legate: 'hover', cinder_fiend: 'scurry', searing_spawn: 'dash',
  cavern_shrieker: 'hover', depthkin_seer: 'hover', finger_mage: 'hover', chalice_blood_avatar: 'scurry',
  phantasm: 'hover', surge_echo: 'hover',
  hive_sovereign: 'scurry', hive_royal_guard: 'dash', ult_royal_broodqueen: 'scurry',
  ult_chitin_queen: 'scurry', broodling: 'dash', swarmling: 'dash',
  dune_stalker: 'scurry', spitting_horror: 'scurry', bulwark_scuttler: 'scurry',
  primeval_spawn: 'scurry', depthkin_crawler: 'scurry', marrowgrub: 'inchworm',
  sand_skitterer: 'dash', husk_swarmer: 'dash', spinney_broodling: 'dash',
  vile_spawn: 'dash', blood_mite: 'dash', scuttle_mite: 'dash',
  bauble_golem: 'heavyScuttle', vault_golem: 'step', vault_tick: 'dash', gnomon_lancer: 'scurry',
  rubblekin: 'scurry', stone_sentinel: 'step', sarcophagus_warden: 'step', ushabti_sentinel: 'step',
  ushabti_file: 'step', salt_husk: 'step', spur_harrow: 'march', siege_hulk: 'carry',
  gravity_warden: 'step', starfall_shardling: 'dash', skyglass_lurker: 'scurry', glass_stalker: 'scurry',
  meridian_crawler: 'glide',
  vault_sphinx: 'march', pen_harrower: 'scurry', woodgrouse: 'dash', ptarmigan: 'dash',
  dust_quail: 'dash', strand_piper: 'dash', bog_heron: 'wade', greylag_goose: 'wade',
  plague_carrier: 'bound', sap_sleeper: 'heavyScuttle', cinderback: 'heavyScuttle', wool_aphid: 'scurry',
  gutter_roach: 'dash', cave_cricket: 'leap', ash_hopper: 'leap', mole_cricket: 'heavyScuttle',
  pale_strider: 'glide', dripstone_weaver: 'heavyScuttle', strand_drummer: 'heavyScuttle', shore_crab: 'heavyScuttle',
  land_crab: 'scurry', vent_crab: 'heavyScuttle', kettleback: 'heavyScuttle', hermit_scuttler: 'heavyScuttle',
  gilded_scuttler: 'scurry',
  gorge_gulper: 'hop', shelf_lurker: 'crawl', strangler_maw: 'glide', casket_maw: 'default',
  bloodgorger: 'glide', charnel_glutton: 'glide', plaguefather: 'glide', plague_spitter: 'heavyScuttle',
  plague_bloat: 'march', plague_tendril: 'default', fumelung: 'march', polyp_shepherd: 'glide',
  vile_broodmother: 'march', bloat_mother: 'glide', brood_matron: 'march', bloom_matron: 'glide',
  nightbloom: 'default', maw_bloom: 'default',
  trench_leviathan: 'coil', hunt_knucker: 'coil', urnfather: 'coil', emberwyrm: 'coil',
  vast_constrictor: 'coil', primeval_wyrm_passing: 'coil', snow_swimmer: 'coil', sand_wyrm: 'coil',
  sandmaw_burrower: 'coil', mire_burrower: 'coil', magma_worm: 'coil', marrow_whip: 'coil',
  ant_trail: 'scurry', mudpot_skipper: 'skip', bone_serpent: 'coil', brood_coiler: 'glide',
  basilisk: 'crawl', migration_strider: 'march',
  lord_morgrath: 'crawl', lord_bhorog: 'step', ult_ossuary_leviathan: 'coil',
  spinney_matron: 'scuttle', drumclaw_patriarch: 'scuttle', vent_matron: 'scuttle', false_sovereign: 'heavyScuttle',
  ult_ironshell_goliath: 'heavyScuttle', molting_behemoth: 'scuttle', pressure_hulk: 'scuttle',
  clock_crab: 'scuttle', terrace_warden: 'scuttle', breach_emberkin: 'scurry', breach_rimehusk: 'glide',
  primeval_wyrm_head: 'wyrm', hunt_chimera: 'bound', siegeback_aurochs: 'march', roost_dragon: 'march',
  stormcrown_caller: 'default', hell_trebuchet: 'default', pavise_crab: 'scuttle',
  primeval_ironbell: 'carry', panoply_saint: 'suspend', glassguard_sentinel: 'step', powder_wagon: 'roll',
  canopic_palanquin: 'carry', frost_bier: 'carry', toll_wretch: 'glide', sloughed_colossus: 'coil',
  titan_cindergait: 'trudge', tide_whelk: 'glide', mortar_whelk: 'glide', scree_skitter: 'scurry',
  vigil_seal: 'suspend', altar_taper: 'suspend', wickling: 'scurry', wax_chandler: 'step', candle_shrine: 'default', glowworm_grub: 'grub',
  gloom_coach: 'roll', blood_cortege: 'roll', vigil_altarpiece: 'suspend', pallbearer: 'step',
  prism_lancer: 'default', shard_gardener: 'scuttle', candelabrum_hulk: 'step',
  caul_tick: 'scuttle', dream_tick: 'scuttle', amnion_creeper: 'crawl', seep_burrower: 'scuttle',
  vein_glutton: 'glide', tract_worm: 'coil', vat_sow: 'glide', pyloric_warden: 'crawl',
  power_of_the_bastion: 'step', radiant_sentinel: 'step', dominion_scales: 'step',
  censer_warden: 'step', reliquary_ark: 'step',
  zombie: 'step', dire_wolf: 'bound', court_hex_wraith: 'hover', garden_snail: 'glide',
  target_dummy: 'post', mire_leech: 'glide',
  arcane_familiar: 'scamper', boulderback: 'march', feral_aurochs: 'bound', ash_whelp: 'bound',
  meadow_hare: 'hop', jerboa: 'hop', reed_frog: 'hop', marsh_toad: 'hop',
  giant_maggot: 'grub', maggot_queen: 'grub', rockgrub: 'grub', banded_slug: 'glide',
  snapping_terrapin: 'crawl', blind_salamander: 'crawl', hooded_spitter: 'coil',
  sylvan_sapling: 'step', mushroomling: 'hop', briar_beast: 'bound', gourdling: 'crawl',
  rootwild_rhizarch: 'crawl', root_snarl: 'default', spore_sac: 'default', treant_bough: 'default',
  charnel_ghoul: 'scurry', deadwake_ghoul: 'scurry', gorged_ghoul: 'longStep',
  deadwake_plague_bearer: 'step', patient_zero: 'step', deadwake_hollow_choir: 'hover',
  bombard_demon: 'dash', conclave_blood_demon: 'hover', pit_lord: 'step',
  the_antipode: 'longStep', gilded_scamp: 'dash', gilded_hoarder: 'longStep',
  shepherds_hound: 'scamper', broken_ewe: 'bound', wool_sheep: 'bound', plow_ox: 'march',
  root_wraith: 'default', marshal_morgrath: 'crawl', pox_bearer: 'step',
  barrow_shambler: 'step', verminkin_broodpriest: 'step', tidewrack_shambler: 'step',
  maze_bull: 'step', rootwild_coilmaw: 'default',
  wayward_vanguard: 'longStep', wayward_mender: 'longStep', wayward_arcanist: 'longStep',
  townsfolk_smith: 'step', townsfolk_innkeep: 'step', townsfolk_questgiver: 'step', townsfolk_oracle: 'step',
  stillwater_basin: 'default', marrow_wellspring: 'default', marrow_brinepool: 'default', mooring_stone: 'default',
  marrow_bole: 'default', marrow_sporecrown: 'default', marrow_gorebloom: 'default', pack_stone: 'default',
  marrow_gloamheart: 'default', marrow_cinderseam: 'default', barrow_stone: 'default', stonefather_menhir: 'default',
  townsfolk_tracker: 'step', townsfolk_caravanner: 'step', townsfolk_resident_matron: 'step',
  townsfolk_resident_crofter: 'step', townsfolk_resident_scribe: 'step', townsfolk_harbormaster: 'step',
  townsfolk_chandler: 'step', merc_captain: 'step', townsfolk_patron: 'step', townsfolk_lodger: 'step',
  borough_villager: 'step', borough_warden: 'step',
  wayward_scout: 'longStep', deadwake_gravewretch: 'longStep', deadwake_revenant_knight: 'longStep',
  deadwake_grave_wight: 'longStep', barrow_wight: 'longStep', caparison_arbalist: 'scurry',
  gnasher_hopper: 'scurry', gnasher_prodder: 'scurry', hollow_huntsman: 'longStep',
  magpie_snatch: 'scurry', magpie_shrikeblade: 'scurry', nimbus_shepherd: 'longStep',
  the_factor: 'longStep', pyre_acolyte: 'longStep', storm_acolyte: 'longStep',
  conclave_cultist: 'step', goblin_shaman: 'scurry', descent_delver: 'step',
  depthkin_brute: 'longStep', deadwake_bonecaller: 'longStep', deadwake_pale_shepherd: 'longStep',
  goblin_warboss: 'longStep', beastkin_warbringer: 'longStep', warband_chieftain: 'longStep',
  goblin_chief: 'scurry', camp_bannerman: 'longStep', grind_bannerman: 'longStep',
  lich_marshal: 'longStep', toll_king: 'longStep', gnoll_matron: 'longStep',
  gnoll_longshot: 'scurry', gnoll_impaler: 'scurry', hobgoblin_taskmaster: 'longStep',
  skeletal_fire_spellsword: 'longStep', skeletal_cold_spellsword: 'longStep', skeletal_storm_spellsword: 'longStep',
  skeletal_venom_spellsword: 'longStep', skeletal_assassin: 'longStep', skeletal_duelist: 'longStep',
  barrow_swordsaint: 'longStep', skeletal_sentinel: 'longStep', skeletal_cleric: 'longStep',
  grave_shaman: 'longStep', gravecaller: 'longStep', crypt_lich: 'drift',
  crimp_captain: 'longStep', press_ganger: 'longStep', gutter_shiv: 'longStep',
  caravan_cart: 'roll', caravan_master: 'longStep', compact_tallykeeper: 'longStep',
  wayfarer_pilgrim: 'longStep', wayfarer_hunter: 'longStep', drove_reeve: 'longStep',
  barrow_watchman: 'longStep', barrow_gravemaker: 'longStep', barrow_lich: 'drift',
  ult_sanctus_sentinel: 'longStep', ult_ossuary_warden: 'longStep', ult_charnel_dreadknight: 'longStep',
  crusade_standard_bearer: 'longStep', crusade_arbalest: 'longStep', crusade_marshal: 'longStep',
  bandit_fusilier: 'longStep', bandit_matchlock: 'longStep', crusade_culverin: 'longStep',
  steppe_ronin: 'longStep', bandit_wardcaster: 'longStep', unmaker_acolyte: 'longStep',
  tithe_reaper: 'longStep', marshal_molochai: 'longStep', lord_molochai: 'longStep',
  marshal_surtash: 'longStep', marshal_vormaul: 'longStep', marshal_bhorog: 'longStep',
  horn_thegn: 'longStep', sleepless_warden: 'longStep', levin_thegn: 'longStep',
  hunt_draugr: 'march', first_dynast: 'drift', ult_woken_hollow: 'drift',
  seam_ripper: 'longStep', graft_chirurgeon: 'longStep', ossein_lancer: 'longStep',
  amalgam_necromancer: 'step', amalgam_bonelord: 'longStep', amalgam_gravewarden: 'longStep',
  skeletal_pyromancer: 'longStep', skeletal_cryomancer: 'longStep', skeletal_stormcaller: 'longStep',
  skeletal_venomancer: 'longStep', ossuary_lich: 'longStep', skeletal_phylactery: 'default',
  winter_king: 'longStep', winter_herald: 'longStep', hoarfrost_lancer: 'longStep',
  avalanche_herald: 'longStep', frost_witch: 'longStep', hoarfrost_wight: 'glide',
  gnoll_pyrekeeper: 'longStep', fire_cultist: 'longStep', ember_shepherd: 'longStep',
  pyroclast_magus: 'longStep', volatile_zealot: 'dash', ruin_chanter: 'longStep',
  drowned_oarsman: 'longStep', barnacle_knight: 'longStep', sunken_courtier: 'longStep',
  tidebound_regent: 'glide', farshore_warden: 'glide', vampire_countess: 'glide',
  vampire_thrall: 'longStep', blood_cardinal: 'longStep', feeding_thrall: 'scurry',
  night_hunter: 'dash', umbral_footpad: 'dash', umbral_whisper: 'glide',
  hill_giant: 'step', frost_giant: 'step', troll_mauler: 'step',
  troll_cairncaller: 'step', troll_bridgewarden: 'step', cindermaw_toolthief: 'step',
  grave_hag: 'longStep', mire_hag: 'longStep', crowfeather_piper: 'longStep',
  blowgun_wretch: 'longStep', spore_caller: 'longStep', verminkin_skulker: 'scurry',
  beastkin_gorer: 'longStep', beastkin_chaser: 'scurry', beastkin_flayer: 'scurry',
  beastkin_impaler: 'longStep', beastkin_earthshaker: 'longStep', beastlord_khan: 'longStep',
  beastkin_ritualist: 'longStep', beastkin_horncaller: 'longStep', gnoll_howler: 'longStep',
  gnoll_prowler: 'scurry', gnoll_ravener: 'scurry', gnoll_bonepicker: 'scurry',
  gaff_wrangler: 'longStep', bandit_trapsmith: 'longStep', gnoll_trapper: 'scurry',
  ashen_houndmaster: 'longStep', shadow_bailiff: 'longStep', drowned_hauler: 'longStep',
  bandit_keeper: 'longStep', miasma_piper: 'longStep', ninth_haruspex: 'longStep',
  goblin_sapper: 'scurry', bandit_grenadier: 'longStep', bandit_powder_witch: 'longStep',
  mirage_dancer: 'dash', sun_priest: 'longStep', mirage_khagan: 'longStep',
  hex_scrivener: 'longStep', dusk_advocate: 'longStep', ledger_arbiter: 'longStep',
  hex_weaver: 'longStep', transfusion_acolyte: 'longStep', amalgam_fleshweaver: 'longStep',
  cistern_crone: 'hover', meteor_herald: 'longStep', cinder_chorister: 'longStep',
  tempo_drummer: 'wade', vent_shaman: 'wade', scald_lancer: 'wade',
  cadence_fencer: 'longStep', cadence_cantor: 'longStep', cadence_maestro: 'longStep',
  vermin_piper: 'scurry', warband_skald: 'longStep', brine_cantor: 'hover',
  gearwright_wreck: 'default', chime_crystal: 'default', tempo_crystal: 'default',
  dread_fiend: 'scurry', abyssal_flayer: 'scurry', balor_warlord: 'march', hellion_tyrant: 'march',
  brimstone_cantor: 'longStep', doomherald: 'longStep', vent_priest: 'longStep',
  emberkin_matriarch: 'march', hellgate_caller: 'hover',
  bone_altar: 'default', ember_rift: 'default', breach_scar: 'default',
  canopic_jackal: 'longStep', canopic_vizier: 'longStep', canopic_bearer: 'longStep',
  canopic_ape: 'march', sand_regent: 'march', sirocco_hourglass_diviner: 'hover',
  heartwood_shepherd: 'march', season_king: 'march',
})) assert.equal(motionKind(id, fieldDesign(id)!.family, false), expected);
assert.equal(motionKind('arcane_familiar', 'Beast', true), 'hover');
for (const id of ['first_dynast', 'ult_woken_hollow']) {
  const kind = motionKind(id, fieldDesign(id)!.family, !!MONSTERS[id].levitates);
  assert.ok(hasHoverLift(kind) && MOTION[kind].cycle > 0 && articulated.has(id), id);
}
assert.ok(hasHoverLift('hover') && !hasHoverLift('glide'));
assert.equal(livingBeat('target_dummy', 10, 1), undefined);
assert.equal(strideFrame('target_dummy', 0, 1), undefined);
assert.equal(strideFrame('chitin_alate', 0, 1), undefined);
for (const offset of [-2, 0, 7.5]) {
  const progress = cycleProgress(.3, offset);
  assert.ok(progress >= 0 && progress < 1);
  assert.ok(Math.abs(progress - cycleProgress(.3 + 2 * Math.PI, offset)) < 1e-12);
}
assert.ok(Math.abs(MOTION.scurry.cycle / MOTION.scuttle.cycle - 3) < 1e-9);
// The lure and the feet stay on one distance clock. Longer steps must
// neither thin the cache nor change the resting double flash.
assert.ok(MOTION.heavyScuttle.cycle > MOTION.scuttle.cycle * 1.5);
assert.equal(livingPeriods.get('false_sovereign'), 3.8);
assert.ok(strideSamples('false_sovereign') >= 48);
assert.equal(MOTION.suspend.cycle, 0);
assert.ok(MOTION.grub.cycle > MOTION.coil.cycle * 1.5);
for (const id of ['giant_maggot', 'maggot_queen', 'rockgrub']) {
  assert.ok(articulated.get(id)! >= 3.5);
}
for (let i = 0; i < BEATS; i++) {
  const phase = i * 2 * Math.PI / BEATS;
  for (let ring = 0; ring < 7; ring++) {
    const idle = grubRing(phase, undefined, ring);
    assert.equal(idle.shift, 0);
    assert.ok(idle.swell >= 0 && idle.swell < .07);
    const a = grubRing(undefined, phase, ring);
    const b = grubRing(undefined, phase, ring + 1);
    assert.ok(23 + b.shift - a.shift > 14, 'grub folds crossed');
    assert.ok(Math.abs(grubRing(undefined, phase + 2 * Math.PI, ring).shift - a.shift) < 1e-10);
  }
}
assert.ok(grubRing(undefined, 2, 3).swell > .18);
for (const [id, period] of articulated) {
  const kind = motionKind(id, fieldDesign(id)!.family, false);
  assert.ok(MOTION[kind].cycle > 0, id + ' needs a travel cycle');
  assert.equal(livingPeriods.get(id), period);
  assert.equal(strideFrame(id, 0, .49), undefined);
  const count = strideSamples(id);
  assert.ok(count >= STRIDE_FRAMES * 4 && count <= 240, id);
  for (let step = 0; step < count; step++) {
    const phase = step * 2 * Math.PI / count;
    const expected = step / (count / STRIDE_FRAMES);
    assert.equal(strideFrame(id, phase, .5), expected);
    assert.equal(strideFrame(id, phase + 2 * Math.PI, 1), expected);
    assert.equal(strideFrame(id, phase - 2 * Math.PI, 1), expected);
  }
}
for (let i = 0; i < STRIDE_FRAMES; i++) {
  const phase = i * 2 * Math.PI / STRIDE_FRAMES;
  const front = footfall(phase, 1, 0), other = footfall(phase, -1, 0);
  assert.deepEqual(front, footfall(phase, -1, 1));
  assert.deepEqual(front, footfall(phase, 1, 2));
  assert.equal(front.reach, -other.reach);
  assert.equal(front.lift * other.lift, 0);
}
assert.equal(footfall(Math.PI / 2, 1, 0).lift, 0);
assert.equal(footfall(3 * Math.PI / 2, 1, 0).lift, 1);
for (const [id, period] of livingPeriods) {
  assert.ok(fieldDesign(id), id);
  const seen = new Set<number>();
  const count = idleSamples(id);
  if (independentPeriods.has(id)) assert.equal(strideFrame(id, 1, 1), undefined);
  if (articulated.has(id) || flightPeriods.has(id) || independentPeriods.has(id)) assert.ok(count / period >= 60 - 1e-9, id);
  for (let i = 0; i < count * 2; i++) {
    const t = (i + .5) * period / (count * 2);
    const beat = livingBeat(id, t, 7)!;
    assert.ok(beat >= 0 && beat < BEATS, id);
    assert.equal(scaleBeat(beat, true), beat);
    assert.equal(trailBeat(id, beat, true), beat);
    assert.ok(Math.abs(scaleBeat(beat, false)! - beat) < .5);
    assert.equal(livingBeat(id, t + period, 7), beat, id);
    seen.add(beat);
  }
  assert.equal(seen.size, count, id);
  assert.notEqual(livingBeat(id, 0, 7), livingBeat(id, 0, 8), id);
}
for (const id of ['mudpot_skipper', 'ant_trail', 'marrow_whip', 'snow_swimmer', 'bone_serpent']) {
  const beat = livingBeat(id, .017, 0);
  assert.equal(trailBeat(id, beat, false), beat, id);
  assert.equal(trailBeat(id, undefined, false), undefined);
}
// A hovering flier keeps the same clock when ground displacement changes.
for (const [id, period] of flightPeriods) {
  const actor = spawn(id);
  assert.equal(motionKind(id, fieldDesign(id)!.family, actor.flying || actor.levitates), 'hover', id);
  assert.equal(livingPeriods.get(id), period);
  assert.equal(strideFrame(id, 1, 1), undefined);
  const samples = new Set(Array.from({ length: 60 }, (_, i) => livingBeat(id, i / 60, 7)));
  assert.equal(samples.size, 60, id + ' held wing frames');
  w.actors.pop();
}
assert.deepEqual(wingBeat(undefined, 4), { sweep: 0, fold: 0, tip: 0, fan: 0, bank: 0 });
for (const strokes of [2, 3, 4, 5, 6]) {
  for (let i = 0; i < 120; i++) {
    const phase = i * Math.PI / 60;
    const a = wingBeat(phase, strokes, .8), b = wingBeat(phase + 2 * Math.PI, strokes, .8);
    assert.ok(a.fold >= 0 && a.fold <= 1);
    for (const key of Object.keys(a) as (keyof typeof a)[]) assert.ok(Math.abs(a[key] - b[key]) < 1e-12);
  }
  assert.ok(wingBeat(Math.PI, strokes, 1).fold < 1e-9);
}
// One hind, one fore, then the other side. Two hooves always support
// the body. Check the wrap as well as the four individual lift peaks.
const feet = [[1, false], [1, true], [-1, false], [-1, true]] as const;
for (const [j, [side, fore]] of feet.entries()) {
  const peak = hoofStep(2 * Math.PI * (.825 + j / 4), side, fore);
  assert.ok(peak.lift > .999 && Math.abs(peak.reach) < .001);
}
for (let i = 0; i < 120; i++) {
  const phase = Math.PI * i / 60;
  const steps = feet.map(([side, fore]) => hoofStep(phase, side, fore));
  assert.ok(steps.filter(s => s.lift === 0).length >= 2);
  for (const [j, [side, fore]] of feet.entries()) {
    const next = hoofStep(phase + Math.PI / 60, side, fore);
    assert.ok(Math.abs(steps[j].reach - next.reach) < .08 && Math.abs(steps[j].lift - next.lift) < .08);
  }
}
for (let i = 0; i < 120; i++) {
  const phase = i * Math.PI / 60;
  const a = golemStep(phase, 1), b = golemStep(phase, -1);
  assert.equal(a.reach, -b.reach);
  assert.equal(a.swing, -b.swing);
  assert.equal(a.lift * b.lift, 0);
  assert.equal(a.curl * b.curl, 0);
  if (Math.abs(a.reach) > .5) assert.ok(a.swing * a.reach < 0);
}
// The nozzle flares after the bellows close. With no living clock the
// two painting passes use the original attack and corpse positions.
{
  const brush = ink({} as CanvasRenderingContext2D, 1);
  assert.deepEqual(stokerPump(brush), { fold: 1, flare: 0, x: 65, y: 64 });
  brush.phase = 2.04;
  const compressed = stokerPump(brush);
  brush.phase = 2.69;
  const vented = stokerPump(brush);
  assert.ok(vented.fold > compressed.fold && vented.flare > compressed.flare);
}
// A fin mounted along the spine follows the tangent, including at wrap.
assert.deepEqual(swimLine(undefined, 50, 150, 45), { y: 0, turn: 0 });
for (let i = 0; i < 60; i++) {
  const phase = i * Math.PI / 30;
  assert.deepEqual(swimLine(phase, 0, 150, 45), { y: 0, turn: 0 });
  for (const x of [30, 80, 150]) {
    const line = swimLine(phase, x, 150, 45);
    const loop = swimLine(phase + Math.PI * 2, x, 150, 45);
    const slope = (swimLine(phase, x - .01, 150, 45).y - swimLine(phase, x + .01, 150, 45).y) / .02;
    assert.ok(Math.abs(line.y - loop.y) < 1e-9 && Math.abs(line.turn - Math.atan(slope)) < 1e-6);
  }
}
// The feet must be clear at the apex and planted for the compression.
for (let i = 0; i < 120; i++) {
  const phase = i * Math.PI / 60;
  const legs = springLegs(phase), next = springLegs(phase + Math.PI * 2);
  assert.equal(legs.load * legs.tuck, 0);
  assert.ok(Math.abs(legs.kick) <= 1 + 1e-12 && (i <= 60 || legs.kick === 0));
  for (const key of ['load', 'tuck', 'kick'] as const) assert.ok(Math.abs(legs[key] - next[key]) < 1e-8);
}
assert.equal(springLegs(Math.PI / 2).tuck, 1);
assert.equal(springLegs(3 * Math.PI / 2).load, 1);
// A weight attached to the far link must never float free of the chain.
for (let i = 0; i < 120; i++) {
  const phase = i * Math.PI / 60;
  let x = 45, y = 59;
  const weight = swingChain(x, y, 5, 14, .39, phase, .48, (j, u, v) => {
    assert.ok(Math.abs(Math.hypot(x - u, y - v) - (j ? 14 : 0)) < 1e-8);
    x = u; y = v;
  });
  assert.equal(x, weight.x);
  assert.equal(y, weight.y);
  const loop = swingChain(45, 59, 5, 14, .39, phase + 2 * Math.PI, .48, () => {});
  assert.ok(Math.hypot(loop.x - x, loop.y - y) < 1e-8);
}
for (const id of marchPeriods.keys()) {
  assert.equal(motionKind(id, fieldDesign(id)!.family, false), 'march', id);
  assert.ok(articulated.has(id), id);
}
// The curve is articulated in fixed-length links. Each fold must span the
// trunk at its own point on that curve, even at the tightest turn.
for (let i = 0; i < 48; i++) {
  const phase = Math.PI * i / 24;
  const brush = ink({} as CanvasRenderingContext2D, 0, 'art', [], false, phase);
  assert.deepEqual(hoofPose(brush, 1, 1, 22, 12), { reach: 0, lift: 0 });
  let arc = 0, folds = 0;
  let path: number[] = [];
  brush.cord = (_col, _w, ...points) => {
    path = points;
    for (let j = 2; j < path.length; j += 2) arc += Math.hypot(path[j] - path[j - 2], path[j + 1] - path[j - 1]);
  };
  brush.l = (_col, _w, x1, y1, x2, y2) => {
    const j = ++folds * 4;
    assert.ok(Math.abs((x1 + x2) / 2 - path[j]) < 1e-6);
    assert.ok(Math.abs((y1 + y2) / 2 - path[j + 1]) < 1e-6);
  };
  swingTrunk(brush, '#976642', '#62493a', 25, 24, 143, .34, .72, 2.15);
  assert.ok(Math.abs(arc - 143) < 1e-6 && folds === 5);
}
// Holding a pose for several display ticks is especially visible at these
// creatures' base speeds. Slowing a contraction must not cost smoothness.
for (const id of ['giant_maggot', 'maggot_queen', 'rockgrub', 'garden_snail', 'prism_snail',
  'dripstone_snail', 'banded_slug', 'marrow_leech', 'mire_leech', 'horned_viper', 'heath_adder',
  'primeval_wyrm_head', 'hunt_chimera', 'twinmaw_ettin', 'goblin_colossus', 'pavise_crab',
  'ordnance_master', 'hollow_bannerman', 'thurible_bearer', 'effigy_porter', 'cistern_warden', 'tomb_regent',
  'lord_morgrath', 'lord_bhorog', 'ult_ossuary_leviathan', 'spinney_matron',
  'drumclaw_patriarch', 'vent_matron', 'false_sovereign',
  'molting_behemoth', 'pressure_hulk', 'clock_crab', 'terrace_warden', 'ult_ironshell_goliath',
  'breach_emberkin', 'breach_rimehusk',
  ...fatherPeriods.keys(),
  'wayward_vanguard', 'wayward_mender', 'wayward_arcanist',
  'townsfolk_patron', 'townsfolk_lodger', 'borough_villager', 'borough_warden',
  'wayward_scout', 'deadwake_gravewretch', 'deadwake_revenant_knight',
  'deadwake_grave_wight', 'barrow_wight', 'caparison_arbalist',
  'gnasher_hopper', 'gnasher_prodder', 'hollow_huntsman',
  'magpie_snatch', 'magpie_shrikeblade', 'nimbus_shepherd',
  'the_factor', 'pyre_acolyte', 'storm_acolyte',
  'goblin_shaman',
  'depthkin_brute', 'deadwake_bonecaller', 'deadwake_pale_shepherd',
  'goblin_warboss', 'beastkin_warbringer', 'warband_chieftain',
  'goblin_chief', 'camp_bannerman', 'grind_bannerman',
  'lich_marshal', 'toll_king', 'gnoll_matron',
  'gnoll_longshot', 'gnoll_impaler', 'hobgoblin_taskmaster',
  'skeletal_fire_spellsword', 'skeletal_cold_spellsword', 'skeletal_storm_spellsword',
  'skeletal_venom_spellsword', 'skeletal_assassin', 'skeletal_duelist',
  'barrow_swordsaint', 'skeletal_sentinel', 'skeletal_cleric',
  'grave_shaman', 'gravecaller', 'crypt_lich',
  'crimp_captain', 'press_ganger', 'gutter_shiv',
  'caravan_cart', 'caravan_master', 'compact_tallykeeper',
  'wayfarer_pilgrim', 'wayfarer_hunter', 'drove_reeve',
  'barrow_watchman', 'barrow_gravemaker', 'barrow_lich',
  'ult_sanctus_sentinel', 'ult_ossuary_warden', 'ult_charnel_dreadknight',
  'crusade_standard_bearer', 'crusade_arbalest', 'crusade_marshal',
  'bandit_fusilier', 'bandit_matchlock', 'crusade_culverin',
  'steppe_ronin', 'bandit_wardcaster', 'unmaker_acolyte',
  'tithe_reaper', 'marshal_molochai', 'lord_molochai', 'marshal_surtash', 'marshal_vormaul', 'marshal_bhorog',
  'horn_thegn', 'sleepless_warden', 'levin_thegn', 'hunt_draugr', 'first_dynast', 'ult_woken_hollow',
  'seam_ripper', 'graft_chirurgeon', 'ossein_lancer', 'amalgam_bonelord', 'amalgam_gravewarden',
  'skeletal_pyromancer', 'skeletal_cryomancer', 'skeletal_stormcaller', 'skeletal_venomancer', 'ossuary_lich',
  'winter_king', 'winter_herald', 'hoarfrost_lancer', 'avalanche_herald', 'frost_witch', 'hoarfrost_wight',
  'gnoll_pyrekeeper', 'fire_cultist', 'ember_shepherd', 'pyroclast_magus', 'volatile_zealot', 'ruin_chanter',
  'drowned_oarsman', 'barnacle_knight', 'sunken_courtier', 'tidebound_regent', 'farshore_warden', 'vampire_countess',
  'vampire_thrall', 'blood_cardinal', 'feeding_thrall', 'night_hunter', 'umbral_footpad', 'umbral_whisper',
  'hill_giant', 'frost_giant', 'troll_mauler', 'troll_cairncaller', 'troll_bridgewarden', 'cindermaw_toolthief',
  'grave_hag', 'mire_hag', 'crowfeather_piper', 'blowgun_wretch', 'spore_caller', 'verminkin_skulker',
  'beastkin_gorer', 'beastkin_chaser', 'beastkin_flayer', 'beastkin_impaler', 'beastkin_earthshaker', 'beastlord_khan',
  'beastkin_ritualist', 'beastkin_horncaller', 'gnoll_howler', 'gnoll_prowler', 'gnoll_ravener', 'gnoll_bonepicker',
  'gaff_wrangler', 'bandit_trapsmith', 'gnoll_trapper', 'ashen_houndmaster', 'shadow_bailiff', 'drowned_hauler',
  'bandit_keeper', 'miasma_piper', 'ninth_haruspex', 'goblin_sapper', 'bandit_grenadier', 'bandit_powder_witch',
  'mirage_dancer', 'sun_priest', 'mirage_khagan', 'hex_scrivener', 'dusk_advocate', 'ledger_arbiter',
  'hex_weaver', 'transfusion_acolyte', 'amalgam_fleshweaver', 'meteor_herald', 'cinder_chorister',
  'tempo_drummer', 'vent_shaman', 'scald_lancer', 'cadence_fencer', 'cadence_cantor',
  'cadence_maestro', 'vermin_piper', 'warband_skald',
  'dread_fiend', 'abyssal_flayer', 'brimstone_cantor', 'doomherald', 'vent_priest',
  'canopic_jackal', 'canopic_vizier', 'canopic_bearer',
  'charnel_ghoul', 'deadwake_ghoul', 'gorged_ghoul', 'deadwake_plague_bearer', 'patient_zero', 'bombard_demon', 'pit_lord',
  'the_antipode', 'gilded_scamp', 'gilded_hoarder',
  'shepherds_hound', 'broken_ewe', 'wool_sheep',
  'plow_ox', 'maze_bull', 'marshal_morgrath',
  'pox_bearer', 'barrow_shambler', 'verminkin_broodpriest',
  'tidewrack_shambler',
  'bone_steed', 'dusk_rider', 'caparison_destrier',
  'warg', 'goblin_wolfrider', 'goblin_whelpsling',
  'taiga_elk', 'sapbleeder', 'whistle_marmot',
  'arcane_familiar', 'perigee_hound', 'grave_mite',
  'emberling', 'smoulderling', 'cinderling', 'cinderkin',
  'ash_wretch', 'lash_maiden', 'skinshed_dervish', 'stygian_doll',
  'kettle_minnow', 'depthkin_lurker', 'bog_dweller', 'stilt_strider', 'spout_hopper',
  'rime_skater', 'mesa_baboon', 'baboon_king', 'yeti', 'yeti_alpha',
  'werewolf', 'hunt_wendigo', 'dooryard_hen', 'feral_hen',
  'rat_king', 'gutter_rat', 'warren_rat', 'fester_rat', 'vermin_tide', 'squirrel',
  'sounder_boar', 'muck_sow', 'muck_farrow', 'pit_mauler', 'feral_aurochs', 'the_long_yoke',
  'cave_gnasher', 'gnasher_whelp', 'great_gnasher', 'crag_chorister', 'veilstalker', 'gloom_stalker',
  'bell_ram', 'the_bellwether', 'bell_penitent', 'barrow_colossus',
  'glacier_shaman', 'chain_warden', 'chained_tormentor', 'anchor_wight',
  'pit_champion', 'goetic_binder', 'bellows_stoker', 'skeletal_mortarman',
  'chainwright',
  'colossus_shard', 'fern_stalker', 'verdant_tyrant', 'rootlash_snapper',
  'court_abomination', 'amalgam_horror', 'bone_colossus', 'deadwake_gravemaw', 'zombie_crawler', 'ult_ravenous_husk',
  'abyssal_crawler', 'abyssal_wretch', 'abyssal_render', 'abyssal_vanguard',
  'cinder_fiend', 'searing_spawn', 'chalice_blood_avatar',
  'hive_sovereign', 'hive_royal_guard', 'ult_royal_broodqueen',
  'ult_chitin_queen', 'broodling', 'swarmling',
  'dune_stalker', 'spitting_horror', 'bulwark_scuttler',
  'primeval_spawn', 'depthkin_crawler', 'marrowgrub',
  'sand_skitterer', 'husk_swarmer', 'spinney_broodling',
  'vile_spawn', 'blood_mite', 'scuttle_mite',
  'bauble_golem', 'vault_golem', 'vault_tick', 'gnomon_lancer',
  'rubblekin', 'stone_sentinel', 'sarcophagus_warden', 'ushabti_sentinel',
  'ushabti_file', 'salt_husk', 'spur_harrow', 'siege_hulk',
  'gravity_warden', 'starfall_shardling', 'skyglass_lurker', 'glass_stalker',
  'meridian_crawler',
  'vault_sphinx', 'pen_harrower', 'woodgrouse', 'ptarmigan', 'dust_quail', 'strand_piper', 'bog_heron', 'greylag_goose',
  'plague_carrier', 'sap_sleeper', 'cinderback', 'wool_aphid',
  'gutter_roach', 'cave_cricket', 'ash_hopper', 'mole_cricket',
  'pale_strider', 'dripstone_weaver', 'strand_drummer', 'shore_crab',
  'land_crab', 'vent_crab', 'kettleback', 'hermit_scuttler',
  'gilded_scuttler',
  'gorge_gulper', 'shelf_lurker', 'strangler_maw', 'bloodgorger', 'charnel_glutton',
  'plaguefather', 'plague_spitter', 'polyp_shepherd', 'bloat_mother', 'bloom_matron',
  'primeval_ironbell', 'bell_keeper', 'toll_wretch', 'glassguard_sentinel', 'sloughed_colossus',
  'fruiting_titan', 'canopic_palanquin', 'powder_wagon', 'frost_bier',
  'dominion_scales', 'reliquary_ark', 'hooded_spitter', 'coil_matriarch', ...marchPeriods.keys(), 'gloam_courser', 'ult_verdant_hart']) {
  // Largest natural specimen is the worst case for held poses. Pass
  // the scale explicitly so the assertion never depends on a random roll.
  const scale = MONSTERS[id].scaleVariance?.[1] ?? 1;
  const actor = w.createMonster(id, 3, 'enemy', undefined, { scale });
  const kind = motionKind(id, fieldDesign(id)!.family, false);
  const speed = actor.sheet.get('moveSpeed');
  const samples = new Set<number>();
  for (let tick = 0; tick < 60; tick++) {
    const phase = (speed * tick / 60) * 2 * Math.PI / (actor.radius * MOTION[kind].cycle);
    samples.add(Math.floor(phase / (2 * Math.PI)) * STRIDE_FRAMES + strideFrame(id, phase, 1)!);
  }
  assert.ok(samples.size >= 48, id + ' held poses at base speed: ' + samples.size);
}
// Only the face and cap remain at the root of the Mushroomling drawing.
// Inspect the same brush in neutral, idle, and travel so a released stride
// cannot sprout the old pair of feet.
// Flames loop independently within one draft. A parked carriage has no moving tread.
{
  const brush = ink({} as CanvasRenderingContext2D, 0);
  // A spark only travels away from its socket. Both sides of the reset are invisible.
  for (const offset of [0, 1.3, -2.7]) {
    let previous = -1;
    for (let i = 0; i < 60; i++) {
      const angle = offset + i * Math.PI / 30;
      const spark = emberDrift(angle, offset);
      assert.ok(spark.distance > previous && spark.size >= 0);
      assert.ok(Math.abs(spark.size - emberDrift(angle + 2 * Math.PI, offset).size) < 1e-10);
      previous = spark.distance;
    }
    assert.equal(emberDrift(offset, offset).size, 0);
    assert.ok(emberDrift(offset - .0001, offset).size < 1e-7);
  }
  assert.deepEqual(firelight(brush), { lean: 0, lift: 0, curl: 0 });
  const bands: number[] = [];
  brush.l = (_color, _width, x) => { bands.push(x); };
  brush.fleck = () => {};
  brush.phase = 1.2;
  const a = firelight(brush, 1);
  assert.notEqual(a.curl, firelight(brush, -1).curl);
  brush.phase += Math.PI * 2;
  const b = firelight(brush, 1);
  for (const k of ['lean', 'lift', 'curl'] as const) assert.ok(Math.abs(a[k] - b[k]) < 1e-10);
  wheelBands(brush, 0, 0, 33, 2, '#fff');
  assert.equal(bands.length, 0);
  brush.phase = undefined;
  for (const turns of [2, 3]) {
    for (const phase of [.2, .22]) {
      brush.stride = phase;
      wheelBands(brush, 0, 0, 33, turns, '#fff');
    }
    const n = turns === 2 ? 5 : 4;
    assert.equal(bands.length, 2 * n);
    for (let i = 0; i < n; i++) assert.ok(bands[n + i] > bands[i], 'rim travelling backwards');
    bands.length = 0;
  }
}

const button = fieldDesign('mushroomling')!;
for (const [phase, stride] of [[undefined, undefined], [2, undefined], [undefined, 2]]) {
  const brush = ink({} as CanvasRenderingContext2D, 0, 'art', [], false, phase, stride);
  const roots: number[] = [];
  brush.at = (x) => { roots.push(x); };
  brush.pair = () => assert.fail('Mushroomling drew paired legs');
  button.paint(brush);
  assert.equal(roots.length, 2);
}
for (const id of ['den_matron', 'den_whelp', 'dire_wolf', 'moon_howler', 'rime_hound', 'fen_hound',
  'alpha_stalker', 'marsh_stalker', 'emerald_prowler', 'murk_prowler', 'hunt_barghest', 'ult_primeval_alpha',
  'hellhound', 'cinder_hound', 'ash_whelp', 'cinder_jackal', 'barrow_hound', 'gravemaw_hound']) {
  assert.equal(motionKind(id, fieldDesign(id)!.family, false), 'bound', id);
  assert.ok(articulated.has(id), id);
}
// Measure the Dune Stalker's tail independently of the body's translation.
// The five joints must neither stretch nor let the barb hook a planted foot.
{
  const design = fieldDesign('dune_stalker')!;
  const lengths = [Math.hypot(35, 15), Math.hypot(32, 31), Math.hypot(7, 36), Math.hypot(17, 29), Math.hypot(39, 8)];
  for (const moving of [false, true]) for (let i = 0; i < 96; i++) {
    const angle = 2 * Math.PI * i / 96;
    const brush = ink({} as CanvasRenderingContext2D, Math.sin(angle) * (moving ? 1 : .68),
      'art', [], false, moving ? undefined : angle, moving ? angle : undefined);
    const joints: number[] = [];
    let tip = 0;
    brush.pair = brush.oval = () => {};
    brush.cord = (_col, _w, x, y, u, v) => { joints.push(Math.hypot(u - x, v - y)); };
    let offset = 0, turn = 0;
    brush.at = (x, y, rot, draw) => {
      const previous = offset;
      offset += x * Math.sin(turn) + y * Math.cos(turn);
      turn += rot;
      draw();
      turn -= rot;
      offset = previous;
    };
    brush.hook = (_col, _w, _x, _y, _u, _v, x, y) => {
      tip = offset + x * Math.sin(turn) + y * Math.cos(turn);
    };
    design.paint(brush);
    assert.equal(joints.length, lengths.length);
    joints.forEach((r, k) => assert.ok(Math.abs(r - lengths[k]) < 1e-8, 'tail link stretched'));
    assert.ok(tip < -84, 'stinger crossed into the hind feet');
  }
}
// Record the outer transforms only. Each hand drifts and catches at its
// own time, never trading places with a neighbour, even between bakes.
const swarm = fieldDesign('gauntlet_swarm')!;
const handsAt = (phase?: number) => {
  const poses: { x: number; y: number; turn: number }[] = [];
  const brush = ink({} as CanvasRenderingContext2D, phase === undefined ? 0 : .68 * Math.sin(phase),
    'art', [], false, phase);
  brush.at = (x, y, turn) => { poses.push({ x, y, turn }); };
  swarm.paint(brush);
  assert.equal(poses.length, 3);
  return poses;
};
const anchors = handsAt();
const frames = Array.from({ length: BEATS * 4 }, (_, i) => handsAt(i * 2 * Math.PI / (BEATS * 4)));
const catches = anchors.map((home, i) => {
  const steps = frames.map((frame, k) => {
    const hand = frame[i], prev = frames[(k + frames.length - 1) % frames.length][i];
    assert.ok(Math.hypot(hand.x - home.x, hand.y - home.y) < 23, 'gauntlet left its cluster');
    assert.ok(Math.abs(hand.turn - home.turn) < .38, 'gauntlet spun');
    return Math.hypot(hand.x - prev.x, hand.y - prev.y);
  });
  assert.ok(Math.max(...steps) > 1.5, 'missing gauntlet twitch');
  return steps.indexOf(Math.max(...steps));
});
assert.equal(new Set(catches).size, 3, 'gauntlets moved in lockstep');
assert.equal(postRecoil(0, false), 0);
assert.ok(postRecoil(.11, false) > postRecoil(.11, true));
assert.ok(postRecoil(.04, false) < 0);
const wolf = spawn('dire_wolf');
wolf.facing = .71;
w.kill(wolf);
const corpse = w.corpses[0];
assert.equal(corpse.remaining, CORPSE_CFG.duration);
assert.equal(corpse.fall?.facing, .71);
assert.equal(corpse.maxLife, wolf.maxLife());
assert.ok(!w.flashes.some(f => f.fall?.defId === wolf.defId));
const ghost = spawn('court_hex_wraith');
w.kill(ghost);
assert.equal(w.corpses.length, 1);
assert.ok(w.flashes.some(f => f.fx === 'wisp' && f.fall?.defId === ghost.defId));
const silent = spawn('zombie');
w.kill(silent, true);
assert.ok(!w.flashes.some(f => f.fall?.defId === silent.defId));
const snap = serializeSnapshot(w, 1);
const mirror = makeSimWorld('warrior', 448);
applySnapshot(mirror, snap);
assert.deepEqual(mirror.corpses[0].fall, corpse.fall);
assert.notEqual(mirror.corpses[0].fall, corpse.fall);
assert.ok(mirror.flashes.some(f => f.fall?.defId === ghost.defId));
w.removeCorpse(corpse);
applySnapshot(mirror, serializeSnapshot(w, 2), snap, .5);
assert.equal(mirror.corpses.length, 0);
w.kill(spawn('dire_wolf'));
w.time += BODY_FALL_SECONDS + .01;
assert.equal(serializeSnapshot(w, 3).corpses?.[0].fall, undefined);
console.log('PASS motion profiles, hit settling, real deaths, immediate consumption and co-op expiry');

const flow = new WindFlow();
const lines: number[][] = [];
let start: number[] = [];
const ctx = {
  save() {}, restore() {}, beginPath() {}, stroke() {}, fillRect() {},
  createRadialGradient() { return { addColorStop() {} }; },
  moveTo(x: number, y: number) { start = [x, y]; },
  lineTo(x: number, y: number) { lines.push([...start, x, y]); },
  quadraticCurveTo(_x: number, _y: number, x: number, y: number) { lines.push([...start, x, y]); },
} as unknown as CanvasRenderingContext2D;
const draw = (kind: 'gale' | 'cinderwind' | 'sandstorm' | 'blizzard') => {
  lines.length = 0;
  drawWeatherFx(ctx, kind, 1, 1920, 1080, w.time, flow);
  const particles = lines.length;
  drawWindLines(ctx, flow, 1920, 1080, w.time, 0, 0, 1);
  if (flow.strength) assert.ok(particles && lines.length > particles);
};
w.actors = [p];
w.time = 43200;
for (const [x, y] of [[0, 1], [0, -1], [-1, 0], [1, 0], [3, -4], [-4, 3]]) {
  const front = { kind: 'gale' as const, vel: { x, y }, intensity: 1, pos: { x: 0, y: 0 }, radius: 10, life: 300, age: 1 };
  w.skyFront = () => front;
  for (const intensity of [1, .38]) {
    front.intensity = intensity;
    w.time += .016;
    const before = { ...p.pos };
    const wind = w.windAt(p.pos, p.tier);
    assert.ok(wind);
    w['updateWindPush'](.016);
    const dx = p.pos.x - before.x, dy = p.pos.y - before.y;
    const withPush = (u: number, v: number) => {
      assert.ok(u * dx + v * dy > 0 && Math.abs(u * dy - v * dx) < 1e-7);
    };
    const last = { x: flow.x, y: flow.y };
    flow.sample(w.zone.id, w.time, wind);
    if (last.x || last.y || intensity !== 1) withPush(flow.x - last.x, flow.y - last.y);
    for (const kind of ['gale', 'blizzard', 'cinderwind', 'sandstorm'] as const) {
      draw(kind);
      for (const [ax, ay, bx, by] of lines) withPush(bx - ax, by - ay);
    }
  }
}
const last = flow.x;
flow.sample(w.zone.id, w.time, w.windAt(p.pos));
assert.equal(flow.x, last);
const exposed = serializeSnapshot(w, 4);
applySnapshot(mirror, exposed);
assert.equal(mirror.mirroredSky?.kind, 'gale');
assert.deepEqual(mirror.mirroredSky?.wind, w.windAt(p.pos));
assert.notEqual(mirror.mirroredSky?.geo, exposed.sky?.geo);
w.underRoofAt = () => true;
applySnapshot(mirror, serializeSnapshot(w, 5));
assert.equal(mirror.mirroredSky?.wind, null);
applySnapshot(mirror, { ...exposed, sky: null });
assert.equal(mirror.mirroredSky, null);
applySnapshot(mirror, { ...exposed, sky: undefined });
assert.equal(mirror.mirroredSky, undefined);
flow.sample(w.zone.id, ++w.time, w.windAt(p.pos));
draw('gale');
assert.equal(lines.length, 0);
assert.equal(flow.x, last);
flow.sample('next', 0, null);
assert.equal(flow.x, 0);
assert.equal(flow.y, 0);
console.log('PASS wind particles and streamlines follow actual movement through six directions, fading gusts, shelter and clock resets');

const desert = { x: 0, y: 0, w: 1920, h: 1080, zoom: 1, seed: 739, wind: flow };
for (const field of [AMBIENT_FIELDS.sand, AMBIENT_FIELDS.devil, AMBIENT_FIELDS.tumbleweed]) {
  const sample = (t: number) => ambientField(desert, t, field, { chance: 1, count: 6 });
  flow.sample('dunes', 500, null);
  const first = sample(500);
  flow.sample('dunes', 500.01, { x: 0, y: .66, strength: .66 });
  const second = new Map(sample(500.01).map(p => [p.id, p]));
  const shared = first.filter(p => second.has(p.id));
  assert.ok(shared.length);
  for (const p of shared) {
    const next = second.get(p.id)!;
    assert.ok(Math.abs(next.x - p.x) < 1e-7 && next.y > p.y);
  }
}
console.log('PASS sand, dust devils and tumbleweeds follow the front across the underlying desert drift');
