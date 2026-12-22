// Run against the game build, with disposable saves and a detached canvas.
const { app, BrowserWindow } = require('electron');
const assert = require('node:assert/strict');
const path = require('node:path');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const { startGameServer } = require('../launcher/server.cjs');
const scratch = makeTempDir('hw-motion-');
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const server = await startGameServer({ root: path.resolve(__dirname, '..', process.env.HOLLOW_WAKE_QA_DIST || 'dist'),
    savesDir: path.join(scratch, 'saves') });
  const win = new BrowserWindow({ show: false, width: 1280, height: 900, useContentSize: true,
    webPreferences: { offscreen: true, backgroundThrottling: false } });
  const wc = win.webContents;
  wc.on('console-message', details => { if (details.level === 'error') console.error(details.message); });
  const run = (fn, ...args) => wc.executeJavaScript('(' + fn + ')(' + args.map(v => JSON.stringify(v)).join(',') + ')');
  const timer = setTimeout(() => { console.error('Motion checks timed out'); app.exit(1); }, 90000);
  try {
    await win.loadURL(server.url);
    await run(async () => {
      await __game.hydrated();
      __game.account().ledger.prologue_lived = 1;
      __game.account().ledger.mireille_flasks_filled = 1;
      __game.devStartRun('warrior');
      __game.hold(true);
      __game.ui.hideAll();
      window.w = __game.world();
      window.r = __game.renderer;
      r.quietHud = { matches: false };
      r.canvas = document.createElement('canvas');
      r.canvas.width = r.canvas.height = 320;
      window.c = r.ctx = r.canvas.getContext('2d');
      const p = w.player;
      r.cam = { x: p.pos.x - 40, y: p.pos.y - 40 };
      w.actors = [p];
      w.corpses = [];
      w.time = 30;
      window.spawn = id => {
        const a = w.createMonster(id, 3, 'enemy');
        a.pos = { ...p.pos };
        a.tier = p.tier;
        a.facing = 0;
        a.spawnedAt = -1;
        w.actors.push(a);
        return a;
      };
      window.paint = (a, draw) => {
        c.clearRect(0, 0, 320, 320);
        c.save();
        c.translate(160, 160);
        c.scale(3, 3);
        c.translate(-a.pos.x, -a.pos.y);
        if (draw) draw();
        else r.drawActor(a, w);
        c.restore();
        return c.canvas.toDataURL();
      };
    });
    await run(() => {
      const check = (ok, msg) => { if (!ok) throw Error(msg); };
      const blank = c.canvas.toDataURL();
      for (const suffix of ['', '_pyre', '_rime', '_storm', '_void', '_colossus']) {
        const a = spawn('target_dummy' + suffix);
        const idle = paint(a);
        check(idle !== blank, a.defId + ' did not render');
        w.time += .73;
        check(paint(a) === idle, a.defId + ' moved without a hit');
        a.hitFlash = .11;
        check(paint(a) !== idle, a.defId + ' missed its hit');
        a.hitFlash = 0;
        check(paint(a) === idle, a.defId + ' failed to settle');
      }
      for (const id of ['zombie', 'dire_wolf', 'broodling', 'mire_leech', 'cinder_hound', 'arcane_familiar',
        'plow_ox', 'snow_hare', 'reed_frog', 'vent_salamander', 'welkin_tortoise', 'marsh_adder',
        'star_grazer', 'comet_hound']) {
        const a = spawn(id);
        const pos = { ...a.pos }, radius = a.radius;
        a.bodyWalk = { travel: .3, at: w.time, direction: 0 };
        const aStep = paint(a);
        a.bodyWalk.travel += 1.6;
        check(paint(a) !== aStep, id + ' missing stride');
        a.bodyAction = { at: w.time, profile: 'thrust', facing: .1 };
        const strike = paint(a);
        a.bodyWalk.travel += 1;
        check(paint(a) === strike && strike !== aStep, id + ' steps overriding attack');
        check(pos.x === a.pos.x && pos.y === a.pos.y && radius === a.radius, id + ' moved hitbox');
      }
      // Observe the actual body handed to the blitter. Independent game
      // signals (e.g. a creep source) can still paint over a resting body.
      const drawEdge = r.drawCombatBodyEdge;
      let field, bodyX, bodyY;
      r.drawCombatBodyEdge = function(point, look) {
        field = look.field;
        bodyX = c.getTransform().e;
        bodyY = c.getTransform().f;
        drawEdge.call(this, point, look);
      };
      for (const id of ['breach_horror', 'rootwild_dragbloom', 'deep_angler', 'nerve_weaver',
        'caul_heart', 'galvanic_ooze', 'orrery_keeper', 'abyssal_horologist', 'prism_creeper',
        'scaffold_colossus', 'gauntlet_swarm', 'unmade_chronophage', 'elemental_concordance',
        'deep_leviathan', 'reef_lurcher', 'zephyr_eel', 'levin_medusa', 'rookery_condor',
        'blister_fly', 'mazer_moth', 'star_moth', 'star_grazer', 'comet_hound', 'eventide_whale',
        'hollow_vanguard', 'hollow_scripture_harness', 'sheeted_haunt', 'banshee', 'wraith_piper',
        'raging_spirit', 'seatless_usher', 'mimic', 'mirror_husk', 'hive_node', 'chitin_alate', 'formic_worker', 'sand_scorpion',
        'orb_weaver', 'mantis_abbess', 'pillbug_redoubt', 'gloom_fisher', 'root_snarl', 'rootwild_windseed',
        'casket_maw', 'plague_tendril', 'nightbloom', 'maw_bloom',
        'arena_boss_organ', 'arena_boss_crucible', 'arena_boss_mireheart', 'stormcrown_caller',
        'gearwright_wreck', 'bone_altar', 'ember_rift', 'breach_scar',
        'heartwood_warden', 'brood_heart', 'bat_roost', 'fallen_star',
        'amalgam_necromancer', 'skeletal_phylactery',
        'conclave_cultist', 'descent_delver',
        'stillwater_basin', 'marrow_wellspring', 'marrow_brinepool', 'mooring_stone',
        'marrow_bole', 'marrow_sporecrown', 'marrow_gorebloom', 'pack_stone',
        'marrow_gloamheart', 'marrow_cinderseam', 'barrow_stone', 'stonefather_menhir',
        'townsfolk_smith', 'townsfolk_innkeep', 'townsfolk_resident_scribe',
        'townsfolk_questgiver', 'townsfolk_tracker', 'townsfolk_oracle',
        'townsfolk_caravanner', 'townsfolk_resident_matron', 'townsfolk_resident_crofter',
        'townsfolk_harbormaster', 'townsfolk_chandler', 'merc_captain',
        'kings_phylactery', 'grief_anchor',
        'clutch_egg', 'kettle_bladder', 'bloodwing_nest', 'tick_reliquary', 'marrow_midden', 'warren_nest',
        'root_wraith', 'hellbore_engine', 'hell_trebuchet', 'primeval_wyrm_passing', 'primeval_wyrm_maw', 'primeval_wyrm_coil', 'chimera_goat_head',
        'chimera_serpent_tail', 'ogre_maw_ember', 'ogre_maw_rime', 'drake_wingspan',
        'gravefather_knell', 'herdfather_wardrum', 'pyrefather_censer',
        'harvestfather_lantern', 'swarmfather_shrillcase', 'packfather_skin',
        'gravefather_reliquary', 'herdfather_standard', 'pyrefather_icon',
        'harvestfather_gourd', 'swarmfather_clutch', 'packfather_cache',
        'hordefather_warhorn', 'hordefather_idol', 'howdah_archer', 'trebuchet_arm',
        'pavise_board', 'shot_rack', 'war_banner_mast', 'swung_censer',
        'carven_idol', 'arena_boss_bass_pipe', 'arena_boss_treble_pipe', 'levin_rod',
        'soul_cistern', 'tomb_phylactery',
        'panoply_saint', 'null_adept', 'primeval_velketh', 'primeval_ironbell_leg',
        'primeval_ironbell_bell', 'saint_crown', 'saint_hand', 'chord_facet_ember',
        'chord_facet_rime', 'chord_facet_storm', 'primeval_velketh_arm', 'molt_husk',
        'venom_gland', 'plague_cap', 'dart_cap', 'palanquin_bearer',
        'regents_urn', 'powder_keg_rack', 'wagon_gunner', 'bier_bearer',
        'heart_of_winter',
        'vigil_altarpiece', 'primeval_cragmaw', 'primeval_cragmaw_fist', 'titan_istral',
        'sovereign_rimeheart', 'sovereign_stormcrown', 'marsh_leviathan', 'leviathan_head',
        'leviathan_claw', 'leviathan_tail', 'lake_horror', 'mire_maw',
        'whelk_mortar', 'geysermaw', 'tideheart_matron', 'glacial_horror',
        'magma_swimmer',
        'candle_shrine', 'wax_pool', 'chandelier_warden', 'prism_lancer',
        'cortege_lantern', 'reliquary_casket', 'gleam_pendant', 'altar_taper',
        'vigil_seal',
        'pale_corpuscle', 'gutspray_hurler', 'bile_retcher', 'membrane', 'birthing_sac',
        'corpse_bloom', 'caul_lasher', 'vor_maw',
        'fungal_heartbloom', 'spore_sac', 'foxglove_chorister', 'carven_king', 'skep_bee']) {
        const a = spawn(id);
        const idle = paint(a);
        const first = field.beat;
        w.time += .41;
        check(idle !== blank && paint(a) !== idle && first !== undefined && first !== field.beat, id + ' missing living study');
        r.quietHud = { matches: true };
        paint(a);
        check(field.beat === undefined && field.pose === 0, id + ' reduced motion did not rest');
        w.time += .41;
        paint(a);
        check(field.beat === undefined && field.pose === 0, id + ' still animates with reduced motion');
        r.quietHud = { matches: false };
        a.bodyAction = { at: w.time, profile: 'thrust', facing: .1 };
        const attacking = paint(a);
        // Passive scenery and the scripted pass cannot attack.
        if (id === 'amalgam_necromancer' || id === 'wax_pool' || id === 'primeval_wyrm_passing' || id === 'kings_phylactery'
          || id === 'heartwood_warden' || id === 'brood_heart' || id === 'gearwright_wreck' || id === 'descent_delver'
          || id === 'stillwater_basin' || id === 'mooring_stone' || id === 'pack_stone'
          || id === 'barrow_stone' || id === 'stonefather_menhir'
          || id.startsWith('townsfolk_') || id === 'merc_captain') {
          check(a.passive && field.beat !== undefined, id + ' attempted a strike');
          a.bodyAction = undefined;
          check(attacking === paint(a), id + ' moved on a strike');
          continue;
        }
        check(field.beat === undefined, id + ' loop overrode strike');
        a.bodyAction = undefined;
        check(attacking !== paint(a), id + ' ignored its strike');
      }
      for (const id of ['chime_crystal', 'tempo_crystal']) {
        const a = spawn(id);
        paint(a);
        check(field.beat === 0, id + ' rang in the dark');
        a.applyStatus('kindled', 0, .35, 'the refrain');
        const note = a.statuses.find(s => s.id === 'kindled');
        note.remaining *= .65;
        paint(a);
        const beat = field.beat;
        check(beat > 8 && beat < 9, id + ' missed the note');
        w.time += .4;
        paint(a);
        check(field.beat === beat, id + ' ran ahead of the puzzle');
        r.quietHud = { matches: true };
        paint(a);
        check(field.beat === undefined && field.pose === 0, id + ' ignored reduced motion');
        r.quietHud = { matches: false };
        a.endStatus('kindled');
        paint(a);
        check(field.beat === 0, id + ' kept ringing after quench');
        a.applyStatus('kindled', 0, 9999, 'the refrain');
        a.statuses.find(s => s.id === 'kindled').remaining -= 90;
        paint(a);
        check(field.beat === 0, id + ' continued to ring after solution');
      }
      // Check actual draw transforms, independent of flame and seal animation.
      {
        const root = spawn('vigil_altarpiece');
        const mounts = ['altar_taper', 'altar_taper', 'vigil_seal'].map((id, i) => {
          const part = spawn(id);
          part.partLink = { root, def: { monster: id, dx: 0, dy: [0.9, -0.9, 0][i] } };
          return part;
        });
        const positions = [];
        for (let i = 0; i < 8; ++i) {
          w.time += .65;
          root.bodyWalk = { at: w.time, travel: i * 1.4, direction: .3 };
          paint(root);
          const height = bodyY;
          positions.push(height);
          check(field.step === undefined && field.beat !== undefined, 'altar took a step');
          for (const mount of mounts) {
            paint(mount);
            check(Math.abs(height - bodyY) < .05, mount.defId + ' drifted off the floating altar');
          }
        }
        const span = Math.max(...positions) - Math.min(...positions);
        check(span > 6 && span < 12, 'altar lift exceeded its subtle range ' + span);
      }
      // Exercise the real breakable shoulder actors at their own positions.
      for (const id of [
        'grave_colossus', 'herd_colossus', 'pyre_colossus',
        'carven_colossus', 'chitin_colossus', 'gnoll_colossus',
      ]) {
        const root = spawn(id);
        root.facing = .64;
        w.updateParts();
        check(root.partActors?.length === 2, id + ' missing its mantles');
        const mounts = root.partActors;
        const checkMounts = moving => {
          paint(root);
          const { step, beat } = field;
          check(moving ? step !== undefined : beat !== undefined, id + ' missing pose');
          for (const part of mounts) {
            const { x, y } = part.pos;
            paint(part);
            check(field.step === step && field.beat === beat, part.defId + ' lost the carrier phase');
            check(field.mirror === (part.partLink.def.dy < 0), part.defId + ' mirrored incorrectly');
            check(part.pos.x === x && part.pos.y === y, part.defId + ' moved its target');
          }
        };
        checkMounts(false);
        root.bodyWalk = { at: w.time, travel: .52, direction: .64 };
        checkMounts(true);
        root.bodyWalk.travel += 1.14;
        checkMounts(true);
        const [voice, heart] = mounts;
        voice.bodyAction = { at: w.time, profile: 'thrust', facing: .1 };
        paint(voice);
        check(field.step === undefined && field.beat === undefined, id + ' overrode a mount attack');
        paint(heart);
        check(field.step !== undefined, id + ' attack froze the other mount');
        voice.bodyAction = undefined;
        r.quietHud = { matches: true };
        for (const part of [root, ...mounts]) {
          paint(part);
          check(field.pose === 0 && field.beat === undefined && field.step === undefined, part.defId + ' did not rest');
        }
        r.quietHud = { matches: false };
        w.time += .6;
        checkMounts(false);
      }
      // Feet follow carrier distance, including when the carrier reverses
      // direction or pauses. Each part still owns its idle pose at rest.
      for (const [id, child, xs, y] of [
        ['primeval_ironbell', 'primeval_ironbell_leg', [1.25, -1.25], 1.15],
        ['canopic_palanquin', 'palanquin_bearer', [.5], .95],
        ['frost_bier', 'bier_bearer', [.5], .95],
      ]) {
        const root = spawn(id);
        root.bodyWalk = { at: w.time, travel: .65, direction: 0 };
        const feet = xs.flatMap(dx => [y, -y].map(dy => {
          const part = spawn(child);
          part.partLink = { root, def: { monster: child, dx, dy } };
          return part;
        }));
        const steps = feet.map(part => {
          paint(part);
          check(field.step !== undefined && field.beat === undefined, child + ' missed carrier');
          return field.step;
        });
        check(new Set(steps).size === feet.length && Math.abs(Math.abs(steps[0] - steps[1]) - 6) < 1e-6, id + ' out of phase');
        w.time += .03;
        paint(feet[0]);
        check(field.step === steps[0], id + ' foot advanced on time');
        root.bodyWalk.travel += .68;
        paint(feet[0]);
        check(field.step !== steps[0], id + ' foot failed to advance with travel');
        w.time += .5;
        paint(feet[0]);
        check(field.step === undefined && field.beat !== undefined, id + ' foot failed to settle');
      }
      for (const [id, parts] of [
        ['panoply_saint', ['saint_hand', 'saint_crown']],
        ['arena_boss_organ', ['arena_boss_bass_pipe', 'arena_boss_treble_pipe']],
        ['stormcrown_caller', ['levin_rod']],
        ['hell_trebuchet', ['trebuchet_arm']],
        ['twinmaw_ettin', ['ogre_maw_ember', 'ogre_maw_rime']],
        ['first_chord', ['chord_facet_ember', 'chord_facet_rime', 'chord_facet_storm']],
      ]) {
        const root = spawn(id);
        const mounts = parts.map(monster => {
          const part = spawn(monster);
          part.partLink = { root, def: { monster, dx: .5, dy: .9 } };
          return part;
        });
        for (let i = 0; i < 8; ++i) {
          w.time += .47;
          paint(root);
          const height = bodyY, beat = field.beat;
          for (const mount of mounts) {
            paint(mount);
            check(Math.abs(height - bodyY) < .05, mount.defId + ' drifted off ' + id);
            if (id !== 'panoply_saint') check(beat === field.beat, mount.defId + ' missed the shared pulse');
          }
        }
      }
      // Both heads breathe on the same clock, even as their sockets
      // counterstep with the torso. Inspect draw transforms, not pixels.
      {
        const root = spawn('twinmaw_ettin');
        w.updateParts();
        const heads = ['ogre_maw_ember', 'ogre_maw_rime'].map(id => root.partActors.find(h => h.defId === id));
        check(heads.every(h => h?.partLink?.root === root), 'Ettin missing a head');
        w.time += 1; // Let both newly grafted heads reach full spawn scale.
        const positions = heads.map(h => ({ ...h.pos }));
        const read = h => { paint(h); return bodyX; };
        const neutral = heads.map(read);
        root.bodyWalk = { at: w.time, travel: .95, direction: 0 };
        const first = heads.map(read), beat = field.beat;
        root.bodyWalk.travel += 1.9;
        const second = heads.map(read);
        check(beat !== undefined && field.beat === beat, 'Ettin lost its independent breath');
        check(first[0] - second[0] > 4 && second[1] - first[1] > 4, 'Ettin heads did not trade the lead');
        const seated = () => heads.every((h, i) => Math.abs(read(h) - neutral[i]) < .05);
        r.quietHud = { matches: true };
        check(seated(), 'Reduced motion moved the heads');
        r.quietHud = { matches: false };
        root.bodyAction = { at: w.time, profile: 'thrust', facing: 0 };
        check(seated(), 'Head stride overrode parent action');
        root.bodyAction = undefined;
        w.time += .5;
        check(seated(), 'Ettin necks did not settle');
        root.bodyWalk.at = w.time;
        heads.forEach((h, i) => {
          check(h.pos.x === positions[i].x && h.pos.y === positions[i].y, 'Ettin shifted a hitbox');
          h.partLink = undefined;
        });
        check(seated(), 'Detached head kept following a stride');
      }
      // A forward flight and a hover have the same time source. A change
      // in ground travel alone must never snap a wing to a new angle.
      for (const id of [
        'breach_spawn', 'breach_pyrelight', 'breach_hollowchill', 'breach_arcling', 'breach_stormveil',
        'breach_gnawmouth', 'vessel_ashkarra', 'vessel_thulvane', 'vessel_vexira', 'vessel_nulgrave',
        'ossuarch_of_the_host', 'lord_vethriss', 'morthessa_unburied', 'primeval_ashvein', 'lord_surtash', 'hunt_roc',
        'veil_drifter', 'soul_minnow', 'river_naiad', 'soul_wellspring',
        'steam_wisp', 'vaporling', 'gale_djinn', 'dust_djinn', 'will_o_wisp', 'widdershin_wisp',
        'pale_light', 'fen_flame', 'grave_light', 'gloam_light', 'triune_elemental', 'starfall_ephemerist',
        'river_obol_cantor', 'wailing_one', 'first_chord', 'glasschanter',
        'khamsin_dervish', 'discord_siren', 'hushmaiden', 'veil_stalker',
        'marshal_nyxara', 'lord_nyxara', 'marshal_ozrimoth', 'lord_ozrimoth',
        'geodeling', 'ember_elemental', 'gale_elemental', 'frost_elemental',
        'snuffwick', 'glimmerling', 'glimmer_courtier', 'glimmer_lantern_weaver',
        'lampwright', 'duskveil_dancer', 'mere_wisp', 'mere_dancer',
        'mere_sovereign',
        'ashling', 'court_ember', 'court_vigil_flame', 'quiet_sibyl',
        'taperwight', 'court_reaper_wraith', 'gloam', 'gloomling',
        'cistern_crone', 'brine_cantor', 'hellgate_caller', 'sirocco_hourglass_diviner',
        'deadwake_hollow_choir', 'deadwake_bonelord', 'conclave_blood_demon',
        'lesser_brute', 'lesser_conjurer', 'lesser_herald',
        'shadow_self', 'tide_vicar', 'rift_ascetic',
        'marshal_vethriss', 'ult_reborn_wraith', 'starfall_prism',
        'quicksilver_shade',
        'tomb_dove', 'cherub', 'pale_watcher', 'cloud_grazer',
        'maw_entire', 'cherub_wisp', 'watcher_unblinking', 'ophan_wheel',
        'throne_of_the_law', 'lampad_of_the_vigil', 'principality_of_dawn',
        'herald_of_the_choir', 'seraphal_lyrist', 'chorister_of_the_veil',
        'gloria_cantor', 'voice_of_the_throne', 'ult_choir_seraph',
        'aureole_tribune', 'virtue_lance', 'dawn_tribunal',
        'ult_solar_archon', 'ult_twilight_archon', 'ult_ashen_seraph',
        'ult_whiteflame_seraph',
        'lumen_wisp', 'palewisp', 'spirit_wisp', 'soul_mote', 'mender_sprite', 'lampad_chorister',
        'emberwisp', 'ember_wisp', 'cinder_sprite', 'flame_sprite', 'flame_core', 'primeval_cinder',
        'rimewick', 'rimewick_matron', 'soot_veil', 'heat_double', 'lorn_shade', 'court_hex_wraith',
        'abyssal_tyrant', 'abyssal_broodling', 'imp', 'fulgur_imp', 'demonkin_darter', 'archfiend_legate',
        'cavern_shrieker', 'depthkin_seer', 'finger_mage', 'phantasm', 'surge_echo',
        'aphelion_watcher', 'shrike_juggler', 'the_magpie_king', 'mockthrush', 'canopic_falcon',
        'snow_owl', 'stream_shrike', 'crag_condor', 'gale_swift', 'dune_vulture', 'carrion_shrike',
        'peak_roc', 'hunting_falcon', 'steppe_harrier',
        'gore_hawk', 'ember_shrike', 'ult_stormwing_destrier',
        'harbor_gull', 'scald_gull', 'gorge_swift',
        'canopy_screecher', 'gleam_dove', 'carrion_crow',
        'cave_bat', 'crimson_bat', 'bloodwing',
        'spring_moth', 'marrow_moth', 'gnatling',
      ]) {
        const a = spawn(id);
        const start = paint(a), beat = field.beat;
        check(start !== blank && beat !== undefined, id + ' missing continuous animation');
        a.bodyWalk = { at: w.time, travel: 3.1, direction: .2 };
        paint(a);
        check(field.beat === beat && field.step === undefined, id + ' advanced by distance');
        w.time += .137;
        check(paint(a) !== start && field.beat !== beat, id + ' held animation frame');
        a.bodyAction = { at: w.time, profile: 'thrust', facing: .1 };
        paint(a);
        check(field.beat === undefined && field.step === undefined, id + ' overrode attack');
        a.bodyAction = undefined;
        r.quietHud = { matches: true };
        paint(a);
        check(field.beat === undefined && field.pose === 0, id + ' ignored reduced motion');
        r.quietHud = { matches: false };
      }
      // A planted animal can keep its idle effects. Only real strides
      // take over from the clock, so wings keep beating during flight.
      for (const id of ['star_grazer', 'comet_hound', 'rookery_condor', 'star_moth']) {
        const a = spawn(id);
        a.bodyWalk = { at: w.time, travel: .65, direction: 0 };
        paint(a);
        const flying = id === 'rookery_condor' || id === 'star_moth';
        check((field.beat !== undefined) === flying, id + ' wrong pose during travel');
        a.bodyWalk = undefined;
        paint(a);
        check(field.beat !== undefined, id + ' did not resume its idle loop');
      }
      for (const id of ['formic_worker', 'emerald_mantis', 'chitin_burrower', 'broodmother', 'rockgrub', 'bone_scarab',
        'sylvan_sapling', 'briar_beast', 'rootwild_burrling', 'myconid_warrior', 'orchid_veil', 'patch_lurker',
        'giant_maggot', 'maggot_queen', 'mushroomling', 'marsh_toad', 'dripstone_snail', 'coil_matriarch',
        'banded_slug', 'mire_leech', 'marrow_leech', 'garden_snail', 'prism_snail', 'horned_viper', 'heath_adder',
        'prismbrock_matriarch', 'red_fox', 'white_hart', 'larder_pard', 'thicket_stalker', 'stakebound_hound',
        'wickling', 'wax_footman', 'wax_chandler', 'chandler_queen',
        'taper_knight', 'snuffer_priest', 'candelabrum_hulk',
        'lord_morgrath', 'lord_bhorog', 'ult_ossuary_leviathan', 'spinney_matron',
        'trench_leviathan', 'hunt_knucker', 'urnfather', 'emberwyrm', 'vast_constrictor',
        'snow_swimmer', 'sand_wyrm', 'sandmaw_burrower', 'mire_burrower', 'magma_worm', 'marrow_whip',
        'ant_trail', 'mudpot_skipper', 'bone_serpent', 'brood_coiler', 'basilisk', 'migration_strider',
        'grave_colossus', 'herd_colossus', 'pyre_colossus',
        'carven_colossus', 'chitin_colossus', 'gnoll_colossus',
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
        'dread_fiend', 'abyssal_flayer', 'balor_warlord', 'brimstone_cantor', 'doomherald',
        'vent_priest', 'emberkin_matriarch', 'hellion_tyrant',
        'canopic_jackal', 'canopic_ape', 'canopic_vizier', 'canopic_bearer', 'sand_regent',
        'heartwood_shepherd', 'season_king',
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
        'ash_wretch', 'the_ashmother', 'lash_maiden', 'skinshed_dervish',
        'stygian_doll',
        'kettle_minnow', 'depthkin_lurker', 'bog_dweller', 'stilt_strider', 'spout_hopper',
        'rime_skater', 'mesa_baboon', 'baboon_king', 'yeti', 'yeti_alpha',
        'werewolf', 'hunt_wendigo', 'dooryard_hen', 'feral_hen',
        'rat_king', 'gutter_rat', 'warren_rat', 'fester_rat', 'vermin_tide', 'squirrel',
        'sounder_boar', 'muck_sow', 'muck_farrow', 'pit_mauler', 'feral_aurochs', 'the_long_yoke',
        'cave_gnasher', 'gnasher_whelp', 'great_gnasher', 'crag_chorister', 'veilstalker', 'gloom_stalker',
        'bell_ram', 'the_bellwether', 'bell_penitent', 'barrow_colossus',
        'glacier_shaman', 'chain_warden', 'chained_tormentor', 'lord_vormaul',
        'anchor_wight', 'pit_champion', 'goetic_binder', 'bellows_stoker',
        'pyre_titan', 'hatebound_hulk', 'skeletal_mortarman', 'chainwright',
        'stone_golem', 'fire_golem', 'ice_golem', 'blood_golem', 'bone_golem', 'slag_brute',
        'ruin_sentinel', 'petrified_warden', 'colossus_shard', 'fern_stalker', 'verdant_tyrant', 'rootlash_snapper',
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
        'plaguefather', 'plague_spitter', 'plague_bloat', 'fumelung', 'polyp_shepherd',
        'vile_broodmother', 'bloat_mother', 'brood_matron', 'bloom_matron',
        'drumclaw_patriarch', 'vent_matron', 'false_sovereign',
        'molting_behemoth', 'pressure_hulk', 'clock_crab', 'terrace_warden', 'ult_ironshell_goliath',
        'breach_emberkin', 'breach_rimehusk',
        'primeval_wyrm_head', 'hunt_chimera', 'twinmaw_ettin', 'roost_dragon',
        'goblin_colossus', 'siegeback_aurochs', 'pavise_crab', 'ordnance_master',
        'hollow_bannerman', 'thurible_bearer', 'effigy_porter', 'cistern_warden',
        'tomb_regent',
        'primeval_ironbell', 'bell_keeper', 'toll_wretch', 'glassguard_sentinel',
        'sloughed_colossus', 'fruiting_titan', 'canopic_palanquin', 'powder_wagon',
        'frost_bier',
        'titan_cindergait', 'tide_whelk', 'mortar_whelk', 'magma_lurker',
        'rockling', 'karst_slinger', 'scree_shambler', 'scree_skitter',
        'lode_thrall',
        'dusk_sexton', 'hush_warden', 'wick_keeper', 'pallbearer',
        'gloom_coach', 'blood_cortege', 'dew_porter', 'shard_gardener',
        'glowworm_grub',
        'caul_tick', 'dream_tick', 'amnion_creeper', 'chrysalid_broodmother', 'caul_midwife',
        'seep_burrower', 'hemophage', 'vein_glutton', 'tract_worm', 'clot_shambler', 'flesh_amalgam',
        'pyloric_warden', 'vat_sow', 'marrow_tyrant', 'gutwall_titan',
        'power_of_the_bastion', 'radiant_sentinel', 'dominion_scales',
        'censer_warden', 'reliquary_ark',
        'tundra_behemoth', 'rimeclad_elder', 'ult_mammoth_matriarch', 'boulderback', 'sarsen_ram',
        'rime_wrecker', 'migration_aurochs', 'migration_tusker', 'wilds_behemoth', 'great_aurochs',
        'mireback_tusker', 'stormbrow_bull', 'cinder_howdah', 'ult_sun_throne_howdah', 'ult_astral_behemoth',
        'ult_verdant_hart', 'sepulcher_apis', 'gloam_courser',
        'den_whelp', 'dire_wolf', 'moon_howler', 'rime_hound', 'alpha_stalker', 'hunt_barghest', 'gravemaw_hound',
        'cinder_hound', 'ash_whelp', 'barrow_hound']) {
        const a = spawn(id);
        a.bodyWalk = { at: w.time, travel: .65, direction: 0 };
        paint(a);
        const step = field.step;
        check(step !== undefined && field.beat === undefined, id + ' has no stride');
        if (id === 'the_ashmother' || id === 'ash_wretch'
          || id === 'yeti_alpha' || id === 'stilt_strider' || id === 'hunt_wendigo' || id === 'rime_skater'
          || id === 'the_long_yoke' || id === 'great_gnasher' || id === 'muck_sow'
          || id === 'lord_vormaul' || id === 'barrow_colossus' || id === 'pyre_titan'
          || id === 'bone_colossus' || id === 'colossus_shard' || id === 'ruin_sentinel'
          || id === 'marrowgrub' || id === 'spitting_horror' || id === 'ult_royal_broodqueen'
          || id === 'strangler_maw' || id === 'bloom_matron' || id === 'gorge_gulper'
          || id === 'trench_leviathan' || id === 'urnfather'
          || id === 'false_sovereign' || id === 'maggot_queen' || id === 'gloom_coach' || id === 'glowworm_grub') {
          const samples = new Set();
          for (let frame = 0; frame < 60; frame++) {
            a.bodyWalk.travel = .65 + frame * a.sheet.get('moveSpeed') / (60 * a.radius);
            samples.add(paint(a));
          }
          check(samples.size >= 55, id + ' held too many frames: ' + samples.size);
          a.bodyWalk.travel = .65;
        }
        w.time += .47;
        a.bodyWalk.at = w.time;
        paint(a);
        check(field.step === step, id + ' advanced by time alone');
        a.bodyWalk.travel += 1;
        paint(a);
        check(field.step !== undefined && field.step !== step, id + ' ignored distance');
        a.bodyAction = { at: w.time, profile: 'thrust', facing: .1 };
        paint(a);
        if (id === 'townsfolk_lodger' || id === 'townsfolk_patron') {
          check(a.passive && field.step !== undefined && field.beat === undefined, id + ' attacked while strolling');
        } else check(field.step === undefined && field.beat === undefined, id + ' stride overrode strike');
        a.bodyAction = undefined;
        r.quietHud = { matches: true };
        paint(a);
        check(field.step === undefined && field.beat === undefined && field.pose === 0, id + ' reduced stride');
        r.quietHud = { matches: false };
        w.time += .5;
        paint(a);
        check(field.step === undefined && field.beat !== undefined, id + ' failed to settle');
      }
      // Sample exact quarter turns on three different gaits. A rider's
      // stale walk must never override the host or a deliberate strike.
      for (const [rider, host, cycle] of [
        ['hoarfrost_lancer', 'rime_hound', 4.8], ['gnasher_hopper', 'cave_gnasher', 9.6],
        ['hollow_huntsman', 'gloam_courser', 4.8], ['caparison_arbalist', 'caparison_destrier', 4.8],
        ['caparison_arbalist', 'cinder_howdah', 5.2]]) {
        const a = spawn(rider), m = spawn(host);
        check(w.mountSeatRider(a, m), rider + ' missing seat on ' + host);
        a.bodyWalk = { at: w.time, travel: .65, direction: 0 };
        m.bodyWalk = { at: w.time, travel: cycle / 4, direction: 0 };
        paint(a);
        check(field.step === 3 && field.beat === undefined, rider + ' off beat on ' + host);
        m.bodyWalk.travel += cycle / 2;
        paint(a);
        check(field.step === 9, rider + ' ignored ' + host);
        a.bodyAction = { at: w.time, profile: 'thrust', facing: 0 };
        paint(a);
        check(field.step === undefined && field.beat === undefined, rider + ' ignored mounted strike');
        a.bodyAction = undefined;
        m.bodyWalk = undefined;
        paint(a);
        check(field.step === undefined && field.beat !== undefined, rider + ' walked in the saddle');
        m.bodyWalk = { at: w.time, travel: cycle / 4, direction: 0 };
        m.bodyAction = { at: w.time, profile: 'sweep', facing: 0 };
        paint(a);
        check(field.step === undefined && field.beat !== undefined, rider + ' borrowed a strike');
        m.bodyAction = undefined;
        paint(a);
        check(field.step === 3, rider + ' failed to resume with ' + host);
      }
      // A travelling head pulls its links around the turn. The painter
      // must not reposition them, including in reduced motion.
      for (const id of [
        'trench_leviathan', 'hunt_knucker', 'urnfather', 'emberwyrm', 'vast_constrictor', 'primeval_wyrm_passing',
        'snow_swimmer', 'sand_wyrm', 'sandmaw_burrower', 'mire_burrower', 'magma_worm', 'marrow_whip',
        'ant_trail', 'mudpot_skipper', 'bone_serpent',
        'marsh_adder', 'bog_strider', 'hooded_spitter', 'fang_priest',
        'constrictor_knight', 'siren_adder', 'coil_matriarch', 'tract_worm', 'magma_swimmer']) {
        const a = spawn(id), { spacing, segments } = a.worm;
        if (id === 'tract_worm') check(spacing === .6 * a.radius, 'Tract folds collapsed into head');
        if (id === 'sandmaw_burrower') check(Math.abs(spacing - 9.6) < .001, 'Sandmaw plates collapsed');
        const start = { ...a.pos };
        w.updateWorms(1 / 60);
        const length = Math.max(24, segments.length * 2 + 2);
        for (let i = 0; i < length + 12; ++i) {
          if (i < length) a.pos.x += spacing * .5;
          else a.pos.y += spacing * .5;
          w.updateWorms(1 / 60);
        }
        const tip = segments[segments.length - 1];
        check(tip.x > start.x && tip.y < segments[0].y, id + ' lost trailing bend');
        let prev = a.pos;
        for (const link of segments) {
          check(Math.hypot(link.x - prev.x, link.y - prev.y) <= spacing + 1e-5, id + ' link separated');
          prev = link;
        }
        const path = JSON.stringify(segments);
        for (const matches of [true, false]) {
          r.quietHud = { matches };
          paint(a, () => r.drawWormTail(a, w.time, w));
          check(JSON.stringify(segments) === path, id + ' draw changed trail');
        }
      }
      // In a file, every follower receives the leader's actual travel.
      // Holding distance freezes the steps even as the wall clock advances.
      r.quietHud = { matches: false };
      for (const id of ['mudpot_skipper', 'ant_trail']) {
        const a = spawn(id);
        w.updateWorms(1 / 60);
        a.worm.segments.forEach((p, i) => { p.x = a.pos.x - (i + 1) * a.worm.spacing; p.y = a.pos.y; });
        const draw = () => paint(a, () => r.drawWormTail(a, w.time, w));
        a.bodyWalk = { at: w.time, travel: .37, direction: 0 };
        const stride = draw();
        w.time += .31;
        a.bodyWalk.at = w.time;
        check(stride !== blank && draw() === stride, id + ' file ignored the leader');
        a.bodyWalk.travel += 2;
        check(draw() !== stride, id + ' file did not advance');
        r.quietHud = { matches: true };
        const held = draw();
        a.bodyWalk.travel += 2;
        check(draw() === held, id + ' file moved under reduced motion');
        r.quietHud = { matches: false };
      }
      r.drawCombatBodyEdge = drawEdge;
      const blades = spawn('blade_swarm');
      w.updateWorms(1 / 60);
      const links = blades.worm.segments;
      check(links.length === 4, 'Missing knife trail');
      links.forEach((point, i) => { point.x = blades.pos.x - (i + 1) * 10; point.y = blades.pos.y; });
      const path = JSON.stringify(links);
      const trail = () => paint(blades, () => r.drawWormTail(blades, w.time, w));
      const spin = trail();
      w.time += .39;
      check(spin !== blank && spin !== trail(), 'Knives did not turn');
      r.quietHud = { matches: true };
      const frozen = trail();
      w.time += .65;
      check(frozen === trail() && frozen !== blank, 'Reduced motion should hold the knives still');
      check(JSON.stringify(links) === path, 'Knife rotation moved the path');
      r.quietHud = { matches: false };
      const shade = spawn('court_hex_wraith'), hover = paint(shade);
      w.time += .71;
      check(paint(shade) !== hover, 'hover did not move');
      const wolf = spawn('dire_wolf');
      w.kill(wolf);
      const remains = () => paint(wolf, () => r.drawCorpses(w));
      const early = remains();
      w.time += .24;
      const falling = remains();
      w.time += .20;
      const settled = remains();
      check(early !== falling && falling !== settled && settled !== blank, 'collapse missing');
      r.quietHud = { matches: true };
      w.time -= .44;
      check(remains() === settled, 'reduced motion should show the remains immediately');
      r.quietHud = { matches: false };
      w.removeCorpse(w.corpses[0]);
      check(remains() === blank, 'consumed body still visible');
    });
    assert.equal(await run(() => __game.crash().fatal), null);
    console.log('PASS practice posts, creature strides, living studies, hover, strikes, corpse handoff and reduced motion.');
  } finally { clearTimeout(timer); win.destroy(); server.server.close(); }
}).then(() => app.exit(0), err => { console.error(err); app.exit(1); });
