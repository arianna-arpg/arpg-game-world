// Production panel focus and departure, with isolated saves and a hidden window.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { startGameServer } = require('../launcher/server.cjs');
const dir = path.join(__dirname, 'reports');
fs.mkdirSync(dir, { recursive: true });
app.setPath('userData', path.join(dir, 'bounty-focus-profile-' + process.pid));
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const timer = setTimeout(() => app.exit(1), 55000);
  const server = await startGameServer({ root: path.resolve(__dirname, '../dist'), savesDir: path.join(dir, 'bounty-focus-saves-' + process.pid) });
  const win = new BrowserWindow({ show: false, width: 1400, height: 1000, webPreferences: { offscreen: true, backgroundThrottling: false } });
  const errors = [];
  win.webContents.on('console-message', (_event, level, message) => { if (level >= 3) errors.push(message); });
  const run = async source => {
    const result = await win.webContents.executeJavaScript(`(() => { try { return { value: ${source} }; } catch (e) { return { error: e.stack }; } })()`);
    if (result.error) throw new Error(result.error);
    return result.value;
  };
  try {
    await win.loadURL(server.url);
    // Let boot's asynchronous account/save hydration settle before authoring
    // the isolated town fixture (otherwise it can lose its unlocked board).
    await new Promise(resolve => setTimeout(resolve, 1000));
    await run(`(() => {
      Object.defineProperty(navigator, 'getGamepads', { value: () => [] });
      __game.account().ledger.prologue_lived = 1;
      __game.devStartRun('warrior'); __game.ui.hideAll();
      const w = __game.world(); w.account.features.add('bounty_board');
      w.loadZone('crossroads'); w.completedObjectives.add('crossroads'); w.loadZone('lastlight');
      // Freeze simulation, while exercising the real per-frame UI and dwell dispatcher.
      w.update = () => {};
      window.boardAt = w.bountyBoardsHere().find(b => b.id === 'lastlight');
      // Use a reachable approach cell, not the solid board prop's own cell.
      const candidates = [w.townSeat('bounty_board')];
      for (let radius = 16; radius <= 112; radius += 16) {
        for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8)
          candidates.push({ x: boardAt.pos.x + Math.cos(angle) * radius, y: boardAt.pos.y + Math.sin(angle) * radius });
      }
      w.player.tier = boardAt.tier;
      // The input pass still applies body collision even with world.update frozen.
      // A reachable point may overlap scenery and get pushed out of dwell range.
      window.boardApproach = candidates.map(p => w.findFreeSpot(p, w.player.radius, boardAt.tier)).find(p => {
        Object.assign(w.player.pos, p);
        return !w.pointInSolid(p.x, p.y, w.player.radius, boardAt.tier) && w.nearBountyBoard();
      });
      if (!boardApproach) throw new Error('board has no reachable approach');
      Object.assign(w.player.pos, boardApproach);
      w.armBountyBoard('lastlight'); __game.ui.folioSync();
    })()`);
    for (const [width, height] of [[1400, 1000], [1000, 720]]) {
      win.setContentSize(width, height);
      await new Promise(r => setTimeout(r, 100));
      for (const page of ['passives', 'skills', 'skilltree']) {
        const result = await run(`(() => {
          const ui = __game.ui, w = __game.world();
          const must = (ok, why) => { if (!ok) throw new Error(why); };
          ui.hideAll(); ui.folioSync();
          Object.assign(w.player.pos, boardApproach); w.player.tier = boardAt.tier;
          ui.toggleInventory(); ui.folioSync(); // settle the remembered drawer before the next user action
          let id = ${JSON.stringify(page)}, el;
          if (id === 'passives') { ui.inventoryPages.request('passives', w.localSeat.id, 'show'); el = document.getElementById('passive-tree'); }
          else if (id === 'skills') {
            if (!ui.skillsOpen) ui.toggleBuildPanel();
            ui.folioSync(); ui.folio.front('skills'); el = document.getElementById('skills-panel');
          } else {
            const skill = [...w.localSeat.meta.knownSkills.values()].find(s => s.def.tree);
            must(skill, 'starting class needs a skill tree');
            // This focus fixture must own the current skill-tree access gates.
            w.account.ledger.odyssey_stage_2 = 1;
            w.account.memorySecondary.add('skill:' + skill.def.id);
            w.account.memoryProven.add('skill:' + skill.def.id);
            must(!w.memorySecondaryRefusal(skill.def.id), 'fixture must awaken its selected skill');
            ui.openSkillTree(skill.def.id); id = 'skilltree:' + skill.def.id;
            el = ui.skillTreePanes.get(skill.def.id).el;
          }
          ui.folioSync();
          must(ui.folio.bookFor(id)?.front === id, 'fixture must start with ' + id + ' selected');
          const before = el.innerHTML, rect = el.getBoundingClientRect().toJSON();
          el.scrollTop = 40; const scroll = el.scrollTop;
          const focus = el.querySelector('button'); focus?.focus();
          must(w.nearBountyBoard(), 'fixture reach before dwell: '+JSON.stringify({pos:w.player.pos,tier:w.player.tier,approach:boardApproach,board:boardAt,live:w.bountyBoardsHere()}));
          w.bountyDwellSeatId = w.localSeat.id; w.bountyDwellBoardId = 'lastlight';
          w.bountyDwellRequested = true; __game.step(2);
          const playerBook = ui.folio.bookFor(id), npcBook = ui.folio.bookFor('bounties');
          must(ui.bountiesOpen && playerBook?.front === id && npcBook?.front === 'bounties' && playerBook.key !== npcBook.key,
            'dwell must keep ' + id + ' active in its independent player book: ' + JSON.stringify({ width: innerWidth, open: ui.bountiesOpen, near: w.nearBountyBoard(), playerBook, npcBook, views: ui.folio.views(), escape: ui.escapeMenuOpen }));
          must(!el.classList.contains('folio-shelved') && !document.getElementById('bounty-menu').classList.contains('folio-shelved'), 'both independent groups display their active fronts');
          must(el.innerHTML === before && el.scrollTop === scroll, 'dwell must preserve page content and scroll');
          must(!focus || document.activeElement === focus, 'dwell must preserve keyboard focus');
          const after = el.getBoundingClientRect();
          must(Math.abs(after.x - rect.x) < 1 && Math.abs(after.y - rect.y) < 1, 'dwell must preserve page position');
          // Leaving closes the board and stops its refresh timer while the player page survives.
          w.player.pos.x = boardAt.pos.x + 1000; __game.step(2);
          must(!ui.bountiesOpen && ui.bountyTicker === null, 'board must close on departure');
          must(ui.folio.bookFor(id)?.front === id && !ui.folio.bookFor('bounties'), 'page must survive departure');
          // A queued request at the old board is rejected before rendering.
          w.bountyDwellRequested = true; __game.step(2);
          must(!ui.bountiesOpen, 'stale dwell must not reopen a distant board');
          return { page: id, playerBook: ui.folio.bookFor(id), rect };
        })()`);
        fs.writeFileSync(path.join(dir, `bounty-focus-${page}-${width}.json`), JSON.stringify(result, null, 2));
        for (let attempt = 0; attempt < 3; attempt++) {
          await win.webContents.executeJavaScript(`new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))`);
          try {
            fs.writeFileSync(path.join(dir, `bounty-focus-${page}-${width}.png`), (await win.webContents.capturePage()).toPNG());
            break;
          } catch (err) {
            if (!String(err).includes('UnknownVizError') || attempt === 2) throw err;
            await new Promise(r => setTimeout(r, 120));
          }
        }
      }
      // Within the NPC station group itself, board dwell still arrives quietly behind an active station book.
      await run(`(() => {
        const ui = __game.ui, w = __game.world();
        const must = (ok, why) => { if (!ok) throw new Error(why); };
        ui.hideAll(); ui.folioSync();
        Object.assign(w.player.pos, boardApproach); w.player.tier = boardAt.tier;
        const testFont = { pos: { ...boardApproach }, tier: boardAt.tier };
        w.fonts.push(testFont);
        try {
          ui.showFont(); ui.folioSync();
          must(ui.fontOpen && ui.folio.bookFor('font')?.front === 'font', 'fixture must front font');
          const fontEl = document.getElementById('font-menu'), rect = fontEl.getBoundingClientRect().toJSON();
          w.bountyDwellSeatId = w.localSeat.id; w.bountyDwellBoardId = 'lastlight';
          w.bountyDwellRequested = true; __game.step(2);
          const book = ui.folio.bookFor('bounties');
          must(ui.bountiesOpen && book?.front === 'font', 'dwell must keep active NPC station fronted: ' + JSON.stringify({ width: innerWidth, book, views: ui.folio.views() }));
          must(document.getElementById('bounty-menu').classList.contains('folio-shelved'), 'board must be shelved behind active NPC station');
          const after = fontEl.getBoundingClientRect();
          const tab = document.querySelector('[data-folio-tab="bounties"]');
          must(tab?.getAttribute('aria-selected') === 'false', 'board must have an inactive NPC tab');
          const strip = tab.parentElement.getBoundingClientRect();
          must(Math.abs(strip.x - after.x) < 2 && Math.abs(strip.width - after.width) < 2 && Math.abs(after.x - rect.x) < 1, 'tab strip must follow active NPC panel');
          w.player.pos.x = boardAt.pos.x + 1000; Object.assign(testFont.pos, w.player.pos); __game.step(2);
          must(!ui.bountiesOpen && ui.bountyTicker === null && ui.folio.bookFor('font')?.front === 'font', 'hidden board must close on departure without closing active station');
          Object.assign(w.player.pos, boardApproach); Object.assign(testFont.pos, boardApproach);
          ui.showBounties(undefined, 'lastlight'); ui.folioSync();
          document.querySelector('[data-folio-tab="bounties"]').click();
          must(ui.folio.bookFor('font')?.front === 'bounties', 'click must select board tab');
          w.player.pos.x = boardAt.pos.x + 1000; Object.assign(testFont.pos, w.player.pos); __game.step(2);
          must(!ui.bountiesOpen && ui.folio.bookFor('font')?.front === 'font', 'selected board departure must restore prior NPC station');
          Object.assign(w.player.pos, boardApproach); Object.assign(testFont.pos, boardApproach);
          ui.showBounties(undefined, 'lastlight'); ui.menuVerbs().bounties.open(); ui.folioSync();
          must(ui.folio.bookFor('font')?.front === 'bounties', 'menu choice must front board');
        } finally {
          const ix = w.fonts.indexOf(testFont);
          if (ix >= 0) w.fonts.splice(ix, 1);
          ui.hideAll(); ui.folioSync();
        }
      })()`);
    }
    await run(`(() => {
      const ui = __game.ui, w = __game.world();
      const must = (ok, why) => { if (!ok) throw new Error(why); };
      ui.hideAll(); ui.folioSync(); Object.assign(w.player.pos, boardApproach);
      ui.showBounties(undefined, 'lastlight'); ui.folioSync();
      must(ui.bountiesOpen && ui.folio.bookFor('bounties')?.front === 'bounties', 'board alone must display immediately');
      must(document.getElementById('bounty-menu').getBoundingClientRect().width > 0, 'solo board must be drawn');
      w.loadZone('crossroads'); __game.step(2);
      must(!ui.bountiesOpen && ui.bountyTicker === null, 'zone change must close the board');
      w.bountyDwellRequested = true; __game.step(2);
      must(!ui.bountiesOpen, 'old zone request must not reopen board');
    })()`);
    assert.deepEqual(errors, []);
    console.log('PASS bounty focus: Skills, Passives and skill trees at two sizes; quiet dwell, tab/menu selection, state preservation, hidden/selected departure, solo opening and zone changes');
  } finally { clearTimeout(timer); win.destroy(); server.server.close(); app.quit(); }
}).catch(e => { console.error(e); app.exit(1); });
