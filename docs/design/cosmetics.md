# Account cosmetics and the Wardrobe

The Wardrobe is available from the collapsible Menu → Wardrobe and the
Vault/Reckoning footer. It previews locked and owned choices without equipping
them. Equip saves immediately; Original appearance clears one slot. Skill
skins and colors have an account default plus optional choices per skill.
An explicit Original appearance on a skill suppresses the account default;
Use account default removes that override.

The Menu entry is never gated by character-panel seals, including Mu. The
pause menu's duplicate Wardrobe button is removed. Back closes the in-world
Wardrobe directly; the Vault keeps its original return/seal closure. Normal
solo opening holds the existing pause surface. During a timed harvest it
opens without adding a pause hold, so appearance access cannot freeze the rite.

The catalogue covers character models, character skins, character effects,
footprints, avatars, skill skins, skill colors and summon skins. The original
17 choices are joined by every registered class silhouette, four exclusive
models and Prismatic Ink. The expansion adds four more female models, Mu wisp
silhouettes, Town Portal animations/colors, hotbar frames and projectile skins.
Purchases use the existing account credits at
the Reckoning, before its normal seal discards unassigned essence. Opening
the Wardrobe from that screen retains the original seal closure. Nothing
introduces a second wallet, gameplay power, a payment provider or a checkout.

## Combat symbols

Open **Wardrobe → Combat symbols**. Select Healing or Damage, then choose a
default or search for an Art, effect or Inscription. Damage types have their
own defaults. **Both**, **Symbol only**, **Number only** and **Hidden** apply
to each selection. Apply saves a choice. Remove override restores inheritance.
Choosing Original on a source keeps that source's native design even when
the broader default uses a custom one.

Healing starts with the original design and any existing amount. Damage
starts with numbers. Options still controls the numbers, attribution, scope
and aggregation. A silent field stays silent. A viewer can choose symbols
when numbers are off. A symbol changes the receipt, leaving the Art skin,
casting animation, health bar and danger indicators intact.

Springwater, Vigil, Heartbeat, Oathblade, First Flight and Cinder are free.
Sanctuary requires a completed quest. Night Tide, Marrow, Pack Sign, Red
Communion and Royal Dawn unlock at 3, 5, 10, 15 and 20 explored zones.
Locked designs can be previewed.

Quiet gains such as life on block use a symbol on the recipient’s life
meter. Hiding their symbol leaves the normal change in life visible. A
field shows where healing is available, even when nobody needs it.

### Extending the collection

- For a quiet heal, pass the actual return value of `healBy` to
  `paidRecovery`. Set the shape, trim, colour and continuous behaviour
  in `src/engine/recoveryVisuals.ts`. Keep the paying proc or Inscription
  as the source when it is known. Continuous gains hold one mark.

- Register a cosmetic in `src/data/combatSymbols.ts`. The same drawing
  recipe serves preview, health meter, Life orb and damage popups.
- The viewer's account stores `symbolPrefs` outside the shared appearance.
  Snapshots carry the cause of a payout. Each viewer chooses its appearance.
- Emit a stable Art, effect, support or proc ID at payment. Use `IMPACTS`
  for a named secondary hit. Never infer identity from translated prose.
  The picker derives its sources from content in `src/data/combatSymbolSources.ts`.
  A socket modifier alone grants no independent receipt. A single attributable
  proc can use the Inscription that triggered it. Shared procs keep the effect ID.
- The first match wins in this order. Source override, dominant damage type,
  channel default, built-in treatment. Summed hits with different causes
  lose the single-source override. A labelled subtotal retains its own cause
  when unambiguous. Check the silent, zero-gain, mixed and co-op cases.
- Run `node --import tsx balance/probe_combatSymbols.ts` and
  `node balance/debuff-coverage.cjs --combat-symbols` for payment and renderer checks.

## Content and ownership

- `engine/cosmetics.ts` defines the presentation schema, slot vocabulary,
  registry and checked `registerCosmetic` entry point.
- `data/cosmeticModels.ts` composes exclusive models from reusable parts;
  `data/cosmeticGlyphs.ts` authors garments, hairstyles, heads and accessories
  in the existing vector-op grammar. Models have no gameplay definitions.
- `data/cosmeticExpansionModels.ts` / `cosmeticExpansionGlyphs.ts` add the
  next female models and separate Mu silhouettes through that same grammar.
