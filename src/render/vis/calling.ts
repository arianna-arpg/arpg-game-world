import type { Calling, CallingArt } from '../../data/callingArt';
import { VOCATION_NODE_ART } from '../../data/vocationNodeArt';
import { drawEngraving } from './rewardEngraving';
import type { EffectVoiceFlash } from './effectVoice';
import { type Brush, cos, glint, pi, pose, ramp, sin } from './callingBrush';
import { responses } from './callingSites';
import { crests } from './callingCrests';

function emblem(c:Brush,id:Calling,t:number,color:string) {
  const lock=ramp(t,.34,.56), settle=ramp(t,.55,.77);
  if (!lock) return;
  const scale=lock*(1.56-.23*settle);
  pose(c,0,0,0,lock);c.scale(scale,scale);
  drawEngraving(c,VOCATION_NODE_ART[id].emblem,color);
  c.restore();
  glint(c,10,-10,9*sin(pi*ramp(t,.48,.77)));
}

export function paintCalling(c:Brush,f:EffectVoiceFlash,t:number,art:CallingArt) {
  const rise=ramp(t,0,.13),fall=ramp(t,.76,1);
  if(!rise || fall===1)return;
  pose(c,f.pos.x,f.pos.y,0,rise*(1-fall));
  c.lineCap='round'; c.lineJoin='round';
  if(art.stage==='crest'){
    // Emerge from the owner's side. The larger silhouettes make way for the
    // tree icon before the whole composition folds back into the character.
    const k=f.radius/42*(.58+.42*rise-.46*fall);
    const shift=-18*(1-rise+fall), angle=f.facing??0;
    c.translate(cos(angle)*shift,sin(angle)*shift); c.scale(k,k);
    pose(c,0,0,0,1-.84*ramp(t,.54,.86));
    crests[art.device](c,t,f.color);c.restore();
    emblem(c,art.device,t,f.color);
  } else {
    const k=f.radius/32;c.scale(k,k);
    responses[art.device](c,t,art.stage==='heard',f.chartBearing??0);
  }
  c.restore();
}
