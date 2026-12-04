// ---------------------------------------------------------------------------
// probe_optics.ts
// Comprehensive end-to-end QA & cross-game integration probe for Track A
// Pillar #2 (Glassworks of the Speculum — Catoptric & Dioptric Optics):
//   - 6 Arts: silvered_speculum, achromatic_prism, dioptric_lens,
//             heliostat_ray, noctilucent_lance, focal_convergence
//   - 6 Inscriptions: polished_quicksilver, birefringent_cut, observatory_array,
//                     collimated_beam, catoptric_volley, solar_aperture
//   - 6 Full 15-node Art Specialization Trees (OPTIC_TREES, 48 leaf routes)
//   - Corner Bank-Shots (L-bend & U-bend multi-mirror relays around solid stone)
//   - Dispersive Prism Fans, Burning Condenser Magnification + Solar Flare
//   - Projectile Spine Rebounds, Ambient Catoptric Glints & Focal Convergence
//   - Live Skill Previews, Codex Mechanics, Affixes, Catoptric Hall Combo,
//     Uniques, Save/Wire Roundtrips & Live compat.ts probePair Verification
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { OPTIC_TREES } from '../src/data/opticTrees';
import { MEMORY_BANNERS } from '../src/data/memoryBanners';
import { ITEM_AFFIXES } from '../src/data/itemaffixes';
import { COMBO_RULES } from '../src/data/combos';
import { UNIQUES } from '../src/data/uniques';
import { validateContent } from '../src/data/validate';
import { mechanicTopic } from '../src/meta/mechanics';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { compatCensus, makeProbeSession, probePair } from '../src/sim/compat';
import {
  instanceCastCycle, instanceChannel, instanceChargeCost, instanceDelivery,
  instanceEffects, instanceOptic, makeSkillInstance,
} from '../src/engine/skills';
import { previewSkill } from '../src/engine/skillPreview';
import { forgeItem } from '../src/engine/itemgen';
import { mod, STAT_DEFS } from '../src/engine/stats';
import { vec } from '../src/core/math';
import { rebuildSkill, serializeCharacter } from '../src/meta/character';
import { applySeatMeta, applySnapshot, serializeSeatMeta, serializeSnapshot } from '../src/net/snapshot';
import { PASSIVE_STAT_SYMBOLS, PASSIVE_TAG_SYMBOLS } from '../src/data/passiveNodeSymbols';

const OPTIC_ARTS = [
  'silvered_speculum', 'achromatic_prism', 'dioptric_lens',
  'heliostat_ray', 'noctilucent_lance', 'focal_convergence',
] as const;

const OPTIC_SUPPORTS = [
  'polished_quicksilver', 'birefringent_cut', 'observatory_array',
  'collimated_beam', 'catoptric_volley', 'solar_aperture',
] as const;

let passed = 0;
function check(label: string, cond: unknown, detail = '') {
  assert.ok(cond, `${label}${detail ? ` — ${detail}` : ''}`);
  passed++;
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}

const canonical = (x: unknown): string =>
  JSON.stringify(x, (_k, v) => Array.isArray(v) ? [...v].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) : v);

function makeArena(seed = 20261129) {
  seedGlobalRandom(seed);
  const w = makeSimWorld('sorcerer', seed);
  w.devIgnoreSkillAttributes = true;
  w.player.sheet.setSource('qa_boost', [
    mod('mana', 'flat', 2000),
    mod('manaRegen', 'flat', 300),
    mod('life', 'flat', 2000),
    mod('accuracy', 'flat', 50000),
    mod('critChance', 'override', 0),
  ]);
  w.player.mana = w.player.maxMana();
  w.player.life = w.player.maxLife();
  return w;
}

function step(w: ReturnType<typeof makeSimWorld>, seconds: number, dt = 0.05) {
  const ticks = Math.ceil(seconds / dt);
  for (let i = 0; i < ticks; i++) w.update(dt);
}

function spawnFoe(w: ReturnType<typeof makeSimWorld>, dx: number, dy = 0, hpOverride = 5000) {
  const foe = w.createMonster('zombie', 5, 'enemy');
  foe.skills = [];
  foe.pos.x = w.player.pos.x + dx;
  foe.pos.y = w.player.pos.y + dy;
  foe.sheet.setSource('qa_foe', [
    mod('moveSpeed', 'override', 0),
    mod('lifeRegen', 'override', 0),
    mod('evasion', 'override', 0),
    mod('blockChance', 'override', 0),
    mod('life', 'override', hpOverride),
  ]);
  foe.fillResources();
  w.actors.push(foe);
  return foe;
}

