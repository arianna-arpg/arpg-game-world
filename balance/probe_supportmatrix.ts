// ---------------------------------------------------------------------------
// ONE-OFF PROBE — THE SUPPORT-MATRIX HARNESS itself (src/sim/compat.ts +
// src/sim/ledger.ts): the instrument that gates the skill × support no-op
// hunt, deterministically self-tested.
//
//   RIG A — the fit explainer agrees with the REAL socket gate across the
//           whole catalog (every pair; `agrees` is the drift tripwire).
//   RIG B — ablation-unit derivation laws over every support: coverage of
//           the payload partition, identity fields never maskable, masking
//           never mutates the original, solo variants carry exactly one unit.
//   RIG C — probe order + shard laws: deterministic, disjoint, union-total,
//           round-robin fairness.
//   RIG D — ledger laws on synthetic fixtures: defect distillation, the
//           ratchet (new/known/resolved/drift/unverified/out-of-scope),
//           reconcile idempotence + adjudication preservation, merge
//           conflicts, rig guards, validation lint.
//   RIG E — the LIVE pipeline: an identity-only gem reads INERT end to end
//           (the A/B oracle), a constructed live+dead gem yields the exact
//           per-unit verdicts (sole-carrier + dead) and a PARTIAL defect,
//           leech-at-dummy reads BLIND (never a false inert) at pair level
//           and 'blind in isolation' at unit level, verdicts are
//           byte-deterministic, and skip/pairs/resume bookkeeping holds.
//
// Run: npx tsx balance/probe_supportmatrix.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { applyBuild } from '../src/sim/builds';
import type { BuildSpec } from '../src/sim/types';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { MONSTERS } from '../src/data/monsters';
import { unreadPayloadRows } from '../src/data/graftReadSites';
import { LOW_MANA_FRAC, mod } from '../src/engine/stats';
import { skillDamageBands } from '../src/engine/damage';
import {
  SUPPORT_PAYLOAD_FIELDS, instanceMods, makeSkillInstance, mechanismHolds,
  skillContextTags, supportFitsInst,
} from '../src/engine/skills';
import type { SkillDef, SupportDef } from '../src/engine/skills';
import {
  BLINDNESS_RULES, KILL_RECENCY_CONDITIONS, chargeGaugeUnfed, costFunctionProc, supVictimStatusScope,
  RESIST_DUMMY_BY_TYPE, ablationUnits, classifyExpression, compatCensus, costFunctionSupport,
  deepProbePair, explainFit, explainPair, fieldReferenceId, hostExpressionCensus,
  hostDefOf, hostTreeNodes, makeProbeSession, pairKey, pairShapeFor, maskSupportUnit, probeKindFor, probeOrder,
  probePair, probePolicyFor, probeScenario, rackDummyFor, rangeRigFor, runCompatMatrix, shapeKey,
  soloSupportUnit,
  type CensusResult, type CensusRow, type HostExpressionBaseline, type PairDeepResult,
  type PairProbeResult, type PairVerdictKind, type UnitProbeResult,
} from '../src/sim/compat';
import {
  adjudicate, checkLedger, emptyLedger, expressionSignatureOf, ledgerToJson, mergeProbed,
  observedDefects, reconcileLedger, rigMismatches, rigSignatureOf, validateLedger,
  type SupportLedger,
} from '../src/sim/ledger';

let failed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};

bootSimEngine();

// === RIG A — the fit explainer vs the real gate, whole catalog ==============

{
  const census = compatCensus();
  let fitMismatch = 0, disagrees = 0;
  for (const row of census.rows) {
    const x = explainFit(hostDefOf(row.skillId)!, SUPPORTS[row.supportId], hostTreeNodes(row.skillId));
    if (x.fit !== row.fit) fitMismatch++;
    if (!x.agrees) disagrees++;
  }
  check(`A1 explainFit matches the census fit for all ${census.rows.length} pairs`, fitMismatch === 0, `${fitMismatch} mismatches`);
  check('A2 gate decomposition agrees with the engine everywhere (drift tripwire)', disagrees === 0, `${disagrees} disagreements`);
}

// === RIG B — ablation-unit laws over every support ==========================

{
  // Identity = the complement of the engine's OWN payload partition — no
  // duplicated list to drift (a new identity field like requiresMechanisms
  // joins here the moment the partition classifies it).
  const IDENTITY = new Set<string>();
  for (const sup of Object.values(SUPPORTS)) {
    for (const k of Object.keys(sup)) {
      if (k !== 'mods' && k !== 'perLevel' && !SUPPORT_PAYLOAD_FIELDS.has(k)) IDENTITY.add(k);
    }
  }
  let coverage = 0, identityLeak = 0, dupKeys = 0, mutated = 0, badMask = 0, badSolo = 0;
  for (const sup of Object.values(SUPPORTS)) {
    const units = ablationUnits(sup);
    const keys = units.map(u => u.key);
    if (new Set(keys).size !== keys.length) dupKeys++;
    if (units.some(u => IDENTITY.has(u.key))) identityLeak++;
    // Field coverage: every defined payload field is exactly one unit.
    const definedPayload = Object.keys(sup).filter(k =>
      k !== 'mods' && k !== 'perLevel'
      && !IDENTITY.has(k)
      && (sup as unknown as Record<string, unknown>)[k] !== undefined);
    const fieldUnits = units.filter(u => u.kind === 'field').map(u => u.key).sort();
    if (JSON.stringify(fieldUnits) !== JSON.stringify([...definedPayload].sort())) coverage++;
    if (units.filter(u => u.kind === 'mod').length !== sup.mods.length) coverage++;
    if (units.filter(u => u.kind === 'perLevel').length !== (sup.perLevel?.length ?? 0)) coverage++;

    const before = JSON.stringify(sup);
    for (const u of units) {
      const masked = maskSupportUnit(sup, u, `__chk__${sup.id}`);
      if (JSON.stringify(sup) !== before) { mutated++; break; }
      if (masked.id !== `__chk__${sup.id}`) badMask++;
      if (u.kind === 'mod' && masked.mods.length !== sup.mods.length - 1) badMask++;
      if (u.kind === 'perLevel' && (masked.perLevel?.length ?? 0) !== (sup.perLevel?.length ?? 0) - 1) badMask++;
      if (u.kind === 'field' && (masked as unknown as Record<string, unknown>)[u.key] !== undefined) badMask++;
      if (masked.requiresTags !== sup.requiresTags || masked.excludeTags !== sup.excludeTags) badMask++;
      const solo = soloSupportUnit(sup, u, `__solo__${sup.id}`);
      const soloUnits = ablationUnits(solo);
      if (soloUnits.length !== 1 || soloUnits[0].key.replace(/\[\d+\]/, '[0]') !== u.key.replace(/\[\d+\]/, '[0]')
        || soloUnits[0].kind !== u.kind) badSolo++;
    }
  }
  const n = Object.keys(SUPPORTS).length;
  check(`B1 unit coverage law holds for all ${n} supports (fields + mods + perLevel, nothing else)`, coverage === 0, `${coverage} violations`);
  check('B2 identity fields are never maskable units', identityLeak === 0);
  check('B3 unit keys unique per support', dupKeys === 0);
  check('B4 masking never mutates the original def', mutated === 0);
  check('B5 masked variants drop exactly the one unit and keep the socket gate', badMask === 0, `${badMask} violations`);
  check('B6 solo variants carry exactly the one unit', badSolo === 0, `${badSolo} violations`);
}

// === RIG C — probe order + shard laws =======================================

{
  const census = compatCensus();
  const eligible = census.rows.filter(r => r.fit !== 'refused');
  const ordered = probeOrder(census);
  check('C1 probe order covers exactly the eligible pairs', ordered.length === eligible.length,
    `${ordered.length} vs ${eligible.length}`);
  const supportsWithPairs = new Set(eligible.map(r => r.supportId)).size;
  const head = new Set(ordered.slice(0, supportsWithPairs).map(r => r.supportId));
  check('C2 round-robin fairness: the first |supports| entries are all distinct supports',
    head.size === supportsWithPairs, `${head.size} vs ${supportsWithPairs}`);
  const again = probeOrder(census);
  check('C3 probe order is deterministic',
    ordered.map(r => pairKey(r.skillId, r.supportId)).join(',') === again.map(r => pairKey(r.skillId, r.supportId)).join(','));
  const OF = 5;
  const shards = Array.from({ length: OF }, (_, s) => ordered.filter((_, i) => i % OF === s));
  const union = new Set(shards.flat().map(r => pairKey(r.skillId, r.supportId)));
  check('C4 shards are disjoint and union to the whole order',
    union.size === ordered.length && shards.reduce((s, x) => s + x.length, 0) === ordered.length);
}

// === RIG D — ledger laws (synthetic fixtures) ===============================

const mkCensus = (skills: string[], supports: string[], rows: CensusRow[] = []): CensusResult => ({
  skills, supports, rows,
  counts: { host: 0, crew: 0, refused: 0, suspects: 0, unreadPairs: 0 },
});
const mkProbe = (skill: string, support: string, verdict: PairVerdictKind,
  moved: PairProbeResult['moved'] = []): PairProbeResult => ({
  skillId: skill, supportId: support, fit: 'host', probe: 'dummy',
  verdict, identicalSeeds: verdict === 'inert' ? 1 : 0, seeds: 1, moved, dOutputRel: 0, warnings: [],
});
const mkUnit = (key: string, verdict: UnitProbeResult['verdict'], compositional = false): UnitProbeResult => ({
  unit: { key, kind: 'field', describe: key, ...(compositional ? { compositional: true } : {}) },
  verdict, movedVsFull: [],
});
const mkDeep = (skill: string, support: string, pairVerdict: PairVerdictKind,
  units: UnitProbeResult[]): PairDeepResult => ({
  skillId: skill, supportId: support, fit: 'host', probe: 'dummy', seeds: 1,
  pairVerdict, dOutputRel: 0.2, units, episodesRun: 0, warnings: [],
});

