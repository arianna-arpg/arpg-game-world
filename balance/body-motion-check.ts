// Real deaths, co-op handoff, and both wind layers against the sim's own displacement.
import assert from 'node:assert/strict';
import { makeSimWorld } from '../src/sim/arena';
import { serializeSnapshot, applySnapshot } from '../src/net/snapshot';
import { BODY_FALL_SECONDS } from '../src/engine/bodyVoices';
import { CORPSE_CFG } from '../src/engine/world';
import { WindFlow, drawWeatherFx, drawWindLines } from '../src/render/vis/weatherFx';
import { motionKind, postRecoil } from '../src/render/vis/bodyMotion';
import { fieldDesign } from '../src/render/fieldbook/art';
import { ambientField, AMBIENT_FIELDS } from '../src/render/vis/ambientField';

const w = makeSimWorld('warrior', 447);
const p = w.player;
w.actors = [p];
w.corpses = [];
const spawn = (id: string) => {
  const actor = w.createMonster(id, 3, 'enemy');
  actor.pos = { ...p.pos };
  w.actors.push(actor);
  return actor;
};
for (const [id, expected] of Object.entries({
  zombie: 'step', dire_wolf: 'bound', court_hex_wraith: 'hover', garden_snail: 'default',
  target_dummy: 'post', broodling: 'scuttle', mire_leech: 'coil',
})) assert.equal(motionKind(id, fieldDesign(id)!.family, false), expected);
assert.equal(postRecoil(0, false), 0);
assert.ok(postRecoil(.11, false) > postRecoil(.11, true));
assert.ok(postRecoil(.04, false) < 0);
const wolf = spawn('dire_wolf');
wolf.facing = .71;
w.kill(wolf);
const corpse = w.corpses[0];
assert.equal(corpse.remaining, CORPSE_CFG.duration);
assert.equal(corpse.fall?.facing, .71);
assert.equal(corpse.maxLife, wolf.maxLife());
assert.ok(!w.flashes.some(f => f.fall?.defId === wolf.defId));
const ghost = spawn('court_hex_wraith');
w.kill(ghost);
assert.equal(w.corpses.length, 1);
assert.ok(w.flashes.some(f => f.fx === 'wisp' && f.fall?.defId === ghost.defId));
const silent = spawn('zombie');
w.kill(silent, true);
assert.ok(!w.flashes.some(f => f.fall?.defId === silent.defId));
const snap = serializeSnapshot(w, 1);
const mirror = makeSimWorld('warrior', 448);
applySnapshot(mirror, snap);
assert.deepEqual(mirror.corpses[0].fall, corpse.fall);
assert.notEqual(mirror.corpses[0].fall, corpse.fall);
assert.ok(mirror.flashes.some(f => f.fall?.defId === ghost.defId));
w.removeCorpse(corpse);
applySnapshot(mirror, serializeSnapshot(w, 2), snap, .5);
assert.equal(mirror.corpses.length, 0);
w.kill(spawn('dire_wolf'));
w.time += BODY_FALL_SECONDS + .01;
assert.equal(serializeSnapshot(w, 3).corpses?.[0].fall, undefined);
console.log('PASS motion profiles, hit settling, real deaths, immediate consumption and co-op expiry');

const flow = new WindFlow();
const lines: number[][] = [];
let start: number[] = [];
const ctx = {
  save() {}, restore() {}, beginPath() {}, stroke() {}, fillRect() {},
  createRadialGradient() { return { addColorStop() {} }; },
  moveTo(x: number, y: number) { start = [x, y]; },
  lineTo(x: number, y: number) { lines.push([...start, x, y]); },
  quadraticCurveTo(_x: number, _y: number, x: number, y: number) { lines.push([...start, x, y]); },
} as unknown as CanvasRenderingContext2D;
const draw = (kind: 'gale' | 'cinderwind' | 'sandstorm' | 'blizzard') => {
  lines.length = 0;
  drawWeatherFx(ctx, kind, 1, 1920, 1080, w.time, flow);
  const particles = lines.length;
  drawWindLines(ctx, flow, 1920, 1080, w.time, 0, 0, 1);
  if (flow.strength) assert.ok(particles && lines.length > particles);
};
w.actors = [p];
w.time = 43200;
for (const [x, y] of [[0, 1], [0, -1], [-1, 0], [1, 0], [3, -4], [-4, 3]]) {
  const front = { kind: 'gale' as const, vel: { x, y }, intensity: 1, pos: { x: 0, y: 0 }, radius: 10, life: 300, age: 1 };
  w.skyFront = () => front;
  for (const intensity of [1, .38]) {
    front.intensity = intensity;
    w.time += .016;
    const before = { ...p.pos };
    const wind = w.windAt(p.pos, p.tier);
    assert.ok(wind);
    w['updateWindPush'](.016);
    const dx = p.pos.x - before.x, dy = p.pos.y - before.y;
    const withPush = (u: number, v: number) => {
      assert.ok(u * dx + v * dy > 0 && Math.abs(u * dy - v * dx) < 1e-7);
    };
    const last = { x: flow.x, y: flow.y };
    flow.sample(w.zone.id, w.time, wind);
    if (last.x || last.y || intensity !== 1) withPush(flow.x - last.x, flow.y - last.y);
    for (const kind of ['gale', 'blizzard', 'cinderwind', 'sandstorm'] as const) {
      draw(kind);
      for (const [ax, ay, bx, by] of lines) withPush(bx - ax, by - ay);
    }
  }
}
const last = flow.x;
flow.sample(w.zone.id, w.time, w.windAt(p.pos));
assert.equal(flow.x, last);
const exposed = serializeSnapshot(w, 4);
applySnapshot(mirror, exposed);
assert.equal(mirror.mirroredSky?.kind, 'gale');
assert.deepEqual(mirror.mirroredSky?.wind, w.windAt(p.pos));
assert.notEqual(mirror.mirroredSky?.geo, exposed.sky?.geo);
w.underRoofAt = () => true;
applySnapshot(mirror, serializeSnapshot(w, 5));
assert.equal(mirror.mirroredSky?.wind, null);
applySnapshot(mirror, { ...exposed, sky: null });
assert.equal(mirror.mirroredSky, null);
applySnapshot(mirror, { ...exposed, sky: undefined });
assert.equal(mirror.mirroredSky, undefined);
flow.sample(w.zone.id, ++w.time, w.windAt(p.pos));
draw('gale');
assert.equal(lines.length, 0);
assert.equal(flow.x, last);
flow.sample('next', 0, null);
assert.equal(flow.x, 0);
assert.equal(flow.y, 0);
console.log('PASS wind particles and streamlines follow actual movement through six directions, fading gusts, shelter and clock resets');

const desert = { x: 0, y: 0, w: 1920, h: 1080, zoom: 1, seed: 739, wind: flow };
for (const field of [AMBIENT_FIELDS.sand, AMBIENT_FIELDS.devil, AMBIENT_FIELDS.tumbleweed]) {
  const sample = (t: number) => ambientField(desert, t, field, { chance: 1, count: 6 });
  flow.sample('dunes', 500, null);
  const first = sample(500);
  flow.sample('dunes', 500.01, { x: 0, y: .66, strength: .66 });
  const second = new Map(sample(500.01).map(p => [p.id, p]));
  const shared = first.filter(p => second.has(p.id));
  assert.ok(shared.length);
  for (const p of shared) {
    const next = second.get(p.id)!;
    assert.ok(Math.abs(next.x - p.x) < 1e-7 && next.y > p.y);
  }
}
console.log('PASS sand, dust devils and tumbleweeds follow the front across the underlying desert drift');
