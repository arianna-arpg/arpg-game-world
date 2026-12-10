import { angleTo, clamp, dist, pointSegDist, rand, type Vec2 } from '../core/math';
import { mechanicBurst } from '../data/mechanicVisuals';
import type { Actor } from './actor';
import { buffWithSource } from './buffSource';
import type { MagneticMark } from './magneticField';
import { effectiveSkillLevel, instanceMods, instanceSyzygy, skillContextTags, type SkillInstance } from './skills';
import type { DamageType } from './stats';
import type { SyzygyPole } from './syzygy';
import type { Projectile, World } from './world';

type Zone = World['zones'][number];
type Flat = Partial<Record<DamageType, number>>;
type Strike = (caster: Actor, inst: SkillInstance, foe: Actor, mult: number, from: Vec2, tier: number, flat?: Flat) => void;
const offset = (p: Vec2, a: number, r: number): Vec2 => ({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r });
const ink = { solar: '#ffbd58', lunar: '#a6c7ff' };
export const starBucket = (inst: SkillInstance) => Math.ceil((18 + 2 * (effectiveSkillLevel(inst) - 1)) * (instanceSyzygy(inst)?.starBucketScale ?? 1));
export const starCapacity = (inst: SkillInstance) => instanceSyzygy(inst)?.starCapacity ?? 6;
const bankArt = (a: Actor) => a.skills.find(s => s?.def.syzygy?.kind === 'stars');

export class CelestialArts {
  private wells = new Map<Actor, { radius: number; spin: number }>();
  private strokes: { mark: MagneticMark; until: number }[] = [];
  constructor(private world: World, private strike: Strike) { }

  clear(): void { this.wells.clear(); this.strokes.length = 0; }
  bank(a: Actor, paid: number): void {
    const inst = bankArt(a);
    if (!inst || paid <= 0) return;
    const bucket = starBucket(inst), cap = starCapacity(inst);
    const total = a.syzygyStarMana + paid;
    a.syzygyStars = Math.min(cap, a.syzygyStars + Math.floor(total / bucket));
    a.syzygyStarMana = a.syzygyStars >= cap ? 0 : total % bucket;
  }

  tickActor(a: Actor, dt: number): void {
    if ((a.syzygyStars || a.syzygyStarMana) && (a.dead || !bankArt(a))) a.syzygyStars = a.syzygyStarMana = 0;
    if (a.dead) { a.syzygyNeedle = a.syzygyOverload = 0; return; }
    if (a.syzygyOverload > 0) {
      const left = Math.max(0, a.syzygyOverload - dt);
      a.syzygyNeedle *= left / a.syzygyOverload;
      a.syzygyOverload = left;
    } else if (a.syzygyNeedle) {
      a.syzygyIdleFor += dt;
      // A small opposite remainder survives long enough for the next alternating cast.
      a.syzygyNeedle *= Math.exp(-dt * (a.syzygyIdleFor < 5 ? .025 : .8));
      if (Math.abs(a.syzygyNeedle) < .0001) a.syzygyNeedle = 0;
    }
  }

