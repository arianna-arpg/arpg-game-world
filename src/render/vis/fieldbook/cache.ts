import { drawStaticMassSlices, crownVariantOf, type PaintEnv, type DoodadVisualDef } from '../painters';
import { baked } from '../sprites';
import type { Doodad } from '../../../engine/levelgen';
import { paintFieldGroup, fieldRoute, paintFieldCrown } from './runtime';

// Only immutable, dense ground populations can share the existing zone/revision slices.
// Keep reactive props and individually fading vegetation out of the composite.
const stillScenery = new Set(['grass','flowers','scree','fern','hedgerow','brush','berry_bush','tree',
  'ancient_tree','forest_oak','gloam_oak','conifer','thicket','briarwood','rock']);
export function paintScenery(env: PaintEnv, list: readonly Doodad[], def: DoodadVisualDef): boolean {
  if (list.length >= 12 && def.painter !== 'liquid' && stillScenery.has(list[0].kind) &&
      fieldRoute(list[0].kind,env.world.zone.tileset) && !list.some(d => d.adorn || d.felled || d.gone || d.tier)) {
    if (drawStaticMassSlices(env,list,def,120,(ctx,sub) => paintFieldGroup({...env,ctx},sub))) return true;
  }
  return paintFieldGroup(env,list);
}

// Share the engine's bounded sprite LRU. A species in two different habitats
// has separate entries. Opacity is applied once when compositing the crown.
export function drawSceneryCrown(env:PaintEnv,d:Doodad,alpha:number,cache:boolean):void {
  if (!cache) {paintFieldCrown(env,d,alpha);return;}
  const v=crownVariantOf(d), r=Math.max(8,Math.round(d.radius/4)*4);
  const dim=r*5;
  const key=['field-crown',env.world.zone.tileset,d.kind,v,r].join('|');
  const spr=baked(key,dim,dim,(ctx)=>{
    const pos={x:11.7+1327.31*v,y:5.3+883.57*v};
    ctx.translate(-pos.x,-pos.y);
    paintFieldCrown({...env,ctx},{...d,pos,radius:r},1);
  });
  const ctx=env.ctx, size=dim*d.radius/r;
  const prev=ctx.globalAlpha;
  ctx.globalAlpha*=alpha;
  ctx.drawImage(spr,d.pos.x-size/2,d.pos.y-size/2,size,size);
  ctx.globalAlpha=prev;
}
