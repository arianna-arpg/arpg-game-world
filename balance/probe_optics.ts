// ---------------------------------------------------------------------------
// probe_optics.ts
// Glassworks integration checks for mirror geometry, spectrum partition,
// ownership, capture, relay distance, ray channels, gear, and save/guest parity.

import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { OPTIC_TREES } from '../src/data/opticTrees';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { ITEM_AFFIXES } from '../src/data/itemaffixes';
import { COMBO_RULES } from '../src/data/combos';
import { UNIQUES } from '../src/data/uniques';
import { validateContent } from '../src/data/validate';
import { mechanicTopic } from '../src/meta/mechanics';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { compatCensus } from '../src/sim/compat';
import {
  instanceCastCycle, instanceChannel, instanceChargeCost, instanceDelivery,
  instanceEffects, instanceOptic, makeSkillInstance, supportFitsInst,
} from '../src/engine/skills';
import { previewSkill } from '../src/engine/skillPreview';
import { forgeItem } from '../src/engine/itemgen';
import { mod, STAT_DEFS } from '../src/engine/stats';
import { skillDamageBands } from '../src/engine/damage';
import { DAMAGE_COLOR } from '../src/engine/stats';
import { PASSIVE_STAT_SYMBOLS, PASSIVE_TAG_SYMBOLS } from '../src/data/passiveNodeSymbols';
import { mirrorContact } from '../src/engine/optics';
import { vec } from '../src/core/math';
import { rebuildSkill, serializeCharacter } from '../src/meta/character';
import { applySeatMeta, applySnapshot, serializeSeatMeta, serializeSnapshot } from '../src/net/snapshot';

const OPTIC_ARTS = [
  'silvered_speculum', 'achromatic_prism', 'dioptric_lens',
  'heliostat_ray', 'noctilucent_lance', 'witness_glass', 'focal_convergence',
] as const;

const OPTIC_SUPPORTS = [
  'polished_quicksilver', 'birefringent_cut', 'observatory_array',
  'collimated_beam', 'catoptric_volley', 'solar_aperture', 'glint_transom',
] as const;

let passed = 0;
function check(label: string, cond: unknown, detail = '') {
  assert.ok(cond, `${label}${detail ? ` — ${detail}` : ''}`);
  passed++;
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

const canonical = (x: unknown): string =>
  JSON.stringify(x, (_k, v) => Array.isArray(v) ? [...v].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) : v);

