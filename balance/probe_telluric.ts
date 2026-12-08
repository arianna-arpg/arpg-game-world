import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { TELLURIC_TREES } from '../src/data/telluricTrees';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { ITEM_AFFIXES } from '../src/data/itemaffixes';
import { COMBO_RULES } from '../src/data/combos';
import { UNIQUES } from '../src/data/uniques';
import { DEBUFF_LOOKS } from '../src/data/debuffLooks';
import { validateContent } from '../src/data/validate';
import { mechanicTopic } from '../src/meta/mechanics';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { compatCensus } from '../src/sim/compat';
import {
  instanceEffects, instanceTelluric, makeSkillInstance,
} from '../src/engine/skills';
import { previewSkill } from '../src/engine/skillPreview';
import { forgeItem } from '../src/engine/itemgen';
import { mod, STAT_DEFS } from '../src/engine/stats';
import { STATUS_DEFS } from '../src/engine/status';
import { dist, vec } from '../src/core/math';
import { rebuildSkill, serializeCharacter } from '../src/meta/character';
import { applySeatMeta, applySnapshot, serializeSeatMeta, serializeSnapshot } from '../src/net/snapshot';
import { PASSIVE_STAT_SYMBOLS, PASSIVE_TAG_SYMBOLS } from '../src/data/passiveNodeSymbols';

const TELLURIC_ARTS = [
  'siderite_lance', 'amber_discharge', 'iron_terrella',
  'ferric_annulus', 'compass_hammer', 'declination_reversal',
] as const;

const TELLURIC_SUPPORTS = [
  'lodestar_coil', 'coercive_flux', 'voltaic_arc_gap',
  'wide_meridian', 'bipolar_imprint', 'twin_terrellas',
] as const;

const TELLURIC_STATS = [
  'telluricGain', 'telluricForce', 'telluricRange',
  'fluxDischarge', 'telluricMaxPoles', 'dipolarOnHit',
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
  foe.brain = undefined;
  foe.pos.x = w.player.pos.x + dx;
  foe.pos.y = w.player.pos.y + dy;
  foe.sheet.setSource('qa_hp', [
    mod('life', 'override', hpOverride),
    mod('lifeRegen', 'override', 0),
    mod('evasion', 'override', 0),
    mod('blockChance', 'override', 0),
  ]);
  foe.life = foe.maxLife();
  w.actors.push(foe);
  return foe;
}

// ---------------------------------------------------------------------------
// 1. Boot Validation, Catalog Registration, Status Seals & Tree Structure
// ---------------------------------------------------------------------------
{
  const warnings: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => { warnings.push(args.map(String).join(' ')); };
  try { validateContent(); } finally { console.warn = origWarn; }
  const telluricWarnings = warnings.filter(w =>
    TELLURIC_ARTS.some(id => w.includes(id))
    || TELLURIC_SUPPORTS.some(id => w.includes(id))
    || TELLURIC_STATS.some(id => w.includes(id))
    || w.includes('boreal_pole') || w.includes('austral_pole') || w.includes('telluric'));
  check('Boot validateContent() reports zero Telluric warnings', telluricWarnings.length === 0, telluricWarnings.join('; '));

  for (const id of TELLURIC_ARTS) {
    const def = SKILLS[id];
    check(`Art '${id}' registered with 'telluric' tag and 15-node tree`,
      Boolean(def && def.tags.includes('telluric') && TELLURIC_TREES[id] && TELLURIC_TREES[id].nodes?.length === 15));
  }
  for (const id of TELLURIC_SUPPORTS) {
    check(`Inscription '${id}' registered in SUPPORTS`, Boolean(SUPPORTS[id]));
  }
  for (const st of TELLURIC_STATS) {
    check(`Stat '${st}' registered in STAT_DEFS & PASSIVE_STAT_SYMBOLS`, Boolean(STAT_DEFS[st] && PASSIVE_STAT_SYMBOLS[st]));
  }
  check('Boreal & Austral Pole statuses registered with SVG crown seals in DEBUFF_LOOKS',
    Boolean(STATUS_DEFS.boreal_pole && STATUS_DEFS.austral_pole
      && DEBUFF_LOOKS.boreal_pole?.body?.crownSlot === true
      && DEBUFF_LOOKS.austral_pole?.body?.crownSlot === true));
  check('Passive tag symbols registered for telluric and vs:poleStamped',
    Boolean(PASSIVE_TAG_SYMBOLS.telluric && PASSIVE_TAG_SYMBOLS['vs:poleStamped']));
}

