// ---------------------------------------------------------------------------
// UNIQUE ITEMS — pinned legends on base families.
//
// A unique is a UniqueDef: a base family id + RangedLineDefs. Because bases
// resolve tier from the drop's item level, every line's range scales by
// tierScale per tier (ITEM_CFG.uniqueTierScale default) — the same Emberbrand
// looted in the deep world IS the leveling Emberbrand, bigger. There is no
// separate "leveling unique" category; scaling is the category.
//
// Lines are full Modifier shapes, so uniques reach every seam the engine
// already owns: tag filters (melee-only damage), actor conditions (while
// moving / on low mana), stat LINKS (gain X% of life regen as thorns —
// single-hop rule enforced by the stats engine), the generated apply_/
// damageVs_/minionApply_<status> families, negative ranges (downsides),
// and LOCAL scope (`local: true` — the line scales THIS item's own stats,
// displays "… on this item", and is priced hot because of it).
//
// THE LEGEND FABRIC (docs/engine/legends.md — her ruling 2026-09-08: a
// unique is a BUILD, never a stat pool): every legend wears at least one
// SIGNATURE line no rolled affix can produce (THE DEFINING LAW, pinned by
// balance/probe_legends.ts), drawn from the grammar the engine now speaks:
//  · GRANTED SKILLS — skillGrantStat(id) at a rolled LEVEL ("Grants Level 2
//    Firebolt"): a real, bindable, socketable instance on the wearer's seat
//    whose stones live on the item (engine/skills.ts SKILLGRANT_PREFIX).
//  · TRIGGERS — a proc authored BESIDE the legend (LEGEND_PROCS below,
//    registered through data/procs.ts registerProc) whose chance is the
//    proc_<id> line and whose magnitude is the procPower_<id> line; a
//    'cast' payload with `own` fires the wearer's OWN copy of a skill
//    (level, sockets, tree — the granted one), and hitType gates a blow
//    on what actually struck.
//  · ACCUMULATORS as plain state — THE STRIDE (strideReach + the 'strided'
//    condition), THE ROOTED RAMP (the 'still' gauge), THE BLOOM
//    (minionBloom / minionBloomPower), THE EXTRA LANE (extraAs_<type>).
//  · the standing levers — slot grafts, combos, conversions, sympathy,
//    lowLifeLine, reflex, throng finds, the din — each a legend's whole
//    argument.
// Spoken lines use `text` with {v} (raw), {v%} (percent) and {v0} (whole).
// ---------------------------------------------------------------------------

import type { UniqueDef } from '../engine/items';
import { skillGrantStat, slotGraftStat } from '../engine/skills';
import { comboStat } from '../engine/sequence';
import { mod } from '../engine/stats';
import { procPowerStat, procStat, registerProc, type ProcDef } from './procs';
import { EMERGENT_PROCS, EMERGENT_UNIQUES } from './uniques/emergent';
import { borrowedRefugeLine, GLEANER_CHOICES, LIVING_UNIQUES } from './uniques/living';
import { ROTE_CHOICES, CUP_MINION_LINES, LATTICE_LINES, GALEWRIGHT_LINES, REACTIVE_PROCS, REACTIVE_UNIQUES } from './uniques/reactive';
import { ACCORD_PROCS, ACCORD_UNIQUES } from './uniques/accords';
import { EPOCH_WEAVE_UNIQUES } from './uniques/epochWeave';
import { RELIC_UNIQUES } from './uniques/relics';
import { RELIC_PATH_PROCS } from './uniques/relicPaths';

// ---------------------------------------------------------------------------
// THE LEGEND PROCS — triggers authored beside the legends that wear them,
// registered through the proc registry's open door (registerProc): the same
// rate disciplines, depth law, chance cap, luck multiplier and power dial as
// every row in data/procs.ts. Only a legend line grants their chance, so a
// build without the piece never rolls them (the armed guard).
// ---------------------------------------------------------------------------
export const LEGEND_PROCS: ProcDef[] = [
  // THE REKINDLING (The Emberbrand): setting a body Burning looses the
  // wearer's OWN Firebolt at it — the granted copy, level, sockets and all
  // (the own-copy law) — from the hand ('self'), so the bolt flies AT the
  // burning victim. The icd paces a burn-spam build to a bolt a second.
  {
    id: 'emberbrand_rekindle', name: 'The Rekindling', color: '#ff8a3a',
    description: 'Fires your Firebolt at the burning enemy.',
    trigger: 'statusApply', status: 'burn', icd: 1.0,
    effect: { type: 'cast', cast: { skillId: 'firebolt', count: [1, 1], at: 'self', own: true } },
  },
  // STORMCALL'S ANSWER (Stormcall): a blow whose DOMINANT rolled type is
  // lightning (conversions honored — ProcDef.hitType) calls one bolt down
  // on its victim: the stormcall_strike payload played AT the struck body.
  {
    id: 'stormcall_answer', name: 'Stormcall', color: '#c8e8ff',
    description: 'Calls down a lightning bolt on the target.',
    trigger: 'hit', hitType: 'lightning', icd: 0.5, oncePerCast: true,
    effect: { type: 'cast', cast: { skillId: 'stormcall_strike', count: [1, 1], at: 'target' } },
  },
  // THE LETTING (Bloodletter's Girdle): a BLEEDING body slain by your blow
  // bursts — the killing skill's damage re-rolled around the corpse.
  {
    id: 'bloodletting', name: 'The Letting', color: '#d04a4a',
    trigger: 'kill', vs: ['bleed'], oncePerCast: true,
    effect: { type: 'explosion', damageScale: 0.9, radius: 55 },
  },
  // THE SECOND REFUSAL (Fleetfeather Treads): a made evade becomes flight.
  {
    id: 'fleetfeather_refusal', name: 'Second Refusal', color: '#8ad0ff',
    trigger: 'evade', icd: 2,
    effect: {
      type: 'buff', buff: {
        type: 'buff', id: 'fleetfeather_refusal', duration: 3,
        mods: [mod('moveSpeed', 'increased', 0.25), mod('attackSpeed', 'increased', 0.15)],
      },
    },
  },
  // THE WHISPER (The Miser's Loop): running dry halves every waiting clock.
  {
    id: 'misers_whisper', name: "The Miser's Whisper", color: '#7aa0e8',
    description: 'Reduces remaining art cooldowns by 50%.',
    trigger: 'condition', condition: 'lowMana', icd: 10,
    effect: { type: 'cooldown', fraction: 0.5 },
  },
  // THE VIGIL'S ANSWER (The Cindervigil): a REAL spell cast can also loose
  // the wearer's Pyroclast Bolt — the equipped or GRANTED copy (own) — at the spell's
  // own mark (the aimed 'cast' payload). Payload casts never re-roll the
  // trigger (they pass as echoes), so the vigil can never answer itself.
  {
    id: 'cindervigil_answer', name: "The Vigil's Answer", color: '#ffb060',
    description: 'Fires your Pyroclast Bolt at the target.',
    trigger: 'cast', tags: ['spell'], icd: 0.8,
    effect: { type: 'cast', cast: { skillId: 'pyroclast_bolt', count: [1, 1], own: true } },
  },
];
LEGEND_PROCS.push(...EMERGENT_PROCS);
LEGEND_PROCS.push(...REACTIVE_PROCS);
LEGEND_PROCS.push(...ACCORD_PROCS);
LEGEND_PROCS.push(...RELIC_PATH_PROCS);
for (const def of LEGEND_PROCS) registerProc(def);

