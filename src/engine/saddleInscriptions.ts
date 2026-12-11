import { angleTo, chance, dist, rand, type Vec2 } from '../core/math';
import { SADDLE_INK } from './caparisons';
import { mod } from './stats';
import type { Actor } from './actor';
import { hostSockets, instanceDelivery, instanceBaseTags, isCrossbowHost, makeSkillInstance, socketSpec, type SkillDef, type SkillInstance } from './skills';
import { noteSupportFired } from './supportPresentation';
import type { World } from './world';

type Trail = { owner: Actor; inst: SkillInstance; tier: number; last: Vec2; toNext: number; left: number; until: number };
type Spike = { owner: Actor; level: number; tier: number; pos: Vec2; visual: World['flashes'][number]; until: number };
const bolt: SkillDef = {
  id: 'howdah_crossbolt', name: 'Outrider Bolt', description: 'A heavy bolt fired from the edge of the field.', color: '#ead29d',
  tags: ['attack', 'physical', 'projectile'], manaCost: 0, cooldown: 0, useTime: 0,
  delivery: { type: 'projectile', radius: 4, speed: 620, range: 1400 },
  baseDamage: {}, effects: [{ type: 'damage' }],
};

export class SaddleInscriptions {
  private trails = new Map<Actor, Trail>();
  private spikes: Spike[] = [];
  private rolls = new WeakSet<NonNullable<Actor['casting']>>();
  constructor(private world: World) {}

  clear(): void {
    this.trails.clear();
    this.spikes.length = 0;
  }

  crossbow(caster: Actor, inst: SkillInstance): void {
    const bond = caster.companion ? this.world.companionBonds.host(caster) : undefined;
    const source = bond && socketSpec(bond, 'revivalBridle') && !caster.caparisonSteed
      && socketSpec(bond, 'caparisonOutrider') ? bond : inst;
    const gem = hostSockets(source).find(g => g.def.caparisonOutrider);
    if (!gem || !isCrossbowHost(instanceBaseTags(inst)) || caster.downed || caster.companionDormant) return;
    if (caster.casting?.mode === 'channel') {
      if (this.rolls.has(caster.casting)) return;
      this.rolls.add(caster.casting);
    }
    if (!chance(SADDLE_INK.boltChance)) return;
    const owner = caster.owner ?? caster;
    const frame = this.world.viewRectFor(owner), at = { ...owner.pos };
    const a = rand(0, 2 * Math.PI), dx = Math.cos(a), dy = Math.sin(a);
    const edge = Math.min(Math.abs(dx) < .00001 ? Infinity : ((dx < 0 ? frame.x : frame.x + frame.w) - at.x) / dx,
      Math.abs(dy) < .00001 ? Infinity : ((dy < 0 ? frame.y : frame.y + frame.h) - at.y) / dy);
    const reach = Math.max(0, edge) + 18;
    const from = { x: at.x + dx * reach, y: at.y + dy * reach };
    const shot = makeSkillInstance(bolt, 1, 0);
    this.world.spawnProjectile(caster, shot, from, angleTo(from, at),
      { tier: caster.tier, flat: { physical: SADDLE_INK.boltDamage(gem.level) }, depth: 1 });
    const p = this.world.projectiles.at(-1);
    if (p?.inst === shot) {
      p.range = Math.max(p.range, reach + 160);
      p.skillVisualId = 'piercing_arrow';
    }
    noteSupportFired(source, [gem.def.id], this.world.time);
  }

  startTrail(owner: Actor, mover: Actor, inst: SkillInstance): void {
    if (!socketSpec(inst, 'shoeCaltrops') || inst.def.caparison?.kind === 'steed' || instanceDelivery(inst).type === 'blink') return;
    // Buff-style movement Arts can lay their handful while the bearer actually moves.
    this.trails.set(mover, { owner, inst, tier: mover.tier, last: { ...mover.pos }, toNext: 12,
      left: 5, until: this.world.time + 1.25 });
  }

  plant(owner: Actor, inst: SkillInstance, pos: Vec2, tier: number, facing: number): void {
    const gem = hostSockets(inst).find(g => g.def.shoeCaltrops);
    if (!gem) return;
    const visual = { pos: { ...pos }, radius: 6, facing, color: '#d9be91', life: 4, maxLife: 4, recoveryCueTier: tier, fx: 'horseshoeCaltrop' };
    this.world.flashes.push(visual);
    this.spikes.push({ owner, tier, level: gem.level, pos: visual.pos, visual, until: this.world.time + 4 });
    noteSupportFired(inst, [gem.def.id], this.world.time);
  }

  mounted(steed: Actor, distance: number): void {
    const state = steed.caparisonSteed;
    if (!steed.owner || !state || state.phase !== 'ridden' || distance <= 0 || !socketSpec(state.inst, 'shoeCaltrops')) return;
    state.caltropDistance = (state.caltropDistance ?? 0) + distance;
    if (state.caltropDistance < 52) return;
    state.caltropDistance %= 52;
    const tail = steed.radius * .85;
    this.plant(steed.owner, state.inst, { x: steed.pos.x - Math.cos(state.heading) * tail,
      y: steed.pos.y - Math.sin(state.heading) * tail }, steed.tier, state.heading);
  }

  tick(): void {
    for (const [mover, path] of this.trails) {
      if (mover.dead || mover.downed || mover.tier !== path.tier || path.owner.dead) { this.trails.delete(mover); continue; }
      const live = !!(mover.leap || mover.dash || mover.caromRun);
      const end = mover.pos, length = dist(path.last, end);
      if (length > 0 && length <= 128) {
        const a = angleTo(path.last, end);
        while (path.left > 0 && path.toNext <= length) {
          this.plant(path.owner, path.inst, { x: path.last.x + Math.cos(a) * path.toNext,
            y: path.last.y + Math.sin(a) * path.toNext }, path.tier, a);
          path.toNext += 27;
          path.left--;
        }
        path.toNext -= length;
      }
      path.last = { ...end };
      const d = instanceDelivery(path.inst);
      const motor = d.type === 'dash' || d.type === 'leap' || d.type === 'carom' || path.inst.def.effects.some(f => f.type === 'caparisonCommand' && f.mode === 'vault');
      if (!path.left || (!live && (motor || this.world.time >= path.until))) this.trails.delete(mover);
    }
    for (let i = this.spikes.length - 1; i >= 0; i--) {
      const s = this.spikes[i];
      if (s.until > this.world.time && !s.owner.dead) {
        const foe = this.world.enemiesOf(s.owner, s.tier).find(f => !f.untargetable && !f.invulnerable && !f.downed
          && dist(s.pos, f.pos) <= f.radius + 6 && this.world.hostileTo(s.owner, f, s.tier));
        if (!foe) continue;
        this.world.compassHit(foe, s.owner, SADDLE_INK.caltropDamage(s.level), 'physical', 'Caltrop');
        if (!foe.dead) foe.addBuff({ type: 'buff', id: 'caltrop_snare', duration: .9, mods: [mod('moveSpeed', 'more', -.25)] });
      }
      s.visual.life = 0;
      this.spikes.splice(i, 1);
    }
  }
}
