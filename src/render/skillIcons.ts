import type { SkillDef } from '../engine/skills';
import { composeSkillIcon, type SkillIcon } from './skillIconArt';
import { SUPPORT_ICON_CATALOG } from './supportIconCatalog';
import { SKILL_ICON_CATALOG } from './skillIconCatalog';
import { abilityArtworkUrl, abilityArtworkImage, abilityIconMarkup, finishAbilityIcon, ABILITY_ICON_VIEW, type AbilityIconKind } from './abilityArtwork';
import { abilityArtworkFailed, peekAbilityArtwork } from './abilityArtworkCache';
export type { SkillIcon } from './skillIconArt';

/** One 24-unit vector vocabulary for the canvas bar, Memory tiles and build rack.
 * Explicit artwork overrides registered identities, then semantic fallbacks.
 * Every definition receives
 * a visual face, including future content and unknown legacy icon keys. */
export const SKILL_ICONS: Record<string, SkillIcon> = {
  arcane: {source:'hollow-wake/skills/arcane',layers:[{path:'M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9ZM8 12H16M12 8V16',stroke:'ink'}]},
  projectile: {source:'hollow-wake/skills/projectile',layers:[{path:'M3 18L16 5M9 5H19V15M2 11L6 7M11 22L16 17',stroke:'ink'}]},
  nova: {source:'hollow-wake/skills/nova',layers:[{path:'M12 7A5 5 0 1 0 12 17A5 5 0 1 0 12 7M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4',stroke:'ink'}]},
  cone: {source:'hollow-wake/skills/cone',layers:[{path:'M3 12L20 3Q14 12 20 21ZM7 12H16',stroke:'ink'}]},
  target: {source:'hollow-wake/skills/target',layers:[{path:'M12 3V7M12 17V21M3 12H7M17 12H21M12 7A5 5 0 1 0 12 17A5 5 0 1 0 12 7',stroke:'ink'}]},
  ground: {source:'hollow-wake/skills/ground',layers:[{path:'M3 16L12 11L21 16L12 21ZM12 3V14M8 10L12 14L16 10',stroke:'ink'}]},
  summon: {source:'hollow-wake/skills/summon',layers:[{path:'M7 12Q2 7 5 4Q8 3 9 8M15 8Q16 3 19 4Q22 7 17 12M12 9Q7 11 5 18Q8 22 12 19Q16 22 19 18Q17 11 12 9Z',stroke:'ink'}]},
  construct: {source:'hollow-wake/skills/construct',layers:[{path:'M5 21V10L12 6L19 10V21ZM3 10L12 3L21 10M9 21V15H15V21',stroke:'ink'}]},
  trap: {source:'hollow-wake/skills/trap',layers:[{path:'M3 9L7 15L10 9L14 15L17 9L21 15M3 18H21M5 5L7 8M19 5L17 8',stroke:'ink'}]},
  aura: {source:'hollow-wake/skills/aura',layers:[{path:'M12 5A3 3 0 1 0 12 11A3 3 0 1 0 12 5M8 20V16Q12 12 16 16V20M5 7Q0 12 5 19M19 7Q24 12 19 19',stroke:'ink'}]},
  storm: {source:'hollow-wake/skills/storm',layers:[{path:'M4 11Q1 5 7 5Q12 0 16 5Q23 4 21 11ZM13 12L8 17H13L11 22L18 15H13',stroke:'ink'}]},
  curse: {source:'hollow-wake/skills/curse',layers:[{path:'M3 12Q12 2 21 12Q12 22 3 12ZM12 8L15 12L12 16L9 12ZM3 3L6 6M21 3L18 6M3 21L6 18M21 21L18 18',stroke:'ink'}]},
  heal: {source:'hollow-wake/skills/heal',layers:[{path:'M9 3H15V9H21V15H15V21H9V15H3V9H9Z',stroke:'ink'}]},
  corpse: {source:'hollow-wake/skills/corpse',layers:[{path:'M5 10Q4 2 12 2Q20 2 19 10L16 15V20H8V15ZM8 8L10 10M14 10L16 8M9 16H15M12 16V20',stroke:'ink'}]},
  buff: {source:'hollow-wake/skills/buff',layers:[{path:'M12 2L20 9H16V20H8V9H4ZM9 13H15M9 17H15',stroke:'ink'}]},
  detonate: {source:'hollow-wake/skills/detonate',layers:[{path:'M12 2L14 8L20 4L17 11L23 13L16 15L19 22L12 18L5 22L8 15L1 13L7 11L4 4L10 8Z',stroke:'ink'}]},
  recall: {source:'hollow-wake/skills/recall',layers:[{path:'M4 10Q5 2 13 3Q23 4 21 14Q20 21 12 21H7M4 3V10H11M8 17L4 21L8 23',stroke:'ink'}]},
  support: {source:'hollow-wake/skills/support',layers:[{path:'M9 5L4 10Q1 13 4 16Q7 19 10 16L13 13M11 11L14 8Q17 5 20 8Q23 11 20 14L16 18M8 14L16 10',stroke:'ink'}]},
  lifeFlask: {source:'hollow-wake/skills/life-flask',layers:[
    {path:'M9 2H15V7L19 12Q22 21 16 22H8Q2 21 5 12L9 7Z',fill:'tint',stroke:'ink'},
    {path:'M8 5H16M7 13H17M12 14V19M9.5 16.5H14.5',stroke:'ink'},
  ]},
  manaFlask: {source:'hollow-wake/skills/mana-flask',layers:[
    {path:'M9 2H15V7L19 12Q22 21 16 22H8Q2 21 5 12L9 7Z',fill:'tint',stroke:'ink'},
    {path:'M8 5H16M7 13H17M12 14L9.5 17L12 20L14.5 17Z',stroke:'ink'},
  ]},
  catalystFlask: {source:'hollow-wake/skills/catalyst-flask',layers:[
    {path:'M9 2H15V7L19 12Q22 21 16 22H8Q2 21 5 12L9 7Z',fill:'tint',stroke:'ink'},
    {path:'M8 5H16M7 13H17M12 14L13 16L16 17L13 18L12 21L11 18L8 17L11 16Z',stroke:'ink'},
  ]},
  sweep: {source:'hollow-wake/skills/sweep',layers:[
    {path:'M5 17L17 3L21 3L21 7L8 20Z',fill:'tint',stroke:'ink'},
    {path:'M4 14L11 21M4 20L6 18M3 8Q8 1 14 3M2 11L3 8L6 9',stroke:'ink'},
  ]},
  guard: {source:'hollow-wake/skills/guard',layers:[
    {path:'M12 3L20 6L19 14Q17 19 12 22Q7 19 5 14L4 6Z',fill:'tint',stroke:'ink'},
    {path:'M12 6V18M7 9H17',stroke:'ink'},
  ]},
  rally: {source:'hollow-wake/skills/rally',layers:[
    {path:'M4 10L8 10L15 5V19L8 14H4Z',fill:'tint',stroke:'ink'},
    {path:'M18 8Q22 12 18 16M8 14L9 20H6L5 14',stroke:'ink'},
  ]},
  ember: {source:'hollow-wake/skills/ember',layers:[
    {path:'M16 2Q9 4 9 10L5 7Q3 14 6 18Q10 23 16 20Q23 16 18 9Q18 14 15 14Q12 10 16 2Z',fill:'tint',stroke:'ink'},
    {path:'M12 13Q8 17 12 19Q17 19 15 15',stroke:'ink'},
  ]},
  frost: {source:'hollow-wake/skills/frost',layers:[
    {path:'M12 2V22M3 7L21 17M3 17L21 7M8 4L12 7L16 4M8 20L12 17L16 20M3 11L7 9L6 5M18 19L17 15L21 13M3 13L7 15L6 19M18 5L17 9L21 11',stroke:'ink'},
  ]},
  chain: {source:'hollow-wake/skills/chain',layers:[
    {path:'M14 2L5 13H11L9 22L20 10H13Z',fill:'tint',stroke:'ink'},
    {path:'M4 5L2 7L5 9M20 16L22 18L19 20',stroke:'ink'},
  ]},
  knife: {source:'hollow-wake/skills/knife',layers:[
    {path:'M7 15L18 3L21 3L20 9L10 18Z',fill:'tint',stroke:'ink'},
    {path:'M5 13L12 20M3 21L7 17M10 14L17 7M3 6L4 4L6 3M16 21L18 20L20 18',stroke:'ink'},
  ]},
  veil: {source:'hollow-wake/skills/veil',layers:[
    {path:'M4 20Q5 7 12 3Q19 7 20 20Q12 16 4 20Z',fill:'tint',stroke:'ink'},
    {path:'M8 13Q12 7 16 13L14 16H10ZM3 22H21',stroke:'ink'},
  ]},
  step: {source:'hollow-wake/skills/step',layers:[
    {path:'M15 4Q19 4 19 8L17 13L13 15L12 19L9 20L9 15L12 11L12 7Z',fill:'tint',stroke:'ink'},
    {path:'M3 6H8M2 10H7M2 14H6M17 18L21 18M19 16L21 18L19 20',stroke:'ink'},
  ]},
};
// Registered identities take their own composition lazily on first lookup,
// preserving enumerable keys and Object.hasOwn while avoiding ~400 eager builds at boot.
for (const [kind, catalogue] of [['skill', SKILL_ICON_CATALOG], ['support', SUPPORT_ICON_CATALOG]] as const) {
  for (const [id, recipe] of Object.entries(catalogue)) {
    const prop = kind + ':' + id;
    Object.defineProperty(SKILL_ICONS, prop, {
      configurable: true, enumerable: true,
      get(): SkillIcon {
        const composed = composeSkillIcon(id, recipe, kind === 'support' ? 'supports' : 'skills');
        Object.defineProperty(SKILL_ICONS, prop, {
          configurable: true, enumerable: true, writable: true, value: composed,
        });
        return composed;
      },
    });
  }
}
const LEGACY_STARTER_ICONS: Readonly<Record<string,string>> = {
  cleave:'sweep', war_cry:'rally', firebolt:'ember', frost_nova:'frost',
  shadow_step:'step', cloak:'veil', shield_up:'guard', backstab:'knife',
  chain_lightning:'chain', life_flask:'lifeFlask', mana_flask:'manaFlask', catalyst_flask:'catalystFlask',
};
export const SKILL_ICON_VIEW = {
  background:'#111820', ink:'#f4ebd7', rim:'#070c12',
  tintAlpha:.16, lineWidth:1.35, rimWidth:.8, maxBakeSize:192, cacheLimit:384,
};
export type SkillIconFace = Pick<SkillDef,'color'> & Partial<Pick<SkillDef,'id'|'name'|'icon'|'tags'|'delivery'|'effects'>> & { kind?: AbilityIconKind };
const supportFaceWeak = new WeakMap<object, { id: string; name: string; color: string; face: SkillIconFace }>();
const supportFaceByKey = new Map<string, SkillIconFace>();
/** Support IDs have their own namespace: Overload is both a skill and a support. */
export function supportIconFace(def: { id: string; name: string; color?: string }): SkillIconFace {
  const color = def.color ?? '#b8b6c8';
  const hit = supportFaceWeak.get(def);
  if (hit && hit.id === def.id && hit.name === def.name && hit.color === color) return hit.face;
  const key = `${def.id}|${def.name}|${color}`;
  let face = supportFaceByKey.get(key);
  if (!face) {
    face = { id: def.id, name: def.name, color, kind: 'support', icon: 'support' };
    if (supportFaceByKey.size >= 512) supportFaceByKey.delete(supportFaceByKey.keys().next().value!);
    supportFaceByKey.set(key, face);
  }
  supportFaceWeak.set(def, { id: def.id, name: def.name, color, face });
  return face;
}
function artworkUrl(face: SkillIconFace): string | undefined {
  // A live return-to-mark face must keep the actionable recall symbol.
  return face.icon === 'recall' ? undefined : abilityArtworkUrl(face.kind ?? (face.icon === 'support' ? 'support' : 'skill'), face.id);
}
function iconKind(face: SkillIconFace): AbilityIconKind { return face.kind ?? (face.icon === 'support' ? 'support' : 'skill'); }
/** Ordered visual vocabulary; content can add rules without editing any UI.
 * Gameplay identity supplies the picture, never display-name spelling. */