{
  const uni = mkCensus(['s1', 's2', 's3'], ['g1', 'g2']);
  // D1 defect distillation
  const defects = observedDefects({
    probed: [
      mkProbe('s1', 'g1', 'inert'),
      mkProbe('s2', 'g1', 'cost_only', [{ key: 'mana_floor', bare: 1, pair: 0.9, rel: 0.1 }]),
      mkProbe('s3', 'g1', 'effective'), mkProbe('s1', 'g2', 'blind'), mkProbe('s2', 'g2', 'negligible'),
    ],
    deep: [
      mkDeep('s3', 'g1', 'effective', [mkUnit('trail', 'dead'), mkUnit('mods[0]', 'contributing')]),
      mkDeep('s3', 'g2', 'effective', [mkUnit('grantsTags', 'dead', true)]),   // compositional only
      mkDeep('s2', 'g2', 'effective', [mkUnit('x', 'unmeasured')]),
    ],
    census: uni,
  });
  const kinds = defects.map(d => `${d.skill}|${d.support}:${d.kind}`).sort();
  check('D1 defect distillation: inert + cost_only + partial, never blind/negligible/compositional',
    JSON.stringify(kinds) === JSON.stringify(['s1|g1:inert', 's2|g1:cost_only', 's3|g1:partial']), kinds.join(' '));

  // D2 the ratchet
  const ledger: SupportLedger = {
    version: 1,
    pairs: [
      { skill: 's1', support: 'g1', kind: 'inert', status: 'open', note: 'known' },
      { skill: 's2', support: 'g1', kind: 'inert', status: 'intended', note: 'by design', since: '2026-01-01' },
      { skill: 's3', support: 'g2', kind: 'inert', status: 'open' },          // will resolve (probed healthy)
      { skill: 's3', support: 'g1', kind: 'partial', status: 'open' },        // needs deep to verify
      { skill: 'zz', support: 'g1', kind: 'inert', status: 'open' },          // out of universe
    ],
    suspects: [
      { skill: 's1', support: 'g2', status: 'open' },                          // still observed below
      { skill: 's2', support: 'g2', status: 'open' },                          // resolved (not observed)
    ],
  };
  const observed = {
    probed: [
      mkProbe('s1', 'g1', 'inert'),                    // known open
      mkProbe('s2', 'g1', 'cost_only'),                // kind drift (was inert, intended)
      mkProbe('s3', 'g2', 'effective'),                // resolves the s3+g2 row
      mkProbe('s2', 'g2', 'inert'),                    // NEW defect
      mkProbe('out', 'g1', 'inert'),                   // defect outside universe — sliced gate ignores
    ],
    census: mkCensus(['s1', 's2', 's3'], ['g1', 'g2'], [
      { skillId: 's1', supportId: 'g2', fit: 'refused', suspect: [{ tag: 'projectile', evidence: 'delivery fires flights' }] },
      { skillId: 's3', supportId: 'g2', fit: 'refused', suspect: [{ tag: 'melee', evidence: 'delivery is a swing' }] }, // NEW suspect
    ]),
  };
  const chk = checkLedger(ledger, observed);
  check('D2 new defect flagged (breach)', chk.newDefects.length === 1
    && chk.newDefects[0].skill === 's2' && chk.newDefects[0].support === 'g2' && chk.breach);
  check('D3 out-of-universe defect never gates a sliced check',
    !chk.newDefects.some(d => d.skill === 'out'));
  check('D4 known open + intended re-confirmed', chk.knownOpen.length === 1 && chk.knownIntended.length === 1);
  check('D5 kind drift detected, not a breach source',
    chk.driftedKind.length === 1 && chk.driftedKind[0].row.skill === 's2' && chk.driftedKind[0].now.kind === 'cost_only');
  check('D6 resolved row detected (probed healthy)', chk.resolved.length === 1 && chk.resolved[0].skill === 's3' && chk.resolved[0].support === 'g2');
  check('D7 partial row without a deep run stays unverified',
    chk.unverified.length === 1 && chk.unverified[0].kind === 'partial');
  check('D8 out-of-universe ledger row untouched', chk.outOfScope.length === 1 && chk.outOfScope[0].skill === 'zz');
  check('D9 suspects: new flagged, known kept, missing resolved',
    chk.newSuspects.length === 1 && chk.newSuspects[0].skillId === 's3'
    && chk.knownSuspects.length === 1 && chk.resolvedSuspects.length === 1 && chk.resolvedSuspects[0].skill === 's2');

  // D10 reconcile: adds/removes/updates with adjudications preserved
  const rec = reconcileLedger(ledger, observed, '2026-07-20');
  const recPairs = rec.ledger.pairs;
  check('D10 reconcile adds the new defect as open + stamped',
    rec.added.length === 1 && recPairs.some(r => r.skill === 's2' && r.support === 'g2' && r.status === 'open' && r.since === '2026-07-20'));
  check('D11 reconcile removes the resolved row only',
    rec.removed.length === 1 && !recPairs.some(r => r.skill === 's3' && r.support === 'g2')
    && recPairs.some(r => r.skill === 'zz'));
  check('D12 kind drift refreshed with status/note/since preserved',
    rec.updated.length === 1 && recPairs.some(r => r.skill === 's2' && r.support === 'g1'
      && r.kind === 'cost_only' && r.status === 'intended' && r.note === 'by design' && r.since === '2026-01-01'));
  check('D13 reconcile handles suspects both ways',
    rec.addedSuspects.length === 1 && rec.removedSuspects.length === 1);
  const chk2 = checkLedger(rec.ledger, observed);
  check('D14 reconcile is idempotent (re-check: no breach, nothing to resolve or drift)',
    !chk2.breach && chk2.resolved.length === 0 && chk2.driftedKind.length === 0 && chk2.newSuspects.length === 0);

  // D15 adjudication laws
  const adj1 = adjudicate(rec.ledger, { skill: 's2', support: 'g2' }, { status: 'intended', note: 'proven fine' });
  check('D15 adjudicate re-statuses an existing pair row', 'where' in adj1 && adj1.where === 'pairs'
    && recPairs.find(r => r.skill === 's2' && r.support === 'g2')?.status === 'intended');
  const adj2 = adjudicate(rec.ledger, { skill: 'nope', support: 'g1' }, { status: 'open' });
  check('D16 adjudicate refuses a missing row (rows are minted by reconcile)', 'error' in adj2);
  const adj3 = adjudicate(rec.ledger, { skill: 's1', support: 'g1' }, { status: 'intended' });
  check('D17 intended demands a written note', 'error' in adj3);
  const adj4 = adjudicate(rec.ledger, { skill: 's1', support: 'g2' }, { status: 'intended', note: 'cones refuse aoe by design' });
  check('D18 adjudicate reaches suspect rows', 'where' in adj4 && adj4.where === 'suspects');

  // D19 merge + rig guards
  const m = mergeProbed([[mkProbe('s1', 'g1', 'inert')], [mkProbe('s1', 'g1', 'effective'), mkProbe('s2', 'g1', 'inert')]]);
  check('D19 merge folds dupes and records verdict conflicts',
    m.probed.length === 2 && m.dupes === 1 && m.conflicts.length === 1 && m.conflicts[0].verdicts.join(',') === 'inert,effective');
  const rigA = rigSignatureOf({ seeds: 1, baseSeed: 1, level: 12 });
  const rigB = rigSignatureOf({ seeds: 1, baseSeed: 2, level: 12 });
  check('D20 rig mismatch names the differing knob', rigMismatches(rigA, rigB).join(',') === 'baseSeed'
    && rigMismatches(rigA, rigA).length === 0);

  // D21 validation lint
  const issues = validateLedger(
    { version: 1, pairs: [{ skill: 'firebolt', support: 'not_a_gem', kind: 'inert', status: 'open' },
      { skill: 'firebolt', support: 'not_a_gem', kind: 'inert', status: 'open' }], suspects: [] },
    { skills: new Set(Object.keys(SKILLS)), supports: new Set(Object.keys(SUPPORTS)) });
  check('D21 validation flags unknown ids and duplicates', issues.length >= 2);
  check('D22 an empty ledger validates clean', validateLedger(emptyLedger(),
    { skills: new Set(), supports: new Set() }).length === 0);

  // D23–D25: structural resolution — the excludeTags exit, defect-overtaken
  // partials, and removed-content retirement.
  const ledger2: SupportLedger = {
    version: 1,
    pairs: [
      { skill: 's1', support: 'g1', kind: 'inert', status: 'open' },    // census refuses now
      { skill: 's2', support: 'g1', kind: 'partial', status: 'open' },  // probe reads inert (no deep)
    ],
    suspects: [],
  };
  const observed2 = {
    probed: [mkProbe('s2', 'g1', 'inert')],
    census: mkCensus(['s1', 's2'], ['g1'], [
      { skillId: 's1', supportId: 'g1', fit: 'refused' },
      { skillId: 's2', supportId: 'g1', fit: 'host' },
    ]),
  };
  const chk3 = checkLedger(ledger2, observed2);
  check('D23 a pair the census now REFUSES resolves structurally (the excludeTags exit retires its row)',
    chk3.resolved.length === 1 && chk3.resolved[0].skill === 's1' && !chk3.breach);
  check('D24 a partial row overtaken by a pair-level defect drifts without the deep lane',
    chk3.driftedKind.length === 1 && chk3.driftedKind[0].now.kind === 'inert' && chk3.unverified.length === 0);
  const rec3 = reconcileLedger(
    { version: 1, pairs: [{ skill: 'gone_skill', support: 'g1', kind: 'inert', status: 'open' }], suspects: [] },
    { probed: [], census: mkCensus(['s1'], ['g1']) }, '2026-07-20',
    { skills: new Set(['s1']), supports: new Set(['g1']) });
  check('D25 reconcile retires rows whose ids left the registry (removed content)',
    rec3.removed.length === 1 && rec3.ledger.pairs.length === 0);

  // D26 — the committed serialization: one row per line, valid JSON, roundtrip-exact.
  const serial: SupportLedger = {
    version: 1, note: 'probe',
    pairs: [
      { skill: 'b', support: 'g', kind: 'inert', status: 'open', note: 'x', since: '2026-07-20' },
      { skill: 'a', support: 'g', kind: 'partial', status: 'intended', units: ['mods[1]'] },
    ],
    suspects: [{ skill: 'c', support: 'h', status: 'open', tags: ['melee'] }],
  };
  const json = ledgerToJson(serial);
  const parsed = JSON.parse(json) as SupportLedger;
  check('D26 ledger serialization: one row per line, roundtrip-exact, sorted',
    JSON.stringify(parsed) === JSON.stringify(serial)                      // ledgerToJson sorted in place
    && json.split('\n').filter(l => l.trim().startsWith('{"skill"')).length === 3
    && parsed.pairs[0].skill === 'a');
}