// 1. Boot Content Validation, Banner, Codex, Affixes, Combo & Uniques
{
  validateContent();
  check('validateContent() passes cleanly with all Optic arts, trees, inscriptions, affixes & uniques', true);

  for (const id of OPTIC_ARTS) {
    check(`Art '${id}' registered with 'optic' tag and specialization tree`,
      Boolean(SKILLS[id] && SKILLS[id].tags.includes('optic') && SKILLS[id].tree === OPTIC_TREES[id]));
  }
  for (const id of OPTIC_SUPPORTS) {
    check(`Inscription '${id}' registered in SUPPORTS`, Boolean(SUPPORTS[id]));
  }

  const banner = MEMORY_BANNERS.find(b => b.id === 'glassworks_of_the_speculum');
  check('Memory Banner glassworks_of_the_speculum registered with all 6 Optic arts & 6 Optic inscriptions',
    Boolean(banner
      && OPTIC_ARTS.every(id => banner.featured.some(f => f.kind === 'skill' && f.id === id))
      && OPTIC_SUPPORTS.every(id => banner.featured.some(f => f.kind === 'support' && f.id === id))));

  const topic = mechanicTopic('rule/catoptricOptics');
  check('Codex topic rule/catoptricOptics resolves with related Optic stats',
    Boolean(topic && topic.related.includes('stat/opticGain') && topic.related.includes('stat/opticSplitCount')));

  const affixList = Object.values(ITEM_AFFIXES);
  check('Catoptric equipment & relic affixes registered in ITEM_AFFIXES',
    Boolean(ITEM_AFFIXES.dmg_optic && ITEM_AFFIXES.relic_dmg_optic)
    && affixList.some(a => a.id.startsWith('optic_collimation'))
    && Boolean(STAT_DEFS.opticGain) && Boolean(STAT_DEFS.opticBounceCount));

  check('Combo catoptric_hall and Uniques astrolabe_of_glass / quicksilver_speculum_crown registered',
    Boolean(COMBO_RULES.catoptric_hall && UNIQUES.astrolabe_of_glass && UNIQUES.quicksilver_speculum_crown));
}

// 2. Corner Bank-Shot around Solid Stone Wall (Silvered Speculum + Heliostat Ray)
{
  const w = makeArena(3001);
  const px = w.player.pos.x, py = w.player.pos.y;
  w.doodads.push(
    { pos: vec(px + 85, py - 85), radius: 44, kind: 'rock' },
    { pos: vec(px + 110, py - 110), radius: 40, kind: 'rock' },
  );
  const foe = spawnFoe(w, 180, -180, 5000);
  check('Solid rock wall blocks direct lineOfFire from caster to occluded foe',
    !w.lineOfFire(w.player.pos, foe.pos, 0));

  const specInst = makeSkillInstance(SKILLS.silvered_speculum, 10);
  const ray = makeSkillInstance(SKILLS.heliostat_ray, 10);
  w.player.skills[0] = specInst;
  w.player.skills[1] = ray;

  w.executeSkill(w.player, ray, vec(foe.pos.x, foe.pos.y));
  const blockedDmg = foe.maxLife() - foe.life;
  check('Direct Heliostat Ray into solid stone wall deals 0 damage to occluded foe',
    blockedDmg === 0, `damage=${blockedDmg}`);

  w.executeSkill(w.player, specInst, vec(px + 180, py));
  const specActor = w.actors.find(a => a.sourceSkillId === 'silvered_speculum' && !a.dead);
  check('Silvered Speculum deployed at L-bend with LoS to both caster and occluded foe',
    Boolean(specActor && w.lineOfFire(w.player.pos, specActor.pos, 0) && w.lineOfFire(specActor.pos, foe.pos, 0)));

  w.executeSkill(w.player, ray, vec(px + 180, py));
  const bankDmg = foe.maxLife() - foe.life;
  check('Heliostat Ray banks off Silvered Speculum around solid wall to strike occluded foe',
    bankDmg > 15, `bankDmg=${bankDmg.toFixed(1)}`);
}

// 3. Multi-Mirror U-Bend Relay Chain (Caster -> Speculum 1 -> Speculum 2 -> Double-Occluded Foe)
{
  const w = makeArena(3002);
  const px = w.player.pos.x, py = w.player.pos.y;
  w.doodads.push(
    { pos: vec(px, py - 120), radius: 52, kind: 'rock' },
    { pos: vec(px + 95, py - 120), radius: 52, kind: 'rock' },
  );
  const foe = spawnFoe(w, 0, -240, 5000);
  const specInst = makeSkillInstance(SKILLS.silvered_speculum, 10);
  const ray = makeSkillInstance(SKILLS.heliostat_ray, 10);
  w.player.skills[0] = specInst;
  w.player.skills[1] = ray;

  w.executeSkill(w.player, specInst, vec(px + 200, py));
  w.executeSkill(w.player, specInst, vec(px + 200, py - 240));
  const specs = w.actors.filter(a => a.sourceSkillId === 'silvered_speculum' && !a.dead);
  check('Two Silvered Speculums deployed for U-bend relay; Speculum 1 cannot see foe directly',
    specs.length === 2 && !w.lineOfFire(specs[0].pos, foe.pos, 0) && w.lineOfFire(specs[1].pos, foe.pos, 0));

  w.executeSkill(w.player, ray, vec(px + 200, py));
  const relayDmg = foe.maxLife() - foe.life;
  check('Heliostat Ray relays across Speculum 1 -> Speculum 2 -> double-occluded foe',
    relayDmg > 20, `relayDmg=${relayDmg.toFixed(1)}`);
}

