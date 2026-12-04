'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { app, BrowserWindow } = require('electron');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const { stageDeathRecap } = require('./death-recap-scene.cjs');
const { startGameServer } = require('../launcher/server.cjs');

const scratch = makeTempDir('hw-death-recap-');
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  let server, win;
  try {
    server = await startGameServer({
      root: path.resolve(__dirname, '..', process.env.HOLLOW_WAKE_QA_DIST || 'dist'),
      savesDir: path.join(scratch, 'saves'),
    });
    win = new BrowserWindow({ show: false, useContentSize: true, width: 1040, height: 850,
      webPreferences: { offscreen: true, backgroundThrottling: false } });
    const wc = win.webContents;
    const run = fn => wc.executeJavaScript('(' + fn.toString() + ')()');
    const frame = () => run(() => document.getElementById('death-screen').getBoundingClientRect().toJSON());
    const settleRecap = () => run(async () => {
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      const active = document.querySelector('.death-recap:not([hidden])');
      if (active) await Promise.allSettled(active.getAnimations({subtree:true})
        .filter(a => a.effect?.getComputedTiming().endTime !== Infinity).map(a => a.finished));
    });
    await win.loadURL(server.url);
    await run(stageDeathRecap);
    assert.equal(await run(() => !!document.querySelector('#death-screen:not(.hidden) #death-recap-reader[hidden]')), true);
    assert.equal(await run(() => document.querySelector('.death-recap')), null, 'charts are built on demand');
    await run(async () => { await Promise.allSettled(document.querySelector('#death-screen').getAnimations().map(a => a.finished)); });
    assert.equal(await run(() => {
      const entry = document.querySelector('.recap-entry').getBoundingClientRect();
      const next = document.querySelector('#reckon-btn').getBoundingClientRect();
      return entry.left < next.left && entry.right <= next.left && entry.top >= document.querySelector('.death-content').getBoundingClientRect().bottom;
    }), true, 'the report has a separate lower-left action');
    assert.match(await run(() => document.querySelector('#reckon-btn').innerText), /The Reckoning/);
    await capture(process.env.HOLLOW_WAKE_APPRAISAL_IMAGE);
    const appraisalBounds = await frame();
    const unusedHeight = await run(() => {
      const body = document.querySelector('.death-content');
      return body.getBoundingClientRect().bottom - body.lastElementChild.getBoundingClientRect().bottom;
    });
    assert(Math.abs(unusedHeight) <= 1, 'the unopened recap fits the appraisal (' + Math.round(unusedHeight) + 'px below its content)');
    await run(() => document.querySelector('.recap-entry').focus());
    wc.sendInputEvent({ type: 'keyDown', keyCode: 'Return' });
    wc.sendInputEvent({ type: 'char', keyCode: '\r' });
    wc.sendInputEvent({ type: 'keyUp', keyCode: 'Return' });
    await run(() => new Promise(r => requestAnimationFrame(r)));
    assert.equal(await run(() => document.activeElement.id === 'death-recap-title' && document.querySelector('.death-epilogue').inert && document.querySelector('.death-epilogue').hidden), true, 'keyboard opens the dedicated reader');
    assert.match(await run(() => document.querySelector('.death-recap').innerText), /Pyre Acolyte.*Firebolt/i);
    assert.equal(await run(() => document.querySelectorAll('.recap-lethal').length), 1);
    assert.equal(await run(() => !!document.querySelector('.recap-trace') && document.querySelector('.recap-sources').hidden), true);
    const readerBounds = await frame();
    assert(readerBounds.height > appraisalBounds.height, 'selecting the recap opens the taller reading area');
    assert(Math.abs((readerBounds.top + readerBounds.bottom) - (appraisalBounds.top + appraisalBounds.bottom)) <= 1
      && Math.abs((readerBounds.left + readerBounds.right) - (appraisalBounds.left + appraisalBounds.right)) <= 1,
      'the two views share their screen center');
    await run(() => document.querySelector('#death-recap-reader [data-front-back]').click());
    assert.deepEqual(await frame(), appraisalBounds, 'Back immediately restores the original appraisal bounds');
    await run(() => document.querySelector('.recap-entry').click());
    assert.deepEqual(await frame(), readerBounds, 'reopening during the fade restores the reader bounds');
    assert.equal(await run(() => {
      const report = document.querySelector('.death-recap');
      const seal = report.querySelector('.recap-seal .engraved-plate');
      const mount = seal?.parentElement.getBoundingClientRect();
      const traits = report.querySelector('.recap-fatal-type').getBoundingClientRect();
      const loss = __game.world().player.woundHistory.recap.chart.buckets.at(-1);
      const expected = new Intl.NumberFormat(undefined, {maximumFractionDigits:0}).format(loss.life + loss.shield);
      return !!seal?.querySelector('text') && mount.width > 0 && mount.right <= traits.left
        && report.querySelector('.is-fatal .recap-reading').textContent === expected
        && !!report.querySelector('.recap-heading [data-inspect-topic="skill/firebolt"]');
    }), true, 'the seal, Art reference and endpoint reading come from the recorded hit and interval');
    const guestReport = await run(() => JSON.stringify(__game.world().player.woundHistory.recap));
    if (process.env.HOLLOW_WAKE_RECAP_FIXTURE) {
      const sample = await run(() => {
        const root = document.querySelector('.death-recap'), html = root.outerHTML;
        const details = {}, references = {}, topics = new Set();
        const collect = (el) => el.querySelectorAll('[data-inspect-topic]').forEach(link => topics.add(link.dataset.inspectTopic));
        collect(root);
        for (const scope of root.querySelectorAll('[data-recap-bin],[data-recap-all]')) {
          scope.click();
          for (const mode of ['source','type']) {
            root.querySelector('[data-recap-mode="' + mode + '"]')?.click();
            for (const index of [...root.querySelectorAll('[data-recap-source]')].map(b => b.dataset.recapSource)) {
              root.querySelector('[data-recap-source="' + index + '"]').click();
              const detail = root.querySelector('.recap-detail');
              details[[scope.dataset.recapBin ?? 'all', mode, index].join('/')] = detail.innerHTML;
              collect(detail);
            }
          }
          root.querySelector('[data-scope-close]').click();
        }
        for (const key of topics) {
          const ref = __game.ui.readSkillMechanic(key, root);
          if (!ref) continue;
          references[key] = ref;
          const el = document.createElement('template');
          el.innerHTML = [ref.title,ref.description,ref.meta].join('');
          collect(el.content);
        }
        return { html, details, references, appraisal: document.querySelector('.death-content').innerHTML };
      });
      fs.writeFileSync(process.env.HOLLOW_WAKE_RECAP_FIXTURE, JSON.stringify({ ...sample, report: JSON.parse(guestReport) }));
    }
    async function capture(file) {
      if (!file) return;
      await settleRecap();
      const scroll = await run(() => {
        const pages = document.querySelector('.recap-pages'), previous = pages?.scrollTop ?? 0;
        pages?.querySelector('.death-recap:not([hidden]) .recap-detail:not([hidden])')?.scrollIntoView({block:'nearest', behavior:'instant'});
        return previous;
      });
      try {
        wc.sendInputEvent({type:'mouseMove', x:0, y:0});
        await run(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        wc.invalidate();
        const bounds = await run(() => {
          const r = document.querySelector('#death-screen').getBoundingClientRect();
          return { x: Math.floor(r.x), y: Math.floor(r.y), width: Math.ceil(r.width), height: Math.ceil(r.height) };
        });
        fs.writeFileSync(file, (await wc.capturePage(bounds)).toPNG());
      } finally {
        await wc.executeJavaScript(`document.querySelector('.recap-pages').scrollTop = ${scroll}`);
      }
    }
    assert.equal(await run(() => document.querySelector('.recap-log').open), false);
    assert.equal(await run(() => document.querySelector('.recap-defenses').open), false);
    await capture(process.env.HOLLOW_WAKE_RECAP_IMAGE);
    assert.match(await run(() => document.querySelector('.recap-body > .recap-impact summary').innerText), /50% reduced/);
    await run(() => document.querySelector('.recap-body > .recap-impact summary').click());
    await settleRecap();
    assert.match(await run(() => document.querySelector('.recap-body > .recap-impact').innerText), /Outcome[\s\S]*overkill/);
    await run(() => document.querySelector('.recap-body > .recap-impact summary').click());
    await settleRecap();
    const coords = await run(() => {
      const r = document.querySelector('.recap-bin.is-fatal').getBoundingClientRect();
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
    });
    wc.sendInputEvent({ type: 'mouseMove', ...coords });
    await run(async () => {
      const end = performance.now() + 2000;
      while (!document.querySelector('#tooltip')?.innerText.includes('Final second') && performance.now() < end)
        await new Promise(r => setTimeout(r, 30));
    });
    assert.match(await run(() => document.querySelector('#tooltip').innerText), /Final second/);
    wc.sendInputEvent({ type: 'mouseDown', button: 'left', clickCount: 1, ...coords });
    wc.sendInputEvent({ type: 'mouseUp', button: 'left', clickCount: 1, ...coords });
    await run(() => new Promise(r => requestAnimationFrame(r)));
    assert.match(await run(() => document.querySelector('.recap-scope-head').innerText), /Final second/);
    assert.equal(await run(() => document.querySelectorAll('.recap-pie [data-pie-part]').length), 2);
    assert.equal(await run(() => {
      const row = document.querySelector('.recap-source');
      row.dispatchEvent(new PointerEvent('pointerover',{bubbles:true}));
      const match = document.querySelector('.recap-pie .recap-match');
      const linked = match?.getAttribute('data-pie-part') === row.dataset.recapSource;
      row.dispatchEvent(new PointerEvent('pointerout',{bubbles:true}));
      return linked && !document.querySelector('.recap-pie .recap-match') && document.querySelector('.recap-detail').hidden;
    }), true, 'hover links a slice and its legend entry while keeping the drilldown closed');
    await run(() => [...document.querySelectorAll('.recap-source')].find(b => b.textContent.includes('Storm Acolyte')).click());
    assert.match(await run(() => document.querySelector('.recap-detail').innerText), /Storm Acolyte[\s\S]*1 event[\s\S]*Spark/i);
    assert.match(await run(() => document.querySelector('.recap-context').innerText), /Lightning resistance/i);
    assert.doesNotMatch(await run(() => document.querySelector('.recap-context').innerText), /Fire resistance/i);
    await run(() => document.querySelector('[data-recap-mode="type"]').click());
    assert.match(await run(() => document.querySelector('.recap-ranking').innerText), /Fire/i);
    const lightning = await run(() => [...document.querySelectorAll('.recap-source')].find(b => b.textContent.includes('Lightning')).dataset.recapSource);
    await wc.executeJavaScript(`document.querySelector('[data-pie-part="${lightning}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
    assert.match(await run(() => document.querySelector('.recap-detail').innerText), /Lightning[\s\S]*Spark/i);
    await capture(process.env.HOLLOW_WAKE_RECAP_TYPE_IMAGE);
    await run(() => document.querySelector('[data-recap-all]').click());
    await run(() => [...document.querySelectorAll('.recap-source')].find(b => b.textContent.includes('Storm Acolyte')).click());
    assert.match(await run(() => document.querySelector('.recap-detail').innerText), /4 events/i);
    await capture(process.env.HOLLOW_WAKE_RECAP_DETAIL_IMAGE);
    await run(() => document.querySelector('[data-recap-close]').click());
    assert.equal(await run(() => document.activeElement.hasAttribute('data-recap-source') && document.querySelector('.recap-detail').hidden && document.querySelector('.recap-detail').parentElement.inert), true);
    await run(() => document.querySelector('[data-scope-close]').click());
    assert.equal(await run(() => document.activeElement.hasAttribute('data-recap-all') && document.querySelector('.recap-sources').hidden), true);
    const foldChecks = await run(async () => {
      const root = document.querySelector('.death-recap'), bin = root.querySelector('.recap-bin.is-fatal');
      const x = bin.getBoundingClientRect().x, y = bin.getBoundingClientRect().y;
      bin.click();
      const item = root.querySelector('.recap-source');
      item.click();
      const kept = item === root.querySelector('.recap-source');
      // Rapidly reverse both folds before the first animation can settle.
      bin.click(); bin.click(); root.querySelector('.recap-source').click();
      await Promise.allSettled(root.getAnimations({ subtree:true }).map(a => a.finished));
      const visible = !root.querySelector('.recap-detail').hidden && !!root.querySelector('.recap-detail-head');
      root.querySelector('[data-scope-close]').click();
      await Promise.allSettled(root.getAnimations({ subtree:true }).map(a => a.finished));
      return kept && visible && !root.querySelector('[data-folding]') && !root.querySelector('.recap-detail').childElementCount
        && Math.abs(bin.getBoundingClientRect().x - x) < 1 && Math.abs(bin.getBoundingClientRect().y - y) < 1;
    });
    assert(foldChecks, 'drilling down preserves controls, finishes the latest choice and leaves the chart anchored');
    wc.debugger.attach();
    try {
      await wc.debugger.sendCommand('Emulation.setEmulatedMedia', { features:[{name:'prefers-reduced-motion',value:'reduce'}] });
      assert.equal(await run(() => {
        const root = document.querySelector('.death-recap');
        root.querySelector('.recap-bin.is-fatal').click();
        root.querySelector('.recap-source').click();
        const ready = !root.querySelector('.recap-detail').hidden && !root.querySelector('[data-folding]');
        root.querySelector('[data-scope-close]').click();
        return ready && !root.querySelector('.recap-detail').childElementCount;
      }), true, 'reduced motion presents and clears the complete selection immediately');
    } finally {
      await wc.debugger.sendCommand('Emulation.setEmulatedMedia', { features:[] });
      wc.debugger.detach();
    }
    await run(() => document.querySelector('.recap-bin.is-fatal').focus());
    const selectedBin = await run(() => document.activeElement.dataset.recapBin);
    wc.sendInputEvent({ type: 'keyDown', keyCode: 'Left' });
    wc.sendInputEvent({ type: 'keyUp', keyCode: 'Left' });
    await run(() => new Promise(r => requestAnimationFrame(r)));
    assert.notEqual(await run(() => document.activeElement.dataset.recapBin), selectedBin);
    await run(() => document.querySelector('.recap-log summary').click());
    await run(() => document.querySelector('.recap-log li summary').click());
    await settleRecap();
    assert.match(await run(() => document.querySelector('.recap-log li details[open]').innerText), /incoming[\s\S]*Outcome/);
    assert.equal(await run(() => !!document.querySelector('.recap-log [data-inspect-topic="skill/firebolt"]')), true);
    wc.sendInputEvent({ type: 'keyDown', keyCode: 'Alt' });
    await run(() => new Promise(r => requestAnimationFrame(r)));
    await run(() => document.querySelector('.recap-log [data-inspect-topic="skill/firebolt"]').click());
    assert.match(await run(() => document.querySelector('.inspection-tooltip:popover-open')?.innerText ?? ''), /Art reference/i);
    wc.sendInputEvent({ type: 'keyUp', keyCode: 'Alt' });
    wc.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
    wc.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
    await run(() => new Promise(r => requestAnimationFrame(r)));
    assert.equal(await run(() => !document.querySelector('#death-recap-reader').hidden && !document.querySelector('.inspection-tooltip:popover-open')), true, 'first Escape closes only the Art reference');
    await run(() => document.querySelector('.recap-defenses summary').click());
    await settleRecap();
    assert.match(await run(() => document.querySelector('.recap-defenses').innerText), /fire resistance/i);
    win.setContentSize(390, 440);
    await run(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    assert.equal(await run(() => {
      const body = document.querySelector('.recap-pages'), action = document.querySelector('#death-recap-reader [data-front-back]');
      body.scrollTop = body.scrollHeight;
      const b = action.getBoundingClientRect(), content = body.getBoundingClientRect();
      return body.scrollWidth <= body.clientWidth + 1 && content.bottom <= b.top + 1
        && b.right <= innerWidth && b.bottom <= innerHeight && body.scrollTop > 0;
    }), true, 'Back stays in reach while the report scrolls on narrow screens');
    wc.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
    wc.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
    await run(() => new Promise(r => requestAnimationFrame(r)));
    assert.equal(await run(() => document.querySelector('#death-recap-reader').hidden && document.activeElement.matches('.recap-entry')), true, 'Escape returns to the opener');
    win.setContentSize(390, 320);
    await run(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const appraisalScroll = await run(() => {
      const body = document.querySelector('.death-content');
      body.scrollTop = body.scrollHeight / 2;
      return body.scrollTop;
    });
    assert(appraisalScroll > 0, 'test starts with a scrolled appraisal');
    await run(() => document.querySelector('.recap-entry').click());
    assert.equal(await run(() => document.querySelector('.recap-log').open && document.querySelector('.recap-defenses').open), true, 'a return visit preserves the investigation');
    await run(() => document.querySelector('#death-recap-reader [data-front-back]').click());
    assert.equal(await run(() => document.querySelector('.death-content').scrollTop), appraisalScroll, 'return restores the same appraisal position');
    assert.equal(await run(() => document.querySelector('#death-mint').textContent), '23');
    await run(async () => { await Promise.allSettled(document.querySelector('#death-screen').getAnimations().map(a => a.finished)); });
    await run(() => document.querySelector('#reckon-btn').click());
    assert.equal(await run(() => document.querySelector('#death-screen').classList.contains('hidden')), true);
    assert.equal(await run(() => !document.querySelector('#account-screen').classList.contains('hidden')), true, 'the primary action enters the funded Reckoning');
    win.setContentSize(1040, 850);
    await run(() => document.documentElement.style.setProperty('--ui-scale', '1.5'));
    await wc.executeJavaScript(`__game.ui.showGuestDeath(JSON.parse(${JSON.stringify(guestReport)}), () => __game.ui.hideAll())`);
    assert.equal(await run(() => document.querySelector('#death-recap-reader').hidden), true);
    const guestBounds = await frame();
    await run(() => {
      document.querySelector('.recap-entry').click();
      document.querySelector('.recap-bin.is-fatal').click();
      [...document.querySelectorAll('.recap-source')].find(b => b.textContent.includes('Pyre Acolyte')).click();
    });
    assert.match(await run(() => document.querySelector('.recap-detail').innerText), /Firebolt/);
    const guestReader = await frame();
    assert(guestBounds.width < guestReader.width && guestBounds.height < guestReader.height,
      'a short guest epilogue fits its own content in both dimensions');
    assert(guestReader.left >= 0 && guestReader.top >= 0 && guestReader.right <= 1040 && guestReader.bottom <= 850,
      'the reading frame stays on screen at 150% interface scale');
    await run(() => document.querySelector('#death-recap-reader [data-front-back]').click());
    assert.deepEqual(await frame(), guestBounds);
    assert.match(await run(() => document.querySelector('#reckon-btn').innerText), /Choose next character/);
    await run(() => document.querySelector('#reckon-btn').click());
    assert.equal(await run(() => document.querySelector('#death-screen').classList.contains('hidden')), true);
    await run(() => {
      document.documentElement.style.setProperty('--ui-scale', String(__game.settings().uiScale));
      __game.devStartRun('warrior');
      const w = __game.world();
      w.localSeat.meta.name = 'Aster';
      const ally = w.addSeat('couch-qa', w.meta.classDef, w.localSeat.input);
      ally.couch = true;
      ally.meta.name = 'Cinder';
      for (const [seat, source] of [[w.localSeat, 'Ash Warden'], [ally, 'Storm Warden']]) {
        const history = seat.actor.woundHistory;
        history.record(10, 0, { source, effect: 'Strike' });
        history.finish(0, source);
      }
      w.runEndReason = 'death';
      __game.ui.showDeath({ ...w.reckonRunEssence(), renown: 2, standing: null }, () => {});
      document.querySelector('.recap-entry').click();
    });
    assert.match(await run(() => document.querySelector('.death-recap:not([hidden]) h2').textContent), /Ash Warden/);
    await run(() => document.querySelector('[data-recap-hero="1"]').click());
    assert.match(await run(() => document.querySelector('.death-recap:not([hidden]) h2').textContent), /Storm Warden/);
    assert.equal(await run(() => {
      const page = document.querySelector('.death-recap:not([hidden])');
      return !page.querySelector('.recap-art') && !!page.querySelector('.recap-seal .engraved-plate')
        && !page.querySelector('.recap-heading [data-inspect-topic]');
    }), true, 'an uncatalogued effect still has a seal and a plain readable title');
    assert.match(await run(() => document.querySelector('[data-recap-hero][aria-pressed=true]').textContent), /Cinder/);
    await run(() => {
      const w = __game.world();
      w.runEndReason = 'retire';
      __game.ui.showDeath({ ...w.reckonRunEssence(), renown: 2, standing: null }, () => {});
    });
    assert.equal(await run(() => document.querySelector('.recap-entry, #death-recap-reader') === null && !!document.querySelector('#reckon-btn').getClientRects().length), true, 'voluntary departure offers only the onward action');
    console.log('PASS death recap UI: corner entry, Back/Escape, preserved reports, chart and Art inspection, narrow layout, host, couch, guest and retirement');
  } catch (error) { console.error(error); process.exitCode = 1; }
  finally { win?.destroy(); server?.server.close(); app.exit(process.exitCode || 0); }
});
