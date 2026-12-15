// ---------------------------------------------------------------------------
// FACTION ONTOLOGY & ENCOUNTER DISPOSITION DATA — open, declarative diplomacy.
//
// Separates map-scale procedural war seeding (`WAR_PAIRS`) from live in-world
// actor encounter conduct across all 72+ factions:
//   - DISP_NEUTRAL (0): coexists unless provoked by stray damage / grudge.
//   - DISP_ALLY (1): coalition kin — shares alert shouts, mends, interpose
//     bodyguarding, crossfire lane spacing, and outnumbered morale counts.
//   - DISP_HOSTILE (2): fights on sight whenever awake and perceived.
//   - DISP_OPPORTUNISTIC (3): cunning highwaymen/scavengers — stays wary of
//     full-strength monster packs in NPC-vs-NPC encounters, springing ambushes
//     once a mark drops below `bloodiedFrac` HP, carries a `lootSack`, or
//     travels as civilized road prey (`freehold` / `wayfarer`). Never causes
//     passive backoff against an engaged player!
//   - DISP_PREDATORY (4): ecological food-chain — hunts prey factions while
//     `hunger` is elevated or during crepuscular dusk/dawn peaks, sating after
//     a meal so predators never depopulate entire zones endlessly.
// ---------------------------------------------------------------------------

export const DISP_NEUTRAL = 0;
export const DISP_ALLY = 1;
export const DISP_HOSTILE = 2;
export const DISP_OPPORTUNISTIC = 3;
export const DISP_PREDATORY = 4;

export type DispositionCode =
  | typeof DISP_NEUTRAL
  | typeof DISP_ALLY
  | typeof DISP_HOSTILE
  | typeof DISP_OPPORTUNISTIC
  | typeof DISP_PREDATORY;

export type ElementalPole = 'fire' | 'cold' | 'wind' | 'water' | 'earth' | 'astral';

export interface FactionOntology {
  /** Calm Holdfast toll-stands & inert markers: ALWAYS neutral both ways. */
  sanctuary?: boolean;
  /** Mechanic-barred doorless kin (RESERVED_KIN): never auto-allied by ontology tags. */
  reserved?: boolean;
  /** Biological / living inhabitants of the world (targeted by Undead). */
  living?: boolean;
  /** Mindless or imperial risen dead that assail all living interlocutors. */
  undeadUniversal?: boolean;
  /** Aristocratic / umbral death courts (allied or adjacent to death). */
  deathCourt?: boolean;
  /** Planar / abyssal / blight / flesh-horror invaders hostile to natural orders. */
  planarCorrupt?: boolean;
  /** Underworld War below-throne legion (wars with rival underworld legions unless truced). */
  hellHost?: boolean;
  /** Sacred, zealous, or anti-necromantic custodial orders. */
  sacredOrder?: boolean;
  /** Settled mortal communities, homesteads, and merchant charters. */
  civilized?: boolean;
  /** Cunning highwaymen and plunder-seekers (opportunistic third-partying). */
  opportunist?: boolean;
  /** Savage tribal warbands and raiders. */
  raider?: boolean;
  /** Symbiotic forest, bloom, root, and grove courts. */
  verdant?: boolean;
  /** Apex and pack carnivores of the wilds. */
  predator?: boolean;
  /** Grazing herds, critters, and prey stock hunted by predators. */
  herbivore?: boolean;
  /** Burrowing / eusocial arthropod or mire colonies. */
  colony?: boolean;
  /** Primordial elemental / astral manifestations. */
  elemental?: boolean;
  /** Elemental polarity — opposing poles (fire vs cold) clash on sight. */
  pole?: ElementalPole;
}

export const OPPORTUNIST_CFG = {
  /** NPC-vs-NPC third-party ambush triggers below this life fraction. */
  bloodiedFrac: 0.60,
} as const;

export const PREDATION_CFG = {
  /** Drive threshold above which `DISP_PREDATORY` hunters actively hunt prey factions. */
  hungerThreshold: 0.45,
} as const;

export const GRUDGE_CFG = {
  /** Seconds a cross-faction friendly-fire or ambush grudge holds (relative timer, zero dormancy block). */
  durationSec: 12,
  /** Earshot within which squadmates adopt a struck comrade's cross-faction grudge. */
  squadShareRadius: 340,
} as const;

/** Set-piece dormant tags that wear their true faction while un-roused and must not be
 *  pre-wiped by roaming NPC factions before the player arrives.
 *  (`toll_bandit` and `toll_fiend` are intentionally omitted here: THE TRUE-COLORS LAW
 *  protects them solely via their `sanctuary` calm factions `roadwarden_toll`/`durance_toll`.) */
