import { isMenuMouseEvent, isTypingTarget } from '../core/input';
import { esc } from './dom';
import { itemContentStamp } from '../engine/itemgen';
import type { ItemInstance } from '../engine/items';
import { bagHeading, bagTagCounts, parseBagQuery } from './bagQuery';

const examples = [
  ['type:art', 'Art Memories'], ['tag:fire|cold', 'Fire or cold'], ['lvl:5', 'Art or Inscription level'],
  ['ilvl:>=10', 'Gear item level'], ['rarity:rare', 'Rarity'], ['-tag:melee', 'Exclude melee'],
  ['base:ring', 'Base name'], ['mod:life', 'Gear modifier'], ['locked:yes', 'Locked items'],
];

export const bagSearchToggleHtml = `
  <button type="button" class="bag-find-toggle" aria-expanded="false" title="Search bag">
    <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7">
      <circle cx="8" cy="8" r="5.5"/><path d="m12 12 5 5"/>
    </svg>
    Search <span></span>
    <svg class="bag-find-chevron" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
      <path d="m3 6 5 5 5-5"/>
    </svg>
  </button>`;

let nextSearchId = 0;
const keyRows = ['1234567890', 'qwertyuiop', "asdfghjkl'", 'zxcvbnm.-:', '"|<>='];
function keyboardHtml(): string {
  return keyRows.map(row => [...row].map(key =>
    `<button type="button" data-key="${esc(key)}">${esc(key)}</button>`).join('')).join('') + `
    <button type="button" data-key=" ">Space</button>
    <button type="button" data-key="back" aria-label="Backspace">⌫</button>
    <button type="button" data-key="done">Done</button>`;
}

export const bagSearchHtml = `
  <div class="bag-search" role="search" aria-label="Bag" hidden>
    <label class="bag-find-field">
      <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7">
        <circle cx="8" cy="8" r="5.5"/><path d="m12 12 5 5"/>
      </svg>
      <input type="search" placeholder="Search bag by name, tag:fire, lvl:5" aria-label="Search bag"
        aria-keyshortcuts="Control+f Meta+f" maxlength="180" spellcheck="false" autocomplete="off">
    </label>
    <button type="button" data-find="clear" title="Clear search (Esc)" aria-label="Clear search" hidden>×</button>
    <output aria-live="polite" aria-atomic="true"><span>Ctrl + F</span><b></b></output>
    <button type="button" data-find="prev" title="Previous match (Shift + Enter)" aria-label="Previous match" hidden>‹</button>
    <button type="button" data-find="next" title="Next match (Enter)" aria-label="Next match" hidden>›</button>
    <button type="button" data-find="keyboard" title="On-screen keyboard" aria-label="On-screen keyboard" aria-expanded="false">
      <svg viewBox="0 0 22 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">
        <rect x="1" y="1" width="20" height="14" rx="2"/>
        <path d="M4 5h2m2 0h2m2 0h2m2 0h2M4 8h2m2 0h2m2 0h2m2 0h2M6 11h10"/>
      </svg>
    </button>
    <button type="button" data-find="help" title="Search filters" aria-label="Search filters" aria-expanded="false">?</button>
    <div class="bag-find-keys" role="group" aria-label="On-screen keyboard" hidden></div>
    <div class="bag-find-help" hidden>
      <strong>Search the bag</strong>
      <p>Type a name or base. Use quotes for a phrase. Pick a filter to add it to your search.</p>
      <section hidden>
        <b>Tags in this bag</b>
        <div class="bag-find-tags"></div>
      </section>
      <div>${examples.map(([value, label]) => `<button type="button" data-add-filter='${value}'>
        <code>${value.replace('>', '&gt;')}</code> ${label}</button>`).join('')}</div>
      <p>Try <b>type:art tag:fire lvl:3..8</b>. Other types include gear, ring, inscription and memory.</p>
      <p>Use <b>name:</b> for titles only. Enter and Shift + Enter cycle through matches.</p>
    </div>
  </div>`;

/** Mounted outside the replaceable grid. Searching never calls the bag
 * placement or sorting code, even when jumping to an offscreen match. */
export class BagSearch {
  private readonly bar: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly help: HTMLElement;
  private readonly keys: HTMLElement;
  private readonly keyboard: HTMLButtonElement;
  private readonly label: HTMLElement;
  private readonly counter: HTMLElement;
  private readonly prev: HTMLButtonElement;
  private readonly next: HTMLButtonElement;
  private readonly clear: HTMLButtonElement;
  private readonly toggle: HTMLButtonElement;
  private items: readonly ItemInstance[] = [];
  private stamp = '';
  private nextDockCheck = 0;
  private hits: { tile: HTMLElement; item: ItemInstance }[] = [];
  private index = 0;