export const SKILL_ICON_RULES: {icon:string;tags?:readonly string[];deliveries?:readonly string[];effects?:readonly string[]}[] = [
  {icon:'guard',tags:['guard']}, {icon:'rally',tags:['warcry']},
  {icon:'heal',tags:['heal'],effects:['heal','restore','restoreOverTime','cleanse']},
  {icon:'step',tags:['movement'],deliveries:['dash','blink','leap','carom','mark']},
  {icon:'summon',tags:['summon','minion'],deliveries:['summon']},
  {icon:'trap',tags:['trap','mine']}, {icon:'construct',tags:['construct','totem'],deliveries:['construct']},
  {icon:'curse',tags:['curse']}, {icon:'corpse',tags:['corpse']},
  {icon:'aura',tags:['aura'],deliveries:['aura']}, {icon:'storm',tags:['storm'],deliveries:['storm']},
  {icon:'detonate',deliveries:['detonate','detonateProjectile']},
  {icon:'nova',deliveries:['nova']}, {icon:'cone',deliveries:['cone']},
  {icon:'ground',deliveries:['ground']}, {icon:'sweep',tags:['melee'],deliveries:['melee']},
  {icon:'ember',tags:['fire']}, {icon:'frost',tags:['cold']}, {icon:'chain',tags:['lightning']},
  {icon:'curse',tags:['chaos']}, {icon:'buff',tags:['buff'],deliveries:['self']},
  {icon:'target',deliveries:['target']}, {icon:'projectile',tags:['projectile'],deliveries:['projectile']},
];
export function skillIconKey(face:SkillIconFace):string {
  if (iconKind(face) === 'support') return face.id && Object.hasOwn(SUPPORT_ICON_CATALOG,face.id) ? 'support:'+face.id : 'support';
  if (face.icon && Object.hasOwn(SKILL_ICONS,face.icon)
    && (!face.id || face.icon !== LEGACY_STARTER_ICONS[face.id])) return face.icon;
  if (face.id && Object.hasOwn(SKILL_ICON_CATALOG,face.id)) return 'skill:'+face.id;
  return SKILL_ICON_RULES.find(rule => rule.tags?.some(t=>face.tags?.some(tag=>tag===t))
    || rule.deliveries?.includes(face.delivery?.type ?? '')
    || rule.effects?.some(type=>face.effects?.some(effect=>effect.type===type)))?.icon ?? 'arcane';
}
function definition(face:SkillIconFace):SkillIcon {
  return SKILL_ICONS[skillIconKey(face)] ?? SKILL_ICONS.arcane;
}
// One live preference for Canvas, rack, vendor, Memory and preparation faces.
let artworkPreference:()=>boolean=()=>true;
export function configureSkillArtwork(preference:()=>boolean):void { artworkPreference=preference; }
export function skillAcronym(face:SkillIconFace):string {
  if(face.icon==='recall') return 'REC';
  return (face.name?.split(' ').map(word=>word[0]).join('').slice(0,3) || '?').toUpperCase();
}
const cache = new Map<string, HTMLCanvasElement>();
const iconLayerPaths = new Map<string, Path2D>();

