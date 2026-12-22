import { skillIconSvg, supportIconFace } from '../../render/skillIcons';
import { STASH_CELL_PX } from '../stash';
import { mixHex } from '../../core/math';
import { bestiarySubject, portraitDefOf } from '../../render/bestiaryPortrait';
import type { DamageType } from '../../engine/stats';
import { SKILL_RARITIES, type SkillDef, type SkillInstance } from '../../engine/skills';
import type { EquipSlotDef, ItemInstance } from '../../engine/items';
import { skillGemPayloadOf, supportGemPayloadOf } from '../../engine/gemitems';
import { supportBadgeHtml } from '../../render/itemIcons';
import { ABILITY_ICON_VIEW } from '../../render/abilityArtwork';
import { abilityEssenceOfTier, ESSENCES, ESSENCE_IDS, skillLevelAbilityCost, type AbilityCost, type EssenceCost, type EssenceId } from '../../data/essences';
import { SKILLS } from '../../data/skills';
import { BESTIARY_CFG } from '../../data/bestiary';
import { FACTIONS, MONSTERS, type MonsterDef } from '../../data/monsters';
import type { Actor } from '../../engine/actor';
import { paintPortrait, portraitSubjectOf, type PortraitSubject } from '../../render/vis/portrait';
import { VIS_CFG } from '../../render/vis/visConfig';
import { CLASSES, type ClassDef } from '../../data/classes';
import { SUPPORTS } from '../../data/supports';
import type { Seat, World } from '../../engine/world';
import { apparitionDefId } from '../../data/mu';
import { keyDisplay } from '../../meta/settings';
import { padDisplay } from '../../core/gamepad';
import type { ZoneDef } from '../../data/zones';
import type { UI } from '../panels';

/** Neutral accent for packages that declare no colour of their own. */
export const PKG_FALLBACK_COLOR = '#888';
export const DIALOGUE_AVAILABLE: { available: boolean } = Object.freeze({ available: true });
export const DIALOGUE_UNAVAILABLE: { available: boolean } = Object.freeze({ available: false });
export const EMPTY_OBSTRUCTION_RECTS: { x: number; y: number; w: number; h: number }[] = [];

/** What main.ts hands the death screen: THE RECKONING's appraisal
 *  (world.reckonRunEssence — the carried wallet read tier by tier at the
 *  strict mortal exchange), the run's journey score, and its chronicle
 *  standing (null = a sealed stage's conclusion, off the board). */
export interface RunReckoning {
  rows: { id: EssenceId; count: number; worth: number; value: number }[];
  carried: number;
  mult: number;
  minted: number;
  renown: number;
  standing: { byEssence: number; byRenown: number; of: number } | null;
  /** THE FALL's true ground (a 'fall' conclusion stands the vessel back in
   *  the sanctuary before the epilogue reads the world — this remembers
   *  where it actually died). Absent = read world.zone. */
  zoneName?: string;
}

/** The bottom keybind strip's one switch — retired by default since the
 *  prologue drill + Waking House tutorial took over teaching the binds
 *  (updateHintBar). Flip true to restore the standing crib sheet. */
export const HINT_BAR_ENABLED = false;

// (THE MILESTONE POPUP's dial moved to Settings.treePrompt — 2026-09-11,
// OFF by default; the world's disciplined-calm sweep still queues the
// offer, showTreePopup answers only for a player who asked.)

/** THE REACH (both trees): how far (screen px) from a node's centre a hover
 *  still anchors its card AND a click on empty ground still allocates it —
 *  the same radius for both, so you always allocate what the card names.
 *  Sized for a thumb on a pad, not a surgeon's mouse. DIAL. */
export const TREE_REACH_PX = 34;

/** ONE PANE PER SKILL (openSkillTree): a minted panel root + its lens. */
export interface SkillTreePane {
  skillId: string;
  el: HTMLElement;
  zoom: number;
  pan: { x: number; y: number };
  box: { minX: number; minY: number; w: number; h: number };
}

/** Item-category glyphs — bag tiles and the drag fabric's ghost chip share
 *  one vocabulary (a lifted thing looks like the tile it left). */
