// Inlined before the module graph by Vite so an unavailable game bundle can still report itself.
export interface CrashEntry { t: number; kind: string; msg: string; stack?: string; source?: string }
interface ArchivedCrash { id?: string; t: number; summary: string; text: string }
declare global {
  interface Window {
    __hwCrash: typeof capture;
    __HOLLOW_WAKE_BUILD__?: { version?: string; commit?: string; branch?: string; buildId?: string; builtAt?: string; dirty?: boolean };
  }
}
const archiveKey = 'arpg_crash_reports_v1'; // Includes the original {t,summary,text} reports.
const session = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
const benignResizeObserverRe = /^(?:Uncaught (?:Error|DOMException):\s*)?ResizeObserver loop (?:completed with undelivered notifications|limit exceeded)/i;
const bounded = (s: string, limit: number): string => s.length <= limit ? s : s.slice(0, limit - 14) + ' …[truncated]';
function messageOf(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && typeof (value as { message?: unknown }).message === 'string') {
    return (value as { message: string }).message;
  }
  return '';
}
/** W3C ResizeObserver §4.3 loop notifications defer remaining observations to the next frame and are non-fatal. */
function ignore(msg: unknown, err?: unknown): boolean {
  const a = messageOf(msg).trim();
  const b = messageOf(err).trim();
  return (a.length > 0 && benignResizeObserverRe.test(a)) || (b.length > 0 && benignResizeObserverRe.test(b));
}
function clean(s: string): string {
  // Strip URL query/fragment credentials from stack frames and resource addresses, retaining line/column.
  return s.replace(/((?:https?|file):\/\/[^\s?#)]+)[?#][^\s)]*/gi, (_m, base: string) => base + (/(:\d+:\d+)$/.exec(_m)?.[1] ?? ''));
}
function describe(value: unknown): string {
  if (value == null) return String(value);
  if (typeof value !== 'object') return bounded(String(value), 1024);
  const e = value as { name?: unknown; message?: unknown; code?: unknown };
  if (typeof e.message === 'string') return bounded(e.message, 1024);
  // Never serialize an arbitrary rejection payload (it may contain a save, URL or request body).
  const keys = Object.keys(value).slice(0, 8).join(', ');
  return bounded(`${typeof e.name === 'string' ? e.name : 'Object'}${typeof e.code === 'number' || typeof e.code === 'string' ? ' code=' + e.code : ''} [${keys}]`, 512);
}
function entry(kind: string, error: unknown, source?: string): CrashEntry {
  let msg = '(unreadable error)';
  const frames: string[] = [];
  const seen = new Set<unknown>();
  function visit(e: unknown, label: string, depth: number): void {
    if (depth > 3 || frames.length >= 8 || seen.has(e)) return;
    if (e && typeof e === 'object') seen.add(e);
    const ex = e as { stack?: unknown; cause?: unknown; errors?: unknown };
    const stack = typeof ex?.stack === 'string' ? bounded(ex.stack, depth ? 1200 : 4600) : '';
    if (label || stack) frames.push(label + (stack || describe(e)));
    if (ex?.cause !== undefined) visit(ex.cause, 'Caused by: ', depth + 1);
    if (Array.isArray(ex?.errors)) for (const child of ex.errors.slice(0, 3)) visit(child, 'Related: ', depth + 1);
  }
  try { msg = clean(describe(error)); visit(error, '', 0); } catch { /* Preserve what was readable. */ }
  return { t: Date.now(), kind, msg, stack: clean(bounded(frames.join('\n'), 8000)), source: source && clean(bounded(source, 1000)) };
}
function append(ring: CrashEntry[], row: CrashEntry): void {
  if (ring.length >= 20) ring.shift();
  ring.push(row);
}
function history(): ArchivedCrash[] {
  try {
    const rows: unknown = JSON.parse(localStorage.getItem(archiveKey) ?? '[]');
    return Array.isArray(rows) ? rows.filter(r => r && Number.isFinite(r.t) && typeof r.summary === 'string' && typeof r.text === 'string').slice(0, 5) : [];
  } catch { return []; }
}
function retain(fatal: CrashEntry, text: string): boolean {
  const row = { t: fatal.t, id: session + '-' + fatal.t, summary: fatal.msg.slice(0, 200), text };
  const previous = history().filter(r => r.id !== row.id).slice(0, 4);
  for (;;) {
    try { localStorage.setItem(archiveKey, JSON.stringify([row, ...previous])); return true; }
    catch { if (!previous.length) return false; previous.pop(); }
  }
}
function environment(): string {
  const b = window.__HOLLOW_WAKE_BUILD__;
  return [`build: ${b?.buildId || 'local/unstamped'} · version ${b?.version ?? '?'} · ${b?.branch ?? '?'} @ ${b?.commit ?? '?'} · built ${b?.builtAt ?? '?'} · modified ${b?.dirty ?? 'unknown'}`,
    `page: ${location.origin}${location.pathname}\nagent: ${navigator.userAgent}`,
    `viewport: ${innerWidth}×${innerHeight} @ ${devicePixelRatio}x; fullscreen=${!!document.fullscreenElement}; visibility=${document.visibilityState}; uptime=${Math.round(performance.now())}ms`].join('\n');
}
function format(fatal: CrashEntry, ring: readonly CrashEntry[], scene: string, device = environment()): string {
  const primary = (e: CrashEntry) => [e.source && 'source: ' + e.source, e.stack].filter(Boolean).join('\n');
  const related = ring.filter(e => e !== fatal).slice(-12).map(e =>
    `[${new Date(e.t).toISOString()}] ${e.kind}: ${bounded(e.msg, 350)}\n${bounded(primary(e), 540)}`);
  return [`Hollow Wake — crash report v2 · ${session}`, new Date(fatal.t).toISOString(),
    `FATAL ${fatal.kind}: ${fatal.msg}`, primary(fatal) || '(no stack or source available)',
    '', device, '', bounded(scene, 24000), '', 'Other captured errors (oldest first)', ...related].join('\n');
}
const capture = { entry, append, history, retain, format, environment, ignore };
window.__hwCrash = capture;
