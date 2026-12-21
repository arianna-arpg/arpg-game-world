/** Facing +X. Bake the body for portraits. Paint the outside of the legs
 * live so the feet can move without doubling the small shell's outline. */
export function nestYoung(c: CanvasRenderingContext2D, r: number, beetle: boolean, t = 0,
                          layer: 'body' | 'limbs' | 'both' = 'both'): void {
  const ink = '#271825', swing = t * (beetle ? 26 : 16);
  c.save();
  c.scale(r / 6.4, r / 6.4);
  c.lineCap = c.lineJoin = 'round';
  function oval(x: number, y: number, w: number, h: number, f: string, edge = 0) {
    c.beginPath(); c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fillStyle = f; c.fill();
    if (edge) { c.lineWidth = edge; c.strokeStyle = ink; c.stroke(); }
  }
  if (layer !== 'body') for (const side of [-1, 1]) {
    for (let j = -1; j <= 1; j++) {
      const q = Math.sin(swing + j * (beetle ? 3 : 1.5)) * side;
      const knee = 5 * j + 1.4 * q;
      c.beginPath();
      c.moveTo(j * 3 - 1, side * 3);
      c.lineTo(knee, (beetle ? 6 : 4) * side);
      c.lineTo(knee - 1.7 + q, (beetle ? 8 : 5.1) * side);
      c.lineWidth = beetle ? 1.85 : 1.35;
      c.strokeStyle = ink; c.stroke();
    }
    if (beetle) {
      c.beginPath(); c.moveTo(6, side); c.quadraticCurveTo(10, side, 11, side * (4 + Math.sin(swing * .41)));
      c.lineWidth = 1.35; c.strokeStyle = ink; c.stroke();
    }
  }
  if (layer !== 'limbs') {
    if (beetle) {
      oval(-2, 0, 6.8, 4.9, '#9e4828', 1.6);
      oval(4.4, 0, 3.7, 3.7, '#4d2b32', 1.4);
      for (const side of [-1, 1]) {
        oval(-2.6, 2 * side, 4.65, 1.5, side > 0 ? '#e9832b' : '#ffd068');
        oval(5.7, 1.6 * side, .94, .92, '#fff1af');
      }
      oval(-4, -2.1, 1.75, .75, '#fff1ba');
    } else {
      for (let j = 4; j >= 0; j--) {
        const x = 6 - j * 3.25, y = Math.sin(1.45 * j + .55) * 1.46, size = j ? 4.25 - .37 * j : 3.5;
        oval(x, y, size, size, j ? '#e8be7d' : '#814124', 1.25);
        if (j) oval(x + .1, y - 1, size * .67, size * .57, '#fff2c6');
        else { oval(x + 1, y - 1, .86, .87, '#ffcf6e'); oval(x + 1, y + 1.1, .75, .75, ink); }
      }
    }
  }
  c.restore();
}
