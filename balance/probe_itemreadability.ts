// Regression gate for earned opening progression and readable world drops.
import { makeSimWorld } from '../src/sim/arena';
import { CLASSES, PROGRESSION } from '../src/data/classes';
import { classStartNode } from '../src/data/passives';
import { ITEM_BASES } from '../src/data/itembases';
import { ITEM_AFFIXES } from '../src/data/itemaffixes';
import { describeItem } from '../src/engine/itemgen';
import { formatRollWindow, ITEM_CFG, roundStatValue } from '../src/engine/items';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { VESTIGES } from '../src/data/vestiges';
import { makeSkillGem } from '../src/engine/skills';
import { menuFold } from '../src/engine/menu';
import '../src/data/menu';
import { ownedUnlockById } from '../src/meta/unlocks';
import { MERC_CFG } from '../src/meta/mercs';
import { serializeSnapshot, applySnapshot } from '../src/net/snapshot';
import { captureZoneContents, restoreZoneContents } from '../src/engine/zonecontents';
import { makeMemoryItem, MEMORY_KINDS } from '../src/engine/memories';
import { ESSENCES } from '../src/data/essences';
import { configureInspection, inspectionEnabled, inspectionGestureHeld, onInspectionChange, setInspectionPadHeld } from '../src/ui/inspectionMode';
import { makeSettings } from '../src/meta/settings';
import { Renderer } from '../src/render/renderer';
import { GROUND_ITEM_SYMBOLS, groundDropLabelAlpha } from '../src/render/groundItems';
import { VIS_CFG } from '../src/render/vis/visConfig';
import type { ItemInstance } from '../src/engine/items';
import type { World } from '../src/engine/world';

