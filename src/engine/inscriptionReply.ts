// A brief, owner-scoped reply. Use stable gameplay addresses, never DOM
// references or client-provided coordinates in screen space.
import type { Seat } from './world';

export type InscriptionBlock = 'hot' | 'foe' | 'full' | 'duplicate' | 'fit' | 'capacity' | 'unbound' | 'occupied';
export type BindingAddress =
  | { flow: 'set' | 'exchange' | 'move' | 'reorder' | 'transfer'; art: string; socket: number }
  | { flow: 'lift'; art: string; socket: number; x?: number; y?: number }
  | { flow: 'recover'; uid: number; socket: number; x?: number; y?: number };

export interface InscriptionReply {
  serial: number;
  at: number;
  zone: string;
  target: BindingAddress;
  block: InscriptionBlock;
}

// Seat changes are infrequent. Replicate the latest refusal for long enough
// to survive a skipped packet. Reapplying interpolated snapshots must never
// restart the animation or resurrect an earlier failure after a retry.
export class InscriptionReplies {
  private serial = 0;
  private received = 0;
  private latest = new WeakMap<Seat, InscriptionReply>();
  private pending = new WeakMap<Seat, InscriptionReply>();

  reject(seat: Seat, at: number, zone: string, target: BindingAddress, block: InscriptionBlock) {
    const reply = { serial: ++this.serial, at, zone, target, block };
    this.latest.set(seat, reply);
    this.pending.set(seat, reply);
  }
  clear(seat: Seat) {
    this.latest.delete(seat);
    this.pending.delete(seat);
  }
  wire(seat: Seat, now: number, zone: string) {
    const r = this.latest.get(seat);
    return r && r.zone === zone && now-r.at < .85 ? r : undefined;
  }
  receive(seat: Seat, r?: InscriptionReply) {
    if (!r || r.serial <= this.received) return;
    this.received = r.serial;
    this.pending.set(seat, r);
  }
  has(seat: Seat) { return this.pending.has(seat); }
  take(seat: Seat, now: number, zone: string) {
    const r = this.pending.get(seat);
    if (!r) return;
    this.pending.delete(seat);
    if (r.zone === zone && now-r.at < .95) return r;
  }
}
