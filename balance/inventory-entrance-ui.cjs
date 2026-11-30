// First-open presentation through the built game's normal Inventory and page controls.
const { app, BrowserWindow } = require('electron');
const assert = require('node:assert/strict');
const path = require('node:path');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const { startGameServer } = require('../launcher/server.cjs');

const scratch = makeTempDir('hollow-pack-opening-');
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const server = await startGameServer({ root: path.resolve(__dirname, '..', process.env.HOLLOW_WAKE_QA_DIST || 'dist'),
    savesDir: path.join(scratch, 'saves') });
  const win = new BrowserWindow({ show: false, width: 1440, height: 940,
    webPreferences: { offscreen: true, backgroundThrottling: false } });
  let stage = 'initial load';
  const timeout = setTimeout(() => { console.error('Inventory entrance timed out during ' + stage); app.exit(1); }, 60000);
  const run = (fn, ...args) => win.webContents.executeJavaScript('(' + fn + ')(' + args.map(v => JSON.stringify(v)).join(',') + ')');
  const media = value => win.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value }] });
  const boot = async () => {
    await win.loadURL(server.url);
    await run(async () => {
      await __game.hydrated();
      __game.account().ledger.prologue_lived = 1;
      __game.account().ledger.mireille_flasks_filled = 1;
      __game.devStartRun('warrior');
      const world = __game.world();
      world.update = () => {};
      const stash = [
        ['chest_mi_undead','Cerecloth Shroud',0,0],
        ['boots_mi_goblin','Goblin Scrappers',2,0],
        ['amulet_mi_goblin','Goblin Fetish',4,0],
        ['ring_mi_gnoll','Gnoll Ring',5,0],
      ];
      world.meta.items.push(...stash.map(([baseId,name,x,y],i) => ({
        uid:800000+i, baseId,name,x,y, ilvl:1,tier:1,rarity:'common',baseRoll:0,implicitRolls:[],affixes:[],
      })));
      __game.ui.hideAll();
      window.pack = document.getElementById('inventory');
      window.opening = () => pack.getAnimations().find(a => a.id === 'inventory-first-open');
      window.leaf = id => document.getElementById(id).getAnimations().find(a => a.animationName === (id === 'skills-panel' ? 'arts-unroll' : 'folio-leaf-open'));
    });
  };
  try {
    await win.loadURL('about:blank');
    win.webContents.debugger.attach('1.3');
    await media('no-preference');
    await boot();
    stage = 'first opening';
    await run(async () => {
      const ui = __game.ui, world = __game.world(), sealed = world.panelSealed;
      world.panelSealed = id => id === 'inventory' ? 'Sealed' : sealed.call(world, id);
      ui.toggleInventory(); world.panelSealed = sealed;
      if (ui.inventoryOpen || opening()) throw Error('A refused opening spent the entrance');
      ui.toggleInventory(); ui.folioSync();
      const film = opening();
      if (!film) throw Error('First visible bag did not start its entrance');
      film.pause(); await film.ready;
      window.charge = t => { film.currentTime = t * film.effect.getTiming().duration; };
    });
    stage = 'materials and input';
    const phases = await run(() => {
      const gear = '[data-pack-layer=equipment]', bag = '[data-pack-layer=bag]';
      const sample = t => {
        charge(t);
        const opacity = selector => Number(getComputedStyle(pack.querySelector(selector)).opacity);
        const tile = pack.querySelector('[data-bag-item]'), rect = tile.getBoundingClientRect();
        return { panel: Number(getComputedStyle(pack).opacity), gear: opacity(gear), bag: opacity(bag),
          rect: [rect.x,rect.y,rect.width,rect.height],
          hit: tile.contains(document.elementFromPoint(rect.x + rect.width / 2,rect.y + rect.height / 2)) };
      };
      const start = sample(0), binding = sample(.24), settled = sample(.9);
      const clock = opening(), oldGrid = pack.querySelector('[data-bag-grid]');
      charge(.24);
      __game.world().meta.items.find(item => item.uid === 800003).x++;
      __game.ui.refreshInventory();
      return { start,binding,settled,continued: !oldGrid.isConnected && clock === opening()
        && Number(getComputedStyle(pack.querySelector(gear)).opacity) === binding.gear };
    });
    assert.equal(phases.start.panel, 0);
    assert(phases.binding.panel > phases.binding.gear && phases.binding.gear > phases.binding.bag);
    assert.equal(phases.settled.gear, 1); assert.equal(phases.settled.bag, 1);
    assert.deepEqual(phases.binding.rect, phases.settled.rect);
    assert(phases.binding.hit && phases.continued);
    // Exercise an actual ribbon click while the pack is still unfolding.
    assert(await run(() => {
      const ui = __game.ui, clock = opening();
      pack.querySelector('[data-characterflap]').click(); ui.folioSync();
      const result = clock === opening() && !!leaf('char-sheet');
      ui.toggleInventory(); ui.toggleInventory(); ui.folioSync();
      return result && !opening() && !pack.hasAttribute('data-pack-opening') && ui.charSheetOpen;
    }));
    assert(await run(() => {
      __game.devStartRun('warrior'); __game.ui.hideAll(); __game.ui.toggleInventory();
      return __game.ui.inventoryOpen && !opening();
    }), 'Another run in the same client keeps the opening spent');
    stage = 'Arts shortcut and settling';
    await boot();
    assert(await run(async () => {
      const ui = __game.ui;
      ui.toggleBuildPanel(); ui.folioSync();
      if (!opening() || !leaf('skills-panel')) return false;
      const clock = opening();
      const finished = new Promise(resolve => clock.addEventListener('finish', resolve, {once:true}));
      clock.finish(); await finished;
      ui.hideAll(); ui.toggleCharSheet(); ui.folioSync();
      return !opening() && !pack.hasAttribute('data-pack-opening') && !!leaf('char-sheet');
    }));
    stage = 'Arts manuscript';
    await run(async () => {
      const ui = __game.ui;
      ui.toggleBuildPanel(); ui.folioSync();
      const page = document.getElementById('skills-panel'), clock = leaf(page.id);
      clock.pause(); await clock.ready;
      const paper = () => page.querySelector('.arts-manuscript');
      const sample = t => {
        clock.currentTime = t * clock.effect.getTiming().duration;
        const list = paper().querySelector('.build-scroll'), entry = list.querySelector('.skill-entry');
        const rect = entry.getBoundingClientRect(), rack = page.querySelector('.build-rack').getBoundingClientRect();
        const ink = getComputedStyle(list);
        return { mask:ink.maskImage, coverage:ink.maskSize, roll:parseFloat(getComputedStyle(paper(),'::after').top),
          bounds:[rect.x,rect.y,rect.width,rect.height,rack.bottom],
          hit:entry.contains(document.elementFromPoint(rect.x + 12,rect.y + 12)) };
      };
      const start = sample(0), middle = sample(.32), end = sample(.9);
      if (!(start.mask !== 'none' && start.coverage !== middle.coverage && middle.coverage !== end.coverage
        && start.roll < middle.roll && middle.roll < end.roll)) throw Error('Scroll reveal: '+JSON.stringify({start,middle,end}));
      if (String(start.bounds) !== String(end.bounds) || !middle.hit) throw Error('Moving or obscured Arts entry');
      const oldPaper = paper();
      __game.devGrantSkill('firebolt',10,3); ui.refreshInventory();
      if (oldPaper.isConnected || leaf(page.id) !== clock) throw Error('Refreshing the learned list restarted the manuscript');
      clock.play(); await clock.finished;
      if (getComputedStyle(paper(),'::after').display !== 'none' || getComputedStyle(paper().firstElementChild).maskImage !== 'none')
        throw Error('Settled decorations still active');
      pack.querySelector('[data-characterflap]').click(); ui.folioSync();
      pack.querySelector('[data-buildflap]').click(); ui.folioSync();
      if (!leaf(page.id) || leaf(page.id) === clock) throw Error('Reopening Arts did not unroll');
      pack.querySelector('[data-buildflap]').click(); ui.folioSync();
      if (leaf(page.id)) throw Error('Dismissed manuscript still playing');
    });
    stage = 'unlocked ribbon layout';
    await boot();
    await run(() => { __game.ui.toggleInventory(); __game.ui.folioSync(); });
    const ribbonCount = () => run(() => pack.querySelectorAll('.build-ribbon').length);
    const beforeUnlock = await ribbonCount();
    await run(() => {
      __game.world().account.features.add('reliquary');
      __game.ui.refreshInventory(); __game.ui.folioSync();
    });
    assert.equal(await ribbonCount(),beforeUnlock+1);
    for (const [w,h,scale] of [[1440,940,1],[1366,768,1.25],[1280,720,2],[820,650,1.5]]) {
      win.setContentSize(w,h);
      const layout = await run(async scale => {
        const ui = __game.ui;
        ui.showEscapeMenu(); document.getElementById('esc-keys').click();
        document.querySelector('[data-opttab="interface"]').click();
        const dial = document.getElementById('opt-uiscale'); dial.value = String(scale*100);
        dial.dispatchEvent(new Event('input',{bubbles:true})); ui.hideEscapeMenu();
        __game.step(3); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        ui.folioSync();
        pack.querySelector('[data-buildflap]').click(); ui.folioSync();
        const rail = pack.querySelector('.build-ribbons'), bag = pack.getBoundingClientRect();
        const buttons = [...rail.querySelectorAll('.build-ribbon')];
        const bottom = Math.min(bag.bottom,ui.hudCluster().y);
        const result = { railScroll:rail.scrollHeight-rail.clientHeight, bottom,
          tabs:buttons.map(b => {
            const r = b.getBoundingClientRect(), label = b.querySelector('.build-ribbon-name');
            return { name:label.textContent, x:r.x, y:r.y, right:r.right, bottom:r.bottom, height:r.height,
              fits:r.x>=-1 && r.right<=innerWidth+1 && r.y>=0 && r.bottom<=bottom+1,
              hit:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)) };
          }) };
        pack.querySelector('[data-buildflap]').click(); ui.folioSync();
        return result;
      },scale);
      assert(layout.railScroll<=1 && layout.tabs.every(t=>t.fits && t.hit && t.height>0),
        'Inventory ribbons at '+[w,h,scale]+': '+JSON.stringify(layout));
    }
    stage = 'low custom Inventory seat';
    await run(async () => {
      const ui = __game.ui, layout = __game.settings().layout;
      ui.toggleInventory(); ui.folioSync();
      layout.movable = true; layout.seats.inventory = {fx:.2,fy:.82};
      ui.toggleInventory(); ui.folioSync();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const rail = pack.querySelector('.build-ribbons'), r = rail.getBoundingClientRect();
      if (r.top >= pack.getBoundingClientRect().top || r.bottom > ui.hudCluster().y + 1)
        throw Error('Low pack should lift ribbons above the HUD: '+[r.y,r.bottom,pack.getBoundingClientRect().y,ui.hudCluster().y]);
      for (const b of rail.querySelectorAll('.build-ribbon')) {
        const box = b.getBoundingClientRect();
        if (box.height < 20 || !b.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)))
          throw Error('Unreachable ribbon on moved pack');
      }
    });
    stage = 'live motion preference';
    await boot();
    await run(() => { __game.ui.toggleCharSheet(); __game.ui.folioSync(); if (!opening()) throw Error('Missing bag on direct Character entry'); });
    await media('reduce');
    await run(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert(await run(() => !opening() && !pack.hasAttribute('data-pack-opening') && !leaf('char-sheet')));
    await boot();
    assert(await run(() => {
      __game.ui.toggleBuildPanel(); __game.ui.folioSync();
      return !opening() && !leaf('skills-panel') && getComputedStyle(pack.querySelector('[data-pack-layer=bag]')).opacity === '1';
    }));
    console.log('PASS Inventory entrance, Arts unroll, stable controls, redraws, page switches, unlocked and moved ribbons, scaling and reduced motion');
  } finally { clearTimeout(timeout); win.destroy(); server.server.close(); }
}).then(() => app.exit(0), error => { console.error(error); app.exit(1); });
