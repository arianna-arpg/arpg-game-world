# Balance farm results

Data branch: machine-written by `.github/workflows/balance-farm.yml`. Do not edit by hand.

- `latest/` the newest night: `summary.json`, `digest.md`
- `nights/<date>/` one small record per night
- `trend.jsonl` one line per night
- `state/` what the next night builds on: the search archive, measured lane costs, row snapshot

Page: https://arianna-arpg.github.io/arpg-game-world/balance/

---

# Balance farm, night of 2026-12-01

Commit [3ceb19408b](https://github.com/arianna-arpg/arpg-game-world/commit/3ceb19408baada0ec2430f839b6809d2a4a47f95), profile `full`. 723,937 episodes, 144.7 core-hours, 268 minutes end to end. [Run](https://github.com/arianna-arpg/arpg-game-world/actions/runs/46763684960).

## 🔴 Regressions

**6 new skill × support defect(s) since last night**: `kindle_wick|apotheosis|cost_only`, `shambler_horde@commanded_dead|blood_toll|inert`, `infernal_bombardment|tethered_orbit|inert`, `infernal_bombardment|vortex|inert`, `infernal_bombardment|fortunes_favor|inert`, `goad@barbed_challenge|dominating_blow|inert`. Forensics: `npm run sim -- matrix explain <skill> <support>`.

## Engine defects

These are bugs in the game reachable in play, not balance findings. Each stays listed until it stops happening, and only a new one turns the night red.

**The engine stopped returning.** A real client would freeze here. The farm restarted past each one, so only that episode was lost:

- `EpisodeStalled: an episode ran past its time cap`: 2 episodes, ran past its time cap (240s). First seen in `search_spar_g_1ivy5ee1tgebbi`, seed 4248238639. <details><summary>stack and repro</summary>`updateProjectiles < update < runEpisode < (anonymous) < evaluateGenome < runSearch < searchRun < cmdSearch < main < (anonymous) < run`<br>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJydW5ld2VhdmVyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoiZGV0b25hdGVfbWluZXMiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImVtYmFyZ28iXX0seyJpZCI6ImJvaWxfb3ZlciIsInJhcml0eSI6InJhcmUiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzdW1tb25fcGhhbnRhc20iLCJpZ25pdGVfY2hhbmNlIiwicGhhbnRhc21hbF9lY2hvIl19LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbIm92ZXJjaGFyZ2UiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJleHBvc3VyZSJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibGlmZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjE0NTg3NTAxOTN9 --seeds 3 --base-seed 1991630891 --stall-sec 60`</details>

## What moved since last night

40 row(s) moved past their own noise and 10%. Largest first:

| row | before | after | change |
|---|---:|---:|---:|
| `skillvs:caged_comet:zombie:L20` | 10.36 | 67.86 | +555% |
| `skill:caged_comet:L1` | 12.33 | 30.59 | +148% |
| `skill:caged_comet:L40` | 28.16 | 69.86 | +148% |
| `skill:caged_comet:L10` | 15.98 | 39.65 | +148% |
| `skill:caged_comet:L5` | 13.55 | 33.61 | +148% |
| `skill:caged_comet:L20` | 19.64 | 48.71 | +148% |
| `skillvs:caged_comet:zombie:L10` | 22.75 | 55.8 | +145% |
| `skillvs:woken_hollow:zombie:L5` | 0 | 15.21 | +100% |
| `skillvs:caged_comet:hunting_falcon:L20` | 0 | 11.01 | +100% |
| `skillvs:strangler_seed:zombie:L20` | 7.59 | 0 | −100% |
| `skillvs:broodpod:tide_whelk:L10` | 22.46 | 0 | −100% |
| `monster:hellgate_caller:warrior:L12:ttk` | 14.31 | 0 | −100% |
| `monster:hellgate_caller:warrior:L25:ttk` | 0 | 23.63 | +100% |
| `monster:harvest_effigy:warrior:L5:ttk` | 24.47 | 0 | −100% |
| `skillvs:lay_brood_egg:hunting_falcon:L10` | 5.55 | 10.68 | +92% |
| `skillvs:strangler_seed:zombie:L10` | 4.37 | 6.82 | +56% |
| `skillvs:lay_brood_egg:zombie:L5` | 10.84 | 16.2 | +49% |
| `skillvs:nitrocask:hunting_falcon:L20` | 15.43 | 22.66 | +47% |
| `monster:searing_spawn:magician:L12:ttk` | 2.39 | 3.46 | +45% |
| `monster:goblin_skirmisher:warrior:L5:ttk` | 5.32 | 7.7 | +45% |
| `monster:hellgate_caller:magician:L12:ttk` | 5.81 | 8.02 | +38% |
| `skillvs:shambler_horde:tide_whelk:L5` | 161.33 | 212.17 | +32% |
| `skillvs:shambler_horde:tide_whelk:L10` | 255.74 | 336.3 | +32% |
| `skillvs:shambler_horde:tide_whelk:L20` | 444.53 | 584.58 | +32% |
| `assist:nitrocask:live:L20` | 17.94 | 23.4 | +30% |

## Top proposed numbers

Advisory. Nothing here has been applied, and each needs your sign-off. Each row re-measured the subject on dice the night had not seen, solved for a number through the real game, and verified it at common seeds. 20 outlier(s) did not hold up on fresh dice, or landed within 15% of their target, and were dropped.

| # | subject | change | metric: before → after | cohort target | verdict | guards |
|---:|---|---|---|---:|---|---|
| 1 | skill_assist `vampiric_presence` | `skills.vampiric_presence.delivery.aura.enemyDps.amount`: 9 → 5.1 | survived_sec: 120 → 14.4 | 24.2 | moved | none moved |
| 2 | support `fire_walker` | `supports.fire_walker.mods.0.value`: 0.5 → 0.2 (+1 lines, ×0.4) | dps_dummy: 227.8 → 89.2 | 16.3 | moved, closes 66% | none moved |
| 3 | skill `shambler_horde` | `monsters.grave_shambler.explodeOnDeath`: 2.2 → 0.88 | dps_dummy: 19394.7 → 7757.9 | 680.5 | moved, closes 62% | none moved |
| 4 | skill `arclight_rain` | `skills.arclight_rain.baseDamage.physical.0`: 5 → 2 (+3 lines, ×0.4) | dps_dummy: 348.2 → 139.3 | 93.2 | moved, closes 82% | none moved |
| 5 | skill `marshlight` | `skills.marshlight.baseDamage.chaos.0`: 9 → 3.6 (+1 lines, ×0.4) | dps_dummy: 268.3 → 107.3 | 98.9 | moved | none moved |
| 6 | skill `mirespume` | `skills.mirespume.baseDamage.chaos.0`: 11 → 4.4 (+1 lines, ×0.4) | dps_dummy: 246.5 → 98.6 | 98.9 | moved | none moved |
| 7 | skill `infernal_bombardment` | `monsters.bombard_demon.explodeOnDeath`: 1.6 → 0.67 | dps_dummy: 15895 → 6694.1 | 6683.1 | moved | none moved |
| 8 | skill `glare_ice` | `skills.glare_ice.baseDamage.cold.0`: 4 → 10 (+1 lines, ×2.5) | dps_dummy: 1.3 → 3.3 | 4 | moved, closes 74% | none moved |
| 9 | skill `scattergun` | `skills.scattergun.baseDamage.physical.0`: 4 → 10 (+1 lines, ×2.5) | dps_dummy: 7.5 → 18.7 | 23.3 | moved, closes 71% | none moved |
| 10 | support `resounding_echo` | `supports.resounding_echo.mods.0.value`: 1 → 0.4 (+1 lines, ×0.4) | dps_dummy: 18.4 → 7.7 | 8.9 | moved | none moved |
| 11 | support `volley` | `supports.volley.mods[stat=damage].value`: -0.25 → -0.63 | dps_dummy: 15.8 → 7.9 | 7.6 | moved | none moved |
| 12 | class `sharper` | `skills.thrown_ace.baseDamage.physical.0`: 3 → 7.5 (+7 lines, ×2.5) | kill_rate: 0.1 → 0.2 | 0.2 | moved, closes 74% | none moved |
| 13 | class `warlord` | `classes.warlord.attributes.strength`: 12 → 20 (+9 lines, ×1.7) | kill_rate: 0.1 → 0.2 | 0.2 | moved | mana_floor_pct 78.7→69.2 |
| 14 | skill `keening_shriek` | `skills.keening_shriek.baseDamage.physical.0`: 4 → 7.6 (+1 lines, ×1.9) | dps_dummy: 1.9 → 3.7 | 3.6 | moved | none moved |
| 15 | support `sundering_flight` | `supports.sundering_flight.fissureTrail.damageScale`: 0.4 → 0.16 | dps_dummy: 49.8 → 30.4 | 19.2 | moved, closes 63% | none moved |

<details><summary>Repro commands</summary>

1. `npm run sim -- whatif --knob 'skills.vampiric_presence.delivery.aura.enemyDps.amount*0.57' --scenarios assist:vampiric_presence:live:40 --seeds 30 --base-seed 608079877`. Same change at other bands: `assist:vampiric_presence:live:5` 120→120, `assist:vampiric_presence:live:10` 120→120, `assist:vampiric_presence:live:20` 120→120
2. `npm run sim -- whatif --knob 'supports.fire_walker.mods*0.4' --scenarios socketed:dash_strike:fire_walker:20 --seeds 30 --base-seed 608079877`
3. `npm run sim -- whatif --knob 'monsters.grave_shambler.explodeOnDeath*0.4' --scenarios skill:shambler_horde:40 --seeds 30 --base-seed 608079877`. Other dials on this metric (elasticity): cooldown -0.71, useTime -0.36. Same change at other bands: `skill:shambler_horde:5` 257.8→103.1, `skill:shambler_horde:10` 768.4→307.4, `skill:shambler_horde:20` 3055.9→1222.4
4. `npm run sim -- whatif --knob 'skills.arclight_rain.baseDamage*0.4' --scenarios skill:arclight_rain:40 --seeds 30 --base-seed 608079877`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.18, useTime 0.17. Same change at other bands: `skill:arclight_rain:5` 152.9→61.2, `skill:arclight_rain:10` 185.5→74.2, `skill:arclight_rain:20` 234.3→93.7
5. `npm run sim -- whatif --knob 'skills.marshlight.baseDamage*0.4' --scenarios skill:marshlight:10 --seeds 30 --base-seed 608079877`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.68, manaCost -0.04. Same change at other bands: `skill:marshlight:5` 231→92.1, `skill:marshlight:20` 317.5→126.7, `skill:marshlight:40` 451.3→180.6
6. `npm run sim -- whatif --knob 'skills.mirespume.baseDamage*0.4' --scenarios skill:mirespume:10 --seeds 30 --base-seed 608079877`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.51. Same change at other bands: `skill:mirespume:5` 220.1→88.1, `skill:mirespume:20` 301.2→120.5, `skill:mirespume:40` 414.7→165.9
7. `npm run sim -- whatif --knob 'monsters.bombard_demon.explodeOnDeath*0.42' --scenarios skill:infernal_bombardment:40 --seeds 30 --base-seed 608079877`. Other dials on this metric (elasticity): cooldown -0.82. Same change at other bands: `skill:infernal_bombardment:5` 240.3→103.5, `skill:infernal_bombardment:10` 685.5→291.5, `skill:infernal_bombardment:20` 2625.2→1110
8. `npm run sim -- whatif --knob 'skills.glare_ice.baseDamage*2.5' --scenarios skill:glare_ice:40 --seeds 30 --base-seed 608079877`. Other dials on this metric (elasticity): cooldown -1.09, baseDamage 1. Same change at other bands: `skill:glare_ice:5` 0.8→1.9, `skill:glare_ice:10` 0.9→2.2, `skill:glare_ice:20` 1→2.5
9. `npm run sim -- whatif --knob 'skills.scattergun.baseDamage*2.5' --scenarios skill:scattergun:10 --seeds 30 --base-seed 608079877`. Other dials on this metric (elasticity): baseDamage 1. Same change at other bands: `skill:scattergun:5` 6.6→16.5, `skill:scattergun:20` 8.7→21.8, `skill:scattergun:40` 11.7→29.2
10. `npm run sim -- whatif --knob 'supports.resounding_echo.mods*0.4' --scenarios socketed:backdraft:resounding_echo:20 --seeds 30 --base-seed 608079877`
11. `npm run sim -- whatif --knob 'supports.volley.mods[stat=damage].value*2.5' --scenarios socketed:maelstrom_orb:volley:20 --seeds 30 --base-seed 608079877`
12. `npm run sim -- whatif --knob 'skills.thrown_ace.baseDamage*2.5' --scenarios pressure:sharper:20:kitted --seeds 30 --base-seed 608079877`. Same change at other bands: `pressure:sharper:5:kitted` 0.1→0.1, `pressure:sharper:10:kitted` 0.1→0.1, `pressure:sharper:40:kitted` 0.2→0.3
13. `npm run sim -- whatif --knob 'classes.warlord.attributes*1.7' --scenarios pressure:warlord:40:geared --seeds 30 --base-seed 608079877`. Same change at other bands: `pressure:warlord:5:geared` 0.6→0.6, `pressure:warlord:10:geared` 0.5→0.6, `pressure:warlord:20:geared` 0.3→0.4
14. `npm run sim -- whatif --knob 'skills.keening_shriek.baseDamage*1.9' --scenarios skill:keening_shriek:40 --seeds 30 --base-seed 608079877`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.79. Same change at other bands: `skill:keening_shriek:5` 1.1→2.1, `skill:keening_shriek:10` 1.2→2.4, `skill:keening_shriek:20` 1.4→2.7
15. `npm run sim -- whatif --knob 'supports.sundering_flight.fissureTrail.damageScale*0.4' --scenarios socketed:ball_lightning:sundering_flight:20 --seeds 30 --base-seed 608079877`

Run from commit `3ceb19408baada0ec2430f839b6809d2a4a47f95`.
</details>

Too noisy to call: class `resonator`, class `firebrand`, class `trapper`, class `hivecaller`. The solved number moved each by less than its own seed-to-seed spread, so these need a calmer rig or more seeds before they mean anything.

### Combinations that run away

Confirmed on fresh dice at 20 times or more what their parts predict. A number this far out usually means damage feeding itself, so no single number fixes it: each needs a call on whether the feedback should be bounded.

- `class:resonator + primary:grit_stance + support:crescendo + support:scattered_cascade`: measured 2.0e+10 damage per second, its parts predict 2260.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6InJpZnRzdG9ybSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInJpbmdpbmdfcmVwb3J0Il19LHsiaWQiOiJoYWxvX29mX2xpZ2h0IiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImNyZXNjZW5kbyJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjo4Njk3ODg1MTcsInVuaXF1ZXMiOnsiYmVsdCI6InBhbGVfYmFyZ2FpbiIsInJpbmcxIjoiY29hbF9yZW1lbWJlcmVkIn19:spar --seeds 30 --base-seed 608079877`</details>
- `class:berserker + unique:cinderstep + support:thoughtburn + primary:orbital_blades`: measured 1.6e+8 damage per second, its parts predict 32333.1. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoib3JiaXRhbF9ibGFkZXMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJyaW5naW5nX3JlcG9ydCIsImNhc3Rfb25fb3ZlcmNoYXJnZSJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJnaWFudHNiYW5lIiwidGhvdWdodGJ1cm4iXX0seyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZmxlZXRmb290IiwicG9seXBob255Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjY1MTc1ODY4NCwidW5pcXVlcyI6eyJib290cyI6ImNpbmRlcnN0ZXAiLCJnbG92ZXMiOiJnYWxld3JpZ2h0cyJ9fQ:spar --seeds 30 --base-seed 608079877`</details>
- `class:berserker + support:thoughtburn + primary:orbital_blades + support:scattered_cascade`: measured 1.0e+8 damage per second, its parts predict 11528.2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoib3JiaXRhbF9ibGFkZXMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJyaW5naW5nX3JlcG9ydCIsImNhc3Rfb25fb3ZlcmNoYXJnZSJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJnaWFudHNiYW5lIiwidGhvdWdodGJ1cm4iXX0seyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsic2Vpc21pY19tYXJjaCJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6IndhcmQiLCJnZWFyIjoicmFyZSIsImdzIjo4Njk3ODg1MTcsInVuaXF1ZXMiOnsiZ2xvdmVzIjoiZ2FsZXdyaWdodHMifX0:spar --seeds 30 --base-seed 608079877`</details>
- `class:resonator + primary:grit_stance + support:scattered_cascade + support:seismic_march`: measured 1.7e+7 damage per second, its parts predict 6309.8. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJzdHVuX2NoYW5jZSIsImVmZmljaWVuY3kiXX0seyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZmxlZXRmb290Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjo4Njk3ODg1MTcsInVuaXF1ZXMiOnsicmluZzEiOiJjb2FsX3JlbWVtYmVyZWQifX0:spar --seeds 30 --base-seed 608079877`</details>
- `class:resonator + primary:grit_stance + support:accelerando + support:scattered_cascade`: measured 1867319.5 damage per second, its parts predict 602.2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJhY2NlbGVyYW5kbyIsImVmZmljaWVuY3kiXX0seyJpZCI6InN1cmdld2luZCIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJjdXR0aHJvYXQiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJsaWZlIiwiZ2VhciI6InJhcmUiLCJncyI6ODY5Nzg4NTE3LCJ1bmlxdWVzIjp7ImJlbHQiOiJwYWxlX2JhcmdhaW4ifX0:spar --seeds 30 --base-seed 608079877`</details>
- `class:falconer + support:crescendo + support:unstable_flesh + support:cascade`: measured 9271.6 damage per second, its parts predict 1.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmYWxjb25lciIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJzdW1tb25fYm9uZV9nb2xlbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInByZXNzdXJlX3NlYWwiLCJzZXJlbmVfcG93ZXIiLCJ1bnN0YWJsZV9mbGVzaCIsImRlZXBfcmVzZXJ2ZXMiXSwibGltYiI6MH0seyJpZCI6InNvbGFyX29yYiIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInF1aWV0X2hhbmQiXX0seyJpZCI6ImNpbmRlcl9zd2FybSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInBhbGxpZF90b3VjaCIsInNlcHRpY19iYXJnYWluIiwiYmxvb2RfcHJpY2UiLCJjYXN0X29uX2hpZ2hfcm9sbCJdfSx7ImlkIjoiYWVnaXNfd2FyZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNhc2NhZGUiLCJjcmVzY2VuZG8iLCJub19tYW5zX2xhbmQiLCJsaW1icmVhdmVyIl0sImxpbWIiOjB9XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTUzNjA2OTA2MCwidW5pcXVlcyI6eyJoZWxtZXQiOiJncmF2ZWJsb29tIn19:spar --seeds 30 --base-seed 608079877`</details>
- `class:firebrand + support:parting_judgement + support:heavy_caliber + unique:squallstep`: measured 998.1 damage per second, its parts predict 1.7. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmaXJlYnJhbmQiLCJsdmwiOjEwLCJza2lsbHMiOlt7ImlkIjoibWFudHJhX3N0cmlrZSIsInJhcml0eSI6InJhcmUiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJjYXN0X29uX2tpbGwiLCJjYXJyaWVyX3N0cmFpbiIsIm9wcG9ydHVuaXN0Il0sImxpbWIiOjF9LHsiaWQiOiJ0cnVtcGV0X3BlYWwiLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsiZnJlZXplX2NoYW5jZSJdLCJsaW1iIjowfSx7ImlkIjoiY2luZGVyX3N3YXJtIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsicGFsbGlkX3RvdWNoIiwic2VwdGljX2JhcmdhaW4iLCJwYXJ0aW5nX2p1ZGdlbWVudCIsImhlYXZ5X2NhbGliZXIiXX0seyJpZCI6ImFlZ2lzX3dhcmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJjYXNjYWRlIiwiY3Jlc2NlbmRvIiwibm9fbWFuc19sYW5kIiwibGltYnJlYXZlciJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjE1ODczNjc4MjEsInVuaXF1ZXMiOnsiZ2xvdmVzIjoicm90ZV9oYW5kIiwibGVncyI6InNxdWFsbHN0ZXAifX0:spar --seeds 30 --base-seed 608079877`</details>
- `class:sentinel + primary:oblation_of_mana + unique:cindervigil + support:crescendo`: measured 937.5 damage per second, its parts predict 5.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzZW50aW5lbCIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJvYmxhdGlvbl9vZl9tYW5hIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsidGltZV9mdXNlIiwibWVhc3VyZWRfYmxhZGUiXX0seyJpZCI6ImNvbWJ1c3Rpb25fc3RyaWtlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiYWZ0ZXJzaG9ja3MiXX0seyJpZCI6InN0b3JtY3Jvd24iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJjYXN0X29uX2tpbGwiLCJ1cHJvb3RlciJdfSx7ImlkIjoiYWVnaXNfd2FyZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNhc2NhZGUiLCJjcmVzY2VuZG8iLCJub19tYW5zX2xhbmQiLCJsaW1icmVhdmVyIl0sImxpbWIiOjB9XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjE3OTYyODgyMDYsInVuaXF1ZXMiOnsiY2hlc3QiOiJob2xsb3dfc292ZXJlaWduIiwiaGVsbWV0IjoiY2luZGVydmlnaWwifX0:spar --seeds 30 --base-seed 608079877`</details>
- `class:brawler + unique:cinderstep + support:crescendo + support:cascade`: measured 923.3 damage per second, its parts predict 2.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJicmF3bGVyIiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6InRlbXBvcmFsX3BhZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInVwcm9vdGVyIiwiY3JlZXBpbmdfZnVtZXMiLCJtb25vbGl0aCJdfSx7ImlkIjoiY2luZGVyX3N3YXJtIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsicGFsbGlkX3RvdWNoIiwic2VwdGljX2JhcmdhaW4iLCJibG9vZF9wcmljZSIsImNhc3Rfb25faGlnaF9yb2xsIl19LHsiaWQiOiJhZWdpc193YXJkIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiY2FzY2FkZSIsImNyZXNjZW5kbyIsIm5vX21hbnNfbGFuZCIsImxpbWJyZWF2ZXIiXSwibGltYiI6MH0seyJpZCI6ImRldG9uYXRlX21pbmVzIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiZG9taW5pb25fdGl0aGUiLCJibG9vZF9wcmljZSIsInNlcmVuZV9wb3dlciJdfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJub25lIiwiZ2VhciI6InJhcmUiLCJncyI6MTMzMTA1NDczNywidW5pcXVlcyI6eyJib290cyI6ImNpbmRlcnN0ZXAiLCJyaW5nMSI6ImNvbW1vbl9wdWxzZSJ9fQ:spar --seeds 30 --base-seed 608079877`</details>
- `class:warrior + unique:cinderstep + support:vital_bond + support:crescendo`: measured 761.6 damage per second, its parts predict 2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ3YXJyaW9yIiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6InJldml2ZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbIndhcmRpbmdfZmxlc2giLCJtZWFzdXJlZF9ibG93cyIsInZpdGFsX2JvbmQiXX0seyJpZCI6ImNpbmRlcl9zd2FybSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInBhbGxpZF90b3VjaCIsInNlcHRpY19iYXJnYWluIiwiYmxvb2RfcHJpY2UiLCJjYXN0X29uX2hpZ2hfcm9sbCJdfSx7ImlkIjoiYWVnaXNfd2FyZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNhc2NhZGUiLCJjcmVzY2VuZG8iLCJub19tYW5zX2xhbmQiLCJsaW1icmVhdmVyIl0sImxpbWIiOjB9LHsiaWQiOiJkZXRvbmF0ZV9taW5lcyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImRvbWluaW9uX3RpdGhlIiwiYmxvb2RfcHJpY2UiLCJzZXJlbmVfcG93ZXIiXX1dLCJvZmYiOiJjcml0IiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMzEwNTQ3MzcsInVuaXF1ZXMiOnsiYm9vdHMiOiJjaW5kZXJzdGVwIiwicmluZzEiOiJjb21tb25fcHVsc2UifX0:spar --seeds 30 --base-seed 608079877`</details>

### Flagged for your decision

The numbers an author would reach for did not move these enough. They are not proposals: each needs a call on whether the mechanic is right, and none has been touched.

- class `chronomancer`: The numbers an author would reach for barely move this: skills.stasis_lock.baseDamage ×2.5 closes 12%; classes.chronomancer.attributes ×2.5 closes 3%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `beguiler`: The numbers an author would reach for barely move this: skills.beguile.baseDamage ×2.5 closes 15%; classes.beguiler.attributes ×2.5 closes 16%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- skill `hurricane`: The numbers an author would reach for barely move this: skills.hurricane.baseDamage ×2.5 closes 13%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- support `orbital_sweep`: The numbers an author would reach for barely move this: supports.orbital_sweep.mods[stat=damage].value ×2.5 closes 3%; supports.orbital_sweep.mods ×0.4 closes 2%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- support `septic_bargain`: The numbers an author would reach for barely move this: supports.septic_bargain.mods ×2.5 closes 11%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `vs_hardcc`: The numbers an author would reach for barely move this: affixes.vs_hardcc.tiers.*.ranges ×2.5 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `gloam_shroud`: The numbers an author would reach for barely move this: affixes.gloam_shroud.tiers.*.ranges ×1.7 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `insight_pct`: The numbers an author would reach for barely move this: affixes.insight_pct.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `hybrid_armor_poise`: The numbers an author would reach for barely move this: affixes.hybrid_armor_poise.tiers.*.ranges ×0.4 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- monster_threat `breach_arcling`: The numbers an author would reach for barely move this: monsterDamage.breach_arcling.all ×2.5 closes 9%. The cause may not be numeric, so this needs your decision rather than a tuning pass.

## Outliers

421 rows sit far from their cohort (log-scale median and MAD, z ≥ 3 and a ratio past 1.8× or 0.55×), 33 of them new tonight. Warned rows and zero rows never enter a cohort.

| | kind | subject | metric | value | cohort median | ratio | z | cohort |
|---|---|---|---|---:|---:|---:|---:|---|
|  | support | `fire_walker` | output_multiplier | 15.2 | 1 | 14.72× | 38.3 | supports · effective hosts |
|  | support | `orbital_sweep` | output_multiplier | 0.3 | 1 | 0.26× | -19 | supports · effective hosts |
|  | support | `sundering_flight` | output_multiplier | 3 | 1 | 2.9× | 15.2 | supports · effective hosts |
|  | support | `scorched_wake` | output_multiplier | 2.4 | 1 | 2.33× | 12 | supports · effective hosts |
|  | support | `polyphony` | output_multiplier | 2.4 | 1 | 2.33× | 12 | supports · effective hosts |
|  | monster_threat | `altar_taper` | dps_in | 0 | 17.4 | 0× | -12 | L25 · magician · body |
|  | monster_threat | `banshee` | dps_in | 0 | 17.4 | 0× | -11.1 | L25 · magician · body |
|  | support | `austerity` | output_multiplier | 0.5 | 1 | 0.47× | -10.9 | supports · effective hosts |
|  | support | `septic_bargain` | output_multiplier | 0.5 | 1 | 0.48× | -10.6 | supports · effective hosts |
|  | class | `chronomancer` | kill_rate | 0 | 0.5 | 0.02× | -10.4 | L40 · kitted · pressure · kill_rate |
|  | support | `crescendo` | output_multiplier | 2.1 | 1 | 2.08× | 10.4 | supports · effective hosts |
|  | support | `resounding_echo` | output_multiplier | 2.1 | 1 | 2.06× | 10.3 | supports · effective hosts |
|  | monster_threat | `seatless_usher` | dps_in | 0.1 | 17.4 | 0× | -10.1 | L25 · magician · body |
|  | monster_threat | `hadal_lantern` | dps_in | 0.1 | 15.3 | 0× | -10 | L12 · magician · body |
| 🆕 | interaction | `class:firebrand + support:parting_judgement + support:heavy_caliber + unique:squallstep` | dps_out | 1553.5 | 1.7 | 905.67× | 10 | L10 main effects |
|  | class | `chronomancer` | kill_rate | 0 | 0.5 | 0.02× | -9.9 | L20 · kitted · pressure · kill_rate |
| 🆕 | interaction | `class:resonator + primary:grit_stance + support:crescendo + support:scattered_cascade` | dps_out | 1.9e+7 | 2260.3 | 8530.76× | 9.9 | L40 main effects |
|  | class | `chronomancer` | kill_rate | 0 | 0.5 | 0.04× | -9.7 | L5 · geared · pressure · kill_rate |
| 🆕 | interaction | `class:resonator + primary:grit_stance + support:scattered_cascade + support:seismic_march` | dps_out | 4.4e+7 | 6309.8 | 7043.39× | 9.7 | L40 main effects |
|  | support | `volley` | output_multiplier | 2 | 1 | 1.96× | 9.6 | supports · effective hosts |
| 🆕 | interaction | `class:resonator + primary:grit_stance + support:accelerando + support:scattered_cascade` | dps_out | 3808991 | 602.2 | 6325.32× | 9.6 | L40 main effects |
| 🆕 | interaction | `class:berserker + support:thoughtburn + primary:orbital_blades + support:scattered_cascade` | dps_out | 5.4e+7 | 11528.2 | 4719.71× | 9.2 | L40 main effects |
|  | monster_threat | `formic_gluewright` | dps_in | 0.1 | 17.4 | 0.01× | -9.2 | L25 · magician · body |
| 🆕 | interaction | `class:falconer + support:crescendo + support:unstable_flesh + support:cascade` | dps_out | 6146.9 | 1.6 | 3763.22× | 9 | L40 main effects |
|  | support | `mana_feeder` | output_multiplier | 1.9 | 1 | 1.87× | 8.9 | supports · effective hosts |

<details><summary>Re-measure any of these</summary>

- fire_walker: `npm run sim -- run --refs socketed:dash_strike:fire_walker:20 --seeds 10`
- orbital_sweep: `npm run sim -- run --refs socketed:arcswarm:orbital_sweep:20 --seeds 10`
- sundering_flight: `npm run sim -- run --refs socketed:ball_lightning:sundering_flight:20 --seeds 10`
- scorched_wake: `npm run sim -- run --refs socketed:blinding_ichor:scorched_wake:20 --seeds 10`
- polyphony: `npm run sim -- run --refs socketed:shamans_call:polyphony:20 --seeds 10`
- altar_taper: `npm run sim -- run --refs threat:starter_magician_l25:altar_taper:25 --seeds 10`
- banshee: `npm run sim -- run --refs threat:starter_magician_l25:banshee:25 --seeds 10`
- austerity: `npm run sim -- run --refs socketed:downburst:austerity:20 --seeds 10`
- septic_bargain: `npm run sim -- run --refs socketed:flame_wave:septic_bargain:20 --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:40:kitted --seeds 10`
- crescendo: `npm run sim -- run --refs socketed:bile_spray:crescendo:20 --seeds 10`
- resounding_echo: `npm run sim -- run --refs socketed:backdraft:resounding_echo:20 --seeds 10`
- seatless_usher: `npm run sim -- run --refs threat:starter_magician_l25:seatless_usher:25 --seeds 10`
- hadal_lantern: `npm run sim -- run --refs threat:starter_magician_l12:hadal_lantern:12 --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:20:kitted --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:5:geared --seeds 10`
- volley: `npm run sim -- run --refs socketed:maelstrom_orb:volley:20 --seeds 10`
- formic_gluewright: `npm run sim -- run --refs threat:starter_magician_l25:formic_gluewright:25 --seeds 10`
- mana_feeder: `npm run sim -- run --refs socketed:phantasm_bolt:mana_feeder:20 --seeds 10`

</details>

## Build search

106,024 candidates tonight (24,438 refused by the real gates), 2,696,451 over 33 night(s). The archive holds 1439 elite rows; 1424 were re-measured on this commit. Tried so far in a legal build: 39 of 39 classes, 576 of 576 primarys, 604 of 604 skills, 456 of 456 supports, 45 of 45 uniques.

| band | objective | build (top factors) | value | × band median | repro |
|---|---|---|---:|---:|---|
| L5 | offense | `class:magician` `off:crit` `def:evasion` `gear:rare` `skill:squall_rune` | 121607.8 | 3547.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6InNxdWFsbF9ydW5lIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoyfSx7ImlkIjoic3Rvcm1iaW5kIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsidGVtcGVzdF9yYW5nZSIsInNpZWdlYnJlYWtlciJdfSx7ImlkIjoiZW1iZXJiaW5kIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiZnJhZ21lbnRhdGlvbiIsImFjY2VsZXJhbmRvIiwiYmxvb2RfdG9sbCJdfSx7ImlkIjoiaWNlX3NoYXJkcyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImZvcmtpbmciLCJtb3VudGluZ19mcmVuenkiLCJwYXJ0aW5nX2p1ZGdlbWVudCIsInN1bmRlcmluZ19mbGlnaHQiXX1dLCJvZmYiOiJjcml0IiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjQ2NTc5OTYwNywidW5pcXVlcyI6eyJnbG92ZXMiOiJ0aXRhbnNfZ3Jhc3AiLCJyaW5nMSI6ImVtYmVyYnJhbmQifX0 --seeds 8 --base-seed 2285120263`</details> |
| L5 | offense | `class:runeweaver` `off:speed` `def:life` `gear:rare` `skill:orb_of_storms` | 75001.3 | 2187.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJydW5ld2VhdmVyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoib3JiX29mX3N0b3JtcyIsInJhcml0eSI6Im1hZ2ljIiwib3ZlciI6MSwic3VwcG9ydHMiOlsiZmxlZXRmb290Il19LHsiaWQiOiJzdG9ybWJpbmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJ0ZW1wZXN0X3JhbmdlIl19LHsiaWQiOiJlbWJlcmJpbmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJmbGVldGluZ19kZXZvdGlvbiIsImJvbmRicmVha2VyIiwiYWNjZWxlcmFuZG8iLCJibG9vZF90b2xsIl19LHsiaWQiOiJpY2Vfc2hhcmRzIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsic2hhdHRlcmdsYXNzIiwibW91bnRpbmdfZnJlbnp5IiwicGFydGluZ19qdWRnZW1lbnQiLCJzdW5kZXJpbmdfZmxpZ2h0Il19XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJsaWZlIiwiZ2VhciI6InJhcmUiLCJncyI6NzQwOTE4MjQ1LCJ1bmlxdWVzIjp7ImFtdWxldCI6InN0b3JtY2FsbCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ --seeds 8 --base-seed 1631809212`</details> |
| L5 | clear | `class:chronomancer` `off:crit` `def:armor` `gear:rare` `skill:judgement` | 6 | 14.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJjaHJvbm9tYW5jZXIiLCJsdmwiOjUsInNraWxscyI6W3siaWQiOiJqdWRnZW1lbnQiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImxpbWJyZWF2ZXIiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwib3ZlciI6Miwic3VwcG9ydHMiOlsiY2hhbWJlcmVkX2Nhc3RpbmciLCJjYXNjYWRlIl0sImxpbWIiOjB9XSwib2ZmIjoiY3JpdCIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTgwODkzMjgxLCJ1bmlxdWVzIjp7ImhlbG1ldCI6ImdyYXZlYmxvb20iLCJyaW5nMSI6ImVtYmVyYnJhbmQifX0 --seeds 8 --base-seed 2380085637`</details> |
| L5 | clear | `class:runeweaver` `off:speed` `def:none` `gear:rare` `skill:frozen_orb` | 6 | 14.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJydW5ld2VhdmVyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoiZnJvemVuX29yYiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZGVlcF9yZXNlcnZlcyIsInN1ZmZ1c2lvbiJdfSx7ImlkIjoibG9uZ19jb2xkIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsic2llZ2VicmVha2VyIiwiZG9taW5pb25fdGl0aGUiLCJ3aWRlbmluZyIsIm1hbmFfZmVlZGVyIl0sImxpbWIiOjB9LHsiaWQiOiJjaXJydXNfdmVpbCIsInJhcml0eSI6ImxlZ2VuZGFyeSJ9XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJub25lIiwiZ2VhciI6InJhcmUiLCJncyI6ODgwNjQ0NDE3LCJ1bmlxdWVzIjp7ImFtdWxldCI6InN0b3JtY2FsbCJ9fQ --seeds 8 --base-seed 1631809212`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:gather_the_dead` | 91456.9 | 2259.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJnYXRoZXJfdGhlX2RlYWQiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiY29ycHNlX3dhZ29uIiwiaGl2ZWJvcm4iXX0seyJpZCI6InN1bW1vbl9zY2FyZWNyb3ciLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ0aXRhbmljIiwiYWxhY3JpdHkiLCJzbGlwc3RyZWFtIl19LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJkZXNwZXJhdGlvbiJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTgyOTU0NzkyNiwidW5pcXVlcyI6eyJjaGVzdCI6InRoZV91bm1vdmVkIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 560199046`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:purity_of_fire` | 90795.5 | 2243× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJwdXJpdHlfb2ZfZmlyZSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJ3YXJkaW5nX2ZsZXNoIl19LHsiaWQiOiJzdW1tb25fc2NhcmVjcm93IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsidGl0YW5pYyIsImFsYWNyaXR5Iiwic2xpcHN0cmVhbSJdfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZGVzcGVyYXRpb24iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjE4Mjk1NDc5MjYsInVuaXF1ZXMiOnsiY2hlc3QiOiJ0aGVfdW5tb3ZlZCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ --seeds 8 --base-seed 560199046`</details> |
| L10 | clear | `class:necromancer` `off:crit` `def:evasion` `gear:rare` `skill:trumpet_peal` | 6 | 21.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJuZWNyb21hbmNlciIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJ0cnVtcGV0X3BlYWwiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiYnVyaWVkX2NoYXJnZSIsImJsb29kX3RvbGwiLCJ1bnN0YWJsZV9jb21wcmVzc2lvbiJdLCJsaW1iIjowfSx7ImlkIjoic2hhdHRlcmNob3JkIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJyZXNvdW5kaW5nX2VjaG8iLCJjYXNjYWRlIl0sImxpbWIiOjF9XSwib2ZmIjoiY3JpdCIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjo5MzA4ODY5ODB9 --seeds 8 --base-seed 2220694987`</details> |
| L10 | clear | `class:skald` `off:damage` `def:evasion` `gear:rare` `skill:bone_cage` | 6 | 21.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJza2FsZCIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJib25lX2NhZ2UiLCJyYXJpdHkiOiJyYXJlIn0seyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbIm1lYXN1cmVkX2JsYWRlIl19LHsiaWQiOiJob25leWRld19sdXJlIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ1cHJvb3RlciIsIndyYWl0aF9wYXNzYWdlIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjE0ODI3NDM1MjV9 --seeds 8 --base-seed 1509167693`</details> |
| L20 | offense | `class:sentinel` `off:damage` `def:evasion` `gear:rare` `skill:haymaker` | 756979.9 | 13683.7× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJzZW50aW5lbCIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJoYXltYWtlciIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImVmZmljaWVuY3kiLCJzdG9yZWRfdmVyZGljdCIsInZhbXBpcmljIl0sImxpbWIiOjF9LHsiaWQiOiJ2ZW5vbV9ib2x0IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Mn0seyJpZCI6InN1bW1vbl9ib25lX2dvbGVtIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbInN0ZWFkeV9uZXJ2ZSIsIm1hcnJvd2JvdW5kX3ZpZ29yIiwidmlvbGVudF9hcnJpdmFsIl0sImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJvdmVyY2hhcmdlIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjE3OTYyODgyMDYsInVuaXF1ZXMiOnsiYW11bGV0IjoibW91cm5pbmdfYmVsbCIsImhlbG1ldCI6ImNpbmRlcnZpZ2lsIn19 --seeds 8 --base-seed 2170692458`</details> |
| L20 | offense | `class:flagellant` `off:crit` `def:none` `gear:rare` `skill:storm_call` | 549313.8 | 9929.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmbGFnZWxsYW50IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6InN0b3JtX2NhbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ0aW1lX2Z1c2UiLCJ1bWJyYWxfcG93ZXIiLCJzdGF0aWNfYnVpbGR1cCIsInNhbmN0YWxfY2F1dGVyeSJdLCJsaW1iIjowfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIl0sImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJjcmVzY2VuZG8iXX1dLCJvZmYiOiJjcml0IiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjExNzkwNTYwMjMsInVuaXF1ZXMiOnsiYmVsdCI6ImJsb29kbGV0dGVyc19naXJkbGUiLCJib290cyI6InJpbWV3YWtlIn19 --seeds 8 --base-seed 1495794340`</details> |
| L20 | clear | `class:flagellant` `off:speed` `def:evasion` `gear:rare` `skill:living_bomb` | 6 | 25.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmbGFnZWxsYW50IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImxpdmluZ19ib21iIiwicmFyaXR5IjoibGVnZW5kYXJ5In0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwib3ZlciI6MSwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjU2OTM1OTM2MywidW5pcXVlcyI6eyJhbXVsZXQiOiJjaW5kZXJfY29uZHVjdG9yIiwicmluZzEiOiJzaGFyZWRfY3VwIn19 --seeds 8 --base-seed 1495794340`</details> |
| L20 | clear | `class:juggernaut` `off:speed` `def:none` `gear:rare` `skill:doom_bell` | 6 | 25.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNoYXR0ZXJnbGFzcyJdfSx7ImlkIjoiYmVja29uX3BhbGV3aXNwcyIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJtb3VudGluZ19mcmVuenkiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfSx7ImlkIjoiY29uc2VjcmF0aW9uIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsibWFkZGVuaW5nX21pYXNtYSIsImF1c3Rlcml0eSJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMDc0MjAxNzl9 --seeds 8 --base-seed 2646977675`</details> |
| L40 | offense | `class:warrior` `off:crit` `def:ward` `gear:rare` `skill:quiet_step` | 976848 | 9546.5× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJ3YXJyaW9yIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6InF1aWV0X3N0ZXAiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJsaW1iIjoxfSx7ImlkIjoibGl2aW5nX2JhcnJhZ2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJlbGVtZW50YWxfY29uZHVjdGlvbiJdfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIl0sImxpbWIiOjF9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJkZXNwZXJhdGlvbiJdfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTExODUxMTI2N30 --seeds 8 --base-seed 2335392996`</details> |
| L40 | offense | `class:apothecary` `off:damage` `def:none` `gear:rare` `skill:blood_mortgage` | 963323.8 | 9414.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJhcG90aGVjYXJ5IiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImJsb29kX21vcnRnYWdlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsicXVpZXRfaGFuZCIsIndhcmRpbmdfZmxlc2giLCJzdG9yZWRfdmVyZGljdCIsImZyYWdtZW50YXRpb24iXSwibGltYiI6MX0seyJpZCI6InNoYW1ibGVyX2hvcmRlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsicGx1c19taW5pb24iLCJyYXZlbm91c19wYWN0IiwiY2FzY2FkaW5nX2NhbGwiLCJlcGhlbWVyYWwiXSwibGltYiI6MX0seyJpZCI6InZvbGNhbm8iLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsiZXh0ZXJtaW5hdG9yIl19LHsiaWQiOiJib2x0X3JlcGVhdGVyIiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImZsYW1lZm9yZ2VkIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjQ3MTQ3MzQ3MywidW5pcXVlcyI6eyJoZWxtZXQiOiJncmF2ZWJsb29tIiwicmluZzEiOiJjb21tb25fcHVsc2UifX0 --seeds 8 --base-seed 2494865275`</details> |
| L40 | clear | `class:juggernaut` `off:damage` `def:none` `gear:rare` `skill:detonate_mines` | 6 | 22.7× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImRldG9uYXRlX21pbmVzIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiZG9taW5pb25fdGl0aGUiLCJzdG9yZWRfdmVyZGljdCIsInNlcmVuZV9wb3dlciIsImd1YXJkZWRfY2FzdGluZyJdfSx7ImlkIjoic2hhdHRlcmNob3JkIiwicmFyaXR5IjoibGVnZW5kYXJ5In0seyJpZCI6InJpZ2h0ZW91c19maXJlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsicmVtbmFudF9jb25kdWl0Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjE3NzQzMTA1MjIsInVuaXF1ZXMiOnsiYm9vdHMiOiJyaW1ld2FrZSIsImhlbG1ldCI6ImNpbmRlcnZpZ2lsIn19 --seeds 8 --base-seed 1175712859`</details> |
| L40 | clear | `class:flagellant` `off:crit` `def:ward` `gear:rare` `skill:caul_lash` | 6 | 22.7× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmbGFnZWxsYW50IiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImNhdWxfbGFzaCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInJhcmVmeSIsImJ1cmllZF9jaGFyZ2UiLCJicmlzdGxpbmdfcmlwb3N0ZSIsImZsZWV0Zm9vdCJdfSx7ImlkIjoicmFpbl9vZl9rbml2ZXMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ0YXV0X3dpcmUiLCJidXJpZWRfY2hhcmdlIiwib3Bwb3J0dW5pc3QiLCJzcGVsbF9jYXNjYWRlIl0sImxpbWIiOjF9LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkifV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTkxNDA3MTM4OSwidW5pcXVlcyI6eyJyaW5nMSI6Im1pc2Vyc19sb29wIn19 --seeds 8 --base-seed 647814999`</details> |

Playstyles at L5, best build found per style against the band's median style (50 styles): strongest `area · lightning` 120945.1 (2.38×), `target · lightning` 119827.1 (2.36×), `area · physical` 116181.4 (2.29×), `area · fire` 114368.5 (2.25×); weakest `target · chaos` 16737.6 (0.33×), `melee · lightning` 20522.5 (0.4×), `construct · cold` 24088.3 (0.47×), `melee · cold` 25501.2 (0.5×).

Playstyles at L10, best build found per style against the band's median style (50 styles): strongest `mark · physical` 200388.2 (1.9×), `area · fire` 184203 (1.74×), `mark · lightning` 171206 (1.62×), `projectile · fire` 169296.3 (1.6×); weakest `target · chaos` 48480.4 (0.46×), `melee · chaos` 52176.8 (0.49×), `mark · chaos` 52660.8 (0.5×), `detonate · lightning` 69216.7 (0.66×).

Playstyles at L20, best build found per style against the band's median style (50 styles): strongest `melee · lightning` 994725.6 (1.75×), `projectile · fire` 937671.1 (1.65×), `projectile · lightning` 935798.9 (1.64×), `area · fire` 883281.8 (1.55×); weakest `detonate · lightning` 255369.1 (0.45×), `melee · chaos` 299345.3 (0.53×), `mark · lightning` 306828.1 (0.54×), `construct · physical` 331364.9 (0.58×).

Playstyles at L40, best build found per style against the band's median style (50 styles): strongest `target · chaos` 995957.3 (1.08×), `self · lightning` 993833.3 (1.08×), `area · lightning` 993094 (1.07×), `detonate · fire` 992454 (1.07×); weakest `court · lightning` 633524.8 (0.69×), `mark · fire` 667700.3 (0.72×), `mark · chaos` 686101.2 (0.74×), `target · lightning` 688189.9 (0.74×).

Main effects at L5 over 10300 rows: strongest `limb:summon_bone_golem#0` 46.61×, `skill:grasping_chasm` 28.2×, `limb:raise_dead#0` 17.56×, `limb:summon_bone_golem#1` 14.52×, `skill:ice_shards` 13.75×; weakest `limb:shadow_step#1` 0.05×, `limb:shadow_step#0` 0.11×, `skill:raise_dead` 0.13×, `limb:warp#0` 0.13×, `primary:web_shot` 0.14×.

Main effects at L10 over 16004 rows: strongest `skill:grasping_chasm` 40.99×, `limb:summon_bone_golem#0` 26.83×, `limb:summon_bone_golem#1` 19.5×, `skill:ice_shards` 17.3×, `limb:whirling_reap#0` 14.84×; weakest `limb:aegis_ward#0` 0.04×, `limb:shadow_step#0` 0.05×, `skill:whirling_reap` 0.07×, `skill:quiet_step` 0.09×, `limb:aegis_ward#1` 0.1×.

Main effects at L20 over 21240 rows: strongest `limb:summon_bone_golem#1` 62.81×, `limb:summon_bone_golem#0` 59.77×, `limb:stone_rampart#1` 34.46×, `primary:aegis_ward` 24.34×, `skill:devouring_swarm` 15.92×; weakest `limb:aegis_ward#0` 0.03×, `limb:aegis_ward#1` 0.05×, `limb:raise_gnatveil#1` 0.09×, `limb:war_chant#1` 0.1×, `skill:haymaker` 0.11×.

Main effects at L40 over 21614 rows: strongest `limb:shambler_horde#1` 134×, `limb:summon_bone_golem#1` 71.21×, `primary:infernal_bombardment` 67.93×, `limb:summon_bone_golem#0` 63.1×, `skill:ice_shards` 46.04×; weakest `primary:summon_bone_golem` 0.02×, `limb:aegis_ward#0` 0.03×, `limb:war_chant#0` 0.05×, `limb:war_chant#1` 0.06×, `skill:perfect_strike` 0.07×.

**Other combinations far off the sum of their parts**, confirmed on fresh dice (15 tried):

- `class:firebrand + unique:winter_after_you + support:giantsbane + support:siegebreaker`: measured 10.9, its parts predict 106.8. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmaXJlYnJhbmQiLCJsdmwiOjEwLCJza2lsbHMiOlt7ImlkIjoibWFyayIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJkZXNwZXJhdGVfbWVhc3VyZXMiLCJzbG93X21hdGNoIiwicXVpZXRfaGFuZCJdfSx7ImlkIjoiYmF0dGxlX3N0YW5kYXJkIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImZsZWV0Zm9vdCIsInNpZWdlYnJlYWtlciIsImxvYWRfYmVhcmluZ19mbGF3Il0sImxpbWIiOjF9LHsiaWQiOiJpbXBlcmlvdXNfYmFycmFnZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3ByaWNlIiwidGV0aGVyZWRfb3JiaXQiLCJzdGlsbHdhdGVyX2Rpc2NpcGxpbmUiLCJnaWFudHNiYW5lIl19XSwib2ZmIjoiY3JpdCIsImRlZiI6IndhcmQiLCJnZWFyIjoicmFyZSIsImdzIjoxODQ4OTQ0ODIwLCJ1bmlxdWVzIjp7ImJlbHQiOiJ3aW50ZXJfYWZ0ZXJfeW91In19:spar --seeds 30 --base-seed 608079877`</details>
- `class:berserker + support:thoughtburn + primary:orbital_blades + support:ringing_report`: measured 0.8, its parts predict 2324.9. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoib3JiaXRhbF9ibGFkZXMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJyaW5naW5nX3JlcG9ydCIsImNhc3Rfb25fb3ZlcmNoYXJnZSJdfSx7ImlkIjoiZmxhbWVfYmxhc3QiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImdpYW50c2JhbmUiLCJ0aG91Z2h0YnVybiJdfSx7ImlkIjoicmVwdWxzb3JfYmVhY29uIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJwb2x5cGhvbnkiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6ODY5Nzg4NTE3LCJ1bmlxdWVzIjp7ImNoZXN0IjoiYWVnaXNfb2ZfdGhlX2Ryb3duZWQiLCJnbG92ZXMiOiJyb3RlX2hhbmQifX0:spar --seeds 30 --base-seed 608079877`</details>

## Tuning reads

Standing tables to tune from. Advisory.

**What +10 of each attribute is worth**, median across the roster at L20 geared (share of output on the sparring lane, share of time survived on the survival clock):

| attribute | output | time survived | classes where it did nothing |
|---|---:|---:|---:|
| strength | +17% | +4% | 0 of 39 |
| finesse | +3% | 0% | 1 of 39 |
| wisdom | +3% | 0% | 0 of 39 |
| intelligence | +2% | 0% | 0 of 39 |
| willpower | +2% | +1% | 0 of 39 |
| prowess | 0% | 0% | 1 of 39 |
| fortitude | 0% | +2% | 0 of 39 |
| dexterity | 0% | +3% | 0 of 39 |
| charisma | 0% | +2% | 0 of 39 |
| vitality | 0% | +20% | 0 of 39 |

**Support power**, median output change across the hosts each gem works on. Strongest: `fire_walker` +1416%, `sundering_flight` +199%, `scorched_wake` +140%, `polyphony` +140%, `crescendo` +114%, `resounding_echo` +112%, `volley` +102%, `mana_feeder` +93%. Weakest: `orbital_sweep` -73%, `austerity` -52%, `septic_bargain` -51%, `pyre_legion` -37%, `rattling_salvo` -35%, `spirit_totem` -29%, `wraith_passage` -25%, `sweeping_blow` -20%.

**Against the target** of +10% to +15%: the median gem changes output by +8%. 21 in the band, 86 above it, 123 below it, 96 leave damage alone.

15 of these gems read off their own rig, because they need something a plain rig does not do: in the middle of a crowd (`alternating_strikes`, `unstable_flight`, `sidewinder`, `gyre`, `tethered_orbit`, `vortex`, `trueflight`, `crosswind`, `wild_abandon`); with a charge a second fed into its bank (`embargo`, `ravening`); with a guard raised (`guarded_casting`); against a plain dummy instead of a resistant one (`refraction`, `flameforged`, `rarefy`).

**Affix families** (382 measured on one magic piece against the same wardrobe without it, 12 never worn on the doll). Most output: `apply_poison` 2× on magician, `apply_poison` 1.84× on warrior, `max_lightning` 1.71× on magician, `apply_bleed` 1.67× on magician, `quenched_edge` 1.64× on magician, `apply_bleed` 1.59× on warrior, `max_fire` 1.57× on magician, `added_cold` 1.57× on magician. Most time survived: `flat_hit_dr` 4.27× on magician, `life_on_hit` 4.05× on magician, `es_on_hit` 3.53× on magician, `flat_hit_dr` 3.13× on warrior, `proc_shatterplate` 2.97× on warrior, `es_on_hit` 2.89× on warrior.

**What buffs, hexes, heals and wards add** (194 skills whose own numbers are not damage, at L20, against the same hero without them). Most output beside a plain strike: `infernal_bombardment` 14.03×, `summon_plaguefather` 6.4×, `summon_fire_golem` 4.83×, `summon_flame_sprite` 4.77×, `flame_totem` 4.77×, `shambler_horde` 4.24×, `bind_familiar` 4.22×, `reaper_swarm` 3.88×. Most time survived on the clock: `shambler_horde` 11.85×, `vampiric_presence` 11.85×, `summon_blade_wraith` 11.85×, `repulsor_beacon` 11.85×, `call_the_rift` 11.31×, `reaper_swarm` 10.22×, `summon_wraith` 8.74×, `infernal_bombardment` 6.68×. 35 moved neither at any band: their value lies outside these rigs, or they do nothing.

**Standing config numbers that move the headline rigs** (elasticity: % change in the metric per % change in the number). `DEFENSE_CFG.evasion.weight` → dps_out -0.31, `hero_mana_per_level` → mana_floor_pct 0.24, `DEFENSE_CFG.weight.refRadius` → dps_out 0.5, `DEFENSE_CFG.evasion.weight` → mana_floor_pct -0.42, `DEFENSE_CFG.weight.refRadius` → mana_floor_pct 0.21, `hero_mana_per_level` → dps_out 0.11. 60 numbers moved nothing here.

**Provisional bands against the roster.** 22 of 96 band and tier rows have most of the roster outside the band. The measured spread is evidence for your sign-off, and no band changes on its own.

| metric | lane | tier | band | roster outside | measured p10 | median | p90 |
|---|---|---|---|---:|---:|---:|---:|
| player_deaths | parity | starter | L20 | 37 of 39 | 0.2 | 0.8 | 1 |
| player_deaths | parity | starter | L30 | 35 of 39 | 0 | 1 | 1 |
| player_deaths | parity | starter | L40 | 33 of 39 | 0 | 1 | 1 |
| player_deaths | parity | starter | L10 | 31 of 39 | 0 | 0.6 | 1 |
| ttk_wave_mean | parity | starter | L10 | 16 of 21 | 12.9 | 18.6 | 40.3 |
| ttk_wave_mean | parity | geared | L40 | 28 of 37 | 9.6 | 15.9 | 41.8 |
| ttk_wave_mean | parity | kitted | L10 | 26 of 35 | 10.9 | 23.9 | 44 |
| ttk_wave_mean | parity | kitted | L5 | 25 of 34 | 9.4 | 21.2 | 45.9 |
| ttk_wave_mean | parity | kitted | L20 | 27 of 37 | 7.7 | 27.1 | 48.7 |
| ttk_wave_mean | parity | geared | L30 | 26 of 36 | 11.2 | 17 | 34.6 |
| ttk_wave_mean | parity | starter | L40 | 10 of 14 | 9.8 | 19.2 | 29 |
| ttk_wave_mean | parity | kitted | L30 | 26 of 37 | 6.8 | 24.2 | 53.6 |

## The instrument

Class expression at the top band: 38 read on the dummy, 1 need the sparring partner, 0 read only in the pack lanes, 0 mute.
Bestiary: 19710 rows measured, 100 bodies not fielded (passive or immortal fixtures). 163 bodies never swung at a hero standing idle within reach, so their threat reads as unmeasured: 104 have no skills, 31 carry kits with no damage, 6 are rooted, 7 lie in ambush, 10 only fight once fought, and 5 have a damage kit and legs and did not swing in a duel either (`cloud_grazer`, `sand_scorpion`, `star_grazer`, `white_hart`, `wool_aphid`).
How the bodies fought: on an idle hero the median first blow lands at 0.98s. In a duel, 24% of casts are melee, a body spends 18% of the fight within its own melee reach, and it uses 2 skills. No body pressed a skill that was refused.
Skills: 2930 rows across the bands; 907 read zero alone and are not ranked (buffs, auras and mines show nothing without a partner), 30 warned.
Suites: 91 scenarios, 15 of 105 graded metrics outside their provisional band, 12 warned.
Matrix: 116,526 of 116,526 eligible pairs probed (100%), deep lane on 25670 pairs. Verdicts: effective 76057, blind 25737, inert 11206, negligible 2230, cost_only 1296.
Against the committed ledger (8481 rows): 10715 not on file, 3728 measuring healthy. The ledger only changes through `matrix check --reconcile`.

## What ran, and what did not

| lane | units planned | ok | gate breach | crashed/killed | out of time or not run | episodes | core-hours |
|---|---:|---:|---:|---:|---:|---:|---:|
| baselines | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| audits | 4 | 4 | 0 | 0 | 0 | 0 | 0 |
| expression | 1 | 1 | 0 | 0 | 0 | 1,208 | 0.2 |
| census | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| suites | 2 | 2 | 0 | 0 | 0 | 910 | 0.2 |
| progression | 39 | 39 | 0 | 0 | 0 | 12,480 | 4 |
| skills | 10 | 10 | 0 | 0 | 0 | 8,790 | 1.2 |
| skills_vs | 24 | 24 | 0 | 0 | 0 | 24,192 | 5 |
| matchups | 26 | 26 | 0 | 0 | 0 | 13,734 | 5.2 |
| bestiary | 64 | 64 | 0 | 0 | 0 | 78,840 | 15.1 |
| attributes | 39 | 39 | 0 | 0 | 0 | 4,914 | 1.9 |
| affixes | 41 | 41 | 0 | 0 | 0 | 6,224 | 9 |
| assists | 9 | 9 | 0 | 0 | 0 | 4,704 | 1.9 |
| socket_play | 1 | 1 | 0 | 0 | 0 | 900 | 0.2 |
| globals | 4 | 4 | 0 | 0 | 0 | 1,704 | 0.4 |
| matrix | 175 | 175 | 0 | 0 | 0 | 220,912 | 39.6 |
| matrix_deep | 77 | 77 | 0 | 0 | 0 | 120,641 | 18.1 |
| search | 40 | 40 | 0 | 0 | 0 | 186,482 | 32.8 |
| archive_confirm | 38 | 38 | 0 | 0 | 0 | 22,784 | 6.2 |
| proposals | 48 | 48 | 0 | 0 | 0 | 14,518 | 3.6 |

Every planned unit ran.

Not simulated at all, by design: zone generation and XP pacing, event pressure, multiplayer, and real player skill. Pilots are simple policies, so kit ceilings are floors. Bands stay provisional until you sign them off.
