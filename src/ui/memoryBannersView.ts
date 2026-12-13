import { MEMORY_BANNER_CFG, type MemoryBannerMotif } from '../data/memoryBanners';
import { FOUNDATIONAL_ARTS_CFG } from '../data/foundationalArts';
import type { MemoryUnlockDef } from '../data/memoryUnlocks';
import { SKILLS } from '../data/skills';
import type { Account } from '../meta/account';
import { foundationalRepertoireSummary, nextFoundationalGoals } from '../meta/foundationalArts';
import { ownedUnlockById } from '../meta/unlocks';
import {
  activeMemoryBanners,
  bannerProgress,
  bannerResonanceCap,
  bannerResonanceShare,
  featuredMemoryBanners,
  formatBannerCountdown,
  formatBannerWindowDate,
  resolveSelectedMemoryBanner,
  type ActiveMemoryBanner,
} from '../meta/memoryBanners';
import { memoryKey, memoryUnlockCandidates } from '../meta/memoryUnlocks';
import { skillIconSvg } from '../render/skillIcons';
import { memoryChanceLabel, memoryPoolOdds, memoryPresentation } from './memoryRevealModel';

const esc = (s: string | number): string => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Pure inline SVG sacred-geometry / celestial insignia per Banner motif (zero `<img>` tags). */
export function memoryBannerMotifSvg(motif: MemoryBannerMotif, size = 64, className = 'mb-motif-svg'): string {
  const paths: Record<MemoryBannerMotif, string> = {
    archive: `<circle cx="60" cy="60" r="46" stroke-dasharray="3 4"/><circle cx="60" cy="60" r="32"/><path d="M60 12v96M12 60h96M34 34l52 52M86 34L34 86"/><polygon points="60,24 72,48 96,60 72,72 60,96 48,72 24,60 48,48"/>`,
    eclipse: `<circle cx="60" cy="60" r="48" stroke-dasharray="6 4"/><circle cx="60" cy="60" r="30"/><path d="M60 6v18M60 96v18M6 60h18M96 60h18M22 22l13 13M85 85l13 13M98 22L85 35M35 85L22 98"/><circle cx="68" cy="54" r="22" fill="currentColor" fill-opacity=".14"/>`,
    crucible: `<rect x="22" y="22" width="76" height="76" rx="4"/><polygon points="60,14 106,60 60,106 14,60"/><path d="M26 78l34-42 34 42M38 60h44"/><circle cx="60" cy="60" r="14"/>`,
    seraph: `<circle cx="60" cy="60" r="46"/><circle cx="60" cy="60" r="34"/><path d="M60 10L70 46L106 60L70 74L60 110L50 74L14 60L50 46Z"/><circle cx="60" cy="60" r="10"/>`,
    ossuary: `<polygon points="60,10 102,35 102,85 60,110 18,85 18,35"/><circle cx="60" cy="60" r="28"/><path d="M60 22v76M36 46l48 28M84 46L36 74"/><circle cx="60" cy="60" r="7" fill="currentColor" fill-opacity=".2"/>`,
    mirage: `<path d="M12 60Q60 16 108 60Q60 104 12 60Z"/><path d="M24 60Q60 30 96 60Q60 90 24 60Z"/><polygon points="60,22 72,60 60,98 48,60"/><circle cx="60" cy="60" r="9"/>`,
    masquerade: `<circle cx="60" cy="60" r="45" stroke-dasharray="2 5"/><path d="M30 42Q60 20 90 42Q86 82 60 98Q34 82 30 42Z"/><path d="M42 54l10-5 8 5M78 54l-10-5-8 5M48 76q12 8 24 0"/>`,
    tempest: `<circle cx="60" cy="60" r="46"/><path d="M66 16L38 62h22L50 104l34-48H62Z"/><circle cx="60" cy="60" r="30" stroke-dasharray="5 5"/>`,
    foundry: `<polygon points="60,12 94,26 108,60 94,94 60,108 26,94 12,60 26,26"/><circle cx="60" cy="60" r="26"/><path d="M40 40l40 40M80 40L40 80M60 22v12M60 86v12M22 60h12M86 60h12"/>`,
    canopy: `<circle cx="60" cy="60" r="45"/><path d="M60 16Q88 44 60 104Q32 44 60 16Z"/><path d="M22 60Q50 38 98 60Q50 82 22 60Z"/><circle cx="60" cy="60" r="8"/>`,
    cadence: `<circle cx="60" cy="60" r="46"/><circle cx="46" cy="60" r="24"/><circle cx="74" cy="60" r="24"/><polygon points="60,26 76,60 60,94 44,60"/>`,
  };
  return `<svg class="${esc(className)}" width="${size}" height="${size}" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[motif] ?? paths.archive}</svg>`;
}

