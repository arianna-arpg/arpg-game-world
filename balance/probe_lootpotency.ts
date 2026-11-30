// ---------------------------------------------------------------------------
// PROBE — CONTENT-DRIVEN LOOT POTENCY, ILVL BOUNDS & EVENT ESCALATION LAWS:
//   A. Zero Gear/Passive Magic-Find Constitution (affixes, relics, uniques,
//      vestiges, epitaphs, passives + validator guard)
//   B. Zero-Drift Baseline Identity (`potency = 0`)
//   C. Modest Rarity-Class Spread + Pinnacle White/Blue Preservation
//      (spreads open-world drops across White/Magic/Rare while keeping Whites
//      & Blues plentiful and wild Uniques scarce so Bounties stay enticing)
//   D. Item-Level (`ilvl`) Ceiling & Sliding Lower Bound
//      (Lv1 enemies never drop pinnacle T1/EX/T0 even at obscene potency;
//      high-ilvl drops prune starter T4/T5 chaff while preserving a 3+ tier band)
//   E. Universal Within-Rarity Excellence + Relaxed "Strike Gold" Floor
//   F. Live Scaling Encounters (Fractures, Breaches, Altars, Quickenings) +
//      Dormant End-Game Peril Module Isolation
//
// Run: npx.cmd tsx balance/probe_lootpotency.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { mulberry32, seedGlobalRandom } from '../src/sim/rng';
import { vec } from '../src/core/math';
import { ITEM_AFFIXES, ITEM_AFFIX_LIST, RELIC_AFFIXES } from '../src/data/itemaffixes';
import { UNIQUE_LIST } from '../src/data/uniques';
import { RELIC_UNIQUES } from '../src/data/uniques/relics';
import { VESTIGE_LIST, EPITAPH_LIST } from '../src/data/vestiges';
import { PASSIVE_NODES } from '../src/data/passives';
import { CHOICE_GROUPS } from '../src/data/passiveChoices';
import { ALTARS } from '../src/data/shrines';
import {
  ITEM_CFG, baseBonusFor, formatModLine, isForbiddenGearLootStat, type ItemRarity,
} from '../src/engine/items';
import {
  affixLineValue, describeItem, eligibleTiers, forgeItem, isKnownItemStat, rebuildItem, rollItem,
} from '../src/engine/itemgen';
import { rollRerolledAffix } from '../src/engine/crafting';
import { uniqueDefinitionLines } from '../src/engine/itemchoices';
import { resolveLootTable } from '../src/engine/loot';
import { PERIL_SPECS, perilEnemyMods } from '../src/engine/peril';
import { makeAccount, serializeAccount } from '../src/meta/account';
import { mechanicKeys, mechanicTopic } from '../src/meta/mechanics';
import { buildManifest } from '../src/packages/manifest';
import { zoneInfoFor } from '../src/world/zoneInfo';
import { QuickeningField } from '../src/packages/overlays/quickening';

bootSimEngine();
seedGlobalRandom(0x1007ca2e);

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (ok) passed++;
  else failed++;
}

