// ---------------------------------------------------------------------------
// THE FOLIO — overlapping UI surfaces bind into ONE tabbed book.
//
// The problem it closes: every dwell dialog (the vendor counter, the salvage
// bench, the font, the oracle, the bestiary, the boards, the caravan, the
// harbor, the hold, the captain, the calling…) shares ONE centred berth in
// index.html — so a hero standing where two stations' reaches cross opens
// BOTH, one painted over the other, and Escape closes whichever the fixed
// cascade names first rather than the one the player is looking at. The
// ideal is that no two surfaces ever overlap; the folio is the FALLBACK that
// makes overlap moot when they do — for the thirteen dialogs today and for
// any surface enrolled tomorrow (one data row, one adopt call).
//
// THE SHAPE. A surface enrolls as a LEAF (FolioLeafSpec — a handful of pure
// reads and two verbs: the leaf's OWN open flag, its OWN close path, a
// present(front) toggle, its bay + owner, an optional drawn rect, an optional
// engagement read, an optional range). The folio keeps NO open flag of its
// own: a leaf is bound while its own flag reads open and drops the moment
// ANY path in the game closes it (the glyph, Esc, hideAll, a station's
// proximity guard, a couch cascade) — the SELF-HEAL sweep in sync()
// reconciles them all, and binds a leaf whose show path forgot adopt().
// Leaves that would share a screen gather into a BOOK: one leaf is the FRONT
// (drawn), the rest are SHELVED (present(false) — a display:none class the
// leaf's own hidden bookkeeping never sees), and the book's THUMB INDEX
// (FolioStrip — the tab strip) rides the front leaf's MEASURED rect, so the
// tabs sit on whatever is actually drawn (drawn == seated).
//
// THE LAWS:
//   THE MASTER LAW — the first leaf opened holds the front; a newcomer
//     arrives BEHIND it (a shelved tab, pulsing fresh). The world's offers
//     never swap the screen out from under the player.
//   THE FRONT ARRIVAL — a leaf whose spec says arrive:'front' takes the front
//     on binding: an explicit ask (the pouch picker the player clicked) or a
//     modal (the calling's decide-at-leisure freeze) wants the player's eyes.
//   THE STANDING LAW — a master holds the front only while the player still
//     stands at it: a newcomer binding under a DISENGAGED front (engaged()
//     reads false — the hero walked off to the next station) takes the
//     front. A leaf with no engaged read is assumed engaged.
//   THE NEARER LAW — two stations whose dwells fire on the same arrival
//     (within arrivalSec of the front's own binding) front the NEARER one:
//     the player walked to Brandt, not to the bench beside him. Without a
//     range on both sides the master law stands.
//   THE PRIMACY LAW (2026-09-16, her ask) — a leaf has a KIND (FolioKind:
//     'page' = an always-available player page, 'station' = the world's
//     offer, 'modal' = a decision) ranked by FOLIO_CFG.primacy. A newcomer
//     of HIGHER primacy than the front takes it (the bench's dialog fronts
//     over the bag's Skills drawer — the player walked to the bench, and
//     the drawer stays one tab away); a newcomer of LOWER primacy lands
//     behind whatever its own arrive says (the drawer the bag REMEMBERS
//     never shoves a counter aside); equals fall to the laws above.
//   THE CALL'S WORD — adopt(id, ask) lets the SHOW PATH say how THIS
//     arrival lands: 'front' from a press, a key or a handle (an explicit
//     ask is absolute — it outranks the ladder), 'behind' to land quiet.
//     The self-heal binds with no word, so a leaf that merely turned up
//     (a remembered drawer) obeys the ladder.
//   QUIET OFFERS — an explicit arrive:'behind' keeps automatic arrivals
//     behind any front, even across kinds. binding:'active' joins the owner's
//     last active book across placements. The board uses both; a tab/menu
//     selection still fronts it, and reach still governs departure.
//   THE DEPARTURE LAW (2026-09-16, her ask) — a bound leaf the player can
//     no longer REACH (reach(), else engaged(), false on the sync) closes
//     through its own close path: the tab goes down where the work would
//     be refused, and the book promotes as for any close. A summoned member
//     reaches through its anchor (the summons is the anchor's offer) and
//     the anchor's departure takes its members. FOLIO_CFG.departureCloses
//     is the dial; a leaf with neither read never departs.
//   THE BAY LAW — a book gathers ONE owner's leaves of ONE bay (the declared
//     screen berth: 'centre', a couch flank 'left'/'right'); a guest's flank
//     never binds with the hero's centre. THE MEASURED LAW extends it: leaves
//     of DIFFERENT bays still bind when their DRAWN rects overlap by at least
//     overlapFrac of the smaller — drawn == tested, so a future surface that
//     collides on a small screen folds without a data edit.
//   THE COMPANION LAW — leaves declared companions never bind (a bench and
//     the bag it works are meant to stand side by side).
//   THE PROMOTION — closing the front promotes the leaf the player last
//     looked at (the book's history), else the first in tab order; a book of
//     one leaf wears no strip; a book of none dissolves.
//   THE SOLO INVARIANT — one open leaf is byte-identical to before: its own
//     show/close, its own position, no chrome.
//
// Dials in FOLIO_CFG; docs in docs/ui/folio.md; probe balance/probe_folio.ts.
// ---------------------------------------------------------------------------

