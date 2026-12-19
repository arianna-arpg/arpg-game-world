import type { QuarryTrackShape } from '../../data/worldMoments';
import { drawBeastPrint } from './beastTracks';

type Brush = CanvasRenderingContext2D;
const paths = new Map<string, Path2D>();

function path(d: string): Path2D {
  let result = paths.get(d);
  if (!result) { result = new Path2D(d); paths.set(d, result); }
  return result;
}

function fill(ctx: Brush, d: string, color: string): void {
  ctx.fillStyle = color;
  ctx.fill(path(d));
}

function line(ctx: Brush, d: string, color: string, width: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(path(d));
}

function ease(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

const split = 'M-9 -2 Q-12 -9 -6 -11 Q2 -13 10 -5 Q8 -2 0 -2 Z M-8 2 Q0 1 9 4 Q5 12 -5 11 Q-12 10 -8 2Z';
function hoof(ctx: Brush, plough: boolean, lift: number): void {
  fill(ctx, split, '#38291f');
  line(ctx, 'M-9 -4 Q-9 -11 -2 -10 Q3 -10 7 -7 M-6 10 Q3 11 8 5', '#c19a67', 1.8);
  if (!plough) return;
  line(ctx, 'M2 -7 Q-9 -12 -19 -6 M1 7 Q-12 12 -18 8', '#855d3d', 3);
  ctx.translate(-4 * lift, 0);
  fill(ctx, 'M-12 -9 l-8 -5 3 6Z M-15 8 l-7 3 6 2Z M-8 13 l-4 3 4 0Z', '#c09b70');
}

function paw(ctx: Brush, x: number, y: number, radius: number, edge: string, pad: string): void {
  ctx.fillStyle = edge;
  drawBeastPrint(ctx, x, y + .6, 0, radius);
  ctx.fillStyle = pad;
  drawBeastPrint(ctx, x + .65, y - .8, 0, radius * .92);
}

const scratch = 'M-16 -3 Q-8 -8 8 -5 M-13 1 Q-4 -4 11 -1 M-10 5 Q-2 0 9 3';
function chimera(ctx: Brush, burned: boolean, lift: number): void {
  paw(ctx, 4, -6, 7, '#c4a275', '#49332c');
  if (burned) {
    fill(ctx, 'M-19 8 Q-10 1 11 3 L5 8 Q-6 10 -19 12Z', '#362823');
    line(ctx, 'M-15 9 Q-3 4 8 5', '#ba714c', 1.8);
    ctx.translate(-4 * lift, -2 * lift);
    fill(ctx, 'M-11 4 l3 -2 3 1 -4 2Z M-18 9 l3 -2 2 1 -4 3Z M-6 10 l3 -2 1 2Z', '#e5a56b');
  } else {
    line(ctx, 'M-18 1 C-11 -5 -7 6 0 3 S9 -1 13 2', '#a39666', 2);
    ctx.translate(-4, 8); ctx.scale(.57, .48); hoof(ctx, false, lift);
  }
}

function water(ctx: Brush, deep: boolean, lift: number): void {
  if (!deep) {
    // The Knucker trails fourteen solid coils. Let the scale ridges show just beyond its flanks.
    for (const side of [-1, 1]) {
      ctx.save();ctx.scale(1, side);ctx.translate(side * 4, 14 + lift * 1.8);
      fill(ctx, 'M-13 0 Q-6 12 2 7 Q7 4 11 1 Q4 13 -4 11 Q-11 8 -13 0Z', '#527d6a');
      line(ctx, 'M-11 3 Q-4 12 3 7 Q7 5 10 2 M-6 4 Q-2 9 1 6', '#a7c7a0', 1.45);
      ctx.restore();
    }
    return;
  }
  fill(ctx, 'M-17 1 Q-3 -4 15 0 Q-3 1 -17 4Z', '#314e4c');
  for (const side of [-1, 1]) {
    ctx.save(); ctx.scale(1, side);ctx.translate(-lift * 2, 11 + lift * 6);
    fill(ctx, 'M-16 11 Q-2 9 13 0 Q5 9 -16 11Z', '#719b93');
    line(ctx, 'M-13 12 Q-5 12 2 8', '#c4dace', 1.3);ctx.restore();
  }
}

function hound(ctx: Brush, shape: QuarryTrackShape, lift: number): void {
  if (shape === 'sootPad') {
    ctx.save();ctx.translate(-lift * 4, 0);ctx.globalAlpha *= .36;
    fill(ctx, 'M8 -5 Q-4 -9 -17 -1 Q-11 -1 -16 5 Q-6 3 1 6Z', '#544658');ctx.restore();
    paw(ctx, 1, 0, 10, '#aea1b4', '#3d3540');
  } else if (shape === 'rakedPad') {
    paw(ctx, -4, 1, 8, '#a28d97', '#44363e');
    line(ctx, 'M1 -5 Q8 -10 14 -9 M4 -2 Q11 -7 17 -6 M5 2 Q13 -2 16 0', '#c6aa94', 1.6);
  } else {
    paw(ctx, 4, -6, 8, '#b4a1a2', '#473741');
    fill(ctx, 'M-18 9 Q-7 3 6 4 Q10 11 1 11 L-17 12Z', '#463840');
    line(ctx, 'M-15 10 Q-2 6 4 7 M-11 13 L1 11', '#ae9394', 1.7);
  }
}

function wendigo(ctx: Brush, gaunt: boolean): void {
  if (gaunt) {
    line(ctx, scratch, '#3a403b', 4.4);
    line(ctx, scratch, '#c5c8b0', 1.35);
    fill(ctx, 'M6 -7 l4 -3 3 3 -3 3Z M10 -2 l4 -3 3 3 -3 2Z M8 4 l4 -2 2 3 -4 2Z', '#a5ac98');
  } else {
    fill(ctx, 'M-11 3 Q-14 -5 -7 -6 L1 -3 0 3 -6 6Z', '#494e44');
    const fingers = 'M-6 -4 Q0 -12 7 -11 l2 2 M-2 -2 Q8 -7 14 -5 l1 2 M-1 1 Q9 -1 13 2 l0 2 M-3 3 Q4 7 7 6';
    line(ctx, fingers, '#41473e', 3.4);
    line(ctx, fingers, '#c1c7af', 1.5);
  }
}

function quill(ctx: Brush, x: number, y: number, angle: number, size: number): void {
  ctx.save();ctx.translate(x, y);ctx.rotate(angle);ctx.scale(size, size);
  fill(ctx, 'M-12 0 Q-6 -7 1 -5 L0 -3 5 -4 9 -2 Q5 1 1 2 L-1 1 -3 3 Q-9 5 -12 0Z', '#ccab83');
  line(ctx, 'M-13 2 Q-3 -1 10 -2', '#544c46', 1.4);
  line(ctx, 'M-7 -2 l3 1 M-3 -4 l4 2', '#795f51', 1.25);ctx.restore();
}

function wing(ctx: Brush, broken: boolean, lift: number): void {
  for (const side of [-1, 1]) {
    ctx.save();ctx.scale(broken && side === 1 ? .48 : 1, side);
    ctx.translate(-lift * 5, lift * 3);
    line(ctx, 'M10 2 Q3 12 -15 9', '#867e72', 2.6);
    line(ctx, 'M6 6 Q-2 12 -13 10', '#d4c9ad', 1.15);ctx.restore();
  }
  quill(ctx, -lift * 5, 1 + lift * 3, -.19 + lift * .38, broken ? 1 : .69);
  if (broken) quill(ctx, -7 - lift * 5, 8 + lift * 2, -.55, .58);
}

function heel(ctx: Brush, lift: number): void {
  fill(ctx, 'M-14 -6 L-8 -8 -5 -5 -6 6 -11 8 -15 5Z M-2 -6 Q3 -12 11 -9 L14 -5 14 4 9 8 2 9 -3 5Z', '#42464a');
  line(ctx, 'M-13 -5 l5 -1 M-13 4 l4 2 M0 -4 Q5 -10 11 -7 M12 3 l-4 4 -6 1', '#b3b9b5', 1.7);
  fill(ctx, 'M-11 -4 h3 v3 h-3Z M-12 2 h3 v3 h-3Z M2 -4 l3 -2 4 1 -1 2 -4 1Z M1 3 l4 -2 4 1 -1 2 -5 1Z', '#919a99');
  ctx.translate(-3 * lift, 0);
  fill(ctx, 'M-12 -6 l-4 -4 0 5Z M-13 4 l-5 -1 3 5Z M8 11 l4 1 -1 -3Z', '#a09b88');
}

/** Local +x is the measured direction of travel. The impression stays planted as loose material settles. */
export function drawQuarryTrack(ctx: Brush, shape: QuarryTrackShape, radius: number, age: number): void {
  const press = ease(age / .14), settle = ease(age / .48);
  ctx.globalAlpha *= press * ease((1 - age) / .46);
  const size = radius * (.86 + .14 * press) / 15;
  ctx.scale(size, size);
  switch (shape) {
    case 'splitHoof': case 'ploughedHoof': return hoof(ctx, shape === 'ploughedHoof', settle);
    case 'mixedSpoor': case 'emberScrape': return chimera(ctx, shape === 'emberScrape', settle);
    case 'scaleLoop': case 'waterGroove': return water(ctx, shape === 'waterGroove', settle);
    case 'sootPad': case 'rakedPad': case 'draggedPad': return hound(ctx, shape, settle);
    case 'longDigits': case 'knuckleGouge': return wendigo(ctx, shape === 'knuckleGouge');
    case 'downwash': case 'brokenQuill': return wing(ctx, shape === 'brokenQuill', settle);
    case 'ironHeel': return heel(ctx, settle);
  }
}
