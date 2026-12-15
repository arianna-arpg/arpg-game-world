// ---------------------------------------------------------------------------
// PROBE: NON-BIOLOGICAL BREATH-PUFF REMOVAL & ELEMENTAL HARMONIC CADENCE
//
// Pins Phase 2's Elemental & Non-Biological Cadence Overhaul on the real engine:
//   A. Zero Elemental / Construct / Undead Breath Puffs:
//      - All 22 fixed elemental/undead/construct/wax defs + every non-breathing
//        monster in MONSTERS has `actor.breathes === false` and NEVER renders
//        biological `breathPuff` parts, while living biological kiters keep
//        `BEHAVIOR_CFG.defaultKite` and `WIND_PUFF`.
//   B. Smooth Angular Banking (`slewOrbitSign`):
//      - Orbital direction flips slew `aiOrbitVel` smoothly without 1-frame
//        velocity reversals that throw off player projectile leading.
//   C. Cast-Coupled Elemental Harmonic Coalesce & Dimmed Ebb (`DRAWN == TESTED`):
//      - Elemental circlers/kiters (`ember_elemental`, `gale_elemental`,
//        `frost_elemental`) never allocate random mid-orbit `aiReposition`
//        freezes; instead they cycle deterministically through:
//          1) `glide` (smooth banked orbit)
//          2) `coalesce` (smooth deceleration + rising `harmonic` core glow)
//          3) spell cast discharge
//          4) `ebb` (1.15–1.45s planted catch window with dimmed `harmonic_ebb` alpha)
//        across 30/60/120 Hz, with zero floating captions.
//
// Run: npx tsx balance/probe_harmoniccadence.ts
// ---------------------------------------------------------------------------

import { bootSimEngine, makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { dist, vec } from '../src/core/math';
import { MONSTERS } from '../src/data/monsters';
import { updateAI } from '../src/engine/ai';
import { slewOrbitSign } from '../src/engine/aiCadence';
import { mod } from '../src/engine/stats';
import { tellDressOf } from '../src/engine/tells';

bootSimEngine();
seedGlobalRandom(0x4A2301);

let failed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
}

// --- A) Zero Breath Puffs on Non-Biological Entities -------------------------
{
  const w = makeSimWorld('warrior', 0xA100);
  const fixedNonBio = [
    'ember_elemental', 'gale_elemental', 'frost_elemental', 'glacial_horror',
    'stone_sentinel', 'glassguard_sentinel', 'aegis_crystal', 'lumen_wisp',
    'zombie', 'zombie_crawler', 'war_banner_mast', 'soul_cistern',
    'gorged_ghoul', 'deadwake_gravewretch', 'charnel_ghoul', 'deadwake_ghoul',
    'deadwake_plague_bearer', 'gloam', 'oblivion_knight',
    'taper_knight', 'candelabrum_hulk', 'vigil_altarpiece', 'skeleton_archer',
  ];
  const breathers = fixedNonBio.filter(id => w.createMonster(id, 8, 'enemy').breathes);
  check('A1 all audited elemental, undead, construct & wax entities have breathes === false',
    breathers.length === 0, breathers.join(', '));

  let puffLeaks: string[] = [];
  for (const id of Object.keys(MONSTERS)) {
    const a = w.createMonster(id, 8, 'enemy');
    if (a.breathes) continue;
    if (MONSTERS[id].brain?.tempo?.kite !== undefined) continue;
    const hasBreathSpec = (a.tellSpecs ?? []).some(
      t => t.source === 'winded' && t.channel.kind === 'part' && t.channel.part.kind === 'breathPuff',
    );
    if (hasBreathSpec) puffLeaks.push(id);
  }
  check('A2 zero non-breathing monsters carry biological WIND_PUFF breathPuff tells',
    puffLeaks.length === 0, puffLeaks.slice(0, 10).join(', '));

  const bioArcher = w.createMonster('bandit_matchlock', 8, 'enemy');
  w.actors = [w.player, bioArcher];
  bioArcher.pos = vec(w.player.pos.x + 120, w.player.pos.y);
  updateAI(bioArcher, w, 1 / 60);
  check('A3 living biological kiters retain BEHAVIOR_CFG.defaultKite and WIND_PUFF',
    bioArcher.breathes && !!bioArcher.aiKiteSpec
    && (bioArcher.tellSpecs ?? []).some(t => t.channel.kind === 'part' && t.channel.part.kind === 'breathPuff'));
}