function makeArena(seed = 20261129) {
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

// 1. Boot Content Validation, Banner, Codex, Affixes, Combo & Uniques
{
  validateContent();
  check('validateContent() passes cleanly with all Optic arts, trees, inscriptions, affixes & uniques', true);

  for (const id of OPTIC_ARTS) {
    check(`Art '${id}' registered with 'optic' tag and specialization tree`,
      Boolean(SKILLS[id] && SKILLS[id].tags.includes('optic') && SKILLS[id].tree === OPTIC_TREES[id]));
  }
  for (const id of OPTIC_SUPPORTS) {
    check(`Inscription '${id}' registered in SUPPORTS`, Boolean(SUPPORTS[id]));
  }

  const banner = MEMORY_BANNERS.find(b => b.id === 'glassworks_of_the_speculum');
  check('Memory Banner glassworks_of_the_speculum registered with all 7 Optic arts & 7 Optic inscriptions',
    Boolean(banner
      && OPTIC_ARTS.every(id => banner.featured.some(f => f.kind === 'skill' && f.id === id))
      && OPTIC_SUPPORTS.every(id => banner.featured.some(f => f.kind === 'support' && f.id === id))));

  const topic = mechanicTopic('rule/catoptricOptics');
  check('Codex topic rule/catoptricOptics resolves with related Optic stats',
    Boolean(topic && topic.related.includes('stat/opticGain') && topic.related.includes('stat/opticSplitCount')));

  const affixList = Object.values(ITEM_AFFIXES);
  check('Catoptric equipment & relic affixes registered in ITEM_AFFIXES',
    Boolean(ITEM_AFFIXES.dmg_optic && ITEM_AFFIXES.relic_dmg_optic)
    && affixList.some(a => a.id.startsWith('optic_collimation'))
    && Boolean(STAT_DEFS.opticGain) && Boolean(STAT_DEFS.opticBounceCount));

  check('Combo catoptric_hall and Uniques astrolabe_of_glass / quicksilver_speculum_crown registered',
    Boolean(COMBO_RULES.catoptric_hall && UNIQUES.astrolabe_of_glass && UNIQUES.quicksilver_speculum_crown));
}

// Physical ownership, geometry and elemental conservation, through the live cast pipeline.
function scene() {
  const w = makeArena(3010), hero = w.player;
  hero.pos = vec(500,500);
  w.walk = null; w.actors = [hero]; w.doodads = []; w.markDoodadsChanged();
  const at = (x: number, y = 0) => vec(hero.pos.x + x, hero.pos.y + y);
  const cast = (id: string, x: number, y = 0) => {
    const inst = hero.skills.find(s => s?.def.id === id) ?? makeSkillInstance(SKILLS[id]);
    if (!hero.skills.includes(inst)) hero.skills.push(inst);
    w.executeSkill(hero, inst, at(x,y)); return inst;
  };
  const pane = () => w.actors.filter(a => a.mirror && !a.dead).at(-1)!;
  return { w, hero, at, cast, pane };
}
{
  const { w, hero, cast, pane } = scene();
  cast('silvered_speculum',80); const mirror = pane(); mirror.facing = -Math.PI/4;
  const foe = spawnFoe(w,80,78);
  const direct = spawnFoe(w,156,0);
  cast('heliostat_ray',180);
  check('A stationary 45-degree face banks a ray 90 degrees, clipping the original path',foe.life < foe.maxLife() && direct.life === direct.maxLife());
  assert.ok(Math.abs(mirror.mirror!.outgoing!-Math.PI/2)<.001 && mirror.mirror!.outputCount===1,
    'The silver streak follows the actual right-angle exit');
  const copy=makeArena(); applySnapshot(copy,serializeSnapshot(w,1));
  const seen=copy.actors.find(a=>a.mirror?.kind==='speculum')?.mirror;
  assert.equal(seen?.outgoing,mirror.mirror!.outgoing);
  assert.equal(seen?.contactAt,mirror.mirror!.contactAt);
  assert.equal(mirrorContact(vec(0,40),0,100,vec(60,0),0,30),undefined);
  const other = spawnFoe(w,-100,0);
  w.spawnProjectile(other, makeSkillInstance(SKILLS.firebolt), {x:mirror.pos.x-5,y:mirror.pos.y},0);
  step(w,.04,.01); assert.ok(!w.projectiles.some(p => p.caster === other && p.opticBounces));
  w.spawnProjectile(hero, makeSkillInstance(SKILLS.firebolt), {x:mirror.pos.x-5,y:mirror.pos.y},0);
  step(w,.04,.01); assert.ok(w.projectiles.some(p => p.caster === hero && p.opticBounces === 1));
}
{
  const { w, hero, cast, pane } = scene();
  cast('achromatic_prism',80);
  const art = makeSkillInstance(SKILLS.firebolt);
  w.spawnProjectile(hero,art,{x:pane().pos.x-6,y:pane().pos.y},0); step(w,.03,.01);
  assert.equal(w.projectiles.length,1); assert.equal(w.projectiles[0].opticBounces,1);
  w.projectiles = [];
  hero.sheet.setSource('spectrum',['Lightning','Cold','Chaos','Physical'].map(t=>mod('added'+t,'flat',5)));
  w.spawnProjectile(hero,art,{x:pane().pos.x-6,y:pane().pos.y},0); step(w,.03,.01);
  const base = skillDamageBands(hero,art);
  assert.equal(w.projectiles.length,5);
  for(const p of w.projectiles) {
    const type=p.inst.prismComponent!;
    const bands=skillDamageBands(hero,p.inst);
    assert.deepEqual(Object.keys(bands.bands),[type]); assert.deepEqual(bands.bands[type],base.bands[type]);
    assert.equal(p.color,DAMAGE_COLOR[type]);
  }
  check('A single element reflects once; five elements travel separately with their original damage bands',true);
}
{
  const { w, hero, cast, pane, at } = scene();
  cast('dioptric_lens',70); cast('dioptric_lens',70,150);
  const exit=pane(); exit.facing=0;
  w.spawnProjectile(hero,makeSkillInstance(SKILLS.firebolt),at(64),0);
  const p=w.projectiles[0], range=p.range; step(w,.04,.01);
  check('Passage Glass transfers a flight without refreshing range or charging for the gap',p.pos.y===exit.pos.y && p.traveled<30 && p.range===range && p.age>0);
}
{
  const { w, hero, cast, pane, at } = scene();
  cast('silvered_speculum',90); const glass=pane();
  const beast=spawnFoe(w,90); beast.radius=glass.mirror!.depth+3; step(w,.04);
  assert.equal(beast.mirrorHeldBy,undefined); beast.pos=at(200,120);
  const victim=spawnFoe(w,97); step(w,.05);
  assert.ok(victim.pos.x>glass.pos.x+2,'The entrance preserves the contact position');
  assert.equal(victim.mirrorHeldBy,glass.id); assert.ok(victim.isStunned());
  const peer=makeArena(); applySnapshot(peer,serializeSnapshot(w,1));
  const peerGlass = peer.actors.find(a => a.mirror)!;
  const peerVictim = peer.actors.find(a => a.mirrorHeldBy === peerGlass.id)!;
  assert.equal(peerGlass.mirror!.prisoner, peerVictim.id);
  step(w,1.8); assert.equal(victim.mirrorHeldBy,undefined); assert.equal(victim.life,victim.maxLife());
  victim.pos=at(140); step(w,.05); victim.pos=at(90); step(w,.25,.01);
  const hits: string[] = [];
  const resolve = w['resolveHit'].bind(w);
  w['resolveHit'] = (...args) => {
    const before = victim.life, result = resolve(...args);
    if (args[2] === victim && victim.life < before) hits.push(args[1].def.id);
    return result;
  };
  w.spawnProjectile(hero, makeSkillInstance(SKILLS.firebolt), at(84), 0); step(w, .06, .01);
  assert.deepEqual(hits, ['firebolt', 'silvered_speculum']);
  assert.ok(victim.mirrorDepth !== undefined && victim.mirrorDepth > 0, 'The freed body retains its exit pose on impact');
  step(w, .25, .01);
  assert.equal(victim.mirrorDepth, undefined);
  check('Only fitting enemies enter, timeout releases unharmed, and a later shot breaks occupied glass', glass.dead && victim.life < victim.maxLife() && victim.mirrorHeldBy === undefined);
}
{
  const { w, cast, pane } = scene();
  cast('silvered_speculum', 90);
  const glass = pane(), victim = spawnFoe(w, 90);
  step(w, .25, .01);
  const hits: string[] = [];
  const hit = w['resolveHit'].bind(w);
  w['resolveHit'] = (...args) => {
    const before = victim.life, result = hit(...args);
    if (args[2] === victim && before > victim.life) hits.push(args[1].def.id);
    return result;
  };
  cast('heliostat_ray', 150);
  check('Heliostat Ray hits its captive once before a separate glass collapse', glass.dead && hits.join(',') === 'heliostat_ray,silvered_speculum');
}
{
  const {w,cast,at,pane} = scene(); const victim=spawnFoe(w,110);
  const witness = makeSkillInstance(SKILLS.witness_glass);
  w.player.skills.push(witness);
  assert.ok(w.useSkill(w.player, witness, victim.pos, true));
  step(w, .5);
  const g = pane();
  assert.ok(g.pos.x>victim.pos.x && g.mirror?.targetId===victim.id);
  const old={...g.pos}; victim.pos=at(98,45); step(w,.1);
  assert.deepEqual(old,g.pos); assert.ok(Math.abs(g.facing)>.05);
  cast('focal_convergence',98,45);
  const panes=w.actors.filter(a=>a.mirror?.kind==='focus');
  assert.equal(panes.length,4); assert.equal(victim.life,victim.maxLife());
  step(w,1.1);
  check('Witness pivots on its foot and four delayed focal panes fire through their center',panes.every(a=>a.dead) && victim.life<victim.maxLife());
}
{
  const {w, cast} = scene(); cast('noctilucent_lance',95);
  const beams=w.flashes.filter(f=>f.beam);
  check('The thread follows a curved polyline with distinct tangents',beams.length>=6 && Math.abs(beams[0].facing!-beams.at(-1)!.facing!)>.3);
}

{
  const { w, hero, at, cast, pane } = scene();
  const foe = spawnFoe(w, 0, -74);
  w.doodads.push({pos: at(0, -37), radius: 16, kind: 'rock'});
  w.markDoodadsChanged();
  cast('heliostat_ray', 0, -74);
  assert.equal(foe.life, foe.maxLife());
  cast('silvered_speculum', 76);
  pane().facing = Math.PI / 4;
  const spot = at(76, -74);
  hero.pos.y -= 74;
  cast('silvered_speculum', 76);
  pane().facing = -Math.PI / 4;
  hero.pos.y += 74;
  assert.deepEqual(pane().pos, spot);
  cast('heliostat_ray', 76);
  check('Two angled mirrors carry a ray around solid stone within its original reach', foe.life < foe.maxLife());
}
{
  const { w, hero, at, cast } = scene();
  cast('dioptric_lens', 75);
  cast('achromatic_prism', 50, 90);
  cast('silvered_speculum', 50, -90);
  w.spawnProjectile(hero, makeSkillInstance(SKILLS.firebolt), at(69), 0);
  step(w, .03, .01);
  assert.equal(w.projectiles.length, 2);
  assert.ok(w.projectiles.every(p => Math.abs(p.pos.y - hero.pos.y) >= 90 && p.traveled < 17));
  check('Different mirror kinds receive distinct exits and share the input power', Math.abs(w.projectiles.reduce((sum,p) => sum + p.mult, 0) - 1) < .001);
}
{
  const { w, hero, at } = scene();
  const thread = makeSkillInstance(SKILLS.noctilucent_lance);
  hero.skills[0] = thread;
  const point = (x: number, y: number, edge: boolean) => {
    w.applyInputs(new Map([[w.localSeat.id, { dx: 0, dy: 0, aim: at(x,y), edge: [edge], held: [true] }]]), .02);
    w.update(.02);
  };
  for (let i = 0; i < 18; i++) point(140, 0, i === 0);
  const start = w.flashes.find(f => f.beam)?.facing;
  for (let i = 0; i < 24; i++) point(0, 140, false);
  const end = w.flashes.find(f => f.beam)?.facing;
  check('Held Noctilucent Thread retargets its ray with the live cursor', start !== undefined && end !== undefined && Math.abs(end - start) > 1);
}

{
  const { w, hero, at } = scene();
  const glass = makeSkillInstance(SKILLS.silvered_speculum);
  hero.skills.push(glass);
  const beast = spawnFoe(w, 90);
  beast.radius = 25;
  w.executeSkill(hero, glass, at(90));
  step(w, .05);
  assert.equal(beast.mirrorHeldBy, undefined);
  hero.sheet.setSource('wide-glass', [mod('aoeRadius', 'increased', .5)]);
  w.executeSkill(hero, glass, at(90));
  step(w, .05);
  check('Investing in mirror size lets the same pane type hold a larger enemy', beast.mirrorHeldBy !== undefined);
}

// 8. All 56 Optic Art Tree Leaf Routes (Save & Co-op Wire Roundtrip), Live Previews, Combo & Uniques
{
  let leafRoutes = 0;
  for (const id of OPTIC_ARTS) {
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
          assert.equal(canonical(instanceOptic(saved)), canonical(instanceOptic(inst)));
          assert.equal(canonical(instanceEffects(saved)), canonical(instanceEffects(inst)));
          const other = makeArena(3200 + leafRoutes);
          applySeatMeta(other, other.localSeat, serializeSeatMeta(w.localSeat));
          const wired = other.meta.knownSkills.get(id)!;
          assert.equal(canonical(instanceOptic(wired)), canonical(instanceOptic(inst)));
          assert.equal(canonical(instanceEffects(wired)), canonical(instanceEffects(inst)));
          assert.equal(canonical(instanceDelivery(wired)), canonical(instanceDelivery(inst)));
          assert.equal(canonical(instanceChannel(wired)), canonical(instanceChannel(inst)));
          assert.equal(canonical(instanceCastCycle(wired)), canonical(instanceCastCycle(inst)));
          assert.equal(canonical(instanceChargeCost(wired)), canonical(instanceChargeCost(inst)));
        }
      }
    }
  }
  check('All 56 Optic Art Tree leaf routes pass save & co-op wire roundtrips',
    leafRoutes === 56, `routes=${leafRoutes}`);

  // Verify Focal Convergence Optician's Clarity tree buff grants focal_clarity on cast
  {
    const w = makeArena(3301);
    const inst = makeSkillInstance(SKILLS.focal_convergence, 20, 2);
    w.meta.knownSkills.set('focal_convergence', inst);
    w.player.skills[0] = inst;
    w.pickTreeNode('focal_convergence', 'cataclysmic_focus');
    w.pickTreeNode('focal_convergence', 'magnified_crossfire');
    w.pickTreeNode('focal_convergence', 'focal_clarity_grant');
    w.useSkill(w.player, inst, vec(w.player.pos.x + 120, w.player.pos.y));
    step(w, 0.1);
    check("Focal Convergence tree grants Optician's Clarity (focal_clarity) buff on cast",
      w.player.buffs.has('focal_clarity'));
  }

  const uncut = makeSkillInstance(SKILLS.achromatic_prism);
  const base = previewSkill(makeArena(3302).player, uncut).rows.find(r => r.key === 'opticGain');
  uncut.sockets[0] = { def: SUPPORTS.polished_quicksilver, level: 1 };
  check('Polishing a pane leaves its native magnification intact',
    previewSkill(makeArena(3302).player, uncut).rows.find(r => r.key === 'opticGain')?.value === base?.value);

  // Unique items & Catoptric Hall combo verification
  const wUniq = makeArena(3303);
  const astrolabe = forgeItem({ uniqueId: 'astrolabe_of_glass', ilvl: 20, quality: 1 })!;
  const crown = forgeItem({ uniqueId: 'quicksilver_speculum_crown', ilvl: 20, quality: 1 })!;
  wUniq.localSeat.meta.equipped.amulet = astrolabe;
  wUniq.localSeat.meta.equipped.helmet = crown;
  wUniq.recalcPlayer();
  wUniq.player.mana = wUniq.player.maxMana();
  check('Equipping Astrolabe of Glass + Quicksilver Speculum-Crown grants Silvered Speculum, Focal Convergence, +1 bounce, +1 split, and Catoptric Hall',
    Boolean(wUniq.localSeat.grantedInsts?.has('silvered_speculum')
      && wUniq.localSeat.grantedInsts?.has('focal_convergence')
      && wUniq.player.sheet.get('combo_catoptric_hall') >= 1
      && wUniq.player.sheet.get('opticBounceCount') >= 1
      && wUniq.player.sheet.get('opticSplitCount') >= 1));

  const gSpec = wUniq.localSeat.grantedInsts!.get('silvered_speculum')!;
  const gConv = wUniq.localSeat.grantedInsts!.get('focal_convergence')!;
  wUniq.player.skills[0] = gSpec;
  wUniq.player.skills[1] = gConv;
  wUniq.useSkill(wUniq.player, gSpec, vec(wUniq.player.pos.x + 120, wUniq.player.pos.y));
  step(wUniq, 0.55, 0.05);
  wUniq.useSkill(wUniq.player, gConv, vec(wUniq.player.pos.x + 180, wUniq.player.pos.y));
  step(wUniq, 0.2, 0.05);
  check('Casting Silvered Speculum -> Focal Convergence triggers Catoptric Hall (speculum_alignment buff)',
    wUniq.player.buffs.has('speculum_alignment'));
}