let failed = 0;
const check = (label: string, ok: boolean) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`);
  if (!ok) failed++;
};

for (const cls of CLASSES) {
  const w = makeSimWorld(cls.id, 0x1c0);
  const attention = () => menuFold({ account: w.account, world: w, seat: w.localSeat,
    pageOpen: () => false, ownedUnlock: ownedUnlockById(w.account) })
    .entries.find(e => e.def.id === 'passives')!.attention.pips;
  check(`${cls.id}: starts with zero spendable points, no passive pip and a free root`,
    w.meta.passivePoints === 0 && attention() === 0 && w.meta.allocated.has(classStartNode(cls.id)));
  w.grantXp(w.meta.xpNeeded - 1);
  check(`${cls.id}: partial XP leaves points and attention quiet`, w.player.level === 1 && w.meta.passivePoints === 0 && attention() === 0);
  w.grantXp(1);
  check(`${cls.id}: first level-up grants exactly one point and its pip`, w.player.level === 2 && w.meta.passivePoints === 1 && attention() === 1);
  w.grantXp(w.meta.xpNeeded + PROGRESSION.xpForLevel(3));
  check(`${cls.id}: multiple levels grant the configured budget`, w.player.level === 4 && w.meta.passivePoints === PROGRESSION.passivePointsAtLevel(4));
}
check('mercenary level-one and level-two budgets match earned player points',
  MERC_CFG.scale.passiveBudget(1) === 0 && MERC_CFG.scale.passiveBudget(2) === 1);

const host = makeSimWorld('warrior', 0x1c0);
// Roll windows must follow the actual stored affix tier, even when the same
// instance gains an Exalted crown without changing its normalized rolls.
const family = Object.values(ITEM_AFFIXES).find(f => f.tiers.some(t => t.ranges[0][0] !== t.ranges[0][1]))!;
const tierIndex = family.tiers.findIndex(t => t.ranges[0][0] !== t.ranges[0][1]);
const rangeItem: ItemInstance = {uid:7700, name:'Test ring', baseId:'ring_mi_gnoll', rarity:'rare', ilvl:30, tier:3,
  baseRoll:0.5, implicitRolls:[], affixes:[{id:family.id,tier:tierIndex,rolls:[0.5]}]};
const rangeOnly = (_:string, _line?:unknown, range?:string) => range ?? '';
for (const exalted of [false,true]) {
  rangeItem.affixes[0].exalted = exalted;
  const [lo,hi] = family.tiers[tierIndex].ranges[0];
  const lift = exalted ? 1+ITEM_CFG.exalted.rangeLift : 1;
  const expected = formatRollWindow(family.lines[0],roundStatValue(lo*lift),roundStatValue(hi*lift));
  check('advanced affix window at stored tier, exalted='+exalted, describeItem(rangeItem,rangeOnly,true).affix[0].text===expected);
  check('compact description excludes the window', describeItem(rangeItem,rangeOnly).affix[0].text==='');
}
check('descending penalties and fixed affix endpoints keep their units',
  formatRollWindow({stat:'life',kind:'increased'},-0.05,-0.15)==='-15%–-5%'
  && formatRollWindow({stat:'life',kind:'flat'},4,4)==='Fixed at 4');
let uid = 0;
for (const category of ['helmet', 'legs', 'chest', 'boots', 'ring']) {
  const base = Object.values(ITEM_BASES).find(b => b.category === category)!;
  const item: ItemInstance = { uid: ++uid, baseId: base.id, ilvl: 1, tier: 1, rarity: 'common',
    name: base.name, baseRoll: 0, implicitRolls: [], affixes: [] };
  host.drops.push({ pos: { x: uid * 40, y: 80 }, bob: 0, bornAt: 0, item: { kind: 'gear', item } });
}
host.drops.push({ pos: { x: 240, y: 80 }, bob: 0, bornAt: 0, item: { kind: 'skill', inst: makeSkillGem(SKILLS.cleave, 1, 'common') } });
const support = Object.values(SUPPORTS)[0];
host.drops.push({ pos: { x: 280, y: 80 }, bob: 0, bornAt: 0, item: { kind: 'support', gem: { def: support, level: 1 } } });
const vestige = Object.values(VESTIGES)[0];
host.drops.push({ pos: { x: 320, y: 80 }, bob: 0, bornAt: 0, item: { kind: 'vestige', id: vestige.id, count: 1 } });
const essenceId = Object.keys(ESSENCES)[0] as keyof typeof ESSENCES;
host.drops.push({ pos: { x: 360, y: 80 }, bob: 0, bornAt: 0, item: { kind: 'essence', essence: essenceId, count: 2 } });
const roughMem = makeMemoryItem('rough', [{ d: 'zombie', s: 42 }]);
host.drops.push({ pos: { x: 400, y: 80 }, bob: 0, bornAt: 0, item: { kind: 'gear', item: roughMem } });

// Run the actual drop painter with a recording Canvas surface. This catches
// missing shell fields at the consumption point, rather than testing a copy.
function createDropRenderer(): { renderer: { ctx: unknown; drawDrops(w: World): void }; take(): { text: string[]; shapes: unknown[][]; styles: string[] } } {
  let text: string[] = [], shapes: unknown[][] = [], styles: string[] = [];
  const state: Record<string, unknown> = {
    fillText: (s: string) => { text.push(s); styles.push(String(state.fillStyle ?? '')); },
    measureText: (s: string) => ({ width: s.length * 7 }),
  };
  const ctx = new Proxy(state, { get: (o, key) => key in o ? o[key as keyof typeof o]
    : (...args: unknown[]) => shapes.push([String(key), ...args]) });
  const renderer = Object.create(Renderer.prototype) as { ctx: unknown; drawDrops(w: World): void };
  renderer.ctx = ctx;
  return {
    renderer,
    take: () => {
      const out = { text, shapes, styles };
      text = []; shapes = []; styles = [];
      return out;
    },
  };
}
function paint(w: World, drops = w.drops): { text: string[]; shapes: unknown[][]; styles: string[] } {
  const { renderer, take } = createDropRenderer();
  const previous = w.drops;
  try { w.drops = drops; renderer.drawDrops(w); }
  finally { w.drops = previous; }
  return take();
}
const hostPaint = paint(host);
const gear = host.drops.slice(0, 5).map(d => paint(host, [d]));
const paths = gear.map(p => JSON.stringify(p.shapes.filter(s => ['moveTo','lineTo','arc'].includes(String(s[0])))));
check('equipment categories have distinct low-detail silhouettes', new Set(paths).size === gear.length && paths.every(p => p !== '[]'));
check('equipment symbols have no tile frames (only the temporary name pill)', gear.every(p =>
  !p.shapes.some(s => s[0] === 'strokeRect') && p.shapes.filter(s => s[0] === 'fillRect').length === 1));
check('every equipment category has a ground symbol', Object.values(ITEM_BASES).every(b => !!GROUND_ITEM_SYMBOLS[b.category]));
const gems = host.drops.filter(d => d.item.kind === 'skill' || d.item.kind === 'support').map(d => paint(host,[d]));
check('fresh skill/support gems use diamonds with temporary pill labels and no initials inside the symbol',
  gems[0].text.length === 1 && gems[0].text[0] === 'Cleave'
  && gems[1].text.length === 1 && gems[1].text[0] === support.name
  && gems.every(p => p.shapes.some(s => s[0] === 'rotate' && s[1] === Math.PI / 4)));
check('support hollow core distinguishes the two gem shapes alongside the pill',
  gems[0].shapes.filter(s => s[0] === 'fillRect').length === 2 && gems[1].shapes.filter(s => s[0] === 'fillRect').length === 3);
check('gems retain separated outer rings instead of bare currency glyphs', gems.every(p => p.shapes.filter(s => s[0] === 'strokeRect').length === 2));
check('ground markers stay near their original footprint', VIS_CFG.drops.gearHalf <= 9 && VIS_CFG.drops.gearUniqueHalf <= 12
  && VIS_CFG.drops.skillHalf <= 6.5 && VIS_CFG.drops.supportHalf <= 5);
check('vestiges and essences stay glyph-only on drop without pill clutter',
  hostPaint.text.includes(vestige.glyph) && !hostPaint.text.includes(vestige.name)
  && !hostPaint.text.some(t => t.startsWith(ESSENCES[essenceId].label)));
const memPaint = paint(host, [host.drops[host.drops.length - 1]]);
check('ground Rough Memory wears its MEMORY_KINDS tint on both sigil and pill label',
  memPaint.text.includes(MEMORY_KINDS.rough.glyph) && memPaint.text.includes('Rough Memory')
  && memPaint.styles.every(c => c === MEMORY_KINDS.rough.color));

const snap = JSON.parse(JSON.stringify(serializeSnapshot(host, 1)));
const client = makeSimWorld('warrior', 0x1c1);
applySnapshot(client, snap);
check('co-op snapshot round-trip draws exactly the same symbols and names', JSON.stringify(paint(client)) === JSON.stringify(hostPaint));
check('co-op snapshot preserves stable numeric drop IDs across wire replacement',
  snap.drops.every((d: { motionId?: unknown }) => typeof d.motionId === 'number')
  && client.drops.every((d, i) => d.id === snap.drops[i].motionId));

// Temporary fade-out + Inspect hold & release re-fade lifecycle:
const D = VIS_CFG.drops;
check('alpha helper holds primary labels, fades smoothly, and stays 0 past fade',
  groundDropLabelAlpha(1.0, 0, -Infinity, false, true, D.labelHoldSec, D.labelResetHoldSec, D.labelFadeSec) === 1
  && groundDropLabelAlpha(D.labelHoldSec + D.labelFadeSec * 0.5, 0, -Infinity, false, true, D.labelHoldSec, D.labelResetHoldSec, D.labelFadeSec) > 0.4
  && groundDropLabelAlpha(D.labelHoldSec + D.labelFadeSec + 0.1, 0, -Infinity, false, true, D.labelHoldSec, D.labelResetHoldSec, D.labelFadeSec) === 0
  && groundDropLabelAlpha(10.5, 10.5, 10.0, false, false, D.labelHoldSec, D.labelResetHoldSec, D.labelFadeSec) === 0);

const session = createDropRenderer();
host.time = D.labelHoldSec + D.labelFadeSec + 1;
session.renderer.drawDrops(host);
const faded = session.take();
check('aged ground items fade all pill labels away while keeping floor symbols/sigils',
  !faded.text.includes('Cleave') && !faded.text.includes('Rough Memory')
  && faded.text.includes(vestige.glyph) && faded.text.includes(MEMORY_KINDS.rough.glyph));

try {
  setInspectionPadHeld(true);
  session.renderer.drawDrops(host);
  const held = session.take();
  check('holding Inspect reveals ALL ground item labels, including currencies and vestiges',
    held.text.includes('Cleave') && held.text.includes(support.name)
    && held.text.includes('Rough Memory') && held.text.includes(vestige.name)
    && held.text.includes(`${ESSENCES[essenceId].label} ×2`));

  setInspectionPadHeld(false);
  session.renderer.drawDrops(host);
  const lingering = session.take();
  check('releasing Inspect resets the review linger window so a quick tap remains legible',
    lingering.text.includes('Cleave') && lingering.text.includes(vestige.name));

  // Currency spawned AFTER Inspect was released must stay glyph-only (no bleed from prior resetAt):
  host.time += 0.25;
  host.drops.push({ pos: { x: 440, y: 80 }, bob: 0, bornAt: host.time, item: { kind: 'essence', essence: essenceId, count: 5 } });
  session.renderer.drawDrops(host);
  const postReleaseCurrency = session.take();
  host.drops.pop();
  check('currencies dropped after releasing Inspect stay glyph-only during an earlier reset linger',
    postReleaseCurrency.text.includes('×5') && !postReleaseCurrency.text.includes(`${ESSENCES[essenceId].label} ×5`)
    && postReleaseCurrency.text.includes(vestige.name));

  host.time += D.labelResetHoldSec + D.labelFadeSec + 0.2;
  session.renderer.drawDrops(host);
  const refaded = session.take();
  check('after the reset linger + fade elapses, all ground labels fade cleanly back out',
    !refaded.text.includes('Cleave') && !refaded.text.includes(vestige.name));

  // Zone transitions clear any lingering Inspect release window so revisited zones stay quiet:
  setInspectionPadHeld(true);
  session.renderer.drawDrops(host);
  session.take();
  setInspectionPadHeld(false);
  session.renderer.drawDrops(host);
  session.take();
  const nextZoneWorld = makeSimWorld('warrior', 0x1c3);
  nextZoneWorld.time = host.time + 0.2;
  restoreZoneContents(nextZoneWorld, captureZoneContents(host));
  session.renderer.drawDrops(nextZoneWorld);
  const nextZonePaint = session.take();
  check('entering another zone clears prior Inspect release linger on revisited floor drops',
    !nextZonePaint.text.includes('Cleave') && !nextZonePaint.text.includes(vestige.name));
} finally {
  setInspectionPadHeld(false);
}

// Inspection state machine notifies listeners on gesture hold/release even when inspectionAlways is ON:
{
  let changes = 0;
  onInspectionChange(() => { changes++; });
  configureInspection({ ...makeSettings(), inspectionAlways: true });
  const before = changes;
  setInspectionPadHeld(true);
  const afterHold = changes;
  const heldState = inspectionEnabled() && inspectionGestureHeld();
  setInspectionPadHeld(false);
  const afterRelease = changes;
  const releasedState = inspectionEnabled() && !inspectionGestureHeld();
  configureInspection(makeSettings());
  check('onInspectionChange fires on gesture hold and release even while inspectionAlways is true',
    heldState && releasedState && afterHold > before && afterRelease > afterHold);
}

// Zone-memory revisit keeps previously left-behind floor loot quietly faded until Inspect is held:
host.time = 0;
const savedZone = captureZoneContents(host);
const revisited = makeSimWorld('warrior', 0x1c2);
restoreZoneContents(revisited, savedZone);
const revisitPaint = paint(revisited);
check('revisited zone-memory drops stay quietly faded until Inspect is held',
  revisited.drops.length === host.drops.length && !revisitPaint.text.includes('Cleave') && !revisitPaint.text.includes('Rough Memory'));

// Older snapshots have no new visual metadata; fallback still paints safely.
host.time = 0;
applySnapshot(client, snap);
for (const drop of snap.drops) { delete drop.baseId; delete drop.born; if (drop.kind !== 'gear') delete drop.name; }
applySnapshot(client, snap);
check('missing optional wire metadata still renders a fallback symbol', paint(client).shapes.some(s => s[0] === 'lineTo'));

console.log(failed ? `${failed} FAILED` : 'ALL PASS');
process.exit(failed ? 1 : 0);
