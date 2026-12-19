import { SUPPORTS } from '../data/supports';
import { HARMFUL_BUFF_MARKS } from './mechanicMarks';
import type { ActiveBuff, Actor } from './actor';
import type { BuffSkillSource } from './buffSource';
import { CHARGE_DEFS, chargeLabel, chargeColor } from './charges';
import { formatModLine } from './items';
import { instanceMods, skillContextTags, type SkillInstance } from './skills';
import type { Modifier, SkillTag, StatSheet } from './stats';
import { STATUS_DEFS } from './status';
import { BENEFICIAL_LOOKS, BUFF_LOOKS, CHARGE_LOOKS, GRANTED_BUFF_LOOKS, LOWER_BUFF_STATS, modifierBuffLook, passiveGateMark, type BuffLook } from '../data/buffLooks';

export interface BuffRow {
  kind: 'buff' | 'passive' | 'status' | 'charge' | 'stance';
  id: string; label: string; look: BuffLook;
  /** Undefined = binary active effect. A counter displays its very first unit. */
  count?: number;
  /** Gated charge bonuses (e.g. Bloodlust) distinguish held fuel from active power. */
  draining?: boolean;
  remaining?: number;
  duration?: number;
  /** The active effect was granted by a resolved proc. Timers alone cannot distinguish it. */
  triggered?: true;
  source?: BuffSkillSource;
  supportSources?: readonly string[];
  skillMagazine?: true;
  /** A secondary buff keeps its own face even when its source also supplies its skill slot. */
  effectFace?: boolean;
  /** Animation inside the standard tile. */
  decoration?: 'book';
  gateMark?: BuffLook['subject'];
  details?: string[];
}
/** Also used by local/couch snapshot transports that do not JSON-roundtrip. */
export function copyBuffRow(row: BuffRow): BuffRow {
  return { ...row, look: { ...row.look }, source: row.source && { ...row.source, tags: [...row.source.tags] },
    supportSources:row.supportSources?.slice(), details: row.details?.slice() };
}
interface PassiveGate {
  row: BuffRow;
  mod: Modifier;
}
type NumericField = { [K in keyof Actor]-?: Actor[K] extends number ? K : never }[keyof Actor];
interface BankArt {
  field: NumericField;
  decayField?: NumericField;
  duration?: number;
  label: string;
  subject: BuffLook['subject'];
  gauge: string;
}
const CHORD_ELEMENT_COLORS: Record<string, string> = {
  physical: '#e0c8a0', fire: '#ff8d40', cold: '#8ad8ff', lightning: '#ffe875', chaos: '#d094ff',
};
const BANK_ART:Record<string,BankArt> = {
  inertiaDischarge:{field:'inertiaStacks',label:'Kinetic Inertia',subject:'rock',gauge:'inertia'},
  harmonyPower:{field:'harmonyStacks',label:'Harmonic Pitch',subject:'note',gauge:'harmony'},
  moltShrapnel:{field:'moltStacks',label:'Chitin Carapace',subject:'shell',gauge:'molt'},
  prismSinglePenalty:{field:'prismCount',label:'Polychrome Strain',subject:'prism',gauge:'prism'},
  blockBladeSlash:{field:'aegisCharges',label:'Bone-Shield Cleave',subject:'blades',gauge:'aegisCharges'},
  overloadPower:{field:'overloadStacks',label:'Overload Runes',subject:'runes',gauge:'overload'},
  tranceRamp:{field:'tranceStacks',label:'Abyssal Trance',subject:'void',gauge:'trance'},
  offeringPower:{field:'offeringStacks',label:'Undying Offering',subject:'chalice',gauge:'offering'},
  staticDischargeMore:{field:'staticCharges',label:'Static Transferral',subject:'capacitor',gauge:'staticCharge'},
  cadenceFinisher:{field:'cadenceHits',label:"Pugilist's Cadence",subject:'fist',gauge:'cadence'},
  silverQuiverPower:{field:'silverAmmo',label:'Blessed Silver',subject:'quiver',gauge:'silverAmmo'},
  undertakerPower:{field:'harvestStacks',label:"Undertaker's Harvest",subject:'skull',gauge:'harvest'},
  neuralSparkPower:{field:'neuralSurgeStacks',label:'Neural Surge',subject:'nerve',gauge:'neuralSurge'},
  blockIntegratePower:{field:'blockCharges',label:'Carapace Integration',subject:'shield',gauge:'blockCharges'},
  critBlastPower:{field:'critChargeCount',label:'Critical Detonator',subject:'detonator',gauge:'critCharge'},
  chordPower:{field:'chordCount',decayField:'chordDecay',duration:6,label:'Resonance Chord',subject:'tuningFork',gauge:'chord'},
  tidalPendulumPower:{field:'tidalSwings',decayField:'tidalDecay',duration:8,label:'Tidal Mana',subject:'wave',gauge:'tidalSwings'},
  skyfallVolley:{field:'skyfallCastCount',label:'Skyfall Volley',subject:'quiver',gauge:'skyfall'},
};
const EMPTY_MODS: readonly Modifier[] = [];
const EMPTY_BUFF_ROWS: BuffRow[] = [];
const modBuffLookMemo = new WeakMap<readonly Modifier[], BuffLook>();
function cachedModifierBuffLook(mods: readonly Modifier[]): BuffLook {
  let look = modBuffLookMemo.get(mods);
  if (look === undefined) {
    look = modifierBuffLook(mods);
    modBuffLookMemo.set(mods, look);
  }
  return look;
}

