import { BOROUGH_MOMENTS } from '../../data/boroughArt';
import { paintBorough } from '../../render/vis/borough';
import { skillInstanceName } from '../../engine/skillEmpowerment';
import { bestiarySubject } from '../../render/bestiaryPortrait';
import { STAT_DEFS } from '../../engine/stats';
import { ITEM_RARITIES } from '../../engine/items';
import { linkedDescription } from '../mechanicReference';
import { ESSENCES, ESSENCE_IDS, ESSENCE_VALUE_LABEL } from '../../data/essences';
import { SKILLS } from '../../data/skills';
import { BESTIARY_CFG, bestiaryKills, bestiaryList, bestiaryReveals, bestiaryThreshold, bestiaryTotals, spectreAttunable } from '../../data/bestiary';
import { dndCancel } from '../dnd';
import { MONSTERS, defDensity } from '../../data/monsters';
import { heftTierOf } from '../../engine/mass';
import { DEFENSE_CFG } from '../../engine/defense';
import { drawPortraitInto } from '../../render/vis/portrait';
import { VIS_CFG } from '../../render/vis/visConfig';
import { CLASSES } from '../../data/classes';
import { META_CURRENCY_LABEL } from '../../meta/account';
import { esc } from '../dom';
import { hideTooltip } from '../tooltip';
import type { UI } from '../panels';

export function showBestiary(this: UI, seatId?: string): void {
  this.ownPanel(this.bestiaryMenu, this.couchSeatFor(seatId));
  this.bestiaryOpen = true;
  this.bestiaryMenu.classList.remove('hidden');
  this.refreshBestiary();
  this.folio.adopt('bestiary');
}

export function closeBestiary(this: UI): void {
  this.bestiaryOpen = false;
  this.bestiaryMenu.classList.add('hidden');
  cancelAnimationFrame(this.bestiaryAnim);
  this.bestiaryAnim = 0;
  dndCancel(); // never strand a lifted page on a closed book
  hideTooltip();
}

/** The open entry's portrait LIVES: wisps play, the body breathes — the
 *  same pure-clock pose math the world draws, on the book's own rAF. One
 *  small canvas, only while the book is open with a selection. */
