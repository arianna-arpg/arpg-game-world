// Browser regression course. Use the game painters, native simulation and JSON wire.
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { MONSTERS } from '../src/data/monsters';
import { RESOURCE_VISUALS } from '../src/data/resourceVisuals';
import { feedingCueState, noteResourceFlow, tickRestoreGains } from '../src/engine/feedingCues';
import { GridWalkField } from '../src/world/gridWalk';
import { SKILL_TETHERS } from '../src/data/skillTargetVisuals';
import { COSMETIC_PROJECTILES } from '../src/data/cosmeticStyles';
import { projectileEndFlash } from '../src/data/projectileEndings';
import { makeSkillInstance } from '../src/engine/skills';
import { drawProjectileHead } from '../src/render/vis/projectileHead';
import { drawOrbMote } from '../src/render/vis/orbMote';
import { drawSkillTether } from '../src/render/vis/skillTargetVoice';
import { effectVoiceOf } from '../src/render/vis/effectVoice';
import { applySnapshot, applyZone, serializeSnapshot, serializeZone } from '../src/net/snapshot';
import { makeSimWorld } from '../src/sim/arena';
import { arena } from './skillVisualFixture';

function check(ok, message) { if (!ok) throw Error(message); }
function near(a, b, label) { check(Math.abs(a - b) < .0001, label + ': ' + a + ' vs ' + b); }
const packet = (world, tick) => JSON.parse(JSON.stringify(serializeSnapshot(world, tick)));
function canvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
function pixels(c) { return c.getContext('2d', { willReadFrequently:true }).getImageData(0, 0, c.width, c.height).data; }
function alphaError(a, b, missingOnly = false) {
  let ink = 0, delta = 0;
  for (let i = 3; i < a.length; i += 4) {
    ink += a[i]; delta += missingOnly ? Math.max(0, a[i] - b[i]) : Math.abs(a[i] - b[i]);
  }
  check(ink > 100, 'Empty reference frame');
  return delta / ink;
}
function head(ctx, p) {
  ctx.save();
  if (p.orbPaint && !p.cosmeticProjectile) drawOrbMote(ctx, p.pos.x, p.pos.y, p.radius, p.color, p.orbPaint, p.age);
  else { ctx.translate(p.pos.x, p.pos.y); drawProjectileHead(ctx, p); }
  ctx.restore();
}
function endings(w, hero) {
  const defs = Object.values(SKILLS).filter(s => s.delivery.type === 'projectile');
  const skins = Object.keys(COSMETIC_PROJECTILES);
  const tile = canvas(360, 240), ctx = tile.getContext('2d', { willReadFrequently:true });
  const paintEnd = effectVoiceOf('projectileEnd'), rows = ['frost_pulse', 'fire_siege', 'shockfront'];
  const sheet = canvas(920, 393), g = sheet.getContext('2d');
  g.fillStyle = '#141b22'; g.fillRect(0, 0, sheet.width, sheet.height);
  g.fillStyle = '#f1e5d1'; g.font = '24px Georgia'; g.fillText('From flight to impact', 24, 40);
  const labels = ['Last flight pose', 'First impact pose', '15% elapsed', '35% elapsed'];
  const col = i => 189 + i * 181;
  g.font = '14px sans-serif'; g.fillStyle = '#b2bcc4';
  labels.forEach((s, i) => g.fillText(s, col(i), 73));
  function render(p, end, life) {
    ctx.clearRect(0, 0, tile.width, tile.height);
    ctx.save(); ctx.translate(tile.width / 2 - p.pos.x, tile.height / 2 - p.pos.y);
    if (life === undefined) head(ctx, p); else paintEnd(ctx, end, life);
    ctx.restore(); return pixels(tile);
  }
  const failures = [];
  function compare(def, skin, orb = false) {
    w.projectiles = [];
    w.spawnProjectile(hero, makeSkillInstance(def), { ...hero.pos }, .25);
    const p = w.projectiles[0]; p.age = .44;
    if (skin) p.cosmeticProjectile = skin;
    if (orb) p.orbPaint = { fill:.35, rim:.65, spark:true };
    const end = projectileEndFlash(p, 'spent'), before = render(p, end), after = render(p, end, 1);
    const missing = alphaError(before, after, true);
    if (missing >= .05) failures.push((skin ?? def.id) + ' ' + (100 * missing).toFixed(1) + '%');
    const n = rows.indexOf(def.id);
    if (n >= 0 && !skin && !orb) {
      const y = 83 + 100 * n;
      g.font = '19px Georgia'; g.fillStyle = '#f1e5d1'; g.fillText(def.name, 24, y + 47);
      g.font = '13px sans-serif'; g.fillStyle = '#9ca9b4'; g.fillText('Radius ' + p.radius, 24, y + 70);
      for (const [i, life] of [undefined, 1, .85, .65].entries()) {
        render(p, end, life); g.fillStyle = '#222c35'; g.fillRect(col(i) - 8, y, 174, 93);
        g.drawImage(tile, 64, 50, 232, 140, col(i) + 2, y, 154, 93);
      }
    }
  }
  for (const def of defs) compare(def);
  for (const skin of skins) compare(SKILLS.firebolt, skin);
  compare(SKILLS.firebolt, undefined, true);
  check(!failures.length, "Incoming silhouette missing on contact: " + failures.join(", "));
  return { count:defs.length, skins:skins.length, image:sheet.toDataURL() };
}

