// ---------------------------------------------------------------------------
// Shared DOM & zoom-aware coordinate helpers for the UI layer.
// ---------------------------------------------------------------------------

import { uiScaleNow } from './uiScale';

const ESC_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};

/** Escape a string or number for interpolation into innerHTML — safe for text
 *  content and double-quoted HTML attributes while preserving prose apostrophes. */
export const esc = (s: string | number): string =>
  String(s).replace(/[&<>"]/g, c => ESC_MAP[c] ?? c);

/** Effective CSS zoom/scale factor mapping an element's unzoomed layout px
 *  (offsetWidth / clientWidth / scrollTop) to viewport getBoundingClientRect() px. */
export function elementCssScale(el: HTMLElement): number {
  const w = el.offsetWidth;
  if (w > 0) {
    const rw = el.getBoundingClientRect().width;
    if (rw > 0) return rw / w;
  }
  return uiScaleNow() || 1;
}
