import { angleTo, chance, clamp, dist, pointSegDist, rand, type Vec2 } from '../core/math';
import { mechanicBurst } from '../data/mechanicVisuals';
import type { Actor } from './actor';
import { noteSupportFired } from './supportPresentation';
import type { MagneticMark } from './magneticField';
import { fieldFootprint, type Meridian } from './meridian';
import { AOE_SHAPE, grantedTags, hostSockets, instanceMods, makeSkillInstance, skillContextTags, type SkillDef, type SkillInstance, type SupportInstance } from './skills';
import type { DamageType } from './stats';
import type { World, Projectile } from './world';

type Zone = World['zones'][number];
type Rim = { pos: Vec2; radius: number; facing: number; shape: number; arcRad?: number; meridian?: Meridian; outline?: () => Vec2[]; active?: () => boolean };
interface Beads {
  rim: Rim; inst: SkillInstance; caster: Actor; tier: number; type: DamageType; level: number; until: number; zone?: Zone;
  regrow: number[]; previous: Map<Actor, Vec2>; touching: Set<string>; points: Vec2[];
}
interface Pair {
  slow: Projectile;
  fast: Projectile;
  age: number;
  angle: number;
  center?: Vec2;
  radius: number;
}
const TAU = 2 * Math.PI;
const starDef: SkillDef = {
  id: 'hooked_star_mote', name: 'Hooked Star', description: 'A hooked star cast by an inscription.', color: '#ffe4a0',
  tags: ['spell', 'projectile', 'lightning'], manaCost: 0, cooldown: 0, useTime: 0,
  delivery: { type: 'projectile', speed: 340, radius: 4, range: 230 },
  baseDamage: {}, effects: [{ type: 'damage' }],
};
const at = (p: Vec2, angle: number, length: number) => ({ x: p.x + Math.cos(angle) * length, y: p.y + Math.sin(angle) * length });