export interface VaultBannerAltarRenderArgs {
  account: Account;
  discoveryDef: MemoryUnlockDef;
  discoveryAvailable: boolean;
  investedPct: number;
  canPourOrFree: boolean;
  investButtonTitle: string;
  investButtonText: string;
  expanded?: boolean;
  nowMs?: number;
}

function laneCrestLabel(b: ActiveMemoryBanner): string {
  if (b.lane === 'special') return `✦ ${b.def.tag}`;
  if (b.lane === 'weekly') return b.weekNumber ? `↻ Weekly · Wk ${b.weekNumber}` : '↻ Weekly Banner';
  return '◇ Standard Vault';
}

export function vaultBannerAltarHtml(args: VaultBannerAltarRenderArgs): string {
  const nowMs = args.nowMs ?? Date.now();
  const active = activeMemoryBanners(nowMs);
  const selected = resolveSelectedMemoryBanner(args.account, nowMs);
  const sDef = selected.def;
  const pool = memoryUnlockCandidates(args.account, args.discoveryDef, { bannerId: sDef.id, nowMs });
  const oddsMap = new Map(memoryPoolOdds(pool).map(c => [memoryKey(c.kind, c.id), c.chance] as const));
  const prog = bannerProgress(args.account, sDef);
  const pity = Math.max(0, Math.floor(args.account.memoryBannerPity ?? 0));
  const cap = bannerResonanceCap();
  const share = bannerResonanceShare(sDef, pity);
  const sharePct = Math.round(share * 100);
  const lastReceipt = args.account.memoryReceipts[args.discoveryDef.id];
  const lastFace = lastReceipt ? memoryPresentation(lastReceipt) : null;

  const tabsHtml = active.map(b => {
    const isSel = b.def.id === sDef.id;
    const bp = bannerProgress(args.account, b.def);
    const timer = b.lane === 'standard' ? 'Always Open' : formatBannerCountdown(b.endsAtMs, nowMs);
    const countLabel = b.lane === 'standard'
      ? 'Uniform 1×'
      : bp.completed ? '✦ Complete' : `${bp.owned}/${bp.total} Claimed`;
    return `<button type="button" id="vault-banner-${esc(b.def.id)}" class="mb-tab${isSel ? ' active' : ''}"
      data-banner-select="${esc(b.def.id)}" data-lane="${esc(b.lane)}" aria-pressed="${isSel}"
      style="--mb-accent:${esc(b.def.palette.accent)};--mb-secondary:${esc(b.def.palette.secondary)};--mb-surface:${esc(b.def.palette.surface)}">
      <span class="mb-tab-top">
        <span class="mb-tab-crest">${esc(laneCrestLabel(b))}</span>
        <span class="mb-tab-time">${esc(timer)}</span>
      </span>
      <span class="mb-tab-main">
        <span class="mb-tab-icon">${memoryBannerMotifSvg(b.def.motif, 28, 'mb-tab-svg')}</span>
        <span class="mb-tab-copy">
          <strong class="mb-tab-title">${esc(b.def.title)}</strong>
          <small class="mb-tab-meta">${esc(countLabel)}</small>
        </span>
      </span>
    </button>`;
  }).join('');

  const cadenceNote = selected.lane === 'special'
    ? `Ends in ${formatBannerCountdown(selected.endsAtMs, nowMs)}${sDef.window?.graduateToWeekly && selected.endsAtMs
        ? ` · Enters Weekly Rotation after ${formatBannerWindowDate(selected.endsAtMs)}` : ''}`
    : selected.lane === 'weekly'
      ? `Rotates in ${formatBannerCountdown(selected.endsAtMs, nowMs)}${selected.graduated ? ' · Graduated Debut Banner' : ' · Calendar-Week Cadence'}`
      : 'Permanent Baseline Pool · Equal Weight Across Every Unowned Memory';

  let resonanceHtml = '';
  if (sDef.cadence !== 'standard') {
    if (prog.completed) {
      resonanceHtml = `<div class="mb-resonance complete">
        <div class="mb-res-head"><span class="mb-rate-pill">✦ Banner Complete (${prog.owned}/${prog.total})</span>
          <span class="mb-res-copy">Every Featured Memory on this Banner is unlocked! Rolls now draw uniformly from the remaining catalog.</span></div>
      </div>`;
    } else if (!args.discoveryAvailable) {
      resonanceHtml = `<div class="mb-resonance complete">
        <div class="mb-res-head"><span class="mb-rate-pill">✦ Archive Complete</span>
          <span class="mb-res-copy">Every discoverable Memory in the catalog is unlocked.</span></div>
      </div>`;
    } else {
      const pips = Array.from({ length: cap }, (_, i) => {
        const lit = pity > i;
        return `<i class="mb-pip${lit ? ' lit' : ''}" aria-hidden="true">${lit ? '◆' : '◇'}</i>`;
      }).join('');
      const guaranteeLit = pity >= cap;
      const statusLabel = guaranteeLit
        ? '100% Guaranteed Featured Next!'
        : pity > 0
          ? `Resonance +${pity} · ${sharePct}% Featured Rate-Up`
          : `${sharePct}% Featured Rate-Up`;
      resonanceHtml = `<div class="mb-resonance${guaranteeLit ? ' guaranteed' : ''}">
        <div class="mb-res-head">
          <span class="mb-rate-pill">${esc(statusLabel)}</span>
          <span class="mb-pips" title="Banner Resonance carries across Banner switches and weekly rotations">${pips}<i class="mb-pip-star${guaranteeLit ? ' lit' : ''}" aria-hidden="true">✦</i></span>
          <span class="mb-claim-tally">${prog.owned} / ${prog.total} Featured Claimed</span>
        </div>
        <p class="mb-res-sub">Off-banner discoveries charge <b>Resonance</b> (55% → 80% → 100% Guaranteed Featured), carried across all active Banners.</p>
      </div>`;
    }
  }

  let showcaseHtml = '';
  if (sDef.cadence === 'standard') {
    const skillN = pool.filter(c => c.kind === 'skill').length;
    const supN = pool.filter(c => c.kind === 'support').length;
    const eachChance = pool.length > 0 ? memoryChanceLabel(1 / pool.length) : '0%';
    showcaseHtml = `<div class="mb-standard-summary">
      <div class="mb-stat-chip"><b>${skillN}</b><span>Unowned Arts</span></div>
      <div class="mb-stat-chip"><b>${supN}</b><span>Unowned Inscriptions</span></div>
      <div class="mb-stat-chip"><b>${eachChance}</b><span>Each Memory Odds</span></div>
      <div class="mb-standard-bar">
        <p class="mb-standard-hint">Tip: Select an active <b>Debut</b> or <b>Weekly Banner</b> above to focus 55%–100% of your Discovery odds onto a curated playstyle showcase at the same ${args.discoveryDef.cost} Mortal Essence cost.</p>
        <button type="button" class="mb-archive-pool-btn" data-memory-pool="${esc(args.discoveryDef.id)}">${esc(args.discoveryDef.label)} · Pool &amp; Odds</button>
      </div>
    </div>`;
  } else {
    const sorted = [...prog.items].sort((a, b) => Number(!!b.spotlight) - Number(!!a.spotlight));
    const initialCap = Math.max(4, MEMORY_BANNER_CFG.stageInitialPreviewCount);
    const canExpand = sorted.length > initialCap;
    const shown = args.expanded || !canExpand ? sorted : sorted.slice(0, initialCap);
    const hiddenCount = Math.max(0, sorted.length - shown.length);
    showcaseHtml = `<div class="mb-featured-head">
        <span>Featured Arts &amp; Inscriptions · ${sorted.length} total <small>(click any Memory to preview live)</small></span>
        ${canExpand ? `<button type="button" class="mb-expand-btn" data-banner-expand aria-expanded="${Boolean(args.expanded)}">${args.expanded ? 'Show top 12 ▴' : `Show all ${sorted.length} (+${hiddenCount}) ▾`}</button>` : ''}
      </div>
      <div class="mb-featured-grid">${shown.map(item => {
        const face = memoryPresentation(item);
        const key = memoryKey(item.kind, item.id);
        const chance = oddsMap.get(key);
        const oddsBadge = item.owned
          ? '<span class="mb-item-owned">✓ Claimed</span>'
          : chance !== undefined
            ? `<span class="mb-item-odds">${memoryChanceLabel(chance)}</span>`
            : '<span class="mb-item-owned">Unavailable</span>';
        return `<button type="button" class="mb-item${item.spotlight ? ' spotlight' : ''}${item.owned ? ' owned' : ''}"
          data-banner-inspect="${esc(key)}" data-banner-source="${esc(sDef.id)}"
          style="--card-color:${esc(face.color)}" title="Inspect ${esc(face.name)}">
          ${item.spotlight ? '<span class="mb-headliner-tag">★ Headliner</span>' : ''}
          <span class="mb-item-art">${skillIconSvg(face.face, item.spotlight ? 42 : 34)}</span>
          <span class="mb-item-info">
            <strong class="mb-item-name">${esc(face.name)}</strong>
            <small class="mb-item-kind">${item.kind === 'skill' ? 'Art' : 'Inscription'}</small>
          </span>
          ${oddsBadge}
        </button>`;
      }).join('')}</div>`;
  }

  const actionHtml = args.discoveryAvailable
    ? `<div class="mb-roll-card unlock-card" data-tip="unlock" data-unlock-id="${esc(args.discoveryDef.id)}">
        <div class="uname mb-roll-label">${sDef.cadence === 'standard'
          ? esc(args.discoveryDef.label)
          : `Discover on ${esc(sDef.title)}`}</div>
        <div class="mb-roll-sub">${pool.length} eligible · Permanent unlock · No duplicates</div>
        <div class="uinvest"><i style="width:${args.investedPct}%"></i></div>
        <button data-invest="${esc(args.discoveryDef.id)}" ${args.canPourOrFree ? '' : 'disabled'} title="${esc(args.investButtonTitle)}">${esc(args.investButtonText)}</button>
      </div>`
    : `<div class="mb-roll-exhausted">Every discoverable Art and Inscription has been claimed.</div>`;

  return `<section class="mb-vault-section" aria-label="Memory Banners">
    <div class="mb-selector-head">
      <span class="mb-section-eyebrow">ACTIVE MEMORY BANNERS</span>
      <button type="button" class="mb-schedule-btn" data-memory-schedule>↻ Rotation &amp; Cadence</button>
    </div>
    <div class="mb-selector" role="group" aria-label="Select active Memory Banner">${tabsHtml}</div>
    <div class="mb-stage" data-banner-active="${esc(sDef.id)}" data-banner-lane="${esc(selected.lane)}"
      style="--mb-accent:${esc(sDef.palette.accent)};--mb-secondary:${esc(sDef.palette.secondary)};--mb-glow:${esc(sDef.palette.glow)};--mb-surface:${esc(sDef.palette.surface)}">
      <div class="mb-stage-watermark" aria-hidden="true">${memoryBannerMotifSvg(sDef.motif, 170, 'mb-watermark-svg')}</div>
      <div class="mb-stage-hero">
        <div class="mb-stage-header">
          <div class="mb-stage-eyebrow">
            <span class="mb-lane-badge">${esc(laneCrestLabel(selected))}</span>
            <span class="mb-cadence-note">${esc(cadenceNote)}</span>
          </div>
          <h2 class="mb-title">${esc(sDef.title)}</h2>
          <p class="mb-subtitle">${esc(sDef.subtitle)}</p>
          <p class="mb-blurb">${esc(sDef.blurb)}</p>
        </div>
        <div class="mb-hero-cta">
          ${actionHtml}
          ${lastReceipt && lastFace ? `<button type="button" class="mb-last-pull is-btn" data-memory-result="${esc(args.discoveryDef.id)}" data-memory-review="${esc(args.discoveryDef.id)}" title="Inspect your last discovered Memory">
            <span>Last discovered: <b>${esc(lastFace.name)}</b>${lastReceipt.featured ? ' <span class="mb-feat-chip">✦ Featured</span>' : ''}</span>
            <span class="mb-last-view" aria-hidden="true">View ›</span>
          </button>` : `<div class="mb-last-pull muted">Partial Essence carries across rotations.</div>`}
        </div>
      </div>
      ${resonanceHtml}
      ${showcaseHtml}
    </div>
  </section>`;
}

