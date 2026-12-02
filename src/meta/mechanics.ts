import { COMBO_RULES } from '../data/combos';
import { CONJURE_RIDERS } from '../data/conjury';
import { PROCS, type ProcEffect } from '../data/procs';
import { SKILLS } from '../data/skills';
import { SUPPORTS } from '../data/supports';
import { UNIQUES } from '../data/uniques';
import { uniqueDefinitionLines } from '../engine/itemchoices';
import { SHEET_CATS, SEATED_CAT_BY_STAT, sheetFamilyOf, statBlurbOf, statDetailOf, statRestingValue } from '../data/sheet';
import { formatModLine } from '../engine/items';
import { COMPANION_GRANT_PREFIX } from '../engine/companionGrants';
import { POCKET_GRANTS, TRAIL_GRANTS } from '../engine/fieldgrants';
import { STATUS_RELAYS } from '../engine/reception';
import { ATTRIBUTE_BEQUESTS } from '../engine/bequests';
import { procReference, procEffectReference } from '../engine/procReference';
import { ATTRIBUTES, ATTRIBUTE_IDS, DAMAGE_TYPES, STAT_DEFS, addedDamageStat, isAttributeId, type AttributeId, type DamageType, type Modifier } from '../engine/stats';
import { STATUS_DEFS, WET_STAND_STATUSES } from '../engine/status';
import type { PreviewRow } from '../engine/skillPreview';
import { DEFAULT_LEVELING, instanceDelivery, instanceEffects, instanceFollowUps, instanceSequels, instanceTurret, makeSkillInstance, parseSkillGrantStat, parseSlotGraftStat, type SkillDef, type SkillInstance, instanceAmalgam, instanceChannel, instanceChargeCost, instanceChargeUp, instanceChrono, instanceConduits, instanceContagion, instanceDischarge, instanceEmpower, instanceFuse, instanceGauge, instanceGuard, instanceOvercharge, instancePoiseReap, instancePool, instanceSelfStack, instanceShatterStatus, instanceTemporalAnchor } from '../engine/skills';

export interface MechanicTopic {
  key: string;
  title: string;
  description: string;
  detail?: string;
  tags: string[];
  facts: { label: string; value: string }[];
  related: string[];
}

const stat = (id: string) => 'stat/' + id;
const status = (id: string) => 'status/' + id;
export const skillReferenceKey = (id: string) => 'skill/' + id;
export function modifierLineTopic(id: string): string {
  const skill = parseSkillGrantStat(id);
  if (skill) return skillReferenceKey(skill);
  if (id.startsWith('proc_')) return 'proc/' + id.slice(5);
  if (id.startsWith('combo_')) return 'combo/' + id.slice(6);
  return isAttributeId(id) ? 'attr/' + id : stat(id);
}
export function modifierTopics(modifiers: readonly Modifier[]): string[] {
  return [...new Set(modifiers.flatMap(m => m.fromStat ? [m.stat,m.fromStat] : [m.stat]).map(modifierLineTopic))].filter(k => mechanicTitle(k));
}

function statSkillReference(id: string): string | undefined {
  if (id.startsWith(COMPANION_GRANT_PREFIX)) return id.slice(COMPANION_GRANT_PREFIX.length);
  if (id.startsWith('summonReservation_')) return id.slice('summonReservation_'.length);
  if (id.startsWith('trailGrant_')) return TRAIL_GRANTS[id.slice('trailGrant_'.length)]?.skillId;
  return undefined;
}

/** The compact item line can name the granted support or summon directly. */
export function modifierSubjectName(id: string): string | undefined {
  const graft = parseSlotGraftStat(id);
  if (graft) return SUPPORTS[graft.gemId]?.name;
  const skill = statSkillReference(id);
  return skill ? SKILLS[skill]?.name : undefined;
}
interface PreviewRuleDef {
  title: string;
  tag?: string;
  aliases?: string[];
  description: string;
  detail?: string;
  facts?: { label: string; value: string }[];
  related: string[];
}

