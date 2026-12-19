// ---------------------------------------------------------------------------
// PAD POOL — reliable multi-controller hardware discovery, deadzone-gated
// activity tracking, Steam Input / Linux evdev shadow-twin deduplication, and
// user-mutable ignored device slots (e.g. docked Steam Deck built-in pad).
//
// Solves three real-world multi-controller failure modes on Steam Deck & PC:
//   1. Counter-drift blindness: asymmetric gamepadconnected/disconnected events
//      under Steam Input virtual pad churn could wedge an integer counter at 0.
//      We combine event wakeups with a cheap 250ms idle probe and live array
//      truth so connected controllers are NEVER lost.
//   2. Raw-timestamp noise hijacking: on Linux evdev, holding an external
//      controller's stick steady stops emitting kernel events while 1-LSB
//      sub-deadzone drift on an idle pad (like the docked Steam Deck's slot 0)
//      continually advances `Gamepad.timestamp`. Activity is now strictly
//      deadzone- and threshold-gated.
//   3. Dual-enumerated shadow twins: Steam Input on Linux/Windows can expose
//      both a virtual standard XInput pad (Vendor 28de / X-Box 360) AND the
//      raw physical hidraw/evdev controller for the SAME device in hands.
//      Synchronized button/axis transitions between a virtual wrapper and a
//      distinct physical slot quarantine the raw shadow twin automatically —
//      and self-heal immediately if the twin ever moves independently.
// ---------------------------------------------------------------------------

export interface RawPadLike {
  readonly axes: ReadonlyArray<number>;
  readonly buttons: ReadonlyArray<number | { pressed?: boolean; value?: number }>;
  readonly connected?: boolean;
  readonly index?: number;
  readonly id?: string;
  readonly mapping?: string;
  readonly timestamp?: number;
}

export interface DetectedPadSummary {
  index: number;
  id: string;
  shortName: string;
  mapping: string;
  isVirtualWrapper: boolean;
  isSteamDeckBuiltIn: boolean;
  ignored: boolean;
  shadowOf: number | null;
  activeNow: boolean;
  lastMeaningfulMs: number;
}

export const PAD_POOL_CFG = {
  /** Deadzone floor used to decide whether raw hardware stick motion is genuine human input vs idle sensor noise. */
  activityDeadzone: 0.22,
  /** Trigger floor for meaningful activity detection. */
  activityTrigger: 0.35,
  /** Ms between idle hardware polls when zero gamepads were seen on the last check. */
  zeroProbeIntervalMs: 250,
  /** Max ms separation between a virtual Steam/XInput wrapper and a raw hardware pad's identical button edge to pair as a shadow twin. */
  shadowEdgeWindowMs: 42,
  /** Ms of independent input on a quarantined shadow slot while its primary rests that breaks the shadow link (self-healing). */
  shadowBreakDivergenceMs: 130,
  /** Ms window for UI live-pulse indicators on controller setup cards. */
  livePulseMs: 320,
} as const;

const VIRTUAL_PAD_RE = /Steam Virtual|X-Box 360 pad|Xbox 360 Controller|Virtual Gamepad|28de/i;
const DECK_BUILTIN_RE = /Steam Deck|Neptune|1205/i;

function btnVal(b: number | { pressed?: boolean; value?: number } | undefined): number {
  if (b === undefined) return 0;
  if (typeof b === 'number') return b;
  if (typeof b.value === 'number') return b.value;
  return b.pressed ? 1 : 0;
}

/** Human-friendly short controller label from the browser's verbose Gamepad.id string. */
export function formatPadShortName(id: string | null | undefined, index: number): string {
  if (!id) return `Controller ${index + 1}`;
  const clean = id.replace(/\s*\((?:STANDARD GAMEPAD\s*)?Vendor:[^)]*\)/gi, '').trim();
  if (DECK_BUILTIN_RE.test(id)) return 'Steam Deck Built-in';
  if (/DualSense/i.test(id)) return 'DualSense Wireless';
  if (/DualShock|Wireless Controller/i.test(id) && /054c/i.test(id)) return 'PlayStation Controller';
  if (/Pro Controller/i.test(id)) return 'Switch Pro Controller';
  if (/Steam Virtual/i.test(id)) return `Steam Input Pad ${index + 1}`;
  if (/X-Box|Xbox/i.test(id)) return `Xbox Controller ${index + 1}`;
  return (clean.slice(0, 28) || `Controller ${index + 1}`);
}

