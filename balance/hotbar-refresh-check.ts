import { strict as assert } from 'node:assert';
import { makeSimWorld } from '../src/sim/arena';
import { SKILLS } from '../src/data/skills';
import { makeSkillInstance } from '../src/engine/skills';
import { INVENTORY_HOTBAR, COSMETIC_HOTBARS } from '../src/data/cosmeticStyles';
import { luminance } from '../src/render/vis/color';
import {
  HotbarCooldownTracker,
  drawHotbarCooldownCurtainEdge,
  drawHotbarCooldownRefresh,
  hotbarRefreshColor,
} from '../src/render/vis/hotbarRefresh';
import { VIS_CFG } from '../src/render/vis/visConfig';
import { applySeatMeta, applySnapshot, serializeSeatMeta, serializeSnapshot } from '../src/net/snapshot';

interface PathPoint { x: number; y: number; op: string }

function makeSpyContext() {
  const points: PathPoint[] = [];
  const strokes: { style: string; width: number; snapshot: PathPoint[] }[] = [];
  const rects: { x: number; y: number; w: number; h: number; style: string }[] = [];
  let current: PathPoint[] = [];
  const raw = {
    strokeStyle: '#000',
    fillStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    save() {},
    restore() {},
    beginPath() { current = []; },
    closePath() {},
    moveTo(x: number, y: number) { const pt = { x, y, op: 'M' }; current.push(pt); points.push(pt); },
    lineTo(x: number, y: number) { const pt = { x, y, op: 'L' }; current.push(pt); points.push(pt); },
    rect(x: number, y: number, w: number, h: number) {
      current.push({ x, y, op: 'R0' }, { x: x + w, y: y + h, op: 'R1' });
    },
    roundRect(x: number, y: number, w: number, h: number) {
      current.push({ x, y, op: 'RR0' }, { x: x + w, y: y + h, op: 'RR1' });
    },
    arc(cx: number, cy: number, r: number, a0: number, a1: number) {
      const p0 = { x: cx + Math.cos(a0) * r, y: cy + Math.sin(a0) * r, op: 'A0' };
      const p1 = { x: cx + Math.cos(a1) * r, y: cy + Math.sin(a1) * r, op: 'A1' };
      current.push(p0, p1);
      points.push(p0, p1);
    },
    stroke() {
      strokes.push({ style: String(raw.strokeStyle), width: raw.lineWidth, snapshot: [...current] });
    },
    fill() {},
    strokeRect(x: number, y: number, w: number, h: number) {
      rects.push({ x, y, w, h, style: String(raw.strokeStyle) });
    },
  };
  const ctx = raw as unknown as CanvasRenderingContext2D;
  return { ctx, points, strokes, rects };
}

// 1. Contrast guard lifts very dark shadow/crow Arts while preserving bright elemental Arts.
{
  const bg = INVENTORY_HOTBAR.fill;
  const darkArt = SKILLS.summon_crows.color; // #2a2d34
  const lifted = hotbarRefreshColor(darkArt, bg);
  assert.notEqual(lifted.toLowerCase(), darkArt.toLowerCase(), 'very dark Art colors lift for frame contrast');
  assert.ok(
    luminance(lifted) - luminance('#101018') >= VIS_CFG.hotbar.refresh.contrast.minGap - 0.01,
    'lifted dark Art clears configured contrast floor',
  );

  const frostColor = SKILLS.frost_nova.color;
  assert.equal(
    hotbarRefreshColor(frostColor, bg).toLowerCase(),
    frostColor.toLowerCase(),
    'already bright elemental Art retains exact authored color',
  );
}

