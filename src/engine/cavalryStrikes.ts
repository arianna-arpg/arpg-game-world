import { angleDiff, angleTo, clamp, dist, pointSegDist, type Vec2 } from '../core/math';
import { skillStrikeVoice } from '../data/skillStrikeVisuals';
import type { Actor, CastingState } from './actor';
import { advanceCursorTip } from './cursorStroke';
import { bodyWhere, noteBodyHit } from './segments';
import { instanceMods, skillContextTags, type SkillInstance } from './skills';
import type { DamageType } from './stats';
import { VICTIM_HOOKS } from './victim';
import type { World } from './world';

type Flat = Partial<Record<DamageType, number>>;
type Hit = (caster: Actor, inst: SkillInstance, target: Actor, power: number, flat: Flat | undefined, from: Vec2, tier: number) => void;
type Strike = {
  caster: Actor; inst: SkillInstance; tier: number; reach: number; width: number; arc: number;
  power: number; flat?: Flat; hits: Set<number>;
};
type Hand = Strike & {
  kind: 'hook' | 'sabre'; cast: CastingState | null; point: Vec2; aim: Vec2;
  mount: Actor | null; side: number; caught?: Actor; spent: boolean; proxy?: Vec2;
};
type Kick = Strike & { mount: Actor | null; side: number; last: Vec2; ends: number; facing: number; proxy?: Vec2 };
type Cut = { hand: Hand; from: Vec2; to: Vec2; until: number };

function offset(p: Vec2, angle: number, length: number): Vec2 {
  return { x: p.x + Math.cos(angle) * length, y: p.y + Math.sin(angle) * length };
}

export class CavalryStrikes {
  private hands = new Map<Actor, Hand>();
  private kicks: Kick[] = [];
  private cuts: Cut[] = [];
  private nearby: Actor[] = [];
  private segmented: Actor[] = [];
  private caughtBy = new WeakMap<Actor, Hand>();
  constructor(private world: World, private hit: Hit) {}
  clear(): void {
    this.hands.clear();
    this.kicks.length = this.cuts.length = 0;
    this.caughtBy = new WeakMap();
  }
  unmountRegion(inRegion: (p: Vec2) => boolean): void {
    if (this.cuts.length) this.cuts = this.cuts.filter(c => !(inRegion(c.from) && inRegion(c.to)));
    if (this.kicks.length) this.kicks = this.kicks.filter(k => k.mount ? !k.mount.dead : !inRegion(k.last));
  }

  private line(s: Strike, a: Vec2, b: Vec2, width: number, seconds: number): void {
    this.world.flashes.push({ fx: skillStrikeVoice(s.inst.def.id), color: s.inst.def.color,
      pos: { ...a }, facing: angleTo(a, b), radius: dist(a, b), taper: [width, width * 0.5],
      life: seconds, maxLife: seconds, recoveryCueTier: s.tier });
  }

  /** First contact along the actual edge, including segmented bodies. */
  private contact(s: Strike, a: Vec2, b: Vec2, first = false): Actor | undefined {
    let closest: Actor | undefined, segment = -1, best = Infinity;
    const crosses = (p: Vec2, radius: number) => pointSegDist(p.x, p.y, a.x, a.y, b.x, b.y) <= s.width + radius
      && this.world.lineOfFire(a, p, s.tier);
    this.world.martial.strikePoints(s.caster, s.inst, s.tier, crosses, angleTo(a, b));
    const candidates = this.world.actorsNearWithSegs((a.x + b.x) / 2, (a.y + b.y) / 2,
      dist(a, b) / 2 + s.width, this.nearby, this.segmented);
    for (const foe of candidates) {
      if (foe.tier !== s.tier || s.hits.has(foe.id) || !this.world.isEnemyOf(s.caster, foe, s.tier)) continue;
      const body = bodyWhere(foe, crosses);
      if (!body) continue;
      if (first) {
        const gap = dist(a, body.pos) - body.r;
        if (gap < best) { best = gap; closest = foe; segment = body.seg; }
      } else {
        s.hits.add(foe.id);
        noteBodyHit(foe, body.seg);
        this.hit(s.caster, s.inst, foe, s.power, s.flat, a, s.tier);
      }
    }
    if (closest) {
      s.hits.add(closest.id);
      noteBodyHit(closest, segment);
      this.hit(s.caster, s.inst, closest, s.power, s.flat, a, s.tier);
    }
    return closest;
  }

