import { mod } from '../engine/stats';
import type { MagicPackDef } from '../engine/magicPacks';
import { satelliteCountStat } from '../engine/satelliteSpec';
import './satellites';

/** Magic is an encounter tier. These knobs govern a whole group, not its leader. */
export const MAGIC_PACK_CFG = {
  maxMembers: 6,
  engageRadius: 720,
  debutSpan: 18,
  debutMult: 3.5,
  evergreenMult: 1.2,
  roleTell: { exposedColor: '#ffd17a', protectedColor: '#648de0', donorColor: '#82929e', radius: 10, width: 3 },
  tell: { pipRadius: 2.5, rimOffset: 3.6, firstAngle: 0.68, angleStep: 0.52 },
  sizeByLevel: [
    { level: 1, size: [2, 3] },
    { level: 6, size: [3, 4] },
    { level: 12, size: [4, 5] },
    { level: 20, size: [4, 6] },
  ] as { level: number; size: [number, number] }[],
};

/** 53 cohort recipes across Levels 1 → 92+ (19 original + 34 new).
 *  Every recipe is a distributed group mechanic with explicit world tells. */
export const MAGIC_PACKS: Record<string, MagicPackDef> = {
  // =========================================================================
  // ORIGINAL 19 COHORT RECIPES (preserved IDs & minLevels)
  // =========================================================================
  footfall: {
    id: 'footfall', name: 'Footfall', minLevel: 1, weight: 3, color: '#dfb782',
    hint: 'One caster marks your last position. Leave the mark or interrupt its stationary caster.',
    activeLabel: 'Ground echo', inactiveLabel: 'Ground echo', rules: [],
    burst: { skill: 'magic_pack_footfall', cooldown: 7, initialDelay: 3, warning: 1.65, flash: 0.35,
      breakDistance: 28, radius: 65, single: true, targetRange: 420 },
  },
  scattershock: {
    id: 'scattershock', name: 'Scattershock', minLevel: 1, weight: 3, color: '#a8dfdf',
    hint: 'One member plants its feet and winds up a repelling pulse. Step back, then close during recovery.',
    activeLabel: 'Repelling pulse', inactiveLabel: 'Repelling pulse', rules: [],
    burst: { skill: 'magic_pack_scattershock', cooldown: 7.5, initialDelay: 3.5, warning: 1.5, flash: 0.4,
      breakDistance: 28, radius: 110, single: true },
  },
  bloodfont: {
    id: 'bloodfont', name: 'Bloodfont', minLevel: 2, weight: 3, color: '#ef8d9e',
    hint: 'A red stream trades the healer’s life for an ally’s. Wound the donor or break the link before it completes.',
    activeLabel: 'Blood offering', inactiveLabel: 'Blood offering', rules: [],
    mend: { cooldown: 8, initialDelay: 2.5, warning: 2, flash: 0.5, breakDistance: 28,
      range: 240, fraction: 0.14, below: 0.65, lifeCost: 0.18 },
  },
  rallyheart: {
    id: 'rallyheart', name: 'Rallyheart', minLevel: 2, weight: 3, color: '#efc36b',
    hint: 'An exposed golden leader rallies nearby followers. Separate them or kill the leader to end its rally.',
    activeLabel: 'Rallied', inactiveLabel: 'Rally broken',
    bearer: { warning: 1.2, onLoss: 'end', color: '#ffd17a', protectedOthers: false },
    rules: [
      { role: 'bearer', mods: [mod('damageTaken', 'more', 0.3)] },
      { role: 'others', nearby: { radius: 220, min: 1, role: 'bearer' }, mods: [mod('damage', 'increased', 0.16)] },
    ],
  },
  skirmishers: {
    id: 'skirmishers', name: 'Skirmishers', minLevel: 3, weight: 3, color: '#b6e797',
    hint: 'Isolated members sprint; bunch them together to extinguish their speed trails.',
    activeLabel: 'Free stride', inactiveLabel: 'Crowded', strideTell: true,
    rules: [{ nearby: { radius: 170, min: 0, max: 0 }, mods: [mod('moveSpeed', 'increased', 0.22)] }],
  },
  cinder_wake: {
    id: 'cinder_wake', name: 'Cinder Wake', minLevel: 9, weight: 2, color: '#f4a15b',
    hint: 'Orbiting embers lob mortars onto fixed ground marks.',
    activeLabel: 'Cinder satellite', inactiveLabel: 'Cinder satellite',
    rules: [{ mods: [mod(satelliteCountStat('cinder_wake'), 'flat', 1)] }],
  },
  iron_wake: {
    id: 'iron_wake', name: 'Iron Wake', minLevel: 5, weight: 3, color: '#c5c9d2',
    hint: 'Each bearer carries a hollow iron orb. Avoid the moving orb, step inside its orbit, or kill its bearer.',
    activeLabel: 'Iron satellite', inactiveLabel: 'Iron satellite',
    rules: [{ mods: [mod(satelliteCountStat('iron_wake'), 'flat', 1)] }],
  },
  cinderchain: {
    id: 'cinderchain', name: 'Cinderchain', minLevel: 7, weight: 3, color: '#ff9566',
    hint: 'Slow bodies ignite without dying. Spread them apart to stop the chain; leave each marked blast.',
    activeLabel: 'Living fuse', inactiveLabel: 'Living fuse',
    rules: [{ mods: [mod('moveSpeed', 'more', -0.25)] }],
    burst: { skill: 'magic_pack_blast', cooldown: 7, initialDelay: 3, warning: 1.35, flash: 0.35,
      breakDistance: 32, radius: 105, chainRange: 220 },
  },
  mending_relay: {
    id: 'mending_relay', name: 'Mending Relay', minLevel: 8, weight: 2, color: '#8ce5b2',
    hint: 'A green link is preparing an ally heal. Kill the healer or separate the pair before it fills.',
    activeLabel: 'Mending relay', inactiveLabel: 'Mending relay', rules: [],
    mend: { cooldown: 7, initialDelay: 2, warning: 1.8, flash: 0.4, breakDistance: 32,
      range: 300, fraction: 0.18, below: 0.75 },
  },
  encirclement: {
    id: 'encirclement', name: 'Encirclement', minLevel: 15, weight: 2, color: '#ee91cc',
    hint: 'Three members mark a ritual. Leave its triangle, or kill or displace a corner before it erupts.',
    activeLabel: 'Triad ritual', inactiveLabel: 'Triad ritual', rules: [],
    ritual: { skill: 'magic_pack_ritual', cooldown: 8, initialDelay: 3.5, warning: 1.7, flash: 0.45,
      breakDistance: 32, range: 430, minArea: 2400 },
  },
  hollow_choir: {
    id: 'hollow_choir', name: 'Hollow Choir', minLevel: 18, weight: 2, color: '#9aaaff',
    hint: 'Hollow rings erupt together. Stand in a clear center or beyond every marked rim.',
    activeLabel: 'Hollow chorus', inactiveLabel: 'Hollow chorus', rules: [],
    burst: { skill: 'magic_pack_hollow', cooldown: 8, initialDelay: 3, warning: 1.6, flash: 0.4,
      breakDistance: 32, radius: 175, innerRadius: 85 },
  },
  wardbound: {
    id: 'wardbound', name: 'Wardbound', minLevel: 1, weight: 4,
    hint: 'Separate allies to break their shared protection.',
    activeLabel: 'Ward active', inactiveLabel: 'Ward broken',
    color: '#81b9ff',
    rules: [{ nearby: { radius: 190, min: 1 }, mods: [mod('damageTaken', 'more', -0.18)] }],
  },
  chorus: {
    id: 'chorus', name: 'Hunting Chorus', minLevel: 6, weight: 3,
    hint: 'Break the trio to slow their attacks and spells.',
    activeLabel: 'Chorus active', inactiveLabel: 'Chorus broken',
    color: '#99d9ee',
    rules: [{ nearby: { radius: 240, min: 2 }, mods: [
      mod('attackSpeed', 'increased', 0.18), mod('castSpeed', 'increased', 0.18),
    ] }],
  },
  vendetta: {
    id: 'vendetta', name: 'Vendetta', minLevel: 12, weight: 2,
    hint: 'Each fallen ally strengthens survivors; weaken them together.',
    activeLabel: 'Vengeance', inactiveLabel: 'No vengeance yet',
    color: '#caa2ff',
    rules: [{ fallen: { max: 3 }, mods: [
      mod('damage', 'increased', 0.12), mod('moveSpeed', 'increased', 0.06),
    ] }],
  },
  breachbearers: {
    id: 'breachbearers', name: 'Breachbearers', minLevel: 4, weight: 3,
    hint: 'Strike the broken golden ward; it passes when its bearer falls.',
    activeLabel: 'Ward relay', inactiveLabel: 'Ward relay', color: '#82aaff',
    bearer: { warning: 1.2, onLoss: 'next', color: '#ffd17a' },
    rules: [
      { role: 'bearer', mods: [mod('damageTaken', 'more', 0.65)] },
      { role: 'others', mods: [mod('damageTaken', 'more', -0.45)] },
    ],
  },
  shifting_breach: {
    id: 'shifting_breach', name: 'Shifting Breach', minLevel: 9, weight: 2,
    hint: 'The broken golden ward moves; the dotted halo warns who is next.',
    activeLabel: 'Shifting ward', inactiveLabel: 'Shifting ward', color: '#92acff',
    bearer: { warning: 1.4, rotateEvery: 6, onLoss: 'next', color: '#ffd17a' },
    rules: [
      { role: 'bearer', mods: [mod('damageTaken', 'more', 0.65)] },
      { role: 'others', mods: [mod('damageTaken', 'more', -0.45)] },
    ],
  },
  arclink: {
    id: 'arclink', name: 'Arclink', minLevel: 10, weight: 2,
    hint: 'Leave the dashed path before it fires, or kill or displace an endpoint.',
    activeLabel: 'Arc link', inactiveLabel: 'Arc charging', color: '#94eaff', rules: [],
    beam: { skill: 'magic_pack_arc', cooldown: 5.5, initialDelay: 2.8, warning: 1.25,
      travel: 0.8, pulseLength: 80, halfWidth: 11, range: 460, breakDistance: 28 },
  },
  gravewheel: {
    id: 'gravewheel', name: 'Gravewheel', minLevel: 16, weight: 2,
    hint: 'Fallen allies leave rotating blades; finish the pack to silence them.',
    activeLabel: 'Gravewheels', inactiveLabel: 'Gravewheels', color: '#cc93ed', rules: [],
    grave: { skill: 'magic_pack_gravewheel', warning: 1.5, radius: 115, halfWidth: 10,
      spokes: 2, turnSpeed: 0.65, tick: 0.45 },
  },
  siphon: {
    id: 'siphon', name: 'Siphon Court', minLevel: 13, weight: 2,
    hint: 'Separate the siphoner from its feeders, or kill it to end the drain.',
    activeLabel: 'Siphoning', inactiveLabel: 'Siphon broken', color: '#f0ad69',
    bearer: { warning: 1.2, onLoss: 'end', siphonRadius: 230, color: '#ffb45c' },
    rules: [
      { role: 'bearer', perDonor: true, mods: [mod('attackSpeed', 'increased', 0.16),
        mod('castSpeed', 'increased', 0.16), mod('moveSpeed', 'increased', 0.07)] },
      { role: 'donor', mods: [mod('attackSpeed', 'more', -0.15), mod('castSpeed', 'more', -0.15), mod('moveSpeed', 'more', -0.22)] },
    ],
  },

  // =========================================================================
  // BRACKET I — WAKING WILDS EXPANSION (Lv 1–12)
  // =========================================================================
  froststep: {
    id: 'froststep', name: 'Froststep', minLevel: 3, weight: 3, color: '#a8ecff',
    hint: 'Moving members shed chilled ice footprints; fight beside their stride rather than chasing behind.',
    activeLabel: 'Frost footprints', inactiveLabel: 'Frost footprints', rules: [],
    wake: { skill: 'magic_pack_froststep', everyDist: 34 },
  },
  lockstep: {
    id: 'lockstep', name: 'Lockstep', minLevel: 4, weight: 3, color: '#a8c6e8',
    hint: 'Members facing the same bearing raise aligned front shields; circle their flank to split their facing.',
    activeLabel: 'Aligned shields', inactiveLabel: 'Alignment broken', rules: [],
    alignGuard: { maxSpread: 0.62, minAligned: 1, arcDeg: 95, maxFrac: 0.42, color: '#a8c6e8' },
  },
  ember_toss: {
    id: 'ember_toss', name: 'Ember-Toss', minLevel: 5, weight: 3, color: '#ffa25c',
    hint: 'Members lob fizzing coals to haste an ally; step on the coal first to snuff it out.',
    activeLabel: 'Fizzing coal', inactiveLabel: 'Coal snuffed', rules: [],
    pod: { trigger: 'periodic', mode: 'allyCatch', fuse: 1.6, cooldown: 7.5, initialDelay: 2.8, radius: 42, buffSec: 5.5, stompRadius: 28 },
  },
  tremor_stomp: {
    id: 'tremor_stomp', name: 'Tremor-Stomp', minLevel: 8, weight: 3, color: '#d4b483',
    hint: 'A warned seismic wave strikes moving targets; plant your feet briefly as the ring snaps.',
    activeLabel: 'Seismic stomp', inactiveLabel: 'Seismic stomp', rules: [],
    burst: { skill: 'magic_pack_tremor', cooldown: 7.5, initialDelay: 3.0, warning: 1.4, flash: 0.35,
      breakDistance: 28, radius: 185, single: true, movingOnly: true },
  },
  sporesac: {
    id: 'sporesac', name: 'Sporesac', minLevel: 10, weight: 3, color: '#9cd678',
    hint: 'Slain members drop swelling spore-pods; walk over a pod to pop it harmlessly before it bursts.',
    activeLabel: 'Spore pods', inactiveLabel: 'Spore pods', rules: [],
    pod: { trigger: 'death', mode: 'hazardPop', fuse: 3.5, radius: 75, skill: 'magic_pack_spore_pop', stompRadius: 28 },
  },

  // =========================================================================
  // BRACKET II — FIRST ODYSSEY EXPANSION (Lv 13–25)
  // =========================================================================
  claimed_ground: {
    id: 'claimed_ground', name: 'Claimed Ground', minLevel: 15, weight: 3, color: '#f5cc66',
    hint: 'Calls down a neutral power sigil; stand inside it for one second to steal its haste from the pack.',
    activeLabel: 'Contested sigil', inactiveLabel: 'Sigil idle', rules: [],
    fieldObj: { kind: 'sigil', cooldown: 9.0, initialDelay: 3.0, duration: 2.6, radius: 75 },
  },
  fulminant_chorus: {
    id: 'fulminant_chorus', name: 'Fulminant Chorus', minLevel: 21, weight: 3, color: '#8cbcff',
    hint: 'One member calls down a crackling lightning mark that echoes a second time at the same spot.',
    activeLabel: 'Double lightning', inactiveLabel: 'Double lightning', rules: [],
    burst: { skill: 'magic_pack_arc', cooldown: 6.8, initialDelay: 2.8, warning: 1.35, flash: 0.35,
      breakDistance: 28, radius: 72, single: true, targetRange: 430, echoAfter: 1.4 },
  },
  snipers_mark: {
    id: 'snipers_mark', name: 'Sniper’s Mark', minLevel: 22, weight: 3, color: '#ff6e7a',
    hint: 'One member paints a crimson sight-line; step behind cover or outrange it to cancel the shot.',
    activeLabel: 'Sight-line locked', inactiveLabel: 'Sight-line clear', rules: [],
    sniper: { skill: 'magic_pack_sniper_shot', cooldown: 7.2, initialDelay: 2.8, warning: 1.7, range: 480, breakDistance: 30 },
  },
  leapfrog: {
    id: 'leapfrog', name: 'Leapfrog', minLevel: 24, weight: 3, color: '#e2b170',
    hint: 'The rearmost member vaults over its frontmost ally into a warned landing ring.',
    activeLabel: 'Rolling vanguard', inactiveLabel: 'Rolling vanguard', rules: [],
    vault: { skill: 'magic_pack_leap_slam', cooldown: 6.8, initialDelay: 3.0, warning: 1.2, radius: 70, range: 420 },
  },
  warding_bell: {
    id: 'warding_bell', name: 'Warding Bell', minLevel: 25, weight: 3, color: '#a7d8cc',
    hint: 'A brief ward-chime passes through the pack; hold strikes on the silver-ringed member to make it falter.',
    activeLabel: 'Ward chime', inactiveLabel: 'Ward quiet', rules: [],
    retort: { skill: 'magic_pack_scattershock', cooldown: 7.2, initialDelay: 2.6, window: 1.35, radius: 95 },
  },

  // =========================================================================
  // BRACKET III — DEEP FRONTIER / ODYSSEY II EXPANSION (Lv 26–45)
  // =========================================================================
  glacial_fan: {
    id: 'glacial_fan', name: 'Glacial Crossfire', minLevel: 29, weight: 3, color: '#b7e8f2',
    hint: 'Members take turns winding up twin rebounding frost bolts that bank once off walls.',
    activeLabel: 'Frost rebound', inactiveLabel: 'Frost rebound', rules: [],
    volley: { skill: 'magic_pack_ricochet_bolt', cooldown: 6.2, initialDelay: 2.6, warning: 1.2, count: 2, spread: 0.24, range: 440 },
  },
  resonant_bell: {
    id: 'resonant_bell', name: 'Resonant Bell', minLevel: 31, weight: 3, color: '#dbe8ff',
    hint: 'One member rings silver briefly; switch targets until the chime fades and it dazes itself.',
    activeLabel: 'Chime armed', inactiveLabel: 'Chime quiet', rules: [],
    retort: { skill: 'magic_pack_bell_retort', cooldown: 8.5, initialDelay: 3.0, window: 1.6, radius: 105 },
  },
  polarity_pair: {
    id: 'polarity_pair', name: 'Polarity Pair', minLevel: 35, weight: 3, color: '#78c8ff',
    hint: 'Amber and cobalt members arc lightning when standing near opposite poles; separate opposite colors.',
    activeLabel: 'Opposite poles', inactiveLabel: 'Poles apart', rules: [],
    polarity: { skill: 'magic_pack_polarity_arc', radius: 155, tick: 0.65 },
  },
  seismic_choir: {
    id: 'seismic_choir', name: 'Seismic Choir', minLevel: 37, weight: 3, color: '#b9c88a',
    hint: 'All members stomp in unison to punish moving targets; stand still for a beat as their rings snap.',
    activeLabel: 'Unison tremor', inactiveLabel: 'Unison tremor', rules: [],
    burst: { skill: 'magic_pack_tremor', cooldown: 8.4, initialDelay: 3.2, warning: 1.5, flash: 0.35,
      breakDistance: 30, radius: 135, movingOnly: true },
  },
  lantern_bearers: {
    id: 'lantern_bearers', name: 'Lantern-Bearers', minLevel: 39, weight: 3, color: '#ffd984',
    hint: 'Stand inside the Lantern-Bearer’s warm circle while the cohort channels its wide gloaming chill.',
    activeLabel: 'Safe lantern', inactiveLabel: 'Lantern out', rules: [],
    bearer: { warning: 1.0, rotateEvery: 9, onLoss: 'next', color: '#ffd984', protectedOthers: false, safeAuraRadius: 135 },
    burst: { skill: 'magic_pack_lantern_chill', cooldown: 8.5, initialDelay: 3.4, warning: 1.8, flash: 0.4,
      breakDistance: 32, radius: 360, single: true, safeBearerRadius: 135 },
  },
  attuned_chorus: {
    id: 'attuned_chorus', name: 'Attuned Chorus', minLevel: 43, weight: 3, color: '#b8e0d2',
    hint: 'Elemental hits tune the entire cohort to resist that element until answered by another damage type.',
    activeLabel: 'Chromatic chorus', inactiveLabel: 'Untuned', rules: [],
    cohortTune: { resistBonus: 0.35 },
  },

  // =========================================================================
  // BRACKET IV — HIGH CAMPAIGN / ODYSSEY III–IV EXPANSION (Lv 46–75)
  // =========================================================================
  tether_snare: {
    id: 'tether_snare', name: 'Tether-Snare', minLevel: 48, weight: 3, color: '#c9a678',
    hint: 'Two members mark a harpoon net between them; leave the midpoint or displace an anchor.',
    activeLabel: 'Harpoon snare', inactiveLabel: 'Harpoon snare', rules: [],
    burst: { skill: 'magic_pack_snare_net', cooldown: 7.8, initialDelay: 3.0, warning: 1.5, flash: 0.35,
      breakDistance: 30, radius: 80, midpointPair: true },
  },
  covenant_mend: {
    id: 'covenant_mend', name: 'Covenant Choir', minLevel: 51, weight: 3, color: '#b8b8ec',
    hint: 'Wounded members draw swift twilight mending from healthy kin while shielding one another.',
    activeLabel: 'Covenant active', inactiveLabel: 'Covenant broken',
    rules: [{ nearby: { radius: 210, min: 1 }, mods: [mod('damageTaken', 'more', -0.15), mod('moveSpeed', 'increased', 0.1)] }],
    mend: { cooldown: 6.2, initialDelay: 2.2, warning: 1.5, flash: 0.4, breakDistance: 32, range: 320, fraction: 0.22, below: 0.8 },
  },
  basilisk_gaze: {
    id: 'basilisk_gaze', name: 'Basilisk Gaze', minLevel: 54, weight: 3, color: '#d8df92',
    hint: 'Turn your facing away or duck behind cover as the cohort’s petrifying glare completes.',
    activeLabel: 'Petrifying glare', inactiveLabel: 'Petrifying glare', rules: [],
    burst: { skill: 'magic_pack_basilisk_glare', cooldown: 8.8, initialDelay: 3.5, warning: 1.55, flash: 0.35,
      breakDistance: 30, radius: 380, single: true, facingCasterOnly: true },
  },
  soul_relay: {
    id: 'soul_relay', name: 'Soul Relay', minLevel: 57, weight: 3, color: '#84f2d6',
    hint: 'Slain members launch a slow soul-orb toward a survivor; walk through the orb to intercept it.',
    activeLabel: 'Soul relay', inactiveLabel: 'Soul relay', rules: [],
    pod: { trigger: 'death', mode: 'soulTravel', fuse: 4.5, speed: 130, radius: 22, healFrac: 0.25, pliesGrant: 2, stompRadius: 28 },
  },
  crossfire_lattice: {
    id: 'crossfire_lattice', name: 'Crossfire Lattice', minLevel: 60, weight: 3, color: '#8ce8ff',
    hint: 'Intersecting arc-lanes slice the fight into safe wedges; leave the dashed lines or break an anchor.',
    activeLabel: 'Crossfire lattice', inactiveLabel: 'Lattice charging', rules: [],
    beam: { skill: 'magic_pack_arc', cooldown: 6.2, initialDelay: 3.0, warning: 1.45,
      travel: 0.85, pulseLength: 90, halfWidth: 11, range: 480, breakDistance: 30, pairs: 2 },
  },
  ricochet_volley: {
    id: 'ricochet_volley', name: 'Ricochet Volley', minLevel: 63, weight: 3, color: '#a8f0ff',
    hint: 'One member winds up a prismatic fan that banks once off stone walls and the edge of vision.',
    activeLabel: 'Prismatic rebound', inactiveLabel: 'Prismatic rebound', rules: [],
    volley: { skill: 'magic_pack_ricochet_bolt', cooldown: 6.5, initialDelay: 2.8, warning: 1.25, count: 3, spread: 0.28, range: 440 },
  },
  shadow_swap: {
    id: 'shadow_swap', name: 'Shadow Swap', minLevel: 66, weight: 3, color: '#c48eff',
    hint: 'The healthiest member channels a violet tether to swap places with a critically wounded ally.',
    activeLabel: 'Rescue transposition', inactiveLabel: 'Swap ready', rules: [],
    swap: { belowLife: 0.35, cooldown: 10.0, warning: 1.15, range: 380 },
  },
  pyre_web: {
    id: 'pyre_web', name: 'Pyre Web', minLevel: 69, weight: 3, color: '#ff7d4d',
    hint: 'Nearby members ignite searing fire chains between themselves; shove or slay a corner to snap the web.',
    activeLabel: 'Pyre web lit', inactiveLabel: 'Pyre web cooling', rules: [],
    web: { skill: 'magic_pack_pyre_wire', cooldown: 8.5, initialDelay: 3.2, warning: 1.45, active: 2.8, range: 290, tick: 0.55, halfWidth: 10 },
  },
  volatile_billiards: {
    id: 'volatile_billiards', name: 'Volatile Billiards', minLevel: 72, weight: 3, color: '#ff8547',
    hint: 'Spawns an armed cinder-sphere; strike the sphere to punt its explosion back into the cohort.',
    activeLabel: 'Cinder-sphere', inactiveLabel: 'Cinder-sphere', rules: [],
    fieldObj: { kind: 'billiards', cooldown: 8.0, initialDelay: 2.8, duration: 2.6, radius: 78, skill: 'magic_pack_billiard_blast' },
  },
  undying_pact: {
    id: 'undying_pact', name: 'Undying Pact', minLevel: 75, weight: 3, color: '#9ee8c8',
    hint: 'Slain members leave a lingering husk while allies survive; step through the husk to banish its revival.',
    activeLabel: 'Undying husk', inactiveLabel: 'Pact broken', rules: [],
    pod: { trigger: 'death', mode: 'reviveHusk', fuse: 3.8, radius: 28, stompRadius: 30 },
  },

  // =========================================================================
  // BRACKET V — BEYOND THE SIGNAL / APEX HORIZONS (Lv 76–92+)
  // =========================================================================
  mirror_phalanx: {
    id: 'mirror_phalanx', name: 'Mirror Phalanx', minLevel: 78, weight: 3, color: '#f0d58c',
    hint: 'All members lock onto a shared focal bearing before loosing synchronized lances; sidestep together.',
    activeLabel: 'Locked bearing', inactiveLabel: 'Phalanx loose', rules: [],
    volley: { skill: 'magic_pack_phalanx_lance', cooldown: 7.5, initialDelay: 3.2, warning: 1.6, count: 1, spread: 0, range: 460, allSynchronized: true },
  },
  doombrand: {
    id: 'doombrand', name: 'Doombrand', minLevel: 80, weight: 3, color: '#c46ee8',
    hint: 'Marks a ground sigil fed by every member holding sight to it; lure the pack behind cover to starve it.',
    activeLabel: 'Sight-fed sigil', inactiveLabel: 'Sight-fed sigil', rules: [],
    burst: { skill: 'magic_pack_doom_sigil', cooldown: 8.2, initialDelay: 3.2, warning: 2.1, flash: 0.4,
      breakDistance: 34, radius: 82, single: true, targetRange: 440, scaleByVisibleKin: 0.35 },
  },
  pendulum_gate: {
    id: 'pendulum_gate', name: 'Pendulum Gate', minLevel: 82, weight: 3, color: '#9cd2ff',
    hint: 'The cohort’s vanguard sweeps a steady clock-hand beam across the arena until felled.',
    activeLabel: 'Pendulum sweep', inactiveLabel: 'Pendulum sweep', rules: [],
    pendulum: { skill: 'magic_pack_pendulum_sweep', radius: 165, turnSpeed: 0.68, tick: 0.45, halfWidth: 10 },
  },
  chrono_echoes: {
    id: 'chrono_echoes', name: 'Chrono-Echoes', minLevel: 84, weight: 3, color: '#7ce8e0',
    hint: 'Ground eruptions leave a temporal ghost mark that detonates a second time after a short beat.',
    activeLabel: 'Temporal echo', inactiveLabel: 'Temporal echo', rules: [],
    burst: { skill: 'magic_pack_footfall', cooldown: 7.2, initialDelay: 2.8, warning: 1.45, flash: 0.35,
      breakDistance: 30, radius: 68, single: true, targetRange: 440, echoAfter: 1.8 },
  },
  gravity_tug: {
    id: 'gravity_tug', name: 'Gravity Tug', minLevel: 86, weight: 3, color: '#b88fe8',
    hint: 'Marks a central dark-star well that tugs foes inward when collapsing.',
    activeLabel: 'Dark-star well', inactiveLabel: 'Dark-star well', rules: [],
    burst: { skill: 'magic_pack_gravity_collapse', cooldown: 8.5, initialDelay: 3.2, warning: 1.5, flash: 0.4,
      breakDistance: 32, radius: 135, single: true, targetRange: 420, pullInward: 0.4 },
  },
  triad_prism: {
    id: 'triad_prism', name: 'Triad Prism', minLevel: 88, weight: 3, color: '#b6f2ff',
    hint: 'Plants a destructible prism crystal refracting three rotating rays; fight in the dark wedges or smash the crystal.',
    activeLabel: 'Refracting prism', inactiveLabel: 'Prism shattered', rules: [],
    fieldObj: { kind: 'prism', cooldown: 999, initialDelay: 1.0, duration: 999, radius: 155, skill: 'magic_pack_prism_ray' },
  },
  severed_shadow: {
    id: 'severed_shadow', name: 'Severed Shadow', minLevel: 90, weight: 3, color: '#8f7ae8',
    hint: 'At half life, a member’s shadow detaches and walks back to shield it; step through the shadow to disperse it.',
    activeLabel: 'Returning shadow', inactiveLabel: 'Shadow dispersed', rules: [],
    pod: { trigger: 'halfLife', mode: 'shadowReturn', fuse: 4.0, speed: 55, radius: 22, stompRadius: 28 },
  },
  eclipse_choir: {
    id: 'eclipse_choir', name: 'Eclipse Choir', minLevel: 92, weight: 3, color: '#ffd166',
    hint: 'Even and odd members alternate searing outer rings and freezing inner rings a beat apart.',
    activeLabel: 'Eclipse cadence', inactiveLabel: 'Eclipse cadence', rules: [],
    burst: {
      skill: 'magic_pack_eclipse_solar', cooldown: 8.8, initialDelay: 3.2, warning: 1.5, flash: 0.4,
      breakDistance: 34, radius: 175,
      paritySplit: { altSkill: 'magic_pack_eclipse_lunar', innerRadius: 90, stagger: 1.25 },
    },
  },
};
