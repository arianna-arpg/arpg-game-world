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
  <path class="ce-ridge" d="M-14,-43 -26,0 -14,43"/><path class="ce-grip" d="M4,-7H10V7H4Z"/>`;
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
const ward = `
  <path class="ce-filigree" d="M0,-50 35,-27 30,13 0,44 -30,13 -35,-27Z M0,-42 28,-23 24,10 0,35 -24,10 -28,-23Z"/>
  <path class="ce-gold" d="M0,-28 5,-8 19,-1 5,4 0,24 -5,4 -19,-1 -5,-8Z"/><circle class="ce-gem" r="4"/>`;
const heart = `
  <path class="ce-gem" d="m0,-31 19,13 5,15 -24,34 -24,-34 5,-15Z"/><path class="ce-ridge" d="m0,-31 -8,27 8,35 8,-35Z M-24,-3 0,3 24,-3"/>
  <path class="ce-filigree" d="M-35,3 -28,3 -23,-7 -17,10 -12,0 M12,0 17,-10 23,7 28,-3 35,-3"/>`;

// Angles are the raised, contact and resting poses. Travel is an optional
// displacement at contact, useful for an arrow, a brace or a rising spirit.
function pose(stamp: string, x: number, y: number, raised: number, contact: number, rest: number,
  travelX = 0, travelY = 0, size = 1): string {
  return `<g transform="translate(${x} ${y}) scale(${size})"><g class="ce-actor" style="--raised:${raised}deg;--swing:${contact-raised}deg;--recoil:${rest-contact}deg;--dx:${travelX}px;--dy:${travelY}px">${stamp}</g></g>`;
}
interface Scene { actors: string; impact: [number, number]; trail?: string; ritual?: keyof typeof rituals; }
const rituals = {
  invoke: '<g class="ce-invocation"><circle r="19" stroke-dasharray="20 6 2 12"/><path d="M0,-23 20,11H-20Z M0,23 20,-11H-20Z"/><circle r="27" stroke-dasharray="1 13"/></g>',
  summon: '<g class="ce-breath"><path pathLength="1" d="M-6,1C-35,-5 -12,-19 -33,-32 M2,0C12,-12 -13,-21 2,-41 M8,0C37,-10 15,-15 33,-34"/></g>',
  ward: '<g class="ce-invocation"><circle r="30" stroke-dasharray="20 3"/><path d="M0,-37 32,-18 32,18 0,37 -32,18 -32,-18Z"/></g>',
};
const scenes: Record<AttributeId, Scene> = {
  fortitude: { actors: '<g class="ce-brace">' + pose(shield,12,2,-8,4,-5,4,2) + '</g>' + pose(sword,-52,33,-23,35,19), impact:[-13,-23], trail:'M-78,-25 Q-64,-54 -24,-38' },
  prowess: { actors: pose(axe,-14,34,-28,77,60), impact:[39,-11], trail:'M-71,-23 C-46,-76 31,-77 63,-21 Q74,2 58,23' },
  strength: { actors: pose(sword,42,34,24,-48,-37) + pose(sword,-42,34,-25,48,34), impact:[0,-4], trail:'M-77,-19 Q-53,-52 -20,-49 M77,-19 Q53,-52 20,-49' },
  intelligence: { actors: pose(staff,-9,32,-22,12,8,0,-3), impact:[5,-36], ritual:'invoke' },
  wisdom: { actors: pose(seal,0,36,0,0,0) + pose(wraith,-27,20,-16,-7,-12,-3,-22,.7)
    + pose(wraith,26,17,16,8,13,3,-23,.78) + pose(wraith,0,11,3,-2,0,0,-27,1.16), impact:[0,32], ritual:'summon' },
  dexterity: { actors: pose(bow,-12,0,-12,0,-5) + pose(arrow,-25,0,0,0,0,61,-2), impact:[65,-2], trail:'M-48,4 Q-4,0 56,0' },
  finesse: { actors: pose(dagger,13,29,-47,63,42,9,-10) + pose(dagger,-29,20,22,93,77,20,-12), impact:[34,-4], trail:'M-67,8 Q-37,-33 29,-20 M-47,28 Q2,-14 56,0' },
  charisma: { actors: pose(banner,-15,13,-31,3,-2,0,-9), impact:[-15,-43] },
  willpower: { actors: pose(ward,0,7,-14,0,0,0,-4), impact:[0,3], ritual:'ward' },
  vitality: { actors: pose(heart,0,6,-10,0,0,0,-5), impact:[0,1] },
};

function engraving(scene: Scene): string {
  const [x,y] = scene.impact;
  const compass = Array.from({ length: 12 }, (_, i) =>
    `<path transform="rotate(${30*i})" d="${i%3 ? 'M0,-52v3' : 'M-2,-53 0,-58 2,-53 0,-50Z'}"/>`).join('');
  const sparks = [-165,-137,-101,-70,-44,-12,18,53,106,144].map((a,i) =>
    `<g transform="rotate(${a})"><path class="ce-spark" style="--reach:${16+i%3*9}px" d="M2,0l${6+i%4},-.8L${14+i%5},0l-7,1Z"/></g>`).join('');
  return `<svg class="ce-engraving" viewBox="-110 -80 220 160" aria-hidden="true">
    <defs><linearGradient id="ce-steel" x2="84%" y2="100%"><stop stop-color="var(--ce-silver)"/><stop offset=".49" stop-color="var(--inv-edge)"/><stop offset=".53" stop-color="var(--ce-silver)"/><stop offset="1" stop-color="var(--inv-raised)"/></linearGradient>
    <linearGradient id="ce-metal" x2="35%" y2="100%"><stop stop-color="var(--ce-ivory)"/><stop offset=".46" stop-color="var(--inv-edge)"/><stop offset="1" stop-color="var(--inv-light)"/></linearGradient></defs>
    <g class="ce-dial"><circle r="52" stroke-dasharray="69 7 2 4"/><circle r="46" stroke-dasharray="34 4 1 5 1 26"/>${compass}</g>
    ${scene.trail ? `<path class="ce-trail" pathLength="1" d="${scene.trail}"/>` : ''}
    ${scene.actors}<g transform="translate(${x} ${y})">${scene.ritual ? rituals[scene.ritual] : ''}<circle class="ce-echo" r="21"/>${sparks}<g class="ce-flare">${star}</g></g></svg>`;
}

export function openCharacterFilm(panel: HTMLElement, start: Partial<Attributes> | undefined, signal: AbortSignal): Animation | undefined {
  const film = panel.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === 'character-first-open');
  if (!film) return;
  const affinity = ATTRIBUTE_IDS.filter(id => (start?.[id] ?? 0) > 0);
  const attribute = affinity.length === 1 ? affinity[0] : 'vitality';
  const layer = document.createElement('div');
  layer.className = 'character-entrance';
  layer.dataset.affinity = attribute;
  layer.setAttribute('aria-hidden','true');
  layer.innerHTML = `<div class="ce-stage"><span class="ce-border"></span>${engraving(scenes[attribute])}</div>`;
  // The sheet scrolls and can change height while open. Keep the engraving
  // inside its visible aperture without contributing to the sheet's layout.
  const fit = () => layer.style.setProperty('--ce-height', panel.clientHeight + 'px');
  panel.prepend(layer);
  fit();
  const observer = new ResizeObserver(fit);
  observer.observe(panel);
  const skip = () => film.finish();
  for (const event of ['pointerdown','focusin','wheel']) panel.addEventListener(event, skip, { capture:true, passive:true, signal });
  signal.addEventListener('abort', () => { observer.disconnect(); layer.remove(); }, { once:true });
  return film;
}
