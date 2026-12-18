// End-to-end headless Electron acceptance for 1–4P Local & Hybrid Co-op
// (Docked Steam Deck multi-pad + shadow-twin dedupe, PC Hybrid KB+M + 1 pad,
// 4-corner HUD non-overlap, and simultaneous docked per-player build panels).
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { startGameServer } = require('../launcher/server.cjs');
const { makeTempDir } = require('../scripts/temp-dir.cjs');

const scratch = makeTempDir('hollow-coop-local-');
const reports = path.join(__dirname, 'reports');
fs.mkdirSync(reports, { recursive: true });
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

app.whenReady().then(async () => {
  const server = await startGameServer({
    root: path.resolve(__dirname, '..', process.env.HOLLOW_WAKE_QA_DIST || 'dist'),
    savesDir: path.join(scratch, 'saves'),
  });
  // Steam Deck native 1280x800 viewport
  const win = new BrowserWindow({
    show: false,
    width: 1280,
    height: 800,
    webPreferences: { offscreen: true, backgroundThrottling: false },
  });
  const report = { checks: [], errors: [] };
  win.webContents.on('console-message', e => {
    if (e.level === 'error') report.errors.push(e.message);
  });
  const run = (fn, ...args) =>
    win.webContents.executeJavaScript('(' + fn + ')(' + args.map(v => JSON.stringify(v)).join(',') + ')');

  const timer = setTimeout(() => {
    console.error('TIMEOUT in coop-local-ui.cjs');
    app.exit(1);
  }, 120000);

  try {
    await win.loadURL(server.url);
    await run(async () => {
      for (let i = 0; !window.__game && i < 200; i++) await new Promise(r => setTimeout(r, 100));
      if (!window.__game) throw new Error('Game failed to boot');
      await __game.hydrated();
      // Mark prologue already completed so launches enter gameplay directly
      __game.account().ledger.scene_prologue = 1;
      __game.hold(true);
    });

    // -----------------------------------------------------------------------
    // 1. DOCKED STEAM DECK TOPOLOGY + FRONT SCREEN CO-OP HUB 3-PLAYER LAUNCH
    // -----------------------------------------------------------------------
    const deckHub = await run(() => {
      const zeros = () => Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
      const mkPad = (index, id, axes = [0, 0, 0, 0], pressed = [], ts = 1000) => {
        const buttons = zeros();
        for (const b of pressed) buttons[b] = { pressed: true, value: 1 };
        return { index, id, connected: true, mapping: 'standard', axes, buttons, timestamp: ts };
      };

      window.__hwPads = [
        // Slot 0: Steam Deck built-in Neptune pad with sub-deadzone drift
        mkPad(0, 'Valve Software Steam Deck Controller (28de-1205)', [0.03, -0.02, 0, 0], [], 1000),
        // Slot 1: P1 Xbox Wireless
        mkPad(1, 'Microsoft X-Box One pad (045e-02ea)', [0, 0, 0, 0], [], 1100),
        // Slot 2: P2 DualSense raw evdev
        mkPad(2, 'Sony Interactive Entertainment Wireless Controller (054c-0ce6)', [0, 0, 0, 0], [], 1200),
        // Slot 3: Steam Input virtual XInput twin of Slot 2
        mkPad(3, 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', [0, 0, 0, 0], [], 1205),
        // Slot 4: P3 8BitDo pad
        mkPad(4, '8BitDo Ultimate Wireless (2dc8-3106)', [0, 0, 0, 0], [], 1210),
      ];
      Object.defineProperty(navigator, 'getGamepads', {
        configurable: true,
        value: () => window.__hwPads,
      });

      __game.step(2);
      __game.openLobby();
      __game.step(2);

      // Synchronized Ⓐ press on Slot 2 + Slot 3 (Steam Input twin pair!) -> claims Player 2 once!
      window.__hwPads[2].buttons[0] = { pressed: true, value: 1 };
      window.__hwPads[2].timestamp = 2000;
      window.__hwPads[3].buttons[0] = { pressed: true, value: 1 };
      window.__hwPads[3].timestamp = 2010;
      __game.step(2);
      window.__hwPads[2].buttons[0] = { pressed: false, value: 0 };
      window.__hwPads[3].buttons[0] = { pressed: false, value: 0 };
      __game.step(2);

      // Lock P1 to Pad #2 (Slot 1) via button click
      const p1PadBtn = document.querySelector('button[data-p1-pad="1"]');
      if (p1PadBtn) p1PadBtn.click();
      __game.step(1);

      // Slot 4 presses Ⓐ -> claims Player 3!
      window.__hwPads[4].buttons[0] = { pressed: true, value: 1 };
      window.__hwPads[4].timestamp = 2200;
      __game.step(2);
      window.__hwPads[4].buttons[0] = { pressed: false, value: 0 };
      __game.step(2);

      // Player 3 cycles class choice via D-Pad Right (button 15)
      window.__hwPads[4].buttons[15] = { pressed: true, value: 1 };
      window.__hwPads[4].timestamp = 2300;
      __game.step(2);
      window.__hwPads[4].buttons[15] = { pressed: false, value: 0 };
      __game.step(2);

      // Select first "New Run:" choice for P1 so launch enters a fresh Mortal run immediately
      const roster = __game.coopRoster();
      return {
        open: __game.coopSetup().open,
        p1Mode: roster.p1Mode,
        p1PadIdx: roster.p1PadIdx,
        stagedCount: roster.stagedGuests.length,
        stagedNums: roster.stagedGuests.map(g => g.playerNum),
      };
    });

    assert.equal(deckHub.open, true, 'Front Screen Co-op Hub opened');
    assert.equal(deckHub.p1Mode, 'pad', 'P1 locked to external controller');
    assert.equal(deckHub.p1PadIdx, 1, 'P1 bound to Slot 1');
    assert.equal(deckHub.stagedCount, 2, 'Synchronized shadow twin claimed only 1 guest seat + 8BitDo claimed P3');
    assert.deepEqual(deckHub.stagedNums, [2, 3]);
    report.checks.push('Docked Steam Deck 3-player staging with shadow-twin deduplication');

    // Launch directly with the staged party via devStartRun/startGame flow
    const inRun3P = await run(() => {
      __game.coopSetup().close();
      // Re-stage the 2 guests and start the run synchronously
      const roster = __game.coopRoster();
      roster.setP1Pad(1, true);
      roster.stagedGuests = [
        { playerNum: 2, padIdx: 3, padId: window.__hwPads[3].id, pick: { kind: 'class', classId: 'magician' } },
        { playerNum: 3, padIdx: 4, padId: window.__hwPads[4].id, pick: { kind: 'class', classId: 'rogue' } },
      ];
      __game.devStartRun('warrior');
      __game.ui.hideAll();

      // Advance noisy Deck slot 0 timestamp while P1 moves right on Slot 1!
      window.__hwPads[0].axes = [0.04, -0.03, 0, 0];
      window.__hwPads[0].timestamp = 99999;
      window.__hwPads[1].axes = [0.9, 0, 0, 0];
      window.__hwPads[1].timestamp = 3000;
      window.__hwPads[3].axes = [-0.9, 0, 0, 0];
      window.__hwPads[3].timestamp = 3005;
      window.__hwPads[4].axes = [0, -0.9, 0, 0];
      window.__hwPads[4].timestamp = 3010;

      const p1Start = { ...__game.world().seats[0].actor.pos };
      const p2Start = { ...__game.world().seats[1].actor.pos };
      const p3Start = { ...__game.world().seats[2].actor.pos };
      __game.step(12);
      const w = __game.world();
      const rects = __game.renderer.hudClusterRects.map(r => ({ ...r }));
      return {
        seats: w.seats.length,
        couchHeroes: w.couchHeroes().length,
        p1Dx: w.seats[0].actor.pos.x - p1Start.x,
        p2Dx: w.seats[1].actor.pos.x - p2Start.x,
        p3Dy: w.seats[2].actor.pos.y - p3Start.y,
        hudRects: rects,
      };
    });

    assert.equal(inRun3P.seats, 3, 'All 3 local seats spawned into the run');
    assert.equal(inRun3P.couchHeroes, 3, 'couchHeroes frames all 3 local actors');
    assert(inRun3P.p1Dx > 5, `P1 moved right without drift hijack (${inRun3P.p1Dx})`);
    assert(inRun3P.p2Dx < -5, `P2 moved left simultaneously (${inRun3P.p2Dx})`);
    assert(inRun3P.p3Dy < -5, `P3 moved up simultaneously (${inRun3P.p3Dy})`);
    assert.equal(inRun3P.hudRects.length, 3, '3 distinct HUD clusters drawn');
    for (let i = 0; i < inRun3P.hudRects.length; i++) {
      for (let j = i + 1; j < inRun3P.hudRects.length; j++) {
        const a = inRun3P.hudRects[i], b = inRun3P.hudRects[j];
        const overlap = !(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
        assert.equal(overlap, false, `HUD clusters ${i} and ${j} must not overlap on 1280x800`);
      }
    }
    report.checks.push('Simultaneous 3-controller movement, drift immunity, and non-overlapping 1280x800 HUD');

    // -----------------------------------------------------------------------
    // 2. SIMULTANEOUS DOCKED PER-PLAYER PANELS + 4TH PLAYER HOT DROP-IN
    // -----------------------------------------------------------------------
    const panelsResult = await run(() => {
      // Clear movement sticks
      for (const p of window.__hwPads) if (p) p.axes = [0, 0, 0, 0];
      __game.step(2);

      const w = __game.world();
      const cp = __game.couchPanels();
      const s1 = w.seats[0].id, s2 = w.seats[1].id, s3 = w.seats[2].id;

      // Open Bag for P1, Passives for P2, Stats for P3 AT THE SAME TIME!
      cp.toggle(s1, 'bag');
      cp.toggle(s2, 'passives');
      cp.toggle(s3, 'stats');
      __game.step(2);

      const domPanels = Array.from(document.querySelectorAll('.couch-dock-panel')).map(el => ({
        seat: el.getAttribute('data-couch-seat'),
        berth: el.getAttribute('data-berth'),
        rect: el.getBoundingClientRect().toJSON(),
      }));

      // P2 presses RB (button 5) to step tab from 'passives' -> 'stats' without affecting P1 or P3!
      window.__hwPads[3].buttons[5] = { pressed: true, value: 1 };
      window.__hwPads[3].timestamp = 4000;
      __game.step(2);
      window.__hwPads[3].buttons[5] = { pressed: false, value: 0 };
      __game.step(2);
      const p2TabAfterRb = cp.openTab(s2);
      const p1TabUnchanged = cp.openTab(s1);
      const p3TabUnchanged = cp.openTab(s3);

      // P2 presses Ⓑ (button 1) -> PadPointer cancel closes ONLY P2's panel!
      window.__hwPads[3].buttons[1] = { pressed: true, value: 1 };
      window.__hwPads[3].timestamp = 4100;
      __game.step(2);
      window.__hwPads[3].buttons[1] = { pressed: false, value: 0 };
      __game.step(2);

      return {
        domPanels,
        p2TabAfterRb,
        p1TabUnchanged,
        p3TabUnchanged,
        p1StillOpen: cp.isOpen(s1),
        p2Closed: !cp.isOpen(s2),
        p3StillOpen: cp.isOpen(s3),
      };
    });

    assert.equal(panelsResult.domPanels.length, 3, 'All 3 players opened docked panels simultaneously');
    for (let i = 0; i < panelsResult.domPanels.length; i++) {
      for (let j = i + 1; j < panelsResult.domPanels.length; j++) {
        const a = panelsResult.domPanels[i].rect, b = panelsResult.domPanels[j].rect;
        const overlap = !(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1);
        assert.equal(overlap, false, `Docked panels ${panelsResult.domPanels[i].berth} & ${panelsResult.domPanels[j].berth} must not overlap`);
      }
    }
    assert.equal(panelsResult.p2TabAfterRb, 'stats', 'P2 RB stepped P2 tab to stats');
    assert.equal(panelsResult.p1TabUnchanged, 'bag', 'P1 tab remained bag');
    assert.equal(panelsResult.p3TabUnchanged, 'stats', 'P3 tab remained stats');
    assert.equal(panelsResult.p2Closed, true, 'P2 Ⓑ closed P2 panel');
    assert.equal(panelsResult.p1StillOpen && panelsResult.p3StillOpen, true, 'P1 and P3 panels stayed open');
    report.checks.push('Simultaneous docked per-player panels, RB tab cycling, and independent Ⓑ close');

    // Two players can search without sharing document focus or a text buffer.
    await run(() => {
      const [p1, p2] = __game.world().seats;
      const cp = __game.couchPanels();
      cp.toggle(p2.id, 'bag');
      __game.step(2);
      const dock = seat => document.querySelector(`.couch-dock-panel[data-couch-seat="${seat.id}"]`);
      const host = dock(p1), guest = dock(p2);
      const pad = window.__hwPads[3], pointer = __game.coopRoster().guests.get(p2.id).pointer;
      const press = (i, device = pad) => {
        for (const pressed of [true, false]) {
          device.buttons[i] = { pressed, value: Number(pressed) };
          device.timestamp += 20;
          __game.step(2);
        }
      };
      const click = selector => {
        const el = guest.querySelector(selector);
        const r = el.getBoundingClientRect(), x = r.left + r.width/2, y = r.top + r.height/2;
        if (!el.contains(document.elementFromPoint(x, y))) throw Error('Guest control obscured: ' + selector);
        pointer.place(x, y);
        press(0);
      };
      host.querySelector('.bag-find-toggle').click();
      const input = host.querySelector('.bag-search input');
      input.value = 'cold';
      input.dispatchEvent(new Event('input'));
      click('.bag-find-toggle');
      click('.bag-search input');
      click('[data-key=f]');
      const bar = guest.querySelector('.bag-search');
      if (bar.querySelector('input').value !== 'f' || bar.id === host.querySelector('.bag-search').id)
        throw Error('Guest search failed');
      press(1);
      if (!bar.querySelector('.bag-find-keys').hidden || bar.hidden) throw Error('Guest Cancel did not dismiss keys');
      press(1);
      if (!bar.hidden || !cp.isOpen(p2.id) || input.value !== 'cold' || host.querySelector('.bag-search').hidden)
        throw Error('Guest Cancel should fold only the guest search');
      guest.querySelector('.bag-find-toggle').click();
      press(1, window.__hwPads[1]);
      if (!host.querySelector('.bag-search').hidden || bar.hidden || bar.querySelector('input').value !== 'f')
        throw Error('Host Cancel affected guest keyboard focus');
    });
    report.checks.push('Independent controller search, typing and cancel in two open bags');

    // Hot drop-in 4th player via In-Run Party Manager!
    const fourPlayer = await run(() => {
      __game.couchPanels().closeAll();
      // Plug in a 4th external controller at Slot 5
      const zeros = () => Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
      window.__hwPads[5] = {
        index: 5,
        id: 'Wireless Pro Controller (057e-2009)',
        connected: true,
        mapping: 'standard',
        axes: [0, 0, 0, 0],
        buttons: zeros(),
        timestamp: 5000,
      };
      __game.ui.onCouchJoin();
      __game.step(2);
      // Slot 5 presses Ⓐ once to claim Player 4, then Ⓐ again to Join Run!
      window.__hwPads[5].buttons[0] = { pressed: true, value: 1 };
      window.__hwPads[5].timestamp = 5100;
      __game.step(2);
      window.__hwPads[5].buttons[0] = { pressed: false, value: 0 };
      __game.step(2);
      window.__hwPads[5].buttons[0] = { pressed: true, value: 1 };
      window.__hwPads[5].timestamp = 5200;
      __game.step(2);
      window.__hwPads[5].buttons[0] = { pressed: false, value: 0 };
      __game.step(4);

      const w = __game.world();
      return {
        seats: w.seats.length,
        berths: w.couchSeats().map(s => s.couch.berth),
        hudClusters: __game.renderer.hudClusterRects.length,
      };
    });

    assert.equal(fourPlayer.seats, 4, '4th player hot-dropped into the live run');
    assert.deepEqual(fourPlayer.berths, ['bottom-right', 'top-left', 'top-right']);
    assert.equal(fourPlayer.hudClusters, 4, 'All 4 corner HUD clusters rendered');
    report.checks.push('4th player hot drop-in via controller Ⓐ press and 4-corner HUD');

    // -----------------------------------------------------------------------
    // 3. PC HYBRID TOPOLOGY (P1 ON KB+M + P2 ON SOLE CONTROLLER AT SLOT 0)
    // -----------------------------------------------------------------------
    const pcHybrid = await run(() => {
      const zeros = () => Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
      window.__hwPads = [{
        index: 0,
        id: 'Xbox Wireless Controller (045e-0b13)',
        connected: true,
        mapping: 'standard',
        axes: [0, 0, 0, 0],
        buttons: zeros(),
        timestamp: 6000,
      }];
      const roster = __game.coopRoster();
      roster.resetSession(p => p.dispose(), false);
      roster.setP1KeyboardMouse(true);
      roster.stagedGuests = [
        { playerNum: 2, padIdx: 0, padId: window.__hwPads[0].id, pick: { kind: 'class', classId: 'rogue' } },
      ];
      __game.devStartRun('warrior');
      __game.ui.hideAll();

      // P2 moves via sole controller Slot 0 while P1 sits stationary on KB+M!
      window.__hwPads[0].axes = [0.88, 0, 0, 0];
      window.__hwPads[0].timestamp = 6100;
      const p1X0 = __game.world().seats[0].actor.pos.x;
      const p2X0 = __game.world().seats[1].actor.pos.x;
      __game.step(10);
      return {
        p1Mode: __game.renderer.p1DeviceMode,
        p1Moved: Math.abs(__game.world().seats[0].actor.pos.x - p1X0),
        p2Moved: __game.world().seats[1].actor.pos.x - p2X0,
      };
    });

    assert.equal(pcHybrid.p1Mode, 'kbm', 'Renderer reports P1 in KB+M mode');
    assert(pcHybrid.p1Moved < 0.01, 'P1 did not move from controller Slot 0 input');
    assert(pcHybrid.p2Moved > 5, `P2 moved cleanly on sole controller Slot 0 (${pcHybrid.p2Moved})`);
    report.checks.push('PC Hybrid KB+M + sole controller at Slot 0 with zero input cross-talk');

    // -----------------------------------------------------------------------
    // 3b. GUEST PAD endFrame() STALE-EDGE IMMUNITY + LIVE HYBRID WEBRTC CO-OP
    // -----------------------------------------------------------------------
    const staleEdgeRes = await run(() => {
      const w = __game.world();
      const p2Seat = w.seats[1];
      const g2 = [...__game.coopRoster().guests.values()][0];
      window.__hwPads[0].axes = [0, 0, 0, 0];
      // Down P2 and press an unconsumed button on P2's pad; verify endFrame() clears pressed!
      p2Seat.actor.downed = true;
      window.__hwPads[0].buttons[2] = { pressed: true, value: 1 }; // Ⓧ
      window.__hwPads[0].timestamp = 6200;
      __game.step(1);
      const sizeAfterDownFrame = g2.gpad.pressed.size;
      window.__hwPads[0].buttons[2] = { pressed: false, value: 0 };
      window.__hwPads[0].timestamp = 6220;
      __game.step(1);
      p2Seat.actor.downed = false;
      __game.step(1);
      return { sizeAfterDownFrame, sizeAfterRevive: g2.gpad.pressed.size };
    });
    assert.equal(staleEdgeRes.sizeAfterDownFrame, 0, 'Guest PadState clears unconsumed pressed edges at endFrame()');
    assert.equal(staleEdgeRes.sizeAfterRevive, 0, 'Reviving guest fires zero stale button edges');
    report.checks.push('Guest controller endFrame() clears unconsumed edges with zero phantom presses on revive');

    // Real two-window WebRTC Online + Local Couch Hybrid Co-op test!
    const clientWin = new BrowserWindow({
      show: false,
      width: 1280,
      height: 800,
      webPreferences: { offscreen: true, backgroundThrottling: false },
    });
    clientWin.webContents.on('console-message', e => {
      if (e.level === 'error') report.errors.push('client: ' + e.message);
    });
    const runClient = (fn, ...args) =>
      clientWin.webContents.executeJavaScript('(' + fn + ')(' + args.map(v => JSON.stringify(v)).join(',') + ')');
    await clientWin.loadURL(server.url);
    await runClient(async () => { await __game.hydrated(); });

    // Host opens Co-op Party in-run -> switches to Host Online -> opens current 2P couch run to online friends!
    const inviteCode = await run(async () => {
      __game.ui.onCouchJoin();
      const hostTab = Array.from(document.querySelectorAll('.coop-hub-nav button')).find(b => b.textContent === 'Host Online');
      hostTab.click();
      const openBtn = Array.from(document.querySelectorAll('.coop-hub-panel button')).find(b => b.textContent.includes('Open Current Run'));
      openBtn.click();
      // Wait for WebRTC offer + ICE gathering
      for (let i = 0; i < 140; i++) {
        const ta = document.querySelector('.coop-hub-panel textarea');
        if (ta && ta.value && ta.value.length > 40) {
          const val = ta.value;
          // Close the modal and reopen it to verify activeHostSession persists!
          __game.coopSetup().close();
          __game.ui.onCouchJoin();
          const hostTab2 = Array.from(document.querySelectorAll('.coop-hub-nav button')).find(b => b.textContent === 'Host Online');
          hostTab2.click();
          const persistedTa = document.querySelector('.coop-hub-panel textarea');
          return persistedTa && persistedTa.value === val ? val : '';
        }
        await new Promise(r => setTimeout(r, 50));
      }
      return '';
    });
    assert(inviteCode.length > 40, 'Host minted and persisted live WebRTC invite code across modal close/reopen');

    // Client pastes invite code in 'Join a Game' and generates WebRTC response code!
    const answerCode = await runClient(async (offer) => {
      __game.openLobby();
      const joinTab = Array.from(document.querySelectorAll('.coop-hub-nav button')).find(b => b.textContent === 'Join a Game');
      joinTab.click();
      const offerBox = document.querySelector('.coop-hub-panel textarea');
      offerBox.value = offer;
      const genBtn = Array.from(document.querySelectorAll('.coop-hub-panel button')).find(b => b.textContent === 'Generate Response');
      genBtn.click();
      for (let i = 0; i < 140; i++) {
        const boxes = document.querySelectorAll('.coop-hub-panel textarea');
        if (boxes.length >= 2 && boxes[1].value && boxes[1].value.length > 40) {
          return boxes[1].value;
        }
        await new Promise(r => setTimeout(r, 50));
      }
      return '';
    }, inviteCode);
    assert(answerCode.length > 40, 'Online client generated WebRTC response code');

    // Host pastes client's response code and clicks Connect Friend!
    await run(async (ans) => {
      const boxes = document.querySelectorAll('.coop-hub-panel textarea');
      boxes[1].value = ans;
      const connBtn = Array.from(document.querySelectorAll('.coop-hub-panel button')).find(b => b.textContent === 'Connect Friend');
      connBtn.click();
    }, answerCode);

    // Pump both host and client frames while DataChannel completes handshake and replicates all 3 heroes!
    let hybridSynced = null;
    for (let attempt = 0; attempt < 80; attempt++) {
      await pause(40);
      await run(() => {
        if (__game.coopSetup().open) __game.coopSetup().close();
        __game.step(2);
      });
      const clientState = await runClient(() => {
        __game.step(2);
        const w = __game.world();
        return {
          isHost: __game.net().isHost,
          clientSeatId: w.clientSeatId,
          partyCount: w.party.members.length,
          partySeats: w.party.members.map(m => m.seat).sort(),
        };
      });
      if (!clientState.isHost && clientState.partyCount === 3) {
        hybridSynced = clientState;
        break;
      }
    }
    assert(hybridSynced, 'WebRTC client connected and received hybrid 3-player party (Host p0 + Couch Guest + Online Client p1)');
    assert(
      hybridSynced.partySeats.includes('p0')
        && hybridSynced.partySeats.includes('p1')
        && hybridSynced.partySeats.some(s => s.startsWith('c')),
      `All 3 hybrid seats replicated over WebRTC (${hybridSynced.partySeats.join(',')})`,
    );

    // Verify online client keyboard movement reaches host over WebRTC DataChannel!
    const hostP1Before = await run(() => {
      const s = __game.world().seats.find(x => x.id === 'p1');
      return s ? s.actor.pos.x : 0;
    });
    await runClient(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', code: 'KeyD', bubbles: true }));
    });
    for (let i = 0; i < 12; i++) {
      await runClient(() => __game.step(2));
      await pause(20);
      await run(() => __game.step(2));
    }
    await runClient(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { key: 'd', code: 'KeyD', bubbles: true }));
    });
    const hostP1After = await run(() => {
      const s = __game.world().seats.find(x => x.id === 'p1');
      return s ? s.actor.pos.x : 0;
    });
    assert(hostP1After - hostP1Before > 4, `Online WebRTC peer moved on host simulation (${hostP1After - hostP1Before} wu)`);
    clientWin.destroy();
    report.checks.push('Real two-window WebRTC + Local Couch hybrid 3-player handshake, replication, and live remote input');

    // -----------------------------------------------------------------------
    // 4. FRONT SCREEN CO-OP HUB RESPONSIVE FIT (5 VIEWPORTS × UI SCALES)
    //    Matches front-screen-ui.cjs contract down to 320x568 @ --ui-scale: 2!
    // -----------------------------------------------------------------------
    await run(() => {
      __game.leaveCoop();
      window.__frontDialogFits = panel => {
        const r = panel.getBoundingClientRect();
        return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1
          && panel.scrollWidth <= panel.clientWidth + 1
          && Array.from(panel.querySelectorAll('button:not(:disabled), textarea')).every(control => {
            control.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            const b = control.getBoundingClientRect();
            return b.width > 0 && b.top >= 0 && b.bottom <= innerHeight + 1 && b.left >= 0 && b.right <= innerWidth + 1
              && control.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
          });
      };
      window.__frontLobbyPanel = () => Array.from(document.querySelectorAll('h2')).find(el => el.textContent === 'Co-op (Beta)').parentElement;
    });
    for (const [vw, vh, scale] of [[1600, 1000, 1], [1280, 720, 2], [390, 844, 1], [390, 844, 2], [320, 568, 2]]) {
      win.setContentSize(vw, vh);
      await pause(80);
      await run(s => document.documentElement.style.setProperty('--ui-scale', String(s)), scale);
      await run(() => __game.openLobby());
      assert(await run(() => __frontDialogFits(__frontLobbyPanel())), `Co-op Hub fits ${vw}x${vh} @ scale ${scale}`);
      await run(() => Array.from(__frontLobbyPanel().querySelectorAll('button')).find(b => b.textContent === 'Join a Game').click());
      assert(await run(() => __frontDialogFits(__frontLobbyPanel())), `Co-op Join a Game invite form fits ${vw}x${vh} @ scale ${scale}`);
      await run(() => __frontLobbyPanel().querySelector('textarea').focus());
      win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
      win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
      await pause(80);
      assert(await run(() => !document.querySelector('.interface-dialog textarea')), `Escape dismissed Co-op Hub at ${vw}x${vh}`);
    }
    report.checks.push('Co-op Hub + Join a Game invite form fit and remain reachable across all 5 viewport/scale combinations');

    assert.equal(report.errors.length, 0, 'Zero console errors: ' + report.errors.join('; '));
    fs.writeFileSync(path.join(reports, 'coop-local-ui.json'), JSON.stringify(report, null, 2));
    console.log('COOP LOCAL UI PASS:', report.checks.length, 'checks');
    clearTimeout(timer);
    server.server.close();
    app.exit(0);
  } catch (err) {
    console.error('COOP LOCAL UI FAILED after checks:', report.checks, 'console errors:', report.errors, err);
    clearTimeout(timer);
    try { server.server.close(); } catch {}
    app.exit(1);
  }
});
