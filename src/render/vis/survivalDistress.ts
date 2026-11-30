import { SURVIVAL_DISTRESS_TAIL, survivalResource } from '../../world/regions';

/** Actor-local, so moving or being carried never leaves the warning on empty ground. */
export function drawSurvivalDistress(ctx: CanvasRenderingContext2D, lastTick: Record<string, number>,
  radius: number, time: number, actorId: number): void {
  for (const id in lastTick) {
    const age = Math.max(0, time - lastTick[id]);
    if (age >= SURVIVAL_DISTRESS_TAIL) continue;
    const def = survivalResource(id);
    if (!def) continue;
    const shape = def.distress?.shape ?? 'pulse';
    const color = def.distress?.color ?? def.underflowTextColor ?? def.color;
    const phase = time * 1.45 + actorId * 0.37;
    ctx.save();
    ctx.globalAlpha *= 0.9 * (1 - age / SURVIVAL_DISTRESS_TAIL);
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = ctx.fillStyle = color;
    if (shape === 'bubbles') {
      for (let i = 0; i < 3; i++) {
        const t = (phase + i / 3) % 1;
        const x = Math.sin(t * 5 + i * 2) * radius * 0.28;
        ctx.beginPath(); ctx.arc(x, -radius * (0.6 + t * 0.95), 1.4 + t * 2, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (shape === 'claws') {
      for (let i = 0; i < 3; i++) {
        ctx.save(); ctx.rotate(i * Math.PI * 2 / 3 + 0.4);
        const reach = radius * (0.8 + 0.16 * Math.cos(phase * Math.PI * 2));
        ctx.beginPath(); ctx.moveTo(radius * 1.35, -3);
        ctx.quadraticCurveTo(reach, -5, reach - 2, 4);
        ctx.lineTo(radius * 1.25, 0); ctx.fill(); ctx.restore();
      }
    } else if (shape === 'current') {
      for (let i = 0; i < 2; i++) {
        const t = (phase + i * 0.5) % 1;
        ctx.beginPath(); ctx.ellipse(0, radius * (0.35 + t * 0.65), radius * (1.15 - t * 0.6),
          3, -0.18, 0.3 + t * 3, 4.8 + t * 3); ctx.stroke();
      }
    } else {
      ctx.beginPath(); ctx.arc(0, 0, radius * (1.12 + 0.1 * Math.sin(phase * Math.PI * 2)), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
}