export function isPadMeaningfullyActive(
  src: RawPadLike,
  deadzone: number = PAD_POOL_CFG.activityDeadzone,
  trigThreshold: number = PAD_POOL_CFG.activityTrigger,
): boolean {
  const btns = src.buttons;
  for (let i = 0; i < btns.length && i < 17; i++) {
    const th = (i === 6 || i === 7) ? trigThreshold : 0.5;
    if (btnVal(btns[i]) >= th) return true;
  }
  const lx = src.axes[0] ?? 0, ly = src.axes[1] ?? 0;
  if (Math.hypot(lx, ly) > deadzone) return true;
  const rx = src.axes[2] ?? 0, ry = src.axes[3] ?? 0;
  if (Math.hypot(rx, ry) > deadzone) return true;
  return false;
}

function buttonMaskOf(src: RawPadLike): number {
  let mask = 0;
  const btns = src.buttons;
  for (let i = 0; i < btns.length && i < 17; i++) {
    const th = (i === 6 || i === 7) ? PAD_POOL_CFG.activityTrigger : 0.5;
    if (btnVal(btns[i]) >= th) mask |= (1 << i);
  }
  return mask;
}

interface SlotTrack {
  id: string;
  mask: number;
  lastEdgeMs: number;
  lastRiseMask: number;
  lastMeaningfulMs: number;
  soloDivergeSinceMs: number;
}

class PadPoolState {
  private listenersInstalled = false;
  private hwKnownPresent = false;
  private hwDirty = true;
  private lastZeroProbeMs = -Infinity;
  private lastSweepMs = -Infinity;
  private lastHwStamp = -1;

  private readonly tracks = new Map<number, SlotTrack>();
  /** Raw shadow slot -> preferred primary slot. */
  private readonly shadowOf = new Map<number, number>();
  /** User-muted controller slots (e.g. "Ignore Steam Deck Built-in"). */
  private readonly ignored = new Set<number>();
  /** Sticky slot for unbound solo roam — only switches on genuine above-deadzone input. */
  stickySoloSlot: number | null = null;