/** THE DOLL SEATS — the equipped figure's body arrangement as presentation
 *  DATA, in the bag's own CELL units (fractions welcome): the center spine
 *  runs helmet → chest → belt → legs → boots; the amulet nestles at the
 *  neck's right; the rings sit side by side on the left flank with the
 *  gloves beneath them at mid-chest height; the (future-slated) hands
 *  flank the right — their seats already wait, so enabling the slots in
 *  EQUIP_SLOTS is the WHOLE launch. Any enabled slot missing a seat here
 *  falls to the spare strip under the figure (the never-invisible law):
 *  a new slot ships first and earns its place on the body second. */
export const DOLL_SEATS: Record<string, { x: number; y: number; w: number; h: number }> = {
  helmet:   { x: 2.15, y: 0,    w: 2,   h: 2 },
  amulet:   { x: 4.35, y: 1.55, w: 1,   h: 1 },
  chest:    { x: 2.15, y: 2.3,  w: 2,   h: 3 },
  ring1:    { x: 0.05, y: 2.5,  w: 1,   h: 1 },
  ring2:    { x: 1.15, y: 2.5,  w: 1,   h: 1 },
  gloves:   { x: 0.3,  y: 3.75, w: 1.7, h: 1.7 },
  legs:     { x: 4.35, y: 3.6,  w: 1.7, h: 2.2 },
  belt:     { x: 2.15, y: 5.5,  w: 2,   h: 1 },
  boots:    { x: 2.25, y: 6.7,  w: 1.8, h: 1.5 },
  mainhand: { x: 0.15, y: 5.7,  w: 1.8, h: 2.7 },
  offhand:  { x: 4.35, y: 6.05, w: 1.8, h: 2.3 },
};
/** The figure's width derives from the seats shown, exactly like its height
 *  — the doll hugs the bag inside the panel's horizontal seam, and a seat
 *  shifting outward grows the frame instead of birthing a scrollbar. */
export const dollColsFor = (slots: readonly EquipSlotDef[]): number =>
  slots.reduce((m, s) => {
    const seat = DOLL_SEATS[s.id];
    return seat ? Math.max(m, seat.x + seat.w) : m;
  }, 0) + 0.05;
/** The figure's height DERIVES from the seats actually shown — compact
 *  today, and the day the hand slots enable, the body simply grows to
 *  hold them (no constant to remember). */
export const dollRowsFor = (slots: readonly EquipSlotDef[]): number =>
  slots.reduce((m, s) => {
    const seat = DOLL_SEATS[s.id];
    return seat ? Math.max(m, seat.y + seat.h) : m;
  }, 0) + 0.1;

/** THE UNDERLAY — a faint body behind the seats, its anatomy DERIVED from
 *  the seat data itself (head under the helmet, shoulders through the
 *  chest, arms reaching for the flank seats, hips at the belt, legs down
 *  to the boots): shift a seat and the body follows. Pure presentation —
 *  pointer-events none, painted before the seat buttons so every drop
 *  target and glow stacks above it. */
export const dollSilhouetteSvg = (cell: number, cols: number, rows: number): string => {
  const S = DOLL_SEATS;
  const px = (c: number): number => Math.round(c * cell * 10) / 10;
  const cx = px(S.helmet.x + S.helmet.w / 2);
  const headR = px(S.helmet.h * 0.34);
  const headCy = px(S.helmet.y + S.helmet.h * 0.62);
  const shoulderY = px(S.chest.y + 0.35);
  const shoulderHalf = px(S.chest.w * 0.58);
  const waistY = px(S.belt.y + S.belt.h * 0.5);
  const waistHalf = px(S.chest.w * 0.34);
  const wristL = { x: px(S.gloves.x + S.gloves.w * 0.55), y: px(S.gloves.y + S.gloves.h * 0.5) };
  const wristR = { x: px(S.legs.x + S.legs.w * 0.45), y: px(S.legs.y + S.legs.h * 0.35) };
  const footY = px(S.boots.y + S.boots.h * 0.75);
  const hipL = cx - px(S.chest.w * 0.2);
  const hipR = cx + px(S.chest.w * 0.2);
  const limb = Math.round(cell * 0.5);
  const tone = 'rgba(196,186,214,0.07)';
  const edge = 'rgba(196,186,214,0.12)';
  return `<svg width="${Math.ceil(cols * cell)}" height="${Math.ceil(rows * cell)}" viewBox="0 0 ${Math.ceil(cols * cell)} ${Math.ceil(rows * cell)}"
    style="position:absolute;inset:0;pointer-events:none" aria-hidden="true">
    <g fill="${tone}" stroke="${edge}" stroke-width="1.2">
      <circle cx="${cx}" cy="${headCy}" r="${headR}"/>
      <path d="M ${cx - shoulderHalf} ${shoulderY}
               Q ${cx} ${shoulderY - cell * 0.5} ${cx + shoulderHalf} ${shoulderY}
               L ${cx + waistHalf} ${waistY}
               Q ${cx} ${waistY + cell * 0.3} ${cx - waistHalf} ${waistY} Z"/>
    </g>
    <g fill="none" stroke="${tone}" stroke-width="${limb}" stroke-linecap="round">
      <path d="M ${cx - shoulderHalf * 0.85} ${shoulderY + 4} Q ${wristL.x - cell * 0.3} ${(shoulderY + wristL.y) / 2} ${wristL.x} ${wristL.y}"/>
      <path d="M ${cx + shoulderHalf * 0.85} ${shoulderY + 4} Q ${wristR.x + cell * 0.3} ${(shoulderY + wristR.y) / 2} ${wristR.x} ${wristR.y}"/>
      <path d="M ${hipL} ${waistY} L ${cx - px(0.45)} ${footY}"/>
      <path d="M ${hipR} ${waistY} L ${cx + px(0.45)} ${footY}"/>
    </g>
  </svg>`;
};

