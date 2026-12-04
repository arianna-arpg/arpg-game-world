// Hidden, isolated client walkthrough. Build to balance/reports/damage-text-dist.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { startGameServer } = require('../launcher/server.cjs');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const scratch = makeTempDir('hollow-damage-text-');
const dir = path.join(__dirname, 'reports', 'damage-text');
fs.mkdirSync(dir, { recursive: true });
app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const timer = setTimeout(() => app.exit(1), 180000);
  const server = await startGameServer({ root: path.join(__dirname, 'reports', 'damage-text-dist'), savesDir: path.join(scratch, 'saves') });
  const win = new BrowserWindow({ show: false, width: 1280, height: 850, webPreferences: { offscreen: true, backgroundThrottling: false } });
  const run = async (fn, ...args) => {
    const result = await win.webContents.executeJavaScript(`(async () => { try {
      return { ok: true, value: await (${fn})(${args.map(a => JSON.stringify(a)).join(',')}) };
    } catch (e) { return { ok: false, error: e.stack || String(e) }; } })()`);
    if (!result.ok) throw Error(result.error);
    return result.value;
  };
  const results = [];
  const capture = async (name, expected) => {
    const result = await run(() => {
      const r = __game.renderer, w = __game.world(), ctx = r.ctx, rows = [], textStrokes = [], pathStrokes = [], original = r.drawTexts;
      const state = JSON.stringify([w.time, w.player.life, w.player.mana, w.texts]);
      r.drawTexts = function(world) {
        const fill = ctx.fillText, strokeText = ctx.strokeText, stroke = ctx.stroke;
        ctx.fillText = function(text, x, y, ...rest) {
          rows.push({ text, x, y, alpha: ctx.globalAlpha, color: ctx.fillStyle, font: ctx.font, width: ctx.measureText(text).width });
          return fill.call(this, text, x, y, ...rest);
        };
        ctx.strokeText = function(text, x, y, ...rest) {
          textStrokes.push({ text, style: ctx.strokeStyle, lineWidth: ctx.lineWidth });
          return strokeText.call(this, text, x, y, ...rest);
        };
        ctx.stroke = function(...rest) {
          pathStrokes.push({ style: ctx.strokeStyle, lineWidth: ctx.lineWidth });
          return stroke.call(this, ...rest);
        };
        try { return original.call(this, world); } finally {
          ctx.fillText = fill; ctx.strokeText = strokeText; ctx.stroke = stroke;
        }
      };
      try { r.render(w); } finally { r.drawTexts = original; }
      return { rows, textStrokes, pathStrokes, same: state === JSON.stringify([w.time, w.player.life, w.player.mana, w.texts]),
        fatal: __game.crash().fatal, png: document.getElementById('game').toDataURL() };
    });
    assert.ok(result.same, 'draw leaves gameplay and receipts unchanged');
    assert.equal(result.fatal, null);
    assert.deepEqual(result.rows.map(r => r.text), expected, name);
    fs.writeFileSync(path.join(dir, name + '.png'), Buffer.from(result.png.split(',')[1], 'base64'));
    delete result.png; results.push({ name, ...result }); return result;
  };
  try {
    await win.loadURL(server.url);
    await run(async () => { await __game.hydrated(); __game.hold(true); });
    assert.equal(await run(() => __game.settings().summedDamageText), false);
    assert.equal(await run(() => __game.settings().damageNumberScope), 'all');
    const option = await run(() => {
      document.getElementById('sm-keys').click();
      document.querySelector('[data-opttab="visuals"]').click();
      const master = document.getElementById('opt-damagenumbers');
      const masterInitial = [master.textContent, master.getAttribute('aria-pressed')];
      master.click();
      const masterMuted = [document.getElementById('opt-damagenumbers').textContent, __game.settings().floatKinds.dmg];
      document.getElementById('opt-damagenumbers').click();
      const masterRestored = [document.getElementById('opt-damagenumbers').textContent, __game.settings().floatKinds.dmg];

      const scopeSteps = [document.getElementById('opt-damagescope').textContent];
      for (let i = 0; i < 4; i++) {
        document.getElementById('opt-damagescope').click();
        scopeSteps.push(document.getElementById('opt-damagescope').textContent);
      }
      document.getElementById('opt-damagescope').click(); // settle on HERO & INCOMING for persistence check

      const button = document.getElementById('opt-damagesum'), before = button.textContent;
      button.click();
      const labels = document.getElementById('opt-damagelabels'), wasLabelled = labels.getAttribute('aria-pressed');
      labels.click();
      const size = document.getElementById('opt-damagesize');
      const sizeRange = [size.min, size.max, size.step, size.value];
      size.value = '125';
      size.dispatchEvent(new Event('input'));
      size.dispatchEvent(new Event('change'));
      const saved = JSON.parse(localStorage.getItem('arpg_settings_v1'));
      return {
        masterInitial, masterMuted, masterRestored, scopeSteps, sizeRange,
        before, after: document.getElementById('opt-damagesum').textContent, wasLabelled,
        sizeLabel: document.getElementById('val-damagesize').textContent,
        saved: [saved.summedDamageText, saved.damageEffectLabels, saved.damageNumberSize, saved.damageNumberScope, saved.floatKinds.dmg],
      };
    });
    assert.deepEqual(option, {
      masterInitial: ['ON', 'true'],
      masterMuted: ['OFF', false],
      masterRestored: ['ON', true],
      scopeSteps: ['ALL', 'HERO & INCOMING', 'OUTGOING ONLY', 'INCOMING ONLY', 'ALL'],
      sizeRange: ['50', '200', '5', '100'],
      before: 'SEPARATE', after: 'SUMMED', wasLabelled: 'false', sizeLabel: '125%',
      saved: [true, true, 125, 'hero', true],
    });
    await run(async () => {
      for (let i = 0; i < 100; i++) {
        const saved = await (await fetch('/__save/2')).json();
        if (saved.summedDamageText && saved.damageEffectLabels && saved.damageNumberSize === 125 && saved.damageNumberScope === 'hero') return;
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      throw Error('Settings did not reach the isolated save file');
    });
    await win.loadURL(server.url);
    await run(async () => { await __game.hydrated(); __game.hold(true); });
    assert.deepEqual(await run(() => {
      const s = __game.settings(); return [s.summedDamageText, s.damageEffectLabels, s.damageNumberSize, s.damageNumberScope, s.floatKinds.dmg];
    }), [true, true, 125, 'hero', true], 'all preferences survive reload');
    await run(() => {
      __game.settings().damageNumberScope = 'all';
      __game.account().ledger.prologue_lived = 1; __game.devStartRun('magician'); __game.ui.hideAll();
      const w = __game.world();
      w.zoneMap.qa_damage_text = { id: 'qa_damage_text', name: 'Damage Text Study', level: 1,
        size: { w: 1800, h: 1400 }, seed: 342,
        theme: { floor: '#303a37', grid: '#35433e', border: '#44544c', obstacle: '#444', obstacleEdge: '#555', accent: '#8cbba5' },
        layout: [], objective: { kind: 'safe' }, exits: [], map: { x: 9000, y: 9000 } };
      w.loadZone('qa_damage_text'); w.player.pos = { x: 900, y: 760 }; w.actors = [w.player];
      w.doodads = []; w.markDoodadsChanged(); w.time = 10; w.texts = []; w.flashes = [];
      window.damageTarget = w.createMonster('zombie', 1, 'enemy');
      damageTarget.pos = { x: 1030, y: 730 }; damageTarget.brain = undefined; w.actors.push(damageTarget);
      __game.settings().floatingTextAvoidance = false;
      __game.settings().damageEffectLabels = false;
      w.damageText(damageTarget, 12.4, '#ffffff', 13, 'Strike');
    });
    const first = (await capture('first', ['12'])).rows;
    assert.match(first[0].font, /11\.25px/, 'summed 9 px font at 125%');
    await run(() => {
      const w = __game.world(); w.time += 0.2; w.texts[0].life -= 0.2; w.texts[0].pos.y -= 28 * 0.2;
      w.damageText(damageTarget, 24.4, '#ffd24a', 18, 'Strike');
      w.time += 0.2; for (const t of w.texts) { t.life -= 0.2; t.pos.y -= 28 * 0.2; }
      w.damageText(damageTarget, 6.4, '#d88a50', 11, 'Impaled');
      w.text(w.player.pos, '+5', '#8ae0a8', 12, 'gains');
      __game.settings().summedDamageText = false;
    });
    const separate = (await capture('separate', ['12', '24', '6', '+5'])).rows;
    assert.ok(separate[0].alpha > 0 && separate[0].alpha < separate[2].alpha);
    assert.match(separate[0].font, /16.25px/);
    assert.match(separate[3].font, /12px/, 'size applies only to damage');
    await run(() => { __game.settings().damageEffectLabels = true; });
    const labelled = (await capture('separate-labelled', ['12 · Strike', '24 · Strike', '6 · Impaled', '+5'])).rows;
    for (const [a, b] of [[labelled[0], labelled[1]], [labelled[1], labelled[2]], [labelled[0], labelled[2]]]) {
      const lower = a.y > b.y ? a : b, upper = lower === a ? b : a;
      const height = Number(lower.font.match(/([\d.]+)px/)[1]);
      assert.ok(Math.abs(a.x - b.x) >= (a.width + b.width) / 2 || lower.y - height >= upper.y,
        'near-simultaneous damage labels stay readable');
    }
    await run(() => { __game.settings().summedDamageText = true; });
    const subtotals = (await capture('summed-labelled', ['37 · Strike', '6 · Impaled', '+5'])).rows;
    assert.ok(subtotals[1].y < subtotals[0].y, 'labels stack');
    await run(() => { __game.settings().damageEffectLabels = false; });
    const summed = (await capture('summed', ['43', '+5'])).rows;
    assert.equal(summed[0].alpha, 1);
    await run(() => { __game.settings().floatingTextAvoidance = true; });
    const avoided = (await capture('avoidance', ['43', '+5'])).rows;
    assert.ok(avoided[0].x !== summed[0].x || avoided[0].y !== summed[0].y);
    await run(() => { __game.settings().floatKinds.dmg = false; });
    await capture('muted', ['+5']);
    await run(() => {
      const w = __game.world(); __game.settings().floatKinds.dmg = true; __game.settings().floatingTextAvoidance = false;
      w.time += 0.9; for (const t of w.texts) { t.life -= 0.9; t.pos.y -= 28 * 0.9; } w.texts = w.texts.filter(t => t.life > 0);
    });
    const fading = (await capture('fading', ['43', '+5'])).rows;
    assert.ok(fading[0].alpha > 0 && fading[0].alpha < 1);
    await run(() => { __game.world().damageText(damageTarget, 10, '#ffffff', 13, 'Strike'); });
    const refreshed = (await capture('refreshed', ['+5', '53'])).rows;
    assert.equal(refreshed[1].alpha, 1, 'a fading total is refreshed in place');
    await run(() => {
      const w = __game.world(), elapsed = w.texts.at(-1).maxLife + 0.01;
      w.time += elapsed; for (const t of w.texts) t.life -= elapsed;
      w.texts = w.texts.filter(t => t.life > 0);
    });
    await capture('expired', []);
    await run(() => { __game.world().damageText(damageTarget, 4, '#ffffff', 13, 'Strike'); });
    await capture('new-burst', ['4']);

    // Verify typed colors, italic DoTs, '!' crits & dotCrits, shield rim, incoming crimson chevron, and scope filters
    await run(() => {
      const w = __game.world(), s = __game.settings();
      s.summedDamageText = false;
      s.damageEffectLabels = false;
      s.damageNumberSize = 100;
      s.damageNumberScope = 'all';
      w.time += 5; w.texts = []; w.damageTextBursts.clear();
      const pet = w.createMonster('zombie', 1, 'player', w.player);
      pet.pos = { x: 960, y: 800 }; pet.brain = undefined; w.actors.push(pet);
      w.damageText(damageTarget, 48, undefined, undefined, 'Fireball', { x: 980, y: 690 }, 0, { type: 'fire', attacker: w.player });
      w.damageText(damageTarget, 184, undefined, undefined, 'Frostbolt', { x: 1050, y: 675 }, 0, { type: 'cold', crit: true, attacker: w.player });
      w.damageText(damageTarget, 26, undefined, undefined, 'Burning', { x: 980, y: 740 }, 0, { type: 'fire', cadence: 'dot', attacker: w.player });
      w.damageText(damageTarget, 39, undefined, undefined, 'Poisoned', { x: 1050, y: 740 }, 0, { type: 'chaos', cadence: 'dot', crit: true, attacker: w.player });
      w.damageText(damageTarget, 55, undefined, undefined, 'Cleave', { x: 1115, y: 710 }, 0, { type: 'physical', shielded: true, attacker: w.player });
      w.damageText(damageTarget, 19, undefined, undefined, 'Bone Slash', { x: 1115, y: 755 }, 0, { type: 'physical', attacker: pet });
      w.damageText(w.player, 32, undefined, undefined, 'Storm Lance', { x: w.player.pos.x, y: w.player.pos.y - 10 }, 0, { type: 'lightning', attacker: damageTarget });
    });
    const grammar = await capture('typed-grammar', ['48', '184!', '26', '39!', '55', '19', '32']);
    assert.equal(grammar.rows[0].color, '#ef6255', 'fire hit uses skill-aligned fire red');
    assert.match(grammar.rows[0].font, /^bold /, 'direct hit is upright bold');
    assert.equal(grammar.rows[1].color, '#69b7ed', 'cold crit keeps cold blue fill');
    assert.ok(parseFloat(grammar.rows[1].font.match(/([\d.]+)px/)[1]) > 13, 'fresh crit scales up with impact pop');
    assert.equal(grammar.rows[2].color, '#ef6255', 'burn DoT uses fire red');
    assert.match(grammar.rows[2].font, /^italic bold /, 'DoT renders italic');
    assert.equal(grammar.rows[3].color, '#c45ae0', 'chaos dotCrit uses chaos violet');
    assert.match(grammar.rows[3].font, /^italic bold /, 'dotCrit renders italic with !');
    assert.equal(grammar.rows[4].color, '#f4f5f7', 'physical hit uses alabaster white');
    assert.ok(grammar.textStrokes.some(s => s.text === '55' && /110,\s*212,\s*250/.test(String(s.style))), 'shield-soaked hit draws crystalline shield rim');
    assert.equal(grammar.rows[6].color, '#ffe14a', 'incoming lightning hit keeps lightning fill');
    assert.ok(grammar.textStrokes.some(s => s.text === '32' && /176,\s*26,\s*38/.test(String(s.style))), 'incoming hero wound draws crimson danger rim');
    assert.ok(grammar.pathStrokes.some(s => String(s.style).toLowerCase() === '#ef4d58'), 'incoming hero wound draws downward crimson chevron');

    await run(() => { __game.settings().damageNumberScope = 'hero'; });
    await capture('scope-hero', ['48', '184!', '26', '39!', '55', '32']);
    await run(() => { __game.settings().damageNumberScope = 'outgoing'; });
    await capture('scope-outgoing', ['48', '184!', '26', '39!', '55', '19']);
    await run(() => { __game.settings().damageNumberScope = 'incoming'; });
    await capture('scope-incoming', ['32']);

    fs.writeFileSync(path.join(dir, 'results.json'), JSON.stringify({ option, results }, null, 2));
    console.log('PASS saved visual controls, master toggle, scope curation, typed colors, italic DoTs, ! crits, shield rim, incoming chevron, fade/refresh/expiry and body avoidance');
  } catch (e) { console.error(e.stack || String(e)); process.exitCode = 1; }
  finally { clearTimeout(timer); win.destroy(); server.server.close(); app.exit(process.exitCode || 0); }
});
