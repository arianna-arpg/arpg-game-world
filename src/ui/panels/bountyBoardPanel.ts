import { memoryWisp } from '../../render/vis/recallArt';
import type { ItemInstance } from '../../engine/items';
import { MEMORY_KINDS, memoryKindOf } from '../../engine/memories';
import { itemFaceHtml } from '../../render/itemIcons';
import { iconSvg } from '../icons';
import { ESSENCES } from '../../data/essences';
import { uiScaleNow } from '../uiScale';
import { FOLIO_SHELVED_CLASS } from '../folio';
import type { World } from '../../engine/world';
import { QUEST_CATEGORY_CAPS } from '../../quests/types';
import { elementCssScale, esc } from '../dom';
import { fmtRestock } from '../../data/vendors';
import { BOUNTY_BOARD_CFG, bountyKindLabel } from '../../data/bountyboard';
import { gemTileColorOf, gemTileFaceHtml } from './sharedFormatters';
import { storageKey } from '../../buildProfile';
import type { UI } from '../panels';

// ------------------------------------------------------- the bounty board

/** Open THE BOUNTY BOARD's postings panel (the board's dwell asked —
 *  docs/design/bounty-board.md M0). Couch-routed like every station. */
export function showBounties(this: UI, seatId?: string, boardId?: string): void {
  const world = this.getWorld(), seat = this.couchSeatFor(seatId);
  const board = boardId ?? world.bountyDwellBoardId;
  // A dwell queued before a pause or a zone change must not open a remote board.
  if (!world.nearBountyBoard(seat, board)) return;
  if (this.bountiesOpen && (this.panelSeat(this.bountyMenu).id !== seat.id || this.bountyBoardId !== board)) {
    this.closeBounties();
    this.folio.sync(); // release the old owner's book before rebinding
  }
  // Join the active book quietly, including drawers docked beside inventory.
  this.ownPanel(this.bountyMenu, seat);
  this.bountiesOpen = true;
  this.bountyBoardId = board;
  this.bountyPendingTake = null; // a fresh open owes no earlier reach
  this.bountyMenu.classList.remove('hidden');
  this.refreshBounties();
  // The live ticker: countdown in place; full repaint when the slate or a
  // hand's state turns (the vendor counter's ticker idiom).
  if (this.bountyTicker === null) {
    this.bountyTicker = window.setInterval(() => {
      if (!this.bountiesOpen || this.bountyGestureActive || this.bountyMenu.classList.contains(FOLIO_SHELVED_CLASS) || document.hidden) return;
      const v = this.getWorld().bountyBoardView(this.bountyBoardId);
      const fp = bountyViewFingerprint.call(this, v); // bounty approach locks and reward/level copy can change without new ids
      if (fp !== this.bountyFingerprint) { this.refreshBounties(); return; }
      const el = this.bountyMenu.querySelector<HTMLElement>('[data-bounty-countdown]');
      if (el) el.textContent = fmtRestock(v.countdown);
    }, 500);
  }
  this.folio.adopt('bounties');
  // A dwell can turn work in before its counter is visible.
  const cue = world.lastSlate?.get(seat);
  if (cue?.receipt && cue.receipt === world.bountyReceipt && cue.boardId === board && world.time - cue.receipt.at < 2) {
    this.slateMotion.show(cue, this.bountyMenu, null, () =>
      this.bountiesOpen && this.bountyBoardId === board && this.folioDrawn(this.bountyMenu)
      && this.getWorld() === world && this.panelSeat(this.bountyMenu) === seat
      && world.bountyReceipt === cue.receipt && world.lastSlate.get(seat) === cue);
  }
}

function bountyViewFingerprint(this: UI, v: ReturnType<World['bountyBoardView']>): string {
  const r = v.receipt ? {
    at: v.receipt.at, boardId: v.receipt.boardId, title: v.receipt.title, failed: v.receipt.failed,
    passivePoints: v.receipt.passivePoints, xp: v.receipt.xp, essence: v.receipt.essence,
    items: v.receipt.items.map(i => [i.uid, i.delivery]),
  } : null;
  const rw = v.rewards.map(x => [x.uid, x.group?.id ?? '', x.group?.remaining ?? 0]);
  return JSON.stringify([v.offers, v.hands, rw, r]);
}

export function closeBounties(this: UI): void {
  this.slateMotion.stop();
  this.bountySession++;
  this.bountiesOpen = false;
  this.bountyPendingTake = null;
  this.bountyGestureActive = false;
  if (this.bountyResizeRaf) {
    cancelAnimationFrame(this.bountyResizeRaf);
    this.bountyResizeRaf = 0;
  }
  flushBountyPoses.call(this);
  if (this.bountyBoardResizeObs) {
    this.bountyBoardResizeObs.disconnect();
    this.bountyBoardResizeObs = null;
  }
  this.bountyMenu.classList.add('hidden');
  if (this.bountyTicker !== null) { window.clearInterval(this.bountyTicker); this.bountyTicker = null; }
}

/** Keep pinned note z-indices strictly inside [1040, 2180) so they never
 *  exceed lifted notes (2400), ripping notes (2600), or .bounty-tear-zone (3000). */
function nextPinnedBountyZ(this: UI): number {
  if (this.bountyPinnedZ >= 2180) {
    const pinned = [...this.bountyNotePoses.values()]
      .filter(p => p.z >= 1000)
      .sort((a, b) => a.z - b.z);
    let rank = 1040;
    for (let i = 0; i < pinned.length; i++) {
      pinned[i].z = ++rank;
    }
    this.bountyPinnedZ = rank;
    this.bountyPosesDirty = true;
  }
  return ++this.bountyPinnedZ;
}

function ensureBountyPosesLoaded(this: UI): void {
  if (this.bountyPosesLoaded) return;
  this.bountyPosesLoaded = true;
  try {
    const raw = window.localStorage?.getItem(storageKey('hollow_wake_bounty_poses_v1'));
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, { nx: number; ny: number; rot: number; z: number }>;
    if (!parsed || typeof parsed !== 'object') return;
    for (const [k, v] of Object.entries(parsed)) {
      if (v && Number.isFinite(v.nx) && Number.isFinite(v.ny) && Number.isFinite(v.rot) && Number.isFinite(v.z)) {
        const clampedZ = v.z >= 1000
          ? Math.min(2179, Math.floor(v.z))
          : Math.max(40, Math.min(979, Math.floor(v.z)));
        this.bountyNotePoses.set(k, {
          nx: Math.max(0, Math.min(1, v.nx)),
          ny: Math.max(0, Math.min(1, v.ny)),
          rot: Math.max(-25, Math.min(25, v.rot)),
          z: clampedZ,
        });
        if (clampedZ >= 1000) this.bountyPinnedZ = Math.max(this.bountyPinnedZ, clampedZ + 1);
        else this.bountyUnpinnedZ = Math.max(this.bountyUnpinnedZ, clampedZ + 1);
      }
    }
  } catch { /* ignore storage quota or private mode */ }
}

function flushBountyPoses(this: UI): void {
  if (this.bountyPersistTimer) {
    window.clearTimeout(this.bountyPersistTimer);
    this.bountyPersistTimer = 0;
  }
  if (!this.bountyPosesDirty) return;
  this.bountyPosesDirty = false;
  try {
    const entries = [...this.bountyNotePoses.entries()].slice(-64);
    if (this.bountyNotePoses.size > 64) {
      this.bountyNotePoses = new Map(entries);
    }
    window.localStorage?.setItem(storageKey('hollow_wake_bounty_poses_v1'), JSON.stringify(Object.fromEntries(entries)));
  } catch { /* ignore storage errors */ }
}

function persistBountyPoses(this: UI, debounced = false): void {
  this.bountyPosesDirty = true;
  if (!debounced) {
    flushBountyPoses.call(this);
    return;
  }
  if (this.bountyPersistTimer) return;
  this.bountyPersistTimer = window.setTimeout(() => {
    this.bountyPersistTimer = 0;
    flushBountyPoses.call(this);
  }, 200);
}

