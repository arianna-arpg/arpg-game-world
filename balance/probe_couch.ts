// ---------------------------------------------------------------------------
// ONE-OFF PROBE — THE COUCH FABRIC headless on the real engine (data/couch.ts;
// docs/engine/couch.md). Pins:
//   - THE SOLO INVARIANT: no couch seats → no couch state anywhere (accessors
//     empty, confine null, the update sweep a no-op) — single-player is
//     byte-identical by construction,
//   - THE COUCH FRAME's pure laws (render/camera.ts couchFit): one hero
//     degenerates to the solo frame; the focus is the heroes' center; stretch
//     falls monotonically with spread, answers the fit EXACTLY while it can,
//     and floors at the cap; couchConfineRect derives the EDGE LAW's rect
//     from the drawn frame (drawn == confined by construction),
//   - THE EDGE LAW live (World.applyCouchConfine in the update tail): local
//     heroes clamp into the published rect whatever moved them; enemies are
//     never touched; an honestly HELD body (grab) is exempt; a null rect
//     (zone seam / solo) confines no one,
//   - seat lifecycle: the couch tag drives couchActive/couchSeats/
//     couchHeroes/localHumanSeats/accountSeat; adoptSeatMeta grafts a saved
//     build onto the GUEST seat and leaves the hero untouched,
//   - THE ACTION LATCH (world.uiActionSeatId): a stamped guest id routes
//     requestMeta to the guest's own seat; unstamped routing is the local
//     hero's, exactly as before,
//   - THE GUEST COVENANT (bankCouchWipe): a party wipe costs a persistent
//     guest vessel its own corpse (Seat.couchDeaths — the account ring is
//     untouched), the whole carry, and the stage advance; disposable
//     mortal-lane guests bank nothing,
//   - guest persistence shape (serializeCouchGuest): build + carry + mode +
//     own ring, NO world half, the dormant menagerie passed through
//     verbatim; rebuildSavedMeta round-trips it,
//   - the account-seat XP law: a couch guest's level milestones feed THIS
//     machine's run ledger (one account on the couch),
//   - THE CARAVANNER seat-scoped: its prompt answers per SEAT (a guest at the
//     escort is spoken to, the hero a zone away is not), its dwell is the
//     local-hands scan that stamps WHO asked (one ask per approach, re-armed
//     by stepping away), and its travel stays host-authoritative — a client
//     shell refuses to mint/load and ships the caravanTo INTENT instead, while
//     still seeing the prompt; solo the whole lane is byte-identical.
// Run: npx tsx balance/probe_couch.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { vec } from '../src/core/math';
import { NullInput, type MetaAction } from '../src/net/intent';
import { CLASSES } from '../src/data/classes';
import { FEATURE } from '../src/meta/account';
import { COUCH_CFG, couchBerthFor, couchCameraSpec, couchMinPads } from '../src/data/couch';
import { couchFit, couchConfineRect } from '../src/render/camera';
import { rebuildSavedMeta, serializeCharacter, serializeCouchGuest } from '../src/meta/character';
import { rollItem } from '../src/engine/itemgen';
import {
  connectedPadIndices, detectedPadsSummary, PadState, setPadSlotIgnored,
  type FakePad, type PadTuning,
} from '../src/core/gamepad';
import { CouchClaimSession, findRebindSlot } from '../src/net/couch';
import { LocalSeatRoster, resolveGuestChoices } from '../src/net/localRoster';
import {
  deserializeSettings, ensureSeatProfile, serializeSettings, SETTINGS_SCHEMA_VERSION,
} from '../src/meta/settings';
import { evaluatePartyGather, PARTY_TRANSIT_CFG } from '../src/engine/partyTransit';

let failed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};
const near = (a: number, b: number, tol = 1e-6): boolean => Math.abs(a - b) <= tol;

bootSimEngine();

const BASE_ZOOM = 1.3;
const CAM = COUCH_CFG.camera;

// -------------------------------------------------------- couchFit pure laws
{
  const one = couchFit([{ x: 500, y: 400 }], 1920, 1080, BASE_ZOOM, CAM);
  check('fit: one hero degenerates to the solo frame (stretch exactly 1, focus = hero)',
    one.stretch === 1 && one.focus.x === 500 && one.focus.y === 400);

  const pair = couchFit([{ x: 400, y: 600 }, { x: 1000, y: 200 }], 1920, 1080, BASE_ZOOM, CAM);
  check('fit: focus is the heroes\' center',
    near(pair.focus.x, 700) && near(pair.focus.y, 400));

  // Close together the fit exceeds base → clamped to 1 (never zooms IN).
  const close = couchFit([{ x: 500, y: 400 }, { x: 560, y: 420 }], 1920, 1080, BASE_ZOOM, CAM);
  check('fit: near-adjacent heroes keep the solo zoom (stretch 1)', close.stretch === 1);

  // Monotone: wider spread → smaller (or equal) stretch, down to the floor.
  let prev = 1;
  let mono = true;
  for (let sep = 200; sep <= 6000; sep += 200) {
    const f = couchFit([{ x: 0, y: 0 }, { x: sep, y: 0 }], 1920, 1080, BASE_ZOOM, CAM);
    if (f.stretch > prev + 1e-9) mono = false;
    prev = f.stretch;
  }
  check('fit: stretch falls monotonically with spread', mono);
  check('fit: a vast spread floors at the cap exactly',
    near(couchFit([{ x: 0, y: 0 }, { x: 99999, y: 0 }], 1920, 1080, BASE_ZOOM, CAM).stretch, CAM.maxStretch));

  // Fit exactness while above the floor: the governed axis's need fills the
  // screen at the returned zoom (screenW == zoom × needW).
  const sep = 1600; // wide enough to govern, mild enough to stay above the cap
  const f = couchFit([{ x: 0, y: 0 }, { x: sep, y: 0 }], 1920, 1080, BASE_ZOOM, CAM);
  if (f.stretch > CAM.maxStretch + 1e-9 && f.stretch < 1 - 1e-9) {
    const needW = sep + 2 * CAM.fitMarginWu;
    check('fit: while governing, the width need fills the screen exactly',
      near(BASE_ZOOM * f.stretch * needW, 1920, 1e-6), `zoom×need ${(BASE_ZOOM * f.stretch * needW).toFixed(4)}`);
  } else {
    check('fit: exactness probe landed in the governing band', false,
      `stretch ${f.stretch.toFixed(3)} hit a clamp — retune the probe separation`);
  }

  // THE EDGE LAW's rect derives from the drawn frame: cam top-left + view
  // dims inset by the confine margin — drawn == confined by construction.
  const rect = couchConfineRect({ x: 100, y: 50 }, 1000, 600, CAM);
  check('confine rect: the drawn frame inset by the margin',
    rect.x === 100 + CAM.confineMarginWu && rect.y === 50 + CAM.confineMarginWu
    && rect.w === 1000 - 2 * CAM.confineMarginWu && rect.h === 600 - 2 * CAM.confineMarginWu);
  check('confine margin leaves fit-margin slack (the wall only bites at the cap)',
    CAM.confineMarginWu < CAM.fitMarginWu);
}

