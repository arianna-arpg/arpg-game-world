# Repeatable Memory discovery and awakening

This is an experimental progression economy. Prices and distributions are
starting points for playtesting, not settled balance.

## Player loop

- **Day-1 Starting Repertoire & The Wayfarer's Repertoire (`src/data/foundationalArts.ts` + `src/meta/foundationalArts.ts`):**
  - Every account begins with **20 Day-1 Unlocked Arts** (`INITIAL_UNLOCKED_SKILLS`: the 9 derived starter-class bar Arts in `STARTER_SKILLS` plus 11 `DAY_ONE_FOUNDATIONAL_SKILLS` including `life_flask`, `mana_flask`, and 3 STR / 3 DEX / 3 INT cross-archetype foundations) and **32 Day-1 Starting Inscriptions** (`STARTER_SUPPORTS`, ensuring every Day-1 Art has multiple honest, compatible Inscriptions from minute one; high-ceiling multipliers like `spell_echo` remain in Vault Banners).
  - **The Wayfarer's Repertoire** adds **24 single-run early-growth Art goals** (`FOUNDATIONAL_ART_GOALS` — 8 STR, 8 DEX, 8 INT) earned naturally during early play (reaching `FOUNDATIONAL_ARTS_CFG.levelMilestone` — currently Level 3 — on a character of that triad for `sunder` / `talon_rake` / `spark`, combat deeds, blocks/evades/heals, wild-zone exploration, first Crowned/Boss kill, and first Bounty/Quest) with zero Mortal Essence cost.
  - **Non-Retroactive Triad-Matched Recall Delivery ("Show, Don't Tell"):** Completing a Wayfarer's Repertoire goal in a living run spawns zero extra Memory items and zero HUD banners, and progress never carries across runs. Instead, once a goal is fulfilled in the current run (`World.foundationalArmedAt`), only a Memory **newly gained or received at or after fulfillment** (`RoughMemoryUnit.q >= armedAt` — including a Rough/Preformed Memory earned from that completing Bounty, Quest, kill, or vendor purchase, while pre-existing inventory or ground Memories remain ineligible) whose recall skill roll hits that goal's attribute triad grants that exact Art and permanently unlocks it into the account's drop pool (`World.recallMemory` -> `claimNextFoundationalArtForTriad`). When new units stack onto a pouch containing older pre-existing units of the same provenance group, recalling that group consumes the post-fulfillment unit first so players never have to burn through old stacked Memories. Rough Memory Inscription rolls (`!wantSkill`) and explicit boss/quest promises (`unit.g`) are never intercepted, preserving early Inscription flow. Dying before recalling a newly gained matching triad Memory leaves the Art locked so the goal must be both fulfilled and recalled in a living run.
  - **Strict Banner Separation:** All 35 Foundational Arts (`11` Day-1 + `24` Wayfarer's Repertoire) and 32 Starting Inscriptions are excluded from paid Vault `memory_discovery` draws and `MEMORY_BANNERS` (`FOUNDATIONAL_ARTS_CFG.excludeFromVaultDiscovery`), while still participating normally in Art Awakening once Proven + Legendary obtained. Goals and live progress are inspectable in **Codex → Arts & Inscriptions → Foundational Goals** and on the Vault's **Memories & Power** shelf.
- **Discover a Memory** costs 30 Mortal Essence. Each completed purchase
  permanently adds one previously locked skill (Art) or support (Inscription) to
  the account's find/selection pool. Opening the Vault automatically attunes the
  top active **Debut/Special** or **Weekly Memory Banner** (`src/data/memoryBanners.ts`
  + `src/meta/memoryBanners.ts`), while **The Unbound Archive** remains selectable
  at all times for uniform 1× baseline draws.
  - **100% Playstyle Coverage:** Curated Playstyle Banners cover 100% of all
    non-starter, non-foundational discoverable Arts and Inscriptions in `memoryCatalog()` (validated
    in `src/data/validate.ts`), and the **Memory Banner Schedule** includes live
    search + full roster previews so players can see when any playstyle or Art
    rotates in.
  - **Tunable Cadence & Resonance Dials (`MEMORY_BANNER_CFG`):** Both the
    escalation / guarantee curve (`resonanceShares: [0.55, 0.80, 1.0]` — 55% →
    80% → 100% Guaranteed Featured across Banners) and the concurrent weekly slot
    count (`weeklyActiveCount: 1`, expandable to `2` or `3` without overlap) are
    explicitly designed as playtest tuning dials.
  - **Shared Investment & Discovery-Only Scope:** Partial Mortal Essence
    investment (`Account.invested.memory_discovery`) is shared across all Banners
    so weekly rotations never strand invested Essence. Banners apply strictly to
    Memory Discovery (`memory_discovery`). Active Featured Banners are promoted on
    the main front-page menu once the Vault opens, while the **Memories** ribbon sits
    first in the Vault (`Memories → Classes → Town → Events`), the `Memory reveals`
    (`Cinematic` / `Instant`) preference lives in the Vault footer, and **The Unbound
    Archive** embeds the full `Discover a Memory · Pool & Odds` browser directly inside
    its stage.
- **Art Awakening (Play + Legendary Convergence):** The 90 Mortal Essence Vault Awakening
  purchase is retired (`MEMORY_UNLOCK_CFG.secondary.vault = false`); any partial legacy
  investment transfers automatically to Discovery. Awakening is now earned in play through
  two independent converging account receipts plus the Odyssey 2 account milestone:
  1. **Proven (`Account.memoryProven`):** Reach **Skill Level 5** (`provenLevel`) with the
     Art on any rarity. This proves the Art, unlocks its Legendary drop eligibility, and
     opens Brandt's Standing Order commissioning (after Odyssey 2).
  2. **Legendary Obtained (`Account.memorySecondary`):** Obtain a Legendary copy of the Art
     via wild/Memory recall drop, **Sacrificial Font `5 Rares → Legendary` merge** (allowed
     even before Level 5 as a dormant receipt), or Bounty/Quest reward.
  - **Rarity-First Curated Legendary Pool:** Skill Memories and direct drops roll rarity
    first on a dedicated `'rarity'` seed lane. Legendary hits draw exclusively from the
    account's **Proven Arts**, weighted toward currently equipped Proven Arts
    (`equippedLegendaryWeight: 4`, stacking with Rough Memory `kitMult`). If the Proven pool
    is empty or a Preformed Memory's chosen attribute facet has no Proven Arts, rarity steps
    down to **Rare** to honor the player's choice.
  - **Invisible Passive Parity:** While an Art is unawakened, earning level-band points
    (`5 / 10 / 15 / 20`) silently allocates them into the tree's authored
    `empowermentPassive` node(s). When the Art later Awakens, those ranks remain intact and
    visible in the tree (adjustable at the Sacrificial Font as normal), and subsequent band
    points stay free. If an Art newly Awakens while already at Level 20 with `0` free points,
    a one-shot `.tut-glow` highlights its tree link until opened for the first time.
  - **Brandt's Shelf:** Skill commissioning opens at Proven (Level 5), while Brandt's shelf
    and commissioned deliveries cap unawakened skills at **Rare** (`brandtRareCapUntilAwakened`)
    to feed deterministic Font merges without handing out free Awakenings.
- Both purchases repeat while eligible results remain, never return duplicates,
  and save partial investment. One held press completes at most one purchase.
  The Vault presents a skippable reveal and retains the last result on the card.
- Class discovery grants exactly its current starting bar and a small authored
  selection of related supports. The wider skill school stays in Memory discovery.
  Unlocking selection still requires the separate free Vault click. Discovery does
  not awaken skills. Class mastery keeps its existing alternate-kit role and costs.
  Existing accounts retain previously granted skills and supports.
- Supports share discovery's pool. They have no legendary rarity or skill trees
  today, so the secondary draw initially contains skills only. After Odyssey 2,
  supports retain the commissioning threshold of three genuine finds.
- Awakening satisfies a skill's commissioning knowledge requirement; the vendor
  service, reach, stock availability, level brackets and actual roll odds still
  apply. A Vault-awakened skill can be commissioned without first finding copies.

Skill level requirements and point budgets still apply after awakening. Unawakened
trees have no player-facing preview, point bar, count, button or attention pip.
Direct opening and spending are both refused; stale panes close. Level-derived
points appear once the skill awakens, without losing earlier skill levels.
Previously allocated nodes are preserved, but further investment needs access.
Basic casting, skill leveling, normal support sockets and existing loot rarity
are unchanged. There is no separate prestige implementation yet; future prestige
actions can use the same secondary-access predicate.

## Data and extension

### Reveal and quality of life

The default **Cinematic** setting opens a short Memory reel, then a full result
with the existing skill artwork, authored description, tags and the entitlement
just earned. Skills can play through the shared live showcase engine, offline
and always matching the build. Supports show their own description and socketing
purpose; they are not misrepresented as independently castable skills.

- Clicking anywhere in the animation, **Skip reveal**, or Escape advances directly to the saved result. A second Escape
  returns to the Vault. The controller's ordinary confirm/cancel pointer works
  through the same controls. Held keys and double-clicks cannot skip and then dismiss or purchase again at once.
- **Reveal another memory** / **Invest toward next memory** on a new result continues
  directly from the reveal modal without backing out to the Vault shelf. When your
  remaining Mortal Essence covers the next unlock, it buys one more immediately; when
  leftover Essence falls short of a full unlock, clicking pours all remaining Essence
  (and holding pours incrementally with a live progress bar) straight into the next
  Memory's saved investment; when `0` Essence remains or the pool is exhausted, the
  button disables with an explicit reason. Every activation uses the ordinary Vault
  investment authority, updates the underlying Vault in place, and saves.
  Tier-specific action copy lives in `MEMORY_REVEAL_CFG`.
- **Instant** unlocks immediately with the existing notification. Choose it on
  the Memory shelf, in the reveal's “Use Instant next time” checkbox, or under
  Options → Display & motion → Vault Memory Reveals. The preference persists. Switching
  while viewing a result makes subsequent repeat purchases show their result
  immediately, keeping the continuation controls available.
- **View last discovery/awakening** reopens the latest receipt for that purchase,
  including after a reload or an exhausted pool. It never spends or grants.
- **Pool & odds** lists the current eligible catalog with its actual normalized
  weights, search, kind filtering and paged results. Filtering never changes the
  odds' denominator. Browsing costs nothing.
- Preview autoplay is independently saved and can be paused. OS reduced motion
  skips the reel and requires explicit Play. Failed, missing or slow previews
  leave readable result details and a working Return button.
- Focus stays inside the modal and returns to its purchase or review button.
  The underlying Vault is inert, stale purchase clicks are refused, and leaving
  the screen disposes timers, observers and showcase mounts. Layout scrolls on
  narrow or short windows.

`src/ui/memoryRevealConfig.ts` owns duration, card count/spacing, landing position,
input settle guard, preview wait, pool page size, default preferences and tier
presentation. `memoryRevealModel.ts` derives display data and odds from the actual
registries and generates a deterministic decorative reel from a receipt.
`memoryReveal.ts` owns only presentation and preferences; `memoryReveal.css` owns
its layout. No skill roster, rarity ladder, pricing or drop logic is duplicated.

The ordinary Vault investment path grants and requests saving **before** opening
the reveal. The reel never rolls gameplay RNG, spends currency or delays access.
Skip, replay, preview failure and interruption cannot change the selected result.
Only a completed purchase opens the reveal; partial investment stays on the card.
Prepaid overflow still completes and saves when the new payment is zero. A
cancelled short pointer press buys nothing. No account/save schema reset is needed.

### Economy

`src/data/memoryUnlocks.ts` owns `MEMORY_UNLOCKS` (purchase ids, tiers, labels,
descriptions, costs, per-entry category weights) and `MEMORY_UNLOCK_CFG`:

| Setting | Purpose |
|---|---|
| `weights.skill` / `weights.support` | Relative entry weights; zero removes a category from that purchase |
| `weighting` | Uniform entries or their authored drop weights |
| `excluded` / `weightOverrides` | Optional `kind:id` exclusions and multipliers |
| `secondary.kinds` | Which kinds use secondary access |
| `secondary.mechanics` | Independently gate trees, commissions and future prestige |
| `secondary.legendaryFinds` / `secondary.vault` | Field-only, Vault-only, or both routes |
| `legacyGemBundles` | Restore the old package shelf for comparison; defaults off |
| `showDebugCodex` / `debugCodexBypassesSecondary` | Retain/hide the debugging shortcut and control its secondary bypass |

The catalog derives live from `SKILLS` and `SUPPORTS`. Skills marked `noDrop`
or with zero drop weight, and zero-weight supports, are excluded. New eligible
definitions automatically join; no bundle list must be edited. Existing authored
drop-level restrictions still control when an unlocked entry can actually fall.
If experimenting with descriptions/odds, update the purchase's adjacent player
copy to match the experiment.

`src/data/powerProgression.ts` owns the configurable account milestones:
Vocations at Odyssey 1, Awakening (including all commissioning) at Odyssey 2.
Odyssey victories stamp `odyssey_stage_N` flags immediately on the account,
only in modes that earn account progression. These are depth receipts from
one campaign, never summed faction kills. Validated saved campaigns reconcile
receipts on restoration; new runs retain account access. Vocation chains retain
their class, level, site and step requirements after the first milestone.
Later power systems can use the same stage receipts; stages 3 and 4 currently
add no new system. Town purchases and Skill Grafting are unchanged.

`src/meta/memoryUnlocks.ts` resolves candidates, grants discoveries and secondary
access, and exposes the shared mechanic and commission predicates. The ordinary
Vault investment system owns payment. A typed `memory` row is repeatable, never
permanently Owned; persisted completion sequences distinguish a new purchase
from its predecessor, including during held investment. Empty pools hide their
purchase and reject stale actions without spending. Surplus stored investment
funds later explicit purchases, one result at a time.

`Account.memorySecondary` stores earned `kind:id` entitlements, including
dormant legendary finds. The shared access predicate applies the account
milestone before exposing any earned entitlement. `memoryReceipts` records the
last outcome and completion sequence per purchase. Existing discovered gems
stay discovered. Old package investments transfer once to discovery investment
on the normal account reconciliation path, preserving their full value. Existing per-skill receipts are honored retroactively. Saves predating those
receipts have no per-skill legendary history, so the old global legendary flag
cannot identify which skills to awaken. Historical account faction totals
cannot prove second-stage completion either; an extant saved campaign can. No account/run reset is required.

The field route uses `World.noteGemDrop`, the existing genuine gem-mint seam.
Opaque Memories awaken their skill when recalled and identified, not on preview.
Vendor gem sales, starter kits, discards and corpse transfers do not call it.
Modes that cannot earn account progression still cannot grant awakening.
An authored regional/fixed legendary outside the global find pool grants both
discovery and awakening, so the reward remains usable throughout the account.

During co-op, the host account controls this session gate, as it controls vendor
services. `memoryAccess` ships the host's verdict to remote render shells;
client accounts are not overwritten. Host-side tree spending remains authoritative.
Combat simulation fixtures open trees explicitly; progression probes clear that
fixture and exercise fresh-account gates.

## Grand Codex follow-up

Grand Codex remains available, explicitly labelled **Debug**, and by default
bypasses discovery, the Awakening milestone and secondary access. It is not the intended player economy.
Remove it from player-facing progression after these experiments; retain an
equivalent developer control. Review Skill Grafting's current Codex prerequisite
at that time. Already activated Codex accounts intentionally have no eligible
paid random draws while the corresponding bypass applies.

## Verification

- `npm run check`
- `npm run probe -- memoryunlocks` and the unlock, vendor, Memory, tree and menu probes
- `npm run sim -- run --suite smoke`
- `npm run build`, then `npx electron balance/memory-unlocks-ui.cjs`

The UI harness uses isolated saves and a hidden window (`--root <build>` accepts
an isolated build). It checks repeat clicks, cancelled pointers, partial/prepaid
investment, one draw per hold, click-anywhere skip, repeat purchases and their
costs/affordability/exhaustion, reel completion, live preview and failure
fallback, input/focus isolation, narrow layout, saved Instant mode, reduced
motion, replay, interruption/reload and the real skill-tree gate. Screenshots
land under `balance/reports/memory-*.png`. Also run `probe_skillshowcase.ts` and
`balance/skill-showcase-ui.cjs` when changing the shared preview lifecycle.
