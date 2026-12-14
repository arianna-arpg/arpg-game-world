import { dist, pointSegDist, type Vec2 } from '../core/math';
import type { World } from './world';
import type { Actor } from './actor';
import type { MagneticMark } from './magneticField';
import type { DamageType } from './stats';
import { skillBaseTypeOf } from './bodyVoices';
import { hostSockets, socketSpec, type SkillInstance } from './skills';
import { noteSupportFired } from './supportPresentation';

type Scroll = World['unboundWrits'][number];
type Site = { owner: Actor; inst: SkillInstance; tier: number; at: Vec2 };
type Queue = Site & { full: () => boolean; deploy: () => void };
type Hazard = Site & { source: object; end?: Vec2; born: number; expires: number; previous: Map<Actor, Vec2> };
type Bearer = { actor: Actor; live: () => boolean; cast: object };
type Pair = { owner: Actor; inst: SkillInstance; bearers: Bearer[] };
type Motion = Site & { body: Actor | Scroll; speed: number; until: number };
type Opening = { owner: Actor; actor: Actor; until: number };
const nearSegment = (p: Vec2, a: Vec2, b: Vec2) => pointSegDist(p.x, p.y, a.x, a.y, b.x, b.y);
function crosses(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const side = (p: Vec2, q: Vec2, r: Vec2) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

export class WritInscriptions {
  private queues: Queue[] = [];
  private hazards: Hazard[] = [];
  private motions: Motion[] = [];
  private openings: Opening[] = [];
  private pairs: Pair[] = [];
  private subjects = new WeakSet<Actor>();
  private finalPairs = new WeakMap<SkillInstance, { host: Actor; peer: Actor }>();
  private shotOrigins = new WeakMap<object, Vec2>();
  constructor(private world: World) { }

  clear(): void {
    this.queues = []; this.hazards = []; this.motions = []; this.openings = []; this.pairs = [];
    this.subjects = new WeakSet(); this.finalPairs = new WeakMap(); this.shotOrigins = new WeakMap();
  }

  unmountRegion(inRegion: (p: Vec2) => boolean): void {
    if (this.queues.length) this.queues = this.queues.filter(q => !inRegion(q.at));
    if (this.hazards.length) this.hazards = this.hazards.filter(h => !(inRegion(h.at) && (!h.end || inRegion(h.end))));
    if (this.motions.length) this.motions = this.motions.filter(m => !inRegion(m.at));
    if (this.openings.length) {
      this.openings = this.openings.filter(o => !o.owner.dead && !o.actor.dead && this.world.actorById(o.actor.id) === o.actor);
    }
    if (this.pairs.length) {
      this.pairs = this.pairs.filter(p => {
        p.bearers = p.bearers.filter(b => !b.actor.dead && this.world.actorById(b.actor.id) === b.actor && b.live());
        return !p.owner.dead && p.bearers.length > 0;
      });
    }
  }

  forget(owner: Actor, inst: SkillInstance): void {
    const keep = (e: { owner: Actor; inst: SkillInstance }) => e.owner !== owner || e.inst.def.id !== inst.def.id;
    this.queues = this.queues.filter(keep); this.hazards = this.hazards.filter(keep);
    this.motions = this.motions.filter(keep); this.pairs = this.pairs.filter(keep);
  }

  queued(owner: Actor, inst: SkillInstance): boolean {
    if (this.world.magnetism.remote) return this.world.magnetism.remote.some(m => m.ink === 'queue' && m.ownerId === owner.id && m.skillId === inst.def.id);
    return this.queues.some(q => q.owner === owner && q.inst.def.id === inst.def.id);
  }

  queue(owner: Actor, inst: SkillInstance, tier: number, at: Vec2, full: () => boolean, deploy: () => void): boolean {
    if (!socketSpec(inst, 'codicil') || !full()) return false;
    if (!this.queued(owner, inst)) {
      this.queues.push({ owner, inst, tier, at: { ...at }, full, deploy });
      noteSupportFired(inst, ['codicil_array'], this.world.time, {pos:at,tier});
    }
    return true;
  }

  bind(owner: Actor, inst: SkillInstance, actor: Actor, live: () => boolean, cast: object): void {
    if (!socketSpec(inst, 'counterseal')) return;
    let pair = this.pairs.find(p => p.owner === owner && p.inst.def.id === inst.def.id);
    if (!pair) { pair = { owner, inst, bearers: [] }; this.pairs.push(pair); }
    pair.bearers = pair.bearers.filter(b => b.live() && !b.actor.dead);
    if (pair.bearers.some(b => b.cast === cast && b.actor !== actor)) return;
    pair.bearers = pair.bearers.filter(b => b.actor !== actor);
    pair.bearers.push({ actor, live, cast });
    if (pair.bearers.length > 2) pair.bearers.shift();
  }

  get hasPairs(): boolean { return this.pairs.length > 0; }

  partner(owner: Actor, art: string, actor: Actor): Actor | undefined {
    const pair = this.pairs.find(p => p.owner === owner && p.inst.def.id === art);
    if (pair?.bearers.length !== 2 || !pair.bearers.some(b => b.actor === actor)) return;
    if (!pair.bearers.every(b => b.live() && this.world.isEnemyOf(owner, b.actor, actor.tier) && !b.actor.invulnerable)) return;
    const other = pair.bearers.find(b => b.actor !== actor)!.actor;
    if (dist(actor.pos, other.pos) <= 160 && this.world.lineOfFire(actor.pos, other.pos, actor.tier)) return other;
  }

  /** A meteor or inward shard already committed by a linked bearer keeps its destination. */
  departure(scroll: Scroll, payload = scroll.inst): SkillInstance {
    if (!scroll.host) return payload;
    const peer = this.partner(scroll.caster, scroll.inst.def.id, scroll.host);
    if (!peer) return payload;
    const fired = { ...payload, writSource: scroll.inst.writSource ?? scroll.inst };
    this.finalPairs.set(fired, { host: scroll.host, peer });
    return fired;
  }

  sharePacket(owner: Actor, inst: SkillInstance, actor: Actor, amounts: Partial<Record<DamageType, number>>): (() => void) | undefined {
    if ((!this.pairs.length && !this.finalPairs.has(inst)) || !socketSpec(inst, 'counterseal')) return;
    const final = this.finalPairs.get(inst);
    const other = final && final.host === actor && !final.peer.dead && !final.peer.invulnerable
      && this.world.isEnemyOf(owner, final.peer, actor.tier) && dist(actor.pos, final.peer.pos) <= 160 && this.world.lineOfFire(actor.pos, final.peer.pos, actor.tier)
      ? final.peer : this.partner(owner, inst.def.id, actor);
    if (!other) return;
    const share: [DamageType, number][] = [];
    for (const key of Object.keys(amounts) as DamageType[]) {
      const raw = amounts[key] ?? 0;
      if (raw <= 0) continue;
      share.push([key, raw * .25]); amounts[key] = raw * .75;
    }
    return () => {
      for (const [type, raw] of share) if (!other.dead) this.world.compassHit(other, owner, raw, type, 'Double Indictment');
      noteSupportFired(inst, ['double_indictment'], this.world.time, other);
    };
  }

  hazard(owner: Actor, inst: SkillInstance, source: object, tier: number, at: Vec2, end?: Vec2): void {
    const key = end ? 'passWire' : 'splitSeal';
    if (!socketSpec(inst, key) || owner.dead || end && (dist(at, end) < 3 || !this.world.lineOfFire(at, end, tier))) return;
    if (end && this.hazards.some(h => h.owner === owner && h.inst.def.id === inst.def.id && h.end && dist(h.at, at) < 4 && dist(h.end, end) < 4)) return;
    if (!end) this.hazards = this.hazards.filter(h => h.end || h.source !== source);
    const now = this.world.time;
    this.hazards.push({
      owner, inst, source, tier, at: { ...at }, end: end && { ...end }, born: now, expires: now + (end ? 2 : 3),
      previous: new Map(this.world.enemiesOf(owner, tier).map(a => [a, { ...a.pos }])),
    });
  }

  chainStart(shot: object, inst: SkillInstance, from: Vec2): void {
    if (socketSpec(inst, 'passWire')) this.shotOrigins.set(shot, { ...from });
  }
  chainArrived(shot: object, owner: Actor, inst: SkillInstance, actor: Actor): void {
    const from = this.shotOrigins.get(shot);
    if (from) { this.shotOrigins.delete(shot); this.hazard(owner, inst, shot, actor.tier, from, actor.pos); }
  }

  ended(owner: Actor, target: Actor): void {
    if (owner.dead || target.dead || target.life <= 0 || !this.world.isEnemyOf(owner, target, target.tier)
      || !owner.skills.some(s => s && socketSpec(s, 'verdict'))) return;
    const prior = this.openings.find(o => o.owner === owner && o.actor === target);
    if (prior) prior.until = this.world.time + 1.6;
    else this.openings.push({ owner, actor: target, until: this.world.time + 1.6 });
  }

  placed(owner: Actor, inst: SkillInstance): void {
    if (socketSpec(inst, 'bailiff')) this.subjects.add(owner);
  }

  direct(owner: Actor, inst: SkillInstance, target: Actor, type: DamageType): void {
    if (!this.world.isEnemyOf(owner, target, target.tier) || target.life <= 0) return;
    const now = this.world.time;
    const opening = this.openings.find(o => o.owner === owner && o.actor === target && o.until > now);
    if (opening && socketSpec(inst, 'verdict')) {
      this.openings.splice(this.openings.indexOf(opening), 1);
      const level = hostSockets(inst).find(s => s.def.verdict)!.level;
      const bonusLvl = Math.max(0, level - 1);
      const charLvl = Math.max(1, owner.level);
      target.damagePoise(5 + 0.5 * charLvl + 1.5 * bonusLvl, owner);
      this.world.compassHit(target, owner, 4 + 0.65 * charLvl + 1.5 * bonusLvl, type, 'Summary Judgment');
      noteSupportFired(inst, ['summary_judgment'], now, target);
      if (target.dead) return;
    }
    let nearest: Scroll | undefined;
    let distance = 136;
    for (const b of this.world.unboundWrits) {
      if (b.caster !== owner || b.tier !== target.tier || b.inst.def.id === inst.def.id || b.settled) continue;
      const gap = dist(b.pos, target.pos);
      if (!b.host && gap <= 150 && socketSpec(b.inst, 'bailiff')) this.move(b, owner, b.inst, target, true);
      if (b.host && b.host !== target && gap < distance && !b.heir && socketSpec(b.inst, 'successor')
        && this.world.canBearWrit(owner, b.inst, b.spec, target) && this.world.lineOfFire(b.host.pos, target.pos, b.tier)) {
        nearest = b; distance = gap;
      }
    }
    if (nearest) nearest.heir = { actor: target, from: nearest.host!, when: now + .34 };
    if (this.subjects.has(owner)) for (const body of this.world.awakeActorPool()) {
      const skill = body.summonInst;
      if (body.owner === owner && body.construct && skill && !body.dead && body.tier === target.tier &&
        skill.def.id !== inst.def.id && dist(body.pos, target.pos) <= 150 && socketSpec(skill, 'bailiff')) this.move(body, owner, skill, target, false);
    }
  }

  private move(body: Motion['body'], owner: Actor, inst: SkillInstance, target: Actor, loose: boolean): void {
    if (this.motions.some(m => m.body === body)) return;
    const start = body.pos, gap = dist(start, target.pos);
    if (gap < 2 || !this.world.lineOfFire(start, target.pos, target.tier)) return;
    const step = Math.min(gap, loose ? 140 : 11) / gap;
    const at = this.world.clipHostileOutsideSanctuary(owner.team, start,
      this.world.clipShot(start, { x: start.x + (target.pos.x - start.x) * step, y: start.y + (target.pos.y - start.y) * step }, target.tier));
    this.motions.push({ owner, inst, body, tier: target.tier, at, speed: loose ? 155 : 29, until: this.world.time + (loose ? 1 : .4) });
    noteSupportFired(inst, ['bailiffs_hand'], this.world.time, target);
  }

  update(dt: number): void {
    if (!this.queues.length && !this.openings.length && !this.pairs.length && !this.motions.length && !this.hazards.length) return;
    const now = this.world.time;
    for (const q of [...this.queues]) {
      const valid = !q.owner.dead && q.owner.tier === q.tier && socketSpec(q.inst, 'codicil');
      if (valid && q.full()) continue;
      this.queues.splice(this.queues.indexOf(q), 1);
      if (valid) q.deploy();
    }
    this.openings = this.openings.filter(o => !o.owner.dead && !o.actor.dead && o.until > now);
    this.pairs = this.pairs.filter(p => {
      p.bearers = p.bearers.filter(b => !b.actor.dead && b.live());
      return !p.owner.dead && p.bearers.length > 0;
    });
    this.motions = this.motions.filter(m => {
      const b = m.body;
      if (now > m.until || m.owner.dead || ('host' in b ? b.host || !this.world.unboundWrits.includes(b) : b.dead)) return false;
      const pos = b.pos, gap = dist(pos, m.at), f = Math.min(1, m.speed * dt / Math.max(.01, gap));
      const want = { x: pos.x + (m.at.x - pos.x) * f, y: pos.y + (m.at.y - pos.y) * f };
      if ('host' in b) {
        b.pos = this.world.clipHostileOutsideSanctuary(m.owner.team, pos, this.world.clampPos(want, 3, pos, { tier: m.tier, mover: m.owner }));
      } else {
        this.world.moveRigBody(b, this.world.clampPos(want, b.radius, pos, { tier: m.tier, mover: b }));
      }
      return gap > 1;
    });
    this.hazards = this.hazards.filter(h => {
      if (now >= h.expires || h.owner.dead) return false;
      for (const foe of this.world.enemiesOf(h.owner, h.tier)) {
        if (foe.tier !== h.tier) continue;
        const before = h.previous.get(foe), p = foe.pos, end = h.end ?? h.at, r = foe.radius + (h.end ? 2 : 11);
        h.previous.set(foe, { ...p });
        if (foe.invulnerable || !before || now - h.born < .12 || nearSegment(before, h.at, end) <= r) continue;
        if (nearSegment(p, h.at, end) > r && !crosses(before, p, h.at, end) &&
          nearSegment(h.at, before, p) > r && nearSegment(end, before, p) > r) continue;
        const key = h.end ? 'passWire' : 'splitSeal', level = hostSockets(h.inst).find(s => s.def[key])?.level;
        if (level) {
          const bonusLvl = Math.max(0, level - 1), charLvl = Math.max(1, h.owner.level);
          const dmg = h.end ? (3 + 0.5 * charLvl + 1 * bonusLvl) : (4 + 0.65 * charLvl + 1.5 * bonusLvl);
          this.world.compassHit(foe, h.owner, dmg, skillBaseTypeOf(h.inst.def.baseDamage) ?? 'physical', h.end ? 'Process Wire' : 'Severance Toll');
          noteSupportFired(h.inst, [h.end ? 'process_wire' : 'severance_toll'], now, foe);
        }
        return false;
      }
      return true;
    });
  }

  marks(): MagneticMark[] {
    const out: MagneticMark[] = [];
    const mark = (ink: MagneticMark['ink'], tier: number, points: Vec2[], color: string, size = 8) =>
      out.push({ kind: 'writInk', ink, points, tier, color, size });
    for (const q of this.queues) out.push({ kind: 'writInk', ink: 'queue', ownerId: q.owner.id, skillId: q.inst.def.id, tier: q.tier, points: [q.at], color: '#dfbef5' });
    for (const h of this.hazards) mark(h.end ? 'wire' : 'wax', h.tier, h.end ? [h.at, h.end] : [h.at], h.end ? '#e4aa86' : '#ed895b', 11);
    for (const m of this.motions) mark('trail', m.tier, [m.body.pos, m.at], '#94c5cf');
    for (const o of this.openings) mark('opening', o.actor.tier, [o.actor.pos], '#ffe89a', o.actor.radius + 4);
    for (const b of this.world.unboundWrits) if (b.heir && b.host) mark('heir', b.tier, [b.host.pos, b.heir.actor.pos], '#aae6ad');
    for (const p of this.pairs) if (p.bearers.length === 2) {
      const [a, b] = p.bearers;
      if (this.partner(p.owner, p.inst.def.id, a.actor)) mark('pair', a.actor.tier, [a.actor.pos, b.actor.pos], '#f0bb69');
    }
    return out;
  }
}
