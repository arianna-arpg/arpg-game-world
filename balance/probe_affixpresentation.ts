// ---------------------------------------------------------------------------
// PROBE: Affix "Show, Don't Tell" Presentation, HUD, Tooltips & Codex Parity
//
// Verifies that every affix, Relic, Unique, status, gauge, condition, and
// combat mechanic across Passes I–III communicates intuitively in play:
//   A. Registry census: every affix/Unique line resolves its MechanicTopic,
//      every conditional/gauge modifier carries a specific non-generic mark,
//      every affix proc resolves HUD/cast art, and stacking debuffs carry
//      progressive stackStage body intensification + ruptureFx.
//   B. Worn gear & Reliquary HUD Buff Strip: conditional and gauge affixes on
//      equipped items and active Relics light up on buffRows(player) with
//      provenance details, replicate over co-op snapshots, and clear on unequip.
//   C. Live combat counters & world bursts (zero text captions): Resonance
//      Chord, Tidal Mana, Brewed Readiness, and Bastion Mitigation surface on
//      the HUD, previewSkill, and world.flashes via registered MECHANIC_BURSTS.
//   D. Inspectable tooltips, tier badges, OrbReadout & Codex: dual-term affix
//      links (stat + gauge/status/condition), EXALT/SEALED/EX/CRAFT rules,
//      Codex Mechanics & Rarity Roll Potency entries, and Equilibrium Ward /
//      Bastion Life-orb readouts.
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { ITEM_BASES } from '../src/data/itembases';
import { ITEM_AFFIX_LIST, ITEM_AFFIXES } from '../src/data/itemaffixes';
import { AFFIX_PROC_DEFS } from '../src/data/affixProcs';
import { AFFIX_PASS2_PROC_DEFS } from '../src/data/affixProcsPass2';
import { UNIQUES } from '../src/data/uniques';
import { uniqueDefinitionLines } from '../src/engine/itemchoices';
import { formatModLine } from '../src/engine/items';
import { forgeItem } from '../src/engine/itemgen';
import { autoPlace } from '../src/engine/inventory';
import { passiveGateMark, procBuffLook } from '../src/data/buffLooks';
import { DEBUFF_LOOKS } from '../src/data/debuffLooks';
import { STATUS_DEFS } from '../src/engine/status';
import { SKILLS } from '../src/data/skills';
import { MECHANIC_BURSTS, mechanicBurst } from '../src/data/mechanicVisuals';
import { effectVoiceOf } from '../src/render/vis/effectVoice';
import '../src/render/vis/mechanicVisuals';
import { buffRows, buffRowDetails } from '../src/engine/buffPresentation';
import { previewSkill } from '../src/engine/skillPreview';
import { makeSkillInstance } from '../src/engine/skills';
import { applyHit, landLifeDamage } from '../src/engine/damage';
import { mod } from '../src/engine/stats';
import { serializeSnapshot, applySnapshot } from '../src/net/snapshot';
import { mechanicTitle, mechanicTopic, modifierLineTopic } from '../src/meta/mechanics';
import { itemModifierText, mechanicTooltip } from '../src/ui/mechanicReference';
import { inspectionLink } from '../src/ui/inspectableTooltips';
import { FEATURE, makeAccount } from '../src/meta/account';
import { codexEntries, codexFilter } from '../src/meta/codex';
import { OrbReadout } from '../src/ui/orbReadout';

bootSimEngine();

let passed = 0;
let failed = 0;
function check(label: string, ok: boolean, detail = ''): void {
  if (ok) {
    passed++;
    console.log(`PASS  ${label}${detail ? ' — ' + detail : ''}`);
  } else {
    failed++;
    console.error(`FAIL  ${label}${detail ? ' — ' + detail : ''}`);
  }
}

