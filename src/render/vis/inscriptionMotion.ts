import type { SupportMark } from '../../engine/supportPresentation';
import { SUPPORT_PULSE_SECONDS } from '../../engine/supportPresentation';
import { INSCRIPTION_MOTION, INSCRIPTION_ACCENTS, INSCRIPTION_MOTION_STYLE as STYLE } from '../../data/inscriptionMotion';
import { ICON_GESTURES, ICON_SUBJECTS, type IconSubject } from '../skillIconArt';
import { SUPPORT_ICON_CATALOG } from '../supportIconCatalog';
import { drawSkillMark } from './skillBurstVoice';
import { statusInkPath } from './statusInk';
import { shade } from './color';

type Brush=CanvasRenderingContext2D;
const TAU=2*Math.PI;

function inlay(c:Brush,id:IconSubject,x:number,y:number,size:number,color:string) {
  if (!Object.hasOwn(ICON_SUBJECTS,id)) return;
  c.save(); c.translate(x,y); c.scale(size/12,size/12); c.translate(-12,-12);
  for (const layer of ICON_SUBJECTS[id]) {
    const path=statusInkPath(layer.path);
    c.strokeStyle=STYLE.rim; c.lineWidth=(layer.width??1.5)+2.9; c.stroke(path);
    if (layer.fill) { c.fillStyle=shade(color,-.38); c.fill(path,'evenodd'); }
    c.strokeStyle=layer.stroke==='tint'?color:STYLE.highlight;
    c.lineWidth=(layer.width??1.5)+.62; c.stroke(path);
  }
  c.restore();
}

/** Paint an event once through its lifetime. The gesture is traced,
 * its payload leaves the subject, and the material disperses or returns.
 * No looping badges, synthetic triggers or wall-clock animation. */
export function drawInscriptionMotion(c:Brush,m:SupportMark,now:number,size:number,engraving=true):boolean {
  if (!m.fired || !m.serving || !m.pulse || !Number.isFinite(now+size) || size<=0) return false;
  const t=(now-m.pulse.at)/SUPPORT_PULSE_SECONDS;
  if (t<0 || t>=1) return false;
  const [motion,material]=INSCRIPTION_ACCENTS[m.id]??INSCRIPTION_MOTION[m.role]??INSCRIPTION_MOTION.mod;
  const recipe=SUPPORT_ICON_CATALOG[m.id], tint=m.color, light=shade(tint,.66);
  const ease=t*(2-t), beat=Math.sin(Math.PI*t), opacity=Math.min(1, .45+t*5, (1-t)*2.9);
  c.save(); c.lineCap=c.lineJoin='round'; c.scale(size/12,size/12); c.globalAlpha*=opacity;
  const n=motion==='split'||motion==='bind'?2:motion==='bloom'?5:3;
  for (let i=0;i<n;i++) {
    const u=(i+.5)/n-.5;
    let x=0,y=0,a=0;
    switch(motion) {
      case 'strike': x=u*26; y=-13+ease*26-Math.abs(u)*10; a=1.93; break;
      case 'bind': x=Math.sign(u)*(16-9*beat); y=u*16*(2*t-1); a=u>0?Math.PI:0; break;
      case 'return': x=(ease*2-1)*15; y=u*29+Math.sin(ease*TAU)*4; a=Math.cos(ease*TAU)*.38; break;
      case 'split': x=Math.sign(u)*(4+ease*12); y=8-ease*19; a=u>0?-.7:-2.44; break;
      case 'rise': x=u*29; y=10-21*ease-Math.cos(u*6)*3; a=-Math.PI/2; break;
      default: {
        a=i*TAU/n+ease*(motion==='orbit'?2.9:.63);
        const r=motion==='orbit'?11:motion==='gather'?17-13*ease:3+ease*14;
        x=Math.cos(a)*r; y=Math.sin(a)*r;
        if (motion==='gather') a+=Math.PI;
      }
    }
    c.save(); c.translate(x,y); c.rotate(a);
    c.lineWidth=1.35; c.fillStyle=tint; c.strokeStyle=light;
    drawSkillMark(c,material,2.2+beat*1.75,t); c.restore();
  }
  if (recipe) {
    // An engraving can be fully opaque on the bar. In the world, let
    // the effect material carry the motion over the actor silhouette.
    if (!engraving) c.globalAlpha*=.78;
    const [subject,action,payload]=recipe, gesture=ICON_GESTURES[action];
    if (gesture) {
      c.save(); c.scale(.78+.23*ease,.78+.23*ease); c.translate(-12,-12);
      c.setLineDash([2+beat*23,4]); c.lineDashOffset=18*t;
      const path=statusInkPath(gesture.path);
      c.strokeStyle=STYLE.rim; c.lineWidth=3.35; c.stroke(path);
      c.strokeStyle=tint; c.lineWidth=1.45; c.stroke(path); c.restore();
    }
    if (engraving) {
      const slide=payload?ease*4:0;
      inlay(c,subject,-slide,1-slide,6.8+beat*1.75,tint);
      if (payload && t>.14) inlay(c,payload,1+ease*6,1+beat*4,Math.min(6.2,(t-.14)*29),light);
    }
  }
  c.restore(); return true;
}
