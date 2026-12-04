// Exercise the actual mouse, HUD hit areas, and cast input against a built client.
const assert = require('node:assert/strict');
const path = require('node:path');
const { app, BrowserWindow } = require('electron');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const { startGameServer } = require('../launcher/server.cjs');

const scratch = makeTempDir('hollow-hotbar-tooltip-');
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  let server, win;
  const timeout = setTimeout(() => app.exit(1), 120000);
  try {
    server = await startGameServer({ root: path.resolve(process.argv[2] || 'dist'), savesDir: path.join(scratch, 'saves') });
    win = new BrowserWindow({ show: false, width: 960, height: 640, useContentSize: true,
      webPreferences: { offscreen: true, backgroundThrottling: false } });
    await win.loadURL(server.url);
    const page = win.webContents;
    const js = expr => page.executeJavaScript(expr);
    const send = async (event, delivered) => {
      await js(`window.delivered = new Promise(r => window.addEventListener('${delivered}', () => r(true), { once: true, capture: true })); void 0`);
      page.sendInputEvent(event);
      await js('window.delivered');
    };
    const move = pos => send({ type: 'mouseMove', ...pos }, 'pointermove');
    const step = (n = 1) => js(`__game.step(${n}, 20)`);
    await js('__game.hydrated().then(() => { __game.hold(true); __game.ui.hideAll(); })');
    assert.equal(await js('!!__game.world().localSeat'), false, 'cold title world has no player');
    const coldPoint = { x: 12, y: 12 };
    assert.equal(await js('document.elementFromPoint(12, 12)?.id'), 'game', 'expose the pre-run canvas');
    await move(coldPoint); await step(55);
    assert.equal(await js("document.getElementById('hotbar-tooltip').classList.contains('hidden')"), true);
    await js(`(() => {
      __game.account().ledger.prologue_lived = 1;
      __game.devStartRun('magician'); __game.ui.hideAll();
      __game.devGrantSkill('firebolt', 3, 3);
      __game.devGrantSkill('frostbolt', 2, 4);
      __game.world().player.skills[5] = null;
      __game.settings().renderScale = 0.7;
      __game.step(3);
      const world = __game.world(), apply = world.applyInputs.bind(world);
      for (const flag of ['unlock_all_gems', 'vendor_gems', 'brandt_sell_supports']) world.account.features.add(flag);
      const splitting = world.supportDropPool(100).find(s => s.id === 'splitting');
      world.player.skills[4].sockets[0] = { def: splitting, level: 1 };
      window.testSupport = splitting;
      world.applyInputs = (inputs, dt) => { window.lastIntent = inputs.get(world.localSeat.id); return apply(inputs, dt); };
      window.testCard = document.getElementById('hotbar-tooltip');
    })()`);
    const center = slot => js(`(() => {
      const r = __game.renderer.hudSlotRects.find(r => r.seatId === __game.world().localSeat.id && r.slot === ${slot});
      return { x: Math.round(r.x + r.w/2), y: Math.round(r.y + r.h/2) };
    })()`);
    const visible = () => js("!testCard.classList.contains('hidden')");
    const first = await center(3), second = await center(4);
    await move(first); await step(39);
    assert.equal(await visible(), false, 'passing over a slot stays quiet');
    await move(second); await step(30);
    assert.equal(await visible(), false, 'moving to the next skill starts its own dwell');
    await move({ x: second.x + 4, y: second.y - 2 }); await step(20);
    assert.equal(await visible(), false, 'the hotbar stays quiet at 980 ms');
    await move({ x: second.x - 3, y: second.y + 5 }); await step();
    assert.equal(await visible(), true, 'movement within one icon preserves the full second of dwell');
    assert.match(await js('testCard.innerText'), /Frostbolt.*Lv 2/i);
    assert.ok(await js('testCard.innerText.includes(__game.world().player.skills[4].def.description)'));
    assert.match(await js('testCard.innerText'), /damage/i);
    assert.ok(await js('testCard.innerText.includes(testSupport.name) && testCard.innerText.includes("Lv 1") && testCard.innerText.includes(testSupport.description)'),
      'compact Art hover compiles the linked inscription name, level, and effect in one spot');
    const compactRows = await js('testCard.querySelectorAll(".tt-preview-row").length');
    await js("__game.settings().tooltipDetail = 'full'"); await step(26);
    assert.ok(await js('testCard.innerText.includes(testSupport.description) && testCard.querySelectorAll(".tt-preview-row").length > ' + compactRows),
      'full detail retains linked effects and expands secondary stat breakdown rows');
    assert.ok(await js(`(() => {
      const b = testCard.getBoundingClientRect();
      return b.x >= 0 && b.right <= innerWidth && b.y >= 0 && b.bottom < ${second.y} &&
        document.elementFromPoint(${second.x}, ${second.y}) === document.getElementById('game');
    })()`), 'the readable card clears the slot and stays inside the viewport');
    await send({ type: 'mouseDown', button: 'left', ...second, clickCount: 1 }, 'mousedown');
    await step();
    assert.equal(await visible(), false);
    assert.ok(await js('lastIntent.held[4] && !lastIntent.held[0] && lastIntent.edge[4]'), 'click still casts only the hovered skill');
    await step(24);
    assert.ok(await js('lastIntent.held[4] && !lastIntent.held[0]') && !await visible(), 'holding the slot keeps casting');
    await send({ type: 'mouseUp', button: 'left', ...second, clickCount: 1 }, 'mouseup');
    await step();
    assert.equal(await visible(), true, 'release in the same slot preserves its dwell');
    await move(first); await step(51);
    assert.match(await js('testCard.innerText'), /Firebolt.*Lv 3/i);
    await js("__game.devGrantSkill('frostbolt', 6, 3)"); await step();
    assert.equal(await visible(), false, 'a replaced skill cannot keep its old card');
    await step(50);
    assert.match(await js('testCard.innerText'), /Frostbolt.*Lv 6/i);
    await js('__game.ui.toggleInventory(); __game.ui.folioSync()'); await step();
    assert.equal(await visible(), true, 'opening Inventory leaves uncovered hotbar tooltips readable');
    await js(`(() => {
      const w = __game.world();
      w.account.features.add('reliquary');
      w.account.ledger.reliquary_lesson = 1;
      __game.ui.containerPane.toggle('reliquary', w.localSeat.id, 'show');
      __game.ui.folioSync();
    })()`);
    await step();
    assert.equal(await js("!document.getElementById('container-panel-reliquary').classList.contains('hidden')"), true, 'Reliquary page is open');
    const reliquaryPoint = await js(`(() => {
      const r = document.getElementById('container-panel-reliquary').getBoundingClientRect();
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + 24) };
    })()`);
    await move(reliquaryPoint); await step();
    assert.equal(await visible(), false, 'moving into the open Reliquary clears the hotbar tooltip');
    await move(second); await step(51);
    assert.equal(await visible(), true, 'hovering a hotbar slot while Inventory and Reliquary are open reveals its tooltip');
    await js("document.body.classList.add('dnd-active')"); await step();
    assert.equal(await visible(), false, 'active drag-and-drop suppresses the hotbar tooltip');
    await js("document.body.classList.remove('dnd-active')"); await step(51);
    assert.equal(await visible(), true, 'finishing drag-and-drop restores hotbar inspection');
    await js('__game.ui.showEscapeMenu()'); await step();
    assert.equal(await visible(), false, 'pause menu dismisses the card');
    await js('__game.ui.hideEscapeMenu(); __game.ui.hideAll()'); await step();

    // Dense skill breakdowns wrap dynamically inside a bounded frame with no scrollbar and auto-scroll downward.
    await js(`(() => {
      const world = __game.world(), pool = world.supportDropPool(100);
      const skill = world.player.skills[4];
      skill.sockets = pool.slice(0, 6).map(def => ({ def, level: 3 }));
    })()`);
    await move(first); await step(2);
    await move(second); await step(51);
    assert.equal(await visible(), true, 'dense multi-support skill card opens');
    const scrollState = await js(`(() => {
      const body = testCard.querySelector('.tt-scroll-body');
      const text = testCard.querySelector('.tt-scroll-text');
      const title = testCard.querySelector('.tt-title');
      const cardRect = testCard.getBoundingClientRect();
      const anims = text.getAnimations();
      return {
        height: cardRect.height,
        scrollbarWidth: getComputedStyle(body).scrollbarWidth,
        overflowX: body.scrollWidth - body.clientWidth,
        overflowFlag: body.dataset.overflow,
        distance: text.offsetHeight - body.clientHeight,
        animCount: anims.length,
        playState: anims[0]?.playState,
        titlePinned: title.getBoundingClientRect().bottom <= body.getBoundingClientRect().top + 8,
      };
    })()`);
    assert.ok(scrollState.height <= 284, `bounded tooltip height (${scrollState.height})`);
    assert.equal(scrollState.scrollbarWidth, 'none', 'no visible scrollbar on hotbar tooltip');
    assert.ok(scrollState.overflowX <= 1, `text wraps without horizontal overflow (${scrollState.overflowX})`);
    assert.equal(scrollState.overflowFlag, 'true', 'overflowing body sets overflow state');
    assert.ok(scrollState.distance >= 20 && scrollState.animCount === 1 && scrollState.playState === 'paused', 'long card opens immediately with its text at rest');
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const state = () => js("testCard.querySelector('.tt-scroll-text').getAnimations()[0]?.playState");
    const awaitReading = async () => {
      for (let i=0; i<40 && await state()!=='running'; i++) await wait(75);
      assert.equal(await state(), 'running', 'reading resumes: '+await js(`JSON.stringify({hidden:document.hidden,card:testCard.className,body:testCard.querySelector('.tt-scroll-body').outerHTML.slice(0,120)})`));
    };
    await wait(1800);
    await move({ x:second.x+1, y:second.y });
    await wait(1600);
    assert.equal(await state(), 'paused', 'motion on the same icon restarts the quiet interval');
    await awaitReading();
    assert.equal(scrollState.titlePinned, true, 'skill title stays pinned above scrolling body');
    const scrolledDown = await js(`(() => {
      const body = testCard.querySelector('.tt-scroll-body');
      const text = testCard.querySelector('.tt-scroll-text');
      const title = testCard.querySelector('.tt-title');
      const titleTopBefore = title.getBoundingClientRect().top;
      const anim = text.getAnimations()[0];
      anim.currentTime = 4200;
      const midDelta = body.getBoundingClientRect().top - text.getBoundingClientRect().top;
      const duration = anim.effect.getTiming().duration;
      // Seek into the bottom hold (before the 360ms*2 fade) to verify the last line clears the 12px feather mask.
      anim.currentTime = duration - 1200;
      const bottomClearance = body.getBoundingClientRect().bottom - text.getBoundingClientRect().bottom;
      // Advance into loop 3 so a height-changing live refresh proves multi-loop phase continuity.
      anim.currentTime = duration * 2.35;
      return {
        movedDown: midDelta > 12,
        titleSteady: Math.abs(title.getBoundingClientRect().top - titleTopBefore) < 0.5,
        bottomClearance,
      };
    })()`);
    assert.equal(scrolledDown.movedDown, true, 'body text glides downward automatically');
    assert.equal(scrolledDown.titleSteady, true, 'pinned title stays steady while body scrolls');
    assert.ok(scrolledDown.bottomClearance >= 7, `bottom hold clears feather mask (${scrolledDown.bottomClearance})`);
    await js("__game.world().player.sheet.setSource('scroll-live-test', [{ stat: 'spellDamage', kind: 'inc', value: 0.5 }, { stat: 'apply_ignite', kind: 'add', value: 0.25 }])");
    await step(28);
    const refreshedCycle = await js(`(() => {
      const anim = testCard.querySelector('.tt-scroll-text').getAnimations()[0];
      const d = anim.effect.getTiming().duration;
      return (anim.currentTime % d) / d;
    })()`);
    assert.ok(refreshedCycle > 0.2 && refreshedCycle < 0.65, `height-changing live refresh preserves cycle phase (${refreshedCycle})`);
    await js("__game.world().player.sheet.setSource('scroll-live-test', [])");

    // Performance gate: pointer movement and steady combat hover must not spam document.elementFromPoint.
    await js(`(() => {
      window.__efpCalls = 0;
      const orig = document.elementFromPoint.bind(document);
      document.elementFromPoint = (x, y) => { window.__efpCalls++; return orig(x, y); };
    })()`);
    for (let i = 0; i < 8; i++) {
      await move({ x: second.x + (i % 2 ? 2 : -2), y: second.y + (i % 3 - 1) });
    }
    await step(12);
    const efpDuringCombatHover = await js(`(() => {
      const calls = window.__efpCalls;
      delete document.elementFromPoint;
      return calls;
    })()`);
    assert.equal(efpDuringCombatHover, 0, 'combat hover and pointer moves trigger zero elementFromPoint layout flushes');

    await send({ type: 'mouseWheel', x: second.x, y: second.y, deltaX: 0, deltaY: -48, canScroll: true }, 'wheel');
    const manualState = await js(`(() => {
      const body = testCard.querySelector('.tt-scroll-body');
      const text = testCard.querySelector('.tt-scroll-text');
      return { manual: body.dataset.manual, anims: text.getAnimations().length, top: body.scrollTop };
    })()`);
    assert.equal(manualState.manual, 'true', 'wheel over slot hands off to manual scroll');
    assert.equal(manualState.anims, 0, 'manual wheel cancels automatic scroll animation');
    assert.ok(manualState.top > 0, 'manual scroll preserves reading offset');
    await wait(1800);
    await send({ type:'mouseWheel',x:second.x,y:second.y,deltaX:0,deltaY:10,canScroll:true },'wheel');
    const manualTop = () => js("testCard.querySelector('.tt-scroll-body').scrollTop");
    const offset = await manualTop();
    await wait(1600);
    assert.equal(await manualTop(), offset, 'the second wheel gesture restarts the wait without losing position');
    assert.equal(await state(), undefined);
    await awaitReading();
    const resumed = await js(`(() => { const b=testCard.querySelector('.tt-scroll-body'),t=b.firstElementChild;
      return (b.getBoundingClientRect().top-t.getBoundingClientRect().top) * b.offsetHeight / b.getBoundingClientRect().height; })()`);
    assert.ok(resumed >= offset-1 && resumed <= offset+22, 'reading continues from the manual position');

    await move(await center(5)); await step(51);
    assert.equal(await visible(), false, 'empty slots stay quiet');
    // Resource cards use the same input path and the actual drawn circle.
    const orbCenter = id => js(`(() => {
      const r = __game.renderer.hudOrbRects.find(r => r.seatId === __game.world().localSeat.id && r.orb === '${id}');
      return { x: Math.round(r.x + r.w/2), y: Math.round(r.y + r.h/2) };
    })()`);
    await js(`(() => {
      window.hero = __game.world().player;
      hero.sheet.setSource('hover-test', Object.entries({ life: 200, mana: 100, poise: 50, insight: 40,
        energyShield: 30, endurance: 10, lifeRegen: 0, manaRegen: 0 }).map(([stat, value]) => ({ stat, kind: 'override', value })));
      hero.fillResources(); hero.es = 0; hero.poise = 35; hero.insight = 20; hero.ward = 8; hero.absorb = 4; hero.absorbTimer = 4;
      window.statValue = name => [...testCard.querySelectorAll('dt')].find(n => n.textContent === name).nextElementSibling;
    })()`);
    const life = await orbCenter('life'), mana = await orbCenter('mana');
    await move(life); await step(20);
    await move({ x: life.x + 5, y: life.y }); await step(30);
    assert.equal(await visible(), false);
    await step();
    assert.equal(await visible(), true);
    assert.equal(await js("statValue('Life').textContent"), '200 / 200');
    assert.ok(await js(`testCard.getBoundingClientRect().bottom < __game.renderer.hudOrbRects.find(r => r.orb === 'life').tooltipY`),
      'the card clears the orb caption and defensive rings');
    for (const name of ['Energy shield', 'Poise', 'Insight', 'Endurance', 'Absorb']) {
      assert.ok(await js(`!statValue('${name}').parentElement.hidden`), name);
    }
    await js("window.lifeNode = statValue('Life'); __game.world().applyEnvDamage(hero, { amount: 32, canKill: false })");
    await step();
    assert.equal(await js("statValue('Life').textContent"), '168 / 200');
    await js('hero.healBy(5)'); await step();
    assert.equal(await js("statValue('Life').textContent"), '173 / 200');
    assert.ok(await js("lifeNode === statValue('Life')"), 'damage and recovery update the existing row on the next frame');
    await move(mana); await step(25);
    await move({ x: mana.x, y: mana.y - 100 }); await step();
    await move(mana); await step(50);
    assert.equal(await visible(), false, 'leaving and returning to the same orb resets the timer');
    await step();
    assert.equal(await js("statValue('Mana').textContent"), '100 / 100');
    await js("hero.reservedMana = 25; hero.mana = 75"); await step();
    assert.equal(await js("statValue('Usable maximum').textContent"), '75');
    await send({ type: 'mouseDown', button: 'left', ...mana, clickCount: 1 }, 'mousedown');
    await step(35);
    assert.equal(await visible(), true, 'an orb remains readable while a skill is held');
    assert.ok(await js("hero.mana < 75 && statValue('Mana').textContent === Math.ceil(hero.mana) + ' / 100'"),
      'live mana follows a real cast');
    await send({ type: 'mouseUp', button: 'left', ...mana, clickCount: 1 }, 'mouseup');
    // Freeze combat so timed absorption and recharge cannot drift during pointer checks.
    await js(`__game.world().update = () => {}; __game.settings().poolBars = 'always';
      hero.es = 20; hero.absorb = 14; hero.absorbTimer = 120; hero.poise = 35; hero.poiseBroken = false`);
    await step();
    const guardPoint = id => js(`(() => {
      const renderer = __game.renderer;
      const rect = renderer.hudOrbRects.find(r => r.seatId === __game.world().localSeat.id && r.orb === 'life');
      const sector = rect.sectors.find(s => s.id === '${id}');
      const angle = (sector.from + sector.to) / 2, radius = rect.w / 2 + 7 * renderer.uiToCss;
      return { x: Math.round(rect.x + rect.w / 2 + radius * Math.cos(angle)),
        y: Math.round(rect.y + rect.h / 2 + radius * Math.sin(angle)) };
    })()`);
    const rows = () => js("[...testCard.querySelectorAll('dt')].map(row => row.textContent)");
    for (const [id, name] of [['es','Energy shield'], ['absorb','Absorb'], ['insight','Insight'], ['endurance','Endurance'], ['poise','Poise']]) {
      await move(await guardPoint(id)); await step(51);
      assert.equal(await visible(), true, id);
      assert.deepEqual(await rows(), [name], id + ' has its own card');
    }
    assert.equal(await js("statValue('Poise').textContent"), '35 / 50');
    await js('hero.poise = 0; hero.poiseBroken = true'); await step();
    assert.equal(await js("statValue('Poise').textContent"), 'Broken · 0 / 50');
    if (process.argv.includes('--capture-guard')) {
      const crop = await js(`(() => {
        const b = testCard.getBoundingClientRect(), r = __game.renderer.hudOrbRects.find(r => r.orb === 'life');
        const x = Math.max(0, Math.floor(Math.min(b.left, r.x - 18) - 15));
        const y = Math.max(0, Math.floor(b.top - 15));
        return { x, y, width: Math.min(innerWidth - x, Math.ceil(Math.max(b.right, r.x + r.w + 18) + 15 - x)),
          height: Math.min(innerHeight - y, Math.ceil(r.y + r.h + 20 - y)) };
      })()`);
      await new Promise(resolve => setTimeout(resolve, 90));
      const capture = await page.capturePage(crop);
      require('node:fs').writeFileSync(path.join(__dirname, 'reports', 'vital-guard-hover.png'), capture.toPNG());
    }
    await js('hero.poiseBroken = false; hero.poise = 62'); await step();
    assert.equal(await js("statValue('Poise').textContent"), 'Overcharged · 62 / 50');
    await js(`hero.sheet.setSource('hover-test', Object.entries({ life: 200, mana: 100, poise: 0, insight: 0,
      endurance: 0, energyShield: 30 }).map(([stat,value]) => ({ stat, kind: 'override', value })));
      hero.absorb = 0; hero.poise = 0`);
    await step(2);
    assert.equal(await visible(), false, 'a removed sector releases the stationary pointer');
    await step(51);
    assert.deepEqual(await rows(), ['Energy shield'], 'the expanded track receives the stationary pointer');
    assert.equal(await js("statValue('Energy shield').textContent"), '20 / 30');
    await move({ x: life.x, y: life.y + 53 }); await step(51);
    assert.equal(await visible(), false, 'the open bottom has no hover card');
    await move(life); await step(51);
    assert.equal(await js("statValue('Life').textContent"), '173 / 200');
    // Drop a real bag item with an Ultimate on the mouse. Gameplay samples both
    // the held button and the press edge, possibly on opposite sides of the drop.
    await js(`window.dropRing = { uid: 820054, baseId: 'ring_mi_gnoll', name: 'Drop test ring',
      ilvl: 1, tier: 1, rarity: 'common', baseRoll: 0, implicitRolls: [], affixes: [], x: 0, y: 0, locked: true };
      window.quickRing = { ...dropRing, uid: dropRing.uid + 1, x: 1, locked: false };
      __game.world().meta.items = [dropRing, quickRing];
      __game.devGrantSkill('spearhead_phalanx', 1, 0);
      __game.ui.toggleInventory();`);
    const liftRing = async uid => {
      await js(`document.querySelector('#inventory [data-drag="gearItem:${uid}"]').click()`);
      assert.ok(await js("!!document.querySelector('.dnd-ghost')"), 'the bag item is on the cursor');
    };
    const ground = await js(`(() => {
      for (let y = 60; y < innerHeight / 2; y += 40)
        for (let x = 40; x < innerWidth; x += 40)
          if (document.elementFromPoint(x,y)?.id === 'game') return { x,y };
      throw Error('No world surface beside the inventory');
    })()`);
    const press = (button, at = ground) => send({ type: 'mouseDown', button, ...at, clickCount: 1 }, 'pointerdown');
    const release = (button, at = ground) => send({ type: 'mouseUp', button, ...at, clickCount: 1 }, 'pointerup');
    const noArt = () => js('!lastIntent.held.some(Boolean) && !lastIntent.edge.some(Boolean) && !lastIntent.metaEdge?.some(Boolean)');
    await liftRing(await js('dropRing.uid'));
    await press('left'); await step();
    assert.ok(await noArt(), 'attempting to drop a locked item does not press an Art');
    await release('left');
    assert.ok(await js("!!document.querySelector('.dnd-ghost')"), 'a refused drop keeps the item on the cursor');
    await press('right'); await step(); await release('right');
    assert.ok(await noArt() && await js("!document.querySelector('.dnd-ghost')"), 'right-click cancels without casting');
    await js('dropRing.locked = false; __game.ui.refreshInventory(true)');
    await liftRing(await js('dropRing.uid'));
    await press('left'); await step(4);
    assert.ok(await noArt(), 'holding a drop press cannot repeat-cast the mouse Art');
    await release('left'); await step();
    assert.equal(await js('__game.world().drops.filter(d => d.item.item?.uid === dropRing.uid).length'), 1);
    assert.ok(await noArt() && await js("!hero.cooldowns.get('spearhead_phalanx')"), 'dropping leaves the Ultimate ready');
    await liftRing(await js('quickRing.uid'));
    const slot = await center(4);
    assert.equal(await js(`document.elementFromPoint(${slot.x},${slot.y})?.id`), 'game', 'the hotbar is exposed beside the inventory');
    await press('left', slot); await release('left', slot); await step();
    assert.ok(await noArt(), 'a complete drop between frames cannot leave a queued hotbar press');
    assert.equal(await js('__game.world().drops.filter(d => d.item.item?.uid === quickRing.uid).length'), 1);
    await press('left'); await step();
    assert.ok(await js('lastIntent.edge[0] && lastIntent.held[0]'), 'the next deliberate press reaches the mouse Art with inventory still open');
    await release('left'); await step();
    console.log('PASS inventory ground drop, refused drop, right-click cancel, quick drop over the hotbar and the next deliberate Art press');
    await js("__game.ui.onSaveExit('main-menu')");
    await step(55);
    assert.equal(await visible(), false, 'returning to the title dismisses the old hero’s card');
    assert.equal(await js('__game.crash().fatal'), null);
    console.log('PASS one-second dwell, in-slot movement, re-entry, skill casting, live life/defenses, recovery, mana spending, individual guard hovers and stationary reflow');
  } finally {
    clearTimeout(timeout);
    win?.destroy();
    server?.server.close();
  }
}).then(() => app.exit(0), error => { console.error(error); app.exit(1); });