// ===========================================================================
// A. REGISTRY CENSUS: Topics, Gate Marks, Proc Cues & Stacking Debuff Stages
// ===========================================================================
{
  let missingTopics = 0;
  let genericMarks = 0;
  let snakeStatusLeaks = 0;
  for (const def of ITEM_AFFIX_LIST) {
    for (const ln of def.lines) {
      if (ln.local) continue;
      const key = modifierLineTopic(ln.stat);
      if (!mechanicTitle(key)) missingTopics++;
      if (ln.when || ln.unless || (ln.gauge && ln.gauge !== 'level')) {
        const mark = passiveGateMark({ stat: ln.stat, kind: ln.kind, value: 1, when: ln.when, unless: ln.unless, gauge: ln.gauge, gaugeAt: ln.gaugeAt });
        if (mark === 'rune') genericMarks++;
      }
      const txt = formatModLine(ln, 1);
      if (/per stack of [a-z]+_[a-z]+/.test(txt)) snakeStatusLeaks++;
    }
  }
  for (const u of Object.values(UNIQUES)) {
    for (const ln of uniqueDefinitionLines(u)) {
      if (ln.local) continue;
      if (!mechanicTitle(modifierLineTopic(ln.stat))) missingTopics++;
    }
  }
  check('A1 every non-local affix & Unique line resolves a MechanicTopic title', missingTopics === 0, `missing=${missingTopics}`);
  check('A2 every conditional & gauge affix line wears a specific non-generic gate icon', genericMarks === 0, `generic=${genericMarks}`);
  check('A3 status-stack gauge lines format human status labels (never snake_case IDs)', snakeStatusLeaks === 0, `leaks=${snakeStatusLeaks}`);

  const allAffixProcs = [...AFFIX_PROC_DEFS, ...AFFIX_PASS2_PROC_DEFS];
  const procArtOk = allAffixProcs.every(p => {
    if (!mechanicTopic('proc/' + p.id)) return false;
    if (p.effect.type === 'buff') return !!procBuffLook(p.id, p.effect.buff);
    if (p.effect.type === 'cast') return !!SKILLS[p.effect.cast.skillId];
    return !!(p.procCue && p.procCue.subject);
  });
  check('A4 all 11 Pass I & II affix procs resolve Codex topics and visual HUD/cast art', procArtOk, `procs=${allAffixProcs.length}`);

  const stackDebuffs = ['armor_shred', 'frailty', 'crit_vulnerability', 'time_rot'] as const;
  const debuffsOk = stackDebuffs.every(id => {
    const s = STATUS_DEFS[id];
    const look = DEBUFF_LOOKS[id];
    return !!s?.ruptureFx && !!look?.body?.stackStage && !!effectVoiceOf(s.ruptureFx);
  });
  check('A5 all 4 Pass II stacking debuffs carry progressive stackStage body art & ruptureFx', debuffsOk);

  const newBursts = ['triadChord', 'tidalHigh', 'tidalLow', 'bastionBrace', 'fermentRelease'] as const;
  const burstsOk = newBursts.every(k => Object.hasOwn(MECHANIC_BURSTS, k) && !!effectVoiceOf(mechanicBurst(k)));
  check('A6 all 5 new combat mechanic bursts resolve registered effectVoice painters', burstsOk);
}

