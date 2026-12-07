# Balance farm results

Data branch: machine-written by `.github/workflows/balance-farm.yml`. Do not edit by hand.

- `latest/` the newest night: `summary.json`, `digest.md`
- `nights/<date>/` one small record per night
- `trend.jsonl` one line per night
- `state/` what the next night builds on: the search archive, measured lane costs, row snapshot

Page: https://arianna-arpg.github.io/arpg-game-world/balance/

---

# Balance farm, night of 2026-12-07

Commit [6cb2a26f5b](https://github.com/arianna-arpg/arpg-game-world/commit/6cb2a26f5bd4bf4fd44c005e3fa81cc0fe9dc18c), profile `full`. 865,714 episodes, 203.9 core-hours, 347 minutes end to end. [Run](https://github.com/arianna-arpg/arpg-game-world/actions/runs/47857044568).

## 🔴 Regressions

**Baseline `smoke` moved** on 3 gated metric(s), against the baseline of 2026-10-31:
- `ttk_parity_warrior_l5` dps_in: 5.57 → 8.77 (57%, band 45%)
- `ttk_parity_warrior_l5` life_floor_pct: 64.69 → 39.77 (39%, band 30%)
- `ttk_parity_magician_l5` life_floor_pct: 25.7 → 40.7 (58%, band 30%)
- Re-measure: `npm run sim -- baseline check --suite smoke`. If the move was intended, `baseline write` belongs in the same commit as the change.
**2069 new skill × support defect(s) since last night**: `tolling_bell|polished_quicksilver|inert`, `tolling_bell|catoptric_volley|inert`, `tolling_bell|glint_transom|inert`, `mirespume|solar_aperture|inert`, `mirespume|catoptric_volley|inert`, `mirespume|glint_transom|inert`, `bone_cage|glint_transom|inert`, `grand_battery_overdrive|observatory_array|inert`, `broadside_of_the_black_flag@bbf_riposte_and_keg|solar_aperture|inert`, `broadside_of_the_black_flag@bbf_riposte_and_keg|catoptric_volley|inert`. Forensics: `npm run sim -- matrix explain <skill> <support>`.

**⚠️ This night is incomplete: 12 planned unit(s) did not finish.** The sections below cover what ran, and the coverage table names the rest.

## What moved since last night

200 row(s) moved past their own noise and 10%. Largest first:

| row | before | after | change |
|---|---:|---:|---:|
| `skill:reel_the_strings:L40` | 38.14 | 202.33 | +431% |
| `skill:reel_the_strings:L20` | 18.94 | 91.75 | +384% |
| `skill:reel_the_strings:L10` | 13.81 | 57.1 | +314% |
| `skill:reel_the_strings:L5` | 10.83 | 38.25 | +253% |
| `skill:reel_the_strings:L1` | 9.47 | 30.27 | +220% |
| `skillvs:reel_the_strings:hunting_falcon:L20` | 13.73 | 30.91 | +125% |
| `skill:achromatic_prism:L5` | 63.43 | 0 | −100% |
| `skill:silvered_speculum:L5` | 27.11 | 0 | −100% |
| `skill:dioptric_lens:L5` | 56.8 | 0 | −100% |
| `skill:curtain_transposition:L5` | 6.28 | 0 | −100% |
| `skill:achromatic_prism:L40` | 218.9 | 0 | −100% |
| `skill:silvered_speculum:L20` | 40.34 | 0 | −100% |
| `skill:dioptric_lens:L20` | 108.5 | 0 | −100% |
| `skill:curtain_transposition:L20` | 10.14 | 0 | −100% |
| `skill:achromatic_prism:L10` | 82.82 | 0 | −100% |
| `skill:achromatic_prism:L1` | 54.29 | 0 | −100% |
| `skill:achromatic_prism:L20` | 117.23 | 0 | −100% |
| `skill:silvered_speculum:L1` | 24.83 | 0 | −100% |
| `skill:dioptric_lens:L1` | 48.98 | 0 | −100% |
| `skill:curtain_transposition:L1` | 5.86 | 0 | −100% |
| `skill:silvered_speculum:L40` | 71.06 | 0 | −100% |
| `skill:dioptric_lens:L40` | 272.29 | 0 | −100% |
| `skill:curtain_transposition:L40` | 19.64 | 0 | −100% |
| `skill:silvered_speculum:L10` | 32.23 | 0 | −100% |
| `skill:dioptric_lens:L10` | 72.99 | 0 | −100% |

## Top proposed numbers

Advisory. Nothing here has been applied, and each needs your sign-off. Each row re-measured the subject on dice the night had not seen, solved for a number through the real game, and verified it at common seeds. 16 outlier(s) did not hold up on fresh dice, or landed within 15% of their target, and were dropped.

| # | subject | change | metric: before → after | cohort target | verdict | guards |
|---:|---|---|---|---:|---|---|
| 1 | skill `shambler_horde` | `monsters.grave_shambler.explodeOnDeath`: 2.2 → 0.88 | dps_dummy: 3055.9 → 1222.4 | 218.6 | moved, closes 65% | none moved |
| 2 | skill `arclight_rain` | `skills.arclight_rain.baseDamage.physical.0`: 5 → 2 (+3 lines, ×0.4) | dps_dummy: 234 → 93.6 | 60.1 | moved, closes 81% | none moved |
| 3 | support `fire_walker` | `supports.fire_walker.mods.0.value`: 0.5 → 0.2 (+1 lines, ×0.4) | dps_dummy: 37.5 → 17 | 8.1 | moved, closes 70% | none moved |
| 4 | skill `umbral_crescent` | `skills.umbral_crescent.baseDamage.cold.0`: 13 → 5.2 (+3 lines, ×0.4) | dps_dummy: 506.7 → 202.7 | 162.2 | moved | none moved |
| 5 | skill `infernal_bombardment` | `monsters.bombard_demon.explodeOnDeath`: 1.6 → 0.64 | dps_dummy: 2624.9 → 1057.5 | 911.4 | moved | none moved |
| 6 | skill `voltaic_orb` | `skills.voltaic_orb.baseDamage.fire.0`: 7 → 2.8 (+3 lines, ×0.4) | dps_dummy: 42.7 → 17.5 | 14.7 | moved | none moved |
| 7 | skill `ferric_annulus` | `skills.ferric_annulus.baseDamage.physical.0`: 11 → 4.4 (+3 lines, ×0.4) | dps_dummy: 331.6 → 181.3 | 69.2 | moved, closes 57% | none moved |
| 8 | skill `hurricane` | `skills.hurricane.baseDamage.lightning.0`: 6 → 15 (+1 lines, ×2.5) | dps_dummy: 8.8 → 22.1 | 24 | moved | none moved |
| 9 | skill `pruning_shears` | `skills.pruning_shears.baseDamage.physical.0`: 12 → 30 (+1 lines, ×2.5) | dps_dummy: 2.1 → 5.3 | 5.9 | moved | none moved |
| 10 | skill `heliacal_vesper` | `skills.heliacal_vesper.baseDamage.fire.0`: 14 → 5.9 (+3 lines, ×0.42) | dps_dummy: 379.4 → 159.3 | 162.2 | moved | none moved |
| 11 | skill `summon_rubblekin` | `skills.rubble_nudge.baseDamage.physical.0`: 4 → 10 (+1 lines, ×2.5) | dps_dummy: 15.5 → 38.9 | 45.8 | moved, closes 77% | none moved |
| 12 | skill `meridian_sunder` | `skills.meridian_sunder.baseDamage.physical.0`: 14 → 5.6 (+5 lines, ×0.4) | dps_dummy: 783 → 408 | 249.7 | moved, closes 70% | none moved |
| 13 | support `sundering_flight` | `supports.sundering_flight.fissureTrail.damageScale`: 0.4 → 0.16 | dps_dummy: 115 → 69.3 | 41 | moved, closes 62% | none moved |
| 14 | skill `epidemic` | `skills.epidemic.baseDamage.chaos.0`: 3 → 7.5 (+1 lines, ×2.5) | dps_dummy: 1 → 2.6 | 6 | moved, closes 31% | none moved |
| 15 | monster_durability `blood_mite` | `monsters.blood_mite.base.life`: 12 → 30 | ttk_wave_mean: 1.1 → 3.3 | 3.6 | moved | none moved |

<details><summary>Repro commands</summary>

1. `npm run sim -- whatif --knob 'monsters.grave_shambler.explodeOnDeath*0.4' --scenarios skill:shambler_horde:20 --seeds 30 --base-seed 655315638`. Other dials on this metric (elasticity): cooldown -0.71, useTime -0.36. Same change at other bands: `skill:shambler_horde:5` 257.8→103.1, `skill:shambler_horde:10` 768.4→307.4, `skill:shambler_horde:40` 19394.7→7757.9
2. `npm run sim -- whatif --knob 'skills.arclight_rain.baseDamage*0.4' --scenarios skill:arclight_rain:20 --seeds 30 --base-seed 655315638`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.21, useTime 0.15. Same change at other bands: `skill:arclight_rain:5` 152.6→61, `skill:arclight_rain:10` 185.2→74.1, `skill:arclight_rain:40` 347.8→139.1
3. `npm run sim -- whatif --knob 'supports.fire_walker.mods*0.4' --scenarios socketed:flickerstep:fire_walker:20 --seeds 30 --base-seed 655315638`
4. `npm run sim -- whatif --knob 'skills.umbral_crescent.baseDamage*0.4' --scenarios skill:umbral_crescent:20 --seeds 30 --base-seed 655315638`. Other dials on this metric (elasticity): baseDamage 1, manaCost -0.91, useTime -0.03. Same change at other bands: `skill:umbral_crescent:5` 265.5→106.2, `skill:umbral_crescent:10` 346.1→138.5, `skill:umbral_crescent:40` 920.4→368.1
5. `npm run sim -- whatif --knob 'monsters.bombard_demon.explodeOnDeath*0.4' --scenarios skill:infernal_bombardment:20 --seeds 30 --base-seed 655315638`. Other dials on this metric (elasticity): cooldown -0.77. Same change at other bands: `skill:infernal_bombardment:5` 239.9→98.4, `skill:infernal_bombardment:10` 685.8→278.2, `skill:infernal_bombardment:40` 15916.7→6385.3
6. `npm run sim -- whatif --knob 'skills.voltaic_orb.baseDamage*0.4' --scenarios skill:voltaic_orb:1 --seeds 30 --base-seed 655315638`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.78. Same change at other bands: `skill:voltaic_orb:5` 45.3→18.3, `skill:voltaic_orb:10` 50.7→20.4, `skill:voltaic_orb:20` 58.9→23.5, `skill:voltaic_orb:40` 77.8→31.2
7. `npm run sim -- whatif --knob 'skills.ferric_annulus.baseDamage*0.4' --scenarios skill:ferric_annulus:20 --seeds 30 --base-seed 655315638`. Other dials on this metric (elasticity): baseDamage 0.76, cooldown -0.22, useTime -0.06. Same change at other bands: `skill:ferric_annulus:5` 203.4→87.5, `skill:ferric_annulus:10` 256.9→124, `skill:ferric_annulus:40` 596.1→385.2
8. `npm run sim -- whatif --knob 'skills.hurricane.baseDamage*2.5' --scenarios skill:hurricane:1 --seeds 30 --base-seed 655315638`. Other dials on this metric (elasticity): baseDamage 1. Same change at other bands: `skill:hurricane:5` 9.7→24.2, `skill:hurricane:10` 10.8→27.1, `skill:hurricane:20` 12.6→31.4, `skill:hurricane:40` 16.6→41.5
9. `npm run sim -- whatif --knob 'skills.pruning_shears.baseDamage*2.5' --scenarios skill:pruning_shears:20 --seeds 30 --base-seed 655315638`. Other dials on this metric (elasticity): cooldown -1.2, baseDamage 1. Same change at other bands: `skill:pruning_shears:5` 1.6→4, `skill:pruning_shears:10` 1.8→4.6, `skill:pruning_shears:40` 4.4→11
10. `npm run sim -- whatif --knob 'skills.heliacal_vesper.baseDamage*0.42' --scenarios skill:heliacal_vesper:20 --seeds 30 --base-seed 655315638`. Other dials on this metric (elasticity): baseDamage 1, manaCost -0.94. Same change at other bands: `skill:heliacal_vesper:5` 206.4→86.7, `skill:heliacal_vesper:10` 263.3→110.6, `skill:heliacal_vesper:40` 722.7→303.6
11. `npm run sim -- whatif --knob 'skills.rubble_nudge.baseDamage*2.5' --scenarios skill:summon_rubblekin:20 --seeds 30 --base-seed 655315638`. Other dials on this metric (elasticity): useTime -0.11. Same change at other bands: `skill:summon_rubblekin:5` 4.9→12.4, `skill:summon_rubblekin:10` 8.2→20.6, `skill:summon_rubblekin:40` 41.9→104.7
12. `npm run sim -- whatif --knob 'skills.meridian_sunder.baseDamage*0.4' --scenarios skill:meridian_sunder:40 --seeds 30 --base-seed 655315638`. Other dials on this metric (elasticity): baseDamage 0.8, useTime -0.77. Same change at other bands: `skill:meridian_sunder:5` 276.6→144.1, `skill:meridian_sunder:10` 337.2→175.7, `skill:meridian_sunder:20` 437.3→227.9
13. `npm run sim -- whatif --knob 'supports.sundering_flight.fissureTrail.damageScale*0.4' --scenarios socketed:ice_spear:sundering_flight:20 --seeds 30 --base-seed 655315638`
14. `npm run sim -- whatif --knob 'skills.epidemic.baseDamage*2.5' --scenarios skill:epidemic:20 --seeds 30 --base-seed 655315638`. Other dials on this metric (elasticity): cooldown -1.26, baseDamage 1. Same change at other bands: `skill:epidemic:5` 1→2.6, `skill:epidemic:10` 1→2.6, `skill:epidemic:40` 1→2.6
15. `npm run sim -- whatif --knob 'monsters.blood_mite.base.life*2.5' --scenarios duel:geared_magician_l5:blood_mite:5 --seeds 30 --base-seed 655315638`. Other dials on this metric (elasticity): base.life 0.7, base.moveSpeed 0.33. Same change at other bands: `duel:geared_magician_l10:blood_mite:10` 1.2→3.6, `duel:geared_magician_l20:blood_mite:20` 1.8→3.7, `duel:geared_magician_l40:blood_mite:40` 1.9→3.8

Run from commit `6cb2a26f5bd4bf4fd44c005e3fa81cc0fe9dc18c`.
</details>

Too noisy to call: class `firebrand`, skill `backstab`, support `septic_bargain`. The solved number moved each by less than its own seed-to-seed spread, so these need a calmer rig or more seeds before they mean anything.

### Combinations that run away

Confirmed on fresh dice at 20 times or more what their parts predict. A number this far out usually means damage feeding itself, so no single number fixes it: each needs a call on whether the feedback should be bounded.

- `class:sentinel + support:unleash + support:scattered_cascade + support:summon_phantasm`: measured 4.7e+8 damage per second, its parts predict 1054.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzZW50aW5lbCIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJjb21idXN0aW9uX3N0cmlrZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInVubGVhc2giLCJzZWFyaW5nX2hlYXQiLCJzY2F0dGVyZWRfY2FzY2FkZSJdfSx7ImlkIjoibGlnaHRuaW5nX2JsYXN0IiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImF6dXJlX2hhcnZlc3QiLCJ2aWN0b3JzX3RlbXBvIiwic3VtbW9uX3BoYW50YXNtIl19LHsiaWQiOiJ0aHVuZGVyY2xhcCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsZWVkX2NoYW5jZSIsInZpY3RvcnNfdGVtcG8iLCJtYWRkZXJpbmciXX0seyJpZCI6ImdleXNlcl9zdGVwIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJkZWxpYmVyYXRlX3J1aW4iLCJkZWF0aHNfZG9vciJdfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTc5MzkzOTkxNywidW5pcXVlcyI6eyJhbXVsZXQiOiJtb3VybmluZ19iZWxsIn19:spar --seeds 30 --base-seed 655315638`</details>
- `class:berserker + primary:orbital_blades + support:thoughtburn + support:unleash`: measured 1.6e+8 damage per second, its parts predict 13731.5. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoib3JiaXRhbF9ibGFkZXMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJyaW5naW5nX3JlcG9ydCIsImNhc3Rfb25fb3ZlcmNoYXJnZSJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJnaWFudHNiYW5lIiwidGhvdWdodGJ1cm4iXX0seyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZmxlZXRmb290IiwicG9seXBob255Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjg2OTc4ODUxNywidW5pcXVlcyI6eyJnbG92ZXMiOiJnYWxld3JpZ2h0cyJ9fQ:spar --seeds 30 --base-seed 655315638`</details>
- `class:berserker + unique:cinderstep + support:thoughtburn + support:unleash`: measured 2.0e+7 damage per second, its parts predict 20656.8. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoic3Rvcm1fY2FsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInNwZWxsX2Nhc2NhZGUiLCJzdGVhZHlfbmVydmUiLCJmZXZlcmVkX2hhbmRzIiwiY2FzdF9vbl9oaWdoX3JvbGwiXSwibGltYiI6MX0seyJpZCI6ImNvbWJ1c3Rpb25fc3RyaWtlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsic2Vpc21pY19tYXJjaCIsImFjY2VsZXJhdGVkIiwidW5sZWFzaCIsInNjYXR0ZXJlZF9jYXNjYWRlIl19LHsiaWQiOiJmbGFtZV9ibGFzdCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZ2lhbnRzYmFuZSIsInRob3VnaHRidXJuIl19LHsiaWQiOiJyZXB1bHNvcl9iZWFjb24iLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImZsZWV0Zm9vdCIsInBvbHlwaG9ueSJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6IndhcmQiLCJnZWFyIjoicmFyZSIsImdzIjo4Njk3ODg1MTcsInVuaXF1ZXMiOnsiYm9vdHMiOiJjaW5kZXJzdGVwIn19:spar --seeds 30 --base-seed 655315638`</details>
- `class:resonator + support:accelerando + primary:grit_stance + support:unleash`: measured 1.9e+7 damage per second, its parts predict 27121.2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJhY2NlbGVyYW5kbyIsIm9yYml0YWxfc3dlZXAiXX0seyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZmxlZXRmb290Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjo4Njk3ODg1MTcsInVuaXF1ZXMiOnsiYmVsdCI6InBhbGVfYmFyZ2FpbiIsInJpbmcxIjoiY29hbF9yZW1lbWJlcmVkIn19:spar --seeds 30 --base-seed 655315638`</details>
- `class:wallwright + support:unleash + primary:mark + support:seismic_march`: measured 7206350.9 damage per second, its parts predict 19085.5. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ3YWxsd3JpZ2h0IiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJibG9vZF9wcmljZSIsInNwZW50YmFuZSJdfSx7ImlkIjoiaWduaXRlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsicGx1c19maXJlIl0sImxpbWIiOjB9LHsiaWQiOiJ2ZW5vbV9ib2x0IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiZXh0ZXJtaW5hdG9yIl19LHsiaWQiOiJjb21idXN0aW9uX3N0cmlrZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNlaXNtaWNfbWFyY2giLCJjcm93ZF9mYXZvciIsInVubGVhc2giLCJhdXN0ZXJpdHkiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjEyMDEwODI2NjYsInVuaXF1ZXMiOnsiYW11bGV0Ijoicm91bmRlbGF5In19:spar --seeds 30 --base-seed 655315638`</details>
- `class:berserker + primary:orbital_blades + unique:cinderstep + support:unleash`: measured 4938387.2 damage per second, its parts predict 21448.2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoib3JiaXRhbF9ibGFkZXMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJyaW5naW5nX3JlcG9ydCIsImNhc3Rfb25fb3ZlcmNoYXJnZSJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJnaWFudHNiYW5lIiwic2llZ2VicmVha2VyIl19LHsiaWQiOiJyZXB1bHNvcl9iZWFjb24iLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImZsZWV0Zm9vdCIsInBvbHlwaG9ueSJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6IndhcmQiLCJnZWFyIjoicmFyZSIsImdzIjo4Njk3ODg1MTcsInVuaXF1ZXMiOnsiYm9vdHMiOiJjaW5kZXJzdGVwIiwiZ2xvdmVzIjoiZ2FsZXdyaWdodHMifX0:spar --seeds 30 --base-seed 655315638`</details>
- `class:warlord + support:summon_phantasm + support:refraction + unique:roundelay`: measured 24789.5 damage per second, its parts predict 344.4. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ3YXJsb3JkIiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImNpdGFkZWxfb2ZfcmFpc2VkX3N0b25lIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsib3N0aW5hdG8iLCJjYXN0X29uX2NyaXQiLCJlcGhlbWVyYWwiLCJzdW1tb25fcGhhbnRhc20iXSwibGltYiI6MX0seyJpZCI6InN1cmdld2luZCIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJjdXR0aHJvYXQiXX0seyJpZCI6ImRvb21icmFuZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImNhc3Rfb25fcG9pc29uIiwic3Bpcml0X3RvdGVtIiwicGFsbGlkX3RvdWNoIl19LHsiaWQiOiJjcnVjaWJsZV9vZl9ub19leGl0IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsicmVmcmFjdGlvbiIsImVwaWRlbWljIl0sImxpbWIiOjF9XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoibGlmZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjI4MjkwNTUyNywidW5pcXVlcyI6eyJhbXVsZXQiOiJyb3VuZGVsYXkiLCJnbG92ZXMiOiJmYXVsdGxpbmVfZ3JpcHMifX0:spar --seeds 30 --base-seed 655315638`</details>
- `class:firebrand + unique:squallstep + support:pallid_touch + support:crescendo`: measured 166.5 damage per second, its parts predict 5.4. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmaXJlYnJhbmQiLCJsdmwiOjEwLCJza2lsbHMiOlt7ImlkIjoibWFudHJhX3N0cmlrZSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJjYXN0X29uX2tpbGwiLCJjYXJyaWVyX3N0cmFpbiIsIm9wcG9ydHVuaXN0Il0sImxpbWIiOjF9LHsiaWQiOiJyZW5ldyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImNhc3Rfb25fZGFtYWdlX3Rha2VuIiwiY2FzdF9vbl9jcml0Il19LHsiaWQiOiJjaW5kZXJfc3dhcm0iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJwYWxsaWRfdG91Y2giLCJodW50ZXJzX21vbWVudHVtIiwiYmxvb2RfcHJpY2UiXX0seyJpZCI6ImFlZ2lzX3dhcmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzY2F0dGVyZWRfY2FzY2FkZSIsImNyZXNjZW5kbyIsIm5vX21hbnNfbGFuZCIsImxpbWJyZWF2ZXIiXSwibGltYiI6MH1dLCJvZmYiOiJjcml0IiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjIwMzE1NDQzNDMsInVuaXF1ZXMiOnsiY2hlc3QiOiJhZWdpc19vZl90aGVfZHJvd25lZCIsImxlZ3MiOiJzcXVhbGxzdGVwIn19:spar --seeds 30 --base-seed 655315638`</details>
- `class:summoner + support:putrefaction + support:creeping_fumes + support:poison_chance`: measured 96.1 damage per second, its parts predict 3.9. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzdW1tb25lciIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJkZXRvbmF0ZV9taW5lcyIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJlbWJhcmdvIiwic2xvd19tYXRjaCJdfSx7ImlkIjoiZG9vbWJyYW5kIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiZnJhZ21lbnRhdGlvbiIsImd1YXJkZWRfY2FzdGluZyIsInB1dHJlZmFjdGlvbiIsImNsYW1vciJdfSx7ImlkIjoid2FyX2NoYW50IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiY3JlZXBpbmdfZnVtZXMiLCJtYWRkZW5pbmdfbWlhc21hIiwicml0YXJkYW5kbyJdLCJsaW1iIjoxfSx7ImlkIjoiY2luZGVyX3N3YXJtIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbInBvaXNvbl9jaGFuY2UiLCJhY2NlbGVyYXRlZCIsInNsb3dfYnVybiJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjE0NDg5NDc5MTYsInVuaXF1ZXMiOnsiYm9vdHMiOiJmbGVldGZlYXRoZXIiLCJjaGVzdCI6Imdyb3VuZGVkX2xhdHRpY2UifX0:spar --seeds 30 --base-seed 655315638`</details>
- `class:cryomancer + support:building_rhythm + support:time_fuse + support:ostinato`: measured 49.7 damage per second, its parts predict 1.8. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJjcnlvbWFuY2VyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoiZXhwb3NlX3dlYWtuZXNzIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJ0aW1lX2Z1c2UiLCJvc3RpbmF0byJdLCJsaW1iIjowfSx7ImlkIjoibWFyayIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiYmxvb2RfdG9sbCIsImJ1aWxkaW5nX3JoeXRobSJdfSx7ImlkIjoiaW1wZXJpb3VzX2JhcnJhZ2UiLCJyYXJpdHkiOiJtYWdpYyIsIm92ZXIiOjF9LHsiaWQiOiJhbGFybV9yZWVrIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJub19tYW5zX2xhbmQiLCJib25kYnJlYWtlciJdfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJsaWZlIiwiZ2VhciI6InJhcmUiLCJncyI6MjM5Nzc0MjY5fQ:spar --seeds 30 --base-seed 655315638`</details>

### Flagged for your decision

The numbers an author would reach for did not move these enough. They are not proposals: each needs a call on whether the mechanic is right, and none has been touched.

- support `orbital_sweep`: The numbers an author would reach for barely move this: supports.orbital_sweep.mods[stat=damage].value ×2.5 closes 1%; supports.orbital_sweep.mods ×2.5 closes 1%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- skill_assist `carapace_of_the_chitin_queen`: The numbers an author would reach for barely move this: skills.carapace_of_the_chitin_queen.effects.2.amount & skills.carapace_of_the_chitin_queen.effects.3.mods ×0.4 closes 5%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `chronomancer`: The numbers an author would reach for barely move this: skills.stasis_lock.baseDamage ×2.5 closes 10%; classes.chronomancer.attributes ×2.5 closes 1%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- skill `surgical_strike`: The numbers an author would reach for barely move this: skills.surgical_strike.baseDamage ×2.5 closes 19%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `trapper`: The numbers an author would reach for barely move this: skills.caltrops.baseDamage ×1 closes 0%; skills.aftershock_snare.baseDamage ×1 closes 0%; skills.caltrops.baseDamage & skills.aftershock_snare.baseDamage ×1 closes 0%; classes.trapper.attributes ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `hivecaller`: The numbers an author would reach for barely move this: classes.hivecaller.attributes ×2.5 closes 9%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `proc_vaporize`: The numbers an author would reach for barely move this: affixes.proc_vaporize.tiers.*.ranges ×2.5 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `gauge_chord_cast_speed`: The numbers an author would reach for barely move this: affixes.gauge_chord_cast_speed.tiers.*.ranges ×2.5 closes 1%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `apply_poison`: The numbers an author would reach for barely move this: affixes.apply_poison.tiers.*.ranges ×0.42 closes 13%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `hybrid_armor_dot`: The numbers an author would reach for barely move this: affixes.hybrid_armor_dot.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.

## Outliers

443 rows sit far from their cohort (log-scale median and MAD, z ≥ 3 and a ratio past 1.8× or 0.55×), 17 of them new tonight. Warned rows and zero rows never enter a cohort.

| | kind | subject | metric | value | cohort median | ratio | z | cohort |
|---|---|---|---|---:|---:|---:|---:|---|
|  | support | `orbital_sweep` | output_multiplier | 0.1 | 1 | 0.11× | -39 | supports · effective hosts |
|  | support | `fire_walker` | output_multiplier | 5.2 | 1 | 5.06× | 28.4 | supports · effective hosts |
|  | support | `sundering_flight` | output_multiplier | 3.1 | 1 | 3.01× | 19.3 | supports · effective hosts |
|  | support | `galvanic_refirer` | output_multiplier | 0.4 | 1 | 0.41× | -15.6 | supports · effective hosts |
|  | affix | `apply_poison` | dps_out | 164.2 | 83.8 | 11.62× | 14.1 | L20 · warrior · affix output |
|  | monster_threat | `brood_matron` | dps_in | 0 | 17.1 | 0× | -12.7 | L25 · magician · body |
|  | support | `austerity` | output_multiplier | 0.5 | 1 | 0.5× | -12.1 | supports · effective hosts |
|  | monster_threat | `altar_taper` | dps_in | 0 | 17.1 | 0× | -12 | L25 · magician · body |
|  | affix | `hybrid_armor_poise` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `proc_vaporize` | dps_out | 178.4 | 193.5 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `ailment_magnitude` | dps_out | 69.6 | 75.2 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `gauge_chord_cast_speed` | dps_out | 178.6 | 193.5 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `gloam_shroud` | dps_out | 77.7 | 83.8 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `hybrid_armor_dot` | dps_out | 146.3 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `hybrid_armor_life` | dps_out | 77 | 83.8 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `sinter_slag` | dps_out | 146.3 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `armor_flat` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `attr_dexterity` | dps_out | 143.4 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `proc_shatterplate` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `area_avoidance` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `armor_pct` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `apply_bleed` | dps_out | 209.7 | 153.6 | 6.37× | 10.6 | L20 · warrior · affix output |
|  | support | `alternating_strikes` | output_multiplier | 1.9 | 1 | 1.82× | 10.5 | supports · effective hosts |
|  | support | `septic_bargain` | output_multiplier | 0.6 | 1 | 0.55× | -10.5 | supports · effective hosts |
|  | class | `chronomancer` | kill_rate | 0 | 0.5 | 0.02× | -10.4 | L40 · geared · pressure · kill_rate |

<details><summary>Re-measure any of these</summary>

- orbital_sweep: `npm run sim -- run --refs socketed:avalanche:orbital_sweep:20 --seeds 10`
- fire_walker: `npm run sim -- run --refs socketed:flickerstep:fire_walker:20 --seeds 10`
- sundering_flight: `npm run sim -- run --refs socketed:ice_spear:sundering_flight:20 --seeds 10`
- galvanic_refirer: `npm run sim -- run --refs socketed:haymaker:galvanic_refirer:20 --seeds 10`
- apply_poison: `npm run sim -- run --refs affix:warrior:20:helmet:apply_poison:5352222:spar --seeds 10`
- brood_matron: `npm run sim -- run --refs threat:starter_magician_l25:brood_matron:25 --seeds 10`
- austerity: `npm run sim -- run --refs socketed:sirocco_ring:austerity:20 --seeds 10`
- altar_taper: `npm run sim -- run --refs threat:starter_magician_l25:altar_taper:25 --seeds 10`
- hybrid_armor_poise: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_poise:5352222:spar --seeds 10`
- proc_vaporize: `npm run sim -- run --refs affix:warrior:20:gloves:proc_vaporize:10397677:spar --seeds 10`
- ailment_magnitude: `npm run sim -- run --refs affix:warrior:20:amulet:ailment_magnitude:5352222:spar --seeds 10`
- gauge_chord_cast_speed: `npm run sim -- run --refs affix:warrior:20:gloves:gauge_chord_cast_speed:10397677:spar --seeds 10`
- gloam_shroud: `npm run sim -- run --refs affix:warrior:20:helmet:gloam_shroud:5352222:spar --seeds 10`
- hybrid_armor_dot: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_dot:10397677:spar --seeds 10`
- hybrid_armor_life: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_life:5352222:spar --seeds 10`
- sinter_slag: `npm run sim -- run --refs affix:warrior:20:helmet:sinter_slag:10397677:spar --seeds 10`
- armor_flat: `npm run sim -- run --refs affix:warrior:20:helmet:armor_flat:10397677:spar --seeds 10`
- attr_dexterity: `npm run sim -- run --refs affix:warrior:20:helmet:attr_dexterity:10397677:spar --seeds 10`
- proc_shatterplate: `npm run sim -- run --refs affix:warrior:20:helmet:proc_shatterplate:10397677:spar --seeds 10`
- area_avoidance: `npm run sim -- run --refs affix:warrior:20:helmet:area_avoidance:10397677:spar --seeds 10`
- armor_pct: `npm run sim -- run --refs affix:warrior:20:helmet:armor_pct:10397677:spar --seeds 10`
- apply_bleed: `npm run sim -- run --refs affix:warrior:20:helmet:apply_bleed:10397677:spar --seeds 10`
- alternating_strikes: `npm run sim -- run --refs socketed:tempest_gathering:alternating_strikes:20 --seeds 10`
- septic_bargain: `npm run sim -- run --refs socketed:backdraft:septic_bargain:20 --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:40:geared --seeds 10`

</details>

## Build search

43,223 candidates tonight (11,010 refused by the real gates), 3,027,617 over 39 night(s). The archive holds 1439 elite rows; 1425 were re-measured on this commit. Tried so far in a legal build: 39 of 39 classes, 742 of 742 primarys, 770 of 770 skills, 546 of 546 supports, 61 of 61 uniques.

| band | objective | build (top factors) | value | × band median | repro |
|---|---|---|---:|---:|---|
| L5 | offense | `class:magician` `off:crit` `def:evasion` `gear:rare` `skill:squall_rune` | 204383 | 5451.5× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6InNxdWFsbF9ydW5lIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJodW50ZXJzX21vbWVudHVtIl19LHsiaWQiOiJzdG9ybWJpbmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJ0ZW1wZXN0X3JhbmdlIiwic3F1YXJlX3NpZ2lsIl19LHsiaWQiOiJlbWJlcmJpbmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJmcmFnbWVudGF0aW9uIiwiYWNjZWxlcmFuZG8iLCJibG9vZF90b2xsIl19LHsiaWQiOiJpY2Vfc2hhcmRzIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsiZm9ya2luZyIsIm1vdW50aW5nX2ZyZW56eSIsInBhcnRpbmdfanVkZ2VtZW50Iiwic3VuZGVyaW5nX2ZsaWdodCJdfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJldmFzaW9uIiwiZ2VhciI6InJhcmUiLCJncyI6NDY1Nzk5NjA3LCJ1bmlxdWVzIjp7Imdsb3ZlcyI6InRpdGFuc19ncmFzcCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ --seeds 8 --base-seed 788969545`</details> |
| L5 | offense | `class:magician` `off:speed` `def:none` `gear:rare` `skill:creeping_frost` | 186175.8 | 4965.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6ImNyZWVwaW5nX2Zyb3N0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJwYWxsaWRfdG91Y2giXX0seyJpZCI6InN0b3JtYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInRlbXBlc3RfcmFuZ2UiLCJzcXVhcmVfc2lnaWwiXX0seyJpZCI6ImVtYmVyYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImZyYWdtZW50YXRpb24iLCJhY2NlbGVyYW5kbyIsImJsb29kX3RvbGwiXX0seyJpZCI6ImljZV9zaGFyZHMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmb3JraW5nIiwibW91bnRpbmdfZnJlbnp5IiwicGFydGluZ19qdWRnZW1lbnQiLCJzdW5kZXJpbmdfZmxpZ2h0Il19XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJub25lIiwiZ2VhciI6InJhcmUiLCJncyI6NDY1Nzk5NjA3LCJ1bmlxdWVzIjp7Imdsb3ZlcyI6InRpdGFuc19ncmFzcCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ --seeds 8 --base-seed 788969545`</details> |
| L5 | clear | `class:flagellant` `off:crit` `def:armor` `gear:rare` `skill:doom_bell` | 6 | 23.5× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmbGFnZWxsYW50IiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ3aWxkX2FiYW5kb24iLCJjcm93ZF9mYXZvciJdfSx7ImlkIjoidHJhbnNncmVzc2lvbiIsInJhcml0eSI6Im1hZ2ljIn1dLCJvZmYiOiJjcml0IiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjo5MzI2MjM3MjF9 --seeds 8 --base-seed 3883107592`</details> |
| L5 | clear | `class:resonator` `off:speed` `def:none` `gear:rare` `skill:verdict` | 2.9 | 11.5× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjUsInNraWxscyI6W3siaWQiOiJ2ZXJkaWN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ2b2lkcmVuZCIsImNhc3Rfb25fZmxhd2xlc3MiXSwibGltYiI6MX0seyJpZCI6ImNvbnNlY3JhdGlvbiIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInRhdXRfd2lyZSIsIndoaXJsaW5nX3NpZ2lsIl0sImxpbWIiOjB9LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxfSx7ImlkIjoidHJhbnNmaXhpbmdfZ2F6ZSIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZnJlZXplX2NoYW5jZSJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjM3NzkyODUyOSwidW5pcXVlcyI6eyJnbG92ZXMiOiJ0aXRhbnNfZ3Jhc3AiLCJoZWxtZXQiOiJncmF2ZWJsb29tIn19 --seeds 8 --base-seed 1348564923`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:gather_the_dead` | 98170.5 | 2372.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJnYXRoZXJfdGhlX2RlYWQiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiY29ycHNlX3dhZ29uIiwiaGl2ZWJvcm4iXX0seyJpZCI6InN1bW1vbl9zY2FyZWNyb3ciLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ0aXRhbmljIiwiYWxhY3JpdHkiLCJzbGlwc3RyZWFtIl19LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJkZXNwZXJhdGlvbiJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTgyOTU0NzkyNiwidW5pcXVlcyI6eyJjaGVzdCI6InRoZV91bm1vdmVkIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 2910090481`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:purity_of_fire` | 93428.9 | 2258.2× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJwdXJpdHlfb2ZfZmlyZSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJ3YXJkaW5nX2ZsZXNoIl19LHsiaWQiOiJzdW1tb25fc2NhcmVjcm93IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsidGl0YW5pYyIsImFsYWNyaXR5Iiwic2xpcHN0cmVhbSJdfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZGVzcGVyYXRpb24iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjE4Mjk1NDc5MjYsInVuaXF1ZXMiOnsiY2hlc3QiOiJ0aGVfdW5tb3ZlZCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ --seeds 8 --base-seed 2910090481`</details> |
| L10 | clear | `class:skald` `off:damage` `def:ward` `gear:rare` `skill:bone_cage` | 6 | 25.2× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJza2FsZCIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJib25lX2NhZ2UiLCJyYXJpdHkiOiJyYXJlIn0seyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbIm1lYXN1cmVkX2JsYWRlIl19LHsiaWQiOiJrZWVuaW5nX3NocmllayIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInNxdWFyZV9zaWdpbCJdfSx7ImlkIjoiZnVyb3IiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJwb3RlbmN5Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjE0ODI3NDM1MjV9 --seeds 8 --base-seed 1961002981`</details> |
| L10 | clear | `class:warlord` `off:speed` `def:ward` `gear:rare` `skill:blood_mortgage` | 6 | 25.2× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJ3YXJsb3JkIiwibHZsIjoxMCwic2tpbGxzIjpbeyJpZCI6ImJsb29kX21vcnRnYWdlIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImFjY2VsZXJhdGVkIl0sImxpbWIiOjB9LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJtZWFzdXJlZF9ibGFkZSJdfSx7ImlkIjoiZGlzc29uYW5jZSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJhbGFjcml0eSJdLCJsaW1iIjowfSx7ImlkIjoiaWNlX3NoYXJkcyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInJlZ2ljaWRlIiwic3VuZGVyaW5nX2ZsaWdodCIsInBsdXNfY29sZCIsInVtYnJhbF9wb3dlciJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjM2Nzc3MzYyMCwidW5pcXVlcyI6eyJib290cyI6IndhbmRlcmVyc193YWtlIiwicmluZzEiOiJzaGFyZWRfY3VwIn19 --seeds 8 --base-seed 1141705925`</details> |
| L20 | offense | `class:sentinel` `off:damage` `def:evasion` `gear:rare` `skill:head_of_steam` | 603393.1 | 10752.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJzZW50aW5lbCIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJoZWFkX29mX3N0ZWFtIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsic2xvd19idXJuIiwiYWNjZWxlcmF0ZWQiLCJlZmZpY2llbmN5Il19LHsiaWQiOiJ2ZW5vbV9ib2x0IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Mn0seyJpZCI6InN1bW1vbl9ib25lX2dvbGVtIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbInN0ZWFkeV9uZXJ2ZSIsIm1hcnJvd2JvdW5kX3ZpZ29yIiwidmlvbGVudF9hcnJpdmFsIl0sImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJvdmVyY2hhcmdlIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjgyNDY2NzQ5OSwidW5pcXVlcyI6eyJhbXVsZXQiOiJtb3VybmluZ19iZWxsIiwiaGVsbWV0IjoiY2luZGVydmlnaWwifX0 --seeds 8 --base-seed 1527142950`</details> |
| L20 | offense | `class:guardian` `off:damage` `def:ward` `gear:rare` `skill:combustion_strike` | 570916.2 | 10173.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJndWFyZGlhbiIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJjb21idXN0aW9uX3N0cmlrZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNyb3dkX2Zhdm9yIiwic2hvY2tfY2hhbmNlIiwiY2FzY2FkZSJdfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIiwidGl0YW5pYyIsInBvbHlwaG9ueSJdLCJsaW1iIjowfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZW50cm9waWNfYmxvb20iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTY0NjI1NDAxMiwidW5pcXVlcyI6eyJoZWxtZXQiOiJncmF2ZWJsb29tIn19 --seeds 8 --base-seed 3990816566`</details> |
| L20 | clear | `class:juggernaut` `off:speed` `def:none` `gear:rare` `skill:doom_bell` | 6 | 20.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNoYXR0ZXJnbGFzcyJdfSx7ImlkIjoiYmVja29uX3BhbGV3aXNwcyIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJtb3VudGluZ19mcmVuenkiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfSx7ImlkIjoiY29uc2VjcmF0aW9uIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsibWFkZGVuaW5nX21pYXNtYSIsImF1c3Rlcml0eSJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMDc0MjAxNzksInVuaXF1ZXMiOnsiYW11bGV0Ijoicm91bmRlbGF5In19 --seeds 8 --base-seed 1632214430`</details> |
| L20 | clear | `class:juggernaut` `off:speed` `def:none` `gear:rare` `skill:doom_bell` | 6 | 20.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNoYXR0ZXJnbGFzcyJdfSx7ImlkIjoiYmVja29uX3BhbGV3aXNwcyIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJtb3VudGluZ19mcmVuenkiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfSx7ImlkIjoiY29uc2VjcmF0aW9uIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsibWFkZGVuaW5nX21pYXNtYSIsImF1c3Rlcml0eSJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMDc0MjAxNzl9 --seeds 8 --base-seed 1632214430`</details> |
| L40 | offense | `class:falconer` `off:speed` `def:armor` `gear:rare` `skill:mark` | 980378 | 6203.7× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmYWxjb25lciIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJtYXJrIiwicmFyaXR5IjoibGVnZW5kYXJ5In0seyJpZCI6InN0b3JtX2NhbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJyZW1uYW50X2NvbmR1aXQiLCJ1bWJyYWxfcG93ZXIiLCJzdGF0aWNfYnVpbGR1cCIsInNhbmN0YWxfY2F1dGVyeSJdLCJsaW1iIjowfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIl0sImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJjcmVzY2VuZG8iXX1dLCJvZmYiOiJzcGVlZCIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTk2NDI3NzgwLCJ1bmlxdWVzIjp7ImNoZXN0IjoiZHVlbGlzdHNfbGVkZ2VyIiwicmluZzEiOiJzaGFyZWRfY3VwIn19 --seeds 8 --base-seed 3765405742`</details> |
| L40 | offense | `class:warrior` `off:damage` `def:ward` `gear:rare` `skill:mark` | 952246.9 | 6025.7× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJ3YXJyaW9yIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyfSx7ImlkIjoibGl2aW5nX2JhcnJhZ2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIl0sImxpbWIiOjF9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJkZXNwZXJhdGlvbiJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6IndhcmQiLCJnZWFyIjoicmFyZSIsImdzIjoxMTE4NTExMjY3fQ --seeds 8 --base-seed 1499887078`</details> |
| L40 | clear | `class:breaker` `off:damage` `def:evasion` `gear:rare` `skill:purity_of_elements` | 6 | 21.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJicmVha2VyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6InB1cml0eV9vZl9lbGVtZW50cyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImRlc3BlcmF0ZV9tZWFzdXJlcyIsInVwcm9vdGVyIiwiZWZmaWNpZW5jeSIsIm92ZXJtYXRjaCJdLCJsaW1iIjoxfSx7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibGVnZW5kYXJ5In1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJldmFzaW9uIiwiZ2VhciI6InJhcmUiLCJncyI6OTUxODY3MzQ5LCJ1bmlxdWVzIjp7ImJlbHQiOiJzdG9ybV90aXRoZSJ9fQ --seeds 8 --base-seed 4196918688`</details> |
| L40 | clear | `class:sentinel` `off:crit` `def:none` `gear:rare` `skill:consecration` | 6 | 21.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJzZW50aW5lbCIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJjb25zZWNyYXRpb24iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ0YXV0X3dpcmUiXSwibGltYiI6MH0seyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbInNsaXBzdHJlYW0iXX1dLCJvZmYiOiJjcml0IiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEyMzIzNjg2NjYsInVuaXF1ZXMiOnsiY2hlc3QiOiJncm91bmRlZF9sYXR0aWNlIn19 --seeds 8 --base-seed 1527142950`</details> |

Playstyles at L5, best build found per style against the band's median style (50 styles): strongest `area · physical` 214106.4 (4.06×), `projectile · physical` 197276.1 (3.74×), `projectile · fire` 166291 (3.15×), `area · lightning` 120945.1 (2.29×); weakest `detonate · chaos` 13954.3 (0.26×), `target · chaos` 16737.6 (0.32×), `construct · cold` 24088.3 (0.46×), `melee · cold` 25501.2 (0.48×).

Playstyles at L10, best build found per style against the band's median style (50 styles): strongest `mark · physical` 200388.2 (1.9×), `area · fire` 184203 (1.74×), `mark · lightning` 171206 (1.62×), `projectile · fire` 169296.3 (1.6×); weakest `target · chaos` 48480.4 (0.46×), `melee · chaos` 52176.8 (0.49×), `mark · chaos` 52660.8 (0.5×), `detonate · lightning` 69216.7 (0.66×).

Playstyles at L20, best build found per style against the band's median style (50 styles): strongest `melee · lightning` 994725.6 (1.7×), `projectile · fire` 937671.1 (1.61×), `projectile · lightning` 935798.9 (1.6×), `area · fire` 883281.8 (1.51×); weakest `detonate · lightning` 255369.1 (0.44×), `mark · lightning` 306828.1 (0.53×), `construct · chaos` 423461.7 (0.73×), `detonate · chaos` 441251.3 (0.76×).

Playstyles at L40, best build found per style against the band's median style (50 styles): strongest `target · chaos` 995957.3 (1.07×), `self · lightning` 993833.3 (1.06×), `area · lightning` 993094 (1.06×), `detonate · fire` 992454 (1.06×); weakest `target · lightning` 688189.9 (0.74×), `mark · fire` 716326.5 (0.77×), `aura · physical` 738358.5 (0.79×), `aura · cold` 740429.6 (0.79×).

Main effects at L5 over 4224 rows: strongest `limb:summon_bone_golem#0` 27.17×, `skill:grasping_chasm` 22.75×, `skill:ice_shards` 14.46×, `primary:sanctified_strike` 7.79×, `limb:summon_bone_golem#1` 7.14×; weakest `limb:warp#0` 0.08×, `primary:ice_shards` 0.09×, `limb:shadow_step#1` 0.11×, `primary:rain_of_ash` 0.11×, `limb:war_chant#1` 0.12×.

Main effects at L10 over 5978 rows: strongest `skill:grasping_chasm` 30.41×, `limb:summon_bone_golem#0` 22.45×, `skill:ice_shards` 17.82×, `limb:summon_bone_golem#1` 10.58×, `primary:oblation_of_mana` 8.66×; weakest `skill:glare_ice` 0.14×, `limb:shadow_step#0` 0.15×, `limb:decoy#0` 0.15×, `limb:war_chant#1` 0.16×, `skill:summon_bone_golem` 0.16×.

Main effects at L20 over 8015 rows: strongest `limb:stone_rampart#1` 64.26×, `skill:crucible_of_no_exit` 55.58×, `limb:summon_bone_golem#1` 47.13×, `limb:summon_bone_golem#0` 42.93×, `skill:grasping_chasm` 14.18×; weakest `skill:form_of_the_hawk` 0.08×, `limb:raise_gnatveil#1` 0.08×, `limb:war_chant#1` 0.14×, `skill:web_shot` 0.18×, `skill:summon_bone_golem` 0.2×.

Main effects at L40 over 8934 rows: strongest `limb:summon_bone_golem#0` 62.61×, `skill:shambler_horde` 34.31×, `limb:summon_bone_golem#1` 34.27×, `skill:infernal_bombardment` 31.98×, `skill:grasping_chasm` 24.21×; weakest `primary:summon_bone_golem` 0.02×, `limb:war_chant#1` 0.04×, `limb:war_chant#0` 0.04×, `primary:flame_blast` 0.14×, `primary:ice_shards` 0.19×.

**Other combinations far off the sum of their parts**, confirmed on fresh dice (17 tried):

- `class:resonator + support:accelerando + primary:grit_stance + unique:pale_bargain`: measured 24.3, its parts predict 4080.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJhY2NlbGVyYXRlZCJdfSx7ImlkIjoiZmxhbWVfYmxhc3QiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImFjY2VsZXJhbmRvIiwiZWZmaWNpZW5jeSJdfSx7ImlkIjoicmVwdWxzb3JfYmVhY29uIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjg2OTc4ODUxNywidW5pcXVlcyI6eyJiZWx0IjoicGFsZV9iYXJnYWluIiwicmluZzEiOiJjb2FsX3JlbWVtYmVyZWQifX0:spar --seeds 30 --base-seed 655315638`</details>
- `class:skald + unique:cinderstep + support:tethered_orbit + support:stillwater_discipline`: measured 0.3, its parts predict 76.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJza2FsZCIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJiYXR0bGVfc3RhbmRhcmQiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiZmxlZXRmb290IiwiZWZmaWNpZW5jeSIsInRhdXRfd2lyZSJdLCJsaW1iIjoxfSx7ImlkIjoiaW1wZXJpb3VzX2JhcnJhZ2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJibG9vZF9wcmljZSIsInRldGhlcmVkX29yYml0Iiwic3RpbGx3YXRlcl9kaXNjaXBsaW5lIiwiZ2lhbnRzYmFuZSJdfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTA0MjYyMDA2MywidW5pcXVlcyI6eyJib290cyI6ImNpbmRlcnN0ZXAiLCJnbG92ZXMiOiJnYXVudGxldHNfb2ZfdGhlX3ZvcnRleF9hZWdpcyJ9fQ:spar --seeds 30 --base-seed 655315638`</details>
- `class:chronomancer + unique:stormcall + support:deaths_door + support:weathervane`: measured 10.4, its parts predict 50.9. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJjaHJvbm9tYW5jZXIiLCJsdmwiOjUsInNraWxscyI6W3siaWQiOiJsYXlfYnJvb2RfZWdnIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJkZWF0aHNfZG9vciJdfSx7ImlkIjoiZW1iZXJiaW5kIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsic2xvd19icmV3IiwicmVtbmFudF9jb25kdWl0IiwiYmxvb2RfdG9sbCJdfSx7ImlkIjoiaWduaXRlIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJzbG93X2JyZXciLCJjYXN0X29uX2NyaXQiXSwibGltYiI6MX0seyJpZCI6ImJlY2tvbl9wYWxld2lzcHMiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbIndlYXRoZXJ2YW5lIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjQxNDgwMjg4MywidW5pcXVlcyI6eyJhbXVsZXQiOiJzdG9ybWNhbGwiLCJnbG92ZXMiOiJ0aXRhbnNfZ3Jhc3AifX0:spar --seeds 30 --base-seed 655315638`</details>
- `class:summoner + support:boiling_point + support:pallid_touch + support:tethered_orbit`: measured 11, its parts predict 28. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzdW1tb25lciIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJzcGlyaXRfbWVuZGVyIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImxpbmdlcmluZyIsInByZXNzdXJlX3NlYWwiXX0seyJpZCI6ImRvb21icmFuZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImZyYWdtZW50YXRpb24iLCJndWFyZGVkX2Nhc3RpbmciLCJzcGlyaXRfdG90ZW0iLCJwYWxsaWRfdG91Y2giXX0seyJpZCI6InRlbGVwb3J0IiwicmFyaXR5IjoibWFnaWMifSx7ImlkIjoiaW1wZXJpb3VzX2JhcnJhZ2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJib2lsaW5nX3BvaW50IiwiYmxvb2RfcHJpY2UiLCJ0ZXRoZXJlZF9vcmJpdCIsInN0aWxsd2F0ZXJfZGlzY2lwbGluZSJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjE5NjYxODU3MzIsInVuaXF1ZXMiOnsiYW11bGV0IjoiZ2lsYmVydHNfYnJhc3NfYXJtaWxsYSIsImJlbHQiOiJwYWxlX2JhcmdhaW4ifX0:spar --seeds 30 --base-seed 655315638`</details>
- `class:skald + support:accelerando + support:siegebreaker + support:tethered_orbit`: measured 30.1, its parts predict 60.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJza2FsZCIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJtZW5kIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbInNsaXBzdHJlYW0iLCJsaWZlbGluZSJdLCJsaW1iIjowfSx7ImlkIjoiYmF0dGxlX3N0YW5kYXJkIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImZsZWV0Zm9vdCIsInNpZWdlYnJlYWtlciJdLCJsaW1iIjowfSx7ImlkIjoiaW1wZXJpb3VzX2JhcnJhZ2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF9wcmljZSIsInRldGhlcmVkX29yYml0Iiwic3RpbGx3YXRlcl9kaXNjaXBsaW5lIiwiZ2lhbnRzYmFuZSJdfSx7ImlkIjoiaW5kZWNpc2lvbiIsInJhcml0eSI6InJhcmUiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzcXVhcmVfc2lnaWwiLCJ1bWJyYWxfZm9jdXMiLCJhY2NlbGVyYW5kbyJdfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJub25lIiwiZ2VhciI6InJhcmUiLCJncyI6MTUzOTgyMDcwLCJ1bmlxdWVzIjp7ImJlbHQiOiJ3aW50ZXJfYWZ0ZXJfeW91In19:spar --seeds 30 --base-seed 655315638`</details>

## Tuning reads

Standing tables to tune from. Advisory.

**What +10 of each attribute is worth**, median across the roster at L20 geared (share of output on the sparring lane, share of time survived on the survival clock):

| attribute | output | time survived | classes where it did nothing |
|---|---:|---:|---:|
| strength | +16% | +2% | 0 of 39 |
| finesse | +3% | 0% | 1 of 39 |
| intelligence | +3% | 0% | 0 of 39 |
| wisdom | +3% | 0% | 0 of 39 |
| willpower | +2% | +1% | 0 of 39 |
| prowess | 0% | 0% | 3 of 39 |
| fortitude | 0% | +1% | 0 of 39 |
| dexterity | 0% | 0% | 0 of 39 |
| charisma | 0% | 0% | 0 of 39 |
| vitality | 0% | +8% | 0 of 39 |

**Support power**, median output change across the hosts each gem works on. Strongest: `fire_walker` +416%, `sundering_flight` +207%, `alternating_strikes` +86%, `elemental_conduction` +78%, `mana_feeder` +71%, `cascade_of_knives` +71%, `sloughing_wake` +68%, `envenomed_tips` +66%. Weakest: `orbital_sweep` -89%, `galvanic_refirer` -58%, `austerity` -49%, `septic_bargain` -44%, `soul_priced` -41%, `rattling_salvo` -35%, `overcharged_filament` -32%, `pyre_legion` -26%.

**Against the target** of +10% to +15%: the median gem changes output by +7%. 39 in the band, 82 above it, 161 below it, 131 leave damage alone.

20 of these gems read off their own rig, because they need something a plain rig does not do: in the middle of a crowd (`alternating_strikes`, `unstable_flight`, `tethered_orbit`, `vortex`, `trueflight`, `gyre`, `sidewinder`, `crosswind`, `wild_abandon`); with a charge a second fed into its bank (`embargo`, `ravening`); with a guard raised (`guarded_casting`); against a plain dummy instead of a resistant one (`refraction`, `flameforged`, `rarefy`, `stormforged`, `blightforged`, `thermic_inversion`, `cryo_conduction`, `ashen_corruption`).

**Affix families** (408 measured on one magic piece against the same wardrobe without it, 20 never worn on the doll). Most output: `apply_poison` 1.93× on warrior, `apply_poison` 1.89× on magician, `quenched_edge` 1.71× on magician, `max_lightning` 1.7× on magician, `max_fire` 1.65× on magician, `apply_bleed` 1.6× on magician, `hadal_cold` 1.55× on magician, `added_cold` 1.55× on magician. Most time survived: `flat_hit_dr` 1.96× on magician, `life_on_hit` 1.93× on magician, `es_on_hit` 1.93× on magician, `proc_ward_glassburst` 1.79× on warrior, `magic_ward_equilibrium` 1.74× on magician, `proc_shatterplate` 1.74× on warrior. Moved nothing on these rigs: 17 families.

**What buffs, hexes, heals and wards add** (208 skills whose own numbers are not damage, at L20, against the same hero without them). Most output beside a plain strike: `carapace_of_the_chitin_queen` 48.5×, `infernal_bombardment` 13.95×, `summon_plaguefather` 6.44×, `conclave_of_the_void_familiar` 5.04×, `summon_fire_golem` 4.84×, `flame_totem` 4.79×, `summon_flame_sprite` 4.71×, `shambler_horde` 4.2×. Most time survived on the clock: `spear_recall` 1.12×, `riposte` 1.04×. 43 moved neither at any band: their value lies outside these rigs, or they do nothing.

**Standing config numbers that move the headline rigs** (elasticity: % change in the metric per % change in the number). `hero_mana_per_level` → mana_floor_pct 0.22, `DEFENSE_CFG.evasion.weight` → dps_out 0.26, `DEFENSE_CFG.evasion.windowReset` → dps_out 0.15. 59 numbers moved nothing here.

**Provisional bands against the roster.** 25 of 96 band and tier rows have most of the roster outside the band. The measured spread is evidence for your sign-off, and no band changes on its own.

| metric | lane | tier | band | roster outside | measured p10 | median | p90 |
|---|---|---|---|---:|---:|---:|---:|
| player_deaths | parity | starter | L20 | 34 of 39 | 0 | 0.8 | 1 |
| player_deaths | parity | starter | L30 | 34 of 39 | 0 | 0.8 | 1 |
| ttk_wave_mean | parity | geared | L30 | 29 of 34 | 12.2 | 20.1 | 36.5 |
| player_deaths | parity | starter | L40 | 33 of 39 | 0 | 1 | 1 |
| ttk_wave_mean | parity | kitted | L5 | 27 of 33 | 10.7 | 23.9 | 50.7 |
| ttk_wave_mean | parity | kitted | L20 | 30 of 37 | 10.6 | 28.4 | 53.6 |
| ttk_wave_mean | parity | geared | L20 | 28 of 35 | 12.4 | 18.7 | 34.7 |
| ttk_wave_mean | parity | kitted | L10 | 27 of 34 | 12 | 26.4 | 45.7 |
| ttk_wave_mean | parity | geared | L40 | 27 of 35 | 9.6 | 17.8 | 35.9 |
| player_deaths | parity | starter | L10 | 30 of 39 | 0 | 0.6 | 1 |
| ttk_wave_mean | parity | kitted | L30 | 28 of 37 | 9.9 | 26.7 | 49.3 |
| ttk_wave_mean | parity | kitted | L40 | 26 of 35 | 9.5 | 27.7 | 51.8 |

## The instrument

Class expression at the top band: 38 read on the dummy, 1 need the sparring partner, 0 read only in the pack lanes, 0 mute.
Bestiary: 19274 rows measured, 111 bodies not fielded (passive or immortal fixtures). 170 bodies never swung at a hero standing idle within reach, so their threat reads as unmeasured: 108 have no skills, 31 carry kits with no damage, 9 are rooted, 7 lie in ambush, 8 only fight once fought, and 7 have a damage kit and legs and did not swing in a duel either (`cloud_grazer`, `kettle_minnow`, `sand_scorpion`, `shield_anima`, `star_grazer`, `white_hart`, `wool_aphid`).
How the bodies fought: on an idle hero the median first blow lands at 1.02s. In a duel, 22% of casts are melee, a body spends 13% of the fight within its own melee reach, and it uses 2 skills. No body pressed a skill that was refused.
Skills: 3725 rows across the bands; 1033 read zero alone and are not ranked (buffs, auras and mines show nothing without a partner), 30 warned.
Suites: 91 scenarios, 21 of 104 graded metrics outside their provisional band, 12 warned.
Matrix: 209,714 of 209,714 eligible pairs probed (100%), deep lane on 43253 pairs. Verdicts: effective 137601, blind 41034, inert 24288, negligible 3860, cost_only 2931.
Against the committed ledger (8481 rows): 28051 not on file, 3750 measuring healthy. The ledger only changes through `matrix check --reconcile`.

## What ran, and what did not

| lane | units planned | ok | gate breach | crashed/killed | out of time or not run | episodes | core-hours |
|---|---:|---:|---:|---:|---:|---:|---:|
| baselines | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| audits | 4 | 4 | 0 | 0 | 0 | 0 | 0 |
| expression | 1 | 1 | 0 | 0 | 0 | 1,540 | 0.2 |
| census | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| suites | 1 | 1 | 0 | 0 | 0 | 910 | 0.2 |
| progression | 39 | 39 | 0 | 0 | 0 | 12,480 | 4.5 |
| skills | 10 | 10 | 0 | 0 | 0 | 11,175 | 1.6 |
| skills_vs | 24 | 24 | 0 | 0 | 0 | 30,870 | 5.9 |
| matchups | 24 | 24 | 0 | 0 | 0 | 13,143 | 5.2 |
| bestiary | 70 | 70 | 0 | 0 | 0 | 77,096 | 14.3 |
| attributes | 39 | 39 | 0 | 0 | 0 | 4,914 | 4.6 |
| affixes | 53 | 53 | 0 | 0 | 0 | 6,628 | 21.3 |
| assists | 18 | 18 | 0 | 0 | 0 | 4,215 | 3.6 |
| socket_play | 1 | 1 | 0 | 0 | 0 | 1,200 | 0.1 |
| globals | 4 | 4 | 0 | 0 | 0 | 1,704 | 0.3 |
| matrix | 369 | 369 | 0 | 0 | 0 | 396,777 | 83.9 |
| matrix_deep | 180 | 180 | 0 | 0 | 0 | 201,662 | 36.4 |
| search | 40 | 28 | 0 | 0 | 12 | 65,284 | 12.1 |
| archive_confirm | 38 | 38 | 0 | 0 | 0 | 22,800 | 6.7 |
| proposals | 48 | 48 | 0 | 0 | 0 | 13,316 | 3 |

**Did not run:** `search_1of40`, `search_2of40`, `search_3of40`, `search_4of40`, `search_5of40`, `search_6of40`, `search_7of40`, `search_8of40`, `search_17of40`, `search_18of40`, `search_19of40`, `search_20of40`. Their numbers below are absent, not zero.

Not simulated at all, by design: zone generation and XP pacing, event pressure, multiplayer, and real player skill. Pilots are simple policies, so kit ceilings are floors. Bands stay provisional until you sign them off.
