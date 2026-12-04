// ---------------------------------------------------------------------------
// THE SKILL SHOWCASE's data: one choreography for every skill, shared by the
// in-game live showcase (src/showcase/, any surface that asks) and the
// website's recorded clips (scripts/capture-skill-clips.cjs films the same
// stages through the same engine). Contract: docs/engine/skill-showcases.md.
//
// A showcase is the skill cast on a bare stage against training dummies, on
// a loop: an idle lead-in, the act, a let-go tail, then a fresh stage. The
// stage is planned from the skill's own data (its delivery, AI reach, cast
// mode and targeting); SETUPS rows cover the skills that need more.
// ---------------------------------------------------------------------------

import type { ZoneTheme } from './zones';

export const SHOWCASE_CFG = {
  /** Master switch for the live showcase (the recorder ignores it). */
  enabled: true,
  /** The engine's render size, in its hidden frame's pixels (= canvas px). */
  render: { w: 960, h: 540 },
  /** One cycle, in seconds: idle lead-in, the act, the let-go tail. */
  lead: 0.45,
  act: 4.15,
  tail: 1.4,
  /** A soft blink across the loop seam (seconds). */
  fade: { in: 0.25, out: 0.4 },
  /** The live showcase's frame rate (the recorder sets its own). */
  fps: 30,
  /** The skill level a showcase casts at when the surface names none. */
  level: 10,
  /** Cooldowns longer than this are cut to it, so a loop shows the skill
   *  more than once; banks a cast spends refill at the same pace. */
  cooldownCap: 1.0,
  /** Every stage plays from this seed (the same skill plays the same loop). */
  seed: 20260930,
  /** Seconds a warm engine waits with nothing to show before it is torn
   *  down (its realm holds a second copy of the game's data). */
  idleDisposeSec: 45,
  /** Visible stage width in world units: the frame fits the scene tightly
   *  (small surfaces are the norm); wide areas widen it up to maxSpan. */
  minSpan: 480,
  /** Close work (melee, cones) frames closer still. */
  minSpanClose: 400,
  maxSpan: 1250,
  /** An area around the hero widens the frame at most this far (radius). */
  areaFit: 240,
  /** Ring radius around a self cast that names no area of its own. */
  selfRing: 92,
  /** The stage's ground (a SHOWCASE_STAGES look). */
  stage: 'slate',
  /** The bodies the stage borrows: the target, a corpse-fed skill's body, an
   *  ally-targeted skill's companion, and a gathered swarm's size. */
  foe: 'target_dummy',
  corpse: 'zombie',
  ally: 'dire_wolf',
  throng: 10,
};

/** Stage grounds (a ZoneTheme each). A cool slate reads every element's
 *  color and the dummies' warm wood. */
export const SHOWCASE_STAGES: Record<string, ZoneTheme> = {
  slate: {
    floor: '#1d2129', grid: '#171a20', border: '#262b33', obstacle: '#2c313a', obstacleEdge: '#363c46', accent: '#8fa8d8',
    ground: { palette: ['#16191f', '#1b1f26', '#20252d', '#262b34', '#2c323c'], bias: 0.5, alpha: 0.3, scale: 1.6, speckles: 0.5 },
  },
};

/** What a skill needs beyond dummies to show itself.
 *  foe:   the primary dummy becomes this monster (its own brain and kit),
 *         bled to lifeFrac so a claim or an execute can land;
 *  prep:  another skill cast first, `presses` times, the main press `then`
 *         seconds after the last one leaves the hand (mines to detonate, a
 *         bolt to snap);
 *  hold:  seconds each press is held (claims, long channels);
 *  skip:  why there is no showcase (a scene the stage cannot hold). */
export interface ShowcaseSetup {
  foe?: { id: string; lifeFrac?: number };
  prep?: { skill: string; presses?: number; then?: number };
  hold?: number;
  skip?: string;
}

