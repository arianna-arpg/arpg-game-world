/** The same shard silhouettes serve the tiny permanent scatter and the
 * close study. Keep the scatter independent of simulation randomness. */
export function paintShards(c: CanvasRenderingContext2D, ceramic: boolean, seed: number, radius: number): void {
  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  c.save();
  c.scale(radius / 52, radius / 52);
  c.lineJoin = 'round';
  const ink = ceramic ? '#28223c' : '#532223';
  const path = (d: string, fill: string | CanvasGradient, stroke?: string, width = 2) => {
    const p = new Path2D(d);
    c.fillStyle = fill;
    c.fill(p);
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p); }
  };
  const count = ceramic ? 13 : 18;
  const start = rand() * Math.PI * 2;
  for (let j = 0; j < count; j++) {
    const a = start + j * 2.4, r = 43 * Math.sqrt(j / count) + rand() * 5;
    const size = (j < 5 ? 1.29 : j < 10 ? .78 : .4) * (.76 + .42 * rand());
    c.save();
    c.translate(r * Math.cos(a), r * .73 * Math.sin(a));
    c.scale(size, size);
    c.fillStyle = '#190d2288';
    c.beginPath(); c.ellipse(2, 5, 12, 6, 0, 0, Math.PI * 2); c.fill();
    c.rotate(a + rand() * 1.4);
    const glaze = c.createLinearGradient(-10, -7, 8, 6);
    if (ceramic) {
      glaze.addColorStop(0, '#eefbff'); glaze.addColorStop(.55, '#f7eddd'); glaze.addColorStop(1, '#91a9c7');
      if (j % 4 === 1) {
        // Split sounding tongues, still pierced for suspension.
        path('M-4 -9 Q1 -13 5 -8 L6 7 L1 12 L-4 7 Z', glaze, ink);
        path('M-4 1 L6 1 L6 6 L-4 6 Z', '#245385');
        path('M-4 2 L6 2 L6 4 L-4 4 Z', '#ffcf67');
        c.beginPath(); c.arc(.5, -6, 1.9, 0, Math.PI * 2); c.fillStyle = ink; c.fill();
      } else {
        path('M-13 -3 Q-4 -11 13 -5 L9 2 L4 3 L0 9 L-8 6 Z', glaze, ink);
        path('M-12 -3 Q-4 -10 12 -5 L10 0 Q1 -4 -10 1 Z', '#215088');
        path('M-12 -3 Q-2 -10 12 -5 L11 -3 Q0 -7 -11 -1 Z', '#ffc653');
        path('M-7 5 L1 6 L0 8 Z', '#677bac');
      }
    } else {
      glaze.addColorStop(0, '#ffec78'); glaze.addColorStop(.46, '#ffa51e'); glaze.addColorStop(1, '#9d3018');
      path(j % 2 ? 'M-9 2 L-4 -7 L13 -9 L7 4 L-1 9 Z' : 'M-11 -2 L-6 -8 L12 -5 L6 7 L-6 8 Z', glaze, ink);
      path('M-7 1 L2 -3 L10 -5 L4 5 L-2 6 Z', '#ff691acf');
      path('M-7 1 L-4 -6 L10 -6 L0 -3 Z', '#ffed8a');
      path('M-3 -3 L1 -3 L-1 4 Z', '#fffcd2');
      path('M-2 6 L5 3 L4 6 Z', '#ffb722');
    }
    c.restore();
  }
  c.restore();
}

/** Viscous perimeter. Phase-coherent lobes distend, leave a little tar
 * behind and reconnect. Only the skin moves, never the ignition radius. */
export function paintPitch(c: CanvasRenderingContext2D, t: number, seed: number, radius: number): void {
  c.save();
  c.scale(radius / 54, radius / 54);
  const turn = 2 * Math.PI, phase = seed % 23;
  function boundary(a: number, size: number) {
    const r = size * (1 + .127 * Math.cos(5*a + phase + .52*Math.sin(t*.46))
      + .096*Math.sin(8*a + .34*t) + .077*Math.cos(3*a - t*.28 + phase) + .04*Math.cos(12*a + t*.52));
    return [r * Math.cos(a), .73 * r * Math.sin(a)] as const;
  }
  for (let j = 0; j < 9; j++) {
    const a = j * 2.4 + phase, r = 47 + 6 * Math.sin(j * 8.3);
    const x = Math.cos(a) * r, y = Math.sin(a) * r * .73;
    c.fillStyle = '#1d1122'; c.beginPath();
    c.ellipse(x, y, 4 + 2.4 * Math.sin(t * .37 + j), 2.6, a, 0, turn); c.fill();
  }
  const film = c.createLinearGradient(-13, -28, 9, 23);
  film.addColorStop(0, '#53435f'); film.addColorStop(.45, '#171220'); film.addColorStop(1, '#352337');
  c.beginPath();
  for (let j = 0; j < 96; j++) {
    const [x,y] = boundary(turn * j / 96, 44);
    if (j) c.lineTo(x, y); else c.moveTo(x, y);
  }
  c.closePath(); c.fillStyle = film; c.fill();
  c.strokeStyle = '#170e1e'; c.lineWidth = 3.5; c.stroke();
  c.lineCap = 'round';
  for (const a of [3.47, 4.32, 5.26, .72]) {
    c.strokeStyle = a < 1 ? '#725370' : '#9e95b5'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(...boundary(a, 40));
    for (let j = 1; j <= 7; j++) c.lineTo(...boundary(a + j * .036, 40));
    c.stroke();
  }
  for (let j = 0; j < 7; j++) {
    const x = 27 * Math.cos(2.4 * j), y = 16 * Math.sin(2.4 * j);
    const r = 1.8 + j % 3 + Math.sin(t * .78 + j * 4) * 1.2;
    c.fillStyle = '#241828'; c.beginPath(); c.arc(x, y, r, 0, turn); c.fill();
    c.strokeStyle = '#93819c'; c.beginPath(); c.arc(x, y, r * .82, 3.7, 5.05); c.stroke();
  }
  c.restore();
}
