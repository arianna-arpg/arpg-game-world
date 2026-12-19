/** Transient HUD feedback for refused mid-combat skill presses and addled
 * slot scrambles — replacing floating refusal blurbs with direct hotbar-slot
 * recoil, diagnostic rim/badge marks, vital-orb lock pulses, and scramble arcs. */

import type { AttributeId } from '../../engine/stats';
import type { DoctrineBlock } from '../../engine/battleDoctrines';
import { drawDoctrineBlock } from './doctrineBlock';
import { drawAttributeBlock } from './attributeBlock';

export type SkillRefusalKind = 'mana' | 'life' | 'target' | 'roster' | 'bank' | 'locked';

export interface SkillRefusalStamp {
  skillId: string;
  kind: SkillRefusalKind;
  missing?: readonly AttributeId[];
  doctrine?: DoctrineBlock;
  at: number;
}

export interface SlotScrambleStamp {
  fromId: string;
  toId: string;
  at: number;
}

export const SKILL_REFUSAL_SEC = 0.42;
export const SKILL_SCRAMBLE_SEC = 0.55;
// The recoil ends normally. Leave the cause on the face a little longer.
export const refusalDuration = (missing?: readonly AttributeId[], doctrine?: DoctrineBlock) =>
  missing?.length ? 1.65 : doctrine ? 1.4 : SKILL_REFUSAL_SEC;

const REFUSAL_COLORS: Record<SkillRefusalKind, string> = {
  mana: '#5ea8ff',
  life: '#ef5a5a',
  roster: '#e58f56',
  bank: '#e4b85c',
  locked: '#d86c63',
  target: '#dcd0b4',
};

function matchesSlot(stampSkillId: string, skillId: string, hostSkillId?: string): boolean {
  return stampSkillId === skillId || (hostSkillId !== undefined && stampSkillId === hostSkillId);
}

/** Shared physical response of a control that refused an input. */
export function refusalShakeX(elapsed:number):number {
  if(elapsed<0 || elapsed>=SKILL_REFUSAL_SEC)return 0;
  const u=elapsed/SKILL_REFUSAL_SEC;
  return Math.sin(u*Math.PI*5)*(1-u)*4.5;
}

/** Horizontal recoil offset (UI px) for a refused or scrambled hotbar slot. */
export function slotRefusalShakeX(
  p: { skillRefusal?: SkillRefusalStamp; slotScramble?: SlotScrambleStamp },
  skillId: string | undefined,
  hostSkillId: string | undefined,
  time: number | undefined,
): number {
  if (time === undefined || skillId === undefined) return 0;
  const ref = p.skillRefusal;
  if (ref && matchesSlot(ref.skillId, skillId, hostSkillId)) {
    const dt = time - ref.at;
    if (dt >= 0 && dt < SKILL_REFUSAL_SEC) {
      return refusalShakeX(dt);
    }
  }
  const scr = p.slotScramble;
  if (scr) {
    const dt = time - scr.at;
    if (dt >= 0 && dt < SKILL_SCRAMBLE_SEC) {
      const isFrom = matchesSlot(scr.fromId, skillId, hostSkillId);
      const isTo = matchesSlot(scr.toId, skillId, hostSkillId);
      if (isFrom || isTo) {
        const u = dt / SKILL_SCRAMBLE_SEC;
        return Math.sin(u * Math.PI * 6) * (1 - u) * 3.5 * (isFrom ? -1 : 1);
      }
    }
  }
  return 0;
}