export class CelestialInscriptions {
  private horologes = new WeakMap<Actor, number>();
  private waiting = new WeakMap<Actor, WeakMap<SupportInstance, { shot: Projectile; until: number }>>();
  private pairs = new Map<Projectile, Pair>();
  private rolls = new WeakSet<NonNullable<Actor['casting']>>();
  private hooks = new WeakMap<Projectile, { facing: number; side: number }>();
  private rims: Beads[] = [];
  constructor(private world: World) { }
  clear(): void {
    this.horologes = new WeakMap();
    this.waiting = new WeakMap();
    this.pairs.clear();
    this.rims.length = 0;
  }
  unmountRegion(inRegion: (p: Vec2) => boolean): void {
    if (this.rims.length) {
      this.rims = this.rims.filter(b => {
        if (b.zone) return this.world.zones.includes(b.zone);
        if (b.rim.active?.() === false) return false;
        return !inRegion(b.rim.pos);
      });
    }
  }
  wind(caster: Actor): boolean {
    if ((this.horologes.get(caster) ?? -Infinity) > this.world.time) return false;
    this.horologes.set(caster, this.world.time + .5);
    return true;
  }
  cast(caster: Actor, inst: SkillInstance, facing: number, tier: number): void {
    const gem = hostSockets(inst).find(s => s.def.hookedStar);
    if (!gem) return;
    const channel = caster.casting?.mode === 'channel' && caster.casting.inst === inst ? caster.casting : undefined;
    if (channel) {
      if (this.rolls.has(channel)) return;
      this.rolls.add(channel);
    }
    if (!chance(.3)) return;
    const star = makeSkillInstance(starDef, 1, 0), side = chance(.5) ? 1 : -1;
    const bonusLvl = Math.max(0, gem.level - 1);
    this.world.spawnProjectile(caster, star, caster.pos, facing + Math.PI, { tier, depth: 1, flat: { lightning: 4.5 + 0.7 * Math.max(1, caster.level) + 1.5 * bonusLvl } });
    const p = this.world.projectiles.at(-1);
    if (p?.inst === star) {
      noteSupportFired(inst, [gem.def.id], this.world.time, caster);
      p.pierce = p.chains = p.forks = 0;
      this.hooks.set(p, { facing, side });
    }
  }
  pair(p: Projectile): void {
    const gem = hostSockets(p.inst).find(s => s.def.colliderPair);
    if (!gem) return;
    let lane = this.waiting.get(p.caster);
    if (!lane) this.waiting.set(p.caster, lane = new WeakMap());
    const last = lane.get(gem);
    if (!last || this.world.time > last.until || last.shot.tier !== p.tier) {
      p.speed *= .5;
      lane.set(gem, { shot: p, until: this.world.time + 2 });
      return;
    }
    lane.delete(gem);
    p.speed *= 1.5;
    if (!last.shot.dissolved && this.world.projectiles.includes(last.shot)) {
      const pair: Pair = { slow: last.shot, fast: p, age: 0, radius: 0, angle: 0 };
      this.pairs.set(p, pair);
      this.pairs.set(last.shot, pair);
    }
  }
  flight(p: Projectile, step: number, dt: number): Vec2 | undefined {
    const hook = this.hooks.get(p);
    if (hook) {
      // A half-turn carries the star behind the shoulder and out on a parallel heading.
      const turn = Math.min(1, p.traveled / 58);
      p.dir = p.guideDir = hook.facing + hook.side * Math.PI * (1 - turn);
      return p.anchor = at(p.pos, p.dir, step);
    }
    const pair = this.pairs.get(p);
    if (!pair || p.returnPhase || p.heldByDusk) return;
    if (pair.center) {
      const t = Math.min(1, pair.age / .28);
      const a = pair.angle + TAU * t + (p === pair.fast ? Math.PI : 0);
      const pos = at(pair.center, a, (1 - t) * pair.radius);
      p.dir = p.guideDir = angleTo(p.pos, pos);
      return p.anchor = pos;
    }
    const other = p === pair.fast ? pair.slow : pair.fast;
    const bearing = angleTo(p.pos, other.pos);
    const delta = Math.atan2(Math.sin(bearing - p.guideDir), Math.cos(bearing - p.guideDir));
    const turn = (p === pair.fast ? 12 : 1.4) * dt;
    p.guideDir += clamp(delta, -turn, turn);
    p.dir = p.guideDir;
    return p.anchor = at(p.pos, p.dir, step);
  }
  private updatePairs(dt: number): void {
    if (!this.pairs.size) return;
    const live = new Set(this.world.projectiles);
    for (const [p, pair] of this.pairs) {
      if (p !== pair.fast) continue;
      const { fast, slow } = pair;
      const alive = (shot: Projectile) => !shot.dissolved && live.has(shot);
      if (alive(fast) && alive(slow) && fast.caster === slow.caster && fast.tier === slow.tier && !fast.caster.dead) {
        if (fast.heldByDusk || slow.heldByDusk || fast.vergeRemaining !== undefined || slow.vergeRemaining !== undefined) continue;
        if (!pair.center) {
          const gap = dist(fast.pos, slow.pos);
          if (gap > 25 || !this.world.lineOfFire(slow.pos, fast.pos, fast.tier)) continue;
          pair.center = { x: (fast.pos.x + slow.pos.x) / 2, y: (fast.pos.y + slow.pos.y) / 2 };
          pair.radius = clamp(gap / 2, 7, 13); pair.angle = angleTo(pair.center, slow.pos);
        }
        pair.age += dt * this.world.timeflow.actorScale(fast.caster);
        if (pair.age < .28) continue;
        fast.pos = { ...pair.center }; fast.anchor = { ...fast.pos };
        fast.radius *= 1.5;
        if (fast.radius0) fast.radius0 *= 1.5;
        const fTags = skillContextTags(fast.inst, grantedTags(fast.inst));
        const fExtra = instanceMods(fast.inst);
        fast.mult *= fast.caster.sheet.get('colliderFusionMult', fTags, fExtra);
        noteSupportFired(fast.inst, ['bimetallic_coil'], this.world.time, {pos:fast.pos,tier:fast.tier??fast.caster.tier});
        const foes = this.world.celestial.starTargets(fast.caster, fast.pos, fast.tier ?? fast.caster.tier, 260);
        if (foes.length) fast.dir = fast.guideDir = angleTo(fast.pos, foes[Math.floor(rand(0, foes.length))].pos);
        fast.traveled = 0; fast.age = 0;
        slow.dissolved = true;
      }
      this.pairs.delete(fast); this.pairs.delete(slow);
    }
  }
  rim(caster: Actor, inst: SkillInstance, rim: Rim, tier: number, type: DamageType, zone?: Zone, seconds = .32): void {
    const gem = hostSockets(inst).find(s => s.def.coronaBeads);
    if (!gem) return;
    const arc = rim.arcRad ?? (rim.shape === AOE_SHAPE.crescent ? Math.PI * 110 / 180 : TAU);
    const count = clamp(Math.round(rim.radius * arc / 20), 3, 28);
    this.rims.push({
      caster, inst, tier, rim, type, zone, level: gem.level, until: this.world.time + seconds,
      regrow: Array(count).fill(0), previous: new Map(), touching: new Set(), points: []
    });
  }
  private beadPoints(rim: Rim, count: number): Vec2[] {
    const arc = rim.arcRad ?? (rim.shape === AOE_SHAPE.crescent ? Math.PI * 110 / 180 : TAU);
    const outline = rim.outline?.() ?? (rim.meridian && fieldFootprint(rim.meridian, this.world.time).lip);
    if (outline?.length) {
      const lengths = [0];
      for (let i = 1; i < outline.length; i++) lengths.push(lengths[i - 1] + dist(outline[i - 1], outline[i]));
      return Array.from({ length: count }, (_, i) => {
        const d = lengths[lengths.length - 1] * (i + .5) / count;
        const k = Math.max(1, lengths.findIndex(n => n >= d));
        const a = outline[k - 1], b = outline[k], f = (d - lengths[k - 1]) / Math.max(.000001, lengths[k] - lengths[k - 1]);
        const pos = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
        return rim.outline ? pos : { x: rim.pos.x + rim.radius * pos.x, y: rim.pos.y + rim.radius * pos.y };
      });
    }
    return Array.from({ length: count }, (_, i) => {
      const a = rim.facing - arc / 2 + arc * (i + .5) / count;
      let r = rim.radius;
      if (rim.shape === AOE_SHAPE.square) r /= Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      if (rim.shape === AOE_SHAPE.triangle) {
        const local = ((a - rim.facing) % (TAU / 3) + TAU / 3) % (TAU / 3);
        r *= .625 / Math.cos(local - Math.PI / 3);
      }
      return at(rim.pos, a, r);
    });
  }
  tick(dt: number): void {
    this.updatePairs(dt);
    const now = this.world.time;
    for (let i = this.rims.length - 1; i >= 0; i--) {
      const b = this.rims[i];
      if (b.caster.dead || b.caster.tier !== b.tier || b.rim.active?.() === false || (b.zone ? !this.world.zones.includes(b.zone) : now > b.until)) {
        this.rims.splice(i, 1); continue;
      }
      if (b.zone && !b.zone.exploded && !b.zone.meridian?.turns) continue;
      if (b.zone?.fillRate && !b.zone.edge && b.zone.shape !== AOE_SHAPE.crescent) { b.points = []; continue; }
      if (b.rim.meridian?.turns) {
        const progress = (now - b.rim.meridian.start) / b.rim.meridian.span;
        if (progress < .04 || progress >= 1) { b.points = []; continue; }
      }
      const current = this.beadPoints(b.rim, b.regrow.length);
      const touching = new Set<string>(), previous = new Map<Actor, Vec2>();
      for (const foe of this.world.enemiesOf(b.caster, b.tier)) {
        if (foe.dead || foe.tier !== b.tier || foe.untargetable || foe.invulnerable || !this.world.hostileTo(b.caster, foe, b.tier)) continue;
        const from = b.previous.get(foe) ?? foe.pos;
        previous.set(foe, { ...foe.pos });
        for (let k = 0; k < current.length; k++) {
          const point = current[k], prior = b.points[k] ?? point, key = foe.id + '/' + k, r = foe.radius + 2;
          if (dist(foe.pos, point) <= r) touching.add(key);
          if (b.regrow[k] > now || b.touching.has(key)) continue;
          if (pointSegDist(0, 0, from.x - prior.x, from.y - prior.y, foe.pos.x - point.x, foe.pos.y - point.y) > r
            || !this.world.lineOfFire(b.rim.pos, point, b.tier)) continue;
          b.regrow[k] = now + 2;
          noteSupportFired(b.inst, ['diamond_ring_corona'], now, {pos:point,tier:b.tier});
          this.world.compassHit(foe, b.caster, 3 + 0.45 * Math.max(1, b.caster.level) + Math.max(0, b.level - 1), b.type, "Baily's Corona");
          this.world.flashes.push({ pos: { ...point }, radius: 7, fx: mechanicBurst('syzygyCorona'), color: '#fff1aa', life: .18, maxLife: .18, recoveryCueTier: b.tier });
        }
      }
      b.previous = previous; b.points = current; b.touching = touching;
    }
  }
  marks(): MagneticMark[] {
    const marks: MagneticMark[] = [];
    for (const b of this.rims) for (let i = 0; i < b.points.length; i++) {
      if (b.regrow[i] <= this.world.time) marks.push({ kind: 'coronaBead', points: [b.points[i]], tier: b.tier, color: '#fff1aa', size: 2.6 });
    }
    return marks;
  }
}
