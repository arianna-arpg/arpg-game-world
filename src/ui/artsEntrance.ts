import { encipher } from '../data/runescript';
import { entranceMetals } from './inventoryEntrance';
import { uiScaleNow } from './uiScale';

let nextArtsOrnamentSeq = 0;

/** The nib and the wet ink share one curve in page space. Only a short
 * length of the flourish stays lit, leaving the real controls legible. */
function quill(uid: number): string {
  return `
    <svg class="arts-writing" viewBox="0 0 400 660" preserveAspectRatio="none" focusable="false">
      <defs>
        ${entranceMetals('quill-' + uid)}
        <radialGradient id="arts-ink-light-${uid}">
          <stop stop-color="var(--ce-ivory)"/><stop offset=".18" stop-color="var(--ce-silver)" stop-opacity=".75"/>
          <stop offset="1" stop-color="var(--inv-light)" stop-opacity="0"/>
        </radialGradient>
        <path id="arts-ductus-${uid}" pathLength="1" d="
          M36 44 C81 10 103 96 147 65 S130 41 141 79
          C156 129 228 80 261 98 S242 144 249 116
          C263 74 340 123 322 161 C301 211 193 177 170 232
          C156 265 215 233 178 219 C134 201 59 266 55 298
          C50 333 110 328 151 311 C208 287 147 264 150 317
          C154 374 277 349 291 403 C303 446 339 399 297 399
          C244 399 112 463 91 504 C71 548 135 524 114 501
          C93 474 70 558 153 564 S273 522 320 582 Q343 610 285 601"/>
      </defs>
      <g class="arts-ink-trail" fill="none" stroke-linecap="round">
        <use href="#arts-ductus-${uid}" stroke="var(--inv-surface)" stroke-width="6" opacity=".54"/>
        <use href="#arts-ductus-${uid}" stroke="var(--ce-edge)" stroke-width="3.4" opacity=".86"/>
        <use href="#arts-ductus-${uid}" stroke="var(--ce-silver)" stroke-width="1.35"/>
      </g>
      <g class="arts-quill" style="offset-path:url(#arts-ductus-${uid})">
        <circle r="26" fill="url(#arts-ink-light-${uid})"/>
        <path fill="url(#quill-${uid}-steel)" stroke="var(--ce-silver)" stroke-width="1.5"
          d="M8 -14 Q9 -33 22 -48 L21 -39 Q30 -61 59 -71
             Q52 -55 38 -43 L47 -47 Q42 -36 27 -30 L34 -31 Q24 -18 8 -14Z"/>
        <path fill="var(--inv-raised)" opacity=".68" d="M11 -17 Q29 -43 57 -69 L39 -44 46 -46 28 -31 33 -31Z"/>
        <path fill="none" stroke="var(--ce-silver)" stroke-width="1.4"
          d="M4 -6 Q18 -34 54 -66 M18 -30 17 -37 M28 -42 30 -51 M22 -35 33 -39 M34 -49 43 -54"/>
        <path d="M0 0 2 -11 9 -16 13 -12 10 -6Z" fill="url(#quill-${uid}-metal)" stroke="var(--ce-ivory)"/>
        <path d="M0 0 6 -9 M5 -15 13 -10" stroke="var(--inv-surface)" stroke-width="1.2"/>
        <path d="M-9 0 -1 -1 0 -9 1 -1 9 0 1 1 0 9 -1 1Z" fill="var(--ce-ivory)"/>
      </g>
    </svg>`;
}

