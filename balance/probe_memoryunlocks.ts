import { strict as assert } from 'node:assert';
import { MEMORY_UNLOCK_CFG, MEMORY_UNLOCKS } from '../src/data/memoryUnlocks';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { FEATURE, INITIAL_UNLOCKED_SKILLS, makeAccount, serializeAccount, deserializeAccount, STARTER_SKILLS, STARTER_SUPPORTS } from '../src/meta/account';
import { DAY_ONE_FOUNDATIONAL_SKILLS, FOUNDATIONAL_ARTS_CFG, FOUNDATIONAL_ART_GOALS } from '../src/data/foundationalArts';
import { ALL_FOUNDATIONAL_SKILL_IDS, classPrimaryTriad, foundationalRepertoireSummary, skillTriadOf } from '../src/meta/foundationalArts';
import { allUnlockables, applyUnlock, investUnlock, isUnlockVisible, reconcileClassBundleGems, UNLOCK_CATALOG, unlockCompleted } from '../src/meta/unlocks';
import {
  awakenMemoryFromDrop, awakenMemoryFromFontMerge, grantMemoryUnlock, memoryCatalog, memoryCommissionReady,
  memoryKey, memoryProven, memorySecondaryOpen, memoryUnlockCandidates, proveMemoryFromLevel,
} from '../src/meta/memoryUnlocks';
import { makeSkillGem, makeSkillInstance, supportFitsInst } from '../src/engine/skills';
import { makeSkillGemItem } from '../src/engine/gemitems';
import { empowermentPassive, treePointBudget } from '../src/engine/skillEmpowerment';
import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { GEM_DROP_CFG } from '../src/engine/loot';
import { treeGraph } from '../src/engine/skilltree';
import { serializeSnapshot, applySnapshot } from '../src/net/snapshot';
import { VENDOR_CFG } from '../src/data/vendors';
import { makeMemoryItem, memoryGroupKey, mergeMemory } from '../src/engine/memories';
import { applySavedCharacter, serializeCharacter } from '../src/meta/character';
import { deedKey } from '../src/engine/deeds';
import { autoPlace } from '../src/engine/inventory';
import { CLASSES } from '../src/data/classes';
import { POWER_PROGRESSION, odysseyMilestoneKey, powerProgressionOpen } from '../src/data/powerProgression';
import { QUESTS } from '../src/quests/defs';
import { abilityEssenceOfTier, skillLevelAbilityCost } from '../src/data/essences';
import { makeSettings, serializeSettings, deserializeSettings } from '../src/meta/settings';
import { memoryPoolOdds, memoryRevealReel, memoryPresentation } from '../src/ui/memoryRevealModel';
import { MEMORY_REVEAL_CFG } from '../src/ui/memoryRevealConfig';
import { MEMORY_BANNERS, MEMORY_BANNER_CFG } from '../src/data/memoryBanners';
import {
  activeMemoryBanners,
  bannerProgress,
  bannerResonanceShare,
  calendarWeekWindow,
  ensureVaultDefaultBanner,
  fullBannerCycleDirectory,
  resolveSelectedMemoryBanner,
  selectMemoryBanner,
  upcomingWeeklyBanners,
  weeklyEligibleBanners,
} from '../src/meta/memoryBanners';

function graduate(a: ReturnType<typeof makeAccount>): void {
  for (const gate of Object.values(POWER_PROGRESSION)) a.ledger[odysseyMilestoneKey(gate.odysseyStage)] = 1;
}

let passed = 0;
function check(name: string, fn: () => void): void { fn(); passed++; console.log(`PASS ${name}`); }
const discovery = MEMORY_UNLOCKS.find(r => r.tier === 'discovery')!;
const secondary = MEMORY_UNLOCKS.find(r => r.tier === 'secondary')!;
const row = UNLOCK_CATALOG.find(r => r.id === discovery.id)!;
const wake = UNLOCK_CATALOG.find(r => r.id === secondary.id)!;

check('reveal preferences round-trip and older settings get configurable defaults', () => {
  const settings = makeSettings();
  settings.memoryReveal = 'instant'; settings.memoryPreview = false;
  const saved = serializeSettings(settings);
  assert.equal(deserializeSettings(saved)?.memoryReveal, 'instant');
  assert.equal(deserializeSettings(saved)?.memoryPreview, false);
  delete saved.memoryReveal; delete saved.memoryPreview;
  assert.equal(deserializeSettings(saved)?.memoryReveal, MEMORY_REVEAL_CFG.defaultMode);
  assert.equal(deserializeSettings(saved)?.memoryPreview, MEMORY_REVEAL_CFG.autoplayPreview);
});

check('receipt reels never grant, spend or roll again; their landing is the receipt', () => {
  const a = makeAccount(), pool = memoryUnlockCandidates(a, discovery);
  const receipt = grantMemoryUnlock(a, discovery, () => 0)!;
  const before = JSON.stringify(serializeAccount(a));
  const reel = memoryRevealReel(receipt, pool);
  assert.deepEqual(reel.cards[reel.landing], receipt);
  assert.deepEqual(memoryRevealReel(receipt, pool), reel);
  assert.deepEqual(memoryRevealReel(receipt, []).cards[reel.landing], receipt);
  assert.equal(memoryPresentation(receipt).name, SKILLS[receipt.id].name);
  assert.equal(JSON.stringify(serializeAccount(a)), before);
});

check('displayed odds follow the actual eligible weighted pool, including overrides', () => {
  const a = makeAccount();
  const original = MEMORY_UNLOCK_CFG.weightOverrides;
  const first = memoryUnlockCandidates(a, discovery)[0];
  try {
    MEMORY_UNLOCK_CFG.weightOverrides = { [memoryKey(first.kind, first.id)]: 3 };
    const pool = memoryUnlockCandidates(a, discovery), odds = memoryPoolOdds(pool);
    assert(Math.abs(odds.reduce((n, c) => n + c.chance, 0) - 1) < 1e-10);
    assert(Math.abs(odds[0].chance / odds[1].chance - 3) < 1e-10);
    assert.deepEqual(memoryPoolOdds([]), []);
    assert.equal(memoryPoolOdds([pool[0]])[0].chance, 1);
  } finally { MEMORY_UNLOCK_CFG.weightOverrides = original; }
});

check('one mixed uniform discovery pool, existing rewards excluded, no internal verbs', () => {
  const a = makeAccount(), pool = memoryUnlockCandidates(a, discovery);
  assert(pool.some(c => c.kind === 'skill') && pool.some(c => c.kind === 'support'));
  assert(pool.every(c => c.weight === 1));
  assert(pool.every(c => c.kind !== 'skill' || (!SKILLS[c.id].noDrop && !a.unlockedSkills.has(c.id))));
  assert(pool.every(c => c.kind !== 'support' || !a.unlockedSupports.has(c.id)));
  assert.equal(allUnlockables(a).filter(u => u.kind === 'skill' || u.kind === 'support').length, 0);
  // Vault Awakening is retired by default; only Discover a Memory appears in the Vault.
  assert.equal(allUnlockables(a).filter(u => u.kind === 'memory').length, 1);
  const legacy = UNLOCK_CATALOG.find(u => u.kind === 'skill')!;
  a.credits = 10000;
  assert.equal(applyUnlock(a, legacy), false);
  assert.equal(a.credits, 10000);
});

check('partial investment saves, each completion grants once, repeated clicks cost anew', () => {
  let a = makeAccount(); a.credits = row.cost * 3;
  assert.equal(investUnlock(a, row, row.cost - 1), row.cost - 1);
  assert.equal(a.memoryReceipts[row.id], undefined);
  a = deserializeAccount(serializeAccount(a))!;
  assert.equal(investUnlock(a, row, 1000), 1);
  const first = a.memoryReceipts[row.id];
  assert.equal(first.sequence, 1);
  assert(unlockCompleted(a, row, 0));
  assert(!unlockCompleted(a, row, 1));
  assert(applyUnlock(a, row));
  const second = a.memoryReceipts[row.id];
  assert.equal(second.sequence, 2);
  assert.notEqual(memoryKey(first.kind, first.id), memoryKey(second.kind, second.id));
  assert.equal(a.credits, row.cost);
  assert(!memoryUnlockCandidates(a, discovery).some(c => c.kind === first.kind && c.id === first.id));
  assert.equal(deserializeAccount(serializeAccount(a))!.memoryReceipts[row.id].sequence, 2);
});

