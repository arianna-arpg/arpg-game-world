// Real built-client front-door acceptance. No personal saves or shared profile.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { startGameServer } = require('../launcher/server.cjs');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const scratch = makeTempDir('hollow-front-screen-');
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
  const win = new BrowserWindow({ show: false, width: 1600, height: 1000,
    webPreferences: { offscreen: true, backgroundThrottling: false } });
  const report = { checks: [], errors: [], images: [] };
  win.webContents.on('console-message', e => { if (e.level === 'error') report.errors.push(e.message); });
  const run = (fn, ...args) => win.webContents.executeJavaScript('(' + fn + ')(' + args.map(v => JSON.stringify(v)).join(',') + ')');
  const click = async sel => { await run(s => { const el=document.querySelector(s); if (!el) throw Error('Missing control: '+s); el.click(); }, sel); await pause(100); };
  const checkVaultRibbon = async () => {
    const ribbon = await run(() => {
      const head = document.querySelector('#account-screen .side-content > .vault-header-bar');
      const title = head.querySelector('h1'), essence = head.querySelector('#vault-essence');
      const body = head.parentElement.querySelector('.vault-body'), foot = head.parentElement.querySelector('.vault-foot');
      const saved = body.scrollTop, savedFoot = foot.scrollTop;
      const style = getComputedStyle(head), rect = el => el.getBoundingClientRect();
      const h = rect(head), t = rect(title), e = rect(essence);
      const fits = el => {
        const r = rect(el);
        return r.width > 0 && r.height > 0 && r.left >= h.left - 1 && r.right <= h.right + 1
          && r.top >= h.top - 1 && r.bottom <= h.bottom + 1
          && el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1;
      };
      // Overlay scrollbars can be invisible until input. Exercise both axes,
      // including programmatic scrolling, and move the actual shelf as well.
      head.scrollTo(head.scrollWidth, head.scrollHeight);
      body.scrollTop = body.scrollHeight;
      const close = foot.querySelector('#acct-close');
      close.scrollIntoView({ block: 'nearest' });
      const button = rect(close);
      const reachable = close.contains(document.elementFromPoint(button.x + button.width / 2, button.y + button.height / 2));
      const needsWrap = title.offsetWidth + essence.offsetWidth + parseFloat(style.columnGap)
        + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) >= head.clientWidth - 1;
      const fixed = !head.scrollTop && !head.scrollLeft && rect(title).top === t.top
        && rect(title).left === t.left && rect(essence).top === e.top && rect(essence).right === e.right;
      body.scrollTop = saved;
      foot.scrollTop = savedFoot;
      return { title: title.textContent, credits: essence.querySelector('#vault-cred').textContent,
        screen: [innerWidth, innerHeight, style.getPropertyValue('--ui-scale')],
        overflow: [style.overflowX, style.overflowY], shrink: style.flexShrink, fixed, reachable,
        fits: [head, title, essence, essence.querySelector('#vault-cred')].every(fits) && rect(body).height > 24,
        aligned: (e.top >= t.bottom && needsWrap)
          || (t.right <= e.left && Math.abs(t.top + t.bottom - e.top - e.bottom) <= 2) };
    });
    assert(ribbon.fixed && ribbon.fits && ribbon.aligned && ribbon.reachable && ribbon.shrink === '0'
      && ribbon.overflow.every(axis => axis === 'clip'), 'Vault title and Essence must never scroll, overlap or clip: ' + JSON.stringify(ribbon));
  };
  const escape = async () => {
    win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
    win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
    await pause(100);
  };
  const shot = async name => {
    await pause(180); win.webContents.invalidate(); await pause(100);
    const file = path.join(reports, 'front-screen-' + name + '.png');
    fs.writeFileSync(file, (await win.webContents.capturePage()).toPNG()); report.images.push(file);
  };
  const save = () => fs.writeFileSync(path.join(reports, 'front-screen-ui.json'), JSON.stringify(report, null, 2));
  const timer = setTimeout(() => { save(); app.exit(1); }, 180000);
  try {
    await win.loadURL(server.url);
    await run(async () => {
      for (let i = 0; !window.__game && i < 200; i++) await new Promise(r => setTimeout(r, 100));
      if (!window.__game) throw Error('Game failed to boot');
      await __game.hydrated();
      Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [] });
      const ui = __game.ui;
      window.__frontQA = { handlers: ui.startHandlers, begin: ui.onBeginRun, account: structuredClone(__game.account()), action: '' };
      ui.onBeginRun = () => { __frontQA.action = 'begin'; };
      window.__frontShow = () => ui.showStartMenu(
        () => { __frontQA.action = 'start'; }, s => { __frontQA.action = 'continue:' + s.name; },
        () => { __frontQA.action = 'coop'; }, e => { __frontQA.action = 'roster:' + e.name; });
      __frontShow();
      // Decode the displayed artwork itself, not a second image reconstructed
      // from CSS (which could pass even when the actual landscape is absent).
      const image = document.querySelector('.front-landscape');
      await image.decode();
    });
    assert(await run(() => {
      const image = document.querySelector('.front-landscape'), style = getComputedStyle(image);
      const rect = image.getBoundingClientRect();
      return image.complete && image.naturalWidth > 0 && image.naturalHeight > 0 &&
        image.alt === '' && !image.draggable && style.objectFit === 'cover' &&
        style.pointerEvents === 'none' && rect.width === innerWidth && rect.height === innerHeight;
    }), 'Displayed decorative artwork decodes, covers the viewport and leaves controls reachable');
    await pause(250);
    assert.deepEqual(await run(() => ({
      begin: document.querySelector('.front-primary').id,
      locked: document.querySelector('#sm-continue').disabled,
      vault: !!document.querySelector('#sm-vault'),
      vessels: !!document.querySelector('#sm-immortals'),
    })), { begin: 'sm-start', locked: true, vault: false, vessels: false });
    assert(await run(() => {
      const logo=document.querySelector('.front-brand .hw-brand');
      return logo && logo.complete && logo.naturalWidth>0 && logo.alt==='Hollow Wake' &&
        document.querySelectorAll('.front-brand h1').length===1 && !document.querySelector('.front-sigil');
    }), 'The shared vector identity loads with one accessible game title');
    await shot('fresh-1600');
    report.checks.push('Fresh account gates and original artwork load');
    // Real keyboard input: skip the disabled Continue and invoke Options with Enter.
    await run(() => document.querySelector('#sm-start').focus());
    win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Tab' });
    win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Tab' });
    await pause(80);
    assert.equal(await run(() => document.activeElement.id), 'sm-chronicle');
    await run(() => document.querySelector('#sm-start').focus());
    for (let i = 0; i < 3; i++) {
      win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Down' });
      win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Down' });
    }
    await pause(80);
    assert.equal(await run(() => document.activeElement.id), 'sm-keys');
    win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Return' });
    win.webContents.sendInputEvent({ type: 'char', keyCode: '\r' });
    win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Return' });
    await pause(150);
    assert(await run(() => !!document.querySelector('#start-menu .options-body')));
    await run(() => __game.ui.setContinueSave({ classId: 'warrior', name: 'Returning soul', level: 12, modeId: 'mortal' }));
    assert(await run(() => !!document.querySelector('#start-menu .options-body')));
    await shot('options');
    await click('[data-opttab="controls"]');
    await click('#start-menu [data-rebind]');
    await escape();
    assert(await run(() => !__game.ui.armedRebind && !!document.querySelector('#start-menu .options-body')));
    await click('[data-options-wardrobe]');
    for (const editor of ['[data-wd-interface]','[data-wd-cursor]']) {
      await click(editor); await escape();
      assert(await run(() => !!document.querySelector('#start-menu [data-wd-back]')));
    }
    // A held Escape from the editor must not take a second step through Wardrobe.
    await run(() => window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',repeat:true,bubbles:true})));
    assert(await run(() => !!document.querySelector('#start-menu [data-wd-back]')));
    await escape();
    assert(await run(() => document.activeElement.matches('[data-options-wardrobe]')));
    await escape();
    assert.equal(await run(() => document.activeElement.id), 'sm-keys');
    await escape();
    assert(await run(() => !!document.querySelector('#start-menu .front-screen')));
    assert.equal(await run(() => document.querySelector('.front-primary').id), 'sm-continue');
    await run(() => {
      document.querySelector('#sm-chronicle').focus();
      __game.ui.setStartMenuNotice('A saved journey was restored.');
    });
    await pause(60);
    assert.equal(await run(() => document.activeElement.id), 'sm-chronicle');
    report.checks.push('Keyboard navigation, activation, Options hydration isolation and focus preservation');
    await click('#front-motion');
    assert.equal(await run(() => getComputedStyle(document.querySelector('.front-haze')).animationPlayState), 'paused');
    await click('#sm-coop');
    assert.equal(await run(() => __frontQA.action), 'coop');
    await click('#sm-continue');
    assert.equal(await run(() => __frontQA.action), 'continue:Returning soul');
    assert.equal(await run(() => getComputedStyle(document.querySelector('#front-backdrop')).display), 'none');
    await run(() => __frontShow());
    assert.equal(await run(() => document.querySelector('#front-motion').getAttribute('aria-pressed')), 'true');
    await click('#sm-start');
    assert.equal(await run(() => __frontQA.action), 'begin');
    report.checks.push('Begin, Continue and co-op dispatch; atmosphere pauses, survives refresh and hides during play');
    await run(() => { __game.ui.onBeginRun = null; __frontShow(); });
    await click('#sm-start'); await click('#event-weights-btn'); await escape();
    assert(await run(() => !!document.querySelector('#class-select:not(.hidden) #class-back')));
    await escape();
    assert(await run(() => !!document.querySelector('#start-menu:not(.hidden) .front-screen')));
    await run(() => { __game.ui.onBeginRun = () => { __frontQA.action='begin'; }; });
    report.checks.push('Escape follows the front menu, class setup and nested Wardrobe routes; held presses and key assignment take one step');
    await run(() => {
      const a = __game.account(); a.level = 24; a.ledger.prologue_lived = 1; a.ledger.account_deaths = 1;
      a.credits = 120;
      a.roster = [{ charId: 'qa-living', name: 'Aster', classId: 'warrior', level: 18, modeId: 'immortal', stage: 1, slot: 101, savedAt: 0 },
        { charId: 'qa-fallen', name: 'The Fallen', classId: 'warrior', level: 11, modeId: 'immortal', stage: 1, slot: 102, savedAt: 0, fallen: { fee: 60, level: 11, at: 0 } }];
      __game.ui.setContinueSave({ classId: 'warrior', name: 'Aster of the Hollow', level: 18, modeId: 'mortal' });
      __frontShow();
    });
    assert(await run(() => !!document.querySelector('#sm-vault') && document.querySelector('#sm-immortals').textContent.includes('fallen')));
    await shot('returning-1600');
    await click('#sm-immortals');

    assert.equal(await run(() => document.querySelector('#start-menu .side-screen').dataset.screen),'immortals');
    assert.equal(await run(() => getComputedStyle(document.querySelector('#front-backdrop')).display),'block');
    await shot('immortals-1600');
    await run(() => {
      __frontQA.roster = structuredClone(__game.account().roster);
      __frontQA.action = 'roster-untouched';
      document.querySelector('#sm-roster-go-qa-fallen').focus();
    });
    await click('[data-cid="qa-fallen"].sm-roster-go');
    assert(await run(() => document.querySelector('#start-menu').textContent.includes('resurrect')));

    assert.equal(await run(() => __frontQA.action),'roster-untouched');
    assert.equal(await run(() => document.activeElement.id),'sm-roster-go-qa-fallen');
    assert(await run(() => !!document.querySelector('.roster-notice[role="status"]')));
    await click('#sm-imm-vault');
    assert.equal(await run(() => document.querySelector('#account-screen .side-screen').dataset.context),'entrance');
    await escape(); await escape();
    assert(await run(() => !document.querySelector('#seal-go') && !!document.querySelector('#acct-close')));
    assert.equal(await run(() => __game.account().credits),120);
    await click('#acct-close'); await click('#seal-go');
    assert(await run(() => !!document.querySelector('#start-menu:not(.hidden) [data-screen="immortals"]')));

    await click('[data-cid="qa-living"].sm-roster-go');
    assert.equal(await run(() => __frontQA.action), 'roster:Aster');
    assert.equal(await run(() => getComputedStyle(document.querySelector('#front-backdrop')).display), 'none');
    await run(() => __frontShow());

    await click('#sm-immortals');
    await run(() => {
      __frontQA.confirm = window.confirm;
      window.confirm = () => false;
      __game.account().invested['resurrect_qa-fallen'] = 12;
    });
    await click('#sm-roster-del-qa-fallen');
    assert.equal(await run(() => __game.account().roster.length),2,'Cancelling release preserves the vessel');
    await run(() => { window.confirm=()=>true; });
    await click('#sm-roster-del-qa-fallen');
    assert(await run(() => __game.account().roster.length===1 && !('resurrect_qa-fallen' in __game.account().invested)));
    await click('#sm-roster-del-qa-living');
    assert(await run(() => !!document.querySelector('#start-menu .front-screen') && !document.querySelector('#sm-immortals')));
    await run(() => { window.confirm=__frontQA.confirm; __game.account().roster=structuredClone(__frontQA.roster); __frontShow(); });
    await click('#sm-immortals'); await click('#start-menu .panel-x');
    assert(await run(() => !!document.querySelector('#start-menu .front-screen')));
    report.checks.push('Immortal shell, fallen focus/notice, Vault seal round trip, release cancellation/removal and last-vessel return');

    await click('#sm-vault');
    assert(await run(() => !document.querySelector('#account-screen').classList.contains('hidden')));
    await click('#acct-close');
    if (await run(() => !!document.querySelector('#seal-go'))) await click('#seal-go');
    assert(await run(() => !!document.querySelector('#start-menu:not(.hidden) .front-screen')));
    await click('#sm-chronicle');
    assert(await run(() => !document.querySelector('#account-screen').classList.contains('hidden')));
    await run(() => document.activeElement.blur());
    await escape();
    assert.equal(await run(() => document.activeElement.id),'sm-chronicle');
    report.checks.push('Veteran gates, fallen vessel protection, roster resume, Vault and Chronicle routes');


    // The same surface survives purchases, nested views and real sealing rules.
    await run(() => { __game.account().credits=120; });
    await click('#sm-vault');
    await checkVaultRibbon();
    assert.equal(await run(() => document.querySelector('#account-screen .side-screen').dataset.context), 'entrance');
    assert.equal(await run(() => getComputedStyle(document.querySelector('#front-backdrop')).display), 'block');
    await shot('side-vault-1600');
    for (const [w,h,scale] of [[1280,720,2],[1024,600,1.75],[640,360,2],[320,568,2],[1600,1000,1]]) {
      win.setContentSize(w,h);
      await run(s => document.documentElement.style.setProperty('--ui-scale', String(s)), scale);
      await pause(150);
      await checkVaultRibbon();
    }
    await click('[data-vtab="town"]');
    await click('[data-invest="feat_bounty_board"]');
    assert.equal(await run(() => __game.account().credits), 120, 'The free claim must retain the essence pool');
    assert.equal(await run(() => document.querySelectorAll('#account-screen .side-screen').length), 1);
    await run(() => {
      document.querySelector('.vault-body').scrollTop=90;
      __frontQA.vaultScroll=document.querySelector('.vault-body').scrollTop;
      __frontQA.invested=JSON.stringify(__game.account().invested);
    });
    await click('#acct-codex');
    assert.equal(await run(() => document.querySelector('#account-screen .side-screen').dataset.screen),'codex');
    assert.equal(await run(() => document.querySelector('#account-screen .side-screen').dataset.context),'entrance');
    assert.equal(await run(() => getComputedStyle(document.querySelector('#front-backdrop')).display),'block');
    assert(await run(() => document.querySelector('[data-cx-page="owned"]').getAttribute('aria-current')==='true'));
    await run(() => { document.querySelector('[data-cx-section="abilities"]').focus(); });
    await click('[data-cx-section="abilities"]'); await pause(60);
    assert.equal(await run(() => document.activeElement.dataset.cxSection),'abilities');
    assert.equal(await run(() => document.querySelectorAll('#account-screen .side-screen').length),1);
    await run(() => { const b=document.querySelector('[data-cx-search]');b.focus(); });
    win.webContents.sendInputEvent({type:'keyDown',keyCode:'Tab'});
    win.webContents.sendInputEvent({type:'keyUp',keyCode:'Tab'});
    await pause(80);
    assert(await run(() => document.activeElement.matches('[data-cx-tag]')));
    win.webContents.sendInputEvent({type:'keyDown',keyCode:'Escape'});
    win.webContents.sendInputEvent({type:'keyUp',keyCode:'Escape'});
    await pause(120);
    assert(await run(() => !!document.querySelector('#acct-close') && __game.account().credits===120 &&
      JSON.stringify(__game.account().invested)===__frontQA.invested &&
      document.querySelector('.vault-body').scrollTop===__frontQA.vaultScroll));
    await click('#acct-codex'); await click('[data-cx-back]');
    assert.equal(await run(() => __game.account().credits),120);
    await click('#acct-wardrobe'); await escape();
    await checkVaultRibbon();
    assert.equal(await run(() => document.querySelector('#account-screen .side-screen').dataset.context), 'entrance');
    await click('#acct-close');
    assert(await run(() => !!document.querySelector('#seal-go')));
    await click('#seal-back');
    assert.equal(await run(() => __game.account().credits), 120);
    await click('#acct-close'); await click('#seal-go');
    assert.equal(await run(() => __game.account().credits), 0);
    report.checks.push('Shared Vault shell preserves free claim, Codex Back/Escape, investments, shelf scroll, native keyboard focus, Wardrobe return and explicit Reckoning seal');

    await run(() => {
      __game.account().runRecords = Array.from({ length: 20 }, (_, i) => ({
        schema:1, at:1700000000000 + i * 86400000,
        name:i === 0 ? '<img src=x onerror="window.__injected=1">' : ['Aster of Lastlight','The Ashen Wanderer','Arianna'][i % 3],
        classId:'warrior', level:12 + i, zones:3 + i, kills:130 + i * 17,
        reason:i % 2 ? 'death' : 'retire', essence:40 + i * 9, renown:200 + i * 25,
      }));
    });
    await run(() => {
      __game.account().roster.push(...Array.from({length:16},(_,i)=>({
        charId:'qa-extra-'+i, name:i===15 ? '<img src=x onerror="window.__rosterInjected=1">'.repeat(5) : 'Vessel '+(i+3),
        classId:'warrior', level:i+2, modeId:'immortal', stage:1, slot:200+i, savedAt:0,
      })));
    });
    for (const [width,height,scale] of [[1600,1000,1],[1280,720,1],[390,844,1],[390,844,2],[320,568,2]]) {
      win.setContentSize(width,height);
      await run(s => document.documentElement.style.setProperty('--ui-scale',String(s)), scale);
      for (const [open,close,kind] of [['#sm-vault','#acct-close','vault'],['#sm-chronicle','#chron-close','chronicle'],['#sm-keys','#start-menu #esc-back','options'],['#sm-immortals','#sm-imm-back','immortals'],['#sm-codex','[data-cx-back]','codex']]) {
        await click(open); if (kind==='codex') await click('[data-cx-section="abilities"]'); await pause(250);
        const bounds = await run(() => {
          const shell = document.querySelector('.panel:not(.hidden) > .side-screen');
          const pane = shell.querySelector('.side-pane'), body = shell.querySelector('.side-scroll'), foot = shell.querySelector('.side-foot');
          const r=foot.getBoundingClientRect(), b=body.getBoundingClientRect();
          const footScroll=foot.scrollTop;
          const reachable=Array.from(foot.querySelectorAll('button'))
            .filter(button=>getComputedStyle(button).display!=='none').every(button=>{
              button.scrollIntoView({block:'nearest',inline:'nearest'});
              const br=button.getBoundingClientRect();
              return br.top>=0 && br.bottom<=innerHeight && br.left>=0 && br.right<=innerWidth &&
                button.contains(document.elementFromPoint(br.x+br.width/2,br.y+br.height/2));
            });
          foot.scrollTop=footScroll;
          return { fits:shell.getBoundingClientRect().right <= innerWidth+1 && pane.scrollWidth <= pane.clientWidth+1 && shell.scrollWidth <= shell.clientWidth+1,
            bodyHeight:b.height, footer:r.toJSON(), viewport:[innerWidth,innerHeight],
            reachable:reachable && r.top>=0 && r.bottom<=innerHeight };
        });
        assert(await run(() => {
          const logo=document.querySelector('.panel:not(.hidden) .side-masthead .hw-brand');
          return logo && logo.naturalWidth>0 && logo.alt==='Hollow Wake';
        }), kind+' wears the shared title and insignia');
        assert(bounds.fits && bounds.bodyHeight > 24 && bounds.reachable, kind+' '+[width,height,scale]+' '+JSON.stringify(bounds));
        if (kind==='chronicle') {
          const ribbon = await run(() => {
            const shell=document.querySelector('[data-screen="chronicle"]'), nav=shell.querySelector('.side-nav'), body=shell.querySelector('.side-scroll');
            const tabs=[...nav.querySelectorAll('button')], positions=() => tabs.map(b=>b.getBoundingClientRect().top);
            const before=positions(); body.scrollTop=body.scrollHeight;
            const fixed=positions().every((v,i)=>v===before[i]);
            const reachable=tabs.every(button=>{
              const r=button.getBoundingClientRect();
              return button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            });
            return fixed && reachable && body.scrollTop>0 && nav.scrollWidth<=nav.clientWidth+1 && nav.scrollHeight<=nav.clientHeight+1;
          });
          assert(ribbon,'Chronicle sort ribbon stays fully reachable while records scroll at '+[width,height,scale]);
        }
        if (kind==='vault') {
          const shelves = await run(() => [...document.querySelectorAll('[data-vtab]')].map(button => button.dataset.vtab));
          assert(shelves.length > 1, 'Fixture has multiple Vault shelves');
          for (const shelf of shelves) {
            await click(`[data-vtab="${shelf}"]`);
            await checkVaultRibbon();
            const navigation = await run(() => {
              const body = document.querySelector('.vault-body');
              const read = () => [...document.querySelectorAll('[data-vtab]')].map(button => {
                const rect = button.getBoundingClientRect(), x = rect.left + rect.width / 2;
                const visible = rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight
                  && [rect.top + 2, rect.bottom - 2].every(y => button.contains(document.elementFromPoint(x, y)));
                return { label: button.textContent, top: rect.top, visible };
              });
              const before = read(), savedScroll = body.scrollTop;
              body.scrollTop = body.scrollHeight;
              const after = read(); body.scrollTop = savedScroll;
              return { before, after, fits: body.scrollWidth <= body.clientWidth + 1, active: document.querySelector('.vault-tabs .active')?.dataset.vtab };
            });
            assert.equal(navigation.active, shelf, 'Every shelf is selectable');
            assert(navigation.fits, 'Vault shelf fits horizontally: '+shelf+' '+[width,height,scale]);
            assert(navigation.before.every((tab, i) => tab.visible && navigation.after[i].visible && tab.top === navigation.after[i].top),
              'Vault tabs stay visible on '+shelf+' at '+[width,height,scale]+' '+JSON.stringify(navigation));
          }
          await click('[data-vtab="gems"]');
          if (width===320) await shot('vault-tabs-320-200pct');
        }
        if (kind==='codex' && width>=1280 && scale===1) {
          assert(await run(() => {
            const input=document.querySelector('[data-cx-search]'), r=input.getBoundingClientRect();
            return input===document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
          }), 'Desktop Codex search is visible without scrolling the header');
        }
        if (kind==='immortals') {
          assert(await run(() => !window.__rosterInjected && !document.querySelector('.sm-roster img')));
          await run(() => { const b=document.querySelector('#sm-roster-del-qa-extra-15'); b.scrollIntoView({block:'nearest'}); });
          assert(await run(() => { const b=document.querySelector('#sm-roster-del-qa-extra-15'), r=b.getBoundingClientRect(); return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)); }), 'Last vessel release remains reachable');
        }
        const before = bounds.footer.top;
        await run(() => { const b=document.querySelector('.panel:not(.hidden) .side-scroll'); b.scrollTop=b.scrollHeight; });
        assert.equal(await run(() => document.querySelector('.panel:not(.hidden) .side-foot').getBoundingClientRect().top), before, 'Footer stays put');
        await run(() => { document.querySelector('.panel:not(.hidden) .side-scroll').scrollTop=0; });
        if ((width===1600 || width===390) && scale===1) await shot('side-'+kind+'-'+width);
        if (kind==='immortals') await escape(); else await click(close);
      }
    }
    report.checks.push('Vault, Chronicle, Options, Immortal Vessels and Codex keep readable scrolling regions and reachable fixed controls across five viewport/scale combinations');
    win.setContentSize(1600,1000);
    await run(() => document.documentElement.style.setProperty('--ui-scale','1'));
    await click('#sm-chronicle');
    await click('[data-chron-sort="latest"]');
    assert(await run(() => document.querySelector('.chron-row:not(.chron-head) .chron-who').textContent.includes('The Ashen Wanderer')));
    assert(await run(() => !window.__injected && !document.querySelector('.chron-table img')));
    await click('#chron-close');
    await click('#sm-keys'); await click('[data-opttab="interface"]');
    await run(() => { const b=document.querySelector('#opt-tooltipDetail'); b.focus(); b.scrollIntoView({block:'center'}); });
    const oldTip = await run(() => document.querySelector('#opt-tooltipDetail').textContent);
    win.webContents.sendInputEvent({type:'keyDown',keyCode:'Return'});
    win.webContents.sendInputEvent({type:'char',keyCode:'\r'});
    win.webContents.sendInputEvent({type:'keyUp',keyCode:'Return'});
    await pause(300);
    assert.notEqual(await run(() => document.querySelector('#opt-tooltipDetail').textContent),oldTip);
    assert.equal(await run(() => document.activeElement.id),'opt-tooltipDetail');
    win.webContents.sendInputEvent({type:'keyDown',keyCode:'Tab'});
    win.webContents.sendInputEvent({type:'keyUp',keyCode:'Tab'});
    await pause(80);
    assert.equal(await run(() => document.activeElement.id),'opt-inspectionAlways');
    await click('#start-menu #esc-back');
    await run(() => { __game.ui.hideAll(); __game.ui.showAccountScreen(() => __frontShow()); });
    await checkVaultRibbon();
    assert.equal(await run(() => document.querySelector('#account-screen .side-screen').dataset.context),'world');
    assert.equal(await run(() => getComputedStyle(document.querySelector('#front-backdrop')).display),'none');
    await click('#acct-close');
    await run(() => { __game.ui.hideAll(); __game.ui.showChronicle(() => __frontShow()); });
    assert.equal(await run(() => document.querySelector('#account-screen .side-screen').dataset.context),'world');
    assert.equal(await run(() => getComputedStyle(document.querySelector('#front-backdrop')).display),'none');
    await click('#chron-close');
    report.checks.push('Chronicle sorts safely; Options retains native keyboard focus; in-world visits do not revive entrance artwork');

    // Responsive widths AND the existing accessibility scale, with all destinations shown.
    for (const [width, height, scale] of [[2557,1287,1], [1920,1080,1], [1280,720,1], [800,600,1], [390,844,1], [320,568,1], [1280,720,2], [390,844,2], [1280,720,.75]]) {
      win.setContentSize(width, height);
      await run(s => { document.documentElement.style.setProperty('--ui-scale', String(s)); document.querySelector('#start-menu').scrollTop = 0; }, scale);
      await pause(180);
      const bounds = await run(() => {
        const root = document.querySelector('#start-menu'), r = root.getBoundingClientRect();
        return { width: r.width, height: r.height, viewport: innerWidth, horizontal: root.scrollWidth <= root.clientWidth + 1, vertical: root.scrollHeight <= root.clientHeight + 1 };
      });
      if (width >= 800 && height >= 600 && scale === 1) assert(bounds.vertical, 'Standard desktop menu must fit without scrolling: ' + [width, height] + ' ' + JSON.stringify(bounds));
      assert(bounds.horizontal, JSON.stringify({ width, height, scale, bounds }));
      assert(Math.abs(bounds.width - width) < 2 && Math.abs(bounds.height - height) < 2);
      assert(await run(() => {
        const images = document.querySelectorAll('#front-backdrop .front-landscape');
        const image = images[0], rect = image.getBoundingClientRect();
        return images.length === 1 && image.complete && image.naturalWidth > 0 &&
          rect.width === innerWidth && rect.height === innerHeight &&
          getComputedStyle(image).objectPosition === (innerWidth <= 600 ? '76% 50%' : '62% 50%');
      }), 'One loaded landscape retains full viewport coverage and responsive crop: ' + [width,height,scale]);
      const reachable = await run(() => {
        const b = document.querySelector('#sm-exit'); b.scrollIntoView({ block: 'nearest' });
        const r = b.getBoundingClientRect();
        return { ok: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1
          && b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)),
          rect: r.toJSON(), viewport: [innerWidth,innerHeight],
          covering: document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML.slice(0,300) };
      });
      assert(reachable.ok, 'Exit must remain reachable at ' + [width, height, scale] + ': ' + JSON.stringify(reachable));
      await run(() => { document.querySelector('#start-menu').scrollTop = 0; });
      await shot(width + '-' + height + '-scale-' + scale);
    }
    report.checks.push('Loaded artwork, responsive crop, reachable actions and no horizontal overflow at nine viewport/scale combinations');
    win.setContentSize(1280,720);
    await run(() => {
      document.documentElement.style.setProperty('--ui-scale', '1');
      const hostile = '<img src=x onerror="window.__injected=1">';
      __game.ui.setContinueSave({ classId:'warrior', name:hostile.repeat(8), level:99 });
      __game.ui.setStartMenuNotice(hostile);
    });
    assert(await run(() => !window.__injected && document.querySelectorAll('.front-screen img').length === 1 && !!document.querySelector('.front-screen img.hw-brand[data-brand=hero]') && document.querySelector('.front-memory').textContent.includes('<img')));
    report.checks.push('Player names and boot notices remain text, including long hostile content');
    // Poll the real controller input and click through the existing virtual pointer.
    const pad = await run(() => {
      __game.fakePad({ axes: [.7,0,0,0], buttons: Array(17).fill(0) }); __game.step(2);
      const pointer=__game.padPointer(), button=document.querySelector('#sm-coop'), r=button.getBoundingClientRect();
      pointer.place(r.x+r.width/2,r.y+r.height/2);
      const buttons=Array(17).fill(0); buttons[0]=1;
      __game.fakePad({ axes:[0,0,0,0], buttons }); __game.step(2);
      __game.fakePad({ axes:[0,0,0,0], buttons:Array(17).fill(0) }); __game.step(2);
      const active=pointer.active; __game.fakePad(null); pointer.retire(); return active;
    });
    assert(pad, 'Controller pointer must activate over the front screen');
    assert.equal(await run(() => __frontQA.action), 'coop');
    report.checks.push('Controller pointer selects the existing co-op action');
    // Exercise the real utility dialogs without creating a network connection.
    await run(() => {
      window.close = () => {};
      window.__frontDialogFits = panel => {
        const r = panel.getBoundingClientRect();
        return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 &&
          panel.scrollWidth <= panel.clientWidth + 1 && Array.from(panel.querySelectorAll('button:not(:disabled), textarea')).every(control => {
            control.scrollIntoView({ block:'nearest', inline:'nearest' });
            const b = control.getBoundingClientRect();
            return b.width > 0 && b.top >= 0 && b.bottom <= innerHeight + 1 && b.left >= 0 && b.right <= innerWidth + 1 &&
              control.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
          });
      };
      window.__frontLobbyPanel = () => Array.from(document.querySelectorAll('h2')).find(el => el.textContent === 'Co-op (Beta)').parentElement;
    });
    for (const [w,h,scale] of [[1600,1000,1],[1280,720,2],[390,844,1],[390,844,2],[320,568,2]]) {
      win.setContentSize(w,h);
      await run(s => document.documentElement.style.setProperty('--ui-scale', String(s)), scale);
      await run(() => __frontQA.handlers.onCoop());
      assert(await run(() => __frontDialogFits(__frontLobbyPanel())), `Co-op controls ${w}x${h}/${scale}`);
      await run(() => Array.from(__frontLobbyPanel().querySelectorAll('button')).find(b => b.textContent === 'Join a Game').click());
      assert(await run(() => __frontDialogFits(__frontLobbyPanel())), `Co-op invite form ${w}x${h}/${scale}`);
      await run(() => __frontLobbyPanel().querySelector('textarea').focus());
      await escape();
      assert(await run(() => !document.querySelector('.interface-dialog textarea')));
      await click('#sm-exit');
      assert(await run(() => !!document.querySelector('#sm-exit-back') && __frontDialogFits(document.querySelector('#start-menu'))), `Browser exit controls ${w}x${h}/${scale}`);
      await escape();
      assert(await run(() => !!document.querySelector('#start-menu .front-screen')));
    }
    win.setContentSize(1280,720);
    await run(() => document.documentElement.style.setProperty('--ui-scale', '1'));
    report.checks.push('Co-op controls/invite form and browser exit remain within the viewport and reachable at five viewport/scale combinations');
    // Electron versions differ in whether the nativeTheme test setter drives media;
    // CDP explicitly emulates the user preference for this regression.
    win.webContents.debugger.attach('1.3');
    await win.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', { features:[{name:'prefers-reduced-motion',value:'reduce'}] });
    await pause(80);
    assert.equal(await run(() => getComputedStyle(document.querySelector('.front-haze')).animationName), 'none');
    assert.equal(await run(() => document.querySelector('#front-motion').disabled), true);
    await click('#sm-keys');
    assert.equal(await run(() => getComputedStyle(document.querySelector('.side-pane')).animationName), 'none');
    assert.equal(await run(() => document.querySelector('.side-screen [data-front-motion]').disabled), true);
    await click('#start-menu #esc-back');
    await win.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', { features:[{name:'prefers-reduced-motion',value:'no-preference'}] });
    await pause(80);
    assert.equal(await run(() => document.querySelector('#front-motion').disabled), false);
    win.webContents.debugger.detach();
    report.checks.push('Browser exit fallback and operating-system reduced motion');

    // Finally walk the actual first-account entry, not a callback stand-in.
    await run(() => {
      const a = __game.account();
      for (const key of Object.keys(a)) delete a[key];
      Object.assign(a, __frontQA.account);
      const ui = __game.ui, h = __frontQA.handlers;
      ui.onBeginRun = __frontQA.begin; ui.setContinueSave(null);
      ui.showStartMenu(h.onStart, h.onContinue, h.onCoop, h.onRoster);
    });
    // The opaque crossing frame owns its own navigator: isolate physical pads
    // there too, as in loading-screen-ui.cjs. The parent shim cannot cross origins.
    const crossing = win.webContents.mainFrame.frames.find(f => f.url === 'about:srcdoc');
    assert(crossing, 'The isolated crossing frame must be present');
    await crossing.executeJavaScript("Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [] })");
    await click('#sm-start');
    const entered = await run(async () => {
      for (let i=0; __game.loading.active && i<800; i++) await new Promise(r=>setTimeout(r,25));
      __game.step(2);
      return { hidden: document.querySelector('#start-menu').classList.contains('hidden'),
        scene: __game.world().scene?.def?.id ?? __game.world().scene?.id ?? !!__game.world().scene,
        loading: __game.loading.active, fatal: __game.crash().fatal };
    });
    assert(entered.hidden && entered.scene && !entered.loading && !entered.fatal, JSON.stringify(entered));
    assert.equal(await run(() => getComputedStyle(document.querySelector('#front-backdrop')).display), 'none');
    report.checks.push('Real Begin enters the account tutorial with no front-screen overlay');
    await win.loadURL(server.url + '?dev=forges');
    await run(async () => {
      for(let i=0; !window.__game && i<200; i++) await new Promise(r=>setTimeout(r,100));
      if (!window.__game) throw Error('Developer game failed to boot');
      await __game.hydrated();
    });
    assert(await run(() => !!document.querySelector('.front-dev #sm-forge') && !!document.querySelector('.front-dev #sm-glyph-forge')));
    report.checks.push('Developer forge hooks remain available in their own menu slot');
    assert.deepEqual(report.errors, []);
    console.log('FRONT SCREEN OK:', report.checks.join('; '));
    save(); clearTimeout(timer); server.server.close(); win.destroy(); app.exit(0);
  } catch (error) {
    await shot('failure'); report.errors.push(error.stack || String(error)); save(); console.error(error);
    clearTimeout(timer); server.server.close(); app.exit(1);
  }
});
