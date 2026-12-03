import { formatModLine, type ModLineDef } from '../engine/items';
import type { SkillDef, SupportDef } from '../engine/skills';
import { resolveVein, supportBaseActive, type SupportRolled } from '../engine/supportbase';
import type { Modifier } from '../engine/stats';
import { SEATED_CAT_BY_STAT } from '../data/sheet';
import { mechanicAliases, mechanicTitle, mechanicTopic, modifierLineTopic, modifierSubjectName, modifierTopics, skillGrowth } from '../meta/mechanics';
import { esc } from './dom';
import { inspectionLink } from './inspectableTooltips';
import type { TooltipContent } from './tooltip';

export function mechanicLinks(keys: readonly string[]): string {
  return keys.flatMap(key => {
    const label = mechanicTitle(key);
    return label ? [inspectionLink(key,label)] : [];
  }).join(' · ');
}

function termPattern(names: readonly string[]): RegExp {
  const pattern = [...names].sort((a,b) => b.length - a.length)
    .map(s => s.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&')).join('|');
  return new RegExp('(?<![\\p{L}\\p{N}_])(?:'+pattern+')(?![\\p{L}\\p{N}_])','giu');
}

const HAS_LATIN_LETTER = /[A-Za-z\u00C0-\u024F]/;
const COMPILED_TERM_CAP = 2048;
const PROSE_CACHE_CAP = 2048;
const EMPTY_MATCHED: readonly string[] = [];
const compiledTermsCache = new Map<string, { terms: Map<string, string>; matches: RegExp } | null>();
const lowerTitleCache = new Map<string, string>();
const mechanicProseCache = new Map<string, { html: string; matchedKeys: readonly string[] }>();

function isAsciiAlphaSpace(s: string): boolean {
  if (!s.length) return false;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c !== 32 && !(c >= 65 && c <= 90) && !(c >= 97 && c <= 122)) return false;
  }
  return true;
}

function isAsciiOrCommonPunct(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 128 && c !== 0x2212 && c !== 0x00b7 && c !== 0x2013 && c !== 0x2014 && c !== 0x2019 && c !== 0x00d7) {
      return false;
    }
  }
  return true;
}

