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

/** A Crescent coasts into a constant deceleration, stops at apogee, then retraces
 * the same speed curve. Integrating the distance keeps the turn smooth at any frame rate. */
export function crescentTravel(traveled: number, range: number, returning: boolean, cruiseStep: number): number {
  if (range <= 0 || cruiseStep <= 0) return 0;
  const span = range * .54;
  if (returning) {
    if (traveled >= span) return cruiseStep;
    const phase = Math.sqrt(traveled / span);
    const budget = Math.min(cruiseStep, 2 * span * (1 - phase));
    const next = phase + budget / (2 * span);
    return span * (next * next - phase * phase) + (cruiseStep - budget);
  }
  const left = Math.max(0, range - traveled);
  const coast = Math.min(cruiseStep, Math.max(0, left - span));
  if (coast === cruiseStep) return coast;
  const phase = Math.sqrt((left - coast) / span);
  const next = Math.max(0, phase - (cruiseStep - coast) / (2 * span));
  return left - span * next * next;
}

export class CelestialArts {
  private wells = new Map<Actor, { radius: number; spin: number }>();
  private strokes: { mark: MagneticMark; until: number }[] = [];
  private payments = new WeakMap<Actor, { time: number; mana: number }[]>();
  private barrage: { due: number; caster: Actor; tier: number; fire: () => void }[] = [];
  constructor(private world: World, private strike: Strike) { }

  clear(): void { this.payments = new WeakMap(); this.barrage.length = 0; this.wells.clear(); this.strokes.length = 0; }
  unmountRegion(inRegion: (p: Vec2) => boolean): void {
    for (const well of [...this.wells.keys()]) {
      if (well.dead || !well.owner || well.owner.dead || this.world.actorById(well.id) !== well) this.wells.delete(well);
    }
    if (this.strokes.length) {
      this.strokes = this.strokes.filter(s => !s.mark.points.every(pt => inRegion(pt)));
    }
  }
  private recentPayments(a: Actor) {
    const entries = this.payments.get(a);
    if (entries) {
      const cutoff = this.world.time - 5;
      let expired = 0;
      while (expired < entries.length && entries[expired].time < cutoff) expired++;
      if (expired) entries.splice(0, expired);
    }
    return entries;
  }

  recordPayment(a: Actor, paid: number): void {
    if (paid <= 0 || a.construct) return;
    const time = this.world.time;
    const entries = this.recentPayments(a);
    const last = entries?.at(-1);
    if (last && last.time === time) last.mana += paid;
    else if (entries) entries.push({ time, mana: paid });
    else this.payments.set(a, [{ time, mana: paid }]);
  }

  bank(a: Actor, paid: number): void {
    this.recordPayment(a, paid);
    const inst = bankArt(a);
    if (!inst || paid <= 0) return;
    const bucket = starBucket(inst), cap = starCapacity(inst);
    const total = a.syzygyStarMana + paid;
    a.syzygyStars = Math.min(cap, a.syzygyStars + Math.floor(total / bucket));
    a.syzygyStarMana = a.syzygyStars >= cap ? 0 : total % bucket;
  }

