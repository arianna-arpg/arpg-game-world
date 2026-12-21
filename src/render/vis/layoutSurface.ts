/** Surface work for real layout footprints. The substrate goes in before
 * hazards, structures and regions. Edge wear uses joined exposed faces only.
 * All marks are world-addressed, including the margins of adjacent chunks. */
import type { ZoneDef } from '../../data/zones';
import type { GridWalkField } from '../../world/gridWalk';
import { hash01, mix, shade, valueNoise, withAlpha } from './color';

type Brush = CanvasRenderingContext2D;
type Bed = 'ashlar' | 'setts' | 'slate' | 'parquet' | 'deck' | 'chalk' | 'blade' | 'leaf'
  | 'stone' | 'drift' | 'scree' | 'vein' | 'strand' | 'wave' | 'sky' | 'seal';
type Life = 'bubbles' | 'pollen' | 'spores' | 'cinder' | 'pulse' | 'prism' | 'steam' | 'snow';
interface Finish { bed: Bed; tint: string; life?: Life }
const finishes: Record<string, Finish> = {
  authored: { bed: 'ashlar', tint: '#ba995f' },
  arena_court: { bed: 'seal', tint: '#c5ae86' },
  colosseum: { bed: 'chalk', tint: '#96532e' },
  labyrinth: { bed: 'ashlar', tint: '#b77942' },
  metropolis: { bed: 'setts', tint: '#8c8272' },
  district: { bed: 'setts', tint: '#7d8886' },
  districts: { bed: 'ashlar', tint: '#b59972' },
  rooms: { bed: 'parquet', tint: '#ad744c' },
  edifice: { bed: 'parquet', tint: '#ba8456' },
  bastion: { bed: 'ashlar', tint: '#748496' },
  dungeon: { bed: 'slate', tint: '#86827b' },
  ship_deck: { bed: 'deck', tint: '#b87842' },
  plains: { bed: 'blade', tint: '#a89559' },
  field: { bed: 'blade', tint: '#c0b256', life: 'pollen' },
  fields: { bed: 'blade', tint: '#ce9f4e' },
  forest: { bed: 'leaf', tint: '#98a750', life: 'pollen' },
  parkland: { bed: 'leaf', tint: '#ebacb9', life: 'pollen' },
  winding: { bed: 'leaf', tint: '#93abab' },
  thicket: { bed: 'leaf', tint: '#88bc57' },
  gallery: { bed: 'leaf', tint: '#b4b25c' },
  karst: { bed: 'stone', tint: '#afa995' },
  massif: { bed: 'stone', tint: '#a1a474' },
  needles: { bed: 'stone', tint: '#be8254' },
  switchback: { bed: 'stone', tint: '#9b978b' },
  expanse: { bed: 'drift', tint: '#bedcf2', life: 'snow' },
  dunefield: { bed: 'drift', tint: '#e5b571' },
  descent: { bed: 'stone', tint: '#7178a2' },
  lakeshore: { bed: 'scree', tint: '#e5d877', life: 'steam' },
  ventcauldron: { bed: 'scree', tint: '#eee0b0', life: 'steam' },
  spiral: { bed: 'scree', tint: '#dc7447', life: 'cinder' },
  steppes: { bed: 'scree', tint: '#d88152', life: 'cinder' },
  soulriver: { bed: 'slate', tint: '#93c0ca' },
  unmade_vault: { bed: 'seal', tint: '#bc9152' },
  flesh: { bed: 'vein', tint: '#c45265', life: 'pulse' },
  mycelia: { bed: 'vein', tint: '#ba90d8', life: 'spores' },
  harborcove: { bed: 'strand', tint: '#dbcaa6' },
  islands: { bed: 'strand', tint: '#cabc88' },
  riverland: { bed: 'strand', tint: '#c28e62' },
  lakelands: { bed: 'blade', tint: '#83b484' },
  underwater: { bed: 'wave', tint: '#6dd4d9', life: 'bubbles' },
  open_sea: { bed: 'wave', tint: '#79cbdf' },
  aether_lattice: { bed: 'sky', tint: '#9a7841' },
  aether_spires: { bed: 'sky', tint: '#aa813d', life: 'prism' },
  aether_drift: { bed: 'drift', tint: '#877db4' },
  aether_vesper: { bed: 'sky', tint: '#705b97', life: 'prism' },
  aether_bastion: { bed: 'sky', tint: '#836135' },
  cathedral: { bed: 'sky', tint: '#956127' },
  civitas: { bed: 'sky', tint: '#ab8543' },
};
const tau = Math.PI * 2;

