// ---------------------------------------------------------------------------
// ONE-OFF PROBE — M-NEWS, THE NEWS MOVE (docs/design/show-dont-tell.md §3h):
// world news speaks on THE NOTICE FEED (world/bulletins.ts — screen-anchored,
// channel-muted), never as a floater over the hero's head. Pins:
//   A. World.notice lands a channelled entry on world.notices (the feed's own
//      push/prune laws; the default channel is 'world').
//   B. The kill-rule ctx carries `notice` (the event epilogues' seam).
//   C. THE MOVE CENSUS (source-lint): the world-news carriers no longer float
//      at the player's head. Channelled notices and visual cues with a history
//      entry both carry world news; the theater arrivals and epilogues likewise.
// Run: npx tsx balance/probe_newsmove.ts
// ---------------------------------------------------------------------------

import { readFileSync } from 'node:fs';
import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { NOTICE_CFG } from '../src/world/bulletins';

let failed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};
bootSimEngine();
seedGlobalRandom(0x9e3d5);
const w = makeSimWorld('warrior', 0x9e3d5);

// ------------------------------------------------- A. the feed
{
  const before = w.notices.length;
  w.notice('qa: the tide turns', '#ffffff', 14, 'events');
  w.notice('qa: a writ is posted');
  const a = w.notices[w.notices.length - 2], b = w.notices[w.notices.length - 1];
  check('A1 World.notice lands channelled entries on the feed (events; default world), stamped at the world clock',
    w.notices.length === before + 2 && a?.text === 'qa: the tide turns' && a.channel === 'events' && a.color === '#ffffff' && a.size === 14
    && b?.text === 'qa: a writ is posted' && b.channel === 'world' && Math.abs(b.bornAt - w.time) < 1e-9);
  for (let i = 0; i < NOTICE_CFG.keep + 4; i++) w.notice('qa: flood ' + i);
  check('A2 the feed keeps its own cap (NOTICE_CFG.keep — the oldest lines shift out)', w.notices.length === NOTICE_CFG.keep);
}

// A visual can carry the announcement in combat while retaining the event for history and gossip.
{
  const notices = w.notices.length, floaters = w.texts.length;
  const line = 'qa: a band folds its standard';
  const history = w as unknown as {
    rememberNews(text: string): void;
    newsLog: readonly { text: string; at: number }[];
  };
  history.rememberNews(line);
  const last = history.newsLog.at(-1);
  check('A3 a history-only event is remembered at the game clock without raising combat text',
    last?.text === line && last.at === w.time &&
    w.notices.length === notices && w.texts.length === floaters);
}

// ------------------------------------------------- B. the kill-rule seam (type-level + the world build)
{
  const src = readFileSync('src/engine/world.ts', 'utf8');
  check('B1 the world builds the kill ctx with `notice` beside `text`', /notice: \(msg, color, size, channel\) => this\.notice\(msg, color, size, channel\)/.test(src));
  const kh = readFileSync('src/engine/killHandlers.ts', 'utf8');
  check('B2 KillCtx declares notice(msg, color?, size?, channel?)', /notice\(msg: string, color\?: string, size\?: number, channel\?: string\): void;/.test(kh));
}

// ------------------------------------------------- C. the move census (source-lint)
{
  const src = readFileSync('src/engine/world.ts', 'utf8');
  const moved = (src.match(/this\.(?:notice|rememberNews)\(/g) ?? []).length;
  check('C1 at least 80 world-news calls reach the feed or history', moved >= 80, `${moved}`);
  const headNews = ['The Necropolis crumbles behind you', 'hunters spring the ambush!', 'An undead tide pours into', 'word comes: ${def.name} is under siege',
    'The brigands drift on', 'Quest complete: ${q.offerLabel}!', 'The chart is inked'];
  const stillFloat = headNews.filter(s => { const i = src.indexOf(s); if (i < 0) return false; const head = src.lastIndexOf('this.', i); return src.slice(head, i).startsWith('this.text('); });
  check('C2 none of the sampled world-news lines float at the head any more', stillFloat.length === 0, stillFloat.join(' | '));
  const theater = ['src/data/theater.ts', 'src/data/pilgrimage.ts', 'src/data/warfront.ts'].map(f => readFileSync(f, 'utf8')).join('\n');
  check('C3 the theater arrivals march silently in physical formation (neither w.text nor w.notice)',
    !/w\.text\(vec\(w\.player\.pos/.test(theater) && !/w\.notice\(/.test(theater)
    && (theater.match(/formation:\s*\{/g) ?? []).length >= 6 && /patrolFormation/.test(theater));
  const packages = ['deepwinter', 'longNight', 'wraithsail', 'verminfall', 'unsealing', 'crusade', 'deadwake'];
  for (const name of packages) {
    const src = readFileSync(`src/packages/defs/${name}.ts`, 'utf8');
    const news = [...src.matchAll(/ctx\.notice\(([\s\S]*?)\);/g)];
    const visual = /(?:claimAftermath|showBossDefeat)\(ctx,|ctx\.flash\([\s\S]*?worldMoment\(/.test(src);
    check(`C4 ${name} epilogues use a world cue or channelled news`,
      !/ctx\.text\(/.test(src) && (visual || news.length > 0)
      && news.every(row => /'(war|events|world|civic)'\s*$/.test(row[1])));
  }
}

console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