function cachedIconPath(d: string): Path2D {
  let p = iconLayerPaths.get(d);
  if (!p) { p = new Path2D(d); iconLayerPaths.set(d, p); }
  return p;
}

let vsBg = '', vsInk = '', vsRim = '', vsTint = NaN, vsLine = NaN, vsRimW = NaN;
let vaSkillR = NaN, vaSkillF = NaN, vaBloomS = NaN, vaBloomB = NaN, vaSupR = NaN, vaSupF = NaN, vaRimA = NaN, vaRimW = NaN;
let cachedViewStamp = '';

export function skillIconViewStamp(): string {
  const c = SKILL_ICON_VIEW, a = ABILITY_ICON_VIEW;
  if (
    cachedViewStamp &&
    vsBg === c.background && vsInk === c.ink && vsRim === c.rim &&
    vsTint === c.tintAlpha && vsLine === c.lineWidth && vsRimW === c.rimWidth &&
    vaSkillR === a.skillRadius && vaSkillF === a.skillFeather &&
    vaBloomS === a.bloomStrength && vaBloomB === a.bloomBlur &&
    vaSupR === a.supportRadius && vaSupF === a.supportFeather &&
    vaRimA === a.rimAlpha && vaRimW === a.rimWidth
  ) {
    return cachedViewStamp;
  }
  vsBg = c.background; vsInk = c.ink; vsRim = c.rim;
  vsTint = c.tintAlpha; vsLine = c.lineWidth; vsRimW = c.rimWidth;
  vaSkillR = a.skillRadius; vaSkillF = a.skillFeather;
  vaBloomS = a.bloomStrength; vaBloomB = a.bloomBlur;
  vaSupR = a.supportRadius; vaSupF = a.supportFeather;
  vaRimA = a.rimAlpha; vaRimW = a.rimWidth;
  cachedViewStamp = `${c.background}|${c.ink}|${c.rim}|${c.tintAlpha}|${c.lineWidth}|${c.rimWidth}|${a.skillRadius}|${a.skillFeather}|${a.bloomStrength}|${a.bloomBlur}|${a.supportRadius}|${a.supportFeather}|${a.rimAlpha}|${a.rimWidth}`;
  return cachedViewStamp;
}

