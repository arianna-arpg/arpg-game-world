import { hash01, mix, shade, withAlpha } from './color';
import { propSurface } from './propSurface';
type Brush = CanvasRenderingContext2D;

const fieldStonePx = new Float64Array(8);
const fieldStonePy = new Float64Array(8);
const FIELD_STONE_COS = Float64Array.from({ length: 8 }, (_, i) => Math.cos((i + 0.32) * Math.PI * 2 / 8));
const FIELD_STONE_SIN = Float64Array.from({ length: 8 }, (_, i) => Math.sin((i + 0.32) * Math.PI * 2 / 8));

/** A cleaved stone with a rough crown and a shadowed shear face. */
export function fieldStone(c: Brush, x: number, y: number, w: number, h: number, tone: string, seed = 1): void {
  c.save();
  c.translate(x, y);
  const n = 8;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const k = 0.80 + 0.20 * hash01(seed, i);
    const px = FIELD_STONE_COS[i] * w * k;
    const py = FIELD_STONE_SIN[i] * h * k;
    fieldStonePx[i] = px;
    fieldStonePy[i] = py;
    if (i) c.lineTo(px, py);
    else c.moveTo(px, py);
  }
  c.closePath();
  c.fillStyle = propSurface(c, tone, 'stone', w);
  c.fill();
  // Large connected planes keep the grain subordinate to the silhouette.
  const ridgeX = -w * 0.18, ridgeY = -h * 0.18;
  for (const [index, count, ink] of [[0, 3, shade(tone, -0.30)], [3, 2, shade(tone, -0.12)], [5, 2, shade(tone, 0.18)]] as const) {
    c.beginPath();
    c.moveTo(ridgeX, ridgeY);
    for (let j = 0; j <= count; j++) {
      const idx = (index + j) & 7;
      c.lineTo(fieldStonePx[idx], fieldStonePy[idx]);
    }
    c.closePath();
    c.fillStyle = withAlpha(ink, 0.83);
    c.fill();
  }
  c.beginPath();
  c.moveTo(fieldStonePx[4], fieldStonePy[4]);
  c.lineTo(fieldStonePx[5], fieldStonePy[5]);
  c.lineTo(fieldStonePx[6], fieldStonePy[6]);
  c.strokeStyle = withAlpha(shade(tone, 0.33), 0.78);
  c.lineWidth = Math.max(0.55, w * 0.055);
  c.stroke();
  if (w >= 5) {
    // Mineral streaks run across one plane and stop at its cleaved edge.
    c.strokeStyle = withAlpha(shade(tone, -.48), .55);
    c.lineWidth = Math.max(.52, w * .036);
    c.beginPath();
    c.moveTo(-w * .45, -h * .24);
    c.lineTo(-w * .18, -h * .10);
    c.lineTo(-w * .05, -h * .13);
    c.lineTo(w * .11, h * .01);
    c.stroke();
    for (let i = 0; i < 5; i++) {
      const px = (hash01(seed, i + 37) - .5) * w * 1.02, py = (hash01(seed, i + 48) - .5) * h * .71;
      c.fillStyle = withAlpha(i % 2 ? shade(tone, .37) : shade(tone, -.33), .68);
      c.fillRect(px, py, Math.max(.5, w * .083), Math.max(.42, h * .055));
    }
  }
  c.restore();
}

/** Bark in ridges, broken cambium and irregular end grain. The same timber
 * can be freshly felled, hollow, or carrying a moss saddle. */