// ---------------------------------------------------------------------------

const equip = (w: ReturnType<typeof makeArena>, id: string, slot = 0) => {
  const inst = makeSkillInstance(SKILLS[id]);
  w.player.skills[slot] = inst;
  return inst;
};
const pole = (a: ReturnType<typeof spawnFoe>) => a.statuses.find(s => s.id === 'austral_pole' || s.id === 'boreal_pole')?.id;
{
  const w = makeArena(), p = w.player, foe = spawnFoe(w, 75), behind = spawnFoe(w, 110), lance = equip(w, 'siderite_lance');
  const cold = foe.sheet.get('coldRes');
  w.executeSkill(p, lance, foe.pos);
  step(w, .21, .015);
  check('An accurate lance embeds one visible needle and stops at the first body', pole(foe) === 'boreal_pole' && !pole(behind) && w.magnetism.marks().filter(m => m.kind === 'shard').length === 1);
  check('Cold exposure belongs to the shard', Math.abs(foe.sheet.get('coldRes') - cold + .03) < 1e-8);
  w.executeSkill(p, lance, foe.pos);
  step(w, .24, .015);
  check('A second lance striking the exposed shard breaks it and repels its host', !w.magnetism.hasShards && foe.sheet.get('coldRes') === cold && dist(foe.pos, p.pos) > 75);
}
{
  const w = makeArena(), p = w.player, lance = equip(w, 'siderite_lance'), foe = spawnFoe(w, 68);
  const initial = foe.sheet.get('coldRes');
  const point = (dy: number) => vec(foe.pos.x, foe.pos.y + dy);
  w.executeSkill(p, lance, point(-.79 * foe.radius));
  step(w, .19, .01);
  w.executeSkill(p, lance, point(.79 * foe.radius));
  step(w, .19, .01);
  check('Two separately aimed needles coexist and stack exposure', Math.abs(foe.sheet.get('coldRes') - initial + .06) < 1e-8);
  step(w, 6 * p.sheet.get('effectDuration') + 1, .02);
  check('Expired needles return exactly their resistance reduction', !w.magnetism.hasShards && foe.sheet.get('coldRes') === initial);
}
{
  const w = makeArena(), p = w.player, lance = equip(w, 'siderite_lance'), a = spawnFoe(w, 80), b = spawnFoe(w, 132);
  p.sheet.setSource('pierce', [mod('pierceCount', 'flat', 1)]);
  w.executeSkill(p, lance, b.pos);
  step(w, .36, .015);
  check('Invested pierce embeds a separate shard in each struck enemy', pole(a) === 'boreal_pole' && pole(b) === 'boreal_pole' && w.magnetism.marks().filter(m => m.kind === 'shard').length === 2);
}
{
  const w = makeArena(), p = w.player, a = spawnFoe(w, 68), near = spawnFoe(w, 68, 32), lash = equip(w, 'amber_discharge');
  a.applyStatus('boreal_pole', 0, 1, 'probe', { casterId: p.id });
  check('Arc-Lash starts a normal held cast', w.useSkill(p, lash, a.pos));
  step(w, .12, .02);
  check('The tip takes time to reach its aim', pole(a) === 'boreal_pole');
  step(w, .57, .02);
  check('The drawn current reverses its first enemy without splashing the neighbor', pole(a) === 'austral_pole' && near.life === near.maxLife() && w.zones.some(z => z.inst === lash && z.seg));
  step(w, 3.1, .025);
  check('Arc-Lash releases at its duration cap', !p.casting);
}
{
  const w = makeArena(), p = w.player, a = spawnFoe(w, 65), b = spawnFoe(w, 65 + a.radius * 2 + 1), inst = equip(w, 'ferric_annulus');
  check('An empty Annulus refuses before spending mana', !w.useSkill(p, inst, a.pos));
  a.applyStatus('boreal_pole', 0, 1, 'probe', { casterId: p.id });
  b.applyStatus('austral_pole', 0, 1, 'probe', { casterId: p.id });
  step(w, .05, .01);
  check('A contact collapse charges a visible filing', w.magnetism.count(p) === 1 && w.magnetism.marks().some(m => m.kind === 'filing'));
  w.executeSkill(p, inst, a.pos);
  check('The aimed throw empties its bank into real flights', w.magnetism.count(p) === 0 && w.projectiles.some(s => s.inst.def.id === inst.def.id));
}
{
  const w = makeArena(), p = w.player, foe = spawnFoe(w, 70), brand = equip(w, 'iron_terrella');
  check('Lodestar acquires its target through the normal cast', w.useSkill(p, brand, foe.pos));
  step(w, .55, .025);
  const start = foe.life;
  step(w, 1.1, .025);
  check('Targeted Lodestar travels with and wounds its living host', w.magnetism.brands.has(foe) && foe.life < start && !pole(foe));
  const bolt = equip(w, 'firebolt', 1);
  w.executeSkill(p, bolt, vec(foe.pos.x, foe.pos.y + 30));
  const proj = w.projectiles[0];
  proj.pos = vec(foe.pos.x - 24, foe.pos.y + 16);
  proj.dir = 0;
  const speed = proj.speed;
  w.magnetism.steer(proj, .1);
  check('The field bends a flight without changing its speed', proj.dir < 0 && proj.speed === speed);
  check('Excitation works through the parent meta binding', w.useMetaSkill(p, brand, foe.pos));
  check('First excitation supplies a maximum Boreal pole', w.magnetism.brands.get(foe)?.pole === 'boreal_pole');
  const markedLife = foe.life;
  const nearby = spawnFoe(w, 72, 18), far = spawnFoe(w, 185);
  const lash = equip(w, 'amber_discharge', 2);
  p.pos = vec(foe.pos.x - 7, foe.pos.y);
  w.executeSkill(p, lash, foe.pos);
  check('A contrary hit on an excited field collapses locally', foe.life < markedLife && nearby.life < nearby.maxLife() && far.life === far.maxLife());
  const peer = makeArena();
  applySnapshot(peer, serializeSnapshot(w, 1));
  check('Peer sees the same attached field', peer.magnetism.marks().some(m => m.kind === 'field' && m.color === '#9fd9ff'));
}
{
  const w = makeArena(), p = w.player, maul = equip(w, 'compass_hammer'), decl = equip(w, 'declination_reversal', 1), a = spawnFoe(w, 29);
  w.executeSkill(p, maul, a.pos);
  check('Compass Maul can start a polarity on its own', !!pole(a));
  const before = pole(a), neutral = spawnFoe(w, 33, 18), outside = spawnFoe(w, 140);
  w.executeSkill(p, decl, a.pos);
  check('Great Declination reverses, seeds neutrals and spares actors outside its compressed radius', before !== pole(a) && !!pole(a) && !!pole(neutral) && !pole(outside) && outside.life === outside.maxLife());
}
{
  const w = makeArena(), p = w.player, maul = equip(w, 'compass_hammer'), bank = equip(w, 'ferric_annulus', 1);
  const struck = spawnFoe(w, 30), blocker = spawnFoe(w, 30 + 2 * struck.radius + 9);
  struck.applyStatus('austral_pole', 0, 1, 'probe', { casterId: p.id });
  w.executeSkill(p, maul, struck.pos);
  const direct = struck.maxLife() - struck.life;
  step(w, .3, .01);
  check('A real Maul body impact pays more than its opening hit and supplies filings', blocker.maxLife() - blocker.life > direct && w.magnetism.count(p) > 0);
  const unmarked = spawnFoe(w, 0, 64);
  w.executeSkill(p, bank, unmarked.pos);
  step(w, .35, .01);
  check('A collision-funded filing seeds a previously unpolarized enemy', !!pole(unmarked));
}
{
  const w = makeArena(), p = w.player, ring = equip(w, 'ferrofluid_meniscus'), hostile = spawnFoe(w, 150), fire = makeSkillInstance(SKILLS.firebolt);
  const patch = (dx: number) => ({ caster: hostile, inst: fire, pos: vec(p.pos.x + dx, p.pos.y), radius: 9, color: '#e48a3c', tier: p.tier,
    delay: 0, exploded: true, linger: 8, tickInterval: .35, tickTimer: .1, shape: 0, facing: 0, dmgMult: .4, depth: 1 });
  const eye = patch(0), edge = patch(42);
  w.zones.push(eye, edge);
  w.executeSkill(p, ring, p.pos);
  const hp = p.life;
  step(w, .3, .02);
  check('The rim takes hostile ground while its hollow center still deals damage', w.magnetism.warped(edge) && !w.magnetism.warped(eye) && p.life < hp);
  const cut = w.magnetism.marks().find(m => m.kind === 'cut')!;
  const center = (pts: typeof cut.points) => vec(pts.reduce((n, v) => n + v.x, 0) / pts.length, pts.reduce((n, v) => n + v.y, 0) / pts.length);
  p.pos.x += 90;
  step(w, .1, .02);
  const carried = center(w.magnetism.marks().find(m => m.kind === 'material')!.points);
  check('The wave removes captured ground from the source and transports its hitbox', w.magnetism.zoneContact(edge, center(cut.points), 0) === false && w.magnetism.zoneContact(edge, carried, 0) === true);
  step(w, 3.9, .02);
  const dropped = w.magnetism.marks().find(m => m.kind === 'material')!;
  p.pos.x += 90;
  step(w, .1, .02);
  check('Release leaves the same footprint on the floor', !w.magnetism.marks().some(m => m.kind === 'rim') && w.magnetism.zoneContact(edge, center(dropped.points), 0) === true);
  const victim = spawnFoe(w, 0, 0);
  victim.team = p.team;
  victim.pos = center(dropped.points);
  const before = victim.life;
  step(w, .55, .025);
  check('The dropped strip still hits for its original hostile owner', victim.life < before);
}
{
  // Material transport observes authored terrain lifetime and shape.
  const test = makeArena(914), owner = test.player, sea = equip(test, 'ferrofluid_meniscus');
  const mud = vec(owner.pos.x + 42, owner.pos.y);
  test.addTempGround(mud, 'mud', 12, 1.2);
  test.executeSkill(owner, sea, owner.pos);
  step(test, .14, .02);
  const cut = test.magnetism.marks().find(m => m.kind === 'cut')!;
  check('A ring sector picks up muddy terrain', !!cut);
  const sample = (ps: typeof cut.points) => vec(ps.reduce((x, p) => x + p.x, 0) / ps.length, ps.reduce((y, p) => y + p.y, 0) / ps.length);
  owner.pos.x += 70;
  step(test, .1, .02);
  const carried = test.magnetism.marks().find(m => m.kind === 'material')!;
  check('Traversable terrain moves its ground effect and leaves clear floor', !test.groundAt(sample(cut.points)) && test.groundAt(sample(carried.points))?.kind === 'mud');
  step(test, 1.3, .02);
  check('Temporary terrain keeps its original expiration', !test.magnetism.marks().some(m => m.kind === 'material'));
}