  tickActor(a: Actor, dt: number): void {
    if ((a.syzygyStars || a.syzygyStarMana) && (a.dead || !bankArt(a))) a.syzygyStars = a.syzygyStarMana = 0;
    if (a.dead) { this.payments.delete(a); a.syzygyNeedle = a.syzygyOverload = 0; return; }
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

  drive(a: Actor, inst: SkillInstance, pole: SyzygyPole, amount: number, source: 'spell' | 'strike' | 'field', mult = 1): void {
    if (!amount || a.dead) return;
    const tags = skillContextTags(inst), mods = instanceMods(inst);
    const full = source === 'spell' && a.buffs.has('equinox_transit');
    if (full) {
      a.removeBuff('equinox_transit');
      const spent = this.recentPayments(a)?.reduce((sum, entry) => sum + entry.mana, 0) ?? 0;
      this.world.applyRestore(a, { resource: 'mana', amount: a.maxMana() * .08 + spent * .10 });
    }
    const prev = a.syzygyNeedle;
    a.syzygyLastInst = inst; a.syzygyLastPole = pole;
    let crossed = false;
    if (a.syzygyOverload <= 0) {
      a.syzygyIdleFor = 0;
      a.syzygyNeedle = clamp(prev + (pole === 'solar' ? amount : -amount), -100, 100);
      const next = a.syzygyNeedle;
      crossed = source !== 'field' && prev * next < 0;
      if (Math.abs(a.syzygyNeedle) === 100) {
        a.syzygyOverload = 3;
        a.addBuff(buffWithSource({ type: 'buff', id: 'equinox_transit', duration: 6 * a.sheet.get('totalityDuration', tags, mods) * a.sheet.get('effectDuration', tags, mods), mods: [] }, inst));
      }
    }
    if (!full && !crossed) return;
    const radius = (full ? 40 : 30) * a.sheet.get('aoeRadius', tags, mods);
    const wave = full ? .8 : .32 * (1 + a.sheet.get('counterweightBonus', tags, mods));
    const scale = mult * wave * a.sheet.get('equinoxBurst', tags, mods);
    this.world.flashes.push({ pos: { ...a.pos }, radius, fx: mechanicBurst('syzygyEquinox'), color: full ? '#fff4b4' : ink[pole], life: .42, maxLife: .42, recoveryCueTier: a.tier });
    for (const foe of this.world.enemiesOf(a, a.tier)) {
      if (foe.tier === a.tier && this.world.hostileTo(a, foe, a.tier) && dist(a.pos, foe.pos) <= radius + foe.radius && this.world.lineOfFire(a.pos, foe.pos, a.tier)) {
        this.strike(a, inst, foe, scale, a.pos, a.tier);
      }
    }
  }

  spend(a: Actor): { count: number; power: number } {
    const count = a.syzygyStars, power = 1 + Math.abs(a.syzygyNeedle) * .006;
    if (count) { a.syzygyStars = 0; a.syzygyNeedle = 0; }
    return { count, power };
  }
  stagger(caster: Actor, tier: number, index: number, fire: () => void): void {
    if (!index) fire();
    else this.barrage.push({ caster, tier, due: this.world.time + index * .105, fire });
  }
  starTargets(a: Actor, origin: Vec2, tier: number, reach: number): Actor[] {
    return this.world.enemiesOf(a, tier).filter(e => e.tier === tier && this.world.hostileTo(a, e, tier)
      && !e.invulnerable && !e.untargetable && dist(origin, e.pos) <= reach && this.world.lineOfFire(origin, e.pos, tier))
      .sort((a, b) => dist(origin, a.pos) - dist(origin, b.pos));
  }
  launchStar(a: Actor, inst: SkillInstance, at: Vec2, facing: number, index: number, count: number,
    tier: number, mult: number, flat?: Flat, targets?: Actor[]): void {
    const side = index - (count - 1) / 2;
    const from = this.world.clipHostileOutsideSanctuary(a.team, at, this.world.clipShot(at, offset(at, facing + Math.PI / 2, side * 3), tier));
    const target = targets?.length ? targets[index % targets.length] : undefined;
    this.world.spawnProjectile(a, inst, from, target ? angleTo(from, target.pos) : facing + side * .12, { tier, mult, flat });
  }

  private line(a: Actor, inst: SkillInstance, left: Vec2, right: Vec2, width: number, color: string, mult: number, tier: number, flat?: Flat): void {
    this.strokes.push({ mark: { kind: 'eclipticCut', points: [left, right], size: width, color, tier }, until: this.world.time + .28 });
    for (const foe of this.world.enemiesOf(a, tier)) {
      if (foe.tier === tier && this.world.hostileTo(a, foe, tier) && pointSegDist(foe.pos.x, foe.pos.y, left.x, left.y, right.x, right.y) <= width + foe.radius && this.world.lineOfFire(
        { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 }, foe.pos, tier)) this.strike(a, inst, foe, mult, left, tier, flat);
    }
  }
  crosscut(a: Actor, inst: SkillInstance, at: Vec2, facing: number, half: number, pole: SyzygyPole, needle: number, tier: number, mult: number, flat?: Flat): void {
    const strength = Math.min(1, Math.abs(needle) / 100);
    half *= 1 + .95 * strength;
    const mid = offset(at, facing, 21), axis = facing + Math.PI / 2;
    const clip = (p: Vec2) => this.world.clipHostileOutsideSanctuary(a.team, at, this.world.clipShot(at, p, tier));
    const left = clip(offset(mid, axis, -half)), right = clip(offset(mid, axis, half));
    this.line(a, inst, left, right, 4, ink[pole], mult, tier, flat);
    const count = 1 + (instanceSyzygy(inst)?.extraBodies ?? 0) + Math.floor(strength * 4.1);
    for (let i = 0; i < count; i++) {
      const t = (i + rand(.12, .88)) / count;
      const spot = { x: left.x + (right.x - left.x) * t, y: left.y + (right.y - left.y) * t };
      this.world.spawnProjectile(a, inst, spot, facing, { tier, mult: mult * .38, flat, celestialTrap: pole });
    }
  }

  registerWell(a: Actor, radius: number): void {
    this.wells.set(a, { radius, spin: this.wells.get(a)?.spin ?? (rand(0, 1) < .5 ? -1 : 1) });
  }
  launch(p: Projectile, from = p.pos): void {
    if (!this.wells.size) return;
    const dx = p.pos.x-from.x, dy = p.pos.y-from.y, length2 = dx*dx+dy*dy;
    let entry: Vec2 | undefined, earliest = Infinity;
    for (const [well,{radius}] of this.wells) {
      if (well.dead || well.owner !== p.caster || well.tier !== p.tier) continue;
      const wx = well.pos.x-from.x, wy = well.pos.y-from.y;
      const closest = length2 ? clamp((wx*dx+wy*dy)/length2,0,1) : 0;
      const x = from.x+closest*dx, y = from.y+closest*dy;
      if (Math.hypot(x-well.pos.x,y-well.pos.y)>radius || closest>=earliest) continue;
      // At very high speed a single frame can traverse the whole well.
      // Keep that shot inside its first well rather than enrolling beyond the opposite rim.
      const point = dist(well.pos,p.pos)<=radius ? p.pos : {x,y};
      if (!this.world.lineOfFire(well.pos,point,well.tier) || !this.world.lineOfFire(from,point,well.tier)) continue;
      earliest=closest; entry=point;
    }
    if (entry) {
      p.pos = entry;
      const speed = p.bodyRest === undefined ? p.speed : 0;
      p.wellVelocity = {x:Math.cos(p.dir)*speed,y:Math.sin(p.dir)*speed};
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
      const speed = Math.max(100, p.speed);
      const rest = radius * clamp(.98 - speed / 1000, .22, .86);
      const angular = p.bodyRest !== undefined ? 1.8 : 4 + speed / 140;
      const tangent = Math.min(speed, rest * angular) * spin;
      // Feed the turn's inward acceleration into the velocity spring. Otherwise
      // a fast moon flies wide and two very different speeds settle on parallel tracks.
      const radial = clamp((rest - r) * 10 - tangent*tangent/(18*Math.max(8,r)), -speed, speed);
      const w = clamp(1.4 - r / radius, .1, 1);
      x += (Math.cos(a) * radial - Math.sin(a) * tangent) * w;
      y += (Math.sin(a) * radial + Math.cos(a) * tangent) * w;
      weight += w;
    }
    if (!weight) { p.wellVelocity = undefined; p.anchor = { ...p.pos }; return; }
    const blend = 1 - Math.exp(-dt * 18);
    v.x += (x / weight - v.x) * blend; v.y += (y / weight - v.y) * blend;
    p.dir = p.guideDir = Math.atan2(v.y, v.x);
    const elapsed = p.bodyRest !== undefined || p.bodyPole ? dt : step / Math.max(1, p.speed);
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
      this.drive(z.caster, body.inst, body.bodyPole, (spec?.feed ?? 3) * Math.min(n, 4) * swing * Math.min(dt, z.linger), 'field', body.mult);
    }
  }
  eclipse(p: Projectile, from: Vec2): void {
    if (p.bodyPole !== 'lunar' || (!p.returnPhase && !p.wellVelocity)) return;
    for (const sun of p.occluded ?? []) {
      if (sun.dissolved || dist(from, sun.pos) > sun.radius + p.radius + 5) p.occluded!.delete(sun);
    }
    for (const sun of this.world.projectiles) {
      if (sun.bodyPole !== 'solar' || sun.caster !== p.caster || sun.tier !== p.tier || sun.dissolved || p.occluded?.has(sun)) continue;
      if (pointSegDist(sun.pos.x, sun.pos.y, from.x, from.y, p.pos.x, p.pos.y) > sun.radius + p.radius || !this.world.lineOfFire(from, sun.pos, p.tier)) continue;
      (p.occluded ??= new Set()).add(sun); sun.occludedUntil = this.world.time + .4;
      this.line(p.caster, p.inst, offset(sun.pos, p.dir, -30), offset(sun.pos, p.dir, 30), 6, '#eacfff', p.mult * .65, p.tier ?? p.caster.tier, p.flat);
    }
  }
  trap(p: Projectile): boolean {
    const foe = this.world.enemiesOf(p.caster, p.tier).find(e => e.tier === (p.tier ?? p.caster.tier) && this.world.hostileTo(p.caster, e, p.tier) && !e.invulnerable && !e.untargetable && dist(e.pos, p.pos) <= e.radius + p.radius && this.world.lineOfFire(p.pos, e.pos, p.tier));
    if (!foe) return false;
    this.strike(p.caster, p.inst, foe, p.mult, p.pos, p.tier ?? p.caster.tier, p.flat);
    this.world.flashes.push({ pos: { ...p.pos }, radius: 12, fx: mechanicBurst(p.bodyPole === 'solar' ? 'syzygyCorona' : 'syzygyUmbra'), color: ink[p.bodyPole!], life: .18, maxLife: .18, recoveryCueTier: p.tier });
    return true;
  }
  tick(): void {
    for (let i = 0; i < this.barrage.length;) {
      const shot = this.barrage[i];
      if (shot.caster.dead || shot.caster.tier !== shot.tier) this.barrage.splice(i, 1);
      else if (shot.due <= this.world.time) { this.barrage.splice(i, 1); shot.fire(); }
      else i++;
    }
    for (const well of this.wells.keys()) if (well.dead || !well.owner || well.owner.dead) this.wells.delete(well);
    if (this.strokes.length) this.strokes = this.strokes.filter(s => s.until > this.world.time);
  }
  marks(): MagneticMark[] {
    const marks = this.strokes.map(s => s.mark);
    for (const [well, { radius, spin }] of this.wells) marks.push({ kind: 'orreryWell', points: [well.pos], tier: well.tier, size: radius * spin, color: '#e7c989' });
    for (const p of this.world.projectiles) {
      if (p.vergeRemaining !== undefined && !p.dissolved) marks.push({
        kind:'vergeHold', points:[p.pos], tier:p.tier ?? p.caster.tier,
        size:Math.max(7,p.radius+3), remaining:p.vergeRemaining, color:'#e8c488',
      });
      if (!p.bodyPole || p.cosmeticProjectile || p.dissolved || (p.bodyRest === undefined && !p.heldByDusk && (p.occludedUntil ?? 0) <= this.world.time)) continue;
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