/** Preview, passive and itemization concepts that describe a rule rather than a single character statistic. */
const previewRules: Record<string, PreviewRuleDef> = {
  catoptricOptics: {title:'Catoptric & dioptric optics',description:'Optical apparatuses — Speculums, Prisms and Condensers — intercept friendly beams and projectiles to reflect them around corners, split them into spectral fans, or concentrate their reach and damage, while pulsing ambient glints on their own interval. Focal Convergence commands every active apparatus in range to fire convergent rays onto the target point.',related:['stat/opticGain','stat/opticBounceCount','stat/opticSplitCount','stat/opticRange','stat/opticFlareDamage','stat/constructMaxCount','stat/constructCastRate']},
  boneArmature: {title:'Bone armatures & catenary wires',description:'Armatures — Guignols, Manikins and Caryatids — are crux-wired figures tethered to you by a live Catenary Wire that shears enemies crossing the line. Pressing an Armature art at capacity glide-sweeps the figure across the stage, your direct offensive arts relay from active Armatures (or originate directly out of them with Ventriloquist Projection), and choreography commands reel, spin, or swap places with them.',related:['stat/armatureGain','stat/armatureMaxCount','stat/armatureRange','stat/catenaryDamage','stat/armatureOrigin','stat/tetherDamage','stat/tetherWidth','stat/constructMaxCount','stat/constructCastRate']},
  telluricMagnetism: {title:'Telluric poles & magnetic physics',description:'Telluric arts stamp enemies and Lodestar Terrellas with Boreal Pole (+) or Austral Pole (−). Like poles violently repel foes into dungeon walls and blockers for collision impact damage; opposite poles drag foes together into a Bipolar Clash shockwave, and stamping the opposite pole onto an already-polarized target immediately detonates a Flux Collapse. Friendly projectiles passing through a Terrella field rail-accelerate, while Great Declination inverts, converges, or expels active poles.',related:['status/boreal_pole','status/austral_pole','stat/telluricGain','stat/telluricForce','stat/telluricRange','stat/fluxDischarge','stat/telluricMaxPoles','stat/dipolarOnHit','stat/impactDamage']},
  caparisonMounts: {title:'Caparison steeds & mounted combat',description:'Caparison steed summons seat you directly in the saddle of a bridled war-destrier or dorsal howdah-colossus. While mounted, your movement steers the steed at Saddle Stride pace, its barding intercepts a share of incoming life wounds, galloping tramples enemies in path with Hoof-Trampled, and you can cast or channel on the move using Saddle Cast Mobility. Cavalry tilts charge without dismounting, Stirrup Cleave triggers synchronized steed hoof-quakes, Twin-Seat Howdahs crew an autonomous Clockwork Outrider behind you, and Cantle Vault either backflips off in a stampede or whistle-remounts from afar.',related:['status/hoof_trampled','status/unhorsed','stat/caparisonGain','stat/bardingIntercept','stat/trampleForce','stat/saddleStride','stat/stirrupPoise','stat/saddleCastMobility','stat/minionLife','stat/minionDamage']},
  fourthWall: {title:'The edge of your vision',description:'Fourth-wall projectiles and carom flights bank off the edge of your vision as a real physical boundary. Each vision-edge rebound re-arms a projectile’s flight range and hit ledger, while carom flights rebound off both dungeon walls and the edge of your vision.',related:['stat/projFrameBounce','status/caroming','status/caroming_free','status/sealed_horizon']},
  damagePool: {title:'Damage reservoirs',description:'A damage reservoir accumulates banked energy from its named combat feed up to its reservoir capacity. Pressing the art either bursts the banked pool in one blast or toggles a sustained venting aura until the pool runs dry.',related:['stat/poolCap','stat/damage','stat/aoeRadius']},
  doomFuse: {title:'Delayed fuses',description:'Fused arts plant a ticking fuse that detonates when its timer expires rather than resolving immediately. Fuse Delay scales the countdown, while Fuse Power multiplies the detonation.',related:['stat/fuseDelay','stat/fusePower','stat/effectDuration']},
  embodiment: {title:'Shapeshift & embodiment',description:'Shapeshifting moves your seat into a minted vessel at your level while carrying your real body safely out of reach. Form power and duration scale with Possession Power and Possession Duration; if the vessel falls, you return to your own body briefly staggered.',related:['stat/possessPower','stat/possessDuration']},
  amalgamFusion: {title:'Amalgam fusion',description:'Channeling an amalgam rite draws nearby minions you own into the crucible. Releasing the channel fuses the consumed bodies into one towering colossus whose size, life, and damage scale per minion fed.',related:['stat/minionDamage','stat/minionLife','stat/effectDuration']},
  guardStance: {title:'Guard stances, parries & shield bashes',description:'Hold the stance to raise a directional shield scaled by Guard Strength that intercepts incoming hits and projectiles. Blocking inside the opening Parry Window costs no guard health and ripostes or reflects the blow; releasing once armed unleashes a Shield Bash scaled by remaining guard health, or by absorbed damage when Bash Invert is active.',related:['stat/guardStrength','stat/guardHoldTime','stat/guardParry','stat/guardParryPower','stat/bashInvert','status/stun']},
  shellGuard: {title:'Directional shell guards',description:'An active form or stance can sheath you in a directional or all-round carapace pool scaled by Guard Strength. Hits arriving inside its arc drain the shell before your other pools, and the shell regenerates after a brief delay without taking shell hits.',related:['stat/guardStrength','stat/damageTaken','stat/effectDuration']},
  lifeSeal: {title:'Life seals & missing-life covenants',description:'Sealing your life locks your current life as a ceiling against healing for the form’s duration while granting dynamic damage reduction per missing life up to a cap and staggering a share of incoming hit damage over time. When the seal expires or releases, its deactivation rite scales with time held and missing life.',related:['stat/life','stat/damageTaken','stat/staggerFrac','stat/effectDuration']},
  breakableConstruct: {title:'Breakable constructs & demolition bursts',description:'Breakable constructs block movement or occupy ground while permitting your own attacks to strike and demolish them at an amplified owner-damage multiplier. Destroying a segment triggers its Death Burst around the shattered post.',related:['stat/constructMaxCount','stat/minionLife','stat/minionDamage','stat/aoeRadius']},
  contagionSpread: {title:'Contagion & epidemic spread',description:'Struck targets become living release sites after a brief delay, casting the contagion payload outward onto fresh nearby foes across decaying generations.',related:['stat/aoeRadius','stat/damage','stat/effectDuration']},
  echoRiders: {title:'Echo mirages & phantom doubles',description:'Echo constructs raise hovering shoulder-mirages or ground-holding mimic doubles wearing your silhouette. Hover mirages fire their bound art autonomously on an interval, while mimic doubles replay your offensive casts at Mirage Damage potency.',related:['stat/mirageCount','stat/mirageDamage','stat/constructCastRate','stat/effectDuration']},
  staticDischarge: {title:'Static discharge & charge arcs',description:'While holding banked charges of the named kind, bolts leap automatically to nearby enemies on an interval, spending one charge per arc and firing faster when more charges are held.',related:['stat/chargeCap','stat/aoeRadius','stat/damage']},
  embedNetwork: {title:'Planted anchors & beam lattices',description:'Projectiles with Plant on Land lodge standing anchors where their flight ends. Anchors with beam networks string slicing arcs scaled by Tether Damage and Tether Width to nearby sibling anchors on an interval, and run-over triggers detonate or collect when stepped across (re-arming instead of expiring when Embed Re-Arm Cooldown is positive).',related:['stat/constructMaxCount','stat/tetherDamage','stat/tetherWidth','stat/aoeRadius','stat/effectDuration','stat/embedIcd']},
  stasisChrono: {title:'Chronomancy & time-stop fields',description:'Chronomantic time-stops freeze enemy timeflow, casts, and mid-air enemy projectiles inside their field while team-exempt allies continue acting at full speed.',related:['stat/effectDuration','stat/aoeRadius','stat/cooldownRecovery','status/stasis','status/temporal_drag']},
  runeInvocation: {title:'Rune weaving & invocations',description:'Elemental and schoolless spells inscribe Ember, Rime, Arc, or Glyph runes into your Invocation sequence up to your Rune Capacity. Releasing an Invocation consumes the woven sequence to fire a combined working converted to the closing rune’s element and amplified per rune spent.',related:['stat/runeCap','stat/castSpeed','stat/damage']},
  elementalRemnants: {title:'Elemental remnants',description:'Shed Fire, Cold, and Lightning remnants linger on the battlefield as collectible elemental motes. Picking up a remnant empowers your next cast of its matching element.',related:['stat/remnantChance','stat/remnantOnCast','stat/damage']},
  resourceConduit: {title:'Resource conduits',description:'While holding or sustaining the art, a resource conduit continuously drains its source pool above its safety floor to feed its destination pool at an exchange ratio scaled by Conduit Efficiency and drawn at a pace scaled by Conduit Rate. Conduits pause automatically whenever the destination pool is full.',related:['stat/conduitEfficiency','stat/conduitRate','stat/ward','stat/poise','stat/energyShield']},
  ultimateGauge: {title:'Gathering gauges & overflow',description:'Gathering arts build their own per-art bank from combat feeds (hits, kills, collected orbs) and passive regeneration rather than a simple cooldown. Overflow gauges continue banking past their readiness mark up to their bank ceiling, multiplying release damage, strike counts, shed remnants, and wards proportionally.',related:['stat/gaugeGain','stat/gaugeNeed','stat/gaugeLockout']},
  corpseRites: {title:'Corpse rites, exhumation & sacrifice',description:'Exhuming arts raise fresh corpses scaled by Corpse Batch, corpse-dragging rites gather nearby dead into one tight pyre, plural corpse feasts consume stacked corpses to multiply area and fuel, and minion-detonation rites command temporary summons to explode for a share of their maximum life.',related:['stat/corpseBatch','stat/minionLife','stat/minionDamage','stat/aoeRadius']},
  conjuryWeather: {title:'Conjured clouds & living weather',description:'Conjured clouds pave standable sky-bridges over conjurable chasms and dress occupants in living weather — granting Windlane, Stormlaced, Fogveiled, or Silverlined blessings to allies while afflicting enemies with Smothered or Winded. Heeling clouds follow at your knees continuously.',related:['status/windlane','status/stormlaced','status/silverlined','status/fogveiled','status/smothered','status/winded','stat/aoeRadius','stat/effectDuration']},
  steamScald: {title:'Steam vents & scald ruptures',description:'Planted steam banks veil your footing and block ranged enemy sightlines while leaving your shots clear. Scald banks burning heat onto struck targets, and Rupture effects immediately consume a share of banked Scald or DoT damage in one amplified elemental burst.',related:['status/scald','status/fogveiled','stat/dotRupture','stat/aoeRadius','stat/effectDuration']},
  grappleThrow: {title:'Grapples, holds & throws',description:'Grapple arts seize enemies whose effective weight falls within your Grip Power ratio — hoisting, dragging, pinning, or swallowing them until broken or thrown. Throw releases hurl the held catch along your aim with Shove Authority, dealing send-off damage plus wall-arrest and bowling-lane collision wounds.',related:['stat/gripPower','stat/shoveAuthority','stat/impactDamage','status/carried','status/pinned']},
  liteSwarm: {title:'Swarm pours & brood throngs',description:'Swarm-pouring arts release waves of lightweight broodlings, mites, or gnatlings around the impact point. Owned swarms orbit their keeper as a living veil, latch onto nearby prey, and obey throng focus commands.',related:['stat/minionDamage','stat/aoeRadius','status/harried']},
  crowdEmpower: {title:'Crowd empowerment',description:'Crowd-empowered arts tally nearby enemies at cast time with higher weights for magic, rare, crowned, and boss foes, multiplying the art’s damage or granting stacked blessings per point of crowd power.',related:['stat/damage','stat/aoeRadius']},
  invocation: {title:'Rune weaving',description:'Cast spells to bank runes. The runes you have woven determine which working an invocation can release.',related:['stat/runeCap']},
  skillCost: {title:'Art cost',description:'The cast lists the resources your character would spend for one use. Added costs, cost multipliers and effects that shift payment between life and mana can change the amount shown.',related:['stat/manaCost','stat/addedManaCost','stat/addedLifeCost','stat/costToLife','stat/costToMana']},
  paymentShield: {title:'Payment shield',description:'Paying an art cost with life or mana can grant a temporary absorb shield. The amount depends on the resources actually paid, up to a share of maximum life. The stronger pool survives.',related:['stat/costWard_life','stat/costWard_mana','stat/costWardCap','stat/costWardDuration']},
  castGuard: {title:'Cast guard',description:'Some guard disciplines turn a raised shield into an instant cast. A share of the guard’s capacity becomes a temporary absorb shield.',related:['stat/guardStrength','stat/absorbPower','stat/effectDuration']},
  patientShield: {title:'Patient shield',description:'After the required time without casting, your next qualifying guard cast grants a larger, longer-lasting shield.',related:['rule/castGuard']},
  hitCycle: {title:'Landed-hit cycle',description:'Each qualifying hit advances the sequence. Its final hit completes the cycle and resets the count. The art determines the reward for each stage.',related:['stat/damage']},
  axeRecovery: {title:'Axe recovery',description:'Retrieve the thrown axe to use it again. A missed throw delays recovery. Arts with an airborne catch can release an additional attack when you intercept the returning axe before it lands.',related:['rule/hitCycle']},
  castingSweeps: {title:'Casting sweeps',description:'These attacks occur during the windup of the throw. Each sweep has its own timing in the casting sequence.',related:['stat/attackSpeed']},
  meleeRelease: {title:'Armed melee release',description:'Toggle the art on to arm it. A landed melee attack releases the armed art and pays its cost.',related:['stat/manaCost']},
  summonedForms: {title:'Summoned forms',description:'A summon can create a fixed creature or draw from a pool. Each form brings its own abilities. The Character art ribbon shows the abilities of a particular summoned body.',related:['rule/minionArts','stat/minionMaxCount']},
  minionArts: {title:'Minion abilities',description:'Each summoned form has its own ability set. Its summoning art can add or replace abilities, so two forms can use different attacks or spells.',related:['stat/minionDamage','stat/minionHaste']},
  escort: {title:'Escort formation',description:'An escort stays near its keeper and attacks from its assigned position. The formation limits how far it will pursue a target.',related:['rule/summonedForms']},
  consolidation: {title:'Consolidated summon',description:'Several capacity slots can support one body. Additional slots strengthen that summon while the number of bodies stays the same.',related:['stat/minionMaxCount']},
  replenishment: {title:'Passive replenishment',description:'While the art is seated on the bar, free slots refill in batches after an interval. Where a toggle is available, pausing births preserves existing summons.',related:['stat/minionRespawnTime','stat/summonCount','stat/minionMaxCount']},
  minionLifespan: {title:'Minion lifespan',description:'A timed summon expires at the end of its lifespan. Effect Duration scales that timer. A summon with no lifespan limit can remain until destroyed or dismissed.',related:['stat/effectDuration','stat/minionLife']},
  livingWrit: {title:'Living writs',description:'A writ waits on the ground and binds to an enemy within reach. While bound, it tolls autonomously at an interval scaled by your cast speed and writ toll frequency. When its bearer dies, any remaining duration passes to another nearby enemy.',related:['stat/writMaxCount','stat/writPerTarget','stat/writTickRate','stat/writBindRange','stat/writHostDamage','stat/writSurgeDamage','stat/writSeekSpeed','stat/castSpeed','stat/effectDuration']},
  exaltedAffix: {title:'Exalted affix',tag:'Itemization',description:'A drop-only T0 crown on high-level Rare gear whose continuous stat range rolls 30% stronger than craftable T1 ceilings. Earned through high-level and high-Roll-Potency encounters; cannot be forged at the Crafting Bench or rerolled at the Oracle Stone.',related:['rule/rollPotency','rule/sealedAffix','rule/exquisiteAffix']},
  sealedAffix: {title:'Sealed affix',tag:'Itemization',description:'An affix permanently bound into an item’s dedicated 7th Sealed slot outside natural prefix and suffix caps, leaving a natural slot free for drops or bench-crafting. Once sealed, the Oracle Stone and Crafting Bench will not overwrite it.',related:['rule/exaltedAffix','rule/craftedAffix']},
  exquisiteAffix: {title:'Exquisite affix',tag:'Itemization',description:'A Magic-item exclusive ceiling tier (marked EX) rolling 18% stronger than Rare T1. Content Roll Potency increases Exquisite odds so focused 1–2 line Magic items remain competitive endgame pieces.',related:['rule/rollPotency','rule/exaltedAffix']},
  craftedAffix: {title:'Bench-crafted affix',tag:'Itemization',description:'An affix forged onto an open prefix or suffix slot at the Blacksmith’s Crafting Bench. Re-forging replaces your existing bench-crafted line; the Oracle Stone leaves bench-work untouched.',related:['rule/sealedAffix','rule/exaltedAffix']},
  rollPotency: {title:'Roll Potency',tag:'Itemization',description:'Content-driven drop quality earned exclusively from dangerous encounters, Fractures, Breaches, Abyssal Descents, Realms, Quickening surges, risk-reward altars, elites and bosses—never worn on player gear. Weights affix tiers toward the item’s ilvl ceiling, skews rolls upward across Common, Magic, Rare and Unique drops, and modestly spreads open-world rarities while keeping wild Uniques scarce.',related:['rule/exaltedAffix','rule/exquisiteAffix']},
  equilibriumWard: {title:'Equilibrium Ward',tag:'Defense',aliases:['Ward'],description:'Ward absorbs hit damage before Life and Energy Shield and only decays while standing above your Ward Decay Threshold. Continuous sources—Ward per Second, Mana Spent to Ward, and Missing Life to Ward—hold steady at that equilibrium floor.',related:['stat/wardThreshold','stat/wardPerSec','stat/manaSpentToWard','stat/missingLifeToWardRate','stat/wardGain','stat/wardDecay']},
  bastionThreshold: {title:'Bastion mitigation',tag:'Defense',aliases:['low life'],description:'Reduces strictly the portion of incoming Life wounds that lands below your Low-Life Threshold, splitting threshold-crossing blows proportionally between unmitigated Life above the line and reinforced Life below it.',related:['stat/bastionMitigation','stat/lowLifeThreshold','stat/life']},
  brewedReadiness: {title:'Brewed readiness',tag:'Combat mechanic',aliases:['Brewed Readiness','Brewed Readiness stack'],description:'Slotted arts with a base cooldown above 8 seconds accrue 1 Brewed Readiness stack (up to 5) for each full effective cooldown duration they stand ready and unpressed—steeping faster as you invest in Cooldown Recovery. Casting the art consumes its stacks to multiply its hit damage and area of effect.',related:['stat/fermentPower','stat/fermentAoe','stat/cooldownRecovery']},
  triadicChord: {title:'Triadic chord',tag:'Combat mechanic',aliases:['Resonance Note','Resonance Chord'],description:'Landing hits whose dominant damage type differs from the previous hit climbs Resonance Notes (1 → 2 → 3). Resolving the 3rd distinct note with Resonance Chord Power unleashes MORE hit damage alongside a burst of Ward and Mana.',related:['stat/chordPower','stat/damage','stat/wardGain']},
  tidalPendulum: {title:'Tidal Mana pendulum',tag:'Combat mechanic',aliases:['Tidal Mana Swing','Tidal Mana'],description:'Crossing between High Tide (at least 75% Mana) and Low Tide (at most 35% Mana) banks Tidal Mana Swings (up to 6), multiplying hit damage and Ward Gained while active.',related:['stat/tidalPendulumPower','stat/mana','stat/manaCost','stat/wardGain']},
  primordialInvocation: {
    title: 'Primordial Invocation',
    tag: 'Minion mechanic',
    aliases: ['Primordial Invocations'],
    description: 'Each active Golem under your command invokes an additional primordial boon determined by its elemental or material lineage. Harmonic Concordat amplifies every active Invocation per distinct Golem type.',
    facts: [
      { label: 'Stone Golem', value: '+16% more Armor and +45 (+5 per character level) flat Armor to you' },
      { label: 'Bone Golem', value: '220-radius Ossuary Edge: +5 (+0.9 per character level) flat Physical hit damage to nearby physical minions' },
      { label: 'Fire Golem', value: '180-radius Scorching Aura: −7% Fire Resistance to nearby enemies' },
      { label: 'Ice Golem', value: '+6% Critical Strike Chance and 18% increased Accuracy to you' },
      { label: 'Blood Golem', value: 'Heals you for 5% of its hit damage (up to 8% max Life/s) and grants +1.4% Life Regenerated/s' },
    ],
    related: ['rule/stoneInvocation', 'rule/boneInvocation', 'rule/fireInvocation', 'rule/iceInvocation', 'rule/bloodInvocation', 'stat/golemPrimordialBond', 'stat/golemConcordatScale'],
  },
  stoneInvocation: {
    title: 'Stone Invocation',
    tag: 'Minion mechanic',
    description: 'While an active Stone Golem serves you on the same floor, Primordial Invocation wraps you in a living granite mantle that multiplies your total Armor and adds level-scaled flat Armor.',
    facts: [
      { label: 'More Armor', value: '+16% more Armor' },
      { label: 'Flat Armor', value: '+45 (+5 per character level)' },
      { label: 'Concordat scaling', value: 'Multiplied by Harmonic Concordat per distinct active Golem type' },
    ],
    related: ['rule/primordialInvocation', 'stat/golemPrimordialBond', 'stat/golemConcordatScale', 'stat/armor'],
  },
  boneInvocation: {
    title: 'Bone Invocation',
    tag: 'Minion mechanic',
    description: 'While an active Bone Golem serves you, Primordial Invocation projects an Ossuary Edge aura around it that adds level-scaled flat Physical hit damage exclusively to physical-dealing minions in range.',
    facts: [
      { label: 'Aura radius', value: '220 (scaled by Area of Effect)' },
      { label: 'Added minion hit damage', value: '+5 (+0.9 per character level) Physical' },
      { label: 'Eligible recipients', value: 'Friendly minions whose hits carry the Physical tag' },
    ],
    related: ['rule/primordialInvocation', 'stat/golemPrimordialBond', 'stat/golemConcordatScale', 'stat/minionDamage', 'stat/aoeRadius'],
  },
  fireInvocation: {
    title: 'Fire Invocation',
    tag: 'Minion mechanic',
    description: 'While an active Fire Golem serves you, Primordial Invocation radiates a continuous Scorching Aura around the Golem that lowers nearby enemies’ Fire Resistance.',
    facts: [
      { label: 'Base aura radius', value: '180 (scaled by Area of Effect and Superheat stacks)' },
      { label: 'Enemy Fire Resistance', value: '−7% while inside the aura' },
      { label: 'Concordat scaling', value: 'Multiplied by Harmonic Concordat per distinct active Golem type' },
    ],
    related: ['rule/primordialInvocation', 'stat/golemPrimordialBond', 'stat/golemConcordatScale', 'stat/fireRes', 'stat/aoeRadius'],
  },
  iceInvocation: {
    title: 'Ice Invocation',
    tag: 'Minion mechanic',
    description: 'While an active Ice Golem serves you on the same floor, Primordial Invocation sharpens your strikes with flat Critical Strike Chance and increased Accuracy.',
    facts: [
      { label: 'Critical Strike Chance', value: '+6% flat' },
      { label: 'Accuracy', value: '+18% increased' },
      { label: 'Concordat scaling', value: 'Multiplied by Harmonic Concordat per distinct active Golem type' },
    ],
    related: ['rule/primordialInvocation', 'stat/golemPrimordialBond', 'stat/golemConcordatScale', 'stat/critChance', 'stat/accuracy'],
  },
  bloodInvocation: {
    title: 'Blood Invocation',
    tag: 'Minion mechanic',
    description: 'While an active Blood Golem serves you on the same floor, Primordial Invocation siphons a share of its landed hit damage directly into your Life pool and sustains continuous Life Regeneration.',
    facts: [
      { label: 'Hit siphon to owner', value: '5% of Blood Golem hit damage dealt (up to 8% of your max Life per second)' },
      { label: 'Continuous recovery', value: '+1.4% of maximum Life regenerated per second' },
      { label: 'Concordat scaling', value: 'Multiplied by Harmonic Concordat per distinct active Golem type' },
    ],
    related: ['rule/primordialInvocation', 'stat/golemPrimordialBond', 'stat/golemConcordatScale', 'stat/lifeRegenPct', 'stat/life'],
  },
  packConduct: {
    title: 'Pack Conduct',
    tag: 'Companion mechanic',
    aliases: ['Companion Stance'],
    description: 'An active Tamed Beast empowers both itself and you based on its assigned Companion Stance order, allowing you to shift between offensive pressure, frontline mitigation, or swift recovery.',
    facts: [
      { label: 'Aggressive Stance', value: 'Beast gains +18% Critical Chance · You gain +8% increased Attack & Cast Speed' },
      { label: 'Defensive Stance', value: 'Beast takes 18% less damage · You gain +15% increased Armor & +1.0% Life Regen/s' },
      { label: 'Passive Stance', value: 'Beast regenerates 4% Life/s · You gain +12% Movement Speed & +15% Evasion' },
    ],
    related: ['stat/beastStanceMastery', 'stat/minionLife', 'stat/attackSpeed', 'stat/armor', 'stat/evasion'],
  },
  glacialAvalanche: {
    title: 'Glacial Avalanche',
    tag: 'Minion mechanic',
    description: 'Raising more than 3 Ice Golems simultaneously collapses them into a roaring Glacial Avalanche landslide that surges toward the nearest enemy, crushing and chilling foes in its path while rapidly draining the surging Golems’ Life.',
    facts: [
      { label: 'Trigger threshold', value: '4 or more active Ice Golems simultaneously' },
      { label: 'Reservation trade-off', value: '200% more Mana Reservation (3× base reservation)' },
      { label: 'Landslide self-drain', value: '65% of surging Ice Golems’ maximum Life per second en route' },
    ],
    related: ['stat/iceGolemAvalanche', 'stat/minionMaxCount', 'status/chill'],
  },
  juggernautMomentum: {
    title: 'Unstoppable Momentum',
    tag: 'Combat mechanic',
    aliases: ['Juggernaut Momentum'],
    description: 'Moving continuously for 0.8 seconds builds Unstoppable Momentum: you cannot be slowed below base movement speed, ignore Poise crowd-control, take 20% less damage, and body-check colliding enemies for Physical damage scaled by Armor and Poise.',
    facts: [
      { label: 'Ramp time', value: '0.8s of continuous movement' },
      { label: 'While moving', value: 'Slow floor at base pace · Poise CC immunity · 20% less damage taken' },
      { label: 'Collision trample', value: 'Physical body-check scaled by Armor + Poise (1.0s per-target cooldown)' },
    ],
    related: ['stat/juggernautStride', 'stat/armor', 'stat/poise', 'stat/moveSpeed'],
  },
  shatterglassShard: {
    title: 'Shatterglass Shard',
    tag: 'Combat mechanic',
    description: 'Critical strikes refract a tri-elemental prism bolt (Fire, Cold, and Lightning) from the struck victim to up to 2 nearby enemies.',
    facts: [
      { label: 'Trigger', value: 'Critical Strike landed (1.2s cooldown)' },
      { label: 'Refracted payload', value: '45% of hit damage split across Fire, Cold, and Lightning to up to 2 foes' },
    ],
    related: ['stat/shatterglassCrit', 'stat/critChance', 'stat/damage'],
  },
  skyfallVolley: {
    title: 'Skyfall Pinning Volley',
    tag: 'Combat mechanic',
    aliases: ['Skyfall volley'],
    description: 'Every 4th projectile art cast calls down a delayed rain of pinning arrows at the target location, dealing Physical projectile damage and slowing struck enemies.',
    facts: [
      { label: 'Cadence', value: 'Every 4th projectile art cast (0.4s impact delay)' },
      { label: 'Impact area & pin', value: '130 base radius (scaled by Area of Effect) · 35% movement slow' },
    ],
    related: ['stat/skyfallVolley', 'stat/projectileCount', 'stat/aoeRadius'],
  },
  soulBoundMartyrs: {
    title: 'Soul-Bound Martyrs',
    tag: 'Minion mechanic',
    description: 'Heavy incoming hits are intercepted by nearby living minions, which sacrifice a portion of their current Life to absorb the blow for you and detonate a Chaos Soul-Burst.',
    facts: [
      { label: 'Trigger threshold', value: 'Incoming hit ≥ 15% of your maximum Life (2.5s cooldown)' },
      { label: 'Martyr intercept', value: 'Up to 2 minions within 280 range sacrifice 20% current Life as a 2× absorb shield' },
      { label: 'Retaliation', value: '120-radius Chaos Soul-Burst around each sacrificing minion' },
    ],
    related: ['stat/soulPactIntercept', 'stat/minionMaxCount', 'stat/minionLife'],
  },
  machSlipstream: {
    title: 'Mach Slipstream',
    tag: 'Combat mechanic',
    aliases: ['Sonic Boom'],
    description: 'Attack hits build Mach Slipstream stacks. Reaching 8 stacks releases a concussive Sonic Boom shockwave that deals Physical damage, shatters Poise, and knocks enemies back.',
    facts: [
      { label: 'Stack threshold', value: '8 landed attack hits (1.5s Sonic Boom cooldown)' },
      { label: 'Shockwave', value: '165 radius · Physical damage · breaks 30% of enemy maximum Poise + knockback' },
    ],
    related: ['stat/sonicSlipstream', 'stat/attackSpeed', 'stat/poiseDamage'],
  },
  chronoSnap: {
    title: 'Chrono-Snap',
    tag: 'Combat mechanic',
    aliases: ['Chrono-Rewind'],
    description: 'Whenever one of your temporary buffs expires naturally, your clockwork snaps a Lightning pulse around you and shaves active art cooldowns.',
    facts: [
      { label: 'Trigger', value: 'Natural temporary buff expiry (1.2s cooldown)' },
      { label: 'Effect', value: '135-radius Lightning pulse · −0.6s on active art cooldowns' },
    ],
    related: ['stat/unwoundSnapback', 'stat/cooldownRecovery', 'stat/effectDuration'],
  },
  stanceDance: {
    title: 'Melee Stance-Dance',
    tag: 'Combat mechanic',
    aliases: ['Cleaving Stance', 'Thrusting Stance'],
    description: 'Each melee art cast alternates your martial posture for 4 seconds between sweeping crowd-cleaves and armor-piercing single-target thrusts.',
    facts: [
      { label: 'Cleaving Stance', value: '+20% melee Area Radius and +25% melee Bleed chance (4s)' },
      { label: 'Thrusting Stance', value: '+30% melee Critical Multiplier and +12% melee Armor Penetration (4s)' },
    ],
    related: ['stat/stanceDanceMelee', 'stat/aoeRadius', 'stat/critMulti', 'stat/armorPen', 'status/bleed'],
  },
  crosshairLock: {
    title: 'Crosshair Lock',
    tag: 'Combat mechanic',
    aliases: ['Crosshair lock'],
    description: 'Distant projectile hits sight a Crosshair Lock on the target; the 3rd sighted shot guarantees a Critical Strike with bonus MORE damage and splinters to a nearby foe.',
    facts: [
      { label: 'Range requirement', value: 'Target at least 180 units away (stacks last 4s)' },
      { label: '3rd-shot payoff', value: 'Guaranteed Critical Strike · +30% more damage · splinters to 1 nearby foe' },
    ],
    related: ['stat/deadeyeSpotWeakness', 'stat/farShotDamage', 'stat/critMulti'],
  },
  adaptiveCarapace: {
    title: 'Adaptive Carapace',
    tag: 'Defense',
    description: 'Taking Fire, Cold, or Lightning hit damage attunes your carapace to that element for 5 seconds, raising its maximum resistance and reducing further damage of that element.',
    facts: [
      { label: 'Trigger', value: 'Fire, Cold, or Lightning hit taken (3s cooldown)' },
      { label: 'Attuned defense (5s)', value: '+4% maximum resistance and 15% less damage taken of that element' },
    ],
    related: ['stat/adaptiveElemShield', 'stat/fireRes', 'stat/coldRes', 'stat/lightningRes'],
  },
  threefoldBreach: {
    title: 'Cross-Elemental Exposure',
    tag: 'Combat mechanic',
    description: 'Elemental hits expose struck enemies to the OTHER two elements rather than the hit’s own dominant element, rewarding multi-element rotation.',
    facts: [
      { label: 'Exposure', value: '−10% enemy resistance to the two non-dominant elements for 4s' },
      { label: 'Example', value: 'A Fire hit exposes Cold and Lightning; a Cold hit exposes Fire and Lightning' },
    ],
    related: ['stat/adaptivePrismExposure', 'stat/firePen', 'stat/coldPen', 'stat/lightningPen'],
  },
  syzygyEquilibrium: {title:'Syzygy pendulum, equinox transits & totality',description:'Syzygy arts drive an opposing horological pendulum between −100 (Lunar Aphelion) and +100 (Solar Perihelion), resting at the Meridian (0). Casting an opposing aspect multiplies damage via Counterweight Rebound proportional to live needle depth; crossing 0 unleashes an Equinox Transit shockwave that restores Mana and Ward, marks foes with Penumbra Marked, and commands active Armillary Escapements to fire Synchronized Meridian Beams. Driving the needle to ±100 erupts in a Corona or Umbra blast, grants Syzygy Totality overdrive (haste and Twin-Aspect Equinox echoes), and resets the needle to 0. Horologe and Bimetallic Escapement inscriptions couple non-Syzygy arts directly into the pendulum.',related:['status/penumbra_marked','stat/syzygyGain','stat/syzygySwing','stat/equinoxBurst','stat/counterweightBonus','stat/totalityDuration','stat/escapementBridge']},
  cultivarAlchemy: {title:'Cultivar flora, 3-stage maturation & scion grafting',description:'Planted Cultivar flora — Rootstock Bulbs, Espalier Briars, Dew-Bell Censers, and Wild Radicles — mature continuously from Sprout (Stage 1) through Sapling (Stage 2) to Canopy (Stage 3), expanding radius and pulse potency at each stage. Brushing a Cultivar with any friendly cast, projectile, or Foliar Feed surges its growth and grafts an Elemental Scion matching the working’s element: Fire → Pyre-Briar (Burn), Cold → Rime-Calyx (Chill), Lightning → Fulgur-Bough (Shock + Chain Arc), or Chaos → Carrion-Pitcher (Poison + Pull). Cambium Lash commands mature Saplings and Canopies to snap in unison, while Sovereign Harvest detonates Overbloom blasts around every Cultivar, ascends them to Canopy, or coppice-reseeds fresh Saplings.',related:['status/spore_pollinated','stat/cultivarGain','stat/cultivarGrowth','stat/scionPotency','stat/canopyRadius','stat/cultivarCap','stat/verdantGraft']},
  leydenCrucible: {title:'Leyden vessels, projectile catching & supercharged re-fire',description:'Leyden-Aegis workings physically catch and dissolve hostile projectiles in flight — through Vortex Palm sweeps, deployed Leyden Catch-Bell fields, active Spell-Sponge Mantles, or Vortex Guard-Rim bridges — while Spell-Sponge Hit Absorption shaves incoming hit damage before pool soak. Harvested enemy offense banks as visible orbiting Leyden Charges (up to 5 + Leyden Charge Capacity) and attunes your vessel to the captured threat’s element. Banked Charges hold steady until you manually aim and spend them via Capacitor Rebound (+1 supercharged projectile and +20% more damage per spent Charge), Recoil Piledriver (Captured-Element Afterblast), Galvanic Re-Firer, or Sovereign Discharge.',related:['status/aegis_sheared','stat/leydenGain','stat/catchRadius','stat/reboundPotency','stat/spongeMitigation','stat/leydenCap','stat/leydenBridge']},
  glassCage: {title:'Glass cages & shatter ruptures',description:'Glass Cage arts encase struck enemies in a crystalline Glassbound shell scaled by Absorb Power. Incoming damage chips the cage before life or shields; cracking the cage before its timer runs out detonates an area Shatter Rupture for a high multiple of the shell’s maximum capacity, whereas an unbroken cage melts harmlessly when its clock expires.',related:['status/glassbound','stat/absorbPower','stat/aoeRadius','stat/effectDuration']},
  temporalAnchor: {title:'Temporal anchors & action-echo replays',description:'Stamps a Chronal Hourglass Anchor at cast that snapshots your pools and records real offensive arts cast during its window. When the anchor expires, it optionally rewinds lost Life, Mana, and Energy Shield, snaps you back to the anchor, and spawns a chronal afterimage that replays every recorded art in sequence at its Replay Scale.',related:['stat/effectDuration','stat/castSpeed','stat/attackSpeed','stat/cooldownRecovery']},
  crucibleLaws: {title:'Crucible domain laws',description:'Crucible domains rewrite local combat physics inside their perimeter: Ricochet Cages rebound friendly projectiles inward with compounding damage; Gravity Wells fence enemies inside and slam shoved foes into the iron rim as wall-impacts; Shared Ledgers splash a share of post-mitigation hit damage across peer enemies inside; and Overdrive Floors compress non-Ultimate cooldowns and refund mana for casts made inside.',related:['stat/aoeRadius','stat/effectDuration','stat/impactDamage','stat/cooldownRecovery']},
  gestaltArray: {title:'Gestalt array conductors',description:'Gestalt Conductors link active Constructs, Minions, and Impale anchors into a synchronized firing geometry: Lattice strings perimeter and star-diagonal razor wires (+bonus on intersecting wires); Converge pulls foes inward while every node fires a focal lance into the singularity; and Detonate emits overlapping harmonic pulses around every linked body.',related:['stat/constructMaxCount','stat/minionMaxCount','stat/impalePower','stat/aoeRadius']},
};

