// ---------------------------------------------------------------------------
// PASSIVE NODE STRUCTURED DETAILS — organized Alt-inspection & Full-detail
// breakdowns for multi-branch, multi-stance, and formula-dense passive nodes.
//
// Resting hover cards stay concise and scannable; holding the inspection key
// (Alt by default) or enabling Full tooltip detail reveals these structured
// key-value rows without losing a single cooldown, radius, cap, or formula.
// Passive tree search indexes both the concise description and every row here.
// ---------------------------------------------------------------------------

export interface PassiveDetailRow {
  readonly label: string;
  readonly value: string;
  readonly topic?: string;
}

export const PASSIVE_NODE_DETAILS: Readonly<Record<string, readonly PassiveDetailRow[]>> = {
  // ---- Converged Golems & Companion Stances (dynamic live rows in panels.ts) ----
  spec_golem_renewal: [
    { label: 'Stone Golem', value: '+16% more Armor and +45 (+5/lvl) Armor to you', topic: 'rule/stoneInvocation' },
    { label: 'Bone Golem', value: '220-radius aura: +5 (+0.9/lvl) Physical hit damage to physical minions', topic: 'rule/boneInvocation' },
    { label: 'Fire Golem', value: '180-radius Scorching Aura: −7% enemy Fire Resistance', topic: 'rule/fireInvocation' },
    { label: 'Ice Golem', value: '+6% Critical Strike Chance and +18% Accuracy to you', topic: 'rule/iceInvocation' },
    { label: 'Blood Golem', value: 'Heals you for 5% of hit damage; +1.4% Life Regenerated/s', topic: 'rule/bloodInvocation' },
  ],
  spec_golem_cohort: [
    { label: 'Exclusivity lifted', value: 'Distinct Golem arts can share your Golem capacity simultaneously' },
    { label: 'Per distinct Golem type', value: '12% more Golem damage · +30% stronger Primordial Invocation', topic: 'rule/primordialInvocation' },
  ],
  spec_beast_conduct: [
    { label: 'Aggressive Stance', value: 'Beast +18% Crit Chance · You +8% Attack & Cast Speed', topic: 'rule/packConduct' },
    { label: 'Defensive Stance', value: 'Beast 18% less Damage Taken · You +15% Armor & +1.0% Life Regen/s', topic: 'rule/packConduct' },
    { label: 'Passive Stance', value: 'Beast +4% Life Regen/s · You +12% Move Speed & +15% Evasion', topic: 'rule/packConduct' },
  ],

  // ---- Pass 24 Shenanigan Wheels ----
  exp_p24_wis_glacial_avalanche: [
    { label: 'Capacity & cost', value: '+2 max Ice Golems · 200% more Mana Reservation (3× total)' },
    { label: 'Avalanche trigger', value: 'More than 3 active Ice Golems on the field simultaneously', topic: 'rule/glacialAvalanche' },
    { label: 'Landslide surge', value: 'Crushes & Chills foes en route; drains 65% of surging Golems’ max Life/s' },
  ],
  exp_p24_wis_glacial_avalanche_tailA: [
    { label: 'Projectile screen', value: 'Intercepts enemy projectiles passing within 42 range' },
    { label: 'Body-block & pulse', value: 'Shoves lesser foes back · 145-radius chilling Hoarfrost Nova every 2s', topic: 'status/chill' },
  ],
  exp_p24_wis_glacial_avalanche_tailB: [
    { label: 'Brittle offense', value: '+25% Critical Chance and +70% Critical Multiplier for Ice Golems' },
    { label: 'Death shatter', value: '160-radius chilling Rime Burst for 22% of Golem max Life as Cold damage' },
    { label: 'Trade-off', value: 'Ice Golems receive +25% enemy Critical Strike Chance' },
  ],
  exp_p24_str_tectonic_meteor: [
    { label: 'Golem frame', value: '50% more Stone Golem maximum Life · 40% slower walk speed' },
    { label: 'Catapult trigger', value: 'Using any movement art (4s cooldown)' },
    { label: 'Tectonic Crater', value: '190-radius slam scaled by Golem Life + your Armor; breaks Poise & Stuns', topic: 'status/stun' },
  ],
  exp_p24_str_tectonic_meteor_tailA: [
    { label: 'Trigger', value: 'Melee or fissure skill within 170 range of Stone Golem (2.5s cooldown)' },
    { label: 'Bowling path', value: 'Bowls Golem 260 units forward, knocking back & crushing foes along its line' },
  ],
  exp_p24_int_critical_meltdown: [
    { label: 'Meltdown trigger', value: '5+ Superheat stacks, or <20% Golem Life while Superheated (6s cooldown)' },
    { label: 'Solar Meltdown', value: '230-radius blast for 35% Golem max Life + spell Fire damage & Burn; −50% reform time', topic: 'status/burn' },
    { label: 'Trade-off', value: '15% less maximum Energy Shield' },
  ],
  exp_p24_int_critical_meltdown_tailA: [
    { label: 'Trigger', value: 'Fire skills cast within 340 range grant Superheat for 6s (up to 6 stacks)' },
    { label: 'Per Superheat stack', value: '+12% size, +18% aura radius, 14% more Fire damage; burns 4% max Life/s' },
  ],
  exp_p24_wil_crimson_pop: [
    { label: 'Reservoir trigger', value: 'Healing on you or Blood Golem fills 45% of its max Life (2.5s cooldown)' },
    { label: 'Crimson Nova', value: '195-radius Physical/Chaos burst + Bleed + 2 Life Orbs (Golem survives)', topic: 'status/bleed' },
    { label: 'Trade-off', value: '+25% Blood Golem Life · 15% less Ward Gained' },
  ],
  exp_p24_wil_crimson_pop_tailA: [
    { label: 'Crimson Wire', value: 'Live tether up to 340 range dealing Physical & Chaos damage; +20% tether width' },
    { label: 'Gorged Blood', value: 'Spending or losing 8% max Life grants +15% Golem damage & +10% size (up to 5)' },
  ],
  exp_p24_for_charnel_siege: [
    { label: 'Capacity & trade-off', value: '+2 maximum Skeletons · 20% less Skeleton maximum Life' },
    { label: 'Ricocheting Skull', value: 'On Skeleton death or expiry (0.5s cooldown), bounces to up to 3 foes for Physical/Chaos damage' },
  ],
  exp_p24_for_charnel_siege_tailA: [
    { label: 'Trigger', value: 'Fissure, warcry, or throw art while commanding ≥3 Skeletons (3s cooldown)' },
    { label: 'Bone Shrapnel Blast', value: 'Hurls lowest-Life Skeleton into a 155-radius blast for 30% max Life + Physical damage' },
  ],
  exp_p24_dex_daisy_chain_tailA: [
    { label: 'Trigger', value: 'Projectile or movement art (1.2s cooldown)' },
    { label: 'Magnetic bowl', value: 'Rolls up to 3 armed Mines 150 units toward aim; +30% detonation more damage for 4s' },
  ],
  exp_p24_cha_resonant_chorus: [
    { label: 'Trigger', value: 'Using a Song or Warcry art (3s cooldown)' },
    { label: 'Totemic Refrain', value: '135-radius Physical/Lightning ring · heals allies 4% Life & Ward · +1.5s Totem duration' },
    { label: 'Trade-off', value: 'Your own Song and Warcry hits deal 15% less direct damage' },
  ],
  exp_p24_cha_resonant_chorus_tailA: [
    { label: 'Cadence', value: 'Every 3s when an active Totem has no enemies in immediate reach' },
    { label: 'Leapfrog hop', value: 'Hops up to 160 units toward foes, landing with a 110-radius slow tremor & ally Ward' },
  ],
  exp_p24_fin_triangulated_cage: [
    { label: 'Requirement', value: '3 or more wired Constructs active simultaneously' },
    { label: 'Arc-Cage Surge', value: '160-radius Lightning/Shock pulse at lattice centroid every 1.2s', topic: 'status/shock' },
    { label: 'Trade-off', value: 'Constructs have 15% less Effect Duration' },
  ],
  exp_p24_prw_feral_tag_team: [
    { label: 'Trigger', value: 'Movement art within 420 range of active Tamed Beast (5s cooldown)' },
    { label: 'Swap & Blitz', value: 'Swaps positions, dual 135-radius Rend Shockwaves, 3.5s of +25% Action Speed & Phasing' },
    { label: 'Trade-off', value: '12% slower movement art cooldown recovery' },
  ],
  exp_p24_prw_feral_tag_team_tailA: [
    { label: 'Cadence', value: 'Every 6s against non-boss enemies at 160–420 range from you' },
    { label: 'Fetch drag', value: 'Drags target 140 units toward you and inflicts Vulnerable for 4s', topic: 'status/vulnerable' },
  ],

  // ---- Pass 25 Overhauled Core Base Keystones & Notables ----
  war_key: [
    { label: 'Ramp & stride', value: '0.8s continuous movement grants slow floor, Poise CC immunity & 20% less damage taken', topic: 'rule/juggernautMomentum' },
    { label: 'Body-check', value: 'Colliding foes take Physical damage scaled by Armor + Poise (1s/target)' },
    { label: 'Trade-off', value: '16% less Attack and Cast Speed while stationary' },
  ],
  sor_key: [
    { label: 'Glass offense', value: '35% more Hit and Ailment damage' },
    { label: 'Shatterglass Shard', value: 'Crits (1.2s cooldown) refract 45% hit damage as Fire/Cold/Lightning to up to 2 foes', topic: 'rule/shatterglassShard' },
    { label: 'Trade-off', value: '25% more Damage Taken · 20% less maximum Poise' },
  ],
  swb_key: [
    { label: 'Veil & trade-off', value: '65% more Evasion and permanent Phasing · 15% less maximum Life' },
    { label: 'Mirage Blink-Step', value: 'Evading (2.5s cooldown) blinks 85 units behind attacker' },
    { label: 'Phantom Afterimage', value: 'Shatters after 0.45s in a chilling 125-radius Cold & Physical burst', topic: 'status/chill' },
  ],
  rng_key: [
    { label: 'Volley & trade-off', value: '+2 Projectiles with projectile arts · 22% less projectile direct hit damage' },
    { label: 'Skyfall Pinning Volley', value: 'Every 4th projectile cast drops a 130-radius Physical rain (35% slow)', topic: 'rule/skyfallVolley' },
  ],
  sum_key: [
    { label: 'Pact & trade-off', value: '+2 maximum Minions · 20% less maximum Life' },
    { label: 'Soul-Bound Martyrs', value: 'Hits ≥15% max Life (2.5s cooldown): up to 2 minions within 280 sacrifice 20% Life to soak', topic: 'rule/soulBoundMartyrs' },
    { label: 'Retaliation', value: '120-radius Chaos Soul-Burst around each sacrificing minion' },
  ],
  cl_cad_final: [
    { label: 'Pace & trade-off', value: '20% more Attack Speed & +12% Move Speed · 12% less base hit damage' },
    { label: 'Mach Slipstream', value: '8th attack hit (1.5s cooldown) erupts 165-radius Sonic Boom (30% max Poise break + knockback)', topic: 'rule/machSlipstream' },
  ],
  cl_chrono_k: [
    { label: 'Clock & trade-off', value: '+30% Cooldown Recovery · 20% shorter Effect Duration' },
    { label: 'Chrono-Rewind', value: 'Natural buff expiry (1.2s cooldown): 135-radius Lightning pulse & −0.6s active cooldowns', topic: 'rule/chronoSnap' },
  ],
  cl_melee_c: [
    { label: 'Cleaving Stance', value: '+20% melee Area Radius · +25% melee Bleed chance (4s)', topic: 'rule/stanceDance' },
    { label: 'Thrusting Stance', value: '+30% melee Crit Multiplier · +12% melee Armor Penetration (4s)', topic: 'rule/stanceDance' },
  ],
  rng_n1: [
    { label: 'Sighting requirement', value: 'Projectile hits at ≥180 range stack Crosshair Lock (up to 3, 4s)', topic: 'rule/crosshairLock' },
    { label: '3rd-shot payoff', value: 'Guaranteed Critical Strike, 30% more damage, and splinters to 1 nearby foe' },
  ],
  cl_pri_pen: [
    { label: 'Trigger', value: 'Fire, Cold, or Lightning hit (1.5s cooldown per enemy)', topic: 'rule/threefoldBreach' },
    { label: 'Inversion Exposure', value: '−10% resistance to the OTHER two elements for 4 seconds' },
  ],
  cl_block_c: [
    { label: 'Trigger', value: 'Blocking an enemy hit (1.6s cooldown)' },
    { label: 'Aegis Shockwave', value: '125-radius slam for 80% of Armor + 150% of Block Value as Physical; breaks 20% max Poise' },
  ],
  cl_spell_c: [
    { label: 'Threshold', value: 'Every 80 cumulative Mana spent on Spells (2s cooldown)' },
    { label: 'Mana Geyser', value: '135-radius Lightning burst · restores 8% max Mana as Ward · +15% Cast Speed for 3s' },
  ],
  cl_lreg_c: [
    { label: 'Condition', value: 'At or above 90% Life (pulses every 2 seconds)' },
    { label: 'Vital Steam', value: '140-radius pulse dealing 250% of your Life Regeneration/s as Physical & Fire damage' },
  ],
  cl_allres_c: [
    { label: 'Trigger', value: 'Taking Fire, Cold, or Lightning hit damage (3s cooldown)', topic: 'rule/adaptiveCarapace' },
    { label: 'Attuned Carapace', value: '+4% maximum resistance & 15% less damage taken of that element for 5s' },
  ],
  node_54: [
    { label: 'Trigger', value: 'Using an art with ≥2.5s base cooldown (3s internal cooldown)' },
    { label: 'Retinue Rally', value: 'Warps stragglers within 360 range; grants +20% Action Speed & 15% max Life as Ward (3.5s)' },
  ],

  // ---- Specialization Clusters (Minion, Beast, Construct & Saboteur) ----
  spec_saboteur_primer: [
    { label: 'Trigger', value: 'Your own direct hit within 145 range of an armed Trap or Mine (1.5s/device)' },
    { label: 'Sympathetic Blast', value: '45% payload damage around device without consuming it · restores 3% max Mana' },
  ],
  spec_saboteur_chain: [
    { label: 'Escalation', value: 'Each Trap or Mine detonation stacks Blast Escalation for 2s (up to 6)' },
    { label: 'Per prior stack', value: '9% more detonation damage, +6% Area Radius, +3% Armor & Elemental Penetration' },
  ],
  spec_vanguard_surround: [
    { label: 'Trigger', value: '2+ melee minions hit the same enemy within 1.5s (2s cooldown per enemy)' },
    { label: 'Crushing Surround', value: '6% of striker max Life (+8/lvl) bonus Physical damage · breaks 25% max Poise' },
  ],
  spec_vanguard_riposte: [
    { label: 'Trigger', value: '22% chance on skeleton/undead melee hit (1.2s cooldown per minion)' },
    { label: 'Bone-Spur Riposte', value: '60% Physical riposte hit and sunders 8% enemy Armor for 4s' },
  ],
  spec_totem_crossfire: [
    { label: 'Trigger', value: 'Totem/sentry hits within 2.5s of you or another totem hitting that foe (1s/enemy)' },
    { label: 'Convergent Jolt', value: '+24% bonus hit damage and +10% increased damage taken for 3s' },
  ],
  spec_totem_vigil: [
    { label: 'Trigger', value: 'Blocking or taking ≥12% max Life from a single hit (2.5s cooldown)' },
    { label: 'Retaliatory Salvo', value: 'Active totems & sentries fire an immediate off-cooldown salvo at +20% more damage' },
  ],
  spec_totem_bastion: [
    { label: 'Zone radius', value: '165 radius around active Totems, Sentries, and Pylons' },
    { label: 'Grounded Ward', value: '+8% Block Chance, +1.0% max Life Regen/s, and 10% less Area Damage taken' },
  ],
  spec_archer_quiver: [
    { label: 'Lodged Barbs', value: '30% chance on skeleton archer hit (up to 5 stacks, 5s)' },
    { label: 'Rip-free payoff', value: 'Your or a melee minion’s hit rips all barbs for 35% archer hit damage & +3 Poise each' },
  ],
  spec_archer_veteran: [
    { label: 'Trigger', value: 'Your Critical Strike or any hit vs a Rare/Boss (2.5s cooldown)' },
    { label: 'Coordinate Shot', value: 'Up to 3 skeleton archers snap-fire free shots for 60% Physical projectile damage' },
  ],
  spec_mage_formation: [
    { label: 'Formation pace', value: '+15% Life & +10% Action Speed · 10% slower movement speed' },
    { label: 'Lectern Ward', value: 'Summoned with 35% max Life as Ward; your Spell casts refresh 10% Ward (2s cooldown)' },
  ],
  spec_mage_academy: [
    { label: 'Trigger', value: '24% chance on skeletal mage spell hit (1.6s cooldown per mage)' },
    { label: 'Arcane Wake', value: '75-radius elemental burst for 45% hit damage · restores 1.5% of your max Mana' },
  ],
  spec_skeleton_formation: [
    { label: 'Formation pace', value: '+15% Life & +10% Action Speed · 10% slower movement speed' },
    { label: 'Ribcage Screen', value: '30% chance within 38 range to intercept enemy projectiles at 35% reduced damage' },
  ],
  spec_skeleton_marrow: [
    { label: 'Trigger', value: 'Whenever a Skeleton minion dies or is replaced (220 range)' },
    { label: 'Marrow rally', value: 'Surviving skeletons heal 15% max Life and gain +18% Action Speed for 4s' },
  ],
  spec_swarm_formation: [
    { label: 'Formation pace', value: '+15% Life & +10% Action Speed · 10% slower movement speed' },
    { label: 'Symbiotic Cloud', value: '+3% Evasion and +1% Move Speed per swarm minion within 240 range (up to 8)' },
  ],
  spec_wire_whipsnap: [
    { label: 'Snagged (2s)', value: '25% reduced enemy Move Speed & +12% Construct damage taken' },
    { label: 'Whip-Snap', value: 'Detonating, expiring, or slain wired constructs slash Physical/Lightning along attached wires' },
  ],
  spec_wire_lattice: [
    { label: 'Auto-tether', value: 'Deploying a Construct links up to 2 friendly Constructs within 320 range' },
    { label: 'Razor-Arc Wire', value: 'Deals continuous Physical and Lightning tether damage without a wire support' },
  ],
  spec_beast_scent: [
    { label: 'Cadence', value: 'Every 4s marks highest-Life foe within 320 range for 4s' },
    { label: 'Quarry mark', value: '+14% damage taken & −20% Evasion on prey; hitting prey grants you +10% Move Speed (2s)' },
  ],
  spec_beast_intervene: [
    { label: 'Trigger', value: 'Dropping below 50% Life with a healthy beast within 360 range (8s cooldown)' },
    { label: 'Intervention', value: 'Rushes to you, grants Ward equal to 22% of beast max Life, and Taunts for 3s' },
  ],

  // ---- Expansion Wheels (Passes 1–23 Verbose Keystones & Notables) ----
  exp_wis_undying_guard_tailA: [
    { label: 'Squad bonus', value: '+6% Armor & 3% less hit damage taken per nearby squadmate (up to 4)' },
    { label: 'Resilience & trade-off', value: '+1 Minion Ply · 15% faster respawn · 10% less Minion damage' },
  ],
  exp_wis_ashen_flock: [
    { label: 'Missing-life fire', value: 'Up to 40% of minion damage gained as extra Fire based on missing Life' },
    { label: 'Trade-off', value: 'Quadratic self-damage over decay · 35% faster minion decay' },
  ],
  exp_for_zeal_oath: [
    { label: 'Covenant mend', value: '50% of Life Regeneration also continuously regenerates Energy Shield' },
    { label: 'Healed recently', value: '+20% Energy Shield Recharge Rate · +1.2% max Life Regenerated/s' },
  ],
  exp_p9_cha_harmony_host_tail: [
    { label: 'Per Harmonic Pitch', value: '+4% Minion damage, +3% Minion speed, +4% Ward gained; 5% minion hit leech to you' },
    { label: 'Trade-off', value: '50% less maximum Minions (half capacity)' },
  ],
  exp_p10_for_chitin_molt_tail: [
    { label: 'Per Chitin stack', value: '+4% more Armor and +1 flat hit reduction (up to 10 stacks)' },
    { label: '10-stack Molt', value: 'Blasts 24 (+5/lvl) + 8% Armor Physical shrapnel & heals 10% max Life' },
    { label: 'Trade-off', value: '25% less Evasion · 12% less Movement Speed' },
  ],
  exp_p11_for_ossuary_aegis_tail: [
    { label: 'Bone-Shield bank', value: 'Blocking or parrying banks up to 5 charges (+8% Block Chance)' },
    { label: 'Attack release', value: '145-radius wave for 16 (+4/lvl) Physical/Chaos per charge with 18% Life Leech' },
    { label: 'Trade-off', value: '20% less Attack damage while holding 0 charges' },
  ],
  exp_p11_wis_effigy_swarm_tail: [
    { label: 'Channel births', value: '+1.45 Volatile Effigy spawn rate (up to 4 active)' },
    { label: 'Effigy blast', value: '20 (+5/lvl) minion-scaled Chaos detonation · +18% minion death-effect power' },
    { label: 'Trade-off', value: 'Your channeled arts deal 30% less direct hit damage' },
  ],
  exp_p12_dex_rime_shatter_tail: [
    { label: 'Vs Chilled foes', value: '2× effective Crit Chance (+100%), +30% Crit Multiplier, +30% Cold splinter hit', topic: 'status/chill' },
    { label: 'Trade-off', value: '35% less base Critical Strike Chance overall' },
  ],
  exp_p12_wil_abyssal_trance_tail: [
    { label: 'Per Trance stack (0–15)', value: '+3.5% more Chaos/Spell damage, +3% Cast Speed, +2% Ailment Magnitude' },
    { label: 'Trade-off', value: 'Accelerating Mana/ES drain until exhausted · 20% less maximum Life' },
  ],
  exp_p14_wil_fatal_pact: [
    { label: 'Self-mirror', value: '25% chance on ailment inflict to mirror a mild copy; 10% more damage per self-ailment' },
    { label: '3+ self-ailments', value: 'Purges into a Chaos nova (4s cooldown) · −10% Chaos Resistance' },
  ],
  exp_p16_str_virtuose_stance: [
    { label: 'Toggle trigger', value: 'Using a movement art (0.5s cooldown)' },
    { label: 'Probing Weakness', value: '+16% Double Damage chance, +12% Penetration, −8% all Resistances' },
    { label: 'Stalwart Resolve', value: '+14% Block Chance, +24% Guard Strength, +18% Poise, −10% Attack/Cast Speed' },
  ],
  exp_p16_dex_blessed_silver: [
    { label: 'Magazine (5 rounds)', value: '+1 round every 2s, or full reload on movement art; Projectile casts spend 1' },
    { label: 'Dual scaling', value: '8% more Projectile damage per loaded round · 8% more Melee damage per spent round' },
    { label: 'Trade-off', value: '10% less Evasion' },
  ],
  exp_p16_int_elem_destabilization: [
    { label: 'Trigger', value: 'Casting at or below 35% Mana (3.5s cooldown)' },
    { label: 'Cataclysm', value: 'Fire/Cold/Lightning blast scaled by max Life + ES (Burn/Chill/Shock) & +18% max Mana' },
    { label: 'Trade-off', value: 'Arts cost 15% more Mana' },
  ],
  exp_p16_wis_undertaker_harvest: [
    { label: 'Bile Globe drops', value: 'Slain foes, dying minions, and every 5th hit vs Rares/Bosses' },
    { label: 'Pickup & Harvest', value: 'Restores 4% Life & 3% Mana · stacks Harvest (0–8, 10s) for 6% more damage/stack' },
    { label: 'Trade-off', value: '15% less Life Regeneration' },
  ],
  exp_p16_cha_beacon_lost: [
    { label: '≥50% ES or Ward', value: '32% more Spell & Song damage, bonus Healing Power & Area' },
    { label: '<50% ES (no Ward)', value: '32% more Attack damage, +25% Attack Speed & +3% ES Leech' },
    { label: 'Trade-off', value: '15% less maximum Life' },
  ],
  exp_p16_fin_waltzing_smoke: [
    { label: 'Trigger', value: 'Movement art (4s cooldown) grants 2.5s Invisibility & +20% Move Speed' },
    { label: 'Ambush break', value: 'Next hit deals 45% more damage with guaranteed Crit, Bleed, and Poison' },
    { label: 'Trade-off', value: '12% less Armor' },
  ],
  exp_p16_prw_pugilist_cadence: [
    { label: '4th-hit cadence', value: 'Every 4th landed hit (0.15s cooldown) deals 25% more damage + finisher:' },
    { label: 'Melee finisher', value: 'Concussive shockwave and Poise crush' },
    { label: 'Projectile finisher', value: 'Splinters shards to up to 3 nearby enemies' },
    { label: 'Spell finisher', value: 'Arcane nova and restores 6% maximum Mana' },
  ],
  exp_p17_for_academic_fieldwork: [
    { label: 'Trophy bank (0–5, 20s)', value: 'Earned on Rare/Boss kill or every 8th hit against one' },
    { label: 'Per Trophy stack', value: '8% more damage vs Elites/Bosses (4% vs normal), +8% Armor, +5% Speed, +3% All Res' },
  ],
  exp_p17_int_residual_energy: [
    { label: 'Spell → Attack', value: 'Imprints dominant element onto next 2 Attacks (+40% extra damage of that type)' },
    { label: 'Attack → Spell', value: 'Imprints +30% extra Physical damage onto next Spell · +12% Mana Cost' },
  ],
  exp_p17_wis_dawn_consecration: [
    { label: 'Trigger', value: 'Real healing or gaining Ward (3.5s cooldown) lays 4s Consecrated Ground' },
    { label: 'Sanctuary', value: 'Scorches foes every 0.8s (+40% more <40% Life); mends & hastens (+14%) allies' },
    { label: 'Trade-off', value: '10% reduced Evasion' },
  ],
  exp_p17_prw_lifes_first_movement: [
    { label: 'Lure of Darkness (0–3)', value: 'Attacks grant +15% Cast Speed & empower Spells (+35% more + 30% Attack scaling)' },
    { label: 'Lure of Light (0–3)', value: 'Spells mirror the bonus onto Attacks · Arts cost 10% more Mana' },
  ],
  exp_p18_str_cryo_cocoon: [
    { label: 'Trigger', value: 'Dropping below 35% Life (25s cooldown)' },
    { label: 'Rime Cocoon (2s)', value: 'Invulnerable & immobile (+6% max Life/s), then 210-radius Cold/Stun shatter' },
    { label: 'Trade-off', value: '8% reduced Movement Speed' },
  ],
  exp_p18_dex_windburn_gale: [
    { label: 'Moving bolt', value: 'Launches homing Fire+Cold Windburn bolt every 0.9s (Burn & Chill)' },
    { label: 'Reload / move art', value: '165-radius chilling knockback whirlpool (2.5s cooldown) · 12% less stationary damage' },
  ],
  exp_p18_for_stone_fissure: [
    { label: 'Trigger', value: 'Dropping below 40% Life (12s cooldown)' },
    { label: 'Shellburst', value: '190-radius Armor shockwave, +30% Endurance, 6s Stone Skin (+45% Armor, +25% End DR)' },
    { label: 'Trade-off', value: '12% less Evasion' },
  ],
  exp_p18_int_tractor_beams: [
    { label: 'Auto-link (0.6s)', value: 'Tethers up to 3 foes within 250 range: Lightning hit, pull, 35% Shock' },
    { label: 'Siphon & trade-off', value: 'Restores 2.5% max Mana & ES per linked foe · −12% Lightning Resistance' },
  ],
  exp_p18_wis_spring_bloom: [
    { label: 'Trigger', value: 'Ultimate, Summon, or ≥3s Cooldown art (5s cooldown), or Rare/Boss kill' },
    { label: '2 Bloom Flowers (8s)', value: '145-radius aura: 14% more damage, +15% Speed, 3% Life & Mana recovery' },
  ],
  exp_p18_wil_plasma_overflow: [
    { label: 'Disintegration (0–5)', value: '25% more hit damage vs foes at ≥4 stacks (0.2s/target)' },
    { label: '6th-stack blast', value: '175-radius Chaos+Lightning blast & −15% Armor/Resistances (4s) · +12% Mana Cost' },
  ],
  exp_p18_cha_healing_roots: [
    { label: 'Stationary ≥2s', value: '160-radius Sanctuary: 4% Life & 3% Mana/ES per sec to allies, +15% healing taken' },
    { label: 'Moving untouched ≥1.5s', value: 'Ramps Soothing Voyage healing & +10% Move Speed · 10% less hit damage' },
  ],
  exp_p18_fin_plane_shift: [
    { label: 'Time dilation (3.5s)', value: 'Invisibility, ≥40% Concealment, or Evade dilates foes 2.5s (Chill, Slow, +20% dmg taken)' },
    { label: 'Night Bite (0.5s)', value: 'Hitting Stunned/Frozen/Dilated foes inflicts 2 Bleed & heals 3.5% Life · 12% less Armor' },
  ],
  exp_p19_dex_recycling_charges: [
    { label: 'Kill / 5th Boss hit', value: '+1 charge to a non-full charge art & −0.6s on longest cooldown (1.5s cooldown)' },
    { label: 'Reload / flask cast', value: '185-radius chilling Cold nova (2s cooldown)' },
  ],
  exp_p19_for_block_integration: [
    { label: 'Charge bank (0–4, 10s)', value: 'Earned on ≥2s Cooldown, Guard, or Warcry casts (2s cooldown)' },
    { label: 'Hit intercept', value: 'Spends 1 charge: −35% damage taken, grants Ward, reflects 40% prevented · −10% Move Speed' },
  ],
  exp_p19_wis_turret_blink: [
    { label: 'Proximity (220 range)', value: '+3.5% max Mana & ES/s and +15% Construct Cast Rate & Minion Haste' },
    { label: 'Movement overcharge', value: '135-radius Lightning+Chaos bursts around nearby Constructs/Minions (3s) · −10% max Life' },
  ],
  exp_p19_cha_energy_extractor: [
    { label: 'Power Blob drops', value: 'On kill or every 6th hit vs Rares/Bosses (2s cooldown)' },
    { label: 'Pickup & trade-off', value: '+10% Mana, −1.2s cooldowns, +12% Ultimate, 4s Haste · +15% Mana Cost' },
  ],
  exp_p19_fin_transfusion_bleed: [
    { label: 'Vs Bleeding foes', value: 'Direct hits heal 12% of hit damage dealt (40% of overheal becomes Ward)', topic: 'status/bleed' },
    { label: 'On Low Life', value: '+22% Speed, +12% Crit Chance, +35% Crit Multi, +15% Move Speed · 15% less max Life', topic: 'rule/bastionThreshold' },
  ],
  exp_p19_prw_critical_blast: [
    { label: 'Blast Charges (0–3)', value: 'Banked on Critical Strikes (0.25s cooldown)' },
    { label: '3rd-crit detonation', value: '175-radius Physical+Fire blast, 1s Stun (35% Boss Poise shred) · −15% Crit Multiplier' },
  ],
  exp_p20_str_blood_forged: [
    { label: '4s Life-cost bank', value: 'Stores Life spent on arts (up to 40% max Life); adds 35% as flat Physical hit damage' },
    { label: 'Cost & trade-off', value: '20% of Mana Costs paid as Life · 10% less passive Life Regeneration' },
  ],
  exp_p21_prw_melee_to_spell: [
    { label: 'Melee → Next 2 Spells', value: '+25% Cast Speed and 30% less Mana Cost (6s)' },
    { label: 'Spell → Next 2 Melee', value: '25% more damage (6s) · 10% less Area of Effect' },
  ],
  exp_p21_fin_dot_crit_craft: [
    { label: 'Ailment Crits', value: 'Bleed, Poison, and Burn roll 60% of Crit Chance at 50% Crit Multiplier effectiveness' },
    { label: 'Magnitude & trade-off', value: '+18% Ailment Magnitude · 10% less direct hit damage' },
  ],
  exp_p22_fin_low_insight_floor: [
    { label: 'Below 35% Insight', value: '+18% Crit Chance, +25% Crit Multiplier, +12% Move Speed, +15% Evasion' },
    { label: 'Trade-off', value: '12% less maximum Insight' },
  ],
  exp_p23_wis_drop_poise: [
    { label: 'Trigger', value: 'Dropping below 35% Poise (10s cooldown)' },
    { label: 'Oaken Rebound', value: '+50% max Poise, 160-radius 8% max Life heal to allies/minions, 5s +25% Minion more damage' },
    { label: 'Trade-off', value: '8% less Movement Speed' },
  ],
};