{
  const stats = ['opticGain', 'opticBounceCount', 'opticSplitCount', 'opticRange', 'opticFlareDamage',
    'writMaxCount', 'writPerTarget', 'writBindRange', 'writTickRate', 'writHostDamage', 'writSurgeDamage', 'writSeekSpeed'];
  check('Optical and Writ passives keep their emblems and the Observatory gear suffix', stats.every(k => PASSIVE_STAT_SYMBOLS[k])
    && PASSIVE_TAG_SYMBOLS.optic && PASSIVE_TAG_SYMBOLS.writ && PASSIVE_TAG_SYMBOLS['vs:writBound']
    && Object.values(ITEM_AFFIXES).some(a => a.id.startsWith('optic_dispersion')));
  const { w, hero, at, cast } = scene();
  hero.sheet.setSource('global-optics', [mod('opticSplitCount', 'flat', 1), mod('opticGain', 'increased', .5)]);
  cast('achromatic_prism', 80);
  w.spawnProjectile(hero, makeSkillInstance(SKILLS.firebolt), at(74), 0);
  step(w, .03, .01);
  check('Global splits and magnification apply once across the pane and the incoming shot',
    w.projectiles.length === 2 && Math.abs(w.projectiles.reduce((sum, p) => sum + p.mult, 0) - 1.5) < .001);
}

