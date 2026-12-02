// Real Vault input, isolated saves. Run after npm run build.
const { app, BrowserWindow } = require('electron');
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const { startGameServer } = require('../launcher/server.cjs');
const dir = path.join(__dirname, 'reports');
fs.mkdirSync(dir, { recursive: true });
const rootArg = process.argv.indexOf('--root');
const buildRoot = path.resolve(__dirname, '..', rootArg < 0 ? 'dist' : process.argv[rootArg + 1]);
app.setPath('userData', path.join(dir, `memory-profile-${process.pid}`));
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
app.whenReady().then(async () => {
  const server = await startGameServer({ root: buildRoot, savesDir: path.join(dir, `memory-saves-${process.pid}`) });
  const win = new BrowserWindow({ show: false, width: 1400, height: 1000, webPreferences: { offscreen: true, backgroundThrottling: false } });
  const js = async source => {
    try { return await win.webContents.executeJavaScript(source); }
    catch (error) { throw new Error(`Vault script failed: ${source}`, { cause: error }); }
  };
  const open = async () => { await js(`window.__fakePads=[]; __game.ui.showAccountScreen(); document.querySelector('[data-vtab="gems"]')?.click(); void 0`); await wait(100); };
  const receipt = id => js(`__game.account().memoryReceipts[${JSON.stringify(id)}] ?? null`);
  const click = sel => js(`document.querySelector(${JSON.stringify(sel)}).click(); void 0`);
  const waitFor = async (source, label, timeout = 12000) => {
    const start = Date.now();
    while (Date.now() - start < timeout) { if (await js(source)) return; await wait(100); }
    throw new Error('Timed out: ' + label);
  };
  const escape = async () => { await wait(300); await js(`window.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape',bubbles:true})); window.dispatchEvent(new KeyboardEvent('keyup', {key:'Escape',bubbles:true})); void 0`); };
  const closeReveal = async () => {
    if (await js(`!!document.querySelector('[data-memory-skip]')`)) await click('[data-memory-skip]');
    if (await js(`!!document.querySelector('.memory-reveal')`)) await escape();
    assert.equal(await js(`!!document.querySelector('.memory-reveal')`), false);
  };
  const shot = async name => fs.writeFileSync(path.join(dir, name + '.png'), (await win.webContents.capturePage()).toPNG());
  try {
    await win.loadURL(server.url); await wait(800);
    await js(`__game.hydrated()`);
    await js(`Object.assign(__game.account(), {credits:10000,lifetimeCredits:10000,level:20}); __game.account().ledger.account_deaths=1; __game.ui.renderStartMenu?.(); void 0`);
    assert(await js(`(() => { const el=document.querySelector('.front-account'); return el && ((el.getAttribute('data-ui-hint')||el.getAttribute('title')||'').includes('10000 Mortal Essence lifetime')); })()`), 'Main menu Account level hover exposes lifetime Mortal Essence');
    await open();
    assert.equal(await js(`document.querySelectorAll('[data-invest^="gem_skills_"], [data-invest^="sup_"]').length`), 0);
    assert.equal(await js(`document.querySelectorAll('[data-invest^="memory_"]').length`), 1, 'Awakening is absent before Odyssey 2');
    assert.equal(await js(`!!document.querySelector('.memory-vault-tools')`), false, 'Legacy memory toolbar is removed from Vault body');
    assert(await js(`!!document.querySelector('.vault-foot [data-memory-mode]')`), 'Memory reveal mode lives cleanly in the Vault footer');
    assert(await js(`(() => {
      const head = document.querySelector('.vault-head'), tabs = document.querySelector('.vault-tabs'), ess = document.querySelector('.vault-head #vault-essence');
      if (!head || !tabs || !ess) return false;
      return head.getBoundingClientRect().bottom <= tabs.getBoundingClientRect().top + 1
        && !head.textContent.includes('Account Level')
        && !/\\bMu\\b/.test(document.querySelector('#account-screen').textContent);
    })()`), 'Vault header consolidates Essence counter above tabs, omits Account Level, and avoids backend Mu naming');
    await js(`__game.account().ledger.odyssey_stage_1=1; void 0`); await open();
    assert.equal(await js(`document.querySelectorAll('[data-invest="memory_secondary"]').length`), 0, 'Odyssey 1 does not open Awakening');
    await js(`__game.account().ledger.odyssey_stage_2=1; __game.account().memoryReceipts.memory_secondary={tier:'secondary',kind:'skill',id:'cleave',sequence:1}; void 0`); await open();
    assert.equal(await js(`document.querySelectorAll('[data-invest^="memory_"]').length`), 1, 'Vault Awakening stays retired even after Odyssey 2');
    assert.equal(await js(`document.querySelectorAll('[data-memory-pool="memory_secondary"], [data-memory-review="memory_secondary"]').length`), 0, 'Retired Awakening never surfaces pool or review controls in the Vault');
    assert.equal(await js(`!!document.querySelector('[data-memory-pool="memory_discovery"]')`), false, 'Featured Playstyle Banners omit redundant external pool button');
    await js(`delete __game.account().memoryReceipts.memory_secondary; void 0`);
    const credits = await js(`__game.account().credits`);
    await click('[data-banner-select="standard"]');
    assert(await js(`!!document.querySelector('.mb-stage[data-banner-active="standard"] [data-memory-pool="memory_discovery"]')`), 'Unbound Archive integrates the Discover a Memory pool & odds button directly');
    await click('[data-memory-pool="memory_discovery"]');
    assert(await js(`document.querySelectorAll('.memory-pool-row').length > 0`), 'pool shows weighted chances');
    await js(`const q=document.querySelector('[data-memory-search]'); q.value='this is not a memory name'; q.dispatchEvent(new Event('input')); void 0`);
    assert.equal(await js(`document.querySelectorAll('.memory-pool-row').length`), 0);
    assert.equal(await js(`__game.account().credits`), credits, 'pool browsing spends nothing');
    await escape();
    // Cancelled pointer presses do not buy.
    await js(`(() => { const b=document.querySelector('[data-invest="memory_discovery"]'); b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1})); b.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:1})); })()`);
    assert.equal(await receipt('memory_discovery'), null);
    await wait(600);
    // Pick the first eligible skill through the real grant path, restoring RNG immediately.
    await js(`(() => {const rng=Math.random; try {Math.random=()=>0; document.querySelector('[data-invest="memory_discovery"]').click();} finally {Math.random=rng;} })()`);
    const first = await receipt('memory_discovery');
    assert(first && first.sequence === 1, 'click grants one result');
    assert.equal(first.kind, 'skill');
    assert.equal(await js(`__game.account().credits`), credits - 30);
    assert(await js(`!!document.querySelector('.memory-reveal[data-phase="rolling"]')`), 'cinematic starts');
    assert(await js(`document.getElementById('account-screen').inert`), 'underlying Vault cannot receive input');
    await wait(200); await shot('memory-rolling');
    // Programmatic stale clicks are gated too, not just inert pointer traffic.
    await js(`document.querySelector('[data-invest="memory_discovery"]').click(); void 0`);
    assert.equal((await receipt('memory_discovery')).sequence, 1);
    await escape();
    assert(await js(`!!document.querySelector('.memory-reveal[data-phase="result"]')`), 'Escape skips to the saved result');
    await waitFor(`window.__skillShowcases.stats().blits > 8`, 'live skill preview');
    assert(await js(`window.__skillShowcases.stats().playing.startsWith(${JSON.stringify(first.id + '|')})`), 'preview matches receipt');
    assert.equal(await js(`document.querySelector('.memory-preview-stage').dataset.memoryPreviewState`), 'ready');
    win.webContents.sendInputEvent({type:'keyDown',keyCode:'Tab'});
    win.webContents.sendInputEvent({type:'keyUp',keyCode:'Tab'}); await wait(100);
    assert(await js(`document.querySelector('.memory-reveal').contains(document.activeElement)`), 'Tab stays in the modal');
    await js(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',repeat:true,bubbles:true})); void 0`);
    assert(await js(`!!document.querySelector('.memory-reveal')`), 'held Escape cannot dismiss the result');
    await shot('memory-skill-result');
    await click('[data-memory-play]');
    await waitFor(`window.__skillShowcases.stats().mounts === 0`, 'paused preview disposed');
    await click('[data-memory-play]');
    await waitFor(`window.__skillShowcases.stats().visible === 1`, 'preview resumes');
    await js(`document.querySelector('.memory-reveal .skill-showcase').setAttribute('data-showcase-empty','unavailable'); void 0`);
    await waitFor(`document.querySelector('.memory-preview-stage').dataset.memoryPreviewState === 'unavailable'`, 'failed preview has a fallback');
    assert.equal((await receipt('memory_discovery')).sequence, 1, 'preview failure leaves receipt intact');
    await click('[data-memory-play]'); await click('[data-memory-play]');
    await waitFor(`document.querySelector('.memory-preview-stage').dataset.memoryPreviewState === 'ready'`, 'preview can be reopened');
    win.setSize(420, 820); await wait(200);
    assert(await js(`document.querySelector('.memory-reveal-box').scrollWidth <= document.querySelector('.memory-reveal-box').clientWidth + 1`), 'small screen has no horizontal overflow');
    await shot('memory-small-screen'); win.setSize(1400, 1000); await wait(150);
    await closeReveal();
    assert.equal(await js(`document.getElementById('account-screen').inert`), false);
    assert(await js(`document.activeElement.matches('[data-invest="memory_discovery"]')`), 'focus returns to the purchase');
    await click('[data-memory-review="memory_discovery"]');
    assert.equal((await receipt('memory_discovery')).sequence, 1, 'review never buys');
    await closeReveal();
    // The end of the combined pool is a support; let this animation finish naturally.
    await js(`(() => {const rng=Math.random; try {Math.random=()=>.999999999; document.querySelector('[data-invest="memory_discovery"]').click();} finally {Math.random=rng;} })()`);
    const second = await receipt('memory_discovery');
    assert.equal(second.sequence, 2);
    assert.equal(second.kind, 'support');
    assert.notEqual(first.kind + ':' + first.id, second.kind + ':' + second.id);
    await waitFor(`!!document.querySelector('.memory-reveal[data-phase="result"]')`, 'automatic reveal');
    assert.equal(await js(`document.querySelectorAll('.memory-reveal [data-skill-showcase]').length`), 0, 'supports use an honest static description');
    await shot('memory-support-result'); await closeReveal();
    // A held pointer must stop at ONE completion, even though the card is repeatable.
    await js(`document.querySelector('[data-invest="memory_discovery"]').dispatchEvent(new PointerEvent('pointerdown', {bubbles:true,pointerId:1})); void 0`);
    await wait(4000);
    assert.equal((await receipt('memory_discovery')).sequence, 3, 'hold stops at one purchase');
    await js(`document.dispatchEvent(new PointerEvent('pointerup', {bubbles:true,pointerId:1})); void 0`);
    await wait(600);
    await closeReveal();
    // Instant mode grants immediately without a modal; it survives reload.
    await js(`const mode=document.querySelector('[data-memory-mode]'); mode.value='instant'; mode.dispatchEvent(new Event('change')); void 0`);
    await click('[data-invest="memory_discovery"]');
    assert.equal((await receipt('memory_discovery')).sequence, 4);
    assert.equal(await js(`!!document.querySelector('.memory-reveal')`), false);
    await win.loadURL(server.url); await wait(800); await open();
    await js(`__game.hydrated()`);
    assert.equal((await receipt('memory_discovery')).sequence, 4, 'result persists after reload');
    assert.equal(await js(`__game.settings().memoryReveal`), 'instant');
    // OS reduced-motion skips the reel and requires explicit preview playback.
    win.webContents.debugger.attach('1.3');
    await win.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await js(`__game.settings().memoryReveal='cinematic'; void 0`);
    await click('[data-invest="memory_discovery"]');
    assert(await js(`!!document.querySelector('.memory-reveal[data-phase="result"]')`));
    assert.equal(await js(`document.querySelectorAll('.memory-reveal [data-skill-showcase]').length`), 0);
    await closeReveal();
    await win.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', {features:[]}); win.webContents.debugger.detach();
    // Leaving during animation cancels all UI work while preserving the grant.
    await click('[data-invest="memory_discovery"]');
    const interrupted = await receipt('memory_discovery');
    await js(`__game.ui.hideAll(); void 0`); await wait(3000);
    assert.equal(await js(`!!document.querySelector('.memory-reveal')`), false);
    assert.equal((await receipt('memory_discovery')).sequence, interrupted.sequence);
    assert.equal(await js(`document.getElementById('account-screen').inert`), false);
    // Completed investment can be claimed without any new currency, even by hold.
    await js(`__game.account().credits=0; __game.account().invested.memory_discovery=30; void 0`); await open();
    await js(`document.querySelector('[data-invest="memory_discovery"]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1})); void 0`);
    await wait(1700);
    const prepaid = await receipt('memory_discovery');
    assert.equal(prepaid.sequence, interrupted.sequence + 1, 'funded overflow completes by hold');
    assert(await js(`!!document.querySelector('.memory-reveal')`), 'zero-new-payment completion still presents');
    await win.loadURL(server.url); await wait(800); await js(`__game.hydrated()`); await open();
    assert.equal((await receipt('memory_discovery')).id, prepaid.id, 'reload during reveal retains the exact outcome');
    assert.equal(await js(`!!document.querySelector('.memory-reveal')`), false, 'reload never restarts a purchase');
    // A short investment does not open theater; topping it up grants once.
    await js(`__game.account().credits=7; void 0`); await open();
    await click('[data-invest="memory_discovery"]');
    assert.equal(await js(`__game.account().invested.memory_discovery`), 7);
    assert.equal(await js(`!!document.querySelector('.memory-reveal')`), false);
    await js(`__game.account().credits=8; void 0`); await open();
    await js(`(() => { const b=document.querySelector('[data-invest="memory_discovery"]'); window.__mbBefore=b.getBoundingClientRect().toJSON(); b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:9})); })()`);
    await wait(900);
    await js(`window.__mbDry=document.querySelector('[data-invest="memory_discovery"]').getBoundingClientRect().toJSON(); window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0,pointerId:9})); void 0`);
    const mbHold = await js(`(() => { const r=document.querySelector('[data-invest="memory_discovery"]').getBoundingClientRect().toJSON(); return { credits:__game.account().credits, invested:__game.account().invested.memory_discovery, before:window.__mbBefore, dry:window.__mbDry, after:r }; })()`);
    assert(mbHold.credits === 0 && mbHold.invested === 15
      && mbHold.before.top === mbHold.dry.top && mbHold.before.top === mbHold.after.top
      && mbHold.before.width === mbHold.after.width && mbHold.before.height === mbHold.after.height,
      'Banner Altar roll button never shifts or resizes when essence runs dry mid-hold');
    await js(`__game.account().credits=15; void 0`); await open(); await wait(450);
    await click('[data-invest="memory_discovery"]');
    assert.equal((await receipt('memory_discovery')).sequence, prepaid.sequence + 1);
    await closeReveal();
    // Continue from the receipt: prepaid surplus, partial price, Instant and
    // insufficient funds all use the same ordinary purchase authority.
    const chainStart = (await receipt('memory_discovery')).sequence;
    await js(`__game.settings().memoryReveal='cinematic'; __game.account().credits=60; __game.account().invested.memory_discovery=75; void 0`); await open();
    await click('[data-invest="memory_discovery"]');
    const chainFirst = await receipt('memory_discovery');
    assert.equal(chainFirst.sequence, chainStart + 1);
    await js(`document.querySelector('.memory-orbit').click(); document.querySelector('[data-memory-next]').click(); void 0`);
    assert(await js(`!!document.querySelector('.memory-reveal[data-phase="result"]')`), 'clicking the animation reveals the saved result');
    assert.equal((await receipt('memory_discovery')).id, chainFirst.id, 'skip never rerolls');
    assert.equal((await receipt('memory_discovery')).sequence, chainFirst.sequence, 'skip cannot immediately buy again');
    assert(await js(`document.querySelector('[data-memory-next]').textContent.includes('Reveal another memory · 0 Mortal Essence')`), 'prepaid next result quotes zero');
    await wait(300);
    await js(`window.__staleMemoryNext=document.querySelector('[data-memory-next]'); __staleMemoryNext.click(); void 0`);
    const chainSecond = await receipt('memory_discovery');
    assert.equal(chainSecond.sequence, chainFirst.sequence + 1, 'repeat grants exactly one');
    assert.notEqual(chainSecond.kind + ':' + chainSecond.id, chainFirst.kind + ':' + chainFirst.id, 'repeat cannot duplicate a discovery');
    assert.equal(await js(`__game.account().credits`), 60, 'prepaid repeats spend no new Essence');
    assert(await js(`document.getElementById('account-screen').inert`), 'Vault stays isolated during the next reveal');
    await js(`__staleMemoryNext.click(); void 0`);
    assert.equal((await receipt('memory_discovery')).sequence, chainSecond.sequence, 'detached repeat controls cannot buy');
    await waitFor(`window.__skillShowcases.stats().mounts === 0`, 'prior receipt preview disposed during next reel');
    await click('.memory-reveal');
    assert(await js(`!!document.querySelector('.memory-reveal[data-phase="result"]')`), 'backdrop click also skips');
    assert(await js(`document.querySelector('[data-memory-next]').textContent.includes('15 Mortal Essence')`), 'remaining investment reduces the next price');
    await click('[data-memory-instant]'); await wait(300); await click('[data-memory-next]');
    assert.equal((await receipt('memory_discovery')).sequence, chainSecond.sequence + 1);
    assert.equal(await js(`__game.account().credits`), 45, 'repeat charges only the remainder');
    assert(await js(`!!document.querySelector('.memory-reveal[data-phase="result"]')`), 'Instant repeats show the new result without leaving the receipt');
    await wait(300);
    await js(`document.querySelector('[data-memory-next]').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:2})); void 0`);
    assert.equal((await receipt('memory_discovery')).sequence, chainSecond.sequence + 1, 'double-click trailer cannot buy');
    await click('[data-memory-next]');
    const chainLast = await receipt('memory_discovery');
    assert.equal(chainLast.sequence, chainSecond.sequence + 2);
    assert.equal(await js(`__game.account().credits`), 15);
    assert(await js(`!document.querySelector('[data-memory-next]').disabled && document.querySelector('[data-memory-next]').textContent.includes('Invest toward next memory · 15 Mortal Essence')`), 'leftover Essence enables partial investment directly on the result screen');
    await wait(300);
    await js(`(() => { const b=document.querySelector('[data-memory-next]'); window.__nextRect=b.getBoundingClientRect().toJSON(); b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:11})); })()`);
    await wait(440);
    await js(`window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0,pointerId:11})); void 0`);
    const midNext = await js(`(() => ({ credits:__game.account().credits, invested:__game.account().invested.memory_discovery||0, rect:document.querySelector('[data-memory-next]').getBoundingClientRect().toJSON(), before:window.__nextRect }))()`);
    assert(midNext.invested > 0 && midNext.invested < 15 && midNext.credits === 15 - midNext.invested
      && midNext.rect.top === midNext.before.top && midNext.rect.height === midNext.before.height,
      'holding Next Memory pours incrementally without shifting button geometry');
    await wait(500);
    await click('[data-memory-next]');
    assert.equal(await js(`__game.account().credits`), 0, 'clicking Next Memory pours remaining leftover Essence');
    assert.equal(await js(`__game.account().invested.memory_discovery`), 15, 'partial investment accumulates onto the next Memory');
    assert.equal((await receipt('memory_discovery')).sequence, chainLast.sequence, 'partial leftover pour never grants an unpaid Memory');
    assert(await js(`document.querySelector('[data-memory-next]').disabled && document.querySelector('#memory-next-note').textContent.includes('15 more Mortal Essence needed') && document.querySelector('[data-memory-next-bar] i').style.width === '50%'`), 'exhausted purse disables Next Memory and shows invested progress + shortfall');
    await wait(300); await click('[data-memory-next]');
    assert.equal((await receipt('memory_discovery')).sequence, chainLast.sequence, 'disabled repeat spends nothing');
    win.setSize(420, 820); await wait(150);
    assert(await js(`document.querySelector('.memory-reveal-box').scrollWidth <= document.querySelector('.memory-reveal-box').clientWidth + 1`), 'repeat actions fit narrow screens');
    await js(`document.querySelector('.memory-result-actions').scrollIntoView({block:'end'}); void 0`); await wait(100);
    await shot('memory-repeat-small'); win.setSize(1400, 1000); await wait(150);
    await shot('memory-repeat-result');
    await win.loadURL(server.url); await wait(800); await js(`__game.hydrated()`); await open();
    assert.equal((await receipt('memory_discovery')).id, chainLast.id, 'repeat receipt is saved before presentation');
    assert.equal(await js(`__game.account().credits`), 0, 'in-modal leftover pour persists after reload');
    assert.equal(await js(`__game.account().invested.memory_discovery`), 15, 'in-modal partial investment persists after reload');
    await click('[data-memory-review="memory_discovery"]');
    assert.equal(await js(`!!document.querySelector('[data-memory-next]')`), false, 'history stays a read-only receipt');
    await closeReveal();
    // Eligibility is rechecked on activation, even if it changed after quoting.
    await js(`__game.settings().memoryReveal='cinematic'; __game.account().credits=60; delete __game.account().invested.memory_discovery; void 0`); await open();
    await click('[data-invest="memory_discovery"]'); await click('.memory-orbit'); await wait(300);
    const beforeEmpty = await receipt('memory_discovery');
    await js(`__game.account().features.add('unlock_all_gems'); void 0`);
    await click('[data-memory-next]');
    assert(await js(`document.querySelector('[data-memory-next]').disabled && document.querySelector('#memory-next-note').textContent.includes('No eligible Memories')`), 'newly exhausted pool disables repeat');
    assert.equal((await receipt('memory_discovery')).sequence, beforeEmpty.sequence);
    assert.equal(await js(`__game.account().credits`), 30, 'exhausted repeat charges nothing');
    await closeReveal();
    // Debug-codex exhaustion is an inexpensive full-pool fixture. Review stays reachable.
    await js(`__game.account().features.add('unlock_all_gems'); void 0`); await open();
    assert.equal(await js(`document.querySelectorAll('[data-invest^="memory_"]').length`), 0);
    await click('[data-memory-pool="memory_discovery"]');
    assert(await js(`document.querySelector('[data-memory-count]').textContent.includes('Every eligible Memory')`));
    await escape(); await click('[data-memory-review="memory_discovery"]'); await closeReveal();
    await js(`__game.account().features.delete('unlock_all_gems'); void 0`);
    // Hidden until Odyssey 2 + Proven (Level 5) + Legendary receipt converge; passive parity works silently.
    const tree = await js(`(() => {
      __game.devStartRun('warrior');
      const w=__game.world(), ui=__game.ui, a=__game.account();
      const inst=[...w.localSeat.meta.knownSkills.values()].find(s=>s.def.tree);
      a.memorySecondary.clear(); a.memoryProven.clear(); a.awakenedTreeNotice.clear();
      inst.level=10; inst.treeNodes=[];
      w.reconcileSeatMemoryProgress(w.localSeat);
      ui.openSkillTree(inst.def.id);
      const html=ui.learnedListHtml();
      w.fonts=[{pos:{...w.player.pos},tier:w.player.tier}];
      ui.fontOpen=true; ui.fontTab='reset'; ui.refreshFont();
      return {id:inst.def.id, parityRanks:(inst.treeNodes??[]).length, blocked:ui.openSkillTreePanes().length===0,
        hidden:!html.includes('data-treeopen=') && !html.includes('class="tree-points"'),
        leveling:html.includes('data-levelup='), resetHidden:!document.querySelector('[data-fonttab="reset"]')};
    })()`);
    assert(tree.parityRanks === 2 && tree.blocked && tree.hidden && tree.leveling && tree.resetHidden,
      'unawakened tree allocates passive parity silently while keeping tree UI hidden');
    assert(await js(`(() => {
      const a=__game.account(), ui=__game.ui, id=${JSON.stringify(tree.id)};
      a.memorySecondary.add('skill:'+id); delete a.ledger.odyssey_stage_2;
      ui.openSkillTree(id); return ui.openSkillTreePanes().length===0;
    })()`), 'early legendary + proven receipts cannot open a tree before Odyssey 2');
    assert(await js(`(() => {
      const a=__game.account(), ui=__game.ui, id=${JSON.stringify(tree.id)};
      a.ledger.odyssey_stage_2=1; a.memoryProven.clear();
      ui.openSkillTree(id); return ui.openSkillTreePanes().length===0;
    })()`), 'Legendary without Proven (Level 5) cannot open a tree');
    assert(await js(`(() => {
      const a=__game.account(), ui=__game.ui, w=__game.world(), id=${JSON.stringify(tree.id)};
      const inst=w.localSeat.meta.knownSkills.get(id);
      inst.level=20; inst.treeNodes=[]; a.memorySecondary.clear();
      w.reconcileSeatMemoryProgress(w.localSeat);
      a.memorySecondary.add('skill:'+id); w.noteSkillAwakened(id);
      const htmlBefore=ui.learnedListHtml();
      const glowBefore=htmlBefore.includes('tut-glow');
      ui.openSkillTree(id);
      const htmlAfter=ui.learnedListHtml();
      const glowAfter=htmlAfter.includes('tut-glow');
      return glowBefore && !glowAfter && ui.openSkillTreePanes().length===1 && (inst.treeNodes??[]).length===4;
    })()`), 'L20 newly-Awakened 4/4 passive-parity skill glows once and clears permanently on first tree open');
    await js(`delete __game.account().ledger.odyssey_stage_2; __game.ui.refreshSkillTree(); void 0`);
    assert.equal(await js(`__game.ui.openSkillTreePanes().length`), 0, 'stale pane closes when access is absent');
    assert.equal(await js(`__game.crash().fatal`), null);
    console.log('PASS memory UI: pool odds / cancellation / reveal / click-anywhere skip / repeat purchase / remainder pricing / insufficient funds / exhaustion / input isolation / previews / focus / responsive layout / instant mode / reduced motion / replay / interruption / one draw per hold / persistence / tree gate');
  } finally { win.destroy(); server.server.close(); app.quit(); }
}).catch(error => { console.error(error?.stack ?? String(error)); app.exit(1); });