// === RIG E — the live pipeline ==============================================

const BLANK_ID = '__probe_blank__';
const TWOUNIT_ID = '__probe_twounit__';
const MIXED_ID = '__probe_mixed__';
const synth = (id: string, mods: SupportDef['mods']): SupportDef => ({
  id, name: id, description: 'probe fixture', color: '#fff',
  requiresTags: ['projectile'], mods, weight: 0,
});

try {
  SUPPORTS[BLANK_ID] = synth(BLANK_ID, []);
  SUPPORTS[TWOUNIT_ID] = synth(TWOUNIT_ID, [mod('damage', 'increased', 0.5), mod('moveTrail', 'flat', 40)]);
  SUPPORTS[MIXED_ID] = synth(MIXED_ID, [mod('damage', 'increased', 0.5), mod('ambushBonus', 'flat', 0.3)]);
  const host: SkillDef = SKILLS.firebolt;
  check('E0 fixture host exists (firebolt, projectile spell)', !!host && host.delivery.type === 'projectile');

  const sess = makeProbeSession({ seeds: 1 });
  const rowOf = (supportId: string): CensusRow => ({ skillId: 'firebolt', supportId, fit: 'host' });

  // E1 — the identity-gem law: socket accepted, nothing changes, INERT read.
  const blank = probePair(sess, rowOf(BLANK_ID));
  check('E1 identity-only gem reads INERT (the A/B oracle end to end)',
    blank.result.verdict === 'inert' && blank.result.identicalSeeds === 1, blank.result.verdict);

  // E2 — the constructed live+dead gem: static expectation, pair verdict,
  // per-unit attribution, and the partial-defect pipeline.
  const unread = unreadPayloadRows(SUPPORTS[TWOUNIT_ID], host, id => SKILLS[id]);
  check('E2 static read-sites flag the dead stat (moveTrail unread on a flight)',
    unread.some(r => String(r.key) === 'moveTrail'));
  const two = probePair(sess, rowOf(TWOUNIT_ID));
  check('E3 live+dead gem reads EFFECTIVE at pair level', two.result.verdict === 'effective', two.result.verdict);
  const deep = deepProbePair(sess, rowOf(TWOUNIT_ID), two);
  const uDamage = deep.units.find(u => u.unit.key === 'mods[0]');
  const uTrail = deep.units.find(u => u.unit.key === 'mods[1]');
  check('E4 deep: the damage row is the sole carrier', uDamage?.verdict === 'sole_carrier', uDamage?.verdict);
  check('E5 deep: the unread stat row is DEAD (the flagged-as-working catch)', uTrail?.verdict === 'dead', uTrail?.verdict);
  const partialDefects = observedDefects({
    probed: [two.result], deep: [deep],
    census: mkCensus(['firebolt'], [TWOUNIT_ID]),
  });
  check('E6 partial defect distilled with the dead unit named',
    partialDefects.length === 1 && partialDefects[0].kind === 'partial'
    && (partialDefects[0].units ?? []).join(',') === 'mods[1]');

  // E7–E9 — THE DEFENSIVE-STAT LANE: gems whose worth shows only under
  // incoming wounds route LIVE and MEASURE there (they used to read
  // false-INERT/blind against a dummy that never swings back), while the
  // genuinely unmeasurable classes keep their guards at both levels.
  const armorGem = synth('__probe_armor__', [mod('armor', 'flat', 1500)]);
  SUPPORTS['__probe_armor__'] = armorGem;
  const leechGem = synth('__probe_leech__', [mod('lifeLeech', 'flat', 0.05)]);
  SUPPORTS['__probe_leech__'] = leechGem;
  const armorKind = probeKindFor(host, armorGem);
  check('E7 defensive/sustain stats route the probe LIVE, naming the stat',
    armorKind.kind === 'live' && (armorKind.why ?? '').includes('armor')
    && probeKindFor(host, leechGem).kind === 'live', armorKind.why ?? '');
  // Wound-DEPENDENT fixtures ride the SHIPPING rig's seed count. HISTORY
  // (2026-07-21, the order-law fix): under polluted actor ids every
  // bare-vs-pair diverged spuriously, and E8's old form "passed" by
  // measuring that noise as armor value; the id-clean rig then exposed
  // the DEFENSIVE-SOCKET GAP (skill-local mods never reached global
  // defense queries). THE EQUIP-GLOBAL FOLD (GLOBAL_SUPPORT_STATS +
  // supportGlobalMods, same day) closed it — a socketed armor gem now
  // genuinely armors the wearer, so E8 pins the LANE WORKING:
  //  · E9 — leech reads skill-locally (the packet carries instance mods
  //    to attacker-side hit reactions) — negligible-or-better, never
  //    byte-dead.
  const woundSess = makeProbeSession({ seeds: 2 });
  const armor = probePair(woundSess, rowOf('__probe_armor__'));
  check('E8 a socketed armor-only gem armors the WEARER (the equip-global fold) — effective under the wounding pack',
    armor.result.verdict === 'effective' && armor.result.probe === 'live',
    `${armor.result.verdict}; top moved: ${armor.result.moved[0]?.key ?? '—'}`);
  const leech = probePair(woundSess, rowOf('__probe_leech__'));
  check('E9 a leech-only gem READS through the packet\'s skill-local lane (diverges live — negligible-or-better, never byte-dead)',
    leech.result.verdict !== 'inert' && leech.result.verdict !== 'blind' && leech.result.probe === 'live',
    `${leech.result.verdict}; top moved: ${leech.result.moved[0]?.key ?? '—'}`);
  const mixed = probePair(sess, rowOf(MIXED_ID));
  check('E9b mixed damage+ambush gem reads EFFECTIVE (damage half carries)',
    mixed.result.verdict === 'effective', mixed.result.verdict);
  const deepMixed = deepProbePair(sess, rowOf(MIXED_ID), mixed);
  const uAmbush = deepMixed.units.find(u => u.unit.key === 'mods[1]');
  check('E9c deep: the ambush row is unmeasured-blind in isolation, never a false dead',
    uAmbush?.verdict === 'unmeasured' && (uAmbush?.note ?? '').includes('blind'), `${uAmbush?.verdict}: ${uAmbush?.note ?? ''}`);
  const ambushOnly = synth('__probe_ambush__', [mod('ambushBonus', 'flat', 0.3)]);
  SUPPORTS['__probe_ambush__'] = ambushOnly;
  const ambush = probePair(sess, rowOf('__probe_ambush__'));
  check('E9d an ambush-only gem reads BLIND at pair level (never a false inert)',
    ambush.result.verdict === 'blind', ambush.result.verdict);

  // E10 — determinism: fresh sessions, byte-identical results.
  const d1 = probePair(makeProbeSession({ seeds: 1 }), rowOf(TWOUNIT_ID));
  const d2 = probePair(makeProbeSession({ seeds: 1 }), rowOf(TWOUNIT_ID));
  check('E10 verdicts are byte-deterministic across fresh sessions',
    JSON.stringify(d1.result) === JSON.stringify(d2.result));

  // E10b — THE ORDER LAW (2026-07-21): verdicts are byte-deterministic
  // WITHIN a session regardless of probe order. Actor ids feed per-body
  // variety salts (ai.ts cadence jitter), so without the episode id reset
  // (runner.ts resetActorIdCounter) the Nth probe of a session diverged
  // from the 1st at the same seed and marginal pairs flipped with order.
  {
    const sess = makeProbeSession({ seeds: 1 });
    const o1 = probePair(sess, rowOf(TWOUNIT_ID));
    probePair(sess, rowOf(BLANK_ID));
    probePair(sess, rowOf(MIXED_ID));
    const o2 = probePair(sess, rowOf(TWOUNIT_ID));
    check('E10b verdicts are order-independent within one session',
      JSON.stringify(o1.result) === JSON.stringify(o2.result));
  }

  // E11 — matrix bookkeeping: pairs allow-list, then a resume skip.
  const pairsOpt = [{ skill: 'firebolt', support: BLANK_ID }, { skill: 'firebolt', support: TWOUNIT_ID }];
  const run1 = runCompatMatrix({ seeds: 1, budget: 1e6, pairs: pairsOpt });
  check('E11 pairs allow-list scopes the run exactly', run1.scope === 2 && run1.probed.length === 2 && run1.skipped === 0);
  const run2 = runCompatMatrix({
    seeds: 1, budget: 1e6, pairs: pairsOpt,
    skipPairs: new Set(run1.probed.map(p => pairKey(p.skillId, p.supportId))),
  });
  check('E12 resume skip: carried pairs never re-probe', run2.probed.length === 0 && run2.resumed === 2);

  // E13 — the dossier end to end on a REAL shipped pair.
  const x = explainPair(makeProbeSession({ seeds: 1 }), 'firebolt', 'detonating_passage', { probes: true, deep: true });
  check('E13 dossier: real pair fits, gate agrees, probe effective, trail attributed, prescriptions written',
    x.fit.fit === 'host' && x.fit.agrees && x.probe?.verdict === 'effective'
    && !!x.deep?.units.some(u => u.unit.key === 'trail' && (u.verdict === 'sole_carrier' || u.verdict === 'contributing'))
    && x.prescriptions.length > 0);
} finally {
  delete SUPPORTS[BLANK_ID];
  delete SUPPORTS[TWOUNIT_ID];
  delete SUPPORTS[MIXED_ID];
  delete SUPPORTS['__probe_armor__'];
  delete SUPPORTS['__probe_leech__'];
  delete SUPPORTS['__probe_ambush__'];
}
check('E14 synthetic fixtures cleaned out of the registry',
  !Object.keys(SUPPORTS).some(k => k.startsWith('__probe_') || k.startsWith('__mask__') || k.startsWith('__chk__') || k.startsWith('__solo__')));