function inscribe(id: string, ...gems: string[]) {
  const art = makeSkillInstance(SKILLS[id], 1, gems.length);
  gems.forEach((gem,i) => art.sockets[i] = { def: SUPPORTS[gem], level: 3 });
  return art;
}

{
  const {w, hero, at} = scene();
  const bulb = inscribe('rootstock_bulb', 'polished_quicksilver', 'glint_transom');
  hero.skills.push(bulb); w.executeSkill(hero, bulb, at(80));
  const body = w.actors.find(a => a.owner === hero && a.glass?.face !== undefined)!;
  check('A planted bulb has one silvered face', Number.isFinite(body.glass?.face));
  body.glass!.face = Math.PI;
  const foe = spawnFoe(w,80,44);
  const bolt = makeSkillInstance(SKILLS.firebolt);
  w.spawnProjectile(hero, bolt, at(12), 0);
  step(w,.2,.01);
  const pulse=(id:string)=>bulb.state?.supportPulses?.[id];
  assert.ok(pulse('polished_quicksilver') && !pulse('glint_transom'), 'The blocked shot fires only the face');
  check('The first shot reflects off the lit face and spends no glint',
    w.projectiles.some(p => Math.cos(p.dir) < -.95) && body.glass!.dullUntil! > w.time && !body.glass!.glintAt);
  const before = foe.life;
  w.spawnProjectile(hero, bolt, at(40), 0);
  step(w,.17,.01);
  check('A second shot goes through the dull construct and fires a single glint',
    foe.life < before && body.glass!.glintAt! > w.time && w.projectiles.some(p => p.pos.x > body.pos.x && Math.cos(p.dir) > .95));
  const firstGlint=pulse('glint_transom');
  assert.equal(firstGlint?.x,body.pos.x);
  const next = body.glass!.glintAt, after = foe.life;
  w.spawnProjectile(hero, bolt, at(40), 0); step(w,.15,.01);
  assert.equal(pulse('glint_transom'),firstGlint);
  check('Additional shots share the receiving construct’s glint cooldown',body.glass!.glintAt === next && foe.life === after);
  step(w,2.05,.05);
  w.spawnProjectile(hero, bolt, at(40), 0); step(w,.15,.01);
  check('The original face returns after the silver recharges',body.glass!.dullUntil! > w.time);
}
{
  const {w,hero,at} = scene();
  const front = spawnFoe(w,55), art = inscribe('piercing_arrow','birefringent_cut');
  w.spawnProjectile(hero, art, at(15), 0);
  step(w,.10,.005);
  const shafts = w.projectiles.filter(p => p.inst === art);
  assert.ok(art.state?.supportPulses?.birefringent_cut?.x!==undefined);
  check('First pierce replaces the shaft with two parallel, laterally separated 15% impacts',
    front.life < front.maxLife() && shafts.length === 2 && shafts.every(p => p.mult === .15 && !p.parallelReady && p.hits.has(front.id))
    && shafts[0].dir === shafts[1].dir && Math.abs(shafts[0].pos.y - shafts[1].pos.y) >= 10);
}
{
  const {w,hero,at} = scene();
  const focal = inscribe('focal_convergence','observatory_array'); hero.skills.push(focal);
  w.executeSkill(hero, focal, at(120));
  step(w,.02,.01);
  const a = w.actors.find(p => p.glass?.partner)!;
  const b = a.glass!.partner!, mid = vec((a.pos.x+b.x)/2, (a.pos.y+b.y)/2);
  const angle = Math.atan2(b.y-a.pos.y,b.x-a.pos.x) + Math.PI/2;
  const foe = spawnFoe(w, mid.x - hero.pos.x + 25 * Math.cos(angle), mid.y - hero.pos.y + 25 * Math.sin(angle));
  step(w,.02,.01);
  const before = foe.life;
  foe.pos = vec(mid.x-25*Math.cos(angle),mid.y-25*Math.sin(angle)); step(w,.01,.01);
  const watch = w.actors.find(p => p.glass?.marked === foe.id)!;
  assert.equal(w.glassSightTarget(watch), foe);
  assert.equal(w.glassSightTarget(watch), foe, 'inspecting the lock never spends it');
  assert.ok(a.glass!.sightReadyAt! > w.time && focal.state?.supportFiredAt?.observatory_array !== undefined);
  const peer = makeArena(); applySnapshot(peer, serializeSnapshot(w,1));
  const replica = peer.actors.find(p => p.glass?.marked !== undefined)!;
  assert.equal(peer.glassSightTarget(replica)?.pos.x, foe.pos.x, 'guest can see the actual redirected bearing');
  assert.ok(focal.state?.supportPulses?.observatory_array);
  check('Crossing a Focal Convergence sightline draws fire before the four mirrors converge',
    foe.life < before && w.actors.some(p => p.glass?.marked === foe.id) && w.actors.some(p => p.mirror?.kind === 'focus' && !p.dead));
}
{
  const {w,hero,at} = scene();
  const bulb = makeSkillInstance(SKILLS.rootstock_bulb); hero.skills.push(bulb);
  w.executeSkill(hero, bulb, at(70));
  const body = w.actors.find(a => a.owner === hero && a.construct)!;
  const ray = inscribe('heliostat_ray','solar_aperture','collimated_beam');
  const foe = spawnFoe(w,110,24);
  w.executeSkill(hero,ray,at(200));
  const ember = body.glass?.ember, beam = w.flashes.find(f => f.taper);
  assert.ok(ray.state?.supportPulses?.collimated_beam);
  assert.equal(ray.state?.supportPulses?.solar_aperture?.x,ember?.pos.x);
  check('A single ray primes a visible ember and tapers from base to tip',ember && beam?.taper && beam.taper[0] > beam.taper[1]);
  const peer = makeArena(); applySnapshot(peer, serializeSnapshot(w,1));
  check('A remote player receives the same focal point and beam widths',peer.actors.some(a => a.glass?.ember?.pos.x === ember!.pos.x)
    && peer.flashes.some(f => f.taper?.[0] === beam!.taper![0] && f.taper?.[1] === beam!.taper![1]));
  const before = foe.life;
  w.spawnProjectile(hero, makeSkillInstance(SKILLS.firebolt),at(45),0); step(w,.19,.01);
  check('A separate ordinary projectile ignites the ember beside its line', !body.glass?.ember && foe.life < before);
}
{
  const {w,hero,at} = scene();
  w.doodads = [{ pos: at(135), radius: 25, kind: 'rock', rot: 0 } as typeof w.doodads[number]];
  w.markDoodadsChanged();
  const art = inscribe('piercing_arrow','catoptric_volley');
  const sight = (w as unknown as { sightTerrainBank: (a: typeof hero, i: typeof art, p: typeof hero.pos) => typeof hero.bankSight }).sightTerrainBank(hero,art,at(220));
  const previewPulses=art.state?.supportPulses;
  assert.equal(previewPulses,undefined,'An aim preview cannot fire Catoptric Volley');
  const foe = spawnFoe(w,65);
  w.spawnProjectile(hero,art,at(10),0);
  const p = w.projectiles.at(-1)!;
  for (let i=0;i<80 && !p.bankReturns;i++) step(w,.005,.005);
  const first = foe.maxLife()-foe.life;
  assert.ok(art.state?.supportPulses?.catoptric_volley);
  check('An aimed wall bank predicts the returning leg and only rearms a pierced victim',
    sight && sight[0].exit.x < sight[0].hit.x && Math.cos(p.dir) < -.9 && first > 0 && p.bankReturns?.has(foe.id));
  step(w,.14,.005);
  const second = foe.maxLife()-foe.life-first;
  check('The aligned bank hits the pierced enemy again for reduced damage',second > 0 && second < first && !p.bankReturns?.has(foe.id));
}
{
  const {w,hero,at} = scene();
  const bulb = makeSkillInstance(SKILLS.rootstock_bulb); hero.skills.push(bulb);
  w.executeSkill(hero,bulb,at(70));
  const body = w.actors.find(a => a.owner === hero && a.construct)!;
  const shot = inscribe('firebolt','solar_aperture','glint_transom');
  hero.sheet.setSource('volley',[mod('projectileCount','flat',1)]);
  const foe = spawnFoe(w,80,64);
  w.executeSkill(hero,shot,at(160));
  const siblings = w.projectiles.filter(p => p.caster === hero);
  assert.ok(siblings.length > 1 && new Set(siblings.map(p => p.opticalUse)).size === 1);
  for (const p of siblings) { p.dir = p.guideDir = 0; p.pos = at(35); }
  step(w,.23,.01);
  check('A multi-shot cast cannot ignite its own ember; a projectile-socketed Transom still glints once',
    !!body.glass?.ember && !!body.glass.glintAt && foe.life < foe.maxLife());
}

