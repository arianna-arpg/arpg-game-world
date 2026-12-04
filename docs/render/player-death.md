# Player death presentation

A solo run-ending death rises for 0.95 seconds, cracks for 0.65 seconds,
then breaks into fragments of the character's own rendered silhouette.
The epilogue starts fading in 0.2 seconds after the break and reaches full
opacity over 1.15 seconds. The complete sequence lasts 2.95 seconds.

A local light pulse gathers in the final 0.07 seconds before fragmentation,
peaks at the break, and disperses over 0.28 seconds. `flashLeadSec`,
`flashSec`, `flashAlpha`, `flashRadiusScale`, and `flashColor` control it;
zero duration or intensity disables it. Its approved radius is 5.5 times the
body radius, at 0.9 intensity. The pulse follows the raised body
and uses the shared glow painter, with no gameplay light or damage effect.
The same pulse also washes the whole game view, above its veil and canvas
HUD, at `screenFlashAlpha` strength (0.42 by default). Zero keeps the local
body burst alone. Both flashes share their timing and color, so their peaks
and decay stay synchronized.

`src/data/deathPresentation.ts` owns the timings, lift, fragment count,
velocity, gravity, spin, crack color/width, and initial scene dimming.
`enabled: false` restores an immediate epilogue. Zero-length phases are
supported. `deathPresentationPose` is the single pure timeline used by the
engine, body renderer, and shell. Future visual variants can consume this
same timeline without touching kill logic or persistence.

The actual death remains immediate: the actor is dead and untargetable,
its killer attribution is unchanged, and main.ts books the corpse, ledger,
rewards, and durable save/wipe once. The presentation is transient world
state, never saved or replicated. It starts at the run-end seam so the dead
hero is drawn on the first death frame. Its raw clock ignores gameplay
holds; ambient rendering and existing hit flashes/text continue, while
combat, enemy AI, and reward-producing simulation stop. The actor's position
never lifts: canvas transforms carry the motion, preserving the corpse spot.

The renderer captures the ordinary body/look and adornment bakes once and
clips that image into deterministic fragments. It uses no gameplay RNG and
allocates no particle actors. Fragment count is bounded to 3–64. Portrait
storage follows the transient sequence through a WeakMap; two scratch
canvases are reused for the masked crack lines.

The epilogue's DOM fade uses opacity only and disables its footer actions through
the reveal. It opens once; the rendered world reaches full dark before the
loop stops. New runs clear the pending epilogue and use a fresh World.

Existing alternative death contracts retain their own behavior: revivable
co-op downs, scripted prologue falls, Descent resurface, survived mode
respawns, and fallen-vessel sanctuary transitions. Network run-end routing
and deliberate forfeits retain their immediate epilogues.

### Death Recap

Each hero keeps a bounded history on the simulation clock. The down freezes
that hero's last eight seconds before any party wipe or sanctuary transition.
A revive starts a new history. The host sends each remote player their own
summary with the run-end message. Death Recap opens from the lower-left
epilogue button into a dedicated reader. Back or Escape restores the appraisal
and keyboard focus. An open inspection gets the first Escape. Shared-screen
players choose a character inside the reader. Voluntary departures skip the recap.

Use the damage packet's source name for hits. The status tick collector carries
the contributing afflictions into each element's pooled wound. For other effects,
pass the effect and source to `landLifeDamage` when the normal life defenses
apply, or use `debitLife` when the combat rule has already priced a direct debit.
The recap reports observed life and shield changes. Overkill is separate from
life lost. A credited killer can still be shown when the final effect is unknown.
History limits and the number of visible rows live in `engine/deathRecap.ts`.

The reader opens on the final event and a line of actual life and shield lost
in each time interval. Overkill stays with the fatal event. Selecting a point
opens a source pie for that interval; the whole-window control uses all
retained events, including those beyond the visible log. A slice and its
labeled row open the same effects and defense readings within that selection.
Fully guarded events remain inspectable even when there is no pie area.
Partial intervals are marked and unobserved intervals have no plotted value.
The fatal effect supplies the header's runic seal and its recorded damage
type supplies the accent shared with the fatal diamond. Catalogued Arts open
their reference from the header using the normal inspection control.
The number beside a point is that interval's combined life and shield loss.

The pie can group loss by attacker or damage type. Small sources share one
remainder row. Mixed hits allocate shared pool costs by their measured type
proportions, with unresolved costs in Unattributed. Mana spent, blocks and
deferred wounds appear in the details. The combat log and defenses at death
open independently of the charts.
Hovering a source or focusing its legend row lights the matching slice.
Activation opens the detail and preserves the selection as the pointer moves.

The opening death screen fits the appraisal and its actions. Selecting Death Recap
opens a larger reader at the same screen center. Back or Escape restores the
appraisal's size and scroll position. Both views keep their navigation footer
visible when the body needs to scroll. Chart details unfold beneath the selected
point and keep the source controls mounted. Native disclosures use the same
Wardrobe timing as the page transition. Reduced motion shows the final state
immediately.

Journaled hits measure each received type after conversion, before and after
armor and resistance. The fatal line and expandable combat-log rows use those
observations. Later hit modifiers, block, resource spending and overkill have
separate meanings. Periodic ticks measure the protection applied to that tick;
an affliction can already have been priced at application. Group percentages
use summed incoming and remaining damage, and identify partial coverage.
Direct life debits and earlier reports can show the outcome without a measured rate.
An Art link uses its recorded skill ID and opens the catalog reference, including
when the inspecting player has a different build or has never learned that Art.

Run `npm run probe -- deathrecap` to check attribution and lifecycle, and
`electron balance/death-recap-ui.cjs` against a built game to check navigation,
keyboard access, narrow layouts and continuation.

For a hands-on look, `electron balance/death-recap-scene.cjs` opens the
current game at the same two-attacker encounter and prints its local browser
URL. Reloading that URL stages another encounter. Closing the desktop
preview ends the session and cleans up its temporary build, profile and saves.

Verification: `npm run check`, `npm run probe -- playerdeath`, the existing
corpse/couch/scenes/resurrection probes, `npm run sim -- run --suite smoke`,
and the Electron boot smoke. Visual QA uses an isolated account and blocks
the disk-save endpoint; inspect rise, cracks, shatter, and gradual epilogue
reveal through the real renderer.