- `data/cosmeticStyles.ts` describes projectile glyphs, animated portal rings
  and hotbar palettes. `render/vis/cosmeticEffects.ts` paints these in the
  game and preview. New styles are data entries referenced by cosmetic IDs.
- `data/cosmetics.ts` authors the collection, creator attribution,
  acquisition rules and visual budgets. A new entry in an existing category
  uses the same UI and resolver. Optional `skills` restricts compatibility.
- `meta/cosmetics.ts` owns equipment validation, achievement settlement,
  purchase debits, grant provenance and external entitlement reconciliation.
- `Account.cosmetics` holds receipts and equipment independently of a run.
  Save/load is additive: existing accounts keep their progression. Unknown
  mod receipts are retained; unavailable or unowned equipment is omitted
  on load. Receipts contain an item, a source and a reference.

Achievements use the existing GateRow vocabulary and account/run ledger
union. The normal progression sweep banks them while playing; opening the
Wardrobe also reconciles the durable account ledger. Use existing stamped
ledger or quest keys. A new `level`/`classLevel` condition outside the unlock
catalogue must also be enrolled in the existing milestone derivation;
the cosmetics catalogue does not manufacture those progression events.
Catalogue unlock references are not currently supported as cosmetic gates
(the resolver intentionally refuses them).

Appearance is not gameplay equipment. The paint schema contains a model look, color,
material, adornment and decorative motif. It has no modifiers, damage,
collision, targeting, delivery overrides, charge or timing fields. The
renderers derive a BodyLook copy and never mutate Actor or SkillDef combat
properties. Summons follow their owner chain, including nested summons.
Mercenaries and unowned enemies do not inherit the local account's choices;
possession keeps the foreign body's identity.

## Models and skins

`playerModel` chooses a presentation-only `paint.look` and base palette.
`playerSkin` then layers color, material and adornments on that result.
For example a Warrior can wear `model_necromancer` and Moonglass together;
the original actor's class, look, radius, anatomy, skills and stats stay intact.
The renderer resolves both baked and live parts from the selected model.
Summons use their separate summon-skin slot for palettes. Skill skins may also
replace particular summoned bodies through `paint.summonBodies`, keyed by
monster definition ID and resolved against the actual summoning skill. Legacy
Golems debuts this with the five original golem designs, freely included for
every account. Their existing looks and animations are preserved; the selected
summon appears in the Wardrobe preview. See [the golem contract](../render/golems.md)
for composition, attribution, co-op and extension details.
Legacy Amalgamation and Legacy Spirit Companions extend this to six more
summons, including Spirit Pyre's Raging Spirits. Channel-release summons also
preview their authored body. Their reusable anatomy and retained originals
are documented in [the summon contract](../render/summons.md).
Legacy Skeletal Mages preserves the four mage schools and Ossuary Lich, including
the Skeleton Archer tree's mage forms. Skills with multiple authored bodies
offer a preview-only form selector derived from their pools and trees;
see [skeletal mage anatomy and previews](../render/skeletal-mages.md).
Legacy Undead Courts preserves seven advanced skeleton, abomination, flame and
wraith forms across five summoning skills, including both Spirit Pyre branches.
It leaves unmapped base forms unchanged. See [undead court anatomy](../render/undead-courts.md).
Legacy Hunting Falcon restores Cast the Falcon's original shared bird look.
The new [avian kit](../render/avians.md) also distinguishes wild vultures and
shrikes; their native appearances are independent of player Wardrobe choices.
Legacy Hounds retains Pain Hounds and three bonded breeds. Retaliation
references and compatible tame-body mappings now feed the shared preview list;
bond markers resolve to their owning skill. See [canine anatomy](../render/canines.md).
Legacy Spiders retains five bonded spider/nest forms and Lay Brood Egg's
hatchlings. Payload instances resolve their existing host skill for cosmetic
selection; previews follow authored hatch references. Shared capture skills
offer multiple families while each skin's card starts on a relevant body.
See [spider anatomy and silk structures](../render/arachnids.md).
Legacy Stalkers retains bonded Steppe Strider and Veilstalker appearances.
Their [longlimb anatomy](../render/stalkers.md) mixes new parts with the canine
kit and uses the same family-aware previews without additional UI rules.
Clearing the skin reveals the chosen model's palette; clearing the model
restores the current character's silhouette. These slots persist across runs.

