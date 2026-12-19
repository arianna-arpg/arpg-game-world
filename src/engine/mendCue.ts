import { recoveryVisuals, recoverySource, type RecoveryPath } from './recoveryVisuals';
import type { Actor } from './actor';
import type { SkillDef } from './skills';

// A repeated shape conveys recovery. Its silhouette and moving trim identify
// the source, even if two Arts happen to use the same casting colour.
export type MendShape = 'joint'|'cross'|'shield'|'bone'|'drop'|'cell'|'wing'|'palm'|'note'|'bell'|
  'sun'|'cup'|'rain'|'stream'|'sword'|'shoot'|'pulse'|'candle'|'moon'|'banner'|'phial'|'paw'|'link'|'flame'|'bolt'|'frost';
export interface MendArt {
  shape: MendShape;
  trim?: 'spray'|'plume'|'crown'|'wave'|'halo'|'leaf'|'horn'|'rays';
  tint?: string;
}
export interface MendCue extends MendArt {
  symbolSource?:string;
  pairedSource?:string;
  from: number;
  to: number;
  left: number;
  duration: number;
  quiet: boolean;
}
function art(shape:MendShape, trim?:MendArt['trim'], tint?:string):MendArt { return {shape,trim,tint}; }

export const mendStyles = {
  frame_repair:art('joint'), frame_mending:art('joint','rays'),
  court_relief_pulse:art('pulse','crown'), court_relief_aura:art('shield','crown'),
  sentinel_relief:art('shield'), ossuary_mending:art('bone'), pact_mend:art('link','horn'),
  nectar_mend:art('drop','leaf'), halo_of_light:art('sun','halo'), lay_on_hands:art('palm'),
  choir_of_light:art('note','plume'), preservation:art('shield','leaf'),
  mend:art('cross'), greater_mending:art('cross','plume'), benediction:art('wing','halo'),
  communion:art('cup','rays'), healing_rain:art('rain'), consecration:art('cross','halo'),
  healing_stream:art('stream','wave'), cleansing_light:art('sun','spray'),
  sanctified_strike:art('sword','halo'), tree_of_life:art('shoot','rays'),
  mending_pulse:art('pulse'), soothing_touch:art('palm','wave'), relic_mend:art('candle'),
  marrow_communion:art('bone','horn'), relic_pulse:art('pulse','halo'),
  votive_ward:art('candle','plume'), last_rites:art('candle','wave'),
  hush_of_the_wake:art('moon','wave'), litany_of_dawn_mend:art('note','rays'),
  doom_bell_sanctuary:art('bell','wave'), last_rites_sanctuary:art('candle','halo'),
  martyrs_ledger:art('drop','plume'), last_bastion_sanctuary:art('shield','plume'),
  sanguine_covenant_jubilee:art('cup','horn'), sky_sovereign_mend:art('wing','crown'),
  imperial_rally_mend:art('banner','crown'), ragnarok_valkyrie_mend:art('sword','plume'),
  apotheosis_dawn_benediction:art('sun','plume'), panacea_elixir_wave:art('phial','wave'),
  dying_choir_undying_benediction:art('note','halo'), great_hunt_pack_mend:art('paw','horn'),
  broodmother_royal_nursery:art('cell','crown'), living_sky_silver_rain:art('rain','plume'),
  sanctus_sentinel_host:art('shield','halo'),
  thicket:art('shoot','leaf','#9ee984'), arrival:art('bone','leaf','#a2edcf'),
  departure:art('wing','spray','#bee3ff'), bond:art('link','plume','#8cfad3'),
  share:art('drop','spray','#ff7076'), echo:art('cross','wave','#ffda71'),
  script:art('cross','horn','#96e88d'), radiant_reprisal:art('sword','rays'),
  radiant_cascade:art('sun','wave'), sainted_ash:art('flame','spray')
} satisfies Record<string,MendArt>;

const bySource:Readonly<Partial<Record<string,MendArt>>> = mendStyles;
const plain = mendStyles.mend;

/** Presentation only. Record the paid slice, never the offer, absorb or a
 * projected tick. Simultaneous shares stay in a single bounded meter. */
export function noteMend(a: Actor, amount:number, source:SkillDef | string,
                         quiet=false, colour?:string, symbolSource=typeof source==='string'?'effect:'+source:'art:'+source.id):string {
  stampMend(a,amount,source,quiet,colour,symbolSource);
  return symbolSource;
}

/** Pass the return value of healBy through unchanged. This observer never
 * rolls, pays, emits a gain event or changes the caller's overheal budget. */
export function paidRecovery(a:Actor,amount:number,path:RecoveryPath,source?:string):number {
  if(amount>0)stampMend(a,amount,path,true,undefined,source??recoverySource(path),recoveryVisuals[path]);
  return amount;
}

function stampMend(a:Actor,amount:number,source:SkillDef|string,quiet:boolean,colour:string|undefined,
                   symbolSource:string,recovery?:{art:MendArt;continuous:boolean}):void {
  if (!(amount>0) || a.dead || a.downed) return;
  const style=recovery?.art ?? (typeof source==='string' ? bySource[source] : source.mendArt ?? bySource[source.id]);
  if (style===false) return;
  const max=a.maxLife();
  if (!(max>0)) return;
  const to=Math.min(1,a.life/max);
  let from=Math.max(0,(a.life-amount)/max);
  if (!(to>from)) return;
  const old=a.mendCue;
  if (old && Math.abs(old.to-from)<.00001) {
    // No restart on every simulation frame. Keep the contiguous slice of
    // actual gains, then release the mark when the stream stops paying.
    if(recovery?.continuous && old.symbolSource===symbolSource){
      old.to=to;
      if(old.left<old.duration*.55)old.left=old.duration*.55;
      return;
    }
    if (old.duration-old.left < .075 || (quiet && old.left>.12)) {
      old.to=to;
      // A life link can receive the general share and its own in one strike.
      if (old.shape==='drop' && style===mendStyles.bond) {
        old.pairedSource=symbolSource;
        old.shape='link';
        old.trim='spray';
      }
      if (quiet || !old.quiet) return;
      from=old.from;
    }
  }
  const duration=quiet ? .56 : .82;
  a.mendCue={...(style || plain), tint:style?.tint ?? (typeof source==='string'?colour:source.color),
    symbolSource,left:duration,duration,from,to,quiet};
}