// ===========================================================================
// B. WORN GEAR & RELIQUARY HUD BUFF STRIP + CO-OP SNAPSHOT PARITY
// ===========================================================================
const amuletBase = Object.values(ITEM_BASES).find(b => b.category === 'amulet')!.id;
const ringBase = Object.values(ITEM_BASES).find(b => b.category === 'ring')!.id;
const legsBase = Object.values(ITEM_BASES).find(b => b.category === 'legs')!.id;
{
  const w = makeSimWorld('magician', 0x411);
  const p = w.player;
  const condAffix = ITEM_AFFIX_LIST.find(a => (a.tags ?? []).includes('amulet') && a.lines.some(l => l.when === 'hasWard'))
    ?? ITEM_AFFIX_LIST.find(a => (a.tags ?? []).includes('amulet') && a.lines.some(l => !!l.when))!;
  const condWhen = condAffix.lines.find(l => !!l.when)!.when!;
  const gaugeAffix = ITEM_AFFIXES.gauge_ward100_spell
    ?? ITEM_AFFIX_LIST.find(a => (a.tags ?? []).includes('amulet') && a.lines.some(l => l.gauge === 'ward100'))!;
  const amulet = forgeItem({
    baseId: amuletBase,
    ilvl: 30,
    rarity: 'rare',
    affixes: [{ id: condAffix.id, tier: 0 }, { id: gaugeAffix.id, tier: 0 }],
  })!;
  w.meta.equipped.amulet = amulet;
  w.recalcPlayer();

  // Gate closed at 0 Ward -> hidden
  p.ward = 0;
  p.sheet.setConditions([]);
  p.sheet.setGauges([]);
  check('B1 worn gear conditional/gauge tiles stay hidden while inactive',
    !buffRows(p).some(r => r.id.startsWith('equip:amulet')));

  // Gate open with 320 Ward + condWhen -> visible with Worn gear provenance & gauge count 3
  p.ward = 320;
  p.sheet.setConditions(['hasWard', condWhen]);
  p.sheet.setGauges([['ward100', 3]]);
  const gearRows = buffRows(p).filter(r => r.id.startsWith('equip:amulet'));
  const wardScaleRow = gearRows.find(r => r.count === 3);
  const details = wardScaleRow ? buffRowDetails(p, wardScaleRow) : [];
  check('B2 worn gear conditional & gauge affixes light up on Buff Strip with item provenance',
    gearRows.length >= 2 && !!wardScaleRow && details.some(d => d.includes('Worn gear')),
    `rows=${gearRows.length}, count=${wardScaleRow?.count}`);

  // Co-op snapshot parity
  const client = makeSimWorld('magician', 0x412);
  applySnapshot(client, JSON.parse(JSON.stringify(serializeSnapshot(w, 1))));
  const remoteRow = buffRows(client.player).find(r => r.id === wardScaleRow?.id);
  check('B3 co-op mirror preserves worn-gear Buff Strip row, count, and hover details',
    remoteRow?.count === 3 && buffRowDetails(client.player, remoteRow!).some(d => d.includes('Worn gear')));

  // Unequip clears immediately
  delete w.meta.equipped.amulet;
  w.recalcPlayer();
  check('B4 unequipping the item immediately clears its Buff Strip gates',
    !buffRows(p).some(r => r.id.startsWith('equip:amulet')));

  // Seated Reliquary idol with conditional modifier lights up with Reliquary provenance
  const rw = makeSimWorld('magician', 0x413);
  const rp = rw.player;
  rw.account.features.add(FEATURE.RELIQUARY);
  rw.account.features.add(FEATURE.RELIQUARY_RING);
  rw.account.features.add(FEATURE.ORACLE_STONE);
  rw.account.ledger.oracle_rescued = 1;
  rw.loadZone('lastlight');
  rp.pos = { ...rw.stationAnchor('oracle')!.pos };
  const relicCond = ITEM_AFFIXES.relic_planted
    ?? ITEM_AFFIX_LIST.find(a => (a.tags ?? []).includes('relic') && a.lines.some(l => !!l.when))!;
  const relicWhen = relicCond.lines.find(l => !!l.when)!.when!;
  const relic = forgeItem({
    baseId: 'relic_charm', ilvl: 12, rarity: 'magic',
    affixes: [{ id: relicCond.id, tier: 0 }],
  })!;
  rw.meta.relicEnabled = true;
  autoPlace(rw.meta.items, relic);
  rw.applyAction(rw.localSeat, { t: 'containerPlace', container: 'reliquary', uid: relic.uid });
  rp.sheet.setConditions([relicWhen]);
  const relicRow = buffRows(rp).find(r => r.id.startsWith('container:reliquary:'));
  const relicDet = relicRow ? buffRowDetails(rp, relicRow) : [];
  check('B5 seated Reliquary conditional idol lights up on Buff Strip with Reliquary provenance',
    !!relicRow && relicDet.some(d => d.includes('Reliquary')));
}

