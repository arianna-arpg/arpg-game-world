import { encipher } from '../data/runescript';
import { ATTRIBUTE_IDS, type AttributeId, type Attributes } from '../engine/stats';

// All stamps are drawn around their grip or base. A pose can rotate the same
// engraving about that point without moving its hand, socket or summoning seal.
const sword = `
  <path class="ce-blade" d="M-3,-10 -5,-20 -3,-62 0,-76 4,-62 5,-20 3,-10Z"/>
  <path class="ce-ridge" d="M0,-72 1,-22 -2,-14 M-4,-21 0,-16 4,-21"/>
  <path class="ce-gold" d="M-14,-8 -11,-13 -4,-11 0,-14 4,-11 11,-13 14,-8 4,-7 0,-4 -4,-7Z"/>
  <path class="ce-grip" d="M-2,-6H2L3,10H-3Z"/><path class="ce-ridge" d="m-2,-3 4,2 -4,2 4,2 -4,2"/>
  <path class="ce-gold" d="m0,9 4,4 -4,5 -4,-5Z"/>`;
const shield = `
  <path class="ce-gold" d="M0,-36Q10,-28 24,-27L22,3Q20,23 0,37Q-20,23 -22,3L-24,-27Q-10,-28 0,-36Z"/>
  <path class="ce-enamel" d="M0,-31Q10,-24 20,-24L18,2Q17,18 0,31Q-17,18 -18,2L-20,-24Q-10,-24 0,-31Z"/>
  <path class="ce-ridge" d="M0,-28V26 M-16,-20 -12,3 -1,23 M16,-20 12,3 1,23"/>
  <path class="ce-gold" d="m0,-19 4,11 10,3 -10,3 -4,14 -4,-14 -10,-3 10,-3Z"/>
  <circle class="ce-gem" cy="-5" r="3"/>`;
const axe = `
  <path class="ce-grip" d="m-2,15 -1,-73 5,-2 2,89 -3,5Z"/><path class="ce-ridge" d="M0,-68 1,-6 M-2,2 3,5 -2,8 3,11"/>
  <path class="ce-blade" d="M-6,-66Q-19,-67 -24,-77Q-34,-65 -32,-46Q-30,-33 -19,-26Q-22,-42 -6,-48L3,-51 11,-57 18,-70 6,-65Z"/>
  <path class="ce-ridge" d="M-24,-72Q-36,-52 -22,-35Q-24,-51 -8,-55 M-18,-62 -15,-54 -10,-59"/>
  <path class="ce-gold" d="m-6,-68 10,-2 3,7 -4,12 -8,1 -3,-6Z"/><circle class="ce-gem" cx="-1" cy="-60" r="3"/>`;
const dagger = `
  <path class="ce-blade" d="M-4,-8Q-9,-23 -2,-38L7,-54Q3,-37 6,-30Q9,-18 3,-8Z"/>
  <path class="ce-ridge" d="M4,-44Q-4,-28 1,-12"/><path class="ce-gold" d="m-11,-6 2,-6 9,4 11,-7 -1,7 -10,5Z"/>
  <path class="ce-grip" d="M-2,-5H2L3,13H-3Z"/><path class="ce-gold" d="m0,11 4,4 -4,4 -4,-4Z"/>`;
const star = '<path class="ce-glint" d="m0,-10 2,7 7,3 -7,2 -2,9 -2,-9 -7,-2 7,-3Z"/>';
const staff = `
  <path class="ce-grip" d="M-2,24 -3,-43 1,-47 3,-39 2,23 0,30Z"/>
  <path class="ce-gold" d="M-2,-38Q-18,-51 -11,-65Q-12,-51 -3,-49L0,-43 3,-50Q13,-53 11,-65Q21,-50 2,-38Z"/>
  <path class="ce-gem" d="m0,-75 7,11 -2,10 -5,5 -7,-12Z"/><path class="ce-ridge" d="M0,-71 1,-57 5,-61 M-3,-34 2,-32 -2,-29 2,-27"/>
  <path class="ce-gold" d="m-2,19 4,-1 1,6 -3,5 -2,-6Z"/>`;