// --- THE RESIDENCE (skill-items M1): gem-tile look helpers -----------------

/** A gem wrapper tile's border color: the skill's own rarity ladder, or the
 *  support's def color (supports carry no rarity — the def IS the tint). */
export const gemTileColorOf = (item: ItemInstance): string => {
  const sp = skillGemPayloadOf(item);
  if (sp) return SKILL_RARITIES[sp.rarity].color;
  const gp = supportGemPayloadOf(item);
  const def = gp ? SUPPORTS[gp.supportId] : null;
  return def?.color ?? '#b8b8b8';
};

/** THE ICON LAW (walk-1): the tile face IS the hotbar icon at 1×1 — the
 *  shared visual face. Supports retain their def color. */
export const gemTileFaceHtml = (item: ItemInstance): string => {
  const sp = skillGemPayloadOf(item);
  const gp = supportGemPayloadOf(item);
  const def = sp ? SKILLS[sp.skillId] : gp ? SUPPORTS[gp.supportId] : null;
  const color = def && 'color' in def && def.color ? def.color : '#b8b8b8';
  const face = gp ? supportIconFace(def ?? {id:gp.supportId,name:item.name})
    : SKILLS[sp?.skillId ?? ''] ?? {id:sp?.skillId,name:item.name,color};
  const size = gp ? ABILITY_ICON_VIEW.supportItemSize : 22;
  const lvl = sp?.level ?? gp?.level ?? 1;
  return `<span class="ability-icon-holder" style="display:flex;align-items:center;justify-content:center;
      width:${size}px;height:${size}px;border-radius:3px;background:${color};opacity:0.9;
      color:#0a0a0e;font-weight:bold;font-size:9px;font-family:Verdana">${skillIconSvg(face,size)}</span>
    <span style="position:absolute;bottom:0;left:2px;font-size:8px;line-height:9px;color:#e8dcc8;text-shadow:0 0 2px #000">${lvl}</span>
    ${gp ? supportBadgeHtml() : ''}`;
};

/** The SCRAP-WHEEL cursor (vendor salvage mode): a gear glyph rendered into
 *  an SVG data-URI, crosshair fallback where custom cursors are refused. */
/** The SALVAGE GLYPH DRESS (both cursors below): a yellow-white face over a
 *  dark rim (paint-order puts the rim UNDER the fill), the cursor fabric's
 *  read-anywhere discipline — the old bare black glyph vanished against the
 *  panes it rides. One dial for both. */
