# Player affliction screen effects

For the actor materials, full native debuff inventory and combat playtest notes,
see [Reading debuffs on the actor](debuff-visuals.md). Shock now draws forked
strokes at the side edges through the same Gentle, Still, and Off settings.

Each ailment retains its own material effect,
including when several are active at the same time. The prior combined
low-life-tinted wash and strongest-three motif selection have been removed.

- **Bleed:** filled blood trails and pendant drops sliding down both sides.
  A mild bleed is highly transparent; a serious bleed thickens, lengthens and
  strengthens the same material.
- **Burn:** kindling and ember trails rise along the edges, with small flame
  tongues licking the lower rim. Burn does not recolor a whole-screen wash.
- **Poison** fills a skull vial according to the actual stack fraction.
- **Doom** closes the jaws of a violet mask as its armed clock runs down.
- **Impale:** small metal spikes point inward from all four screen edges while
  the status is present, with matching lodged steel on the affected body. This
  presence cue does not forecast a future hit; see `impale-cues.md`.
- **Other effects:** configurable profiles or separate colored fallback marks.
  No strongest-effect selection hides another active family.

## Severity and coexistence

Every family reads its own incoming pressure against current life. A large
burn leaves the size of a mild bleed or poison vial unchanged. Sources
within a family combine their pressure for the common background only.
Burn and Scorch contribute to the same rising sparks. The flame and
cracked ember each follow their own damage and clock.

Each active family has a quiet presence floor, even when defenses prevent
near-term life damage. Severity scales its opacity and geometry above that
floor. Full life does not suppress the effect. The independent low-life
warning keeps its own red palette, heartbeat and control; it neither selects,
recolors nor replaces an ailment layer.

The opacity budget covers overlapping layers. Broad effects such as blood
and the fire trails use a shared allowance across the screen. The side
materials are clipped to disjoint vertical intervals. The compositor
charges their largest floor and largest extra intensity against that
allowance. A distant material can stay legible as more conditions arrive.
The low-life warning and the HUD each have their own rendering pass.

### Crowded edges

The renderer fits the preferred heights in `RIM_MATERIALS` into two
narrow strips. It adjusts neighbouring heights together to minimize
displacement. Stacks change the existing drawing. Pressure can change
the space it needs. The default settings in `AFFLICTION_CUE_CFG.layout`
give one or two effects their repeated positions. At three, each keeps
a single impression per side. By six, each occupies one side. When
the combined height outgrows a side, the art scales proportionally.
There is no cutoff. The HUD above Life carries exact counts even when
the shapes become too small to count individually.

In Gentle, the renderer remembers sides for the current player, fades
copies as space changes and rebalances after a cleanse. Still uses a
settled fit. Off leaves the original body treatment available. As the
local view fills, duplicate ink and colour pips recede. Native physical
effects, other actors and the status grid remain. The fixed placement
switch exists for reproducing the earlier captures.

A profile sets the maximum work per side. A growing stack can loosen
individual threads or increase the number of grains within that limit.
Blood and sparks fade around their animation loops.
Options → Display & motion → **Ailment Screen Effects** offers Gentle, Still and Off.
Still freezes these material motions; Off removes the layers. Specialized
control effects (frost, stun, faintness, etc.) and survival/low-life controls
retain their own behavior.

## Control and perception

A status with a dedicated screen effect can use its screen kind as the
family in `FAMILY_RIMS`. The attachment uses the same seats, opacity budget
and motion settings as other side art. The existing screen effect retains
its own controls. A change of kind prevents the old attachment from
appearing on top of a new treatment.

Give both stages of a buildup matching heights to transfer the occupied
space directly. The outgoing shape fades into the incoming one at the
actual conversion. Two independent grants still get two spaces. For a
stack-scaled pall, the first stack has a legible outline while the wash
tracks the full intensity range. Darkness and pall ease independently
using the control renderer's entry and release times. The compass current
checks the occupied sides, heights and opacity before painting each arrow.

## Shared families

`composeAfflictionPaint` resolves the local player's screen from the same
family grouping used by `composeAfflictionEdge`. A row in `FAMILY_RIMS`
pairs a status with its expected family, drawing, colour, clock and preferred
heights. Changing the status to a different family bypasses the old drawing.
`AMBIENT_WEIGHT` controls how much of each background remains. Zero keeps
only the individual designs. They use the same spacing, crossfades, opacity
limits and motion settings as the other side materials. The Scalded wave
reads `bankFrac` from the actor or snapshot and adds a hot core only for
an existing bank. Impale uses one steel border plus a separate point for
each bank. Neither display predicts a discharge.

## Material edges

Set `screenCue.motif` on the status and give it a profile in
`RIM_MATERIALS`. Choose the shape, normalized anchor positions, depth
and period. The painter derives highlights and shadows from the source
colour. The narrow terrain effects keep their own positions near the lower
sides to avoid a sudden screen wash when crossing a shoreline.

The renderer tracks each material for the current player. Gentle mode
blooms for 190 ms and recedes over 230 ms. A refresh continues the motion.
Only the paint lingers after a cleanse. Death, changing seats or switching
off the layer clears the corresponding history. Reduced motion uses Still.
The transition shares the same total opacity limit as other afflictions.

Each selective restriction also marks the affected slots on the bearer’s
bar. Use the resolved Art tags and the status’s `forbidsTags`. A shared
Art can take more than one binding. A refresh leaves the binding in place.
An expired binding releases its slot immediately, even during the short
retreat of the edge material.