function animateBestiaryDetail(this: UI): void {
  cancelAnimationFrame(this.bestiaryAnim);
  this.bestiaryAnim = 0;
  if (!BESTIARY_CFG.portrait.animate || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const cv = this.bestiaryMenu.querySelector<HTMLCanvasElement>('canvas.b-port-live');
  if (!cv) return;
  const def = MONSTERS[cv.dataset.bport ?? ''];
  if (!def) return;
  const subject = bestiarySubject(def);
  const tick = (): void => {
    if (!this.bestiaryOpen || !cv.isConnected) { this.bestiaryAnim = 0; return; }
    try {
      drawPortraitInto(cv, subject, performance.now() / 1000);
    } catch { this.bestiaryAnim = 0; return; }
    this.bestiaryAnim = requestAnimationFrame(tick);
  };
  this.bestiaryAnim = requestAnimationFrame(tick);
}

export function refreshBestiary(this: UI): void {
  if (!this.bestiaryOpen) return;
  const acc = this.getAccount();
  const list = bestiaryList();
  const per = BESTIARY_CFG.pageSize;
  const pages = Math.max(1, Math.ceil(list.length / per));
  this.bestiaryPage = Math.min(Math.max(0, this.bestiaryPage), pages - 1);
  const totals = bestiaryTotals(acc);
  const leaf = list.slice(this.bestiaryPage * per, (this.bestiaryPage + 1) * per);

  // Pages LIFT when they can LAND: a mastered, attunable page is a drag
  // source (press-drag or click-lift — the fabric's twin gestures) only
  // while a grimoire skill offers a slot to receive it.
  const liftable = this.grimoireSkills().length > 0;
  const rows = leaf.map(def => {
    const kills = bestiaryKills(acc, def.id);
    const need = bestiaryThreshold(def);
    const dark = kills <= 0;
    const done = kills >= need;
    const sel = this.bestiarySel === def.id ? ' sel' : '';
    const pct = Math.min(100, (kills / need) * 100);
    const canLift = liftable && done && spectreAttunable(acc, def);
    return `<div class="b-row${dark ? ' dark' : sel}${canLift ? ' attunable' : ''}" data-bst="${dark ? '' : def.id}"${
      canLift ? ` data-drag="bestiaryForm:${def.id}"` : ''}>
      ${this.monsterPortraitHtml(def, dark, BESTIARY_CFG.portrait.row)}
      <div style="flex:1;min-width:0">
        <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
          ${dark ? '???' : def.name}${def.boss ? ' <span style="color:#e64db4;font-size:9px">BOSS</span>' : ''}
          ${done ? ' <span style="color:#e8c860;font-size:9px">★</span>' : ''}
        </div>
        <div class="b-bar"><i class="${done ? 'done' : ''}" style="width:${pct}%"></i></div>
      </div>
    </div>`;
  }).join('');

  // The open leaf's DETAIL: what the study tier has revealed so far.
  let detail = '<div style="color:#8a8678;font-size:11px;margin-top:6px">Open an entry; knowledge fills in as your line hunts.</div>';
  const def = list.find(d => d.id === this.bestiarySel);
  if (def) {
    const kills = bestiaryKills(acc, def.id);
    const need = bestiaryThreshold(def);
    const reveals = (g: string): boolean => bestiaryReveals(acc, def, g);
    const done = kills >= need;
    const line = (label: string, val: string): string =>
      `<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:#8a8678">${label}</span><span>${val}</span></div>`;
    const hidden = (label: string): string =>
      `<div style="display:flex;justify-content:space-between;gap:12px;color:#55536a"><span>${label}</span><span>· · ·</span></div>`;
    const b = def.base;
    let body = line('Studied', `${kills} / ${need} kills${done ? ' — <span style="color:#e8c860">MASTERED</span>' : ''}`);
    body += line('Allegiance', def.faction ?? 'none') + line('Worth', `${def.xp} xp`);
    body += reveals('vitals')
      ? line('Life', String(b.life ?? '—')) + line('Pace', String(b.moveSpeed ?? '—'))
      : hidden('Vitals');
    if (reveals('arts')) {
      const arts = def.skills.map(s => SKILLS[s]?.name ?? s).join(', ') || 'tooth and claw';
      body += line('Accuracy', String(b.accuracy ?? '—')) + line('Arts', arts);
    } else body += hidden('Arts');
    if (reveals('hide')) {
      body += line('Armor', String(b.armor ?? 0)) + line('Evasion', String(b.evasion ?? 0));
      // HEFT (the mass fabric): the def's resolved resting weight — the
      // same derivation the spawn fold uses (radius × material density ×
      // heft, unless base.weight pins it) — read out as a tier word.
      // "Can I shove this?" answered before the first attempt.
      const defWeight = b.weight ?? (
        Math.pow(def.radius / DEFENSE_CFG.weight.refRadius, DEFENSE_CFG.weight.radiusPow)
        * defDensity(def) * (def.heft ?? 1));
      body += line('Heft', heftTierOf(defWeight));
      const quirks = (def.mods ?? [])
        .map(m => STAT_DEFS[m.stat]?.label ?? m.stat).join(', ');
      if (quirks) body += line('Quirks', quirks);
    } else body += hidden('Hide & quirks');
    if (done) {
      body += `<div style="margin-top:6px;color:${spectreAttunable(acc, def) ? '#a8d8a0' : '#8a8678'};font-size:10px">
        ${spectreAttunable(acc, def)
          ? (this.grimoireSkills().length
            ? '★ Mastered: drag this page (or click to lift it) onto a Spectre slot above to attune.'
            : '★ Mastered: a Spectre art, once learned, binds this form here at the book.')
          : '★ Mastered: too mighty a form for spectral binding.'}</div>`;
    }
    // The STUDY PORTRAIT: the creature itself, large and alive, beside its
    // revealed page — the intimate read the tiers were building toward.
    detail = `<div style="border:1px solid #3a3a52;border-radius:4px;padding:8px;margin-top:8px;background:rgba(20,20,30,0.5)">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
        ${this.monsterPortraitHtml(def, false, BESTIARY_CFG.portrait.detail, true)}
        <div style="flex:1;min-width:0"><b style="font-size:14px">${def.name}</b>${
          def.boss ? ' <span style="color:#e64db4;font-size:10px">BOSS</span>' : ''}
          <div style="color:#8a8678;font-size:10px;margin-top:2px">as it walks the world, drawn from the hunt itself</div>
        </div></div>
      ${body}</div>`;
  }

  // The RELEASE counter: bonded companions present themselves at the fire
  // (the only place a bond may be undone — the whistle never unbinds).
  // Couch: the fire shows the OPENER's bonds (the seat that dwelt here).
  const world = this.getWorld();
  const bestiarySeat = this.panelSeat(this.bestiaryMenu);
  const companions = world.actors.filter(a => a.companion && !a.dead && a.owner === world.seatHero(bestiarySeat));
  const release = companions.length ? `
    <div style="border-top:1px solid #2a2a3a;margin-top:8px;padding-top:6px">
      <div style="color:#a8c87a;font-size:11px;margin-bottom:4px">Bonded companions</div>
      ${companions.map(c => `<div class="bind-btns" style="margin:2px 0;display:flex;align-items:center;gap:7px">
        ${this.actorPortraitHtml(c, BESTIARY_CFG.portrait.companion)}
        <span style="font-size:11px;flex:1;min-width:0">${c.name}${c.downed ? ' <span style="color:#e8a860">(down)</span>' : ''} — Lv ${c.level}</span>
        <button data-untame="${c.id}">Release to the wild</button></div>`).join('')}
    </div>` : '';

  // THE GRIMOIRE STRIP — the binding site itself. One slot per learned
  // grimoire-summon INSTANCE (two Spectre gems, two slots, two forms);
  // a mastered page dropped here attunes THAT copy, the ✕ releases it.
  // Only rendered when a slot exists — the book stays a pure ledger for
  // everyone else. The engine gate (attuneAtBook) lives in World, not
  // here; the strip is merely where the targets are.
  const grimSkills = this.grimoireSkills();
  const grim = grimSkills.length ? `
    <div style="border:1px solid #4a3a5a;border-radius:4px;padding:6px 8px;margin-bottom:6px;background:rgba(30,24,40,0.45)">
      <div style="color:#c8a8ff;font-size:10px;margin-bottom:3px">
        SPECTRE GRIMOIRE: forms bind here, at the open book. In the field you fight with what you carried out.
      </div>
      ${grimSkills.map(inst => {
        const form = inst.attunedForm ? MONSTERS[inst.attunedForm] : undefined;
        return `<span class="spec-slot" data-drop="spectreSlot:${inst.def.id}">
          <span style="color:${inst.def.color};font-size:10px">${skillInstanceName(inst)} Lv ${inst.level}</span>
          ${form
            ? `${this.monsterPortraitHtml(form, false, BESTIARY_CFG.portrait.grimoire)} <span style="color:#a8d8a0">${form.name}</span>
               <button data-slot-release="${inst.def.id}" title="Release the attunement (back to corpse-reading)">✕</button>`
            : '<span class="empty">drag a mastered ★ form here</span>'}
        </span>`;
      }).join('')}
    </div>` : '';

  this.writePanelHtml(this.bestiaryMenu, `
    ${this.closeGlyphHtml()}<h2 style="margin-bottom:2px">The Tracker's Bestiary</h2>
    <div style="color:#8a8678;font-size:10px;margin-bottom:6px">
      ${totals.sighted} of ${totals.pages} kinds sighted · ${totals.mastered} mastered; knowledge is the account's, and outlives you.
    </div>
    ${grim}
    <div class="b-grid">${rows}</div>
    <div class="bind-btns" style="display:flex;justify-content:space-between;align-items:center">
      <button data-bpage="-1" ${this.bestiaryPage <= 0 ? 'disabled' : ''}>◀ Prev</button>
      <span style="color:#8a8678;font-size:10px">leaf ${this.bestiaryPage + 1} / ${pages}</span>
      <button data-bpage="1" ${this.bestiaryPage >= pages - 1 ? 'disabled' : ''}>Next ▶</button>
    </div>
    ${detail}
    ${release}
    <div class="bind-btns panel-foot"><button data-bst-close>Close the book</button></div>`);

  const q = <T extends HTMLElement>(sel: string): T[] => [...this.bestiaryMenu.querySelectorAll<T>(sel)];
  q<HTMLElement>('[data-bst]').forEach(el => el.addEventListener('click', () => {
    if (!el.dataset.bst) return; // a dark page holds its secrets
    this.bestiarySel = el.dataset.bst;
    this.refreshBestiary();
  }));
  q<HTMLButtonElement>('button[data-bpage]').forEach(btn => btn.addEventListener('click', () => {
    this.bestiaryPage += Number(btn.dataset.bpage);
    this.refreshBestiary();
  }));
  q<HTMLButtonElement>('button[data-untame]').forEach(btn => btn.addEventListener('click', () => {
    world.requestMeta({ t: 'untameCompanion', actorId: Number(btn.dataset.untame) });
    this.refreshBestiary();
  }));
  // Release an attuned form (the slot's ✕) — same intent lane as the drop,
  // formId '' releases; the engine's binding-site gate rules here too.
  q<HTMLButtonElement>('button[data-slot-release]').forEach(btn => btn.addEventListener('click', () => {
    world.requestMeta({ t: 'attuneSpectre', skillId: btn.dataset.slotRelease!, formId: '' });
    this.refreshBestiary();
    if (this.inventoryOpen) this.refreshInventory();
  }));
  this.bestiaryMenu.querySelector<HTMLButtonElement>('[data-bst-close]')?.addEventListener('click', () => this.closeBestiary());

  // The HTML above declared its portrait canvases — fill them from the
  // fabric's tile cache, then set the open entry's portrait breathing.
  this.paintPortraitsIn(this.bestiaryMenu);
  animateBestiaryDetail.call(this);
}

// --- THE BOROUGH ARMING PANEL (packages/defs/borough.ts) -------------------
// Opened by the arming dwell (world.boroughArmRequested → main.ts). One
// villager per parley; gifts and essence route through requestMeta like
// every meta mutation (host-authoritative, co-op-replicated).

export function showBorough(this: UI, folkId: number): void {
  this.boroughFolkId = folkId;
  this.boroughOpen = true;
  this.boroughMenu.classList.remove('hidden');
  this.refreshBorough();
  this.folio.adopt('borough');
}

export function closeBorough(this: UI): void {
  this.boroughOpen = false;
  this.boroughFolkId = -1;
  this.boroughMenu.classList.add('hidden');
  delete this.boroughMenu.dataset.drop;
  hideTooltip();
}

/** The station can cover the actors. Replay their actual handoff in the open panel. */
export function paintBoroughReceipt(this: UI): void {
  const canvas = this.boroughMenu.querySelector<HTMLCanvasElement>('canvas[data-borough-receipt]');
  const ctx = canvas?.getContext('2d');
  if (!ctx || !canvas) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const flashes = this.getWorld().flashes;
  for (let i = flashes.length-1; i >= 0; i--) {
    const f = flashes[i];
    if (f.boroughCue?.recipient !== this.boroughFolkId || !f.fx) continue;
    const art = BOROUGH_MOMENTS[f.fx.slice(6) as keyof typeof BOROUGH_MOMENTS];
    if (!art) continue;
    ctx.save(); ctx.translate(58,36); ctx.scale(2,2);
    paintBorough(ctx, { ...f, radius: 5, pos: { x: 7, y: 11 }, boroughCue: { ...f.boroughCue, dx: -15, dy: 0 } },
      1 - f.life/f.maxLife, art.motion);
    ctx.restore();
    break;
  }
}

export function refreshBorough(this: UI): void {
  if (!this.boroughOpen) return;
  const world = this.getWorld();
  const v = world.boroughArmView(this.boroughFolkId);
  if (!v) { this.closeBorough(); return; } // the folk fell or the stand resolved — parley over
  const m = world.localSeat.meta;
  const stage = v.stage === 'muster'
    ? `the horde comes: <b>${Math.ceil(v.timer)}s</b> to prepare`
    : v.stage === 'assault'
      ? `<b style="color:#d85a4a">UNDER ASSAULT</b> — ${Math.ceil(v.timer)}s of fury left`
      : '<b style="color:#d85a4a">drive off the stragglers!</b>';
  const lifePct = Math.round(100 * v.folk.life / Math.max(1, v.folk.maxLife()));
  const gearRows = m.items.map(i => {
    const reason = i.locked ? 'Locked' : i.relicKey ? 'Bound relic' : v.gifts >= v.maxGifts ? 'Pack full' : '';
    return `<button data-bgive="${i.uid}" data-tip="item" data-item-uid="${i.uid}" ${reason ? 'disabled' : ''}
      style="color:${ITEM_RARITIES[i.rarity].color}">${i.name}${reason ? ' · ' + reason : ''}</button>`;
  }).join(' ')
    || '<span style="color:#8a8678;font-size:11px">Your bag is empty.</span>';
  const essRows = ESSENCE_IDS.map(id => {
    const pkg = v.arming.essence[id];
    if (!pkg) return '';
    const have = m.essences[id] ?? 0;
    const stacks = v.stacks[id] ?? 0;
    const capped = stacks >= pkg.maxStacks;
    const e = ESSENCES[id];
    return `<div style="display:flex;align-items:center;gap:8px;margin:2px 0">
      <span style="color:${e.color};min-width:150px">${e.glyph} ${e.label}</span>
      <span style="font-size:11px;color:#b8b4a4;flex:1">${pkg.label}
        <span style="color:#8a8678">(${stacks}/${pkg.maxStacks})</span></span>
      <button data-bess="${id}" ${capped || have < pkg.cost ? 'disabled' : ''}>
        ${capped ? 'sated' : `${pkg.cost} ${e.glyph} (have ${have})`}</button>
    </div>`;
  }).join('');
  // The whole panel is a drop target: drag a bag piece onto it to gift it.
  this.boroughMenu.dataset.drop = `armFolk:${v.folk.id}`;
  this.writePanelHtml(this.boroughMenu, `
    ${this.closeGlyphHtml()}<h3 style="color:#e8c87a;position:relative;padding-right:58px">⌂ Arm ${esc(v.folk.name)}
      <canvas data-borough-receipt width="116" height="64" aria-hidden="true" style="position:absolute;right:0;top:50%;transform:translateY(-50%);width:58px;height:32px;pointer-events:none"></canvas></h3>
    <div style="font-size:12px;color:#b8b4a4;margin-bottom:6px">
      ${stage} &nbsp;·&nbsp; folk standing: <b>${v.folkAlive}/${v.folkTotal}</b>
      &nbsp;·&nbsp; ${esc(v.folk.name)}: ${lifePct}% &nbsp;·&nbsp; gifts ${v.gifts}/${v.maxGifts}
    </div>
    <div style="font-size:11px;color:#8a8678;margin-bottom:4px">
      Gift a piece of gear (drag it onto this panel, or click below); its lines become theirs, for good.</div>
    <div style="display:flex;flex-wrap:wrap;gap:4px;max-height:130px;overflow-y:auto">${gearRows}</div>
    <div style="margin-top:8px;font-size:11px;color:#8a8678">…or pour essence into their blood (coarse and above):</div>
    ${essRows}
    <div class="bind-btns" style="margin-top:8px"><button data-borough-close>Step back</button></div>`);
  const q = <T extends HTMLElement>(sel: string): T[] => [...this.boroughMenu.querySelectorAll<T>(sel)];
  const refresh = (): void => { this.refreshBorough(); this.refreshInventory(); };
  q<HTMLButtonElement>('button[data-bgive]').forEach(btn => btn.addEventListener('click', () => {
    world.requestMeta({ t: 'armFolkItem', folkId: this.boroughFolkId, uid: Number(btn.dataset.bgive) });
    refresh();
  }));
  q<HTMLButtonElement>('button[data-bess]').forEach(btn => btn.addEventListener('click', () => {
    world.requestMeta({ t: 'armFolkEssence', folkId: this.boroughFolkId, essence: btn.dataset.bess! });
    refresh();
  }));
  q<HTMLButtonElement>('button[data-borough-close]').forEach(btn =>
    btn.addEventListener('click', () => this.closeBorough()));
}

// ------------------------------------------------------------- caravan menu

/** Open the Caravan band-travel menu (called from main.ts on the dwell callback).
 *  Seat-owned like the station panels: the seat that lingered owns the dialog, so
 *  it docks to that seat's flank and THE ACTION LATCH routes its band pick to that
 *  seat's `caravanTo`. No id (solo, and every pre-couch call site) = the hero's. */
export function showCaravan(this: UI, seatId?: string): void {
  // No hideAll() swap: a dialog already up keeps the screen and this one
  // binds beside it as a tab (THE FOLIO, ui/folio.ts).
  this.ownPanel(this.caravanMenu, this.couchSeatFor(seatId));
  this.caravanOpen = true;
  this.caravanMenu.classList.remove('hidden');
  this.refreshCaravan();
  this.folio.adopt('caravan');
}

export function closeCaravan(this: UI): void {
  this.caravanOpen = false;
  this.caravanMenu.classList.add('hidden');
  // Re-arm is automatic: the Caravan dwell is a consumed latch — it won't re-fire
  // until the player moves away and breaks the dwell.
}

/** The SAIL menu (a port's dock dwell): discovered ports + chart-a-course. */
export function showSail(this: UI): void {
  // No hideAll() swap: a dialog already up keeps the screen and this one
  // binds beside it as a tab (THE FOLIO, ui/folio.ts).
  this.sailOpen = true;
  this.sailMenu.classList.remove('hidden');
  this.refreshSail();
  this.folio.adopt('sail');
}

export function closeSail(this: UI): void {
  this.sailOpen = false;
  this.sailMenu.classList.add('hidden');
}

export function refreshSail(this: UI): void {
  if (!this.sailOpen) return;
  const world = this.getWorld();
  const ports = world.sailMenuPorts();
  // Grouped by WATER (the sea fabric): this sea's harbors first under its
  // own name, farther shores after — the harbor thinks in seas now.
  let lastSea: string | null | undefined;
  const rows = ports.length
    ? ports.map(p => {
      const head = p.seaName !== lastSea
        ? `<h3 style="margin:10px 0 2px 0">${esc(p.seaName ?? 'far waters')}</h3>` : '';
      lastSea = p.seaName;
      const tier = p.tier === 'haven' ? ' <span class="tags">· haven</span>' : '';
      // The harborhold's standing rides the row (the def is the truth):
      // sailing to a besieged or burned port lands at the pier as ever —
      // the tag just tells you what waits past the breakers.
      const hz = world.zoneMap[p.id]?.harborhold;
      const holdTag = hz?.state === 'besieged' ? ' <span class="tags" style="color:#e85050">· besieged</span>'
        : hz?.state === 'fallen' ? ' <span class="tags" style="color:#e8a050">· burned</span>' : '';
      return `${head}<div class="skill-entry">
        <div class="name">${esc(p.name)}${tier}${holdTag}${p.sailed ? ' <span class="tags">· route charted</span>' : ''}</div>
        <div class="desc">A harbor of level ${p.level}.</div>
        <div class="bind-btns"><button data-sail-port="${esc(p.id)}">Sail</button></div>
      </div>`;
    }).join('')
    : `<div class="skill-entry"><div class="desc">No other harbors known on any water; set out and sight one.</div></div>`;
  // THE HEARSAY (world.harborHearsay — the omen fabric's far rumors): each
  // row is sailor's talk about something seated out in unknown country,
  // with a CHART for sale that surveys the seat onto the map. Reading is
  // free; knowing where costs.
  const hearsay = world.harborHearsay();
  const hearsayRows = hearsay.length
    ? `<h3 style="margin:12px 0 4px 0">Hearsay at the dock</h3>` + hearsay.map(h => `<div class="skill-entry">
        <div class="desc" style="font-style:italic">“${esc(h.line)}”</div>
        ${h.canChart ? `<div class="bind-btns"><button data-sail-hearsay="${esc(h.id)}"${world.mortalValueOf() < h.price ? ` aria-disabled="true" style="opacity:.62" title="Essence carried ${world.mortalValueOf()} / ${h.price}"` : ''}>Buy chart · ${h.price}</button></div>` : ''}
      </div>`).join('')
    : '';
  const hereSea = world.seaNameOf(world.zone);
  const hereTier = world.zone.portTier === 'haven' ? 'the haven of ' : '';
  this.writePanelHtml(this.sailMenu, `${this.closeGlyphHtml()}<h2>The Harbor${hereSea ? ` — ${esc(hereTier + hereSea)}` : ''}</h2>`
    + `<div class="desc" style="margin:-4px 0 10px 0;font-style:italic">"Every water keeps its harbors, friend, and its harbors keep its secrets."</div>`
    + rows
    + `<div class="skill-entry"><div class="name">Chart a course</div>`
    + `<div class="desc">Sail blind for the far shore of this water.</div>`
    + `<div class="bind-btns"><button data-sail-chart>Set sail</button></div></div>`
    + hearsayRows
    + `<div class="bind-btns panel-foot"><button data-sail-close>Close</button></div>`);
  this.sailMenu.querySelectorAll<HTMLButtonElement>('button[data-sail-port],button[data-sail-chart],button[data-sail-hearsay]').forEach(btn => {
    btn.addEventListener('click', () => {
      const { sailHearsay, sailPort } = btn.dataset;
      const prior = world.lastQuay?.get(world.localSeat), contact = btn.getBoundingClientRect();
      if (sailHearsay) {
        // A visibly unavailable chart may explain its price but never
        // silently spend a newly replenished wallet on this press.
        if (btn.getAttribute('aria-disabled') === 'true') {
          if (!world.previewChartShortfall(sailHearsay)) { this.refreshSail(); return; }
        } else world.requestMeta({ t: 'harborChart', omen: sailHearsay });
      }
      else if (sailPort) world.sailTo(sailPort);
      else world.chartCourse();
      const cue = world.lastQuay?.get(world.localSeat);
      // The harbor is a station. A failed crossing leaves the chart
      // visible, so the pointer toward the actual pier has a home.
      if (!sailHearsay && (!cue || cue === prior)) { this.closeSail(); return; }
      if (sailHearsay && cue?.kind === 'short' && cue !== prior) {
        btn.setAttribute('aria-disabled', 'true');
        btn.style.opacity = '.62';
        btn.title = 'Essence carried ' + cue.carried + ' / ' + cue.price;
        this.quayMotion.show(cue, this.sailMenu, contact, () => this.sailOpen && this.folioDrawn(this.sailMenu)
          && this.getWorld() === world && world.lastQuay.get(world.localSeat) === cue, btn);
        return;
      }
      if (sailHearsay) this.refreshSail();
      if (cue && cue !== prior) {
        // Keep the original contact even when the paid rumor disappears.
        this.quayMotion.show(cue, this.sailMenu, contact, () => this.sailOpen && this.folioDrawn(this.sailMenu)
          && this.getWorld() === world && world.lastQuay.get(world.localSeat) === cue);
      }
    });
  });
  this.sailMenu.querySelector<HTMLButtonElement>('button[data-sail-close]')?.addEventListener('click', () => this.closeSail());
}

// ----------------------------------------------------------- harborhold panel

/** Open the HARBORHOLD panel (the muster horn's dwell asked): the town's
 *  standing, the patronage ladder, and the state action — muster a
 *  defense, or pay the restoration at the wreckage. */
export function showHold(this: UI): void {
  // No hideAll() swap: a dialog already up keeps the screen and this one
  // binds beside it as a tab (THE FOLIO, ui/folio.ts).
  this.holdOpen = true;
  this.holdMenu.classList.remove('hidden');
  this.refreshHold();
  this.folio.adopt('hold');
}

export function closeHold(this: UI): void {
  this.holdOpen = false;
  this.holdMenu.classList.add('hidden');
}

export function refreshHold(this: UI): void {
  if (!this.holdOpen) return;
  const world = this.getWorld();
  const h = world.holdPanelInfo();
  if (!h) { this.closeHold(); return; }
  const mins = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  // THE STANDING — state line + the patronage pips (filled to prosperity).
  const pips = Array.from({ length: h.prosperityCap }, (_, i) =>
    `<span style="color:${i < h.prosperity ? '#c8b048' : '#4a4654'}">●</span>`).join(' ');
  const stateLine = h.state === 'open'
    ? `<span style="color:#7fd0ff">OPEN</span> — the town stands and trades`
    : h.state === 'besieged'
      ? `<span style="color:#e85050">BESIEGED</span> — the gates are shut against the tide`
        + (h.fallLeft > 0 ? ` <span class="tags">· falls unbroken in ${mins(h.fallLeft)}</span>` : '')
      : `<span style="color:#e8a050">FALLEN</span> — the harbor burns`
        + (h.rebuildLeft > 0 ? ` <span class="tags">· rebuilds in ${mins(h.rebuildLeft)}</span>` : '');
  // THE LADDER — every service row, its rung, and whether it stands.
  const svcName: Record<string, string> = {
    harbormaster: 'the Harbormaster', board: 'the Harbor Board',
    chandler: "the Chandler's counter", mercs: "the Captain's muster",
  };
  const services = h.services.map(s =>
    `<div class="desc" style="color:${s.active ? '#9ad09a' : '#8a8694'}">`
    + `${s.active ? '◆' : '◇'} ${esc(svcName[s.id] ?? s.id)} <span class="tags">· standing ${s.at}</span></div>`).join('');
  // THE ACTION — one honest button per state.
  const action = h.state === 'besieged'
    ? `<div class="skill-entry"><div class="name">Sound the muster horn</div>
        <div class="desc">Break the siege: hold the Quay Ward at the gate through ${h.waves} wave${h.waves === 1 ? '' : 's'} of the tide.
          If the ward falls, the harbor burns.</div>
        <div class="bind-btns"><button data-hold-muster ${h.canMuster ? '' : 'disabled'}>${h.defenseLive ? 'The defense is joined' : 'Muster the defense'}</button></div>
      </div>`
    : h.state === 'fallen'
      ? `<div class="skill-entry"><div class="name">Raise it from the ashes</div>
          <div class="desc">Masons, pitch and pilings, paid now: the walls stand today (besieged still: the defense is yours to make).</div>
          <div class="bind-btns"><button data-hold-restore ${h.canRestore ? '' : 'disabled'}>Restore — ${h.restoreCost} ${ESSENCE_VALUE_LABEL}</button>
            ${!h.canRestore ? `<span class="tags">your essence is worth ${world.mortalValueOf()}</span>` : ''}</div>
        </div>`
      : `<div class="skill-entry"><div class="desc">The town keeps its own peace: walk in. Defended sieges raise its standing; a lost one burns it.</div></div>`;
  this.writePanelHtml(this.holdMenu, `${this.closeGlyphHtml()}<h2>${esc(h.name)} <span class="tags">· ${esc(h.clsLabel)}</span></h2>`
    + `<div class="desc" style="margin:-4px 0 6px 0">${stateLine}</div>`
    + `<div class="desc" style="margin:0 0 8px 0">Standing: ${pips}`
    + ` <span class="tags">· ${h.defenses} defended · ${h.falls} lost</span></div>`
    + services
    + action
    + `<div class="bind-btns panel-foot"><button data-hold-close>Close</button></div>`);
  this.holdMenu.querySelector<HTMLButtonElement>('button[data-hold-muster]')?.addEventListener('click', () => {
    world.requestMeta({ t: 'holdMuster' });
    this.closeHold(); // the horn sounds — the fight is outside, not in a menu
  });
  this.holdMenu.querySelector<HTMLButtonElement>('button[data-hold-restore]')?.addEventListener('click', () => {
    world.requestMeta({ t: 'holdRestore' });
    this.refreshHold(); // the purse and the state line both moved
  });
  this.holdMenu.querySelector<HTMLButtonElement>('button[data-hold-close]')?.addEventListener('click', () => this.closeHold());
}

/** Render the Caravanner's routes — one NAMED destination per unlocked band (the
 *  name is the very zone that will be minted). Opens only in town; picks route
 *  through requestMeta (host-authoritative). */
export function refreshCaravan(this: UI): void {
  if (!this.caravanOpen) return;
  const world = this.getWorld();
  const bands = world.caravanMenuBands();
  const rows = bands.length
    ? bands.map(b => {
      const lo = (b.band - 1) * 10 + 1, hi = b.band * 10;
      const charted = world.zoneMap[`caravan_band_${b.band}`] !== undefined;
      return `<div class="skill-entry">
        <div class="name">${esc(b.name)}${charted ? ' <span class="tags">· route charted</span>' : ''}</div>
        <div class="desc">A guided road to the wilds of level ${lo}–${hi}.</div>
        <div class="bind-btns"><button data-band="${b.band}">Set out</button></div>
      </div>`;
    }).join('')
    : `<div class="skill-entry"><div class="desc">The Caravanner has no roads for you yet; return when you've travelled farther.</div></div>`;
  this.writePanelHtml(this.caravanMenu, `${this.closeGlyphHtml()}<h2>The Caravan</h2>`
    + `<div class="desc" style="margin:-4px 0 10px 0;font-style:italic">"I know the safe roads, friend. Name where you're bound and my wagons will see you there, and back again."</div>`
    + rows
    + `<div class="bind-btns panel-foot"><button data-caravan-close>Close</button></div>`);
  this.caravanMenu.querySelectorAll<HTMLButtonElement>('button[data-band]').forEach(btn => {
    btn.addEventListener('click', () => {
      world.requestMeta({ t: 'caravanTo', band: Number(btn.dataset.band) });
      this.closeCaravan();
    });
  });
  this.caravanMenu.querySelector<HTMLButtonElement>('[data-caravan-close]')?.addEventListener('click', () => this.closeCaravan());
}

// ----------------------------------------------------------- mercenary menu

/** Open the MERCENARY OUTPOST menu (the captain's calm-parley dwell asked). */
export function showMercMenu(this: UI): void {
  // No hideAll() swap: a dialog already up keeps the screen and this one
  // binds beside it as a tab (THE FOLIO, ui/folio.ts).
  this.mercOpen = true;
  this.mercMenu.classList.remove('hidden');
  this.refreshMercMenu();
  this.folio.adopt('merc');
}

export function closeMercMenu(this: UI): void {
  this.mercOpen = false;
  this.mercMenu.classList.add('hidden');
  // Re-arm is the dwell's: it fired once and stays consumed until the player
  // steps away from the captain (the caravan pattern).
}

/** Render the offer sheet: baseline blades + player-retired VETERANS (cost
 *  live off the patron's level — power normalizes to it either way), the
 *  current contract, and — for mortal-loop characters — RETIREMENT. */
export function refreshMercMenu(this: UI): void {
  if (!this.mercOpen) return;
  const world = this.getWorld();
  const acc = this.getAccount();
  const post = world.mercOutpost;
  if (!post) { this.closeMercMenu(); return; }
  const L = world.mercTargetLevel();
  const company = world.hiredMercs;
  const cap = world.mercHireCap();
  const full = company.length >= cap;
  const offers = post.offers.slice();
  const rows = offers.length
    ? offers.map((o, i) => {
      const vet = o.kind === 'retired';
      const { cost, tint, tintUnits, afford, blocked, barrier } = world.mercHireTerms(o);
      // The blade's own face: its class-look hero body (the portrait
      // fabric's class seat) — an offer sheet you read at a glance.
      const cls = CLASSES.find(c => c.id === o.classId);
      return `<div class="skill-entry">
        <div class="name" style="display:flex;align-items:center;gap:8px">
          ${cls ? this.classPortraitHtml(cls, VIS_CFG.portrait.seats.merc) : ''}
          <span>${esc(o.name)}
          ${vet ? `<span class="tags" style="color:#b8a0e0">· VETERAN, retired at level ${o.retiredLevel}</span>` : ''}</span></div>
        <div class="desc">${esc(o.blurb)}</div>
        <div class="desc" style="color:#8a9a8a">Fights at your measure (level ${L}): a blade is fitted to its patron.</div>
        <div class="bind-btns"><button data-merc-hire="${i}" ${barrier ? 'aria-disabled="true" style="opacity:.55;cursor:not-allowed"' : ''}>
          Hire — ${tint
            ? `${tintUnits}× <span style="color:${ESSENCES[tint].color}">${ESSENCES[tint].glyph} ${ESSENCES[tint].label}</span>`
            : `${cost} ${ESSENCE_VALUE_LABEL}`}</button>
          ${blocked ? `<span class="tags" style="color:#b8a0e0">${esc(blocked)}</span>`
            : !afford && !full ? `<span class="tags">${tint
              ? `you carry ${world.meta.essences[tint] ?? 0}× ${ESSENCES[tint].glyph}`
              : `your essence is worth ${world.mortalValueOf()}`}</span>` : ''}</div>
      </div>`;
    }).join('')
    : `<div class="skill-entry"><div class="desc">The sign-board hangs empty; every blade this post will ever deal has been taken.</div></div>`;
  // THE COMPANY: one line per contract (the retinue cap shows when >1 is
  // possible — the Harborwarden's ledger made this a roster, not a slot).
  const contract = company.length
    ? `<div class="skill-entry"><div class="name" style="color:#c8b048">Under contract${cap > 1 ? ` (${company.length}/${cap})` : ''}:
          ${esc(company.map(hm => hm.name).join(', '))}</div>
        <div class="desc">Their hire ends when your run does, however it does.</div>
        <div class="bind-btns">${company.map((hm, i) =>
          `<button data-merc-dismiss="${i}">Dismiss ${esc(hm.name)}</button>`).join(' ')}</div></div>`
    : cap > 1
      ? `<div class="skill-entry"><div class="desc">Your company musters up to ${cap} blades.</div></div>`
      : '';
  const retire = world.canRetireHere()
    ? `<div class="skill-entry" style="border-top:1px solid #3a3644;margin-top:10px;padding-top:10px">
        <div class="name" style="color:#b8a0e0">Retire from the wake</div>
        <div class="desc">End this run here, in good order: your carried essence is appraised into
          ${META_CURRENCY_LABEL} at the Reckoning, no corpse is left and no death is counted, and this
          character, exactly as built, joins the mercenary roster (${acc.mercRoster.length} retired)
          for future runs to hire.</div>
        <div class="bind-btns"><button data-merc-retire>Retire this character</button></div>
      </div>`
    : '';
  // An officer with its own voice (the recruiter's table) speaks it;
  // otherwise the muster/outpost defaults, derived from the port policy.
  const title = post.title ?? (post.port ? 'The Harbor Muster' : 'The Mercenary Outpost');
  const pitch = post.pitch ?? (post.port
    ? '"Green blades, fair rates, no questions off the boat. The veterans keep to the wilds, and so does the retiring."'
    : '"Every blade here has a story. Buy one, or become one."');
  this.writePanelHtml(this.mercMenu, `${this.closeGlyphHtml()}<h2>${esc(title)}</h2>`
    + `<div class="desc" style="margin:-4px 0 10px 0;font-style:italic">${esc(pitch)}</div>`
    + contract + rows + retire
    + `<div class="bind-btns panel-foot"><button data-merc-close>Close</button></div>`);
  const sign = (btn: HTMLButtonElement, act: () => void): void => {
    const prior = world.lastOath?.get(world.localSeat), contact = btn.getBoundingClientRect();
    act();
    this.refreshMercMenu();
    const cue = world.lastOath?.get(world.localSeat);
    if (!cue || cue === prior || cue.kind === 'tree') return;
    this.oathMotion.show(cue, this.mercMenu, contact, () => this.mercOpen && this.folioDrawn(this.mercMenu)
      && this.getWorld() === world && world.lastOath.get(world.localSeat) === cue);
  };
  this.mercMenu.querySelectorAll<HTMLButtonElement>('button[data-merc-hire]').forEach(btn => {
    btn.addEventListener('click', () => {
      const index = Number(btn.dataset.mercHire), offer = offers[index];
      if (!offer || post !== world.mercOutpost || post.offers[index] !== offer) {
        this.refreshMercMenu(); return;
      }
      if (btn.getAttribute('aria-disabled') === 'true') {
        // Explain a disabled action on pointer or keyboard activation. Never
        // charge a newly affordable price until the refreshed offer is accepted.
        const { barrier } = world.mercHireTerms(offer);
        if (!barrier) { this.refreshMercMenu(); return; }
        this.oathMotion.show(barrier, this.mercMenu, btn.getBoundingClientRect(),
          () => this.mercOpen && this.folioDrawn(this.mercMenu) && this.getWorld() === world && btn.isConnected,
          () => btn);
        return;
      }
      sign(btn, () => world.hireMercenary(index));
    });
  });
  this.mercMenu.querySelectorAll<HTMLButtonElement>('button[data-merc-dismiss]').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.mercDismiss);
      const name = world.hiredMercs[i]?.name ?? 'the blade';
      if (!window.confirm(`Dismiss ${name}? The contract ends; a veteran returns to the pool.`)) return;
      sign(btn, () => world.dismissMercenary(`${name} takes their leave.`, i));
    });
  });
  this.mercMenu.querySelector<HTMLButtonElement>('button[data-merc-retire]')?.addEventListener('click', () => {
    if (!window.confirm('Retire this character? The run ends (essence banks as on death), and the character '
      + 'joins the mercenary roster, met again wherever an outpost offers them.')) return;
    this.closeMercMenu();
    world.retireCharacter(); // the run-end flow takes over (retire-flavored screen)
  });
  this.mercMenu.querySelector<HTMLButtonElement>('button[data-merc-close]')?.addEventListener('click', () => this.closeMercMenu());
  this.paintPortraitsIn(this.mercMenu); // the offer rows' class-look blades
}