function stroke(c: Brush, ink: string, alpha: number, width: number): void {
  c.strokeStyle = ink;
  c.globalAlpha = alpha;
  c.lineWidth = width;
  c.stroke();
}

function disc(c: Brush, ink: string, alpha: number, x: number, y: number, w: number, h: number, a = 0): void {
  c.globalAlpha = alpha;
  c.fillStyle = ink;
  c.beginPath();
  c.ellipse(x, y, w, h, a, 0, tau);
  c.fill();
}

function wash(c: Brush, tone: string, alpha: number, x: number, y: number, r: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, tone);
  g.addColorStop(1, withAlpha(tone, 0));
  c.globalAlpha = alpha;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

// A butt joint is shared by its neighbours. Staggering and chipping the
// arrises keeps the courses continuous without outlining individual slabs.
function courses(c: Brush, z: ZoneDef, f: Finish, ox: number, oy: number, size: number): void {
  const bed = f.bed, deck = bed === 'deck', wood = deck || bed === 'parquet', sky = bed === 'sky';
  const seed = z.seed ?? 0, city = bed === 'setts', vault = bed === 'seal';
  const w = wood ? (deck ? 165 : 85) : sky ? 78 : city ? 29 : bed === 'slate' ? 40 : vault ? 55 : 60;
  const h = wood ? (deck ? 18 : 14) : sky || vault ? w : city ? 16 : bed === 'slate' ? 24 : 37;
  const base = mix(z.theme.floor, f.tint, wood ? .54 : sky ? .14 : .33);
  const light = shade(base, .42), dark = shade(base, -.72);
  const worn = shade(base, wood ? -.25 : -.45), mid = shade(base, wood ? .075 : .105);
  const turn = deck || z.layoutType === 'district';
  c.save();
  if (turn) { c.transform(0, 1, 1, 0, 0, 0); [ox, oy] = [oy, ox]; }
  const cut = (i: number, j: number) => i * w + (sky || vault ? 0 :
    ((j & 1) * .5 + (hash01(i, j, seed + 3) - .5) * (wood ? .47 : .27)) * w);
  // The diamond pin projects six units above its course, plus a half stroke.
  const overhang = sky || vault ? 7 : 1;
  for (let j = Math.floor(oy / h) - 1; j <= (oy + size + overhang) / h; j++) {
    for (let i = Math.floor(ox / w) - 2; i <= (ox + size) / w + 1; i++) {
      const x = cut(i, j), y = j * h, end = cut(i + 1, j), span = end - x;
      const n = hash01(i, j, seed), chip = wood ? .6 : 1 + n * (city ? 2.4 : 4.8);
      c.fillStyle = n < .2 ? worn : n > .8 ? mid : base;
      c.globalAlpha = (wood ? .5 : sky ? .12 : .27) * (.84 + n * .29);
      c.fillRect(x + .5, y + .5, span - 1, h - 1);
      c.beginPath();
      c.moveTo(x, y + h); c.lineTo(x, y + chip); c.lineTo(x + chip, y); c.lineTo(end, y);
      stroke(c, dark, sky ? .19 : .56, city ? 1.4 : 1.15);
      c.beginPath();
      c.moveTo(x + 1.3, y + h * .68); c.lineTo(x + 1.3, y + chip + .7);
      c.lineTo(x + chip + 1, y + 1.3); c.lineTo(end - 2 - n * 6, y + 1.3);
      stroke(c, light, sky ? .55 : .14 + n * .16, .85);
      if (wood) {
        for (let k = 0; k < 3; k++) {
          const v = y + h * (.2 + k * .25), u = x + 3 + hash01(i, j + k, seed) * span * .3;
          c.beginPath(); c.moveTo(u, v);
          c.bezierCurveTo(u + span * .2, v + 4 * n, end - 24, v - 2.8, end - 3, v);
          stroke(c, k === 1 ? light : dark, k === 1 ? .12 : .38, .8);
        }
        if (deck) for (const yy of [y + 4, y + h - 4]) {
          disc(c, light, .45, x + 4, yy + .8, 1.3, 1.2);
          disc(c, dark, .9, x + 4, yy, 1.3, 1.2);
        }
        if (n < .25) disc(c, dark, .49, x + span * .6, y + h * .41, 5, 1.45);
      } else if (sky || vault) {
        c.beginPath();
        for (let k = 0; k <= 4; k++) c.lineTo(x + Math.cos(k * tau / 4) * 6, y + Math.sin(k * tau / 4) * 6);
        stroke(c, f.tint, .51, 1.2);
        disc(c, f.tint, .75, x, y, 2, 2);
      } else if (n < .11) {
        const u = x + span * (.24 + hash01(i, j, seed + 18) * .5);
        const v = h * (.26 + n * 3), dir = n < .055 ? 1 : -1;
        c.beginPath(); c.moveTo(u, y); c.lineTo(u - 4 * dir, y + v * .46);
        c.lineTo(u + dir, y + v * .54); c.lineTo(u - (3 + n * 35) * dir, y + v);
        stroke(c, dark, .48, .86);
      }
    }
  }
  c.restore();
}