// 4. Dispersive Prism Fan (Achromatic Prism + Noctilucent Lance & Birefringent Cut)
{
  const w = makeArena(3003);
  const px = w.player.pos.x, py = w.player.pos.y;
  const prismInst = makeSkillInstance(SKILLS.achromatic_prism, 10, 2);
  const lance = makeSkillInstance(SKILLS.noctilucent_lance, 10);
  w.player.skills[0] = prismInst;
  w.player.skills[1] = lance;

  w.executeSkill(w.player, prismInst, vec(px + 120, py));
  w.executeSkill(w.player, lance, vec(px + 300, py));
  step(w, 0.25, 0.02);
  check('Noctilucent Lance passing through Achromatic Prism splits into 3 spectral projectiles',
    w.projectiles.length === 3, `projectiles=${w.projectiles.length}`);

  w.projectiles.length = 0;
  for (const a of w.actors) if (a.construct) w.kill(a, true);
  prismInst.sockets[0] = { def: SUPPORTS.birefringent_cut, level: 1 };
  w.executeSkill(w.player, prismInst, vec(px + 120, py));
  w.executeSkill(w.player, lance, vec(px + 300, py));
  step(w, 0.25, 0.02);
  check('Birefringent Cut expands Achromatic Prism dispersion from 3 to 4 spectral projectiles',
    w.projectiles.length === 4, `projectiles=${w.projectiles.length}`);
}

// 5. Dioptric Magnification & Solar Flare (Burning Condenser)
{
  const wBase = makeArena(3004);
  const foeBase = spawnFoe(wBase, 260, 0, 5000);
  const rayBase = makeSkillInstance(SKILLS.heliostat_ray, 10);
  wBase.player.skills[0] = rayBase;
  let sumBase = 0;
  for (let i = 0; i < 8; i++) {
    const before = foeBase.life;
    wBase.executeSkill(wBase.player, rayBase, vec(foeBase.pos.x, foeBase.pos.y));
    sumBase += before - foeBase.life;
  }

  const wLens = makeArena(3004);
  const px = wLens.player.pos.x, py = wLens.player.pos.y;
  const foeMain = spawnFoe(wLens, 260, 0, 5000);
  const foeFlank = spawnFoe(wLens, 130, 65, 5000);
  const lensInst = makeSkillInstance(SKILLS.dioptric_lens, 10);
  const rayLens = makeSkillInstance(SKILLS.heliostat_ray, 10);
  wLens.player.skills[0] = lensInst;
  wLens.player.skills[1] = rayLens;
  wLens.executeSkill(wLens.player, lensInst, vec(px + 130, py));
  let sumLens = 0;
  for (let i = 0; i < 8; i++) {
    const before = foeMain.life;
    wLens.executeSkill(wLens.player, rayLens, vec(foeMain.pos.x, foeMain.pos.y));
    sumLens += before - foeMain.life;
  }
  const flareDmg = foeFlank.maxLife() - foeFlank.life;
  check('Burning Condenser magnifies Heliostat Ray single-target damage (>1.25x baseline)',
    sumLens > sumBase * 1.25, `lens=${sumLens.toFixed(1)} vs base=${sumBase.toFixed(1)}`);
  check('Burning Condenser ignites AoE Solar Flare wounding off-axis flanker near the lens',
    flareDmg > 15, `flareDmg=${flareDmg.toFixed(1)}`);
}

// 6. Projectile Spine Rebound (Noctilucent Lance pierces Foe -> Speculum behind Foe -> rebounds into Foe!)
{
  const wDirect = makeArena(3005);
  const foeDirect = spawnFoe(wDirect, 140, 0, 5000);
  const lanceDirect = makeSkillInstance(SKILLS.noctilucent_lance, 10);
  wDirect.player.skills[0] = lanceDirect;
  wDirect.executeSkill(wDirect.player, lanceDirect, vec(foeDirect.pos.x, foeDirect.pos.y));
  step(wDirect, 0.7, 0.02);
  const onePassDmg = foeDirect.maxLife() - foeDirect.life;

  const wRebound = makeArena(3005);
  const px = wRebound.player.pos.x, py = wRebound.player.pos.y;
  const foeRebound = spawnFoe(wRebound, 140, 0, 5000);
  const specBehind = makeSkillInstance(SKILLS.silvered_speculum, 10);
  const lanceRebound = makeSkillInstance(SKILLS.noctilucent_lance, 10);
  wRebound.player.skills[0] = specBehind;
  wRebound.player.skills[1] = lanceRebound;
  wRebound.executeSkill(wRebound.player, specBehind, vec(px + 250, py));
  wRebound.executeSkill(wRebound.player, lanceRebound, vec(foeRebound.pos.x, foeRebound.pos.y));
  step(wRebound, 0.7, 0.02);
  const twoPassDmg = foeRebound.maxLife() - foeRebound.life;
  check('Noctilucent Lance pierces foe, reflects off rear Silvered Speculum, and strikes foe a second time',
    twoPassDmg > onePassDmg * 1.9, `rebound=${twoPassDmg.toFixed(1)} vs single=${onePassDmg.toFixed(1)}`);
}