check('exhausted and unaffordable purchases take no currency or investment', () => {
  const a = makeAccount(); a.credits = row.cost - 1;
  assert(!applyUnlock(a, row)); assert.equal(a.credits, row.cost - 1);
  for (const c of memoryCatalog()) (c.kind === 'skill' ? a.unlockedSkills : a.unlockedSupports).add(c.id);
  a.invested[row.id] = 7; a.credits = 999;
  assert(!isUnlockVisible(a, row)); assert(!applyUnlock(a, row));
  assert.equal(investUnlock(a, row, 100), 0);
  assert.equal(a.credits, 999); assert.equal(a.invested[row.id], 7);
});

check('weights and live registry additions are data, not another authored bundle', () => {
  const a = makeAccount(); const skill = memoryCatalog().find(c => c.kind === 'skill')!;
  const fake = 'probe_new_memory';
  SKILLS[fake] = { ...SKILLS[skill.id], id: fake, name: 'Probe Memory' };
  const old = { ...discovery.weights };
  try {
    discovery.weights.skill = 0;
    assert(memoryUnlockCandidates(a, discovery).every(c => c.kind === 'support'));
    discovery.weights.skill = 1; discovery.weights.support = 0;
    assert(memoryUnlockCandidates(a, discovery).some(c => c.id === fake));
    MEMORY_UNLOCK_CFG.excluded.push(memoryKey('skill', fake));
    assert(!memoryUnlockCandidates(a, discovery).some(c => c.id === fake));
  } finally { delete SKILLS[fake]; Object.assign(discovery.weights, old); MEMORY_UNLOCK_CFG.excluded.length = 0; }
});

check('Vault Awakening is retired by default, partial investment transfers, and dial stays reversible', () => {
  const a = makeAccount(); a.unlockedSkills = new Set([STARTER_SKILLS[0]]); a.credits = wake.cost * 2;
  graduate(a);
  assert(!isUnlockVisible(a, wake), 'Vault Awakening card is hidden by default');
  assert.equal(memoryUnlockCandidates(a, secondary).length, 0);
  a.invested[wake.id] = 45;
  reconcileClassBundleGems(a);
  assert.equal(a.invested[wake.id], undefined, 'retired secondary investment cleared');
  assert.equal(a.invested[row.id], 45, 'partial secondary investment transfers to Discovery');
  try {
    MEMORY_UNLOCK_CFG.secondary.vault = true;
    assert(!memorySecondaryOpen(a, 'skill', STARTER_SKILLS[0], 'tree'));
    assert(applyUnlock(a, wake));
    assert(memorySecondaryOpen(a, 'skill', STARTER_SKILLS[0], 'tree'));
    assert(memoryProven(a, 'skill', STARTER_SKILLS[0]));
    assert(memoryCommissionReady(a, 'skill', STARTER_SKILLS[0], VENDOR_CFG.commission.need));
    assert(!applyUnlock(a, wake)); assert.equal(a.credits, wake.cost);
    assert.equal(memoryUnlockCandidates(a, secondary).length, 0);
    const b = deserializeAccount(serializeAccount(a))!;
    assert(b.memorySecondary.has(memoryKey('skill', STARTER_SKILLS[0])));
    assert(b.memoryProven.has(memoryKey('skill', STARTER_SKILLS[0])));
    assert.equal(b.memoryReceipts[wake.id].sequence, 1);
  } finally { MEMORY_UNLOCK_CFG.secondary.vault = false; }
});

check('converging Proven (Level 5) + Legendary receipts awaken in either order; dials remain live', () => {
  const a = makeAccount(), id = STARTER_SKILLS[0];
  graduate(a);
  assert(!awakenMemoryFromDrop(a, id, 'rare'));
  assert(!proveMemoryFromLevel(a, id, 4));
  // Route 1: Legendary first (dormant until Level 5)
  assert(awakenMemoryFromDrop(a, id, 'legendary'));
  assert(!awakenMemoryFromDrop(a, id, 'legendary'));
  assert(!memorySecondaryOpen(a, 'skill', id, 'tree'), 'Legendary alone does not Awaken before Level 5');
  assert(!memoryCommissionReady(a, 'skill', id, VENDOR_CFG.commission.need), 'Commission requires Proven (Level 5)');
  assert(proveMemoryFromLevel(a, id, 5));
  assert(memorySecondaryOpen(a, 'skill', id, 'tree'), 'Level 5 + Legendary + Odyssey 2 Awakens');
  assert(memoryCommissionReady(a, 'skill', id, VENDOR_CFG.commission.need));

  // Route 2: Level 5 first (opens commissioning, awaits Legendary for Awakening)
  const b = makeAccount(), id2 = STARTER_SKILLS[1];
  graduate(b);
  assert(proveMemoryFromLevel(b, id2, 5));
  assert(memoryCommissionReady(b, 'skill', id2, VENDOR_CFG.commission.need), 'Level 5 opens Brandt commissioning');
  assert(!memorySecondaryOpen(b, 'skill', id2, 'tree'), 'Level 5 alone does not Awaken without Legendary');
  assert(awakenMemoryFromFontMerge(b, id2, 'legendary'));
  assert(memorySecondaryOpen(b, 'skill', id2, 'tree'), 'Font merge completes Awakening');

  try {
    MEMORY_UNLOCK_CFG.secondary.legendaryFinds = false;
    assert(!awakenMemoryFromDrop(makeAccount(), id, 'legendary'));
    MEMORY_UNLOCK_CFG.secondary.mechanics.tree = false;
    assert(memorySecondaryOpen(makeAccount(), 'skill', id, 'tree'));
  } finally { MEMORY_UNLOCK_CFG.secondary.legendaryFinds = true; MEMORY_UNLOCK_CFG.secondary.mechanics.tree = true; }
});

check('old investments transfer once, overflow pays for separate deliberate draws', () => {
  const a = makeAccount(), legacy = UNLOCK_CATALOG.find(u => u.kind === 'skill')!;
  a.invested[legacy.id] = row.cost * 2 + 9;
  reconcileClassBundleGems(a); reconcileClassBundleGems(a);
  assert.equal(a.invested[row.id], row.cost * 2 + 9);
  assert(applyUnlock(a, row)); assert.equal(a.invested[row.id], row.cost + 9);
  assert(applyUnlock(a, row)); assert.equal(a.invested[row.id], 9);
  assert.equal(a.credits, 0); assert.equal(a.memoryReceipts[row.id].sequence, 2);
});

check('Grand Codex is a retained debug bypass, without paid duplicate draws', () => {
  const a = makeAccount(); a.features.add(FEATURE.UNLOCK_ALL_GEMS);
  assert.equal(memoryUnlockCandidates(a, discovery).length, 0);
  assert.equal(memoryUnlockCandidates(a, secondary).length, 0);
  assert(memorySecondaryOpen(a, 'skill', STARTER_SKILLS[0], 'tree'));
  const support = Object.values(SUPPORTS)[0];
  assert(memorySecondaryOpen(a, 'support', support.id, 'commission'));
});