import { Z_LADDER } from './zorder';
import { uiScaleNow } from './uiScale';

/** The dials. */
export interface FolioTuning {
  /** THE MEASURED LAW's threshold: intersection area ÷ the SMALLER rect's
   *  area at or above this binds two leaves of different bays. */
  overlapFrac: number;
  /** THE NEARER LAW's window (seconds): a newcomer bound within this many
   *  seconds of the front's own binding fronts when it stands nearer. */
  arrivalSec: number;
  /** THE PRIMACY LAW's ladder: each leaf KIND's claim on the front. A
   *  newcomer with no explicit ask takes the front from a front of LOWER
   *  primacy and lands behind one of HIGHER; equals fall to the standing
   *  laws. Any string is a kind — a new kind is one row here, and enroll()
   *  refuses a kind the ladder does not name. */
  primacy: Record<string, number>;
  /** THE DEPARTURE LAW: a bound leaf the player can no longer reach (its
   *  reach read — else its engaged read — false on the sync) closes through
   *  its own close path. Off = a walked-away leaf lingers as a shelved tab
   *  (the standing before 2026-09-16). */
  departureCloses: boolean;
  strip: {
    /** A book wears its thumb index only from this many leaves. */
    minLeaves: number;
    /** How far the strip's bottom edge sinks INTO the leaf's top border (px,
     *  pre-scale) so the front tab merges into the panel it opens. */
    seamPx: number;
    /** Show the close-all glyph at the strip's end. */
    closeAll: boolean;
    /** The fresh tab's glow: pulses before it rests. */
    freshPulses: number;
  };
}

export const FOLIO_CFG: FolioTuning = {
  overlapFrac: 0.15,
  arrivalSec: 0.35,
  primacy: { page: 0, station: 1, modal: 2 },
  departureCloses: true,
  strip: { minLeaves: 2, seamPx: 1, closeAll: true, freshPulses: 6 },
};

/** The class a shelved leaf wears (display:none via the injected sheet). The
 *  leaf's own `hidden` class is never touched — two independent reasons to
 *  be undrawn, each owned by one authority. */
export const FOLIO_SHELVED_CLASS = 'folio-shelved';
export const FOLIO_STRIP_CLASS = 'folio-strip';

/** A screen berth. The three shipped bays are the centred classic and the
 *  couch flanks; any string is a bay — the law is "same string binds". */
export type FolioBay = 'centre' | 'left' | 'right' | (string & {});
/** Where a newly bound leaf lands: behind the front (a dwell's offer) or in
 *  front of it (an explicit ask, a modal). */
export type FolioArrive = 'behind' | 'front';
/** What a leaf IS on the screen — THE PRIMACY LAW's key into
 *  FOLIO_CFG.primacy. 'page' = an always-available player page (the bag's
 *  drawers, the trees); 'station' = the world's offer, standing only where
 *  the player stands (a dwell dialog); 'modal' = a decision the player must
 *  meet (the calling, a picker). Any string the ladder names is a kind;
 *  unnamed = 'page', the least claim. */
export type FolioKind = 'page' | 'station' | 'modal' | (string & {});
/** What adopt() did with a leaf. */
export type FolioArrival = 'solo' | 'front' | 'behind' | 'noop';

export interface FolioRect { left: number; top: number; width: number; height: number; }

/** One enrolled surface. Every read is PURE and read live — the folio caches
 *  none of them, so a leaf's truth is always its own. */
export interface FolioLeafSpec {
  id: string;
  /** Hard membership boundary, independent of geometry. */
  group?: 'player' | 'npc' | 'modal';
  /** The tab's label (live — a counter may name its keeper). */
  title: () => string;
  /** The leaf's OWN open flag — the one truth of "bound". */
  isOpen: () => boolean;
  /** The leaf's OWN close path (semantics kept: the calling still declines,
   *  the counter still sheds its verbs). */
  close: () => void;
  /** Draw (true) or shelve (false) the surface. Must not touch the open flag. */
  present: (front: boolean) => void;
  /** The declared screen berth, read live (a couch flank moves at ownPanel). */
  bay: () => FolioBay;
  /** The seat that opened it — books never cross owners. */
  owner: () => string;
  /** The drawn rect while displayed, else null — THE MEASURED LAW's read and
   *  the strip's seat. */
  rect?: () => FolioRect | null;
  /** Does the player still stand at this leaf's station? Absent = assumed. */
  engaged?: () => boolean;
  /** May the player still WORK this leaf from where they stand? THE
   *  DEPARTURE LAW's read. Absent = the engaged read (absent both = assumed
   *  — a leaf with neither never departs). A suite member declares its reach
   *  law here (at the station OR at a counter that summons it) while
   *  `engaged` stays physical for THE STANDING LAW. */
  reach?: () => boolean;
  /** Distance from the seat to the station, for THE NEARER LAW; null = unknown. */
  range?: () => number | null;
  /** The leaf's kind — its rung on THE PRIMACY LAW's ladder (default 'page'). */
  kind?: FolioKind;
  /** Explicit 'behind' keeps an automatic offer quiet even across kinds.
   *  'front' follows primacy; an adopt() ask overrides either policy. */
  arrive?: FolioArrive;
  /** Join the owner's most recently active book regardless of placement.
   *  Absent = bind by bay/overlap. Owner and companion boundaries still hold. */
  binding?: 'active';
  /** Remember explicit tab selection within this group for each owner, even
   *  after its book dissolves. Automatic arrivals restore that choice among
   *  group mates of equal primacy; other groups and stations keep their laws. */
  selectionGroup?: string;
  /** Leaves this one may stand beside un-bound (symmetric — either side may declare). */
  companions?: readonly string[];
  /** Re-render on coming to the front (the leaf may have aged on the shelf). */
  refresh?: () => void;
}