function stretchingStrands() {
  const c = canvas(650, 38), ctx = c.getContext('2d', { willReadFrequently:true });
  function sample(voice, len, time) {
    ctx.clearRect(0, 0, c.width, c.height);
    drawSkillTether(ctx, { ax:10, ay:19, bx:10 + len, by:19, width:9,
      age:.6, fade:1, color:'#d6ad86', voice }, time);
    return pixels(c);
  }
  let count = 0;
  for (const voice of Object.keys(SKILL_TETHERS)) for (const length of [68, 102, 238, 408, 528, 550]) {
    for (const time of [.36, 1.71]) {
      const diff = alphaError(sample(voice, length - .001, time), sample(voice, length + .001, time));
      check(diff < .012, voice + ' rearranged at length ' + length + ' (' + diff + ')');
      count++;
    }
  }
  return count;
}

function playback() {
  const { w, p, ally } = arena(), { w:peer } = arena();
  w.actors = [p, ally]; w.walk = null; w.doodads = []; w.markDoodadsChanged();
  p.pos = { x:600, y:600 }; ally.pos = { x:760, y:600 };
  const inst = makeSkillInstance(SKILLS.firebolt);
  w.spawnProjectile(p, inst, { ...p.pos }, 0);
  w.addTether(p, ally, SUPPORTS.lifeline.tether, inst, p); w.updateTethers(.2);
  const flash = projectileEndFlash(w.projectiles[0], 'spent'); w.flashes.push(flash);
  const c = canvas(260, 112), ctx = c.getContext('2d', { willReadFrequently:true });
  function paint(world) {
    ctx.clearRect(0, 0, c.width, c.height); ctx.save(); ctx.translate(-550, -544);
    const renderer = __game.renderer, saved = renderer.ctx;
    try { renderer.ctx = ctx; renderer.drawTethers(world); } finally { renderer.ctx = saved; }
    for (const shot of world.projectiles) head(ctx, shot);
    ctx.restore(); return pixels(c);
  }
  const start = packet(w, 1), frames = [paint(w)];
  for (let i = 0; i < 4; i++) {
    const dt = .05 / 4;
    ally.pos.x += 1.25; ally.pos.y += .5; w.time += dt; w.updateProjectiles(dt); w.updateTethers(dt);
    flash.life -= dt; frames.push(paint(w));
  }
  const end = packet(w, 2);
  for (let i = 0; i < frames.length; i++) {
    applySnapshot(peer, end, start, i / 4);
    near(peer.projectiles[0].pos.x, 600 + i * 4.75, 'Firebolt position');
    near(peer.projectiles[0].age, i * .0125, 'Firebolt age');
    near(peer.remoteSkillTethers[0].bx, 760 + i * 1.25, 'Lifeline anchor');
    near(peer.flashes[0].life, start.flashes[0].life - i * .0125, 'ending fade');
    check(alphaError(frames[i], paint(peer)) < .001, 'Host and replica paint differ on frame ' + i);
  }
  // Prediction updates the local body after applySnapshot. Its attached end
  // should meet the same body position the player now sees on screen.
  p.pos.x += 17; p.pos.y -= 4; w.updateTethers(0);
  peer.player.pos.x += 17; peer.player.pos.y -= 4;
  check(alphaError(paint(w), paint(peer)) < .001, 'Predicted player left the tether behind');
  w.addTether(ally, p, SUPPORTS.lifeline.tether, inst, p);
  applySnapshot(peer, packet(w, 3)); p.pos.y += 7; w.updateTethers(0); peer.player.pos.y += 7;
  check(alphaError(paint(w), paint(peer)) < .001, 'Predicted player left the receiving end behind');
  // A second identical shot, array reorder, turn through ±π, and an actual return.
  w.spawnProjectile(p, inst, { x:840, y:640 }, 0);
  const shot = w.projectiles[0]; shot.dir = Math.PI - .02;
  const a = packet(w, 3); shot.dir = -Math.PI + .02; w.projectiles.reverse();
  const b = packet(w, 4); applySnapshot(peer, b, a, .5);
  near(peer.projectiles[0].pos.x, 840, 'reorder'); near(peer.projectiles[1].dir, Math.PI, 'shortest turn');
  shot.returnMode = 1; check(w.enterReturn(shot), 'return did not start');
  const turned = packet(w, 5);
  check(turned.projectiles[1].motionId !== b.projectiles[1].motionId, 'return retained prior trajectory');
  const legacy = structuredClone(end); for (const f of legacy.projectiles) delete f.motionId;
  applySnapshot(peer, legacy, start, 0); near(peer.projectiles[0].pos.x, 619, 'older host');
  applySnapshot(peer, end, { ...start, zoneId:'different-floor' }, 0);
  near(peer.projectiles[0].pos.x, 619, 'zone transition');
  w.projectiles = []; w.tethers = []; w.flashes = [];
  applySnapshot(peer, packet(w, 6), end, 0);
  check(!peer.projectiles.length && !peer.flashes.length && !peer.remoteSkillTethers.length, 'retired visuals still present');
  applySnapshot(peer, end); applyZone(peer, {...zonePacket(w), zoneId:'next-room'});
  applySnapshot(peer, end, start, .5);
  check(!peer.projectiles.length && !peer.flashes.length && !peer.remoteSkillTethers.length, 'Previous room repainted combat');
}