// ------------------------------------------------------------ solo invariant
{
  seedGlobalRandom(7101);
  const w = makeSimWorld('warrior', 7101);
  check('solo: couchActive false, no couch seats, no confine rect',
    !w.couchActive() && w.couchSeats().length === 0 && w.couchConfine === null);
  check('solo: couchHeroes is exactly [the hero]',
    w.couchHeroes().length === 1 && w.couchHeroes()[0] === w.player);
  check('solo: localHumanSeats is exactly [the local seat]',
    w.localHumanSeats().length === 1 && w.localHumanSeats()[0] === w.localSeat);
  const at = vec(w.player.pos.x, w.player.pos.y);
  w.update(1 / 60);
  check('solo: the update sweep moves no one (confine null = no-op)',
    near(w.player.pos.x, at.x, 5) && near(w.player.pos.y, at.y, 5));
}

// --------------------------------------------- seat lifecycle + the accessors
{
  seedGlobalRandom(7102);
  const w = makeSimWorld('warrior', 7102);
  const cls = CLASSES.find(c => c.id !== w.meta.classDef.id) ?? CLASSES[0];
  const guest = w.addSeat('c1', cls, new NullInput());
  guest.couch = { pad: 1, side: 'right' };
  const ally = w.addSeat('p9', cls, new NullInput()); // a plain (non-couch) ally

  check('lifecycle: couchActive with a tagged guest', w.couchActive());
  check('lifecycle: couchSeats sees exactly the tagged guest',
    w.couchSeats().length === 1 && w.couchSeats()[0] === guest);
  check('lifecycle: couchHeroes = [hero, guest] (the plain ally is not framed)',
    w.couchHeroes().length === 2 && w.couchHeroes()[0] === w.player && w.couchHeroes()[1] === guest.actor);
  check('lifecycle: localHumanSeats = [local, guest], local first',
    w.localHumanSeats().length === 2 && w.localHumanSeats()[0] === w.localSeat && w.localHumanSeats()[1] === guest);
  check('lifecycle: accountSeat — local yes, guest yes, plain ally no',
    w.accountSeat(w.localSeat) && w.accountSeat(guest) && !w.accountSeat(ally));

  w.removeSeat('c1');
  check('lifecycle: guest removal restores the solo invariant (ally still up)',
    !w.couchActive() && w.couchSeats().length === 0 && w.seats.length === 2);
}

// -------------------------------------------------- adoptSeatMeta: the graft
{
  seedGlobalRandom(7103);
  // A DONOR world builds a levelled character; its save grafts onto a guest
  // seat in the HOST world — the couch join's exact path.
  const donor = makeSimWorld('rogue', 7103);
  donor.grantXp(4000);
  const save = serializeCharacter(donor);

  const w = makeSimWorld('warrior', 7104);
  const heroLevel = w.player.level;
  const cls = CLASSES.find(c => c.id === save.classId)!;
  const guest = w.addSeat('c1', cls, new NullInput());
  guest.couch = { pad: 1, side: 'right' };
  const built = rebuildSavedMeta(save);
  check('graft: rebuildSavedMeta stands the save back up', !!built);
  if (built) {
    w.adoptSeatMeta(guest, built.meta, save.bar, save.level);
    check('graft: the guest wears the donor build (level + class + skills)',
      guest.actor.level === save.level && guest.meta.classDef.id === save.classId
      && guest.meta.knownSkills.size === save.knownSkills.length,
      `level ${guest.actor.level} skills ${guest.meta.knownSkills.size}`);
    check('graft: the guest bar rebound from the save',
      guest.actor.skills.filter(s => s).length === save.bar.filter(s => s).length);
    check('graft: the HERO is untouched (separation)',
      w.player.level === heroLevel && w.meta.classDef.id === 'warrior');
  }
}

// ------------------------------------------------------- THE EDGE LAW (live)
{
  seedGlobalRandom(7105);
  const w = makeSimWorld('warrior', 7105);
  const cls = CLASSES.find(c => c.id !== w.meta.classDef.id) ?? CLASSES[0];
  const guest = w.addSeat('c1', cls, new NullInput());
  guest.couch = { pad: 1, side: 'right' };
  const foe = w.createMonster('plains_wolf', 3, 'enemy');
  foe.pos = vec(60, 60);
  w.actors.push(foe);

  w.couchConfine = { x: 400, y: 400, w: 200, h: 200 };
  w.player.pos = vec(100, 100);
  guest.actor.pos = vec(900, 900);
  const foeAt = vec(foe.pos.x, foe.pos.y);
  w.update(1 / 60);
  const inRect = (p: { x: number; y: number }): boolean =>
    p.x >= 400 && p.x <= 600 && p.y >= 400 && p.y <= 600;
  check('edge law: both local heroes clamp into the published rect',
    inRect(w.player.pos) && inRect(guest.actor.pos),
    `hero (${w.player.pos.x.toFixed(0)},${w.player.pos.y.toFixed(0)}) guest (${guest.actor.pos.x.toFixed(0)},${guest.actor.pos.y.toFixed(0)})`);
  check('edge law: enemies are never confined',
    near(foe.pos.x, foeAt.x, 40) && near(foe.pos.y, foeAt.y, 40));

  // An honestly HELD body is exempt — its seat wins the frame. Probed at the
  // law's own sweep (a full update's grab ladder would first HEAL this
  // synthetic dangling hold — correct engine behavior, not the law under test).
  guest.actor.pos = vec(900, 900);
  guest.actor.heldBy = foe.id;
  (w as unknown as { applyCouchConfine(): void }).applyCouchConfine();
  check('edge law: a grabbed hero is exempt (the hold wins the frame)',
    !inRect(guest.actor.pos));
  guest.actor.heldBy = undefined;

  w.couchConfine = null;
  w.player.pos = vec(100, 100);
  w.update(1 / 60);
  check('edge law: a null rect confines no one (zone seam / solo)',
    w.player.pos.x < 200);
}

