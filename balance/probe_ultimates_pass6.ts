// ---------------------------------------------------------------------------
// ONE-OFF PROBE — ULTIMATE ARTS PASS 6: BESPOKE ENGINE FABRICS & INSCRIPTIONS
//
// Verifies end-to-end on the real engine:
//   1. Census (>= 90 marked Ultimates), Vault (`gem_skills_ultimates` + `sup_ultimates`),
//      Banner (`eclipse_woken_star`), Global Icon Uniqueness (Skills & Supports),
//      Fourth-Wall Prose Hygiene, and 15 × 15-node Tree Topology (225 nodes).
//   2. Eyecatch Cut-In Painters ('shatter', 'verdict', 'horizon').
//   3. Fabric 1 — Glass Cage (`cathedral_of_living_glass`, `amber_sarcophagus`, `gilded_indictment`):
//      early shatter AoE rupture, harmless unbroken melt, owned gnatling pour, allied shatter mend, & trunks.
//   4. Fabric 2 — Temporal Anchor (`second_hand_of_the_unmade`, `phantom_troupe_curtain`,
//      `deja_vu_fusillade`, `echo_of_the_first_mantra`):
//      cast recording, resource floor rewind, snap-back teleport, depart payload, action-echo replay, & trunks.
//   5. Fabric 3 — Crucible Domain Laws (`crucible_of_no_exit`, `chamber_of_infinite_angles`,
//      `sanguine_amphitheatre`, `furnace_of_unwritten_hours`):
//      gravity_well rim wall-slams, ricochet_cage inward projectile rebounds, shared_ledger damage splash,
//      and overdrive_floor cooldown compression + mana refund (+ blood-clock tithe trunk).
//   6. Fabric 4 — Gestalt Array Conductors (`grand_guignol_catenary`, `constellation_of_driven_iron`,
//      `choir_of_the_linked_soul`, `helios_panopticon_array`):
//      star-polygon wire lattice, impale-linked constellation, minion harmonic pulses + mend, and
//      gauge-priced focal convergence singularity + follow-up tree override forwarding.
//   7. All 10 Ultimate-Scoped Inscriptions (`ULTIMATE_SUPPORTS`), including `soul_priced` +
//      `overflowing_chalice` self-lifting composition, `blood_hour` two-phase hastening/overflow,
//      `overture_of_ruin`, `curtain_call`, `sovereign_presence`, and `twinned_zenith`.
//   8. Respec Cleanup, Live Preview Solver Rows, Codex Resolution & Monster SAME DOOR Parity.
//
// Run: npx tsx balance/probe_ultimates_pass6.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { dist, vec, type Vec2 } from '../src/core/math';
import type { World } from '../src/engine/world';
import type { Actor } from '../src/engine/actor';
import { ULT_QA } from '../src/engine/ultimates';
import {
  AOE_SHAPE, instanceTemporalAnchor, makeSkillInstance, skillCooldownSeconds,
  supportFitsInst, type SkillInstance,
} from '../src/engine/skills';
import { treeGraph } from '../src/engine/skilltree';
import { previewSkill } from '../src/engine/skillPreview';
import { mechanicTopic, skillMechanics } from '../src/meta/mechanics';
import { UNLOCK_CATALOG } from '../src/meta/unlocks';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { ULTIMATE_SUPPORTS } from '../src/data/ultimateSupports';
import { ULTIMATE_PASS6_SKILLS } from '../src/data/ultimatesPass6';
import { SKILL_ICON_CATALOG } from '../src/render/skillIconCatalog';
import { SUPPORT_ICON_CATALOG } from '../src/render/supportIconCatalog';
import { EYECATCH_STYLES } from '../src/render/vis/eyecatch';
import { validateContent } from '../src/data/validate';
import { mod } from '../src/engine/stats';
import { supportMarks } from '../src/engine/supportPresentation';
import { serializeSnapshot, applySnapshot } from '../src/net/snapshot';
import { SHOWCASE_SETUPS } from '../src/data/skillShowcase';

let failed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};

bootSimEngine();
ULT_QA.active = false;

const DT = 1 / 60;
const step = (w: World, n = 1): void => { for (let i = 0; i < n; i++) w.update(DT); };
const secs = (s: number): number => Math.ceil(s / DT);
const hasStatus = (a: Actor, id: string): boolean => a.statuses.some(s => s.id === id);
const castSlot = (w: World, a: Actor, slot: number, aim: Vec2): boolean => w.useSkill(a, a.skills[slot]!, aim);
const feed = (a: Actor): void => {
  a.sheet.setBase('mana', 2400);
  a.sheet.setBase('life', 3200);
  a.sheet.setBase('energyShield', 450);
  a.sheet.setBase('poise', 280);
  a.sheet.setBase('accuracy', 9500);
  a.sheet.setBase('strength', 120);
  a.sheet.setBase('dexterity', 120);
  a.sheet.setBase('finesse', 120);
  a.sheet.setBase('prowess', 120);
  a.sheet.setBase('fortitude', 120);
  a.sheet.setBase('intelligence', 120);
  a.sheet.setBase('willpower', 120);
  a.sheet.setBase('wisdom', 120);
  a.sheet.setBase('charisma', 120);
  a.fillResources();
};
const dummy = (w: World, x: number, y: number, life = 18000): Actor => {
  const e = w.createMonster('skeleton_warrior', 15, 'enemy');
  e.brain = undefined;
  e.pos = vec(x, y);
  e.sheet.setBase('life', life);
  e.sheet.setBase('evasion', 0);
  e.sheet.setBase('blockChance', 0);
  e.sheet.setBase('poise', 600);
  e.fillResources();
  w.actors.push(e);
  return e;
};
const makeRig = (seed = 601): World => {
  seedGlobalRandom(seed);
  const w = makeSimWorld('sorcerer', seed);
  w.walk = null; w.doodads = []; w.fog = null; w.markDoodadsChanged();
  w.actors = [w.player];
  w.flashes = []; w.projectiles = []; w.zones = []; w.corpses = [];
  w.player.pos = vec(600, 600);
  w.player.skills.fill(null);
  feed(w.player);
  return w;
};
const seatSkill = (a: Actor, id: string, treeNodes?: string[], supports?: string[]): SkillInstance => {
  const inst = makeSkillInstance(SKILLS[id], 12, Math.max(4, supports?.length ?? 0));
  if (treeNodes?.length) inst.treeNodes = [...treeNodes];
  if (supports?.length) {
    inst.sockets = supports.map(sid => ({ def: SUPPORTS[sid], level: 5 }));
  }
  a.skills[0] = inst;
  return inst;
};

