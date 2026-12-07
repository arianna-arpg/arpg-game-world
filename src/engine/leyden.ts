// Leyden Battery holds combo points earned by deflections, ripostes and completed forms.
// The legacy collector and discharge specifications below also serve socketed and granted effects.

export const LEYDEN_CFG = {
  /** Base orbiting Leyden Charge cap before `leydenCap` (`5 .. 10`). */
  baseMaxCharges: 5,
  /** Absolute maximum orbiting Leyden Charges with full `leydenCap` investment. */
  hardMaxCharges: 10,
  /** Seconds banked Leyden Charges hold steady after the last harvest or Leyden cast. */
  holdDuration: 8.0,
  /** Seconds per `-1` charge bleed once `holdDuration` expires out of combat. */
  decayStepSec: 2.0,
  /** Per-actor internal floor (seconds) between incoming hit-sponge charge harvests. */
  spongeHarvestIcdSec: 0.22,
  /** Extra radial projectile-interception margin around a `Vortex Palm` sweep arc. */
  palmSweepCatchMargin: 36,
  /** Base projectile-catching halo radius while `Spell-Sponge Mantle` is active (`× catchRadius × aoeRadius`). */
  wardBaseCatchRadius: 118,
  /** Base projectile-catching field radius of a `Leyden Catch-Bell` construct (`× catchRadius × aoeRadius`). */
  bellBaseCatchRadius: 132,
  /** Default active `Leyden Catch-Bell` construct cap before `leydenCap` & `constructMaxCount`. */
  defaultMaxBells: 2,
  /** More damage granted per banked Leyden Charge spent on a Rebound/Slam/Discharge (`× reboundPotency`). */
  reboundPerChargeBonus: 0.20,
  /** Fraction of base skill damage gained as extra Captured-Element damage when spending >= 1 Charge (`× reboundPotency`). */
  capturedElementExtraFrac: 0.26,
  /** Additional bonus potency cap accrued specifically from catching real enemy projectiles / sponging enemy hits. */
  caughtPotencyCap: 0.36,
  /** Potency added per genuinely intercepted enemy projectile or sponged enemy hit. */
  caughtPotencyPerEvent: 0.12,
  /** Base projectile-catch radius for `Vortex Guard-Rim` (`leydenBridge & 1`) on non-Leyden melee/nova/dash/guard casts. */
  guardRimCatchRadius: 118,
  /** Base skill-damage scale of the captured-element bolt fired by `Galvanic Re-Firer` (`leydenBridge & 2`). */
  galvanicRefireScale: 0.56,
  /** Per-caster ICD (seconds) for `Galvanic Re-Firer` (`leydenBridge & 2`) so AoE multi-hits spend 1 Charge per cast. */
  galvanicRefireIcdSec: 0.42,
  /** Base duration of the `leyden_overdrive` buff granted by Overcharge/Sovereign Discharge. */
  overdriveBuffDuration: 5.0,
} as const;

export type LeydenElement = 'physical' | 'fire' | 'cold' | 'lightning' | 'chaos';

export type MartialForm = 'flow' | 'riposte' | 'bolt' | 'needle' | 'knuckle' | 'heel' | 'step';

export type LeydenKind = MartialForm
  | 'palm'      // Vortex Palm (martial cone sweep + hostile projectile catcher + self-induction)
  | 'bell'      // Leyden Catch-Bell (deployable field construct intercepting projectiles into owner's battery + shock pulses)
  | 'rebound'   // Capacitor Rebound (manual re-aimed salvo spending banked Charges for extra captured-element projectiles)
  | 'mantle'    // Spell-Sponge Mantle (reactive hit-sponge + projectile catch-halo + opening galvanic counter-ring)
  | 'slam';     // Recoil Piledriver (kinetic dash/slam cashing banked Charges into a captured-element shockwave)

export interface LeydenSpec {
  kind: LeydenKind;
  /** Base projectile-interception radius (`palm` / `bell` / `mantle`, scaled by `catchRadius` & `aoeRadius`). */
  catchBaseRadius?: number;
  /** Guaranteed baseline Leyden Charges inducted on cast/hit even when 0 projectiles were caught. */
  selfInductCharges?: number;
  /** Bonus Leyden Charges banked per intercepted hostile projectile (default `1`). */
  chargesPerCatch?: number;
  /** Maximum banked Leyden Charges consumed on cast (`rebound` / `slam`, default `5`). */
  maxSpendCharges?: number;
  /** Fraction (`0..1`) of spent Charges immediately refunded/retained by capacitor recycling nodes. */
  retainChargesFrac?: number;
  /** Extra supercharged projectiles loosed per spent Leyden Charge (`rebound`, default `1`). */
  extraProjPerCharge?: number;
  /** Autonomous pulse interval in seconds (`bell`, default `1.05`). */
  pulseInterval?: number;
  /** Autonomous pulse damage scale (`bell`, default `0.78`). */
  pulseScale?: number;
  /** Base maximum active Catch-Bell constructs before `leydenCap` & `constructMaxCount`. */
  maxBells?: number;
  /** Duration of the active `spell_sponge_ward` catch & absorption window (`mantle`, default `4.5`). */
  wardDuration?: number;
  /** Incoming hit absorption (`spongeMitigation`) granted while `spell_sponge_ward` holds (`mantle`, default `0.22`). */
  wardSpongeMitigation?: number;
  /** Captured-element shockwave radius unleashed when `slam` spends >= 1 banked Charge (`slam`, default `105`). */
  slamAfterblastRadius?: number;
  /** Captured-element shockwave base damage scale per spent Charge (`slam`, default `0.30`). */
  slamAfterblastScale?: number;
}