/** Compact Wayfarer's Repertoire progress strip rendered on the Vault's Memories & Power shelf. */
export function foundationalRepertoireVaultHtml(
  account: Account,
  ledgerView?: Readonly<Record<string, number>>,
): string {
  const owned = ownedUnlockById(account);
  const summary = foundationalRepertoireSummary(account, ledgerView, owned);
  if (summary.total <= 0) return '';
  const pct = Math.round((summary.unlocked / summary.total) * 100);
  if (summary.completed) {
    return `<section class="mb-repertoire complete" aria-label="Wayfarer's Repertoire">
      <div class="mb-rep-head">
        <span class="mb-rep-badge">✦ Wayfarer's Repertoire Complete (${summary.unlocked}/${summary.total})</span>
        <span class="mb-rep-sub">All ${summary.total} early-journey Foundational Arts are permanently unlocked.</span>
        <button type="button" class="mb-rep-btn" data-open-foundations>View in Codex</button>
      </div>
    </section>`;
  }
  const upcoming = nextFoundationalGoals(account, FOUNDATIONAL_ARTS_CFG.vaultPreviewCount, ledgerView);
  const rowsHtml = upcoming.map(item => {
    const s = SKILLS[item.skillId];
    const rowPct = Math.round(item.frac * 100);
    const statusLabel = item.readyToRecall ? 'Ready to recall' : item.progressText;
    return `<div class="mb-rep-goal" title="${esc(s?.description ?? '')}">
      <span class="mb-rep-icon" style="color:${esc(s?.color ?? '#c8aa73')}">${skillIconSvg(s ?? {id:item.skillId, name:item.skillId, color:'#c8aa73'}, 20)}</span>
      <span class="mb-rep-copy">
        <span class="mb-rep-line"><b>${esc(s?.name ?? item.skillId)}</b><small>${esc(statusLabel)}</small></span>
        <span class="mb-rep-desc">${esc(item.def.summary)}</span>
        <span class="mb-rep-meter"><i style="width:${rowPct}%"></i></span>
      </span>
    </div>`;
  }).join('');

  return `<section class="mb-repertoire" aria-label="Wayfarer's Repertoire">
    <div class="mb-rep-head">
      <div>
        <div class="mb-rep-title">Wayfarer's Repertoire · <span>${summary.unlocked} / ${summary.total} Foundational Arts Unlocked</span></div>
        <p class="mb-rep-sub">Earned free in a single run (never drawn from paid Vault Banners): fulfill a goal, then recall a newly gained matching triad Memory in that run to claim &amp; unlock the Art.</p>
      </div>
      <button type="button" class="mb-rep-btn" data-open-foundations>View All ${summary.total} Goals</button>
    </div>
    <div class="mb-rep-bar"><i style="width:${pct}%"></i></div>
    <div class="mb-rep-grid">${rowsHtml}</div>
  </section>`;
}