// ===========================================================================
// 1. STATIC CENSUS, VAULT, BANNER, ICONS, PROSE & TREE TOPOLOGY
// ===========================================================================
{
  const pass6AllIds = Object.keys(ULTIMATE_PASS6_SKILLS);
  const pass6MarkedIds = pass6AllIds.filter(id => !!ULTIMATE_PASS6_SKILLS[id].ultimate);
  const supIds = Object.keys(ULTIMATE_SUPPORTS);

  const rawWarns: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => { rawWarns.push(args.map(String).join(' ')); };
  try { validateContent(); } finally { console.warn = origWarn; }
  const warns = rawWarns.filter(w =>
    pass6AllIds.some(id => w.includes(id))
    || supIds.some(id => w.includes(id))
    || w.includes('non-starter discoverable Memories')
    || w.includes('sup_ultimates'));
  check('Zero boot validation warnings on Pass 6 Ultimates, Trees & Inscriptions',
    warns.length === 0, warns.slice(0, 3).join(' | '));

  const totalMarked = Object.values(SKILLS).filter(s => !!s.ultimate && !s.noDrop).length;
  check('Catalog reaches 90 marked Ultimates (+15 in Pass 6) & 10 Ultimate Inscriptions',
    pass6MarkedIds.length === 15 && totalMarked >= 90 && supIds.length === 10,
    `pass6=${pass6MarkedIds.length}, totalMarked=${totalMarked}, inscriptions=${supIds.length}`);

  const vaultUlt = UNLOCK_CATALOG.find(u => u.id === 'gem_skills_ultimates');
  const vaultSup = UNLOCK_CATALOG.find(u => u.id === 'sup_ultimates');
  const banner = MEMORY_BANNERS.find(b => b.id === 'eclipse_woken_star');
  const bannerRefs = new Set((banner?.featured ?? []).map(f => `${f.kind}:${f.id}`));
  const vaultUltIds = vaultUlt && 'skillIds' in vaultUlt.payload ? vaultUlt.payload.skillIds : [];
  const vaultSupIds = vaultSup && 'supportIds' in vaultSup.payload ? vaultSup.payload.supportIds : [];
  const allVaulted = pass6MarkedIds.every(id => vaultUltIds.includes(id))
    && supIds.every(id => vaultSupIds.includes(id));
  const allBannered = pass6MarkedIds.every(id => bannerRefs.has(`skill:${id}`))
    && supIds.every(id => bannerRefs.has(`support:${id}`));
  check('All 15 Pass 6 Ultimates & 10 Inscriptions enrolled in Vault & Eclipse Banner',
    allVaulted && allBannered);

  const skillRecipes = new Map<string, string>();
  const skillDupes: string[] = [];
  for (const [id, rec] of Object.entries(SKILL_ICON_CATALOG)) {
    const key = rec.join('|');
    if (skillRecipes.has(key)) skillDupes.push(`${id}==${skillRecipes.get(key)}(${key})`);
    else skillRecipes.set(key, id);
  }
  const supRecipes = new Map<string, string>();
  const supDupes: string[] = [];
  for (const [id, rec] of Object.entries(SUPPORT_ICON_CATALOG)) {
    const key = rec.join('|');
    if (supRecipes.has(key)) supDupes.push(`${id}==${supRecipes.get(key)}(${key})`);
    else supRecipes.set(key, id);
  }
  check('Zero global icon recipe collisions across SKILL_ICON_CATALOG & SUPPORT_ICON_CATALOG',
    skillDupes.length === 0 && supDupes.length === 0,
    [...skillDupes, ...supDupes].slice(0, 3).join('; '));

  const fourthWallRe = /\b(screen|camera|viewport|monitor|window)\b/i;
  const badProse: string[] = [];
  let totalNodes = 0;
  let allFifteen = true;
  for (const id of pass6MarkedIds) {
    const def = SKILLS[id];
    if (fourthWallRe.test(def.description.replace(/rose-window/gi, ''))) badProse.push(id);
    const g = treeGraph(def);
    if (!g || g.nodes.size !== 15) allFifteen = false;
    else totalNodes += g.nodes.size;
    for (const node of g?.nodes.values() ?? []) {
      const cleaned = (node.node.description ?? '').replace(/rose-window/gi, '');
      if (fourthWallRe.test(cleaned)) badProse.push(`${id}/${node.node.id}`);
    }
  }
  for (const id of supIds) {
    if (fourthWallRe.test(SUPPORTS[id].description)) badProse.push(`sup:${id}`);
  }
  check('All 15 Pass 6 Ultimates carry 15-node binary Awakening trees (225 nodes) & clean prose',
    allFifteen && totalNodes === 225 && badProse.length === 0,
    `nodes=${totalNodes}, badProse=${badProse.join(',')}`);
}

// ===========================================================================
// 2. EYECATCH CUT-IN PAINTERS ('shatter', 'verdict', 'horizon')
// ===========================================================================
{
  const noop = () => {};
  const grad = { addColorStop: noop };
  const mockCtx = new Proxy({}, {
    get: (_t, prop) => {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => grad;
      if (prop === 'measureText') return () => ({ width: 80 });
      return noop;
    },
    set: () => true,
  }) as unknown as CanvasRenderingContext2D;

  let paintedOk = true;
  for (const style of ['shatter', 'verdict', 'horizon'] as const) {
    if (!EYECATCH_STYLES[style]) paintedOk = false;
    else {
      for (const t of [0.05, 0.35, 0.85]) {
        EYECATCH_STYLES[style](mockCtx, {
          w: 1280, h: 720, t, clock: 1.5,
          tint: '#8ce8ff', side: 'ally', title: 'Test Super', sub: 'test', avatar: null,
        });
      }
    }
  }
  check('All 3 new Eyecatch styles (shatter, verdict, horizon) registered & render cleanly', paintedOk);
}

