// Flight is clocked even when the creature holds position. Use whole
// strokes per phrase so all joints meet at the loop seam. The shoulder
// leads the wrist, which opens the tips as the wing extends again.
export function wingBeat(phase: number | undefined, strokes: number, glide = 0) {
  if (phase === undefined) return { sweep: 0, fold: 0, tip: 0, fan: 0, bank: 0 };
  const bank = Math.sin(phase);
  // Fade the strokes into a spread-wing glide around the middle of the loop.
  const drive = 1 - glide * (.5 - .5 * Math.cos(phase)) ** 2;
  const angle = phase * strokes + .24 * bank;
  const beat = angle - .23 * Math.sin(angle);
  return {
    sweep: drive * Math.sin(beat),
    fold: drive * (.5 - .5 * Math.cos(beat - .34)) ** 2,
    tip: drive * Math.sin(beat - .82),
    fan: drive * Math.cos(beat - 1.18),
    bank,
  };
}
