import { angleTo, dist, pointSegDist, type Vec2 } from '../core/math';
import { mechanicBurst } from '../data/mechanicVisuals';
import type { Actor } from './actor';
import type { MagneticMark } from './magneticField';
import { hostSockets, socketSpec, type SkillInstance } from './skills';
import { STATUS_DEFS } from './status';
import { noteSupportFired } from './supportPresentation';
import type { World, Projectile } from './world';
import type { Meridian } from './meridian';
type Site = {
  owner: Actor;
  at: Vec2;
  tier: number;
  expires: number;
};
type Gate = Site & {
  end: Vec2;
  inst: SkillInstance;
};
type Spark = Site & {
  inst: SkillInstance;
  level: number;
  born: number;
};
type Winding = Site & {
  key: object;
  ready: boolean;
};
type Coil = {
  owner: Actor;
  inst: SkillInstance;
  spent: boolean;
  draggedAt?: number;
};
type Impression = {
  owner: Actor;
  key: object;
  status: string;
  count: number;
};
type Wave = Site & {
  skillId: string;
  radius: number;
  color: string;
  meridian: Meridian;
  land: () => void;
};
const midpoint = (a: Vec2, b: Vec2): Vec2 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const along = (p: Vec2, dir: number, d: number) => ({ x: p.x + Math.cos(dir) * d, y: p.y + Math.sin(dir) * d });
// A gate is a short slab between two poles. Clip the proposed flight step against both axes.
function gateInterval(g: Gate, p: Vec2, dir: number, reach: number): [
  number,
  number
] | undefined {
  const bearing = angleTo(g.at, g.end), origin = midpoint(g.at, g.end);
  const x = p.x - origin.x, y = p.y - origin.y;
  const c = Math.cos(bearing), s = Math.sin(bearing);
  let lo = 0, hi = reach;
  for (const [offset, v, half] of [[x * c + y * s, Math.cos(dir - bearing), Math.max(8, dist(g.at, g.end) / 2)],
    [y * c - x * s, Math.sin(dir - bearing), 6]]) {
    if (Math.abs(v) < .00001) {
      if (Math.abs(offset) > half)
        return;
    }
    else {
      const t1 = (-half - offset) / v, t2 = (half - offset) / v;
      lo = Math.max(lo, Math.min(t1, t2));
      hi = Math.min(hi, Math.max(t1, t2));
    }
  }
  if (hi - lo > .00001)
    return [lo, hi];
}
export class CompassInscriptions {
  private windingEchoes: (Site & { fired: boolean })[] = [];
  private windings: Winding[] = [];
  private placements: Site[] = [];
  private gates: Gate[] = [];
  private sparks: Spark[] = [];
  private waves: Wave[] = [];
  private coils = new Map<Actor, Coil>();
  private lastGate = new WeakMap<Projectile, Gate>();
  private footprints = new Map<Actor, Impression>();
  private channelShots = new WeakMap<object, boolean>();
  constructor(private world: World) { }
  clear(): void {
    this.windings = [];
    this.windingEchoes = [];
    this.placements = [];
    this.gates = [];
    this.sparks = [];
    this.waves = [];
    this.coils.clear();
    this.lastGate = new WeakMap();
    this.channelShots = new WeakMap();
    this.footprints.clear();
  }
  unmountRegion(inRegion: (p: Vec2) => boolean): void {
    if (this.windingEchoes.length) this.windingEchoes = this.windingEchoes.filter(s => !inRegion(s.at));
    if (this.windings.length) this.windings = this.windings.filter(s => !inRegion(s.at));
    if (this.placements.length) this.placements = this.placements.filter(s => !inRegion(s.at));
    if (this.sparks.length) this.sparks = this.sparks.filter(s => !inRegion(s.at));
    if (this.waves.length) this.waves = this.waves.filter(w => !inRegion(w.at));
    if (this.gates.length) this.gates = this.gates.filter(g => !(inRegion(g.at) && inRegion(g.end)));
    for (const a of [...this.coils.keys()]) {
      if (a.dead || this.world.actorById(a.id) !== a) this.coils.delete(a);
    }
    for (const [target, imp] of [...this.footprints.entries()]) {
      if (target.dead || imp.owner.dead || this.world.actorById(target.id) !== target) this.footprints.delete(target);
    }
  }
  update(): void {
    const live = (s: Site) => !s.owner.dead && s.expires > this.world.time;
    if (this.windingEchoes.length) this.windingEchoes = this.windingEchoes.filter(live);
    if (this.windings.length) {
      for (const star of this.windings) if (star.ready && !live(star) && !star.owner.dead) this.fadeWinding(star, false);
      this.windings = this.windings.filter(live);
    }
    if (this.placements.length)
      this.placements = this.placements.filter(live);
    if (this.gates.length)
      this.gates = this.gates.filter(live);
    if (this.sparks.length)
      this.sparks = this.sparks.filter(live);
    for (const [a, c] of this.coils)
      if (a.dead || ((!a.push || a.push.inst !== c.inst) && (c.draggedAt ?? -Infinity) < this.world.time - .12))
        this.coils.delete(a);
    for (const [target, imp] of this.footprints)
      if (target.dead || imp.owner.dead)
        this.footprints.delete(target);
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      if (!w.owner.dead && w.expires > this.world.time)
        continue;
      this.waves.splice(i, 1);
      if (!w.owner.dead)
        w.land();
    }
  }
  channelWind(state: object, owner: Actor, inst: SkillInstance, aim: Vec2, tier: number): boolean {
    const prior = this.channelShots.get(state);
    if (prior !== undefined)
      return prior;
    const ready = this.wind(owner, inst, aim, tier);
    this.channelShots.set(state, ready);
    return ready;
  }
  wind(owner: Actor, inst: SkillInstance, rawAim: Vec2, tier: number): boolean {
    const gem = hostSockets(inst).find(s => s.def.coilCadence);
    if (!gem)
      return false;
    const aim = this.world.clipHostileOutsideSanctuary(owner.team, owner.pos, rawAim);
    const i = this.windings.findIndex(s => s.owner === owner && s.key === gem);
    const old = i >= 0 ? this.windings.splice(i, 1)[0] : undefined;
    if (old && old.expires > this.world.time && old.tier === tier) {
      const nearby = dist(old.at, aim) <= 64;
      if (old.ready) {
        this.fadeWinding(old, nearby);
        if (nearby) {
          noteSupportFired(inst, [gem.def.id], this.world.time, {pos:aim,tier});
          return true;
        }
      } else if (nearby) {
        this.windings.push({ ...old, at: midpoint(old.at, aim), ready: true, expires: this.world.time + 4 });
        return false;
      }
    }
    this.windings.push({ owner, key: gem, ready: false, at: { ...aim }, tier, expires: this.world.time + 2 });
    return false;
  }
  private fadeWinding(star: Winding, fired: boolean): void {
    this.windingEchoes.push({ ...star, fired, expires: this.world.time + .32 });
  }
  placed(owner: Actor, inst: SkillInstance, pos: Vec2, tier: number): void {
    if (!socketSpec(inst, 'railGate'))
      return;
    const i = this.placements.findIndex(s => s.owner === owner);
    const old = i < 0 ? undefined : this.placements.splice(i, 1)[0];
    const site = { owner, at: { ...pos }, tier, expires: this.world.time + 8 };
    if (old && old.tier === tier && old.expires > this.world.time && dist(old.at, pos) <= 110) {
      const end = dist(old.at, pos) < 1 ? along(pos, owner.facing + Math.PI / 2, 8) : { ...pos };
      this.gates.push({ ...old, end, inst, expires: this.world.time + 4 });
      noteSupportFired(inst, ['twin_terrellas'], this.world.time, {pos,tier});
    }
    else
      this.placements.push(site);
  }
  gateTravel(p: Projectile, step: number): number {
    if (!this.gates.length || step <= 0)
      return step;
    let first: Gate | undefined, entry = Infinity, exit = Infinity;
    for (const g of this.gates) {
      if ((p.tier ?? p.caster.tier) !== g.tier)
        continue;
      const interval = gateInterval(g, p.pos, p.dir, step + 200);
      if (g === this.lastGate.get(p)) {
        if (interval && interval[0] < .01)
          continue;
        this.lastGate.delete(p);
      }
      if (interval && interval[0] < entry) {
        first = g;
        [entry, exit] = interval;
      }
    }
    if (!first || entry >= step)
      return step;
    const brake = .32, remaining = step - entry, width = exit - entry;
    if (remaining * brake < width)
      return entry + remaining * brake;
    // Apply one rail multiplier per flight. A Winding round still feels the entry brake.
    const boost = p.railCast || p.gateReleased ? 1 : 3;
    this.lastGate.set(p, first);
    p.speed *= boost;
    p.gateReleased = true;
    noteSupportFired(first.inst, ['twin_terrellas'], this.world.time, {pos:p.pos,tier:first.tier});
    return exit + (remaining - width / brake) * boost;
  }
  markShove(target: Actor, owner: Actor, inst: SkillInstance): void {
    if (socketSpec(inst, 'carryImpulse') && this.world.hostileTo(owner, target))
      this.coils.set(target, { owner, inst, spent: false });
    else
      this.coils.delete(target);
  }
  drag(target: Actor, owner: Actor, inst: SkillInstance, from: Vec2, to: Vec2, speed: number, dt: number, damping: number): void {
    let coil = this.coils.get(target);
    if (!coil || coil.inst !== inst || coil.owner !== owner) {
      coil = { owner, inst, spent: false };
      this.coils.set(target, coil);
    }
    coil.draggedAt = this.world.time;
    this.moveShove(target, from, to, speed, dt, damping);
  }
  moveShove(target: Actor, from: Vec2, to: Vec2, speed: number, dt: number, damping: number): void {
    const coil = this.coils.get(target);
    if (!coil || (target.push && target.push.inst !== coil.inst && coil.draggedAt !== this.world.time) || coil.owner.dead || speed < 20 || dist(from, to) < .01)
      return;
    let touched = false;
    const bearing = angleTo(from, to);
    for (const foe of this.world.enemiesOf(coil.owner, target.tier)) {
      if (foe === target || foe.tier !== target.tier || foe.construct || foe.dead || foe.downed || foe.invulnerable || foe.untargetable
        || !!foe.flying !== !!target.flying || foe.sheet.get('phasing') > 0 || target.sheet.get('phasing') > 0)
        continue;
      const d = dist(to, foe.pos);
      const gap = pointSegDist(foe.pos.x, foe.pos.y, from.x, from.y, to.x, to.y) - foe.radius - target.radius;
      if (gap > 38 || !this.world.lineOfFire(to, foe.pos, target.tier))
        continue;
      if (gap <= 0 && !coil.spent) {
        this.world.pushActor(foe, bearing, speed * .38 / damping, coil.owner, coil.inst, { noAuthority: true });
        touched = true;
      }
      else if (gap > 0 && d > 1) {
        if (foe.anchored || foe.leap || foe.heldBy !== undefined)
          continue;
        const pull = Math.min(gap, Math.min(speed * .22, 85) * dt * (1 - gap / 38) / foe.effectiveWeight());
        foe.pos = this.world.clampPos(along(foe.pos, angleTo(foe.pos, to), pull), foe.radius, foe.pos, { mover: foe });
      }
    }
    if (touched) {
      coil.spent = true;
      noteSupportFired(coil.inst, ['coercive_flux'], this.world.time, target);
    }
  }
  plantSpark(owner: Actor, inst: SkillInstance, target: Actor, from: Vec2): void {
    const gem = hostSockets(inst).find(s => s.def.sparkGap);
    if (!gem || !this.world.hostileTo(owner, target))
      return;
    const at = dist(target.pos, from) > 1 ? along(target.pos, angleTo(target.pos, from), target.radius) : { ...target.pos };
    const old = this.sparks.find(s => s.owner === owner && s.tier === target.tier && dist(s.at, at) < 8);
    if (old) {
      old.expires = this.world.time + 3;
      return;
    }
    this.sparks.push({ owner, inst, level: gem.level, at, tier: target.tier, expires: this.world.time + 3, born: this.world.time });
    noteSupportFired(inst, [gem.def.id], this.world.time, target);
  }
  get hasSparks(): boolean { return this.sparks.length > 0; }
  strikeSparks(source: Actor, inst: SkillInstance, tier: number, inside: (p: Vec2, r: number) => boolean, lightning: () => boolean): void {
    let qualified: boolean | undefined;
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const spark = this.sparks[i];
      if (spark.tier !== tier || (spark.born === this.world.time && spark.owner === source && spark.inst === inst) || !inside(spark.at, 5))
        continue;
      if (!(qualified ??= lightning()))
        return;
      this.sparks.splice(i, 1);
      this.burst(spark.at, tier, 26, '#ffe481');
      for (const foe of this.world.enemiesOf(spark.owner, tier)) {
        if (foe.tier !== tier || dist(foe.pos, spark.at) > 26 + foe.radius || foe.invulnerable || !this.world.lineOfFire(spark.at, foe.pos, tier))
          continue;
        this.world.compassHit(foe, spark.owner, 5 + 0.8 * Math.max(1, spark.owner.level) + 2 * Math.max(0, spark.level - 1), 'lightning', 'Spark-Gap Condenser');
        if (!foe.dead)
          this.world.pushActor(foe, angleTo(foe.pos, spark.at), Math.min(15, dist(foe.pos, spark.at)), spark.owner);
      }
    }
  }
  status(target: Actor, id: string, owner?: Actor, inst?: SkillInstance): void {
    const def = STATUS_DEFS[id];
    if (!def || def.beneficial)
      return;
    const gem = inst && hostSockets(inst).find(s => s.def.fluxImprint);
    if (!owner || !inst || !gem || !this.world.hostileTo(owner, target)) {
      this.footprints.delete(target);
      return;
    }
    const old = this.footprints.get(target);
    const count = old?.owner === owner && old.key === gem && old.status === id ? old.count + 1 : 1;
    if (count < 3) {
      this.footprints.set(target, { owner, key: gem, status: id, count });
      return;
    }
    this.footprints.delete(target);
    const type = def.dotType ?? def.element ?? 'physical';
    this.burst(target.pos, target.tier, 18, def.color);
    for (const foe of this.world.enemiesOf(owner, target.tier)) {
      if (foe.tier === target.tier && dist(foe.pos, target.pos) <= 18 + foe.radius && !foe.invulnerable && this.world.lineOfFire(target.pos, foe.pos, target.tier))
        this.world.compassHit(foe, owner, 4 + 0.7 * Math.max(1, owner.level) + 2 * Math.max(0, gem.level - 1), type, 'Resonant Imprint');
    }
    noteSupportFired(inst, [gem.def.id], this.world.time, target);
  }
  private burst(pos: Vec2, tier: number, radius: number, color: string): void {
    this.world.flashes.push({ fx: mechanicBurst('telluricDissonance'), pos: { ...pos }, radius, color, life: .22, maxLife: .22, recoveryCueTier: tier });
  }
  nova(owner: Actor, at: Vec2, tier: number, color: string, radius: number, meridian: Meridian, land: () => void, skillId: string): void {
    this.waves.push({ skillId, owner, at: { ...at }, tier, color, radius, meridian, expires: meridian.start + meridian.span, land });
  }
  marks(): MagneticMark[] {
    const marks: MagneticMark[] = [];
    for (const s of this.sparks)
      marks.push({ kind: 'spark', points: [s.at], tier: s.tier, color: '#ffe181' });
    for (const s of this.windingEchoes)
      marks.push({ kind: s.fired ? 'windingRelease' : 'windingFade', points: [s.at], tier: s.tier, color: '#99d9ff', size: Math.max(0,(s.expires - this.world.time) / .32) });
    for (const s of this.windings)
      marks.push({ kind: 'winding', points: [s.at], tier: s.tier, color: '#99d9ff', size: s.ready ? 8 : 4 });
    for (const s of this.placements)
      marks.push({ kind: 'gimbal', points: [s.at], tier: s.tier, color: '#93e3e8' });
    for (const [target, imprint] of this.footprints) {
      if (!target.dead && !imprint.owner.dead)
        marks.push({kind:'imprint',points:[{x:target.pos.x,y:target.pos.y-target.radius-4}],tier:target.tier,
          color:STATUS_DEFS[imprint.status].color,size:imprint.count});
    }
    for (const g of this.gates)
      marks.push({ kind: 'gate', points: [g.at, g.end], tier: g.tier, color: '#93e3e8' });
    for (const w of this.waves)
      marks.push({ kind: 'meridian', skillId: w.skillId, points: [w.at], tier: w.tier, color: w.color, size: w.radius, meridian: w.meridian });
    for (const a of this.coils.keys())
      marks.push({ kind: 'coil', points: [a.pos], tier: a.tier, size: a.radius + 4, color: '#e9b26e' });
    for (const p of this.world.projectiles)
      if (p.railCast || p.gateReleased)
        marks.push({ kind: 'rail', points: [p.pos, along(p.pos, p.dir, -Math.min(26, p.traveled))], tier: p.tier ?? p.caster.tier, color: p.color });
    return marks;
  }
}
