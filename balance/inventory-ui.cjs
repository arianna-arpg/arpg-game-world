// Real game + DOM regression for live inventory. Run after npm run build:
// npx electron balance/inventory-ui.cjs
// Hidden window, isolated profile and saves; never touches the player's run.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs'), path = require('node:path');
const { startGameServer } = require('../launcher/server.cjs');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const scratch = makeTempDir('hollow-inventory-ui-');
const dir = process.env.HOLLOW_WAKE_QA_REPORTS || path.join(__dirname, 'reports');
fs.mkdirSync(dir, { recursive: true });
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async () => {
  const timeout = setTimeout(() => { console.error('Inventory UI timed out'); app.exit(1); }, 60000);
  const server = await startGameServer({ root: path.resolve(__dirname, '..', process.env.HOLLOW_WAKE_QA_DIST || 'dist'),
    savesDir: path.join(scratch, 'saves') });
  const win = new BrowserWindow({ show: false, width: 1400, height: 500,
    webPreferences: { offscreen: true, backgroundThrottling: false } });
  try {
    await win.loadURL(server.url);
    // Let the asynchronous disk-save hydration finish before seeding a run.
    await new Promise(resolve => setTimeout(resolve, 1200));
    const results = await win.webContents.executeJavaScript(`(${async function () {
      Object.defineProperty(navigator, 'getGamepads', { value: () => [] });
      const checks = [];
      const check = (name, ok) => { if (!ok) throw Error(name); checks.push(name); };
      const beat = () => new Promise(resolve => setTimeout(resolve, 700));
      __game.account().ledger.prologue_lived = 1;
      __game.account().ledger.mireille_flasks_filled = 1;
      __game.devStartRun('warrior');
      const ui = __game.ui, w = __game.world(), m = w.meta;
      w.account.features.add('salvage_station');
      ui.hideAll(); m.items.length = 0; w.drops.length = 0;
      __game.settings().gearPickup = 'vacuum'; w.gearVacuum = true;
      ui.toggleInventory();
      const root = document.getElementById('inventory');
      const tile = uid => root.querySelector('[data-bag-item][data-item-uid="' + uid + '"]');
      let uid = 800000;
      const item = () => ({ uid: ++uid, baseId: 'ring_mi_gnoll', name: 'Inventory test ring',
        ilvl: 1, tier: 1, rarity: 'common', baseRoll: 0, implicitRolls: [], affixes: [] });
      const drop = it => w.drops.push({ pos: { ...w.player.pos }, tier: w.player.tier,
        bob: 0, item: { kind: 'gear', item: it } });
      // Click-lift a 2×3 chest piece and exercise the actual cells, scroll frame and drop route.
      {
        const chest = { ...item(), baseId: 'chest_mi_undead', x: 0, y: 0 };
        const rings = [4, 5].map(x => ({ ...item(), x, y: 0 }));
        m.items.push(chest, ...rings);
        ui.refreshInventory();
        const cell = (x, y) => root.querySelector('[data-drop="bagCell:' + x + ':' + y + '"]');
        const point = el => {
          el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          const r = el.getBoundingClientRect();
          return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
        };
        const send = (type, at, target = document.elementFromPoint(at.clientX, at.clientY)) =>
          target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, ...at }));
        const preview = tone => !!root.querySelector('.bag-landing.' + tone);
        const scroll = root.querySelector('.inv-scroll');
        const frame = scroll.closest('.bag-frame');
        frame.style.maxHeight = 'none';
        scroll.style.maxHeight = scroll.scrollHeight + 'px'; // just fits before the lift
        check('the resting inventory fits without a scrollbar', scroll.scrollHeight === scroll.clientHeight);
        const extent = () => [scroll.scrollWidth, scroll.scrollHeight, scroll.clientWidth, scroll.clientHeight, scroll.scrollTop].join(',');
        const original = extent();
        send('click', point(cell(0, 0)));
        const grid = root.querySelector('[data-bag-grid]');
        const last = [...grid.querySelectorAll('[data-cell]')].pop();
        const corner = point(last);
        send('pointermove', corner);
        check('overhanging six-cell item marks the corner blocked', preview('blocked'));
        check('a held footprint cannot enlarge or scroll the inventory', extent() === original);
        send('click', corner);
        check('an out-of-bounds click keeps the item in hand and in its original cells',
          !!document.querySelector('.dnd-ghost') && chest.x === 0 && chest.y === 0);

        const target = point(cell(4, 0));
        send('pointermove', target);
        check('two blockers give a red preview', preview('blocked'));
        // A pickup, transfer, or co-op update can change occupancy while the hand stays put.
        m.items.splice(m.items.indexOf(rings[1]), 1);
        ui.refreshInventory(true);
        check('stationary hover follows a newly legal swap', preview('swap'));
        send('click', target);
        check('the amber swap actually trades both pieces', chest.x === 4 && rings[0].x === 0
          && !document.querySelector('.dnd-ghost'));

        send('click', point(cell(5, 2))); // grab the bottom-right cell this time
        const lastCell = [...root.querySelectorAll('[data-bag-grid] [data-cell]')].pop();
        const [lastX, lastY] = lastCell.dataset.cell.split(':').map(Number);
        const legalCorner = point(lastCell);
        // A captured move can still be dispatched to an earlier element.
        send('pointermove', legalCorner, cell(0, 0));
        check('preview uses the cell beneath the pointer, including a bottom-right grab', preview('place'));
        send('click', legalCorner);
        check('a flush six-cell placement lands where previewed', chest.x === lastX - 1 && chest.y === lastY - 2);
        send('pointerdown', point(cell(chest.x, chest.y)));
        const empty = point(cell(2, lastY - 2));
        send('pointermove', empty);
        check('press-drag also previews the open footprint', preview('place'));
        send('pointerup', empty);
        check('press-drag release moves the item to its preview', chest.x === 2 && chest.y === lastY - 2);
        m.items.length = 0;
        ui.refreshInventory();
      }
      // A full bag must be able to make room without creating anything the vacuum can reclaim.
      {
        const trash = () => root.querySelector('[data-drop="destroyItem"]');
        const gridCells = [...root.querySelectorAll('[data-bag-grid] [data-cell]')];
        const full = gridCells.map(cell => {
          const [x, y] = cell.dataset.cell.split(':').map(Number);
          return Object.assign(item(), { x, y });
        });
        m.items.push(...full); ui.refreshInventory();
        const at = el => {
          const r = el.getBoundingClientRect();
          return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
        };
        const send = (type, el) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, ...at(el) }));
        const dest = at(trash());
        const scroll = root.querySelector('.inv-scroll');
        scroll.scrollTop = scroll.scrollHeight;
        check('Destroy stays in the lower left and reachable while the full bag scrolls',
          dest.clientX < root.getBoundingClientRect().left + root.clientWidth / 2
          && dest.clientY >= scroll.getBoundingClientRect().bottom
          && trash().contains(document.elementFromPoint(dest.clientX, dest.clientY)));
        const last = full[full.length - 1], before = w.drops.length;
        send('pointerdown', tile(last.uid)); send('pointermove', trash());
        check('a bag item lights the destruction target', trash().classList.contains('dnd-over'));
        send('pointerup', trash());
        check('dragging destroys only that item without ground loot', !m.items.includes(last)
          && m.items.length === full.length - 1 && !tile(last.uid) && w.drops.length === before);
        const next = full[full.length - 2];
        send('pointerdown', tile(next.uid)); send('pointerup', tile(next.uid)); send('click', tile(next.uid));
        send('click', trash());
        check('click-lift also destroys exactly one bag item', !m.items.includes(next)
          && m.items.length === full.length - 2 && w.drops.length === before);
        const pickup = item(); drop(pickup); await beat();
        check('vacuum collects the desired loot into the freed space', m.items.includes(pickup)
          && !m.items.includes(last) && !m.items.includes(next));
        m.items.length = 0; ui.refreshInventory();
      }
      const first = item(); drop(first);
      await beat();
      check('automatic pickup appears without a UI action', m.items.includes(first) && !!tile(first.uid));
      const anchor = tile(first.uid), heading = root.querySelector('h2');
      const sort = root.querySelector('[data-bag-sort]'); sort.focus();
      await beat(); await beat();
      check('idle refresh preserves nodes and keyboard focus', tile(first.uid) === anchor
        && root.querySelector('h2') === heading && document.activeElement === sort);

      root.querySelector('[data-buildflap]').click();
      const build = document.getElementById('skills-panel');
      const buildAnchor = build.querySelector('h2');
      const scroller = root.querySelector('.inv-scroll');
      scroller.scrollTop = 42;
      const scrollTop = scroller.scrollTop;
      check('small viewport exercises inventory scrolling', scrollTop > 0);
      const second = item(); drop(second); await beat();
      check('bag changes leave an unchanged skills drawer mounted', !!tile(second.uid)
        && build.querySelector('h2') === buildAnchor);
      check('bag scroll position survives live changes', root.querySelector('.inv-scroll').scrollTop === scrollTop);
      const skill = [...m.knownSkills.values()][0];
      for (const key of Object.keys(m.abilityEssences)) m.abilityEssences[key] = 9999;
      await beat();
      const levelButton = build.querySelector('[data-levelup="' + skill.def.id + '"]');
      check('wallet changes update skill affordability', levelButton && !levelButton.disabled);
      const level = skill.level;
      levelButton.click();
      check('drawer listeners fire once after independent updates', skill.level === level + 1);

      m.vestiges.kessa = 2; await beat();
      const satchel = root.querySelector('[data-vestige-satchel]');
      satchel.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 91, button: 0, buttons: 1 }));
      const third = item(); drop(third); await beat();
      check('automatic changes defer during a pointer press', m.items.includes(third)
        && !tile(third.uid) && satchel.isConnected);
      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 91, button: 0 }));
      satchel.click(); await beat();
      check('release catches up and the original button still works', !!tile(third.uid)
        && !!root.querySelector('[data-drag="vestige:kessa"]'));
      root.querySelector('[data-vestige-satchel]').click();
      const essence = Object.keys(m.essences)[0];
      m.essences[essence] = 4321; await beat();
      check('header reflects external wallet changes without opening a satchel',
        root.querySelector('[data-inventory-essence="' + essence + '"]')?.textContent.includes('4321'));
      m.essences[essence] = 0; await beat();
      check('header hides empty essence balances', !root.querySelector('[data-inventory-essence="' + essence + '"]'));

      const oldPosition = { ...w.player.pos };
      const smith = w.actors.find(a => a.defId === 'townsfolk_smith');
      check('test run has a real vendor', !!smith);
      w.player.pos = { ...smith.pos }; w.player.tier = smith.tier;
      const bought = item(); w.vendorStock = [{ kind: 'item', item: bought }];
      for (const key of Object.keys(m.essences)) m.essences[key] = 100000;
      w.account.features.add('salvage_station');
      check('real vendor purchase succeeds: ' + JSON.stringify({ near: w.nearSmith(),
        features: [...w.account.features], refusal: w.vendorTradeRefusal(), price: w.vendorPrice(w.vendorStock[0]) }), w.buyVendorGem(0));
      w.player.pos = oldPosition;
      await beat();
      check('purchase made outside panel handlers appears', !!tile(bought.uid));
      w.applyAction(w.localSeat, { t: 'equipItem', uid: bought.uid }); await beat();
      check('equipment transfer updates both bag and doll', !tile(bought.uid)
        && !!root.querySelector('[data-doll][data-item-uid="' + bought.uid + '"]'));

      first.locked = true; first.sockets = [null]; await beat();
      check('in-place lock and socket changes appear', tile(first.uid).textContent.includes('🔒')
        && !!tile(first.uid).querySelector('[data-sock]'));
      m.items = m.items.filter(i => i.uid !== second.uid); await beat();
      check('externally replaced bag arrays remove old tiles', !tile(second.uid));

      tile(third.uid).dispatchEvent(new MouseEvent('click', { bubbles: true }));
      check('click-lift starts a carried item', !!document.querySelector('.dnd-ghost'));
      const duringCarry = item(); drop(duringCarry); await beat();
      check('live pickup preserves the carried item', !!tile(duringCarry.uid)
        && !!document.querySelector('.dnd-ghost'));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      check('carry can still cancel after a live refresh', !document.querySelector('.dnd-ghost') && ui.inventoryOpen);

      const pouch = { ...item(), baseId: 'rough_memory', name: 'Rough Memory',
        mem: [{ d: 'found', s: 100 }] };
      drop(pouch); await beat();
      const bagCount = m.items.length;
      drop({ ...pouch, uid: ++uid, mem: [{ d: 'found', s: 101 }] }); await beat();
      check('merged memory stack updates without adding a tile', m.items.length === bagCount
        && pouch.mem.length === 2 && tile(pouch.uid).textContent.trim().endsWith('2'));

      w.account.features.add('reliquary'); await beat();
      const ribbon = root.querySelector('[data-containerflap="reliquary"]');
      check('newly unlocked containers appear on the ribbon', !!ribbon);
      ribbon.click();
      const container = document.getElementById('container-panel-reliquary');
      const containerHeading = container.querySelector('h2'); await beat();
      check('idle container drawer stays mounted', container.querySelector('h2') === containerHeading);
      const relic = { ...item(), baseId: 'relic_charm', name: 'Test charm', rarity: 'magic' };
      drop(relic); await beat();
      w.applyAction(w.localSeat, { t: 'containerPlace', container: 'reliquary', uid: relic.uid }); await beat();
      check('external container placement updates both surfaces', !tile(relic.uid)
        && !!container.querySelector('[data-item-uid="' + relic.uid + '"]'));

      // A seat switch must read the panel owner's wallets on every automatic beat.
      __game.addAlly();
      const guest = w.seats.find(s => s !== w.localSeat);
      check('test has a second seat', !!guest);
      guest.couch = { side: 'left', pad: 1 };
      guest.meta.essences[essence] = 7654;
      ui.toggleInventory(guest.id); await beat();
      check('guest inventory reads its own satchel', root.textContent.includes('7654')
        && !root.textContent.includes('100000'));
      const guestArt = { ...item(), uid: first.uid, baseId: 'skill_gem', name: 'Firebolt', x: 0, y: 0,
        gem: { kind: 'skill', skillId: 'firebolt', rarity: 'rare', level: 3, sockets: [
          { supportId: 'arcing', level: 2 }, null, { supportId: 'splitting', level: 3, locked: true, rolled: { shape: 'etched' } },
        ] } };
      guest.meta.items = [guestArt]; ui.refreshInventory();
      tile(guestArt.uid).click();
      const guestTrash = root.querySelector('[data-drop="destroyItem"]');
      const box = guestTrash.getBoundingClientRect();
      guestTrash.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true,
        clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 }));
      check('a guest deletes their Art and sees both recovered Inscriptions in their own bag', m.items.includes(first)
        && !tile(guestArt.uid) && guest.meta.items.length === 2 && guest.meta.items.every(i => !!tile(i.uid))
        && guest.meta.items.some(i => i.gem?.supportId === 'arcing' && i.gem.level === 2)
        && guest.meta.items.some(i => i.gem?.supportId === 'splitting' && i.gem.level === 3 && i.locked && i.gem.rolled?.shape === 'etched'));
      guest.meta.essences[essence] = 7655; await beat();
      check('guest wallet updates while its panel stays open', root.textContent.includes('7655'));
      ui.toggleInventory(guest.id);
      const closedMarkup = root.innerHTML;
      guest.meta.essences[essence]++; await beat();
      check('closed inventory does no DOM work', root.innerHTML === closedMarkup);
      ui.toggleInventory(guest.id);
      await beat();
      check('reopening catches changes made while closed', ui.inventoryOpen
        && !root.classList.contains('hidden') && root.textContent.includes('7656'));

      // Quick-cancel uses the actual shared toggle and input routes. Cancelling
      // must never send a destructive intent or fall through to an item hold.
      const request = w.requestMeta.bind(w), intents = [];
      w.requestMeta = action => { intents.push(action); return request(action); };
      const vendor = document.getElementById('vendor-menu');
      const bench = document.getElementById('salvage-menu');
      const rightClick = target => {
        const e = new PointerEvent('pointerdown', { bubbles: true, cancelable: true,
          pointerId: 92, button: 2, buttons: 2 });
        target.dispatchEvent(e);
        window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 92, button: 2 }));
        return e.defaultPrevented;
      };
      const escape = () => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', bubbles: true }));
        __game.step(1);
      };
      w.player.pos = { ...smith.pos };
      const prepare = lane => {
        ui.hideAll();
        if (lane === 'sell') ui.showVendor(); else ui.showSalvage();
        if (!ui.inventoryOpen) ui.toggleInventory();
        const panel = lane === 'sell' ? vendor : bench;
        const toggle = panel.querySelector('[data-breaker]');
        check(lane + ' has the shared arm toggle', !!toggle);
        toggle.click();
        check(lane + ' arms bag item actions', !!tile(first.uid).getAttribute('data-salv-uid'));
        return panel;
      };
      for (const lane of ['sell', 'break']) {
        const panel = prepare(lane);
        const before = intents.length;
        check(lane + ' right-click is consumed', rightClick(tile(first.uid)));
        check(lane + ' cancels without closing or mutating items', ui.inventoryOpen
          && !panel.classList.contains('hidden') && !tile(first.uid).hasAttribute('data-salv-uid')
          && root.style.cursor === '' && intents.length === before && !document.querySelector('.lock-hold'));
        panel.querySelector('[data-breaker]').click();
        check(lane + ' can be explicitly re-armed', !!tile(first.uid).getAttribute('data-salv-uid'));
        check(lane + ' right-click on the station cancels too', rightClick(panel)
          && !tile(first.uid).hasAttribute('data-salv-uid'));
      }
      const guestDock = guest.couch;
      for (const couch of [false, true]) for (const lane of ['sell', 'break']) for (const policy of ['step', 'sweep', 'sweepKeepBag']) {
        guest.couch = couch ? guestDock : undefined;
        __game.settings().escapeCloses = policy;
        const panel = prepare(lane), before = intents.length;
        escape();
        check('Escape disarms ' + lane + ' before ' + policy + ' closes panels (couch=' + couch + ')', ui.inventoryOpen
          && !panel.classList.contains('hidden') && !ui.escapeMenuOpen
          && !tile(first.uid).hasAttribute('data-salv-uid') && intents.length === before);
      }
      guest.couch = guestDock;
      // Real controller polling: B drives PadPointer.onCancel -> the same Escape path.
      prepare('sell');
      __game.fakePad({ axes: [0, 0, 0, 0], buttons: Array(17).fill(0) });
      __game.step(2);
      const buttons = Array(17).fill(0); buttons[1] = 1;
      __game.fakePad({ axes: [0, 0, 0, 0], buttons }); __game.step(2);
      check('controller Cancel disarms and leaves inventory open', ui.inventoryOpen && ui.vendorOpen
        && !tile(first.uid).hasAttribute('data-salv-uid'));
      __game.fakePad(null);
      __game.settings().escapeCloses = 'sweep'; escape();
      check('the next Escape closes the NPC service before player pages', ui.inventoryOpen && !ui.vendorOpen
        && !ui.escapeMenuOpen && document.getElementById('npc-dialogue').hidden);
      escape();
      check('a further Escape resumes the configured player-panel sweep', !ui.inventoryOpen && !ui.vendorOpen);

      prepare('sell');
      ui.showSalvage(); bench.querySelector('[data-breaker]').click();
      check('one cancel also disarms shelved sibling modes', ui.cancelSalvageMode(w.localSeat.id)
        && !ui.cancelSalvageMode(w.localSeat.id) && ui.vendorOpen && ui.salvageOpen && ui.inventoryOpen);

      prepare('sell');
      ui.showMemorySellPrompt(pouch.uid);
      check('sale confirmation exists for cancellation', !!document.querySelector('[data-memsell-go]'));
      rightClick(document.querySelector('[data-memsell-go]'));
      check('quick-cancel dismisses the pending stack sale', !document.querySelector('[data-memsell-go]')
        && m.items.includes(pouch) && !tile(pouch.uid).hasAttribute('data-salv-uid'));

      prepare('sell');
      guest.actor.pos = { ...smith.pos };
      ui.showVendor(guest.id); // same armed mode, now owned by the guest
      ui.toggleInventory(guest.id);
      check('another seat cannot cancel the guest mode', !ui.cancelSalvageMode(w.localSeat.id));
      check('guest Cancel consumes its own armed mode', ui.escCascadeFor(guest.id)
        && ui.inventoryOpen && ui.vendorOpen && !ui.cancelSalvageMode(guest.id));
      ui.hideAll();
      w.requestMeta = request;
      return checks;
    }.toString()})()`);
    fs.writeFileSync(path.join(dir, 'inventory-ui.json'), JSON.stringify(results, null, 2));
    for (const name of results) console.log('PASS ' + name);
    fs.writeFileSync(path.join(dir, 'inventory-ui.png'), (await win.webContents.capturePage()).toPNG());
  } finally {
    clearTimeout(timeout); win.destroy(); server.server.close(); app.quit();
  }
}).catch(error => { console.error(error?.stack ?? String(error)); app.exit(1); });