/** Presentation data passed cleanly into `FrontScreenState` for the Main Menu Banner Callout. */
export interface FrontScreenBannerSummary {
  id: string;
  lane: 'special' | 'weekly';
  tag: string;
  title: string;
  subtitle: string;
  countdown: string;
  motif: MemoryBannerMotif;
  accent: string;
  secondary: string;
  surface: string;
  featuredSharePct: number;
  ownedCount: number;
  totalCount: number;
  previews: { kind: 'skill' | 'support'; id: string; name: string; color: string; owned: boolean; spotlight: boolean }[];
}

export function buildFrontScreenBanners(account: Account, nowMs = Date.now()): FrontScreenBannerSummary[] {
  return featuredMemoryBanners(nowMs).map(b => {
    const prog = bannerProgress(account, b.def);
    const sharePct = Math.round(bannerResonanceShare(b.def, account.memoryBannerPity ?? 0) * 100);
    const sorted = [...prog.items].sort((x, y) => Number(!!y.spotlight) - Number(!!x.spotlight)).slice(0, 4);
    const previews = sorted.map(item => {
      const face = memoryPresentation(item);
      return {
        kind: item.kind,
        id: item.id,
        name: face.name,
        color: face.color,
        owned: item.owned,
        spotlight: !!item.spotlight,
      };
    });
    return {
      id: b.def.id,
      lane: b.lane === 'special' ? 'special' : 'weekly',
      tag: b.lane === 'special' ? b.def.tag : (b.weekNumber ? `Weekly · Wk ${b.weekNumber}` : 'Weekly Banner'),
      title: b.def.title,
      subtitle: b.def.subtitle,
      countdown: formatBannerCountdown(b.endsAtMs, nowMs),
      motif: b.def.motif,
      accent: b.def.palette.accent,
      secondary: b.def.palette.secondary,
      surface: b.def.palette.surface,
      featuredSharePct: sharePct,
      ownedCount: prog.owned,
      totalCount: prog.total,
      previews,
    };
  });
}
