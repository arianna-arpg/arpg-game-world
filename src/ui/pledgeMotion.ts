import { HARBORHOLD_CFG } from '../data/harborholds';
import { ITEM_BASES } from '../data/itembases';
import type { QuestPledge } from '../engine/questPledge';
import { equipmentDie } from '../render/equipmentArt';
import { type Brush, arc, bone, brass, dusk, ember, glint, oval, pale, panel, pearl, pi, pose, ramp, sides, sin, tau, thread } from '../render/vis/callingBrush';
import { refusalShakeX } from '../render/vis/skillRefusal';
import { PanelMotion } from './panelMotion';
import { drawFullPack } from './storageMotion';

const hot='#ffcd65', glass='#98e1e3', red='#ff8873';
function line(c:Brush,x:number,y:number,u:number,v:number,color:string,width=2) {
  thread(c,x,y,(x+u)/2,(y+v)/2,u,v,color,width);
}

function dieOf(base:string) {
  const item=ITEM_BASES[base], stamp=item && equipmentDie(item.category);
  if(stamp)return stamp.map(path=>new Path2D(path));
  // Ungraven items take the Reliquary's ward mark.
  return [new Path2D('M16 2L28 16 16 30 4 16Z'),new Path2D('M7 16Q16 5 25 16Q16 27 7 16M16 12V20')];
}

/** A cold magic item takes one strike. Light travels through the die's cuts,
 * then cools into the yellow edge of the rare item. */
function temper(c:Brush,t:number,die:Path2D[]) {
  const wind=ramp(t,.02,.22), hit=ramp(t,.22,.32), lift=ramp(t,.36,.72);
  const heat=hit*(1-ramp(t,.38,.7)), finish=ramp(t,.37,.72);
  const jump=sin(pi*ramp(t,.33,.63));
  pose(c,0,5-10*jump);
  const size=1.22+.34*finish;
  c.scale(size,size);
  c.translate(-16,-16);
  c.fillStyle='#101622';
  c.fill(die[0],'evenodd');
  c.lineWidth=3.8;c.strokeStyle='#170f19';c.stroke(die[0]);
  c.strokeStyle='#9dc2ff';c.lineWidth=1.65;c.stroke(die[0]);c.lineWidth=1;c.stroke(die[1]);
  c.save();
  c.beginPath();c.rect(-2,-2,36,36*ramp(t,.3,.66));c.clip();
  c.fillStyle='#65401f';c.fill(die[0],'evenodd');
  c.strokeStyle='#ffe77e';c.lineWidth=1.7;c.stroke(die[0]);c.lineWidth=1.15;c.stroke(die[1]);
  c.restore();
  pose(c,0,0,0,heat);c.fillStyle=ember;c.fill(die[0],'evenodd');c.strokeStyle=pale;c.stroke(die[0]);c.restore();
  c.restore();
  // Hammer heel recoils away from the silhouette after contact.
  pose(c,-10,-20-12*wind+21*hit-15*lift,-.42-.32*wind+.84*hit-.56*lift,1-lift);
  line(c,2,1,31,-10,dusk,7);line(c,2,1,31,-10,brass,4);
  panel(c,[-10,-8,7,-8,10,-5,9,5,5,8,-10,8,-13,5,-13,-5],'#586780',bone,1.8);
  line(c,-6,-7,-6,7,brass,3);line(c,4,-7,4,7,brass,2);c.restore();
  const spread=ramp(t,.31,.72);
  pose(c,-6,-9,0,hit*(1-spread));
  glint(c,0,0,18*(1-spread),pale);
  for(const s of sides)for(let i=0;i<6;i++) {
    const dx=s*(21+i*6),dy=-14-(i*17%32);
    const y=dy*spread+25*spread*spread;
    line(c,dx*spread,y,dx*(spread-.12),y-5*spread-dy*.12,i%2?hot:ember,1.8);
  }
  c.restore();
  for(const s of sides){
    const x=s*(37+10*finish);
    line(c,s*24,4,x,4,brass,1.4);
    glint(c,x,4,5*finish,hot);
  }
  glint(c,12,-10,8*sin(pi*ramp(t,.57,.92)),pale);
}

