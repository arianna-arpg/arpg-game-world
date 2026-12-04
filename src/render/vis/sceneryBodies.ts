import { hash01, mix, shade, withAlpha } from './color';
import { drawCrystalFace, propSurface } from './propSurface';
import { fieldStone, knuckledBone } from './terrainProps';

type Brush = CanvasRenderingContext2D;

/** Hand-bound sheaf. Straw follows the length of the bundle and projects
 * past the cut end. The two cords pinch its silhouette. */
export function drawBoundSheaf(c: Brush, r: number, seed: number, straw: string, cord: string): void {
  c.save();
  const dark = shade(straw, -.48), lit = mix(straw, '#f5df99', .64);
  c.beginPath();
  c.moveTo(-r * .96, -r * .46);
  c.quadraticCurveTo(-r * .55, -r * .67, -r * .37, -r * .50);
  c.quadraticCurveTo(0, -r * .67, r * .39, -r * .52);
  c.lineTo(r * .84, -r * .62);
  c.quadraticCurveTo(r * 1.14, -r * .20, r * .98, r * .42);
  c.lineTo(r * .52, r * .59);
  c.quadraticCurveTo(r * .10, r * .48, -r * .15, r * .61);
  c.lineTo(-r * .75, r * .59);
  c.quadraticCurveTo(-r * 1.17, r * .44, -r * .96, -r * .46);
  c.closePath();
  const wash = c.createLinearGradient(0, -r * .65, 0, r * .61);
  wash.addColorStop(0, lit);
  wash.addColorStop(.33, straw);
  wash.addColorStop(1, dark);
  c.fillStyle = wash;
  c.fill();
  for (let i = 0; i < 54; i++) {
    const f = hash01(seed, i), y = (f - .5) * r * 1.03;
    const x = r * (-1.14 + hash01(seed + 4, i) * .51), end = r * (.76 + hash01(i, seed + 19) * .42);
    c.strokeStyle = mix(dark, lit, hash01(i, seed + 8));
    c.lineWidth = r * (.016 + hash01(i, seed + 24) * .021);
    c.beginPath();
    c.moveTo(x, y + r * (hash01(i, seed + 6) - .5) * .24);
    c.quadraticCurveTo(-r * .40, y * .84, 0, y);
    c.quadraticCurveTo(r * .39, y * .87, end, y - r * .08);
    c.stroke();
  }
  // The front cut is a foreshortened face full of stalks of uneven length.
  c.fillStyle = dark;
  c.beginPath();
  c.ellipse(r * .83, 0, r * .20, r * .53, -.09, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4, reach = Math.sqrt(hash01(seed + 34, i)), x = r * (.83 + Math.cos(a) * .20 * reach), y = r * Math.sin(a) * .52 * reach;
    c.strokeStyle = mix(straw, lit, hash01(seed + 41, i));
    c.lineWidth = r * .034;
    c.beginPath();
    c.moveTo(x - r * .045, y);
    c.lineTo(x + r * .072, y - r * .028);
    c.stroke();
  }
  for (const x of [-.48, .43]) {
    c.beginPath();
    c.moveTo(r * (x - .06), -r * .51);
    c.bezierCurveTo(r * (x + .17), -r * .34, r * (x + .12), r * .35, r * (x + .02), r * .55);
    c.strokeStyle = shade(cord, -.52);
    c.lineWidth = r * .105;
    c.stroke();
    c.strokeStyle = cord;
    c.lineWidth = r * .046;
    c.stroke();
  }
  c.restore();
}

/** A dressed headstone. Its broken arch sits in a stone shoe, with the
 * thickness showing at the chip and a shallow incised mark on the face. */