// === RIG F — the uniform-dummy channels + the host lens (2026-07-22) ========
// The training rack (typed-resist + colossus routing), the probe policies,
// the bled rig, the type/orb/sustain fingerprint channels, and the
// host-expression census with its mute-host blindness screen.

{
  // F1–F3 — the rack: every routed fixture exists and wears the dummy law.
  const rackIds = [...Object.values(RESIST_DUMMY_BY_TYPE), 'target_dummy_colossus'];
  check(`F1 the training rack stands (${rackIds.length} fixtures wearing the dummy law: passive+immortal+boss, xp 0)`,
    rackIds.every(id => {
      const d = MONSTERS[id];
      return !!d && d.passive === true && d.immortal === true && d.boss === true && d.xp === 0;
    }));
  check('F2 each typed dummy wears its own hard ward (≥50% of its one resistance)',
    Object.entries(RESIST_DUMMY_BY_TYPE).every(([type, id]) =>
      (MONSTERS[id]?.mods ?? []).some(m => m.stat === `${type}Res` && m.value >= 0.5)));
  check('F3 the colossus carries explicit heft past the giantsbane ratio for an ordinary rig',
    (MONSTERS.target_dummy_colossus?.base.weight ?? 0) >= 6);

  // F4–F5 — rack routing resolves off the payload's own stat names, and the
  // resolved dummy rides the pair SHAPE (dummy-lane only).
  check('F4 rack routing: flameforged→pyre, rarefy→rime, giantsbane→colossus, plain damage→none',
    rackDummyFor(SUPPORTS.flameforged)?.id === 'target_dummy_pyre'
    && rackDummyFor(SUPPORTS.rarefy)?.id === 'target_dummy_rime'
    && rackDummyFor(SUPPORTS.giantsbane)?.id === 'target_dummy_colossus'
    && rackDummyFor(SUPPORTS.brutality) === undefined);
  const convShape = pairShapeFor(SKILLS.arquebus, SUPPORTS.flameforged, 'host');
  const liveShape = pairShapeFor(SKILLS.bone_cage, SUPPORTS.giantsbane, 'host');
  check('F5 shape carries the rack target on dummy pairs only (live pairs unrouted)',
    convShape.probe === 'dummy' && convShape.dummyId === 'target_dummy_pyre'
    && liveShape.probe === 'live' && liveShape.dummyId === undefined);

  // F6 — probe policy: small-chance payloads escalate seeds; the result
  // reports the escalated count (and the bare baseline cached under it).
  check('F6a the small-chance policy claims precision and nothing claims brutality',
    probePolicyFor(SUPPORTS.precision)?.name === 'small_chance'
    && probePolicyFor(SUPPORTS.brutality) === undefined);
  const polSess = makeProbeSession({ seeds: 2, duration: 2 });
  const pol = probePair(polSess, { skillId: 'firebolt', supportId: 'precision', fit: 'host' });
  check('F6b a policy pair runs at the escalated seed count', pol.result.seeds === 5, String(pol.result.seeds));

  // F7 — the bled rig: sustain payloads probe at half vitals in BOTH runs.
  check('F7a vampiric pairs wear the bled shape',
    pairShapeFor(SKILLS.cleave, SUPPORTS.vampiric, 'host').bled === true
    && pairShapeFor(SKILLS.cleave, SUPPORTS.brutality, 'host').bled === undefined);
  const bledScen = probeScenario('cleave', { id: 'vampiric', level: 1 }, {}, { bled: true });
  const bledBuild = bledScen.build as { bled?: { lifeFrac?: number; manaFrac?: number } };
  check('F7b the bled scenario starts the build at half vitals',
    bledBuild.bled?.lifeFrac === 0.5 && bledBuild.bled?.manaFrac === 0.5);

  // F8 — the channels end to end, on real shipped pairs that were byte-dead
  // before this pass: a conversion visibly RESISTED at its ward, leech
  // visibly POURED through the sustain channel.
  const chanSess = makeProbeSession({ seeds: 2 });
  const conv = probePair(chanSess, { skillId: 'arquebus', supportId: 'flameforged', fit: 'host' });
  check('F8a flameforged reads EFFECTIVE at the pyre ward, type ledger moving',
    conv.result.verdict === 'effective'
    && conv.result.moved.some(m => m.key === 'dmg_out_fire')
    && conv.result.moved.some(m => m.key === 'dmg_dummy'),
    `${conv.result.verdict}; moved: ${conv.result.moved.map(m => m.key).join(',')}`);
  const sust = probePair(chanSess, { skillId: 'cleave', supportId: 'vampiric', fit: 'host' });
  check('F8b vampiric reads EFFECTIVE under the bled rig, the sustain channel moving',
    sust.result.verdict === 'effective' && sust.result.moved.some(m => m.key === 'life_gain'),
    `${sust.result.verdict}; moved: ${sust.result.moved.map(m => m.key).join(',')}`);

  // F9 — census classification corners (pure).
  const facts = (over: Partial<Parameters<typeof classifyExpression>[0]>): Parameters<typeof classifyExpression>[0] => ({
    presses: 0, repeats: 0, hits: 0, hitAttempts: 0, dmgOut: 0, statusSamples: 0,
    minionSamples: 0, zoneSamples: 0, projectileSamples: 0, orbsShed: 0, lifeGain: 0, ...over,
  });
  check('F9 expression classes: full / cast-only / partial / expressive',
    classifyExpression(facts({})) === 'full'
    && classifyExpression(facts({ presses: 5 })) === 'cast-only'
    && classifyExpression(facts({ presses: 5, statusSamples: 3 })) === 'partial'
    && classifyExpression(facts({ presses: 5, hits: 3, dmgOut: 40 })) === 'expressive');

  // F10 — the census lane live on one host (a whiffing swing reads mute,
  // its why names the band).
  const cen = hostExpressionCensus({ skillFilter: 'buckler_strike', seeds: 1 });
  check('F10 the census reads a whiffing melee host as mute with the band named',
    cen.rows.length === 1 && (cen.rows[0].mute === 'cast-only' || cen.rows[0].mute === 'full')
    && (cen.rows[0].why ?? '').includes('melee'),
    `${cen.rows[0]?.mute}: ${cen.rows[0]?.why ?? ''}`);

  // F11–F12 — the mute-host screen: an identity gem on a censused-mute host
  // flips inert→blind with the census quoted; a cost-shaped gem on a
  // cast-only host KEEPS measuring (the tax still fingerprints).
  const bucklerShape = pairShapeFor(SKILLS.buckler_strike, SUPPORTS.brutality, 'host');
  const hx: HostExpressionBaseline = {
    version: 1,
    cfg: { seeds: 1, dummyDuration: 10, liveDuration: 20 },
    hosts: {
      buckler_strike: {
        skillId: 'buckler_strike', shape: shapeKey(bucklerShape),
        facts: facts({ presses: 5, hitAttempts: 5 }), mute: 'cast-only',
        why: 'probe fixture claim',
      },
    },
  };
  const IDENT_ID = '__probe_ident_f__';
  SUPPORTS[IDENT_ID] = {
    id: IDENT_ID, name: IDENT_ID, description: 'probe fixture', color: '#fff', mods: [], weight: 0,
  };
  try {
    const scrSess = makeProbeSession({ seeds: 1, hostExpression: hx });
    const scr = probePair(scrSess, { skillId: 'buckler_strike', supportId: IDENT_ID, fit: 'host' });
    check('F11 the screen: inert on a censused-mute host reads BLIND with the census quoted',
      scr.result.verdict === 'blind' && (scr.result.blindWhy ?? '').includes('census'),
      `${scr.result.verdict}: ${scr.result.blindWhy ?? ''}`);
    check('F12a efficiency is cost-shaped (the exemption lane is live)',
      costFunctionSupport(SUPPORTS.efficiency) === true);
    const cost = probePair(scrSess, { skillId: 'buckler_strike', supportId: 'efficiency', fit: 'host' });
    check('F12b a cost-shaped gem on a cast-only host is never census-blinded',
      cost.result.verdict !== 'blind', cost.result.verdict);
  } finally {
    delete SUPPORTS[IDENT_ID];
  }

  // F13 — the rig signature refuses mixing census-armed and unarmed runs.
  const sigOn = rigSignatureOf({ seeds: 1, hostExpression: hx });
  const sigOff = rigSignatureOf({ seeds: 1 });
  check('F13 expression signature stamps the rig and mismatches name it',
    expressionSignatureOf(hx) === 'v1:1h:1m'
    && rigMismatches(sigOn, sigOff).join(',') === 'expression');
}

// === RIG G — the flight range, the companion gate, the field escort ========
// (2026-07-22, menu 2a/2b on the user's calls): flights get ROAD — a trio
// to hop, masonry to bank off and bloom on, a field to carry — and Lineage
// refuses childless hosts until a child-minting graft stands beside it.

