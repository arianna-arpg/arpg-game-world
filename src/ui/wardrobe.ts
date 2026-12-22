import { renderWardrobeSymbols } from './wardrobeSymbols';
import { COSMETICS, COSMETIC_SLOTS, HOTBAR_FRAMES, type HotbarFrame, type CosmeticLoadout, type CosmeticSlot } from '../engine/cosmetics';
import { SKILLS } from '../data/skills';
import { COSMETIC_CFG } from '../data/cosmetics';
import type { Account } from '../meta/account';
import { applySkillColorCosmetic, buyCosmetic, cosmeticAcquisition, cosmeticCharges, cosmeticPick,
  equipCosmetic, ownsCosmetic, setSkillCosmeticColor, settleCosmetics, skillColorUnlocked } from '../meta/cosmetics';
import { drawCosmeticModelTile, drawCosmeticPreview, drawCosmeticSummonTile, cosmeticPreviewSummon, cosmeticPreviewSummons } from '../render/vis/cosmetics';
import { drawLevelPoint } from '../render/vis/levelPoint';
import { LEVEL_FINISHES } from '../data/ascentArt';
import { cosmeticHotbar, drawCosmeticStyleTile } from '../render/vis/cosmeticEffects';
import type { BodyLook } from '../render/vis/body';
import { hollowWakeMenuHeader } from './brand';
import { renderWardrobeInterface, type WardrobeInterfaceOptions } from './wardrobeInterface';
import { renderWardrobeCursor, type WardrobeHudOptions } from './wardrobeCursor';
import { renderInterfacePage } from './interfacePage';
import { esc } from './dom';
interface WardrobeOptions {
  account: Account; save: () => void; back: () => void; body: BodyLook;
  skills: readonly { id: string; name: string }[];
  interfaceStyle: WardrobeInterfaceOptions;
  hud: WardrobeHudOptions;
  floatKinds?:Record<string,boolean>;
}
function installStyles(): void {
  if (document.getElementById('wardrobe-styles')) return;
  const style = document.createElement('style'); style.id = 'wardrobe-styles';
  style.textContent = `
  :is(#start-menu,#escape-menu,#account-screen):has(> .wardrobe) { width:min(1080px,calc(94vw / var(--ui-scale,1))); height:min(900px,calc(90dvh / var(--ui-scale,1))); min-width:0; max-width:none; max-height:none; padding:0; overflow:hidden; background:transparent; border:0; }
  .wd-aim-preview { margin:0; }
  .wd-aim-preview canvas { background:var(--inv-panel-fill);color:var(--inv-light); }
  .wd-aim-preview figcaption { margin:.5em 0;color:var(--inv-muted);text-align:center; }
  .wd-hud-controls fieldset { margin:0 0 12px;padding:8px 14px;border:1px solid var(--inv-edge);min-inline-size:0; }
  .wd-hud-controls legend { padding:0 6px;color:var(--inv-title);font:17px var(--inv-heading-font,Georgia,serif); }
  .wd-hud-controls label { display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;margin:6px 0; }
  .wd-hud-controls label > span { display:inline-flex;align-items:center;gap:8px;max-width:100%; }
  .wd-hud-controls output { min-width:4ch;text-align:right;font-variant-numeric:tabular-nums; }
  .wardrobe .wd-hud-controls input[type=checkbox] { flex:none;min-width:0; }
  .wd-tints { display:flex;flex-wrap:wrap;justify-content:end;gap:4px; }
  .wardrobe .wd-tints button { display:grid;place-items:center;padding:0;width:27px;height:27px;min-width:0; }
  .wd-tints button::after { content:'';display:block;width:15px;height:15px;border-radius:inherit;background:var(--swatch); }
  .wd-tints button[aria-pressed=true] { outline:1px solid var(--inv-light); }
  .wardrobe { color:var(--inv-text); border:1px solid var(--inv-edge); text-align:left; font:13px/1.55 'Segoe UI',sans-serif; box-sizing:border-box; overflow-wrap:anywhere; }
  .wardrobe * { box-sizing:border-box; }
  .wardrobe h1, :is(#escape-menu,#account-screen) .wardrobe h1 { font:normal 29px/1.15 Georgia,serif; margin:0; color:var(--inv-title); letter-spacing:.5px; }
  .wardrobe h2 { color:var(--inv-title); font:normal 20px/1.3 Georgia,serif; margin:8px 0; }
  .wardrobe p { margin:8px 0; }
  .wardrobe header { display:flex; gap:20px; justify-content:space-between; align-items:center; margin-bottom:18px; }
  .wardrobe small,.wardrobe .wd-muted { color:var(--inv-muted); }
  .wardrobe .wd-eyebrow { font:11px/1.5 sans-serif; text-transform:uppercase; letter-spacing:2px; color:var(--inv-light); }
  .wardrobe .wd-layout { display:grid; grid-template-columns:minmax(255px,0.85fr) minmax(300px,1.4fr); gap:24px; }
  .wardrobe canvas { width:100%; height:auto; border:1px solid var(--inv-line); border-radius:var(--inv-control-radius); display:block; }
  .wardrobe button,.wardrobe select,.wardrobe input { font:12px/1.4 'Segoe UI',sans-serif; color:var(--inv-text); background:var(--inv-control-fill); border:1px solid var(--inv-edge); border-radius:var(--inv-control-radius); padding:9px 12px; }
  .wardrobe button { cursor:pointer; }
  .wardrobe button:hover:not(:disabled),.wardrobe button:focus-visible:not(:disabled) { border-color:var(--inv-light); background:var(--inv-control-hover); }
  .wardrobe button:disabled { opacity:0.5; cursor:default; }
  .wardrobe .wd-tabs { display:flex; flex-wrap:wrap; gap:6px; margin:0 0 12px; }
  .wardrobe [aria-selected=true],.wardrobe [aria-pressed=true] { border-color:var(--inv-light); background:var(--inv-tab-active); }
  .wardrobe .wd-tools { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:12px; }
  .wardrobe input { flex:1; min-width:100px; }
  .wardrobe .wd-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; max-height:340px; overflow-y:auto; padding:2px; }
  .wardrobe .wd-card { padding:14px; text-align:left; min-height:115px; position:relative; }
  .wardrobe .wd-card b,.wardrobe .wd-card small { display:block; }
  .wardrobe .wd-swatch { width:28px; height:28px; border-radius:50%; margin-bottom:8px; background:radial-gradient(circle at 35% 25%,#ffffffa0,var(--swatch) 55%,#101820); box-shadow:0 0 18px color-mix(in srgb,var(--swatch) 25%,transparent); }
  .wardrobe canvas.wd-model-thumb { width:100%; height:95px; border:0; background:radial-gradient(ellipse,color-mix(in srgb,var(--inv-edge) 35%,transparent),transparent 70%); object-fit:contain; }
  .wardrobe canvas.wd-effect-thumb { width:110px; height:40px; border:0; object-fit:contain; margin-bottom:5px; }
  .wardrobe .wd-color-controls { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-top:12px; }
  .wardrobe input[type=color] { width:52px; height:42px; padding:3px; flex:0 0 52px; min-width:0; cursor:pointer; }
  .wardrobe input[data-wd-hex] { width:115px; flex:0 0 115px; font-family:monospace; }
  .wardrobe .wd-state { position:absolute; top:12px; right:10px; font:10px sans-serif; text-transform:uppercase; letter-spacing:1px; color:var(--inv-muted); }
  .wardrobe .wd-detail { margin-top:14px; padding-top:12px; border-top:1px solid var(--inv-line); min-height:175px; }
  .wardrobe .wd-detail.wd-picker-detail { margin:0 0 16px; padding:0 0 14px; border-top:0; border-bottom:1px solid var(--inv-line); }
  .wardrobe .wd-actions { display:flex; gap:8px; flex-wrap:wrap; margin-top:14px; }
  .wardrobe .wd-primary { background:var(--inv-tab-active); border-color:var(--inv-light); }
  .wardrobe .wd-outfit { display:flex; flex-wrap:wrap; gap:6px; margin:12px 0; font-size:12px; }
  .wardrobe .wd-outfit span { border:1px solid var(--inv-line); padding:4px 8px; border-radius:var(--inv-control-radius); }
  .wardrobe .wd-note { color:var(--inv-light); min-height:22px; }
  .wardrobe .wd-interface-stage { padding:12px 6px 12px 40px; }
  .wardrobe .interface-preview { position:relative; width:auto; padding:16px; text-align:left; zoom:1; }
  .wardrobe .interface-preview[data-ui-divider=silver] .inv-heading-ornament { --inv-heading-jewel:min(124px,calc(100% - 18px)); }
  .wardrobe .interface-preview .folio-strip { scale:1; transform:none; overflow-x:auto; }
  .wardrobe .interface-preview > h2 { font-size:15px; margin:0 0 10px; }
  .wardrobe .interface-preview .build-ribbon { padding:8px 3px; font:10px/1.3 sans-serif; }
  .wardrobe .wd-interface-slots { display:grid; grid-template-columns:repeat(4,1fr); gap:3px; margin:10px 0; }
  .wardrobe .wd-interface-slots > span { height:32px; background:var(--inv-cell-fill); border:1px solid var(--inv-cell-edge); }
  .wardrobe .wd-interface-slots > span,.wardrobe .wd-gear-board > span { display:grid;place-items:center; }
  .wardrobe .wd-gear-board { display:flex;gap:5px;align-items:center;justify-content:center;padding:12px 0; }
  .wardrobe .wd-gear-board > span { width:44px;height:44px;background:var(--folio-plate);border:1px solid var(--folio-rule); }
  .wardrobe .wd-gear-board .equipment-stamp { width:28px;height:28px; }
  .wardrobe .wd-templates { display:grid;grid-template-columns:repeat(auto-fit,minmax(min(175px,100%),1fr));gap:6px;border:0;padding:0;margin:0 0 32px; }
  .wardrobe .wd-templates legend { padding:0;margin-bottom:8px;color:var(--inv-title);font:17px Georgia,serif; }
  .wardrobe button[data-interface-template] { display:flex;gap:9px;align-items:center;text-align:left;min-width:0;padding:7px; }
  .wardrobe button[data-interface-template][aria-pressed=true] { outline:1px solid var(--inv-light);outline-offset:-2px; }
  .wardrobe button[data-interface-template]:focus-visible { outline:2px solid var(--inv-light);outline-offset:2px; }
  .wd-templates small { display:block;font-size:10px;line-height:1.4; }
  .wd-template-swatch { display:grid;place-items:center;width:38px;height:42px;flex:none;border:1px solid var(--inv-edge);border-radius:var(--inv-frame-radius);background:var(--inv-panel-fill);color:var(--inv-light);box-shadow:inset 0 -2px var(--inv-seam); }
  .wardrobe [data-enemy-sample] { display:block; width:100%; max-width:540px; margin:6px auto; background:radial-gradient(ellipse at 50% 90%,#283327,#0d1619 70%); border:1px solid var(--inv-line); border-radius:3px; }
  .wardrobe .wd-appearance-grid { display:grid;grid-template-columns:repeat(auto-fit,minmax(min(165px,100%),1fr));gap:10px 16px; }
  .wardrobe .wd-appearance-grid .wd-interface-choice { margin-bottom:8px;gap:4px; }
  .wardrobe [data-interface-note] { margin:8px 0 0;font-size:11px; }
  @container wardrobe (max-width:520px) { .wardrobe .wd-templates { grid-template-columns:repeat(2,minmax(0,1fr)); } .wd-templates small { display:none; } }
  @container wardrobe (max-width:450px) {
    :root[data-interface-theme] .wardrobe[data-interface-page=interface-style] > .interface-footer { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;padding:8px; }
    :root[data-interface-theme] .wardrobe[data-interface-page=interface-style] > .interface-footer button { width:100%;min-width:0;padding:6px 3px; }
  }
  .wardrobe .wd-interface-choice { display:flex; flex-direction:column; gap:8px; margin-bottom:20px; min-width:0; }
  .wardrobe .wd-interface-choice select { width:100%; min-width:0; }
  .wardrobe .wd-rune-label { display:flex; align-items:baseline; justify-content:space-between; flex-wrap:wrap; gap:4px 1em; }
  .wardrobe .wd-rune-label output { color:var(--inv-light); font-variant-numeric:tabular-nums; }
  .wardrobe wardrobe-rune-sample { display:block; position:relative; isolation:isolate; height:70px; border:1px solid var(--inv-line); border-radius:var(--inv-control-radius); background:var(--inv-panel-fill); --rune-field-color:var(--inv-light); }
  .wardrobe input[data-rune-activity] { flex:none; width:100%; min-width:0; height:24px; padding:0; margin:0; accent-color:var(--inv-light); cursor:pointer; }
  .wardrobe { container:wardrobe / inline-size; }
  @container wardrobe (max-width:760px) { .wardrobe .interface-page-body { padding:16px; } .wardrobe .wd-layout { grid-template-columns:minmax(0,1fr); } .wardrobe canvas { max-height:200px; object-fit:contain; } .wardrobe .wd-grid { max-height:260px; } .wardrobe .wd-tools { min-width:0; } .wardrobe .wd-tools select { max-width:100%; } }
  @container wardrobe (max-width:400px) { .wardrobe .wd-grid { grid-template-columns:minmax(0,1fr); } .wardrobe .wd-tools { flex-direction:column; align-items:stretch; } .wardrobe .wd-tools input { min-width:0; width:100%; } .wardrobe .interface-preview { padding:8px; } .wardrobe .wd-interface-stage { padding-right:0; } }
  `;
  document.head.appendChild(style);
}