// Architectural inlays belong to the paving. The floor mask cuts through
// them wherever water, a prop floor or a wall interrupts the design.
function rose(c: Brush, x: number, y: number, radius: number, f: Finish, rays: number): void {
  const chalk = f.bed === 'chalk', sky = f.bed === 'sky';
  const ink = f.tint, frost = shade(ink, .58), cut = shade(ink, -.68);
  c.save(); c.translate(x, y); c.scale(radius / 100, radius / 100);
  wash(c, ink, .12, 0, 0, 96);
  for (const r of [99, 95, 83, 80, 33, 29, 12]) {
    c.beginPath(); c.arc(0, 0, r, 0, tau);
    stroke(c, cut, .45, r === 95 ? 3.6 : 1.7);
    c.beginPath(); c.arc(0, 0, r - .9, 0, tau);
    stroke(c, sky || chalk ? frost : ink, .62, r === 95 ? 1.8 : .8);
  }
  for (let i = 0; i < rays; i++) {
    c.rotate(tau / rays);
    if (sky && i % 2 && rays === 12) {
      c.beginPath(); c.arc(0, -57, 12, -.5 * Math.PI, .5 * Math.PI);
      c.arc(0, -57, 16, .5 * Math.PI, -.5 * Math.PI, true);
      stroke(c, ink, .78, 2.3);
      continue;
    }
    const h = i % 2 ? 55 : 79;
    c.beginPath(); c.moveTo(0, -13); c.lineTo(-7, -38); c.lineTo(0, -h);
    c.lineTo(7, -38); c.closePath();
    c.fillStyle = ink; c.globalAlpha = .27; c.fill();
    stroke(c, cut, .42, 1.1);
    c.beginPath(); c.moveTo(0, -13); c.lineTo(-7, -38); c.lineTo(0, -h);
    c.fillStyle = frost; c.globalAlpha = .25; c.fill();
    c.beginPath(); c.moveTo(0, -83); c.lineTo(-3, -89); c.lineTo(0, -95); c.lineTo(3, -89); c.closePath();
    stroke(c, ink, .74, 1);
    for (let k = 0; k < 5; k++) {
      c.rotate(tau / rays / 5);
      c.beginPath(); c.moveTo(0, -94); c.lineTo(0, k === 4 ? -84 : -90);
      stroke(c, cut, .45, .8);
    }
    c.rotate(-tau / rays);
  }
  c.restore();
}