export function drawArchedMarker(c: Brush, r: number, seed: number, stone: string,
  edge: string, engraving?: string, material = 'stone'): void {
  c.save();
  c.scale(r,r);
  const shoulder = .31 + hash01(seed,7)*.12;
  const face = new Path2D();
  face.moveTo(-.61,.72); face.lineTo(-.57,-.45);
  face.quadraticCurveTo(-.52,-.89,-.18,-1.04);
  face.quadraticCurveTo(.09,-1.14,.32,-.92);
  face.lineTo(shoulder,-.79); face.lineTo(shoulder-.09,-.72);
  face.lineTo(.51,-.64); face.lineTo(.55,-.39);
  face.lineTo(.49,.17); face.lineTo(.52,.63); face.lineTo(.26,.76); face.closePath();
  c.fillStyle = mix(edge,stone,.17);
  c.save(); c.translate(.105,.07); c.fill(face); c.restore();
  c.fillStyle = propSurface(c,stone,material,1.1);
  c.fill(face);
  c.save(); c.clip(face);
  c.strokeStyle = shade(stone,.27); c.lineWidth = .04;
  c.beginPath(); c.moveTo(-.54,.46); c.lineTo(-.52,-.40);
  c.quadraticCurveTo(-.49,-.80,-.19,-.96); c.stroke();
  // A bed joint steps down across the lower stone. Chips expose its light side.
  c.beginPath(); c.moveTo(-.63,.16); c.lineTo(-.40,.24);
  c.lineTo(-.26,.20); c.lineTo(-.17,.32); c.lineTo(.16,.39);
  c.strokeStyle = edge; c.lineWidth = .035; c.stroke();
  if (engraving) {
    const cut = new Path2D();
    cut.moveTo(-.07,-.74); cut.lineTo(-.045,-.34); cut.lineTo(-.065,.095);
    cut.moveTo(-.285,-.45); cut.lineTo(.17,-.46);
    c.save(); c.translate(.035,.036);
    c.strokeStyle = shade(stone,.23); c.lineWidth = .067; c.stroke(cut); c.restore();
    c.strokeStyle = mix(engraving,edge,.38); c.lineWidth = .068; c.stroke(cut);
    c.strokeStyle = withAlpha(engraving,.70); c.lineWidth = .03;
    c.beginPath(); c.moveTo(-.20,.22); c.lineTo(.095,.22);
    c.moveTo(-.12,.28); c.lineTo(.05,.28); c.stroke();
  }
  c.restore();
  c.restore();
  fieldStone(c,-r*.05,r*.75,r*.76,r*.19,mix(stone,edge,.46),seed+42);
  fieldStone(c,r*.51,r*.81,r*.27,r*.13,mix(stone,edge,.31),seed+51);
}

/** Grain and natural bedding continue across a weather-broken standing slab. */
export function drawWeatheredStele(c: Brush, r: number, seed: number, stone: string, edge: string): void {
  const slant = (hash01(seed, 51) - .5) * r * .24;
  c.save();
  fieldStone(c, -r * .32, r * .69, r * .57, r * .29, shade(stone, -.24), seed + 3);
  c.beginPath();
  c.moveTo(-r * .49, r * .72);
  c.lineTo(-r * .58, -r * .50);
  c.lineTo(-r * .35 + slant, -r * 1.17);
  c.lineTo(-r * .04 + slant, -r * 1.28);
  c.lineTo(r * .08 + slant, -r * 1.12);
  c.lineTo(r * .26 + slant, -r * 1.16);
  c.lineTo(r * .55, -r * .66);
  c.lineTo(r * .49, -r * .28);
  c.lineTo(r * .54, -r * .16);
  c.lineTo(r * .38, r * .79);
  c.lineTo(-r * .14, r * .91);
  c.closePath();
  c.fillStyle = propSurface(c, stone, 'stone', r);
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = shade(stone, -.39);
  c.beginPath();
  c.moveTo(r * .23 + slant, -r * 1.25);
  c.lineTo(r * .21, -r * .54);
  c.lineTo(r * .28, -r * .08);
  c.lineTo(r * .11, r * .39);
  c.lineTo(r * .05, r);
  c.lineTo(r, r);
  c.lineTo(r, -r * 1.4);
  c.fill();
  for (let i = 0; i < 12; i++) {
    const y = (-1.1 + hash01(seed, i) * 2.0) * r, x = (-.70 + hash01(i, seed + 8) * .8) * r;
    c.strokeStyle = mix(stone, edge, i % 3 ? .45 : .80);
    c.lineWidth = r * (i % 4 ? .024 : .047);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + r * .24, y - r * .11);
    c.lineTo(x + r * .38, y - r * .10);
    c.lineTo(x + r * .63, y - r * .22);
    c.stroke();
  }
  c.lineWidth = r * .055;
  c.strokeStyle = shade(stone, -.62);
  c.beginPath();
  c.moveTo(-r * .59, -r * .55);
  c.lineTo(-r * .13, -r * .29);
  c.lineTo(-r * .18, -r * .08);
  c.lineTo(r * .06, r * .13);
  c.stroke();
  c.restore();
  fieldStone(c, r * .38, r * .77, r * .42, r * .23, mix(stone, edge, .19), seed + 11);
  fieldStone(c, -r * .49, r * .83, r * .32, r * .16, shade(stone, -.08), seed + 19);
  c.restore();
}