// ======================================= RIG A — NO-MAGIC-FIND CONSTITUTION
{
  const violations: string[] = [];
  for (const a of [...ITEM_AFFIX_LIST, ...RELIC_AFFIXES]) {
    for (const l of a.lines) if (isForbiddenGearLootStat(l.stat)) violations.push(`affix:${a.id}:${l.stat}`);
  }
  for (const u of [...UNIQUE_LIST, ...RELIC_UNIQUES]) {
    for (const l of uniqueDefinitionLines(u)) if (isForbiddenGearLootStat(l.stat)) violations.push(`unique:${u.id}:${l.stat}`);
  }
  for (const v of VESTIGE_LIST) {
    for (const lines of Object.values(v.effects)) {
      for (const l of lines ?? []) if (isForbiddenGearLootStat(l.stat)) violations.push(`vestige:${v.id}:${l.stat}`);
    }
  }
  for (const e of EPITAPH_LIST) {
    for (const l of e.effects) if (isForbiddenGearLootStat(l.stat)) violations.push(`epitaph:${e.id}:${l.stat}`);
  }
  const passiveOptions = Object.values(CHOICE_GROUPS).flatMap(g => g.options);
  for (const n of [...Object.values(PASSIVE_NODES), ...passiveOptions]) {
    for (const m of n.mods ?? []) if (isForbiddenGearLootStat(m.stat)) violations.push(`passive:${n.id}:${m.stat}`);
  }
  check('A1 zero player-worn Item Rarity / Item Quantity stats across affixes, relics, uniques, vestiges, epitaphs & passives',
    violations.length === 0, violations.join(', '));

  const forbiddenSamples = ['itemRarity', 'itemQuantity', 'magicFind', 'dropRarity', 'dropQuantity', 'lootPotency', 'lootBounty', 'goldFind'];
  check('A2 isForbiddenGearLootStat & isKnownItemStat bar all gear MF stat names',
    forbiddenSamples.every(s => isForbiddenGearLootStat(s) && !isKnownItemStat(s)));
}

// ======================================= RIG B — ZERO-DRIFT BASELINE IDENTITY
{
  const rA = mulberry32(0x4411);
  const rB = mulberry32(0x4411);
  let identical = true;
  for (let i = 0; i < 120; i++) {
    const a = rollItem({ ilvl: 28, rng: rA })!;
    const b = rollItem({ ilvl: 28, potency: 0, rng: rB })!;
    if (JSON.stringify({ ...a, uid: 0 }) !== JSON.stringify({ ...b, uid: 0 })) {
      identical = false;
      break;
    }
  }
  check('B1 potency=0 is 100% stream- and byte-identical to omitted potency', identical);
}

// ======================================= RIG C — MODEST RARITY SPREAD & PINNACLE WHITES/BLUES
{
  const sampleShares = (potency: number): Record<ItemRarity, number> => {
    const rng = mulberry32(0x99aa00 + Math.round(potency * 100));
    const counts: Record<ItemRarity, number> = { common: 0, magic: 0, rare: 0, unique: 0 };
    const N = 4000;
    for (let i = 0; i < N; i++) {
      // Constrain to chest_armor (minRarity common) to isolate pure rarity-class weighting
      const it = rollItem({ ilvl: 30, baseId: 'chest_armor', potency, rng })!;
      counts[it.rarity]++;
    }
    return {
      common: counts.common / N,
      magic: counts.magic / N,
      rare: counts.rare / N,
      unique: counts.unique / N,
    };
  };
  const s0 = sampleShares(0);
  const s25 = sampleShares(2.5);
  check('C1 Content Potency modestly spreads open-world drops across White/Magic/Rare while keeping Whites & Blues plentiful and Uniques scarce',
    s25.common < s0.common - 0.08 && s25.common > 0.34
    && s25.magic > s0.magic && s25.magic > 0.34
    && s25.rare > s0.rare + 0.06 && s25.rare < 0.30
    && s25.unique < 0.015,
    `p0=(W:${(s0.common * 100).toFixed(1)}% B:${(s0.magic * 100).toFixed(1)}% R:${(s0.rare * 100).toFixed(1)}% U:${(s0.unique * 100).toFixed(2)}%) -> p2.5=(W:${(s25.common * 100).toFixed(1)}% B:${(s25.magic * 100).toFixed(1)}% R:${(s25.rare * 100).toFixed(1)}% U:${(s25.unique * 100).toFixed(2)}%)`);

  // Pinnacle tables still drop Superior Commons and Exquisite Magics!
  const rng = mulberry32(0xc209ed);
  let sawCommon = 0, sawSuperiorCommon = 0, sawMagic = 0, sawRare = 0, sawUnique = 0;
  for (let i = 0; i < 1200; i++) {
    for (const res of resolveLootTable('primeval_spoil', { ilvl: 35, potency: 1.5, rng })) {
      if (res.kind !== 'item') continue;
      if (res.item.rarity === 'common') {
        sawCommon++;
        if (res.item.superior !== undefined) sawSuperiorCommon++;
      } else if (res.item.rarity === 'magic') sawMagic++;
      else if (res.item.rarity === 'rare') sawRare++;
      else if (res.item.rarity === 'unique') sawUnique++;
    }
  }
  check('C2 Sovereign primeval_spoil drops Superior Whites & Blues alongside Rares & Uniques',
    sawCommon > 40 && sawSuperiorCommon > 20 && sawMagic > 120 && sawRare > 120 && sawUnique > 40,
    `common=${sawCommon} (sup=${sawSuperiorCommon}) magic=${sawMagic} rare=${sawRare} unique=${sawUnique}`);
}