bootSimEngine();
check('sealed skills level with invisible passive parity without prompts or Font reset spending', () => {
  const w = makeSimWorld('warrior', 0x71af);
  w.account.memorySecondary.clear(); w.account.memoryProven.clear(); delete w.account.ledger[odysseyMilestoneKey(2)];
  const inst = [...w.meta.knownSkills.values()].find(s => s.def.tree)!;
  inst.level = 4; inst.treeNodes = [];
  const cost = skillLevelAbilityCost(5), id = abilityEssenceOfTier(cost.tier).id;
  w.meta.abilityEssences[id] = cost.count + 100;
  assert(w.levelUpSkill(inst.def.id));
  assert.equal(inst.level, 5); assert.equal(w.meta.abilityEssences[id], 100);
  assert(w.account.memoryProven.has(memoryKey('skill', inst.def.id)), 'hitting Level 5 stamps Proven receipt');
  assert.equal(inst.treeNodes?.length, 1, 'invisible passive parity allocates 1st band point silently');
  assert(empowermentPassive(inst.def, inst.treeNodes![0]), 'allocated node is an authored empowermentPassive');
  assert.equal(inst.state?.treeAwokeAt, undefined);
  assert(!w.treePopupRequested);
  w.fonts = [{ pos: { ...w.player.pos }, tier: w.player.tier }];
  assert(!w.fontResetTree(inst.def.id));
  assert.equal(inst.treeNodes?.length, 1); assert.equal(w.meta.abilityEssences[id], 100);
});
check('Odyssey gates reject stale grants, remember early Proven + Legendary receipts, and survive reload', () => {
  let a = makeAccount(); a.credits = 1000;
  const id = STARTER_SKILLS[0];
  assert(awakenMemoryFromDrop(a, id, 'legendary'));
  assert(proveMemoryFromLevel(a, id, 5));
  for (const stage of [0, 1]) {
    if (stage) a.ledger[odysseyMilestoneKey(stage)] = 1;
    assert(!memorySecondaryOpen(a, 'skill', id, 'tree'));
    assert(!memoryCommissionReady(a, 'skill', id, 3));
    assert(!isUnlockVisible(a, wake)); assert(!applyUnlock(a, wake));
  }
  const support = [...a.unlockedSupports][0]; a.ledger[`gemdrop:${support}`] = 3;
  assert(!memoryCommissionReady(a, 'support', support, 3));
  a = deserializeAccount(serializeAccount(a))!;
  graduate(a);
  assert(memorySecondaryOpen(a, 'skill', id, 'tree'));
  assert(memoryCommissionReady(a, 'skill', id, 3));
  assert(memoryCommissionReady(a, 'support', support, 3));
  assert(!memorySecondaryOpen(a, 'skill', STARTER_SKILLS[1], 'tree'));
  assert(powerProgressionOpen(deserializeAccount(serializeAccount(a))!.ledger, 'awakening'));
});
check('class discoveries grant precisely the starting bar; old discoveries remain owned', () => {
  const a = makeAccount();
  for (const u of UNLOCK_CATALOG) {
    if (u.kind !== 'class') continue;
    const cls = CLASSES.find(c => c.id === u.payload.classId)!;
    assert.deepEqual(u.payload.skillIds, [...new Set(cls.bar.filter(Boolean))]);
    assert(u.payload.supportIds.length <= 3);
    a.unlockedClasses.add(cls.id);
  }
  a.unlockedSkills.add('summon_fire_golem');
  reconcileClassBundleGems(a);
  assert(a.unlockedSkills.has('summon_fire_golem'));
  const fresh = makeAccount(); fresh.unlockedClasses.add('summoner');
  reconcileClassBundleGems(fresh);
  assert(!fresh.unlockedSkills.has('summon_fire_golem'));
});
check('Vocation chains require the first account milestone, retaining their class rules', () => {
  const q = Object.values(QUESTS).find(q => q.vocation === 'warbringer' && q.id.endsWith('_1'))!;
  assert(q?.gate);
  const ctx = { classId: 'warrior', vocations: [] as string[], runLedger: {}, accountLedger: {} as Record<string, number> };
  assert(!q.gate(ctx));
  ctx.accountLedger[odysseyMilestoneKey(1)] = 1;
  assert(q.gate(ctx));
  assert(!q.gate({ ...ctx, classId: 'magician' }));
});
check('engine enforces tree gate, genuine legendary mint opens it, client mirrors host', () => {
  const w = makeSimWorld('warrior', 0x71ac);
  delete w.account.ledger[odysseyMilestoneKey(2)];
  w.account.memorySecondary.clear();
  const inst = [...w.localSeat.meta.knownSkills.values()].find(s => s.def.tree)!;
  inst.level = 100;
  const graph = treeGraph(inst.def)!;
  const node = graph.rootChildren[0];
  w.pickTreeNode(inst.def.id, node);
  assert.equal(inst.treeNodes?.length ?? 0, 0);
  const remote = makeSimWorld('warrior', 0x71ac);
  applySnapshot(remote, serializeSnapshot(w, 1));
  assert(remote.memorySecondaryRefusal(inst.def.id));
  const share = GEM_DROP_CFG.memoryShare;
  try {
    GEM_DROP_CFG.memoryShare = 0;
    w.dropGemAt(w.player.pos, undefined, true, undefined, undefined, { k: 'skill', id: inst.def.id, r: 'legendary' });
  } finally { GEM_DROP_CFG.memoryShare = share; }
  assert(w.account.memorySecondary.has(memoryKey('skill', inst.def.id)));
  assert(w.accountDirty);
  w.pickTreeNode(inst.def.id, node);
  assert.equal(inst.treeNodes?.length ?? 0, 0, 'early legendary remains dormant');
  applySnapshot(remote, serializeSnapshot(w, 2));
  assert(remote.memorySecondaryRefusal(inst.def.id), 'host gate overrides graduated client');
  graduate(w.account);
  w.pickTreeNode(inst.def.id, node);
  assert.equal(inst.treeNodes?.length, 1);
  applySnapshot(remote, serializeSnapshot(w, 3));
  assert.equal(remote.memorySecondaryRefusal(inst.def.id), null);
});
check('opaque legendary Memory awakens only at recall, never preview, and respects progression mode', () => {
  const w = makeSimWorld('warrior', 0x71ad), id = STARTER_SKILLS[0];
  w.account.memorySecondary.clear();
  const unit = { d: 'crypt_lich', s: 71, g: { k: 'skill' as const, id, r: 'legendary' as const } };
  const pouch = makeMemoryItem('rough', [unit]);
  assert(autoPlace(w.localSeat.meta.items, pouch));
  w.memoryRecallView(w.localSeat, pouch.uid);
  assert(!w.account.memorySecondary.has(memoryKey('skill', id)));
  assert(w.recallMemory(w.localSeat, pouch.uid, memoryGroupKey(unit)));
  assert(w.account.memorySecondary.has(memoryKey('skill', id)));
  const blocked = makeSimWorld('warrior', 0x71ae);
  blocked.account.memorySecondary.clear();
  blocked.metaProgressionActive = () => false;
  const share = GEM_DROP_CFG.memoryShare;
  try {
    GEM_DROP_CFG.memoryShare = 0;
    blocked.dropGemAt(blocked.player.pos, undefined, true, undefined, undefined, unit.g);
  } finally { GEM_DROP_CFG.memoryShare = share; }
  assert(!blocked.account.memorySecondary.has(memoryKey('skill', id)));
});

