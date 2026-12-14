import { shade } from './color';
import { DEFAULT_ABILITY_DRAWING, ICON_GESTURES, ICON_SUBJECTS, type IconLayer, type IconSubject } from '../skillIconArt';
import { drawRelief } from './skillRelief';
import type { SkillRelief } from '../../data/skillReliefs';
import { GLYPH_ONLY_SUPPORTS, SUPPORT_ICON_CATALOG } from '../supportIconCatalog';
import { drawSkillIcon, supportIconFace } from '../skillIcons';
import { registerVisCache } from './caches';
import { releaseCanvas } from './sprites';
import { statusInkPath } from './statusInk';

type Face = {id:string; name:string; color:string};
// Socket-sized versions of the physical objects that appear on the field.
const reliefs: Partial<Record<IconSubject,SkillRelief>> = {
  scoreScroll:'scroll', horse:'steed', prism:'prism', roots:'bulb', thorns:'briar',
};
const MAX_EMBLEM_CACHE = 128;
const cache = new Map<string, HTMLCanvasElement>();

registerVisCache({
  id: 'supportEmblems',
  count: () => cache.size,
  bytes: () => { let b = 0; for (const c of cache.values()) b += c.width * c.height * 4; return b; },
  onRunSwap: () => {
    for (const c of cache.values()) releaseCanvas(c);
    cache.clear();
  },
});

/** At most 128 small bitmaps, shared by socket rails, meters and the workshop. */
export function drawSupportEmblem(ctx:CanvasRenderingContext2D, face:Face, x:number, y:number, size:number, pixelScale?:number) {
  let scale: number;
  if (pixelScale !== undefined) {
    scale = pixelScale;
  } else {
    const xf = ctx.getTransform();
    scale = Math.hypot(xf.a, xf.b);
  }
  const tile=emblemTile(face,Math.max(8,Math.min(96,Math.ceil(size*scale))));
  if (tile) ctx.drawImage(tile,x,y,size,size);
  else drawSkillIcon(ctx,supportIconFace(face),x,y,size,false,pixelScale);
}
const urls=new WeakMap<HTMLCanvasElement,string>();
export function supportEmblemUrl(face:Face):string|undefined {
  const tile=emblemTile(face,40);
  if (!tile) return;
  let url=urls.get(tile);
  if (!url) {url=tile.toDataURL();urls.set(tile,url);}
  return url;
}
function emblemTile(face:Face,px:number) {
  if (!Object.hasOwn(SUPPORT_ICON_CATALOG,face.id)) return;
  const recipe=SUPPORT_ICON_CATALOG[face.id];
  const key=face.id+'|'+face.color+'|'+px;
  let tile=cache.get(key);
  if (tile) {
    if (cache.size >= (MAX_EMBLEM_CACHE * 7) >> 3) {
      cache.delete(key);
      cache.set(key, tile);
    }
    return tile;
  }
  tile=document.createElement('canvas');tile.width=tile.height=px;
  const ink=tile.getContext('2d')!;
  ink.scale(px/24,px/24);ink.lineCap='round';ink.lineJoin='round';
  const object=GLYPH_ONLY_SUPPORTS.has(face.id);
  const [subject,action,payload]=recipe;
  // Cast once into the existing bounded bitmap cache. Across all layers
  // the lit edge faces the same way, even on a mirrored modifier.
  const ramp=(bright:string, mid:string, base:string)=>{
    const g=ink.createLinearGradient(6,2,16,22);
    g.addColorStop(0,bright); g.addColorStop(.36,mid);
    g.addColorStop(.52,bright); g.addColorStop(.61,mid); g.addColorStop(1,base);
    return g;
  };
  const enamel=px<16?face.color:ramp(shade(face.color,.63),face.color,shade(face.color,-.38));
  const gold=px<16?'#fff0ce':ramp('#fff9de','#edd29b','#c89158');
  const ground=px<16?face.color:ramp(face.color,shade(face.color,-.26),shade(face.color,-.68));
  function paintLayer(ink:CanvasRenderingContext2D,layer:IconLayer) {
    ink.save();
    if (layer.transform) ink.transform(...layer.transform);
    const path=statusInkPath(layer.path);
    ink.strokeStyle='#091017';ink.lineWidth=(layer.width ?? 1.4)+(px<16?2.3:1.6);ink.stroke(path);
    if (layer.fill) { ink.fillStyle=ground; ink.fill(path,'evenodd'); }
    if (px>=22) {
      ink.save(); ink.translate(0,.48);
      ink.strokeStyle=layer.stroke==='tint'?shade(face.color,-.59):'#71472b';
      ink.lineWidth=(layer.width ?? 1.4)+.46; ink.stroke(path); ink.restore();
    }
    ink.lineWidth=(layer.width ?? 1.4)+(px<16?.6:0);
    ink.strokeStyle=layer.stroke==='tint'?enamel:gold; ink.stroke(path);
    ink.restore();
  }
  if (!Object.hasOwn(ICON_SUBJECTS,subject) || !Object.hasOwn(ICON_GESTURES,action)
      || (payload && !Object.hasOwn(ICON_SUBJECTS,payload))) {
    for (const layer of DEFAULT_ABILITY_DRAWING.layers) paintLayer(ink,layer);
  } else if (object) {
    for (const layer of ICON_SUBJECTS[subject]) paintLayer(ink,layer);
  } else {
    const {path,stamps}=ICON_GESTURES[action];
    paintLayer(ink,{path,stroke:'tint',width:1.45});
    const drawObject=(id:IconSubject,x:number,y:number,k:number,angle=0)=>{
      ink.save(); ink.translate(x,y); ink.rotate(angle*Math.PI/180); ink.scale(k,k);
      const relief=reliefs[id];
      if (relief) drawRelief(ink,relief,11.5,face.color,.5,'#ffdfa0');
      else {
        ink.translate(-12,-12);
        for (const layer of ICON_SUBJECTS[id]) paintLayer(ink,layer);
      }
      ink.restore();
    };
    // Repeated gestures keep all their subjects. One payload on the largest
    // stamp replaces the unreadable stack of overlapping miniatures.
    let main=0;
    for (let i=1;i<stamps.length;i++) if (stamps[i][2]>=stamps[main][2]) main=i;
    for (let i=0;i<stamps.length;i++) {
      const [x,y,k,angle]=stamps[i], pair=payload && i===main;
      drawObject(subject,x-(pair?2:0),y-(pair?1:0),k*(pair ? .85 : 1),angle);
    }
    if (payload) {
      const [x,y,k]=stamps[main], r=k*.62;
      drawObject(payload,Math.min(23-10*r,x+5),Math.min(23-10*r,y+4),r);
    }
  }
  if (cache.size>=MAX_EMBLEM_CACHE) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) {
      const victim = cache.get(oldest);
      if (victim) releaseCanvas(victim);
      cache.delete(oldest);
    }
  }
  cache.set(key,tile);
  return tile;
}