// ======================================= RIG D — ILVL CEILING & SLIDING LOWER BOUND
{
  // 1. Level 1 Ceiling: even at obscene potency=50, an ilvl=1 enemy NEVER drops pinnacle T1, EX, or Exalted T0!
  const rngLv1 = mulberry32(0x1e7e11);
  let lv1CeilingBreach = 0;
  let lv1Exalted = 0;
  for (let i = 0; i < 1200; i++) {
    const rIt = rollItem({ ilvl: 1, baseId: 'chest_armor', rarity: 'rare', potency: 50, rng: rngLv1 })!;
    if (rIt.affixes.some(a => a.exalted)) lv1Exalted++;
    for (const a of rIt.affixes) {
      const tDef = ITEM_AFFIXES[a.id].tiers[a.tier];
      if (tDef.ilvl > 1) lv1CeilingBreach++;
    }
    const mIt = rollItem({ ilvl: 1, baseId: 'chest_armor', rarity: 'magic', potency: 50, rng: rngLv1 })!;
    for (const a of mIt.affixes) {
      const def = ITEM_AFFIXES[a.id];
      const tDef = def.tiers[a.tier];
      const isExquisiteAboveT1 = tDef.magicOnly && def.tiers.some(t => !t.magicOnly);
      if (isExquisiteAboveT1 || tDef.ilvl > 1 + ITEM_CFG.magic.overroll.maxIlvlSpan) lv1CeilingBreach++;
    }
  }
  check('D1 ilvl=1 ceiling holds strictly even at obscene potency=50 (zero T1 pinnacle, EX, or Exalted T0 leaks)',
    lv1CeilingBreach === 0 && lv1Exalted === 0,
    `breaches=${lv1CeilingBreach}, exalted=${lv1Exalted}`);

  // 2. Sliding Lower Bound: on 'life' (6 normal tiers: ilvl 17,14,11,7,4,1), ilvl=25 prunes starter
  //    chaff (7,4,1) while keeping at least 3 normal tiers ([17,14,11]) so potency has a clean band.
  const lifeDef = ITEM_AFFIXES.life;
  const eligLv1 = eligibleTiers(lifeDef, 1, 'rare');
  const eligLv9 = eligibleTiers(lifeDef, 9, 'rare');
  const eligLv25 = eligibleTiers(lifeDef, 25, 'rare');
  check('D2 ilvl acts as both ceiling and sliding lower bound on affix tiers',
    eligLv1.length === 1 && eligLv1[0].def.ilvl === 1
    && eligLv9.every(t => t.def.ilvl <= 9) && eligLv9[eligLv9.length - 1].def.ilvl === 1
    && eligLv25.length === 3 && eligLv25[0].def.ilvl === 17 && eligLv25.every(t => t.def.ilvl >= 11),
    `lv1=[${eligLv1.map(t => t.def.ilvl)}] lv9=[${eligLv9.map(t => t.def.ilvl)}] lv25=[${eligLv25.map(t => t.def.ilvl)}]`);

  // 3. Mid-level (ilvl=9) potency shifts weight toward the ilvl=9 ceiling (T3) without unlocking T1/T2
  const measureMidCeiling = (potency: number) => {
    const rng = mulberry32(0x9090 + Math.round(potency * 10));
    let tot = 0, ceilingHits = 0, illegalAbove = 0;
    for (let i = 0; i < 1000; i++) {
      const it = rollItem({ ilvl: 9, baseId: 'chest_armor', rarity: 'rare', potency, rng })!;
      for (const a of it.affixes) {
        const def = ITEM_AFFIXES[a.id];
        const elig = eligibleTiers(def, 9, 'rare');
        tot++;
        if (a.tier === elig[0].index) ceilingHits++;
        if (def.tiers[a.tier].ilvl > 9) illegalAbove++;
      }
    }
    return { ceilingShare: ceilingHits / Math.max(1, tot), illegalAbove };
  };
  const mid0 = measureMidCeiling(0);
  const mid3 = measureMidCeiling(3.0);
  check('D3 mid-level (ilvl=9) Potency shifts affix weights toward the ilvl=9 ceiling while respecting the cap',
    mid0.illegalAbove === 0 && mid3.illegalAbove === 0 && mid3.ceilingShare > mid0.ceilingShare * 1.45,
    `ceilingShare ${(mid0.ceilingShare * 100).toFixed(1)}%->${(mid3.ceilingShare * 100).toFixed(1)}%`);
}