  drive(a: Actor, inst: SkillInstance, pole: SyzygyPole, amount: number, canSpend: boolean, mult = 1): void {
    if (!amount || a.dead) return;
    const tags = skillContextTags(inst), mods = instanceMods(inst);
    const full = canSpend && a.buffs.has('equinox_transit');
    if (full) {
      a.removeBuff('equinox_transit');
      this.world.applyRestore(a, { resource: 'mana', amount: a.maxMana() * .08 });
    }
    const prev = a.syzygyNeedle;
    a.syzygyLastInst = inst; a.syzygyLastPole = pole;
    if (a.syzygyOverload <= 0) {
      a.syzygyIdleFor = 0;
      a.syzygyNeedle = clamp(prev + (pole === 'solar' ? amount : -amount), -100, 100);
      if (Math.abs(a.syzygyNeedle) === 100) {
        a.syzygyOverload = 3;
        a.addBuff(buffWithSource({ type: 'buff', id: 'equinox_transit', duration: 6 * a.sheet.get('totalityDuration', tags, mods) * a.sheet.get('effectDuration', tags, mods), mods: [] }, inst));
      }
    }
    if (!full && prev * a.syzygyNeedle >= 0) return;
    const radius = (full ? 40 : 30) * a.sheet.get('aoeRadius', tags, mods);
    const wave = full ? .8 : .32 * (1 + a.sheet.get('counterweightBonus', tags, mods));
    const scale = mult * wave * a.sheet.get('equinoxBurst', tags, mods);
    this.world.flashes.push({ pos: { ...a.pos }, radius, fx: mechanicBurst('syzygyEquinox'), color: full ? '#fff4b4' : '#c5adc9', life: .28, maxLife: .28, recoveryCueTier: a.tier });
    for (const foe of this.world.enemiesOf(a)) {
      if (this.world.hostileTo(a, foe) && dist(a.pos, foe.pos) <= radius + foe.radius && this.world.lineOfFire(a.pos, foe.pos, a.tier)) {
        // A support field has no base damage. Its crossing borrows the captured luminary's hit.
        this.strike(a, inst, foe, scale, a.pos, a.tier);
      }
    }
  }

  spend(a: Actor): { count: number; power: number } {
    const count = a.syzygyStars, power = 1 + Math.abs(a.syzygyNeedle) * .006;
    if (count) { a.syzygyStars = 0; a.syzygyNeedle = 0; }
    return { count, power };
  }
  starTargets(a: Actor, origin: Vec2, tier: number, reach: number): Actor[] {
    return this.world.enemiesOf(a, tier).filter(e => this.world.hostileTo(a, e, tier)
      && !e.invulnerable && dist(origin, e.pos) <= reach && this.world.lineOfFire(origin, e.pos, tier))
      .sort((a, b) => dist(origin, a.pos) - dist(origin, b.pos));
  }
  launchStar(a: Actor, inst: SkillInstance, at: Vec2, facing: number, index: number, count: number,
    tier: number, mult: number, flat?: Flat, targets?: Actor[]): void {
    const side = index - (count - 1) / 2, from = this.world.clipShot(at, offset(at, facing + Math.PI / 2, side * 3), tier);
    const target = targets?.length ? targets[index % targets.length] : undefined;
    this.world.spawnProjectile(a, inst, from, target ? angleTo(from, target.pos) : facing + side * .12, { tier, mult, flat });
  }

  private line(a: Actor, inst: SkillInstance, left: Vec2, right: Vec2, width: number, color: string, mult: number, tier: number, flat?: Flat): void {
    this.strokes.push({ mark: { kind: 'eclipticCut', points: [left, right], size: width, color, tier }, until: this.world.time + .18 });
    for (const foe of this.world.enemiesOf(a, tier)) {
      if (this.world.hostileTo(a, foe, tier) && pointSegDist(foe.pos.x, foe.pos.y, left.x, left.y, right.x, right.y) <= width + foe.radius && this.world.lineOfFire(
        { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 }, foe.pos, tier)) this.strike(a, inst, foe, mult, left, tier, flat);
    }
  }
  crosscut(a: Actor, inst: SkillInstance, at: Vec2, facing: number, half: number, pole: SyzygyPole, needle: number, tier: number, mult: number, flat?: Flat): void {
    const mid = offset(at, facing, 7), axis = facing + Math.PI / 2;
    const clip = (p: Vec2) => this.world.clipShot(at, p, tier);
    const left = clip(offset(mid, axis, -half)), right = clip(offset(mid, axis, half));
    this.line(a, inst, left, right, 4, ink[pole], mult, tier, flat);
    const count = 1 + (instanceSyzygy(inst)?.extraBodies ?? 0) + Math.min(2, Math.floor(Math.abs(needle) / 35));
    for (let i = 0; i < count; i++) {
      const t = (i + rand(.12, .88)) / count;
      const spot = { x: left.x + (right.x - left.x) * t, y: left.y + (right.y - left.y) * t };
      this.world.spawnProjectile(a, inst, spot, facing, { tier, mult: mult * .38, flat, celestialTrap: pole });
    }
  }