  constructor(private readonly frame: HTMLElement, private readonly expander: HTMLButtonElement,
    private readonly docked = false) {
    const bar = this.bar = frame.querySelector<HTMLElement>('.bag-search')!;
    bar.id = 'bag-search-' + ++nextSearchId;
    expander.setAttribute('aria-controls', bar.id);
    this.input = bar.querySelector('input')!;
    this.help = bar.querySelector<HTMLElement>('.bag-find-help')!;
    this.keys = bar.querySelector<HTMLElement>('.bag-find-keys')!;
    this.label = bar.querySelector<HTMLElement>('output span')!;
    this.counter = bar.querySelector<HTMLElement>('output b')!;
    const button = (name: string) => bar.querySelector<HTMLButtonElement>('[data-find="' + name + '"]')!;
    this.prev = button('prev');
    this.next = button('next');
    this.clear = button('clear');
    this.toggle = button('help');
    this.keyboard = button('keyboard');
    this.help.id = bar.id + '-help';
    this.keys.id = bar.id + '-keys';
    this.toggle.setAttribute('aria-controls', this.help.id);
    this.keyboard.setAttribute('aria-controls', this.keys.id);
    expander.onclick = e => {
      if (bar.hidden) {
        this.expand();
        if (!this.docked || !isMenuMouseEvent(e)) this.input.focus({ preventScroll: true });
      } else this.collapse();
    };
    this.input.addEventListener('input', () => { this.popup(); this.search(true); });
    this.input.addEventListener('click', e => {
      if (isMenuMouseEvent(e)) this.popup(this.keys);
      else if (!this.help.hidden) this.popup();
    });
    this.prev.onclick = () => this.step(-1);
    this.next.onclick = () => this.step(1);
    this.clear.onclick = e => {
      this.reset();
      if (!this.docked || !isMenuMouseEvent(e)) this.input.focus();
    };
    this.toggle.onclick = () => this.popup(this.help.hidden ? this.help : undefined);
    this.keyboard.onclick = () => this.popup(this.keys.hidden ? this.keys : undefined);
    this.keys.onclick = e => {
      const key = e.target instanceof Element && e.target.closest<HTMLElement>('[data-key]')?.dataset.key;
      if (!key) return;
      if (key === 'done') {
        this.popup();
        if (!isMenuMouseEvent(e)) this.input.focus();
        return;
      }
      const field = this.input;
      let start = field.selectionStart ?? field.value.length;
      const end = field.selectionEnd ?? start;
      if (key === 'back' && start === end) start = Math.max(0, start - 1);
      if (key !== 'back' && field.value.length - (end - start) >= field.maxLength) return;
      field.setRangeText(key === 'back' ? '' : key, start, end, 'end');
      this.search(true);
    };
    this.help.onclick = e => {
      const add = e.target instanceof Element && e.target.closest<HTMLElement>('[data-add-filter]')?.dataset.addFilter;
      if (!add) return;
      const previous = this.input.value.trim();
      const prefix = previous.endsWith('tag:') && add.startsWith('tag:') ? previous.slice(0, -4) : previous + ' ';
      const value = (prefix + add).trim();
      if (value.length <= this.input.maxLength) this.input.value = value;
      this.popup();
      if (!this.docked || !isMenuMouseEvent(e)) this.input.focus();
      this.search(true);
    };
    bar.addEventListener('focusout', e => {
      if (!(e.relatedTarget instanceof Node && bar.contains(e.relatedTarget))) this.popup();
    });
    bar.addEventListener('keydown', e => {
      if (e.isComposing) return;
      if (e.key === 'Escape' && !bar.hidden) {
        e.preventDefault(); e.stopPropagation();
        if (!this.help.hidden || !this.keys.hidden) { this.popup(); this.input.focus(); }
        else if (this.input.value) this.reset();
        else this.collapse();
      } else if (e.key === 'Enter' && e.target === this.input) {
        e.preventDefault(); e.stopPropagation();
        this.popup();
        this.step(e.shiftKey ? -1 : 1);
      }
    });
  }