// ------------------------------------------------------------ vocation menu

/** Open the VOCATION CHOICE menu (the quartermaster's dwell requested it —
 *  a specialization is a deliberate pick, never a random dwell auto-accept). */
export function showVocationMenu(this: UI): void {
  // No hideAll() swap: a dialog already up keeps the screen and this one
  // binds beside it as a tab (THE FOLIO, ui/folio.ts).
  this.vocationOpen = true;
  // An Ultimatum-style DECIDE-AT-LEISURE freeze: the 'menu:vocation'
  // timeflow surface (TIME_CFG.surfaces) holds the world while the offer
  // is weighed. Same solo-only policy as the pause menu.
  this.getWorld().timeflow.holdSurface('menu:vocation');
  this.vocationMenu.classList.remove('hidden');
  this.refreshVocationMenu();
  this.folio.adopt('vocation');
}

export function closeVocationMenu(this: UI): void {
  this.vocationOpen = false;
  this.getWorld().timeflow.release('menu:vocation');
  this.vocationMenu.classList.add('hidden');
  // Suppress re-offer until the player breaks the dwell (walks away) — else
  // the menu would pop right back open while they stand by the giver.
  this.getWorld().declineVocationOffer();
}

/** One card per offered vocation chain: name, home class, blurb, first step.
 *  Undertaking routes through requestMeta (host-authoritative, like caravanTo). */
