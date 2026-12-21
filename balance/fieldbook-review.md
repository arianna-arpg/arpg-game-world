# World Fieldbook integration review

Run `node balance/verify-fieldbook.cjs` and `node balance/verify-water-motion.cjs` from the game checkout. Both tests bundle the game from source with Electron. No Fieldbook preview or stored picture enters the renderer.

## What the checks establish

- Boot the simulation before reading the visual registry. Cistern, scald and transport register additional entries during startup.
- Render 986 controlled placements through the doodad pass. Compare repeated pixels at one clock value, sample motion at a second and record calls to the older painter table. The liquid pass still supplies highlights and hazard cues on selected surfaces.
- Exercise the body and canopy separately across supported habitats. Probe 110 biome beds, 32 object illustrations and 22 gate variants at three opening times. Object probes establish drawing capability only. They do not establish that a particular object is reachable during play.
- Measure water motion inside the wet area with a fixed camera. Actor changes outside the mask do not count.

- Compare a single surface with four cropped paints at the same world coordinates across all 110 beds. Reject missing motifs and seams. Minor antialiasing differences are permitted.
- Isolate the Mycelia and Flesh networks, vault seal, dunes, ramps and Aether edges. The baked edge of a permanent shelf must remain the same as cloud pads appear and disappear.

## Interpretation and remaining work

The source of the study assignments is the frozen World Fieldbook archive through Edition 45. The assignments describe the latest available plates and later corrections. They do not record individual player approval.

The game paints 986 scenery entries in the reference contexts. Fifteen use native paths, eleven use the settlement fittings and the rest route to the Fieldbook renderers. The workshop takes over the fountain and bounty board, and paints magma currents without a second liquid pass. The entrance tests observe intact ground, emergence and the settled view of a Breach or Rift Tear on the same instance.

The maze test generates both ends of a hedge labyrinth in two environments. Each must be blocked at first, have living walls on either side and open with a moving gate and a walkable passage. Closed doors use the underlying barrier for collision while the painter keeps the floor visible. Check both orientations and the surrounding structure at player scale. For realm gates, inspect the closed, opening and open frames separately.

## Review baseline

This branch integrates the preserved World Fieldbook changes and workshop revisions against main 00ed2942b9f490e05dd01127a210b000cc2e5075. Preserve the historic comparisons when capturing new images. Use the branch commit as the render source. The saved game reference at e6ca0741 and the newer main revision differ only in the showcase documentation, playback test and Codex styles. A fixture proves a painter works in that context. It does not establish encounter frequency, gameplay balance or visual approval.