// ----------------------------------------------------- THE ACTION LATCH
{
  seedGlobalRandom(7106);
  const w = makeSimWorld('warrior', 7106);
  const donor = makeSimWorld('rogue', 7107);
  const save = serializeCharacter(donor);
  const built = rebuildSavedMeta(save)!;
  const cls = CLASSES.find(c => c.id === save.classId)!;
  const guest = w.addSeat('c1', cls, new NullInput());
  guest.couch = { pad: 1, side: 'right' };
  w.adoptSeatMeta(guest, built.meta, save.bar, save.level);

  const skillId = [...guest.meta.knownSkills.keys()][0];
  const heroSlot3 = w.player.skills[3]?.def.id ?? null;
  w.uiActionSeatId = 'c1';
  w.requestMeta({ t: 'bindSkill', slot: 3, skillId });
  w.uiActionSeatId = null;
  check('latch: a stamped guest id routes the bind to the GUEST bar',
    guest.actor.skills[3]?.def.id === skillId);
  check('latch: the hero bar is untouched by the guest routing',
    (w.player.skills[3]?.def.id ?? null) === heroSlot3);

  const heroSkill = [...w.meta.knownSkills.keys()][0];
  w.requestMeta({ t: 'bindSkill', slot: 4, skillId: heroSkill });
  check('latch: unstamped routing stays the local hero\'s (solo path intact)',
    w.player.skills[4]?.def.id === heroSkill);
}

// -------------------------------------------------- THE GUEST COVENANT
{
  seedGlobalRandom(7108);
  const w = makeSimWorld('warrior', 7108);
  const cls = CLASSES.find(c => c.id !== w.meta.classDef.id) ?? CLASSES[0];
  const guest = w.addSeat('c1', cls, new NullInput());
  guest.couch = { pad: 1, side: 'right', charId: 'vessel_test', rosterSlot: 11 };
  guest.meta.modeId = 'immortal';
  guest.meta.modeStage = 0;
  // A worn piece + carried essence: the covenant must corpse + strip it all.
  const item = rollItem({ ilvl: 8 });
  if (item) guest.meta.equipped.chest = item;
  check('covenant probe setup: an item rolled onto the vessel doll', !!item);
  guest.meta.essences.coarse = 25;
  const accountRing = w.account.deaths.length;

  const disposable = w.addSeat('c2', cls, new NullInput());
  disposable.couch = { pad: 2, side: 'left' }; // no charId — mortal-lane guest
  disposable.meta.essences.coarse = 9;

  (w as unknown as { bankCouchWipe(): void }).bankCouchWipe();

  check('covenant: the vessel banked its own corpse (Seat.couchDeaths)',
    (guest.couchDeaths?.length ?? 0) === 1
    && guest.couchDeaths![0].owner === 'c1');
  check('covenant: the account ring is untouched (own-ring stage)',
    w.account.deaths.length === accountRing);
  check('covenant: the carry stripped whole (doll + essences)',
    guest.meta.equipped.chest === undefined && (guest.meta.essences.coarse ?? 0) === 0);
  check('covenant: the stage advanced (SWORN → sealed)',
    guest.meta.modeStage === 1);
  check('covenant: the vessel flagged for prompt persistence', w.couchDirty);
  check('covenant: a disposable guest banks nothing',
    (disposable.couchDeaths?.length ?? 0) === 0 && disposable.meta.essences.coarse === 9
    && disposable.meta.modeStage === 0);
}

// ---------------------------------------- guest persistence shape (roundtrip)
{
  seedGlobalRandom(7109);
  const w = makeSimWorld('warrior', 7109);
  const cls = CLASSES.find(c => c.id !== w.meta.classDef.id) ?? CLASSES[0];
  const guest = w.addSeat('c1', cls, new NullInput());
  guest.couch = { pad: 1, side: 'right', charId: 'vessel_rt', rosterSlot: 11 };
  guest.meta.charId = 'vessel_rt';
  guest.meta.modeId = 'immortal';
  guest.couchDeaths = [];
  w.grantXp(2500); // both seats level; the guest banks its own meta

  const dormant = {
    companions: [{ defId: 'plains_wolf', level: 3, skillId: 'tame' }],
    throng: [],
    throngClaimed: ['pocket_a'],
  };
  const save = serializeCouchGuest(w, guest, dormant);
  check('persist: a guest save carries NO world half', save.world === undefined);
  check('persist: identity + mode ride whole',
    save.charId === 'vessel_rt' && save.modeId === 'immortal' && save.level === guest.actor.level);
  check('persist: the dormant menagerie passes through verbatim',
    (save.companions?.length ?? 0) === 1 && save.companions?.[0].defId === 'plains_wolf'
    && (save.throngClaimed?.length ?? 0) === 1);
  check('persist: the own ring rides the save', Array.isArray(save.deaths));
  const rebuilt = rebuildSavedMeta(save);
  check('persist: rebuildSavedMeta round-trips the guest save',
    !!rebuilt && rebuilt.meta.classDef.id === cls.id
    && rebuilt.meta.knownSkills.size === save.knownSkills.length);
}

// ------------------------------------------------ the account-seat XP law
{
  seedGlobalRandom(7110);
  const w = makeSimWorld('warrior', 7110);
  const cls = CLASSES.find(c => c.id !== w.meta.classDef.id) ?? CLASSES[0];
  const guest = w.addSeat('c1', cls, new NullInput());
  guest.couch = { pad: 1, side: 'right' };
  // Only the GUEST is alive to bank XP — the milestone must still stamp the
  // run ledger (one account on the couch), where a remote peer's never would.
  w.player.dead = true;
  w.grantXp(4000);
  w.player.dead = false;
  check('xp law: a guest crossing level 5 stamps the run ledger',
    guest.actor.level >= 5 && (w.ledger.reached_level_5 ?? 0) >= 1,
    `guest level ${guest.actor.level}`);
}

