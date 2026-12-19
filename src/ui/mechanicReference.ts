import { CHARGE_DEFS, chargeSingularLabel } from '../engine/charges';
import { formatModLine, type ModLineDef } from '../engine/items';
import type { SkillDef, SupportDef } from '../engine/skills';
import { resolveVein, supportBaseActive, type SupportRolled } from '../engine/supportbase';
import type { Modifier } from '../engine/stats';
import { STATUS_DEFS } from '../engine/status';
import { SEATED_CAT_BY_STAT } from '../data/sheet';
import { mechanicAliases, mechanicTitle, inspectionTopic, modifierLineTopic, modifierSubjectName, modifierTopics, skillGrowth, supportTopics } from '../meta/mechanics';
import { esc } from './dom';
import { inspectionLink } from './inspectableTooltips';
import type { TooltipContent } from './tooltip';

export function mechanicLinks(keys: readonly string[]): string {
  return linkTerms(keys).join(' · ');
}

function linkTerms(keys: readonly string[]): string[] {
  return [...new Set(keys)].flatMap(key => {
    const label = mechanicTitle(key);
    return label ? [inspectionLink(key,label)] : [];
  });
}

/** Keep the first few direct destinations visible. Never repeat an inline link
 * in the footer, or lose the rest of a large payload to a hard limit. */
export function tooltipLinks(keys: readonly string[], linked: ReadonlySet<string> = new Set(), moreLabel = 'More mechanics'): string {
  const terms = linkTerms(keys.filter(key => !linked.has(key)));
  if (!terms.length) return '';
  const limit = 3;
  const group = (items: string[]) => '<div class="inspect-related">'+items.join('')+'</div>';
  return group(terms.slice(0,limit)) + (terms.length > limit
    ? '<details class="inspect-more"><summary>'+esc(moreLabel)+' ('+(terms.length-limit)+')</summary>'+group(terms.slice(limit))+'</details>' : '');
}

function termPattern(names: readonly string[]): RegExp {
  const pattern = [...names].sort((a,b) => b.length - a.length)
    .map(s => s.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&')).join('|');
  return new RegExp('(?<![\\p{L}\\p{N}_])(?:'+pattern+')(?![\\p{L}\\p{N}_])','giu');
}

const HAS_LATIN_LETTER = /[A-Za-z\u00C0-\u024F]/;
const UNICODE_WORD_RE = /[\p{L}\p{N}_]/u;
const COMPILED_TERM_CAP = 2048;
const PROSE_CACHE_CAP = 2048;
const EMPTY_MATCHED: readonly string[] = [];

interface CompiledTermMatcher {
  readonly byFirstToken: Map<string, string[]>;
  readonly allNames: readonly string[];
  readonly hasNonWordLead: boolean;
  lazyRegex?: RegExp;
}

const compiledTermsCache = new Map<string, { terms: Map<string, string>; matcher: CompiledTermMatcher } | null>();
const lowerTitleCache = new Map<string, string>();
const mechanicProseCache = new Map<string, { html: string; matchedKeys: readonly string[] }>();

function isAsciiWordCode(c: number): boolean {
  return (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95;
}

function isAsciiAlphaSpace(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (!((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 32)) return false;
  }
  return s.length > 0;
}

function isAsciiOrCommonPunct(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 128 && c !== 0x2013 && c !== 0x2014 && c !== 0x00d7) return false;
  }
  return true;
}

function isWordCodeAt(s: string, idx: number): boolean {
  const c = s.charCodeAt(idx);
  if (c < 128) return isAsciiWordCode(c);
  return UNICODE_WORD_RE.test(String.fromCodePoint(s.codePointAt(idx)!));
}

function prevCharIsWord(s: string, idx: number): boolean {
  if (idx <= 0) return false;
  const c = s.charCodeAt(idx - 1);
  if (c < 128) return isAsciiWordCode(c);
  const start = c >= 0xdc00 && c <= 0xdfff && idx >= 2 ? idx - 2 : idx - 1;
  return UNICODE_WORD_RE.test(String.fromCodePoint(s.codePointAt(start)!));
}