/** Reuses the pause/Vault surface, including its existing Esc, controller and timeflow policy. */
export function renderWardrobe(root: HTMLElement, opts: WardrobeOptions): () => void {
  installStyles();
  const { account } = opts;
  if (settleCosmetics(account).length) opts.save();
  let slot: CosmeticSlot = 'playerSkin', selected: string | null = null, skill = '', query = '', ownedOnly = false;
  let note = '', frame = 0, lastDrawMs = -Infinity;
  let previewBody = '';
  let draftColor = '#c4b2f2';
  let activePreview: CosmeticLoadout = account.cosmetics.loadout;
  let shellEl: HTMLElement | null = null;
  let lastCardIdsSig = '';
  let disposed = false;
  const motionQuery = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const tileCanvasCache = new Map<string, HTMLCanvasElement>();
  const save = (): void => { opts.save(); };
  // A restricted default is still equipped even without a specific skill in view.
  const effectiveId = (): string | null => skill ? cosmeticPick(account.cosmetics.loadout, slot, skill)?.id ?? null
    : account.cosmetics.loadout.slots[slot] ?? null;
  selected = effectiveId();

  const paintPreviewNow = (nowMs = performance.now()): void => {
    const canvas = root.querySelector<HTMLCanvasElement>('aside canvas');
    if (!canvas) return;
    const currentDef = selected ? COSMETICS[selected] : undefined;
    drawCosmeticPreview(canvas, opts.body, activePreview, slot === 'levelUp' && motionQuery?.matches ? .95 : nowMs / 1000, skill || currentDef?.skills?.[0], slot, previewBody);
  };

  const shouldAnimatePreview = (): boolean => {
    const canvas = root.querySelector<HTMLCanvasElement>('aside canvas');
    if (!canvas || !canvas.isConnected || !root.contains(canvas) || root.classList.contains('hidden')) return false;
    if (document.hidden || motionQuery?.matches || slot === 'hotbarSkin') return false;
    return true;
  };

  let listenersBound = false;
  const stopAnimation = (removeListeners = false): void => {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    if (removeListeners && listenersBound) {
      listenersBound = false;
      document.removeEventListener('visibilitychange', onVisibilityOrMotion);
      motionQuery?.removeEventListener('change', onVisibilityOrMotion);
    }
  };

  const animate = (ms: number): void => {
    frame = 0;
    if (!shouldAnimatePreview()) {
      const canvas = root.querySelector<HTMLCanvasElement>('aside canvas');
      if (!canvas || !canvas.isConnected || !root.contains(canvas)) stopAnimation(true);
      return;
    }
    if (ms - lastDrawMs >= 15) {
      lastDrawMs = ms;
      paintPreviewNow(ms);
    }
    frame = requestAnimationFrame(animate);
  };

  function onVisibilityOrMotion(): void {
    const canvas = root.querySelector<HTMLCanvasElement>('aside canvas');
    if (!canvas || !canvas.isConnected || !root.contains(canvas)) {
      stopAnimation(true);
      return;
    }
    syncAnimationLoop();
  }

  const syncAnimationLoop = (): void => {
    if (!listenersBound) {
      listenersBound = true;
      document.addEventListener('visibilitychange', onVisibilityOrMotion);
      motionQuery?.addEventListener('change', onVisibilityOrMotion);
    }
    if (shouldAnimatePreview()) {
      if (!frame) frame = requestAnimationFrame(animate);
    } else {
      stopAnimation(false);
    }
  };

  const computeState = () => {
    const def = selected ? COSMETICS[selected] : undefined;
    const previewBodies = slot === 'skillSkin' ? cosmeticPreviewSummons(skill || def?.skills?.[0]) : [];
    const previewSummon = previewBodies.find(body => body.id === previewBody)
      ?? (slot === 'skillSkin' ? cosmeticPreviewSummon(skill || def?.skills?.[0], undefined, selected ?? undefined) : undefined);
    previewBody = previewSummon?.id ?? '';
    const bound = !!def?.consume && !!skill && skillColorUnlocked(account.cosmetics, def.id, skill);
    const owned = !!def && (def.consume ? bound : ownsCosmetic(account.cosmetics, def.id));
    const charges = def?.consume ? cosmeticCharges(account.cosmetics, def.id) : 0;
    const preview: CosmeticLoadout = {
      ...account.cosmetics.loadout,
      slots: { ...account.cosmetics.loadout.slots },
      skills: Object.fromEntries(Object.entries(account.cosmetics.loadout.skills).map(([id, picks]) => [id, { ...picks }])),
      customColors: { ...account.cosmetics.loadout.customColors },
      castingEffects: account.cosmetics.loadout.castingEffects,
    };
    if (skill && (slot === 'skillSkin' || slot === 'skillRecolor')) (preview.skills[skill] ??= {})[slot] = selected;
    else if (selected) preview.slots[slot] = selected; else delete preview.slots[slot];
    if (!skill && slot === 'skillSkin' && def?.skills?.[0]) (preview.skills[def.skills[0]] ??= {}).skillSkin = selected;
    draftColor = account.cosmetics.loadout.customColors?.[skill] ?? def?.paint.color ?? '#c4b2f2';
    if (def?.consume && skill) preview.customColors![skill] = draftColor;
    activePreview = preview;
    return { def, previewBodies, previewSummon, bound, owned, charges, preview };
  };

  const updateAsideAndDetail = (state: ReturnType<typeof computeState>): void => {
    const { def, previewBodies, previewSummon, bound, owned, charges, preview } = state;
    const captionEl = root.querySelector<HTMLElement>('[data-wd-preview-caption]');
    if (captionEl) {
      captionEl.innerHTML = `Preview · ${previewSummon ? esc(previewSummon.name) : slot === 'wispSkin' ? 'your soul wisp' : slot === 'portalSkin' || slot === 'portalRecolor' ? 'your Town Portal' : slot === 'levelUp' ? 'your level-up' : slot === 'hotbarSkin' ? 'your art bar' : 'character, companion &amp; art effects'}`;
    }
    const bodyWrap = root.querySelector<HTMLElement>('[data-wd-body-wrap]');
    if (bodyWrap) {
      bodyWrap.innerHTML = previewBodies.length > 1
        ? `<div class="wd-tools"><label>Preview form <select data-wd-body>${previewBodies.map(body => `<option value="${esc(body.id)}" ${previewBody === body.id ? 'selected' : ''}>${esc(body.name)}</option>`).join('')}</select></label><small>Your art determines which form appears in play.</small></div>`
        : '';
      bodyWrap.querySelector<HTMLSelectElement>('[data-wd-body]')?.addEventListener('change', e => {
        previewBody = (e.target as HTMLSelectElement).value;
        syncView(true);
      });
    }
    const outfitEl = root.querySelector<HTMLElement>('.wd-outfit');
    if (outfitEl) {
      outfitEl.innerHTML = Object.values(account.cosmetics.loadout.slots).map(id => `<span>${esc(COSMETICS[id]?.name ?? id)}</span>`).join('') || '<span>Original appearance</span>';
    }
    const castingBtn = root.querySelector<HTMLButtonElement>('[data-wd-casting]');
    if (castingBtn) {
      const on = account.cosmetics.loadout.castingEffects !== false;
      castingBtn.setAttribute('aria-pressed', String(on));
      castingBtn.textContent = `Casting effects: ${on ? 'On' : 'Off'}`;
    }
    const creditsEl = root.querySelector<HTMLElement>('[data-wd-credits]');
    if (creditsEl) creditsEl.textContent = String(account.credits);
    const noteEl = root.querySelector<HTMLElement>('.wd-note');
    if (noteEl) noteEl.textContent = note;

    root.querySelectorAll<HTMLElement>('[data-wd-slot]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.wdSlot === slot));
    });
    const ownedBtn = root.querySelector<HTMLElement>('[data-wd-owned]');
    if (ownedBtn) ownedBtn.setAttribute('aria-pressed', String(ownedOnly));

    const skillWrap = root.querySelector<HTMLElement>('[data-wd-skill-wrap]');
    if (skillWrap) {
      const needSkillSelect = slot === 'skillSkin' || slot === 'skillRecolor';
      const existingSelect = skillWrap.querySelector<HTMLSelectElement>('[data-wd-skill]');
      if (!needSkillSelect) {
        if (skillWrap.innerHTML) skillWrap.innerHTML = '';
      } else if (!existingSelect) {
        skillWrap.innerHTML = `<div class="wd-tools"><label>Apply to <select data-wd-skill><option value="">All arts by default</option>${opts.skills.map(s => `<option value="${esc(s.id)}" ${skill === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label></div>`;
        skillWrap.querySelector<HTMLSelectElement>('[data-wd-skill]')?.addEventListener('change', e => {
          skill = (e.target as HTMLSelectElement).value;
          previewBody = '';
          selected = effectiveId();
          syncView(true);
        });
      } else if (existingSelect.value !== skill) {
        existingSelect.value = skill;
      }
    }

    const detail = root.querySelector<HTMLElement>('.wd-detail')!;
    const grid = root.querySelector<HTMLElement>('.wd-grid')!;
    detail.innerHTML = `<div class="wd-eyebrow">${def ? esc(def.collection) : 'Your original look'}</div>
      <h2>${def ? esc(def.name) : 'Original appearance'}</h2><p>${def ? esc(def.description) : 'Use the character or art’s own appearance in this slot.'}</p>
      ${def?.skills ? `<p class="wd-muted">Only for ${def.skills.map(id => esc(SKILLS[id]?.name ?? id)).join(', ')}. Other arts keep their own appearance.</p>` : ''}
      <small>${def ? esc(cosmeticAcquisition(def.id)) + ' · By ' + esc(def.author) : 'Always available'}</small>
      ${def?.consume ? `<p><b>${charges}</b> ink${charges === 1 ? '' : 's'} remaining · ${bound ? 'Color picker permanently unlocked for this art.' : skill ? 'One ink unlocks this art permanently.' : 'Choose a specific art above to use an ink.'}</p>
        ${skill ? `<div class="wd-color-controls"><label for="wd-color">Your color</label><input id="wd-color" data-wd-color type="color" value="${draftColor}"><input data-wd-hex aria-label="Hex color" maxlength="7" value="${draftColor}" spellcheck="false"><small>Preview freely before saving</small></div>` : ''}` : ''}
      ${slot === 'hotbarSkin' ? `<div class="wd-color-controls">
        <label>Slot frame <select data-wd-frame><option value="">Use finish’s frame</option>${Object.entries(HOTBAR_FRAMES).map(([id,name])=>`<option value="${id}" ${preview.hotbarFrame===id?'selected':''}>${name}</option>`).join('')}</select></label>
        <label>Frame color <input type="color" data-wd-frame-color value="${cosmeticHotbar(preview).border}"></label>
        <button data-wd-clear-color>Use finish’s color</button>
        <label>Inscription slots <select data-wd-socket-art><option value="painted">Painted portraits</option><option value="engraved" ${preview.hotbarSocketArt==='engraved'?'selected':''}>Engraved symbols</option></select></label>
        <label><input type="checkbox" style="min-width:0" data-wd-timers ${preview.hotbarTimers?'checked':''}> Show seconds beside buffs</label></div>` : ''}
      <div class="wd-actions">${def?.consume && !bound ? `<button class="wd-primary" data-wd-bind ${!skill || !charges ? 'disabled' : ''}>Use 1 ink · unlock this art</button>` : `<button class="wd-primary" data-wd-equip ${def && !owned ? 'disabled' : ''}>${slot === 'hotbarSkin' ? 'Save & equip' : def?.consume ? 'Save color & equip' : effectiveId() === selected ? 'Equipped' : 'Equip'}</button>`}
      ${def?.acquire.kind === 'credits' && (!owned || def.consume) ? `<button data-wd-buy ${account.credits < def.acquire.cost ? 'disabled' : ''}>${def.consume ? 'Buy 1 ink' : 'Unlock'} · ${def.acquire.cost} Mortal Essence</button>` : ''}
      ${skill ? '<button data-wd-inherit>Use account default</button>' : ''}</div>`;

    // Keep the active picker and its explicit spend/save action above the catalogue.
    if (def?.consume) {
      detail.classList.add('wd-picker-detail');
      if (detail.nextElementSibling !== grid) grid.parentElement!.insertBefore(detail, grid);
    } else {
      detail.classList.remove('wd-picker-detail');
      if (grid.nextElementSibling !== detail) grid.after(detail);
    }

    const frameColor = detail.querySelector<HTMLInputElement>('[data-wd-frame-color]');
    frameColor?.addEventListener('input', () => { preview.hotbarColor = frameColor.value; paintPreviewNow(); });
    detail.querySelector('[data-wd-clear-color]')?.addEventListener('click', () => {
      delete preview.hotbarColor;
      if (frameColor) frameColor.value = cosmeticHotbar(preview).border;
      paintPreviewNow();
    });
    detail.querySelector<HTMLSelectElement>('[data-wd-frame]')?.addEventListener('change', e => {
      preview.hotbarFrame = (e.currentTarget as HTMLSelectElement).value as HotbarFrame || undefined;
      paintPreviewNow();
    });
    detail.querySelector<HTMLSelectElement>('[data-wd-socket-art]')?.addEventListener('change', e => {
      preview.hotbarSocketArt = (e.currentTarget as HTMLSelectElement).value === 'engraved' ? 'engraved' : undefined;
      paintPreviewNow();
    });
    detail.querySelector<HTMLInputElement>('[data-wd-timers]')?.addEventListener('change', e => {
      preview.hotbarTimers = (e.currentTarget as HTMLInputElement).checked || undefined;
      paintPreviewNow();
    });
    detail.querySelector('[data-wd-equip]')?.addEventListener('click', () => {
      const ok = def?.consume ? setSkillCosmeticColor(account, def.id, skill, draftColor) : equipCosmetic(account, slot, selected, skill || undefined);
      if (ok && slot === 'hotbarSkin') {
        const { hotbarFrame, hotbarColor, hotbarTimers, hotbarSocketArt } = preview;
        Object.assign(account.cosmetics.loadout, { hotbarFrame, hotbarColor, hotbarTimers, hotbarSocketArt });
      }
      if (ok) { note = `${def?.name ?? 'Original appearance'} equipped. Saved to your account.`; save(); syncView(true); }
    });
    detail.querySelector('[data-wd-bind]')?.addEventListener('click', () => {
      if (def && applySkillColorCosmetic(account, def.id, skill, opts.skills.map(s => s.id))) {
        setSkillCosmeticColor(account, def.id, skill, draftColor);
        note = 'Color picker unlocked for this art. Future color changes cost no ink.'; save(); syncView(true);
      }
    });
    const updateColor = (value: string): void => {
      const valid = /^#[0-9a-f]{6}$/i.test(value);
      detail.querySelector<HTMLInputElement>('[data-wd-hex]')?.setCustomValidity(valid ? '' : 'Use six hexadecimal digits, such as #7ac4ff.');
      for (const action of ['[data-wd-equip]', '[data-wd-bind]']) {
        const button = detail.querySelector<HTMLButtonElement>(action);
        if (button) button.disabled = !valid || (action === '[data-wd-bind]' && (!skill || !charges));
      }
      if (!valid) return;
      draftColor = value.toLowerCase(); preview.customColors![skill] = draftColor;
      detail.querySelector<HTMLInputElement>('[data-wd-color]')!.value = draftColor;
      paintPreviewNow();
    };
    detail.querySelector<HTMLInputElement>('[data-wd-color]')?.addEventListener('input', e => {
      const value = (e.target as HTMLInputElement).value;
      detail.querySelector<HTMLInputElement>('[data-wd-hex]')!.value = value; updateColor(value);
    });
    detail.querySelector<HTMLInputElement>('[data-wd-hex]')?.addEventListener('input', e => {
      updateColor((e.target as HTMLInputElement).value);
    });
    detail.querySelector('[data-wd-buy]')?.addEventListener('click', () => {
      if (selected && buyCosmetic(account, selected)) { note = def?.consume ? 'One ink added to your account.' : `${def!.name} unlocked for your account.`; save(); syncView(true); }
    });
    detail.querySelector('[data-wd-inherit]')?.addEventListener('click', () => {
      if (equipCosmetic(account, slot, undefined, skill)) { selected = effectiveId(); note = 'Using your account default.'; save(); syncView(true); }
    });
  };

  const matchingCandidates = () => {
    const qLower = query.toLowerCase();
    return Object.values(COSMETICS).filter(d => d.slot === slot
      && (!skill || !d.skills || d.skills.includes(skill))
      && (!ownedOnly || ownsCosmetic(account.cosmetics, d.id))
      && (!qLower || `${d.name} ${d.collection}`.toLowerCase().includes(qLower)));
  };

  const renderCards = (precomputed?: ReturnType<typeof matchingCandidates>, idsSig?: string): void => {
    const grid = root.querySelector<HTMLElement>('.wd-grid');
    if (!grid) return;
    const effId = effectiveId();
    const candidates = precomputed ?? matchingCandidates();
    lastCardIdsSig = idsSig ?? (`${slot}|${skill}|${ownedOnly ? 1 : 0}|` + candidates.map(c => c.id).join(','));
    grid.innerHTML = `<button class="wd-card" data-wd-id="" aria-pressed="${selected === null}">${slot==='levelUp'?'<canvas class="wd-effect-thumb" data-wd-level-default width="160" height="60" aria-hidden="true"></canvas><b>Rising Point</b><small>Original level-up</small>':'<div class="wd-swatch" style="--swatch:#8995a0"></div><b>Original appearance</b><small>Clear this cosmetic</small>'}</button>`
      + candidates.map(d => `<button class="wd-card" data-wd-id="${esc(d.id)}" aria-pressed="${selected === d.id}">
        <span class="wd-state">${effId === d.id ? 'Equipped' : d.consume ? `${cosmeticCharges(account.cosmetics, d.id)} ink${cosmeticCharges(account.cosmetics, d.id) === 1 ? '' : 's'}` : ownsCosmetic(account.cosmetics, d.id) ? 'Owned' : 'Locked'}</span>
        ${d.slot === 'playerModel' || d.slot === 'wispSkin' ? `<canvas class="wd-model-thumb" data-wd-model="${esc(d.id)}" width="170" height="110" aria-hidden="true"></canvas>`
          : d.paint.summonBodies ? `<canvas class="wd-model-thumb" data-wd-summon="${esc(d.id)}" width="170" height="110" aria-hidden="true"></canvas>`
          : d.paint.projectile || d.paint.portal || d.paint.hotbar || d.paint.levelFinish ? `<canvas class="wd-effect-thumb" data-wd-effect="${esc(d.id)}" width="160" height="60" aria-hidden="true"></canvas>`
          : `<div class="wd-swatch" style="--swatch:${d.paint.color ?? '#c4b2f2'}"></div>`}<b>${esc(d.name)}</b><small>${esc(d.collection)}</small></button>`).join('');

    const basePoint=grid.querySelector<HTMLCanvasElement>('[data-wd-level-default]')?.getContext('2d');
    if(basePoint)drawLevelPoint(basePoint,80,39,1,.6,'dawn',LEVEL_FINISHES.dawn.color);
    const loadoutSig = JSON.stringify(account.cosmetics.loadout.slots);
    grid.querySelectorAll<HTMLCanvasElement>('[data-wd-model]').forEach(tile => {
      const id = tile.dataset.wdModel!;
      const key = `model:${id}:${slot === 'wispSkin' ? 1 : 0}`;
      const cached = tileCanvasCache.get(key);
      if (cached) { tile.replaceWith(cached); return; }
      drawCosmeticModelTile(tile, opts.body, id, slot === 'wispSkin');
      tileCanvasCache.set(key, tile);
    });
    grid.querySelectorAll<HTMLCanvasElement>('[data-wd-summon]').forEach(tile => {
      const cDef = COSMETICS[tile.dataset.wdSummon!];
      const targetSkill = skill || cDef.skills?.[0] || '';
      const key = `summon:${cDef.id}:${targetSkill}:${previewBody}`;
      const cached = tileCanvasCache.get(key);
      if (cached) { tile.replaceWith(cached); return; }
      drawCosmeticSummonTile(tile, cDef.id, targetSkill || undefined, previewBody);
      tileCanvasCache.set(key, tile);
    });
    grid.querySelectorAll<HTMLCanvasElement>('[data-wd-effect]').forEach(tile => {
      const effect = COSMETICS[tile.dataset.wdEffect!];
      const ink = SKILLS[skill || effect.skills?.[0] || '']?.color ?? '#b8cee9';
      const key = `effect:${effect.id}:${ink}:${loadoutSig}`;
      const cached = tileCanvasCache.get(key);
      if (cached) { tile.replaceWith(cached); return; }
      const finish=effect.paint.levelFinish;
      if(finish){
        const c=tile.getContext('2d');
        if(c)drawLevelPoint(c,80,39,1,.6,finish,effect.paint.color??LEVEL_FINISHES[finish].color);
      }else drawCosmeticStyleTile(tile, effect, account.cosmetics.loadout, ink);
      tileCanvasCache.set(key, tile);
    });
  };

  const syncView = (rebuildCards: boolean): void => {
    const state = computeState();
    if (rebuildCards) {
      lastCardIdsSig = '';
      renderCards();
    } else {
      root.querySelectorAll<HTMLElement>('.wd-grid .wd-card[data-wd-id]').forEach(card => {
        card.setAttribute('aria-pressed', String((card.dataset.wdId || null) === selected));
      });
    }
    updateAsideAndDetail(state);
    lastDrawMs = performance.now();
    paintPreviewNow(lastDrawMs);
    syncAnimationLoop();
  };

  let subviewDispose: (() => void) | undefined;
  const draw = (): void => {
    subviewDispose?.(); subviewDispose = undefined;
    const existingShell = root.querySelector<HTMLElement>(':scope > [data-interface-page="wardrobe"]');
    if (existingShell && existingShell === shellEl) {
      const searchEl = existingShell.querySelector<HTMLInputElement>('[data-wd-search]');
      if (searchEl && searchEl.value !== query) searchEl.value = query;
      syncView(true);
      return;
    }
    stopAnimation(true);
    renderInterfacePage(root, { id:'wardrobe', className:'wardrobe', label:'Wardrobe', body:`
      ${hollowWakeMenuHeader()}
      <header><div><div class="wd-eyebrow">Your account · your identity</div><h1>Wardrobe</h1>
      <p class="wd-muted">A different life. An unmistakable you.</p></div></header>
      <div class="wd-layout"><aside>
        <canvas width="${COSMETIC_CFG.preview.width}" height="${COSMETIC_CFG.preview.height}" aria-label="Appearance preview"></canvas>
        <p class="wd-muted" data-wd-preview-caption></p>
        <div data-wd-body-wrap></div>
        <div class="wd-outfit"></div>
        <p>Owned choices stay with your account through every run. Wear them freely, in any combination.</p>
        <p class="wd-muted">Models change your silhouette; skins layer color and texture over it. Soul wisps have their own silhouettes. Your class, arts and attributes remain your own.</p>
        <p><button data-wd-casting aria-pressed="true"></button></p>
        <small>Extra preparation shapes for your casts. Cast bars and readiness cues stay visible.</small>
        <p><b data-wd-credits>${account.credits}</b> Mortal Essence available</p>
        <small>Spend a run’s Mortal Essence here from the Reckoning, before sealing it.</small>
        <p class="wd-note" role="status"></p>
      </aside><div class="wd-catalogue">
        <nav class="wd-tabs" aria-label="Interface appearance"><button data-wd-interface>Interface &amp; targets</button><button data-wd-cursor>Pointer &amp; HUD</button></nav>
        <nav class="wd-tabs" aria-label="Cosmetic categories">${Object.entries(COSMETIC_SLOTS).map(([id, label]) => `<button data-wd-slot="${id}" aria-pressed="${id === slot}">${label}</button>`).join('')}</nav>
        <div class="wd-tools"><input data-wd-search type="search" aria-label="Search cosmetics" placeholder="Find a look…" value="${esc(query)}">
          <button data-wd-owned aria-pressed="${ownedOnly}">Owned only</button></div>
        <div data-wd-skill-wrap></div>
        <div class="wd-grid"></div>
        <div class="wd-detail"></div>
      </div></div>`, footer:'<button data-wd-back data-front-back>Back</button>' });
    shellEl = root.querySelector<HTMLElement>(':scope > [data-interface-page="wardrobe"]');

    root.querySelector('[data-wd-casting]')!.addEventListener('click', () => {
      account.cosmetics.loadout.castingEffects = account.cosmetics.loadout.castingEffects === false;
      save(); syncView(false);
    });
    root.querySelector('[data-wd-back]')!.addEventListener('click', () => { stopAnimation(true); opts.back(); });
    root.querySelector('[data-wd-cursor]')!.addEventListener('click', () => {
      stopAnimation(true);
      renderWardrobeCursor(root, opts.hud, draw);
    });
    root.querySelector('[data-wd-interface]')!.addEventListener('click', () => {
      stopAnimation(true);
      const sampleSkills = opts.skills.slice(0, 2).map(s => SKILLS[s.id]).filter(Boolean);
      renderWardrobeInterface(root, opts.interfaceStyle, sampleSkills.length ? sampleSkills : Object.values(SKILLS).slice(0, 2), draw);
    });
    root.querySelectorAll<HTMLElement>('[data-wd-slot]').forEach(btn => btn.addEventListener('click', () => {
      if(btn.dataset.wdSlot==='combatSymbol'){
        stopAnimation(true);
        subviewDispose?.();
        subviewDispose = renderWardrobeSymbols(root,account,opts.skills,opts.floatKinds,save,draw);
        return;
      }
      slot = btn.dataset.wdSlot as CosmeticSlot;
      if (slot !== 'skillSkin' && slot !== 'skillRecolor') skill = '';
      query = ''; previewBody = ''; selected = effectiveId(); note = '';
      const searchEl = root.querySelector<HTMLInputElement>('[data-wd-search]');
      if (searchEl) searchEl.value = '';
      syncView(true);
    }));
    root.querySelector('.wd-grid')!.addEventListener('click', e => {
      const btn = (e.target as Element).closest<HTMLElement>('[data-wd-id]');
      if (!btn) return;
      selected = btn.dataset.wdId || null;
      const mappings = selected ? COSMETICS[selected]?.paint.summonBodies : undefined;
      const hadPreviewBody = previewBody;
      if (mappings && !Object.prototype.hasOwnProperty.call(mappings, previewBody)) previewBody = '';
      syncView(slot === 'skillSkin' && previewBody !== hadPreviewBody);
    });
    root.querySelector<HTMLInputElement>('[data-wd-search]')!.addEventListener('input', e => {
      const input = e.target as HTMLInputElement;
      query = input.value;
      const candidates = matchingCandidates();
      const nextIdsSig = `${slot}|${skill}|${ownedOnly ? 1 : 0}|` + candidates.map(c => c.id).join(',');
      if (nextIdsSig !== lastCardIdsSig) {
        renderCards(candidates, nextIdsSig);
      }
      if (document.activeElement !== input) input.focus({ preventScroll: true });
    });
    root.querySelector('[data-wd-owned]')!.addEventListener('click', () => {
      ownedOnly = !ownedOnly;
      syncView(true);
    });

    syncView(true);
  };
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    subviewDispose?.(); subviewDispose = undefined;
    stopAnimation(true);
    for (const c of tileCanvasCache.values()) { c.width = 0; c.height = 0; }
    tileCanvasCache.clear();
    for (const c of root.querySelectorAll('canvas')) { c.width = 0; c.height = 0; }
  };
  draw();
  return dispose;
}