// ------------------------------------------- THE CARAVANNER (seat-scoped)
// The escort's prompt and dwell are per-SEAT and its travel is an INTENT: a
// couch guest can call the caravan for the party, and a co-op CLIENT sees the
// prompt and ASKS the host — which alone mints the route and loads the party.
{
  seedGlobalRandom(7111);
  const w = makeSimWorld('warrior', 7111);
  w.account.features.add(FEATURE.CARAVAN);
  const cls = CLASSES.find(c => c.id !== w.meta.classDef.id) ?? CLASSES[0];
  const guest = w.addSeat('c1', cls, new NullInput());
  guest.couch = { pad: 1, side: 'right' };

  // The Caravanner stands at the GUEST's elbow; the hero waits well away.
  const npc = w.createMonster('townsfolk_caravanner', 1, 'player');
  npc.pos = vec(900, 900);
  w.actors.push(npc);
  guest.actor.pos = vec(940, 920);
  w.player.pos = vec(120, 120);

  check('caravan: the prompt answers for a NON-LOCAL seat (the guest at the escort)',
    w.caravanPrompt(guest) !== null);
  check('caravan: it stays silent for the seat standing a zone away (seat-scoped)',
    w.caravanPrompt(w.localSeat) === null && w.caravanPrompt() === null);

  // THE ARRIVAL LATCH (town-growth T0): a teleported setup must arm
  // honestly — the dwell fires only after its disc is observed EMPTY once,
  // so step the guest out for a frame, then walk back in (the real
  // approach every player makes).
  guest.actor.pos = vec(400, 400);
  w.updateCaravan(0.05);
  guest.actor.pos = vec(940, 920);
  // The dwell: only the guest is at the escort, so the guest's linger fires it
  // — and the stamp records WHO asked (the arena is not town, so it's the
  // wilds lane: port home, no menu).
  for (let i = 0; i < 20 && !w.caravanReturnRequested; i++) w.updateCaravan(0.1);
  check('caravan: the guest\'s linger fires the dwell and STAMPS its seat',
    w.caravanReturnRequested && w.caravanDwellSeatId === 'c1', `seat ${w.caravanDwellSeatId}`);

  // ONE ASK PER APPROACH (the consumed latch — unchanged by the seat scope).
  w.caravanReturnRequested = false;
  for (let i = 0; i < 20; i++) w.updateCaravan(0.1);
  check('caravan: the consumed latch holds while the hand keeps standing there',
    !w.caravanReturnRequested);

  // Stepping away re-arms it: one tick with NOBODY at the escort, then the
  // hero walks up and the stamp follows the new asker.
  guest.actor.pos = vec(120, 140);
  w.updateCaravan(0.1);
  w.player.pos = vec(940, 880);
  for (let i = 0; i < 20 && !w.caravanReturnRequested; i++) w.updateCaravan(0.1);
  check('caravan: stepping away re-arms it — the hero\'s own linger stamps p0',
    w.caravanReturnRequested && w.caravanDwellSeatId === w.localSeat.id,
    `seat ${w.caravanDwellSeatId}`);

  // HOST AUTHORITY: with the client hook set, the shell must never mint or
  // load — but it still SEES the prompt, because it can act through the intent.
  const sent: MetaAction[] = [];
  w.clientActionHook = (a) => { sent.push(a); };
  const zoneBefore = w.zone.id;
  let refused = false;
  try { refused = w.startCaravan(1) === false; } catch { refused = false; }
  check('caravan: startCaravan REFUSES on a client shell (host-authoritative)',
    refused && w.zone.id === zoneBefore, `zone ${w.zone.id}`);
  check('caravan: the client still gets the prompt (it can act via the intent)',
    w.caravanPrompt() !== null);
  w.requestMeta({ t: 'caravanTo', band: 1 });
  check('caravan: the client\'s band pick SHIPS as an intent, loading nothing locally',
    sent.length === 1 && sent[0].t === 'caravanTo' && w.zone.id === zoneBefore,
    `sent ${sent.map(a => a.t).join(',') || 'nothing'}`);
  w.clientActionHook = undefined;
}

// SOLO INVARIANT for the same lane: no guests, no client, no change — the
// hero's own linger fires the classic dwell and the stamp is the hero's seat.
{
  seedGlobalRandom(7112);
  const w = makeSimWorld('warrior', 7112);
  w.account.features.add(FEATURE.CARAVAN);
  const npc = w.createMonster('townsfolk_caravanner', 1, 'player');
  npc.pos = vec(w.player.pos.x + 40, w.player.pos.y);
  w.actors.push(npc);
  check('caravan solo: the prompt answers with no seat argument at all',
    w.caravanPrompt() !== null);
  // THE ARRIVAL LATCH: arm with one observed-empty frame (the npc was
  // planted at the hero's elbow — a teleport, not an approach).
  const homeX = w.player.pos.x;
  w.player.pos = vec(w.player.pos.x - 600, w.player.pos.y);
  w.updateCaravan(0.05);
  w.player.pos = vec(homeX, w.player.pos.y);
  for (let i = 0; i < 20 && !w.caravanReturnRequested; i++) w.updateCaravan(0.1);
  check('caravan solo: the hero\'s linger fires and stamps p0 (byte-identical)',
    w.caravanReturnRequested && w.caravanDwellSeatId === 'p0' && !w.couchActive());
}

