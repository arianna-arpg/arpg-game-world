/** Shared presentation coverage. Selectors are the opt-in contract: dynamically
 * created surfaces inherit immediately, without observing or rebuilding DOM.
 * Full-screen backdrops stay with their owners; theme the actual card inside. */
export const INTERFACE_SURFACES = {
  frames: [
    '.panel:not(#passive-tree,.inventory-surface):not(:has(> .front-screen, > .side-screen, > .wardrobe))',
    '.side-pane', '.wardrobe', '.menu-tray', '.memory-reveal-box',
    '.choice-popup', '.kit-pop', '.seal-box', '.interface-dialog',
    '#story-card', '#mu-card',
  ],
  compact: ['.tooltip', '.vault-toast'],
  controls: [
    '#passive-tree', '.panel:not(#passive-tree):not(:has(> .front-screen))', '.side-screen', '.wardrobe', '.menu-bar',
    '.memory-reveal', '.choice-popup', '.kit-pop', '.seal-box', '.interface-dialog',
    '#escape-menu', '#story-card', '#death-screen', '#mu-card', '#class-select', '#expedition-setup',
  ],
  headings: [
    '.panel:not(#passive-tree,.inventory-surface,#inventory,.inventory-page,[data-interface-preview]):not(:has(> .front-screen, > .side-screen, > .wardrobe)) > h2',
    '.panel:not(#passive-tree,.inventory-surface,#inventory,.inventory-page,[data-interface-preview]):not(:has(> .front-screen, > .side-screen, > .wardrobe)) > h1',
    '.interface-dialog > h2', '.interface-heading', '.wardrobe header h1',
    '.memory-reveal-box > h1', '.seal-box > h2',
    '#escape-menu > h1', '#start-menu:not(:has(> .front-screen)) > h1',
  ],
  tabs: [
    '.folio-strip .folio-tab', '.book-tabs button', '.realm-tabs button',
    '.wardrobe .wd-tabs button', '.codex nav button',
    '#account-screen .book-tabs button', '#start-menu .book-tabs button', '#escape-menu .codex nav button',
  ],
  entrances: [
    '.panel:not(#passive-tree,.hidden,.inventory-surface):not(:has(> .front-screen, > .side-screen, > .interface-page))',
    '#start-menu:not(.hidden):has(> .front-screen)', '#front-backdrop[data-front-enter]',
    '.side-pane', '.interface-page', '.menu-tray:not(.hidden)', '.interface-dialog', '.seal-box',
  ],
} as const;

const styleId = 'interface-surface-theme';
const scope = (selectors: readonly string[]): string => `:root[data-interface-theme] :is(${selectors.join(',')})`;

/** Shared paint and explicitly opted-in page/footer layout. Gameplay panel
 * geometry, semantic colors, attention and disabled behavior stay authoritative. */