// ===========================================================================
// C. RESONANCE CHORD, TIDAL MANA, BREWED READINESS & BASTION WORLD BURSTS
// ===========================================================================
{
  const w = makeSimWorld('magician', 0x522);
  const p = w.player;
  const dummy = w.createMonster('zombie', 20, 'enemy');
  dummy.brain = undefined;
  dummy.pos = { x: p.pos.x + 60, y: p.pos.y };
  dummy.sheet.setSource('rig', [mod('life', 'override', 50000), mod('evasion', 'override', 0)]);
  dummy.fillResources();
  w.actors.push(dummy);

  // Equip Chord + Tidal + Ferment + Bastion via forged items so passiveBuffGrants sees real gear
  const chordRing = forgeItem({
    baseId: ringBase, ilvl: 30, rarity: 'rare',
    affixes: [{ id: 'chord_power', tier: 0 }, { id: 'tidal_pendulum', tier: 0 }],
  })!;
  const chronoAmulet = forgeItem({
    baseId: amuletBase, ilvl: 30, rarity: 'rare',
    affixes: [{ id: 'exp_amulet_chrono_ferment', tier: 0 }],
  })!;
  const bastionLegs = forgeItem({
    baseId: legsBase, ilvl: 30, rarity: 'rare',
    affixes: [{ id: 'exp_legs_enduring_stride', tier: 0 }],
  })!;
  w.meta.equipped.ring1 = chordRing;
  w.meta.equipped.amulet = chronoAmulet;
  w.meta.equipped.legs = bastionLegs;
  w.recalcPlayer();

  // 1) Resonance Chord: 2 notes -> HUD counter = 2 with Fire/Cold note detail; 3rd note -> triadChord burst
  w.flashes.length = 0;
  applyHit(p, dummy, { amounts: { fire: 40 }, crit: false, tags: new Set(['spell', 'fire']), sourceName: 'Probe' });
  applyHit(p, dummy, { amounts: { cold: 40 }, crit: false, tags: new Set(['spell', 'cold']), sourceName: 'Probe' });
  const chordRow = buffRows(p).find(r => r.id === 'passive:chord');
  const chordDet = chordRow ? buffRowDetails(p, chordRow) : [];
  check('C1 Resonance Chord surfaces on Buff Strip with count, decay timer & last-note detail',
    chordRow?.count === 2 && (chordRow.remaining ?? 0) > 5 && chordDet.some(d => d.includes('Cold')),
    `count=${chordRow?.count}, det=${chordDet.join(' | ')}`);

  applyHit(p, dummy, { amounts: { lightning: 40 }, crit: false, tags: new Set(['spell', 'lightning']), sourceName: 'Probe' });
  w.update(1 / 60);
  check('C2 resolving 3-note Triadic Chord emits mechanic:triadChord flash without text captions',
    w.flashes.some(f => f.fx === mechanicBurst('triadChord')),
    `flashes=${w.flashes.map(f => f.fx).join(',')}`);

  // 2) Tidal Mana Pendulum: High Tide -> Low Tide crossing emits tidalLow + Buff Strip counter
  w.flashes.length = 0;
  p.mana = p.maxMana();
  p.sampleTidalMana();
  p.mana = p.maxMana() * 0.20;
  p.sampleTidalMana();
  w.update(1 / 60);
  const tidalRow = buffRows(p).find(r => r.id === 'passive:tidalSwings');
  const tidalDet = tidalRow ? buffRowDetails(p, tidalRow) : [];
  check('C3 Tidal Mana crossing surfaces on Buff Strip with Low Tide detail & emits mechanic:tidalLow',
    tidalRow?.count === 1 && tidalDet.some(d => d.includes('Low Tide')) && w.flashes.some(f => f.fx === mechanicBurst('tidalLow')));

  // 3) Brewed Readiness: >8s cooldown slotted art steeping 3.2 intervals (32s on 10s cd) -> Buff Strip + previewSkill + fermentRelease burst
  const fermentSlam = makeSkillInstance({
    ...SKILLS.cleave,
    id: 'probe_ferment_slam',
    manaCost: 0,
    useTime: 0,
    cooldown: 10,
    requirements: undefined,
  });
  p.skills[0] = fermentSlam;
  p.cooldowns.clear();
  p.casting = null;
  p.useLock = 0;
  p.updateTimers(32);
  const fermRow = buffRows(p).find(r => r.id === 'ferment:probe_ferment_slam');
  const prevRow = previewSkill(p, fermentSlam).rows.find(r => r.key === 'brewedReadiness');
  check('C4 Brewed Readiness surfaces per-skill steep stacks on Buff Strip and live previewSkill row',
    fermRow?.count === 3 && !!prevRow && prevRow.value.startsWith('3 / 5 stacks') && (prevRow.note ?? '').includes('per 10s ready'),
    `hud=${fermRow?.count}, preview=${prevRow?.value} | ${prevRow?.note}`);

  w.flashes.length = 0;
  const fired = w.useSkill(p, fermentSlam, dummy.pos);
  check('C5 unleashing a steeped Brewed Readiness skill emits mechanic:fermentRelease and resets steep counter',
    fired && w.flashes.some(f => f.fx === mechanicBurst('fermentRelease')) && !buffRows(p).some(r => r.id === 'ferment:probe_ferment_slam'));

  // 4) Bastion Mitigation: threshold-crossing wound emits mechanic:bastionBrace
  w.flashes.length = 0;
  w.time += 2;
  p.fillResources();
  const maxL = p.maxLife();
  p.life = maxL * p.lowLifeLine() + 5;
  landLifeDamage(p, 15);
  w.update(1 / 60);
  check('C6 Bastion Mitigation blunting a low-life wound emits mechanic:bastionBrace',
    !p.dead && w.flashes.some(f => f.fx === mechanicBurst('bastionBrace')));
}