// ======================================= RIG E — UNIVERSAL EXCELLENCE & RELAXED FLOOR
{
  const measureCommons = (potency: number) => {
    const rng = mulberry32(0x1111 + Math.round(potency * 10));
    const N = 1500;
    let sup = 0, bonusSum = 0, threeSock = 0;
    for (let i = 0; i < N; i++) {
      const it = rollItem({ ilvl: 35, baseId: 'chest_armor', rarity: 'common', potency, rng })!;
      if (it.superior !== undefined) sup++;
      bonusSum += baseBonusFor(it);
      if ((it.sockets?.length ?? 0) === 3) threeSock++;
    }
    return { supRate: sup / N, meanBonus: bonusSum / N, threeSockRate: threeSock / N };
  };
  const cLow = measureCommons(0);
  const cHigh = measureCommons(2.5);
  check('E1 Common bases: high Potency boosts Superior rate, defense bonus & 3-socket Epitaph bases',
    cHigh.supRate > cLow.supRate * 2.2
    && cHigh.meanBonus > cLow.meanBonus * 1.45
    && cHigh.threeSockRate > cLow.threeSockRate * 2.0,
    `sup ${(cLow.supRate * 100).toFixed(1)}%->${(cHigh.supRate * 100).toFixed(1)}%, 3sock ${(cLow.threeSockRate * 100).toFixed(1)}%->${(cHigh.threeSockRate * 100).toFixed(1)}%`);

  const measureMagics = (potency: number) => {
    const rng = mulberry32(0x2222 + Math.round(potency * 10));
    const N = 1500;
    let totalAffixes = 0, exqCount = 0, topCount = 0, twoLine = 0;
    for (let i = 0; i < N; i++) {
      const it = rollItem({ ilvl: 35, baseId: 'boots_evasion', rarity: 'magic', potency, rng })!;
      if (it.affixes.length === 2) twoLine++;
      for (const a of it.affixes) {
        totalAffixes++;
        const def = ITEM_AFFIXES[a.id];
        if (def.tiers[a.tier]?.magicOnly) exqCount++;
        const firstNormal = def.tiers.findIndex(t => !t.magicOnly);
        if (def.tiers[a.tier]?.magicOnly || a.tier === firstNormal) topCount++;
      }
    }
    return {
      exqShare: exqCount / Math.max(1, totalAffixes),
      topShare: topCount / Math.max(1, totalAffixes),
      twoLineRate: twoLine / N,
    };
  };
  const mLow = measureMagics(0);
  const mHigh = measureMagics(2.5);
  check('E2 Magic items: high Potency boosts Exquisite (EX) share, top-tier concentration & 2-affix blues',
    mHigh.exqShare > mLow.exqShare * 1.5
    && mHigh.topShare > mLow.topShare * 1.25
    && mHigh.twoLineRate > mLow.twoLineRate * 1.5 && mHigh.twoLineRate < 0.65,
    `EX ${(mLow.exqShare * 100).toFixed(1)}%->${(mHigh.exqShare * 100).toFixed(1)}%, top ${(mLow.topShare * 100).toFixed(1)}%->${(mHigh.topShare * 100).toFixed(1)}%, 2line ${(mLow.twoLineRate * 100).toFixed(1)}%->${(mHigh.twoLineRate * 100).toFixed(1)}%`);

  const measureRares = (potency: number) => {
    const rng = mulberry32(0x3333 + Math.round(potency * 10));
    const N = 1500;
    let totalAffixes = 0, t1Count = 0, rollSum = 0, rollN = 0, fivePlus = 0, exaltedItems = 0;
    for (let i = 0; i < N; i++) {
      const it = rollItem({ ilvl: 35, baseId: 'chest_es', rarity: 'rare', potency, rng })!;
      if (it.affixes.length >= 5) fivePlus++;
      if (it.affixes.some(a => a.exalted)) exaltedItems++;
      for (const a of it.affixes) {
        totalAffixes++;
        const def = ITEM_AFFIXES[a.id];
        const firstNormal = def.tiers.findIndex(t => !t.magicOnly);
        if (a.tier === firstNormal) t1Count++;
        for (const r of a.rolls) { rollSum += r; rollN++; }
      }
    }
    return {
      t1Share: t1Count / Math.max(1, totalAffixes),
      meanRoll: rollSum / Math.max(1, rollN),
      fivePlusRate: fivePlus / N,
      exaltRate: exaltedItems / N,
    };
  };
  const rLow = measureRares(0);
  const rHigh = measureRares(2.5);
  check('E3 Rare items: high Potency compresses tiers toward T1, lifts roll quality, adds 5-6 line Rares & Exalted T0s',
    rHigh.t1Share > rLow.t1Share * 1.35
    && rHigh.meanRoll > rLow.meanRoll + 0.14
    && rHigh.fivePlusRate > rLow.fivePlusRate * 1.5
    && rHigh.exaltRate > rLow.exaltRate * 2.0,
    `T1 ${(rLow.t1Share * 100).toFixed(1)}%->${(rHigh.t1Share * 100).toFixed(1)}%, roll ${rLow.meanRoll.toFixed(2)}->${rHigh.meanRoll.toFixed(2)}, T0 ${(rLow.exaltRate * 100).toFixed(1)}%->${(rHigh.exaltRate * 100).toFixed(1)}%`);

  // Relaxed potency=0 "strike gold" guarantee
  const rng = mulberry32(0xca1b77);
  let sup3SockWhite = false, exqTwoLineBlue = false, exaltedRare = false, nearPerfectUnique = false;
  for (let i = 0; i < 2500; i++) {
    const wIt = rollItem({ ilvl: 35, baseId: 'chest_armor', rarity: 'common', potency: 0, rng })!;
    if (wIt.superior !== undefined && baseBonusFor(wIt) >= 0.22 && (wIt.sockets?.length ?? 0) === 3) sup3SockWhite = true;
    const mIt = rollItem({ ilvl: 35, baseId: 'boots_evasion', rarity: 'magic', potency: 0, rng })!;
    if (mIt.affixes.length === 2 && mIt.affixes.some(a => ITEM_AFFIXES[a.id].tiers[a.tier]?.magicOnly)) exqTwoLineBlue = true;
    const rIt = rollItem({ ilvl: 35, baseId: 'helmet_es', rarity: 'rare', potency: 0, rng })!;
    if (rIt.affixes.some(a => a.exalted)) exaltedRare = true;
    const uIt = rollItem({ ilvl: 35, uniqueId: 'exsanguine_shroud', potency: 0, rng })!;
    if ((uIt.uniqueRolls?.[0] ?? 0) >= 0.95) nearPerfectUnique = true;
    if (sup3SockWhite && exqTwoLineBlue && exaltedRare && nearPerfectUnique) break;
  }
  check('E4 relaxed potency=0 farming still permits 3-socket Superior Whites, 2-line EX Blues, Exalted T0 Rares & 95%+ Uniques',
    sup3SockWhite && exqTwoLineBlue && exaltedRare && nearPerfectUnique);
}