// 2. Tracker state machine: natural expiry, early reset, empty-charge recovery, and all suppression gates.
{
  const w = makeSimWorld('magician', 4242);
  const p = w.player;
  const frost = makeSkillInstance({ ...SKILLS.frost_nova, requirements: undefined, useTime: 0, manaCost: 10 });
  const fire = makeSkillInstance({ ...SKILLS.firebolt, requirements: undefined, useTime: 0, manaCost: 0, cooldown: 3 });
  p.skills[0] = frost;
  p.skills[1] = fire;

  const tracker = new HotbarCooldownTracker();
  const seatId = w.localSeat.id;

  // Cold boot observation never false-fires.
  assert.equal(
    tracker.observeSlot({
      seatId, actor: p, slotIndex: 0, worldTime: 0,
      skillId: frost.def.id, faceId: frost.def.id, artColor: frost.def.color,
      isCooling: false, blockDuration: 0, usableNow: true,
    }),
    null,
    'initial ready observation seeds silently without firing',
  );

  // Cast Frost Nova and observe while cooling down.
  p.mana = p.maxMana();
  assert.ok(w.useSkill(p, frost, p.pos, true), 'Frost Nova casts cleanly');
  const totalCd = p.cooldownTotals.get(frost.def.id) ?? frost.def.cooldown;
  assert.ok((p.cooldowns.get(frost.def.id) ?? 0) > 0, 'Frost Nova enters cooldown');

  assert.equal(
    tracker.observeSlot({
      seatId, actor: p, slotIndex: 0, worldTime: 0.1,
      skillId: frost.def.id, faceId: frost.def.id, artColor: frost.def.color,
      isCooling: true, blockDuration: totalCd, usableNow: false,
    }),
    null,
    'active cooldown emits no refresh glow',
  );

  // Tick past cooldown expiry: transition to ready emits an Art-colored cue at progress 0.
  p.updateTimers(totalCd + 0.05);
  assert.equal(p.cooldowns.has(frost.def.id), false, 'Frost Nova cooldown expired');
  const cue0 = tracker.observeSlot({
    seatId, actor: p, slotIndex: 0, worldTime: totalCd + 0.15,
    skillId: frost.def.id, faceId: frost.def.id, artColor: frost.def.color,
    isCooling: false, blockDuration: 0, usableNow: true,
  });
  assert.ok(cue0, 'natural cooldown completion triggers refresh cue');
  assert.equal(cue0.progress, 0);
  assert.equal(cue0.color, frost.def.color);

  // Mid-animation progress advances smoothly, then settles cleanly after durationSec.
  const midTime = totalCd + 0.15 + VIS_CFG.hotbar.refresh.durationSec * 0.5;
  const cueMid = tracker.observeSlot({
    seatId, actor: p, slotIndex: 0, worldTime: midTime,
    skillId: frost.def.id, faceId: frost.def.id, artColor: frost.def.color,
    isCooling: false, blockDuration: 0, usableNow: true,
  });
  assert.ok(cueMid && Math.abs(cueMid.progress - 0.5) < 1e-6, 'cue advances smoothly to midpoint');

  const doneTime = totalCd + 0.15 + VIS_CFG.hotbar.refresh.durationSec + 0.01;
  assert.equal(
    tracker.observeSlot({
      seatId, actor: p, slotIndex: 0, worldTime: doneTime,
      skillId: frost.def.id, faceId: frost.def.id, artColor: frost.def.color,
      isCooling: false, blockDuration: 0, usableNow: true,
    }),
    null,
    'refresh cue expires cleanly after durationSec',
  );

  // Early cooldown reset + immediate recast cancellation.
  let t = doneTime + 1;
  tracker.observeSlot({
    seatId, actor: p, slotIndex: 1, worldTime: t,
    skillId: fire.def.id, faceId: fire.def.id, artColor: fire.def.color,
    isCooling: true, blockDuration: 3, usableNow: false,
  });
  t += 0.4; // Early proc reset after 0.4s of a 3s cooldown!
  const earlyCue = tracker.observeSlot({
    seatId, actor: p, slotIndex: 1, worldTime: t,
    skillId: fire.def.id, faceId: fire.def.id, artColor: fire.def.color,
    isCooling: false, blockDuration: 0, usableNow: true,
  });
  assert.ok(earlyCue && earlyCue.color === fire.def.color, 'early cooldown reset fires refresh cue');

  // Immediate recast 0.1s later cancels the glow so a cooling slot never glows usable.
  t += 0.1;
  assert.equal(
    tracker.observeSlot({
      seatId, actor: p, slotIndex: 1, worldTime: t,
      skillId: fire.def.id, faceId: fire.def.id, artColor: fire.def.color,
      isCooling: true, blockDuration: 3, usableNow: false,
    }),
    null,
    'recasting immediately cancels active refresh glow',
  );

  // Unaffordable / gated completion suppresses false usable glow.
  t += 3.1;
  assert.equal(
    tracker.observeSlot({
      seatId, actor: p, slotIndex: 1, worldTime: t,
      skillId: fire.def.id, faceId: fire.def.id, artColor: fire.def.color,
      isCooling: false, blockDuration: 0, usableNow: false,
    }),
    null,
    'cooldown expiring while unaffordable or gated does not lie about usability',
  );

  // Rebinding a different skill into a cooling slot never false-fires.
  t += 1;
  tracker.observeSlot({
    seatId, actor: p, slotIndex: 1, worldTime: t,
    skillId: fire.def.id, faceId: fire.def.id, artColor: fire.def.color,
    isCooling: true, blockDuration: 4, usableNow: false,
  });
  t += 0.2;
  assert.equal(
    tracker.observeSlot({
      seatId, actor: p, slotIndex: 1, worldTime: t,
      skillId: 'war_cry', faceId: 'war_cry', artColor: SKILLS.war_cry.color,
      isCooling: false, blockDuration: 0, usableNow: true,
    }),
    null,
    'swapping another ready skill into a cooling slot does not false-fire',
  );

  // Micro-debounce (< minCooldownSec) and empty-charge recovery (0 -> 1 charge).
  t += 1;
  tracker.observeSlot({
    seatId, actor: p, slotIndex: 2, worldTime: t,
    skillId: 'dismiss_puppets', faceId: 'dismiss_puppets', artColor: '#ccc',
    isCooling: true, blockDuration: 0.2, usableNow: false,
  });
  t += 0.25;
  assert.equal(
    tracker.observeSlot({
      seatId, actor: p, slotIndex: 2, worldTime: t,
      skillId: 'dismiss_puppets', faceId: 'dismiss_puppets', artColor: '#ccc',
      isCooling: false, blockDuration: 0, usableNow: true,
    }),
    null,
    'micro-debounce throttle below minCooldownSec stays quiet',
  );

  t += 1;
  tracker.observeSlot({
    seatId, actor: p, slotIndex: 3, worldTime: t,
    skillId: 'dash', faceId: 'dash', artColor: '#77ddff',
    isCooling: false, isAmmoDepleted: false, blockDuration: 4, usableNow: true,
  });
  t += 0.5;
  tracker.observeSlot({
    seatId, actor: p, slotIndex: 3, worldTime: t,
    skillId: 'dash', faceId: 'dash', artColor: '#77ddff',
    isCooling: false, isAmmoDepleted: true, blockDuration: 4, usableNow: false,
  });
  t += 4.0;
  const chargeCue = tracker.observeSlot({
    seatId, actor: p, slotIndex: 3, worldTime: t,
    skillId: 'dash', faceId: 'dash', artColor: '#77ddff',
    isCooling: false, isAmmoDepleted: false, blockDuration: 4, usableNow: true,
  });
  assert.ok(chargeCue && chargeCue.color === '#77ddff', 'recovering from 0 charges to 1 usable charge triggers refresh glow');
}

