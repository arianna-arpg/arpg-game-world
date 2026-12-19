import { ITEM_BASES } from '../data/itembases';
import { SKILLS } from '../data/skills';
import { SUPPORTS } from '../data/supports';
import { epitaphFor } from '../data/vestiges';
import { bagKindLabel } from '../engine/bagsort';
import { compileItemMods, describeItem } from '../engine/itemgen';
import { formatSkillTag, tieredBaseName, type ItemInstance } from '../engine/items';
import { MEMORY_KINDS, memoryKindOf } from '../engine/memories';
import { skillInstanceName } from '../engine/skillEmpowerment';

type Test = (item: ItemInstance) => boolean;
export type BagQuery = { matches: Test } | { error: string };

const fold = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[_\s]+/g, ' ').trim();

/** Match the actual tooltip heading, including empowered Arts. Never
 * inspect a sealed Memory's contents or derive its unrevealed reward. */
export function bagHeading(item: ItemInstance): string {
  if (item.mem) return MEMORY_KINDS[memoryKindOf(item) ?? 'rough'].name;
  const g = item.gem;
  if (g?.kind === 'skill') {
    const def = SKILLS[g.skillId];
    if (def) return skillInstanceName({ def, ...g });
  }
  if (g?.kind === 'support') return SUPPORTS[g.supportId]?.name ?? item.name;
  const base = ITEM_BASES[item.baseId];
  const word = base && epitaphFor(item.rarity, base.category, item.sockets);
  if (word) return word.name + ': ' + item.name;
  return item.name;
}

function baseNames(item: ItemInstance): string[] {
  const base = ITEM_BASES[item.baseId];
  return base ? [base.name, tieredBaseName(base, item.tier)] : [];
}

function kinds(item: ItemInstance): string[] {
  const kind = bagKindLabel(item);
  if (item.gem) return item.gem.kind === 'skill' ? [kind, 'art', 'skill'] : [kind, 'support', 'inscription'];
  return item.mem || item.writ ? [kind] : [kind, 'gear'];
}

function tags(item: ItemInstance): readonly string[] {
  const g = item.gem;
  if (g?.kind === 'skill') return SKILLS[g.skillId]?.tags ?? [];
  if (g?.kind === 'support') {
    const def = SUPPORTS[g.supportId];
    return [...(def?.requiresTags ?? []), ...(def?.grantsTags ?? []), ...(def?.dropTags ?? [])];
  }
  const base = ITEM_BASES[item.baseId];
  if (!base || item.mem || item.writ) return [];
  return [base.category, ...base.tags, ...compileItemMods(item).flatMap(m => m.tags ?? [])];
}

/** Count a displayed tag at most once per placed tile. Use the same label
 * and tag sources as the matcher, even for an Art with an internal tag id. */
export function bagTagCounts(items: readonly ItemInstance[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (item.x === undefined || item.y === undefined) continue;
    for (const label of new Set(tags(item).map(tag => fold(formatSkillTag(tag))))) {
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
  }
  return [...counts].sort(([a, n], [b, m]) => m - n || a.localeCompare(b));
}

function modifiers(item: ItemInstance): string[] {
  if (item.gem || item.mem || item.writ) return [];
  const d = describeItem(item);
  return [...d.defense.map(row => row.text), ...d.implicit, ...d.affix.map(row => row.text),
    ...d.unique, ...(d.sockets?.map(row => row.line) ?? []), ...(d.epitaph?.lines ?? [])];
}

function levelTest(value: string): ((level: number) => boolean) | undefined {
  const range = /^(\d+)\.\.(\d+)$/.exec(value);
  if (range && +range[1] <= +range[2]) return n => n >= +range[1] && n <= +range[2];
  const parts = /^(>=|<=|>|<|=)?(\d+)$/.exec(value);
  if (!parts) return;
  const target = +parts[2];
  switch (parts[1]) {
    case '>=': return n => n >= target;
    case '<=': return n => n <= target;
    case '>': return n => n > target;
    case '<': return n => n < target;
    default: return n => n === target;
  }
}

function clause(field: string, values: string[]): Test | string {
  const contains = (text: string) => {
    const normalized = fold(text);
    return values.some(v => normalized.includes(v));
  };
  const exact = (text: string) => values.includes(fold(text));
  switch (field) {
    case '': return item => contains(bagHeading(item)) || baseNames(item).some(contains);
    case 'name': return item => contains(bagHeading(item));
    case 'base': return item => baseNames(item).some(contains);
    case 'type': case 'kind': return item => kinds(item).some(exact);
    case 'tag': return item => tags(item).some(tag => exact(tag) || exact(formatSkillTag(tag)));
    case 'mod': return item => modifiers(item).some(contains);
    case 'rarity': return item => item.gem?.kind === 'skill' ? exact(item.gem.rarity)
      : !item.gem && !item.mem && !item.writ && exact(item.rarity);
    case 'locked':
      if (values.some(v => !['yes','no','true','false'].includes(v))) return 'Try locked:yes or locked:no';
      return item => item.locked ? exact('yes') || exact('true') : exact('no') || exact('false');
    case 'lvl': case 'level': case 'ilvl': {
      const checks = values.map(levelTest);
      if (checks.some(test => !test)) return 'Use ' + field + ':5, ' + field + ':>=5 or ' + field + ':3..8';
      return item => {
        const n = field !== 'ilvl' ? item.gem?.level
          : item.gem || item.mem || item.writ ? undefined : item.ilvl;
        return n !== undefined && checks.some(test => test!(n));
      };
    }
    default: return 'Unknown filter “' + field + '” · Open ? for filters';
  }
}

/** Spaces narrow the results, | offers alternatives within one field.
 * A fixed grammar keeps even pasted patterns literal on the game thread. */
export function parseBagQuery(query: string): BagQuery {
  const tests: Test[] = [];
  let quoted = false, negate = false, field = '', token = '';
  let values: string[] = [];
  for (const ch of query + ' ') {
    if (ch === '"') { quoted = !quoted; continue; }
    if (!quoted && ch === '-' && !field && !values.length && !token && !negate) {
      negate = true; continue;
    }
    if (!quoted && ch === ':' && !field && !values.length) {
      if (!token) return { error: 'Enter a filter before the colon' };
      field = fold(token); token = ''; continue;
    }
    if (!quoted && ch === '|') {
      values.push(fold(token)); token = ''; continue;
    }
    if (quoted || !/\s/.test(ch)) { token += ch; continue; }
    if (!token && !negate && !field && !values.length) continue;
    values.push(fold(token));
    if (values.includes('')) return { error: 'Finish the search term' };
    const test = clause(field, values);
    if (typeof test === 'string') return { error: test };
    tests.push(negate ? item => !test(item) : test);
    negate = false; field = ''; token = ''; values = [];
  }
  if (quoted) return { error: 'Close the quotation marks' };
  return { matches: item => tests.every(test => test(item)) };
}
