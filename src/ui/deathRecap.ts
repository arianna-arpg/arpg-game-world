import { type DeathRecap, type DefenseAmounts, type RecapGroup, type RecapWound } from '../engine/deathRecap';
import { DAMAGE_COLOR } from '../engine/stats';
import { encipher } from '../data/runescript';
import { engravedPlate } from './runicEngraving';
import { SKILLS } from '../data/skills';
import { skillIconSvg } from '../render/skillIcons';
import { esc } from './dom';
import { clearInspection, inspectionLink } from './inspectableTooltips';
import { iconSvg } from './icons';
import { bindRecapCharts, timelineHtml, points, defenseRate } from './deathRecapCharts';

function art(effect: string, skillId?: string): string {
  return skillId && SKILLS[skillId] ? inspectionLink('skill/' + skillId, effect) : esc(effect);
}

function title(w: RecapWound, source = w.source, linked = false): string {
  const effect = linked ? art(w.effect, w.skillId) : esc(w.effect);
  return source && source !== w.effect ? esc(source) + ' · ' + effect : effect;
}

function traits(w: RecapWound): string {
  const type = w.type && DAMAGE_COLOR[w.type]
    ? `<span class="recap-type" style="--ink:${DAMAGE_COLOR[w.type]}">${w.mixed ? 'Mostly ' : ''}${esc(w.type)}</span>` : '';
  return [[type, ...(w.otherTypes ?? []).map(esc)].filter(Boolean).join(' + '),
    w.periodic && 'Over time', w.crit && 'Critical', w.culled && 'Execution'].filter(Boolean).join(' · ');
}

type Cost = Pick<RecapWound, 'life' | 'shield'> & Partial<Pick<RecapWound, 'mana' | 'blocked' | 'deferred'>>;
function costs(w: Cost): string {
  return [[w.life, 'life'], [w.shield, 'shield'], [w.mana, 'mana'], [w.blocked, 'blocked'], [w.deferred, 'deferred']]
    .flatMap(([n, label]) => typeof n === 'number' && n > 0 ? [points(n) + ' ' + label] : []).join(' · ');
}

function defenseLine(d: DefenseAmounts): string {
  return `${points(d.incoming)} incoming · ${defenseRate(d)} · ${points(d.through)} through`;
}

function impactHtml(w: RecapWound, summaryHtml?: string): string {
  const readings = w.readings;
  const defense = readings?.reduce((sum, r) => ({ incoming: sum.incoming + r.incoming, through: sum.through + r.through }), { incoming: 0, through: 0 });
  if (!summaryHtml && !defense?.incoming) return '';
  const line = defense?.incoming ? defenseLine(defense) : '';
  const typed = readings?.filter(r => r.incoming > 0).map(r => `<div><dt>${esc(r.type)}</dt><dd>${esc(defenseLine(r))}</dd></div>`).join('');
  const other = defense && w.beforePools !== undefined && Math.abs(w.beforePools - defense.through) > .01
    ? `<div><dt>After other modifiers</dt><dd>${esc(points(w.beforePools))}</dd></div>` : '';
  return `<details class="recap-impact"><summary>${summaryHtml ?? `<span class="recap-stage-label">Armor &amp; resistance</span><b>${esc(line)}</b>`}</summary><div>
    ${typed ? `<dl>${typed}${other}</dl>` : ''}
    <p><b>Outcome</b> ${esc(costs(w) || 'No life or shield lost')}${w.overkill ? ' · ' + esc(points(w.overkill)) + ' overkill' : ''}</p>
    </div></details>`;
}

function combatLog(recap: DeathRecap): string {
  if (!recap.timeline.length) return '';
  const rows = recap.timeline.map((w, i) => {
    const fatal = i === 0 && !!recap.final;
    const age = Math.max(0, recap.at - w.at);
    const summary = `<span class="recap-time">${fatal ? 'Fatal' : age < 0.05 ? 'At death' : '−' + age.toFixed(1) + 's'}</span>
      <span class="recap-event"><b>${title(w, w.source ?? (fatal ? recap.killer : undefined), true)}</b>
      <small>${[traits(w), w.count > 1 && `${w.count} ticks`].filter(Boolean).join(' · ')}</small></span><span>${esc(costs(w) || '0 lost')}</span>`;
    return `<li${fatal ? ' class="recap-lethal"' : ''}>${impactHtml(w, summary)}</li>`;
  }).join('');
  return `<details class="recap-log"><summary>${iconSvg('journal', 'recap-record-icon')}Combat log <small>${recap.timeline.length + recap.omittedRows}</small></summary>
    <ol aria-label="Most recent first">${rows}</ol>${recap.omittedRows ? `<small>Showing the latest ${recap.timeline.length} entries.</small>` : ''}</details>`;
}