Root strands follow accepted alternating inputs. Buildup uses the ceiling
of the latest application, including bonus stacks. The coal, brand and keg
take their countdown from the earliest live expiry payload. A visual
registered for a possible rupture is insufficient to light the fuse. The
network snapshot carries an optional armed flag and any changed ceiling.
The recipient uses the flag only for presentation.

The movement brushes in `movementMaterials.ts` share their palette,
timing and side limits with the other materials. A shallow wake, the
deeper breaker and Soul-Chill occupy separate heights. Contact refreshes
the movement penalty each tick. Keep idle motion on the shared clock
and reserve the stack fraction for changes such as fractures in cold wax,
the iron tread and the Boreal field lines.

For continuous footing, regions and moving surfaces report eligible
contact every simulation step. The active water depth replaces the
previous depth. Soul-Chill, Bog Rot and the entry stun stay independent.
Only the specific status instance owned by the surface releases on exit.
A timed hit keeps its own potency, caster and duration. The tentacle
field releases immediately and its edge withdraws over 60 ms in Gentle.

For a taper, scale the penalty by the square of the remaining fraction.
Default spans in seconds are 0.20 for Wading, 0.24 for Swimming, 0.16 for
Seabed, 0.40 for Bogged and 0.44 for Sodden. Affliction recovery scales
the span. The footing visual signal uses the square root of that weight
so the body and edges fade linearly on the host and on connected clients.

The seven stacking brushes in `stackMaterials.ts` share the rim clock.
They read the fraction of the actual cap, including independent lanes.
The debuff icon keeps the exact count while the edge eases between steps.

The twenty brushes in `markerMaterials.ts` separate carried marks from
stat changes. Exposed opens with the real stamped life window. Replicas
read the host’s anatomy state. A status with `screenCue.trackDuration`
uses the fraction remaining on its own clock. Blooming shares its bud
between the edge and the timed shoulder part on the minion. If a replica
has no timer, leave the stem in place and skip the countdown. The owner
does not inherit the minion’s screen treatment.

When a buildup is consumed, its successor can inherit the same screen
position. Give both materials the same preferred heights and configure
the status’s normal `buildup.into`. As one replaces the other they share
one space and crossfade over the entry time. If they are both active
they keep independent spaces. Beheld and Seen use this transition, as
do Queasy and Retching.

Run `node balance/debuff-coverage.cjs --rim-pixels` to check side coverage,
the clear center, transitions, redraw stability and motion preferences
at three sizes. With captures available, inspect a specific crossing using
`npx electron balance/affliction-rim-sheet.cjs --full --case=rim-swimming-and-soulchill --at=16`.
Frame numbers start at zero.

Run `node --import tsx balance/probe_afflictioncues.ts` for pressure,
stack, overlap, seat and expiry checks. The [comparison course](gameplay-text-audit.md#affliction-comparisons)
also records native encounters with floating amounts off.

## Pressure estimate

`afflictionPressureOf` reads a two-second window capped by remaining duration,
integrating stacked DPS, ramp/taper curves and pending reapply bursts. Typed
damage-taken modifiers, ES DoT resistance/bypass and current ward, absorption,
energy shield and mana shield are accounted for. Temporary pools are shared
across ailments. Eight forecast slices approximate shield depletion. Doom
reads the actual armed rupture bank versus current life, growing toward its
fuse, rather than pretending that payload is a ticking DoT.

This estimates incoming pressure, not time to death. It does not predict
future healing, attacks, changing immunity, buffer decay, random survival
procs or side-effectful life interceptors. Staggered damage remains owed
pressure. The estimator does not mutate combat pools or roll RNG. The visual
escalation band is configurable (default 4–65% of current life); it is applied
independently to each family's pressure.

## Extension contract

- `src/data/afflictionCues.ts`: open family profiles, gestures, opacity ranges,
  reach ranges, counts, periods, draw order and the common clutter budget.
  Unknown profiles get a neutral fallback.
- `StatusDef.screenCue`: `{ motif, color, intensity }` selects/customizes the
  layer. `false` opts out when another visual already suffices. Damaging and
  cull statuses inherit fallbacks; no monster/skill-name renderer branches.
- `src/render/vis/afflictionEdge.ts`: independent layer composition and painters.
  Composition retains source status ids, individual severity and color.
- `ActorW.afflictionPressure`: host-derived per-player pressure; `StatusW.dot`
  preserves custom untyped DoT presence without inventing client damage.
  Cure clears both, and dead/downed heroes receive no ailment layers.

The shared screen follows `world.player`, including a remote client's own
seat, without merging other players' ailments. Couch guests keep their own
existing HUD/body indicators. Supplemental cues remain optional when a bar or
other behavior already conveys the mechanic; distinct timing outcomes still
need their own readable result.

## Verification

`npm run probe -- afflictioncues` covers real typed damage, shared defenses,
expiry, Doom, individual severity, simultaneous families, no top-N cutoff,
quiet-presence budgeting, fallback/opt-out, settings and owning-seat co-op.
Run `npm run check` and the simulation smoke suite for data changes.

After a build, `npx electron balance/affliction-cues-ui.cjs` uses the actual
renderer in a hidden window with disposable saves. It checks mild/strong
blood, burn and poison at full life; still/animated pixels; all four effects
at once; each effect's contribution when individually removed; transparent
center; low-life palette independence; cure/death/downing; and options.
Captures/logs live under ignored `balance/reports/affliction-*`.

No combat captions are removed by this screen-layer pass. Doom's body warning
and caption-free detonation are covered separately in [Doom cues](doom-cues.md).
Long-session comfort and dense
encounter playtesting remain before declaring the pass Done.