// ---------------------- THE CLAIM PIN (the Steam Deck deadlock, pinned dead)
// Real pads compete for the hero's unbound read by TIMESTAMP (freshest wins).
// Pre-fix, the joining pad's very first Ⓐ press made it the hero's own pad
// in the same frame — and the claim scan, excluding the hero's live pad,
// could then never see it: the claim was structurally impossible on real
// hardware. Timestamped fakes reproduce hardware; the pin kills the race.
{
  // The pad layer reads window.* — stand a minimal one up for node.
  const G = globalThis as unknown as { window?: unknown };
  G.window ??= globalThis;
  const W = G.window as { __fakePads?: (FakePad | null | undefined)[] };
  const TUNE: PadTuning = {
    deadzone: 0.18, stickCurve: 1.5, aimCurve: 1.5, triggerThreshold: 0.35,
    aimMinRadius: 70, aimMaxRadius: 460, pointerSpeed: 1100, swapSticks: false,
  };
  const zeros = (): number[] => Array.from({ length: 17 }, () => 0);
  const aDown = (): number[] => { const b = zeros(); b[0] = 1; return b; };
  const pads: (FakePad | null | undefined)[] = [];
  W.__fakePads = pads;

  // The stage: P1's pad lives at slot 0 (stick chatter = fresh timestamps);
  // the joiner sits idle at slot 1 with an older stamp.
  pads[0] = { axes: [0.6, 0, 0, 0], buttons: zeros(), timestamp: 1000, id: 'padA' };
  pads[1] = { axes: [0, 0, 0, 0], buttons: zeros(), timestamp: 400, id: 'padB' };
  const hero = new PadState(() => TUNE);
  hero.poll(10.0);
  check('claim pin: the roam adopts the freshest pad (hardware semantics now IN the rig)',
    hero.connected && hero.sourceIndex === 0);

  const session = new CouchClaimSession(hero);
  session.arm();
  check('claim pin: arming freezes the hero read at its live slot',
    session.armed && session.heroSlot === 0 && hero.padPin === 0);

  // THE DECK MOMENT: the joining pad presses Ⓐ — now the freshest device on
  // the machine. The pinned hero read must not adopt or edge it.
  pads[0] = { axes: [0, 0, 0, 0], buttons: zeros(), timestamp: 1000, id: 'padA' };
  pads[1] = { axes: [0, 0, 0, 0], buttons: aDown(), timestamp: 2000, id: 'padB' };
  hero.poll(10.1);
  check('claim pin: the pinned hero read never adopts the joining press',
    hero.sourceIndex === 0 && !hero.pressed.has('pad:a') && !hero.isDown('pad:a'));
  const hit = session.scan('a', new Set());
  check('claim pin: THE CLAIM LANDS on the freshest-timestamp joiner (the Deck deadlock)',
    hit === 1, `hit ${hit}`);
  check('claim pin: the claim lifts the pin (the claimed pad must drive the pick pointer)',
    hero.padPin === null && !session.armed);

  // The adoption frame: the roam takes the claimed pad MID-HOLD — the very
  // press that claimed must not re-edge into the hero read (a stray pointer
  // click would pick a class nobody chose).
  hero.poll(10.2);
  check('claim pin: post-claim the roam adopts the claimed pad for the pick phase',
    hero.sourceIndex === 1);
  check('claim pin: the claiming press is swallowed on adoption (held, never an edge)',
    hero.isDown('pad:a') && !hero.pressed.has('pad:a'));
  pads[1] = { axes: [0, 0, 0, 0], buttons: zeros(), timestamp: 2100, id: 'padB' };
  hero.poll(10.3); // release clears the swallow on a stable read
  pads[1] = { axes: [0, 0, 0, 0], buttons: aDown(), timestamp: 2200, id: 'padB' };
  hero.poll(10.4);
  check('claim pin: the NEXT deliberate press edges normally (the pick click flows)',
    hero.pressed.has('pad:a'));

  // A keyboard hero (no recent pad activity) pins to NOTHING — every pad is
  // a joiner, and the hero's pad read stays dead while the scan is armed.
  const kb = new PadState(() => TUNE);
  const kbSession = new CouchClaimSession(kb);
  kbSession.arm();
  check('claim pin: a keyboard hero pins to none',
    kbSession.armed && kbSession.heroSlot === null && kb.padPin === 'none');
  kb.poll(20.1);
  check('claim pin: the none-pinned read reads no pad at all',
    !kb.connected && kb.sourceIndex === null);
  pads[0] = { axes: [0, 0, 0, 0], buttons: aDown(), timestamp: 3000, id: 'padA' };
  check('claim pin: with none pinned EVERY pad is a claimer',
    kbSession.scan('a', new Set()) === 0);
  kbSession.release();

  // The fallback law older probes rely on: no timestamps anywhere → the
  // first connected slot wins the roam, exactly the classic rig read.
  pads.length = 0;
  pads[0] = { axes: [0, 0, 0, 0], buttons: zeros() };
  pads[1] = { axes: [0.9, 0, 0, 0], buttons: zeros() };
  const h2 = new PadState(() => TUNE);
  h2.poll(30.0);
  check('claim pin: timestamp-less fakes keep the classic first-slot roam',
    h2.sourceIndex === 0);

  // THE DEAD-CLAIM GUARD — the keyboard-and-one-controller household
  // (minPads dialed to 1 / ?couchpads=1): the hero was JUST playing on the
  // only pad; pinning it would leave NOTHING to claim, so the pin falls to
  // none and the sole pad itself may join (Ⓐ hands it to the guest, the
  // hero plays on keys).
  pads.length = 0;
  pads[0] = { axes: [0.5, 0, 0, 0], buttons: zeros(), timestamp: 100, id: 'onlyPad' };
  const solo = new PadState(() => TUNE);
  solo.poll(40.0); // live on the sole pad
  const soloSession = new CouchClaimSession(solo);
  soloSession.arm();
  check('dead-claim guard: the sole-pad household arms to none (never a dead claim)',
    soloSession.armed && soloSession.heroSlot === null && solo.padPin === 'none');
  pads[0] = { axes: [0, 0, 0, 0], buttons: aDown(), timestamp: 200, id: 'onlyPad' };
  check('dead-claim guard: the sole pad itself claims (the hero falls to keys)',
    soloSession.scan('a', new Set()) === 0);

  // With a FREE second pad standing, the live slot pins exactly as before.
  pads[0] = { axes: [0.5, 0, 0, 0], buttons: zeros(), timestamp: 300, id: 'onlyPad' };
  pads[1] = { axes: [0, 0, 0, 0], buttons: zeros(), timestamp: 50, id: 'padB' };
  const duo = new PadState(() => TUNE);
  duo.poll(41.0);
  const duoSession = new CouchClaimSession(duo);
  duoSession.arm();
  check('dead-claim guard: a free second pad keeps the classic pin',
    duoSession.heroSlot === 0 && duo.padPin === 0);
  duoSession.release();

  // A second pad that is CLAIMED by a seat does not avert the guard.
  pads[0] = { axes: [0.5, 0, 0, 0], buttons: zeros(), timestamp: 400, id: 'onlyPad' };
  const trio = new PadState(() => TUNE);
  trio.poll(42.0);
  const trioSession = new CouchClaimSession(trio);
  trioSession.arm(new Set([1]));
  check('dead-claim guard: a claimed second pad does not avert it',
    trioSession.heroSlot === null && trio.padPin === 'none');
  trioSession.release();
  delete W.__fakePads;
}