function defenseRows(recap: DeathRecap, types?: readonly string[]): string {
  const sheet = recap.defenses;
  if (!sheet) return '';
  const armor = !types || types.includes('physical')
    ? `<div><dt>${inspectionLink('stat/armor', 'Armor')}</dt><dd>${esc(points(sheet.armor))}</dd></div>` : '';
  const resist = Object.entries(sheet.resists).filter(([type]) => !types || types.includes(type)).map(([type, value]) =>
    `<div><dt>${inspectionLink('stat/' + type + 'Res', type[0].toUpperCase() + type.slice(1) + ' resistance')}</dt><dd>${Math.round(value * 100)}%</dd></div>`).join('');
  return armor + resist;
}

function defenses(recap: DeathRecap): string {
  return recap.defenses ? `<details class="recap-defenses"><summary>${iconSvg('shield', 'recap-record-icon')}Defenses at death</summary><dl><div><dt>Maximum life</dt><dd>${esc(points(recap.defenses.maxLife))}</dd></div>${defenseRows(recap)}</dl></details>` : '';
}

export function fatalEventTitle(recap: DeathRecap, linked = false): string {
  return recap.final ? title(recap.final, recap.final.source ?? recap.killer, linked)
    : esc(recap.terminalEffect ?? recap.killer ?? 'Cause unknown');
}

export function deathRecapHtml(recap: DeathRecap): string {
  const final = recap.final;
  const skill = final?.skillId && SKILLS[final.skillId];
  const ink = final?.type && DAMAGE_COLOR[final.type];
  const chart = timelineHtml(recap);
  return `<article class="death-recap" style="--recap-ink:${ink ?? 'var(--gold)'}">
    <header class="recap-fatal">${final ? '<span class="recap-seal" aria-hidden="true"></span>' : ''}${skill ? `<span class="recap-art" aria-hidden="true">${skillIconSvg(skill, 32)}</span>` : ''}
      <div class="recap-heading"><strong>Final event</strong><h2>${fatalEventTitle(recap, true)}</h2>${final ? `<small class="recap-fatal-cost">${esc(points(final.life + (final.overkill ?? 0)))} damage to life · ${esc(points(final.before))} life before impact</small>` : ''}</div>
      ${final && traits(final) ? `<small class="recap-fatal-type">${traits(final)}</small>` : ''}</header>
    <div class="recap-body">${final ? impactHtml(final) : ''}
      ${!final && !recap.terminalEffect ? '<p>The final effect was not recorded.</p>' : ''}
      ${chart}
      <div class="recap-fold"><section class="recap-sources" aria-label="Damage breakdown" hidden></section></div>
      <div class="recap-fold"><div class="recap-detail" aria-live="polite" aria-atomic="true" hidden></div></div>
      ${!recap.timeline.length ? '<p>No recent damage was recorded.</p>' : ''}
      ${recap.clipped ? '<p class="recap-note">History filled during this window. Earlier damage may be missing.</p>' : ''}
      <div class="recap-records">${combatLog(recap)}${defenses(recap)}</div>
    </div></article>`;
}

interface DeathReport { recap: DeathRecap; hero?: string }