  private ensureListeners(): void {
    if (this.listenersInstalled) return;
    this.listenersInstalled = true;
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      const wake = (): void => { this.hwDirty = true; };
      window.addEventListener('gamepadconnected', wake);
      window.addEventListener('gamepaddisconnected', wake);
      window.addEventListener('focus', wake);
      document.addEventListener?.('visibilitychange', wake);
    }
  }

  /** Reset transient tracking (used by unit probes when swapping fake rigs). */
  reset(): void {
    this.tracks.clear();
    this.shadowOf.clear();
    this.stickySoloSlot = null;
    this.hwDirty = true;
    this.lastSweepMs = -Infinity;
    this.lastHwStamp = -1;
  }

  isIgnored(index: number): boolean { return this.ignored.has(index); }

  setIgnored(index: number, ignore: boolean): void {
    if (ignore) {
      this.ignored.add(index);
      if (this.stickySoloSlot === index) this.stickySoloSlot = null;
    } else {
      this.ignored.delete(index);
    }
  }

  ignoredSet(): ReadonlySet<number> { return this.ignored; }

  shadowPrimaryOf(index: number): number | null {
    return this.shadowOf.get(index) ?? null;
  }

  /** Fast-gated read of navigator.getGamepads() that can never permanently wedge at 0. */
  readHardwareArray(protoGetGamepads: (() => (Gamepad | null)[]) | undefined): ReadonlyArray<Gamepad | null> | null {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
    this.ensureListeners();
    const customStub = protoGetGamepads !== undefined && navigator.getGamepads !== protoGetGamepads;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!customStub && !this.hwKnownPresent && !this.hwDirty && now - this.lastZeroProbeMs < PAD_POOL_CFG.zeroProbeIntervalMs) {
      return null;
    }
    this.hwDirty = false;
    const raw = navigator.getGamepads();
    let any = false;
    for (let i = 0; i < raw.length; i++) {
      const p = raw[i];
      if (p && p.connected) { any = true; break; }
    }
    this.hwKnownPresent = any;
    if (!any) {
      this.lastZeroProbeMs = now;
      if (this.tracks.size > 0) {
        this.tracks.clear();
        this.shadowOf.clear();
        this.stickySoloSlot = null;
      }
      return null;
    }
    const maxTs = raw.reduce((m, p) => Math.max(m, p?.connected ? (p.timestamp || 0) : 0), 0);
    this.sweepHardware(raw, customStub && maxTs > 0 ? maxTs : now);
    return raw;
  }

  /** Sweep an indexed FakePad array when a test rig opts into mapping/shadow simulation. */
  sweepFakeArray(fakes: ReadonlyArray<RawPadLike | null | undefined>, nowMs: number): void {
    const asGamepads = fakes.map((f, i) => f ? ({
      axes: f.axes,
      buttons: f.buttons as unknown as readonly GamepadButton[],
      connected: f.connected ?? true,
      id: f.id ?? `fake:${i}`,
      index: i,
      mapping: (f.mapping ?? 'standard') as GamepadMappingType,
      timestamp: f.timestamp ?? 0,
      hapticActuators: [],
      vibrationActuator: null,
    } as unknown as Gamepad) : null);
    this.sweepHardware(asGamepads, nowMs);
  }

  /** Per-frame deduplication & deadzone-activity sweep (never skips when button/pad state changed). */
  private sweepHardware(pads: ReadonlyArray<Gamepad | null>, nowMs: number): void {
    let stamp = pads.length;
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (!p || !p.connected) continue;
      stamp = (((stamp * 31) ^ (i + 1) ^ buttonMaskOf(p) ^ Math.round((p.timestamp || 0) * 8)) | 0);
    }
    if (stamp === this.lastHwStamp && nowMs - this.lastSweepMs < 2) return;
    this.lastHwStamp = stamp;
    this.lastSweepMs = nowMs;

    const liveSlots: number[] = [];
    const newlyRisen: Array<{ slot: number; rise: number; isVirtual: boolean; isStandard: boolean }> = [];

    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (!p || !p.connected) {
        if (this.tracks.has(i)) {
          this.tracks.delete(i);
          this.shadowOf.delete(i);
          for (const [sh, pri] of this.shadowOf) if (pri === i) this.shadowOf.delete(sh);
          if (this.stickySoloSlot === i) this.stickySoloSlot = null;
        }
        continue;
      }
      liveSlots.push(i);
      const id = p.id || `pad:${i}`;
      let tr = this.tracks.get(i);
      if (!tr || tr.id !== id) {
        tr = { id, mask: 0, lastEdgeMs: -Infinity, lastRiseMask: 0, lastMeaningfulMs: -Infinity, soloDivergeSinceMs: -Infinity };
        this.tracks.set(i, tr);
        this.shadowOf.delete(i);
      }
      const mask = buttonMaskOf(p);
      const rise = mask & ~tr.mask;
      tr.mask = mask;
      if (rise !== 0) {
        tr.lastEdgeMs = nowMs;
        tr.lastRiseMask = rise;
        newlyRisen.push({
          slot: i,
          rise,
          isVirtual: VIRTUAL_PAD_RE.test(id),
          isStandard: p.mapping === 'standard',
        });
      }
      if (isPadMeaningfullyActive(p)) {
        tr.lastMeaningfulMs = nowMs;
      }
    }

    // 1. Pair newly-risen synchronized virtual+raw twins within shadowEdgeWindowMs.
    if (newlyRisen.length > 0 && liveSlots.length > 1) {
      for (const r of newlyRisen) {
        for (const other of liveSlots) {
          if (other === r.slot) continue;
          if (this.shadowOf.has(r.slot) || this.shadowOf.has(other)) continue;
          const po = pads[other]!;
          const to = this.tracks.get(other)!;
          if (Math.abs(nowMs - to.lastEdgeMs) > PAD_POOL_CFG.shadowEdgeWindowMs) continue;
          if ((to.lastRiseMask & r.rise) === 0) continue;
          const oVirtual = VIRTUAL_PAD_RE.test(to.id);
          const oStandard = po.mapping === 'standard';
          // Only link when one side is a virtual Steam/XInput wrapper or non-standard raw mirror of the other
          // (never merge two identical non-virtual controllers held by two friends).
          if (r.isVirtual === oVirtual && r.isStandard === oStandard) continue;
          const preferR = (r.isStandard !== oStandard) ? r.isStandard : r.isVirtual;
          const primary = preferR ? r.slot : other;
          const shadow = preferR ? other : r.slot;
          this.shadowOf.set(shadow, primary);
          if (this.stickySoloSlot === shadow) this.stickySoloSlot = primary;
        }
      }
    }

    // 2. Self-heal: if a shadow slot produces sustained meaningful input while its primary sits idle, unlink it!
    for (const [shadow, primary] of this.shadowOf) {
      const ps = pads[shadow], pp = pads[primary];
      const ts = this.tracks.get(shadow);
      if (!ps || !pp || !ts) { this.shadowOf.delete(shadow); continue; }
      const shadowActive = isPadMeaningfullyActive(ps);
      const primaryActive = isPadMeaningfullyActive(pp);
      if (shadowActive !== primaryActive) {
        if (ts.soloDivergeSinceMs < 0) ts.soloDivergeSinceMs = nowMs;
        else if (nowMs - ts.soloDivergeSinceMs >= PAD_POOL_CFG.shadowBreakDivergenceMs) {
          this.shadowOf.delete(shadow);
          ts.soloDivergeSinceMs = -Infinity;
        }
      } else {
        ts.soloDivergeSinceMs = -Infinity;
      }
    }
  }

  /** Is this hardware slot eligible for unclaimed/roaming/join reads? */
  slotEligible(index: number, exclude?: ReadonlySet<number>, includeIgnored = false): boolean {
    if (exclude?.has(index)) return false;
    if (!includeIgnored && this.ignored.has(index)) return false;
    const primary = this.shadowOf.get(index);
    if (primary !== undefined) return false;
    return true;
  }

  lastMeaningfulAt(index: number): number {
    return this.tracks.get(index)?.lastMeaningfulMs ?? -Infinity;
  }

  /** Summary of all connected controllers for the Co-op Setup UI. */
  summarize(pads: ReadonlyArray<RawPadLike | null | undefined>, nowMs: number): DetectedPadSummary[] {
    const out: DetectedPadSummary[] = [];
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (!p || p.connected === false) continue;
      const id = p.id ?? `fake:${i}`;
      const tr = this.tracks.get(i);
      const activeNow = isPadMeaningfullyActive(p)
        || (tr ? nowMs - tr.lastMeaningfulMs <= PAD_POOL_CFG.livePulseMs : false);
      out.push({
        index: i,
        id,
        shortName: formatPadShortName(id, i),
        mapping: p.mapping ?? 'standard',
        isVirtualWrapper: VIRTUAL_PAD_RE.test(id),
        isSteamDeckBuiltIn: DECK_BUILTIN_RE.test(id),
        ignored: this.ignored.has(i),
        shadowOf: this.shadowOf.get(i) ?? null,
        activeNow,
        lastMeaningfulMs: tr?.lastMeaningfulMs ?? -Infinity,
      });
    }
    return out;
  }
}

export const padPool = new PadPoolState();