check('banners cover 100% of non-starter catalog, rotate weekly, support multi-slot tuning, and auto-attune on Vault open', () => {
  const catalog = memoryCatalog();
  const catalogKeys = new Set(catalog.map(c => memoryKey(c.kind, c.id)));
  const starterKeys = new Set<string>([
    ...STARTER_SKILLS.map(id => memoryKey('skill', id)),
    ...ALL_FOUNDATIONAL_SKILL_IDS.map(id => memoryKey('skill', id)),
    ...STARTER_SUPPORTS.map(id => memoryKey('support', id)),
  ]);
  const coveredKeys = new Set<string>();
  assert(MEMORY_BANNERS.length >= 35, 'curated roster spans 36+ playstyle banners plus baseline');
  for (const b of MEMORY_BANNERS) {
    for (const ref of b.featured) {
      const k = memoryKey(ref.kind, ref.id);
      assert(catalogKeys.has(k), `${b.id} featured ${k} exists in memoryCatalog`);
      assert(!starterKeys.has(k), `${b.id} does not re-sell Day-1 or Foundational Repertoire item ${k}`);
      coveredKeys.add(k);
    }
  }
  const missingNonStarters = catalog
    .map(c => memoryKey(c.kind, c.id))
    .filter(k => !starterKeys.has(k) && !coveredKeys.has(k));
  assert.deepEqual(missingNonStarters, [], '100% of non-starter discoverable Arts and Inscriptions appear in at least one Banner');

  const nov29 = Date.parse('2026-11-29T12:00:00Z');
  const activeNov = activeMemoryBanners(nov29);
  assert(activeNov.some(b => b.def.id === 'eclipse_woken_star' && b.lane === 'special'), 'debut banner is active in window');
  assert(activeNov.some(b => b.def.id === 'crucible_scald_glass' && b.lane === 'special'), 'concurrent special banner is active');
  assert.equal(activeNov.filter(b => b.lane === 'weekly').length, 1, 'default weeklyActiveCount = 1 runs alongside special banners');
  assert(activeNov.some(b => b.def.id === 'standard' && b.lane === 'standard'), 'standard baseline is always active');

  // Weekly rotation shifts deterministically each calendar week, and cleanly supports tuning weeklyActiveCount > 1.
  const w1 = activeMemoryBanners(nov29).find(b => b.lane === 'weekly')!;
  const w2 = activeMemoryBanners(nov29 + MEMORY_BANNER_CFG.weekDurationMs).find(b => b.lane === 'weekly')!;
  assert.notEqual(w1.def.id, w2.def.id, 'calendar week turn rotates the weekly banner');
  const upcoming = upcomingWeeklyBanners(nov29, 20);
  assert.equal(upcoming.length, 20);
  assert.equal(upcoming[0].banner.id, w2.def.id, 'schedule preview matches next week rotation');
  assert.equal(new Set([w1.def.id, ...upcoming.map(u => u.banner.id)]).size, 21, 'graduating Debut Banners never cause weekly schedule repeats across 21 weeks');

  const prevWeeklyCount = MEMORY_BANNER_CFG.weeklyActiveCount;
  try {
    MEMORY_BANNER_CFG.weeklyActiveCount = 2;
    const multiW1 = activeMemoryBanners(nov29).filter(b => b.lane === 'weekly').map(b => b.def.id);
    const multiW2 = activeMemoryBanners(nov29 + MEMORY_BANNER_CFG.weekDurationMs).filter(b => b.lane === 'weekly').map(b => b.def.id);
    assert.equal(multiW1.length, 2, 'tuning weeklyActiveCount to 2 surfaces two concurrent weekly banners');
    assert.notEqual(multiW1[0], multiW1[1]);
    assert(!multiW2.includes(multiW1[0]) && !multiW2.includes(multiW1[1]), 'stride advances by weeklyActiveCount without consecutive overlap');
  } finally {
    MEMORY_BANNER_CFG.weeklyActiveCount = prevWeeklyCount;
  }

  // Full cycle directory computes arrival windows for every Playstyle Banner.
  const dir = fullBannerCycleDirectory(nov29);
  assert.equal(dir.length, MEMORY_BANNERS.length);
  for (const d of dir) {
    if (d.banner.cadence !== 'standard' && !d.activeNow) {
      assert(Number.isFinite(d.nextStartsAtMs), `${d.banner.id} has a scheduled next arrival window`);
    }
  }

  // Debut banner graduates into the weekly pool after its window concludes.
  const preGradWeek = calendarWeekWindow(nov29).startsAtMs;
  const postGradWeek = calendarWeekWindow(Date.parse('2026-12-28T12:00:00Z')).startsAtMs;
  assert(!weeklyEligibleBanners(preGradWeek).some(b => b.def.id === 'eclipse_woken_star'));
  assert(weeklyEligibleBanners(postGradWeek).some(b => b.def.id === 'eclipse_woken_star' && b.graduated));

  // New Vault visits auto-attune the top Debut/Weekly Banner, preserve explicit 'standard', and re-attune after expiry.
  const fresh = makeAccount();
  assert.equal(fresh.memoryBannerId, '');
  assert.equal(resolveSelectedMemoryBanner(fresh, nov29).def.id, 'standard', 'headless uninitialized account resolves to uniform baseline');
  assert.equal(ensureVaultDefaultBanner(fresh, nov29).def.id, 'eclipse_woken_star', 'first Vault visit auto-attunes top Debut Banner');
  assert.equal(fresh.memoryBannerId, 'eclipse_woken_star');

  selectMemoryBanner(fresh, 'standard', nov29);
  assert.equal(ensureVaultDefaultBanner(fresh, nov29).def.id, 'standard', 'explicit Standard Vault selection is respected');

  selectMemoryBanner(fresh, 'eclipse_woken_star', nov29);
  const nonWeeklyAfterExpiry = Date.parse('2026-12-22T12:00:00Z');
  if (!activeMemoryBanners(nonWeeklyAfterExpiry).some(b => b.def.id === 'eclipse_woken_star')) {
    assert.equal(resolveSelectedMemoryBanner(fresh, nonWeeklyAfterExpiry).def.id, 'standard');
    const reattuned = ensureVaultDefaultBanner(fresh, nonWeeklyAfterExpiry);
    assert.notEqual(reattuned.def.id, 'standard', 'expired rotating Banner auto-attunes current active Debut/Weekly on next Vault visit');
  }
});

check('selected banner rate-up odds, headliner weighting, Resonance pity, and completion fallback', () => {
  const nowMs = Date.parse('2026-11-29T12:00:00Z');
  let a = makeAccount();
  selectMemoryBanner(a, 'eclipse_woken_star', nowMs);
  const banner = resolveSelectedMemoryBanner(a, nowMs).def;

  // Base rate-up: featured items sum to exact featuredShare (55%), spotlight > regular featured.
  const pool0 = memoryUnlockCandidates(a, discovery, { nowMs });
  const odds0 = memoryPoolOdds(pool0);
  const featShare0 = odds0.filter(c => c.featured).reduce((s, c) => s + c.chance, 0);
  assert(Math.abs(featShare0 - bannerResonanceShare(banner, 0)) < 1e-9, 'featured odds match exact 55% share');
  const spotItem = odds0.find(c => c.featured && c.spotlight)!;
  const regFeatItem = odds0.find(c => c.featured && !c.spotlight)!;
  const nonFeatItem = odds0.find(c => !c.featured)!;
  assert(spotItem.chance > regFeatItem.chance && regFeatItem.chance > nonFeatItem.chance * 15, 'headliner > featured >> standard');

  // Force 2 consecutive non-featured pulls -> Resonance rises 0 -> 1 (80%) -> 2 (100% Guaranteed Featured!).
  const nonFeatIdx = pool0.findIndex(c => !c.featured);
  const totalW0 = pool0.reduce((s, c) => s + c.weight, 0);
  const rollNonFeat = (pool: typeof pool0) => {
    const idx = pool.findIndex(c => !c.featured);
    const before = pool.slice(0, idx).reduce((s, c) => s + c.weight, 0);
    const tot = pool.reduce((s, c) => s + c.weight, 0);
    return (before + pool[idx].weight * 0.5) / tot;
  };
  assert(nonFeatIdx >= 0 && totalW0 > 0);
  const r1 = grantMemoryUnlock(a, discovery, () => rollNonFeat(memoryUnlockCandidates(a, discovery, { nowMs })), nowMs)!;
  assert.equal(r1.featured, false);
  assert.equal(r1.bannerId, 'eclipse_woken_star');
  assert.equal(a.memoryBannerPity, 1);

  // Pity carries over across Banner switches and save round-trips!
  selectMemoryBanner(a, 'crucible_scald_glass', nowMs);
  a = deserializeAccount(serializeAccount(a))!;
  assert.equal(a.memoryBannerId, 'crucible_scald_glass');
  assert.equal(a.memoryBannerPity, 1);
  const odds1 = memoryPoolOdds(memoryUnlockCandidates(a, discovery, { nowMs }));
  const featShare1 = odds1.filter(c => c.featured).reduce((s, c) => s + c.chance, 0);
  assert(Math.abs(featShare1 - 0.80) < 1e-9, 'first miss boosts Resonance featured share to 80%');

  const r2 = grantMemoryUnlock(a, discovery, () => rollNonFeat(memoryUnlockCandidates(a, discovery, { nowMs })), nowMs)!;
  assert.equal(r2.featured, false);
  assert.equal(a.memoryBannerPity, 2);

  // At pity 2, 100% of candidate pool is Featured -> guaranteed Featured pull resets pity to 0!
  const pool2 = memoryUnlockCandidates(a, discovery, { nowMs });
  assert(pool2.length > 0 && pool2.every(c => c.featured), 'Resonance cap guarantees a Featured Memory');
  const r3 = grantMemoryUnlock(a, discovery, () => 0, nowMs)!;
  assert.equal(r3.featured, true);
  assert.equal(a.memoryBannerPity, 0, 'pulling a Featured Memory resets Resonance pity');

  // Completing every featured entry on a Banner falls back cleanly to uniform remaining pool.
  const crucible = resolveSelectedMemoryBanner(a, nowMs).def;
  for (const ref of crucible.featured) {
    (ref.kind === 'skill' ? a.unlockedSkills : a.unlockedSupports).add(ref.id);
  }
  assert(bannerProgress(a, crucible).completed);
  const fallbackPool = memoryUnlockCandidates(a, discovery, { nowMs });
  assert(fallbackPool.length > 0 && fallbackPool.every(c => c.weight === 1), 'completed banner falls back to uniform catalog');
});

