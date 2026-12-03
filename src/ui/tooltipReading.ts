/** One quiet interval for both canvas HUD and DOM tooltip readers. Input during
 * the interval moves the deadline without allocating a timer per pointer event. */
export const TOOLTIP_READING_IDLE_MS = 3000;

export class TooltipReadingIdle {
  private deadline = 0;
  private timer = 0;
  private enabled = false;
  settled = false;

  constructor(private readonly onSettled: () => void, private readonly onActivity: () => void) {}

  start(): void {
    if (this.enabled) return;
    this.enabled = true;
    this.activity();
  }

  activity(): void {
    if (!this.enabled) return;
    if (this.settled) {
      this.settled = false;
      this.onActivity();
    }
    this.deadline = performance.now() + TOOLTIP_READING_IDLE_MS;
    if (!this.timer) this.timer = window.setTimeout(this.check, TOOLTIP_READING_IDLE_MS);
  }

  private check = (): void => {
    this.timer = 0;
    const left = this.deadline - performance.now();
    if (left > 0) { this.timer = window.setTimeout(this.check, Math.ceil(left)); return; }
    this.settled = true;
    this.onSettled();
  };

  stop(): void {
    this.enabled = this.settled = false;
    window.clearTimeout(this.timer);
    this.timer = 0;
  }
}
