# Balance farm results

Data branch: machine-written by `.github/workflows/balance-farm.yml`. Do not edit by hand.

- `latest/` the newest night: `summary.json`, `digest.md`
- `nights/<date>/` one small record per night
- `trend.jsonl` one line per night
- `state/` what the next night builds on: the search archive, measured lane costs, row snapshot

Page: https://arianna-arpg.github.io/arpg-game-world/balance/

---

# Balance farm, night of 2026-11-30

Commit [87f48db803](https://github.com/arianna-arpg/arpg-game-world/commit/87f48db8039f6aa58e4f0f49bc56fa16356c7282), profile `full`. 664,627 episodes, 146 core-hours, 314 minutes end to end. [Run](https://github.com/arianna-arpg/arpg-game-world/actions/runs/46453504173).

## 🔴 Regressions

**1 new skill × support defect(s) since last night**: `corpse_feast|ephemeral|inert`. Forensics: `npm run sim -- matrix explain <skill> <support>`.

## What moved since last night

200 row(s) moved past their own noise and 10%. Largest first:

| row | before | after | change |
|---|---:|---:|---:|
| `monster:marsh_leviathan:warrior:L25:veteran` | 0.06 | 5.92 | +9767% |
| `monster:levin_medusa:magician:L25:veteran` | 0.19 | 5.07 | +2568% |
| `monster:chandler_queen:warrior:L12:veteran` | 0.1 | 2.56 | +2460% |
| `monster:rimewick:magician:L5:veteran` | 0.04 | 0.99 | +2375% |
| `monster:wilds_behemoth:magician:L12:veteran` | 0.12 | 2.94 | +2350% |
| `monster:abyssal_horror:magician:L12:veteran` | 0.14 | 2.53 | +1707% |
| `monster:crag_lynx:magician:L25:veteran` | 0.1 | 1.66 | +1560% |
| `monster:mere_sovereign:warrior:L25:veteran` | 0.1 | 1.62 | +1520% |
| `match:geared_breaker_l5:zombie:L5` | 21.53 | 284.97 | +1224% |
| `monster:deep_tidecaller:warrior:L12:veteran` | 0.15 | 1.53 | +920% |
| `monster:ordnance_master:magician:L5:veteran` | 0.77 | 7.8 | +913% |
| `monster:rimewick:warrior:L25:veteran` | 0.29 | 2.88 | +893% |
| `monster:salt_husk:magician:L12:veteran` | 0.62 | 6.06 | +877% |
| `monster:crypt_lich:warrior:L25:veteran` | 0.49 | 4.55 | +829% |
| `monster:khamsin_dervish:magician:L12:veteran` | 0.22 | 1.6 | +627% |
| `monster:snow_swimmer:magician:L12:veteran` | 0.45 | 3.2 | +611% |
| `monster:chandler_queen:magician:L12:veteran` | 0.23 | 1.52 | +561% |
| `match:kitted_skald_l10:zombie:L10` | 5.32 | 33.36 | +527% |
| `class:berserker:kitted:L5:pressure:floor` | 5.87 | 36.26 | +518% |
| `monster:shard_spire:magician:L12:veteran` | 1 | 5.59 | +459% |
| `monster:lorn_shade:warrior:L25:veteran` | 0.7 | 3.45 | +393% |
| `monster:glut_incarnate:warrior:L25:veteran` | 0.52 | 2.34 | +350% |
| `monster:great_aurochs:magician:L12:veteran` | 0.55 | 2.45 | +346% |
| `match:geared_swashbuckler_l5:blood_mite:L5` | 22.01 | 97.37 | +342% |
| `monster:phantasm:warrior:L12:veteran` | 0.42 | 1.84 | +338% |

## Top proposed numbers

Advisory. Nothing here has been applied, and each needs your sign-off. Each row re-measured the subject on dice the night had not seen, solved for a number through the real game, and verified it at common seeds. 20 outlier(s) did not hold up on fresh dice, or landed within 15% of their target, and were dropped.

| # | subject | change | metric: before → after | cohort target | verdict | guards |
|---:|---|---|---|---:|---|---|
| 1 | class `trapper` | `skills.caltrops.baseDamage.physical.0`: 3 → 7.5 (+1 lines, ×2.5) | kill_rate: 0 → 0.2 | 0.1 | moved | none moved |
| 2 | skill_assist `vampiric_presence` | `skills.vampiric_presence.delivery.aura.enemyDps.amount`: 9 → 5.1 | survived_sec: 120 → 10.6 | 23.9 | moved | none moved |
| 3 | support `fire_walker` | `supports.fire_walker.mods.0.value`: 0.5 → 0.2 (+1 lines, ×0.4) | dps_dummy: 227.1 → 88.9 | 16.2 | moved, closes 66% | none moved |
| 4 | skill `shambler_horde` | `monsters.grave_shambler.explodeOnDeath`: 2.2 → 0.88 | dps_dummy: 19394.7 → 7757.9 | 680.5 | moved, closes 62% | none moved |
| 5 | skill `arclight_rain` | `skills.arclight_rain.baseDamage.physical.0`: 5 → 2 (+3 lines, ×0.4) | dps_dummy: 348.4 → 139.4 | 93.2 | moved, closes 82% | none moved |
| 6 | class `firebrand` | `skills.trumpet_peal.baseDamage.lightning.0`: 7 → 18 (+1 lines, ×2.5) | kill_rate: 0 → 0 | 0 | moved, closes 70% | none moved |
| 7 | skill `marshlight` | `skills.marshlight.baseDamage.chaos.0`: 9 → 3.6 (+1 lines, ×0.4) | dps_dummy: 264.2 → 105.8 | 98.9 | moved | none moved |
| 8 | skill `mirespume` | `skills.mirespume.baseDamage.chaos.0`: 11 → 4.5 (+1 lines, ×0.41) | dps_dummy: 238.6 → 97.8 | 98.9 | moved | none moved |
| 9 | skill `infernal_bombardment` | `monsters.bombard_demon.explodeOnDeath`: 1.6 → 0.67 | dps_dummy: 15917 → 6703.3 | 6676.7 | moved | none moved |
| 10 | skill `glare_ice` | `skills.glare_ice.baseDamage.cold.0`: 4 → 10 (+1 lines, ×2.5) | dps_dummy: 1.3 → 3.3 | 4 | moved, closes 72% | none moved |
| 11 | skill `scattergun` | `skills.scattergun.baseDamage.physical.0`: 4 → 10 (+1 lines, ×2.5) | dps_dummy: 7.4 → 18.5 | 23.3 | moved, closes 70% | none moved |
| 12 | support `resounding_echo` | `supports.resounding_echo.mods.0.value`: 1 → 0.49 (+1 lines, ×0.49) | dps_dummy: 34.6 → 14.8 | 17 | moved | none moved |
| 13 | support `volley` | `supports.volley.mods[stat=damage].value`: -0.25 → -0.63 | dps_dummy: 15.7 → 7.8 | 7.7 | moved | none moved |
| 14 | skill `keening_shriek` | `skills.keening_shriek.baseDamage.physical.0`: 4 → 7.6 (+1 lines, ×1.9) | dps_dummy: 1.9 → 3.7 | 3.6 | moved | none moved |
| 15 | support `sundering_flight` | `supports.sundering_flight.fissureTrail.damageScale`: 0.4 → 0.16 | dps_dummy: 50 → 30.5 | 20 | moved, closes 65% | none moved |

<details><summary>Repro commands</summary>

1. `npm run sim -- whatif --knob 'skills.caltrops.baseDamage*2.5' --scenarios pressure:trapper:30 --seeds 30 --base-seed 3794379611`. Same change at other bands: `pressure:trapper:5` 0.4→0.6, `pressure:trapper:10` 0.2→0.6, `pressure:trapper:20` 0.1→0.3, `pressure:trapper:40` 0→0.2
2. `npm run sim -- whatif --knob 'skills.vampiric_presence.delivery.aura.enemyDps.amount*0.57' --scenarios assist:vampiric_presence:live:40 --seeds 30 --base-seed 3794379611`. Same change at other bands: `assist:vampiric_presence:live:5` 120→120, `assist:vampiric_presence:live:10` 120→120, `assist:vampiric_presence:live:20` 120→120
3. `npm run sim -- whatif --knob 'supports.fire_walker.mods*0.4' --scenarios socketed:dash_strike:fire_walker:20 --seeds 30 --base-seed 3794379611`
4. `npm run sim -- whatif --knob 'monsters.grave_shambler.explodeOnDeath*0.4' --scenarios skill:shambler_horde:40 --seeds 30 --base-seed 3794379611`. Other dials on this metric (elasticity): cooldown -0.71, useTime -0.36. Same change at other bands: `skill:shambler_horde:5` 257.8→103.1, `skill:shambler_horde:10` 768.4→307.4, `skill:shambler_horde:20` 3055.9→1222.4
5. `npm run sim -- whatif --knob 'skills.arclight_rain.baseDamage*0.4' --scenarios skill:arclight_rain:40 --seeds 30 --base-seed 3794379611`. Other dials on this metric (elasticity): baseDamage 1, useTime 0.18, cooldown -0.17. Same change at other bands: `skill:arclight_rain:5` 153.2→61.3, `skill:arclight_rain:10` 185.9→74.3, `skill:arclight_rain:20` 234.8→93.9
6. `npm run sim -- whatif --knob 'skills.trumpet_peal.baseDamage*2.5' --scenarios parity:firebrand:40 --seeds 30 --base-seed 3794379611`. Same change at other bands: `parity:firebrand:5` 0→0.1, `parity:firebrand:10` 0→0.1, `parity:firebrand:20` 0→0
7. `npm run sim -- whatif --knob 'skills.marshlight.baseDamage*0.4' --scenarios skill:marshlight:10 --seeds 30 --base-seed 3794379611`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.68, manaCost -0.03. Same change at other bands: `skill:marshlight:5` 226.4→90.6, `skill:marshlight:20` 319.7→128.3, `skill:marshlight:40` 450.6→179.5
8. `npm run sim -- whatif --knob 'skills.mirespume.baseDamage*0.41' --scenarios skill:mirespume:10 --seeds 30 --base-seed 3794379611`. Other dials on this metric (elasticity): baseDamage 1, useTime -0.59. Same change at other bands: `skill:mirespume:5` 209.1→85.8, `skill:mirespume:20` 286.2→117.3, `skill:mirespume:40` 394→161.5
9. `npm run sim -- whatif --knob 'monsters.bombard_demon.explodeOnDeath*0.42' --scenarios skill:infernal_bombardment:40 --seeds 30 --base-seed 3794379611`. Other dials on this metric (elasticity): cooldown -0.75, useTime -0.03. Same change at other bands: `skill:infernal_bombardment:5` 239.1→102.3, `skill:infernal_bombardment:10` 682→289.6, `skill:infernal_bombardment:20` 2621.2→1106
10. `npm run sim -- whatif --knob 'skills.glare_ice.baseDamage*2.5' --scenarios skill:glare_ice:40 --seeds 30 --base-seed 3794379611`. Other dials on this metric (elasticity): cooldown -1.34, baseDamage 1. Same change at other bands: `skill:glare_ice:5` 0.8→1.9, `skill:glare_ice:10` 0.8→2.1, `skill:glare_ice:20` 1→2.4
11. `npm run sim -- whatif --knob 'skills.scattergun.baseDamage*2.5' --scenarios skill:scattergun:10 --seeds 30 --base-seed 3794379611`. Other dials on this metric (elasticity): baseDamage 1. Same change at other bands: `skill:scattergun:5` 6.5→16.2, `skill:scattergun:20` 8.6→21.4, `skill:scattergun:40` 11.5→28.7
12. `npm run sim -- whatif --knob 'supports.resounding_echo.mods*0.49' --scenarios socketed:dissonance:resounding_echo:20 --seeds 30 --base-seed 3794379611`
13. `npm run sim -- whatif --knob 'supports.volley.mods[stat=damage].value*2.5' --scenarios socketed:maelstrom_orb:volley:20 --seeds 30 --base-seed 3794379611`
14. `npm run sim -- whatif --knob 'skills.keening_shriek.baseDamage*1.9' --scenarios skill:keening_shriek:40 --seeds 30 --base-seed 3794379611`. Other dials on this metric (elasticity): baseDamage 1, cooldown -0.89. Same change at other bands: `skill:keening_shriek:5` 1.1→2.1, `skill:keening_shriek:10` 1.2→2.3, `skill:keening_shriek:20` 1.4→2.7
15. `npm run sim -- whatif --knob 'supports.sundering_flight.fissureTrail.damageScale*0.4' --scenarios socketed:ball_lightning:sundering_flight:20 --seeds 30 --base-seed 3794379611`

Run from commit `87f48db8039f6aa58e4f0f49bc56fa16356c7282`.
</details>

Too noisy to call: class `resonator`, skill `requiem`. The solved number moved each by less than its own seed-to-seed spread, so these need a calmer rig or more seeds before they mean anything.

### Combinations that run away

Confirmed on fresh dice at 20 times or more what their parts predict. A number this far out usually means damage feeding itself, so no single number fixes it: each needs a call on whether the feedback should be bounded.

- `class:warrior + support:accelerando + support:unleash + support:seismic_march`: measured 3.0e+12 damage per second, its parts predict 5743.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ3YXJyaW9yIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImRldG9uYXRlX21pbmVzIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiZG9taW5pb25fdGl0aGUiLCJkZWF0aHNfZG9vciIsInRyaXB3aXJlIiwiZGVsaWJlcmF0ZV9ydWluIl19LHsiaWQiOiJjb21idXN0aW9uX3N0cmlrZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInNlaXNtaWNfbWFyY2giLCJhY2NlbGVyYXRlZCIsInVubGVhc2giLCJzY2F0dGVyZWRfY2FzY2FkZSJdfSx7ImlkIjoiZmxhbWVfYmxhc3QiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImFjY2VsZXJhbmRvIiwiZWZmaWNpZW5jeSJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjoxMjc3MTgyMDI3fQ:spar --seeds 30 --base-seed 3794379611`</details>
- `class:berserker + unique:cindervigil + primary:orbital_blades + support:unleash`: measured 1.5e+10 damage per second, its parts predict 3610. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoib3JiaXRhbF9ibGFkZXMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJyaW5naW5nX3JlcG9ydCIsImNhc3Rfb25fb3ZlcmNoYXJnZSJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImJvbmVfY2FnZSIsInJhcml0eSI6InJhcmUifSx7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsibWVhc3VyZWRfYmxhZGUiXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MTk1ODI4NTA3NCwidW5pcXVlcyI6eyJhbXVsZXQiOiJzdG9ybWNhbGwiLCJoZWxtZXQiOiJjaW5kZXJ2aWdpbCJ9fQ:spar --seeds 30 --base-seed 3794379611`</details>
- `class:guardian + support:teeming_vein + support:ignite_chance + support:cascade`: measured 1.8e+9 damage per second, its parts predict 265.7. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJndWFyZGlhbiIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJjb21idXN0aW9uX3N0cmlrZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNyb3dkX2Zhdm9yIiwic2hvY2tfY2hhbmNlIiwiY2FzY2FkZSIsImNoYW1iZXJlZF9jYXN0aW5nIl19LHsiaWQiOiJmcm9zdGJvbHQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJjYXN0X29uX2JsZWVkIiwiYXJjaW5nIiwiaWduaXRlX2NoYW5jZSIsInRlZW1pbmdfdmVpbiJdfSx7ImlkIjoicmFpbl9vZl9hc2giLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJldmFzaW9uIiwiZ2VhciI6InJhcmUiLCJncyI6MTI0MTQzMTc2NywidW5pcXVlcyI6eyJnbG92ZXMiOiJ0aXRhbnNfZ3Jhc3AiLCJoZWxtZXQiOiJncmF2ZWJsb29tIn19:spar --seeds 30 --base-seed 3794379611`</details>
- `class:tamer + unique:cinder_conductor + support:unleash + support:resounding_echo`: measured 2.7e+8 damage per second, its parts predict 13.4. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ0YW1lciIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJsb2Rlc3RvbmUiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJibG9vZF9wcmljZSIsImF0X3RoZV9icmluayIsInNsb3dfYnJldyJdfSx7ImlkIjoic29wb3JpZmljX3ZlaWwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJjb25jZW50cmF0ZWQiLCJ1bmxlYXNoIiwicmVzb3VuZGluZ19lY2hvIiwic3BlbGxfZWNobyJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJjaGlsbF9jaGFuY2UiLCJwb2x5cGhvbnkiLCJzcGlyaXRfdG90ZW0iLCJ1cHJvb3RlciJdfSx7ImlkIjoid2FyX2NoYW50IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiY3JlZXBpbmdfZnVtZXMiLCJtYWRkZW5pbmdfbWlhc21hIiwicml0YXJkYW5kbyIsInVwcm9vdGVyIl0sImxpbWIiOjB9XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjY2ODE2NTYxOCwidW5pcXVlcyI6eyJhbXVsZXQiOiJjaW5kZXJfY29uZHVjdG9yIiwiY2hlc3QiOiJ0aGVfdW5tb3ZlZCJ9fQ:spar --seeds 30 --base-seed 3794379611`</details>
- `class:berserker + unique:cinderstep + primary:orbital_blades + support:unleash`: measured 5.6e+7 damage per second, its parts predict 8190.4. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZXJzZXJrZXIiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoib3JiaXRhbF9ibGFkZXMiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJmbGVldGZvb3QiLCJyaW5naW5nX3JlcG9ydCIsImNhc3Rfb25fb3ZlcmNoYXJnZSJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZyb3N0Z3VhcmQiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsib3N0aW5hdG8iLCJtb25vbGl0aCJdfSx7ImlkIjoib3ZlcmNsb2NrIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImF0X3RoZV9icmluayIsIm1lYXN1cmVkX2JsYWRlIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjg2OTc4ODUxNywidW5pcXVlcyI6eyJib290cyI6ImNpbmRlcnN0ZXAifX0:spar --seeds 30 --base-seed 3794379611`</details>
- `class:resonator + support:accelerando + primary:grit_stance + support:unleash`: measured 8252523.6 damage per second, its parts predict 26936.6. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjQwLCJza2lsbHMiOlt7ImlkIjoiZ3JpdF9zdGFuY2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxLCJzdXBwb3J0cyI6WyJyYXZlbmluZyJdfSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwic2NhdHRlcmVkX2Nhc2NhZGUiXX0seyJpZCI6ImZsYW1lX2JsYXN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJhY2NlbGVyYW5kbyIsImVmZmljaWVuY3kiXX0seyJpZCI6InJlcHVsc29yX2JlYWNvbiIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZmxlZXRmb290Il19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjo4Njk3ODg1MTcsInVuaXF1ZXMiOnsiYmVsdCI6InBhbGVfYmFyZ2FpbiIsInJpbmcxIjoiY29hbF9yZW1lbWJlcmVkIn19:spar --seeds 30 --base-seed 3794379611`</details>
- `class:tamer + support:heavy_caliber + primary:pyroclast_bolt + unique:the_unmoved`: measured 12141.8 damage per second, its parts predict 13.1. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ0YW1lciIsImx2bCI6NDAsInNraWxscyI6W3siaWQiOiJweXJvY2xhc3RfYm9sdCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbImRlc3BlcmF0ZV9tZWFzdXJlcyIsImhlYXZ5X2NhbGliZXIiLCJjYXN0X29uX2JsZWVkIiwic2FuY3RhbF9jYXV0ZXJ5Il19LHsiaWQiOiJpbmZlcm5hbF9ib21iYXJkbWVudCIsInJhcml0eSI6ImxlZ2VuZGFyeSJ9LHsiaWQiOiJmcm9zdGd1YXJkIiwicmFyaXR5IjoibGVnZW5kYXJ5In0seyJpZCI6Indhcl9jaGFudCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbImNyZWVwaW5nX2Z1bWVzIiwibWFkZGVuaW5nX21pYXNtYSIsInJpdGFyZGFuZG8iXSwibGltYiI6MX1dLCJvZmYiOiJjcml0IiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjY2ODE2NTYxOCwidW5pcXVlcyI6eyJjaGVzdCI6InRoZV91bm1vdmVkIn19:spar --seeds 30 --base-seed 3794379611`</details>
- `class:skald + support:summon_phantasm + support:deliberate_ruin + support:ignite_chance`: measured 4307.3 damage per second, its parts predict 26.3. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJza2FsZCIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJtYXJrIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImRlbGliZXJhdGVfcnVpbiIsIm9zdGluYXRvIiwiY3Jvd2RfZmF2b3IiXX0seyJpZCI6ImhheW1ha2VyIiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbIm1pbmVyYWxfdHVuaW5nIiwic3VtbW9uX3BoYW50YXNtIiwiY2FzdF93aGlsZV9ndWFyZGluZyJdLCJsaW1iIjowfSx7ImlkIjoiZGV0b25hdGVfbWluZXMiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbIndyYWl0aF9wYXNzYWdlIl19LHsiaWQiOiJib2lsX292ZXIiLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsic3VtbW9uX3BoYW50YXNtIiwiaWduaXRlX2NoYW5jZSIsInBoYW50YXNtYWxfZWNobyJdfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJsaWZlIiwiZ2VhciI6InJhcmUiLCJncyI6MTEyMjc1NzA5MSwidW5pcXVlcyI6eyJjaGVzdCI6ImhvbGxvd19zb3ZlcmVpZ24ifX0:spar --seeds 30 --base-seed 3794379611`</details>
- `class:pyromancer + support:phantasmal_echo + support:taut_wire + support:summon_phantasm`: measured 2219.6 damage per second, its parts predict 6.8. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJweXJvbWFuY2VyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoibWFyayIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiYmxvb2RfdG9sbCIsInRhdXRfd2lyZSJdfSx7ImlkIjoiYmVja29uX3BhbGV3aXNwcyIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsid2VhdGhlcnZhbmUiLCJtZWFzdXJlZF9ibG93cyJdfSx7ImlkIjoiYm9pbF9vdmVyIiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbInN1bW1vbl9waGFudGFzbSIsImlnbml0ZV9jaGFuY2UiLCJwaGFudGFzbWFsX2VjaG8iXX1dLCJvZmYiOiJzcGVlZCIsImRlZiI6Im5vbmUiLCJnZWFyIjoibWFnaWMiLCJncyI6MTQ4NzA1NzkyMCwidW5pcXVlcyI6eyJoZWxtZXQiOiJncmF2ZWJsb29tIn19:spar --seeds 30 --base-seed 3794379611`</details>
- `class:warrior + unique:cinderstep + support:crescendo + support:load_bearing_flaw`: measured 774.1 damage per second, its parts predict 2.9. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJ3YXJyaW9yIiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6Im1hcmsiLCJyYXJpdHkiOiJsZWdlbmRhcnkifSx7ImlkIjoiY2luZGVyX3N3YXJtIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsicGFsbGlkX3RvdWNoIiwic2VwdGljX2JhcmdhaW4iLCJibG9vZF9wcmljZSIsImNhc3Rfb25faGlnaF9yb2xsIl19LHsiaWQiOiJhZWdpc193YXJkIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsiY2FzY2FkZSIsImNyZXNjZW5kbyIsIm5vX21hbnNfbGFuZCIsImxpbWJyZWF2ZXIiXSwibGltYiI6MH0seyJpZCI6InNoYWRvd19jbG9uZSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJjYXN0X29uX2hpZ2hfcm9sbCIsImxvYWRfYmVhcmluZ19mbGF3IiwiZG9taW5pb25fdGl0aGUiXSwibGltYiI6MX1dLCJvZmYiOiJjcml0IiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjEzMzEwNTQ3MzcsInVuaXF1ZXMiOnsiYm9vdHMiOiJjaW5kZXJzdGVwIiwicmluZzEiOiJzaGFyZWRfY3VwIn19:spar --seeds 30 --base-seed 3794379611`</details>

### Flagged for your decision

The numbers an author would reach for did not move these enough. They are not proposals: each needs a call on whether the mechanic is right, and none has been touched.

- class `chronomancer`: The numbers an author would reach for barely move this: skills.stasis_lock.baseDamage ×2.5 closes 12%; classes.chronomancer.attributes ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `beguiler`: The numbers an author would reach for barely move this: skills.beguile.baseDamage ×2.5 closes 9%; classes.beguiler.attributes ×2.5 closes 17%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- skill `hurricane`: The numbers an author would reach for barely move this: skills.hurricane.baseDamage ×2.5 closes 13%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- support `orbital_sweep`: The numbers an author would reach for barely move this: supports.orbital_sweep.mods[stat=damage].value ×2.5 closes 3%; supports.orbital_sweep.mods ×2.5 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- support `septic_bargain`: The numbers an author would reach for barely move this: supports.septic_bargain.mods ×2.5 closes 19%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- class `hivecaller`: The numbers an author would reach for barely move this: classes.hivecaller.attributes ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `poise_on_hit`: The numbers an author would reach for barely move this: affixes.poise_on_hit.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `vs_hardcc`: The numbers an author would reach for barely move this: affixes.vs_hardcc.tiers.*.ranges ×1 closes 0%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `crowd_damage`: The numbers an author would reach for barely move this: affixes.crowd_damage.tiers.*.ranges ×2.5 closes 1%. The cause may not be numeric, so this needs your decision rather than a tuning pass.
- affix `max_lightning`: The numbers an author would reach for barely move this: affixes.max_lightning.tiers.*.ranges ×0.4 closes 24%. The cause may not be numeric, so this needs your decision rather than a tuning pass.

## Outliers

423 rows sit far from their cohort (log-scale median and MAD, z ≥ 3 and a ratio past 1.8× or 0.55×), 115 of them new tonight. Warned rows and zero rows never enter a cohort.

| | kind | subject | metric | value | cohort median | ratio | z | cohort |
|---|---|---|---|---:|---:|---:|---:|---|
|  | support | `fire_walker` | output_multiplier | 15.2 | 1 | 14.72× | 38.3 | supports · effective hosts |
|  | support | `orbital_sweep` | output_multiplier | 0.3 | 1 | 0.26× | -19 | supports · effective hosts |
| 🆕 | interaction | `class:warrior + support:accelerando + support:unleash + support:seismic_march` | dps_out | 5.0e+9 | 5743.3 | 870583.54× | 15.3 | L40 main effects |
|  | support | `sundering_flight` | output_multiplier | 3 | 1 | 2.9× | 15.2 | supports · effective hosts |
|  | support | `polyphony` | output_multiplier | 2.4 | 1 | 2.37× | 12.3 | supports · effective hosts |
|  | support | `scorched_wake` | output_multiplier | 2.4 | 1 | 2.33× | 12 | supports · effective hosts |
|  | monster_threat | `altar_taper` | dps_in | 0 | 17.4 | 0× | -12 | L25 · magician · body |
|  | monster_threat | `banshee` | dps_in | 0 | 17.4 | 0× | -11.1 | L25 · magician · body |
|  | support | `septic_bargain` | output_multiplier | 0.5 | 1 | 0.48× | -10.6 | supports · effective hosts |
|  | support | `austerity` | output_multiplier | 0.5 | 1 | 0.48× | -10.6 | supports · effective hosts |
|  | class | `chronomancer` | kill_rate | 0 | 0.5 | 0.02× | -10.4 | L40 · kitted · pressure · kill_rate |
|  | support | `crescendo` | output_multiplier | 2.1 | 1 | 2.08× | 10.4 | supports · effective hosts |
|  | support | `resounding_echo` | output_multiplier | 2.1 | 1 | 2.08× | 10.4 | supports · effective hosts |
|  | monster_threat | `seatless_usher` | dps_in | 0.1 | 17.4 | 0× | -10.1 | L25 · magician · body |
|  | monster_threat | `hadal_lantern` | dps_in | 0.1 | 15.3 | 0× | -10 | L12 · magician · body |
|  | class | `chronomancer` | kill_rate | 0 | 0.5 | 0.02× | -9.9 | L20 · kitted · pressure · kill_rate |
| 🆕 | interaction | `class:pyromancer + support:phantasmal_echo + support:taut_wire + support:summon_phantasm` | dps_out | 2591.4 | 6.8 | 378.98× | 9.9 | L5 main effects |
|  | class | `chronomancer` | kill_rate | 0 | 0.5 | 0.04× | -9.7 | L5 · geared · pressure · kill_rate |
|  | support | `volley` | output_multiplier | 2 | 1 | 1.96× | 9.6 | supports · effective hosts |
|  | monster_threat | `formic_gluewright` | dps_in | 0.1 | 17.4 | 0.01× | -9.2 | L25 · magician · body |
|  | support | `mana_feeder` | output_multiplier | 1.9 | 1 | 1.88× | 9 | supports · effective hosts |
|  | monster_threat | `dream_tick` | dps_in | 0.1 | 15.3 | 0.01× | -8.9 | L12 · magician · body |
|  | class | `chronomancer` | kill_rate | 0 | 0.6 | 0.02× | -8.7 | L30 · kitted · pressure · kill_rate |
|  | support | `elemental_conduction` | output_multiplier | 1.9 | 1 | 1.81× | 8.4 | supports · effective hosts |
|  | support | `alternating_strikes` | output_multiplier | 1.9 | 1 | 1.81× | 8.4 | supports · effective hosts |

<details><summary>Re-measure any of these</summary>

- fire_walker: `npm run sim -- run --refs socketed:dash_strike:fire_walker:20 --seeds 10`
- orbital_sweep: `npm run sim -- run --refs socketed:arcswarm:orbital_sweep:20 --seeds 10`
- sundering_flight: `npm run sim -- run --refs socketed:ball_lightning:sundering_flight:20 --seeds 10`
- polyphony: `npm run sim -- run --refs socketed:shamans_call:polyphony:20 --seeds 10`
- scorched_wake: `npm run sim -- run --refs socketed:blinding_ichor:scorched_wake:20 --seeds 10`
- altar_taper: `npm run sim -- run --refs threat:starter_magician_l25:altar_taper:25 --seeds 10`
- banshee: `npm run sim -- run --refs threat:starter_magician_l25:banshee:25 --seeds 10`
- septic_bargain: `npm run sim -- run --refs socketed:flame_wave:septic_bargain:20 --seeds 10`
- austerity: `npm run sim -- run --refs socketed:corpse_explosion:austerity:20 --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:40:kitted --seeds 10`
- crescendo: `npm run sim -- run --refs socketed:bile_spray:crescendo:20 --seeds 10`
- resounding_echo: `npm run sim -- run --refs socketed:dissonance:resounding_echo:20 --seeds 10`
- seatless_usher: `npm run sim -- run --refs threat:starter_magician_l25:seatless_usher:25 --seeds 10`
- hadal_lantern: `npm run sim -- run --refs threat:starter_magician_l12:hadal_lantern:12 --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:20:kitted --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:5:geared --seeds 10`
- volley: `npm run sim -- run --refs socketed:maelstrom_orb:volley:20 --seeds 10`
- formic_gluewright: `npm run sim -- run --refs threat:starter_magician_l25:formic_gluewright:25 --seeds 10`
- mana_feeder: `npm run sim -- run --refs socketed:radiant_lance:mana_feeder:20 --seeds 10`
- dream_tick: `npm run sim -- run --refs threat:starter_magician_l12:dream_tick:12 --seeds 10`
- chronomancer: `npm run sim -- run --refs pressure:chronomancer:30:kitted --seeds 10`
- elemental_conduction: `npm run sim -- run --refs socketed:impale_lance:elemental_conduction:20 --seeds 10`
- alternating_strikes: `npm run sim -- run --refs socketed:earthquake:alternating_strikes:20 --seeds 10`

</details>

## Build search

85,675 candidates tonight (21,541 refused by the real gates), 2,590,427 over 32 night(s). The archive holds 1440 elite rows; 1427 were re-measured on this commit and 60 no longer pass the gates. Tried so far in a legal build: 39 of 39 classes, 576 of 576 primarys, 604 of 604 skills, 456 of 456 supports, 45 of 45 uniques.

| band | objective | build (top factors) | value | × band median | repro |
|---|---|---|---:|---:|---|
| L5 | offense | `class:runeweaver` `off:speed` `def:life` `gear:rare` `skill:orb_of_storms` | 78164.6 | 2129.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJydW5ld2VhdmVyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoib3JiX29mX3N0b3JtcyIsInJhcml0eSI6Im1hZ2ljIiwib3ZlciI6MSwic3VwcG9ydHMiOlsiZmxlZXRmb290Il19LHsiaWQiOiJzdG9ybWJpbmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJ0ZW1wZXN0X3JhbmdlIl19LHsiaWQiOiJlbWJlcmJpbmQiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJmbGVldGluZ19kZXZvdGlvbiIsImJvbmRicmVha2VyIiwiYWNjZWxlcmFuZG8iLCJibG9vZF90b2xsIl19LHsiaWQiOiJpY2Vfc2hhcmRzIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsic2hhdHRlcmdsYXNzIiwibW91bnRpbmdfZnJlbnp5IiwicGFydGluZ19qdWRnZW1lbnQiLCJzdW5kZXJpbmdfZmxpZ2h0Il19XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJsaWZlIiwiZ2VhciI6InJhcmUiLCJncyI6NzQwOTE4MjQ1LCJ1bmlxdWVzIjp7ImFtdWxldCI6InN0b3JtY2FsbCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ --seeds 8 --base-seed 4067164213`</details> |
| L5 | offense | `class:chronomancer` `off:crit` `def:ward` `gear:magic` `skill:strangler_seed` | 50581.9 | 1377.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJjaHJvbm9tYW5jZXIiLCJsdmwiOjUsInNraWxscyI6W3siaWQiOiJzdHJhbmdsZXJfc2VlZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsic2NhdHRlcmVkX2Nhc2NhZGUiLCJjYXN0X29uX2RhbWFnZV90YWtlbiJdfSx7ImlkIjoic3Rvcm1fcHlsb24iLCJyYXJpdHkiOiJtYWdpYyIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImxpbmdlcmluZyIsInN0YXRpY19idWlsZHVwIl19LHsiaWQiOiJzdW1tb25fYm9uZV9nb2xlbSIsInJhcml0eSI6InJhcmUiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJtZWFzdXJlZF9ibG93cyIsInRpdGFuaWMiLCJtYXJyb3dib3VuZF92aWdvciJdLCJsaW1iIjowfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZ2F0aGVyZWRfY2FzdGluZyJdfV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6Im1hZ2ljIiwiZ3MiOjE2MzM1OTU0NTAsInVuaXF1ZXMiOnsiYW11bGV0Ijoic3Rvcm1jYWxsIiwiaGVsbWV0IjoiZ3JhdmVibG9vbSJ9fQ --seeds 8 --base-seed 61575580`</details> |
| L5 | clear | `class:resonator` `off:speed` `def:none` `gear:rare` `skill:verdict` | 6 | 12.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJyZXNvbmF0b3IiLCJsdmwiOjUsInNraWxscyI6W3siaWQiOiJ2ZXJkaWN0IiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJ2b2lkcmVuZCIsImNhc3Rfb25fZmxhd2xlc3MiXSwibGltYiI6MX0seyJpZCI6ImNvbnNlY3JhdGlvbiIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInRhdXRfd2lyZSIsIndoaXJsaW5nX3NpZ2lsIl0sImxpbWIiOjB9LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoxfSx7ImlkIjoidHJhbnNmaXhpbmdfZ2F6ZSIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiZnJlZXplX2NoYW5jZSJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjM3NzkyODUyOSwidW5pcXVlcyI6eyJnbG92ZXMiOiJ0aXRhbnNfZ3Jhc3AiLCJoZWxtZXQiOiJncmF2ZWJsb29tIn19 --seeds 8 --base-seed 2786408516`</details> |
| L5 | clear | `class:cryomancer` `off:crit` `def:evasion` `gear:magic` `skill:static_field` | 6 | 12.9× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJjcnlvbWFuY2VyIiwibHZsIjo1LCJza2lsbHMiOlt7ImlkIjoic3RhdGljX2ZpZWxkIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJtb25vbGl0aCIsInJhdmVuaW5nIl19LHsiaWQiOiJiZWNrb25fcGFsZXdpc3BzIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsiY29tbXVuYWxfcml0ZXMiLCJoaWRkZW5fcmVzZXJ2ZXMiXX0seyJpZCI6ImxvbmdfY29sZCIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInNpZWdlYnJlYWtlciIsImRvbWluaW9uX3RpdGhlIiwid2lkZW5pbmciLCJtYW5hX2ZlZWRlciJdLCJsaW1iIjowfSx7ImlkIjoiY2lycnVzX3ZlaWwiLCJyYXJpdHkiOiJsZWdlbmRhcnkifV0sIm9mZiI6ImNyaXQiLCJkZWYiOiJldmFzaW9uIiwiZ2VhciI6Im1hZ2ljIiwiZ3MiOjQ3Mjg1MDQxOX0 --seeds 8 --base-seed 342764508`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:gather_the_dead` | 94594.2 | 2023.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJnYXRoZXJfdGhlX2RlYWQiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiY29ycHNlX3dhZ29uIiwiaGl2ZWJvcm4iXX0seyJpZCI6InN1bW1vbl9zY2FyZWNyb3ciLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJ0aXRhbmljIiwiYWxhY3JpdHkiLCJzbGlwc3RyZWFtIl19LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJkZXNwZXJhdGlvbiJdfV0sIm9mZiI6ImRhbWFnZSIsImRlZiI6ImFybW9yIiwiZ2VhciI6InJhcmUiLCJncyI6MTgyOTU0NzkyNiwidW5pcXVlcyI6eyJjaGVzdCI6InRoZV91bm1vdmVkIiwicmluZzEiOiJlbWJlcmJyYW5kIn19 --seeds 8 --base-seed 644641844`</details> |
| L10 | offense | `class:magician` `off:damage` `def:armor` `gear:rare` `skill:purity_of_fire` | 91031.5 | 1947.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJtYWdpY2lhbiIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJwdXJpdHlfb2ZfZmlyZSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJ3YXJkaW5nX2ZsZXNoIl19LHsiaWQiOiJzdW1tb25fc2NhcmVjcm93IiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsidGl0YW5pYyIsImFsYWNyaXR5Iiwic2xpcHN0cmVhbSJdfSx7ImlkIjoiZ3Jhc3BpbmdfY2hhc20iLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJibG9vZF90b2xsIiwic3BsaW50ZXJlZF9lYXJ0aCIsImFjY2VsZXJhbmRvIiwiZGVzcGVyYXRpb24iXX1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjE4Mjk1NDc5MjYsInVuaXF1ZXMiOnsiY2hlc3QiOiJ0aGVfdW5tb3ZlZCIsInJpbmcxIjoiZW1iZXJicmFuZCJ9fQ --seeds 8 --base-seed 644641844`</details> |
| L10 | clear | `class:warlord` `off:speed` `def:ward` `gear:rare` `skill:blood_mortgage` | 6 | 20.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJ3YXJsb3JkIiwibHZsIjoxMCwic2tpbGxzIjpbeyJpZCI6ImJsb29kX21vcnRnYWdlIiwicmFyaXR5IjoicmFyZSIsInN1cHBvcnRzIjpbImFjY2VsZXJhdGVkIl0sImxpbWIiOjB9LHsiaWQiOiJkb29tX2JlbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJtZWFzdXJlZF9ibGFkZSJdfSx7ImlkIjoia2VlbmluZ19zaHJpZWsiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzcXVhcmVfc2lnaWwiLCJjYXN0X3doaWxlX2NoYW5uZWxpbmciLCJjb25jdXNzaXZlX2Jsb3dzIiwic2hhdHRlcmdsYXNzIl19LHsiaWQiOiJoZWFsaW5nX3N0cmVhbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjEsInN1cHBvcnRzIjpbIndyYWl0aF9wYXNzYWdlIiwiZGVzcGVyYXRlX21lYXN1cmVzIiwic2xvd19icmV3Il19XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJ3YXJkIiwiZ2VhciI6InJhcmUiLCJncyI6MzY3NzczNjIwLCJ1bmlxdWVzIjp7ImJvb3RzIjoid2FuZGVyZXJzX3dha2UiLCJyaW5nMSI6InNoYXJlZF9jdXAifX0 --seeds 8 --base-seed 2012835726`</details> |
| L10 | clear | `class:summoner` `off:speed` `def:evasion` `gear:rare` `skill:detonate_mines` | 6 | 20.3× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJzdW1tb25lciIsImx2bCI6MTAsInNraWxscyI6W3siaWQiOiJkZXRvbmF0ZV9taW5lcyIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJ0YXV0X3dpcmUiLCJvc3RpbmF0byJdfSx7ImlkIjoic2hhdHRlcmNob3JkIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJyZXNvdW5kaW5nX2VjaG8iLCJjYXNjYWRlIl0sImxpbWIiOjF9LHsiaWQiOiJ2YW1waXJpY19lbWJyYWNlIiwicmFyaXR5IjoibWFnaWMiLCJzdXBwb3J0cyI6WyJzaWVnZWJyZWFrZXIiLCJzbG93X21hdGNoIl19LHsiaWQiOiJtYXJrIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsiZW1iYXJnbyIsImRlc3BlcmF0ZV9tZWFzdXJlcyIsInJhdmVuaW5nIiwidGVybWluYWxfdmVsb2NpdHkiXX1dLCJvZmYiOiJzcGVlZCIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjo1NjIxMjYxNTEsInVuaXF1ZXMiOnsiZ2xvdmVzIjoicm90ZV9oYW5kIn19 --seeds 8 --base-seed 4288851122`</details> |
| L20 | offense | `class:apothecary` `off:damage` `def:armor` `gear:rare` `skill:venom_bolt` | 408856.6 | 7405.5× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJhcG90aGVjYXJ5IiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6InZlbm9tX2JvbHQiLCJyYXJpdHkiOiJsZWdlbmRhcnkifSx7ImlkIjoiY29tYnVzdGlvbl9zdHJpa2UiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzZWlzbWljX21hcmNoIiwiYWNjZWxlcmF0ZWQiLCJ1bmxlYXNoIiwiYXVzdGVyaXR5Il19LHsiaWQiOiJmbGFtZV9ibGFzdCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsiYWNjZWxlcmFuZG8iLCJlZmZpY2llbmN5Il19LHsiaWQiOiJicmlzdGxlYmFjayIsInJhcml0eSI6ImxlZ2VuZGFyeSIsImxpbWIiOjF9XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjoxNTM3ODA0ODI3LCJ1bmlxdWVzIjp7ImJlbHQiOiJibG9vZGxldHRlcnNfZ2lyZGxlIiwiaGVsbWV0IjoiY2luZGVydmlnaWwifX0 --seeds 8 --base-seed 1147301876`</details> |
| L20 | offense | `class:guardian` `off:speed` `def:ward` `gear:rare` `skill:detonate_mines` | 384027 | 6955.8× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJndWFyZGlhbiIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJkZXRvbmF0ZV9taW5lcyIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbIndyYWl0aF9wYXNzYWdlIiwib3Zlcm1hdGNoIl19LHsiaWQiOiJzdW1tb25fYm9uZV9nb2xlbSIsInJhcml0eSI6InJhcmUiLCJzdXBwb3J0cyI6WyJ0aXRhbmljIiwicG9seXBob255Il0sImxpbWIiOjB9LHsiaWQiOiJncmFzcGluZ19jaGFzbSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImJsb29kX3RvbGwiLCJzcGxpbnRlcmVkX2VhcnRoIiwiYWNjZWxlcmFuZG8iLCJlbnRyb3BpY19ibG9vbSJdfSx7ImlkIjoiZnJvc3RndWFyZCIsInJhcml0eSI6Im1hZ2ljIiwic3VwcG9ydHMiOlsicmVnaWNpZGUiLCJkZWF0aHNfZG9vciJdfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoid2FyZCIsImdlYXIiOiJyYXJlIiwiZ3MiOjE1ODgyODAwMDYsInVuaXF1ZXMiOnsiZ2xvdmVzIjoidGl0YW5zX2dyYXNwIiwiaGVsbWV0IjoiZ3JhdmVibG9vbSJ9fQ --seeds 8 --base-seed 3796839880`</details> |
| L20 | clear | `class:runeweaver` `off:speed` `def:evasion` `gear:rare` `skill:fire_mine` | 6 | 26.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJydW5ld2VhdmVyIiwibHZsIjoyMCwic2tpbGxzIjpbeyJpZCI6ImZpcmVfbWluZSIsInJhcml0eSI6ImxlZ2VuZGFyeSIsInN1cHBvcnRzIjpbInNpZWdlYnJlYWtlciIsInRpbWVfZnVzZSIsInRhdXRfd2lyZSIsImNhc2NhZGUiXX0seyJpZCI6InNoYXR0ZXJjaG9yZCIsInJhcml0eSI6Im1hZ2ljIiwib3ZlciI6MSwic3VwcG9ydHMiOlsicmVzb3VuZGluZ19lY2hvIiwiY2FzY2FkZSJdLCJsaW1iIjoxfV0sIm9mZiI6InNwZWVkIiwiZGVmIjoiZXZhc2lvbiIsImdlYXIiOiJyYXJlIiwiZ3MiOjU2OTM1OTM2MywidW5pcXVlcyI6eyJhbXVsZXQiOiJjaW5kZXJfY29uZHVjdG9yIn19 --seeds 8 --base-seed 973035708`</details> |
| L20 | clear | `class:blademaster` `off:speed` `def:evasion` `gear:rare` `skill:spear_recall` | 6 | 26.1× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJibGFkZW1hc3RlciIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJzcGVhcl9yZWNhbGwiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJhbGFjcml0eSIsImVwaWRlbWljIiwic3BlbnRiYW5lIiwic3Bpcml0X3RvdGVtIl0sImxpbWIiOjB9LHsiaWQiOiJzaGF0dGVyY2hvcmQiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbInJlc291bmRpbmdfZWNobyIsImNhc2NhZGUiXSwibGltYiI6MX1dLCJvZmYiOiJzcGVlZCIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjo1NjkzNTkzNjMsInVuaXF1ZXMiOnsiY2hlc3QiOiJob2xsb3dfc292ZXJlaWduIiwiZ2xvdmVzIjoicm90ZV9oYW5kIn19 --seeds 8 --base-seed 96141024`</details> |
| L40 | offense | `class:warrior` `off:speed` `def:armor` `gear:rare` `skill:detonate_mines` | 960015.9 | 9002.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJ3YXJyaW9yIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImRldG9uYXRlX21pbmVzIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsic3RvcmVkX3ZlcmRpY3QiLCJzbGlwc3RyZWFtIiwic2VyZW5lX3Bvd2VyIiwiY2FzdF9vbl9jcml0Il19LHsiaWQiOiJsaWdodG5pbmdfYmxhc3QiLCJyYXJpdHkiOiJsZWdlbmRhcnkiLCJzdXBwb3J0cyI6WyJkZWF0aHNfZG9vciIsInN0dW5fY2hhbmNlIl19LHsiaWQiOiJzdW1tb25fYm9uZV9nb2xlbSIsInJhcml0eSI6InJhcmUiLCJvdmVyIjoyLCJzdXBwb3J0cyI6WyJzdGVhZHlfbmVydmUiXSwibGltYiI6MH0seyJpZCI6ImdyYXNwaW5nX2NoYXNtIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsiYmxvb2RfdG9sbCIsInNwbGludGVyZWRfZWFydGgiLCJhY2NlbGVyYW5kbyIsImRlc3BlcmF0aW9uIl19XSwib2ZmIjoic3BlZWQiLCJkZWYiOiJhcm1vciIsImdlYXIiOiJyYXJlIiwiZ3MiOjExMTQzNTYxNzEsInVuaXF1ZXMiOnsiYmVsdCI6IndpbnRlcl9hZnRlcl95b3UifX0 --seeds 8 --base-seed 982588446`</details> |
| L40 | offense | `class:apothecary` `off:damage` `def:none` `gear:rare` `skill:blood_mortgage` | 956815.6 | 8972.4× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJhcG90aGVjYXJ5IiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImJsb29kX21vcnRnYWdlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsicXVpZXRfaGFuZCIsIndhcmRpbmdfZmxlc2giLCJzdG9yZWRfdmVyZGljdCIsImZyYWdtZW50YXRpb24iXSwibGltYiI6MX0seyJpZCI6InNoYW1ibGVyX2hvcmRlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6MSwic3VwcG9ydHMiOlsicGx1c19taW5pb24iLCJyYXZlbm91c19wYWN0IiwiY2FzY2FkaW5nX2NhbGwiLCJlcGhlbWVyYWwiXSwibGltYiI6MX0seyJpZCI6InZvbGNhbm8iLCJyYXJpdHkiOiJyYXJlIiwib3ZlciI6Miwic3VwcG9ydHMiOlsiZXh0ZXJtaW5hdG9yIl19LHsiaWQiOiJib2x0X3JlcGVhdGVyIiwicmFyaXR5IjoicmFyZSIsIm92ZXIiOjIsInN1cHBvcnRzIjpbImZsYW1lZm9yZ2VkIl19XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoibm9uZSIsImdlYXIiOiJyYXJlIiwiZ3MiOjQ3MTQ3MzQ3MywidW5pcXVlcyI6eyJoZWxtZXQiOiJncmF2ZWJsb29tIiwicmluZzEiOiJjb21tb25fcHVsc2UifX0 --seeds 8 --base-seed 3427638194`</details> |
| L40 | clear | `class:warlord` `off:crit` `def:evasion` `gear:rare` `skill:detonate_mines` | 6 | 24.7× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJ3YXJsb3JkIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImRldG9uYXRlX21pbmVzIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsiZG9taW5pb25fdGl0aGUiLCJzdG9yZWRfdmVyZGljdCIsImNoYW1iZXJlZF9jYXN0aW5nIiwibW9ub2xpdGgiXX0seyJpZCI6ImJlY2tvbl9wYWxld2lzcHMiLCJyYXJpdHkiOiJyYXJlIiwic3VwcG9ydHMiOlsiZXBoZW1lcmFsIiwic2FuZ3VpbmVfZmVlZCJdfSx7ImlkIjoibG9uZ19jb2xkIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwic3VwcG9ydHMiOlsic2llZ2VicmVha2VyIiwiZG9taW5pb25fdGl0aGUiLCJ3aWRlbmluZyIsIm1hbmFfZmVlZGVyIl0sImxpbWIiOjB9LHsiaWQiOiJjaXJydXNfdmVpbCIsInJhcml0eSI6ImxlZ2VuZGFyeSJ9XSwib2ZmIjoiY3JpdCIsImRlZiI6ImV2YXNpb24iLCJnZWFyIjoicmFyZSIsImdzIjoxNzc0MzEwNTIyLCJ1bmlxdWVzIjp7ImFtdWxldCI6ImJlbGx3ZXRoZXIiLCJjaGVzdCI6InRoZV91bm1vdmVkIn19 --seeds 8 --base-seed 2012835726`</details> |
| L40 | clear | `class:breaker` `off:damage` `def:evasion` `gear:rare` `skill:beckon_palewisps` | 6 | 24.7× | <details><summary>token</summary>`npm run sim -- search repro --genome eyJ2IjoxLCJjbHMiOiJicmVha2VyIiwibHZsIjo0MCwic2tpbGxzIjpbeyJpZCI6ImJlY2tvbl9wYWxld2lzcHMiLCJyYXJpdHkiOiJsZWdlbmRhcnkifSx7ImlkIjoiZG9vbV9iZWxsIiwicmFyaXR5IjoibGVnZW5kYXJ5In1dLCJvZmYiOiJkYW1hZ2UiLCJkZWYiOiJldmFzaW9uIiwiZ2VhciI6InJhcmUiLCJncyI6OTUxODY3MzQ5LCJ1bmlxdWVzIjp7ImJlbHQiOiJzdG9ybV90aXRoZSJ9fQ --seeds 8 --base-seed 1894245765`</details> |

Playstyles at L5, best build found per style against the band's median style (50 styles): strongest `area · lightning` 120945.1 (2.36×), `target · lightning` 119827.1 (2.34×), `area · fire` 114368.5 (2.23×), `projectile · lightning` 114351.5 (2.23×); weakest `target · chaos` 16737.6 (0.33×), `construct · cold` 24088.3 (0.47×), `melee · cold` 25501.2 (0.5×), `court · cold` 25808.6 (0.5×).

Playstyles at L10, best build found per style against the band's median style (50 styles): strongest `mark · physical` 200388.2 (1.9×), `area · fire` 184203 (1.74×), `mark · lightning` 171206 (1.62×), `projectile · fire` 169296.3 (1.6×); weakest `target · chaos` 48480.4 (0.46×), `melee · chaos` 52176.8 (0.49×), `mark · chaos` 52660.8 (0.5×), `detonate · lightning` 69216.7 (0.66×).

Playstyles at L20, best build found per style against the band's median style (50 styles): strongest `melee · lightning` 994725.6 (1.81×), `projectile · fire` 937671.1 (1.7×), `projectile · lightning` 935798.9 (1.7×), `area · fire` 883281.8 (1.6×); weakest `detonate · lightning` 255369.1 (0.46×), `melee · chaos` 299345.3 (0.54×), `mark · lightning` 306828.1 (0.56×), `construct · physical` 331364.9 (0.6×).

Playstyles at L40, best build found per style against the band's median style (50 styles): strongest `self · lightning` 993833.3 (1.09×), `area · lightning` 993094 (1.09×), `detonate · fire` 992454 (1.09×), `melee · fire` 992252.2 (1.09×); weakest `court · lightning` 633524.8 (0.7×), `mark · fire` 667700.3 (0.73×), `mark · chaos` 686101.2 (0.75×), `target · lightning` 688189.9 (0.76×).

Main effects at L5 over 7718 rows: strongest `limb:summon_bone_golem#0` 43.12×, `skill:grasping_chasm` 24.69×, `limb:summon_bone_golem#1` 16.6×, `skill:ice_shards` 11.97×, `limb:harrowing_wail#0` 11.34×; weakest `limb:shadow_step#1` 0.07×, `skill:harrowing_wail` 0.09×, `primary:greater_mending` 0.12×, `limb:war_chant#1` 0.13×, `limb:shadow_step#0` 0.16×.

Main effects at L10 over 13645 rows: strongest `skill:grasping_chasm` 30.84×, `limb:summon_bone_golem#0` 29.28×, `limb:summon_bone_golem#1` 25.36×, `skill:ice_shards` 17.73×, `limb:whirling_reap#0` 10.22×; weakest `limb:aegis_ward#0` 0.04×, `limb:shadow_step#0` 0.07×, `limb:aegis_ward#1` 0.09×, `skill:summon_bone_golem` 0.09×, `skill:flash_freeze` 0.12×.

Main effects at L20 over 16144 rows: strongest `limb:summon_bone_golem#0` 64.79×, `limb:stone_rampart#1` 55.48×, `limb:summon_bone_golem#1` 53.37×, `primary:aegis_ward` 19.94×, `skill:grasping_chasm` 15.18×; weakest `limb:aegis_ward#0` 0.04×, `limb:aegis_ward#1` 0.04×, `limb:war_chant#1` 0.1×, `skill:summon_bone_golem` 0.11×, `primary:transfusion` 0.11×.

Main effects at L40 over 16714 rows: strongest `primary:infernal_bombardment` 83.02×, `limb:summon_bone_golem#0` 66.64×, `limb:summon_bone_golem#1` 52.31×, `limb:shambler_horde#1` 33.75×, `skill:ice_shards` 33.12×; weakest `primary:summon_bone_golem` 0.02×, `limb:aegis_ward#0` 0.03×, `limb:aegis_ward#1` 0.03×, `limb:war_chant#0` 0.05×, `limb:war_chant#1` 0.07×.

**Other combinations far off the sum of their parts**, confirmed on fresh dice (15 tried):

- `class:beguiler + primary:venom_bolt + support:accelerando + unique:cindervigil`: measured 11241.3, its parts predict 39239.8. <details><summary>repro</summary>`npm run sim -- run --refs genome:eyJ2IjoxLCJjbHMiOiJiZWd1aWxlciIsImx2bCI6MjAsInNraWxscyI6W3siaWQiOiJ2ZW5vbV9ib2x0IiwicmFyaXR5IjoibGVnZW5kYXJ5In0seyJpZCI6ImNvbWJ1c3Rpb25fc3RyaWtlIiwicmFyaXR5IjoibGVnZW5kYXJ5Iiwib3ZlciI6Miwic3VwcG9ydHMiOlsic2Vpc21pY19tYXJjaCIsImFjY2VsZXJhdGVkIiwidW5sZWFzaCIsImF1c3Rlcml0eSJdfSx7ImlkIjoiZmxhbWVfYmxhc3QiLCJyYXJpdHkiOiJtYWdpYyIsInN1cHBvcnRzIjpbImFjY2VsZXJhbmRvIiwic3Bpcml0X3RvdGVtIl19LHsiaWQiOiJicmlzdGxlYmFjayIsInJhcml0eSI6ImxlZ2VuZGFyeSIsImxpbWIiOjB9XSwib2ZmIjoiZGFtYWdlIiwiZGVmIjoiYXJtb3IiLCJnZWFyIjoicmFyZSIsImdzIjoxNTM3ODA0ODI3LCJ1bmlxdWVzIjp7Imdsb3ZlcyI6InJvdGVfaGFuZCIsImhlbG1ldCI6ImNpbmRlcnZpZ2lsIn19:spar --seeds 30 --base-seed 3794379611`</details>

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

**Support power**, median output change across the hosts each gem works on. Strongest: `fire_walker` +1416%, `sundering_flight` +199%, `polyphony` +144%, `scorched_wake` +140%, `crescendo` +114%, `resounding_echo` +114%, `volley` +102%, `mana_feeder` +94%. Weakest: `orbital_sweep` -73%, `austerity` -51%, `septic_bargain` -51%, `pyre_legion` -37%, `rattling_salvo` -35%, `spirit_totem` -29%, `wraith_passage` -25%, `sweeping_blow` -20%.

**Against the target** of +10% to +15%: the median gem changes output by +8%. 22 in the band, 86 above it, 123 below it, 95 leave damage alone.

15 of these gems read off their own rig, because they need something a plain rig does not do: in the middle of a crowd (`alternating_strikes`, `unstable_flight`, `sidewinder`, `gyre`, `tethered_orbit`, `vortex`, `trueflight`, `crosswind`, `wild_abandon`); with a charge a second fed into its bank (`embargo`, `ravening`); with a guard raised (`guarded_casting`); against a plain dummy instead of a resistant one (`refraction`, `flameforged`, `rarefy`).

**Affix families** (382 measured on one magic piece against the same wardrobe without it, 12 never worn on the doll). Most output: `apply_poison` 2× on magician, `apply_poison` 1.84× on warrior, `max_lightning` 1.71× on magician, `apply_bleed` 1.67× on magician, `quenched_edge` 1.64× on magician, `apply_bleed` 1.59× on warrior, `added_cold` 1.57× on magician, `max_fire` 1.57× on magician. Most time survived: `flat_hit_dr` 4.27× on magician, `life_on_hit` 4.05× on magician, `es_on_hit` 3.53× on magician, `flat_hit_dr` 3.13× on warrior, `proc_shatterplate` 2.97× on warrior, `life_on_hit` 2.89× on warrior.

**What buffs, hexes, heals and wards add** (194 skills whose own numbers are not damage, at L20, against the same hero without them). Most output beside a plain strike: `infernal_bombardment` 14.1×, `summon_plaguefather` 6.4×, `summon_fire_golem` 4.83×, `summon_flame_sprite` 4.77×, `flame_totem` 4.77×, `shambler_horde` 4.25×, `bind_familiar` 4.22×, `reaper_swarm` 3.88×. Most time survived on the clock: `summon_blade_wraith` 11.85×, `shambler_horde` 11.85×, `vampiric_presence` 11.85×, `repulsor_beacon` 11.85×, `call_the_rift` 11.31×, `reaper_swarm` 10.22×, `summon_wraith` 8.74×, `summon_scarecrow` 6.54×. 35 moved neither at any band: their value lies outside these rigs, or they do nothing.

**Standing config numbers that move the headline rigs** (elasticity: % change in the metric per % change in the number). `hero_mana_per_level` → mana_floor_pct 0.24, `DEFENSE_CFG.evasion.weight` → dps_out -0.31, `DEFENSE_CFG.weight.refRadius` → dps_out 0.5, `DEFENSE_CFG.evasion.weight` → mana_floor_pct -0.42, `DEFENSE_CFG.weight.refRadius` → mana_floor_pct 0.21, `hero_mana_per_level` → dps_out 0.11. 60 numbers moved nothing here.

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
Bestiary: 19674 rows measured, 100 bodies not fielded (passive or immortal fixtures). 161 bodies never swung at a hero standing idle within reach, so their threat reads as unmeasured: 102 have no skills, 31 carry kits with no damage, 6 are rooted, 7 lie in ambush, 10 only fight once fought, and 5 have a damage kit and legs and did not swing in a duel either (`cloud_grazer`, `sand_scorpion`, `star_grazer`, `white_hart`, `wool_aphid`).
How the bodies fought: on an idle hero the median first blow lands at 0.98s. In a duel, 24% of casts are melee, a body spends 18% of the fight within its own melee reach, and it uses 2 skills. No body pressed a skill that was refused.
Skills: 2930 rows across the bands; 907 read zero alone and are not ranked (buffs, auras and mines show nothing without a partner), 30 warned.
Suites: 91 scenarios, 15 of 105 graded metrics outside their provisional band, 12 warned.
Matrix: 116,806 of 116,806 eligible pairs probed (100%), deep lane on 25762 pairs. Verdicts: inert 11236, effective 76079, blind 25987, cost_only 1296, negligible 2208.
Against the committed ledger (8481 rows): 10526 not on file, 3709 measuring healthy. The ledger only changes through `matrix check --reconcile`.

## What ran, and what did not

| lane | units planned | ok | gate breach | crashed/killed | out of time or not run | episodes | core-hours |
|---|---:|---:|---:|---:|---:|---:|---:|
| baselines | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| audits | 4 | 4 | 0 | 0 | 0 | 0 | 0 |
| expression | 1 | 1 | 0 | 0 | 0 | 1,208 | 0.2 |
| census | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| suites | 2 | 2 | 0 | 0 | 0 | 910 | 0.3 |
| progression | 39 | 39 | 0 | 0 | 0 | 12,480 | 4.6 |
| skills | 5 | 5 | 0 | 0 | 0 | 8,790 | 1.4 |
| skills_vs | 15 | 15 | 0 | 0 | 0 | 24,192 | 5.3 |
| matchups | 20 | 20 | 0 | 0 | 0 | 13,734 | 5.7 |
| bestiary | 48 | 48 | 0 | 0 | 0 | 78,696 | 15.9 |
| attributes | 39 | 39 | 0 | 0 | 0 | 4,914 | 2.2 |
| affixes | 5 | 5 | 0 | 0 | 0 | 6,224 | 10.1 |
| assists | 7 | 7 | 0 | 0 | 0 | 4,704 | 2.2 |
| socket_play | 1 | 1 | 0 | 0 | 0 | 900 | 0.1 |
| globals | 4 | 4 | 0 | 0 | 0 | 1,704 | 0.3 |
| matrix | 124 | 124 | 0 | 0 | 0 | 221,192 | 43.7 |
| matrix_deep | 54 | 54 | 0 | 0 | 0 | 117,471 | 19.3 |
| search | 40 | 40 | 0 | 0 | 0 | 129,846 | 23.6 |
| archive_confirm | 39 | 39 | 0 | 0 | 0 | 22,832 | 6 |
| proposals | 48 | 48 | 0 | 0 | 0 | 14,830 | 5 |

Every planned unit ran.

Not simulated at all, by design: zone generation and XP pacing, event pressure, multiplayer, and real player skill. Pilots are simple policies, so kit ceilings are floors. Bands stay provisional until you sign them off.