/** THE SUITE (data/suites.ts): one member a leaf's front may SUMMON — a
 *  standing read (does its station stand here, genuinely unlocked?) and the
 *  member's own show path. The engine folds counters × members × stands; the
 *  UI supplies only these two closures per station. */
export interface FolioSuiteMember { id: string; stands: () => boolean; open: () => void; }
export interface FolioSuiteSpec { anchor: string; members: FolioSuiteMember[]; }

export interface FolioTab { id: string; title: string; front: boolean; fresh: boolean; }
export interface FolioBookView {
  key: string;
  owner: string;
  bay: FolioBay;
  front: string;
  tabs: FolioTab[];
}

interface Book {
  key: string;
  owner: string;
  bay: FolioBay;
  /** Tab order = binding order; never reshuffled by activation. */
  order: string[];
  front: string;
  /** Fronts the player left, oldest first — THE PROMOTION pops it. */
  history: string[];
  boundAt: Map<string, number>;
  fresh: Set<string>;
  touchedAt: number;
}

/** Intersection area over the SMALLER rect's area (0 when either has none). */
export function rectOverlapFrac(a: FolioRect, b: FolioRect): number {
  const aa = a.width * a.height, ab = b.width * b.height;
  if (aa <= 0 || ab <= 0) return 0;
  const w = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
  const h = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / Math.min(aa, ab);
}

/** The folio's pure core — no DOM, driven by a clock the caller supplies. */
export class FolioCore {
  private readonly leaves = new Map<string, FolioLeafSpec>();
  private readonly books = new Map<string, Book>();
  /** leaf id → book key while bound. */
  private readonly bookOf = new Map<string, string>();
  private serial = 0;
  /** Owner → selection group → last chosen leaf. Independent of live books. */
  private readonly selections = new Map<string, Map<string, string>>();
  /** Suites by anchor leaf id. */
  private readonly suites = new Map<string, FolioSuiteSpec[]>();
  /** member id → the anchor whose summons opened it (while it stays open). */
  private readonly summonedBy = new Map<string, string>();
  /** anchor id → members the player dismissed while that anchor stands. */
  private readonly dismissed = new Map<string, Set<string>>();
  /** The anchor whose summons is in flight — its members adopt quiet. */
  private summoning: string | null = null;
  private rev = 0;

  constructor(private readonly clock: () => number, private readonly cfg: FolioTuning = FOLIO_CFG) {}

  get revision(): number { return this.rev; }

  enroll(spec: FolioLeafSpec): void {
    if (this.leaves.has(spec.id)) throw new Error(`folio: leaf '${spec.id}' enrolled twice`);
    // THE PRIMACY LAW's ladder is a registry: a kind names a row, never a guess.
    if (spec.kind !== undefined && !(spec.kind in this.cfg.primacy)) {
      throw new Error(`folio: leaf '${spec.id}' wears a kind '${spec.kind}' the primacy ladder does not name`);
    }
    this.leaves.set(spec.id, spec);
  }

  /** Enroll a suite: every id must already be an enrolled leaf. */
  enrollSuite(spec: FolioSuiteSpec): void {
    for (const id of [spec.anchor, ...spec.members.map(m => m.id)]) {
      if (!this.leaves.has(id)) throw new Error(`folio: suite names an unenrolled leaf '${id}'`);
    }
    const list = this.suites.get(spec.anchor) ?? [];
    list.push(spec);
    this.suites.set(spec.anchor, list);
  }

  /** Was this leaf opened by an anchor's summons (and still stands so)? */
  isSummoned(id: string): boolean { return this.summonedBy.has(id); }

  hasBooks(): boolean { return this.books.size > 0; }

  leaf(id: string): FolioLeafSpec | null { return this.leaves.get(id) ?? null; }
  leafIds(): string[] { return [...this.leaves.keys()]; }
  /** The book key a leaf is bound into, or null. */
  bookKeyOf(id: string): string | null { return this.bookOf.get(id) ?? null; }