export const SALVAGE_GLYPH_FILL = '#f4e6b0';
export const SALVAGE_GLYPH_RIM = '#2a2010';
export const salvageGlyphSvg = (glyph: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><text x="3" y="21" font-size="19" fill="${SALVAGE_GLYPH_FILL}" stroke="${SALVAGE_GLYPH_RIM}" stroke-width="2.2" stroke-linejoin="round" paint-order="stroke">${glyph}</text></svg>`;

export const SCRAP_CURSOR = `url("data:image/svg+xml,${encodeURIComponent(salvageGlyphSvg('⚙'))}") 14 14, crosshair`;

/** The BREAKER'S-HAMMER cursor (the bench's BREAK mode, benchBreakMode): the
 *  scrap wheel's bench sibling — while armed it rides the salvage panel AND
 *  the inventory, where clicks break things for essence. Same sovereign
 *  data-URI idiom as SCRAP_CURSOR (never themed), crosshair fallback. */
export const BREAK_CURSOR = `url("data:image/svg+xml,${encodeURIComponent(salvageGlyphSvg('⚒'))}") 14 14, crosshair`;

/** THE ARRIVAL CHOICE — one seam, every salvage view (her ruling 2026-09-11:
 *  gear sold by the equip gesture, because the bag stood open beside a
 *  counter whose wheel had armed itself). Two dials:
 *    autoArm — does arriving at the bench OR an open scrap counter ARM its
 *              salvage mode (arm-on-open, as the bench debuted)? OFF: every
 *              view waits for its toggle press (arm-on-toggle), and a click
 *              in the bag equips, moves or reads — never sells or breaks —
 *              until the player flips the wheel or takes up the hammer.
 *    openBag — does arriving open the bag beside the station (the inventory
 *              IS the salvage menu, armed or not)?
 *  One row here settles all surfaces at once. */
export const SALVAGE_STATION: { autoArm: boolean; openBag: boolean } = { autoArm: false, openBag: true };

/** Every composed salvage control supplies its mode's lifecycle and repaint. */
export interface SalvageModeView {
  open: () => boolean;
  armed: () => boolean;
  setArmed: (on: boolean) => void;
  refresh: () => void;
}

/** THE HELD RIGHT-CLICK (her ruling 2026-09-05 — the skill-items charter's
 *  pitfall 3 answered): button 2 on a bag tile / worn chip is a TAP or a
 *  HOLD, split at one seam. A tap USES the thing when it carries a use verb
 *  (bagUseVerb — a Memory pouch opens THE RECALL; gear and gems have none,
 *  so a tap on them does nothing); a press held past the seam toggles THE
 *  KEEPER'S MARK. Travel past the slop cancels both (a drag, not a hold).
 *  The tile's ring fills over exactly holdMs — drawn == timed. */


/** The bag grid's cell pitch (CSS px inside the zoomed panel) — the tiles,
 *  the cells, the footprint ghost and the landing preview all lay out on it. */
export const BAG_CELL_PX = STASH_CELL_PX;

/** THE LANDING LAW's verdict for a gear payload over one bag cell (bagLanding):
 *  the piece's origin (hovered cell − grab cell), its footprint, where it
 *  lifted from, and what landing there would DO — accepts, drop and the
 *  painted preview all read this one record. */
export interface BagLanding {
  verdict: 'place' | 'swap' | 'unequip' | 'swapEquip' | 'blocked';
  x: number; y: number; w: number; h: number;
  from: string;
  /** The one piece a swap / swap-equip trades with. */
  with?: ItemInstance;
}

/** Resistance rows display the EFFECTIVE (soft/hard-capped) value, with the
 *  raw overcap alongside when it exceeds the cap (shred insurance). The
 *  sheet's ORGANIZATION — which stats print where, and when — lives in
 *  data/sheet.ts (SHEET_CATS/SHEET_VITALS); this map is only the resist
 *  rows' special double read. */
export const SHEET_RES: Record<string, DamageType> = {
  fireRes: 'fire', coldRes: 'cold', lightningRes: 'lightning', chaosRes: 'chaos',
};

/** Delegates to the engine's ONE requirements predicate (World.meetsRequirements
 *  → reqShortfall) — the learn gate, the cast-time gate and this panel speak
 *  the same law, judged against the OPENER seat's build (the couch lens). */
export function meetsRequirements(world: World, def: SkillDef, seat: Seat = world.localSeat): boolean {
  return world.meetsRequirements(def.id, seat);
}

/** THE TIER TELL (the world map's stacked-ground read, refreshMap's node
 *  loop): distills `ZoneDef.tiers` into the node's under-disc glyph — null
 *  on flat ground, and null while the zone is fogged (`revealed` is the
 *  loop's `known || scouted`, the EXACT predicate the biome fill and
 *  zone-kind glyph ride: an unwalked, unsurveyed zone keeps its secret).
 *  `mark` mirrors ZoneTiers.exposure — 'open' (both layers visible in
 *  zone: buttes, summits) wears solid under-rims, 'covered' (only the
 *  active layer draws: sewer ducts, stacked floors) wears dashed ones —
 *  and `floors` counts walkable stories (ground + elevated levels),
 *  clamped to the two under-discs a node can legibly stack. Pure by
 *  construction — pinned by balance/probe_tiers.ts RIG M. */
export function tierMapTell(def: Pick<ZoneDef, 'tiers'>, revealed: boolean):
  { mark: 'open' | 'covered'; floors: number; tint: string } | null {
  const t = def.tiers;
  if (!t || !revealed || t.interior) return null; // a building's storeys are not country
  const floors = 1 + Math.max(1, Math.min(Math.floor(t.levels ?? 1), 2));
  return t.exposure === 'open'
    ? { mark: 'open', floors, tint: '#b8a878' }
    : { mark: 'covered', floors, tint: '#8878c8' };
}

/** THE TIER TINT (the tell's COLOR half — the map's stacked-ground shade):
 *  folds a zone's story stack into its node FILL. Direction rides
 *  `ZoneTiers.kind` (the STRUCTURAL axis — the tell's `mark` rides exposure,
 *  the presentational one): 'over' stacks mix toward the terrace convention's
 *  pale crown — higher = lighter, the exact ascent the ground bake already
 *  draws (world/regions.ts TERRACE_FILL) — and 'under' stacks mix toward the
 *  dark, the tell's own under-disc law. Strength = story count ×
 *  `VIS_CFG.mapTierTint.perStory`, capped at `.max`; the dial at 0 kills the
 *  read whole. Fog-gated by the SAME `revealed` the tell rides, and PURE:
 *  flat ground, fogged ground, a zero dial, and any fill that isn't a
 *  6-digit hex (mixHex's contract) all return the INPUT STRING UNTOUCHED —
 *  byte-zero on storyless zones by construction. Pinned by
 *  balance/probe_tiers.ts RIG M′. */
export function tierMapTint(def: Pick<ZoneDef, 'tiers'>, revealed: boolean, fill: string): string {
  const t = def.tiers;
  if (!t || !revealed || t.interior) return fill; // a building's storeys are not country
  const cfg = VIS_CFG.mapTierTint;
  const stories = Math.max(1, Math.floor(t.levels ?? 1));
  const k = Math.min(cfg.max, stories * cfg.perStory);
  if (k <= 0 || !/^#[0-9a-fA-F]{6}$/.test(fill)) return fill;
  return mixHex(fill, t.kind === 'under' ? cfg.underTo : cfg.overTo, k);
}

export interface PassiveRouteView {
  a: string; b: string; active: boolean; skel: boolean;
  g: SVGGElement; backing: SVGPathElement; face: SVGPathElement;
}

/** '4◆' cost chip for an essence price, colored + titled by the essence. */
export function essCostText(this: UI, cost: EssenceCost): string {
  const e = ESSENCES[cost.essence];
  return `<span style="color:${e.color}" title="${e.label}">${cost.count}${e.glyph}</span>`;
}

/** The same cost in plain words for a native hint ("12 Mortal Essence"). */
export function essCostPlain(this: UI, cost: EssenceCost): string {
  return `${cost.count} ${ESSENCES[cost.essence].label}`;
}

/** THE PRICE TAG's ink (VENDOR_CFG.glass.priceTag): the count in gold —
 *  red when the seat cannot pay — and the glyph in the essence's own
 *  color; no nested hint, the tag speaks once through its own title. */
export function essTagText(this: UI, cost: EssenceCost, ok: boolean): string {
  const e = ESSENCES[cost.essence];
  return `<span style="color:${ok ? '#e8c87a' : '#d05050'}">${cost.count}</span><span style="color:${e.color}">${e.glyph}</span>`;
}

/** 'N◈' cost chip for an Ability-Essence price, colored + titled by tier. */
export function abilityCostText(this: UI, cost: AbilityCost): string {
  const d = abilityEssenceOfTier(cost.tier);
  return `<span style="color:${d.color}" title="${d.label}">${cost.count}${d.glyph}</span>`;
}

/** The Level Up button — Ability Essences, the ONE pay lane (skills and
 *  supports share the banded curve; supports at the supportMul).
 *  Affordability reads the INVENTORY panel's owner (the drawer's home). */
export function abilityLevelBtn(this: UI, attr: string, level: number, atMax: boolean, support = false): string {
  if (support) return '';
  const cost = skillLevelAbilityCost(level + 1);
  const afford = this.getWorld().canAffordAbilityEssence(this.panelSeat(this.inventory), cost);
  const d = abilityEssenceOfTier(cost.tier);
  return `<button ${attr} ${!afford || atMax ? 'disabled' : ''}
    title="Level up by spending ${cost.count}× ${d.label}">
    Level Up (${this.abilityCostText(cost)})</button>`;
}

/** The seat's essence wallet as colored chips (sheet + station headers).
 *  Seat-explicit: the stations pass their panel's owner (couch lens). */
export function essWallet(this: UI, seat: Seat = this.getWorld().localSeat): string {
  const m = seat.meta;
  return ESSENCE_IDS.map(id => {
    const e = ESSENCES[id];
    return `<span style="color:${e.color};margin-right:10px" title="${e.label}">${e.glyph} ${m.essences[id] ?? 0}</span>`;
  }).join('');
}

/** Bar-slot labels from the LIVE binds: the pad map (RT/LT/Ⓐ…) while the
 *  controller is active, else the keybinds (slots 0/1 fixed to mouse) — so
 *  the Build drawer's bind buttons always name the button the player will
 *  actually press, on whichever device is in their hands. */
export function slotLabels(this: UI): string[] {
  const s = this.getSettings();
  if (this.getPadActive?.()) {
    const pb = s.padBinds;
    return [pb.skillSlot0, pb.skillSlot1, pb.skillSlot2, pb.skillSlot3,
      pb.skillSlot4, pb.skillSlot5, pb.skillSlot6, pb.skillSlot7].map(padDisplay);
  }
  const kb = s.keybinds;
  return ['LMB', 'RMB', kb.skillSlot2, kb.skillSlot3, kb.skillSlot4,
    kb.skillSlot5, kb.skillSlot6, kb.skillSlot7].map(keyDisplay);
}

// --------------------------------------------------------------- inventory

/** Rarity chip for a gem instance (the book + the inventory tabs share it). */
export function rarityTagHtml(this: UI, inst: SkillInstance): string {
  const r = SKILL_RARITIES[inst.rarity ?? 'common'];
  return `<span style="color:${r.color};font-size:10px;font-weight:bold">${r.label}</span>`;
}

/** Fold many essence yields into per-tier chips ("12▪ 4◆") — the sweep
 *  buttons' price preview. The lists fed here mirror salvageBulk's own
 *  filters, so the label IS the payout. */
export function essSumText(this: UI, costs: (EssenceCost | null)[]): string {
  const sum: Partial<Record<EssenceId, number>> = {};
  for (const c of costs) if (c) sum[c.essence] = (sum[c.essence] ?? 0) + c.count;
  return ESSENCE_IDS.filter(id => (sum[id] ?? 0) > 0)
    .map(id => `<span style="color:${ESSENCES[id].color}" title="${ESSENCES[id].label}">${sum[id]}${ESSENCES[id].glyph}</span>`)
    .join(' ');
}

/** The flat SVG shape-glyph — now the FALLBACK read (undiscovered pages
 *  when BESTIARY_CFG.portrait.undiscovered = 'glyph', and any body the
 *  portrait fabric cannot paint). The real seats draw the portrait fabric. */
export function monsterGlyph(this: UI, def: MonsterDef, dark: boolean): string {
  const c = dark ? '#3a384c' : def.color;
  const pts: Record<string, string> = {
    diamond: '11,1 21,11 11,21 1,11',
    triangle: '11,2 21,20 1,20',
    square: '3,3 19,3 19,19 3,19',
    kite: '11,1 19,13 11,21 3,13',
    trapezoid: '5,4 17,4 21,19 1,19',
    pentagon: '11,1 21,9 17,20 5,20 1,9',
    hexagon: '6,2 16,2 21,11 16,20 6,20 1,11',
    star: '11,1 13,8 21,8 15,13 17,21 11,16 5,21 7,13 1,8 9,8',
  };
  const body = def.shape === 'oval'
    ? `<ellipse cx="11" cy="11" rx="10" ry="7" fill="${c}"/>`
    : pts[def.shape]
      ? `<polygon points="${pts[def.shape]}" fill="${c}"/>`
      : `<circle cx="11" cy="11" r="9" fill="${c}"/>`;
  return `<svg width="22" height="22" viewBox="0 0 22 22" style="flex:0 0 22px">${body}</svg>`;
}

/** A LIVE ACTOR's portrait subject — worn exactly as it stands (collar
 *  tack and all), with its def's dials/worm/parts layered on when the
 *  registry resolves the defId. The companion-roster seat. */
function portraitSubjectOfActor(this: UI, a: Actor): PortraitSubject {
  const def = a.defId ? MONSTERS[a.defId] : undefined;
  return portraitSubjectOf({
    id: a.look === def?.look ? def?.id : undefined,
    shape: a.shape, radius: a.radius, color: a.color,
    material: a.material, adorn: a.adorn, look: a.look,
    demonHorns: !!FACTIONS[a.faction ?? '']?.nubHorns,
    portrait: def?.portrait, worm: def?.worm, parts: def?.parts,
    extraParts: a.extraParts,
  }, {
    resolvePart: id => {
      const p = MONSTERS[id];
      return p ? portraitDefOf(p) : undefined;
    },
  });
}

/** The canvas a paint pass fills — every portrait seat mints through here
 *  (attr picks the resolver: data-bport = monster def, data-bactor = live
 *  actor, data-bclass = class look). */
function portraitCanvasHtml(this: UI, attr: string, size: number, live = false): string {
  const px = Math.round(size * VIS_CFG.portrait.oversample);
  return `<canvas class="b-port${live ? ' b-port-live' : ''}" ${attr} data-bpsize="${size}"
    width="${px}" height="${px}"
    style="width:${size}px;height:${size}px;flex:0 0 ${size}px;vertical-align:middle"></canvas>`;
}

/** A kind's portrait tile as row HTML. Dark pages show the true dark
 *  silhouette (or the legacy glyph, by config). */
export function monsterPortraitHtml(this: UI, def: MonsterDef, dark: boolean, size: number, live = false): string {
  if (dark && BESTIARY_CFG.portrait.undiscovered === 'glyph') return this.monsterGlyph(def, true);
  return portraitCanvasHtml.call(this, `data-bport="${def.id}" data-bpmode="${dark ? 'silhouette' : 'full'}"`, size, live);
}

/** A live actor's portrait as row HTML (resolved by the paint pass). */
export function actorPortraitHtml(this: UI, a: Actor, size: number): string {
  return portraitCanvasHtml.call(this, `data-bactor="${a.id}"`, size);
}

/** A class's hero-look portrait as row HTML (the mercenary roster seat). */
export function classPortraitHtml(this: UI, cls: ClassDef, size: number): string {
  return portraitCanvasHtml.call(this, `data-bclass="${cls.id}"`, size);
}

/** Fill every portrait canvas a freshly-built panel declared — ONE pass
 *  any refresher may call on its root. A look the fabric cannot paint
 *  leaves its tile blank rather than breaking the panel (the painters
 *  themselves no-op unknown kinds, so this is belt). */
export function paintPortraitsIn(this: UI, root: HTMLElement): void {
  for (const cv of root.querySelectorAll<HTMLCanvasElement>('canvas.b-port')) {
    try {
      let subject: PortraitSubject | null = null;
      if (cv.dataset.bport) {
        const def = MONSTERS[cv.dataset.bport];
        if (def) subject = bestiarySubject(def);
      } else if (cv.dataset.bactor) {
        const a = this.getWorld().actors.find(x => x.id === Number(cv.dataset.bactor));
        if (a) subject = portraitSubjectOfActor.call(this, a);
      } else if (cv.dataset.bclass) {
        const cls = CLASSES.find(c => c.id === cv.dataset.bclass);
        if (cls) {
          subject = portraitSubjectOf({
            id: apparitionDefId(cls.id), shape: 'circle', radius: VIS_CFG.portrait.seats.classRadius,
            color: cls.color, look: cls.look,
          });
        }
      }
      if (!subject) continue;
      paintPortrait(cv, subject, {
        size: Number(cv.dataset.bpsize) || BESTIARY_CFG.portrait.row,
        mode: cv.dataset.bpmode === 'silhouette' ? 'silhouette' : 'full',
      });
    } catch { /* a broken look must never break a panel */ }
  }
}