  registerWell(a: Actor, radius: number): void {
    this.wells.set(a, { radius, spin: this.wells.get(a)?.spin ?? (rand(0, 1) < .5 ? -1 : 1) });
  }
  launch(p: Projectile): void {
    if (!this.wells.size) return;
    for (const [well, { radius }] of this.wells) {
      if (!well.dead && well.owner === p.caster && well.tier === p.tier && dist(well.pos, p.pos) <= radius && this.world.lineOfFire(well.pos, p.pos, well.tier)) {
        p.wellVelocity = { x: Math.cos(p.dir) * p.speed, y: Math.sin(p.dir) * p.speed }; break;
      }
    }
  }
  orbit(p: Projectile, dt: number, step: number): Vec2 | undefined {
    const v = p.wellVelocity;
    // Angular motion and a radial spring share one velocity. Their weighted sum also handles overlapping wells.
    if (!v) return;
    let x = 0, y = 0, weight = 0;
    for (const [well, { radius, spin }] of this.wells) {
      if (well.dead || well.owner !== p.caster || well.tier !== p.tier) continue;
      const r = dist(p.pos, well.pos);
      if (r > radius * 1.3 || !this.world.lineOfFire(well.pos, p.pos, well.tier)) continue;
      const a = r > .1 ? angleTo(well.pos, p.pos) : p.dir;
      const rest = radius * clamp(.98 - p.speed / 1000, .22, .86);
      const radial = clamp((rest - r) * 9, -p.speed, p.speed), tangent = Math.min(p.speed, rest * 4.5) * spin;
      const w = clamp(1.4 - r / radius, .1, 1);
      x += (Math.cos(a) * radial - Math.sin(a) * tangent) * w;
      y += (Math.sin(a) * radial + Math.cos(a) * tangent) * w;
      weight += w;
    }
    if (!weight) { p.wellVelocity = undefined; p.anchor = { ...p.pos }; return; }
    const blend = 1 - Math.exp(-dt * 13);
    v.x += (x / weight - v.x) * blend; v.y += (y / weight - v.y) * blend;
    p.dir = p.guideDir = Math.atan2(v.y, v.x);
    const elapsed = step / Math.max(1, p.speed);
    return { x: p.pos.x + v.x * elapsed, y: p.pos.y + v.y * elapsed };
  }