  /** Bind an OPEN leaf: call at the end of its show path (after it is
   *  displayed, so its rect measures). `ask` is THE CALL'S WORD for THIS
   *  arrival — 'front' from a press, a key or a handle (an explicit ask is
   *  absolute), 'behind' to land quiet; absent, the laws decide off the
   *  spec (THE PRIMACY LAW across kinds, the standing laws among equals).
   *  Returns what happened. */
  adopt(id: string, ask?: FolioArrive): FolioArrival {
    const leaf = this.leaves.get(id);
    if (!leaf || !leaf.isOpen() || this.bookOf.has(id)) return 'noop';
    if (ask === 'front' && this.summoning === null) this.rememberSelection(leaf);
    const now = this.clock();
    const owner = leaf.owner();
    const bay = leaf.bay();
    const book = this.findBook(leaf, owner, bay);
    if (!book) {
      const fresh: Book = {
        key: `${owner}:${bay}#${++this.serial}`, owner, bay,
        order: [id], front: id, history: [], boundAt: new Map([[id, now]]), fresh: new Set(), touchedAt: now,
      };
      this.books.set(fresh.key, fresh);
      this.bookOf.set(id, fresh.key);
      this.rev++;
      leaf.present(true);
      this.summonFor(id);
      return 'solo';
    }
    book.order.push(id);
    this.bookOf.set(id, book.key);
    book.boundAt.set(id, now);
    this.rev++;
    // THE SUMMONS ARRIVE QUIET (data/suites.ts): a member opened by its
    // anchor lands behind and never fresh — expected, not offered — and no
    // law brings it forward on arrival.
    if (this.summoning !== null) {
      this.summonedBy.set(id, this.summoning);
      leaf.present(false);
      return 'behind';
    }
    const front = this.leaves.get(book.front)!;
    if (this.takesFront(leaf, front, book, now, ask)) { this.setFront(book, id); this.summonFor(id); return 'front'; }
    book.fresh.add(id);
    leaf.present(false);
    return 'behind';
  }

  /** Bring a bound leaf to the front of its book. */
  front(id: string): boolean {
    const key = this.bookOf.get(id);
    if (!key) return false;
    const book = this.books.get(key)!;
    this.rememberSelection(this.leaves.get(id)!);
    if (book.front !== id) this.setFront(book, id);
    else book.touchedAt = this.clock();
    this.summonFor(id);
    return true;
  }

  /** THE SELF-HEAL: once per frame, bind every open-but-unbound leaf and drop
   *  every bound-but-closed one — whatever path opened or closed it. */
  sync(): void {
    for (const [id, leaf] of this.leaves) {
      const open = leaf.isOpen();
      const bound = this.bookOf.has(id);
      if (open && !bound) this.adopt(id);
      else if (!open && bound) this.drop(id);
    }
    if (!this.cfg.departureCloses || this.bookOf.size === 0) return;
    // THE DEPARTURE LAW: a bound leaf the player can no longer reach closes
    // through its own close path — the tab goes down where the work would
    // be refused — and the book promotes as for any close. The close only
    // ASKS: a leaf whose close leaves it open stays bound and is asked again
    // next sync. An anchor's departure takes its summoned members through
    // drop's cascade, so the snapshot is re-checked per id.
    let departing: string[] | null = null;
    for (const id of this.bookOf.keys()) {
      const leaf = this.leaves.get(id)!;
      if (!this.reachOf(leaf)) {
        departing ??= [];
        departing.push(id);
      }
    }
    if (departing) {
      for (let i = 0; i < departing.length; i++) {
        const id = departing[i];
        if (!this.bookOf.has(id)) continue;
        const leaf = this.leaves.get(id)!;
        if (this.reachOf(leaf)) continue;
        leaf.close();
        if (!leaf.isOpen()) this.drop(id);
      }
    }
  }

  /** Close the FRONT leaf of the most recently touched book whose front
   *  satisfies `pred` (any book when absent), through the leaf's own close.
   *  True when a leaf was closed. */
  closeFront(pred?: (leaf: FolioLeafSpec) => boolean): boolean {
    const book = this.pickBook(pred, 1);
    if (!book) return false;
    const leaf = this.leaves.get(book.front)!;
    leaf.close();
    if (!leaf.isOpen()) this.drop(leaf.id);
    return true;
  }

  /** Close every leaf of a book through its own close path. Returns how many closed. */
  closeAll(bookKey: string): number {
    const book = this.books.get(bookKey);
    if (!book) return 0;
    const before = book.order.length;
    for (const id of [...book.order]) {
      const leaf = this.leaves.get(id)!;
      leaf.close(); // an anchor's close may already have taken its summoned members
      if (!leaf.isOpen() && this.bookOf.has(id)) this.drop(id);
    }
    return before - (this.books.get(bookKey)?.order.length ?? 0);
  }

