// Specific schools compose shared modifiers; no runtime code reads passive ids.
import {mod as m, gaugeGateMod as gate, type Modifier, type SkillTag} from '../engine/stats';
import {registerVictimDistanceBand} from '../engine/victim';
import {registerProc, type ProcDef} from './procs';
import type {PassiveChoiceOption} from './passiveChoices';
import type {PassiveDiscipline} from './passiveWeave';
import './minionFamilies';
export const SPECIALIZATION_BANDS = [
  {id:'closeRing', label:'against enemies less than 120 units away', min:0, max:120},
  {id:'middleRing', label:'against enemies 120 to less than 300 units away', min:120, max:300},
  {id:'farRing', label:'against enemies at least 300 units away', min:300, max:Infinity},
];
for (const b of SPECIALIZATION_BANDS) registerVictimDistanceBand(b.id,b.label,b.min,b.max);
export type SpecializationPower = PassiveChoiceOption & {keystone?:true};
export interface Specialization extends PassiveDiscipline {powers:SpecializationPower[]}
const p=(id:string,name:string,description:string,...mods:Modifier[]):SpecializationPower=>({id,name,description,mods});
const k=(id:string,name:string,description:string,...mods:Modifier[]):SpecializationPower=>({...p(id,name,description,...mods),keystone:true});
export const SPECIALIZATION_PROCS:ProcDef[]=[];
function prepare(id:string,name:string,from:SkillTag,to:SkillTag,description:string,mods:Modifier[]):SpecializationPower {
  const proc:ProcDef={id:'spec_'+id,name,color:'#cbb3ed',trigger:'cast',tags:[from],icd:2,
    effect:{type:'buff',buff:{type:'buff',id:'spec_'+id,duration:5,consumeOn:{on:'hit',tags:[to]},mods}}};
  registerProc(proc);SPECIALIZATION_PROCS.push(proc);
  return p(id,name,description,m('proc_'+proc.id,'flat',1));
}
export const PASSIVE_SPECIALIZATIONS:Specialization[]=[];
const add=(id:string,name:string,homes:[string,string],training:Specialization['training'],powers:SpecializationPower[])=>PASSIVE_SPECIALIZATIONS.push({id,name,homes,training,powers});
for(const [element,opposite,title,ailment] of [
  ['fire','cold','Ember','burn'],['cold','lightning','Rime','chill'],['lightning','fire','Storm','shock'],
] as const){
  const capElem = element[0].toUpperCase() + element.slice(1);
  add(element,title+' Studies',['int','wil'],[
    p('entry',title+' Practice',`8% increased ${element} damage.`,m('damage','increased',.08,[element])),
    p('a',title+' Memory',`6% increased ${element} ailment magnitude.`,m('statusMagnitude','increased',.06,[element])),
    p('b',title+' Shelter',`+5% ${element} resistance.`,m(element+'Res','flat',.05)),
  ],[
    p('pressure',title+' Pressure',`+5% ${element} penetration; +8% chance to inflict ${ailment}.`,m(element+'Pen','flat',.05),m('apply_'+ailment,'flat',.08)),
    prepare(element+'_relay',title+' Relay',element,opposite,`Using a ${capElem.toLowerCase()} art empowers your next ${opposite} hit within 5 seconds to deal 22% more damage.`,[m('damage','more',.22,[opposite])]),
    k('devotion',title+' Devotion',`25% more ${element} damage; 15% less ${opposite} damage. +1% maximum ${element} resistance.`,m('damage','more',.25,[element]),m('damage','more',-.15,[opposite]),m(element+'ResMax','flat',.01)),
  ]);
}
add('melee','Inside the Guard',['str','fin'],[
  p('entry','Close Practice','8% increased melee damage.',m('damage','increased',.08,['melee'])),
  p('a','Measured Edge','6% increased melee range.',m('meleeReach','increased',.06)),
  p('b','Braced Impact','6% increased melee poise damage.',m('poiseDamage','increased',.06,['melee'])),
],[
  p('crowding','Crowding Blows','Melee hits against enemies within 120 range gain +4 life on hit and 15% increased poise damage.',m('lifeOnHit','flat',4,['melee','vs:closeRing']),m('poiseDamage','increased',.15,['melee','vs:closeRing'])),
  prepare('blade_to_spell','Blade to Incantation','melee','spell','Using a melee art grants your next spell hit within 5 seconds +18% critical strike chance.',[m('critChance','flat',.18,['spell'])]),
  k('short_blade','The Short Blade','20% less melee range; 25% more melee damage against enemies within 120 range.',m('meleeReach','more',-.20),m('damage','more',.25,['melee','vs:closeRing'])),
]);
add('spell','Woven Incantations',['wis','int'],[
  p('entry','Spell Practice','8% increased spell damage.',m('damage','increased',.08,['spell'])),
  p('a','Careful Words','Spell arts cost 4% less mana.',m('manaCost','more',-.04,['spell'])),
  p('b','Spoken Rhythm','3% increased spell cast speed.',m('castSpeed','increased',.03,['spell'])),
],[
  prepare('spell_to_blade','Incantation to Blade','spell','melee','Casting a spell empowers your next melee hit within 5 seconds to deal 22% more damage.',[m('damage','more',.22,['melee'])]),
  p('reserve','Unspent Vocabulary','While not on low mana: +10% spell critical chance. +15 maximum mana.',{stat:'critChance',kind:'flat',value:.10,tags:['spell'],unless:'lowMana'},m('mana','flat',15)),
  p('syntax','Long Syntax','Duration spells have 18% increased effect duration and cost 8% less mana; spending cumulative mana on spells erupts a 40%-potency Arcane Fountain Mana Geyser.',m('effectDuration','increased',.18,['spell','duration']),m('manaCost','more',-.08,['spell','duration']),m('manaSurgeCascade','flat',.40)),
]);
add('ranged','The Drawn Horizon',['dex','prw'],[
  p('entry','Ranged Practice','8% increased projectile attack damage.',m('damage','increased',.08,['attack','projectile'])),
  p('a','Quick Flight','6% increased projectile speed.',m('projectileSpeed','increased',.06)),
  p('b','True Aim','+25 accuracy.',m('accuracy','flat',25)),
],[
  p('interval','The Hunting Interval','Projectile attacks against enemies between 120 and 300 range gain +12% critical chance.',m('critChance','flat',.12,['attack','projectile','vs:middleRing'])),
  p('distant','Distant Volley','Projectile attacks against enemies at 300 range or farther deal 18% increased damage and gain +10% armor penetration.',m('damage','increased',.18,['attack','projectile','vs:farRing']),m('armorPen','flat',.10,['attack','projectile','vs:farRing'])),
  k('heavy_shaft','Heavy Shafts','Projectiles travel 25% slower; projectile attacks deal 25% more damage and pierce 1 additional target.',m('projectileSpeed','more',-.25),m('damage','more',.25,['projectile','attack']),m('pierceCount','flat',1,['projectile','attack'])),
]);
for(const [mode,title] of [['instant','The Quick Word'],['timed','The Deliberate Word'],['channel','The Unbroken Word']] as const){
  const tag:SkillTag=`cast:${mode}`;
  const modeCap = mode[0].toUpperCase() + mode.slice(1);
  add(mode,title,['wis','prw'],[
    p('entry',title+' Practice',`8% increased damage with ${mode} arts.`,m('damage','increased',.08,[tag])),
    p('a',title+' Economy',`${modeCap} arts cost 4% less mana.`,m('manaCost','more',-.04,[tag])),
    p('b',title+' Span',`6% increased effect duration with ${mode} arts.`,m('effectDuration','increased',.06,[tag])),
  ],mode==='channel'?[
    p('ramp','Growing Current','Channeled arts gain 8% more damage for each second channeled, up to +150%.',m('channelRamp','flat',.08)),
    p('barbs','Channeling Resolve','While channeling, take 8% less damage; +14 maximum poise.',m('damageTaken','more',-.08,undefined,'channeling'),m('poise','flat',14)),
    k('narrow_current','Narrow Current','25% less area radius for channeled arts; 25% more channeled art damage.',m('aoeRadius','more',-.25,[tag]),m('damage','more',.25,[tag])),
  ]:mode==='timed'?[
    prepare('deliberate_release','Deliberate Release',tag,'cast:instant','Using a cast-time art empowers your next instant art hit within 5 seconds to deal 25% more damage.',[m('damage','more',.25,['cast:instant'])]),
    p('still_recital','Still Recital','After standing still for 2 seconds, cast-time arts gain +12% critical chance.',gate('critChance','flat',.12,'still',2,[tag])),
    k('long_recital','Long Recital','Cast-time spells cast 20% slower and deal 30% more damage.',m('castSpeed','more',-.20,[tag,'spell']),m('damage','more',.30,[tag,'spell'])),
  ]:[
    prepare('quick_preparation','Quick Preparation',tag,'cast:timed','Using an instant art grants your next cast-time art hit within 5 seconds +20% critical multiplier.',[m('critMulti','flat',.20,['cast:timed'])]),
    p('quick_recovery','Quick Recovery','Instant arts recover cooldowns 15% faster and cost 8% less mana; whenever one of your temporary buffs expires, snap a 35%-potency Chrono-Rewind wave that shaves active cooldowns.',m('cooldownRecovery','increased',.15,[tag]),m('manaCost','more',-.08,[tag]),m('unwoundSnapback','flat',.35)),
    p('quick_shelter','Brief Shelter','Instant healing and absorb effects are 18% stronger.',m('healPower','increased',.18,[tag]),m('absorbPower','increased',.18,[tag])),
  ]);
}
// Bespoke Minion, Companion, Construct, Saboteur, and Wire Specializations.
// Golems are converged into a single dynamic 'minion:golem' school whose active
// Golems invoke form-specific primordial boons; the freed school slots give
// distinct passive-only identities to Undead Vanguards, Tamed Beasts, Totems,
// Traps & Mines, and Razor/Arc Wire Lattices without duplicating supports or trees.
add('swarm','Chitinous Tide',['cha','prw'],[
  p('entry','Mandible Fury','Swarm minions gain 9% increased damage.',m('minionDamage','increased',.09,['minion:swarm'])),
  p('a','Hardened Carapace','Swarm minions gain 10% increased maximum life.',m('minionLife','increased',.10,['minion:swarm'])),
  p('b','Darting Cloud','Swarm minions gain 8% increased movement speed and 4% increased action speed.',m('minionMoveSpeed','increased',.08,['minion:swarm']),m('minionHaste','increased',.04,['minion:swarm'])),
],[
  p('wingbeat','Devouring Cloud','Swarm minions gain 20% increased movement speed and 10% increased damage. Swarm hits apply Swarm Harass for 3s (up to 8 stacks): enemies take 1.5% increased damage and deal 1% less hit damage per stack.',m('swarmHarassPower','flat',.015),m('minionMoveSpeed','increased',.20,['minion:swarm']),m('minionDamage','increased',.10,['minion:swarm'])),
  p('cohort','Brood Overflow','+3 maximum swarm minions. Every 5th hit landed by your swarm minions triggers a Volatile Mite Pop (0.8s cooldown), dealing physical and chaos splash damage in a 65-unit radius.',m('minionMaxCount','flat',3,['minion:swarm']),m('swarmFifthPop','flat',1)),
  p('formation','Symbiotic Cloud','Swarm minions gain 15% increased life and 10% increased action speed, but move 10% slower. Each living swarm minion within 240 range grants you 3% increased evasion and 1% increased movement speed (up to 8 minions).',m('minionLife','increased',.15,['minion:swarm']),m('minionHaste','increased',.10,['minion:swarm']),m('minionMoveSpeed','more',-.10,['minion:swarm']),m('swarmSymbiosis','flat',.03)),
]);
add('skeleton','Ossuary Legion',['wis','for'],[
  p('entry','Ossuary Force','Skeleton minions gain 9% increased damage.',m('minionDamage','increased',.09,['minion:skeleton'])),
  p('a','Knit Marrow','Skeleton minions gain 8% increased life and regenerate 0.35% maximum life per second.',m('minionLife','increased',.08,['minion:skeleton']),m('minionRegenPct','flat',.0035,['minion:skeleton'])),
  p('b','Marching Cadence','Skeleton minions gain 6% increased action speed and 5% increased movement speed.',m('minionHaste','increased',.06,['minion:skeleton']),m('minionMoveSpeed','increased',.05,['minion:skeleton'])),
],[
  p('marrow','Splinter-Knit Marrow','Skeleton minions regenerate 1.2% maximum life per second and gain 20% increased life. Whenever a skeleton minion dies or is replaced, surviving skeletons within 220 range heal 15% of maximum life and gain 18% increased action speed for 4s.',m('minionRegenPct','flat',.012,['minion:skeleton']),m('minionLife','increased',.20,['minion:skeleton']),m('skelSplinterRally','flat',.15)),
  p('cohort','Ossuary Cohort','+1 maximum skeleton minion. While you command at least 4 skeleton minions, your skeletons gain +15% critical strike chance and deal 12% more damage against rare and boss enemies.',m('minionMaxCount','flat',1,['minion:skeleton']),m('skelLegionElite','flat',.12)),
  p('formation','Ribcage Screen','Skeleton minions gain 15% increased life and 10% increased action speed, but move 10% slower. Enemy projectiles passing within 38 range of your skeletons have a 30% chance to snag on their ribcages, striking that skeleton for 35% reduced damage instead of flying past.',m('minionLife','increased',.15,['minion:skeleton']),m('minionHaste','increased',.10,['minion:skeleton']),m('minionMoveSpeed','more',-.10,['minion:skeleton']),m('skelRibSnag','flat',.30)),
]);
add('archer','Bone Fletcher',['dex','cha'],[
  p('entry','Sharpened Splinters','Skeleton archers gain 9% increased damage.',m('minionDamage','increased',.09,['body:skeleton_archer'])),
  p('a','Taut Sinew','Skeleton archers gain 6% increased action speed and 5% increased life.',m('minionHaste','increased',.06,['body:skeleton_archer']),m('minionLife','increased',.05,['body:skeleton_archer'])),
  p('b','Skirmish Step','Skeleton archers gain 7% increased movement speed.',m('minionMoveSpeed','increased',.07,['body:skeleton_archer'])),
],[
  p('quiver','Calcified Barbs','Skeleton archers act 15% faster. Their projectile hits have a 30% chance to lodge a Calcified Barb (up to 5 stacks, 5s); when you or a melee minion hit a barbed enemy, all barbs rip free for 35% of the archer\'s hit damage per barb as physical damage and restore 3 poise per barb to you.',m('skelArcherBarb','flat',.30),m('minionHaste','increased',.15,['body:skeleton_archer'])),
  p('veteran','Spotter\'s Volley','Skeleton archers gain 16% increased damage. Whenever you critically strike or hit a rare or boss enemy (2.5s cooldown), up to 3 living skeleton archers immediately snap-loose a free Coordinate Shot at that enemy for 60% physical projectile damage.',m('skelArcherSpotter','flat',.60),m('minionDamage','increased',.16,['body:skeleton_archer'])),
  p('formation','Entrenched Volley','Skeleton archers gain 15% increased life and 10% increased action speed, but move 10% slower. Skeleton archers that have stood still for at least 0.8 seconds deal 22% more damage.',m('minionLife','increased',.15,['body:skeleton_archer']),m('minionHaste','increased',.10,['body:skeleton_archer']),m('minionMoveSpeed','more',-.10,['body:skeleton_archer']),m('skelArcherEntrench','flat',.22)),
]);
add('mage','Cabal of Ash',['int','wis'],[
  p('entry','Grave Incantation','Skeletal mages gain 9% increased damage.',m('minionDamage','increased',.09,['minion:skeletal_mage'])),
  p('a','Woven Shroud','Skeletal mages gain 8% increased life; +5 maximum mana.',m('minionLife','increased',.08,['minion:skeletal_mage']),m('mana','flat',5)),
  p('b','Cabal Tempo','Skeletal mages gain 6% increased action speed.',m('minionHaste','increased',.06,['minion:skeletal_mage'])),
],[
  p('academy','Arcane Wake','Skeletal mages act 15% faster and gain 10% increased life. Their spell hits have a 24% chance (1.6s cooldown per mage) to erupt a 75-radius Arcane Wake for 45% of the hit\'s damage in its dominant element and restore 1.5% of your maximum mana.',m('skelMageWake','flat',.24),m('minionHaste','increased',.15,['minion:skeletal_mage']),m('minionLife','increased',.10,['minion:skeletal_mage'])),
  p('cohort','Conclave Chair','+1 maximum skeletal mage minion. While at least 2 skeletal mages live, both you and your skeletal mages gain +8% elemental and chaos penetration.',m('minionMaxCount','flat',1,['minion:skeletal_mage']),m('skelMageCabalPen','flat',.08)),
  p('formation','Lectern Ward','Skeletal mages gain 15% increased life and 10% increased action speed, but move 10% slower. Newly summoned skeletal mages arrive with ward equal to 35% of their maximum life, and casting a spell refreshes 10% ward on living skeletal mages (2s cooldown).',m('minionLife','increased',.15,['minion:skeletal_mage']),m('minionHaste','increased',.10,['minion:skeletal_mage']),m('minionMoveSpeed','more',-.10,['minion:skeletal_mage']),m('skelMageWard','flat',.35)),
]);
add('golem','Primordial Masonry',['cha','str'],[
  p('entry','Hewn Force','Golem minions gain 10% increased damage.',m('minionDamage','increased',.10,['minion:golem'])),
  p('a','Quarry Heart','Golem minions gain 10% increased life and regenerate 0.4% maximum life per second.',m('minionLife','increased',.10,['minion:golem']),m('minionRegenPct','flat',.004,['minion:golem'])),
  p('b','Swift Reassembly','Golem minions reform 10% faster after death and gain 5% increased action speed.',m('minionRespawnTime','increased',-.10,['minion:golem']),m('minionHaste','increased',.05,['minion:golem'])),
],[
  p('renewal','Primordial Invocation','Your active Golems invoke an additional primordial feature based on their type — Stone: grants you 16% more armor and +45 (+5/lvl) armor; Bone: grants nearby physical minions +5 (+0.9/lvl) flat physical hit damage; Fire: emits a 180-radius Scorching Aura (-7% enemy fire resistance); Ice: grants you +6% critical strike chance and 18% increased accuracy; Blood: heals you for 5% of its hit damage and grants +1.4% life regenerated/s. Golem minions regenerate 1.5% maximum life per second.',m('golemPrimordialBond','flat',1),m('minionRegenPct','flat',.015,['minion:golem'])),
  p('cohort','Harmonic Concordat','+1 maximum golem minion. For each distinct type of active Golem under your command, your Golem minions deal 12% more damage and your Primordial Invocation effects are 30% stronger.',m('minionMaxCount','flat',1,['minion:golem']),m('golemConcordatScale','flat',.30)),
  p('formation','Load-Bearing Covenant','15% of hit damage dealt to you is redirected to your highest-life active Golem within 320 range before mitigation. Golem minions gain 18% increased maximum life and reform 25% faster after death.',m('golemAegisRedirect','flat',.15),m('minionLife','increased',.18,['minion:golem']),m('minionRespawnTime','increased',-.25,['minion:golem'])),
]);
add('totem','Ancestral Pillars',['for','str'],[
  p('entry','Carved Timber','8% increased totem damage.',m('damage','increased',.08,['totem'])),
  p('a','Deep Footings','Totems gain 12% increased maximum life; +5 maximum poise.',m('minionLife','increased',.12,['totem']),m('poise','flat',5)),
  p('b','Quick Raising','Totems place 8% faster; 4% increased construct attack and cast speed.',m('totemPlaceTime','more',-.08),m('constructCastRate','increased',.04)),
],[
  p('crossfire','Triangulated Crossfire','When an enemy is struck by a totem or sentry within 2.5 seconds of being struck by you or another totem or sentry (1s cooldown per enemy), the crossfire snaps a Convergent Jolt dealing +24% bonus hit damage and +10% increased damage taken for 3s. 8% increased construct attack and cast speed.',m('totemCrossfire','flat',.24),m('constructCastRate','increased',.08)),
  p('bastion','Warden\'s Consecration','Active totems, sentries, and pylons project a 165-radius Grounded Ward: while standing near any of your totems, you gain +8% block chance, regenerate 1.0% maximum life per second, and take 10% less area damage. Totems gain 20% increased life.',m('totemBastionZone','flat',1),m('minionLife','increased',.20,['totem'])),
  p('vigil','Sentinel\'s Vigil','Whenever you block a hit or take at least 12% of your maximum life from a single hit (2.5s cooldown), all active totems and sentries in range immediately fire an off-cooldown Retaliatory Salvo at the attacker with 20% more damage. Totems place 15% faster.',m('totemRetaliate','flat',1.20),m('totemPlaceTime','more',-.15)),
]);
add('vanguard','Barrow Vanguard',['wil','for'],[
  p('entry','Heavy Femurs','Skeleton minions gain 8% increased damage and take 3% less damage.',m('minionDamage','increased',.08,['minion:skeleton']),m('minionDamageTaken','more',-.03,['minion:skeleton'])),
  p('a','Plated Sternum','Skeleton minions gain 10% increased maximum life.',m('minionLife','increased',.10,['minion:skeleton'])),
  p('b','Relentless Advance','Skeleton minions gain 7% increased movement speed and 4% increased action speed.',m('minionMoveSpeed','increased',.07,['minion:skeleton']),m('minionHaste','increased',.04,['minion:skeleton'])),
],[
  p('riposte','Bone-Spur Flurry','Melee hits from your skeletons and undead minions have a 22% chance (1.2s cooldown per minion) to trigger an instant Bone-Spur Riposte for 60% physical damage and sunder 8% of the enemy\'s armor for 4s. Skeleton minions act 8% faster.',m('skelMeleeRiposte','flat',.22),m('minionHaste','increased',.08,['minion:skeleton'])),
  p('surround','Crushing Surround','When 2 or more of your melee minions hit the same enemy within 1.5 seconds (2s cooldown per enemy), they trigger Crushing Surround, dealing bonus physical damage equal to 6% of the striker\'s maximum life (+8 per level) and breaking 25% of maximum poise. Skeleton minions gain 14% increased life.',m('skelSurroundCrush','flat',.06),m('minionLife','increased',.14,['minion:skeleton'])),
  p('formation','Locked Shieldwall','While at least 2 skeleton minions stand within 180 range of you, you gain +10% block chance and +80 (+8/lvl) armor. Skeleton minions gain 15% increased life and 8% increased action speed, but move 10% slower.',m('skelPalisadeBlock','flat',.10),m('minionLife','increased',.15,['minion:skeleton']),m('minionHaste','increased',.08,['minion:skeleton']),m('minionMoveSpeed','more',-.10,['minion:skeleton'])),
]);
add('beast','The Bonded Fang',['int','str'],[
  p('entry','Feral Kinship','Bonded companions deal 9% increased damage; +4% bond-share efficiency.',m('minionDamage','increased',.09,['companion']),m('bondShare','flat',.04)),
  p('a','Thick Pelt','Bonded companions gain 10% increased maximum life and regenerate 0.5% maximum life per second.',m('minionLife','increased',.10,['companion']),m('minionRegenPct','flat',.005,['companion'])),
  p('b','Stalking Pace','Bonded companions gain 6% increased action speed and 6% increased movement speed.',m('minionHaste','increased',.06,['companion']),m('minionMoveSpeed','increased',.06,['companion'])),
],[
  p('scent','Apex Quarry Scent','Every 4 seconds, your active tamed beast scents the highest-life enemy within 320 range for 4s: marked prey takes 14% increased damage and loses 20% evasion, and hitting marked prey grants you 10% increased movement speed for 2s. Bonded companions deal 12% increased damage.',m('beastQuarryMark','flat',.14),m('minionDamage','increased',.12,['companion'])),
  p('intervene','Loyal Intervention','When you drop below 50% life while a healthy tamed beast is within 360 range (8s cooldown), it rushes to your side, grants you ward equal to 22% of the beast\'s maximum life, and taunts nearby enemies for 3s. Downed companions recover 25% faster.',m('beastIntervention','flat',.22),m('beastReviveSpeed','flat',.25)),
  p('conduct','Pack Conduct','Your active tamed beast empowers both itself and you based on your Companion Stance — Aggressive: beasts gain +18% critical chance and you gain 8% increased attack and cast speed; Defensive: beasts take 18% less damage and you gain 15% increased armor and +1.0% life regenerated/s; Passive: beasts regenerate 4% life/s and you gain 12% increased movement speed and 15% increased evasion. Bonded companions gain 12% increased life.',m('beastStanceMastery','flat',1),m('minionLife','increased',.12,['companion'])),
]);
add('saboteur','Clockwork Ordnance',['wis','fin'],[
  p('entry','Measured Powder','8% increased trap and mine damage.',m('damage','increased',.08,['trap']),m('damage','increased',.08,['mine'])),
  p('a','Shrapnel Casing','6% increased trap and mine area radius and +4% critical strike chance with traps and mines.',m('aoeRadius','increased',.06,['trap']),m('aoeRadius','increased',.06,['mine']),m('critChance','flat',.04,['trap']),m('critChance','flat',.04,['mine'])),
  p('b','Quick Rigging','8% increased trap and mine cooldown recovery and 4% increased cast speed.',m('cooldownRecovery','increased',.08,['trap']),m('cooldownRecovery','increased',.08,['mine']),m('castSpeed','increased',.04,['trap']),m('castSpeed','increased',.04,['mine'])),
],[
  p('chain','Sequential Blast-Wave','Each mine or trap detonation grants Blast Escalation for 2 seconds (up to 6 stacks): subsequent trap and mine detonations deal 9% more damage, gain 6% increased area radius, and penetrate 3% armor and elemental resistance per prior stack in the sequence.',m('mineChainEscalate','flat',.09)),
  p('shrapnel','Caltrop Shrapnel','Traps arm 40% faster. Triggered traps leave behind a 105-radius Jagged Caltrop zone for 3.5 seconds that slows enemies by 25% and deals level-scaled physical shrapnel damage per second.',m('trapShrapnelField','flat',1),m('trapArmSpeed','flat',.40)),
  p('primer','Sympathetic Primer','Landing a direct hit with your own attack or spell within 145 range of an armed trap or undetonated mine sparks a Sympathetic Micro-Blast (1.5s cooldown per device) around that device for 45% of its payload damage without consuming the trap or mine, and restores 3% maximum mana. 12% increased trap and mine damage.',m('deviceSympathyPulse','flat',.45),m('damage','increased',.12,['mine']),m('damage','increased',.12,['trap'])),
]);
add('wire','Razor & Conduit Lattice',['wil','cha'],[
  p('entry','Drawn Filament','10% increased tether damage and 6% increased construct damage.',m('tetherDamage','increased',.10),m('damage','increased',.06,['construct'])),
  p('a','Broad Span','10% increased tether width and 6% increased construct effect duration.',m('tetherWidth','increased',.10),m('effectDuration','increased',.06,['construct'])),
  p('b','Insulated Spool','Construct arts cost 5% less mana; +6 maximum energy shield.',m('manaCost','more',-.05,['construct']),m('energyShield','flat',6)),
],[
  p('lattice','Live Wire Lattice','Deploying any construct automatically strings live Razor-Arc Wires to up to 2 other friendly constructs within 320 range without requiring a wire support gem, dealing physical and lightning tether damage per second. 18% increased tether damage.',m('constructAutoWire','flat',1),m('tetherDamage','increased',.18)),
  p('tension','High-Tension Span','Your tethers and wires deal up to 45% more damage based on how tautly they are stretched between their anchors (reaching full bonus at 280+ span length), and gain 25% increased tether width.',m('wireTensionPower','flat',.45),m('tetherWidth','increased',.25)),
  p('whipsnap','Clothesline Whip-Snap','Enemies damaged by your tethers or wires are Snagged for 2s (25% reduced movement speed and 12% increased damage taken from constructs). When a tethered construct detonates, expires, or dies, its attached wires whip-snap along their span for instant physical and lightning slash damage.',m('wireClothesline','flat',1),m('wireSnapBurst','flat',1)),
]);
for(const [id,title,scope] of [['close','Inner Circle','vs:closeRing'],['middle','Measured Orbit','vs:middleRing'],['far','Outer Horizon','vs:farRing']] as const){
  const range=id==='close'?'within 120 range':id==='middle'?'between 120 and 300 range':'at 300 range or farther';
  add(id,title,['fin','int'],[
    p('entry',title+' Practice',`8% increased damage against enemies ${range}.`,m('damage','increased',.08,[scope])),
    p('a',title+' Reach','5% increased area radius.',m('aoeRadius','increased',.05)),
    p('b',title+' Precision',`+5% critical strike chance against enemies ${range}.`,m('critChance','flat',.05,[scope])),
  ],[
    p('pressure',title+' Pressure',`Against enemies ${range}: 10% increased damage and +18% critical multiplier.`,m('damage','increased',.10,[scope]),m('critMulti','flat',.18,[scope])),
    p('breadth',title+' Breadth',`12% increased area radius; 12% increased area damage against enemies ${range}.`,m('aoeRadius','increased',.12),m('damage','increased',.12,['aoe',scope])),
    k('focus',title+' Focus',`20% less area radius; 25% more area damage against enemies ${range}.`,m('aoeRadius','more',-.20),m('damage','more',.25,['aoe',scope])),
  ]);
}
add('bulwark','The Recovering Wall',['for','str'],[
  p('entry','Layered Plates','8% increased armor.',m('armor','increased',.08)),
  p('a','Steady Breath','+6 maximum poise.',m('poise','flat',6)),
  p('b','Repair the Wall','+0.2% maximum life regenerated per second.',m('lifeRegenPct','flat',.002)),
],[
  p('broken','Bend Before Breaking','While poise is broken: take 15% less damage and recover poise 25% faster.',m('damageTaken','more',-.15,undefined,'poiseBroken'),m('poiseRegenPct','increased',.25,undefined,'poiseBroken')),
  p('standing','Standing Promise','While poised: +4% block chance. +8 maximum poise.',m('blockChance','flat',.04,undefined,'poised'),m('poise','flat',8)),
  p('mending','Mending Interval','After standing still for 2 seconds: +0.8% maximum life regenerated per second and 12% increased armor.',gate('lifeRegenPct','flat',.008,'still',2),gate('armor','increased',.12,'still',2)),
]);
add('veil','Between Wounds',['wil','wis'],[
  p('entry','Thin Veil','8% increased energy shield.',m('energyShield','increased',.08)),
  p('a','Gathered Shelter','6% increased ward gained.',m('wardGain','increased',.06)),
  p('b','Quiet Reserve','+8 maximum mana.',m('mana','flat',8)),
],[
  p('whole','The Whole Veil','At full energy shield: take 10% less damage and gain 12% increased cast speed. 12% increased energy shield.',m('damageTaken','more',-.10,undefined,'fullEs'),m('castSpeed','increased',.12,undefined,'fullEs'),m('energyShield','increased',.12)),
  p('thread','A Remaining Thread','At low energy shield: 20% increased ward gained and 15% increased healing received.',m('wardGain','increased',.20,undefined,'lowEs'),m('healTaken','increased',.15,undefined,'lowEs')),
  k('fragile','Fragile Continuity','35% increased ward gained; 20% less maximum life. Ward decays 15% slower.',m('wardGain','increased',.35),m('life','more',-.20),m('wardDecay','more',-.15)),
]);
add('rhythm','Alternating Footwork',['prw','dex'],[
  p('entry','Fluid Step','6% increased damage if you have used a movement art recently.',m('damage','increased',.06,undefined,'recentlyMoved')),
  p('a','Quick Step','5% increased attack speed and 3% increased movement speed.',m('attackSpeed','increased',.05),m('moveSpeed','increased',.03)),
  p('b','Long Beat','4% increased effect duration.',m('effectDuration','increased',.04)),
],[
  prepare('advance','Advance and Aim','movement','projectile','Using a movement art grants your next projectile hit within 5 seconds +20% critical multiplier.',[m('critMulti','flat',.20,['projectile'])]),
  prepare('return','Aim and Advance','projectile','movement','Using a projectile art empowers your next movement-art hit within 5 seconds to deal 25% more damage.',[m('damage','more',.25,['movement'])]),
  p('cadence','Two Cadences','Gain 16% increased damage after using three different arts in a row, or 12% increased attack and cast speed after using the same art three times in a row.',m('damage','increased',.16,undefined,'comboVaried'),m('attackSpeed','increased',.12,undefined,'comboRepeated'),m('castSpeed','increased',.12,undefined,'comboRepeated')),
]);