/** An obsidian outcrop has glassy broken faces and conchoidal ripples. Its
 * warm edge picks up the surrounding lava only along individual fractures. */
export function drawVolcanicGlass(c: Brush, r: number, seed: number, body: string, reflection: string): void {
  for (const [x, y, w, h, tilt, light] of [[-.54, .20, .38, .64, -.65, .10], [.48, .12, .44, .76, .43, .18],
    [-.10, -.16, .56, 1.03, -.18, .27], [.18, .47, .39, .43, .68, .14]]) {
    c.save();
    c.translate(x * r, y * r);
    c.rotate(tilt + (hash01(seed, w) - .5) * .19);
    const tone = mix(body, '#8991a8', light);
    drawCrystalFace(c, 0, 0, r * w, r * h, tone, 'stone');
    for (let j = 0; j < 3; j++) {
      const y0 = r * h * (-.16 + j * .17);
      c.beginPath();
      c.moveTo(-r * w * .75, y0);
      c.quadraticCurveTo(-r * w * .46, y0 + r * h * .14, -r * w * .21, y0 + r * h * .10);
      c.strokeStyle = mix(tone, reflection, .17 + j * .045);
      c.lineWidth = r * .028;
      c.stroke();
    }
    c.restore();
  }
}

/** A broken rib cage casts shadow on loose long bones underneath. The mound
 * form adds a second course. Each rib tapers to a broken end. */
export function drawBoneHeap(c: Brush, r: number, seed: number, bone: string, dark: string, depth: number): void {
  c.save();
  const ivory = mix(bone, '#e7d9b8', .23);
  for (let i = 0; i < 5 + depth * 2; i++) {
    const a = i * 2.4, x = Math.cos(a) * r * .59, y = Math.sin(a) * r * .40;
    c.save();
    c.translate(x, y);
    c.rotate(a * .72 + hash01(seed, i) * .67);
    knuckledBone(c, r * (.62 + hash01(seed, i + 19) * .64), mix(dark, ivory, .35 + .38 * hash01(i, seed + 12)));
    c.restore();
  }
  c.rotate((hash01(seed, 44) - .5) * .72 - .21);
  // A chain of vertebrae breaks up the backbone; intercostal gaps show ground.
  for (let i = 0; i < 6; i++) {
    const x = r * (-.69 + i * .25), y = r * (.14 - (1 - Math.abs(i - 2.5) / 3) * .24), arch = r * (.64 - .055 * Math.abs(i - 2.4));
    fieldStone(c, x, y, r * .19, r * .13, mix(dark, ivory, .65), seed + i);
    c.beginPath();
    c.moveTo(x - r * .05, y - r * .03);
    c.bezierCurveTo(x - r * .36, y - arch, x + r * .05, y - arch * 1.37, x + r * .19, y - arch * .76);
    c.quadraticCurveTo(x + r * .25, y - arch * .46, x + r * .20, y - arch * .24);
    c.bezierCurveTo(x + r * .16, y - arch * .67, x - r * .02, y - arch * 1.16, x + r * .05, y - r * .08);
    c.closePath();
    c.fillStyle = propSurface(c, ivory, 'bone', r);
    c.fill();
    c.strokeStyle = shade(dark, -.19);
    c.lineWidth = r * .037;
    c.stroke();
  }
  c.restore();
}