{
  // G1 — routing law: chain-class payloads take the range; wall-scoped ones
  // (bank / unspent bloom / homing's aim-error) also fire into the masonry.
  check('G1 range routing: chains take the range, bank/bloom/homing aim at the wall, plain damage stays home',
    rangeRigFor(SUPPORTS.cascade_of_knives)?.aimWall === false
    && rangeRigFor(SUPPORTS.ricochet)?.aimWall === true
    && rangeRigFor(SUPPORTS.shredding_return)?.aimWall === true
    && rangeRigFor(SUPPORTS.seeker)?.aimWall === true
    && rangeRigFor(SUPPORTS.brutality) === undefined);

  // G2 — the shapes carry the rig: range/aimWall on dummy-lane flight pairs,
  // the field escort on cross-skill field payloads.
  const chainShape = pairShapeFor(SKILLS.arquebus, SUPPORTS.cascade_of_knives, 'host');
  const bankShape = pairShapeFor(SKILLS.arquebus, SUPPORTS.ricochet, 'host');
  const fieldShape = pairShapeFor(SKILLS.arquebus, SUPPORTS.suffusion, 'host');
  check('G2 shapes: range set, aimWall only where wall-scoped, field escort forced for suffusion',
    chainShape.range === true && chainShape.aimWall === undefined
    && bankShape.range === true && bankShape.aimWall === true
    && fieldShape.fieldRef === true && fieldShape.rig === 'escort');

  // G3 — the range scenario law: collinear trio + one offset body, two
  // rocks, and the canyon aim only on wall-scoped pairs.
  const rangeScen = probeScenario('arquebus', { id: 'cascade_of_knives', level: 1 }, {},
    { range: true, aimWall: false });
  const wallScen = probeScenario('arquebus', { id: 'ricochet', level: 1 }, {},
    { range: true, aimWall: true });
  const bearings = rangeScen.waves.map(w => w.bearingDeg ?? null);
  check('G3a the range formation: four dummy waves — three collinear on the fire line, one offset',
    rangeScen.waves.length === 4 && bearings.filter(b => b === 0).length === 3
    && bearings.filter(b => b !== 0 && b !== null).length === 1
    && (rangeScen.terrain?.rocks.length ?? 0) === 2);
  const wallPilot = wallScen.pilot as { kind: string; aimOffset?: { deg: number; dist: number } };
  const plainPilot = rangeScen.pilot as { kind: string; aimOffset?: { deg: number; dist: number } };
  check('G3b the canyon shot: wall-scoped pairs aim at the rocks, chain pairs aim at the bodies',
    wallPilot.kind === 'caster' && wallPilot.aimOffset !== undefined
    && plainPilot.aimOffset === undefined);

  // G4 — the field reference derives (never hardcoded): a droppable
  // plain-cast elemental ground skill with a real linger.
  const fieldId = fieldReferenceId();
  const fieldDef = fieldId ? SKILLS[fieldId] : undefined;
  check(`G4 field reference derives (${fieldId ?? 'NONE'}) — ground, lingering, elemental, plain-cast`,
    !!fieldDef && fieldDef.delivery.type === 'ground'
    && ((fieldDef.delivery as { lingerDuration?: number }).lingerDuration ?? 0) >= 2
    && !fieldDef.castMode);
  const fieldScen = probeScenario('arquebus', { id: 'suffusion', level: 1 }, {}, { fieldRef: true, rig: 'escort' });
  const fieldPilot = fieldScen.pilot as { kind: string; hostSlot?: number; refSlot?: number; band?: number };
  const fieldBuild = fieldScen.build as { skills: { id: string }[] };
  check('G4b the field escort inverts the metronome: field on the tap, flight as the banded filler',
    fieldPilot.kind === 'pair' && fieldPilot.hostSlot === 1 && fieldPilot.refSlot === 0
    && fieldPilot.band !== undefined && fieldBuild.skills[1]?.id === fieldId);

  // G5–G8 — the live pipeline on real shipped pairs, all byte-dead before
  // this pass. Chain hops the trio (real hits, real damage); the bank and
  // the unspent-end bloom read through the flight census (samples); the
  // carried field re-blooms (zones); the native catch still splinters.
  const gSess = makeProbeSession({ seeds: 2 });
  const chain = probePair(gSess, { skillId: 'arquebus', supportId: 'cascade_of_knives', fit: 'host' });
  check('G5 chains hop the trio (hits + damage move)',
    chain.result.verdict === 'effective' && chain.result.moved.some(m => m.key === 'hits_out'),
    `${chain.result.verdict}; moved: ${chain.result.moved.map(m => m.key).join(',')}`);
  const bank = probePair(gSess, { skillId: 'arquebus', supportId: 'ricochet', fit: 'host' });
  check('G6 the bank: a wall-aimed flight bounces and lives (flight census moves)',
    bank.result.verdict === 'effective' && bank.result.moved.some(m => m.key === 'projectile_samples'),
    `${bank.result.verdict}`);
  const bloom = probePair(gSess, { skillId: 'arquebus', supportId: 'shredding_return', fit: 'host' });
  const catchBloom = probePair(gSess, { skillId: 'gyreblade', supportId: 'shredding_return', fit: 'host' });
  check('G7 the parting shards: unspent ends bloom at the masonry AND the native catch still splinters',
    bloom.result.verdict === 'effective' && catchBloom.result.verdict === 'effective',
    `${bloom.result.verdict} / ${catchBloom.result.verdict}`);
  const suffuse = probePair(gSess, { skillId: 'arquebus', supportId: 'suffusion', fit: 'host' });
  check('G8 the carried field re-blooms downrange (field escort; zones move)',
    suffuse.result.verdict === 'effective' && suffuse.result.moved.some(m => m.key === 'zone_samples'),
    `${suffuse.result.verdict}; moved: ${suffuse.result.moved.map(m => m.key).join(',')}`);

  // G9 — THE COMPANION GATE (flight:children): childless flights refuse
  // Lineage; a fork graft beside it SELF-LIFTS the refusal; native
  // shatter/emit hosts fit directly.
  const bareInst = makeSkillInstance(SKILLS.arquebus, 1, 3);
  check('G9a lineage refuses a childless flight', supportFitsInst(SUPPORTS.lineage, bareInst) === false);
  bareInst.sockets[0] = { def: SUPPORTS.forking, level: 1 };
  check('G9b a fork graft beside it self-lifts the refusal',
    mechanismHolds('flight:children', bareInst) === true
    && supportFitsInst(SUPPORTS.lineage, bareInst) === true);
  const nativeChildHost = Object.values(SKILLS).find(s =>
    !s.noDrop && ((s.delivery as { shatter?: unknown; emit?: unknown }).shatter !== undefined
      || (s.delivery as { shatter?: unknown; emit?: unknown }).emit !== undefined));
  check(`G9c native shatter/emit hosts fit directly (${nativeChildHost?.id ?? 'NONE'})`,
    !!nativeChildHost && mechanismHolds('flight:children', makeSkillInstance(nativeChildHost, 1, 3)));
}

// === RIG H — kindred flights + the drifter jailbreak (2026-07-22) ==========
// Native lanes own their grammar, gems deepen it: a return gem on a native
// returner buys a SECOND pass (never re-aims the catch), ricochet on a
// carom volley plants MORE anchors (never wall-bounces on top) — and a
// chain socketed into a re-hitting drifter JAILBREAKS it (the user's
// override call: the orb leaves its victim and hunts the next as itself).

{
  const hSess = makeProbeSession({ seeds: 2 });
  const rethrow = probePair(hSess, { skillId: 'gyreblade', supportId: 'returning', fit: 'host' });
  check('H1 a return gem on a native returner reads EFFECTIVE (the second pass flies)',
    rethrow.result.verdict === 'effective',
    `${rethrow.result.verdict}; moved: ${rethrow.result.moved.map(m => m.key).join(',')}`);
  const anchors = probePair(hSess, { skillId: 'caroms', supportId: 'ricochet', fit: 'host' });
  check('H2 ricochet on a carom volley reads EFFECTIVE (the anchor line deepens)',
    anchors.result.verdict === 'effective',
    `${anchors.result.verdict}; moved: ${anchors.result.moved.map(m => m.key).join(',')}`);
  const hop = probePair(hSess, { skillId: 'ball_lightning', supportId: 'arcing', fit: 'host' });
  check('H3 the jailbreak: a chained drifter hops victims in its own slow body',
    hop.result.verdict === 'effective',
    `${hop.result.verdict}; moved: ${hop.result.moved.map(m => m.key).join(',')}`);
  const detach = probePair(hSess, { skillId: 'orbital_blades', supportId: 'cascade_of_knives', fit: 'host' });
  check('H4 the jailbreak: a chained orbiter breaks its tether and hunts',
    detach.result.verdict === 'effective',
    `${detach.result.verdict}; moved: ${detach.result.moved.map(m => m.key).join(',')}`);
  // H5–H7 — the jailbreak FAMILY complete (the user's calls): fork splits
  // the orb into drifting children, return gives the drifter a homecoming
  // (the expiry lane already owned it — pinned so it stays owned), and
  // pierce REFUSES drifters outright ('flight:spends') — a flight that
  // passes through everything has nothing left to pierce, so the no-op
  // leaves the vocabulary instead of riding inert.
  const split = probePair(hSess, { skillId: 'ball_lightning', supportId: 'forking', fit: 'host' });
  check('H5 the fork jailbreak: the orb divides into drifting children that deal',
    split.result.verdict === 'effective' && split.result.moved.some(m => m.key === 'hits_out'),
    `${split.result.verdict}; moved: ${split.result.moved.map(m => m.key).join(',')}`);
  const home = probePair(hSess, { skillId: 'ball_lightning', supportId: 'returning', fit: 'host' });
  check('H6 the return jailbreak: the drifter flies home striking (the expiry lane owns it)',
    home.result.verdict === 'effective',
    `${home.result.verdict}; moved: ${home.result.moved.map(m => m.key).join(',')}`);
  const drifterInst = makeSkillInstance(SKILLS.ball_lightning, 1, 3);
  const spenderInst = makeSkillInstance(SKILLS.arquebus, 1, 3);
  check('H7 the spending gate: piercing refuses a re-hitting drifter, fits a spending flight, and fulminate (detonate half lives) stays welcome',
    supportFitsInst(SUPPORTS.piercing, drifterInst) === false
    && supportFitsInst(SUPPORTS.piercing, spenderInst) === true
    && supportFitsInst(SUPPORTS.fulminate, drifterInst) === true);
  // H8 — THE GRAZE LANE (projPulse): the formation parks a body one swell
  // outside the flight's base touch and pins the aim dead-ahead — the
  // resting radius misses it, the swollen phase clips it (and spends the
  // shot early: the breath costs the road). Scenario law + live E2E.
  const grazeScen = probeScenario('arquebus', { id: 'pulsating_missiles', level: 1 }, {},
    { range: true, aimWall: false, graze: true });
  const gPilot = grazeScen.pilot as { kind: string; aimOffset?: { deg: number } };
  const offBearings = grazeScen.waves.filter(w => (w.bearingDeg ?? 0) !== 0);
  check('H8a the graze scenario: five dummy waves (trio + offset + graze) and the pinned-ahead shot',
    grazeScen.waves.length === 5 && offBearings.length === 2
    && gPilot.kind === 'caster' && gPilot.aimOffset?.deg === 0);
  const breathe = probePair(hSess, { skillId: 'arquebus', supportId: 'pulsating_missiles', fit: 'host' });
  check('H8b a breathing flight reads EFFECTIVE at the graze lane (the swell clips what the base misses)',
    breathe.result.verdict === 'effective',
    `${breathe.result.verdict}; moved: ${breathe.result.moved.map(m => m.key).join(',')}`);
}

