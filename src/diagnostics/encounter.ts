import type { World } from '../engine/world';

type Point = { x: number; y: number };
const coords = (p: Point) => `(${Math.round(p.x)},${Math.round(p.y)})`;
function keep(list: string[], line: string, max: number): void {
  if (list.length === max) list.shift();
  list.push(line.slice(0, 256));
}
/** Diagnostic reads must never stop a frame, including one with partially corrupt state. */
export function section(name: string, read: () => string): string {
  try { return name + ': ' + read().slice(0, 1600); }
  catch { return name + ': (unavailable)'; }
}
function nearby<T extends {pos: Point}>(items: readonly T[], at: Point, describe: (v: T) => string, max = 8): string {
  const rows: { value: T; d: number }[] = [];
  let invalid = 0;
  for (const value of items) {
    try {
      const d = Math.hypot(value.pos.x - at.x, value.pos.y - at.y);
      if (!Number.isFinite(d)) invalid++;
      else if (d <= 600) rows.push({ value, d });
    } catch { invalid++; }
  }
  const text = rows.sort((a,b) => a.d-b.d).slice(0,max).map(({value}) => {
    try { return (describe(value) + '@' + coords(value.pos)).slice(0, 320); }
    catch { return '(unreadable entity)'; }
  }).join(' / ');
  return (text || 'none') + (invalid ? ` (${invalid} invalid positions)` : '');
}

export class EncounterTrail {
  phase = 'startup';
  frame = 0;
  gap = 0;
  private nextSample = 0;
  private readonly events: string[] = [];
  private readonly samples: string[] = [];

  observe(w: World): void {
    this.events.length = 0;
    this.samples.length = 0;
    w.traceEncounter = (action, actor, skill, at, target) => {
      try {
        const who = actor ? `${actor.defId ?? actor.kind ?? actor.team}#${actor.id}[${actor.eliteAffixes?.join(',') ?? ''}]` : 'environment';
        keep(this.events, `${w.time.toFixed(2)}s ${action} ${who} ${skill ?? ''} → ${target ?? ''}${coords(at)}`, 24);
      } catch { /* The failing action can still leave its original exception. */ }
    };
    this.note('world adopted');
    this.nextSample = 0;
  }
  note(label: string): void { keep(this.events, `+${(performance.now()/1000).toFixed(1)}s page · ${label}`, 24); }
  sample(now: number, w: World): void {
    if (now < this.nextSample) return;
    this.nextSample = now + 1000;
    keep(this.samples, section('frame ' + this.frame, () => {
      const p = w.player;
      const rid = w.seamlessSurfaceActive && w.seamless ? w.seamless.regionIdAt(p.pos.x, p.pos.y) : w.zone.id;
      const zTag = !w.seamlessSurfaceActive ? w.zone.id : rid ? (rid === w.zone.id ? rid : `${rid}(active:${w.zone.id})`) : `corridor(${w.zone.id})`;
      return `${zTag} t=${w.time.toFixed(1)} ${coords(p.pos)} life=${Math.round(p.life)} cast=${p.casting?.inst?.def?.id ?? '-'} actors=${w.actors.length} projectiles=${w.projectiles.length} ground=${w.zones.length} gap=${Math.round(this.gap)}ms`;
    }), 16);
  }
  describe(w: World | undefined): string {
    const lines = [`frame: ${this.frame}, phase: ${this.phase}, last frame gap: ${Math.round(this.gap)}ms`];
    if (w) {
      const here = () => w.player.pos;
      lines.push(
        section('zone', () => {
          const pos = here();
          if (w.seamlessSurfaceActive && w.seamless) {
            const rid = w.seamless.regionIdAt(pos.x, pos.y);
            const rt = rid ? w.seamless.runtimeOf(rid) : undefined;
            const loc = w.seamless.toLocal(rid ?? w.zone.id, pos);
            const zLabel = rid ? (rid === w.zone.id ? rid : `${rid} (active ${w.zone.id})`) : `corridor near ${w.zone.id}`;
            return `${zLabel} at ${coords(pos)} local ${coords(loc)}, sim ${w.time.toFixed(2)}s, layout seed ${rt?.seed ?? w.zoneLayoutSeed}`;
          }
          return `${w.zone.id} at ${coords(pos)}, sim ${w.time.toFixed(2)}s, layout seed ${w.zoneLayoutSeed}`;
        }),
        section('run', () => `seed ${w.manifest.seed}; packages ${JSON.stringify(w.manifest.packages.filter(p => p.enabled))}; frequency ${JSON.stringify(w.manifest.frequency)}`),
        section('hero', () => `${w.meta.classDef.id}, level ${w.player.level}, tier ${w.player.tier}, life ${w.player.life}, mana ${w.player.mana}, cast ${w.player.casting?.inst?.def?.id ?? '-'}`),
        section('character build', () => `mode=${w.meta.modeId}/${w.meta.modeStage}; vocations=${w.meta.vocations.join(',')}; passives=${Array.from(w.meta.allocated).join(',')}`),
        section('equipped arts', () => w.player.skills.map(s => s
          ? `${s.def.id} L${s.level} [${s.sockets.map(g => g?.def.id ?? '-').join(',')}] nodes=${s.treeNodes?.join(',') || '-'}` : '-').join(' / ')),
        section('equipment', () => Object.entries(w.meta.equipped).map(([slot, item]) => item
          ? `${slot}=${item.uniqueId ?? item.baseId} [${item.affixes.map(a => a.id + '/' + a.tier).join(',')}]` : slot + '=-').join(' / ')),
        section('active statuses', () => w.player.statuses.map(s => s.id).join(', ') || 'none'),
        section('nearby elites', () => nearby(w.actors.filter(a => a?.eliteAffixes?.length), here(), a => `${a.defId}#${a.id} [${a.eliteAffixes?.join(',')}] life=${Math.round(a.life)} tier=${a.tier} cast=${a.casting?.inst?.def?.id ?? '-'} marks=${a.eliteState?.marks.slice(0,4).map(m => `${m.affixId}/${m.kind}/${m.skill ?? '-'}${coords(m)} in ${m.left.toFixed(2)}s`).join(';') || '-'}`)),
        section('nearby actors', () => nearby(w.actors, here(), a => `${a.defId ?? a.kind}#${a.id} tier=${a.tier} life=${Math.round(a.life)}`)),
        section('nearby curios', () => nearby(w.fieldCurios, here(), o => `${o.kind}#${o.id} seed=${o.seed} state=${o.memoState}`)),
        section('nearby altars', () => nearby(w.altars, here(), a => `${a.def.id} affected=${Array.from(a.affected).slice(0,8).join(',')}`)),
        section('nearby projectiles', () => nearby(w.projectiles, here(), p => `${p.inst?.def?.id ?? p.skillVisualId ?? '?'} from #${p.caster?.id ?? '?'}`)),
        section('nearby ground effects', () => nearby(w.zones, here(), z => `${z.inst?.def?.id ?? '?'} from #${z.caster?.id ?? '?'}`)),
        section('nearby death bursts', () => nearby(w.deathBursts, here(), b => `${b.mode}/${b.phase}/${b.type}`))
      );
    }
    lines.push('', 'Recent actions (oldest first)', ...this.events, '', 'Recent frame samples (oldest first)', ...this.samples);
    return lines.join('\n');
  }
}