  /** Walk the tab order of the most recently touched multi-leaf book whose
   *  front satisfies `pred`; wraps. Returns the new front id, or null. */
  cycle(dir: 1 | -1, pred?: (leaf: FolioLeafSpec) => boolean): string | null {
    const book = this.pickBook(pred, this.cfg.strip.minLeaves);
    if (!book) return null;
    const i = book.order.indexOf(book.front);
    const next = book.order[(i + dir + book.order.length) % book.order.length]!;
    this.rememberSelection(this.leaves.get(next)!);
    this.setFront(book, next);
    return next;
  }

  /** Does any book (whose front satisfies `pred`) hold at least `minLeaves`? */
  anyBook(minLeaves = this.cfg.strip.minLeaves, pred?: (leaf: FolioLeafSpec) => boolean): boolean {
    return this.pickBook(pred, minLeaves) !== null;
  }

  views(): FolioBookView[] {
    return [...this.books.values()].map(b => ({
      key: b.key, owner: b.owner, bay: b.bay, front: b.front,
      tabs: b.order.map(id => ({
        id, title: this.leaves.get(id)!.title(), front: id === b.front, fresh: b.fresh.has(id),
      })),
    }));
  }

  /** The view of the book holding `id`, or null. */
  bookFor(id: string): FolioBookView | null {
    const key = this.bookOf.get(id);
    return key ? this.views().find(v => v.key === key) ?? null : null;
  }

  // --- internals ------------------------------------------------------------

  private findBook(leaf: FolioLeafSpec, owner: string, bay: FolioBay): Book | null {
    if (leaf.binding === 'active') {
      let active: Book | null = null;
      for (const b of this.books.values()) {
        if (b.owner !== owner || this.companionsIn(b, leaf) || !this.leaves.get(b.front)?.isOpen()) continue;
        if (!active || b.touchedAt >= active.touchedAt) active = b;
      }
      if (active) return active;
    }
    // THE BAY LAW: the standing book of this owner + bay.
    for (const b of this.books.values()) {
      if (b.owner !== owner || b.bay !== bay || this.companionsIn(b, leaf)) continue;
      return b;
    }
    // THE MEASURED LAW: any book of this owner whose FRONT is drawn where this leaf is drawn.
    const mine = leaf.rect?.();
    if (!mine) return null;
    for (const b of this.books.values()) {
      if (b.owner !== owner || this.companionsIn(b, leaf)) continue;
      const fr = this.leaves.get(b.front)?.rect?.();
      if (fr && rectOverlapFrac(mine, fr) >= this.cfg.overlapFrac) return b;
    }
    return null;
  }

  private companionsIn(book: Book, leaf: FolioLeafSpec): boolean {
    return book.order.some(id => this.leaves.get(id)?.group !== leaf.group
      || leaf.companions?.includes(id) || this.leaves.get(id)?.companions?.includes(leaf.id));
  }

  /** Does a newcomer take the front? THE CALL'S WORD first (an explicit ask
   *  is absolute), then a quiet arrival, then THE PRIMACY LAW across kinds and — among equals —
   *  THE FRONT ARRIVAL, THE STANDING LAW and THE NEARER LAW. */
  private takesFront(leaf: FolioLeafSpec, front: FolioLeafSpec, book: Book, now: number, ask: FolioArrive | undefined): boolean {
    if (ask !== undefined) return ask === 'front';
    if (leaf.arrive === 'behind') return false;
    const mine = this.primacyOf(leaf), theirs = this.primacyOf(front);
    if (mine !== theirs) return mine > theirs;
    if (leaf.selectionGroup !== undefined && leaf.selectionGroup === front.selectionGroup) {
      const selected = this.selections.get(leaf.owner())?.get(leaf.selectionGroup);
      if (selected === leaf.id) return true;
      if (selected === front.id) return false;
    }
    return leaf.arrive === 'front' || !this.engagedOf(front) || this.nearerOnArrival(book, leaf, front, now);
  }

  private rememberSelection(leaf: FolioLeafSpec): void {
    // Dropping several hidden drawers can briefly promote another hidden
    // leaf. That bookkeeping must not overwrite the player's last choice.
    if (leaf.selectionGroup === undefined || !leaf.isOpen()) return;
    const owner = leaf.owner();
    let selected = this.selections.get(owner);
    if (!selected) this.selections.set(owner, selected = new Map());
    selected.set(leaf.selectionGroup, leaf.id);
  }

  /** A leaf's rung on THE PRIMACY LAW's ladder (an unnamed kind is a page). */
  primacyOf(leaf: FolioLeafSpec): number {
    return this.cfg.primacy[leaf.kind ?? 'page'] ?? 0;
  }

  /** THE STANDING LAW's read: absent = assumed engaged. */
  private engagedOf(leaf: FolioLeafSpec): boolean {
    return leaf.engaged?.() ?? true;
  }