const STAT_RULES: Record<string, readonly string[]> = {
  golemPrimordialBond: ['rule/primordialInvocation', 'rule/stoneInvocation', 'rule/boneInvocation', 'rule/fireInvocation', 'rule/iceInvocation', 'rule/bloodInvocation'],
  golemConcordatScale: ['rule/primordialInvocation'],
  beastStanceMastery: ['rule/packConduct'],
  iceGolemAvalanche: ['rule/glacialAvalanche'],
  juggernautStride: ['rule/juggernautMomentum'],
  shatterglassCrit: ['rule/shatterglassShard'],
  skyfallVolley: ['rule/skyfallVolley'],
  soulPactIntercept: ['rule/soulBoundMartyrs'],
  sonicSlipstream: ['rule/machSlipstream'],
  unwoundSnapback: ['rule/chronoSnap'],
  stanceDanceMelee: ['rule/stanceDance'],
  deadeyeSpotWeakness: ['rule/crosshairLock'],
  adaptiveElemShield: ['rule/adaptiveCarapace'],
  adaptivePrismExposure: ['rule/threefoldBreach'],
};

export function statRuleTopics(statId: string): readonly string[] {
  return STAT_RULES[statId] ?? [];
}

export function mechanicAliases(key: string): readonly string[] | undefined {
  if (!key.startsWith('rule/')) return undefined;
  return previewRules[key.slice(5)]?.aliases;
}
const TOPIC_CACHE_CAP = 2048;
const TITLE_CACHE_CAP = 2048;

