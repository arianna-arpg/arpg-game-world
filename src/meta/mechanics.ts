import { COMBO_RULES } from '../data/combos';
import { CONJURE_RIDERS } from '../data/conjury';
import { PROCS, PROC_RIDERS, type ProcEffect } from '../data/procs';
import { SKILLS } from '../data/skills';
import { SUPPORTS } from '../data/supports';
import { UNIQUES } from '../data/uniques';
import { uniqueDefinitionLines } from '../engine/itemchoices';
import { SHEET_CATS, SEATED_CAT_BY_STAT, sheetFamilyOf, statBlurbOf, statDetailOf, statRestingValue } from '../data/sheet';
import { CHARGE_DEFS, chargeSingularLabel } from '../engine/charges';
import { formatModLine } from '../engine/items';
import { COMPANION_GRANT_PREFIX } from '../engine/companionGrants';
import { POCKET_GRANTS, TRAIL_GRANTS } from '../engine/fieldgrants';
import { GAUGE_CFG } from '../engine/gauges';
import { RECENT_CFG } from '../engine/recency';
import { STATUS_RELAYS } from '../engine/reception';
import { ATTRIBUTE_BEQUESTS } from '../engine/bequests';
import { ATTUNEMENTS, TERRAFORMS } from '../data/attunements';
import { procReference, procEffectReference } from '../engine/procReference';
import {
  ATTRIBUTES, ATTRIBUTE_IDS, DAMAGE_TYPES,
  FULL_ES_FRAC, FULL_LIFE_FRAC, FULL_MANA_FRAC, LOW_ES_FRAC, LOW_LIFE_FRAC, LOW_MANA_FRAC,
  STAT_DEFS, addedDamageStat, isAttributeId, type AttributeId, type DamageType, type Modifier,
} from '../engine/stats';
import { STATUS_DEFS, WET_STAND_STATUSES } from '../engine/status';
import type { PreviewRow } from '../engine/skillPreview';
import { DEFAULT_LEVELING, instanceDelivery, instanceEffects, instanceFollowUps, instanceSequels, instanceTurret, makeSkillInstance, parseSkillGrantStat, parseSlotGraftStat, supportMaxLevel, type SkillDef, type SkillInstance, type SkillTreeNode, type SupportDef, instanceAmalgam, instanceChannel, instanceChargeCost, instanceChargeGain, instanceChargeUp, instanceChrono, instanceConduits, instanceContagion, instanceDischarge, instanceEmpower, instanceFuse, instanceGauge, instanceGuard, instanceOvercharge, instancePoiseReap, instancePool, instanceSelfStack, instanceShatterStatus, instanceTemporalAnchor } from '../engine/skills';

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
const charge = (id: string) => 'charge/' + id;
export const skillReferenceKey = (id: string) => 'skill/' + id;
export const supportReferenceKey = (id: string) => 'support/' + id;
export function modifierLineTopic(id: string): string {
  const skill = parseSkillGrantStat(id);
  if (skill) return skillReferenceKey(skill);
  if (id.startsWith('proc_')) return 'proc/' + id.slice(5);
  if (id.startsWith('combo_')) return 'combo/' + id.slice(6);
  return isAttributeId(id) ? 'attr/' + id : stat(id);
}
export function modifierTopics(modifiers: readonly Modifier[]): string[] {
  return [...new Set(modifiers.flatMap(m => [
    ...(m.fromStat ? [m.stat, m.fromStat] : [m.stat]).map(modifierLineTopic),
    ...(m.gauge?.startsWith('charge:') && CHARGE_DEFS[m.gauge.slice(7)] ? [charge(m.gauge.slice(7))] : []),
    ...(m.gauge === 'charge:wakeflame' ? ['rule/wakeflame'] : []),
  ]))].filter(k => mechanicTitle(k));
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
  catoptricOptics: {title:'Catoptric & dioptric optics',description:'Set temporary panes to bend your own shots. Silver reflects, the prism separates damage types, and Passage Glass transfers shots between linked panes. Small enemies fit inside the glass until released. Your shot hits a captive through the pane and the breaking glass deals a second hit. Focal Convergence briefly encloses its target with four inward-facing panes.',related:['stat/opticGain','stat/opticBounceCount','stat/opticSplitCount','stat/opticRange','stat/opticFlareDamage','stat/constructMaxCount','stat/constructCastRate']},
  boneArmature: {title:'Bone armatures & catenary wires',description:'Place an Iron Guignol to strike from its position, or spend a Porcelain Manikin to cast a spell from it. At capacity, recast to sweep a puppet across the floor. Its thread shows the connection. Reel the Strings bends your cords, Voltaic Filament conducts along them, and Crux Pirouette charges only the sections inside its spin. Curtain Call gathers your constructs and sends them outward in clockwise order.',related:['stat/armatureGain','stat/armatureMaxCount','stat/armatureRange','stat/catenaryDamage','stat/armatureOrigin','stat/tetherDamage','stat/tetherWidth','stat/constructMaxCount','stat/constructCastRate']},
  telluricMagnetism: {title:'Telluric poles & magnetic physics',description:'Boreal and Austral charges stack independently of embedded needles. Like poles repel. Opposite poles attract and produce a small Flux Collapse on contact. Changing a pole deals Flux Dissonance to its host. An excited Lodestar also collapses under an opposing magnetic hit. Nearby impacts supply Ferric Annulus.',related:['status/boreal_pole','status/austral_pole','stat/telluricGain','stat/telluricForce','stat/telluricRange','stat/fluxDischarge','stat/telluricMaxPoles','stat/dipolarOnHit','stat/impactDamage']},
  caparisonMounts: {title:'Caparison steeds & mounted combat',description:'The Courser runs to you and can brake to a stop. The Howdah keeps walking and vents its furnace. Aim shots ahead and swing to either flank. Parthian Salvo can shoot back over your shoulder. Barding trades ride time for protection. Cantle Vault lets you jump clear and send the mount ahead.',related:['status/hoof_trampled','status/unhorsed','stat/caparisonGain','stat/bardingIntercept','stat/trampleForce','stat/mountHandling','stat/saddleStride','stat/stirrupPoise','stat/saddleCastMobility','stat/minionLife','stat/minionDamage']},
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
  ultimateGauge: {title:'Gathering gauges & overflow',description:'Gathering arts build their own per-art bank from combat feeds (hits, kills, collected orbs) and passive regeneration rather than a simple cooldown. Overflow gauges continue banking past their readiness mark up to their bank ceiling, multiplying release damage, strike counts, shed remnants, and wards proportionally.',related:['stat/gaugeGain','stat/gaugeNeed','stat/gaugeLockout','stat/ultGaugeOverflow']},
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
  livingWrit: {title:'Living writs',description:'A writ waits on the ground and binds to an enemy within reach. Each Art can keep two scrolls active. The seal on its bearer shows its payload. Some seals pass on contact, others on death. Revoke Writ lets you recall one or all.',related:['stat/writMaxCount','stat/writPerTarget','stat/writTickRate','stat/writBindRange','stat/writHostDamage','stat/writSurgeDamage','stat/writSeekSpeed','stat/castSpeed','stat/effectDuration']},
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
  syzygyEquilibrium: {title:'Solar corona, Lunar corona and Equinox Transit',description:'The pendulum spans −100 Lunar to +100 Solar. A cast that carries the needle from Solar into Lunar or from Lunar into Solar releases a small wave at your feet. Landing on zero or leaving zero grants only corona. At either pole the dial locks and returns to neutral over three seconds. Your next corona spell within six seconds releases a stronger wave and restores 8% of maximum Mana plus 10% of the Mana you spent in the last five seconds. The needle settles slightly between casts.',related:['status/penumbra_marked','stat/syzygyGain','stat/syzygySwing','stat/equinoxBurst','stat/counterweightBonus','stat/totalityDuration','stat/escapementBridge']},
  cultivarAlchemy: {title:'Cultivar flora, 3-stage maturation & scion grafting',description:'Walk through plants or lead seeded enemies across them to cultivate. Rootstock releases thorns on growth. Espalier catches bodies in its vines. Dew-Bell shelters allies with Ward. Seed-Volley grafts its strongest element or restores the native strain. Lash tends struck sprouts and commands older plants to snap. Sovereign Harvest ripens the plants that pulsed, then takes them. New plantings keep the growth bonus and survive. Heartwood pollen and seedfall advance nearby staged objects. Foliar projectiles imprint fields and plants on contact. Conduction takes the old element first.',related:['status/spore_pollinated','stat/cultivarGain','stat/cultivarGrowth','stat/scionPotency','stat/canopyRadius','stat/cultivarCap','stat/verdantGraft','stat/stageProgressRate','stat/stageEffect','stat/stolonDamage','stat/heartwoodHeal','stat/foliarExchange','stat/huskGrowth','stat/taprootDamage']},
  leydenCrucible: {title:'Leyden Battery and martial forms',description:'The orbiting lights count your combo points. Deflect a shot, riposte a nearby attacker, or complete a martial form from an empty battery to earn charge. Capacity starts at five. Charges hold for eight seconds, then fade one every two seconds. Capacitor Rebound and Meridian Needle commit the battery when pressed. Every charge lowers the mana price by two. Complete all prompted taps during the cast for the empowered strike. A partial sequence still fires and spends the committed charges.',related:['stat/leydenGain','stat/leydenCap','stat/catchRadius','stat/reboundPotency','stat/spongeMitigation','stat/leydenBridge','stat/thorns']},
  glassCage: {title:'Glass cages & shatter ruptures',description:'Glass Cage arts encase struck enemies in a crystalline Glassbound shell scaled by Absorb Power. Incoming damage chips the cage before life or shields; cracking the cage before its timer runs out detonates an area Shatter Rupture for a high multiple of the shell’s maximum capacity, whereas an unbroken cage melts harmlessly when its clock expires.',related:['status/glassbound','stat/absorbPower','stat/aoeRadius','stat/effectDuration']},
  temporalAnchor: {title:'Temporal anchors & action-echo replays',description:'Stamps a Chronal Hourglass Anchor at cast that snapshots your pools and records real offensive arts cast during its window. When the anchor expires, it optionally rewinds lost Life, Mana, and Energy Shield, snaps you back to the anchor, and spawns a chronal afterimage that replays every recorded art in sequence at its Replay Scale.',related:['stat/effectDuration','stat/castSpeed','stat/attackSpeed','stat/cooldownRecovery']},
  crucibleLaws: {title:'Crucible domain laws',description:'Crucible domains rewrite local combat physics inside their perimeter: Ricochet Cages rebound friendly projectiles inward with compounding damage; Gravity Wells fence enemies inside and slam shoved foes into the iron rim as wall-impacts; Shared Ledgers splash a share of post-mitigation hit damage across peer enemies inside; and Overdrive Floors compress non-Ultimate cooldowns and refund mana for casts made inside.',related:['stat/aoeRadius','stat/effectDuration','stat/impactDamage','stat/cooldownRecovery']},
  gestaltArray: {title:'Gestalt array conductors',description:'Gestalt Conductors link active Constructs, Minions, and Impale anchors into a synchronized firing geometry: Lattice strings perimeter and star-diagonal razor wires (+bonus on intersecting wires); Converge pulls foes inward while every node fires a focal lance into the singularity; and Detonate emits overlapping harmonic pulses around every linked body.',related:['stat/constructMaxCount','stat/minionMaxCount','stat/impalePower','stat/aoeRadius']},
  wakeflame: {
    title: 'Wakeflames',
    tag: 'Resource',
    aliases: ['Wakeflame', 'Wakeflames', 'Wakeflame orb', 'Wakeflame orbs'],
    description: 'Persistent votive charges banked up to your Maximum Wakeflame capacity by collecting Wakeflame orbs or through passive accrual. Wakeflames do not decay over time until spent by arts or effects, while passive bonuses can grant ongoing stats per Wakeflame held or refund cooldowns when collecting an orb.',
    facts: [
      { label: 'Base capacity', value: '5 Wakeflames (increased by Maximum Wakeflame)' },
      { label: 'Persistence', value: 'Does not decay until spent by an art or effect' },
    ],
    related: ['charge/wakeflame', 'stat/chargeCap_wakeflame', 'stat/chargeRegen_wakeflame', 'stat/orbShedRate', 'stat/orbRefund_wakeflame'],
  },
  tetherLine: {
    title: 'Tethers & beam links',
    tag: 'Art mechanic',
    aliases: ['tether', 'tethers', 'razor wire', 'razor wires', 'healing tether', 'witchfire tether'],
    description: 'Tethered arts and inscriptions string live beams, cords, or razor wires between you, your targets, or deployed devices. Hostile tethers slice or burn enemies crossing the line at a tick pace and damage scaled by Tether Damage and widened by Tether Width, while allied lifelines mend friends touching the link.',
    related: ['stat/tetherDamage', 'stat/tetherWidth', 'stat/effectDuration', 'stat/constructMaxCount'],
  },
  manaReservation: {
    title: 'Resource reservation',
    tag: 'Resource',
    aliases: ['reserve mana', 'reserves mana', 'reserve life', 'reserves life', 'mana reservation'],
    description: 'Persistent toggles, auras, hexbrands, and retinues lock a share or flat amount of your maximum Mana (or Life under Blood-pact effects) while active, lowering your usable ceiling until toggled off. Mana Reservation Efficiency reduces the locked cost so more persistent effects can run simultaneously.',
    related: ['stat/manaReserveEff', 'stat/mana', 'stat/life'],
  },
  artLevelScaling: {
    title: 'Art level scaling',
    tag: 'Art mechanic',
    aliases: ['level of inscribed', 'normal level cap'],
    description: 'Bonus Art levels from Rubric inscriptions, gear, and passives raise an art’s effective level even past its normal trained cap, compounding per-level damage or effect growth and unlocking higher level thresholds.',
    related: ['stat/damage', 'basis'],
  },
  companionTaming: {
    title: 'Tamed beasts & companion bonds',
    tag: 'Companion mechanic',
    aliases: ['tamed beast', 'tamed beasts', 'bonded companion', 'taming'],
    description: 'Taming arts bind weakened wild beasts as persistent companions that fight beside you, inherit your minion and companion modifiers, obey Pack Conduct stances, and revive automatically after falling.',
    related: ['rule/packConduct', 'stat/beastStanceMastery', 'stat/minionLife', 'stat/minionDamage'],
  },
  cascadeWaves: {
    title: 'Cascades & repeating waves',
    tag: 'Art mechanic',
    aliases: ['shockwaves forward', 'additional shockwaves', 'cascading blasts', 'spell cascade'],
    description: 'Cascading arts and inscriptions project sequential or flanking area bursts from one cast, multiplying spatial coverage and allowing overlapping blasts against larger targets.',
    related: ['stat/aoeRadius', 'stat/damage'],
  },
  groundWake: {
    title: 'Lingering ground & flight trails',
    tag: 'Art mechanic',
    aliases: ['burning ground', 'chilling ground', 'lingering ground', 'ground patches', 'flight path'],
    description: 'Ground fields and projectile wakes leave temporary zones across the floor that periodically damage, afflict, or mend occupants inside their radius for their lingering duration.',
    related: ['stat/aoeRadius', 'stat/effectDuration', 'stat/damage'],
  },
  impale: {
    title: 'Impale',
    tag: 'Combat mechanic',
    aliases: ['Impale', 'impale', 'impales'],
    description: 'Impaling hits lodge physical or elemental spikes in the target that record a share of pre-mitigation hit damage. Subsequent hits against the impaled victim trigger that stored damage across each spike’s remaining charges; Impale Effect amplifies the stored payoff.',
    related: ['status/impaled', 'stat/impalePower', 'stat/damage'],
  },
  stagger: {
    title: 'Damage Staggering',
    tag: 'Defense',
    aliases: ['Stagger', 'staggered damage', 'stagger incoming damage'],
    description: 'Diverts a percentage of incoming hit damage away from your immediate Life loss and drains it smoothly over your Stagger Window instead, giving regeneration, leech, flasks, or Stagger Purge effects time to erase the delayed wound.',
    related: ['stat/staggerFrac', 'stat/staggerWindow', 'stat/staggerPurge', 'stat/staggerToWard', 'stat/life'],
  },
  savageBlow: {
    title: 'Savage Blows',
    tag: 'Defense',
    aliases: ['Savage Blow', 'Savage Blows'],
    description: 'An incoming hit that removes at least 20% of your maximum Life in a single blow counts as a Savage Blow, arming defensive absorption barriers and savage reprisals.',
    related: ['stat/savageAbsorbPct', 'stat/life', 'stat/damageTaken'],
  },
  recencyWindow: {
    title: '"Recently" & recency conditions',
    tag: 'Combat mechanic',
    aliases: ['recently', 'recent wound', 'recent wounds', 'recent minion death', 'recent minion deaths'],
    description: 'Any condition or gauge asking whether an event happened "recently" checks a rolling per-character timer. Direct hit-taken checks ("hit recently" and "not been hit recently") strictly track landed hits—damage-over-time ticks never break "not been hit recently".',
    facts: [
      { label: 'Default window', value: `${RECENT_CFG.windowSec} seconds (scalable from 1s to 12s via "Recently" Window)` },
      { label: 'Tracked events', value: 'Hit landed · Critical strike · Kill · Hit taken · Block · Evade · Movement art · Heal received · Minion death' },
    ],
    related: ['stat/recentlyWindow', 'stat/effectDuration', 'stat/cooldownRecovery'],
  },
  poolThresholds: {
    title: 'Life, Mana & Shield thresholds',
    tag: 'Resource',
    aliases: ['on full life', 'above 75% life', 'on low mana', 'on full mana', 'on low energy shield', 'on full energy shield'],
    description: 'Conditional modifiers that check whether a resource pool is Low, High, or Full evaluate live percentage thresholds against your current unreserved maximum.',
    facts: [
      { label: 'Low / High / Full Life', value: `≤ ${Math.round(LOW_LIFE_FRAC * 100)}% (Low, raised by Low-Life Threshold) · > 75% (High) · ≥ ${Math.round(FULL_LIFE_FRAC * 100)}% (Full)` },
      { label: 'Low / Full Mana', value: `≤ ${Math.round(LOW_MANA_FRAC * 100)}% (Low) · ≥ ${Math.round(FULL_MANA_FRAC * 100)}% (Full)` },
      { label: 'Low / Full Energy Shield', value: `≤ ${Math.round(LOW_ES_FRAC * 100)}% (Low) · ≥ ${Math.round(FULL_ES_FRAC * 100)}% (Full)` },
      { label: 'Low Poise / Low Insight', value: 'Below 35% of Maximum Poise or Maximum Insight' },
    ],
    related: ['rule/bastionThreshold', 'stat/lowLifeLine', 'stat/life', 'stat/mana', 'stat/energyShield', 'stat/poise', 'stat/insight'],
  },
  stride: {
    title: 'Striding blows',
    tag: 'Combat mechanic',
    aliases: ['after striding', 'strided'],
    description: 'Purposeful walking accumulates distance toward your Stride Reach. Once reached, Strided arms until your next landed damaging blow consumes it to unleash all "after striding" bonuses, then begins measuring your walk anew.',
    related: ['stat/strideReach', 'stat/moveSpeed', 'stat/damage'],
  },
  castSequence: {
    title: 'Varied & repeated cast sequences',
    tag: 'Art mechanic',
    aliases: ['last three casts were all different arts', 'last three casts repeated one art'],
    description: 'Your cast ledger tracks your last three completed art uses within your Combo Window: Varied bonuses hold while all three casts were distinct arts (rewarding rotation), whereas Repeated bonuses hold while all three used the same art (rewarding focused repetition).',
    related: ['stat/comboWindow', 'stat/harmonyPower', 'stat/castSpeed', 'stat/attackSpeed'],
  },
  proximityRange: {
    title: 'Nearby & range scaling',
    tag: 'Combat mechanic',
    aliases: ['nearby enemy', 'nearby enemies', 'nearby ally', 'nearby allies'],
    description: 'Proximity gauges count living enemies or allies within a fixed combat radius around you, while range-scaling damage modifiers reward either point-blank brawling or long-distance marksmanship.',
    facts: [
      { label: 'Nearby gauge radius', value: `${GAUGE_CFG.nearRadius} world units (counts up to ${GAUGE_CFG.nearCap} living enemies or allies)` },
      { label: 'Proximity Damage', value: 'Full bonus at touch range, tapering down to 0% with distance' },
      { label: 'Long-Range Damage', value: 'Ramps smoothly from 0% at 140 units up to full bonus at 460+ units' },
    ],
    related: ['stat/proximityDamage', 'stat/farShotDamage', 'stat/aoeRadius'],
  },
  stationaryAndMoving: {
    title: 'Stationary & moving stances',
    tag: 'Combat mechanic',
    aliases: ['while stationary', 'while moving', 'standing still'],
    description: 'Movement-state modifiers check whether your footing is planted or in motion. Any deliberate step, dash, leap, or knockback resets your stationary timer.',
    facts: [
      { label: 'While stationary', value: `Activates after 0.6s without moving; per-second stationary gauges stack up to ${GAUGE_CFG.stillCap} seconds` },
      { label: 'While moving', value: 'Active during movement and for 0.15s after each step' },
    ],
    related: ['stat/moveSpeed', 'stat/castMobility', 'stat/channelMobility', 'stat/insight', 'stat/insightInversion', 'stat/inertiaGain'],
  },
  overdriveDebt: {
    title: 'Overdrive & resource debt',
    tag: 'Resource',
    aliases: ['Overdrive', 'resource debt'],
    description: 'Overdrive Capacity lets you activate arts past an empty Mana or Life pool by taking on temporary resource debt up to your Overdrive ceiling instead of failing to cast. After Overdrive Idle Delay without casting (or continuously via Overdrive Flow), debt clears over time.',
    related: ['stat/overdriveCap', 'stat/overdriveIdleDelay', 'stat/overdriveRecovery', 'stat/overdriveRecoveryFlat', 'stat/overdriveFlow', 'stat/overdriveLifeFactor', 'stat/manaCost'],
  },
  plies: {
    title: 'Plies & hit-absorbing layers',
    tag: 'Defense',
    aliases: ['Minion Ply', 'Minion Plies', 'Plies'],
    description: 'Each Ply is an ablative shell layer that completely absorbs the damage of 1 landed hit—no matter how heavy—before stripping away (damage over time bypasses Plies). Minion Plies shield your summons from burst hits, while Ply Rend tears extra Plies per strike from multi-layered enemies.',
    related: ['stat/minionPlies', 'stat/minionLifePlyTrade', 'stat/minionLifePlyEcho', 'stat/plyRend', 'stat/minionLife'],
  },
  reliquaryAdjacency: {
    title: 'Reliquary & container seat power',
    tag: 'Itemization',
    aliases: ['placed in your Reliquary'],
    description: 'Relics seated on your Reliquary board interact with their 4 orthogonally adjacent cells (up, down, left, right): Outward relics amplify adjacent pieces, Solitude relics scale per adjacent empty slot, and Communion relics scale per adjacent occupied slot.',
    related: ['stat/seatPower_outward', 'stat/seatPower_solitude', 'stat/seatPower_communion'],
  },
  luckyAndDice: {
    title: 'Lucky rolls, spread & high-roll window',
    tag: 'Combat mechanic',
    aliases: ['Lucky', 'Unlucky', 'high-roll window'],
    description: 'Lucky hits roll damage twice and keep the higher result (Unlucky keeps the lower). Widening Damage Roll Spread expands your top-end ceiling without lowering average damage—compounding with Lucky rolls—while High-Roll Window widens the top band of rolls that trigger high-roll effects.',
    related: ['stat/luckyChance', 'stat/unluckyChance', 'stat/damageSpread', 'stat/highRollWindow', 'stat/highRollShockChain', 'stat/luck'],
  },
  damageStacking: {
    title: 'Added, Increased & More scaling',
    tag: 'Damage',
    description: 'Flat Added damage joins an art’s base damage roll; all matching Increased and Reduced percentages add together into one shared multiplier; and every matching More or Less percentage multiplies total output independently.',
    related: ['stat/damage', 'basis', 'conversion', 'stat/critChance', 'stat/critMulti'],
  },
  channelingAndTiming: {
    title: 'Channeling, staged casts & perfect timing',
    tag: 'Art mechanic',
    aliases: ['while channeling', 'Perfect Timing'],
    description: 'Held channels can ramp damage or spool extra projectiles over time, Brim arts fill a gathering bar to release at peak force, and staged Overcharge casts grant a Perfect Timing bonus when released inside the Spark Window right as a stage completes.',
    related: ['stat/channelRamp', 'stat/channelSpool', 'stat/channelSpoolCap', 'stat/channelMobility', 'stat/brimFill', 'stat/brimPower', 'stat/overchargeStages', 'stat/sparkWindow', 'stat/sparkBonus'],
  },
  terrainCommunion: {
    title: 'Terrain attunements & terraforming',
    tag: 'Vocation mechanic',
    aliases: ['Verdant Communion', 'Stone Communion', 'Seedbearer', 'Cairnraiser'],
    description: 'Terrain Attunements grant a continuous communion blessing while you fight near matching natural features (trees and saplings for Verdant Communion; rock and cairns for Stone Communion). Terraform traits periodically grow those features around you mid-battle—and can arm them to lash nearby foes.',
    related: ['status/verdant_communion', 'status/stone_communion', 'stat/attune_verdant_communion', 'stat/attune_stone_communion', 'stat/terraform_sapling_ring', 'stat/terraform_stone_cairns', 'stat/terraformFx_sapling_ring'],
  },
};