const buffObjIds = new WeakMap<object, number>();
let nextBuffObjId = 0;
function buffObjId(obj: object | undefined | null): number {
  if (!obj) return 0;
  let id = buffObjIds.get(obj);
  if (id === undefined) buffObjIds.set(obj, id = ++nextBuffObjId);
  return id;
}

function qClock20(sec: number | undefined): number {
  if (sec === undefined || Number.isNaN(sec)) return -3;
  if (sec <= 0) return 0;
  if (!Number.isFinite(sec) || sec >= 9000) return -2;
  return Math.ceil(sec * 20);
}

const buffRowsMemo = new WeakMap<Actor, { stamp: string; rows: BuffRow[] }>();
const buffMantleMemo = new WeakMap<Actor, { stamp: string; rows: BuffRow[] }>();
const buffDetailsMemo = new WeakMap<Actor, Map<string, { stamp: string; lines: string[] }>>();

export interface PassiveBuffGrants {
  banks: Map<string,{art:BankArt; sources:Set<string>}>;
  imprints: Set<string>;
  gates: PassiveGate[];
  procs: Map<string, { name: string; mod: Modifier }[]>;
}
export function newPassiveBuffGrants(): PassiveBuffGrants { return {gates: [], procs: new Map(), banks:new Map(), imprints:new Set()}; }

/** Called by the same fold which installs these exact modifiers (passive tree,
 * worn equipment, and active side containers). Lines sharing a gate and scale
 * unit share a tile. Distinct gauges never share a counter. */
