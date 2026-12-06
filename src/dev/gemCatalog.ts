import { SKILLS } from '../data/skills';
import { SUPPORTS } from '../data/supports';
import { supportFitsTags } from '../engine/skills';
import type { SkillTag } from '../engine/stats';
import { DEV_UI, btn, check, css, disclosure, hrow, option, section, selectEl, textInput } from './ui';
import './gemCatalog.css';

/** The developer grant list uses the same Art tags and Inscription tag gate as socketing. */
export function buildGemCatalog(grantArt: (id: string) => void, grantInscription: (id: string) => void) {
  const search = textInput('Search names, IDs or effects…');
  search.type = 'search';
  search.setAttribute('aria-label', 'Search Arts and Inscriptions');
  const kind = selectEl();
  kind.setAttribute('aria-label', 'Catalogue type');
  kind.append(option('all', 'Arts & Inscriptions'), option('art', 'Arts'), option('inscription', 'Inscriptions'));

  const scroll = document.createElement('div');
  css(scroll, { overflowY: 'auto', minHeight: '0', flex: '1' });
  // Native selection, typing and activation inside the catalogue own these keydowns.
  const catalogControls: HTMLElement[] = [scroll, kind, search];
  for (const control of catalogControls) {
    control.addEventListener('keydown', event => {
      if (event.key !== 'Escape') event.stopPropagation();
    });
  }
  scroll.style.setProperty('--dev-gem-hover', DEV_UI.bgRaised);
  scroll.style.setProperty('--dev-gem-secondary', DEV_UI.heading);
  const filters = disclosure('Filter by Art tags');
  const selected = new Set<SkillTag>();
  const tagSearch = textInput('Find a tag…');
  tagSearch.type = 'search';
  tagSearch.setAttribute('aria-label', 'Find an Art tag');
  const clear = btn('Clear tags', () => {
    selected.clear();
    for (const { box } of choices) box.checked = false;
    updateResults();
  });
  const tagBar = hrow();
  tagBar.append(tagSearch, clear);
  const help = document.createElement('p');
  help.textContent = 'Arts match every selected tag. Inscriptions match by tag compatibility and can have additional socket requirements.';
  css(help, { margin: '2px 0 6px', font: DEV_UI.fontSmall });
  const tagGrid = document.createElement('div');
  tagGrid.setAttribute('role', 'group');
  tagGrid.setAttribute('aria-label', 'Art tags');
  css(tagGrid, { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(105px, 1fr))',
    gap: '4px', maxHeight: 'min(18vh, 9rem)', overflowY: 'auto', marginBottom: '6px' });

  const arts = Object.values(SKILLS);
  const inscriptions = Object.values(SUPPORTS);
  const tags = new Set([...arts.flatMap(a => a.tags), ...inscriptions.flatMap(s => (s.requiresTags ?? []).concat(s.excludeTags ?? []))]);
  const choices = [...tags].sort().map(tag => {
    const choice = check(tag, false);
    choice.box.value = tag;
    choice.box.addEventListener('change', () => {
      if (choice.box.checked) selected.add(tag);
      else selected.delete(tag);
      updateResults();
    });
    tagGrid.append(choice.el);
    return choice;
  });
  const noTags = document.createElement('span');
  noTags.textContent = 'No matching tags.';
  noTags.hidden = true;
  tagSearch.addEventListener('input', () => {
    const term = tagSearch.value.trim().toLowerCase();
    let matches = 0;
    for (const { el, box } of choices) {
      const visible = box.value.toLowerCase().includes(term);
      el.style.display = visible ? 'inline-flex' : 'none';
      if (visible) matches++;
    }
    noTags.hidden = matches > 0;
  });
  filters.body.append(help, tagBar, tagGrid, noTags);
  scroll.append(filters.el);

  function group<T extends { id: string; name: string; color?: string; description: string }>(
    id: string, label: string, defs: T[], tagSummary: (def: T) => string,
    fits: (def: T, tags: SkillTag[]) => boolean, grant: (id: string) => void,
  ) {
    const container = document.createElement('section');
    const heading = section(label);
    container.append(heading);
    const rows = defs.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)).map(def => {
      const row = document.createElement('button');
      row.type = 'button';
      row.textContent = def.name;
      row.addEventListener('click', () => grant(def.id));
      const detail = document.createElement('small');
      detail.textContent = tagSummary(def);
      row.append(detail);
      row.className = 'dev-gem-row';
      row.dataset.gemId = def.id;
      const searchText = [def.name, def.id, detail.textContent, def.description].join(' ').toLowerCase();
      row.style.color = def.color ?? DEV_UI.text;
      container.append(row);
      return { def, row, searchText };
    });
    scroll.append(container);
    return (term: string, tags: SkillTag[]): number => {
      const included = kind.value === 'all' || kind.value === id;
      let count = 0;
      if (included) {
        for (const { def, row, searchText } of rows) {
          const visible = searchText.includes(term) && (!tags.length || fits(def, tags));
          row.toggleAttribute('hidden', !visible);
          if (visible) count++;
        }
      }
      container.hidden = count === 0;
      heading.textContent = `${label} (${count})`;
      return count;
    };
  }
  const filterArts = group('art', 'Arts', arts, a => a.tags.join(' · '), (a, tags) => tags.every(t => a.tags.includes(t)), grantArt);
  const filterInscriptions = group('inscription', 'Inscriptions', inscriptions, s => {
    const allowed = s.requiresTags?.join(' / ') ?? '';
    const excluded = s.excludeTags?.length ? 'Excludes ' + s.excludeTags.join(' / ') : '';
    return [allowed, excluded].filter(Boolean).join(' · ') || 'Any Art tag';
  }, supportFitsTags, grantInscription);
  const empty = document.createElement('p');
  empty.textContent = 'No matches. Try a different search or clear the selected tags.';
  scroll.append(empty);
  function updateResults(): void {
    const tags = [...selected];
    const term = search.value.trim().toLowerCase();
    const artCount = filterArts(term, tags);
    const inscriptionCount = filterInscriptions(term, tags);
    empty.hidden = artCount + inscriptionCount > 0;
    filters.summary.textContent = ['Filter by Art tags', ...tags.slice(0, 2), ...(tags.length > 2 ? [`+${tags.length - 2}`] : [])].join(' · ');
    clear.disabled = tags.length === 0;
  }
  search.addEventListener('input', () => { updateResults(); scroll.scrollTop = 0; });
  kind.addEventListener('change', () => { updateResults(); scroll.scrollTop = 0; });
  updateResults();
  return { search, kind, scroll };
}
