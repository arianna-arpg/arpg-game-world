// ---------------------------------------------------------------------------
// THE SUPPORT GEM CATALOG (skill modifiers).
//
// Dropped by slain monsters; socket into any unlocked skill whose tags match
// `requiresTags` (any-of). A support is a bundle of skill-local modifiers —
// the same modifier language used everywhere else — so new supports can
// touch projectile counts, minion caps, areas, costs, crits, ailments, or
// any other registered stat. `perLevel` mods accrue as the gem is leveled
// with skill points.
// ---------------------------------------------------------------------------

import { gaugeGateMod, gaugeMod, mod, STAT_DEFS } from '../engine/stats';
import { AOE_SHAPE, GUARD_CAST_CFG, BAR_SLOTS, MAX_SUPPORT_LEVEL, slotGraftStat } from '../engine/skills';
import type { SupportDef } from '../engine/skills';
import { ORB_HIT_CADENCE_TEXT } from './orbs';
import { ULTIMATE_SUPPORTS } from './ultimateSupports';

export const SUPPORTS: Record<string, SupportDef> = {

  // PHASE 3 PROOF: a support that adds a damaging component to KNOCKBACK when the
  // victim is slammed into a wall or hurled into the void — purely a 'collision'
  // proc grant + a tag gate, no engine code (the displacement/collision seam).
  crushing_impact: {
    id: "crushing_impact", name: "Crushing Impact",
    description: "Enemies knocked back by inscribed arts take 40% of the art's damage (amplified by Impact Damage) when they collide with a wall or are knocked into a pit.",
    color: "#ff7040", requiresMechanisms: ["strikes", "meleeOrShove"],
    mods: [mod('proc_collision_crush', 'flat', 1)],
    perLevel: [mod('knockback', 'flat', 6)],
    weight: 6,
  },

  // THE MASS FABRIC's player-side gem (engine/mass.ts) — weight made a
  // weapon. Sister to Crushing Impact, different lane: the crush re-rolls
  // YOUR SKILL's damage on arrest; this one scales the fabric's own
  // momentum wounds and the authority behind the launch itself.
  battering_ram: {
    id: "battering_ram", name: "Battering Ram",
    description: "Hits and shockwaves from inscribed arts gain +70 knockback, +20% shove force, and +25% impact damage on wall arrests and body collisions.",
    color: "#c8a068", requiresMechanisms: ["strikes", "meleeOrShove"],
    mods: [mod('knockback', 'flat', 70), mod('shoveAuthority', 'flat', 0.2), mod('impactDamage', 'flat', 0.25)],
    perLevel: [mod('knockback', 'flat', 8), mod('impactDamage', 'flat', 0.025)],
    weight: 6,
  },

  // THE SLAYER LANE (engine/stats.ts overmatch/giantsbane/regicide; folded
  // once at damage.ts mitigateTyped) — three orthogonal punch-UP axes, each
  // a plain stat: gems here today, affixes and passives whenever they want
  // the same lane. The quickened-ground diet (fighting above your level),
  // the colossus diet (fighting above your weight class), the head-hunt
  // (fighting the named). All conditional MORE — dead weight against
  // ordinary same-level fodder ON PURPOSE: these gems choose your prey.
  overmatch: {
    id: "overmatch", name: "Overmatch",
    description: "Inscribed arts deal 20% more damage to enemies of a higher level than you.",
    color: "#e8c86a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('overmatch', 'flat', 0.2)],
    perLevel: [mod('overmatch', 'flat', 0.01)],
    weight: 6,
  },
  giantsbane: {
    id: "giantsbane", name: "Giantsbane",
    description: "Inscribed arts deal 20% more damage to enemies at least 50% heavier than you.",
    color: "#c8a068", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('giantsbane', 'flat', 0.2)],
    perLevel: [mod('giantsbane', 'flat', 0.01)],
    weight: 6,
  },
  regicide: {
    id: "regicide", name: "Regicide",
    description: "Inscribed arts deal 18% more damage to magic, rare, champion, and boss enemies.",
    color: "#e64db4", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('regicide', 'flat', 0.18)],
    perLevel: [mod('regicide', 'flat', 0.01)],
    weight: 6,
  },
  // The lane's fourth axis (engine/stats.ts limbreaver, same mitigateTyped
  // fold): not what the victim is relative to you — WHERE on the creature
  // you spend the blow. Anchored composite parts only (Actor.partLink):
  // the pavise board, the swinging censer, the mounted archer, the bell.
  limbreaver: {
    id: "limbreaver", name: "Limbreaver",
    description: "Inscribed arts deal 25% more damage to targetable monster parts and attachments, such as shields, censers, and mounted riders.",
    color: "#d8b04a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('limbreaver', 'flat', 0.25)],
    perLevel: [mod('limbreaver', 'flat', 0.015)],
    weight: 6,
  },
  // The lane's FIFTH axis (engine/stats.ts siegebreaker, same mitigateTyped
  // fold): whether the victim can WALK AWAY. IMMOBILE bodies only
  // (Actor.stationary — defs whose base moveSpeed is 0): the Warfront's
  // engines, every spawner object, idols, planted totems. The war below
  // builds; this gem un-builds. (Vocabulary: 'immobile' is this axis;
  // 'ROOTED' belongs to engine/rooted.ts — ground-worn power — and is the
  // Uprooter's business two rows down.)
  siegebreaker: {
    id: "siegebreaker", name: "Siegebreaker",
    description: "Inscribed arts deal 22% more damage to immobile enemies and structures, such as siege engines, spawners, idols, and totems.",
    color: "#e8823a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('siegebreaker', 'flat', 0.22)],
    perLevel: [mod('siegebreaker', 'flat', 0.01)],
    weight: 6,
  },
  // The lane's SIXTH axis (engine/stats.ts spentbane, same mitigateTyped
  // fold) — and the first keyed off a state the victim ENTERS AND LEAVES.
  // Every other axis prices a matchup; this one prices PATIENCE. A body
  // whose reserve has run dry (engine/reserves.ts: a bellows mid-vent, a
  // wick burned down, a leaker bled out) reads spent, and it wears that
  // fact on its body — so the gem is never a guess, and the whole play is
  // "bait it empty, THEN commit".
  spentbane: {
    id: "spentbane", name: "Spentbane",
    description: "Inscribed arts deal 25% more damage to enemies whose resource reserves are depleted or currently venting to refill.",
    color: "#9ad0c8", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('spentbane', 'flat', 0.25)],
    perLevel: [mod('spentbane', 'flat', 0.015)],
    weight: 6,
  },
  // The lane's SEVENTH axis (engine/stats.ts uprooter, same mitigateTyped
  // fold) — the positional one. A body wearing MonsterDef.rooted draws its
  // strength from ground it claims; off that ground it is merely a body.
  // You ARM this gem with the mass fabric (shove it off) or with the kill
  // order (drop the heart and the membrane recoils under the whole court).
  uprooter: {
    id: "uprooter", name: "Uprooter",
    description: "Striking a terrain-bound enemy while it is displaced off its native ground inflicts Uprooted, dealing level-scaled chaos damage over time (5 + 0.85 per level) continuously for as long as it remains off its native terrain.",
    color: "#8fbf6a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('uprooterDot', 'flat', 5), gaugeMod('uprooterDot', 'flat', 0.85, 'level')],
    perLevel: [mod('uprooterDot', 'flat', 1.5)],
    weight: 6,
  },
  // THE LANE'S SOCIAL PAIR (engine/pack.ts bondbreaker/quailbane, same
  // mitigateTyped fold) — the first two axes keyed off a victim's place in
  // its GROUP rather than any fact about its body. Both exist because the
  // pack layer DRAWS what they price: a rope of light running from a
  // warden, and a body visibly folding as its nerve goes. Punished ==
  // advertised, so neither gem asks the player to memorize anything.
  bondbreaker: {
    id: "bondbreaker", name: "Bondbreaker",
    description: "Inscribed arts deal 18% more damage against enemies with an active buff or Enrage, and hits have a level-scaled 35% base chance (4s per-target cooldown) to strip one buff or Enrage.",
    color: "#e0a94e", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('damage', 'more', 0.18, ['vs:buffed']), mod('bondbreakerStrip', 'flat', 0.35)],
    perLevel: [mod('damage', 'more', 0.01, ['vs:buffed']), mod('bondbreakerStrip', 'flat', 0.03)],
    weight: 6,
  },
  quailbane: {
    id: "quailbane", name: "Quailbane",
    description: "Melee strike hits from inscribed arts have a 35% chance (1.5s cooldown) to cause smaller nearby enemies around the struck target to scatter in fear for 1.8 seconds.",
    color: "#9aa8b8", requiresTags: ['melee'], requiresMechanisms: ['strikes'],
    mods: [mod('quailScatter', 'flat', 0.35)],
    perLevel: [mod('quailScatter', 'flat', 0.04)],
    weight: 6,
  },

  // THE GRAB FABRIC's pair (engine/grab.ts) — one gem per half of the art,
  // scoped by the grapple alphabet itself ('grab' / 'throw' tags), so
  // neither can socket into a skill with no hold to deepen or no catch to
  // send. Battering Ram composes on throws already (melee + the mass
  // stats); these are the fabric-native lanes.
  iron_grip: {
    id: "iron_grip", name: "Vise Hold",
    description: "Inscribed grab arts gain +20% grip power and deal character-level-scaled Physical crush damage (7 + 1.1 per level) when grabbing an enemy—or when attempting to grab an ungrabbable or too-heavy foe (1.2s cooldown).",
    color: "#c8a068", requiresTags: ["grab"],
    mods: [mod('gripPower', 'flat', 0.2), mod('viseHoldCrush', 'flat', 7), gaugeMod('viseHoldCrush', 'flat', 1.1, 'level')],
    perLevel: [mod('viseHoldCrush', 'flat', 2), mod('gripPower', 'flat', 0.02)],
    weight: 6,
  },
  trebuchet_arm: {
    id: "trebuchet_arm", name: "Trebuchet Arm",
    description: "Inscribed throw arts gain +25% shove force and deal +25% impact damage when thrown enemies collide with a wall, another enemy, or a pit.",
    color: "#d8b078", requiresTags: ["throw"],
    mods: [mod('shoveAuthority', 'flat', 0.25), mod('impactDamage', 'flat', 0.25)],
    perLevel: [mod('impactDamage', 'flat', 0.03)],
    weight: 6,
  },
  // The family's THIRD verb (2026-07-24, the deepened-courts round): the
  // coilborn court taught the world what a squeeze is — this is the
  // player's edition. iron_grip makes the hold LAST, trebuchet_arm makes
  // the release LAND; wringing_grip makes the hold itself WOUND (the
  // gripCrush read at the grab sweep — physical, mitigated, credited,
  // stacking atop a swallow's own digestion).
  wringing_grip: {
    id: "wringing_grip", name: "Wringing Grip",
    description: "Enemies held by inscribed grab arts take physical damage per second equal to 3% of their maximum life, mitigated by armor.",
    color: "#b48858", requiresTags: ["grab"],
    mods: [mod('gripCrush', 'flat', 0.03)],
    perLevel: [mod('gripCrush', 'flat', 0.0035)],
    weight: 6,
  },
  // THE COLONY PASS's counterplay gem (engine/plies.ts plyRend, folded at
  // the ply gate + the lite carve): the anti-SWARM blade. Count-durable
  // bodies eat blows, not damage — this gem makes each blow count double.
  exterminator: {
    id: "exterminator", name: "Exterminator",
    description: "Hits from inscribed arts strip 1 additional hit layer from multi-hit enemies, and tearing a hit layer triggers a 48u Physical shatter splash dealing character-level-scaled damage (5 + 0.8 per level) to nearby enemies.",
    color: "#d8d0b8", requiresTags: ["attack","spell"],
    grantsTags: ["aoe"],
    mods: [mod('plyRend', 'flat', 1), mod('exterminatorSplash', 'flat', 5), gaugeMod('exterminatorSplash', 'flat', 0.8, 'level')],
    perLevel: [mod('exterminatorSplash', 'flat', 1.5), mod('aoeRadius', 'increased', 0.03)],
    weight: 6,
  },

  // --- The Wildcraft disciplines (the jungle's arts, bottled) ----------------
  serrated_edge: {
    id: "serrated_edge", name: "Serrated Edge",
    description: "Melee hits from inscribed arts have a 30% chance to inflict Aggravated for 4 seconds, causing active Bleeds on the target to tick 50% faster even while stationary.",
    color: "#a8563c", requiresTags: ["melee"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_aggravated', 'flat', 0.3)],
    perLevel: [mod('apply_aggravated', 'flat', 0.03)],
    weight: 6,
  },
  envenomed_tips: {
    id: "envenomed_tips", name: "Envenomed Tips",
    description: "If the inscribed projectile art has not been cast in the last 6 seconds, coats the next cast's projectiles to guarantee Venom Coat, dealing character-level-scaling Chaos Poison damage over 6 seconds.",
    color: "#7ec850", requiresTags: ["projectile"], requiresMechanisms: ["strikes"],
    mods: [mod('envenomedBankDps', 'flat', 6), gaugeMod('envenomedBankDps', 'flat', 1.0, 'level'), mod('envenomedCooldown', 'flat', 6)],
    perLevel: [mod('envenomedCooldown', 'flat', -0.35), mod('envenomedBankDps', 'flat', 1.5)],
    weight: 6,
  },
  // The anti-air lane (damageVs_aloft — the flight status's auto-minted
  // counter-stat): fowling as buildcraft, priced for the murmuration and
  // every winged thing after it.
  fowlers_eye: {
    id: "fowlers_eye", name: "Fowler's Eye",
    description: "Projectiles from inscribed arts have 10% increased speed, ground struck enemies for 4 seconds so they cannot go airborne, and gain flat level-scaled damage (3 + 0.5 per level) against flight-locked enemies.",
    color: "#e8d8a0", requiresTags: ["projectile"],
    grantsTags: ["duration"],
    mods: [mod('fowlersPin', 'flat', 4), mod('fowlersPinDamage', 'flat', 3), gaugeMod('fowlersPinDamage', 'flat', 0.5, 'level'), mod('projectileSpeed', 'increased', 0.1)],
    perLevel: [mod('fowlersPin', 'flat', 0.4), mod('fowlersPinDamage', 'flat', 1)],
    weight: 5,
  },
  // THE DIN (the watch fabric, engine/watch.ts): strikes as STIMULUS — the
  // stealth layer's lure gem. The stat is a radius; the bang lands at the
  // blow (resolveHit) and wherever a flight ends (wall, floor, range's
  // edge), so a bolt thrown PAST a sentinel pulls it off its post. Watchers
  // climb only to the search rung on sound — the lure repositions, never
  // aggros. Deliberately single-purpose: against anything that keeps no
  // watch it does nothing, and the no-op ledger records that on purpose.
  ringing_report: {
    id: "ringing_report", name: "Ringing Report",
    description: "Hits and projectile impacts emit a loud report that lures nearby sentries and builds Ringing Gauge on out-of-combat enemies within earshot, rupturing at full gauge for character-level-scaling Physical damage and 1.5 seconds of Disorientation (ignored by enemies actively in combat).",
    color: "#c8b880", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('noiseOnHit', 'flat', 260), mod('ringingGaugeDmg', 'flat', 12), gaugeMod('ringingGaugeDmg', 'flat', 1.9, 'level')],
    perLevel: [mod('ringingGaugeDmg', 'flat', 2.5)],
    weight: 4,
  },
  smothering_spores: {
    id: "smothering_spores", name: "Smothering Spores",
    description: "Inscribed duration arts have 10% increased area of effect and a 12% chance to inflict Poison on hit.",
    color: "#a8d05a", requiresTags: ["duration"], requiresMechanisms: ["strikes"],
    mods: [mod('aoeRadius', 'increased', 0.1), mod('apply_poison', 'flat', 0.12)],
    perLevel: [mod('aoeRadius', 'increased', 0.015)],
    weight: 5,
  },

  // --- The Unmaking graft pair (the war-wound's arts) -----------------------
  loose_thread: {
    id: "loose_thread", name: "Loose Thread",
    description: "Hits from inscribed arts have a 28% chance to inflict a character-level-scaling tapering Unravelling Chaos damage-over-time effect that erodes Chaos Resistance and spreads when the target dies.",
    color: "#7de84a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_unravelling', 'flat', 0.28), mod('looseThreadDps', 'flat', 4.5), gaugeMod('looseThreadDps', 'flat', 0.75, 'level')],
    perLevel: [mod('apply_unravelling', 'flat', 0.025)],
    weight: 5,
  },
  entropic_bloom: {
    id: "entropic_bloom", name: "Entropic Bloom",
    description: "Inscribed duration arts have 15% increased effect duration and a 12% chance to inflict Unravelling on hit.",
    color: "#5ee88a", requiresTags: ["duration"], requiresMechanisms: ["strikes"],
    mods: [mod('effectDuration', 'increased', 0.15), mod('apply_unravelling', 'flat', 0.12)],
    perLevel: [mod('effectDuration', 'increased', 0.02)],
    weight: 5,
  },

  // --- The Symbiote grafts (the Caul arts' support pair) --------------------
  grasping_tendrils: {
    id: "grasping_tendrils", name: "Grasping Tendrils",
    description: "Melee hits from inscribed arts have a 20% chance to Ensnare enemies.",
    color: "#8a6ab0", requiresTags: ["melee"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_ensnared', 'flat', 0.2)],
    perLevel: [mod('apply_ensnared', 'flat', 0.025)],
    weight: 6,
  },
  parasitic_pact: {
    id: "parasitic_pact", name: "Parasitic Pact",
    description: "Hits from inscribed attack arts restore character-level-scaling life on hit (1-second cooldown).",
    color: "#9a72c8", requiresTags: ["attack"], requiresMechanisms: ["strikes"],
    mods: [mod('proc_parasite_sip', 'flat', 1)],
    perLevel: [mod('healPower', 'increased', 0.04)],
    weight: 5,
  },

  // --- The parity pass's family gems ------------------------------------------
  // Coverage for the tags the class expansion leans on: the skald's songs,
  // the chronomancer's clockwork (previously ZERO dedicated supports), the
  // warcry hall, and the trapper's devices. All plain mod bundles — every
  // stat here is read by the ordinary folds.
  held_note: {
    id: "held_note", name: "Held Note",
    description: "Banks 1 Held Note every 1.1 seconds in combat while not casting (up to 4); casting a DIFFERENT art unleashes all banked Held Notes as homing projectiles dealing character-level-scaling Art-typed damage.",
    color: "#d8a8e0", excludeTags: ['aura', 'flask'],
    mods: [mod('heldNoteDmg', 'flat', 3.5), gaugeMod('heldNoteDmg', 'flat', 0.55, 'level')],
    perLevel: [mod('heldNoteDmg', 'flat', 0.6)],
    weight: 5,
  },
  countermelody: {
    id: "countermelody", name: "Countermelody",
    description: "Hits from inscribed arts deal 24% more damage and 35% more Poise damage against enemies currently mid-cast or mid-attack wind-up.",
    color: "#c088d0", requiresMechanisms: ["strikes"],
    mods: [mod('countermelodyMore', 'flat', 0.24)],
    perLevel: [mod('countermelodyMore', 'flat', 0.015)],
    weight: 5,
  },
  // The skald's CADENCE companion (2026-07-24, the deepened-courts round):
  // the family's own meter — Verse, banked by war_chant/dissonance, spent
  // whole by the Coda, decaying when the music rests — reached only two of
  // the six songs. This gem TEACHES the bank to any song (the stored_verdict
  // chargeGain-graft lane: instanceChargeGain merges socketed taps) and pays
  // the singer per banked Verse through the charge:verse GAUGE (the first
  // gauge-scaled support — engine/stats.ts Modifier.gauge, auto-fed from
  // Actor.charges). On the Coda it banks what the chord then spends; on a
  // summon song the court itself sings harder (the minionDamage line, tag-
  // scoped so it sleeps on bodiless verses).
  rising_chorus: {
    id: "rising_chorus", name: "Rising Chorus",
    description: "Using an inscribed song art grants a Verse charge, up to 5. Each Verse charge grants 3% more damage to the inscribed art, and 3% more minion damage if it is a summoning song.",
    color: "#e0b8e8", requiresTags: ["song"],
    chargeGain: [{"charge":"verse","amount":1,"max":5,"on":"use"}],
    mods: [gaugeMod('damage', 'more', 0.03, 'charge:verse'), { ...gaugeMod('minionDamage', 'more', 0.03, 'charge:verse'), tags: ['summon'] }],
    perLevel: [gaugeMod('damage', 'more', 0.0025, 'charge:verse')],
    weight: 5,
  },
  lingering_moment: {
    id: "lingering_moment", name: "Lingering Moment",
    description: "Casts of the inscribed art replay 1.5 seconds later at their original cast location at 22% damage and reduced area (2.5-second cooldown).",
    color: "#8ae0e8", requiresTags: ['attack', 'spell', 'chrono'], excludeTags: ['channel', 'aura', 'guard', 'summon', 'flask'],
    mods: [mod('lingeringMomentScale', 'flat', 0.22)],
    perLevel: [mod('lingeringMomentScale', 'flat', 0.02)],
    weight: 5,
  },
  borrowed_haste: {
    id: "borrowed_haste", name: "Borrowed Haste",
    description: "Casting the inscribed art compounds +25% cast and attack time debt onto a random other slotted hotbar art (until that art is cast) to shave 25% off this art's cooldown.",
    color: "#a8e8e0", excludeTags: ['aura', 'channel', 'flask'], requiresMechanisms: ['cooldown'],
    mods: [mod('borrowedHasteShave', 'flat', 0.25)],
    perLevel: [mod('borrowedHasteShave', 'flat', 0.02)],
    weight: 5,
  },
  commanding_presence: {
    id: "commanding_presence", name: "Resonant Bellow",
    description: "Inscribed warcry arts fracture your placed Constructs within 220 units, consuming 35% of each Construct's maximum life to detonate a character-level-scaling Physical shockwave around it.",
    color: "#e8c04a", requiresTags: ["warcry"],
    mods: [mod('resonantBellowDmg', 'flat', 8), gaugeMod('resonantBellowDmg', 'flat', 1.25, 'level')],
    perLevel: [mod('resonantBellowDmg', 'flat', 2)],
    weight: 5,
  },
  packed_workshop: {
    id: 'packed_workshop', name: 'Packed Workshop',
    description: 'Grants the Reposition command (Shift + art key), moving the nearest active totem or sentry from the inscribed art within 600 units to a new location while preserving its health and remaining duration. Reposition costs 6 mana and has a 4-second cooldown. Inscribed constructs have 15% less duration.',
    color: '#c6ad80', requiresMechanisms: ['movableWorkshop'],
    dropTags: ['totem'],
    meta: { skillId: 'relocate_workshop', label: 'Reposition' },
    mods: [mod('effectDuration', 'more', -0.15)],
    minDropLevel: 8, weight: 5,
  },
  overwound_mechanism: {
    id: "overwound_mechanism", name: "Overwound Mechanism",
    description: "Totems and sentries from inscribed arts act 24% faster, including their attack, cast, and cooldown rates, but have 25% less duration.",
    color: "#d0ae70", requiresMechanisms: ["periodicConstruct"],
    mods: [mod('constructCastRate', 'more', 0.24), mod('effectDuration', 'more', -0.25)],
    perLevel: [mod('constructCastRate', 'increased', 0.015)],
    minDropLevel: 8,
    dropTags: ["totem"],
    weight: 5,
  },
  hair_trigger: {
    id: "hair_trigger", name: "Hair Trigger",
    description: "Inscribed trap and mine arts have 12% increased cast speed and 20% increased cooldown recovery speed.",
    color: "#c8a878", requiresTags: ["trap","mine"],
    mods: [mod('cooldownRecovery', 'increased', 0.2), mod('castSpeed', 'increased', 0.12)],
    perLevel: [mod('cooldownRecovery', 'increased', 0.02)],
    weight: 5,
  },
  tinkers_arsenal: {
    id: "tinkers_arsenal", name: "Tinker's Arsenal",
    presentation: {"counter":"riggings"},
    description: "Maintain one additional construct or Writ. Inscribed arts deal 18% less damage.",
    color: "#b8a068", requiresMechanisms: ["constructOrWrit"],
    mods: [mod('constructMaxCount', 'flat', 1), mod('damage', 'more', -0.18)],
    perLevel: [mod('minionLife', 'increased', 0.03)],
    minDropLevel: 8,
    dropTags: ["trap","mine","totem"],
    weight: 4,
  },

  // --- Channeling & guard supports -------------------------------------------

  // --- Sparks, luck & the roll's ends -------------------------------------------
  chaotic_discharge: {
    id: "chaotic_discharge", name: "Chaotic Discharge",
    description: "Inscribed channeled arts gain 10% increased area of effect and detonate their armed charges in a random order rather than in order of placement.",
    color: "#ffe94a", requiresTags: ["channel"], excludeTags: ["guard"], requiresMechanisms: ["awaitRelease"],
    releaseOrder: "random",
    mods: [mod('aoeRadius', 'increased', 0.1)],
    maxLevel: 1,
    weight: 5,
  },
  fortunes_favor: {
    id: "fortunes_favor", name: "Fortune's Favor",
    description: "Hits from inscribed arts have a 25% chance to roll damage twice and take the higher result.",
    color: "#e8d44a", requiresMechanisms: ["strikes"],
    mods: [mod('luckyChance', 'flat', 0.25)],
    perLevel: [mod('luckyChance', 'flat', 0.025)],
    weight: 6,
  },
  jinxing_touch: {
    id: "jinxing_touch", name: "Jinxing Touch",
    description: "Hits from inscribed arts have a 20% chance to Jinx enemies for 5 seconds, causing their damage rolls to roll twice and take the lower result.",
    color: "#8a78a8", requiresMechanisms: ["strikes"],
    mods: [mod('apply_jinxed', 'flat', 0.2)],
    perLevel: [mod('apply_jinxed', 'flat', 0.025)],
    weight: 5,
  },
  tempest_range: {
    id: "tempest_range", name: "Tempest Range",
    description: "Inscribed lightning arts gain bonus maximum lightning damage that scales with your character level (+10 + 1.1 per level).",
    color: "#ffe14a", requiresTags: ["lightning"],
    mods: [mod('addedMax_lightning', 'flat', 10), gaugeMod('addedMax_lightning', 'flat', 1.1, 'level')],
    perLevel: [mod('addedMax_lightning', 'flat', 2)],
    weight: 6,
  },
  steady_current: {
    id: "steady_current", name: "Steady Current",
    description: "Inscribed lightning arts gain bonus minimum lightning damage that scales with your character level (+5 + 0.55 per level).",
    color: "#c8e84a", requiresTags: ["lightning"],
    mods: [mod('addedMin_lightning', 'flat', 5), gaugeMod('addedMin_lightning', 'flat', 0.55, 'level')],
    perLevel: [mod('addedMin_lightning', 'flat', 1)],
    weight: 6,
  },
  loaded_dice: {
    id: "loaded_dice", name: "Loaded Dice",
    description: "Widens the damage range of inscribed arts by 40% around the same average, increasing maximum damage rolls and decreasing minimum damage rolls.",
    color: "#e8c04a", requiresMechanisms: ["strikes"],
    mods: [mod('damageSpread', 'flat', 0.4)],
    perLevel: [mod('damageSpread', 'flat', 0.05)],
    weight: 6,
  },
  overload: {
    id: "overload", name: "Peak Surge",
    description: "Hits from inscribed Lightning arts that roll in the top 12% of their damage range arc to up to 3 nearby enemies for 50% damage.",
    color: "#7af0ff", requiresTags: ["lightning"], requiresMechanisms: ["strikes"],
    mods: [mod('proc_overload_arc', 'flat', 1)],
    perLevel: [mod('damageSpread', 'flat', 0.04)],
    weight: 5,
  },
  unstable_compression: {
    id: "unstable_compression", name: "Unstable Compression",
    description: "Inscribed area arts deal 16% more area damage, and their area of effect varies randomly between 65% and 145% on each cast.",
    color: "#e89a4a", requiresTags: ["aoe"],
    variance: { aoe: [0.65, 1.45] },
    mods: [mod('damage', 'more', 0.16, ['aoe'])],
    perLevel: [mod('damage', 'more', 0.01, ['aoe'])],
    weight: 5,
  },
  parting_gift: {
    id: "parting_gift", name: "Parting Gift",
    description: "Projectiles from inscribed arts trigger a Frost Nova at 35% damage when their flight ends. Inscribed arts cost 15% more mana.",
    color: "#a8e4ff", requiresTags: ["projectile"],
    sequel: { skillId: 'frost_nova', damageScale: 0.35 },
    mods: [mod('manaCost', 'more', 0.15)],
    perLevel: [mod('aoeRadius', 'increased', 0.02)],
    minDropLevel: 8,
    weight: 5,
  },
  epidemic: {
    id: "epidemic", name: "Contagious Echo",
    description: "Enemies hit by inscribed area arts have a 20% chance to re-cast the art from their position after a short delay at 45% damage, chaining up to 3 times with half the chance on each hop. Inscribed arts cost 25% more mana.",
    color: "#b8e06a", requiresTags: ["aoe"], excludeTags: ["channel","guard","aura","movement"],
    contagion: { chance: 0.2, decay: 0.5, damageScale: 0.45 },
    mods: [mod('manaCost', 'more', 0.25)],
    perLevel: [mod('aoeRadius', 'increased', 0.02)],
    minDropLevel: 12,
    weight: 4,
  },
  // The Spell Power / Spell Damage split, as a pair of gems: umbral_power
  // adds chaos to EVERYTHING this skill is (untagged mod — the universal
  // lane); umbral_focus adds MORE, but only when the skill is chaos-tagged
  // (the school-specific lane). One mechanism, two scopes: tag filters.
  umbral_power: {
    id: "umbral_power", name: "Umbral Power",
    description: "Inscribed arts gain flat added chaos damage on hit that scales with your character level (2 + 0.25 per level).",
    color: "#b06bd4", requiresMechanisms: ["strikes"],
    grantsTags: ["chaos"],
    mods: [mod('addedChaos', 'flat', 2), gaugeMod('addedChaos', 'flat', 0.25, 'level')],
    perLevel: [mod('addedChaos', 'flat', 0.5)],
    weight: 6,
  },
  umbral_focus: {
    id: "umbral_focus", name: "Umbral Focus",
    description: "Inscribed chaos arts gain flat added chaos damage on hit that scales with your character level (3.5 + 0.45 per level).",
    color: "#8a48c8", requiresTags: ["chaos"],
    mods: [mod('addedChaos', 'flat', 3.5, ['chaos']), gaugeMod('addedChaos', 'flat', 0.45, 'level', ['chaos'])],
    perLevel: [mod('addedChaos', 'flat', 0.8, ['chaos'])],
    weight: 6,
  },

  // --- The Legion's gifts (demon-kill gem drops lean this way via gemBias) ---
  brimstone_tithe: {
    id: "brimstone_tithe", name: "Brimstone Tithe",
    description: "Inscribed fire arts deal 20% more fire damage and cost 45% more mana.",
    color: "#ff6a2a", requiresTags: ["fire"],
    mods: [mod('damage', 'more', 0.2, ['fire']), mod('manaCost', 'more', 0.45)],
    perLevel: [mod('damage', 'more', 0.01, ['fire'])],
    weight: 5,
  },
  tormentors_glee: {
    id: "tormentors_glee", name: "Tormentor's Glee",
    description: "Hits from inscribed arts have a 20% chance to inflict Torment and deal 12% more damage to Tormented enemies. Each 0.5-second Torment beat has a 50% chance to tick immediately; skipped beats bank at 115% value to erupt when Torment expires.",
    color: "#8a5ac8", requiresTags: ["chaos","curse"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_torment', 'flat', 0.2), mod('damageVs_torment', 'more', 0.12), mod('tormentBackload', 'flat', 1.15)],
    perLevel: [mod('apply_torment', 'flat', 0.02)],
    weight: 5,
  },
  hellhunger: {
    id: "hellhunger", name: "Hellhunger",
    description: "Minions from inscribed arts deal 7% more damage and have a 16% chance to Ignite enemies on hit.",
    color: "#e0503a", requiresMechanisms: ["minionOrSpawned"],
    mods: [mod('minionApply_burn', 'flat', 0.16), mod('minionDamage', 'more', 0.07)],
    perLevel: [mod('minionApply_burn', 'flat', 0.015)],
    weight: 5,
  },

  // --- The wildwood & carrion gifts (the bestiary expansion's gem lane) ------
  putrefaction: {
    id: "putrefaction", name: "Putrefaction",
    description: "Hits from inscribed Chaos arts have a 16% chance to inflict Decay, and deal 10% more damage to Decaying enemies.",
    color: "#9ab83a", requiresTags: ["chaos"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_decay', 'flat', 0.16), mod('damageVs_decay', 'more', 0.1)],
    perLevel: [mod('apply_decay', 'flat', 0.015)],
    weight: 5,
  },
  // The Karst ladder's on-hit lever (putrefaction's grammar in stone): any
  // physical skill can build toward the statue, and profit from one.
  calcifying: {
    id: "calcifying", name: "Calcifying",
    description: "Hits from inscribed Physical arts have a 10% chance to apply Petrifying stacks, and deal 14% more damage to Petrified enemies.",
    color: "#9a948a", requiresTags: ["physical"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_petrifying', 'flat', 0.1), mod('damageVs_petrified', 'more', 0.14)],
    perLevel: [mod('apply_petrifying', 'flat', 0.01)],
    weight: 5,
  },
  // REFRACTION — the crystal country's lens (the attunement pass): the
  // supported blow SPLITS into the spectrum. A slice of its physical leaves
  // as each element and the elemental portions brighten — on a physical
  // skill it's a prism; on an elemental skill the conversion rows idle but
  // the brightening pays, so the socket is never silent. Changes the
  // packet's MIX, which is exactly what the attunement fabric reads: a
  // refracted mace tunes crystals to whichever color your build feeds.
  refraction: {
    id: "refraction", name: "Refraction",
    description: "Inscribed arts convert 10% of Physical damage to Fire, 10% to Cold, and 10% to Lightning, and deal 6% more Fire, Cold, and Lightning damage.",
    color: "#cfe8ff", requiresTags: ["physical","fire","cold","lightning"], requiresMechanisms: ["strikes"],
    grantsTags: ["fire", "cold", "lightning"],
    mods: [mod('convert_physical_fire', 'flat', 0.1), mod('convert_physical_cold', 'flat', 0.1), mod('convert_physical_lightning', 'flat', 0.1), mod('damage', 'more', 0.06, ['fire']), mod('damage', 'more', 0.06, ['cold']), mod('damage', 'more', 0.06, ['lightning'])],
    perLevel: [mod('damage', 'more', 0.01, ['fire']), mod('damage', 'more', 0.01, ['cold']), mod('damage', 'more', 0.01, ['lightning'])],
    weight: 5,
  },
  barbed_snare: {
    id: "barbed_snare", name: "Barbed Snare",
    description: "Projectiles from inscribed arts have an 8% chance on hit to Root enemies, preventing movement and movement arts.",
    color: "#8a9a4a", requiresTags: ["projectile"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_rooted', 'flat', 0.08)],
    perLevel: [mod('apply_rooted', 'flat', 0.01)],
    weight: 5,
  },
  brood_tender: {
    id: "brood_tender", name: "Brood Tender",
    description: "Minions from inscribed arts have 10% more maximum life and a 16% chance to inflict Poison on hit.",
    color: "#7fce6a", requiresMechanisms: ["minionOrSpawned"],
    mods: [mod('minionApply_poison', 'flat', 0.16), mod('minionLife', 'more', 0.1)],
    perLevel: [mod('minionApply_poison', 'flat', 0.015)],
    weight: 5,
  },
  wound_worrier: {
    id: "wound_worrier", name: "Wound-Worrier",
    description: "Hits from inscribed arts against already-Bleeding enemies have a 25% chance to inflict or pop Hemorrhage, and deal 10% more damage against Hemorrhaging enemies.",
    color: "#e04858", requiresTags: ["attack","physical"], requiresMechanisms: ["strikes"],
    mods: [mod('hemorrhageOnBleed', 'flat', 0.25), mod('damageVs_hemorrhage', 'more', 0.1)],
    perLevel: [mod('hemorrhageOnBleed', 'flat', 0.025)],
    weight: 5,
  },

  // --- Blood, mending & the guard hall --------------------------------------------
  sanguine_feast: {
    id: "sanguine_feast", name: "Sanguine Feast",
    description: "You leech 5% of Bleed damage dealt by inscribed arts as life.",
    color: "#b03030", requiresMechanisms: ["affliction:bleed"],
    mods: [mod('dotLeech_bleed', 'flat', 0.05)],
    perLevel: [mod('dotLeech_bleed', 'flat', 0.0075)],
    weight: 5,
  },
  mending_echoes: {
    id: "mending_echoes", name: "Mending Echoes",
    description: "Direct healing from inscribed arts instead restores 125% of the amount over 6 seconds. Multiple healing-over-time effects stack.",
    color: "#7ec88a", requiresTags: ["heal"],
    healOverTime: { seconds: 6, factor: 1.25 },
    mods: [],
    perLevel: [mod('healPower', 'increased', 0.02)],
    weight: 5,
  },
  unyielding_stance: {
    id: "unyielding_stance", name: "Unyielding Stance",
    description: "Inscribed guard arts have 25% increased guard strength and grant character-level-scaling Poise and 50% increased Poise regeneration while guarding.",
    color: "#c8d8e8", requiresTags: ["guard"],
    mods: [mod('guardStrength', 'increased', 0.25), { ...mod('poise', 'flat', 12), when: 'guarding' }, { ...gaugeMod('poise', 'flat', 1.2, 'level'), when: 'guarding' }, { ...mod('poiseRegenPct', 'increased', 0.5), when: 'guarding' }],
    perLevel: [mod('guardStrength', 'increased', 0.03)],
    weight: 5,
  },
  bulwark_of_thorns: {
    id: "bulwark_of_thorns", name: "Bulwark of Thorns",
    description: "While guarding with an inscribed art, attackers take character-level-scaling reflected Physical damage when they hit you.",
    color: "#9ec83a", requiresTags: ["guard"],
    mods: [mod('channelThorns', 'flat', 8), gaugeMod('channelThorns', 'flat', 1.3, 'level')],
    perLevel: [mod('channelThorns', 'flat', 3)],
    weight: 6,
  },
  counterweight: {
    id: "counterweight", name: "Counterweight",
    description: "Inscribed guard arts gain a focused 0.20-second parry window when raised, causing hits parried during that window to trigger a riposte with +35% parry power.",
    color: "#e8e4d8", requiresTags: ["guard"],
    mods: [mod('guardParry', 'flat', 0.2), mod('guardParryPower', 'flat', 0.35)],
    perLevel: [mod('guardParryPower', 'flat', 0.04)],
    weight: 5,
  },
  shieldwall_doctrine: {
    id: "shieldwall_doctrine", name: "Shieldwall Doctrine",
    description: "While guarding with an inscribed art, you gain +18% block chance and character-level-scaling block value.",
    color: "#8a9ab8", requiresTags: ["guard"],
    mods: [{ ...mod('blockChance', 'flat', 0.18), when: 'guarding' }, { ...mod('blockValue', 'flat', 6), when: 'guarding' }, { ...gaugeMod('blockValue', 'flat', 1.2, 'level'), when: 'guarding' }],
    perLevel: [{ ...mod('blockChance', 'flat', 0.015), when: 'guarding' }],
    weight: 5,
  },
  // --- The fissure texture gems -----------------------------------------------
  volcanic_heart: {
    id: "volcanic_heart", name: "Volcanic Heart",
    description: "Lingering fissure segments from inscribed arts have a 35% chance every 1.2 seconds to erupt again for 40% damage.",
    color: "#ff8a4a", requiresTags: ["fissure"],
    fissureVolatile: { interval: 1.2, chance: 0.35, damageScale: 0.4 },
    mods: [],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },
  tectonic_echoes: {
    id: "tectonic_echoes", name: "Tectonic Echoes",
    description: "Lingering fissure segments from inscribed arts become armed, detonating in a wide aftershock for 45% damage when you step over them and re-arming after 2.5 seconds.",
    color: "#e8a24a", requiresTags: ["fissure"],
    fissureAftershock: { damageScale: 0.45, radiusScale: 2.2, rearm: 2.5 },
    mods: [],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },
  seismic_waltz: {
    id: "seismic_waltz", name: "Seismic Waltz",
    description: "Active fissure segments from inscribed arts periodically arm for 1.4 seconds at a time, detonating in a wide burst for 50% damage when you step across them.",
    color: "#f0b060", requiresTags: ["fissure"],
    fissureRoulette: { interval: 0.9, chance: 0.3, window: 1.4, damageScale: 0.5, radiusScale: 2.2 },
    mods: [],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },
  restless_wound: {
    id: "restless_wound", name: "Restless Wound",
    description: "After a fissure from an inscribed art closes, it has a 45% chance to close again for 35% damage, up to 2 additional times.",
    color: "#c88a9a", requiresTags: ["fissure"],
    fissureReclose: { chance: 0.45, times: 2, interval: 0.9, damageScale: 0.35 },
    mods: [],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },
  orbital_fault: {
    id: "orbital_fault", name: "Orbital Fault",
    description: "Fissures from inscribed arts form a ring around you instead of a straight line, with additional fissures forming concentric rings.",
    color: "#c8a8e8", requiresTags: ["fissure"], requiresMechanisms: ["exclusive:fissurePath"],
    fissurePath: {"kind":"orbit"},
    mods: [],
    perLevel: [mod('aoeRadius', 'increased', 0.025)],
    weight: 5,
  },
  widening_fault: {
    id: "widening_fault", name: "Widening Fault",
    description: "Fissures from inscribed arts spiral outward from the impact point, with additional fissures forming extra spiral arms.",
    color: "#b8a8d8", requiresTags: ["fissure"], requiresMechanisms: ["exclusive:fissurePath"],
    fissurePath: {"kind":"spiral","turns":1.6},
    mods: [],
    perLevel: [mod('aoeRadius', 'increased', 0.025)],
    weight: 5,
  },
  serpentine_fault: {
    id: "serpentine_fault", name: "Serpentine Fault",
    description: "Fissures from inscribed arts weave in a serpentine path along their trajectory.",
    color: "#a8c89a", requiresTags: ["fissure"], requiresMechanisms: ["exclusive:fissurePath"],
    fissurePath: {"kind":"serpent","waveDeg":38},
    mods: [],
    perLevel: [mod('aoeRadius', 'increased', 0.025)],
    weight: 5,
  },
  faultfinder: {
    id: "faultfinder", name: "Faultfinder",
    description: "Hits from inscribed melee arts have a 25% chance to project a fissure forward for 35% damage, and grant the art the Fissure tag.",
    color: "#c89a5e", requiresTags: ["melee"],
    grantsTags: ["fissure"],
    meleeFissure: { chance: 0.25, length: 205, speed: 520, radius: 18, linger: 2.4, damageScale: 0.35 },
    mods: [],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  // --- The trigger meta-gems (the "Cast on X" family) --------------------------
  // SupportDef.trigger converts the host: its key only ARMS/DISARMS it, and
  // the skill casts itself when the owner's play raises the event. The
  // golden rules (one cast per event round-robin down the bar, cast-time
  // gate, chain-depth cap, ICDs, honest costs) live in TRIGGER_CFG and
  // world.rollTriggers — see THE TRIGGER DISCIPLINE in engine/skills.ts.
  cast_on_crit: {
    id: "cast_on_crit", name: "Critical Reflex",
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, critical strikes from your other arts have a 65% chance to trigger the inscribed art (0.25-second cooldown, paying full mana), dealing 50% less damage. Inscribes arts with a cast time of 0.5 seconds or less.",
    color: "#e8c84a", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: { on: "crit", chance: 0.65, icd: 0.25 },
    mods: [mod('damage', 'more', -0.5)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 10,
    weight: 4,
  },
  cast_on_damage_taken: {
    id: "cast_on_damage_taken", name: "Wounded Reflex",
    presentation: {"counter":"shield"},
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, taking cumulative damage equal to 30% of your maximum life triggers the inscribed art at the attacker (0.35-second cooldown), dealing 35% less damage. Inscribes arts with a cast time of 0.5 seconds or less.",
    color: "#d87a6a", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: { on: "damageTaken", chance: 1, icd: 0.35, lifeFrac: 0.3 },
    mods: [mod('damage', 'more', -0.35)],
    perLevel: [mod('triggerThreshold', 'flat', -0.015)],
    minDropLevel: 10,
    weight: 4,
  },
  cast_while_channeling: {
    id: "cast_while_channeling", name: "Channeled Cadence",
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, the inscribed art triggers every 0.45 seconds while you channel any art, dealing 45% less damage. Inscribes non-channeled arts with a cast time of 0.5 seconds or less.",
    color: "#8ab8e8", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: { on: "channelBeat", chance: 1, icd: 0.45 },
    mods: [mod('damage', 'more', -0.45)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 10,
    weight: 4,
  },
  cast_on_flawless: {
    id: "cast_on_flawless", name: "Flawless Reflex",
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, landing a Perfect or Flawless timed input triggers the inscribed art (0.35-second cooldown), dealing 35% less damage. Inscribes arts with a cast time of 0.5 seconds or less.",
    color: "#ffd700", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: { on: "flawless", chance: 1, icd: 0.35 },
    mods: [mod('damage', 'more', -0.35)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 10,
    weight: 4,
  },
  cast_while_guarding: {
    id: "cast_while_guarding", name: "Guarded Cadence",
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, the inscribed art triggers periodically while you hold any guard stance, dealing 40% less damage. Inscribes arts with a cast time of 0.5 seconds or less.",
    color: "#a8c090", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: {"on":"guardBeat","chance":1},
    mods: [mod('damage', 'more', -0.4)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 12,
    weight: 4,
  },
  cast_on_overcharge: {
    id: "cast_on_overcharge", name: "Overcharged Reflex",
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, banking an overcharge stage triggers the inscribed art, dealing 35% less damage. Inscribes arts with a cast time of 0.5 seconds or less.",
    color: "#ffd24a", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: {"on":"overchargeStage","chance":1},
    mods: [mod('damage', 'more', -0.35)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 10,
    weight: 4,
  },
  cast_on_high_roll: {
    id: "cast_on_high_roll", name: "High-Mark Reflex",
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, hits rolling in the top 12% of their damage range trigger the inscribed art (0.30-second cooldown, paying full mana), dealing 40% less damage. Inscribes arts with a cast time of 0.5 seconds or less.",
    color: "#ffe97a", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: { on: "highRoll", chance: 1, icd: 0.3 },
    mods: [mod('damage', 'more', -0.4)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 10,
    weight: 4,
  },
  culmination: {
    id: "culmination", name: "Culmination",
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, completing a full channel or gather triggers the inscribed art for free at your cursor, dealing 30% less damage.",
    color: "#e8d88a", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: {"on":"channelFinish","chance":1},
    mods: [mod('damage', 'more', -0.3)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 12,
    weight: 4,
  },
  culminant_frenzy: {
    id: 'culminant_frenzy', name: 'Culminant Frenzy',
    description: 'Channeling an inscribed art to completion grants 2 Frenzy charges, up to a maximum of 6.',
    color: '#e8a84a', excludeTags: ['guard'],
    requiresMechanisms: ['channelFinish'],
    dropTags: ['channel'],
    chargeGain: [{ charge: 'frenzy', amount: 2, max: 6, on: 'channelFinish' }],
    mods: [],
    perLevel: [mod('chargeCap', 'flat', 0.5)],
    weight: 4,
  },
  gathered_casting: {
    id: "gathered_casting", name: "Gathered Casting",
    presentation: {"counter":"glass"},
    description: "Converts the inscribed art into a gathered cast: hold to store cast progress up to 150% of its normal cast time while paying mana over time, then release on a later press to fire with power scaled to the stored amount. Stored casts can be released during cooldown.",
    color: "#c8b8e8", excludeTags: ["channel","guard","instant","movement","aura","overcharge"], requiresMechanisms: ["gatherable"],
    gather: {"premium":1.5,"minRelease":0.15,"releaseOnCooldown":true},
    mods: [],
    perLevel: [mod('brimFill', 'increased', 0.03)],
    minDropLevel: 12,
    weight: 4,
  },
  sequenced_invocation: {
    id: "sequenced_invocation", name: "Sequenced Invocation",
    description: "Allows trigger inscriptions on the same art to trigger arts with long cast times, performing their full cast when triggered and dealing 15% less damage.",
    color: "#b8a8e8", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["longCast"],
    triggerPermit: true,
    mods: [mod('damage', 'more', -0.15)],
    perLevel: [mod('castSpeed', 'increased', 0.03)],
    minDropLevel: 10,
    weight: 4,
  },
  // The AILMENT-POWER trio: laying the status BANKS power into the gem;
  // at the threshold the next application fires the socketed skill and the
  // bank begins anew. Leveling erodes the threshold (triggerPower).
  cast_on_ignition: {
    id: "cast_on_ignition", name: "Kindled Reflex",
    presentation: {"counter":"embers"},
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, every third Ignite you inflict triggers the inscribed art (0.30-second cooldown), dealing 40% less damage. Inscribes arts with a cast time of 0.5 seconds or less.",
    color: "#ff9a4a", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: { on: "statusApply", status: ["burn", "hallowed_flame"], power: 3, chance: 1, icd: 0.3 },
    mods: [mod('damage', 'more', -0.4)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 10,
    weight: 4,
  },
  cast_on_poison: {
    id: "cast_on_poison", name: "Envenomed Reflex",
    presentation: {"counter":"venom"},
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, every fifth Poison you inflict triggers the inscribed art (0.30-second cooldown), dealing 40% less damage. Inscribes arts with a cast time of 0.5 seconds or less.",
    color: "#7ec850", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: { on: "statusApply", status: ["poison", "venom_coat"], power: 5, chance: 1, icd: 0.3 },
    mods: [mod('damage', 'more', -0.4)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 10,
    weight: 4,
  },
  cast_on_bleed: {
    id: "cast_on_bleed", name: "Lacerating Reflex",
    presentation: {"counter":"wounds"},
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, every fourth Bleed you inflict triggers the inscribed art (0.30-second cooldown), dealing 40% less damage. Inscribes arts with a cast time of 0.5 seconds or less.",
    color: "#b03030", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: { on: "statusApply", status: ["bleed", "hemorrhage"], power: 4, chance: 1, icd: 0.3 },
    mods: [mod('damage', 'more', -0.4)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 10,
    weight: 4,
  },
  cast_on_block: {
    id: "cast_on_block", name: "Countering Reflex",
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, blocking or parrying a hit triggers the inscribed art at the attacker (0.50-second cooldown), dealing 35% less damage. Inscribes arts with a cast time of 0.5 seconds or less.",
    color: "#8ab8d8", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: {"on":"block","chance":1,"icd":0.5},
    mods: [mod('damage', 'more', -0.35)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 10,
    weight: 4,
  },
  cast_on_kill: {
    id: "cast_on_kill", name: "Felling Reflex",
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, killing an enemy with your hits triggers the inscribed art at the target's location (0.50-second cooldown), dealing 40% less damage. Inscribes arts with a cast time of 0.5 seconds or less.",
    color: "#c8a0e8", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: { on: "kill", chance: 1, icd: 0.5 },
    mods: [mod('damage', 'more', -0.4)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 10,
    weight: 4,
  },

  // --- The status-puppeteer gems ------------------------------------------------
  carrier_strain: {
    id: "carrier_strain", name: "Carrier Strain",
    description: "Hits from inscribed arts have a 30% chance to spread one random affliction from the target to the nearest unaffected enemy within range at 75% strength for its remaining duration.",
    color: "#a0c878", requiresMechanisms: ["strikes"],
    spreadOnHit: {"chance":0.3,"radius":135,"strengthScale":0.75,"duration":"remaining"},
    mods: [],
    perLevel: [mod('aoeRadius', 'increased', 0.02)],
    weight: 5,
  },
  final_bloom: {
    id: "final_bloom", name: "Final Bloom",
    description: "Enemies slain while suffering a damage-over-time effect from an inscribed art have a 40% chance to detonate their corpse, dealing character-level-scaling Fire damage plus 8% of the corpse's maximum life in an area.",
    color: "#78c878", requiresMechanisms: ["affliction"],
    grantsTags: ["aoe"],
    mods: [mod('finalBloomChance', 'flat', 0.4), mod('finalBloomFlat', 'flat', 7), gaugeMod('finalBloomFlat', 'flat', 1.15, 'level')],
    perLevel: [mod('finalBloomChance', 'flat', 0.04)],
    weight: 5,
  },
  load_bearing_flaw: {
    id: "load_bearing_flaw", name: "Structural Flaw",
    description: "Constructs from inscribed arts take 400% damage from your own hits and explode on death or expiration, dealing 65% of the art's damage in an area.",
    color: "#c8b090", requiresTags: ["construct", "totem"],
    grantsTags: ["aoe"],
    breakableGraft: { ownerMult: 4, deathBurst: { radius: 66, fraction: 0.65 } },
    mods: [],
    perLevel: [mod('aoeRadius', 'increased', 0.025)],
    dropTags: ["totem","trap","mine"],
    weight: 5,
  },

  unmoored: {
    id: "unmoored", name: "Unmoored",
    description: "Constructs from inscribed arts are no longer anchored in place, allowing them to be pushed, knocked back, and damaged by wall collisions.",
    color: "#a89078", requiresTags: ["construct", "totem"],
    massGraft: {"weight":6},
    mods: [],
    perLevel: [mod('effectDuration', 'increased', 0.03)],
    dropTags: ["totem","trap","mine"],
    weight: 5,
  },

  // --- The impale gems ------------------------------------------------------------
  skewering_blows: {
    id: "skewering_blows", name: "Skewering Blows",
    description: "Attacks from inscribed arts impale enemies for 15% of the physical damage dealt, causing the next hit against the target to deal that stored damage.",
    color: "#c8ccd8", requiresTags: ["attack"], requiresMechanisms: ["strikes"],
    mods: [mod('impalePower', 'flat', 0.15)],
    perLevel: [mod('impalePower', 'flat', 0.01)],
    weight: 6,
  },

  // --- The hex-delivery gems ------------------------------------------------------
  curse_on_hit: {
    id: "curse_on_hit", name: "Hexbrand",
    description: "Converts the inscribed curse into a toggled reservation that reserves 25% of your mana. While active, your hits apply the inscribed curse at 30% effect.",
    color: "#b06bd4", requiresTags: ["curse"], requiresMechanisms: ["statusCurse","exclusive:curseField"],
    curseOnHit: {"damageScale":0.3,"reservePct":0.25},
    mods: [],
    perLevel: [mod('statusMagnitude', 'increased', 0.02)],
    minDropLevel: 8,
    weight: 4,
  },

  // --- The retaliation gems (the greatshield-and-poke kit) ----------------------
  answering_steel: {
    id: "answering_steel", name: "Answering Steel",
    presentation: {"counter":"ripostes"},
    description: "Blocking a hit with an inscribed guard art grants a Riposte charge, up to 3, and grants the Riposte Thrust command (Shift + art key) to spend a charge for a forward thrust.",
    color: "#d8e8f8", requiresTags: ["guard"],
    chargeGain: [{"charge":"riposte","amount":1,"max":3,"on":"block"}],
    meta: {"skillId":"riposte_thrust","label":"Riposte"},
    mods: [],
    perLevel: [mod('blockValue', 'flat', 2)],
    weight: 5,
  },
  reckless_rampart: {
    id: "reckless_rampart", name: "Reckless Rampart",
    description: "Inscribed guard arts deal 30% more shield-bash damage and have 25% less guard strength.",
    color: "#d8a878", requiresTags: ["guard"],
    mods: [mod('bashPower', 'more', 0.3), mod('guardStrength', 'more', -0.25)],
    perLevel: [mod('bashPower', 'increased', 0.02)],
    weight: 5,
  },
  answering_wall: {
    id: "answering_wall", name: "Answering Wall",
    description: "Inscribed guard arts with no innate bash gain a release bash dealing 45% of remaining guard with a 25% chance to Stun; guard arts that already have a bash gain 20% increased bash damage instead. Reduces the minimum guard threshold required to bash by 20%.",
    color: "#c8b088", requiresTags: ["guard"], requiresMechanisms: ["guard"],
    guardBash: { mult: 0.45, range: 48, arcDeg: 78, stunChance: 0.25, knockback: 50 },
    mods: [mod('bashPower', 'increased', 0.2), mod('bashFloor', 'increased', -0.2)],
    perLevel: [mod('bashPower', 'increased', 0.025)],
    weight: 5,
  },
  hollow_answer: {
    id: "hollow_answer", name: "Hollow Answer",
    description: "Inscribed guard arts gain 15% increased bash damage, and their release bash scales with missing guard instead of remaining guard.",
    color: "#9a8ab8", requiresTags: ["guard"],
    mods: [mod('bashInvert', 'flat', 1), mod('bashPower', 'increased', 0.15)],
    perLevel: [mod('bashPower', 'increased', 0.025)],
    weight: 5,
  },
  stalwart_rhythm: {
    id: "stalwart_rhythm", name: "Stalwart Rhythm",
    description: "Blocking a hit with an inscribed guard art reduces the remaining cooldowns of your other arts by 0.8 seconds (1.5-second cooldown).",
    color: "#8ab8d8", requiresTags: ["guard"],
    mods: [mod('proc_stalwart_rhythm', 'flat', 1)],
    perLevel: [mod('blockValue', 'flat', 2)],
    weight: 5,
  },

  // --- The offering ecology -----------------------------------------------------
  hiveborn: {
    id: "hiveborn", name: "Hiveborn",
    presentation: {"counter":"crawlers"},
    description: "Each corpse consumed by an inscribed art spawns a zombie crawler that fights for you for 12 seconds, up to 6 active at once.",
    color: "#a8c860", requiresTags: ["corpse"],
    grantsTags: ["duration"],
    corpseSpawn: { monsterId: 'zombie_crawler', perCorpse: true, duration: 12, max: 6 },
    mods: [],
    perLevel: [mod('minionLife', 'increased', 0.04)],
    weight: 5,
  },
  ghostly_communion: {
    presentation: { counter: 'spirits' },
    id: 'ghostly_communion', name: 'Ghostly Communion',
    description: 'Consuming a corpse with an inscribed art summons 2 phantasms for 8 seconds, up to 4 active at once, and adds 5 seconds to the art\'s cooldown.',
    color: '#9ad8e8', requiresTags: ['corpse'],
    grantsTags: ['duration'],
    corpseSpawn: { monsterId: 'phantasm', count: 2, duration: 8, max: 4 },
    mods: [mod('addedCooldown', 'flat', 5)],
    weight: 5,
  },
  gift_of_the_choir: {
    id: "gift_of_the_choir", name: "Gift of the Choir",
    description: "Minions summoned by inscribed arts each gain a random aura granting nearby allies character-level-scaling Life regeneration, 5% increased attack and cast speed, or character-level-scaling Armor.",
    color: "#f8e8c8", requiresTags: ["summon"],
    minionAuraPool: [{ radius: 92, allyMods: [mod('lifeRegen', 'flat', 1), gaugeMod('lifeRegen', 'flat', 0.25, 'level')] }, { radius: 92, allyMods: [mod('attackSpeed', 'increased', 0.05), mod('castSpeed', 'increased', 0.05)] }, { radius: 92, allyMods: [mod('armor', 'flat', 20), gaugeMod('armor', 'flat', 3, 'level')] }],
    mods: [],
    perLevel: [mod('aoeRadius', 'increased', 0.04)],
    weight: 5,
  },
  legion_doctrine: {
    id: "legion_doctrine", name: "Legion Doctrine",
    description: "Inscribed summon arts have 20% more maximum minions, and minions deal 5% less damage.",
    color: "#b06bd4", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionMaxCount', 'more', 0.2), mod('minionDamage', 'more', -0.05)],
    perLevel: [mod('minionMaxCount', 'more', 0.02)],
    weight: 5,
  },
  fresh_ranks: {
    id: "fresh_ranks", name: "Fresh Ranks",
    description: "Minions summoned by inscribed arts gain 18% more damage and 15% increased movement speed for 5 seconds after being summoned.",
    color: "#8ae06a", requiresTags: ["summon"],
    spawnBuff: { type: 'buff', id: 'fresh_ranks', duration: 5, mods: [mod('damage', 'more', 0.18), mod('moveSpeed', 'increased', 0.15)] },
    mods: [],
    perLevel: [mod('effectDuration', 'increased', 0.04)],
    weight: 6,
  },

  // (The Conjurer's wrapper family is RETIRED: supports forward to minions
  // DIRECTLY now — socket the real Splitting into the summon skill and the
  // archer's arrows split. See world.forwardSummonSockets.)
  resonance: {
    id: "resonance", name: "Resonance",
    description: "Other inscriptions inscribed onto the summon art also apply to the arts used by its summoned minions. Mana cost multipliers from forwarded inscriptions still apply to your cast.",
    color: "#9a7ee8", requiresTags: ["summon","minion"],
    resonance: true,
    mods: [],
    maxLevel: 1,
    weight: 6,
  },
  blood_toll: {
    id: "blood_toll", name: "Blood Toll",
    description: "Casting an inscribed art sacrifices your nearest minion within range, granting character-level-normalized more damage up to a malleable 25% sacrifice soft cap.",
    color: "#c02848",
    sacrifice: { radius: 185, dmgPerLife: 0.006 },
    mods: [],
    perLevel: [mod('sacrificeCap', 'flat', 0.02)],
    weight: 4,
  },
  dominating_blow: {
    id: "dominating_blow", name: "Thrallmaker",
    presentation: {"counter":"crowns"},
    description: "Kills with inscribed attack arts have a 25% chance to revive non-boss enemies as allied thralls for 12 seconds, up to 3 active at once.",
    color: "#e8d44a", requiresTags: ["attack"],
    grantsTags: ["duration"],
    dominate: {"chance":0.25,"duration":12,"max":3},
    mods: [],
    perLevel: [mod('minionLife', 'increased', 0.04)],
    weight: 5,
  },

  // --- Cursed-ground variants ---------------------------------------------------
  maddening_miasma: {
    id: 'maddening_miasma', name: 'Maddening Miasma',
    description: 'Enemies that remain in lingering ground from inscribed arts for 6 cumulative seconds become Mad, attacking the nearest target regardless of allegiance.',
    // 'surface:standing': the seconds need ground that STANDS — flash grounds
    // (curse rings, conjures, linger-less strikes) refuse (engine/skills.ts
    // standingSurface; the bank itself is World MaddenBank).
    color: '#d84a9a', requiresTags: ['duration'], requiresMechanisms: ['surface:standing'],
    madden: { after: 6 },
    mods: [],
    weight: 4,
  },
  pulsing_hex: {
    id: "pulsing_hex", name: "Pulsing Hex",
    description: "Lingering ground from inscribed arts emits a hex pulse every 1.2 seconds and costs 15% more mana.",
    color: "#b06bd4", requiresTags: ["duration"], requiresMechanisms: ["surface"],
    zoneEmit: { skillId: 'hex_pulse', interval: 1.2 },
    mods: [mod('manaCost', 'more', 0.15)],
    perLevel: [mod('aoeRadius', 'increased', 0.02)],
    weight: 5,
  },
  creeping_fumes: {
    id: "creeping_fumes", name: "Creeping Fumes",
    description: "Lingering ground from inscribed arts deals 22% more damage, but only affects enemies that have remained inside it for at least 0.5 seconds.",
    color: "#9ab86a", requiresTags: ["duration"], requiresMechanisms: ["surface:standing"],
    exposure: {"after":0.5},
    mods: [mod('damage', 'more', 0.22)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },
  overgrowth: {
    id: "overgrowth", name: "Overgrowth",
    description: "Lingering ground from inscribed arts expands continuously over its duration, and deals 10% less damage.",
    color: "#6aa84a", requiresTags: ["duration"], requiresMechanisms: ["surface"],
    zoneGrow: 18,
    mods: [mod('damage', 'more', -0.1)],
    perLevel: [mod('aoeRadius', 'increased', 0.02)],
    weight: 5,
  },

  // --- Size-envelope gems: ground that BREATHES (SupportDef.zoneSizeOver) ---
  // Duration-normalized, curve-shaped radius walks — the graft wins over any
  // innate envelope, and duration mods reshape the PACE, never the journey.
  ebbing_ground: {
    id: "ebbing_ground", name: "Ebbing Ground",
    description: "Lingering ground from inscribed arts starts 30% larger and shrinks to nothing over its duration, dealing 20% more damage.",
    color: "#7a9a52", requiresTags: ["duration"], requiresMechanisms: ["surface"],
    zoneSizeOver: {"from":1.3,"to":0,"curve":"quadIn"},
    mods: [mod('damage', 'more', 0.2)],
    perLevel: [mod('effectDuration', 'increased', 0.02)],
    weight: 5,
  },
  blooming_ground: {
    id: "blooming_ground", name: "Blooming Ground",
    description: "Lingering ground from inscribed arts starts at 35% of its radius and expands to 135% over its duration, dealing 10% less damage.",
    color: "#8ab86a", requiresTags: ["duration"], requiresMechanisms: ["surface"],
    zoneSizeOver: { from: 0.35, to: 1.35, curve: 'quadOut' },
    mods: [mod('damage', 'more', -0.1)],
    perLevel: [mod('aoeRadius', 'increased', 0.02)],
    weight: 5,
  },
  tidal_ground: {
    id: "tidal_ground", name: "Tidal Ground",
    description: "Lingering ground from inscribed arts expands from 50% to 150% of its radius by mid-duration, then shrinks back to 50% as it expires.",
    color: "#6a9a8a", requiresTags: ["duration"], requiresMechanisms: ["surface"],
    zoneSizeOver: {"from":0.5,"to":1.5,"curve":"breath"},
    mods: [],
    perLevel: [mod('effectDuration', 'increased', 0.025)],
    weight: 4,
  },

  // --- Brim gems: the persistent gauge, retuned (ChannelSpec.brim) ----------
  stillwater_discipline: {
    id: "stillwater_discipline", name: "Stillwater Discipline",
    description: "The gauge of inscribed channeled arts no longer decays while not channeling, but grants 10% reduced stored power.",
    color: "#7ab0c8", excludeTags: ["guard"], requiresMechanisms: ["brim"],
    mods: [mod('brimDecay', 'increased', -1), mod('brimPower', 'increased', -0.1)],
    perLevel: [mod('brimPower', 'increased', 0.015)],
    dropTags: ["channel"],
    weight: 5,
  },
  overbrim: {
    id: "overbrim", name: "Overbrim",
    description: "The gauge of inscribed channeled arts grants 22% increased stored power, but fills 20% slower.",
    color: "#c8a85a", excludeTags: ["guard"], requiresMechanisms: ["brim"],
    mods: [mod('brimPower', 'increased', 0.22), mod('brimFill', 'increased', -0.2)],
    perLevel: [mod('brimPower', 'increased', 0.02)],
    dropTags: ["channel"],
    weight: 5,
  },

  // --- Reservation & resource economies ------------------------------------------
  fleeting_devotion: {
    id: "fleeting_devotion", name: "Fleeting Devotion",
    description: "Inscribed aura arts no longer reserve mana and instead last for 12 seconds when cast.",
    color: "#e8d44a", requiresTags: ["aura"], requiresMechanisms: ["exclusive:auraReserve"],
    auraDuration: {"seconds":12},
    mods: [],
    perLevel: [mod('effectDuration', 'increased', 0.05)],
    weight: 4,
  },
  blood_pact: {
    id: 'blood_pact', name: 'Blood Pact',
    description: 'Inscribed aura arts reserve life instead of mana.',
    color: '#c02848', requiresTags: ['aura'],
    requiresMechanisms: ['exclusive:auraReserve'],
    reserveLife: true,
    mods: [],
    weight: 4,
  },
  dominion_tithe: {
    id: "dominion_tithe", name: "Dominion Tithe",
    description: "Inscribed spell arts gain added damage equal to 2.5% of your reserved mana.",
    color: "#7a9aff", requiresTags: ["spell"],
    mods: [mod('reservedDamage', 'flat', 0.025)],
    perLevel: [mod('reservedDamage', 'flat', 0.003)],
    weight: 5,
  },
  archons_wellspring: {
    id: "archons_wellspring", name: "Archon's Wellspring",
    description: "Inscribed spell arts gain added damage equal to 2% of your maximum mana.",
    color: "#4a78d8", requiresTags: ["spell"], requiresMechanisms: ["strikes"],
    mods: [mod('maxManaDamage', 'flat', 0.02)],
    perLevel: [mod('maxManaDamage', 'flat', 0.0025)],
    weight: 5,
  },
  slow_brew: {
    id: "slow_brew", name: "Slow Brew",
    presentation: {"counter":"brew"},
    description: "Grants 1 Brew charge every 8 seconds, up to 5. Casting an inscribed art consumes all Brew charges to deal 8% more damage per charge spent.",
    color: "#c8a848",
    chargeGain: [{ charge: "brew", amount: 1, max: 5, on: "second", everySeconds: 8 }],
    chargeCost: { charge: "brew", amount: "all", optional: true, damagePerCharge: 0.08 },
    mods: [],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  // --- Cleric echoes, tradeoffs & textures ---------------------------------------
  consecrated_echo: {
    id: "consecrated_echo", name: "Consecrated Echo",
    description: "Inscribed warcry arts create consecrated ground that heals allies standing within it for character-level-scaling Life per tick.",
    color: "#8ae0a8", requiresTags: ["warcry"],
    grantsTags: ["aoe", "duration", "heal"],
    healField: { amount: 4, perLevel: 0.7, fieldVisualId: 'consecration' },
    mods: [],
    perLevel: [mod('healPower', 'increased', 0.04)],
    weight: 5,
  },
  echoing_might: {
    id: 'echoing_might', name: 'Echoing Might',
    description: 'Hits from inscribed attack arts grant added physical damage equal to 2% of the damage dealt for 4 seconds, up to 15% of the art\'s base damage.',
    color: '#e8d44a', requiresTags: ['attack'],
    mods: [mod('echoMight', 'flat', 0.02)],
    perLevel: [mod('echoMight', 'flat', 0.0025)],
    weight: 5,
  },
  hallowed_flames: {
    id: "hallowed_flames", name: "Hallowed Flames",
    description: "Melee hits from inscribed arts brand enemies with Hallowed Flame for 4 seconds, dealing character-level-scaling Physical and Fire damage over time; striking a branded target with a Fire Spell consumes Hallowed Flame to deal a flat character-level-scaling Chaos burst.",
    color: "#ffb056", requiresTags: ["melee"], requiresMechanisms: ["strikes"],
    grantsTags: ["fire", "duration"],
    mods: [mod('hallowedFlameDps', 'flat', 5), gaugeMod('hallowedFlameDps', 'flat', 0.8, 'level'), mod('hallowedConsumeBurst', 'flat', 6), gaugeMod('hallowedConsumeBurst', 'flat', 0.95, 'level')],
    perLevel: [mod('hallowedConsumeBurst', 'flat', 1.5)],
    weight: 6,
  },
  // THE DEFENSIVE GEARING AXIS debut (GLOBAL_SUPPORT_STATS — engine/skills):
  // the first gem that armors the CHARACTER, not the cast. Its mods ride
  // the equip-global fold while the host sits on the bar — socket it into
  // an aura and forget it; socket it into a summon and the forwarded copy
  // armors the court (each minion's own equip fold reads it).
  warding_flesh: {
    id: "warding_flesh", name: "Warding Flesh",
    description: "While the inscribed aura, guard, or summon art is active, you gain character-level-scaling Armor and Life Regeneration. When inscribed onto a summon art, its minions also gain this bonus.",
    color: "#b8a888", requiresMechanisms: ["engagement"],
    mods: [mod('armor', 'flat', 25), gaugeMod('armor', 'flat', 3.5, 'level'), mod('lifeRegen', 'flat', 2), gaugeMod('lifeRegen', 'flat', 0.35, 'level')],
    perLevel: [mod('armor', 'flat', 8), mod('lifeRegen', 'flat', 0.6)],
    weight: 6,
  },

  monolith: {
    id: "monolith", name: "Monolith",
    description: "Inscribed arts have 15% increased area of effect and deal 22% more area damage, but have 12% less attack and cast speed.",
    color: "#8a8a9a",
    mods: [mod('aoeRadius', 'increased', 0.15), mod('damage', 'more', 0.22, ['aoe']), mod('attackSpeed', 'more', -0.12), mod('castSpeed', 'more', -0.12)],
    perLevel: [mod('damage', 'more', 0.01, ['aoe'])],
    weight: 6,
  },
  measured_blows: {
    id: "measured_blows", name: "Measured Blows",
    description: "Inscribed arts deal 20% more damage, but gain +2 seconds to cooldown.",
    color: "#b8b8c8",
    mods: [mod('damage', 'more', 0.2), mod('addedCooldown', 'flat', 2)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 6,
  },
  point_blank: {
    id: "point_blank", name: "Close Quarters",
    description: "Inscribed projectile attack arts deal up to 24% more damage to targets at close range, scaling down with distance.",
    color: "#e07050", requiresTags: ["attack"], requiresMechanisms: ["flight:mints"],
    mods: [mod('proximityDamage', 'flat', 0.24)],
    perLevel: [mod('proximityDamage', 'flat', 0.01)],
    dropTags: ["projectile","attack"],
    weight: 6,
  },
  pulsating_missiles: {
    id: "pulsating_missiles", name: "Pulsating Missiles",
    description: "Projectiles from inscribed arts pulsate in hitbox size by ±45% from a randomized starting phase as they travel, compounding multiplicatively with projectile size.",
    color: "#9ad8e8", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('projPulse', 'flat', 0.45)],
    perLevel: [mod('projPulse', 'flat', 0.04)],
    weight: 6,
  },

  // --- The chaos & doom suite -----------------------------------------------------
  withering_agony: {
    id: "withering_agony", name: "Withering Agony",
    description: "Chaos hits from inscribed arts have a 25% chance to inflict Withering Agony, a Chaos damage-over-time effect that ramps up over its duration.",
    color: "#8a5ad8", requiresTags: ["chaos"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_wither_agony', 'flat', 0.25, ['chaos'])],
    perLevel: [mod('statusMagnitude', 'increased', 0.02, ['chaos'])],
    weight: 5,
  },
  creeping_doom: {
    id: "creeping_doom", name: "Creeping Doom",
    description: "Chaos hits from inscribed arts have a 12% chance to inflict Doom, which stacks on repeated applications and executes the target when its stored damage exceeds their remaining life.",
    color: "#7a48c8", requiresTags: ["chaos"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_doom', 'flat', 0.12, ['chaos'])],
    perLevel: [mod('apply_doom', 'flat', 0.015, ['chaos'])],
    weight: 5,
  },
  lingering_doom: {
    id: "lingering_doom", name: "Lingering Doom",
    description: "Doom applied by inscribed Chaos arts also deals 20% of its stored payload as Chaos damage over time while active.",
    color: "#a848a8", requiresTags: ["chaos"], requiresMechanisms: ["status:doom"],
    mods: [mod('doomDot', 'flat', 0.2)],
    perLevel: [mod('doomDot', 'flat', 0.025)],
    weight: 5,
  },

  // CRIT-GATED gain (ProcDef.crit): rage from this skill's critical hits —
  // stacks independently with any passive's crit-fury (distinct proc ids
  // are distinct dice, by construction).
  wrathful_edge: {
    id: "wrathful_edge", name: "Wrathful Edge",
    description: "Critical hits from inscribed attack arts have a 40% chance to grant a Rage charge.",
    color: "#e04030", requiresTags: ["attack"], requiresMechanisms: ["strikes"],
    mods: [mod('proc_crimson_edge', 'flat', 0.4)],
    perLevel: [mod('proc_crimson_edge', 'flat', 0.04)],
    weight: 6,
  },

  // CHANNEL-FED charges (ChargeGainSpec 'channelSecond'): holding the
  // socketed channel banks Frenzy on a metronome — the user-asked shape.
  grace_of_dawn: {
    id: 'grace_of_dawn', name: 'Grace of Dawn',
    description: 'While channeling an inscribed art, you gain a Frenzy charge every 3 seconds, up to 5.',
    color: '#8ae06a', requiresTags: ['channel'],
    chargeGain: [{ charge: 'frenzy', amount: 1, max: 5, on: 'channelSecond', everySeconds: 3 }],
    mods: [],
    weight: 6,
  },

  // BROODCLUTCH (SupportDef.brood): this skill's ailments HATCH — every
  // point of tick damage has a 2% chance to birth a broodling serving you
  // (potency IS fecundity; capped so the bloom never becomes a bomb).
  broodclutch: {
    id: "broodclutch", name: "Broodclutch",
    presentation: {"counter":"brood"},
    description: "Damage over time from inscribed Chaos arts hatches broodlings on a bad-luck-protected ~8 procs-per-minute cadence (plus a 45% hatch chance when a DoT expires on a living foe), fighting for 10 seconds up to 3 active at once.",
    color: "#7ec850", requiresTags: ["chaos"],
    grantsTags: ["duration"],
    brood: { monsterId: 'broodling', perDamage: 0.02, duration: 10, max: 3, ppm: 8, expiryChance: 0.45 },
    mods: [],
    perLevel: [mod('statusMagnitude', 'increased', 0.03)],
    weight: 5,
  },

  // COMMUNION OF FLESH (the ebb-and-flow summoner): the flock's blows bank
  // Communion on YOU — each charge feeds your hand and theirs, and any
  // spender graft can burn the bank for its payoff. Front-line summoning.
  communion_of_flesh: {
    id: "communion_of_flesh", name: "Communion of Flesh",
    description: "Minions from inscribed arts have a 25% chance on hit to grant you a Communion charge, empowering both you and your minions.",
    color: "#b06bd4", requiresTags: ["summon"], requiresMechanisms: ["strikes"],
    mods: [mod('proc_communion_tithe', 'flat', 0.25)],
    perLevel: [mod('proc_communion_tithe', 'flat', 0.03)],
    weight: 5,
  },

  // LAST RITES (the raging-spirits lever + death heals): expiry counts as
  // DEATH, and every death mends the flock — the swarm that heals itself
  // by dying on schedule.
  last_rites: {
    id: "last_rites", name: "Parting Solace",
    description: "Minions from inscribed arts count as dying when they expire, and heal your other minions for 18% of their maximum life on death.",
    color: "#9a86e8", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionDeathHeal', 'flat', 0.18), mod('minionExpiryIsDeath', 'flat', 1)],
    perLevel: [mod('minionDeathHeal', 'flat', 0.02)],
    weight: 5,
  },

  // STORED VERDICT (the charge-banked meta): real uses of the host bank
  // Verdict; the granted META-ACTION spends three for a free nova.
  stored_verdict: {
    id: "stored_verdict", name: "Stored Verdict",
    presentation: {"counter":"scales"},
    description: "Using an inscribed art grants a Verdict charge, up to 3, and grants the Verdict command (Shift + art key) to spend 3 charges for a free character-level-scaling consecrated Fire nova.",
    color: "#e8d44a",
    chargeGain: [{"charge":"verdict","amount":1,"max":3,"on":"use"}],
    meta: {"skillId":"verdict_release","label":"Verdict"},
    mods: [],
    weight: 5,
  },

  // SUMMON PHANTASM (the PPM discipline in gem form): the socketed skill's
  // hits conjure brief raging spirits at ~10 per minute — a strobing
  // Barrage and a glacial maul FEEL different but spend the same budget.
  // Socketed into a SUMMON skill, the minions' own blows do the conjuring
  // for their owner (proc minionCarry — the minion-support seam).
  summon_phantasm: {
    id: "summon_phantasm", name: "Beckoned Shades",
    presentation: {"counter":"shrouds"},
    description: "Hits from inscribed arts summon a temporary phantasm (roughly 8 per minute, up to 4 active at once). When inscribed onto a summon art, your minions' hits summon phantasms for you.",
    color: "#9ad8e8", requiresMechanisms: ["strikes"],
    grantsTags: ["duration"],
    mods: [mod('proc_summon_phantasm', 'flat', 1)],
    perLevel: [mod('proc_summon_phantasm', 'flat', 0.08)],
    weight: 6,
  },

  // THE CLUTCH FABRIC's gem half (engine/clutch.ts — SupportDef.birth):
  // the host's LANDINGS bear. Distinct from Summon Phantasm's hit-proc by
  // the whole premise: no victim is needed — every place the delivery
  // RESOLVES (each storm strike's ring, a flight's end however it ends,
  // the aimed ground) claws a broodling out of the dirt. The 'landing'
  // mechanism refuses hosts with nowhere to stand (auras, self-rites,
  // summons), and the refusal self-lifts by delivery shape, never a list.
  // THE SUPPORT BASE's debut chassis (engine/supportbase.ts — her ruling:
  // the gem as an ITEM BASE). Every copy is CUT AT THE VEIN — trigger ×
  // brood × clutch drawn once at the mint and fixed forever (the chase; a
  // support's own skill-rarity sibling). In every OTHER mannerism an
  // ordinary support: normal drop stream, normal pool row, normal socket
  // gesture, normal essence leveling. THE CANONICAL CUT (each axis's
  // FIRST row — steady/broodlings/single) is the census face the matrix
  // probes and the worn-graft default. The GATE READS THE CUT: every v0
  // trigger row is hit-fed, so a hitless host refuses whatever the roll —
  // and a future non-hit trigger row self-lifts that refusal by data.
  teeming_vein: {
    id: "teeming_vein", name: "Teeming Vein",
    presentation: {"counter":"clutch","populationCounter":"hive"},
    description: "Hits from inscribed arts spawn skittering broodlings that fight for you temporarily.",
    color: "#b8a86a", requiresTags: ["attack","spell"],
    grantsTags: ["duration"],
    rollBase: {"kind":"spawn","axes":[{"id":"trigger","rows":[{"id":"steady","weight":2,"line":"every landed blow bears","every":true,"requiresMechanisms":["strikes"]},{"id":"gauge_quick","weight":3,"line":"a gauge: every 9 landed blows bear","hits":9,"requiresMechanisms":["strikes"]},{"id":"gauge_slow","weight":2,"line":"a gauge: every 14 landed blows bear","hits":14,"requiresMechanisms":["strikes"]},{"id":"chance","weight":3,"line":"12% of landed blows bear","pct":0.12,"requiresMechanisms":["strikes"]}]},{"id":"brood","rows":[{"id":"broodlings","weight":2,"line":"broodlings — skittering hunters","monsterId":"broodling"},{"id":"gnats","weight":3,"line":"gnatlings — the cloud is the weapon","monsterId":"gnatling"},{"id":"cinders","weight":2,"line":"cinder sprites — motes of living flame","monsterId":"cinder_sprite"},{"id":"grubs","weight":2,"line":"marrowgrubs — they latch and chew","monsterId":"marrowgrub"}]},{"id":"clutch","rows":[{"id":"single","weight":3,"line":"one at a time (up to 3 alive)","count":1,"cap":3},{"id":"pair","weight":3,"line":"in pairs (up to 4 alive)","count":2,"cap":4},{"id":"brood4","weight":1,"line":"in broods of four (up to 6 alive)","count":4,"cap":6}]}]},
    mods: [],
    perLevel: [mod('minionDamage', 'increased', 0.03)],
    minDropLevel: 6,
    weight: 5,
  },

  broodbearer: {
    id: "broodbearer", name: "Broodbearer",
    presentation: {"counter":"hatchlings"},
    description: "Inscribed arts spawn a broodling at each impact or landing location that fights for you for 8 seconds, up to 2 active at once.",
    color: "#c08a5a", requiresTags: ["attack","spell"], requiresMechanisms: ["landing"],
    grantsTags: ["duration"],
    birth: {"type":"birth","monsterId":"broodling","duration":8,"cap":2},
    mods: [],
    perLevel: [mod('minionDamage', 'increased', 0.03)],
    minDropLevel: 4,
    weight: 5,
  },

  // SAINTED ASH (the boss-viable on-kill shape): kills with the socketed
  // skill bloom into a consecrated burst. The engine's killProcOnHit rule
  // keeps it alive against bosses — on-kill rolls on plain hits vs elite
  // prey at a fraction, so the gem still matters when nothing dies.
  sainted_ash: {
    id: "sainted_ash", name: "Sainted Ash",
    description: "Kills with inscribed arts have a 35% chance to trigger a consecrated burst after a brief delay that deals character-level-scaling Fire damage and heals nearby allies. Also triggers at a reduced rate on hits against rare and boss enemies.",
    color: "#ffe8b0", requiresMechanisms: ["strikes"],
    mods: [mod('proc_sainted_ash', 'flat', 0.35)],
    perLevel: [mod('proc_sainted_ash', 'flat', 0.03)],
    weight: 6,
  },

  // THE HIT-TO-DOT CONVERSION AXIS (hitToAffliction — the wound is the
  // weapon): the blow forgoes its bite and the affliction drinks it back
  // amplified. Gated on the 'affliction' MECHANISM (the golden rule): the
  // host must fester — innately, or through an apply_<dot> gem beside it,
  // the door opening and closing with the composition.
  septic_bargain: {
    id: "septic_bargain", name: "Septic Bargain",
    description: "Hits from inscribed arts deal no direct damage, but damaging afflictions they apply deal 85% more damage.",
    color: "#8aa050", requiresTags: ["attack","spell"], requiresMechanisms: ["affliction"],
    mods: [mod('hitToAffliction', 'flat', 1), mod('afflictionYield', 'flat', 0.85)],
    perLevel: [mod('afflictionYield', 'flat', 0.04)],
    weight: 5,
  },

  // THE INTERACTION FABRIC, gem form: attacker-side per-stack scaling vs an
  // afflicted target (the generated damageVs_<status> family) — skill-local,
  // so only the socketed skill hunts the poisoned.
  opportunist: {
    id: "opportunist", name: "Opportunist",
    description: "Inscribed arts deal 2% more damage per stack of Poison on the target.",
    color: "#7ec850", requiresMechanisms: ["strikes"],
    mods: [mod('damageVs_poison', 'flat', 0.02)],
    perLevel: [mod('damageVs_poison', 'flat', 0.0025)],
    weight: 7,
  },

  nettles: {
    id: "nettles", name: "Nettles",
    description: "While channeling an inscribed art, attackers take character-level-scaling reflected Physical damage when they hit you, including on blocked hits.",
    color: "#9ec83a", requiresTags: ["channel"],
    mods: [mod('channelThorns', 'flat', 5), gaugeMod('channelThorns', 'flat', 0.8, 'level')],
    perLevel: [mod('channelThorns', 'flat', 2)],
    weight: 7,
  },

  eruption_cycle: {
    id: "eruption_cycle", name: "Eruption Cycle",
    description: "While channeling an inscribed art, a fiery nova erupts around you every 2 seconds (scaling with attack and cast speed), dealing 28% of the art's damage.",
    color: "#ff8a4a", requiresTags: ["channel"],
    mods: [mod('channelBurst', 'flat', 0.28)],
    perLevel: [mod('channelBurst', 'flat', 0.025)],
    weight: 6,
  },

  channeled_tempest: {
    id: "channeled_tempest", name: "Channeled Tempest",
    description: "While channeling an inscribed art, lightning strikes random locations around you for 25% of the art's damage.",
    color: "#ffe14a", requiresTags: ["channel"],
    mods: [mod('channelStorm', 'flat', 0.25)],
    perLevel: [mod('channelStorm', 'flat', 0.025)],
    weight: 6,
  },

  patient_fury: {
    id: "patient_fury", name: "Patient Fury",
    description: "Inscribed channeled arts deal 6% more damage per second channeled over a malleable 4-second ramp window (up to 24% more baseline).",
    color: "#d8a050", requiresTags: ["channel"], excludeTags: ["guard"],
    mods: [mod('channelRamp', 'flat', 0.06)],
    perLevel: [mod('channelRamp', 'flat', 0.0075)],
    weight: 6,
  },

  spooling: {
    id: "spooling", name: "Spooling Barrage",
    presentation: {"counter":"bobbin"},
    description: "Inscribed channeled projectile arts fire +1 projectile per 2.5 seconds of continuous channeling (up to +2 projectiles), deal 12% less damage, and cost 20% more mana.",
    color: "#b06bd4", requiresTags: ["channel"], excludeTags: ["guard"], requiresMechanisms: ["flight:mints"],
    mods: [mod('channelSpool', 'flat', 0.4), mod('damage', 'more', -0.12), mod('manaCost', 'more', 0.2)],
    perLevel: [mod('channelSpool', 'flat', 0.05)],
    weight: 5,
  },

  mounting_frenzy: {
    id: "mounting_frenzy", name: "Mounting Frenzy",
    presentation: {"counter":"barbs"},
    description: "Inscribed channeled projectile arts gain +1 projectile per 10 hits landed during an unbroken channel (up to +2 projectiles), deal 12% less damage, and cost 15% more mana.",
    color: "#e06a50", requiresTags: ["channel"], excludeTags: ["guard"], requiresMechanisms: ["flight:mints"],
    mods: [mod('channelHitSpool', 'flat', 0.1), mod('damage', 'more', -0.12), mod('manaCost', 'more', 0.15)],
    perLevel: [mod('channelHitSpool', 'flat', 0.01)],
    weight: 5,
  },

  overcharge: {
    id: "overcharge", name: "Overcharge",
    presentation: {"counter":"bolts"},
    description: "Hold to charge up to 3 stages (0.8s per stage); each stage grants 30% more damage and 8% increased area of effect while adding 100% of the art's base mana cost.",
    color: "#ffd700", requiresTags: ["attack","spell"], excludeTags: ["channel","guard","movement","aura","summon","totem","trap","mine","buff","warcry"], requiresMechanisms: ["barCast:overcharge"],
    grantsTags: ["overcharge"],
    overcharge: {"stages":3,"time":0.8,"perStage":0.3,"aoePerStage":0.08,"costPerStage":1},
    mods: [],
    perLevel: [mod('damage', 'more', 0.015)],
    weight: 5,
  },

  // --- Strike-timing disciplines (StrikeTimingSpec grafts) -------------------
  // Snipe's golden window and Timed Strike's roving marker, extracted into
  // gems any bar cast can wear. Alone: a mid-cast PRESS inside the zone.
  // Beside Overcharge: the RELEASE must land inside the zone on the
  // refilling bar — hold for stages, let go on the gold.

  perfect_draw: {
    id: "perfect_draw", name: "Perfect Draw",
    description: "Pressing the art key again near the end of the cast bar (or releasing during the window while overcharging) causes the inscribed art to deal 20% more damage.",
    color: "#ffd88a", requiresTags: ["attack","spell"], excludeTags: ["channel","guard","movement","aura","summon","totem","trap","mine","buff","warcry","instant"], requiresMechanisms: ["barCast:timing"],
    strikeTiming: { kind: 'perfect', bonus: 0.2 },
    mods: [],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  wandering_mark: {
    id: "wandering_mark", name: "Wandering Mark",
    description: "Pressing the art key again as the cast bar crosses a random marker (or releasing on the marker while overcharging) causes the inscribed art to deal 25% more damage.",
    color: "#e8f0ff", requiresTags: ["attack","spell"], excludeTags: ["channel","guard","movement","aura","summon","totem","trap","mine","buff","warcry","instant"], requiresMechanisms: ["barCast:timing"],
    strikeTiming: { kind: 'timed', bonus: 0.25 },
    mods: [],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  spark_discipline: {
    id: "spark_discipline", name: "Spark Discipline",
    description: "Releasing an overcharged cast within 0.25 seconds of banking a stage causes the inscribed art to deal 20% more damage.",
    color: "#ffe86a", requiresTags: ["overcharge"],
    mods: [mod('sparkWindow', 'flat', 0.25)],
    perLevel: [mod('sparkWindow', 'flat', 0.03), mod('sparkBonus', 'increased', 0.02)],
    weight: 5,
  },

  dive_bomb: {
    id: "dive_bomb", name: "Dive Bomb",
    description: "Inscribed movement arts trigger an area explosion at both their start and end locations for 22% of the art's damage, gain the Area tag, and cost 20% more mana.",
    color: "#e8924a", requiresTags: ["movement"],
    grantsTags: ["aoe"],
    mods: [mod('moveExplode', 'flat', 0.22), mod('manaCost', 'more', 0.2)],
    perLevel: [mod('moveExplode', 'flat', 0.02)],
    weight: 5,
  },

  fire_walker: {
    id: "fire_walker", name: "Fire Walker",
    description: "Inscribed movement arts leave a trail of burning ground along their path dealing 16% of the art's damage, gain the Area and Duration tags, and cost 15% more mana.",
    color: "#ff8c3a", requiresTags: ["movement"],
    grantsTags: ["aoe","duration"],
    mods: [mod('moveTrail', 'flat', 0.16), mod('manaCost', 'more', 0.15)],
    perLevel: [mod('moveTrail', 'flat', 0.02)],
    weight: 5,
  },

  arcing: {
    id: "arcing", name: "Arcing",
    description: "Projectiles from inscribed arts chain +2 times and deal 18% less damage.",
    color: "#f4e84a", requiresTags: ["projectile"],
    mods: [mod('chainCount', 'flat', 2), mod('damage', 'more', -0.18)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 6,
  },

  static_buildup: {
    id: "static_buildup", name: "Static Buildup",
    description: "The first enemy struck by an inscribed Lightning art becomes a Lightning Rod for 4 seconds, weakly pulling nearby lightning projectiles toward itself; after 3 follow-up lightning hits, the Lightning Rod detonates for character-level-scaling Lightning area damage.",
    color: "#ffe96a", requiresTags: ["lightning"], requiresMechanisms: ['strikes'],
    grantsTags: ["aoe", "duration"],
    mods: [mod('staticRodDamage', 'flat', 8), gaugeMod('staticRodDamage', 'flat', 1.25, 'level')],
    perLevel: [mod('staticRodDamage', 'flat', 2)],
    weight: 6,
  },

  forked_focus: {
    id: "forked_focus", name: "Forked Focus",
    description: "Inscribed targeted arts strike 2 additional nearby enemies, deal 20% less damage, and cost 25% more mana.",
    color: "#e8a268", requiresTags: ["targeted"],
    mods: [mod('multiTarget', 'flat', 2), mod('damage', 'more', -0.2), mod('manaCost', 'more', 0.25)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  powderkeg: {
    id: "powderkeg", name: "Powderkeg",
    description: "Ignites from inscribed Fire arts deal no damage over time and instead detonate when their duration expires, dealing their total Burn damage in an area around the target.",
    color: "#ff5a3a", requiresTags: ["fire"], requiresMechanisms: ["affliction:burn"],
    mods: [mod('igniteToBomb', 'flat', 1)],
    perLevel: [mod('aoeRadius', 'increased', 0.025)],
    weight: 5,
  },

  nova_release: {
    id: "nova_release", name: "Nova Release",
    description: "Inscribed projectile arts fire +4 projectiles in a ring around you and deal 20% less damage.",
    color: "#d88a4a", requiresTags: ["projectile"],
    mods: [mod('projNova', 'flat', 4), mod('damage', 'more', -0.2)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  elemental_conduction: {
    id: "elemental_conduction", name: "Elemental Conduction",
    description: "Projectiles from inscribed arts that pass through your elemental ground effects pick up 45% elemental conduction damage and ailment chance, and cost 10% more mana.",
    color: "#9ec8e8", requiresTags: ["projectile"],
    mods: [mod('conduction', 'flat', 0.45), mod('manaCost', 'more', 0.1)],
    perLevel: [mod('statusChance', 'flat', 0.02)],
    weight: 5,
  },

  slow_burn: {
    id: "slow_burn", name: "Slow Burn",
    description: "Inscribed Fire arts have 35% increased Fire effect duration.",
    color: "#c87a3a", requiresTags: ["fire"],
    mods: [mod('effectDuration', 'increased', 0.35, ['fire'])],
    perLevel: [mod('effectDuration', 'increased', 0.04, ['fire'])],
    weight: 6,
  },

  perfect_timing: {
    id: "perfect_timing", name: "Perfect Timing",
    description: "Inscribed guard arts gain a forgiving 0.32-second parry window when raised; hits parried during this window cost no guard and trigger a riposte.",
    color: "#e8d8a0", requiresTags: ["guard"],
    mods: [mod('guardParry', 'flat', 0.32)],
    perLevel: [mod('guardParry', 'flat', 0.03)],
    weight: 5,
  },

  capacitor: {
    id: "capacitor", name: "Capacitor",
    description: "Allies affected by inscribed aura arts recharge energy shield 35% faster.",
    color: "#5ad8d8", requiresTags: ["aura"],
    mods: [mod('auraEsRecharge', 'flat', 0.35)],
    perLevel: [mod('auraEsRecharge', 'flat', 0.05)],
    weight: 5,
  },

  insulation: {
    id: "insulation", name: "Insulation",
    description: "Allies affected by inscribed aura arts recover and begin recharging secondary defensive pools (Energy Shield, Ward, Poise, and Insight) 15% faster and sooner.",
    color: "#9ad8e8", requiresTags: ["aura"],
    mods: [mod('auraSecondaryRecovery', 'flat', 0.15)],
    perLevel: [mod('auraSecondaryRecovery', 'flat', 0.02)],
    weight: 5,
  },

  desperation: {
    id: "desperation", name: "Desperation",
    description: "Inscribed arts deal 25% more damage while you are on low life.",
    color: "#d04848", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('damage', 'more', 0.25, undefined, 'lowLife')],
    perLevel: [mod('damage', 'more', 0.01, undefined, 'lowLife')],
    weight: 5,
  },

  serene_power: {
    id: "serene_power", name: "Serene Power",
    description: "Inscribed arts deal 18% more damage while you are on full energy shield.",
    color: "#5ad8d8", requiresTags: ["attack","spell"],
    mods: [mod('damage', 'more', 0.18, undefined, 'fullEs')],
    perLevel: [mod('damage', 'more', 0.01, undefined, 'fullEs')],
    weight: 5,
  },

  untouched_might: {
    id: "untouched_might", name: "Untouched Might",
    description: "Inscribed arts deal 18% more damage while you are on full life, and spend 35% of their mana cost from Ward or Energy Shield first when present.",
    color: "#e8c848", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('damage', 'more', 0.18, undefined, 'fullLife'), mod('costToEsShare', 'flat', 0.35)],
    perLevel: [mod('damage', 'more', 0.01, undefined, 'fullLife')],
    weight: 5,
  },

  remnants: {
    id: "remnants", name: "Elemental Remnants",
    description: "Elemental hits from inscribed arts have a 12% chance to drop an elemental remnant. Picking up a remnant empowers your next cast of that element with 22% more damage and 18% increased area of effect.",
    color: "#c89ae8", requiresTags: ["fire","cold","lightning"],
    mods: [mod('remnantChance', 'flat', 0.12)],
    perLevel: [mod('remnantChance', 'flat', 0.02)],
    weight: 6,
  },

  mirror_coating: {
    id: "mirror_coating", name: "Mirror Coating",
    description: "Protection domes from inscribed guard arts deflect enemy projectiles back at attackers (0.45-second per-dome reflection cooldown).",
    color: "#9ad8c8", requiresTags: ["guard"], requiresMechanisms: ["dome"],
    mods: [mod('domeDeflects', 'flat', 1), mod('domeDeflectIcd', 'flat', 0.45)],
    perLevel: [mod('domeDeflectIcd', 'flat', -0.04), mod('aoeRadius', 'increased', 0.03)],
    weight: 4,
  },

  crimson_harvest: {
    id: "crimson_harvest", name: "Crimson Harvest",
    description: "Direct hits from inscribed arts have an 8% base chance (boosted when low on Life or Life Flask charges, 1.2s owner-shared cooldown) to drop a Life Orb that restores level-scaled Life + 6% maximum Life and 1 Life Flask charge.",
    color: "#d04848", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('orbOnHit_life', 'flat', 0.08)],
    perLevel: [mod('orbOnHit_life', 'flat', 0.015)],
    weight: 7,
  },

  azure_harvest: {
    id: "azure_harvest", name: "Azure Harvest",
    description: "Direct hits from inscribed arts have an 8% base chance (boosted when low on Mana or Mana Flask charges, 1.2s owner-shared cooldown) to drop a Mana Orb that restores level-scaled Mana + 6% unreserved maximum Mana and 1 Mana Flask charge.",
    color: "#4a78d8", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('orbOnHit_mana', 'flat', 0.08)],
    perLevel: [mod('orbOnHit_mana', 'flat', 0.015)],
    weight: 7,
  },

  lambent_harvest: {
    id: "lambent_harvest", name: "Lambent Harvest",
    description: "Direct hits from inscribed arts have an 8% base chance (boosted when low on Energy Shield, 1.2s owner-shared cooldown) to drop an Energy Shield Orb that restores level-scaled Energy Shield + 6% maximum Energy Shield, starts recharge, and grants 1 Flask charge.",
    color: "#5ad8d8", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('orbOnHit_es', 'flat', 0.08)],
    perLevel: [mod('orbOnHit_es', 'flat', 0.015)],
    weight: 6,
  },

  // The votive-economy grafts: ANY skill can keep the wake. kindled_wake
  // makes the host a Wakeflame generator (the orbOnHit/orbOnKill families,
  // read with the host's context); abundant_harvest scales every shed roll
  // the host makes, whatever the kind; victors_tempo is the charge-battery
  // shape — the host's kills feed a bank it doesn't natively touch,
  // trading a support slot for a second skill's worth of generation.
  kindled_wake: {
    id: "kindled_wake", name: "Kindled Wake",
    description: "Inscribed arts have a 6% chance on hit and a 22% chance on kill to drop a Wakeflame orb.",
    color: "#ffd98a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('orbOnHit_wakeflame', 'flat', 0.06), mod('orbOnKill_wakeflame', 'flat', 0.22)],
    perLevel: [mod('orbOnKill_wakeflame', 'flat', 0.03)],
    weight: 6,
  },

  // THE GLOAMING'S COUNTERPLAY IN GEM FORM (2026-07-24, the deepened-courts
  // round): the LIGHT meter's only player answer was a planted votive
  // (kindle_wick) the fight keeps dragging you away from. This gem makes
  // the fight itself the lantern — kills shed a real lightwell mote at the
  // corpse (the 'kindle' ProcEffect, open to combos/fortunes by
  // construction), pool/decay-bounded so the glow never outlives the war.
  // In a summon skill the court lights its keeper's road (proc minionCarry).
  // Honest everywhere by the lightwell law (the sweep feeds only meters
  // that exist); WORTH its slot where the dark drinks — the Gloaming, the
  // Descent's abyss floor, the long night.
  gutterglow: {
    id: "gutterglow", name: "Gutterglow",
    description: "Kills (35%) and hits (8%, or 25% against Rare and Unique enemies; 2.5-second cooldown) spawn a light-restoring Gutterglow Mote that radiates character-level-scaling Fire damage over time to nearby enemies.",
    color: "#e8c078", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('proc_gutterglow', 'flat', 1), mod('gutterglowHitChance', 'flat', 0.08), mod('gutterglowBurnDps', 'flat', 4.5), gaugeMod('gutterglowBurnDps', 'flat', 0.7, 'level')],
    perLevel: [mod('gutterglowBurnDps', 'flat', 1.2)],
    minDropLevel: 6,
    weight: 5,
  },

  victors_tempo: {
    id: "victors_tempo", name: "Victor's Tempo",
    description: "Kills with inscribed arts have a 50% chance to grant a Frenzy charge, and hits against Rare or Unique enemies have a 15% chance (1.5-second cooldown) to grant a Frenzy charge, up to 3.",
    color: "#8ae06a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    chargeGain: [{ charge: "frenzy", amount: 1, max: 3, on: "kill", chance: 0.5 }, { charge: "frenzy", amount: 1, max: 3, on: "hit", chance: 0.15, eliteVictim: true, icd: 1.5 }],
    mods: [],
    perLevel: [mod('chargeCap', 'flat', 0.5)],
    weight: 5,
  },

  abundant_harvest: {
    id: "abundant_harvest", name: "Abundant Harvest",
    description: "Inscribed arts have 25% increased orb drop chance, and arts without an innate orb drop gain a 4% base chance on kill to drop life and mana orbs.",
    color: "#c8e87a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    orbShedGraft: {"chance":0.04,"orbs":["life","mana"]},
    mods: [mod('orbShedRate', 'increased', 0.25)],
    perLevel: [mod('orbShedRate', 'increased', 0.04)],
    weight: 6,
  },

  guardians_aegis: {
    id: "guardians_aegis", name: "Guardian's Aegis",
    description: "Inscribed guard arts have 15% increased guard strength, and hits against nearby minions within your blocking arc drain your guard instead.",
    color: "#8ab8d8", requiresTags: ["guard"],
    mods: [mod('guardAegis', 'flat', 1), mod('guardStrength', 'increased', 0.15)],
    perLevel: [mod('guardStrength', 'increased', 0.03)],
    weight: 5,
  },

  // --- The drinking gems (flask lane) ----------------------------------------
  // The flask family's socket wing, all riding existing seams: the `reflex`
  // and `thirstless` stats (skill-scoped like any mod), and followUp
  // payloads (the Reaper's Encore shape) so a drink can carry cargo —
  // outward at enemies, sideways at allies, inward as tempo. Nothing here
  // is flask-only machinery; every lever composes anywhere its tags admit.

  muscle_memory: {
    id: "muscle_memory", name: "Muscle Memory",
    description: "Inscribed instant arts can be used during other casts, dashes, and recovery animations without interrupting them.",
    color: "#c8c8d8", requiresTags: ["instant"], excludeTags: ["flask"],
    mods: [mod('reflex', 'flat', 1)],
    perLevel: [mod('cooldownRecovery', 'increased', 0.025)],
    weight: 5,
  },

  libation: {
    id: "libation", name: "Libation",
    description: "Inscribed flasks can be used even while at full life or mana, and have 10% increased recovery and 10% increased effect duration.",
    color: "#d8b86a", requiresTags: ["flask"],
    mods: [mod('thirstless', 'flat', 1), mod('restorePower', 'increased', 0.1), mod('effectDuration', 'increased', 0.1)],
    perLevel: [mod('restorePower', 'increased', 0.02)],
    weight: 5,
  },

  acrid_draught: {
    id: "acrid_draught", name: "Acrid Draught",
    description: "Using an inscribed flask releases a corrosive splash around you that poisons nearby enemies, but the flask has 15% less recovery.",
    color: "#9ac838", requiresTags: ["flask"],
    followUp: {"skillId":"acrid_splash","delay":0.2},
    mods: [mod('restorePower', 'more', -0.15)],
    perLevel: [mod('aoeRadius', 'increased', 0.025)],
    weight: 5,
  },

  adrenal_decant: {
    // Name + copy FLAGGED for Arianna's word (2026-08-08 placeholder).
    id: 'adrenal_decant', name: 'Adrenal Decant',
    description: 'Inscribed flasks restore an additional 10% of maximum pool on their instant surge, but restore 50% less over their settling duration. Only inscribes flasks with both instant and over-time recovery.',
    color: '#e8744a', requiresTags: ['flask'],
    // THE LANE GATE (pour mechanisms, engine/skills.ts): both lanes must
    // stand on the host — a surge-less mana or catalyst flask refuses
    // honestly, and the refusal self-lifts the day its def grows a surge.
    requiresMechanisms: ['pour:surge', 'pour:settle'],
    // Her spec verbatim (ONE BLESSING UNIT, 2026-08-08): +10pp surge, 50%
    // LESS settle. No perLevel on purpose — the surge is a fixed floor
    // that deepens only by explicit investment, and growth curves await
    // her word. (The inverse settle-fat gem is a noted future row,
    // deliberately not shipped this pass.)
    mods: [mod('pourPct_surge', 'flat', 0.10), mod('pourPower_settle', 'more', -0.5)],
    weight: 5,
  },

  shared_draught: {
    id: "shared_draught", name: "Shared Draught",
    description: "Using an inscribed flask triggers a Benediction after 0.3 seconds that heals nearby allies, scaling with your healing power.",
    color: "#9ae0b0", requiresTags: ["flask"],
    followUp: {"skillId":"benediction","delay":0.3},
    mods: [],
    perLevel: [mod('healPower', 'increased', 0.03)],
    weight: 5,
  },

  chaser: {
    id: "chaser", name: "Chaser",
    description: "Using an inscribed flask grants 14% increased attack and cast speed for 3 seconds after 0.15 seconds.",
    color: "#e8c878", requiresTags: ["flask"],
    followUp: {"skillId":"chaser_edge","delay":0.15},
    mods: [],
    perLevel: [mod('effectDuration', 'increased', 0.03)],
    weight: 5,
  },

  splitting: {
    id: "splitting", name: "Divided Flight",
    description: "Inscribed projectile arts fire +1 projectile, deal 20% less damage, and cost 20% more mana.",
    color: "#7ec8a0", requiresTags: ["projectile"],
    mods: [mod('projectileCount', 'flat', 1), mod('damage', 'more', -0.2), mod('manaCost', 'more', 0.2)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 6,
  },

  piercing: {
    id: "piercing", name: "Bodkin Flight",
    description: "Projectiles from inscribed arts pierce 2 additional targets.",
    color: "#b8d8a0", requiresTags: ["projectile"], requiresMechanisms: ["flight:spends"],
    mods: [mod('pierceCount', 'flat', 2)],
    perLevel: [mod('pierceCount', 'flat', 0.5)],
    weight: 10,
  },

  concentrated: {
    id: "concentrated", name: "Focused Ruin",
    description: "Inscribed area arts deal 22% more area damage and have 25% less area of effect.",
    color: "#d8a04a", requiresTags: ["aoe"],
    mods: [mod('damage', 'more', 0.22), mod('aoeRadius', 'more', -0.25)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 8,
  },

  widening: {
    id: "widening", name: "Widening",
    description: "Inscribed area arts have 18% increased area of effect.",
    color: "#a0b8d8", requiresTags: ["aoe"],
    mods: [mod('aoeRadius', 'increased', 0.18)],
    perLevel: [mod('aoeRadius', 'increased', 0.02)],
    weight: 10,
  },

  combustion: {
    id: "combustion", name: "Fanned Embers",
    description: "Inscribed Fire arts lay a lingering Ember Fan ahead; re-casting into the fan billows embers forward, dealing character-level-scaling Fire contact damage to enemies caught in the fanned flames.",
    color: "#ff7a2a", requiresTags: ["fire"],
    grantsTags: ["aoe", "duration"],
    mods: [mod('emberFanDamage', 'flat', 5.5), gaugeMod('emberFanDamage', 'flat', 0.85, 'level')],
    perLevel: [mod('emberFanDamage', 'flat', 1.5)],
    weight: 9,
  },

  commanding: {
    id: "commanding", name: "Marshal's Writ",
    description: "Inscribed summon arts have +1 maximum minion, and minions deal 10% less damage.",
    color: "#b06bd4", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionMaxCount', 'flat', 1), mod('minionDamage', 'more', -0.1)],
    perLevel: [mod('minionDamage', 'more', 0.01)],
    weight: 6,
  },

  accelerated: {
    id: "accelerated", name: "Swift Incantation",
    description: "Inscribed spell arts have 18% increased cast speed and cost 25% more mana.",
    color: "#7a9aff", requiresTags: ["spell"],
    mods: [mod('castSpeed', 'increased', 0.18), mod('manaCost', 'more', 0.25)],
    perLevel: [mod('castSpeed', 'increased', 0.015)],
    weight: 10,
  },

  relentless: {
    id: "relentless", name: "Relentless Strikes",
    description: "Inscribed attack arts have 15% increased attack speed.",
    color: "#e09040", requiresTags: ["attack"],
    mods: [mod('attackSpeed', 'increased', 0.15)],
    perLevel: [mod('attackSpeed', 'increased', 0.015)],
    weight: 10,
  },

  brutality: {
    id: "brutality", name: "Unadorned Force",
    description: "Inscribed physical arts deal 15% more physical damage.",
    color: "#a85848", requiresTags: ["physical"],
    mods: [mod('damage', 'more', 0.15, ['physical'])],
    perLevel: [mod('damage', 'more', 0.01, ['physical'])],
    weight: 9,
  },

  lingering: {
    id: "lingering", name: "Lingering Potency",
    description: "Inscribed arts have 25% increased effect duration.",
    color: "#8ad8c0", requiresTags: ["duration","buff"],
    mods: [mod('effectDuration', 'increased', 0.25)],
    perLevel: [mod('effectDuration', 'increased', 0.03)],
    weight: 9,
  },

  vampiric: {
    id: "vampiric", name: "Vampiric Touch",
    description: "Inscribed melee physical arts leech 2.5% of melee physical hit damage dealt as life.",
    color: "#c04060", requiresTags: ["melee"], requiresMechanisms: ["strikes","meleePhysical"],
    mods: [mod('lifeLeech', 'flat', 0.025, ['melee', 'physical'])],
    perLevel: [mod('lifeLeech', 'flat', 0.0035, ['melee', 'physical'])],
    weight: 8,
  },

  precision: {
    id: "precision", name: "Deadly Precision",
    description: "Inscribed arts gain +4% critical strike chance and +15% critical strike multiplier.",
    color: "#ffd24a", requiresMechanisms: ["strikes"],
    mods: [mod('critChance', 'flat', 0.04), mod('critMulti', 'flat', 0.15)],
    perLevel: [mod('critChance', 'flat', 0.005)],
    weight: 8,
  },

  efficiency: {
    id: "efficiency", name: "Efficiency",
    description: "Inscribed arts have 25% less mana cost.",
    color: "#6ab8d8", requiresMechanisms: ["resourceCost"],
    mods: [mod('manaCost', 'more', -0.25)],
    perLevel: [mod('manaCost', 'more', -0.02)],
    weight: 9,
  },

  stunning: {
    id: "stunning", name: "Stunning Blows",
    description: "Melee hits from inscribed arts inflict Off-Balance for 4 seconds, reducing the target's effective Weight by 30% per stack (up to 2 stacks).",
    color: "#cccccc", requiresTags: ["melee"], requiresMechanisms: ['strikes'],
    mods: [mod('offBalanceWeightSap', 'flat', 0.3)],
    perLevel: [mod('offBalanceWeightSap', 'flat', 0.03)],
    weight: 9,
  },

  // ===== Mechanic-warping supports =========================================
  // These don't just scale numbers — they change how the skill behaves, by
  // feeding the engine's mechanic stats (procs, chains, shapes, scatter,
  // summon batching, minion payloads).

  brutal_strikes: {
    id: "brutal_strikes", name: "Brutal Strikes",
    description: "Melee hits from inscribed arts have a 25% chance to trigger an additional strike for 60% damage.",
    color: "#ff8a4a", requiresTags: ["melee"], requiresMechanisms: ["strikes"],
    mods: [mod('proc_brutal_strike', 'flat', 0.25)],
    perLevel: [mod('proc_brutal_strike', 'flat', 0.02)],
    weight: 8,
  },

  chaining: {
    id: "chaining", name: "Linked Flight",
    description: "In-flight projectiles from inscribed arts link to sibling active projectiles within 165u, forming a traveling tether that deals character-level-scaled Art-typed damage over time (4.5 + 0.7 per level) until dissipation.",
    color: "#8ad8ff", requiresTags: ["projectile"], requiresMechanisms: ['flight:mints'],
    grantsTags: ["tether"],
    mods: [mod('projLinkTether', 'flat', 4.5), gaugeMod('projLinkTether', 'flat', 0.7, 'level')],
    perLevel: [mod('tetherDamage', 'increased', 0.04), mod('projLinkSpan', 'flat', 10)],
    weight: 7,
  },

  aftershocks: {
    id: "aftershocks", name: "Aftershocks",
    description: "Area explosions from inscribed arts trigger 2 secondary explosions for 50% damage, and inscribed arts deal 15% less damage.",
    color: "#d8b04a", requiresTags: ["aoe"],
    mods: [mod('aoeScatter', 'flat', 2), mod('damage', 'more', -0.15)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 7,
  },

  buried_charge: {
    id: "buried_charge", name: "Buried Charge",
    description: "Ground placements from inscribed arts detonate a second time after 1 second. Inscribed arts deal 20% less damage, cost 20% more mana, and gain the Pulse tag.",
    color: "#d8a858", requiresTags: ["aoe"],
    grantsTags: ["pulse"],
    pulse: {"delay":1},
    mods: [mod('damage', 'more', -0.2), mod('manaCost', 'more', 0.2)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 6,
  },

  unsettled_earth: {
    id: "unsettled_earth", name: "Unsettled Earth",
    description: "Pulsing ground from inscribed arts triggers 1 additional detonation before expiring, and deals 8% less damage.",
    color: "#c8b068", requiresTags: ["pulse"],
    mods: [mod('pulseCount', 'flat', 1), mod('damage', 'more', -0.08)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  carried_edge: {
    id: "carried_edge", name: "Carried Edge",
    description: "Sweeping effects from inscribed arts move with you while maintaining their arc trajectory. Inscribed arts cost 15% more mana.",
    color: "#c8a0e0", requiresTags: ["sweep"],
    zoneFollow: true,
    mods: [mod('manaCost', 'more', 0.15)],
    perLevel: [mod('aoeRadius', 'increased', 0.02)],
    weight: 5,
  },

  reapers_encore: {
    id: "reapers_encore", name: "Reaper's Encore",
    description: "Swings from inscribed arts have a 25% chance to trigger a free follow-up sweep across your front after a brief delay. Inscribed arts cost 15% more mana.",
    color: "#b088d0", requiresTags: ["melee"],
    followUp: { skillId: 'follow_sweep', chance: 0.25, delay: 0.35 },
    mods: [mod('manaCost', 'more', 0.15)],
    perLevel: [mod('aoeRadius', 'increased', 0.02)],
    weight: 6,
  },

  // --- The cadence gems (one knob, every clock) --------------------------------
  accelerando: {
    id: "accelerando", name: "Accelerando",
    description: "Sequential pulses, cascades, and salvos from inscribed arts trigger progressively faster, reducing each interval to 75% of the previous one. Inscribed arts deal 5% less damage.",
    color: "#e8d088", requiresTags: ["aoe"], requiresMechanisms: ["exclusive:cadence"],
    cadence: { intervalStep: 0.75 },
    mods: [mod('damage', 'more', -0.05)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },
  ritardando: {
    id: "ritardando", name: "Ritardando",
    description: "Sequential pulses, cascades, and salvos from inscribed arts trigger progressively slower, extending each interval to 135% of the previous one. Inscribed arts deal 20% more damage.",
    color: "#c8b078", requiresTags: ["aoe"], requiresMechanisms: ["exclusive:cadence"],
    cadence: { intervalStep: 1.35 },
    mods: [mod('damage', 'more', 0.2)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  square_sigil: {
    id: "square_sigil", name: "Square Sigil",
    description: "Converts the area of effect of inscribed arts into a square.",
    color: "#b8a8d8", requiresTags: ["aoe"], requiresMechanisms: ["exclusive:aoeShape"],
    mods: [mod('aoeShape', 'override', AOE_SHAPE.square)],
    maxLevel: 1,
    weight: 6,
  },

  triangle_sigil: {
    id: "triangle_sigil", name: "Triangle Sigil",
    description: "Converts the area of effect of inscribed arts into a forward-pointing triangle with 10% increased area of effect.",
    color: "#d8a8b8", requiresTags: ["aoe"], requiresMechanisms: ["exclusive:aoeShape"],
    mods: [mod('aoeShape', 'override', AOE_SHAPE.triangle), mod('aoeRadius', 'increased', 0.1)],
    perLevel: [mod('aoeRadius', 'increased', 0.02)],
    weight: 6,
  },

  titanic: {
    id: "titanic", name: "Titanic Command",
    description: "Minions from inscribed arts are 30% larger, deal 15% more damage, and have 20% more maximum life, while maximum minion count is reduced by 50% (minimum 1).",
    color: "#c8884a", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionSize', 'increased', 0.3), mod('minionDamage', 'more', 0.15), mod('minionLife', 'more', 0.2), mod('minionMaxCount', 'more', -0.5)],
    perLevel: [mod('minionDamage', 'more', 0.015)],
    weight: 6,
  },

  legion_call: {
    id: "legion_call", name: "Legion Call",
    description: "Inscribed arts summon +1 minion per cast simultaneously, and cost 30% more mana.",
    color: "#a888e8", requiresTags: ["summon"],
    mods: [mod('summonCount', 'flat', 1), mod('manaCost', 'more', 0.3)],
    perLevel: [mod('manaCost', 'increased', -0.03)],
    weight: 6,
  },

  cascading_call: {
    id: "cascading_call", name: "Cascading Call",
    description: "Inscribed arts summon +2 minions per cast in a scattered sequence, and cost 45% more mana.",
    color: "#88b8e8", requiresTags: ["summon"],
    mods: [mod('summonCount', 'flat', 2), mod('summonSequence', 'override', 1), mod('manaCost', 'more', 0.45)],
    perLevel: [mod('manaCost', 'increased', -0.03)],
    weight: 5,
  },

  unstable_flesh: {
    id: "unstable_flesh", name: "Unstable Flesh",
    description: "Minions from inscribed arts explode on reaching low life, dealing 35% of their maximum life as Fire damage in an area.",
    color: "#e86848", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionExplodeLowLife', 'flat', 0.35)],
    perLevel: [mod('minionExplodeLowLife', 'flat', 0.04)],
    weight: 6,
  },

  // The reduced-duration twin of Lingering Potency: brief but brilliant.
  ephemeral: {
    id: "ephemeral", name: "Ephemeral",
    description: "Inscribed arts have 25% reduced effect duration and deal 20% more damage.",
    color: "#e8d8a8", requiresTags: ["duration","buff","summon"],
    mods: [mod('effectDuration', 'increased', -0.25), mod('damage', 'more', 0.2)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 8,
  },

  cloudburst: {
    id: "cloudburst", name: "Cloudburst",
    description: "Inscribed storm arts release all of their strikes simultaneously instead of in sequence, and have 15% less attack and cast speed.",
    color: "#c8d8e8", requiresTags: ["storm"],
    mods: [mod('stormImmediate', 'override', 1), mod('attackSpeed', 'more', -0.15), mod('castSpeed', 'more', -0.15)],
    perLevel: [mod('attackSpeed', 'increased', 0.015), mod('castSpeed', 'increased', 0.015)],
    weight: 6,
  },
  // The Warfront's doctrine gem (cloudburst's counterpart: that one changes
  // WHEN the strikes land, this one changes HOW MANY there are — the two
  // compose): the barrage that simply does not stop.
  sustained_barrage: {
    id: "sustained_barrage", name: "Sustained Barrage",
    description: "Inscribed storm arts fire 2 additional strikes per salvo and deal 12% less damage.",
    color: "#e8703a", requiresTags: ["storm"],
    mods: [mod('stormCount', 'flat', 2), mod('damage', 'more', -0.12)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 6,
  },

  corpsefire: {
    id: "corpsefire", name: "Corpsefire",
    description: "Kills with inscribed arts (or by their summoned minions) have a 35% chance to detonate the corpse for 45% area damage. Hits against rare and boss enemies also have a chance to trigger this explosion.",
    color: "#ff5a2a", requiresMechanisms: ["strikes"],
    mods: [mod('proc_corpsefire', 'flat', 0.35)],
    perLevel: [mod('proc_corpsefire', 'flat', 0.03)],
    weight: 7,
  },

  blood_price: {
    id: "blood_price", name: "Blood Price",
    description: "Inscribed arts spend life instead of mana and deal 12% more damage.",
    color: "#c02838",
    mods: [mod('costToLife', 'override', 1), mod('damage', 'more', 0.12)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 6,
  },

  soul_tether: {
    id: "soul_tether", name: "Soul Tether",
    description: "Persistent minions from inscribed arts have 30% reduced respawn time.",
    color: "#9ab8d8", requiresTags: ["summon"], requiresMechanisms: ["minionLifecycle:respawn"],
    mods: [mod('minionRespawnTime', 'increased', -0.3)],
    perLevel: [mod('minionRespawnTime', 'increased', -0.04)],
    weight: 7,
  },

  // ===== Projectile form & flight ==========================================

  colossal: {
    id: "colossal", name: "Colossal Projectiles",
    description: "Projectiles from inscribed arts have 35% more size and deal 16% more damage, with 25% reduced projectile speed.",
    color: "#d89858", requiresTags: ["projectile"],
    mods: [mod('projectileSize', 'more', 0.35), mod('damage', 'more', 0.16), mod('projectileSpeed', 'increased', -0.25)],
    perLevel: [mod('projectileSize', 'more', 0.04)],
    weight: 7,
  },

  volley: {
    id: "volley", name: "Clustered Salvo",
    description: "Inscribed projectile arts add +0.22s to base cast time to cluster +2 projectiles into a 55% tighter shotgun spread with 30% reduced projectile size and 30% less damage.",
    color: "#a8c8a8", requiresTags: ["projectile"],
    mods: [mod('projectileCount', 'flat', 2), mod('spreadAngle', 'more', -0.55), mod('addedCastTime', 'flat', 0.22), mod('projectileSize', 'increased', -0.3), mod('damage', 'more', -0.3)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 7,
  },

  swiftness: {
    id: "swiftness", name: "Swiftness",
    description: "Projectiles from inscribed arts have 25% increased projectile speed.",
    color: "#a8e8d8", requiresTags: ["projectile"],
    mods: [mod('projectileSpeed', 'increased', 0.25)],
    perLevel: [mod('projectileSpeed', 'increased', 0.03)],
    weight: 9,
  },

  // --- Trajectory attribute gems ---------------------------------------------
  // Each grants ONE flight axis as a plain stat (homingPower, erraticPower,
  // spiralPower, orbitPower, spinPower, weavePower). The axes COMPOSE — with
  // each other, with a skill's innate trajectory, and with anything else that
  // grants the stats (passives, future affixes). Leveling a gem strengthens
  // its axis, not just its numbers.

  seeker: {
    id: "seeker", name: "Seeker",
    description: "Projectiles from inscribed arts loosely home toward nearby enemies.",
    color: "#e8a8d8", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('homingPower', 'flat', 2)],
    perLevel: [mod('homingPower', 'flat', 0.75)],
    weight: 6,
  },

  unstable_flight: {
    id: "unstable_flight", name: "Unstable Flight",
    description: "Projectiles from inscribed arts weave erratically in flight and deal 16% more damage.",
    color: "#d8e858", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('erraticPower', 'flat', 5), mod('damage', 'more', 0.16)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 7,
  },

  // --- The ATTENTION gems (the threat chart, socketed) -----------------------
  // threatGen is an attention lever, never a damage one: it scales how loudly
  // the supported skill's damage books on the victim's chart (resolveHit folds
  // it per-skill). Only highestThreat brains — and every grafted extraction
  // swarm — read the chart, so these gems shine brightest where the world is
  // already arguing about who to bite.

  clamor: {
    id: "clamor", name: "Clamor",
    description: "Damage dealt by inscribed arts generates 200% more threat. Enemies that recently swapped threat targets onto you deal 18% less damage to you and take 12% more damage from inscribed arts for 4 seconds.",
    color: "#e8c87a", requiresTags: ["attack","spell"],
    grantsTags: ["duration"],
    mods: [mod('threatGen', 'more', 2), mod('clamorSwapDr', 'flat', 0.18), mod('clamorSwapMore', 'flat', 0.12)],
    perLevel: [mod('threatGen', 'more', 0.25), mod('clamorSwapDr', 'flat', 0.015)],
    minDropLevel: 6,
    weight: 6,
  },

  quiet_hand: {
    id: 'quiet_hand', name: 'Quiet Hand',
    // NOTE: the support matrix may read this INERT in the arena — an
    // ENVIRONMENTAL false positive: sim duels field one candidate target, so
    // nothing exists to out-shout. The read site is resolveHit's threat
    // booking (live wherever a chart has two names on it — verified against
    // the extraction swarm in-browser).
    description: "Damage dealt by inscribed arts generates 65% less threat.",
    color: '#b8c8c0', requiresTags: ['attack', 'spell'],
    mods: [mod('threatGen', 'more', -0.65)],
    perLevel: [mod('threatGen', 'more', -0.03)],
    weight: 6, minDropLevel: 6,
  },

  beckoning: {
    id: "beckoning", name: "Beckoning",
    description: "Constructs from inscribed arts taunt nearby enemies and have 20% increased maximum life.",
    color: "#a5e3b4", requiresTags: ["construct", "totem"],
    mods: [mod('constructTaunt', 'flat', 1), mod('minionLife', 'increased', 0.2)],
    perLevel: [mod('minionLife', 'increased', 0.03)],
    minDropLevel: 8,
    weight: 5,
  },

  // --- The SUN & SAND gems (the desert discipline's grafts) ------------------
  // The family's identity supported: sunscorch as ammunition. All three read
  // universal sheet lanes (apply_<status> / damageVs_<status> / aoeRadius),
  // so nothing here can go matrix-INERT on a fitting host.
  sunbaked_edge: {
    id: "sunbaked_edge", name: "Sunbaked Edge",
    description: "Hits from inscribed arts attach an orbital Sunbaked Glass Pane to the enemy for 5 seconds; when any creature—including you—collides with the pane, it shatters to deal character-level-scaling Fire damage to the Sunbaked enemy (1.2-second cooldown).",
    color: "#ffb64a", requiresTags: ["fire"], requiresMechanisms: ["strikes"],
    grantsTags: ["duration"],
    mods: [mod('sunbakedPaneDamage', 'flat', 8), gaugeMod('sunbakedPaneDamage', 'flat', 1.25, 'level')],
    perLevel: [mod('sunbakedPaneDamage', 'flat', 2)],
    weight: 6,
  },
  noonglass: {
    id: "noonglass", name: "Noonglass",
    description: "Hits from inscribed arts have a 22% chance to Blind enemies for 4 seconds, reducing their accuracy and detection range.",
    color: "#ff8a3a", requiresMechanisms: ["strikes"],
    mods: [mod('apply_blind', 'flat', 0.22)],
    perLevel: [mod('apply_blind', 'flat', 0.025)],
    weight: 6,
  },
  scouring_grit: {
    id: "scouring_grit", name: "Scouring Grit",
    description: "Areas and lingering ground from inscribed arts scour enemies inside, reducing their armor by 12% and all resistances by 8% while they remain within the effect.",
    color: "#d8b878", requiresTags: ["aoe"],
    mods: [mod('zoneScour', 'flat', 1)],
    perLevel: [mod('zoneScour', 'flat', 0.125)],
    weight: 6,
  },

  // --- The GALE gems (the Driftways' wind-craft) ----------------------------
  crosswind: {
    id: "crosswind", name: "Crosswind",
    description: "While in flight, projectiles from inscribed arts emit a perpendicular horizontal crosswind laser every 0.35s (85u each side) dealing character-level-scaled Art-typed hit damage (4 + 0.65 per level) to enemies crossed.",
    color: "#bfe0f8", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('crosswindLaser', 'flat', 4), gaugeMod('crosswindLaser', 'flat', 0.65, 'level')],
    perLevel: [mod('crosswindLaser', 'flat', 1.2), mod('crosswindSpan', 'flat', 6)],
    weight: 7,
  },

  updraft: {
    id: "updraft", name: "Updraft",
    description: "Hits from inscribed arts have a 30% chance to inflict Winded (3-second 12% slow); striking an already-Winded enemy consumes Winded to knock them briefly into the air (3.5-second per-target launch cooldown).",
    color: "#cfe4f0", requiresTags: ["attack"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_winded', 'flat', 0.3)],
    perLevel: [mod('apply_winded', 'flat', 0.03)],
    weight: 7,
  },

  slipstream: {
    id: "slipstream", name: "Slipstream",
    presentation: {"counter":"feathers"},
    description: "Casting an inscribed art grants a stack of 4% increased movement speed, up to 4 stacks. All stacks expire after 2.2 seconds without casting.",
    color: "#d4ecf8", excludeTags: ["channel","aura"],
    selfStack: { mods: [mod('moveSpeed', 'increased', 0.04)], maxStacks: 4, duration: 2.2, decay: 'all' },
    mods: [],
    perLevel: [mod('moveSpeed', 'increased', 0.005)],
    minDropLevel: 8,
    weight: 6,
  },

  cloudborne: {
    id: "cloudborne", name: "Cloudborne",
    description: "Inscribed movement arts leave standing clouds along their path (for dashes) or at your departure point (for blinks and leaps), allowing traversal over open sky and hastening allies on land.",
    color: "#cfeaff", requiresTags: ["movement"],
    grantsTags: ["conjure", "aoe", "duration"],
    mods: [mod('cloudTrail', 'flat', 1)],
    perLevel: [mod('cloudTrail', 'flat', 0.15)],
    minDropLevel: 9,
    weight: 5,
  },

  thunderhead: {
    id: "thunderhead", name: "Thunderhead",
    description: "Clouds created by inscribed arts become charged, granting allies standing inside added shock chance and increased damage.",
    color: "#e8e8a8", requiresTags: ["conjure"],
    mods: [mod('cloudCharge', 'flat', 1)],
    perLevel: [mod('effectDuration', 'increased', 0.03)],
    minDropLevel: 11,
    weight: 5,
  },

  silver_lining: {
    id: "silver_lining", name: "Silver Lining",
    description: "Clouds created by inscribed arts restore life and focus to allies standing inside.",
    color: "#dcecf8", requiresTags: ["conjure"],
    mods: [mod('cloudSalve', 'flat', 1)],
    perLevel: [mod('effectDuration', 'increased', 0.03)],
    minDropLevel: 10,
    weight: 5,
  },

  slow_weather: {
    id: "slow_weather", name: "Slow Weather",
    description: "Clouds created by inscribed arts send drifting cloud wisps outward that latch onto nearby enemies or breakable objects for 6s; striking a latched enemy or breaking a latched object consumes the cloud for character-level-scaled elemental damage (5 + 0.8 per level; physical arts discharge lightning) and grants 3s of +10% movement, attack, and cast speed.",
    color: "#c8d8ea", requiresTags: ["conjure"],
    grantsTags: ["aoe", "duration"],
    mods: [mod('slowWeatherBurst', 'flat', 5), gaugeMod('slowWeatherBurst', 'flat', 0.8, 'level')],
    perLevel: [mod('slowWeatherBurst', 'flat', 1.5)],
    minDropLevel: 9,
    weight: 6,
  },

  tethered_orbit: {
    id: "tethered_orbit", name: "Tethered Orbit",
    description: "Projectiles from inscribed arts orbit around you on a held tether instead of flying forward.",
    color: "#c8a8e8", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('orbitPower', 'flat', 1)],
    perLevel: [mod('orbitPower', 'flat', 0.2)],
    weight: 5,
  },

  gyre: {
    id: "gyre", name: "Gyre",
    description: "Projectiles from inscribed arts spin around their own axis as they travel.",
    color: "#a8b8e8", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('spinPower', 'flat', 8)],
    perLevel: [mod('spinPower', 'flat', 1)],
    weight: 5,
  },

  vortex: {
    id: "vortex", name: "Vortex",
    description: "Projectiles from inscribed arts spiral outward from their origin as they travel.",
    color: "#88c8d8", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('spiralPower', 'flat', 4)],
    perLevel: [mod('spiralPower', 'flat', 0.5)],
    weight: 5,
  },

  sidewinder: {
    id: "sidewinder", name: "Sidewinder",
    description: "Projectiles from inscribed arts weave in a figure-eight pattern along their flight path.",
    color: "#b8d8b0", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('weavePower', 'flat', 6)],
    perLevel: [mod('weavePower', 'flat', 0.75)],
    weight: 5,
  },

  momentum: {
    id: "momentum", name: "Momentum",
    description: "Projectiles from inscribed arts accelerate by 60% projectile speed per second of flight.",
    color: "#a8c8e8", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('projAccel', 'flat', 0.6)],
    perLevel: [mod('projAccel', 'flat', 0.1)],
    weight: 6,
  },

  trueflight: {
    id: "trueflight", name: "Trueflight",
    description: "Projectiles from inscribed arts have 50% less flight deviation from erratic, spiral, spin, and weave effects, and gain 15% increased projectile speed.",
    color: "#e8e8c8", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('erraticPower', 'more', -0.5), mod('spiralPower', 'more', -0.5), mod('spinPower', 'more', -0.5), mod('weavePower', 'more', -0.5), mod('projectileSpeed', 'increased', 0.15)],
    perLevel: [mod('erraticPower', 'more', -0.06), mod('spiralPower', 'more', -0.06), mod('spinPower', 'more', -0.06), mod('weavePower', 'more', -0.06)],
    weight: 6,
  },

  // --- Impact-payload gems -----------------------------------------------------

  shrapnel_gem: {
    id: "shrapnel_gem", name: "Shrapnel",
    description: "Inscribed projectiles shatter on their first impact, firing 3 shards in a cone behind the target, and deal 12% less damage. Stacks with any innate projectile shatter.",
    color: "#c8c0b0", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('projShrapnel', 'flat', 3), mod('damage', 'more', -0.12)],
    perLevel: [mod('projShrapnel', 'flat', 0.5)],
    weight: 6,
  },

  fulminate: {
    id: "fulminate", name: "Rolling Detonation",
    description: "Inscribed projectiles pierce 1 additional target and detonate a 36u character-level-scaled Art-typed explosion around pierced foes (6 + 0.95 per level; native explosive projectiles detonate their explosion on survived hits). Inscribed arts deal 28% less hit damage and have 25% shorter projectile reach and lifespan.",
    color: "#f0a048", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    grantsTags: ["aoe"],
    mods: [mod('pierceCount', 'flat', 1), mod('projHitDetonate', 'flat', 1), mod('projPierceBurst', 'flat', 6), gaugeMod('projPierceBurst', 'flat', 0.95, 'level'), mod('damage', 'more', -0.28), mod('projRangeMult', 'more', -0.25)],
    perLevel: [mod('projPierceBurst', 'flat', 1.5)],
    weight: 5,
  },

  lineage: {
    id: "lineage", name: "Lineage",
    description: "Shards and secondary projectiles from inscribed arts inherit 50% of the parent projectile's flight pattern.",
    color: "#d8c8e8", requiresTags: ["projectile"], requiresMechanisms: ["flight:children"],
    mods: [mod('projInherit', 'flat', 0.5)],
    perLevel: [mod('projInherit', 'flat', 0.1)],
    weight: 5,
  },

  cascade_of_knives: {
    id: "cascade_of_knives", name: "Cascade of Knives",
    description: "Inscribed projectiles chain to 1 additional target, re-arm projectile shatter effects on each chain bounce, and deal 22% less damage.",
    color: "#b8c8d0", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('chainCount', 'flat', 1), mod('projReShatter', 'flat', 1), mod('damage', 'more', -0.22)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 4,
  },

  // --- Added-level gems --------------------------------------------------------
  // levelBonus (+ levelBonusPer × gem level, floored) raises the socketed
  // skill's EFFECTIVE level — past the point cap: perLevel growth keeps
  // compounding, and over-cap THRESHOLDS unlock (Fireball 11 twins its
  // bloom; Spark 12 learns to arc). +1 at gem level 1 → +2 at gem level 5.

  plus_fire: {
    id: "plus_fire", name: "Rubric of Flame",
    description: "Grants +1 to the level of inscribed fire arts, allowing them to scale past their normal level cap.",
    color: "#ff8a4a", requiresTags: ["fire"],
    levelBonus: 1,
    levelBonusPer: 0.5,
    mods: [],
    weight: 4,
  },

  plus_cold: {
    id: "plus_cold", name: "Rubric of Frost",
    description: "Grants +1 to the level of inscribed cold arts, allowing them to scale past their normal level cap.",
    color: "#9ad8f8", requiresTags: ["cold"],
    levelBonus: 1,
    levelBonusPer: 0.5,
    mods: [],
    weight: 4,
  },

  plus_lightning: {
    id: "plus_lightning", name: "Rubric of Storm",
    description: "Grants +1 to the level of inscribed lightning arts, allowing them to scale past their normal level cap.",
    color: "#ffe14a", requiresTags: ["lightning"],
    levelBonus: 1,
    levelBonusPer: 0.5,
    mods: [],
    weight: 4,
  },

  plus_projectile: {
    id: "plus_projectile", name: "Rubric of Flight",
    description: "Grants +1 to the level of inscribed projectile arts, allowing them to scale past their normal level cap.",
    color: "#c8d8b8", requiresTags: ["projectile"],
    levelBonus: 1,
    levelBonusPer: 0.5,
    mods: [],
    weight: 4,
  },

  plus_minion: {
    id: "plus_minion", name: "Rubric of Command",
    description: "Grants +1 to the level of inscribed minion arts, allowing them to scale past their normal level cap.",
    color: "#c8a8e8", requiresTags: ["summon"],
    levelBonus: 1,
    levelBonusPer: 0.5,
    mods: [],
    weight: 4,
  },

  // --- Damage-tag gems ---------------------------------------------------------
  // INCREASED stacks additively with your tree and gear; MORE multiplies the
  // whole pool — the same two words the rest of the engine speaks.

  searing_heat: {
    id: "searing_heat", name: "Searing Heat",
    description: "Inscribed arts deal 15% more fire damage.",
    color: "#ff7a2a", requiresTags: ["fire"],
    mods: [mod('damage', 'more', 0.15, ['fire'])],
    perLevel: [mod('damage', 'more', 0.01, ['fire'])],
    weight: 8,
  },

  biting_cold: {
    id: "biting_cold", name: "Biting Cold",
    description: "Inscribed arts deal 15% more cold damage.",
    color: "#a8dcf0", requiresTags: ["cold"],
    mods: [mod('damage', 'more', 0.15, ['cold'])],
    perLevel: [mod('damage', 'more', 0.01, ['cold'])],
    weight: 8,
  },

  static_charge: {
    id: "static_charge", name: "Static Charge",
    description: "Inscribed arts deal 15% more lightning damage.",
    color: "#c8e84a", requiresTags: ["lightning"],
    mods: [mod('damage', 'more', 0.15, ['lightning'])],
    perLevel: [mod('damage', 'more', 0.01, ['lightning'])],
    weight: 8,
  },

  corrosion: {
    id: "corrosion", name: "Corrosion",
    description: "Inscribed arts deal 15% more chaos damage.",
    color: "#7ec850", requiresTags: ["chaos"],
    mods: [mod('damage', 'more', 0.15, ['chaos'])],
    perLevel: [mod('damage', 'more', 0.01, ['chaos'])],
    weight: 8,
  },

  ruthless: {
    id: "ruthless", name: "Pitiless Force",
    description: "Inscribed arts deal 20% more physical damage and cost 45% more mana.",
    color: "#c0392b", requiresTags: ["physical"],
    mods: [mod('damage', 'more', 0.2, ['physical']), mod('manaCost', 'more', 0.45)],
    perLevel: [mod('damage', 'more', 0.01, ['physical'])],
    weight: 6,
  },

  // --- Cadence gems (THE COMBO GRAMMAR, engine/sequence.ts) ----------------------
  // Conditional payoffs riding the comboVaried/comboRepeated ConditionIds:
  // socketing the gem itself wakes the wearer's recent-cast ring (the
  // instance-mod scan at World.recordCast) — no grammar needed. Each
  // carries an always-on cost line so the gem reads honestly in the
  // support no-op matrix even on builds that never earn its condition.

  polyphony: {
    id: "polyphony", name: "Polyphony",
    description: "Inscribed arts deal 22% more damage after you have used three different arts in a row, and have 15% increased mana cost.",
    color: "#b8a8e8", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('damage', 'more', 0.22, undefined, 'comboVaried'), mod('manaCost', 'increased', 0.15)],
    perLevel: [mod('damage', 'more', 0.01, undefined, 'comboVaried')],
    weight: 6,
  },

  ostinato: {
    id: "ostinato", name: "Ostinato",
    description: "The first two consecutive casts of an inscribed art have 12% and 6% less attack and cast speed; from the third consecutive cast onward, the speed penalty clears and the art deals 18% more damage until you cast a different art.",
    color: "#d8a05a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('ostinatoTempo', 'flat', 1), mod('damage', 'more', 0.18, undefined, 'comboRepeated')],
    perLevel: [mod('damage', 'more', 0.01, undefined, 'comboRepeated')],
    weight: 6,
  },

  // --- Mimicry (the blue-mage lane — socket into the mimic SLOT; the
  // --- witness/bank stats are read off the slot, engine/mimic.ts) ---------

  keen_study: {
    id: "keen_study", name: "Keen Study",
    description: "Witnessing a nearby enemy cast within 260 units captures that ability (12-second cooldown), converting your next cast of the inscribed Strike art into the captured enemy ability before reverting.",
    color: "#c8a0e8", requiresTags: ['attack', 'spell', 'mimic'], excludeTags: ['channel', 'aura', 'guard', 'flask'], requiresMechanisms: ['strikes'],
    mods: [mod('keenStudyCd', 'flat', 12)],
    perLevel: [mod('keenStudyCd', 'flat', -0.8)],
    minDropLevel: 6,
    weight: 8,
  },

  understudy: {
    id: "understudy", name: "Understudy",
    description: "Inscribed mimic arts store 2 additional captured arts.",
    color: "#b088d8", requiresTags: ["mimic"],
    mods: [mod('mimicBank', 'flat', 2)],
    maxLevel: 1,
    minDropLevel: 6,
    weight: 8,
  },

  // --- The possession seam's gem-side levers (engine/possess.ts) ----------
  iron_trance: {
    id: "iron_trance", name: "Iron Trance",
    description: "During possession, your vacated body erects a physical Trance Barrier with character-level-scaling Life that pulses every 1.2 seconds to push nearby enemies back; if the barrier breaks, you snap back into your body.",
    color: "#b8a8e8", requiresTags: ["possession"],
    mods: [mod('ironTranceHp', 'flat', 45), gaugeMod('ironTranceHp', 'flat', 6, 'level')],
    perLevel: [mod('ironTranceHp', 'increased', 0.1)],
    minDropLevel: 8,
    weight: 8,
  },
  long_communion: {
    id: "long_communion", name: "Long Communion",
    description: "Sustains possession past its base duration via an escalating maximum Mana drain per second until Mana is depleted or you end the bond.",
    color: "#a890d8", requiresTags: ["possession"],
    mods: [mod('longCommunionDrainScale', 'flat', 1)],
    perLevel: [mod('longCommunionDrainScale', 'flat', -0.08)],
    minDropLevel: 8,
    weight: 8,
  },

  // --- Minion investment gems ----------------------------------------------------

  vicious_brood: {
    id: "vicious_brood", name: "Vicious Brood",
    description: "Minions from inscribed arts deal 15% more damage.",
    color: "#d078b0", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionDamage', 'more', 0.15)],
    perLevel: [mod('minionDamage', 'more', 0.01)],
    weight: 7,
  },

  hardy_brood: {
    id: "hardy_brood", name: "Hardy Brood",
    description: "Minions from inscribed arts have 25% more maximum life.",
    color: "#a0b8d0", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionLife', 'more', 0.25)],
    perLevel: [mod('minionLife', 'more', 0.015)],
    weight: 7,
  },

  // === THE THRONG LEVER GEMS (engine/throng.ts) ============================
  // Source GRAFTS gate on the registry-folded 'throng' capability word —
  // they add a ThrongSourceRow to the anchor (authored rows keep their
  // pocket indices; the one-clock laws arbitrate duplicates), so the
  // world-found flavor learns the battle-fed grammar by socket choice.
  // The find levers (throngPockets / throngYield) and the ply levers
  // (minionPlies / the calcified trade) are ordinary stats any passive or
  // affix could also grant — the gems are just their first grantors.
  patient_brood: {
    id: "patient_brood", name: "Patient Brood",
    description: "While below your minion limit, a claimable husk spawns near you every 7 seconds. Minions from inscribed arts have 10% increased maximum life.",
    color: "#a8c878", requiresTags: ["throng"],
    throngSource: {"kind":"trickle","everySec":7,"at":"near"},
    mods: [mod('minionLife', 'increased', 0.1)],
    perLevel: [mod('minionLife', 'increased', 0.025)],
    weight: 5,
  },
  hidden_reserves: {
    id: "hidden_reserves", name: "Hidden Reserves",
    presentation: {"counter":"husks"},
    description: "Hits dealt and taken by you and your minions fill a gauge that spawns 1–2 claimable husks beside you when full.",
    color: "#c8b060", requiresTags: ["throng"],
    throngSource: { kind: 'gauge', per: 'both', fill: 4, yield: [1, 2] },
    mods: [],
    perLevel: [mod('minionLife', 'increased', 0.025)],
    weight: 5,
  },
  teeming_warrens: {
    id: "teeming_warrens", name: "Teeming Warrens",
    description: "Inscribed throng arts spawn 5 additional husk pockets per zone (and seamlessly across revealed rooms), and all throng sources—including trickle and combat gauges—yield 25% increased minions.",
    color: "#b09868", requiresTags: ["throng"],
    mods: [mod('throngPockets', 'flat', 5), mod('throngYield', 'increased', 0.25)],
    perLevel: [mod('throngYield', 'increased', 0.04)],
    weight: 5,
  },
  // The ply levers ride the whole SUMMON family (a body with no plies
  // grows its first — the bake stands the fabric up), so hit-counted
  // armor is a build choice on any court, never a throng birthright.
  chitinous_brood: {
    id: "chitinous_brood", name: "Chitinous Brood",
    description: "Minions from inscribed arts gain +1 carapace layer, absorbing one additional hit before taking life damage.",
    color: "#98a878", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionPlies', 'flat', 1)],
    perLevel: [mod('minionPlies', 'flat', 0.5)],
    weight: 6,
  },
  calcified_vigor: {
    id: "calcified_vigor", name: "Calcified Vigor",
    description: "Minions from inscribed arts gain 25% increased maximum life, and every 50% increased minion life is converted into 1 carapace layer instead.",
    color: "#c0b8a0", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionLife', 'increased', 0.25), mod('minionLifePlyTrade', 'flat', 0.5)],
    perLevel: [mod('minionLife', 'increased', 0.05)],
    weight: 5,
  },
  // The trade's ADDITIVE sibling (minionLifePlyEcho): nothing renounced,
  // so the threshold sits deliberately above the trade's — scale one
  // avenue hard or two at once at the gentler rate; both gems compose
  // (each reads the same pre-trade baseline, one bake pass, loop-free).
  marrowbound_vigor: {
    id: "marrowbound_vigor", name: "Marrowbound Vigor",
    description: "When minions from inscribed arts take hit damage, they recuperate 35% of the Life lost over 4 seconds.",
    color: "#d0c0b0", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionRecoupPct', 'flat', 0.35)],
    perLevel: [mod('minionRecoupPct', 'flat', 0.04)],
    weight: 5,
  },

  meat_shield: {
    id: "meat_shield", name: "Living Bulwark",
    description: "Minions from inscribed arts take 30% less damage, deal 20% less damage, and stay close to defend you instead of pursuing distant enemies.",
    color: "#b08868", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionDamageTaken', 'more', -0.3), mod('minionDamage', 'more', -0.2), mod('minionGuard', 'flat', 1)],
    perLevel: [mod('minionDamageTaken', 'more', -0.02)],
    weight: 6,
  },

  bodyguard_doctrine: {
    id: "bodyguard_doctrine", name: "Bodyguard Doctrine",
    description: "Hits from inscribed minions have a 30% chance to Taunt enemies, and inscribed minions actively seek out and focus-target Taunted enemies.",
    color: "#b08868", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionApply_taunted', 'flat', 0.3), mod('minionFocusTaunted', 'flat', 1)],
    perLevel: [mod('minionApply_taunted', 'flat', 0.04)],
    weight: 5,
  },

  // --- The Keeper's hall (companion-bond gems — the Tamer's lane) -------------
  // These gate on 'companion' (the TAMED-BOND family), so they distinguish
  // the keeper's few named beasts from a summoner's swarms: bond sympathy
  // (what stirs you stirs the pack — engine/sympathy.ts), claim terms
  // (SupportDef.tameMod), and the kennel's size. None of them read swarm
  // counts or corpse economies — that's the necromancer's hall.

  alphas_bond: {
    id: "alphas_bond", name: "Alpha's Bond",
    description: "When inscribed onto a companion art, flasks and picked-up orbs also apply to your bonded companions at 40% effectiveness.",
    color: "#a8c87a", requiresTags: ["companion"],
    mods: [mod('sympathy_bond_flask', 'flat', 0.4), mod('sympathy_bond_orb', 'flat', 0.4)],
    perLevel: [mod('sympathy_bond_flask', 'flat', 0.05), mod('sympathy_bond_orb', 'flat', 0.05)],
    minDropLevel: 6,
    weight: 5,
  },

  pack_instinct: {
    id: 'pack_instinct', name: 'Pack Instinct',
    description: "When inscribed onto a companion art, charges you gain are also granted to your bonded companions, up to their maximum charge limits.",
    color: '#c8a06a', requiresTags: ['companion'],
    mods: [mod('sympathy_pack_charges', 'flat', 1)],
    maxLevel: 1, // a toggle: charge echoes copy counts verbatim, potency gates
    weight: 5, minDropLevel: 8,
  },

  reciprocal_bond: {
    id: "reciprocal_bond", name: "Reciprocal Bond",
    description: "When inscribed onto a companion art, healing a bonded companion also heals you for 30% of the amount restored.",
    color: "#7ec88a", requiresTags: ["companion"],
    mods: [mod('sympathy_feral_reciprocity', 'flat', 0.75)],
    perLevel: [mod('sympathy_feral_reciprocity', 'flat', 0.1)],
    minDropLevel: 8,
    weight: 5,
  },

  gentling_hand: {
    id: "gentling_hand", name: "Gentling Hand",
    description: "Inscribed taming arts gain +15% guaranteed taming threshold, +20% wild taming chance, and can tame rare beasts; revived bonded companions regenerate 6% of their maximum life per second for 6 seconds.",
    color: "#d8c088", requiresTags: ["companion"],
    tameMod: {"sureBelowAdd":0.15,"wildChanceAdd":0.2,"allowRares":true},
    mods: [mod('companionReviveRegenPct', 'flat', 0.06)],
    perLevel: [mod('companionReviveRegenPct', 'flat', 0.01)],
    minDropLevel: 10,
    weight: 4,
  },

  beast_master: {
    id: "beast_master", name: "Beast Master",
    description: "Inscribed companion arts can bond 1 additional beast, but all bonded beasts deal 20% less damage.",
    color: "#b08868", requiresTags: ["companion"],
    tameMod: {"slotsAdd":1},
    mods: [mod('minionDamage', 'more', -0.2)],
    maxLevel: 1,
    minDropLevel: 14,
    weight: 3,
  },

  // --- Tether gems ---------------------------------------------------------------
  // A tether is a LIVE LINE between two anchors (see TetherSpec): spawned
  // object ↔ caster, object ↔ sibling objects, or caster ↔ resolved target.
  // The band is a transient field — hostiles crossing it take typed damage
  // over time WITHOUT any status being applied (a bleed that exists only
  // while they touch the wire), and allied bands heal what stands in them.
  // Beam damage is scaled by your damage stat and runs the CONVERSION schema.

  tripwire: {
    id: "tripwire", name: "Tripwire",
    description: "Deployed traps, mines, and totems from inscribed arts tether a razor wire back to you, dealing character-level-scaling Physical damage over time to enemies touching the line.",
    color: "#c8b8a0", requiresTags: ["trap","mine","totem"],
    grantsTags: ["tether"],
    tether: { visual: 'tripwire', link: 'caster', dps: 5, dpsPerLevel: 0.75, damageType: 'physical', width: 8 },
    mods: [],
    perLevel: [mod('tetherDamage', 'increased', 0.04)],
    weight: 6,
  },

  tripwire_web: {
    id: "tripwire_web", name: "Tripwire Web",
    description: "Deployed traps, mines, and totems from inscribed arts tether razor wires to nearby devices of the same art, dealing character-level-scaling Physical damage over time to enemies touching a line.",
    color: "#b0a890", requiresTags: ["trap","mine","totem"],
    grantsTags: ["tether"],
    tether: { visual: 'tripwire_web', link: 'network', dps: 5, dpsPerLevel: 0.75, damageType: 'physical', width: 8, radius: 270 },
    mods: [],
    perLevel: [mod('tetherDamage', 'increased', 0.04)],
    weight: 5,
  },

  transient_inferno: {
    id: "transient_inferno", name: "Transient Inferno",
    description: "Deployed objects from inscribed arts link a beam of fire back to you, dealing character-level-scaling Fire damage over time to enemies in the line.",
    color: "#ff8a3a", requiresTags: ["totem","aura"], requiresMechanisms: ["spawnedObject"],
    grantsTags: ["tether"],
    tether: { visual: 'transient_inferno', link: 'caster', dps: 6, dpsPerLevel: 0.9, damageType: 'fire', width: 14 },
    mods: [],
    perLevel: [mod('tetherDamage', 'increased', 0.04)],
    weight: 5,
  },

  lifeline: {
    id: "lifeline", name: "Lifeline",
    description: "Inscribed targeted arts link you to the target for 8 seconds with a healing tether that restores character-level-scaling Life over time to you, the target, and any allies touching the line.",
    color: "#7ec88a", requiresTags: ["targeted"],
    grantsTags: ["tether"],
    tether: { visual: 'lifeline', link: 'target', affects: 'allies', healPerSec: 5, healPerLevel: 0.85, width: 16, duration: 8, color: '#7ec88a' },
    mods: [],
    perLevel: [mod('healPower', 'increased', 0.03)],
    weight: 5,
  },

  witchfire_leash: {
    id: "witchfire_leash", name: "Witchfire Leash",
    description: "Inscribed targeted arts link you to the target for 8 seconds with a witchfire tether dealing character-level-scaling Chaos damage over time, and 40% more tether damage against Cursed enemies.",
    color: "#9a5ad0", requiresTags: ["targeted"],
    grantsTags: ["tether"],
    tether: { visual: 'witchfire_leash', link: 'target', affects: 'enemies', dps: 4.2, dpsPerLevel: 0.65, damageType: 'chaos', width: 12, duration: 8 },
    mods: [mod('witchfireVsCursedMore', 'flat', 0.4)],
    perLevel: [mod('tetherDamage', 'increased', 0.04)],
    weight: 5,
  },

  taut_wire: {
    id: "taut_wire", name: "Taut Wire",
    description: "Tethers from inscribed arts deal 18% more damage.",
    color: "#d8c8b0", requiresTags: ["tether"],
    mods: [mod('tetherDamage', 'more', 0.18)],
    perLevel: [mod('tetherDamage', 'more', 0.015)],
    weight: 5,
  },

  charged_span: {
    id: "charged_span", name: "Charged Span",
    description: "Objects placed by inscribed movement arts tether a lightning arc between each other dealing character-level-scaling Lightning damage over time, ramping by 30% more per 0.5 seconds of continuous enemy contact (up to 120% more).",
    color: "#d8e84a", requiresTags: ["movement"], requiresMechanisms: ["spawnedObject"],
    grantsTags: ["tether"],
    tether: { visual: 'charged_span', link: 'network', dps: 3.8, dpsPerLevel: 0.55, damageType: 'lightning', width: 10, radius: 560 },
    mods: [mod('chargedSpanRamp', 'flat', 0.3)],
    perLevel: [mod('tetherDamage', 'increased', 0.04)],
    weight: 4,
  },

  // --- Channel-stance gems ---------------------------------------------------------

  walking_meditation: {
    id: "walking_meditation", name: "Walking Meditation",
    description: "Allows you to move at 25% of normal movement speed while channeling inscribed arts, even if the art normally roots you.",
    color: "#a8d8c8", requiresTags: ["channel"], excludeTags: ["guard"],
    mods: [mod('channelMobility', 'flat', 0.25)],
    perLevel: [mod('channelMobility', 'flat', 0.05)],
    weight: 6,
  },

  weathervane: {
    id: "weathervane", name: "Weathervane",
    description: "Grants 50% increased turn rate while channeling inscribed arts.",
    color: "#c8d8e8", requiresTags: ["channel"], excludeTags: ["guard"], requiresMechanisms: ["turnLimited"],
    mods: [mod('channelTurnRate', 'increased', 0.5)],
    perLevel: [mod('channelTurnRate', 'increased', 0.08)],
    weight: 6,
  },

  turbulence: {
    id: "turbulence", name: "Turbulence",
    description: "Inscribed arts gain +25 knockback and knock enemies back in random directions instead of straight away.",
    color: "#b8d8c8", requiresMechanisms: ["strikes"],
    mods: [mod('knockBuffet', 'flat', 1), mod('knockback', 'flat', 25)],
    perLevel: [mod('knockback', 'flat', 6)],
    weight: 5,
  },

  // --- Aim-transform + stance gems ---------------------------------------------------
  // AimSpec grafts (see engine/skills): a support can hand ANY melee skill a
  // played figure or bend a random-sector flurry. The sector stat (randomArc)
  // and cast mobility (castMobility) are ordinary stats — passives welcome.

  alternating_strikes: {
    id: "alternating_strikes", name: "Alternating Strikes",
    description: "Inscribed melee arts swing in a two-step sequence: one strike 52 degrees to one flank, followed 0.2 seconds later by an answering strike 52 degrees to the opposite flank. Inscribed arts deal 35% less damage.",
    color: "#88c0d8", requiresTags: ["melee"], requiresMechanisms: ["aimable","exclusive:aim"],
    aim: {"sequence":{"steps":[-52,52],"pause":0.2}},
    mods: [mod('damage', 'more', -0.35)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  wild_abandon: {
    id: "wild_abandon", name: "Wild Abandon",
    description: "Inscribed melee arts strike at random angles across a 150-degree sector, gaining 25% increased random-strike arc and 22% more attack speed.",
    color: "#78c0e8", requiresTags: ["melee"], requiresMechanisms: ["aimable","exclusive:aim"],
    aim: { random: { spreadDeg: 150 } },
    mods: [mod('randomArc', 'increased', 0.25), mod('attackSpeed', 'more', 0.22)],
    perLevel: [mod('attackSpeed', 'increased', 0.015)],
    weight: 5,
  },

  measured_blade: {
    id: "measured_blade", name: "Measured Blade",
    description: "Inscribed melee arts have 60% less random-strike arc and 40% less swing arc, and deal 22% more damage.",
    color: "#a8c8d8", requiresTags: ["melee"],
    mods: [mod('randomArc', 'more', -0.6), mod('swingArc', 'more', -0.4), mod('damage', 'more', 0.22)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  fleetfoot: {
    id: "fleetfoot", name: "Fleetfoot Casting",
    description: "Allows you to move at 25% of normal movement speed while casting inscribed arts, stacking with any movement speed while casting the art already grants.",
    color: "#b8e0c8", requiresMechanisms: ["castTime"],
    mods: [mod('castMobility', 'flat', 0.25)],
    perLevel: [mod('castMobility', 'flat', 0.05)],
    weight: 6,
  },

  // --- Ground-cascade gems -----------------------------------------------------------
  // GroundCascadeSpec grafts (see engine/skills): displaced REPEATS of a
  // ground placement. They compose with temporal repeats — a Crescendo'd,
  // Cascaded Storm Call cascades per echo — priced by the per-step damage
  // falloff plus each gem's baked tradeoff.

  spell_cascade: {
    id: "spell_cascade", name: "Stepped Ruin",
    description: "Inscribed area arts repeat twice along your aim line, once in front of and once behind the target point, with each repeat dealing 65% of the previous hit's damage. Inscribed arts have 25% less area of effect and deal 10% less damage.",
    color: "#a8a0e0", requiresTags: ["aoe"],
    cascade: { count: 2, dir: 'axis', dmgStep: 0.65 },
    mods: [mod('aoeRadius', 'more', -0.25), mod('damage', 'more', -0.1)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  scattered_cascade: {
    id: "scattered_cascade", name: "Scattered Cascade",
    description: "Inscribed area arts repeat twice at random locations around the target point, with each repeat dealing 70% of the previous hit's damage. Inscribed arts deal 20% less damage.",
    color: "#b8a0d0", requiresTags: ["aoe"],
    cascade: { count: 2, dir: 'random', dmgStep: 0.7 },
    mods: [mod('damage', 'more', -0.2)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  seismic_march: {
    id: "seismic_march", name: "Seismic March",
    description: "Ground impacts from inscribed arts project 3 additional shockwaves forward at 0.14-second intervals, each 10% smaller and dealing 65% of the previous shockwave's damage. Inscribed arts deal 25% less damage.",
    color: "#c0a878", requiresTags: ["aoe"],
    cascade: { count: 3, dir: 'forward', scaleStep: 0.9, dmgStep: 0.65, interval: 0.14 },
    mods: [mod('damage', 'more', -0.25)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  resounding_echo: {
    id: "resounding_echo", name: "Resounding Echo",
    description: "Inscribed arts repeat once, with the repeat having 20% larger area of effect and dealing 20% more damage. Inscribed arts deal 40% less base damage.",
    color: "#d8c0a0", requiresTags: ["aoe"],
    mods: [mod('repeatCount', 'flat', 1), mod('repeatScale', 'flat', 0.2), mod('damage', 'more', -0.4)],
    perLevel: [mod('repeatScale', 'flat', 0.02)],
    weight: 5,
  },

  // --- Firing-style gems -----------------------------------------------------------
  // fire 'fan' | 'salvo' | 'volley' is a projectile PRIMITIVE (see the
  // delivery schema); these gems convert between the styles, and the
  // spreadAngle / volleySpacing stats are the geometry levers.

  rattling_salvo: {
    id: "rattling_salvo", name: "Rattling Salvo",
    description: "Inscribed arts fire +1 projectile and loose their projectiles sequentially in an aim-tracked salvo, dealing 22% less damage per projectile.",
    color: "#c8a868", requiresTags: ["projectile"],
    mods: [mod('fireSalvo', 'flat', 1), mod('projectileCount', 'flat', 1), mod('damage', 'more', -0.22)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  firing_line: {
    id: "firing_line", name: "Firing Line",
    description: "Inscribed arts fire +1 projectile in a parallel rank instead of a fan, and deal 18% less damage.",
    color: "#a8b088", requiresTags: ["projectile"],
    mods: [mod('fireVolley', 'flat', 1), mod('projectileCount', 'flat', 1), mod('damage', 'more', -0.18)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  close_order: {
    id: "close_order", name: "Close Order",
    description: "Parallel projectile ranks from inscribed arts form 40% tighter together.",
    color: "#98a878", requiresTags: ["projectile"],
    mods: [mod('volleySpacing', 'more', -0.4)],
    perLevel: [mod('volleySpacing', 'more', -0.05)],
    weight: 5,
  },

  choked_spread: {
    id: "choked_spread", name: "Choked Spread",
    description: "Inscribed projectile arts have 50% narrower projectile spread.",
    color: "#b0a890", requiresTags: ["projectile"],
    mods: [mod('spreadAngle', 'more', -0.5)],
    perLevel: [mod('spreadAngle', 'more', -0.05)],
    weight: 6,
  },

  cutthroat: {
    id: "cutthroat", name: "Cutthroat",
    description: "Hits from inscribed arts deal 15% more damage while unseen, and slaying an enemy (25% chance) or striking a rare or unique enemy (10% chance, 6s cooldown) grants Stealth for 2.5 seconds.",
    color: "#5a6a88",
    grantsTags: ["duration"],
    mods: [mod('ambushBonus', 'flat', 0.15), mod('cutthroatStealth', 'flat', 0.25)],
    perLevel: [mod('ambushBonus', 'flat', 0.01), mod('cutthroatStealth', 'flat', 0.02)],
    weight: 5,
  },

  // --- Cursor-space gems -----------------------------------------------------------

  displaced_conjuring: {
    id: "displaced_conjuring", name: "Displaced Conjuring",
    description: "Projectiles from inscribed arts originate at your target location instead of your position, then fly outward along your aim direction.",
    color: "#c8b0e8", requiresTags: ["projectile"],
    mods: [mod('castAtCursor', 'flat', 1)],
    maxLevel: 1,
    weight: 5,
  },

  puppet_strings: {
    id: "puppet_strings", name: "Puppet Strings",
    description: "Projectiles from inscribed arts curve toward your cursor while in flight.",
    color: "#d0a8e0", requiresTags: ["projectile"],
    mods: [mod('guidePower', 'flat', 2.5)],
    perLevel: [mod('guidePower', 'flat', 0.5)],
    weight: 5,
  },

  detonating_passage: {
    id: "detonating_passage", name: "Detonating Passage",
    description: "Projectiles from inscribed arts trigger explosions every 64u along their flight path, each dealing 16% of the art's damage. Inscribed arts cost 15% more mana.",
    color: "#f0b060", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints","exclusive:trail"],
    grantsTags: ["aoe"],
    trail: { every: 64, blast: { radius: 38, damageScale: 0.16 } },
    mods: [mod('manaCost', 'more', 0.15)],
    perLevel: [mod('damage', 'more', 0.015)],
    weight: 5,
  },

  scorched_wake: {
    id: "scorched_wake", name: "Scorched Wake",
    description: "Projectiles from inscribed arts leave patches of burning ground along their flight path for 2.2 seconds, dealing 12% of the art's damage every 0.45 seconds. Inscribed arts cost 15% more mana.",
    color: "#e88a4a", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints","exclusive:trail"],
    grantsTags: ["aoe", "duration"],
    trail: { every: 72, zone: { radius: 28, duration: 2.2, tickInterval: 0.45, damageScale: 0.12 } },
    mods: [mod('manaCost', 'more', 0.15)],
    perLevel: [mod('effectDuration', 'increased', 0.02)],
    weight: 5,
  },

  sloughing_wake: {
    id: "sloughing_wake", name: "Sloughing Wake",
    description: "Projectiles from inscribed arts shed shrinking ground patches every 64u that deal 12% of the art's damage every 0.45s over 2.5 seconds (lasting longer on slow flights), and cost 15% more mana.",
    color: "#9ab84a", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints","exclusive:trail"],
    grantsTags: ["aoe", "duration"],
    trail: { every: 64, zone: { radius: 30, duration: 2.5, tickInterval: 0.45, damageScale: 0.12, sizeOver: { from: 1, to: 0, curve: 'quadIn' }, durationBySpeed: { ref: 240, exp: -0.6, min: 0.5, max: 2.2 } } },
    mods: [mod('manaCost', 'more', 0.15)],
    perLevel: [mod('effectDuration', 'increased', 0.02)],
    weight: 5,
  },

  // --- Fuse gems: resolutions in arrears (FuseSpec) --------------------------
  time_fuse: {
    id: "time_fuse", name: "Time Fuse",
    description: "Damage, ailments, and on-hit effects from inscribed arts are delayed by 2 seconds, then resolve all at once for 22% more damage based on your stats when the fuse expires. Cannot inscribe channeled, guard, or aura arts.",
    color: "#d8a06a", excludeTags: ["channel","guard","aura"],
    fuse: {"delay":2,"tell":"the fuse hisses…"},
    mods: [mod('damage', 'more', 0.22)],
    perLevel: [mod('fusePower', 'increased', 0.015)],
    minDropLevel: 8,
    weight: 5,
  },
  slow_match: {
    id: "slow_match", name: "Slow Match",
    description: "Delayed fuse effects on inscribed arts have 40% longer fuse duration and 24% increased fuse damage.",
    color: "#b08a5a", requiresMechanisms: ["fuse"],
    mods: [mod('fuseDelay', 'increased', 0.4), mod('fusePower', 'increased', 0.24)],
    perLevel: [mod('fusePower', 'increased', 0.02)],
    minDropLevel: 8,
    weight: 4,
  },

  grafted_carapace: {
    id: "grafted_carapace", name: "Grafted Carapace",
    presentation: {"counter":"carapace"},
    description: "While guarding with an inscribed art, a rear carapace shields a 200-degree arc behind you with character-level-scaling capacity scaled by guard strength, reforming 4 seconds after breaking.",
    color: "#a8c890", requiresTags: ["guard"],
    shellGraft: { side: 'rear', arcDeg: 200, max: 35, perLevel: 4, regenDelay: 4 },
    mods: [],
    perLevel: [mod('guardStrength', 'increased', 0.03)],
    weight: 4,
  },

  // --- Ailment-stack + form gems ---------------------------------------------------

  suppuration: {
    id: "suppuration", name: "Suppuration",
    description: "Stacking ailments inflicted by inscribed arts gain +2 maximum stacks.",
    color: "#9ac86a", requiresMechanisms: ["status:stacking"],
    mods: [mod('ailmentStacks', 'flat', 2)],
    perLevel: [mod('ailmentStacks', 'flat', 0.5)],
    weight: 6,
  },

  heavy_caliber: {
    id: "heavy_caliber", name: "Heavy Caliber",
    description: "Inscribed projectile arts add +0.20s to base cast time to pack dense ammunition, gaining 25% more projectile size and +40 knockback at 15% less projectile speed.",
    color: "#a8988a", requiresTags: ["projectile"],
    mods: [mod('addedCastTime', 'flat', 0.2), mod('projectileSize', 'more', 0.25), mod('knockback', 'flat', 40), mod('projectileSpeed', 'more', -0.15)],
    perLevel: [mod('knockback', 'flat', 5)],
    weight: 7,
  },

  // --- Ailment-chance gems -------------------------------------------------------
  // Each grants ONE apply_<status> stat (the generated per-status chance
  // family — passives and future affixes use the same stats). ELEMENT-
  // AGNOSTIC: the ailment derives from the HIT's damage (its hitMagnitude),
  // floored by the status's caster-less baseline — Chance to Ignite on a
  // physical Cleave burns off the physical hit. statusChance (Ailment
  // Chance) adds to these rolls; statusMagnitude (Potency) cranks the dps.

  ignite_chance: {
    id: "ignite_chance", name: "Kindling Touch",
    description: "Hits from inscribed arts have a 20% chance to Ignite enemies, scaling with the hit's damage regardless of damage type.",
    color: "#ff7a2a", requiresMechanisms: ["strikes"],
    mods: [mod('apply_burn', 'flat', 0.2)],
    perLevel: [mod('apply_burn', 'flat', 0.02)],
    weight: 7,
  },

  bleed_chance: {
    id: "bleed_chance", name: "Ragged Edge",
    description: "Hits from inscribed arts have a 20% chance to inflict Bleed, scaling with the hit's damage.",
    color: "#b03030", requiresMechanisms: ["strikes"],
    mods: [mod('apply_bleed', 'flat', 0.2)],
    perLevel: [mod('apply_bleed', 'flat', 0.02)],
    weight: 7,
  },

  poison_chance: {
    id: "poison_chance", name: "Bitter Venom",
    description: "Hits from inscribed arts have a 20% chance to inflict Poison, scaling with the hit's damage.",
    color: "#7ec850", requiresMechanisms: ["strikes"],
    mods: [mod('apply_poison', 'flat', 0.2)],
    perLevel: [mod('apply_poison', 'flat', 0.02)],
    weight: 7,
  },

  chill_chance: {
    id: "chill_chance", name: "Numbing Frost",
    description: "Hits from inscribed arts have a 22% chance to Chill enemies.",
    color: "#7ad4ff", requiresMechanisms: ["strikes"],
    mods: [mod('apply_chill', 'flat', 0.22)],
    perLevel: [mod('apply_chill', 'flat', 0.02)],
    weight: 7,
  },

  shock_chance: {
    id: "shock_chance", name: "Live Current",
    description: "Hits from inscribed arts have a 18% chance to Shock enemies, increasing the damage they take.",
    color: "#ffe14a", requiresMechanisms: ["strikes"],
    mods: [mod('apply_shock', 'flat', 0.18)],
    perLevel: [mod('apply_shock', 'flat', 0.02)],
    weight: 6,
  },

  stun_chance: {
    id: "stun_chance", name: "Leadened Weight",
    description: "Hits from inscribed arts have a 12% chance to Stun enemies (3.5-second per-target stun cooldown).",
    color: "#cccccc", requiresMechanisms: ["strikes"],
    mods: [mod('apply_stun', 'flat', 0.12), mod('stunTargetIcd', 'flat', 3.5)],
    perLevel: [mod('apply_stun', 'flat', 0.015)],
    weight: 5,
  },

  freeze_chance: {
    id: "freeze_chance", name: "Snap Rime",
    description: "Hits from inscribed arts have a 6% chance to Freeze enemies directly without requiring Chill stacks.",
    color: "#d8f4ff", requiresMechanisms: ["strikes"],
    mods: [mod('apply_frozen', 'flat', 0.06)],
    perLevel: [mod('apply_frozen', 'flat', 0.01)],
    weight: 4,
  },

  provocation: {
    id: "provocation", name: "Provocation",
    description: "Hits from inscribed arts have a 35% chance to Taunt enemies, and deal 30% more damage against Taunted enemies' secondary defense bars (Energy Shield, Ward, Guard, Carapace, Poise, Endurance, and Insight).",
    color: "#e0763a", requiresMechanisms: ["strikes"],
    mods: [mod('apply_taunted', 'flat', 0.35), mod('provocationShieldMore', 'flat', 0.3)],
    perLevel: [mod('apply_taunted', 'flat', 0.04), mod('provocationShieldMore', 'flat', 0.03)],
    weight: 5,
  },

  // THE HARROWING pair (the Gloamwood country's fear-craft, unlocked by
  // walking the manor — the manor_entered pool). Fear is the CC that
  // REPOSITIONS: build stacks, break nerve, fight the rout.
  unnerving: {
    id: "unnerving", name: "Unnerving",
    description: "Hits from inscribed arts have a 20% chance to inflict Harrowing, and deal 4% more damage per Harrowing stack on the target.",
    color: "#b8a4d8", requiresMechanisms: ["strikes"],
    mods: [mod('apply_harrowing', 'flat', 0.2), mod('damageVs_harrowing', 'flat', 0.04)],
    perLevel: [mod('apply_harrowing', 'flat', 0.02)],
    weight: 5,
  },

  haunted_service: {
    id: "haunted_service", name: "Haunted Service",
    description: "Minions from inscribed arts deal 7% more damage and have an 18% chance to inflict Harrowing on hit.",
    color: "#9a86c8", requiresMechanisms: ["minionOrSpawned"],
    mods: [mod('minionApply_harrowing', 'flat', 0.18), mod('minionDamage', 'more', 0.07)],
    perLevel: [mod('minionApply_harrowing', 'flat', 0.02)],
    weight: 5,
  },

  potency: {
    id: "potency", name: "Potency",
    description: "Ailments inflicted by inscribed arts have 15% more magnitude.",
    color: "#c88ad0", requiresMechanisms: ["status:power"],
    mods: [mod('statusMagnitude', 'more', 0.15)],
    perLevel: [mod('statusMagnitude', 'more', 0.01)],
    weight: 6,
  },

  conflagrant: {
    id: "conflagrant", name: "Conflagrant",
    description: "Fire ailments inflicted by inscribed arts have 20% more magnitude, but 15% shorter duration.",
    color: "#ff6a3a", requiresTags: ["fire"], requiresMechanisms: ["status:power"],
    mods: [mod('statusMagnitude', 'more', 0.2, ['fire']), mod('effectDuration', 'more', -0.15, ['fire'])],
    perLevel: [mod('statusMagnitude', 'more', 0.01, ['fire'])],
    weight: 5,
  },

  // --- Damage conversion -------------------------------------------------------

  flameforged: {
    id: "flameforged", name: "Flameforged",
    description: "Converts 50% of inscribed arts' Physical damage to Fire damage.",
    color: "#e87838", requiresTags: ["physical"], requiresMechanisms: ["strikes"],
    grantsTags: ["fire"],
    mods: [mod('convert_physical_fire', 'flat', 0.5)],
    perLevel: [mod('convert_physical_fire', 'flat', 0.125)],
    weight: 7,
  },

  // --- Repeats & salvos ----------------------------------------------------------

  // THE SUPPORT BASE conversion (her Multistrike ruling, 2026-08-28): the
  // gem's IDENTITY (the re-aim, the lock, the 25% damage price) stays
  // fixed on the def; the STRIKES and the further speed OFFSET are cut
  // per copy. THE IDENTITY LAW: the canonical cut (rows[0] per axis) is
  // EXACTLY the legacy gem — two strikes, no speed price — so every
  // existing copy, worn graft and census probe folds byte-identical
  // (absent == identical), and only FRESH drops roll the spread. The
  // premier cut (THREE strikes, unpriced) is the chase; the floor (one
  // strike, leaden) keeps a drop from ever being "complete" by default.
  multistrike: {
    id: "multistrike", name: "Rapid Reprise",
    description: "Inscribed melee arts repeat along your initial strike heading with ±10° flurry scatter instead of auto-retargeting, locking you in place until the sequence finishes. Inscribed arts deal 35% less damage.",
    color: "#e09858", requiresTags: ["melee"], excludeTags: ["channel"],
    rollBase: {"axes":[{"id":"strikes","rows":[{"id":"two","weight":3,"line":"two extra strikes","mods":[{"stat":"repeatCount","kind":"flat","value":2}]},{"id":"one","weight":3,"line":"one extra strike","mods":[{"stat":"repeatCount","kind":"flat","value":1}]},{"id":"three","weight":1,"line":"three extra strikes","mods":[{"stat":"repeatCount","kind":"flat","value":3}]}]},{"id":"tempo","rows":[{"id":"clean","weight":2,"line":"the flurry asks no further price","mods":[]},{"id":"light","weight":3,"line":"8% less attack speed","mods":[{"stat":"attackSpeed","kind":"more","value":-0.08}]},{"id":"heavy","weight":3,"line":"14% less attack speed","mods":[{"stat":"attackSpeed","kind":"more","value":-0.14}]},{"id":"leaden","weight":2,"line":"20% less attack speed","mods":[{"stat":"attackSpeed","kind":"more","value":-0.2}]}]}]},
    mods: [mod('repeatScatterDeg', 'flat', 10), mod('repeatLock', 'override', 1), mod('damage', 'more', -0.35)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 7,
  },

  spell_echo: {
    id: "spell_echo", name: "Twin Incantation",
    description: "Inscribed spells repeat once per cast, locking you in place during the echo, and deal 25% less damage.",
    color: "#8a9ae8", requiresTags: ["spell"], excludeTags: ["channel","summon","aura","movement","totem","mine","trap"],
    mods: [mod('repeatCount', 'flat', 1), mod('repeatLock', 'override', 1), mod('damage', 'more', -0.25)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 7,
  },

  cascade: {
    id: "cascade", name: "Cascade",
    description: "Inscribed arts trigger their effect one additional time after a brief delay and deal 32% less damage.",
    color: "#78b8d8", requiresTags: ["aoe"], excludeTags: ["channel"],
    mods: [mod('repeatCount', 'flat', 1), mod('damage', 'more', -0.32)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 7,
  },

  crescendo: {
    id: "crescendo", name: "Crescendo",
    description: "Inscribed arts repeat twice, with each repetition having 20% larger area of effect and dealing 20% more damage than the previous one. Inscribed arts deal 48% less base damage.",
    color: "#d888c8", requiresTags: ["aoe"], excludeTags: ["channel"],
    mods: [mod('repeatCount', 'flat', 2), mod('repeatScale', 'flat', 0.2), mod('damage', 'more', -0.48)],
    perLevel: [mod('repeatScale', 'flat', 0.02)],
    weight: 6,
  },

  unleash: {
    id: "unleash", name: "Gathered Seals",
    presentation: {"counter":"runes"},
    description: "Inscribed arts gain 1 Seal every 1.4 seconds while not casting, up to 2 Seals. Casting consumes all Seals to re-cast the art once per Seal in rapid succession, and deals 30% less damage.",
    color: "#b8d858", excludeTags: ["channel","guard","movement","summon","aura","totem","trap","mine","flask"], requiresMechanisms: ["unleashable"],
    mods: [mod('unleashMax', 'flat', 2), mod('damage', 'more', -0.3)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 6,
  },

  // --- Melee impact ----------------------------------------------------------------

  reverberation: {
    id: "reverberation", name: "Reverberation",
    description: "Melee strikes from inscribed arts chain outward to hit 1 additional nearby enemy beyond the swing arc and deal 10% less damage.",
    color: "#c8a878", requiresTags: ["melee"], requiresMechanisms: ["meleeSwing"],
    mods: [mod('meleeReverb', 'flat', 1), mod('damage', 'more', -0.1)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 8,
  },

  splash: {
    id: "splash", name: "Splintering Impact",
    description: "Hits from inscribed arts splash 50% of their damage to enemies near the target. Inscribed arts deal 10% less damage.",
    color: "#a8c8d8", requiresTags: ["melee","projectile"],
    grantsTags: ["aoe"],
    mods: [mod('splashRadius', 'flat', 42), mod('damage', 'more', -0.1)],
    perLevel: [mod('splashRadius', 'flat', 4)],
    weight: 8,
  },

  // --- DoT & curse ecosystem -------------------------------------------------

  virulence: {
    id: "virulence", name: "Virulence",
    description: "When an enemy dies while afflicted by damage over time from an inscribed art, that damage-over-time effect spreads to nearby enemies. Effects from inscribed arts have 15% less duration.",
    color: "#78c878", requiresMechanisms: ["affliction"],
    mods: [mod('dotPropagates', 'override', 1), mod('effectDuration', 'more', -0.15)],
    perLevel: [mod('effectDuration', 'increased', 0.02)],
    weight: 7,
  },

  hex_blast: {
    id: "hex_blast", name: "Profane Detonation",
    description: "Cursed areas created by inscribed arts detonate after 0.9 seconds, dealing character-level-scaling flat Chaos area damage. Inscribed arts cost 20% more mana.",
    color: "#b06bd4", requiresTags: ["curse"],
    mods: [mod('hexBlast', 'flat', 9), gaugeMod('hexBlast', 'flat', 1.4, 'level'), mod('manaCost', 'more', 0.2)],
    perLevel: [mod('hexBlast', 'flat', 2.5)],
    weight: 7,
  },

  no_mans_land: {
    id: "no_mans_land", name: "No Man's Land",
    description: "Inscribed area arts deal 10% less initial hit damage and leave a lingering ground field for 2 seconds that deals 12% of the art's damage every 0.5 seconds.",
    color: "#a88858", requiresTags: ["aoe"],
    grantsTags: ["duration"],
    mods: [mod('lingerField', 'flat', 2), mod('lingerFieldScale', 'more', -0.7), mod('damage', 'more', -0.1)],
    perLevel: [mod('lingerField', 'flat', 0.25)],
    weight: 7,
  },

  // --- The Scentcraft gems (the Garden's pheromone-craft; pooled behind
  // 'nest_entered' — the formicary unlocks the discipline) -------------------
  heavy_musk: {
    id: "heavy_musk", name: "Heavy Musk",
    description: "Inscribed arts gain 40% increased effect duration, have 20% less attack and cast speed, and cost 25% more mana.",
    color: "#c8a86a", requiresTags: ['duration', 'curse', 'buff', 'aoe'],
    mods: [mod('effectDuration', 'increased', 0.4), mod('attackSpeed', 'more', -0.2), mod('castSpeed', 'more', -0.2), mod('manaCost', 'more', 0.25)],
    perLevel: [mod('effectDuration', 'increased', 0.03)],
    weight: 6,
  },
  candied_scent: {
    id: "candied_scent", name: "Candied Scent",
    description: "Hits from inscribed arts have a 30% chance to inflict Scent-Drawn for 5 seconds, periodically luring afflicted enemies to walk voluntarily toward you.",
    color: "#e8cf7a", requiresTags: ['attack', 'spell'], requiresMechanisms: ["strikes"],
    mods: [mod('apply_scent_drawn', 'flat', 0.3)],
    perLevel: [mod('apply_scent_drawn', 'flat', 0.03)],
    weight: 5,
  },
  startling_reek: {
    id: "startling_reek", name: "Startling Reek",
    description: "Hits from inscribed arts have a 20% chance to inflict Bolted, causing enemies to flee, and deal 5% less damage.",
    color: "#d8b84a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_bolted', 'flat', 0.2), mod('damage', 'more', -0.05)],
    perLevel: [mod('apply_bolted', 'flat', 0.02)],
    weight: 5,
  },

  malfeasance: {
    id: "malfeasance", name: "Malfeasance",
    description: "Curses applied by inscribed arts rupture when they expire, dealing 125% of the curse's base damage around the target.",
    color: "#9858a8", requiresTags: ["curse"], requiresMechanisms: ["statusCurse"],
    mods: [mod('curseRupture', 'flat', 1.25)],
    perLevel: [mod('curseRupture', 'flat', 0.1)],
    weight: 7,
  },

  malpractice: {
    id: "malpractice", name: "Malpractice",
    description: "Damage-over-time effects from inscribed arts rupture when they expire, dealing 25% of their total damage at once.",
    color: "#a85878", requiresMechanisms: ["affliction"],
    mods: [mod('dotRupture', 'flat', 0.25)],
    perLevel: [mod('dotRupture', 'flat', 0.025)],
    weight: 7,
  },

  hedonism: {
    id: "hedonism", name: "Hedonism",
    description: "Enemies cursed by inscribed arts gain 25% more attack and cast speed, allies in the area have a 50% chance to also gain Hedonism, and Hedonism-afflicted creatures striking one another deal 25% more mutual damage.",
    color: "#e878a8", requiresTags: ["curse"],
    mods: [mod('hedonism', 'override', 1), mod('hedonismMutualMore', 'flat', 0.25)],
    perLevel: [mod('hedonismMutualMore', 'flat', 0.02)],
    weight: 6,
  },

  // --- Projectile impact behaviors ---------------------------------------------

  forking: {
    id: "forking", name: "Cloven Flight",
    description: "Projectiles from inscribed arts split into 2 projectiles on impact while preserving their flight pattern, and deal 15% less damage.",
    color: "#a0c8a0", requiresTags: ["projectile"],
    mods: [mod('forkCount', 'flat', 1), mod('damage', 'more', -0.15)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 8,
  },

  returning: {
    id: "returning", name: "Ebbing Flight",
    description: "Projectiles from inscribed arts return to their origin at the end of their flight, hitting enemies along the return path, and deal 22% less damage.",
    color: "#88b8d8", requiresTags: ["projectile"], requiresMechanisms: ["exclusive:projReturn"],
    mods: [mod('projReturn', 'override', 1), mod('damage', 'more', -0.22)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 8,
  },

  boomerang: {
    id: "boomerang", name: "Boomerang",
    description: "Projectiles from inscribed arts return to your current position at the end of their flight, hitting enemies along the return path, and deal 25% less damage.",
    color: "#68a8c8", requiresTags: ["projectile"], requiresMechanisms: ["exclusive:projReturn"],
    mods: [mod('projReturn', 'override', 2), mod('damage', 'more', -0.25)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 7,
  },

  // --- Minion blessings ----------------------------------------------------------

  belligerence_gem: {
    id: "belligerence_gem", name: "Eager Hunt",
    description: "Minions from inscribed arts have 50% increased aggro range.",
    color: "#d8a848", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionDetectionRange', 'increased', 0.5)],
    perLevel: [mod('minionDetectionRange', 'increased', 0.08)],
    weight: 8,
  },

  furor_gem: {
    id: "furor_gem", name: "Driven Ranks",
    description: "Minions from inscribed arts have 15% increased movement, attack, and cast speed.",
    color: "#e8c848", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionHaste', 'increased', 0.15)],
    perLevel: [mod('minionHaste', 'increased', 0.015)],
    weight: 7,
  },

  undying_loyalty: {
    id: "undying_loyalty", name: "Undying Loyalty",
    description: "When minions from inscribed arts die, they trigger their on-death effects and continue fighting for 3 additional seconds before expiring.",
    color: "#b8a0e0", requiresMechanisms: ["spawnedMinion"],
    mods: [mod('minionUndying', 'flat', 3)],
    perLevel: [mod('minionUndying', 'flat', 0.4)],
    weight: 6,
  },

  soulwalk: {
    id: "soulwalk", name: "Soulwalk",
    description: "When no corpse is available, inscribed corpse arts can target one of your living minions instead without harming or consuming it.",
    color: "#88a8c8", requiresTags: ["corpse"],
    mods: [mod('targetMinionFallback', 'override', 1)],
    perLevel: [mod('cooldownRecovery', 'increased', 0.03)],
    weight: 7,
  },

  sacrificial_rites: {
    id: "sacrificial_rites", name: "Sacrificial Rites",
    description: "When no corpse is available, inscribed corpse arts sacrifice one of your living minions to create a corpse, triggering minion on-death effects.",
    color: "#b04868", requiresTags: ["corpse"],
    mods: [mod('sacrificeMinions', 'override', 1)],
    maxLevel: 1,
    weight: 6,
  },

  corpse_wagon: {
    id: "corpse_wagon", name: "Corpse Wagon",
    description: "Inscribed corpse arts consume up to 1 additional corpse per cast to amplify their effect, and have 15% less cast speed.",
    color: "#8a7a58", requiresTags: ["corpse"], excludeTags: ["movement"],
    mods: [mod('corpseBatch', 'flat', 1), mod('castSpeed', 'more', -0.15)],
    perLevel: [mod('corpseBatch', 'flat', 0.5)],
    weight: 6,
  },

  spirit_totem: {
    id: "spirit_totem", name: "Totemic Vessel",
    presentation: {"counter":"totems"},
    description: "Inscribed arts are cast by a placed totem instead of by you and deal 20% less damage. Placing a totem takes twice the art's cast time.",
    color: "#c89868", requiresTags: ["attack","spell"], excludeTags: ["aura","summon","totem","trap","mine","movement","warcry","buff","mirage","clone"], requiresMechanisms: ["totemable"],
    grantsTags: ["totem", "duration"],
    constructLooks: {"spiritTotem":"object_spirit_totem"},
    mods: [mod('castAsTotem', 'override', 1), mod('damage', 'more', -0.2)],
    perLevel: [mod('constructCastRate', 'increased', 0.03)],
    weight: 6,
  },

  pinpoint: {
    id: "pinpoint", name: "Single Bead",
    description: "Inscribed arts fire 1 fewer projectile (to a minimum of 1), and remaining projectiles have 12% increased speed and deal 14% more damage.",
    color: "#e8f0ff", requiresTags: ["projectile"],
    mods: [mod('projectileCount', 'flat', -1), mod('projectileSpeed', 'increased', 0.12), mod('damage', 'more', 0.14)],
    perLevel: [mod('damage', 'more', 0.015)],
    weight: 7,
  },

  alacrity: {
    id: "alacrity", name: "Alacrity",
    description: "Inscribed arts have 20% increased cooldown recovery speed.",
    color: "#8ae0e8", requiresMechanisms: ["cooldown"],
    mods: [mod('cooldownRecovery', 'increased', 0.2)],
    perLevel: [mod('cooldownRecovery', 'increased', 0.02)],
    weight: 8,
  },

  phantasmal_echo: {
    id: "phantasmal_echo", name: "Phantasmal Echo",
    presentation: {"counter":"mirrors"},
    description: "Using an inscribed art summons a mirage at your shoulder for 5 seconds that periodically re-casts the art at nearby enemies every 1.25 seconds for 25% damage. Inscribed arts cost 25% more mana.",
    color: "#8fd4c8", requiresTags: ["attack","spell"], excludeTags: ["movement","aura","summon","buff","warcry","totem","trap","mine","corpse","channel","guard","clone","targeted"],
    grantsTags: ["mirage"],
    echo: { mode: 'hover', count: 0, duration: 5, interval: 1.25, range: 440, glideSpeed: 340, hoverRadius: 46, damageFactor: 0.25 },
    mods: [mod('mirageCount', 'flat', 1), mod('manaCost', 'more', 0.25)],
    perLevel: [mod('mirageDamage', 'increased', 0.03)],
    weight: 6,
  },

  ancestral_call: {
    id: "ancestral_call", name: "Forebear's Answer",
    presentation: {"counter":"ancestors"},
    description: "Using an inscribed melee art summons an ancestor spirit for 0.45 seconds that dashes to a nearby enemy and strikes once for 35% damage. Inscribed arts cost 20% more mana.",
    color: "#c8a86a", requiresTags: ["melee"], excludeTags: ["movement","totem","trap","mine","corpse","channel","guard","clone","targeted"],
    grantsTags: ["mirage"],
    echo: { mode: 'strike', count: 0, duration: 0.45, range: 240, glideSpeed: 280, damageFactor: 0.35, casts: 1 },
    mods: [mod('mirageCount', 'flat', 1), mod('manaCost', 'more', 0.2)],
    perLevel: [mod('mirageDamage', 'increased', 0.03)],
    weight: 7,
  },

  vessel_of_shadow: {
    id: "vessel_of_shadow", name: "Vessel of Shadow",
    presentation: {"counter":"shadows"},
    description: "Inscribed shadow-clone arts summon an autonomous, killable shadow minion for 12 seconds that fights with melee attacks scaling with your minion stats instead of mirroring your casts.",
    color: "#4a4066", requiresTags: ["clone"],
    grantsTags: ["minion","summon"],
    summon: {"type":"summon","monsterId":"shadow_self","count":1,"maxActive":1,"duration":12},
    mods: [],
    perLevel: [mod('minionDamage', 'increased', 0.03)],
    weight: 5,
  },

  synchronicity: {
    id: "synchronicity", name: "Synchronicity",
    description: "Mirages and shadow clones from inscribed arts act 20% more frequently.",
    color: "#b8a8e8", requiresTags: ["mirage","clone"],
    mods: [mod('constructCastRate', 'more', 0.2)],
    perLevel: [mod('constructCastRate', 'increased', 0.015)],
    weight: 6,
  },

  sweeping_blow: {
    id: "sweeping_blow", name: "Sweeping Blow",
    description: "Inscribed melee cone arts project their swing forward as a traveling crescent wave that hits each enemy in its path once. Inscribed arts deal 10% less damage and cost 20% more mana.",
    color: "#c8a05e", requiresTags: ["melee"], excludeTags: ["sweep"], requiresMechanisms: ["meleeSwing"],
    grantsTags: ["aoe","duration"],
    mods: [mod('meleeSweep', 'override', 1), mod('damage', 'more', -0.1), mod('manaCost', 'more', 0.2)],
    perLevel: [mod('sweepRange', 'increased', 0.05)],
    weight: 6,
  },

  mana_feeder: {
    id: "mana_feeder", name: "Mana Feeder",
    description: "Inscribed arts have 45% more mana cost and gain added damage on their primary hit equal to 25% of the mana spent.",
    color: "#5a8ae8", excludeTags: ["summon","minion"], requiresMechanisms: ["strikes"],
    mods: [mod('manaCost', 'more', 0.45), mod('costDamage_mana', 'flat', 0.25)],
    perLevel: [mod('costDamage_mana', 'flat', 0.03)],
    weight: 6,
  },

  enduring_bond: {
    id: "enduring_bond", name: "Enduring Bond",
    description: "Decaying minions from inscribed arts decay 35% slower and deal 12% less damage.",
    color: "#8a6ad8", requiresTags: ["minion"], requiresMechanisms: ["minionLifecycle:decay"],
    mods: [mod('minionDecayRate', 'more', -0.35), mod('minionDamage', 'more', -0.12)],
    perLevel: [mod('minionLife', 'increased', 0.03)],
    weight: 5,
  },

  vital_bond: {
    id: "vital_bond", name: "Vital Bond",
    description: "Minions from inscribed arts regenerate character-level-scaling flat Life plus 0.8% of their maximum life per second.",
    color: "#8ae0a0", requiresMechanisms: ["minionOrSpawned"],
    mods: [mod('minionRegen', 'flat', 2), gaugeMod('minionRegen', 'flat', 0.4, 'level'), mod('minionRegenPct', 'flat', 0.008)],
    perLevel: [mod('minionRegenPct', 'flat', 0.0015)],
    weight: 8,
  },

  bloodletters_rhythm: {
    id: "bloodletters_rhythm", name: "Bloodletter's Rhythm",
    description: "Inscribed attack arts gain +7% chance to inflict Bleed per held Fury charge, and striking an already-Bleeding enemy has a 25% chance (0.6-second cooldown) to grant a Fury charge.",
    color: "#c03030", requiresTags: ["attack"], requiresMechanisms: ["strikes"],
    mods: [mod('bloodletterBleedPerFury', 'flat', 0.07), mod('bloodletterFuryOnBleedHit', 'flat', 0.25)],
    perLevel: [mod('bloodletterBleedPerFury', 'flat', 0.01), mod('bloodletterFuryOnBleedHit', 'flat', 0.025)],
    weight: 7,
  },

  exposure: {
    id: "exposure", name: "Exposure",
    description: "Hits from inscribed arts and their minions have a 18% chance to inflict Vulnerable, causing targets to take 8% more damage per stack (up to 5 stacks).",
    color: "#d878b0", requiresMechanisms: ["strikes"],
    mods: [mod('apply_vulnerable', 'flat', 0.18)],
    perLevel: [mod('apply_vulnerable', 'flat', 0.02)],
    weight: 6,
  },

  bristling_riposte: {
    id: "bristling_riposte", name: "Bristling Riposte",
    description: "Hits from inscribed arts gain 35% of your flat thorns as added physical damage.",
    color: "#b09060", requiresTags: ["melee","attack"], requiresMechanisms: ["strikes"],
    mods: [mod('thornsToHit', 'flat', 0.35)],
    perLevel: [mod('thornsToHit', 'flat', 0.04)],
    weight: 5,
  },

  // --- The mender's kit ('heal'-tag gates — the healer support family) ------

  intensive_care: {
    id: "intensive_care", name: "Intensive Care",
    description: "Inscribed arts have 20% more healing power.",
    color: "#7ec88a", requiresTags: ["heal"],
    mods: [mod('healPower', 'more', 0.2)],
    perLevel: [mod('healPower', 'more', 0.015)],
    weight: 7,
  },

  mending_chain: {
    id: "mending_chain", name: "Mending Chain",
    description: "Heals from inscribed arts chain to 2 additional wounded allies nearby at 55% effectiveness per bounce. Inscribed arts have 25% more mana cost.",
    color: "#8ad8c8", requiresTags: ["heal"],
    mods: [mod('chainCount', 'flat', 2), mod('healChainRetention', 'flat', -0.2), mod('manaCost', 'more', 0.25)],
    perLevel: [mod('healChainRetention', 'flat', 0.03)],
    weight: 6,
  },

  overmend: {
    id: "overmend", name: "Overmend",
    description: "25% of healing beyond full life from inscribed arts is granted as an absorption shield, up to 20% of the target's maximum life.",
    color: "#d8e8f8", requiresTags: ["heal"],
    mods: [mod('overheal', 'flat', 0.25), mod('overhealCapPct', 'flat', -0.3)],
    perLevel: [mod('overheal', 'flat', 0.025)],
    weight: 6,
  },

  // --- Fragment gems (remnant KINDS — see data/remnants.ts) -----------------
  // Each grants ONE remnantDrop_<kind> stat: kills by the socketed skill
  // shed physical pickups whose payload lives in the registry. Offensive /
  // defensive split by data, not code.

  fragmentation: {
    id: "fragmentation", name: "Fragmentation",
    description: "Kills (18%) and hits (5%, or 18% against Rare and Unique enemies; 2-second cooldown) with inscribed arts drop a Ferocity fragment that grants stacking increased damage when picked up.",
    color: "#e8784a",
    mods: [mod('remnantDrop_ferocity', 'flat', 0.18), mod('remnantHitDropBonus', 'flat', 0.05)],
    perLevel: [mod('remnantDrop_ferocity', 'flat', 0.02)],
    weight: 6,
  },

  bulwark_shards: {
    id: "bulwark_shards", name: "Bulwark Shards",
    description: "Kills (18%) and hits (5%, or 18% against Rare and Unique enemies; 2-second cooldown) drop a Bulwark shard granting stacking Armor (up to 5). Picking up a shard at 5 stacks sheds all stacks to emit an Armor-and-level-scaled Physical shockwave.",
    color: "#8aa8c8",
    mods: [mod('remnantDrop_bulwark', 'flat', 0.18), mod('remnantHitDropBonus', 'flat', 0.05), mod('bulwarkPulseDmg', 'flat', 5), gaugeMod('bulwarkPulseDmg', 'flat', 0.8, 'level'), mod('bulwarkPulseArmorPct', 'flat', 0.12)],
    perLevel: [mod('remnantDrop_bulwark', 'flat', 0.02), mod('bulwarkPulseArmorPct', 'flat', 0.015)],
    weight: 6,
  },

  rage_remnants: {
    id: "rage_remnants", name: "Rage Remnant",
    description: "Kills (20%) and hits (5%, or 20% against Rare and Unique enemies; 2-second cooldown) with inscribed attacks drop a Bloodboiler remnant granting Boiling Blood (up to 4). Reaching 4 stacks consumes 8% current Life to unleash a character-level-and-Life-scaled crimson nova.",
    color: "#e04030", requiresTags: ["attack"],
    mods: [mod('remnantDrop_bloodboiler', 'flat', 0.2), mod('remnantHitDropBonus', 'flat', 0.05), mod('rageRemnantNovaDmg', 'flat', 8), gaugeMod('rageRemnantNovaDmg', 'flat', 1.3, 'level'), mod('rageRemnantLifeScale', 'flat', 1)],
    perLevel: [mod('remnantDrop_bloodboiler', 'flat', 0.02), mod('rageRemnantLifeScale', 'flat', 0.15)],
    weight: 5,
  },

  remnant_conduit: {
    id: "remnant_conduit", name: "Remnant Conduit",
    description: "Remnants and Resource Orbs spawned by inscribed arts detonate when picked up, dealing character-level-scaling Art-typed area damage to nearby enemies.",
    color: "#e8c86a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    grantsTags: ["aoe"],
    mods: [mod('remnantConduitDmg', 'flat', 6), gaugeMod('remnantConduitDmg', 'flat', 0.95, 'level')],
    perLevel: [mod('remnantConduitDmg', 'flat', 1.5)],
    weight: 7,
  },

  metronome: {
    id: "metronome", name: "Metronome",
    description: "Hits from inscribed arts have a 40% chance to grant a Tempo stack, increasing attack and cast speed by 3% per stack up to 6 stacks. Taking a hit removes all Tempo stacks.",
    color: "#7ae0c8", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('proc_tempo', 'flat', 0.4)],
    perLevel: [mod('proc_tempo', 'flat', 0.04)],
    weight: 7,
  },

  colossus_stance: {
    id: "colossus_stance", name: "Colossus Stance",
    description: "Inscribed arts deal 20% more damage and have 10% increased area of effect after you have remained stationary for 1 second, but deal 10% less damage if used within 0.15 seconds of moving.",
    color: "#c8b088", excludeTags: ["totem","trap","mine","movement","summon","minion","aura","buff","warcry"],
    mods: [mod('damage', 'more', 0.2, undefined, 'stationary'), mod('aoeRadius', 'increased', 0.1, undefined, 'stationary'), mod('damage', 'more', -0.1, undefined, 'moving')],
    perLevel: [mod('damage', 'more', 0.01, undefined, 'stationary')],
    weight: 7,
  },

  transfusion_bond: {
    id: "transfusion_bond", name: "Transfusion Bond",
    description: "Minions from inscribed arts continuously siphon and redistribute Life across their cohort within 260 units to equalize percentage Life.",
    color: "#b06888", requiresMechanisms: ["minionOrSpawned"],
    mods: [mod('minionCohortEqualize', 'flat', 0.12)],
    perLevel: [mod('minionCohortEqualize', 'flat', 0.025)],
    weight: 6,
  },

  controlled_burn: {
    id: "controlled_burn", name: "Controlled Burn",
    description: "Overdrive debt on inscribed arts recovers at 35% of its normal rate even while casting, but overall overdrive recovery is 25% slower.",
    color: "#e8a04a", requiresTags: ["overdrive"],
    mods: [mod('overdriveFlow', 'flat', 0.35), mod('overdriveRecovery', 'more', -0.25)],
    perLevel: [mod('overdriveFlow', 'flat', 0.03)],
    weight: 6,
  },

  // --- Seals, Forms & Founts (the §1/§2 batch) --------------------------------

  anchored_focus: {
    id: "anchored_focus", name: "Anchored Focus",
    description: "Inscribed channeled arts lock their target location when channeling begins, keeping all pulses and releases on that point, and deal 18% more damage.",
    color: "#a8a8d8", requiresTags: ["channel"], excludeTags: ["guard"], requiresMechanisms: ["steerable"],
    mods: [mod('channelLockAim', 'flat', 1), mod('damage', 'more', 0.18)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  reckless_breadth: {
    id: "reckless_breadth", name: "Reckless Breadth",
    description: "Inscribed melee arts have 55% increased swing arc and 20% less reach.",
    color: "#e88a68", requiresTags: ["melee"], requiresMechanisms: ["meleeSwing:arc"],
    mods: [mod('swingArc', 'increased', 0.55), mod('meleeReach', 'more', -0.2)],
    perLevel: [mod('swingArc', 'increased', 0.05)],
    weight: 6,
  },

  communal_rites: {
    id: "communal_rites", name: "Communal Rites",
    description: "25% of minion blessings granted by inscribed arts also apply to you.",
    color: "#c8b8d8", requiresTags: ["minion"], requiresMechanisms: ["offeringBuff"],
    mods: [mod('offeringShare', 'flat', 0.25)],
    perLevel: [mod('offeringShare', 'flat', 0.03)],
    weight: 5,
  },

  deep_reserves: {
    id: "deep_reserves", name: "Deep Reserves",
    presentation: {"counter":"cistern"},
    description: "Banks up to 2 Reserve charges while not casting (1 charge every 5 seconds, 15% reduced skill charge recovery rate). Spending a Reserve charge grants 25% increased attack and cast speed and 55% increased cooldown recovery rate for that cast without bypassing cooldowns (or 16% more damage on arts without a cooldown).",
    color: "#d8c86a", excludeTags: ["ultimate"],
    useChargeGraft: { rounds: 2, recharge: 5, empower: 0.16, reserveHaste: { cdr: 0.55, speed: 0.25 } },
    mods: [mod('skillChargeRate', 'increased', -0.15)],
    perLevel: [mod('reserveCdrBonus', 'flat', 0.05)],
    weight: 6,
  },

  // --- Munition supports (the ammunition fabric's investment lane) ----------
  // All gated on the 'munition' tag: the guns, not the cadence family.
  // The shared-sockets rule (convert mints ride the slot's gems) is what
  // lets reloadSpeed here reach the gun's OWN reload cast.

  bandolier: {
    id: "bandolier", name: "Bandolier",
    description: "Inscribed magazine arts gain +2 maximum rounds and deal 8% less damage.",
    color: "#c8a878", requiresTags: ["munition"],
    mods: [mod('skillCharges', 'flat', 2), mod('damage', 'more', -0.08)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 7,
  },

  swift_hands: {
    id: "swift_hands", name: "Swift Hands",
    description: "Inscribed magazine arts have 28% increased reload speed and 15% faster cooldown recovery.",
    color: "#e8d8a0", requiresTags: ["munition"],
    mods: [mod('reloadSpeed', 'increased', 0.28), mod('cooldownRecovery', 'increased', 0.15)],
    perLevel: [mod('reloadSpeed', 'increased', 0.035)],
    weight: 7,
  },

  dead_mans_round: {
    id: "dead_mans_round", name: "Dead Man's Round",
    description: "The final round in the magazine of inscribed arts deals 36% more damage.",
    color: "#d86048", requiresTags: ["munition"],
    mods: [mod('finalRoundDamage', 'more', 0.36)],
    perLevel: [mod('finalRoundDamage', 'more', 0.03)],
    weight: 5,
  },

  // THE MUNITION CONVERSION (SupportDef.munition) — Gathered Casting's
  // sibling lane: any cast becomes an AMMUNITION skill. Three chambered
  // rounds, each cast entirely normal but genuinely LARGER — more damage,
  // wider area, surer ailments, longer-lived work — then the empty press
  // becomes the Re-energize rite (engine DEFAULT_RELOAD_SKILL). grantsTags
  // hands the host 'munition', so Swift Hands quickens ITS rack, Bandolier
  // deepens ITS chambers, and Dead Man's Round crowns ITS final shot — the
  // whole gun family composes onto a fireball. (No meta rack on purpose:
  // metas are seat-bound, and the munition FIELD rides minions — a future
  // crew-facing munition gem forwards whole, its minions running the same
  // rack cycle the bandits do; this one excludes summons for its own feel.)
  chambered_casting: {
    id: "chambered_casting", name: "Chambered Casting",
    presentation: {"counter":"chamber"},
    description: "Converts the inscribed art into a 3-round munition art that deals 18% more damage. When all rounds are spent, the next use reloads the chamber.",
    color: "#9ae0c8", requiresTags: ["attack","spell"], excludeTags: ["channel","flask","aura","summon","totem","guard","possession"], requiresMechanisms: ["bankless:munition"],
    grantsTags: ["munition"],
    munition: {"rounds":3},
    mods: [mod('damage', 'more', 0.18)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 6,
  },

  // --- Trajectory levers (the §4 batch) ---------------------------------------

  ricochet: {
    id: "ricochet", name: "Ricochet",
    description: "Projectiles from inscribed arts bounce off walls and terrain up to 2 times.",
    color: "#b0b8a0", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('projBounce', 'flat', 2)],
    perLevel: [mod('projBounce', 'flat', 0.5)],
    weight: 6,
  },

  // THE FOURTH WALL's trajectory lever (projFrameBounce — the frame-rebound
  // lane): Ricochet's sibling aimed at the edge of vision instead of the
  // masonry. One stat, read at the one spawn fold; the projectile step's
  // frame-rebound lane re-arms range + hit ledger per rebound.
  mirrored_bounds: {
    id: "mirrored_bounds", name: "Mirrored Bounds",
    description: "Projectiles from inscribed arts rebound off the edge of your vision 1 time, refreshing their flight range, and deal 15% less damage.",
    color: "#8ad0e8", requiresTags: ["projectile"],
    mods: [mod('projFrameBounce', 'flat', 1), mod('damage', 'more', -0.15)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  recurve: {
    id: "recurve", name: "Recurve",
    description: "Projectiles from inscribed arts have a 25% chance on hit to curve back and strike the same target again, with the chance decreasing on each return.",
    color: "#d8a8b8", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('projRecurve', 'flat', 0.25)],
    perLevel: [mod('projRecurve', 'flat', 0.02)],
    weight: 5,
  },

  shredding_return: {
    id: "shredding_return", name: "Shredding Return",
    description: "Projectiles from inscribed arts shatter into 3 outward shards when caught on return, when reaching maximum range, or when hitting a wall, and deal 10% less damage.",
    color: "#c8c0a8", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('returnShrapnel', 'flat', 3), mod('damage', 'more', -0.1)],
    perLevel: [mod('returnShrapnel', 'flat', 0.5)],
    weight: 5,
  },

  // The occlusion lever, graftable: `phasing` frees a skill from LOS_CFG's
  // 'blocked' default exactly the way projBounce conjures ricochets — one
  // stat, read at the one skillOcclusion chokepoint. Universal on purpose
  // (no requiresTags): a phasing ray burns through the pillar, a phasing
  // bolt threads the keep, a phasing brand seeds fire past the rampart.
  wraith_passage: {
    id: "wraith_passage", name: "Wraith Passage",
    description: "Inscribed arts pass through terrain and obstacles, and deal 25% less damage.",
    color: "#9a8ab8",
    mods: [mod('phasing', 'flat', 1), mod('damage', 'more', -0.25)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 4,
  },

  // --- Construct FX & rotation (the §5 batch) ---------------------------------

  pulsing_ramparts: {
    id: "pulsing_ramparts", name: "Pulsing Ramparts",
    description: "Deployed constructs and walls from inscribed arts emit a perimeter pulse every second dealing character-level-scaling Art-typed damage (0.5-second shared group cooldown per enemy). Inscribed arts cost 20% more mana.",
    color: "#c8a8b8", requiresTags: ["construct", "totem"],
    grantsTags: ["aoe"],
    constructFx: { pulse: { interval: 1, radius: 34, damageScale: 0.25 } },
    mods: [mod('pulsingRampartFlat', 'flat', 3.5), gaugeMod('pulsingRampartFlat', 'flat', 0.55, 'level'), mod('manaCost', 'more', 0.2)],
    perLevel: [mod('pulsingRampartFlat', 'flat', 1), mod('aoeRadius', 'increased', 0.02)],
    dropTags: ["totem","trap","mine"],
    weight: 5,
  },

  violent_genesis: {
    id: "violent_genesis", name: "Violent Genesis",
    description: "Deployed constructs from inscribed arts explode on placement, dealing character-level-scaling Art-typed damage in an area around them. Inscribed arts cost 15% more mana.",
    color: "#e88a58", requiresTags: ["construct", "totem"],
    grantsTags: ["aoe"],
    constructFx: { burst: { radius: 52, damageScale: 0.35 } },
    mods: [mod('violentGenesisFlat', 'flat', 7), gaugeMod('violentGenesisFlat', 'flat', 1.1, 'level'), mod('manaCost', 'more', 0.15)],
    perLevel: [mod('violentGenesisFlat', 'flat', 2)],
    dropTags: ["totem","trap","mine"],
    weight: 5,
  },

  orbital_sweep: {
    id: "orbital_sweep", name: "Orbital Sweep",
    description: "Inscribed channeled beam arts automatically rotate around you while channeled, gain 15% increased area of effect, and deal 25% more damage.",
    color: "#b8c8e8", requiresTags: ["channel"], excludeTags: ["guard"], requiresMechanisms: ["steerable"],
    mods: [mod('channelAutoSpin', 'flat', 1.7), mod('damage', 'more', 0.25), mod('aoeRadius', 'increased', 0.15)],
    perLevel: [mod('channelAutoSpin', 'flat', 0.2)],
    weight: 5,
  },

  whirling_sigil: {
    id: 'whirling_sigil', name: 'Whirling Sigil',
    description: "Directional lingering ground areas from inscribed arts continuously rotate in place.",
    color: '#d8b8e8', requiresTags: ['aoe'], requiresMechanisms: ['surface:directional'],
    excludeTags: ['melee'],
    mods: [mod('aoeSpin', 'flat', 2.4)],
    perLevel: [mod('aoeSpin', 'flat', 0.5)],
    weight: 5,
  },

  enduring_snares: {
    id: "enduring_snares", name: "Enduring Snares",
    description: "Ground traps and snares from inscribed arts re-arm on a 3-second cooldown instead of being consumed when triggered, and deal 15% less damage.",
    color: "#b0a888", requiresTags: ["duration"], requiresMechanisms: ["embed"],
    mods: [mod('embedIcd', 'flat', 3), mod('damage', 'more', -0.15)],
    perLevel: [mod('embedIcd', 'flat', -0.25)],
    dropTags: ["duration","trap"],
    weight: 5,
  },

  // --- Fissure levers (the §6 batch) -------------------------------------------

  splintered_earth: {
    id: "splintered_earth", name: "Splintered Earth",
    description: "Inscribed fissure arts create 1 additional fissure fanned beside the first and deal 20% less damage.",
    color: "#c89868", requiresTags: ["fissure"],
    mods: [mod('fissureCount', 'flat', 1), mod('damage', 'more', -0.2)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  branching_fissures: {
    id: "branching_fissures", name: "Branching Fissures",
    description: "Fissures from inscribed arts split into 2 smaller branching fissures, deal 12% less damage, and cost 20% more mana.",
    color: "#b88858", requiresTags: ["fissure"],
    mods: [mod('fissureBranches', 'flat', 2), mod('damage', 'more', -0.12), mod('manaCost', 'more', 0.2)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  suffusion: {
    id: "suffusion", name: "Suffusion",
    description: "Projectiles from inscribed arts that pass through one of your ground effects replicate that ground effect where their flight ends, with 20% shorter effect duration and 20% more mana cost.",
    color: "#a8d8b8", requiresTags: ["projectile"],
    mods: [mod('suffusion', 'flat', 1), mod('effectDuration', 'more', -0.2), mod('manaCost', 'more', 0.2)],
    perLevel: [mod('effectDuration', 'increased', 0.03)],
    weight: 5,
  },

  // --- Curse & ceremony gems (the §8 batch) -----------------------------------

  deliberate_ruin: {
    id: "deliberate_ruin", name: "Deliberate Ruin",
    description: "Inscribed arts have 12% less cast speed and deal 24% more damage. Cannot inscribe channeled, instant, or guard arts.",
    color: "#b878b8", requiresTags: ["spell"], excludeTags: ["channel","instant","guard"], requiresMechanisms: ["strikes"],
    mods: [mod('castSpeed', 'more', -0.12), mod('damage', 'more', 0.24)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 6,
  },

  grim_sentence: {
    id: "grim_sentence", name: "Grim Sentence",
    description: "Applying an inscribed curse onto an enemy that is already Cursed triggers an immediate character-level-scaling flat Chaos hit (0.5-second per-target cooldown).",
    color: "#9858a8", requiresTags: ["curse"], requiresMechanisms: ["statusCurse"],
    mods: [mod('grimSentenceDmg', 'flat', 7), gaugeMod('grimSentenceDmg', 'flat', 1.1, 'level')],
    perLevel: [mod('grimSentenceDmg', 'flat', 2)],
    weight: 5,
  },

  // --- Minion meta-grants (the §9 batch) ---------------------------------------
  // SupportDef.meta hands the HOST skill a shift-key action — meta-skills
  // as GRAFTS: any summon learns the order the gem carries.

  command_gem: {
    id: "command_gem", name: "Command",
    description: "Grants the inscribed summon or companion art an Assault command (Shift + art key) ordering its minions to march to the target location, actively engaging enemies along their path and holding forward staging.",
    color: "#c8a84b", requiresTags: ["summon","companion"],
    meta: {"skillId":"command_assault","label":"Assault"},
    mods: [],
    perLevel: [mod('minionMoveSpeed', 'increased', 0.04)],
    weight: 6,
  },

  self_destruct: {
    id: "self_destruct", name: "Self-Destruct",
    description: "Grants the inscribed summon art a Detonate command (Shift + art key) that orders its resummonable minions to explode for 45% of their maximum life as area damage.",
    color: "#e86848", requiresTags: ["summon"], excludeTags: ["persistent","totem"],
    meta: {"skillId":"command_detonate","label":"Detonate"},
    mods: [],
    perLevel: [mod('minionExplodeDeath', 'flat', 0.03)],
    weight: 5,
  },

  shatterrite: {
    id: "shatterrite", name: "Shatterrite",
    description: "Grants the inscribed totem art a Shatter command (Shift + art key) that detonates active totems for character-level-scaling Physical area damage (50% diminishing overlap on secondary totems).",
    color: "#c8a878", requiresTags: ["totem"],
    grantsTags: ["aoe"],
    meta: {"skillId":"shatter_totem","label":"Shatter"},
    mods: [mod('shatterriteFlat', 'flat', 11), gaugeMod('shatterriteFlat', 'flat', 1.75, 'level')],
    perLevel: [mod('shatterriteFlat', 'flat', 3)],
    weight: 5,
  },

  beckon_beyond: {
    id: "beckon_beyond", name: "Beckon from Beyond",
    description: "Minions from inscribed arts are summoned at your target location instead of beside you. Inscribed arts cost 15% more mana.",
    color: "#a878d8", requiresTags: ["summon"],
    mods: [mod('summonAtCursor', 'flat', 1), mod('manaCost', 'more', 0.15)],
    perLevel: [mod('manaCost', 'increased', -0.02)],
    weight: 5,
  },

  violent_arrival: {
    id: "violent_arrival", name: "Violent Arrival",
    description: "Minions from inscribed arts trigger an arrival impact on summon, dealing 10% of their maximum life plus character-level-scaling Physical damage in an area. Inscribed arts cost 15% more mana.",
    color: "#d87858", requiresTags: ["summon"],
    mods: [mod('summonImpact', 'flat', 0.1), mod('summonImpactFlat', 'flat', 4), gaugeMod('summonImpactFlat', 'flat', 0.65, 'level'), mod('manaCost', 'more', 0.15)],
    perLevel: [mod('summonImpact', 'flat', 0.015)],
    weight: 5,
  },

  pyre_legion: {
    id: "pyre_legion", name: "Pyre Legion",
    description: "Minions from inscribed arts project a burning aura dealing character-level-scaling Fire damage per second to nearby enemies. Inscribed arts cost 10% more mana.",
    color: "#ff8a4a", requiresTags: ["summon"],
    minionAura: { radius: 62, enemyDps: { amount: 4, perLevel: 0.65, type: 'fire' } },
    mods: [mod('manaCost', 'more', 0.1)],
    perLevel: [mod('damage', 'more', 0.02, ['fire'])],
    weight: 5,
  },

  ritual_ground: {
    id: "ritual_ground", name: "Ritual Ground",
    description: "Inscribed channeled arts instead place a vessel at the target location on cast that channels the art autonomously for 3.5 seconds, deals 20% less damage, and costs 25% more mana.",
    color: "#b8a0d0", requiresTags: ["channel"], excludeTags: ["guard","totem"],
    grantsTags: ["totem", "duration"],
    constructLooks: {"channelVessel":"object_channel_vessel"},
    mods: [mod('channelPersist', 'flat', 3.5), mod('damage', 'more', -0.2), mod('manaCost', 'more', 0.25)],
    perLevel: [mod('channelPersist', 'flat', 0.35)],
    weight: 5,
  },

  // --- Movement, offerings & the travelling crack (the deferred pass) ---------

  closing_instinct: {
    id: "closing_instinct", name: "Closing Instinct",
    description: "Inscribed movement and melee strike arts automatically lock onto an enemy within 160u of your cursor and lunge into strike reach on cast (1.8s gap-close cooldown on melee strikes).",
    color: "#c8a068", requiresTags: ['movement', 'melee'], requiresMechanisms: ['lungeable'],
    targeting: {"target":"enemy","castRange":420,"searchRadius":160,"fallback":"aim"},
    mods: [mod('autoLungeIcd', 'flat', 1.8)],
    perLevel: [mod('autoLungeIcd', 'flat', -0.15)],
    weight: 5,
  },

  risen_offering: {
    id: "risen_offering", name: "Risen Offering",
    presentation: {"counter":"effigies"},
    description: "Inscribed offering arts summon a mobile effigy at your feet that carries the offering aura and fires homing chaos wisps at enemies inside. Inscribed arts cost 20% more mana.",
    color: "#b06888", requiresTags: ["corpse"], excludeTags: ["buff"], requiresMechanisms: ["surface:standing"],
    grantsTags: ["totem"],
    turret: {"castSkillId":"offering_wisp","life":50,"look":"offering_effigy"},
    mods: [mod('manaCost', 'more', 0.2)],
    perLevel: [mod('effectDuration', 'increased', 0.04)],
    weight: 5,
  },

  sundering_flight: {
    id: "sundering_flight", name: "Sundering Flight",
    description: "Projectiles from inscribed arts tear a narrow 12u fissure seam along their flight path for 1.4s dealing 14% of the art's damage, granting the Fissure tag so fissure inscriptions manipulate the crack. Inscribed arts cost 20% more mana.",
    color: "#c8a058", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    grantsTags: ['fissure', 'aoe', 'duration'],
    fissureTrail: { radius: 12, linger: 1.4, tickInterval: 0.4, damageScale: 0.14 },
    mods: [mod('manaCost', 'more', 0.2)],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  // --- The reaping court & miasma (this pass) ---------------------------------

  skeletal_strike: {
    id: "skeletal_strike", name: "Skeletal Strike",
    description: "Grants the inscribed summon art a Strike command (Shift + art key) that orders its minions to dash to the nearest enemy and slash.",
    color: "#cfc8b8", requiresTags: ["summon"],
    meta: {"skillId":"command_skeletal_strike","label":"Strike"},
    mods: [],
    perLevel: [mod('cooldownRecovery', 'increased', 0.03)],
    weight: 6,
  },

  ravenous_pact: {
    id: "ravenous_pact", name: "Ravenous Pact",
    description: "Minions from inscribed arts devour your nearest other minion every 6 seconds, healing for 12% of their maximum life and gaining 3% more damage and 2% increased attack speed for 15 seconds (up to 5 stacks). Inscribed arts cost 15% more mana.",
    color: "#b04868", requiresTags: ["summon"],
    devour: { interval: 6, radius: 145, heal: 0.12, mods: [mod('damage', 'more', 0.03), mod('attackSpeed', 'increased', 0.02)], maxStacks: 5, duration: 15 },
    mods: [mod('manaCost', 'more', 0.15)],
    perLevel: [mod('minionLife', 'increased', 0.03)],
    weight: 5,
  },

  miasma: {
    id: "miasma", name: "Miasma",
    description: "Inscribed curse arts become toggled auras that reserve 25% mana and apply the curse at 35% effect to nearby enemies every 0.75 seconds.",
    color: "#a868c8", requiresTags: ["curse"], requiresMechanisms: ["exclusive:curseField"],
    grantsTags: ["aoe"],
    curseField: { mode: 'follow', radius: 112, tickInterval: 0.75, damageScale: 0.35, reservePct: 0.25 },
    mods: [],
    perLevel: [mod('aoeRadius', 'increased', 0.03)],
    weight: 5,
  },

  miasmic_ground: {
    id: "miasmic_ground", name: "Miasmic Ground",
    presentation: {"counter":"mires"},
    description: "Inscribed curse arts create a cursed ground patch for 10 seconds (up to 1 active at a time) that applies the curse at 40% effect every 0.6 seconds.",
    color: "#8858b8", requiresTags: ["curse"], requiresMechanisms: ["exclusive:curseField"],
    grantsTags: ["aoe", "duration"],
    curseField: { mode: 'ground', radius: 98, tickInterval: 0.6, damageScale: 0.4, duration: 10 },
    mods: [],
    perLevel: [mod('effectDuration', 'increased', 0.04)],
    weight: 5,
  },

  // --- Spender economics & trade-off levies (the framework pass) --------------
  // Every gem here is a LEVY: a support imposing costs, gates, or clocks on
  // its host — the infrastructure any future support can reuse.

  ravening: {
    id: "ravening", name: "Ravening",
    presentation: {"counter":"fangs"},
    description: "Inscribed arts consume all active Frenzy charges on use to deal 4.5% more damage per charge consumed.",
    color: "#8ae06a", requiresTags: ["attack","spell"],
    chargeCost: { charge: "frenzy", amount: "all", optional: true, damagePerCharge: 0.045 },
    mods: [],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 5,
  },

  embargo: {
    id: "embargo", name: "Embargo",
    presentation: {"counter":"gate"},
    description: "Inscribed arts require at least 3 Frenzy charges to use, consuming all Frenzy charges to deal 7% more damage per charge consumed.",
    color: "#5a9a4a", requiresTags: ["attack","spell"],
    chargeCost: { charge: "frenzy", amount: "all", minimum: 3, damagePerCharge: 0.07 },
    mods: [],
    perLevel: [mod('damage', 'more', 0.01)],
    weight: 4,
  },

  austerity: {
    id: "austerity", name: "Austerity",
    description: "Inscribed arts have +8 seconds to cooldown and 75% less mana cost.",
    color: "#a8a090", requiresTags: ["attack","spell"], excludeTags: ["channel","aura"],
    mods: [mod('addedCooldown', 'flat', 8), mod('manaCost', 'more', -0.75)],
    perLevel: [mod('addedCooldown', 'flat', -0.4)],
    weight: 5,
  },

  apotheosis: {
    id: "apotheosis", name: "Apotheosis",
    description: "Inscribed arts gain +10 seconds to cooldown, 15% increased area of effect, and 25% more universal Art potency across damage, ailments, healing, Ward, shields, buffs, and curses.",
    color: "#e8c848", requiresTags: ['attack', 'spell', 'heal', 'curse', 'buff', 'warcry', 'guard'], excludeTags: ['aura', 'ultimate'], requiresMechanisms: ['nonChanneledOrGuard'],
    mods: [mod('addedCooldown', 'flat', 10), mod('artPotency', 'more', 0.25), mod('aoeRadius', 'increased', 0.15)],
    perLevel: [mod('artPotency', 'more', 0.015)],
    weight: 4,
  },

  return_stroke: {
    id: "return_stroke", name: "Return Stroke",
    description: "Directional lingering ground areas from inscribed arts sweep back and forth across a 120-degree arc every 1.5 seconds and have 15% increased duration.",
    color: "#b06ad8", requiresTags: ["aoe"], excludeTags: ["melee"], requiresMechanisms: ["surface:directional"],
    pendulum: {"arcDeg":120,"period":1.5},
    mods: [mod('effectDuration', 'increased', 0.15)],
    perLevel: [mod('effectDuration', 'increased', 0.03)],
    weight: 5,
  },

  phalanx: {
    id: "phalanx", name: "Phalanx",
    description: "Grants the inscribed guard art a Thrust attack (Shift + art key) that strikes enemies in a narrow line in front of you without dropping your guard.",
    color: "#c8b890", requiresTags: ["guard"],
    meta: {"skillId":"phalanx_thrust","label":"Thrust"},
    mods: [],
    perLevel: [mod('guardStrength', 'increased', 0.03)],
    weight: 5,
  },

  // --- Guarded Casting (the deliberate cast-while-guarding lane) ------------
  // The inverse of Phalanx: not a thrust granted TO the guard, but a whole
  // spell SWORN to it. The host greys off-guard (gate), fires as an instant
  // combo press mid-stance (guardCast), and pays for the privilege on a
  // scheduled clock (addedCooldown) — every number in GUARD_CAST_CFG.
  guarded_casting: {
    id: 'guarded_casting', name: 'Guarded Casting',
    description: "Inscribed arts can only be cast while guarding, firing instantly without interrupting block, dealing 20% more damage, and gaining +4 seconds to cooldown.",
    color: '#c8b890',
    excludeTags: ['channel', 'guard', 'aura', 'movement', 'flask'],
    requiresMechanisms: ['guardCastable'],
    guardCast: true,
    gate: { guard: true },
    mods: [
      mod('addedCooldown', 'flat', GUARD_CAST_CFG.gatedCooldown),
      mod('damage', 'more', GUARD_CAST_CFG.moreDamage),
    ],
    perLevel: [mod('addedCooldown', 'flat', GUARD_CAST_CFG.gatedCooldownPerLevel)],
    weight: 4, minDropLevel: 12,
  },

  // --- THE CONDUIT FAMILY (SupportDef.conduit): resource pumps --------------
  // One fabric (Actor.updateConduits), many exchanges: while the HOST is
  // engaged — its stance held, its toggle burning — `from` drains to feed
  // `to` through the canonical gain gates. The pump only draws what the
  // destination has room for, and stops at the source's floor. Build the
  // source deep and the pump is an engine: the poise-stacked wall drinks
  // its own footing. requiresTags keeps every gem where an engagement
  // exists to run it (validate.ts audits exactly that), and the pumps
  // COMPOSE — socket two and mana can back poise can back guard.

  stoneblood_conduit: {
    id: "stoneblood_conduit", name: "Stoneblood Conduit",
    description: "While guarding with an inscribed art, drains 8% of maximum Poise per second (above 25% Poise) to restore 10% of maximum Guard per second.",
    color: "#a89878", requiresTags: ["guard"],
    conduit: { from: 'poise', to: 'guard', drainPct: 0.08, ratio: 2, restorePct: 0.10, floor: 0.25 },
    mods: [],
    perLevel: [mod('conduitEfficiency', 'increased', 0.04)],
    minDropLevel: 8,
    weight: 5,
  },

  reckless_transfusion: {
    id: "reckless_transfusion", name: "Reckless Transfusion",
    description: "While guarding with an inscribed art, grants 20% increased guard strength and ravenously drains 8% of maximum Poise and escalating maximum Life per second—continuing even while Guard is full—to restore 16% of maximum Guard per second.",
    color: "#c05a48", requiresTags: ["guard"],
    conduit: { from: 'poise', to: 'guard', drainPct: 0.08, ratio: 2.6, restorePct: 0.16, floor: 0, fullDrain: true, lifeDrainPctBase: 0.015, lifeDrainPctRamp: 0.0075 },
    mods: [mod('guardStrength', 'increased', 0.2), mod('recklessRavenousRate', 'flat', 0.16)],
    perLevel: [mod('conduitEfficiency', 'increased', 0.04)],
    minDropLevel: 14,
    weight: 3,
  },

  bulwarks_tithe: {
    id: "bulwarks_tithe", name: "Bulwark's Tithe",
    description: "While guarding with an inscribed art, drains 6% of maximum Guard per second (above 30% Guard) to restore 8% of maximum Poise per second.",
    color: "#8ab8d8", requiresTags: ["guard"],
    conduit: { from: 'guard', to: 'poise', drainPct: 0.06, ratio: 0.6, restorePct: 0.08, floor: 0.3 },
    mods: [],
    perLevel: [mod('conduitEfficiency', 'increased', 0.04)],
    minDropLevel: 8,
    weight: 5,
  },

  sanguine_feed: {
    id: "sanguine_feed", name: "Sanguine Feed",
    description: "While channeling an inscribed art, Life above 10% drains to restore missing Mana at 1.4 Mana per point of Life spent.",
    color: "#b05a90", requiresTags: ["channel"],
    conduit: {"from":"life","to":"mana","drainPct":0.035,"ratio":1.4,"floor":0.1},
    mods: [],
    perLevel: [mod('conduitEfficiency', 'increased', 0.04)],
    minDropLevel: 10,
    weight: 4,
  },

  crystal_cistern: {
    id: "crystal_cistern", name: "Crystal Cistern",
    description: "While guarding with an inscribed art, drains 5% of maximum Energy Shield per second (above 20%) to grow up to 4 Crystal Spikes along your Guard arc; enemy contact shatters a spike for character-level-scaling Cold area damage plus 120% of the Energy Shield drained into it.",
    color: "#8ad8e8", requiresTags: ["guard"],
    grantsTags: ["aoe", "cold"],
    conduit: { from: 'es', to: 'guard', drainPct: 0.05, ratio: 1, floor: 0.2, crystalSpikes: true },
    mods: [mod('crystalCisternDmg', 'flat', 6), gaugeMod('crystalCisternDmg', 'flat', 0.95, 'level')],
    perLevel: [mod('conduitEfficiency', 'increased', 0.15)],
    minDropLevel: 12,
    weight: 4,
  },

  thoughtburn: {
    id: "thoughtburn", name: "Thoughtburn",
    description: "While channeling an inscribed art, drains 5% of maximum Energy Shield per second (above 15%) into 5% of maximum Mana per second, and pulses an anti-caster wave every 2.5 seconds that burns enemy Mana, delays enemy cooldowns, and deals character-level-scaling damage plus 75% of drained Energy Shield.",
    color: "#a8b8f0", requiresTags: ["channel"],
    grantsTags: ["aoe"],
    conduit: { from: 'es', to: 'mana', drainPct: 0.05, ratio: 1.2, restorePct: 0.05, floor: 0.15, thoughtburnPulse: true },
    mods: [mod('thoughtburnDmg', 'flat', 4), gaugeMod('thoughtburnDmg', 'flat', 0.65, 'level')],
    perLevel: [mod('conduitEfficiency', 'increased', 0.1)],
    minDropLevel: 12,
    weight: 4,
  },

  overflow_reservoir: {
    id: "overflow_reservoir", name: "Overflow Reservoir",
    description: "While an inscribed aura is active and Mana is above 50%, drains character-level-scaling flat Mana per second to restore character-level-scaling flat Energy Shield per second.",
    color: "#7ac0d8", requiresTags: ["aura"],
    conduit: { from: 'mana', to: 'es', drainFlat: 3.5, drainPerCharLvl: 0.6, ratio: 1.3, restoreFlatBase: 4.5, restorePerCharLvl: 0.85, floor: 0.5 },
    mods: [],
    perLevel: [mod('conduitEfficiency', 'increased', 0.04)],
    minDropLevel: 10,
    weight: 4,
  },

  stillmind_conduit: {
    id: "stillmind_conduit", name: "Stillmind Conduit",
    description: "While guarding with an inscribed art, drains 8% of maximum Insight per second (above 20% Insight) to restore 11% of maximum Guard per second.",
    color: "#b0c8e8", requiresTags: ["guard"],
    conduit: { from: 'insight', to: 'guard', drainPct: 0.08, ratio: 2.2, restorePct: 0.11, floor: 0.2 },
    mods: [],
    perLevel: [mod('conduitEfficiency', 'increased', 0.04)],
    minDropLevel: 10,
    weight: 4,
  },

  // --- The breaker suite: aim your damage at a DEFENSE LAYER ----------------
  // The enemy-defense-textures doctrine read from the attacker's side: each
  // gem tunes WHICH layer the supported skill's damage bites — poise bars,
  // insight flow, energy shields — so hunting a texture is a build, and
  // (since every lever is an ordinary stat/status) monsters wield the same
  // knives back through their own kits.
  concussive_blows: {
    id: "concussive_blows", name: "Concussive Blows",
    description: "Inscribed arts deal 12% less damage and 75% more poise damage, and inflict 35% longer Sundered duration.",
    color: "#c8a058", requiresMechanisms: ["strikes"],
    mods: [mod('damage', 'more', -0.12), mod('poiseDamage', 'more', 0.75), mod('sunderDuration', 'increased', 0.35)],
    perLevel: [mod('poiseDamage', 'increased', 0.08)],
    weight: 5,
  },
  flowbreaker: {
    id: "flowbreaker", name: "Flowbreaker",
    description: "Inscribed arts ignore 40% of enemy insight avoidance and have a 25% chance on hit to inflict Reeling, preventing insight recovery.",
    color: "#c8a8e8", requiresMechanisms: ["strikes"],
    mods: [mod('insightPen', 'flat', 0.4), mod('apply_reeling', 'flat', 0.25)],
    perLevel: [mod('insightPen', 'flat', 0.04)],
    weight: 5,
  },
  voidrend: {
    id: "voidrend", name: "Voidrend",
    description: "Hits from inscribed arts deal 50% more damage to energy shield and have a 25% chance to inflict Voided, preventing energy shield recharge.",
    color: "#9a8ae8", requiresMechanisms: ["strikes"],
    mods: [mod('esShred', 'more', 0.5), mod('apply_voided', 'flat', 0.25)],
    perLevel: [mod('esShred', 'more', 0.04)],
    weight: 5,
  },

  // --- The kata gem: rent the per-skill frenzy to any blade -----------------
  building_rhythm: {
    id: "building_rhythm", name: "Building Rhythm",
    presentation: {"counter":"score"},
    description: "Each cast of an inscribed art grants a stack of 2.5% more damage and 2% increased attack and cast speed, up to 5 stacks, expiring after 2 seconds without casting. Cannot inscribe channeled or aura arts.",
    color: "#e8b458", excludeTags: ["channel","aura"],
    selfStack: { mods: [mod('damage', 'more', 0.025), mod('attackSpeed', 'increased', 0.02), mod('castSpeed', 'increased', 0.02)], maxStacks: 5, duration: 2, decay: 'all' },
    mods: [],
    perLevel: [mod('damage', 'increased', 0.005)],
    minDropLevel: 8,
    weight: 5,
  },

  // --- The EMPYREAN gems (the Aetherial's arts, rentable) --------------------
  lightbrand: {
    id: "lightbrand", name: "Lightbrand",
    description: "Hits from inscribed Lightning arts have a 10% chance to Shock, and deal 4% more damage per Shock stack on the target.",
    color: "#ffe9a8", requiresTags: ["lightning"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_shock', 'flat', 0.1), mod('damageVs_shock', 'flat', 0.04)],
    perLevel: [mod('damageVs_shock', 'flat', 0.005)],
    minDropLevel: 10,
    weight: 5,
  },
  terminal_velocity: {
    id: "terminal_velocity", name: "Terminal Velocity",
    description: "Inscribed movement arts phase unimpeded through enemy body-blocks during transit and unleash a 72u displacement shockwave (+55 knockback, +20% shove force) upon landing or exiting.",
    color: "#cfe0f4", requiresTags: ["movement"],
    grantsTags: ["aoe"],
    mods: [mod('terminalPhaseShock', 'flat', 1), mod('shoveAuthority', 'flat', 0.2)],
    perLevel: [mod('knockback', 'flat', 6), mod('aoeRadius', 'increased', 0.03)],
    minDropLevel: 10,
    weight: 5,
  },
  parting_judgement: {
    id: "parting_judgement", name: "Parting Judgement",
    description: "Projectiles from inscribed arts call down a Judgement Pillar at the end of their flight for 30% of the art's damage. Inscribed arts cost 20% more mana.",
    color: "#ffd27f", requiresTags: ["projectile"],
    sequel: { skillId: 'judgement_pillar', damageScale: 0.3 },
    mods: [mod('manaCost', 'more', 0.2)],
    perLevel: [mod('aoeRadius', 'increased', 0.02)],
    minDropLevel: 12,
    weight: 4,
  },

  // --- The CIRRUS gem (the high air, rentable) -------------------------------
  rarefy: {
    id: "rarefy", name: "Rarefy",
    description: "Converts 50% of inscribed arts' Physical damage to Cold damage.",
    color: "#cfe8f8", requiresTags: ["physical"], requiresMechanisms: ["strikes"],
    grantsTags: ["cold"],
    mods: [mod('convert_physical_cold', 'flat', 0.5)],
    perLevel: [mod('convert_physical_cold', 'flat', 0.125)],
    minDropLevel: 9,
    weight: 7,
  },

  // --- The flesh country's lanes (the SUN & SAND shape: universal apply_/
  // damageVs_ gems weaponizing the country's own ladders — expect the same
  // non-hitting-host INERT tails in the no-op matrix). ----------------------
  pallid_touch: {
    id: "pallid_touch", name: "Pallid Touch",
    description: "Hits from inscribed arts have a 25% chance to inflict Faintness; targets that collapse into Swoon also suffer character-level-scaling Physical damage over time across the Swoon duration.",
    color: "#d8ccd8", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_faintness', 'flat', 0.25), mod('pallidSwoonDps', 'flat', 7), gaugeMod('pallidSwoonDps', 'flat', 1.1, 'level')],
    perLevel: [mod('apply_faintness', 'flat', 0.02), mod('pallidSwoonDps', 'flat', 1.5)],
    minDropLevel: 8,
    weight: 5,
  },
  sickening: {
    id: "sickening", name: "Sickening",
    description: "Hits from inscribed arts have a 25% chance to inflict Queasy. At 5 stacks, the target becomes Retching, causing its attacks and spells to intermittently fizzle.",
    color: "#a8b86a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_queasy', 'flat', 0.25)],
    perLevel: [mod('apply_queasy', 'flat', 0.02)],
    minDropLevel: 8,
    weight: 5,
  },
  unblinking: {
    id: "unblinking", name: "Unblinking",
    description: "Hits from inscribed arts have a 22% chance to inflict Beheld, converting to Seen at maximum stacks. Inscribed arts deal 12% more damage against Seen targets.",
    color: "#d8b04a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_beheld', 'flat', 0.22), mod('damageVs_seen', 'flat', 0.12)],
    perLevel: [mod('apply_beheld', 'flat', 0.02)],
    minDropLevel: 10,
    weight: 5,
  },
  // The confusion family's socketable halves (status.ts — CONTROL as the
  // hit surface): both ride the auto-generated apply_ lanes like their
  // flesh-country siblings above, and both work on ANY hitting kit.
  maddering: {
    id: "maddering", name: "Maddering",
    description: "Hits from inscribed arts have a 25% chance to inflict Disoriented. At 5 stacks, the target's movement directions are reversed.",
    color: "#9ad8d0", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('apply_disoriented', 'flat', 0.25)],
    perLevel: [mod('apply_disoriented', 'flat', 0.02)],
    minDropLevel: 10,
    weight: 5,
  },
  addling: {
    id: 'addling', name: 'Addling',
    requiresMechanisms: ['strikes'],
    description: 'Hits from inscribed arts have a 20% chance to inflict Addled, causing the target\'s arts to misfire and trigger the wrong ability.',
    color: '#e0b464', requiresTags: ['attack', 'spell'],
    mods: [mod('apply_addled', 'flat', 0.2)],
    perLevel: [mod('apply_addled', 'flat', 0.02)],
    weight: 5, minDropLevel: 12,
  },
  // --- THE AUREOLE KATA's socketable verdicts (the Seraph City family):
  // both ride GENERATED per-status stat lanes (resolveHit's apply_<status>
  // sweep, the damageVs_<status> multiplier) — the maddering/addling and
  // beheld precedents: zero new machinery, alive on ANY hitting kit. ---
  aureate_writ: {
    id: "aureate_writ", name: "Aureate Writ",
    description: "Hits from inscribed arts have a 30% chance to Judge the target for 3 seconds (1.5-second cooldown): deals character-level-scaling Art-typed damage when Judgment expires cleanly, but dissipates harmlessly if the Judged enemy touches any creature—including you.",
    color: "#f0d890", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    grantsTags: ["duration"],
    mods: [mod('aureateWritDamage', 'flat', 10), gaugeMod('aureateWritDamage', 'flat', 1.55, 'level')],
    perLevel: [mod('aureateWritDamage', 'flat', 2.5)],
    minDropLevel: 11,
    weight: 5,
  },
  sanctal_cautery: {
    id: 'sanctal_cautery', name: 'Sanctal Cautery',
    requiresMechanisms: ['strikes'],
    description: 'Hits from inscribed arts have a 25% chance to inflict Sear, reducing all healing the target receives by 50%.',
    color: '#f8d8a0', requiresTags: ['attack', 'spell'],
    mods: [mod('apply_sear', 'flat', 0.25)],
    perLevel: [mod('apply_sear', 'flat', 0.025)],
    weight: 5, minDropLevel: 12,
  },

  // --- THE SCALD KIT K2 — the gem side (charter docs/design/scald-kit.md
  // v3 §3; the skills are data/skills.ts' K2 block). THE NO-LOCK LAW binds
  // each: wet is everywhere water is, a bank is pure mechanics, a movement
  // skill is a movement skill, occlusion is universal, and a tunable body
  // stands in half a dozen countries. Acquisition rides sup_scald + THE GEM
  // FLOOR. Every number a DIAL. -------------------------------------------

  // SCALD — BOILING POINT (the conditional hit-rider): your fire scalds
  // WET targets. The applyWet_<status> family's debut — apply_'s
  // water-conditional twin, rolled in the same resolveHit sweep against
  // Actor.isWet (wading / swimming / soaked / rain-wet), so it arms in a
  // river, under a rainstorm, on a shore, or behind your own Kettle Burst.
  // Gated on the 'strikes' FLOOR like every hit-rider: a never-hitting host
  // refuses honestly and the refusal self-lifts the moment anything makes
  // the host strike.
  boiling_point: {
    id: "boiling_point", name: "Boiling Point",
    description: "Hits from inscribed arts have a 40% chance to inflict Scalded against targets that are wading, swimming, soaked, or rain-drenched.",
    color: "#9fe4ea", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('applyWet_scalded', 'flat', 0.4)],
    perLevel: [mod('applyWet_scalded', 'flat', 0.04)],
    minDropLevel: 4,
    weight: 5,
  },

  // PRESSURE — PRESSURE SEAL (the magazine graft, Deep Reserves' grammar
  // wearing the basin's temper): stands a bank up on a host with none and
  // makes it a PATIENT one — it fills only while you hold ground and bleeds
  // while you run. Gated on 'bankless' (the honest floor: instanceUseCharges
  // gives a native bank or a munition the slot, so the graft would ride
  // inert — the refusal is "one economy per slot" spoken at socket time,
  // and it self-lifts when the munition gem beside it leaves).
  pressure_seal: {
    id: "pressure_seal", name: "Pressure Seal",
    presentation: {"counter":"pressure"},
    description: "Grants 3 charges to inscribed arts with no innate charges. Charges recharge only while stationary and decay while moving; arts without a cooldown consume a charge to deal 22% more damage.",
    color: "#c8e8e4", requiresMechanisms: ["bankless"],
    useChargeGraft: { rounds: 2, recharge: 3.5, empower: 0.22, still: { bleed: 0.4 } },
    mods: [mod('skillCharges', 'flat', 1)],
    perLevel: [mod('skillChargeRate', 'increased', 0.025)],
    minDropLevel: 6,
    weight: 5,
  },

  // GEYSER-STEP — AFTERSPRAY (THE DEPARTURE SPLASH): your movement skills
  // erupt at the point you LEFT — the decoy's hot cousin, Dive Bomb's
  // one-ended sibling (departSplash pays at the launch alone, and the two
  // stats SUM for a build carrying both). Owner-safe by construction: it is
  // an ordinary skill hit through the ordinary pipeline, so allies standing
  // where you were are untouched — a player's spray is not terrain.
  afterspray: {
    id: "afterspray", name: "Afterspray",
    description: "Inscribed movement arts erupt with boiling water at your departure point, dealing 25% of the art's damage to nearby enemies.",
    color: "#d9f7fb", requiresTags: ["movement"],
    grantsTags: ["aoe"],
    mods: [mod('departSplash', 'flat', 0.25)],
    perLevel: [mod('departSplash', 'flat', 0.025)],
    minDropLevel: 5,
    weight: 5,
  },

  // STEAM — VAPORIZE (area denial by SIGHT, never by damage): your fire
  // casts flash the water they touch into a brief steam bank where they
  // land. The proc's own icd paces it; the bank is small and short (the
  // transience doctrine — the kettle flashes, it does not smother). Gated
  // on 'strikes' like every hit-trigger rider.
  vaporize: {
    id: "vaporize", name: "Vaporize",
    description: "Hits have a 20% chance (3.5-second cooldown) to splash a Damp Puddle that applies Soaked, and hits on wet ground or wet targets release a line-of-sight-blocking steam cloud.",
    color: "#eef6f8", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    grantsTags: ["aoe", "duration"],
    mods: [mod('proc_vaporize', 'flat', 1), mod('vaporizePuddleChance', 'flat', 0.2)],
    perLevel: [mod('vaporizePuddleChance', 'flat', 0.025)],
    minDropLevel: 6,
    weight: 4,
  },

  // PRISM — MINERAL TUNING (THE FAVORED PULSE): the attunement fabric's
  // player-side lever. A tunable body you re-tune stops being neutral: the
  // wash it pulses SPARES your enemies and runs longer on your side, so the
  // prism snail (or any crystal, chord node or resonant elemental) fights
  // for the build that tuned it. Gated on 'strikes' — the tone comes from a
  // LANDED blow, so a never-hitting host has nothing to tune with.
  mineral_tuning: {
    id: "mineral_tuning", name: "Mineral Tuning",
    description: "Casting an inscribed art grants you and nearby allies Mineral Attunement for 5 seconds, converting 15% of outgoing damage to the inscribed art's primary damage type.",
    color: "#d8d0b8", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    grantsTags: ["duration"],
    mods: [mod('mineralTuningConvert', 'flat', 0.15)],
    perLevel: [mod('mineralTuningConvert', 'flat', 0.02)],
    minDropLevel: 7,
    weight: 4,
  },
  // --- THE TALENT FABRIC's debut gems (docs/engine/talents.md) ----------------
  // THE VICTIM SCOPE as gems: 'vs:' tags on ordinary mods, folded at the
  // hit against the struck body — no new gem field anywhere. Every hit-read
  // gem wears the 'strikes' floor (a never-hitting host has no victim).
  executioners_edge: {
    id: "executioners_edge", name: "Executioner's Edge",
    description: "Inscribed arts deal 22% more damage against enemies on low life.",
    color: "#c85050", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('damage', 'more', 0.22, ['vs:lowLife'])],
    perLevel: [mod('damage', 'more', 0.01, ['vs:lowLife'])],
    minDropLevel: 4,
    weight: 7,
  },
  shatterglass: {
    id: "shatterglass", name: "Shatterglass",
    description: "Inscribed arts gain +6% critical strike chance against chilled enemies, and +10% critical strike chance and +25% critical strike multiplier against frozen enemies.",
    color: "#bfe8ff", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('critChance', 'flat', 0.06, ['vs:chill']), mod('critChance', 'flat', 0.1, ['vs:frozen']), mod('critMulti', 'flat', 0.25, ['vs:frozen'])],
    perLevel: [mod('critMulti', 'flat', 0.03, ['vs:frozen'])],
    minDropLevel: 5,
    weight: 6,
  },
  opportunists_blade: {
    id: "opportunists_blade", name: "Opportunist's Blade",
    description: "Hits from inscribed arts against stunned, frozen, or immobilized enemies trigger a separate level-scaled physical strike (6 + 0.95 per level, 0.35s per-target cooldown).",
    color: "#e0c060", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('opportunistStrike', 'flat', 6, ['vs:hardCC']), gaugeMod('opportunistStrike', 'flat', 0.95, 'level', ['vs:hardCC'])],
    perLevel: [mod('opportunistStrike', 'flat', 2, ['vs:hardCC'])],
    minDropLevel: 5,
    weight: 6,
  },
  assassins_angle: {
    id: "assassins_angle", name: "Assassin's Angle",
    description: "Melee hits from inscribed arts deal 16% more damage when striking from behind and widen the rear flanking angle that counts as a backstab by 45 degrees.",
    color: "#9a72c8", requiresTags: ["melee"], requiresMechanisms: ["strikes"],
    mods: [mod('damage', 'more', 0.16, ['vs:behind']), mod('backstabArcBonus', 'flat', 45)],
    perLevel: [mod('damage', 'more', 0.01, ['vs:behind']), mod('backstabArcBonus', 'flat', 5)],
    minDropLevel: 4,
    weight: 6,
  },
  frostbite_grip: {
    id: "frostbite_grip", name: "Frostbite Grip",
    description: "Hits from inscribed arts against Chilled enemies have a 22% chance to Freeze the target.",
    color: "#d8f4ff", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('proc_deep_freeze', 'flat', 0.22)],
    perLevel: [mod('proc_deep_freeze', 'flat', 0.025)],
    minDropLevel: 6,
    weight: 5,
  },
  // THE RECENCY LEDGER as gems: ordinary `when` conditions on instance mods.
  hunters_momentum: {
    id: "hunters_momentum", name: "Hunter's Momentum",
    description: "For 3 seconds after casting an inscribed art, you gain 22% increased movement speed while moving toward a nearby enemy.",
    color: "#d8a060", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    grantsTags: ["duration"],
    mods: [mod('pursuitHaste', 'flat', 0.22)],
    perLevel: [mod('pursuitHaste', 'flat', 0.025)],
    minDropLevel: 3,
    weight: 7,
  },
  steady_nerve: {
    id: "steady_nerve", name: "Steady Nerve",
    description: "Inscribed arts deal 22% more damage when cast while standing inside an enemy's active attack or cast range, cone, or telegraph zone.",
    color: "#8fa8d8", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [mod('telegraphBrawler', 'flat', 0.22)],
    perLevel: [mod('telegraphBrawler', 'flat', 0.015)],
    minDropLevel: 3,
    weight: 7,
  },
  // DERIVED GAUGES as gems: gaugeMod over a quantity the world samples.
  deaths_door: {
    id: "deaths_door", name: "Death's Door",
    description: "Inscribed arts deal 2.2% more damage per 10% of your missing life.",
    color: "#c85050", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [gaugeMod('damage', 'more', 0.022, 'life:missing')],
    perLevel: [gaugeMod('damage', 'more', 0.0015, 'life:missing')],
    minDropLevel: 4,
    weight: 6,
  },
  crowd_favor: {
    id: "crowd_favor", name: "Crowd Favor",
    description: "Inscribed arts deal 2% more damage per nearby enemy, up to 20%.",
    color: "#e8924a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [gaugeMod('damage', 'more', 0.02, 'foes:near')],
    perLevel: [gaugeMod('damage', 'more', 0.0015, 'foes:near')],
    minDropLevel: 4,
    weight: 6,
  },
  // THE GAUGE GATE as a gem: a threshold, not a scale.
  at_the_brink: {
    id: "at_the_brink", name: "At the Brink",
    description: "Inscribed arts gain +30% critical strike multiplier while you have at least 5 Fury charges.",
    color: "#ff8a4a", requiresTags: ["attack","spell"], requiresMechanisms: ["strikes"],
    mods: [gaugeGateMod('critMulti', 'flat', 0.3, 'charge:fury', 5)],
    perLevel: [gaugeGateMod('critMulti', 'flat', 0.03, 'charge:fury', 5)],
    minDropLevel: 6,
    weight: 5,
  },
  // CONTEXT TRIGGERS as gems ('cast' / 'miss' roll with the skill's context,
  // so a socketed grant reaches them like any hit proc).
  fevered_hands: {
    id: "fevered_hands", name: "Fevered Hands",
    description: "Landing two consecutive critical strikes with an inscribed Spell grants Hot Streak, causing your next Spell hit to be a guaranteed critical strike with +40% Critical Strike Multiplier.",
    color: "#ff9a3a", requiresTags: ["spell"], requiresMechanisms: ["strikes"],
    mods: [mod('proc_heating_up', 'flat', 1), mod('proc_hot_streak', 'flat', 1), mod('proc_heat_lost', 'flat', 1)],
    perLevel: [mod('hotStreakCritMulti', 'flat', 0.05)],
    minDropLevel: 6,
    weight: 5,
  },
  answered_dodge: {
    id: "answered_dodge", name: "Answered Dodge",
    description: "When an enemy evades a hit from an inscribed art, your next melee hit gains +35% critical strike chance and deals 20% more damage.",
    color: "#e8c060", requiresTags: ["melee"], requiresMechanisms: ["strikes"],
    mods: [mod('proc_overpower', 'flat', 1)],
    maxLevel: 1,
    minDropLevel: 4,
    weight: 5,
  },
  desperate_measures: {
    id: "desperate_measures", name: "Desperate Measures",
    description: "Casting an inscribed art while on low mana has a 40% chance to restore 10% of your maximum mana (3-second cooldown).",
    color: "#8fa8d8", requiresTags: ["spell"],
    mods: [mod('proc_desperate_reserves', 'flat', 0.4)],
    perLevel: [mod('proc_desperate_reserves', 'flat', 0.05)],
    minDropLevel: 3,
    weight: 6,
  },

  // --- Wave 1: Conversion, Penetration, Ailment Triggers & Thin-Fabric Backbone ---

  stormforged: {
    id: "stormforged", name: "Stormforged",
    description: "Converts 50% of inscribed arts' Physical damage to Lightning damage.",
    color: "#ffe066", requiresTags: ["physical"], requiresMechanisms: ["strikes"],
    grantsTags: ["lightning"],
    mods: [mod('convert_physical_lightning', 'flat', 0.5)],
    perLevel: [mod('convert_physical_lightning', 'flat', 0.125)],
    minDropLevel: 6,
    weight: 7,
  },
  blightforged: {
    id: "blightforged", name: "Blightforged",
    description: "Converts 50% of inscribed arts' Physical damage to Chaos damage.",
    color: "#9b6ad6", requiresTags: ["physical"], requiresMechanisms: ["strikes"],
    grantsTags: ["chaos"],
    mods: [mod('convert_physical_chaos', 'flat', 0.5)],
    perLevel: [mod('convert_physical_chaos', 'flat', 0.125)],
    minDropLevel: 8,
    weight: 7,
  },
  thermic_inversion: {
    id: "thermic_inversion", name: "Thermic Inversion",
    description: "Converts 50% of inscribed arts' Cold damage to Fire damage.",
    color: "#f08a58", requiresTags: ["cold"], requiresMechanisms: ["strikes"],
    grantsTags: ["fire"],
    mods: [mod('convert_cold_fire', 'flat', 0.5)],
    perLevel: [mod('convert_cold_fire', 'flat', 0.125)],
    minDropLevel: 10,
    weight: 6,
  },
  cryo_conduction: {
    id: "cryo_conduction", name: "Cryo-Conduction",
    description: "Converts 50% of inscribed arts' Lightning damage to Cold damage.",
    color: "#8ad8f4", requiresTags: ["lightning"], requiresMechanisms: ["strikes"],
    grantsTags: ["cold"],
    mods: [mod('convert_lightning_cold', 'flat', 0.5)],
    perLevel: [mod('convert_lightning_cold', 'flat', 0.125)],
    minDropLevel: 10,
    weight: 6,
  },
  ashen_corruption: {
    id: "ashen_corruption", name: "Ashen Corruption",
    description: "Converts 50% of inscribed arts' Fire damage to Chaos damage.",
    color: "#b85a8a", requiresTags: ["fire"], requiresMechanisms: ["strikes"],
    grantsTags: ["chaos"],
    mods: [mod('convert_fire_chaos', 'flat', 0.5)],
    perLevel: [mod('convert_fire_chaos', 'flat', 0.125)],
    minDropLevel: 11,
    weight: 6,
  },

  shattering_reflex: {
    id: "shattering_reflex", name: "Shattering Reflex",
    presentation: {"counter":"rime"},
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, freezing an enemy triggers the inscribed art (0.35-second cooldown), dealing 40% less damage. Inscribes arts with a cast time of 0.5 seconds or less.",
    color: "#9ad8f8", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: { on: "statusApply", status: "frozen", power: 1, chance: 1, icd: 0.35 },
    mods: [mod('damage', 'more', -0.4)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 10,
    weight: 4,
  },
  voltaic_reflex: {
    id: "voltaic_reflex", name: "Voltaic Reflex",
    presentation: {"counter":"jolts"},
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, every third Shock you inflict triggers the inscribed art (0.30-second cooldown), dealing 40% less damage. Inscribes arts with a cast time of 0.5 seconds or less.",
    color: "#ffe668", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: { on: "statusApply", status: "shock", power: 3, chance: 1, icd: 0.3 },
    mods: [mod('damage', 'more', -0.4)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 10,
    weight: 4,
  },
  concussive_reflex: {
    id: "concussive_reflex", name: "Concussive Reflex",
    presentation: {"counter":"gavels"},
    description: "Inscribed arts cannot be cast manually and are instead toggled on or off. While active, every second Stun you inflict triggers the inscribed art (0.35-second cooldown), dealing 40% less damage. Inscribes arts with a cast time of 0.5 seconds or less.",
    color: "#d8b468", excludeTags: ["channel","guard","aura","movement","flask"], requiresMechanisms: ["triggerable","exclusive:trigger"],
    trigger: { on: "statusApply", status: "stun", power: 2, chance: 1, icd: 0.35 },
    mods: [mod('damage', 'more', -0.4)],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 10,
    weight: 4,
  },

  cinder_penetration: {
    id: "cinder_penetration", name: "Cinder Penetration",
    description: "Hits from inscribed fire arts penetrate 12% of enemies' fire resistance.",
    color: "#f06a38", requiresTags: ["fire"], requiresMechanisms: ["strikes"],
    mods: [mod('firePen', 'flat', 0.12)],
    perLevel: [mod('firePen', 'flat', 0.01)],
    minDropLevel: 6,
    weight: 6,
  },
  glacial_penetration: {
    id: "glacial_penetration", name: "Glacial Penetration",
    description: "Hits from inscribed cold arts penetrate 12% of enemies' cold resistance.",
    color: "#7ac8f0", requiresTags: ["cold"], requiresMechanisms: ["strikes"],
    mods: [mod('coldPen', 'flat', 0.12)],
    perLevel: [mod('coldPen', 'flat', 0.01)],
    minDropLevel: 6,
    weight: 6,
  },
  tempest_penetration: {
    id: "tempest_penetration", name: "Tempest Penetration",
    description: "Hits from inscribed lightning arts penetrate 12% of enemies' lightning resistance.",
    color: "#f4dc58", requiresTags: ["lightning"], requiresMechanisms: ["strikes"],
    mods: [mod('lightningPen', 'flat', 0.12)],
    perLevel: [mod('lightningPen', 'flat', 0.01)],
    minDropLevel: 6,
    weight: 6,
  },
  umbral_penetration: {
    id: "umbral_penetration", name: "Umbral Penetration",
    description: "Hits from inscribed chaos arts penetrate 12% of enemies' chaos resistance.",
    color: "#a864d8", requiresTags: ["chaos"], requiresMechanisms: ["strikes"],
    mods: [mod('chaosPen', 'flat', 0.12)],
    perLevel: [mod('chaosPen', 'flat', 0.01)],
    minDropLevel: 8,
    weight: 6,
  },
  armor_piercing: {
    id: "armor_piercing", name: "Armor-Piercing",
    description: "Hits from inscribed physical arts ignore 18% of enemies' armor.",
    color: "#d4c4a8", requiresTags: ["physical"], requiresMechanisms: ["strikes"],
    mods: [mod('armorPen', 'flat', 0.18)],
    perLevel: [mod('armorPen', 'flat', 0.015)],
    minDropLevel: 5,
    weight: 6,
  },

  sequenced_fuse: {
    id: "sequenced_fuse", name: "Sequenced Fuse",
    description: "Inscribed mine arts can have +1 active mine at a time and deal 12% less damage.",
    color: "#f09448", requiresTags: ["mine"],
    mods: [mod('constructMaxCount', 'flat', 1), mod('damage', 'more', -0.12)],
    perLevel: [mod('aoeRadius', 'increased', 0.025)],
    minDropLevel: 7,
    dropTags: ["mine"],
    weight: 5,
  },
  exerting_bellow: {
    id: "exerting_bellow", name: "Exerting Bellow",
    description: "Inscribed warcry arts grant 2 Exerted stacks for 6 seconds: your next 2 non-channeled melee or strike attacks consume 1 stack to deal 30% more hit damage and 40% more Poise damage.",
    color: "#e8b85a", requiresTags: ["warcry"],
    grantsTags: ["duration"],
    mods: [mod('exertingBellowMore', 'flat', 0.3)],
    perLevel: [mod('exertingBellowMore', 'flat', 0.025)],
    minDropLevel: 5,
    weight: 5,
  },
  overpressure_load: {
    id: "overpressure_load", name: "Overpressure Load",
    description: "Inscribed magazine arts deal 22% more damage, have 20% reduced reload speed, and inflict non-lethal character-level-scaling Physical/Fire recoil self-damage on cast.",
    color: "#d87a48", requiresTags: ["munition"], requiresMechanisms: ["flight:mints"],
    mods: [mod('damage', 'more', 0.22), mod('reloadSpeed', 'increased', -0.2), mod('overpressureSelfDmg', 'flat', 2), gaugeMod('overpressureSelfDmg', 'flat', 0.35, 'level')],
    perLevel: [mod('damage', 'more', 0.015)],
    minDropLevel: 6,
    weight: 5,
  },

  // --- Wave 2: Shapeshifter, Gunslinger, Grappler, Tether, Chrono, Song & Elemental Minions ---

  feral_momentum: {
    id: "feral_momentum", name: "Feral Momentum",
    description: "Shapeshifting or embodying a form via an inscribed art grants 24% increased movement speed for 4 seconds and heals character-level-scaling Life plus 5% of maximum life (4-second cooldown).",
    color: "#c8a068", requiresTags: ["possession"],
    mods: [mod('feralMomentumHeal', 'flat', 6), gaugeMod('feralMomentumHeal', 'flat', 1.0, 'level')],
    perLevel: [mod('feralMomentumHeal', 'flat', 1.5)],
    minDropLevel: 8,
    weight: 5,
  },
  wild_resilience: {
    id: "wild_resilience", name: "Wild Resilience",
    description: "While shapeshifted or possessing a body via an inscribed art, siphons character-level-scaling Life per second from your assumed form into your baseline or vacated body.",
    color: "#96c878", requiresTags: ["possession"],
    mods: [mod('wildResilienceSiphon', 'flat', 4), gaugeMod('wildResilienceSiphon', 'flat', 0.65, 'level')],
    perLevel: [mod('wildResilienceSiphon', 'flat', 1)],
    minDropLevel: 8,
    weight: 5,
  },

  quick_draw: {
    id: "quick_draw", name: "Quick-Draw Cylinder",
    description: "Inscribed arts with an effective cast or attack time of 0.45 seconds or faster deal 16% more damage. Standing stationary for 1 second grants Standoff Focus, shaving 0.15 seconds off your next cast or attack time.",
    color: "#e8c472", requiresTags: ["attack","spell"],
    mods: [mod('quickDrawMore', 'flat', 0.16), mod('quickDrawShave', 'flat', 0.15)],
    perLevel: [mod('quickDrawMore', 'flat', 0.01), mod('quickDrawShave', 'flat', 0.02)],
    minDropLevel: 6,
    weight: 5,
  },
  ricochet_rounds: {
    id: "ricochet_rounds", name: "Ricochet Rounds",
    description: "Projectiles from inscribed arts can ricochet up to 2 times mid-air off other in-flight projectiles, deflecting toward nearby enemies within 220 units and nudging non-boss hostile shots.",
    color: "#d8b888", requiresTags: ["projectile"], requiresMechanisms: ["flight:mints"],
    mods: [mod('projRicochetCount', 'flat', 2)],
    perLevel: [mod('projRicochetCount', 'flat', 0.5)],
    minDropLevel: 7,
    weight: 5,
  },

  crushing_hold: {
    id: "crushing_hold", name: "Crushing Hold",
    description: "Inscribed grab arts gain +18% grip power, and every 0.5s of continuous hold rolls Bleed at an escalating chance (20% → 40% → 60% → 80% → 100%, resetting on release).",
    color: "#c86858", requiresTags: ["grab"], requiresMechanisms: ["strikes"],
    mods: [mod('gripPower', 'flat', 0.18), mod('crushingHoldBleed', 'flat', 0.2)],
    perLevel: [mod('gripPower', 'flat', 0.025), mod('crushingHoldBleed', 'flat', 0.05)],
    minDropLevel: 6,
    weight: 5,
  },
  living_missile: {
    id: "living_missile", name: "Living Missile",
    description: "Grabbing, throwing, or attempting to grab an enemy (1.5s cooldown), and every 1.0s while holding an enemy, fires 5 radial Physical shrapnel projectiles from the target dealing character-level-scaled Physical damage (4.5 + 0.7 per level).",
    color: "#e09858", requiresTags: ['grab', 'throw'],
    grantsTags: ["projectile"],
    mods: [mod('livingMissileRing', 'flat', 4.5), gaugeMod('livingMissileRing', 'flat', 0.7, 'level')],
    perLevel: [mod('livingMissileRing', 'flat', 1.2)],
    minDropLevel: 7,
    weight: 5,
  },

  conductive_wire: {
    id: "conductive_wire", name: "Conductive Wire",
    description: "Tethers from inscribed arts pass freely through walls and terrain and have 15% increased effect duration.",
    color: "#88d8ff", requiresTags: ["tether"],
    mods: [mod('phasing', 'flat', 1), mod('effectDuration', 'increased', 0.15)],
    perLevel: [mod('effectDuration', 'increased', 0.025)],
    minDropLevel: 7,
    weight: 5,
  },
  siphoning_strand: {
    id: "siphoning_strand", name: "Siphoning Strand",
    description: "Tethers from inscribed arts are 40% wider and have 15% increased cooldown recovery speed.",
    color: "#c46898", requiresTags: ["tether"],
    mods: [mod('tetherWidth', 'increased', 0.4), mod('cooldownRecovery', 'increased', 0.15)],
    perLevel: [mod('tetherWidth', 'increased', 0.04)],
    minDropLevel: 8,
    weight: 5,
  },

  accelerated_decay: {
    id: "accelerated_decay", name: "Hastened Unwinding",
    description: "Hits from inscribed arts accelerate all active damage-over-time effects, debuff clocks, Doom fuses, and expiry effects on the target by 75% for 2 seconds (6-second per-target cooldown).",
    color: "#b894f8", requiresMechanisms: ['strikes'],
    mods: [mod('hastenedUnwindSpeed', 'flat', 0.75)],
    perLevel: [mod('hastenedUnwindSpeed', 'flat', 0.06)],
    minDropLevel: 8,
    weight: 5,
  },
  resounding_coda: {
    id: "resounding_coda", name: "Resounding Coda",
    description: "Inscribed area and song arts deal 12% less initial damage, and 0.35 seconds later resonate to replicate centered on the primary struck enemy at 32% damage and effect (1-second cooldown).",
    color: "#e896b8", requiresTags: ['aoe', 'song'], excludeTags: ['projectile', 'aura', 'buff'], requiresMechanisms: ['strikes'],
    mods: [mod('damage', 'more', -0.12), mod('resoundingCodaScale', 'flat', 0.32)],
    perLevel: [mod('resoundingCodaScale', 'flat', 0.025)],
    minDropLevel: 7,
    weight: 5,
  },

  stormbound_legion: {
    id: "stormbound_legion", name: "Stormbound Legion",
    description: "Minions from inscribed arts deal 7% more damage and have a 16% chance to Shock enemies on hit.",
    color: "#e8dc5a", requiresMechanisms: ["minionOrSpawned"],
    mods: [mod('minionDamage', 'more', 0.07), mod('minionApply_shock', 'flat', 0.16)],
    perLevel: [mod('minionApply_shock', 'flat', 0.015)],
    minDropLevel: 6,
    weight: 6,
  },
  rimebound_legion: {
    id: "rimebound_legion", name: "Rimebound Legion",
    description: "Minions from inscribed arts have 10% more maximum life and a 20% chance to Chill enemies on hit.",
    color: "#8cd8f4", requiresMechanisms: ["minionOrSpawned"],
    mods: [mod('minionLife', 'more', 0.1), mod('minionApply_chill', 'flat', 0.2)],
    perLevel: [mod('minionApply_chill', 'flat', 0.02)],
    minDropLevel: 6,
    weight: 6,
  },

  // --- Track A Pillar #1: Binding & Passing Living Writ Inscriptions ---

  fevered_clause: {
    presentation: { counter: 'indictments' },
    id: 'fevered_clause', name: 'Fevered Clause',
    description: 'Press again on a foe already under this Art’s periodic effect to spend time remaining and advance its next beat. This press has its own four-second cooldown and works while the Art recharges.',
    color: '#ffe468', requiresMechanisms: ['periodicWarrant'], feveredClause: true,
    mods: [], weight: 5, minDropLevel: 5,
  },

  double_indictment: {
    id: 'double_indictment', name: 'Double Indictment',
    description: 'Bind two different enemies with separate casts. While close, a quarter of this Art’s hit or periodic damage against either bearer travels to the other.',
    color: '#f5b858', requiresMechanisms: ['countersealable'], counterseal: true,
    mods: [], weight: 5, minDropLevel: 8,
  },

  codicil_array: {
    presentation: { counter: 'codices' },
    id: 'codicil_array', name: 'Open Codicil',
    description: 'At capacity, one paid cast can wait on the ground as a folded sheet. When a slot opens, the sheet becomes the placement with its full lifetime.',
    color: '#d8b4f8', requiresMechanisms: ['queuePlacement'], codicil: true,
    mods: [], weight: 5, minDropLevel: 6,
  },

  severance_toll: {
    id: "severance_toll", name: "Severance Toll",
    description: "When this effect leaves its bearer, or its construct is spent or repositioned, a split wax seal remains for 3 seconds. The next enemy to cross it takes a character-level-scaling hit. One armed seal per source.",
    color: "#ff9658", requiresMechanisms: ["departureSeal"],
    splitSeal: true,
    mods: [],
    minDropLevel: 7,
    weight: 5,
  },

  bailiffs_hand: {
    id: 'bailiffs_hand', name: 'Bailiff’s Hand',
    description: 'A direct hit from another Art sends loose scrolls after the struck spot once. Placed constructs creep a short distance toward the spot with each new hit.',
    color: '#7ce4f8', requiresMechanisms: ['constructOrWrit'], bailiff: true,
    mods: [], weight: 5, minDropLevel: 5,
  },

  summary_judgment: {
    id: "summary_judgment", name: "Summary Judgment",
    description: "When one of your hostile timed effects ends on a living foe, its seal opens briefly. Strike it with this Art for a character-level-scaling bonus hit and heavy Poise damage.",
    color: "#ffe89a", requiresMechanisms: ["verdictStrike"],
    verdict: true,
    mods: [],
    minDropLevel: 7,
    weight: 5,
  },

  concurrent_warrants: {
    id: "concurrent_warrants", name: "Concurrent Warrants",
    description: "A second scroll of this same Art can bind to an enemy already bearing it, using a slot and keeping its own clock. Inscribed Arts deal 15% less damage.",
    color: "#f1b274", requiresMechanisms: ["writ"],
    sameWrit: true,
    mods: [mod('damage', 'more', -0.15)],
    perLevel: [mod('damage', 'more', 0.01)],
    minDropLevel: 6,
    weight: 5,
  },

  letters_patent: {
    id: 'letters_patent', name: 'Letters of Succession',
    description: 'Hit another nearby foe directly with a different Art to name it successor. After a short visible delay the nearest eligible bound scroll passes to it, keeping its remaining time.',
    color: '#a2dcb1', requiresMechanisms: ['writ'], successor: true,
    mods: [], weight: 5, minDropLevel: 7,
  },

  process_wire: {
    id: "process_wire", name: "Process Wire",
    description: "When this effect jumps between its targets it leaves a wire along the crossing for 2 seconds. The first enemy to cross the wire snaps it for a character-level-scaling hit.",
    color: "#e4aa86", requiresMechanisms: ["jumpEffect"],
    passWire: true,
    mods: [],
    minDropLevel: 7,
    weight: 5,
  },

  // --- Track A Pillar #2: Glassworks of the Speculum (Catoptric & Dioptric Optics) Inscriptions ---

  polished_quicksilver: {
    id: 'polished_quicksilver', name: 'Polished Quicksilver',
    description: "One randomly oriented face of the placed construct catches one of your projectiles. After a bank the silver dulls for 2 seconds.",
    color: '#a8f0ff', requiresMechanisms: ['glasswork:fixture'],
    polishedFace: true, mods: [],
    weight: 5, minDropLevel: 5,
  },
  birefringent_cut: {
    id: 'birefringent_cut', name: 'Birefringent Cut',
    description: "After its first pierce, the projectile separates into two parallel shafts. Each carries 15% of its impact damage and the remaining pierce and reach.",
    color: '#dcb8ff', requiresMechanisms: ['glasswork:cut'],
    parallelCut: true, mods: [],
    weight: 4, minDropLevel: 7,
  },
  observatory_array: {
    id: "observatory_array", name: "Observatory Array",
    description: "Two nearby aimed constructs share a sightline. A foe crossing it draws a character-level-scaling sentry glint and sights the next shot from the pair. Each line can fire once per second.",
    color: "#9ad8ff", requiresMechanisms: ["glasswork:array"],
    sightlineArray: true,
    mods: [],
    minDropLevel: 6,
    weight: 5,
  },
  collimated_beam: {
    id: 'collimated_beam', name: 'Collimated Aperture',
    description: "The beam narrows along its path. Hits scale smoothly from 85% strength at the source to 115% at full reach, including through mirrors.",
    color: '#ffe484', requiresMechanisms: ['beam'],
    collimation: true, mods: [],
    weight: 5, minDropLevel: 6,
  },
  catoptric_volley: {
    id: 'catoptric_volley', name: 'Catoptric Ricochet',
    description: "During this cast, see the angles where the shot will bank off terrain or your mirrors. Gain one terrain bounce. After banking, the shot may strike a previously pierced enemy once at 40% impact strength.",
    color: '#94f2ff', requiresMechanisms: ['strikes', 'flight:mints'],
    bankGuide: true, mods: [mod('projBounce', 'flat', 1)],
    weight: 5, minDropLevel: 7,
  },
  solar_aperture: {
    id: "solar_aperture", name: "Solar Aperture",
    description: "Shooting through your stationary construct sets a focal ember on the outgoing line for 2 seconds. Pass a different shot through the ember to ignite a character-level-scaling Fire burst.",
    color: "#ffc66d", requiresMechanisms: ["glasswork:solar"],
    focalEmber: true,
    mods: [],
    minDropLevel: 6,
    weight: 5,
  },
  glint_transom: {
    id: "glint_transom", name: "Glint Transom",
    description: "When a projectile passes through its caster’s construct, the construct fires a character-level-scaling Lightning glint at a nearby enemy, once every 1.5 seconds. Socket into the projectile or construct.",
    color: "#d8ffff", requiresMechanisms: ["glasswork:bore"],
    glintBore: true,
    mods: [],
    minDropLevel: 6,
    weight: 5,
  },

  // --- Track A Pillar #3: Strings of the Bone Armature (Proxy-Casting Figures) ---

  gilded_crux: {
    id: 'gilded_crux', name: 'Gilded Eyelet',
    description: 'Cross an inscribed cord to pin a golden eyelet at your feet. The cord bends through it as its ends move. Crossing again moves the pin.',
    color: '#e8c478', requiresMechanisms: ['riggableCord'], cordEyelet: true, mods: [],
    weight: 5, minDropLevel: 5,
  },
  twin_strings: {
    id: "twin_strings", name: "Twin-Crux Rigging",
    description: "Place one additional construct, and deal 12% less damage. Recast at capacity to move the lead construct to your mark while each partner follows into the place its predecessor just left.",
    color: "#d8b494", requiresMechanisms: ["riggedPlacement"],
    snakeRig: true,
    mods: [mod('constructMaxCount', 'flat', 1), mod('damage', 'more', -0.12)],
    perLevel: [mod('damage', 'more', 0.01)],
    minDropLevel: 7,
    weight: 4,
  },
  razor_catenary: {
    id: 'razor_catenary', name: 'Barbed Catenary',
    description: 'Barbs growing along the cord catch and slow enemies. A caught enemy stays in contact with the cord. Pulling the barb free deals physical damage. Torn barbs regrow after 2 seconds.',
    color: '#e47a6a', requiresMechanisms: ['riggableCord'], cordBarbs: true, mods: [],
    weight: 5, minDropLevel: 6,
  },
  long_skein: {
    id: 'long_skein', name: 'Long-Skein Spool',
    description: 'Moving an end or bending the cord leaves slack behind for 1.3 seconds. Enemies can still touch the old lengths, which share the live cord’s damage cadence.',
    color: '#c8d8f0', requiresMechanisms: ['riggableCord'], trailingSkein: true, mods: [],
    weight: 5, minDropLevel: 5,
  },
  ventriloquist_rig: {
    id: 'ventriloquist_rig', name: "Ventriloquist's Rig",
    description: 'Aim at one of your constructs to cast from it toward a nearby foe at 20% less damage. The chosen construct survives. Each other Porcelain Manikin spends itself to repeat a redirected spell there. Adds 2 seconds of cooldown.',
    color: '#d4a8f8', requiresTags: ['spell', 'attack'],
    excludeTags: ['armature', 'movement', 'aura', 'summon', 'construct', 'minion'],
    requiresMechanisms: ['armatureProjectable'], chosenProxy: true,
    mods: [mod('addedCooldown', 'flat', 2)], weight: 4, minDropLevel: 7,
  },
  quicksilver_joints: {
    id: 'quicksilver_joints', name: 'Quicksilver Joints',
    description: 'Aim at a construct or minion from this Art and hold its meta command to pull it after your cursor. It strikes enemies it crosses. Release to leave it in place. Silver Leading has a 12-second cooldown.',
    color: '#b8e8f0', requiresMechanisms: ['puppetSubject'],
    meta: { skillId: 'silver_leading', label: 'Silver Leading' }, mods: [],
    weight: 5, minDropLevel: 6,
  },

  // --- Track A Pillar #4: Irons of the Telluric Compass Inscriptions ---

  lodestar_coil: {
    id: 'lodestar_coil', name: 'Lodestar Winding',
    description: 'Aim two casts within 64 units of one another in 2 seconds to collapse a lodestar. Aim this spell within 64 units of the collapsed lodestar within 4 seconds for triple projectile speed. A distant third cast starts a new cadence.',
    color: '#88c4ff', requiresTags: ['spell'], requiresMechanisms: ['projectileFlight'], coilCadence: true,
    mods: [], weight: 5, minDropLevel: 4,
  },
  coercive_flux: {
    id: 'coercive_flux', name: 'Coercive Induction',
    description: 'A foe displaced by this Art draws nearby enemies along its path. The first bodies it physically crosses inherit part of its remaining shove.',
    color: '#ffaa58', excludeTags: ['minion'], requiresMechanisms: ['shove'], carryImpulse: true,
    mods: [], weight: 5, minDropLevel: 5,
  },
  voltaic_arc_gap: {
    id: "voltaic_arc_gap", name: "Spark-Gap Condenser",
    description: "A hit leaves a spark at the impact for 3 seconds. Strike the spark with predominantly Lightning damage to draw in nearby foes and deal a character-level-scaling Lightning hit.",
    color: "#ffe07a", requiresMechanisms: ["strikes"],
    sparkGap: true,
    mods: [],
    minDropLevel: 5,
    weight: 5,
  },
  wide_meridian: {
    id: 'wide_meridian', name: 'Wide Meridian',
    description: 'Stretch the field along your aim and squeeze it from the sides as it opens. This reshapes the whole field, including a sigil’s corners or an unwinding ribbon. Brief bursts stretch before striking.',
    color: '#a6d8ff', requiresMechanisms: ['areaMorph'], fieldMorph: { stretch: { along: 2.1, across: .24 } },
    mods: [], weight: 5, minDropLevel: 5,
  },
  counterwound_ribbon: {
    id: 'counterwound_ribbon', name: 'Counterwound Ribbon',
    description: 'Anchor a coiled ribbon where the Art lands. Its outer edge unrolls in one random direction while the core stays planted. Only the ribbon strikes. Square and Triangle Sigils shape the coil.',
    color: '#cfad84', requiresMechanisms: ['areaMorph'], fieldMorph: { unwind: { turns: 3, length: 3.3 } },
    mods: [], weight: 5, minDropLevel: 5,
  },
  bipolar_imprint: {
    id: "bipolar_imprint", name: "Resonant Imprint",
    description: "Apply the same debuff three times in succession to one foe with this Art to cause a character-level-scaling collapse of the debuff’s damage type. Another debuff or another Art applying a debuff breaks the sequence.",
    color: "#d8b4ff", requiresMechanisms: ["hostileImprint"],
    fluxImprint: true,
    mods: [],
    minDropLevel: 6,
    weight: 4,
  },
  twin_terrellas: {
    id: 'twin_terrellas', name: 'Twin-Sphere Gimbal',
    description: 'Place two inscribed constructs within 110 units and 8 seconds of one another to open a rail gate for 4 seconds. Projectiles from either side slow on entry and accelerate to triple speed on exit.',
    color: '#90d0ff', requiresMechanisms: ['placedConstruct'], railGate: true,
    mods: [], weight: 4, minDropLevel: 7,
  },

  // --- Reins of the Caparison (Cavalry & Howdah-Golem Inscriptions) ----------

  scale_peytral: {
    id: 'scale_peytral', name: "Scale Peytral", color: '#d8a85c',
    description: 'Your bonded companion takes 10% of your life wounds and has 20% less maximum life. A summoned steed instead trades 20% of its ride time for 10 additional percentage points of interception.',
    requiresMechanisms: ['saddleHost:armour'],
    peytral: true,
    mods: [], weight: 5, minDropLevel: 3,
  },

  spurred_cantle: {
    id: 'spurred_cantle', name: "Rowel Spurs", color: '#e8bc6a',
    description: 'Reuse this movement or mount Art once during the first 3 seconds of its cooldown. The second use costs its normal resources.',
    requiresMechanisms: ['saddleHost:movement', 'cooldown'],
    rowel: true,
    mods: [], weight: 6, minDropLevel: 2,
  },

  gilded_stirrups: {
    id: 'gilded_stirrups', name: "Gyroscopic Stirrups", color: '#f0d488',
    description: 'Double your weight while winding up or channeling this strike. Shoves move you less and weaker foes cannot grapple you.',
    requiresMechanisms: ['saddleHost:strike'],
    castBallast: true,
    mods: [], weight: 5, minDropLevel: 4,
  },

  ironshod_trample: {
    id: "ironshod_trample", name: "Caltrop Horseshoes",
    description: "Scatter caltrops along your movement path or behind your mount as you ride (fits a bonded companion with Outrider’s Bridle). Each lasts 4 seconds; the first enemy to step on it takes character-level-scaling Physical damage and is slowed.",
    color: "#c88c4e", requiresMechanisms: ["saddleHost:horseshoes"],
    shoeCaltrops: true,
    mods: [],
    minDropLevel: 4,
    weight: 5,
  },

  outrider_reins: {
    id: 'outrider_reins', name: "Outrider's Bridle", color: '#e0c07c',
    description: 'When your bonded companion revives, it rushes from its body to meet you. Ride it for 4.5 seconds. You still take hits. Its revival shelter protects the companion, including wounds shared by Scale Peytral.',
    requiresMechanisms: ['saddleHost:bond'],
    revivalBridle: true,
    mods: [], weight: 4, minDropLevel: 6,
  },

  howdah_pulpit: {
    id: "howdah_pulpit", name: "Twin-Seat Howdah",
    presentation: {"counter":"howdahs"},
    description: "Each completed projectile attack has a 25% chance to call a character-level-scaling crossbow shot through your position (inheriting compatible projectile inscriptions). A ridden steed carries a gunner; between rides, a bridled companion can call bolts with its own projectile attacks.",
    color: "#d27c44", requiresMechanisms: ["saddleHost:gunner"],
    caparisonOutrider: {"extraSeats":1,"outriderId":"caparison_arbalist"},
    mods: [],
    minDropLevel: 7,
    weight: 4,
  },

  // --- Scales of the Syzygy (Horological Duality & Eclipse Inscriptions) ------

  lead_pendulum: {
    id: "lead_pendulum", name: "Hooked Star",
    description: "Casting the Art has a 30% chance to sling a star behind your shoulder and around into your aim. The first enemy in its path takes character-level-scaling Lightning damage.",
    color: "#ffd06b", excludeTags: ["aura"],
    hookedStar: true,
    mods: [],
    minDropLevel: 2,
    weight: 6,
  },

  verge_escapement: {
    id: 'verge_escapement', name: 'Verge Escapement',
    description: 'A projectile that reaches the end of its flight untouched hangs for one second. An enemy touching it takes the hit and releases its payload. Returning shots pause at their turning point before flying home.',
    color: '#e8c488', requiresMechanisms: ['projectileFlight'], vergePause: true, mods: [], weight: 5, minDropLevel: 3,
  },

  diamond_ring_corona: {
    id: "diamond_ring_corona", name: "Baily's Corona",
    description: "Bright beads form on the rim. Crossing a bead breaks it for character-level-scaling damage in the strongest damage type of the Art. Each bead grows back after 2 seconds while the rim persists.",
    color: "#ffe89c", requiresMechanisms: ["beadedRim"],
    coronaBeads: true,
    mods: [],
    minDropLevel: 4,
    weight: 5,
  },

  prolonged_totality: {
    id: 'prolonged_totality', name: 'Sustained Totality',
    description: 'When a damaging field would fade, spend mana to keep its normal ticks going for up to twice its original duration again. Upkeep rises from one to five mana per second per field. The field ends when you cannot pay.',
    color: '#9ec4ff', requiresMechanisms: ['tickingGround'], fieldSustain: true, mods: [], weight: 5, minDropLevel: 4,
  },

  vesper_pendulum: {
    id: 'vesper_pendulum', name: 'Horologe Escapement',
    description: 'Your strongest damage type winds the pendulum. Cold and chaos grant Lunar corona. Physical, fire and lightning grant Solar. Slower strikes grant more, up to 15 corona once per half second. These Arts can release a banked Equinox.',
    color: '#f2b866', excludeTags: ['syzygy', 'aura', 'summon', 'minion', 'construct'],
    requiresMechanisms: ['strikes', 'activeStrike'], grantsTags: ['syzygy'],
    mods: [mod('escapementBridge', 'flat', 1)], weight: 4, minDropLevel: 5,
  },

  bimetallic_coil: {
    id: "bimetallic_coil", name: "Bimetallic Collider",
    description: "Alternate half-speed and 50% faster shots. The faster shot seeks its partner; they spiral together and fuse into one larger projectile dealing 130% more single-shot hit damage (+15% net over two shots), aimed at a nearby enemy.",
    color: "#b8d6ff", requiresMechanisms: ["projectileFlight"],
    colliderPair: true,
    mods: [],
    minDropLevel: 6,
    weight: 4,
  },

  // --- Track A Pillar #7: Glasshouses of the Cultivar (Alchemical Arboriculture) ---

  forcing_bell: {
    id: "forcing_bell", name: "Glasshouse Cloche",
    description: "Inscribed Arts gain stage progress 35% faster and have 18% stronger growth effects, but last 20% less time.",
    color: "#9ee27a", requiresTags: [], requiresMechanisms: ["stagedObject"],
    mods: [mod('stageProgressRate', 'increased', 0.35), mod('stageEffect', 'increased', 0.18), mod('effectDuration', 'more', -0.2)],
    perLevel: [mod('stageProgressRate', 'increased', 0.03)],
    minDropLevel: 2,
    weight: 6,
  },

  scion_wax: {
    id: "scion_wax", name: "Grafting Wax",
    description: "Constructs created by inscribed Arts are coated in a Waxy Shell granting massive character-level-scaling Armor and 50% hit damage reduction for 4 seconds or the first 3 hits taken. If the Waxy Shell is destroyed, it ejects Wax Shrapnel dealing character-level-scaling Physical/Fire damage around the construct.",
    color: "#ffd06e", requiresTags: ["construct", "totem", "cultivar"], requiresMechanisms: ["construct"],
    grantsTags: ["aoe", "fire", "duration"],
    mods: [mod('waxyShellArmor', 'flat', 150), gaugeMod('waxyShellArmor', 'flat', 18, 'level'), mod('waxyShellShrapnel', 'flat', 7), gaugeMod('waxyShellShrapnel', 'flat', 1.15, 'level')],
    perLevel: [mod('waxyShellShrapnel', 'flat', 2), mod('waxyShellArmor', 'increased', 0.15)],
    minDropLevel: 3,
    weight: 6,
  },

  runner_rhizome: {
    id: "runner_rhizome", name: "Creeping Stolon",
    description: "Stationary objects grow branching ground runners that prick enemies crossing them for character-level-scaling damage. Older growth stages send out runners more often. Costs 12% more mana.",
    color: "#7cd488", requiresTags: [], requiresMechanisms: ["stationaryObject"],
    mods: [mod('stolonDamage', 'flat', 4.5), gaugeMod('stolonDamage', 'flat', 0.65, 'level'), mod('manaCost', 'more', 0.12)],
    perLevel: [mod('stolonDamage', 'flat', 1.5)],
    minDropLevel: 4,
    weight: 5,
  },

  thorned_bark: {
    id: "thorned_bark", name: "Heartwood Bark",
    description: "Every 3–5 seconds, the object sheds pollen: nearby allied objects gain a quarter stage and nearby allies and constructs recover character-level-scaling Life. Costs 12% more mana.",
    color: "#b8d868", requiresTags: [], requiresMechanisms: ["stationaryObject"],
    mods: [mod('heartwoodHeal', 'flat', 3.5), gaugeMod('heartwoodHeal', 'flat', 0.55, 'level'), mod('manaCost', 'more', 0.12)],
    perLevel: [mod('heartwoodHeal', 'flat', 1)],
    minDropLevel: 4,
    weight: 5,
  },

  epiphyte_spores: {
    id: "epiphyte_spores", name: "Epiphyte Seed-Coat",
    description: "Grants the Cultivar tag to inscribed striking attacks and spells, giving +25% chance to dust struck foes with Spore-Pollinated and germinating volatile Epiphyte Spore-Pods on hit (1.4s cooldown) that burst in your skill's element while nourishing nearby Cultivars, at 15% more mana cost.",
    color: "#8ee674", requiresTags: ["attack","spell"], excludeTags: ["aura","summon","minion","construct"], requiresMechanisms: ["strikes"],
    grantsTags: ["cultivar", "aoe"],
    mods: [mod('verdantGraft', 'flat', 1), mod('apply_spore_pollinated', 'flat', 0.25), mod('manaCost', 'more', 0.15)],
    perLevel: [mod('apply_spore_pollinated', 'flat', 0.02)],
    minDropLevel: 5,
    weight: 4,
  },

  alchemical_mulch: {
    id: "alchemical_mulch", name: "Symbiotic Foliar Feed",
    description: "Passing projectiles imprint their strongest damage type on allied lingering fields and Cultivars. Physical restores the original working. Elemental Conduction draws the old element before the exchange.",
    color: "#a8f08e", requiresTags: ["projectile"], requiresMechanisms: ["projectileFlight"],
    mods: [mod('foliarExchange', 'flat', 1), mod('manaCost', 'more', 0.1)],
    perLevel: [mod('manaCost', 'increased', -0.01)],
    minDropLevel: 6,
    weight: 4,
  },

  dehiscent_husk: {
    id: "dehiscent_husk", name: "Dehiscent Husk",
    description: "When the inscribed entity dies or expires, its husk splits. Allied objects within the seedfall gain half a stage.",
    color: "#dbbf6a", requiresTags: [], requiresMechanisms: ["timedObject"],
    mods: [mod('huskGrowth', 'flat', 0.5), mod('manaCost', 'more', 0.12)],
    perLevel: [mod('huskGrowth', 'flat', 0.02)],
    minDropLevel: 5,
    weight: 5,
  },

  taproot_prowler: {
    id: "taproot_prowler", name: "Prowling Taproot",
    description: "A stationary object anchors a hunting root that briefly pursues nearby prey underground, then erupts in a character-level-scaling burst of Physical damage. Costs 12% more mana.",
    color: "#a17751", requiresTags: [], requiresMechanisms: ["stationaryObject"],
    mods: [mod('taprootDamage', 'flat', 8), gaugeMod('taprootDamage', 'flat', 1.15, 'level'), mod('manaCost', 'more', 0.12)],
    perLevel: [mod('taprootDamage', 'flat', 2)],
    minDropLevel: 6,
    weight: 4,
  },

  // --- Track A Pillar #8: Vessels of the Leyden-Aegis (Catch & Re-Fire) ------

  vacuum_aperture: {
    id: "vacuum_aperture", name: "Vacuum Aperture",
    description: "On release, draw nearby foes inward through the space outside the strike’s arc. Enemies inside the swing are untouched by the pull.",
    color: "#74c9cc", requiresMechanisms: ["martialStrike"],
    vacuumAperture: true, mods: [],
    weight: 5, minDropLevel: 3,
  },
  overcharged_filament: {
    id: "overcharged_filament", name: "Reversing Filament",
    description: "The object or held Overcharge starts at maximum stage and unwinds at triple stage speed. Overcharge loses its first stage after a brief release window. Adds 3 seconds of cooldown.",
    color: "#d1a8f4", requiresMechanisms: ["stagedObject"],
    inverseStages: true, mods: [mod('addedCooldown', 'flat', 3)],
    weight: 5, minDropLevel: 3,
  },
  auxiliary_jar_rack: {
    id: "auxiliary_jar_rack", name: "Reserve Vessel",
    description: "Resolve charge consumption with a minimum of one effective charge. A one-charge requirement can be met from empty. Using the reserve from empty puts this Art on cooldown for at least 8 seconds.",
    color: "#b9e0c8", requiresMechanisms: ["chargeConsumer"],
    chargeFloor: true, mods: [],
    weight: 5, minDropLevel: 4,
  },
  dielectric_lining: {
    id: "dielectric_lining", name: "Dielectric Lining",
    description: "Deal 35% less lightning hit damage. Gain Ward equal to 8% of the lightning damage actually inflicted.",
    color: "#92bcfb", requiresMechanisms: ["strikes"],
    lightningWard: .08, mods: [],
    weight: 5, minDropLevel: 4,
  },
  vortex_guard_rim: {
    id: "vortex_guard_rim", name: "Drifting Guard-Rim",
    description: "A strike leaves a translucent half-ring nearby for 0.8 seconds (once every 1.6 seconds). Hostile shots crossing its edge lose character-level-scaling hit damage.",
    color: "#9df3d4", requiresMechanisms: ["martialStrike"],
    guardRim: true,
    mods: [],
    minDropLevel: 5,
    weight: 4,
  },
  galvanic_refirer: {
    id: "galvanic_refirer", name: "Galvanic Kata",
    description: "Enter two numbered binds during the cast. No inputs give a jab, one gives two jabs, and both give a jab and sweeping kick into the original Art. Native forms add two inputs and finish the full chain with their own strike.",
    color: "#ffb574", requiresMechanisms: ["martialStrike:chain"],
    martialChain: true, mods: [],
    weight: 4, minDropLevel: 5,
  },
  meridian_sight: {
    id: "meridian_sight", name: "Meridian Sight",
    description: "Keep a foe in sight within 300 units for 2 seconds to reveal a chi point on its body. Clip the marked point with this Art to deal character-level-scaling Physical rupture damage, then study the target again.",
    color: "#ffeeb3", requiresMechanisms: ["martialStrike:chi"],
    chiPoint: true,
    mods: [],
    minDropLevel: 6,
    weight: 4,
  },
  ...ULTIMATE_SUPPORTS,
};

for (const def of Object.values(SUPPORTS)) {
  if (def.mods.some(m => m.stat === 'orbOnHit_life' || m.stat === 'orbOnHit_mana')) {
    def.description += ORB_HIT_CADENCE_TEXT;
  }
}

export const SUPPORT_LIST: SupportDef[] = Object.values(SUPPORTS);

// THE WORN GRAFT stat family (engine/skills.ts slotGraftStat, injected at
// World.recalcSeat): one registered stat per (bar seat × cataloged gem), so
// affix/unique/vestige lines validate, label and clamp like any other stat —
// the orbs.ts family-registration loop, on the gem shelf. Value = granted
// gem LEVEL; a new support becomes worn-graftable the moment it registers.
for (const d of SUPPORT_LIST) {
  for (let s = 1; s <= BAR_SLOTS; s++) {
    STAT_DEFS[slotGraftStat(s, d.id)] = {
      label: `${d.name} Inscription (Art Slot ${s})`, base: 0, min: 0, max: MAX_SUPPORT_LEVEL,
    };
  }
}

/** Weighted random support for monster drops. */
export function rollSupportDrop(rand01: number): SupportDef {
  const total = SUPPORT_LIST.reduce((s, d) => s + d.weight, 0);
  let roll = rand01 * total;
  for (const d of SUPPORT_LIST) {
    roll -= d.weight;
    if (roll <= 0) return d;
  }
  return SUPPORT_LIST[SUPPORT_LIST.length - 1];
}