function compileTermMatcher(names: readonly string[]): CompiledTermMatcher {
  const sorted = [...names].sort((a, b) => b.length - a.length);
  const byFirstToken = new Map<string, string[]>();
  let hasNonWordLead = false;
  for (let i = 0; i < sorted.length; i++) {
    const term = sorted[i];
    if (!term.length) continue;
    if (!isWordCodeAt(term, 0)) {
      hasNonWordLead = true;
      continue;
    }
    let wEnd = 0;
    while (wEnd < term.length && isWordCodeAt(term, wEnd)) {
      wEnd += term.codePointAt(wEnd)! > 0xffff ? 2 : 1;
    }
    const first = term.slice(0, wEnd);
    let bucket = byFirstToken.get(first);
    if (!bucket) byFirstToken.set(first, bucket = []);
    bucket.push(term);
  }
  return { byFirstToken, allNames: sorted, hasNonWordLead };
}

function scanTermMatches(
  value: string,
  matcher: CompiledTermMatcher,
  onMatch: (start: number, end: number, lowerTerm: string) => void,
): void {
  const low = value.toLowerCase();
  if (matcher.hasNonWordLead || low.length !== value.length) {
    const re = matcher.lazyRegex ??= termPattern(matcher.allNames);
    for (const m of value.matchAll(re)) {
      onMatch(m.index!, m.index! + m[0].length, m[0].toLowerCase());
    }
    return;
  }
  const len = low.length;
  let i = 0;
  while (i < len) {
    if (!isWordCodeAt(low, i)) {
      i += low.codePointAt(i)! > 0xffff ? 2 : 1;
      continue;
    }
    if (prevCharIsWord(low, i)) {
      while (i < len && isWordCodeAt(low, i)) i += low.codePointAt(i)! > 0xffff ? 2 : 1;
      continue;
    }
    let wEnd = i;
    while (wEnd < len && isWordCodeAt(low, wEnd)) {
      wEnd += low.codePointAt(wEnd)! > 0xffff ? 2 : 1;
    }
    const tokLen = wEnd - i;
    const bucket = matcher.byFirstToken.get(low.slice(i, wEnd));
    let matchedTerm: string | undefined;
    if (bucket) {
      for (let b = 0; b < bucket.length; b++) {
        const cand = bucket[b];
        const cLen = cand.length;
        if (cLen === tokLen) {
          matchedTerm = cand;
          break;
        }
        if (cLen > tokLen && i + cLen <= len && low.startsWith(cand, i) && (i + cLen === len || !isWordCodeAt(low, i + cLen))) {
          matchedTerm = cand;
          break;
        }
      }
    }
    if (matchedTerm !== undefined) {
      const end = i + matchedTerm.length;
      onMatch(i, end, matchedTerm);
      i = end;
    } else {
      i = wEnd;
    }
  }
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

function getCompiledTerms(
  keys: readonly string[],
  primary?: { key: string; alias?: string },
  auxPhrases?: readonly (readonly [string, string])[],
): { terms: Map<string, string>; matcher: CompiledTermMatcher } | null {
  const keysPart = keys.length === 0 ? '' : keys.length === 1 ? keys[0] : keys.join('\x01');
  const auxPart = auxPhrases?.length ? auxPhrases.map(([p, k]) => `${p}=${k}`).join('\x02') : '';
  const cacheKey = `${primary?.key ?? ''}\0${primary?.alias ?? ''}\0${keysPart}\0${auxPart}`;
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
  if (auxPhrases) {
    for (let i = 0; i < auxPhrases.length; i++) {
      const [phrase, targetKey] = auxPhrases[i];
      if (phrase && targetKey && mechanicTitle(targetKey)) {
        terms.set(phrase.toLowerCase(), targetKey);
      }
    }
  }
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
  const compiled = terms.size ? { terms, matcher: compileTermMatcher([...terms.keys()]) } : null;
  if (compiledTermsCache.size >= COMPILED_TERM_CAP) {
    compiledTermsCache.delete(compiledTermsCache.keys().next().value!);
  }
  compiledTermsCache.set(cacheKey, compiled);
  return compiled;
}

/** Match only named, structured relationships in plain authored text, before escaping it. */
export function mechanicTextRenderer(
  keys: readonly string[],
  primary?: { key: string; alias?: string },
  matched?: Set<string>,
  auxPhrases?: readonly (readonly [string, string])[],
): (value: string) => string {
  const compiled = getCompiledTerms(keys, primary, auxPhrases);
  if (!compiled) return esc;
  const { terms, matcher } = compiled;
  return value => {
    if (!primary && !HAS_LATIN_LETTER.test(value)) return esc(value);
    const parts: string[] = [];
    let firstRawSeg = '';
    let start = 0;
    let linkedPrimary = false;
    scanTermMatches(value, matcher, (mStart, mEnd, lowTerm) => {
      const key = terms.get(lowTerm);
      if (!key || (!primary && matched?.has(key))) return;
      matched?.add(key);
      if (key === primary?.key) linkedPrimary = true;
      const rawSeg = value.slice(start, mStart);
      if (parts.length === 0) firstRawSeg = rawSeg;
      parts.push(esc(rawSeg), inspectionLink(key, value.slice(mStart, mEnd)));
      start = mEnd;
    });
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

const CURATED_PROSE_TERMS: readonly (readonly [string, string])[] = [
  // Core combat ailments & statuses (with natural grammatical inflections)
  ['burn', 'status/burn'], ['burns', 'status/burn'], ['burning', 'status/burn'],
  ['ignite', 'status/burn'], ['ignites', 'status/burn'], ['ignited', 'status/burn'],
  ['chill', 'status/chill'], ['chills', 'status/chill'], ['chilled', 'status/chill'], ['chilling', 'status/chill'],
  ['freeze', 'status/frozen'], ['freezes', 'status/frozen'], ['freezing', 'status/frozen'], ['frozen', 'status/frozen'],
  ['shock', 'status/shock'], ['shocks', 'status/shock'], ['shocked', 'status/shock'], ['shocking', 'status/shock'],
  ['bleed', 'status/bleed'], ['bleeds', 'status/bleed'], ['bleeding', 'status/bleed'],
  ['poison', 'status/poison'], ['poisons', 'status/poison'], ['poisoned', 'status/poison'], ['poisoning', 'status/poison'],
  ['stun', 'status/stun'], ['stuns', 'status/stun'], ['stunned', 'status/stun'], ['stunning', 'status/stun'],
  ['rooted', 'status/rooted'],
  ['blind', 'status/blind'], ['blinds', 'status/blind'], ['blinded', 'status/blind'], ['blinding', 'status/blind'],
  ['silence', 'status/silence'], ['silences', 'status/silence'], ['silenced', 'status/silence'],
  ['disarm', 'status/disarm'], ['disarms', 'status/disarm'], ['disarmed', 'status/disarm'],
  ['taunt', 'status/taunted'], ['taunts', 'status/taunted'], ['taunted', 'status/taunted'],
  ['vulnerable', 'status/vulnerable'],
  ['weaken', 'status/weaken'], ['weakens', 'status/weaken'], ['weakened', 'status/weaken'],
  ['brittle', 'status/brittle'],
  ['scorch', 'status/scorch'], ['scorches', 'status/scorch'], ['scorched', 'status/scorch'],
  ['exposed', 'status/exposed'],
  ['sundered', 'status/sundered'],
  ['frailty', 'status/frailty'],
  ['desolation', 'status/despair'],
  ['disoriented', 'status/disoriented'],
  ['maddened', 'status/maddened'],
  ['petrify', 'status/petrified'], ['petrifies', 'status/petrified'], ['petrified', 'status/petrified'],
  ['horrified', 'status/horrified'],
  ['stasis', 'status/stasis'],
  ['phasing', 'status/phasing'],
  ['consecrated', 'status/consecrated'], ['consecrated ground', 'status/consecrated'],
  ['sunscorched', 'status/sunscorched'],
  ['glassbound', 'status/glassbound'],
  ['hemorrhage', 'status/hemorrhage'],
  ['impaled', 'status/impaled'],
  ['hearthglow', 'status/hearthglow'],
  ['cloudform', 'status/cloudform'],
  ['windlane', 'status/windlane'], ['stormlaced', 'status/stormlaced'], ['silverlined', 'status/silverlined'], ['fogveiled', 'status/fogveiled'],
  // Core pools, defenses & combat mechanics
  ['energy shield', 'stat/energyShield'],
  ['ward', 'rule/equilibriumWard'],
  ['poise', 'stat/poise'],
  ['armor', 'stat/armor'],
  ['evasion', 'stat/evasion'],
  ['insight', 'stat/insight'],
  ['endurance', 'stat/endurance'],
  ['accuracy', 'stat/accuracy'],
  ['thorns', 'stat/thorns'],
  ['life leech', 'stat/lifeLeech'], ['leech', 'stat/lifeLeech'], ['leeching', 'stat/lifeLeech'],
  ['overheal', 'stat/overheal'], ['overhealing', 'stat/overheal'],
  ['pierce', 'stat/pierceCount'], ['pierces', 'stat/pierceCount'], ['piercing', 'stat/pierceCount'],
  ['critical strike', 'stat/critChance'], ['critical strikes', 'stat/critChance'],
  ['critical strike multiplier', 'stat/critMulti'], ['critical multiplier', 'stat/critMulti'],
  ['cooldown recovery', 'stat/cooldownRecovery'],
  ['area of effect', 'stat/aoeRadius'],
  ['effect duration', 'stat/effectDuration'],
  ['life regeneration', 'stat/lifeRegen'],
  ['mana regeneration', 'stat/manaRegen'],
  ['minion damage', 'stat/minionDamage'],
  ['minion life', 'stat/minionLife'],
  ['impale', 'rule/impale'], ['impales', 'rule/impale'],
  ['stagger', 'rule/stagger'], ['staggering', 'rule/stagger'],
  ['savage blow', 'rule/savageBlow'], ['savage blows', 'rule/savageBlow'],
  ['low life', 'rule/bastionThreshold'], ['low health', 'rule/bastionThreshold'],
  ['shield bash', 'rule/guardStance'], ['parry', 'rule/guardStance'], ['parries', 'rule/guardStance'],
  ['tether', 'rule/tetherLine'], ['tethers', 'rule/tetherLine'], ['razor wire', 'rule/tetherLine'], ['razor wires', 'rule/tetherLine'],
  ['mana reservation', 'rule/manaReservation'], ['reserve life', 'rule/manaReservation'], ['reserves life', 'rule/manaReservation'], ['reserve mana', 'rule/manaReservation'], ['reserves mana', 'rule/manaReservation'],
  ['corpse', 'rule/corpseRites'], ['corpses', 'rule/corpseRites'],
  ['mirage', 'rule/echoRiders'], ['mirages', 'rule/echoRiders'],
  ['tamed beast', 'rule/companionTaming'], ['tamed beasts', 'rule/companionTaming'], ['bonded companion', 'rule/companionTaming'],
  ['brewed readiness', 'rule/brewedReadiness'],
  ['resonance chord', 'rule/triadicChord'], ['resonance note', 'rule/triadicChord'],
  ['tidal mana', 'rule/tidalPendulum'],
  ['unstoppable momentum', 'rule/juggernautMomentum'],
  ['sonic boom', 'rule/machSlipstream'],
  ['pack conduct', 'rule/packConduct'],
  ['primordial invocation', 'rule/primordialInvocation'],
  ['wakeflame', 'charge/wakeflame'], ['wakeflames', 'charge/wakeflame'], ['wakeflame orb', 'charge/wakeflame'], ['wakeflame orbs', 'charge/wakeflame'],
  ['bloodlust', 'charge/bloodlust'],
  ['construct', 'stat/constructMaxCount'], ['constructs', 'stat/constructMaxCount'],
  ['grapple', 'rule/grappleThrow'], ['grapples', 'rule/grappleThrow'],
  ['fury-charged', 'charge/fury'],
  ['departing souls', 'charge/soul'],
  ['broodlings', 'rule/liteSwarm'],
  ['recently', 'rule/recencyWindow'],
  ['overdrive', 'rule/overdriveDebt'],
  ['lucky', 'rule/luckyAndDice'], ['unlucky', 'rule/luckyAndDice'],
  ['reliquary', 'rule/reliquaryAdjacency'],
  ['minion ply', 'rule/plies'], ['minion plies', 'rule/plies'], ['plies', 'rule/plies'],
  ['verdant communion', 'rule/terrainCommunion'], ['stone communion', 'rule/terrainCommunion'],
];

/** Descriptions can mention a stat, status, charge, or rule without directly granting its stat.
 * Index unambiguous multi-word names and curated combat terms once. Explicit payloads take precedence. */
let sheetNames: { matcher: CompiledTermMatcher; keys: Map<string, string>; minLen: number } | undefined;
const proseSheetMatches = new Map<string, readonly string[]>();

export function mechanicProse(value: string, related: readonly string[], matched?: Set<string>, excludeKey?: string): string {
  const proseKey = `${excludeKey ?? ''}\0${value}\0${related.length === 0 ? '' : related.length === 1 ? related[0] : related.join('\x01')}`;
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
    for (const [id, st] of Object.entries(STATUS_DEFS)) {
      if (id.startsWith('mu_')) continue;
      const name = st.label.toLowerCase();
      if (name.includes(' ') || name.includes('-')) {
        keys.set(name, keys.has(name) ? '' : 'status/' + id);
      }
    }
    for (const [id, cdef] of Object.entries(CHARGE_DEFS)) {
      const sing = chargeSingularLabel(id).toLowerCase();
      const cKey = 'charge/' + id;
      for (const phrase of [`${sing} charge`, `${sing} charges`, ...(cdef.label.includes(' ') ? [cdef.label.toLowerCase()] : [])]) {
        if (!keys.has(phrase)) keys.set(phrase, cKey);
      }
    }
    for (const [term, key] of CURATED_PROSE_TERMS) {
      if (mechanicTitle(key) && !keys.has(term)) keys.set(term, key);
    }
    const names = [...keys].filter(([,key]) => key).map(([name]) => name);
    let minLen = Infinity;
    for (let i = 0; i < names.length; i++) {
      if (names[i].length < minLen) minLen = names[i].length;
    }
    sheetNames = { keys, matcher: compileTermMatcher(names), minLen: Number.isFinite(minLen) ? minLen : 0 };
  }
  const keys = new Set(related);
  if (value.length >= sheetNames.minLen) {
    let extra = proseSheetMatches.get(value);
    if (extra !== undefined) {
      if (proseSheetMatches.size >= (PROSE_CACHE_CAP * 7) >> 3) {
        proseSheetMatches.delete(value);
        proseSheetMatches.set(value, extra);
      }
    } else {
      const found: string[] = [];
      const sn = sheetNames;
      scanTermMatches(value, sn.matcher, (_s, _e, lowTerm) => {
        const k = sn.keys.get(lowTerm);
        if (k && !found.includes(k)) found.push(k);
      });
      extra = found.length ? found : EMPTY_MATCHED;
      if (proseSheetMatches.size >= PROSE_CACHE_CAP) {
        proseSheetMatches.delete(proseSheetMatches.keys().next().value!);
      }
      proseSheetMatches.set(value, extra);
    }
    for (let i = 0; i < extra.length; i++) keys.add(extra[i]);
  }
  const localMatched = new Set<string>();
  // Also compile matched extra terms directly by their exact phrase so inflections
  // like "Frozen" -> status/frozen or "Frenzy charge" -> charge/frenzy link inline!
  if (excludeKey) keys.delete(excludeKey);
  const keyList = [...keys];
  const html = renderProseWithLexicon(value, keyList, localMatched);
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

const lexiconTermsCache = new Map<string, { terms: Map<string, string>; matcher: CompiledTermMatcher } | null>();

function getCompiledLexiconTerms(keys: readonly string[]): { terms: Map<string, string>; matcher: CompiledTermMatcher } | null {
  const cacheKey = keys.length === 0 ? '' : keys.length === 1 ? keys[0] : keys.join('\x01');
  if (lexiconTermsCache.has(cacheKey)) {
    return lexiconTermsCache.get(cacheKey)!;
  }
  const terms = new Map<string, string>();
  for (const key of keys) {
    const title = mechanicTitle(key);
    const low = title ? getLowerTitle(title) : undefined;
    if (low && !terms.has(low)) terms.set(low, key);
    const aliases = mechanicAliases(key);
    if (aliases) {
      for (let i = 0; i < aliases.length; i++) {
        const aLow = getLowerTitle(aliases[i]);
        if (aLow && !terms.has(aLow)) terms.set(aLow, key);
      }
    }
  }
  if (sheetNames) {
    const keySet = new Set(keys);
    for (const [phrase, targetKey] of sheetNames.keys) {
      if (targetKey && keySet.has(targetKey) && !terms.has(phrase)) {
        terms.set(phrase, targetKey);
      }
    }
  }
  const compiled = terms.size ? { terms, matcher: compileTermMatcher([...terms.keys()]) } : null;
  if (lexiconTermsCache.size >= COMPILED_TERM_CAP) {
    lexiconTermsCache.delete(lexiconTermsCache.keys().next().value!);
  }
  lexiconTermsCache.set(cacheKey, compiled);
  return compiled;
}

function renderProseWithLexicon(value: string, keys: readonly string[], matched: Set<string>): string {
  if (!HAS_LATIN_LETTER.test(value)) return esc(value);
  const compiled = getCompiledLexiconTerms(keys);
  if (!compiled) return esc(value);
  const { terms, matcher } = compiled;
  const parts: string[] = [];
  let start = 0;
  scanTermMatches(value, matcher, (mStart, mEnd, lowTerm) => {
    const key = terms.get(lowTerm);
    if (!key || matched.has(key)) return;
    matched.add(key);
    parts.push(esc(value.slice(start, mStart)), inspectionLink(key, value.slice(mStart, mEnd)));
    start = mEnd;
  });
  return parts.join('') + esc(value.slice(start));
}

const GAUGE_LINK_SPECS: Readonly<Record<string, { key: string; phrases: readonly string[] }>> = {
  chord: { key: 'rule/triadicChord', phrases: ['Resonance Note', 'Resonance Notes'] },
  tidalSwings: { key: 'rule/tidalPendulum', phrases: ['Tidal Mana Swing', 'Tidal Mana Swings'] },
  ferment: { key: 'rule/brewedReadiness', phrases: ['Brewed Readiness stack', 'Brewed Readiness stacks', 'Brewed Readiness'] },
  ward100: { key: 'rule/equilibriumWard', phrases: ['current Ward', 'Ward'] },
  skyfall: { key: 'rule/skyfallVolley', phrases: ['Skyfall volley', 'Skyfall'] },
  'charge:wakeflame': { key: 'rule/wakeflame', phrases: ['Wakeflame charge', 'Wakeflame charges', 'Wakeflame'] },
  'overcap5:fire': { key: 'stat/fireRes', phrases: ['overcapped Fire Resistance', 'Fire Resistance'] },
  'overcap5:cold': { key: 'stat/coldRes', phrases: ['overcapped Cold Resistance', 'Cold Resistance'] },
  'overcap5:lightning': { key: 'stat/lightningRes', phrases: ['overcapped Lightning Resistance', 'Lightning Resistance'] },
  'overcap5:chaos': { key: 'stat/chaosRes', phrases: ['overcapped Chaos Resistance', 'Chaos Resistance'] },
  wounds: { key: 'rule/recencyWindow', phrases: ['recent wound stack', 'recent wound stacks'] },
  recentMinionDeaths: { key: 'rule/recencyWindow', phrases: ['recent minion death', 'recent minion deaths'] },
  prism: { key: 'rule/recencyWindow', phrases: ['distinct damage type dealt recently', 'distinct damage types dealt recently', 'recently'] },
  harmony: { key: 'stat/harmonyPower', phrases: ['Harmonic Pitch stack', 'Harmonic Pitch stacks', 'Harmonic Pitch'] },
  inertia: { key: 'stat/inertiaGain', phrases: ['Kinetic Inertia stack', 'Kinetic Inertia stacks', 'Kinetic Inertia'] },
  molt: { key: 'stat/carapaceHitGain', phrases: ['Chitin stack', 'Chitin stacks'] },
  aegisCharges: { key: 'stat/blockBladeSlash', phrases: ['Bone-Shield Charge', 'Bone-Shield Charges'] },
  overload: { key: 'stat/overloadPower', phrases: ['Overload Rune', 'Overload Runes'] },
  trance: { key: 'stat/tranceRamp', phrases: ['Abyssal Trance stack', 'Abyssal Trance stacks', 'Abyssal Trance'] },
  offering: { key: 'stat/offeringPower', phrases: ['Undying Offering stack', 'Undying Offering stacks', 'Undying Offering'] },
  staticCharge: { key: 'stat/staticDischargeMore', phrases: ['Static Charge', 'Static Charges'] },
  cadence: { key: 'stat/cadenceFinisher', phrases: ['Pugilist Cadence count', 'Pugilist Cadence counts', 'Pugilist Cadence'] },
  silverAmmo: { key: 'stat/silverQuiverPower', phrases: ['Anointed Silver round', 'Anointed Silver rounds', 'Anointed Silver'] },
  harvest: { key: 'stat/undertakerPower', phrases: ['Undertaker Harvest stack', 'Undertaker Harvest stacks', 'Undertaker Harvest'] },
  trophy: { key: 'stat/trophyPower', phrases: ['Academic Trophy stack', 'Academic Trophy stacks', 'Academic Trophy'] },
  neuralSurge: { key: 'stat/neuralSparkPower', phrases: ['Neural Surge stack', 'Neural Surge stacks', 'Neural Surge'] },
  fueled: { key: 'stat/fueledRatePower', phrases: ['Fueled Momentum stack', 'Fueled Momentum stacks', 'Fueled Momentum'] },
  blockCharges: { key: 'stat/blockIntegratePower', phrases: ['Integrated Block Charge', 'Integrated Block Charges'] },
  critCharge: { key: 'stat/critBlastPower', phrases: ['Critical Blast charge', 'Critical Blast charges', 'Critical Blast'] },
  accOver: { key: 'stat/accuracy', phrases: ['excess accuracy'] },
  'foes:near': { key: 'rule/proximityRange', phrases: ['nearby enemy', 'nearby enemies'] },
  'allies:near': { key: 'rule/proximityRange', phrases: ['nearby ally', 'nearby allies'] },
  still: { key: 'rule/stationaryAndMoving', phrases: ['second standing still', 'seconds standing still', 'spent stationary', 'standing still'] },
  minions: { key: 'stat/minionMaxCount', phrases: ['living minion', 'living minions'] },
  solitary: { key: 'stat/minionMaxCount', phrases: ['no living minions'] },
  afflictions: { key: 'stat/statusChance', phrases: ['damaging ailment on you', 'damaging ailments on you'] },
  buffs: { key: 'stat/effectDuration', phrases: ['buff on you', 'buffs on you'] },
  'life:missing': { key: 'stat/life', phrases: ['missing life'] },
  'mana:missing': { key: 'stat/mana', phrases: ['missing mana'] },
  'mana:full': { key: 'stat/mana', phrases: ['remaining mana'] },
  'es:missing': { key: 'stat/energyShield', phrases: ['missing energy shield'] },
  'es:full': { key: 'stat/energyShield', phrases: ['remaining energy shield'] },
  'seated:reliquary': { key: 'rule/reliquaryAdjacency', phrases: ['Relic placed in your Reliquary', 'placed in your Reliquary', 'Reliquary'] },
};

const CONDITION_LINK_SPECS: Readonly<Record<string, { key: string; phrases: readonly string[] }>> = {
  hasWard: { key: 'rule/equilibriumWard', phrases: ['ward holds', 'ward'] },
  lowLife: { key: 'rule/bastionThreshold', phrases: ['on low life', 'low life'] },
  highLife: { key: 'rule/poolThresholds', phrases: ['above 75% life'] },
  fullLife: { key: 'rule/poolThresholds', phrases: ['on full life', 'full life'] },
  lowMana: { key: 'rule/poolThresholds', phrases: ['on low mana', 'low mana'] },
  fullMana: { key: 'rule/poolThresholds', phrases: ['on full mana', 'full mana'] },
  hasEs: { key: 'stat/energyShield', phrases: ['energy shield holds', 'energy shield'] },
  fullEs: { key: 'rule/poolThresholds', phrases: ['on full energy shield', 'full energy shield'] },
  lowEs: { key: 'rule/poolThresholds', phrases: ['on low energy shield', 'low energy shield'] },
  esRecharging: { key: 'stat/esRechargeRate', phrases: ['energy shield is recharging'] },
  poised: { key: 'stat/poise', phrases: ['while poised', 'poised'] },
  poiseBroken: { key: 'stat/poise', phrases: ['your poise is broken', 'poise is broken'] },
  lowPoise: { key: 'stat/poise', phrases: ['below 35% poise'] },
  lowInsight: { key: 'stat/insight', phrases: ['below 35% insight'] },
  hasEndurance: { key: 'stat/endurance', phrases: ['endurance holds'] },
  guarding: { key: 'rule/guardStance', phrases: ['while guarding'] },
  channeling: { key: 'rule/channelingAndTiming', phrases: ['while channeling'] },
  stationary: { key: 'rule/stationaryAndMoving', phrases: ['while stationary'] },
  moving: { key: 'rule/stationaryAndMoving', phrases: ['while moving'] },
  comboVaried: { key: 'rule/castSequence', phrases: ['last three casts were all different arts'] },
  comboRepeated: { key: 'rule/castSequence', phrases: ['last three casts repeated one art'] },
  strided: { key: 'rule/stride', phrases: ['on your next blow after striding', 'after striding'] },
  mounted: { key: 'rule/caparisonMounts', phrases: ['while in the saddle', 'in the saddle'] },
  recentlyHit: { key: 'rule/recencyWindow', phrases: ['hit recently', 'recently'] },
  recentlyCrit: { key: 'rule/recencyWindow', phrases: ['critical strike recently', 'recently'] },
  recentlyKilled: { key: 'rule/recencyWindow', phrases: ['killed recently', 'recently'] },
  recentlyHurt: { key: 'rule/recencyWindow', phrases: ['been hit recently', 'recently'] },
  notHurtRecently: { key: 'rule/recencyWindow', phrases: ['not been hit recently', 'recently'] },
  recentlyBlocked: { key: 'rule/recencyWindow', phrases: ['blocked recently', 'recently'] },
  recentlyEvaded: { key: 'rule/recencyWindow', phrases: ['evaded recently', 'recently'] },
  recentlyMoved: { key: 'rule/recencyWindow', phrases: ['used a movement art recently', 'recently'] },
  recentlyHealed: { key: 'rule/recencyWindow', phrases: ['been healed recently', 'recently'] },
};

function lineAuxSpecs(line: Pick<ModLineDef, 'gauge' | 'when' | 'unless'>): { keys: string[]; phrases: [string, string][] } {
  const keys: string[] = [];
  const phrases: [string, string][] = [];
  const addSpec = (key: string, specPhrases?: readonly string[]) => {
    if (!keys.includes(key)) keys.push(key);
    if (specPhrases) {
      for (let i = 0; i < specPhrases.length; i++) phrases.push([specPhrases[i], key]);
    }
  };
  const g = line.gauge;
  if (g) {
    const spec = GAUGE_LINK_SPECS[g];
    if (spec) addSpec(spec.key, spec.phrases);
    else if (g.startsWith('charge:')) {
      const cid = g.slice(7);
      if (CHARGE_DEFS[cid]) {
        const sing = chargeSingularLabel(cid);
        addSpec('charge/' + cid, [`${sing} charge`, `${sing} charges`, CHARGE_DEFS[cid].label]);
      }
    } else if (g.startsWith('status:')) {
      const sid = g.slice(7);
      const st = STATUS_DEFS[sid];
      addSpec('status/' + sid, st ? [`stack of ${st.label}`, `stacks of ${st.label}`, st.label] : undefined);
    } else if (g.startsWith('attr10:')) {
      const aid = g.slice(7);
      addSpec('attr/' + aid);
    }
  }
  for (const cond of [line.when, line.unless]) {
    if (cond && CONDITION_LINK_SPECS[cond]) {
      const spec = CONDITION_LINK_SPECS[cond];
      addSpec(spec.key, spec.phrases);
    }
  }
  return { keys, phrases };
}

export function inspectedItemModifier(value: string, line?: Pick<ModLineDef,'stat' | 'fromStat'>, range?: string): string {
  const text = itemModifierText(value, line);
  return range ? text + '<small class="tt-roll-range"> (' + esc(range) + ')</small>' : text;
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
  const aux = lineAuxSpecs(line);
  const keys = [key, ...(line.fromStat ? [modifierLineTopic(line.fromStat)] : []), ...aux.keys];
  return mechanicTextRenderer(keys, { key, alias }, undefined, aux.phrases)(value);
}

export function mechanicTooltip(key: string): TooltipContent | undefined {
  const entry = inspectionTopic(key);
  if (!entry) return;
  const prose = [entry.description,entry.detail].filter((s,i,a): s is string => !!s && a.indexOf(s) === i);
  const linked = new Set<string>();
  const line = mechanicTextRenderer(entry.related,undefined,linked);
  const description = prose.map(s => '<p>'+line(s)+'</p>').join('');
  const facts = entry.facts.map(f => '<div><dt>' + esc(f.label) + '</dt><dd>' + line(f.value) + '</dd></div>').join('');
  return { title:esc(entry.title), description:description
    + (facts ? '<dl class="inspect-values">'+facts+'</dl>' : ''), meta:tooltipLinks(entry.related,linked), wide:entry.facts.length > 4 };
}

export function modifierHtml(mod: Modifier): string {
  return itemModifierText(formatModLine(mod,mod.value),mod);
}

export function skillGrowthHtml(def: SkillDef, linked: Set<string>): string {
  return skillGrowth(def).map(({label,mods}) => {
    for (const mod of mods) linked.add(modifierLineTopic(mod.stat));
    return '<div><dt>'+esc(label)+'</dt><dd>'+mods.map(modifierHtml).join(' · ')+'</dd></div>';
  }).join('');
}

/** A related row covers mechanics described in ordinary prose, even when the name is paraphrased. */
export function linkedDescription(prose: string, keys: readonly string[], matched = new Set<string>()): string {
  const description = mechanicProse(prose,keys,matched);
  const other = tooltipLinks(keys,matched);
  return description + (other ? '<div class="tt-meta tt-inspect-only">'+other+'</div>' : '');
}

export function supportDescription(def: SupportDef): string {
  return linkedDescription(def.description, supportTopics(def));
}

export function supportRollHtml(def: SupportDef, rolled?: SupportRolled): string {
  if (!supportBaseActive(def.rollBase)) return '';
  return Object.values(resolveVein(def.rollBase,rolled)).map(row =>
    '<div style="color:#c8b06a">◈ '+linkedDescription(row.line,modifierTopics(row.mods ?? []))+'</div>').join('');
}