{
  const measure = (atRange: number) => {
    const {w,hero,at} = scene();
    const ray = inscribe('prismatic_ray','collimated_beam');
    const target = spawnFoe(w,atRange);
    w.executeSkill(hero,ray,at(250));
    return target.maxLife() - target.life;
  };
  check('A non-Glassworks Prismatic Ray deals a stronger hit at its narrow tip than at the base',measure(236) > measure(24));
}

// Socket admission across the catalog, including non-Glassworks hosts.
{
  const fullCensus = compatCensus();
  const opticRows = fullCensus.rows.filter(r =>
    OPTIC_ARTS.some(id => r.skillId === id || r.skillId.startsWith(id + '@')));
  const opticSuspects = opticRows.filter(r => r.suspect?.length);
  const opticSupSet = new Set<string>(OPTIC_SUPPORTS);
  const opticUnread = fullCensus.rows.filter(r =>
    r.fit === 'host' && !r.skillId.includes('@') && opticSupSet.has(r.supportId) && r.unread?.length);
  check('compatCensus reports 0 tag-hygiene suspects on Optic arts and 0 unread payloads on all 7 Optic inscriptions',
    opticSuspects.length === 0 && opticUnread.length === 0,
    `rows=${opticRows.length}, suspects=${opticSuspects.length}, opticSupportUnread=${opticUnread.length}`);

  const pairs = [
    ['flame_totem','polished_quicksilver'], ['piercing_arrow','birefringent_cut'],
    ['focal_convergence','observatory_array'], ['heliostat_ray','collimated_beam'],
    ['noctilucent_lance','collimated_beam'], ['focusing_ray','collimated_beam'],
    ['firebolt','catoptric_volley'], ['firebolt','solar_aperture'],
    ['heliostat_ray','solar_aperture'], ['rootstock_bulb','glint_transom'], ['firebolt','glint_transom'],
  ];
  for (const [art, gem] of pairs) check(art + ' accepts ' + gem, supportFitsInst(SUPPORTS[gem], makeSkillInstance(SKILLS[art])));
  check('A pierce Inscription opens the Cut on Firebolt; Catoptric alone leaves the shot at zero pierce',
    supportFitsInst(SUPPORTS.birefringent_cut, inscribe('firebolt','piercing'))
      && !supportFitsInst(SUPPORTS.birefringent_cut, inscribe('firebolt','catoptric_volley')));
  check('A Rootstock Bulb and a mobile echo refuse an Observatory sightline',
    !supportFitsInst(SUPPORTS.observatory_array, makeSkillInstance(SKILLS.rootstock_bulb))
      && !supportFitsInst(SUPPORTS.observatory_array, makeSkillInstance(SKILLS.shadow_clone)));
  check('An unmodified Firebolt needs a source of pierce for Birefringent Cut',
    !supportFitsInst(SUPPORTS.birefringent_cut, makeSkillInstance(SKILLS.firebolt)));
}