// 3. Bilateral top-to-bottom border-wrap geometry across flat, rounded, and chased Wardrobe frames.
{
  const x = 100, y = 500, slot = 54;
  const cx = x + slot / 2;
  const frames = [
    INVENTORY_HOTBAR,
    COSMETIC_HOTBARS.signet_silver, // rounded
    COSMETIC_HOTBARS.armory_brass,  // chased
    COSMETIC_HOTBARS.watchtower_iron, // flat
  ];

  for (const style of frames) {
    // Early wrap (progress = 0.08): starts at top-center, moves bilaterally, has not reached bottom.
    const early = makeSpyContext();
    drawHotbarCooldownRefresh(early.ctx, { progress: 0.08, color: '#55bbff', refreshAt: 1 }, style, x, y, slot, false);
    assert.ok(early.strokes.length >= 2, `${style.frame}: early wrap strokes perimeter`);
    const earlyPts = early.strokes.flatMap(s => s.snapshot);
    const maxEarlyY = Math.max(...earlyPts.map(pt => pt.y));
    assert.ok(maxEarlyY < y + slot - 6, `${style.frame}: early wrap stays in upper/mid border (${maxEarlyY} < ${y + slot - 6})`);
    const hasLeft = earlyPts.some(pt => pt.x < cx - 4);
    const hasRight = earlyPts.some(pt => pt.x > cx + 4);
    assert.ok(hasLeft && hasRight, `${style.frame}: wrap expands symmetrically left and right from top-center`);

    // Mid wrap (progress = 0.25): wraps down both vertical sides toward lower half.
    const mid = makeSpyContext();
    drawHotbarCooldownRefresh(mid.ctx, { progress: 0.25, color: '#55bbff', refreshAt: 1 }, style, x, y, slot, false);
    const midPts = mid.strokes.flatMap(s => s.snapshot);
    const minMidX = Math.min(...midPts.map(pt => pt.x));
    const maxMidX = Math.max(...midPts.map(pt => pt.x));
    assert.ok(Math.abs(minMidX - x) < 0.5 && Math.abs(maxMidX - (x + slot)) < 0.5, `${style.frame}: mid wrap hugs both left and right borders`);

    // Clasp burst (progress = VIS_CFG.hotbar.refresh.wrapPortion): reaches bottom-center and lights full frame.
    const clasp = makeSpyContext();
    drawHotbarCooldownRefresh(
      clasp.ctx,
      { progress: VIS_CFG.hotbar.refresh.wrapPortion, color: '#55bbff', refreshAt: 1 },
      style, x, y, slot, false,
    );
    const claspPts = clasp.strokes.flatMap(s => s.snapshot);
    const maxClaspY = Math.max(...claspPts.map(pt => pt.y));
    assert.ok(Math.abs(maxClaspY - (y + slot)) < 0.5, `${style.frame}: convergence reaches bottom border`);

    // Reduced-motion mode uses calm whole-frame strokes with no travelling sub-segments.
    const calm = makeSpyContext();
    drawHotbarCooldownRefresh(calm.ctx, { progress: 0.2, color: '#55bbff', refreshAt: 1 }, style, x, y, slot, true);
    assert.ok(calm.strokes.length >= 2, `${style.frame}: reduced motion draws whole-frame highlight`);
  }

  // Cooldown curtain horizon edge draws recessed rim + brightens in final 25% of cooldown.
  const midCurtain = makeSpyContext();
  drawHotbarCooldownCurtainEdge(midCurtain.ctx, x, y, slot, 0.5, '#ff6b35');
  assert.equal(midCurtain.rects.length, 1, 'cooling slot draws recessed inner rim');
  assert.equal(midCurtain.strokes.length, 2, 'cooling curtain draws shadow + horizon lip');

  const lateCurtain = makeSpyContext();
  drawHotbarCooldownCurtainEdge(lateCurtain.ctx, x, y, slot, 0.06, '#ff6b35');
  const parseAlpha = (rgba: string) => Number(rgba.match(/([\d.]+)\)$/)?.[1] ?? 0);
  const midLipAlpha = parseAlpha(midCurtain.strokes[1].style);
  const lateLipAlpha = parseAlpha(lateCurtain.strokes[1].style);
  assert.ok(lateLipAlpha > midLipAlpha + 0.2, `final-moment horizon lip intensifies (${lateLipAlpha} > ${midLipAlpha})`);
}