export const UNIQUE_LIST: UniqueDef[] = [
  // WANDERER'S WAKE — THE STRIDE (engine/stats.ts 'strided'): walk the
  // reach and the next blow you land strides — priced as increased damage
  // AND a flat physical kick, both reading the one condition; the landing
  // spends the walk at the end of its frame (every contact of one swing
  // sees it). A lower reach is the better roll, so the line is pinned
  // (tierScale 0) — depth must never lengthen the road.
  {
    id: 'wanderers_wake', name: "Wanderer's Wake", baseId: 'boots_evasion', weight: 100,
    flavor: "Outrider boots resoled three times with oiled elk-hide, worn smooth along the outer edge from years on the frontier post-roads.",
    lines: [
      { stat: 'strideReach', kind: 'flat', range: [560, 400], tierScale: 0,
        text: 'After moving {v0} paces, empowers your next hit' },
      { stat: 'damage', kind: 'increased', range: [0.45, 0.65], when: 'strided' },
      { stat: 'addedPhysical', kind: 'flat', range: [8, 14], when: 'strided' },
      { stat: 'moveSpeed', kind: 'increased', range: [0.12, 0.18] },
      // LOCAL — the boots themselves are slippery; sized for one item.
      { stat: 'evasion', kind: 'increased', range: [0.25, 0.4], local: true },
    ],
  },
  // THE EMBERBRAND — THE REKINDLING: the ring GRANTS Firebolt (a level that
  // deepens with the tier — the leveling law on a granted skill) and every
  // burn you lay has a chance to loose that very bolt at its victim (the
  // own-copy law: the granted instance's level and sockets ride the
  // trigger). A burn build owns a free second cannon.
  {
    id: 'emberbrand', name: 'The Emberbrand', baseId: 'ring_ruby', weight: 100,
    flavor: 'Still warm from the first hearth it burned.',
    lines: [
      { stat: skillGrantStat('firebolt'), kind: 'flat', range: [1, 2], tierScale: 0.3 },
      { stat: procStat('emberbrand_rekindle'), kind: 'flat', range: [0.35, 0.5], tierScale: 0 },
      { stat: 'addedFire', kind: 'flat', range: [4, 7] },
      { stat: 'damageVs_burn', kind: 'flat', range: [0.1, 0.18] },
      { stat: 'fireRes', kind: 'flat', range: [0.1, 0.15] },
    ],
  },
  // THE DUELIST'S-READ anchor (the STAT_TRADES conversion fabric): footwork
  // re-read as the fencer's insight pool. BOTH dials ride as ordinary
  // lines — the rate deliberately outweighs the row-scoped forgo (this
  // item's texture is net-positive; a keystone could invert that), the
  // local evasion feeds its own trade, and the insight-increased line
  // scales the granted base (trades join the BASE layer — the fabric's
  // own law, worn as proof).
  {
    id: 'duelists_ledger', name: "The Duelist's Ledger", baseId: 'chest_evasion', weight: 70,
    minIlvl: 8,
    flavor: "Quilted fencing doublet stitched with silver wire along the ribs, worn by pit-seconds who judged every bout by footwork alone.",
    lines: [
      { stat: 'evasionToInsight', kind: 'flat', range: [0.22, 0.3] },
      // The trade's price — its own separable line, sized under the rate.
      { stat: 'evasionToInsightForgo', kind: 'flat', range: [0.15, 0.22] },
      { stat: 'evasion', kind: 'increased', range: [0.3, 0.45], local: true },
      { stat: 'insight', kind: 'increased', range: [0.1, 0.15] },
    ],
  },
  // THE FUSE BUILD's anchor: shorter fuses, far harder verdicts — worn by
  // anyone running Time Fuse / Doomsayer's arrears (the gather family).
  {
    id: 'slowmatch_coil', name: 'The Slowmatch Coil', baseId: 'ring_ruby', weight: 70,
    minIlvl: 8,
    flavor: "A siege-artillerist's thumb ring cast around a twist of saltpeter cord, scored to burn down to the exact second before the charge goes off.",
    lines: [
      { stat: 'fusePower', kind: 'increased', range: [0.35, 0.55] },
      { stat: 'fuseDelay', kind: 'increased', range: [-0.3, -0.18] },
      { stat: 'damage', kind: 'increased', range: [0.08, 0.14] },
      // The coil takes its time — a real downside line.
      { stat: 'castSpeed', kind: 'increased', range: [-0.08, -0.05] },
    ],
  },
  // THE LOW-LIFE LINE's anchor (the lowLifeLine stat): you count as wounded
  // from half — Painfuel, Red Rapture, low-life supports, the hit surge and
  // the blood vignette all wake there with you. The pact's price is a
  // thinner bar to be low WITH: the conditional damage rides the belt's own
  // raised line, so the item is its own uptime.
  {
    id: 'pale_bargain', name: 'The Pale Bargain', baseId: 'belt_endurance', weight: 70,
    minIlvl: 6,
    flavor: "A tourniquet-buckle of bleached bone worn by delve-surgeons who worked the deep shafts long after their own rations ran out.",
    lines: [
      { stat: 'lowLifeLine', kind: 'flat', range: [0.15, 0.25] },
      { stat: 'damage', kind: 'increased', range: [0.1, 0.16], when: 'lowLife' },
      { stat: 'lifeRegen', kind: 'flat', range: [2, 4] },
      // The bargain's price — a real downside line.
      { stat: 'life', kind: 'increased', range: [-0.12, -0.08] },
    ],
  },
  // THE ATTUNEMENT PASS's anchor: the crystal country distilled into a
  // pendant — blows leave part-lightning (the fabric reads the MIX, so the
  // fork is a walking tuning tool), and the storm-share of the wearer's
  // kit brightens to match.
  {
    id: 'tuning_fork', name: 'The Tuning Fork', baseId: 'amulet_opal', weight: 70,
    minIlvl: 7,
    flavor: "Cut from a single tine of resonant karst-crystal; miners hang it from their collars to feel the charge in the air before a ley-storm breaks.",
    lines: [
      { stat: 'convert_physical_lightning', kind: 'flat', range: [0.2, 0.3] },
      { stat: 'damage', kind: 'increased', range: [0.1, 0.16], tags: ['lightning'] },
      { stat: 'lightningRes', kind: 'flat', range: [0.1, 0.15] },
      { stat: 'castSpeed', kind: 'increased', range: [0.04, 0.07] },
    ],
  },
  // GRAVEBLOOM — THE BLOOM (engine minionBloom / minionBloomPower): every
  // minion you raise ripens on a timer and BURSTS in chaos for a share of
  // its own maximum life, then dies — so life investment IS the bomb, and
  // the bigger-bodied contracts are the fattest charges. A shorter fuse
  // is the better roll (pinned); the marker status counts the seconds
  // down on the body.
  {
    id: 'gravebloom', name: 'Gravebloom', baseId: 'helmet_es', weight: 100,
    flavor: "Woven from barrow-briar that roots only in fresh lime, its spore-pods swelling until the host bone beneath them splits.",
    lines: [
      { stat: 'minionBloom', kind: 'flat', range: [8, 5], tierScale: 0,
        text: 'Your minions burst and die {v0} seconds after being summoned' },
      { stat: 'minionBloomPower', kind: 'flat', range: [0.4, 0.6],
        text: "Minion bursts deal {v%} of the minion's maximum Life as Chaos damage to nearby enemies" },
      { stat: 'minionLife', kind: 'increased', range: [0.3, 0.45] },
      { stat: 'minionApply_poison', kind: 'flat', range: [0.1, 0.18] },
    ],
  },
  // BLOODLETTER'S GIRDLE — THE LETTING: a bleeding body you slay BURSTS
  // for the killing blow's damage around it (the 'kill' trigger's victim
  // gate reads the wound), the burst's magnitude a rolled POWER line (the
  // proc's second dial) beside the pinned certainty. The bleed build's
  // chain reaction.
  {
    id: 'bloodletters_girdle', name: "Bloodletter's Girdle", baseId: 'belt_poise', weight: 100,
    flavor: "Broad slaughterhouse leather fitted with brass lancet-hooks, worn by the butchers of the Red Shambles.",
    lines: [
      { stat: procStat('bloodletting'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: procPowerStat('bloodletting'), kind: 'flat', range: [0.15, 0.4],
        text: 'Corpse bursts deal {v%} more damage' },
      { stat: 'apply_bleed', kind: 'flat', range: [0.15, 0.25] },
      { stat: 'poise', kind: 'flat', range: [30, 50] },
      { stat: 'life', kind: 'flat', range: [25, 40] },
    ],
  },
  // THE HOLLOW SOVEREIGN — the energy-shield pact: a crown's worth of
  // local shield, and the body that agreed to leave takes LESS while the
  // shield holds (the hasEs condition — the ES-first build's own armor).
  {
    id: 'hollow_sovereign', name: 'The Hollow Sovereign', baseId: 'chest_es', weight: 80,
    minIlvl: 9,
    flavor: "Ceremonial funerary plate hammered paper-thin and lined with silver leaf, built to hold a ward rather than a blade.",
    lines: [
      // LOCAL — a 40-60% window is one-item pricing; global it would dwarf
      // every affix in the game.
      { stat: 'energyShield', kind: 'increased', range: [0.4, 0.6], local: true },
      { stat: 'damageTaken', kind: 'more', range: [-0.12, -0.08], when: 'hasEs' },
      { stat: 'esRechargeRate', kind: 'increased', range: [0.2, 0.3] },
      { stat: 'mana', kind: 'flat', range: [30, 50] },
      // The bargain — a real downside line (negative range, scales too).
      { stat: 'life', kind: 'increased', range: [-0.15, -0.1], tierScale: 0 },
    ],
  },
  // STORMCALL — THE ANSWER: a blow of lightning (the DOMINANT rolled type,
  // conversions honored — so The Tuning Fork's part-lightning qualifies
  // when it wins the roll) has a rolled chance to call a bolt down on its
  // victim, and a rolled POWER makes the bolt bite harder. The bolt wears
  // the wearer's whole lightning investment like any cast.
  {
    id: 'stormcall', name: 'Stormcall', baseId: 'amulet_opal', weight: 100,
    flavor: 'Wear it high on the chest, where the thunder can find it.',
    lines: [
      { stat: procStat('stormcall_answer'), kind: 'flat', range: [0.12, 0.2] },
      { stat: procPowerStat('stormcall_answer'), kind: 'flat', range: [0.2, 0.5],
        text: 'Called bolts deal {v%} more damage' },
      { stat: 'addedLightning', kind: 'flat', range: [5, 9] },
      { stat: 'apply_shock', kind: 'flat', range: [0.15, 0.22] },
      { stat: 'lightningRes', kind: 'flat', range: [0.15, 0.25] },
    ],
  },
  {
    id: 'aegis_of_the_drowned', name: 'Aegis of the Drowned', baseId: 'chest_armor', weight: 90,
    flavor: 'The hull held long after the crew was gone.',
    lines: [
      // LOCAL — "the hull held": this plate, half again as thick.
      { stat: 'armor', kind: 'increased', range: [0.5, 0.8], local: true },
      { stat: 'thorns', kind: 'flat', range: [15, 25] },
      // A stat LINK line: thorns fed by life regen (single-hop by engine rule).
      { stat: 'thorns', kind: 'link', fromStat: 'lifeRegen', range: [1.5, 2.5], tierScale: 0 },
      { stat: 'lifeRegen', kind: 'flat', range: [2, 4] },
    ],
  },
  // FLEETFEATHER TREADS — THE SECOND REFUSAL: the bird that refused to be
  // caught twice. A made evade has a rolled chance to become flight (a
  // real buff off the 'evade' trigger — the dodge wardrobe's tempo).
  {
    id: 'fleetfeather', name: 'Fleetfeather Treads', baseId: 'boots_armor_evasion', weight: 110,
    flavor: 'Stitched from a bird that refused to be caught twice.',
    lines: [
      { stat: procStat('fleetfeather_refusal'), kind: 'flat', range: [0.5, 0.8] },
      { stat: 'moveSpeed', kind: 'increased', range: [0.1, 0.15] },
      { stat: 'attackSpeed', kind: 'increased', range: [0.08, 0.12] },
      { stat: 'evasion', kind: 'flat', range: [60, 100] },
    ],
  },
  // THE MISER'S LOOP — THE WHISPER: spend it all, and every cooldown you
  // are waiting on halves the moment you run dry (the 'condition' trigger
  // on lowMana's rising edge, paced by its own clock) — the dump-and-reset
  // rhythm the low-mana damage line already paid for.
  {
    id: 'misers_loop', name: "The Miser's Loop", baseId: 'ring_lapis', weight: 100,
    flavor: "A cracked lapis signet with a hollow bezel; when the stone goes cold, the spring inside snaps the setting shut.",
    lines: [
      { stat: procStat('misers_whisper'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'damage', kind: 'increased', range: [0.15, 0.2], when: 'lowMana' },
      { stat: 'mana', kind: 'increased', range: [0.25, 0.4] },
      { stat: 'manaRegen', kind: 'flat', range: [2, 3.5] },
      { stat: 'cooldownRecovery', kind: 'increased', range: [0.08, 0.12] },
    ],
  },
  // TITAN'S GRASP — THE ONE BLOW: melee strikes MORE (a true multiplier,
  // not another increase) and the hands swing slower for it — the heavy
  // build's trade, priced whole (the downside pinned).
  {
    id: 'titans_grasp', name: "Titan's Grasp", baseId: 'gloves_armor', weight: 100,
    flavor: "Quarry-breaker gauntlets weighted with lead shot in the knuckles, built for swinging a twenty-pound sledge.",
    lines: [
      { stat: 'damage', kind: 'more', range: [0.15, 0.22], tags: ['melee'] },
      { stat: 'attackSpeed', kind: 'increased', range: [-0.15, -0.1], tierScale: 0 },
      { stat: 'addedPhysical', kind: 'flat', range: [4, 8] },
      { stat: 'strength', kind: 'flat', range: [8, 14] },
    ],
  },
  // --- The Aetherial's relics (the Ascent's own prizes) ----------------------
  // THE THOUSAND STEPS: the causeway-runner's boots — momentum as doctrine.
  // Made for the shelves (the floor is leaving; so are you), honest anywhere.
  {
    id: 'thousand_steps', name: 'The Thousand Steps', baseId: 'boots_evasion', weight: 70,
    minIlvl: 10,
    flavor: "Soft-soled courier boots from the high causeways, where stopping to look down is the only mistake that matters.",
    lines: [
      { stat: 'moveSpeed', kind: 'increased', range: [0.14, 0.2] },
      { stat: 'evasion', kind: 'increased', range: [0.3, 0.45], local: true },
      { stat: 'damage', kind: 'increased', range: [0.12, 0.18], tags: ['movement'] },
      { stat: 'damage', kind: 'increased', range: [0.08, 0.12], when: 'moving' },
    ],
  },
  // THE HALO OF THE NINTH CHOIR — THE COUNT: the aureole-caster's crown.
  // Eight choirs sing; the ninth keeps count — lightning damage climbs per
  // enemy near you (the foes:near derived gauge), so the storm caster who
  // wades in is the one the Host rewards.
  {
    id: 'halo_ninth_choir', name: 'Halo of the Ninth Choir', baseId: 'helmet_es', weight: 65,
    minIlvl: 12,
    flavor: "A tarnished brass circlet set with nine lightning-fused fulgurites, humming louder with every body that crowds the nave.",
    lines: [
      { stat: 'energyShield', kind: 'increased', range: [0.3, 0.5], local: true },
      { stat: 'damage', kind: 'increased', range: [0.02, 0.03], gauge: 'foes:near', tags: ['lightning'],
        text: 'Lightning arts deal {v%} increased damage for each nearby enemy' },
      { stat: 'castSpeed', kind: 'increased', range: [0.08, 0.12] },
      { stat: 'apply_shock', kind: 'flat', range: [0.1, 0.15] },
      { stat: 'lightningRes', kind: 'flat', range: [0.1, 0.15] },
    ],
  },
  // THE ROTE HAND — the WORN GRAFT fabric's debut legend (slotgraft_<slot>_
  // <gem>): ROTE_CHOICES rolls up to four different support "rings", each
  // bound to a random bar seat. The player aims the finger by choosing what
  // to bind there; the ordinary socket gate keeps incompatible grafts dormant.
  {
    id: 'rote_hand', name: 'The Rote Hand', baseId: 'gloves_evasion', weight: 70,
    minIlvl: 8,
    flavor: "Apprentice-scribes wire brass guide-rings to each finger until their hands can form the casting seals in the dark.",
    choices: ROTE_CHOICES,
    lines: [
      // Repurpose the retired fixed-graft seats; old speed/evasion rolls keep their indices.
      { stat: 'castSpeed', kind: 'increased', range: [0.04, 0.07] },
      { stat: 'mana', kind: 'flat', range: [10, 20] },
      { stat: 'attackSpeed', kind: 'increased', range: [0.06, 0.1] },
      { stat: 'evasion', kind: 'increased', range: [0.2, 0.3], local: true },
    ],
  },
  // --- The build-around wave (each legend IS one landed fabric's lever) ------
  // THE UNMOVED — the conversion fabric at FULL RENUNCIATION (the
  // Iron-Reflexes shape as an item): the rate line reads the wearer's whole
  // evasion baseline as armor while the forgo dial renounces ALL of it,
  // pinned whole — half a renunciation is a different item. Every point of
  // footwork anywhere on the doll becomes plate (the golden rule reads the
  // pre-forgo baseline, so nothing is lost to the order of grants); beside
  // the Ledger's net-positive echo and the Lattice's bargain below, this is
  // the fabric's third texture: total. And THE ROOTED RAMP: the stone that
  // abstains hits harder the longer it stands (the 'still' derived gauge,
  // capped at GAUGE_CFG.stillCap seconds). Stone is slow — a real downside.
  {
    id: 'the_unmoved', name: 'The Unmoved', baseId: 'chest_armor_evasion', weight: 65,
    minIlvl: 9,
    flavor: 'The wind presses hard against the hill, and the hill stays put.',
    lines: [
      { stat: 'evasionToArmor', kind: 'flat', range: [0.85, 1.0] },
      { stat: 'evasionForgone', kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'damage', kind: 'more', range: [0.04, 0.06], gauge: 'still',
        text: '{v%} more damage for every second spent stationary, up to 5 seconds' },
      { stat: 'armor', kind: 'increased', range: [0.3, 0.45], local: true },
      { stat: 'moveSpeed', kind: 'increased', range: [-0.06, -0.04] },
    ],
  },
  // THE GALEWRIGHTS — the worn-graft fabric's second teacher, wearing the
  // wind: two shove gems granted by SEAT (Turbulence onto Skill Slot 1,
  // Battering Ram onto Skill Slot 2 — the player aims them by choosing what
  // to bind there), so one bar reads buffet-and-ram while the flat lines
  // put the whole doll into the mass fabric's shove economy (authority
  // folds into every push, impact prices every arrested body). Misfits sit
  // honestly dormant — Battering Ram wants melee in Slot 2, and the socket
  // gate, not the item, says so.
  {
    id: 'galewrights', name: 'The Galewrights', baseId: 'gloves_armor_evasion', weight: 70,
    minIlvl: 8,
    flavor: 'Cuffed in heavy leather to keep the draft from taking your wrists.',
    lines: [
      { stat: slotGraftStat(1, 'turbulence'), kind: 'flat', range: [1, 1], tierScale: 0,
        text: 'Inscribes the art in Art Slot 1 with Level {v} Turbulence' },
      { stat: slotGraftStat(2, 'battering_ram'), kind: 'flat', range: [1, 1], tierScale: 0,
        text: 'Inscribes the art in Art Slot 2 with Level {v} Battering Ram' },
      { stat: 'shoveAuthority', kind: 'flat', range: [0.15, 0.25] },
      { stat: 'impactDamage', kind: 'flat', range: [0.2, 0.3] },
      ...GALEWRIGHT_LINES,
    ],
  },
  // SQUALLSTEP WINDTREWS — the proc registry's signature lane worn as a
  // legend (data/procs.ts answering_gale): a slipped blow claps a REAL Gust
  // Burst off the evader, so the dodge wardrobe stops crowds instead of
  // merely leaving them. Chance and evasion feed one loop — more slips,
  // more sky — and the winded lane pays it forward. The first legend on a
  // LEGS base.
  {
    id: 'squallstep', name: 'Squallstep Windtrews', baseId: 'legs_evasion_es', weight: 65,
    minIlvl: 9,
    flavor: "Vent-canvas trews vented along the calf, sewn by riggers who work the high wind-stacks above the harbor.",
    lines: [
      { stat: procStat('answering_gale'), kind: 'flat', range: [0.3, 0.4] },
      { stat: 'evasion', kind: 'increased', range: [0.25, 0.4], local: true },
      { stat: 'apply_winded', kind: 'flat', range: [0.15, 0.25] },
      { stat: 'moveSpeed', kind: 'increased', range: [0.06, 0.1] },
    ],
  },
  // THE BORROWED BREATH — the survival-meter fabric's EASE LANE as a wind
  // legend: the gale lends its lung (slower breath drain — the diver's
  // amulet, still capped by the meter's own row at the fold) and marks its
  // prey in the gale family's own word, WINDED — applied by the amulet,
  // then priced by it. Wind kits get a predator loop; everyone else gets
  // the deep.
  {
    id: 'borrowed_breath', name: 'The Borrowed Breath', baseId: 'amulet_jade', weight: 70,
    minIlvl: 6,
    flavor: "A hollow jade mouthpiece carved by pearl-divers of the Mere, holding a single lungful of cool air against the dark water.",
    lines: [
      { stat: 'survivalEase_breath', kind: 'flat', range: [0.25, 0.35] },
      { stat: 'apply_winded', kind: 'flat', range: [0.12, 0.2] },
      { stat: 'damageVs_winded', kind: 'flat', range: [0.15, 0.25] },
      { stat: 'evasion', kind: 'flat', range: [40, 70] },
      borrowedRefugeLine,
    ],
  },
  // THE GLEANER'S CROWN — the throng fabric's FIND LEVERS as a legend: one
  // more husk pocket rolled into every zone (pinned whole — the quanta law:
  // a fractional pocket would promise bodies that aren't there) and every
  // mint event swollen through the one quanta-rounded fold. The gatherer's
  // farming crown; the minion lines keep the harvest standing once claimed.
  {
    id: 'gleaners_crown', name: "The Gleaner's Crown", baseId: 'helmet_armor_es', weight: 65,
    choices: GLEANER_CHOICES,
    minIlvl: 8,
    flavor: "An iron lantern-hoop worn by battlefield scavengers who walk the trenches after the vanguard moves on.",
    lines: [
      { stat: 'throngPockets', kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'throngYield', kind: 'increased', range: [0.25, 0.4] },
      { stat: 'minionLife', kind: 'increased', range: [0.15, 0.25] },
      { stat: 'minionDamage', kind: 'increased', range: [0.1, 0.18] },
    ],
  },
  // BELLWETHER — the watch fabric's noise stimulus worn as doctrine: every
  // landed blow RINGS (the Ringing Report's lure play, item-wide), so
  // watchers step off their posts to investigate you — and the agate's
  // poise plus the thorns are what they find when they arrive. The flock
  // goes where the bell goes; the poised line pays the shepherd who holds.
  {
    id: 'bellwether', name: 'Bellwether', baseId: 'amulet_agate', weight: 70,
    minIlvl: 7,
    flavor: 'The flock goes where the bell goes.',
    lines: [
      { stat: 'noiseOnHit', kind: 'flat', range: [150, 220] },
      { stat: 'poise', kind: 'flat', range: [25, 40] },
      { stat: 'thorns', kind: 'flat', range: [10, 18] },
      { stat: 'damage', kind: 'increased', range: [0.12, 0.18], when: 'poised' },
    ],
  },
  // THE STANDING TOAST — the reflex fabric's from-outside twin worn whole:
  // flask skills become REFLEXES (the stat doc's own example made a legend
  // — the press pierces your own casts and dashes) and the THIRST gate is
  // waived (drink brimming for the on-drink riders and let the pour spill).
  // The restore lines make every toast worth raising.
  {
    id: 'standing_toast', name: 'The Standing Toast', baseId: 'belt_endurance', weight: 65,
    minIlvl: 7,
    flavor: 'Raised mid-argument, drained mid-swing.',
    lines: [
      { stat: 'reflex', kind: 'flat', range: [1, 1], tierScale: 0, tags: ['flask'],
        text: 'Flask arts can be used instantly during other actions without interrupting them' },
      { stat: 'thirstless', kind: 'flat', range: [1, 1], tierScale: 0, tags: ['flask'],
        text: 'Flasks can be used even while at full Life or Mana' },
      { stat: 'restorePower', kind: 'increased', range: [0.15, 0.25] },
      { stat: 'restorePctMax', kind: 'flat', range: [0.02, 0.04] },
    ],
  },
  // THE SHARED CUP — the sympathy fabric's tamed BOND as a legend: the
  // keeper's pours and orb scoops REPLAY on the bonded companion, potency
  // rolled (the fabric multiplies the echo by the stat's value), so one
  // flask waters the whole hunt. CUP_MINION_LINES gives the non-companion
  // roster its own weaker channel without duplicating the companion echo.
  {
    id: 'shared_cup', name: 'The Shared Cup', baseId: 'ring_coral', weight: 70,
    minIlvl: 6,
    flavor: "A twin-lipped hunting horn of polished coral, used by frontier kennel-masters to water their hounds on the run.",
    lines: [
      // text overrides: both links register the label 'bond', so bare lines
      // would read as twins — the override names each echo's channel.
      { stat: 'sympathy_bond_flask', kind: 'flat', range: [0.5, 0.75],
        text: 'Flask effects also apply to your bonded companion at {v}× effect' },
      { stat: 'sympathy_bond_orb', kind: 'flat', range: [0.5, 0.75],
        text: 'Resource orbs you pick up also apply to your bonded companion at {v}× effect' },
      { stat: 'healPower', kind: 'increased', range: [0.1, 0.15] },
      { stat: 'life', kind: 'flat', range: [20, 30] },
      ...CUP_MINION_LINES,
    ],
  },
  // ROUNDELAY — a combo grammar granted by jewelry (the same combo_<id>
  // stat family the tree's notables write, worn instead of specced): the
  // Prismatic Round arrives with the amulet, and the comboVaried condition
  // — the grammar's own starter read — pays the cycling it teaches. The
  // elementalist's reason to own three schools.
  {
    id: 'roundelay', name: 'Roundelay', baseId: 'amulet_opal', weight: 65,
    minIlvl: 8,
    flavor: "Three linked rings of fire-agate, rime-glass, and lodestone that spin against one another with each gesture of the hand.",
    lines: [
      { stat: comboStat('elemental_round'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'damage', kind: 'increased', range: [0.1, 0.16], when: 'comboVaried' },
      { stat: 'castSpeed', kind: 'increased', range: [0.06, 0.1] },
      { stat: 'mana', kind: 'flat', range: [20, 30] },
    ],
  },
  // THE GROUNDED LATTICE — the bonewright lane worn PARTIAL: half the
  // mage-shield knelt into footing, rate over a mid forgo — a true trade
  // with change left over. Beside The Unmoved's total renunciation and the
  // Ledger's echo this is the conversion fabric's BARGAIN texture; the
  // poise-increased line scales the granted base (trades join the BASE
  // layer — the fabric's own law), and the local armor keeps the plate
  // honest while the lattice thins.
  {
    id: 'grounded_lattice', name: 'The Grounded Lattice', baseId: 'chest_armor_es', weight: 65,
    minIlvl: 9,
    flavor: 'Braided copper wire runs from the breastplate down into the boot heels.',
    lines: [
      { stat: 'esToPoise', kind: 'flat', range: [0.5, 0.7] },
      { stat: 'esForgone', kind: 'flat', range: [0.35, 0.5] },
      { stat: 'poise', kind: 'increased', range: [0.2, 0.3] },
      { stat: 'armor', kind: 'increased', range: [0.3, 0.45], local: true },
      ...LATTICE_LINES,
    ],
  },
  // --- THE LEGEND FABRIC's flagship ------------------------------------------
  // THE CINDERVIGIL — the whole grammar on one helm (the Dusk Vigil's
  // shape): two GRANTED skills (Firebolt at a level that deepens with the
  // tier; Pyroclast Bolt pinned at one), a TRIGGER that fires the granted
  // bolt at every real spell's mark (the own-copy law: its sockets, its
  // tree picks ride), THE EXTRA LANE, spell damage, life on kill and mana
  // regeneration. Wear it and a build exists that did not before — the
  // item IS the kit, and the player builds around it.
  {
    id: 'cindervigil', name: 'The Cindervigil', baseId: 'helmet_es', weight: 55,
    minIlvl: 12,
    flavor: "A watch-captain's visor forged from grate-iron over the Sinter furnaces, still glowing dull red along the brow.",
    lines: [
      { stat: skillGrantStat('firebolt'), kind: 'flat', range: [1, 2], tierScale: 0.3 },
      { stat: skillGrantStat('pyroclast_bolt'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: procStat('cindervigil_answer'), kind: 'flat', range: [0.95, 0.95], tierScale: 0 },
      { stat: 'extraAs_fire', kind: 'flat', range: [0.3, 0.5],
        text: 'Gain {v%} of damage as extra Fire damage' },
      { stat: 'damage', kind: 'increased', range: [0.25, 0.4], tags: ['spell'] },
      { stat: 'lifeOnKill', kind: 'flat', range: [5, 10] },
      { stat: 'manaRegen', kind: 'increased', range: [0.25, 0.25], tierScale: 0 },
    ],
  },
  // THE BAILIFF'S DOCKET — jewelry that teaches Chancery Cadence (serving a
  // Writ into Revoke Writ or pairing two distinct Writs) while expanding your
  // active Writ cap by +1 and quickening every toll.
  {
    id: 'bailiffs_docket', name: "The Bailiff's Docket", baseId: 'amulet_opal', weight: 60,
    minIlvl: 8,
    flavor: 'Bound in oiled goat-hide and stamped in lead, its margins still twitch where old debtors signed in blood.',
    lines: [
      { stat: comboStat('chancery_cadence'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'writMaxCount', kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'writTickRate', kind: 'increased', range: [0.12, 0.2] },
      { stat: 'writBindRange', kind: 'increased', range: [0.2, 0.3] },
      { stat: 'manaRegen', kind: 'increased', range: [0.2, 0.3] },
    ],
  },
  // THE SCRIVENER'S MITRE — a complete Living Writ kit on one crown: grants
  // Writ of Arraignment and Revoke Writ, allows +1 extra Writ per condemned
  // bearer, and detonates a violent severance burst whenever a Writ passes or
  // is revoked.
  {
    id: 'scriveners_mitre', name: "The Scrivener's Mitre", baseId: 'helmet_armor_es', weight: 55,
    minIlvl: 10,
    flavor: "A high iron-ribbed crown lined with vellum strips; every blow struck against a condemned debtor rings inside the wearer's skull like a gavel.",
    lines: [
      { stat: skillGrantStat('arraignment_writ'), kind: 'flat', range: [1, 2], tierScale: 0.25 },
      { stat: skillGrantStat('revoke_writ'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'writPerTarget', kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'writSurgeDamage', kind: 'flat', range: [0.45, 0.7] },
      { stat: 'damage', kind: 'increased', range: [0.2, 0.32], tags: ['vs:writBound'] },
      { stat: 'energyShield', kind: 'increased', range: [0.35, 0.5], local: true },
    ],
  },
  // THE ASTROLABE OF GLASS — jewelry that teaches Catoptric Hall (weaving an
  // Optical Apparatus with a ray, lance, or Focal Convergence) while adding +1
  // apparatus bounce and sharpening every reflection.
  {
    id: 'astrolabe_of_glass', name: 'The Astrolabe of Glass', baseId: 'amulet_jade', weight: 60,
    minIlvl: 8,
    flavor: 'Ground from drowned lighthouse flint and set in brass rings that click of their own accord toward the brightest wound in the room.',
    lines: [
      { stat: comboStat('catoptric_hall'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'opticBounceCount', kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'opticGain', kind: 'increased', range: [0.16, 0.26] },
      { stat: 'opticRange', kind: 'increased', range: [0.2, 0.32] },
      { stat: 'castSpeed', kind: 'increased', range: [0.1, 0.16] },
    ],
  },
  // QUICKSILVER SPECULUM-CROWN — a complete Observatory kit on one circlet:
  // grants Silvered Speculum and Focal Convergence, splits every refracted ray
  // or projectile into an extra beam, and ignites a Solar Flare at every lens.
  {
    id: 'quicksilver_speculum_crown', name: 'Quicksilver Speculum-Crown', baseId: 'helmet_es', weight: 55,
    minIlvl: 10,
    flavor: 'Six tilted vanity-mirrors ring the brow; stare into one and you see the back of your own skull.',
    lines: [
      { stat: skillGrantStat('silvered_speculum'), kind: 'flat', range: [1, 2], tierScale: 0.25 },
      { stat: skillGrantStat('focal_convergence'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'opticSplitCount', kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'opticFlareDamage', kind: 'flat', range: [0.35, 0.55] },
      { stat: 'damage', kind: 'increased', range: [0.18, 0.28], tags: ['optic'] },
      { stat: 'energyShield', kind: 'increased', range: [0.38, 0.55], local: true },
    ],
  },
  // THE DRAMATURGE'S CRUX-GRIPS — carved walnut crux-bars strapped to the
  // wrists that teach Pas de Deux, suspend +1 additional active Armature, and
  // pull every Catenary Wire razor-taut.
  {
    id: 'dramaturges_crux_grips', name: "The Dramaturge's Crux-Grips", baseId: 'gloves_armor_evasion', weight: 60,
    minIlvl: 8,
    flavor: 'Walnut cross-bars lashed to the forearms with piano-wire; twitch a knuckle and a wooden soldier ten paces away slits a throat.',
    lines: [
      { stat: comboStat('pas_de_deux'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'armatureMaxCount', kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'armatureGain', kind: 'increased', range: [0.16, 0.26] },
      { stat: 'catenaryDamage', kind: 'increased', range: [0.25, 0.4] },
      { stat: 'attackSpeed', kind: 'increased', range: [0.08, 0.14] },
      { stat: 'castSpeed', kind: 'increased', range: [0.08, 0.14], sharedRoll: true },
    ],
  },
  // VISAGE OF THE PORCELAIN TROUPE — a cracked liturgical theatre mask that
  // grants Porcelain Manikin and Curtain Transposition while stretching
  // Catenary Span across the whole room.
  {
    id: 'visage_of_the_porcelain_troupe', name: 'Visage of the Porcelain Troupe', baseId: 'helmet_armor_es', weight: 55,
    minIlvl: 10,
    flavor: 'Kiln-fired bone china painted with a fixed half-smile; put it on and you are never quite sure whether you or the doll is holding the strings.',
    lines: [
      { stat: skillGrantStat('porcelain_manikin'), kind: 'flat', range: [1, 2], tierScale: 0.25 },
      { stat: skillGrantStat('curtain_transposition'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'armatureRange', kind: 'increased', range: [0.24, 0.36] },
      { stat: 'damage', kind: 'increased', range: [0.2, 0.3], tags: ['armature'] },
      { stat: 'wardGain', kind: 'increased', range: [0.2, 0.3] },
      { stat: 'energyShield', kind: 'increased', range: [0.35, 0.52], local: true },
    ],
  },
  // GILBERT'S BRASS ARMILLA — an early-modern navigational armillary amulet
  // set with amber and black magnetite that teaches Magnetic Reversal, anchors
  // +1 additional Lodestar Terrella, and widens every Telluric meridian.
  {
    id: 'gilberts_brass_armilla', name: "Gilbert's Brass Armilla", baseId: 'amulet_amber', weight: 60,
    minIlvl: 8,
    flavor: 'Three concentric brass meridian rings cradle a bead of Baltic amber and a filings-furred pebble of Colchester lodestone; spin one ring and every nail in the hall points home.',
    lines: [
      { stat: comboStat('magnetic_reversal'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'telluricMaxPoles', kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'telluricGain', kind: 'increased', range: [0.16, 0.26] },
      { stat: 'telluricRange', kind: 'increased', range: [0.22, 0.34] },
      { stat: 'castSpeed', kind: 'increased', range: [0.08, 0.14] },
    ],
  },
  // GAUNTLETS OF THE IRON MERIDIAN — riveted siderite forge-vambraces that
  // grant Compass Maul and Great Declination while stamping Dipolar Imprints
  // onto every strike and crushing foes into dungeon masonry.
  {
    id: 'gauntlets_of_the_iron_meridian', name: 'Gauntlets of the Iron Meridian', baseId: 'gloves_armor_poise', weight: 55,
    minIlvl: 10,
    flavor: 'Forged from a fallen star that split an anvil in two; unclench the left fist to draw a man off his feet, clench the right to drive him through the wall.',
    lines: [
      { stat: skillGrantStat('compass_hammer'), kind: 'flat', range: [1, 2], tierScale: 0.25 },
      { stat: skillGrantStat('declination_reversal'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'dipolarOnHit', kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'telluricForce', kind: 'increased', range: [0.25, 0.38] },
      { stat: 'impactDamage', kind: 'increased', range: [0.24, 0.36] },
      { stat: 'armor', kind: 'increased', range: [0.35, 0.52], local: true },
    ],
  },
  // PEYTRAL OF THE GILDED CHAMFRON — heavy lamellar cavalry chest-barding that
  // teaches Thundering Cavalcade, calls forth a Caparisoned Courser, and turns
  // your mount's chestplate into an iron bulwark for your own life pool.
  {
    id: 'peytral_of_the_gilded_chamfron', name: 'Peytral of the Gilded Chamfron', baseId: 'chest_armor', weight: 55,
    minIlvl: 8,
    flavor: 'Fluted bronze breast-plates buckled to a horseman’s cuirass with three-inch iron rings; strike the rider and the stallion’s armor answers for both.',
    lines: [
      { stat: comboStat('thundering_cavalcade'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: skillGrantStat('bridled_destrier'), kind: 'flat', range: [1, 2], tierScale: 0.25 },
      { stat: 'bardingIntercept', kind: 'flat', range: [0.16, 0.24] },
      { stat: 'caparisonGain', kind: 'increased', range: [0.18, 0.28] },
      { stat: 'minionLife', kind: 'increased', range: [0.22, 0.34] },
      { stat: 'armor', kind: 'increased', range: [0.4, 0.58], local: true },
    ],
  },
  // SPURS OF THE IRON CATAPHRACT — rowel-wheeled cavalry riding boots that
  // grant Couched Tilt and Cantle Vault while steadying your stirrups and
  // driving your steed through massed enemy lines.
  {
    id: 'spurs_of_the_iron_cataphract', name: 'Spurs of the Iron Cataphract', baseId: 'boots_armor_evasion', weight: 55,
    minIlvl: 10,
    flavor: 'Eight-pointed star rowels forged from broken tourney lances; touch heel to flank and stone flags crack beneath the gallop.',
    lines: [
      { stat: skillGrantStat('couched_lancetilt'), kind: 'flat', range: [1, 2], tierScale: 0.25 },
      { stat: skillGrantStat('cantle_vault'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'saddleStride', kind: 'increased', range: [0.16, 0.24] },
      { stat: 'stirrupPoise', kind: 'flat', range: [0.3, 0.45] },
      { stat: 'trampleForce', kind: 'increased', range: [0.24, 0.36] },
      { stat: 'evasion', kind: 'increased', range: [0.28, 0.42], local: true },
    ],
  },
  // HOROLOGE OF BAILY & UMBRA — pocket-orrery opal talisman that teaches
  // Equinox Cadence, grants Equinox Vespers, and amplifies every Meridian
  // crossing and Totality alignment.
  {
    id: 'horologe_of_baily_and_umbra', name: 'Horologe of Baily & Umbra', baseId: 'amulet_opal', weight: 55,
    minIlvl: 8,
    flavor: 'Two counter-wound escapement wheels — one hammered from noon-gold, one cut from cold siderite — ticking loudest at the instant they eclipse.',
    lines: [
      { stat: comboStat('equinox_cadence'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: skillGrantStat('equinox_vespers'), kind: 'flat', range: [1, 2], tierScale: 0.25 },
      { stat: 'syzygyGain', kind: 'increased', range: [0.18, 0.28] },
      { stat: 'equinoxBurst', kind: 'increased', range: [0.24, 0.36] },
      { stat: 'totalityDuration', kind: 'increased', range: [0.2, 0.3] },
    ],
  },
  // CROWN OF THE TWIN APSE — pure-modifier Syzygy diadem (gated by pillarUnlocks
  // until at least one Syzygy art is unlocked) that rewards deep Solar ↔ Lunar
  // counterweight swings and etches Penumbra Marked onto struck prey.
  {
    id: 'crown_of_the_twin_apse', name: 'Crown of the Twin Apse', baseId: 'helmet_armor_es', weight: 52,
    minIlvl: 10,
    flavor: 'Observatory-wardens wore the split brass circlet to sight both horizons at once; those who lingered at rest saw nothing at all.',
    lines: [
      { stat: 'counterweightBonus', kind: 'flat', range: [0.24, 0.36] },
      { stat: 'syzygyGain', kind: 'increased', range: [0.2, 0.3] },
      { stat: 'syzygySwing', kind: 'increased', range: [0.18, 0.26] },
      { stat: 'apply_penumbra_marked', kind: 'flat', range: [0.25, 0.35] },
      { stat: 'energyShield', kind: 'increased', range: [0.32, 0.48], local: true },
    ],
  },
  // WARDIAN BELL-JAR — leaded crystal glasshouse talisman (always drop-eligible
  // because it grants Rootstock Bulb) that teaches Vernal Graft Cadence and
  // accelerates every planted Cultivar to towering Canopy maturity.
  {
    id: 'bell_jar_of_wardian', name: 'Wardian Bell-Jar', baseId: 'amulet_amber', weight: 55,
    minIlvl: 8,
    flavor: 'Six panes of leaded conservatory glass sealed over warm black peat; carry it into ash or blizzard and an orchard still wakes at your heels.',
    lines: [
      { stat: comboStat('vernal_graft'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: skillGrantStat('rootstock_bulb'), kind: 'flat', range: [1, 2], tierScale: 0.25 },
      { stat: 'cultivarGain', kind: 'increased', range: [0.18, 0.28] },
      { stat: 'cultivarGrowth', kind: 'increased', range: [0.24, 0.36] },
      { stat: 'canopyRadius', kind: 'increased', range: [0.16, 0.24] },
    ],
  },
  // SECATEURS OF THE GRAFTED BOUGH — pure-modifier Cultivar arborist gauntlets
  // (gated by pillarUnlocks until at least one Cultivar art is unlocked) that
  // add +1 active Cultivar capacity and supercharge cross-elemental Scion grafts.
  {
    id: 'secateurs_of_the_grafted_bough', name: 'Secateurs of the Grafted Bough', baseId: 'gloves_armor_poise', weight: 52,
    minIlvl: 10,
    flavor: 'Brass-riveted pruning gauntlets stained with four alchemical saps; pare back one wild shoot and four strange blossoms answer the cut.',
    lines: [
      { stat: 'cultivarCap', kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: 'scionPotency', kind: 'increased', range: [0.26, 0.38] },
      { stat: 'cultivarGain', kind: 'increased', range: [0.18, 0.28] },
      { stat: 'apply_spore_pollinated', kind: 'flat', range: [0.25, 0.35] },
      { stat: 'armor', kind: 'increased', range: [0.32, 0.48], local: true },
    ],
  },
  // MUSSCHENBROEK'S CONDENSER — foil-lined crown-glass Leyden talisman (always
  // drop-eligible because it grants Leyden Catch-Bell) that teaches Galvanic
  // Rebound Cadence and widens projectile-catching fields.
  {
    id: 'musschenbroeks_condenser', name: "Musschenbroek's Condenser", baseId: 'amulet_amber', weight: 55,
    minIlvl: 8,
    flavor: 'A stoppered phial of Leiden glass lined inside and out with beaten tin; bottle the enemy’s thunder by noon and pour it back by dusk.',
    lines: [
      { stat: comboStat('galvanic_rebound'), kind: 'flat', range: [1, 1], tierScale: 0 },
      { stat: skillGrantStat('leyden_bell'), kind: 'flat', range: [1, 2], tierScale: 0.25 },
      { stat: 'leydenGain', kind: 'increased', range: [0.18, 0.28] },
      { stat: 'catchRadius', kind: 'increased', range: [0.24, 0.36] },
      { stat: 'reboundPotency', kind: 'increased', range: [0.18, 0.28] },
    ],
  },
  // GAUNTLETS OF THE VORTEX AEGIS — pure-modifier Leyden absorber gauntlets
  // (gated by pillarUnlocks until at least one Leyden art is unlocked) that
  // expand maximum orbiting Leyden Charges by +2 and supercharge re-fires.
  {
    id: 'gauntlets_of_the_vortex_aegis', name: 'Gauntlets of the Vortex Aegis', baseId: 'gloves_armor_poise', weight: 52,
    minIlvl: 10,
    flavor: 'Open-palmed cuffs wound with braided copper busbars; every arrow and bolt snatched out of the wind spins tame around your wrists.',
    lines: [
      { stat: 'leydenCap', kind: 'flat', range: [2, 2], tierScale: 0 },
      { stat: 'reboundPotency', kind: 'increased', range: [0.26, 0.38] },
      { stat: 'spongeMitigation', kind: 'flat', range: [0.08, 0.12] },
      { stat: 'apply_aegis_sheared', kind: 'flat', range: [0.25, 0.35] },
      { stat: 'armor', kind: 'increased', range: [0.32, 0.48], local: true },
    ],
  },
];

UNIQUE_LIST.push(...ACCORD_UNIQUES);
UNIQUE_LIST.push(...EMERGENT_UNIQUES);
UNIQUE_LIST.push(...LIVING_UNIQUES);
UNIQUE_LIST.push(...REACTIVE_UNIQUES);
UNIQUE_LIST.push(...EPOCH_WEAVE_UNIQUES);
UNIQUE_LIST.push(...RELIC_UNIQUES); // THE RELIC LEGENDS (the Reliquary's chase pieces)

export const UNIQUES: Record<string, UniqueDef> =
  Object.fromEntries(UNIQUE_LIST.map(u => [u.id, u]));