const wraith = `
  <path class="ce-veil" d="M0,-31Q10,-30 14,-16L21,4 15,0Q14,14 23,23Q4,21 0,10Q0,22 -9,29Q-6,12 -15,6L-20,10 -14,-13Q-12,-26 0,-31Z"/>
  <path class="ce-enamel" d="M0,-24Q8,-20 8,-13L4,-3 0,1 -5,-4 -8,-14Q-6,-20 0,-24Z"/>
  <path class="ce-ridge" d="m-6,-14 4,2 m4,0 4,-3 M-10,-8 -11,1 -6,10 M8,-5 10,7 15,14"/>
  <path class="ce-glint" d="m-6,-14 4,1 -1,2 -3,-1 M2,-13l4,-2 -1,3 -3,1Z"/>`;
const bow = `
  <path class="ce-gold" d="M-14,-43Q2,-36 5,-17L10,-5V5L5,17Q2,36 -14,43Q0,29 0,15L4,4V-4L0,-15Q0,-29 -14,-43Z"/>
  <g transform="translate(-14)"><path class="ce-ridge ce-bowstring" d="M0,-43 -25,0 0,43"/></g><path class="ce-grip" d="M4,-7H10V7H4Z"/>`;
const arrow = `
  <path class="ce-ridge" d="M-26,0H35"/><path class="ce-blade" d="m36,0 -12,-5 3,5 -3,5Z"/>
  <path class="ce-gold" d="m-18,0 -9,-5 -7,0 9,5 -9,5 7,0Z"/>`;
const banner = `
  <path class="ce-grip" d="M-2,36V-48H2V36L0,40Z"/><path class="ce-gold" d="m0,-61 4,8 -4,8 -4,-8Z"/>
  <path class="ce-veil" d="M3,-47Q14,-51 26,-46Q37,-42 45,-46L36,-31 46,-21Q34,-18 24,-23Q13,-28 3,-23Z"/>
  <path class="ce-ridge" d="M6,-44Q14,-47 24,-43 M7,-27Q16,-31 27,-26"/><path class="ce-gold" d="m20,-42 3,5 5,2 -5,2 -3,5 -2,-5 -5,-2 5,-2Z"/>`;
const seal = `
  <ellipse class="ce-filigree" rx="49" ry="10"/><ellipse class="ce-filigree" rx="37" ry="6"/>
  <path class="ce-ridge" d="M-49,0 -26,-6 0,3 27,-6 49,0 25,6 0,-3 -26,6Z"/>`;
const inscription = Array.from(encipher('stand firm').replaceAll(' ',''));
const binding = inscription.map((rune,i) =>
  `<g transform="rotate(${i*360/inscription.length}) translate(0 -35)"><text class="ce-letter" style="--inscribe:${.18+i*.026}">${rune}</text></g>`).join('');
const ward = `<circle class="ce-filigree" r="44" stroke-dasharray="62 7"/>
  <circle class="ce-seal-line" r="27" pathLength="1"/>${binding}
  <path class="ce-bindrune" pathLength="1" d="M0,22V-24L13,-12 0,-3 -13,-15 M-11,4 0,14 11,4"/>`;
function makeSmoke(vapourId: string): string {
  return [[-25,6,-1,.8],[5,0,1,1.1],[-5,15,-1,.88],[23,12,1,.72]].map(([x,y,d,s]) =>
    `<g transform="translate(${x} ${y}) scale(${s})"><g class="ce-smoke" style="--drift:${24*d}px">
      <path fill="url(#${vapourId})" d="M-33,11Q-42,-3 -26,-10Q-28,-26 -9,-25Q5,-43 17,-25Q36,-26 34,-9Q49,7 28,15Q-3,29 -33,11Z"/>
      <path class="ce-curl" d="M-30,5Q-42,-9 -22,-11Q-27,-27 -10,-23 M8,-23Q24,-30 27,-17Q29,-8 20,-8Q14,-9 17,-14"/></g></g>`).join('');
}
const smoke = makeSmoke('__CE_VAPOUR__');
const song = [[-34,13,-7,0],[-24,-20,-12,.08],[36,5,12,.04],[24,23,18,.095]].map(([x,y,dx,delay]) =>
  `<g transform="translate(${x} ${y})"><g class="ce-note" style="--lift-at:${.24+delay};--drift:${dx}px">
    <path d="M0,0V-13Q7,-12 7,-6Q5,-9 1,-9"/><ellipse cx="-3" cy="0" rx="3.5" ry="2.5" transform="rotate(-20)"/></g></g>`).join('');
