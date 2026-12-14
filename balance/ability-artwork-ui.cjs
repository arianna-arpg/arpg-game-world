// Builds once into a self-cleaning temp folder, then exercises the real client.
// npx electron balance/ability-artwork-ui.cjs
const { app, BrowserWindow } = require('electron');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const { startGameServer } = require('../launcher/server.cjs');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const scratch = makeTempDir('hollow-ability-artwork-'), repo = path.resolve(__dirname, '..');
const output = process.env.ABILITY_ARTWORK_REPORT_ROOT || path.join(__dirname, 'reports', 'ability-artwork');
fs.mkdirSync(output, { recursive: true });
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();
const report = { checks: [], errors: [], scratch };
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
function buildClient() {
    const entry = path.join(scratch, 'ability-qa.ts');
    const imports = {
      'data/skills': ['SKILLS'], 'data/supports': ['SUPPORTS'], 'engine/skills': ['makeSkillGem'],
      'render/vis/supportEmblems': ['drawSupportEmblem'], 'render/vis/supportCounters':['drawSupportCounter'],
      'render/skillIcons': ['drawSkillIcon', 'skillIconSvg', 'skillIconKey', 'supportIconFace', 'configureSkillArtwork', 'SKILL_ICONS'],
      'render/skillIconArt': ['DEFAULT_ABILITY_DRAWING'],
      'render/abilityArtwork': ['abilityArtworkUrl', 'abilityArtworkImage'],
      'render/abilityArtworkCache': ['loadAbilityArtwork', 'peekAbilityArtwork', 'abilityArtworkCacheStats', 'ABILITY_ARTWORK_CACHE'],
      'ui/prepareAbilityArtwork': ['preparePlayerAbilityArtwork', 'playerAbilityArtworkUrls'],
      'render/abilityArtworkCatalog': ['ABILITY_ARTWORK_URLS'], 'render/vis/buffIcons': ['drawBuffIcon','drawBuffTile'],
    };
    fs.writeFileSync(entry, Object.entries(imports).map(([file, names]) =>
      `import {${names.join(',')}} from ${JSON.stringify(path.join(repo, 'src', file).replaceAll('\\', '/'))};`).join('\n')
      + '\nwindow.AbilityQA={' + Object.values(imports).flat().join(',') + '};');
    console.log('Building isolated artwork client');
    return new Promise((resolve, reject) => execFile(process.env.npm_node_execpath || 'node',
      [path.join(repo, 'scripts/build-ability-artwork-qa.mjs'), repo, scratch, entry],
      { cwd: repo, timeout: 480000, windowsHide: true, maxBuffer: 4 * 1024 * 1024 },
      (error, stdout, stderr) => {
        if (stdout) console.log(stdout); if (stderr) console.error(stderr);
        if (error) reject(error); else resolve();
      }));
}
// Like the temp janitor, start helpers before Chromium owns inheritable pipes.
// Compilation stays asynchronous so Electron's service loop keeps responding.
const preparedBuild = buildClient();
void preparedBuild.catch(() => {}); // the app-ready owner reports any failure below
app.whenReady().then(async () => {
  let win, server;
  let timer = setTimeout(() => { console.error('Ability artwork build timed out'); app.exit(1); }, 540000);
  try {
    await preparedBuild;
    clearTimeout(timer);
    timer = setTimeout(() => { console.error('Ability artwork client timed out'); app.exit(1); }, 180000);
    console.log('Checking artwork in the real client');
    const qaEntry = JSON.parse(fs.readFileSync(path.join(scratch, 'qa-entry.json'), 'utf8'));
    server = await startGameServer({ root: scratch, savesDir: path.join(scratch, 'saves') });
    win = new BrowserWindow({ show: false, width: 1440, height: 1000, webPreferences: { offscreen: true, backgroundThrottling: false } });
    win.webContents.on('console-message', event => { if (event.level === 'error') console.error('Renderer:', event.message); });
    const run = (fn, ...args) => win.webContents.executeJavaScript('(async()=>{try{return await (' + fn + ')(' + args.map(v => JSON.stringify(v)).join(',') + ')}catch(e){return {qaError:e.stack||String(e)}}})()')
      .then(value => { if (value?.qaError) throw Error(value.qaError); return value; });
    const prefix = server.url + 'dist/';
    await win.loadURL(prefix + 'index.html'); await run(() => __game.hydrated());
    await run(async url => { await import(url); return true; }, prefix + qaEntry);
    const capture = async name => { await wait(100); fs.writeFileSync(path.join(output, name + '.png'), (await win.webContents.capturePage()).toPNG()); };
    const selected = JSON.parse(fs.readFileSync(path.join(repo, 'site/assets/art/icons/manifest.json'))).entries.filter(e => ['skill', 'support'].includes(e.kind));
    const catalogue = await run(() => Object.entries(AbilityQA.ABILITY_ARTWORK_URLS));
    assert.equal(catalogue.length, selected.length);
    for (const e of selected) assert.ok(catalogue.find(([key, url]) => key === e.key && url.includes(e.id + '.' + e.imageSha256.slice(0, 12))), e.key);
    assert.ok(catalogue.every(([, url]) => url.startsWith(prefix)), 'all art resolves under the web subfolder');
    report.checks.push(`${selected.length} exact website selections packaged with relative/offline URLs`);
    const entryPreparation = await run(async () => {
      Object.defineProperty(navigator, 'getGamepads', { value: () => [] });
      __game.account().ledger.prologue_lived = 1; await __game.devStartLoadingRun('warrior'); __game.ui.hideAll();
      const w = __game.world(), q = AbilityQA;
      w.player.invulnerable = true; w.actors = [w.player]; w.update = () => {}; w.meta.items.length = 0;
      const ids = ['cleave', 'firebolt', 'frost_nova', 'shield_up', 'war_cry', 'chain_lightning', 'shadow_step', 'overload'];
      w.player.skills = ids.map(id => q.makeSkillGem(q.SKILLS[id], 1, 'common'));
      w.meta.knownSkills = new Map(w.player.skills.map(inst => [inst.def.id, inst]));
      for (const id of ids) w.grantSkillGemItem(w.localSeat, q.makeSkillGem(q.SKILLS[id], 3, 'rare'));
      for (const id of ['splitting', 'arcing', 'overload', 'spell_echo'])
        w.grantSupportGemItem(w.localSeat, { def: q.SUPPORTS[id], level: 2 });
      w.player.skills[1].sockets[0] = { def: q.SUPPORTS.splitting, level: 2 };
      await q.preparePlayerAbilityArtwork(w, () => true);
      const preparedLoads = q.abilityArtworkCacheStats().loads;
      await q.preparePlayerAbilityArtwork(w, () => true);
      __game.ui.toggleInventory(); __game.ui.folioSync(); __game.step(2);
      return { firstOpenReady: [...document.querySelectorAll('#inventory .ability-icon')].every(el => el.hasAttribute('data-art-ready')),
        wanted: q.playerAbilityArtworkUrls(w).length, preparedLoads, repeatLoads: q.abilityArtworkCacheStats().loads };
    });
    assert.ok(entryPreparation.firstOpenReady && entryPreparation.wanted > 0);
    assert.equal(entryPreparation.preparedLoads, entryPreparation.repeatLoads, 'repeated entry preparation reuses decoded sources');
    report.entryPreparation = entryPreparation;
    await wait(700);
    const bag = await run(async () => {
      const images = [...document.querySelectorAll('#inventory .ability-icon>canvas')];
      const badges = [...document.querySelectorAll('#inventory .support-insignia')];
      await Promise.all(badges.map(i => i.decode())); __game.step(2);
      return { count: images.length, ready: images.every(i => i.parentElement.hasAttribute('data-art-ready')),
        support: images.filter(i => i.closest('[data-ability-kind="support"]')).length,
        supportSizes: images.filter(i => i.closest('[data-ability-kind="support"]')).map(i => parseFloat(getComputedStyle(i).width)),
        badges: badges.length, badgeReady: badges.every(i => i.naturalWidth > 0 && i.src.startsWith(new URL('.', location.href).href)),
        supportRims: document.querySelectorAll('#inventory [data-ability-kind="support"] .ability-icon-rim').length,
        skillRims: document.querySelectorAll('#inventory [data-ability-kind="skill"] .ability-icon-rim').length,
        skillGlows: [...document.querySelectorAll('#inventory .ability-icon-glow')].every(el => el.querySelector('canvas')?.getContext('2d').getImageData(5,5,1,1).data[3] > 0 && getComputedStyle(el).maskImage.includes('data:image/png')),
        requested: performance.getEntriesByType('resource').filter(r => /\.webp/.test(r.name)).length,
        fatal: __game.crash().fatal };
    });
    assert.equal(bag.count, 12); assert.equal(bag.support, 4); assert.ok(bag.ready); assert.equal(bag.fatal, null);
    assert.equal(bag.badges, 4); assert.ok(bag.badgeReady && bag.skillGlows); assert.equal(bag.skillRims, 0); assert.equal(bag.supportRims, 4);
    assert.ok(bag.supportSizes.every(size => Math.abs(size - 26) < .1), 'fuller support artwork keeps its 26px footprint');
    assert.ok(bag.requested < 35, 'visible faces only, no eager library downloads');
    await capture('inventory-hotbar');
    report.checks.push('real bag, support identities and hotbar load only displayed artwork');
    const refreshes = await run(async () => {
      const ui = __game.ui, item = __game.world().meta.items[0], locked = item.locked;
      const faces = () => [...document.querySelectorAll('#inventory .ability-icon')];
      const measure = async changed => {
        let replaced = 0, fallbackFaces = 0, fallbackFrames = 0, refreshMs = 0;
        const requests = performance.getEntriesByType('resource').length;
        for (let i = 0; i < 20; i++) {
          const before = faces(); if (changed) item.locked = !item.locked;
          const start = performance.now(); ui.refreshInventory(); refreshMs += performance.now() - start;
          replaced += faces().filter(node => !before.includes(node)).length;
          fallbackFaces += faces().filter(node => !node.hasAttribute('data-art-ready')).length;
          await new Promise(requestAnimationFrame);
          fallbackFrames += Number(faces().some(node => !node.hasAttribute('data-art-ready')));
        }
        return { replaced, fallbackFaces, fallbackFrames, refreshMs: Math.round(refreshMs * 100) / 100,
          resources: performance.getEntriesByType('resource').length - requests };
      };
      try { return { unchanged: await measure(false), changed: await measure(true) }; }
      finally { item.locked = locked; ui.refreshInventory(); }
    });
    report.refreshes = refreshes; console.log('Inventory refresh measurements:', JSON.stringify(refreshes));
    for (const result of Object.values(refreshes)) {
      assert.equal(result.replaced, 0, 'refresh keeps existing decoded icon surfaces');
      assert.equal(result.fallbackFaces, 0, 'ready art never regresses to fallback during updates');
      assert.equal(result.fallbackFrames, 0, 'no displayed fallback frames after warm-up');
      assert.equal(result.resources, 0, 'warm updates do not request artwork again');
    }
    const reopened = await run(() => {
      const before = [...document.querySelectorAll('#inventory .ability-icon')];
      for (let i = 0; i < 10; i++) { __game.ui.toggleInventory(); __game.ui.toggleInventory(); }
      return [...document.querySelectorAll('#inventory .ability-icon')].every((node, i) => node === before[i] && node.hasAttribute('data-art-ready'));
    });
    assert.ok(reopened, 'closing/reopening the same inventory keeps ready surfaces');
    report.checks.push('40 unchanged/changed inventory refreshes and 10 reopenings retain artwork with zero fallback resets or new resources');
    const readouts = await run(() => {
      const w = __game.world(), p = w.player, fire = p.skills[1], frost = p.skills[2], shield = p.skills[3];
      fire.def = { ...fire.def, useCharges: { max: 3, recharge: 10 } };
      Object.assign(p.skillChargeBank(fire), { count: 2, timer: 0 });
      p.cooldowns.set(frost.def.id, 3); p.cooldownTotals.set(frost.def.id, 6);
      // Isolate the renderer's affordability layer from unrelated live build gates.
      const usable = w.skillUsable, cost = p.skillCost;
      w.skillUsable = () => true;
      p.skillCost = inst => ({ mana: inst === shield ? p.mana + 1 : 0, life: 0 });
      const proto = CanvasRenderingContext2D.prototype, originals = {}, calls = [];
      for (const method of ['drawImage', 'fillRect', 'fillText']) {
        originals[method] = proto[method];
        proto[method] = function (...args) {
          if (this.canvas.id === 'game') calls.push({ method, args: method === 'drawImage' ? args.slice(1) : args,
            alpha: this.globalAlpha, fill: this.fillStyle });
          return originals[method].apply(this, args);
        };
      }
      try { __game.step(1); }
      finally { for (const method of Object.keys(originals)) proto[method] = originals[method]; w.skillUsable = usable; p.skillCost = cost; }
      const slots = __game.renderer.hudSlotRects.slice(0, 8), k = slots[0].w / 54;
      const at = (call, index, dx, dy) => Math.abs(call.args[0] - slots[index].x / k - dx) < .1
        && Math.abs(call.args[1] - slots[index].y / k - dy) < .1;
      const face = index => calls.findIndex(c => c.method === 'drawImage' && at(c, index, 4, 4) && c.args[2] === 46);
      const shade = calls.findIndex(c => c.method === 'fillRect' && at(c, 2, 4, 4) && c.args[2] === 46 && c.args[3] === 23);
      const seal=calls.some(c=>c.method==='fillText' && String(c.args[0])==='2'
        && Math.abs(c.args[1]-slots[1].x/k-9)<.1 && Math.abs(c.args[2]-slots[1].y/k-8.5)<.1);
      const labels = calls.filter(c => c.method === 'fillText').map(c => String(c.args[0]));
      return { cooldownAboveFace: face(2) >= 0 && shade > face(2), chargeSeal: seal,
        dimAlpha: calls[face(3)]?.alpha, keyLabels: labels.includes('LMB') && labels.includes('RMB'),
        levelLabels: labels.includes('1'), slots: slots.length };
    });
    assert.ok(readouts.cooldownAboveFace && readouts.keyLabels && readouts.levelLabels, JSON.stringify(readouts));
    assert.ok(readouts.chargeSeal, JSON.stringify(readouts)); assert.equal(readouts.dimAlpha, .3); assert.equal(readouts.slots, 8);
    await capture('hotbar-readouts');
    report.checks.push('native hotbar paints cooldown above artwork, the two-charge dial, affordability dimming, key bindings and levels');
    const sockets = await run(async () => {
      document.querySelector('[data-buildflap]').click(); __game.ui.folioSync();
      const icon = document.querySelector('#skills-panel .gem-chip .ability-icon[data-art-url]');
      return icon.hasAttribute('data-art-ready') ? icon.dataset.artUrl : '';
    });
    assert.ok(sockets.includes('splitting.')); await capture('equipped-support');
    report.checks.push('socketed support and build rack use the same selected artwork');

    // Shared renderer: decode, semantic fallbacks, state override, alpha and expiry.
    const rendering = await run(async () => {
      const q = AbilityQA, canvas = document.createElement('canvas'); canvas.width = canvas.height = 64;
      const ctx = canvas.getContext('2d');
      const paint = face => { ctx.clearRect(0, 0, 64, 64); q.drawSkillIcon(ctx, face, 0, 0, 64); return canvas.toDataURL(); };
      const skill = q.SKILLS.overload, support = q.supportIconFace(q.SUPPORTS.overload);
      for (const face of [skill, support, q.SKILLS.war_cry]) {
        const url = q.abilityArtworkUrl(face.kind || 'skill', face.id);
        for (let n = 0; !q.abilityArtworkImage(url) && n < 100; n++) await new Promise(r => setTimeout(r, 20));
      }
      const a = paint(skill), b = paint(support);
      const full = paint(q.SKILLS.war_cry), data = ctx.getImageData(0, 0, 64, 64).data;
      const corner = data[3], center = data[(32 * 64 + 32) * 4 + 3];
      // This shoulder was heavily cropped by the previous circular opening.
      paint(support); const supportShoulder = ctx.getImageData(9, 12, 1, 1).data[3];
      ctx.clearRect(0, 0, 64, 64); ctx.globalAlpha = .25; q.drawSkillIcon(ctx, q.SKILLS.war_cry, 0, 0, 64);
      const alpha = ctx.getImageData(32, 32, 1, 1).data[3]; ctx.globalAlpha = 1;
      const future = { id: 'future_unpainted', name: 'Future Flame', color: '#ff8800', tags: ['fire'] };
      const unknown = { id: 'unknown_unpainted', name: 'Unknown', color: '#aabbcc', icon: 'unregistered' };
      const fallback = paint(future), generic = paint(unknown);
      const recall = q.skillIconSvg({ ...skill, icon: 'recall' }, 24);
      ctx.clearRect(0, 0, 64, 64);
      q.drawBuffIcon(ctx, { def: { id: 'test', type: 'buff', duration: 6, mods: [], sourceSkill: q.SKILLS.war_cry }, remaining: 2.5, stacks: 1 }, { x: 0, y: 0, w: 64, h: 64 });
      const pixels = ctx.getImageData(0, 0, 64, 64).data;
      const saturation = (start, end) => { let n = 0, total = 0; for (let y = start; y < end; y++) for (let x = 16; x < 48; x++) { const i = (y * 64 + x) * 4; total += Math.max(...pixels.slice(i, i + 3)) - Math.min(...pixels.slice(i, i + 3)); n++; } return total / n; };
      q.configureSkillArtwork(() => false);
      const classic = q.skillIconSvg(skill), classicCanvas = paint(skill);
      q.configureSkillArtwork(() => __game.settings().skillArtwork);
      return { distinct: a !== b, corner, center, alpha, supportShoulder, fallback: fallback !== generic && fallback !== full,
        semantic: q.skillIconKey(future), generic: q.skillIconKey(unknown), recall: !recall.includes('<img'),
        classic: classic.includes('data-skill-acronym') && classicCanvas !== a, grayTop: saturation(8, 26), colorBottom: saturation(38, 56) };
    });
    assert.ok(rendering.distinct && rendering.fallback && rendering.recall && rendering.classic);
    assert.equal(rendering.semantic, 'ember'); assert.equal(rendering.generic, 'arcane');
    assert.ok(rendering.corner < 4 && rendering.center > 250 && rendering.alpha >= 62 && rendering.alpha <= 65);
    assert.ok(rendering.supportShoulder > 200, 'refined support opening retains shoulder artwork');
    assert.ok(rendering.grayTop > 3 && rendering.colorBottom > 3);
    report.checks.push('kind collision, crisp center/transparent edges, affordability alpha, recall, semantic/generic fallbacks, classic preference and full-color timed buff verified');

    // Hold decoding itself, so fast disks and slow CI workers exercise the
    // same pending frame. Test a new engraving and the last resort together.
    const pending = await run(async () => {
      const q = AbilityQA, node = document.createElement('div');
      node.style.cssText = 'position:fixed;inset:0 auto auto 0';
      const faces = [q.SKILLS.court_rally, q.supportIconFace(q.SUPPORTS.counterwound_ribbon),
        { id:'qa_no_recipe', color:'#a4cfea' }];
      const urls = faces.map((f, i) => q.abilityArtworkUrl(f.kind || 'skill', i === 2 ? 'firebolt' : f.id) + '?qa=hold' + i);
      const keys = faces.map(f => (f.kind || 'skill') + ':' + f.id);
      const originals = keys.map(key => q.ABILITY_ARTWORK_URLS[key]);
      const decode = HTMLImageElement.prototype.decode;
      let release;
      const hold = new Promise(resolve => { release = resolve; });
      HTMLImageElement.prototype.decode = async function() {
        await decode.call(this);
        if (this.src.includes('?qa=hold')) await hold;
      };
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 32;
      const ctx = canvas.getContext('2d');
      const render = face => {
        ctx.clearRect(0,0,32,32);
        q.drawSkillIcon(ctx,face,0,0,32);
        return canvas.toDataURL();
      };
      try {
        keys.forEach((key,i) => { q.ABILITY_ARTWORK_URLS[key] = urls[i]; });
        node.innerHTML = faces.map(f => q.skillIconSvg(f,32)).join('');
        document.body.appendChild(node);
        const tiles = [...node.children], before = faces.map(render);
        const loads = urls.map(url => q.loadAbilityArtwork(url));
        await new Promise(requestAnimationFrame);
        const immediate = tiles.every((el,i) => {
          const svg = el.querySelector('.ability-icon-face svg');
          const expected = i === 2 ? q.DEFAULT_ABILITY_DRAWING : q.SKILL_ICONS[keys[i]];
          return !el.hasAttribute('data-art-ready') && getComputedStyle(svg).visibility === 'visible'
            && expected.layers.every(layer => [...svg.querySelectorAll('path')].some(p => p.getAttribute('d') === layer.path))
            && before[i] === render(faces[i]);
        });
        release();
        await Promise.all(loads);
        await new Promise(requestAnimationFrame);
        return { immediate, distinct: new Set(before).size, finished: tiles.every((el,i) =>
          el.hasAttribute('data-art-ready') && getComputedStyle(el.querySelector('.ability-icon-face')).visibility === 'hidden'
            && before[i] !== render(faces[i])) };
      } finally {
        release(); node.remove(); HTMLImageElement.prototype.decode = decode;
        keys.forEach((key,i) => {
          if (originals[i]) q.ABILITY_ARTWORK_URLS[key] = originals[i];
          else delete q.ABILITY_ARTWORK_URLS[key];
        });
      }
    });
    assert.deepEqual(pending, { immediate:true, distinct:3, finished:true });
    report.checks.push('delayed Art, Inscription and unregistered faces retain drawings in DOM and canvas until decode');

    const failed = await run(async () => {
      const q = AbilityQA, key = 'skill:qa_missing_art', url = new URL('missing-art.webp', location.href).href;
      q.ABILITY_ARTWORK_URLS[key] = url;
      const face = { id: 'qa_missing_art', name: 'Missing Painting', color: '#eea24a', tags: ['fire'] };
      const el = document.createElement('div'); el.id = 'ability-failure'; el.style = 'position:fixed;top:20px;left:20px;z-index:999999';
      el.innerHTML = q.skillIconSvg(face, 64); document.body.appendChild(el);
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64; const ctx = canvas.getContext('2d');
      q.drawSkillIcon(ctx, face, 0, 0, 64); const before = canvas.toDataURL();
      await new Promise(resolve => setTimeout(resolve, 600));
      for (let i = 0; i < 20; i++) { ctx.clearRect(0, 0, 64, 64); q.drawSkillIcon(ctx, face, 0, 0, 64); }
      const result = { dom: !el.querySelector('[data-art-ready]') && getComputedStyle(el.querySelector('.ability-icon-face')).visibility === 'visible',
        rerender: !q.skillIconSvg(face, 64).includes('data-art-url'),
        canvas: before === canvas.toDataURL(), requests: performance.getEntriesByType('resource').filter(r => r.name === url).length };
      el.remove(); delete q.ABILITY_ARTWORK_URLS[key]; return result;
    });
    assert.ok(failed.dom && failed.canvas && failed.rerender); assert.equal(failed.requests, 1, 'DOM and hotbar share one failed request, without retry storms');
    report.checks.push('failed painting retains native drawing in DOM and canvas without repeated requests');

    const residency = await run(async () => {
      const q = AbilityQA, url = q.abilityArtworkUrl('skill', 'war_cry');
      await q.loadAbilityArtwork(url);
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64;
      const ctx = canvas.getContext('2d'); q.drawSkillIcon(ctx, q.SKILLS.war_cry, 0, 0, 64);
      const before = canvas.toDataURL();
      const bag = [...document.querySelectorAll('#inventory .ability-icon>canvas')];
      const pixels = bag.map(c => c.toDataURL());
      const urls = Object.values(q.ABILITY_ARTWORK_URLS).filter(u => u !== url && !q.peekAbilityArtwork(u)).slice(0, q.ABILITY_ARTWORK_CACHE.limit + 8);
      const first = q.loadAbilityArtwork(urls[0]), sharedRequest = first === q.loadAbilityArtwork(urls[0]);
      await Promise.all([first, ...urls.slice(1).map(u => q.loadAbilityArtwork(u))]);
      const evicted = !q.peekAbilityArtwork(url), loads = q.abilityArtworkCacheStats().loads;
      ctx.clearRect(0, 0, 64, 64); q.drawSkillIcon(ctx, q.SKILLS.war_cry, 0, 0, 64);
      await q.preparePlayerAbilityArtwork(__game.world(), () => false);
      return { sharedRequest, evicted, hotbarUnchanged: before === canvas.toDataURL(),
        bagUnchanged: bag.every((c, i) => c.toDataURL() === pixels[i]),
        noReload: q.abilityArtworkCacheStats().loads === loads, stats: q.abilityArtworkCacheStats() };
    });
    assert.ok(residency.sharedRequest && residency.evicted && residency.hotbarUnchanged && residency.bagUnchanged && residency.noReload, JSON.stringify(residency));
    assert.ok(residency.stats.peakActive <= 8 && residency.stats.retained <= 96 && residency.stats.retainedBytes <= 96 * 192 * 192 * 4);
    report.cache = residency;
    report.checks.push('shared decode queue stays within eight loads and 13.5 MiB retained source pixels; cache pressure never regresses visible DOM or baked hotbar art');

    await run(() => {
      __game.ui.hideAll(); const q = AbilityQA;
      const gallery = document.createElement('section'); gallery.id = 'ability-gallery';
      gallery.style = 'position:fixed;inset:45px;background:#121520f5;z-index:999999;padding:28px;color:#e5dfd0;font:15px Georgia';
      gallery.innerHTML = '<h2>Memories · selected artwork</h2><p>Balanced Bloom skills · Fuller Split Identity supports · Paired wisps</p>'
        + ['cleave', 'firebolt', 'frost_nova', 'shield_up', 'overload'].map(id => `<div style="display:inline-flex;flex-direction:column;align-items:center;gap:12px;width:200px;margin:18px 0">${q.skillIconSvg(q.SKILLS[id],96)}${q.SKILLS[id].name}<span>${[15,22,46].map(s => q.skillIconSvg(q.SKILLS[id],s)).join(' ')}</span></div>`).join('')
        + '<hr style="border:0;border-top:1px solid #504859">'
        + ['splitting', 'arcing', 'overload', 'spell_echo'].map(id => `<div style="display:inline-flex;flex-direction:column;align-items:center;gap:12px;width:200px;margin:18px 0">${q.skillIconSvg(q.supportIconFace(q.SUPPORTS[id]),96)}${q.SUPPORTS[id].name}<span>${[15,22,46].map(s => q.skillIconSvg(q.supportIconFace(q.SUPPORTS[id]),s)).join(' ')}</span></div>`).join('')
        + '<div style="display:inline-flex;flex-direction:column;align-items:center;gap:12px;width:200px;margin:18px 0">'
        + q.skillIconSvg({id:'future_flame',name:'Future Flame',color:'#eeaa66',tags:['fire']},96) + 'Drawn fallback</div>';
      document.body.appendChild(gallery);
    });
    await wait(500); await capture('artwork-study');
    for(const size of [9,24]) {
      const engraved=await run(size=>{
      const tile=document.createElement('canvas');tile.width=tile.height=size;
      const ctx=tile.getContext('2d'), silhouettes=new Map();
      for(const def of Object.values(AbilityQA.SUPPORTS)) {
        ctx.clearRect(0,0,size,size);
        AbilityQA.drawSupportEmblem(ctx,{...def,color:'#dddddd'},0,0,size);
        const pixels=tile.toDataURL();
        if(!ctx.getImageData(0,0,size,size).data.some((value,i)=>i%4===3 && value>64))
          throw Error('Missing monochrome engraving for '+def.id);
        if(silhouettes.has(pixels)) throw Error(def.id+' matches '+silhouettes.get(pixels)+' at '+size+' pixels');
        silhouettes.set(pixels,def.id);
      }
      return silhouettes.size;
      },size);
      assert.equal(engraved,await run(()=>Object.keys(AbilityQA.SUPPORTS).length));
      report.checks.push(engraved+' distinct monochrome socket engravings at '+size+' pixels');
    }
    await run(()=>{
      document.querySelector('#ability-gallery')?.remove();
      __game.ui.showWardrobe();
      const click=selector=>document.querySelector(selector).click();
      click('[data-wd-slot="hotbarSkin"]');
      const select=value=>{
        const control=document.querySelector('[data-wd-socket-art]');
        control.value=value;control.dispatchEvent(new Event('change'));
      };
      for(const value of ['engraved','painted']) {
        select(value);click('[data-wd-equip]');
        if(document.querySelector('[data-wd-socket-art]').value!==value ||
          (__game.account().cosmetics.loadout.hotbarSocketArt ?? 'painted')!==value) throw Error('Wardrobe socket art failed to save '+value);
      }
      click('[data-wd-back]');__game.ui.hideAll();
    });
    report.checks.push('saved and restored socket portraits through Wardrobe');
    await run(async ()=>{
      const q=AbilityQA, id='metronome';
      await q.loadAbilityArtwork(q.abilityArtworkUrl('support',id));
      q.configureSkillArtwork(()=>true);
      try {
        const samples=[0,1].map(()=>{
          const c=document.createElement('canvas');c.width=c.height=32;return c.getContext('2d');
        });
        q.drawSkillIcon(samples[0],q.supportIconFace(q.SUPPORTS[id]),0,0,32);
        q.drawBuffTile(samples[1],{kind:'buff',id:'tempo',name:'Tempo',look:{},supportSources:[id],triggered:true,count:2},{x:0,y:0,w:32,h:32});
        const [painting,buff]=samples.map(c=>c.getImageData(12,12,8,8).data);
        if(!painting.some(v=>v) || painting.some((v,i)=>v!==buff[i])) throw Error('Buff tile obscured the center of its painted source');
      } finally {q.configureSkillArtwork(()=>__game.settings().skillArtwork);}
    });
    report.checks.push('support buff tile retains the painted source at the center');
    const socketScript=require('esbuild').buildSync({stdin:{contents:"export {socketExample,slotFitExamples,counterExamples} from './scripts/hotbar-study/socketExample';",
      resolveDir:repo,loader:'ts'},bundle:true,write:false,format:'iife',globalName:'SocketQA'}).outputFiles[0].text;
    await win.webContents.executeJavaScript(socketScript);
    await run(()=>{
      const q=AbilityQA, c=document.createElement('canvas'), ctx=c.getContext('2d'), ink={rail:'#111717',trim:'#a6b5a9'};
      for (const {mark,cap} of SocketQA.counterExamples()) {
        for (const [w,h] of [[52,18],[25,15],[26,15]]) for (const limit of new Set([cap,15,100])) {
          c.width=w;c.height=h;
          const values=[...new Set([0,Math.floor(limit*.5),Math.max(0,Math.ceil(limit)-1),limit])];
          const rasters=values.map(count=>{
            ctx.clearRect(0,0,w,h);
            q.drawSupportCounter(ctx,mark,{count,cap:limit},{x:0,y:0,w,h},ink);
            return c.toDataURL();
          });
          if (new Set(rasters).size!==values.length) throw Error(mark.name+' / '+mark.counter+' loses a balance at '+w+'px, cap '+limit);
        }
      }
      for(const [id,w,h,cap] of [['building_rhythm',25,15,6],['chambered_casting',32,15,12],['ravening',25,15,15]]) {
        c.width=w;c.height=h;
        const mark={...q.SUPPORTS[id],counter:q.SUPPORTS[id].presentation.counter}, states=new Set();
        for(let count=0;count<=cap;count++) {
          ctx.clearRect(0,0,w,h);
          q.drawSupportCounter(ctx,mark,{count,cap},{x:0,y:0,w,h},ink);
          states.add(c.toDataURL());
        }
        if(states.size!==cap+1) throw Error('Indistinguishable balances at native resolution for '+id+': '+states.size);
      }
      c.width=25;c.height=15;
      const mark={...q.SUPPORTS.building_rhythm,counter:'score'}, xs=[];
      const ellipse=ctx.ellipse;
      ctx.ellipse=function(x,...args){xs.push(x);return ellipse.call(this,x,...args);};
      q.drawSupportCounter(ctx,mark,{count:3,cap:6},{x:0,y:0,w:25,h:15},ink);
      if(xs.length!==6 || xs.some((x,i)=>i>0 && x-xs[i-1]<3.5)) throw Error('A compact staff lost a beat');
      const end=()=>{
        const bytes=ctx.getImageData(0,0,25,15).data;
        let sum=0;
        for(let x=22;x<25;x++) for(let y=3;y<12;y++) sum+=bytes[(y*25+x)*4];
        return sum;
      };
      q.drawSupportCounter(ctx,mark,{count:19,cap:20},{x:0,y:0,w:25,h:15},ink);
      const near=end();q.drawSupportCounter(ctx,mark,{count:20,cap:20},{x:0,y:0,w:25,h:15},ink);
      if(end()<=near+500) throw Error('The full-score ending did not distinguish 95% from 100%');
    });
    report.checks.push('every registered counter at three native sizes plus every 6-beat, 12-round and 15-charge state');
    const native=await run(require('./support-artwork-capture.cjs'));
    assert.deepEqual(native.balances,[3,2,1,0]);
    assert.deepEqual(native.artCounts,[6,6,6,6],'each HUD state paints its selected action and all five distinct supports');
    assert.deepEqual(native.engravedCounts,[6,6,6,6],'Wardrobe can switch all five sockets to engravings');
    fs.writeFileSync(path.join(output,'five-support-cleave.png'),Buffer.from(native.png.split(',')[1],'base64'));
    fs.writeFileSync(path.join(output,'support-counter-fit.png'),Buffer.from(native.fitPng.split(',')[1],'base64'));
    report.checks.push('solo staff, adjacent five-support skills, exact completion and extended banks in the client');
    report.checks.push('four native Cleave/reload states, five painted and engraved sockets, and graphics-only counters with exclusive hovers verified at combat scale');
    console.log('PASS ability artwork:', report.checks.join('; '));
  } catch (error) { report.errors.push(error.stack || String(error)); console.error(error); }
  finally {
    clearTimeout(timer); fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
    win?.destroy(); server?.server.close(); app.exit(report.errors.length ? 1 : 0);
  }
}).catch(error => { console.error(error); app.exit(1); });