// ===========================================================================
// 3. FABRIC 1 — GLASS CAGE (Shatter Rupture, Harmless Melt, Swarm Pour & Mend)
// ===========================================================================
{
  const w = makeRig(601);
  const p = w.player;
  seatSkill(p, 'cathedral_of_living_glass');
  const ePrimary = dummy(w, 660, 600, 25000);
  const eBystander = dummy(w, 720, 600, 25000);

  const ok = castSlot(w, p, 0, ePrimary.pos);
  step(w, secs(0.7));
  const caged = !!ePrimary.glassCage && hasStatus(ePrimary, 'glassbound');
  const bystanderBefore = eBystander.life;

  const fb = makeSkillInstance(SKILLS.fireball, 15);
  p.skills[1] = fb;
  for (let k = 0; k < 6 && ePrimary.glassCage; k++) {
    p.cooldowns.clear();
    p.useLock = 0;
    p.casting = null;
    w.executeSkill(p, fb, ePrimary.pos, { dmgMult: 4, noCooldown: true });
    step(w, secs(0.25));
  }
  const shatteredEarly = !ePrimary.glassCage && !hasStatus(ePrimary, 'glassbound') && eBystander.life < bystanderBefore;
  check('Cathedral of Living Glass: encases foes & early shatter detonates AoE rupture onto neighbors',
    ok && caged && shatteredEarly,
    `caged=${caged}, bystanderLost=${Math.round(bystanderBefore - eBystander.life)}`);

  // Unbroken Glass Cage melts harmlessly after duration
  const wMelt = makeRig(6011);
  const pm = wMelt.player;
  seatSkill(pm, 'cathedral_of_living_glass');
  const eMelt = dummy(wMelt, 660, 600, 25000);
  castSlot(wMelt, pm, 0, eMelt.pos);
  step(wMelt, secs(1.2));
  const lifeAfterCast = eMelt.life;
  step(wMelt, secs(12.5));
  check('Glass Cage: unbroken shell melts harmlessly on expiry without Shatter Rupture',
    !eMelt.glassCage && eMelt.life >= lifeAfterCast - 1);

  // Amber Sarcophagus + Royal Brood-Hatchery trunk: shatter pours owned gnatlings that persist past demote sweep
  const wAmb = makeRig(6012);
  const pa = wAmb.player;
  seatSkill(pa, 'amber_sarcophagus', ['as_royal_hatchery']);
  pa.skills[1] = makeSkillInstance(SKILLS.fireball, 15);
  const eAmb = dummy(wAmb, 680, 600, 25000);
  castSlot(wAmb, pa, 0, eAmb.pos);
  step(wAmb, secs(1.2));
  for (let k = 0; k < 5 && eAmb.glassCage; k++) {
    wAmb.executeSkill(pa, pa.skills[1]!, eAmb.pos, { dmgMult: 5, noCooldown: true });
    step(wAmb, secs(0.25));
  }
  const pouredCount = wAmb.lite.liveCount;
  step(wAmb, secs(2.5));
  check('Amber Sarcophagus (Royal Hatchery): shatter pours 12–15 owned gnatlings that remain anchored',
    pouredCount >= 12 && wAmb.lite.liveCount >= 12,
    `poured=${pouredCount}, afterSweep=${wAmb.lite.liveCount}`);

  // Gilded Indictment: shatter heals wounded caster/allies inside radius
  const wGild = makeRig(6013);
  const pg = wGild.player;
  seatSkill(pg, 'gilded_indictment', ['gi_golden_mercy']);
  pg.skills[1] = makeSkillInstance(SKILLS.fireball, 15);
  const eGild = dummy(wGild, 660, 600, 25000);
  castSlot(wGild, pg, 0, eGild.pos);
  step(wGild, secs(1.4));
  pg.life = pg.maxLife() * 0.4;
  const lifeLow = pg.life;
  for (let k = 0; k < 10 && eGild.glassCage; k++) {
    wGild.executeSkill(pg, pg.skills[1]!, eGild.pos, { dmgMult: 8, noCooldown: true });
    step(wGild, secs(0.25));
  }
  check('Gilded Indictment (Mercy of the Golden Court): shatter mends wounded allies in radius',
    !eGild.glassCage && pg.life > lifeLow + 200,
    `healed=${Math.round(pg.life - lifeLow)}`);
}

// ===========================================================================
// 4. FABRIC 2 — TEMPORAL ANCHOR (Record, Rewind, Snap-Back & Action Replay)
// ===========================================================================
{
  const w = makeRig(602);
  const p = w.player;
  p.pos = vec(500, 600);
  seatSkill(p, 'second_hand_of_the_unmade');
  p.skills[1] = makeSkillInstance(SKILLS.fireball, 12);
  const foe = dummy(w, 615, 600, 40000);

  const snapLifeBefore = p.life;
  castSlot(w, p, 0, foe.pos);
  step(w, secs(1.35));
  const anchorActive = w.temporalAnchors.length === 1;

  p.pos = vec(640, 660);
  p.life = snapLifeBefore * 0.45;
  for (let k = 0; k < 3; k++) {
    p.cooldowns.clear();
    p.useLock = 0;
    castSlot(w, p, 1, foe.pos);
    step(w, secs(0.95));
  }
  const recordedN = w.temporalAnchors[0]?.recorded.length ?? 0;
  let guardTicks = 0;
  while (w.temporalAnchors.length > 0 && guardTicks < secs(25)) {
    step(w, 1);
    guardTicks++;
  }
  const snappedBack = dist(p.pos, vec(500, 600)) < 35;
  const rewoundLife = p.life >= snapLifeBefore - 5;
  const foeAtClose = foe.life;
  step(w, secs(2.0));
  const replayDealtDamage = foe.life < foeAtClose - 100;
  check('Second Hand of the Unmade: records 3 casts, rewinds Life, snaps back & replays echo queue',
    anchorActive && recordedN === 3 && snappedBack && rewoundLife && replayDealtDamage,
    `rec=${recordedN}, dist=${Math.round(dist(p.pos, vec(500, 600)))}, life=${Math.round(p.life)}/${Math.round(snapLifeBefore)}, dmg=${Math.round(foeAtClose - foe.life)}`);

  const wPtc = makeRig(6021);
  const pp = wPtc.player;
  pp.pos = vec(480, 600);
  seatSkill(pp, 'phantom_troupe_curtain', ['ptc_six_act_script']);
  pp.skills[1] = makeSkillInstance(SKILLS.fireball, 12);
  const foePtc = dummy(wPtc, 560, 600, 35000);
  castSlot(wPtc, pp, 0, vec(720, 600));
  step(wPtc, secs(1.5));
  const dashedForward = pp.pos.x > 590 && wPtc.temporalAnchors[0]?.maxCasts === 6 && dist(wPtc.temporalAnchors[0]!.pos, vec(480, 600)) < 20;
  castSlot(wPtc, pp, 1, foePtc.pos);
  step(wPtc, secs(12.5));
  check('Phantom Troupe Curtain (Six-Act Script): dashes forward leaving stationary 6-cast Stage-Mark clone',
    dashedForward && pp.pos.x > 590, `posX=${Math.round(pp.pos.x)}`);

  const wDvf = makeRig(6022);
  const pd = wDvf.player;
  pd.pos = vec(500, 600);
  seatSkill(pd, 'deja_vu_fusillade', ['dvf_six_chamber_echo']);
  const foeDvf = dummy(wDvf, 700, 600, 35000);
  castSlot(wDvf, pd, 0, foeDvf.pos);
  step(wDvf, secs(1.2));
  check('Deja-Vu Fusillade (Six-Chamber Echo): fires 10-bolt piercing fan & plants 6-volley Firing-Post Anchor',
    foeDvf.life < foeDvf.maxLife() && wDvf.temporalAnchors[0]?.maxCasts === 6);

  const wEfm = makeRig(6023);
  const pe = wEfm.player;
  const efmInst = seatSkill(pe, 'echo_of_the_first_mantra', ['efm_unfettered_rush']);
  check('Echo of the First Mantra (Unfettered Rush): disables snapBack & boosts kata replay to 92%',
    instanceTemporalAnchor(efmInst)?.snapBack === false && instanceTemporalAnchor(efmInst)?.replayScale === 0.92);
}