function castWarnings() {
  const w = makeSimWorld('guardian', 0xca5719), p = w.player, { w:peer } = arena();
  const inst = makeSkillInstance(SKILLS.lightning_blast), enemy = w.createMonster('zombie', 1, 'enemy');
  p.pos = { x:900, y:600 }; enemy.pos = { x:1030, y:600 }; w.actors = [p, enemy];
  check(w.useSkill(p, inst, enemy.pos), 'Could not begin Lightning Blast');
  const cs = p.casting; cs.held = true;
  for (let i = 0; i < 12; i++) w.update(1 / 60);
  const a = packet(w, 1);
  for (let i = 0; i < 3; i++) w.update(1 / 60);
  const b = packet(w, 2), castOf = snap => snap.actors.find(x => x.id === p.id).cast;
  const read = () => peer.actors.find(x => x.name === p.name).casting;
  const early = castOf(a), late = castOf(b);
  check(late.castingCue.fill > early.castingCue.fill, 'charge never advanced');
  applySnapshot(peer, b, a, .5);
  near(read().castingCue.fill, (early.castingCue.fill + late.castingCue.fill) / 2, 'charge fill');
  p.casting = { ...cs, elapsed:0 }; const next = packet(w, 3);
  applySnapshot(peer, next, b, 0); near(read().elapsed, 0, 'new cast');
  p.casting = null; applySnapshot(peer, packet(w, 4), next, 0);
  check(!read(), 'cancelled cast persisted');

  const guard = w.createMonster('sylvan_warden', 1, 'enemy');
  guard.pos = { x:p.pos.x - 45, y:p.pos.y }; w.actors = [p, guard];
  check(w.useSkill(guard, guard.skills.find(s => s?.def.id === 'shield_up'), p.pos), 'Could not raise guard');
  const held = guard.casting; held.aiHold = 2; held.aiGuardWindup = .55;
  for (let i = 0; i < 180 && held.aiGuardReleaseAt === undefined; i++) w.update(1 / 60);
  const first = packet(w, 5); for (let i = 0; i < 3; i++) w.update(1 / 60);
  const last = packet(w, 6), cue = s => s.actors.find(x => x.id === guard.id).cast.guardReleaseCue;
  check(cue(first) && cue(last).progress > cue(first).progress, 'Guard never threatened a release');
  applySnapshot(peer, last, first, .5);
  const replica = () => peer.actors.find(x => x.name === guard.name).casting?.guardReleaseCue;
  near(replica().progress, (cue(first).progress + cue(last).progress) / 2, 'warning buildup');
  near(replica().radius, cue(last).radius, 'warning reach'); near(replica().facing, cue(first).facing, 'locked aim');
  held.shield = held.maxShield * .05;
  applySnapshot(peer, packet(w, 7), last, 0); check(!replica(), 'Disarmed bash still shows danger');
}

