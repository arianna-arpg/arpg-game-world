/** Shared Inventory presentation. Distances are in unscaled interface pixels. */
export const BUILD_PANEL_CFG = {
  firstOpenMs: 820,
  railWidth: 42,
  minRibbonPitch: 28, // Keep a compact button and its gap reachable on a low, moved pack.
  skillsWidth: 360,
  characterWidth: 320,
  passivesWidth: 760,
  /** THE CONTAINER DRAWERS (ui/containerPane.ts): a side board's page —
   *  the 5×5 case plus its return strip and hints. */
  containerWidth: 300,
  edge: 8,
  unlearnSize: 24,
  rackSeatHeight: 52,
  minWidth: 280,
};

/** Viewport coordinates in unscaled UI pixels, shared by the rail and its pages. */
export function buildRibbonSeat(inv: { left: number; right: number }, screenWidth: number, scale: number, rightward: boolean) {
  const natural = rightward ? inv.right / scale : inv.left / scale - BUILD_PANEL_CFG.railWidth;
  const left = Math.max(0, Math.min(natural, screenWidth / scale - BUILD_PANEL_CFG.railWidth));
  return { left, right: left + BUILD_PANEL_CFG.railWidth, offset: left - natural };
}

/** Keep the ribbon reachable even when a page must overlap the pack. */
export function buildPanelSeat(rail: ReturnType<typeof buildRibbonSeat>, viewport: number, rightward: boolean, width: number) {
  const spaceLeft = rail.left - BUILD_PANEL_CFG.edge;
  const spaceRight = viewport - BUILD_PANEL_CFG.edge - rail.right;
  const onRight = rightward
    ? spaceRight >= BUILD_PANEL_CFG.minWidth || spaceRight >= spaceLeft
    : spaceLeft < BUILD_PANEL_CFG.minWidth && spaceRight > spaceLeft;
  const fitted = Math.min(width, Math.max(0, onRight ? spaceRight : spaceLeft));
  return { left: onRight ? rail.right : rail.left - fitted, width: fitted };
}