// ===========================================================================
// 5. FABRIC 3 — CRUCIBLE DOMAIN LAWS (Gravity Well, Ricochet, Ledger, Overdrive)
// ===========================================================================
{
  const wCol = makeRig(603);
  const pc = wCol.player;
  seatSkill(pc, 'crucible_of_no_exit', ['cne_spine_crusher']);
  const foeRim = dummy(wCol, 745, 600, 35000);
  castSlot(wCol, pc, 0, pc.pos);
  step(wCol, secs(1.2));
  const lifeBeforeShove = foeRim.life;
  foeRim.push = { vx: 420, vy: 0, caster: pc };
  step(wCol, secs(0.45));
  const contained = dist(pc.pos, foeRim.pos) <= 176;
  const slammed = foeRim.life < lifeBeforeShove - 40;
  check('Crucible of No Exit (Spine-Crusher): contains enemy inside iron rim & deals wall-slam damage',
    contained && slammed, `dist=${Math.round(dist(pc.pos, foeRim.pos))}, slamDmg=${Math.round(lifeBeforeShove - foeRim.life)}`);

  const wMir = makeRig(6031);
  const pm = wMir.player;
  seatSkill(pm, 'chamber_of_infinite_angles', ['cia_kaleidoscope']);
  const foeCenter = dummy(wMir, 650, 600, 40000);
  castSlot(wMir, pm, 0, pm.pos);
  let maxReboundsSeen = 0;
  for (let tick = 0; tick < secs(3.2); tick++) {
    wMir.update(DT);
    for (const pr of wMir.projectiles) {
      if ((pr.cageBounces ?? 0) > maxReboundsSeen) maxReboundsSeen = pr.cageBounces!;
    }
  }
  check('Chamber of Infinite Angles (Kaleidoscope): Prism Volley rebounds inward off mirrored perimeter',
    maxReboundsSeen >= 2 && foeCenter.life < foeCenter.maxLife() - 120,
    `maxRebounds=${maxReboundsSeen}, dmg=${Math.round(foeCenter.maxLife() - foeCenter.life)}`);

  const wSan = makeRig(6032);
  const ps = wSan.player;
  seatSkill(ps, 'sanguine_amphitheatre', ['sa_total_communion']);
  ps.skills[1] = makeSkillInstance(SKILLS.piercing_arrow ?? SKILLS.ice_spear, 14);
  const victimA = dummy(wSan, 660, 560, 35000);
  const peerB = dummy(wSan, 660, 660, 35000);
  castSlot(wSan, ps, 0, ps.pos);
  step(wSan, secs(1.2));
  const peerBefore = peerB.life;
  wSan.executeSkill(ps, ps.skills[1]!, victimA.pos, { dmgMult: 4, noCooldown: true });
  step(wSan, secs(0.35));
  check('Sanguine Amphitheatre (Total Communion): single-target hit splashes 52% shared-ledger damage to peer',
    peerB.life < peerBefore - 25, `peerLost=${Math.round(peerBefore - peerB.life)}`);

  const wFur = makeRig(6033);
  const pf = wFur.player;
  seatSkill(pf, 'furnace_of_unwritten_hours', ['fuh_blood_clock']);
  const cdSpellId = 'storm_call';
  pf.skills[1] = makeSkillInstance(SKILLS[cdSpellId], 10);
  const baseCd = skillCooldownSeconds(pf, pf.skills[1]!, SKILLS[cdSpellId].cooldown);
  castSlot(wFur, pf, 0, pf.pos);
  step(wFur, secs(1.6));
  pf.useLock = 0;
  pf.casting = null;
  const lifeBeforeOverdrive = pf.life;
  castSlot(wFur, pf, 1, vec(660, 600));
  step(wFur, secs(0.95));
  const stampedCd = pf.cooldowns.get(cdSpellId) ?? 0;
  check('Furnace of Unwritten Hours (Blood-Clock): compresses non-Ult cooldown to ~24% & pays 3% life tithe',
    stampedCd > 0 && stampedCd < baseCd * 0.45 && pf.life < lifeBeforeOverdrive,
    `stamped=${stampedCd.toFixed(2)}s vs base=${baseCd.toFixed(2)}s`);
}

// ===========================================================================
// 6. FABRIC 4 — GESTALT ARRAY CONDUCTORS (Constructs, Impales, Minions, Gauge)
// ===========================================================================
{
  const wGgc = makeRig(604);
  const pg = wGgc.player;
  seatSkill(pg, 'grand_guignol_catenary');
  pg.skills[1] = makeSkillInstance(SKILLS.arc_conduit, 12);
  pg.skills[2] = makeSkillInstance(SKILLS.silvered_speculum, 12);
  wGgc.executeSkill(pg, pg.skills[1]!, vec(500, 500), { noCooldown: true });
  wGgc.executeSkill(pg, pg.skills[1]!, vec(700, 500), { noCooldown: true });
  wGgc.executeSkill(pg, pg.skills[2]!, vec(700, 700), { noCooldown: true });
  const wireFoe = dummy(wGgc, 600, 600, 35000);
  castSlot(wGgc, pg, 0, vec(500, 700));
  step(wGgc, secs(1.1));
  check('Grand Guignol Catenary: links 4 constructs into star-polygon lattice & slices diagonal foe',
    wGgc.gestaltBeams.length >= 4 && wireFoe.life < wireFoe.maxLife() - 100,
    `beams=${wGgc.gestaltBeams.length}, dmg=${Math.round(wireFoe.maxLife() - wireFoe.life)}`);

  const wCdi = makeRig(6041);
  const pc = wCdi.player;
  seatSkill(pc, 'constellation_of_driven_iron', ['cdi_iron_singularity']);
  const foeA = dummy(wCdi, 680, 520, 35000);
  const foeB = dummy(wCdi, 720, 700, 35000);
  castSlot(wCdi, pc, 0, vec(700, 610));
  step(wCdi, secs(2.0));
  check('Constellation of Driven Iron (Singularity trunk): impales foes & forwards converge pull onto Star-Chord Snap',
    foeA.life < foeA.maxLife() - 150 && foeB.life < foeB.maxLife() - 150 && dist(foeA.pos, foeB.pos) < 150,
    `dist=${Math.round(dist(foeA.pos, foeB.pos))}`);

  const wCls = makeRig(6042);
  const pl = wCls.player;
  seatSkill(pl, 'choir_of_the_linked_soul', ['cls_sanctuary_chorus']);
  pl.skills[1] = makeSkillInstance(SKILLS.summon_skeleton, 12);
  wCls.executeSkill(pl, pl.skills[1]!, vec(640, 600), { noCooldown: true });
  step(wCls, secs(0.2));
  const foeCls = dummy(wCls, 670, 600, 35000);
  pl.life = pl.maxLife() * 0.5;
  const lifeBeforeChoir = pl.life;
  castSlot(wCls, pl, 0, foeCls.pos);
  step(wCls, secs(0.6));
  check('Choir of the Linked Soul: minion harmonic pulses damage enemies & mend wounded allies',
    foeCls.life < foeCls.maxLife() - 100 && pl.life > lifeBeforeChoir + 150);

  const wHpa = makeRig(6043);
  const ph = wHpa.player;
  seatSkill(ph, 'helios_panopticon_array');
  const gatedInitially = castSlot(wHpa, ph, 0, vec(700, 600)) === false;
  wHpa.devFillGauges(wHpa.localSeat);
  const foeHpa = dummy(wHpa, 720, 600, 35000);
  const firedReady = castSlot(wHpa, ph, 0, vec(700, 600));
  step(wHpa, secs(0.6));
  check('Helios Panopticon Array: enforces 26-Charge Gauge & fires focal convergence singularity when full',
    gatedInitially && firedReady && foeHpa.life < foeHpa.maxLife() - 120);
}