function viewportEdges(w, p) {
  const r = __game.renderer, oldMode = r.worldOnly, oldFocus = r.directorFocus, drawn = new Set();
  const original = r.drawTerrainFlash;
  try {
    r.worldOnly = true; r.directorFocus = { ...p.pos };
    w.actors = [p]; w.projectiles = []; w.flashes = [];
    r.render(w);
    const x = r.cam.x, y = r.cam.y, width = r.canvas.width / r.zoom, height = r.canvas.height / r.zoom;
    w.spawnProjectile(p, makeSkillInstance(SKILLS.shockfront), { ...p.pos }, 0);
    const shot = w.projectiles.pop(); shot.radius = 120;
    // The broad face reaches 228 units across its center. Put the center
    // outside each edge, including beyond the former 144-unit cull.
    const positions = [
      [x - 165, y + height / 2, Math.PI / 2], [x + width + 165, y + height / 2, Math.PI / 2],
      [x + width / 2, y - 165, 0], [x + width / 2, y + height + 165, 0], [x - 2000, y - 2000, 0],
    ];
    const ends = positions.map(([px, py, angle]) => {
      shot.dir = angle; return projectileEndFlash(shot, 'spent', { x:px, y:py });
    });
    w.flashes = ends;
    r.drawTerrainFlash = function(flash, world) { drawn.add(flash); original.call(this, flash, world); };
    r.render(w);
    check(ends.slice(0, 4).every(f => drawn.has(f)) && !drawn.has(ends[4]), 'Viewport clipped a visible landing or painted a distant one');
  } finally {
    r.drawTerrainFlash = original; r.worldOnly = oldMode; r.directorFocus = oldFocus;
  }
}

// Fixed camera for comparing the actual painter between two host packets.
function combatTile() {
  const tile = canvas(330, 240), ctx = tile.getContext('2d', { willReadFrequently:true });
  const r = __game.renderer;
  return (w, method) => {
    const saved = r.ctx;
    ctx.clearRect(0, 0, tile.width, tile.height); ctx.save(); ctx.translate(-450, -430);
    try { r.ctx = ctx; r[method](w); } finally { r.ctx = saved; ctx.restore(); }
    return pixels(tile);
  };
}
function terrace() {
  const { w, p, enemy } = arena();
  const grid = new GridWalkField(1200, 1000);
  grid.fillRegion(0, 0, 1199, 999, 'ground'); grid.fillRegion(480, 400, 895, 799, 'butte_top');
  w.zone = { ...w.zone, tiers:{kind:'over', exposure:'open'} }; w.installZoneWalk(grid, w.zone.tiers);
  p.pos = {x:800, y:550}; enemy.pos = {x:600, y:550}; p.tier = enemy.tier = 1;
  w.actors = [p, enemy];
  return { w, p, enemy };
}
const zonePacket = w => JSON.parse(JSON.stringify(serializeZone(w)));