export function addPassiveBuffGrant(
  grants: PassiveBuffGrants, id: string, name: string, mods: Modifier[], look?: BuffLook, origin = 'Passive tree',
): void {
  const sourceTag = origin === 'Passive tree' ? name : `${origin}: ${name}`;
  const groups = new Map<string, Modifier[]>();
  for (const mod of mods) {
    if (!mod.value) continue;
    if (mod.stat.startsWith('proc_') && mod.value > 0) {
      const proc = mod.stat.slice(5), sources = grants.procs.get(proc) ?? [];
      sources.push({ name: sourceTag, mod }); grants.procs.set(proc, sources);
    }
    if (mod.stat === 'residualImprint' && mod.value > 0) grants.imprints.add(sourceTag);
    const art = BANK_ART[mod.stat];
    if (art && mod.value !== 0) {
      const bank = grants.banks.get(art.gauge) ?? {art,sources:new Set<string>()};
      bank.sources.add(sourceTag); grants.banks.set(art.gauge,bank);
    }
    if (!mod.when && !mod.unless && (!mod.gauge || mod.gauge === 'level')) continue;
    const key = [mod.when, mod.unless, mod.gauge, mod.gaugeAt].join('|');
    const lines = groups.get(key) ?? []; lines.push(mod); groups.set(key, lines);
  }
  for (const [key, lines] of groups) {
    const gains = lines.filter(m => LOWER_BUFF_STATS.has(m.stat) ? m.value < 0 : m.value > 0);
    if (!gains.length) continue;
    grants.gates.push({ mod: lines[0], row: { kind: 'passive', id: id + '/' + key, label: name,
      look: look ?? cachedModifierBuffLook(gains), gateMark:passiveGateMark(lines[0]),
      details: [origin, ...lines.map(m => formatModLine(m, m.value))] } });
  }
}
export function gateOpen(sheet: StatSheet, m: Modifier): boolean {
  if (m.when && !sheet.hasCondition(m.when)) return false;
  if (m.unless && sheet.hasCondition(m.unless)) return false;
  if (!m.gauge) return true;
  const units = sheet.gauge(m.gauge);
  return m.gaugeAt === undefined ? units !== 0 : units >= m.gaugeAt;
}
export function buffGrantNodes(actor: Actor, proc: string, tags?: ReadonlySet<SkillTag>): string[] | undefined {
  const grants = actor.passiveBuffGrants?.procs.get(proc);
  if (!grants) return;
  const names = grants.filter(({mod}) => gateOpen(actor.sheet, mod) && (mod.tags ?? []).every(t => tags?.has(t)))
    .map(grant => grant.name);
  if (names.length) return [...new Set(names)];
}
function clock(seconds: number): number | undefined { return Number.isFinite(seconds) ? seconds : undefined; }

function bankSourceSummary(sources: ReadonlySet<string>): string {
  const list = [...sources];
  if (list.every(s => !s.includes(': '))) return 'Passive tree · ' + list.join(', ');
  return list.join(' · ');
}

function bankRowDetails(actor: Actor, gauge: string, sources: ReadonlySet<string>): string[] {
  const out = [bankSourceSummary(sources)];
  if (gauge === 'chord') {
    if (actor.chordLastType) out.push(`Last note · ${actor.chordLastType[0].toUpperCase()}${actor.chordLastType.slice(1)}`);
    out.push('Alternate dominant hit damage types (1 → 2 → 3); the 3rd distinct note resolves the Triad.');
  } else if (gauge === 'tidalSwings') {
    if (actor.manaTidePole !== 0) out.push(`Current pole · ${actor.manaTidePole === 1 ? 'High Tide (≥75% Mana)' : 'Low Tide (≤35% Mana)'}`);
    const tpp = actor.sheet.get('tidalPendulumPower');
    if (tpp > 0 && actor.tidalSwings > 0) {
      out.push(formatModLine({ stat: 'damage', kind: 'more' }, tpp * actor.tidalSwings));
      out.push(formatModLine({ stat: 'wardGain', kind: 'more' }, 0.5 * tpp * actor.tidalSwings));
    }
  } else if (gauge === 'skyfall') {
    out.push(`${actor.skyfallCastCount} / 4 projectile casts · 4th cast rains a pinning Skyfall Volley.`);
  }
  return out;
}

function fermentRowDetails(actor: Actor, inst: SkillInstance, fermStacks: number): string[] {
  const tags = skillContextTags(inst);
  const extra = instanceMods(inst);
  const fp = actor.sheet.get('fermentPower', tags, extra);
  const fa = actor.sheet.get('fermentAoe', tags, extra);
  const interval = actor.fermentInterval(inst);
  const ivTxt = interval > 0 ? `${interval.toFixed(1).replace(/\.0$/, '')}s` : 'cooldown';
  const out = [`Steeped ${fermStacks} / 5 stacks · +1 stack per ${ivTxt} ready · spent when ${inst.def.name} casts`];
  if (fp > 0) out.push(formatModLine({ stat: 'damage', kind: 'more' }, fp * fermStacks));
  if (fa > 0) out.push(formatModLine({ stat: 'aoeRadius', kind: 'increased' }, fa * fermStacks));
  return out;
}

