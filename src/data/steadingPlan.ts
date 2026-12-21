// Distinct yards in a steading. Positions are relative to the named clearing.
// Indices are assigned to specific fixtures by FormationPiece.anchorSlots.
export function steadingPlan(den: boolean, x: number, y: number, angle: number, span: number) {
  const seats = den
    ? [[-78, -20], [-12, -65], [73, -38], [-53, 36], [59, 19]]
    : [[-78, -57], [35, -77], [-84, 42], [78, 27], [-15, 40], [86, -49], [-23, -34], [39, 69]];
  const s = span / 100, c = Math.cos(angle) * s, d = Math.sin(angle) * s;
  return seats.map(([a, b]) => ({ x: x + c * a - d * b, y: y + d * a + c * b }));
}

export const houndReach = 86;