function burstWarnings() {
  const { w, p, enemy } = terrace(), { w: peer } = arena(), paint = combatTile();
  applyZone(peer, zonePacket(w));
  const defs = Object.values(MONSTERS).filter(d => d.deathBurst || d.explodeOnDeath > 0);
  for (const def of defs) {
    const actor = w.createMonster(def.id, 1, 'enemy'); actor.pos = { ...enemy.pos }; actor.tier = 1;
    w.deathBursts = []; w.spawnDeathBurst(actor, w.resolveDeathBurst(actor));
    w.updateDeathBursts(w.deathBursts[0].coalesce * .25);
    applySnapshot(peer, packet(w, 1));
    check(alphaError(paint(w, 'drawDeathBursts'), paint(peer, 'drawDeathBursts')) < .001, def.id + ' gather differs on guest');
  }
  for (const contact of [false, true]) {
    w.deathBursts = [];
    enemy.dead = false; enemy.deathBurst = {mode:'orb', damageFrac:.1, orbSpeed:120, coalesce:.1, detonateOnContact:contact};
    w.kill(enemy, false);
    const burst = w.deathBursts[0]; check(burst?.tier === 1, 'Death lost its floor');
    p.tier = 1; const dangerous = paint(w, 'drawDeathBursts');
    p.tier = 0; const spared = paint(w, 'drawDeathBursts');
    check(alphaError(dangerous, spared) > .12 && spared.some((v,i) => i % 4 === 3 && v > 8), 'Open ledge still warns of unreachable damage');
    applySnapshot(peer, packet(w, 2)); check(alphaError(spared, paint(peer, 'drawDeathBursts')) < .001, 'Guest danger floor');
    const raised = { ...w.localSeat, couch:true, actor:{ tier:1, team:p.team, dead:false } };
    w.zone.tiers.exposure = 'covered';
    check(!paint(w, 'drawDeathBursts').some(v => v), 'A covered floor leaked a warning');
    w.seats.push(raised);
    try { check(alphaError(dangerous, paint(w, 'drawDeathBursts')) < .001, 'A threatened couch seat lost its warning'); }
    finally { w.seats.pop(); w.zone.tiers.exposure = 'open'; }
    p.tier = 1;
    const gathering = packet(w, 3); w.updateDeathBursts(burst.coalesce);
    applySnapshot(peer, packet(w, 4), gathering, 0);
    check(peer.deathBursts[0].phase === 'orb', 'An orb remained in gather after formation');
    const step = () => { w.time += .0125; w.updateDeathBursts(.0125); };
    for (let i = 0; i < 4; i++) step();
    near(burst.pos.x, 606, 'Upper-floor orb hit the underlying wall');
    const start = packet(w, 5), frames = [paint(w, 'drawDeathBursts')];
    for (let i = 0; i < 4; i++) { step(); frames.push(paint(w, 'drawDeathBursts')); }
    const end = packet(w, 6);
    for (let i = 0; i < frames.length; i++) {
      applySnapshot(peer, end, start, i / 4);
      near(peer.deathBursts[0].pos.x, 606 + i * 1.5, 'Orb pose');
      check(alphaError(frames[i], paint(peer, 'drawDeathBursts')) < .001, 'Orb/trail paint at frame ' + i);
    }
    const older = structuredClone(end); delete older.deathBursts[0].motionId;
    applySnapshot(peer, older, start, 0); near(peer.deathBursts[0].pos.x, 612, 'Legacy orb pose');
    enemy.pos.y += 48; w.spawnDeathBurst(enemy, enemy.deathBurst); enemy.pos.y -= 48;
    w.deathBursts.reverse();
    applySnapshot(peer, packet(w, 7), start, .5);
    near(peer.deathBursts[0].pos.y, 598, 'New gather borrowed the moving orb trail');
    near(peer.deathBursts[1].pos.x, 609, 'Adding another warning interrupted orb travel');
    w.deathBursts.shift();
    // An actor directly beneath a flying orb cannot catch it. Bring that
    // actor onto the deck to exercise the real touch, fuse and damage.
    p.pos.x = 616; p.tier = 0; step(); check(!burst.stuck, 'Contact across floors');
    p.tier = 1;
    const flying = packet(w, 7); step(); const touched = packet(w, 8);
    applySnapshot(peer, touched, flying, 0);
    check(!!burst.stuck === contact && peer.deathBursts[0].stuck === contact, 'Wrong contact behaviour');
    if (contact) near(peer.deathBursts[0].pos.x, burst.pos.x, 'Interpolated past contact');
    p.tier = 0; const health = p.life; w.updateDeathBursts(burst.life + .001);
    near(p.life, health, 'Blast damaged the lower floor');
    const blast = packet(w, 9);
    applySnapshot(peer, blast, touched, 0);
    check(!w.deathBursts.length && !peer.deathBursts.length, 'Expired orb still visible');
    p.pos.x = 800; p.tier = 1;
    const next = {...zonePacket(w), zoneId:'next-room'};
    applySnapshot(peer, blast); applyZone(peer, next);
    check(!peer.flashes.length, 'Detonation persists when the guest changes rooms');
    applySnapshot(peer, blast, end, .5); applySnapshot(peer, end, start, .5);
    check(!peer.deathBursts.length && !peer.flashes.length, 'Late warning or impact reappeared after a room change');
    applyZone(peer, zonePacket(w));
  }
  return defs.length;
}