// 7. Ambient Catoptric Glints & Active Focal Convergence Crossfire
{
  for (const appId of ['silvered_speculum', 'achromatic_prism', 'dioptric_lens'] as const) {
    const w = makeArena(3010);
    const foe = spawnFoe(w, 180, 0, 5000);
    const inst = makeSkillInstance(SKILLS[appId], 10);
    w.player.skills[0] = inst;
    w.executeSkill(w.player, inst, vec(w.player.pos.x + 80, w.player.pos.y));
    step(w, 2.2, 0.05);
    const glintDmg = foe.maxLife() - foe.life;
    check(`Apparatus '${appId}' autonomously pulses Ambient Catoptric Glints on its interval clock`,
      glintDmg > 5, `glintDmg=${glintDmg.toFixed(1)}`);
  }

  const wSolo = makeArena(3020);
  const foeSolo = spawnFoe(wSolo, 200, 0, 5000);
  const convSolo = makeSkillInstance(SKILLS.focal_convergence, 10);
  wSolo.player.skills[0] = convSolo;
  wSolo.executeSkill(wSolo.player, convSolo, vec(foeSolo.pos.x, foeSolo.pos.y));
  step(wSolo, 0.06, 0.02);
  const soloConvDmg = foeSolo.maxLife() - foeSolo.life;

  const wTri = makeArena(3020);
  const px = wTri.player.pos.x, py = wTri.player.pos.y;
  const foeTri = spawnFoe(wTri, 200, 0, 5000);
  const specTri = makeSkillInstance(SKILLS.silvered_speculum, 10);
  const convTri = makeSkillInstance(SKILLS.focal_convergence, 10);
  wTri.player.skills[0] = specTri;
  wTri.player.skills[1] = convTri;
  wTri.executeSkill(wTri.player, specTri, vec(px + 120, py - 140));
  wTri.executeSkill(wTri.player, specTri, vec(px + 120, py + 140));
  wTri.executeSkill(wTri.player, convTri, vec(foeTri.pos.x, foeTri.pos.y));
  step(wTri, 0.06, 0.02);
  const triConvDmg = foeTri.maxLife() - foeTri.life;
  check('Focal Convergence with 2 triangulated Speculums deals >2.5x standalone convergence damage',
    triConvDmg > soloConvDmg * 2.5, `triangulated=${triConvDmg.toFixed(1)} vs solo=${soloConvDmg.toFixed(1)}`);
}

