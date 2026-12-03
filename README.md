# Balance farm results

Data branch: machine-written by `.github/workflows/balance-farm.yml`. Do not edit by hand.

- `latest/` the newest night: `summary.json`, `digest.md`
- `nights/<date>/` one small record per night
- `trend.jsonl` one line per night
- `state/` what the next night builds on: the search archive, measured lane costs, row snapshot

Page: https://arianna-arpg.github.io/arpg-game-world/balance/

---

# Balance farm, night of 2026-12-03

Commit [11c849b5b4](https://github.com/arianna-arpg/arpg-game-world/commit/11c849b5b4904f5ddfe7d05c7c32a053670f2163), profile `full`. 883,465 episodes, 195.3 core-hours, 328 minutes end to end. [Run](https://github.com/arianna-arpg/arpg-game-world/actions/runs/47044225490).

## 🔴 Regressions

**Baseline `smoke` moved** on 3 gated metric(s), against the baseline of 2026-10-31:
- `ttk_parity_warrior_l5` dps_in: 5.57 → 8.77 (57%, band 45%)
- `ttk_parity_warrior_l5` life_floor_pct: 64.69 → 39.77 (39%, band 30%)
- `ttk_parity_magician_l5` life_floor_pct: 25.7 → 40.7 (58%, band 30%)
- Re-measure: `npm run sim -- baseline check --suite smoke`. If the move was intended, `baseline write` belongs in the same commit as the change.
**9883 new skill × support defect(s) since last night**: `infernal_bombardment|catoptric_volley|inert`, `infernal_bombardment|ashen_corruption|inert`, `infernal_bombardment|cinder_penetration|inert`, `infernal_bombardment|armor_piercing|inert`, `infernal_bombardment|blightforged|inert`, `infernal_bombardment|stormforged|inert`, `reavers_sweep|armor_piercing|inert`, `summon_swarmlings@royal_guard|armor_piercing|inert`, `infernal_bombardment|bipolar_imprint|cost_only`, `aegis_of_the_last_bastion|reapers_encore|cost_only`. Forensics: `npm run sim -- matrix explain <skill> <support>`.

**⚠️ This night is incomplete: 12 planned unit(s) did not finish.** The sections below cover what ran, and the coverage table names the rest.

## What moved since last night

200 row(s) moved past their own noise and 10%. Largest first:

| row | before | after | change |
|---|---:|---:|---:|
| `monster:odyssey_demon:magician:L25:veteran` | 0.24 | 42.05 | +17421% |
| `monster:elemental_concordance:magician:L12:threat` | 6.84 | 747.42 | +10827% |
| `monster:odyssey_carven:magician:L12:veteran` | 0.6 | 63.17 | +10428% |
| `monster:elemental_concordance:warrior:L25:threat` | 5.44 | 562.64 | +10243% |
| `monster:odyssey_carven:magician:L5:veteran` | 1 | 101.45 | +10045% |
| `monster:elemental_concordance:magician:L5:threat` | 6.93 | 636.88 | +9090% |
| `monster:elemental_concordance:warrior:L5:threat` | 3.36 | 298.43 | +8782% |
| `monster:elemental_concordance:warrior:L12:threat` | 3.89 | 343.88 | +8740% |
| `monster:odyssey_chitin:warrior:L25:veteran` | 0.62 | 51.5 | +8207% |
| `monster:elemental_concordance:magician:L25:threat` | 12.52 | 1024.59 | +8084% |
| `monster:odyssey_goblin:warrior:L25:veteran` | 0.19 | 15.47 | +8042% |
| `monster:tidebound_regent:warrior:L25:veteran` | 0.55 | 32.55 | +5818% |
| `monster:odyssey_carven:magician:L25:threat` | 14.46 | 842.62 | +5727% |
| `monster:odyssey_chitin:warrior:L5:veteran` | 1.56 | 85.65 | +5390% |
| `monster:tidebound_regent:warrior:L5:threat` | 13.09 | 635.7 | +4756% |
| `monster:tidebound_regent:magician:L5:veteran` | 4.7 | 220.76 | +4597% |
| `monster:odyssey_carven:magician:L12:threat` | 13.63 | 615.41 | +4415% |
| `monster:odyssey_carven:warrior:L12:threat` | 6.56 | 276.17 | +4110% |
| `monster:odyssey_chitin:warrior:L12:threat` | 6.45 | 268.22 | +4058% |
| `monster:odyssey_chitin:warrior:L5:threat` | 4.52 | 187.54 | +4049% |
| `monster:odyssey_carven:magician:L5:threat` | 12.9 | 526.42 | +3981% |
| `monster:odyssey_chitin:warrior:L12:veteran` | 1.57 | 57.43 | +3558% |
| `monster:odyssey_beastkin:magician:L25:threat` | 13.11 | 473.06 | +3508% |
| `monster:tidebound_regent:warrior:L25:threat` | 40.52 | 1380.88 | +3308% |
| `monster:odyssey_chitin:magician:L5:veteran` | 3.7 | 121.46 | +3183% |

## Top proposed numbers

Advisory. Nothing here has been applied, and each needs your sign-off. Each row re-measured the subject on dice the night had not seen, solved for a number through the real game, and verified it at common seeds. 15 outlier(s) did not hold up on fresh dice, or landed within 15% of their target, and were dropped.

| # | subject | change | metric: before → after | cohort target | verdict | guards |
|---:|---|---|---|---:|---|---|
| 1 | skill `shambler_horde` | `monsters.grave_shambler.explodeOnDeath`: 2.2 → 0.88 | dps_dummy: 19394.7 → 7757.9 | 4241.7 | moved, closes 77% | none moved |
| 2 | support `fire_walker` | `supports.fire_walker.mods.0.value`: 0.5 → 0.2 (+1 lines, ×0.4) | dps_dummy: 106.3 → 48.9 | 22.9 | moved, closes 69% | none moved |
| 3 | skill `starcall` | `skills.starcall.baseDamage.fire.0`: 9 → 3.6 (+3 lines, ×0.4) | dps_dummy: 286.6 → 114.6 | 86.2 | moved | none moved |
| 4 | skill `arclight_rain` | `skills.arclight_rain.baseDamage.physical.0`: 5 → 2 (+3 lines, ×0.4) | dps_dummy: 136.7 → 54.7 | 44.2 | moved | none moved |
| 5 | skill `heliacal_vesper` | `skills.heliacal_vesper.baseDamage.fire.0`: 14 → 5.6 (+3 lines, ×0.4) | dps_dummy: 725.3 → 290.1 | 250 | moved | none moved |
| 6 | skill `umbral_crescent` | `skills.umbral_crescent.baseDamage.cold.0`: 13 → 5.2 (+3 lines, ×0.4) | dps_dummy: 507.1 → 202.8 | 186.7 | moved | none moved |
| 7 | skill `ferric_annulus` | `skills.ferric_annulus.baseDamage.physical.0`: 11 → 4.4 (+3 lines, ×0.4) | dps_dummy: 333.9 → 182.6 | 68.3 | moved, closes 57% | none moved |
| 8 | skill `marshlight` | `skills.marshlight.baseDamage.chaos.0`: 9 → 4 (+1 lines, ×0.44) | dps_dummy: 236.2 → 104 | 101.8 | moved | none moved |
| 9 | skill `meridian_sunder` | `skills.meridian_sunder.baseDamage.physical.0`: 14 → 5.6 (+5 lines, ×0.4) | dps_dummy: 250.5 → 130.5 | 106 | moved, closes 83% | none moved |
| 10 | skill `infernal_bombardment` | `monsters.bombard_demon.explodeOnDeath`: 1.6 → 0.83 | dps_dummy: 15845.4 → 8252.1 | 8173.5 | moved | none moved |
| 11 | skill `summon_rubblekin` | `skills.rubble_nudge.baseDamage.physical.0`: 4 → 8.8 (+1 lines, ×2.2) | dps_dummy: 14.5 → 32 | 45.8 | moved, closes 56% | none moved |
| 12 | support `sundering_flight` | `supports.sundering_flight.fissureTrail.damageScale`: 0.4 → 0.16 | dps_dummy: 114.2 → 68.7 | 41 | moved, closes 62% | none moved |
| 13 | skill `faultbreak` | `skills.faultbreak.baseDamage.physical.0`: 14 → 5.6 (+1 lines, ×0.4) | dps_dummy: 277.3 → 173.2 | 115.7 | moved, closes 64% | none moved |
| 14 | monster_threat `lidless_watcher` | `skills.gaze_beam.baseDamage.chaos.0`: 4 → 9.2 (+1 lines, ×2.3) | dps_in: 0.6 → 7.5 | 7.4 | moved | none moved |
| 15 | monster_threat `seatless_usher` | `skills.ushers_lull.baseDamage.chaos.0`: 4 → 9.2 (+1 lines, ×2.3) | dps_in: 0.3 → 7.1 | 7.4 | moved | none moved |

<details><summary>Repro commands</summary>

1. `npm run sim -- whatif --knob 'monsters.grave_shambler.explodeOnDeath*0.4' --scenarios skill:shambler_horde:40 --seeds 30 --base-seed 341150135`. Other dials on this metric (elasticity): cooldown -0.71, useTime -0.36. Same change at other bands: `skill:shambler_horde:5` 257.8→103.1, `skill:shambler_horde:10` 768.4→307.4, `skill:shambler_horde:20` 3055.9→1222.4
2. `npm run sim -- whatif --knob 'supports.fire_walker.mods*0.4' --scenarios socketed:riftstorm:fire_walker:20 --seeds 30 --base-seed 341150135`
3. `npm run sim -- whatif --knob 'skills.starcall.baseDamage*0.4' --scenarios skill:starcall:40 --seeds 30 --base-seed 341150135`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.79, useTime -0.11. Same change at other bands: `skill:starcall:5` 141.2→56.5, `skill:starcall:10` 165.8→66.3, `skill:starcall:20` 202.7→81.1
4. `npm run sim -- whatif --knob 'skills.arclight_rain.baseDamage*0.4' --scenarios skill:arclight_rain:1 --seeds 30 --base-seed 341150135`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.25, useTime 0.12. Same change at other bands: `skill:arclight_rain:5` 153.4→61.4, `skill:arclight_rain:10` 186.1→74.5, `skill:arclight_rain:20` 235.2→94.1, `skill:arclight_rain:40` 349.6→139.9
5. `npm run sim -- whatif --knob 'skills.heliacal_vesper.baseDamage*0.4' --scenarios skill:heliacal_vesper:40 --seeds 30 --base-seed 341150135`. Other dials on this metric (elasticity): baseDamage 1, manaCost -0.53, useTime -0.29. Same change at other bands: `skill:heliacal_vesper:5` 206→82.4, `skill:heliacal_vesper:10` 269.8→107.9, `skill:heliacal_vesper:20` 384.4→153.7
6. `npm run sim -- whatif --knob 'skills.umbral_crescent.baseDamage*0.4' --scenarios skill:umbral_crescent:20 --seeds 30 --base-seed 341150135`. Other dials on this metric (elasticity): baseDamage 1, manaCost -0.93. Same change at other bands: `skill:umbral_crescent:5` 269.7→107.9, `skill:umbral_crescent:10` 351.5→140.6, `skill:umbral_crescent:40` 938.4→375.4
7. `npm run sim -- whatif --knob 'skills.ferric_annulus.baseDamage*0.4' --scenarios skill:ferric_annulus:20 --seeds 30 --base-seed 341150135`. Other dials on this metric (elasticity): baseDamage 0.75, cooldown -0.14, useTime -0.07. Same change at other bands: `skill:ferric_annulus:5` 193.3→83.3, `skill:ferric_annulus:10` 244.6→118.3, `skill:ferric_annulus:40` 573.6→371.6
8. `npm run sim -- whatif --knob 'skills.marshlight.baseDamage*0.44' --scenarios skill:marshlight:1 --seeds 30 --base-seed 341150135`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.61, manaCost -0.14. Same change at other bands: `skill:marshlight:5` 250.7→110.9, `skill:marshlight:10` 293.9→130, `skill:marshlight:20` 346.6→153.4, `skill:marshlight:40` 511.3→226.3
9. `npm run sim -- whatif --knob 'skills.meridian_sunder.baseDamage*0.4' --scenarios skill:meridian_sunder:1 --seeds 30 --base-seed 341150135`. Other dials on this metric (elasticity): baseDamage 0.8, useTime -0.75, manaCost -0.07. Same change at other bands: `skill:meridian_sunder:5` 278.3→144.9, `skill:meridian_sunder:10` 339.3→176.7, `skill:meridian_sunder:20` 440.1→229.2, `skill:meridian_sunder:40` 783→407.6
10. `npm run sim -- whatif --knob 'monsters.bombard_demon.explodeOnDeath*0.52' --scenarios skill:infernal_bombardment:40 --seeds 30 --base-seed 341150135`. Other dials on this metric (elasticity): cooldown -0.78. Same change at other bands: `skill:infernal_bombardment:5` 238.8→126.1, `skill:infernal_bombardment:10` 683.7→358.9, `skill:infernal_bombardment:20` 2616.1→1367.4
11. `npm run sim -- whatif --knob 'skills.rubble_nudge.baseDamage*2.2' --scenarios skill:summon_rubblekin:20 --seeds 30 --base-seed 341150135`. Same change at other bands: `skill:summon_rubblekin:5` 6.1→13.5, `skill:summon_rubblekin:10` 10.1→22.3, `skill:summon_rubblekin:40` 54.3→119.5
12. `npm run sim -- whatif --knob 'supports.sundering_flight.fissureTrail.damageScale*0.4' --scenarios socketed:ice_spear:sundering_flight:20 --seeds 30 --base-seed 341150135`
13. `npm run sim -- whatif --knob 'skills.faultbreak.baseDamage*0.4' --scenarios skill:faultbreak:40 --seeds 30 --base-seed 341150135`. Other dials on this metric (elasticity): cooldown -0.69, baseDamage 0.63, useTime -0.18. Same change at other bands: `skill:faultbreak:5` 158.9→99.2, `skill:faultbreak:10` 178.5→111.5, `skill:faultbreak:20` 207.9→129.9
14. `npm run sim -- whatif --knob 'skills.gaze_beam.baseDamage*2.3' --scenarios threat:starter_magician_l25:lidless_watcher:25 --seeds 30 --base-seed 341150135`. Other dials on this metric (elasticity): kit.gaze_beam 5.79. Same change at other bands: `threat:starter_magician_l5:lidless_watcher:5` 2.1→4.8, `threat:starter_magician_l10:lidless_watcher:10` 1→4.6, `threat:starter_magician_l20:lidless_watcher:20` 1.4→7.1, `threat:starter_magician_l40:lidless_watcher:40` 0→5.6
15. `npm run sim -- whatif --knob 'skills.ushers_lull.baseDamage*2.3' --scenarios threat:starter_magician_l25:seatless_usher:25 --seeds 30 --base-seed 341150135`. Other dials on this metric (elasticity): kit.ushers_lull 9.75. Same change at other bands: `threat:starter_magician_l5:seatless_usher:5` 2.1→4.7, `threat:starter_magician_l10:seatless_usher:10` 0.9→4.7, `threat:starter_magician_l20:seatless_usher:20` 1.3→7.2, `threat:starter_magician_l40:seatless_usher:40` 0→5

Run from commit `11c849b5b4904f5ddfe7d05c7c32a053670f2163`.
</details>

Too noisy to call: class `assassin`, affix `apply_bleed`, class `trapper`, class `hivecaller`. The solved number moved each by less than its own seed-to-seed spread, so these need a calmer rig or more seeds before they mean anything.

### Combinations that run away

Confirmed on fresh dice at 20 times or more what their parts predict. A number this far out usually means damage feeding itself, so no single number fixes it: each needs a call on whether the feedback should be bounded.

- `class:brawler + unique:cinderstep + unique:bloodletters_girdle + support:cascade`: measured 5.4e+9 damage per second, its parts predict 2481.7. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJicmF3bGVyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImV2aXNjZXJhdGUiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJncmFzcGluZ190ZW5kcmlscyIsImdpYW50c2JhbmUiLCJhenVyZV9oYXJ2ZXN0Iiwic2VyZW5lX3Bvd2VyIl0sImxpbWIiOjF9LHsiaWQiOiJzaGF0dGVyY2hvcmQiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbInJlc291bmRpbmdfZWNobyIsImNhc2NhZGUiXSwibGltYiI6MX1dLCJvZmYiOiJjcml0IiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjE5NTU2NzAxNzAsInVuaXF1ZXMiOnsiYmVsdCI6ImJsb29kbGV0dGVyc19naXJkbGUiLCJib290cyI6ImNpbmRlcnN0ZXAifX0:spar --seeds 30 --base-seed 341150135`</details>
- `class:berserker + unique:cinderstep + support:seismic_march + primary:orbital_blades`: measured 4.6e+8 damage per second, its parts predict 14327. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoib3JiaXRhbF9ibGFkZXMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJyaW5naW5nX3JlcG9ydCIsImNhc3Rfb25fb3ZlcmNoYXJnZSJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImludmlzaWJpbGl0eSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbInNsaXBzdHJlYW0iXSwibGltYiI6MX0seyJpZCI6ImVtYmVyYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInJlc291bmRpbmdfZWNobyJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6Im5vbmUiLCJnZWFyIjoicmFyZSIsImdzIjo4Njk3ODg1MTcsInVuaXF1ZXMiOnsiYm9vdHMiOiJjaW5kZXJzdGVwIiwiZ2xvdmVzIjoiZ2FsZXdyaWdodHMifX0:spar --seeds 30 --base-seed 341150135`</details>
- `class:vanguard + support:seismic_march + support:unleash + support:plus_fire`: measured 3.1e+7 damage per second, its parts predict 32820.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ2YW5ndWFyZCIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJtYXJrIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiYmxvb2RfcHJpY2UiLCJzcGVudGJhbmUiXX0seyJpZCI6Imlnbml0ZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInBsdXNfZmlyZSJdLCJsaW1iIjowfSx7ImlkIjoidmVub21fYm9sdCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImV4dGVybWluYXRvciJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwib3Bwb3J0dW5pc3QiLCJ1bmxlYXNoIiwiZmxlZXRmb290Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjoxMjAxMDgyNjY2LCJ1bmlxdWVzIjp7ImFtdWxldCI6InJvdW5kZWxheSJ9fQ:spar --seeds 30 --base-seed 341150135`</details>
- `class:resonator + primary:grit_stance + support:seismic_march + support:unleash`: measured 2.6e+7 damage per second, its parts predict 10059.8. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImNob2lyX29mX3RoZV9saW5rZWRfc291bCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInNhbmN0YWxfY2F1dGVyeSIsInNvdWxfcHJpY2VkIiwic2lja2VuaW5nIl0sImxpbWIiOjF9LHsiaWQiOiJjbG9zaW5nX2ZhbmciLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJwb2x5cGhvbnkiLCJlbWJhcmdvIiwiYXNzYXNzaW5zX2FuZ2xlIiwibG9hZGVkX2RpY2UiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJsaWZlIiwiZ2VhciI6InJhcmUiLCJncyI6ODY5Nzg4NTE3LCJ1bmlxdWVzIjp7ImJlbHQiOiJwYWxlX2JhcmdhaW4iLCJyaW5nMSI6ImNvYWxfcmVtZW1iZXJlZCJ9fQ:spar --seeds 30 --base-seed 341150135`</details>
- `class:apothecary + unique:cindervigil + support:unleash + support:seismic_march`: measured 134610.1 damage per second, its parts predict 2522.9. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJhcG90aGVjYXJ5IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJzcGVudGJhbmUiLCJzdG9yZWRfdmVyZGljdCIsIm1lYXN1cmVkX2JsYWRlIiwic2xvd19icmV3Il19LHsiaWQiOiJkZXZvdXJpbmdfc3dhcm0iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJtYW5hX2ZlZWRlciJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJxdWlldF9oYW5kIiwiZWZmaWNpZW5jeSJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjo1Mzc4NDUxMjUsInVuaXF1ZXMiOnsiaGVsbWV0IjoiY2luZGVydmlnaWwiLCJyaW5nMSI6InNoYXJlZF9jdXAifX0:spar --seeds 30 --base-seed 341150135`</details>
- `class:cryomancer + support:eruption_cycle + support:ostinato + support:time_fuse`: measured 140.6 damage per second, its parts predict 4.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJjcnlvbWFuY2VyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoiZXhwb3NlX3dlYWtuZXNzIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJ0aW1lX2Z1c2UiLCJzcGlyaXRfdG90ZW0iXSwibGltYiI6MH0seyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiZGVsaWJlcmF0ZV9ydWluIiwid3JhaXRoX3Bhc3NhZ2UiLCJjcm93ZF9mYXZvciJdfSx7ImlkIjoiaW1wZXJpb3VzX2JhcnJhZ2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJibG9vZF9wcmljZSIsImVydXB0aW9uX2N5Y2xlIiwiYWRkbGluZyJdfSx7ImlkIjoiZnVyb3IiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzcGVudGJhbmUiLCJ1bmxlYXNoIiwib3N0aW5hdG8iXX1dLCJvZmYiOiJjcml0IiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjoxOTAyNjA2NiwidW5pcXVlcyI6eyJjaGVzdCI6ImFlZ2lzX29mX3RoZV9kcm93bmVkIiwicmluZzEiOiJlbWJlcmJyYW5kIn19:spar --seeds 30 --base-seed 341150135`</details>
- `class:magician + primary:geyser_step + unique:stormcall + support:plus_minion`: measured 122.3 damage per second, its parts predict 2.8. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6ImdleXNlcl9zdGVwIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJkZWxpYmVyYXRlX3J1aW4iLCJjYXNjYWRlIl19LHsiaWQiOiJib25lX3ByaXNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiYXVzdGVyaXR5Il19LHsiaWQiOiJ3YXJwIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJlbmR1cmluZ19zbmFyZXMiLCJkaXZlX2JvbWIiXSwibGltYiI6MH0seyJpZCI6Imxvb3NlX21hcnJvd2dydWJzIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ3YWxraW5nX21lZGl0YXRpb24iLCJwbHVzX21pbmlvbiJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibGlmZSIsImdlYXIiOiJtYWdpYyIsImdzIjoxNTg3NDMwNjk2LCJ1bmlxdWVzIjp7ImFtdWxldCI6InN0b3JtY2FsbCJ9fQ:spar --seeds 30 --base-seed 341150135`</details>
- `class:chronomancer + support:command_gem + support:quailbane + unique:fleetfeather`: measured 25.1 damage per second, its parts predict 0.4. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJjaHJvbm9tYW5jZXIiLCJsdmwiOjUsInNraWxscyI6W3siaWQiOiJicm9vZHBvZCIsInJhcml0eSI6Im1hZ2ljIiwib3ZlciI6Mn0seyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbInJlZ2ljaWRlIiwicXVhaWxiYW5lIl19LHsiaWQiOiJiZWNrb25fcGFsZXdpc3BzIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJjb21tYW5kX2dlbSIsIndlYXRoZXJ2YW5lIl19LHsiaWQiOiJhbGFybV9yZWVrIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJub19tYW5zX2xhbmQiLCJ3cmFpdGhfcGFzc2FnZSJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6Im5vbmUiLCJnZWFyIjoicmFyZSIsImdzIjoxNDMwNTA0OTA4LCJ1bmlxdWVzIjp7ImJvb3RzIjoiZmxlZXRmZWF0aGVyIiwiaGVsbWV0IjoiZ3JhdmVibG9vbSJ9fQ:spar --seeds 30 --base-seed 341150135`</details>

### Flagged for your decision

The numbers an author would reach for did not move these enough. They are not proposals: each needs a call on whether the mechanic is right, and none has been touched.

- skill_assist `carapace_of_the_chitin_queen`: The numbers an author would reach for barely move this: skills.carapace_of_the_chitin_queen.effects.2.amount & skills.carapace_of_the_chitin_queen.effects.3.mods ×0.4 closes 7%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- skill `surgical_strike`: The numbers an author would reach for barely move this: skills.surgical_strike.baseDamage ×2.5 closes 9%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `chronomancer`: The numbers an author would reach for barely move this: skills.stasis_lock.baseDamage ×2.5 closes 16%; classes.chronomancer.attributes ×2.5 closes 5%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- support `orbital_sweep`: The numbers an author would reach for barely move this: supports.orbital_sweep.mods[stat=damage].value ×2.5 closes 4%; supports.orbital_sweep.mods ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `beguiler`: The numbers an author would reach for barely move this: skills.beguile.baseDamage ×1 closes 0%; classes.beguiler.attributes ×2.5 closes 5%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `gauge_chord_cast_speed`: The numbers an author would reach for barely move this: affixes.gauge_chord_cast_speed.tiers.*.ranges ×2.5 closes 1%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `proc_vaporize`: The numbers an author would reach for barely move this: affixes.proc_vaporize.tiers.*.ranges ×2.5 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `ailment_magnitude`: The numbers an author would reach for barely move this: affixes.ailment_magnitude.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- support `septic_bargain`: The numbers an author would reach for barely move this: supports.septic_bargain.mods ×2.5 closes 8%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `hybrid_armor_life`: The numbers an author would reach for barely move this: affixes.hybrid_armor_life.tiers.*.ranges ×1.9 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.

## Outliers

417 rows sit far from their cohort (log-scale median and MAD, z ≥ 3 and a ratio past 1.8× or 0.55×), 80 of them new tonight. Warned rows and zero rows never enter a cohort.

| | kind | subject | metric | value | cohort median | ratio | z | cohort |
|---|---|---|---|---:|---:|---:|---:|---|
|  | support | `orbital_sweep` | output_multiplier | 0.2 | 1 | 0.17× | -30.9 | supports · effective hosts |
|  | support | `fire_walker` | output_multiplier | 4.7 | 1 | 4.54× | 26.8 | supports · effective hosts |
|  | support | `sundering_flight` | output_multiplier | 3.1 | 1 | 2.99× | 19.4 | supports · effective hosts |
|  | affix | `apply_poison` | dps_out | 248.2 | 153.6 | 11.62× | 14.1 | L20 · warrior · affix output |
|  | support | `austerity` | output_multiplier | 0.5 | 1 | 0.48× | -13.1 | supports · effective hosts |
|  | monster_threat | `brood_matron` | dps_in | 0 | 17.2 | 0× | -12.6 | L25 · magician · body |
|  | affix | `area_avoidance` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `hybrid_armor_poise` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `armor_pct` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `proc_shatterplate` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `attr_dexterity` | dps_out | 143.4 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `gloam_shroud` | dps_out | 145.7 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `hybrid_armor_life` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `gauge_chord_cast_speed` | dps_out | 178.6 | 193.5 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `armor_flat` | dps_out | 76.8 | 83.8 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `sinter_slag` | dps_out | 76.9 | 83.8 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `proc_vaporize` | dps_out | 178.4 | 193.5 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `hybrid_armor_dot` | dps_out | 146.3 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `ailment_magnitude` | dps_out | 139.7 | 148.7 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | monster_threat | `altar_taper` | dps_in | 0 | 17.2 | 0× | -11.9 | L25 · magician · body |
|  | support | `septic_bargain` | output_multiplier | 0.5 | 1 | 0.52× | -11.4 | supports · effective hosts |
|  | affix | `apply_bleed` | dps_out | 120.1 | 83.8 | 6.37× | 10.6 | L20 · warrior · affix output |
| 🆕 | class | `chronomancer` | kill_rate | 0 | 0.5 | 0.02× | -10.4 | L40 · geared · pressure · kill_rate |
|  | monster_threat | `seatless_usher` | dps_in | 0.1 | 17.2 | 0× | -9.9 | L25 · magician · body |
|  | class | `chronomancer` | kill_rate | 0 | 0.4 | 0.02× | -9.9 | L5 · geared · pressure · kill_rate |

<details><summary>Re-measure any of these</summary>

- orbital_sweep: `npm run sim -- run --refs socketed:hundred_palm_nirvana:orbital_sweep:20 --seeds 10`
- fire_walker: `npm run sim -- run --refs socketed:riftstorm:fire_walker:20 --seeds 10`
- sundering_flight: `npm run sim -- run --refs socketed:ice_spear:sundering_flight:20 --seeds 10`
- apply_poison: `npm run sim -- run --refs affix:warrior:20:helmet:apply_poison:10397677:spar --seeds 10`
- austerity: `npm run sim -- run --refs socketed:living_bomb:austerity:20 --seeds 10`
- brood_matron: `npm run sim -- run --refs threat:starter_magician_l25:brood_matron:25 --seeds 10`
- area_avoidance: `npm run sim -- run --refs affix:warrior:20:helmet:area_avoidance:10397677:spar --seeds 10`
- hybrid_armor_poise: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_poise:10397677:spar --seeds 10`
- armor_pct: `npm run sim -- run --refs affix:warrior:20:helmet:armor_pct:10397677:spar --seeds 10`
- proc_shatterplate: `npm run sim -- run --refs affix:warrior:20:helmet:proc_shatterplate:10397677:spar --seeds 10`
- attr_dexterity: `npm run sim -- run --refs affix:warrior:20:helmet:attr_dexterity:10397677:spar --seeds 10`
- gloam_shroud: `npm run sim -- run --refs affix:warrior:20:helmet:gloam_shroud:10397677:spar --seeds 10`
- hybrid_armor_life: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_life:10397677:spar --seeds 10`
- gauge_chord_cast_speed: `npm run sim -- run --refs affix:warrior:20:gloves:gauge_chord_cast_speed:10397677:spar --seeds 10`
- armor_flat: `npm run sim -- run --refs affix:warrior:20:helmet:armor_flat:5352222:spar --seeds 10`
- sinter_slag: `npm run sim -- run --refs affix:warrior:20:helmet:sinter_slag:5352222:spar --seeds 10`
- proc_vaporize: `npm run sim -- run --refs affix:warrior:20:gloves:proc_vaporize:10397677:spar --seeds 10`
- hybrid_armor_dot: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_dot:10397677:spar --seeds 10`
- ailment_magnitude: `npm run sim -- run --refs affix:warrior:20:amulet:ailment_magnitude:10397677:spar --seeds 10`
- altar_taper: `npm run sim -- run --refs threat:starter_magician_l25:altar_taper:25 --seeds 10`
- septic_bargain: `npm run sim -- run --refs socketed:pyroclast_bolt:septic_bargain:20 --seeds 10`
- apply_bleed: `npm run sim -- run --refs affix:warrior:20:helmet:apply_bleed:5352222:spar --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:40:geared --seeds 10`
- seatless_usher: `npm run sim -- run --refs threat:starter_magician_l25:seatless_usher:25 --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:5:geared --seeds 10`

</details>

## Build search

44,561 candidates tonight (11,276 refused by the real gates), 2,862,961 over 35 night(s). The archive holds 1439 elite rows; 1425 were re-measured on this commit. Tried so far in a legal build: 39 of 39 classes, 737 of 740 primarys, 768 of 768 skills, 539 of 542 supports, 61 of 61 uniques.

| band | objective | build (top factors) | value | × band median | repro |
|---|---|---|---:|---:|---|
| L5 | offense | `class:magician` `off:crit` `def:evasion` `gear:rare` `skill:squall_rune` | 209286.6 | 5772.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6InNxdWFsbF9ydW5lIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJhdF90aGVfYnJpbmsiXX0seyJpZCI6InN0b3JtYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInRlbXBlc3RfcmFuZ2UiLCJzcXVhcmVfc2lnaWwiXX0seyJpZCI6ImVtYmVyYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImZyYWdtZW50YXRpb24iLCJhY2NlbGVyYW5kbyIsImJsb29kX3RvbGwiXX0seyJpZCI6ImljZV9zaGFyZHMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmb3JraW5nIiwibW91bnRpbmdfZnJlbnp5IiwicGFydGluZ19qdWRnZW1lbnQiLCJzdW5kZXJpbmdfZmxpZ2h0Il19XSwib2ZmIjoiY3JpdCIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjo0NjU3OTk2MDcsInVuaXF1ZXMiOnsiZ2xvdmVzIjoidGl0YW5zX2dyYXNwIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 3830639719`</details> |
| L5 | offense | `class:magician` `off:speed` `def:evasion` `gear:rare` `skill:frostcreep` | 175388.5 | 4837.5× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6ImZyb3N0Y3JlZXAiLCJyYXJpdHkiOiJtYWdpYyIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNvbmN1c3NpdmVfYmxvd3MiXX0seyJpZCI6InN0b3JtYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInRlbXBlc3RfcmFuZ2UiLCJzaWVnZWJyZWFrZXIiXX0seyJpZCI6ImVtYmVyYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImZyYWdtZW50YXRpb24iLCJibG9vZF90b2xsIl19LHsiaWQiOiJpY2Vfc2hhcmRzIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsiZm9ya2luZyIsIm1vdW50aW5nX2ZyZW56eSIsInBhcnRpbmdfanVkZ2VtZW50Iiwic3VuZGVyaW5nX2ZsaWdodCJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjQ2NTc5OTYwNywidW5pcXVlcyI6eyJnbG92ZXMiOiJ0aXRhbnNfZ3Jhc3AiLCJyaW5nMSI6ImVtYmVyYnJhbmQifX0 --seeds 8 --base-seed 3830639719`</details> |
| L5 | clear | `class:flagellant` `off:crit` `def:armor` `gear:rare` `skill:doom_bell` | 6 | 24.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmbGFnZWxsYW50IiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ3aWxkX2FiYW5kb24iLCJjcm93ZF9mYXZvciJdfSx7ImlkIjoidHJhbnNncmVzc2lvbiIsInJhcml0eSI6Im1hZ2ljIn1dLCJvZmYiOiJjcml0IiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjo5MzI2MjM3MjF9 --seeds 8 --base-seed 831999325`</details> |
| L5 | clear | `class:magician` `off:speed` `def:armor` `gear:rare` `skill:glacial_bulwark` | 2.8 | 11.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6ImdsYWNpYWxfYnVsd2FyayIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsic2xpcHN0cmVhbSJdfSx7ImlkIjoibG9uZ19jb2xkIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsic2llZ2VicmVha2VyIiwiZG9taW5pb25fdGl0aGUiLCJ3aWRlbmluZyIsIm1hbmFfZmVlZGVyIl0sImxpbWIiOjB9LHsiaWQiOiJpbmZlcm5hbF9jYW5ub25hZGUiLCJyYXJpdHkiOiJtYWdpYyJ9XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjU1MzA0MDkxNywidW5pcXVlcyI6eyJhbXVsZXQiOiJzdG9ybWNhbGwiLCJiZWx0IjoiYmxvb2RsZXR0ZXJzX2dpcmRsZSJ9fQ --seeds 8 --base-seed 3830639719`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:purity_of_fire` | 93897.8 | 2068.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJwdXJpdHlfb2ZfZmlyZSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJ3YXJkaW5nX2ZsZXNoIl19LHsiaWQiOiJzdW1tb25fc2NhcmVjcm93IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsidGl0YW5pYyIsImFsYWNyaXR5Iiwic2xpcHN0cmVhbSJdfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZGVzcGVyYXRpb24iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjE4Mjk1NDc5MjYsInVuaXF1ZXMiOnsiY2hlc3QiOiJ0aGVfdW5tb3ZlZCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ --seeds 8 --base-seed 3581266589`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:gather_the_dead` | 93131.1 | 2052× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJnYXRoZXJfdGhlX2RlYWQiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiY29ycHNlX3dhZ29uIiwiaGl2ZWJvcm4iXX0seyJpZCI6InN1bW1vbl9zY2FyZWNyb3ciLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ0aXRhbmljIiwiYWxhY3JpdHkiLCJzbGlwc3RyZWFtIl19LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJkZXNwZXJhdGlvbiJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTgyOTU0NzkyNiwidW5pcXVlcyI6eyJjaGVzdCI6InRoZV91bm1vdmVkIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 3581266589`</details> |
| L10 | clear | `class:skald` `off:damage` `def:evasion` `gear:rare` `skill:thundermark` | 6 | 25.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJza2FsZCIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJ0aHVuZGVybWFyayIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJhdXN0ZXJpdHkiLCJzbG93X21hdGNoIiwiZXBoZW1lcmFsIl19LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJtZWFzdXJlZF9ibGFkZSJdfSx7ImlkIjoiaG9uZXlkZXdfbHVyZSIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsidXByb290ZXIiLCJ3cmFpdGhfcGFzc2FnZSJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjoxNDgyNzQzNTI1fQ --seeds 8 --base-seed 3493011981`</details> |
| L10 | clear | `class:skald` `off:damage` `def:evasion` `gear:rare` `skill:bone_cage` | 6 | 25.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJza2FsZCIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJib25lX2NhZ2UiLCJyYXJpdHkiOiJyYXJlIn0seyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbIm1lYXN1cmVkX2JsYWRlIl19LHsiaWQiOiJob25leWRld19sdXJlIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ1cHJvb3RlciIsIndyYWl0aF9wYXNzYWdlIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjE0ODI3NDM1MjV9 --seeds 8 --base-seed 3493011981`</details> |
| L20 | offense | `class:guardian` `off:damage` `def:ward` `gear:rare` `skill:combustion_strike` | 602610.9 | 10354.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJndWFyZGlhbiIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJjb21idXN0aW9uX3N0cmlrZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNyb3dkX2Zhdm9yIiwic2hvY2tfY2hhbmNlIiwiY2FzY2FkZSJdfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIiwidGl0YW5pYyIsInBvbHlwaG9ueSJdLCJsaW1iIjowfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZW50cm9waWNfYmxvb20iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTY0NjI1NDAxMiwidW5pcXVlcyI6eyJoZWxtZXQiOiJncmF2ZWJsb29tIn19 --seeds 8 --base-seed 1143880507`</details> |
| L20 | offense | `class:sentinel` `off:damage` `def:evasion` `gear:rare` `skill:haymaker` | 510548.4 | 8772.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJzZW50aW5lbCIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJoYXltYWtlciIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImVmZmljaWVuY3kiLCJzdG9yZWRfdmVyZGljdCIsInZhbXBpcmljIl0sImxpbWIiOjF9LHsiaWQiOiJ2ZW5vbV9ib2x0IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Mn0seyJpZCI6InN1bW1vbl9ib25lX2dvbGVtIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbInN0ZWFkeV9uZXJ2ZSIsIm1hcnJvd2JvdW5kX3ZpZ29yIiwidmlvbGVudF9hcnJpdmFsIl0sImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJvdmVyY2hhcmdlIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjgyNDY2NzQ5OSwidW5pcXVlcyI6eyJhbXVsZXQiOiJtb3VybmluZ19iZWxsIiwiaGVsbWV0IjoiY2luZGVydmlnaWwifX0 --seeds 8 --base-seed 4041040683`</details> |
| L20 | clear | `class:juggernaut` `off:speed` `def:none` `gear:rare` `skill:doom_bell` | 6 | 23.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNoYXR0ZXJnbGFzcyJdfSx7ImlkIjoiYmVja29uX3BhbGV3aXNwcyIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJtb3VudGluZ19mcmVuenkiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfSx7ImlkIjoiY29uc2VjcmF0aW9uIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsibWFkZGVuaW5nX21pYXNtYSIsImF1c3Rlcml0eSJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMDc0MjAxNzksInVuaXF1ZXMiOnsiYW11bGV0Ijoicm91bmRlbGF5In19 --seeds 8 --base-seed 1502996840`</details> |
| L20 | clear | `class:juggernaut` `off:speed` `def:none` `gear:rare` `skill:doom_bell` | 6 | 23.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNoYXR0ZXJnbGFzcyJdfSx7ImlkIjoiYmVja29uX3BhbGV3aXNwcyIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJtb3VudGluZ19mcmVuenkiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfSx7ImlkIjoiY29uc2VjcmF0aW9uIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsibWFkZGVuaW5nX21pYXNtYSIsImF1c3Rlcml0eSJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMDc0MjAxNzl9 --seeds 8 --base-seed 1502996840`</details> |
| L40 | offense | `class:falconer` `off:speed` `def:armor` `gear:rare` `skill:mark` | 933098.8 | 6249.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmYWxjb25lciIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJtYXJrIiwicmFyaXR5IjoibGVnZW5kYXJ5In0seyJpZCI6InN0b3JtX2NhbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJyZW1uYW50X2NvbmR1aXQiLCJ1bWJyYWxfcG93ZXIiLCJzdGF0aWNfYnVpbGR1cCIsInNhbmN0YWxfY2F1dGVyeSJdLCJsaW1iIjowfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIl0sImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJjcmVzY2VuZG8iXX1dLCJvZmYiOiJzcGVlZCIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTk2NDI3NzgwLCJ1bmlxdWVzIjp7ImNoZXN0IjoiZHVlbGlzdHNfbGVkZ2VyIiwicmluZzEiOiJzaGFyZWRfY3VwIn19 --seeds 8 --base-seed 3855619632`</details> |
| L40 | offense | `class:apothecary` `off:damage` `def:none` `gear:rare` `skill:blood_mortgage` | 900106.1 | 6028.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJhcG90aGVjYXJ5IiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImJsb29kX21vcnRnYWdlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsicXVpZXRfaGFuZCIsIndhcmRpbmdfZmxlc2giLCJzdG9yZWRfdmVyZGljdCIsImZyYWdtZW50YXRpb24iXSwibGltYiI6MX0seyJpZCI6InNoYW1ibGVyX2hvcmRlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsicGx1c19taW5pb24iLCJyYXZlbm91c19wYWN0IiwiY2FzY2FkaW5nX2NhbGwiLCJlcGhlbWVyYWwiXSwibGltYiI6MX0seyJpZCI6InZvbGNhbm8iLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsiZXh0ZXJtaW5hdG9yIl19LHsiaWQiOiJib2x0X3JlcGVhdGVyIiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImZsYW1lZm9yZ2VkIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjQ3MTQ3MzQ3MywidW5pcXVlcyI6eyJoZWxtZXQiOiJncmF2ZWJsb29tIiwicmluZzEiOiJjb21tb25fcHVsc2UifX0 --seeds 8 --base-seed 3032373585`</details> |
| L40 | clear | `class:breaker` `off:damage` `def:evasion` `gear:rare` `skill:ignite` | 6 | 20.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJicmVha2VyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6Imlnbml0ZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInBsdXNfZmlyZSIsImRlc3BlcmF0ZV9tZWFzdXJlcyJdLCJsaW1iIjowfSx7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibGVnZW5kYXJ5In1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJldmFzaW9uIiwiZ2VhciI6InJhcmUiLCJncyI6MTY1ODIwNDA3OCwidW5pcXVlcyI6eyJhbXVsZXQiOiJsaW5lYWdlX2tub3QifX0 --seeds 8 --base-seed 1155963256`</details> |
| L40 | clear | `class:vanguard` `off:damage` `def:evasion` `gear:rare` `skill:mark` | 6 | 20.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJ2YW5ndWFyZCIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJtYXJrIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiYmxvb2RfcHJpY2UiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjo1MTk2NTc5OTMsInVuaXF1ZXMiOnsiZ2xvdmVzIjoidGl0YW5zX2dyYXNwIiwibGVncyI6InNxdWFsbHN0ZXAifX0 --seeds 8 --base-seed 4046829238`</details> |

Playstyles at L5, best build found per style against the band's median style (50 styles): strongest `area · physical` 213424.9 (4.07×), `projectile · physical` 178036 (3.39×), `area · lightning` 120945.1 (2.3×), `target · lightning` 119827.1 (2.28×); weakest `target · chaos` 16737.6 (0.32×), `construct · cold` 24088.3 (0.46×), `melee · cold` 25501.2 (0.49×), `court · cold` 25808.6 (0.49×).

Playstyles at L10, best build found per style against the band's median style (50 styles): strongest `mark · physical` 200388.2 (1.9×), `area · fire` 184203 (1.74×), `mark · lightning` 171206 (1.62×), `projectile · fire` 169296.3 (1.6×); weakest `target · chaos` 48480.4 (0.46×), `melee · chaos` 52176.8 (0.49×), `mark · chaos` 52660.8 (0.5×), `detonate · lightning` 69216.7 (0.66×).

Playstyles at L20, best build found per style against the band's median style (50 styles): strongest `melee · lightning` 994725.6 (1.74×), `projectile · fire` 937671.1 (1.64×), `projectile · lightning` 935798.9 (1.64×), `area · fire` 883281.8 (1.55×); weakest `detonate · lightning` 255369.1 (0.45×), `mark · lightning` 306828.1 (0.54×), `construct · physical` 331364.9 (0.58×), `court · chaos` 364357 (0.64×).

Playstyles at L40, best build found per style against the band's median style (50 styles): strongest `target · chaos` 995957.3 (1.07×), `self · lightning` 993833.3 (1.07×), `area · lightning` 993094 (1.07×), `detonate · fire` 992454 (1.07×); weakest `court · lightning` 633524.8 (0.68×), `target · lightning` 688189.9 (0.74×), `mark · fire` 716326.5 (0.77×), `aura · physical` 738358.5 (0.79×).

Main effects at L5 over 4175 rows: strongest `skill:grasping_chasm` 28.85×, `limb:summon_bone_golem#0` 22.56×, `limb:summon_bone_golem#1` 9.83×, `skill:ice_shards` 9.79×, `skill:shambler_horde` 6.76×; weakest `limb:shadow_step#1` 0.08×, `limb:warp#0` 0.09×, `primary:rain_of_ash` 0.1×, `skill:summon_bone_golem` 0.15×, `skill:alarm_reek` 0.15×.

Main effects at L10 over 6417 rows: strongest `skill:grasping_chasm` 39.43×, `skill:ice_shards` 19.39×, `primary:oblation_of_mana` 16.42×, `limb:summon_bone_golem#1` 9.16×, `skill:infernal_bombardment` 8.83×; weakest `limb:shadow_step#0` 0.08×, `limb:decoy#0` 0.1×, `skill:flash_freeze` 0.13×, `skill:glare_ice` 0.15×, `skill:oblation_of_mana` 0.19×.

Main effects at L20 over 8403 rows: strongest `limb:stone_rampart#1` 59.08×, `limb:summon_bone_golem#0` 54.38×, `limb:summon_bone_golem#1` 36.34×, `skill:ice_shards` 21.17×, `skill:shambler_horde` 16.55×; weakest `skill:stone_rampart` 0.11×, `skill:haymaker` 0.12×, `limb:raise_gnatveil#1` 0.14×, `limb:war_chant#0` 0.14×, `primary:glare_ice` 0.17×.

Main effects at L40 over 8925 rows: strongest `limb:summon_bone_golem#0` 58.83×, `limb:summon_bone_golem#1` 47.53×, `skill:ice_shards` 27.9×, `skill:shambler_horde` 27.55×, `skill:domesday_chancery` 24.19×; weakest `limb:war_chant#0` 0.06×, `primary:summon_bone_golem` 0.06×, `limb:war_chant#1` 0.06×, `support:communal_rites` 0.17×, `limb:expose_weakness#0` 0.19×.

**Other combinations far off the sum of their parts**, confirmed on fresh dice (18 tried):

- `class:juggernaut + support:marrowbound_vigor + support:blood_toll + unique:titans_grasp`: measured 137, its parts predict 43102.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImNhc3RfZmFsY29uIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiYm9keWd1YXJkX2RvY3RyaW5lIiwiY2FzdF9vbl9vdmVyY2hhcmdlIiwiY3V0dGhyb2F0Iiwic2FpbnRlZF9hc2giXSwibGltYiI6MH0seyJpZCI6ImRldG9uYXRlX21pbmVzIiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNhc3Rfb25fZGFtYWdlX3Rha2VuIiwiZGVlcF9yZXNlcnZlcyJdfSx7ImlkIjoic3VtbW9uX2Jsb29kX2dvbGVtIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsibWFycm93Ym91bmRfdmlnb3IiXX0seyJpZCI6ImZhdWx0YnJlYWsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJydXRobGVzcyIsImJsb29kX3RvbGwiLCJzZXJlbmVfcG93ZXIiLCJjYXNjYWRlIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjE2NzU0NDQwNDMsInVuaXF1ZXMiOnsiY2hlc3QiOiJob2xsb3dfc292ZXJlaWduIiwiZ2xvdmVzIjoidGl0YW5zX2dyYXNwIn19:spar --seeds 30 --base-seed 341150135`</details>
- `class:summoner + support:crescendo + support:poison_chance + support:blood_toll`: measured 0.1, its parts predict 19.5. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzdW1tb25lciIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJibGVzc2luZ19vZl9taWdodCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImVmZmljaWVuY3kiLCJxdWlldF9oYW5kIl19LHsiaWQiOiJ0cmFuc2ZpeGluZ19nYXplIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiaWduaXRlX2NoYW5jZSIsImJsb29kX3RvbGwiXX0seyJpZCI6ImJvbmVfcHJpc29uIiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJ1aWxkaW5nX3JoeXRobSIsImFjY2VsZXJhdGVkIiwicG9pc29uX2NoYW5jZSJdfSx7ImlkIjoiYWVnaXNfd2FyZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNhc2NhZGUiLCJjcmVzY2VuZG8iLCJub19tYW5zX2xhbmQiLCJhbGFjcml0eSJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjoxOTE3NzAwNDAsInVuaXF1ZXMiOnsiYmVsdCI6ImJlbGxfb2ZfdGhlX2JyZWFjaCIsInJpbmcxIjoic2hhcmVkX2N1cCJ9fQ:spar --seeds 30 --base-seed 341150135`</details>
- `class:cleric + support:vital_bond + support:faultfinder + support:carrier_strain`: measured 0.6, its parts predict 38.2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJjbGVyaWMiLCJsdmwiOjIwLCJza2lsbHMiOlt7ImlkIjoic3VtbW9uX3N3YXJtbGluZ3MiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ2aXRhbF9ib25kIiwic2hhdHRlcmluZ19yZWZsZXgiLCJmYXVsdGZpbmRlciIsImNhcnJpZXJfc3RyYWluIl0sImxpbWIiOjB9LHsiaWQiOiJhdmFsYW5jaGUiLCJyYXJpdHkiOiJsZWdlbmRhcnkifV0sIm9mZiI6InNwZWVkIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjE4NzA5MTYwOTUsInVuaXF1ZXMiOnsiYW11bGV0Ijoicm91bmRlbGF5In19:spar --seeds 30 --base-seed 341150135`</details>
- `class:sorcerer + primary:world_tree_overbloom + support:azure_harvest + support:quiet_hand`: measured 12.8, its parts predict 894.1. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzb3JjZXJlciIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJ3b3JsZF90cmVlX292ZXJibG9vbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImVtYmFyZ28iLCJxdWlldF9oYW5kIiwic2VyZW5lX3Bvd2VyIiwiYXp1cmVfaGFydmVzdCJdLCJsaW1iIjowfSx7ImlkIjoidG9wcGxpbmdfc3Ryb2tlIiwicmFyaXR5IjoibGVnZW5kYXJ5In1dLCJvZmYiOiJzcGVlZCIsImRlZiI6Im5vbmUiLCJnZWFyIjoicmFyZSIsImdzIjo4MDkyNTcyNDMsInVuaXF1ZXMiOnsiZ2xvdmVzIjoiZ2F1bnRsZXRzX29mX3RoZV9pcm9uX21lcmlkaWFuIn19:spar --seeds 30 --base-seed 341150135`</details>
- `class:firebrand + support:siegebreaker + support:tethered_orbit + support:stillwater_discipline`: measured 2.8, its parts predict 21.2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmaXJlYnJhbmQiLCJsdmwiOjEwLCJza2lsbHMiOlt7ImlkIjoibWFyayIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJkZXNwZXJhdGVfbWVhc3VyZXMiLCJmcmFnbWVudGF0aW9uIiwicXVpZXRfaGFuZCJdfSx7ImlkIjoiYmF0dGxlX3N0YW5kYXJkIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImZsZWV0Zm9vdCIsInNpZWdlYnJlYWtlciIsImxvYWRfYmVhcmluZ19mbGF3Il0sImxpbWIiOjF9LHsiaWQiOiJpbXBlcmlvdXNfYmFycmFnZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3ByaWNlIiwidGV0aGVyZWRfb3JiaXQiLCJzdGlsbHdhdGVyX2Rpc2NpcGxpbmUiLCJnaWFudHNiYW5lIl19XSwib2ZmIjoiY3JpdCIsImRlZiI6IndhcmQiLCJnZWFyIjoicmFyZSIsImdzIjoxODQ4OTQ0ODIwLCJ1bmlxdWVzIjp7ImJlbHQiOiJ3aW50ZXJfYWZ0ZXJfeW91In19:spar --seeds 30 --base-seed 341150135`</details>
- `class:necromancer + primary:world_tree_overbloom + support:bleed_chance + support:carrier_strain`: measured 33.8, its parts predict 223. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJuZWNyb21hbmNlciIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJ3b3JsZF90cmVlX292ZXJibG9vbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImJsZWVkX2NoYW5jZSIsImJsb29kX2hvdXIiLCJjYWxjaWZ5aW5nIiwiY2Fycmllcl9zdHJhaW4iXSwibGltYiI6MH0seyJpZCI6ImhleF9wdWxzZSIsInJhcml0eSI6ImxlZ2VuZGFyeSJ9XSwib2ZmIjoiY3JpdCIsImRlZiI6Im5vbmUiLCJnZWFyIjoicmFyZSIsImdzIjoxMjI1ODUwOTU1fQ:spar --seeds 30 --base-seed 341150135`</details>
- `class:firebrand + support:cascade + support:tinkers_arsenal + support:startling_reek`: measured 45.8, its parts predict 106.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmaXJlYnJhbmQiLCJsdmwiOjIwLCJza2lsbHMiOlt7ImlkIjoicG9yY2VsYWluX21hbmlraW4iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ0aW5rZXJzX2Fyc2VuYWwiLCJzdGFydGxpbmdfcmVlayIsImdsYWNpYWxfcGVuZXRyYXRpb24iLCJjYXNjYWRlIl0sImxpbWIiOjB9LHsiaWQiOiJoZXhfcHVsc2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkifV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJub25lIiwiZ2VhciI6InJhcmUiLCJncyI6MTIzNDU5ODk4N30:spar --seeds 30 --base-seed 341150135`</details>
- `class:firebrand + unique:squallstep + support:cascade + support:crescendo`: measured 3.6, its parts predict 6.7. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmaXJlYnJhbmQiLCJsdmwiOjEwLCJza2lsbHMiOlt7ImlkIjoic2VyYXBoX2xhbmNlIiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbInBvaW50X2JsYW5rIiwiY2FzdF9vbl9kYW1hZ2VfdGFrZW4iXX0seyJpZCI6ImFlZ2lzX3dhcmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJjYXNjYWRlIiwiY3Jlc2NlbmRvIiwibm9fbWFuc19sYW5kIiwibGltYnJlYXZlciJdLCJsaW1iIjowfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTM1MTUzMjQ5LCJ1bmlxdWVzIjp7Imdsb3ZlcyI6InJvdGVfaGFuZCIsImxlZ3MiOiJzcXVhbGxzdGVwIn19:spar --seeds 30 --base-seed 341150135`</details>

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

**Support power**, median output change across the hosts each gem works on. Strongest: `fire_walker` +368%, `sundering_flight` +208%, `epiphyte_spores` +84%, `alternating_strikes` +80%, `elemental_conduction` +78%, `galvanic_refirer` +76%, `sloughing_wake` +69%, `resounding_echo` +68%. Weakest: `orbital_sweep` -82%, `austerity` -51%, `septic_bargain` -46%, `soul_priced` -40%, `rattling_salvo` -35%, `spirit_totem` -26%, `pyre_legion` -26%, `wraith_passage` -25%.

**Against the target** of +10% to +15%: the median gem changes output by +7%. 42 in the band, 82 above it, 164 below it, 126 leave damage alone.

20 of these gems read off their own rig, because they need something a plain rig does not do: in the middle of a crowd (`alternating_strikes`, `unstable_flight`, `tethered_orbit`, `gyre`, `vortex`, `trueflight`, `sidewinder`, `crosswind`, `wild_abandon`); with a charge a second fed into its bank (`embargo`, `ravening`); with a guard raised (`guarded_casting`); against a plain dummy instead of a resistant one (`refraction`, `flameforged`, `rarefy`, `stormforged`, `blightforged`, `thermic_inversion`, `cryo_conduction`, `ashen_corruption`).

**Affix families** (408 measured on one magic piece against the same wardrobe without it, 12 never worn on the doll). Most output: `apply_poison` 1.93× on warrior, `apply_poison` 1.89× on magician, `quenched_edge` 1.71× on magician, `max_lightning` 1.7× on magician, `max_fire` 1.65× on magician, `apply_bleed` 1.6× on magician, `hadal_cold` 1.55× on magician, `added_cold` 1.55× on magician. Most time survived: `flat_hit_dr` 1.96× on magician, `life_on_hit` 1.93× on magician, `es_on_hit` 1.93× on magician, `proc_ward_glassburst` 1.79× on warrior, `magic_ward_equilibrium` 1.74× on magician, `proc_shatterplate` 1.74× on warrior. Moved nothing on these rigs: 17 families.

**What buffs, hexes, heals and wards add** (206 skills whose own numbers are not damage, at L20, against the same hero without them). Most output beside a plain strike: `carapace_of_the_chitin_queen` 48.5×, `infernal_bombardment` 13.95×, `summon_plaguefather` 6.44×, `conclave_of_the_void_familiar` 5.04×, `summon_fire_golem` 4.84×, `flame_totem` 4.79×, `summon_flame_sprite` 4.71×, `shambler_horde` 4.2×. Most time survived on the clock: `vampiric_presence` 5.05×, `shambler_horde` 5.05×, `summon_wraith` 4.64×, `call_the_rift` 4.31×, `reaper_swarm` 3.55×, `summon_blade_wraith` 3.32×, `infernal_bombardment` 3.07×, `font_of_renewal` 2.16×. 34 moved neither at any band: their value lies outside these rigs, or they do nothing.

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
Bestiary: 19650 rows measured, 100 bodies not fielded (passive or immortal fixtures). 170 bodies never swung at a hero standing idle within reach, so their threat reads as unmeasured: 108 have no skills, 31 carry kits with no damage, 9 are rooted, 7 lie in ambush, 8 only fight once fought, and 7 have a damage kit and legs and did not swing in a duel either (`cloud_grazer`, `kettle_minnow`, `sand_scorpion`, `shield_anima`, `star_grazer`, `white_hart`, `wool_aphid`).
How the bodies fought: on an idle hero the median first blow lands at 1.02s. In a duel, 22% of casts are melee, a body spends 13% of the fight within its own melee reach, and it uses 2 skills. No body pressed a skill that was refused.
Skills: 3715 rows across the bands; 988 read zero alone and are not ranked (buffs, auras and mines show nothing without a partner), 30 warned.
Suites: 91 scenarios, 21 of 104 graded metrics outside their provisional band, 12 warned.
Matrix: 208,069 of 208,069 eligible pairs probed (100%), deep lane on 46584 pairs. Verdicts: effective 141161, blind 40196, inert 20732, cost_only 2607, negligible 3373.
Against the committed ledger (8481 rows): 24427 not on file, 3756 measuring healthy. The ledger only changes through `matrix check --reconcile`.

## What ran, and what did not

| lane | units planned | ok | gate breach | crashed/killed | out of time or not run | episodes | core-hours |
|---|---:|---:|---:|---:|---:|---:|---:|
| baselines | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| audits | 4 | 4 | 0 | 0 | 0 | 0 | 0 |
| expression | 1 | 1 | 0 | 0 | 0 | 1,536 | 0.2 |
| census | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| suites | 1 | 1 | 0 | 0 | 0 | 910 | 0.2 |
| progression | 39 | 39 | 0 | 0 | 0 | 12,480 | 4.4 |
| skills | 10 | 10 | 0 | 0 | 0 | 11,145 | 1.6 |
| skills_vs | 24 | 24 | 0 | 0 | 0 | 30,786 | 5.8 |
| matchups | 22 | 22 | 0 | 0 | 0 | 11,562 | 4.4 |
| bestiary | 58 | 58 | 0 | 0 | 0 | 78,600 | 14.9 |
| attributes | 39 | 39 | 0 | 0 | 0 | 4,914 | 4.2 |
| affixes | 70 | 70 | 0 | 0 | 0 | 6,640 | 19 |
| assists | 17 | 17 | 0 | 0 | 0 | 4,431 | 3.3 |
| socket_play | 1 | 1 | 0 | 0 | 0 | 1,200 | 0.2 |
| globals | 4 | 4 | 0 | 0 | 0 | 1,704 | 0.3 |
| matrix | 261 | 261 | 0 | 0 | 0 | 399,898 | 81.1 |
| matrix_deep | 110 | 110 | 0 | 0 | 0 | 212,783 | 35 |
| search | 40 | 28 | 0 | 0 | 12 | 67,410 | 11.7 |
| archive_confirm | 38 | 38 | 0 | 0 | 0 | 22,800 | 6.1 |
| proposals | 48 | 48 | 0 | 0 | 0 | 14,666 | 3.1 |

**Did not run:** `search_13of40`, `search_14of40`, `search_15of40`, `search_16of40`, `search_33of40`, `search_34of40`, `search_35of40`, `search_36of40`, `search_37of40`, `search_38of40`, `search_39of40`, `search_40of40`. Their numbers below are absent, not zero.

Not simulated at all, by design: zone generation and XP pacing, event pressure, multiplayer, and real player skill. Pilots are simple policies, so kit ceilings are floors. Bands stay provisional until you sign them off.