/** Status instances already have their own wire. Only buffs and tree gates need
 * supplemental snapshot rows. Detailed native modifier strings are lazy locally. */
export function wornBuffRows(actor: Actor, includeDetails = false, mantleOnly = false): BuffRow[] {
  if (actor.dead || actor.downed) return EMPTY_BUFF_ROWS;
  if (actor.buffPresentation !== undefined) {
    return mantleOnly ? actor.buffPresentation.filter(r => r.look.pose !== 'native') : actor.buffPresentation;
  }
  const rows: BuffRow[] = [];
  for (const [id, b] of actor.buffs) {
    if (b.stacks <= 0 || b.remaining <= 0 || Object.hasOwn(HARMFUL_BUFF_MARKS,id)) continue;
    if (mantleOnly && (b.def.storedCue !== undefined || !!b.def.nextHit || !!b.def.consumeOn || !!b.def.consumeOnUse)) continue;
    const row = wornBuffRow(id,b);
    if (mantleOnly && row.look.pose === 'native') continue;
    if (includeDetails) row.details = wornBuffDetails(b);
    rows.push(row);
  }
  if (!mantleOnly && actor.passiveBuffGrants) for (const {art,sources} of actor.passiveBuffGrants.banks.values()) {
    const count = actor[art.field];
    if (count > 0) {
      const decay = art.decayField ? actor[art.decayField] : 0;
      const color = art.gauge === 'chord' && actor.chordLastType
        ? CHORD_ELEMENT_COLORS[actor.chordLastType]
        : art.gauge === 'tidalSwings'
          ? (actor.manaTidePole === 1 ? '#7fd4ff' : actor.manaTidePole === -1 ? '#c79cff' : undefined)
          : undefined;
      rows.push({
        kind:'charge', id:'passive:'+art.gauge, label:art.label, count,
        ...(decay > 0 ? { remaining: clock(decay), duration: art.duration } : {}),
        look:{ subject:art.subject, pose:'native', ...(color ? { color } : {}) },
        ...(includeDetails ? { details: bankRowDetails(actor, art.gauge, sources) } : {}),
      });
    }
  }
  if (!mantleOnly && actor.skills.length && (actor.sheet.get('fermentPower') > 0
    || actor.sheet.get('fermentAoe') > 0 || actor.gaugeReferenced('ferment'))) {
    for (const inst of actor.skills) {
      const fermStacks = actor.fermentStacks(inst);
      if (fermStacks <= 0 || !inst) continue;
      rows.push({
        kind: 'charge',
        id: 'ferment:' + inst.def.id,
        label: 'Brewed Readiness · ' + inst.def.name,
        count: fermStacks,
        look: { subject: 'hourglass', pose: 'native', color: fermStacks >= 5 ? '#ffd770' : '#e6b86a' },
        ...(includeDetails ? { details: fermentRowDetails(actor, inst, fermStacks) } : {}),
      });
    }
  }
  if (!mantleOnly && actor.passiveBuffGrants?.imprints.size) {
    const details = includeDetails ? () => [bankSourceSummary(actor.passiveBuffGrants!.imprints)] : undefined;
    const spell = actor.spellImprint, attack = actor.attackImprint;
    if (spell && spell.charges > 0 && spell.remain > 0) rows.push({kind:'charge',id:'passive:spellImprint',
      label:'Residual Energy · '+spell.type+' on attack',count:spell.charges,remaining:spell.remain,
      look:{subject:spell.type==='fire'?'flame':spell.type==='cold'?'ice':spell.type==='chaos'?'void':'capacitor',pose:'native'},
      ...(details ? {details:details()} : {})});
    if (attack && attack.charges > 0 && attack.remain > 0) rows.push({kind:'charge',id:'passive:attackImprint',
      label:'Residual Energy · physical on spell',count:attack.charges,remaining:attack.remain,
      look:{subject:'fist',pose:'native'},
      ...(details ? {details:details()} : {})});
  }
  const gates = actor.passiveBuffGrants?.gates;
  if (gates?.length) {
    for (let i = 0; i < gates.length; i++) {
      const { row, mod } = gates[i];
      if (mantleOnly && row.look.pose === 'native') continue;
      if (!gateOpen(actor.sheet, mod)) continue;
      const base = includeDetails ? row : (row.details ? { ...row, details: undefined } : row);
      rows.push(mod.gauge && mod.gaugeAt === undefined ? {...base, count: actor.sheet.gauge(mod.gauge)} : base);
    }
  }
  if (!mantleOnly && actor.isPlayerKind() && actor.sheet.hasCondition('stationary') && actor.hasConditionalMods('stationary')) {
    rows.push({ kind:'stance', id:'stationary', label:'Planted', look:{subject:'roots',pose:'native'},
      ...(includeDetails ? {details:['Stationary modifiers on your equipped arts are active.']} : {}) });
  }
  for (const [id, count] of actor.charges) {
    if (count <= 0) continue;
    const def = CHARGE_DEFS[id];
    const active = !!def?.perCharge?.length && (!def.modsWhileDraining || actor.isChargeDraining(id));
    if (mantleOnly && !active) continue;
    const look = def?.buffLook ?? CHARGE_LOOKS[id] ?? cachedModifierBuffLook(def?.perCharge ?? EMPTY_MODS);
    if (mantleOnly && look.pose === 'native') continue;
    rows.push({ kind:'charge', id, label:chargeLabel(id), count, draining:def?.modsWhileDraining ? active : undefined,
      look:{ ...look, pose:active ? look.pose : 'native', color:look.color ?? chargeColor(id) } });
  }
  return rows;
}
export function wornBuffRow(id: string, buff: ActiveBuff): BuffRow {
  const def = buff.def, look = def.buffLook ?? BUFF_LOOKS[id] ?? GRANTED_BUFF_LOOKS[id] ?? cachedModifierBuffLook(def.mods);
  const native = def.storedCue !== undefined || !!def.nextHit || !!def.consumeOn || !!def.consumeOnUse;
  return { kind:'buff', id, label:def.label ?? def.buffGrant?.proc ?? id.replace(/_/g,' '),
    ...(def.buffGrant ? { triggered:true as const } : {}),
    ...(def.supportSources?.length ? {supportSources:def.supportSources} : {}),
    look:{ ...look, pose:native ? 'native' : look.pose, color:look.color ?? def.sourceSkill?.color },
    remaining:clock(buff.remaining), duration:clock(buff.duration ?? def.duration), count:(def.maxStacks ?? 1) > 1 || buff.stacks > 1 ? buff.stacks : undefined,
    source:def.buffGrant ? undefined : def.sourceSkill, effectFace: !!GRANTED_BUFF_LOOKS[id] || !!def.buffLook,
    skillMagazine:def.sourceSkill && !def.buffGrant && (def.buffHud === 'skill' ||
      (def.buffHud !== 'strip' && (def.nextHit || def.consumeOn || def.consumeOnUse))) ? true : undefined };
}
function wornBuffDetails(buff?: ActiveBuff): string[] {
  if (!buff) return [];
  const {def} = buff, details: string[] = [];
  if (def.supportSources?.length) details.push('Inscription · '+def.supportSources.map(id=>SUPPORTS[id]?.name ?? id).join(', '));
  if (def.skillTreeGrants?.length) details.push('Art tree · ' + def.skillTreeGrants.join(', '));
  if (def.sourceSkill && (def.skillTreeGrants?.length || GRANTED_BUFF_LOOKS[def.id])) details.push('Art · ' + def.sourceSkill.name);
  if (def.buffGrant) {
    if (def.buffGrant.proc !== (def.label ?? def.buffGrant.proc)) details.push(def.buffGrant.proc);
    if (def.buffGrant.nodes?.length) details.push('Tree grant · ' + def.buffGrant.nodes.join(', '));
    if (def.sourceSkill) details.push('Triggering art · ' + def.sourceSkill.name);
  }
  const spend = def.consumeOn ?? (def.consumeOnUse ? {on:'use', ...def.consumeOnUse} : undefined);
  if (def.nextHit && !spend) details.push('One charge per landed hit');
  if (spend) details.push('Spends one on ' + spend.on + (spend.tags?.length ? ' · ' + spend.tags.join(' / ') : '')
    + ('skills' in spend && spend.skills?.length ? ' · ' + spend.skills.join(' / ').replace(/_/g,' ') : ''));
  if (def.clearOnHit) details.push('Lost when struck');
  if (def.mods.length) details.push(buff.stacks > 1 ? 'Modifiers per stack' : 'Modifiers', ...def.mods.map(m => formatModLine(m,m.value)));
  return details;
}
function lazyRowDetails(actor: Actor, row: BuffRow): string[] {
  if (row.details) return row.details;
  if (row.kind === 'buff') return wornBuffDetails(actor.buffs.get(row.id));
  if (row.kind === 'charge' && row.id.startsWith('ferment:')) {
    const inst = actor.skills.find(s => s?.def.id === row.id.slice(8));
    const fermStacks = actor.fermentStacks(inst);
    return inst && fermStacks > 0 ? fermentRowDetails(actor, inst, fermStacks) : [];
  }
  if (row.kind === 'charge' && row.id.startsWith('passive:') && actor.passiveBuffGrants) {
    if (row.id === 'passive:spellImprint' || row.id === 'passive:attackImprint') {
      return actor.passiveBuffGrants.imprints.size
        ? [bankSourceSummary(actor.passiveBuffGrants.imprints)] : [];
    }
    const gauge = row.id.slice(8);
    const bank = actor.passiveBuffGrants.banks.get(gauge);
    return bank ? bankRowDetails(actor, gauge, bank.sources) : [];
  }
  if (row.kind === 'passive' && actor.passiveBuffGrants) {
    const gate = actor.passiveBuffGrants.gates.find(g => g.row.id === row.id);
    if (gate?.row.details) return gate.row.details;
  }
  if (row.kind === 'stance' && row.id === 'stationary') {
    return ['Stationary modifiers on your equipped arts are active.'];
  }
  return [];
}
export function buffRowDetails(actor: Actor, row: BuffRow): string[] {
  const key = `${row.kind}:${row.id}`;
  const ceilRem = row.remaining !== undefined && row.remaining < 900 ? Math.ceil(row.remaining) : -1;
  let extra = '';
  if (row.details) {
    extra = 'D' + buffObjId(row.details);
  } else if (row.kind === 'buff') {
    const b = actor.buffs.get(row.id);
    extra = `B:${buffObjId(b?.def)}:${b?.stacks ?? 0}`;
  } else if (row.kind === 'charge' && row.id.startsWith('ferment:')) {
    const inst = actor.skills.find(s => s?.def.id === row.id.slice(8));
    extra = `F:${actor.fermentStacks(inst)}:${inst ? Math.round(actor.fermentInterval(inst) * 10) : 0}`;
  } else if (row.kind === 'charge' && row.id.startsWith('passive:')) {
    extra = `P:${actor.chordLastType ?? ''}:${actor.manaTidePole}:${actor.tidalSwings}:${actor.skyfallCastCount}:${actor.passiveBuffGrants?.imprints.size ?? 0}`;
  }
  const stamp = `${row.label}|${row.count ?? ''}|${ceilRem}|${row.draining ?? ''}|${actor.sheet.revision}|${extra}`;
  let inner = buffDetailsMemo.get(actor);
  if (inner !== undefined) {
    const cached = inner.get(key);
    if (cached !== undefined && cached.stamp === stamp) return cached.lines;
  }
  const title = row.label + (row.count !== undefined ? ' ×' + row.count : '')
    + (ceilRem >= 0 ? ' · ' + ceilRem + 's' : '');
  let lines: string[];
  if (row.kind === 'status') {
    const def = STATUS_DEFS[row.id];
    lines = [title, ...(def?.mods ?? EMPTY_MODS).map(m => formatModLine(m,m.value))];
  } else if (row.kind === 'charge') {
    const def = CHARGE_DEFS[row.id];
    lines = [title, ...lazyRowDetails(actor, row), ...(def?.perCharge?.length ? [row.draining === undefined ? 'Per charge' :
      row.draining ? 'Draining · bonuses active per charge' : 'Banked · bonuses activate while draining',
      ...def.perCharge.map(m => formatModLine(m,m.value))] : [])];
  } else {
    lines = [title, ...lazyRowDetails(actor, row)];
  }
  if (inner === undefined) {
    inner = new Map();
    buffDetailsMemo.set(actor, inner);
  } else if (!inner.has(key) && inner.size >= 64) {
    inner.delete(inner.keys().next().value!);
  }
  inner.set(key, { stamp, lines });
  return lines;
}