{
  const {w,hero,at,cast,pane}=scene();
  cast('silvered_speculum',85); pane().facing=Math.PI/4;
  cast('silvered_speculum',85,-75); pane().facing=-Math.PI/4;
  const art=inscribe('piercing_arrow','catoptric_volley'); hero.skills[0]=art;
  const input=()=>w.applyInputs(new Map([[w.localSeat.id,{dx:0,dy:0,aim:at(250),edge:[],held:[]}]]),.01);
  input(); assert.equal(hero.bankSight,undefined);
  assert.ok(w.useSkill(hero,art,at(250),true)); input();
  const marks=(hero.bankSight as {hit:{x:number;y:number};exit:{x:number;y:number}}[]|undefined) ?? [];
  check('Catoptric sights both angled mirrors only while the inscribed arrow is casting',marks.length===2 && marks.every(m=>Math.hypot(m.exit.x-m.hit.x,m.exit.y-m.hit.y)<=20));
  hero.casting=null; input(); assert.equal(hero.bankSight,undefined);
}
{
  const {w,hero,at,cast,pane}=scene();
  cast('silvered_speculum',125);
  pane().facing=0;
  const art=inscribe('piercing_arrow','catoptric_volley');
  const target=spawnFoe(w,65);
  w.spawnProjectile(hero,art,at(10),0);
  const shot=w.projectiles.at(-1)!;
  for(let i=0;i<100 && !shot.bankReturns;i++) step(w,.005,.005);
  const outward=target.maxLife()-target.life;
  assert.ok(outward>0 && shot.bankReturns?.has(target.id));
  step(w,.22,.005);
  const returning=target.maxLife()-target.life-outward;
  check('A real mirror face returns a pierced arrow onto the same target at reduced strength',
    returning>0 && returning<outward && !shot.bankReturns?.has(target.id));
}
console.log(`\nALL ${passed} OPTIC PROBE CHECKS PASSED!`);
