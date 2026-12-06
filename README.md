# Balance farm results

Data branch: machine-written by `.github/workflows/balance-farm.yml`. Do not edit by hand.

- `latest/` the newest night: `summary.json`, `digest.md`
- `nights/<date>/` one small record per night
- `trend.jsonl` one line per night
- `state/` what the next night builds on: the search archive, measured lane costs, row snapshot

Page: https://arianna-arpg.github.io/arpg-game-world/balance/

---

# Balance farm, night of 2026-12-06

Commit [a47a608d5c](https://github.com/arianna-arpg/arpg-game-world/commit/a47a608d5ce7d456f2941d1b07d8b837eda00de3), profile `full`. 870,814 episodes, 210.5 core-hours, 374 minutes end to end. [Run](https://github.com/arianna-arpg/arpg-game-world/actions/runs/47656413415).

## 🔴 Regressions

**Baseline `smoke` moved** on 3 gated metric(s), against the baseline of 2026-10-31:
- `ttk_parity_warrior_l5` dps_in: 5.57 → 8.77 (57%, band 45%)
- `ttk_parity_warrior_l5` life_floor_pct: 64.69 → 39.77 (39%, band 30%)
- `ttk_parity_magician_l5` life_floor_pct: 25.7 → 40.7 (58%, band 30%)
- Re-measure: `npm run sim -- baseline check --suite smoke`. If the move was intended, `baseline write` belongs in the same commit as the change.
**1790 new skill × support defect(s) since last night**: `bloodlet|dielectric_lining|inert`, `forest_of_iron@fi_heart_skewer|dielectric_lining|inert`, `null_lance|dielectric_lining|inert`, `stone_spires|dielectric_lining|inert`, `bonespray|dielectric_lining|inert`, `orbital_blades|alchemical_mulch|cost_only`, `frost_nova|dielectric_lining|inert`, `orbital_blades|dielectric_lining|inert`, `brimstone_volley|dielectric_lining|inert`, `panacea_and_pestilence@pap_black_plague_alembic|dielectric_lining|inert`. Forensics: `npm run sim -- matrix explain <skill> <support>`.

**⚠️ This night is incomplete: 24 planned unit(s) did not finish.** The sections below cover what ran, and the coverage table names the rest.

## What moved since last night

117 row(s) moved past their own noise and 10%. Largest first:

| row | before | after | change |
|---|---:|---:|---:|
| `skill:spell_sponge_mantle:L5` | 11.22 | 0 | −100% |
| `skill:leyden_bell:L5` | 107.26 | 0 | −100% |
| `skill:leyden_bell:L10` | 129.74 | 0 | −100% |
| `skill:spell_sponge_mantle:L1` | 10.09 | 0 | −100% |
| `skill:spell_sponge_mantle:L10` | 13.63 | 0 | −100% |
| `skill:leyden_bell:L20` | 169.96 | 0 | −100% |
| `skill:leyden_bell:L1` | 95.15 | 0 | −100% |
| `skill:spell_sponge_mantle:L40` | 36.44 | 0 | −100% |
| `skill:spell_sponge_mantle:L20` | 17.59 | 0 | −100% |
| `skill:leyden_bell:L40` | 276.78 | 0 | −100% |
| `skillvs:vortex_palm:tide_whelk:L10` | 71.96 | 0 | −100% |
| `skillvs:leyden_bell:molting_behemoth:L10` | 69.16 | 0 | −100% |
| `skillvs:leyden_bell:zombie:L20` | 210.93 | 0 | −100% |
| `skillvs:capacitor_rebound:primeval_ironbell_leg:L20` | 87.57 | 0 | −100% |
| `skillvs:sovereign_discharge:tide_whelk:L20` | 102.73 | 0 | −100% |
| `skillvs:vortex_palm:primeval_ironbell_leg:L5` | 32.88 | 0 | −100% |
| `skillvs:leyden_bell:hunting_falcon:L5` | 92.63 | 0 | −100% |
| `skillvs:vortex_palm:primeval_ironbell_leg:L10` | 51.86 | 0 | −100% |
| `skillvs:leyden_bell:hunting_falcon:L10` | 129.6 | 0 | −100% |
| `skillvs:leyden_bell:caul_heart:L20` | 151.55 | 0 | −100% |
| `skillvs:capacitor_rebound:tide_whelk:L20` | 124.43 | 0 | −100% |
| `skillvs:sovereign_discharge:primeval_ironbell_leg:L20` | 81.18 | 0 | −100% |
| `skillvs:vortex_palm:caul_heart:L10` | 105.6 | 0 | −100% |
| `skillvs:leyden_bell:tide_whelk:L10` | 90.48 | 0 | −100% |
| `skillvs:spell_sponge_mantle:zombie:L10` | 9.69 | 0 | −100% |

## Top proposed numbers

Advisory. Nothing here has been applied, and each needs your sign-off. Each row re-measured the subject on dice the night had not seen, solved for a number through the real game, and verified it at common seeds. 14 outlier(s) did not hold up on fresh dice, or landed within 15% of their target, and were dropped.

| # | subject | change | metric: before → after | cohort target | verdict | guards |
|---:|---|---|---|---:|---|---|
| 1 | skill `shambler_horde` | `monsters.grave_shambler.explodeOnDeath`: 2.2 → 0.88 | dps_dummy: 768.4 → 307.4 | 105.1 | moved, closes 70% | none moved |
| 2 | skill `arclight_rain` | `skills.arclight_rain.baseDamage.physical.0`: 5 → 2 (+3 lines, ×0.4) | dps_dummy: 185.6 → 74.2 | 50.8 | moved, closes 83% | none moved |
| 3 | support `fire_walker` | `supports.fire_walker.mods.0.value`: 0.5 → 0.2 (+1 lines, ×0.4) | dps_dummy: 106.1 → 48.8 | 22.9 | moved, closes 69% | none moved |
| 4 | skill `mirespume` | `skills.mirespume.baseDamage.chaos.0`: 11 → 4.4 (+1 lines, ×0.4) | dps_dummy: 199.9 → 80.2 | 65.3 | moved | none moved |
| 5 | skill `umbral_crescent` | `skills.umbral_crescent.baseDamage.cold.0`: 13 → 5.2 (+3 lines, ×0.4) | dps_dummy: 350 → 140 | 125.8 | moved | none moved |
| 6 | skill `heliacal_vesper` | `skills.heliacal_vesper.baseDamage.fire.0`: 14 → 5.6 (+3 lines, ×0.4) | dps_dummy: 179.3 → 71.7 | 65.3 | moved | none moved |
| 7 | skill `earthrender` | `skills.earthrender.baseDamage.physical.0`: 12 → 4.8 (+1 lines, ×0.4) | dps_dummy: 114 → 45.6 | 44.7 | moved | none moved |
| 8 | skill `infernal_bombardment` | `monsters.bombard_demon.explodeOnDeath`: 1.6 → 0.64 | dps_dummy: 683.9 → 277.4 | 272.4 | moved | none moved |
| 9 | skill `marshlight` | `skills.marshlight.baseDamage.chaos.0`: 9 → 3.9 (+1 lines, ×0.43) | dps_dummy: 293.9 → 126.4 | 125.8 | moved | none moved |
| 10 | skill `summon_rubblekin` | `skills.rubble_nudge.baseDamage.physical.0`: 4 → 10 (+1 lines, ×2.5) | dps_dummy: 8 → 20 | 23 | moved, closes 80% | none moved |
| 11 | skill `scattergun` | `skills.scattergun.baseDamage.physical.0`: 4 → 10 (+1 lines, ×2.5) | dps_dummy: 6.3 → 15.6 | 19.2 | moved, closes 72% | none moved |
| 12 | skill `pruning_shears` | `skills.pruning_shears.baseDamage.physical.0`: 12 → 28 (+1 lines, ×2.3) | dps_dummy: 1.8 → 4.1 | 4 | moved | none moved |
| 13 | skill `meridian_sunder` | `skills.meridian_sunder.baseDamage.physical.0`: 14 → 5.6 (+5 lines, ×0.4) | dps_dummy: 341 → 177.6 | 126.5 | moved, closes 76% | none moved |
| 14 | skill `faultbreak` | `skills.faultbreak.baseDamage.physical.0`: 14 → 5.6 (+1 lines, ×0.4) | dps_dummy: 149 → 93 | 46 | moved, closes 54% | none moved |
| 15 | support `sundering_flight` | `supports.sundering_flight.fissureTrail.damageScale`: 0.4 → 0.16 | dps_dummy: 114.8 → 69.4 | 41 | moved, closes 62% | none moved |

<details><summary>Repro commands</summary>

1. `npm run sim -- whatif --knob 'monsters.grave_shambler.explodeOnDeath*0.4' --scenarios skill:shambler_horde:10 --seeds 30 --base-seed 3851211659`. Other dials on this metric (elasticity): cooldown -0.71, useTime -0.36. Same change at other bands: `skill:shambler_horde:5` 257.8→103.1, `skill:shambler_horde:20` 3055.9→1222.4, `skill:shambler_horde:40` 19394.7→7757.9
2. `npm run sim -- whatif --knob 'skills.arclight_rain.baseDamage*0.4' --scenarios skill:arclight_rain:10 --seeds 30 --base-seed 3851211659`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.2, useTime 0.17. Same change at other bands: `skill:arclight_rain:5` 153.7→61.5, `skill:arclight_rain:20` 235.5→94.2, `skill:arclight_rain:40` 350→140
3. `npm run sim -- whatif --knob 'supports.fire_walker.mods*0.4' --scenarios socketed:riftstorm:fire_walker:20 --seeds 30 --base-seed 3851211659`
4. `npm run sim -- whatif --knob 'skills.mirespume.baseDamage*0.4' --scenarios skill:mirespume:1 --seeds 30 --base-seed 3851211659`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.61, manaCost -0.03. Same change at other bands: `skill:mirespume:5` 216→87.1, `skill:mirespume:10` 247.8→99.1, `skill:mirespume:20` 295.5→118.2, `skill:mirespume:40` 406.9→162.8
5. `npm run sim -- whatif --knob 'skills.umbral_crescent.baseDamage*0.4' --scenarios skill:umbral_crescent:10 --seeds 30 --base-seed 3851211659`. Other dials on this metric (elasticity): manaCost -1.16, baseDamage 1. Same change at other bands: `skill:umbral_crescent:5` 270.1→108, `skill:umbral_crescent:20` 510.3→204.1, `skill:umbral_crescent:40` 932.1→372.9
6. `npm run sim -- whatif --knob 'skills.heliacal_vesper.baseDamage*0.4' --scenarios skill:heliacal_vesper:1 --seeds 30 --base-seed 3851211659`. Other dials on this metric (elasticity): manaCost -1.06, baseDamage 1. Same change at other bands: `skill:heliacal_vesper:5` 203.2→81.3, `skill:heliacal_vesper:10` 263.9→105.6, `skill:heliacal_vesper:20` 382.8→153.1, `skill:heliacal_vesper:40` 720.1→288.1
7. `npm run sim -- whatif --knob 'skills.earthrender.baseDamage*0.4' --scenarios skill:earthrender:5 --seeds 30 --base-seed 3851211659`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.72, useTime -0.26. Same change at other bands: `skill:earthrender:10` 127.2→50.9, `skill:earthrender:20` 147.6→59, `skill:earthrender:40` 195.1→78
8. `npm run sim -- whatif --knob 'monsters.bombard_demon.explodeOnDeath*0.4' --scenarios skill:infernal_bombardment:10 --seeds 30 --base-seed 3851211659`. Other dials on this metric (elasticity): cooldown -0.82, useTime 0.01. Same change at other bands: `skill:infernal_bombardment:5` 239.7→98.9, `skill:infernal_bombardment:20` 2614.7→1053.8, `skill:infernal_bombardment:40` 15861.1→6369.4
9. `npm run sim -- whatif --knob 'skills.marshlight.baseDamage*0.43' --scenarios skill:marshlight:10 --seeds 30 --base-seed 3851211659`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.72, manaCost -0.03. Same change at other bands: `skill:marshlight:5` 255.7→110, `skill:marshlight:20` 345.6→148.7, `skill:marshlight:40` 515.3→222.5
10. `npm run sim -- whatif --knob 'skills.rubble_nudge.baseDamage*2.5' --scenarios skill:summon_rubblekin:10 --seeds 30 --base-seed 3851211659`. Same change at other bands: `skill:summon_rubblekin:5` 4.4→10.9, `skill:summon_rubblekin:20` 13.9→34.7, `skill:summon_rubblekin:40` 36.7→91.7
11. `npm run sim -- whatif --knob 'skills.scattergun.baseDamage*2.5' --scenarios skill:scattergun:1 --seeds 30 --base-seed 3851211659`. Other dials on this metric (elasticity): baseDamage 1. Same change at other bands: `skill:scattergun:5` 6.7→16.7, `skill:scattergun:10` 7.6→18.9, `skill:scattergun:20` 8.8→22.1, `skill:scattergun:40` 11.9→29.7
12. `npm run sim -- whatif --knob 'skills.pruning_shears.baseDamage*2.3' --scenarios skill:pruning_shears:10 --seeds 30 --base-seed 3851211659`. Other dials on this metric (elasticity): cooldown -1.32, baseDamage 1. Same change at other bands: `skill:pruning_shears:5` 1.6→3.6, `skill:pruning_shears:20` 2.2→5, `skill:pruning_shears:40` 4.5→10.2
13. `npm run sim -- whatif --knob 'skills.meridian_sunder.baseDamage*0.4' --scenarios skill:meridian_sunder:10 --seeds 30 --base-seed 3851211659`. Other dials on this metric (elasticity): baseDamage 0.8, useTime -0.71. Same change at other bands: `skill:meridian_sunder:5` 278.6→145, `skill:meridian_sunder:20` 440.5→229.2, `skill:meridian_sunder:40` 776.9→404.6
14. `npm run sim -- whatif --knob 'skills.faultbreak.baseDamage*0.4' --scenarios skill:faultbreak:1 --seeds 30 --base-seed 3851211659`. Other dials on this metric (elasticity): cooldown -0.69, baseDamage 0.63, useTime -0.18. Same change at other bands: `skill:faultbreak:5` 159.4→99.5, `skill:faultbreak:10` 179.1→111.8, `skill:faultbreak:20` 208.6→130.2, `skill:faultbreak:40` 277.5→173.2
15. `npm run sim -- whatif --knob 'supports.sundering_flight.fissureTrail.damageScale*0.4' --scenarios socketed:ice_spear:sundering_flight:20 --seeds 30 --base-seed 3851211659`

Run from commit `a47a608d5ce7d456f2941d1b07d8b837eda00de3`.
</details>

Too noisy to call: class `summoner`, affix `apply_poison`. The solved number moved each by less than its own seed-to-seed spread, so these need a calmer rig or more seeds before they mean anything.

### Combinations that run away

Confirmed on fresh dice at 20 times or more what their parts predict. A number this far out usually means damage feeding itself, so no single number fixes it: each needs a call on whether the feedback should be bounded.

- `class:resonator + primary:grit_stance + support:unleash + support:accelerando`: measured 1.6e+7 damage per second, its parts predict 17243.2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJhY2NlbGVyYW5kbyIsImVmZmljaWVuY3kiXX0seyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZmxlZXRmb290Il19XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjg2OTc4ODUxNywidW5pcXVlcyI6eyJjaGVzdCI6ImR1ZWxpc3RzX2xlZGdlciIsImdsb3ZlcyI6ImdhdW50bGV0c19vZl90aGVfdm9ydGV4X2FlZ2lzIn19:spar --seeds 30 --base-seed 3851211659`</details>
- `class:berserker + unique:cinderstep + support:unleash + support:accelerando`: measured 1.3e+7 damage per second, its parts predict 97552.2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZGV2b3VyaW5nX3N3YXJtIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MX0seyJpZCI6ImNvbWJ1c3Rpb25fc3RyaWtlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsic2Vpc21pY19tYXJjaCIsImFjY2VsZXJhdGVkIiwidW5sZWFzaCIsInNjYXR0ZXJlZF9jYXNjYWRlIl19LHsiaWQiOiJmbGFtZV9ibGFzdCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiYWNjZWxlcmFuZG8iLCJlZmZpY2llbmN5Il19LHsiaWQiOiJyZXB1bHNvcl9iZWFjb24iLCJyYXJpdHkiOiJtYWdpYyJ9XSwib2ZmIjoiY3JpdCIsImRlZiI6ImxpZmUiLCJnZWFyIjoicmFyZSIsImdzIjo4Njk3ODg1MTcsInVuaXF1ZXMiOnsiYm9vdHMiOiJjaW5kZXJzdGVwIiwiZ2xvdmVzIjoiZ2FsZXdyaWdodHMifX0:spar --seeds 30 --base-seed 3851211659`</details>
- `class:berserker + support:thoughtburn + unique:cinderstep + support:unleash`: measured 8897103.7 damage per second, its parts predict 7870.7. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoib3JiaXRhbF9ibGFkZXMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJyaW5naW5nX3JlcG9ydCIsImNhc3Rfb25fb3ZlcmNoYXJnZSJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJnaWFudHNiYW5lIiwidGhvdWdodGJ1cm4iXX0seyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZmxlZXRmb290IiwicG9seXBob255Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjg2OTc4ODUxNywidW5pcXVlcyI6eyJib290cyI6ImNpbmRlcnN0ZXAiLCJnbG92ZXMiOiJnYWxld3JpZ2h0cyJ9fQ:spar --seeds 30 --base-seed 3851211659`</details>
- `class:brawler + primary:grit_stance + support:unleash + support:accelerando`: measured 7324915.3 damage per second, its parts predict 22202.9. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJicmF3bGVyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImdyaXRfc3RhbmNlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIiwib3Zlcm1hdGNoIiwib3N0aW5hdG8iXX0seyJpZCI6ImNvbWJ1c3Rpb25fc3RyaWtlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsic2Vpc21pY19tYXJjaCIsImFjY2VsZXJhdGVkIiwidW5sZWFzaCIsInNjYXR0ZXJlZF9jYXNjYWRlIl19LHsiaWQiOiJmbGFtZV9ibGFzdCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiYWNjZWxlcmFuZG8iLCJlZmZpY2llbmN5Il19LHsiaWQiOiJyZXB1bHNvcl9iZWFjb24iLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImZsZWV0Zm9vdCJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6ODY5Nzg4NTE3LCJ1bmlxdWVzIjp7ImJlbHQiOiJwYWxlX2JhcmdhaW4iLCJyaW5nMSI6ImNvYWxfcmVtZW1iZXJlZCJ9fQ:spar --seeds 30 --base-seed 3851211659`</details>
- `class:sorcerer + support:unleash + support:mana_feeder + support:maddering`: measured 5351740.4 damage per second, its parts predict 10573.9. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzb3JjZXJlciIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJmZWF0aGVyX3ZvbGxleSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjJ9LHsiaWQiOiJnbGFyZV9pY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJzdW1tb25fcGhhbnRhc20iLCJib25kYnJlYWtlciIsIm1hZGRlcmluZyJdfSx7ImlkIjoiZGV2b3VyaW5nX3N3YXJtIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsibWFuYV9mZWVkZXIiXX0seyJpZCI6ImNvbWJ1c3Rpb25fc3RyaWtlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsic2Vpc21pY19tYXJjaCIsImFjY2VsZXJhdGVkIiwidW5sZWFzaCIsInNjYXR0ZXJlZF9jYXNjYWRlIl19XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjEwNjg0NTU2NTYsInVuaXF1ZXMiOnsiYW11bGV0IjoiYm9ycm93ZWRfYnJlYXRoIiwiZ2xvdmVzIjoidW5zcGVudF9yZXBseSJ9fQ:spar --seeds 30 --base-seed 3851211659`</details>
- `class:brawler + unique:cinderstep + primary:eviscerate + support:blood_toll`: measured 1244623.8 damage per second, its parts predict 3199.8. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJicmF3bGVyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImV2aXNjZXJhdGUiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJncmFzcGluZ190ZW5kcmlscyIsImdpYW50c2JhbmUiLCJhenVyZV9oYXJ2ZXN0Iiwic2VyZW5lX3Bvd2VyIl0sImxpbWIiOjF9LHsiaWQiOiJtYXJrIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsiYmxvb2RfdG9sbCIsInBvbHlwaG9ueSIsImF1c3Rlcml0eSIsImFwb3RoZW9zaXMiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfSx7ImlkIjoiYmVsbGlnZXJlbmNlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiYnVyaWVkX2NoYXJnZSJdfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJub25lIiwiZ2VhciI6InJhcmUiLCJncyI6MTEyNTE2NzQ1MywidW5pcXVlcyI6eyJib290cyI6ImNpbmRlcnN0ZXAifX0:spar --seeds 30 --base-seed 3851211659`</details>
- `class:warlord + support:summon_phantasm + support:tidal_ground + support:carrier_strain`: measured 399.3 damage per second, its parts predict 9.9. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ3YXJsb3JkIiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImNpdGFkZWxfb2ZfcmFpc2VkX3N0b25lIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsib3N0aW5hdG8iLCJjYXJyaWVyX3N0cmFpbiIsImVwaGVtZXJhbCIsInN1bW1vbl9waGFudGFzbSJdLCJsaW1iIjoxfSx7ImlkIjoic3VyZ2V3aW5kIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImN1dHRocm9hdCJdfSx7ImlkIjoiZG9vbWJyYW5kIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiY2FzdF9vbl9wb2lzb24iLCJzcGlyaXRfdG90ZW0iLCJwYWxsaWRfdG91Y2giXX0seyJpZCI6Indhcl9jaGFudCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInRpZGFsX2dyb3VuZCIsIm1hZGRlbmluZ19taWFzbWEiLCJyaXRhcmRhbmRvIl0sImxpbWIiOjF9XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoibGlmZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjI1OTUzNTcxOSwidW5pcXVlcyI6eyJhbXVsZXQiOiJyb3VuZGVsYXkiLCJnbG92ZXMiOiJmYXVsdGxpbmVfZ3JpcHMifX0:spar --seeds 30 --base-seed 3851211659`</details>
- `class:summoner + primary:rising_knell + unique:roundelay + support:afterspray`: measured 24.8 damage per second, its parts predict 0.7. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzdW1tb25lciIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJyaXNpbmdfa25lbGwiLCJyYXJpdHkiOiJyYXJlIn0seyJpZCI6ImtpbmRsZV93aWNrIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiZmxlZXRmb290IiwibGluZ2VyaW5nIiwic3BlbGxfZWNobyJdfSx7ImlkIjoic2hhZG93X3N0ZXAiLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6MSwic3VwcG9ydHMiOlsibW9ub2xpdGgiLCJhZnRlcnNwcmF5Il0sImxpbWIiOjB9LHsiaWQiOiJmbGFzaF9mcmVlemUiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjoxNjIyODM2MTc4LCJ1bmlxdWVzIjp7ImFtdWxldCI6InJvdW5kZWxheSIsInJpbmcxIjoic2xvd21hdGNoX2NvaWwifX0:spar --seeds 30 --base-seed 3851211659`</details>

### Flagged for your decision

The numbers an author would reach for did not move these enough. They are not proposals: each needs a call on whether the mechanic is right, and none has been touched.

- monster_threat `grave_shambler`: The numbers an author would reach for barely move this: monsterDamage.grave_shambler.all ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- skill `surgical_strike`: The numbers an author would reach for barely move this: skills.surgical_strike.baseDamage ×2.5 closes 15%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- support `orbital_sweep`: The numbers an author would reach for barely move this: supports.orbital_sweep.mods[stat=damage].value ×2.5 closes 4%; supports.orbital_sweep.mods ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- skill_assist `vampiric_presence`: The numbers an author would reach for barely move this: skills.vampiric_presence.delivery.aura.enemyDps.amount ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `deepvein`: The numbers an author would reach for barely move this: affixes.deepvein.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `proc_vaporize`: The numbers an author would reach for barely move this: affixes.proc_vaporize.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `dmg_aoe`: The numbers an author would reach for barely move this: affixes.dmg_aoe.tiers.*.ranges ×2.5 closes 2%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `lantern_ward`: The numbers an author would reach for barely move this: affixes.lantern_ward.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `attr_finesse`: The numbers an author would reach for barely move this: affixes.attr_finesse.tiers.*.ranges ×2.4 closes 2%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `beguiler`: The numbers an author would reach for barely move this: skills.beguile.baseDamage ×1 closes 0%; classes.beguiler.attributes ×0.4 closes 16%. The cause may not be numeric, so this needs your decision rather than a tuning pass.

## Outliers

438 rows sit far from their cohort (log-scale median and MAD, z ≥ 3 and a ratio past 1.8× or 0.55×), 25 of them new tonight. Warned rows and zero rows never enter a cohort.

| | kind | subject | metric | value | cohort median | ratio | z | cohort |
|---|---|---|---|---:|---:|---:|---:|---|
|  | support | `orbital_sweep` | output_multiplier | 0.2 | 1 | 0.18× | -29.2 | supports · effective hosts |
|  | support | `fire_walker` | output_multiplier | 4.7 | 1 | 4.59× | 25.7 | supports · effective hosts |
|  | support | `sundering_flight` | output_multiplier | 3.1 | 1 | 3.02× | 18.6 | supports · effective hosts |
| 🆕 | support | `galvanic_refirer` | output_multiplier | 0.4 | 1 | 0.41× | -15 | supports · effective hosts |
|  | affix | `apply_poison` | dps_out | 248.2 | 153.6 | 11.62× | 14.1 | L20 · warrior · affix output |
|  | monster_threat | `brood_matron` | dps_in | 0 | 17 | 0× | -12.7 | L25 · magician · body |
|  | support | `austerity` | output_multiplier | 0.5 | 1 | 0.48× | -12.4 | supports · effective hosts |
|  | monster_threat | `altar_taper` | dps_in | 0 | 17 | 0× | -12 | L25 · magician · body |
|  | affix | `hybrid_armor_dot` | dps_out | 76.9 | 83.8 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `gloam_shroud` | dps_out | 77.7 | 83.8 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `hybrid_armor_life` | dps_out | 77 | 83.8 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `proc_vaporize` | dps_out | 178.4 | 193.5 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `area_avoidance` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `hybrid_armor_poise` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
| 🆕 | affix | `gauge_chord_cast_speed` | dps_out | 69.3 | 73.4 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `ailment_magnitude` | dps_out | 139.7 | 148.7 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `armor_flat` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `sinter_slag` | dps_out | 146.3 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `armor_pct` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `attr_dexterity` | dps_out | 78 | 83.8 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `proc_shatterplate` | dps_out | 145.1 | 153.6 | 0.13× | -11.9 | L20 · warrior · affix output |
|  | affix | `apply_bleed` | dps_out | 209.7 | 153.6 | 6.37× | 10.6 | L20 · warrior · affix output |
|  | support | `septic_bargain` | output_multiplier | 0.6 | 1 | 0.54× | -10.4 | supports · effective hosts |
|  | class | `chronomancer` | kill_rate | 0 | 0.5 | 0.02× | -10.4 | L40 · geared · pressure · kill_rate |
| 🆕 | support | `alternating_strikes` | output_multiplier | 1.9 | 1 | 1.82× | 10.1 | supports · effective hosts |

<details><summary>Re-measure any of these</summary>

- orbital_sweep: `npm run sim -- run --refs socketed:hundred_palm_nirvana:orbital_sweep:20 --seeds 10`
- fire_walker: `npm run sim -- run --refs socketed:riftstorm:fire_walker:20 --seeds 10`
- sundering_flight: `npm run sim -- run --refs socketed:ice_spear:sundering_flight:20 --seeds 10`
- galvanic_refirer: `npm run sim -- run --refs socketed:haymaker:galvanic_refirer:20 --seeds 10`
- apply_poison: `npm run sim -- run --refs affix:warrior:20:helmet:apply_poison:10397677:spar --seeds 10`
- brood_matron: `npm run sim -- run --refs threat:starter_magician_l25:brood_matron:25 --seeds 10`
- austerity: `npm run sim -- run --refs socketed:living_bomb:austerity:20 --seeds 10`
- altar_taper: `npm run sim -- run --refs threat:starter_magician_l25:altar_taper:25 --seeds 10`
- hybrid_armor_dot: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_dot:10397677:spar --seeds 10`
- gloam_shroud: `npm run sim -- run --refs affix:warrior:20:helmet:gloam_shroud:10397677:spar --seeds 10`
- hybrid_armor_life: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_life:5352222:spar --seeds 10`
- proc_vaporize: `npm run sim -- run --refs affix:warrior:20:gloves:proc_vaporize:10397677:spar --seeds 10`
- area_avoidance: `npm run sim -- run --refs affix:warrior:20:helmet:area_avoidance:5352222:spar --seeds 10`
- hybrid_armor_poise: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_poise:5352222:spar --seeds 10`
- gauge_chord_cast_speed: `npm run sim -- run --refs affix:warrior:20:gloves:gauge_chord_cast_speed:5352222:spar --seeds 10`
- ailment_magnitude: `npm run sim -- run --refs affix:warrior:20:amulet:ailment_magnitude:10397677:spar --seeds 10`
- armor_flat: `npm run sim -- run --refs affix:warrior:20:helmet:armor_flat:10397677:spar --seeds 10`
- sinter_slag: `npm run sim -- run --refs affix:warrior:20:helmet:sinter_slag:10397677:spar --seeds 10`
- armor_pct: `npm run sim -- run --refs affix:warrior:20:helmet:armor_pct:5352222:spar --seeds 10`
- attr_dexterity: `npm run sim -- run --refs affix:warrior:20:helmet:attr_dexterity:10397677:spar --seeds 10`
- proc_shatterplate: `npm run sim -- run --refs affix:warrior:20:helmet:proc_shatterplate:5352222:spar --seeds 10`
- apply_bleed: `npm run sim -- run --refs affix:warrior:20:helmet:apply_bleed:10397677:spar --seeds 10`
- septic_bargain: `npm run sim -- run --refs socketed:grand_syzygy_eclipse:septic_bargain:20 --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:40:geared --seeds 10`
- alternating_strikes: `npm run sim -- run --refs socketed:tempest_gathering:alternating_strikes:20 --seeds 10`

</details>

## Build search

27,010 candidates tonight (6,616 refused by the real gates), 2,984,394 over 38 night(s). The archive holds 1439 elite rows; 1425 were re-measured on this commit. Tried so far in a legal build: 39 of 39 classes, 741 of 741 primarys, 769 of 769 skills, 545 of 545 supports, 61 of 61 uniques.

| band | objective | build (top factors) | value | × band median | repro |
|---|---|---|---:|---:|---|
| L5 | offense | `class:magician` `off:crit` `def:evasion` `gear:rare` `skill:squall_rune` | 201010.7 | 5572.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6InNxdWFsbF9ydW5lIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJhdF90aGVfYnJpbmsiXX0seyJpZCI6InN0b3JtYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInRlbXBlc3RfcmFuZ2UiLCJzcXVhcmVfc2lnaWwiXX0seyJpZCI6ImVtYmVyYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImZyYWdtZW50YXRpb24iLCJhY2NlbGVyYW5kbyIsImJsb29kX3RvbGwiXX0seyJpZCI6ImljZV9zaGFyZHMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmb3JraW5nIiwibW91bnRpbmdfZnJlbnp5IiwicGFydGluZ19qdWRnZW1lbnQiLCJzdW5kZXJpbmdfZmxpZ2h0Il19XSwib2ZmIjoiY3JpdCIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjo0NjU3OTk2MDcsInVuaXF1ZXMiOnsiZ2xvdmVzIjoidGl0YW5zX2dyYXNwIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 3340778769`</details> |
| L5 | offense | `class:magician` `off:speed` `def:none` `gear:rare` `skill:creeping_frost` | 189322.1 | 5248.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6ImNyZWVwaW5nX2Zyb3N0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJwYWxsaWRfdG91Y2giXX0seyJpZCI6InN0b3JtYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInRlbXBlc3RfcmFuZ2UiLCJzcXVhcmVfc2lnaWwiXX0seyJpZCI6ImVtYmVyYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImZyYWdtZW50YXRpb24iLCJhY2NlbGVyYW5kbyIsImJsb29kX3RvbGwiXX0seyJpZCI6ImljZV9zaGFyZHMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmb3JraW5nIiwibW91bnRpbmdfZnJlbnp5IiwicGFydGluZ19qdWRnZW1lbnQiLCJzdW5kZXJpbmdfZmxpZ2h0Il19XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJub25lIiwiZ2VhciI6InJhcmUiLCJncyI6NDY1Nzk5NjA3LCJ1bmlxdWVzIjp7Imdsb3ZlcyI6InRpdGFuc19ncmFzcCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ --seeds 8 --base-seed 3340778769`</details> |
| L5 | clear | `class:flagellant` `off:crit` `def:armor` `gear:rare` `skill:doom_bell` | 6 | 23.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmbGFnZWxsYW50IiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ3aWxkX2FiYW5kb24iLCJjcm93ZF9mYXZvciJdfSx7ImlkIjoidHJhbnNncmVzc2lvbiIsInJhcml0eSI6Im1hZ2ljIn1dLCJvZmYiOiJjcml0IiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjo5MzI2MjM3MjF9 --seeds 8 --base-seed 3239634973`</details> |
| L5 | clear | `class:runeweaver` `off:crit` `def:armor` `gear:rare` `skill:lifedrain` | 2 | 8.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJydW5ld2VhdmVyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoibGlmZWRyYWluIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ2aWN0b3JzX3RlbXBvIiwiYWNjZWxlcmF0ZWQiXX0seyJpZCI6ImJlY2tvbl9wYWxld2lzcHMiLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsibW91bnRpbmdfZnJlbnp5Il19LHsiaWQiOiJzaGF0dGVyY2hvcmQiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbInJlc291bmRpbmdfZWNobyIsImNhc2NhZGUiXSwibGltYiI6MX1dLCJvZmYiOiJjcml0IiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjoxOTgwMDI0NDY5LCJ1bmlxdWVzIjp7ImFtdWxldCI6InN0b3JtY2FsbCJ9fQ --seeds 8 --base-seed 4046650292`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:purity_of_fire` | 94683.4 | 2253.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJwdXJpdHlfb2ZfZmlyZSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJ3YXJkaW5nX2ZsZXNoIl19LHsiaWQiOiJzdW1tb25fc2NhcmVjcm93IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsidGl0YW5pYyIsImFsYWNyaXR5Iiwic2xpcHN0cmVhbSJdfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZGVzcGVyYXRpb24iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjE4Mjk1NDc5MjYsInVuaXF1ZXMiOnsiY2hlc3QiOiJ0aGVfdW5tb3ZlZCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ --seeds 8 --base-seed 537533072`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:gather_the_dead` | 93277.5 | 2219.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJnYXRoZXJfdGhlX2RlYWQiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiY29ycHNlX3dhZ29uIiwiaGl2ZWJvcm4iXX0seyJpZCI6InN1bW1vbl9zY2FyZWNyb3ciLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ0aXRhbmljIiwiYWxhY3JpdHkiLCJzbGlwc3RyZWFtIl19LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJkZXNwZXJhdGlvbiJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTgyOTU0NzkyNiwidW5pcXVlcyI6eyJjaGVzdCI6InRoZV91bm1vdmVkIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 537533072`</details> |
| L10 | clear | `class:warlord` `off:speed` `def:ward` `gear:rare` `skill:blood_mortgage` | 6 | 25.5× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJ3YXJsb3JkIiwibHZsIjoxMCwic2tpbGxzIjpbeyJpZCI6ImJsb29kX21vcnRnYWdlIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImFjY2VsZXJhdGVkIl0sImxpbWIiOjB9LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJtZWFzdXJlZF9ibGFkZSJdfSx7ImlkIjoiZGlzc29uYW5jZSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJhbGFjcml0eSJdLCJsaW1iIjowfSx7ImlkIjoiaWNlX3NoYXJkcyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInJlZ2ljaWRlIiwic3VuZGVyaW5nX2ZsaWdodCIsInBsdXNfY29sZCIsInVtYnJhbF9wb3dlciJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjM2Nzc3MzYyMCwidW5pcXVlcyI6eyJib290cyI6IndhbmRlcmVyc193YWtlIiwicmluZzEiOiJzaGFyZWRfY3VwIn19 --seeds 8 --base-seed 704618584`</details> |
| L10 | clear | `class:warlord` `off:speed` `def:ward` `gear:rare` `skill:blood_mortgage` | 6 | 25.5× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJ3YXJsb3JkIiwibHZsIjoxMCwic2tpbGxzIjpbeyJpZCI6ImJsb29kX21vcnRnYWdlIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImFjY2VsZXJhdGVkIl0sImxpbWIiOjB9LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJtZWFzdXJlZF9ibGFkZSJdfSx7ImlkIjoiZGlzc29uYW5jZSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJnYXRoZXJlZF9jYXN0aW5nIl0sImxpbWIiOjB9LHsiaWQiOiJmb2N1c2luZ19yYXkiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsicmVtbmFudHMiXX1dLCJvZmYiOiJzcGVlZCIsImRlZiI6IndhcmQiLCJnZWFyIjoicmFyZSIsImdzIjozNjc3NzM2MjAsInVuaXF1ZXMiOnsiYW11bGV0Ijoicm91bmRlbGF5IiwicmluZzEiOiJzaGFyZWRfY3VwIn19 --seeds 8 --base-seed 704618584`</details> |
| L20 | offense | `class:guardian` `off:damage` `def:ward` `gear:rare` `skill:combustion_strike` | 607095.3 | 10598.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJndWFyZGlhbiIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJjb21idXN0aW9uX3N0cmlrZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNyb3dkX2Zhdm9yIiwic2hvY2tfY2hhbmNlIiwiY2FzY2FkZSJdfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIiwidGl0YW5pYyIsInBvbHlwaG9ueSJdLCJsaW1iIjowfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZW50cm9waWNfYmxvb20iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTY0NjI1NDAxMiwidW5pcXVlcyI6eyJoZWxtZXQiOiJncmF2ZWJsb29tIn19 --seeds 8 --base-seed 876595845`</details> |
| L20 | offense | `class:sentinel` `off:damage` `def:evasion` `gear:rare` `skill:haymaker` | 583579.6 | 10187.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJzZW50aW5lbCIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJoYXltYWtlciIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImVmZmljaWVuY3kiLCJzdG9yZWRfdmVyZGljdCIsInZhbXBpcmljIl0sImxpbWIiOjF9LHsiaWQiOiJ2ZW5vbV9ib2x0IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Mn0seyJpZCI6InN1bW1vbl9ib25lX2dvbGVtIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbInN0ZWFkeV9uZXJ2ZSIsIm1hcnJvd2JvdW5kX3ZpZ29yIiwidmlvbGVudF9hcnJpdmFsIl0sImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJvdmVyY2hhcmdlIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjgyNDY2NzQ5OSwidW5pcXVlcyI6eyJhbXVsZXQiOiJtb3VybmluZ19iZWxsIiwiaGVsbWV0IjoiY2luZGVydmlnaWwifX0 --seeds 8 --base-seed 1588770176`</details> |
| L20 | clear | `class:juggernaut` `off:speed` `def:none` `gear:rare` `skill:doom_bell` | 6 | 22.6× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNoYXR0ZXJnbGFzcyJdfSx7ImlkIjoiYmVja29uX3BhbGV3aXNwcyIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJtb3VudGluZ19mcmVuenkiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfSx7ImlkIjoiY29uc2VjcmF0aW9uIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsibWFkZGVuaW5nX21pYXNtYSIsImF1c3Rlcml0eSJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMDc0MjAxNzl9 --seeds 8 --base-seed 2868545435`</details> |
| L20 | clear | `class:juggernaut` `off:speed` `def:none` `gear:rare` `skill:doom_bell` | 6 | 22.6× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNoYXR0ZXJnbGFzcyJdfSx7ImlkIjoiYmVja29uX3BhbGV3aXNwcyIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJtb3VudGluZ19mcmVuenkiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfSx7ImlkIjoiY29uc2VjcmF0aW9uIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsibWFkZGVuaW5nX21pYXNtYSIsImF1c3Rlcml0eSJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMDc0MjAxNzksInVuaXF1ZXMiOnsiYW11bGV0Ijoicm91bmRlbGF5In19 --seeds 8 --base-seed 2868545435`</details> |
| L40 | offense | `class:warrior` `off:damage` `def:ward` `gear:rare` `skill:mark` | 992553.2 | 6690.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJ3YXJyaW9yIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyfSx7ImlkIjoibGl2aW5nX2JhcnJhZ2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIl0sImxpbWIiOjF9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJkZXNwZXJhdGlvbiJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6IndhcmQiLCJnZWFyIjoicmFyZSIsImdzIjoxMTE4NTExMjY3fQ --seeds 8 --base-seed 548368862`</details> |
| L40 | offense | `class:pyromancer` `off:damage` `def:ward` `gear:rare` `skill:frozen_orb` | 931600.9 | 6279.2× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJweXJvbWFuY2VyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImZyb3plbl9vcmIiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJkZXNwZXJhdGlvbiIsImVmZmljaWVuY3kiXX0seyJpZCI6InN1bW1vbl9ib25lX2dvbGVtIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbInN0ZWFkeV9uZXJ2ZSIsImNoaXRpbm91c19icm9vZCIsImZsZWV0Zm9vdCJdLCJsaW1iIjoxfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZGVzcGVyYXRpb24iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MzA0NzUzOTAxLCJ1bmlxdWVzIjp7ImJvb3RzIjoicmltZXdha2UifX0 --seeds 8 --base-seed 1260209539`</details> |
| L40 | clear | `class:breaker` `off:damage` `def:evasion` `gear:rare` `skill:purity_of_elements` | 6 | 20.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJicmVha2VyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6InB1cml0eV9vZl9lbGVtZW50cyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImRlc3BlcmF0ZV9tZWFzdXJlcyIsInVwcm9vdGVyIiwiZWZmaWNpZW5jeSIsIm92ZXJtYXRjaCJdLCJsaW1iIjoxfSx7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibGVnZW5kYXJ5In1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJldmFzaW9uIiwiZ2VhciI6InJhcmUiLCJncyI6OTUxODY3MzQ5LCJ1bmlxdWVzIjp7ImJlbHQiOiJzdG9ybV90aXRoZSJ9fQ --seeds 8 --base-seed 1980717049`</details> |
| L40 | clear | `class:sorcerer` `off:damage` `def:evasion` `gear:rare` `skill:turnwise_hex` | 6 | 20.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJzb3JjZXJlciIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJ0dXJud2lzZV9oZXgiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJsaW1icmVhdmVyIiwiYXBvdGhlb3NpcyIsImNhc3Rfb25faGlnaF9yb2xsIl19LHsiaWQiOiJsYXN0X3JpdGUiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJzbG93X2JyZXciLCJyZWdpY2lkZSIsInJhdmVuaW5nIl19LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkifSx7ImlkIjoic3RhcmZhbGxfc2hhcmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwiZGVzcGVyYXRlX21lYXN1cmVzIiwidW50b3VjaGVkX21pZ2h0Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjU2Nzc4NzU1NCwidW5pcXVlcyI6eyJiZWx0IjoiYmVsbF9vZl90aGVfYnJlYWNoIiwiaGVsbWV0IjoiaGFsb19uaW50aF9jaG9pciJ9fQ --seeds 8 --base-seed 2663305082`</details> |

Playstyles at L5, best build found per style against the band's median style (50 styles): strongest `area · physical` 213424.9 (4.07×), `projectile · physical` 197276.1 (3.76×), `projectile · fire` 157224.9 (2.99×), `area · lightning` 120945.1 (2.3×); weakest `detonate · chaos` 13954.3 (0.27×), `target · chaos` 16737.6 (0.32×), `construct · cold` 24088.3 (0.46×), `melee · cold` 25501.2 (0.49×).

Playstyles at L10, best build found per style against the band's median style (50 styles): strongest `mark · physical` 200388.2 (1.9×), `area · fire` 184203 (1.74×), `mark · lightning` 171206 (1.62×), `projectile · fire` 169296.3 (1.6×); weakest `target · chaos` 48480.4 (0.46×), `melee · chaos` 52176.8 (0.49×), `mark · chaos` 52660.8 (0.5×), `detonate · lightning` 69216.7 (0.66×).

Playstyles at L20, best build found per style against the band's median style (50 styles): strongest `melee · lightning` 994725.6 (1.7×), `projectile · fire` 937671.1 (1.61×), `projectile · lightning` 935798.9 (1.6×), `area · fire` 883281.8 (1.51×); weakest `detonate · lightning` 255369.1 (0.44×), `mark · lightning` 306828.1 (0.53×), `construct · physical` 331364.9 (0.57×), `court · chaos` 364357 (0.62×).

Playstyles at L40, best build found per style against the band's median style (50 styles): strongest `target · chaos` 995957.3 (1.07×), `self · lightning` 993833.3 (1.06×), `area · lightning` 993094 (1.06×), `detonate · fire` 992454 (1.06×); weakest `target · lightning` 688189.9 (0.74×), `mark · fire` 716326.5 (0.77×), `aura · physical` 738358.5 (0.79×), `aura · cold` 740429.6 (0.79×).

Main effects at L5 over 2657 rows: strongest `skill:grasping_chasm` 28.5×, `limb:summon_bone_golem#0` 22.73×, `skill:ice_shards` 13.3×, `primary:squall_rune` 10.01×, `skill:poison_nova` 6.08×; weakest `limb:warp#0` 0.09×, `limb:shadow_step#1` 0.11×, `skill:alarm_reek` 0.17×, `skill:summon_bone_golem` 0.19×, `primary:ice_shards` 0.19×.

Main effects at L10 over 3844 rows: strongest `skill:grasping_chasm` 25.94×, `skill:ice_shards` 18.83×, `primary:oblation_of_mana` 9.6×, `limb:summon_bone_golem#0` 9.36×, `skill:emberbind` 7.47×; weakest `limb:decoy#0` 0.12×, `limb:shadow_step#0` 0.13×, `limb:expose_weakness#0` 0.2×, `limb:war_chant#1` 0.2×, `skill:glare_ice` 0.2×.

Main effects at L20 over 5151 rows: strongest `skill:crucible_of_no_exit` 48.03×, `limb:summon_bone_golem#0` 43.64×, `limb:haymaker#1` 20.33×, `limb:stone_rampart#1` 19.48×, `limb:summon_bone_golem#1` 18.96×; weakest `limb:war_chant#0` 0.16×, `limb:raise_gnatveil#1` 0.17×, `skill:gather_cinderkin` 0.18×, `skill:haymaker` 0.2×, `limb:war_chant#1` 0.2×.

Main effects at L40 over 5469 rows: strongest `limb:summon_bone_golem#0` 48.55×, `limb:summon_bone_golem#1` 29.82×, `skill:grasping_chasm` 28.71×, `skill:ice_shards` 18.04×, `skill:shambler_horde` 15.93×; weakest `limb:war_chant#0` 0.05×, `limb:war_chant#1` 0.07×, `primary:summon_bone_golem` 0.07×, `limb:beguile#1` 0.22×, `skill:mana_shield` 0.24×.

**Other combinations far off the sum of their parts**, confirmed on fresh dice (20 tried):

- `class:summoner + support:crescendo + support:poison_chance + support:cascade`: measured 0.1, its parts predict 19.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzdW1tb25lciIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJibGVzc2luZ19vZl9taWdodCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbIm1vbm9saXRoIiwicmVnaWNpZGUiLCJkZWxpYmVyYXRlX3J1aW4iLCJxdWlldF9oYW5kIl19LHsiaWQiOiJ0cmFuc2ZpeGluZ19nYXplIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiYmxvb2RfdG9sbCJdfSx7ImlkIjoiYm9uZV9wcmlzb24iLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsiYnVpbGRpbmdfcmh5dGhtIiwiYWNjZWxlcmF0ZWQiLCJwb2lzb25fY2hhbmNlIl19LHsiaWQiOiJhZWdpc193YXJkIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiY2FzY2FkZSIsImNyZXNjZW5kbyIsIm5vX21hbnNfbGFuZCIsImFsYWNyaXR5Il0sImxpbWIiOjB9XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjE5MTc3MDA0MCwidW5pcXVlcyI6eyJiZWx0IjoiYmVsbF9vZl90aGVfYnJlYWNoIiwicmluZzEiOiJzaGFyZWRfY3VwIn19:spar --seeds 30 --base-seed 3851211659`</details>
- `class:apothecary + support:blood_price + primary:detonate_mines + support:deliberate_ruin`: measured 0.6, its parts predict 21.8. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJhcG90aGVjYXJ5IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImRldG9uYXRlX21pbmVzIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiY2FzdF9vbl9jcml0IiwiY2FzdF9vbl9oaWdoX3JvbGwiLCJkZWxpYmVyYXRlX3J1aW4iXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJibG9vZF9wcmljZSJdfSx7ImlkIjoic3RhcmNhbGwiLCJyYXJpdHkiOiJtYWdpYyJ9LHsiaWQiOiJvYmxhdGlvbl9vZl9saWZlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiZG9taW5pb25fdGl0aGUiLCJyZWdpY2lkZSJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibGlmZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjIwNjQ0NzgwMiwidW5pcXVlcyI6eyJyaW5nMSI6Im1pc2Vyc19sb29wIn19:spar --seeds 30 --base-seed 3851211659`</details>
- `class:vanguard + support:violent_arrival + support:cloudborne + support:pressure_seal`: measured 45, its parts predict 2.4. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ2YW5ndWFyZCIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJjb3Jwc2VfZmVhc3QiLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6MSwic3VwcG9ydHMiOlsiYXBvdGhlb3NpcyIsImRlc3BlcmF0ZV9tZWFzdXJlcyIsInByZXNzdXJlX3NlYWwiXX0seyJpZCI6Imxvb3NlX21hcnJvd2dydWJzIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJ2aW9sZW50X2Fycml2YWwiLCJyaXR1YWxfZ3JvdW5kIl19LHsiaWQiOiJkZWNveSIsInJhcml0eSI6InJhcmUiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJjbG91ZGJvcm5lIiwid2lsZF9hYmFuZG9uIiwiYWZ0ZXJzcHJheSJdLCJsaW1iIjoxfSx7ImlkIjoic3BsYXlzaG90IiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImJydXRhbGl0eSIsImJ1bHdhcmtfc2hhcmRzIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjEyNjcwNjY3MDYsInVuaXF1ZXMiOnsiZ2xvdmVzIjoicm90ZV9oYW5kIiwicmluZzEiOiJjb21tb25fcHVsc2UifX0:spar --seeds 30 --base-seed 3851211659`</details>
- `class:cryomancer + support:bipolar_imprint + support:time_fuse + support:ostinato`: measured 93.8, its parts predict 7.5. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJjcnlvbWFuY2VyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoiZXhwb3NlX3dlYWtuZXNzIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJ0aW1lX2Z1c2UiLCJzcGlyaXRfdG90ZW0iXSwibGltYiI6MH0seyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiZGVsaWJlcmF0ZV9ydWluIiwid3JhaXRoX3Bhc3NhZ2UiLCJjcm93ZF9mYXZvciJdfSx7ImlkIjoiaW1wZXJpb3VzX2JhcnJhZ2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJibG9vZF9wcmljZSIsImJpcG9sYXJfaW1wcmludCIsImFkZGxpbmciXX0seyJpZCI6ImZ1cm9yIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsic3BlbnRiYW5lIiwidW5sZWFzaCIsIm9zdGluYXRvIl19XSwib2ZmIjoiY3JpdCIsImRlZiI6ImxpZmUiLCJnZWFyIjoicmFyZSIsImdzIjoxNDQ3MjcyOTUsInVuaXF1ZXMiOnsiY2hlc3QiOiJhZWdpc19vZl90aGVfZHJvd25lZCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ:spar --seeds 30 --base-seed 3851211659`</details>
- `class:firebrand + support:blooming_ground + support:fevered_hands + support:hidden_reserves`: measured 9.8, its parts predict 0.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmaXJlYnJhbmQiLCJsdmwiOjUsInNraWxscyI6W3siaWQiOiJsb29zZV9tYXJyb3dncnVicyIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiaGlkZGVuX3Jlc2VydmVzIiwid2lsZF9hYmFuZG9uIl19LHsiaWQiOiJkb29tYnJhbmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJjYXN0X29uX3BvaXNvbiIsInNwaXJpdF90b3RlbSIsInBhbGxpZF90b3VjaCIsImZldmVyZWRfaGFuZHMiXX0seyJpZCI6Indhcl9jaGFudCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImJsb29taW5nX2dyb3VuZCIsIm1hZGRlbmluZ19taWFzbWEiLCJtZWFzdXJlZF9ibG93cyIsImVwaGVtZXJhbCJdLCJsaW1iIjoxfSx7ImlkIjoiZm9ybV9vZl90aGVfZGlyZV93b2xmIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ1bmxlYXNoIl19XSwib2ZmIjoiY3JpdCIsImRlZiI6IndhcmQiLCJnZWFyIjoicmFyZSIsImdzIjoxMzU3NjM1NjAxLCJ1bmlxdWVzIjp7InJpbmcxIjoiZW1iZXJicmFuZCJ9fQ:spar --seeds 30 --base-seed 3851211659`</details>
- `class:spellblade + unique:cinderstep + support:crescendo + support:blood_price`: measured 99.1, its parts predict 6.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzcGVsbGJsYWRlIiwibHZsIjoxMCwic2tpbGxzIjpbeyJpZCI6ImRldG9uYXRlX21pbmVzIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImJsb29kX3ByaWNlIiwiYnVsd2Fya19zaGFyZHMiXX0seyJpZCI6InRlbXBvcmFsX3BhZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInVwcm9vdGVyIiwiY3JlZXBpbmdfZnVtZXMiLCJtb25vbGl0aCJdfSx7ImlkIjoiY2luZGVyX3N3YXJtIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsicGFsbGlkX3RvdWNoIiwic2VwdGljX2JhcmdhaW4iLCJibG9vZF9wcmljZSIsImNhc3Rfb25faGlnaF9yb2xsIl19LHsiaWQiOiJhZWdpc193YXJkIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiY3VsbWluYXRpb24iLCJjcmVzY2VuZG8iLCJub19tYW5zX2xhbmQiLCJsaW1icmVhdmVyIl0sImxpbWIiOjB9XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjYyNzMyODI5MiwidW5pcXVlcyI6eyJib290cyI6ImNpbmRlcnN0ZXAifX0:spar --seeds 30 --base-seed 3851211659`</details>
- `class:apothecary + support:accelerando + unique:cindervigil + unique:duelists_ledger`: measured 143745.2, its parts predict 9238.9. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJhcG90aGVjYXJ5IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJzcGVudGJhbmUiLCJzdG9yZWRfdmVyZGljdCIsImFwb3RoZW9zaXMiLCJzbG93X2JyZXciXX0seyJpZCI6ImNvbWJ1c3Rpb25fc3RyaWtlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsidHJpYW5nbGVfc2lnaWwiLCJhY2NlbGVyYXRlZCIsInVubGVhc2giLCJhdXN0ZXJpdHkiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJhY2NlbGVyYW5kbyIsImVmZmljaWVuY3kiXX0seyJpZCI6InNpcGhvbl9ibG9vZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImtpbmRsZWRfd2FrZSIsImJvaWxpbmdfcG9pbnQiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjE1Mzc4MDQ4MjcsInVuaXF1ZXMiOnsiY2hlc3QiOiJkdWVsaXN0c19sZWRnZXIiLCJoZWxtZXQiOiJjaW5kZXJ2aWdpbCJ9fQ:spar --seeds 30 --base-seed 3851211659`</details>
- `class:apothecary + unique:duelists_ledger + support:blood_price + support:unleash`: measured 0.4, its parts predict 33.8. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJhcG90aGVjYXJ5IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImZsYW1lX2ltYnVlbWVudCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInVubGVhc2giLCJleHRlcm1pbmF0b3IiLCJyYXZlbmluZyIsImN1dHRocm9hdCJdfSx7ImlkIjoiZXhwb3NlX3dlYWtuZXNzIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJ0aW1lX2Z1c2UiLCJzcGlyaXRfdG90ZW0iXSwibGltYiI6MH0seyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiZGVsaWJlcmF0ZV9ydWluIiwiZGVlcF9yZXNlcnZlcyIsImNyb3dkX2Zhdm9yIl19LHsiaWQiOiJpbXBlcmlvdXNfYmFycmFnZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImJsb29kX3ByaWNlIiwidGV0aGVyZWRfb3JiaXQiLCJhZGRsaW5nIiwic2xvd19tYXRjaCJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImxpZmUiLCJnZWFyIjoicmFyZSIsImdzIjoyNTc0MDU1NzksInVuaXF1ZXMiOnsiY2hlc3QiOiJkdWVsaXN0c19sZWRnZXIifX0:spar --seeds 30 --base-seed 3851211659`</details>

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

**Support power**, median output change across the hosts each gem works on. Strongest: `fire_walker` +368%, `sundering_flight` +208%, `alternating_strikes` +86%, `elemental_conduction` +78%, `cascade_of_knives` +69%, `sloughing_wake` +69%, `mana_feeder` +68%, `envenomed_tips` +66%. Weakest: `orbital_sweep` -82%, `galvanic_refirer` -58%, `austerity` -51%, `septic_bargain` -45%, `soul_priced` -41%, `rattling_salvo` -35%, `overcharged_filament` -32%, `pyre_legion` -26%.

**Against the target** of +10% to +15%: the median gem changes output by +7%. 39 in the band, 78 above it, 171 below it, 129 leave damage alone.

20 of these gems read off their own rig, because they need something a plain rig does not do: in the middle of a crowd (`alternating_strikes`, `unstable_flight`, `tethered_orbit`, `gyre`, `vortex`, `trueflight`, `sidewinder`, `crosswind`, `wild_abandon`); with a charge a second fed into its bank (`embargo`, `ravening`); with a guard raised (`guarded_casting`); against a plain dummy instead of a resistant one (`refraction`, `flameforged`, `rarefy`, `stormforged`, `blightforged`, `thermic_inversion`, `cryo_conduction`, `ashen_corruption`).

**Affix families** (408 measured on one magic piece against the same wardrobe without it, 20 never worn on the doll). Most output: `apply_poison` 1.93× on warrior, `apply_poison` 1.89× on magician, `quenched_edge` 1.71× on magician, `max_lightning` 1.7× on magician, `max_fire` 1.65× on magician, `apply_bleed` 1.6× on magician, `added_cold` 1.55× on magician, `hadal_cold` 1.55× on magician. Most time survived: `offering_share` 2× on warrior, `attr_willpower` 2× on warrior, `class_skills_juggernaut` 2× on warrior, `life_leech` 2× on warrior, `proc_cascading_light` 2× on warrior, `apply_time_rot` 2× on warrior. Moved nothing on these rigs: 21 families.

**What buffs, hexes, heals and wards add** (208 skills whose own numbers are not damage, at L20, against the same hero without them). Most output beside a plain strike: `carapace_of_the_chitin_queen` 48.5×, `infernal_bombardment` 13.95×, `summon_plaguefather` 6.44×, `conclave_of_the_void_familiar` 5.04×, `summon_fire_golem` 4.84×, `flame_totem` 4.79×, `summon_flame_sprite` 4.71×, `shambler_horde` 4.2×. Most time survived on the clock: `vampiric_presence` 5.05×, `summon_wraith` 4.64×, `call_the_rift` 4.31×, `reaper_swarm` 3.55×, `summon_blade_wraith` 3.32×, `font_of_renewal` 2.16×, `repulsor_beacon` 2.1×, `spirit_pyre` 2.09×. 42 moved neither at any band: their value lies outside these rigs, or they do nothing.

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
Bestiary: 20110 rows measured, 111 bodies not fielded (passive or immortal fixtures). 170 bodies never swung at a hero standing idle within reach, so their threat reads as unmeasured: 108 have no skills, 31 carry kits with no damage, 9 are rooted, 7 lie in ambush, 8 only fight once fought, and 7 have a damage kit and legs and did not swing in a duel either (`cloud_grazer`, `kettle_minnow`, `sand_scorpion`, `shield_anima`, `star_grazer`, `white_hart`, `wool_aphid`).
How the bodies fought: on an idle hero the median first blow lands at 1.02s. In a duel, 22% of casts are melee, a body spends 13% of the fight within its own melee reach, and it uses 2 skills. No body pressed a skill that was refused.
Skills: 3720 rows across the bands; 1008 read zero alone and are not ranked (buffs, auras and mines show nothing without a partner), 30 warned.
Suites: 91 scenarios, 21 of 104 graded metrics outside their provisional band, 12 warned.
Matrix: 208,840 of 208,840 eligible pairs probed (100%), deep lane on 50096 pairs. Verdicts: effective 139453, blind 40326, inert 22390, negligible 3789, cost_only 2882.
Against the committed ledger (8481 rows): 26781 not on file, 3759 measuring healthy. The ledger only changes through `matrix check --reconcile`.

## What ran, and what did not

| lane | units planned | ok | gate breach | crashed/killed | out of time or not run | episodes | core-hours |
|---|---:|---:|---:|---:|---:|---:|---:|
| baselines | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| audits | 4 | 4 | 0 | 0 | 0 | 0 | 0 |
| expression | 1 | 1 | 0 | 0 | 0 | 1,538 | 0.2 |
| census | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| suites | 1 | 1 | 0 | 0 | 0 | 910 | 0.2 |
| progression | 39 | 39 | 0 | 0 | 0 | 12,480 | 4.3 |
| skills | 10 | 10 | 0 | 0 | 0 | 11,160 | 1.5 |
| skills_vs | 24 | 24 | 0 | 0 | 0 | 30,828 | 6 |
| matchups | 22 | 22 | 0 | 0 | 0 | 13,308 | 5.1 |
| bestiary | 63 | 63 | 0 | 0 | 0 | 80,440 | 17.3 |
| attributes | 39 | 39 | 0 | 0 | 0 | 4,914 | 4.1 |
| affixes | 70 | 70 | 0 | 0 | 0 | 5,834 | 15.4 |
| assists | 18 | 18 | 0 | 0 | 0 | 4,782 | 3.4 |
| socket_play | 1 | 1 | 0 | 0 | 0 | 1,200 | 0.2 |
| globals | 4 | 4 | 0 | 0 | 0 | 1,704 | 0.3 |
| matrix | 327 | 327 | 0 | 0 | 0 | 395,541 | 91.8 |
| matrix_deep | 153 | 153 | 0 | 0 | 0 | 227,499 | 44.7 |
| search | 40 | 16 | 0 | 0 | 24 | 41,484 | 7.3 |
| archive_confirm | 38 | 38 | 0 | 0 | 0 | 22,800 | 5.9 |
| proposals | 48 | 48 | 0 | 0 | 0 | 14,392 | 2.8 |

**Did not run:** `search_1of40`, `search_2of40`, `search_3of40`, `search_4of40`, `search_9of40`, `search_10of40`, `search_11of40`, `search_12of40`, `search_13of40`, `search_14of40`, `search_15of40`, `search_16of40`, `search_17of40`, `search_18of40`, `search_19of40`, `search_20of40`, `search_33of40`, `search_34of40`, `search_35of40`, `search_36of40`, `search_37of40`, `search_38of40`, `search_39of40`, `search_40of40`. Their numbers below are absent, not zero.

Not simulated at all, by design: zone generation and XP pacing, event pressure, multiplayer, and real player skill. Pilots are simple policies, so kit ceilings are floors. Bands stay provisional until you sign them off.
