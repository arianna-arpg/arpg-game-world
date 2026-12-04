import { hash01, mix, shade, withAlpha } from './color';
import { drawFaultSeam } from './propSurface';
import { fieldStone } from './terrainProps';
import { baked, drawGlow } from './sprites';
import { surfaceBeat, type SurfaceRhythm } from './surfaceMotion';
import { VIS_CFG } from './visConfig';
type Brush = CanvasRenderingContext2D;
type Point = {
  x: number;
  y: number;
};

/** A row of tilted bedrock plates, the black gap between them and its mineral lip. */
export function tornGround(c: Brush, p: Point, length: number, width: number, angle: number, rock: string, vein: string, seed: number, sealed = false): void {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(angle);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const u = (i - 2) * .38, taper = 1 - Math.abs(u) * .67, grain = hash01(seed, i + side + 17);
      fieldStone(c, u * length, (side * (width * .8 + length * .085) + length * (grain - .5) * .12) * taper, length * (.22 + grain * .08), length * (.10 + grain * .09) * taper, shade(rock, (i % 3 - 1) * .075), seed + i * 5 + side);
    }
  }
  drawFaultSeam(c, 0, 0, length, width, 0, sealed ? shade(rock, -.30) : mix(rock, vein, .53), seed);
  if (!sealed && width > 2) {
    for (const k of [-.43, -.18, .32]) {
      const yy = Math.sin(k * 6) * width * .16;
      c.beginPath();
      c.moveTo(length * k, yy);
      c.lineTo(length * (k + .09), yy - width * .09);
      c.strokeStyle = withAlpha(vein, .46);
      c.lineWidth = Math.max(.65, width * .064);
      c.stroke();
    }
  }
  c.restore();
}

/** Dust lifts at a stressed bank; loose pieces tumble into the open cut. */
export function faultGrains(c: Brush, p: Point, length: number, width: number, angle: number,
  color: string, time: number, seed: number, rhythm: SurfaceRhythm, falling: boolean): void {
  const age = surfaceBeat(time, seed, rhythm);
  if (age < 0) return;
  c.save();
  c.translate(p.x,p.y);
  c.rotate(angle);
  for (let i=0;i<5;i++) {
    const u = Math.max(0,(age-i*.05)/(1-i*.05));
    const side = i%2 ? -1 : 1;
    const x = (hash01(i,seed,37)-.5)*length*1.45;
    const y = side*width*(falling ? .77-.68*u*u : .9+.6*u);
    const size = (.6+hash01(i,seed,53)*1.35)*(falling ? 1-.52*u : 1);
    c.globalAlpha = Math.sin(Math.PI*u)*.87;
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x+side*u*2,y-(falling ? 0 : 4*u),size*1.3,size*.65,i+u,0,Math.PI*2);
    c.fill();
  }
  c.restore();
}

/** Earth flakes sit at the actual chase or spawn range in irregular groups. */
export function faultReach(c: Brush, p: Point, r: number, rock: string, seed: number): void {
  c.save();
  c.strokeStyle = withAlpha(rock, .62);
  c.lineWidth = 1.3;
  c.beginPath();
  for (let i = 0; i < 11; i++) {
    const a = (i + hash01(i, seed) * .65) * Math.PI * 2 / 11, cs = Math.cos(a), sn = Math.sin(a);
    const x = p.x + cs * r, y = p.y + sn * r;
    c.moveTo(x - sn * 4, y + cs * 4);
    c.lineTo(x, y);
    c.lineTo(x + cs * 2 + sn * 5, y + sn * 2 - cs * 5);
    c.moveTo(x - cs * 4, y - sn * 4);
    c.lineTo(x - cs * 6 + sn * 3, y - sn * 6 - cs * 3);
  }
  c.stroke();
  c.restore();
}