export interface LeydenCommandEffect {
  type: 'leydenCommand';
  /** 'volley_refire': spends banked Charges (refilling +2 first if empty!) to fire aimed supercharged barrages from you & active Catch-Bells!
   *  'implode_battery': detonates radial Vacuum Implosions around you & active Catch-Bells, consuming `aegis_sheared` & pulling foes!
   *  'overclock_coil': surges your Leyden Vessel to full capacity, grants `leyden_overdrive`, and unleashes an Overcharge Nova! */
  mode: 'volley_refire' | 'implode_battery' | 'overclock_coil';
  range: number;
  damageScale: number;
  burstRadius: number;
  volleyCount?: number;
}

const ELEMENT_CODES: readonly LeydenElement[] = [
  'physical', 'fire', 'cold', 'lightning', 'chaos',
];

/** Compact wire code (`0..4`) for co-op snapshots. */
export function leydenElementToCode(elem: LeydenElement): number {
  const idx = ELEMENT_CODES.indexOf(elem);
  return idx >= 0 ? idx : 3;
}

export function leydenCodeToElement(code: number): LeydenElement {
  return ELEMENT_CODES[code] ?? 'lightning';
}

/** Palette color for each captured Leyden element. */
export function leydenElementColor(elem: LeydenElement, fallback = '#6be6ff'): string {
  switch (elem) {
    case 'physical': return '#dce6f2';
    case 'fire': return '#ff8a4a';
    case 'cold': return '#7cd4ff';
    case 'lightning': return '#ffe25a';
    case 'chaos': return '#cc68eb';
    default: return fallback;
  }
}

/** Resolve the dominant `LeydenElement` from a typed damage map. */
export function resolveDominantLeydenElement(
  amounts: Partial<Record<LeydenElement, number>> | undefined,
  fallback: LeydenElement = 'lightning',
): LeydenElement {
  if (!amounts) return fallback;
  let best: LeydenElement = fallback;
  let bestVal = 0;
  for (let i = 0; i < ELEMENT_CODES.length; i++) {
    const k = ELEMENT_CODES[i];
    const v = amounts[k] ?? 0;
    if (v > bestVal) {
      bestVal = v;
      best = k;
    }
  }
  return bestVal > 0 ? best : fallback;
}

/** Resolve maximum orbiting Leyden Charges (`5 + leydenCap`, clamped `[1, 10]`). */
export function leydenChargeCapacity(leydenCapStat = 0): number {
  return Math.max(
    1,
    Math.min(LEYDEN_CFG.hardMaxCharges, LEYDEN_CFG.baseMaxCharges + Math.max(0, Math.round(leydenCapStat))),
  );
}

/** Resolve maximum active Leyden Catch-Bell constructs (`base + floor(leydenCap / 2) + constructMaxCount`). */
export function leydenBellCapacity(baseMax: number, leydenCapStat = 0, constructMaxStat = 0): number {
  const fromCap = Math.max(0, Math.round(leydenCapStat)) >= 1
    ? Math.max(1, Math.floor((Math.max(0, Math.round(leydenCapStat)) + 1) / 2))
    : 0;
  return Math.max(
    1,
    Math.min(6, Math.round(baseMax) + fromCap + Math.max(0, Math.round(constructMaxStat))),
  );
}

/** Compute live projectile-catch radius from base radius, `catchRadius`, and `aoeRadius`. */
export function leydenCatchRadius(baseRadius: number, catchRadiusStat = 1, aoeRadiusStat = 1): number {
  return Math.max(24, baseRadius * Math.max(0.35, catchRadiusStat) * Math.max(0.4, aoeRadiusStat));
}

/** Bank newly harvested/inducted Leyden Charges into the orbiting battery, updating element & stored potency. */
export function bankLeydenCharges(
  prevCharges: number,
  maxCharges: number,
  addedCharges: number,
  incomingElement: LeydenElement | null,
  prevElement: LeydenElement,
  prevPotency: number,
  addedPotency = 0,
): {
  charges: number;
  gained: number;
  element: LeydenElement;
  storedPotency: number;
  holdLeft: number;
} {
  const cap = Math.max(1, Math.min(LEYDEN_CFG.hardMaxCharges, Math.round(maxCharges)));
  const clampedPrev = Math.max(0, Math.min(cap, Math.round(prevCharges)));
  const add = Math.max(0, Math.round(addedCharges));
  const next = Math.max(0, Math.min(cap, clampedPrev + add));
  const element = incomingElement ?? prevElement;
  const storedPotency = Math.max(
    0,
    Math.min(LEYDEN_CFG.caughtPotencyCap, prevPotency + Math.max(0, addedPotency)),
  );
  return {
    charges: next,
    gained: Math.max(0, next - clampedPrev),
    element,
    storedPotency,
    holdLeft: LEYDEN_CFG.holdDuration,
  };
}