const CHARGE_BLURBS: Record<string, string> = {
  fury: 'Brawling fuel banked by heavy strikes, hooks, and sympathy echoes, then spent by Fury-consuming arts such as Reckoning for amplified impact.',
  static: 'Electrical charge accumulated while moving, taking hits, or landing Static strikes, then vented in discharging lightning bursts.',
  stealth: 'Shadow poise banked while concealed or slipping out of sight and spent by ambush arts for heightened opening strikes.',
  wisp: 'Spirit motes that accrue on their own cadence while a Wisp-spending art sits on your bar, spent to fuel spirit rites.',
  verse: 'Musical meter banked one beat per sung chant or verse and spent by finishing Codas for amplified finales.',
  riposte: 'Counter-guard poise banked whenever you block or parry an enemy blow, fueling answering counter-thrusts.',
  magma: 'Molten beads banked behind a raised shield as you block incoming hits, vented in searing volcanic releases.',
  rage: 'Battle tempo built by melee blows and remnants. Every held Rage charge directly increases your attack speed and physical attack damage until your tempo cools.',
  bloodlust: 'Dormant battle-frenzy that holds indefinitely without bonuses until unleashed; once draining, gains pause and every remaining charge grants attack, cast, movement, and damage bonuses until empty.',
  soul: 'Departing spirits gathered from nearby slain foes or expiring summons, spent by soul-reaping arts before they fade away.',
  gyre: 'Caught returning blades held ready in hand; spending Gyre flings banked shards outward before unspent blades are set down.',
  storm: 'Tempest charge built by landing strikes; holding more Storm charges accelerates periodic lightning discharges until the storm disperses.',
  frenzy: 'Momentum charges earned through kills, movement, or channeling. Each held Frenzy charge accelerates your attacks, casts, and stride, or can be spent by charge-consuming arts.',
  brew: 'Steeped alchemical readiness banked gradually over time and consumed on cast to multiply an inscribed art’s hit damage.',
  verdict: 'Consecrated judgment banked by completed uses of an inscribed art and spent via its meta command to unleash a free consecrated nova.',
  communion: 'Shared shepherd-and-flock zeal banked as your minions land blows. Each held charge increases both your damage and your minions’ damage, or can be spent by charge-consuming arts.',
  flask_life: 'Stored sips for your Life Fount, refilled by collecting battlefield orbs and spent one charge per drink to restore Life.',
  flask_mana: 'Stored sips for your Mana Fount, refilled by collecting battlefield orbs and spent one charge per drink to restore Mana.',
  flask_catalyst: 'Transmuted alchemical fuel fed by collecting any orb kind; drinking consumes the bank to grant a short, bank-scaled transmutation buff.',
  flask_quicksilver: 'Stored sips for your Quicksilver Fount, refilled by collecting battlefield orbs and spent to surge movement and action pace.',
  flask_stoneskin: 'Stored sips for your Stoneskin Fount, refilled by collecting battlefield orbs and spent to harden your physical defenses.',
  flask_antidote: 'Stored sips for your Antidote Fount, refilled by collecting battlefield orbs and spent to cleanse ailments and ward your blood.',
  wakeflame: 'Persistent votive flames collected from Wakeflame orbs or accrued passively up to your Maximum Wakeflame capacity. Wakeflames never decay until spent, and empower per-flame passives or orb-pickup cooldown refunds.',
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
  chargeCap_wakeflame: ['charge/wakeflame', 'rule/wakeflame'],
  chargeRegen_wakeflame: ['charge/wakeflame', 'rule/wakeflame'],
  orbOnKill_wakeflame: ['charge/wakeflame', 'rule/wakeflame'],
  orbOnHurt_wakeflame: ['charge/wakeflame', 'rule/wakeflame'],
  orbOnHit_wakeflame: ['charge/wakeflame', 'rule/wakeflame'],
  orbRefund_wakeflame: ['charge/wakeflame', 'rule/wakeflame'],
  orbTrickle_wakeflame: ['charge/wakeflame', 'rule/wakeflame'],
  impalePower: ['rule/impale'],
  staggerFrac: ['rule/stagger'],
  staggerWindow: ['rule/stagger'],
  staggerPurge: ['rule/stagger'],
  staggerToWard: ['rule/stagger'],
  savageAbsorbPct: ['rule/savageBlow'],
  tetherDamage: ['rule/tetherLine'],
  tetherWidth: ['rule/tetherLine'],
  manaReserveEff: ['rule/manaReservation'],
};