// 4. Co-op snapshot replication: idle frames omit SeatW.cooldowns; active cooldowns sync and clear cleanly.
{
  const host = makeSimWorld('magician', 777);
  const client = makeSimWorld('magician', 777);
  applySeatMeta(client, client.localSeat, serializeSeatMeta(host.localSeat));

  const idleSnap = serializeSnapshot(host, 1);
  assert.equal(idleSnap.seats[host.localSeat.id].cooldowns, undefined, 'idle cooldown map ships zero extra wire fields');

  const frost = host.player.skills.find(s => s?.def.id === 'frost_nova') ?? makeSkillInstance(SKILLS.frost_nova);
  host.player.skills[2] = frost;
  applySeatMeta(client, client.localSeat, serializeSeatMeta(host.localSeat));
  host.player.cooldowns.set(frost.def.id, 2.4);
  host.player.cooldownTotals.set(frost.def.id, 6);

  const coolingSnap = JSON.parse(JSON.stringify(serializeSnapshot(host, 2)));
  assert.deepEqual(coolingSnap.seats[host.localSeat.id].cooldowns?.[frost.def.id], [2.4, 6]);
  applySnapshot(client, coolingSnap);
  assert.equal(client.player.cooldowns.get(frost.def.id), 2.4, 'client receives active cooldown remaining');
  assert.equal(client.player.cooldownTotals.get(frost.def.id), 6, 'client receives active cooldown total');

  const clientTracker = new HotbarCooldownTracker();
  assert.equal(
    clientTracker.observeSlot({
      seatId: client.localSeat.id, actor: client.player, slotIndex: 2, worldTime: client.time,
      skillId: frost.def.id, faceId: frost.def.id, artColor: frost.def.color,
      isCooling: true, blockDuration: 6, usableNow: false,
    }),
    null,
  );

  host.player.cooldowns.delete(frost.def.id);
  host.time += 2.5;
  const readySnap = JSON.parse(JSON.stringify(serializeSnapshot(host, 3)));
  applySnapshot(client, readySnap);
  assert.equal(client.player.cooldowns.has(frost.def.id), false, 'expired host cooldown clears on client');
  const clientCue = clientTracker.observeSlot({
    seatId: client.localSeat.id, actor: client.player, slotIndex: 2, worldTime: client.time,
    skillId: frost.def.id, faceId: frost.def.id, artColor: frost.def.color,
    isCooling: false, blockDuration: 0, usableNow: true,
  });
  assert.ok(clientCue && clientCue.color === frost.def.color, 'co-op client hotbar triggers refresh glow on snapshot expiry');
}

console.log('PASS hotbar-refresh-check (contrast, tracker, frame-wrap geometry, horizon lip, co-op sync)');