{
  // Preview rows, Codex topic, Uniques, Combo Grammar, Affixes & Banner
  const wPrev = makeArena(4116);
  for (const id of TELLURIC_ARTS) {
    const inst = makeSkillInstance(SKILLS[id], 12);
    const prev = previewSkill(wPrev.player, inst);
    check(`previewSkill('${id}') surfaces Telluric rows`,
      prev.rows.some(r => r.key.startsWith('telluric')));
  }
  const topic = mechanicTopic('rule/telluricMagnetism');
  check('Codex topic rule/telluricMagnetism resolves with related Boreal/Austral & Telluric stat links',
    Boolean(topic && topic.related.includes('status/boreal_pole') && topic.related.includes('stat/telluricGain')));

  check('Affixes, Magnetic Reversal combo, 2 Uniques & Memory Banner registered cleanly',
    Boolean(ITEM_AFFIXES.dmg_telluric && ITEM_AFFIXES.relic_dmg_telluric
      && ITEM_AFFIXES.telluric_compass && ITEM_AFFIXES.telluric_coercion && ITEM_AFFIXES.vs_polestamped
      && COMBO_RULES.magnetic_reversal
      && UNIQUES.gilberts_brass_armilla && UNIQUES.gauntlets_of_the_iron_meridian
      && MEMORY_BANNERS.some(b => b.id === 'irons_of_the_telluric_compass')));

  // Forge & equip both Uniques to verify itemgen & granted-skill/combo wiring
  const wUniq = makeArena(4199);
  const armilla = forgeItem({ uniqueId: 'gilberts_brass_armilla', ilvl: 25, quality: 1 })!;
  const gauntlets = forgeItem({ uniqueId: 'gauntlets_of_the_iron_meridian', ilvl: 25, quality: 1 })!;
  wUniq.localSeat.meta.equipped.amulet = armilla;
  wUniq.localSeat.meta.equipped.gloves = gauntlets;
  wUniq.recalcPlayer();
  check("Equipping Gilbert's Brass Armilla + Gauntlets of the Iron Meridian grants Compass Maul, Great Declination, Magnetic Reversal, +1 Terrella & Dipolar Imprint",
    Boolean(wUniq.localSeat.grantedInsts?.has('compass_hammer')
      && wUniq.localSeat.grantedInsts?.has('declination_reversal')
      && wUniq.player.sheet.get('combo_magnetic_reversal') >= 1
      && wUniq.player.sheet.get('telluricMaxPoles') >= 1
      && wUniq.player.sheet.get('dipolarOnHit') >= 1));
}