// === RIG I — the R8 famine passes + the unit rules (2026-07-22) =============
// The user's calls landed whole: Soul Harvest's boss lane (elite hits feed
// the reliquary), Requiem's ambient trickle (standalone-functional), Deep
// Reserves' INVERTED rate wired into the drip clock, THE MALUS TOTALITY
// RULE (socketed damage multipliers reach minions — the one descendant on
// its own sheet), THE FEEDER LOCALITY (strikes floor + the unpaid train),
// the DISPLACEMENT GATE with the true re-lunge, and the Unmoored mass
// graft (anchored-until-massed).

{
  type SimWorld = ReturnType<typeof makeSimWorld>;
  const step = (w: SimWorld, s: number): void => {
    for (let t = 0; t < s; t += 1 / 60) w.update(1 / 60);
  };

  // I1 — THE BOSS LANE: a normal victim feeds nothing on hit; a rare one
  // pays a soul per landed blow (the reliquary drinks the worthy standing).
  // The victim is a HIGH-LEVEL zombie so the swing can never kill it — a
  // death would feed the enemyDeath tap and muddy the hit-lane read.
  {
    const w = makeSimWorld('juggernaut', 0x1a01);
    applyBuild(w, {
      id: 'rig_i1', classId: 'juggernaut', level: 16,
      skills: [{ id: 'cleave', level: 3 }, { id: 'soul_harvest', level: 3 }],
    } as BuildSpec, 7);
    const p = w.player;
    const cleave = p.skills.find(s => s?.def.id === 'cleave')!;
    const z = w.createMonster('zombie', 30, 'enemy');
    z.pos = { x: p.pos.x + 40, y: p.pos.y };
    w.actors.push(z);
    // PRESS LOOPS, not single presses: the level-30 victim can EVADE a
    // swing (global-RNG-stream order sensitivity — the flake this pin
    // wore), and crowd shoulders drift bodies; re-park and re-press.
    const swing = (times: number): void => {
      for (let i = 0; i < times && !z.dead; i++) {
        p.mana = p.maxMana();
        z.pos = { x: p.pos.x + 40, y: p.pos.y };
        w.executeSkill(p, cleave, z.pos); step(w, 0.35);
      }
    };
    swing(5);
    const normalSouls = p.charges.get('soul') ?? 0;
    z.rarity = 'rare';
    swing(5);
    check('I1 the boss lane: normal blows feed no soul, rare blows pay',
      normalSouls === 0 && (p.charges.get('soul') ?? 0) > 0 && !z.dead,
      `normal=${normalSouls}, elite=${p.charges.get('soul') ?? 0}, dead=${z.dead}`);
    // The training dummy wears def-level boss BY DESIGN (the rack's boss
    // stand-in) — the elite gate reads it as worthy, so the reliquary is
    // MEASURABLE at the plain rack dummy. Pinned so the quirk stays chosen.
    const w2 = makeSimWorld('juggernaut', 0x1a11);
    applyBuild(w2, {
      id: 'rig_i1b', classId: 'juggernaut', level: 16,
      skills: [{ id: 'cleave', level: 3 }, { id: 'soul_harvest', level: 3 }],
    } as BuildSpec, 7);
    const p2 = w2.player;
    const cleave2 = p2.skills.find(s => s?.def.id === 'cleave')!;
    const dummy = w2.createMonster('target_dummy', 7, 'enemy');
    dummy.pos = { x: p2.pos.x + 40, y: p2.pos.y };
    w2.actors.push(dummy);
    w2.executeSkill(p2, cleave2, dummy.pos); step(w2, 0.4);
    check('I1b the rack dummy counts as the boss it stands in for (soul per blow at the yard)',
      (p2.charges.get('soul') ?? 0) > 0, `souls=${p2.charges.get('soul') ?? 0}`);
  }

  // I2 — THE AMBIENT TRICKLE: Requiem carried on the bar sheds stray
  // wakeflames nearby on its own clock; the magnet scoops them into the
  // bank — the rite mourns alone. (Seeded: deterministic per seed.)
  {
    seedGlobalRandom(0x1a02);
    const w = makeSimWorld('juggernaut', 0x1a02);
    applyBuild(w, {
      id: 'rig_i2', classId: 'juggernaut', level: 12,
      attributes: { strength: 40, willpower: 40 },
      skills: [{ id: 'requiem', level: 3 }],
    } as BuildSpec, 7);
    step(w, 60);
    const banked = w.player.charges.get('wakeflame') ?? 0;
    check('I2 the ambient trickle: a carried Requiem banks wakeflame with no other source',
      banked > 0, `banked=${banked} after 60s`);
  }

  // I3 — THE INVERTED RATE: Deep Reserves' specialization price lands in
  // the host instance's own context (the drip clock multiplies it in — the
  // line the deep lane proved dead 26/26 now prices every bank).
  {
    const w = makeSimWorld('juggernaut', 0x1a03);
    applyBuild(w, {
      id: 'rig_i3', classId: 'juggernaut', level: 12,
      skills: [{ id: 'cindershell', level: 3, supports: [{ id: 'deep_reserves', level: 1 }] }],
    } as BuildSpec, 7);
    const p = w.player;
    const inst = p.skills.find(s => s?.def.id === 'cindershell')!;
    const rate = p.sheet.get('skillChargeRate', skillContextTags(inst.def), instanceMods(inst));
    check('I3 the inverted rate: Deep Reserves prices the bank at 0.85 in-context',
      Math.abs(rate - 0.85) < 1e-6, `rate=${rate.toFixed(3)}`);
  }

  // I4 — THE MALUS TOTALITY RULE: a socketed less-damage multiplier boards
  // the MINION's own sheet through the owner bake (constructs, children and
  // sequels inherit through the instance roll already).
  {
    const w = makeSimWorld('juggernaut', 0x1a04);
    const malus = {
      id: '__probe_malus__', name: '__probe_malus__', description: 'probe fixture',
      color: '#fff', mods: [mod('damage', 'more', -0.3)], weight: 0,
    } as (typeof SUPPORTS)[string];
    const inst = makeSkillInstance(SKILLS.wisp_call, 1, 3);
    inst.sockets[0] = { def: malus, level: 1 };
    const bare = makeSkillInstance(SKILLS.wisp_call, 1, 3);
    const m1 = w.createMonster('zombie', 5, 'enemy');
    const m0 = w.createMonster('zombie', 5, 'enemy');
    w.bakeMinionOwnerStats(m1, w.player, inst, 1);
    w.bakeMinionOwnerStats(m0, w.player, bare, 1);
    const withMalus = m1.sheet.get('damage');
    const bareDmg = m0.sheet.get('damage');
    check('I4 malus totality: the socketed −30% more reaches the minion sheet',
      Math.abs(withMalus / bareDmg - 0.7) < 1e-6,
      `bare=${bareDmg.toFixed(3)}, socketed=${withMalus.toFixed(3)}`);
  }

  // I5 — THE FEEDER LOCALITY: the strikes floor replaces the tag ban (a
  // never-striking stealth veil refuses structurally; a striking swing
  // fits), and the paid press genuinely mints cost-as-damage.
  {
    check('I5a mana_feeder refuses the never-striking (cloak), fits the striking (cleave)',
      supportFitsInst(SUPPORTS.mana_feeder, makeSkillInstance(SKILLS.cloak, 1, 3)) === false
      && supportFitsInst(SUPPORTS.mana_feeder, makeSkillInstance(SKILLS.cleave, 1, 3)) === true);
    const sess = makeProbeSession({ seeds: 2 });
    const feeder = probePair(sess, { skillId: 'cleave', supportId: 'mana_feeder', fit: 'host' });
    check('I5b the paid press mints cost-as-damage (cleave+mana_feeder reads EFFECTIVE)',
      feeder.result.verdict === 'effective',
      `${feeder.result.verdict}; moved: ${feeder.result.moved.map(m => m.key).join(',')}`);
  }

  // I6 — THE DISPLACEMENT GATE + THE TRUE RE-LUNGE: dash fits, the stealth
  // veil and the planted mark refuse; and with the graft socketed a dash
  // aimed PAST a flanking body bends to it — press-lunge and retargeted
  // echo both (the y-drift only the auto-aim can produce).
  {
    check('I6a closing_instinct fits dash, refuses cloak and mark (displaces gate)',
      supportFitsInst(SUPPORTS.closing_instinct, makeSkillInstance(SKILLS.dash, 1, 3)) === true
      && supportFitsInst(SUPPORTS.closing_instinct, makeSkillInstance(SKILLS.cloak, 1, 3)) === false
      && supportFitsInst(SUPPORTS.closing_instinct, makeSkillInstance(SKILLS.mark, 1, 3)) === false);
    const lunge = (withGem: boolean): number => {
      const w = makeSimWorld('juggernaut', 0x1a06);
      applyBuild(w, {
        id: 'rig_i6', classId: 'juggernaut', level: 12,
        attributes: { dexterity: 40 },
        skills: [{
          id: 'dash', level: 3,
          ...(withGem ? { supports: [{ id: 'closing_instinct', level: 1 }] } : {}),
        }],
      } as BuildSpec, 7);
      const p = w.player;
      const z = w.createMonster('zombie', 5, 'enemy');
      z.pos = { x: p.pos.x + 180, y: p.pos.y + 120 };
      w.actors.push(z);
      const inst = p.skills.find(s => s?.def.id === 'dash')!;
      const y0 = p.pos.y;
      w.useSkill(p, inst, { x: p.pos.x + 200, y: p.pos.y });
      step(w, 1.2);
      return Math.abs(p.pos.y - y0);
    };
    const bareDrift = lunge(false);
    const gemDrift = lunge(true);
    check('I6b the lunge bends to the flanking body only with the graft (press + echo)',
      bareDrift < 8 && gemDrift > 40,
      `bare y-drift=${bareDrift.toFixed(1)}, socketed=${gemDrift.toFixed(1)}`);
  }

  // I7 — THE UNMOORED GRAFT: the bare wall is the anchor it always was;
  // the grafted wall wears real weight and the mass fabric moves it.
  {
    const raise = (withGem: boolean): { moved: number; weight: number } => {
      const w = makeSimWorld('sorcerer', 0x1a07);
      applyBuild(w, {
        id: 'rig_i7', classId: 'sorcerer', level: 12,
        attributes: { intelligence: 40, willpower: 40 },
        skills: [{
          id: 'frost_wall', level: 3,
          ...(withGem ? { supports: [{ id: 'unmoored', level: 1 }] } : {}),
        }],
      } as BuildSpec, 7);
      const p = w.player;
      const inst = p.skills.find(s => s?.def.id === 'frost_wall')!;
      w.useSkill(p, inst, { x: p.pos.x + 80, y: p.pos.y });
      step(w, 1.2);
      const wall = w.actors.find(a => a.construct && a.sourceSkillId === 'frost_wall');
      if (!wall) return { moved: -1, weight: -1 };
      const x0 = wall.pos.x, y0 = wall.pos.y;
      w.pushActor(wall, 0, 400, p, inst);
      step(w, 0.8);
      return {
        moved: Math.hypot(wall.pos.x - x0, wall.pos.y - y0),
        weight: wall.effectiveWeight(),
      };
    };
    const bare = raise(false);
    const massed = raise(true);
    check('I7a the bare wall never moves (the anchor holds)',
      bare.moved >= 0 && bare.moved < 0.5, `moved=${bare.moved.toFixed(1)}`);
    check('I7b the unmoored wall wears weight 6 and a real shove moves it',
      massed.moved > 4 && Math.abs(massed.weight - 6) < 0.6,
      `moved=${massed.moved.toFixed(1)}, weight=${massed.weight.toFixed(2)}`);
    const wallInst = makeSkillInstance(SKILLS.frost_wall, 1, 3);
    check('I7c construct:massed holds only with the graft beside (self-lifting gate)',
      mechanismHolds('construct:massed', wallInst) === false
      && (wallInst.sockets[0] = { def: SUPPORTS.unmoored, level: 1 },
        mechanismHolds('construct:massed', wallInst)) === true
      && supportFitsInst(SUPPORTS.unmoored, makeSkillInstance(SKILLS.cleave, 1, 3)) === false);
  }
}