/** Keep the appraisal mounted while reading. Both run-end paths use the same navigation. */
export function mountDeathEpilogue(screen: HTMLElement, title: string, bodyHtml: string,
  onward: string, reports: readonly DeathReport[]): HTMLButtonElement {
  screen.innerHTML = `<section class="death-epilogue recap-view" aria-labelledby="death-title">
    <h1 class="interface-heading" id="death-title">${esc(title)}</h1>
    <div class="death-content">${bodyHtml}</div>
    <footer class="death-actions">${reports.length ? `<button type="button" class="recap-entry" aria-controls="death-recap-reader">${iconSvg('book')}Death Recap</button>` : ''}
      <button type="button" id="reckon-btn">${esc(onward)}</button></footer></section>`;
  const next = screen.querySelector<HTMLButtonElement>('#reckon-btn')!;
  if (!reports.length) return next;
  const epilogue = screen.querySelector<HTMLElement>('.death-epilogue')!;
  const entry = epilogue.querySelector<HTMLButtonElement>('.recap-entry')!;
  screen.insertAdjacentHTML('beforeend', `<section id="death-recap-reader" class="recap-view" aria-labelledby="death-recap-title" hidden inert>
    <h1 class="interface-heading" id="death-recap-title" tabindex="-1">Death Recap</h1>
    ${reports.length > 1 ? `<div class="recap-heroes" role="group" aria-label="Character">${reports.map((r, i) =>
      `<button type="button" data-recap-hero="${i}" aria-pressed="${i === 0}">${esc(r.hero ?? 'Player ' + (i + 1))}</button>`).join('')}</div>` : reports[0].hero ? `<div class="recap-heroes">${esc(reports[0].hero)}</div>` : ''}
    <div class="recap-pages"></div>
    <footer class="death-actions"><button type="button" data-front-back aria-label="Back to death screen"><span aria-hidden="true">‹</span> Back</button></footer>
    </section>`);
  const reader = screen.querySelector<HTMLElement>('#death-recap-reader')!;
  const pages = reader.querySelector<HTMLElement>('.recap-pages')!;
  const heroButtons = reader.querySelectorAll<HTMLButtonElement>('[data-recap-hero]');
  const visited = new Map<number, HTMLElement>();
  const positions = new Map<number, number>();
  let current = 0;
  function showReport(index: number): void {
    let page = visited.get(index);
    const previous = visited.get(current);
    if (page && previous === page) return;
    if (previous) {
      positions.set(current, pages.scrollTop);
      clearInspection(previous);
      previous.hidden = true;
    }
    if (!page) {
      pages.insertAdjacentHTML('beforeend', deathRecapHtml(reports[index].recap));
      page = pages.lastElementChild as HTMLElement;
      bindDeathRecap(page, reports[index].recap);
      visited.set(index, page);
    }
    page.hidden = false;
    current = index;
    heroButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    pages.scrollTop = positions.get(index) ?? 0;
  }
  heroButtons.forEach((button, i) => button.onclick = () => showReport(i));
  entry.onclick = () => {
    epilogue.inert = epilogue.hidden = true;
    reader.inert = reader.hidden = false;
    showReport(current);
    reader.querySelector<HTMLElement>('h1')!.focus({ preventScroll: true });
  };
  reader.querySelector<HTMLButtonElement>('[data-front-back]')!.onclick = () => {
    clearInspection(reader);
    reader.inert = reader.hidden = true;
    epilogue.inert = epilogue.hidden = false;
    entry.focus({ preventScroll: true });
  };
  return next;
}

function detailHtml(recap: DeathRecap, label: string, group: RecapGroup, sourceScope: boolean, partial: boolean): string {
  const d = group.detail;
  const details = d?.effects.map(e => {
    const author = e.source && (!sourceScope || e.source !== label) && e.source !== e.effect ? `<small>${esc(e.source)}</small>` : '';
    return `<li><span>${art(e.effect, e.skillId)} ${e.count > 1 ? '<small>×' + e.count + '</small>' : ''}${author}</span>
      <b>${esc(costs(e)) || '0 life lost'}</b></li>`;
  }).join('');
  const summary = [d?.effects.length === 1 ? '' : costs({ ...group, ...d }), partial && 'Partial history'].filter(Boolean).join(' · ');
  const relevant = d?.types?.length ? defenseRows(recap, d.types) : '';
  return `<div class="recap-detail-head"><h4>${esc(label)}</h4>${d ? `<small>${d.count} ${d.count === 1 ? 'event' : 'events'}</small>` : ''}<button type="button" data-recap-close aria-label="Close breakdown">×</button></div>
    ${summary ? '<p>' + esc(summary) + '</p>' : ''}
    ${d?.defense?.incoming ? `<p class="recap-measured">Armor &amp; resistance · ${esc(defenseLine(d.defense))}${d.defense.measured < d.count ? ` (${d.defense.measured} of ${d.count} events measured)` : ''}</p>` : ''}
    ${d?.apportioned ? '<p>Mixed hits share life and shield loss in proportion to each type’s contribution to the wound.</p>' : ''}
    ${details ? '<ul>' + details + '</ul>' : ''}
    ${d?.omittedEffects ? '<small>Showing the leading ' + d.effects.length + ' of ' + (d.effects.length + d.omittedEffects) + ' effects.</small>' : ''}
    ${relevant ? `<div class="recap-context"><small>At death</small><dl>${relevant}</dl></div>` : ''}`;
}

function bindDeathRecap(root: HTMLElement, recap: DeathRecap): void {
  if (recap.final) root.querySelector('.recap-seal')?.append(engravedPlate(encipher(recap.final.effect)));
  bindRecapCharts(root, recap, (pick, label, group) => detailHtml(recap, label, group, pick.mode === 'source',
    typeof pick.scope === 'number' && pick.scope <= (recap.chart?.incompleteThrough ?? -1)));
}