// -------------------------- THE IDENTITY RE-BIND (the Bluetooth sleep law)
// A claimed pad that vanishes may re-bind ONLY to a slot wearing the same
// device id that appeared AFTER the loss (the newcomer rule) — a standing
// pad, the hero's included, can never be stolen, even an identical twin.
{
  const W = (globalThis as unknown as { window: { __fakePads?: (FakePad | null | undefined)[] } }).window;
  const zeros = (): number[] => Array.from({ length: 17 }, () => 0);
  const pads: (FakePad | null | undefined)[] = [];
  W.__fakePads = pads;
  pads[0] = { axes: [0, 0, 0, 0], buttons: zeros(), id: 'padA' }; // the hero's, standing
  pads[1] = undefined; // the guest's claimed device just slept
  const lostSeen = new Set([0]); // the loss-frame census — the newcomer fence

  check('re-bind: nothing to adopt while only fenced strangers stand',
    findRebindSlot('padB', lostSeen, new Set()) === null);
  check('re-bind: a STANDING identical twin is never stolen (the newcomer rule)',
    findRebindSlot('padA', lostSeen, new Set()) === null);

  pads[2] = { axes: [0, 0, 0, 0], buttons: zeros(), id: 'padB' }; // the device returns
  check('re-bind: the returning identity re-binds at its newcomer slot',
    findRebindSlot('padB', lostSeen, new Set()) === 2);
  check('re-bind: a slot claimed by another seat is fenced',
    findRebindSlot('padB', lostSeen, new Set([2])) === null);
  check('re-bind: identity is the key — a stranger newcomer never matches',
    findRebindSlot('padC', lostSeen, new Set()) === null);
  check('re-bind: an unknown identity re-binds nowhere (parked, never a hijack)',
    findRebindSlot(null, lostSeen, new Set()) === null);
  delete W.__fakePads;
}

// ---------- STEAM DECK DOCKED + STEAM INPUT SHADOW TWINS + DRIFT IMMUNITY
{
  const W = (globalThis as unknown as { window: { __fakePads?: (FakePad | null | undefined)[] } }).window;
  const TUNE: PadTuning = {
    deadzone: 0.18, stickCurve: 1.5, aimCurve: 1.5, triggerThreshold: 0.35,
    aimMinRadius: 70, aimMaxRadius: 460, pointerSpeed: 1100, swapSticks: false,
  };
  const zeros = (): number[] => Array.from({ length: 17 }, () => 0);
  const btnMask = (...idxs: number[]): number[] => {
    const b = zeros();
    for (const idx of idxs) b[idx] = 1;
    return b;
  };
  const pads: (FakePad | null | undefined)[] = [];
  W.__fakePads = pads;

  // Slot 0: Steam Deck Built-in Neptune controller emitting sub-deadzone 0.03 drift
  pads[0] = {
    axes: [0.03, -0.02, 0.01, 0],
    buttons: zeros(),
    timestamp: 1000,
    id: 'Valve Software Steam Deck Controller (Vendor: 28de Product: 1205)',
    mapping: 'standard',
  };
  // Slot 1: P1 Xbox controller holding right movement + RT primary
  pads[1] = {
    axes: [0.85, 0, 0, 0],
    buttons: btnMask(7),
    timestamp: 1100,
    id: 'Microsoft X-Box One S pad (Vendor: 045e Product: 02ea)',
    mapping: 'standard',
  };
  // Slot 2: P2 DualSense raw evdev pad pressing Ⓐ
  pads[2] = {
    axes: [0, 0, 0, 0],
    buttons: btnMask(0),
    timestamp: 2000,
    id: 'Sony Interactive Entertainment Wireless Controller (Vendor: 054c Product: 0ce6)',
    mapping: 'standard',
  };
  // Slot 3: Steam Input virtual XInput shadow twin firing Ⓐ 15ms later (≤ 42ms window)
  pads[3] = {
    axes: [0, 0, 0, 0],
    buttons: btnMask(0),
    timestamp: 2015,
    id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)',
    mapping: 'standard',
  };
  // Slot 4: P3 8BitDo controller
  pads[4] = {
    axes: [0, -0.75, 0, 0],
    buttons: zeros(),
    timestamp: 1950,
    id: '8BitDo Ultimate Wireless (Vendor: 2dc8 Product: 3106)',
    mapping: 'standard',
  };

  const summary1 = detectedPadsSummary();
  const deckPad = summary1.find(p => p.index === 0);
  check('steam deck: built-in Neptune controller recognized',
    !!deckPad && deckPad.isSteamDeckBuiltIn);

  const shadowTwin = summary1.find(p => p.shadowOf !== null);
  const connected1 = connectedPadIndices();
  check('shadow twin: synchronized Steam Input virtual/raw duplicate quarantined',
    !!shadowTwin && shadowTwin.index === 2 && shadowTwin.shadowOf === 3 && connected1.length === 4,
    `connected=${JSON.stringify(connected1)}`);

  // Self-healing: sustained >130ms independent input on one device while the other rests unlinks them!
  pads[2] = { ...pads[2]!, buttons: zeros(), timestamp: 2100 };
  pads[3] = { ...pads[3]!, buttons: zeros(), timestamp: 2110 };
  detectedPadsSummary();
  pads[2] = { ...pads[2]!, buttons: btnMask(1), timestamp: 2200 }; // divergence starts at t=2200
  detectedPadsSummary();
  pads[2] = { ...pads[2]!, buttons: btnMask(1), timestamp: 2360 }; // sustained 160ms (>= 130ms) while slot 3 idle!
  const summaryHealed = detectedPadsSummary();
  check('shadow twin: independent input >130ms self-heals twin into a distinct controller',
    summaryHealed.every(p => p.shadowOf === null) && connectedPadIndices().length === 5);

  // Ignore/Enable slot toggle (e.g. muting built-in Deck pad if desired)
  setPadSlotIgnored(0, true);
  check('ignore slot: muting slot 0 removes it from connectedPadIndices',
    !connectedPadIndices().includes(0));
  setPadSlotIgnored(0, false);
  check('ignore slot: re-enabling slot 0 restores it',
    connectedPadIndices().includes(0));

  // Sub-deadzone drift immunity under LocalSeatRoster:
  // Lock P1 to Slot 1; advance Slot 0's timestamp with 0.04 drift noise while P1 holds steady at timestamp 1100!
  const settings = deserializeSettings({ schemaVersion: SETTINGS_SCHEMA_VERSION, keybinds: {} })!;
  const heroPad = new PadState(() => TUNE);
  const roster = new LocalSeatRoster(heroPad, () => settings);
  roster.setP1Pad(1, true);
  pads[0] = { ...pads[0]!, axes: [0.04, -0.03, 0, 0], timestamp: 9999 }; // fresh noisy Deck stamp!
  heroPad.poll(50.0);
  check('drift immunity: noisy idle Deck slot 0 never hijacks P1 or drops held movement/RT',
    heroPad.sourceIndex === 1 && heroPad.move.x > 0.7 && heroPad.isDown('pad:rt'));

  delete W.__fakePads;
}