Class models are registered from `CLASSES`, so adding a class automatically
adds its model to the Wardrobe. Wearing it grants no class progression.
The exclusive starter collection is Mooncourt Duelist (silver braid and split
coat), Roseguard Valkyrie (copper braids and broad armor), Amethyst Veilweaver
(flowing hair and gown), and Lantern Nomad (coat, pack and lantern). The first
three are feminine presentations; there is no gender restriction on equipment.
Their hair/complexion variants use explicit glyph colors while clothing
responds to skins. Catalogue thumbnails and previews use the world body baker.

The second female collection adds Fernveil Huntress (feather-cut cape and bow),
Tideglass Corsair (tricorn and copper hair), Sundancer Adept (ponytail and paired
ring blades), and Winter Matriarch (gown and crystalline collar), bringing the
exclusive hero roster to eight models, seven with feminine/female presentation.

## Mu vessels

Mu explicitly marks its player actor `cosmeticKind: 'wisp'`. This render-only
identity travels with snapshots, independently of the provisional class and
account loadout. `wispSkin` alone supplies the spirit's look and palette;
character models, skins, their adornments, character orbits and footsteps do
not dress the spirit. Class apparitions retain their actual class identity.
Leaving Mu creates the ordinary new hero, and snapshots clear absent wisp
markers so the spirit identity cannot stick to a later character.

Lunar Moth, Guiding Lantern and Wandering Prism are starter wisp silhouettes.
Equipping one does not alter the selected hero model. The Wardrobe's wisp
preview uses the Mu body, while its character preview uses a class body even
when opened between lives. Both bake and live parts share the world painter.

## Portals, projectiles and hotbars

`portalSkin` selects an animated ring arrangement through `paint.portal`;
`portalRecolor` layers a separate palette over native or cosmetic portal art.
Astral Iris, Runic Gate and Petal Door have distinct counter-rotating arcs,
polygon seals and moving blossoms. Rose, jade and gold colors can be mixed
with any portal. Radius factors, aspects, ring counts, phase, spin and pulse
are data; none affect travel reach, cast timing, dwell or destination.
Each endpoint resolves its caster's seat appearance. Only its two portal
selections enter the portal view sent to peers, so other clients render the
owner's passage. Saves preserve account choices separately from the run's
portal state, and both ends read those choices live.

Skill skins can now reference `paint.projectile`, a vector glyph with a
declared visual extent and optional spin. The projectile's independent
`cosmeticProjectile` reference is captured at spawn and carried by snapshots
and normal spread-copied descendants. The renderer replaces its body art,
while its actual `shape`, radius, sweep, hitbox debug overlay, speed, range,
damage and RNG remain unchanged. Culling includes the cosmetic's visual
extent. Unknown style IDs fall back to native art.

Flame Fletching and Sunlance Arrow explicitly list `skills: ['flame_arrow']`;
Ember Comet lists `['fireball']`. The existing compatibility rule governs
UI filtering, equipment, save/wire validation, account defaults and runtime
selection. An exclusive skin cannot be assigned to another skill, and a
default only affects compatible skills. Crystal Flight is a universal
projectile skin. Individual color pickers/presets layer over these glyphs.
These skins retain the projectile's normal energy glow and trailing streak.

`hotbarSkin` references a fill/border/trim/rail palette and a corner motif.
Moon Silver, Rose Vellum and Ember Forge decorate the neutral frame and
background. Active-toggle gold, hover, cooldowns, resource indicators, key
labels and clickable bounds retain their functional meaning. Local/couch
bars resolve the relevant seat's account appearance. Hotbar previews use
the same rail painter as the real HUD.

## Permanent skill color pickers

Prismatic Ink is a `skillRecolor` entry with
`consume: { target: 'skillColor', starterCharges: 2 }`. Each account receives
two implicit starter units. Further units cost 20 Mortal Essence each; the
price and starter count are ordinary catalogue data. There is no real-money
shop. The repeatable `grantCosmetic` API also accepts attributable quest,
reward or provider receipts, so acquisition is independent of the picker.

Select an individual learned or account-unlocked skill in Skill colors,
preview a color, then choose **Use 1 ink · unlock this skill**. An application
binds that unit's `(id, source, reference)` to the skill permanently. It cannot
be spent again, including after saving, changing class or unequipping.
**Save color & equip** subsequently changes the color without using ink.
The picker also accepts a six-digit hex value; invalid input cannot save.
The all-skills default cannot consume an ink. The skill list includes the
current learned book, equipped skills, account unlocks and previous bindings,
so a past life's unlocked picker remains accessible between runs.