const GENERIC_BRIDGE_STATS = new Set<string>([
  'damage', 'life', 'mana', 'armor', 'evasion', 'energyShield',
  'aoeRadius', 'effectDuration', 'cooldownRecovery', 'attackSpeed', 'castSpeed',
  'moveSpeed', 'critChance', 'critMulti', 'damageTaken',
  'minionLife', 'minionDamage', 'minionMaxCount', 'constructMaxCount', 'constructCastRate',
]);

const reverseRuleTopics = new Map<string, string[]>();
for (const [ruleId, rdef] of Object.entries(previewRules)) {
  const rKey = 'rule/' + ruleId;
  for (const target of rdef.related) {
    let bucket = reverseRuleTopics.get(target);
    if (!bucket) reverseRuleTopics.set(target, bucket = []);
    if (!bucket.includes(rKey)) bucket.push(rKey);
  }
}

const STAT_EXTRA_LINKS: Readonly<Record<string, readonly string[]>> = {
  damage: ['rule/damageStacking', 'basis', 'conversion'],
  addedPhysical: ['hit/physical', 'status/bleed', 'conversion'],
  addedFire: ['hit/fire', 'status/burn', 'conversion'],
  addedCold: ['hit/cold', 'status/chill', 'status/frozen', 'conversion'],
  addedLightning: ['hit/lightning', 'status/shock', 'conversion'],
  addedChaos: ['hit/chaos', 'status/poison', 'conversion'],
  armorPen: ['hit/physical', 'stat/armor'],
  armorDamageFloor: ['hit/physical', 'stat/armor'],
  firePen: ['hit/fire', 'stat/fireRes'],
  coldPen: ['hit/cold', 'stat/coldRes'],
  lightningPen: ['hit/lightning', 'stat/lightningRes'],
  chaosPen: ['hit/chaos', 'stat/chaosRes'],
  fireRes: ['hit/fire', 'stat/fireResMax'],
  coldRes: ['hit/cold', 'stat/coldResMax'],
  lightningRes: ['hit/lightning', 'stat/lightningResMax'],
  chaosRes: ['hit/chaos', 'stat/chaosResMax'],
  doomDot: ['status/doom'],
  sunderDuration: ['status/sundered', 'stat/poiseDamage'],
  poiseDamage: ['status/sundered', 'stat/poise'],
  poiseOverflow: ['status/sundered', 'stat/poiseDamage'],
  uprooter: ['status/rooted'],
  bleedCullThreshold: ['status/bleed'],
  bleedNonBleedLess: ['status/bleed'],
  bleedTransfusePower: ['status/bleed', 'rule/bastionThreshold'],
  burnDetonatePower: ['status/burn'],
  burnFeastPower: ['status/burn'],
  igniteToBomb: ['status/burn'],
  shatterCritMult: ['status/chill', 'stat/critChance'],
  shatterSplinter: ['status/chill', 'stat/critChance'],
  frostRicochet: ['status/chill', 'status/frozen', 'stat/coldPen'],
  hypothermiaPower: ['status/frozen', 'status/stun', 'status/chill'],
  highRollShockChain: ['status/shock', 'rule/luckyAndDice'],
  poisonMeltPower: ['status/poison', 'stat/armor'],
  plagueWakeDps: ['status/poison', 'stat/minionDamage'],
  plagueDiffPower: ['status/bleed', 'status/burn', 'status/poison'],
  ambushBonus: ['charge/stealth', 'stat/concealment'],
  smokeVeilPower: ['stat/invisible', 'status/bleed', 'status/poison'],
  phaseStasisPower: ['stat/invisible', 'stat/concealment', 'status/bleed'],
  staticDischargeMore: ['rule/staticDischarge', 'charge/static'],
  staticBasicLess: ['stat/staticDischargeMore'],
  ultOverture: ['status/exposed', 'status/sundered', 'rule/ultimateGauge'],
  ultCurtainCall: ['rule/ultimateGauge', 'stat/cooldownRecovery'],
  ultSanctuary: ['rule/ultimateGauge', 'stat/absorbPower', 'stat/poise'],
  ultGaugeOverflow: ['rule/ultimateGauge', 'stat/gaugeGain'],
  ultEchoReplay: ['rule/ultimateGauge', 'rule/echoRiders'],
  cloudTrail: ['rule/conjuryWeather', 'status/windlane'],
  cloudCharge: ['rule/conjuryWeather', 'status/stormlaced'],
  cloudSalve: ['rule/conjuryWeather', 'status/silverlined'],
  windchillWard: ['status/hearthglow'],
  levitation: ['status/cloudform'],
};

