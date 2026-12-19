import { type SymbolChoice, symbolDesign } from '../../engine/combatSymbols';
import type { MendArt, MendCue } from '../../engine/mendCue';
import type { DamageTextPopup } from '../../world/damageText';
import { crest } from './mendArt';
import { type Brush, arc, glint, pose, ramp, sides, tau } from './callingBrush';
import { line, unit } from './waymarkBrush';

export const damageMarks: Record<string,MendArt> = {
  physical:{shape:'sword',tint:'#e5d7bd'},fire:{shape:'flame',tint:'#ff9054'},
  cold:{shape:'frost',tint:'#9bebff'},lightning:{shape:'bolt',tint:'#fff49e'},
  chaos:{shape:'moon',trim:'horn',tint:'#db9bff'},untyped:{shape:'pulse',tint:'#f4efdb'}
};
export function damageMark(pick:SymbolChoice,type?:string):MendArt {
  return symbolDesign(pick) ?? damageMarks[type??'untyped'] ?? damageMarks.untyped;
}

/** Split by stable delivery key. Only a homogeneous burst can keep the
 * marking of a single Art, including when source labels are collapsed. */
export function damageIdentity(t:DamageTextPopup,summed:boolean,labels:boolean){
  const d=t.damage;
  return {source:summed && (labels?d?.mixedLane:d?.mixedSymbols) ? undefined : d?.symbolSource,
    type:(summed && (labels?d?.sourceType:d?.burstType)) || d?.type || 'untyped'};
}
export function impactSymbol(c:Brush,style:MendArt,t:DamageTextPopup,x:number,y:number,size:number,reduced:boolean){
  // Damage opacity belongs to the existing text clock. Fade in once and
  // leave its long hold intact even when the number itself is suppressed.
  const age=unit(1-t.life/Math.max(.001,t.maxLife));
  const cue:MendCue={...style,left:1-Math.min(.5,age*2.5),duration:1,quiet:false,from:0,to:.35};
  pose(c,x,y,0,ramp(age,0,.055));
  const s=size/20;
  c.scale(s,s);
  if(t.shielded)arc(c,0,0,10,10,0,tau,'#85e4ff',1.6);
  crest(c,cue,0,0,.91,reduced);
  if(t.crit)for(const side of sides)glint(c,side*9,-6,3,'#fff1a3');
  if(t.incoming)for(const side of sides){
    line(c,side*7,9,0,12,'#2c101c',3.8);
    line(c,side*7,9,0,12,'#ff8464',1.85);
  }
  c.restore();
}
