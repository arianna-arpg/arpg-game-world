import { Rng } from '../core/rng';
import { encipher, RUNESCRIPT } from '../data/runescript';
import type { Seat } from '../engine/world';
import { RELIC_ART } from '../render/relicArt';
import { RELIC_COPY } from './reliquaryPresentation';

/** One finite effect on the persistent pane keeps the case and word in time
 * even when Inventory replaces their markup. Only confirmed state edges play. */
export class ReliquaryInscription {
  private owner?: Seat;
  private enabled?: boolean;
  private animation?: Animation;

  reset(): void {
    this.owner = undefined;
    this.animation?.cancel();
    this.animation = undefined;
  }

  sync(pane: HTMLElement, owner: Seat): void {
    const enabled = owner.meta.relicEnabled !== false;
    if (owner === this.owner && enabled === this.enabled) return;
    const changed = owner === this.owner;
    this.reset();
    this.owner = owner;
    this.enabled = enabled;
    if (!changed || document.hidden || !pane.getClientRects().length) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;

    const word = enabled ? RELIC_COPY.active : RELIC_COPY.inactive;
    const letters = Array.from(word);
    const rng = new Rng(crypto.getRandomValues(new Uint32Array(1))[0]);
    const { durationMs, frames, decipherFrom, decipherBy } = RELIC_ART.transition;
    const keyframes = Array.from({ length: frames + 1 }, (_, i) => {
      const t = i / frames;
      const clear = Math.floor(letters.length * Math.max(0, Math.min(1, (t - decipherFrom) / (decipherBy - decipherFrom))));
      const ink = i === 0 ? encipher(word) : letters.map((letter, n) =>
        n < clear || !/\p{L}/u.test(letter) ? letter : rng.pick(RUNESCRIPT).rune).join('');
      return {
        '--relic-cipher': JSON.stringify(ink),
        '--relic-writing': '1',
        '--relic-trace': (enabled ? 1 - t : t) * 100 + '%',
      };
    });
    const animation = pane.animate(keyframes, { duration: durationMs, id: 'reliquary-inscription' });
    this.animation = animation;
    const stop = () => animation.cancel();
    reduced.addEventListener('change', stop);
    document.addEventListener('visibilitychange', stop);
    const release = () => {
      reduced.removeEventListener('change', stop);
      document.removeEventListener('visibilitychange', stop);
      if (this.animation === animation) this.animation = undefined;
    };
    void animation.finished.then(release, release);
  }
}
