// Exercise real bag tiles, the first-open films and live updates with disposable saves.
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const { startGameServer } = require('../launcher/server.cjs');
const scratch = makeTempDir('hw-find-');
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const server = await startGameServer({ root: path.resolve(__dirname, '..', process.env.HOLLOW_WAKE_QA_DIST || 'dist'),
    savesDir: path.join(scratch, 'saves') });
  const win = new BrowserWindow({ show: false, width: 1440, height: 940, useContentSize: true,
    webPreferences: { offscreen: true, backgroundThrottling: false } });
  const wc = win.webContents;
  const run = (fn, ...args) => wc.executeJavaScript('(' + fn + ')(' + args.map(v => JSON.stringify(v)).join(',') + ')');
  const capture = async name => {
    const out = process.env.HOLLOW_WAKE_BAG_CAPTURE;
    if (!out) return;
    // A held sim does not continuously paint. Flush the compositor before
    // sampling each controller step so the capture isn't one action behind.
    await run(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    wc.invalidate();
    await new Promise(resolve => setTimeout(resolve, 350));
    const rect = await run(() => {
      const { x, y, width, height } = pack.getBoundingClientRect();
      return { x: Math.floor(x - 6), y: Math.floor(y - 6), width: Math.ceil(width + 12), height: Math.max(490, Math.ceil(height + 12)) };
    });
    fs.writeFileSync(path.join(out, name + '.png'), (await wc.capturePage(rect)).toPNG());
  };
  const timer = setTimeout(() => { console.error('Bag search timed out'); app.exit(1); }, 60000);
  try {
    await win.loadURL(server.url);
    await run(async () => {
      await __game.hydrated();
      __game.account().ledger.prologue_lived = 1;
      __game.account().ledger.mireille_flasks_filled = 1;
      __game.devStartRun('warrior');
      window.ui = __game.ui;
      window.w = __game.world();
      w.update = () => {};
      ui.hideAll();
      const items = w.meta.items;
      items.length = 0;
      const item = (x, y, name, baseId = 'skill_gem') => ({ uid: 800000 + 100 * y + x, baseId, name, x, y,
        ilvl: 5, tier: 1, rarity: 'common', baseRoll: 0, implicitRolls: [.5], affixes: [] });
      const art = (x, y, skillId, level, rarity) => ({ ...item(x, y, 'Art Memory'),
        gem: { kind: 'skill', skillId, level, rarity, sockets: [null] } });
      items.push(art(0,0,'firebolt',5,'rare'), art(1,0,'frost_nova',5,'magic'), art(2,0,'meteor',3,'magic'),
        art(3,0,'cleave',8,'rare'), art(4,0,'fireball',5,'legendary'), art(5,0,'shield_up',2,'common'),
        { ...item(6,0,'Inscription Memory','support_gem'), gem: { kind:'support', supportId:'brimstone_tithe', level:4 } },
        { ...item(7,0,'Ashen Coil','ring_mi_gnoll'), locked:true, rarity:'rare' },
        item(0,1,'Cerecloth Shroud','chest_mi_undead'), item(2,1,'Goblin Scrappers','boots_mi_goblin'));
      const other = ['war_cry','frostbolt','zeal','frost_nova','shield_up','cinderwisp','inferno','cleave','sunpiercer','eruption','fireball','ignite','detonation','volcano','backdraft'];
      other.forEach((id, i) => items.push(art(4 + i % 6, 1 + Math.floor(i / 6), id,
        i === 6 ? 5 : 1 + i % 3, ['common','magic','rare'][i % 3])));
      ui.toggleInventory(); ui.folioSync(); await Promise.resolve();
      window.pack = document.getElementById('inventory');
      pack.getAnimations().forEach(a => a.finish());
      window.find = pack.querySelector('.bag-search input');
      window.key = (target, key, init = {}) => target.dispatchEvent(new KeyboardEvent('keydown',
        { key, ...init, bubbles:true, cancelable:true }));
      window.current = () => Number(pack.querySelector('[data-find-match=current]')?.dataset.itemUid);
      window.searchBag = value => {
        find.value = value; find.dispatchEvent(new Event('input',{bubbles:true}));
        return [...pack.querySelectorAll('[data-find-match=yes],[data-find-match=current]')].map(t => Number(t.dataset.itemUid));
      };
      window.bagState = JSON.stringify(items);
      window.expand = pack.querySelector('.bag-find-toggle');
      window.drawer = pack.querySelector('.bag-search');
      if (!drawer.hidden || expand.getAttribute('aria-controls') !== drawer.id) throw Error('Missing folded search');
      window.checkHeader = () => {
        const x = pack.querySelector('.panel-x').getBoundingClientRect();
        const search = expand.getBoundingClientRect();
        const wallet = pack.querySelector('.inventory-wallet').getBoundingClientRect();
        const gap = x.left - search.right;
        if (gap < 0 || gap > 14 || Math.abs(x.top - search.top) > 1 ||
            (wallet.width && wallet.top < search.bottom && wallet.right > search.left))
          throw Error('Search must sit beside Close without covering the wallet: ' + JSON.stringify({x, search, wallet}));
      };
      checkHeader();
    });
    await capture('bag-folded');
    // Use the game's own virtual pointer, including its press/release and
    // synthetic menu clicks. A direct element.click() cannot test this path.
    await run(() => {
      __game.hold(true);
      __game.fakePad({ axes:[.7,0,0,0], buttons:Array(17).fill(0) }); __game.step(2);
      window.padClick = el => {
        if (!el) throw Error('Missing controller control');
        const r = el.getBoundingClientRect(), x = r.left + r.width/2, y = r.top + r.height/2;
        if (!el.contains(document.elementFromPoint(x,y))) throw Error('Controller target obscured: ' + el.outerHTML.slice(0,120));
        const pointer = __game.padPointer();
        pointer.place(x,y);
        const buttons = Array(17).fill(0); buttons[0] = 1;
        __game.fakePad({ axes:[0,0,0,0], buttons }); __game.step(2);
        __game.fakePad({ axes:[0,0,0,0], buttons:Array(17).fill(0) }); __game.step(2);
        if (!pointer.active) throw Error('Inactive pad pointer');
      };
      padClick(expand);
      if (drawer.hidden || expand.getAttribute('aria-expanded') !== 'true') throw Error('Pad expand');
    });
    await capture('bag-controller-open');
    await run(() => {
      padClick(find);
      window.tapKey = key => padClick([...drawer.querySelectorAll('[data-key]')].find(el => el.dataset.key === key));
      for (const c of 'tag:') tapKey(c);
    });
    await capture('bag-controller-tag');
    await run(() => {
      for (const c of 'fire') tapKey(c);
      if (find.value !== 'tag:fire') throw Error('Pad query failed: ' + find.value);
    });
    await capture('bag-controller');
    await run(() => {
      for (const c of ' lvl:6') tapKey(c);
      tapKey('back'); tapKey('5');
    });
    await capture('bag-controller-level');
    await run(() => {
      tapKey('done');
      if (find.value !== 'tag:fire lvl:5' || !drawer.querySelector('.bag-find-keys').hidden) throw Error('Pad edits');
      padClick(drawer.querySelector('[data-find=next]'));
      if (current() !== 800004) throw Error('Pad Next');
    });
    await capture('bag-controller-result');
    await run(() => {
      padClick(expand);
      if (!drawer.hidden || current() !== 800004 || expand.querySelector('span').textContent !== '3')
        throw Error('Collapse lost highlights or count');
      checkHeader();
    });
    await capture('bag-folded-active');
    await run(() => {
      padClick(expand);
      if (find.value !== 'tag:fire lvl:5') throw Error('Lost folded query');
      padClick(drawer.querySelector('[data-find=clear]'));
      padClick(drawer.querySelector('[data-find=help]'));
      padClick(drawer.querySelector('[data-add-filter="tag:fire"]'));
      if (find.value !== 'tag:fire') throw Error('Pad tag picker');
      padClick(drawer.querySelector('[data-find=clear]'));
      padClick(expand);
      __game.fakePad(null); __game.padPointer().retire(); __game.hold(false);
      if (key(document.body, 'f', {ctrlKey:true}) || document.activeElement !== find) throw Error('Ctrl+F did not focus search');
    });
    const search = text => run(text => searchBag(text), text);
    await capture('bag-default');
    assert.deepEqual(await search('type:art tag:fire lvl:5'), [800000,800004,800204]);
    await capture('bag-matches');
    assert.equal(await run(() => { key(find, 'Enter'); return current(); }), 800004);
    assert.equal(await run(() => { key(find, 'Enter', {shiftKey:true}); return current(); }), 800000);
    assert.equal(await run(() => { pack.querySelector('[data-find=prev]').click(); return current(); }), 800204);
    assert.deepEqual(await search('fIrEbOlT'), [800000]);
    assert.deepEqual(await search('"frost nova"'), [800001,800107]);
    assert.deepEqual(await search('tag:fire|cold lvl:>=5 -tag:aoe'), [800000,800204]);
    assert.deepEqual(await search('tag:fire type:inscription lvl:2..4'), [800006]);
    assert.deepEqual(await search('rarity:legendary lvl:5'), [800004]);
    assert.deepEqual(await search('tag:fire tag:channel'), [800204]);
    assert.deepEqual(await search('base:fang name:ashen ilvl:5 locked:yes'), [800007]);
    assert.deepEqual(await search("impaler's"), [800007]);
    assert.deepEqual(await search('mod:bleed tag:jewelry'), [800007]);
    assert.deepEqual(await search('lvl:5 type:gear'), []);
    assert.deepEqual(await search('[.*('), []);
    assert.equal(await run(() => pack.querySelector('.bag-search output').textContent), 'No matches');
    for (const text of ['lvl:abc', 'rar:rare', '"unfinished', 'tag:']) {
      assert.deepEqual(await search(text), []);
      assert(await run(() => find.getAttribute('aria-invalid') === 'true' && !pack.querySelector('[data-find-match]')));
    }
    await run(() => {
      if (bagState !== JSON.stringify(w.meta.items)) throw Error('Search changed inventory data');
      find.focus(); key(find,'Escape');
      if (find.value || !ui.inventoryOpen || pack.querySelector('[data-find-match]')) throw Error('Esc did not clear');
      pack.querySelector('[data-find=help]').click();
    });
    await capture('bag-help');
    await run(() => {
      const check = (ok, message) => { if (!ok) throw Error(message); };
      const tag = pack.querySelector('[data-add-filter="tag:fire"]');
      const count = Number(tag.querySelector('span').textContent);
      tag.click();
      check(find.value === 'tag:fire' && count === pack.querySelectorAll('[data-find-match=yes],[data-find-match=current]').length,
        'Discovery count disagreed with tag matches');
      searchBag(''); pack.querySelector('[data-find=help]').click();
      pack.querySelector('[data-add-filter="type:art"]').click();
      check(find.value === 'type:art' && document.activeElement === find, 'Example not inserted');
      searchBag('name:ashen'); const tile = pack.querySelector('[data-find-match=current]');
      const ring = w.meta.items.find(i => i.uid === 800007);
      ring.name = 'Rainfall'; ui.refreshInventory(true);
      check(!current() && tile.isConnected, 'Live rename left a stale match');
      searchBag('lvl:5'); const fire = w.meta.items[0]; fire.gem.level = 6;
      ui.refreshInventory(true);
      check(document.activeElement === find && find.value === 'lvl:5' && current() === 800001, 'Redraw lost focus or level');
      const scroll = pack.querySelector('.inv-scroll');
      const last = [...pack.querySelectorAll('[data-bag-grid] [data-cell]')].at(-1).dataset.cell.split(':').map(Number);
      ring.x = last[0]; ring.y = last[1]; ui.refreshInventory();
      scroll.style.maxHeight = '115px';
      searchBag('rainfall');
      const r = pack.querySelector('[data-find-match=current]').getBoundingClientRect(), s = scroll.getBoundingClientRect();
      check(r.top >= s.top - 1 && r.bottom <= s.bottom + 1, 'Offscreen match was not revealed');
      scroll.style.maxHeight = ''; scroll.scrollTop = 0;
      const frame = scroll.parentElement;
      const wallet = pack.querySelector('.inventory-wallet');
      const chip = document.createElement('span');
      chip.textContent = 'Essence 123';
      wallet.append(chip);
      for (const width of [320, 480, 640]) {
        pack.style.width = width + 'px';
        checkHeader();
        frame.style.width = width + 'px';
        searchBag('tag:fire');
        const bar = pack.querySelector('.bag-search');
        check(bar.scrollWidth <= bar.clientWidth + 1 && find.clientWidth > 85, 'Narrow search overflow ' + width);
      }
      chip.remove();
      pack.style.width = frame.style.width = '';
      ui.toggleInventory(); ui.toggleInventory();
      check(drawer.hidden && !find.value && !pack.querySelector('[data-find-match]'), 'Close left a stale filter');
      expand.click();
      searchBag('firebolt');
      __game.addAlly();
      const guest = w.seats.find(s => s !== w.localSeat);
      guest.couch = { side: 'left', pad:1 }; guest.meta.items = [{ ...ring, uid:fire.uid, x:0, y:0 }];
      ui.toggleInventory(guest.id);
      const guestFind = pack.querySelector('.bag-search input');
      check(guestFind !== find && !guestFind.value && !pack.querySelector('[data-find-match]'), 'Co-op search leaked');
      pack.querySelector('.bag-find-toggle').click();
      guestFind.value = 'rainfall'; guestFind.dispatchEvent(new Event('input'));
      check(current() === fire.uid, 'Guest matching read the previous inventory');
    });
    assert.equal(await run(() => __game.crash().fatal), null);
    console.log('Bag filters, folded search, controller typing, navigation, redraws, layout and owner isolation passed.');
  } finally { clearTimeout(timer); win.destroy(); server.server.close(); }
}).then(() => app.exit(0), err => { console.error(err); app.exit(1); });