// ===========================================================================
// D. INSPECTABLE TOOLTIPS, TIER BADGES, ORB READOUT & CODEX ENTRIES
// ===========================================================================
{
  const chordLine = { stat: 'critMulti', kind: 'flat' as const, gauge: 'chord' };
  const chordHtml = itemModifierText(formatModLine(chordLine, 0.18), chordLine);
  check('D1 gauge affix line links BOTH stat topic and rule/triadicChord inline',
    chordHtml.includes('data-inspect-topic="stat/critMulti"') && chordHtml.includes('data-inspect-topic="rule/triadicChord"'));

  const statusGaugeLine = { stat: 'damage', kind: 'increased' as const, gauge: 'status:time_rot' };
  const statusGaugeTxt = formatModLine(statusGaugeLine, 0.12);
  const statusGaugeHtml = itemModifierText(statusGaugeTxt, statusGaugeLine);
  check('D2 status-stack gauge line prints "Time Rot" and links BOTH stat/damage & status/time_rot',
    statusGaugeTxt.includes('per stack of Time Rot')
    && statusGaugeHtml.includes('data-inspect-topic="stat/damage"')
    && statusGaugeHtml.includes('data-inspect-topic="status/time_rot"'));

  const ruleIds = [
    'exaltedAffix', 'sealedAffix', 'exquisiteAffix', 'craftedAffix', 'rollPotency',
    'equilibriumWard', 'bastionThreshold', 'brewedReadiness', 'triadicChord', 'tidalPendulum',
  ] as const;
  const acct = makeAccount();
  const refEntries = codexEntries(acct, 'reference');
  const allRulesIndexed = ruleIds.every(id => {
    const key = 'rule/' + id;
    const tip = mechanicTooltip(key);
    const link = inspectionLink(key, 'BADGE');
    const found = codexFilter(refEntries, { query: mechanicTopic(key)?.title ?? '', tags: [], status: 'all' });
    return !!tip && link.includes(`data-inspect-topic="${key}"`) && found.some(e => e.mechanic === key);
  });
  check('D3 all 10 itemization & combat rules resolve inspectable tooltips and Codex search hits', allRulesIndexed);

  const rarityEntries = codexEntries(acct, 'rarities');
  const rareEntry = rarityEntries.find(e => e.key === 'rarities:rare');
  check('D4 Codex Bestiary -> Rarity documents Innate Roll Potency and links rule/rollPotency',
    !!rareEntry && rareEntry.facts.some(f => f.label === 'Innate Roll Potency' && f.value === '+0.65')
    && (rareEntry.related ?? []).includes('rule/rollPotency'));

  // Headless DOM check for OrbReadout Equilibrium Ward & Bastion state
  {
    const hadDoc = typeof document !== 'undefined';
    if (!hadDoc) {
      interface MiniNode {
        children: Array<MiniNode | string>;
        hidden: boolean;
        className: string;
        namespaceURI: string;
        data?: string;
        style: { transform: string; setProperty(): void };
        setAttribute(): void;
        append(...items: Array<MiniNode | string>): void;
        replaceChildren(...items: Array<MiniNode | string>): void;
        readonly textContent: string;
      }
      const mkNode = (ns = ''): MiniNode => ({
        children: [], hidden: false, className: '', namespaceURI: ns,
        style: { transform: '', setProperty() {} },
        setAttribute() {},
        append(...items) { this.children.push(...items); },
        replaceChildren(...items) { this.children = [...items]; },
        get textContent(): string {
          if (this.data !== undefined) return this.data;
          return this.children.map(c => typeof c === 'string' ? c : (c.hidden ? '' : c.textContent)).join(' ');
        },
      });
      (globalThis as unknown as { document: unknown }).document = {
        createElement: () => mkNode(),
        createElementNS: (ns: string) => mkNode(ns),
        createTextNode: (data: string) => Object.assign(mkNode(), { data }),
      };
    }
    try {
      const w = makeSimWorld('warrior', 0x633);
      const p = w.player;
      p.sheet.setSource('orbProbe', [
        mod('wardThreshold', 'flat', 60),
        mod('wardPerSec', 'flat', 8),
        mod('bastionMitigation', 'flat', 0.25),
      ]);
      p.ward = 60;
      p.life = p.maxLife() * 0.20;
      const host = document.createElement('div');
      const readout = new OrbReadout(host, 'life');
      readout.update(p, w);
      const txt = host.textContent ?? '';
      check('D5 Life/Ward OrbReadout surfaces Equilibrium Ward floor, Ward regen/s & Low-Life Bastion %',
        txt.includes('Equilibrium 60') && txt.includes('8.0/s') && txt.includes('Bastion −25%'),
        txt);
    } finally {
      if (!hadDoc) delete (globalThis as unknown as { document?: unknown }).document;
    }
  }
}

console.log(`\n=== AFFIX PRESENTATION PROBE SUMMARY: ${passed} passed, ${failed} failed ===`);
if (failed > 0) process.exit(1);