// 8. All 48 Optic Art Tree Leaf Routes (Save & Co-op Wire Roundtrip), Live Previews, Combo & Uniques
{
  let leafRoutes = 0;
  for (const id of OPTIC_ARTS) {
    const def = SKILLS[id];
    const nodes = def.tree!.nodes!;
    const roots = nodes.filter(n => !n.links?.length && nodes.some(c => c.links?.includes(n.id)));
    for (const root of roots) {
      const mids = nodes.filter(n => n.links?.includes(root.id));
      for (const mid of mids) {
        const leaves = nodes.filter(n => n.links?.includes(mid.id));
        for (const leaf of leaves) {
          leafRoutes++;
          const w = makeArena(3100 + leafRoutes);
          const inst = makeSkillInstance(def, 20, 2);
          w.meta.knownSkills.set(id, inst);
          w.player.skills[0] = inst;
          for (const nid of [root.id, mid.id, leaf.id]) {
            w.pickTreeNode(id, nid);
            assert.ok(inst.treeNodes?.includes(nid), `pick ${id}:${nid}`);
          }
          const saved = rebuildSkill(serializeCharacter(w).knownSkills.find(k => k.skillId === id)!)!;
          assert.equal(canonical(instanceOptic(saved)), canonical(instanceOptic(inst)));
          assert.equal(canonical(instanceEffects(saved)), canonical(instanceEffects(inst)));
          const other = makeArena(3200 + leafRoutes);
          applySeatMeta(other, other.localSeat, serializeSeatMeta(w.localSeat));
          const wired = other.meta.knownSkills.get(id)!;
          assert.equal(canonical(instanceOptic(wired)), canonical(instanceOptic(inst)));
          assert.equal(canonical(instanceEffects(wired)), canonical(instanceEffects(inst)));
          assert.equal(canonical(instanceDelivery(wired)), canonical(instanceDelivery(inst)));
          assert.equal(canonical(instanceChannel(wired)), canonical(instanceChannel(inst)));
          assert.equal(canonical(instanceCastCycle(wired)), canonical(instanceCastCycle(inst)));
          assert.equal(canonical(instanceChargeCost(wired)), canonical(instanceChargeCost(inst)));
        }
      }
    }
  }
  check('All 48 Optic Art Tree leaf routes pass save & co-op wire roundtrips',
    leafRoutes === 48, `routes=${leafRoutes}`);

  // Verify Focal Convergence Optician's Clarity tree buff grants focal_clarity on cast
  {
    const w = makeArena(3301);
    const inst = makeSkillInstance(SKILLS.focal_convergence, 20, 2);
    w.meta.knownSkills.set('focal_convergence', inst);
    w.player.skills[0] = inst;
    w.pickTreeNode('focal_convergence', 'cataclysmic_focus');
    w.pickTreeNode('focal_convergence', 'magnified_crossfire');
    w.pickTreeNode('focal_convergence', 'focal_clarity_grant');
    w.useSkill(w.player, inst, vec(w.player.pos.x + 120, w.player.pos.y));
    step(w, 0.1);
    check("Focal Convergence tree grants Optician's Clarity (focal_clarity) buff on cast",
      w.player.buffs.has('focal_clarity'));
  }

  // Live previewSkill verification
  const wPrev = makeArena(3302);
  const prismInst = makeSkillInstance(SKILLS.achromatic_prism, 10, 2);
  const baseRows = previewSkill(wPrev.player, prismInst).rows;
  prismInst.sockets[0] = { def: SUPPORTS.polished_quicksilver, level: 1 };
  prismInst.sockets[1] = { def: SUPPORTS.birefringent_cut, level: 1 };
  const gemRows = previewSkill(wPrev.player, prismInst).rows;
  const baseGain = baseRows.find(r => r.key === 'opticGain')?.value;
  const gemGain = gemRows.find(r => r.key === 'opticGain')?.value;
  const baseSplit = baseRows.find(r => r.key === 'opticSplits')?.value;
  const gemSplit = gemRows.find(r => r.key === 'opticSplits')?.value;
  check('previewSkill updates Magnification and Refracted beams dynamically when Optic inscriptions socket',
    baseGain !== gemGain && baseSplit === '3' && gemSplit === '4',
    `gain ${baseGain} -> ${gemGain}, splits ${baseSplit} -> ${gemSplit}`);

  // Unique items & Catoptric Hall combo verification
  const wUniq = makeArena(3303);
  const astrolabe = forgeItem({ uniqueId: 'astrolabe_of_glass', ilvl: 20, quality: 1 })!;
  const crown = forgeItem({ uniqueId: 'quicksilver_speculum_crown', ilvl: 20, quality: 1 })!;
  wUniq.localSeat.meta.equipped.amulet = astrolabe;
  wUniq.localSeat.meta.equipped.helmet = crown;
  wUniq.recalcPlayer();
  wUniq.player.mana = wUniq.player.maxMana();
  check('Equipping Astrolabe of Glass + Quicksilver Speculum-Crown grants Silvered Speculum, Focal Convergence, +1 bounce, +1 split, and Catoptric Hall',
    Boolean(wUniq.localSeat.grantedInsts?.has('silvered_speculum')
      && wUniq.localSeat.grantedInsts?.has('focal_convergence')
      && wUniq.player.sheet.get('combo_catoptric_hall') >= 1
      && wUniq.player.sheet.get('opticBounceCount') >= 1
      && wUniq.player.sheet.get('opticSplitCount') >= 1));

  const gSpec = wUniq.localSeat.grantedInsts!.get('silvered_speculum')!;
  const gConv = wUniq.localSeat.grantedInsts!.get('focal_convergence')!;
  wUniq.player.skills[0] = gSpec;
  wUniq.player.skills[1] = gConv;
  wUniq.useSkill(wUniq.player, gSpec, vec(wUniq.player.pos.x + 120, wUniq.player.pos.y));
  step(wUniq, 0.55, 0.05);
  wUniq.useSkill(wUniq.player, gConv, vec(wUniq.player.pos.x + 180, wUniq.player.pos.y));
  step(wUniq, 0.2, 0.05);
  check('Casting Silvered Speculum -> Focal Convergence triggers Catoptric Hall (speculum_alignment buff)',
    wUniq.player.buffs.has('speculum_alignment'));
}

// 9. Census Hygiene & Live probePair Verification for all 6 Optic Inscriptions
{
  const fullCensus = compatCensus();
  const opticRows = fullCensus.rows.filter(r =>
    OPTIC_ARTS.some(id => r.skillId === id || r.skillId.startsWith(id + '@')));
  const opticSuspects = opticRows.filter(r => r.suspect?.length);
  const opticSupSet = new Set<string>(OPTIC_SUPPORTS);
  const opticUnread = fullCensus.rows.filter(r =>
    r.fit === 'host' && !r.skillId.includes('@') && opticSupSet.has(r.supportId) && r.unread?.length);
  check('compatCensus reports 0 tag-hygiene suspects on Optic arts and 0 unread payloads on all 6 Optic inscriptions',
    opticSuspects.length === 0 && opticUnread.length === 0,
    `rows=${opticRows.length}, suspects=${opticSuspects.length}, opticSupportUnread=${opticUnread.length}`);

  const sess = makeProbeSession({ seeds: 2 });
  const representativePairs: [string, string][] = [
    ['silvered_speculum', 'polished_quicksilver'],
    ['achromatic_prism', 'birefringent_cut'],
    ['dioptric_lens', 'observatory_array'],
    ['heliostat_ray', 'collimated_beam'],
    ['noctilucent_lance', 'catoptric_volley'],
    ['dioptric_lens', 'solar_aperture'],
  ];
  for (const [skillId, supId] of representativePairs) {
    const row = fullCensus.rows.find(r => r.skillId === skillId && r.supportId === supId);
    check(`compatCensus fits ${skillId} + ${supId}`, Boolean(row && row.fit === 'host'));
    const res = probePair(sess, row!).result;
    check(`probePair('${skillId}', '${supId}') proves effective in live simulation`,
      res.verdict === 'effective',
      `verdict=${res.verdict}, moved=[${res.moved.map(m => m.key).join(',')}]`);
  }
}