// Both ends of a strand know the same node, including across chunk seams.
// Vessels converge on a pulse, hyphae divide into a finer root mesh.
function filament(c: Brush, f: Finish, i: number, j: number, seed: number, light: string): void {
  const root = f.life === 'spores', step = 83;
  const nx = (u: number, v: number) => (u + hash01(u, v, seed + 7)) * step;
  const ny = (u: number, v: number) => (v + hash01(u, v, seed + 11)) * step;
  const x = nx(i, j), y = ny(i, j);
  const n = hash01(i, j, seed + 13);
  for (let side = 0; side < 2; side++) {
    if (hash01(i, j, seed + side + 21) < .32) continue;
    const dx = nx(i + side, j + 1 - side) - x, dy = ny(i + side, j + 1 - side) - y;
    const reach = Math.hypot(dx, dy), bend = (n - .5) * Math.min(44, reach * .5);
    c.save(); c.translate(x, y); c.rotate(Math.atan2(dy, dx));
    c.beginPath(); c.moveTo(0, 0);
    c.bezierCurveTo(reach * .35, bend * 2, reach * .65, -bend, reach, 0);
    if (root) {
      stroke(c, f.tint, .12, 4);
      stroke(c, '#d2a4ff', .63, 1.2);
      stroke(c, '#f4dbff', .52, .57);
    } else {
      // A shaded channel and a warm, narrow highlight hold the vessel
      // together against the alternating dark and light folds of the bed.
      stroke(c, '#491126', .37, 8 + n);
      stroke(c, '#aa344c', .77, 3.4 + n);
      stroke(c, '#ffad9a', .69, 1.25);
    }
    // B(.5) is the attachment on this cubic, even when the bend reverses.
    const bx = reach * .5, by = bend * .375, end = Math.max(9, Math.abs(bend) * 1.62);
    for (let k = 0; k < (root ? 3 : 2); k++) {
      const height = end * (k % 2 ? -1 : 1) + k * 3;
      c.beginPath(); c.moveTo(bx, by);
      c.quadraticCurveTo(bx + 6, by + height * .7, bx + 23 - 13 * k, by + height);
      stroke(c, root ? f.tint : '#ff8688', root ? .37 : .54, root ? .9 : 1.32);
    }
    c.restore();
  }
  wash(c, f.tint, .22, x, y, 28);
  for (let k = 0; k < 2 + n * 4; k++) {
    const u = x + Math.sin(k * 4) * k * 2.3, v = y + Math.cos(k * 4) * k * 2.3;
    disc(c, f.tint, .44, u, v, 4 - k * .5, 3.6 - k * .5);
    disc(c, light, .52, u - 1, v - 1, 1.55, .86);
  }
}

