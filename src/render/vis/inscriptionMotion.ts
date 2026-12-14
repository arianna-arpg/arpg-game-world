import type { SupportMark } from '../../engine/supportPresentation';
import { SUPPORT_LINK_SECONDS, SUPPORT_PULSE_SECONDS } from '../../engine/supportPresentation';
import { SUPPORTS } from '../../data/supports';
import { INSCRIPTION_COMBAT_CUES, INSCRIPTION_MOTION, eventAccent, BROOD_MARKS, INSCRIPTION_MOTION_STYLE as STYLE } from '../../data/inscriptionMotion';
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

/** The raised engraving, its rim and the world gesture share one lifetime. */
export function activeCombatCue(m:SupportMark,now:number) {
  if (!m.serving || !m.fired || !m.pulse || !INSCRIPTION_COMBAT_CUES.has(m.id)) return;
  const age=now-m.pulse.at;
  if (age>=0 && age<SUPPORT_PULSE_SECONDS) return m.pulse;
}

/** Paint an event once through its lifetime. The gesture is traced,
 * its payload leaves the subject, and the material disperses or returns.
 * No looping badges, synthetic triggers or wall-clock animation. */
export function drawInscriptionMotion(c:Brush,m:SupportMark,now:number,size:number,engraving=true):boolean {
  if (!m.fired || !m.serving || !m.pulse || !Number.isFinite(now+size) || size<=0) return false;
  const t=(now-m.pulse.at)/SUPPORT_PULSE_SECONDS;
  if (t<0 || t>=1) return false;
  const definition=SUPPORTS[m.id];
  const accent=definition && eventAccent(definition,m.pulse.stat);
  const [motion,material]=accent??INSCRIPTION_MOTION[m.role]??INSCRIPTION_MOTION.mod;
  const recipe=SUPPORT_ICON_CATALOG[m.id], tint=m.color, light=shade(tint,.66);
  const ease=t*(2-t), beat=Math.sin(Math.PI*t), opacity=Math.min(1, .45+t*5, (1-t)*2.9);
  c.save(); c.lineCap=c.lineJoin='round'; c.scale(size/12,size/12); c.globalAlpha*=opacity;
  const n=motion==='split'||motion==='bind'?2:motion==='bloom'?5:3;
  if (m.cut?.kind==='flurry') {
    // The delay between cuts grows as the fitted attack-speed penalty increases.
    const {repeats,speed}=m.cut, count=Math.min(6,Math.max(1,repeats));
    for(let i=0;i<count;i++){
      const u=Math.min(1,Math.max(0,(t*Math.max(.5,speed)-i*.17)/.54));
      const offset=(i-(count-1)*.5)*8;
      c.save(); c.translate(offset+4-8*u,-14+27*u); c.rotate(1.92);
      c.globalAlpha*=.4+.6*Math.sin(u*Math.PI);
      c.strokeStyle=light; c.fillStyle=tint; c.lineWidth=1.2;
      drawSkillMark(c,'blades',4+2*Math.sin(Math.PI*u),u); c.restore();
    }
  } else if (m.cut?.kind==='brood') {
    const {species,count,hits,chance}=m.cut;
    const [motif,col]=BROOD_MARKS[species]??['teeth',tint];
    const spin=hits>1?Math.PI*9/hits:chance<1?-1.7:.6;
    for(let i=0;i<Math.min(8,count);i++) {
      const a=-Math.PI/2+i*TAU/count+spin*ease, reach=6+ease*10;
      c.save(); c.translate(reach*Math.cos(a),reach*Math.sin(a)); c.rotate(a);
      c.lineWidth=1.15; c.fillStyle=col; c.strokeStyle=shade(col,.65);
      drawSkillMark(c,motif,3.2+beat*1.5,t); c.restore();
    }
  } else for (let i=0;i<n;i++) {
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

/** Only a resolved event lights the lower bevel. A gate can already be
 * spent when the hit lands, so use the receipt rather than its current state. */
export function drawInscriptionGlint(c:Brush,m:SupportMark,now:number,x:number,y:number,size:number) {
  if (!m.serving || !m.fired || !m.pulse || size<3) return;
  const u=(now-m.pulse.at)/SUPPORT_LINK_SECONDS;
  if (!(u>=0 && u<1)) return;
  const light=shade(m.color,.76), mid=x+1+(size-2)*u, glow=Math.sin(Math.PI*u);
  const def=SUPPORTS[m.id];
  const [,material]=(def && eventAccent(def,m.pulse.stat)) ?? INSCRIPTION_MOTION[m.role] ?? INSCRIPTION_MOTION.mod;
  c.save();
  c.beginPath(); c.rect(x,y,size,size+1); c.clip();
  c.translate(mid,y+size-1.6);
  c.globalAlpha*=.68+.32*glow;
  c.lineCap='round';
  c.beginPath(); c.moveTo(-size*.48,0); c.lineTo(-1,0); c.lineTo(1,-2); c.lineTo(3,-2);
  c.strokeStyle=STYLE.rim; c.lineWidth=2.6; c.stroke();
  c.strokeStyle=light; c.lineWidth=1.1; c.stroke();
  c.fillStyle=light; c.strokeStyle=m.color; c.lineWidth=.9;
  drawSkillMark(c,material,Math.min(size*.3,1.75+1.45*glow),u);
  c.restore();
}