// ======================================= RIG F — LIVE FRACTURES/EVENTS & DORMANT PERIL
{
  const acc = makeAccount();
  const savedAcc = serializeAccount(acc);
  const man = buildManifest(acc, 12345);
  check('F1 Content Peril module stands self-contained & completely detached from active World/saves/manifests',
    PERIL_SPECS.length === 6
    && perilEnemyMods(0).length === 0
    && perilEnemyMods(3).length > 0
    && !('perilTier' in savedAcc) && !('peril' in man));

  const w = makeSimWorld('warrior', 0x5afe77);
  w.loadZone('crossroads');
  w.visited.add('crossroads');

  // Compare a normal Rare mob vs. a Fracture Rare mob escalating across chasms & diverts -> Capstone Rift
  const plainRare = w.createMonster('zombie', 15, 'enemy');
  plainRare.rarity = 'rare';
  plainRare.pos = vec(200, 200);

  const fracRare = w.createMonster('zombie', 15, 'enemy');
  fracRare.rarity = 'rare';
  fracRare.tag = 'fracture_foe';
  fracRare.pos = vec(220, 200);

  (w as unknown as { fractureRun: Record<string, unknown> | null }).fractureRun = {
    chasmsSealed: 0,
    longerTimer: false,
  };
  const pPlainRare = w.contentLootProfile(plainRare).potency;
  const pFracStart = w.contentLootProfile(fracRare).potency;

  (w as unknown as { fractureRun: Record<string, unknown> | null }).fractureRun = {
    chasmsSealed: 2,
    longerTimer: true,
  };
  const pFracDiverted = w.contentLootProfile(fracRare).potency;

  (w as unknown as { fractureRun: Record<string, unknown> | null }).fractureRun = null;
  (w as unknown as { fractureRealmContext: Record<string, unknown> | null }).fractureRealmContext = {
    variant: 'abyssal', faction: 'abyssal', color: '#8a4ae0', rewardMul: 3.0,
  };
  const riftBoss = w.createMonster('zombie', 18, 'enemy');
  riftBoss.rarity = 'crowned';
  riftBoss.tag = 'fracture_boss';
  const pFracRift = w.contentLootProfile(riftBoss).potency;
  (w as unknown as { fractureRealmContext: Record<string, unknown> | null }).fractureRealmContext = null;

  check('F2 Fracture opt-in content scales Roll Potency above ordinary Rare mobs as chasms, diverts & Capstone Rifts escalate',
    pFracStart > pPlainRare + 0.40
    && pFracDiverted > pFracStart + 0.55
    && pFracRift > pFracDiverted + 1.50,
    `plainRare=${pPlainRare.toFixed(2)} -> fracChasm0=${pFracStart.toFixed(2)} -> fracDiverted=${pFracDiverted.toFixed(2)} -> fracRiftBoss=${pFracRift.toFixed(2)}`);

  // Breach encounter + Altar + Quickening composition
  w.devForceBreachField(true, 'fracture');
  const enc = w.encountersView()[0];
  const breachMob = w.createMonster('zombie', 15, 'enemy');
  breachMob.pos = vec(enc.pos.x, enc.pos.y);
  const pBreachMob = w.contentLootProfile(breachMob).potency;

  const gilded = ALTARS.find(a => a.id === 'gilded_altar')!;
  w.altars.push({ pos: vec(enc.pos.x, enc.pos.y), def: gilded, affected: new Set() });
  const pBreachAltar = w.contentLootProfile(breachMob).potency;

  const qk = w.sim.overlayFor<QuickeningField>('quickening', w.zone.dimension);
  if (qk) qk.devIgnite({ byId: w.zoneMap } as never, 'crossroads');
  const pQuickened = w.contentLootProfile(breachMob).potency;

  check('F3 Open Breach encounters, Risk-Reward Altars, and Quickening surges compose dynamically into Roll Potency',
    pBreachMob > 0.50
    && pBreachAltar > pBreachMob + 0.80
    && pQuickened > pBreachAltar + 0.70,
    `breach=${pBreachMob.toFixed(2)} -> +altar=${pBreachAltar.toFixed(2)} -> +quickening=${pQuickened.toFixed(2)}`);

  const mapRows = zoneInfoFor(w, 'crossroads');
  check('F4 World Map zoneInfoFor surfaces Rich Ground Roll Potency on Quickened combat zones without any Peril label',
    mapRows.some(r => r.kind === 'modifier' && r.label === 'Rich Ground' && (r.detail ?? '').includes('Roll Potency'))
    && !mapRows.some(r => r.label.includes('Crucible')));
}

