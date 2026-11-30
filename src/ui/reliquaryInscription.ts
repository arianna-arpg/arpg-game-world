import { Rng } from '../core/rng';
import { encipher, RUNESCRIPT } from '../data/runescript';
import type { Seat } from '../engine/world';
import { RELIC_ART } from '../render/relicArt';
import { RELIC_COPY } from './reliquaryPresentation';

/** Copy the last visible rotation through a markup refresh. Dormant rings
 * hold that angle; rotating rings resume there with their authored period. */
export function retainReliquaryRingAngles(pane: HTMLElement): () => void {
  const selector = '.relic-rune-band';
  const turns = Array.from(pane.querySelectorAll<SVGSVGElement>(selector), band =>
    band.getAnimations()[0]?.effect?.getComputedTiming().progress ?? parseFloat(band.style.getPropertyValue('--relic-ring-rest')));
  return () => pane.querySelectorAll<SVGSVGElement>(selector).forEach((band, i) => {
    const turn = turns[i], spec = RELIC_ART.ambience.bands[i];
    if (!Number.isFinite(turn) || !spec) return;
    band.style.setProperty('--relic-ring-rest', turn + 'turn');
    band.style.setProperty('--relic-phase', -(spec.reverse ? 1 - turn : turn) * spec.seconds + 's');
  });
}

/** The word and the cabinet run at their own pace on the persistent pane.
 * Inventory can replace either one's markup during a confirmed state change. */
export class ReliquaryInscription {
  private owner?: Seat;
  private enabled?: boolean;
  private animation?: Animation;
  private casePower?: Animation;

  reset(): void {
    this.owner = undefined;
    this.animation?.cancel();
    this.animation = undefined;
    this.casePower?.cancel();
    this.casePower = undefined;
  }

  sync(pane: HTMLElement, owner: Seat): void {
    const enabled = owner.meta.relicEnabled !== false;
    if (owner === this.owner && enabled === this.enabled) return;
    const changed = owner === this.owner;
    const previousPower = this.casePower
      ? Number(getComputedStyle(pane).getPropertyValue('--relic-case-power'))
      : Number(this.enabled === true);
    this.reset();
    this.owner = owner;
    this.enabled = enabled;
    if (!changed || document.hidden || !pane.getClientRects().length) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;

    const word = enabled ? RELIC_COPY.active : RELIC_COPY.inactive;
    const letters = Array.from(word);
    const rng = new Rng(crypto.getRandomValues(new Uint32Array(1))[0]);
    const { durationMs, frames, decipherFrom, decipherBy, caseRiseMs, caseFallMs, caseEasing } = RELIC_ART.transition;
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
    const target = Number(enabled);
    const power = pane.animate([
      { '--relic-case-power': previousPower.toString() },
      { '--relic-case-power': target.toString() },
    ], { id: 'reliquary-case-power', easing: caseEasing,
      duration: Math.abs(target - previousPower) * (enabled ? caseRiseMs : caseFallMs) });
    this.casePower = power;
    const stop = () => { animation.cancel(); power.cancel(); };
    reduced.addEventListener('change', stop);
    document.addEventListener('visibilitychange', stop);
    const release = () => {
      reduced.removeEventListener('change', stop);
      document.removeEventListener('visibilitychange', stop);
      if (this.animation === animation) this.animation = undefined;
      if (this.casePower === power) this.casePower = undefined;
    };
    void Promise.allSettled([animation.finished, power.finished]).then(release);
  }
}