let cachedTitleStamp = '';
const titleCache = new Map<string, string | null>();

let conjureRiderCachedLen = -1;
let conjureRiderByStat = new Map<string, string[]>();

let attrSourcesCachedStamp = '';
let attrSourcesByStat = new Map<string, string[]>();

const mechanicTopicCache = new Map<string, { stamp: string; topic: MechanicTopic }>();
const canonicalInstByDef = new WeakMap<SkillDef, SkillInstance>();
const skillMechanicsCache = new WeakMap<SkillInstance, { stamp: string; keys: string[] }>();

function fastTitleStamp(): string {
  return `${CONJURE_RIDERS.length}:${WET_STAND_STATUSES.length}:${ATTRIBUTE_IDS.length}:${ATTRIBUTES.strength?.label ?? ''}:${STAT_DEFS.life?.label ?? ''}`;
}

function getConjureRidersForStat(id: string): readonly string[] | undefined {
  if (conjureRiderCachedLen !== CONJURE_RIDERS.length) {
    const map = new Map<string, string[]>();
    for (let i = 0; i < CONJURE_RIDERS.length; i++) {
      const rider = CONJURE_RIDERS[i];
      let list = map.get(rider.stat);
      if (!list) map.set(rider.stat, list = []);
      list.push(status(rider.grant.status));
    }
    conjureRiderByStat = map;
    conjureRiderCachedLen = CONJURE_RIDERS.length;
  }
  return conjureRiderByStat.get(id);
}

