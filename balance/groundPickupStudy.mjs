import { SKILLS } from '../src/data/skills';
import { ELEMENTAL_REMNANT_MARKS, REMNANT_KINDS, remnantDropStat } from '../src/data/remnants';
import { ORB_DEFS } from '../src/data/orbs';
import { ITEM_BASES } from '../src/data/itembases';
import { GridWalkField } from '../src/world/gridWalk';
import { RewardLabelLayout } from '../src/render/vis/rewardLabels';
import { makeSkillInstance } from '../src/engine/skills';
import { mod } from '../src/engine/stats';
import { serializeSnapshot, applySnapshot, serializeZone, applyZone } from '../src/net/snapshot';
import { arena } from './skillVisualFixture';

const elements = Object.keys(ELEMENTAL_REMNANT_MARKS), kinds = Object.keys(REMNANT_KINDS);
const packet = (w, n) => JSON.parse(JSON.stringify(serializeSnapshot(w, n)));
const region = w => JSON.parse(JSON.stringify(serializeZone(w)));
function check(ok, message) { if (!ok) throw Error(message); }
function near(a, b, tol, message) { check(Math.abs(a - b) <= tol, message + ' (' + a + ' vs ' + b + ')'); }
function surface(width, height) {
  const c = document.createElement('canvas'); c.width = width; c.height = height; return c;
}
function rig() {
  const { w, p, enemy } = arena();
  w.actors = [p, enemy]; w.corpses = []; w.remnants = []; w.orbs = [];
  w.zone = { ...w.zone, tiers:{ kind:'under', exposure:'covered' } };
  return { w, p, enemy };
}
const tile = surface(96, 76), ink = tile.getContext('2d', { willReadFrequently:true });
function draw(w, pos, method, scale = 1) {
  const r = __game.renderer, saved = r.ctx, camera = r.cam;
  ink.clearRect(0, 0, tile.width, tile.height); ink.save();
  ink.translate(tile.width / 2, tile.height / 2); ink.scale(scale, scale); ink.translate(-pos.x, -pos.y);
  try {
    r.cam = { x:pos.x - r.canvas.width / (2 * r.zoom), y:pos.y - r.canvas.height / (2 * r.zoom) };
    r.ctx = ink; r[method](w);
  } finally { r.cam = camera; r.ctx = saved; ink.restore(); }
  return ink.getImageData(0, 0, tile.width, tile.height).data;
}
const hasInk = a => a.some((v, i) => i % 4 === 3 && v > 8);
function compare(a, b, label) {
  check(hasInk(a), label + ' missing native ink');
  let error = 0, total = 0;
  for (let i = 0; i < a.length; i += 4) {
    const aa = a[i + 3], ba = b[i + 3]; total += aa;
    error += Math.abs(aa - ba);
    for (let j = 0; j < 3; j++) error += Math.abs(aa * a[i+j] - ba * b[i+j]) / 765;
  }
  check(error / total < .025, label + ' differs in the guest renderer (' + (error / total).toFixed(3) + ')');
}