// ---------- PC HYBRID (KB+M + 1 PAD AT SLOT 0) + 4P BERTHS + PER-SEAT PROFILES
{
  const W = (globalThis as unknown as { window: { __fakePads?: (FakePad | null | undefined)[] } }).window;
  const zeros = (): number[] => Array.from({ length: 17 }, () => 0);
  const btnMask = (...idxs: number[]): number[] => {
    const b = zeros();
    for (const idx of idxs) b[idx] = 1;
    return b;
  };
  const pads: (FakePad | null | undefined)[] = [];
  W.__fakePads = pads;

  check('pc hybrid: minPads ships as 1 out of the box (no URL flag required)',
    COUCH_CFG.join.minPads === 1 && couchMinPads() === 1);
  check('4p config: maxLocal ships as 4 and multi-player camera widens stretch floor',
    COUCH_CFG.join.maxLocal === 4 && couchCameraSpec(4).maxStretch < couchCameraSpec(2).maxStretch);

  // Sole controller at Slot 0 holding Ⓐ from the join press
  pads[0] = { axes: [0, 0, 0.8, 0], buttons: btnMask(0, 2), timestamp: 500, id: 'pad0' };
  pads[1] = { axes: [0.7, 0, 0, 0], buttons: btnMask(7), timestamp: 510, id: 'pad1' };
  pads[2] = { axes: [-0.7, 0, 0, 0], buttons: zeros(), timestamp: 520, id: 'pad2' };

  const settings = deserializeSettings({ schemaVersion: SETTINGS_SCHEMA_VERSION, keybinds: {} })!;
  // Customize P2 ('p2'): Southpaw (swapSticks), Invert Move, and Primary on Ⓧ ('pad:x')
  const p2Prof = ensureSeatProfile(settings, 'p2');
  p2Prof.pad = { swapSticks: true };
  p2Prof.invertMove = true;
  p2Prof.padBinds = { skillSlot0: 'pad:x' };

  // Round-trip settings serialization to prove seatProfiles persist cleanly
  const roundTripped = deserializeSettings(serializeSettings(settings))!;
  check('seat profiles: serialize/deserialize preserves per-seat binds and feel overrides',
    roundTripped.seatProfiles.p2?.pad?.swapSticks === true
    && roundTripped.seatProfiles.p2?.invertMove === true
    && roundTripped.seatProfiles.p2?.padBinds?.skillSlot0 === 'pad:x');

  const TUNE: PadTuning = {
    deadzone: 0.18, stickCurve: 1.5, aimCurve: 1.5, triggerThreshold: 0.35,
    aimMinRadius: 70, aimMaxRadius: 460, pointerSpeed: 1100, swapSticks: false,
  };
  const heroPad = new PadState(() => TUNE);
  const roster = new LocalSeatRoster<string>(heroPad, () => roundTripped);
  roster.setP1KeyboardMouse(true);
  heroPad.poll(60.0);
  check('pc hybrid: P1 locked to KB+M reads zero controller input even with active pads',
    !roster.p1UsesPad() && !heroPad.connected && heroPad.sourceIndex === null);

  seedGlobalRandom(42);
  const w = makeSimWorld(CLASSES[0].id, 1);

  const g2 = roster.mintGuestSeat({
    world: w, padIdx: 0, cls: CLASSES[1],
    suspended: () => false,
    makePointer: (_id, num, _gp, _t, berth) => `ptr${num}:${berth}`,
  })!;
  check('2p berths: P1=left, P2=right on sole controller at slot 0',
    roster.p1Berth() === 'left' && g2.seat.couch?.berth === 'right' && g2.seat.couch?.playerNum === 2);

  // Confirming Ⓐ hold was masked by consumeUntilRelease('pad:a') at mint!
  g2.guest.gpad.poll(60.1);
  check('release mask: confirming Ⓐ hold is suppressed until physical release',
    !g2.guest.gpad.isDown('pad:a') && !g2.guest.gpad.justPressed('pad:a'));
  // Meanwhile P2's custom Southpaw (axes[2]=0.8 -> move.x) + Invert (-0.8) + Primary on Ⓧ (btn 2) work!
  const p2Intent = g2.guest.source.poll(g2.seat.actor, w, 1 / 60)!;
  check('seat profiles: P2 Southpaw + InvertMove + custom Ⓧ primary bind drive P2 intent',
    p2Intent.dx < -0.5 && p2Intent.held[0] === true && p2Intent.edge[0] === true);

  // Release Ⓐ then press Ⓐ again -> edges cleanly!
  pads[0] = { axes: [0, 0, 0, 0], buttons: zeros(), timestamp: 600, id: 'pad0' };
  g2.guest.gpad.poll(60.2);
  pads[0] = { axes: [0, 0, 0, 0], buttons: btnMask(0), timestamp: 700, id: 'pad0' };
  g2.guest.gpad.poll(60.3);
  check('release mask: subsequent Ⓐ press after physical release edges normally',
    g2.guest.gpad.isDown('pad:a') && g2.guest.gpad.justPressed('pad:a'));

  // Add P3 and P4 -> verify 4-corner berth assignment!
  const g3 = roster.mintGuestSeat({
    world: w, padIdx: 1, cls: CLASSES[2],
    suspended: () => false,
    makePointer: (_id, num, _gp, _t, berth) => `ptr${num}:${berth}`,
  })!;
  check('3p berths: P1=bottom-left, P2=bottom-right, P3=top-left',
    roster.p1Berth() === 'bottom-left'
    && g2.seat.couch?.berth === 'bottom-right'
    && g3.seat.couch?.berth === 'top-left');

  // Verify P3 still uses default RT primary (not P2's custom Ⓧ)
  g3.guest.gpad.poll(60.3);
  const p3Intent = g3.guest.source.poll(g3.seat.actor, w, 1 / 60)!;
  check('seat profiles: P3 keeps default sticks & RT primary independently of P2',
    p3Intent.dx > 0.5 && p3Intent.held[0] === true);

  const g4 = roster.mintGuestSeat({
    world: w, padIdx: 2, cls: CLASSES[0],
    suspended: () => false,
    makePointer: (_id, num, _gp, _t, berth) => `ptr${num}:${berth}`,
  })!;
  check('4p berths: P4 claims top-right and world seats all 4 local players',
    g4.seat.couch?.berth === 'top-right' && w.couchHeroes().length === 4);

  // Drop P3 and P4 -> 2P berths restore to left/right!
  roster.removeGuest(g3.seat.id, w, () => {});
  roster.removeGuest(g4.seat.id, w, () => {});
  check('berth recompute: dropping back to 2 players restores left/right berths',
    roster.p1Berth() === 'left' && g2.seat.couch?.berth === 'right' && couchBerthFor(1, 2) === 'left');

  delete W.__fakePads;
}