function wrappedScroll(): HTMLElement {
  const uid = ++nextArtsOrnamentSeq;
  const ornament = document.createElement('div');
  ornament.className = 'arts-scroll-ornament';
  ornament.setAttribute('aria-hidden', 'true');
  // The repeating inscription passes over the curved face as the winding pays out.
  const inscription = encipher('the arts');
  ornament.innerHTML = `
    <div class="arts-scroll-tooling"></div>
    ${quill(uid)}
    <div class="arts-spindle-track">
      <svg class="arts-spindle" viewBox="0 0 400 40" preserveAspectRatio="none" focusable="false">
        <defs>
          <linearGradient id="arts-shadow-${uid}" x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stop-color="var(--inv-surface)" stop-opacity="0"/>
            <stop offset="1" stop-color="var(--inv-surface)" stop-opacity=".7"/>
          </linearGradient>
          <linearGradient id="arts-metal-${uid}" x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stop-color="var(--inv-surface)"/><stop offset=".18" stop-color="var(--inv-edge)"/>
            <stop offset=".34" stop-color="var(--inv-light)"/><stop offset=".47" stop-color="var(--inv-edge)"/>
            <stop offset=".77" stop-color="var(--inv-raised)"/><stop offset=".93" stop-color="var(--inv-edge)"/>
            <stop offset="1" stop-color="var(--inv-surface)"/>
          </linearGradient>
          <linearGradient id="arts-wrap-${uid}" x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stop-color="var(--inv-surface)"/><stop offset=".18" stop-color="var(--inv-edge)"/>
            <stop offset=".36" stop-color="var(--scroll-fold)"/><stop offset=".56" stop-color="var(--inv-edge)"/>
            <stop offset=".83" stop-color="var(--inv-raised)"/><stop offset="1" stop-color="var(--inv-surface)"/>
          </linearGradient>
          <pattern id="arts-winding-${uid}" width="39" height="32" patternUnits="userSpaceOnUse">
            <path d="M5,-3Q22,5 25,17T16,37" fill="none" stroke="var(--inv-surface)" stroke-width="2.8" stroke-opacity=".8"/>
            <path d="M8,-3Q25,5 28,17T19,37" fill="none" stroke="var(--inv-light)" stroke-width="1" stroke-opacity=".6"/>
          </pattern>
          <pattern id="arts-script-${uid}" width="87" height="28" patternUnits="userSpaceOnUse">
            <text x="4" y="25" textLength="70" lengthAdjust="spacingAndGlyphs" class="runescript">${inscription}</text>
          </pattern>
          <clipPath id="arts-barrel-${uid}"><rect x="31" y="6" width="338" height="28" rx="4"/></clipPath>
          <g id="arts-finial-${uid}">
            <path d="M1,20 8,13 14,16H24V24H14L8,27Z" fill="url(#arts-metal-${uid})" stroke="var(--inv-edge)"/>
            <path d="M1,20 8,13 11,17 8,21Z" fill="var(--inv-light)"/>
            <path d="M8,21 13,18 14,22 8,27Z" fill="var(--inv-raised)"/>
            <path d="M16,13 19,11 22,13V27L19,29 16,27Z M24,7 28,4 32,7V33L28,36 24,33Z"
              fill="url(#arts-metal-${uid})" stroke="var(--inv-edge)"/>
            <path d="M19,13V26 M27,8V31" stroke="var(--inv-light)" stroke-width="1"/>
          </g>
          <g id="arts-collar-${uid}">
            <path d="M0,7Q4,4 8,7V33Q4,36 0,33Z" fill="url(#arts-metal-${uid})" stroke="var(--inv-surface)"/>
            <path d="M1,12 4,8 7,12 4,16Z M1,23 4,19 7,23 4,27Z" fill="var(--inv-raised)" stroke="var(--scroll-fold)" stroke-width=".8"/>
          </g>
        </defs>
        <rect x="30" y="0" width="340" height="7" fill="url(#arts-shadow-${uid})"/>
        <rect x="20" y="14" width="360" height="12" rx="4" fill="url(#arts-metal-${uid})"/>
        <g clip-path="url(#arts-barrel-${uid})">
          <rect x="30" y="5" width="340" height="30" fill="url(#arts-wrap-${uid})"/>
          <rect x="30" y="5" width="340" height="30" fill="url(#arts-winding-${uid})"/>
          <g class="arts-wound-script"><rect x="41" y="-20" width="318" height="126" fill="url(#arts-script-${uid})"/></g>
          <path d="M30,8Q190,4 370,8 M30,32Q215,36 370,32" fill="none" stroke="var(--scroll-fold)" stroke-width="1"/>
        </g>
        <use href="#arts-finial-${uid}"/><use href="#arts-finial-${uid}" transform="translate(400 0) scale(-1 1)"/>
        <use href="#arts-collar-${uid}" x="40"/><use href="#arts-collar-${uid}" x="352"/>
        <g class="arts-scroll-binding">
          <path d="M187,6Q199,2 210,6L216,34Q202,38 190,34Z" fill="url(#arts-metal-${uid})" stroke="var(--inv-surface)"/>
          <path d="m200,5 13,15 -13,15 -13,-15Z" fill="var(--inv-raised)" stroke="var(--scroll-fold)"/>
          <path d="m200,10 6,10 -6,10 -6,-10Z" fill="var(--inv-edge)" stroke="var(--inv-light)"/>
          <path d="m200,12 1,8 -5,0Z" fill="var(--inv-light)"/>
        </g>
      </svg>
    </div>
    <svg class="arts-scroll-socket" viewBox="0 0 24 40" preserveAspectRatio="none" focusable="false">
      <path d="M24,1H11L3,7V33L11,39H24Z" fill="var(--inv-raised)" stroke="var(--inv-edge)"/>
      <path d="M23,4H12L7,9V31L12,36H23" fill="none" stroke="var(--scroll-fold)"/>
      <ellipse cx="9" cy="20" rx="5" ry="13" fill="var(--inv-surface)" stroke="var(--inv-edge)" stroke-width="2"/>
      <path d="m17,6 2,2 -2,2 -2,-2Z m0,24 2,2 -2,2 -2,-2Z" fill="var(--inv-light)"/>
    </svg>`;
  return ornament;
}

export function openArtsFilm(panel: HTMLElement, inventory: HTMLElement, signal: AbortSignal): Animation | undefined {
  const tab = inventory.querySelector(`[aria-controls~="${CSS.escape(panel.id)}"]`)?.getBoundingClientRect();
  const page = tab?.width && tab.height ? panel.getBoundingClientRect() : null;
  const scale = page ? uiScaleNow() : 1;
  if (tab && page) {
    panel.setAttribute('data-arts-opening', tab.left < page.left ? 'left' : 'right');
    panel.style.setProperty('--arts-ribbon-y', `${(tab.top + tab.height / 2 - page.top) / scale}px`);
  }
  const film = panel.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === 'arts-unroll');
  if (!film) {
    panel.style.removeProperty('--arts-ribbon-y');
    return;
  }
  const ornament = wrappedScroll();
  panel.append(ornament);
  signal.addEventListener('abort', () => panel.style.removeProperty('--arts-ribbon-y'), { once: true });
  // A skill learned during the entrance can replace all children. Restore the
  // same ornament before paint, still on the persistent panel's original clock.
  const mount = new MutationObserver(() => {
    if (ornament.parentElement !== panel) panel.append(ornament);
  });
  mount.observe(panel, { childList: true });
  signal.addEventListener('abort', () => {
    mount.disconnect();
    ornament.remove();
  }, { once: true });
  return film;
}
