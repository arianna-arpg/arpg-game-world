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
  const boot = async (classId = 'warrior') => {
    await win.loadURL(server.url);
    await run(async classId => {
      await __game.hydrated();
      __game.account().ledger.prologue_lived = 1;
      __game.account().ledger.mireille_flasks_filled = 1;
      __game.devStartRun(classId);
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
      window.leaf = id => document.getElementById(id).getAnimations().find(a => a.animationName === (id === 'skills-panel' ? 'arts-unroll' : 'character-first-open'));
    },classId);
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
    assert(await run(async () => {
      const ui = __game.ui, clock = opening();
      pack.querySelector('[data-characterflap]').click(); ui.folioSync(); await Promise.resolve();
      const result = clock === opening() && !!leaf('char-sheet');
      ui.toggleInventory(); ui.toggleInventory(); ui.folioSync();
      await Promise.resolve();
      return result && !opening() && !pack.hasAttribute('data-pack-opening') && ui.charSheetOpen
        && !leaf('char-sheet') && !document.querySelector('.character-entrance');
    }));
    assert(await run(() => {
      __game.devStartRun('warrior'); __game.ui.hideAll(); __game.ui.toggleInventory();
      return __game.ui.inventoryOpen && !opening();
    }), 'Another run in the same client keeps the opening spent');
    for (const [hero,affinity] of Object.entries({
      sentinel:'fortitude',berserker:'prowess',warrior:'strength',magician:'intelligence',necromancer:'wisdom',
      ranger:'dexterity',rogue:'finesse',warlord:'charisma',cleric:'willpower',
    })) {
      stage = 'Character engraving for ' + hero;
      await boot(hero);
      await run(async (affinity,hero) => {
        const ui = __game.ui;
        if (hero === 'necromancer') {
          ui.showWardrobe(); document.querySelector('[data-wd-interface]').click();
          document.querySelector('[data-interface-template="brass-ledger"]').click();
          for (const selector of ['[data-interface-save]','[data-interface-back]','[data-wd-back]'])
            document.querySelector(selector).click();
        }
        ui.toggleCharSheet(); ui.folioSync(); await Promise.resolve();
        const page = document.getElementById('char-sheet'), film = leaf(page.id);
        const layer = page.querySelector('.character-entrance'), stamp = layer?.querySelector('.ce-engraving');
        if (!film || layer?.dataset.affinity !== affinity) throw Error('Unexpected engraving for '+hero);
        if (hero === 'necromancer' && page.dataset.uiFinish !== 'ledger') throw Error('Missing Wardrobe template');
        film.pause(); await film.ready;
        const t = value => { film.currentTime = value * film.effect.getTiming().duration; };
        const visible = el => Number(getComputedStyle(el).opacity);
        const sheet = page.querySelector('[data-frame-content]');
        const poses = () => Array.from(stamp.querySelectorAll('.ce-actor'), actor => getComputedStyle(actor).transform).join('|');
        t(.1);
        if (!visible(page) || visible(stamp) || visible(sheet)) throw Error('Frame should precede both engraving and stats');
        t(.31); const before = poses();
        t(.48);
        const sparks = stamp.querySelector('.ce-spark');
        if (before === poses() || visible(stamp) < .99 || visible(sheet) || (sparks && !visible(sparks)))
          throw Error('Engraving did not move and strike before content: '+hero);
        const part = selector => stamp.querySelector(selector);
        const style = selector => getComputedStyle(part(selector));
        if (affinity === 'dexterity') {
          const tail = () => new DOMPoint(-26,0).matrixTransform(part('.ce-nocked .ce-actor').getScreenCTM());
          const string = () => new DOMPoint(-25,0).matrixTransform(part('.ce-bowstring').getScreenCTM());
          t(.235); const nock = tail().x; t(.395); const draw = tail().x;
          if (Math.abs(draw-string().x)>4 || nock-draw<18) throw Error('Arrow and string must draw back together');
          t(.48); if (tail().x-draw < 48 || Math.abs(string().x-nock)>4) throw Error('String must return as the arrow flies');
        } else if (affinity === 'finesse') {
          t(.28); if (visible(part('.ce-smoke')) < .8 || visible(part('.ce-ambush')) !== 0) throw Error('Smoke should conceal the dagger');
          t(.55); if (visible(part('.ce-smoke')) !== 0 || visible(part('.ce-ambush')) !== 1) throw Error('Dagger should emerge from the smoke');
        } else if (affinity === 'willpower') {
          t(.24); const early = [...stamp.querySelectorAll('.ce-letter')].map(visible), ink = style('.ce-bindrune').strokeDashoffset;
          t(.56); if (!early.some(v=>v===0) || !early.some(v=>v>0) || ![...stamp.querySelectorAll('.ce-letter')].every(e=>visible(e)===1)
            || style('.ce-bindrune').strokeDashoffset === ink) throw Error('Runes must inscribe in succession');
        } else if (affinity === 'charisma') {
          t(.24); const lifted = style('.ce-note').transform, aura = style('.ce-aura').transform;
          t(.61); if (lifted===style('.ce-note').transform || aura===style('.ce-aura').transform
            || visible(part('.ce-note')) < .9) throw Error('Notes should rise as the aura expands');
        } else if (affinity === 'prowess') {
          t(.46); const blade = part('.ce-actor'), edge = new DOMPoint(-32,-52).matrixTransform(blade.getScreenCTM());
          const flash = new DOMPoint(0,0).matrixTransform(part('.ce-echo').getScreenCTM());
          if (Math.hypot(edge.x-flash.x,edge.y-flash.y)>3) throw Error('Strike sparks belong on the cutting edge');
        }
        if (getComputedStyle(stamp).getPropertyValue('--inv-light') !== getComputedStyle(sheet).getPropertyValue('--inv-light'))
          throw Error('Engraving lost the sheet palette');
        page.querySelector('[data-statshowall]').click(); ui.refreshCharSheet();
        page.scrollTop = 90;
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        if (!layer.isConnected || film !== leaf(page.id) || Math.abs(layer.getBoundingClientRect().top - page.getBoundingClientRect().top) > 3
          || Math.abs(layer.querySelector('.ce-stage').offsetHeight - page.clientHeight) > 1)
          throw Error('Scrolled or refreshed sheet misplaced the engraving: '+JSON.stringify({hero,connected:layer.isConnected,
            same:film === leaf(page.id),layerTop:layer.getBoundingClientRect().top,pageTop:page.getBoundingClientRect().top,
            stage:layer.querySelector('.ce-stage').offsetHeight,viewport:page.clientHeight}));
        t(.84); if (visible(stamp) || !(visible(sheet) > 0 && visible(sheet) < 1)) throw Error('Missing handoff to live stats');
        const scroll = page.scrollTop, height = page.scrollHeight;
        const finished = new Promise(resolve => film.addEventListener('finish',resolve,{once:true}));
        if (hero === 'sentinel') page.dispatchEvent(new Event('pointerdown'));
        else film.finish();
        await finished;
        if (layer.isConnected || page.hasAttribute('data-character-opening') || visible(sheet) !== 1 ||
          scroll !== page.scrollTop || height !== page.scrollHeight) throw Error('Settling changed layout or retained the engraving');
        ui.toggleCharSheet(); ui.toggleCharSheet(); ui.folioSync(); await Promise.resolve();
        if (leaf(page.id) || !ui.charSheetOpen) throw Error('Reopening Character replayed the entrance');
      },affinity,hero);
    }
    for (const full of [false,true]) {
      stage = 'Passive Tree ' + (full ? 'full-window shortcut' : 'docked ribbon');
      await boot(full ? 'necromancer' : 'magician');
      await run(async full => {
        const ui = __game.ui;
        if (full) __game.world().grantVocation('gravebinder',__game.world().localSeat);
        __game.settings().passiveTreeFullWindow = full;
        if (full) ui.toggleTree();
        else { ui.toggleInventory(); ui.folioSync(); pack.querySelector('[data-passiveflap]').click(); }
        ui.folioSync(); await Promise.resolve();
        const panel = document.getElementById('passive-tree'), viewport = panel.querySelector('.tree-viewport');
        const veil = viewport?.querySelector('.passive-entrance'), film = veil?.getAnimations()[0];
        if (!film || full !== ui.treeFullWindow) throw Error('Missing visible passive entrance');
        film.pause(); await film.ready;
        const progress = t => { film.currentTime = t * film.effect.getTiming().duration; };
        const fog = veil.querySelector('.pe-terrain'), banks = [...fog.querySelectorAll('.pe-bank')];
        const opacity = (el,pseudo) => Number(getComputedStyle(el,pseudo).opacity);
        const box = viewport.getBoundingClientRect(), art = viewport.querySelector('.passive-tree-art-image').getBoundingClientRect();
        if (viewport.querySelector('.passive-tree-art').dataset.artId !== (full ? 'gravebinder' : 'magician'))
          throw Error('Opening should use the active catalogue painting');
        const center = box.x + parseFloat(veil.style.getPropertyValue('--pe-x')) * box.width / 100;
        if (Math.abs(center-art.x-art.width/2)>2 || getComputedStyle(veil).pointerEvents !== 'none') throw Error('Fog must follow the selected art');
        progress(0); if (opacity(veil,'::after') < .98) throw Error('First frame should be veiled');
        progress(.35); const first = getComputedStyle(banks[0]).transform;
        if (opacity(veil,'::after') > .12 || opacity(fog,'::before') < .95) throw Error('Portrait should surface before the outer map');
        progress(.81); const density = banks.map(b=>opacity(b));
        if (Math.max(...density)-Math.min(...density)<.4 || first===getComputedStyle(banks[0]).transform)
          throw Error('Fog banks must drift and clear separately');
        ui.refreshTree(); if (!veil.isConnected) throw Error('An ordinary refresh interrupted the reveal');
        const finished = new Promise(r=>film.addEventListener('finish',r,{once:true}));
        if (full) panel.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',bubbles:true})); else film.finish();
        await finished;
        if (veil.isConnected || panel.hasAttribute('data-passive-opening')) throw Error('Passive reveal did not clean up');
        ui.closeTree(); ui.toggleTree(); ui.folioSync(); await Promise.resolve();
        if (panel.querySelector('.passive-entrance') || !ui.treeOpen) throw Error('Passive entrance replayed');
      },full);
    }
    stage = 'Character sheet owner';
    await boot();
    assert(await run(async () => {
      const ui = __game.ui, w = __game.world();
      __game.addAlly(); const guest = w.seats.find(p => p !== w.localSeat);
      guest.couch = {side:'left',pad:1}; ui.toggleCharSheet(guest.id); ui.folioSync(); await Promise.resolve();
      return guest.meta.classDef.id === 'magician' && ui.charSheetOwnerSeat() === guest
        && document.querySelector('.character-entrance')?.dataset.affinity === 'intelligence';
    }), 'Guest sees the engraving for their own class');
    await media('reduce');
    await run(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert(await run(() => !leaf('char-sheet') && !document.querySelector('.character-entrance')
      && getComputedStyle(document.querySelector('#char-sheet > [data-frame-content]')).opacity === '1'),
      'Changing motion preference releases the engraving and reveals the sheet');
    await media('no-preference');
    stage = 'Arts shortcut and interrupted first entrance';
    await boot();
    await run(async () => {
      const ui = __game.ui, world = __game.world(), sealed = world.panelSealed;
      world.panelSealed = id => id === 'inventory' ? 'Sealed' : sealed.call(world,id);
      ui.toggleBuildPanel(); ui.folioSync(); await Promise.resolve(); world.panelSealed = sealed;
      if (ui.inventoryOpen || leaf('skills-panel')) throw Error('Refused Arts opening played');
      ui.toggleBuildPanel(); ui.folioSync(); await Promise.resolve();
      if (!opening() || !leaf('skills-panel')) throw Error('First direct Arts opening did not play both entrances');
      pack.querySelector('[data-characterflap]').click(); ui.folioSync();
      if (leaf('skills-panel')) throw Error('Shelved Arts still animating');
      pack.querySelector('[data-buildflap]').click(); ui.folioSync(); await Promise.resolve();
      if (leaf('skills-panel')) throw Error('Interrupted Arts opening replayed');
    });
    stage = 'whole Arts scroll from the ribbon';
    await boot();
    await run(async () => {
      const ui = __game.ui;
      ui.toggleInventory(); ui.folioSync();
      const bagClock = opening();
      const settled = new Promise(resolve => bagClock.addEventListener('finish',resolve,{once:true}));
      bagClock.finish(); await settled;
      if (opening() || pack.hasAttribute('data-pack-opening')) throw Error('Settled bag retained its entrance');
      pack.querySelector('[data-characterflap]').click(); ui.folioSync();
      if (leaf('skills-panel')) throw Error('Selecting Character spent Arts entrance');
      pack.querySelector('[data-buildflap]').click(); ui.folioSync(); await Promise.resolve();
      const page = document.getElementById('skills-panel'), clock = leaf(page.id);
      if (!clock) throw Error('Missing first Arts ribbon entrance');
      clock.pause(); await clock.ready;
      const sample = t => {
        clock.currentTime = t * clock.effect.getTiming().duration;
        const roll = getComputedStyle(page,'::after'), r = page.getBoundingClientRect();
        const entry = page.querySelector('.skill-entry'), rect = entry.getBoundingClientRect();
        return { width:parseFloat(roll.width), edge:parseFloat(roll.top), side:page.dataset.artsOpening,
          mask:getComputedStyle(page).maskImage, panelWidth:r.width,panelHeight:r.height,top:r.top,
          bounds:[r.x,r.y,r.width,r.height,rect.x,rect.y,page.querySelector('.build-rack').getBoundingClientRect().top],
          hit:entry.contains(document.elementFromPoint(rect.x+12,rect.y+12)) };
      };
      const seam = pack.querySelector('[data-buildflap]').getBoundingClientRect();
      const start = sample(0), bar = sample(.24), mid = sample(.57), end = sample(.99);
      if (start.mask==='none' || start.side!=='right' || start.width>15 ||
          Math.abs(start.top+start.edge-7 - (seam.top+seam.height/2))>3 ||
          bar.width < .98*bar.panelWidth || bar.edge>17 || mid.edge<=bar.edge || mid.edge>=end.edge ||
          end.edge < .98*end.panelHeight) throw Error('Whole-pane reveal: '+JSON.stringify({start,bar,mid,end}));
      if (String(start.bounds)!==String(end.bounds) || !end.hit) throw Error('Arts controls moved or obscured');
      const oldList = page.querySelector('.build-scroll');
      __game.devGrantSkill('firebolt',10,3); ui.refreshInventory();
      if (oldList.isConnected || leaf(page.id)!==clock) throw Error('Skill update restarted opening');
      clock.play(); await new Promise(resolve => clock.addEventListener('finish',resolve,{once:true}));
      if (getComputedStyle(page).maskImage!=='none' || page.hasAttribute('data-arts-opening'))
        throw Error('Settled scroll still covering Arts');
      ui.toggleInventory(); ui.toggleInventory(); ui.folioSync(); await Promise.resolve();
      if (!ui.skillsPaneOpen || leaf(page.id)) throw Error('Restoring Arts replayed the entrance');
      __game.devStartRun('warrior'); ui.hideAll(); ui.toggleBuildPanel(); ui.folioSync(); await Promise.resolve();
      if (!ui.skillsPaneOpen || leaf(page.id)) throw Error('New run in the same client replayed the entrance');
    });
    stage = 'page and ribbon presentation contract';
    await boot();
    await run(async () => {
      const ui = __game.ui;
      ui.toggleBuildPanel(); ui.folioSync();
      const page = ui.inventoryPages.entries().find(entry => entry.id==='skills').el;
      const tab = pack.querySelector('[aria-controls~="'+page.id+'"]');
      // Model a renamed extension surface before the first painted frame.
      page.id = 'alternate-arts-page';
      tab.setAttribute('aria-controls',page.id);
      tab.removeAttribute('data-buildflap');
      await Promise.resolve();
      const clock = page.getAnimations().find(a => a.animationName==='arts-unroll');
      if (!clock || page.dataset.artsOpening!=='right') throw Error('Opening depends on a private page or ribbon selector');
      clock.pause(); await clock.ready;
      clock.currentTime = .999 * clock.effect.getTiming().duration;
      const extra = document.createElement('button');
      extra.textContent = 'Extension content';
      page.replaceChildren(extra);
      for (const height of [180,360]) {
        page.style.height = height+'px';
        const r = page.getBoundingClientRect(),edge = parseFloat(getComputedStyle(page,'::after').top);
        if (!Number.isFinite(edge) || Math.abs(r.height-height)>4 || Math.abs(edge-r.height)>4
            || !page.contains(extra) || !page.getAnimations().includes(clock))
          throw Error('Opening lost the current page after a content or height change');
      }
      clock.finish();
    });
    stage = 'compact ribbon and transient selection';
    win.setContentSize(820,650);
    await boot();
    await run(async () => {
      const ui = __game.ui, page = document.getElementById('skills-panel');
      ui.toggleInventory(); ui.folioSync();
      const select = key => { pack.querySelector('[data-'+key+'flap]').click(); ui.folioSync(); };
      select('build'); select('character'); await Promise.resolve();
      if (leaf(page.id)) throw Error('A transient selection spent the Arts entrance');
      select('build'); await Promise.resolve();
      const clock = leaf(page.id), tab = pack.querySelector('[data-buildflap]').getBoundingClientRect();
      if (!clock || page.dataset.artsOpening!=='left' || Math.abs(tab.right-page.getBoundingClientRect().left)>3)
        throw Error('Compact Arts scroll must extend from its left-hand ribbon');
      ui.toggleInventory(); ui.folioSync(); ui.toggleInventory(); ui.folioSync(); await Promise.resolve();
      if (!ui.skillsPaneOpen || leaf(page.id) || page.hasAttribute('data-arts-opening'))
        throw Error('Closing Inventory during the entrance must spend it');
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
    await run(async () => {
      __game.ui.toggleBuildPanel(); __game.ui.folioSync(); await Promise.resolve();
      if (!opening() || !leaf('skills-panel')) throw Error('Missing first Arts shortcut entrance after reload');
    });
    await media('reduce');
    await run(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert(await run(() => !opening() && !leaf('skills-panel') && !document.getElementById('skills-panel').hasAttribute('data-arts-opening')));
    assert(await run(async () => {
      __game.ui.toggleCharSheet(); __game.ui.folioSync(); await Promise.resolve();
      return __game.ui.charSheetOpen && !leaf('char-sheet') && !document.querySelector('.character-entrance');
    }), 'Reduced motion also skips the Character entrance');
    assert(await run(async () => {
      __game.ui.toggleTree(); __game.ui.folioSync(); await Promise.resolve();
      return __game.ui.treeOpen && !document.querySelector('.passive-entrance');
    }), 'Reduced motion opens the full tree immediately');
    await boot();
    await run(async () => {
      __game.ui.toggleBuildPanel(); __game.ui.folioSync(); await Promise.resolve();
      if (opening() || leaf('skills-panel') || getComputedStyle(pack.querySelector('[data-pack-layer=bag]')).opacity!=='1')
        throw Error('Reduced motion should open the full workspace immediately');
    });
    await media('no-preference');
    assert(await run(async () => {
      __game.ui.toggleInventory(); __game.ui.toggleInventory(); __game.ui.folioSync(); await Promise.resolve();
      return __game.ui.skillsPaneOpen && !leaf('skills-panel');
    }), 'Restoring motion must not replay a skipped entrance');
    console.log('PASS Inventory entrance, attribute choreography, Passive Tree class and Vocation fog, guest ownership, Arts unroll, stable controls, redraws, page switches, unlocked and moved ribbons, scaling and reduced motion');
  } finally { clearTimeout(timeout); win.destroy(); server.server.close(); }
}).then(() => app.exit(0), error => { console.error(error); app.exit(1); });
