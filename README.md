# Balance farm results

Data branch: machine-written by `.github/workflows/balance-farm.yml`. Do not edit by hand.

- `latest/` the newest night: `summary.json`, `digest.md`
- `nights/<date>/` one small record per night
- `trend.jsonl` one line per night
- `state/` what the next night builds on: the search archive, measured lane costs, row snapshot

Page: https://arianna-arpg.github.io/arpg-game-world/balance/

---

# Balance farm, night of 2026-12-04

Commit [c2cd686b2f](https://github.com/arianna-arpg/arpg-game-world/commit/c2cd686b2fd6d6ac30a854e6fee716f448e0c1d3), profile `full`. 901,231 episodes, 182.5 core-hours, 334 minutes end to end. [Run](https://github.com/arianna-arpg/arpg-game-world/actions/runs/47273173506).

## 🔴 Regressions

**Baseline `smoke` moved** on 3 gated metric(s), against the baseline of 2026-10-31:
- `ttk_parity_warrior_l5` dps_in: 5.57 → 8.77 (57%, band 45%)
- `ttk_parity_warrior_l5` life_floor_pct: 64.69 → 39.77 (39%, band 30%)
- `ttk_parity_magician_l5` life_floor_pct: 25.7 → 40.7 (58%, band 30%)
- Re-measure: `npm run sim -- baseline check --suite smoke`. If the move was intended, `baseline write` belongs in the same commit as the change.

**⚠️ This night is incomplete: 8 planned unit(s) did not finish.** The sections below cover what ran, and the coverage table names the rest.

## What moved since last night

No row moved past its own noise and 10%.

## Top proposed numbers

Advisory. Nothing here has been applied, and each needs your sign-off. Each row re-measured the subject on dice the night had not seen, solved for a number through the real game, and verified it at common seeds. 18 outlier(s) did not hold up on fresh dice, or landed within 15% of their target, and were dropped.

| # | subject | change | metric: before → after | cohort target | verdict | guards |
|---:|---|---|---|---:|---|---|
| 1 | skill `shambler_horde` | `monsters.grave_shambler.explodeOnDeath`: 2.2 → 0.88 | dps_dummy: 19394.7 → 7757.9 | 653.1 | moved, closes 62% | none moved |
| 2 | support `fire_walker` | `supports.fire_walker.mods.0.value`: 0.5 → 0.2 (+1 lines, ×0.4) | dps_dummy: 106.2 → 48.9 | 23 | moved, closes 69% | none moved |
| 3 | skill `infernal_bombardment` | `monsters.bombard_demon.explodeOnDeath`: 1.6 → 0.64 | dps_dummy: 15899.4 → 6381.2 | 5080 | moved | none moved |
| 4 | skill `arclight_rain` | `skills.arclight_rain.baseDamage.physical.0`: 5 → 2 (+3 lines, ×0.4) | dps_dummy: 136.2 → 54.5 | 44.2 | moved | none moved |
| 5 | skill `voltaic_orb` | `skills.voltaic_orb.baseDamage.fire.0`: 7 → 2.8 (+3 lines, ×0.4) | dps_dummy: 45.4 → 18.4 | 15.9 | moved | none moved |
| 6 | skill `hurricane` | `skills.hurricane.baseDamage.lightning.0`: 6 → 15 (+1 lines, ×2.5) | dps_dummy: 9.4 → 23.6 | 25.1 | moved | none moved |
| 7 | skill `marshlight` | `skills.marshlight.baseDamage.chaos.0`: 9 → 3.9 (+1 lines, ×0.43) | dps_dummy: 237.3 → 102.1 | 101.8 | moved | none moved |
| 8 | skill `umbral_crescent` | `skills.umbral_crescent.baseDamage.cold.0`: 13 → 5.7 (+3 lines, ×0.44) | dps_dummy: 232.7 → 102.4 | 101.8 | moved | none moved |
| 9 | skill `ferric_annulus` | `skills.ferric_annulus.baseDamage.physical.0`: 11 → 4.4 (+3 lines, ×0.4) | dps_dummy: 574.5 → 372.5 | 94.8 | moved, closes 42% | none moved |
| 10 | skill `meridian_sunder` | `skills.meridian_sunder.baseDamage.physical.0`: 14 → 5.6 (+5 lines, ×0.4) | dps_dummy: 250.2 → 130.3 | 106 | moved, closes 83% | none moved |
| 11 | skill `summon_rubblekin` | `skills.rubble_nudge.baseDamage.physical.0`: 4 → 8.8 (+1 lines, ×2.2) | dps_dummy: 8.8 → 19.3 | 23 | moved, closes 74% | none moved |
| 12 | skill `blizzard_coil` | `skills.blizzard_coil.baseDamage.cold.0`: 5 → 2.6 (+1 lines, ×0.52) | dps_dummy: 172.6 → 89.7 | 89.9 | moved | none moved |
| 13 | class `chronomancer` | `skills.stasis_lock.baseDamage.chaos.0`: 6 → 15 (+1 lines, ×2.5) | kill_rate: 0 → 0.1 | 0.2 | moved, closes 31% | none moved |
| 14 | skill `gale_lash` | `skills.gale_lash.baseDamage.physical.0`: 9 → 17 (+1 lines, ×1.9) | dps_dummy: 18.2 → 34.7 | 35 | moved | none moved |
| 15 | support `sundering_flight` | `supports.sundering_flight.fissureTrail.damageScale`: 0.4 → 0.16 | dps_dummy: 114.6 → 69 | 41.1 | moved, closes 62% | none moved |

<details><summary>Repro commands</summary>

1. `npm run sim -- whatif --knob 'monsters.grave_shambler.explodeOnDeath*0.4' --scenarios skill:shambler_horde:40 --seeds 30 --base-seed 1833225461`. Other dials on this metric (elasticity): cooldown -0.71, useTime -0.36. Same change at other bands: `skill:shambler_horde:5` 257.8→103.1, `skill:shambler_horde:10` 768.4→307.4, `skill:shambler_horde:20` 3055.9→1222.4
2. `npm run sim -- whatif --knob 'supports.fire_walker.mods*0.4' --scenarios socketed:riftstorm:fire_walker:20 --seeds 30 --base-seed 1833225461`
3. `npm run sim -- whatif --knob 'monsters.bombard_demon.explodeOnDeath*0.4' --scenarios skill:infernal_bombardment:40 --seeds 30 --base-seed 1833225461`. Other dials on this metric (elasticity): cooldown -0.82. Same change at other bands: `skill:infernal_bombardment:5` 239.5→98.1, `skill:infernal_bombardment:10` 685.6→277.9, `skill:infernal_bombardment:20` 2626.1→1058.7
4. `npm run sim -- whatif --knob 'skills.arclight_rain.baseDamage*0.4' --scenarios skill:arclight_rain:1 --seeds 30 --base-seed 1833225461`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.22, useTime 0.15. Same change at other bands: `skill:arclight_rain:5` 153.2→61.3, `skill:arclight_rain:10` 185.9→74.4, `skill:arclight_rain:20` 234.8→93.9, `skill:arclight_rain:40` 349.1→139.6
5. `npm run sim -- whatif --knob 'skills.voltaic_orb.baseDamage*0.4' --scenarios skill:voltaic_orb:5 --seeds 30 --base-seed 1833225461`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.86. Same change at other bands: `skill:voltaic_orb:10` 50.7→20.5, `skill:voltaic_orb:20` 58.8→23.6, `skill:voltaic_orb:40` 77.7→31.2
6. `npm run sim -- whatif --knob 'skills.hurricane.baseDamage*2.5' --scenarios skill:hurricane:5 --seeds 30 --base-seed 1833225461`. Other dials on this metric (elasticity): baseDamage 1. Same change at other bands: `skill:hurricane:10` 10.3→25.7, `skill:hurricane:20` 11.9→29.8, `skill:hurricane:40` 15.8→39.5
7. `npm run sim -- whatif --knob 'skills.marshlight.baseDamage*0.43' --scenarios skill:marshlight:1 --seeds 30 --base-seed 1833225461`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.56, manaCost -0.15. Same change at other bands: `skill:marshlight:5` 254.8→109.6, `skill:marshlight:10` 298→128.1, `skill:marshlight:20` 351.2→151, `skill:marshlight:40` 514→221
8. `npm run sim -- whatif --knob 'skills.umbral_crescent.baseDamage*0.44' --scenarios skill:umbral_crescent:1 --seeds 30 --base-seed 1833225461`. Other dials on this metric (elasticity): manaCost -1.18, baseDamage 1. Same change at other bands: `skill:umbral_crescent:5` 266.5→117.3, `skill:umbral_crescent:10` 346.6→152.5, `skill:umbral_crescent:20` 503.1→221.4, `skill:umbral_crescent:40` 931.8→410
9. `npm run sim -- whatif --knob 'skills.ferric_annulus.baseDamage*0.4' --scenarios skill:ferric_annulus:40 --seeds 30 --base-seed 1833225461`. Other dials on this metric (elasticity): baseDamage 0.58, cooldown -0.35. Same change at other bands: `skill:ferric_annulus:5` 192→82.8, `skill:ferric_annulus:10` 243.1→117.8, `skill:ferric_annulus:20` 330.7→181.2
10. `npm run sim -- whatif --knob 'skills.meridian_sunder.baseDamage*0.4' --scenarios skill:meridian_sunder:1 --seeds 30 --base-seed 1833225461`. Other dials on this metric (elasticity): baseDamage 0.8, useTime -0.72, manaCost -0.08. Same change at other bands: `skill:meridian_sunder:5` 276.7→144.1, `skill:meridian_sunder:10` 337.3→175.7, `skill:meridian_sunder:20` 437.5→227.9, `skill:meridian_sunder:40` 782→407.3
11. `npm run sim -- whatif --knob 'skills.rubble_nudge.baseDamage*2.2' --scenarios skill:summon_rubblekin:10 --seeds 30 --base-seed 1833225461`. Other dials on this metric (elasticity): useTime 0.1. Same change at other bands: `skill:summon_rubblekin:5` 5.7→12.5, `skill:summon_rubblekin:20` 19.4→42.7, `skill:summon_rubblekin:40` 48.9→107.5
12. `npm run sim -- whatif --knob 'skills.blizzard_coil.baseDamage*0.52' --scenarios skill:blizzard_coil:5 --seeds 30 --base-seed 1833225461`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.48, manaCost -0.35. Same change at other bands: `skill:blizzard_coil:10` 193.9→100.8, `skill:blizzard_coil:20` 225→117, `skill:blizzard_coil:40` 297.5→154.7
13. `npm run sim -- whatif --knob 'skills.stasis_lock.baseDamage*2.5' --scenarios pressure:chronomancer:5:geared --seeds 30 --base-seed 1833225461`. Same change at other bands: `pressure:chronomancer:10:geared` 0→0.1, `pressure:chronomancer:20:geared` 0→0, `pressure:chronomancer:40:geared` 0→0
14. `npm run sim -- whatif --knob 'skills.gale_lash.baseDamage*1.9' --scenarios skill:gale_lash:5 --seeds 30 --base-seed 1833225461`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.94. Same change at other bands: `skill:gale_lash:10` 21.8→41.5, `skill:gale_lash:20` 27.3→51.8, `skill:gale_lash:40` 39.9→75.8
15. `npm run sim -- whatif --knob 'supports.sundering_flight.fissureTrail.damageScale*0.4' --scenarios socketed:ice_spear:sundering_flight:20 --seeds 30 --base-seed 1833225461`

Run from commit `c2cd686b2fd6d6ac30a854e6fee716f448e0c1d3`.
</details>

Too noisy to call: class `firebrand`, skill `surgical_strike`, class `beguiler`, class `wallwright`. The solved number moved each by less than its own seed-to-seed spread, so these need a calmer rig or more seeds before they mean anything.

### Combinations that run away

Confirmed on fresh dice at 20 times or more what their parts predict. A number this far out usually means damage feeding itself, so no single number fixes it: each needs a call on whether the feedback should be bounded.

- `class:berserker + unique:cinderstep + support:accelerando + support:seismic_march`: measured 1.6e+10 damage per second, its parts predict 43520. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZGV2b3VyaW5nX3N3YXJtIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsic2xvd19tYXRjaCJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiY2hhbWJlcmVkX2Nhc3RpbmciLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJhY2NlbGVyYW5kbyIsImVmZmljaWVuY3kiXX0seyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiY2FzdF9vbl9ibGVlZCJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImxpZmUiLCJnZWFyIjoicmFyZSIsImdzIjo4Njk3ODg1MTcsInVuaXF1ZXMiOnsiYm9vdHMiOiJjaW5kZXJzdGVwIiwiZ2xvdmVzIjoiZ2FsZXdyaWdodHMifX0:spar --seeds 30 --base-seed 1833225461`</details>
- `class:resonator + support:seismic_march + support:unleash + primary:grit_stance`: measured 1.0e+9 damage per second, its parts predict 9988.2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZmxlZXRmb290Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjo4Njk3ODg1MTcsInVuaXF1ZXMiOnsiYmVsdCI6InBhbGVfYmFyZ2FpbiIsInJpbmcxIjoiY29hbF9yZW1lbWJlcmVkIn19:spar --seeds 30 --base-seed 1833225461`</details>
- `class:guardian + support:splintered_earth + support:blood_toll + support:accelerando`: measured 5.9e+8 damage per second, its parts predict 673776.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJndWFyZGlhbiIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJmbGFtZV9jb3JlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiY2FzdF9vbl9wb2lzb24iLCJlbWJhcmdvIiwibWFycm93Ym91bmRfdmlnb3IiLCJzZWFyaW5nX2hlYXQiXX0seyJpZCI6ImNvbWJ1c3Rpb25fc3RyaWtlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiY3Jvd2RfZmF2b3IiLCJzaG9ja19jaGFuY2UiLCJjYXNjYWRlIl19LHsiaWQiOiJzdW1tb25fYm9uZV9nb2xlbSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJ1bnRvdWNoZWRfbWlnaHQiLCJ0aXRhbmljIiwicG9seXBob255Il0sImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJlbnRyb3BpY19ibG9vbSJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjoxOTMxODM0MDkwfQ:spar --seeds 30 --base-seed 1833225461`</details>
- `class:vanguard + support:seismic_march + primary:mark + support:unleash`: measured 2.2e+8 damage per second, its parts predict 33827. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ2YW5ndWFyZCIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJtYXJrIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiYmxvb2RfcHJpY2UiLCJzcGVudGJhbmUiXX0seyJpZCI6Imlnbml0ZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInBsdXNfZmlyZSJdLCJsaW1iIjowfSx7ImlkIjoidmVub21fYm9sdCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImV4dGVybWluYXRvciIsImV4cG9zdXJlIl19LHsiaWQiOiJjb21idXN0aW9uX3N0cmlrZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNlaXNtaWNfbWFyY2giLCJjcm93ZF9mYXZvciIsInVubGVhc2giLCJibG9vZF9wcmljZSJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTIwMTA4MjY2NiwidW5pcXVlcyI6eyJhbXVsZXQiOiJyb3VuZGVsYXkifX0:spar --seeds 30 --base-seed 1833225461`</details>
- `class:resonator + support:accelerando + support:seismic_march + support:unleash`: measured 1.3e+7 damage per second, its parts predict 40960.7. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJhY2NlbGVyYW5kbyIsInBhdGllbnRfZnVyeSJdfSx7ImlkIjoicmVwdWxzb3JfYmVhY29uIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjg2OTc4ODUxNywidW5pcXVlcyI6eyJiZWx0IjoicGFsZV9iYXJnYWluIiwicmluZzEiOiJjb2FsX3JlbWVtYmVyZWQifX0:spar --seeds 30 --base-seed 1833225461`</details>
- `class:runeweaver + support:seismic_march + primary:mark + support:unleash`: measured 7799307 damage per second, its parts predict 37450. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJydW5ld2VhdmVyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJibG9vZF9wcmljZSIsImV4dGVybWluYXRvciJdfSx7ImlkIjoiaWduaXRlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsicGx1c19maXJlIl0sImxpbWIiOjB9LHsiaWQiOiJ2ZW5vbV9ib2x0IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiZXh0ZXJtaW5hdG9yIl19LHsiaWQiOiJjb21idXN0aW9uX3N0cmlrZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNlaXNtaWNfbWFyY2giLCJjcm93ZF9mYXZvciIsInVubGVhc2giLCJhdXN0ZXJpdHkiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjEyMDEwODI2NjYsInVuaXF1ZXMiOnsiYW11bGV0Ijoicm91bmRlbGF5In19:spar --seeds 30 --base-seed 1833225461`</details>
- `class:pyromancer + support:seismic_march + primary:mark + support:unleash`: measured 7304824.5 damage per second, its parts predict 9256.7. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJweXJvbWFuY2VyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJibG9vZF9wcmljZSIsInNwZW50YmFuZSJdfSx7ImlkIjoiaWduaXRlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsicGx1c19maXJlIl0sImxpbWIiOjB9LHsiaWQiOiJ3b3JkX29mX2Rvb20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJ2ZXNwZXJfcGVuZHVsdW0iLCJjYXN0X29uX2RhbWFnZV90YWtlbiJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiY3Jvd2RfZmF2b3IiLCJ1bmxlYXNoIiwiYXVzdGVyaXR5Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjoxMjAxMDgyNjY2LCJ1bmlxdWVzIjp7ImFtdWxldCI6InJvdW5kZWxheSJ9fQ:spar --seeds 30 --base-seed 1833225461`</details>
- `class:berserker + unique:cinderstep + support:thoughtburn + support:seismic_march`: measured 4848851.7 damage per second, its parts predict 66803.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoib3JiaXRhbF9ibGFkZXMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJyaW5naW5nX3JlcG9ydCIsImNhc3Rfb25fb3ZlcmNoYXJnZSJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJzdW1tb25fcGhhbnRhc20iLCJ0aG91Z2h0YnVybiJdfSx7ImlkIjoicmVwdWxzb3JfYmVhY29uIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJwb2x5cGhvbnkiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6ODY5Nzg4NTE3LCJ1bmlxdWVzIjp7ImJvb3RzIjoiY2luZGVyc3RlcCIsImdsb3ZlcyI6ImdhbGV3cmlnaHRzIn19:spar --seeds 30 --base-seed 1833225461`</details>
- `class:apothecary + unique:cindervigil + support:corpsefire + support:mana_feeder`: measured 658946.6 damage per second, its parts predict 3226. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJhcG90aGVjYXJ5IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJzcGVudGJhbmUiLCJzdG9yZWRfdmVyZGljdCIsIm1lYXN1cmVkX2JsYWRlIiwic2xvd19icmV3Il19LHsiaWQiOiJkZXZvdXJpbmdfc3dhcm0iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJtYW5hX2ZlZWRlciJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJxdWlldF9oYW5kIiwiY29ycHNlZmlyZSJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjo3NTUzMzMxNzcsInVuaXF1ZXMiOnsiaGVsbWV0IjoiY2luZGVydmlnaWwiLCJyaW5nMSI6InNoYXJlZF9jdXAifX0:spar --seeds 30 --base-seed 1833225461`</details>
- `class:warrior + support:measured_blows + support:bulwark_shards + support:polyphony`: measured 9963.8 damage per second, its parts predict 100.9. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ3YXJyaW9yIiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImNvdmVuYW50X29mX3RoZV9keWluZ19jaG9pciIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImRlZXBfcmVzZXJ2ZXMiLCJwb2x5cGhvbnkiXSwibGltYiI6MH0seyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImRlZXBfcmVzZXJ2ZXMiLCJtZWFzdXJlZF9ibG93cyJdfSx7ImlkIjoiZ2xhcmVfaWNlIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJidWx3YXJrX3NoYXJkcyJdfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6ODA2NjcxODYyLCJ1bmlxdWVzIjp7ImJvb3RzIjoicmltZXdha2UiLCJoZWxtZXQiOiJoYWxvX25pbnRoX2Nob2lyIn19:spar --seeds 30 --base-seed 1833225461`</details>

### Flagged for your decision

The numbers an author would reach for did not move these enough. They are not proposals: each needs a call on whether the mechanic is right, and none has been touched.

- monster_threat `grave_shambler`: The numbers an author would reach for barely move this: monsterDamage.grave_shambler.all ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- skill_assist `carapace_of_the_chitin_queen`: The numbers an author would reach for barely move this: skills.carapace_of_the_chitin_queen.effects.2.amount & skills.carapace_of_the_chitin_queen.effects.3.mods ×0.4 closes 4%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- support `orbital_sweep`: The numbers an author would reach for barely move this: supports.orbital_sweep.mods[stat=damage].value ×2.5 closes 4%; supports.orbital_sweep.mods ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `necromancer`: The numbers an author would reach for barely move this: skills.poison_nova.baseDamage ×0.4 closes 8%; skills.despair.baseDamage ×1 closes 0%; skills.poison_nova.baseDamage & skills.despair.baseDamage ×0.4 closes 8%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `proc_vaporize`: The numbers an author would reach for barely move this: affixes.proc_vaporize.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- support `septic_bargain`: The numbers an author would reach for barely move this: supports.septic_bargain.mods ×2.5 closes 9%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `armor_pct`: The numbers an author would reach for barely move this: affixes.armor_pct.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `hybrid_armor_dot`: The numbers an author would reach for barely move this: affixes.hybrid_armor_dot.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `area_avoidance`: The numbers an author would reach for barely move this: affixes.area_avoidance.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- monster_durability `stygian_doll`: The numbers an author would reach for barely move this: monsters.stygian_doll.base.life ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.

## Outliers

416 rows sit far from their cohort (log-scale median and MAD, z ≥ 3 and a ratio past 1.8× or 0.55×), 11 of them new tonight. Warned rows and zero rows never enter a cohort.

| | kind | subject | metric | value | cohort median | ratio | z | cohort |
|---|---|---|---|---:|---:|---:|---:|---|
|  | support | `orbital_sweep` | output_multiplier | 0.2 | 1 | 0.17× | -30.9 | supports · effective hosts |
|  | support | `fire_walker` | output_multiplier | 4.7 | 1 | 4.54× | 26.8 | supports · effective hosts |
|  | support | `sundering_flight` | output_multiplier | 3.1 | 1 | 2.99× | 19.4 | supports · effective hosts |
|  | affix | `apply_poison` | dps_out | 248.2 | 153.6 | 11.62× | 14.1 | L20 · warrior · affix output |
|  | support | `austerity` | output_multiplier | 0.5 | 1 | 0.48× | -13.1 | supports · effective hosts |
|  | monster_threat | `brood_matron` | dps_in | 0 | 17 | 0× | -12.7 | L25 · magician · body |
|  | monster_threat | `altar_taper` | dps_in | 0 | 17 | 0× | -12 | L25 · magician · body |
|  | affix | `area_avoidance` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `gauge_chord_cast_speed` | dps_out | 69.3 | 73.4 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `sinter_slag` | dps_out | 76.9 | 83.8 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `armor_flat` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `attr_dexterity` | dps_out | 78 | 83.8 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `gloam_shroud` | dps_out | 145.7 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `hybrid_armor_life` | dps_out | 77 | 83.8 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `ailment_magnitude` | dps_out | 69.6 | 75.2 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `hybrid_armor_poise` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `hybrid_armor_dot` | dps_out | 146.3 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `proc_vaporize` | dps_out | 178.4 | 193.5 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `proc_shatterplate` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `armor_pct` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | support | `septic_bargain` | output_multiplier | 0.5 | 1 | 0.52× | -11.4 | supports · effective hosts |
|  | affix | `apply_bleed` | dps_out | 209.7 | 153.6 | 6.37× | 10.6 | L20 · warrior · affix output |
|  | class | `chronomancer` | kill_rate | 0 | 0.5 | 0.02× | -10.4 | L40 · geared · pressure · kill_rate |
|  | monster_threat | `seatless_usher` | dps_in | 0.1 | 17 | 0× | -10 | L25 · magician · body |
|  | class | `chronomancer` | kill_rate | 0 | 0.4 | 0.02× | -9.9 | L5 · geared · pressure · kill_rate |

<details><summary>Re-measure any of these</summary>

- orbital_sweep: `npm run sim -- run --refs socketed:hundred_palm_nirvana:orbital_sweep:20 --seeds 10`
- fire_walker: `npm run sim -- run --refs socketed:riftstorm:fire_walker:20 --seeds 10`
- sundering_flight: `npm run sim -- run --refs socketed:ice_spear:sundering_flight:20 --seeds 10`
- apply_poison: `npm run sim -- run --refs affix:warrior:20:helmet:apply_poison:10397677:spar --seeds 10`
- austerity: `npm run sim -- run --refs socketed:starfall_shard:austerity:20 --seeds 10`
- brood_matron: `npm run sim -- run --refs threat:starter_magician_l25:brood_matron:25 --seeds 10`
- altar_taper: `npm run sim -- run --refs threat:starter_magician_l25:altar_taper:25 --seeds 10`
- area_avoidance: `npm run sim -- run --refs affix:warrior:20:helmet:area_avoidance:10397677:spar --seeds 10`
- gauge_chord_cast_speed: `npm run sim -- run --refs affix:warrior:20:gloves:gauge_chord_cast_speed:5352222:spar --seeds 10`
- sinter_slag: `npm run sim -- run --refs affix:warrior:20:helmet:sinter_slag:5352222:spar --seeds 10`
- armor_flat: `npm run sim -- run --refs affix:warrior:20:helmet:armor_flat:5352222:spar --seeds 10`
- attr_dexterity: `npm run sim -- run --refs affix:warrior:20:helmet:attr_dexterity:10397677:spar --seeds 10`
- gloam_shroud: `npm run sim -- run --refs affix:warrior:20:helmet:gloam_shroud:5352222:spar --seeds 10`
- hybrid_armor_life: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_life:5352222:spar --seeds 10`
- ailment_magnitude: `npm run sim -- run --refs affix:warrior:20:amulet:ailment_magnitude:10397677:spar --seeds 10`
- hybrid_armor_poise: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_poise:5352222:spar --seeds 10`
- hybrid_armor_dot: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_dot:10397677:spar --seeds 10`
- proc_vaporize: `npm run sim -- run --refs affix:warrior:20:gloves:proc_vaporize:10397677:spar --seeds 10`
- proc_shatterplate: `npm run sim -- run --refs affix:warrior:20:helmet:proc_shatterplate:5352222:spar --seeds 10`
- armor_pct: `npm run sim -- run --refs affix:warrior:20:helmet:armor_pct:10397677:spar --seeds 10`
- septic_bargain: `npm run sim -- run --refs socketed:pyroclast_bolt:septic_bargain:20 --seeds 10`
- apply_bleed: `npm run sim -- run --refs affix:warrior:20:helmet:apply_bleed:10397677:spar --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:40:geared --seeds 10`
- seatless_usher: `npm run sim -- run --refs threat:starter_magician_l25:seatless_usher:25 --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:5:geared --seeds 10`

</details>

## Build search

59,155 candidates tonight (14,936 refused by the real gates), 2,922,116 over 36 night(s). The archive holds 1439 elite rows; 1424 were re-measured on this commit. Tried so far in a legal build: 39 of 39 classes, 740 of 740 primarys, 768 of 768 skills, 542 of 542 supports, 61 of 61 uniques.

| band | objective | build (top factors) | value | × band median | repro |
|---|---|---|---:|---:|---|
| L5 | offense | `class:magician` `off:crit` `def:evasion` `gear:rare` `skill:squall_rune` | 195235.2 | 5427.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6InNxdWFsbF9ydW5lIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJhdF90aGVfYnJpbmsiXX0seyJpZCI6InN0b3JtYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInRlbXBlc3RfcmFuZ2UiLCJzcXVhcmVfc2lnaWwiXX0seyJpZCI6ImVtYmVyYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImZyYWdtZW50YXRpb24iLCJhY2NlbGVyYW5kbyIsImJsb29kX3RvbGwiXX0seyJpZCI6ImljZV9zaGFyZHMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmb3JraW5nIiwibW91bnRpbmdfZnJlbnp5IiwicGFydGluZ19qdWRnZW1lbnQiLCJzdW5kZXJpbmdfZmxpZ2h0Il19XSwib2ZmIjoiY3JpdCIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjo0NjU3OTk2MDcsInVuaXF1ZXMiOnsiZ2xvdmVzIjoidGl0YW5zX2dyYXNwIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 2254932866`</details> |
| L5 | offense | `class:magician` `off:crit` `def:none` `gear:rare` `skill:creeping_frost` | 190578.1 | 5298.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6ImNyZWVwaW5nX2Zyb3N0IiwicmFyaXR5IjoibWFnaWMifSx7ImlkIjoic3Rvcm1iaW5kIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsidGVtcGVzdF9yYW5nZSIsInNxdWFyZV9zaWdpbCJdfSx7ImlkIjoiZW1iZXJiaW5kIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiZnJhZ21lbnRhdGlvbiIsImFjY2VsZXJhbmRvIiwiYmxvb2RfdG9sbCJdfSx7ImlkIjoiaWNlX3NoYXJkcyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImZvcmtpbmciLCJtb3VudGluZ19mcmVuenkiLCJwYXJ0aW5nX2p1ZGdlbWVudCIsInN1bmRlcmluZ19mbGlnaHQiXX1dLCJvZmYiOiJjcml0IiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjQ2NTc5OTYwNywidW5pcXVlcyI6eyJnbG92ZXMiOiJ0aXRhbnNfZ3Jhc3AiLCJyaW5nMSI6ImVtYmVyYnJhbmQifX0 --seeds 8 --base-seed 2254932866`</details> |
| L5 | clear | `class:magician` `off:speed` `def:armor` `gear:rare` `skill:glacial_bulwark` | 6 | 24.5× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6ImdsYWNpYWxfYnVsd2FyayIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsic2xpcHN0cmVhbSJdfSx7ImlkIjoibG9uZ19jb2xkIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsic2llZ2VicmVha2VyIiwiZG9taW5pb25fdGl0aGUiLCJ3aWRlbmluZyIsIm1hbmFfZmVlZGVyIl0sImxpbWIiOjB9LHsiaWQiOiJpbmZlcm5hbF9jYW5ub25hZGUiLCJyYXJpdHkiOiJtYWdpYyJ9XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjU1MzA0MDkxNywidW5pcXVlcyI6eyJhbXVsZXQiOiJzdG9ybWNhbGwiLCJiZWx0IjoiYmxvb2RsZXR0ZXJzX2dpcmRsZSJ9fQ --seeds 8 --base-seed 2254932866`</details> |
| L5 | clear | `class:resonator` `off:speed` `def:none` `gear:rare` `skill:verdict` | 2.7 | 11× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjUsInNraWxscyI6W3siaWQiOiJ2ZXJkaWN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ2b2lkcmVuZCIsImNhc3Rfb25fZmxhd2xlc3MiXSwibGltYiI6MX0seyJpZCI6ImNvbnNlY3JhdGlvbiIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInRhdXRfd2lyZSIsIndoaXJsaW5nX3NpZ2lsIl0sImxpbWIiOjB9LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxfSx7ImlkIjoidHJhbnNmaXhpbmdfZ2F6ZSIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZnJlZXplX2NoYW5jZSJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjM3NzkyODUyOSwidW5pcXVlcyI6eyJnbG92ZXMiOiJ0aXRhbnNfZ3Jhc3AiLCJoZWxtZXQiOiJncmF2ZWJsb29tIn19 --seeds 8 --base-seed 2232813691`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:gather_the_dead` | 96452.3 | 2295.7× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJnYXRoZXJfdGhlX2RlYWQiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiY29ycHNlX3dhZ29uIiwiaGl2ZWJvcm4iXX0seyJpZCI6InN1bW1vbl9zY2FyZWNyb3ciLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ0aXRhbmljIiwiYWxhY3JpdHkiLCJzbGlwc3RyZWFtIl19LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJkZXNwZXJhdGlvbiJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTgyOTU0NzkyNiwidW5pcXVlcyI6eyJjaGVzdCI6InRoZV91bm1vdmVkIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 770889849`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:purity_of_fire` | 92108.6 | 2192.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJwdXJpdHlfb2ZfZmlyZSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJ3YXJkaW5nX2ZsZXNoIl19LHsiaWQiOiJzdW1tb25fc2NhcmVjcm93IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsidGl0YW5pYyIsImFsYWNyaXR5Iiwic2xpcHN0cmVhbSJdfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZGVzcGVyYXRpb24iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjE4Mjk1NDc5MjYsInVuaXF1ZXMiOnsiY2hlc3QiOiJ0aGVfdW5tb3ZlZCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ --seeds 8 --base-seed 770889849`</details> |
| L10 | clear | `class:skald` `off:damage` `def:armor` `gear:rare` `skill:geyser_step` | 6 | 26× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJza2FsZCIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJnZXlzZXJfc3RlcCIsInJhcml0eSI6InJhcmUifSx7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsibWVhc3VyZWRfYmxhZGUiXX0seyJpZCI6ImtlZW5pbmdfc2hyaWVrIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsic3F1YXJlX3NpZ2lsIiwidGltZV9mdXNlIl19LHsiaWQiOiJmdXJvciIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInBvdGVuY3kiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjEwMzU5ODMwNTd9 --seeds 8 --base-seed 2423585370`</details> |
| L10 | clear | `class:skald` `off:damage` `def:evasion` `gear:rare` `skill:impale_lance` | 6 | 26× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJza2FsZCIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJpbXBhbGVfbGFuY2UiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiZG9taW5hdGluZ19ibG93Il19LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJtZWFzdXJlZF9ibGFkZSJdfSx7ImlkIjoiaG9uZXlkZXdfbHVyZSIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsidXByb290ZXIiLCJ3cmFpdGhfcGFzc2FnZSJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjoyMDAxMTg3OTUyfQ --seeds 8 --base-seed 2423585370`</details> |
| L20 | offense | `class:guardian` `off:damage` `def:ward` `gear:rare` `skill:combustion_strike` | 725480.1 | 12622.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJndWFyZGlhbiIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJjb21idXN0aW9uX3N0cmlrZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNyb3dkX2Zhdm9yIiwic2hvY2tfY2hhbmNlIiwiY2FzY2FkZSJdfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIiwidGl0YW5pYyIsInBvbHlwaG9ueSJdLCJsaW1iIjowfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZW50cm9waWNfYmxvb20iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTY0NjI1NDAxMiwidW5pcXVlcyI6eyJoZWxtZXQiOiJncmF2ZWJsb29tIn19 --seeds 8 --base-seed 100932848`</details> |
| L20 | offense | `class:sentinel` `off:damage` `def:evasion` `gear:rare` `skill:haymaker` | 666771.2 | 11600.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJzZW50aW5lbCIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJoYXltYWtlciIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImVmZmljaWVuY3kiLCJzdG9yZWRfdmVyZGljdCIsInZhbXBpcmljIl0sImxpbWIiOjF9LHsiaWQiOiJ2ZW5vbV9ib2x0IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Mn0seyJpZCI6InN1bW1vbl9ib25lX2dvbGVtIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbInN0ZWFkeV9uZXJ2ZSIsIm1hcnJvd2JvdW5kX3ZpZ29yIiwidmlvbGVudF9hcnJpdmFsIl0sImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJvdmVyY2hhcmdlIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjgyNDY2NzQ5OSwidW5pcXVlcyI6eyJhbXVsZXQiOiJtb3VybmluZ19iZWxsIiwiaGVsbWV0IjoiY2luZGVydmlnaWwifX0 --seeds 8 --base-seed 1146238731`</details> |
| L20 | clear | `class:brawler` `off:crit` `def:none` `gear:rare` `skill:repulsor_beacon` | 6 | 22.6× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJicmF3bGVyIiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImFmdGVyc2hvY2tzIiwicGx1c19saWdodG5pbmciLCJkZWVwX3Jlc2VydmVzIiwidGlua2Vyc19hcnNlbmFsIl19LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJwaGFudGFzbWFsX2VjaG8iXX1dLCJvZmYiOiJjcml0IiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEyMjk2ODkzMzEsInVuaXF1ZXMiOnsiZ2xvdmVzIjoicm90ZV9oYW5kIn19 --seeds 8 --base-seed 3240928591`</details> |
| L20 | clear | `class:juggernaut` `off:speed` `def:none` `gear:rare` `skill:doom_bell` | 6 | 22.6× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNoYXR0ZXJnbGFzcyJdfSx7ImlkIjoiYmVja29uX3BhbGV3aXNwcyIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJtb3VudGluZ19mcmVuenkiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfSx7ImlkIjoiY29uc2VjcmF0aW9uIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsibWFkZGVuaW5nX21pYXNtYSIsImF1c3Rlcml0eSJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMDc0MjAxNzksInVuaXF1ZXMiOnsiYW11bGV0Ijoicm91bmRlbGF5In19 --seeds 8 --base-seed 2504286788`</details> |
| L40 | offense | `class:warrior` `off:damage` `def:ward` `gear:rare` `skill:mark` | 982738.8 | 6610× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJ3YXJyaW9yIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyfSx7ImlkIjoibGl2aW5nX2JhcnJhZ2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIl0sImxpbWIiOjF9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJkZXNwZXJhdGlvbiJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6IndhcmQiLCJnZWFyIjoicmFyZSIsImdzIjoxMTE4NTExMjY3fQ --seeds 8 --base-seed 2070365398`</details> |
| L40 | offense | `class:pyromancer` `off:damage` `def:ward` `gear:rare` `skill:frozen_orb` | 980147.7 | 6592.6× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJweXJvbWFuY2VyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImZyb3plbl9vcmIiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJkZXNwZXJhdGlvbiIsImVmZmljaWVuY3kiXX0seyJpZCI6InN1bW1vbl9ib25lX2dvbGVtIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbInN0ZWFkeV9uZXJ2ZSIsImNoaXRpbm91c19icm9vZCIsImZsZWV0Zm9vdCJdLCJsaW1iIjoxfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZGVzcGVyYXRpb24iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MzA0NzUzOTAxLCJ1bmlxdWVzIjp7ImJvb3RzIjoicmltZXdha2UifX0 --seeds 8 --base-seed 3323423064`</details> |
| L40 | clear | `class:breaker` `off:damage` `def:evasion` `gear:rare` `skill:ignite` | 6 | 19.6× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJicmVha2VyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6Imlnbml0ZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInBsdXNfZmlyZSIsImRlc3BlcmF0ZV9tZWFzdXJlcyJdLCJsaW1iIjowfSx7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibGVnZW5kYXJ5In1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJldmFzaW9uIiwiZ2VhciI6InJhcmUiLCJncyI6MTY1ODIwNDA3OCwidW5pcXVlcyI6eyJhbXVsZXQiOiJsaW5lYWdlX2tub3QifX0 --seeds 8 --base-seed 3240928591`</details> |
| L40 | clear | `class:vanguard` `off:speed` `def:evasion` `gear:rare` `skill:mark` | 6 | 19.6× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJ2YW5ndWFyZCIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJtYXJrIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiYmxvb2RfcHJpY2UiLCJhZnRlcnNwcmF5Il19LHsiaWQiOiJzaGF0dGVyY2hvcmQiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbInJlc291bmRpbmdfZWNobyIsImNhc2NhZGUiXSwibGltYiI6MX1dLCJvZmYiOiJzcGVlZCIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjoxMTE4NTExMjY3LCJ1bmlxdWVzIjp7ImNoZXN0IjoiYWVnaXNfb2ZfdGhlX2Ryb3duZWQiLCJnbG92ZXMiOiJnYWxld3JpZ2h0cyJ9fQ --seeds 8 --base-seed 76171766`</details> |

Playstyles at L5, best build found per style against the band's median style (50 styles): strongest `area · physical` 213424.9 (4.07×), `projectile · physical` 196184.6 (3.74×), `area · lightning` 120945.1 (2.3×), `target · lightning` 119827.1 (2.28×); weakest `target · chaos` 16737.6 (0.32×), `construct · cold` 24088.3 (0.46×), `melee · cold` 25501.2 (0.49×), `court · cold` 25808.6 (0.49×).

Playstyles at L10, best build found per style against the band's median style (50 styles): strongest `mark · physical` 200388.2 (1.9×), `area · fire` 184203 (1.74×), `mark · lightning` 171206 (1.62×), `projectile · fire` 169296.3 (1.6×); weakest `target · chaos` 48480.4 (0.46×), `melee · chaos` 52176.8 (0.49×), `mark · chaos` 52660.8 (0.5×), `detonate · lightning` 69216.7 (0.66×).

Playstyles at L20, best build found per style against the band's median style (50 styles): strongest `melee · lightning` 994725.6 (1.7×), `projectile · fire` 937671.1 (1.61×), `projectile · lightning` 935798.9 (1.6×), `area · fire` 883281.8 (1.51×); weakest `detonate · lightning` 255369.1 (0.44×), `mark · lightning` 306828.1 (0.53×), `construct · physical` 331364.9 (0.57×), `court · chaos` 364357 (0.62×).

Playstyles at L40, best build found per style against the band's median style (50 styles): strongest `target · chaos` 995957.3 (1.07×), `self · lightning` 993833.3 (1.07×), `area · lightning` 993094 (1.06×), `detonate · fire` 992454 (1.06×); weakest `court · lightning` 633524.8 (0.68×), `target · lightning` 688189.9 (0.74×), `mark · fire` 716326.5 (0.77×), `aura · physical` 738358.5 (0.79×).

Main effects at L5 over 5618 rows: strongest `limb:summon_bone_golem#0` 39.22×, `skill:grasping_chasm` 33.98×, `limb:summon_bone_golem#1` 17.22×, `skill:ice_shards` 10.14×, `skill:shambler_horde` 7.63×; weakest `limb:shadow_step#1` 0.06×, `primary:rain_of_ash` 0.07×, `primary:ignite` 0.1×, `limb:war_chant#1` 0.11×, `limb:warp#0` 0.11×.

Main effects at L10 over 8535 rows: strongest `skill:grasping_chasm` 29.85×, `skill:ice_shards` 18.6×, `primary:oblation_of_mana` 12.81×, `primary:nerve_pulse` 9.9×, `limb:summon_bone_golem#0` 8.81×; weakest `limb:shadow_step#0` 0.07×, `limb:decoy#0` 0.08×, `skill:flash_freeze` 0.1×, `skill:quiet_step` 0.12×, `skill:glare_ice` 0.14×.

Main effects at L20 over 11213 rows: strongest `limb:stone_rampart#1` 68.65×, `limb:summon_bone_golem#1` 41.69×, `limb:summon_bone_golem#0` 37.56×, `skill:ice_shards` 25.44×, `limb:haymaker#1` 24.13×; weakest `primary:transfusion` 0.05×, `skill:haymaker` 0.1×, `limb:raise_gnatveil#1` 0.12×, `skill:stone_rampart` 0.14×, `skill:form_of_the_hawk` 0.14×.

Main effects at L40 over 11796 rows: strongest `limb:summon_bone_golem#1` 52.46×, `limb:summon_bone_golem#0` 48.1×, `skill:ice_shards` 31.09×, `skill:theatre_of_the_red_strings` 22.02×, `skill:grasping_chasm` 18.65×; weakest `primary:summon_bone_golem` 0.03×, `limb:war_chant#0` 0.06×, `limb:war_chant#1` 0.08×, `skill:quiet_step` 0.16×, `skill:surgewind` 0.2×.

**Other combinations far off the sum of their parts**, confirmed on fresh dice (18 tried):

- `class:cleric + support:dive_bomb + support:meat_shield + support:bleed_chance`: measured 3.2, its parts predict 0.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJjbGVyaWMiLCJsdmwiOjUsInNraWxscyI6W3siaWQiOiJib25lX3ByaXNvbiIsInJhcml0eSI6Im1hZ2ljIn0seyJpZCI6IndhcnAiLCJyYXJpdHkiOiJtYWdpYyIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImVuZHVyaW5nX3NuYXJlcyIsImRpdmVfYm9tYiJdLCJsaW1iIjowfSx7ImlkIjoibG9vc2VfbWFycm93Z3J1YnMiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbIm1lYXRfc2hpZWxkIiwic2VsZl9kZXN0cnVjdCJdfSx7ImlkIjoianVkZ2VtZW50IiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibGVlZF9jaGFuY2UiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJub25lIiwiZ2VhciI6Im1hZ2ljIiwiZ3MiOjIxMTg5MzY3MDUsInVuaXF1ZXMiOnsicmluZzEiOiJtaXNlcnNfbG9vcCJ9fQ:spar --seeds 30 --base-seed 1833225461`</details>
- `class:runeweaver + unique:misers_loop + support:no_mans_land + support:colossus_stance`: measured 6.7, its parts predict 0.2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJydW5ld2VhdmVyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoiZmxhbWVfYmxhc3QiLCJyYXJpdHkiOiJtYWdpYyJ9LHsiaWQiOiJiZWNrb25fcGFsZXdpc3BzIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJvdmVybWF0Y2giLCJzcGVudGJhbmUiXX0seyJpZCI6ImFsYXJtX3JlZWsiLCJyYXJpdHkiOiJtYWdpYyIsIm92ZXIiOjIsInN1cHBvcnRzIjpbIm5vX21hbnNfbGFuZCIsImNvbG9zc3VzX3N0YW5jZSJdfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJub25lIiwiZ2VhciI6InJhcmUiLCJncyI6MTY1NDEwMzQ5MywidW5pcXVlcyI6eyJjaGVzdCI6ImFlZ2lzX29mX3RoZV9kcm93bmVkIiwicmluZzEiOiJtaXNlcnNfbG9vcCJ9fQ:spar --seeds 30 --base-seed 1833225461`</details>
- `class:pyromancer + support:unblinking + support:shock_chance + support:bodyguard_doctrine`: measured 2.7, its parts predict 0.2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJweXJvbWFuY2VyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoibWFyayIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZGVlcF9yZXNlcnZlcyIsIm1lYXN1cmVkX2Jsb3dzIl19LHsiaWQiOiJnZXlzZXJfc3RlcCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZGVsaWJlcmF0ZV9ydWluIiwiYmxvb2RfdG9sbCJdfSx7ImlkIjoibG9vc2VfbWFycm93Z3J1YnMiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImRvbWluaW9uX3RpdGhlIiwiYm9keWd1YXJkX2RvY3RyaW5lIl19LHsiaWQiOiJnbGFyZV9pY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJzcGlyaXRfdG90ZW0iLCJ1bmJsaW5raW5nIiwid3JhaXRoX3Bhc3NhZ2UiLCJzaG9ja19jaGFuY2UiXX1dLCJvZmYiOiJzcGVlZCIsImRlZiI6Im5vbmUiLCJnZWFyIjoicmFyZSIsImdzIjoxNTg5MTY4MTgxLCJ1bmlxdWVzIjp7ImJvb3RzIjoiZmxlZXRmZWF0aGVyIiwiY2hlc3QiOiJhZWdpc19vZl90aGVfZHJvd25lZCJ9fQ:spar --seeds 30 --base-seed 1833225461`</details>
- `class:beguiler + primary:world_tree_overbloom + support:accelerated + support:freeze_chance`: measured 7.4, its parts predict 933.7. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZWd1aWxlciIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJ3b3JsZF90cmVlX292ZXJibG9vbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImNhc3Rfb25fb3ZlcmNoYXJnZSIsImZyZWV6ZV9jaGFuY2UiLCJhY2NlbGVyYXRlZCJdLCJsaW1iIjowfSx7ImlkIjoidG94aWNfZG9tYWluIiwicmFyaXR5IjoibGVnZW5kYXJ5In1dLCJvZmYiOiJjcml0IiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzNDY0MDM1OTF9:spar --seeds 30 --base-seed 1833225461`</details>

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

**Support power**, median output change across the hosts each gem works on. Strongest: `fire_walker` +368%, `sundering_flight` +208%, `epiphyte_spores` +84%, `alternating_strikes` +80%, `elemental_conduction` +78%, `galvanic_refirer` +76%, `sloughing_wake` +69%, `resounding_echo` +68%. Weakest: `orbital_sweep` -82%, `austerity` -51%, `septic_bargain` -46%, `soul_priced` -40%, `rattling_salvo` -35%, `pyre_legion` -26%, `spirit_totem` -26%, `wraith_passage` -25%.

**Against the target** of +10% to +15%: the median gem changes output by +7%. 42 in the band, 82 above it, 164 below it, 126 leave damage alone.

20 of these gems read off their own rig, because they need something a plain rig does not do: in the middle of a crowd (`alternating_strikes`, `unstable_flight`, `tethered_orbit`, `gyre`, `vortex`, `trueflight`, `sidewinder`, `crosswind`, `wild_abandon`); with a charge a second fed into its bank (`embargo`, `ravening`); with a guard raised (`guarded_casting`); against a plain dummy instead of a resistant one (`refraction`, `flameforged`, `rarefy`, `stormforged`, `blightforged`, `thermic_inversion`, `cryo_conduction`, `ashen_corruption`).

**Affix families** (408 measured on one magic piece against the same wardrobe without it, 20 never worn on the doll). Most output: `apply_poison` 1.93× on warrior, `apply_poison` 1.89× on magician, `quenched_edge` 1.71× on magician, `max_lightning` 1.7× on magician, `max_fire` 1.65× on magician, `apply_bleed` 1.6× on magician, `added_cold` 1.55× on magician, `hadal_cold` 1.55× on magician. Most time survived: `flat_hit_dr` 1.96× on magician, `es_on_hit` 1.93× on magician, `life_on_hit` 1.93× on magician, `proc_ward_glassburst` 1.79× on warrior, `magic_ward_equilibrium` 1.74× on magician, `proc_shatterplate` 1.74× on warrior. Moved nothing on these rigs: 17 families.

**What buffs, hexes, heals and wards add** (201 skills whose own numbers are not damage, at L20, against the same hero without them). Most output beside a plain strike: `carapace_of_the_chitin_queen` 48.5×, `infernal_bombardment` 13.95×, `summon_plaguefather` 6.44×, `conclave_of_the_void_familiar` 5.04×, `flame_totem` 4.79×, `summon_flame_sprite` 4.71×, `bind_familiar` 4.14×, `summon_wraith` 3.96×. Most time survived on the clock: `spear_recall` 1.12×, `riposte` 1.04×. 76 moved neither at any band: their value lies outside these rigs, or they do nothing.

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
Bestiary: 19846 rows measured, 111 bodies not fielded (passive or immortal fixtures). 170 bodies never swung at a hero standing idle within reach, so their threat reads as unmeasured: 108 have no skills, 31 carry kits with no damage, 9 are rooted, 7 lie in ambush, 8 only fight once fought, and 7 have a damage kit and legs and did not swing in a duel either (`cloud_grazer`, `kettle_minnow`, `sand_scorpion`, `shield_anima`, `star_grazer`, `white_hart`, `wool_aphid`).
How the bodies fought: on an idle hero the median first blow lands at 1.02s. In a duel, 22% of casts are melee, a body spends 13% of the fight within its own melee reach, and it uses 2 skills. No body pressed a skill that was refused.
Skills: 3715 rows across the bands; 988 read zero alone and are not ranked (buffs, auras and mines show nothing without a partner), 30 warned.
Suites: 61 scenarios, 21 of 104 graded metrics outside their provisional band, 3 warned.
Matrix: 208,069 of 208,069 eligible pairs probed (100%), deep lane on 44231 pairs. Verdicts: blind 40196, inert 20732, effective 141161, negligible 3373, cost_only 2607.
Against the committed ledger (8481 rows): 24195 not on file, 3753 measuring healthy. The ledger only changes through `matrix check --reconcile`.

## What ran, and what did not

| lane | units planned | ok | gate breach | crashed/killed | out of time or not run | episodes | core-hours |
|---|---:|---:|---:|---:|---:|---:|---:|
| baselines | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| audits | 4 | 4 | 0 | 0 | 0 | 0 | 0 |
| expression | 1 | 1 | 0 | 0 | 0 | 1,536 | 0.2 |
| census | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| suites | 1 | 1 | 0 | 0 | 0 | 610 | 0.2 |
| progression | 39 | 39 | 0 | 0 | 0 | 12,480 | 3.9 |
| skills | 10 | 10 | 0 | 0 | 0 | 11,145 | 1.4 |
| skills_vs | 24 | 24 | 0 | 0 | 0 | 30,046 | 5.1 |
| matchups | 21 | 21 | 0 | 0 | 0 | 13,734 | 4.4 |
| bestiary | 60 | 60 | 0 | 0 | 0 | 79,384 | 13 |
| attributes | 39 | 39 | 0 | 0 | 0 | 4,914 | 3.8 |
| affixes | 78 | 78 | 0 | 0 | 0 | 6,640 | 17.6 |
| assists | 13 | 13 | 0 | 0 | 0 | 3,981 | 2.9 |
| socket_play | 1 | 1 | 0 | 0 | 0 | 1,200 | 0.2 |
| globals | 4 | 4 | 0 | 0 | 0 | 1,704 | 0.3 |
| matrix | 325 | 325 | 0 | 0 | 0 | 399,898 | 72.9 |
| matrix_deep | 140 | 140 | 0 | 0 | 0 | 206,515 | 32 |
| search | 40 | 32 | 0 | 0 | 8 | 89,776 | 14.1 |
| archive_confirm | 38 | 38 | 0 | 0 | 0 | 22,784 | 6.7 |
| proposals | 48 | 48 | 0 | 0 | 0 | 14,884 | 3.6 |

**Did not run:** `search_17of40`, `search_18of40`, `search_19of40`, `search_20of40`, `search_25of40`, `search_26of40`, `search_27of40`, `search_28of40`. Their numbers below are absent, not zero.

Not simulated at all, by design: zone generation and XP pacing, event pressure, multiplayer, and real player skill. Pilots are simple policies, so kit ceilings are floors. Bands stay provisional until you sign them off.