function isAsciiWordCode(c: number): boolean {
  return (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95;
}

function getLowerTitle(title: string): string {
  let low = lowerTitleCache.get(title);
  if (low === undefined) {
    low = title.toLowerCase();
    if (lowerTitleCache.size >= 2048) lowerTitleCache.clear();
    lowerTitleCache.set(title, low);
  }
  return low;
}

function wrapPlainSegmentWithTopic(raw: string, topicKey: string): string {
  let lead = 0;
  while (lead < raw.length && raw.charCodeAt(lead) <= 32) lead++;
  let end = raw.length;
  while (end > lead && raw.charCodeAt(end - 1) <= 32) end--;
  if (lead >= end) return esc(raw);
  return esc(raw.slice(0, lead)) + inspectionLink(topicKey, raw.slice(lead, end)) + esc(raw.slice(end));
}

function getCompiledTerms(keys: readonly string[], primary?: { key: string; alias?: string }): { terms: Map<string, string>; matches: RegExp } | null {
  const keysPart = keys.length === 0 ? '' : keys.length === 1 ? keys[0] : keys.join('\x01');
  const cacheKey = `${primary?.key ?? ''}\0${primary?.alias ?? ''}\0${keysPart}`;
  if (compiledTermsCache.has(cacheKey)) {
    const hit = compiledTermsCache.get(cacheKey)!;
    if (compiledTermsCache.size >= (COMPILED_TERM_CAP * 7) >> 3) {
      compiledTermsCache.delete(cacheKey);
      compiledTermsCache.set(cacheKey, hit);
    }
    return hit;
  }
  const terms = new Map<string,string>();
  if (primary?.alias) terms.set(primary.alias.toLowerCase(),primary.key);
  for (const key of keys) {
    const title = mechanicTitle(key);
    const low = title ? getLowerTitle(title) : undefined;
    if (low && !terms.has(low)) terms.set(low,key);
    const aliases = mechanicAliases(key);
    if (aliases) {
      for (let i = 0; i < aliases.length; i++) {
        const aLow = getLowerTitle(aliases[i]);
        if (aLow && !terms.has(aLow)) terms.set(aLow, key);
      }
    }
  }
  const compiled = terms.size ? { terms, matches: termPattern([...terms.keys()]) } : null;
  if (compiledTermsCache.size >= COMPILED_TERM_CAP) {
    compiledTermsCache.delete(compiledTermsCache.keys().next().value!);
  }
  compiledTermsCache.set(cacheKey, compiled);
  return compiled;
}

/** Match only named, structured relationships in plain authored text, before escaping it. */
export function mechanicTextRenderer(keys: readonly string[], primary?: { key: string; alias?: string }, matched?: Set<string>): (value: string) => string {
  const compiled = getCompiledTerms(keys, primary);
  if (!compiled) return esc;
  const { terms, matches } = compiled;
  return value => {
    if (!primary && !HAS_LATIN_LETTER.test(value)) return esc(value);
    const parts: string[] = [];
    let firstRawSeg = '';
    let start = 0;
    let linkedPrimary = false;
    for (const match of value.matchAll(matches)) {
      const key = terms.get(match[0].toLowerCase());
      if (!key) continue;
      matched?.add(key);
      if (key === primary?.key) linkedPrimary = true;
      const rawSeg = value.slice(start, match.index);
      if (parts.length === 0) firstRawSeg = rawSeg;
      parts.push(esc(rawSeg), inspectionLink(key, match[0]));
      start = match.index! + match[0].length;
    }
    if (primary && !linkedPrimary) {
      matched?.add(primary.key);
      if (parts.length === 0) return inspectionLink(primary.key, value);
      const tail = value.slice(start);
      if (HAS_LATIN_LETTER.test(tail)) {
        return parts.join('') + wrapPlainSegmentWithTopic(tail, primary.key);
      }
      if (HAS_LATIN_LETTER.test(firstRawSeg)) {
        parts[0] = wrapPlainSegmentWithTopic(firstRawSeg, primary.key);
      }
      return parts.join('') + esc(tail);
    }
    return parts.join('') + esc(value.slice(start));
  };
}
export function mechanicText(value: string, keys: readonly string[]): string {
  return mechanicTextRenderer(keys)(value);
}

/** Descriptions can mention a stat without granting it (e.g. a shell that scales with Guard Strength).
 * Index unambiguous multi-word names once. Explicit payloads take precedence over incidental mentions. */
let sheetNames: { pattern: RegExp; keys: Map<string, string>; byFirstWord: Map<string, string[]>; minLen: number } | undefined;
const proseSheetMatches = new Map<string, readonly string[]>();

function hasCandidateSheetTerm(value: string, index: NonNullable<typeof sheetNames>): boolean {
  const low = value.toLowerCase();
  const len = low.length;
  let i = 0;
  while (i < len) {
    while (i < len && !isAsciiWordCode(low.charCodeAt(i))) i++;
    if (i >= len) break;
    const start = i;
    while (i < len && isAsciiWordCode(low.charCodeAt(i))) i++;
    const candidates = index.byFirstWord.get(low.slice(start, i));
    if (candidates) {
      for (let j = 0; j < candidates.length; j++) {
        if (low.includes(candidates[j], start)) return true;
      }
    }
  }
  return false;
}

export function mechanicProse(value: string, related: readonly string[], matched?: Set<string>): string {
  const proseKey = `${value}\0${related.length === 0 ? '' : related.length === 1 ? related[0] : related.join('\x01')}`;
  const cached = mechanicProseCache.get(proseKey);
  if (cached !== undefined) {
    if (mechanicProseCache.size >= (PROSE_CACHE_CAP * 7) >> 3) {
      mechanicProseCache.delete(proseKey);
      mechanicProseCache.set(proseKey, cached);
    }
    if (matched) {
      for (let i = 0; i < cached.matchedKeys.length; i++) matched.add(cached.matchedKeys[i]);
    }
    return cached.html;
  }
  if (!sheetNames) {
    const keys = new Map<string,string>();
    for (const id of SEATED_CAT_BY_STAT.keys()) {
      const key = 'stat/'+id, name = mechanicTitle(key)?.toLowerCase();
      if (name?.includes(' ')) keys.set(name,keys.has(name) ? '' : key);
    }
    const names = [...keys].filter(([,key]) => key).map(([name]) => name);
    const byFirstWord = new Map<string, string[]>();
    let minLen = Infinity;
    for (let i = 0; i < names.length; i++) {
      const n = names[i];
      if (n.length < minLen) minLen = n.length;
      let wEnd = 0;
      while (wEnd < n.length && isAsciiWordCode(n.charCodeAt(wEnd))) wEnd++;
      const first = n.slice(0, wEnd);
      if (first) {
        let bucket = byFirstWord.get(first);
        if (!bucket) byFirstWord.set(first, bucket = []);
        bucket.push(n);
      }
    }
    sheetNames = { keys, pattern: termPattern(names), byFirstWord, minLen: Number.isFinite(minLen) ? minLen : 0 };
  }
  const keys = new Set(related);
  if (value.length >= sheetNames.minLen && value.includes(' ')) {
    let extra = proseSheetMatches.get(value);
    if (extra !== undefined) {
      if (proseSheetMatches.size >= (PROSE_CACHE_CAP * 7) >> 3) {
        proseSheetMatches.delete(value);
        proseSheetMatches.set(value, extra);
      }
    } else if (!isAsciiOrCommonPunct(value) || hasCandidateSheetTerm(value, sheetNames)) {
      const found: string[] = [];
      for (const word of value.matchAll(sheetNames.pattern)) {
        const k = sheetNames.keys.get(word[0].toLowerCase());
        if (k && !found.includes(k)) found.push(k);
      }
      extra = found.length ? found : EMPTY_MATCHED;
      if (proseSheetMatches.size >= PROSE_CACHE_CAP) {
        proseSheetMatches.delete(proseSheetMatches.keys().next().value!);
      }
      proseSheetMatches.set(value, extra);
    } else {
      extra = EMPTY_MATCHED;
      if (proseSheetMatches.size >= PROSE_CACHE_CAP) {
        proseSheetMatches.delete(proseSheetMatches.keys().next().value!);
      }
      proseSheetMatches.set(value, extra);
    }
    for (let i = 0; i < extra.length; i++) keys.add(extra[i]);
  }
  const localMatched = new Set<string>();
  const html = mechanicTextRenderer([...keys], undefined, localMatched)(value);
  const matchedKeys = localMatched.size ? [...localMatched] : EMPTY_MATCHED;
  if (mechanicProseCache.size >= PROSE_CACHE_CAP) {
    mechanicProseCache.delete(mechanicProseCache.keys().next().value!);
  }
  mechanicProseCache.set(proseKey, { html, matchedKeys });
  if (matched) {
    for (let i = 0; i < matchedKeys.length; i++) matched.add(matchedKeys[i]);
  }
  return html;
}

const GAUGE_TOPICS: Record<string, string> = {
  chord: 'rule/triadicChord',
  tidalSwings: 'rule/tidalPendulum',
  ferment: 'rule/brewedReadiness',
  ward100: 'rule/equilibriumWard',
  skyfall: 'rule/skyfallVolley',
  'overcap5:fire': 'stat/fireRes',
  'overcap5:cold': 'stat/coldRes',
  'overcap5:lightning': 'stat/lightningRes',
  'overcap5:chaos': 'stat/chaosRes',
};
const CONDITION_TOPICS: Record<string, string> = {
  hasWard: 'rule/equilibriumWard',
  lowLife: 'rule/bastionThreshold',
  hasEs: 'stat/energyShield',
  fullEs: 'stat/energyShield',
  lowEs: 'stat/energyShield',
  esRecharging: 'stat/esRecharge',
  poised: 'stat/poise',
  poiseBroken: 'stat/poise',
  hasEndurance: 'stat/endurance',
  guarding: 'stat/guardStrength',
};
function lineAuxTopics(line: Pick<ModLineDef, 'gauge' | 'when' | 'unless'>): string[] {
  const out: string[] = [];
  const g = line.gauge;
  if (g) {
    if (GAUGE_TOPICS[g]) out.push(GAUGE_TOPICS[g]);
    else if (g.startsWith('status:')) out.push('status/' + g.slice(7));
    else if (g.startsWith('attr10:')) out.push('attr/' + g.slice(7));
  }
  const cond = line.when ?? line.unless;
  if (cond && CONDITION_TOPICS[cond]) out.push(CONDITION_TOPICS[cond]);
  return out;
}

export function inspectedItemModifier(value: string, line?: Pick<ModLineDef,'stat' | 'fromStat'>, range?: string): string {
  const text = itemModifierText(value, line);
  return range ? text + ' <small class="tt-roll-range">(' + esc(range) + ')</small>' : text;
}

/** Keep authored wording inspectable even when it paraphrases the stat's display name. */
export function itemModifierText(value: string, line?: Pick<ModLineDef,'stat' | 'fromStat' | 'gauge' | 'when' | 'unless'>): string {
  if (!line) return esc(value);
  const key = modifierLineTopic(line.stat);
  const title = mechanicTitle(key);
  if (!title) return esc(value);
  const alias = modifierSubjectName(line.stat);
  const hasAux = !!(line.fromStat || line.gauge || line.when || line.unless);
  if (!hasAux && !alias && isAsciiAlphaSpace(title) && isAsciiOrCommonPunct(value)) {
    const titleLower = getLowerTitle(title);
    const valLower = value.toLowerCase();
    const tLen = titleLower.length;
    let pos = 0;
    let start = 0;
    let out = '';
    let matchedAny = false;
    while (pos <= valLower.length - tLen) {
      const idx = valLower.indexOf(titleLower, pos);
      if (idx < 0) break;
      const beforeOk = idx === 0 || !isAsciiWordCode(value.charCodeAt(idx - 1));
      const afterIdx = idx + tLen;
      const afterOk = afterIdx === value.length || !isAsciiWordCode(value.charCodeAt(afterIdx));
      if (beforeOk && afterOk) {
        out += esc(value.slice(start, idx)) + inspectionLink(key, value.slice(idx, afterIdx));
        start = afterIdx;
        pos = afterIdx;
        matchedAny = true;
      } else {
        pos = idx + 1;
      }
    }
    if (!matchedAny) return inspectionLink(key, value);
    return out + esc(value.slice(start));
  }
  const keys = [key, ...(line.fromStat ? [modifierLineTopic(line.fromStat)] : []), ...lineAuxTopics(line)];
  return mechanicTextRenderer(keys,{key,alias})(value);
}

export function mechanicTooltip(key: string): TooltipContent | undefined {
  const entry = mechanicTopic(key);
  if (!entry) return;
  const prose = [entry.description,entry.detail].filter((s,i,a): s is string => !!s && a.indexOf(s) === i);
  const line = mechanicTextRenderer(entry.related);
  const facts = entry.facts.map(f => '<div><dt>' + esc(f.label) + '</dt><dd>' + line(f.value) + '</dd></div>').join('');
  return { title:esc(entry.title), description:prose.map(s => '<p>'+line(s)+'</p>').join('')
    + (facts ? '<dl class="inspect-values">'+facts+'</dl>' : ''), meta:mechanicLinks(entry.related) };
}

export function modifierHtml(mod: Modifier): string {
  return itemModifierText(formatModLine(mod,mod.value),mod);
}

export function skillGrowthHtml(def: SkillDef): string {
  return skillGrowth(def).map(({label,mods}) => '<div><dt>'+esc(label)+'</dt><dd>'+mods.map(modifierHtml).join(' · ')+'</dd></div>').join('');
}

/** A related row covers mechanics described in ordinary prose, even when the name is paraphrased. */
export function linkedDescription(prose: string, keys: readonly string[]): string {
  const matched = new Set<string>();
  const description = mechanicProse(prose,keys,matched);
  const other = mechanicLinks(keys.filter(key => !matched.has(key)));
  return description + (other ? '<div class="tt-meta">'+other+'</div>' : '');
}

export function supportDescription(def: SupportDef): string {
  return linkedDescription(def.description,modifierTopics([...def.mods,...(def.perLevel ?? [])]));
}

export function supportRollHtml(def: SupportDef, rolled?: SupportRolled): string {
  if (!supportBaseActive(def.rollBase)) return '';
  return Object.values(resolveVein(def.rollBase,rolled)).map(row =>
    '<div style="color:#c8b06a">◈ '+linkedDescription(row.line,modifierTopics(row.mods ?? []))+'</div>').join('');
}