function getAttrSourcesForStat(id: string): readonly string[] | undefined {
  let stamp = `${ATTRIBUTE_IDS.length}:`;
  for (let i = 0; i < ATTRIBUTE_IDS.length; i++) {
    const a = ATTRIBUTE_IDS[i];
    stamp += `${ATTRIBUTES[a].perPoint.length},`;
  }
  if (attrSourcesCachedStamp !== stamp) {
    const map = new Map<string, string[]>();
    for (let i = 0; i < ATTRIBUTE_IDS.length; i++) {
      const a = ATTRIBUTE_IDS[i];
      const attrKey = 'attr/' + a;
      const pp = ATTRIBUTES[a].perPoint;
      for (let j = 0; j < pp.length; j++) {
        const st = pp[j].stat;
        let list = map.get(st);
        if (!list) map.set(st, list = []);
        if (!list.includes(attrKey)) list.push(attrKey);
      }
    }
    attrSourcesByStat = map;
    attrSourcesCachedStamp = stamp;
  }
  return attrSourcesByStat.get(id);
}

function getCanonicalSkillInst(def: SkillDef): SkillInstance {
  let inst = canonicalInstByDef.get(def);
  if (!inst || inst.def !== def) {
    inst = makeSkillInstance(def);
    canonicalInstByDef.set(def, inst);
  }
  return inst;
}

function rolledMapSig(rolled: Record<string, string> | undefined): string {
  if (!rolled) return '';
  let out = '';
  for (const k in rolled) out += `${k}=${rolled[k]};`;
  return out;
}

function skillMechanicsStamp(def: SkillDef, inst: SkillInstance): string {
  let sockSig = '';
  for (let i = 0; i < inst.sockets.length; i++) {
    const s = inst.sockets[i];
    if (s) sockSig += `${i}:${s.def.id}@${s.level}:${rolledMapSig(s.rolled)},`;
  }
  let graftSig = '';
  if (inst.grafts?.length) {
    for (let i = 0; i < inst.grafts.length; i++) {
      const g = inst.grafts[i];
      graftSig += `${g.def.id}@${g.level}:${rolledMapSig(g.rolled)},`;
    }
  }
  return `${def.id}|${inst.def === def ? 1 : 0}|${inst.level}|${inst.bonusLevels ?? 0}|${inst.empowermentRank ?? 0}|${inst.attunedForm ?? ''}|${inst.treeNodes?.join(',') ?? ''}|${inst.summonSchools?.join(',') ?? ''}|${sockSig}|${graftSig}`;
}

