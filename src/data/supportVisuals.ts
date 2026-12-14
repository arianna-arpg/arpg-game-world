import type { SupportDef } from '../engine/skills';
import type { ProcEffect } from './procs';

/** Ordered by the information a player needs at the button. A support may have several destinations. */
export const SUPPORT_ROLES = {
  ammo:'Art charges', stack:'Art stacks', seals:'Repeat seals', fuel:'Charge spender', gauge:'Rolled mechanic',
  trigger:'Automatic cast', timing:'Cast timing', meta:'Secondary action', gate:'Cast condition',
  condition:'Conditional modifier', buff:'Buff grant', gain:'Charge grant', capacity:'Charge capacity', target:'Target condition',
  proc:'Triggered effect', recovery:'Recovery or protection', companion:'Companion',
  field:'Battlefield effect', flight:'Projectile path', hit:'Strike or impact', sequence:'Repeats or follow-ups',
  wearer:'Wearer stats', resource:'Resource flow', channel:'Channel', cast:'Cast behaviour', cooldown:'Cooldown', mod:'Art modifier',
} as const;
export type SupportRole = keyof typeof SUPPORT_ROLES;
/** A socket always has its linked portrait. These describe where its gameplay can also be read. */
export const ROLE_DESTINATIONS = {
  ammo:'Art charges', stack:'Art counter', seals:'Art counter', fuel:'Art counter', gauge:'Linked art',
  trigger:'Art arming', timing:'Cast timing', meta:'Art command', gate:'Art availability', condition:'Inscription condition',
  buff:'Buff recipient', gain:'Charge holder', capacity:'Existing charge bank', target:'Affected target', proc:'Triggered payload',
  recovery:'Recovery recipient', companion:'Companion or construct', field:'Battlefield', flight:'Projectile', hit:'Impact',
  sequence:'Cast or follow-up', wearer:'Wearer stats', resource:'Resource pool', channel:'Channel', cast:'Art action',
  cooldown:'Art cooldown', mod:'Linked art',
} as const satisfies Record<SupportRole,string>;
export type SupportCounter = 'chamber'|'score'|'cistern'|'pressure'|'feathers'|'runes'|'clutch'|'brew'|'fangs'|'gate'
  |'shield'|'embers'|'venom'|'wounds'|'bolts'|'husks'|'bobbin'|'barbs'
  |'glass'|'ripostes'|'scales'|'crawlers'|'spirits'|'crowns'|'brood'|'shrouds'|'hatchlings'|'shadows'
  |'mirrors'|'ancestors'|'totems'|'effigies'|'mires'|'carapace'|'hive'
  |'rime'|'jolts'|'gavels'|'indictments'|'codices'|'riggings'|'gimbals'|'howdahs'|'sprouts'|'leyden_jars';

type Metadata = 'id'|'name'|'color'|'description'|'requiresTags'|'excludeTags'|'requiresMechanisms'
  |'weight'|'dropTags'|'minDropLevel'|'maxLevel'|'mods'|'perLevel'|'presentation';
/** New structural mechanics require a placement decision at compile time. Rolled axes are resolved separately. */
export const FIELD_ROLES = {
  feveredClause:['timing','target'], counterseal:['target','hit'], codicil:['field','sequence'], splitSeal:['field'],
  bailiff:['field','target'], sameWrit:['target'], successor:['target','sequence'], passWire:['field'], verdict:['target','hit'],
  peytral:['companion','wearer'], rowel:['timing'], castBallast:['wearer','cast'], shoeCaltrops:['field'], revivalBridle:['companion','recovery'],
  hookedStar:['cast','flight'], vergePause:['flight'], coronaBeads:['field','hit'], fieldSustain:['field'], colliderPair:['sequence','flight'],
  coilCadence:['sequence','flight'], carryImpulse:['target'], sparkGap:['field','hit'],
  fieldMorph:['field'], fluxImprint:['target','hit'], railGate:['field','flight'],
  cordEyelet:['field'], cordBarbs:['field','target'], trailingSkein:['field'], snakeRig:['companion','sequence'], chosenProxy:['cast','companion'],
  inverseStages:['timing'], chargeFloor:['resource'], martialChain:['sequence'], vacuumAperture:['field'],
  guardRim:['field'], lightningWard:['recovery'], chiPoint:['field'],
  polishedFace:['field'], parallelCut:['flight'], sightlineArray:['field'], collimation:['field'],
  bankGuide:['flight'], focalEmber:['field'], glintBore:['field'],
  constructLooks:['companion'], levelBonus:['mod'], levelBonusPer:['mod'], tether:['field'], aim:['cast'],
  overcharge:['timing'], constructFx:['companion','field'], meta:['meta'], munition:['ammo'], orbShedGraft:['field'],
  useChargeGraft:['ammo'], devour:['companion','buff','recovery'], throngSource:['companion'], fissureVolatile:['field'],
  fissureAftershock:['field','sequence'], fissureRoulette:['field'], fissureReclose:['field','sequence'],
  fissurePath:['field'], meleeFissure:['hit','field'], trigger:['trigger'], triggerPermit:['trigger'],
  guardCast:['gate'], guardBash:['hit'], spreadOnHit:['target'], curseOnHit:['target'], breakableGraft:['target'],
  massGraft:['hit'], corpseSpawn:['companion'], birth:['companion'], rollBase:['gauge'], minionAuraPool:['companion','buff'],
  dominate:['companion','target'], sacrifice:['companion','hit'], auraDuration:['cast'], reserveLife:['resource'],
  healField:['field','recovery'], spawnBuff:['buff','companion'], zoneEmit:['field'], madden:['field','target'],
  releaseOrder:['sequence'], healOverTime:['recovery'], chargeGain:['gain'], brood:['companion'],
  gate:['gate'], chargeCost:['fuel'], curseField:['field','target'], minionAura:['companion','buff'],
  resonance:['cast'], strikeTiming:['timing'], selfStack:['stack'], conduit:['resource'], tameMod:['companion'],
  trail:['flight','field'], fuse:['timing'], gather:['timing'], shellGraft:['cast','recovery'], fissureTrail:['field'],
  targeting:['cast'], turret:['companion'], cascade:['field','sequence'], pulse:['field','sequence'],
  followUp:['sequence'], zoneFollow:['field'], exposure:['target'], zoneGrow:['field'], zoneSizeOver:['field'],
  cadence:['timing'], variance:['cast'], sequel:['sequence'], contagion:['target'], pendulum:['cast'],
  echo:['sequence','companion'], summon:['companion'], caparisonOutrider:['companion','flight'], ultimateGauge:['resource'], grantsTags:['cast'],
} as const satisfies Record<Exclude<keyof SupportDef,Metadata>,readonly SupportRole[]>;