  strike(kind: 'hook' | 'sabre' | 'spur', caster: Actor, inst: SkillInstance, origin: Vec2,
    aim: Vec2, tier: number, power: number, reach: number, area: number, arc: number, flat?: Flat, proxyBody?: Actor): void {
    const own = origin === caster.pos;
    const mount = own ? this.world.riddenMountOf(caster) : null;
    const facing = angleTo(origin, aim);
    const heading = mount?.caparisonSteed?.heading ?? mount?.facing ?? facing;
    const side = angleDiff(heading, facing) >= 0 ? 1 : -1;
    const s: Strike = { caster, inst, tier, power, flat, reach, arc, width: 3.2 * area, hits: new Set() };
    if (kind === 'spur') {
      const reins = mount?.caparisonSteed;
      if (mount && reins) {
        const bank = clamp(reins.speed / 185, 0, 1);
        reins.speed *= 0.4;
        reins.spurRemaining = side * bank * Math.PI * 0.68;
        s.power *= 0.65 + 0.55 * bank;
        const last = this.hindHoof(mount, side, reach);
        this.kicks.push({ ...s, mount, side, last, facing, ends: this.world.time + 0.4 });
        this.kick(s, mount.pos, last);
      } else {
        const windup = facing - arc * Math.PI / 360;
        if (own) caster.facing = windup;
        const last = this.world.clipHostileOutsideSanctuary(caster.team, origin, this.world.clipShot(origin, offset(origin, windup, reach), tier));
        this.kicks.push({ ...s, mount: null, side, last, facing, proxy: own ? undefined : { ...origin }, ends: this.world.time + 0.18 });
      }
      return;
    }
    const cast = (own || proxyBody) && caster.casting?.inst.def.id === inst.def.id ? caster.casting : null;
    const handOwner = proxyBody ?? caster;
    const active = this.hands.get(handOwner);
    if (active && cast && active.cast === cast) {
      active.aim = { ...aim };
      if (!own) active.proxy = origin;
      active.power = power;
      return;
    }
    const hand: Hand = { ...s, kind, cast, mount, side, point: { ...origin }, aim: { ...aim },
      proxy: own ? undefined : { ...origin }, spent: false };
    if (cast) {
      if (active?.caught) this.caughtBy.delete(active.caught);
      this.hands.set(handOwner, hand);
    }
    if (kind === 'hook' && own && !mount && !caster.anchored) {
      // A short step transversely across the line of the hook.
      const step = offset(origin, facing + Math.PI / 2, 11);
      caster.pos = this.world.clampPos(step, caster.radius, origin, { mover: caster });
    }
    this.advance(hand, cast ? 0.025 : 0.25);
  }

  private hindHoof(mount: Actor, side: number, reach: number): Vec2 {
    return this.world.clipShot(mount.pos, offset(mount.pos, (mount.caparisonSteed?.heading ?? mount.facing)
      - side * Math.PI * 0.72, reach), mount.tier);
  }

  private kick(s: Strike, a: Vec2, b: Vec2): void {
    this.contact(s, a, b);
    this.line(s, a, b, s.width, 0.13);
  }