function buildBuffRowsStamp(actor: Actor, mantleOnly: boolean): string {
  let s = `${actor.sheet.revision}|${actor.buffPresentation ? buffObjId(actor.buffPresentation) + ':' + actor.buffPresentation.length : ''}|`;
  if (!actor.buffPresentation) {
    if (actor.buffs.size > 0) {
      for (const [id, b] of actor.buffs) {
        if (b.stacks <= 0 || b.remaining <= 0 || Object.hasOwn(HARMFUL_BUFF_MARKS, id)) continue;
        if (mantleOnly && (b.def.storedCue !== undefined || !!b.def.nextHit || !!b.def.consumeOn || !!b.def.consumeOnUse)) continue;
        s += `${id}:${b.stacks}:${mantleOnly ? 1 : qClock20(b.remaining)}:${mantleOnly ? 0 : (b.duration ?? -1)}:${buffObjId(b.def)},`;
      }
    }
    s += '|';
    const pg = actor.passiveBuffGrants;
    if (pg) {
      s += `${buffObjId(pg)}:${pg.gates.length}:`;
      if (!mantleOnly) {
        for (const { art } of pg.banks.values()) {
          const count = actor[art.field];
          if (count > 0) {
            s += `${art.gauge}=${count}:${art.decayField ? qClock20(actor[art.decayField]) : 0},`;
            if (art.gauge === 'chord') s += actor.chordLastType ?? '';
            else if (art.gauge === 'tidalSwings') s += actor.manaTidePole;
          }
        }
        if (pg.imprints.size > 0) {
          const sp = actor.spellImprint, at = actor.attackImprint;
          if (sp && sp.charges > 0 && sp.remain > 0) s += `SI:${sp.type}:${sp.charges}:${qClock20(sp.remain)},`;
          if (at && at.charges > 0 && at.remain > 0) s += `AI:${at.charges}:${qClock20(at.remain)},`;
        }
      }
    }
    s += '|';
    if (!mantleOnly && actor.skills.length > 0) {
      for (let i = 0; i < actor.skills.length; i++) {
        const inst = actor.skills[i];
        if (inst) s += `${inst.def.id}:${inst.state?.fermentT ? actor.fermentStacks(inst) : 0},`;
      }
    }
    s += '|';
    if (actor.charges.size > 0) {
      for (const [id, count] of actor.charges) {
        if (count > 0) {
          const draining = CHARGE_DEFS[id]?.modsWhileDraining ? (actor.isChargeDraining(id) ? 1 : 0) : 0;
          s += `${id}=${count}:${draining},`;
        }
      }
    }
  }
  s += '|';
  if (actor.statuses.length > 0) {
    for (let i = 0; i < actor.statuses.length; i++) {
      const st = actor.statuses[i];
      const def = STATUS_DEFS[st.id];
      if (!def?.beneficial || st.remaining <= 0 || st.stacks <= 0) continue;
      if (mantleOnly) {
        const look = def.buffLook ?? BENEFICIAL_LOOKS[st.id] ?? cachedModifierBuffLook(def.mods ?? EMPTY_MODS);
        if (look.pose === 'native') continue;
        s += `${st.id}=${st.stacks},`;
      } else {
        s += `${st.id}=${st.stacks}:${st.remainingKnown === false ? -4 : qClock20(st.remaining)}:${st.statusDuration ?? st.total ?? -1},`;
      }
    }
  }
  return s;
}