export function installInterfaceSurfaceStyles(): void {
  if (document.getElementById(styleId)) return;
  const style = document.createElement('style'); style.id = styleId;
  const frame = scope(INTERFACE_SURFACES.frames), compact = scope(INTERFACE_SURFACES.compact);
  const controls = scope(INTERFACE_SURFACES.controls), headings = scope(INTERFACE_SURFACES.headings);
  const tabs = scope(INTERFACE_SURFACES.tabs);
  const neutral = ':not(.bound,.active,.danger,.lit,.selected,.chosen,.locked,.sealed,.skill-tree-link,.rack-unlearn,.arts-chevron-btn,.inspect-link,[data-inspect-close],[data-chart-mark],[aria-pressed=true],[aria-selected=true],[aria-current=true])';
  // Tabs own their ornament grammar. Plain controls share one complete material,
  // including ink and feedback, instead of inheriting old per-menu gold rules.
  const buttons = `${controls} button:where(${neutral}):not(:where(${INTERFACE_SURFACES.tabs.join(',')},.build-ribbon,.folio-x,.wd-swatch,[data-front-motion]))`;
  style.textContent = `
    ${frame}, ${compact}, ${controls} {
      --panel-bg:var(--inv-surface); --panel-border:var(--inv-line);
      --text:var(--inv-text); --text-dim:var(--inv-muted);
      scrollbar-color:var(--inv-edge) var(--inv-surface);
    }
    ${frame} {
      color:var(--inv-text); border-color:var(--inv-edge); border-top-color:var(--inv-light);
      border-radius:var(--inv-frame-radius); background:var(--inv-frame-detail),var(--inv-panel-fill);
      box-shadow:var(--inv-frame-shadow);
    }
    ${compact} { color:var(--inv-text); background:var(--inv-panel-fill); border-color:var(--inv-edge);
      box-shadow:inset 0 0 0 2px #08141a,0 8px 25px #0009; }
    ${headings} { position:relative; color:var(--inv-title); border-bottom-color:transparent; font-family:Georgia,serif; font-weight:400; }
    ${controls} :where(.options-body h1,.wardrobe h2) { color:var(--inv-title); font-family:Georgia,serif; font-weight:400; }
    ${headings}::after { content:''; position:absolute; pointer-events:none; left:0; right:0; bottom:-5px;
      height:8px; background:var(--inv-divider-art); }
    ${buttons}:is(:enabled,:disabled) {
      color:var(--inv-text); border-color:var(--inv-edge); border-radius:var(--inv-control-radius);
      background:var(--inv-control-fill); box-shadow:var(--inv-control-shadow);
      transition:background var(--inv-control-ms),border-color var(--inv-control-ms),box-shadow var(--inv-control-ms),color var(--inv-control-ms);
    }
    ${buttons}:is(:hover,:focus-visible):not(:disabled) {
      color:var(--inv-text); background:var(--inv-control-hover); border-color:var(--inv-light); box-shadow:var(--inv-control-glow);
    }
    ${buttons}:disabled { color:var(--inv-muted); border-color:var(--inv-line); box-shadow:none; }
    ${controls} :where(input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=color]),select:not([data-sheet-inspect]),textarea) {
      color:var(--inv-text); background:var(--inv-surface); border-color:var(--inv-edge);
    }
    ${controls} :where(select:not([data-sheet-inspect]) option) { color:var(--inv-text); background:var(--inv-surface); }
    ${controls} :where(.skill-entry) { background:var(--inv-equip-fill); box-shadow:inset 0 1px #b9d5c311,0 2px 4px #0003; }
    ${controls} :where(input[type=checkbox],input[type=radio],input[type=range]) { accent-color:var(--inv-light); }
    ${controls} :where(button,input,select,textarea):focus-visible { outline:2px solid var(--inv-light); outline-offset:2px; }
    ${tabs} { position:relative; color:var(--inv-muted); background:var(--inv-tab-detail),var(--inv-control-fill);
      border-color:var(--inv-edge); border-radius:var(--inv-tab-radius); text-shadow:0 1px 2px #0009; }
    ${tabs}:hover:not(:disabled) { color:var(--inv-text); background:var(--inv-tab-detail),var(--inv-control-hover); border-color:var(--inv-light); }
    ${tabs}:is(.now,.active,[aria-selected=true],[aria-pressed=true],[aria-current=true]) {
      color:var(--inv-text); background:var(--inv-tab-detail),var(--inv-tab-active); border-color:var(--inv-light);
    }
    ${tabs}:is(:hover,:focus-visible):not(:disabled) { box-shadow:var(--inv-control-glow); }
    :root[data-interface-theme] .folio-strip .folio-x { color:var(--inv-muted); border-color:var(--inv-edge);
      background:var(--inv-control-fill); border-radius:var(--inv-tab-radius); }
    :root[data-interface-theme] .folio-strip .folio-x:hover { color:var(--inv-text); border-color:var(--inv-light); }
    :root[data-interface-theme] .npc-dialogue::before { border-color:color-mix(in srgb,var(--inv-edge) 35%,transparent); }
    :root[data-interface-theme] .dialogue-layout { scrollbar-color:var(--inv-edge) var(--inv-surface); }
    :root[data-interface-theme] .dialogue-portrait { background:var(--inv-item-fill); border-color:var(--inv-edge); }
    :root[data-interface-theme] :is(.dialogue-progress,.wd-muted,.menu-group) { color:var(--inv-muted); }
    :root[data-interface-theme] .side-pane {
      --side-text:var(--inv-text); --side-muted:var(--inv-muted); --side-accent:var(--inv-light);
      --side-line:var(--inv-line); --side-surface:var(--inv-surface);
    }
    :root[data-interface-theme] .codex {
      --cx-text:var(--inv-text); --cx-muted:var(--inv-muted); --cx-accent:var(--inv-light);
      --cx-line:var(--inv-line); --cx-surface:var(--inv-surface);
    }
    :root[data-interface-theme] .side-head h1::after { background:var(--inv-divider-art); }
    :root[data-interface-theme] :is(.wardrobe .wd-card,.codex .cx-card)[aria-pressed=true] {
      color:var(--inv-text); border-color:var(--inv-light); background:var(--inv-tab-active); box-shadow:inset 2px 0 var(--inv-light);
    }
    :root[data-interface-theme] :is(.wardrobe .wd-card,.codex .cx-card)[aria-pressed=true]:is(:hover,:focus-visible) {
      background:var(--inv-control-hover); box-shadow:inset 2px 0 var(--inv-light),var(--inv-control-glow);
    }
    :root[data-interface-theme] :is(.wardrobe .wd-card,.codex .cx-card) { border-radius:var(--inv-control-radius); }
    :root[data-interface-theme] .menu-row:not(.sealed) svg { color:var(--inv-light); }
    :root[data-interface-theme] #mu-card .cdesc { color:var(--inv-muted); }
    :root[data-interface-theme] .interface-page { display:flex; flex-direction:column; height:100%; min-height:0; padding:0; overflow:hidden; }
    :root[data-interface-theme] .interface-page-body { flex:1 1 auto; min-height:0; overflow:auto; padding:24px 26px; scrollbar-gutter:stable; }
    :root[data-interface-theme] :is(.panel,.interface-page) .interface-footer {
      display:flex; flex:0 0 auto; flex-direction:row; flex-wrap:wrap; align-items:center; justify-content:flex-end;
      gap:10px; margin:14px 0 0; padding:14px 0 0; border-top:1px solid var(--inv-line);
    }
    :root[data-interface-theme] :is(.panel,.interface-page) .interface-footer button { width:auto; max-width:100%; margin:0; padding:9px 22px; }
    :root[data-interface-theme] .interface-page > .interface-footer { margin:0; padding:14px 26px; max-height:35%; overflow:auto; background:var(--inv-surface); }
    ${scope(INTERFACE_SURFACES.entrances)} { animation:interface-arrive var(--inv-enter-ms) ease-out; }
    @keyframes interface-arrive { from { opacity:0; } to { opacity:1; } }
    @media(prefers-reduced-motion:reduce) {
      :root[data-interface-theme] .folio-strip .folio-tab.fresh { animation:none; border-color:#e8d49a; }
      ${scope(INTERFACE_SURFACES.entrances)} { animation:none; }
      ${buttons}:is(:enabled,:disabled), ${tabs} { transition:none; }
    }
  `;
  document.head.appendChild(style);
}