function hashBountyPoseSeed(this: UI, str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function ensureOfferPose(this: UI, boardId: string,
    offer: ReturnType<World['bountyBoardView']>['offers'][number],
    idx: number,
    pinnedPoses: readonly { nx: number; ny: number }[],
    existingUnpinned: readonly { nx: number; ny: number }[]): { nx: number; ny: number; rot: number; z: number } {
  ensureBountyPosesLoaded.call(this);
  const key = `${boardId}:${offer.id}`;
  const existing = this.bountyNotePoses.get(key);
  if (existing) {
    if (offer.locked && existing.z < 1000) {
      existing.z = nextPinnedBountyZ.call(this);
      this.bountyPosesDirty = true;
    } else if (!offer.locked && existing.z >= 1000) {
      existing.z = ++this.bountyUnpinnedZ;
      if (this.bountyUnpinnedZ >= 980) this.bountyUnpinnedZ = 100;
      this.bountyPosesDirty = true;
    }
    return existing;
  }

  // Seeded pseudo-random stream per posting id for organic, haphazard scatter.
  let s = hashBountyPoseSeed.call(this, `${this.getWorld().manifest.seed}:${key}`);
  const next01 = (): number => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };

  // Loose messy anchor regions across all quadrants so notes cluster and overlap
  // organically across the whole timber board rather than forming a sterile grid.
  const messyAnchors: readonly [number, number][] = [
    [0.05, 0.07],
    [0.93, 0.11],
    [0.45, 0.30],
    [0.12, 0.86],
    [0.90, 0.82],
    [0.58, 0.64],
    [0.25, 0.48],
  ];
  const [baseX, baseY] = messyAnchors[(idx + (s % 2)) % messyAnchors.length];
  let bestNx = Math.max(0.02, Math.min(0.98, baseX + (next01() - 0.5) * 0.22));
  let bestNy = Math.max(0.02, Math.min(0.98, baseY + (next01() - 0.5) * 0.24));

  if (pinnedPoses.length > 0 && !offer.locked) {
    // Sample candidate positions so newly arriving postings settle into open space
    // away from tacked postings while also spreading across distinct quadrants.
    let bestScore = -Infinity;
    for (let c = 0; c < 12; c++) {
      const cx = c === 0 ? bestNx : 0.03 + next01() * 0.94;
      const cy = c === 0 ? bestNy : 0.03 + next01() * 0.94;
      let minPinDist = Infinity;
      for (const p of pinnedPoses) {
        const dx = cx - p.nx, dy = cy - p.ny;
        minPinDist = Math.min(minPinDist, Math.hypot(dx * 1.1, dy));
      }
      let crowdPenalty = 0;
      for (const u of existingUnpinned) {
        const d = Math.hypot(cx - u.nx, cy - u.ny);
        if (d < 0.42) crowdPenalty += (0.42 - d) * 1.15;
      }
      const score = Math.min(0.62, minPinDist) - crowdPenalty;
      if (score > bestScore) {
        bestScore = score;
        bestNx = cx;
        bestNy = cy;
      }
    }
  }

  // ~62% of postings land noticeably ajar (±3.2°..±8.8°), ~38% land nearly straight (±0.4°..±2.4°).
  const crooked = next01() < 0.62;
  const mag = crooked ? 3.2 + next01() * 5.6 : 0.4 + next01() * 2.0;
  const sign = next01() < 0.5 ? -1 : 1;
  const rot = Math.round(mag * sign * 10) / 10;
  let z: number;
  if (offer.locked) {
    z = nextPinnedBountyZ.call(this);
  } else {
    z = ++this.bountyUnpinnedZ;
    if (this.bountyUnpinnedZ >= 980) this.bountyUnpinnedZ = 100;
  }
  const pose = { nx: bestNx, ny: bestNy, rot, z };
  this.bountyNotePoses.set(key, pose);
  this.bountyPosesDirty = true;
  return pose;
}

function positionBountyScrap(this: UI, scrap: HTMLElement, bw: number, bh: number): void {
  const padX = 10, padY = 8;
  const nx = Number(scrap.dataset.nx ?? 0.5);
  const ny = Number(scrap.dataset.ny ?? 0.2);
  const rot = Number(scrap.dataset.rot ?? 0);
  const sx = padX + nx * Math.max(0, bw - 204 - padX * 2) + 80;
  const sy = padY + ny * Math.max(0, bh - 185 - padY * 2) + 2;
  scrap.style.left = `${Math.round(sx)}px`;
  scrap.style.top = `${Math.round(sy)}px`;
  scrap.style.transform = `rotate(${rot}deg)`;
}

function layoutBountyBoardNotes(this: UI): void {
  const board = this.bountyMenu.querySelector<HTMLElement>('.bounty-corkboard');
  if (!board) return;
  // Strict read pass first so writing note/scrap styles never interleaves forced reflows.
  const bw = board.clientWidth || 640;
  const bh = board.clientHeight || 438;
  const padX = 10, padY = 8;
  const scraps = board.querySelectorAll<HTMLElement>('.bounty-torn-scrap');
  const notes = board.querySelectorAll<HTMLElement>('.bounty-note');
  const noteMetrics: {
    note: HTMLElement;
    pose: { nx: number; ny: number; rot: number; z: number };
    nw: number;
    nh: number;
  }[] = [];
  for (let i = 0; i < notes.length; i++) {
    const note = notes[i];
    const id = note.dataset.bountyNoteId;
    if (!id) continue;
    const pose = this.bountyNotePoses.get(`${this.bountyBoardId}:${id}`);
    if (!pose) continue;
    noteMetrics.push({
      note,
      pose,
      nw: note.offsetWidth || 204,
      nh: note.offsetHeight || 184,
    });
  }
  for (let i = 0; i < scraps.length; i++) {
    positionBountyScrap.call(this, scraps[i], bw, bh);
  }
  for (let i = 0; i < noteMetrics.length; i++) {
    const { note, pose, nw, nh } = noteMetrics[i];
    const rangeX = Math.max(0, bw - nw - padX * 2);
    const rangeY = Math.max(0, bh - nh - padY * 2);
    note.style.left = `${Math.round(padX + pose.nx * rangeX)}px`;
    note.style.top = `${Math.round(padY + pose.ny * rangeY)}px`;
    note.style.zIndex = String(pose.z);
    note.style.setProperty('--note-rot', `${pose.rot}deg`);
  }
}