function computeBuffRows(actor: Actor, mantleOnly: boolean): BuffRow[] {
  const rows = wornBuffRows(actor, false, mantleOnly);
  if (actor.dead || actor.downed || !actor.statuses.length) return rows;
  let statuses: Map<string, BuffRow> | null = null;
  for (let i = 0; i < actor.statuses.length; i++) {
    const s = actor.statuses[i];
    const def = STATUS_DEFS[s.id];
    if (!def?.beneficial || s.remaining <= 0 || s.stacks <= 0) continue;
    const look = def.buffLook ?? BENEFICIAL_LOOKS[s.id] ?? cachedModifierBuffLook(def.mods ?? EMPTY_MODS);
    if (mantleOnly && look.pose === 'native') continue;
    statuses ??= new Map<string, BuffRow>();
    const remaining = s.remainingKnown === false ? undefined : clock(s.remaining);
    const old = statuses.get(s.id);
    if (old) {
      old.count = (old.count ?? 1) + s.stacks;
      if (!mantleOnly) {
        if (remaining !== undefined && old.remaining !== undefined && remaining >= old.remaining) old.duration=clock(s.statusDuration ?? s.total ?? NaN);
        old.remaining = old.remaining === undefined || remaining === undefined ? undefined : Math.max(old.remaining, remaining);
      }
      continue;
    }
    statuses.set(s.id,{ kind:'status', id:s.id, label:def.label, look:{...look, color:look.color ?? def.color},
      count:def.stacking || s.stacks > 1 ? s.stacks : undefined,
      ...(mantleOnly ? {} : { remaining, duration:clock(s.statusDuration ?? s.total ?? NaN) }) });
  }
  return statuses ? [...rows, ...statuses.values()] : rows;
}

