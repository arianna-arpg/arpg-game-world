# Gameplay text → visual cues: migration backlog

Refreshed 2026-11-25. Of the 41 tracked families, 29 have visual replacements awaiting encounter playtesting, seven still have open or partially replaced events, and five are broader information surfaces under review.

The player must be able to recognize a gameplay event and respond without reading a sentence or a combat label. Give a cue to the actual body, object, place and time involved. Its buildup, commitment, interruption and recovery should agree with the mechanic. Reusable, configurable visual families carry that information; captions are retired as their replacements become readable.

This updates the [August census](show-dont-tell.md). Its historical counts and permission to keep mutable combat cries are not the current standard. The newer rule in [CLAUDE.md](../../CLAUDE.md) takes precedence. Moving a caption into a notification feed or making it optional does not, by itself, meet the rule.

## December 18 · Combat symbols and visual inspection

[Open the searchable inspection list](../../balance/reports/gameplay-text-audit/remaining.html)
or [see combat symbol settings](cosmetics.md#combat-symbols).
Regenerate it with `node scripts/audit-gameplay-text.mjs --symbols --compare-main`.
Omit `--compare-main` without a local tracking ref. The source pass works
without either flag. The main comparison lists moved and added lines from
Git, separately from the working game. It does not check out or run that revision.

The combat-art scan included 1,606 source files and 797 candidate records.
Of 79 floating text and notice calls, 26 were readouts, 45 had existing
coverage or inactive fallbacks, six were shared handlers and two were
strategic news. Eight additional action checks share a refusal path.
The inspection list includes all 126 canvas calls, 67 direct recovery calls,
50 damage calls, 352 authored candidates, 27 announcement inputs and the
remaining labels, writers and panels. A match can be inactive or purely
informational. Runtime aliases, mods and combinations require encounter tests.

### Recovery review

All 67 direct calls to `healBy` produced an actual life increase in the
targeted simulations. The Recovery filter lists the paying tests. Some
conditions were staged directly in game handlers. Thirteen scenes were
also rendered in the game with floating numbers disabled. A separate sheet
isolates the 48 new meter designs. The remaining 19 routes keep their
existing signals, including passive regeneration on the life pool.

- War Cry plants Consecrated Echo at the cast position. Battle Standard
  uses the standard’s actual placement. All 26 compatible Arts produced
  one field each. A pulse marks a healing opportunity every half second.
  The recipient shows a mark only on a gain.
- Anointed Sentinels heals the caster once for 24% of maximum life at base
  strength and cleanses up to three debuffs even at full life.
- Soul Relay retains its defensive grant at full life without a healing flash.
  A fractional top-off still lights the meter without displaying a rounded zero.

Run `node balance/recovery-trace.cjs` for the payment evidence and
`node balance/debuff-coverage.cjs --recovery-pass` for both sheets, then
rebuild the inspection list with the command above. The evidence matches
file, line and payment statement. Repeat the trace after gameplay changes.

### Affliction comparisons

The review pairs twelve individual effects with their former notch treatment,
then runs six overlaps. Both sides use the same controlled application times
with floating numbers disabled. At 20 frames per second the capture checks
54 samples of life, stacks and remaining duration per encounter. The tests
stage statuses on a player. They do not certify every possible attacker or
map source. The chain heights, terrain fragments and number of loose threads
were adjusted after inspecting the first captures.

The control and threat course adds 22 individual comparisons against the
original soft vignette and six overlaps. All use the same 54-sample check.
The grabs use the normal seize and release path. Rooted uses four alternating
inputs. The spell, weapon and movement restrictions each meet a matching
Art on the bar. The exposure and gaze clips stop at seven stacks. The probe
also tests conversion and modified stack caps. Powder Charge takes a second
deposit on the first timer. The glass prison times out intact.

The movement course adds 25 individual conditions and eight combinations.
Ten of these encounters cross real temporary regions using the ordinary
mover. For these pairs the course matches the starting position, input,
ground, goal and 64-sample clock. The two paths diverge once the slowing
rules change. The other pairs match life, status, position and speed
traces throughout. Creature traits are staged on a hero for inspection.

In Swimming the old half-second overlap took a speed of 200 through
140 and down to 56. The new crossing goes from 140 in the shallows to
80 in deep water and straight back to 140. The last contact starts the
release. The previous design remains available alongside the earliest
soft vignette on each revised crossing.

The stack course adds seven individual conditions and six combinations.
The 64-sample checks match life, duration and stacks on both sides and
require each effect to reach its natural cap and clear. Lodged Splinters
builds to thirty in volleys and sheds the oldest first. Each test exercises
real status application with staged timings. NPC-only conditions on a hero
are a rendering test, with natural availability a separate question.

The timing, recovery and visibility course adds twelve singles and six
pairs. The crowd course adds five more comparisons, from three designs
at one height through twenty at once. Both sides use the same native
effects, timers and applications. The comparison switches off adaptive
placement and keeps the original full-strength body markings. Check the
twenty-condition clip at 1.70 seconds as eighteen conditions clear.
The crowded catalogue test in `--rim-pixels` checks occupied pixels
and the clear centre at three sizes. It is a render stress test.

The marks, carriers and curses course adds fourteen individual treatments,
nine overlapping sets and one Gravebloom summon. Individual comparisons
apply timed statuses to the hero, including creature traits, to isolate
their edge art. In both Exposed cases the hero takes damage through the
stamped life interval. The separate Gravebloom cast checks that the bud
appears on the skeleton, the burst hits a nearby enemy and the summoner
gets no Blooming edge. The target is staged beside the summon after it
chooses its spawn point. Both recordings keep floating text off.

The legacy vignette course covers six more conditions. These had explicit
screen settings but no motif, so the renderer still drew generic notches.
The audit checks the resolved shape for vignette effects. Frost, spin,
pall, stars and darkness use their own rendering paths. The eleven pairs
include Queasy becoming Retching, Beheld becoming Seen and Disoriented
becoming Widdershins. Each transition comes from the real final stack.
Only the initial conditions and their timing are staged.

Use `node balance/debuff-coverage.cjs --rim-before` and then
`node balance/debuff-coverage.cjs --rim-after` to regenerate the pairs.
The first course forces the old material on the same live definitions.
Extend the gallery with the resulting `rim-*.encounter.json` files using
`scripts/build-combat-popup-review.mjs --extend`. Add
`--gallery-dir=<directory>` to the source audit to update a companion
`remaining.html` after assembling the gallery. Only paired clips are linked.

The fire and Impale course covers nineteen individual conditions and
twelve combinations. Both clips stage the same applications and check
life, stacks, power, damage, stored fractions and timers. Each typed
Impale receives a nonmatching hit then a matching hit through the combat
resolver. The mixed case discharges two spikes selectively. Five other
banks expire together without dealing damage. The Scalded comparisons
separate terrain steam from a wet target taking repeated hits.

The last eleven conditions keep their corner, orbit or wash effects and
add individual side art. The 25 comparisons in **Freeze, stone, fear and
the senses** include four thresholds, eleven single conditions and ten
overlaps. The final application goes through the normal buildup rule.
The Widdershins test repeats the same movement input during and after
reversal. Petrification pauses other status timers, so the mixed tests
allow the other effects to clear after the statue breaks. The camera
disables optional frame holds on both sides to compare the motion.

### Combat popup coverage

All 128 registered conditions have HUD glyphs and individual side designs.
The review includes 206 paired clips. These verify the staged applications
and selected interactions. They do not cover every source or combination.

Select **Direct text** in the review to inspect the scan separately.
It filters the source rows inside each group and preserves the existing
dispositions and shortlist. Of 53 direct sites, 45 are covered or inactive,
six are shared delivery functions and two are intentional news messages.
**See caller checks** opens the evidence from the `--symbols` pass.
Puzzle speech, kill notices, hollow captions and combat cries currently
have no typed consumers. The one kill-text call follows an early return
used by all four registered event payouts. Three of the eleven action
refusal inputs use callbacks. The other eight handle payment, casting
or storage. The current cast seal has no line, the Reliquary routes to its
account controls, and callers check funds first or supply local feedback.

The caller check follows typed references in the game source and flags
unreviewed uses for inspection. It cannot establish reachability through
dynamic scripts or prove the guards inside known functions still hold
after gameplay changes. Check those branches again when editing them.
The comparison with GitHub main lists changes separately. The gallery
captures reflect the combat-art checkout.

The two breach finishes have no label. The island and quay names are
navigation aids. The Art initials belong to the disabled-art option and
the stack count is intentional. Fourteen front messages and five authored
event messages have registered arrival art. These are registry checks.
Poxrot uses its planting animation and the news log. Preserve the shared
text fallback for content without art.

The automated checks exercised 1,353 Art definitions, 547 supports and
486 conditional cases. They measure routing and activation. Readability
under overlap, co-op camera positions and every possible loadout still
need visual playtests.

## December hotbar and combat popup review

Quick-time Art sequences now show the next bound input and the remaining route over the casting slot. A successful beat checks off, a missed route strikes through, and the lower rail carries timing and native/Kata progress. Support counters keep their own rows. Earned Leyden discharges draw the elemental siphon, reserve discharges draw returning bell rims, and an ordinary strike uses its normal release. Flask gains and intermediate hold-objective progress now read from their corresponding bank or fixture.

[Open the combat popup review](../../balance/reports/combat-popup-review/index.html). Search by wording, mechanic or source. Each entry identifies its delivery route, available variants and the information a replacement should communicate. Recorded battlefield frames, native lettering samples, authored data and unresolved runtime values have individual evidence labels. Offscreen scout escapes and failing causeways are good playtest targets because noticing the event still leaves the player a directional decision.

To regenerate the review on the checkout under test, run the following commands in order. The input check takes the path to a built client as its first argument.

```sh
node scripts/audit-gameplay-text.mjs
node balance/debuff-coverage.cjs --popup-encounters
node balance/debuff-coverage.cjs --popup-plates
node balance/debuff-coverage.cjs --popup-live-frames
npm run build
npx --no-install electron balance/leyden-input-ui.cjs dist --review
node scripts/build-combat-popup-review.mjs
npx --no-install electron balance/combat-popup-gallery-check.cjs
```

### Colossus attacks and openings

Cindergait, Istral, Thessara and Orun each have one attack and recovery pair. Vhorun and Cragmaw each have three. A script phase owns its body part through `wornPart`. The ground pattern owns the footprint of the attack. The open posture lasts for the same phase that grants increased damage taken.

The paired `--colossus-cycles-before` and `--colossus-cycles-after` runs in `balance/debuff-coverage.cjs` follow the native scripts through their timed and health-gated transitions. They compare the registered strikes, ground positions, radii, fuses and camera tracks. Each attack also has a still of its complete pattern. The source archive groups recordings under their shared caption emitter, including distinct recoveries that originally displayed the same word.

### Rhizarch flowering

In the Seedbed Hollow, five pale petals open once at half life. The flower persists through healing. Gold stamens extend on the actual cast clock. Its 15% cast-speed modifier and Upheaval’s separate ground warning follow the existing gameplay rules.

Run `node balance/debuff-coverage.cjs --rhizarch-flowering` to capture a Cleave hit crossing half life and the Rhizarch’s next Upheaval with field text hidden. To keep an existing popup census and its original frames, run `node scripts/build-combat-popup-review.mjs --extend "<existing index.html>" balance/reports/combat-popup-review/rhizarch-flowering.encounter.json`. Open the Rhizarch entry under **Revised encounters** to step through the fight. The normal full rebuild also picks up encounter captures in that directory.

### Flooding vault, Hollow Choir and underfoot contact

The flooding vault shows the actual waterline around dry stone and breathable pockets. At each contraction a broken crest moves across the newly wet strip. The Hollow Choir opens its three cowls during its strafing impulse. A trodden Mudpot Skipper scatters silt, a Sand Scorpion sheds shell plates, and an Ant Trail leaves amber beads at the crushed segment. Damage numbers are intentional combat feedback and retain their existing options and placement.

Capture the original captions with `node balance/debuff-coverage.cjs --combat-batch-before`, then the revised encounters with `node balance/debuff-coverage.cjs --combat-batch`. Both use the same seeded fixtures and the game renderer. Supply the five generated `.encounter.json` files to the review builder’s `--extend` command alongside the existing gallery.

### Fracture pursuit and the Vanguard’s ranged stance

The six Fracture comparisons follow the Abyssal Seer, Vanguard, Horror and Tyrant, the Leyline Sovereign and the Riftborn Hellion in their native chambers. Five pursuit cues use the active movement impulse. The Vanguard’s fluted shell uses the latched half-life phase and stays open through healing. The six body parts are authored in `src/data/fractureStanceGlyphs.ts` and use the existing facing and co-op tell system.

Run `node balance/debuff-coverage.cjs --fracture-stances-before` followed by `node balance/debuff-coverage.cjs --fracture-stances`. The first course records the original caption and the second records the active stance at close and combat scale. Extend the gallery with the six generated `*-stance.encounter.json` files. These entries cover the pursuit impulses and the Vanguard’s stance change.

### Fracture boss health phases

The Abyssal Tyrant, Leyline Sovereign and Riftborn Hellion each change silhouette at 66%, 40% and 18% life. Each health phase owns its artwork through `BrainPhase.wornPart`. The host latches the deepest threshold crossed and guests use the same worn-part values. A boss can still show its short pursuit over the phase. The Hellion’s open mortars signal its artillery stance. Meteor Storm retains its cast warning.

Run `node balance/debuff-coverage.cjs --fracture-phases-before` and then `node balance/debuff-coverage.cjs --fracture-phases` to capture Cleave crossing each threshold in its Fracture chamber. Extend the review with the nine resulting encounter files. Each comparison includes the original popup, the preceding and active silhouettes, a combat-scale view, and the phase during and after pursuit. The archive distinguishes the Hellion’s “Brimstone Rain” from the Unmade’s separate use of the same wording.

### Reinforcement calls

The Warboss's skirmishers raise red spear pennants. The Prodder's gnashers leave clawed
pawprints. Each of the Ossuarch's shamblers lifts a split burial slab. The Toll-King's
iron jaws open around each new pressure plate. Each summon action selects its own
arrival artwork and can set its duration with `fxDuration` in seconds.

Run `node balance/debuff-coverage.cjs --reinforcement-before` followed by
`node balance/debuff-coverage.cjs --reinforcement-after`. Extend the existing
review with the four generated encounter files. Play comparison and the timeline
control both recordings together at the same simulation tick.

### Marshal, Amalgam and Countess thresholds

The Lich Marshal raises a bone seat and calls three skeletal guards at 60% life. At 25%,
grave-wind streamers replace the seat. The Flesh Amalgam sheds three oozes at 55% and
draws scutes over its back at 25%. The Vampire Countess sweeps her mantle back for the hunt
at 55%. At 25%, a jeweled fang collar marks her life-leech phase and three bats arrive.

Phase parts are authored in `src/data/warlordPhaseParts.ts`. Arrival marks are emitted at
the native summon placements. To record the paired Cleave crossings, run
`node balance/debuff-coverage.cjs --warlord-phases-before` and then
`node balance/debuff-coverage.cjs --warlord-phases-after`. Extend the review with the
six encounter files. The comparisons move from a fight-wide view to the settled form.

### Balor, Amanita, the Khan and the Unworn

Each first threshold marks the ground at the actual arrival sites. Balor’s four imps
open slag seams, the Sovereign’s three mushroomlings unfurl branching mycelium, and
the Khan’s two gorers press split hoofprints into the dirt. The Unworn’s mixed call
has two cues. The blades draw from crossed scabbards and the gauntlets open brass
knuckle plates. Each arrival fades independently.

At the lower thresholds, bloodfire runs into Balor’s wing roots, the Sovereign’s cap
opens to expose its gills, the Khan presents red horns, and the Unworn’s forearm
braces slide into fighting position. Damage and movement gains are identical on
Balor and the Khan. Their body shapes distinguish the two encounters.

Record the eight paired comparisons with `node balance/debuff-coverage.cjs --warhost-phases-before`
and `node balance/debuff-coverage.cjs --warhost-phases-after`. Pass the resulting encounter
files to the review builder’s `--extend` command. The armory comparison includes a
close-up of each kind of summon.

### Goblin Chief, Gnoll Howler, Formic Matriarch and False Sovereign

Each landing uses the size and position of the creature called. Hobnailed boots mark
the brutes and claw scrapes mark the prowlers. The Chief's riveted shoulders and the
Howler's raised hackles and exposed teeth stay visible during their final phases.
Formic workers push up loose soil. Soldiers emerge through a split, armored seam as
the Matriarch opens her cutting jaws. The soldiers' existing bond to nearby workers
continues to show which creatures reinforce them.

Both of the False Sovereign's calls bring harmless glimmerlings, so the same small
wingbeat follows each arriving insect. The summon action can attach its visual to the
summoned body with `fxAnchor: 'summon'`. Co-op resolves that body on the guest. The second call reveals the lamp on the faster caster.
Record the eight original and revised encounters with `--colony-phases-before` and
`--colony-phases-after` in `balance/debuff-coverage.cjs`. The combined phases have
separate inspection frames for the arrivals and the settled boss form.

### Deadwake, outbreak and regional thresholds

Gravemaw's jaw and the Pale Shepherd's crook distinguish flanking from faster casting.
The Bonelord swaps walking struts for pipes, Patient Zero trades running sinews for open
vents, and the Heartbloom trades spore trumpets for roots. Each change follows the
actual phase clock. Patient Zero's historical “Rupture” resolves to its own encounter
in the review, including the archive's runtime entry.

The Zephyrid Matron and Noctarch signal faster casting on the boss and mark each
arriving shrike or hound individually. Heat doubles retain their pleated mirage at
both Khagan thresholds. The Brood Sovereign distinguishes lancers taking wing from
burrowers breaking sand. The Coil Matriarch's hooded spitters carry their own
spectacle markings, and the Matriarch's final strike coil stays on the boss.

Run `node balance/debuff-coverage.cjs --regional-phases-before` followed by
`node balance/debuff-coverage.cjs --regional-phases-after` to record all sixteen
paired clips. The comparison records the hit and, when a boss is still finishing an
action, the later instant at which its phase actually begins. Use the resulting
encounter files with the review builder's `--extend` command. Set `POPUP_REVIEW_CASE` to an encounter ID to
re-record one comparison during art iteration.

## November field audit

[Open the full popup register by gameplay topic](../../balance/reports/gameplay-text-audit/popups.md). It lists each field emitter, the words or data expression it displays, its anchor, its source, and any adjacent named visual. The [source inventory](../../balance/reports/gameplay-text-audit/inventory.md) also lists authored messages and direct Canvas draws. Both files are generated locally by `node scripts/audit-gameplay-text.mjs`.

This pass retired 86 places that requested event captions: 59 direct field messages, 12 notices, ten routed puzzle prompts and five routed departure captions. One door call covered both opening and breaking, one terrain call served nine authored entries, and a single survival call repeatedly printed a warning for every affected body.

| What the player sees now | What previously appeared |
|---|---|
| A wooden panel pivots from its hinge, keeping its iron strap visible. A broken panel throws splinters and leaves two stubs. A flesh door dilates. A switched gate stays barred until its lever changes position. | “the door swings open”, “the door splinters!”, “held fast”, and lever narration |
| The stone gives at each breached entrance. The actual contents identify a cache, ambush, mineral vein, abandoned camp, shaft, stair, crypt or through-passage. A two-ended passage opens at both ends. Restored rooms show the resulting layout quietly. | Eight hidden-room or passage announcements |
| The road, court, stronghold and realm gates appear where they can be used. Completing a harbor defense opens and names its quay on the map. Encounter rims open and seal at the field. | Road, court, Regent, Necropolis, crusade, demon-rift, toll-gate and harbor opening or sealing captions |
| Refrain stones play individually and offer the answer together. A wrong note fractures, a missed pair loses its light, an uncatchable ice push marks the open edge, and a dug grave holds its glow. Solving a puzzle lights its nodes. | Ten puzzle prompts, including “listen…”, “the measure breaks…” and “the grave stands open”, plus the shared completion caption |
| Nine harmful terrain entries make contact at the affected body. At zero breath, bubbles rise from the body. At zero light, claws close in. The soul river draws a current down around its victim. The damage cues follow moving bodies and release when damage stops. | Bog, brine, sulphur, lava, blood, bile and snaring terrain captions, plus repeated “drowning!”, “the dark gnaws!” and “the river takes hold!” |
| Wells flare, dim and gutter. A wisp kindles or spills, a vent dweller sinks or breaches, and a burrow marks its actual eruption radius. Sky and pit falls show at the fall. | Well, wick, wisp, Geysermaw, eruption and fall narration |
| A bomber's fuse closes in. A rout breaks the actor's brace as it flees. Goad readiness marks the caster's weapon hand, a shatter uses its real impact, and summon, hatch, transformation, boss and lattice events show on their bodies. | “!!”, “Goad reset”, “SHATTER!”, “hatched!”, summon announcements and several scripted arrival and death captions |
| Travelers set out in formation, carrying their lanterns, cargo or banners. A fleeing creature marks its exit, a wisp gutters, and a passing serpent draws dust into the ground. The messenger marks its escape at the exit. | Eight notices about ambient marches and processions, and five captions narrating departures |
| Each Unsealing ward lights on defeat. The map tracks the seals, and the Regent's defeat marks its body. A closed fracture and a withdrawing coil clear at their actual locations. | Talisman and Regent notices, “Fracture Sealed”, and coil captions |

### Remaining popups worth testing first

| Where it happens | Example from the live source | What the visual must communicate |
|---|---|---|
| Bandit messenger spots a player | “SPOTTED! Stop the messenger!” and a second notice | Which scout saw the party, where it will flee, and when it starts moving |
| Goblins besiege Lastlight | “Return within … seconds to defend town” | Which settlement needs help, how long remains, and where to go while elsewhere |
| A causeway or pit becomes unsafe | “the causeway is failing — run!” or “the crack narrows — nothing below but stone” | The endangered ground, the safe foothold, and whether falling leads anywhere |
| A boss or creature changes behavior | “the throng stirs”, a brain phase's authored announcement, or a beast “is cornered” | Which body changes posture or attack, the threatened area and the response window |
| A local scene changes stakes | “an ambush — they want the goods!” | Who is attacking and which cargo or carrier they want |
| A spatial objective advances | “the altar feeds — …/…” | Which altar accepted the offering and how much remains before it opens |
| A skill or equipment effect changes | “the ledger closes” or “no mines placed” | Which effect has ended or which requirement prevented the action |

The topic register also covers ordinary dialogue, names, destinations, transaction details, quest progress, healing and item amounts. Those need a separate decision about information density. Damage numbers remain a player-configurable readout. Third-party UI can add text beyond these source routes.

## How to use this list

- **Partial** means some coverage exists, but captions or uncovered events remain within the family. It does not mean the family is complete.
- **Open** means the text path is confirmed and a replacement is proposed; visual coverage has not been fully evaluated.
- **Review** means an information surface needs semantic review, rather than automatic removal.
- **P1** covers immediate danger, openings and defensive outcomes; **P2** covers other combat events and environmental changes; **P3** covers broader information surfaces.
- IDs stay stable. For each implementation, record the chosen visual, data fields, removed emitters, validation and remaining gaps against that row. Mark **Done** only after playtesting the event without its caption.

The rows group related mechanics; the generated inventory contains individual candidate sites. Source links identify representative emitters and owning symbols, not every message in a family. Line numbers describe this snapshot and may drift; regenerate the inventory to locate the current source.

## Current position and combat-first queue

**Implemented, awaiting encounter acceptance:** GT-001–012, GT-017, GT-019–031, GT-034, GT-035 and GT-041.
These cover exhaustion, poise/guard/shell breaks, parry/reflection, defensive
outcomes, timing successes, critical riders, committed guard warnings,
coordinated maneuvers, cast interruption/fizzle, held readiness, reserve
depletion/venting, prepared payloads, consumed proc/rider material, weakpoints and breakable anatomy, feeding and restoration, companion ownership/taming/recovery, fields and remnants, armed outcomes, combination completion and source-linked wards. Their
individual rows link the implementation contracts and verification harnesses.
No row is marked Done solely because its automated checks pass.

**September implementation:** GT-026–029 gives companions attributable keeper
links and stance shapes, real taming preparation/outcomes, down/revival and
replacement motions, field creation/retirement and remnant body/HUD banks.
Existing collapsed bodies, revival clocks and emergence geometry are reused;
new recovery animations add no immunity or gameplay hold. Co-op endpoints
follow interpolated actors. Scripted boss arrivals remain in GT-013, and
general unavailable-action feedback remains in GT-038. See
[companion and recovery cues](companion-cues.md).

**Previous implementation:** GT-025 gives scavengers a real chewing posture,
consumed corpses/summons short source-to-recipient transfers, and Amalgam a
gathering mass. Actual resource ticks draw inward body and matching orb drops;
overmend uses shield diamonds. Full pools invent no refill, and failed/absent
meals invent no transfer. Shared profiles and all-actor co-op are covered;
encounter acceptance remains open. See [feeding cues](feeding-cues.md).

**Earlier implementation:** GT-024 gives health-window weakpoints matching body
seams and exact marked intervals on overhead/boss bars, plus life-orb rim marks.
Independent parts develop cracks, lose their component on a real break and leave
attachment scars; segment wounds remain on the struck coil. Separate component
meters track real pools without suggesting they are chunks of root health.
Damage now reads the live weakpoint window at each hit/DoT resolution. Shared
profiles, quiet removal, disarming, long tails and co-op are verified; caption-free
encounter acceptance remains open. See [anatomy cues](anatomy-cues.md).

**Earlier implementation:** GT-023 gives stored buffs and consumed riders material
charges and matching HUD gestures. Real stack spends release their material;
wound pops signal the actual bank payout, and invocation runes fold into their
delivered spell. Proc, rider, invocation and sequel name captions are retired;
recovery gestures require an actual gain. All actor kinds mirror the same
resolved banks/releases in co-op. See [proc cues](proc-cues.md).

**Earlier implementation:** GT-021 gives banked drinks corked vessels, ammunition
loaded chambers, and placed anchors/arrows persistent route markers. Completed
arrow sets expose their real trigger reach and committed path; HUD shapes match
the world state. Captions for priming, loading, arming and placement counts are
retired, along with redundant stream-start captions on primed releases. Co-op
mirrors paid ammunition and prepared geometry for all actor kinds. See
[prepared payload cues](payload-cues.md).

**Earlier implementation:** GT-020 replaces reserve-stage and vent captions with
one-time depletion collapses, continuous fuel anatomy and material recovery
vents. Damage-pool vents show their actual damage footprint and fuel-strip
exhaust on the player's HUD, including host-derived co-op state. No invented
radius shrink or early disappearance when a still-damaging owner is downed.
See [reserve cues](reserve-cues.md).

**Earlier implementation:** GT-034 closes completed combinations into matching
body/HUD gestures, using shared profiles and consume-aware progress. Both
floating and direct HUD name captions are retired; enemy/companion completions
now replicate to co-op too. See [combination cues](combo-cues.md).

**Earlier implementation:** GT-022 now has Doom's bank/fuse/rupture cues,
volatile readiness and venting, execution strokes, flattened cap impacts,
and Last Gasp's spent/recovering spark on the body and life orb. GT-035 links
ward sources to the protected body and armors its health bar; the last source
loss visibly breaks the ward. See [Doom cues](doom-cues.md) and
[combat threat cues](combat-threat-cues.md) for profiles, checks and captures.

**Additional implemented visuals:** simultaneous player bleed drips, burn
kindling, poison vignette and Doom hooks, with per-effect severity and shared
clutter limits ([affliction cues](affliction-cues.md)); lodged metal body spikes
and player screen-edge spikes for all Impale variants ([Impale cues](impale-cues.md)); Undead night emergence
and cancellation from committed scenery sites ([Odyssey](odyssey.md#undead-nights-and-scenery-risings)).
These are existing coverage, not additional unresolved caption families.
Last Gasp is a single rescue followed by a recovery cooldown; its visuals do
not imply an invulnerability window.

| Work remaining | IDs | Next implementation direction |
|---|---|---|
| Scripted combat and remaining action refusals | GT-013, GT-032, GT-038 | AI rule and phase instructions, scene steps and unavailable actions still need individual review. Summon arrivals and Goad readiness have native cues. |
| World danger and discovery | GT-014–016, GT-018, GT-033 | Messenger pursuit, siege, collapsing terrain, residual breakable/stir cues and the Titan trail. Trapworks, hostile terrain entry, resource underflow, doors and hollow reveals have native cues. |
| Broader UI/reference decisions | GT-036, GT-037, GT-039, GT-040 | Objective/wave progress, Odyssey news, numbers/identity, optional reference and operational messages. Trace meaning before changing these surfaces. |

For every implemented family, remaining acceptance includes caption-free
recognition in crowded combat, bright/dark terrain, lifecycle cleanup and
co-op readability. Keep profile overrides, universal fallbacks and optional
supplementary cues where a functional bar already communicates the mechanic.

## First pass: breath, breaks and defensive outcomes

| ID | Priority / state | Trigger and current text | Existing visual / proposed replacement | Source |
|---|---|---|---|---|
| GT-001 | P1 · Implemented; playtest pending | Retreat exhaustion prevents retreat during `aiWindedUntil`; the `winded!` emitter is removed. No armor debuff. | Inherited `WIND_PUFF` reads effort, then sustained gasps and forward slump from the actual catch window. `retreatTells` allows anatomy overrides. Real retreat/co-op/recovery probes and renderer captures pass; crowded encounter readability remains. | [Contract and checks](exhaustion-cues.md), [cue data](../../src/data/exhaustionCues.ts), [retreat gate](../../src/engine/ai.ts) |
| GT-002 | P1 · Implemented; playtest pending | Fumelung depletion applies `winded_gasp` (default 2.6 s vulnerability); its `out of breath!` note is removed. | Collapsed reserve-driven bellows, paired status-driven `VENT_GASP` puffs and deeper slump; refill restores the lungs. Custom duration, early cure, actual vent effect and rendered states are covered. Encounter readability remains. | [Contract and checks](exhaustion-cues.md), [cue data](../../src/data/exhaustionCues.ts), [Fumelung](../../src/data/monsters.ts) |
| GT-003 | P1 · Implemented; playtest pending | Brief slowing `winded`; its reference label remains. | `StatusDef.bodyCue` provides a knee dip and slower exhale throughout the actual status on players, monsters and minions. Generic sparkle disabled; expiry/early cleanse and co-op checked. | [Contract and checks](defense-cues.md), [status data](../../src/engine/status.ts) |
| GT-004 | P1 · Implemented; playtest pending | Poise break/rearm; `BROKEN!` and `POISED` emitters removed. | Bronze brace fractures, persistent split brackets while `poiseBroken`, then reassembly at actual rearm. Existing defense mechanics and proc events preserved. | [Contract and checks](defense-cues.md), [shared profiles](../../src/data/defenseCues.ts) |
| GT-005 | P1 · Implemented; playtest pending | Active/passive blocks, guard depletion and bash; `blocked`, `block!`, `guard broken!`, `shield bash!` removed. | Directional shield impact, outward break/recoil and forward bash motion. Held guard vanishes with the actual stance. Parry and advance release warnings remain separate rows. | [Contract and checks](defense-cues.md), [shared profiles](../../src/data/defenseCues.ts) |
| GT-006 | P1 · Implemented; playtest pending | Shell absorbs, breaks and reforms; `shell`, `SHELL BREAKS!`, `shell regrows` removed. | Universal shedding outer layer with `shellVisual` overrides: spiral fragments for snail/whelk and carapace plates for crab. Real coverage, pool and reform threshold drive gaps/regrowth. Unknown profiles retain the universal fallback; anatomical shells now replicate to co-op. | [Contract and checks](defense-cues.md), [profile data](../../src/data/defenseCues.ts) |
| GT-007 | P1 · Implemented; playtest pending | Successful parry; `PARRY!` removed. | Weapon-edge teeth show the exact opening, a cross marks incoming contact, and real reflected projectiles carry return chevrons. Innate/stat-granted windows, off-axis contact and co-op checked. | [Contract and checks](combat-outcome-cues.md), [profiles](../../src/data/combatCues.ts) |
| GT-008 | P1 · Implemented; playtest pending | Resolved `evade`, `immune`, and ailment `resisted` captions removed. | Sideways body echoes, an intact barrier, and diminishing outward fragments use distinct geometry. Ailment refusal does not hide damage from the underlying hit; taming rejection remains separate. | [Contract and checks](combat-outcome-cues.md), [painter](../../src/render/vis/combatCueLayer.ts) |
| GT-009 | P2 · Implemented; playtest pending | Perfect/flawless press and release, and spark success captions removed. | Four/eight/three corners snap at the actual casting edge along committed aim. Existing bonuses remain; failed timing and repeated presses cannot replay success. | [Contract and checks](combat-outcome-cues.md), [cue helpers](../../src/engine/combatCues.ts) |
| GT-010 | P2 · Implemented; playtest pending | `crit mend!`, `crit affliction!`, `aftershock!` removed. | Rounded inward mending, angular ailment barbs and ground cracks distinguish outcomes. Quiet ticks remain quiet; fissure impact matches its real center and scaled radius. | [Contract and checks](combat-outcome-cues.md), [profiles](../../src/data/combatCues.ts) |

**First implementation:** GT-001/002 now use the reusable exhaustion rows in
`src/data/exhaustionCues.ts`; `winded!` and Fumelung's `out of breath!` emitters
are retired. The first follows effort and the actual retreat catch window;
the second follows `winded_gasp` alongside reserve-driven collapsed bellows.
`MonsterDef.retreatTells` supplies anatomy overrides. Lifecycle/co-op probes
and a hidden renderer harness cover the replacements; encounter readability
playtesting remains before marking these rows Done. Details and checks:
[Exhaustion cues](exhaustion-cues.md).

**Second implementation:** GT-003–006 now have reusable body/defense cues,
including a universal shell fallback and anatomy-specific profiles. See
[Body and defense cues](defense-cues.md) for authored fields, removed emitters,
validation and remaining playtests.

**Third implementation:** GT-007–010 use configurable combat-outcome profiles,
with resolved parry readiness and real reflected-flight markers in co-op. See
[Combat outcome cues](combat-outcome-cues.md) for the contract and checks.

**Fourth implementation:** GT-011/012 replace committed guard-release and
coordinated-plan captions with live warnings. See [warning cues](warning-cues.md).

**Player-directed fifth slice:** [Player affliction edge cues](affliction-cues.md)
now give harmful statuses independent simultaneous material layers: blood drips,
kindling, poison haze and curse hooks, each scaled by its own pressure. A shared
clutter budget retains all families; low-life stays separate. Universal fallbacks
and comfort settings remain.
Implemented; encounter comfort/playtesting pending. This extends existing
status visuals rather than claiming another caption migration is complete.
Supplementary cues remain optional where an arming bar already carries the read.

**Casting slice:** GT-019 now uses outward interruption fragments, inward
fizzles, stable full-hold silhouettes and a splitting/reclosing concentration
frame. Failed gathers share the fizzle instead of a refusal caption. See
[Cast disruption and held readiness](casting-cues.md) for reusable profiles,
co-op completion gauges, checks and remaining acceptance.

**Remaining announcement slice:** GT-013 AI/script announcements require trigger-by-trigger
classification; then GT-014/015 messenger and siege warnings with offscreen discoverability.
Do not turn off all combat text globally as a shortcut.

The three Winded mechanics must not be collapsed into one new status. Similarly, poise break, guard break and shell depletion remain distinct mechanics even if their drawings share configurable pieces.

## Warnings and counterplay: preserve the advance signal

| ID | Priority / state | Trigger and current text | Proposed visual / constraints | Source |
|---|---|---|---|---|
| GT-011 | P1 · Implemented; playtest pending | Committed AI guard release; `Bash incoming!` removed. | Live backward body/shield load and a fixed sector use the actual bash geometry, windup and committed facing. Pressure, break, stun, death or cancellation clear the threat; radial/inverted/support cases and co-op use the same read. | [Contract and checks](warning-cues.md), [shared geometry](../../src/engine/warningCues.ts) |
| GT-012 | P1 · Implemented; playtest pending | Shared plan and roster-specific signals, plus `Regrouping`, removed. | Six configurable body/leader gestures prepare native formation movement, soften during commitment and fold down during real recovery. Unassigned conductors remain attributable; ineffective assignments stay quiet. Disruption and co-op cleanup are covered. | [Contract and checks](warning-cues.md), [profiles](../../src/data/warningCues.ts), [planner](../../src/engine/encounterCombat.ts) |
| GT-013 | P1 · Partial | Fuse, rout and squad panic exclamations retired. AI rules, impulses, phase and scripted announcements still emit. | The fuse uses its replicated timer. Routed bodies shed a broken brace and follow their actual retreat. Further shocks extend the rout quietly. Trace remaining phase and attack warnings individually. | [AI](../../src/engine/ai.ts), [AI actions](../../src/engine/aiActions.ts), [world](../../src/engine/world.ts) |
| GT-014 | P1 · Open | `SPOTTED! Stop the messenger!` and a second instructional notice. | Messenger visibly spots the player, turns toward its escape route, raises a dispatch/signal and runs. Mark its actual route/exit with the same faction visual language. Arrival/escape and interception need different outcomes. | [OdysseyRuntime.updateScouts](../../src/engine/odyssey.ts#L215) |
| GT-015 | P1 · Open | Goblin siege: return-within-seconds warning, town-under-attack notices, wave instructions and trade-closure text. | Distant alarm with a visible town/map signal; siege preparations progress, then attackers arrive and stores visibly suffer. Convey urgency without requiring the sentence or spoken instruction. Spatial indicators must remain discoverable offscreen; exact optional counters are a separate surface review. | [OdysseyRuntime](../../src/engine/odyssey.ts#L256) |
| GT-016 | P1 · Open | Collapsing terrain: `causeway failing — run!`, drift/wind/crack warnings and sky collapse lines. | Show the supported ground cracking, tilting, shedding debris or losing density at the actual unsafe tiles. Escalate with remaining support; make safe ground readable. De-escalate if rescued or stabilized. | [terrain events](../../src/engine/world.ts#L50843), [sky events](../../src/engine/world.ts#L50922) |
| GT-017 | P1 · Implemented, playtest pending | Native region entry, vent breach/submerge and repeat underflow captions retired. | Terrain rows select contact material. Meter rows select actor-local distress. Host damage timestamps drive co-op and recovery. Existing survival meters and the breath vignette show mounting pressure. | [Regions](../../src/world/regions.ts), [body painter](../../src/render/vis/survivalDistress.ts), [in-game checks](../../balance/world-moment-inspection.cjs) |
| GT-018 | P1 · Partial | Trapwork click, wire, plate and lever announcements retired. Legacy brittle and fixture stir hooks remain in the inventory. | The triggering mechanism gives the actuation cue. Pending rakes, moving riders, opened floors and operated gates carry the consequences. Brittle and emergence rows need individual review. | [Trapworks](../../src/engine/trapworks.ts), [trap layer](../../src/render/vis/trapLayer.ts), [probe](../../balance/probe_trapworks.ts) |
| GT-019 | P1 · Implemented; playtest pending | Cast `interrupted` / `fizzled`, brim `BRIMMING` and concentration `refocus!` removed; underfilled/unfinished gather captions also retired. | Outward fracture, inward falling motes, stable full-hold diamond and splitting focus frame follow real transitions. Completion bars remain; support-derived gathers and co-op share the resolved read. | [Contract and checks](casting-cues.md), [profiles](../../src/data/castingCues.ts), [resolver](../../src/engine/castingCues.ts) |

## Other combat and world events

| ID | Priority / state | Current examples / trigger | Proposed visual family | Source |
|---|---|---|---|---|
| GT-020 | P2 · Implemented; playtest pending | Reserve-stage/vent `note` emitters and damage-pool `venting!` removed. Legacy note fields remain silent. | One-time collapse on entering a depletion band; existing organs retain the continuous fuel read. Inherited steam/sap recovery tells follow the real vent window. Damage-pool flow shows its exact scoped radius and fuel-strip exhaust; co-op mirrors fuel, limits and footprint. Shared profiles, opt-out, refill/cleanse, partial ticks, downed hazards and cleanup covered. | [Contract and checks](reserve-cues.md), [profiles](../../src/data/reserveCues.ts), [shared resource read](../../src/engine/reserveCues.ts) |
| GT-021 | P2 · Implemented; playtest pending | `primed`, payload `armed`, `loaded`, arrow/anchor captions and primed-release stream captions removed. | Corked body/HUD vessels follow paid drinks; loaded chambers and functional pips follow actual ammunition. Placed diamonds/arrows retain preparation, expose the real window/trigger reach, and clear at release/expiry. Shared profiles and opt-out, socket-granted ammo, committed ambushes after unequip, all-actor co-op and cleanup covered. Borough villagers' unrelated `armed!` remains within the siege/encounter review. | [Contract and checks](payload-cues.md), [profiles](../../src/data/payloadCues.ts), [shared state read](../../src/engine/payloadCues.ts) |
| GT-022 | P1 · Implemented; playtest pending | `DOOM!`, `volatile!`, `CULLED!`, all five `capped` emitters and `LAST GASP!` removed. | Doom's bank/fuse iris and rupture; volatile vent readiness/release; execution strokes; open hit-limit brackets and flattened impacts; Last Gasp's spent/refilling body and life-orb spark. Real event gates, damage/credit, lifecycle and co-op verified. | [Doom](doom-cues.md), [other outcomes and checks](combat-threat-cues.md), [profiles](../../src/data/combatReadability.ts) |
| GT-023 | P2 · Implemented; playtest pending | Retired `${sdef.label} POPS!`, proc/rider names, invocation rule labels and terminal-sequel names. | Material-shaped stored buffs, consumed-stack and next-hit releases, matching HUD gestures and body runes. Pop cues occur at actual payout; recovery gestures follow real gains. Delivered skills retain their own visuals; all-actor co-op carries resolved banks/releases. | [proc cue contract](proc-cues.md), [profiles](../../src/data/procCues.ts), [shared read](../../src/engine/procCues.ts), [probe](../../balance/probe_proccues.ts) |
| GT-024 | P2 · Implemented; playtest pending | Retired `spot shattered!`, `SUNDERED`, `TORN`, `SCALE TORN` and `COIL TORN` emitters. | Stamped weakpoint intervals on overhead/boss bars and life-orb rims; active body clefts agree with live damage. Independent part pools, branching cracks, genuine break fragments and attachment scars; indexed segment wound pools/scars and existing hitbox shrink. Separate component meters retain order and distinguish anatomy loss from temporary poise breaks. Shared profiles, quiet removal, skill bans and all-actor co-op covered. | [Contract and checks](anatomy-cues.md), [profiles](../../src/data/anatomyCues.ts), [shared anatomy read](../../src/engine/anatomyCues.ts), [weakpoint semantics](../../src/engine/weakpoints.ts) |
| GT-025 | P2 · Implemented; playtest pending | `feeds`, `fed`, `devours`, `consumed!` and ordinary restoration-stream captions retired. | Real chewing, consumed-source transfers, held Amalgam mass and measured refill drops on body/resource orbs. Full pools, failed consumption and capped shields invent no gain. Primed releases retain GT-021 preparation cues; all streams show actual ticks. Shared profiles, opt-outs, co-op and hidden renderer checks are covered; crowded encounter readability remains open. | [Feeding contract and verification](feeding-cues.md), [feeding state](../../src/engine/feedingCues.ts) |
| GT-026 | P2 · Implemented; playtest pending | `marked`, `dominated!`, bond-break, stance and bond-response captions retired. | Actual keeper/life-bond links, chained thralls, distinct hunt/guard/heel shapes and paired outcome gestures. Pack links retain their authoritative source; Mark/Recall runes now mirror every actor. | [Relationships and verification](companion-cues.md) |
| GT-027 | P2 · Implemented; playtest pending | Claim, rejection and release captions retired. | Taming collar follows actual cast target/progress; lost focus strains it, rejection fractures it, success settles it. Release severs before existing quiet removal; it does not spawn a wild replacement. | [Taming contract](companion-cues.md) |
| GT-028 | P2 · Implemented; playtest pending | Companion/seat down/revive, Undying, respawn and Amalgam arrival captions retired. | Existing collapse/revive rings plus stir/rise/condense motions at real outcomes, with no added gameplay hold. Existing recovery immunity remains unchanged. Scripted boss introductions are tracked by GT-013. | [Recovery contract](companion-cues.md) |
| GT-029 | P2 · Implemented; playtest pending | `unraveled`, `BLOOM`, `miasma rises` and remnant captions retired. | Decay collapses the actual dying body; real Bloom and curse fields use resolved footprints. Retirement contracts once; remnant material banks and releases share body/HUD proc cues. | [Fields, remnants and verification](companion-cues.md) |
| GT-030 | P2 · Implemented, playtest pending | Goad reset narration retired. | The caster gets the wound-shaped readiness mark when the cooldown actually clears. Its hand mark follows the real prepared buff and clears on spending or losing it. | [Challenge resolver](../../src/engine/challenges.ts), [Goad probe](../../balance/probe_goad.ts) |
| GT-031 | P2 · Implemented, playtest pending | Ordinary, broken and switched doors, native hidden-room reveals and local gate openings. | Hinge and fracture clocks travel with the door ID. Silent restore draws the final pose. Each revealed seam, furnished room, shaft, stair or passage is at its real location. Destination identity remains available. | [Door painter](../../src/render/vis/painters.ts), [timing](../../src/data/worldMoments.ts), [hollows](../../src/data/hollows.ts), [hollow probe](../../balance/probe_hollows.ts) |
| GT-032 | P2 · Partial | Native summon captions, several boss arrival/death captions and the Fallen Star shatter retired. Scene start/step announcements and brood/nest progress still emit. | Summons appear at their resolved spawn locations. The broken lattice sheds rays. Remaining scene rows mix local drama with offscreen news and counters. | [Scenes](../../src/engine/scenes.ts), [summons](../../src/engine/aiActions.ts), [kill events](../../src/engine/killHandlers.ts) |
| GT-033 | P2 · Open | Titan `The wake of … Follow the devastation.` | The existing terrain wake should form the discoverable trail: consistent direction, scale and material disturbance, with a visual point of entry if the trail begins offscreen. | [TitanRuntime.update](../../src/engine/titans.ts#L169) |

## Surfaces outside ordinary floating text

These are part of the audit, not automatic exceptions to the law. Active gameplay instructions should move into visual signals. Optional inspection, identity, exact values, dialogue and device/error messages need separate decisions; deleting them indiscriminately would remove useful information without improving the action.

| ID | Priority / state | Surface found | Next decision / visual direction | Source |
|---|---|---|---|---|
| GT-034 | P2 · Implemented; playtest pending | Floating combination names and direct canvas name captions removed. | Matching body/HUD beat, weave, round and gather gestures close the actual pattern. New progress excludes consumed casts; shared profiles, opt-out, lifecycle and all-actor co-op covered. | [Contract and checks](combo-cues.md), [profiles](../../src/data/comboCues.ts) |
| GT-035 | P1 · Implemented; playtest pending | Boss-name `WARDED` suffix and dynamic ward-break announcement removed, including twelve authored notes. | Armor on the body and health bar, links/rings on the exact living tagged sources, and formation/breakup at actual gate transitions. Real life remains visible; joined co-op clients resolve source actors and clear removed links. | [Contract and checks](combat-threat-cues.md), [shared membership](../../src/engine/combatReadability.ts), [painter](../../src/render/vis/combatReadabilityLayer.ts) |
| GT-036 | P2 · Partial | Wave standards and objective pressure. | The wave threads and the five site animations carry the change in state. Preserve the objective name and exact progress. Other directions need individual review. | [objective cues](../../src/render/vis/holdSignal.ts), [wave HUD](../../src/render/vis/assaultStandard.ts) |
| GT-037 | P3 · Review | Odyssey onboarding, operation instructions, leader fall notices, expected readiness and hunt/siege news. | Split optional journal/reference information from immediate gameplay signals. Map/faction state should show progress and changed threats. Offscreen news needs discoverable spatial cues, not just removal of the feed. | [OdysseyRuntime.tell and callers](../../src/engine/odyssey.ts#L32) |
| GT-038 | P2 · Review; gathers implemented | Skill refusals, `cannot sustain`, `no mines`, interaction reasons. Underfilled/unfinished gather captions replaced by GT-019 fizzles. | Remaining: show the unavailable resource, absent deployables or obstructed target at the relevant control/object. Retain optional diagnostic details where useful; do not make the player read a refusal to understand action failure. | [Casting coverage](casting-cues.md), [sustain](../../src/engine/world.ts#L36353), [mines](../../src/engine/world.ts#L36977), [skill refusals](../../src/engine/world.ts#L57132) |
| GT-039 | P3 · Review | Damage/healing numbers, XP, gains, pickup/drop names, counters, exact resource values. | Review density and optional settings separately from mechanic captions. Item identity and exact values are not proven violations merely because the scanner finds text. Visual impact still carries the event. | [float kinds](../../src/world/bulletins.ts#L227), [drawTexts](../../src/render/renderer.ts#L7196) |
| GT-040 | P3 · Review | Status labels, hovered buff labels, tooltips, journal, dialogue, bind hints, device/error messages. | Preserve optional reference/identity and operational messages while auditing any active instruction masquerading as a label. `Winded` in a status definition is not an extra `winded!` event. | [status definitions](../../src/engine/status.ts), [buff hover](../../src/render/renderer.ts#L8076), [panels](../../src/ui/panels.ts), [combat-readability policy](combat-readability.md) |

## Puzzle interactions

| ID | Priority / state | Trigger | Visual family | Source |
|---|---|---|---|---|
| GT-041 | P2 · Implemented, playtest pending | All native riddle prompts and shared puzzle completion caption retired. | Refrain turn handoff, replay, refusal, falter, tempo break, paired timeout, ice refusal and grave depth use the affected nodes. The reward and inspection status remain available. | [Puzzle engine](../../src/engine/puzzles.ts), [authored kinds](../../src/data/puzzles.ts), [probe](../../balance/probe_puzzles.ts) |

## Existing systems to extend

- [TellSpec and tell sources](../../src/engine/tells.ts) already connect continuous values to body parts, posture and other visual channels. Use them for exhaustion, reserve depletion, preparation and recovery. Static decorative breath in a look is not evidence that exhaustion is communicated.
- [Status voices](../../src/engine/statusVoice.ts) and [their render layer](../../src/render/vis/statusVoiceLayer.ts) already replace many on-apply captions with family accents. These are not hundreds of missing text replacements. A short accent still does not communicate an ongoing state by itself.
- [Effect voices](../../src/render/vis/effectVoice.ts) and [combat voices](../../src/render/vis/cryVoices.ts) provide reusable flash rendering. The legacy `World.cry` wrapper still emits both text and an effect, but the refreshed scan finds no call sites. New cues use visual emission directly.
- [Ground rising](../../src/render/vis/groundRising.ts) demonstrates buildup, committed locations, emergence and visible cancellation for Undead nights. That path is already visual; it is not a new open caption-removal row here.
- [Snapshots](../../src/net/snapshot.ts) carry tell values, status rows and effect voices. Future continuous cues must use replicated state or derived tell values; remote clients cannot infer host-only AI timers reliably. Check joins/reconnects and ongoing-state visibility, not only new-event bursts.

## Make showing the default

Proposed implementation contract for each family:

1. Author its trigger and visual parameters through the existing data/registry systems. Reuse behavior across player, monster and companion where the mechanic is shared; choose appropriate materials/anatomy rather than putting human gasps on every body.
2. Draw an anticipatory cue only when there is something to anticipate. Match position, facing, reach, intensity and remaining duration to the actual mechanic. Do not invent an actionable danger where the event is only cosmetic.
3. Show the transition and, where needed, the sustained state. Recovery, interruption, death and removal release it cleanly. A brief shatter can announce a break; the player still needs to recognize whether the defense remains broken afterward.
4. Verify at normal gameplay zoom, on bright/dark terrain and in crowded combat. Shape, motion and silhouette carry meaning without color or sound. Optional generated/licensed audio may reinforce the cue but must not be the only signal.
5. Verify equivalent host/co-op meaning and gameplay invariance. Cover the owning mechanic with its relevant probe; inspect visual captures at warning, commitment and recovery. Test caption-free comprehension in play, not just that an effect object exists.
6. Remove all redundant captions for the covered trigger, including notices and data-fed variants, then update this row and regenerate the discovery inventory. Clean up comments that still instruct authors to emit a caption.

After the first migrations establish the pattern, add a reviewed regression guard for **new gameplay-caption emitters**. A raw total is not a sensible gate: wrappers, UI and data candidates overlap. Review new `text` / `cry` calls and `announce` / `note` fields by purpose; require a visual cue for new mechanics. Keep future exceptions narrow and explicit rather than blessing an entire notification channel. This guard is proposed, not installed by this audit.

## Repeatable discovery and snapshot counts

Run from the repository root:

```sh
node scripts/audit-gameplay-text.mjs
```

The [scanner](../../scripts/audit-gameplay-text.mjs) parses the TypeScript game sources. The [topic register](../../balance/reports/gameplay-text-audit/popups.md), [source inventory](../../balance/reports/gameplay-text-audit/inventory.md) and [JSON](../../balance/reports/gameplay-text-audit/inventory.json) are local reports. Regenerate them for the checkout under review.

The November sweep scanned **1,179 source files**. It found **301 direct field-text sites**, down from 360, and **138 direct notices**, down from 150. The expanded inventory also found the following routes.

| Route | Sites | What is included |
|---|---:|---|
| Puzzle prompts and combat cries | 0 native callers | Their extension hooks remain discoverable if a caller is added. |
| Other world announcements | 15 | Area occurrences, terrain, falling strongholds and encounter payouts. The scanner checks departure callers and omits silent arguments. |
| Odyssey dispatches and bulletin writers | 19 and 49 | The notice feed receives their resulting messages. |
| Action refusals | 114 | Reasons supplied by controls, skills, inventory and services. |
| Damage numbers and pickup feed | 36 and 9 | Exact figures and item identities. |
| World labels and panel toasts | 16 and 4 | Queued labels, nearby or hovered destinations, and Vault confirmations. |
| Authored text candidates | 589 | Selected literal, template and grouped fields. Some are unused or for reference. |
| Direct Canvas text | 132 | Shared text painting, HUD values, identity, objectives and optional readouts. |

These are source sites. A single template can express many events and a wrapper appears alongside its downstream delivery. A separate visual may live on the actor or in the renderer. The register records the adjacent effect only when it can establish that adjacency in the same block. Dynamic aliases, arbitrary DOM templates, third-party code and whether a conditional event occurs in a particular playthrough are outside source enumeration.

The court and mirror review contains eleven paired encounters. Four patrons show their material at the earned door threshold and along the contracting edge. Both kill-fed fields show their last time credit, and each hostile party reflection wears its own forming-glass cue. The clips use the same credited deaths, radius thresholds, clocks and camera paths in both builds.

The arena ward and grandstand comparisons follow three ward rituals through raising, a partial break and release, plus the Crusade’s two calls and the crowd leaving. Physical bindings reproduce the rolled seal count at the entrance and each seal. The final-release clips cut to the actual vessel. The crowd departure is recorded with the independent spoils and experience notifications hidden.

The Marrow Extraction review covers discovery, tapping, depletion and shattering for all seven node bodies in 28 paired encounters. The opened seam carries the rolled depth and temper. A wary draw points toward the nearest living defender, and a stronger fixation pulls inward faster. Settlement clips advance the native defense clock to its last seconds or kill the exposed node during the defense. Both builds use the same terrain, approach, clock and camera. The revised clips disable combat floaters and verify that the original emitter stays silent. Run `node balance/debuff-coverage.cjs --marrow-seams-before` and `--marrow-seams-after` to reproduce the pairs.

The borough review adds 33 paired encounters. The hearth's signal shows muster, assault, rescue and loss across all three settlement sizes. The raid camera follows a real first-wave raider, and the rescue clips follow living villagers taking their assigned exits. A separate approach clip checks the arming dwell. Twenty handoff clips cover eight gear categories, the first and final applications of all four essence channels, and four refusals. Each exercises the native arming panel as well as the field renderer. Reproduce the pair with `node balance/debuff-coverage.cjs --borough-before` and `--borough-after`. Settlement endings advance the native timer into its grace period or defeat the last villagers. Damage readouts and the settlement's HUD timer remain available during ordinary play.

### Bounty field outcomes

**Placement follow-up, December 12.** Keep the illustrated bounty and quest cues. Their current position near the hero is temporary. In the customizable objective tracker, let players choose and arrange tracked goals. Anchor each animation beside the corresponding visible quest or objective using its identity. Resolve the anchor at display time so moving or hiding a row, changing the layout or completing several goals together never points to the wrong quest. Review placement for untracked objectives and collapsed trackers separately.

Search for `contract-` in Revised encounters to see 45 pairs across 11 posting kinds. The scroll unfolds beside the player with the completed objective, harvested resource or other deed illustrated inside. Green wax marks a claim, cracked red wax a failed siege. The brass point gives the direction of the issuing board on the same map. A cancelled posting tears away without a pointer. News history keeps the original report. A new claim that coincides with an objective clear leaves the numeric XP line on its own toggle.

Run `node --require tsx/cjs balance/contract-review.cjs` for roster coverage, simultaneous completions, regression and rearming, and XP isolation. Record with `node balance/debuff-coverage.cjs --contract-before` then `node balance/debuff-coverage.cjs --contract-after`. The paired captures stage the final step of the posting in a seeded encounter. They use native field resolution and compare the visible cue with a control frame, with floaters and feed channels disabled on the revised side. They do not replay the full journey from acceptance to payout.

### Thresholds and innkeeper care

Search for `threshold-` in Revised encounters. The 52 comparisons cover nine Deepwinter ignitions, the two dimension gates, the Pit's XP-only entrance, two Immortal wakes and 38 innkeeper outcomes. Remote ice points from Lastlight toward the center of the new front, matching the map bulletin. The local QA ignition branches over the ground. The Hellgate splits basalt and the Firmament opens feathered arches. A sworn death turns a winged hourglass in the fade, then the chain breaks. A gold offering appears only for a paid tithe. The numeric payout follows the gains preference.

Mireille's tray uses the service results for life, mana, both kinds of charge bank and the experience blessing. The 31 combinations share five animated pieces. The tray is anchored at her counter and drawn after the room shadow, with normal visibility checks on the station. A welcome gift shows the actual parcel, and a traded-away flask never appears in a lesson refill. The existing teaching dialogue, inventory highlights and cooldown remain.

Run `node --require tsx/cjs balance/threshold-review.cjs` for the staged gameplay checks. Capture the same seeds in order with `node balance/debuff-coverage.cjs --threshold-before` and `node balance/debuff-coverage.cjs --threshold-after`. The review uses the real game renderer with the camera centered on the relevant place. It stages eligible cold terrain, the dimension handoff, a Pit descent, the respawn fade and the last step of a visit to Mireille. The paired sides share positions, resource trajectories and timing. The revised captures turn off feed and floating text, check for the old emissions and compare visible pixels to a control without the cue.

### Vestiges, Epitaphs and bench sockets

Search for `inlay-` under Revised encounters. The 50 pairs cover 14 first placements, 14 destructive replacements, ten awakenings, ten broken words and two chisel strikes. The upper strip shows the field. The lower crop follows the socket on the bag or equipped item, or the crafting button. A broken crest separates before the replacement settles. Replacing a stone with itself still spends it, without falsely re-awakening a complete Epitaph. The bench can also break a complete word by adding an empty socket.

**Availability on December 13.** 36 takes respect the current category caps. Wakeward, Still Waters and Held Breath fit. The 14 takes labeled Preview use test gear with extra sockets. Gravebound Choir and Herald of Dawn require three helmet sockets (cap two). Pyre Song, Wuthering and Scalding Grip require two glove sockets (cap one). Following Wind and Terrace Stair require two boot sockets (cap one). Decide whether to revise those recipes or the gear limits in a gameplay pass. The visual pass leaves both intact.

Run `node --require tsx/cjs balance/inlay-review.cjs` for coverage and action checks. Record with `node balance/debuff-coverage.cjs --inlay-before` followed by `node balance/debuff-coverage.cjs --inlay-after`. The comparison build reinstates the old popups in memory. These staged Lastlight transactions use the shared inventory handler or a bench click. The capture checks the composited panel, then samples its animation clock at 20 fps over native panel stills alongside the moving field camera. The revised side mutes floating and feed text and checks for retired calls. Regular inventory labels stay visible.

The local scan now has 124 direct sites to inspect, down four. It sets aside 26 readouts. The 83 potential refusal inputs overlap that queue. Inspect vendor purchases, equipping and salvage next. Keep amount readouts and actionable refusal details available.

### Merchants and standing orders

Search for `counter-` in Revised encounters. The 56 pairs cover 16 purchases per counter (eight equipment categories, four Arts and four Inscriptions) plus placing and collecting an Art or Inscription order at each of the two counters with holds. The anvil belongs to Brandt, the skiff to Cormac and the lift to the Delver. A scroll accepts the ordered face and the keeper’s stamp. On collection the same wax seal breaks before delivery. The sale follows the point of contact in the merchant panel even when the next ware moves into the old index. Exact prices, depth locks, shortage explanations and pickup preferences stay in their existing channels.

Record with `node balance/debuff-coverage.cjs --counter-before` then `node balance/debuff-coverage.cjs --counter-after`. All three keepers are staged at the same Lastlight stall. The test supplies funds, access, stock and a resolved shaft for the Delver. A reserved find is staged in its hold for collection. Each take clicks the real shop panel. The upper strip shows the field camera. Below it the game’s animation is sampled over native panel captures with a separate composited visibility check. Revised runs mute feeds and floating text and check the old calls are gone. Use `node --require tsx/cjs balance/counter-review.cjs` to check prices, stock, holds, refusals and random draw counts, and `node --import tsx balance/probe_vendorlocker.ts` for the longer reservation lifecycle.

The local scan now has 113 direct sites to inspect after retiring the eleven purchase and standing-order sources. Its 83 refusal inputs overlap that queue. It keeps 26 readouts separate. Restock messages, equipment changes, salvage and crafting remain candidates. Preserve quantity information and distinguish a counter refresh from a completed purchase.

### Salvage and craft expertise

Search for `salvage-` in Revised encounters. The 64 comparisons cover five former popup sites. Staged Lastlight runs place the hero at a usable station, supply eligible items and put the account one study point below the desired rank. Advanced families use a test account with unlocks. The upper strip follows the field camera. The lower strip samples the game’s actual animation over native inventory or station captures. A separate check verifies the live overlay in the window.

- 30 expertise gains show one family carving and the real rank cap. The last pip flares as it fills. Grafts can use the support’s own face. Other families can share a stat or damage tag, with a quill for unknown lines. This is a sample of families.
- 22 sweeps cover breaking and selling gear, Arts and Inscriptions. The hammer strikes at the bench and the scrap wheel turns at the vendor. Yield shapes follow the wallet. Particle volume is approximate. Hover the mode button for the exact result, including any additional rank changes beyond the two shown on an open spread.
- Eight granted Art cases split the original portrait into ash. A spent grant pays nothing. Four Memory sales show rough and preformed pouches, including the real confirmation for selling a stack of six.

Run `node --require tsx/cjs balance/salvage-review.cjs` for payouts, rank, lock, replay and random draw checks. Use `node --import tsx balance/probe_salvagemode.ts` for the longer lock and save lifecycle. Record with `node balance/debuff-coverage.cjs --salvage-before` and then `node balance/debuff-coverage.cjs --salvage-after`. The first build restores the original calls in memory. The second disables floating text and notice channels and asserts the old calls never fire.

The local scan has 108 direct sites to inspect, down five. It keeps 26 readouts separate. The 83 refusal inputs overlap the queue. Locked tiles and attempted bench breaks of Memory pouches have defensive handlers but the normal controls already prevent those requests. Treat these separately from live interactions. Next candidates include equipment changes, crafting a line and vendor restocks. Check fallback paths before counting them as player-facing text. For example, all five authored apparitions already supply a rise animation.

### Smithing, Communion and equipment changes

Search for `workshop-` in Revised encounters. These 78 Lastlight pairs cover three successful action messages. The split view shows the field above and the real station or equipment slot below. Before restores the retired calls in the comparison build only. After mutes floating text and notice channels and fails if the action still emits a popup. Station instructions, item names, costs and numeric readouts remain available.

- Smithing heats a blank on an anvil and burns the new family’s engraving into it. Communion opens a stone eye, reshapes the line and closes a shackle. A locked Oracle line cannot be rerolled again. It does not consume the separate sealed-affix slot.
- Each discipline samples the same 30 families as salvage, split equally between carried and worn pieces. The cut stones light from the weakest end of the affix ladder up to the actual result. The earlier book’s circles measure account expertise. These comparisons use the previous engraving vocabulary, including the fallback for unclassified families.
- Nine first equips and nine replacements use each enabled destination. The outgoing fitting opens on a swap. The new piece closes in its rarity colour. The animation follows the slot through panel updates and scales to the available space.

Run `node --require tsx/cjs balance/workshop-review.cjs` to check charges, line locks, equipment, displaced gear and repeat actions. Record with `node balance/debuff-coverage.cjs --workshop-before` followed by `node balance/debuff-coverage.cjs --workshop-after`. The course stages access, gear, expertise and funds. It drives actual strikes and rune movements on a deterministic clock. Clips focus on the result. Equipment uses the inventory double-click handler except for the occupied second ring, where the course submits the aimed drop request directly to avoid auto-selecting the first slot.

The scan now has 105 direct sites to inspect, down three. There are 26 separate readouts and 83 overlapping refusal inputs. All six current `slipAway` callers pass empty text. The direct count therefore overstates remaining visible popups. The Font’s merge, conversion and reset controls and the two vendor restock paths are good candidates to trace next. Keep conversion amounts in the panel and distinguish a stock change from a sale.

### Sacrificial Font

Search for `font-` in Revised encounters. Four success messages become five motions at the clicked recipe. The split view keeps the player and the station visible even when the row disappears. Hover the station heading for the last transaction on that seat. The detailed receipt keeps exact amounts when the animation has to limit the number of gems, branches or Inscriptions. Reduced motion holds the result and fades.

- 54 ordinary merges across 18 Arts show the input copies folding into violet fire. The portrait rises in its new rarity with the new socket count. Released Inscriptions separate from the Art.
- 18 legendary merges keep the chosen copy and its sockets on view as the donor joins it. Rank stones sit in a dark setting under the crown. Beyond ten ranks the setting shows a crest. The highest rank wins the tree and sockets even when another copy supplies the highest level. See Flame Arrow for this case.
- 18 resets spend the appropriate tier of essence and draw the invested choices back into the Art. Branches are schematic. Six exchanges cover both directions of each adjacent tier. The cuts echo the wallet glyphs. Three stones converge for a refinement and one splits into two on breakdown.

Run `node --require tsx/cjs balance/font-rite-review.cjs` to check results, costs, barred copies, retained investment, returned Inscriptions and rejected repeats. Record with `node balance/debuff-coverage.cjs --font-before` then `node balance/debuff-coverage.cjs --font-after`. The course stages an unlocked Lastlight character, eligible copies, tree choices and currency, then clicks the actual station buttons. The original build restores the old calls in memory. The revised run disables floating text and notices and checks the old captions are gone. This samples 18 Arts across the recipes, not the full Art catalogue.

The local scan now finds 127 direct sites. It separates 26 readouts, leaving 101 sites to inspect. The 83 refusal inputs overlap this list. Next traces include the starting Art graft, reclaiming the starter from the class sheet and both vendor restock paths. Check reachability and panel visibility before counting these as combat interruptions. For example, both arena crowd text sites are fallbacks. The shipped Crusade crowd uses `railVault` and `pledgeStandard` for the two waves and `standardLowered` for dispersal. Each of those paths returns before emitting a caption.

### Returning starters, grafts and merchant deliveries

Search for `arrival-` in Revised encounters. Four direct messages have 160 paired recordings. All use the Lastlight field with the relevant UI below. The revised build mutes floating text and notice channels and fails the case on any call to the caption emitter during the transaction. Item names, prices, quantities, the timer and normal damage feedback keep their own controls.

- `arrival-return-` covers the 117 starting Arts from the 39 default class kits. The harness unseats one Art and removes its wrapper, then uses the character sheet's restore button. The two pieces join with sparks chosen by the Art's tags and tuck into a satchel. The result is a granted copy in the bag. Alternate kits share the same path through the saved opening roster.
- `arrival-graft-` uses the picker with one eligible choice per class on a staged fresh character. Four Arts take a free seat, ten are spares, and 25 need more attributes. The chosen portrait roots into the receiving slot or goes into the bag with either a twin or a lock. Auto-placement folds its refusal into that result. A manual failed learn retains its own feedback. The picker callback runs the graft against an isolated world, skips disk persistence and records the live hotbar. The course waits for the current paintings before advancing the capture clock.
- `arrival-stock-` runs the normal timer through a shelf change with and without a reserved piece for Brandt and Cormac. Both stand at the same test stall in separate runs. Brandt strikes the chest and the ingots rise. Cormac's sail furls as the amphorae settle aboard. A padlock rides with a held row. The cargo is symbolic and limited by free stock. Check the actual shelf for item types and quantities. The open counter and visible merchant share the same delivery.

Run `node --require tsx/cjs balance/homecoming-review.cjs` for the actions, duplicate rejection, overflow, full bar, manual refusal, invalid choice and simultaneous merchants. Capture with `node balance/debuff-coverage.cjs --homecoming-before` then `node balance/debuff-coverage.cjs --homecoming-after`. The comparison build restores the old calls in memory. The HUD test compares against the identical bar without the cue, checking both arrival and cleanup.

The local audit separates 26 readouts from 123 direct sites, leaving 97 to inspect. The 83 refusal inputs overlap these. Next candidates include the Art tree popup, mode chips and tree pane and mercenary contracts. Keep ranks on the chosen node. Check accessibility of the four hiring refusals before doing replacements since the Captain's panel already disables blocked, unaffordable and over-capacity contracts.

### Art choices and company contracts

Search for `oath-` in Revised encounters. The 177 paired comparisons exercise three shared success messages. The upper strip is the in-game Lastlight field. The lower strip follows the control in the native panel or the actual HUD after the optional chooser closes. The revised runs turn off floating text and notice channels and reject calls to the field text emitter during the action. Permanent tree labels, prices, ranks, the opt-in prompt itself, confirmations and damage numbers remain available.

- 84 tree clicks span 36 opening forks, 12 partial ranks, 12 completed ranks, 12 growing branches and 12 tips. The Art illustration rises on the chosen side as the rival locks. Rank stones fill from the actual spend and cap, with an inlay above ten and a laurel only on completion. Buds spread outside the painting on a branch, while a tip opens into a flower. The canvas follows the refreshed node, including at the edge of the viewport. The existing path engraving can run alongside it.
- Five older branch definitions use the optional chooser, with the Art in slot four. The harness also repeats each spend through the full tree. The pane used to draw the resolved graph but look for clicks in the explicit node array alone. It now resolves the same graph for both. A benched Art uses the chooser contact point. The recordings cover the slotted case.
- 44 hires and 44 confirmed dismissals use all five authored templates and one staged veteran per class. The test seats a recruiter at Lastlight with controlled offers and funds. The veterans use level-24 class snapshots in isolated accounts. Payment seals the portrait in wax. On release the seal breaks, the scroll rolls up and the blade leaves tracks or returns to the roster book. The course checks the wallet, roster, offer and party changes. A run ending without a manual dismissal stays quiet.

Run `node --require tsx/cjs balance/oath-review.cjs` for simulation checks including duplicate and sealed spends. Record with `node balance/debuff-coverage.cjs --oath-before` then `node balance/debuff-coverage.cjs --oath-after`. The original comparison restores the three captions in memory. Panel comparisons preserve the first view, then frame both sides from the settled socket if the layout shifted. The native check samples the visible overlay, any active path trace, the extent of its painted pixels, motion and cleanup. The chooser HUD is checked against a second draw at the same instant with only the result omitted.

The additional Writ of Cinders take uses the approved r02 painting from `365e9146`. The review retains the original caption and the first r01 design. For this art-only comparison run the after command with `POPUP_REVIEW_CASE=oath-tip-cinder-writ`, `POPUP_PAINTING_SKILL=cinder_writ` and `POPUP_PAINTING_COMMIT=365e914644676a286c974a6072fc4340f73baa0c`. The capture checks the painting against its manifest digest and loads it in memory. The game still resolves art from its own checkout.

The local scan found 120 direct sites including 26 intentional readouts, leaving 94 to inspect. The 83 refusal inputs overlap the direct inventory. Four defensive hiring messages are still in the engine. The panel disables blocked, full and unaffordable offers before a click. Keep them separate from demonstrated live events. Next inspect the two empty-route outcomes from Chart a course and the successful harbor chart notice. The Buy chart control already disables an unaffordable purchase.

### Harbor charts, passage, coast writs and station signs

Search Revised encounters for `quay-`. The 188 comparisons cover five direct popup sites, six station states drawn by the renderer, and three attempts that previously closed the menu silently. Variants share a visual language. The upper camera follows the field, the lower camera follows the actual control. The six station comparisons use the full field. Each side runs for 50 frames at 20 fps. Revised captures disable the floating text and notice channels. Existing prices, button labels, history, cooldowns and intentional numeric feedback are preserved.

- 112 purchases exercise all 14 chartable omen illustrations in eight staged bearings. A chart unfolds, the compass turns to the surveyed coordinates and a pin settles beside the omen. The bearing turns independently of the artwork. The checks cover payment, survey, offer removal and cancellation of a pending whisper.
- 65 coast writs use one eligible representative from each of 62 factions, two and three simultaneous marks and a quiet coast. The board pins the actual promoted creatures in selection order and seals their portraits. Dark pigments get a light ground. An empty sweep spends no rest time. Any later objective tracker can use the same target identities.
- Five attempts to sail show a lone lighthouse on a single-port sea, a hull running aground at a staged dry dock, a chained boat during a staged unfinished objective, and footprints to the pier for both named and blind routes from a distant board. The menu stays visible on refusal. The original sailing radius and objective tests still apply.
- Approaching the Lastlight board reveals postings, earned coin, a torn return or a reward chest. The salvage bench and Oracle storage have their own signs. Their animation uses dwell progress. A second draw without the sign checks actual visibility above the eaves and disappearance on withdrawal.

Run `node --require tsx/cjs balance/quay-review.cjs` for transaction checks including repeat requests and successful travel after reaching the pier. Record with `node balance/debuff-coverage.cjs` and each of `--quay-before`, `--quay-after`, `--counter-signs-before`, `--counter-signs-after` in order. The original behavior is restored in memory. The fixtures control chart coordinates, quarry, station state and approach. They do not measure how often these situations occur in a campaign.

The local inventory is now 115 direct sites, including 26 intentional readouts, leaving 89 to inspect. The 83 refusal inputs overlap this list. An unaffordable chart and a resting board still have defensive messages behind disabled controls. Next trace the forge writ's rest, interrupted attempt, cancelled trace, ruined piece and successful forging. Inspect NPC dwell invitations separately from authored conversations.

### Smith's Writ and the steady hand

Search Revised encounters for `temper-`. The batch covers five direct notices, the renderer's live instructions and off-band warning, the solo hold banner and a previously silent nearby-foe refusal. Exact verdicts remain in the news history. Pickup labels and damage numbers keep their normal settings. The four stones on the gauge and die represent hand accuracy. Rolled item rarity remains separate.

- The native course drives the held primary input on 14 outlines across the eight configured bounty equipment categories. It runs four grades per outline, plus withdrawal and a slip followed by recovery. The gauge follows the exact frontier. When a pen strays, the return trail points back to the last valid position. Pressure marks crack as the configured allowance is used up.
- A completed stroke draws inward under the hammer. The new die shows the actual base category and a copper, brass, silver or crowned gold finish. Cancellation winds the partial line back into a sealed writ. Eight capped failures shed the broken work into a cooling bath and preserve the writ.
- Four alternate helmet writs demonstrate magic drops at exactly the same four hand grades as their rare counterparts. Only the seeded writ identity changes. Of the 96 field pairs, 32 use staged complexity classes with the existing base-pool fallback. These include the eight capped failures. Two reserved shapes outside the bounty pool have no live bases. The review uses both mouse and pad bands, scripted strokes, and seeded isolated accounts.
- Three vendor pairs exercise remaining combat heat, proximity to a pressing foe and a stale request for a resting writ. For the last test the cooldown starts between opening the panel and dispatching the action. Normal resting rows are disabled. The panel stays open, the cooling bar follows world time, and the button is available again after the rest expires. The two versions align the button in the camera crop even if the permanent description wraps differently.

Run `node --require tsx/cjs balance/temper-review.cjs` for all 96 trace transactions. For 50-frame native pairs run `node balance/debuff-coverage.cjs` with `--temper-before`, `--temper-after`, `--smith-before`, then `--smith-after`. Original presentation is restored in memory. Revised captures disable float kinds and notice channels, reject the previous wording, and compare live draws against the same instant with only the forge art removed. The panel comparisons check the visible compositor and control state.

The checkout scan finds 110 direct sites, of which 26 are intentional readouts and 84 remain to inspect. The 83 refusal inputs overlap this list. Next inspect bounty acceptance, reserved pins, forfeiture and turn-in, using the relevant card as an anchor. Keep future objective-tracker placement independent of the art.

### Bounty postings and the turn-in counter

- The illustrated objective on a posting uses the same artwork as its field completion. Thirty objective and posting variants each have a signed and a torn outcome. Twelve representative postings also show reserving and releasing a pin. Both follow the actual tack when the board moves the note. A successful tear carries the signed slip through the board closing at the point of contact.
- Eight payout types and four choice pools rise from the receipt chest. A missing Memory breaks into the substitute essence. Failed work slides down the return slot. The receipt, shelf, journal, pickup feed, XP and damage numbers retain their own roles. The chest highlights the main reward, and the receipt lists the entire payment.
- Nine refusal and stale-state cases include an occupied hand, a vanished errand, an unreachable destination, changed passive terms, a collapsed crossing, a refused summons, unavailable reserve service, exhausted pins and unfinished work. If reconciliation downgrades a printed passive reward during acceptance, leave the cheaper posting available for a fresh decision.
- Run `node --require tsx/cjs balance/slate-review.cjs` for the 107 transaction assertions. Use `node balance/debuff-coverage.cjs --slate-before` and then `--slate-after` for the native pairs. Set `SLATE_GESTURES=1` on the revised run for a trusted mouse tear, both automatic returns and the no-replay check. The paired clips use scripted board clicks in an isolated Lastlight game with staged postings, source availability and stale requests. Revised captures disable floating and notice channels. The viewport combines a field strip and the relevant board contact.
- Eleven direct notice sites retired. Nine supplied original captions in the paired clips. The old reconciliation could silently drop an expired posting or accept the cheaper reward before reaching the other two guards. Pin changes and standard receipts also have visual comparisons without an old caption.

The new scan counts 99 direct sites including 26 intentional readouts. The 73 left to inspect overlap the 83 shared refusal inputs. Next review the claim shelf, including partial collection with a full pack, choice groups and inventory refusal feedback. The customizable quest tracker remains separate.

### Claim Shelf, inventory and protected items

- The 68 shelf pairs cover collecting, refusing and discarding rewards, fragmented space, pouch merges, all four choice pools and Take All. Each category uses the corresponding item silhouette and rarity trim. Seven equipment categories have live bases in the bounty lot pool. Weapon and offhand are reserved categories without bases in this checkout.
- When enough cells are free but scattered, show the actual bag occupancy with an outline on the closest fit and red marks on its collisions. A directed claim checks the chosen location. A blocked choice retains every pick. Selecting one of several leaves a fan beside the next button. A finished choice folds it away. Discarding a group sends the full fan through the chute.
- Take All sends the first few delivered pieces into the bag and shows a refused piece separately when some cannot fit. It skips unresolved choice groups. The journal retains the exact partial count. Arrival highlights apply to gear, writs, Memory gems and the precise pouch that received a merge.
- The other 26 pairs cover the counter and bench. The keeper’s mark stops either the incoming hammer or a sale coin. A Memory pouch closes around its stones. Quest cargo carries a return seal and an account Relic stays behind a vault gate. These use real item definitions with staged ownership and availability.
- Six message sources retired, including three direct sites and three refusal inputs. Four supplied baseline text in the interactive course. The prior inventory click already stopped locked pieces and protected pouches locally, so those comparisons show the original silent tile. Both underlying message guards are also covered by the transaction course. Existing numerical pickup feedback stays enabled by its own settings.
- Run `node --require tsx/cjs balance/stow-review.cjs` for the transaction checks. Use `node balance/debuff-coverage.cjs --stow-before` then `--stow-after` for 94 pairs in the native game. These use scripted clicks in isolated Lastlight sessions with staged stock, bag contents and restrictions. The revised side disables floating and notice channels. Set `STOW_ARRIVALS=1` on the revised run to exercise the two-panel destination checks too.

The scan now lists 96 direct sources, including 26 intentional readouts. The 70 remaining sites overlap 80 potential refusal inputs. Next inspect Memory Recall, including a missing facet, sealed spoils and room for the returned item. Keep successful pickup amounts separate.

### Memory Recall and mercenary offers

- Facet light follows the selected button. Blocked Recall buttons show the spoils gate or full pack. Two bars on Stop show a waiting batch. The source portrait cycles through wisps, then resolves into the granted Art or Inscription. A promised reward appears directly.
- The reveal uses the full Memory group key so two promises from one creature can resolve independently. Open all coasts to a stop per source. The receipt stays on the original row with the Art's actual socket count. Native names, pickup counts, hover and assistive output remain available. Reduced motion skips the reel.
- The officer's sheet uses the candidate's portrait. A retainer occupies one slot, a full company fills a row, a short wallet tips out its last coin and a veteran's missing currency slips from a colored setting. The departing, already hired and otherwise pledged veterans leave a split seal, a jade knot or a locked pennant. Inactive buttons explain the refusal without buying anything. The next activation of a refreshed affordable row must be deliberate.
- In the combat-art checkout run `node balance/debuff-coverage.cjs` with `--unveil-before`, then `--unveil-after` for 68 pairs, including a second-row click and a two-source batch. Set `RECALL_COMPACT=1` on the revised run to include the narrow layout and reduced-motion checks. Use `--muster-refusal-before` and `--muster-refusal-after` for 27 offer pairs. These scripted Lastlight sessions exercise the native panel and transactions with staged stock, roster, wallet, spoils and capacity. The 37 original field messages include changes between rendering the button and dispatching the request. The other 58 compare pane states. The revised runs mute floaters and notices, and check the old emissions directly.

### Art tree choices and temporary blocks

- A temporary combat restriction always gives the clicked node or row the same red glow and hotbar recoil (`refusalShakeX`). Reduced motion keeps the glow still. Hover retains the distinction between recent combat and an enemy in range.
- Choosing a fork runs the Passive tree's parchment reveal in reverse under the closed region. `treeSealedSet` determines the boundary. One lock marks the excluded fork. Clicking there or on a sealed descendant brightens the paper. Reachable cross-links and the root stay clear. The paper stays with the SVG during zoom, pan and redraw and clears when the choice is reset.
- A blue trail follows missing links back to the required ancestor. Stairs, a vacant cradle and a clamped stack distinguish the first milestone, the next point and a spent budget. An Empowerment shoot lights eligible passive slots. A closing eye marks lost Awakening access.
- The choice and the host use `treePickBlock`. Hover text keeps the existing explanation. A refusal spends nothing and leaves the chooser open. A successful click keeps the selection light and its existing animation. Ordinary capped nodes stay quiet. The overlay follows the current node, clears the printed names along the route and holds a still pose for reduced motion.
- Run `node balance/debuff-coverage.cjs --branch-before` then `node balance/debuff-coverage.cjs --branch-after`. The 93 native pairs cover 85 refusals across eight Arts and the five legacy choosers plus eight successful branch commitments. The latter show the full chart with the same selection light on both sides. These scripted Lastlight and Crossroads interactions exercise both already locked nodes and eligibility changes between opening and clicking. The upper strip follows the actor and the lower crop follows the actual control. For the refusals, the original handler emitted 33 captions and ignored 52 clicks. Revised recordings mute floating text and notices and check the underlying emissions, unchanged allocation, cue position, visible pixels and cleanup. Cleave also checks reduced motion, movement, dismissal, a successful retry, zoom, reopening and reset. Every commitment checks that the node stays under the pointer.
- Separately, `node --require tsx/cjs balance/branch-check.cjs` walks every authored tree at the ordinary point milestones and a first Empowerment state. The current roster covers 279 trees, 4,193 nodes and 30,650 allocation states. These structural checks include 564 distinct sealed layouts. For each, sample each node's rim against both extremes of the torn edge.

The shared Art pane observes the actual allocation on each refresh. A newly excluded set grows paper from the chosen fork even if the choice arrived outside the pane. Reopening a saved build restores the sheet immediately. A nested fork retains the earlier paper underneath. A new tree only supplies links, exclusions and positions through the existing tree definition. The native Cleave check also registers a temporary Art with a vertical fork, nested fork, reachable bridge and independent island. It exercises both a world-side allocation followed by a refresh and an actual node click. No test Art ships in the game.

### Blocked Art presses, sealed pages and unpaid charts

- An unmet attribute on a learned Art uses the pressed hotbar slot's recoil. The mark stays for 1.65 seconds including the fade. Each missing attribute uses the corresponding character sheet motif, and multiple marks share the available face. The Art Requirements option defaults on and places one sentence at the pressed slot, for example “Requires 24 Strength.” Thresholds are absolute. Switching it off leaves the marks and the full requirement on hover. The vendor card uses the same wording while the small shelf tile keeps its abbreviation. Automated attempts stay quiet. The attribute keys travel with the existing refusal stamp. The gate still checks active toggles, granted skills and seat ownership.
- In Mu, the spirit draws the page shut. The seal follows the clicked tray row or dock tile, or rises above the menu button for a shortcut with the menu folded. Arts and inventory-backed containers follow Inventory's seal. Normal closing and the reason on the sealed row remain available.
- A harbor chart stays rolled and waxed next to the price. A vial shows carried essence relative to the asking price and the chart bears its own omen mark. The compass, survey, bearing and payment stay untouched. An already dimmed price only previews the shortfall. A stale button must refresh before a new balance can be spent.
- Run `node balance/debuff-coverage.cjs --cast-gate-before` and `--cast-gate-after` for ten individual attributes and four combinations at the Crossroads. The upper crop follows the character with a foe nearby. The lower crop uses the real hotbar renderer. Every case checks the missing keys, mana, life, hover detail, restored eligibility and the slot pixels with and without the stamp. Run `node --import tsx balance/probe_castreq.ts` for the cast rules, automated attempts and held presses.
- Run the same recorder with `--held-before` and `--held-after` for five Mu shortcuts, seven dock tiles, seven tray entries and 14 generated harbor rumors each tested with an empty purse, partial funds and a balance that changed after opening. These are scripted native interactions. The new recordings mute floating text and notices, check the underlying text calls, and retain ordinary interface labels. The harbor retries check the order count, exact payment and reveal state. Across both courses, 33 of the 75 originals showed a field caption and 42 were already silent.

- Compare the same 14 presses with Art Requirements off and on via `node balance/debuff-coverage.cjs --cast-words-before` and `node balance/debuff-coverage.cjs --cast-words-after`. These pairs keep the surrounding text muted on both sides. The checks cover both halves of a narrow couch display, the vendor and the hotbar tooltip.

### Orders, vessels and Inscriptions

Run `node balance/debuff-coverage.cjs` with each of `--answer-before`, `--answer-after`, `--unbind-before` and `--unbind-after`. Each pair uses the same seeded input and 50 frames at 20 Hz. The old emitters run only in the original build. The revised build disables every floating-text kind and notice channel. The static tooltips, panel readiness readout and early Mu guidance remain available.

- Five Doctrine prerequisites and five expired grants. Record the actual pressed slot beside the native field. The expired-grant fixture holds a stale binding while withdrawing the grant stat. The test checks resource cost, slot ownership, hover detail, automatic attempts and the return to the resting bar.
- Three unavailable vessels and three Vault discoveries in Mu. Check the actual deal, proximity, lack of a selection, quiet dwell and a fresh response on return.
- Cleave and Firebolt, each seated and stored, under five conditions. Eight presses originally raised field captions when combat or a nearby foe invalidated the open card. Eight were already disabled and four used field pack feedback. Each rejected press preserves the Inscription and the bag, and one retry after clearing the restriction succeeds.

These 36 pairs cover 24 original captions and 12 controls with no original caption. They do not establish coverage of drag-and-drop, swapping, or host-only rejections after a client prediction.

### The Star, the Astrolabe and Inscription drops

Search for `tension-` in Revised encounters. These 65 pairs show 24 former captions and 41 previously silent or disabled actions. The Star and dial share three retired refusal inputs. The revised clips mute floating text and notices. Hover detail and combat numbers retain their own settings.

- In Lastlight, four classes try to refund a free root, an inner bridge, an outer crossing and a node after leaving the Font. A crest settles, a chain pulls toward the dependent allocation, or the Font drains at the pressed node. Sixteen original actions showed captions.
- Both rotating rings catch and return to the accepted angle in either direction. Try each obstruction before opening the tree and after the controls are live. Eight changed conditions previously triggered captions. The other eight buttons and the refund toggle were disabled. Check disabled presses and reduced motion with `balance/passive-astrolabe-ui.cjs`.
- In the Crossroads, Cleave and Firebolt each exercise 16 rejected drops from loose, equipped and stored Inscriptions. The mark follows the actual socket, Art, rack or bag cell. Check the wrong fit, duplicates, a full rack, an empty seat, a full bag, combat delay and approaching foes. These were already quiet. The test checks that an invalid drop leaves the contents intact.

Run `node balance/debuff-coverage.cjs` with each of `--tension-before`, `--tension-after`, `--landing-before` and `--landing-after` in order. The isolated courses stage the state, exercise the game panels and compare the same action on both sides. The before runs restore the earlier handlers in the test build only.

### Equipment, the bench and the Oracle

Search for `anvil-` in Revised encounters. There are 80 pairs from isolated Lastlight sessions. The original runs show 51 captions, 9 blocked landing previews, 10 silent protected drops and 10 disabled controls. Each revised run disables floating text and notices and checks the actual field text calls as well.

- All nine active equipment slots exercise automatic and aimed level gates, a full bag, blocked landings and protected worn drops. The remaining inventory cases cover a protected bag item and both of Brandt’s quest items. The quest tooltip uses the turn-in instructions even with the break or sell lane active.
- The 32 bench and Oracle cases cover worn and bagged equipment. These include already disabled buttons, changes after opening, and changes while striking or tracing runes. The two invalid-tier examples exercise a defensive guard with a deliberately out-of-range affix. They are not evidence of a naturally generated item with that combination.
- The comparisons check that rejected actions preserve the items and currency. The course retries funded crafts, fittings at the required level and removal after clearing the bag. Existing prices, line restrictions and level numbers remain readable. These local tests do not simulate an authoritative rejection arriving after a successful remote prediction.

Run `node balance/debuff-coverage.cjs --anvil-before` and then `node balance/debuff-coverage.cjs --anvil-after` for the matched clips. Run `node --require tsx/cjs balance/anvil-review.cjs` for the two additional engine guards normally intercepted by the inventory, and `node --require tsx/cjs balance/workshop-review.cjs` for the successful paths. Ten equipment and crafting refusal inputs have moved off the text list. Short payments elsewhere still use the shared wallet check.

### Art and Font restrictions

Search for `resonance-` in Revised encounters. The 110 pairs cover 62 attempts in the bag and Arts panel and 48 at the Sacrificial Font. In the original runs, 70 attempts raised field captions, 34 reached disabled controls, five showed blocked landing previews and one gave no response. The revised runs disable floating text and notices and check for attempted captions. Exact prices, requirements and readiness information stay in the panel or tooltip.

The answer follows the attempted seat, Memory, Inscription or Font control through refreshes. Recent combat, nearby enemies and pack restrictions share the Inscription cues. The hourglass, cast strands, bound resource drops and equipment helm identify other swap restrictions. The Font gathers the actual number of copies, distinguishing a short set from a protected or granted Memory. Small payments use individual pips and larger payments use the fraction available. Reduced motion keeps the fade without the recoil.

Run `node balance/debuff-coverage.cjs --resonance-before` and then `node balance/debuff-coverage.cjs --resonance-after`. These are scripted local sessions in Lastlight and the Crossroads. The combat checks for Unmake stage a field Font in the Crossroads. The gear cases equip Cindervigil. The scripts cover conditions present on opening and changes during an interaction. They do not simulate a delayed multiplayer rejection from the host.

Run `node --require tsx/cjs balance/resonance-review.cjs` for automatic packing, obstructed and full-pack returns, graft retention, failed leveling and a successful retry. A failed reclaim keeps grafts on the Art until placement succeeds. An unpaid Inscription upgrade leaves its item and minion bindings alone. Fourteen inputs have moved off the shared refusal list.

### Storage and Reliquary restrictions

Search for `coffer-` in Revised encounters. The 104 pairs cover 46 original field captions, 52 blocked landings and six already-disabled toggles. The field and the panel appear in separate excerpts from each local session. In the revised runs, floating text and notices are disabled. Each attempt also checks for unexpected text calls, the selected cue, visible motion, an unchanged storage transaction and a return to rest.

A pack pulls shut when retrieval fails. The reserve pages, locker lid and equipped rosette distinguish three different full destinations. Twin seals identify a duplicate Unique. A failed swap shows the broken return path. For an overhang, the miniature footprint follows the item dimensions and grab point. Teal cells fit, red cells overhang and a bright edge separates them. Fresh combat, an approaching enemy and an ongoing cast share their cues with related inventory actions. The toggle keeps its hover and accessible explanation. The locker item list stays open on refresh. Permanent release still requires explicit confirmation.

Run `node balance/debuff-coverage.cjs --coffer-before` and `node balance/debuff-coverage.cjs --coffer-after` for matched input in Lastlight and the Crossroads. These scripts use staged accounts in the native client. The toggle cases check a successful retry once danger clears. Run `node --require tsx/cjs balance/coffer-review.cjs` to check the two additional engine refusals the interface normally catches first, an aimed duplicate and a failed exchange into a full reserve. The direct checks also verify replacement of the same Unique and retry after freeing space. They are separate from the clip count.

### Merchant restrictions

Search for `bourse-` under Revised encounters. Brandt, Cormac and the Delver share a vocabulary of 13 restrictions. The 151 pairs cover 86 actions that previously sent field text, 57 controls already dimmed or disabled and eight holds that previously did nothing. Repeated examples show the same restriction across sellers, equipment, Ephemeral Memories, Arts, Inscriptions and Memory Essence tiers.

The price and balance drive the missing tint. A closed pack uses the storage drawstring. The barricade identifies raided stores, the scales a locked market, the lamp a depth requirement, the shutters a closed Memory service and the broken ladder a higher tier. The ledger binds shut or shows the occupied bookmarks. A commission can require Awakening, proof of an Art or more recorded finds, or have no chance at this counter. Keep the picker open, the prior order intact and the exact requirements in the panel. Reduced motion keeps the fade and removes recoil.

Run `node balance/debuff-coverage.cjs --bourse-before` and then `node balance/debuff-coverage.cjs --bourse-after`. The review shows two excerpts of each local game session, with all three sellers staged at a Lastlight test stall. The comparisons use the actual panel handlers, including the reservation hold. They check matched contacts, captions, the selected visual, visible pixels and settling, unchanged transactions and a successful retry after clearing the gate. Floating text and notices are disabled on the revised side. Delayed rejections over the network need separate testing.

### Quest rewards and coast writs

Search for `pledge-` in Revised encounters. The 128 paired comparisons include 121 previous captions or notices and seven presses on an already disabled board. The two views in each clip are excerpts of the same local session. Floating text and notice channels are off in the revised recordings. The encounters stage ready quests, saved offers and board timers, then use the game's actual journal, NPC workspace or bounty panel.

* Brandt’s hammer heats the selected item from magic blue to rare gold. The inventory supplies the engraving. The same brush can draw a ward for unengraved pieces. The 80 equipment bases alternate between the journal and Brandt’s conversation. Each case checks the existing affix, the chosen addition, rarity, identity and rejection of a second claim. The town history retains the promise.
* The full satchel closes over the reward face. All three charms and rescue and remembrance rewards across seven factions are checked from both surfaces. Refusals preserve the selection, the Art search and the quest. Freeing space permits a retry.
* A wax-sealed hourglass uses the actual remaining fraction of the board cooldown. The board keeps the exact minute count. Test both a stale posting and an already disabled button at every displayed minute, then let the board reopen.

Run `node balance/debuff-coverage.cjs --pledge-before` followed by `node balance/debuff-coverage.cjs --pledge-after`. The recorder rebuilds the original emissions and cards only for the comparison. Use the Brandt, Oracle rescue, Oracle refinement, Reliquary and harborhold probes for the underlying transactions.

### Quest hand-ins and tree awards

The Journal opens on the proof the player brought back. The field and the book draw the same deed, handoff or faction token. A Vocation step lights the corresponding mark from the quest's ledger stamp. Brandt's hammer and fang land on the anvil. For a point award, the proof instead fits inside the Passive Tree's branching lights or a Vocation shield. The number is the gain. The menu's existing badge remains the balance. A collapsed menu receives the effect at its toggle.

The 112 paired hand-ins include 81 current quest outcomes and 31 optional configurations. The latter inject one to three Vocation points into a single test world's quest definition. The shipped chains award none. Final crests, Odyssey illustrations and trails still own their completions. An accompanying point award can light the tree independently. Generated postings retain their own resolution. The history still receives the quest headline. The receipt carries the quest ID for future routing to a tracked row.

Run `node balance/debuff-coverage.cjs --waystar-before` followed by `node balance/debuff-coverage.cjs --waystar-after`. The recorder starts with the field work complete, then uses a real giver or a reward choice. The upper view shows the field and original captions, the lower view the live menu. Verify exact credit, no duplicate payout, history, motion, clipping and removal with floating text and notices off. Use `POPUP_REVIEW_CASE` to select a subset.

### Fracture survival, surveys and objective finishes

The 74 paired encounters cover 40 former completion or repeat labels and 34 comparisons of effects that already played without a label. First clears retain the optional XP number. A zone with prior credit gets no second bonus. Undefined finishes retain the fallback.

- Fractures have 30 comparisons across three materials. An opening, another breach on the same ground, a diversion to another zone, two different timeouts, a final seal and a champion passage follow the actual path. Losing the hunt can still complete local survival. The recorder shortens the fight and controls the destination and champion roll to reach each branch.
- Survey spires and waystone circuits have 22 comparisons covering zero through ten new locations. The stars use the bearings of places actually revealed. Survey history keeps the count.
- Eight seeded ice puzzles use the real slide rules. One block grows a crystal in its socket. Two sockets connect along a frost seam.
- Fourteen Odyssey comparisons cover seven leader finishes. The Undead leader keeps its existing finish. The campaign compass looks for space beside any unlock earned at the same time. The prior-credit cases deliberately mark the zone complete before finishing a fresh quest to check the payout guard.

Run `node balance/debuff-coverage.cjs --riftwake-before` then `node balance/debuff-coverage.cjs --riftwake-after`. Set `POPUP_REVIEW_CASE` to a comma-separated selection for both runs. The recorder checks event state, XP routing, guest snapshot data and visible motion with floating text and notices disabled.

### Summons and burrow warnings

[Open the 52 paired encounters](../../balance/reports/combat-popup-review/index.html#undertow-snow-swimmer-ice-escape). These compare existing art with revised art. The ten historical announcement fields belong to summon and burrow actions that no longer print them. The current creature roster has no generic announcement verb or speaking rule, impulse or phase. The engine hooks remain available for future content.

- The 32 summons that shared one fallback now have specific entrances. The summoned creature supplies a default, an action can choose another birth method, and the 86 actions with explicit effects retain priority. The review fires the real death hooks, periodic rules, HP thresholds and scripted cadences. It controls health, target, time and positioning for repeatable comparisons.
- Five burrowers cover ten supported creature and ground combinations. Each runs once with the hero inside the strike and once with an escape. The ground at the origin supplies the dive and the destination supplies the eruption. One warning tracks the live body after collision separation and expires on interruption. The outside edge stays at the hit radius, and its illuminated portion follows the remaining escape time.
- The 18 habitat swarms and five steam-wisp vent rows have no announcement configured. These are definition checks, separate from the paired encounters.

Run `node --require tsx/cjs balance/probe-monster-entrances.cjs` to check the roster, mixed surfaces, cancellation and guest snapshot. To record, run `node balance/debuff-coverage.cjs --undertow-before` followed by `node balance/debuff-coverage.cjs --undertow-after`. Use the same optional comma-separated `POPUP_REVIEW_CASE` selection in both. Both recordings disable floating text and notices. They compare spawn positions, impact, outcome, camera and timing.

### Court vessels and Journal directions

- The four vessels each have a nearby and a distant take. Ashkarra unfolds the Rose Pyre and Nulgrave uncoils a toothed throat from the last binding. The binding owns the whole entrance. Thulvane raises rime along the vessel and Vexira closes a circuit through paired conductors. A distant witness sees the corresponding bearing follow the vessel. Nearby witnesses with clear sight see the vessel alone. The announcement stays available to the town gossip system.
- The 112 quest starts open a compass by the Journal or its folded menu. Each uses the existing quest proof. A route follows the resolved map location from the quest origin. In 12 of the matched cases the previous announcement pointed in a different cardinal direction. Hidden leads and history-only enrollments stay silent. The two Brandt field returns fold the hammer or trophy toward the forge. A return does not award anything.
- The review adds 122 matched pairs. These are controlled game sessions. The court tests hold the spawn for the camera or break the last seal, check the snapshot and compare frames with the relevant signal hidden. The quest tests trigger the real enrollment or field callback and capture the native menu beneath the scene. They check menu bounds, the news entry, repeat suppression and fade-out. Only the comparison build restores the previous announcements. The revised captures turn off floats and notices.
- Run `node balance/debuff-coverage.cjs --veilgate-before` then `--veilgate-after` for the courts. Use `--lodestar-before` then `--lodestar-after` for quest starts and field returns. Use the same comma-separated `POPUP_REVIEW_CASE` selection for both halves. The review uses the archived source locations, independent of later line shifts.

### Inscription refusals after a valid preview

Search for `rebind-` in Revised encounters. The 86 pairs use Cleave and Firebolt. In 44 cases the game used to print over the actor. Six cases used a pack effect in the field and 36 guest cases silently restored the previous state. A crossed tile now identifies a single blocked cell. The buckled pack means no space is available. An ember marks recent combat and closing profiles mark a nearby threat. The motion follows the attempted operation at its socket, stored Memory or destination cell, with the ordinary readiness explanation left in the panel.

The capture sends the transaction after a valid preview and changes the field or inventory before the game resolves it. Guest recordings use separate host and client game worlds with prediction, a serialized snapshot and a second application of that same snapshot. They do not use an external network. The upper strip shows the host scene at the acting character, and the lower strip shows the player's panel. Revised captures disable floating text and notices. Each test checks the failed transaction, visible response, fade and successful retry.

Ten of the fifteen former text calls are independently reachable in these examples. Four later discipline checks share the first check's combat and proximity conditions. A fifth replacement fallback normally has the vacated cell available. All fifteen now route to the same response mechanism. Preserve the guard order if future rules distinguish insertion and removal.

Run `node --import tsx balance/probe_inscriptionreply.ts` for the snapshot and transaction checks. Run `node balance/debuff-coverage.cjs --rebind-before` and then `node balance/debuff-coverage.cjs --rebind-after` for game captures. The same optional comma-separated `POPUP_REVIEW_CASE` selection applies to both runs.

### Wave standards and arrival timing

The shared HUD used to print a countdown even with the notice channels and all floating text turned off. The two threads now burn inwards one segment per second. They reach the shield at the spawn. The bright diamond marks the incoming rank, amber marks previous ranks, and an unbroken loop stands for an endless assault. A crown only rises when the objective will actually send a boss. The persistent objective line, boss name, damage and XP controls remain available.

The shield raises the colours that fall on the last casualty. Eight additional terrain designs serve authored quests, and the Pit carries a lantern. The host supplies the same count, duration, crest and arrival time to guests. Re-entering an unfinished arena uses the shorter entry delay. Restored attackers have no fresh release. The warning cannot create enemies or alter their timing.

The 89 paired comparisons exercise one former HUD writer. They include the first and final wave on 34 generated grounds, all 16 wave quests, the second Warchanter movement, Siren’s Expanse and Pit waves 1, 2 and 5. The island uses the actual dock surface chosen by the port generator. The review magnifies the native HUD over a matching field crop and stages the first spawn cluster on visible ground. It compares the wave roster, spawn tick and positions. The revised run checks the drawn pixels, guest packet and absence of the old caption. Use `node balance/debuff-coverage.cjs --wayleave-before` followed by `--wayleave-after` with the same optional `POPUP_REVIEW_CASE` selection.

Run `node --import tsx balance/probe_assaultStandard.ts` and `node --require tsx/cjs balance/assault-finish-review.cjs` for the clock, guest replay, completion and roster checks. Current boss quests, crypt residents, generated spawners and both survey finishes have a finish or field deed. Missing anchors on old saves and future definitions may still reach shared fallbacks. Preserve the exact count in survey history and optional first-clear XP.

### Objective control

The five designs follow the survey lens, waystone leaves, rift stitches, pyre flame and buried cache. A pause, falling arrow and rising pair of chevrons mean stalled, draining and accelerated recovery respectively. The badge sits beyond the end of the gauge, leaving the full range readable. The HUD and the off-screen bearing repeat that signal. An empty, uncontested site has no field overlay.

The 70 pairs cover 14 conditions for each site, including control changes, completion, leaving the area and replay on a guest. These are variants of shared presentation paths. The baseline uses the former ring, direction and status text. The revised run disables notices and floating text, retains exact counts and checks the game’s recorded state against the rendered cues. Guest comparisons use a serialized host snapshot in an isolated game session.

Run `node balance/debuff-coverage.cjs --vigil-before` then `node balance/debuff-coverage.cjs --vigil-after` with the same optional `POPUP_REVIEW_CASE` selection. Use `node --import tsx balance/probe_holdSignals.ts` for reversals, independent sites, room changes and guest compatibility, and `node --import tsx balance/probe_objectives.ts` for objective rules.

### Mooring, graft selection and held time

The 81 comparison pairs cover three presentation paths. Each run uses the game renderer with a controlled scenario, a matching simulation trace and 68 frames at 20 fps. The earlier renderer restores the previous HUD, offering ring and landing readout. The revised run disables notice channels and floaters. Both runs defer the test account’s unrelated cosmetic sweep.

- Four ships approach a mainland port and seven island families. Each also leaves mid-dwell. The streamed shore, existing landing sign and actual hull timer drive the flag and line. Inspect the boat or flag for the island name.
- All 14 Bonewright parts get a successful graft and an interrupted dwell. The old names were already inspection-only. They remain available on aim, including over lifted parts. The two needles meet as the same specimen hands off to the grave.
- Six Art casts, ten resource types and the vocation hold exercise the clock. The comparison uses the game’s HUD pass on the field crop, isolating the hold from the menu and input instructions. The camera checks for the clock in the pixels and for the absence of the original caption. The Art variants inherit the original family’s design.

Run `node balance/debuff-coverage.cjs --mooring-before` and `node balance/debuff-coverage.cjs --mooring-after` with matching optional `POPUP_REVIEW_CASE` lists. Use `node --import tsx balance/probe_mooring.ts` for hold replacement, pause and release. The directional writer still serves the waiting and rolling caravan, hungry and fed altar, besieged waypoint, extraction and fracture states. Named targets and action instructions still warrant individual checks.

### Off-screen bearings

The `waymark-` course adds 105 paired encounters. The comparison restores the old edge pass only in the reference build. The test uses controlled positions, health and remaining time in native simulations. The HUD pointer pass runs on a 480 × 300 field crop. The earlier side shows the old glyph and caption when present. The revised side disables notices and floaters and checks for any text drawn by the pointer pass without inspection. Exact counts, life, names and actions are available when aiming at a bearing. Gameplay, rewards and numeric combat feedback keep their existing rules.

- 18 caravans cover freight, relief and colors. The same enemy proximity decision that stops movement lowers the barrier across the wheels. A saved, hurt cart needs a fresh rally.
- 32 offerings cover all eight altar crests. A payment drops into the bowl, a stalled hunt gives off cold ash, new prey restores the crest, and completion retires the pointer.
- 28 extraction cases cover seven materials. The guard only appears during defense. Breaks in its rim show critical life even without color.
- 21 fracture cases cover all three families. The shield shows arrival grace, the rising spark shows pursuit, the sandglass runs on an unattended head, and the teeth mark a live chasm. The gold threshold belongs to the reward rift.
- Six cases show siphoning and liberation across three zones. Light travels from the waypoint to the thief while the outer band follows the thief’s life.

Run `node balance/debuff-coverage.cjs --waymark-before` followed by `node balance/debuff-coverage.cjs --waymark-after`. Both accept a comma-separated `POPUP_REVIEW_CASE` selection. The camera checks for visible pixels, tests inspection separately and compares the state and camera path for all 68 samples per pair. Use `node --import tsx balance/probe_waymark.ts` for overlap, interruption and reset tests. The shared writer still handles borough defense, the beast trail, descent, lair and venture offers, puzzle labels, introductions and named targets. Treat instruction and identification needs separately.

### Off-screen encounters

The `trailmark-` set adds 100 paired clips to the previous edge indicators. It uses the same transitions, overlap handling, aim inspection and priority limit. The tests use controlled native encounters, health changes and timers with a 480 × 300 camera crop. Each reference restores the legacy edge pass, with notices and floaters disabled for the revised track. Before and after share a camera path and the same objective state at all 68 samples. The approach shots pan toward real destinations.

- All 26 lair entrances and eight keeper families use their registered return or finish motif. Each open arch gives way to the world doorway. The 16 keeper clips show the standing objective and its final kill. Gold groups count five, ivory strokes count singles, and a lone light denotes the last keeper. The objective panel and inspection retain exact totals.
- Three settlement sizes each exercise seven states, including a last survivor, a lost defense and the interval after the last incoming wave when the remaining raiders still matter. Each window tracks a villager on the shipped scales.
- Three track counts conceal the unrevealed species. Seven revealed silhouettes and all 14 retreat thresholds use live AI state, including departure when the beast crosses a boundary.
- Four holdfast tolls each exercise a short purse, a sufficient local balance and a closed parley. The icon follows the registered toll stand. Prices remain in inspection and at the gate. The Delver’s cable pays out until the shaft comes into view.

Run `node balance/debuff-coverage.cjs --trailmark-before` and `node balance/debuff-coverage.cjs --trailmark-after` with matching optional comma-separated `POPUP_REVIEW_CASE` lists. Use `node --import tsx balance/probe_trailmark.ts` to check path differences independent of colour, animation, fallbacks and labels. To inspect magnified keyframes before clearing staging, run `npx electron balance/trailmark-review.cjs --proof 2 0`. The last two arguments select the frame and first comparison.

### Field guide markers

The `fieldguide-` review contains 94 pairs. The first board carries two stirring notices. Ten materials each have a gathering and an approach shot. A four-site cluster and a final harvest exercise crowding and retirement. The advertised quota belongs to the posting that will receive the next harvest. Visible sites give up their pointer slots on overflow.

All 15 puzzle emblems use the preset’s finish art. Inspect for the public status. No solution or hidden sequence feeds the emblem. All 15 final spawners have a small working silhouette on a common plinth. The two stones use growing ice and sound waves. Twenty different enemies appear both as stragglers and on sealed board writs. A local pair uses gold clasps. Names remain on inspection and target seats follow actor IDs. A bounty that also counts toward a clear keeps one portrait. The seven current scene commanders supply arrival crests.

Run `node balance/debuff-coverage.cjs --fieldguide-before` followed by `node balance/debuff-coverage.cjs --fieldguide-after`, optionally with matching `POPUP_REVIEW_CASE` lists. Both tracks use controlled native worlds and the same state and camera path at 68 samples. The comparison restores the former pointer writer. The revised pass rejects automatic lettering and checks inspection separately. Run `node --import tsx balance/probe_fieldguide.ts` for silhouettes, animation, overlapping marks and slot pressure.

The remaining shared functions are potential delivery routes. Keep discovery names, prices, binding prompts, intentional damage readouts and exact quantities available. Recheck the Leyden and Mu guest paths against the integrated game when the two branches meet.

### Encounter clocks

The `hourglass-` batch adds 118 paired HUD clips. The previous heading and generic timer are restored only for the reference capture. Each pair shares a seeded native world, camera, fixed simulation steps and 68 matching samples. The revised reader checks the visible bar, rejects automatic text on the clock, then verifies inspection on a separate surface. The focused clips isolate the HUD strip over gameplay. They include controlled transitions into late phases, without simulating every minute of each full encounter.

- Eighteen borough clips cover the three settlement sizes from the muster bell through the assault and dispersal. Windows track living residents. The dispersal clock uses the remaining grace deadline, which can end early if the invaders are gone.
- Sixty Breach clips cover each court at three scales. Twelve Mirror Rift clips cover all three mirror scales. The solid line shows actual time, the hatched band shows available bonus time, and the arch unlocks at the real court threshold. Only a collapsing field folds in from both ends, tracking radius.
- Twenty-eight extraction clips cover all seven materials. The shield uses live node health. The clock keeps counting independently. All four scale ranks appear across the set.

Run `node balance/debuff-coverage.cjs --hourglass-before` and `node balance/debuff-coverage.cjs --hourglass-after`, optionally with the same comma-separated `POPUP_REVIEW_CASE` list. Check `node --import tsx balance/probe_hourglass.ts` for timing, animation, inspection, reset and shape checks. Before clearing staging, `npx electron balance/hourglass-review.cjs --proof 2 0` displays the first thirty clock crops in memory.

### Hotbar commands and borrowed bodies

The `retinue-` batch adds 93 comparisons. Each uses a seeded, local game world with the native hotbar cropped over the same camera. The recorder restores the previous reader only for the reference build. It compares 68 samples of body, life, position, active skills, orders, hive clocks and brood state. On the revised side it disables floating text and notices, checks for leftover automatic labels, measures the new marks and inspects each at its real position. Slot bindings, numbers and intentional quantities stay visible.

- Six Patient Signal clips cover earned strikes, capacity, spending, fractional carry and the two compact seat layouts with a five-support neighbour. Refunds are staged through the order bank. Split layouts exercise each side individually.
- Sixteen Hivecall clips cover the brood toggle, replacement and rapid hatches, simultaneous Sovereignty and incubation, rescue, return and recovery. The egg uses the scheduled duration. The crown and timed carapace use the same resource limits as the skill.
- Three Volatile Clutch clips keep the number inside the stirring shell. Roster space determines the actual yield.
- All eight authored shifts and one possessed creature per eligible faction in this checkout exercise the portrait and its clock. Only a standing body has an exposed heart and a life reservoir. The notch follows the actual forced-return threshold. Wounds, recovery, the return action and near-expiry starts are staged.

Run `node balance/debuff-coverage.cjs --retinue-before` then `node balance/debuff-coverage.cjs --retinue-after`. Use the same comma-separated `POPUP_REVIEW_CASE` selection for both. Run `node --import tsx balance/probe_retinue.ts` for the simulation, snapshot, motion, layout and inspection checks. Before clearing staging, use `npx electron balance/retinue-review.cjs --proof 2 0` for a sheet of thirty samples.

### Art frames, experience and favor

The 114 comparisons in `mantle-` use the preceding portrait and world egg as their reference. They supersede those placements in the earlier Retinue review.

- Three Volatile Clutch comparisons show the nearest visible find on the same floor above its matching Art. The numeral counts the occupants and lit cells count the available recruits. The shell in the world still locates the pickup.
- Six Hivecall scenes, eight shapeshifts and 60 possession scenes cover a representative body per eligible faction. Each active bar inherits a cut and a color from the form, faction or body. The edge carries the duration when timed. A heart and a return notch track an exposed body when applicable. Inspect the edge to see the form and exact amounts. The Wardrobe settings are untouched.
- Five two-player scenes put both changes on one screen in sequence. The left player returns first. The right bar must keep its borrowed style and controls. Repeat casts keep the separate Ultimate title sequence out of the comparisons. Network checks replay host snapshots through a guest world, including the change back.
- Five Traveller’s Rest scenes cover receiving, renewing, losing and benefiting from the blessing, including a guest view. The timed book uses the existing timer preference. The 27 favor scenes cover first standing, gain and a change of leader for nine factions. Inspect a banner for its name and score.

Run `node balance/debuff-coverage.cjs --mantle-before` and `node balance/debuff-coverage.cjs --mantle-after` with the same optional comma-separated `POPUP_REVIEW_CASE` list. Run `node --import tsx balance/probe_mantle.ts` for the state and network checks. Inspect a sheet before clearing staging with `npx electron balance/mantle-review.cjs --proof 2 0`.

### Last glimmer and environmental meters

The 80 pairs under `glimmer-` compare the previous HUD with the shared expiry motion and survival dials. Each recording uses 68 samples with the same camera and gameplay trace. The revised recordings disable combat text. Damage numbers, optional seconds and inspection text keep their settings.

- Twelve buff-row scenes exercise simultaneous loss, staggered clocks, wrapping, optional seconds, immediate removal, refresh, reacquisition, independent stacks and separate local seats. Thirty more stage the timed grants from individual Arts through the normal effect and source functions. These exercise expiry and layout independently of casting prerequisites.
- The 38 environmental scenes cover Breath, Light, Soul and Scorch, all six combinations of two, each resource leaving a group of four, and guest-only exposure. They stage exposure and recovery in the game with controlled resource inputs. The lamp cases isolate the ambient daylight refill. Empty drain rows are checked for actual life loss. Full heat is checked for Heatstroke without life loss.
- Exact costs remain available by inspecting the meter. Suspended light stays hidden. A recovered row quietly retires. The screen veils and underlying mechanics are unchanged.

Run `node balance/debuff-coverage.cjs --glimmer-before` followed by `node balance/debuff-coverage.cjs --glimmer-after`. Use the same optional comma-separated `POPUP_REVIEW_CASE` selection for both. Run `node --import tsx balance/probe_glimmer.ts` for layout, timer, snapshot and reduced motion checks. Inspect sheets in staging with `npx electron balance/glimmer-review.cjs --proof 1 0`.

### Returning to the shaft, reclaiming kits and losing control

The 110 paired recordings under `cairn-` cover direct canvas cues that bypass the message queue. The five removed drawing calls account for the shaft label, the skull and class label on a previous run’s remains, the snowflake and the star. Widdershins already used a painted arrow and has no text archive row of its own. The 53 direct-message locations still need separate classification or review.

- Every one of the 39 classes has a completion and an interruption. A prior-run record is planted on a walkable clearing and a controlled approach starts the regular reclaim clock. Its moving rim uses the same fraction as the original transit ring. The glass inset uses the character sheet catalogue and bounded artwork cache. The class model remains available while the painting loads. Aim at a memorial or hold inspection for class and level. Checking completed kits requires exactly one matching level-two Art drop. Leaving early must leave the record intact.
- Fourteen return routes enter a minted Descent and move the player relative to the actual shaft. Eight crossings, a circuit, a pass, a return, a short glimpse and two light levels exercise the lamp. The descent into the cave keeps the existing lowering lift. Depth and every currency amount stay visible.
- Eighteen control recordings cover natural expiry, early removal and renewal for Chill, Frozen, Stun and Widdershins, plus all six pairings. They apply the effects to the player with controlled durations. Time, positions and gameplay state match across 68 samples per side. The crops use the game camera with the native status or darkness pass projected onto the review viewport. The revised recordings mute floating text and notices. Source symbols and actual painted pixels are checked separately.

Run `node balance/debuff-coverage.cjs --cairn-before` and then `node balance/debuff-coverage.cjs --cairn-after`. Both accept a comma-separated `POPUP_REVIEW_CASE` list. Use `node --import tsx balance/probe_cairn.ts` for layout, fade, clock and reduced-motion checks. Use `npx electron balance/cairn-review.cjs --proof 2 0` to inspect a sheet of staged frames. For a separate, normal-zoom check, set `CAIRN_HUD=1` and select a few cases with `POPUP_REVIEW_CASE` in the after run. It prints full HUD snapshots without writing extra clips. The title and hotbar gain a soft shadow over active control effects.

### Named recoveries and the first road

A death record keeps the character’s name as it was when the loot was lost. The name moves with the portrait and fades during reclaim. Aiming adds class and level. Existing records without a name keep their former inspection detail. Only records the host could already recover appear in the world and on the map.

The prologue opts into illustrated lessons. Keyboard and controller bindings stay visible, blades mark the scout, and either distance or elapsed time fills the faction objective. The commander interrupts it before completion. In Mu the director still owns the nearest vessel, dwell, refusal and first-run rules. Inspection restores authored instructions. Other scenes keep their existing text unless they opt in.

The `wakeward-` gallery has 100 comparisons. Eight follow the memorial, eight cover movement and deliberate casts, 28 cover the seven factions, and 56 cover Mu, including all 39 selectable classes. These are variants across shared prompts. They do not remove 100 entries from the direct-message count.

Run `node balance/debuff-coverage.cjs --wakeward-before` and `node balance/debuff-coverage.cjs --wakeward-after`. The harness stages native scenes, controls displacement and Art credits, advances the longer journeys near the interruption and stages the scout’s fall. It compares 68 samples with identical timing on both sides. The cropped views use the game’s own HUD painters. Set `WAKEWARD_HUD=1` and a short `POPUP_REVIEW_CASE` list for full HUD checks. Run `node --import tsx balance/probe_wakeward.ts` for saved names, guest filtering, map entries and label spacing.

Keep the couch guest’s passive point count and live input hint. Review future sources of teaching text against the inspection fallback.

### First Steps and cast indicators

First Steps Instructions starts on. The drill reads the existing goals and control bindings. It adds a short instruction, then a more specific hint if no progress is made for two seconds. The next accepted step or cast restores the original instruction. With instructions off the symbols continue to teach the same lesson. Inspection can reveal the instructions at any time. The former progress bar stays out of both views.

Cast Counts and Seconds starts off. Inspection or the option adds the precise values. The charge bar, timing windows, movement hint and Art name still follow their own settings. Multitude shows one blade per accepted input, grouped by fives. Overcharge shows paid stages as facets with at most two rows. The meter retains its own timing window. A client missing the stage cap sees earned stages only. For continuous channels the paired waves follow the pulse timer. For timed channels the hourglass follows the actual hold limit. A gathering vessel reads stored progress. The life clasp opens as healing returns. Its position depends on the current ceiling and the cap line clears immediately on release.

The `cadencehud-` review has 100 pairs. Twelve compare the prologue symbols with optional guidance. The remaining 88 test the 57 registered Arts with these readouts, including four repeat Arts at three input counts, three seals at four resource states, and fourteen additional support conversions. Actor identity and thresholds come from game state. This covers direct Canvas readouts, separate from generic text delivery sites.

Run `node balance/debuff-coverage.cjs --cadencehud-before` followed by `node balance/debuff-coverage.cjs --cadencehud-after`. Use the same optional `POPUP_REVIEW_CASE` list on both sides. These staged native runs supply resources, a stationary target, controlled input and tutorial progress. They drive the real cast and aura handlers, including a shortened duration for the pact release. The camera isolates the relevant HUD. Set `CADENCEHUD_HUD=1` for normal-zoom checks. Use `node --import tsx balance/probe_cadencehud.ts` for option migration, held inspection, reduced motion, cue limits and lesson reminders.

### Animation shortlist

The `vesselpath-` comparisons cover 16 First Steps sequences, 40 Leyden resolutions and 44 Mu guest encounters. Instructions and controls follow the local body, with an upper placement when the bottom HUD would obscure them. The two live captions in `origin/main` at `8672d736` were checked separately from the direct-site count. The checkout now includes that revision’s local guest selection rule, with a separate clock per guest. The vessel retains its name. Only a completed choice opens the guest crest. The slot result uses the actual number of paid charges at release. The ordinary strike, Reserve Vessel and full spend have different silhouettes.

Record with `node balance/debuff-coverage.cjs --vesselpath-before` followed by `node balance/debuff-coverage.cjs --vesselpath-after`. The reference build restores the two caption calls and the previous tutorial placement. Both builds use this checkout’s underlying combat effects and staged inputs. The simulator supplies the target, class pool, guest positions and opening charges. The tutorial deliberately shows its teaching copy. The revised combat captures turn off floaters and notices, check the actual emitted text and measure the new drawings. Use `VESSELPATH_HUD=1` for normal camera checks and `node --import tsx balance/probe_vesselpath.ts` to check placement, interrupted selections, guest isolation and expiry.

### Ultimate cast illustrations

The `crownlight-` comparisons cover 102 Ultimate Arts and one hostile cast for each of the six cinematic layouts. The caster, illustration and name follow the same pane clock. The painting matches the hotbar. An engraved device and motion identify the Art during loading. Two downward points mark enemy casts. Ultimate Titles defaults on and shows only the name of the Art. Switching titles off leaves the illustration intact. Hold Inspect for the name. Unregistered Arts retain the name path.

Use `node balance/debuff-coverage.cjs --crownlight-before` for artwork alone and `--crownlight-after` for artwork and name. The gallery also keeps the earlier recordings with the original subtitle. Staged casts prepare the target, requirements, charges and resources, call the skill handler and check the caster, clock, positions and target life across both takes. The comparison camera crops the world and draws the native cinematic once. Recordings disable notices and floating text and check every frame for stray words and the correct artwork. Use `CROWNLIGHT_HUD=1` to check the HUD and Inspect. Run `node --import tsx balance/probe_crownlight.ts` to check the roster, motion and engraving combinations, artwork hashes, settings, both sides, reduced motion and missing images.

### Shrine gifts and altar fields

The `votive-` comparisons include approach, first touch and an unclaimed pass for five shrines. Eight altar types each have a close view, an entry, an exit and a view with both sides in the field. The ornaments use the standing altar’s offering art. A shrine specifies its gift with `relic`. Unrecognised altar styles and shrines without a relic retain the old name treatment. Hold Inspect for exact names on all available stones. A spent stone loads without its gift.

Run `node balance/debuff-coverage.cjs --votive-before` followed by `node balance/debuff-coverage.cjs --votive-after`. The simulator guides the player through the same positions and uses the normal touch, buff, field membership, weather and healing logic. The camera keeps the in-game label policy for those objects while omitting the rest of the HUD. The check compares the two simulation traces and validates the label, Inspect and release. Run `node --import tsx balance/probe_votive.ts` for field reversals, gift retirement, content coverage and reduced motion.

### Realm gates and interrupted crossings

The 63 `liminal-` pairs cover the four court doors, Necropolis, four invasion breaches, nine campaign standards and three capstone rifts. Five automatic door captions move to Inspect. The other sixteen entrances already had their own standing art or a marker. The crossing uses the same symbols as the destination. The lights advance only on the local hero’s selected gate and withdraw on interruption. Unknown doors keep their original prompt and ring.

Run `node balance/debuff-coverage.cjs --liminal-before` then `node balance/debuff-coverage.cjs --liminal-after`. The native test stages the opening, steps off partway and holds through a real zone change. It compares the gate location, character path, progress and destination. The paired views end at the threshold just before the zone switch. The test also checks Inspect and release with combat captions disabled. Run `node --import tsx balance/probe_liminal.ts` for cancellations, stale frames, motion preferences and unregistered gates.

### Nemesis recognition and elite rank

The 82 `insignia-` pairs include ten hunts, 63 staged rank comparisons and nine pack encounters. Only the hunts carried automatic name text. Aim or Inspect for the name. The others test the old chess crown, rarity rings and power dots against real monster art and wounded life bars. Rare blades, double Champion wings and the three-point Crowned band share rank colours. The inlay and side pieces belong to the faction. The unaffiliated fitting covers missing or new factions. Magic clasps read the recipe, while live dots and role tells still read the pack state.

Run `node balance/debuff-coverage.cjs --insignia-before` then `node balance/debuff-coverage.cjs --insignia-after`. The harness deliberately promotes representatives even outside natural spawn rules. It compares identity, movement, life, rank and pack power across 48 frames per side. `node --import tsx balance/probe_insignia.ts` checks the faction catalogue, quiet mode, re-entry and every magic recipe.

### Enemy life bars and rank visibility

Use **Options → Combat feedback → Enemy rank markers**. Life bar marks attach to the left edge of overhead life or sit just above an unhurt enemy without a meter. Fine rings keep the colour and a small rank cut. HUD only leaves ordinary rarity decoration off the field. Crests retains the full faction jewellery. All modes leave active pack power, links and role warnings alone.

Point at an enemy or lock on with a controller to see its life bar. **Options → Combat feedback → Target life bar** controls how long it stays when you aim at empty ground. **Brief** (default) covers small slips for 450 ms, then fades over 90 ms. Passing back over the enemy restarts the full hold. Reduced motion skips the fade. A move more than 64 world units beyond the body clears it immediately. **Persistent** keeps the last visible target while you aim elsewhere. Tune these values in `VIS_CFG.combatFocus.targetFocus`.

Each player has a separate selection. Its outline follows the moving body and the bar continues to show current life, wards and weak points. Aim directly at another enemy or lock onto it to switch. A close overlap favours the current target. Losing sight, death, leaving the playfield or changing zones clears the selection. This affects the display only. Skills still use their usual aim and targeting rules.

With Hover details set to All, pointing at a non-hostile creature replaces the selection with a temporary name. Affix names use the mechanic’s colour and an icon for its slot. A boss already on the marquee keeps that seat. Its escort can occupy a second row.

Search `quarrybar-` for twelve controlled comparisons. The three mixed-rank encounters share the same action and the same original crests. Run `node balance/debuff-coverage.cjs --quarrybar-before` then `node balance/debuff-coverage.cjs --quarrybar-after`. The after pass also checks reduced render scale, controller priority, concealment and release. Run `node --import tsx balance/probe_enemy_readout.ts` for selection, retention, the affix and pack catalogues and the saved display modes. The older `insignia-` comparisons use the optional Crests mode.

### Target silhouettes and Wardrobe

**Wardrobe → Interface & targets → Enemy ranks** previews the crowned specimen and the target bar together. Fine rings are the default for new and older saves without a selection. An explicit choice survives template changes. The same preference is available in Combat feedback. Use Save interface style to apply a draft. Target and boss panels use the equipped frame, palette, engraving details and type. The ruby life fill, ward state, phase pips and weak-point intervals remain gameplay information.

Mouse and controller share one visible body per seat. The body outline follows the sprite or the pointed coil. A hidden lock cannot redirect the bar to an unrelated body. The pad cursor remains available on empty ground. During a committed, predictable area windup, secondary edges follow the current footprint. These indicate coverage at this instant. Evasion, movement before impact, later bounces and random or traveling secondary attacks can change who takes damage.

Search `sightline-` for 16 paired encounters. Capture `node balance/debuff-coverage.cjs --sightline-before` on the previous game with the review fixture installed. Run `node balance/debuff-coverage.cjs --sightline-after` on the revised game. The staged windups run on a slowed clock to compare the same positions. The controller case also checks the Wardrobe drafts, reduced rendering scale, hidden locks and blocked sight. Run `node --import tsx balance/probe_target_focus.ts` to compare actual cast forecasts with the simulation’s hit attempts on fixed targets.

### Art contacts, long names and active prompts

Search `facet-` in the [paired review](../../balance/reports/combat-popup-review/index.html#facet-chain-lightning). The 27 pairs cover five committed casts, six flights, four enemy bar layouts, two root escapes and ten harvest rites. Run `node balance/debuff-coverage.cjs --facet-before` on the previous build with the fixture installed, then `node balance/debuff-coverage.cjs --facet-after` on the revised build. The six flight clips and two cursor departure clips compare the same action with secondary contours disabled and enabled. Popup channels and floating text are off. Names, life values, live inputs and time remaining are intentional.

- The pointed body owns the inspection bar. A cast can mark additional bodies without stealing that focus. A shot stops at a wall or its last permitted contact. A delayed strike follows its placement. A dash looks only as far as the next obstruction. Direction changes, children and uncertain impacts use the live projectile or a brief contact outline. A contact can still be evaded.
- The encounter bar uses the existing boss policy and its phase and anatomy information. Inspecting that boss adds no second panel. A different enemy fits below it. Long names shed the optional species label first, then wrap at most once. The last line can end in an ellipsis.
- Root escape shows the next legal direction and the remaining hold. A rite animates the resource as cuts land, advances the bound key and drains the time track. These are direct control displays. They do not change the count of message emitters below.
- Run `node --import tsx balance/probe_art_coverage.ts` for a seeded comparison of the opening preview, flight and resolved contact set. This pass attempted 1,353 definitions across 18 delivery types. All 220 projectile definitions contacted a body. Of those, 175 gave a forward preview and 11 of the 175 added targets later. In total 867 definitions produced direct hostile contacts. The other 486 made no direct hostile contact in this setup. These include non-attacks, independent actors and conditional effects. The probe checks the casting actor in fixed packs, without every possible support combination, target movement, summon AI or network condition. The name and selection tests are `balance/probe_enemy_readout.ts` and `balance/probe_target_focus.ts`.

### Conditional contacts and pickup feedback

The [aftercast review](../../balance/reports/combat-popup-review/index.html#aftercast-bundle) contains 18 pickup comparisons and eight targeted encounters. Search `aftercast-` to isolate the set. The contact comparisons use the same casts with secondary contours disabled in the reference take. The pickup reference uses the previous text feed. The revised clips disable the notice channels, floating text and pickup names, except for an explicit hover and the named comparison. Ground labels and precise counts follow their existing settings.

- **Options → Notifications → Pickup feed (right side)** shows icons and counts by default. **Show item names in feed** also starts on. Switch it off to see names only on hover. Hiding the feed preserves both the names setting and the timer. Equipment inherits the dropped silhouette. The Memory families use their wisps. Vestiges close their facets, essence gathers into a cluster and Memory Essence traces its inner light. The ledger remains seat-specific, merges repeats, respects reduced motion and expires on the configured timer. The overhead pickup switch and the damage, XP and healing switches are independent.
- Forked Focus and the renderer share the same secondary selection, including status prerequisites and distance ordering. A returning axe cannot forecast piercing through the target that starts its return. The new landing direction must exist first. Summons and devices briefly mark the bodies they contact at reduced strength on the owner's side. An independent hit does not transfer combat credit or change the owner's combat clock.
- Run `node --import tsx balance/probe_art_coverage.ts --followup`. Each run derives the follow-up list from the current registry. The first run through the expanded course revisited 486 definitions using close targets, missing and present conditions, a wounded ally, prior casts, high-life targets that can take damage and live summon decisions. It exercises 79 summons, 79 constructs, 45 auras and five Spirit Totem placements. The socket sweep tested 248 compatible setups, including 75 full five-socket builds and 70 that passed a support to a summoned body. Fourteen controls withheld prerequisites. The two recall setups used lodged Impale, and three mine types received an explicit detonation. The Cistern split its targets across wet and dry ground. Bomber explosions were verified against actual life loss in the radial damage path. Only the totem cases explicitly exercise the plant windup via player-use input. Many tests deliver directly to isolate the effects.
- Compare the union of visible contact candidates across a cast against its attempted contacts. This includes live secondary strikes and the short impact confirmation. A match does not establish the exact moment of first visibility, the damage dealt or every possible build. During a sequence, an earlier deployment can attack while the later Art is active. The final follow-up observed hostile contacts in 229 cases, with 126 direct and 109 through owned actors, including six with both. The other 257 cases comprised 128 self actions, 45 auras, 36 constructs, 16 ally pulses, 15 targeted actions, 12 movements or marks, three non-impact domains and two healers. This breakdown describes the observed encounters. It does not classify these Arts as incapable of damage. Run `node --import tsx balance/probe_infostream.ts` to check pickup coalescing, setting persistence and snapshot round trips.
- Capture with `node balance/debuff-coverage.cjs --aftercast-before` on the previous pickup renderer with the fixture and contact comparison installed, then `--aftercast-after` on the current build. These comparisons add optional visual delivery to existing information. The underlying optional text emitters remain available.

### Orb pickups, Ward and the hotbar

[Open the mixed pickup comparison](../../balance/reports/combat-popup-review/index.html#orbfall-cascade) or search `orbfall-` for the 24 pairs. Each take follows the same staged route through a native simulation. The reference keeps the previous Resource Gains captions. The revised take hides battlefield text and notices. Life, mana, Ward, charge counts and hotkeys stay readable.

- Life carries a red drop along the bevel. Two mana facets meet at the opposite rim. Shield plates follow the active shield sector. Healing that spills into Ward closes a silver knot below the numbers. The strength follows the actual amount received.
- A charge lights the receiving flask or kindles the moving Wakeflame tile. A partial refund winds a clock backwards on the Art. A full refund opens the frame. A full resource can still feed a flask. A full Wakeflame bank can still shorten a cooldown.
- **Options → Notifications → Battlefield Text → Resource Gains** retains optional amounts. A capped pool no longer reports a gain. The source pickup event still carries its original value for skills and passives. The separate pickup feed covers inventory items.
- Run `node balance/debuff-coverage.cjs --orbfall-before` and then `node balance/debuff-coverage.cjs --orbfall-after`. The first run restores the earlier nominal amount in memory and omits the new HUD cues. The course checks the pickup controls, compares resource and cooldown histories and watches the rendered text. Run `node --import tsx balance/probe_orbfall.ts` for capped and split gains, couch ownership, snapshot interpolation, expiry and reduced motion.

### Healing Arts, ally recovery and enemy mending

[Compare the double heal](../../balance/reports/combat-popup-review/index.html#mendwork-crossover) or search for `mendwork-`. The 60 pairs cover 45 definitions that delivered healing and 15 additional cases. The original side keeps exact numbers. Four field Arts already healed silently. The revised side mutes all floating text, notices and pickup rows. Pool values, hotkeys and normal game UI remain legible.

- The Life orb carries the local recipient's cue. Other recipients use their own meter. A bright edge tracks only the newly restored portion, clipped to current life. The crest sits beside the bar with numbers enabled and above it with numbers hidden. A finishing heal briefly retains the bar. Another hit can erase the highlight immediately.
- Healing Numbers defaults on in Notifications. It controls the ten direct healing number sources independently of Damage Numbers, Resource Gains and pickup settings. Concurrent amounts use stable spacing. Quiet fields stay quiet. No extra numbers are generated. The audit already classified these as readouts, so the review queue stays at 53 source locations.
- Select the shape, trim and tint with `SkillDef.mendArt`. Use `false` to opt out of the meter accent or omit the override to inherit the source artwork or the neutral recovery cross. The receiver has one transient record, even for two shares of the same hit. Ongoing restorative streams retain their existing presentation.
- Run `node balance/debuff-coverage.cjs --mendwork-before` then `node balance/debuff-coverage.cjs --mendwork-after`. The reference mode suppresses the accent and restores the original unclassified amount in memory. Both runs compare 48 simulation samples at 24 fps, health, position, deaths and emitted amounts. The revised run checks actual positive number painting and matches cues to recipients. Set `POPUP_REVIEW_CASE` to comma-separated source keys to narrow the run. With `MENDWORK_PROOF=1` the after run checks default numbers instead, including separation on `crossover`. With `MENDWORK_PLATE=1` it reads captured stills for a contact sheet. These inspection modes leave the clips intact. `node --import tsx balance/probe_mendwork.ts` exercises registry coverage, simulation, co-op snapshots, expiry, geometry and reduced motion.
- These are controlled encounters in the native renderer. Some take the payload directly, including the AI heal action, delayed procs, a funded cohort cast and the Bone Golem's two pulses. They do not establish normal build availability or encounter frequency.
- Two gameplay findings remain separate. War Cry accepts Consecrated Echo, but the self delivery leaves no field centre for the support. The comparison uses Challenging Shout. Sanctus: Anointed Sentinels summoned guards without delivering its listed self-heal on a wounded caster. This case remains in the probe and has no success clip.

### Remaining feedback

Run `node scripts/audit-gameplay-text.mjs` and open [the filterable shortlist](../../balance/reports/gameplay-text-audit/remaining.html). The direct sources and the inputs to the shared refusal handler are grouped by player action. Expand a group to see its exact source locations. Use the stars to keep a local shortlist. The static comparison to `origin/main` at `8672d736` is separate from this checkout’s inventory. For the offline UI test, run `npx electron balance/popup-worklist-check.cjs` after generating the report.

The scan now finds 79 direct sources. Of those, 26 are intentional readouts and 53 remain for inspection. The eight remaining inputs to shared refusals overlap that list. These totals include inactive fallbacks and shared delivery functions. Shared payment fallbacks remain available. Toll, chart, hire and restoration callers already handle the balance check, and borough and forge callers supply their own response. The current Gloaming, waning, departure, moving hazard and local event definitions all have cues. All current rescues and turn-ins supply a release, field cue or recovered cargo. The cards for voyage landings, tolls, Bonewright choices, held time, directions and completed objective cues track direct canvas drawing separately. Keep intentional amounts and strategic news readable. The enemy and swarm announcement hooks remain in the static count even though the current roster does not use them. Keep exact amounts and XP preferences intact. Mu's zone cast seal has no authored line. The old Reliquary lesson notice in `containerPlace` is unreachable because that case already returns through `seatAccountRelic`. The active path records the lesson without that notice.

One systemic finding: unkinded floating text bypasses per-kind preferences in `drawTexts`, and the `combat` kind defaults on. Muting combat captions is therefore neither a complete audit nor a solution to the design requirement. Build the meaningful cues and retire their actual emitters.