// ===========================================================================
// 7. ALL 10 ULTIMATE INSCRIPTIONS (Composition, Self-Lifting & Live Effects)
// ===========================================================================
{
  const hpBase = makeSkillInstance(SKILLS.hundred_partings, 12);
  const nativeGaugeInst = makeSkillInstance(SKILLS.helios_panopticon_array, 12);
  const soulFitsCooldownUlt = supportFitsInst(SUPPORTS.soul_priced, hpBase);
  const soulRefusesNativeGauge = !supportFitsInst(SUPPORTS.soul_priced, nativeGaugeInst);
  const chaliceRefusesPlainCooldown = !supportFitsInst(SUPPORTS.overflowing_chalice, hpBase);

  const wIns = makeRig(605);
  const pi = wIns.player;
  const hpSoul = seatSkill(pi, 'hundred_partings', undefined, ['soul_priced']);
  const chaliceSelfLifts = supportFitsInst(SUPPORTS.overflowing_chalice, hpSoul);
  const hairTriggerRefusesPureGauge = !supportFitsInst(SUPPORTS.hair_trigger_apocalypse, hpSoul);
  const bloodHourRefusesExclusive = !supportFitsInst(SUPPORTS.blood_hour, hpSoul);

  hpSoul.sockets[1] = { def: SUPPORTS.overflowing_chalice, level: 5 };
  const cdConvertedToZero = skillCooldownSeconds(pi, hpSoul, hpSoul.def.cooldown) === 0;
  const effWithOverflow = pi.gaugeEff(hpSoul);
  check('Soul-Priced Pact + Overflowing Vessel: converts CD->0, self-lifts overflow cap (28->49), & enforces exclusivity',
    soulFitsCooldownUlt && soulRefusesNativeGauge && chaliceRefusesPlainCooldown
    && chaliceSelfLifts && hairTriggerRefusesPureGauge && bloodHourRefusesExclusive
    && cdConvertedToZero && !!effWithOverflow && effWithOverflow.need === 28 && effWithOverflow.cap > 40,
    `need=${effWithOverflow?.need}, cap=${effWithOverflow?.cap}`);

  const wBh = makeRig(6051);
  const pb = wBh.player;
  const bhInst = seatSkill(pb, 'cathedral_of_living_glass', undefined, ['blood_hour']);
  wBh.devFillGauges(wBh.localSeat);
  const bhFoe = dummy(wBh, 650, 600, 35000);
  castSlot(wBh, pb, 0, bhFoe.pos);
  step(wBh, secs(1.2));
  const cdBeforeShave = pb.cooldowns.get('cathedral_of_living_glass') ?? 0;
  const fodder = dummy(wBh, 640, 620, 10);
  wBh.kill(fodder, false, pb);
  const cdAfterShave = pb.cooldowns.get('cathedral_of_living_glass') ?? 0;
  pb.cooldowns.delete('cathedral_of_living_glass');
  const fodder2 = dummy(wBh, 640, 620, 10);
  wBh.kill(fodder2, false, pb);
  check('Hour of the Martyr: shaves running Ultimate cooldown on kill & banks Martyrdom overflow once ready',
    cdAfterShave < cdBeforeShave - 1.0 && (bhInst.state?.gauge ?? 0) >= 1,
    `shaved=${(cdBeforeShave - cdAfterShave).toFixed(2)}s, banked=${bhInst.state?.gauge}`);

  const wCombo = makeRig(6052);
  const px = wCombo.player;
  seatSkill(px, 'second_hand_of_the_unmade', undefined, [
    'overture_of_ruin', 'sovereign_presence', 'curtain_call', 'twinned_zenith',
  ]);
  px.cooldowns.set('fireball', 5);
  const cFoe = dummy(wCombo, 660, 600, 60000);
  castSlot(wCombo, px, 0, cFoe.pos);
  step(wCombo, secs(1.35));
  const overtureAndSanctuary = hasStatus(cFoe, 'exposed') && hasStatus(cFoe, 'sundered')
    && px.absorbTotal > 100 && px.buffs.has('ult_sovereign_mantle');
  const lifeAfterInitial = cFoe.life;
  step(wCombo, secs(2.6));
  const echoAndCurtainLanded = cFoe.life < lifeAfterInitial - 100 && (px.cooldowns.get('fireball') ?? 0) < 2.2;
  check('Overture of Ruin, Sovereign Presence, Curtain Call & Chorus of Two Horizons all fire in live combat',
    overtureAndSanctuary && echoAndCurtainLanded,
    `exp=${hasStatus(cFoe, 'exposed')}, sun=${hasStatus(cFoe, 'sundered')}, mnt=${px.buffs.has('ult_sovereign_mantle')}, absorb=${Math.round(px.absorbTotal)}, extraDmg=${Math.round(lifeAfterInitial - cFoe.life)}, fbCd=${(px.cooldowns.get('fireball') ?? 0).toFixed(2)}s`);

  const htInst = seatSkill(px, 'cathedral_of_living_glass', undefined, ['hair_trigger_apocalypse']);
  const csInst = makeSkillInstance(SKILLS.cathedral_of_living_glass, 12, 2);
  csInst.sockets[0] = { def: SUPPORTS.cataclysmic_stakes, level: 5 };
  const erFitsAnchor = supportFitsInst(SUPPORTS.eternal_reign, makeSkillInstance(SKILLS.second_hand_of_the_unmade, 12));
  check('Hair-Trigger Cataclysm, World-Ending Stakes & Unending Reign scale cooldowns & gate accurately',
    skillCooldownSeconds(px, htInst, htInst.def.cooldown) < 50
    && skillCooldownSeconds(px, csInst, csInst.def.cooldown) > 85
    && erFitsAnchor,
    `htCd=${skillCooldownSeconds(px, htInst, htInst.def.cooldown).toFixed(1)}s, csCd=${skillCooldownSeconds(px, csInst, csInst.def.cooldown).toFixed(1)}s`);
}