function recoveryFrames() {
  const { w, p, enemy } = terrace(), {w:peer} = arena(), paint = combatTile();
  applyZone(peer, zonePacket(w)); p.pos.x = 724;
  for (const resource of Object.keys(RESOURCE_VISUALS).filter(key => key !== 'flame')) {
    noteResourceFlow(p, enemy, resource, 5);
    const start = packet(w, 1), frames = [paint(w, 'drawResourceFlows')];
    for (let i = 0; i < 4; i++) { tickRestoreGains(p, .0125); frames.push(paint(w, 'drawResourceFlows')); }
    const end = packet(w, 2);
    for (let i = 0; i < frames.length; i++) {
      applySnapshot(peer, end, start, i / 4);
      const state = feedingCueState(peer.player);
      near(state.flows[0].age, i * .0125, resource + ' stream clock');
      near(state.gains[0].left, p.restoreGains[0].left + (4-i) * .0125, resource + ' gain clock');
      check(alphaError(frames[i], paint(peer, 'drawResourceFlows')) < .001, resource + ' recovery paint at frame ' + i);
    }
    enemy.pos.x += 8; noteResourceFlow(p, enemy, resource, 10);
    applySnapshot(peer, packet(w, 3), end, 0);
    const refreshed = feedingCueState(peer.player).flows[0];
    near(refreshed.from.x, enemy.pos.x, 'Refresh blended between transactions'); near(refreshed.age, .05, 'Refresh rewound beads');
    const before = packet(w, 4);
    tickRestoreGains(p, 1); noteResourceFlow(p, enemy, resource, 1);
    applySnapshot(peer, packet(w, 5), before, 0); near(feedingCueState(peer.player).flows[0].age, 0, 'Replacement used retired stream');
    const older = structuredClone(end), cues = older.actors.find(a => a.id === p.id).feedingCues;
    for (const row of [...cues.flows, ...cues.gains]) delete row.motionId;
    applySnapshot(peer, older, start, 0); near(feedingCueState(peer.player).flows[0].age, .05, 'Legacy stream');
    tickRestoreGains(p, 1); applySnapshot(peer, packet(w, 6), end, 0);
    check(!paint(peer, 'drawResourceFlows').some(v => v), 'Expired recovery left ink');
    applySnapshot(peer, end); applyZone(peer, {...zonePacket(w), zoneId:'next-room'}); applySnapshot(peer, end);
    check(!paint(peer, 'drawResourceFlows').some(v => v), 'Previous room repainted recovery');
    applyZone(peer, zonePacket(w));
  }
}

function bridgeCollision() {
  const {w, p, enemy} = terrace(), {w:peer} = arena();
  const grid = new GridWalkField(1200, 1000);
  grid.fillRegion(0, 0, 1199, 999, 'butte_span'); w.installZoneWalk(grid, w.zone.tiers);
  w.doodads = [{kind:'rock', pos:{x:650, y:550}, radius:22, rot:0, tier:1}]; w.markDoodadsChanged();
  const region = zonePacket(w); applyZone(peer, region);
  const stop = (world, tier) => world.clampPos({x:700, y:550}, 8, enemy.pos, {tier}).x;
  near(stop(w, 0), 700, 'Blocked under bridge');
  check(stop(w, 1) < 650, 'Bridge rock missing on host');
  for (const tier of [0,1]) near(stop(peer, tier), stop(w, tier), 'Guest bridge collision');

  p.pos.x = 670;
  enemy.deathBurst = {mode:'orb', damageFrac:.01, orbSpeed:120, coalesce:.1, detonateOnContact:true, radius:85};
  w.kill(enemy, false);
  const burst = w.deathBursts[0]; w.updateDeathBursts(burst.coalesce);
  for (let i = 0; i < 80 && !burst.stuck; i++) w.updateDeathBursts(.0125);
  check(burst.stuck && burst.arming && burst.pos.x < 650, 'Contact orb passed through bridge rock');
  const health = p.life; w.updateDeathBursts(burst.life + .001);
  check(!w.deathBursts.length && p.life < health, 'Same-floor target escaped the actual blast');

  delete region.doodads[0].tier; applyZone(peer, region);
  near(stop(peer, 1), 700, 'Older host ground prop moved to bridge');
  check(stop(peer, 0) < 650, 'Older host ground prop lost collision');
}

export function combatMotionStudy() {
  __game.account().ledger.prologue_lived = 1; __game.devStartRun('cleric'); __game.ui.hideAll(); __game.hold(true);
  const { w, p } = arena(), ends = endings(w, p);
  const samples = stretchingStrands(); playback(); castWarnings(); viewportEdges(w, p);
  const bursts = burstWarnings(); recoveryFrames(); bridgeCollision();
  return { image:ends.image, summary:'PASS ' + ends.count + ' native projectile silhouettes, ' + ends.skins +
    ' Wardrobe skins, orb payload, ' + samples + ' tether frame pairs, five matched host/replica combat frames, charge and guard lifecycles, four viewport edges, ' +
    bursts + ' monster burst warnings, ten moving hazard frames and twenty recovery frames.' };
}