// ---------- IMMORTAL-LANE GUEST CHOICES (VESSELS + NEW VESSEL + COMPANION)
{
  seedGlobalRandom(77);
  const w = makeSimWorld(CLASSES[0].id, 1);
  const acc = w.account;
  acc.features.add(FEATURE.IMMORTAL);
  acc.roster = [
    { charId: 'v_host', modeId: 'immortal', slot: 100, classId: CLASSES[0].id, name: 'HostVessel', level: 12, stage: 0, savedAt: 1 },
  ];

  // Case 1: Only 1 Immortal slot unlocked (occupied by P1) -> Session Companion fallback available!
  const choicesLockedSlot = resolveGuestChoices(acc, 'immortal', new Set(['v_host']));
  check('immortal choices: 1-slot account still offers Session Companion fallback',
    choicesLockedSlot.length > 0
    && choicesLockedSlot.every(c => c.pick.kind === 'class' && c.pick.companion === true));

  // Case 2: Unlock 2nd Immortal slot with no 2nd vessel sworn yet -> offers Swear New Vessel + Companion!
  acc.features.add(FEATURE.IMMORTAL_SLOT_2);
  const choicesFreeSlot = resolveGuestChoices(acc, 'immortal', new Set(['v_host']));
  check('immortal choices: free roster slot offers Swear New Vessel alongside Companion',
    choicesFreeSlot.some(c => c.pick.kind === 'newVessel')
    && choicesFreeSlot.some(c => c.pick.kind === 'class' && c.pick.companion === true));

  // Case 3: Unlock 3rd slot; add an unfallen vessel + a fallen vessel -> offers unfallen, excludes host & fallen!
  acc.features.add(FEATURE.IMMORTAL_SLOT_3);
  acc.roster.push(
    { charId: 'v_guest_ok', modeId: 'immortal', slot: 101, classId: CLASSES[1].id, name: 'ReadyVessel', level: 9, stage: 1, savedAt: 2 },
    { charId: 'v_fallen', modeId: 'immortal', slot: 102, classId: CLASSES[2].id, name: 'FallenVessel', level: 15, stage: 1, savedAt: 3, fallen: { fee: 120, at: 3, level: 15 } },
  );
  const choicesRoster = resolveGuestChoices(acc, 'immortal', new Set(['v_host']));
  const vesselKeys = choicesRoster.filter(c => c.pick.kind === 'vessel').map(c => c.key);
  check('immortal choices: lists unfallen unoccupied vessel and excludes host & fallen vessels',
    vesselKeys.length === 1 && vesselKeys[0] === 'vessel:v_guest_ok');
}

// ---------- PARTY TRANSIT & SEAMLESS-READY GATHER (SOLO + GUEST + SPLIT)
{
  seedGlobalRandom(91);
  const w = makeSimWorld(CLASSES[0].id, 1);
  const portalPos = { x: 200, y: 200 };

  // 1. Solo invariance
  const soloEval = evaluatePartyGather(w.seats, portalPos, 0.5);
  check('party transit solo: exact baseDwell with zero gather pips',
    soloEval.requiredSec === 0.5 && soloEval.gathered && soloEval.pips === undefined);

  // 2. Add couch guest P2
  const guest = w.addSeat('c1', CLASSES[1], new NullInput());
  guest.couch = { pad: 1, side: 'right', playerNum: 2, berth: 'right', profileKey: 'p2' };

  // Split party: P2 stands on portal (200,200), P1 is far away (700, 200) > gatherRadius (260)
  w.player.pos = vec(700, 200);
  guest.actor.pos = vec(200, 200);
  const splitEval = evaluatePartyGather(w.seats, portalPos, 0.5);
  check('party transit split: stretches dwell to splitDwellSec and flags 1 far + 1 near pip',
    splitEval.requiredSec === PARTY_TRANSIT_CFG.splitDwellSec
    && !splitEval.gathered
    && splitEval.pips?.length === 2
    && splitEval.pips[0].near === false
    && splitEval.pips[1].near === true);

  // Gathered party: P1 steps close (320, 200 -> dist 120 <= 260)
  w.player.pos = vec(320, 200);
  const gatheredEval = evaluatePartyGather(w.seats, portalPos, 0.5);
  check('party transit gathered: restores instant 0.5s baseDwell with all pips near',
    gatheredEval.requiredSec === 0.5
    && gatheredEval.gathered
    && gatheredEval.pips?.every(p => p.near) === true);

  // Live zone exit test: GUEST (P2) initiates portal travel while P1 stands outside the exit ring!
  const targetZoneId = Object.keys(w.zoneMap).find(id => id !== w.zone.id);
  if (targetZoneId) {
    w.zone.exits = [{ to: targetZoneId, side: 'e' }];
    w.exits = [{ pos: vec(200, 200), radius: 36, to: targetZoneId, label: 'East Road', defIndex: 0 }];
    w.objectiveDone = true;
    const startZone = w.zone.id;

    // Split: P1 at 700,200, P2 idle ON the exit at 200,200 — 0.8s must NOT yank P1 yet!
    w.player.pos = vec(700, 200);
    guest.actor.pos = vec(200, 200);
    for (let i = 0; i < 8; i++) w.update(0.1);
    const viewSplit = w.exitDwellView();
    check('party transit live: guest starts exit dwell ring with pips without premature yank',
      w.zone.id === startZone && !!viewSplit && (viewSplit.pips?.length ?? 0) === 2);

    // Now P1 walks near (within gatherRadius = 260, still outside exit radius = 36!) -> instant travel!
    w.player.pos = vec(300, 200);
    w.update(0.05);
    check('party transit live: guest-initiated portal transitions party immediately once P1 gathers',
      w.zone.id === targetZoneId, `zone=${w.zone.id}`);
  }
}

console.log(failed === 0 ? '\nALL PASS' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 2);
