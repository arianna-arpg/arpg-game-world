import { angleTo, dist, pointSegDist, rand, segSegDist, type Vec2 } from '../core/math';
import type { Actor } from './actor';
import { noteSupportFired } from './supportPresentation';
import { concealmentActive } from './perception';
import { hostSockets, socketSpec, type SkillInstance } from './skills';
import type { Projectile, World } from './world';

export interface MartialMark extends Vec2 {
  kind: 'rim' | 'point' | 'aperture';
  tier: number;
  radius: number;
  facing: number;
  arc: number;
  ownerId: number;
}

type Field = MartialMark & { owner: Actor; expires: number; reduction: number };
type Study = { owner: Actor; progress: number; angle?: number };
const circle = 2 * Math.PI;
const polar = (p: Vec2, angle: number, length: number): Vec2 =>
  ({ x: p.x + Math.cos(angle) * length, y: p.y + Math.sin(angle) * length });

function chiMark(target: Actor, study: Study): MartialMark {
  return { ...polar(target.pos, study.angle!, target.radius * .86), kind: 'point', ownerId: study.owner.id,
    tier: target.tier, radius: Math.min(4, target.radius * .24), facing: 0, arc: circle };
}

export class MartialInscriptions {
  private fields: Field[] = [];
  private studied = new Map<Actor, Study>();
  private ringReady = new WeakMap<Actor, number>();
  private readonly visible = new Set<Actor>();
  remoteMarks?: MartialMark[];

  constructor(private world: World) {}

  clear(): void {
    this.fields.length = 0;
    this.studied.clear();
    this.visible.clear();
    this.ringReady = new WeakMap();
    this.remoteMarks = undefined;
  }

  marks(): MartialMark[] {
    if (this.remoteMarks) return this.remoteMarks;
    const result = this.fields.map(({ owner, expires, reduction, ...mark }) => mark);
    for (const [target, study] of this.studied) {
      if (study.angle !== undefined && !target.dead) result.push(chiMark(target, study));
    }
    return result;
  }

  update(dt: number): void {
    const world = this.world;
    if (this.fields.length) this.fields = this.fields.filter(f => f.expires > world.time && !f.owner.dead);
    const seen = this.visible;
    seen.clear();
    for (const { actor } of world.seats) {
      if (actor.dead || actor.downed || !actor.skills.some(sk => sk && socketSpec(sk, 'chiPoint'))) continue;
      for (const foe of world.enemiesOf(actor)) {
        if (foe.dead || foe.downed || foe.invulnerable || foe.untargetable || foe.tier !== actor.tier
          || dist(actor.pos, foe.pos) > 300 || concealmentActive(foe, world.time) || foe.sheet.get('invisible') > 0
          || !world.lineOfSight(actor.pos, foe.pos, actor.tier, foe.tier)) continue;
        const study = this.studied.get(foe);
        if (study && study.owner !== actor) continue;
        seen.add(foe);
        const current = study ?? { owner: actor, progress: 0 };
        if (!study) this.studied.set(foe, current);
        current.progress += dt;
        if (current.progress >= 2 && current.angle === undefined) current.angle = rand(0, circle);
      }
    }
    for (const foe of this.studied.keys()) if (!seen.has(foe)) this.studied.delete(foe);
  }