/** Identity + live readiness/preference key for downstream composite tile caches. */
export function skillIconTileKey(face: SkillIconFace, size: number, pixelScale: number): string {
  if (!artworkPreference()) return `classic:${skillAcronym(face)}|${face.color}`;
  const c = SKILL_ICON_VIEW;
  const pixels = Math.max(12, Math.min(c.maxBakeSize, Math.max(1, Math.round(size * pixelScale))));
  const url = artworkUrl(face), kind = iconKind(face), stamp = skillIconViewStamp();
  if (url) {
    const baseArtKey = `u:${url}|${kind}|${face.color}|${pixels}|${stamp}`;
    if (cache.has(baseArtKey) || peekAbilityArtwork(url)) return baseArtKey;
    return `v:${skillIconKey(face)}|${kind}|${face.color}|${pixels}|${stamp}`;
  }
  return `k:${skillIconKey(face)}|${kind}|${face.color}|${pixels}|${stamp}`;
}

let grayScratch: HTMLCanvasElement | null = null;
let grayScratchCtx: CanvasRenderingContext2D | null = null;

function bakeGrayscaleIcon(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width, h = src.height;
  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const octx = out.getContext('2d')!;
  if (!grayScratch) {
    grayScratch = document.createElement('canvas');
    grayScratchCtx = grayScratch.getContext('2d', { willReadFrequently: true });
  }
  const sctx = grayScratchCtx;
  if (sctx && typeof sctx.getImageData === 'function') {
    if (grayScratch.width !== w) grayScratch.width = w;
    if (grayScratch.height !== h) grayScratch.height = h;
    sctx.clearRect(0, 0, w, h);
    sctx.drawImage(src, 0, 0);
    const img = sctx.getImageData(0, 0, w, h);
    if (img?.data) {
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        const lum = Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
        d[i] = d[i + 1] = d[i + 2] = lum;
      }
      octx.putImageData(img, 0, 0);
      return out;
    }
  }
  octx.drawImage(src, 0, 0);
  return out;
}

