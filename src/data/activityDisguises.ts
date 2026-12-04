import type { Rng } from '../core/rng';
import type { SurfaceMotion } from '../render/vis/surfaceMotion';
import { doodadRuleOf, registerDoodadRule } from '../engine/levelgen';

interface CoverChoice { scenery: string; weight: number; tell: SurfaceMotion }
interface CoverPool { ready: string[]; ordinaryWeight: number; covers: CoverChoice[] }

const soil: SurfaceMotion = {kind:'dust', rhythm:'settling', anchors:[[-.24,.12],[.29,.17]], size:.12, color:'#c8ab87'};
const buried: SurfaceMotion = {kind:'scree', rhythm:'settling', anchors:[[-.62,.23],[.42,.56]], size:.11, color:'#d0bc91'};
const breath: SurfaceMotion = {kind:'wisp', rhythm:'settling', anchors:[[-.22,-.04]], size:.61, color:'#c4c9bb'};
const smoke: SurfaceMotion = {kind:'wisp', rhythm:'stir', anchors:[[.09,-.06],[-.31,.10]], size:.64, color:'#cdac8c'};
const cord: SurfaceMotion = {kind:'twitch', rhythm:'stir', anchors:[[.06,.10],[-.52,.12]], size:.43, color:'#b89563'};
const root: SurfaceMotion = {kind:'twitch', rhythm:'stir', anchors:[[.30,.32],[-.33,.30]], size:.50, color:'#988463'};
const charge: SurfaceMotion = {kind:'trace', rhythm:'static', anchors:[[-.18,.02],[.16,-.18]], size:.48, color:'#abbfe3'};
const memory: SurfaceMotion = {kind:'trace', rhythm:'mineral', anchors:[[-.14,.09],[.11,-.05]], size:.53, color:'#c7dff2'};
const cover = (scenery: string,tell: SurfaceMotion,weight=1): CoverChoice => ({scenery,tell,weight});

/** Only the unengaged face rolls. The ordinaryWeight is the weight of the
 * original activity artwork alongside eligible scenery from this layout. */
export const ACTIVITY_COVER_POOLS: CoverPool[] = [
  {ready:['scavenger_grave'], ordinaryWeight:2, covers:[cover('barrow_mound',soil),cover('peat_mound',soil)]},
  {ready:['wayfarer_fire_cold'], ordinaryWeight:2, covers:[cover('firewood_pile',smoke),cover('log',smoke)]},
  {ready:['smuggler_stash_ready'], ordinaryWeight:2, covers:[cover('hay_bale',cord),cover('hollow_log',cord)]},
  {ready:['fallen_zealot_ready','fallen_shieldbearer_ready'], ordinaryWeight:2, covers:[cover('bone_pile',breath)]},
  {ready:['maw_plant_0'], ordinaryWeight:2, covers:[cover('stump',root)]},
  {ready:['maw_idol_0'], ordinaryWeight:2, covers:[cover('bone_mound',root)]},
  {ready:['ley_cap_dormant'], ordinaryWeight:2, covers:[cover('standing_stone',charge)]},
  {ready:['font_shard_void_ready'], ordinaryWeight:2, covers:[cover('obsidian',memory)]},
  {ready:['font_shard_ley_ready','font_shard_aether_ready'], ordinaryWeight:2, covers:[cover('standing_stone',memory)]},
  {ready:['sinking_coffer_mud_0'], ordinaryWeight:2, covers:[cover('peat_mound',buried)]},
  {ready:['sinking_coffer_rift_0'], ordinaryWeight:2, covers:[cover('barrow_mound',buried)]},
  {ready:['harvest_amberbole'], ordinaryWeight:2, covers:[cover('stump',{...memory,color:'#dfab67'})]},
  {ready:['harvest_marrowheap'], ordinaryWeight:2, covers:[cover('bone_pile',{...memory,color:'#d5c9a2'})]},
];

export const activityCoverKind = (ready:string, scenery:string) => `concealed_${ready}_${scenery}`;
const poolsByFace = new Map(ACTIVITY_COVER_POOLS.flatMap(pool => pool.ready.map(face => [face,pool] as const)));
const sceneryKinds = new Set(ACTIVITY_COVER_POOLS.flatMap(pool=>pool.covers.map(c=>c.scenery)));

/** Install after the owning family has registered its native mechanical rules. */
export function registerActivityCoverRules(ready:string): void {
  for(const cover of poolsByFace.get(ready)?.covers ?? [])
    registerDoodadRule(activityCoverKind(ready,cover.scenery),doodadRuleOf(ready));
}

/** Capture the fresh generated terrain before zone memory replays spent props. */
export function localCoverKinds(doodads: readonly {kind:string}[]): Set<string> {
  const found = new Set<string>();
  for(const d of doodads) if(sceneryKinds.has(d.kind)) found.add(d.kind);
  return found;
}

export function rollActivityCover(ready:string, local:ReadonlySet<string>, rng:Rng): string {
  const pool = poolsByFace.get(ready);
  if(!pool) return ready;
  const choices = pool.covers.filter(c=>c.weight>0 && local.has(c.scenery));
  if(!choices.length) return ready;
  const original = Math.max(0,pool.ordinaryWeight);
  let pick = rng.range(0,choices.reduce((n,c)=>n+c.weight,original));
  for(const choice of choices){
    if(pick<choice.weight) return activityCoverKind(ready,choice.scenery);
    pick-=choice.weight;
  }
  return ready;
}
