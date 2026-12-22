// ---------------------------------------------------------------------------
// THE CRASH OVERLAY — the DOM face of the crash trap. src/main.ts owns the
// handlers (window.onerror / onunhandledrejection / the rAF-loop catch) and
// records the FIRST fatal before drawing it. Recent reports are local to this browser.
// It deliberately imports nothing from the engine — a crashed frame must not
// be asked to help describe itself.
//
// LAWS:
//  - Never auto-dismissed. A crash is a stop, not a toast.
//  - RESTART, not return-to-menu: the save stand-down (meta/persistence.ts
//    suppressSaves) is page-lifetime — after a fatal, nothing persists until
//    a restart rebuilds clean module state. A "return to menu" that let the
//    player start a run which would silently never save is a trap, so the
//    one action offered is the honest one: reload (the same restart
//    resetAccount already trusts). The quit-flush save that reload fires is
//    itself refused by the latch — the broken frame cannot ride out the door.
//  - The screen and the archive use the same report assembled by the early recorder.
// ---------------------------------------------------------------------------

import type { CrashEntry } from '../diagnostics/crashCapture';
import { Z_LADDER } from './zorder';

let shown = false;

/** Is the overlay up? (The negative control reads this through __game.) */
export function errorOverlayShown(): boolean { return shown; }

/** Copy via the async clipboard, falling back to a select+execCommand
 *  textarea; if even that refuses, the textarea stays visible and selected
 *  so the player can copy by hand. Reports success back for button feedback. */
function copyDetails(text: string, host: HTMLElement, done: (ok: boolean) => void): void {
  const fallback = (): void => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:absolute;left:-9999px;top:0;';
    host.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    if (ok) { ta.remove(); done(true); return; }
    // Manual last resort: park the textarea visibly, selected, in the panel.
    ta.style.cssText = 'width:100%;height:90px;margin-top:8px;background:#14141c;'
      + 'color:#d8d4c8;border:1px solid var(--panel-border);font-size:11px;user-select:text;';
    ta.select();
    done(false);
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => done(true), fallback);
  } else {
    fallback();
  }
}

/** Export exactly what Copy details and Recent crashes show, without a clipboard permission. */
function downloadButton(report: () => string, time: number): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Save report';
  button.onclick = () => {
    const href = URL.createObjectURL(new Blob([report()], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = href;
    link.download = 'hollow-wake-crash-' + new Date(time).toISOString().replace(/[:.]/g, '-') + '.txt';
    try { link.click(); } finally { window.setTimeout(() => URL.revokeObjectURL(href), 1000); }
  };
  return button;
}

/** Raise the overlay once. The report getter includes related errors received after drawing. */
export function showErrorOverlay(fatal: CrashEntry, report: () => string, retained: boolean): void {
  if (shown) return;
  shown = true;

  const wrap = document.createElement('div');
  wrap.id = 'crash-overlay';
  wrap.style.cssText = `position:fixed;inset:0;z-index:${Z_LADDER.error};background:rgba(5,5,8,0.88);`
    + 'display:flex;align-items:center;justify-content:center;';

  const panel = document.createElement('div');
  panel.className = 'panel'; // the shared panel skin (index.html)
  panel.style.cssText = 'position:relative;width:min(680px,calc(92vw / var(--ui-scale, 1)));max-height:calc(86dvh / var(--ui-scale, 1));'
    + 'display:flex;flex-direction:column;user-select:text;-webkit-user-select:text;';
  panel.innerHTML = `
    <h2 style="color:#c03030;border-bottom-color:#5a2a2a;">The run hit an error</h2>
    <p id="crash-msg" style="margin:0 0 8px;font-size:13px;color:#fff;"></p>
    <pre id="crash-stack" style="flex:1 1 auto;min-height:60px;overflow:auto;margin:0;
      background:#0c0c12;border:1px solid var(--panel-border);border-radius:4px;
      padding:8px;font-size:11px;line-height:1.45;color:#a8a498;white-space:pre-wrap;"></pre>
    <p style="margin:10px 0 0;font-size:12px;color:var(--text-dim);">
      Restart to return to your last good save.
      ${retained ? 'Find this report under Options → Save data → Recent crashes.'
        : 'This browser could not keep the report. Copy Details before restarting.'}
    </p>
    <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:12px;">
      <button id="crash-copy"></button>
      <button id="crash-restart"></button>
    </div>
    <style>
      #crash-overlay button {
        background: linear-gradient(180deg, #30304a, #232338);
        color: var(--gold); border: 1px solid var(--gold); border-radius: 5px;
        font-size: 14px; font-family: inherit; cursor: var(--cursor-point, pointer); padding: 8px 24px;
        box-shadow: 0 1px 4px rgba(0,0,0,0.45);
      }
      #crash-overlay button:hover { background: linear-gradient(180deg, #3d3d5c, #2b2b46); }
    </style>`;

  (panel.querySelector('#crash-msg') as HTMLElement).textContent
    = `${fatal.kind}: ${fatal.msg}`;
  (panel.querySelector('#crash-stack') as HTMLElement).textContent
    = fatal.stack || '(no stack captured)';

  const copyBtn = panel.querySelector('#crash-copy') as HTMLButtonElement;
  copyBtn.textContent = 'Copy Details';
  copyBtn.addEventListener('click', () => {
    copyDetails(report(), panel, (ok) => {
      copyBtn.textContent = ok ? 'Copied ✓' : 'Copy failed — select above';
      window.setTimeout(() => { copyBtn.textContent = 'Copy Details'; }, 2000);
    });
  });

  const restartBtn = panel.querySelector('#crash-restart') as HTMLButtonElement;
  restartBtn.before(downloadButton(report, fatal.t));
  restartBtn.textContent = 'Restart Game';
  restartBtn.addEventListener('click', () => location.reload());

  wrap.appendChild(panel);
  (document.body ?? document.documentElement).appendChild(wrap);
}

export function showCrashHistory(host: HTMLElement): void {
  const reports = window.__hwCrash.history();
  if (!reports.length) {
    host.textContent = 'No game crashes recorded in this browser.';
    return;
  }
  for (const report of reports) {
    const row = document.createElement('details');
    const title = document.createElement('summary');
    title.textContent = `${new Date(report.t).toLocaleString()} · ${report.summary}`;
    const body = document.createElement('pre');
    body.textContent = report.text;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = 'Copy details';
    copy.onclick = () => copyDetails(report.text, row, ok => {
      copy.textContent = ok ? 'Copied' : 'Select and copy below';
    });
    row.append(title, body, copy, downloadButton(() => report.text, report.t));
    host.append(row);
  }
}