export function previewMechanics(row: PreviewRow): string[] {
  return (row.mechanics ?? []).filter(k => mechanicTitle(k));
}
/** Read payload IDs from the resolved delivery, effects and sockets. An edge is one click, even for cycles. */
export function skillPayloadKeys(inst: SkillInstance, precomputedEffects?: ReturnType<typeof instanceEffects>): string[] {
  const d = instanceDelivery(inst);
  const effects = precomputedEffects ?? instanceEffects(inst);
  const ids = [inst.def.guard?.pulse?.skillId, ...instanceSequels(inst).map(s => s.skillId), instanceTurret(inst)?.castSkillId,
    instanceTemporalAnchor(inst)?.departSkillId, ...instanceFollowUps(inst).map(f => f.skillId)];
  if (d.type === 'construct') ids.push(d.castSkillId,d.hatch?.skillId);
  if (d.type === 'projectile') ids.push(d.emit?.skillId,d.shatter?.skillId);
  if (d.type === 'ground') ids.push(d.emit?.skillId);
  if (d.type === 'aura') ids.push(d.onDeactivate?.skillId);
  if (d.type === 'summon') ids.push(d.strikeRelease?.skill, ...(d.crewSkills ?? []), ...(d.crewAuras ?? []));
  for (const effect of effects) if (effect.type === 'minionCast') ids.push(effect.skillId);
  return [...new Set(ids)].filter((id): id is string => !!id && id !== inst.def.id && !!SKILLS[id]).map(skillReferenceKey);
}
export function skillMechanics(def: SkillDef, inst?: SkillInstance): string[] {
  const resolvedInst = inst ?? getCanonicalSkillInst(def);
  const stamp = skillMechanicsStamp(def, resolvedInst);
  const cached = skillMechanicsCache.get(resolvedInst);
  if (cached && cached.stamp === stamp) return cached.keys.slice();
  const effects = instanceEffects(resolvedInst);
  const keys = [
    ...skillPayloadKeys(resolvedInst, effects),
    ...modifierTopics([...(def.leveling?.perLevel ?? DEFAULT_LEVELING), ...(def.innateMods ?? []), ...(def.equipMods ?? []), ...(def.thresholds ?? []).flatMap(t => t.mods)]),
    ...(instanceGuard(resolvedInst) ? ['rule/guardStance', stat('guardStrength')] : []),
    ...(instanceGuard(resolvedInst)?.bash?.stunChance ? [status('stun')] : []),
    ...(instanceDelivery(resolvedInst).type === 'aura' && (instanceDelivery(resolvedInst) as Extract<SkillDef['delivery'], { type: 'aura' }>).shellGuard ? ['rule/shellGuard', stat('guardStrength')] : []),
    ...(instanceDelivery(resolvedInst).type === 'aura' && (instanceDelivery(resolvedInst) as Extract<SkillDef['delivery'], { type: 'aura' }>).seal ? ['rule/lifeSeal', stat('damageTaken')] : []),
    ...(instanceDelivery(resolvedInst).type === 'construct' && ((instanceDelivery(resolvedInst) as Extract<SkillDef['delivery'], { type: 'construct' }>).breakable?.ownerMult ?? 0) > 0 ? ['rule/breakableConstruct'] : []),
    ...(instanceDelivery(resolvedInst).type === 'construct' && (instanceDelivery(resolvedInst) as Extract<SkillDef['delivery'], { type: 'construct' }>).kind === 'echo' ? ['rule/echoRiders', stat('mirageCount'), stat('mirageDamage')] : []),
    ...(instanceDelivery(resolvedInst).type === 'projectile' && (instanceDelivery(resolvedInst) as Extract<SkillDef['delivery'], { type: 'projectile' }>).plantOnLand?.embed ? ['rule/embedNetwork'] : []),
    ...(instanceContagion(resolvedInst) ? ['rule/contagionSpread'] : []),
    ...(instanceDischarge(resolvedInst) ? ['rule/staticDischarge', stat('chargeCap')] : []),
    ...(instanceChargeCost(resolvedInst) ? [stat('chargeCap')] : []),
    ...(def.writ || def.effects.some(fx => fx.type === 'writRevoke') ? ['rule/livingWrit'] : []),
    ...(def.optic || def.tags.includes('optic') || def.effects.some(fx => fx.type === 'opticConvergence') ? ['rule/catoptricOptics'] : []),
    ...(def.armature || def.tags.includes('armature') || def.effects.some(fx => fx.type === 'armatureCommand') ? ['rule/boneArmature'] : []),
    ...(def.telluric || def.tags.includes('telluric') || def.effects.some(fx => fx.type === 'telluricCommand') ? ['rule/telluricMagnetism'] : []),
    ...(def.caparison || def.tags.includes('caparison') || def.effects.some(fx => fx.type === 'caparisonCommand') ? ['rule/caparisonMounts'] : []),
    ...(def.syzygy || def.tags.includes('syzygy') || def.effects.some(fx => fx.type === 'syzygyCommand') ? ['rule/syzygyEquilibrium'] : []),
    ...(def.cultivar || def.tags.includes('cultivar') || def.effects.some(fx => fx.type === 'cultivarCommand') ? ['rule/cultivarAlchemy'] : []),
    ...(def.leyden || def.tags.includes('leyden') || def.effects.some(fx => fx.type === 'leydenCommand') ? ['rule/leydenCrucible'] : []),
    ...(instancePool(resolvedInst) ? ['rule/damagePool', stat('poolCap')] : []),
    ...(instanceFuse(resolvedInst) ? ['rule/doomFuse', stat('fuseDelay'), stat('fusePower')] : []),
    ...(instanceDelivery(resolvedInst).type === 'carom' || (instanceDelivery(resolvedInst).type === 'projectile' && ((instanceDelivery(resolvedInst) as Extract<SkillDef['delivery'], { type: 'projectile' }>).trajectory?.frameBounce ?? 0) > 0) ? ['rule/fourthWall', stat('projFrameBounce')] : []),
    ...(instancePoiseReap(resolvedInst) ? [stat('poiseDamage')] : []),
    ...(instanceShatterStatus(resolvedInst)?.statuses.map(status) ?? []),
    ...(instanceAmalgam(resolvedInst) ? ['rule/amalgamFusion', stat('minionDamage'), stat('minionLife')] : []),
    ...(instanceEmpower(resolvedInst) ? ['rule/crowdEmpower', stat('damage'), stat('aoeRadius')] : []),
    ...(instanceOvercharge(resolvedInst) ? [stat('overchargeStages')] : []),
    ...(instanceChargeUp(resolvedInst) ? [stat('effectDuration')] : []),
    ...(instanceChrono(resolvedInst) ? ['rule/stasisChrono', stat('effectDuration')] : []),
    ...(instanceChannel(resolvedInst)?.brim ? [stat('brimFill'), stat('brimPower')] : []),
    ...(instanceConduits(resolvedInst).length ? ['rule/resourceConduit', stat('conduitEfficiency'), stat('conduitRate')] : []),
    ...(instanceSelfStack(resolvedInst) ? [stat('effectDuration')] : []),
    ...(instanceTemporalAnchor(resolvedInst) ? ['rule/temporalAnchor', stat('effectDuration')] : []),
    ...(instanceDelivery(resolvedInst).type === 'ground' && (instanceDelivery(resolvedInst) as Extract<SkillDef['delivery'], { type: 'ground' }>).domain?.law ? ['rule/crucibleLaws', stat('aoeRadius'), stat('effectDuration')] : []),
    ...(instanceFollowUps(resolvedInst).some(fu => SKILLS[fu.skillId]?.effects.some(e => e.type === 'gestaltConduct')) ? ['rule/gestaltArray', stat('aoeRadius')] : []),
    ...(instanceGauge(resolvedInst) ? ['rule/ultimateGauge', stat('gaugeGain'), stat('gaugeNeed'), stat('gaugeLockout')] : []),
    ...(def.invokes ? ['rule/runeInvocation', stat('runeCap')] : []),
    ...(def.targeting?.target === 'corpse' ? ['rule/corpseRites', stat('corpseBatch')] : []),
    ...Object.keys(def.requirements ?? {}).map(id => 'attr/'+id),
    ...(def.baseDamage ? ['basis',stat('damage')] : []),
    ...(def.useTime ? [stat(def.tags.includes('attack') ? 'attackSpeed' : 'castSpeed')] : []),
    ...(def.cooldown ? [stat('cooldownRecovery')] : []),
  ];
  for (const effect of effects) {
    if (effect.type === 'status') keys.push(status(effect.status));
    if (effect.type === 'buff') keys.push(...modifierTopics(effect.mods ?? []));
    if (effect.type === 'spawnCorpse' || effect.type === 'dragCorpses' || effect.type === 'detonateMinions') keys.push('rule/corpseRites', stat('corpseBatch'));
    if (effect.type === 'litePour') keys.push('rule/liteSwarm', stat('minionDamage'));
    if (effect.type === 'conjure') keys.push('rule/conjuryWeather', ...(effect.grants ?? []).map(g => status(g.status)));
    if (effect.type === 'vent') keys.push('rule/steamScald');
    if (effect.type === 'grabSeize') keys.push('rule/grappleThrow', stat('gripPower'));
    if (effect.type === 'grabThrow') keys.push('rule/grappleThrow', stat('shoveAuthority'), stat('impactDamage'));
    if (effect.type === 'glassCage') keys.push('rule/glassCage', status('glassbound'), stat('absorbPower'), stat('aoeRadius'), ...(effect.shatterHealPct ? [stat('healPower')] : []));
    if (effect.type === 'gestaltConduct') keys.push('rule/gestaltArray', stat('aoeRadius'), ...(effect.healAlliesPct ? [stat('healPower')] : []));
  }
  const out = [...new Set(keys)].filter(k => mechanicTitle(k));
  skillMechanicsCache.set(resolvedInst, { stamp, keys: out });
  return out.slice();
}
const number = (v: number, percent = false) => String(Number((percent ? v * 100 : v).toFixed(4))) + (percent ? '%' : '');
const groups = [
  ['attackSpeed','castSpeed','cooldownRecovery'], ['damage','accuracy','critChance','critMulti','critTakenBonus'],
  ['life','lifeRegen','lifeLeech','bastionMitigation'], ['mana','manaRegen','manaCost','tidalPendulumPower'],
  ['armor','armorPen','armorDamageFloor','armorAppliesToDot'],
  ['energyShield','esRecharge','esDelay'], ['blockChance','blockRecovery'],
  ['ward','wardRecovery','wardThreshold','wardPerSec','manaSpentToWard','missingLifeToWardRate'],
  ['fermentPower','fermentAoe','cooldownRecovery'], ['chordPower','damage','castSpeed'],
  ['guardStrength','blockValue','blockPower','blockChance','absorbPower'],
  ['statusChance','statusMagnitude','effectDuration','ailmentStacks'], ['minionMaxCount','minionDamage','minionLife','effectDuration'],
  ['projectileCount','pierceCount','chainCount'], ['fireRes','coldRes','lightningRes','chaosRes'],
];
const statPeers = new Map<string, string[]>();
for (const group of groups) for (const id of group) statPeers.set(id,[...(statPeers.get(id) ?? []),...group]);