function remnants() {
  const { w, p, enemy } = rig(), peer = rig().w;
  p.tier = enemy.tier = 1; applyZone(peer, region(w));
  const native = new Map();
  p.sheet.setSource('orb-course', [mod('remnantOnCast','flat',1)]);
  for (const id of ['firebolt','ice_spear','spark']) {
    const inst = makeSkillInstance(SKILLS[id]); w.remnants = [];
    for (let i = 0; i < 40 && !w.remnants.length; i++) w.executeSkill(p, inst, enemy.pos);
    const drop = w.remnants[0]; check(drop?.tier === 1, id + ' lost the caster floor'); native.set(drop.element, drop);
  }
  const fire = makeSkillInstance(SKILLS.firebolt);
  p.sheet.setSource('orb-course',[mod('remnantChance','flat',1), ...kinds.map(id => mod(remnantDropStat(id),'flat',1))]);
  let hitDrop = false;
  for (let i = 0; i < 50 && (!hitDrop || !kinds.every(id => native.has(id))); i++) {
    const victim = w.createMonster('zombie', 1, 'enemy'); victim.pos = { ...enemy.pos }; victim.tier = 1;
    victim.life = 1; w.actors.push(victim); w.remnants = [];
    w.resolveHit(p, fire, victim, 100, 0);
    for (const drop of w.remnants) {
      check(drop.tier === 1, 'hit or kill drop lost the victim floor');
      if (drop.kind) native.set(drop.kind, drop); else hitDrop = true;
    }
  }
  check(hitDrop && native.size === elements.length + kinds.length, 'Incomplete cast, hit or kill coverage');

  const sheet = surface(718, 266), g = sheet.getContext('2d');
  g.fillStyle = '#131b23'; g.fillRect(0,0,sheet.width,sheet.height);
  g.fillStyle = '#f1e6ce'; g.font = '24px Georgia'; g.fillText('Remnants on the ground', 20, 34);
  g.fillStyle = '#b8c4c9'; g.font = '13px sans-serif';
  g.fillText('Host and guest captures at the same instant, enlarged for comparison.', 20, 56);
  const signatures = new Set(), at = { x:700, y:700 };
  for (const [i, id] of [...elements, ...kinds].entries()) {
    const drop = native.get(id); drop.pos = { ...at }; drop.bob = .6;
    w.remnants = [drop]; applySnapshot(peer, packet(w, i + 1));
    const x = 99 + i * 102;
    g.font = '15px Georgia'; g.fillStyle = '#f1e6ce'; g.fillText(id[0].toUpperCase() + id.slice(1), x + 6, 86);
    function frame(world, y) {
      const pixels = draw(world, at, 'drawRemnants', 2.5);
      g.fillStyle = '#222c35'; g.fillRect(x, y, 96, 76); g.drawImage(tile,x,y);
      return pixels;
    }
    const host = frame(w, 97); compare(host, frame(peer, 178), id);
    signatures.add(host.filter((_, n) => n % 4 === 3).join(','));
    p.tier = 0; applySnapshot(peer, packet(w, 10));
    check(!hasInk(draw(w, at, 'drawRemnants')) && !hasInk(draw(peer, at, 'drawRemnants')), id + ' shows through a covered floor');
    w.updateRemnants(.01); check(w.remnants.includes(drop), 'wrong-floor pickup ' + id);
    p.tier = 1; p.pos = { ...at }; w.updateRemnants(.01); check(!w.remnants.length, 'could not collect ' + id);
    applySnapshot(peer, packet(w, 11)); check(!peer.remnants.length, 'spent remnant persisted ' + id);
    const buff = drop.element ? 'remnant_' + id : REMNANT_KINDS[id].buff?.id;
    if (buff) check(p.buffs.has(buff), id + ' granted no bank');
    else check(p.charges.get(REMNANT_KINDS[id].charge.charge) > 0, id + ' granted no charge');
  }
  check(signatures.size === native.size, 'Two remnant silhouettes differ only in color');
  g.font = '14px sans-serif'; g.fillStyle = '#c1cbd0'; g.fillText('Host',22,140); g.fillText('Guest',22,221);
  return sheet.toDataURL();
}

function corpses() {
  const { w, p, enemy } = rig(), peer = rig().w; applyZone(peer, region(w));
  const original = { ...enemy.pos }; w.kill(enemy, false);
  const before = packet(w, 1); applySnapshot(peer, before);
  check(w.corpses.length === 1 && peer.corpses[0]?.defId === enemy.defId, 'Native kill produced no mirrored remains');
  compare(draw(w, original, 'drawCorpses'), draw(peer, original, 'drawCorpses'), 'enemy remains');
  const mark = { x:original.x + 80, y:original.y };
  w.executeSkill(p, makeSkillInstance(SKILLS.gather_the_dead), mark);
  const gathered = packet(w, 2); applySnapshot(peer, gathered, before, .25);
  near(peer.corpses[0].pos.x, mark.x, .01, 'Gather the Dead left a false intermediate target');
  w.executeSkill(p, makeSkillInstance(SKILLS.corpse_explosion), mark);
  check(!w.corpses.length, 'Corpse Explosion failed to consume fuel');
  applySnapshot(peer, packet(w, 3), gathered, 0); check(!peer.corpses.length, 'Consumed body persisted');
  w.executeSkill(p, makeSkillInstance(SKILLS.exhume), mark);
  applySnapshot(peer, packet(w, 4)); check(w.corpses.length === 2 && peer.corpses.length === 2, 'Missing Exhume bodies');
  w.corpses = []; w.doodads = [{ pos:{...mark}, radius:16, kind:'plague_cart' }]; w.markDoodadsChanged();
  p.pos = { x:mark.x - 24, y:mark.y };
  w.executeSkill(p, makeSkillInstance(SKILLS.cleave), mark);
  check(w.corpses.some(c => c.from && c.laidAt !== undefined), 'Cart did not spill tumbling remains');
  for (const dt of [0,.1,.3]) {
    w.time += dt; applySnapshot(peer, packet(w, 5));
    compare(draw(w, mark, 'drawCorpses'),draw(peer, mark, 'drawCorpses'), 'spilled remains');
  }
  for (const c of w.corpses) c.remaining = .001;
  w.update(.02); applySnapshot(peer, packet(w, 6)); check(!w.corpses.length && !peer.corpses.length, 'Expired bodies persisted');
}