check('Font 5-Rare merge stamps Legendary Awakening, Brandt caps unawakened at Rare, and L20 first-open glow fires once', () => {
  const w = makeSimWorld('warrior', 0x71b0);
  w.account.memorySecondary.clear(); w.account.memoryProven.clear(); w.account.awakenedTreeNotice.clear();
  const inst = [...w.meta.knownSkills.values()].find(s => s.def.tree)!;
  const sid = inst.def.id;
  // Brandt caps unawakened skills at Rare even when counter ceiling allows Legendary.
  assert.equal(w.vendorSkillRarityCeiling(sid), 'rare', 'Brandt caps unawakened skills at Rare');

  // Level unawakened skill to 20 -> passive parity fills all 4 passive ranks silently (0 free points).
  inst.level = 20; inst.treeNodes = [];
  w.reconcileSeatMemoryProgress(w.localSeat);
  assert(w.account.memoryProven.has(memoryKey('skill', sid)), 'reconcile stamps Proven for Level 20 skill');
  assert.equal(inst.treeNodes.length, 4, 'all 4 band points silently allocated into passive node');
  assert.equal(treePointBudget(inst).free, 0);
  assert(!w.skillTreeFirstOpenGlow(w.localSeat, sid), 'never glows before Awakening');

  // Place 1 Level-20 Rare copy (unseated with 4/4 passive parity) + 4 Level-1 Rare copies in bag,
  // merge at Sacrificial Font -> preserves 4/4 passive nodes on the Legendary result AND arms L20 glow!
  assert(w.unlearnSkill(sid), 'unseat Level 20 skill into bag for Font merge');
  const unseated = w.meta.items.find(it => it.gem && 'skillId' in it.gem && it.gem.skillId === sid)!;
  assert(unseated && unseated.gem && 'skillId' in unseated.gem);
  unseated.gem.rarity = 'rare';
  w.fonts = [{ pos: { ...w.player.pos }, tier: w.player.tier }];
  for (let i = 0; i < 4; i++) assert(autoPlace(w.meta.items, makeSkillGemItem(makeSkillGem(inst.def, 1, 'rare'))));
  assert(w.fontMergeSkill(sid, 'rare'), '5 Rares merge into Legendary at the Font');
  assert(w.account.memorySecondary.has(memoryKey('skill', sid)), 'Font merge records Legendary Awakening receipt');
  assert.equal(w.memorySecondaryRefusal(sid), null, 'skill is now Awakened');
  assert.equal(w.vendorSkillRarityCeiling(sid), undefined, 'Brandt Rare cap lifts once Awakened');
  const forged = w.meta.items.find(it => it.gem && 'skillId' in it.gem && it.gem.skillId === sid && it.gem.rarity === 'legendary')!;
  assert(forged && forged.gem && 'skillId' in forged.gem);
  assert.equal(forged.gem.level, 20, 'forged Legendary retains Level 20');
  assert.equal(forged.gem.treeNodes?.length, 4, 'forged Legendary preserves all 4 passive-parity allocations');
  assert(w.learnSkill(forged.uid), 're-seat forged Level 20 Legendary onto rack');

  // Edge-case L20 glow: active ONLY because it just Awakened at L20 with 0 free points; clears permanently on first open.
  assert(w.skillTreeFirstOpenGlow(w.localSeat, sid), 'L20 newly-Awakened 0-free-point skill glows after Font merge & re-seat');
  assert(w.hasSkillTreeFirstOpenGlow(w.localSeat));
  assert(w.clearSkillTreeFirstOpenGlow(sid), 'opening the tree clears the glow permanently');
  assert(!w.skillTreeFirstOpenGlow(w.localSeat, sid), 'glow stays gone after first open');
  assert(!w.hasSkillTreeFirstOpenGlow(w.localSeat));
});

check('rarity-first curated Legendary pool honors Proven Arts, Preformed facets step down to Rare when empty', () => {
  const w = makeSimWorld('warrior', 0x71b1);
  w.account.memoryProven.clear(); w.account.memorySecondary.clear();
  // With 0 Proven Arts, rollSkillGem never returns Legendary (steps down to Rare).
  for (let i = 0; i < 120; i++) {
    const gem = w.rollSkillGem(undefined, 20);
    assert.notEqual(gem.rarity, 'legendary', 'unproven account cannot roll wild Legendary');
  }
  // Prove one Strength skill; Preformed INT facet has 0 Proven Arts -> steps down to Rare (never leaks STR).
  const strSkill = [...w.meta.knownSkills.values()].find(s => (s.def.requirements?.strength ?? 0) > 0)!;
  proveMemoryFromLevel(w.account, strSkill.def.id, 5);
  for (let s = 1; s <= 150; s++) {
    const unit = { d: 'crypt_lich', s };
    const pouch = makeMemoryItem('preformed', [unit]);
    w.meta.items.length = 0;
    assert(autoPlace(w.meta.items, pouch));
    const res = w.recallMemory(w.localSeat, pouch.uid, memoryGroupKey(unit), 'intelligence');
    assert(res && res.kind === 'skill');
    assert.notEqual(res.rarity, 'legendary', 'Preformed INT facet with 0 Proven INT Arts steps down to Rare');
  }
  // Curated Legendary hook returns exclusively Proven Arts.
  const picked = w.rollCuratedLegendarySkill([strSkill.def, ...Object.values(SKILLS).filter(s => !s.noDrop).slice(0, 10)], { next: () => 0.5 }, { seat: w.localSeat });
  assert.equal(picked?.id, strSkill.def.id, 'curated Legendary pool draws exclusively from Proven Arts');
});