export function refreshBounties(this: UI): void {
  if (!this.bountiesOpen) return;
  const world = this.getWorld();
  const v = world.bountyBoardView(this.bountyBoardId);
  this.bountyFingerprint = bountyViewFingerprint.call(this, v); // bounty live-copy parity with the ticker
  // THE TEAR-OFF (BOUNTY_BOARD_CFG.counter.closeOnAccept): the reached-for
  // posting now rides IN HAND — the writ is off the slate, the board
  // closes, the reader turns for the road. A take the world refused
  // (hand full, a struck card) leaves the board open on the repainted
  // slate; a card that simply vanished (struck) drops the pending mark.
  if (this.bountyPendingTake !== null) {
    const id = this.bountyPendingTake;
    if (v.hands.some(h => h.id === id)) {
      this.bountyPendingTake = null;
      if (BOUNTY_BOARD_CFG.counter.closeOnAccept) { this.closeBounties(); return; }
    } else if (!v.offers.some(o => o.id === id)) {
      this.bountyPendingTake = null;
    }
  }
  const accent = BOUNTY_BOARD_CFG.accent;
  const cap = QUEST_CATEGORY_CAPS.bounty ?? 1;
  const handFull = v.hands.length >= cap;
  // THE BOARD LESSON (docs/design/bounty-first-writ.md §3 — the board
  // speaks for itself, card 4): live reads only, never latches.
  const lessonTake = world.bountyLessonLive();
  const lessonReturn = !lessonTake && v.hands.length > 0
    && (world.ledger.bounties_accepted ?? 0) + (world.account.ledger.bounties_accepted ?? 0) === 1;

  // JUST SETTLED BANNER (the Receipt): confirms what auto-turn-in just paid
  // (Essence / XP granted immediately + note when rolled items posted below).
  let receiptHtml = '';
  if (v.receipt) {
    const r = v.receipt;
    if (r.failed) {
      receiptHtml = `<div class="bounty-receipt is-failed">
        <div class="bounty-payout-head">
          <div>
            <div class="bounty-payout-kicker">Writ Returned</div>
            <div class="bounty-payout-title">${esc(r.title)}</div>
          </div>
          <button class="bounty-payout-dismiss" data-bounty-receipt-dismiss title="Dismiss">×</button>
        </div>
        <div class="desc" style="margin:0">Returned to the board — no reward owed. Fresh postings await below.</div>
      </div>`;
    } else {
      const isHigh = r.items.some(it => it.rarity === 'unique' || it.rarity === 'legendary');
      const isPassive = !isHigh && (r.passivePoints ?? 0) > 0;
      const currencyChips: string[] = [];
      if (r.passivePoints) {
        currencyChips.push(`<span class="bounty-currency-chip is-passive"><span aria-hidden="true">✧</span> +${r.passivePoints} Passive Point${r.passivePoints === 1 ? '' : 's'}</span>`);
      }
      for (const e of r.essence ?? []) {
        const glyph = ESSENCES[e.id]?.glyph ?? '◆';
        currencyChips.push(`<span class="bounty-currency-chip" style="color:${esc(e.color)}"><span aria-hidden="true">${glyph}</span> +${e.count} ${esc(e.label)}</span>`);
      }
      if (r.xp) {
        currencyChips.push(`<span class="bounty-currency-chip" style="color:#9ad4ff"><span aria-hidden="true">✦</span> +${r.xp} XP</span>`);
      }
      receiptHtml = `<div class="bounty-receipt${isHigh ? ' is-high' : isPassive ? ' is-passive' : ''}">
        <div class="bounty-payout-head"${!currencyChips.length && !r.fallbackNote ? ' style="margin-bottom:0"' : ''}>
          <div>
            <div class="bounty-payout-kicker">✦ Bounty Completed</div>
            <div class="bounty-payout-title">${esc(r.title)}</div>
          </div>
          <button class="bounty-payout-dismiss" data-bounty-receipt-dismiss title="Dismiss">×</button>
        </div>
        ${currencyChips.length ? `<div class="bounty-payout-currencies" style="margin-bottom:0">${currencyChips.join('')}</div>` : ''}
        ${r.fallbackNote ? `<div class="bounty-payout-note">${esc(r.fallbackNote)}</div>` : ''}
      </div>`;
    }
  }

  // RITUAL-STYLE CLAIM SHELF: supports both standalone guaranteed rewards and
  // independent nested "Choose K of N" selection groups (single or multi-pick,
  // plus multiple distinct nests on the same bounty).
  let shelfHtml = '';
  if (v.rewards.length) {
    const shelfHigh = v.rewards.some(it => it.rarity === 'unique' || it.rarity === 'legendary');
    const invHidden = this.inventory.classList.contains('hidden');
    const tileFace = (item: ItemInstance | undefined, size: { w: number; h: number }): string => {
      if (!item) return '';
      if (item.mem) {
        const mk = MEMORY_KINDS[memoryKindOf(item) ?? 'rough'];
        return `<span style="width:22px;height:22px;border-radius:4px;background:${mk.color}22;border:1px solid ${mk.color};display:flex;align-items:center;justify-content:center;font-size:11px;color:${mk.color}">${memoryWisp(mk.color,20,mk.facets)}</span>`
          + `<span class="bounty-shelf-swatch-size" style="color:#e8e0f8;border:1px solid ${mk.color}">${item.mem.length}</span>`;
      }
      if (item.gem) return gemTileFaceHtml(item);
      return `${itemFaceHtml(item.baseId)}${size.w > 1 || size.h > 1 ? `<span class="bounty-shelf-swatch-size">${size.w}×${size.h}</span>` : ''}`;
    };
    const renderItemRow = (it: (typeof v.rewards)[number], idx: number, inChoiceNest: boolean): string => {
      const linesHtml = it.summaryLines.length
        ? `<div class="bounty-reward-item-lines">${it.summaryLines.map(esc).join('<br>')}</div>` : '';
      const borderCol = it.item?.mem
        ? MEMORY_KINDS[memoryKindOf(it.item) ?? 'rough'].color
        : it.item?.gem ? gemTileColorOf(it.item) : it.color;
      return `<div class="bounty-shelf-item is-${esc(it.kind)}" data-bounty-reward-uid="${it.uid}" data-drag="bountyReward:${it.uid}" data-tip="item" data-item-uid="${it.uid}" style="--item-col:${esc(borderCol)};animation-delay:${idx * 45}ms">
        <div class="bounty-shelf-swatch" title="${inChoiceNest ? 'Drag to Inventory or click to choose' : 'Drag to Inventory or click to take'}">${tileFace(it.item, it.size)}</div>
        <div class="bounty-shelf-body">
          <div class="bounty-reward-item-name">${esc(it.name)}</div>
          <div class="bounty-reward-item-sub">${esc(it.subtitle)}</div>
          ${linesHtml}
          ${!inChoiceNest ? `<div class="bounty-shelf-source">From: ${esc(it.sourceTitle)}</div>` : ''}
        </div>
        <div class="bounty-shelf-actions">
          <button data-bounty-take="${it.uid}" title="${inChoiceNest ? 'Choose this reward' : 'Take into Inventory'}">${inChoiceNest ? 'Choose' : 'Take'}</button>
          ${!inChoiceNest ? `<button class="bounty-discard-btn" data-bounty-discard="${it.uid}" title="Discard this reward from the board">Discard</button>` : ''}
        </div>
      </div>`;
    };

    // Preserve posting order while grouping items belonging to the same Choice Nest.
    type ShelfBucket =
      | { kind: 'single'; item: (typeof v.rewards)[number] }
      | { kind: 'group'; groupId: string; group: NonNullable<(typeof v.rewards)[number]['group']>; sourceTitle: string; items: (typeof v.rewards)[number][] };
    const buckets: ShelfBucket[] = [];
    const groupById = new Map<string, Extract<ShelfBucket, { kind: 'group' }>>();
    for (const it of v.rewards) {
      if (!it.group) {
        buckets.push({ kind: 'single', item: it });
      } else {
        let b = groupById.get(it.group.id);
        if (!b) {
          b = { kind: 'group', groupId: it.group.id, group: it.group, sourceTitle: it.sourceTitle, items: [] };
          groupById.set(it.group.id, b);
          buckets.push(b);
        }
        b.items.push(it);
      }
    }

    const hasTakeAllEligible = buckets.some(b => b.kind === 'single' || b.items.length <= b.group.remaining);
    let animIdx = 0;
    const entriesHtml = buckets.map(b => {
      if (b.kind === 'single') return renderItemRow(b.item, animIdx++, false);
      const g = b.group;
      const chosen = Math.max(0, g.totalPick - g.remaining);
      const promptLabel = chosen > 0
        ? `Choose ${g.remaining} more`
        : `Choose ${g.remaining} of ${b.items.length}`;
      const pipsHtml = g.totalPick > 1
        ? `<span class="bounty-choice-pips" aria-label="${chosen} of ${g.totalPick} chosen">${'●'.repeat(chosen)}${'○'.repeat(Math.max(0, g.remaining))}</span>`
        : '';
      const nestHigh = b.items.some(it => it.rarity === 'unique' || it.rarity === 'legendary');
      return `<div class="bounty-choice-nest${nestHigh ? ' is-high' : ''}" data-bounty-choice-group="${esc(b.groupId)}">
        <div class="bounty-choice-head">
          <div class="bounty-choice-meta">
            <span class="bounty-choice-badge">${esc(promptLabel)}${pipsHtml}</span>
            <span class="bounty-shelf-source" style="margin:0">From: ${esc(b.sourceTitle)}</span>
          </div>
          <button class="bounty-discard-btn" style="padding:3px 8px;font-size:11px;line-height:1.25" data-bounty-discard-group="${esc(b.groupId)}" title="Discard remaining options in this choice group">Discard</button>
        </div>
        <div class="bounty-choice-options">
          ${b.items.map(it => renderItemRow(it, animIdx++, true)).join('')}
        </div>
      </div>`;
    }).join('');

    // Count distinct claimable units (1 per standalone item + remaining picks per choice nest)
    const logicalCount = buckets.reduce((n, b) => n + (b.kind === 'single' ? 1 : Math.min(b.group.remaining, b.items.length)), 0);
    shelfHtml = `<div class="bounty-shelf${shelfHigh ? ' is-high' : ''}">
      <div class="bounty-shelf-head" style="margin-bottom:8px">
        <span class="bounty-shelf-title">Unclaimed Rewards (${logicalCount})</span>
        <div class="bind-btns bounty-shelf-btns">
          ${invHidden ? `<button data-bounty-open-inv title="Open Inventory beside the board">${iconSvg('bag')}<span>Inventory</span></button>` : ''}
          ${hasTakeAllEligible ? `<button data-bounty-take-all>Take All</button>` : ''}
        </div>
      </div>
      <div class="bounty-shelf-list">${entriesHtml}</div>
    </div>`;
  }

  // THE TAKEN HAND(s): active contracts (or any hand resolved while panel is open).
  const handsHtml = v.hands.length
    ? `<h3 style="margin:10px 0 4px 0;color:${accent}">${v.hands.some(h => h.state === 'ready') ? 'Ready to Collect' : 'In Hand'}</h3>` + v.hands.map(h => {
      const badgeText = h.state === 'ready' ? 'Complete'
        : h.state === 'failed' ? 'Failed' : 'In Progress';
      const verb = h.state === 'ready' ? 'Collect Reward'
        : h.state === 'failed' ? 'Return Failed Writ' : null;
      return `<div class="bounty-hand-card is-${h.state}">
        <div class="bounty-card-head">
          <span class="bounty-card-title">${esc(h.title)}</span>
          <span class="bounty-badge ${h.state}">${badgeText}</span>
        </div>
        <div class="desc">${esc(h.ask)}</div>
        <div class="desc">${esc(h.route)}</div>
        <div class="bounty-reward-strip" data-lane="${esc(h.payLane)}">Reward: ${esc(h.pay)}</div>
        <div class="bind-btns">
          ${verb ? `<button data-bounty-turnin="${esc(h.id)}"${h.state === 'ready' ? ' class="bounty-claim-btn"' : ''}>${verb}</button>` : ''}
          ${h.state !== 'ready' ? `<button data-bounty-abandon="${esc(h.id)}">Abandon</button>` : ''}
        </div>
      </div>`;
    }).join('')
    : '';
  // THE SLATE: the beat's offers, pay printed (the visible price law).
  // THE POSTING PIN (her adjustment): with any Reserved Postings rung
  // owned, every card wears a pin toggle — a pinned posting holds its
  // seat through fresh deals (beat and turn-in refresh alike).
  const pinCap = world.bountyLockCapacity();
  const pinned = v.offers.filter(o => o.locked).length;
  const boardId = this.bountyBoardId ?? BOUNTY_BOARD_CFG.boardId;

  // Resolve poses for tacked (`locked`) notes first, then scatter unpinned notes around them.
  const pinnedPoses: { nx: number; ny: number }[] = [];
  for (let i = 0; i < v.offers.length; i++) {
    const o = v.offers[i];
    if (!o.locked) continue;
    const pose = ensureOfferPose.call(this, boardId, o, i, [], []);
    pinnedPoses.push({ nx: pose.nx, ny: pose.ny });
  }
  const unpinnedPoses: { nx: number; ny: number }[] = [];
  for (let i = 0; i < v.offers.length; i++) {
    const o = v.offers[i];
    if (o.locked) continue;
    const pose = ensureOfferPose.call(this, boardId, o, i, pinnedPoses, unpinnedPoses);
    unpinnedPoses.push({ nx: pose.nx, ny: pose.ny });
  }
  if (this.bountyPosesDirty) flushBountyPoses.call(this);

  const kickerFor = (o: (typeof v.offers)[number]): string => {
    if (o.payLane === 'passive') return '✧ Starlight Writ';
    if (o.payLane === 'unique') return '✦ Relic Decree';
    if (o.payLane === 'craft') return '⚒ Guild Writ';
    if (o.kind === 'cull') return '☠ Wanted Quarry';
    if (o.kind === 'errand' || o.kind === 'survey' || o.kind === 'trail') return '🧭 Frontier Notice';
    if (o.kind === 'gather') return '❖ Field Harvest';
    if (o.kind === 'answer' || o.kind === 'summons') return '⚑ Urgent Decree';
    if (o.kind === 'passage' || o.kind === 'expedition') return '⛓ Charter';
    return '⚔ Posted Writ';
  };

  const watermarkSvgFor = (o: (typeof v.offers)[number]): string => {
    if (o.payLane === 'passive') {
      return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="24" cy="24" r="16"/><ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(-28 24 24)"/><path d="M24 4l3 15 15 5-15 5-3 15-3-15-15-5 15-5z" fill="currentColor" fill-opacity="0.22"/></svg>`;
    }
    if (o.payLane === 'craft') {
      return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M10 26h28l-4 7H16l-6-7zM18 33v7h12v-7M8 22l8 4v-6H8z"/><path d="M26 9l11 11-4 4-11-11zM21 18l-8 8"/></svg>`;
    }
    if (o.kind === 'cull') {
      return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 39L39 9M33 9h6v6M9 9l30 30M15 9H9v6"/><circle cx="24" cy="22" r="7"/><path d="M20 29h8v4h-8z"/></svg>`;
    }
    if (o.kind === 'errand' || o.kind === 'survey' || o.kind === 'trail') {
      return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="24" cy="24" r="15" stroke-dasharray="3 2"/><path d="M24 7l4 13 13 4-13 4-4 13-4-13-13-4 13-4z"/></svg>`;
    }
    if (o.kind === 'gather') {
      return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M24 41V13M24 28c-8-1-12-7-11-14 7 0 11 5 11 14zM24 22c7-1 12-6 11-13-7 0-11 5-11 13zM24 34c-6-1-9-5-9-10 5 0 9 4 9 10z"/></svg>`;
    }
    if (o.kind === 'answer' || o.kind === 'summons') {
      return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M6 24c6-10 14-14 18-14s12 4 18 14c-6 10-14 14-18 14S12 34 6 24z"/><circle cx="24" cy="24" r="6"/><path d="M24 4v5M24 39v5"/></svg>`;
    }
    if (o.kind === 'passage' || o.kind === 'expedition') {
      return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 40V22a12 12 0 0124 0v18M8 40h32"/><circle cx="24" cy="22" r="4"/><path d="M24 26v9l3-2"/></svg>`;
    }
    return `<svg class="bounty-note-watermark" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M24 7l14 6v11c0 9-6 15-14 18-8-3-14-9-14-18V13l14-6z"/><path d="M24 14v20M17 22h14"/></svg>`;
  };

  const signoffFor = (o: (typeof v.offers)[number], h: number): string => {
    if (o.payLane === 'passive') return '— Star-Reader’s Concord';
    if (o.payLane === 'craft') return '— Brandt’s Forge';
    if (o.payLane === 'unique') return h % 2 === 0 ? '— Reliquary Seal' : '— High Steward’s Writ';
    if (o.kind === 'cull') return ['— Watch Captain’s Mark', '— Huntsman’s Post', '— Town Militia'][h % 3];
    if (o.kind === 'gather') return ['— Apothecary’s Ledger', '— Provisioner’s Ask'][h % 2];
    if (o.kind === 'errand' || o.kind === 'survey' || o.kind === 'trail') return ['— Cartographer’s Guild', '— Wayfarer’s Post'][h % 2];
    if (o.kind === 'answer' || o.kind === 'summons') return '— Sealed by the Wardens';
    if (o.kind === 'passage' || o.kind === 'expedition') return '— Road-Warden’s Charter';
    return ['— Quartermaster’s Desk', '— Lastlight Watch', '— Posted by the Bailiff'][h % 3];
  };

  const scrapsHtml = this.bountyTornScraps
    .filter(s => s.boardId === boardId)
    .slice(-3)
    .map(s => `<div class="bounty-torn-scrap" data-nx="${s.nx}" data-ny="${s.ny}" data-rot="${s.rot}" aria-hidden="true"></div>`)
    .join('');

  const ephemeraSvg = `<svg class="bounty-board-ephemera" viewBox="0 0 520 460" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 44 Q130 62 245 12" stroke="rgba(186,154,104,0.28)" stroke-width="1.4" fill="none" stroke-dasharray="5 2"/>
    <g stroke="rgba(224,198,154,0.2)" stroke-width="1.3" stroke-linecap="round">
      <path d="M466 36v14M472 35v15M478 36v14M484 36v14M463 46l24-8"/>
      <path d="M28 418l9 7M34 416l7 10"/>
    </g>
    <circle cx="94" cy="42" r="2.2" fill="#180e08" stroke="rgba(160,130,96,0.28)" stroke-width="0.8"/>
    <circle cx="432" cy="398" r="2.4" fill="#180e08" stroke="rgba(160,130,96,0.28)" stroke-width="0.8"/>
    <circle cx="268" cy="424" r="2.1" fill="#180e08" stroke="rgba(160,130,96,0.25)" stroke-width="0.8"/>
    <polygon points="444,68 476,62 472,77 460,72 449,81" fill="rgba(214,188,144,0.24)"/>
    <circle cx="460" cy="67" r="3.2" fill="#3e424a"/>
  </svg>`;

  const notesHtml = v.offers.length
    ? v.offers.map(o => {
      const h = hashBountyPoseSeed.call(this, o.id);
      const cut = o.payLane === 'passive' ? 'tablet'
        : o.payLane === 'craft' ? 'blueprint'
        : o.kind === 'cull' ? 'ragged'
        : (o.payLane === 'unique' || o.kind === 'answer' || o.kind === 'summons') ? 'proclamation'
        : (o.kind === 'errand' || o.kind === 'survey' || o.kind === 'trail' || o.kind === 'passage' || o.kind === 'expedition') ? 'charter'
        : (h % 3 === 0 ? 'proclamation' : 'ragged');
      const fastener = o.locked ? 'brass'
        : (o.payLane === 'unique' || o.payLane === 'gem' || o.payLane === 'pouch') && (h % 2 === 0) ? 'wax'
        : cut === 'ragged' && (h % 2 === 1) ? 'spike'
        : 'iron';
      const tackOffsetPx = o.locked ? 0 : ((h >>> 4) % 17) - 8;
      const showTwinBrad = !o.locked && (cut === 'blueprint' || cut === 'charter') && ((h >>> 8) % 2 === 0);
      const waxSealHtml = o.payLane === 'passive'
        ? `<span class="bounty-wax-seal is-astral" aria-hidden="true">✧</span>`
        : o.payLane === 'unique'
        ? `<span class="bounty-wax-seal is-gold" aria-hidden="true">✦</span>`
        : (o.payLane === 'gem' || o.payLane === 'pouch')
        ? `<span class="bounty-wax-seal is-violet" aria-hidden="true">◈</span>`
        : cut === 'proclamation'
        ? `<span class="bounty-wax-seal" aria-hidden="true">⚜</span>`
        : '';

      const tackHtml = pinCap > 0
        ? `<button type="button" class="bounty-note-tack" data-bounty-lock="${esc(o.id)}" data-locked="${o.locked ? '1' : ''}"${
          !o.locked && pinned >= pinCap
            ? ' disabled title="Every brass tack is spoken for — untack a posting first."'
            : ` title="${o.locked ? 'Brass-tacked — stays locked & unobscured across refreshes. Click to untack.' : `Tack to board (${pinCap - pinned} free) — keeps this writ locked & unobscured across refreshes.`}"`
        } aria-label="${o.locked ? 'Untack posting' : 'Tack posting'}"></button>`
        : `<span class="bounty-note-tack" aria-hidden="true"></span>`;
      return `<div class="bounty-note${o.locked ? ' is-locked' : ''}${waxSealHtml ? ' has-seal' : ''}" data-bounty-note-id="${esc(o.id)}" data-lane="${esc(o.payLane)}" data-cut="${cut}" data-fastener="${fastener}" data-locked="${o.locked ? '1' : ''}" style="--tack-x:${tackOffsetPx}px">
        ${o.locked ? `<span class="bounty-note-ribbon" aria-hidden="true"></span>` : ''}
        ${showTwinBrad ? `<span class="bounty-note-brad" aria-hidden="true"></span>` : ''}
        ${tackHtml}
        <div class="bounty-tear-crease" aria-hidden="true"></div>
        <div class="bounty-note-swivel" data-bounty-swivel="${esc(o.id)}" title="Drag corner to angle · Double-click note to straighten"></div>
        ${watermarkSvgFor(o)}
        ${waxSealHtml}
        <div class="bounty-note-kicker">
          <span class="bounty-note-wanted">${kickerFor(o)}</span>
          <span class="bounty-kind-pill">${esc(bountyKindLabel(o.kind))}</span>
        </div>
        <div class="bounty-note-title">${esc(o.title)}</div>
        <div class="bounty-note-ask">${esc(o.ask)}</div>
        <div class="bounty-note-route">${esc(o.route)}</div>
        <div class="bounty-reward-strip" data-lane="${esc(o.payLane)}">Reward: ${esc(o.pay)}</div>
        <div class="bounty-note-signoff">${signoffFor(o, h)}</div>
        <button type="button" class="bounty-tear-strip${lessonTake && !handFull ? ' tut-glow' : ''}" data-bounty-accept="${esc(o.id)}"${
          handFull ? ' disabled title="One bounty in hand at a time."' : ' title="Pull down or click to tear this writ from the board"'
        }>${handFull ? 'Writ In Hand' : '⇓ Tear Down'}</button>
      </div>`;
    }).join('')
    : `<div class="bounty-corkboard-empty">No postings tacked to the board right now.</div>`;

  const tackTrayHtml = pinCap > 0
    ? `<span class="bounty-tack-tray" title="Brass Patron's Tacks keep chosen postings locked in place and unobscured across refreshes."><span class="bounty-tack-dot" aria-hidden="true"></span>${pinCap - pinned}/${pinCap} Brass Tack${pinCap === 1 ? '' : 's'}</span>`
    : '';

  const boardHtml = `<div class="bounty-corkboard" data-bounty-board-surface>
    ${ephemeraSvg}
    ${scrapsHtml}
    ${notesHtml}
    <div class="bounty-tear-zone" data-bounty-tear-zone>${handFull ? 'One bounty in hand at a time' : '⇓ Pull Off Board to Tear Down & Accept'}</div>
  </div>`;

  this.writePanelHtml(this.bountyMenu, `${this.closeGlyphHtml()}<h2>The Bounty Board</h2>`
    + `<div class="bounty-board-bar">`
    + `<span class="bounty-board-sub">Choose a bounty.</span>`
    + `<div class="bounty-board-meta">${tackTrayHtml}<span>Available (${v.offers.length}) · refresh in <span data-bounty-countdown>${fmtRestock(v.countdown)}</span></span></div>`
    + `</div>`
    + (lessonTake ? `<div class="bounty-lesson">Accept one bounty at a time per board.</div>` : '')
    + (lessonReturn ? `<div class="bounty-lesson">Track your bounty in the journal and map.</div>` : '')
    + receiptHtml
    + shelfHtml
    + handsHtml
    + boardHtml
    // THE COAST WRITS (a quay board only): the harborhold writ lane's
    // button — the board posts named marks on the coast's living foes,
    // then rests (the standing postHoldWrits grammar + cooldown).
    + (v.coastWrits ? `<div class="bind-btns" style="margin-top:8px"><button data-bounty-writs${v.coastWrits.restSec > 0 ? ` disabled title="the board rests — fresh writs in ${Math.ceil(v.coastWrits.restSec / 60)}m"` : ' title="Post writs on the coast\'s living foes — named marks, paid per claim."'}>Post coast writs${v.coastWrits.restSec > 0 ? ` · rests ${Math.ceil(v.coastWrits.restSec / 60)}m` : ''}</button></div>` : '')
    + `<div class="bind-btns panel-foot"><button data-bounty-close>Close</button></div>`);

  layoutBountyBoardNotes.call(this);
  if (this.bountyBoardResizeObs) {
    this.bountyBoardResizeObs.disconnect();
    this.bountyBoardResizeObs = null;
  }
  if (this.bountyResizeRaf) {
    cancelAnimationFrame(this.bountyResizeRaf);
    this.bountyResizeRaf = 0;
  }
  const boardEl = this.bountyMenu.querySelector<HTMLElement>('.bounty-corkboard');
  if (boardEl && typeof ResizeObserver !== 'undefined') {
    this.bountyBoardResizeObs = new ResizeObserver(() => {
      if (this.bountyResizeRaf || !this.bountiesOpen || this.bountyGestureActive) return;
      this.bountyResizeRaf = requestAnimationFrame(() => {
        this.bountyResizeRaf = 0;
        if (this.bountiesOpen && !this.bountyGestureActive) layoutBountyBoardNotes.call(this);
      });
    });
    this.bountyBoardResizeObs.observe(boardEl);
  }

  // Seat routing rides THE COUCH ACTION LATCH (a press inside a
  // guest-owned panel stamps uiActionSeatId) — no per-call seat plumbing.
  this.bountyMenu.querySelector<HTMLButtonElement>('[data-bounty-receipt-dismiss]')?.addEventListener('click', () => {
    world.dismissBountyReceipt(this.bountyBoardId);
    this.refreshBounties();
  });
  const takeRewardUid = (uid: number, target: HTMLElement): void => {
    this.onCargo(this.bountyMenu, target, () => {
      const seat = this.panelSeat(this.bountyMenu);
      const prior = world.lastCargo?.get(seat);
      world.requestMeta({ t: 'bountyClaimReward', uid });
      const cue = world.lastCargo?.get(seat);
      if (cue && cue !== prior && cue.received) {
        this.memFlash.set(cue.destination ?? uid, Date.now() + 2600);
        if (!this.inventory.classList.contains('hidden')) this.refreshInventory();
      }
      this.refreshBounties();
    });
  };
  this.bountyMenu.querySelector<HTMLButtonElement>('[data-bounty-open-inv]')?.addEventListener('click', () => {
    if (this.inventory.classList.contains('hidden')) this.toggleInventory(this.panelSeat(this.bountyMenu).id);
    this.refreshBounties();
  });
  this.bountyMenu.querySelector<HTMLButtonElement>('[data-bounty-take-all]')?.addEventListener('click', event => {
    this.onCargo(this.bountyMenu, event.currentTarget as HTMLElement, () => {
      const seat = this.panelSeat(this.bountyMenu), prior = world.lastCargo?.get(seat);
      world.requestMeta({ t: 'bountyClaimAll', boardId: this.bountyBoardId });
      const cue = world.lastCargo?.get(seat), until = Date.now() + 2600;
      if (cue !== prior) for (const uid of cue?.destinations ?? []) this.memFlash.set(uid, until);
      if (!this.inventory.classList.contains('hidden')) this.refreshInventory();
      this.refreshBounties();
    });
  });
  this.bountyMenu.querySelectorAll<HTMLElement>('[data-bounty-reward-uid]').forEach(row => {
    row.addEventListener('click', (ev) => {
      if ((ev.target as HTMLElement).closest('button')) return;
      takeRewardUid(Number(row.dataset.bountyRewardUid), row.querySelector<HTMLElement>('[data-bounty-take]') ?? row);
    });
  });
  this.bountyMenu.querySelectorAll<HTMLButtonElement>('button[data-bounty-take]').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      takeRewardUid(Number(btn.dataset.bountyTake), btn);
    });
  });
  this.bountyMenu.querySelectorAll<HTMLButtonElement>('button[data-bounty-discard]').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.onCargo(this.bountyMenu, btn, () => {
        world.requestMeta({ t: 'bountyDiscardReward', uid: Number(btn.dataset.bountyDiscard) });
        this.refreshBounties();
      });
    });
  });
  this.bountyMenu.querySelectorAll<HTMLButtonElement>('button[data-bounty-discard-group]').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.onCargo(this.bountyMenu, btn, () => {
        world.requestMeta({ t: 'bountyDiscardGroup', groupId: btn.dataset.bountyDiscardGroup! });
        this.refreshBounties();
      });
    });
  });

  const bumpNoteZ = (id: string, locked: boolean): number => {
    const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
    if (!pose) return 100;
    if (locked) {
      pose.z = nextPinnedBountyZ.call(this);
    } else {
      pose.z = ++this.bountyUnpinnedZ;
      if (this.bountyUnpinnedZ >= 980) this.bountyUnpinnedZ = 100;
    }
    return pose.z;
  };

  const owner = this.panelSeat(this.bountyMenu), session = this.bountySession;
  const boardAction = (contact: DOMRect, send: () => void, repaint = true) => {
    if (this.bountySession !== session || !this.bountiesOpen || this.bountyBoardId !== boardId ||
      this.getWorld() !== world || this.panelSeat(this.bountyMenu) !== owner) return;
    // The tear animation outlives the event's seat routing microtask.
    const previous = world.uiActionSeatId, prior = world.lastSlate?.get(owner), zone = world.zone;
    world.uiActionSeatId = owner.id;
    try { send(); } finally { world.uiActionSeatId = previous; }
    const cue = world.lastSlate?.get(owner);
    if (repaint) this.refreshBounties();
    if (!cue || cue === prior || cue.boardId !== boardId) return;
    this.cargoMotion.stop();
    const closed = !this.bountiesOpen && cue.action === 'take';
    this.slateMotion.show(cue, closed ? document.documentElement : this.bountyMenu, contact, () =>
      this.getWorld() === world && world.zone === zone && world.lastSlate.get(owner) === cue &&
      (closed ? !this.bountiesOpen : this.bountiesOpen && this.bountyBoardId === boardId
        && this.panelSeat(this.bountyMenu) === owner && this.folioDrawn(this.bountyMenu)
        && (!cue.receipt || world.bountyReceipt === cue.receipt)));
    return cue;
  };
  const performTearAccept = (id: string, noteEl: HTMLElement | null, animate: boolean): void => {
    const contact = (noteEl?.querySelector('[data-bounty-accept]') ?? noteEl ?? this.bountyMenu).getBoundingClientRect();
    const request = () => {
      this.bountyPendingTake = id;
      world.requestMeta({ t: 'bountyAccept', id });
    };
    if (handFull) {
      if (noteEl) {
        if (noteEl.classList.contains('is-refused')) {
          noteEl.getAnimations().forEach(a => { a.currentTime = 0; a.play(); });
        } else {
          noteEl.classList.add('is-refused');
        }
      }
      boardAction(contact, () => world.requestMeta({ t: 'bountyAccept', id }), false);
      return;
    }
    const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
    const take = () => {
      const cue = boardAction(contact, request);
      if (pose && cue?.action === 'take') {
        this.bountyTornScraps.push({ boardId, nx: pose.nx, ny: pose.ny, rot: Math.max(-10, Math.min(10, pose.rot)) });
        if (this.bountyTornScraps.length > 6) this.bountyTornScraps.shift();
      }
    };
    const reducedMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!animate || !noteEl || reducedMotion) {
      take();
      return;
    }
    this.bountyGestureActive = true;
    if (boardEl && pose) {
      const bw = boardEl.clientWidth || 640;
      const bh = boardEl.clientHeight || 438;
      const scrap = document.createElement('div');
      scrap.className = 'bounty-torn-scrap';
      scrap.dataset.nx = String(pose.nx);
      scrap.dataset.ny = String(pose.ny);
      scrap.dataset.rot = String(pose.rot);
      positionBountyScrap.call(this, scrap, bw, bh);
      boardEl.appendChild(scrap);
    }
    noteEl.style.zIndex = '2600';
    noteEl.classList.add('is-ripping');
    window.setTimeout(() => {
      if (this.bountySession !== session) return;
      this.bountyGestureActive = false;
      take();
    }, 220);
  };

  // Tactile note gestures: free shuffle/drag across corkboard, pull-off-board tear,
  // corner swivel rotation, wheel rotation while held, and double-click straighten.
  this.bountyMenu.querySelectorAll<HTMLElement>('.bounty-note').forEach(note => {
    const id = note.dataset.bountyNoteId!;
    const isLocked = note.dataset.locked === '1';

    note.addEventListener('dblclick', (ev) => {
      if ((ev.target as HTMLElement).closest('button')) return;
      ev.stopPropagation();
      const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
      if (!pose) return;
      pose.rot = 0;
      bumpNoteZ(id, isLocked);
      note.style.setProperty('--note-rot', '0deg');
      note.style.zIndex = String(pose.z);
      persistBountyPoses.call(this);
    });

    note.addEventListener('wheel', (ev) => {
      if (!note.classList.contains('is-lifted') && !ev.altKey && !ev.shiftKey) return;
      ev.preventDefault();
      ev.stopPropagation();
      const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
      if (!pose) return;
      const step = ev.deltaY > 0 ? 2.5 : -2.5;
      pose.rot = Math.round(Math.max(-22, Math.min(22, pose.rot + step)) * 10) / 10;
      note.style.setProperty('--note-rot', `${pose.rot}deg`);
      persistBountyPoses.call(this, true);
    }, { passive: false });

    note.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      const target = ev.target as HTMLElement;
      if (target.closest('button') || target.closest('[data-bounty-swivel]')) return;
      if (!boardEl) return;
      const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
      if (!pose) return;
      ev.preventDefault();
      ev.stopPropagation();
      bumpNoteZ(id, isLocked);
      this.bountyGestureActive = true;
      note.classList.add('is-lifted');
      boardEl.classList.add('is-dragging-note');
      note.style.zIndex = '2400';

      const padX = 10, padY = 8;
      const bw = boardEl.clientWidth || 640;
      const bh = boardEl.clientHeight || 438;
      const nw = note.offsetWidth || 204;
      const nh = note.offsetHeight || 184;
      const rangeX = Math.max(1, bw - nw - padX * 2);
      const rangeY = Math.max(1, bh - nh - padY * 2);
      const startClientX = ev.clientX;
      const startClientY = ev.clientY;
      const startLeft = padX + pose.nx * rangeX;
      const startTop = padY + pose.ny * rangeY;
      const placedLeft = Math.round(startLeft);
      const placedTop = Math.round(startTop);
      const creaseEl = note.querySelector<HTMLElement>('.bounty-tear-crease');
      const scale = uiScaleNow() || 1;
      let lastClientX = ev.clientX;
      let lastClampedTop = startTop;
      let swayDeg = 0;
      let tearArmed = false;
      let lastTearHot = false;

      try { note.setPointerCapture?.(ev.pointerId); } catch { /* synthetic event */ }
      const onMove = (me: PointerEvent): void => {
        const dx = (me.clientX - startClientX) / scale;
        const dy = (me.clientY - startClientY) / scale;
        const vx = (me.clientX - lastClientX) / scale;
        lastClientX = me.clientX;
        swayDeg = Math.max(-4.8, Math.min(4.8, swayDeg * 0.65 + vx * 0.22));

        const rawLeft = startLeft + dx;
        const rawTop = startTop + dy;
        const clampedLeft = Math.max(padX, Math.min(padX + rangeX, rawLeft));
        const maxPullOver = handFull ? 16 : 64;
        const clampedTop = Math.max(padY, Math.min(padY + rangeY + maxPullOver, rawTop));
        lastClampedTop = clampedTop;
        pose.nx = Math.max(0, Math.min(1, (clampedLeft - padX) / rangeX));
        pose.ny = Math.max(0, Math.min(1, (Math.min(padY + rangeY, clampedTop) - padY) / rangeY));
        note.style.transform = `translate3d(${(clampedLeft - placedLeft).toFixed(1)}px, ${(clampedTop - placedTop).toFixed(1)}px, 0) rotate(${(pose.rot + swayDeg).toFixed(2)}deg)`;

        const overBottom = rawTop - (padY + rangeY);
        const tearProgress = !handFull && dy > 10 && overBottom > 0 ? Math.min(1, overBottom / 24) : 0;
        if (creaseEl) creaseEl.style.opacity = tearProgress > 0 ? tearProgress.toFixed(2) : '';
        tearArmed = dy > 26 && overBottom > 22;
        const tearHot = tearArmed && !handFull;
        if (tearHot !== lastTearHot) {
          lastTearHot = tearHot;
          note.classList.toggle('is-tear-Armed', tearHot);
          boardEl.classList.toggle('is-tear-hot', tearHot);
        }
      };
      const finish = (ue: PointerEvent, cancelled: boolean): void => {
        note.removeEventListener('pointermove', onMove);
        note.removeEventListener('pointerup', onUp);
        note.removeEventListener('pointercancel', onCancel);
        try { note.releasePointerCapture?.(ue.pointerId); } catch { /* synthetic event */ }
        note.classList.remove('is-lifted', 'is-tear-Armed');
        note.style.transform = '';
        if (creaseEl) creaseEl.style.opacity = '';
        boardEl.classList.remove('is-dragging-note', 'is-tear-hot');
        this.bountyGestureActive = false;
        const committedLeft = Math.round(padX + pose.nx * rangeX);
        const committedTop = Math.round(padY + pose.ny * rangeY);
        note.style.left = `${committedLeft}px`;
        note.style.top = `${committedTop}px`;
        if (!cancelled && tearArmed) {
          if (!handFull) {
            const pullOffset = Math.max(0, Math.round(lastClampedTop - committedTop));
            if (pullOffset > 0) note.style.setProperty('--pull-y', `${pullOffset}px`);
          }
          persistBountyPoses.call(this);
          performTearAccept(id, note, true);
          return;
        }
        note.style.zIndex = String(pose.z);
        persistBountyPoses.call(this);
      };
      const onUp = (ue: PointerEvent): void => finish(ue, false);
      const onCancel = (ue: PointerEvent): void => finish(ue, true);
      note.addEventListener('pointermove', onMove);
      note.addEventListener('pointerup', onUp);
      note.addEventListener('pointercancel', onCancel);
    });
  });

  // Corner swivel grip: pivot note around its top nail to reorient angle freely.
  this.bountyMenu.querySelectorAll<HTMLElement>('[data-bounty-swivel]').forEach(grip => {
    grip.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      const id = grip.dataset.bountySwivel!;
      const note = grip.closest<HTMLElement>('.bounty-note');
      const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
      if (!note || !pose) return;
      ev.preventDefault();
      ev.stopPropagation();
      this.bountyGestureActive = true;
      bumpNoteZ(id, note.dataset.locked === '1');
      note.classList.add('is-lifted');
      note.style.zIndex = '2400';

      let nailX: number;
      let nailY: number;
      if (boardEl) {
        const boardRect = boardEl.getBoundingClientRect();
        const scale = elementCssScale(boardEl);
        const tackOffsetPx = Number.parseFloat(note.style.getPropertyValue('--tack-x') || '0') || 0;
        nailX = boardRect.left + (note.offsetLeft + note.offsetWidth * 0.5 + tackOffsetPx) * scale;
        nailY = boardRect.top + (note.offsetTop + 10) * scale;
      } else {
        const rect = note.getBoundingClientRect();
        nailX = rect.left + rect.width * 0.5;
        nailY = rect.top + 10 * (uiScaleNow() || 1);
      }
      const startAngle = Math.atan2(ev.clientX - nailX, ev.clientY - nailY) * (180 / Math.PI);
      const baseRot = pose.rot;

      grip.setPointerCapture?.(ev.pointerId);
      const onMove = (me: PointerEvent): void => {
        const curAngle = Math.atan2(me.clientX - nailX, me.clientY - nailY) * (180 / Math.PI);
        const delta = startAngle - curAngle;
        pose.rot = Math.round(Math.max(-24, Math.min(24, baseRot + delta)) * 10) / 10;
        note.style.setProperty('--note-rot', `${pose.rot}deg`);
      };
      const endSwivel = (ue: PointerEvent): void => {
        grip.removeEventListener('pointermove', onMove);
        grip.removeEventListener('pointerup', endSwivel);
        grip.removeEventListener('pointercancel', endSwivel);
        grip.releasePointerCapture?.(ue.pointerId);
        note.classList.remove('is-lifted');
        note.style.zIndex = String(pose.z);
        this.bountyGestureActive = false;
        persistBountyPoses.call(this);
      };
      grip.addEventListener('pointermove', onMove);
      grip.addEventListener('pointerup', endSwivel);
      grip.addEventListener('pointercancel', endSwivel);
    });
  });

  // Perforated bottom tear strip: pull downward to stretch & rip, or click to tear down.
  let tearHandledByPull = false;
  this.bountyMenu.querySelectorAll<HTMLButtonElement>('button[data-bounty-accept]').forEach(btn => {
    btn.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 || btn.disabled) return;
      const note = btn.closest<HTMLElement>('.bounty-note');
      if (!note) return;
      ev.stopPropagation();
      const id = btn.dataset.bountyAccept!;
      const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
      const creaseEl = note.querySelector<HTMLElement>('.bounty-tear-crease');
      const startY = ev.clientY;
      const scale = uiScaleNow() || 1;
      let lastPullY = 0;
      let ripped = false;
      this.bountyGestureActive = true;
      btn.setPointerCapture?.(ev.pointerId);

      const onMove = (me: PointerEvent): void => {
        if (ripped) return;
        const dy = Math.max(0, (me.clientY - startY) / scale);
        lastPullY = Math.min(26, dy * 0.65);
        note.style.transform = `translate3d(0, ${lastPullY.toFixed(1)}px, 0) rotate(${pose?.rot ?? 0}deg)`;
        if (creaseEl) creaseEl.style.opacity = Math.min(1, dy / 24).toFixed(2);
        if (dy >= 24) {
          ripped = true;
          tearHandledByPull = true;
          cleanup(me);
          note.style.setProperty('--pull-y', `${lastPullY.toFixed(1)}px`);
          performTearAccept(id, note, true);
        }
      };
      const cleanup = (ue: PointerEvent): void => {
        btn.removeEventListener('pointermove', onMove);
        btn.removeEventListener('pointerup', onUp);
        btn.removeEventListener('pointercancel', onCancel);
        btn.releasePointerCapture?.(ue.pointerId);
        note.style.transform = '';
        if (creaseEl) creaseEl.style.opacity = '';
        if (!ripped) {
          note.style.setProperty('--pull-y', '0px');
          this.bountyGestureActive = false;
        }
      };
      const onUp = (ue: PointerEvent): void => cleanup(ue);
      const onCancel = (ue: PointerEvent): void => cleanup(ue);
      btn.addEventListener('pointermove', onMove);
      btn.addEventListener('pointerup', onUp);
      btn.addEventListener('pointercancel', onCancel);
    });

    btn.addEventListener('click', (ev) => {
      if (tearHandledByPull) { tearHandledByPull = false; return; }
      const note = btn.closest<HTMLElement>('.bounty-note');
      if (ev.isTrusted && note) {
        performTearAccept(btn.dataset.bountyAccept!, note, true);
        return;
      }
      // THE TEAR-OFF: mark the reach, ask the world, then let the repaint
      // read the answer (in hand → the board closes; refused → it stands).
      boardAction(btn.getBoundingClientRect(), () => {
        this.bountyPendingTake = btn.dataset.bountyAccept!;
        world.requestMeta({ t: 'bountyAccept', id: btn.dataset.bountyAccept! });
      });
    });
  });

  this.bountyMenu.querySelectorAll<HTMLButtonElement>('button[data-bounty-lock]').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const id = btn.dataset.bountyLock!;
      const locking = !btn.dataset.locked;
      const pose = this.bountyNotePoses.get(`${boardId}:${id}`);
      if (pose && locking) {
        // Tacking a posting settles extreme tilt into a tidy angle and promotes it to the Pinned Z-tier.
        pose.rot = Math.max(-3, Math.min(3, pose.rot));
        pose.z = ++this.bountyPinnedZ;
        persistBountyPoses.call(this);
      }
      boardAction(btn.getBoundingClientRect(), () => world.requestMeta({ t: 'bountyLock', id, locked: locking }));
    });
  });
  // A disabled board can explain the wait without asking the host to post.
  const writRest = (button: HTMLElement, remaining: number): void => {
    const board = this.bountyBoardId, seat = this.panelSeat(this.bountyMenu);
    this.quayMotion.stop();
    this.pledgeMotion.show({ kind: 'rest', remaining }, this.bountyMenu, button, () =>
      this.bountiesOpen && this.bountyBoardId === board && this.folioDrawn(this.bountyMenu)
      && this.getWorld() === world && this.panelSeat(this.bountyMenu) === seat);
  };
  this.bountyMenu.querySelector<HTMLButtonElement>('button[data-bounty-writs]:disabled')?.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    const remaining = world.bountyBoardView(this.bountyBoardId).coastWrits?.restSec ?? 0;
    if (remaining > 0) writRest(event.currentTarget as HTMLElement, remaining);
    else this.refreshBounties();
  });
  this.bountyMenu.querySelector<HTMLButtonElement>('button[data-bounty-writs]')?.addEventListener('click', event => {
    const seat = this.panelSeat(this.bountyMenu);
    const contact = (event.currentTarget as HTMLButtonElement).getBoundingClientRect();
    const prior = world.lastQuay?.get(seat), board = this.bountyBoardId;
    const last = world.lastPledge.get(seat);
    this.pledgeMotion.stop();
    world.requestMeta({ t: 'bountyCoastWrits' });
    this.refreshBounties();
    const answer = world.lastPledge.get(seat);
    if (answer && answer !== last && answer.kind === 'rest') {
      const button = this.bountyMenu.querySelector<HTMLElement>('[data-bounty-writs]');
      if (button) writRest(button, answer.remaining);
      return;
    }
    const cue = world.lastQuay?.get(seat);
    if (cue && cue !== prior) this.quayMotion.show(cue, this.bountyMenu, contact,
      () => this.bountiesOpen && this.bountyBoardId === board && this.folioDrawn(this.bountyMenu)
        && this.getWorld() === world && this.panelSeat(this.bountyMenu) === seat && world.lastQuay.get(seat) === cue);
  });
  this.bountyMenu.querySelectorAll<HTMLButtonElement>('button[data-bounty-turnin]').forEach(btn => {
    btn.addEventListener('click', () => {
      boardAction(btn.getBoundingClientRect(), () => world.requestMeta({ t: 'bountyTurnIn', id: btn.dataset.bountyTurnin! }));
    });
  });
  this.bountyMenu.querySelectorAll<HTMLButtonElement>('button[data-bounty-abandon]').forEach(btn => {
    btn.addEventListener('click', () => {
      boardAction(btn.getBoundingClientRect(), () => world.requestMeta({ t: 'bountyAbandon', id: btn.dataset.bountyAbandon! }));
    });
  });
  this.bountyMenu.querySelector<HTMLButtonElement>('button[data-bounty-close]')?.addEventListener('click', () => this.closeBounties());
}