function orbs() {
  const { w, p } = rig(), peer = rig().w; applyZone(peer, region(w)); w.actors = [p];
  for (const id of Object.keys(ORB_DEFS)) {
    const def = ORB_DEFS[id], start = { x:p.pos.x - 60, y:p.pos.y };
    w.orbs = []; w.shedOrb(id, start, { tier:0, life:8, clamp:false, homeTo:def.magnet ? undefined : p });
    const a = packet(w, 1), frames = [{ pos:{ ...w.orbs[0].pos }, image:draw(w, start, 'drawResourceOrbs') }];
    for (let i = 0; i < 4; i++) {
      w.updateOrbs(.0125); w.time += .0125;
      frames.push({ pos:{ ...w.orbs[0].pos }, image:draw(w, start, 'drawResourceOrbs') });
    }
    const b = packet(w, 2); check(b.orbs[0].p[0] > a.orbs[0].p[0], id + ' did not move');
    for (const [i, frame] of frames.entries()) {
      applySnapshot(peer, b, a, i / 4);
      near(peer.orbs[0].pos.x, frame.pos.x, .05, id + ' did not follow native motion');
      compare(frame.image, draw(peer, start, 'drawResourceOrbs'), id + ' travel frame ' + i);
    }
    for (let i = 0; i < 90 && w.orbs.length; i++) w.updateOrbs(1/60);
    applySnapshot(peer, packet(w, 3), b, 0); check(!w.orbs.length && !peer.orbs.length, 'Collected orb persisted ' + id);
  }
  const far = { x:p.pos.x - 180, y:p.pos.y };
  w.shedOrb('life',far,{tier:1,flowFromTier:1,homeTo:p,life:8,clamp:false});
  const flying = packet(w,4); p.dead = true; w.updateOrbs(.01);
  applySnapshot(peer,packet(w,5),flying,0);
  check(!peer.orbs[0].flowTo && peer.orbs[0].tier === 1, 'Orphaned siphon kept its wake or fell through a floor');
  w.orbs[0].life = .001; w.remnants = [{pos:far,tier:1,element:'fire',life:.001,bob:.4}];
  const expiring = packet(w,6); applySnapshot(peer,expiring); w.updateOrbs(.01); w.updateRemnants(.01);
  applySnapshot(peer,packet(w,7),expiring,0);
  check(!peer.orbs.length && !peer.remnants.length, 'Expired pickup remained visible');
}