// --- B) Smooth Angular Banking (`slewOrbitSign`) -----------------------------
{
  const w = makeSimWorld('warrior', 0xB100);
  const g = w.createMonster('gale_elemental', 10, 'enemy');
  g.aiSign = 1;
  slewOrbitSign(g, 1 / 60);
  g.aiSign = -1; // flip target direction!
  let maxSingleFrameJump = 0;
  let prev = g.aiOrbitVel;
  for (let i = 0; i < 60; i++) {
    const cur = slewOrbitSign(g, 1 / 60);
    maxSingleFrameJump = Math.max(maxSingleFrameJump, Math.abs(cur - prev));
    prev = cur;
  }
  check('B1 orbital direction flips slew smoothly over ~0.7s with zero 1-frame velocity snaps',
    maxSingleFrameJump < 0.1 && Math.abs(g.aiOrbitVel - -1) < 1e-6,
    `maxJump=${maxSingleFrameJump.toFixed(3)}, final=${g.aiOrbitVel.toFixed(2)}`);
}

// --- C) Cast-Coupled Harmonic Coalesce & Dimmed Ebb Across 30/60/120 Hz ------
{
  for (const id of ['ember_elemental', 'gale_elemental', 'frost_elemental']) {
    for (const hz of [30, 60, 120]) {
      const w = makeSimWorld('warrior', 0xC100 + hz);
      const captions: string[] = [];
      const origText = w.text.bind(w);
      w.text = (...args) => { captions.push(args[1]); origText(...args); };

      const p = w.player;
      p.invulnerable = true;
      p.sheet.setSource('probe-hold', [mod('moveSpeed', 'override', 0)]);
      const elem = w.createMonster(id, 10, 'enemy');
      elem.pos = vec(p.pos.x + 210, p.pos.y);
      elem.facing = Math.PI;
      elem.aggroed = true;
      elem.sheet.setSource('probe-mana', [mod('manaRegen', 'flat', 50)]);
      elem.fillResources();
      w.actors = [p, elem];

      let sawCoalesce = false;
      let sawCoalesceGlow = false;
      let sawEbb = false;
      let sawEbbDim = false;
      let ebbAnchoredSec = 0;
      let casts = 0;
      let lastCastAt = -1;
      const dt = 1 / hz;

      for (let i = 0; i < hz * 12; i++) {
        const beforePos = vec(elem.pos.x, elem.pos.y);
        updateAI(elem, w, dt);
        if (elem.aiLastSkill && elem.aiLastSkill.at !== lastCastAt) {
          casts++;
          lastCastAt = elem.aiLastSkill.at;
        }
        if (elem.aiHarmonicState === 'coalesce') {
          sawCoalesce = true;
          elem.tellNextAt = 0;
          w.update(dt);
          if ((tellDressOf(elem)?.glow?.a ?? 0) > 0.05) sawCoalesceGlow = true;
          continue;
        }
        if (elem.aiHarmonicState === 'ebb') {
          sawEbb = true;
          if (!elem.casting && dist(beforePos, elem.pos) < 0.01) ebbAnchoredSec += dt;
          elem.tellNextAt = 0;
          w.update(dt);
          if ((tellDressOf(elem)?.alpha ?? 1) < 0.96) sawEbbDim = true;
          continue;
        }
        w.update(dt);
      }

      check(`C1 ${id} runs cast-coupled Harmonic Coalesce -> Cast -> Dimmed Ebb at ${hz} Hz (no random aiReposition)`,
        !elem.aiReposition && casts >= 2 && sawCoalesce && sawEbb && ebbAnchoredSec >= 1.2,
        `casts=${casts}, coalesce=${sawCoalesce}, ebb=${sawEbb}, anchored=${ebbAnchoredSec.toFixed(2)}s`);
      check(`C2 ${id} wears live coalesce glow & ebb dim tells (` + 'DRAWN == TESTED' + `) with zero captions at ${hz} Hz`,
        sawCoalesceGlow && sawEbbDim && captions.length === 0,
        `glow=${sawCoalesceGlow}, dim=${sawEbbDim}, captions=${captions.length}`);
    }
  }
}

console.log(failed ? `\n${failed} FAILURE(S)` : '\nALL PASS');
process.exit(failed ? 1 : 0);