// ======================================= RIG G — POLISH, ORACLE & REFERENCE CONTRACTS
{
  // G1: Oracle communion (rollRerolledAffix) honors the sliding ilvl [floor, ceiling] window
  const rng = mulberry32(0x0ac1e);
  const hiItem = forgeItem({ ilvl: 30, baseId: 'chest_armor', rarity: 'rare', affixes: [{ id: 'life' }], quality: 0.5 })!;
  const lifeDef = ITEM_AFFIXES.life;
  let oracleFloorBreach = 0;
  for (let i = 0; i < 300; i++) {
    const rr = rollRerolledAffix(lifeDef, hiItem, rng, (i % 5) * 0.25)!;
    if (lifeDef.tiers[rr.tier].ilvl < 11 || lifeDef.tiers[rr.tier].ilvl > 30 || !rr.locked) oracleFloorBreach++;
  }
  check('G1 Oracle communion (rollRerolledAffix) honors the sliding ilvl [floor, ceiling] window and locks the line',
    oracleFloorBreach === 0);

  // G2: Shared affixLineValue matches describeItem on Exalted T0 lines, and rebuildItem clones & sanitizes safely
  const exItem = forgeItem({
    ilvl: 35, baseId: 'chest_armor', rarity: 'rare',
    affixes: [{ id: 'life', tier: 1 }], exaltedSlot: 0, quality: 1.0,
  })!;
  const exAffix = exItem.affixes[0];
  const exTierDef = lifeDef.tiers[exAffix.tier];
  const sharedVal = affixLineValue(exAffix, exTierDef, lifeDef.lines[0], 0);
  const desc = describeItem(exItem);
  check('G2 shared affixLineValue agrees byte-for-byte with describeItem on Exalted T0 lines',
    desc.affix[0]?.tag === 'EXALT' && desc.affix[0]?.text === formatModLine(lifeDef.lines[0], sharedVal));

  const tampered = structuredClone(exItem);
  tampered.affixes[0].tier = 999;
  tampered.affixes.push({ id: 'armor_flat', tier: 1, rolls: [0.8], exalted: true, sealed: true });
  const rebuilt = rebuildItem(tampered)!;
  check('G3 rebuildItem deep-clones affixes without mutating input and sanitizes duplicate/conflicting exalted flags',
    tampered.affixes[0].tier === 999
    && rebuilt.affixes[0].tier === lifeDef.tiers.length - 1
    && rebuilt.affixes[0].rolls !== tampered.affixes[0].rolls
    && rebuilt.affixes.filter(a => a.exalted).length === 1
    && !rebuilt.affixes[1].exalted && rebuilt.affixes[1].sealed === true);

  // G4: Every registered mechanic key (all Pass-I/II procs, statuses, stats) resolves a titled, described topic
  const brokenTopics = mechanicKeys().filter(k => {
    const t = mechanicTopic(k);
    return !t || !t.title || !t.description;
  });
  check('G4 every registered stat, status, proc & rule resolves a complete Codex / tooltip MechanicTopic',
    brokenTopics.length === 0, brokenTopics.slice(0, 8).join(', '));
}

console.log(`\n=== LOOT POTENCY PROBE SUMMARY: ${passed} passed, ${failed} failed ===`);
if (failed > 0) process.exit(1);
