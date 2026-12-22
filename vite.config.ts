import { loadingFramePlugin } from './scripts/loading-frame-plugin';
import { abilityArtworkPlugin } from './scripts/ability-artwork-plugin';
import { releaseIdentityPlugin } from './scripts/release-identity-plugin.mjs';
// ---------------------------------------------------------------------------
// Vite config — adds a DISK-SAVE plugin so the game can persist to real files
// in <project>/saves/ (survives the browser AND the dev server closing). The
// client write-throughs to localStorage too, and falls back to it if these
// endpoints are absent (e.g. a static production host with no plugin).
//
//   GET  /__save/:slot  → reads  saves/save_<slot>.json   (404 → '{}')
//   POST /__save/:slot  → writes saves/save_<slot>.json   (body IS the save)
//
// Slot 0 = account, 1 = character, 2 = settings; short lowercase NAMES are
// tool stores ('workshop' = the Entity Forge). The slot charset (digits, or
// [a-z][a-z0-9_-]{0,31}) is the path-safety guarantee — no dots, no
// separators, so a slot can never escape saves/. Keep the regex in lockstep
// with launcher/server.cjs. The plugin is schema-blind: the body is the
// client's serialized save, stored verbatim.
// ---------------------------------------------------------------------------

import { defineConfig, transformWithEsbuild, type Plugin } from 'vite';
import { createSaveWriteOrder } from './launcher/saveWriteOrder.cjs';
import type { Connect, HmrContext, ViteDevServer, PreviewServer } from 'vite';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// ---------------------------------------------------------------------------
// THE RELOAD TREES — source trees that may NEVER take a partial HMR update.
//
// src/engine holds LONG-LIVED CLASS INSTANCES (the live `World`, its actors,
// the zone graph) and src/data holds the registries those instances close
// over. A partial accept re-evaluates the module — minting a NEW class object
// — while the already-constructed instance keeps its PRE-EDIT prototype: the
// next call throws `<method> is not a function` (e.g. `this.groundInsured is
// not a function`) and the run is wedged. The page keeps painting; the world
// is dead, and the QA session has to be restarted.
//
// So: a change under any of these prefixes forces a FULL PAGE RELOAD and the
// hook returns an empty module list, so Vite never attempts propagation for
// these trees at all. Every other tree (src/ui, src/render, …) is left
// untouched — whatever Vite decided for it before, it still decides (in
// practice usually its own full reload, since nothing in src/ accepts).
//
// This is the cheap MITIGATION. Why the partial accept happens at all — no
// module in src/ calls `import.meta.hot.accept`, so this is entirely Vite's
// default propagation — is a separate, unsolved question.
//
// Prefixes are project-root-relative, posix-separated (the tested path is
// normalized first — this is a Windows repo and `ctx.file` arrives with
// backslashes). ONE declared table, tested at the hook; never inline string
// comparisons scattered through the config.
// ---------------------------------------------------------------------------
const HMR_FULL_RELOAD_PREFIXES: readonly string[] = ['src/engine/', 'src/data/'];

function diskSavePlugin() {
  const saveWriteOrder = createSaveWriteOrder();
  const dir = join(process.cwd(), 'saves');
  const slotPath = (slot: string): string => join(dir, `save_${slot}.json`);

  // DEV-only: the passive-tree editor writes the regenerated tree source back to
  // src/data/passives.ts (backing up the prior file to passives.ts.bak first).
  const passivesFile = join(process.cwd(), 'src', 'data', 'passives.ts');
  const devPassivesHandler: Connect.NextHandleFunction = (req, res, next) => {
    const url = req.url ?? '';
    if (!/^\/__dev\/passives(?:\?.*)?$/.test(url)) { next(); return; }
    if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer | string) => { chunks.push(typeof c === 'string' ? Buffer.from(c, 'utf8') : c); });
    req.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8');
      // Sanity-guard: only accept something that looks like the tree source and
      // carries no UTF-8 replacement characters from broken client/chunk decoding.
      if (body.length < 200 || !body.includes('PASSIVE_NODES') || !body.includes('const nodes') || body.includes('\uFFFD')) {
        res.statusCode = 400; res.end('{"ok":false,"error":"body does not look like clean UTF-8 passives.ts"}'); return;
      }
      try {
        if (existsSync(passivesFile)) writeFileSync(passivesFile + '.bak', readFileSync(passivesFile, 'utf-8'), 'utf-8');
        writeFileSync(passivesFile, body, 'utf-8');
        res.statusCode = 200; res.end('{"ok":true}');
      } catch (e) {
        res.statusCode = 500; res.end(JSON.stringify({ ok: false, error: String(e) }));
      }
    });
  };

  const handler: Connect.NextHandleFunction = (req, res, next) => {
    const url = req.url ?? '';
    // Numeric slots OR short lowercase names — the charset IS the traversal
    // guard (mirrored in launcher/server.cjs; keep in lockstep).
    const m = /^\/__save\/(\d+|[a-z][a-z0-9_-]{0,31})(?:\?.*)?$/.exec(url);
    if (!m) { next(); return; }
    res.setHeader('x-hollow-save', '1');
    const file = slotPath(m[1]);
    if (req.method === 'GET') {
      if (!existsSync(file)) { res.statusCode = 404; res.end('{}'); return; }
      res.setHeader('content-type', 'application/json');
      res.end(readFileSync(file, 'utf-8'));
      return;
    }
    if (req.method === 'POST') {
      let selected;
      try { selected = saveWriteOrder.select(m[1], url); }
      catch { res.statusCode = 400; res.end('{"ok":false}'); return; }
      const chunks: Buffer[] = [];
      req.on('data', (c: Buffer | string) => { chunks.push(typeof c === 'string' ? Buffer.from(c, 'utf8') : c); });
      req.on('end', () => {
        const body = Buffer.concat(chunks).toString('utf8');
        try { JSON.parse(body); const written = saveWriteOrder.commit(selected, () => writeFileSync(file, body, 'utf-8')); res.statusCode = 200; res.end(JSON.stringify({ok:true, written})); }
        catch { res.statusCode = 400; res.end('{"ok":false}'); }
      });
      return;
    }
    res.statusCode = 405; res.end();
  };

  const ensure = (): void => { if (!existsSync(dir)) mkdirSync(dir, { recursive: true }); };

  return {
    name: 'disk-save',
    configureServer(server: ViteDevServer) { ensure(); server.middlewares.use(devPassivesHandler); server.middlewares.use(handler); },
    configurePreviewServer(server: PreviewServer) { ensure(); server.middlewares.use(devPassivesHandler); server.middlewares.use(handler); },
  };
}