export function statRuleTopics(statId: string): readonly string[] {
  const out = new Set<string>(STAT_RULES[statId] ?? []);
  // Tooltips, modifiers and skill nodes need the rule that explains this stat.
  // The Codex alone also indexes every consumer of a shared input.
  const rev = GENERIC_BRIDGE_STATS.has(statId) ? undefined : reverseRuleTopics.get(stat(statId));
  if (rev) for (let i = 0; i < rev.length; i++) out.add(rev[i]);
  if (statId.startsWith('chargeCap_') || statId.startsWith('chargeRegen_')) {
    const cid = statId.slice(statId.indexOf('_') + 1);
    if (CHARGE_DEFS[cid]) out.add(charge(cid));
  }
  return [...out];
}

export function mechanicAliases(key: string): readonly string[] | undefined {
  if (key.startsWith('rule/')) return previewRules[key.slice(5)]?.aliases;
  if (key.startsWith('charge/')) {
    const cid = key.slice(7);
    const cdef = CHARGE_DEFS[cid];
    if (!cdef) return undefined;
    const sing = chargeSingularLabel(cid);
    return [...new Set([cdef.label, `${sing} charge`, `${sing} charges`, ...(cid === 'wisp' || cid === 'soul' || cid === 'wakeflame' ? [sing, `${sing}s`] : [])])];
  }
  return undefined;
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
export function skillMechanics(def: SkillDef, inst?: SkillInstance, usage: 'cast' | 'payload' = 'cast'): string[] {
  const resolvedInst = inst ?? getCanonicalSkillInst(def);
  const stamp = usage + ':' + skillMechanicsStamp(def, resolvedInst);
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
    ...(instanceDischarge(resolvedInst) ? ['rule/staticDischarge', ...(CHARGE_DEFS[instanceDischarge(resolvedInst)!.charge] ? [charge(instanceDischarge(resolvedInst)!.charge), stat('chargeCap_' + instanceDischarge(resolvedInst)!.charge)] : []), stat('chargeCap')] : []),
    ...(instanceChargeCost(resolvedInst) ? [...(CHARGE_DEFS[instanceChargeCost(resolvedInst)!.charge] ? [charge(instanceChargeCost(resolvedInst)!.charge), stat('chargeCap_' + instanceChargeCost(resolvedInst)!.charge)] : []), stat('chargeCap')] : []),
    ...instanceChargeGain(resolvedInst).flatMap(cg => CHARGE_DEFS[cg.charge] ? [charge(cg.charge), stat('chargeCap_' + cg.charge)] : []),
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
    ...(def.baseDamage ? ['basis',stat('damage')] : []),
  ];
  // A triggered payload has no manual cast. Its own modifiers and effects
  // can still grant haste or change other cooldowns.
  if (usage === 'cast') {
    keys.push(...Object.keys(def.requirements ?? {}).map(id => 'attr/'+id));
    if (def.useTime) keys.push(stat(def.tags.includes('attack') ? 'attackSpeed' : 'castSpeed'));
    if (def.cooldown) keys.push(stat('cooldownRecovery'));
  }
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
// Only siblings that explain one another belong here. A shared input such as cast
// speed must not acquire reverse links to every system that happens to use it.
const directStatGroups = [
  ['attackSpeed','castSpeed','cooldownRecovery'], ['critChance','critMulti','critTakenBonus'], ['damage','accuracy','critChance'],
  ['life','lifeRegen','lifeLeech'], ['mana','manaRegen','manaCost'],
  ['armor','armorPen','armorDamageFloor','armorAppliesToDot'],
  ['energyShield','esRechargeRate','esRechargeDelay'], ['blockChance','blockRecovery'],
  ['ward','wardRecovery','wardThreshold','wardPerSec'], ['manaSpentToWard','missingLifeToWardRate','ward'],
  ['fermentPower','fermentAoe'], ['guardStrength','blockValue','blockChance'], ['blockValue','blockPower'],
  ['statusChance','statusMagnitude','effectDuration','ailmentStacks'], ['minionMaxCount','minionDamage','minionLife'],
  ['constructMaxCount','constructCastRate'], ['tetherDamage','tetherWidth'], ['impactDamage','shoveAuthority'],
  ['projectileCount','pierceCount','chainCount'], ['fireRes','coldRes','lightningRes','chaosRes'],
];
const groups: string[][] = [
  ['attackSpeed', 'castSpeed', 'cooldownRecovery', 'castMobility'],
  ['damage', 'accuracy', 'cannotMiss', 'critChance', 'critMulti', 'critTakenBonus', 'critIgnoreRes', 'doubleDamageChance', 'overcritChance', 'overcritMulti'],
  ['addedPhysical', 'addedFire', 'addedCold', 'addedLightning', 'addedChaos'],
  ['armorPen', 'armorDamageFloor', 'firePen', 'coldPen', 'lightningPen', 'chaosPen', 'insightPen', 'esShred'],
  ['fireRes', 'coldRes', 'lightningRes', 'chaosRes', 'fireResMax', 'coldResMax', 'lightningResMax', 'chaosResMax'],
  ['life', 'lifeRegen', 'lifeRegenPct', 'lowLifeLine', 'bastionMitigation', 'vitalOverboil'],
  ['mana', 'manaRegen', 'manaRegenPct', 'manaCost', 'manaUseCost', 'addedManaCost', 'addedLifeCost', 'manaReserveEff', 'tidalPendulumPower', 'manaSurgeCascade'],
  ['armor', 'armorPen', 'armorDamageFloor', 'armorAppliesToElemental', 'armorAppliesToDot', 'armorThornsScale'],
  ['evasion', 'areaAvoidance', 'grazeChance', 'grazeMitigation', 'grazeWard', 'flatHitReduction', 'evadeSurgeOnHurt', 'evadeDecoyBurst', 'phantomAfterimage'],
  ['energyShield', 'esRechargeRate', 'esRechargeDelay', 'esRechargeSteadfast', 'esDotResist', 'esDotBypass', 'lifeRegenToEs', 'manaShield', 'fullEsDR', 'esShred', 'lowEsPulse', 'dropEsBurst'],
  ['guardStrength', 'blockChance', 'blockValue', 'blockPower', 'guardParry', 'guardParryPower', 'parryCounterBonus', 'parryDamageCooldown', 'guardHoldTime', 'guardAegis', 'domeDeflects', 'guardianRecharge', 'bashPower', 'bashFloor', 'bashInvert', 'bashArmTime', 'blockToDamage', 'blockBladeSlash', 'salvatoryCounter', 'blockIntegratePower', 'aegisCounterBash', 'guardMend'],
  ['poise', 'poiseDR', 'poiseCcAvoid', 'poiseRegenPct', 'poiseRegenDelay', 'poiseRearmAt', 'poiseCalmDelay', 'poiseOnHit', 'poiseOvercharge', 'poiseDamage', 'sunderDuration', 'poiseOverflow', 'dropPoiseBurst'],
  ['insight', 'insightDR', 'insightEfficiency', 'insightRegenPct', 'insightTaper', 'insightInversion', 'insightStillTaper', 'insightSap', 'insightPen', 'evadeInsightGain', 'lowInsightFloor', 'dropInsightBurst'],
  ['endurance', 'enduranceDR', 'enduranceRegenPct', 'enduranceRegenDelay', 'lithicFissurePower'],
  ['wardThreshold', 'wardPerSec', 'manaSpentToWard', 'missingLifeToWardRate', 'wardGain', 'wardDecay', 'lifeRegenToWard', 'overheal', 'overhealToWard', 'summonWard'],
  ['staggerFrac', 'staggerWindow', 'staggerPurge', 'staggerToWard', 'direDeferral', 'burstStaggerPct', 'utilityNextStagger'],
  ['lastGasp', 'lastGaspLife', 'lastGaspCooldown', 'hitCap', 'hitImmune', 'damageImmunity', 'debuffImmunity', 'critAvoid', 'ailmentResist', 'afflictionExpiry', 'cryoCocoonPower'],
  ['evasionToArmor', 'evasionForgone', 'esToPoise', 'esForgone', 'evasionToInsight', 'evasionToInsightForgo', 'lifeToEs', 'lifeForgone'],
  ['thorns', 'thornsReflect', 'thornsToHit', 'channelThorns', 'armorThornsScale', 'gaugeThornsReflect', 'karmaReflect', 'carapaceHitGain', 'moltShrapnel'],
  ['statusChance', 'statusMagnitude', 'effectDuration', 'ailmentStacks', 'dotPropagates', 'dotCrit', 'dotCritMulti', 'hitToAffliction', 'afflictionYield', 'dotRupture', 'ailmentReap', 'dotBloomPower', 'ailmentCrossSplice', 'multiAilmentMore', 'dualAilmentApply', 'ailmentMultiDot', 'occultStackMore', 'statusAmplifyOnCrit', 'ruptureSeed'],
  ['curseRupture', 'doomDot', 'hedonism', 'tranceRamp', 'fatalPactPower'],
  ['overmatch', 'giantsbane', 'regicide', 'limbreaver', 'siegebreaker', 'spentbane', 'uprooter', 'bondbreaker', 'quailbane'],
  ['cullThreshold', 'fellingChance', 'overkillCarry', 'overkillRadius', 'killProcOnHit', 'bleedCullThreshold'],
  ['heftBlowChance', 'heftBlowScale', 'lifeCostToPhys', 'reservedDamage', 'maxManaDamage', 'echoMight', 'cooldownPower', 'addedCooldown'],
  ['hitEchoFrac', 'hitEchoDelay', 'hitEchoAoe', 'chronoVsSlowMore', 'chronoSiphon'],
  ['inertiaGain', 'inertiaDischarge', 'moveSpeed', 'strideReach', 'traction'],
  ['rivenChance', 'rivenPower', 'armorPen', 'plasmaDisintPower'],
  ['harmonyPower', 'chordPower', 'comboWindow', 'overloadPower', 'solsticePower', 'equilibriumPower', 'residualImprint', 'prismSinglePenalty', 'omniElemCascade'],
  ['carriedField_procession', 'processionReach', 'processionEscort'],
  ['attritionRamp', 'attritionFirstPenalty', 'synapticLinkDmg', 'materialOnlyMore', 'surplusHitMore', 'lowManaHitLess', 'nonCritLess', 'ambushBurstMore', 'ambushLowLifeLess', 'elemDestabPower'],
  ['virtuoseStance', 'cadenceFinisher', 'silverQuiverPower', 'beaconPolarity', 'trophyPower', 'neuralSparkPower', 'fueledRatePower', 'windburnPower', 'tractorTetherPower', 'critBlastPower'],
  ['tagRiderPhys', 'tagRiderLight', 'tagRiderCold', 'cadenceGuardMelee', 'cadenceMeleeSpell', 'cadenceProjMove', 'cadenceCurseChaos', 'cadenceSongCast'],
  ['lowLifeBerserk', 'highLifeOppress', 'highLifeBanner', 'dropLifePoiseBurst', 'dropLifeBlockBurst', 'dropLifeFrenzyBurst', 'dropLifeEvadeBurst', 'dropManaBurst', 'dropLifeRegenBurst'],
  ['lifeLeech', 'lifeLeechToEs', 'overleechWard', 'overleechPersist', 'manaLeech', 'esLeech', 'wardLeech', 'vampiricShare', 'bondShare', 'minionLeechToOwner'],
  ['lifeOnHit', 'esOnHit', 'lifeOnKill', 'manaOnKill', 'esOnKill', 'lifeOnBlock', 'lifeOnEvade'],
  ['recuperate', 'recuperateTime', 'healPower', 'healTaken', 'absorbPower', 'overheal', 'recentDmgHeal', 'atonementHeal', 'dawnConsecrate', 'springBloomPower', 'livingTidesPower', 'tempestMendPulse'],
  ['restorePower', 'restorePctMax', 'thirstless', 'reflex', 'pourPower_surge', 'pourPower_settle', 'pourPct_surge', 'pourPct_settle', 'pourPrime', 'flaskBlockCharge', 'flaskBeastMode'],
  ['costToLife', 'costToMana', 'esToMana', 'traumaCost', 'costDamage_mana', 'costDamage_life', 'costWard_mana', 'costWard_life', 'costWardDuration', 'costWardCap'],
  ['skillCharges', 'skillChargeRate', 'chargeCap', 'reloadSpeed', 'finalRoundDamage', 'recyclePower', 'orbShedRate', 'energyExtractPower'],
  ['chaosDrainProc', 'chaosDrainMultiRes'],
  ['projectileCount', 'projectileCountChance', 'projectileSpeed', 'projectileSize', 'pierceCount', 'pierceDecay', 'chainCount', 'forkCount'],
  ['projReturn', 'returnShrapnel', 'projNova', 'projPulse', 'projShrapnel', 'projHitDetonate', 'projReShatter', 'projInherit', 'projAccel', 'projBounce', 'projFrameBounce', 'projRecurve', 'bounceDamageScale', 'bounceFirstPenalty'],
  ['homingPower', 'erraticPower', 'spiralPower', 'orbitPower', 'spinPower', 'weavePower', 'guidePower', 'castAtCursor', 'fireSalvo', 'fireVolley', 'volleySpacing', 'spreadAngle', 'randomArc'],
  ['multiTarget', 'swingArc', 'meleeReach', 'meleeReverb', 'splashRadius', 'meleeSweep', 'sweepRange', 'sweepSpeed', 'windfuryChance'],
  ['knockback', 'shoveAuthority', 'impactDamage', 'weight', 'bodyMass', 'trample', 'trampleContactDps', 'displaceForce', 'knockBuffet', 'gripPower', 'gripCrush', 'wriggle'],
  ['aoeRadius', 'aoeShape', 'aoeScatter', 'aoeCascade', 'cascadeStep', 'aoeSpin', 'pulseCount', 'stormCount', 'stormImmediate', 'fissureCount', 'fissureBranches', 'lingerField', 'hexBlast'],
  ['channelBurst', 'channelStorm', 'channelRamp', 'channelSpool', 'channelSpoolCap', 'channelHitSpool', 'channelMobility', 'channelTurnRate', 'channelLockAim', 'channelAutoSpin', 'channelPersist', 'channelEffigyRate'],
  ['brimFill', 'brimDecay', 'brimPower', 'overchargeStages', 'sparkWindow', 'sparkBonus'],
  ['repeatCount', 'repeatScale', 'repeatRetarget', 'repeatLock', 'unleashMax'],
  ['triggerChance', 'triggerThreshold', 'triggerPower', 'procDepth', 'goldenProcAmplify', 'fateDiceBonus', 'luck'],
  ['moveExplode', 'moveTrail', 'departSplash', 'phoenixBlinkNova', 'conduction', 'suffusion', 'fieldCarryMore', 'astralEchoBuff'],
  ['cloudTrail', 'cloudCharge', 'cloudSalve'],
  ['durationAuraCap', 'auraEsRecharge', 'auraEsDelay'],
  ['remnantChance', 'remnantOnCast', 'tuneFavor', 'creeperSpeed'],
  ['mimicWitness', 'mimicBank'],
  ['possessDuration', 'possessPower', 'huskGuard'],
  ['auroraCapacity', 'auroraRecharge', 'satelliteCount', 'satelliteEquipmentCount', 'satelliteOrbit', 'satelliteSpeed'],
  ['ultOverture', 'ultCurtainCall', 'ultSanctuary', 'ultGaugeOverflow', 'ultEchoReplay'],
  ['minionMaxCount', 'minionDamage', 'minionDamageForgone', 'minionLife', 'minionDamageTaken', 'minionThreat', 'minionAreaAvoidance', 'minionSize', 'minionMoveSpeed', 'minionHaste', 'minionShare'],
  ['minionRegen', 'minionRegenPct', 'minionRegenRate', 'minionDetectionRange', 'minionDecayRate', 'minionDecayQuad', 'minionRespawnTime', 'minionUndying', 'minionGuard', 'minionSquad', 'minionAnchoredInvuln', 'commandDiscipline', 'retinueCommandSurge'],
  ['minionDeathHeal', 'minionDeathHealFlat', 'minionExpiryIsDeath', 'minionExplodeDeath', 'minionExplodeLowLife', 'minionBloom', 'minionBloomPower', 'minionDeathEffectPower', 'offeringPower', 'offeringShare', 'undertakerPower', 'ownerWoundsToMinion', 'minionInheritStatus', 'minionSplitOnLowLife'],
  ['minionMissingLifeFire', 'minionKindleBurn', 'minionKindleFire', 'minionPyreTether', 'minionStruckFirePulse'],
  ['summonCount', 'summonSequence', 'summonAtCursor', 'summonImpact', 'summonMend', 'sacrificeMinions', 'targetMinionFallback', 'corpseBatch'],
  ['throngPockets', 'throngYield'],
  ['golemPrimordialBond', 'golemConcordatScale', 'golemAegisRedirect', 'iceGolemFrostwall', 'iceGolemBrittleCrit', 'iceGolemDeathShatter', 'iceGolemAvalanche', 'stoneGolemBowl', 'stoneGolemMeteor', 'fireGolemSuperheat', 'fireGolemMeltdown', 'bloodGolemTether', 'bloodGolemReservoir'],
  ['skelSplinterRally', 'skelLegionElite', 'skelRibSnag', 'skelMeleeRiposte', 'skelSurroundCrush', 'skelPalisadeBlock', 'skelCatapultToss', 'skelDeathRicochet'],
  ['skelArcherBarb', 'skelArcherSpotter', 'skelArcherEntrench', 'skelMageWake', 'skelMageCabalPen', 'skelMageWard'],
  ['swarmHarassPower', 'swarmFifthPop', 'swarmSymbiosis'],
  ['beastQuarryMark', 'beastIntervention', 'beastReviveSpeed', 'beastStanceMastery', 'beastFetchDrag', 'beastSwapBlitz'],
  ['constructMaxCount', 'constructCastRate', 'constructTaunt', 'castAsTotem', 'totemPlaceTime', 'constructRefract', 'pylonResonancePower'],
  ['totemCrossfire', 'totemBastionZone', 'totemRetaliate', 'totemHopStride', 'totemVoiceEcho'],
  ['mineChainEscalate', 'trapArmSpeed', 'trapShrapnelField', 'deviceSympathyPulse', 'mineKickBowl', 'mineVacuumChain'],
  ['constructAutoWire', 'wireTensionPower', 'wireClothesline', 'wireSnapBurst', 'wireWinchPull', 'wireTrianglePrism'],
  ['mercRetinue', 'mercVigor', 'mercEase', 'mercHireDiscount'],
  ['detectability', 'concealment', 'noiseOnHit', 'threatGen', 'targetPriority', 'invisible', 'phasing', 'levitation', 'windchillWard', 'cutthroatStealth', 'ringingGaugeDmg', 'clamorSwapDr', 'clamorSwapMore'],
  // Normalized Inscription Mechanics & Soft-Cap Peers
  ['artPotency', 'damage', 'healPower', 'absorbPower', 'wardGain', 'restorePower', 'guardStrength', 'addedCooldown'],
  ['addedCastTime', 'castSpeed', 'attackSpeed', 'ostinatoTempo', 'quickDrawMore', 'quickDrawShave', 'borrowedHasteShave'],
  ['sacrificeCap', 'sacrificeMinions', 'minionLife', 'corpseBatch', 'damage'],
  ['channelRampMaxTime', 'channelRamp', 'channelBurst', 'channelStorm', 'thoughtburnDmg'],
  ['remnantDamageBonus', 'remnantAoeBonus', 'remnantProjBonus', 'remnantDropCap', 'remnantConduitDmg', 'remnantHitDropBonus', 'remnantChance', 'remnantOnCast'],
  ['colliderFusionMult', 'syzygyGain', 'equinoxBurst', 'projectileCount'],
  ['lightningWardPenalty', 'lightningWardRate', 'wardGain', 'wardThreshold', 'damage'],
  ['catoptricReturnMult', 'opticGain', 'opticBounceCount', 'projBounce', 'bounceDamageScale'],
  ['inverseStageSpeed', 'inverseStageGrace', 'overchargeStages', 'stageProgressRate', 'sparkWindow', 'sparkBonus'],
  ['lingerFieldScale', 'lingerField', 'zoneScour', 'vaporizePuddleChance', 'aoeRadius', 'effectDuration'],
  ['uprooterDot', 'uprooter', 'bondbreakerStrip', 'bondbreaker', 'quailScatter', 'quailbane', 'fowlersPin', 'fowlersPinDamage'],
  ['costToEsShare', 'esToMana', 'costToLife', 'costToMana', 'manaCost', 'energyShield', 'wardGain'],
  ['opportunistStrike', 'backstabArcBonus', 'ambushBonus', 'pursuitHaste', 'telegraphBrawler', 'countermelodyMore', 'moveSpeed'],
  ['repeatScatterDeg', 'repeatCount', 'repeatScale', 'repeatRetarget', 'resoundingCodaScale', 'lingeringMomentScale'],
  ['projLinkTether', 'projLinkSpan', 'tetherDamage', 'tetherWidth', 'projectileCount'],
  ['projPierceBurst', 'projRangeMult', 'pierceCount', 'projHitDetonate', 'crosswindLaser', 'crosswindSpan', 'projRicochetCount', 'projBounce'],
  ['autoLungeIcd', 'terminalPhaseShock', 'moveExplode', 'moveTrail', 'meleeReach', 'knockback'],
  ['slowWeatherBurst', 'cloudTrail', 'cloudCharge', 'cloudSalve', 'aoeRadius'],
  ['viseHoldCrush', 'crushingHoldBleed', 'livingMissileRing', 'gripPower', 'gripCrush', 'shoveAuthority', 'impactDamage'],
  ['exterminatorSplash', 'plyRend', 'splashRadius', 'provocationShieldMore', 'esShred', 'poiseDamage'],
  ['looseThreadDps', 'envenomedBankDps', 'envenomedCooldown', 'tormentBackload', 'hemorrhageOnBleed', 'pallidSwoonDps', 'hastenedUnwindSpeed', 'statusMagnitude'],
  ['emberFanDamage', 'hallowedFlameDps', 'hallowedConsumeBurst', 'sunbakedPaneDamage', 'aureateWritDamage', 'staticRodDamage', 'finalBloomChance', 'finalBloomFlat', 'hotStreakCritMulti', 'critMulti'],
  ['offBalanceWeightSap', 'stunTargetIcd', 'weight', 'shoveAuthority', 'sunderDuration'],
  ['domeDeflectIcd', 'domeDeflects', 'recklessRavenousRate', 'crystalCisternDmg', 'conduitRate', 'conduitEfficiency', 'guardStrength'],
  ['pulsingRampartFlat', 'violentGenesisFlat', 'shatterriteFlat', 'resonantBellowDmg', 'waxyShellArmor', 'waxyShellShrapnel', 'constructMaxCount'],
  ['grimSentenceDmg', 'hedonismMutualMore', 'hedonism', 'witchfireVsCursedMore', 'chargedSpanRamp', 'curseRupture', 'tetherDamage'],
  ['heldNoteDmg', 'exertingBellowMore', 'overpressureSelfDmg', 'mineralTuningConvert', 'traumaCost'],
  ['ironTranceHp', 'longCommunionDrainScale', 'feralMomentumHeal', 'wildResilienceSiphon', 'huskGuard', 'possessDuration', 'possessPower', 'keenStudyCd', 'mimicWitness'],
  ['reserveCdrBonus', 'skillCharges', 'skillChargeRate', 'cooldownRecovery'],
  ['bloodletterBleedPerFury', 'bloodletterFuryOnBleedHit', 'chargeCap', 'statusChance'],
  ['auraSecondaryRecovery', 'auraEsRecharge', 'auraEsDelay', 'overhealCapPct', 'overheal', 'healChainRetention', 'healPower'],
  ['gutterglowHitChance', 'gutterglowBurnDps', 'orbShedRate', 'bulwarkPulseDmg', 'bulwarkPulseArmorPct', 'armor', 'rageRemnantNovaDmg', 'rageRemnantLifeScale'],
  ['summonImpactFlat', 'summonImpact', 'minionFocusTaunted', 'minionThreat', 'minionCohortEqualize', 'minionRecoupPct', 'companionReviveRegenPct', 'minionRegenPct', 'beastReviveSpeed'],
];
// Give core stats a short, explicit path. Specialist stats can reach their
// siblings through the rule they share, without printing the whole group twice.
const statPeers = new Map<string, string[]>();
for (const group of directStatGroups) for (const id of group) {
  statPeers.set(id, [...new Set([...(statPeers.get(id) ?? []), ...group.filter(peer => peer !== id)])]);
}
const directStats = new Set(statPeers.keys());
for (const group of groups) {
  for (const id of group) {
    if (directStats.has(id) || GENERIC_BRIDGE_STATS.has(id) || reverseRuleTopics.has(stat(id))) continue;
    const cur = statPeers.get(id) ?? [];
    for (const peer of group) {
      if (peer !== id && !cur.includes(peer)) cur.push(peer);
    }
    statPeers.set(id, cur);
  }
}

function statPeerKeys(id: string): string[] {
  return (statPeers.get(id) ?? []).slice(0, 6).map(stat);
}

/** Leave secondary tuning stats on their already linked rule or stat. Keep
 * payloads, ailments and grants directly accessible on the art itself. */
export function skillSupplement(keys: readonly string[], linked: ReadonlySet<string>): string[] {
  const nested = new Set<string>();
  for (const key of linked) {
    const [kind,id] = key.split('/');
    const children = kind === 'rule' ? previewRules[id]?.related : kind === 'stat' ? statPeerKeys(id) : undefined;
    for (const child of children ?? []) if (child.startsWith('stat/')) nested.add(child);
  }
  return keys.filter(key => !nested.has(key));
}

export function supportTopics(def: SupportDef): string[] {
  const keys: string[] = [
    ...modifierTopics([...def.mods, ...(def.perLevel ?? [])]),
    ...[...def.mods, ...(def.perLevel ?? [])].flatMap(m => statRuleTopics(m.stat)),
  ];
  if (def.chargeGain) {
    for (const cg of def.chargeGain) {
      if (CHARGE_DEFS[cg.charge]) keys.push(charge(cg.charge), stat('chargeCap_' + cg.charge));
    }
  }
  if (def.chargeCost && CHARGE_DEFS[def.chargeCost.charge]) {
    keys.push(charge(def.chargeCost.charge), stat('chargeCap_' + def.chargeCost.charge));
  }
  if (def.chargeFloor) keys.push('rule/leydenCrucible', stat('chargeCap'));
  if (def.levelBonus) keys.push('rule/artLevelScaling');
  if (def.reserveLife || def.auraDuration || def.curseOnHit) keys.push('rule/manaReservation', stat('manaReserveEff'));
  if (def.reserveLife) keys.push(stat('life'), stat('mana'));
  if (def.sacrifice || def.corpseSpawn) keys.push('rule/corpseRites', stat('minionLife'));
  if (def.madden) keys.push(status('maddened'), 'rule/groundWake');
  if (def.tameMod) keys.push('rule/companionTaming');
  if (def.tether || def.cordEyelet || def.cordBarbs || def.trailingSkein || def.passWire) keys.push('rule/tetherLine', stat('tetherDamage'));
  if (def.cascade) keys.push('rule/cascadeWaves', stat('aoeRadius'));
  if (def.trail || def.fieldSustain || def.fieldMorph || def.zoneEmit || def.healField) keys.push('rule/groundWake', stat('aoeRadius'), stat('effectDuration'));
  if (def.zoneEmit && SKILLS[def.zoneEmit.skillId]) keys.push(skillReferenceKey(def.zoneEmit.skillId));
  if (def.meta && SKILLS[def.meta.skillId]) keys.push(skillReferenceKey(def.meta.skillId));
  if (def.aim) keys.push(stat('attackSpeed'), stat('damage'));
  if (def.overcharge) keys.push(stat('overchargeStages'));
  if (def.guardCast || def.guardBash || def.guardRim) keys.push('rule/guardStance', stat('guardStrength'));
  if (def.breakableGraft || def.constructFx || def.massGraft) keys.push('rule/breakableConstruct', stat('constructMaxCount'));
  if (def.lightningWard) keys.push('rule/equilibriumWard', stat('wardGain'));
  if (def.feveredClause || def.counterseal || def.codicil || def.splitSeal || def.bailiff || def.verdict || def.sameWrit || def.successor) keys.push('rule/livingWrit');
  if (def.polishedFace || def.parallelCut || def.sightlineArray || def.collimation || def.bankGuide || def.focalEmber || def.glintBore) keys.push('rule/catoptricOptics');
  if (def.cordEyelet || def.cordBarbs || def.trailingSkein || def.snakeRig || def.chosenProxy) keys.push('rule/boneArmature');
  if (def.fluxImprint || def.railGate || def.carryImpulse || def.sparkGap) keys.push('rule/telluricMagnetism');
  if (def.martialChain || def.vacuumAperture || def.chiPoint) keys.push('rule/leydenCrucible');
  if (def.hookedStar || def.vergePause || def.coronaBeads || def.colliderPair || def.coilCadence) keys.push('rule/syzygyEquilibrium');
  for (const mech of def.requiresMechanisms ?? []) {
    if (mech.startsWith('writ')) keys.push('rule/livingWrit');
    else if (mech.startsWith('optic')) keys.push('rule/catoptricOptics');
    else if (mech.startsWith('armature')) keys.push('rule/boneArmature');
    else if (mech.startsWith('telluric')) keys.push('rule/telluricMagnetism');
    else if (mech.startsWith('caparison') || mech.startsWith('companion')) keys.push('rule/caparisonMounts');
    else if (mech.startsWith('syzygy')) keys.push('rule/syzygyEquilibrium');
    else if (mech.startsWith('cultivar')) keys.push('rule/cultivarAlchemy');
    else if (mech.startsWith('leyden')) keys.push('rule/leydenCrucible');
    else if (mech.includes('construct')) keys.push(stat('constructMaxCount'));
    else if (mech.includes('projectile')) keys.push(stat('projectileSpeed'));
    else if (mech.includes('aura') || mech.includes('reserve')) keys.push('rule/manaReservation');
    else if (mech.includes('guard')) keys.push('rule/guardStance');
    else if (mech.includes('charge')) keys.push(stat('chargeCap'));
    else if (mech.includes('ground') || mech.includes('field')) keys.push('rule/groundWake');
  }
  if (!keys.length) keys.push(stat('damage'));
  return [...new Set(keys)].filter(k => mechanicTitle(k));
}

export function skillTreeNodeTopics(def: SkillDef, baseInst: SkillInstance, node: SkillTreeNode): string[] {
  const probeInst: SkillInstance = {
    ...baseInst,
    treeNodes: baseInst.treeNodes?.includes(node.id) ? baseInst.treeNodes : [...(baseInst.treeNodes ?? []), node.id],
  };
  const allMods = [
    ...(node.mods ?? []),
    ...(node.buffs ?? []).flatMap(b => b.mods ?? []),
    ...(node.over?.aura?.selfMods ?? []),
    ...(node.over?.aura?.allyMods ?? []),
    ...(node.over?.aura?.enemyMods ?? []),
  ];
  const keys: string[] = [
    ...modifierTopics(allMods),
    ...allMods.flatMap(m => statRuleTopics(m.stat)),
  ];
  for (const cg of node.chargeGain ?? []) {
    if (CHARGE_DEFS[cg.charge]) keys.push(charge(cg.charge), stat('chargeCap_' + cg.charge));
  }
  for (const fu of node.followUps ?? []) {
    if (SKILLS[fu.skillId]) keys.push(skillReferenceKey(fu.skillId));
  }
  if (node.conduits?.length) keys.push('rule/resourceConduit', stat('conduitEfficiency'));
  if (node.projectileArts) keys.push(stat('projectileCount'), stat('projectileSpeed'));
  if (node.guardArts) keys.push('rule/guardStance', stat('guardStrength'));
  if (node.attackSequence) keys.push('rule/hitCycle', stat('attackSpeed'));
  if (node.companionBond) keys.push('rule/companionTaming', 'rule/packConduct');
  if (node.throngEvolution) keys.push('rule/liteSwarm', stat('minionDamage'));
  if (node.trigger) keys.push(stat('cooldownRecovery'));
  const over = node.over;
  if (over) {
    if (over.summon) {
      keys.push('rule/summonedForms', stat('minionDamage'), stat('minionLife'));
      for (const sid of [...(over.summon.crewSkills ?? []), ...(over.summon.crewAuras ?? [])]) {
        if (SKILLS[sid]) keys.push(skillReferenceKey(sid));
      }
      if (over.summon.replenish) keys.push('rule/replenishment');
      if (over.summon.escort) keys.push('rule/escort');
      if (over.summon.capacityMultiple) keys.push('rule/consolidation');
    }
    if (over.ground) keys.push('rule/groundWake', ...(over.ground.domain?.law ? ['rule/crucibleLaws'] : []), stat('aoeRadius'), stat('effectDuration'));
    if (over.construct) keys.push(...(over.construct.breakable ? ['rule/breakableConstruct'] : []), stat('constructMaxCount'));
    if (over.chargeCost && CHARGE_DEFS[over.chargeCost.charge]) keys.push(charge(over.chargeCost.charge), stat('chargeCap_' + over.chargeCost.charge));
    if (over.followUp && SKILLS[over.followUp.skillId]) keys.push(skillReferenceKey(over.followUp.skillId));
    if (over.chrono) keys.push('rule/stasisChrono', stat('effectDuration'));
    if (over.fuse) keys.push('rule/doomFuse', stat('fuseDelay'), stat('fusePower'));
    if (over.empower) keys.push('rule/crowdEmpower');
    if (over.pool) keys.push('rule/damagePool', stat('poolCap'));
    if (over.overcharge) keys.push(stat('overchargeStages'));
    if (over.amalgam) keys.push('rule/amalgamFusion');
    if (over.shapeshift) keys.push('rule/embodiment');
    if (over.litePour) keys.push('rule/liteSwarm');
    if (over.rupture && over.rupture.status && STATUS_DEFS[over.rupture.status]) keys.push(status(over.rupture.status));
    if (over.spawnCorpse || over.detonateMinions) keys.push('rule/corpseRites');
    if (over.conjure) keys.push('rule/conjuryWeather', ...(over.conjure.grants ?? []).map(g => status(g.status)));
    if (over.vent) keys.push('rule/steamScald');
    if (over.grabThrow) keys.push('rule/grappleThrow', stat('shoveAuthority'), stat('impactDamage'));
    if (over.glassCage) keys.push('rule/glassCage', status('glassbound'));
    if (over.temporalAnchor) keys.push('rule/temporalAnchor');
    if (over.gestaltConduct) keys.push('rule/gestaltArray');
    if (over.poiseReap) keys.push(stat('poiseDamage'));
    if (over.shatterStatus) keys.push(...over.shatterStatus.statuses.map(status));
    if (over.recallImpales) keys.push('rule/impale', status('impaled'));
    if (over.carom) keys.push('rule/fourthWall');
    if (over.weaveRunes || over.invocation) keys.push('rule/runeInvocation', stat('runeCap'));
    if (over.shedRemnants) keys.push('rule/elementalRemnants', stat('remnantChance'));
    if (over.contagion) keys.push('rule/contagionSpread');
    if (over.discharge) keys.push('rule/staticDischarge');
    if (over.guard) keys.push('rule/guardStance', stat('guardStrength'));
    if (over.auraDelivery?.shellGuard) keys.push('rule/shellGuard', stat('guardStrength'));
    if (over.auraDelivery?.seal) keys.push('rule/lifeSeal');
    if (over.channel) keys.push(stat('castSpeed'));
    if (over.arcDeg !== undefined || over.cone) keys.push(stat('aoeRadius'));
    if (over.spreadDeg !== undefined || over.projectile) keys.push(stat('projectileSpeed'));
  }
  // Include any newly unlocked mechanics on the probed instance vs the bare skill
  const baseSet = new Set(skillMechanics(def, baseInst));
  for (const k of skillMechanics(def, probeInst)) {
    if (!baseSet.has(k)) keys.push(k);
  }
  if (!keys.length) keys.push(...skillMechanics(def, probeInst).slice(0, 3));
  return [...new Set(keys)].filter(k => mechanicTitle(k));
}

function effectLinks(effect: ProcEffect): string[] {
  switch (effect.type) {
    case 'cast': return [skillReferenceKey(effect.cast.skillId)];
    case 'status': return [status(effect.status)];
    case 'cleanse': return (effect.statuses ?? []).map(status);
    case 'buff': return (effect.buff.mods ?? []).map(m => stat(m.stat));
    case 'gainCharge': return [...(CHARGE_DEFS[effect.charge] ? [charge(effect.charge), stat('chargeCap_' + effect.charge)] : []), stat('chargeCap')];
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
    case 'charge': return CHARGE_DEFS[id]?.label;
    case 'support': return SUPPORTS[id]?.name;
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
    case 'charge': {
      const ch = CHARGE_DEFS[id];
      return ch ? `${ch.label}|${ch.baseCap ?? ''}|${ch.regen ?? ''}|${ch.decay?.perSec ?? ''}|${ch.perCharge?.length ?? 0}` : '';
    }
    case 'support': {
      const sp = SUPPORTS[id];
      return sp ? `${sp.name}|${sp.description.length}|${sp.mods.length}|${sp.perLevel?.length ?? 0}` : '';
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

/** A Codex reader can follow a rule in either direction. Append these backlinks
 * to the reader's copy so they never leak into the cached inspection card. */
export function mechanicTopic(key: string): MechanicTopic | undefined {
  const topic = inspectionTopic(key);
  if (topic && key.startsWith('stat/') && GENERIC_BRIDGE_STATS.has(key.slice(5))) {
    for (const rule of reverseRuleTopics.get(key) ?? []) {
      if (!topic.related.includes(rule)) topic.related.push(rule);
    }
  }
  return topic;
}

/** Read on demand so balance changes and package registrations also reach the reference. */
export function inspectionTopic(key: string): MechanicTopic | undefined {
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
      topic.related = [...rule.related, ...(reverseRuleTopics.get(key) ?? [])];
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
        if (family.prefix === 'procRider_') {
          const rider = PROC_RIDERS[subject];
          if (rider) {
            for (const host of [rider.proc].flat()) topic.related.push('proc/' + host);
            if (SKILLS[rider.cast.skillId]) topic.related.push(skillReferenceKey(rider.cast.skillId));
          }
        }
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
        const att = family.prefix === 'attune_' && ATTUNEMENTS[subject];
        if (att) {
          fact('Resonating terrain', att.kinds.map(k => k.replace(/_/g, ' ')).join(' · '));
          fact('Activation & reach', `${att.attuneTime}s within ${att.radius} units`);
          topic.related.push(status(att.status), 'rule/terrainCommunion');
          for (const tf of Object.values(TERRAFORMS)) {
            if (att.kinds.includes(tf.doodadKind)) topic.related.push(stat('terraform_' + tf.id));
          }
        }
        const tf = (family.prefix === 'terraform_' || family.prefix === 'terraformFx_') && TERRAFORMS[subject];
        if (tf) {
          fact('Base growth cadence', `Every ${tf.interval}s (up to ${tf.maxAlive} active, ${tf.ttl[0]}–${tf.ttl[1]}s lifespan)`);
          topic.related.push('rule/terrainCommunion');
          if (family.prefix === 'terraform_' && tf.effect && STAT_DEFS['terraformFx_' + tf.id]) {
            topic.related.push(stat('terraformFx_' + tf.id));
          } else if (family.prefix === 'terraformFx_') {
            topic.related.push(stat('terraform_' + tf.id));
          }
          for (const a of Object.values(ATTUNEMENTS)) {
            if (a.kinds.includes(tf.doodadKind)) topic.related.push(stat('attune_' + a.id), status(a.status));
          }
        }
      }
      topic.related.push(...statPeerKeys(id));
      const attrSources = getAttrSourcesForStat(id);
      if (attrSources) topic.related.push(...attrSources);
      for (const rk of statRuleTopics(id)) topic.related.push(rk);
      if (STAT_EXTRA_LINKS[id]) topic.related.push(...STAT_EXTRA_LINKS[id]);
      break;
    }
    case 'attr': {
      const def = ATTRIBUTES[id as AttributeId];
      topic.tags = ['Attribute',def.group];
      topic.description = def.description;
      for (const m of def.perPoint) { fact('Per point',formatModLine(m,m.value)); topic.related.push(stat(m.stat)); }
      break;
    }
    case 'charge': {
      const cdef = CHARGE_DEFS[id];
      const sing = chargeSingularLabel(id);
      topic.tags = ['Resource', 'Charge'];
      topic.description = CHARGE_BLURBS[id] ?? `${cdef.label} charges are banked by combat triggers and spent or held for build bonuses.`;
      for (const m of cdef.perCharge ?? []) {
        fact(cdef.modsWhileDraining ? 'Per charge (while draining)' : 'Per charge held', formatModLine(m, m.value));
        topic.related.push(modifierLineTopic(m.stat));
      }
      if (cdef.baseCap !== undefined) {
        fact('Baseline bank', `${cdef.baseCap} ${cdef.baseCap === 1 ? sing : cdef.label}`);
      }
      if (cdef.regen) {
        fact('Innate accrual', `1 every ${number(10 / cdef.regen)} s${cdef.regenNeedsSpender ? ' (while a spender art is slotted)' : ''}`);
      }
      fact('Persistence', cdef.decay
        ? `Loses ${number(cdef.decay.perSec)}/s after ${number(cdef.decay.delay ?? 0)} s without a gain`
        : 'Persists until spent');
      topic.related.push(stat('chargeCap_' + id), stat('chargeRegen_' + id), stat('chargeCap'), ...(reverseRuleTopics.get(key) ?? []), ...(id === 'wakeflame' ? ['rule/wakeflame'] : []));
      break;
    }
    case 'support': {
      const s = SUPPORTS[id];
      topic.tags = ['Inscription', ...(s.requiresTags ?? [])];
      topic.description = s.description;
      fact('Accepts', s.requiresTags?.join(' · ') || 'Any art tag');
      if (s.excludeTags?.length) fact('Excludes', s.excludeTags.join(' · '));
      if (s.mods.length) fact('At level 1', s.mods.map(m => formatModLine(m, m.value)).join(' · '));
      if (s.perLevel?.length) fact('Per additional level', s.perLevel.map(m => formatModLine(m, m.value)).join(' · '));
      fact('Maximum trained level', String(supportMaxLevel(s)));
      topic.related = supportTopics(s);
      break;
    }
    case 'proc': {
      const def = PROCS[id];
      topic.tags = ['Triggered effect', 'Proc'];
      topic.description = procReference(def);
      const effect = procEffectReference(def.effect);
      if (def.description && effect !== def.description) topic.facts.push({label:'Base effect',value:effect});
      topic.related.push(
        ...effectLinks(def.effect),
        ...[def.status ?? [],def.requireStatus ?? []].flat().map(status),
        ...[def.charge ?? []].flat().filter(c => CHARGE_DEFS[c]).map(charge),
      );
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
      if (!rules.length && def.mods?.length) {
        const modLines = def.mods.map(m => formatModLine(m, m.value));
        const joined = modLines.length === 1 ? modLines[0]
          : modLines.length === 2 ? `${modLines[0]} and ${modLines[1]}`
          : `${modLines.slice(0, -1).join(', ')}, and ${modLines[modLines.length - 1]}`;
        const verb = def.beneficial ? 'Grants ' : 'Applies ';
        const cadence = def.modsPerStack
          ? ` per stack${def.maxStacks ? ` (up to ${def.maxStacks} base stacks)` : ''}`
          : ' while active';
        rules.push(`${verb}${joined}${cadence}.`);
      }
      topic.description = rules.join(' ') || ('Arts and effects can apply or respond to ' + title + '.');
      fact('Base duration',number(def.duration) + ' s');
      if (def.stacking && def.maxStacks) { fact('Base stack limit',String(def.maxStacks)); topic.related.push(stat('ailmentStacks')); }
      if (def.dotType || def.mods?.length) topic.related.push(stat('statusMagnitude'));
      if (!def.beneficial) topic.related.push(stat('statusChance'));
      if (STAT_DEFS['damageVs_' + id]) topic.related.push(stat('damageVs_' + id));
      if (def.dotType) topic.related.push(stat('dotCrit'), stat('dotLeech_' + id));
      topic.related.push(stat('effectDuration'), stat('apply_' + id), ...(reverseRuleTopics.get(key) ?? []));
      break;
    }
    case 'basis':
      topic.tags = ['Art estimate','Damage'];
      topic.description = 'Average hit includes ordinary critical strikes before defenses. Hit DPS assumes one landed hit per use or channel pulse and uninterrupted casting. Additional hits and damage over time are excluded.';
      topic.related = ['rule/damageStacking', ...(reverseRuleTopics.get(key) ?? []), ...['damage','critChance','critMulti','attackSpeed','castSpeed'].map(stat)];
      break;
    case 'conversion':
      topic.tags = ['Damage'];
      topic.description = 'Conversion moves damage between types after scaling. Targets are visited in the order below, spending at most the remaining source damage. Converted damage can feed a type processed later in that order.';
      fact('Processing order',DAMAGE_TYPES.join(' → '));
      fact('Gain as extra','Adds damage from the post-conversion total without consuming it. Extra gains do not feed one another.');
      topic.related = ['rule/damageStacking', stat('damage'), ...DAMAGE_TYPES.map(t => 'hit/' + t)];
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
  const chKeys = Object.keys(CHARGE_DEFS);
  return `${uKeys.length}:${uKeys[uKeys.length - 1] ?? ''}|${stKeys.length}:${stKeys[stKeys.length - 1] ?? ''}|${skKeys.length}:${skKeys[skKeys.length - 1] ?? ''}|${prKeys.length}:${prKeys[prKeys.length - 1] ?? ''}|${cbKeys.length}:${cbKeys[cbKeys.length - 1] ?? ''}|${sdKeys.length}:${sdKeys[sdKeys.length - 1] ?? ''}|${rlKeys.length}|${chKeys.length}|${ATTRIBUTE_IDS.length}|${DAMAGE_TYPES.length}`;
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
  const skillQueue = [...skills];
  for (let qi = 0; qi < skillQueue.length; qi++) {
    const sk = SKILLS[skillQueue[qi].slice(6)];
    if (!sk) continue;
    for (const child of skillPayloadKeys(getCanonicalSkillInst(sk))) {
      if (!skills.has(child)) { skills.add(child); skillQueue.push(child); }
    }
  }
  const computed = ['basis','conversion',...DAMAGE_TYPES.map(t=>'hit/'+t),...Object.keys(previewRules).map(id=>'rule/'+id),...Object.keys(CHARGE_DEFS).map(charge),...ATTRIBUTE_IDS.map(id=>'attr/'+id), ...Object.keys(PROCS).map(id=>'proc/'+id),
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