// === RIG J — the construct forward price (2026-07-22, the deck ruling) =====
// Constructs board host gems NATIVELY (the Resonance gate is summon-only —
// the differentiation is structural); the forwarded copy is PRICED by the
// kind's dial (CONSTRUCT_FORWARD_CFG), and the old parentSkill leak (a
// SECOND unpriced copy of every rideable gem riding the sheet into the
// castSkillId payload) is dead — forwarded sockets are the ONE road.

{
  type SimWorld = ReturnType<typeof makeSimWorld>;
  const step = (w: SimWorld, s: number): void => {
    for (let t = 0; t < s; t += 1 / 60) w.update(1 / 60);
  };
  const GEM_ID = '__probe_fwd__';
  SUPPORTS[GEM_ID] = {
    id: GEM_ID, name: GEM_ID, description: 'probe fixture', color: '#fff',
    requiresTags: ['spell'], mods: [mod('damage', 'more', 1.0)], weight: 0,
  } as (typeof SUPPORTS)[string];
  try {
    const raise = (withGem: boolean): { dealt: number; damage: number; scale?: number; leak: boolean } => {
      // SELF-CONTAINED STREAM (the reseed-per-world trap): the A/B fold read
      // below aggregates ~6s of rolled totem hits — upstream rigs' RNG
      // consumption (which shifts whenever CONTENT grows, e.g. new affix
      // families changing loot picks) must never wobble this ratio.
      seedGlobalRandom(0x1b01);
      const w = makeSimWorld('sorcerer', 0x1b01);
      applyBuild(w, {
        id: 'rig_j', classId: 'sorcerer', level: 12,
        attributes: { intelligence: 40, willpower: 40 },
        skills: [{
          id: 'flame_totem', level: 3,
          ...(withGem ? { supports: [{ id: GEM_ID, level: 1 }] } : {}),
        }],
      } as BuildSpec, 7);
      const p = w.player;
      // A tanky regen-less victim — the training dummy's 1500/s regen pins
      // its life at max and poisons any life-delta read (the trough trap).
      const z = w.createMonster('zombie', 40, 'enemy');
      z.pos = { x: p.pos.x + 150, y: p.pos.y };
      w.actors.push(z);
      const inst = p.skills.find(s => s?.def.id === 'flame_totem')!;
      w.useSkill(p, inst, z.pos);
      step(w, 0.9);
      const totem = w.actors.find(a => a.construct && a.sourceSkillId === 'flame_totem');
      const fwd = totem?.construct?.castInst?.sockets.find(s => s?.def.id === GEM_ID);
      const parentMods = totem?.sheet.getSourceMods('parentSkill') ?? [];
      const leak = parentMods.some(m => m.stat === 'damage' && m.kind === 'more');
      // Compare the actual minted child's damage fold, independent of
      // crit/burn timing during the live window. A second forwarded copy
      // would inflate this ratio just as it inflates a dealt packet.
      const damage = totem?.construct?.castInst
        ? skillDamageBands(totem, totem.construct.castInst).total.lo : 0;
      const l0 = z.life;
      step(w, 6);
      return { dealt: l0 - z.life, damage, scale: fwd?.forwardScale, leak };
    };
    const bare = raise(false);
    const gem = raise(true);
    check('J1 the forwarded copy wears the kind\'s price (totem lane 0.7)',
      gem.scale !== undefined && Math.abs(gem.scale - 0.7) < 1e-9, `scale=${gem.scale}`);
    check('J2 the parentSkill leak is dead (no second unpriced damage copy on the sheet)',
      !gem.leak);
    const ratio = gem.damage / Math.max(1, bare.damage);
    check('J3 the priced forward folds ONCE: +100% more scales the damage band by exactly ×1.7',
      bare.damage > 0 && Math.abs(ratio - 1.7) < 1e-9,
      `bare=${bare.damage.toFixed(2)}, gem=${gem.damage.toFixed(2)}, ×${ratio.toFixed(2)}`);
    check('J3b both totems deliver live damage and the supported totem deals more',
      bare.dealt > 0 && gem.dealt > bare.dealt,
      `bare=${bare.dealt.toFixed(0)}, gem=${gem.dealt.toFixed(0)}`);
  } finally {
    delete SUPPORTS[GEM_ID];
  }
  check('J4 fixtures cleaned', !SUPPORTS[GEM_ID]);
}

// === RIG K — the charge/cost economy instruments (2026-07-22, the user's
// (A)+(B) calls) ============================================================
// (A) THE MIXED-DIET RIG: comboVaried can never arm on a mono-skill bar
// (conditionRun demands three DISTINCT casts) — polyphony pairs field two
// derived fillers under the round-robin combo pilot. comboRepeated needed
// nothing: the solo mono-diet IS "all-same" (pinned so it stays true).
// (B) THE BLED HEAL HOST: a full pool clips every pour to zero landed —
// heal-tagged hosts probe at half vitals so their own pours price through
// life_gain (the unleash-salvo-of-mends class).

{
  check('K1a polyphony wears the mixed-diet shape (ostinato deliberately not)',
    pairShapeFor(SKILLS.firebolt, SUPPORTS.polyphony, 'host').comboDiet === true
    && pairShapeFor(SKILLS.firebolt, SUPPORTS.ostinato, 'host').comboDiet === undefined);
  const dietScen = probeScenario('firebolt', { id: 'polyphony', level: 1 }, {});
  const dietIds = (dietScen.build as BuildSpec).skills.map(s => s.id);
  check('K1b the diet scenario fields three distinct skills under the combo pilot',
    new Set(dietIds).size >= 3 && (dietScen.pilot as { kind: string }).kind === 'combo',
    dietIds.join(','));
  const kSess = makeProbeSession({ seeds: 2 });
  const varied = probePair(kSess, { skillId: 'firebolt', supportId: 'polyphony', fit: 'host' });
  check('K2 polyphony reads EFFECTIVE under the mixed diet (the variety arms on the host press)',
    varied.result.verdict === 'effective',
    `${varied.result.verdict}; moved: ${varied.result.moved.map(m => m.key).join(',')}`);
  check('K3a heal-tagged hosts wear the bled shape',
    pairShapeFor(SKILLS.mend, SUPPORTS.unleash, 'host').bled === true);
  // The lever is STRUCTURAL: the shape + the half-vitals build are what
  // (B) adds; WHICH heal hosts flip is the sweep's per-host empirical
  // answer (a big pour clips the whole deficit in both runs — honestly
  // inert there; streams and salvos price where headroom persists).
  const healScen = probeScenario('mend', { id: 'intensive_care', level: 1 }, {});
  check('K3b the heal-host scenario runs at half vitals, both runs (the bled world)',
    (healScen.build as BuildSpec).bled?.lifeFrac === 0.5 && healScen.id.includes('_bled'),
    healScen.id);
  const rep = probePair(kSess, { skillId: 'firebolt', supportId: 'ostinato', fit: 'host' });
  check('K4 ostinato reads EFFECTIVE under the solo mono-diet (repeated was always armed)',
    rep.result.verdict === 'effective',
    `${rep.result.verdict}; moved: ${rep.result.moved.map(m => m.key).join(',')}`);
}