/** Bake the whole face before applying the caller's affordability alpha, just
 * like an SVG tile. Bounded cached faces avoid per-frame vector allocation. */
export function drawSkillIcon(
  ctx: CanvasRenderingContext2D,
  face: SkillIconFace,
  x: number,
  y: number,
  size: number,
  grayscale = false,
  pixelScale?: number,
): boolean {
  if (!artworkPreference()) {
    // Main's classicFallback: the tile takes affordability alpha, the small
    // dark initials stay at full opacity; native cooldowns draw over both.
    ctx.save();
    if (grayscale) {
      const hex = face.color.replace('#', '');
      const n = parseInt(hex.length === 3 ? hex.split('').map(ch => ch + ch).join('') : hex, 16);
      const lum = Math.round(0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255));
      ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
    } else {
      ctx.fillStyle = face.color;
    }
    ctx.fillRect(x, y, size, size);
    ctx.globalAlpha = 1; ctx.fillStyle = '#0a0a0e'; ctx.font = 'bold 13px Verdana';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(skillAcronym(face), x + size / 2, y + size / 2 + 5);
    ctx.restore();
    return true;
  }
  return drawIllustratedSkillIcon(ctx, face, x, y, size, grayscale, pixelScale);
}

/** Text-free impression of an Art, also used by field effects when the HUD uses initials. */
export function drawIllustratedSkillIcon(
  ctx: CanvasRenderingContext2D, face: SkillIconFace, x: number, y: number, size: number,
  grayscale = false, pixelScale?: number,
): boolean {
  const url = artworkUrl(face), kind = iconKind(face);
  const c = SKILL_ICON_VIEW;
  // Rasterize at the actual device footprint. Scaling a 96px bake down to a
  // 12px Memory chip loses the same fine edges SVG rasterizes natively.
  let rawPixels: number;
  if (pixelScale !== undefined) {
    rawPixels = Math.max(1, Math.round(size * pixelScale));
  } else {
    const transform = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
    const scale = transform
      ? (transform.b === 0 && transform.c === 0
        ? Math.max(Math.abs(transform.a), Math.abs(transform.d))
        : Math.max(Math.hypot(transform.a, transform.b), Math.hypot(transform.c, transform.d)))
      : 1;
    rawPixels = Math.ceil(size * scale);
  }
  const pixels = Math.max(12, Math.min(c.maxBakeSize, rawPixels));
  const stamp = skillIconViewStamp();
  const limit = Math.max(0, Math.floor(c.cacheLimit));
  // A baked painting remains valid when the source-thumbnail LRU evicts it.
  // Look up the finished face first; eviction must never flash its fallback.
  const baseArtKey = url ? `u:${url}|${kind}|${face.color}|${pixels}|${stamp}` : '';
  let colorKey = baseArtKey;
  let colorImage = url ? cache.get(baseArtKey) : undefined;
  if (!colorImage) {
    const painting = abilityArtworkImage(url);
    colorKey = painting ? baseArtKey : `k:${skillIconKey(face)}|${kind}|${face.color}|${pixels}|${stamp}`;
    colorImage = cache.get(colorKey);
    if (!colorImage) {
      colorImage = bakeSkillIcon(definition(face), face.color, pixels, kind, painting);
      cache.set(colorKey, colorImage);
    }
  }
  let image = colorImage;
  let finalKey = colorKey;
  if (grayscale) {
    finalKey = colorKey + '|gray';
    let grayImage = cache.get(finalKey);
    if (!grayImage) {
      grayImage = bakeGrayscaleIcon(colorImage);
      cache.set(finalKey, grayImage);
    }
    image = grayImage;
  }
  if (cache.size >= (limit * 7) >> 3) {
    cache.delete(finalKey);
    cache.set(finalKey, image);
    while (cache.size > limit) cache.delete(cache.keys().next().value!);
  }
  ctx.drawImage(image, x, y, size, size);
  return true;
}
function bakeSkillIcon(icon:SkillIcon,color:string,pixels:number,kind:AbilityIconKind,painting?:HTMLCanvasElement):HTMLCanvasElement {
  const c=SKILL_ICON_VIEW,image=document.createElement('canvas');
  image.width=image.height=pixels;
  const ctx=image.getContext('2d')!;ctx.scale(image.width/24,image.height/24);
  ctx.fillStyle=c.background;ctx.fillRect(0,0,24,24);
  ctx.fillStyle=color;ctx.globalAlpha=c.tintAlpha;ctx.fillRect(0,0,24,24);
  ctx.globalAlpha=1;ctx.lineCap='round';ctx.lineJoin='round';
  if(painting) ctx.drawImage(painting,0,0,24,24);
  else for(const layer of icon.layers){
    ctx.save();
    if(layer.transform) ctx.transform(...layer.transform);
    const path=cachedIconPath(layer.path);
    if(layer.fill){ctx.fillStyle=layer.fill==='tint'?color:layer.fill==='shade'?c.rim:c.ink;ctx.fill(path);}
    if(layer.stroke){
      const width=layer.width??c.lineWidth;
      ctx.strokeStyle=c.rim;ctx.lineWidth=width+c.rimWidth;ctx.stroke(path);
      ctx.strokeStyle=layer.stroke==='tint'?color:layer.stroke==='shade'?c.rim:c.ink;ctx.lineWidth=width;ctx.stroke(path);
    }
    ctx.restore();
  }
  finishAbilityIcon(ctx,kind,color);
  return image;
}
const escape=(value:string)=>value.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]!));
const markupCache = new Map<string, string>();
/** HTML face with the same painting, vector fallback and feather as Canvas.
 * The retained API name describes its SVG fallback; callers own visible labels. */