/** The board's sealed hourglass empties toward the next posting. */
function hourglass(c:Brush,t:number,left:number) {
  const run=ramp(t,.08,.51), level=1-Math.max(0,Math.min(1,left/HARBORHOLD_CFG.writs.cooldownSec));
  pose(c,0,0,-.46*(1-run)+.07*sin(pi*ramp(t,.48,.74)));
  for(const s of sides){
    line(c,-13,17*s,13,17*s,brass,4);
    line(c,-11,16*s,11,16*s,bone,1.2);
    line(c,s*12,-15,s*12,15,brass,1.5);
    panel(c,[-9,14*s,9,14*s,9,9*s,1,0,-1,0,-9,9*s],'#142635',glass,1.4);
  }
  const fall=run*level;
  panel(c,[-7,-13+10*fall,7,-13+10*fall,0,-1],hot);
  panel(c,[-8,13,8,13,0,13-10*fall],hot);
  line(c,0,0,0,12-9*fall,hot,1);
  pearl(c,0,1+(t*35%9),1.4,pale);
  c.restore();
  pose(c,10,11,0,ramp(t,.12,.38));
  oval(c,0,0,7,7,'#a73436');arc(c,0,0,6,6,0,tau,red,1.4);
  line(c,-3,0,3,0,pale,2.2);c.restore();
}

export class PledgeMotion extends PanelMotion {
  // Leave room below the strike for the soft edge of its shadow.
  protected override readonly bleed = 20;

  show(cue:QuestPledge,root:HTMLElement,button:HTMLElement,valid:()=>boolean) {
    // Draw the pledge.
    const face=cue.kind==='pack'?button.querySelector<HTMLElement>('[data-reward-face]'):null;
    const anchor=face??button, box=anchor.getBoundingClientRect();
    const die=cue.kind==='imbue'?dieOf(cue.base):null;
    const duration=die?1770:1410;
    const offset=cue.kind==='rest'?{ x:box.width/2+29, y:0 }:undefined;
    const mark=this.play('pledgeMotion',root,box,valid,duration,(c,ms,quiet)=>{
      const t=quiet ? .69:ms/duration;
      const arrive=ramp(ms,0,145),away=ramp(ms,duration*.71,duration);
      c.globalAlpha*=arrive*(1-away);
      c.lineCap=c.lineJoin='round';
      if(!quiet&&!die)c.translate(refusalShakeX(ms/1000)*.72,0);
      const zoom=quiet?1:.79+.21*ramp(t,0,.19);
      c.scale(zoom,zoom);
      if(die){
        const shade=c.createRadialGradient(0,0,12,0,0,58);
        shade.addColorStop(0,'#120f19');shade.addColorStop(.6,'#170f19ec');shade.addColorStop(1,'#170f1900');
        c.fillStyle=shade;c.fillRect(-58,-58,116,116);
        temper(c,t,die);
      }else if(cue.kind==='rest'){
        oval(c,0,0,22,23,'#14161cfa');
        hourglass(c,t,cue.remaining);
      }else {
        oval(c,0,0,21,21,'#15131afc');
        c.scale(1.23,1.23);
        drawFullPack(c,t);
        const close=ramp(t,.18,.4);
        for(const s of sides){
          const x=s*(20-7*close);
          line(c,x,-6,x,6,red,2.1);
          line(c,x,6,x+s*3,6,red,1.6);
          line(c,x,-6,x+s*3,-6,red,1.6);
        }
      }
    },0,die?undefined:()=>anchor.isConnected?anchor:null,die?58:24,offset);
    if(mark)mark.dataset.pledge=cue.kind;
  }
}