// === RIG L — THE STANDING-SURFACE LAW (2026-07-22, zone grammar) ===========
// Time-evolution gems (breath/growth/spin/swing/emit) demand a surface
// that PERSISTS — native ground, or a surface-granting graft beside (the
// self-lift). The lift is HONEST: dropLingerField stamps the evolution
// payloads onto the granted field, so what the gate admits genuinely rides.

{
  type SimWorld = ReturnType<typeof makeSimWorld>;
  const step = (w: SimWorld, s: number): void => {
    for (let t = 0; t < s; t += 1 / 60) w.update(1 / 60);
  };
  const wail = makeSkillInstance(SKILLS.harrowing_wail, 1, 3);
  const groundHost = makeSkillInstance(SKILLS.befuddlement, 1, 3);
  check('L1 the surface mechanism: ground holds, a cone refuses, the granter lifts',
    mechanismHolds('surface', groundHost) === true
    && mechanismHolds('surface', wail) === false
    && (wail.sockets[0] = { def: SUPPORTS.no_mans_land, level: 1 },
      mechanismHolds('surface', wail)) === true);
  check('L2 tidal_ground refuses the bare cone, fits beside the granter, fits ground natively',
    supportFitsInst(SUPPORTS.tidal_ground, makeSkillInstance(SKILLS.harrowing_wail, 1, 3)) === false
    && supportFitsInst(SUPPORTS.tidal_ground, wail) === true
    && supportFitsInst(SUPPORTS.tidal_ground, groundHost) === true);

  // L3 — THE HONEST LIFT, live: a cone + No Man's Land + Tidal Ground
  // drops a field that BREATHES (radius walks the tide, 0.5 → 1.5 → home).
  {
    const w = makeSimWorld('juggernaut', 0x1c03);
    applyBuild(w, {
      id: 'rig_l3', classId: 'juggernaut', level: 16,
      skills: [{
        id: 'harrowing_wail', level: 3,
        supports: [{ id: 'no_mans_land', level: 1 }, { id: 'tidal_ground', level: 1 }],
      }],
    } as BuildSpec, 7);
    const p = w.player;
    const dummy = w.createMonster('target_dummy', 7, 'enemy');
    dummy.pos = { x: p.pos.x + 90, y: p.pos.y };
    w.actors.push(dummy);
    const inst = p.skills.find(s => s?.def.id === 'harrowing_wail')!;
    const z0 = w.zones.length;
    w.executeSkill(p, inst, dummy.pos);
    step(w, 0.4);
    const field = w.zones.slice(z0).find(z => (z.linger ?? 0) > 0 && z.sizeOver);
    const r1 = field?.radius ?? 0;
    step(w, 1.5);
    const r2 = field?.radius ?? 0;
    check('L3 the lifted field genuinely breathes (radius walks the tide)',
      !!field && r1 > 0 && Math.abs(r2 - r1) / r1 > 0.08,
      field ? `r ${r1.toFixed(1)} → ${r2.toFixed(1)}` : 'no lifted field with sizeOver found');
  }
}

// === RIG M — THE TALENT LANES (2026-10-01, the talent-gem pass) ============
// The talent fabric's conditions (docs/engine/talents.md) as probe
// treatments. What a rig CAN raise routes there: kill recency and
// vs:lowLife to the fodder pack, foes:near to live bodies, life:missing to
// the bled rig, lowMana to the drained rig, crit-gated procs to the
// crit_proc policy. What no rig raises on a given host blinds on THAT host
// only (the victim-status scope, the charge-gauge gate) — the hosts that
// feed the condition stay measured.

{
  const killRecencyGem: SupportDef = {
    id: '__probe_kill_recency', name: 'Kill Recency Probe', description: 'probe', color: '#fff',
    mods: [{ ...mod('damage', 'more', 0.25), when: 'recentlyKilled' }],
    weight: 5,
  };
  SUPPORTS[killRecencyGem.id] = killRecencyGem;
  const shape = (skill: string, gem: string) => pairShapeFor(SKILLS[skill], SUPPORTS[gem], 'host');
  const hm = shape('cleave', killRecencyGem.id);
  const ee = shape('firebolt', 'executioners_edge');
  const cf = shape('firebolt', 'crowd_favor');
  check('M1 kill recency and vs:lowLife ride the fodder pack; foes:near rides the wounding pack',
    KILL_RECENCY_CONDITIONS.includes('recentlyKilled')
    && hm.probe === 'live' && hm.pack === 'fodder'
    && ee.probe === 'live' && ee.pack === 'fodder'
    && cf.probe === 'live' && cf.pack === undefined,
    `${hm.probe}+${hm.pack} · ${ee.probe}+${ee.pack} · ${cf.probe}+${cf.pack}`);
  check('M2 life:missing joins the bled rig; plain damage stays at full vitals',
    shape('cleave', 'deaths_door').bled === true && shape('cleave', 'brutality').bled === undefined);
  const drScen = probeScenario('firebolt', { id: 'desperate_measures', level: 1 }, {});
  const drBled = (drScen.build as BuildSpec).bled;
  check('M3 the drained rig: a lowMana proc starts the pool UNDER the low-mana line, life untouched',
    shape('firebolt', 'desperate_measures').drained === true
    && shape('firebolt', 'brutality').drained === undefined
    && drBled?.manaFrac !== undefined && drBled.manaFrac < LOW_MANA_FRAC && drBled.lifeFrac === undefined
    && drScen.id.includes('_drained'),
    `manaFrac ${drBled?.manaFrac} vs line ${LOW_MANA_FRAC}; ${drScen.id}`);
  check('M4 policies: crit-gated procs escalate (fevered_hands, wrathful_edge); condition/victim-gated procs ride gated_proc',
    probePolicyFor(SUPPORTS.fevered_hands)?.name === 'crit_proc'
    && probePolicyFor(SUPPORTS.wrathful_edge)?.name === 'crit_proc'
    && probePolicyFor(SUPPORTS.frostbite_grip)?.name === 'gated_proc'
    && probePolicyFor(SUPPORTS.desperate_measures)?.name === 'gated_proc'
    && probePolicyFor(killRecencyGem)?.name === 'whittle'
    && probePolicyFor(SUPPORTS.executioners_edge)?.name === 'whittle'
    && probePolicyFor(SUPPORTS.crowd_favor) === undefined);
  const scope = (gem: string): string[] => [...(supVictimStatusScope(SUPPORTS[gem]) ?? [])].sort();
  check('M5 victim-status scopes: chill/frozen, hardCC through its status test, a proc vs gate; life and facing are not status-armed',
    scope('shatterglass').join(',') === 'chill,frozen'
    && scope('opportunists_blade').includes('frozen') && scope('opportunists_blade').includes('stun')
    && scope('frostbite_grip').join(',') === 'chill'
    && supVictimStatusScope(SUPPORTS.executioners_edge) === null
    && supVictimStatusScope(SUPPORTS.assassins_angle) === null);
  const statusRow = BLINDNESS_RULES.find(r => r.note.startsWith('victim-status scope'));
  const blindOn = (skill: string, gem: string): boolean => !!statusRow?.when(SKILLS[skill], SUPPORTS[gem]);
  check('M6 the status row is host-scoped: blind where the rig lays nothing, measured where the host chills or stuns (chill builds into frozen)',
    !!statusRow
    && blindOn('firebolt', 'shatterglass') && !blindOn('frostbolt', 'shatterglass')
    && blindOn('firebolt', 'opportunists_blade') && !blindOn('heavy_strike', 'opportunists_blade')
    && !blindOn('frostbolt', 'opportunists_blade')
    && blindOn('firebolt', 'frostbite_grip') && !blindOn('ice_spear', 'frostbite_grip'));
  check('M7 the charge-gauge row: At the Brink blind on a fury-less host, measured on a fury tap reaching five; a self-banking gem is never this class',
    chargeGaugeUnfed(SKILLS.firebolt, SUPPORTS.at_the_brink)
    && !chargeGaugeUnfed(SKILLS.frenzy, SUPPORTS.at_the_brink)
    && !chargeGaugeUnfed(SKILLS.firebolt, SUPPORTS.rising_chorus));
  // M8 — the lanes measure end to end on shipped pairs that read byte-INERT
  // under the plain dummy before this pass.
  const mSess = makeProbeSession({ seeds: 2 });
  const verdictOf = (skill: string, gem: string) =>
    probePair(mSess, { skillId: skill, supportId: gem, fit: 'host' }).result.verdict;
  const door = verdictOf('cleave', 'deaths_door');
  const desp = verdictOf('firebolt', 'desperate_measures');
  const hunt = verdictOf('cleave', killRecencyGem.id);
  check("M8 the lanes measure: Death's Door bled, Desperate Measures drained, kill-recency on fodder — all EFFECTIVE",
    door === 'effective' && desp === 'effective' && hunt === 'effective',
    `${door} · ${desp} · ${hunt}`);
  // M9 — the mana refill IS the cost lane's function: a gem whose whole
  // payload is a mana-restoring proc is cost-shaped (its cost_only = working).
  check('M9 a mana-refill proc gem is cost-shaped; a damage gem and a poise-refill proc are not',
    costFunctionSupport(SUPPORTS.desperate_measures)
    && costFunctionProc('proc_desperate_reserves') && !costFunctionProc('proc_shield_lesson')
    && !costFunctionSupport(SUPPORTS.brutality) && !costFunctionSupport(killRecencyGem));
  const refillRow = BLINDNESS_RULES.find(r => r.note.startsWith('mana refill'));
  check('M10 the unseen-refill row claims the mana-refill gem alone (a damage gem and a poise-refill gem stay measured)',
    !!refillRow && refillRow.when(SKILLS.teleport, SUPPORTS.desperate_measures)
    && !refillRow.when(SKILLS.teleport, SUPPORTS.brutality)
    && !refillRow.when(SKILLS.cleave, killRecencyGem));
  delete SUPPORTS[killRecencyGem.id];
}

console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