export const SHOWCASE_SETUPS: Record<string, ShowcaseSetup> = {
  tame_beast: { foe: { id: 'dire_wolf', lifeFrac: 0.4 }, hold: 3.0 },
  seize: { foe: { id: 'zombie' } },
  barbed_grapple: { foe: { id: 'zombie' } },
  iron_clinch: { foe: { id: 'zombie' } },
  earthshaker_sky_suplex: { foe: { id: 'zombie' } },
  possession: { foe: { id: 'zombie', lifeFrac: 0.25 } },
  detonate_mines: { prep: { skill: 'fire_mine', presses: 3, then: 0.5 } },
  revoke_writ: { prep: { skill: 'fulgur_writ', presses: 2, then: 0.4 } },
  focal_convergence: { prep: { skill: 'silvered_speculum', presses: 2, then: 0.35 } },
  reel_the_strings: { prep: { skill: 'iron_guignol', presses: 1, then: 0.35 } },
  crux_pirouette: { prep: { skill: 'voltaic_caryatid', presses: 1, then: 0.35 } },
  curtain_transposition: { prep: { skill: 'porcelain_manikin', presses: 1, then: 0.35 } },
  grand_orrery: { prep: { skill: 'silvered_speculum', presses: 2, then: 0.35 } },
  declination_reversal: { prep: { skill: 'siderite_lance', presses: 1, then: 0.35 } },
  couched_lancetilt: { prep: { skill: 'bridled_destrier', presses: 1, then: 0.35 } },
  parthian_salvo: { prep: { skill: 'bridled_destrier', presses: 1, then: 0.35 } },
  peytral_cleave: { prep: { skill: 'bridled_destrier', presses: 1, then: 0.35 } },
  cantle_vault: { prep: { skill: 'bridled_destrier', presses: 1, then: 0.35 } },
  thundering_hussar_charge: { prep: { skill: 'bridled_destrier', presses: 1, then: 0.4 } },
  covenant_of_the_dying_choir: { prep: { skill: 'summon_skeleton', presses: 1, then: 0.45 } },
  conclave_of_the_void_familiar: { prep: { skill: 'summon_skeleton', presses: 1, then: 0.45 } },
  grand_guignol_catenary: { prep: { skill: 'arc_conduit', presses: 2, then: 0.35 } },
  choir_of_the_linked_soul: { prep: { skill: 'summon_skeleton', presses: 1, then: 0.45 } },
  helios_panopticon_array: { prep: { skill: 'arc_conduit', presses: 2, then: 0.35 } },
  cathedral_of_living_glass: { foe: { id: 'skeleton_warrior' } },
  amber_sarcophagus: { foe: { id: 'skeleton_warrior' } },
  gilded_indictment: { foe: { id: 'skeleton_warrior' } },
  crucible_of_no_exit: { foe: { id: 'skeleton_warrior' } },
  constellation_of_driven_iron: { foe: { id: 'skeleton_warrior' }, hold: 0.8 },
  syzygy_culmination: { prep: { skill: 'heliacal_vesper', presses: 2, then: 0.35 } },
  grand_syzygy_eclipse: { prep: { skill: 'heliacal_vesper', presses: 1, then: 0.35 } },
  horologium_of_the_last_meridian: { prep: { skill: 'armillary_escapement', presses: 1, then: 0.35 } },
  world_tree_overbloom: { prep: { skill: 'rootstock_bulb', presses: 2, then: 0.35 } },
  primordial_eden_canopy: { prep: { skill: 'rootstock_bulb', presses: 2, then: 0.35 } },
  lodestar_rail_cataclysm: { prep: { skill: 'siderite_lance', presses: 1, then: 0.3 } },
  domesday_chancery: { prep: { skill: 'fulgur_writ', presses: 1, then: 0.35 } },
  archimedes_burning_heavens: { prep: { skill: 'silvered_speculum', presses: 1, then: 0.35 } },
  theatre_of_the_red_strings: { prep: { skill: 'iron_guignol', presses: 1, then: 0.35 } },
  sanctus_of_the_seven_seals: { prep: { skill: 'summon_cherub', presses: 1, then: 0.35 } },
  cambium_lash: { prep: { skill: 'rootstock_bulb', presses: 2, then: 0.35 } },
  pruning_shears: { prep: { skill: 'rootstock_bulb', presses: 2, then: 0.35 } },
  capacitor_rebound: { prep: { skill: 'spell_sponge_mantle', presses: 1, then: 0.25 } },
  recoil_piledriver: { prep: { skill: 'spell_sponge_mantle', presses: 1, then: 0.25 } },
  sovereign_discharge: { prep: { skill: 'leyden_bell', presses: 2, then: 0.35 } },
  ossuary_apotheosis: { prep: { skill: 'summon_skeleton', presses: 1, then: 0.45 }, hold: 1.4 },
  supreme_indictment: { prep: { skill: 'fulgur_writ', presses: 1, then: 0.3 } },
  shatterstep: { prep: { skill: 'frost_wall', presses: 1, then: 0.25 } },
  martyrs_ledger: { foe: { id: 'skeleton_warrior' } },
  crimson_maelstrom: { hold: 1.6 },
  aegis_of_the_last_bastion: { foe: { id: 'skeleton_warrior' }, hold: 1.4 },
  cataclysm_prism_ray: { hold: 1.6 },
  coronal_prominence: { hold: 1.6 },
  hundred_palm_nirvana: { hold: 1.6 },
  cold_snap: { prep: { skill: 'frostbolt', presses: 1, then: 0.15 } },
  // a throw needs a catch: Seize takes a zombie, Heave sends it
  heave: { foe: { id: 'zombie' }, prep: { skill: 'seize', presses: 1, then: 0.3 } },
  crushing_throw: { foe: { id: 'zombie' }, prep: { skill: 'seize', presses: 1, then: 0.3 } },
  // the weave spends banked runes: three Embers, then the working
  invocation: { prep: { skill: 'firebolt', presses: 3, then: 0.2 } },
  mimicry: { skip: 'casts only enemy arts captured through the bestiary' },
};