// A pocket of vegetation, mineral ribs, or a fan of old shell fragments.
// Several scales share one drift direction, with gaps between colonies.
function pocket(c: Brush, z: ZoneDef, f: Finish, x: number, y: number, n: number, a: number,
  light: string, dark: string): void {
  const bed = f.bed, id = z.layoutType, ink = f.tint;
  c.save(); c.translate(x, y);
  const wind = bed === 'drift' || bed === 'wave';
  c.rotate(wind ? (a - .5) * .26 - (bed === 'drift' ? .2 : 0) : (a - .5) * 1.2);
  const s = .56 + n * .68;
  c.scale(s, s);
  if (wind) {
    const wave = bed === 'wave', sea = id === 'open_sea';
    for (let i = 0; i < (sea ? 2 : 4); i++) {
      const v = i * (wave ? 7 : 9), u = 39 + 28 * Math.sin(i * 1.72 + a * 7);
      c.beginPath(); c.moveTo(-u, v);
      c.bezierCurveTo(-u * .35, v - 11, u * .32, v + 8, u, v - 5);
      c.bezierCurveTo(u * .4, v + 12 - i, -u * .4, v - 6, -u, v);
      c.fillStyle = i % 2 ? dark : ink;
      c.globalAlpha = wave ? .22 : .15; c.fill();
      c.beginPath(); c.moveTo(-u * .82, v - 1);
      c.bezierCurveTo(-u * .32, v - 11, u * .27, v + 8, u * .81, v - 4);
      stroke(c, light, wave ? .17 : .15, 1);
      if (!wave) disc(c, ink, .065, 0, v + 4, u * .95, 7);
    }
  } else if (bed === 'leaf' || bed === 'blade') {
    const leaf = bed === 'leaf', flower = id === 'parkland', broad = id === 'thicket' || id === 'gallery';
    wash(c, ink, .17, 0, 0, 49);
    for (let i = 0; i < (leaf ? 8 : 12); i++) {
      const u = Math.sin(i * 9 + a * 6) * (8 + 3 * i), v = Math.cos(i * 5 + n * 2) * 13;
      const h = (broad ? 15 : 9) + 5 * Math.sin(i * 2 + a), b = leaf ? h * .31 : 1.3;
      disc(c, dark, leaf ? .35 : .24, u, v, h * .48, 1.45);
      const dx = Math.sin(i * 4 + n) * h;
      c.beginPath(); c.moveTo(u, v); c.quadraticCurveTo(u + b, v - h * .63, u + dx, v - h);
      c.quadraticCurveTo(u - b * 1.5, v - h * .56, u, v);
      c.globalAlpha = .38 + .18 * a; c.fillStyle = i % 3 ? ink : light; c.fill();
      if (leaf) {
        c.beginPath(); c.moveTo(u, v); c.quadraticCurveTo(u, v - h * .6, u + dx, v - h);
        stroke(c, i % 2 ? dark : light, .49, .82);
      }
      if (!leaf) {
        c.beginPath(); c.moveTo(u, v); c.lineTo(u - h * .62, v - h * .45); c.lineTo(u + .8, v); c.lineTo(u + h * .56, v - h * .71);
        stroke(c, ink, .48, 1.18);
      }
      if (flower || (!leaf && i % 7 === 0 && a > .4)) disc(c, light, .72, u + dx, v - h, flower ? 3 : 1.3, 1.6, dx);
    }
  } else {
    const shell = bed === 'strand', mineral = bed === 'scree';
    c.scale(1, .72); wash(c, ink, .18, 0, 0, 51);
    if (!shell && bed !== 'chalk') {
      for (let i = 0; i < 3; i++) {
        const u = (i - 1) * 10, v = i * 7;
        c.beginPath(); c.moveTo(-42 + u, v); c.lineTo(-12, v - 4);
        c.lineTo(-6 + u, v - 9); c.lineTo(40 - u, v - 6);
        stroke(c, dark, .5, 3);
        stroke(c, ink, mineral ? .46 : .3, 1.25);
      }
    }
    for (let i = 0; i < 9; i++) {
      const u = Math.sin(i * 5 + n) * i * 5, v = Math.cos(i * 4 + a) * 21;
      const r = (shell || bed === 'chalk' ? .6 : 1.35) * (1.5 + (9 - i) * .6);
      c.beginPath(); c.moveTo(u - r, v); c.lineTo(u - r * .32, v - r * .78);
      c.lineTo(u + r, v - r * .2); c.lineTo(u + r * .57, v + r * .43); c.lineTo(u - r, v + r * .52);
      c.globalAlpha = .74; c.fillStyle = dark; c.fill();
      c.beginPath(); c.moveTo(u - r, v); c.lineTo(u - r * .32, v - r * .78);
      c.lineTo(u + r, v - r * .2); c.lineTo(u - r * .2, v + r * .13);
      c.globalAlpha = .53; c.fillStyle = i % 3 === 0 ? light : ink; c.fill();
    }
    if (shell && n > .52) {
      for (let j = -3; j <= 3; j++) {
        c.beginPath(); c.moveTo(-2, 0); c.lineTo(-2 + 10 * Math.sin(j * .31), -11 * Math.cos(j * .31));
        stroke(c, j % 2 ? ink : light, .66, 1.8);
      }
    }
  }
  c.restore();
}

