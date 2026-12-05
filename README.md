# Balance farm results

Data branch: machine-written by `.github/workflows/balance-farm.yml`. Do not edit by hand.

- `latest/` the newest night: `summary.json`, `digest.md`
- `nights/<date>/` one small record per night
- `trend.jsonl` one line per night
- `state/` what the next night builds on: the search archive, measured lane costs, row snapshot

Page: https://arianna-arpg.github.io/arpg-game-world/balance/

---

# Balance farm, night of 2026-12-05

Commit [3879abc077](https://github.com/arianna-arpg/arpg-game-world/commit/3879abc077427b1cee38f76362ced1f978e95613), profile `full`. 849,742 episodes, 196.1 core-hours, 367 minutes end to end. [Run](https://github.com/arianna-arpg/arpg-game-world/actions/runs/47525183467).

## 🔴 Regressions

**Baseline `smoke` moved** on 3 gated metric(s), against the baseline of 2026-10-31:
- `ttk_parity_warrior_l5` dps_in: 5.57 → 8.77 (57%, band 45%)
- `ttk_parity_warrior_l5` life_floor_pct: 64.69 → 39.77 (39%, band 30%)
- `ttk_parity_magician_l5` life_floor_pct: 25.7 → 40.7 (58%, band 30%)
- Re-measure: `npm run sim -- baseline check --suite smoke`. If the move was intended, `baseline write` belongs in the same commit as the change.
**343 new skill × support defect(s) since last night**: `wildhunt_of_the_eternal_bough|answered_dodge|inert`, `wildhunt_of_the_eternal_bough|wrathful_edge|inert`, `espalier_briar|beckoning|inert`, `espalier_briar|unmoored|inert`, `espalier_briar|slow_burn|inert`, `espalier_briar|armor_piercing|inert`, `espalier_briar|aftershocks|inert`, `espalier_briar|seismic_march|inert`, `espalier_briar|spell_cascade|inert`, `espalier_briar|square_sigil|inert`. Forensics: `npm run sim -- matrix explain <skill> <support>`.

**⚠️ This night is incomplete: 14 planned unit(s) did not finish.** The sections below cover what ran, and the coverage table names the rest.

## Engine defects

These are bugs in the game reachable in play, not balance findings. Each stays listed until it stops happening, and only a new one turns the night red.

**The engine stopped returning.** A real client would freeze here. The farm restarted past each one, so only that episode was lost:

- `EpisodeStalled: an episode ran past its time cap`: 2 episodes, ran past its time cap (240s). First seen in `search_spar_g_1ob0m2h1sth275`, seed 967951219. <details><summary>stack and repro</summary>`runEpisode < (anonymous) < evaluateGenome < searchConfirm < cmdSearch < main < (anonymous) < run`<br>`npm run sim -- search confirm --archive farm-consolidated/archive.json --seeds 8 --night 2026-12-05 --base-seed 968934388 --shard 18/38 --minutes 95 --stall-sec 60`</details>

## What moved since last night

140 row(s) moved past their own noise and 10%. Largest first:

| row | before | after | change |
|---|---:|---:|---:|
| `skill:rootstock_bulb:L1` | 62.3 | 0 | −100% |
| `skill:nectar_censer:L1` | 97.41 | 0 | −100% |
| `skill:rootstock_bulb:L10` | 86.72 | 0 | −100% |
| `skill:nectar_censer:L10` | 131.46 | 0 | −100% |
| `skill:rootstock_bulb:L40` | 185.39 | 0 | −100% |
| `skill:nectar_censer:L40` | 302.19 | 0 | −100% |
| `skill:rootstock_bulb:L20` | 111.29 | 0 | −100% |
| `skill:nectar_censer:L20` | 169.72 | 0 | −100% |
| `skill:rootstock_bulb:L5` | 70.2 | 0 | −100% |
| `skill:nectar_censer:L5` | 108.28 | 0 | −100% |
| `skillvs:espalier_briar:molting_behemoth:L20` | 115.54 | 0 | −100% |
| `skillvs:nectar_censer:molting_behemoth:L20` | 136.65 | 0 | −100% |
| `skillvs:cambium_lash:molting_behemoth:L20` | 137.45 | 0 | −100% |
| `skillvs:rootstock_bulb:zombie:L5` | 70.05 | 0 | −100% |
| `skillvs:nectar_censer:zombie:L5` | 93.46 | 0 | −100% |
| `skillvs:pruning_shears:zombie:L5` | 18.1 | 0 | −100% |
| `skillvs:rootstock_bulb:zombie:L10` | 89.25 | 0 | −100% |
| `skillvs:nectar_censer:zombie:L10` | 118.55 | 0 | −100% |
| `skillvs:pruning_shears:zombie:L10` | 16.6 | 0 | −100% |
| `skillvs:espalier_briar:molting_behemoth:L10` | 81.97 | 0 | −100% |
| `skillvs:nectar_censer:molting_behemoth:L10` | 90.35 | 0 | −100% |
| `skillvs:seed_volley:molting_behemoth:L10` | 111.1 | 0 | −100% |
| `skillvs:cambium_lash:molting_behemoth:L10` | 82.97 | 0 | −100% |
| `skillvs:rootstock_bulb:hunting_falcon:L5` | 37.88 | 0 | −100% |
| `skillvs:espalier_briar:hunting_falcon:L5` | 85.22 | 0 | −100% |

## Top proposed numbers

Advisory. Nothing here has been applied, and each needs your sign-off. Each row re-measured the subject on dice the night had not seen, solved for a number through the real game, and verified it at common seeds. 7 outlier(s) did not hold up on fresh dice, or landed within 15% of their target, and were dropped.

| # | subject | change | metric: before → after | cohort target | verdict | guards |
|---:|---|---|---|---:|---|---|
| 1 | class `apothecary` | `skills.venom_bolt.baseDamage.chaos.0`: 6 → 15 (+1 lines, ×2.5) | kill_rate: 0 → 0.1 | 0 | moved | none moved |
| 2 | skill `shambler_horde` | `monsters.grave_shambler.explodeOnDeath`: 2.2 → 0.88 | dps_dummy: 19394.7 → 7757.9 | 4241.7 | moved, closes 77% | none moved |
| 3 | support `fire_walker` | `supports.fire_walker.mods.0.value`: 0.5 → 0.2 (+1 lines, ×0.4) | dps_dummy: 105.6 → 48.4 | 22.7 | moved, closes 69% | none moved |
| 4 | skill `starcall` | `skills.starcall.baseDamage.fire.0`: 9 → 3.6 (+3 lines, ×0.4) | dps_dummy: 285.7 → 114.3 | 86.2 | moved | none moved |
| 5 | skill `heliacal_vesper` | `skills.heliacal_vesper.baseDamage.fire.0`: 14 → 5.6 (+3 lines, ×0.4) | dps_dummy: 716.9 → 286.8 | 250 | moved | none moved |
| 6 | skill `umbral_crescent` | `skills.umbral_crescent.baseDamage.cold.0`: 13 → 5.2 (+3 lines, ×0.4) | dps_dummy: 348.6 → 139.4 | 123.9 | moved | none moved |
| 7 | skill `voltaic_orb` | `skills.voltaic_orb.baseDamage.fire.0`: 7 → 2.8 (+3 lines, ×0.4) | dps_dummy: 45.5 → 18.6 | 15.9 | moved | none moved |
| 8 | skill `hurricane` | `skills.hurricane.baseDamage.lightning.0`: 6 → 15 (+1 lines, ×2.5) | dps_dummy: 9.3 → 23.3 | 25.1 | moved | none moved |
| 9 | skill `pruning_shears` | `skills.pruning_shears.baseDamage.physical.0`: 12 → 28 (+1 lines, ×2.3) | dps_dummy: 1.8 → 4.1 | 4 | moved | none moved |
| 10 | skill `summon_rubblekin` | `skills.rubble_nudge.baseDamage.physical.0`: 4 → 10 (+1 lines, ×2.5) | dps_dummy: 7.2 → 18 | 23 | moved, closes 68% | none moved |
| 11 | skill `infernal_bombardment` | `monsters.bombard_demon.explodeOnDeath`: 1.6 → 0.83 | dps_dummy: 15828.8 → 8246 | 8173.5 | moved | none moved |
| 12 | skill `blizzard_coil` | `skills.blizzard_coil.baseDamage.cold.0`: 5 → 2.6 (+1 lines, ×0.52) | dps_dummy: 172.9 → 89.9 | 89.9 | moved | none moved |
| 13 | skill `gale_lash` | `skills.gale_lash.baseDamage.physical.0`: 9 → 17 (+1 lines, ×1.9) | dps_dummy: 18.3 → 34.7 | 35 | moved | none moved |
| 14 | support `sundering_flight` | `supports.sundering_flight.fissureTrail.damageScale`: 0.4 → 0.16 | dps_dummy: 115.1 → 69.5 | 40.8 | moved, closes 61% | none moved |
| 15 | skill `faultbreak` | `skills.faultbreak.baseDamage.physical.0`: 14 → 5.6 (+1 lines, ×0.4) | dps_dummy: 277.9 → 173.5 | 115.7 | moved, closes 64% | none moved |

<details><summary>Repro commands</summary>

1. `npm run sim -- whatif --knob 'skills.venom_bolt.baseDamage*2.5' --scenarios pressure:apothecary:40 --seeds 30 --base-seed 2605382413`. Same change at other bands: `pressure:apothecary:5` 0.4→0.5, `pressure:apothecary:10` 0.2→0.3, `pressure:apothecary:20` 0.1→0.2
2. `npm run sim -- whatif --knob 'monsters.grave_shambler.explodeOnDeath*0.4' --scenarios skill:shambler_horde:40 --seeds 30 --base-seed 2605382413`. Other dials on this metric (elasticity): cooldown -0.71, useTime -0.36. Same change at other bands: `skill:shambler_horde:5` 257.8→103.1, `skill:shambler_horde:10` 768.4→307.4, `skill:shambler_horde:20` 3055.9→1222.4
3. `npm run sim -- whatif --knob 'supports.fire_walker.mods*0.4' --scenarios socketed:riftstorm:fire_walker:20 --seeds 30 --base-seed 2605382413`
4. `npm run sim -- whatif --knob 'skills.starcall.baseDamage*0.4' --scenarios skill:starcall:40 --seeds 30 --base-seed 2605382413`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.78, useTime -0.09. Same change at other bands: `skill:starcall:5` 138.6→55.4, `skill:starcall:10` 162.8→65.1, `skill:starcall:20` 199→79.6
5. `npm run sim -- whatif --knob 'skills.heliacal_vesper.baseDamage*0.4' --scenarios skill:heliacal_vesper:40 --seeds 30 --base-seed 2605382413`. Other dials on this metric (elasticity): baseDamage 1, manaCost -0.53, useTime -0.37. Same change at other bands: `skill:heliacal_vesper:5` 200.4→80.2, `skill:heliacal_vesper:10` 262.8→105.1, `skill:heliacal_vesper:20` 372.5→149
6. `npm run sim -- whatif --knob 'skills.umbral_crescent.baseDamage*0.4' --scenarios skill:umbral_crescent:10 --seeds 30 --base-seed 2605382413`. Other dials on this metric (elasticity): manaCost -1.18, baseDamage 1. Same change at other bands: `skill:umbral_crescent:5` 266.3→106.5, `skill:umbral_crescent:20` 504.5→201.8, `skill:umbral_crescent:40` 931.6→372.6
7. `npm run sim -- whatif --knob 'skills.voltaic_orb.baseDamage*0.4' --scenarios skill:voltaic_orb:5 --seeds 30 --base-seed 2605382413`. Other dials on this metric (elasticity): baseDamage 0.99, cooldown -0.82, useTime -0.06. Same change at other bands: `skill:voltaic_orb:10` 50.9→20.7, `skill:voltaic_orb:20` 59.1→23.9, `skill:voltaic_orb:40` 78.1→31.4
8. `npm run sim -- whatif --knob 'skills.hurricane.baseDamage*2.5' --scenarios skill:hurricane:5 --seeds 30 --base-seed 2605382413`. Other dials on this metric (elasticity): baseDamage 1. Same change at other bands: `skill:hurricane:10` 10.6→26.4, `skill:hurricane:20` 12.3→30.6, `skill:hurricane:40` 16.2→40.5
9. `npm run sim -- whatif --knob 'skills.pruning_shears.baseDamage*2.3' --scenarios skill:pruning_shears:10 --seeds 30 --base-seed 2605382413`. Other dials on this metric (elasticity): cooldown -1.34, baseDamage 1. Same change at other bands: `skill:pruning_shears:5` 1.5→3.5, `skill:pruning_shears:20` 2.1→4.8, `skill:pruning_shears:40` 4.4→10.1
10. `npm run sim -- whatif --knob 'skills.rubble_nudge.baseDamage*2.5' --scenarios skill:summon_rubblekin:10 --seeds 30 --base-seed 2605382413`. Same change at other bands: `skill:summon_rubblekin:5` 3.6→9.1, `skill:summon_rubblekin:20` 11.9→29.8, `skill:summon_rubblekin:40` 30.9→77.1
11. `npm run sim -- whatif --knob 'monsters.bombard_demon.explodeOnDeath*0.52' --scenarios skill:infernal_bombardment:40 --seeds 30 --base-seed 2605382413`. Other dials on this metric (elasticity): cooldown -0.81. Same change at other bands: `skill:infernal_bombardment:5` 237.6→125.3, `skill:infernal_bombardment:10` 680→356.6, `skill:infernal_bombardment:20` 2612.5→1363.8
12. `npm run sim -- whatif --knob 'skills.blizzard_coil.baseDamage*0.52' --scenarios skill:blizzard_coil:5 --seeds 30 --base-seed 2605382413`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.49, manaCost -0.35. Same change at other bands: `skill:blizzard_coil:10` 194.5→101.1, `skill:blizzard_coil:20` 225.6→117.3, `skill:blizzard_coil:40` 298.3→155.1
13. `npm run sim -- whatif --knob 'skills.gale_lash.baseDamage*1.9' --scenarios skill:gale_lash:5 --seeds 30 --base-seed 2605382413`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.92. Same change at other bands: `skill:gale_lash:10` 22→41.9, `skill:gale_lash:20` 27.5→52.3, `skill:gale_lash:40` 40.1→76.2
14. `npm run sim -- whatif --knob 'supports.sundering_flight.fissureTrail.damageScale*0.4' --scenarios socketed:ice_spear:sundering_flight:20 --seeds 30 --base-seed 2605382413`
15. `npm run sim -- whatif --knob 'skills.faultbreak.baseDamage*0.4' --scenarios skill:faultbreak:40 --seeds 30 --base-seed 2605382413`. Other dials on this metric (elasticity): cooldown -0.68, baseDamage 0.63, useTime -0.18. Same change at other bands: `skill:faultbreak:5` 160.1→99.9, `skill:faultbreak:10` 179.9→112.3, `skill:faultbreak:20` 209.6→130.8

Run from commit `3879abc077427b1cee38f76362ced1f978e95613`.
</details>

Too noisy to call: class `firebrand`, class `sharper`, class `beguiler`. The solved number moved each by less than its own seed-to-seed spread, so these need a calmer rig or more seeds before they mean anything.

### Combinations that run away

Confirmed on fresh dice at 20 times or more what their parts predict. A number this far out usually means damage feeding itself, so no single number fixes it: each needs a call on whether the feedback should be bounded.

- `class:resonator + support:seismic_march + primary:grit_stance + support:unleash`: measured 8.2e+8 damage per second, its parts predict 17337.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZmxlZXRmb290Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjo4Njk3ODg1MTcsInVuaXF1ZXMiOnsiYmVsdCI6InBhbGVfYmFyZ2FpbiIsInJpbmcxIjoiY29hbF9yZW1lbWJlcmVkIn19:spar --seeds 30 --base-seed 2605382413`</details>
- `class:berserker + unique:cinderstep + support:seismic_march + primary:orbital_blades`: measured 3606837.3 damage per second, its parts predict 81282.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoib3JiaXRhbF9ibGFkZXMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJyaW5naW5nX3JlcG9ydCIsImNhc3Rfb25fb3ZlcmNoYXJnZSJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJmbG93YnJlYWtlciIsInRob3VnaHRidXJuIl19LHsiaWQiOiJyZXB1bHNvcl9iZWFjb24iLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImZsZWV0Zm9vdCIsInBvbHlwaG9ueSJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6IndhcmQiLCJnZWFyIjoicmFyZSIsImdzIjo4Njk3ODg1MTcsInVuaXF1ZXMiOnsiYm9vdHMiOiJjaW5kZXJzdGVwIiwiZ2xvdmVzIjoiZ2FsZXdyaWdodHMifX0:spar --seeds 30 --base-seed 2605382413`</details>
- `class:apothecary + unique:cindervigil + support:unleash + support:seismic_march`: measured 128343.8 damage per second, its parts predict 2936.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJhcG90aGVjYXJ5IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJzcGVudGJhbmUiLCJzdG9yZWRfdmVyZGljdCIsIm1lYXN1cmVkX2JsYWRlIiwic2xvd19icmV3Il19LHsiaWQiOiJkZXZvdXJpbmdfc3dhcm0iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJxdWlldF9oYW5kIiwiZWZmaWNpZW5jeSJdfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJub25lIiwiZ2VhciI6InJhcmUiLCJncyI6MzE0NTExMDksInVuaXF1ZXMiOnsiaGVsbWV0IjoiY2luZGVydmlnaWwiLCJyaW5nMSI6InNoYXJlZF9jdXAifX0:spar --seeds 30 --base-seed 2605382413`</details>
- `class:runeweaver + support:phantasmal_echo + support:summon_phantasm + support:ignite_chance`: measured 3785 damage per second, its parts predict 62.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJydW5ld2VhdmVyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoiZGV0b25hdGVfbWluZXMiLCJyYXJpdHkiOiJtYWdpYyJ9LHsiaWQiOiJib2lsX292ZXIiLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsic3VtbW9uX3BoYW50YXNtIiwiaWduaXRlX2NoYW5jZSIsInBoYW50YXNtYWxfZWNobyJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibGlmZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjE0NTg3NTAxOTN9:spar --seeds 30 --base-seed 2605382413`</details>
- `class:hivecaller + support:afterspray + support:crowd_favor + unique:gleaners_crown`: measured 333.8 damage per second, its parts predict 3.2. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJoaXZlY2FsbGVyIiwibHZsIjoxMCwic2tpbGxzIjpbeyJpZCI6InJhaXNlX3NwZWN0cmUiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiZ2F0aGVyZWRfY2FzdGluZyIsInB5cmVfbGVnaW9uIl19LHsiaWQiOiJsb29zZV9tYXJyb3dncnVicyIsInJhcml0eSI6Im1hZ2ljIiwib3ZlciI6MX0seyJpZCI6ImRlY295IiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbInNsb3dfbWF0Y2giLCJ3aWxkX2FiYW5kb24iLCJhZnRlcnNwcmF5Il0sImxpbWIiOjB9LHsiaWQiOiJtaXJlc3B1bWUiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiY3Jvd2RfZmF2b3IiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJub25lIiwiZ2VhciI6InJhcmUiLCJncyI6NjEzODQ2OTk3LCJ1bmlxdWVzIjp7ImhlbG1ldCI6ImdsZWFuZXJzX2Nyb3duIn19:spar --seeds 30 --base-seed 2605382413`</details>
- `class:summoner + unique:cinderstep + support:afterspray + support:lingering`: measured 129.6 damage per second, its parts predict 2.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzdW1tb25lciIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJkZXRvbmF0ZV9taW5lcyIsInJhcml0eSI6InJhcmUifSx7ImlkIjoia2luZGxlX3dpY2siLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJsaW5nZXJpbmciXX0seyJpZCI6InNoYWRvd19zdGVwIiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbIm1vbm9saXRoIiwiYWZ0ZXJzcHJheSJdLCJsaW1iIjowfSx7ImlkIjoiZmxhc2hfZnJlZXplIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Mn1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJldmFzaW9uIiwiZ2VhciI6InJhcmUiLCJncyI6MTYyMjgzNjE3OCwidW5pcXVlcyI6eyJib290cyI6ImNpbmRlcnN0ZXAiLCJyaW5nMiI6InNoYXJlZF9jdXAifX0:spar --seeds 30 --base-seed 2605382413`</details>
- `class:chronomancer + primary:purity_of_fire + support:overflow_reservoir + support:teeming_vein`: measured 117.8 damage per second, its parts predict 5.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJjaHJvbm9tYW5jZXIiLCJsdmwiOjEwLCJza2lsbHMiOlt7ImlkIjoicHVyaXR5X29mX2ZpcmUiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiYWxhY3JpdHkiLCJwbHVzX2ZpcmUiLCJvdmVyZmxvd19yZXNlcnZvaXIiXX0seyJpZCI6ImZ1bG1pbmF0ZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInRlZW1pbmdfdmVpbiIsInNlcmVuZV9wb3dlciIsInVwcm9vdGVyIl19LHsiaWQiOiJleHBvc2Vfd2Vha25lc3MiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJsaW1iIjowfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJub25lIiwiZ2VhciI6InJhcmUiLCJncyI6MTY0MzU1MjE1NywidW5pcXVlcyI6eyJyaW5nMSI6InNsb3dtYXRjaF9jb2lsIn19:spar --seeds 30 --base-seed 2605382413`</details>

### Flagged for your decision

The numbers an author would reach for did not move these enough. They are not proposals: each needs a call on whether the mechanic is right, and none has been touched.

- monster_threat `grave_shambler`: The numbers an author would reach for barely move this: monsterDamage.grave_shambler.all ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- skill `surgical_strike`: The numbers an author would reach for barely move this: skills.surgical_strike.baseDamage ×2.5 closes 8%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- support `orbital_sweep`: The numbers an author would reach for barely move this: supports.orbital_sweep.mods[stat=damage].value ×2.5 closes 4%; supports.orbital_sweep.mods ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `es_flat_global`: The numbers an author would reach for barely move this: affixes.es_flat_global.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `necromancer`: The numbers an author would reach for barely move this: skills.poison_nova.baseDamage ×0.4 closes 7%; skills.despair.baseDamage ×1 closes 0%; skills.poison_nova.baseDamage & skills.despair.baseDamage ×0.4 closes 7%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `evasion_pct_global`: The numbers an author would reach for barely move this: affixes.evasion_pct_global.tiers.*.ranges ×2.5 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `ailment_magnitude`: The numbers an author would reach for barely move this: affixes.ailment_magnitude.tiers.*.ranges ×2.5 closes 4%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `dmg_leyden`: The numbers an author would reach for barely move this: affixes.dmg_leyden.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `gauge_ward100_spell`: The numbers an author would reach for barely move this: affixes.gauge_ward100_spell.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `dmg_minion`: The numbers an author would reach for barely move this: affixes.dmg_minion.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.

## Outliers

430 rows sit far from their cohort (log-scale median and MAD, z ≥ 3 and a ratio past 1.8× or 0.55×), 31 of them new tonight. Warned rows and zero rows never enter a cohort.

| | kind | subject | metric | value | cohort median | ratio | z | cohort |
|---|---|---|---|---:|---:|---:|---:|---|
|  | support | `orbital_sweep` | output_multiplier | 0.2 | 1 | 0.17× | -30.9 | supports · effective hosts |
|  | support | `fire_walker` | output_multiplier | 4.7 | 1 | 4.54× | 26.8 | supports · effective hosts |
|  | support | `sundering_flight` | output_multiplier | 3.1 | 1 | 2.99× | 19.4 | supports · effective hosts |
|  | support | `austerity` | output_multiplier | 0.5 | 1 | 0.48× | -13.1 | supports · effective hosts |
|  | monster_threat | `brood_matron` | dps_in | 0 | 17 | 0× | -12.7 | L25 · magician · body |
|  | affix | `apply_poison` | dps_out | 164.2 | 83.8 | 11.62× | 12.4 | L20 · warrior · affix output |
|  | monster_threat | `altar_taper` | dps_in | 0 | 17 | 0× | -12 | L25 · magician · body |
|  | support | `septic_bargain` | output_multiplier | 0.6 | 1 | 0.53× | -11.1 | supports · effective hosts |
|  | affix | `hybrid_armor_life` | dps_out | 145.1 | 153.6 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `hybrid_armor_poise` | dps_out | 77 | 83.8 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `ailment_magnitude` | dps_out | 139.7 | 148.7 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `proc_vaporize` | dps_out | 70.1 | 73.4 | 0.13× | -10.5 | L20 · warrior · affix output |
| 🆕 | affix | `mana_regen` | dps_out | 78 | 83.8 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `proc_shatterplate` | dps_out | 78 | 83.8 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `gloam_shroud` | dps_out | 77.7 | 83.8 | 0.13× | -10.5 | L20 · warrior · affix output |
| 🆕 | affix | `poise_recovery` | dps_out | 78 | 83.8 | 0.13× | -10.5 | L20 · warrior · affix output |
| 🆕 | affix | `life_regen` | dps_out | 78 | 83.8 | 0.13× | -10.5 | L20 · warrior · affix output |
| 🆕 | affix | `proc_gutterglow` | dps_out | 78 | 83.8 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `sinter_slag` | dps_out | 146.3 | 153.6 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `hybrid_armor_dot` | dps_out | 146.3 | 153.6 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `armor_flat` | dps_out | 145.1 | 153.6 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `armor_pct` | dps_out | 145.1 | 153.6 | 0.13× | -10.5 | L20 · warrior · affix output |
| 🆕 | affix | `dmg_fire` | dps_out | 144.1 | 153.6 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `attr_dexterity` | dps_out | 78 | 83.8 | 0.13× | -10.5 | L20 · warrior · affix output |
|  | affix | `area_avoidance` | dps_out | 145.1 | 153.6 | 0.13× | -10.5 | L20 · warrior · affix output |

<details><summary>Re-measure any of these</summary>

- orbital_sweep: `npm run sim -- run --refs socketed:hundred_palm_nirvana:orbital_sweep:20 --seeds 10`
- fire_walker: `npm run sim -- run --refs socketed:riftstorm:fire_walker:20 --seeds 10`
- sundering_flight: `npm run sim -- run --refs socketed:ice_spear:sundering_flight:20 --seeds 10`
- austerity: `npm run sim -- run --refs socketed:starfall_shard:austerity:20 --seeds 10`
- brood_matron: `npm run sim -- run --refs threat:starter_magician_l25:brood_matron:25 --seeds 10`
- apply_poison: `npm run sim -- run --refs affix:warrior:20:helmet:apply_poison:10397677:spar --seeds 10`
- altar_taper: `npm run sim -- run --refs threat:starter_magician_l25:altar_taper:25 --seeds 10`
- septic_bargain: `npm run sim -- run --refs socketed:grand_syzygy_eclipse:septic_bargain:20 --seeds 10`
- hybrid_armor_life: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_life:5352222:spar --seeds 10`
- hybrid_armor_poise: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_poise:10397677:spar --seeds 10`
- ailment_magnitude: `npm run sim -- run --refs affix:warrior:20:amulet:ailment_magnitude:10397677:spar --seeds 10`
- proc_vaporize: `npm run sim -- run --refs affix:warrior:20:gloves:proc_vaporize:5352222:spar --seeds 10`
- mana_regen: `npm run sim -- run --refs affix:warrior:20:helmet:mana_regen:10397677:spar --seeds 10`
- proc_shatterplate: `npm run sim -- run --refs affix:warrior:20:helmet:proc_shatterplate:10397677:spar --seeds 10`
- gloam_shroud: `npm run sim -- run --refs affix:warrior:20:helmet:gloam_shroud:10397677:spar --seeds 10`
- poise_recovery: `npm run sim -- run --refs affix:warrior:20:helmet:poise_recovery:10397677:spar --seeds 10`
- life_regen: `npm run sim -- run --refs affix:warrior:20:helmet:life_regen:10397677:spar --seeds 10`
- proc_gutterglow: `npm run sim -- run --refs affix:warrior:20:helmet:proc_gutterglow:10397677:spar --seeds 10`
- sinter_slag: `npm run sim -- run --refs affix:warrior:20:helmet:sinter_slag:5352222:spar --seeds 10`
- hybrid_armor_dot: `npm run sim -- run --refs affix:warrior:20:helmet:hybrid_armor_dot:10397677:spar --seeds 10`
- armor_flat: `npm run sim -- run --refs affix:warrior:20:helmet:armor_flat:10397677:spar --seeds 10`
- armor_pct: `npm run sim -- run --refs affix:warrior:20:helmet:armor_pct:10397677:spar --seeds 10`
- dmg_fire: `npm run sim -- run --refs affix:warrior:20:helmet:dmg_fire:10397677:spar --seeds 10`
- attr_dexterity: `npm run sim -- run --refs affix:warrior:20:helmet:attr_dexterity:10397677:spar --seeds 10`
- area_avoidance: `npm run sim -- run --refs affix:warrior:20:helmet:area_avoidance:10397677:spar --seeds 10`

</details>

## Build search

35,268 candidates tonight (8,899 refused by the real gates), 2,957,384 over 37 night(s). The archive holds 1439 elite rows; 1424 were re-measured on this commit and 1 no longer pass the gates. Tried so far in a legal build: 39 of 39 classes, 740 of 740 primarys, 768 of 768 skills, 542 of 542 supports, 61 of 61 uniques.

| band | objective | build (top factors) | value | × band median | repro |
|---|---|---|---:|---:|---|
| L5 | offense | `class:magician` `off:crit` `def:evasion` `gear:rare` `skill:squall_rune` | 194851.6 | 5395.7× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6InNxdWFsbF9ydW5lIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJhdF90aGVfYnJpbmsiXX0seyJpZCI6InN0b3JtYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInRlbXBlc3RfcmFuZ2UiLCJzcXVhcmVfc2lnaWwiXX0seyJpZCI6ImVtYmVyYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImZyYWdtZW50YXRpb24iLCJhY2NlbGVyYW5kbyIsImJsb29kX3RvbGwiXX0seyJpZCI6ImljZV9zaGFyZHMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmb3JraW5nIiwibW91bnRpbmdfZnJlbnp5IiwicGFydGluZ19qdWRnZW1lbnQiLCJzdW5kZXJpbmdfZmxpZ2h0Il19XSwib2ZmIjoiY3JpdCIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjo0NjU3OTk2MDcsInVuaXF1ZXMiOnsiZ2xvdmVzIjoidGl0YW5zX2dyYXNwIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 787001597`</details> |
| L5 | offense | `class:magician` `off:crit` `def:none` `gear:rare` `skill:creeping_frost` | 188356 | 5215.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6ImNyZWVwaW5nX2Zyb3N0IiwicmFyaXR5IjoibWFnaWMifSx7ImlkIjoic3Rvcm1iaW5kIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsidGVtcGVzdF9yYW5nZSIsInNxdWFyZV9zaWdpbCJdfSx7ImlkIjoiZW1iZXJiaW5kIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiZnJhZ21lbnRhdGlvbiIsImFjY2VsZXJhbmRvIiwiYmxvb2RfdG9sbCJdfSx7ImlkIjoiaWNlX3NoYXJkcyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImZvcmtpbmciLCJtb3VudGluZ19mcmVuenkiLCJwYXJ0aW5nX2p1ZGdlbWVudCIsInN1bmRlcmluZ19mbGlnaHQiXX1dLCJvZmYiOiJjcml0IiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjQ2NTc5OTYwNywidW5pcXVlcyI6eyJnbG92ZXMiOiJ0aXRhbnNfZ3Jhc3AiLCJyaW5nMSI6ImVtYmVyYnJhbmQifX0 --seeds 8 --base-seed 787001597`</details> |
| L5 | clear | `class:flagellant` `off:crit` `def:armor` `gear:rare` `skill:doom_bell` | 2.7 | 11.7× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmbGFnZWxsYW50IiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ3aWxkX2FiYW5kb24iLCJjcm93ZF9mYXZvciJdfSx7ImlkIjoidHJhbnNncmVzc2lvbiIsInJhcml0eSI6Im1hZ2ljIn1dLCJvZmYiOiJjcml0IiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjo5MzI2MjM3MjF9 --seeds 8 --base-seed 1816202351`</details> |
| L5 | clear | `class:runeweaver` `off:crit` `def:armor` `gear:rare` `skill:lifedrain` | 2.7 | 11.6× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJydW5ld2VhdmVyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoibGlmZWRyYWluIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ2aWN0b3JzX3RlbXBvIiwiYWNjZWxlcmF0ZWQiXX0seyJpZCI6ImJlY2tvbl9wYWxld2lzcHMiLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsibW91bnRpbmdfZnJlbnp5Il19LHsiaWQiOiJzaGF0dGVyY2hvcmQiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbInJlc291bmRpbmdfZWNobyIsImNhc2NhZGUiXSwibGltYiI6MX1dLCJvZmYiOiJjcml0IiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjoxOTgwMDI0NDY5LCJ1bmlxdWVzIjp7ImFtdWxldCI6InN0b3JtY2FsbCJ9fQ --seeds 8 --base-seed 2844528187`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:gather_the_dead` | 96901.6 | 2025.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJnYXRoZXJfdGhlX2RlYWQiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiY29ycHNlX3dhZ29uIiwiaGl2ZWJvcm4iXX0seyJpZCI6InN1bW1vbl9zY2FyZWNyb3ciLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ0aXRhbmljIiwiYWxhY3JpdHkiLCJzbGlwc3RyZWFtIl19LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJkZXNwZXJhdGlvbiJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTgyOTU0NzkyNiwidW5pcXVlcyI6eyJjaGVzdCI6InRoZV91bm1vdmVkIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 744448082`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:purity_of_fire` | 89972.5 | 1880.5× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJwdXJpdHlfb2ZfZmlyZSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJ3YXJkaW5nX2ZsZXNoIl19LHsiaWQiOiJzdW1tb25fc2NhcmVjcm93IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsidGl0YW5pYyIsImFsYWNyaXR5Iiwic2xpcHN0cmVhbSJdfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZGVzcGVyYXRpb24iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjE4Mjk1NDc5MjYsInVuaXF1ZXMiOnsiY2hlc3QiOiJ0aGVfdW5tb3ZlZCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ --seeds 8 --base-seed 744448082`</details> |
| L10 | clear | `class:skald` `off:damage` `def:armor` `gear:rare` `skill:geyser_step` | 6 | 25.2× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJza2FsZCIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJnZXlzZXJfc3RlcCIsInJhcml0eSI6InJhcmUifSx7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsibWVhc3VyZWRfYmxhZGUiXX0seyJpZCI6ImtlZW5pbmdfc2hyaWVrIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsic3F1YXJlX3NpZ2lsIiwidGltZV9mdXNlIl19LHsiaWQiOiJmdXJvciIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInBvdGVuY3kiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjEwMzU5ODMwNTd9 --seeds 8 --base-seed 737920737`</details> |
| L10 | clear | `class:skald` `off:damage` `def:evasion` `gear:rare` `skill:thundermark` | 6 | 25.2× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJza2FsZCIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJ0aHVuZGVybWFyayIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJhdXN0ZXJpdHkiLCJzbG93X21hdGNoIiwiZXBoZW1lcmFsIl19LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJtZWFzdXJlZF9ibGFkZSJdfSx7ImlkIjoiaG9uZXlkZXdfbHVyZSIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsidXByb290ZXIiLCJ3cmFpdGhfcGFzc2FnZSJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjoxNDgyNzQzNTI1fQ --seeds 8 --base-seed 737920737`</details> |
| L20 | offense | `class:sentinel` `off:damage` `def:evasion` `gear:rare` `skill:head_of_steam` | 580114.4 | 10517.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJzZW50aW5lbCIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJoZWFkX29mX3N0ZWFtIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsic2xvd19idXJuIiwiYWNjZWxlcmF0ZWQiLCJlZmZpY2llbmN5Il19LHsiaWQiOiJ2ZW5vbV9ib2x0IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Mn0seyJpZCI6InN1bW1vbl9ib25lX2dvbGVtIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbInN0ZWFkeV9uZXJ2ZSIsIm1hcnJvd2JvdW5kX3ZpZ29yIiwidmlvbGVudF9hcnJpdmFsIl0sImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJvdmVyY2hhcmdlIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjgyNDY2NzQ5OSwidW5pcXVlcyI6eyJhbXVsZXQiOiJtb3VybmluZ19iZWxsIiwiaGVsbWV0IjoiY2luZGVydmlnaWwifX0 --seeds 8 --base-seed 1449985530`</details> |
| L20 | offense | `class:guardian` `off:damage` `def:ward` `gear:rare` `skill:combustion_strike` | 526335.2 | 9542.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJndWFyZGlhbiIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJjb21idXN0aW9uX3N0cmlrZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNyb3dkX2Zhdm9yIiwic2hvY2tfY2hhbmNlIiwiY2FzY2FkZSJdfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIiwidGl0YW5pYyIsInBvbHlwaG9ueSJdLCJsaW1iIjowfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZW50cm9waWNfYmxvb20iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTY0NjI1NDAxMiwidW5pcXVlcyI6eyJoZWxtZXQiOiJncmF2ZWJsb29tIn19 --seeds 8 --base-seed 2645147874`</details> |
| L20 | clear | `class:juggernaut` `off:speed` `def:none` `gear:rare` `skill:doom_bell` | 6 | 22.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNoYXR0ZXJnbGFzcyJdfSx7ImlkIjoiYmVja29uX3BhbGV3aXNwcyIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJtb3VudGluZ19mcmVuenkiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfSx7ImlkIjoiY29uc2VjcmF0aW9uIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsibWFkZGVuaW5nX21pYXNtYSIsImF1c3Rlcml0eSJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMDc0MjAxNzl9 --seeds 8 --base-seed 364810438`</details> |
| L20 | clear | `class:juggernaut` `off:speed` `def:none` `gear:rare` `skill:doom_bell` | 6 | 22.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNoYXR0ZXJnbGFzcyJdfSx7ImlkIjoiYmVja29uX3BhbGV3aXNwcyIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJtb3VudGluZ19mcmVuenkiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfSx7ImlkIjoiY29uc2VjcmF0aW9uIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsibWFkZGVuaW5nX21pYXNtYSIsImF1c3Rlcml0eSJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMDc0MjAxNzksInVuaXF1ZXMiOnsiYW11bGV0Ijoicm91bmRlbGF5In19 --seeds 8 --base-seed 364810438`</details> |
| L40 | offense | `class:warrior` `off:damage` `def:ward` `gear:rare` `skill:mark` | 984697.9 | 6441.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJ3YXJyaW9yIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyfSx7ImlkIjoibGl2aW5nX2JhcnJhZ2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIl0sImxpbWIiOjF9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJkZXNwZXJhdGlvbiJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6IndhcmQiLCJnZWFyIjoicmFyZSIsImdzIjoxMTE4NTExMjY3fQ --seeds 8 --base-seed 3979052622`</details> |
| L40 | offense | `class:falconer` `off:speed` `def:armor` `gear:rare` `skill:mark` | 971713 | 6356.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmYWxjb25lciIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJtYXJrIiwicmFyaXR5IjoibGVnZW5kYXJ5In0seyJpZCI6InN0b3JtX2NhbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJyZW1uYW50X2NvbmR1aXQiLCJ1bWJyYWxfcG93ZXIiLCJzdGF0aWNfYnVpbGR1cCIsInNhbmN0YWxfY2F1dGVyeSJdLCJsaW1iIjowfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIl0sImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJjcmVzY2VuZG8iXX1dLCJvZmYiOiJzcGVlZCIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTk2NDI3NzgwLCJ1bmlxdWVzIjp7ImNoZXN0IjoiZHVlbGlzdHNfbGVkZ2VyIiwicmluZzEiOiJzaGFyZWRfY3VwIn19 --seeds 8 --base-seed 1435136395`</details> |
| L40 | clear | `class:sorcerer` `off:damage` `def:evasion` `gear:rare` `skill:turnwise_hex` | 6 | 20.5× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJzb3JjZXJlciIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJ0dXJud2lzZV9oZXgiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJsaW1icmVhdmVyIiwiYXBvdGhlb3NpcyIsImNhc3Rfb25faGlnaF9yb2xsIl19LHsiaWQiOiJsYXN0X3JpdGUiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJzbG93X2JyZXciLCJyZWdpY2lkZSIsInJhdmVuaW5nIl19LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkifSx7ImlkIjoic3RhcmZhbGxfc2hhcmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwiZGVzcGVyYXRlX21lYXN1cmVzIiwidW50b3VjaGVkX21pZ2h0Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjU2Nzc4NzU1NCwidW5pcXVlcyI6eyJiZWx0IjoiYmVsbF9vZl90aGVfYnJlYWNoIiwiaGVsbWV0IjoiaGFsb19uaW50aF9jaG9pciJ9fQ --seeds 8 --base-seed 1291927306`</details> |
| L40 | clear | `class:sentinel` `off:speed` `def:none` `gear:rare` `skill:oblation_of_life` | 6 | 20.5× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJzZW50aW5lbCIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJvYmxhdGlvbl9vZl9saWZlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsibGluZ2VyaW5nIl19LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjE2MzA5MjQyMDIsInVuaXF1ZXMiOnsiY2hlc3QiOiJncm91bmRlZF9sYXR0aWNlIn19 --seeds 8 --base-seed 1449985530`</details> |

Playstyles at L5, best build found per style against the band's median style (50 styles): strongest `area · physical` 213424.9 (4.07×), `projectile · physical` 196184.6 (3.74×), `projectile · fire` 157224.9 (2.99×), `area · lightning` 120945.1 (2.3×); weakest `target · chaos` 16737.6 (0.32×), `construct · cold` 24088.3 (0.46×), `melee · cold` 25501.2 (0.49×), `court · cold` 25808.6 (0.49×).

Playstyles at L10, best build found per style against the band's median style (50 styles): strongest `mark · physical` 200388.2 (1.9×), `area · fire` 184203 (1.74×), `mark · lightning` 171206 (1.62×), `projectile · fire` 169296.3 (1.6×); weakest `target · chaos` 48480.4 (0.46×), `melee · chaos` 52176.8 (0.49×), `mark · chaos` 52660.8 (0.5×), `detonate · lightning` 69216.7 (0.66×).

Playstyles at L20, best build found per style against the band's median style (50 styles): strongest `melee · lightning` 994725.6 (1.7×), `projectile · fire` 937671.1 (1.61×), `projectile · lightning` 935798.9 (1.6×), `area · fire` 883281.8 (1.51×); weakest `detonate · lightning` 255369.1 (0.44×), `mark · lightning` 306828.1 (0.53×), `construct · physical` 331364.9 (0.57×), `court · chaos` 364357 (0.62×).

Playstyles at L40, best build found per style against the band's median style (50 styles): strongest `target · chaos` 995957.3 (1.07×), `self · lightning` 993833.3 (1.06×), `area · lightning` 993094 (1.06×), `detonate · fire` 992454 (1.06×); weakest `court · lightning` 633524.8 (0.68×), `target · lightning` 688189.9 (0.74×), `mark · fire` 716326.5 (0.77×), `aura · physical` 738358.5 (0.79×).

Main effects at L5 over 3321 rows: strongest `limb:summon_bone_golem#0` 34.96×, `skill:grasping_chasm` 20.78×, `limb:summon_bone_golem#1` 16.49×, `skill:ice_shards` 9.29×, `skill:emberbind` 6.6×; weakest `limb:warp#0` 0.11×, `limb:war_chant#1` 0.13×, `skill:summon_bone_golem` 0.15×, `limb:shadow_step#1` 0.16×, `support:point_blank` 0.18×.

Main effects at L10 over 5206 rows: strongest `skill:grasping_chasm` 43.23×, `skill:ice_shards` 17.29×, `limb:summon_bone_golem#0` 9.31×, `limb:quiet_step#0` 8.66×, `skill:emberbind` 8.27×; weakest `skill:quiet_step` 0.1×, `limb:decoy#0` 0.13×, `skill:flash_freeze` 0.15×, `limb:shadow_step#0` 0.16×, `skill:infinite_slashes` 0.18×.

Main effects at L20 over 6659 rows: strongest `limb:stone_rampart#1` 41.26×, `limb:summon_bone_golem#0` 40.46×, `limb:summon_bone_golem#1` 38.85×, `skill:grasping_chasm` 16.45×, `skill:shambler_horde` 15.56×; weakest `skill:stone_rampart` 0.06×, `limb:war_chant#1` 0.12×, `primary:transfusion` 0.14×, `skill:haymaker` 0.15×, `skill:form_of_the_hawk` 0.15×.

Main effects at L40 over 6969 rows: strongest `limb:summon_bone_golem#0` 58.31×, `skill:ice_shards` 34.3×, `limb:summon_bone_golem#1` 30.45×, `limb:shambler_horde#1` 27.87×, `skill:domesday_chancery` 21.21×; weakest `primary:summon_bone_golem` 0.02×, `limb:war_chant#0` 0.05×, `limb:war_chant#1` 0.05×, `limb:beguile#1` 0.16×, `skill:loose_marrowgrubs` 0.18×.

**Other combinations far off the sum of their parts**, confirmed on fresh dice (18 tried):

- `class:apothecary + support:unleash + support:slow_match + support:crowd_favor`: measured 0.5, its parts predict 41.4. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJhcG90aGVjYXJ5IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImZsYW1lX2ltYnVlbWVudCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInVubGVhc2giLCJleHRlcm1pbmF0b3IiLCJyYXZlbmluZyIsImN1dHRocm9hdCJdfSx7ImlkIjoiZXhwb3NlX3dlYWtuZXNzIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJ0aW1lX2Z1c2UiLCJzcGlyaXRfdG90ZW0iXSwibGltYiI6MH0seyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiZGVsaWJlcmF0ZV9ydWluIiwiZGVlcF9yZXNlcnZlcyIsImNyb3dkX2Zhdm9yIl19LHsiaWQiOiJpbXBlcmlvdXNfYmFycmFnZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImJsb29kX3ByaWNlIiwidGV0aGVyZWRfb3JiaXQiLCJhZGRsaW5nIiwic2xvd19tYXRjaCJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImxpZmUiLCJnZWFyIjoicmFyZSIsImdzIjoyNTc0MDU1NzksInVuaXF1ZXMiOnsiY2hlc3QiOiJob2xsb3dfc292ZXJlaWduIn19:spar --seeds 30 --base-seed 2605382413`</details>
- `class:runeweaver + support:bulwark_shards + support:no_mans_land + unique:aegis_of_the_drowned`: measured 5.1, its parts predict 0.4. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJydW5ld2VhdmVyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoiaWduaXRlIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJzbG93X2JyZXciLCJidWx3YXJrX3NoYXJkcyJdLCJsaW1iIjoxfSx7ImlkIjoiYmVja29uX3BhbGV3aXNwcyIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsid2VhdGhlcnZhbmUiXX0seyJpZCI6ImFsYXJtX3JlZWsiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbIm5vX21hbnNfbGFuZCIsIndyYWl0aF9wYXNzYWdlIl19XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJub25lIiwiZ2VhciI6Im1hZ2ljIiwiZ3MiOjI1ODUxNzA4LCJ1bmlxdWVzIjp7ImNoZXN0IjoiYWVnaXNfb2ZfdGhlX2Ryb3duZWQifX0:spar --seeds 30 --base-seed 2605382413`</details>
- `class:falconer + support:executioners_edge + support:blood_price + unique:aegis_of_the_drowned`: measured 24.5, its parts predict 1.4. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmYWxjb25lciIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJleGVjdXRpb25lcnNfZWRnZSIsImJsb29kX3ByaWNlIl19LHsiaWQiOiJzaGFkb3dfc3RlcCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiYWZ0ZXJzcHJheSIsImZyYWdtZW50YXRpb24iXSwibGltYiI6MX0seyJpZCI6InNxdWFsbF9kYXJ0IiwicmFyaXR5IjoibWFnaWMifV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJsaWZlIiwiZ2VhciI6Im1hZ2ljIiwiZ3MiOjcyOTUyMjEwNywidW5pcXVlcyI6eyJjaGVzdCI6ImFlZ2lzX29mX3RoZV9kcm93bmVkIn19:spar --seeds 30 --base-seed 2605382413`</details>
- `class:juggernaut + support:unleash + primary:guardian_bond + support:deliberate_ruin`: measured 2.2, its parts predict 328.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6Imd1YXJkaWFuX2JvbmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJjdXR0aHJvYXQiXX0seyJpZCI6ImVtYmVyYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImZsZWV0aW5nX2Rldm90aW9uIiwic2VyZW5lX3Bvd2VyIiwicG9seXBob255Il19LHsiaWQiOiJydW5lX29mX3Bvd2VyIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsidW5sZWFzaCIsInJpdGFyZGFuZG8iLCJkZWxpYmVyYXRlX3J1aW4iLCJzaWVnZWJyZWFrZXIiXSwibGltYiI6MX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJub25lIiwiZ2VhciI6InJhcmUiLCJncyI6MTMxNDQyNTI5LCJ1bmlxdWVzIjp7InJpbmcxIjoiY29tbW9uX3B1bHNlIn19:spar --seeds 30 --base-seed 2605382413`</details>
- `class:summoner + support:crescendo + support:blood_toll + support:cascade`: measured 0.1, its parts predict 12.8. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzdW1tb25lciIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJibGVzc2luZ19vZl9taWdodCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbIm1vbm9saXRoIiwicmVnaWNpZGUiLCJkZWxpYmVyYXRlX3J1aW4iLCJxdWlldF9oYW5kIl19LHsiaWQiOiJ0cmFuc2ZpeGluZ19nYXplIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiaWduaXRlX2NoYW5jZSIsImJsb29kX3RvbGwiXX0seyJpZCI6ImFlZ2lzX3dhcmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJjYXNjYWRlIiwiY3Jlc2NlbmRvIiwibm9fbWFuc19sYW5kIiwiYWxhY3JpdHkiXSwibGltYiI6MH1dLCJvZmYiOiJzcGVlZCIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTkxNzcwMDQwLCJ1bmlxdWVzIjp7ImJlbHQiOiJiZWxsX29mX3RoZV9icmVhY2giLCJyaW5nMSI6InNoYXJlZF9jdXAifX0:spar --seeds 30 --base-seed 2605382413`</details>
- `class:summoner + support:crescendo + support:blood_toll + support:accelerated`: measured 0.1, its parts predict 9.8. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzdW1tb25lciIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJibGVzc2luZ19vZl9taWdodCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbIm1vbm9saXRoIiwicmVnaWNpZGUiLCJkZWxpYmVyYXRlX3J1aW4iLCJxdWlldF9oYW5kIl19LHsiaWQiOiJ0cmFuc2ZpeGluZ19nYXplIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiaWduaXRlX2NoYW5jZSIsImJsb29kX3RvbGwiXX0seyJpZCI6ImJvbmVfcHJpc29uIiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJ1aWxkaW5nX3JoeXRobSIsImFjY2VsZXJhdGVkIiwicG9pc29uX2NoYW5jZSJdfSx7ImlkIjoiYWVnaXNfd2FyZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNhc2NhZGUiLCJjcmVzY2VuZG8iLCJub19tYW5zX2xhbmQiLCJhbGFjcml0eSJdLCJsaW1iIjowfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjoxOTE3NzAwNDAsInVuaXF1ZXMiOnsiYmVsdCI6ImJlbGxfb2ZfdGhlX2JyZWFjaCIsInJpbmcxIjoic2hhcmVkX2N1cCJ9fQ:spar --seeds 30 --base-seed 2605382413`</details>
- `class:falconer + support:eruption_cycle + support:blood_price + support:pressure_seal`: measured 16.6, its parts predict 0.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmYWxjb25lciIsImx2bCI6NSwic2tpbGxzIjpbeyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJibG9vZF9wcmljZSIsImVydXB0aW9uX2N5Y2xlIl19LHsiaWQiOiJzaGFkb3dfc3RlcCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiYWZ0ZXJzcHJheSIsInByZXNzdXJlX3NlYWwiXSwibGltYiI6MX1dLCJvZmYiOiJjcml0IiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJtYWdpYyIsImdzIjo3Mjk1MjIxMDd9:spar --seeds 30 --base-seed 2605382413`</details>
- `class:falconer + support:cascade + support:no_mans_land + support:crescendo`: measured 2, its parts predict 4.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmYWxjb25lciIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJmYW5fb2ZfYmxhZGVzIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbIm92ZXJtYXRjaCIsImNoYW1iZXJlZF9jYXN0aW5nIiwiY2FzdF9vbl9mbGF3bGVzcyJdLCJsaW1iIjoxfSx7ImlkIjoiY2luZGVyX3N3YXJtIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsicGFsbGlkX3RvdWNoIiwic2VwdGljX2JhcmdhaW4iLCJzaWVnZWJyZWFrZXIiLCJjYXN0X29uX2hpZ2hfcm9sbCJdfSx7ImlkIjoiYWVnaXNfd2FyZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNhc2NhZGUiLCJjcmVzY2VuZG8iLCJub19tYW5zX2xhbmQiLCJsaW1icmVhdmVyIl0sImxpbWIiOjB9XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJsaWZlIiwiZ2VhciI6InJhcmUiLCJncyI6MTEzMTE3NDUxNn0:spar --seeds 30 --base-seed 2605382413`</details>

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

**Support power**, median output change across the hosts each gem works on. Strongest: `fire_walker` +368%, `sundering_flight` +208%, `alternating_strikes` +80%, `elemental_conduction` +78%, `galvanic_refirer` +77%, `sloughing_wake` +69%, `cascade_of_knives` +67%, `envenomed_tips` +66%. Weakest: `orbital_sweep` -82%, `austerity` -51%, `septic_bargain` -45%, `soul_priced` -41%, `rattling_salvo` -35%, `pyre_legion` -26%, `spirit_totem` -26%, `wraith_passage` -25%.

**Against the target** of +10% to +15%: the median gem changes output by +7%. 42 in the band, 82 above it, 166 below it, 124 leave damage alone.

20 of these gems read off their own rig, because they need something a plain rig does not do: in the middle of a crowd (`alternating_strikes`, `unstable_flight`, `tethered_orbit`, `gyre`, `vortex`, `trueflight`, `sidewinder`, `crosswind`, `wild_abandon`); with a charge a second fed into its bank (`embargo`, `ravening`); with a guard raised (`guarded_casting`); against a plain dummy instead of a resistant one (`refraction`, `flameforged`, `rarefy`, `stormforged`, `blightforged`, `thermic_inversion`, `cryo_conduction`, `ashen_corruption`).

**Affix families** (408 measured on one magic piece against the same wardrobe without it, 20 never worn on the doll). Most output: `apply_poison` 1.93× on warrior, `apply_poison` 1.89× on magician, `max_lightning` 1.7× on magician, `max_fire` 1.65× on magician, `apply_bleed` 1.51× on warrior, `proc_forgebound` 1.37× on warrior, `quenched_edge` 1.36× on warrior, `added_cold` 1.31× on warrior. Most time survived: `mana_spent_ward` 2× on warrior, `evasion_pct` 2× on warrior, `flat_hit_dr` 1.96× on magician, `life_on_hit` 1.93× on magician, `es_on_hit` 1.93× on magician, `tidal_pendulum` 1.92× on warrior. Moved nothing on these rigs: 17 families.

**What buffs, hexes, heals and wards add** (206 skills whose own numbers are not damage, at L20, against the same hero without them). Most output beside a plain strike: `carapace_of_the_chitin_queen` 48.5×, `infernal_bombardment` 13.95×, `summon_plaguefather` 6.44×, `conclave_of_the_void_familiar` 5.04×, `summon_fire_golem` 4.84×, `flame_totem` 4.79×, `summon_flame_sprite` 4.71×, `shambler_horde` 4.2×. Most time survived on the clock: `shambler_horde` 5.05×, `vampiric_presence` 5.05×, `summon_wraith` 4.64×, `reaper_swarm` 3.55×, `summon_blade_wraith` 3.32×, `infernal_bombardment` 3.07×, `spirit_pyre` 2.09×, `healing_stream` 2.04×. 48 moved neither at any band: their value lies outside these rigs, or they do nothing.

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
Bestiary: 20160 rows measured, 111 bodies not fielded (passive or immortal fixtures). 170 bodies never swung at a hero standing idle within reach, so their threat reads as unmeasured: 108 have no skills, 31 carry kits with no damage, 9 are rooted, 7 lie in ambush, 8 only fight once fought, and 7 have a damage kit and legs and did not swing in a duel either (`cloud_grazer`, `kettle_minnow`, `sand_scorpion`, `shield_anima`, `star_grazer`, `white_hart`, `wool_aphid`).
How the bodies fought: on an idle hero the median first blow lands at 1.02s. In a duel, 22% of casts are melee, a body spends 13% of the fight within its own melee reach, and it uses 2 skills. No body pressed a skill that was refused.
Skills: 3715 rows across the bands; 998 read zero alone and are not ranked (buffs, auras and mines show nothing without a partner), 30 warned.
Suites: 91 scenarios, 21 of 104 graded metrics outside their provisional band, 12 warned.
Matrix: 207,834 of 207,889 eligible pairs probed (100%), deep lane on 41451 pairs. Verdicts: negligible 3478, inert 21027, effective 140571, blind 40143, cost_only 2615.
Against the committed ledger (8481 rows): 24003 not on file, 3756 measuring healthy. The ledger only changes through `matrix check --reconcile`.

## What ran, and what did not

| lane | units planned | ok | gate breach | crashed/killed | out of time or not run | episodes | core-hours |
|---|---:|---:|---:|---:|---:|---:|---:|
| baselines | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| audits | 4 | 4 | 0 | 0 | 0 | 0 | 0 |
| expression | 1 | 1 | 0 | 0 | 0 | 1,536 | 0.2 |
| census | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| suites | 1 | 1 | 0 | 0 | 0 | 910 | 0.2 |
| progression | 39 | 39 | 0 | 0 | 0 | 12,480 | 4.2 |
| skills | 10 | 10 | 0 | 0 | 0 | 11,145 | 1.6 |
| skills_vs | 21 | 21 | 0 | 0 | 0 | 30,786 | 5.4 |
| matchups | 21 | 21 | 0 | 0 | 0 | 13,734 | 4.7 |
| bestiary | 52 | 52 | 0 | 0 | 0 | 80,640 | 15.7 |
| attributes | 39 | 39 | 0 | 0 | 0 | 4,914 | 4.1 |
| affixes | 71 | 71 | 0 | 0 | 0 | 6,256 | 17.4 |
| assists | 12 | 12 | 0 | 0 | 0 | 4,626 | 3.3 |
| socket_play | 1 | 1 | 0 | 0 | 0 | 1,200 | 0.2 |
| globals | 4 | 4 | 0 | 0 | 0 | 1,704 | 0.3 |
| matrix | 292 | 292 | 0 | 0 | 0 | 399,584 | 81.1 |
| matrix_deep | 128 | 128 | 0 | 0 | 0 | 188,881 | 38 |
| search | 40 | 26 | 0 | 0 | 14 | 53,458 | 8.8 |
| archive_confirm | 38 | 38 | 0 | 0 | 0 | 22,784 | 6.2 |
| proposals | 48 | 48 | 0 | 0 | 0 | 15,104 | 4.6 |

**Did not run:** `search_1of40`, `search_2of40`, `search_3of40`, `search_4of40`, `search_13of40`, `search_14of40`, `search_15of40`, `search_16of40`, `search_19of40`, `search_20of40`, `search_21of40`, `search_22of40`, `search_23of40`, `search_24of40`. Their numbers below are absent, not zero.

Not simulated at all, by design: zone generation and XP pacing, event pressure, multiplayer, and real player skill. Pilots are simple policies, so kit ceilings are floors. Bands stay provisional until you sign them off.