/** The reward gate stands upright, with an open interior and mineral jambs. */
export function drawCleftGate(c: Brush, p: Point, r: number, core: string, rim: string, time: number): void {
  c.save();
  c.translate(p.x, p.y);
  c.beginPath();
  c.ellipse(0, r * .44, r * .85, r * .28, -.13, 0, Math.PI * 2);
  c.fillStyle = withAlpha('#18141c', .68);
  c.fill();
  const dark = c.createLinearGradient(-r * .42, 0, r * .42, 0);
  dark.addColorStop(0, rim);
  dark.addColorStop(.23, mix(core, rim, .25));
  dark.addColorStop(.55, core);
  dark.addColorStop(1, rim);
  c.fillStyle = dark;
  c.beginPath();
  c.moveTo(-r * .59, r * .44);
  c.bezierCurveTo(-r * .44, -r * .08, -r * .48, -r * .72, r * .18, -r * 1.28);
  c.quadraticCurveTo(r * .65, -r * .54, r * .48, r * .41);
  c.closePath();
  c.fill();
  for (let i = 0; i < 5; i++) {
    const f = i / 4;
    fieldStone(c, (-.61 + f * .61) * r, (.38 - f * 1.52) * r, r * (.29 - .15 * f), r * .24, mix('#615966', rim, .22), 24 + i);
    fieldStone(c, (.50 - f * f * .23) * r, (.38 - f * 1.37) * r, r * (.20 - .10 * f), r * .19, '#5e5261', 37 + i);
  }
  // A sheet of stray light climbs the inside edge, then slips out of sight.
  const phase = (time * .38 + hash01(p.x,p.y)) % 1;
  const lift = r * phase;
  const veil = c.createLinearGradient(0,r*.33-lift,0,-r*.32-lift);
  veil.addColorStop(0,withAlpha(rim,0));
  veil.addColorStop(.54,withAlpha(rim,.65*Math.sin(Math.PI*phase)));
  veil.addColorStop(1,withAlpha(rim,0));
  c.fillStyle = veil;
  c.beginPath();
  c.moveTo(-r*.36,r*.30);
  c.bezierCurveTo(-r*.18,-r*.12,-r*.25,-r*.52,r*.15,-r*1.02);
  c.quadraticCurveTo(-r*.04,-r*.38,-r*.13,r*.16);
  c.closePath(); c.fill();
  c.strokeStyle = withAlpha(rim, .62 + .15 * Math.sin(time * 2));
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(-r * .41, r * .38);
  c.bezierCurveTo(-r * .21, -r * .40, -r * .32, -r * .55, r * .16, -r * 1.13);
  c.stroke();
  c.restore();
}

/** Exposed earth follows the recorded path, including the partial last step. */
export function faultTrail(c: Brush, trail: readonly Point[], head: Point, rock: string, vein: string): number {
  let direction = -.38;
  c.save();
  c.lineJoin = 'bevel';
  if (trail.length) {
    c.beginPath();
    c.moveTo(trail[0].x, trail[0].y);
    for (let i = 1; i < trail.length; i++)
      c.lineTo(trail[i].x, trail[i].y);
    c.lineTo(head.x, head.y);
    c.strokeStyle = shade(rock, -.59);
    c.lineWidth = 3.5;
    c.stroke();
    for (let i = 1; i <= trail.length; i++) {
      const a = trail[i - 1], b = i === trail.length ? head : trail[i];
      const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
      if (dist < 1)
        continue;
      direction = Math.atan2(dy, dx);
      const key = Math.floor(a.x * 7 + a.y * 13);
      c.save();
      c.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
      c.rotate(direction);
      // The path can be much longer than the view. Bake its unmoving banks
      // once per material and spatial variant, including on the growing tip.
      const variant = Math.floor(hash01(i, key) * 12);
      const segment = baked(`fault-bank:${rock}:${vein}:${variant}`, 24, 18, brush => {
        drawFaultSeam(brush, 0, 0, 11.5, 2.2 + variant / 8, 0, mix(rock, vein, .27), variant + 1);
        fieldStone(brush, 0, 3.6, 7.1, 3.2, rock, variant + 1);
      });
      c.drawImage(segment, -dist * .54, -9, dist * 1.08, 18);
      c.restore();
    }
  }
  c.restore();
  return direction;
}

/** A hooked, jointed crown clutches a narrow opening in the veil. The cupped
 * digits open with the field and draw inward when it collapses. */
export function breachCrown(c: Brush, p: Point, size: number, col: string, time: number, spread: number,
  phase?: keyof typeof VIS_CFG.encounterField.pulse): void {
  const pulse = phase && VIS_CFG.encounterField.pulse[phase];
  const clock = pulse ? time/pulse.period + hash01(p.x,p.y,51) : 0;
  const beat = Math.pow(.5-.5*Math.cos(clock*Math.PI*2),3);
  const flex = pulse ? pulse.flex*beat : 0;
  c.save();
  c.translate(p.x, p.y);
  c.rotate(-.48);
  c.scale(size, size);
  if (pulse) {
    c.save(); c.scale(1,1.28);
    drawGlow(c,0,0,1.32+flex,col,pulse.glow*(.12+.88*beat));
    c.restore();
  }
  const ink = mix(col, '#211424', .70), flesh = mix(col, '#784551', .58), lit = mix(col, '#e8c7ac', .53);
  c.beginPath();
  c.moveTo(-.18, 1.0);
  c.bezierCurveTo(-.60-flex, .35, -.42-flex, -.34, .09, -1.12);
  c.bezierCurveTo(.28+flex, -.56, .48+flex, .33, -.18, 1.0);
  c.closePath();
  c.fillStyle = '#1c1021';
  c.fill();
  c.strokeStyle = flesh;
  c.lineWidth = .10;
  c.stroke();
  c.beginPath();
  c.moveTo(-.12, .70);
  c.bezierCurveTo(-.28, .26, .14, -.16, .08, -.73);
  c.strokeStyle = col;
  c.lineWidth = .07+flex*.42;
  c.stroke();
  for (let i = 0; i < VIS_CFG.encounterField.crownDigits; i++) {
    const fan = i / Math.max(1, VIS_CFG.encounterField.crownDigits - 1);
    const a = -2.62 + fan * 4.18 + (fan-.5)*flex*2;
    const reach = .86 + Math.sin(i * 2.2) * .18 + spread * .30 + flex*.62;
    const curl = .13 * Math.sin(time * 1.3 + i) - flex*.76;
    c.save();
    c.rotate(a);
    c.beginPath();
    c.moveTo(-.15, -.13);
    c.bezierCurveTo(-.23, -.40, -.24, -.61, -.10, -.72);
    c.lineTo(.15 + curl, -reach);
    c.quadraticCurveTo(.15 + curl, -reach + .22, .04, -.64);
    c.quadraticCurveTo(-.04, -.43, .09, -.18);
    c.closePath();
    c.fillStyle = flesh;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = .072;
    c.stroke();
    c.beginPath();
    c.moveTo(-.15, -.29);
    c.lineTo(-.17, -.55);
    c.lineTo(-.07, -.70);
    c.strokeStyle = withAlpha(lit, .82);
    c.lineWidth = .046;
    c.stroke();
    c.beginPath();
    c.moveTo(-.10, -.70);
    c.lineTo(.15 + curl, -reach);
    c.lineTo(.035, -.69);
    c.closePath();
    c.fillStyle = lit;
    c.fill();
    c.restore();
  }
  c.restore();
}