function effectLinks(effect: ProcEffect): string[] {
  switch (effect.type) {
    case 'cast': return [skillReferenceKey(effect.cast.skillId)];
    case 'status': return [status(effect.status)];
    case 'cleanse': return (effect.statuses ?? []).map(status);
    case 'buff': return (effect.buff.mods ?? []).map(m => stat(m.stat));
    case 'ward': return [stat('ward'),stat('life')];
    case 'summon': case 'birth': return [stat('minionMaxCount'),stat('effectDuration')];
    case 'cooldown': return [stat('cooldownRecovery')];
    case 'heal': return [stat('life')];
    case 'restore': return [stat(effect.resource === 'es' ? 'energyShield' : effect.resource)];
    case 'extraHit': case 'explosion': case 'arc': case 'burst': case 'delayedBurst': case 'collisionDamage': return [stat('damage')];
    default: return [];
  }
}

function titleFor(kind: string, id: string): string | undefined {
  switch (kind) {
    case 'rule': return previewRules[id]?.title;
    case 'hit': return DAMAGE_TYPES.includes(id as DamageType) ? id[0].toUpperCase()+id.slice(1)+' hit damage' : undefined;
    case 'skill': return SKILLS[id]?.name;
    case 'stat': return STAT_DEFS[id]?.label;
    case 'attr': return ATTRIBUTES[id as AttributeId]?.label;
    case 'proc': return PROCS[id]?.name;
    case 'combo': return COMBO_RULES[id]?.name;
    case 'status': return STATUS_DEFS[id]?.label;
    case 'basis': return 'Direct hit estimate';
    case 'conversion': return 'Damage conversion';
  }
}
export function mechanicTitle(key: string): string | undefined {
  const stamp = fastTitleStamp();
  if (stamp !== cachedTitleStamp) {
    titleCache.clear();
    cachedTitleStamp = stamp;
  }
  const hit = titleCache.get(key);
  if (hit !== undefined) {
    if (hit !== null) return hit;
    const slash = key.indexOf('/');
    const kind = slash < 0 ? key : key.slice(0, slash);
    const id = slash < 0 ? '' : key.slice(slash + 1);
    const retry = titleFor(kind, id);
    if (!retry) return undefined;
    titleCache.set(key, retry);
    return retry;
  }
  const slash = key.indexOf('/');
  const kind = slash < 0 ? key : key.slice(0, slash);
  const id = slash < 0 ? '' : key.slice(slash + 1);
  const resolved = titleFor(kind, id);
  if (titleCache.size >= TITLE_CACHE_CAP) {
    titleCache.delete(titleCache.keys().next().value!);
  }
  titleCache.set(key, resolved ?? null);
  return resolved;
}

function topicEntryStamp(kind: string, id: string): string {
  switch (kind) {
    case 'stat': {
      const d = STAT_DEFS[id];
      return d ? `${d.label}|${d.base}|${d.min ?? ''}|${d.max ?? ''}|${d.desc ?? ''}|${CONJURE_RIDERS.length}` : '';
    }
    case 'attr': {
      const a = ATTRIBUTES[id as AttributeId];
      return a ? `${a.label}|${a.description}|${a.perPoint.length}|${a.perPoint[0]?.value ?? ''}` : '';
    }
    case 'proc': {
      const p = PROCS[id];
      return p ? `${p.name}|${p.trigger}|${p.icd ?? ''}|${p.ppm ?? ''}|${p.every ?? ''}|${p.description ?? ''}|${p.rollTop ?? ''}` : '';
    }
    case 'combo': {
      const c = COMBO_RULES[id];
      return c ? `${c.name}|${c.blurb}|${c.detail ?? ''}` : '';
    }
    case 'status': {
      const s = STATUS_DEFS[id];
      return s ? `${s.label}|${s.duration}|${s.maxStacks ?? ''}|${s.description ?? ''}` : '';
    }
    case 'rule': {
      const r = previewRules[id];
      return r ? `${r.title}|${r.description}|${r.detail ?? ''}|${r.facts?.length ?? 0}` : '';
    }
    case 'skill': {
      const sk = SKILLS[id];
      return sk ? `${sk.name}|${sk.manaCost}|${sk.lifeCost ?? 0}|${sk.useTime}|${sk.cooldown}|${sk.description.length}` : '';
    }
    default:
      return kind;
  }
}

function cloneTopic(t: MechanicTopic): MechanicTopic {
  return {
    ...t,
    tags: t.tags.slice(),
    facts: t.facts.slice(),
    related: t.related.slice(),
  };
}

