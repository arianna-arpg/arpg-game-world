# The Scene Fabric — one-time cinematic sequences as data

`src/data/scenes.ts` (defs) + `src/engine/scenes.ts` (the director).
Probe: `npx tsx balance/probe_scenes.ts`. Debut: **THE PROLOGUE** ("The Last
Mile") — a brand-new account's first New Game.

## Thesis

A scene is a short authored experience (an opening, a future Odyssey chapter
seam) played on ground the save never keeps, gated so it happens **once per
account, ever** — the flask-lesson graduation pattern applied to narrative.
Everything is data: the stages, the cards' prose, the waves, the executioner
and its verb, every timing dial (`SCENE_CFG`).

## Faction journeys and unfinished objectives

`src/data/tutorialObjectives.ts` authors the seven journeys. Each
`TutorialFactionRow.journey` chooses its outdoor terrain (`tileset`), objective,
opening, first-enemy clash guidance (`clashLine`), remembered death, road and
scenic sky. `rollTutorialDirection` rolls a cardinal bearing (`north`, `east`,
`south` or `west`) onto `tutorial_direction:<dir>` alongside `tutorial_faction:<id>`
so an aborted tutorial replays on the same ground and bearing; `prologueForFaction`
resolves these with `tutorialJourneyForDirection` alongside the faction's monsters
and commander, while the movement/casting lessons, faction ledger and Mu gate
stay shared.

| Faction | Terrain | Stated goal | Measurement |
| --- | --- | --- | --- |
| Goblins | `meadow` | Continue to Lastlight | Forward cardinal travel |
| Undead | `downs` | Survive the night | Elapsed time |
| Beastkin | `grassland` | Escape the hunting grounds | Forward cardinal travel |
| Demons | `cinderlands` | Outlast the cinder rain | Elapsed time |
| Carven Court | `hallowfield` | Leave the harvest fields | Forward cardinal travel |
| Seethe | `hivesands` | Weather the Seethe | Elapsed time |
| Gnolls | `foothills` | Get beyond the laughing packs | Forward cardinal travel |

When the teaching `clash` stage spawns its lone scout ahead along the bearing,
`SCENE_CFG.clashPan` smoothly pans `scene.focus` out to the scout, holds briefly
while `SceneGuide.clashHud` surfaces the live primary Art bind and faction-specific
elimination prompt in the shared beveled tutorial framing, then snaps back to the
hero (fading the plaque out immediately once the scout falls, or after the reading
hold).

`SceneAssaultStage.objective` separates the narrative measurement from the
director's clock. `progress.amount` is pixels for `road`, seconds for `elapsed`;
`interruptAt` is the unfinished fraction that summons the commander (authored
at 0.82). `surviveSec` remains the director's independent deadline (78 seconds),
so standing still cannot strand the tutorial. Either threshold advances to the
reckoning. `SceneGuide.journey` draws the faction-illustrated progress bar or
vigil dial at the top of the screen with a matching beveled hexagonal objective
prose plaque directly beneath it (respecting `Settings.firstStepsText`, ON by
default, and temporary Inspect reveal). The bar is clamped below 1 even across a
large frame or displacement, then retained **frozen and unfinished** while the
commander stands as the objective plaque fades out. It is never a successful
zone objective and pays no rewards. Assaults without `objective` retain their
existing survival-clock behavior.

Directional travel credit belongs to the local hero and begins at assault entry.
Any voluntary forward displacement along the objective's cardinal axis beyond
the furthest coordinate reached so far earns credit, **whether the hero walks on
the road proper or fights through the open terrain beside it**. Standing still,
moving purely sideways, backtracking over already-covered ground, and being
knocked back grant no distance. Dashes along new forward ground remain valid travel.

`SceneZoneSpec.road` creates a genuine continuous way in any cardinal direction,
centered on the staging ground. `engine/sceneRoad.ts` streams the existing
`road` doodads on an integer lattice in bounded windows around party seats,
culls them behind, and restores identical geometry on return. Radius and
spacing are authored (positive, spacing <= radius). Road membership uses the
same overlapping discs the renderer draws. The original ground and streamed
scenery reserve its shoulders. This is intended for open, ungridded scene
ground such as the boundless Last Mile, not a substitute for carving grid
corridors. The road has no destination, end marker or reachable boundary.

`SceneZoneSpec.skyCycle` pins a **scenic** day-wheel position; a stage's `sky`
eases it toward another position over `transitionSec`. The Undead opening
holds dusk throughout the lessons and enters deep night over the assault's
first five seconds. `sceneSkyTime` supplies the atmosphere and light layer
without moving `World.time`, changing cooldowns or exposing this off-graph
scene to weather. The ordinary simulation clock remains untouched, menu pause
freezes the transition, and leaving the staging zone releases the override.
The scene HUD reads that same scenic hour and omits the staging mint's cave
depth. `SceneZoneSpec.theme` can override the minted dress; the Last Mile sets
`ambientDark: 0` so its outdoor light is not pinned to an underground floor.

The early-fall covenant still leads directly to the faction's early-death
card and Mu. A rare commander kill also fells the hero before the wake; it
cannot become a living exit or a completed journey. Completion is still
stamped only when Mu opens.

`balance/probe_scenes.ts` covers all faction measurements, the incomplete bar
through arrival, idle deadline, pause, dusk/night transition, Mu release,
backtracking and off-road rejection, plus perpetual road geometry in all four
directions. `balance/probe_mu.ts` covers the mortal commander's fallen exit.

## The gate (`sceneDue`) — a scene only counts once LIVED

A scene is **not a run**. The completion key (`SceneDef.ledger`) stamps at
the `'home'` stage — until then the scene stays due: for a virgin account
(no roster vessels, no recorded deaths, no lifetime credits, no flask
graduation), or for **any** account that BEGAN it and aborted (the
begun-mark `<ledger>_begun`, stamped at start, survives whatever the
aborted attempt drifted onto the account). Quit mid-tutorial and the next
New Game re-launches it from the first card. Veterans predating a
newly-added scene are grandfathered by their own history: no migration
write exists or is needed; only a full account reset brings a scene back.
`?prologue` on the URL re-runs the debut for one page load without touching
the gate (the `?couchpads` lever precedent). Hooked at `startGame`
(`src/main.ts`) — the due test reads BEFORE a roster mode pushes its vessel.

**The run begins at the wake.** While a scene plays, the shell writes no
run save: `startGame`'s baseline persist, the 20s autosave, the menu-exit
persist and the `quitFlush` beacon all stand down, and `World.endRun`
refuses the forfeit ceremony (no banked death, no corpse — a plain walk to
the menu). The run's FIRST save is booked at `'home'` via `charDirty`, at
the bedside. An abort therefore leaves nothing to resume — starting a new
game is the one road, and it re-launches the scene.

## The staging ground (off-graph by construction)

`sceneBegin` mints the zone spec through `mintCave` into **`world.caveMap`**
(the sidezone idiom): `caveDepth` guarantees it never serializes (the save
writer only walks `zoneMap`; the restore sanitizer culls any def claiming
`caveDepth`), world events and weather stay out by derivation, and a save
written mid-scene resolves the player spot to the surface **return anchor**
— a quit resumes at the ordinary bedside wake with zero special handling.

Sealing (`sealStageZone`): `spoils: 'none'`, `packDensity: 0`,
`cohort: 'authored'`, empty packs, **`exits: []`** (entry falls back to zone
center; the script alone decides when you leave), hollows/puzzles/scenery
stripped, and `castSeal` copied from the stage spec where authored (THE CAST
SEAL, `docs/engine/castseal.md` — Mu's ground answers no button). **THE EMPTY-FIELD LAW**: after the load, every non-player actor is
swept — whatever a tileset's dress rows mint (the lea's gem cache), the
scene owns every body on its stage.

**Perpetual ground** (`SceneZoneSpec.boundless` — the Descent-abyss
methodology): the arena streams under the walker with no rim and no
reachable edge — dash any direction forever and the world keeps coming
(the prologue's Last Mile wears it: the road is longer than you). The
authored dress stays near the heart; every scene spawn already rings off
the hero's LIVE position (`swarmEntryPoint`), so the waves and the
reckoning follow wherever the runner goes.

Teardown (`'home'` stage): one surface `loadZone(START_ZONE)` (unwinds the
cave-return state, discards the stage's actors, lands at the bedside
`spawnAt`), then `delete caveMap[id]` — not even the session cache keeps it.

## The stages (open registry — `registerSceneStage`)

Core kinds: `card` (full-sim hold under a DOM story card; the engine holds
the pending card and probes ack it with `sceneCardAck` — no DOM required),
`drill` (teach-by-doing goals filling one bar: `move` counts the hero's own
displacement, `cast` counts seat-pressed casts noted at the `applyInputs`
artery), `clash` (scripted spawns → clear → breathe), `assault` (timed
escalating waves + a survival clock; the last row repours on a cadence),
`reckoning` (the cinematic fall), `home` (teardown). A new beat is a kind +
a handler — never a rewrite.

The director (`updateScene`) hooks `World.update` **on the raw clock,
before the timeflow gate's early return** — scenes own their holds and must
breathe through them; it yields only to `'menu'` holds (the true pause).
While a scene runs it owns `world.screenFade`, and the renderer reads its
HUD channels: `scene.bar` + `scene.prompt` with a **seat** per stage
(`SceneHudSeat` — `'hero'` floats the bar + prompt just above the player's
head in world space, unmissable and training the eye upward: the drill and
the clash default there; `'top'` takes the encounter bar's screen chair:
the assault's dawn clock hangs over the whole field; `{bind:…}` tokens
resolve against live binds at either seat) and `scene.focus` (**the
cinematic eye** — the one camera-override lever, `renderer.ts` follows it
in place of the hero while set; the pan is the director lerping the point,
so drawn == scripted).

## The covenant and the seal

**Nobody truly dies on scripted ground**: every player-seat lethal blow
routes through `onPlayerDown`, whose head asks `sceneInterceptFall` first.
THE BODILY FALL (her ruling 2026-09-01): the seat goes DOWN through the
world's own `downed` state — exactly onPlayerDown's co-op shape — so a
scene death reads as a death from its first frame (inputs refused,
regeneration refused, life at zero); never killed, no wipe, no mode
respawn, permadeath untouched. While another seat still stands (couch) the
ordinary revive law may raise them and the scene plays on. Once NO seat
stands, the field is felled (`fellSeats`: guards on, `scene.fell`) and the
script answers per stage kind (`SceneStageHandler.onFell`): `'play'` keeps
the fall in place (the reckoning — the Father finishes the horn over the
bodies, see THE FIELD-FALL SURGE below); `'skip'` stages pass it on; the
fall LANDS on the nearest `'land'` stage downstream (the wake card) after
THE FUNERAL BEAT (`SCENE_CFG.fallWaitSec` — the world breathes over the
body before the dark rises), with `scene.landed` set so a landing card may
show its `fallCard` page instead. **Every stage between is skipped, so a
death before the Father is met never summons him**: he is a wall you reach
alive, and a player the tide ended got everything the road had to teach —
the revenge chain keys off the faction stamp, never off having met him. A
scene with no landing keeps the old guard (stood up, invulnerable) rather
than strand a downed party. The ALL-DOWN terminator (the co-op wipe belt in
`World.update`) stands down whole while a scene runs — the scene owns every
fall; a wipe there would end a run that has not yet begun.

**Nothing on scripted ground pays**: every scene spawn is stamped
`noBounty` (xp + loot + gems + orbs sealed whole at the kill path) and
`eventKey: 'scene:<id>'`, over the zone's own `spoils: 'none'`. Scene
spawns arrive **already hunting** via the wave-frenzy overlay
(`applyWaveFrenzy` + `swarmEntryPoint`, both now public — they were already
the shared grammar of extraction/borough/harborhold assaults).

## The reckoning

THE AGENCY BEAT (her overhaul 2026-08-30): the world is **never held**. The
commander arrives just past the screen's edge (posted via `aiPost`, kit
AI-banned, marked by the attention fabric's chevron — `scene.mark`), and
after `graceSec` the director orders its verb **through the real `useSkill`
pipeline** — a TEN-second honest cast bar the player freely spends trying
to stop. Interrupts delay, never deny (the muster re-arms); THE ENRAGE
answers a commander bled below `floorFrac`: honestly mortal throughout, he
furies (rally worn, the ground kicks) and the bar SURGES to its last
breaths (`enrageLeftSec`). A truly-finished Father just fades the stage
forward after felling the hero (the dead-commander lane — never a living
victory or a lock).

**THE FIELD-FALL SURGE** (her ruling 2026-09-01): the reckoning PLAYS a
fall in place (`onFell: 'play'`) — nobody ever arrives here felled (an
upstream fall lands on the wake instead), but the tide may take the last
hero while the horn is still winding. The covenant lays the field bodily
down where it stands, the live muster surges to its last breaths (a muster
ordered over an already-felled field opens surged), the witness walks the
eye out over the bodies, and the horn still ends the road on screen; the
wake that follows says the horn was heard, because it was.

**THE WITNESS** (her pass 2026-08-31, `SCENE_CFG.firePan`): the fire-off is
ALWAYS seen. As the muster enters its last `leadSec` of cast, the director
walks the cinematic eye out to the caster (smoothstep over `travelSec` —
the renderer snaps to `scene.focus`, so the director owns the ease), the
fury flares as the wind-up's tell, the horn fires ON SCREEN however far the
player has run, the eye holds on the detonation for `dwellSec`, then walks
home at the `backSec` pace — the last thing the dark takes is the player's
own fallen body (`blastWaitSec` is sized past the walk home). An interrupt
mid-pan walks the eye back the same way: agency keeps its camera until the
next tail.

**THE FELLED FIELD** (the same pass): the blast's end is BODILY. The nova
catches everyone it reaches at the one death chokepoint (the covenant's
guard), then the director's sweep (`fellSeats`) lays **every** seat down —
the runner past the nova's rim included — through the world's own `downed`
state, so the whole death-lock arrives from standing law: `applyInputs`
refuses the seat, regeneration refuses the body, `kill()` can't re-enter,
and no ally stands to revive. Life reads honest zero; the blast's own
knockback still hurls the body (the death read); the renderer draws a
downed seat AS ITSELF crushed (`VIS_CFG.body.fallenPose` — the rampage
fell-face read on flesh, breathe stood down). The `'mu'` and `'home'`
stages stand the slain back up by hand.

The prologue's verb (`hordefathers_reckoning`) rides
`NovaDelivery.affects: 'all'` + `occlusion: 'free'`: the blast spends the
caster's own horde as gladly as its enemies, and no tree saves what the
horn has claimed — but **`spareCaster: true`** keeps the author out of his
own audience (him AND his carried anatomy parts): without it an enraged
Father at his floor died to his own verb and the stage limped out through
the dead-commander lane, unfelled and unwitnessed.

The debut executioner — **Ghorvane, the Hordefather** (`goblin_colossus`,
`data/monsters.ts`) — is a real anatomy-gamut composite held for the
Odyssey road: crack the Warhorn Unending and the Reckoning is silenced
(`breakDisables`), gut the Skewered Idol and the father loses heart. It
joins no spawn table; scenes and the future questline stand it up.

## Couch + hint bar

The pause menu's couch-join row hides while a scene runs (the cinematic is
authored for the one hero living it). The bottom keybind strip is retired
by default (`HINT_BAR_ENABLED`, `src/ui/panels.ts`) — the drill and the
Waking House teach the binds now; the machinery stays whole behind the one
lever.