export function skillIconSvg(face:SkillIconFace,size=24):string {
  if(!artworkPreference()) return classicSkillMarkup(face);
  const c=SKILL_ICON_VIEW;
  const url=artworkUrl(face), kind=iconKind(face);
  const key=`${skillIconKey(face)}|${url ?? ''}|${kind}|${face.color}|${size}|${skillIconViewStamp()}|${ABILITY_ICON_VIEW.supportRim}|${globalThis.devicePixelRatio || 1}|${url && abilityArtworkFailed(url) ? 1 : 0}`;
  const cached=markupCache.get(key);
  if(cached!==undefined){
    const limit=Math.max(0,Math.floor(c.cacheLimit));
    if(markupCache.size>=(limit*7)>>3){markupCache.delete(key);markupCache.set(key,cached);}
    return cached;
  }
  const icon=definition(face);
  const tint=escape(face.color),ink=escape(c.ink),rim=escape(c.rim);
  const layers=icon.layers.map(layer=>{
    const d=escape(layer.path),fill=layer.fill==='tint'?tint:layer.fill==='ink'?ink:layer.fill==='shade'?rim:'none';
    const width=layer.width??c.lineWidth;
    return '<g'+(layer.transform?' transform="matrix('+layer.transform.join(' ')+')"':'')+'><path d="'+d+'" fill="'+fill+'"/>'
      +(layer.stroke?'<path d="'+d+'" fill="none" stroke="'+rim+'" stroke-width="'+(width+c.rimWidth)+'"/>'
        +'<path d="'+d+'" fill="none" stroke="'+(layer.stroke==='tint'?tint:layer.stroke==='shade'?rim:ink)+'" stroke-width="'+width+'"/>':'')+'</g>';
  }).join('');
  const fallback = '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size
    +'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="display:block;flex:none;pointer-events:none"'
    +' stroke-linecap="round" stroke-linejoin="round"><rect width="24" height="24" fill="'+escape(c.background)
    +'"/><rect width="24" height="24" fill="'+tint+'" opacity="'+c.tintAlpha+'"/>'+layers+'</svg>';
  const markup=abilityIconMarkup(fallback,kind,face.color,size,url);
  markupCache.set(key,markup);
  while(markupCache.size>c.cacheLimit)markupCache.delete(markupCache.keys().next().value!);
  return markup;
}

/** Main's bag, rack, vendor and Memory faces inherit the existing tile's
 * authored color and font. A label marker adds no drawing or layout rules. */
export function classicSkillMarkup(face:SkillIconFace):string {
  const label=escape(skillAcronym(face));
  return '<span data-skill-acronym="'+label+'">'+label+'</span>';
}
