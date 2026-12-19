import { supportMeters, type SupportMark } from '../../engine/supportPresentation';
import type { BuffRow } from '../../engine/buffPresentation';
import type { ProcCueRow } from '../../engine/procCues';
import { CHARGE_DEFS } from '../../engine/charges';
import { instanceChargeCost, instanceMeta, type SkillInstance } from '../../engine/skills';
import type { BuffIconRect } from './buffIcons';
import { VIS_CFG } from './visConfig';
import { supportCounterLayout, type CounterLink } from './supportCounterLayout';

export interface BuffMagazine { buff: BuffRow; bank: ProcCueRow; rect: BuffIconRect; }
export interface SupportMeterEntry { mark: SupportMark; rect: BuffIconRect; slotIndex: number; meterIndex: number; }
export interface BuffAddendumResult {
  readonly strip: readonly BuffRow[];
  readonly stored: ReadonlyMap<string, ProcCueRow>;
  readonly legacyBanks: readonly ProcCueRow[];
  readonly meters: readonly SupportMeterEntry[];
  readonly magazines: readonly BuffMagazine[];
  readonly links: readonly CounterLink[];
  readonly clearance: number;
  readonly combo?: BuffIconRect;
}

const EMPTY_LIST = Object.freeze([] as never[]);
const EMPTY_STORED_MAP: ReadonlyMap<string, ProcCueRow> = new Map();
const EMPTY_ADDENDUM: BuffAddendumResult = Object.freeze({
  strip: EMPTY_LIST,
  stored: EMPTY_STORED_MAP,
  legacyBanks: EMPTY_LIST,
  meters: EMPTY_LIST,
  magazines: EMPTY_LIST,
  links: EMPTY_LIST,
  clearance: VIS_CFG.buffIcons.barClearance,
});

function hasAnySupportMeter(supports: readonly (readonly SupportMark[])[]): boolean {
  for (let i = 0; i < supports.length; i++) {
    const marks = supports[i];
    for (let j = 0; j < marks.length; j++) {
      if (marks[j].meter) return true;
    }
  }
  return false;
}

/** One visual home per positive effect. Placement reads the live skill bar
 * every draw, so swapping a skill while rounds remain moves its one indicator. */
export function buffAddendum(rows: readonly BuffRow[], cues: readonly ProcCueRow[],
  slots: readonly (SkillInstance | null)[], left: number, barY: number, slotWidth: number, gap: number, supports:readonly (readonly SupportMark[])[] = [], comboSlot = -1): BuffAddendumResult {
  let storedMap: Map<string, ProcCueRow> | null = null;
  for (let i = 0; i < cues.length; i++) {
    const c = cues[i];
    if (c.phase === 'stored' && !c.id.startsWith('rune:')) {
      (storedMap ??= new Map()).set(c.id, c);
    }
  }
  const hasMeters = hasAnySupportMeter(supports);
  if (rows.length === 0 && storedMap === null && !hasMeters && comboSlot < 0) {
    return VIS_CFG.buffIcons.barClearance === EMPTY_ADDENDUM.clearance
      ? EMPTY_ADDENDUM
      : { ...EMPTY_ADDENDUM, clearance: VIS_CFG.buffIcons.barClearance };
  }
  const strip: BuffRow[] = [];
  const mounted:{slot:number; buff:BuffRow; bank:ProcCueRow}[]=[];
  const stored: ReadonlyMap<string, ProcCueRow> = storedMap ?? EMPTY_STORED_MAP;
  const legacyBanks = storedMap ? new Map(storedMap) : null;
  for (let ri = 0; ri < rows.length; ri++) {
    const buff = rows[ri];
    if (buff.kind === 'charge' && CHARGE_DEFS[buff.id]?.hud === 'slot'
      && (slots.some(inst => inst && instanceChargeCost(inst)?.charge === buff.id) || supports.some(ms=>ms.some(m=>m.meter && m.fuelBank===buff.id)))) continue;
    const bank = buff.kind === 'buff' && storedMap ? storedMap.get(buff.id) : undefined;
    if (bank && legacyBanks) legacyBanks.delete(buff.id);
    const sourceId = buff.source?.id;
    const slot = bank && buff.skillMagazine && sourceId ? slots.findIndex(inst => inst?.def.id === sourceId) : -1;
    if (!bank || slot < 0) { strip.push(buff); continue; }
    mounted.push({slot,buff,bank});
  }
  const legacyList = legacyBanks && legacyBanks.size > 0 ? [...legacyBanks.values()] : EMPTY_LIST;
  if (!mounted.length && !hasMeters && comboSlot < 0) {
    return {
      strip,
      stored,
      legacyBanks: legacyList,
      meters: EMPTY_LIST,
      magazines: EMPTY_LIST,
      links: EMPTY_LIST,
      clearance: VIS_CFG.buffIcons.barClearance,
    };
  }
  const groups=slots.map((inst,i)=>({
    marks:supportMeters(supports[i] ?? EMPTY_LIST), banks:[] as Omit<BuffMagazine,'rect'>[], meta:!!inst && !!instanceMeta(inst),
  }));
  for(const {slot,buff,bank} of mounted) groups[slot].banks.push({buff,bank});
  const layout=supportCounterLayout(groups.map((g,i)=>({meters:g.marks.length,magazines:g.banks.length,meta:g.meta,combo:i===comboSlot})),left,barY,slotWidth,gap);
  const meters: SupportMeterEntry[] = [];
  const magazines: BuffMagazine[] = [];
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const lg = layout.groups[i];
    for (let j = 0; j < g.marks.length; j++) {
      meters.push({ mark: g.marks[j], rect: lg.meters[j], slotIndex: i, meterIndex: j });
    }
    for (let j = 0; j < g.banks.length; j++) {
      magazines.push({ ...g.banks[j], rect: lg.magazines[j] });
    }
  }
  return { strip, stored, legacyBanks: legacyList, magazines, meters, clearance: layout.clearance, links: layout.links, combo: layout.combo };
}
