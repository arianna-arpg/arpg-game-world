import { writStageCap } from '../engine/writs';
// ---------------------------------------------------------------------------
// GRAFT READ-SITES — the one registry of "where the engine actually reads a
// support payload". A support's only socket gate is its tag lists, but many
// payloads are read only inside specific delivery branches of the cast
// pipeline — SkillTag (the socket currency) and delivery.type (the execution
// branch) are independent axes, so a gem can socket cleanly yet graft a
// payload whose read-site the host's delivery never reaches: a SILENT no-op.
//
// Two consumers, one truth:
//   - src/data/validate.ts — the boot-time warning sweep (per-graft, catalog-
//     wide, loud at every boot).
//   - src/sim/compat.ts — the skill × support interaction matrix (annotates
//     INERT runtime findings with the read-site that explains them).
//
// Every row names its engine read-site so drift is findable. Extend the map
// whenever a new delivery-scoped graft or stat ships. A broad-by-design gate
// no longer forces a payload to stay unrowed (2026-07-28): a (support × row)
// pair measured inert-broad and ACCEPTED as a design debt is adjudicated IN
// DATA — the row's `inertOk` ledger — and the boot sweep collapses those
// into one counted summary line while any unadjudicated pair stays loud and
// individually named. Payloads with no delivery scope at all (gather,
// guardCast, …) stay unrowed — see the trailing commentary.
// ---------------------------------------------------------------------------

import type { Delivery, SkillDef, SupportDef } from '../engine/skills';

type DeliveryType = Delivery['type'];

export type GraftReadRow = {
  /** Delivery branches whose execution actually reads the payload. */
  deliveries: DeliveryType[];
  /** Read-sites BEYOND the delivery switch (fx zones, pylon auras, linger
   *  fields) — the per-def false-positive escape hatch. */
  defReads?: (def: SkillDef) => boolean;
  /** Where the engine reads it — quoted in warnings as the fix-it trail. */
  site: string;
  /** THE ADJUDICATED-INERT LEDGER (2026-07-28 — the support_matrix.json
   *  idiom carried on the registry row): (support × this row) pairs whose
   *  inert breadth was MEASURED, judged a deliberate design debt (a theme
   *  tag wider than the read-site, a documented engine hole), and accepted.
   *  The boot sweep (src/data/validate.ts) collapses adjudicated pairs into
   *  ONE counted summary line — an unadjudicated pair stays loud and
   *  individually named, so a fresh genuine finding can never drown — and
   *  audits the ledger right back: an entry naming an unknown support, a
   *  support that no longer carries the payload, or a pair with no inert
   *  fits left is STALE and warns until removed. Catalog-sweep scope only;
   *  the monster-grant lane still audits its authored pairs one by one.
   *  Every entry carries its WHY — the adjudication is the record. */
  inertOk?: { support: string; why: string; since: string }[];
} & (
  | { kind: 'graft'; key: keyof SupportDef }  // a structured SupportDef field
  | { kind: 'stat'; key: string }             // a stat carried in mods/perLevel
);

/** The def's OWN data carries a stat (innate, growth, or threshold mods) —
 *  reads gated on stats rather than deliveries honor it (a cone with an
 *  innate lingerField genuinely reads aoeShape for the field it drops). */
export const defCarriesStat = (def: SkillDef, stat: string): boolean =>
  (def.innateMods ?? []).some(m => m.stat === stat)
  || (def.leveling?.perLevel ?? []).some(m => m.stat === stat)
  || (def.thresholds ?? []).some(t => t.mods.some(m => m.stat === stat));

