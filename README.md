# Balance farm results

Data branch: machine-written by `.github/workflows/balance-farm.yml`. Do not edit by hand.

- `latest/` the newest night: `summary.json`, `digest.md`
- `nights/<date>/` one small record per night
- `trend.jsonl` one line per night
- `state/` what the next night builds on: the search archive, measured lane costs, row snapshot

Page: https://arianna-arpg.github.io/arpg-game-world/balance/

---

# Balance farm, night of 2026-11-29

Commit [e40dd5f8c5](https://github.com/arianna-arpg/arpg-game-world/commit/e40dd5f8c56ac73c5ca20ea790eb9befa3c165d5), profile `full`. 910,570 episodes, 135.1 core-hours, 231 minutes end to end. [Run](https://github.com/arianna-arpg/arpg-game-world/actions/runs/46267958475).

## 🔴 Regressions

**32 new skill × support defect(s) since last night**: `summon_bone_golem@osseous_might|measured_blade|inert`, `shambler_horde@commanded_dead|wild_abandon|inert`, `shambler_horde@commanded_dead|measured_blade|inert`, `rend@ragged_crescent|reverberation|inert`, `votive_ward|fleeting_devotion|inert`, `votive_ward|lingering|inert`, `summon_rubblekin|point_blank|inert`, `shambler_horde@wandering_dead|measured_blade|inert`, `sparklattice|buried_charge|cost_only`, `sparklattice|mana_feeder|cost_only`. Forensics: `npm run sim -- matrix explain <skill> <support>`.

## What moved since last night

200 row(s) moved past their own noise and 10%. Largest first:

| row | before | after | change |
|---|---:|---:|---:|
| `monster:marshal_ozrimoth:magician:L12:veteran` | 0.09 | 3.76 | +4078% |
| `monster:marshal_ozrimoth:magician:L5:veteran` | 0.77 | 8.87 | +1052% |
| `match:kitted_summoner_l20:shield_anima:L20` | 114.73 | 1110.42 | +868% |
| `monster:canopic_vizier:magician:L25:veteran` | 0.37 | 3.09 | +735% |
| `class:warrior:kitted:L40:dummy` | 188.65 | 1549.06 | +721% |
| `assist:vampiric_presence:live:L40` | 15.78 | 120 | +661% |
| `match:kitted_summoner_l20:zombie:L20` | 272.11 | 1333.18 | +390% |
| `class:warrior:kitted:L30:dummy` | 140.12 | 643.29 | +359% |
| `monster:dust_lion:magician:L5:veteran` | 0.4 | 1.49 | +273% |
| `class:warrior:kitted:L20:dummy` | 64.7 | 185.6 | +187% |
| `monster:lord_ozrimoth:magician:L25:veteran` | 4.47 | 10.9 | +144% |
| `skillvs:gyreblade:hunting_falcon:L10` | 10.09 | 24.1 | +139% |
| `monster:marshal_ozrimoth:warrior:L5:veteran` | 1.52 | 3.61 | +138% |
| `monster:marshal_ozrimoth:warrior:L12:threat` | 6.44 | 13.95 | +117% |
| `monster:lord_ozrimoth:magician:L5:veteran` | 10.46 | 22.24 | +113% |
| `monster:marshal_ozrimoth:warrior:L5:threat` | 5.75 | 12.01 | +109% |
| `skillvs:gyreblade:hunting_falcon:L20` | 16.59 | 34.55 | +108% |
| `skill:sparklattice:L10` | 97.18 | 0 | −100% |
| `skill:sparklattice:L1` | 70.03 | 0 | −100% |
| `skill:sparklattice:L20` | 130.41 | 0 | −100% |
| `skill:sparklattice:L40` | 220.47 | 0 | −100% |
| `skill:sparklattice:L5` | 78.78 | 0 | −100% |
| `skillvs:sparklattice:caul_heart:L5` | 147.54 | 0 | −100% |
| `skillvs:sparklattice:primeval_ironbell_leg:L10` | 80.79 | 0 | −100% |
| `skillvs:gyreblade:primeval_ironbell_leg:L10` | 24.34 | 0 | −100% |

## Top proposed numbers

Advisory. Nothing here has been applied, and each needs your sign-off. Each row re-measured the subject on dice the night had not seen, solved for a number through the real game, and verified it at common seeds. 25 outlier(s) did not hold up on fresh dice, or landed within 15% of their target, and were dropped.

| # | subject | change | metric: before → after | cohort target | verdict | guards |
|---:|---|---|---|---:|---|---|
| 1 | class `trapper` | `skills.caltrops.baseDamage.physical.0`: 3 → 7.5 (+1 lines, ×2.5) | kill_rate: 0 → 0.1 | 0.1 | moved | none moved |
| 2 | skill_assist `vampiric_presence` | `skills.vampiric_presence.delivery.aura.enemyDps.amount`: 9 → 5.1 | survived_sec: 120 → 10.1 | 22.9 | moved | none moved |
| 3 | support `fire_walker` | `supports.fire_walker.mods.0.value`: 0.5 → 0.2 (+1 lines, ×0.4) | dps_dummy: 227.4 → 89.1 | 16.1 | moved, closes 65% | none moved |
| 4 | skill `shambler_horde` | `monsters.grave_shambler.explodeOnDeath`: 2.2 → 0.88 | dps_dummy: 19394.7 → 7757.9 | 680.5 | moved, closes 62% | none moved |
| 5 | skill `arclight_rain` | `skills.arclight_rain.baseDamage.physical.0`: 5 → 2 (+3 lines, ×0.4) | dps_dummy: 347.8 → 139.1 | 93.2 | moved, closes 82% | none moved |
| 6 | skill `marshlight` | `skills.marshlight.baseDamage.chaos.0`: 9 → 3.6 (+1 lines, ×0.4) | dps_dummy: 267.9 → 107.1 | 98.9 | moved | none moved |
| 7 | skill `mirespume` | `skills.mirespume.baseDamage.chaos.0`: 11 → 4.4 (+1 lines, ×0.4) | dps_dummy: 246.9 → 98.8 | 98.9 | moved | none moved |
| 8 | skill `infernal_bombardment` | `monsters.bombard_demon.explodeOnDeath`: 1.6 → 0.67 | dps_dummy: 15919.7 → 6705.9 | 6676.7 | moved | none moved |
| 9 | skill `glare_ice` | `skills.glare_ice.baseDamage.cold.0`: 4 → 10 (+1 lines, ×2.5) | dps_dummy: 1.3 → 3.2 | 4 | moved, closes 70% | none moved |
| 10 | support `resounding_echo` | `supports.resounding_echo.mods.0.value`: 1 → 0.48 (+1 lines, ×0.48) | dps_dummy: 34.4 → 14.5 | 16.7 | moved | none moved |
| 11 | support `volley` | `supports.volley.mods[stat=damage].value`: -0.25 → -0.63 | dps_dummy: 15.6 → 7.8 | 7.4 | moved | none moved |
| 12 | skill `keening_shriek` | `skills.keening_shriek.baseDamage.physical.0`: 4 → 7.6 (+1 lines, ×1.9) | dps_dummy: 2 → 3.7 | 3.6 | moved | none moved |
| 13 | support `sundering_flight` | `supports.sundering_flight.fissureTrail.damageScale`: 0.4 → 0.16 | dps_dummy: 49.7 → 30.3 | 19.2 | moved, closes 64% | none moved |
| 14 | affix `apply_poison` | `affixes.apply_poison.tiers.0.ranges.0.0`: 0.22 → 0.088 (+9 lines, ×0.4) | dps_out: 383 → 251.4 | 129.6 | moved, closes 52% | none moved |
| 15 | skill `zealots_cadence` | `skills.zealots_cadence.baseDamage.physical.0`: 14 → 35 (+1 lines, ×2.5) | dps_dummy: 14.3 → 27.5 | 45.7 | moved, closes 42% | none moved |

<details><summary>Repro commands</summary>

1. `npm run sim -- whatif --knob 'skills.caltrops.baseDamage*2.5' --scenarios pressure:trapper:30 --seeds 30 --base-seed 1168050655`. Same change at other bands: `pressure:trapper:5` 0.4→0.6, `pressure:trapper:10` 0.2→0.6, `pressure:trapper:20` 0→0.3, `pressure:trapper:40` 0→0
2. `npm run sim -- whatif --knob 'skills.vampiric_presence.delivery.aura.enemyDps.amount*0.57' --scenarios assist:vampiric_presence:live:40 --seeds 30 --base-seed 1168050655`. Same change at other bands: `assist:vampiric_presence:live:5` 120→120, `assist:vampiric_presence:live:10` 120→120, `assist:vampiric_presence:live:20` 120→120
3. `npm run sim -- whatif --knob 'supports.fire_walker.mods*0.4' --scenarios socketed:dash_strike:fire_walker:20 --seeds 30 --base-seed 1168050655`
4. `npm run sim -- whatif --knob 'monsters.grave_shambler.explodeOnDeath*0.4' --scenarios skill:shambler_horde:40 --seeds 30 --base-seed 1168050655`. Other dials on this metric (elasticity): cooldown -0.71, useTime -0.36. Same change at other bands: `skill:shambler_horde:5` 257.8→103.1, `skill:shambler_horde:10` 768.4→307.4, `skill:shambler_horde:20` 3055.9→1222.4
5. `npm run sim -- whatif --knob 'skills.arclight_rain.baseDamage*0.4' --scenarios skill:arclight_rain:40 --seeds 30 --base-seed 1168050655`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.18, useTime 0.17. Same change at other bands: `skill:arclight_rain:5` 152.8→61.1, `skill:arclight_rain:10` 185.4→74.2, `skill:arclight_rain:20` 234.2→93.7
6. `npm run sim -- whatif --knob 'skills.marshlight.baseDamage*0.4' --scenarios skill:marshlight:10 --seeds 30 --base-seed 1168050655`. Other dials on this metric (elasticity): baseDamage 0.97, useTime -0.67, manaCost -0.03. Same change at other bands: `skill:marshlight:5` 233.4→93.4, `skill:marshlight:20` 321.9→128.4, `skill:marshlight:40` 454.4→181.3
7. `npm run sim -- whatif --knob 'skills.mirespume.baseDamage*0.4' --scenarios skill:mirespume:10 --seeds 30 --base-seed 1168050655`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.58. Same change at other bands: `skill:mirespume:5` 216.8→86.7, `skill:mirespume:20` 296.6→118.6, `skill:mirespume:40` 408.3→163.3
8. `npm run sim -- whatif --knob 'monsters.bombard_demon.explodeOnDeath*0.42' --scenarios skill:infernal_bombardment:40 --seeds 30 --base-seed 1168050655`. Other dials on this metric (elasticity): cooldown -0.81. Same change at other bands: `skill:infernal_bombardment:5` 241→104.3, `skill:infernal_bombardment:10` 688.4→294.3, `skill:infernal_bombardment:20` 2629→1113.8
9. `npm run sim -- whatif --knob 'skills.glare_ice.baseDamage*2.5' --scenarios skill:glare_ice:40 --seeds 30 --base-seed 1168050655`. Other dials on this metric (elasticity): cooldown -1.21, baseDamage 1. Same change at other bands: `skill:glare_ice:5` 0.8→1.9, `skill:glare_ice:10` 0.9→2.1, `skill:glare_ice:20` 1→2.5
10. `npm run sim -- whatif --knob 'supports.resounding_echo.mods*0.48' --scenarios socketed:dissonance:resounding_echo:20 --seeds 30 --base-seed 1168050655`
11. `npm run sim -- whatif --knob 'supports.volley.mods[stat=damage].value*2.5' --scenarios socketed:maelstrom_orb:volley:20 --seeds 30 --base-seed 1168050655`
12. `npm run sim -- whatif --knob 'skills.keening_shriek.baseDamage*1.9' --scenarios skill:keening_shriek:40 --seeds 30 --base-seed 1168050655`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.88. Same change at other bands: `skill:keening_shriek:5` 1.1→2.1, `skill:keening_shriek:10` 1.2→2.3, `skill:keening_shriek:20` 1.4→2.7
13. `npm run sim -- whatif --knob 'supports.sundering_flight.fissureTrail.damageScale*0.4' --scenarios socketed:ball_lightning:sundering_flight:20 --seeds 30 --base-seed 1168050655`
14. `npm run sim -- whatif --knob 'affixes.apply_poison.tiers.*.ranges*0.4' --scenarios affix:warrior:20:helmet:apply_poison:10397677:spar --seeds 30 --base-seed 1168050655`
15. `npm run sim -- whatif --knob 'skills.zealots_cadence.baseDamage*2.5' --scenarios skill:zealots_cadence:20 --seeds 30 --base-seed 1168050655`. Other dials on this metric (elasticity): baseDamage 0.61. Same change at other bands: `skill:zealots_cadence:5` 11→21, `skill:zealots_cadence:10` 12.3→23.6, `skill:zealots_cadence:40` 22.3→42.8

Run from commit `e40dd5f8c56ac73c5ca20ea790eb9befa3c165d5`.
</details>

Too noisy to call: class `assassin`, class `firebrand`, class `beguiler`. The solved number moved each by less than its own seed-to-seed spread, so these need a calmer rig or more seeds before they mean anything.

### Combinations that run away

Confirmed on fresh dice at 20 times or more what their parts predict. A number this far out usually means damage feeding itself, so no single number fixes it: each needs a call on whether the feedback should be bounded.

- `class:sentinel + primary:oblation_of_mana + support:accelerando + support:desperation`: measured 1.0e+14 damage per second, its parts predict 186333.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJzZW50aW5lbCIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJvYmxhdGlvbl9vZl9tYW5hIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsidGltZV9mdXNlIiwibWVhc3VyZWRfYmxhZGUiLCJndWFyZGVkX2Nhc3RpbmciXX0seyJpZCI6ImNvbWJ1c3Rpb25fc3RyaWtlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiY3Jlc2NlbmRvIiwibWV0cm9ub21lIiwiY2FzY2FkZSIsImNvbWJ1c3Rpb24iXX0seyJpZCI6InN1bW1vbl9ib25lX2dvbGVtIiwicmFyaXR5IjoicmFyZSIsImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJleGVjdXRpb25lcnNfZWRnZSIsImFjY2VsZXJhbmRvIiwiZGVzcGVyYXRpb24iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJldmFzaW9uIiwiZ2VhciI6InJhcmUiLCJncyI6MjYyNjY2NDQ2LCJ1bmlxdWVzIjp7ImFtdWxldCI6ImJlbGx3ZXRoZXIiLCJsZWdzIjoic3F1YWxsc3RlcCJ9fQ:spar --seeds 30 --base-seed 1168050655`</details>
- `class:flagellant + primary:wildfire_sweep + unique:winter_after_you + support:unleash`: measured 4.5e+13 damage per second, its parts predict 621. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJmbGFnZWxsYW50IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6IndpbGRmaXJlX3N3ZWVwIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsicmVtbmFudF9jb25kdWl0Iiwic2llZ2VicmVha2VyIiwidW5sZWFzaCIsInN1bmJha2VkX2VkZ2UiXX0seyJpZCI6InN1bW1vbl9ib25lX2dvbGVtIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbInN0ZWFkeV9uZXJ2ZSJdLCJsaW1iIjoxfSx7ImlkIjoib2JsYXRpb25fb2ZfbWFuYSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInRpbWVfZnVzZSIsIm1lYXN1cmVkX2JsYWRlIiwiZ3VhcmRlZF9jYXN0aW5nIl19LHsiaWQiOiJjb21idXN0aW9uX3N0cmlrZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImFmdGVyc2hvY2tzIiwibWV0cm9ub21lIiwiY2FzY2FkZSIsImNvbWJ1c3Rpb24iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTE3OTA1NjAyMywidW5pcXVlcyI6eyJiZWx0Ijoid2ludGVyX2FmdGVyX3lvdSIsImJvb3RzIjoicmltZXdha2UifX0:spar --seeds 30 --base-seed 1168050655`</details>
- `class:brawler + unique:cinderstep + support:cascade + support:resounding_echo`: measured 3.0e+13 damage per second, its parts predict 5077. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJicmF3bGVyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImV2aXNjZXJhdGUiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJncmFzcGluZ190ZW5kcmlscyIsImdpYW50c2JhbmUiLCJhenVyZV9oYXJ2ZXN0Iiwic2VyZW5lX3Bvd2VyIl0sImxpbWIiOjB9LHsiaWQiOiJtYXJrIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsiYWxhY3JpdHkiLCJwb2x5cGhvbnkiLCJhdXN0ZXJpdHkiLCJhcG90aGVvc2lzIl19LHsiaWQiOiJzaGF0dGVyY2hvcmQiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbInJlc291bmRpbmdfZWNobyIsImNhc2NhZGUiXSwibGltYiI6MX0seyJpZCI6ImJhbGxfbGlnaHRuaW5nIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsibW9tZW50dW0iXX1dLCJvZmYiOiJjcml0IiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjkyMjY5ODcwMywidW5pcXVlcyI6eyJib290cyI6ImNpbmRlcnN0ZXAiLCJoZWxtZXQiOiJncmF2ZWJsb29tIn19:spar --seeds 30 --base-seed 1168050655`</details>
- `class:apothecary + primary:venom_bolt + unique:cindervigil + support:seismic_march`: measured 1.6e+11 damage per second, its parts predict 13627.5. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJhcG90aGVjYXJ5IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6InZlbm9tX2JvbHQiLCJyYXJpdHkiOiJsZWdlbmRhcnkifSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2lja2VuaW5nIl19LHsiaWQiOiJmbGFtZV9ibGFzdCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiYWxhY3JpdHkiLCJlZmZpY2llbmN5Il19LHsiaWQiOiJicmlzdGxlYmFjayIsInJhcml0eSI6ImxlZ2VuZGFyeSIsImxpbWIiOjB9XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjoxNTM3ODA0ODI3LCJ1bmlxdWVzIjp7ImFtdWxldCI6InJvdW5kZWxheSIsImhlbG1ldCI6ImNpbmRlcnZpZ2lsIn19:spar --seeds 30 --base-seed 1168050655`</details>
- `class:apothecary + unique:cindervigil + support:unleash + support:scattered_cascade`: measured 6.5e+8 damage per second, its parts predict 19161.5. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJhcG90aGVjYXJ5IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJzcGVudGJhbmUiLCJzdG9yZWRfdmVyZGljdCIsIm1lYXN1cmVkX2JsYWRlIiwic2xvd19icmV3Il19LHsiaWQiOiJkZXZvdXJpbmdfc3dhcm0iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJtYW5hX2ZlZWRlciJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJjaGFtYmVyZWRfY2FzdGluZyIsImFjY2VsZXJhdGVkIiwidW5sZWFzaCIsInNjYXR0ZXJlZF9jYXNjYWRlIl19LHsiaWQiOiJmbGFtZV9ibGFzdCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicXVpZXRfaGFuZCIsImVmZmljaWVuY3kiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjMxNDUxMTA5LCJ1bmlxdWVzIjp7ImhlbG1ldCI6ImNpbmRlcnZpZ2lsIiwicmluZzEiOiJzaGFyZWRfY3VwIn19:spar --seeds 30 --base-seed 1168050655`</details>
- `class:vanguard + support:unnerving + support:stunning + support:poison_chance`: measured 1.6e+8 damage per second, its parts predict 99. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ2YW5ndWFyZCIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJldmlzY2VyYXRlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsicG9pc29uX2NoYW5jZSIsInVubmVydmluZyIsIm9wcG9ydHVuaXN0c19ibGFkZSIsInN0dW5uaW5nIl0sImxpbWIiOjF9LHsiaWQiOiJhZ29ueSIsInJhcml0eSI6ImxlZ2VuZGFyeSJ9XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJldmFzaW9uIiwiZ2VhciI6InJhcmUiLCJncyI6MjA2ODYwMjg0MiwidW5pcXVlcyI6eyJjaGVzdCI6Imdyb3VuZGVkX2xhdHRpY2UifX0:spar --seeds 30 --base-seed 1168050655`</details>
- `class:resonator + support:scattered_cascade + support:seismic_march + support:unleash`: measured 8.1e+7 damage per second, its parts predict 159.5. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX3dhdmUiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJyZW1uYW50X2NvbmR1aXQiLCJ1bmxlYXNoIl19LHsiaWQiOiJtYW5hX3NoaWVsZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsib3Zlcm1hdGNoIiwiY2xhbW9yIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjo4Njk3ODg1MTcsInVuaXF1ZXMiOnsiZ2xvdmVzIjoiZmF1bHRsaW5lX2dyaXBzIiwicmluZzEiOiJjb2FsX3JlbWVtYmVyZWQifX0:spar --seeds 30 --base-seed 1168050655`</details>
- `class:resonator + support:accelerando + support:scattered_cascade + support:seismic_march`: measured 1.1e+7 damage per second, its parts predict 2088.5. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJhY2NlbGVyYW5kbyIsImVmZmljaWVuY3kiXX0seyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZmxlZXRmb290Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjoxMTU4NzE3MTI0LCJ1bmlxdWVzIjp7InJpbmcxIjoiY29hbF9yZW1lbWJlcmVkIn19:spar --seeds 30 --base-seed 1168050655`</details>
- `class:resonator + support:accelerando + support:seismic_march + support:unleash`: measured 1671580.3 damage per second, its parts predict 1085.7. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiLCJvdmVybWF0Y2giLCJvc3RpbmF0byJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwidXByb290ZXIiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJhY2NlbGVyYW5kbyIsImVmZmljaWVuY3kiXX0seyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZmxlZXRmb290Iiwid2lkZW5pbmciXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjg2OTc4ODUxNywidW5pcXVlcyI6eyJiZWx0IjoicGFsZV9iYXJnYWluIiwicmluZzEiOiJjb2FsX3JlbWVtYmVyZWQifX0:spar --seeds 30 --base-seed 1168050655`</details>
- `class:necromancer + support:crescendo + support:cascade + support:no_mans_land`: measured 30571.9 damage per second, its parts predict 1.7. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJuZWNyb21hbmNlciIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJzdGF0aWNfc2hvY2siLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxfSx7ImlkIjoiaW5mZXJuYWxfYm9tYmFyZG1lbnQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJyYXR0bGluZ19zYWx2byJdfSx7ImlkIjoiYWVnaXNfd2FyZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNhc2NhZGUiLCJjcmVzY2VuZG8iLCJub19tYW5zX2xhbmQiLCJsaW1icmVhdmVyIl0sImxpbWIiOjB9LHsiaWQiOiJtYXJrIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiYmxvb2RfcHJpY2UiXX1dLCJvZmYiOiJzcGVlZCIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjo0MjU4MDY4NTQsInVuaXF1ZXMiOnsiZ2xvdmVzIjoicm90ZV9oYW5kIn19:spar --seeds 30 --base-seed 1168050655`</details>

### Flagged for your decision

The numbers an author would reach for did not move these enough. They are not proposals: each needs a call on whether the mechanic is right, and none has been touched.

- class `chronomancer`: The numbers an author would reach for barely move this: skills.stasis_lock.baseDamage ×2.5 closes 9%; classes.chronomancer.attributes ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- skill `hurricane`: The numbers an author would reach for barely move this: skills.hurricane.baseDamage ×2.5 closes 14%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- support `orbital_sweep`: The numbers an author would reach for barely move this: supports.orbital_sweep.mods[stat=damage].value ×2.5 closes 3%; supports.orbital_sweep.mods ×2.5 closes 5%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `hivecaller`: The numbers an author would reach for barely move this: classes.hivecaller.attributes ×2.5 closes 14%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- support `septic_bargain`: The numbers an author would reach for barely move this: supports.septic_bargain.mods ×2.5 closes 11%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- monster_durability `stygian_doll`: The numbers an author would reach for barely move this: monsters.stygian_doll.base.life ×2.3 closes 2%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `sharper`: The numbers an author would reach for barely move this: skills.thrown_ace.baseDamage ×2.5 closes 22%; classes.sharper.attributes ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `crowd_damage`: The numbers an author would reach for barely move this: affixes.crowd_damage.tiers.*.ranges ×2.5 closes 2%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- monster_durability `amalgam_fleshweaver`: The numbers an author would reach for barely move this: monsters.amalgam_fleshweaver.base.life ×0.56 closes 12%. The cause may not be numeric, so this needs your decision rather than a tuning pass.

## Outliers

446 rows sit far from their cohort (log-scale median and MAD, z ≥ 3 and a ratio past 1.8× or 0.55×), 55 of them new tonight. Warned rows and zero rows never enter a cohort.

| | kind | subject | metric | value | cohort median | ratio | z | cohort |
|---|---|---|---|---:|---:|---:|---:|---|
|  | support | `fire_walker` | output_multiplier | 15.2 | 1 | 14.72× | 38.3 | supports · effective hosts |
| 🆕 | support | `orbital_sweep` | output_multiplier | 0.3 | 1 | 0.26× | -19 | supports · effective hosts |
|  | support | `sundering_flight` | output_multiplier | 3 | 1 | 2.9× | 15.2 | supports · effective hosts |
| 🆕 | interaction | `class:flagellant + primary:wildfire_sweep + unique:winter_after_you + support:unleash` | dps_out | 5.6e+7 | 621 | 89986.84× | 13.1 | L20 main effects |
|  | monster_threat | `dream_tick` | dps_in | 0 | 18.1 | 0× | -13 | L25 · magician · body |
|  | class | `chronomancer` | kill_rate | 0 | 0.6 | 0.05× | -12.8 | L30 · geared · pressure · kill_rate |
| 🆕 | support | `polyphony` | output_multiplier | 2.4 | 1 | 2.37× | 12.3 | supports · effective hosts |
|  | support | `scorched_wake` | output_multiplier | 2.4 | 1 | 2.33× | 12 | supports · effective hosts |
| 🆕 | interaction | `class:sentinel + primary:oblation_of_mana + support:accelerando + support:desperation` | dps_out | 5.1e+9 | 186333.3 | 27116.32× | 11.7 | L20 main effects |
|  | class | `chronomancer` | kill_rate | 0.1 | 0.6 | 0.08× | -11.4 | L20 · geared · pressure · kill_rate |
| 🆕 | interaction | `class:tamer + support:crescendo + support:cascade + support:pallid_touch` | dps_out | 9268.5 | 0.7 | 13144.45× | 10.9 | L20 main effects |
|  | support | `septic_bargain` | output_multiplier | 0.5 | 1 | 0.48× | -10.6 | supports · effective hosts |
|  | support | `austerity` | output_multiplier | 0.5 | 1 | 0.48× | -10.6 | supports · effective hosts |
|  | support | `crescendo` | output_multiplier | 2.1 | 1 | 2.08× | 10.4 | supports · effective hosts |
|  | support | `resounding_echo` | output_multiplier | 2.1 | 1 | 2.08× | 10.4 | supports · effective hosts |
| 🆕 | interaction | `class:apothecary + unique:cindervigil + support:unleash + support:scattered_cascade` | dps_out | 1.3e+8 | 19161.5 | 7028.38× | 10.2 | L20 main effects |
| 🆕 | interaction | `class:resonator + support:accelerando + support:scattered_cascade + support:seismic_march` | dps_out | 3.9e+7 | 2088.5 | 18769.86× | 10.1 | L40 main effects |
|  | monster_threat | `hadal_lantern` | dps_in | 0.1 | 15.3 | 0× | -10 | L12 · magician · body |
| 🆕 | interaction | `class:necromancer + support:crescendo + support:cascade + support:no_mans_land` | dps_out | 29494.6 | 1.7 | 17057.26× | 10 | L40 main effects |
|  | class | `chronomancer` | kill_rate | 0 | 0.6 | 0.07× | -9.9 | L40 · geared · pressure · kill_rate |
| 🆕 | interaction | `class:brawler + unique:cinderstep + support:cascade + support:resounding_echo` | dps_out | 5.8e+7 | 5077 | 11462.32× | 9.6 | L40 main effects |
|  | support | `volley` | output_multiplier | 2 | 1 | 1.96× | 9.6 | supports · effective hosts |
| 🆕 | interaction | `class:resonator + support:accelerando + support:seismic_march + support:unleash` | dps_out | 1.1e+7 | 1085.7 | 10497.75× | 9.5 | L40 main effects |
| 🆕 | interaction | `class:falconer + support:crescendo + support:cascade + support:no_mans_land` | dps_out | 5453.6 | 0.6 | 9356.38× | 9.4 | L40 main effects |
| 🆕 | interaction | `class:resonator + support:scattered_cascade + support:seismic_march + support:unleash` | dps_out | 1281297.2 | 159.5 | 8034.27× | 9.3 | L40 main effects |

<details><summary>Re-measure any of these</summary>

- fire_walker: `npm run sim -- run --refs socketed:dash_strike:fire_walker:20 --seeds 10`
- orbital_sweep: `npm run sim -- run --refs socketed:arcswarm:orbital_sweep:20 --seeds 10`
- sundering_flight: `npm run sim -- run --refs socketed:ball_lightning:sundering_flight:20 --seeds 10`
- dream_tick: `npm run sim -- run --refs threat:starter_magician_l25:dream_tick:25 --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:30:geared --seeds 10`
- polyphony: `npm run sim -- run --refs socketed:shamans_call:polyphony:20 --seeds 10`
- scorched_wake: `npm run sim -- run --refs socketed:blinding_ichor:scorched_wake:20 --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:20:geared --seeds 10`
- septic_bargain: `npm run sim -- run --refs socketed:flame_wave:septic_bargain:20 --seeds 10`
- austerity: `npm run sim -- run --refs socketed:corpse_explosion:austerity:20 --seeds 10`
- crescendo: `npm run sim -- run --refs socketed:bile_spray:crescendo:20 --seeds 10`
- resounding_echo: `npm run sim -- run --refs socketed:dissonance:resounding_echo:20 --seeds 10`
- hadal_lantern: `npm run sim -- run --refs threat:starter_magician_l12:hadal_lantern:12 --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:40:geared --seeds 10`
- volley: `npm run sim -- run --refs socketed:maelstrom_orb:volley:20 --seeds 10`

</details>

## Build search

245,260 candidates tonight (58,590 refused by the real gates), 2,504,752 over 31 night(s). The archive holds 1440 elite rows; 1429 were re-measured on this commit. Tried so far in a legal build: 39 of 39 classes, 576 of 576 primarys, 604 of 604 skills, 456 of 456 supports, 41 of 41 uniques.

| band | objective | build (top factors) | value | × band median | repro |
|---|---|---|---:|---:|---|
| L5 | offense | `class:runeweaver` `off:damage` `def:armor` `gear:rare` `skill:squall_rune` | 120281.7 | 3362.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJydW5ld2VhdmVyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoic3F1YWxsX3J1bmUiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbIm1ldHJvbm9tZSIsInRlbXBlc3RfcmFuZ2UiXX0seyJpZCI6InN0b3JtYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInRlbXBlc3RfcmFuZ2UiXX0seyJpZCI6ImVtYmVyYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImZsZWV0aW5nX2Rldm90aW9uIiwiYm9uZGJyZWFrZXIiLCJhY2NlbGVyYW5kbyIsImJsb29kX3RvbGwiXX0seyJpZCI6ImljZV9zaGFyZHMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmb3JraW5nIiwibW91bnRpbmdfZnJlbnp5IiwicGFydGluZ19qdWRnZW1lbnQiLCJzdW5kZXJpbmdfZmxpZ2h0Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjoxNDM3MjI5MDg5LCJ1bmlxdWVzIjp7ImFtdWxldCI6InN0b3JtY2FsbCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ --seeds 8 --base-seed 1805143303`</details> |
| L5 | offense | `class:runeweaver` `off:crit` `def:armor` `gear:rare` `skill:living_bomb` | 117021.1 | 3270.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJydW5ld2VhdmVyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoibGl2aW5nX2JvbWIiLCJyYXJpdHkiOiJtYWdpYyIsIm92ZXIiOjEsInN1cHBvcnRzIjpbInJpdGFyZGFuZG8iXX0seyJpZCI6InN0b3JtYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInRlbXBlc3RfcmFuZ2UiLCJyZWdpY2lkZSJdfSx7ImlkIjoiZW1iZXJiaW5kIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsic2VhcmluZ19oZWF0IiwiYm9uZGJyZWFrZXIiLCJhY2NlbGVyYW5kbyIsImJsb29kX3RvbGwiXX0seyJpZCI6ImljZV9zaGFyZHMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmb3JraW5nIiwibW91bnRpbmdfZnJlbnp5IiwicGFydGluZ19qdWRnZW1lbnQiLCJzdW5kZXJpbmdfZmxpZ2h0Il19XSwib2ZmIjoiY3JpdCIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTQzNzIyOTA4OSwidW5pcXVlcyI6eyJhbXVsZXQiOiJzdG9ybWNhbGwiLCJyaW5nMSI6ImVtYmVyYnJhbmQifX0 --seeds 8 --base-seed 1805143303`</details> |
| L5 | clear | `class:chronomancer` `off:crit` `def:armor` `gear:rare` `skill:judgement` | 6 | 18.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJjaHJvbm9tYW5jZXIiLCJsdmwiOjUsInNraWxscyI6W3siaWQiOiJqdWRnZW1lbnQiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImxpbWJyZWF2ZXIiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwib3ZlciI6Miwic3VwcG9ydHMiOlsiY2hhbWJlcmVkX2Nhc3RpbmciLCJsb2FkZWRfZGljZSJdLCJsaW1iIjowfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjE4MDg5MzI4MSwidW5pcXVlcyI6eyJhbXVsZXQiOiJzdG9ybWNhbGwiLCJyaW5nMSI6ImVtYmVyYnJhbmQifX0 --seeds 8 --base-seed 2506555696`</details> |
| L5 | clear | `class:resonator` `off:speed` `def:none` `gear:rare` `skill:verdict` | 6 | 18.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjUsInNraWxscyI6W3siaWQiOiJ2ZXJkaWN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ2b2lkcmVuZCIsImNhc3Rfb25fZmxhd2xlc3MiXSwibGltYiI6MX0seyJpZCI6ImNvbnNlY3JhdGlvbiIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInRhdXRfd2lyZSIsIndoaXJsaW5nX3NpZ2lsIl0sImxpbWIiOjB9LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxfSx7ImlkIjoidHJhbnNmaXhpbmdfZ2F6ZSIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZnJlZXplX2NoYW5jZSJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjM3NzkyODUyOSwidW5pcXVlcyI6eyJnbG92ZXMiOiJ0aXRhbnNfZ3Jhc3AiLCJoZWxtZXQiOiJncmF2ZWJsb29tIn19 --seeds 8 --base-seed 2776000520`</details> |
| L10 | offense | `class:resonator` `off:speed` `def:armor` `gear:rare` `skill:mark` | 198389.6 | 4628.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjEwLCJza2lsbHMiOlt7ImlkIjoibWFyayIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJzaWVnZWJyZWFrZXIiLCJzcGVudGJhbmUiXX0seyJpZCI6InN0b3JtYmluZCIsInJhcml0eSI6InJhcmUiLCJvdmVyIjoyfSx7ImlkIjoiZW1iZXJiaW5kIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiZmxlZXRpbmdfZGV2b3Rpb24iLCJ3cmFpdGhfcGFzc2FnZSIsInBvbHlwaG9ueSIsInN0b3JlZF92ZXJkaWN0Il19LHsiaWQiOiJpY2Vfc2hhcmRzIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsibWVhc3VyZWRfYmxhZGUiLCJwYXJ0aW5nX2p1ZGdlbWVudCIsIm1vdW50aW5nX2ZyZW56eSIsInBhdGllbnRfZnVyeSJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjozNzE3MDg5NDQsInVuaXF1ZXMiOnsiYm9vdHMiOiJyaW1ld2FrZSIsImdsb3ZlcyI6InRpdGFuc19ncmFzcCJ9fQ --seeds 8 --base-seed 1035975050`</details> |
| L10 | offense | `class:magician` `off:speed` `def:none` `gear:rare` `skill:nerve_pulse` | 176801.6 | 4125.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJuZXJ2ZV9wdWxzZSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJtZWFzdXJlZF9ibGFkZSJdfSx7ImlkIjoiZnJvc3Rfd2FsbCIsInJhcml0eSI6InJhcmUiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJlcGhlbWVyYWwiLCJzdXBwdXJhdGlvbiIsImdpYW50c2JhbmUiXX0seyJpZCI6ImVtYmVyYmluZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImZsZWV0aW5nX2Rldm90aW9uIiwid3JhaXRoX3Bhc3NhZ2UiXX0seyJpZCI6ImljZV9zaGFyZHMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzbG93X2JyZXciLCJwYXJ0aW5nX2p1ZGdlbWVudCIsIm1vdW50aW5nX2ZyZW56eSIsInJlbW5hbnRzIl19XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJub25lIiwiZ2VhciI6InJhcmUiLCJncyI6MTgyOTU0NzkyNiwidW5pcXVlcyI6eyJjaGVzdCI6InRoZV91bm1vdmVkIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 728903093`</details> |
| L10 | clear | `class:firebrand` `off:crit` `def:evasion` `gear:rare` `skill:mark` | 6 | 23.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmaXJlYnJhbmQiLCJsdmwiOjEwLCJza2lsbHMiOlt7ImlkIjoibWFyayIsInJhcml0eSI6InJhcmUiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJkZXNwZXJhdGVfbWVhc3VyZXMiLCJzbG93X21hdGNoIiwicXVpZXRfaGFuZCJdfSx7ImlkIjoiYm9uZV9vZmZlcmluZyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImVmZmljaWVuY3kiXX0seyJpZCI6InB5cm9jbGFzdF9ib2x0IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiZGVzcGVyYXRlX21lYXN1cmVzIiwic3VtbW9uX3BoYW50YXNtIiwiY2FzdF9vbl9ibGVlZCIsInNhbmN0YWxfY2F1dGVyeSJdfSx7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibGVnZW5kYXJ5In1dLCJvZmYiOiJjcml0IiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjE2NzQ3NjQ2NjksInVuaXF1ZXMiOnsiYm9vdHMiOiJjaW5kZXJzdGVwIn19 --seeds 8 --base-seed 3769453916`</details> |
| L10 | clear | `class:cleric` `off:crit` `def:none` `gear:rare` `skill:word_of_doom` | 6 | 23.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJjbGVyaWMiLCJsdmwiOjEwLCJza2lsbHMiOlt7ImlkIjoid29yZF9vZl9kb29tIiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbIm9zdGluYXRvIiwidW50b3VjaGVkX21pZ2h0Il19LHsiaWQiOiJzaGF0dGVyY2hvcmQiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbInJlc291bmRpbmdfZWNobyIsImNhc2NhZGUiXSwibGltYiI6MX1dLCJvZmYiOiJjcml0IiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjIxMzE4MDQwMjksInVuaXF1ZXMiOnsiYW11bGV0Ijoicm91bmRlbGF5IiwiY2hlc3QiOiJkdWVsaXN0c19sZWRnZXIifX0 --seeds 8 --base-seed 3312927668`</details> |
| L20 | offense | `class:flagellant` `off:crit` `def:none` `gear:rare` `skill:glass_lance` | 963088 | 17393.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmbGFnZWxsYW50IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImdsYXNzX2xhbmNlIiwicmFyaXR5IjoibGVnZW5kYXJ5In0seyJpZCI6InN1bW1vbl9ib25lX2dvbGVtIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbInN0ZWFkeV9uZXJ2ZSJdLCJsaW1iIjowfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiY3Jlc2NlbmRvIl19XSwib2ZmIjoiY3JpdCIsImRlZiI6Im5vbmUiLCJnZWFyIjoicmFyZSIsImdzIjoxMTc5MDU2MDIzLCJ1bmlxdWVzIjp7ImJlbHQiOiJzdG9ybV90aXRoZSIsImJvb3RzIjoicmltZXdha2UifX0 --seeds 8 --base-seed 2060659597`</details> |
| L20 | offense | `class:flagellant` `off:crit` `def:none` `gear:rare` `skill:glass_lance` | 942118.3 | 17014.6× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJmbGFnZWxsYW50IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImdsYXNzX2xhbmNlIiwicmFyaXR5IjoibGVnZW5kYXJ5In0seyJpZCI6InN1bW1vbl9ib25lX2dvbGVtIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbInN0ZWFkeV9uZXJ2ZSJdLCJsaW1iIjowfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiY3Jlc2NlbmRvIl19XSwib2ZmIjoiY3JpdCIsImRlZiI6Im5vbmUiLCJnZWFyIjoicmFyZSIsImdzIjoxMTc5MDU2MDIzLCJ1bmlxdWVzIjp7ImJlbHQiOiJzdGFuZGluZ190b2FzdCIsImJvb3RzIjoicmltZXdha2UifX0 --seeds 8 --base-seed 2060659597`</details> |
| L20 | clear | `class:resonator` `off:crit` `def:evasion` `gear:rare` `skill:archon_lance` | 6 | 24.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjIwLCJza2lsbHMiOlt7ImlkIjoiYXJjaG9uX2xhbmNlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsic2llZ2VicmVha2VyIiwicHJlc3N1cmVfc2VhbCIsImhlYXZ5X2NhbGliZXIiXX0seyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNoYXR0ZXJnbGFzcyIsImZsb3dicmVha2VyIiwidXByb290ZXIiXX1dLCJvZmYiOiJjcml0IiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjE2NzM0OTgyOTF9 --seeds 8 --base-seed 1035975050`</details> |
| L20 | clear | `class:resonator` `off:damage` `def:armor` `gear:rare` `skill:frost_pulse` | 6 | 24.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjIwLCJza2lsbHMiOlt7ImlkIjoiZnJvc3RfcHVsc2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyfSx7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsic2hhdHRlcmdsYXNzIiwiZmxvd2JyZWFrZXIiLCJ1cHJvb3RlciJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTY3MzQ5ODI5MX0 --seeds 8 --base-seed 1035975050`</details> |
| L40 | offense | `class:juggernaut` `off:damage` `def:life` `gear:rare` `skill:lay_chitin_clutch` | 992467.8 | 12489.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImxheV9jaGl0aW5fY2x1dGNoIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiY2hpdGlub3VzX2Jyb29kIiwiZGVhdGhzX2Rvb3IiLCJ2aXRhbF9ib25kIl19LHsiaWQiOiJzdW1tb25fYm9uZV9nb2xlbSIsInJhcml0eSI6InJhcmUiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiXSwibGltYiI6MH0seyJpZCI6ImdyYXNwaW5nX2NoYXNtIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsiYmxvb2RfdG9sbCIsInNwbGludGVyZWRfZWFydGgiLCJhY2NlbGVyYW5kbyIsImRlc3BlcmF0aW9uIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoibGlmZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjEwNDk2MDU1NzgsInVuaXF1ZXMiOnsiYW11bGV0IjoibGluZWFnZV9rbm90IiwiaGVsbWV0IjoiY2luZGVydmlnaWwifX0 --seeds 8 --base-seed 1432046439`</details> |
| L40 | offense | `class:juggernaut` `off:speed` `def:ward` `gear:rare` `skill:null_lance` | 990721.3 | 12467.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJqdWdnZXJuYXV0IiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6Im51bGxfbGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkifSx7ImlkIjoibGlnaHRuaW5nX2JsYXN0IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiZGVhdGhzX2Rvb3IiLCJzdHVuX2NoYW5jZSJdfSx7ImlkIjoic3VtbW9uX2JvbmVfZ29sZW0iLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsic3RlYWR5X25lcnZlIiwiaGFyZHlfYnJvb2QiLCJwbHVzX21pbmlvbiJdLCJsaW1iIjowfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiYnJ1dGFsaXR5Il19XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTE1OTA2ODc0NCwidW5pcXVlcyI6eyJiZWx0Ijoic3RhbmRpbmdfdG9hc3QiLCJsZWdzIjoic3F1YWxsc3RlcCJ9fQ --seeds 8 --base-seed 4035247405`</details> |
| L40 | clear | `class:sentinel` `off:damage` `def:armor` `gear:rare` `skill:draw_corruption` | 6 | 26.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJzZW50aW5lbCIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJkcmF3X2NvcnJ1cHRpb24iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJzbG93X2JyZXciLCJlZmZpY2llbmN5IiwiY2FzdF9vbl9raWxsIiwic2llZ2VicmVha2VyIl19LHsiaWQiOiJza3lob29rIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImNvbG9zc3VzX3N0YW5jZSJdfSx7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ3aWxkX2FiYW5kb24iLCJjcm93ZF9mYXZvciJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTYyODM4MDk0LCJ1bmlxdWVzIjp7ImFtdWxldCI6InR1bmluZ19mb3JrIiwiYmVsdCI6InN0b3JtX3RpdGhlIn19 --seeds 8 --base-seed 44286895`</details> |
| L40 | clear | `class:breaker` `off:damage` `def:evasion` `gear:rare` `skill:ice_spear` | 6 | 26.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJicmVha2VyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImljZV9zcGVhciIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInVudG91Y2hlZF9taWdodCIsIm1vbm9saXRoIiwibWFuYV9mZWVkZXIiXX0seyJpZCI6ImRvb21fYmVsbCIsInJhcml0eSI6ImxlZ2VuZGFyeSJ9XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjk1MTg2NzM0OSwidW5pcXVlcyI6eyJiZWx0Ijoic3Rvcm1fdGl0aGUifX0 --seeds 8 --base-seed 742531989`</details> |

Playstyles at L5, best build found per style against the band's median style (50 styles): strongest `area · lightning` 120945.1 (2.36×), `target · lightning` 119827.1 (2.34×), `area · fire` 114368.5 (2.23×), `projectile · lightning` 114351.5 (2.23×); weakest `target · chaos` 16737.6 (0.33×), `construct · cold` 24088.3 (0.47×), `melee · cold` 25501.2 (0.5×), `court · cold` 25808.6 (0.5×).

Playstyles at L10, best build found per style against the band's median style (50 styles): strongest `mark · physical` 200388.2 (1.9×), `area · fire` 184203 (1.74×), `mark · lightning` 171206 (1.62×), `projectile · fire` 169296.3 (1.6×); weakest `target · chaos` 48480.4 (0.46×), `melee · chaos` 52176.8 (0.49×), `mark · chaos` 52660.8 (0.5×), `detonate · lightning` 69216.7 (0.66×).

Playstyles at L20, best build found per style against the band's median style (50 styles): strongest `melee · lightning` 994725.6 (1.84×), `projectile · fire` 937671.1 (1.74×), `projectile · lightning` 935798.9 (1.73×), `area · fire` 883281.8 (1.64×); weakest `detonate · lightning` 255369.1 (0.47×), `melee · chaos` 299345.3 (0.55×), `mark · lightning` 306828.1 (0.57×), `construct · physical` 331364.9 (0.61×).

Playstyles at L40, best build found per style against the band's median style (50 styles): strongest `area · lightning` 993094 (1.1×), `detonate · fire` 992454 (1.1×), `melee · fire` 992252.2 (1.09×), `court · chaos` 991649.6 (1.09×); weakest `court · lightning` 633524.8 (0.7×), `mark · fire` 667700.3 (0.74×), `mark · chaos` 686101.2 (0.76×), `target · lightning` 688189.9 (0.76×).

Main effects at L5 over 24616 rows: strongest `limb:raise_dead#0` 71.54×, `limb:summon_bone_golem#0` 59.54×, `limb:harrowing_wail#0` 45.46×, `limb:raise_dead#1` 34.28×, `limb:summon_bone_golem#1` 33.11×; weakest `skill:raise_dead` 0.02×, `limb:shadow_step#1` 0.04×, `skill:harrowing_wail` 0.05×, `skill:infinite_slashes` 0.05×, `primary:reclamation` 0.09×.

Main effects at L10 over 37403 rows: strongest `primary:aegis_ward` 43.79×, `limb:summon_bone_golem#1` 36.43×, `limb:summon_bone_golem#0` 34.06×, `skill:grasping_chasm` 28.4×, `skill:ice_shards` 26.34×; weakest `limb:aegis_ward#0` 0.02×, `limb:decoy#1` 0.03×, `limb:decoy#0` 0.03×, `limb:aegis_ward#1` 0.04×, `limb:shadow_step#0` 0.04×.

Main effects at L20 over 49246 rows: strongest `limb:summon_bone_golem#1` 119.62×, `limb:stone_rampart#1` 117.97×, `limb:summon_bone_golem#0` 89.32×, `primary:aegis_ward` 53.67×, `limb:haymaker#0` 23.33×; weakest `limb:aegis_ward#0` 0.01×, `limb:aegis_ward#1` 0.02×, `skill:haymaker` 0.05×, `skill:summon_bone_golem` 0.08×, `primary:devouring_swarm` 0.09×.

Main effects at L40 over 50658 rows: strongest `limb:shambler_horde#1` 110.12×, `primary:infernal_bombardment` 80.71×, `limb:summon_bone_golem#1` 73.46×, `limb:summon_bone_golem#0` 68.65×, `skill:ice_shards` 36.19×; weakest `limb:aegis_ward#0` 0.01×, `primary:summon_bone_golem` 0.02×, `limb:aegis_ward#1` 0.03×, `limb:war_chant#0` 0.05×, `skill:stoneskin_flask` 0.06×.

**Other combinations far off the sum of their parts**, confirmed on fresh dice (15 tried):

- `class:cleric + support:dive_bomb + support:enduring_snares + unique:misers_loop`: measured 15.4, its parts predict 0.1. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJjbGVyaWMiLCJsdmwiOjUsInNraWxscyI6W3siaWQiOiJib25lX3ByaXNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiYXVzdGVyaXR5Il19LHsiaWQiOiJ3YXJwIiwicmFyaXR5IjoibWFnaWMiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJlbmR1cmluZ19zbmFyZXMiLCJkaXZlX2JvbWIiXSwibGltYiI6MH0seyJpZCI6Imxvb3NlX21hcnJvd2dydWJzIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ3YWxraW5nX21lZGl0YXRpb24iLCJtZWFzdXJlZF9ibG93cyJdfSx7ImlkIjoic3VtbW9uX3N3YXJtbGluZ3MiLCJyYXJpdHkiOiJtYWdpYyIsImxpbWIiOjB9XSwib2ZmIjoiY3JpdCIsImRlZiI6Im5vbmUiLCJnZWFyIjoibWFnaWMiLCJncyI6MTg4ODkyODMzNSwidW5pcXVlcyI6eyJoZWxtZXQiOiJncmF2ZWJsb29tIiwicmluZzEiOiJtaXNlcnNfbG9vcCJ9fQ:spar --seeds 30 --base-seed 1168050655`</details>

## Tuning reads

Standing tables to tune from. Advisory.

**What +10 of each attribute is worth**, median across the roster at L20 geared (share of output on the sparring lane, share of time survived on the survival clock):

| attribute | output | time survived | classes where it did nothing |
|---|---:|---:|---:|
| strength | +4% | +2% | 0 of 39 |
| finesse | +4% | 0% | 1 of 39 |
| intelligence | +4% | 0% | 0 of 39 |
| wisdom | +2% | 0% | 0 of 39 |
| prowess | 0% | 0% | 2 of 39 |
| fortitude | 0% | +5% | 0 of 39 |
| dexterity | 0% | 0% | 0 of 39 |
| charisma | 0% | +2% | 0 of 39 |
| willpower | 0% | +2% | 0 of 39 |
| vitality | 0% | +9% | 0 of 39 |

**Support power**, median output change across the hosts each gem works on. Strongest: `fire_walker` +1416%, `sundering_flight` +199%, `polyphony` +144%, `scorched_wake` +140%, `crescendo` +114%, `resounding_echo` +114%, `volley` +102%, `mana_feeder` +94%. Weakest: `orbital_sweep` -73%, `austerity` -51%, `septic_bargain` -51%, `pyre_legion` -36%, `rattling_salvo` -35%, `spirit_totem` -29%, `wraith_passage` -25%, `sweeping_blow` -20%.

**Against the target** of +10% to +15%: the median gem changes output by +8%. 23 in the band, 86 above it, 122 below it, 95 leave damage alone.

15 of these gems read off their own rig, because they need something a plain rig does not do: in the middle of a crowd (`alternating_strikes`, `unstable_flight`, `sidewinder`, `gyre`, `tethered_orbit`, `vortex`, `trueflight`, `crosswind`, `wild_abandon`); with a charge a second fed into its bank (`embargo`, `ravening`); with a guard raised (`guarded_casting`); against a plain dummy instead of a resistant one (`refraction`, `flameforged`, `rarefy`).

**Affix families** (211 measured on one magic piece against the same wardrobe without it, 11 never worn on the doll). Most output: `apply_poison` 2.11× on warrior, `apply_poison` 1.98× on magician, `apply_bleed` 1.71× on warrior, `apply_bleed` 1.64× on magician, `hadal_cold` 1.48× on magician, `hadal_cold` 1.46× on warrior, `proc_concussive` 1.4× on warrior, `creeper_barrow` 1.24× on warrior. Most time survived: `life_on_evade` 1.93× on warrior, `barnacle_crust` 1.74× on warrior, `chitin_plate` 1.59× on warrior, `life_on_hit` 1.58× on warrior, `life_on_evade` 1.54× on magician, `thorns` 1.54× on warrior. Moved nothing on these rigs: 3 families.

**What buffs, hexes, heals and wards add** (194 skills whose own numbers are not damage, at L20, against the same hero without them). Most output beside a plain strike: `infernal_bombardment` 14.1×, `summon_plaguefather` 6.4×, `summon_fire_golem` 4.83×, `summon_flame_sprite` 4.77×, `flame_totem` 4.77×, `shambler_horde` 4.25×, `bind_familiar` 4.22×, `reaper_swarm` 3.88×. Most time survived on the clock: `vampiric_presence` 11.85×, `repulsor_beacon` 11.85×, `summon_blade_wraith` 11.85×, `shambler_horde` 11.85×, `call_the_rift` 10.98×, `reaper_swarm` 10.25×, `summon_wraith` 9.04×, `infernal_bombardment` 6.63×. 35 moved neither at any band: their value lies outside these rigs, or they do nothing.

**Standing config numbers that move the headline rigs** (elasticity: % change in the metric per % change in the number). `hero_mana_per_level` → mana_floor_pct 0.18, `DEFENSE_CFG.evasion.weight` → dps_out 0.86, `DEFENSE_CFG.weight.refRadius` → dps_out -0.5, `DEFENSE_CFG.weight.refRadius` → mana_floor_pct 0.03, `DEFENSE_CFG.weight.radiusPow` → dps_out 0.04, `DEFENSE_CFG.weight.perPoise` → mana_floor_pct 0.02. 59 numbers moved nothing here.

**Provisional bands against the roster.** 24 of 96 band and tier rows have most of the roster outside the band. The measured spread is evidence for your sign-off, and no band changes on its own.

| metric | lane | tier | band | roster outside | measured p10 | median | p90 |
|---|---|---|---|---:|---:|---:|---:|
| player_deaths | parity | starter | L20 | 37 of 39 | 0.2 | 0.8 | 1 |
| player_deaths | parity | starter | L30 | 35 of 39 | 0 | 1 | 1 |
| player_deaths | parity | starter | L40 | 34 of 39 | 0 | 1 | 1 |
| player_deaths | parity | starter | L10 | 32 of 39 | 0 | 0.6 | 1 |
| ttk_wave_mean | parity | kitted | L10 | 28 of 37 | 9.5 | 23.3 | 45.8 |
| ttk_wave_mean | parity | kitted | L5 | 23 of 32 | 10.4 | 25.2 | 40.5 |
| player_deaths | parity | starter | L5 | 28 of 39 | 0 | 0.2 | 1 |
| ttk_wave_mean | parity | starter | L10 | 15 of 21 | 12.4 | 18.6 | 40.3 |
| ttk_wave_mean | parity | kitted | L40 | 27 of 38 | 6.7 | 25.7 | 48.6 |
| ttk_wave_mean | parity | kitted | L20 | 26 of 38 | 9.4 | 21.8 | 47.9 |
| ttk_wave_mean | parity | kitted | L30 | 26 of 38 | 8 | 23 | 49.6 |
| ttk_wave_mean | parity | starter | L5 | 19 of 28 | 10.2 | 17.1 | 45.4 |

## The instrument

Class expression at the top band: 38 read on the dummy, 1 need the sparring partner, 0 read only in the pack lanes, 0 mute.
Bestiary: 19674 rows measured, 100 bodies not fielded (passive or immortal fixtures). 161 bodies never swung at a hero standing idle within reach, so their threat reads as unmeasured: 102 have no skills, 31 carry kits with no damage, 6 are rooted, 7 lie in ambush, 9 only fight once fought, and 6 have a damage kit and legs and did not swing in a duel either (`cloud_grazer`, `kettle_minnow`, `sand_scorpion`, `star_grazer`, `white_hart`, `wool_aphid`).
How the bodies fought: on an idle hero the median first blow lands at 0.98s. In a duel, 21% of casts are melee, a body spends 17% of the fight within its own melee reach, and it uses 2 skills. No body pressed a skill that was refused.
Skills: 2930 rows across the bands; 907 read zero alone and are not ranked (buffs, auras and mines show nothing without a partner), 30 warned.
Suites: 91 scenarios, 15 of 105 graded metrics outside their provisional band, 12 warned.
Matrix: 116,806 of 116,806 eligible pairs probed (100%), deep lane on 24935 pairs. Verdicts: effective 76073, blind 25989, inert 11239, cost_only 1296, negligible 2209.
Against the committed ledger (8481 rows): 10512 not on file, 3734 measuring healthy. The ledger only changes through `matrix check --reconcile`.

## What ran, and what did not

| lane | units planned | ok | gate breach | crashed/killed | out of time or not run | episodes | core-hours |
|---|---:|---:|---:|---:|---:|---:|---:|
| baselines | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| audits | 4 | 4 | 0 | 0 | 0 | 0 | 0 |
| expression | 1 | 1 | 0 | 0 | 0 | 1,208 | 0.2 |
| census | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| suites | 1 | 1 | 0 | 0 | 0 | 910 | 0.3 |
| progression | 39 | 39 | 0 | 0 | 0 | 12,480 | 3.2 |
| skills | 5 | 5 | 0 | 0 | 0 | 8,790 | 0.9 |
| skills_vs | 18 | 18 | 0 | 0 | 0 | 24,192 | 3.7 |
| matchups | 22 | 22 | 0 | 0 | 0 | 13,734 | 4.2 |
| bestiary | 50 | 50 | 0 | 0 | 0 | 78,696 | 11.8 |
| attributes | 39 | 39 | 0 | 0 | 0 | 4,914 | 1.5 |
| affixes | 4 | 4 | 0 | 0 | 0 | 3,472 | 0.7 |
| assists | 7 | 7 | 0 | 0 | 0 | 4,704 | 1.7 |
| socket_play | 1 | 1 | 0 | 0 | 0 | 900 | 0.1 |
| globals | 4 | 4 | 0 | 0 | 0 | 1,704 | 0.2 |
| matrix | 136 | 136 | 0 | 0 | 0 | 221,192 | 31 |
| matrix_deep | 57 | 57 | 0 | 0 | 0 | 113,836 | 13.3 |
| search | 40 | 40 | 0 | 0 | 0 | 383,006 | 53.9 |
| archive_confirm | 39 | 39 | 0 | 0 | 0 | 22,864 | 5.5 |
| proposals | 48 | 48 | 0 | 0 | 0 | 13,968 | 3 |

Every planned unit ran.

Not simulated at all, by design: zone generation and XP pacing, event pressure, multiplayer, and real player skill. Pilots are simple policies, so kit ceilings are floors. Bands stay provisional until you sign them off.