/** Centre each inlay on a paving junction with enough uninterrupted stone.
 * Search only one joint away so adjacent bays never share a centre. */
function skyInlay(c: Brush, f: Finish, grid: GridWalkField, x: number, y: number,
  radius: number, rays: number): void {
  const cell = grid.cell;
  for (const r of [radius, radius * .68]) {
    for (const [dx, dy] of [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const u = x + dx * 78, v = y + dy * 78;
      const reach = r + 5;
      let clear = true;
      for (let j = Math.floor((v - reach) / cell); clear && j <= (v + reach) / cell; j++) {
        for (let i = Math.floor((u - reach) / cell); i <= (u + reach) / cell; i++) {
          if (grid.kindAt((i + .5) * cell, (j + .5) * cell) !== 'ground') {
            clear = false;
            break;
          }
        }
      }
      if (clear) {
        rose(c, u, v, r, f, rays);
        return;
      }
    }
  }
}

export function paintLayoutSurface(c: Brush, z: ZoneDef, grid: GridWalkField | null,
  ox: number, oy: number, size: number, hasBed = false): void {
  const id = z.layoutType, f = id && finishes[id];
  if (!f) return;
  const seed = z.seed ?? 0, bed = f.bed;
  c.save(); c.translate(-ox, -oy);
  if (['ashlar', 'setts', 'slate', 'seal', 'parquet', 'sky', 'deck'].includes(bed)) {
    // Riddle masonry and the Aether shelf own their surface. Preserve
    // the independent vault seal and embedded emblems without a second tile grid.
    if (!hasBed || (bed !== 'seal' && bed !== 'sky')) courses(c, z, f, ox, oy, size);
  } else if (!hasBed || bed === 'vein') {
    const step = bed === 'vein' ? 83 : bed === 'wave' ? 102 : bed === 'drift' ? 111 : bed === 'blade' ? 76 : 88;
    const dark = shade(mix(z.theme.floor, f.tint, .4), -.7), light = shade(f.tint, .43);
    // More weight along banks and hollows, less in the clearings. Address
    // the halo from world coordinates even on negative boundless chunks.
    const pad = bed === 'vein' ? 232 : 112;
    for (let j = Math.floor((oy - pad) / step); j <= (oy + size + pad) / step; j++) {
      for (let i = Math.floor((ox - pad) / step); i <= (ox + size + pad) / step; i++) {
        const x = (i + hash01(i, j, seed + 7)) * step, y = (j + hash01(i, j, seed + 11)) * step;
        const a = hash01(i, j, seed + 23), n = hash01(i, j, seed + 17);
        if (bed !== 'vein' && (x < ox - 100 || y < oy - 100 || x > ox + size + 100 || y > oy + size + 100)) continue;
        if (n + valueNoise(x / 184, y / 159, seed) * .9 < .76) continue;
        if (bed === 'vein') filament(c, f, i, j, seed, light);
        else pocket(c, z, f, x, y, n, a, light, dark);
      }
    }
  }
  const { w, h } = z.size;
  if (id === 'colosseum' || bed === 'seal') {
    const r = Math.min(w, h) * (id === 'colosseum' ? .206 : id === 'arena_court' ? .26 : .138);
    if (Math.abs(ox + size / 2 - w / 2) < r + size / 2 + 4 && Math.abs(oy + size / 2 - h / 2) < r + size / 2 + 4)
      rose(c, w / 2, h / 2, r, f, id === 'unmade_vault' ? 12 : 16);
  }
  if (bed === 'sky' && grid) {
    const step = id === 'civitas' ? 390 : 468;
    const start = (v: number) => Math.ceil((v - 165) / step) * step;
    const rays = id === 'aether_vesper' ? 12 : id === 'cathedral' ? 16 : id === 'aether_lattice' ? 4 : 8;
    for (let y = start(oy); y < oy + size + 165; y += step)
      for (let x = start(ox); x < ox + size + 165; x += step)
        skyInlay(c, f, grid, x, y, id === 'aether_bastion' ? 78 : 54, rays);
  }
  c.restore();
}

// Trim follows the actual exposed edges. Long runs share a cornice, ends
// take a return. No line where two cells meet except for a capstone joint.
export function paintLayoutEdges(c: Brush, z: ZoneDef, grid: GridWalkField, ox: number, oy: number, size: number): void {
  const id = z.layoutType, f = id && finishes[id];
  if (!f) return;
  const fort = ['ashlar', 'slate', 'parquet', 'setts', 'seal', 'chalk', 'deck', 'sky'].includes(f.bed);
  const trim = id === 'edifice' || id === 'cathedral' || id === 'district';
  const shore = id === 'lakeshore' || id === 'lakelands' || id === 'harborcove';
  if (!fort && !shore) return;
  const d = grid.cell, seed = z.seed ?? 0;
  const at = (i: number, j: number) => grid.kindAt((i + .5) * d, (j + .5) * d);
  const dark = shade(f.tint, -.74), pale = shade(f.tint, .44);
  c.save(); c.translate(-ox, -oy);
  for (let j = Math.max(0, Math.floor(oy / d) - 1); j < Math.min(grid.rows, (oy + size) / d + 1); j++) {
    for (let i = Math.max(0, Math.floor(ox / d) - 1); i < Math.min(grid.cols, (ox + size) / d + 1); i++) {
      const kind = at(i, j);
      const footing = trim && kind === 'ground';
      const bank = shore && kind === 'ground';
      const wall = kind === 'wall' && (id === 'authored' || id === 'labyrinth' || f.bed === 'deck');
      if (!footing && !bank && !wall) continue;
      const x = i * d, y = j * d, n = hash01(i, j, seed);
      if (kind === 'wall' && f.bed === 'deck') {
        // Beyond the gunwale is the dark side of the hull.
        c.fillStyle = '#0a1b23'; c.globalAlpha = .91; c.fillRect(x, y, d, d);
        if (n > .7) disc(c, '#417584', .31, x + d / 2, y + d * n, 11, .86, .15 - n * .3);
      }
      for (let a = 0; a < 4; a++) {
        const next = at(i + (a === 1 ? 1 : a === 3 ? -1 : 0), j + (a === 0 ? -1 : a === 2 ? 1 : 0));
        if (footing ? !(next === 'manor_wall' || next === 'tenement_wall' || next === 'cathedral_wall')
          : bank ? !(next === 'sulphur_shelf' || next === 'mere_shore' || next === 'water' || next === 'deep_water')
          : next !== 'ground') continue;
        c.save(); c.translate(x + d / 2, y + d / 2); c.rotate(a * tau / 4); c.translate(-d / 2, -d / 2);
        if (bank) {
          if (next === 'sulphur_shelf') {
            // Mineral crust bridges soil and flooded bank. Keep the bright
            // warning lip on the separate, impassable boiling deep intact.
            for (let k = 0; k < 8; k++) {
              const r = hash01(i * 29 + k, j, seed + a), u = (k + .25 + r * .5) * d / 8;
              const v = (r - .62) * 5, b = d * (.14 + .13 * r);
              disc(c, '#75804a', .79, u, v - 1.7, b, b * .68, r - .5);
              disc(c, '#c49d5e', .89, u, v + 1.2, b, b * .64, r - .5);
              disc(c, '#e8c56e', .74, u, v + 1.3, b * .85, b * .42, r - .5);
              disc(c, '#f2e5ab', .8, u - b * .2, v, b * .49, .91, r - .5);
            }
          }
          for (let k = 0; k < 6; k++) {
            const r = hash01(i * 19 + k, j, seed + a), u = (k + .5) * d / 6;
            const v = r * 8 + 3, b = 1.4 + r * 3.2;
            disc(c, dark, .36, u, v + 1.5, b, b * .71, n);
            disc(c, f.tint, .31, u, v, b, b * .63, n);
            disc(c, pale, .49, u, v - 1, b * .67, .72, n * .4);
          }
        } else {
          const b = footing ? 4 : 8;
          c.globalAlpha = .54; c.fillStyle = dark; c.fillRect(0, 0, d, b + 1.2);
          c.globalAlpha = .32 + .2 * n; c.fillStyle = f.tint; c.fillRect(0, 1, d, b - 1);
          c.globalAlpha = a === 0 || a === 3 ? .6 : .33; c.fillStyle = pale;
          c.fillRect(0, 1, d, .96);
          if (!footing) {
            c.fillRect(1, 2, .8, b - 2);
            c.fillStyle = dark; c.globalAlpha = .62; c.fillRect(0, 1, 1, b - 1);
            if (f.bed === 'deck' || (i + j) % 3 === 0)
              disc(c, pale, .65, d / 2, b * .55, 1.35, 1.35);
          }
        }
        c.restore();
      }
    }
  }
  c.restore();
}

/** A sparse moving glint pass. Four seconds per cycle, keyed to the simulation
 * clock. Only visible patches are visited. Water, spans and ground are tested
 * against the current grid so the moving marks cannot light up a missing tile. */
export function drawLayoutMotion(c: Brush, z: ZoneDef, grid: GridWalkField | null,
  ox: number, oy: number, w: number, h: number, seconds: number): void {
  const f = z.layoutType && finishes[z.layoutType];
  if (!f || !f.life) return;
  const life = f.life, seed = z.seed ?? 0;
  const step = life === 'pulse' ? 83 : 114;
  const light = shade(f.tint, .45);
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let j = Math.floor((oy - 64) / step); j <= (oy + h + 64) / step; j++) {
    for (let i = Math.floor((ox - 64) / step); i <= (ox + w + 64) / step; i++) {
      const a = hash01(i, j, seed + 7), b = hash01(i, j, seed + 11);
      const t = (seconds * .25 + hash01(i, j, seed + 39)) % 1;
      const u = Math.sin(t * Math.PI), glow = u * u;
      let x = (i + a) * step, y = (j + b) * step;
      if (life === 'snow' || life === 'pollen') {
        x += t * 31; y += 5 * Math.sin(t * tau) + t * 11;
      } else if (life !== 'pulse' && life !== 'prism') {
        x += 5 * Math.sin(t * tau + a * 5); y -= t * (36 + 18 * b);
      }
      const kind = grid?.kindAt(x, y);
      if (grid && kind !== (life === 'bubbles' ? 'deep_water' : 'ground')) continue;
      if (life === 'bubbles') {
        for (let k = 0; k < 3; k++) {
          const r = 3.7 - k;
          c.beginPath(); c.arc(x + k * 4, y + k * 8, r, -.8, 4.9);
          stroke(c, light, glow * .4, .9);
          disc(c, light, glow * .62, x + k * 4 - 1, y + k * 8 - r, 1, .85);
        }
      } else if (life === 'pulse') {
        if (hash01(i, j, seed + 17) + valueNoise(x / 184, y / 159, seed) * .9 >= .76)
          wash(c, f.tint, .22 * glow, x, y, 21);
      } else if (life === 'steam') {
        for (let k = 0; k < 3; k++) wash(c, light, .07 * glow, x + k * 5, y - 7 * k, 8 + 7 * k);
      } else if (life === 'prism') {
        disc(c, light, glow * .68, x, y, 1.05, u * 6);
        disc(c, light, glow * .62, x, y, u * 4, .95);
      } else {
        disc(c, light, glow * .6, x, y, 1.85, .95, life === 'cinder' ? 1.3 : t * tau);
        if (life !== 'snow') wash(c, f.tint, .23 * glow, x, y, 6.5);
      }
    }
  }
  c.restore();
}
