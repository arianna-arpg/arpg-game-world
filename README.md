# Balance farm results

Data branch: machine-written by `.github/workflows/balance-farm.yml`. Do not edit by hand.

- `latest/` the newest night: `summary.json`, `digest.md`
- `nights/<date>/` one small record per night
- `trend.jsonl` one line per night
- `state/` what the next night builds on: the search archive, measured lane costs, row snapshot

Page: https://arianna-arpg.github.io/arpg-game-world/balance/

---

# Balance farm, night of 2026-12-02

Commit [1fb88b95ae](https://github.com/arianna-arpg/arpg-game-world/commit/1fb88b95aeb6ba2d7c40daaf894b5065c683f688), profile `full`. 715,512 episodes, 144.3 core-hours, 288 minutes end to end. [Run](https://github.com/arianna-arpg/arpg-game-world/actions/runs/46812086348).

## 🔴 Regressions

**Baseline `smoke` moved** on 3 gated metric(s), against the baseline of 2026-10-31:
- `ttk_parity_warrior_l5` dps_in: 5.57 → 8.85 (59%, band 45%)
- `ttk_parity_warrior_l5` life_floor_pct: 64.69 → 40.41 (38%, band 30%)
- `ttk_parity_magician_l5` life_floor_pct: 25.7 → 41.33 (61%, band 30%)
- Re-measure: `npm run sim -- baseline check --suite smoke`. If the move was intended, `baseline write` belongs in the same commit as the change.
**844 new skill × support defect(s) since last night**: `sanctified_strike|dominating_blow|inert`, `summon_stone_golem|widening|inert`, `sanctified_strike|abundant_harvest|inert`, `sanctified_strike|corpsefire|inert`, `sanctified_strike|sainted_ash|inert`, `dash_strike|alternating_strikes|cost_only`, `dash_strike|dominating_blow|inert`, `shardrift|suffusion|inert`, `greater_mending|intensive_care|inert`, `null_verge|square_sigil|inert`. Forensics: `npm run sim -- matrix explain <skill> <support>`.

## What moved since last night

200 row(s) moved past their own noise and 10%. Largest first:

| row | before | after | change |
|---|---:|---:|---:|
| `class:rogue:kitted:L20:pressure:floor` | 0.29 | 66.5 | +22831% |
| `class:resonator:kitted:L40:pressure:floor` | 0.79 | 27.6 | +3394% |
| `monster:chrysalid_broodmother:magician:L5:veteran` | 0.13 | 3.38 | +2500% |
| `class:swashbuckler:geared:L20:pressure:floor` | 1.97 | 48.41 | +2357% |
| `class:firebrand:geared:L5:pressure:floor` | 2.13 | 48.03 | +2155% |
| `class:summoner:geared:L5:pressure:floor` | 2.65 | 59.56 | +2148% |
| `class:flagellant:geared:L40:pressure:floor` | 4.85 | 66.18 | +1265% |
| `class:rogue:geared:L40:pressure:floor` | 7.6 | 100 | +1216% |
| `class:rogue:kitted:L10:pressure:floor` | 5.27 | 67.62 | +1183% |
| `class:magician:kitted:L10:pressure:floor` | 6.01 | 71.97 | +1098% |
| `skill:reavers_sweep:L5` | 1.52 | 14.54 | +857% |
| `skill:reavers_sweep:L20` | 1.99 | 19.03 | +856% |
| `skill:reavers_sweep:L10` | 1.71 | 16.34 | +856% |
| `skill:reavers_sweep:L1` | 1.43 | 13.65 | +855% |
| `skill:reavers_sweep:L40` | 2.66 | 25.33 | +852% |
| `class:necromancer:starter:L20:pressure:floor` | 4.93 | 41.74 | +747% |
| `class:rogue:geared:L20:pressure:floor` | 7.94 | 65.89 | +730% |
| `match:kitted_cryomancer_l5:shield_anima:L5` | 2.54 | 20.32 | +700% |
| `skill:shock_nova:L1` | 1.55 | 12.28 | +692% |
| `skill:shock_nova:L5` | 1.65 | 13.06 | +692% |
| `skill:shock_nova:L10` | 1.85 | 14.62 | +690% |
| `skill:shock_nova:L40` | 2.84 | 22.43 | +690% |
| `skill:shock_nova:L20` | 2.15 | 16.96 | +689% |
| `monster:tick_reliquary:warrior:L5:veteran` | 0.31 | 2.37 | +665% |
| `class:beguiler:geared:L20:pressure:floor` | 8.49 | 61.84 | +628% |

## Top proposed numbers

Advisory. Nothing here has been applied, and each needs your sign-off. Each row re-measured the subject on dice the night had not seen, solved for a number through the real game, and verified it at common seeds. 18 outlier(s) did not hold up on fresh dice, or landed within 15% of their target, and were dropped.

| # | subject | change | metric: before → after | cohort target | verdict | guards |
|---:|---|---|---|---:|---|---|
| 1 | support `fire_walker` | `supports.fire_walker.mods.0.value`: 0.5 → 0.2 (+1 lines, ×0.4) | dps_dummy: 226.8 → 88.9 | 16 | moved, closes 65% | none moved |
| 2 | skill `shambler_horde` | `monsters.grave_shambler.explodeOnDeath`: 2.2 → 0.88 | dps_dummy: 19394.7 → 7757.9 | 653.1 | moved, closes 62% | none moved |
| 3 | skill `arclight_rain` | `skills.arclight_rain.baseDamage.physical.0`: 5 → 2 (+3 lines, ×0.4) | dps_dummy: 136.8 → 54.7 | 44.2 | moved | none moved |
| 4 | skill `marshlight` | `skills.marshlight.baseDamage.chaos.0`: 9 → 3.6 (+1 lines, ×0.4) | dps_dummy: 238.9 → 95.6 | 80.9 | moved | none moved |
| 5 | skill `mirespume` | `skills.mirespume.baseDamage.chaos.0`: 11 → 4.4 (+1 lines, ×0.4) | dps_dummy: 197.5 → 79.3 | 80.9 | moved | none moved |
| 6 | skill `infernal_bombardment` | `monsters.bombard_demon.explodeOnDeath`: 1.6 → 0.67 | dps_dummy: 15863.8 → 6675.7 | 6626.8 | moved | none moved |
| 7 | skill `summon_rubblekin` | `skills.rubble_nudge.baseDamage.physical.0`: 4 → 10 (+1 lines, ×2.5) | dps_dummy: 8.3 → 20.8 | 23 | moved, closes 85% | none moved |
| 8 | skill `scattergun` | `skills.scattergun.baseDamage.physical.0`: 4 → 10 (+1 lines, ×2.5) | dps_dummy: 6.2 → 15.4 | 19.3 | moved, closes 70% | none moved |
| 9 | skill `hurricane` | `skills.hurricane.baseDamage.lightning.0`: 6 → 15 (+1 lines, ×2.5) | dps_dummy: 15.7 → 39.1 | 58.4 | moved, closes 55% | none moved |
| 10 | support `volley` | `supports.volley.mods[stat=damage].value`: -0.25 → -0.63 | dps_dummy: 186.1 → 93.1 | 94.1 | moved | none moved |
| 11 | support `sundering_flight` | `supports.sundering_flight.fissureTrail.damageScale`: 0.4 → 0.16 | dps_dummy: 17 → 10.1 | 5.9 | moved, closes 63% | none moved |
| 12 | skill `keening_shriek` | `skills.keening_shriek.baseDamage.physical.0`: 4 → 8 (+1 lines, ×2) | dps_dummy: 1.9 → 3.8 | 3.6 | moved | none moved |
| 13 | skill `glare_ice` | `skills.glare_ice.baseDamage.cold.0`: 4 → 7.2 (+1 lines, ×1.8) | dps_dummy: 0.7 → 1.2 | 1.3 | moved | none moved |
| 14 | monster_threat `seatless_usher` | `skills.ushers_lull.baseDamage.chaos.0`: 4 → 9.2 (+1 lines, ×2.3) | dps_in: 0.2 → 7 | 7 | moved | none moved |
| 15 | monster_threat `lidless_watcher` | `skills.gaze_beam.baseDamage.chaos.0`: 4 → 8.4 (+1 lines, ×2.1) | dps_in: 0.9 → 7 | 7 | moved | none moved |

<details><summary>Repro commands</summary>

1. `npm run sim -- whatif --knob 'supports.fire_walker.mods*0.4' --scenarios socketed:dash_strike:fire_walker:20 --seeds 30 --base-seed 2827301857`
2. `npm run sim -- whatif --knob 'monsters.grave_shambler.explodeOnDeath*0.4' --scenarios skill:shambler_horde:40 --seeds 30 --base-seed 2827301857`. Other dials on this metric (elasticity): cooldown -0.71, useTime -0.36. Same change at other bands: `skill:shambler_horde:5` 257.8→103.1, `skill:shambler_horde:10` 768.4→307.4, `skill:shambler_horde:20` 3055.9→1222.4
3. `npm run sim -- whatif --knob 'skills.arclight_rain.baseDamage*0.4' --scenarios skill:arclight_rain:1 --seeds 30 --base-seed 2827301857`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.24, useTime 0.14. Same change at other bands: `skill:arclight_rain:5` 152.9→61.2, `skill:arclight_rain:10` 185.5→74.2, `skill:arclight_rain:20` 234.3→93.7, `skill:arclight_rain:40` 348.3→139.3
4. `npm run sim -- whatif --knob 'skills.marshlight.baseDamage*0.4' --scenarios skill:marshlight:1 --seeds 30 --base-seed 2827301857`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.59, manaCost -0.15. Same change at other bands: `skill:marshlight:5` 254.3→101.8, `skill:marshlight:10` 295.5→118.2, `skill:marshlight:20` 348.3→139.3, `skill:marshlight:40` 511.1→204.4
5. `npm run sim -- whatif --knob 'skills.mirespume.baseDamage*0.4' --scenarios skill:mirespume:1 --seeds 30 --base-seed 2827301857`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.59, manaCost -0.03. Same change at other bands: `skill:mirespume:5` 214.6→85.9, `skill:mirespume:10` 246.3→98.5, `skill:mirespume:20` 293.7→117.5, `skill:mirespume:40` 404.3→161.7
6. `npm run sim -- whatif --knob 'monsters.bombard_demon.explodeOnDeath*0.42' --scenarios skill:infernal_bombardment:40 --seeds 30 --base-seed 2827301857`. Other dials on this metric (elasticity): cooldown -0.76. Same change at other bands: `skill:infernal_bombardment:5` 239→102.9, `skill:infernal_bombardment:10` 682.4→290, `skill:infernal_bombardment:20` 2615.1→1106.2
7. `npm run sim -- whatif --knob 'skills.rubble_nudge.baseDamage*2.5' --scenarios skill:summon_rubblekin:10 --seeds 30 --base-seed 2827301857`. Same change at other bands: `skill:summon_rubblekin:5` 4.6→11.6, `skill:summon_rubblekin:20` 15.1→37.7, `skill:summon_rubblekin:40` 39.3→98.3
8. `npm run sim -- whatif --knob 'skills.scattergun.baseDamage*2.5' --scenarios skill:scattergun:1 --seeds 30 --base-seed 2827301857`. Other dials on this metric (elasticity): baseDamage 1. Same change at other bands: `skill:scattergun:5` 6.5→16.3, `skill:scattergun:10` 7.4→18.4, `skill:scattergun:20` 8.6→21.5, `skill:scattergun:40` 11.6→28.9
9. `npm run sim -- whatif --knob 'skills.hurricane.baseDamage*2.5' --scenarios skill:hurricane:40 --seeds 30 --base-seed 2827301857`. Other dials on this metric (elasticity): baseDamage 1. Same change at other bands: `skill:hurricane:5` 8.7→21.8, `skill:hurricane:10` 9.8→24.4, `skill:hurricane:20` 11.3→28.3
10. `npm run sim -- whatif --knob 'supports.volley.mods[stat=damage].value*2.5' --scenarios socketed:magma_lob:volley:20 --seeds 30 --base-seed 2827301857`
11. `npm run sim -- whatif --knob 'supports.sundering_flight.fissureTrail.damageScale*0.4' --scenarios socketed:maelstrom_orb:sundering_flight:20 --seeds 30 --base-seed 2827301857`
12. `npm run sim -- whatif --knob 'skills.keening_shriek.baseDamage*2' --scenarios skill:keening_shriek:40 --seeds 30 --base-seed 2827301857`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.91. Same change at other bands: `skill:keening_shriek:5` 1.1→2.1, `skill:keening_shriek:10` 1.2→2.4, `skill:keening_shriek:20` 1.4→2.8
13. `npm run sim -- whatif --knob 'skills.glare_ice.baseDamage*1.8' --scenarios skill:glare_ice:1 --seeds 30 --base-seed 2827301857`. Other dials on this metric (elasticity): cooldown -1.31, baseDamage 1. Same change at other bands: `skill:glare_ice:5` 0.7→1.3, `skill:glare_ice:10` 0.8→1.5, `skill:glare_ice:20` 0.9→1.7, `skill:glare_ice:40` 1.2→2.2
14. `npm run sim -- whatif --knob 'skills.ushers_lull.baseDamage*2.3' --scenarios threat:starter_magician_l25:seatless_usher:25 --seeds 30 --base-seed 2827301857`. Other dials on this metric (elasticity): kit.ushers_lull 15.82. Same change at other bands: `threat:starter_magician_l5:seatless_usher:5` 2→4.6, `threat:starter_magician_l10:seatless_usher:10` 0.8→4.4, `threat:starter_magician_l20:seatless_usher:20` 1.1→6.8, `threat:starter_magician_l40:seatless_usher:40` 0→4.4
15. `npm run sim -- whatif --knob 'skills.gaze_beam.baseDamage*2.1' --scenarios threat:starter_magician_l25:lidless_watcher:25 --seeds 30 --base-seed 2827301857`. Other dials on this metric (elasticity): kit.gaze_beam 5.72. Same change at other bands: `threat:starter_magician_l5:lidless_watcher:5` 2→4.2, `threat:starter_magician_l10:lidless_watcher:10` 1.2→4.5, `threat:starter_magician_l20:lidless_watcher:20` 1.8→7, `threat:starter_magician_l40:lidless_watcher:40` 0→5.3

Run from commit `1fb88b95aeb6ba2d7c40daaf894b5065c683f688`.
</details>

Too noisy to call: class `assassin`, affix `apply_poison`, class `wallwright`, class `trapper`, class `firebrand`. The solved number moved each by less than its own seed-to-seed spread, so these need a calmer rig or more seeds before they mean anything.

### Combinations that run away

Confirmed on fresh dice at 20 times or more what their parts predict. A number this far out usually means damage feeding itself, so no single number fixes it: each needs a call on whether the feedback should be bounded.

- `class:berserker + unique:cindervigil + support:thoughtburn + primary:orbital_blades`: measured 6.4e+9 damage per second, its parts predict 33200.8. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoib3JiaXRhbF9ibGFkZXMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJyaW5naW5nX3JlcG9ydCIsImNhc3Rfb25fb3ZlcmNoYXJnZSIsIm1ldHJvbm9tZSJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJnaWFudHNiYW5lIiwidGhvdWdodGJ1cm4iXX0seyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZmxlZXRmb290IiwicG9seXBob255Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjg2OTc4ODUxNywidW5pcXVlcyI6eyJnbG92ZXMiOiJnYWxld3JpZ2h0cyIsImhlbG1ldCI6ImNpbmRlcnZpZ2lsIn19:spar --seeds 30 --base-seed 2827301857`</details>
- `class:spellblade + unique:cindervigil + support:accelerando + support:seismic_march`: measured 5.0e+8 damage per second, its parts predict 6555.1. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzcGVsbGJsYWRlIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6InBhbnRoZXJfcG91bmNlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsic3BlbnRiYW5lIiwiY2xvdWRib3JuZSIsIm92ZXJtYXRjaCIsImdpYW50c2JhbmUiXX0seyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJzcGVudGJhbmUiLCJzdG9yZWRfdmVyZGljdCIsImFwb3RoZW9zaXMiLCJzbG93X2JyZXciXX0seyJpZCI6ImNvbWJ1c3Rpb25fc3RyaWtlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsic2Vpc21pY19tYXJjaCIsImFjY2VsZXJhdGVkIiwidW5sZWFzaCIsImF1c3Rlcml0eSJdfSx7ImlkIjoiZmxhbWVfYmxhc3QiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImFjY2VsZXJhbmRvIiwiZWZmaWNpZW5jeSJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTc3NDMxMDUyMiwidW5pcXVlcyI6eyJib290cyI6InJpbWV3YWtlIiwiaGVsbWV0IjoiY2luZGVydmlnaWwifX0:spar --seeds 30 --base-seed 2827301857`</details>
- `class:resonator + support:accelerando + primary:grit_stance + support:seismic_march`: measured 2.6e+8 damage per second, its parts predict 9205.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwiZGVlcF9yZXNlcnZlcyJdfSx7ImlkIjoiZmxhbWVfYmxhc3QiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImFjY2VsZXJhbmRvIiwiZWZmaWNpZW5jeSJdfSx7ImlkIjoicmVwdWxzb3JfYmVhY29uIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjg2OTc4ODUxNywidW5pcXVlcyI6eyJiZWx0IjoicGFsZV9iYXJnYWluIiwicmluZzEiOiJjb2FsX3JlbWVtYmVyZWQifX0:spar --seeds 30 --base-seed 2827301857`</details>
- `class:resonator + support:blood_toll + primary:grit_stance + support:seismic_march`: measured 6765582.2 damage per second, its parts predict 181.7. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6InJlcXVpZW0iLCJyYXJpdHkiOiJsZWdlbmRhcnkifSx7ImlkIjoiZGFzaCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbIm11c2NsZV9tZW1vcnkiLCJjdXR0aHJvYXQiLCJibG9vZF90b2xsIiwiYWxhY3JpdHkiXSwibGltYiI6MX1dLCJvZmYiOiJjcml0IiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjg2OTc4ODUxNywidW5pcXVlcyI6eyJiZWx0IjoicGFsZV9iYXJnYWluIiwicmluZzEiOiJjb2FsX3JlbWVtYmVyZWQifX0:spar --seeds 30 --base-seed 2827301857`</details>
- `class:resonator + primary:grit_stance + support:seismic_march + support:unleash`: measured 2265190.8 damage per second, its parts predict 818.1. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwibWVhc3VyZWRfYmxvd3MiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImNpbmRlcndoaXJsX3RyYXAiLCJyYXJpdHkiOiJsZWdlbmRhcnkifSx7ImlkIjoicHJpc21hdGljX3JheSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImdhdGhlcmVkX2Nhc3RpbmciLCJleHRlcm1pbmF0b3IiLCJleHBvc3VyZSIsImNsYW1vciJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6ODY5Nzg4NTE3LCJ1bmlxdWVzIjp7ImJlbHQiOiJwYWxlX2JhcmdhaW4iLCJyaW5nMSI6ImNvYWxfcmVtZW1iZXJlZCJ9fQ:spar --seeds 30 --base-seed 2827301857`</details>
- `class:falconer + support:crescendo + support:unstable_flesh + support:cascade`: measured 8332.9 damage per second, its parts predict 1.4. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmYWxjb25lciIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJzdW1tb25fYm9uZV9nb2xlbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInByZXNzdXJlX3NlYWwiLCJzZXJlbmVfcG93ZXIiLCJ1bnN0YWJsZV9mbGVzaCIsInRyaWFuZ2xlX3NpZ2lsIl0sImxpbWIiOjB9LHsiaWQiOiJzb2xhcl9vcmIiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJxdWlldF9oYW5kIl19LHsiaWQiOiJjaW5kZXJfc3dhcm0iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJwYWxsaWRfdG91Y2giLCJzZXB0aWNfYmFyZ2FpbiIsImJsb29kX3ByaWNlIiwiY2FzdF9vbl9oaWdoX3JvbGwiXX0seyJpZCI6ImFlZ2lzX3dhcmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJjYXNjYWRlIiwiY3Jlc2NlbmRvIiwibm9fbWFuc19sYW5kIiwibGltYnJlYXZlciJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjE1MzYwNjkwNjAsInVuaXF1ZXMiOnsiaGVsbWV0IjoiZ3JhdmVibG9vbSIsInJpbmcxIjoic2xvd21hdGNoX2NvaWwifX0:spar --seeds 30 --base-seed 2827301857`</details>
- `class:warrior + unique:cinderstep + support:crescendo + support:cascade`: measured 674.4 damage per second, its parts predict 2.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ3YXJyaW9yIiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6InJlbmV3IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiY2FzdF9vbl9kYW1hZ2VfdGFrZW4iLCJjYXN0X29uX2NyaXQiXX0seyJpZCI6ImNpbmRlcl9zd2FybSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInBhbGxpZF90b3VjaCIsInNlcHRpY19iYXJnYWluIiwiYmxvb2RfcHJpY2UiLCJjYXN0X29uX2hpZ2hfcm9sbCJdfSx7ImlkIjoiYWVnaXNfd2FyZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNhc2NhZGUiLCJjcmVzY2VuZG8iLCJub19tYW5zX2xhbmQiLCJsaW1icmVhdmVyIl0sImxpbWIiOjB9LHsiaWQiOiJkZXRvbmF0ZV9taW5lcyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImRvbWluaW9uX3RpdGhlIiwiYmxvb2RfcHJpY2UiLCJzZXJlbmVfcG93ZXIiXX1dLCJvZmYiOiJjcml0IiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMzEwNTQ3MzcsInVuaXF1ZXMiOnsiYm9vdHMiOiJjaW5kZXJzdGVwIiwicmluZzEiOiJtaXNlcnNfbG9vcCJ9fQ:spar --seeds 30 --base-seed 2827301857`</details>
- `class:warlord + primary:blood_mortgage + support:unnerving + support:cascade`: measured 457.5 damage per second, its parts predict 2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ3YXJsb3JkIiwibHZsIjoxMCwic2tpbGxzIjpbeyJpZCI6ImJsb29kX21vcnRnYWdlIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImFjY2VsZXJhdGVkIl0sImxpbWIiOjB9LHsiaWQiOiJkZXZvdXJpbmdfc3dhcm0iLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsiY2hpbGxfY2hhbmNlIiwibWVhc3VyZWRfYmxvd3MiXX0seyJpZCI6ImV4cHVuZ2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJhcmNob25zX3dlbGxzcHJpbmciLCJibGVlZF9jaGFuY2UiLCJ1bm5lcnZpbmciLCJub19tYW5zX2xhbmQiXX0seyJpZCI6ImFlZ2lzX3dhcmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJjYXNjYWRlIiwiY3Jlc2NlbmRvIiwibm9fbWFuc19sYW5kIiwibGltYnJlYXZlciJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjM2Nzc3MzYyMCwidW5pcXVlcyI6eyJhbXVsZXQiOiJyb3VuZGVsYXkiLCJyaW5nMSI6InNoYXJlZF9jdXAifX0:spar --seeds 30 --base-seed 2827301857`</details>
- `class:warrior + support:crescendo + support:cascade + primary:mark`: measured 394.8 damage per second, its parts predict 1.5. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ3YXJyaW9yIiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkifSx7ImlkIjoiY2luZGVyX3N3YXJtIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsicGFsbGlkX3RvdWNoIiwic2VwdGljX2JhcmdhaW4iLCJibG9vZF9wcmljZSIsInNpY2tlbmluZyJdfSx7ImlkIjoiYWVnaXNfd2FyZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNhc2NhZGUiLCJjcmVzY2VuZG8iLCJub19tYW5zX2xhbmQiLCJsaW1icmVhdmVyIl0sImxpbWIiOjB9LHsiaWQiOiJkZXRvbmF0ZV9taW5lcyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImRvbWluaW9uX3RpdGhlIiwiYmxvb2RfcHJpY2UiLCJzZXJlbmVfcG93ZXIiXX1dLCJvZmYiOiJjcml0IiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjE1MzE5NDkzODUsInVuaXF1ZXMiOnsiYW11bGV0IjoibGluZWFnZV9rbm90In19:spar --seeds 30 --base-seed 2827301857`</details>
- `class:firebrand + unique:squallstep + support:opportunist + support:cascade`: measured 140.7 damage per second, its parts predict 0.4. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmaXJlYnJhbmQiLCJsdmwiOjEwLCJza2lsbHMiOlt7ImlkIjoibWFudHJhX3N0cmlrZSIsInJhcml0eSI6InJhcmUiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJjYXN0X29uX2tpbGwiLCJjYXJyaWVyX3N0cmFpbiIsIm9wcG9ydHVuaXN0Il0sImxpbWIiOjF9LHsiaWQiOiJ0cnVtcGV0X3BlYWwiLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsiZnJlZXplX2NoYW5jZSJdLCJsaW1iIjowfSx7ImlkIjoic3VtbW9uX2hhcnZlc3RlciIsInJhcml0eSI6InJhcmUifSx7ImlkIjoiYWVnaXNfd2FyZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNhc2NhZGUiLCJjcmVzY2VuZG8iLCJub19tYW5zX2xhbmQiLCJsaW1icmVhdmVyIl0sImxpbWIiOjB9XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTk3MDg5MDIwMiwidW5pcXVlcyI6eyJoZWxtZXQiOiJncmF2ZWJsb29tIiwibGVncyI6InNxdWFsbHN0ZXAifX0:spar --seeds 30 --base-seed 2827301857`</details>

### Flagged for your decision

The numbers an author would reach for did not move these enough. They are not proposals: each needs a call on whether the mechanic is right, and none has been touched.

- support `orbital_sweep`: The numbers an author would reach for barely move this: supports.orbital_sweep.mods[stat=damage].value ×2.5 closes 2%; supports.orbital_sweep.mods ×2.5 closes 1%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `chronomancer`: The numbers an author would reach for barely move this: skills.stasis_lock.baseDamage ×2.5 closes 15%; classes.chronomancer.attributes ×2.5 closes 3%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- skill `surgical_strike`: The numbers an author would reach for barely move this: skills.surgical_strike.baseDamage ×2.5 closes 15%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `proc_vaporize`: The numbers an author would reach for barely move this: affixes.proc_vaporize.tiers.*.ranges ×2.5 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `gauge_chord_cast_speed`: The numbers an author would reach for barely move this: affixes.gauge_chord_cast_speed.tiers.*.ranges ×2.5 closes 1%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `sharper`: The numbers an author would reach for barely move this: skills.thrown_ace.baseDamage ×2.2 closes 7%; classes.sharper.attributes ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `ailment_magnitude`: The numbers an author would reach for barely move this: affixes.ailment_magnitude.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `armor_flat`: The numbers an author would reach for barely move this: affixes.armor_flat.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `hybrid_armor_life`: The numbers an author would reach for barely move this: affixes.hybrid_armor_life.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `armor_pct`: The numbers an author would reach for barely move this: affixes.armor_pct.tiers.*.ranges ×1.9 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.

## Outliers

464 rows sit far from their cohort (log-scale median and MAD, z ≥ 3 and a ratio past 1.8× or 0.55×), 178 of them new tonight. Warned rows and zero rows never enter a cohort.

| | kind | subject | metric | value | cohort median | ratio | z | cohort |
|---|---|---|---|---:|---:|---:|---:|---|
|  | support | `fire_walker` | output_multiplier | 14.6 | 1 | 14.18× | 36 | supports · effective hosts |
|  | support | `orbital_sweep` | output_multiplier | 0.2 | 1 | 0.23× | -19.7 | supports · effective hosts |
|  | support | `sundering_flight` | output_multiplier | 3.1 | 1 | 3.05× | 15.1 | supports · effective hosts |
| 🆕 | monster_threat | `brood_matron` | dps_in | 0 | 16.7 | 0× | -13.1 | L25 · magician · body |
| 🆕 | class | `chronomancer` | kill_rate | 0 | 0.4 | 0.02× | -12.7 | L10 · geared · pressure · kill_rate |
|  | affix | `apply_poison` | dps_out | 248.2 | 153.6 | 11.62× | 12.4 | L20 · warrior · affix output |
|  | monster_threat | `altar_taper` | dps_in | 0 | 16.7 | 0× | -12.3 | L25 · magician · body |
| 🆕 | class | `chronomancer` | kill_rate | 0 | 0.5 | 0.02× | -12 | L20 · geared · pressure · kill_rate |
|  | support | `polyphony` | output_multiplier | 2.5 | 1 | 2.42× | 12 | supports · effective hosts |
| 🆕 | interaction | `class:spellblade + unique:cindervigil + support:accelerando + support:seismic_march` | dps_out | 2.9e+8 | 6555.1 | 44789.92× | 11.2 | L40 main effects |
| 🆕 | affix | `armor_pct` | dps_out | 145.1 | 153.6 | 0.13× | -10.5 | L20 · warrior · affix output |
| 🆕 | affix | `attr_dexterity` | dps_out | 78 | 83.8 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `hybrid_armor_poise` | dps_out | 77 | 83.8 | 0.13× | -10.5 | L20 · warrior · affix output |
| 🆕 | affix | `sinter_slag` | dps_out | 146.3 | 153.6 | 0.13× | -10.5 | L20 · warrior · affix output |
| 🆕 | affix | `hybrid_armor_dot` | dps_out | 146.3 | 153.6 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `gloam_shroud` | dps_out | 77.7 | 83.8 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `hybrid_armor_life` | dps_out | 145.1 | 153.6 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `proc_shatterplate` | dps_out | 145.1 | 153.6 | 0.13× | -10.5 | L20 · warrior · affix output |
| 🆕 | affix | `armor_flat` | dps_out | 145.1 | 153.6 | 0.13× | -10.5 | L20 · warrior · affix output |
| 🆕 | affix | `proc_vaporize` | dps_out | 178.4 | 193.5 | 0.13× | -10.5 | L20 · warrior · affix output |
| 🆕 | affix | `ailment_magnitude` | dps_out | 139.7 | 148.7 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `gauge_chord_cast_speed` | dps_out | 178.6 | 193.5 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `area_avoidance` | dps_out | 145.1 | 153.6 | 0.13× | -10.5 | L20 · warrior · affix output |
| 🆕 | interaction | `class:berserker + unique:cindervigil + support:thoughtburn + primary:orbital_blades` | dps_out | 7.0e+8 | 33200.8 | 21190.87× | 10.4 | L40 main effects |
|  | monster_threat | `seatless_usher` | dps_in | 0.1 | 16.7 | 0× | -10.3 | L25 · magician · body |

<details><summary>Re-measure any of these</summary>

- fire_walker: `npm run sim -- run --refs socketed:dash_strike:fire_walker:20 --seeds 10`
- orbital_sweep: `npm run sim -- run --refs socketed:ice_shards:orbital_sweep:20 --seeds 10`
- sundering_flight: `npm run sim -- run --refs socketed:maelstrom_orb:sundering_flight:20 --seeds 10`
- brood_matron: `npm run sim -- run --refs threat:starter_magician_l25:brood_matron:25 --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:10:geared --seeds 10`
- apply_poison: `npm run sim -- run --refs affix:warrior:20:helmet:apply_poison:5352222:spar --seeds 10`
- altar_taper: `npm run sim -- run --refs threat:starter_magician_l25:altar_taper:25 --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:20:geared --seeds 10`
- polyphony: `npm run sim -- run --refs socketed:sheathed_moon:polyphony:20 --seeds 10`
- armor_pct: `npm run sim -- run --refs affix:warrior:20:helmet:armor_pct:10397677:spar --seeds 10`
- attr_dexterity: `npm run sim -- run --refs affix:warrior:20:helmet:attr_dexterity:5352222:spar --seeds 10`
- hybrid_armor_poise: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_poise:5352222:spar --seeds 10`
- sinter_slag: `npm run sim -- run --refs affix:warrior:20:helmet:sinter_slag:10397677:spar --seeds 10`
- hybrid_armor_dot: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_dot:5352222:spar --seeds 10`
- gloam_shroud: `npm run sim -- run --refs affix:warrior:20:helmet:gloam_shroud:5352222:spar --seeds 10`
- hybrid_armor_life: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_life:10397677:spar --seeds 10`
- proc_shatterplate: `npm run sim -- run --refs affix:warrior:20:helmet:proc_shatterplate:5352222:spar --seeds 10`
- armor_flat: `npm run sim -- run --refs affix:warrior:20:helmet:armor_flat:10397677:spar --seeds 10`
- proc_vaporize: `npm run sim -- run --refs affix:warrior:20:gloves:proc_vaporize:10397677:spar --seeds 10`
- ailment_magnitude: `npm run sim -- run --refs affix:warrior:20:amulet:ailment_magnitude:10397677:spar --seeds 10`
- gauge_chord_cast_speed: `npm run sim -- run --refs affix:warrior:20:gloves:gauge_chord_cast_speed:10397677:spar --seeds 10`
- area_avoidance: `npm run sim -- run --refs affix:warrior:20:helmet:area_avoidance:10397677:spar --seeds 10`
- seatless_usher: `npm run sim -- run --refs threat:starter_magician_l25:seatless_usher:25 --seeds 10`

</details>

## Build search

121,949 candidates tonight (28,422 refused by the real gates), 2,818,400 over 34 night(s). The archive holds 1439 elite rows; 1425 were re-measured on this commit. Tried so far in a legal build: 39 of 39 classes, 576 of 576 primarys, 604 of 604 skills, 456 of 456 supports, 45 of 45 uniques.

| band | objective | build (top factors) | value | × band median | repro |
|---|---|---|---:|---:|---|
| L5 | offense | `class:magician` `off:crit` `def:evasion` `gear:rare` `skill:squall_rune` | 198600.2 | 5304.7× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6InNxdWFsbF9ydW5lIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJhdF90aGVfYnJpbmsiXX0seyJpZCI6InN0b3JtYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInRlbXBlc3RfcmFuZ2UiLCJzcXVhcmVfc2lnaWwiXX0seyJpZCI6ImVtYmVyYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImZyYWdtZW50YXRpb24iLCJhY2NlbGVyYW5kbyIsImJsb29kX3RvbGwiXX0seyJpZCI6ImljZV9zaGFyZHMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmb3JraW5nIiwibW91bnRpbmdfZnJlbnp5IiwicGFydGluZ19qdWRnZW1lbnQiLCJzdW5kZXJpbmdfZmxpZ2h0Il19XSwib2ZmIjoiY3JpdCIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjo0NjU3OTk2MDcsInVuaXF1ZXMiOnsiZ2xvdmVzIjoidGl0YW5zX2dyYXNwIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 1892163417`</details> |
| L5 | offense | `class:magician` `off:damage` `def:evasion` `gear:rare` `skill:frostcreep` | 158787 | 4241.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6ImZyb3N0Y3JlZXAiLCJyYXJpdHkiOiJtYWdpYyIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNvbmN1c3NpdmVfYmxvd3MiXX0seyJpZCI6InN0b3JtYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInRlbXBlc3RfcmFuZ2UiLCJzaWVnZWJyZWFrZXIiXX0seyJpZCI6ImVtYmVyYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImZyYWdtZW50YXRpb24iLCJibG9vZF90b2xsIl19LHsiaWQiOiJpY2Vfc2hhcmRzIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsiZm9ya2luZyIsIm1vdW50aW5nX2ZyZW56eSIsInBhcnRpbmdfanVkZ2VtZW50Iiwic3VuZGVyaW5nX2ZsaWdodCJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjo0NjU3OTk2MDcsInVuaXF1ZXMiOnsiZ2xvdmVzIjoidGl0YW5zX2dyYXNwIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 1892163417`</details> |
| L5 | clear | `class:flagellant` `off:crit` `def:armor` `gear:rare` `skill:doom_bell` | 6 | 24.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmbGFnZWxsYW50IiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ3aWxkX2FiYW5kb24iLCJjcm93ZF9mYXZvciJdfSx7ImlkIjoidHJhbnNncmVzc2lvbiIsInJhcml0eSI6Im1hZ2ljIn1dLCJvZmYiOiJjcml0IiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjo5MzI2MjM3MjF9 --seeds 8 --base-seed 1342777105`</details> |
| L5 | clear | `class:magician` `off:speed` `def:armor` `gear:rare` `skill:glacial_bulwark` | 3.6 | 15× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6ImdsYWNpYWxfYnVsd2FyayIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsic2xpcHN0cmVhbSJdfSx7ImlkIjoibG9uZ19jb2xkIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsic2llZ2VicmVha2VyIiwiZG9taW5pb25fdGl0aGUiLCJ3aWRlbmluZyIsIm1hbmFfZmVlZGVyIl0sImxpbWIiOjB9LHsiaWQiOiJpbmZlcm5hbF9jYW5ub25hZGUiLCJyYXJpdHkiOiJtYWdpYyJ9XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjU1MzA0MDkxNywidW5pcXVlcyI6eyJhbXVsZXQiOiJzdG9ybWNhbGwiLCJiZWx0IjoiYmxvb2RsZXR0ZXJzX2dpcmRsZSJ9fQ --seeds 8 --base-seed 1892163417`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:gather_the_dead` | 93845.3 | 2251.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJnYXRoZXJfdGhlX2RlYWQiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiY29ycHNlX3dhZ29uIiwiaGl2ZWJvcm4iXX0seyJpZCI6InN1bW1vbl9zY2FyZWNyb3ciLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ0aXRhbmljIiwiYWxhY3JpdHkiLCJzbGlwc3RyZWFtIl19LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJkZXNwZXJhdGlvbiJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTgyOTU0NzkyNiwidW5pcXVlcyI6eyJjaGVzdCI6InRoZV91bm1vdmVkIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 3853370424`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:purity_of_fire` | 93499.9 | 2243× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJwdXJpdHlfb2ZfZmlyZSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJ3YXJkaW5nX2ZsZXNoIl19LHsiaWQiOiJzdW1tb25fc2NhcmVjcm93IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsidGl0YW5pYyIsImFsYWNyaXR5Iiwic2xpcHN0cmVhbSJdfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZGVzcGVyYXRpb24iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjE4Mjk1NDc5MjYsInVuaXF1ZXMiOnsiY2hlc3QiOiJ0aGVfdW5tb3ZlZCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ --seeds 8 --base-seed 3853370424`</details> |
| L10 | clear | `class:skald` `off:damage` `def:armor` `gear:rare` `skill:geyser_step` | 6 | 27.5× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJza2FsZCIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJnZXlzZXJfc3RlcCIsInJhcml0eSI6InJhcmUifSx7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsibWVhc3VyZWRfYmxhZGUiXX0seyJpZCI6ImtlZW5pbmdfc2hyaWVrIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsic3F1YXJlX3NpZ2lsIiwidGltZV9mdXNlIl19LHsiaWQiOiJmdXJvciIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInBvdGVuY3kiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjEwMzU5ODMwNTd9 --seeds 8 --base-seed 3695878539`</details> |
| L10 | clear | `class:skald` `off:damage` `def:evasion` `gear:rare` `skill:impale_lance` | 6 | 27.5× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJza2FsZCIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJpbXBhbGVfbGFuY2UiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiZG9taW5hdGluZ19ibG93Il19LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJtZWFzdXJlZF9ibGFkZSJdfSx7ImlkIjoiaG9uZXlkZXdfbHVyZSIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsidXByb290ZXIiLCJ3cmFpdGhfcGFzc2FnZSJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjoyMDAxMTg3OTUyfQ --seeds 8 --base-seed 3695878539`</details> |
| L20 | offense | `class:sentinel` `off:damage` `def:evasion` `gear:rare` `skill:haymaker` | 521402.8 | 9625.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJzZW50aW5lbCIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJoYXltYWtlciIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImVmZmljaWVuY3kiLCJzdG9yZWRfdmVyZGljdCIsInZhbXBpcmljIl0sImxpbWIiOjF9LHsiaWQiOiJ2ZW5vbV9ib2x0IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Mn0seyJpZCI6InN1bW1vbl9ib25lX2dvbGVtIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbInN0ZWFkeV9uZXJ2ZSIsIm1hcnJvd2JvdW5kX3ZpZ29yIiwidmlvbGVudF9hcnJpdmFsIl0sImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJvdmVyY2hhcmdlIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjgyNDY2NzQ5OSwidW5pcXVlcyI6eyJhbXVsZXQiOiJtb3VybmluZ19iZWxsIiwiaGVsbWV0IjoiY2luZGVydmlnaWwifX0 --seeds 8 --base-seed 3908496205`</details> |
| L20 | offense | `class:flagellant` `off:crit` `def:none` `gear:rare` `skill:storm_call` | 493735.5 | 9115× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmbGFnZWxsYW50IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6InN0b3JtX2NhbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ0aW1lX2Z1c2UiLCJ1bWJyYWxfcG93ZXIiLCJzdGF0aWNfYnVpbGR1cCIsInNhbmN0YWxfY2F1dGVyeSJdLCJsaW1iIjowfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIl0sImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJjcmVzY2VuZG8iXX1dLCJvZmYiOiJjcml0IiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjExNzkwNTYwMjMsInVuaXF1ZXMiOnsiYmVsdCI6ImJsb29kbGV0dGVyc19naXJkbGUiLCJib290cyI6InJpbWV3YWtlIn19 --seeds 8 --base-seed 1154597047`</details> |
| L20 | clear | `class:juggernaut` `off:speed` `def:none` `gear:rare` `skill:doom_bell` | 6 | 25.7× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNoYXR0ZXJnbGFzcyJdfSx7ImlkIjoiYmVja29uX3BhbGV3aXNwcyIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJtb3VudGluZ19mcmVuenkiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfSx7ImlkIjoiY29uc2VjcmF0aW9uIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsibWFkZGVuaW5nX21pYXNtYSIsImF1c3Rlcml0eSJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMDc0MjAxNzksInVuaXF1ZXMiOnsiYW11bGV0Ijoicm91bmRlbGF5In19 --seeds 8 --base-seed 1151077903`</details> |
| L20 | clear | `class:juggernaut` `off:speed` `def:none` `gear:rare` `skill:doom_bell` | 6 | 25.7× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNoYXR0ZXJnbGFzcyJdfSx7ImlkIjoiYmVja29uX3BhbGV3aXNwcyIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJtb3VudGluZ19mcmVuenkiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfSx7ImlkIjoiY29uc2VjcmF0aW9uIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsibWFkZGVuaW5nX21pYXNtYSIsImF1c3Rlcml0eSJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMDc0MjAxNzl9 --seeds 8 --base-seed 1151077903`</details> |
| L40 | offense | `class:apothecary` `off:damage` `def:none` `gear:rare` `skill:blood_mortgage` | 955190 | 10459.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJhcG90aGVjYXJ5IiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImJsb29kX21vcnRnYWdlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsicXVpZXRfaGFuZCIsIndhcmRpbmdfZmxlc2giLCJzdG9yZWRfdmVyZGljdCIsImZyYWdtZW50YXRpb24iXSwibGltYiI6MX0seyJpZCI6InNoYW1ibGVyX2hvcmRlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsicGx1c19taW5pb24iLCJyYXZlbm91c19wYWN0IiwiY2FzY2FkaW5nX2NhbGwiLCJlcGhlbWVyYWwiXSwibGltYiI6MX0seyJpZCI6InZvbGNhbm8iLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsiZXh0ZXJtaW5hdG9yIl19LHsiaWQiOiJib2x0X3JlcGVhdGVyIiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImZsYW1lZm9yZ2VkIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjQ3MTQ3MzQ3MywidW5pcXVlcyI6eyJoZWxtZXQiOiJncmF2ZWJsb29tIiwicmluZzEiOiJjb21tb25fcHVsc2UifX0 --seeds 8 --base-seed 3487892722`</details> |
| L40 | offense | `class:blademaster` `off:damage` `def:life` `gear:rare` `skill:shatterstep` | 934732 | 10235.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJibGFkZW1hc3RlciIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJzaGF0dGVyc3RlcCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImN1dHRocm9hdCIsInVwcm9vdGVyIiwic2xvd19icmV3IiwiYnVsd2Fya19zaGFyZHMiXX0seyJpZCI6InN1bW1vbl9ib25lX2dvbGVtIiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInN0ZWFkeV9uZXJ2ZSJdLCJsaW1iIjowfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZGVzcGVyYXRpb24iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJsaWZlIiwiZ2VhciI6InJhcmUiLCJncyI6MTk3OTExMTYyMSwidW5pcXVlcyI6eyJnbG92ZXMiOiJ0aXRhbnNfZ3Jhc3AiLCJoZWxtZXQiOiJjaW5kZXJ2aWdpbCJ9fQ --seeds 8 --base-seed 2959574200`</details> |
| L40 | clear | `class:breaker` `off:damage` `def:evasion` `gear:rare` `skill:purity_of_elements` | 6 | 26.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJicmVha2VyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6InB1cml0eV9vZl9lbGVtZW50cyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImRlc3BlcmF0ZV9tZWFzdXJlcyIsInVwcm9vdGVyIiwiZWZmaWNpZW5jeSIsIm92ZXJtYXRjaCJdLCJsaW1iIjoxfSx7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibGVnZW5kYXJ5In1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJldmFzaW9uIiwiZ2VhciI6InJhcmUiLCJncyI6OTUxODY3MzQ5LCJ1bmlxdWVzIjp7ImJlbHQiOiJzdG9ybV90aXRoZSJ9fQ --seeds 8 --base-seed 2698949460`</details> |
| L40 | clear | `class:breaker` `off:damage` `def:evasion` `gear:rare` `skill:beckon_palewisps` | 6 | 26.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJicmVha2VyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImJlY2tvbl9wYWxld2lzcHMiLCJyYXJpdHkiOiJsZWdlbmRhcnkifSx7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibGVnZW5kYXJ5In1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJldmFzaW9uIiwiZ2VhciI6InJhcmUiLCJncyI6OTUxODY3MzQ5LCJ1bmlxdWVzIjp7ImJlbHQiOiJzdG9ybV90aXRoZSJ9fQ --seeds 8 --base-seed 2698949460`</details> |

Playstyles at L5, best build found per style against the band's median style (50 styles): strongest `area · physical` 213424.9 (4.07×), `projectile · physical` 175213.3 (3.34×), `area · lightning` 120945.1 (2.3×), `target · lightning` 119827.1 (2.28×); weakest `target · chaos` 16737.6 (0.32×), `construct · cold` 24088.3 (0.46×), `melee · cold` 25501.2 (0.49×), `court · cold` 25808.6 (0.49×).

Playstyles at L10, best build found per style against the band's median style (50 styles): strongest `mark · physical` 200388.2 (1.9×), `area · fire` 184203 (1.74×), `mark · lightning` 171206 (1.62×), `projectile · fire` 169296.3 (1.6×); weakest `target · chaos` 48480.4 (0.46×), `melee · chaos` 52176.8 (0.49×), `mark · chaos` 52660.8 (0.5×), `detonate · lightning` 69216.7 (0.66×).

Playstyles at L20, best build found per style against the band's median style (50 styles): strongest `melee · lightning` 994725.6 (1.74×), `projectile · fire` 937671.1 (1.64×), `projectile · lightning` 935798.9 (1.64×), `area · fire` 883281.8 (1.55×); weakest `detonate · lightning` 255369.1 (0.45×), `mark · lightning` 306828.1 (0.54×), `construct · physical` 331364.9 (0.58×), `court · chaos` 364357 (0.64×).

Playstyles at L40, best build found per style against the band's median style (50 styles): strongest `target · chaos` 995957.3 (1.07×), `self · lightning` 993833.3 (1.07×), `area · lightning` 993094 (1.07×), `detonate · fire` 992454 (1.07×); weakest `court · lightning` 633524.8 (0.68×), `target · lightning` 688189.9 (0.74×), `mark · fire` 716326.5 (0.77×), `aura · physical` 738358.5 (0.79×).

Main effects at L5 over 12108 rows: strongest `limb:summon_bone_golem#0` 33.08×, `skill:grasping_chasm` 32.29×, `limb:raise_dead#0` 16.97×, `limb:summon_bone_golem#1` 15.07×, `skill:ice_shards` 13.57×; weakest `limb:shadow_step#1` 0.05×, `limb:shadow_step#0` 0.08×, `limb:warp#0` 0.11×, `skill:raise_dead` 0.11×, `limb:war_chant#1` 0.13×.

Main effects at L10 over 18593 rows: strongest `skill:grasping_chasm` 32.95×, `primary:aegis_ward` 26.24×, `limb:summon_bone_golem#0` 24.55×, `limb:summon_bone_golem#1` 18.47×, `skill:ice_shards` 17.45×; weakest `limb:aegis_ward#0` 0.03×, `limb:aegis_ward#1` 0.04×, `limb:shadow_step#0` 0.05×, `limb:decoy#0` 0.06×, `skill:whirling_reap` 0.1×.

Main effects at L20 over 23442 rows: strongest `limb:summon_bone_golem#1` 58.97×, `limb:summon_bone_golem#0` 52.47×, `limb:stone_rampart#1` 44.19×, `skill:infernal_bombardment` 28.83×, `primary:aegis_ward` 28.56×; weakest `limb:aegis_ward#1` 0.03×, `limb:aegis_ward#0` 0.03×, `skill:haymaker` 0.05×, `limb:raise_gnatveil#1` 0.08×, `skill:summon_bone_golem` 0.13×.

Main effects at L40 over 24338 rows: strongest `limb:shambler_horde#1` 84.01×, `skill:ice_shards` 51.68×, `limb:summon_bone_golem#0` 51.68×, `limb:summon_bone_golem#1` 47.84×, `primary:infernal_bombardment` 33.36×; weakest `primary:summon_bone_golem` 0.02×, `limb:aegis_ward#0` 0.03×, `skill:perfect_strike` 0.06×, `limb:aegis_ward#1` 0.07×, `limb:war_chant#0` 0.07×.

**Other combinations far off the sum of their parts**, confirmed on fresh dice (17 tried):

- `class:beguiler + primary:lightning_blast + support:summon_phantasm + unique:squallstep`: measured 30.1, its parts predict 4132.4. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZWd1aWxlciIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJsaWdodG5pbmdfYmxhc3QiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiYXBvdGhlb3NpcyIsInN1bW1vbl9waGFudGFzbSIsImJ1bHdhcmtfc2hhcmRzIl19LHsiaWQiOiJyZW5ldyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImNhc3Rfb25fZGFtYWdlX3Rha2VuIiwiY2FzdF9vbl9jcml0Il19LHsiaWQiOiJ2YW1waXJpY19lbWJyYWNlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsic2xvd19icmV3Il19LHsiaWQiOiJlbWJlcmJpbmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJtZWFzdXJlZF9ibGFkZSIsIm1lYXN1cmVkX2Jsb3dzIiwid2lkZW5pbmciLCJkZWVwX3Jlc2VydmVzIl19XSwib2ZmIjoiY3JpdCIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6NDczNjkzODQwLCJ1bmlxdWVzIjp7ImNoZXN0IjoiYWVnaXNfb2ZfdGhlX2Ryb3duZWQiLCJsZWdzIjoic3F1YWxsc3RlcCJ9fQ:spar --seeds 30 --base-seed 2827301857`</details>
- `class:trapper + support:accelerando + support:crescendo + support:legion_call`: measured 0.4, its parts predict 25.2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ0cmFwcGVyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6InRveGljX2Nsb3VkIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsic2llZ2VicmVha2VyIiwiZXhlY3V0aW9uZXJzX2VkZ2UiLCJhY2NlbGVyYW5kbyIsIm1vbm9saXRoIl19LHsiaWQiOiJpcm9uX3dhcmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ3aWxkX2FiYW5kb24iXX0seyJpZCI6ImJvbmVfcHJpc29uIiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJ1aWxkaW5nX3JoeXRobSIsImxlZ2lvbl9jYWxsIiwiYXJjaG9uc193ZWxsc3ByaW5nIl19LHsiaWQiOiJhZWdpc193YXJkIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiY2FzY2FkZSIsImNyZXNjZW5kbyIsIm5vX21hbnNfbGFuZCIsImFsYWNyaXR5Il0sImxpbWIiOjB9XSwib2ZmIjoiY3JpdCIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjoxNzkzOTM5OTE3LCJ1bmlxdWVzIjp7ImFtdWxldCI6ImJlbGx3ZXRoZXIifX0:spar --seeds 30 --base-seed 2827301857`</details>
- `class:firebrand + support:siegebreaker + support:tethered_orbit + support:desperate_measures`: measured 9.5, its parts predict 57.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmaXJlYnJhbmQiLCJsdmwiOjEwLCJza2lsbHMiOlt7ImlkIjoibWFyayIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJkZXNwZXJhdGVfbWVhc3VyZXMiLCJzbG93X21hdGNoIiwicXVpZXRfaGFuZCJdfSx7ImlkIjoiYmF0dGxlX3N0YW5kYXJkIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImZsZWV0Zm9vdCIsInNpZWdlYnJlYWtlciIsImxvYWRfYmVhcmluZ19mbGF3Il0sImxpbWIiOjF9LHsiaWQiOiJpbXBlcmlvdXNfYmFycmFnZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImNvcnJvc2lvbiIsInRldGhlcmVkX29yYml0IiwiZ2lhbnRzYmFuZSJdfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTg0ODk0NDgyMCwidW5pcXVlcyI6eyJiZWx0Ijoid2ludGVyX2FmdGVyX3lvdSJ9fQ:spar --seeds 30 --base-seed 2827301857`</details>
- `class:runeweaver + support:shatterglass + unique:bloodletters_girdle + support:no_mans_land`: measured 0.3, its parts predict 1.4. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJydW5ld2VhdmVyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoiY3JlZXBpbmdfZnJvc3QiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbInNoYXR0ZXJnbGFzcyIsImNhc3Rfd2hpbGVfZ3VhcmRpbmciXX0seyJpZCI6ImJlY2tvbl9wYWxld2lzcHMiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbIndlYXRoZXJ2YW5lIl19LHsiaWQiOiJhbGFybV9yZWVrIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJub19tYW5zX2xhbmQiLCJvdmVybWF0Y2giXX1dLCJvZmYiOiJzcGVlZCIsImRlZiI6Im5vbmUiLCJnZWFyIjoicmFyZSIsImdzIjoxNTYxNzI4NTkyLCJ1bmlxdWVzIjp7ImJlbHQiOiJibG9vZGxldHRlcnNfZ2lyZGxlIn19:spar --seeds 30 --base-seed 2827301857`</details>

## Tuning reads

Standing tables to tune from. Advisory.

**What +10 of each attribute is worth**, median across the roster at L20 geared (share of output on the sparring lane, share of time survived on the survival clock):

| attribute | output | time survived | classes where it did nothing |
|---|---:|---:|---:|
| strength | +15% | +2% | 0 of 39 |
| finesse | +3% | 0% | 1 of 39 |
| intelligence | +3% | 0% | 0 of 39 |
| wisdom | +2% | 0% | 0 of 39 |
| willpower | +2% | +1% | 0 of 39 |
| prowess | 0% | 0% | 1 of 39 |
| fortitude | 0% | +1% | 0 of 39 |
| dexterity | 0% | +1% | 0 of 39 |
| charisma | 0% | 0% | 0 of 39 |
| vitality | 0% | +8% | 0 of 39 |

**Support power**, median output change across the hosts each gem works on. Strongest: `fire_walker` +1361%, `sundering_flight` +214%, `polyphony` +149%, `resounding_echo` +115%, `crescendo` +109%, `volley` +96%, `mana_feeder` +91%, `elemental_conduction` +91%. Weakest: `orbital_sweep` -76%, `austerity` -51%, `septic_bargain` -48%, `rattling_salvo` -35%, `pyre_legion` -35%, `spirit_totem` -27%, `wraith_passage` -25%, `nova_release` -20%.

**Against the target** of +10% to +15%: the median gem changes output by +9%. 25 in the band, 87 above it, 115 below it, 99 leave damage alone.

15 of these gems read off their own rig, because they need something a plain rig does not do: in the middle of a crowd (`alternating_strikes`, `unstable_flight`, `sidewinder`, `gyre`, `tethered_orbit`, `vortex`, `trueflight`, `wild_abandon`, `crosswind`); with a charge a second fed into its bank (`embargo`, `ravening`); with a guard raised (`guarded_casting`); against a plain dummy instead of a resistant one (`refraction`, `flameforged`, `rarefy`).

**Affix families** (382 measured on one magic piece against the same wardrobe without it, 12 never worn on the doll). Most output: `apply_poison` 1.93× on warrior, `apply_poison` 1.89× on magician, `quenched_edge` 1.71× on magician, `max_lightning` 1.7× on magician, `max_fire` 1.65× on magician, `apply_bleed` 1.6× on magician, `hadal_cold` 1.55× on magician, `added_cold` 1.55× on magician. Most time survived: `flat_hit_dr` 1.94× on magician, `life_on_hit` 1.91× on magician, `es_on_hit` 1.91× on magician, `flat_hit_dr` 1.8× on warrior, `proc_ward_glassburst` 1.8× on warrior, `proc_shatterplate` 1.79× on warrior. Moved nothing on these rigs: 17 families.

**What buffs, hexes, heals and wards add** (194 skills whose own numbers are not damage, at L20, against the same hero without them). Most output beside a plain strike: `infernal_bombardment` 13.95×, `summon_plaguefather` 6.44×, `summon_fire_golem` 4.84×, `flame_totem` 4.79×, `summon_flame_sprite` 4.71×, `shambler_horde` 4.2×, `bind_familiar` 4.14×, `summon_wraith` 3.96×. Most time survived on the clock: `vampiric_presence` 5.05×, `summon_wraith` 5.05×, `shambler_horde` 5.05×, `call_the_rift` 4.52×, `infernal_bombardment` 3.1×, `summon_blade_wraith` 3×, `reaper_swarm` 2.58×, `repulsor_beacon` 2.55×. 32 moved neither at any band: their value lies outside these rigs, or they do nothing.

**Standing config numbers that move the headline rigs** (elasticity: % change in the metric per % change in the number). `hero_mana_per_level` → mana_floor_pct 0.25, `DEFENSE_CFG.evasion.weight` → mana_floor_pct 0.13, `DEFENSE_CFG.evasion.weight` → dps_out 0.26, `hero_mana_per_level` → dps_out 0.21, `DEFENSE_CFG.weight.refRadius` → dps_out 0.15, `DEFENSE_CFG.weight.refRadius` → mana_floor_pct -0.08. 57 numbers moved nothing here.

**Provisional bands against the roster.** 25 of 96 band and tier rows have most of the roster outside the band. The measured spread is evidence for your sign-off, and no band changes on its own.

| metric | lane | tier | band | roster outside | measured p10 | median | p90 |
|---|---|---|---|---:|---:|---:|---:|
| player_deaths | parity | starter | L20 | 34 of 39 | 0 | 0.8 | 1 |
| player_deaths | parity | starter | L30 | 34 of 39 | 0 | 0.8 | 1 |
| player_deaths | parity | starter | L40 | 34 of 39 | 0 | 1 | 1 |
| ttk_wave_mean | parity | kitted | L20 | 31 of 36 | 12.9 | 31.7 | 50.8 |
| ttk_wave_mean | parity | geared | L20 | 30 of 36 | 11.6 | 19 | 40.8 |
| ttk_wave_mean | parity | kitted | L30 | 29 of 35 | 11.1 | 27.2 | 49.3 |
| ttk_wave_mean | parity | geared | L40 | 29 of 35 | 9.8 | 20 | 37.3 |
| ttk_wave_mean | parity | geared | L30 | 28 of 34 | 11.7 | 19.1 | 35.4 |
| ttk_wave_mean | parity | kitted | L40 | 27 of 33 | 11.1 | 27.3 | 51.4 |
| ttk_wave_mean | parity | kitted | L10 | 27 of 34 | 12.1 | 28.6 | 50 |
| ttk_wave_mean | parity | starter | L5 | 19 of 24 | 11.9 | 20.1 | 35.3 |
| ttk_wave_mean | parity | kitted | L5 | 26 of 33 | 10.4 | 23.9 | 50.7 |

## The instrument

Class expression at the top band: 38 read on the dummy, 1 need the sparring partner, 0 read only in the pack lanes, 0 mute.
Bestiary: 19710 rows measured, 100 bodies not fielded (passive or immortal fixtures). 167 bodies never swung at a hero standing idle within reach, so their threat reads as unmeasured: 104 have no skills, 31 carry kits with no damage, 9 are rooted, 7 lie in ambush, 9 only fight once fought, and 7 have a damage kit and legs and did not swing in a duel either (`cloud_grazer`, `kettle_minnow`, `sand_scorpion`, `shield_anima`, `star_grazer`, `white_hart`, `wool_aphid`).
How the bodies fought: on an idle hero the median first blow lands at 1.02s. In a duel, 24% of casts are melee, a body spends 13% of the fight within its own melee reach, and it uses 2 skills. No body pressed a skill that was refused.
Skills: 2930 rows across the bands; 903 read zero alone and are not ranked (buffs, auras and mines show nothing without a partner), 30 warned.
Suites: 91 scenarios, 20 of 104 graded metrics outside their provisional band, 12 warned.
Matrix: 116,526 of 116,526 eligible pairs probed (100%), deep lane on 23513 pairs. Verdicts: effective 75580, blind 25789, inert 11629, negligible 2218, cost_only 1310.
Against the committed ledger (8481 rows): 10640 not on file, 3747 measuring healthy. The ledger only changes through `matrix check --reconcile`.

## What ran, and what did not

| lane | units planned | ok | gate breach | crashed/killed | out of time or not run | episodes | core-hours |
|---|---:|---:|---:|---:|---:|---:|---:|
| baselines | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| audits | 4 | 4 | 0 | 0 | 0 | 0 | 0 |
| expression | 1 | 1 | 0 | 0 | 0 | 1,208 | 0.1 |
| census | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| suites | 1 | 1 | 0 | 0 | 0 | 910 | 0.2 |
| progression | 39 | 39 | 0 | 0 | 0 | 12,480 | 4.1 |
| skills | 10 | 10 | 0 | 0 | 0 | 8,790 | 1.2 |
| skills_vs | 21 | 21 | 0 | 0 | 0 | 24,192 | 4.2 |
| matchups | 24 | 24 | 0 | 0 | 0 | 13,734 | 4.7 |
| bestiary | 61 | 61 | 0 | 0 | 0 | 78,840 | 14 |
| attributes | 39 | 39 | 0 | 0 | 0 | 4,914 | 4.1 |
| affixes | 37 | 37 | 0 | 0 | 0 | 6,224 | 16.2 |
| assists | 8 | 8 | 0 | 0 | 0 | 4,704 | 3.8 |
| socket_play | 1 | 1 | 0 | 0 | 0 | 900 | 0.1 |
| globals | 4 | 4 | 0 | 0 | 0 | 1,704 | 0.3 |
| matrix | 159 | 159 | 0 | 0 | 0 | 220,912 | 36.5 |
| matrix_deep | 73 | 73 | 0 | 0 | 0 | 108,624 | 15.3 |
| search | 40 | 40 | 0 | 0 | 0 | 189,862 | 29.7 |
| archive_confirm | 38 | 38 | 0 | 0 | 0 | 22,800 | 6.4 |
| proposals | 48 | 48 | 0 | 0 | 0 | 14,714 | 3.4 |

Every planned unit ran.

Not simulated at all, by design: zone generation and XP pacing, event pressure, multiplayer, and real player skill. Pilots are simple policies, so kit ceilings are floors. Bands stay provisional until you sign them off.