function boundaries() {
  const { w, p } = rig(), peer = rig().w, pos = { x:p.pos.x+100, y:p.pos.y };
  const zone = region(w); applyZone(peer, zone);
  w.shedOrb('life', pos, {homeTo:p,life:8,tier:1,clamp:false});
  w.remnants = [{pos,element:'cold',tier:1,bob:.1,life:1}];
  w.corpses = [{pos,defId:'zombie',level:1,maxLife:80,remaining:4,tier:1}];
  const full = packet(w, 1); applySnapshot(peer, full);
  for (const method of ['drawResourceOrbs','drawRemnants','drawCorpses']) check(!hasInk(draw(peer,pos,method)), method + ' exposed the other covered floor');
  const grid = new GridWalkField(1000, 1000);
  grid.fillRegion(0, 0, 999, 999, 'tier_ramp'); w.installZoneWalk(grid,w.zone.tiers);
  applyZone(peer,region(w)); applySnapshot(peer,full);
  for (const method of ['drawRemnants','drawCorpses']) compare(draw(w,pos,method),draw(peer,pos,method),method + ' visible on shared stair');
  w.remnants[0].tier = 2; applySnapshot(peer,packet(w,2));
  check(!hasInk(draw(peer,pos,'drawRemnants')), 'Ground-floor stair exposed the second upper floor');
  w.remnants[0].tier = 1; w.installZoneWalk(null,w.zone.tiers);
  w.zone = {...w.zone,tiers:{kind:'over',exposure:'open'}}; applyZone(peer,region(w)); applySnapshot(peer,full);
  for (const method of ['drawResourceOrbs','drawRemnants','drawCorpses']) compare(draw(w,pos,method),draw(peer,pos,method),method + ' open ledge');
  const old = structuredClone(full); delete old.remnants; delete old.corpses; delete old.orbs[0].motionId;
  w.updateOrbs(.05); const moved = packet(w, 2);
  applySnapshot(peer, old, moved, 0); check(!peer.remnants.length && !peer.corpses.length, 'Legacy packet leaked rows');
  near(peer.orbs[0].pos.x,old.orbs[0].p[0],.001,'Legacy orb matched an unrelated row');
  applySnapshot(peer,full); const nextZone = {...zone,zoneId:'next-room'}; delete nextZone.tiers;
  applyZone(peer,nextZone); applySnapshot(peer,moved,full,.5);
  check(!peer.zone.tiers && !peer.orbs.length && !peer.remnants.length && !peer.corpses.length,'Prior room leaked ground objects');
}

function rewardLabels() {
  const { w, p } = rig(), peer = rig().w, r = __game.renderer, at = {x:p.pos.x + 75, y:p.pos.y};
  const baseId = Object.keys(ITEM_BASES)[0];
  w.drops = [5101,5102].map((uid,i) => ({pos:{...at}, bob:i, tier:0,
    item:{ kind:'gear', item:{ uid, baseId, rarity:'common', name:'Reward ' + i } }}));
  const first = packet(w,1); w.drops.reverse();
  w.drops.forEach(d => { d.bob += .15; }); const second = packet(w,2);
  const savedSettings = r.getSettings, savedLayout = r.rewardLabelLayout, savedCam = r.cam;
  try {
    r.getSettings = () => ({ ...savedSettings?.(), rewardLabelAvoidance:true });
    r.cam = { x:at.x - 300, y:at.y - 200 };
    const layout = new RewardLabelLayout(), original = layout.place, seen = [];
    layout.place = function(key, ...args) { seen.push(key); return original.call(this, key, ...args); };
    r.rewardLabelLayout = layout;
    applySnapshot(peer, second, first, .5);
    near(peer.drops[0].bob,1.075,.0001,'Gear bob matched the wrong item');
    draw(peer, at, 'drawDrops');
    check(seen.join() === '5102,5101', 'Nearby gear labels lost separate placement keys');
    const legacy = structuredClone(second); legacy.drops.forEach(row => { delete row.uid; delete row.motionId; });
    seen.length = 0; applySnapshot(peer,legacy); draw(peer,at,'drawDrops');
    check(seen.length === 2 && seen.every(Boolean) && seen[0] !== seen[1], 'Legacy gear labels shared a placement key');
  } finally {
    r.getSettings = savedSettings; r.rewardLabelLayout = savedLayout; r.cam = savedCam;
  }
}

export function groundPickupStudy() {
  __game.account().ledger.prologue_lived = 1; __game.devStartRun('cleric'); __game.ui.hideAll(); __game.hold(true);
  const image = remnants(); corpses(); orbs(); boundaries(); rewardLabels();
  return { image, summary:'PASS ' + (elements.length + kinds.length) + ' distinct host/guest remnant silhouettes and payouts, ' +
    Object.keys(ORB_DEFS).length + ' orb families at five travel frames, corpse mint/gather/consume/tumble/expiry, stacked floors and stairs, gear label keys, legacy packets and room changes.' };
}