export const PROTECTED_DORMANT_TAGS = new Set<string>([
  'freehold_watch',
  'ritual_cultist',
  'drove_call',
  'drove_thrall',
  'extraction_leaver',
  'extraction_leaver_resolute',
]);

/** Complete ontology classification for all 72+ registered and monster-worn factions. */
export const FACTION_ONTOLOGY: Record<string, FactionOntology> = {
  // --- Sanctuary / Calm Parley Stamps (THE TRUE-COLORS LAW) ---
  roadwarden_toll: { sanctuary: true },
  durance_toll: { sanctuary: true },
  vacant: { sanctuary: true },

  // --- Risen Dead & Death Courts ---
  undead: { undeadUniversal: true },
  marrowdrawn: { undeadUniversal: true },
  plague: { undeadUniversal: true, planarCorrupt: true },
  nightkin: { deathCourt: true },
  sarcophate: { deathCourt: true },
  gloamborn: { deathCourt: true },
  umbral: { deathCourt: true },

  // --- Planar, Abyssal, Eldritch & Corruptive Invaders ---
  demon: { planarCorrupt: true },
  breach: { planarCorrupt: true },
  abyssal: { planarCorrupt: true },
  caulborn: { planarCorrupt: true },
  eldritch: { planarCorrupt: true },
  amalgam: { planarCorrupt: true },
  flesh: { planarCorrupt: true },
  occult: { planarCorrupt: true, living: true },
  mirrorkin: { planarCorrupt: true },
  host_bhorog: { planarCorrupt: true, hellHost: true },
  host_molochai: { planarCorrupt: true, hellHost: true },
  host_morgrath: { planarCorrupt: true, hellHost: true },
  host_nyxara: { planarCorrupt: true, hellHost: true },
  host_ozrimoth: { planarCorrupt: true, hellHost: true },
  host_surtash: { planarCorrupt: true, hellHost: true },
  host_vethriss: { planarCorrupt: true, hellHost: true },
  host_vormaul: { planarCorrupt: true, hellHost: true },

  // --- Sacred, Custodial & Vigil Orders ---
  seraphic: { sacredOrder: true },
  crusade: { sacredOrder: true, living: true },
  unrusted: { sacredOrder: true, reserved: true },
  hollowborn: { sacredOrder: true },
  wax: { sacredOrder: true },

  // --- Civilized Settled Folk ---
  freehold: { civilized: true, living: true },
  compact: { civilized: true, living: true, reserved: true },

  // --- Outlaws & Cunning Opportunists ---
  bandit: { opportunist: true, living: true },
  magpie: { opportunist: true, living: true, reserved: true },
  coven: { opportunist: true, living: true },

  // --- Savage Raiders & Warbands ---
  goblin: { raider: true, living: true },
  gnoll: { raider: true, predator: true, living: true },
  beastkin: { raider: true, living: true },
  jotun: { raider: true, living: true },
  chattel: { raider: true, living: true },
  carven: { raider: true, living: true },

  // --- Verdant & Grove Courts ---
  sylvan: { verdant: true, living: true },
  bloomkin: { verdant: true, living: true },
  rootwild: { verdant: true, living: true },
  glimmerkin: { verdant: true, living: true },
  fungal: { verdant: true, living: true },
  junglekin: { verdant: true, living: true },

  // --- Wild Predators ---
  wild: { predator: true, living: true },
  predator: { predator: true, living: true },
  wyrmkin: { predator: true, living: true },
  depthkin: { predator: true, living: true },
  primeval: { predator: true, living: true },

  // --- Grazing Herds & Ecological Prey ---
  beast: { herbivore: true, living: true },
  vermin: { herbivore: true, colony: true, living: true },

  // --- Colonies & Drowned / River Courts ---
  chitin: { colony: true, living: true },
  formic: { colony: true, living: true },
  coilborn: { colony: true, living: true },
  deep: { colony: true, living: true },
  merefolk: { colony: true, living: true },
  riverbound: { colony: true, living: true },

  // --- Elemental & Astral Courts ---
  elemental: { elemental: true },
  emberkin: { elemental: true, pole: 'fire' },
  smoulder: { elemental: true, pole: 'fire', reserved: true },
  rimebound: { elemental: true, pole: 'cold' },
  sirocco: { elemental: true, pole: 'wind' },
  galekin: { elemental: true, pole: 'wind', predator: true },
  geyserkin: { elemental: true, pole: 'water' },
  starfall: { elemental: true, pole: 'astral' },
  vesperkin: { elemental: true, pole: 'astral', predator: true },
  zephyrid: { elemental: true, pole: 'wind', herbivore: true },
};
