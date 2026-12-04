import { shade } from './color';
import { drawSkillMark } from './skillBurstVoice';

export type PillarLink = 'script' | 'recallScript' | 'refraction' | 'marionette' | 'flux' | 'filings' | 'pinch' | 'splinter' | 'reins' | 'meridian' | 'vine' | 'snapVine' | 'capacitor';

/** Coordinates run from sender to recipient. Keep the ends pinned, even for a short link. */
export function drawPillarLink(ctx: CanvasRenderingContext2D, form: PillarLink, length: number,
  age: number, color: string): void {
  const span = Math.min(length * .07, 7);
  const ink = shade(color, -.65), glint = shade(color, .62);
  ctx.lineJoin = 'round';
  if (form === 'snapVine') {
    // The jaw follows the lash and closes on the recipient as the stem goes taut.
    const jaw = Math.min(length * .19, 13), hinge = length - jaw;
    const curl = (1-age)*span*2.3, gape = jaw*(1-age)*.94;
    ctx.beginPath(); ctx.moveTo(0,0);
    ctx.bezierCurveTo(length*.30,-curl,length*.51,curl*1.6,hinge,0);
    ctx.lineWidth=2.3; ctx.strokeStyle=color; ctx.stroke();
    for (const side of [-1,1]) {
      ctx.beginPath(); ctx.moveTo(hinge,0);
      ctx.quadraticCurveTo(hinge+jaw*.44,side*gape*1.6,length,side*gape);
      ctx.lineTo(hinge+jaw*.77,side*gape*.65); ctx.lineTo(hinge+jaw*.66,side*gape*.28);
      ctx.lineTo(hinge+jaw*.54,side*gape*.62); ctx.closePath();
      ctx.fillStyle=color; ctx.fill(); ctx.strokeStyle=glint; ctx.lineWidth=.75; ctx.stroke();
    }
    return;
  }
  if (form === 'pinch') {
    // Lobes tether both poles to one waist. The collar squeezes as they meet.
    const mid = length / 2, bow = span * (2.6 - age);
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(mid * .48, side * bow, mid, 0);
      ctx.quadraticCurveTo(mid * 1.52, side * bow, length, 0);
    }
    ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(mid, 0, span * .48, span * (1.4 - age * .65), 0, 0, Math.PI * 2);
    ctx.fillStyle = ink; ctx.fill(); ctx.strokeStyle = glint; ctx.stroke();
    return;
  }
  if (form === 'splinter') {
    // The ferric halo sheds a single pointed shard, with a tapered wake.
    const tip = length * age, tail = Math.max(0, tip - span * 4.5);
    const shoulder = Math.max(tail, tip - span);
    ctx.beginPath(); ctx.moveTo(tail, 0); ctx.lineTo(shoulder, -span * .56);
    ctx.lineTo(tip, 0); ctx.lineTo(shoulder, span * .56); ctx.closePath();
    ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = glint; ctx.lineWidth = 1.2; ctx.stroke();
    return;
  }
  ctx.beginPath();
  if (form === 'reins' || form === 'flux') {
    for (const side of [-1, 1]) {
      ctx.moveTo(0, 0);
      const slack = form === 'reins' ? span * (1 + side * .52) * (1 - age) : side * span * 2;
      ctx.bezierCurveTo(length * .24, slack, length * .76, slack, length, 0);
    }
  } else if (form === 'marionette') {
    // A snapped string pulls taut at the end of its brief recoil.
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length * .48, span * Math.sin(Math.PI * age) * 1.6, length, 0);
  } else {
    ctx.moveTo(0, 0); ctx.lineTo(length, 0);
  }
  ctx.strokeStyle = ink; ctx.lineWidth = 3.6; ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = color; ctx.strokeStyle = glint; ctx.lineWidth = 1.15;

  if (form === 'script' || form === 'recallScript') {
    // A sealed, folded leaf moves from the former bearer to the new one.
    const u = form === 'recallScript' ? age * age : 1 - (1 - age) ** 2;
    ctx.translate(length * u, -span * Math.sin(Math.PI * u) * .5);
    ctx.rotate(Math.sin(Math.PI * u * 2) * .24);
    ctx.beginPath(); ctx.moveTo(-span, -span * .69); ctx.lineTo(span * .52, -span * .75);
    ctx.lineTo(span, -span * .24); ctx.lineTo(span * .8, span * .68);
    ctx.lineTo(-span, span * .54); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = ink; ctx.beginPath(); ctx.moveTo(-span * .64, -span * .23);
    ctx.lineTo(span * .3, -span * .23); ctx.moveTo(-span * .64, span * .15);
    ctx.lineTo(span * .05, span * .15); ctx.stroke();
    return;
  }
  if (form === 'refraction') {
    // A facet opens into two rays and returns to the optical axis.
    const x = length * (.22 + .56 * age), aperture = span * Math.sin(Math.PI * age);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, -aperture); ctx.lineTo(length, 0);
    ctx.lineTo(x, aperture); ctx.closePath(); ctx.stroke();
    return;
  }
  if (form === 'meridian') {
    // A calibrated horological meridian line with opposing solar disc and lunar crescent meeting mid-span.
    const uSolar = 0.16 + 0.68 * age, uLunar = 0.84 - 0.68 * age;
    ctx.beginPath();
    ctx.arc(length * uSolar, 0, span * 0.52, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(length * uLunar, 0, span * 0.56, -Math.PI * 0.65, Math.PI * 0.65);
    ctx.arc(length * uLunar - span * 0.22, 0, span * 0.44, Math.PI * 0.55, -Math.PI * 0.55, true);
    ctx.closePath();
    ctx.fillStyle = glint; ctx.fill(); ctx.stroke();
    return;
  }
  if (form === 'vine') {
    // A braided alchemical stolon runner with paired serrated leaflets budding outward along the graft.
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(length * 0.3, -span * 1.3, length * 0.7, span * 1.3, length, 0);
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
    for (const [u, dir] of [[0.28, -1], [0.52, 1], [0.76, -1]] as const) {
      if (age + 0.25 < u) continue;
      const lx = length * u, ly = dir * span * 0.45;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(dir * 0.55);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(span * 0.65, -span * 0.55, span * 1.2, 0);
      ctx.quadraticCurveTo(span * 0.65, span * 0.55, 0, 0);
      ctx.fillStyle = color; ctx.fill();
      ctx.strokeStyle = glint; ctx.lineWidth = 1.0; ctx.stroke();
      ctx.restore();
    }
    return;
  }
  if (form === 'capacitor') {
    // Twin insulated Leyden busbars funneling a captured dielectric spark-bead into the vessel.
    const rail = span * 0.42;
    ctx.beginPath();
    ctx.moveTo(0, -rail); ctx.lineTo(length, -rail);
    ctx.moveTo(0, rail); ctx.lineTo(length, rail);
    ctx.strokeStyle = color; ctx.lineWidth = 1.25; ctx.stroke();
    const beadX = length * (1 - (1 - age) ** 2);
    ctx.beginPath();
    ctx.arc(beadX, 0, span * 0.62, 0, Math.PI * 2);
    ctx.fillStyle = glint; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.3; ctx.stroke();
    return;
  }
  if (form === 'marionette' || form === 'reins') {
    for (const u of [.24, .76]) {
      const y = form === 'reins' ? 3 * u * (1 - u) * span * (1 - age)
        : 2 * u * (1 - u) * span * Math.sin(Math.PI * age) * 1.6;
      ctx.beginPath();
      if (form === 'reins') ctx.roundRect(length * u - span * .45, y - span * .42, span * .9, span * .84, span * .16);
      else ctx.arc(length * u, y, span * .4, 0, Math.PI * 2);
      ctx.fillStyle = ink; ctx.fill(); ctx.stroke();
    }
    return;
  }
  for (let i = 0; i < 4; i++) {
    const u = (age + i / 4) % 1;
    const along = form === 'flux' ? (i % 2 ? 1 - u * .5 : u * .5) : u;
    ctx.save(); ctx.translate(length * along, 0);
    if (form === 'flux') {
      ctx.rotate(i % 2 ? Math.PI : 0);
      ctx.beginPath(); ctx.moveTo(-span * .5, -span * .45); ctx.lineTo(span * .2, 0);
      ctx.lineTo(-span * .5, span * .45); ctx.stroke();
    } else drawSkillMark(ctx, 'teeth', span * .65, age);
    ctx.restore();
  }
}