// THE HIT-RIDER FAMILIES (apply_* chances, hit/kill procs, orbOnHit_*,
// added damage, crit, leech, knockback) read at ONE site — resolveHit —
// and are gated by the 'strikes' MECHANISM (SUPPORT_MECHANISMS, the
// structural floor: never-hitting hosts refuse honestly, and the refusal
// self-lifts when any strike-granting graft stands a hit up). They carry
// no rows here BECAUSE the floor already keeps their fit census honest;
// the PROMOTION CATALOG (each family's read-site extension — aura-carried
// afflictions pulsing their socketed chances, mark-counted hits crediting
// the curse, detonator mods riding the detonated packet) lives with the
// mechanism's doc and lands family by family as designed features.
export const GRAFT_READ_SITES: GraftReadRow[] = [
  {
    kind: 'graft', key: 'birth',
    // THE CLUTCH FABRIC (engine/clutch.ts): read ONCE per delivery at its
    // landing site through instanceBirth — storm strike detonations,
    // projectile flight ends, ground targets. The 'landing' mechanism
    // already gates the gem's census to exactly these shapes.
    deliveries: ['projectile', 'storm', 'ground'],
    site: 'World.birthAt (landing sites: storm strike detonations, flight ends, ground targets)',
  },
  {
    kind: 'stat', key: 'aoeShape',
    // 2026-07-21 (the sigil-on-the-swing pass): MELEE joined the read —
    // the plain swing re-geometries through inAoe when a sigil overrides
    // the shape (square = the surround slam covering corners, triangle =
    // the pointed wedge; whirling's spin still refuses melee by tags).
    // 2026-07-22 (minter round 2): CONES joined with INVERTED figures
    // (square = the near-corner-filled rectangle, triangle = widest at
    // the caster's feet), LEAPS wear the slam grammar at the landing,
    // and exploding PROJECTILE bursts orient the sigil along the flight
    // (the defReads escape — plain flights read nothing).
    deliveries: ['nova', 'ground', 'storm', 'aura', 'detonateProjectile', 'melee', 'cone', 'leap'],
    defReads: def => (def.delivery.type === 'construct' && !!def.delivery.aura)
      || (def.delivery.type === 'projectile' && !!def.delivery.explode)
      || !!def.writ
      || !!def.optic
      || !!def.armature
      || !!def.telluric
      || def.syzygy?.kind === 'orrery'
      || (!!def.cultivar && ['bulb', 'espalier', 'censer'].includes(def.cultivar.kind))
      || def.leyden?.kind === 'bell'
      || def.effects.some(e => e.type === 'spawnZone' || e.type === 'writRevoke' || e.type === 'opticConvergence' || e.type === 'armatureCommand' || e.type === 'telluricCommand' || e.type === 'caparisonCommand' || e.type === 'syzygyCommand' || e.type === 'cultivarCommand' || e.type === 'leydenCommand')
      || defCarriesStat(def, 'lingerField'),
    site: 'area-shape queries (novas, ground zones, storms, auras, linger fields, melee swings)',
    inertOk: [
      { support: 'square_sigil', why: `the 'aoe' theme gate admits deliveries that never run a drawn shape query (plain flights, target zaps, self bursts) — the radius rider still lands; partial by design`, since: '2026-07-28' },
      { support: 'triangle_sigil', why: `same broad 'aoe' gate as square_sigil — no shape query on the remaining fits; the 10% increased area of effect still lands (partial by design)`, since: '2026-07-28' },
    ],
  },
  {
    kind: 'stat', key: 'aoeScatter',
    deliveries: ['nova', 'ground', 'storm', 'detonateProjectile', 'melee', 'cone', 'leap'],
    defReads: def => (def.delivery.type === 'projectile' && !!def.delivery.explode)
      || !!def.writ
      || !!def.optic
      || !!def.armature
      || !!def.telluric
      || def.syzygy?.kind === 'orrery'
      || (!!def.cultivar && ['bulb', 'espalier', 'censer'].includes(def.cultivar.kind))
      || def.leyden?.kind === 'bell'
      || def.effects.some(e => e.type === 'writRevoke' || e.type === 'opticConvergence' || e.type === 'armatureCommand' || e.type === 'telluricCommand' || e.type === 'caparisonCommand' || e.type === 'syzygyCommand' || e.type === 'cultivarCommand' || e.type === 'leydenCommand'),
    site: 'spawnAftershocks (nova bursts, exploding/pulsing zones, storm strikes, melee swings, cone waves, leaps, exploding flights)',
    inertOk: [
      { support: 'aftershocks', why: `the 'aoe' theme gate spans non-exploding flights/self/target deliveries that spawnAftershocks never reads`, since: '2026-07-28' },
    ],
  },
  {
    // THE DEPARTURE SPLASH (THE SCALD KIT K2 — the Afterspray support):
    // moveExplode's one-ended sibling, read at World.moveBlast with phase
    // 'depart'. The three departures the engine actually pays: a dash's
    // launch, a blink's vanish-point, a leap's take-off. Deliberately NOT
    // the arrival (that is moveExplode's whole lane) and not the
    // movement-TAGGED bodies that never travel — the moveTrail row below
    // names that same residue.
    kind: 'stat', key: 'departSplash',
    deliveries: ['dash', 'blink', 'leap'],
    defReads: def => def.effects.some(e => e.type === 'armatureCommand' && e.mode === 'transpose')
      || def.effects.some(e => e.type === 'caparisonCommand'),
    site: 'World.moveBlast(phase: \'depart\') — the dash launch, the blink vanish-point, the leap take-off',
    inertOk: [
      { support: 'afterspray', why: `movement-TAGGED bodies that do not themselves travel (temporal_pad, gate_shift, mark, gyre_hurl) — the same residue the moveTrail row names; the 'aoe' grant still lands for the gems beside it`, since: '2026-08-21' },
    ],
  },
  {
    kind: 'stat', key: 'moveTrail',
    deliveries: ['dash', 'blink', 'leap', 'self'],
    defReads: def => def.effects.some(e => (e.type === 'armatureCommand' && e.mode === 'transpose') || e.type === 'caparisonCommand'),
    // 2026-07-22: dash odometers, blink departure+arrival, leap launch+
    // landing, and the WALKING trail on self movement buffs (stealth's
    // burning wake — dies with the buff). Residue: movement-tagged
    // constructs/marks (temporal_pad, mark) travel nothing themselves.
    site: 'the travel grammars (dash odometer, blink ends, leap footprints, the walking trail on movement buffs)',
    inertOk: [
      { support: 'fire_walker', why: `movement-TAGGED bodies that do not themselves travel (temporal_pad, gate_shift, mark, gyre_hurl) — the residue this row's comment names; the addedFire rider still lands`, since: '2026-07-28' },
    ],
  },
  // 2026-07-21 (the aftermath minter — the cascade family beyond ground):
  // instantaneous area deliveries mint their sequels as zones off the
  // strike area, so the ground disciplines read on bursts and swings too.
  {
    kind: 'graft', key: 'cascade',
    deliveries: ['ground', 'nova', 'melee', 'detonateProjectile', 'cone', 'leap'],
    defReads: def => def.optic?.kind === 'lens'
      || !!def.armature
      || def.syzygy?.kind === 'orrery'
      || (!!def.cultivar && ['bulb', 'espalier', 'censer'].includes(def.cultivar.kind))
      || def.leyden?.kind === 'bell'
      || def.effects.some(e => e.type === 'writRevoke' || e.type === 'opticConvergence' || e.type === 'armatureCommand' || e.type === 'caparisonCommand' || e.type === 'syzygyCommand' || e.type === 'cultivarCommand' || e.type === 'leydenCommand'),
    site: 'instanceCascadePlan (ground placements + the aftermath minter on bursts/swings/waves/skyfalls; kindred gems elongate the native march, different-direction gems re-cast it; storms deliberately unwired — a scatter has no bearing to march)',
    inertOk: [
      { support: 'spell_cascade', why: `the 'aoe' theme gate admits deliveries the cascade never re-casts (flights, storms — a scatter has no bearing to march; the site note owns the storm decision)`, since: '2026-07-28' },
      { support: 'scattered_cascade', why: `same broad 'aoe' gate as spell_cascade — no cascade plan on flights or storms`, since: '2026-07-28' },
      { support: 'seismic_march', why: `same broad 'aoe' gate as spell_cascade — no march on flights or storms`, since: '2026-07-28' },
    ],
  },
  {
    kind: 'graft', key: 'pulse',
    deliveries: ['ground', 'nova', 'melee', 'detonateProjectile', 'cone', 'leap', 'storm'],
    defReads: def => def.optic?.kind === 'lens'
      || !!def.armature
      || def.syzygy?.kind === 'orrery'
      || (!!def.cultivar && ['bulb', 'espalier', 'censer'].includes(def.cultivar.kind))
      || def.leyden?.kind === 'bell'
      || def.effects.some(e => e.type === 'writRevoke' || e.type === 'opticConvergence' || e.type === 'armatureCommand' || e.type === 'telluricCommand' || e.type === 'caparisonCommand' || e.type === 'syzygyCommand' || e.type === 'cultivarCommand' || e.type === 'leydenCommand'),
    site: 'instancePulsePlan (ground placements + the aftermath minter on bursts/swings/waves/skyfalls + THE BURIED STRIKE: every storm strike arms the composed plan)',
    inertOk: [
      { support: 'buried_charge', why: `the 'aoe' theme gate admits hosts with no plan to arm (flights, self bursts, target zaps) — the buried strike serves storms and the aftermath minter serves swings; the rest wear the tag without a beat surface`, since: '2026-07-28' },
    ],
  },
  { kind: 'graft', key: 'zoneFollow', deliveries: ['ground'], site: 'the ground placement follow mint (lingering placements only)' },
  {
    kind: 'graft', key: 'cadence',
    deliveries: ['ground', 'nova', 'melee', 'detonateProjectile'],
    defReads: def => def.optic?.kind === 'lens'
      || !!def.armature
      || def.syzygy?.kind === 'orrery'
      || (!!def.cultivar && ['bulb', 'espalier', 'censer'].includes(def.cultivar.kind))
      || def.leyden?.kind === 'bell'
      || def.effects.some(e => e.type === 'writRevoke' || e.type === 'opticConvergence' || e.type === 'armatureCommand' || e.type === 'telluricCommand' || e.type === 'caparisonCommand' || e.type === 'syzygyCommand' || e.type === 'cultivarCommand' || e.type === 'leydenCommand'),
    site: 'the beat mints (pulse gaps, cascade skips, emitter salvos — ground and aftermath alike)',
    inertOk: [
      { support: 'accelerando', why: `the 'aoe' theme gate admits hosts with no beat to warp — cadence multiplies pulse gaps/cascade skips/emitter salvos only where those mints run`, since: '2026-07-28' },
      { support: 'ritardando', why: `same broad 'aoe' gate as accelerando — no beat mint on the remaining fits`, since: '2026-07-28' },
    ],
  },
  {
    kind: 'graft', key: 'trail',
    deliveries: ['projectile', 'construct'],
    // (the trail gems carry no inertOk anymore: the 'flight:mints'
    //  mechanism gate — requiresMechanisms, the golden rule — refuses
    //  flightless hosts STRUCTURALLY at the census. arrowfall's storm
    //  was the whole breadth; 2026-08-10.)
    site: 'spawnProjectile (flights + construct sub-casts via the sub-cast board; storms never mint boarded flights — the flight:mints gate refuses them)',
  },
  {
    kind: 'graft', key: 'fissureTrail',
    deliveries: ['projectile', 'construct'],
    site: 'spawnProjectile (flights + construct sub-casts via the sub-cast board; non-flight hosts refused structurally via flight:mints)',
  },
  {
    kind: 'graft', key: 'tameMod',
    deliveries: ['target'],
    defReads: def => def.effects.some(e => e.type === 'tame'),
    site: 'tryTame + companionCapOf (the claim roll and the bond cap — tame effects only)',
  },
  {
    kind: 'graft', key: 'guardBash',
    // The answering family (2026-07-22): stance release/break (castMode
    // guard — aegis_of_dawn rejoined via its restored castMode), a
    // guard-tagged charge's arrival, a leap's landing, a construct's
    // death/expiry (full circle, break pays maxLife), and a toggled
    // shell's drop (remaining pool). Poolless workings pay
    // BASH_CFG.poollessShield × guardStrength.
    deliveries: ['dash', 'leap', 'construct', 'aura'],
    defReads: def => def.castMode === 'guard',
    site: 'guardBashSpec (stance release/break + the answering family: charge arrival, leap landing, construct death/expiry, shell drop)',
    // (answering_wall carries NO inertOk anymore: the 'guard' mechanism
    //  gate — requiresMechanisms, the golden rule — refuses payless
    //  guard-tagged hosts STRUCTURALLY at the census. magma_ward's bank
    //  was the whole breadth; 2026-08-03, her word.)
  },
  // 2026-07-28 — the once-unrowed trio joins with MEASURED reads (the
  // adjudication seam retired the cry-wolf objection that kept them out;
  // the trailing commentary records what was measured and what stays open).
  {
    kind: 'graft', key: 'exposure',
    deliveries: ['ground'],
    defReads: def => defCarriesStat(def, 'lingerField'),
    site: `the ground mint's fume ledgers (disc placements, fissure vent segments, curse fields, and the lifted linger field; gated on surface:standing)`,
  },
  {
    kind: 'graft', key: 'zoneGrow',
    deliveries: ['ground'],
    // The lifted linger field (dropLingerField) grows too — a def whose OWN
    // data stands a field up genuinely reads the graft. The aoeShape row's
    // escape, NARROWED on measurement (2026-07-28): spawnZone pools set no
    // grow, so they earn no escape here.
    defReads: def => defCarriesStat(def, 'lingerField'),
    site: 'the ground placement mint + cascade ripples + the lifted linger field (dropLingerField)',
  },
  {
    kind: 'graft', key: 'zoneSizeOver',
    deliveries: ['ground'],
    defReads: def => defCarriesStat(def, 'lingerField'),
    site: 'instanceSizeOver (ground discs + fissure half-width walks + the lifted linger field; spawnZone pools read no envelope)',
  },
  {
    kind: 'graft', key: 'madden',
    deliveries: ['ground'],
    // THE MADNESS BANK (World MaddenBank, docs/engine/madden.md): every
    // placement that STANDS wears the skill instance's one bank. Measured
    // 2026-09-30: Solar Brand, a 'duration' mark that lays no ground, took
    // the gem and maddened no one (now 'surface' gated), and four standing
    // mints carried no bank at all — fissure segments, wall segments,
    // march ripples and curse fields; all four wear it now, and the gate
    // tightened to 'surface:standing' so flash grounds refuse.
    defReads: def => defCarriesStat(def, 'lingerField'),
    site: 'every standing placement of the skill (ground discs, wall and fissure segments, march ripples, clap twin, re-cast clones, curse fields, the lifted linger field) wears the instance\'s one bank (World.maddenBankOf); dwell banks per frame in updateZones',
  },
  {
    kind: 'stat', key: 'projFrameBounce',
    // THE FOURTH WALL fabric (engine/fourthwall.ts): frame-rebound flight
    // payloads (projFrameBounce) fire only when a projectile CROSSES the
    // view frame boundary (frameReflect). Only projectile deliveries have
    // a single flight path that can cross a frame boundary; storm/construct/
    // summon deliveries are area-scoped, manifested, or creature-summoned —
    // none have a "projectile trajectory" to rebound. Tagged 'projectile'
    // skills with non-projectile deliveries (arrowfall: storm, hell_rift:
    // construct, etc.) don't read this stat meaningfully.
    deliveries: ['projectile'],
    site: 'frameReflect (view frame boundary crossing — flight path rebounds off the cached frame rect)',
    inertOk: [
      { support: 'mirrored_bounds', why: `deliveries tagged 'projectile' but not delivery-type projectile (storm: arrowfall, construct: hell_rift/mirage_archer, summon: infernal_bombardment/summon_wraith, crew-riding: call_the_rift) — only projectile delivery types read the bounce mechanic; the tag breadth is a design decision (projectile-themed mechanics on other skills)`, since: '2026-08-31' },
    ],
  },
  // THE LIVING WRIT FABRIC (engine/writs.ts): writ* stats are read exclusively by
  // skills carrying SkillDef.writ (gated structurally via requiresMechanisms: ['writ']).
  { kind: 'stat', key: 'writMaxCount', deliveries: [], defReads: def => !!def.writ, site: 'World.spawnWrit (active Writ cap per caster)' },
  { kind: 'stat', key: 'writPerTarget', deliveries: [], defReads: def => !!def.writ, site: 'World.findEligibleWritHost (max Writs per enemy)' },
  { kind: 'stat', key: 'writBindRange', deliveries: [], defReads: def => !!def.writ, site: 'World.spawnWrit / World.updateWrits (ground bind & kill-passage search radii)' },
  { kind: 'stat', key: 'writTickRate', deliveries: [], defReads: def => !!def.writ, site: 'writTollInterval (toll cadence alongside castSpeed)' },
  { kind: 'stat', key: 'writHostDamage', deliveries: [], defReads: def => !!def.writ, site: 'World.activateWritOnHost / World.detonateWritVerdict (host-direct damage bonus)' },
  { kind: 'stat', key: 'writSurgeDamage', deliveries: [], defReads: def => !!def.writ, site: 'World.fireWritSurge (AoE burst on host-death passage and Revoke Writ)' },
  { kind: 'stat', key: 'writSeekSpeed', deliveries: [], defReads: def => !!def.writ, site: 'World.updateWrits (unbound ground scroll homing drift)' },
  // GLASSWORKS OF THE SPECULUM (engine/optics.ts): optic* stats read on Optical Apparatuses,
  // Focal Convergence, and beam/projectile skills routed through Optical Apparatuses.
  { kind: 'stat', key: 'opticGain', deliveries: [], defReads: def => !!def.optic || def.effects.some(e => e.type === 'opticConvergence'), site: 'World.propagateOpticBeam / updateProjectiles / pulseOpticApparatus / executeOpticConvergence' },
  { kind: 'stat', key: 'opticBounceCount', deliveries: ['projectile', 'summon'], defReads: def => !!def.optic || !!def.tree || (def.delivery.type === 'cone' && (!!def.delivery.beamFx || !!def.channel?.rampArc || (def.tags.includes('spell') && def.delivery.arcDeg <= 38))), site: 'World.propagateOpticBeam / updateProjectiles (max optical hops)' },
  { kind: 'stat', key: 'opticSplitCount', deliveries: [], defReads: def => !!def.optic, site: 'World.propagateOpticBeam / updateProjectiles / pulseOpticApparatus (extra refracted rays)' },
  { kind: 'stat', key: 'opticRange', deliveries: [], defReads: def => !!def.optic || def.effects.some(e => e.type === 'opticConvergence'), site: 'World.spawnConstruct / propagateOpticBeam / updateProjectiles / pulseOpticApparatus (capture & outgoing reach)' },
  { kind: 'stat', key: 'opticFlareDamage', deliveries: [], defReads: def => !!def.optic || def.tags.includes('optic') || def.effects.some(e => e.type === 'opticConvergence'), site: 'World.fireOpticFlare / convergeOptics (AoE flare around triggered Optical Apparatus)' },
  // STRINGS OF THE BONE ARMATURE (engine/armatures.ts): armature* stats read on Armature figures,
  // choreography commands, tether arts, and Ventriloquist-rigged spatial offensive arts.
  { kind: 'stat', key: 'armatureGain', deliveries: [], defReads: def => !!def.armature || def.tags.includes('armature') || def.effects.some(e => e.type === 'armatureCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.executeSkill / fireArmatureArrival / stepArmatureGlide / updateArmatureConstruct / relayThroughArmatures / executeArmatureCommand' },
  { kind: 'stat', key: 'armatureMaxCount', deliveries: [], defReads: def => !!def.armature, site: 'World.deployOrGlideArmature (active Armature capacity)' },
  { kind: 'stat', key: 'armatureRange', deliveries: ['construct'], defReads: def => !!def.armature || !!def.tether || def.tags.includes('armature') || def.tags.includes('tether') || (def.delivery.type === 'projectile' && !!def.delivery.plantOnLand?.embed?.beam) || def.effects.some(e => e.type === 'armatureCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.deployOrGlideArmature / updateArmatureConstruct / executeArmatureCommand / attachObjectTethers / spawnConstruct / updateEmbeds (placement, leash, tether & projection span)' },
  { kind: 'stat', key: 'catenaryDamage', deliveries: [], defReads: def => !!def.armature || !!def.tether || def.tags.includes('tether') || (def.delivery.type === 'projectile' && !!def.delivery.plantOnLand?.embed?.beam) || def.tags.includes('trap') || def.tags.includes('mine') || def.tags.includes('totem'), site: 'World.updateArmatureConstruct / addTether / updateEmbeds (Catenary & tether wire damage)' },
  { kind: 'stat', key: 'armatureOrigin', deliveries: ['projectile', 'melee', 'nova', 'cone', 'ground', 'storm'], site: 'World.executeSkill (Ventriloquist Projection cast origin)' },
  // IRONS OF THE TELLURIC COMPASS (engine/telluric.ts): telluric* stats read on Telluric arts,
  // Flux Collapses, Bipolar Clashes, Lodestar Terrellas, Ferric Halos, shove/pull/throw arts, and Dipolar Imprint hosts.
  { kind: 'stat', key: 'telluricGain', deliveries: [], defReads: def => !!def.telluric || def.tags.includes('telluric') || def.effects.some(e => e.type === 'telluricCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.executeSkill / triggerFluxCollapse / detonateBipolarClash / updateTerrellaConstruct / steerProjectileInTelluricField / updateFerricHalos / executeTelluricCommand' },
  { kind: 'stat', key: 'telluricForce', deliveries: [], defReads: def => !!def.telluric || def.tags.includes('telluric') || def.tags.includes('throw') || def.effects.some(e => e.type === 'knockback' || e.type === 'pull' || e.type === 'grabThrow' || e.type === 'telluricCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.resolveHit / updateTelluricPhysics / executeTelluricCommand / knockback / pull / grabThrow (magnetic & shove impulse)' },
  { kind: 'stat', key: 'telluricRange', deliveries: [], defReads: def => !!def.telluric || def.tags.includes('telluric') || def.effects.some(e => e.type === 'telluricCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.executeSkill / updateTerrellaConstruct / steerProjectileInTelluricField / updateTelluricPhysics / updateFerricHalos / executeTelluricCommand (field & cast span)' },
  { kind: 'stat', key: 'fluxDischarge', deliveries: ['summon'], defReads: def => !!def.telluric || def.tags.includes('telluric') || def.effects.some(e => e.type === 'telluricCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.triggerFluxCollapse / detonateBipolarClash (opposite-pole discharge burst)' },
  { kind: 'stat', key: 'telluricMaxPoles', deliveries: [], defReads: def => def.telluric?.kind === 'terrella', site: 'MagneticField.brand (simultaneously branded enemies)' },
  // REINS OF THE CAPARISON (engine/caparisons.ts): caparison* stats & outrider grafts read on Caparison arts,
  // bridled steeds, howdah-colossi, mounted riders, movement charges/slams, and Outrider's Bridle hosts.
  { kind: 'graft', key: 'caparisonOutrider', deliveries: ['projectile'], defReads: def => def.caparison?.kind === 'steed'
    || def.effects.some(e => e.type === 'tame') || (def.tags.includes('attack') && def.tags.includes('projectile') && !def.tags.includes('spell')),
    site: 'SaddleInscriptions.crossbow / World.updateCaparisons (supporting bolt or mounted crew)' },
  { kind: 'stat', key: 'caparisonGain', deliveries: [], defReads: def => !!def.caparison || def.tags.includes('caparison') || def.effects.some(e => e.type === 'caparisonCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.executeSkill / updateCaparisons / executeCaparisonCommand' },
  { kind: 'stat', key: 'trampleForce', deliveries: ['dash', 'leap', 'carom'], defReads: def => !!def.caparison || def.tags.includes('caparison') || def.tags.includes('movement') || def.effects.some(e => e.type === 'caparisonCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.updateCaparisons / triggerCaparisonSyncSlams / executeCaparisonCommand / updateDashes / updateLeaps / carom shove' },
  { kind: 'stat', key: 'saddleCastMobility', deliveries: [], defReads: def => !!def.caparison || def.tags.includes('caparison') || def.effects.some(e => e.type === 'caparisonCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.castMoveFactor / channelMobility while mounted' },
  // SCALES OF THE SYZYGY (engine/syzygy.ts): syzygy* & escapementBridge stats read on Syzygy arts,
  // Equinox Transits, Corona/Umbra Totality eruptions, Armillary Orreries, Culminations, and Escapement-bridged hosts.
  { kind: 'stat', key: 'syzygyGain', deliveries: [], defReads: def => !!def.syzygy || def.tags.includes('syzygy') || def.effects.some(e => e.type === 'syzygyCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.executeSkill / triggerEquinoxTransit / triggerSyzygyTotality / deployArmillaryOrrery / updateArmillaryConstruct / executeSyzygyCommand' },
  { kind: 'stat', key: 'syzygySwing', deliveries: [], defReads: def => !!def.syzygy || def.tags.includes('syzygy') || def.effects.some(e => e.type === 'syzygyCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.executeSkill / updateArmillaryConstruct / executeSyzygyCommand (pendulum swing amplitude)' },
  { kind: 'stat', key: 'equinoxBurst', deliveries: [], defReads: def => !!def.syzygy || def.tags.includes('syzygy') || def.effects.some(e => e.type === 'syzygyCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'CelestialArts.drive / ultimate Equinox commands (crossing and banked shockwaves)' },
  { kind: 'stat', key: 'counterweightBonus', deliveries: [], defReads: def => !!def.syzygy || def.tags.includes('syzygy') || def.effects.some(e => e.type === 'syzygyCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'CelestialArts.drive / World.executeSyzygyCommand (crossing wave and ultimate excursion bonus)' },
  { kind: 'stat', key: 'totalityDuration', deliveries: [], defReads: def => !!def.syzygy || def.tags.includes('syzygy') || def.effects.some(e => e.type === 'syzygyCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'CelestialArts.drive / World.triggerSyzygyTotality (Transit readiness and ultimate Totality duration)' },
  { kind: 'stat', key: 'escapementBridge', deliveries: [], defReads: def => !!def.syzygy || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.executeSkill (Horologe elemental pendulum & Bimetallic alternating escapement bridge)' },
  // GLASSHOUSES OF THE CULTIVAR (engine/cultivars.ts): cultivar* & verdantGraft stats read on Cultivar flora,
  // Seed-Volleys, Cambium Lashes, Sovereign Harvests, periodic constructs, and Seed-Graft bridged hosts.
  { kind: 'stat', key: 'cultivarGain', deliveries: ['construct'], defReads: def => !!def.cultivar || def.tags.includes('cultivar') || def.effects.some(e => e.type === 'cultivarCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.executeSkill / deployCultivarFlora / updateCultivarConstruct / resolveHit / executeCultivarCommand' },
  { kind: 'stat', key: 'stageProgressRate', deliveries: ['construct'], defReads: def => !!def.overcharge || !!writStageCap(def.writ), site: 'World.advanceObjectStage' },
  { kind: 'stat', key: 'stageEffect', deliveries: ['construct'], defReads: def => !!def.overcharge || !!writStageCap(def.writ), site: 'World.pulseCultivar / kill' },
  { kind: 'stat', key: 'stolonDamage', deliveries: ['construct'], site: 'World.updateGardenObject' },
  { kind: 'stat', key: 'heartwoodHeal', deliveries: ['construct'], site: 'World.gardenPulse' },
  { kind: 'stat', key: 'foliarExchange', deliveries: ['projectile'], site: 'World.exchangeFieldElements' },
  { kind: 'stat', key: 'huskGrowth', deliveries: ['construct', 'summon', 'ground'], site: 'World.gardenPulse' },
  { kind: 'stat', key: 'taprootDamage', deliveries: ['construct'], site: 'World.updateGardenObject' },
  { kind: 'stat', key: 'cultivarGrowth', deliveries: [], defReads: def => !!def.cultivar || def.tags.includes('cultivar') || def.effects.some(e => e.type === 'cultivarCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.updateCultivarConstruct / nourishCultivarFromSkill (passive & cast-driven stage maturation)' },
  { kind: 'stat', key: 'scionPotency', deliveries: [], defReads: def => !!def.cultivar || def.tags.includes('cultivar') || def.effects.some(e => e.type === 'cultivarCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.updateCultivarConstruct / executeCultivarCommand / detonateEpiphytePod (elemental Scion & Canopy potency)' },
  { kind: 'stat', key: 'canopyRadius', deliveries: ['construct'], defReads: def => !!def.cultivar || def.tags.includes('cultivar') || def.effects.some(e => e.type === 'cultivarCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.deployCultivarFlora / updateCultivarConstruct / executeCultivarCommand (canopy & harvest spread)' },
   { kind: 'stat', key: 'cultivarCap', deliveries: ['construct'], defReads: def => !!def.cultivar || def.tags.includes('cultivar') || def.effects.some(e => e.type === 'cultivarCommand'), site: 'World.deployCultivarFlora (maximum active Cultivar specimens)' },
  { kind: 'stat', key: 'verdantGraft', deliveries: [], defReads: def => !!def.cultivar || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.executeSkill / resolveHit (Epiphyte Seed-Coat pods)' },
  // VESSELS OF THE LEYDEN-AEGIS (engine/leyden.ts): leyden* & leydenBridge stats read on Leyden arts,
  // Catch-Bell constructs, Spell-Sponge wards, Capacitor Rebounds, Sovereign Discharges, and Conduit-bridged hosts.
  { kind: 'stat', key: 'leydenGain', deliveries: [], defReads: def => !!def.leyden || def.tags.includes('leyden') || def.effects.some(e => e.type === 'leydenCommand') || def.tags.includes('attack') || def.tags.includes('spell') || def.tags.includes('guard'), site: 'World.executeSkill / deployLeydenBell / updateLeydenConstruct / resolveHit / executeLeydenCommand' },
  { kind: 'stat', key: 'catchRadius', deliveries: [], defReads: def => !!def.leyden || def.tags.includes('leyden') || def.effects.some(e => e.type === 'leydenCommand') || def.tags.includes('attack') || def.tags.includes('spell') || def.tags.includes('guard'), site: 'World.catchHostileProjectilesInArea / deployLeydenBell / updateLeydenConstruct / executeSkill' },
  { kind: 'stat', key: 'reboundPotency', deliveries: [], defReads: def => !!def.leyden || def.tags.includes('leyden') || def.effects.some(e => e.type === 'leydenCommand') || def.tags.includes('attack') || def.tags.includes('spell'), site: 'World.executeSkill / resolveHit / executeLeydenCommand (supercharged per-charge & captured-element scaling)' },
  { kind: 'stat', key: 'spongeMitigation', deliveries: [], defReads: def => !!def.leyden || def.tags.includes('leyden') || def.effects.some(e => e.type === 'leydenCommand') || def.tags.includes('attack') || def.tags.includes('spell') || def.tags.includes('guard'), site: 'World.syncWornLeydenStats / mitigateTyped (incoming hit-sponge absorption into Leyden Charges)' },
  { kind: 'stat', key: 'leydenCap', deliveries: [], defReads: def => !!def.leyden || def.tags.includes('leyden') || def.effects.some(e => e.type === 'leydenCommand') || def.tags.includes('attack') || def.tags.includes('spell') || def.tags.includes('guard'), site: 'World.maxLeydenChargesOf / deployLeydenBell (orbiting Leyden Charge & Catch-Bell capacity)' },
  { kind: 'stat', key: 'leydenBridge', deliveries: [], defReads: def => !!def.leyden || def.tags.includes('attack') || def.tags.includes('spell') || def.tags.includes('guard'), site: 'World.executeSkill / resolveHit (Vortex Guard-Rim projectile catching & Galvanic Re-Firer supercharged discharge)' },
  // ULTIMATE INSCRIPTIONS (engine/bespokeUltimates.ts): Ultimate-scoped grafts & stats read on real Ultimate Arts (def.ultimate !== undefined).
  { kind: 'graft', key: 'ultimateGauge', deliveries: [], defReads: def => !!def.ultimate && !def.gauge, site: 'Actor.gaugeSpecOf / World.useSkill / feedUltimateGauges (Soul-Priced & Hour of Blood Ultimate gauge conversion)' },
  { kind: 'stat', key: 'ultOverture', deliveries: [], defReads: def => !!def.ultimate, site: 'World.executeSkill (Overture of Ruin pre-hit Exposed + Sundered shockwave)' },
  { kind: 'stat', key: 'ultCurtainCall', deliveries: [], defReads: def => !!def.ultimate, site: 'World.executeSkill / updateBespokeUltimates (Curtain Call delayed finale nova & cooldown rewind)' },
  { kind: 'stat', key: 'ultSanctuary', deliveries: [], defReads: def => !!def.ultimate, site: 'World.executeSkill (Sovereign Presence allied Sanctuary barrier & Sovereign Mantle)' },
  { kind: 'stat', key: 'ultGaugeOverflow', deliveries: [], defReads: def => !!def.gauge || (!!def.ultimate && def.cooldown > 0), site: 'Actor.gaugeMax / gaugeOverflowMult (Overflowing Vessel over-banked Ultimate gauge ceiling)' },
  { kind: 'stat', key: 'ultEchoReplay', deliveries: [], defReads: def => !!def.ultimate && def.delivery.type !== 'aura' && def.delivery.type !== 'construct' && def.delivery.type !== 'summon' && !def.effects.some(e => e.type === 'shapeshift'), site: 'World.executeSkill / executePhantomReplay (Chorus of Two Horizons Chronal Mirage Twin replay)' },
];

// exposure / zoneGrow / zoneSizeOver are ROWED as of 2026-07-28 (above) —
// the adjudication seam ended the era when a broad gate forced a payload to
// stay unrowed. zoneGrow and zoneSizeOver earn their rows for FREE: every
// carrier (overgrowth; ebbing/blooming/tidal_ground) gates on
// requiresMechanisms ['surface'], and the boot sweep now speaks the socket
// gate's whole truth (tags AND mechanisms, bare-instance — the sim census's
// own stance), so a properly-gated gem flags NOTHING today. The rows exist
// as the read-site record, the sim matrix's static INERT annotation, and
// the tripwire for a future carrier that forgets its gate. zoneSizeOver was
// judged deliberately, not by symmetry alone: same reads as zoneGrow plus
// the fissure half-width walk, same 'surface'-gated carriers, zero noise —
// a row that costs nothing and catches the forgotten-mechanism authoring
// mistake is pure upside. exposure's one carrier (creeping_fumes) gates on
// 'duration' ALONE, so its breadth is real and adjudicated on the row; the
// candidate structural fix — requiresMechanisms ['surface'] on the gem — is
// a supports.ts change left for its own pass (a support edit owes a
// `matrix check --support` slice this chip does not run). madden got that
// measured treatment on 2026-09-30 (rowed above, its carrier now
// 'surface:standing'-gated); zoneEmit stays unrowed, its one carrier (pulsing_hex)
// having gated on 'surface' since the standing-surface law.
// The brim*/fuse* stats stay unrowed: Stillwater/Overbrim gate on
// 'channel' (brim-less channels are a legitimate socket), and Slow
// Match's whole point is riding a Time Fuse graft — the loadout-time
// composition this audit deliberately leaves alone. Likewise 'gather'
// (read for every bar-cast at useSkill) and 'shellGraft' (gated by
// its own requiresTags ['guard'] — the tag fit IS the audit). And
// 'guardCast' (read at every press — canUse's hold-combo lift and
// skillUseTime's instant force are delivery-agnostic by design).
// The bashPower/bashFloor/bashInvert stat FAMILY stays unrowed like the
// rest of the guard-stat kin (guardStrength, guardParry): stat mods are
// cheap riders beside a gem's live payload, and rowing them would flag
// every bash gem twice for one hole. The guardBash GRAFT itself IS
// rowed above (castMode-scoped, not delivery-scoped) — the sim matrix
// proved the 'guard' tag alone overreaches (charges/auras/wards).
// Likewise 'conduit' — engagement-gated per-frame in Actor.updateConduits
// (any held bar or burning toggle), delivery-agnostic by design; its
// gems gate themselves with guard/channel/aura requiresTags and
// validate.ts audits exactly that, so the tag fit IS the audit.

/** Does this support CARRY the row's payload (field set / stat modded)? */
export const supportCarriesRow = (sup: SupportDef, row: GraftReadRow): boolean => (row.kind === 'graft'
  ? sup[row.key] !== undefined
  : [...sup.mods, ...(sup.perLevel ?? [])].some(m => m.stat === row.key));

/** Is the row's payload UNREAD on this def — no delivery branch, no defReads
 *  escape, and (for stats) no construct sub-cast hop? The skill lookup keeps
 *  this module registry-free (validate.ts and the sim pass their own). */
export function rowUnreadBy(
  row: GraftReadRow, def: SkillDef,
  skillLookup: (id: string) => SkillDef | undefined,
): boolean {
  if (row.deliveries.includes(def.delivery.type)) return false;
  if (row.defReads?.(def)) return false;
  // STAT payloads reach a construct's sub-casts (the turret's shots, the
  // totem's novas): the deployed object wears the host's instanceMods as
  // its 'parentSkill' sheet source, so every sheet query the sub-skill
  // makes sees them. GRAFT payloads do NOT follow — sub-skill instances
  // are minted fresh (null sockets) and instance-read grafts die there.
  if (row.kind === 'stat' && def.delivery.type === 'construct' && def.delivery.castSkillId) {
    const sub = skillLookup(def.delivery.castSkillId);
    if (sub && !rowUnreadBy(row, sub, skillLookup)) return false;
  }
  return true;
}

/** Every payload row this support carries that the def never reads — the
 *  static "expect this pairing to be (partially) inert" annotation. */
export function unreadPayloadRows(
  sup: SupportDef, def: SkillDef,
  skillLookup: (id: string) => SkillDef | undefined,
): GraftReadRow[] {
  return GRAFT_READ_SITES.filter(row => supportCarriesRow(sup, row) && rowUnreadBy(row, def, skillLookup));
}