check('Day-1 Foundational Arts, 32 Starting Inscriptions, single-run goals, and triad-matched recall unlocking', () => {
  assert.equal(DAY_ONE_FOUNDATIONAL_SKILLS.length, 11, '11 Day-1 Foundational Arts');
  assert.equal(INITIAL_UNLOCKED_SKILLS.length, 20, '20 total Day-1 Arts (9 class starters + 11 foundational)');
  assert.equal(STARTER_SUPPORTS.length, 32, '32 Day-1 Starting Inscriptions');
  assert(!STARTER_SUPPORTS.includes('spell_echo'), 'Twin Incantation (spell_echo) stays in Vault Banners rather than Day 1');
  assert(MEMORY_BANNERS.some(b => b.featured.some(r => r.kind === 'support' && r.id === 'spell_echo')), 'spell_echo is featured in Vault Banners');
  assert.equal(FOUNDATIONAL_ART_GOALS.length, 24, '24 Wayfarer Repertoire early-growth goals');
  assert.equal(ALL_FOUNDATIONAL_SKILL_IDS.length, 35, '35 total Foundational Arts excluded from paid Vault Discovery');

  assert.equal(classPrimaryTriad(CLASSES.find(c => c.id === 'warrior')!), 'strength');
  assert.equal(classPrimaryTriad(CLASSES.find(c => c.id === 'rogue')!), 'dexterity');
  assert.equal(classPrimaryTriad(CLASSES.find(c => c.id === 'magician')!), 'intelligence');

  const fresh = makeAccount();
  for (const sid of INITIAL_UNLOCKED_SKILLS) assert(fresh.unlockedSkills.has(sid), `fresh account seeds Day-1 Art ${sid}`);
  for (const supId of STARTER_SUPPORTS) assert(fresh.unlockedSupports.has(supId), `fresh account seeds Day-1 Inscription ${supId}`);

  // Every single Day-1 Art has >= 3 genuinely compatible Day-1 Starting Inscriptions from minute one.
  for (const sid of INITIAL_UNLOCKED_SKILLS) {
    const inst = makeSkillInstance(SKILLS[sid], 1, 3);
    const fits = STARTER_SUPPORTS.filter(supId => supportFitsInst(SUPPORTS[supId], inst));
    assert(fits.length >= 3, `Day-1 Art ${sid} has >= 3 compatible Starting Inscriptions (got ${fits.length})`);
  }

  // Paid Vault Discovery never offers any of the 35 Foundational Arts, even before their goals complete.
  const discPool = memoryUnlockCandidates(fresh, discovery);
  for (const sid of ALL_FOUNDATIONAL_SKILL_IDS) {
    assert(!discPool.some(c => c.kind === 'skill' && c.id === sid), `Foundational Art ${sid} excluded from paid Vault Discovery`);
  }

  // Foundational Arts still participate normally in Awakening once Proven + Legendary obtained after Odyssey 2.
  graduate(fresh);
  proveMemoryFromLevel(fresh, 'gore_rend', 5);
  awakenMemoryFromFontMerge(fresh, 'gore_rend', 'legendary');
  assert(memorySecondaryOpen(fresh, 'skill', 'gore_rend', 'tree'), 'Foundational Arts awaken normally via Proven + Legendary convergence');

  // 1. Triad-matched Level 3 milestone (Sunder / Talon Rake / Spark):
  //    Reaching Level 3 on Warrior arms Sunder (STR) with zero extra Memory drops and zero HUD popups,
  //    leaving Talon Rake (DEX) and Spark (INT) unarmed, and never hijacking Rough Memory Inscription rolls!
  const w = makeSimWorld('warrior', 0x71b2);
  w.drops.length = 0;
  const noticesBefore = w.notices.length;
  w.player.level = 3;
  const runSummary = foundationalRepertoireSummary(w.account, w.runFoundationalLedger(w.localSeat));
  assert(runSummary.items.find(i => i.skillId === 'sunder')?.readyToRecall, 'Warrior L3 arms Sunder for recall');
  assert(!runSummary.items.find(i => i.skillId === 'talon_rake')?.readyToRecall, 'Warrior L3 does not arm Talon Rake');
  assert(!runSummary.items.find(i => i.skillId === 'spark')?.readyToRecall, 'Warrior L3 does not arm Spark');
  assert(!w.account.unlockedSkills.has('sunder'), 'Sunder is not unlocked until a matching Strength Memory is recalled');
  assert.equal(w.drops.length, 0, 'zero synthetic Memory items dropped onto the ground');
  assert.equal(w.notices.length, noticesBefore, 'zero HUD notices emitted');

  // Preformed Dexterity recall on L3 Warrior does NOT claim Sunder or Talon Rake.
  w.meta.items.length = 0;
  const dexPouch = w.stampAcquiredMemory(makeMemoryItem('preformed', [{ d: 'found', s: 101 }]));
  assert(autoPlace(w.meta.items, dexPouch));
  const dexRes = w.recallMemory(w.localSeat, dexPouch.uid, 'found', 'dexterity');
  assert(dexRes && dexRes.kind === 'skill' && dexRes.id !== 'sunder' && dexRes.id !== 'talon_rake');
  assert(!w.account.unlockedSkills.has('sunder'), 'Dexterity recall leaves Sunder armed');

  // Scan Rough Memory seeds: Inscription rolls (!wantSkill) and non-STR skill rolls are NEVER hijacked,
  // while the first Rough Memory seed whose skill cut hits Strength grants Sunder and unlocks it permanently!
  let sawSupportUnintercepted = false;
  let sawNonStrSkillUnintercepted = false;
  let claimedSunderViaRough = false;
  for (let seed = 1; seed <= 300 && !(sawSupportUnintercepted && sawNonStrSkillUnintercepted && claimedSunderViaRough); seed++) {
    // Peek in a clean level-1 control world to see what this seed naturally rolls.
    const ctrl = makeSimWorld('warrior', 0x71b3);
    ctrl.meta.items.length = 0;
    const cp = makeMemoryItem('rough', [{ d: 'found', s: seed }]);
    autoPlace(ctrl.meta.items, cp);
    const natural = ctrl.recallMemory(ctrl.localSeat, cp.uid, 'found')!;
    if (natural.kind === 'support' && !sawSupportUnintercepted) {
      w.meta.items.length = 0;
      const rp = w.stampAcquiredMemory(makeMemoryItem('rough', [{ d: 'found', s: seed }]));
      autoPlace(w.meta.items, rp);
      const got = w.recallMemory(w.localSeat, rp.uid, 'found')!;
      assert.equal(got.kind, 'support', 'Rough Memory Inscription roll is never hijacked by armed Art goal');
      assert(!w.account.unlockedSkills.has('sunder'), 'Inscription roll leaves Sunder armed for later');
      sawSupportUnintercepted = true;
    } else if (natural.kind === 'skill' && skillTriadOf(SKILLS[natural.id], 'strength') !== 'strength' && !sawNonStrSkillUnintercepted) {
      w.meta.items.length = 0;
      const rp = w.stampAcquiredMemory(makeMemoryItem('rough', [{ d: 'found', s: seed }]));
      autoPlace(w.meta.items, rp);
      const got = w.recallMemory(w.localSeat, rp.uid, 'found')!;
      assert.equal(got.id, natural.id, 'Rough Memory hitting another triad is not hijacked when only STR goal is armed');
      assert(!w.account.unlockedSkills.has('sunder'));
      sawNonStrSkillUnintercepted = true;
    } else if (natural.kind === 'skill' && skillTriadOf(SKILLS[natural.id], 'strength') === 'strength' && sawSupportUnintercepted && sawNonStrSkillUnintercepted && !claimedSunderViaRough) {
      w.meta.items.length = 0;
      const rp = w.stampAcquiredMemory(makeMemoryItem('rough', [{ d: 'found', s: seed }]));
      autoPlace(w.meta.items, rp);
      const got = w.recallMemory(w.localSeat, rp.uid, 'found')!;
      assert.equal(got.id, 'sunder', 'Rough Memory hitting Strength triad grants Sunder on first hit');
      assert(w.account.unlockedSkills.has('sunder') && w.account.explicitSkillUnlocks.has('sunder'), 'Sunder permanently unlocked into account pool upon recall');
      claimedSunderViaRough = true;
    }
  }
  assert(sawSupportUnintercepted && sawNonStrSkillUnintercepted && claimedSunderViaRough, 'exercised support, off-triad, and matching-triad Rough Memory paths');

  // Rogue L3 + Dexterity Preformed recall -> Talon Rake; Magician L3 + Intelligence Preformed recall -> Spark.
  const wRogue = makeSimWorld('rogue', 0x71b4);
  wRogue.player.level = 3;
  wRogue.meta.items.length = 0;
  const roguePouch = wRogue.stampAcquiredMemory(makeMemoryItem('preformed', [{ d: 'found', s: 11 }]));
  autoPlace(wRogue.meta.items, roguePouch);
  assert.equal(wRogue.recallMemory(wRogue.localSeat, roguePouch.uid, 'found', 'dexterity')?.id, 'talon_rake');
  assert(wRogue.account.unlockedSkills.has('talon_rake'));

  const wMag = makeSimWorld('magician', 0x71b5);
  wMag.player.level = 3;
  wMag.meta.items.length = 0;
  const magPouch = wMag.stampAcquiredMemory(makeMemoryItem('preformed', [{ d: 'found', s: 12 }]));
  autoPlace(wMag.meta.items, magPouch);
  assert.equal(wMag.recallMemory(wMag.localSeat, magPouch.uid, 'found', 'intelligence')?.id, 'spark');
  assert(wMag.account.unlockedSkills.has('spark'));

  // 2. Strictly independent single-run goals & death-before-recall edge case:
  //    Surviving 400 damage (iron_ward) or blocking 10/12 hits without recalling a Strength Memory,
  //    then dying / starting a new run, must NOT unlock Iron Ward or carry partial block progress over!
  const sharedAccount = w.account; // already owns sunder from above
  sharedAccount.ledger[deedKey('blocks')] = 500;
  sharedAccount.ledger[deedKey('survived_hit_damage')] = 9000;
  w.ledger[deedKey('blocks')] = 10; // partial (need 12)
  w.ledger[deedKey('survived_hit_damage')] = 400; // met in Run 1, but player dies before recalling!
  assert(foundationalRepertoireSummary(sharedAccount, w.runFoundationalLedger(w.localSeat)).items.find(i => i.skillId === 'iron_ward')?.readyToRecall);
  assert(!sharedAccount.unlockedSkills.has('iron_ward'), 'Iron Ward is not unlocked before recall even when 400 damage survived');

  // Simulate new run on the SAME persisted account (fresh World run ledger):
  const reloadedAccount = deserializeAccount(serializeAccount(sharedAccount))!;
  const wNextRun = makeSimWorld('warrior', 0x71b6);
  wNextRun.account.unlockedSkills = reloadedAccount.unlockedSkills;
  wNextRun.account.explicitSkillUnlocks = reloadedAccount.explicitSkillUnlocks;
  Object.assign(wNextRun.account.ledger, reloadedAccount.ledger);
  const nextRunSummary = foundationalRepertoireSummary(wNextRun.account, wNextRun.runFoundationalLedger(wNextRun.localSeat));
  assert.equal(nextRunSummary.items.find(i => i.skillId === 'defiant_bulwark')?.current, 0, 'blocks reset to 0 on next run despite lifetime account.ledger');
  assert.equal(nextRunSummary.items.find(i => i.skillId === 'iron_ward')?.current, 0, 'survived_hit_damage resets to 0 on next run');
  assert(!nextRunSummary.items.find(i => i.skillId === 'iron_ward')?.readyToRecall, 'unrecalled Iron Ward from prior dead run is no longer armed');

  wNextRun.meta.items.length = 0;
  const checkPouch = wNextRun.stampAcquiredMemory(makeMemoryItem('preformed', [{ d: 'found', s: 77 }]));
  autoPlace(wNextRun.meta.items, checkPouch);
  const uninhibited = wNextRun.recallMemory(wNextRun.localSeat, checkPouch.uid, 'found', 'strength')!;
  assert.notEqual(uninhibited.id, 'iron_ward', 'next run Strength recall does not grant unrecalled Iron Ward');
  assert(!wNextRun.account.unlockedSkills.has('iron_ward'));

  // Fulfilling 12 blocks in Run 2 and recalling a newly gained Strength Memory immediately grants & unlocks Defiant Bulwark!
  wNextRun.ledger[deedKey('blocks')] = 12;
  wNextRun.meta.items.length = 0;
  const claimPouch = wNextRun.stampAcquiredMemory(makeMemoryItem('preformed', [{ d: 'found', s: 88 }]));
  autoPlace(wNextRun.meta.items, claimPouch);
  const bulwark = wNextRun.recallMemory(wNextRun.localSeat, claimPouch.uid, 'found', 'strength')!;
  assert.equal(bulwark.id, 'defiant_bulwark', 'blocking 12 hits in this run + recalling newly gained Strength Memory grants Defiant Bulwark');
  assert(wNextRun.account.unlockedSkills.has('defiant_bulwark') && wNextRun.account.explicitSkillUnlocks.has('defiant_bulwark'));
});