const chorus = `<g class="ce-aura"><ellipse cy="15" rx="35" ry="11"/><ellipse cy="16" rx="46" ry="16"/>
  <path d="M-45,8Q-24,-9 8,-9T48,-22 M-48,2Q-27,-15 5,-15T45,-28"/></g>${song}`;
const heart = `
  <path class="ce-gem" d="m0,-31 19,13 5,15 -24,34 -24,-34 5,-15Z"/><path class="ce-ridge" d="m0,-31 -8,27 8,35 8,-35Z M-24,-3 0,3 24,-3"/>
  <path class="ce-filigree" d="M-35,3 -28,3 -23,-7 -17,10 -12,0 M12,0 17,-10 23,7 28,-3 35,-3"/>`;

// Angles are the raised, contact and resting poses. Travel is an optional
// displacement at contact, useful for an arrow, a brace or a rising spirit.
function pose(stamp: string, x: number, y: number, raised: number, contact: number, rest: number,
  travelX = 0, travelY = 0, size = 1): string {
  return `<g transform="translate(${x} ${y}) scale(${size})"><g class="ce-actor" style="--raised:${raised}deg;--swing:${contact-raised}deg;--recoil:${rest-contact}deg;--dx:${travelX}px;--dy:${travelY}px">${stamp}</g></g>`;
}
interface Scene { actors: string; impact?: [number, number]; trail?: string; ritual?: keyof typeof rituals; }
const rituals = {
  invoke: '<g class="ce-invocation"><circle r="19" stroke-dasharray="20 6 2 12"/><path d="M0,-23 20,11H-20Z M0,23 20,-11H-20Z"/><circle r="27" stroke-dasharray="1 13"/></g>',
  summon: '<g class="ce-breath"><path pathLength="1" d="M-6,1C-35,-5 -12,-19 -33,-32 M2,0C12,-12 -13,-21 2,-41 M8,0C37,-10 15,-15 33,-34"/></g>',
};
const scenes: Record<AttributeId, Scene> = {
  fortitude: { actors: '<g class="ce-brace">' + pose(shield,12,2,-8,4,-5,4,2) + '</g>' + pose(sword,-52,33,-23,35,19), impact:[-13,-23], trail:'M-78,-25 Q-64,-54 -24,-38' },
  prowess: { actors: pose(axe,13,29,49,-57,-68), impact:[-48,28], trail:'M31,-29 A61,61 0 0 0 -48,28' },
  strength: { actors: pose(sword,42,34,24,-48,-37) + pose(sword,-42,34,-25,48,34), impact:[0,-4], trail:'M-77,-19 Q-53,-52 -20,-49 M77,-19 Q53,-52 20,-49' },
  intelligence: { actors: pose(staff,-9,32,-22,12,8,0,-3), impact:[5,-36], ritual:'invoke' },
  wisdom: { actors: pose(seal,0,36,0,0,0) + pose(wraith,-27,20,-16,-7,-12,-3,-22,.7)
    + pose(wraith,26,17,16,8,13,3,-23,.78) + pose(wraith,0,11,3,-2,0,0,-27,1.16), impact:[0,32], ritual:'summon' },
  dexterity: { actors: pose(bow,-17,0,0,0,0) + '<g class="ce-nocked">' + pose(arrow,-3,0,0,0,0) + '</g>', impact:[75,0] },
  finesse: { actors: '<g class="ce-ambush">' + pose(dagger,-40,18,8,82,73,26,-12,1.2) + '</g>' + smoke, impact:[50,5], trail:'M-28,-32 Q8,-45 50,5' },
  charisma: { actors: pose(banner,-12,14,-17,2,0,0,-8) + chorus },
  willpower: { actors: pose(ward,0,0,-12,0,0) },
  vitality: { actors: pose(heart,0,6,-10,0,0,0,-5), impact:[0,1] },
};

let nextCeSeq = 0;