// Forces a full page reload for edits under HMR_FULL_RELOAD_PREFIXES (see the
// table's comment for why). Dev-only by nature: `handleHotUpdate` never runs
// during a build or preview.
function reloadTreesPlugin() {
  return {
    name: 'hmr-full-reload-trees',
    handleHotUpdate(ctx: HmrContext): [] | undefined {
      // ctx.file is absolute and, on Windows, backslash-separated — fold both
      // to the posix shape the prefix table is written in.
      const rel = relative(ctx.server.config.root, ctx.file).replace(/\\/g, '/');
      if (!HMR_FULL_RELOAD_PREFIXES.some((p) => rel.startsWith(p))) return undefined;
      ctx.server.ws.send({ type: 'full-reload' });
      ctx.server.config.logger.info(`page reload ${rel} (reload tree — no partial HMR)`, { timestamp: true });
      return []; // no modules handed back → Vite skips partial propagation entirely
    },
  };
}

// Keep the startup reporter inside the document, including when every game chunk fails to load.
function crashCapturePlugin(): Plugin {
  const marker = '/* inline crash capture */';
  const file = fileURLToPath(new URL('./src/diagnostics/crashCapture.ts', import.meta.url));
  return {
    name: 'early-crash-capture',
    async transformIndexHtml(html) {
      if (!html.includes(marker)) return html;
      const { code } = await transformWithEsbuild(readFileSync(file, 'utf8'), file, { format: 'iife', target: 'es2020' });
      return html.replace(marker, () => code);
    },
  };
}

const rootPosix = fileURLToPath(new URL('.', import.meta.url)).replace(/\\/g, '/').replace(/\/$/, '');

export default defineConfig({
  plugins: [crashCapturePlugin(), diskSavePlugin(), reloadTreesPlugin(), loadingFramePlugin(), releaseIdentityPlugin(), abilityArtworkPlugin()],
  // All worker constructors request modules. Keep asset URLs relative to
  // import.meta.url. A classic worker bundle can bind Vite's generated
  // self.location.href to an unrelated local named self instead.
  worker: { format: 'es' },
  // Two pages: the game, and THE SKILL SHOWCASE ENGINE (showcase.html — the
  // sandboxed stage the game's showcases and the clip recorder play through;
  // docs/engine/skill-showcases.md). They share chunks, so the engine adds
  // only its own entry to every build (dist/, site/play/).
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        showcase: fileURLToPath(new URL('./showcase.html', import.meta.url)),
      },
      // the code both pages share (nearly all of it) is named for what it is
      output: { chunkFileNames: 'assets/shared-[hash].js' },
    },
  },
  // saves/ writes are DATA, not source — without this ignore, every zone-hop's
  // autosave tripped the watcher into a FULL RELOAD (killing the live world
  // mid-play and mid-QA; the long-standing "reload ate my test" gotcha).
  server: {
    // Generated HTML reports and sibling checkouts can trigger reloads while
    // the game or its separately requested showcase modules are loading.
    watch: { ignored: ['**/saves/**', '**/*.bak', '**/balance/reports/**', `${rootPosix}/.claude/**`] },
    // Enables the JS Self-Profiling API (`new Profiler(...)`) in dev — the
    // sampling profiler perf passes lean on; inert for normal play.
    headers: { 'Document-Policy': 'js-profiling' },
  },
});