// 10. Deep Ecosystem Polish: Explosive Pierce Integrity, Turret & Minion Refraction,
//     Projectile U-Bend Relay, Spell Cascade Crossfire, Global Non-Double-Dip,
//     Passive Tree Emblems, Expanded Previews & Co-op Snapshot Replication
{
  // 10a. Explosive Projectile Corner Bank-Shot (Fireball pierce: 0 detonates on occluded foe!)
  {
    const w = makeArena(4001);
    const px = w.player.pos.x, py = w.player.pos.y;
    w.doodads.push(
      { pos: vec(px + 85, py - 85), radius: 44, kind: 'rock' },
      { pos: vec(px + 110, py - 110), radius: 40, kind: 'rock' },
    );
    const foeMain = spawnFoe(w, 180, -180, 5000);
    const foeSplash = spawnFoe(w, 215, -180, 5000); // Off the ray line, inside Fireball's explosion radius!
    const specInst = makeSkillInstance(SKILLS.silvered_speculum, 10);
    const fbInst = makeSkillInstance(SKILLS.fireball, 10);
    w.player.skills[0] = specInst;
    w.player.skills[1] = fbInst;
    w.executeSkill(w.player, specInst, vec(px + 180, py));
    w.executeSkill(w.player, fbInst, vec(px + 180, py));
    step(w, 1.0, 0.02);
    check('Explosive Fireball (pierce: 0) banks off Silvered Speculum around wall and detonates splash on contact',
      foeMain.life < foeMain.maxLife() && foeSplash.life < foeSplash.maxLife(),
      `mainDmg=${(foeMain.maxLife() - foeMain.life).toFixed(1)}, splashDmg=${(foeSplash.maxLife() - foeSplash.life).toFixed(1)}`);
  }

  // 10b. Construct Turret Refraction (Ballista Sentry bolts split 3 ways through Achromatic Prism!)
  {
    const w = makeArena(4002);
    const px = w.player.pos.x, py = w.player.pos.y;
    const foe = spawnFoe(w, 320, 0, 5000);
    const ballista = makeSkillInstance(SKILLS.ballista_sentry, 10);
    const prism = makeSkillInstance(SKILLS.achromatic_prism, 10);
    w.player.skills[0] = ballista;
    w.player.skills[1] = prism;
    w.executeSkill(w.player, ballista, vec(px + 60, py));
    w.executeSkill(w.player, prism, vec(px + 150, py));
    let maxInFlight = 0;
    for (let i = 0; i < 45; i++) {
      w.update(0.03);
      if (w.projectiles.length > maxInFlight) maxInFlight = w.projectiles.length;
    }
    check('Ballista Sentry bolts refract through Achromatic Prism into 3 spectral bolts',
      maxInFlight >= 3 && foe.life < foe.maxLife(), `maxProjectiles=${maxInFlight}`);
  }

  // 10c. Summoned Minion Refraction (Skeleton Archer arrows magnify & ignite Solar Flare through Burning Condenser!)
  {
    const w = makeArena(4003);
    const px = w.player.pos.x, py = w.player.pos.y;
    const foeMain = spawnFoe(w, 290, 0, 5000);
    const foeFlank = spawnFoe(w, 150, 68, 5000); // Off the arrow line, inside Condenser Solar Flare!
    const archer = makeSkillInstance(SKILLS.summon_skeleton_archer, 10);
    const lens = makeSkillInstance(SKILLS.dioptric_lens, 10);
    w.player.skills[0] = archer;
    w.player.skills[1] = lens;
    w.executeSkill(w.player, archer, vec(px + 40, py));
    const skel = w.actors.find(a => a.owner === w.player && !a.construct && !a.dead)!;
    skel.pos.x = px + 40;
    skel.pos.y = py;
    skel.sheet.setSource('qa_hold', [mod('moveSpeed', 'override', 0), mod('accuracy', 'flat', 50000)]);
    w.executeSkill(w.player, lens, vec(px + 150, py));
    // Fire Skeleton Archer's arrow across Burning Condenser; step 0.8s (well before Condenser's 1.55s ambient glint)!
    w.executeSkill(skel, skel.skills[0]!, vec(foeMain.pos.x, foeMain.pos.y));
    step(w, 0.8, 0.02);
    check('Summoned Skeleton Archer arrow refracts through Burning Condenser and ignites AoE Solar Flare',
      foeMain.life < foeMain.maxLife() && foeFlank.life < foeFlank.maxLife(),
      `mainDmg=${(foeMain.maxLife() - foeMain.life).toFixed(1)}, flareDmg=${(foeFlank.maxLife() - foeFlank.life).toFixed(1)}`);
  }

  // 10d. Projectile U-Bend Multi-Mirror Relay (Noctilucent Lance -> Speculum 1 -> Speculum 2 -> Double-Occluded Foe)
  {
    const w = makeArena(4004);
    const px = w.player.pos.x, py = w.player.pos.y;
    w.doodads.push(
      { pos: vec(px, py - 120), radius: 52, kind: 'rock' },
      { pos: vec(px + 95, py - 120), radius: 52, kind: 'rock' },
    );
    const foe = spawnFoe(w, 0, -240, 5000);
    const specInst = makeSkillInstance(SKILLS.silvered_speculum, 10);
    const lance = makeSkillInstance(SKILLS.noctilucent_lance, 10);
    w.player.skills[0] = specInst;
    w.player.skills[1] = lance;
    w.executeSkill(w.player, specInst, vec(px + 200, py));
    w.executeSkill(w.player, specInst, vec(px + 200, py - 240));
    w.executeSkill(w.player, lance, vec(px + 200, py));
    step(w, 1.1, 0.02);
    const relayProjDmg = foe.maxLife() - foe.life;
    check('Noctilucent Lance projectile chains across Speculum 1 -> Speculum 2 -> double-occluded foe',
      relayProjDmg > 25, `relayProjDmg=${relayProjDmg.toFixed(1)}`);
  }

  // 10e. Pre-Existing Ray Refraction (Infernal Ray banks off Silvered Speculum around solid stone!)
  {
    const w = makeArena(4005);
    const px = w.player.pos.x, py = w.player.pos.y;
    w.doodads.push(
      { pos: vec(px + 85, py - 85), radius: 44, kind: 'rock' },
      { pos: vec(px + 110, py - 110), radius: 40, kind: 'rock' },
    );
    const foe = spawnFoe(w, 180, -180, 5000);
    const specInst = makeSkillInstance(SKILLS.silvered_speculum, 10);
    const infRay = makeSkillInstance(SKILLS.infernal_ray, 10);
    w.player.skills[0] = specInst;
    w.player.skills[1] = infRay;
    w.executeSkill(w.player, specInst, vec(px + 180, py));
    w.executeSkill(w.player, infRay, vec(px + 180, py));
    check('Pre-existing narrow spell cone (Infernal Ray) refracts around solid wall via Silvered Speculum',
      foe.life < foe.maxLife(), `dmg=${(foe.maxLife() - foe.life).toFixed(1)}`);
  }

  // 10f. Focal Convergence + Spell Cascade Multi-Point Crossfire Lattice
  {
    const wBase = makeArena(4006);
    const pxB = wBase.player.pos.x, pyB = wBase.player.pos.y;
    const foeB1 = spawnFoe(wBase, 200, 0, 5000);
    const foeB2 = spawnFoe(wBase, 330, 0, 5000);
    const specB = makeSkillInstance(SKILLS.silvered_speculum, 10);
    const convB = makeSkillInstance(SKILLS.focal_convergence, 10, 1);
    wBase.player.skills[0] = specB;
    wBase.player.skills[1] = convB;
    wBase.executeSkill(wBase.player, specB, vec(pxB + 160, pyB - 150));
    wBase.executeSkill(wBase.player, convB, vec(foeB1.pos.x, foeB1.pos.y));
    step(wBase, 0.08, 0.02);
    const farNoCascade = foeB2.maxLife() - foeB2.life;

    const wCasc = makeArena(4006);
    const pxC = wCasc.player.pos.x, pyC = wCasc.player.pos.y;
    const foeC1 = spawnFoe(wCasc, 200, 0, 5000);
    const foeC2 = spawnFoe(wCasc, 330, 0, 5000);
    const specC = makeSkillInstance(SKILLS.silvered_speculum, 10);
    const convC = makeSkillInstance(SKILLS.focal_convergence, 10, 1);
    convC.sockets[0] = { def: SUPPORTS.spell_cascade, level: 1 };
    wCasc.player.skills[0] = specC;
    wCasc.player.skills[1] = convC;
    wCasc.executeSkill(wCasc.player, specC, vec(pxC + 160, pyC - 150));
    wCasc.executeSkill(wCasc.player, convC, vec(foeC1.pos.x, foeC1.pos.y));
    step(wCasc, 0.25, 0.02);
    const farCascaded = foeC2.maxLife() - foeC2.life;
    check('Focal Convergence + Spell Cascade sweeps convergent crossfire onto cascaded outer focal points',
      farCascaded > farNoCascade + 20, `cascaded=${farCascaded.toFixed(1)} vs single=${farNoCascade.toFixed(1)}`);
  }

  // 10g. Global opticSplitCount / opticGain Non-Double-Dip Law
  {
    const w = makeArena(4007);
    const px = w.player.pos.x, py = w.player.pos.y;
    w.player.sheet.setSource('qa_global_optic', [
      mod('opticSplitCount', 'flat', 1),
      mod('opticBounceCount', 'flat', 1),
      mod('opticGain', 'increased', 0.5),
    ]);
    const prism = makeSkillInstance(SKILLS.achromatic_prism, 10);
    const lance = makeSkillInstance(SKILLS.noctilucent_lance, 10);
    w.player.skills[0] = prism;
    w.player.skills[1] = lance;
    w.executeSkill(w.player, prism, vec(px + 120, py));
    w.executeSkill(w.player, lance, vec(px + 300, py));
    step(w, 0.25, 0.02);
    check('Global +1 opticSplitCount applies once (3 -> 4 projectiles, never double-dipped to 5)',
      w.projectiles.length === 4, `projectiles=${w.projectiles.length}`);
  }

  // 10h. Passive Tree Symbols, Second Gear Suffix & Expanded previewSkill Rows
  {
    const opticStatIds = ['opticGain', 'opticBounceCount', 'opticSplitCount', 'opticRange', 'opticFlareDamage'];
    const writStatIds = ['writMaxCount', 'writPerTarget', 'writBindRange', 'writTickRate', 'writHostDamage', 'writSurgeDamage', 'writSeekSpeed'];
    check('All Optic & Writ stats and tags have registered Passive Tree emblems in passiveNodeSymbols.ts',
      opticStatIds.every(k => Boolean(PASSIVE_STAT_SYMBOLS[k]))
      && writStatIds.every(k => Boolean(PASSIVE_STAT_SYMBOLS[k]))
      && Boolean(PASSIVE_TAG_SYMBOLS.optic && PASSIVE_TAG_SYMBOLS.writ && PASSIVE_TAG_SYMBOLS['vs:writBound']));

    const affixList = Object.values(ITEM_AFFIXES);
    check('Second Optic suffix family optic_dispersion (of Crown-Flint / of the Observatory) registered',
      affixList.some(a => a.id.startsWith('optic_dispersion')));

    const wP = makeArena(4008);
    const specP = makeSkillInstance(SKILLS.silvered_speculum, 10, 1);
    specP.sockets[0] = { def: SUPPORTS.observatory_array, level: 1 };
    const specRows = previewSkill(wP.player, specP).rows;
    const lanceP = makeSkillInstance(SKILLS.noctilucent_lance, 10, 1);
    lanceP.sockets[0] = { def: SUPPORTS.catoptric_volley, level: 1 };
    const lanceRows = previewSkill(wP.player, lanceP).rows;
    const rayP = makeSkillInstance(SKILLS.heliostat_ray, 10, 1);
    rayP.sockets[0] = { def: SUPPORTS.collimated_beam, level: 1 };
    const rayRows = previewSkill(wP.player, rayP).rows;
    check('Expanded previewSkill exposes Active apparatuses (3), Glint interval, Terrain ricochets (2), Bounce bonus, and Apparatus bounces (4)',
      specRows.find(r => r.key === 'opticCap')?.value === '3'
      && Boolean(specRows.find(r => r.key === 'opticGlintInterval'))
      && lanceRows.find(r => r.key === 'projBounce')?.value === '2 times'
      && Boolean(lanceRows.find(r => r.key === 'bounceDamageScale'))
      && rayRows.find(r => r.key === 'opticBounces')?.value === '4');
  }

  // 10i. Co-op Snapshot Parity (Optical Apparatus construct look/facing & refracted beam flashes)
  {
    const host = makeArena(4009);
    const peer = makeArena(4010);
    const px = host.player.pos.x, py = host.player.pos.y;
    const foe = spawnFoe(host, 180, -160, 5000);
    const specInst = makeSkillInstance(SKILLS.silvered_speculum, 10);
    const rayInst = makeSkillInstance(SKILLS.heliostat_ray, 10);
    host.player.skills[0] = specInst;
    host.player.skills[1] = rayInst;
    host.executeSkill(host.player, specInst, vec(px + 180, py));
    host.executeSkill(host.player, rayInst, vec(px + 180, py));

    const snap = serializeSnapshot(host, 1);
    applySnapshot(peer, snap);
    const peerSpec = peer.actors.find(a => a.look === 'device_silvered_speculum');
    const peerBeams = peer.flashes.filter(f => f.beam);
    check('Co-op snapshot replicates Silvered Speculum body/pivoted facing and reflected Heliostat Ray beams',
      Boolean(peerSpec && Math.abs(peerSpec.facing + Math.PI / 2) < 0.05 && peerBeams.length >= 2 && foe.life < foe.maxLife()),
      `peerSpec=${Boolean(peerSpec)}, peerBeams=${peerBeams.length}`);
  }
}

console.log(`\nALL ${passed} OPTIC PROBE CHECKS PASSED!`);