// ---------------------------------------------------------------------------
// 10. All Specialization Leaf Routes: Save & Co-Op Wire Roundtrips + Co-Op Snapshot Parity
// ---------------------------------------------------------------------------
{
  let leafRoutes = 0;
  for (const id of TELLURIC_ARTS) {
    const def = SKILLS[id];
    const nodes = def.tree!.nodes!;
    const roots = nodes.filter(n => !n.links?.length && nodes.some(c => c.links?.includes(n.id)));
    for (const root of roots) {
      const mids = nodes.filter(n => n.links?.includes(root.id));
      for (const mid of mids) {
        const leaves = nodes.filter(n => n.links?.includes(mid.id));
        for (const leaf of leaves) {
          leafRoutes++;
          const w = makeArena(4200 + leafRoutes);
          const inst = makeSkillInstance(def, 20, 2);
          w.meta.knownSkills.set(id, inst);
          w.player.skills[0] = inst;
          for (const nid of [root.id, mid.id, leaf.id]) {
            w.pickTreeNode(id, nid);
            assert.ok(inst.treeNodes?.includes(nid), `pick ${id}:${nid}`);
          }
          const saved = rebuildSkill(serializeCharacter(w).knownSkills.find(k => k.skillId === id)!)!;
          assert.equal(canonical(instanceTelluric(saved)), canonical(instanceTelluric(inst)));
          assert.equal(canonical(instanceEffects(saved)), canonical(instanceEffects(inst)));
          const other = makeArena(4300 + leafRoutes);
          applySeatMeta(other, other.localSeat, serializeSeatMeta(w.localSeat));
          const wired = other.meta.knownSkills.get(id)!;
          assert.equal(canonical(instanceTelluric(wired)), canonical(instanceTelluric(inst)));
          assert.equal(canonical(instanceEffects(wired)), canonical(instanceEffects(inst)));
        }
      }
    }
  }
  check(`All ${leafRoutes} Telluric specialization tree leaf routes survive w.pickTreeNode, save & co-op wire roundtrips`, leafRoutes === 48);

}
// 11. Support Census Hygiene & Live probePair Verdicts (All 6 Telluric Supports!)
// ---------------------------------------------------------------------------
{
  const census = compatCensus();
  const telluricSuspects = census.rows.filter(r =>
    r.suspect?.length && (TELLURIC_ARTS.some(id => r.skillId === id || r.skillId.startsWith(id + '@'))
      || TELLURIC_SUPPORTS.includes(r.supportId as typeof TELLURIC_SUPPORTS[number])));
  const telluricUnread = census.rows.filter(r =>
    r.fit === 'host' && !r.skillId.includes('@') && r.unread?.length
    && TELLURIC_SUPPORTS.includes(r.supportId as typeof TELLURIC_SUPPORTS[number]));
  check('compatCensus() reports 0 Telluric suspects and 0 unread host rows across all 6 Telluric inscriptions',
    telluricSuspects.length === 0 && telluricUnread.length === 0,
    `suspects=${telluricSuspects.length}, unread=${telluricUnread.map(r => `${r.skillId}|${r.supportId}`).join(',')}`);

}
console.log(passed+" Telluric checks passed");
