# Damage number display

Options → Combat feedback → Damage numbers exposes six player-curated controls:

- **Combat Damage Numbers**: Master ON/OFF toggle (`Settings.floatKinds.dmg`, synced with Options → Notifications → Battlefield Text). Visual combat cues for blocks, evasions, parries, immunities, and hit caps remain governed by *Show, Don't Tell* and never emit prose captions.
- **Damage Number Size**: Dedicated slider (`Settings.damageNumberSize`, independent of global UI Scale) scaling Separate and Summed popups from 50% to 200% in 5% steps around a compact 100% default (`9px` world hits, `12px` crits, `8px` DoTs).
- **Damage Number Scope**: Filters which combat popups appear (`ALL`, `HERO & INCOMING`, `OUTGOING ONLY`, `INCOMING ONLY`).
- **Damage Number Display**: Defaults to **Separate** (one popup per payout). **Summed** maintains a running total above each target across uninterrupted hits and ticks.
- **Damage Effect Labels**: Appends the skill or effect name (`· Fireball`, `· Burning`), and splits Summed mode into per-effect lanes.
- **Floating Number Placement**: Keeps popups **Fixed** or shifts them to **Avoid Bodies**.

## Visual & Typographic Grammar

- **Skill-aligned damage-type palette** (`DAMAGE_TEXT_CFG.palette`, aligned with `VIS_CFG.castReadout.tagColors.palette`):
  - **Physical**: Alabaster silver-white (`#f4f5f7`)
  - **Fire**: Vivid flame red (`#ef6255`)
  - **Cold**: Crisp frost blue (`#69b7ed`)
  - **Lightning**: Arc yellow (`#ffe14a`)
  - **Chaos**: Violet-purple (`#c45ae0`)
  - **Untyped / Hazard**: Muted ember-rose (`#d87068`)
- **Predominant damage type**: Resolved from post-conversion, post-mitigation typed proportions (`mitigatedAmounts`, falling back to `receivedAmounts` or rolled `amounts`).
- **Cadence & critical hierarchy**:
  - **Direct hits**: Upright bold numerals (`42`).
  - **Critical hits**: Predominant damage-type fill color + `!` (`184!`), larger scale, and a brief 0.14 s impact pop (`1.22× → 1.0×`).
  - **Damage over time (DoT)**: `italic` bold numerals (`38`); critical ailments (`dotCrit`) combine `italic` posture with `!` (`38!`).
- **Health pools, shields & zero suppression**:
  - Combat popups report total mitigated damage dealt across health pools (`Life + Energy Shield + Ward + Absorb + Glass Cage`), while `HitResult.total` remains pure Life lost for leech, overkill, and combat deeds.
  - Wounds absorbed 100% by defensive shields (`0` Life lost) wear a crystalline ward/aether outer rim (`DAMAGE_TEXT_CFG.shield`).
  - Zero-damage outcomes (such as Ply-eaten blows) emit no `"0"` popup while preserving deterministic RNG draw parity.
- **Incoming hero wounds**: Remain unsigned (`42`, `95!`) in the incoming hit's damage-type ink, framed by a deep crimson outer outline and a subtle downward crimson chevron directly beneath the number (`DAMAGE_TEXT_CFG.incoming`).

## Adding damage feedback

Use `World.damageText(target, amount, color?, size?, source?, at?, jitter?, opts?)` for combat payouts, passing `{ amounts, type, cadence, crit, shielded, attacker }` in `opts` so predominant type coloring, DoT italics, `!` criticals, shield rims, Summed burst totals, and per-seat scope curation work automatically across single-player and co-op snapshots.

Run `npm run check` and the `damagetext`, `infostream`, and `combatcues` probes. For the in-client walkthrough, build to `balance/reports/damage-text-dist` and run `npx electron balance/damage-text-ui.cjs`.