/** Per-kind diagnostic mark drawn directly on the refused hotbar slot. */
export function drawHotbarSlotRefusal(
  ctx: CanvasRenderingContext2D,
  refusal: SkillRefusalStamp | undefined,
  skillId: string,
  hostSkillId: string | undefined,
  x: number,
  y: number,
  slot: number,
  time: number | undefined,
): void {
  if (!refusal || time === undefined || !matchesSlot(refusal.skillId, skillId, hostSkillId)) return;
  const dt = time - refusal.at;
  const duration = refusalDuration(refusal.missing, refusal.doctrine);
  if (dt < 0 || dt >= duration) return;
  const u = dt / duration;
  if (refusal.doctrine) {
    drawDoctrineBlock(ctx, refusal.doctrine, x, y, slot, u);
    return;
  }
  if (refusal.missing?.length) {
    drawAttributeBlock(ctx, refusal.missing, x, y, slot, u);
    return;
  }
  const fade = 1 - u;
  const color = REFUSAL_COLORS[refusal.kind];

  ctx.save();
  ctx.globalAlpha *= fade * 0.92;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(x + 1, y + 1, slot - 2, slot - 2);

  switch (refusal.kind) {
    case 'mana':
    case 'life': {
      // Top reservation-seal bar + diagonal lock ticks across the slot header.
      ctx.fillStyle = color;
      ctx.fillRect(x + 3, y + 3, slot - 6, 3.5);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const tx = x + 9 + i * ((slot - 18) / 2);
        ctx.moveTo(tx - 2.5, y + 10);
        ctx.lineTo(tx + 2.5, y + 4);
      }
      ctx.stroke();
      break;
    }
    case 'roster': {
      // Hollow empty-roster ring + slash at the top-right living-count corner.
      const cx = x + slot - 9, cy = y + 10;
      const r = 7 + 3 * u;
      ctx.fillStyle = 'rgba(10,10,16,0.82)';
      ctx.beginPath();
      ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.moveTo(cx - 4.5, cy + 4.5);
      ctx.lineTo(cx + 4.5, cy - 4.5);
      ctx.stroke();
      break;
    }
    case 'bank': {
      // Empty segmented bank trough flashing along the bottom gauge lane.
      const bx0 = x + 4, bw = slot - 8, by0 = y + slot - 9;
      ctx.fillStyle = 'rgba(10,10,16,0.85)';
      ctx.fillRect(bx0, by0, bw, 5);
      ctx.lineWidth = 1.4;
      ctx.strokeRect(bx0, by0, bw, 5);
      ctx.beginPath();
      ctx.moveTo(bx0 + bw / 3, by0);
      ctx.lineTo(bx0 + bw / 3, by0 + 5);
      ctx.moveTo(bx0 + (bw * 2) / 3, by0);
      ctx.lineTo(bx0 + (bw * 2) / 3, by0 + 5);
      ctx.stroke();
      break;
    }
    case 'locked': {
      // Crossed iron shackle bars + center rivet across the slot face.
      const pad = 7;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + pad, y + pad);
      ctx.lineTo(x + slot - pad, y + slot - pad);
      ctx.moveTo(x + slot - pad, y + pad);
      ctx.lineTo(x + pad, y + slot - pad);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + slot / 2, y + slot / 2, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'target': {
      // Broken reticle corner brackets collapsing slightly inward.
      const inset = 5 + u * 3.5, arm = 6;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + inset, y + inset + arm);
      ctx.lineTo(x + inset, y + inset);
      ctx.lineTo(x + inset + arm, y + inset);
      ctx.moveTo(x + slot - inset - arm, y + inset);
      ctx.lineTo(x + slot - inset, y + inset);
      ctx.lineTo(x + slot - inset, y + inset + arm);
      ctx.moveTo(x + inset, y + slot - inset - arm);
      ctx.lineTo(x + inset, y + slot - inset);
      ctx.lineTo(x + inset + arm, y + slot - inset);
      ctx.moveTo(x + slot - inset - arm, y + slot - inset);
      ctx.lineTo(x + slot - inset, y + slot - inset);
      ctx.lineTo(x + slot - inset, y + slot - inset - arm);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

/** Expanding reservation-lock ring on the Life or Mana orb when a skill press
 *  is refused for insufficient/locked pool capacity. */
export function drawOrbRefusalPulse(
  ctx: CanvasRenderingContext2D,
  refusal: SkillRefusalStamp | undefined,
  kind: 'life' | 'mana',
  cx: number,
  cy: number,
  orbR: number,
  time: number | undefined,
): void {
  if (!refusal || refusal.kind !== kind || time === undefined) return;
  const dt = time - refusal.at;
  if (dt < 0 || dt >= SKILL_REFUSAL_SEC) return;
  const u = dt / SKILL_REFUSAL_SEC;
  const fade = 1 - u;
  const color = REFUSAL_COLORS[kind];
  const r = orbR * (0.94 + 0.18 * u);

  ctx.save();
  ctx.globalAlpha *= fade * 0.9;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6 - 1.2 * u;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const c = Math.cos(a), s = Math.sin(a);
    ctx.moveTo(cx + c * (orbR * 0.84), cy + s * (orbR * 0.84));
    ctx.lineTo(cx + c * (r + 3.5), cy + s * (r + 3.5));
  }
  ctx.stroke();
  ctx.restore();
}

/** Dizzy scramble arc leaping from the intended hotbar slot to the substituted
 *  slot when befuddled/addled scrambles a press. */
export function drawHotbarScrambleArc(
  ctx: CanvasRenderingContext2D,
  scramble: SlotScrambleStamp | undefined,
  slots: readonly { id?: string; hostId?: string; x: number; y: number }[],
  slot: number,
  time: number | undefined,
): void {
  if (!scramble || time === undefined) return;
  const dt = time - scramble.at;
  if (dt < 0 || dt >= SKILL_SCRAMBLE_SEC) return;
  const from = slots.find(s => s.id && matchesSlot(scramble.fromId, s.id, s.hostId));
  const to = slots.find(s => s.id && matchesSlot(scramble.toId, s.id, s.hostId));
  if (!from && !to) return;

  const u = dt / SKILL_SCRAMBLE_SEC;
  const fade = 1 - u;
  ctx.save();
  ctx.globalAlpha *= fade * 0.92;
  ctx.strokeStyle = '#d49cff';
  ctx.fillStyle = '#f3d6ff';

  if (from && to && from !== to) {
    const x0 = from.x, y0 = from.y - slot * 0.35;
    const x1 = to.x, y1 = to.y - slot * 0.35;
    const mx = (x0 + x1) * 0.5;
    const lift = Math.min(44, 18 + Math.abs(x1 - x0) * 0.18);
    const my = Math.min(y0, y1) - lift;

    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(mx, my, x1, y1);
    ctx.stroke();

    const t = Math.min(1, u * 1.35);
    const omt = 1 - t;
    const sx = omt * omt * x0 + 2 * omt * t * mx + t * t * x1;
    const sy = omt * omt * y0 + 2 * omt * t * my + t * t * y1;
    ctx.beginPath();
    ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  const mark = to ?? from!;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mark.x, mark.y, slot * (0.34 + 0.22 * u), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