  strike(actor: Actor, inst: SkillInstance, origin: Vec2, radius: number, facing: number, arc: number,
    tier: number, inside: (p: Vec2, r: number) => boolean, contact = true): void {
    const world = this.world;
    if (socketSpec(inst, 'vacuumAperture') && arc < circle) {
      const reach = Math.min(84, radius);
      let pulled = false;
      for (const foe of world.enemiesOf(actor, tier)) {
        if (foe.dead || foe.tier !== tier || dist(origin, foe.pos) > reach + foe.radius
          || inside(foe.pos, foe.radius) || !world.lineOfFire(origin, foe.pos, tier)) continue;
        pulled = true;
        world.pushActor(foe, angleTo(foe.pos, origin), Math.min(48, dist(origin, foe.pos)), actor, inst);
      }
      if (pulled) noteSupportFired(inst, ['vacuum_aperture'], world.time);
      this.fields.push({ ...origin, kind: 'aperture', owner: actor, ownerId: actor.id, tier, radius: reach,
        facing: facing + Math.PI, arc: circle - arc, reduction: 0, expires: world.time + .16 });
    }
    if (world.time >= (this.ringReady.get(actor) ?? 0)) {
      const rim = hostSockets(inst).find(s => s.def.guardRim);
      if (rim) {
        const direction = rand(0, circle);
        const pos = polar(actor.pos, direction, rand(16, 29));
        if (world.lineOfFire(actor.pos, pos, tier)) {
          this.fields.push({ ...pos, kind: 'rim', tier, radius: 20, facing: direction, arc: Math.PI,
            owner: actor, ownerId: actor.id, expires: world.time + .8, reduction: 4 + 0.75 * Math.max(1, actor.level) + 2 * Math.max(0, rim.level - 1) });
          this.ringReady.set(actor, world.time + 1.6);
          noteSupportFired(inst, [rim.def.id], world.time);
        }
      }
    }
    if (contact) this.strikePoints(actor, inst, tier, (p, r) => inside(p, r) && world.lineOfFire(origin, p, tier), facing);
  }

  strikePoints(actor: Actor, inst: SkillInstance, tier: number, inside: (p: Vec2, r: number) => boolean, facing: number): void {
    this.world.strikeCompassSparks(actor,inst,tier,inside);
    if (this.world.magnetism.hasShards && this.world.isBorealStrike(actor,inst)) {
      this.world.magnetism.breakShards(actor,inst,tier,facing,inside);
    }
    if (this.studied.size && socketSpec(inst, 'chiPoint')) {
      for (const [target, study] of this.studied) {
        if (target.tier === tier && study.owner === actor && study.angle !== undefined) {
          const mark = chiMark(target, study);
          if (inside(mark, mark.radius)) this.rupture(target, inst, study);
        }
      }
    }
  }

  projectileContact(p: Projectile, target: Actor, from: Vec2): void {
    const study = this.studied.get(target);
    if (!study || study.angle === undefined || study.owner !== p.caster || !socketSpec(p.inst, 'chiPoint')) return;
    const mark = chiMark(target, study);
    if (pointSegDist(mark.x, mark.y, from.x, from.y, p.pos.x, p.pos.y) <= p.radius + mark.radius)
      this.rupture(target, p.inst, study);
  }

  private rupture(target: Actor, inst: SkillInstance, study: Study): void {
    const gem = hostSockets(inst).find(s => s.def.chiPoint);
    if (!gem || target.dead || target.invulnerable) return;
    const point = chiMark(target, study);
    study.angle = undefined;
    study.progress = 0;
    noteSupportFired(inst, [gem.def.id], this.world.time, target);
    this.world.ruptureChiPoint(target, study.owner, 8 + 1.25 * Math.max(1, study.owner.level) + 3 * Math.max(0, gem.level - 1), point);
  }

  crossRim(shot: Projectile, from: Vec2): number {
    if (shot.inst.guardRimReduction) return 0;
    for (const rim of this.fields) {
      if (rim.kind !== 'rim' || rim.owner.team === shot.caster.team || rim.tier !== (shot.tier ?? shot.caster.tier)
        || pointSegDist(rim.x, rim.y, from.x, from.y, shot.pos.x, shot.pos.y) > rim.radius + shot.radius + 1) continue;
      const start = rim.facing - Math.PI / 2;
      let a = polar(rim, start, rim.radius);
      for (let i = 1; i <= 12; i++) {
        const b = polar(rim, start + i * Math.PI / 12, rim.radius);
        if (segSegDist(from.x, from.y, shot.pos.x, shot.pos.y, a.x, a.y, b.x, b.y) <= shot.radius + 1)
          return rim.reduction;
        a = b;
      }
    }
    return 0;
  }
}