/** Veins and recurved spurs along the field's tested boundary. */
export function breachMembrane(c: Brush, p: Point, r: number, col: string, t: number, closing: boolean): void {
  if (r < 2)
    return;
  const config = VIS_CFG.encounterField;
  const n = Math.max(8, Math.min(config.crackleMax * 2, Math.round(2 * Math.PI * r / config.crackleSpacing) * 3));
  const edge = Math.min(r * (closing ? .40 : .29), config.crackleLen * (closing ? 1.7 : 1.1)), turn = 2 * Math.PI / n;
  c.save();
  c.translate(p.x, p.y);
  c.globalAlpha = 1;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = i * turn, b = (i + 1) * turn, mid = (a + b) / 2;
    if (!i)
      c.moveTo(r, 0);
    const dip = r - edge * (.26 + .38 * hash01(i, 23) + .16 * Math.sin(t * 1.6 + i * 1.7));
    c.quadraticCurveTo(Math.cos(mid) * dip, Math.sin(mid) * dip, Math.cos(b) * r, Math.sin(b) * r);
  }
  c.closePath();
  c.strokeStyle = withAlpha(mix(col, '#653247', .55), config.glowAlpha);
  c.lineWidth = config.glowWidth;
  c.stroke();
  // Stretched tissue hangs in scallops inside the open edge. As the field
  // closes, strands pull from its boundary back towards the central wound.
  for (let i = 0; i < n; i++) {
    const a = i * turn, b = (i + 1) * turn, mid = (a + b) * .5;
    const sag = edge * (closing ? 1.65 : .72) * (0.65 + hash01(i, 71) * .72);
    const skin = new Path2D();
    skin.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    skin.quadraticCurveTo(Math.cos(mid) * (r - edge * .42), Math.sin(mid) * (r - edge * .42), Math.cos(b) * r, Math.sin(b) * r);
    skin.bezierCurveTo(Math.cos(b - .05) * (r - sag * .34), Math.sin(b - .05) * (r - sag * .34), Math.cos(mid) * (r - sag * 1.8), Math.sin(mid) * (r - sag * 1.8), Math.cos(a) * r, Math.sin(a) * r);
    c.fillStyle = withAlpha(mix(col, '#8e445e', .53), closing ? .52 : .35);
    c.fill(skin);
    if (closing && i % 2 === 0) {
      const reach = r * (.36 + .16 * hash01(i, 54));
      const strand = new Path2D();
      strand.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      strand.quadraticCurveTo(Math.cos(a + .23) * r * .63, Math.sin(a + .23) * r * .63, Math.cos(a - .07) * reach, Math.sin(a - .07) * reach);
      c.strokeStyle = withAlpha(col, .62);
      c.lineWidth = 1.4;
      c.stroke(strand);
    }
  }
  c.strokeStyle = mix(col, '#421e36', .52);
  c.lineWidth = Math.min(7, edge * .66);
  c.stroke();
  c.strokeStyle = withAlpha(closing ? '#f3d4dd' : col, .88);
  c.lineWidth = 1.25;
  c.stroke();
  for (let i = 0; i < n; i++) {
    const a = i * turn;
    c.save();
    c.rotate(a);
    c.translate(r, 0);
    c.beginPath();
    c.moveTo(-edge * .64, -edge * .36);
    c.quadraticCurveTo(edge * .15, -edge * .26, edge * .65, -edge * .83);
    c.quadraticCurveTo(edge * .52, edge * .08, -edge * .15, edge * .19);
    c.closePath();
    c.fillStyle = mix(col, '#a37781', .37);
    c.fill();
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(-edge * .44, edge * .43, -edge * 1.65, edge * .28);
    c.strokeStyle = withAlpha(col, .62);
    c.lineWidth = 1.25;
    c.stroke();
    c.restore();
  }
  c.restore();
}