  /** THE DEPARTURE LAW's read: the leaf's own reach law, else — THE
   *  SUMMONS' REACH — a summoned member reaches while its anchor does (the
   *  summons is the anchor's offer), else the engaged read. */
  private reachOf(leaf: FolioLeafSpec): boolean {
    if (leaf.reach) return leaf.reach();
    const anchor = this.summonedBy.get(leaf.id);
    if (anchor !== undefined) {
      const a = this.leaves.get(anchor);
      if (a) return this.reachOf(a);
    }
    return this.engagedOf(leaf);
  }

  private nearerOnArrival(book: Book, leaf: FolioLeafSpec, front: FolioLeafSpec, now: number): boolean {
    const frontAt = book.boundAt.get(front.id);
    if (frontAt === undefined || now - frontAt > this.cfg.arrivalSec) return false;
    const mine = leaf.range?.() ?? null, theirs = front.range?.() ?? null;
    return mine !== null && theirs !== null && mine < theirs;
  }

  private setFront(book: Book, id: string): void {
    const prev = book.front;
    if (prev !== id && book.order.includes(prev)) {
      book.history.push(prev);
      this.leaves.get(prev)?.present(false);
    }
    book.front = id;
    book.fresh.delete(id);
    book.touchedAt = this.clock();
    this.rev++;
    const leaf = this.leaves.get(id)!;
    leaf.present(true);
    leaf.refresh?.();
  }

  /** THE SUMMONS: open every member of this anchor's suites that stands
   *  here, is not open, and was not dismissed while this anchor stood. Each
   *  opens through its own show path (which adopts — quiet, behind); a show
   *  path that forgot adopt() is bound here all the same. */
  private summonFor(anchor: string): void {
    const suites = this.suites.get(anchor);
    if (!suites || this.summoning !== null) return;
    const dismissed = this.dismissed.get(anchor);
    for (const s of suites) {
      for (const m of s.members) {
        const leaf = this.leaves.get(m.id);
        if (!leaf || leaf.isOpen() || dismissed?.has(m.id) || !m.stands()) continue;
        this.summoning = anchor;
        try {
          m.open();
          if (leaf.isOpen() && !this.bookOf.has(m.id)) this.adopt(m.id);
        } finally {
          this.summoning = null;
        }
        if (leaf.isOpen()) this.summonedBy.set(m.id, anchor);
      }
    }
  }

  private drop(id: string): void {
    const key = this.bookOf.get(id);
    if (!key) return;
    // THE ANCHOR'S CLOSE (data/suites.ts): the members this leaf summoned
    // leave with it, each through its own close path, before its own book
    // bookkeeping runs — the promotion never lands on a tab about to go.
    for (const [m, by] of [...this.summonedBy]) {
      if (by !== id) continue;
      this.summonedBy.delete(m);
      const member = this.leaves.get(m);
      if (member?.isOpen()) { member.close(); if (!member.isOpen()) this.drop(m); }
    }
    this.dismissed.delete(id);
    // A summoned member closed on its own stays DISMISSED while its anchor stands.
    const anchor = this.summonedBy.get(id);
    if (anchor !== undefined) {
      this.summonedBy.delete(id);
      if (this.leaves.get(anchor)?.isOpen()) {
        let d = this.dismissed.get(anchor);
        if (!d) this.dismissed.set(anchor, d = new Set());
        d.add(id);
      }
    }
    const book = this.books.get(key)!;
    this.bookOf.delete(id);
    this.rev++;
    book.order = book.order.filter(x => x !== id);
    book.history = book.history.filter(x => x !== id);
    book.fresh.delete(id);
    book.boundAt.delete(id);
    // Stand alone again: only the leaf's own hidden bookkeeping governs it now.
    this.leaves.get(id)?.present(true);
    if (book.order.length === 0) { this.books.delete(key); return; }
    if (book.front === id) {
      let next: string | undefined;
      while (book.history.length && !next) {
        const h = book.history.pop()!;
        if (book.order.includes(h)) next = h;
      }
      book.front = next ?? book.order[0]!;
      const leaf = this.leaves.get(book.front)!;
      this.rememberSelection(leaf);
      book.fresh.delete(book.front);
      book.touchedAt = this.clock();
      leaf.present(true);
      leaf.refresh?.();
    }
  }

  private pickBook(pred: ((leaf: FolioLeafSpec) => boolean) | undefined, minLeaves: number): Book | null {
    let best: Book | null = null;
    for (const b of this.books.values()) {
      if (b.order.length < minLeaves) continue;
      if (pred && !pred(this.leaves.get(b.front)!)) continue;
      if (!best || b.touchedAt > best.touchedAt) best = b;
    }
    return best;
  }
}

// --- THE THUMB INDEX (DOM) ---------------------------------------------------

const esc = (s: string): string =>
  s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

interface StripSeatState {
  w: number;
  h: number;
  left: number;
  rawTop: number;
  top: number;
  s: number;
  dirtyH: boolean;
  ro?: ResizeObserver;
  roRaf?: number;
}

/** The tab strip: one root per multi-leaf book, seated on the front leaf's
 *  measured rect every frame, repainted only when its markup changes. */
