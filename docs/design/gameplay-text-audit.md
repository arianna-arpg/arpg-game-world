# Gameplay text → visual cues: migration backlog

Refreshed 2026-11-25. Of the 41 tracked families, 29 have visual replacements awaiting encounter playtesting, seven still have open or partially replaced events, and five are broader information surfaces under review.

The player must be able to recognize a gameplay event and respond without reading a sentence or a combat label. Give a cue to the actual body, object, place and time involved. Its buildup, commitment, interruption and recovery should agree with the mechanic. Reusable, configurable visual families carry that information; captions are retired as their replacements become readable.

This updates the [August census](show-dont-tell.md). Its historical counts and permission to keep mutable combat cries are not the current standard. The newer rule in [CLAUDE.md](../../CLAUDE.md) takes precedence. Moving a caption into a notification feed or making it optional does not, by itself, meet the rule.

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

The topic register also covers ordinary dialogue, names, destinations, transaction details, quest progress, damage, healing and item amounts. Those need a separate decision about information density. Third-party UI can add text beyond these source routes.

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
| GT-036 | P2 · Review | `Wave … in …` and `world.objectiveText()`. | Advancing arrival marks, visible objective objects/states and a nonverbal readiness/countdown shape. Trace objective variants before replacing the common renderer. | [objective HUD](../../src/render/renderer.ts#L8291), [wave HUD](../../src/render/renderer.ts#L8336) |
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

One systemic finding: unkinded floating text bypasses per-kind preferences in `drawTexts`, and the `combat` kind defaults on. Muting combat captions is therefore neither a complete audit nor a solution to the design requirement. Build the meaningful cues and retire their actual emitters.