  private advance(h: Hand, dt: number): void {
    const { caster, inst, mount } = h;
    const origin = h.proxy ?? caster.pos;
    const aim = h.proxy ? h.aim : this.world.saddleAim(caster, inst, caster.aimPos ?? h.cast?.aim ?? h.aim);
    if (h.kind === 'sabre') {
      const next = advanceCursorTip(h.point, origin, aim, h.reach, 245 * caster.speedFactor(inst) * dt,
        (a, b) => this.world.clipHostileOutsideSanctuary(caster.team, a, this.world.clipShot(a, b, h.tier)));
      const grip = offset(next, angleTo(next, origin), Math.min(15, dist(next, origin)));
      this.line(h, grip, next, 1.8, 0.06);
      if (dist(h.point, next) < 1) return;
      const from = this.world.clipShot(next, h.point, h.tier);
      // A blink or a proxy changing floors cannot draw a cut across the map.
      if (dist(from, next) <= h.reach + 4) {
        this.line(h, from, next, h.width, 0.32);
        // During a channel the cuts pass below tests both fresh and lingering segments.
        if (!h.cast) this.contact(h, from, next);
        this.cuts.push({ hand: h, from, to: next, until: this.world.time + 0.32 });
      }
      h.point = next;
      return;
    }
    const heading = mount?.caparisonSteed?.heading ?? mount?.facing;
    const angle = heading === undefined ? angleTo(origin, aim) :
      heading + h.side * clamp(Math.abs(angleDiff(heading, angleTo(origin, aim))), 0.32, Math.PI * 0.56);
    const tip = this.world.clipHostileOutsideSanctuary(caster.team, origin, this.world.clipShot(origin, offset(origin, angle, h.reach), h.tier));
    if (!h.spent) {
      // The curled end opens outward from the haft and catches the first body touched.
      const curl = this.world.clipHostileOutsideSanctuary(caster.team, tip, this.world.clipShot(tip, offset(tip, angle + h.side * 2.15, h.reach * Math.sin(h.arc * Math.PI / 360) * 0.55), h.tier));
      this.line(h, origin, tip, 1.5, 0.075);
      this.line(h, tip, curl, h.width, 0.075);
      const foe = this.contact(h, origin, tip, true) ?? this.contact(h, tip, curl, true);
      if (foe) {
        h.spent = true;
        const movable = !foe.dead && !foe.anchored && !foe.construct && !foe.leap && foe.heldBy === undefined
          && !VICTIM_HOOKS.isBoss(foe) && foe.effectiveWeight() <= 2.8 && foe.radius <= (mount?.radius ?? caster.radius) * 1.5;
        if (movable && mount && h.cast && !this.caughtBy.has(foe)) {
          h.caught = foe;
          this.caughtBy.set(foe, h);
        } else if (movable && !mount) {
          foe.applyStatus('stun', 0, 0.38, inst.def.name, { casterId: caster.id, skillId: inst.def.id });
        }
      }
    }
    const foe = h.caught;
    if (!foe || foe.dead || !mount || heading === undefined) return;
    const seat = offset(origin, heading + h.side * Math.PI / 2, mount.radius + foe.radius + 3);
    if (foe.tier !== h.tier || foe.anchored || foe.heldBy !== undefined || dist(origin, foe.pos) > h.reach * 1.8 ||
      !this.world.lineOfFire(origin, foe.pos, h.tier)) { this.caughtBy.delete(foe); h.caught = undefined; return; }
    const dest = offset(foe.pos, angleTo(foe.pos, seat), Math.min(dist(foe.pos, seat), dt * 340));
    foe.pos = this.world.clampPos(dest, foe.radius, foe.pos, { mover: foe });
    this.line(h, origin, foe.pos, 1.7, 0.07);
  }

  release(caster: Actor, cast: CastingState): void {
    const h = this.hands.get(caster);
    if (!h || h.cast !== cast) return;
    const foe = h.caught, mount = h.mount;
    if (foe && !foe.dead && mount && caster.mountId === mount.id && foe.tier === caster.tier &&
      dist(foe.pos, caster.pos) <= h.reach * 1.8 && this.world.lineOfFire(caster.pos, foe.pos, caster.tier)) {
      const force = caster.sheet.get('trampleForce', skillContextTags(h.inst), instanceMods(h.inst));
      const heading = mount.caparisonSteed?.heading ?? mount.facing;
      this.world.pushActor(foe, heading, (20 + Math.min(55, (mount.caparisonSteed?.speed ?? 0) * 0.33)) * force, caster, h.inst);
    }
    if (foe) this.caughtBy.delete(foe);
    this.hands.delete(caster);
  }

  update(dt: number): void {
    for (const [body, h] of this.hands) {
      if (h.caster.dead || body.dead || body.tier !== h.tier || h.caster.casting !== h.cast ||
        (h.mount && h.caster.mountId !== h.mount.id)) {
        if (h.caught) this.caughtBy.delete(h.caught);
        this.hands.delete(body);
        continue;
      }
      this.advance(h, dt);
    }
    for (let i = this.kicks.length - 1; i >= 0; i--) {
      const k = this.kicks[i];
      if (k.caster.dead || k.caster.tier !== k.tier ||
        (k.mount && (k.mount.dead || k.caster.mountId !== k.mount.id || k.mount.tier !== k.tier))) {
        this.kicks.splice(i, 1); continue;
      }
      const origin = k.proxy ?? k.caster.pos;
      const phase = 1 - clamp((k.ends - this.world.time) / 0.18, 0, 1);
      const heelAngle = k.facing + (phase - 0.5) * k.arc * Math.PI / 180;
      const next = k.mount ? this.hindHoof(k.mount, k.side, k.reach)
        : this.world.clipShot(origin, offset(origin, heelAngle, k.reach), k.tier);
      if (!k.mount && !k.proxy && !k.caster.casting) k.caster.facing = heelAngle;
      if (dist(k.last, next) >= 1) { this.kick(k, k.last, next); k.last = next; }
      if (this.world.time >= k.ends) this.kicks.splice(i, 1);
    }
    for (let i = this.cuts.length - 1; i >= 0; i--) {
      const cut = this.cuts[i];
      if (this.world.time >= cut.until || cut.hand.caster.dead || cut.hand.caster.tier !== cut.hand.tier) {
        this.cuts.splice(i, 1); continue;
      }
      this.contact(cut.hand, cut.from, cut.to);
    }
  }
}