/** Read on demand so balance changes and package registrations also reach the reference. */
export function mechanicTopic(key: string): MechanicTopic | undefined {
  const slash = key.indexOf('/');
  const kind = slash < 0 ? key : key.slice(0, slash);
  const id = slash < 0 ? '' : key.slice(slash + 1);
  const title = titleFor(kind, id);
  if (!title) return;
  const entryStamp = topicEntryStamp(kind, id);
  const cached = mechanicTopicCache.get(key);
  if (cached && cached.stamp === entryStamp && cached.topic.title === title) {
    if (mechanicTopicCache.size >= (TOPIC_CACHE_CAP * 7) >> 3) {
      mechanicTopicCache.delete(key);
      mechanicTopicCache.set(key, cached);
    }
    return cloneTopic(cached.topic);
  }
  const topic: MechanicTopic = {key,title,description:'',tags:[],facts:[],related:[]};
  const fact = (label: string, value: string) => topic.facts.push({label,value});
  switch (kind) {
    case 'hit':
      topic.tags = ['Damage',id];
      topic.description = 'The part of a hit dealt as '+id+' damage, shown from its lowest to highest roll before the target’s defenses. Damage conversion can move damage into or out of this range.';
      topic.related = ['conversion','basis',stat(addedDamageStat(id as DamageType)),stat('addedMin_'+id),stat('addedMax_'+id),stat(id === 'physical' ? 'armor' : id+'Res')];
      break;
    case 'rule': {
      const rule = previewRules[id];
      topic.tags = [rule.tag ?? 'Art mechanic'];
      topic.description = rule.description;
      topic.detail = rule.detail;
      if (rule.facts) topic.facts = rule.facts.slice();
      topic.related = rule.related;
      break;
    }
    case 'skill': {
      const def = SKILLS[id];
      topic.tags = ['Art',...def.tags];
      topic.description = def.description;
      topic.facts = skillReferenceFacts(def);
      topic.related = skillMechanics(def);
      break;
    }
    case 'stat': {
      const def = STAT_DEFS[id], family = sheetFamilyOf(id);
      const category = SHEET_CATS[SEATED_CAT_BY_STAT.get(id) ?? family?.cat ?? ''];
      topic.tags = ['Statistic',category?.label ?? 'Other'];
      topic.description = statBlurbOf(id) ?? 'The default and limits describe this statistic before build modifiers.';
      topic.detail = statDetailOf(id) ?? undefined;
      fact('Default',number(statRestingValue(id),def.percent));
      if (def.min !== undefined) fact('Minimum',number(def.min,def.percent));
      if (def.max !== undefined) fact('Maximum',number(def.max,def.percent));
      const skill = statSkillReference(id);
      if (skill) topic.related.push(skillReferenceKey(skill));
      const riderStatuses = getConjureRidersForStat(id);
      if (riderStatuses) topic.related.push(...riderStatuses);
      const graft = parseSlotGraftStat(id);
      const support = graft && SUPPORTS[graft.gemId];
      if (support) {
        fact(support.name, support.description);
        topic.related.push(...modifierTopics([...support.mods, ...(support.perLevel ?? [])]));
      }
      if (family) {
        const subject = id.slice(family.prefix.length);
        if (['proc_','procPower_'].includes(family.prefix)) topic.related.push('proc/' + subject);
        if (family.prefix === 'combo_') topic.related.push('combo/' + subject);
        if (['apply_','applyWet_','minionApply_','damageVs_','popPower_'].includes(family.prefix)) topic.related.push(status(subject));
        const relay = family.prefix === 'relayStatus_' && STATUS_RELAYS[subject];
        if (relay) {
          topic.related.push(status(relay.status));
          fact('Redirection radius',String(relay.radius));
        }
        const pocket = family.prefix === 'pocketGrant_' && POCKET_GRANTS[subject];
        if (pocket) {
          for (const m of pocket.inside) fact('Inside the refuge',formatModLine(m,m.value));
          for (const m of pocket.outside) fact('Outside the refuge',formatModLine(m,m.value));
          topic.related.push(...modifierTopics([...pocket.inside,...pocket.outside]));
        }
        const bequest = family.prefix === 'bequest_' && ATTRIBUTE_BEQUESTS[subject];
        if (bequest) topic.related.push(...bequest.attributes.map(a => 'attr/'+a));
        if (['convert_','gainAs_','extraAs_'].includes(family.prefix)) topic.related.push('conversion');
      }
      const attrSources = getAttrSourcesForStat(id);
      if (attrSources) topic.related.push(...attrSources);
      if (STAT_RULES[id]) topic.related.push(...STAT_RULES[id]);
      topic.related.push(...(statPeers.get(id) ?? []).map(stat));
      if (!topic.related.some(k => k !== key && mechanicTitle(k))) topic.related.push(...(category?.core ?? []).slice(0,3).map(stat));
      break;
    }
    case 'attr': {
      const def = ATTRIBUTES[id as AttributeId];
      topic.tags = ['Attribute',def.group];
      topic.description = def.description;
      for (const m of def.perPoint) { fact('Per point',formatModLine(m,m.value)); topic.related.push(stat(m.stat)); }
      break;
    }
    case 'proc': {
      const def = PROCS[id];
      topic.tags = ['Triggered effect', 'Proc'];
      topic.description = procReference(def);
      const effect = procEffectReference(def.effect);
      if (def.description && effect !== def.description) topic.facts.push({label:'Base effect',value:effect});
      topic.related.push(...effectLinks(def.effect),...[def.status ?? [],def.requireStatus ?? []].flat().map(status));
      if (def.crit || def.noCrit) topic.related.push(stat('critChance'));
      topic.related.push(stat('procPower_' + id),stat('proc_' + id));
      break;
    }
    case 'combo': {
      const def = COMBO_RULES[id];
      topic.tags = ['Combo'];
      topic.description = def.blurb;
      topic.detail = def.detail;
      topic.related.push(...effectLinks(def.effect),stat('comboWindow'),stat('combo_' + id));
      break;
    }
    case 'status': {
      const def = STATUS_DEFS[id], rules: string[] = def.description ? [def.description] : [];
      topic.tags = ['Status',...(def.element ? [def.element] : [])];
      if (def.dotType) rules.push('Deals ' + def.dotType + ' damage over time.');
      if (def.hardCC) rules.push('Prevents movement and art use.');
      if (def.immobilize) rules.push('Prevents voluntary movement.');
      if (def.forbidsTags?.length) rules.push('Prevents the use of ' + def.forbidsTags.join(' and ') + ' arts.');
      if (def.invertMove) rules.push('Reverses movement direction.');
      if (def.panic) rules.push('Makes affected creatures flee.');
      if (def.flight) rules.push('Grants flight.');
      if (def.frameLock) rules.push('Holds the boundaries of the current view in place.');
      if (def.conceals) rules.push('Conceals the bearer from view.');
      else if (def.ghostAlpha !== undefined && !def.description) rules.push('The bearer appears as a faint silhouette.');
      if (def.timeScale !== undefined) rules.push(def.timeScale === 0 ? 'Suspends the bearer’s movement, actions and timers.' : 'The bearer’s time runs at ' + number(def.timeScale,true) + ' of its usual rate.');
      if (def.boundToAbsorb) rules.push('Ends when the shield granting it breaks.');
      if (def.smellsOfPrey) rules.push('Hunters can track the bearer as prey.');
      if (WET_STAND_STATUSES.includes(id)) rules.push('Counts as wet for effects that check the target’s wetness.');
      if (def.dischargeOnHit) rules.push('Releases stored damage on the next qualifying hit' + (def.dischargeMatchingType ? ' of the matching damage type.' : '.'));
      if (def.cullsAtLethal) rules.push('Detonates early when its stored damage reaches the bearer’s remaining life.');
      if (def.weakSpot) rules.push('Taking damage inside the marked life band deals ' + number(def.weakSpot.bonus,true) + ' more damage. Dropping below the band destroys the weak spot.');
      if (def.zapNearby) rules.push('Strikes nearby allies of the bearer every ' + number(def.zapNearby.interval) + ' seconds.');
      if (def.lashOut) rules.push('The bearer strikes the nearest body every ' + number(def.lashOut.interval) + ' seconds.');
      if (def.dpsCurve) rules.push(def.dpsCurve === 'ramp' ? 'Damage builds over its duration.' : 'Damage is strongest at the start and fades over time.');
      if (def.pop) { rules.push('Reapplying the effect releases ' + number(def.pop.fraction,true) + ' of its remaining damage immediately.'); topic.related.push(stat('popPower_'+id)); }
      if (def.interruptChance) rules.push('Arts may fizzle and briefly stun the bearer.');
      if (def.scrambleChance) rules.push('Using an art may trigger another ready art.');
      if (def.propagateOnDeath) rules.push('Spreads to nearby allies of the bearer on death.');
      if (def.buildup) { rules.push('At full stacks, becomes ' + STATUS_DEFS[def.buildup.into].label + '.'); topic.related.push(status(def.buildup.into)); }
      if (def.hitVulnerability) rules.push('Each stack increases ' + def.hitVulnerability.type + ' damage taken from matching arts by ' + number(def.hitVulnerability.perStack,true) + '.');
      if (def.stackPolicy === 'strongest') rules.push('Only a stronger application replaces the current one.');
      if (def.independentStacks) rules.push('Each stack expires separately.');
      for (const m of def.mods ?? []) { fact(def.modsPerStack ? 'Per stack' : 'While affected',formatModLine(m,m.value)); topic.related.push(stat(m.stat)); }
      topic.description = rules.join(' ') || (def.mods?.length ? 'Changes the bearer’s statistics while active.' : 'Arts and effects can apply or respond to ' + title + '.');
      fact('Base duration',number(def.duration) + ' s');
      if (def.stacking && def.maxStacks) { fact('Base stack limit',String(def.maxStacks)); topic.related.push(stat('ailmentStacks')); }
      topic.related.push(stat('effectDuration'), stat('apply_' + id));
      break;
    }
    case 'basis':
      topic.tags = ['Art estimate','Damage'];
      topic.description = 'Average hit includes ordinary critical strikes before defenses. Hit DPS assumes one landed hit per use or channel pulse and uninterrupted casting. Additional hits and damage over time are excluded.';
      topic.related = ['damage','critChance','critMulti','attackSpeed','castSpeed'].map(stat);
      break;
    case 'conversion':
      topic.tags = ['Damage'];
      topic.description = 'Conversion moves damage between types after scaling. Targets are visited in the order below, spending at most the remaining source damage. Converted damage can feed a type processed later in that order.';
      fact('Processing order',DAMAGE_TYPES.join(' → '));
      fact('Gain as extra','Adds damage from the post-conversion total without consuming it. Extra gains do not feed one another.');
      topic.related = [stat('damage')];
      break;
  }
  topic.related = [...new Set(topic.related)].filter(k => k !== key && mechanicTitle(k));
  if (mechanicTopicCache.size >= TOPIC_CACHE_CAP) {
    mechanicTopicCache.delete(mechanicTopicCache.keys().next().value!);
  }
  mechanicTopicCache.set(key, { stamp: entryStamp, topic });
  return cloneTopic(topic);
}

let cachedMechanicKeysStamp = '';
let cachedMechanicKeysList: readonly string[] = [];

function staticRegistryStamp(): string {
  const uKeys = Object.keys(UNIQUES);
  const stKeys = Object.keys(STAT_DEFS);
  const skKeys = Object.keys(SKILLS);
  const prKeys = Object.keys(PROCS);
  const cbKeys = Object.keys(COMBO_RULES);
  const sdKeys = Object.keys(STATUS_DEFS);
  const rlKeys = Object.keys(previewRules);
  return `${uKeys.length}:${uKeys[uKeys.length - 1] ?? ''}|${stKeys.length}:${stKeys[stKeys.length - 1] ?? ''}|${skKeys.length}:${skKeys[skKeys.length - 1] ?? ''}|${prKeys.length}:${prKeys[prKeys.length - 1] ?? ''}|${cbKeys.length}:${cbKeys[cbKeys.length - 1] ?? ''}|${sdKeys.length}:${sdKeys[sdKeys.length - 1] ?? ''}|${rlKeys.length}|${ATTRIBUTE_IDS.length}|${DAMAGE_TYPES.length}`;
}

export function mechanicKeys(): string[] {
  const stamp = staticRegistryStamp();
  if (stamp === cachedMechanicKeysStamp && cachedMechanicKeysList.length > 0) {
    return cachedMechanicKeysList.slice();
  }
  // Index payloads and actual item grants. Every catalog skill has a potential grant stat.
  const skills = new Set<string>();
  for (const unique of Object.values(UNIQUES)) for (const line of uniqueDefinitionLines(unique)) {
    const id = parseSkillGrantStat(line.stat);
    if (id && SKILLS[id]) skills.add(skillReferenceKey(id));
  }
  for (const id of Object.keys(STAT_DEFS)) {
    const skill = statSkillReference(id);
    if (skill && SKILLS[skill]) skills.add(skillReferenceKey(skill));
  }
  for (const def of [...Object.values(PROCS),...Object.values(COMBO_RULES)]) {
    if (def.effect.type === 'cast' && SKILLS[def.effect.cast.skillId]) skills.add(skillReferenceKey(def.effect.cast.skillId));
  }
  for (const key of skills) {
    for (const child of skillPayloadKeys(getCanonicalSkillInst(SKILLS[key.slice(6)]))) skills.add(child);
  }
  const computed = ['basis','conversion',...DAMAGE_TYPES.map(t=>'hit/'+t),...Object.keys(previewRules).map(id=>'rule/'+id),...ATTRIBUTE_IDS.map(id=>'attr/'+id), ...Object.keys(PROCS).map(id=>'proc/'+id),
    ...Object.keys(COMBO_RULES).map(id=>'combo/'+id),...skills,...Object.keys(STATUS_DEFS).map(status),...Object.keys(STAT_DEFS).map(stat)];
  cachedMechanicKeysStamp = stamp;
  cachedMechanicKeysList = computed;
  return computed.slice();
}

export function skillReferenceFacts(def: SkillDef): MechanicTopic['facts'] {
  const facts: MechanicTopic['facts'] = [];
  if (def.baseDamage) facts.push({label:'Base damage',value:Object.entries(def.baseDamage).map(([type,band]) => band[0]+'–'+band[1]+' '+type).join(' · ')});
  facts.push({label:'Base mana cost',value:String(def.manaCost)});
  if (def.lifeCost) facts.push({label:'Base life cost',value:String(def.lifeCost)});
  facts.push({label:'Base use time',value:def.useTime+'s'},{label:'Base cooldown',value:def.cooldown+'s'});
  for (const {label,mods} of skillGrowth(def)) facts.push({label,value:mods.map(m => formatModLine(m,m.value)).join(' · ')});
  return facts;
}

/** Both the Codex and skill cards read the growth applied by instanceInnateMods. */
export function skillGrowth(def: SkillDef): {label:string; mods:Modifier[]}[] {
  return [{label:'Per additional level',mods:def.leveling?.perLevel ?? DEFAULT_LEVELING},
    ...(def.thresholds ?? []).map(t => ({label:'Lv '+t.level+' · '+t.label,mods:t.mods}))].filter(row => row.mods.length);
}