export function fallenTimber(c: Brush, half: number, r: number, bark: string, seed: number, moss?: string, hollow = false, material = 'wood'): void {
  c.save();
  const end = half - r * 0.34;
  c.beginPath();
  c.moveTo(-half, -r * 0.59);
  c.quadraticCurveTo(-half + r * 0.36, -r * 1.02, -half * 0.3, -r * 0.91);
  c.lineTo(half * 0.30, -r * 1.04);
  c.lineTo(end, -r * 0.86);
  c.lineTo(half, r * 0.38);
  c.quadraticCurveTo(end, r * 1.05, 0, r * 0.94);
  c.lineTo(-half + r * 0.18, r * 0.89);
  c.lineTo(-half - r * 0.16, r * 0.63);
  c.lineTo(-half + r * 0.11, r * 0.38);
  c.closePath();
  c.fillStyle = propSurface(c, bark, material, half);
  c.fill();
  c.save();
  c.clip();
  const wash = c.createLinearGradient(0, -r, 0, r);
  wash.addColorStop(0, withAlpha(shade(bark, 0.42), 0.77));
  wash.addColorStop(.46, withAlpha(bark, 0));
  wash.addColorStop(1, withAlpha('#1c1715', 0.86));
  c.fillStyle = wash;
  c.fillRect(-half - r, -r * 1.1, half * 2 + r * 2, r * 2.2);
  for (let i = 0; i < 9; i++) {
    const y = (i / 8 * 1.8 - .86) * r, start = -half + hash01(seed, i) * half * .46, stop = end - half * hash01(i, seed + 17) * .28;
    const bend = (hash01(seed + 7, i) - .5) * r * .5;
    c.beginPath();
    c.moveTo(start, y);
    c.bezierCurveTo(-half * .25, y + bend, half * .34, y - bend, stop, y + r * .04);
    c.strokeStyle = withAlpha(i % 3 ? shade(bark, -.55) : shade(bark, .38), .74);
    c.lineWidth = Math.max(.48, r * (i % 3 ? .09 : .115));
    c.stroke();
  }
  if (moss)
    for (let i = 0; i < 16; i++) {
      const x = half * (-.9 + hash01(seed, i + 35) * 1.03), y = r * (-.76 + hash01(seed, i + 51) * .55);
      c.fillStyle = i % 4 ? moss : shade(moss, .24);
      c.beginPath();
      c.ellipse(x, y, r * (.12 + hash01(seed, i + 19) * .28), r * .15, -.2, 0, Math.PI * 2);
      c.fill();
    }
  c.restore();
  c.save();
  c.translate(end, 0);
  c.scale(.38, 1);
  c.fillStyle = shade(bark, -.38);
  c.beginPath();
  c.ellipse(0, 0, r, r * .96, 0, 0, Math.PI * 2);
  c.fill();
  const cut = mix(bark, material === 'stone' ? '#bab8ac' : '#e5b978', .66);
  c.fillStyle = hollow ? shade(bark, -.70) : cut;
  c.beginPath();
  c.ellipse(r * .05, -r * .03, r * .82, r * .80, .12, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = hollow ? shade(bark, .17) : mix(bark, cut, .32);
  c.lineWidth = r * .10;
  for (const k of (hollow ? [.69] : [.35, .60, .79])) {
    c.beginPath();
    c.ellipse(r * .05, -r * .04, r * k, r * k * .91, .17, -1.15, 4.46);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(-r * .48, r * .6);
  c.lineTo(-r * .18, r * .17);
  c.lineTo(r * .02, r * .08);
  c.stroke();
  c.restore();
  c.restore();
}

/** Cylindrical field props use an exposed end to distinguish folded cloth from fluted masonry. */
export function fallenRoll(c: Brush, r: number, body: string, detail: string, cloth: boolean): void {
  const half = r * 1.48, h = r * .57;
  c.save();
  c.beginPath();
  c.roundRect(-half, -h, half * 2, h * 2, h * .36);
  c.fillStyle = propSurface(c, body, cloth ? 'cloth' : 'stone', half);
  c.fill();
  c.strokeStyle = shade(body, -.45);
  c.lineWidth = r * .08;
  c.stroke();
  if (cloth) {
    for (const x of [-.65, .61]) {
      c.fillStyle = shade(detail, -.28);
      c.fillRect(x * half - h * .14, -h, h * .28, h * 2);
      c.fillStyle = detail;
      c.fillRect(x * half - h * .16, -h * .24, h * .34, h * .38);
    }
  }
  else {
    for (let j = 0; j < 3; j++) {
      const y = (j - 1) * h * .54;
      c.strokeStyle = shade(body, -.25);
      c.lineWidth = h * .17;
      c.beginPath();
      c.moveTo(-half * .89, y);
      c.lineTo(half * .81, y);
      c.stroke();
    }
  }
  c.translate(half, 0);
  c.scale(.43, 1);
  c.fillStyle = shade(body, .17);
  c.beginPath();
  c.ellipse(0, 0, h, h * .99, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = shade(body, -.39);
  c.lineWidth = h * .11;
  c.stroke();
  c.beginPath();
  if (cloth) {
    for (let j = 0; j < 24; j++) {
      const a = j * .4, k = h * (.12 + j * .023);
      if (j)
        c.lineTo(Math.cos(a) * k, Math.sin(a) * k);
      else
        c.moveTo(k, 0);
    }
  }
  else {
    c.moveTo(-h * .74, h * .44);
    c.lineTo(-h * .20, h * .05);
    c.lineTo(h * .09, h * .07);
    c.lineTo(h * .47, -h * .50);
  }
  c.stroke();
  c.restore();
}

/** A stump with flared roots, a torn sapwood lip and, optionally, a rotten hollow. */
export function rootedStump(c: Brush, r: number, bark: string, seed: number, hollow?: {
  heart: string;
  fungus: string;
}): void {
  const lip = mix(bark, '#dbc096', .60);
  c.save();
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + hash01(seed, i) * .37;
    c.save();
    c.rotate(a);
    c.beginPath();
    c.moveTo(r * .25, -r * .35);
    c.quadraticCurveTo(r * .72, -r * .19, r * (1.02 + hash01(i, seed + 2) * .23), r * .08);
    c.lineTo(r * .83, r * .16);
    c.lineTo(r * .47, r * .32);
    c.closePath();
    c.fillStyle = shade(bark, i % 2 ? -.20 : -.32);
    c.fill();
    c.restore();
  }
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, d = r * (.71 + .14 * hash01(i, seed));
    const x = Math.cos(a) * d, y = Math.sin(a) * d * .83;
    if (i)
      c.lineTo(x, y);
    else
      c.moveTo(x, y);
  }
  c.closePath();
  c.fillStyle = propSurface(c, bark, 'wood', r);
  c.fill();
  c.strokeStyle = shade(bark, -.40);
  c.lineWidth = r * .10;
  c.stroke();
  c.save();
  c.translate(-r * .03, -r * .19);
  c.beginPath();
  c.ellipse(0, 0, r * .68, r * .48, -.16, 0, Math.PI * 2);
  c.fillStyle = lip;
  c.fill();
  if (hollow) {
    c.beginPath();
    c.ellipse(r * .02, r * .035, r * .51, r * .34, -.2, 0, Math.PI * 2);
    c.fillStyle = hollow.heart;
    c.fill();
    c.beginPath();
    c.ellipse(r * .10, r * .05, r * .35, r * .22, -.24, 0, Math.PI * 2);
    c.fillStyle = shade(hollow.heart, -.53);
    c.fill();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI * .25, x = Math.cos(a) * r * .61, y = Math.sin(a) * r * .44;
      c.beginPath();
      c.moveTo(x - r * .065, y + r * .05);
      c.lineTo(x - r * .09, y - r * (.16 + hash01(i, seed) * .15));
      c.lineTo(x + r * .055, y);
      c.closePath();
      c.fillStyle = i % 3 ? shade(bark, .10) : lip;
      c.fill();
    }
  }
  else {
    c.strokeStyle = withAlpha(bark, .65);
    c.lineWidth = Math.max(.65, r * .045);
    for (const k of [.22, .39, .53]) {
      c.beginPath();
      c.ellipse(-r * .05, 0, r * k, r * k * .69, -.12, .12, 6.16);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(r * .10, r * .05);
    c.lineTo(r * .28, r * .10);
    c.lineTo(r * .49, r * .31);
    c.stroke();
  }
  c.restore();
  if (hollow)
    for (let i = 0; i < 3; i++) {
      const x = r * (i === 1 ? .61 : -.53), y = r * (i === 0 ? .35 : i === 1 ? .12 : .08), w = r * (i === 2 ? .21 : .32);
      c.beginPath();
      c.ellipse(x, y, w, w * .48, -.21, 0, Math.PI * 2);
      c.fillStyle = mix(hollow.fungus, lip, .48);
      c.fill();
      c.beginPath();
      c.ellipse(x, y - w * .13, w * .85, w * .39, -.21, 0, Math.PI * 2);
      c.fillStyle = shade(hollow.fungus, -.14);
      c.fill();
    }
  c.restore();
}

/** A knuckled bone with a tapered shaft, drawn along the local X axis. */
export function knuckledBone(c: CanvasRenderingContext2D, length: number, color: string): void {
  c.save();
  c.scale(length, length);
  c.beginPath();
  c.moveTo(-.49, -.075);
  c.quadraticCurveTo(-.52, -.23, -.36, -.16);
  c.quadraticCurveTo(-.26, -.07, -.14, -.06);
  c.quadraticCurveTo(.16, -.04, .31, -.11);
  c.quadraticCurveTo(.50, -.23, .47, -.05);
  c.quadraticCurveTo(.58, .11, .42, .13);
  c.quadraticCurveTo(.32, .21, .26, .09);
  c.quadraticCurveTo(-.04, .035, -.33, .10);
  c.quadraticCurveTo(-.51, .23, -.48, .07);
  c.quadraticCurveTo(-.56, .02, -.49, -.075);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.lineWidth = .045;
  c.strokeStyle = shade(color, -.48);
  c.stroke();
  c.beginPath();
  c.moveTo(-.33, -.074);
  c.quadraticCurveTo(0, -.042, .24, -.064);
  c.strokeStyle = shade(color, .32);
  c.lineWidth = .042;
  c.stroke();
  c.restore();
}