  shortcut(e: KeyboardEvent): void {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'f'
      || e.defaultPrevented || e.isComposing || (isTypingTarget(e.target) && e.target !== this.input)
      || !this.expander.getClientRects().length) return;
    e.preventDefault(); e.stopPropagation();
    this.expand();
    this.popup();
    this.input.focus();
    this.input.select();
  }

  private expand(): void {
    this.bar.hidden = false;
    this.expander.setAttribute('aria-expanded', 'true');
  }

  collapse(): void {
    this.popup();
    if (this.bar.contains(document.activeElement)) this.expander.focus({ preventScroll:true });
    this.bar.hidden = true;
    this.expander.setAttribute('aria-expanded', 'false');
  }

  /** Controller Back belongs to this seat even if another player has DOM focus. */
  cancel(): boolean {
    if (this.bar.hidden) return false;
    if (!this.keys.hidden || !this.help.hidden) this.popup();
    else this.collapse();
    return true;
  }

  private popup(open?: HTMLElement): void {
    this.help.hidden = open !== this.help;
    this.keys.hidden = open !== this.keys;
    this.toggle.setAttribute('aria-expanded', String(!this.help.hidden));
    this.keyboard.setAttribute('aria-expanded', String(!this.keys.hidden));
    if (!open) return;
    if (open === this.help) this.updateTags();
    if (open === this.keys && !open.childElementCount) open.innerHTML = keyboardHtml();
    const available = this.docked ? this.frame.querySelector<HTMLElement>('.cdp-body')!.clientHeight
      : this.frame.clientHeight - this.bar.offsetHeight;
    open.style.maxHeight = Math.max(60, available - 6) + 'px';
    open.scrollTop = 0;
  }

  private updateTags(): void {
    const list = this.help.querySelector<HTMLElement>('.bag-find-tags')!;
    const counts = bagTagCounts(this.items);
    const key = JSON.stringify(counts);
    if (list.dataset.counts === key) return;
    list.dataset.counts = key;
    list.parentElement!.hidden = !counts.length;
    list.replaceChildren(...counts.map(([tag, count]) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.dataset.addFilter = 'tag:' + (tag.includes(' ') ? '"' + tag + '"' : tag);
      chip.textContent = tag;
      const n = document.createElement('span');
      n.textContent = String(count);
      chip.append(n);
      return chip;
    }));
  }

  reset(): void {
    this.popup();
    if (!this.input.value) return;
    this.input.value = '';
    this.search(true);
  }

  sync(items: readonly ItemInstance[], replaced: boolean): void {
    this.items = items;
    const active = !!this.input.value.trim();
    if (!active && this.help.hidden) return;
    // Co-op docks refresh every frame. Only fingerprint unchanged rows
    // at the inventory polling cadence. New tiles always paint immediately.
    if (this.docked) {
      const now = performance.now();
      if (!replaced && now < this.nextDockCheck) return;
      this.nextDockCheck = now + 500;
    }
    // A rename or reroll can change a hit without changing the tile markup.
    const stamp = items.map(itemContentStamp).join('\n');
    if (replaced || stamp !== this.stamp) {
      if (!this.help.hidden) this.updateTags();
      if (active) this.search(false);
    }
    this.stamp = stamp;
  }

  private search(typed: boolean): void {
    const text = this.input.value.trim();
    const query = parseBagQuery(text);
    const error = 'error' in query ? query.error : '';
    const active = !!text && !error;
    const keep = typed ? undefined : this.hits[this.index]?.item.uid;
    this.hits = [];
    const items = new Map(this.items.map(i => [i.uid, i]));
    for (const tile of this.frame.querySelectorAll<HTMLElement>(this.docked ? '[data-inspect-uid]' : '[data-bag-item]')) {
      const item = items.get(Number(tile.dataset.itemUid ?? tile.dataset.inspectUid));
      tile.removeAttribute('data-find-match');
      if (!active || !item || !('matches' in query)) continue;
      const hit = query.matches(item);
      tile.dataset.findMatch = hit ? 'yes' : 'no';
      if (hit) this.hits.push({ tile, item });
    }
    if (!this.docked) this.hits.sort((a, b) => a.item.y! - b.item.y! || a.item.x! - b.item.x!);
    this.index = Math.max(0, this.hits.findIndex(hit => hit.item.uid === keep));
    this.input.setAttribute('aria-invalid', String(!!error));
    this.bar.classList.toggle('has-query', !!text);
    this.expander.querySelector('span')!.textContent = error ? '!' : active ? String(this.hits.length) : '';
    this.expander.title = text ? 'Search bag · ' + text : 'Search bag';
    this.clear.hidden = !this.input.value;
    this.prev.hidden = this.next.hidden = this.hits.length < 2;
    if (this.hits.length) this.showMatch(typed);
    else {
      this.counter.textContent = '';
      this.label.textContent = error || (active ? 'No matches' : 'Ctrl + F');
      this.label.title = this.label.textContent;
    }
  }

  private step(dir: number): void {
    if (!this.hits.length) return;
    this.hits[this.index].tile.dataset.findMatch = 'yes';
    this.index = (this.index + dir + this.hits.length) % this.hits.length;
    this.showMatch(true);
  }

  private showMatch(reveal: boolean): void {
    const { tile, item } = this.hits[this.index];
    tile.dataset.findMatch = 'current';
    const level = item.gem ? ' · Lv ' + item.gem.level : item.mem || item.writ ? '' : ' · iLvl ' + item.ilvl;
    this.label.textContent = bagHeading(item) + level;
    this.label.title = this.label.textContent;
    this.counter.textContent = (this.index + 1) + ' / ' + this.hits.length;
    if (reveal) tile.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}