// ===========================================================================
// 8. RESPEC CLEANUP, PREVIEW SOLVER, CODEX TOPICS & MONSTER SAME-DOOR PARITY
// ===========================================================================
{
  const wRes = makeRig(606);
  const pr = wRes.player;
  const inst = seatSkill(pr, 'second_hand_of_the_unmade', ['shu_unwound_paradox'], ['curtain_call']);
  const foeR = dummy(wRes, 660, 600, 35000);
  castSlot(wRes, pr, 0, foeR.pos);
  step(wRes, secs(1.35));
  const spawnedBefore = wRes.temporalAnchors.length === 1 && wRes.pendingCurtainCalls.length === 1;
  (wRes as unknown as { clearTreeFields: (a: Actor, s: SkillInstance) => void }).clearTreeFields(pr, inst);
  check('Respec cleanup (clearTreeFields) purges active Temporal Anchors & pending Curtain Calls',
    spawnedBefore && wRes.temporalAnchors.length === 0 && wRes.pendingCurtainCalls.length === 0);

  const prevCage = previewSkill(pr, makeSkillInstance(SKILLS.cathedral_of_living_glass, 12));
  const prevAnchor = previewSkill(pr, makeSkillInstance(SKILLS.second_hand_of_the_unmade, 12));
  const prevLaw = previewSkill(pr, makeSkillInstance(SKILLS.chamber_of_infinite_angles, 12));
  const prevGestalt = previewSkill(pr, makeSkillInstance(SKILLS.constellation_of_driven_iron, 12));
  const hasPreviewRows = prevCage.rows.some(r => r.key === 'glassCage')
    && prevAnchor.rows.some(r => r.key === 'temporalAnchor')
    && prevLaw.rows.some(r => r.key === 'crucibleLaw')
    && prevGestalt.rows.some(r => r.key === 'gestaltConduct');
  const codexOk = ['rule/glassCage', 'rule/temporalAnchor', 'rule/crucibleLaws', 'rule/gestaltArray', 'status/glassbound']
    .every(k => { const t = mechanicTopic(k); return !!t?.title && !!t?.description; })
    && Object.keys(ULTIMATE_PASS6_SKILLS).filter(id => !!ULTIMATE_PASS6_SKILLS[id].ultimate)
      .every(id => skillMechanics(SKILLS[id]).length >= 3);
  check('Live Skill Preview & Codex resolve all 4 Bespoke Fabrics & all 15 Pass 6 Ultimates',
    hasPreviewRows && codexOk);

  const wBoss = makeRig(607);
  const hero = wBoss.player;
  const boss = wBoss.createMonster('skeleton_warrior', 20, 'enemy');
  boss.pos = vec(660, 600);
  feed(boss);
  boss.skills = [makeSkillInstance(SKILLS.cathedral_of_living_glass, 10)];
  wBoss.actors.push(boss);
  const bossCastOk = wBoss.useSkill(boss, boss.skills[0]!, hero.pos);
  step(wBoss, secs(1.2));
  check('THE SAME DOOR: enemy caster executes Cathedral of Living Glass & encases player in Glass Cage + enemy eyecatch',
    bossCastOk && !!hero.glassCage && wBoss.eyecatch?.side === 'enemy' && wBoss.eyecatch?.style === 'shatter');
}

