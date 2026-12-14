// ---------------------------------------------------------------------------
// FRAME BAKE GOVERNOR — shared per-render-frame millisecond ceiling across
// floor chunks, snow wash tiles, canopy slices, and tier-veil chunks so a
// diagonal camera pan never stacks 4 independent bake budgets on one frame.
// ---------------------------------------------------------------------------

const DEFAULT_FRAME_BAKE_BUDGET_MS = 6.2;

let activeFrame = false;
let spentMs = 0;
let limitMs = DEFAULT_FRAME_BAKE_BUDGET_MS;

export function beginFrameBakeBudget(budgetMs = DEFAULT_FRAME_BAKE_BUDGET_MS): void {
  activeFrame = true;
  spentMs = 0;
  limitMs = budgetMs;
}

export function endFrameBakeBudget(): void {
  activeFrame = false;
}

export function noteFrameBakeMs(ms: number): void {
  if (activeFrame && ms > 0) spentMs += ms;
}

export function frameBakeBudgetLeft(minRemainingMs = 0): boolean {
  if (!activeFrame) return true;
  return spentMs + minRemainingMs < limitMs;
}

export function frameBakeSpentMs(): number {
  return activeFrame ? spentMs : 0;
}
