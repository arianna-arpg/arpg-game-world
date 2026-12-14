import assert from 'node:assert/strict';
import { castMeridian, fieldFootprint, meridianContains, meridianReach } from '../src/engine/meridian';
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
  instanceEffects, instanceTelluric, makeSkillInstance, supportFitsInst,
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
  'wide_meridian', 'counterwound_ribbon', 'bipolar_imprint', 'twin_terrellas',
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
  check('A fresh Annulus starts with no banked filings', w.magnetism.count(p) === 0);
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
  const w = makeArena(), p = w.player, bank = equip(w, 'ferric_annulus'), neutral = spawnFoe(w,65);
  check('Empty Ferric Annulus accepts the normal hotbar cast', w.magnetism.count(p)===0 && w.useSkill(p,bank,neutral.pos));
  step(w,1,.01);
  check('The starter filing polarizes a neutral without another magnetic Art',!!pole(neutral) && w.magnetism.count(p)===0);
}
{
  const w = makeArena(), p = w.player;
  equip(w,'compass_hammer'); equip(w,'amber_discharge',1); equip(w,'ferric_annulus',2);
  const near=spawnFoe(w,32), far=spawnFoe(w,98);
  step(w,.1);
  check('A majority Austral bar and a dual-pole Art radiate Boreal only at close range',pole(near)==='boreal_pole' && !pole(far));
  equip(w,'siderite_lance',3); step(w,.25);
  check('An even bar turns the aura off',!w.magnetism.marks().some(m=>m.kind==='maulAura'));
  p.skills[1]=null; step(w,.25);
  check('Removing the Austral Art reverses the aura',pole(near)==='austral_pole');
  p.skills[0]=null; step(w,.25);
  check('Removing Maul retires its aura',!w.magnetism.marks().some(m=>m.kind==='maulAura'));
}
{
  const w=makeArena(),p=w.player,maul=equip(w,'compass_hammer'), edge=spawnFoe(w,1);
  edge.pos.x=p.pos.x+p.radius+43+edge.radius+5;
  edge.applyStatus('austral_pole',0,1,'test');
  w.executeSkill(p,maul,edge.pos);
  check('The tip draws a fringe target into the same swing and Austral pulls inward',edge.life<edge.maxLife() && !!edge.push && edge.push.vx<0);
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
  struck.applyStatus('boreal_pole', 0, 1, 'probe', { casterId: p.id });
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

const inscribe = (w: ReturnType<typeof makeArena>, art: string, gem: string, slot = 0) => {
  const inst = equip(w, art, slot);
  inst.sockets[0] = { def: SUPPORTS[gem], level: 5 };
  return inst;
};
{
  const w = makeArena(), p = w.player, bolt = inscribe(w,'firebolt','lodestar_coil');
  const aim = vec(p.pos.x+120,p.pos.y);
  const cast = (at = aim) => { w.executeSkill(p,bolt,at); return w.projectiles[w.projectiles.length-1]; };
  const ordinary = cast().speed;
  cast(vec(aim.x,aim.y+100));
  check('Distant casts restart Winding', !w.compassInk.marks().some(m=>m.kind==='winding' && m.size===8));
  cast(vec(aim.x+3,aim.y+100));
  check('Two nearby aim points visibly collapse the lodestar',w.compassInk.marks().some(m=>m.kind==='winding' && m.size===8));
  const other = equip(w,'spark',1);
  w.executeSkill(p,other,aim);
  check('A different projectile spell leaves the charge ready',w.compassInk.marks().some(m=>m.kind==='winding' && m.size===8));
  const miss=cast();
  check('A distant third cast misses the rail and the old lodestar visibly dissipates', miss.speed===ordinary && w.compassInk.marks().some(m=>m.kind==='windingFade'));
  cast();
  const rail=cast(vec(aim.x+64,aim.y));
  check('A third aim on the boundary releases the collapsed star',w.compassInk.marks().some(m=>m.kind==='windingRelease'));
  check('Only the following cast gets triple speed and keeps its normal damage multiplier', rail.speed === 3*ordinary && rail.mult === 1 && cast().speed===ordinary);
  step(w,2.1);
  cast();
  check('Expired Winding primers cannot pair', !w.compassInk.marks().some(m=>m.kind==='winding' && m.size===8));
}
{
  const w=makeArena(),p=w.player,root=inscribe(w,'rootstock_bulb','twin_terrellas');
  const x=p.pos.x+85;
  check('A one-cap cultivar plants the first gimbal pole', w.useSkill(p,root,vec(x,p.pos.y-24)));
  step(w,5.7);
  check('Its natural cooldown leaves time to replant',w.useSkill(p,root,vec(x,p.pos.y+24)));
  step(w,.5);
  check('Replanting opens one gate while keeping the cultivar limit',w.compassInk.marks().filter(m=>m.kind==='gate').length===1
    && w.actors.filter(a=>!a.dead && a.owner===p && a.sourceSkillId==='rootstock_bulb').length===1);
  const bolt=equip(w,'firebolt',1);
  w.executeSkill(p,bolt,vec(x+140,p.pos.y));
  const shot=w.projectiles[w.projectiles.length-1], base=shot.speed;
  let slowed=false, boosted=false;
  for(let i=0;i<330 && !boosted;i++){
    const start=shot.pos.x; w.update(.002);
    if (shot.pos.x-start < base*.002*.5 && shot.pos.x-start>0) slowed=true;
    if(shot.speed>=base*2.99) boosted=true;
  }
  check('The same live projectile brakes inside the gate and accelerates upon clearing it',slowed && boosted);
  const victim=spawnFoe(w,shot.pos.x-p.pos.x+29);
  step(w,.05);
  check('A rail flight can hit a body between frames',victim.life<victim.maxLife());
  const foeBolt=makeSkillInstance(SKILLS.firebolt);
  w.spawnProjectile(victim,foeBolt,vec(x+30,p.pos.y),Math.PI);
  const hostile=w.projectiles[w.projectiles.length-1];
  step(w,.18,.002);
  check('A hostile shot crossing the same gate also receives its exit boost',hostile.gateReleased && hostile.speed===base*3);
  const snap=serializeSnapshot(w,1);
  check('Replicas receive the two physical gate endpoints',snap.magneticMarks?.some(m=>m.kind==='gate' && m.points.length===2));
  step(w,4.1);
  check('The gate expires independently of the remaining construct',!w.compassInk.marks().some(m=>m.kind==='gate'));
}
{
  const w=makeArena(),p=w.player,foe=spawnFoe(w,64),fire=inscribe(w,'firebolt','voltaic_arc_gap');
  w.executeSkill(p,fire,foe.pos);step(w,.23,.01);
  const spark=w.compassInk.marks().find(m=>m.kind==='spark');
  check('A landed non-lightning hit plants a hittable spark',!!spark);
  foe.pos.y+=25;
  const plain=equip(w,'firebolt',1),ray=equip(w,'heliostat_ray',2);
  w.executeSkill(p,plain,spark!.points[0]);step(w,.24,.01);
  check('A fire shot crossing the empty spark cannot detonate it',w.compassInk.hasSparks);
  w.executeSkill(p,ray,spark!.points[0]);
  check('A different lightning Art hits the object after its original host moves, wounding and pulling that host',!w.compassInk.hasSparks && !!foe.push);
}
{
  const w=makeArena(),p=w.player,foe=spawnFoe(w,48),fire=inscribe(w,'firebolt','bipolar_imprint');
  const shock=equip(w,'spark',1);
  // Deterministic single-projectile hits keep the test about application order.
  const guaranteed = (inst: typeof fire) => {
    const delivery=inst.def.delivery;
    inst.def={...inst.def,delivery:delivery.type==='projectile'?{...delivery,count:1,trajectory:undefined}:delivery,
      effects:inst.def.effects.map(e=>e.type==='status'?{...e,chance:1}:e)};
  };
  guaranteed(fire);guaranteed(shock);
  const pops:string[]=[];
  const hit=w.compassHit.bind(w);
  w.compassHit=(target,owner,flat,type,label)=>{if(label==='Resonant Imprint')pops.push(type);hit(target,owner,flat,type,label);};
  let heat=0;
  const cast=(inst:typeof fire)=>{
    // Burning only accepts a stronger replacement. Give each Firebolt a hotter wound.
    if(inst===fire) p.sheet.setSource('imprint-heat',[mod('addedFire','flat',heat+=22)]);
    w.executeSkill(p,inst,foe.pos);step(w,.16,.01);
  };
  cast(fire);cast(shock);cast(fire);cast(fire);
  check('An intervening uninscribed Shock breaks the three-burn sequence',pops.length===0);
  cast(fire);
  check('The next consecutive Burn pays one fire hit and grants neither pole',pops.join(',')==='fire' && !pole(foe));
  cast(fire);
  check('The payout consumes the three applications',pops.length===1);
  p.sheet.removeSource('imprint-heat');
  for(let i=0;i<3;i++){w.executeSkill(p,fire,foe.pos);step(w,.16,.01);}
  check('Weaker ignites refused by a standing Burn cannot advance the imprint',pops.length===1);
}
{
  const w=makeArena(),p=w.player,nova=inscribe(w,'frost_nova','wide_meridian');
  const axial=spawnFoe(w,110), lateral=spawnFoe(w,0,57);
  w.executeSkill(p,nova,axial.pos);
  check('A Meridian nova shows its winding before contact',w.compassInk.marks().some(m=>m.kind==='meridian') && axial.life===axial.maxLife());
  step(w,.32,.01);
  check('The opened nova reaches past its old rim and spares the vacated flank',axial.life<axial.maxLife() && lateral.life===lateral.maxLife());
  const ground=inscribe(w,'cold_vortex','wide_meridian',1);
  w.executeSkill(p,ground,vec(p.pos.x+120,p.pos.y));step(w,.05);
  const field=w.zones.find(z=>z.inst===ground);
  check('A lingering field carries its own continuous uncoiling clock into the snapshot',!!field?.meridian && field.meridian.span>1 && serializeSnapshot(w,2).skillFields?.some(z=>!!z.meridian));
}
{
  const w=makeArena(),p=w.player,quake=inscribe(w,'earthquake','wide_meridian');
  w.executeSkill(p,quake,vec(p.pos.x+40,p.pos.y));
  step(w,.06,.01);
  const field=serializeSnapshot(w,1).skillFields?.find(z=>z.skillId==='earthquake');
  check('Deep Tremor keeps its native field and the stretching footprint on guests',!!field?.meridian);
  step(w,1.02,.01);
  check('Deep Tremor keeps its native aftershock and freezes its landed geometry',serializeSnapshot(w,2).flashes.some(f=>f.fx==='skillFieldImpact:earthquake' && (f.meridian?.landedAt ?? 0)>=1));
  const ribbon = inscribe(w,'cold_vortex','counterwound_ribbon',1);
  const m = castMeridian(ribbon,0,1,0)!;
  const hit = (along: number, across: number, body = 0) => meridianContains(m,vec(),100,1,{
    x: along * Math.cos(m.bearing) - across * Math.sin(m.bearing),
    y: along * Math.sin(m.bearing) + across * Math.cos(m.bearing),
  },body);
  check('The released ribbon keeps its length entirely forward of its anchor',
    [1,50,125,200,300,326].every(x => hit(x,0)) && !hit(-30,0) && !hit(340,0)
    && !hit(50,12) && hit(50,12,9));
  for (const shape of [0,1,2]) {
    let fixed = true, smooth = true, bounded = true;
    for (const bearing of [0,.72,2.8,5.31]) {
      const motion = { ...m, shape, bearing, facing: .91 };
      let previous = fieldFootprint(motion,0).lip.at(-1)!;
      for (let i=0; i<=120; i++) {
        const { lip, outline } = fieldFootprint(motion,i/120);
        const tip = lip.at(-1)!;
        fixed &&= lip[0].x === 0 && lip[0].y === 0 && meridianContains(motion,vec(),100,i/120,vec(),0);
        const forwardStep = (tip.x-previous.x)*Math.cos(bearing) + (tip.y-previous.y)*Math.sin(bearing);
        smooth &&= forwardStep >= -1e-8 && dist(tip, previous) < .065;
        bounded &&= outline.every(p => Math.hypot(p.x,p.y) <= meridianReach(motion)+1e-8);
        previous = tip;
      }
    }
    check('Shape '+shape+' pins its core throughout the unwind and advances the tip smoothly within combat reach',fixed && smooth && bounded);
  }
  check('Each cast rolls a heading and snapshots reproduce the same halfway peel',
    castMeridian(ribbon,0,1,0)!.bearing !== m.bearing
    && JSON.stringify(fieldFootprint({...m},.5)) === JSON.stringify(fieldFootprint(m,.5)));
  check('The impact holds the actual contact footprint through its fade',
    JSON.stringify(fieldFootprint({...m,landedAt:.63},1)) === JSON.stringify(fieldFootprint(m,.63)));
  ribbon.sockets[1] = {def:SUPPORTS.wide_meridian,level:1};
  const stacked = castMeridian(ribbon,0,1,0)!;
  for (const shape of [0,1,2]) {
    const native = {...m, shape, facing: Math.PI / 2, bearing: .72};
    const combined = {...stacked, shape, facing: native.facing, bearing: native.bearing};
    for (const [t, open] of [[0,0],[.5,.5],[1,1]]) {
      const original = fieldFootprint(native,t), result = fieldFootprint(combined,t);
      check('Shape '+shape+' stretches both edges of the anchored strip at t='+t,
        result.outline.length === original.outline.length && result.outline.every((p,i) =>
          dist(p,vec(original.outline[i].x*(1-.76*open),original.outline[i].y*(1+1.1*open))) < 1e-8)
        && meridianContains(combined,vec(),100,t,vec(),0));
    }
  }
}
{
  const w=makeArena(), p=w.player, ground=inscribe(w,'devouring_swarm','counterwound_ribbon');
  w.executeSkill(p,ground,p.pos);
  const field=w.zones.find(z=>z.inst===ground)!;
  const placed={...field.pos}, tier=field.tier;
  step(w,.06,.01);
  p.pos.x+=90;
  const target=spawnFoe(w,0);
  const farSide=spawnFoe(w,0);
  const m=field.meridian!, dx=Math.cos(m.bearing), dy=Math.sin(m.bearing);
  target.pos=vec(placed.x+2.85*field.radius*dx,placed.y+2.85*field.radius*dy);
  farSide.pos=vec(placed.x-2.85*field.radius*dx,placed.y-2.85*field.radius*dy);
  step(w,3.92,.02);
  const remote=serializeSnapshot(w,3).skillFields?.find(z=>z.skillId===ground.def.id);
  check('A worn ground stays at its cast point on host and guest when the caster walks away',
    dist(placed,field.pos)===0 && remote && dist(placed,remote.pos)===0 && remote.tier===tier);
  check('A planted ground hits an enemy beyond the old search radius and spares the opposite side',
    target.life<target.maxLife() && farSide.life===farSide.maxLife());
}
for (const [sigil, shape] of [['square_sigil',1],['triangle_sigil',2]] as const) {
  const w = makeArena(), p = w.player;
  const ground = inscribe(w,'cold_vortex',sigil);
  check(sigil+' admits Ribbon after the sigil',supportFitsInst(SUPPORTS.counterwound_ribbon,ground));
  ground.sockets[1] = {def:SUPPORTS.counterwound_ribbon,level:1};
  w.executeSkill(p,ground,vec(p.pos.x+60,p.pos.y)); step(w,.03,.01);
  const field = w.zones.find(z=>z.inst===ground)!;
  const remote = serializeSnapshot(w,1).skillFields?.find(z=>z.skillId===ground.def.id)?.meridian;
  check(sigil+' winding survives placement and replication',field.meridian?.shape===shape
    && remote?.bearing===field.meridian.bearing && remote.shape===shape);
  const nova = inscribe(w,'frost_nova','counterwound_ribbon',1);
  check(sigil+' fits after Ribbon',supportFitsInst(SUPPORTS[sigil],nova));
  nova.sockets[1] = {def:SUPPORTS[sigil],level:1};
  w.executeSkill(p,nova,vec(p.pos.x,p.pos.y+60));
  const wave = w.compassInk.marks().find(m=>m.kind==='meridian')?.meridian;
  check(sigil+' burst telegraphs its own wound shape',wave?.shape===shape);
  const sameBearing = {...field.meridian!, shape:0};
  const now = sameBearing.start;
  check(sigil+' cuts a distinct spiral into the starting silhouette',
    JSON.stringify(fieldFootprint(sameBearing,now)) !== JSON.stringify(fieldFootprint(field.meridian!,now)));
}
for (const [sigil, shape] of [['',0],['square_sigil',1],['triangle_sigil',2]] as const) {
  const wide = 'wide_meridian', ribbon = 'counterwound_ribbon';
  const orders = sigil
    ? [[sigil,wide],[wide,sigil],[wide,ribbon,sigil],[ribbon,wide,sigil],
      [wide,sigil,ribbon],[ribbon,sigil,wide],[sigil,wide,ribbon],[sigil,ribbon,wide]]
    : [[wide,ribbon],[ribbon,wide]];
  const references = new Map<boolean,string>();
  for (const order of orders) {
    const w = makeArena(), quake = equip(w,'earthquake');
    for (const [slot,id] of order.entries()) {
      const gem = {def:SUPPORTS[id],level:1};
      assert.ok(w.canSocketFitAt(quake,slot,gem), order.join(' → ')+' rejected '+id);
      quake.sockets[slot] = gem;
    }
    w.executeSkill(w.player,quake,vec(w.player.pos.x+40,w.player.pos.y));
    step(w,.02,.01);
    const field = w.zones.find(z=>z.inst===quake)!;
    const m = field.meridian!, snap = serializeSnapshot(w,1);
    const peels = order.includes(ribbon);
    assert.equal(m.shape,shape); assert.equal(m.along,2.1); assert.equal(m.across,.24);
    assert.equal(m.turns,peels ? 3 : 0);
    assert.deepEqual(Object.keys(quake.state?.supportFiredAt ?? {}).sort(),[...order].sort(), 'each shape contributor fires regardless of socket order');
    const halfway = JSON.stringify(fieldFootprint(m,m.start+m.span/2));
    if (references.has(peels)) assert.equal(halfway,references.get(peels));
    references.set(peels,halfway);

    const pulse = field.pulse!, r = field.radius*pulse.radiusMult;
    const landed = fieldFootprint(m,pulse.next);
    // Sample inside the paid-out tail, or toward the stretched sigil corner.
    const i = landed.lip.length - 5;
    const a = peels ? landed.lip[i] : landed.outline[0];
    const b = peels ? landed.outline[landed.outline.length-1-i] : vec();
    const occupied = vec((a.x+b.x)/2,(a.y+b.y)/2);
    const touching = spawnFoe(w,0), clear = spawnFoe(w,0);
    touching.pos = vec(field.pos.x+r*occupied.x,field.pos.y+r*occupied.y);
    clear.pos = vec(field.pos.x,field.pos.y+r*.82);
    assert.ok(meridianContains(m,field.pos,r,pulse.next,touching.pos,touching.radius));
    assert.ok(!meridianContains(m,field.pos,r,pulse.next,clear.pos,clear.radius));
    step(w,1.02,.01);
    const peer = makeArena();
    applySnapshot(peer,JSON.parse(JSON.stringify(snap)));
    assert.deepEqual(peer.remoteSkillFields?.find(z=>z.skillId==='earthquake')?.meridian,m);
    applySnapshot(peer,JSON.parse(JSON.stringify(serializeSnapshot(w,2))));
    const impact = peer.flashes.find(f=>f.fx==='skillFieldImpact:earthquake' && (f.meridian?.landedAt ?? 0)>=1);
    check('Deep Tremor '+order.join(' → ')+' lands the visible aftershock on host and guest',
      touching.life<touching.maxLife() && clear.life===clear.maxLife() && impact?.meridian
      && JSON.stringify(fieldFootprint(impact.meridian,w.time))===JSON.stringify(fieldFootprint(m,impact.meridian.landedAt!)));
  }
}
{
  const w=makeArena(),p=w.player,blast=inscribe(w,'fireball','wide_meridian');
  const host=spawnFoe(w,90), side=spawnFoe(w,90,48), beyond=spawnFoe(w,158);
  w.executeSkill(p,blast,host.pos);step(w,.24,.01);
  check('An explosive projectile keeps its direct hit while the impact field unwinds',
    host.life<host.maxLife() && w.compassInk.marks().some(m=>m.kind==='meridian'));
  step(w,.35,.01);
  check('The projectile explosion resolves against its stretched footprint',beyond.life<beyond.maxLife() && side.life===side.maxLife());
}
{
  const w=makeArena(),p=w.player,maul=inscribe(w,'compass_hammer','coercive_flux');
  const body=spawnFoe(w,35), neighbor=spawnFoe(w,69,42), blocker=spawnFoe(w,96);
  body.applyStatus('boreal_pole',0,1,'test');
  w.executeSkill(p,maul,body.pos);
  const lane=neighbor.pos.y;
  let transferred=false;
  const push=w.pushActor.bind(w);
  w.pushActor=(target,dir,strength,owner,inst,options)=>{
    if(target===blocker && inst===maul && options?.noAuthority && strength>15) transferred=true;
    push(target,dir,strength,owner,inst,options);
  };
  for(let i=0;i<40;i++) w.update(.008);
  check('An inscribed shove pulls a passing neighbor sideways and sends momentum into a blocker', neighbor.pos.y<lane && transferred);
}

console.log(passed+" Telluric checks passed");
