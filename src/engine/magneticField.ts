import { appendWritMarks } from './writs';
import { advanceCursorTip } from './cursorStroke';
import { angleDiff, angleTo, clamp, dist, pointSegDist, type Vec2 } from '../core/math';
import { mechanicBurst } from '../data/mechanicVisuals';
import { mod } from './stats';
import { socketSpec, instanceEffects, instanceMods, mechanismHolds, instanceTelluric, skillContextTags, type SkillInstance } from './skills';
import { oppositeTelluricPole, type TelluricPole } from './telluric';
import type { Actor } from './actor';
import type { Projectile, World } from './world';
type Zone = World['zones'][number];
type Polygon = Vec2[];
type Ground = {
  kind: string;
  deep: boolean;
};
type Patch = {
  footprint: Vec2[];
  source: Polygon;
  shape: Polygon;
  zone?: Zone;
  ground?: Ground;
  color: string;
  tier: number;
  expires: number;
};
type Ring = {
  owner: Actor;
  tier: number;
  expires: number;
  scale: number;
  slots: (Patch | undefined)[];
};
type Brand = {
  caster: Actor;
  inst: SkillInstance;
  tier: number;
  expires: number;
  tick: number;
  reach: number;
  interval: number;
  scale: number;
  pole?: TelluricPole;
  ready: number;
};
export type MagneticMark = {
  kind: 'shard' | 'filing' | 'field' | 'rim' | 'cut' | 'material' | 'current' | 'spark' | 'gate' | 'gimbal' | 'winding' | 'rail' | 'meridian' | 'coil' | 'imprint' | 'windingRelease' | 'windingFade' | 'maulAura' | 'solarBody' | 'lunarBody' | 'orreryWell' | 'duskRim' | 'coronaBead' | 'vergeHold' | 'eclipticCut' | 'writSeal' | 'writTally' | 'writInk';
  ink?: 'wire'|'wax'|'queue'|'opening'|'heir'|'trail'|'pair';
  seal?: import('./writs').WritMode['kind'];
  stages?: number;
  cap?: number;
  skillId?: string;
  meridian?: import('./meridian').Meridian;
  points: Vec2[];
  color: string;
  tier: number;
  ownerId?: number;
  remaining?: number;
  size?: number;
};
const slots = 24;
const polar = (p: Vec2, dir: number, length: number) => ({ x: p.x + Math.cos(dir) * length, y: p.y + Math.sin(dir) * length });
const middle = (v: Polygon) => ({ x: v.reduce((s, p) => s + p.x, 0) / v.length, y: v.reduce((s, p) => s + p.y, 0) / v.length });
function sector(ring: Ring, i: number, t: number): Polygon {
  const edge = (j: number, outer: boolean) => {
    const a = j * 2 * Math.PI / slots;
    const ripple = 2.2 * Math.sin(a * 3 + t * 2.1) + 1.4 * Math.sin(a * 7 - t * 1.7);
    return polar(ring.owner.pos, a, ((outer ? 47 : 34) + ripple) * ring.scale);
  };
  return [edge(i, false), edge(i, true), edge(i + 1, true), edge(i + 1, false)];
}
function contains(poly: Polygon, p: Vec2, radius = 0): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (radius && pointSegDist(p.x, p.y, a.x, a.y, b.x, b.y) <= radius)
      return true;
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x)
      inside = !inside;
  }
  return inside;
}
// Local coordinates keep the clipped footprint attached to a deforming sector.
function mapFootprint(quad: Polygon, footprint: Vec2[]): Polygon {
  return footprint.map(({ x: u, y: v }) => ({
    x: (1 - v) * ((1 - u) * quad[0].x + u * quad[1].x) + v * ((1 - u) * quad[3].x + u * quad[2].x),
    y: (1 - v) * ((1 - u) * quad[0].y + u * quad[1].y) + v * ((1 - u) * quad[3].y + u * quad[2].y),
  }));
}
const rimCorners: Vec2[] = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
function wettedFootprint(quad: Polygon, wet: (p: Vec2) => boolean): Vec2[] {
  const inside = (uv: Vec2) => wet(mapFootprint(quad, [uv])[0]);
  const boundary = [rimCorners[0], { x: .5, y: 0 }, rimCorners[1], { x: 1, y: .5 }, rimCorners[2], { x: .5, y: 1 }, rimCorners[3], { x: 0, y: .5 }];
  const centers = [{ x: .5, y: .5 }, ...boundary];
  const center = centers.find(inside);
  if (!center)
    return [];
  // Eight rays bound the portion actually covered. Binary searches keep narrow
  // traces narrow, including a trace passing through the middle of a sector.
  const result: Vec2[] = [];
  for (const end of boundary) {
    if (inside(end)) {
      result.push(end);
      continue;
    }
    let lo = 0, hi = 1;
    for (let n = 0; n < 6; n++) {
      const t = (lo + hi) * .5, q = { x: center.x + (end.x - center.x) * t, y: center.y + (end.y - center.y) * t };
      if (inside(q))
        lo = t;
      else
        hi = t;
    }
    result.push({ x: center.x + (end.x - center.x) * lo, y: center.y + (end.y - center.y) * lo });
  }
  return result;
}
export class MagneticField {
  remote?: MagneticMark[];
  readonly brands = new Map<Actor, Brand>();
  // Needles use target-relative impact positions and live independently of the host’s current pole.
  private shards = new Map<Actor, {
    offset: Vec2;
    dir: number;
    expires: number;
  }[]>();
  private rings: Ring[] = [];
  private auraPoll = 0;
  private maulAuras = new Map<Actor, { pole: TelluricPole; radius: number; next: number }>();
  private patches: Patch[] = [];
  private zonePatches = new Map<object, Patch[]>();
  private filings = new Map<Actor, {
    count: number;
    ready: number;
  }>();
  private tips = new Map<Actor, {
    state: Actor['casting'];
    team: Actor['team'];
    pos: Vec2;
    lastDraw: Vec2;
    origin: Vec2;
    follows: boolean;
    range: number;
    speed: number;
    tier: number;
  }>();
  constructor(private world: World) { }
  clear(): void {
    for (const foe of this.shards.keys())
      foe.sheet.setSource('embeddedSiderite', []);
    this.shards.clear();
    this.brands.clear();
    this.rings = [];
    this.maulAuras.clear();
    this.auraPoll = 0;
    this.patches = [];
    this.zonePatches.clear();
    this.filings.clear();
    this.tips.clear();
    this.remote = undefined;
  }
  unmountRegion(inRegion: (p: Vec2) => boolean): void {
    for (const [a, b] of this.brands) {
      if (a.dead || b.caster.dead || this.world.actorById(a.id) !== a) this.brands.delete(a);
    }
    for (const a of [...this.shards.keys()]) {
      if (a.dead || this.world.actorById(a.id) !== a) this.refreshShards(a, 0);
    }
    if (this.patches.length) {
      const held = new Set<Patch>();
      for (const r of this.rings) for (const s of r.slots) if (s) held.add(s);
      this.patches = this.patches.filter(s => {
        if (s.zone) return this.world.zones.includes(s.zone);
        if (held.has(s)) return true;
        return !(inRegion(middle(s.source)) && inRegion(middle(s.shape)));
      });
      this.zonePatches.clear();
      for (const s of this.patches) {
        if (s.zone) {
          const list = this.zonePatches.get(s.zone) ?? [];
          list.push(s);
          this.zonePatches.set(s.zone, list);
        }
      }
    }
  }
  embed(foe: Actor, incoming: number, point: Vec2, duration: number): void {
    const shards = this.shards.get(foe) ?? [];
    const side = clamp((point.x - foe.pos.x) * -Math.sin(incoming) + (point.y - foe.pos.y) * Math.cos(incoming), -foe.radius * .95, foe.radius * .95);
    const face = Math.sqrt(Math.max(0, foe.radius ** 2 - side ** 2)) + 3;
    const offset = { x: -Math.cos(incoming) * face - Math.sin(incoming) * side, y: -Math.sin(incoming) * face + Math.cos(incoming) * side };
    if (shards.length === 6)
      shards.shift();
    shards.push({ offset, dir: incoming, expires: this.world.time + duration });
    this.shards.set(foe, shards);
    foe.sheet.setSource('embeddedSiderite', [mod('coldRes', 'flat', -.03 * shards.length)]);
  }
  get hasShards(): boolean { return this.shards.size > 0; }
  breakShards(caster: Actor, inst: SkillInstance, tier: number, dir: number, inside: (p: Vec2, r: number) => boolean, one = false, alreadyHit?: ReadonlyMap<number, number>): boolean {
    for (const [foe, shards] of this.shards) {
      if (foe.dead || this.world.actorById(foe.id) !== foe || alreadyHit?.has(foe.id) || foe.tier !== tier || !this.world.hostileTo(caster, foe) || foe.invulnerable || foe.untargetable)
        continue;
      let broke = false;
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i], p = { x: foe.pos.x + s.offset.x, y: foe.pos.y + s.offset.y };
        if (!inside(p, 2.6))
          continue;
        shards.splice(i, 1);
        broke = true;
        this.world.flashes.push({ fx: mechanicBurst('telluricRepel'), pos: p, radius: 9, color: '#b9edff', life: .16, maxLife: .16, recoveryCueTier: tier });
        if (one)
          break;
      }
      if (broke) {
        this.world.pushActor(foe, dir, 175 * caster.sheet.get('telluricForce', skillContextTags(inst), instanceMods(inst)), caster, inst);
        this.refreshShards(foe, shards.length);
        if (one)
          return true;
      }
    }
    return false;
  }
  private refreshShards(foe: Actor, count: number): void {
    foe.sheet.setSource('embeddedSiderite', count ? [mod('coldRes', 'flat', -.03 * count)] : []);
    if (!count)
      this.shards.delete(foe);
  }
  forget(caster: Actor, inst: SkillInstance): void {
    if (inst.def.telluric?.kind === 'filings')
      this.filings.delete(caster);
    for (const [foe, b] of this.brands)
      if (b.caster === caster && (b.inst === inst || b.inst.writSource === inst))
        this.brands.delete(foe);
  }
  collect(at: Vec2, tier: number): void {
    for (const { actor } of this.world.seats) {
      if (actor.dead || actor.downed || actor.tier !== tier)
        continue;
      const inst = actor.skills.find(s => s && instanceTelluric(s)?.kind === 'filings');
      if (!inst)
        continue;
      const range = (instanceTelluric(inst)?.fieldRadius ?? 140) * actor.sheet.get('telluricRange', skillContextTags(inst), instanceMods(inst));
      if (dist(actor.pos, at) > range || !this.world.lineOfFire(actor.pos, at, tier))
        continue;
      const bank = this.filings.get(actor) ?? { count: 0, ready: 0 };
      if (bank.ready > this.world.time)
        continue;
      bank.count = Math.min(6, bank.count + 1);
      bank.ready = this.world.time + .12;
      this.filings.set(actor, bank);
    }
  }
  count(actor: Actor): number { return this.remote ? this.remote.filter(m => m.kind === 'filing' && m.ownerId === actor.id).length : this.filings.get(actor)?.count ?? 0; }
  spend(actor: Actor): number { const count = this.count(actor); this.filings.delete(actor); return count; }
  brand(caster: Actor, inst: SkillInstance, foe: Actor, power: number): void {
    const spec = instanceTelluric(inst)!;
    const tags = skillContextTags(inst), extra = instanceMods(inst), get = (s: string) => caster.sheet.get(s, tags, extra);
    const others = [...this.brands].filter(([target, b]) => target !== foe && b.caster === caster);
    const cap = Math.max(1, (socketSpec(inst,'counterseal')?2:1) + Math.round(get('telluricMaxPoles')));
    while (others.length >= cap) {
      const [prior,brand]=others.shift()!;
      this.brands.delete(prior);
      this.world.writInk.ended(caster,prior);
      this.world.writInk.hazard(caster,brand.inst,brand,brand.tier,prior.pos);
    }
    this.world.writInk.bind(caster,inst,foe,()=>this.brands.get(foe)?.inst===inst,inst);
    const interval = (spec.pulseInterval ?? 1) / Math.max(.4, get('constructCastRate'));
    this.brands.set(foe, { caster, inst, tier: foe.tier, expires: this.world.time + 6 * get('effectDuration'), tick: this.brands.get(foe)?.tick ?? interval,
      pole: this.brands.get(foe)?.pole, interval, scale: power * (spec.pulseScale ?? .55), reach: (spec.fieldRadius ?? 66) * get('telluricRange') * get('aoeRadius'), ready: this.brands.get(foe)?.ready ?? 0 });
  }
  closestBrand(caster: Actor, aim: Vec2): Actor | undefined {
    return [...this.brands].filter(([a, b]) => b.caster === caster && a.tier === caster.tier && !a.dead && b.expires > this.world.time)
      .sort(([a], [b]) => dist(a.pos, aim) - dist(b.pos, aim))[0]?.[0];
  }
  excite(caster: Actor, aim: Vec2): void {
    const foe = this.closestBrand(caster, aim);
    if (!foe)
      return;
    const b = this.brands.get(foe)!;
    b.pole = b.pole ? oppositeTelluricPole(b.pole) : foe.statuses.some(s => s.id === 'austral_pole') ? 'austral_pole' : 'boreal_pole';
  }
  steer(p: Projectile, dt: number): void {
    let nearest: Actor | undefined, strength = 0;
    for (const [a, b] of this.brands) {
      if (a === p.caster || a.dead || a.tier !== (p.tier ?? p.caster.tier) || !this.world.lineOfFire(p.pos, a.pos, a.tier))
        continue;
      const pull = 1 - dist(p.pos, a.pos) / b.reach;
      if (pull > strength) {
        strength = pull;
        nearest = a;
      }
    }
    if (!nearest)
      return;
    const turn = (2 + 3 * strength) * dt;
    p.dir += clamp(angleDiff(p.dir, angleTo(p.pos, nearest.pos)), -turn, turn);
    p.angle = p.guideDir = p.dir;
  }
  traceTip(caster: Actor, origin: Vec2, aim: Vec2, range: number, speed: number, tier: number): [
    Vec2,
    Vec2
  ] {
    let tip = this.tips.get(caster);
    if (!tip || tip.state !== caster.casting || tip.tier !== tier) {
      tip = { state: caster.casting, team: caster.team, pos: { ...origin }, lastDraw: { ...origin }, origin: { ...origin }, follows: origin === caster.pos, range, speed, tier };
      this.tips.set(caster, tip);
      this.advanceTip(tip, origin, aim, .07);
    }
    const last = tip.lastDraw;
    tip.lastDraw = { ...tip.pos };
    return [last, tip.pos];
  }
  private advanceTip(tip: {
    team: Actor['team'];
    pos: Vec2;
    range: number;
    speed: number;
    tier: number;
  }, origin: Vec2, aim: Vec2, dt: number): void {
    tip.pos = advanceCursorTip(tip.pos, origin, aim, tip.range, dt * tip.speed,
      (a, b) => this.world.clipHostileOutsideSanctuary(tip.team, a, this.world.clipShot(a, b, tip.tier)));
  }
  ring(owner: Actor, scale: number, seconds: number, inst?: SkillInstance): void {
    this.rings = this.rings.filter(r => r.owner !== owner);
    const ring = { owner, tier: owner.tier, scale, expires: this.world.time + seconds, slots: Array(slots) };
    this.rings.push(ring);
    if (inst) this.world.skyInk.rim(owner,inst,{get pos(){return owner.pos;},radius:47*scale,shape:0,facing:0,
      active:()=>this.rings.includes(ring),
      outline:()=>Array.from({length:slots+1},(_,i)=>sector(ring,i%slots,this.world.time)[1])},owner.tier,'physical',undefined,seconds);
  }
  warped(z: object): boolean { return this.zonePatches.has(z); }
  zoneContact(z: object, p: Vec2, r: number): boolean | undefined {
    const patches = this.zonePatches.get(z);
    if (!patches)
      return;
    if (patches.some(s => contains(s.shape, p, r)))
      return true;
    if (patches.some(s => contains(s.source, p)))
      return false;
  }
  receivingPoint(z: object, p: Vec2, r: number): Vec2 | undefined {
    const patch = this.zonePatches.get(z)?.find(s => contains(s.shape, p, r));
    return patch && middle(patch.shape);
  }
  displacedTerrain(p: Vec2, tier: number, kind: string): boolean {
    if (!this.patches.length) return false;
    return this.patches.some(s => s.ground?.kind === kind && s.tier === tier && contains(s.source, p));
  }
  terrain(p: Vec2, tier: number): Ground | null | undefined {
    if (!this.patches.length) return undefined;
    for (const s of this.patches)
      if (s.ground && s.tier === tier && contains(s.shape, p))
        return s.ground;
    for (const s of this.patches)
      if (s.ground && s.tier === tier && contains(s.source, p))
        return null;
  }
  private barPole(actor: Actor): TelluricPole | undefined {
    let balance = 0;
    for (const inst of new Set(actor.skills)) {
      if (!inst) continue;
      const spec = instanceTelluric(inst);
      // Random, reversible and dual-pole Arts each contribute one to both sides.
      if (spec?.kind === 'maul' || spec?.kind === 'filings' || spec?.kind === 'terrella' || spec?.pole === 'alternate'
        || inst.def.id === 'excite_lodestar' || instanceEffects(inst).some(e => e.type === 'telluricCommand' && e.mode === 'invert')) continue;
      const bears = (pole: TelluricPole) => spec?.pole === pole || instanceEffects(inst).some(e => e.type === 'status' && e.status === pole && e.chance > 0)
        || mechanismHolds('status:' + pole, inst);
      balance += Number(bears('boreal_pole')) - Number(bears('austral_pole'));
    }
    return balance > 0 ? 'austral_pole' : balance < 0 ? 'boreal_pole' : undefined;
  }

  private updateMaulAuras(): void {
    const now = this.world.time;
    if (now < this.auraPoll) return;
    this.auraPoll = now + .2;
    for (const actor of this.maulAuras.keys()) {
      if (!this.world.seats.some(s => s.actor === actor)) this.maulAuras.delete(actor);
    }
    for (const { actor } of this.world.seats) {
      const maul = !actor.dead && !actor.downed && actor.skills.find(s => s && instanceTelluric(s)?.kind === 'maul');
      const pole = maul && this.barPole(actor);
      if (!maul || !pole) { this.maulAuras.delete(actor); continue; }
      let aura = this.maulAuras.get(actor);
      const radius = 48 * actor.sheet.get('telluricRange', skillContextTags(maul), instanceMods(maul));
      if (aura?.pole !== pole) {
        aura = {pole, radius, next: now};
        this.maulAuras.set(actor, aura);
      }
      aura.radius = radius;
      if (aura.next > now) continue;
      aura.next = now + 1;
      for (const foe of this.world.enemiesOf(actor,actor.tier)) {
        if (foe.dead || foe.tier !== actor.tier || foe.invulnerable || foe.untargetable || dist(actor.pos,foe.pos) > radius + foe.radius
          || !this.world.lineOfFire(actor.pos,foe.pos,actor.tier)) continue;
        if (!foe.statuses.some(s => s.id === pole && s.remaining > 1.1)) this.world.applyMaulAura(actor, maul, foe, pole);
      }
    }
  }

  maulVacuum(caster: Actor, origin: Vec2, facing: number, reach: number, tier: number): void {
    const tip = polar(origin, facing, reach - 3);
    this.world.flashes.push({fx: mechanicBurst('telluricDissonance'), pos:tip, radius:18,
      color:'#dfb688', recoveryCueTier:tier, life:.16, maxLife:.16});
    for (const foe of this.world.enemiesOf(caster,tier)) {
      if (foe.tier !== tier) continue;
      const gap = dist(foe.pos,tip);
      if (gap <= 1 || gap > 18 + foe.radius || foe.anchored || foe.heldBy !== undefined || foe.leap
        || foe.invulnerable || foe.untargetable || !this.world.lineOfFire(tip,foe.pos,tier)) continue;
      const draw = Math.min(gap, 12 / foe.effectiveWeight());
      foe.pos = this.world.clampPos(polar(foe.pos,angleTo(foe.pos,tip),draw),foe.radius,foe.pos,{mover:foe});
    }
  }

  update(dt: number, hit: (actor: Actor, b: Brand) => void, zoneAt: (z: Zone, p: Vec2) => boolean): void {
    const w = this.world, now = w.time;
    this.updateMaulAuras();
    for (const [a, tip] of this.tips) {
      if (!tip.state || a.casting !== tip.state || a.dead || a.tier !== tip.tier) {
        this.tips.delete(a);
        continue;
      }
      const origin = tip.follows ? a.pos : tip.origin;
      this.advanceTip(tip, origin, a.aimPos ?? tip.state.aim, dt);
    }
    for (const [a, b] of this.brands) {
      if (a.dead || b.caster.dead || a.tier !== b.tier || now >= b.expires) {
        if (!a.dead && !b.caster.dead && a.tier===b.tier && now>=b.expires) {
          this.world.writInk.hazard(b.caster,b.inst,b,b.tier,a.pos);
          this.world.writInk.ended(b.caster,a);
        }
        this.brands.delete(a);
        continue;
      }
      b.tick -= dt;
      if (b.tick <= 0) {
        b.tick += b.interval;
        hit(a, b);
      }
    }
    for (const [a, list] of this.shards) {
      const n = list.length;
      for (let i = n - 1; i >= 0; i--)
        if (a.dead || list[i].expires <= now)
          list.splice(i, 1);
      if (n !== list.length)
        this.refreshShards(a, list.length);
    }
    for (const a of this.filings.keys())
      if (a.dead || !a.skills.some(i => i && instanceTelluric(i)?.kind === 'filings'))
        this.filings.delete(a);
    if (!this.rings.length && !this.patches.length)
      return;
    this.patches = this.patches.filter(s => (s.zone ? w.zones.includes(s.zone) : s.expires > now));
    this.zonePatches.clear();
    for (const s of this.patches)
      if (s.zone) {
        const list = this.zonePatches.get(s.zone) ?? [];
        list.push(s);
        this.zonePatches.set(s.zone, list);
      }
    this.rings = this.rings.filter(r => r.owner.tier === r.tier && !r.owner.dead && r.expires > now);
    for (const ring of this.rings) {
      for (let i = 0; i < slots; i++) {
        const shape = sector(ring, i, now), p = middle(shape), held = ring.slots[i];
        if (held && this.patches.includes(held)) {
          held.shape = mapFootprint(shape, held.footprint);
          continue;
        }
        ring.slots[i] = undefined;
        if (!w.lineOfFire(ring.owner.pos, p, ring.tier))
          continue;
        const probes = [p, ...shape];
        const z = w.zones.find(z => z.exploded && z.linger > 0 && !z.follow && !z.anchor && !z.sweep && !z.struck
          && (z.tier ?? z.caster.tier) === ring.tier && probes.some(q => this.zoneContact(z, q, 0) === undefined && zoneAt(z, q)));
        const natural = (q: Vec2) => {
          if (this.terrain(q, ring.tier) !== undefined)
            return;
          const g = w.groundAt(q, ring.tier), grid = w.walk?.regionAt?.(q.x, q.y);
          if (g && materialColors[g.kind])
            return g;
          if (ring.tier === 0 && grid && materialColors[grid])
            return { kind: grid, deep: false };
        };
        const g = z ? undefined : probes.map(natural).find(Boolean);
        if (!z && !g)
          continue;
        const footprint = wettedFootprint(shape, z ? q => this.zoneContact(z, q, 0) === undefined && zoneAt(z, q) : q => natural(q)?.kind === g!.kind);
        if (!footprint.length)
          continue;
        const source = mapFootprint(shape, footprint);
        const lifetime = g ? w.magneticTerrainLifetime(middle(source), ring.tier, g.kind) : undefined;
        const patch: Patch = { zone: z, ground: g, footprint, source, shape: source, color: z?.color ?? materialColors[g!.kind], tier: ring.tier,
          expires: lifetime !== undefined ? now + lifetime : ring.expires + 5 };
        this.patches.push(patch);
        ring.slots[i] = patch;
        if (z) {
          const list = this.zonePatches.get(z) ?? [];
          list.push(patch);
          this.zonePatches.set(z, list);
        }
      }
    }
  }
  marks(): MagneticMark[] {
    if (this.remote)
      return this.remote;
    const marks = this.world.compassInk.marks(), t = this.world.time;
    marks.push(...this.world.celestial.marks(), ...this.world.skyInk.marks(), ...this.world.writInk.marks());
    appendWritMarks(marks, this.world.unboundWrits);
    for (const [actor,aura] of this.maulAuras) {
      marks.push({kind:'maulAura',points:[actor.pos],tier:actor.tier,size:aura.radius,color:aura.pole === 'boreal_pole' ? '#9fd9ff' : '#ffb568'});
    }
    for (const [a, tip] of this.tips)
      marks.push({ kind: 'current', points: [tip.follows ? a.pos : tip.origin, tip.pos],
        tier: tip.tier, color: '#f9b95b' });
    for (const [a, ss] of this.shards)
      for (const s of ss) {
        const p = { x: a.pos.x + s.offset.x, y: a.pos.y + s.offset.y };
        marks.push({ kind: 'shard', points: [polar(p, s.dir, 4), polar(p, s.dir, -4)], tier: a.tier, color: '#9fd9ff' });
      }
    for (const [a, b] of this.brands)
      marks.push({ kind: 'field', points: [a.pos], size: b.reach, color: b.pole === 'austral_pole' ? '#ffb568' : b.pole ? '#9fd9ff' : '#ac9bdc', tier: a.tier });
    for (const [a, b] of this.filings)
      for (let i = 0; i < b.count; i++) {
        const dir = t * 1.7 + i * 2 * Math.PI / 6, p = polar(a.pos, dir, a.radius + 7);
        marks.push({ kind: 'filing', ownerId: a.id, points: [p, polar(p, dir + .9, 4)], color: '#e7d5a3', tier: a.tier });
      }
    for (const r of this.rings)
      for (let i = 0; i < slots; i++)
        marks.push({ kind: 'rim', points: sector(r, i, t), color: '#80b9ae', tier: r.tier });
    for (const s of this.patches) {
      marks.push({ kind: 'cut', points: s.source, color: '#352f3a', tier: s.tier }, { kind: 'material', points: s.shape, color: s.zone?.color ?? s.color, tier: s.tier });
    }
    return marks;
  }
}
const materialColors: Record<string, string> = { sand: '#d7b875', ice: '#aaddfa', mud: '#988060', bog: '#a6ad64', swamp: '#81ab73', water: '#74accc', lava: '#ff8754', tar: '#817286', quicksand: '#d7b875', snow: '#dbeaf1', web: '#d7d2bd' };
