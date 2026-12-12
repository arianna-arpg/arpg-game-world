// Self-cleaning Electron pixel & visual-study harness for hotbar cooldown readability
// and the Art-colored top-to-bottom cooldown-refresh border glow.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { app, BrowserWindow } = require('electron');
const { buildSync } = require('esbuild');
const { makeTempDir } = require('../scripts/temp-dir.cjs');
const { startGameServer } = require('../launcher/server.cjs');

const repoRoot = path.resolve(__dirname, '..');
const reportDir = path.join(__dirname, 'reports', 'hotbar-refresh');
fs.mkdirSync(reportDir, { recursive: true });

const scratch = makeTempDir('hollow-hotbar-refresh-');
const defaultDist = path.join(repoRoot, 'dist');
const suppliedRoot = process.argv[2]
  ? path.resolve(process.argv[2])
  : fs.existsSync(path.join(defaultDist, 'index.html'))
    ? defaultDist
    : null;
const outDir = suppliedRoot || path.join(scratch, 'dist');
const viteBin = path.join(repoRoot, 'node_modules', 'vite', 'bin', 'vite.js');

app.setPath('userData', path.join(scratch, 'profile'));
app.disableHardwareAcceleration();

const preparedBuild = suppliedRoot
  ? Promise.resolve()
  : new Promise((resolve, reject) => {
      execFile(
        process.env.npm_node_execpath || 'node',
        [viteBin, 'build', '--outDir', outDir, '--emptyOutDir'],
        { cwd: repoRoot, timeout: 300000, windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
        (err, stdout, stderr) => {
          if (stdout) console.log(stdout);
          if (stderr) console.error(stderr);
          if (err) reject(err);
          else resolve();
        },
      );
    });
void preparedBuild.catch(() => {});

const savePng = (name, dataUrl) => {
  fs.writeFileSync(path.join(reportDir, name + '.png'), Buffer.from(dataUrl.split(',')[1], 'base64'));
};

app.whenReady().then(async () => {
  let server, win;
  const timeout = setTimeout(() => {
    console.error('TIMEOUT in hotbar-refresh-ui.cjs');
    app.exit(1);
  }, 360000);

  try {
    await preparedBuild;
    server = await startGameServer({ root: outDir, savesDir: path.join(scratch, 'saves') });
    win = new BrowserWindow({
      show: false,
      width: 1280,
      height: 820,
      useContentSize: true,
      webPreferences: { offscreen: true, backgroundThrottling: false },
    });
    await win.loadURL(server.url);
    const run = (fn, ...args) =>
      win.webContents.executeJavaScript('(' + fn + ')(' + args.map(a => JSON.stringify(a)).join(',') + ')');

    await run(() => __game.hydrated());

    const helperBundle = buildSync({
      stdin: {
        contents: [
          "export { SKILLS } from './src/data/skills';",
          "export { SUPPORTS } from './src/data/supports';",
          "export { COSMETIC_HOTBARS, INVENTORY_HOTBAR } from './src/data/cosmeticStyles';",
          "export { makeSkillInstance } from './src/engine/skills';",
          "export { drawSkillIcon } from './src/render/skillIcons';",
          "export { hotbarFramePath } from './src/render/vis/cosmeticEffects';",
          "export { drawSupportRail } from './src/render/vis/supportRail';",
          "export { drawHotbarCooldownCurtainEdge, drawHotbarCooldownRefresh, hotbarRefreshColor } from './src/render/vis/hotbarRefresh';",
          "export { VIS_CFG } from './src/render/vis/visConfig';",
        ].join('\n'),
        resolveDir: repoRoot,
        loader: 'ts',
      },
      bundle: true,
      write: false,
      format: 'iife',
      globalName: 'HotbarQA',
    }).outputFiles[0].text;
    await win.webContents.executeJavaScript(helperBundle);

    // Boot a controlled dark-floor scene with four distinct Art palettes (fire, frost, dark crow, warcry gold)
    // and socketed supports on slot 1 to verify socket-rail coexistence.
    await run(() => {
      // Ensure reduced-motion OS settings on headless runners do not suppress the wrap path under test.
      if (__game.renderer.quietHud) {
        Object.defineProperty(__game.renderer, 'quietHud', { value: { matches: false }, configurable: true });
      }
      __game.account().ledger.prologue_lived = 1;
      __game.devStartRun('magician');
      __game.ui.hideAll();
      __game.step(30);
      __game.hold(true);

      const w = __game.world(), p = w.player;
      p.invulnerable = true;
      w.actors = [p];
      w.texts = [];
      w.drops = [];
      w.orbs = [];
      p.buffs.clear();
      p.cooldowns.clear();
      p.mana = p.maxMana();
      p.life = p.maxLife();

      const ids = ['flame_wave', 'frost_nova', 'summon_crows', 'war_cry'];
      ids.forEach((id, idx) => {
        const def = { ...HotbarQA.SKILLS[id], requirements: undefined, manaCost: 0, useTime: 0, cooldown: 4 };
        const inst = HotbarQA.makeSkillInstance(def, 3, idx === 1 ? 2 : 0);
        if (idx === 1) {
          inst.sockets[0] = { def: HotbarQA.SUPPORTS.splitting, level: 1 };
          inst.sockets[1] = { def: HotbarQA.SUPPORTS.arcane_surge ?? Object.values(HotbarQA.SUPPORTS)[0], level: 1 };
        }
        p.skills[idx] = inst;
      });
      for (let i = 4; i < p.skills.length; i++) p.skills[i] = null;

      // Warm artwork decode cache so icons render their final faces.
      __game.step(8);

      window.cropBar = (pad = 18) => {
        const canvas = document.getElementById('game');
        const rects = __game.renderer.hudSlotRects.filter(r => r.seatId === w.localSeat.id).slice(0, 4);
        const scale = canvas.width / canvas.getBoundingClientRect().width;
        const x0 = Math.max(0, Math.round((rects[0].x - pad) * scale));
        const y0 = Math.max(0, Math.round((rects[0].y - pad) * scale));
        const x1 = Math.min(canvas.width, Math.round((rects[3].x + rects[3].w + pad) * scale));
        const y1 = Math.min(canvas.height, Math.round((rects[0].y + rects[0].h + pad + 14) * scale));
        const out = document.createElement('canvas');
        out.width = x1 - x0;
        out.height = y1 - y0;
        out.getContext('2d').drawImage(canvas, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
        return out.toDataURL('image/png');
      };

      window.measureSlot = (slotIdx) => {
        const canvas = document.getElementById('game');
        const ctx = canvas.getContext('2d');
        const r = __game.renderer.hudSlotRects.find(s => s.seatId === w.localSeat.id && s.slot === slotIdx);
        const scale = canvas.width / canvas.getBoundingClientRect().width;
        const sampleBand = (fx0, fy0, fx1, fy1) => {
          const sx0 = Math.round((r.x + r.w * fx0) * scale);
          const sy0 = Math.round((r.y + r.h * fy0) * scale);
          const sw = Math.max(1, Math.round(r.w * (fx1 - fx0) * scale));
          const sh = Math.max(1, Math.round(r.h * (fy1 - fy0) * scale));
          const data = ctx.getImageData(sx0, sy0, sw, sh).data;
          let rSum = 0, gSum = 0, bSum = 0, lumSum = 0, maxLum = 0, n = 0;
          for (let i = 0; i < data.length; i += 4) {
            const rv = data[i], gv = data[i + 1], bv = data[i + 2];
            const lum = (0.299 * rv + 0.587 * gv + 0.114 * bv) / 255;
            rSum += rv; gSum += gv; bSum += bv; lumSum += lum;
            if (lum > maxLum) maxLum = lum;
            n++;
          }
          return { r: rSum / n, g: gSum / n, b: bSum / n, lum: lumSum / n, maxLum };
        };
        return {
          topRim: sampleBand(0.22, -0.02, 0.78, 0.04),
          leftRim: sampleBand(-0.02, 0.22, 0.04, 0.78),
          rightRim: sampleBand(0.96, 0.22, 1.02, 0.78),
          bottomRim: sampleBand(0.25, 0.97, 0.75, 1.03),
          nearTopHorizon: sampleBand(0.18, 0.11, 0.82, 0.16),
        };
      };
    });

    // Baseline ready measurements (before any cooldown starts).
    const baseline = await run(() => ({
      bar: window.cropBar(),
      s0: window.measureSlot(0),
      s1: window.measureSlot(1),
      s2: window.measureSlot(2),
    }));
    savePng('01-baseline-ready', baseline.bar);

    // Put all 4 Arts on a 4.0s cooldown and measure at 50% remaining (2.0s left).
    const midCd = await run(() => {
      const w = __game.world(), p = w.player;
      for (let i = 0; i < 4; i++) {
        const id = p.skills[i].def.id;
        p.cooldowns.set(id, 2.04);
        p.cooldownTotals.set(id, 4.0);
      }
      __game.step(1, 20); // ~2.02s left (~50%)
      return {
        bar: window.cropBar(),
        s0: window.measureSlot(0),
        s1: window.measureSlot(1),
      };
    });
    savePng('02-mid-cooldown-50pct', midCd.bar);
    assert.ok(
      midCd.s0.leftRim.lum < baseline.s0.leftRim.lum - 0.015,
      `cooling border dims perceptibly vs ready (${midCd.s0.leftRim.lum.toFixed(3)} < ${baseline.s0.leftRim.lum.toFixed(3)})`,
    );

    // Advance to the final remaining fraction (~7% left = 0.28s on a 4s cooldown) —
    // verify the recessed border + rising horizon lip distinguish it clearly from ready!
    const lastSec = await run(() => {
      const w = __game.world(), p = w.player;
      for (let i = 0; i < 4; i++) {
        const id = p.skills[i].def.id;
        p.cooldowns.set(id, 0.30);
        p.cooldownTotals.set(id, 4.0);
      }
      __game.step(1, 20); // ~0.28s left (frac ~0.07)
      return {
        bar: window.cropBar(),
        s0: window.measureSlot(0),
        s1: window.measureSlot(1),
      };
    });
    savePng('03-last-split-second-7pct', lastSec.bar);
    assert.ok(
      lastSec.s0.bottomRim.lum < baseline.s0.bottomRim.lum - 0.015,
      'final-moment cooldown slot keeps recessed outer border until truly usable',
    );
    assert.ok(
      Math.abs(lastSec.s0.nearTopHorizon.lum - baseline.s0.nearTopHorizon.lum) > 0.02,
      'final-moment horizon lip near top of icon differs measurably from ready face',
    );

    // Step across cooldown completion into early top-to-sides border wrap (~18% of refresh duration = ~120ms after expiry).
    const earlyWrap = await run(() => {
      const w = __game.world(), p = w.player;
      for (let i = 0; i < 4; i++) p.cooldowns.set(p.skills[i].def.id, 0.015);
      __game.step(1, 20); // Expires here -> progress = 0 (top-center kindle)
      const kindleBar = window.cropBar();
      __game.step(6, 20); // +120ms -> progress ~ 0.176 (wrapping down upper/mid sides!)
      return {
        kindleBar,
        wrapBar: window.cropBar(),
        s0: window.measureSlot(0),
        s1: window.measureSlot(1),
        s2: window.measureSlot(2),
      };
    });
    savePng('04-refresh-top-kindle', earlyWrap.kindleBar);
    savePng('05-refresh-wrapping-sides', earlyWrap.wrapBar);

    assert.ok(
      earlyWrap.s0.topRim.lum > baseline.s0.topRim.lum + 0.08,
      `early wrap illuminates top border (${earlyWrap.s0.topRim.lum.toFixed(3)} > ${baseline.s0.topRim.lum.toFixed(3)})`,
    );
    assert.ok(
      earlyWrap.s0.leftRim.lum > baseline.s0.leftRim.lum + 0.06 &&
      earlyWrap.s0.rightRim.lum > baseline.s0.rightRim.lum + 0.06,
      'early wrap flows symmetrically down both left and right borders',
    );
    assert.ok(
      earlyWrap.s0.topRim.lum - baseline.s0.topRim.lum > (earlyWrap.s0.bottomRim.lum - baseline.s0.bottomRim.lum) + 0.04,
      'top border lights before the streams reach bottom-center',
    );

    // Advance to bottom convergence burst (~52% of 0.68s = ~354ms total, i.e. +234ms = ~12 steps of 20ms).
    const claspBurst = await run(() => {
      __game.step(12, 20);
      return {
        bar: window.cropBar(),
        s0: window.measureSlot(0), // flame_wave (warm red-orange)
        s1: window.measureSlot(1), // frost_nova (cool ice blue, WITH socketed supports!)
        s2: window.measureSlot(2), // summon_crows (dark slate lifted by contrast guard)
        s3: window.measureSlot(3), // war_cry (gold)
      };
    });
    savePng('06-refresh-bottom-clasp-burst', claspBurst.bar);

    assert.ok(
      claspBurst.s0.bottomRim.lum > baseline.s0.bottomRim.lum + 0.08,
      `bottom convergence burst illuminates bottom border (${claspBurst.s0.bottomRim.lum.toFixed(3)} > ${baseline.s0.bottomRim.lum.toFixed(3)})`,
    );
    assert.ok(
      claspBurst.s1.bottomRim.lum > baseline.s1.bottomRim.lum + 0.05,
      'bottom convergence glow remains visible even on slots wearing a support socket rail',
    );
    assert.ok(
      claspBurst.s2.topRim.lum > baseline.s2.topRim.lum + 0.06,
      'dark Summon Crows Art lifts via contrast guard so its border refresh glow is clearly legible',
    );
    // Verify Art color-coding: Flame Wave rim is red-dominant, Frost Nova rim is blue-dominant!
    assert.ok(
      claspBurst.s0.leftRim.r > claspBurst.s0.leftRim.b + 20,
      `Flame Wave glow carries warm red/orange Art color (R=${claspBurst.s0.leftRim.r.toFixed(1)}, B=${claspBurst.s0.leftRim.b.toFixed(1)})`,
    );
    assert.ok(
      claspBurst.s1.leftRim.b > claspBurst.s1.leftRim.r + 20,
      `Frost Nova glow carries cool blue Art color (B=${claspBurst.s1.leftRim.b.toFixed(1)}, R=${claspBurst.s1.leftRim.r.toFixed(1)})`,
    );

    // Advance past full durationSec and verify clean return to baseline ready state.
    const settled = await run(() => {
      __game.step(25, 20); // +500ms -> well past 0.68s
      return {
        bar: window.cropBar(),
        s0: window.measureSlot(0),
        fatal: __game.crash().fatal,
      };
    });
    savePng('07-settled-ready', settled.bar);
    assert.equal(settled.fatal, null);
    assert.ok(
      Math.abs(settled.s0.topRim.lum - baseline.s0.topRim.lum) < 0.015 &&
      Math.abs(settled.s0.bottomRim.lum - baseline.s0.bottomRim.lum) < 0.015,
      'settled border returns cleanly to baseline ready appearance',
    );

    // Build a multi-stage visual contact sheet across Wardrobe frame styles (Default, Rounded Silver, Chased Brass)
    // so human/agent visual review can inspect every stage side-by-side at native crispness.
    const sheetUrl = await run(() => {
      const stages = [
        { label: '50% Cooldown', cdFrac: 0.5, cue: null },
        { label: 'Last 0.25s (6%)', cdFrac: 0.06, cue: null },
        { label: 'Refresh Start (Top)', cdFrac: 0, cue: 0.08 },
        { label: 'Wrapping Sides', cdFrac: 0, cue: 0.28 },
        { label: 'Bottom Burst (Usable)', cdFrac: 0, cue: 0.52 },
        { label: 'Settled Ready', cdFrac: 0, cue: null },
      ];
      const rows = [
        { title: 'Flame Wave (Default Frame)', skill: HotbarQA.SKILLS.flame_wave, style: HotbarQA.INVENTORY_HOTBAR },
        { title: 'Frost Nova + Inscriptions (Rounded)', skill: HotbarQA.SKILLS.frost_nova, style: HotbarQA.COSMETIC_HOTBARS.signet_silver, sockets: true },
        { title: 'Summon Crows — Dark Art Contrast (Chased)', skill: HotbarQA.SKILLS.summon_crows, style: HotbarQA.COSMETIC_HOTBARS.armory_brass },
        { title: 'War Cry (Watchtower Flat)', skill: HotbarQA.SKILLS.war_cry, style: HotbarQA.COSMETIC_HOTBARS.watchtower_iron },
      ];
      const dpr = 2;
      const W = 940, H = 430;
      const c = document.createElement('canvas');
      c.width = W * dpr; c.height = H * dpr;
      const ctx = c.getContext('2d');
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#0c0e14';
      ctx.fillRect(0, 0, W, H);

      ctx.font = 'bold 11px Verdana';
      ctx.fillStyle = '#e8dfc8';
      ctx.textAlign = 'center';
      stages.forEach((st, col) => {
        ctx.fillText(st.label, 305 + col * 108, 28);
      });

      const slot = 54;
      const suppMarks = [
        { id: 'splitting', name: 'Splitting', color: HotbarQA.SUPPORTS.splitting.color, role: 'mod', graft: false, serving: true },
        { id: 'unleash', name: 'Unleash', color: '#8ad8ff', role: 'seals', graft: false, serving: true },
      ];

      rows.forEach((row, rIdx) => {
        const y = 52 + rIdx * 92;
        ctx.font = 'bold 11px Verdana';
        ctx.fillStyle = '#cfc7b4';
        ctx.textAlign = 'left';
        ctx.fillText(row.title, 18, y + 30);

        stages.forEach((st, col) => {
          const x = 278 + col * 108;
          const isCooling = st.cdFrac > 0;
          ctx.fillStyle = row.style.fill;
          ctx.strokeStyle = row.style.border;
          ctx.lineWidth = 1.5;
          HotbarQA.hotbarFramePath(ctx, row.style, x, y, slot, slot);
          ctx.fill();
          ctx.save();
          if (isCooling) ctx.globalAlpha *= HotbarQA.VIS_CFG.hotbar.coolingBorderAlpha;
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.globalAlpha = 0.9;
          HotbarQA.drawSkillIcon(ctx, row.skill, x + 4, y + 4, slot - 8, false, dpr);
          ctx.restore();

          if (isCooling) {
            ctx.fillStyle = 'rgba(0,0,0,0.65)';
            ctx.fillRect(x + 4, y + 4, slot - 8, (slot - 8) * st.cdFrac);
            HotbarQA.drawHotbarCooldownCurtainEdge(ctx, x, y, slot, st.cdFrac, row.skill.color, row.style.fill);
          }
          if (row.sockets) {
            HotbarQA.drawSupportRail(ctx, suppMarks, x + 3, y + slot - 1, slot - 6, row.style, undefined, dpr);
          }
          if (st.cue !== null) {
            HotbarQA.drawHotbarCooldownRefresh(
              ctx,
              { progress: st.cue, color: row.skill.color, refreshAt: 0 },
              row.style, x, y, slot, false,
            );
          }
        });
      });
      return c.toDataURL('image/png');
    });
    savePng('00-contact-sheet', sheetUrl);

    console.log('PASS hotbar-refresh-ui (mid-cd, last-second horizon, top-to-bottom wrap, bottom clasp burst, Art color-coding, settle)');
  } finally {
    clearTimeout(timeout);
    if (win && !win.isDestroyed()) win.destroy();
    server?.server?.close();
  }
}).then(() => app.exit(0), err => {
  console.error(err);
  app.exit(1);
});