export function refreshVocationMenu(this: UI): void {
  if (!this.vocationOpen) return;
  const world = this.getWorld();
  const offers = world.vocationMenuOffers();
  const rows = offers.length
    ? offers.map(o => `<div class="skill-entry">
        <div class="name" style="color:${esc(o.color)}">${esc(o.name)}
          <span class="tags">· ${esc(o.className)}'s calling${o.secret ? ' · a HIDDEN path' : ''}${o.ownClass ? ' (your class)' : o.secret ? '' : ' · unlocked by a past hero'}</span></div>
        <div class="desc">${linkedDescription(o.blurb, this.vocationSignatureTopics(o.vocationId))}</div>
        <div class="desc" style="font-style:italic">A chain of ${o.steps} trials begins: “${esc(o.offerLabel)}”</div>
        <div class="bind-btns"><button data-vocation-quest="${esc(o.questId)}">Undertake</button></div>
      </div>`).join('')
    : `<div class="skill-entry"><div class="desc">No callings are open to you right now.</div></div>`;
  // A discovered SECRET calling speaks with its own voice; the quartermaster's
  // patter covers the ordinary chains.
  const flavor = offers.find(o => o.flavor)?.flavor
    ?? '"Not work this time, traveller. A VOCATION. Finish its trials and the heart of the star opens to you. One calling per lifetime; choose it well."';
  this.writePanelHtml(this.vocationMenu, `${this.closeGlyphHtml('Decline the offer (Esc)')}<h2>A Calling</h2>`
    + `<div class="desc" style="margin:-4px 0 10px 0;font-style:italic">${esc(flavor)}</div>`
    + rows
    + `<div class="desc" style="margin-top:8px;color:#8a8678">Completing a vocation unlocks its trials for EVERY future hero, whatever their class. Vocation points spend only inside its tree${offers.length ? '' : ''}; press P to see the star.</div>`
    + `<div class="bind-btns" style="margin-top:10px"><button data-vocation-close>Not yet</button></div>`);
  this.vocationMenu.querySelectorAll<HTMLButtonElement>('button[data-vocation-quest]').forEach(btn => {
    btn.addEventListener('click', () => {
      world.requestMeta({ t: 'vocationQuest', questId: btn.dataset.vocationQuest! });
      this.closeVocationMenu();
    });
  });
  this.vocationMenu.querySelector<HTMLButtonElement>('[data-vocation-close]')?.addEventListener('click', () => this.closeVocationMenu());
}