// ===========================================================================
// 9. DEEP POLISH, EDGE CASES, PHANTOM REPLAYS & CO-OP SNAPSHOT ROUND-TRIP
// ===========================================================================
{
  // 9A. Lingering Glass Cage Multi-Shatter (`amber_sarcophagus` zone ticks chip rather than reset HP, then re-encase)
  const wLing = makeRig(6081);
  const pl = wLing.player;
  pl.sheet.setSource('probeAbsorb', [mod('absorbPower', 'increased', 5.0)]);
  seatSkill(pl, 'amber_sarcophagus');
  pl.skills[1] = makeSkillInstance(SKILLS.shock_nova, 15);
  const eZone = dummy(wLing, 640, 600, 60000);
  const eNear = dummy(wLing, 710, 600, 60000);
  castSlot(wLing, pl, 0, eZone.pos);
  step(wLing, secs(1.15));
  const maxCageHp = eZone.glassCage?.maxHp ?? 0;
  if (eZone.glassCage) eZone.glassCage.hp = maxCageHp * 0.90;
  const hpDented = eZone.glassCage?.hp ?? 0;
  step(wLing, secs(0.55));
  const hpAfterZoneTick = eZone.glassCage?.hp ?? 0;
  const chippedNotReset = maxCageHp > 0 && hpAfterZoneTick > 0 && hpAfterZoneTick < hpDented;
  // Now shatter it inside the lingering zone, verify it does NOT re-encase on the shattering hit, then watch next tick re-encase!
  const nearBeforeShatter = eNear.life;
  for (let k = 0; k < 12 && eZone.glassCage; k++) {
    wLing.executeSkill(pl, pl.skills[1]!, pl.pos, { dmgMult: 10, noCooldown: true });
    step(wLing, secs(0.03));
  }
  const shatteredOnce = !eZone.glassCage && eNear.life < nearBeforeShatter - 100;
  let reEncasedByZone = false;
  for (let t = 0; t < secs(0.75); t++) {
    wLing.update(DT);
    if (eZone.glassCage && hasStatus(eZone, 'glassbound')) { reEncasedByZone = true; break; }
  }
  check('Lingering Glass Cage (`amber_sarcophagus`): zone ticks chip active shell without resetting HP & re-encase after shatter',
    chippedNotReset && shatteredOnce && reEncasedByZone,
    `hp:${Math.round(maxCageHp)}->${Math.round(hpDented)}->${Math.round(hpAfterZoneTick)}, shattered=${shatteredOnce}, reEncased=${reEncasedByZone}`);

  // 9B. Lethal Overkill Shatter (`resolveHit` & `runDeath` harvest `glassCageJustShattered` onto bystanders & clean corpse)
  const wKill = makeRig(6082);
  const pk = wKill.player;
  seatSkill(pk, 'cathedral_of_living_glass');
  pk.skills[1] = makeSkillInstance(SKILLS.shock_nova, 20);
  const fragile = dummy(wKill, 640, 600, 8000);
  const bystander = dummy(wKill, 775, 600, 40000);
  castSlot(wKill, pk, 0, fragile.pos);
  step(wKill, secs(1.15));
  const wasCagedBeforeKill = !!fragile.glassCage;
  fragile.life = 25;
  const byBefore = bystander.life;
  wKill.executeSkill(pk, pk.skills[1]!, pk.pos, { dmgMult: 80, noCooldown: true });
  step(wKill, secs(0.2));
  check('Lethal Overkill Shatter: one-shotting a Glassbound foe detonates Shatter Rupture onto bystanders & clears corpse cage',
    wasCagedBeforeKill && fragile.dead && !fragile.glassCage && bystander.life < byBefore - 150,
    `caged=${wasCagedBeforeKill}, dead=${fragile.dead}, bystanderLost=${Math.round(byBefore - bystander.life)}`);

  // 9C. Zone-Transition Cleanup (`loadZone` clears anchors, replays, beams, curtain calls, remote rims & player glassCage)
  const wZone = makeRig(6083);
  const pz = wZone.player;
  seatSkill(pz, 'second_hand_of_the_unmade', undefined, ['curtain_call']);
  const zFoe = dummy(wZone, 660, 600, 30000);
  castSlot(wZone, pz, 0, zFoe.pos);
  step(wZone, secs(1.35));
  pz.glassCage = {
    hp: 300, maxHp: 300, remaining: 4, duration: 4, burstMult: 2, radius: 120,
    damageType: 'cold', applierId: zFoe.id, color: '#9ee8ff',
  };
  pz.applyStatus('glassbound', 0, 1, 'test');
  wZone.gestaltBeams.push({ a: vec(500, 500), b: vec(700, 500), width: 20, color: '#fff', tier: 0, life: 0.5, maxLife: 0.5, mode: 'lattice' });
  wZone.remoteCrucibleRims = [{ pos: vec(600, 600), radius: 180, color: '#fff', tier: 0, kind: 'gravity_well' }];
  wZone.loadZone('sim_arena');
  check('Zone transition (`loadZone`) purges anchors, replays, gestalt beams, curtain calls, remote rims & player glassCage',
    wZone.temporalAnchors.length === 0 && wZone.temporalReplays.length === 0
    && wZone.gestaltBeams.length === 0 && wZone.pendingCurtainCalls.length === 0
    && wZone.remoteCrucibleRims === undefined && !wZone.player.glassCage && !hasStatus(wZone.player, 'glassbound'));

  // 9D. Phantom Movement Replay (`phantom_troupe_curtain` + `dash` & `twinned_zenith` never hijack live player body)
  const wPh = makeRig(6084);
  const pph = wPh.player;
  pph.pos = vec(450, 600);
  seatSkill(pph, 'phantom_troupe_curtain', undefined, ['twinned_zenith']);
  const dashSkillId = SKILLS.iai_strike ? 'iai_strike' : 'dash_strike';
  pph.skills[1] = makeSkillInstance(SKILLS[dashSkillId], 12);
  const corridorFoe = dummy(wPh, 560, 600, 50000);
  castSlot(wPh, pph, 0, vec(700, 600));
  step(wPh, secs(0.45));
  // Record a dash while anchor is open, then park the player far south at (700, 820)
  pph.cooldowns.clear();
  pph.useLock = 0;
  castSlot(wPh, pph, 1, vec(460, 600));
  step(wPh, secs(0.45));
  pph.pos = vec(700, 820);
  pph.dash = null;
  const parkedPos = vec(pph.pos.x, pph.pos.y);
  const foeBeforeTwinAndAnchor = corridorFoe.life;
  // Advance past both Mirage Twin replay (0.55s) and Stage-Mark Anchor replay (4.5s)
  step(wPh, secs(6.0));
  const bodyUntouched = dist(pph.pos, parkedPos) < 5 && !pph.dash;
  const phantomHitCorridor = corridorFoe.life < foeBeforeTwinAndAnchor - 80;
  check('Phantom Movement Replay: Stage-Mark & Mirage Twin dash replays slice anchor corridor without moving live player',
    bodyUntouched && phantomHitCorridor,
    `playerShift=${Math.round(dist(pph.pos, parkedPos))}, corridorDmg=${Math.round(foeBeforeTwinAndAnchor - corridorFoe.life)}`);

  // 9E. `healPower` scaling + `hpa_horizon_well` converge mend + `cls_star_hymn` minion recall + `dvf_foxhole_snap` depart volley
  const wHeal = makeRig(6085);
  const phl = wHeal.player;
  seatSkill(phl, 'helios_panopticon_array', ['hpa_horizon_well']);
  phl.sheet.setSource('probeHeal', [mod('healPower', 'increased', 1.0)]);
  wHeal.devFillGauges(wHeal.localSeat);
  phl.life = phl.maxLife() * 0.30;
  const lifeBeforeWell = phl.life;
  castSlot(wHeal, phl, 0, vec(650, 600));
  step(wHeal, secs(0.65));
  const healedFrac = (phl.life - lifeBeforeWell) / phl.maxLife();

  const wHymn = makeRig(6086);
  const phy = wHymn.player;
  seatSkill(phy, 'choir_of_the_linked_soul', ['cls_star_hymn']);
  phy.skills[1] = makeSkillInstance(SKILLS.summon_skeleton, 12);
  wHymn.executeSkill(phy, phy.skills[1]!, vec(640, 600), { noCooldown: true });
  step(wHymn, secs(0.15));
  const skels = wHymn.actors.filter(a => a.owner === phy && !a.dead && a.isMinion());
  for (const s of skels) s.pos = vec(980, 960);
  castSlot(wHymn, phy, 0, vec(700, 600));
  step(wHymn, secs(0.6));
  const convokedClose = skels.length > 0 && skels.every(s => dist(s.pos, phy.pos) < 110);

  const wFox = makeRig(6087);
  const pfx = wFox.player;
  pfx.pos = vec(480, 600);
  seatSkill(pfx, 'deja_vu_fusillade', ['dvf_foxhole_snap']);
  const postBystander = dummy(wFox, 480, 700, 40000);
  castSlot(wFox, pfx, 0, vec(720, 600));
  step(wFox, secs(0.6));
  pfx.pos = vec(760, 600);
  const byBeforeSnap = postBystander.life;
  step(wFox, secs(5.2));
  const foxholeWorked = dist(pfx.pos, vec(480, 600)) < 35 && postBystander.life < byBeforeSnap - 50;
  check('Tree & Stat Synergies: `healPower` scales Horizon Well mend, Star-Hymn convokes distant minions, & Foxhole Snap fires Prism Volley',
    healedFrac > 0.30 && convokedClose && foxholeWorked,
    `healedFrac=${(healedFrac * 100).toFixed(1)}%, convoked=${convokedClose}, foxhole=${foxholeWorked}`);

  // 9F. Co-op Snapshot Round-Trip (`serializeSnapshot` -> `applySnapshot`)
  const host = makeRig(6088);
  const client = makeRig(6089);
  const hp = host.player;
  seatSkill(hp, 'crucible_of_no_exit');
  hp.skills[1] = makeSkillInstance(SKILLS.deja_vu_fusillade, 12);
  hp.skills[2] = makeSkillInstance(SKILLS.cathedral_of_living_glass, 12);
  hp.skills[3] = makeSkillInstance(SKILLS.fireball, 12);
  const wireVictim = dummy(host, 750, 600, 50000);
  castSlot(host, hp, 0, hp.pos);
  step(host, secs(1.0));
  host.executeSkill(hp, hp.skills[2]!, wireVictim.pos);
  host.executeSkill(hp, hp.skills[1]!, vec(600, 420));
  host.executeSkill(hp, hp.skills[3]!, vec(600, 400));
  host.gestaltBeams.push({
    a: vec(540, 540), b: vec(680, 660), width: 24, color: '#9ee8ff',
    tier: 0, life: 0.4, maxLife: 0.45, mode: 'lattice', skillId: 'grand_guignol_catenary',
  });
  // A non-circular benefit field and phantom movement use the same visual snapshots as native casts.
  const shaped = host.zones.find(z => z.domain?.law)!;
  shaped.shape = AOE_SHAPE.sector; shaped.facing = .75; shaped.arcRad = 1.2;
  host.gestaltBeams.push({ ...host.gestaltBeams[0], mode:'replay' });
  const snapLive = serializeSnapshot(host, 2);
  applySnapshot(client, snapLive);
  const mirroredVictim = client.actors.find(a => a.team === 'enemy');
  const cageOk = !!mirroredVictim?.glassCage && mirroredVictim.glassCage.hp > 0;
  const ancOk = client.temporalAnchors.length === 1 && (client.temporalAnchors[0].recordedCount ?? 0) >= 1;
  const beamsOk = client.gestaltBeams.some(b => b.mode==='lattice') && client.gestaltBeams.some(b => b.mode==='replay');
  const rim = client.remoteCrucibleRims?.[0];
  const rimsOk = rim?.shape===AOE_SHAPE.sector && rim.facing===.75 && rim.arcRad===1.2;
  const wirePresent = cageOk && ancOk && beamsOk && rimsOk;
  // Clear host state and verify next snapshot cleans client state with zero ghost residue!
  wireVictim.glassCage = undefined;
  host.temporalAnchors = [];
  host.gestaltBeams = [];
  host.zones = [];
  applySnapshot(client, serializeSnapshot(host, 3));
  const wireCleared = !client.actors.find(a => a.team === 'enemy')?.glassCage
    && client.temporalAnchors.length === 0
    && client.gestaltBeams.length === 0
    && client.remoteCrucibleRims === undefined;
  check('Co-op Snapshot Wire (`serializeSnapshot` -> `applySnapshot`): replicates & clears Glass Cage, Anchor pips, Gestalt beams & Crucible rims',
    wirePresent && wireCleared,
    `cage=${cageOk}, anc=${ancOk}, beams=${beamsOk}, rims=${rimsOk}, cleared=${wireCleared}`);

  // 9G. Live Preview Reactivity (`healPower`, follow-up `pullRadius`, 4 Inscription rows) & Support Presentation Pulses
  const wPrev = makeRig(6090);
  const ppv = wPrev.player;
  const gildInst = makeSkillInstance(SKILLS.gilded_indictment, 12);
  gildInst.treeNodes = ['gi_golden_mercy'];
  const rowBaseHeal = previewSkill(ppv, gildInst).rows.find(r => r.key === 'glassCage')?.note ?? '';
  ppv.sheet.setSource('probeHealPrev', [mod('healPower', 'increased', 1.0)]);
  const rowBoostedHeal = previewSkill(ppv, gildInst).rows.find(r => r.key === 'glassCage')?.note ?? '';
  const cdiSingInst = makeSkillInstance(SKILLS.constellation_of_driven_iron, 12);
  cdiSingInst.treeNodes = ['cdi_iron_singularity'];
  const cdiNote = previewSkill(ppv, cdiSingInst).rows.find(r => r.key === 'gestaltConduct')?.note ?? '';
  const quadInscInst = seatSkill(ppv, 'second_hand_of_the_unmade', undefined, [
    'overture_of_ruin', 'sovereign_presence', 'curtain_call', 'twinned_zenith',
  ]);
  const quadKeys = new Set(previewSkill(ppv, quadInscInst).rows.map(r => r.key));
  const allFourInscRows = quadKeys.has('overtureOfRuin') && quadKeys.has('sovereignSanctuary')
    && quadKeys.has('curtainCallFinale') && quadKeys.has('mirageTwinReplay');

  const soulChaliceInst = seatSkill(ppv, 'hundred_partings', undefined, ['soul_priced', 'overflowing_chalice']);
  wPrev.devFillGauges(wPrev.localSeat);
  castSlot(wPrev, ppv, 0, vec(660, 600));
  const marksAfterSoulCast = supportMarks(wPrev, ppv, soulChaliceInst);
  const soulPulsed = marksAfterSoulCast.some(m => Boolean(m.fired));
  check('Live Preview & Support Presentation: `healPower` updates heal %, Singularity forwards pull note, all 4 Inscription rows render & HUD sockets pulse',
    rowBaseHeal !== rowBoostedHeal && cdiNote.includes('pulls within') && allFourInscRows && soulPulsed,
    `base="${rowBaseHeal}", boost="${rowBoostedHeal}", pulsed=${soulPulsed}`);

  // 9H. Playstyle Banner Cross-Featuring & Showcase Setups
  const pass6Marked = Object.keys(ULTIMATE_PASS6_SKILLS).filter(id => !!ULTIMATE_PASS6_SKILLS[id].ultimate);
  const supIds = Object.keys(ULTIMATE_SUPPORTS);
  const nonEclipseBanners = MEMORY_BANNERS.filter(b => b.id !== 'standard' && b.id !== 'eclipse_woken_star');
  const crossFeaturedArts = pass6Marked.every(id =>
    nonEclipseBanners.some(b => b.featured.some(f => f.kind === 'skill' && f.id === id)));
  const crossFeaturedSups = supIds.every(id =>
    nonEclipseBanners.some(b => b.featured.some(f => f.kind === 'support' && f.id === id)));
  const duplicateInBanner: string[] = [];
  for (const b of MEMORY_BANNERS) {
    const seen = new Set<string>();
    for (const f of b.featured) {
      const k = `${f.kind}:${f.id}`;
      if (seen.has(k)) duplicateInBanner.push(`${b.id}/${k}`);
      seen.add(k);
    }
  }
  const showcaseReady = ['cathedral_of_living_glass', 'amber_sarcophagus', 'gilded_indictment', 'crucible_of_no_exit', 'constellation_of_driven_iron', 'grand_guignol_catenary', 'choir_of_the_linked_soul', 'helios_panopticon_array']
    .every(id => !!SHOWCASE_SETUPS[id]);
  check('Playstyle Banners & Showcase Setups: all 15 Pass 6 Ultimates & 10 Inscriptions cross-featured with zero banner duplicates & live Showcase rigs',
    crossFeaturedArts && crossFeaturedSups && duplicateInBanner.length === 0 && showcaseReady,
    `dupes=${duplicateInBanner.join(',')}`);
}

if (failed > 0) {
  console.error(`\nprobe_ultimates_pass6 FAILED (${failed} failing check(s))`);
  process.exit(1);
} else {
  console.log('\nprobe_ultimates_pass6: ALL PASS');
}