export class FolioStrip {
  private readonly roots = new Map<string, HTMLDivElement>();
  private readonly html = new Map<string, string>();
  private readonly seats = new Map<string, StripSeatState>();
  private lastCoreRev = -1;
  private lastLayoutKey = '';

  constructor(
    private readonly core: FolioCore,
    private readonly cfg: FolioTuning = FOLIO_CFG,
    private readonly layoutKey?: () => string,
  ) {}

  invalidate(): void {
    this.lastCoreRev = -1;
    this.lastLayoutKey = '';
  }

  /** Once per frame, after core.sync(). */
  update(): void {
    if (!this.core.hasBooks() && this.roots.size === 0) return;
    if (this.layoutKey) {
      const nextRev = this.core.revision;
      const nextKey = this.layoutKey();
      let anyDirty = false;
      for (const st of this.seats.values()) {
        if (st.dirtyH || st.h <= 0) { anyDirty = true; break; }
      }
      if (!anyDirty && nextRev === this.lastCoreRev && nextKey === this.lastLayoutKey) return;
      this.lastCoreRev = nextRev;
      this.lastLayoutKey = nextKey;
    }
    const seen = new Set<string>();
    for (const v of this.core.views()) {
      if (v.tabs.length < this.cfg.strip.minLeaves) continue;
      const rect = this.core.leaf(v.front)?.rect?.();
      if (!rect) continue; // the front is not drawn this frame — nothing to seat on
      seen.add(v.key);
      let root = this.roots.get(v.key);
      if (!root) { root = this.mount(v.key); this.roots.set(v.key, root); }
      const repainted = this.paint(root, v);
      this.seat(v.key, root, rect, repainted);
    }
    for (const [key, root] of this.roots) {
      if (seen.has(key)) continue;
      const oldSeat = this.seats.get(key);
      if (oldSeat?.roRaf) cancelAnimationFrame(oldSeat.roRaf);
      oldSeat?.ro?.disconnect();
      this.seats.delete(key);
      root.remove();
      this.roots.delete(key);
      this.html.delete(key);
    }
  }

  private mount(key: string): HTMLDivElement {
    const root = document.createElement('div');
    root.className = FOLIO_STRIP_CLASS;
    root.dataset.folioBook = key;
    root.setAttribute('role', 'tablist');
    // ONE delegated click per strip — a repaint never loses the wire.
    root.addEventListener('click', (e) => {
      const t = e.target instanceof Element ? e.target : null;
      const tab = t?.closest<HTMLElement>('[data-folio-tab]');
      if (tab?.dataset.folioTab) { this.core.front(tab.dataset.folioTab); this.update(); return; }
      if (t?.closest('[data-folio-close]')) { this.core.closeAll(key); this.update(); }
    });
    document.body.appendChild(root);
    const st: StripSeatState = { w: -1, h: 0, left: NaN, rawTop: NaN, top: NaN, s: -1, dirtyH: true };
    if (typeof ResizeObserver !== 'undefined') {
      st.ro = new ResizeObserver((entries) => {
        const cur = this.seats.get(key);
        if (!cur || !root.isConnected) return;
        const box = entries[entries.length - 1]?.borderBoxSize?.[0];
        const approxH = box ? Math.round(box.blockSize) : 0;
        if (approxH > 0 && approxH === cur.h && !cur.dirtyH) return;
        cur.dirtyH = true;
        if (!cur.roRaf) {
          cur.roRaf = requestAnimationFrame(() => {
            cur.roRaf = 0;
            if (!root.isConnected || this.seats.get(key) !== cur) return;
            const nh = root.offsetHeight;
            if (nh > 0 && nh !== cur.h) {
              cur.h = nh;
              cur.dirtyH = false;
              if (Number.isFinite(cur.rawTop) && cur.s > 0) {
                const nextTop = Math.round(Math.max(0, cur.rawTop - nh * cur.s + this.cfg.strip.seamPx));
                if (nextTop !== cur.top) {
                  cur.top = nextTop;
                  root.style.top = `${nextTop}px`;
                }
              }
            }
          });
        }
      });
      st.ro.observe(root);
    }
    this.seats.set(key, st);
    return root;
  }

  private paint(root: HTMLDivElement, v: FolioBookView): boolean {
    const tabs = v.tabs.map(t =>
      `<button type="button" role="tab" class="folio-tab${t.front ? ' now' : ''}${t.fresh ? ' fresh' : ''}"`
      + ` data-folio-tab="${esc(t.id)}" aria-selected="${t.front}" data-ui-hint="${esc(t.title)}">${esc(t.title)}</button>`).join('');
    const x = this.cfg.strip.closeAll
      ? '<button type="button" class="folio-x" data-folio-close data-ui-hint="Close all" aria-label="Close all">✕</button>' : '';
    const html = tabs + x;
    if (this.html.get(v.key) === html) return false;
    this.html.set(v.key, html);
    root.innerHTML = html;
    return true;
  }