/** The proc trigger is one fact. Its recipient and payload are separate facts. */
export const PROC_ROLES = {
  extraHit:['hit'], explosion:['field','hit'], arc:['hit'], displace:['hit'], collisionDamage:['hit'],
  gainCharge:['gain'], buff:['buff'], summon:['companion'], birth:['companion'], status:['target'],
  heal:['recovery'], restore:['recovery','resource'], burst:['field'], delayedBurst:['field'],
  fortify:['recovery'], cooldown:['cooldown'], removeBuff:['buff'], ward:['recovery'], cleanse:['recovery'],
  kindle:['field'], vent:['field'], cast:['cast'],
} as const satisfies Record<ProcEffect['type'],readonly SupportRole[]>;

const STAT_ROLES: Record<string,SupportRole> = {};
function register(role:SupportRole, stats:string) {
  for(const stat of stats.split(' ')) STAT_ROLES[stat]=role;
}
register('ammo','skillCharges skillChargeRate reloadSpeed finalRoundDamage');
register('seals','unleashMax');
register('timing','overchargeStages sparkWindow sparkBonus addedCastTime inverseStageSpeed inverseStageGrace');
register('trigger','triggerChance triggerThreshold triggerPower');
register('cooldown','addedCooldown cooldownRecovery');
register('capacity','chargeCap');
register('target','impalePower igniteToBomb dotPropagates hexBlast curseRupture dotRupture ailmentStacks embedIcd sunderDuration esShred hitToAffliction');
register('hit','knockback knockBuffet shoveAuthority impactDamage gripPower gripCrush plyRend meleeSweep meleeReverb splashRadius bashPower bashInvert bashFloor swingArc');
register('sequence','repeatCount repeatScale repeatRetarget repeatLock fireVolley fireSalvo volleySpacing pulseCount');
register('field','tetherDamage tetherWidth fissureCount fissureBranches cloudTrail cloudCharge cloudSalve moveTrail moveExplode stormCount stormImmediate aoeShape aoeSpin aoeScatter lingerField departSplash');
register('flight','projectileCount projectileSize projectileSpeed pierceCount chainCount forkCount homingPower erraticPower orbitPower weavePower spinPower spiralPower randomArc spreadAngle guidePower returnShrapnel');
register('companion','constructCastRate constructMaxCount constructTaunt mimicWitness mimicBank huskGuard possessDuration possessPower corpseBatch castAsTotem sacrificeMinions offeringShare');
register('resource','costToLife reservedDamage brimPower brimDecay brimFill overdriveFlow overdriveRecovery conduitRate conduitEfficiency');
register('recovery','lifeLeech lifeRegen healPower restorePower overheal guardStrength poiseRegenPct auraEsRecharge auraEsDelay guardAegis');
register('mod','accuracy afflictionYield ambushBonus armor attackSpeed blockChance blockValue bondbreaker castSpeed critChance critMulti damage damageSpread effectDuration giantsbane insightPen limbreaver luckyChance manaCost maxManaDamage moveSpeed overmatch poise proximityDamage quailbane regicide siegebreaker spentbane statusChance statusMagnitude threatGen tuneFavor uprooter');
register('cast','aoeRadius castAtCursor castMobility meleeReach multiTarget phasing sweepRange targetMinionFallback');
register('hit','conduction noiseOnHit poiseDamage guardParry guardParryPower thornsToHit');
register('field','domeDeflects');
register('target','doomDot');
register('timing','fuseDelay fusePower');
register('buff','echoMight');
register('resource','thirstless');
register('target','hedonism');
register('timing','reflex');
register('field','suffusion writMaxCount writPerTarget writBindRange writSurgeDamage writSeekSpeed opticFlareDamage');
register('timing','writTickRate');
register('target','writHostDamage');
register('mod','opticGain armatureGain telluricGain caparisonGain syzygyGain counterweightBonus cultivarGain scionPotency leydenGain reboundPotency');
register('field','stolonDamage taprootDamage huskGrowth');
register('recovery','heartwoodHeal');
register('flight','foliarExchange');
register('mod','stageEffect');
register('timing','stageProgressRate syzygySwing totalityDuration cultivarGrowth');
register('field','equinoxBurst canopyRadius catchRadius');
register('sequence','escapementBridge verdantGraft leydenBridge');
register('flight','opticBounceCount opticSplitCount bounceDamageScale');
register('cast','opticRange armatureRange armatureOrigin telluricRange saddleStride saddleCastMobility');
register('companion','armatureMaxCount telluricMaxPoles cultivarCap');
register('capacity','leydenCap ultGaugeOverflow');
register('field','catenaryDamage telluricForce fluxDischarge');
register('recovery','bardingIntercept stirrupPoise spongeMitigation');
register('hit','trampleForce');
register('mod','armorPen chaosPen coldPen firePen lightningPen artPotency sacrificeCap channelRampMaxTime colliderFusionMult lightningWardPenalty lightningWardRate catoptricReturnMult lingerFieldScale backstabArcBonus telegraphBrawler fowlersPinDamage');
register('field','zoneScour');
register('target','uprooterDot bondbreakerStrip quailScatter fowlersPin opportunistStrike');
register('resource','costToEsShare');
register('timing','ostinatoTempo repeatScatterDeg');
register('buff','cutthroatStealth');
register('wearer','pursuitHaste');
register('flight','projLinkTether projLinkSpan projPierceBurst projRangeMult crosswindLaser crosswindSpan');
register('cast','autoLungeIcd terminalPhaseShock');
register('field','slowWeatherBurst');
register('hit','viseHoldCrush livingMissileRing exterminatorSplash');
register('target','crushingHoldBleed');
register('target','dipolarOnHit');
register('target','provocationShieldMore looseThreadDps envenomedBankDps offBalanceWeightSap stunTargetIcd hallowedFlameDps hallowedConsumeBurst tormentBackload hemorrhageOnBleed sunbakedPaneDamage aureateWritDamage staticRodDamage finalBloomChance finalBloomFlat pallidSwoonDps grimSentenceDmg hedonismMutualMore witchfireVsCursedMore chargedSpanRamp countermelodyMore hastenedUnwindSpeed');
register('timing','envenomedCooldown domeDeflectIcd borrowedHasteShave keenStudyCd');
register('field','emberFanDamage crystalCisternDmg thoughtburnDmg pulsingRampartFlat violentGenesisFlat shatterriteFlat resonantBellowDmg ironTranceHp');
register('mod','hotStreakCritMulti');
register('companion','summonImpactFlat minionFocusTaunted minionCohortEqualize minionRecoupPct companionReviveRegenPct longCommunionDrainScale wildResilienceSiphon');
register('resource','recklessRavenousRate');
register('sequence','heldNoteDmg resoundingCodaScale lingeringMomentScale');
register('buff','exertingBellowMore feralMomentumHeal');
register('field','ultOverture');
register('sequence','ultCurtainCall ultEchoReplay');
register('recovery','ultSanctuary auraSecondaryRecovery overhealCapPct healChainRetention');
register('resource','overpressureSelfDmg');
register('timing','quickDrawShave reserveCdrBonus');
register('mod','quickDrawMore clamorSwapDr clamorSwapMore');
register('flight','projRicochetCount');
register('gain','bloodletterBleedPerFury bloodletterFuryOnBleedHit');
register('target','ringingGaugeDmg');
register('field','vaporizePuddleChance gutterglowHitChance gutterglowBurnDps remnantConduitDmg remnantHitDropBonus bulwarkPulseDmg bulwarkPulseArmorPct rageRemnantNovaDmg rageRemnantLifeScale waxyShellArmor waxyShellShrapnel');
register('buff','mineralTuningConvert');
export function visualRoleForStat(stat:string):SupportRole|undefined {
  if (Object.hasOwn(STAT_ROLES,stat)) return STAT_ROLES[stat];
  if (/^(added(Min_|Max_|[A-Z])|convert_|extraAs_|gainAs_|damageVs_|costDamage_)/.test(stat)) return 'mod';
  if (stat.startsWith('dotLeech_')) return 'recovery';
  if (/^(apply_|applyWet_)/.test(stat)) return 'target';
  if (/^(minion|summon|sympathy_|throng|mirage)/.test(stat)) return 'companion';
  if (stat.startsWith('channel')) return 'channel';
  if (stat.startsWith('proj')) return 'flight';
  if (/^(orbOn|orbShed|remnant)/.test(stat)) return 'field';
  if (stat.startsWith('pour')) return 'resource';
}