  capture(p: Projectile, from: Vec2, travel: number, age: number): boolean {
    const to = p.pos, distance = dist(from, to);
    if (!p.bodyPole || distance === 0) return false;
    const point = (t: number) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
    let first: Zone | undefined, fraction = Infinity;
    for (const z of this.world.zones) {
      if (z.inst.def.syzygy?.kind !== 'vespers' || z.inst.def.ultimate || z.duskBody || !z.exploded
        || z.linger <= 0 || z.caster !== p.caster || (z.tier ?? z.caster.tier) !== p.tier) continue;
      if (!z.meridian && dist(z.pos, from) > distance + z.radius * 1.6) continue;
      const inside = this.world.zoneHas(z, from, 0);
      const steps = Math.max(1, Math.ceil(distance / Math.max(2, z.radius * .18)));
      for (let i = 1; i <= steps; i++) {
        if (this.world.zoneHas(z, point(i / steps), 0) === inside) continue;
        let lo = (i - 1) / steps, hi = i / steps;
        for (let n = 0; n < 8; n++) {
          const mid = (lo + hi) / 2;
          if (this.world.zoneHas(z, point(mid), 0) === inside) lo = mid;
          else hi = mid;
        }
        if (hi < fraction && this.world.lineOfFire(from, point(hi), p.tier)) {
          first = z; fraction = hi;
        }
        break;
      }
    }
    if (!first) return false;
    p.pos = point(fraction);
    p.traveled = travel + (p.traveled - travel) * fraction;
    p.age = age + (p.age - age) * fraction;
    first.duskBody = p;
    p.heldByDusk = first;
    return true;
  }
  tickRing(z: Zone, dt: number): void {
    const body = z.duskBody, n = z.domainAffected?.size ?? 0;
    if (body?.bodyPole && body.heldByDusk === z && !body.dissolved && z.linger > 0 && n && !z.caster.dead) {
      const spec = instanceSyzygy(z.inst), swing = z.caster.sheet.get('syzygySwing', skillContextTags(z.inst), instanceMods(z.inst));
      this.drive(z.caster, body.inst, body.bodyPole, (spec?.feed ?? 3) * Math.min(n, 4) * swing * Math.min(dt, z.linger), false, body.mult);
    }
  }
  eclipse(p: Projectile, from: Vec2): void {
    if (p.bodyPole !== 'lunar' || !p.returnPhase) return;
    for (const sun of this.world.projectiles) {
      if (sun.bodyPole !== 'solar' || sun.caster !== p.caster || sun.tier !== p.tier || sun.dissolved || p.occluded?.has(sun)) continue;
      if (pointSegDist(sun.pos.x, sun.pos.y, from.x, from.y, p.pos.x, p.pos.y) > sun.radius + p.radius || !this.world.lineOfFire(from, sun.pos, p.tier)) continue;
      (p.occluded ??= new Set()).add(sun); sun.occludedUntil = this.world.time + .23;
      this.line(p.caster, p.inst, offset(sun.pos, p.dir, -15), offset(sun.pos, p.dir, 15), 3, '#eacfff', p.mult * .65, p.tier ?? p.caster.tier, p.flat);
    }
  }
  trap(p: Projectile): boolean {
    const foe = this.world.enemiesOf(p.caster, p.tier).find(e => this.world.hostileTo(p.caster, e, p.tier) && !e.invulnerable && !e.untargetable && dist(e.pos, p.pos) <= e.radius + p.radius && this.world.lineOfFire(p.pos, e.pos, p.tier));
    if (!foe) return false;
    this.strike(p.caster, p.inst, foe, p.mult, p.pos, p.tier ?? p.caster.tier, p.flat);
    this.world.flashes.push({ pos: { ...p.pos }, radius: 12, fx: mechanicBurst(p.bodyPole === 'solar' ? 'syzygyCorona' : 'syzygyUmbra'), color: ink[p.bodyPole!], life: .18, maxLife: .18, recoveryCueTier: p.tier });
    return true;
  }
  tick(): void {
    for (const well of this.wells.keys()) if (well.dead || !well.owner || well.owner.dead) this.wells.delete(well);
    if (this.strokes.length) this.strokes = this.strokes.filter(s => s.until > this.world.time);
  }
  marks(): MagneticMark[] {
    const marks = this.strokes.map(s => s.mark);
    for (const [well, { radius, spin }] of this.wells) marks.push({ kind: 'orreryWell', points: [well.pos], tier: well.tier, size: radius * spin, color: '#e7c989' });
    for (const p of this.world.projectiles) {
      if (!p.bodyPole || p.cosmeticProjectile || p.dissolved) continue;
      const size = (p.occludedUntil ?? 0) > this.world.time ? -p.radius
        : p.bodyRest !== undefined ? p.radius + 2 + 1.5 * Math.sin(p.bodyRest * 12) : p.radius;
      marks.push({ kind: p.bodyPole === 'solar' ? 'solarBody' : 'lunarBody', points: [p.pos], tier: p.tier ?? p.caster.tier, size, color: ink[p.bodyPole] });
    }
    for (const z of this.world.zones) {
      if (z.inst.def.syzygy?.kind !== 'vespers' || z.inst.def.ultimate || !z.exploded || z.linger <= 0 || z.meridian || z.shape) continue;
      marks.push({ kind: 'duskRim', points: [z.pos], tier: z.tier ?? z.caster.tier, size: z.radius, color: z.duskBody?.bodyPole ? ink[z.duskBody.bodyPole] : '#ab91c7' });
    }
    return marks;
  }
}