  /** Seat the strip on the rect: the sheet scales it from its top-left (the
   *  'scale' UI-scale mode), so layout width is rect.width ÷ scale and the
   *  drawn height is offsetHeight × scale. Memoized so steady frames perform
   *  zero DOM reads or writes. */
  private seat(key: string, root: HTMLDivElement, rect: FolioRect, repainted: boolean): void {
    const s = uiScaleNow() || 1;
    const w = Math.max(0, Math.round(rect.width / s));
    const left = Math.round(rect.left);
    const rawTop = Math.round(rect.top);
    const st = this.seats.get(key)!;
    if (!repainted && !st.dirtyH && st.h > 0 && st.w === w && st.left === left && st.rawTop === rawTop && st.s === s) return;
    if (repainted || st.dirtyH || st.h <= 0 || st.w !== w) {
      if (st.w !== w) {
        st.w = w;
        root.style.width = `${w}px`;
      }
      st.h = root.offsetHeight;
      st.dirtyH = false;
    }
    const top = Math.round(Math.max(0, rawTop - st.h * s + this.cfg.strip.seamPx));
    if (left !== st.left) root.style.left = `${left}px`;
    if (top !== st.top) root.style.top = `${top}px`;
    st.left = left;
    st.rawTop = rawTop;
    st.top = top;
    st.s = s;
  }
}

const STYLE_ID = 'ui-folio';

/** Build (or rebuild — idempotent, HMR-safe) the folio's one stylesheet: the
 *  shelved class and the thumb index's look. Call once at boot. */
export function installFolioStyles(cfg: FolioTuning = FOLIO_CFG): void {
  document.getElementById(STYLE_ID)?.remove();
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = `
.${FOLIO_SHELVED_CLASS} { display: none !important; }
.${FOLIO_STRIP_CLASS} {
  position: fixed; z-index: ${Z_LADDER.folio}; display: flex; align-items: flex-end; gap: 3px;
  padding: 0 8px; box-sizing: border-box; pointer-events: auto; font-size: 12px;
  container: folio-tabs / inline-size;
}
.${FOLIO_STRIP_CLASS} .folio-tab {
  position: relative; flex: 0 1 auto; min-width: 0; max-width: 170px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  padding: 4px 12px 5px; margin: 0; background: #16161f; color: var(--text-dim, #9a96b0);
  border: 1px solid var(--panel-border, #3a3a55); border-bottom: none; border-radius: 6px 6px 0 0;
  font: inherit; line-height: 1.2; cursor: var(--cursor-point, pointer);
}
@container folio-tabs (max-width: 380px) {
  .${FOLIO_STRIP_CLASS} { padding: 0 4px; gap: 2px; }
  .${FOLIO_STRIP_CLASS} .folio-tab { padding: 4px 6px 5px; font-size: 11px; }
  .${FOLIO_STRIP_CLASS} .folio-x { padding: 3px 6px 4px; }
}
.${FOLIO_STRIP_CLASS} .folio-tab:hover { color: #fff; border-color: #6a6690; }
.${FOLIO_STRIP_CLASS} .folio-tab.now {
  background: var(--panel-bg, #1e1e2a); color: var(--gold, #c8a84b); border-color: var(--gold, #c8a84b);
  padding-bottom: 7px; margin-bottom: -1px;
}
.${FOLIO_STRIP_CLASS} .folio-tab.fresh { color: #e8d49a; border-color: rgba(200,168,75,0.65); }
.${FOLIO_STRIP_CLASS} .folio-tab.fresh::after {
  content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  background: linear-gradient(180deg, rgba(232,212,154,0.24), rgba(200,168,75,0.06));
  box-shadow: inset 0 1px 8px rgba(232,212,154,0.5);
  will-change: opacity; animation: folio-fresh 0.9s ease-in-out ${cfg.strip.freshPulses} alternate;
}
@keyframes folio-fresh {
  from { opacity: 0.15; }
  to   { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .${FOLIO_STRIP_CLASS} .folio-tab.fresh::after { animation: none; opacity: 0.55; }
}
.${FOLIO_STRIP_CLASS} .folio-x {
  margin-left: auto; padding: 3px 8px 4px; background: transparent; color: var(--text-dim, #9a96b0);
  border: 1px solid var(--panel-border, #3a3a55); border-bottom: none; border-radius: 6px 6px 0 0;
  font: inherit; line-height: 1.2; cursor: var(--cursor-point, pointer);
}
.${FOLIO_STRIP_CLASS} .folio-x:hover { color: #fff; border-color: var(--gold, #c8a84b); }`;
  document.head.appendChild(el);
}

/** Tab / Shift+Tab walk the hero's open book while one stands (the keyboard
 *  twin of clicking a tab). The default focus walk is suppressed ONLY then —
 *  with no book up, Tab is whatever it always was. */
export function bindFolioKeys(core: FolioCore, hero: (leaf: FolioLeafSpec) => boolean, after: () => void): void {
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !core.anyBook(undefined, hero)) return;
    e.preventDefault();
    core.cycle(e.shiftKey ? -1 : 1, hero);
    after();
  });
}