/** A party-wide effect can own one shared clock and remain an ordinary
 * bar entry for each recipient. Keep it outside the actor memo and wire. */
export function buffRows(actor: Actor, opts?: { mantleOnly?: boolean; sharedBuff?: BuffRow }): BuffRow[] {
  const shared=opts?.sharedBuff;
  if(shared&&!opts.mantleOnly&&!actor.dead&&!actor.downed){
    const own=buffRows(actor);
    return own.some(b=>b.kind===shared.kind&&b.id===shared.id)?own:[...own,shared];
  }
  if (actor.dead || actor.downed) return EMPTY_BUFF_ROWS;
  const mantleOnly = opts?.mantleOnly === true;
  const memo = mantleOnly ? buffMantleMemo : buffRowsMemo;
  const stamp = buildBuffRowsStamp(actor, mantleOnly);
  const cached = memo.get(actor);
  if (cached !== undefined && cached.stamp === stamp) return cached.rows;
  const computed = computeBuffRows(actor, mantleOnly);
  const rows = computed.length === 0 ? EMPTY_BUFF_ROWS : computed;
  memo.set(actor, { stamp, rows });
  return rows;
}

export function buffMantleRows(actor: Actor): readonly BuffRow[] {
  return buffRows(actor, { mantleOnly: true });
}