`applications` holds spent-unit provenance; `loadout.customColors` remembers
each skill's RGB choice. Equipping a preset, original color or account default
does not erase the binding or remembered RGB. Custom colors are active only
when the corresponding consumable is equipped on that skill. Save validation
checks active entitlement, slot, skill compatibility and strict `#rrggbb`
syntax. Wire validation carries only model/equipment IDs and RGB, never spent
units or ownership receipts. New fields are optional for older saves/peers.

One verified product receipt grants one unit per consumable ID; bundle entries
remain deduplicated. Refunds remove that unit's active binding and equipment,
while preserving its spent-unit tombstone. Restoring the same receipt restores
the binding without creating an extra charge. Independently earned units and
their bindings remain intact. A replacement unit can rebind a refunded skill;
the original spent receipt still cannot be reused elsewhere.

## Visual implementation

`render/vis/cosmetics.ts` supplies the same star, petal and ember painters to
the world and the Wardrobe's animated preview. Character skins reuse the
existing body/material bake and add explicit cosmetic adornments over
part-grammar bodies. Avatar sigils sit beside visible heroes. Skill skins
decorate cast releases and projectile bodies, preserving their real shape.
Recolors feed the shared execution path's direct flashes, projectiles,
tethers and fields; their child effects inherit the existing visual color
where that pipeline already carries it. Native status colors, damage-type
hit flashes and bespoke secondary effect voices retain their own color.
This is an initial coverage boundary, not a promise that every secondary
effect is recolored. Future effect-specific artwork belongs in this same
presentation vocabulary, with explicit source-skill attribution.

Footprints use renderer-owned weak actor keys, simulation time, distance
spacing, a 24-mark cap and a 2.4-second lifetime. Pause produces no marks;
teleports, zone changes, clock rewinds and equipment changes clear trails.
Flight, leaps, sailing and fallen bodies suppress them. Actor visibility
and fades govern the whole cosmetic pass. Cosmetic cast sparkles do not
enter the combat light budget. No visual painter consumes gameplay RNG.

## Co-op and future purchases

Local couch players share the account's outfit. Online guests send their
own sanitized equipment IDs at join and on Wardrobe changes. The host binds
updates to the sending seat, retains them for reseating, and snapshots
resolved appearances plus projectile/cast motifs to other clients. Missing
appearance data means native visuals, never the viewer's personal outfit.
Ownership records and wallets do not travel in appearance messages.

`reconcileCosmeticEntitlements(account, provider, products, verified)` is the
provider adapter boundary. Products map a SKU to a bundle of registered
cosmetic IDs. A trusted adapter supplies the **complete active receipt set**
for that provider; validation finishes before mutation. Replaying it is
idempotent, absent/refunded receipts are removed, independently earned
grants survive, and no longer owned equipment falls back to native. A failed
catalogue/receipt validation leaves the prior state intact. The caller must
persist successful reconciliation through the normal account save API.

This API does not verify payment. The current offline account and peer
appearance packets are user-controlled, like the rest of this prototype.
An actual paid launch needs authenticated account identity, server-side
receipt/signature verification, provider SKU mapping, durable transaction
storage, refund synchronization and entitlement validation on the host or
service. Never treat a browser flag, peer outfit or local save as evidence
of payment. There are no configured paid products or connected providers.

## Verification

`npm run probe -- cosmetics` covers category references, malformed saves,
ownership and slot checks, per-skill native/default selection, permanent
achievement claims, exactly-once currency debits, receipt replay/refunds,
owner attribution, real seeded combat parity, wire round trips and bounded
footprints. It also covers permanent ink bindings, repeatable purchases,
free color changes, invalid RGB, spent receipt deduplication/refunds,
model-part references and class/model/skin independence. The probe is enrolled
in the normal gate.

The expansion additionally covers exclusive projectile rejection, real Mu
entry and menu folds, wisp snapshot clearing, portal colors on both ends and
across peers, hotbar ownership, animation determinism, no painter RNG use,
unknown-style fallback and projectile body/physics separation. The UI harness
walks every new category, captures portraits and effects, compares hotbar hit
rectangles, opens the Wardrobe through the actual Mu menu, checks the removed
pause button, and verifies save/reload and timed-rite access.

After `npm run build`, `npx electron balance/cosmetics-ui.cjs` checks the
real Wardrobe, preview/equip separation, purchases, disk reload, retained
Reckoning seal, individual skills, world rendering and compact layouts.
It uses a hidden window and disposable `balance/reports/` saves; screenshots
are written there. Run `npm run check`, the normal probe gate, balance smoke,
and game smoke when changing this integration.