function engraving(scene: Scene): string {
  const uid = ++nextCeSeq;
  const vapourId = `ce-vapour-${uid}`;
  const compass = Array.from({ length: 12 }, (_, i) =>
    `<path transform="rotate(${30*i})" d="${i%3 ? 'M0,-52v3' : 'M-2,-53 0,-58 2,-53 0,-50Z'}"/>`).join('');
  const sparks = [-165,-137,-101,-70,-44,-12,18,53,106,144].map((a,i) =>
    `<g transform="rotate(${a})"><path class="ce-spark" style="--reach:${16+i%3*9}px" d="M2,0l${6+i%4},-.8L${14+i%5},0l-7,1Z"/></g>`).join('');
  const impact = scene.impact ? `<g transform="translate(${scene.impact.join(' ')})">${scene.ritual ? rituals[scene.ritual] : ''}<circle class="ce-echo" r="21"/>${sparks}<g class="ce-flare">${star}</g></g>` : '';
  const actors = scene.actors.replaceAll('__CE_VAPOUR__', vapourId);
  return `<svg class="ce-engraving" viewBox="-110 -80 220 160" aria-hidden="true">
    <defs><linearGradient id="ce-steel" x2="84%" y2="100%"><stop stop-color="var(--ce-silver)"/><stop offset=".49" stop-color="var(--inv-edge)"/><stop offset=".53" stop-color="var(--ce-silver)"/><stop offset="1" stop-color="var(--inv-raised)"/></linearGradient>
    <linearGradient id="ce-metal" x2="35%" y2="100%"><stop stop-color="var(--ce-ivory)"/><stop offset=".46" stop-color="var(--inv-edge)"/><stop offset="1" stop-color="var(--inv-light)"/></linearGradient>
    <radialGradient id="${vapourId}"><stop stop-color="var(--ce-silver)" stop-opacity=".55"/><stop offset=".4" stop-color="var(--ce-edge)" stop-opacity=".72"/><stop offset=".77" stop-color="var(--inv-raised)" stop-opacity=".77"/><stop offset="1" stop-color="var(--inv-light)" stop-opacity="0"/></radialGradient></defs>
    <g class="ce-dial"><circle r="52" stroke-dasharray="69 7 2 4"/><circle r="46" stroke-dasharray="34 4 1 5 1 26"/>${compass}</g>
    ${scene.trail ? `<path class="ce-trail" pathLength="1" d="${scene.trail}"/>` : ''}
    ${actors}${impact}</svg>`;
}

export function openCharacterFilm(panel: HTMLElement, start: Partial<Attributes> | undefined, signal: AbortSignal): Animation | undefined {
  const film = panel.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === 'character-first-open');
  if (!film) return;
  const initHeight = panel.clientHeight;
  const affinity = ATTRIBUTE_IDS.filter(id => (start?.[id] ?? 0) > 0);
  const attribute = affinity.length === 1 ? affinity[0] : 'vitality';
  const layer = document.createElement('div');
  layer.className = 'character-entrance';
  layer.dataset.affinity = attribute;
  layer.setAttribute('aria-hidden','true');
  layer.innerHTML = `<div class="ce-stage"><span class="ce-border"></span>${engraving(scenes[attribute])}</div>`;
  // The sheet scrolls and can change height while open. Keep the engraving
  // inside its visible aperture without contributing to the sheet's layout.
  let lastHeight = initHeight;
  let fitRaf = 0;
  layer.style.setProperty('--ce-height', initHeight + 'px');
  const fit = () => {
    fitRaf = 0;
    const h = panel.clientHeight;
    if (h === lastHeight) return;
    lastHeight = h;
    layer.style.setProperty('--ce-height', h + 'px');
  };
  panel.prepend(layer);
  const observer = new ResizeObserver(() => {
    if (!fitRaf) fitRaf = requestAnimationFrame(fit);
  });
  observer.observe(panel);
  const skip = () => film.finish();
  for (const event of ['pointerdown','focusin','wheel']) panel.addEventListener(event, skip, { capture:true, passive:true, signal });
  signal.addEventListener('abort', () => {
    if (fitRaf) cancelAnimationFrame(fitRaf);
    observer.disconnect();
    layer.remove();
  }, { once:true });
  return film;
}
