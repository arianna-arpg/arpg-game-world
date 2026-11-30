import type { Actor } from './actor';
import type { BuffEffect } from './skills';
import { DAMAGE_TYPES, addedDamageStat } from './stats';
import { STATUS_DEFS } from './status';
import { RUNE_INFO, type RuneId } from '../data/invocations';
import { PROC_CUE_CFG, PROC_CUE_STYLES, type ProcCueSpec } from '../data/procCues';

export interface ProcCueRow {
  id: string; profile: string; color: string; count: number; cap: number;
  phase: 'stored' | 'gain' | 'release' | 'pop' | 'invoke';
  subject?: ProcCueSpec['subject'];
  /** Only clocks that this resolved event actually advanced. */
  cooldowns?: Readonly<Record<string,'shortened'|'ready'>>;
  /** Remaining fraction of an actual event, never a predicted proc chance. */
  remaining?: number;
}
export interface ProcCuePulse extends ProcCueRow { left: number; total: number; }
export function copyProcCueRow(row: ProcCueRow): ProcCueRow {
  return row.cooldowns ? {...row,cooldowns:{...row.cooldowns}} : {...row};
}
export function noteProcPop(a: Actor, spec: ProcCueSpec | false, id: string): void {
  if (spec === false || a.dead) return;
  noteProcCue(a, spec, 'pop', id);
  if (a.procPopEvents.length < PROC_CUE_CFG.pulses) a.procPopEvents.push({ ...spec, status: id });
}
export function procCueStyle(profile: string) {
  return PROC_CUE_STYLES[Object.hasOwn(PROC_CUE_STYLES, profile) ? profile : 'physical'];
}
const ELEMENTAL_CUE_TAGS = new Set(['fire', 'cold', 'lightning', 'chaos']);
const buffProcCueMemo = new WeakMap<BuffEffect, ProcCueSpec | false>();

export function buffProcCue(def: BuffEffect): ProcCueSpec | false {
  const cached = buffProcCueMemo.get(def);
  if (cached !== undefined) return cached;
  let result: ProcCueSpec | false;
  if (def.storedCue === false || (!def.storedCue && !def.nextHit && !def.consumeOn && !def.consumeOnUse)) {
    result = false;
  } else {
    const status = def.nextHit?.status ? STATUS_DEFS[def.nextHit.status] : undefined;
    const typed = def.nextHit?.addedDamage
      ? Object.keys(def.nextHit.addedDamage).find(t => Object.hasOwn(PROC_CUE_STYLES, t))
      : undefined;
    const added = DAMAGE_TYPES.find(t => def.mods.some(m => m.stat === addedDamageStat(t) && m.value > 0));
    let tagged: string | undefined;
    for (let i = 0; i < def.mods.length && !tagged; i++) {
      const tags = def.mods[i].tags;
      if (!tags) continue;
      for (let j = 0; j < tags.length; j++) {
        if (ELEMENTAL_CUE_TAGS.has(tags[j])) { tagged = tags[j]; break; }
      }
    }
    result = { profile: status?.dotType ?? status?.element ?? typed ?? added ?? tagged ?? 'physical', color: status?.color, ...def.storedCue };
  }
  buffProcCueMemo.set(def, result);
  return result;
}
/** Called only at resolved state changes. Coalescing bounds repeated multi-hit
 * releases without inventing a countdown or accumulating a visual queue. */
export function noteProcCue(a: Actor, spec: ProcCueSpec | false | undefined,
  phase: ProcCueRow['phase'], id: string, count = 1, cooldowns?:ProcCueRow['cooldowns']): void {
  if (spec === false || a.dead || count <= 0) return;
  const profile = spec?.profile ?? 'physical', style = procCueStyle(profile);
  const pulse: ProcCuePulse = { id, profile, color: spec?.color ?? style.color, subject:spec?.subject,
    count, cap: count, phase, remaining: 1, left: style.life, total: style.life };
  const old = a.procCuePulses.findIndex(p => p.id === id && p.phase === phase);
  if (cooldowns) pulse.cooldowns=cooldowns;
  if (old >= 0) a.procCuePulses.splice(old, 1);
  a.procCuePulses.push(pulse);
  if (a.procCuePulses.length > PROC_CUE_CFG.pulses) a.procCuePulses.shift();
}
export function tickProcCues(a: Actor, dt: number): void {
  if (a.dead) { a.procCuePulses.length = 0; a.procPopEvents.length = 0; return; }
  for (let i = a.procCuePulses.length - 1; i >= 0; i--) {
    const p = a.procCuePulses[i]; p.left -= dt;
    if (p.left <= 0) a.procCuePulses.splice(i, 1);
    else p.remaining = p.left / p.total;
  }
}
/** Read-only host state, mirrored for every actor kind. No skill-name cases. */
export function procCueRows(a: Actor): ProcCueRow[] {
  if (a.dead) return [];
  if (a.procCues !== undefined) return a.procCues;
  const rows: ProcCueRow[] = [];
  for (const [id, b] of a.buffs) {
    const spec = buffProcCue(b.def);
    if (spec === false || b.stacks <= 0 || b.remaining <= 0) continue;
    const profile = spec.profile ?? 'physical';
    rows.push({ id, profile, color: spec.color ?? procCueStyle(profile).color,
      count: b.stacks, cap: Math.max(b.stacks, b.def.maxStacks ?? b.def.stacksOnApply ?? 1), phase: 'stored' });
  }
  for (let i = 0; i < a.runes.length; i++) {
    const info = RUNE_INFO[a.runes[i] as RuneId];
    rows.push({ id: 'rune:' + i, profile: 'rune', color: info?.color ?? procCueStyle('rune').color,
      count: 1, cap: 1, phase: 'stored' });
  }
  for (let i = 0; i < a.procCuePulses.length; i++) {
    const p = a.procCuePulses[i];
    let cooldowns: ProcCueRow['cooldowns'];
    if (p.cooldowns) {
      let allMatch = true;
      let anyMatch = false;
      for (const id in p.cooldowns) {
        if (!Object.hasOwn(p.cooldowns, id)) continue;
        const ok = ((a.cooldowns.get(id) ?? 0) > 0) === (p.cooldowns[id] === 'shortened');
        if (ok) anyMatch = true;
        else allMatch = false;
      }
      if (allMatch && anyMatch) {
        cooldowns = p.cooldowns;
      } else if (anyMatch) {
        const filtered: Record<string, 'shortened' | 'ready'> = {};
        for (const id in p.cooldowns) {
          if (!Object.hasOwn(p.cooldowns, id)) continue;
          const state = p.cooldowns[id];
          if (((a.cooldowns.get(id) ?? 0) > 0) === (state === 'shortened')) filtered[id] = state;
        }
        cooldowns = filtered;
      }
    }
    rows.push({
      id: p.id,
      profile: p.profile,
      color: p.color,
      subject: p.subject,
      count: p.count,
      cap: p.cap,
      phase: p.phase,
      remaining: p.remaining,
      ...(cooldowns ? { cooldowns } : {}),
    });
  }
  return rows;
}
