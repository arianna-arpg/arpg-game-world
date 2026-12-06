// ---------------------------------------------------------------------------
// DEV TAB: GEMS — grant any Art or Inscription to the pack at the chosen level, plus
// character cheats (grant levels / skill / passive / vocation points) and the
// vocation playtest row (instant grant + the live spending-gate toggle).
// ---------------------------------------------------------------------------

import { ABILITY_ESSENCES } from '../../data/essences';
import { SKILLS } from '../../data/skills';
import { SUPPORTS } from '../../data/supports';
import { VOCATION_CFG, VOCATION_LIST } from '../../data/vocations';
import { makeSkillGem, type SkillRarity } from '../../engine/skills';
import type { DevTabDef } from '../panel';
import { buildGemCatalog } from '../gemCatalog';
import { btn, hrow, numInput, selectEl } from '../ui';

/** Default rarity for spawned skill gems — 3 sockets, plenty for testing. */
const SPAWN_RARITY: SkillRarity = 'rare';

export const gemsTab: DevTabDef = {
  id: 'gems',
  label: 'Gems',
  build: ({ runActive, flash }) => {
    const pane = document.createElement('div');

    const header = hrow('6px');
    const lvlLabel = document.createElement('label');
    const lvl = numInput(1, 1, 40);
    lvlLabel.append('Level ', lvl);

    const levelOf = (): number => Math.max(1, Math.min(40, parseInt(lvl.value, 10) || 1));

    const cheats = hrow();
    const grantLevels = (n: number): void => {
      const w = runActive();
      if (!w) { flash('start a run first'); return; }
      for (let i = 0; i < n; i++) w.grantXp(Math.max(1, w.meta.xpNeeded - w.meta.xp));
      flash(`+${n} level${n > 1 ? 's' : ''} → now level ${w.player.level}`);
    };
    const grantAbilityEss = (n: number): void => {
      const w = runActive();
      if (!w) { flash('start a run first'); return; }
      // Every tier at once — the cheat's job is to unblock testing, not to
      // model the economy (the wallet is the Skills drawer's readout).
      for (const d of ABILITY_ESSENCES) w.meta.abilityEssences[d.id] = (w.meta.abilityEssences[d.id] ?? 0) + n;
      flash(`+${n} of every Memory Essence — open the Skills drawer`);
    };
    // THE STONE (skill-items M2/M3): drop Memory units at the hero's feet
    // through the REAL mint (dropGemAt's memory lane — seed, spoils law,
    // vacuum merge all genuine). The rough spread covers the lean ladder's
    // three rungs: a kit teacher, a bias-only body, a wide-pool body; the
    // preformed lane exercises THE FACET recall.
    const grantMem = (n: number, kind: 'rough' | 'preformed'): void => {
      const w = runActive();
      if (!w) { flash('start a run first'); return; }
      const spread = ['crypt_lich', 'skeleton_archer', 'zombie'];
      for (let i = 0; i < n; i++) w.dropGemAt(w.player.pos, undefined, false, spread[i % spread.length], kind);
      flash(`+${n} ${kind === 'rough' ? 'Rough' : 'Preformed'} Memory drops at your feet (lich/archer/zombie spread)`);
    };
    const grantPassivePts = (n: number): void => {
      const w = runActive();
      if (!w) { flash('start a run first'); return; }
      w.meta.passivePoints += n;
      flash(`+${n} passive point${n > 1 ? 's' : ''} (${w.meta.passivePoints} total) — press P`);
    };
    const grantVocationPts = (n: number): void => {
      const w = runActive();
      if (!w) { flash('start a run first'); return; }
      w.meta.vocationPoints += n;
      flash(`+${n} vocation point${n > 1 ? 's' : ''} (${w.meta.vocationPoints} total) — press P`);
    };
    cheats.append(
      btn('+1 Lvl', () => grantLevels(1)),
      btn('+5 Lvl', () => grantLevels(5)),
      btn('+1 Mem Ess', () => grantAbilityEss(1)),
      btn('+10 Mem Ess', () => grantAbilityEss(10)),
      btn('+6 Rough Mem', () => grantMem(6, 'rough')),
      btn('+3 Preformed', () => grantMem(3, 'preformed')),
      btn('+1 Passive Pt', () => grantPassivePts(1)),
      btn('+1 Voc Pt', () => grantVocationPts(1)),
    );

    const attributeRow = hrow();
    const attributeBypass = btn('Ignore skill attributes: OFF', () => {
      const w = runActive();
      if (!w || w.clientActionHook) { syncAttributeBypass(); return; }
      w.devIgnoreSkillAttributes = !w.devIgnoreSkillAttributes;
      syncAttributeBypass();
      flash(w.devIgnoreSkillAttributes
        ? 'Local skill learning and casting ignore attributes for this run.'
        : 'Normal skill attribute requirements restored.');
    });
    attributeBypass.dataset.devSkillAttributes = '';
    const syncAttributeBypass = (): void => {
      const w = runActive();
      const on = !!w && !w.clientActionHook && w.devIgnoreSkillAttributes;
      attributeBypass.textContent = `Ignore skill attributes: ${on ? 'ON' : 'OFF'}`;
      attributeBypass.setAttribute('aria-pressed', String(on));
      attributeBypass.disabled = !w || !!w.clientActionHook;
      attributeBypass.title = !w ? 'Start a run first.' : w.clientActionHook
        ? 'Available for your local character in single-player or as host.'
        : 'Testing this run only. Learning and casting bypass attributes; costs, cooldowns and other rules still apply.';
    };
    syncAttributeBypass();
    attributeRow.append(attributeBypass);

    // --- VOCATION playtest row: instant-grant any vocation + the LIVE spending-
    // gate toggle (VOCATION_CFG.requireGateNode is read on every check, so the
    // flip takes effect immediately — the user's A/B lever for how ascendancy
    // spending should feel). ---
    const vocRow = hrow();
    const vocSel = selectEl();
    vocSel.style.flex = '1';
    for (const v of VOCATION_LIST) {
      const o = document.createElement('option');
      o.value = v.id; o.textContent = `${v.name} (${v.classId})`;
      vocSel.append(o);
    }
    const vocGrant = btn('Grant Vocation', () => {
      const w = runActive();
      if (!w) { flash('start a run first'); return; }
      flash(w.grantVocation(vocSel.value)
        ? `${vocSel.value} granted — press P (root crest allocated)`
        : 'refused (already granted / per-character cap reached)');
    });
    const gateBtn = btn(`Gate req: ${VOCATION_CFG.requireGateNode ? 'ON' : 'OFF'}`, () => {
      VOCATION_CFG.requireGateNode = !VOCATION_CFG.requireGateNode;
      gateBtn.textContent = `Gate req: ${VOCATION_CFG.requireGateNode ? 'ON' : 'OFF'}`;
      flash(`vocation spending gate ${VOCATION_CFG.requireGateNode ? 'REQUIRES the class start node' : 'open immediately on grant'}`);
    });
    const siteBtn = btn('Force Site', () => {
      const w = runActive();
      if (!w) { flash('start a run first'); return; }
      flash(w.devForceVocationSite(vocSel.value)
        ? `${vocSel.value} site raised beside you — walk to it`
        : 'not a secret vocation (no site to raise)');
    });
    vocRow.append(vocSel, vocGrant, gateBtn, siteBtn);

    // THE RESIDENCE (skill-items M1): dev spawns mint the 1×1 wrapper items
    // through the same grant chokepoint every real path uses — a full bag
    // refuses honestly here too.
    const spawnSkill = (id: string): void => {
      const w = runActive();
      if (!w) { flash('start a run first'); return; }
      const ok = w.grantSkillGemItem(w.localSeat, makeSkillGem(SKILLS[id], levelOf(), SPAWN_RARITY));
      flash(ok ? `+ ${SKILLS[id].name} (lv ${levelOf()}) → pack` : 'bag full — make room first');
    };
    const spawnSupport = (id: string): void => {
      const w = runActive();
      if (!w) { flash('start a run first'); return; }
      const ok = w.grantSupportGemItem(w.localSeat, { def: SUPPORTS[id], level: levelOf() });
      flash(ok ? `+ ${SUPPORTS[id].name} (lv ${levelOf()}) → pack` : 'bag full — make room first');
    };
    const catalog = buildGemCatalog(spawnSkill, spawnSupport);
    header.append(catalog.search, catalog.kind, lvlLabel);
    pane.append(header, cheats, attributeRow, vocRow, catalog.scroll);
    return { el: pane, onShow: () => { syncAttributeBypass(); catalog.search.focus(); } };
  },
};