check('non-retroactive Memory provenance: 15 pre-existing Rough Memories never grant Arrowfall, newly gained Bounty/drop Memories do, anti-laundering & save continuity', () => {
  // Find a Rough Memory seed that naturally rolls a Dexterity skill.
  let dexRoughSeed = -1;
  for (let s = 1; s <= 400; s++) {
    const ctrl = makeSimWorld('rogue', 0x71c0);
    ctrl.meta.items.length = 0;
    const p = makeMemoryItem('rough', [{ d: 'found', s }]);
    autoPlace(ctrl.meta.items, p);
    const out = ctrl.recallMemory(ctrl.localSeat, p.uid, 'found')!;
    if (out.kind === 'skill' && skillTriadOf(SKILLS[out.id], 'dexterity') === 'dexterity') {
      dexRoughSeed = s;
      break;
    }
  }
  assert(dexRoughSeed > 0, 'found deterministic Dexterity Rough Memory seed');

  // 1. Accumulate 15 Rough Memories in inventory BEFORE turning in a Bounty (`arrowfall`).
  const w = makeSimWorld('rogue', 0x71c1);
  w.meta.items.length = 0;
  const standingPouch = w.stampAcquiredMemory(makeMemoryItem('rough', [{ d: 'found', s: dexRoughSeed }]));
  assert(autoPlace(w.meta.items, standingPouch));
  for (let i = 1; i < 15; i++) {
    const incoming = w.stampAcquiredMemory(makeMemoryItem('rough', [{ d: 'found', s: dexRoughSeed }]));
    mergeMemory(standingPouch, incoming.mem!);
  }
  assert.equal(standingPouch.mem?.length, 15, '15 pre-existing Rough Memories accumulated in inventory');

  // Now fulfill Arrowfall by turning in 1 Bounty (`bounty_done = 1`).
  w.ledger['bounty_done'] = 1;
  assert(foundationalRepertoireSummary(w.account, w.runFoundationalLedger(w.localSeat)).items.find(i => i.skillId === 'arrowfall')?.readyToRecall);

  // Recall 5 of the 15 pre-existing Rough Memories: NONE may grant Arrowfall!
  for (let i = 0; i < 5; i++) {
    const res = w.recallMemory(w.localSeat, standingPouch.uid, 'found')!;
    assert.equal(res.kind, 'skill');
    assert.notEqual(res.id, 'arrowfall', `pre-existing Rough Memory #${i + 1} must NOT retroactively grant Arrowfall`);
    assert(!w.account.unlockedSkills.has('arrowfall'));
  }
  assert.equal(standingPouch.mem?.length, 10, '10 pre-existing Rough Memories remain in pouch');

  // 2. Anti-laundering: dropping the pre-existing pouch onto the ground and picking it back up
  //    preserves original `u.q` sequence numbers and still cannot retroactively grant Arrowfall!
  const originalSeqs = standingPouch.mem!.map(u => u.q);
  w.meta.items.splice(w.meta.items.indexOf(standingPouch), 1);
  w.drops.length = 0;
  w.dropGearAt(w.player.pos, standingPouch, w.localSeat.id);
  assert.equal(w.drops.length, 1 && w.drops[0].item.kind === 'gear' ? 1 : 0);
  const droppedBack = w.drops[0].item.kind === 'gear' ? w.drops[0].item.item : null;
  assert(droppedBack);
  assert.deepEqual(droppedBack.mem!.map(u => u.q), originalSeqs, 'discarding onto ground preserves original u.q');
  assert(autoPlace(w.meta.items, droppedBack));
  const afterPickupRecall = w.recallMemory(w.localSeat, droppedBack.uid, 'found')!;
  assert.notEqual(afterPickupRecall.id, 'arrowfall', 'discard-and-pickup cannot launder pre-existing Memories');
  assert(!w.account.unlockedSkills.has('arrowfall'));
  assert.equal(droppedBack.mem?.length, 9, '9 pre-existing Rough Memories remain');

  // 3. Gain 1 NEW Rough Memory AFTER the Bounty turn-in (merged onto the SAME pouch of 9 old units!).
  //    Recalling `'found'` consumes the newly gained post-fulfillment unit FIRST (no burning through
  //    the 9 old units!) and immediately grants & unlocks Arrowfall!
  const bountyEarnedRough = w.stampAcquiredMemory(makeMemoryItem('rough', [{ d: 'found', s: dexRoughSeed }]));
  mergeMemory(droppedBack, bountyEarnedRough.mem!);
  assert.equal(droppedBack.mem?.length, 10, 'new post-Bounty Rough Memory stacked onto 9 older Rough Memories');
  const earnedRes = w.recallMemory(w.localSeat, droppedBack.uid, 'found')!;
  assert.equal(earnedRes.id, 'arrowfall', 'newly gained Rough Memory grants Arrowfall without burning 9 older stacked units');
  assert(w.account.unlockedSkills.has('arrowfall') && w.account.explicitSkillUnlocks.has('arrowfall'), 'Arrowfall permanently unlocked');
  assert.equal(droppedBack.mem?.length, 9, 'the 9 remaining units are still the pre-existing older units');

  // Fulfill a second Dexterity goal (`barrage`: 40 projectile hits) — those 9 older units STILL cannot claim it!
  w.ledger[deedKey('projectile_hits')] = 40;
  const postBarrageOld = w.recallMemory(w.localSeat, droppedBack.uid, 'found')!;
  assert.notEqual(postBarrageOld.id, 'barrage', 'remaining pre-existing units cannot retroactively claim later Barrage goal either');
  assert(!w.account.unlockedSkills.has('barrage'));

  // 4. Killing blow that fulfills a `killHandlers` goal (`crowned_killed` -> `heave`) stamps the kill's
  //    own dropped Memory as eligible (`u.q >= seqAtKillStart`) while pre-kill Memories stay ineligible!
  const wKill = makeSimWorld('warrior', 0x71c2);
  wKill.meta.items.length = 0;
  const preKillMem = wKill.stampAcquiredMemory(makeMemoryItem('preformed', [{ d: 'found', s: 55 }]));
  assert(autoPlace(wKill.meta.items, preKillMem));
  wKill.drops.length = 0;
  const crowned = wKill.createMonster('zombie', 2, 'enemy');
  crowned.rarity = 'crowned';
  crowned.pos = { ...wKill.player.pos };
  wKill.actors.push(crowned);
  wKill.kill(crowned, false, wKill.player);
  assert((wKill.ledger['crowned_killed'] ?? 0) >= 1, 'Crowned kill bumped crowned_killed');
  const killMemDrops = wKill.drops.filter(d => d.item.kind === 'gear' && d.item.item.mem);
  assert(killMemDrops.length >= 1, 'Crowned elite spill dropped at least 1 Memory on the kill');
  // Pre-kill Memory in bag cannot claim Heave:
  const preKillRes = wKill.recallMemory(wKill.localSeat, preKillMem.uid, 'found', 'strength')!;
  assert.notEqual(preKillRes.id, 'heave', 'pre-kill Memory cannot retroactively claim Heave');
  assert(!wKill.account.unlockedSkills.has('heave'));
  // But a Memory dropped BY that Crowned kill (forced to preformed for deterministic Strength recall check, keeping its stamped `q`) DOES claim Heave!
  const droppedKillMem = killMemDrops[0].item.kind === 'gear' ? killMemDrops[0].item.item : null;
  assert(droppedKillMem && (droppedKillMem.mem![0].q ?? 0) >= (wKill.foundationalArmedAt['foundational_heave'] ?? Infinity),
    'Memory dropped by the completing Crowned kill has q >= armedAt for Heave');
  const killClaimPouch = makeMemoryItem('preformed', [{ ...droppedKillMem.mem![0] }]);
  assert(autoPlace(wKill.meta.items, killClaimPouch));
  assert.equal(wKill.recallMemory(wKill.localSeat, killClaimPouch.uid, memoryGroupKey(killClaimPouch.mem![0]), 'strength')?.id, 'heave');
  assert(wKill.account.unlockedSkills.has('heave'));

  // 5. Mid-run Save & Resume continuity (`serializeCharacter` / `applySavedCharacter`) + legacy save normalization:
  const wSave = makeSimWorld('magician', 0x71c3);
  wSave.meta.items.length = 0;
  const oldMagMem = wSave.stampAcquiredMemory(makeMemoryItem('preformed', [{ d: 'found', s: 91 }]));
  assert(autoPlace(wSave.meta.items, oldMagMem));
  wSave.ledger[deedKey('fire_hits')] = 35; // arms pyre_nova AFTER oldMagMem was acquired
  const savedChar = JSON.parse(JSON.stringify(serializeCharacter(wSave)));
  const wResumed = makeSimWorld('magician', 0x71c4);
  wResumed.account.unlockedSkills = wSave.account.unlockedSkills;
  wResumed.account.explicitSkillUnlocks = wSave.account.explicitSkillUnlocks;
  assert(applySavedCharacter(wResumed, savedChar), 'saved character resumes cleanly');
  const resumedOldPouch = wResumed.meta.items.find(i => i.mem)!;
  const resumedOldRes = wResumed.recallMemory(wResumed.localSeat, resumedOldPouch.uid, 'found', 'intelligence')!;
  assert.notEqual(resumedOldRes.id, 'pyre_nova', 'after save/reload, pre-goal Memory still cannot retroactively claim Pyre Nova');
  assert(!wResumed.account.unlockedSkills.has('pyre_nova'));
  const postReloadNewPouch = wResumed.stampAcquiredMemory(makeMemoryItem('preformed', [{ d: 'found', s: 92 }]));
  assert(autoPlace(wResumed.meta.items, postReloadNewPouch));
  assert.equal(wResumed.recallMemory(wResumed.localSeat, postReloadNewPouch.uid, 'found', 'intelligence')?.id, 'pyre_nova',
    'newly gained Memory after reload claims Pyre Nova');

  // Legacy save with missing `foundationalSeq` and `u.q === undefined` keeps byte-faithful units (`u.q ?? 0 === 0`):
  const legacySave = JSON.parse(JSON.stringify(serializeCharacter(makeSimWorld('magician', 0x71c5))));
  delete legacySave.foundationalSeq;
  delete legacySave.foundationalArmedAt;
  legacySave.items = [makeMemoryItem('preformed', [{ d: 'found', s: 93 }])]; // u.q is undefined
  const wLegacy = makeSimWorld('magician', 0x71c6);
  assert(applySavedCharacter(wLegacy, legacySave));
  const legacyPouch = wLegacy.meta.items.find(i => i.mem)!;
  assert.equal(legacyPouch.mem![0].q, undefined, 'legacy saved Memory unit stays byte-faithful on load');
  wLegacy.ledger[deedKey('cold_hits')] = 25; // arms frost_storm after load (armedAt >= 1 > 0)
  assert.notEqual(wLegacy.recallMemory(wLegacy.localSeat, legacyPouch.uid, 'found', 'intelligence')?.id, 'frost_storm',
    'legacy saved Memory (u.q ?? 0 === 0) cannot retroactively claim post-load goal');

  // 6. Dynamic `FOUNDATIONAL_ARTS_CFG.levelMilestone` dial (`3 -> 5` and back):
  const prevMilestone = FOUNDATIONAL_ARTS_CFG.levelMilestone;
  try {
    FOUNDATIONAL_ARTS_CFG.levelMilestone = 5;
    const wDial = makeSimWorld('warrior', 0x71c7);
    wDial.player.level = 3;
    const sumAt3 = foundationalRepertoireSummary(wDial.account, wDial.runFoundationalLedger(wDial.localSeat));
    const sunderAt3 = sumAt3.items.find(i => i.skillId === 'sunder')!;
    assert.equal(sunderAt3.readyToRecall, false, 'with levelMilestone = 5, Level 3 is not yet ready');
    assert.equal(sunderAt3.progressText, '3 / 5');
    assert.match(sunderAt3.def.summary, /Reach level 5/);
    wDial.player.level = 5;
    const sumAt5 = foundationalRepertoireSummary(wDial.account, wDial.runFoundationalLedger(wDial.localSeat));
    assert.equal(sumAt5.items.find(i => i.skillId === 'sunder')?.readyToRecall, true, 'Level 5 arms Sunder when levelMilestone = 5');
    const p5 = wDial.stampAcquiredMemory(makeMemoryItem('preformed', [{ d: 'found', s: 99 }]));
    assert(autoPlace(wDial.meta.items, p5));
    assert.equal(wDial.recallMemory(wDial.localSeat, p5.uid, 'found', 'strength')?.id, 'sunder');
  } finally {
    FOUNDATIONAL_ARTS_CFG.levelMilestone = prevMilestone;
  }
});

console.log(`\n${passed} memory progression checks passed.`);