/** Compute outgoing supercharge multipliers and extra volley count when spending banked Leyden Charges. */
export function computeLeydenSpendBonus(
  spentCharges: number,
  storedPotency: number,
  reboundPotencyStat = 1,
  extraProjPerCharge = 1,
): {
  damageMult: number;
  extraElemFrac: number;
  extraProjectiles: number;
} {
  const spent = Math.max(0, Math.round(spentCharges));
  if (spent <= 0) {
    return { damageMult: 1, extraElemFrac: 0, extraProjectiles: 0 };
  }
  const pot = Math.max(0.2, reboundPotencyStat);
  const chargeBonus = spent * LEYDEN_CFG.reboundPerChargeBonus * pot;
  const caughtBonus = Math.max(0, Math.min(LEYDEN_CFG.caughtPotencyCap, storedPotency)) * pot;
  return {
    damageMult: 1 + chargeBonus + caughtBonus,
    extraElemFrac: (LEYDEN_CFG.capturedElementExtraFrac + 0.04 * (spent - 1)) * pot,
    extraProjectiles: Math.max(0, Math.round(spent * Math.max(0, extraProjPerCharge))),
  };
}

/** Advance idle battery hold & gentle out-of-combat bleed. */
export function stepLeydenIdleDecay(
  charges: number,
  holdLeft: number,
  decayTimer: number,
  storedPotency: number,
  dt: number,
): {
  charges: number;
  holdLeft: number;
  decayTimer: number;
  storedPotency: number;
} {
  if (charges <= 0) {
    return { charges: 0, holdLeft: 0, decayTimer: 0, storedPotency: 0 };
  }
  if (!(dt > 0)) {
    return { charges, holdLeft, decayTimer, storedPotency };
  }
  if (holdLeft > 0) {
    const nh = Math.max(0, holdLeft - dt);
    return {
      charges,
      holdLeft: nh,
      decayTimer: nh <= 0 ? LEYDEN_CFG.decayStepSec : decayTimer,
      storedPotency,
    };
  }
  let nextCharges = charges;
  let nextPot = storedPotency;
  let rem = decayTimer - dt;
  while (rem <= 0 && nextCharges > 0) {
    const prev = nextCharges;
    nextCharges = Math.max(0, nextCharges - 1);
    nextPot = nextCharges <= 0 ? 0 : nextPot * (nextCharges / prev);
    rem += LEYDEN_CFG.decayStepSec;
  }
  return {
    charges: nextCharges,
    holdLeft: 0,
    decayTimer: nextCharges > 0 ? rem : 0,
    storedPotency: nextCharges > 0 ? nextPot : 0,
  };
}

/** Inputs index the eight real bar slots. Slots 0/1 default to the mouse. */
export interface LeydenSequence {
  kind: 'bolt' | 'needle' | 'knuckle' | 'heel' | 'kata';
  /** Native beats precede the two optional Kata inputs. */
  nativeLength: number;
  kata: boolean;
  opening: number;
  element: LeydenElement;
  slots: number[];
  matched: number;
  closed: boolean;
}

export function openLeydenSequence(kind: LeydenKind | undefined, charges: number, element: LeydenElement, kataId?: string): LeydenSequence | undefined {
  const native = kind === 'bolt' || kind === 'needle' || kind === 'knuckle' || kind === 'heel' ? kind : undefined;
  if (!native && !kataId) return;
  const slots = native === 'knuckle' ? [2, 3, 3] : native === 'heel' ? [3, 4, 5]
    : native ? Array<number>(charges).fill(0) : [];
  const nativeLength = slots.length;
  if (kataId) slots.push(...kataRoute(kataId));
  return { kind: native ?? 'kata', opening: charges, element, slots, nativeLength, kata: !!kataId, matched: 0, closed: false };
}

/** Stable save IDs keep a learned route across renames and catalogue additions. */
export function kataRoute(skillId: string): [number, number] {
  let hash = 2166136261;
  for (const ch of skillId) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0;
  return [2 + hash % 6, 2 + Math.floor(hash / 6) % 6];
}

export function leydenSpender(kind?: LeydenKind | 'kata'): boolean { return kind === 'bolt' || kind === 'needle'; }

export function feedLeydenSequence(seq: LeydenSequence, slot: number, castingSlot: number): void {
  if (seq.closed || seq.matched >= seq.slots.length) return;
  const correct = seq.slots[seq.matched] === slot || (seq.matched < seq.nativeLength && leydenSpender(seq.kind) && slot === castingSlot);
  if (correct) seq.matched++;
  else seq.closed = true;
}
