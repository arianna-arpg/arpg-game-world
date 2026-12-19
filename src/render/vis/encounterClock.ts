import type { CourtArrival } from '../../data/veilgate';
import type { MarrowMaterial } from '../../data/marrowArt';
import { type Brush, sin, pose, arc, sides, tau, pi, bone, brass, pale, dusk } from './keeperBrush';
import { ease, oval, panel, thread } from './odysseyBrush';
import { aqua, gold, red, night, line, bead, gleam, drop } from './waymarkBrush';
import { drawSeamMark } from './waymark';

export interface EncounterClockView {
  title:string; detail?:string;
  kind:'field'|'veil'|'mirror'|'borough'|'seam';
  phase:'open'|'collapse'|'muster'|'assault'|'grace';
  tint:string; rank:number; court?:CourtArrival; material:MarrowMaterial;
  life?:number; total:number; alive:number;
  door?:number; secured:boolean;
  fill:number; seconds:number; canFeed:boolean; spent:number; reserve:number; ceiling:number;
}
type Reading=EncounterClockView;
type Point={x:number;y:number};
export const CLOCK_STYLE={
  width:276, y:81, radius:14.5, enter:.24, change:.26, retire:.3,
  feed:.53, crack:.7, lowLife:.28, dangerSeconds:5,
};

function sigil(c:Brush,m:Reading,t:number){
  const {tint}=m,b=sin(t*4);
  if(m.kind==='seam'){
    drawSeamMark(c,{kind:'seam',title:m.title,phase:m.life===undefined?'dormant':'defending',
      life:m.life??1,material:m.material},t,tint);
    return;
  }
  if(m.kind==='borough'){
    if(m.phase==='muster'){
      pose(c,0,-3,.28*sin(5*t));
      arc(c,0,-6,2.7,3.4,0,tau,bone,2);
      bead(c,-b*2.6,12,3.1,gold);
      panel(c,[-12,9,-8,3,-7,-4,0,-8,7,-4,8,3,12,9],brass,bone,1.7);
      line(c,-7,4,7,4,'#744321',2);line(c,-3,-3,-4,1,pale,2.3);c.restore();
    }else if(m.phase==='assault'){
      for(const s of sides){
        line(c,-12*s,10,11*s,-10,bone,3);
        line(c,6*s,11,12*s,5,brass,3);
      }
      const danger=m.alive===1;
      panel(c,[-10,-8,0,-12,10,-8,9,5,0,14,-9,5],danger?'#8d2931':'#3b6771',danger?red:gold,2);
      if(danger)panel(c,[0,-11,-5,1,1,0,-2,10,6,-3,0,-3],night,red);
      else gleam(c,0,0,5+.6*b,pale);
    }else{
      // Open the barricade once the pour has stopped. The last raiders
      // still count until the ground clears or their grace runs out.
      for(const s of sides){
        line(c,s*3,-9,s*3,11,brass,2.8);
        line(c,s*6,-6,s*6,7,gold,2.1);
        pose(c,s*(10+1.1*b),0);c.scale(s,1);
        panel(c,[-2,-7,6,0,-2,7,0,0],aqua,pale,1.4);c.restore();
      }
    }
    return;
  }
  if(m.kind==='mirror'){
    for(const s of sides){
      pose(c,s*(8+.9*b),0,s*.18);
      panel(c,[0,-11,6,-4,3,9,-3,9,-5,-3],'#645695',tint,1.6);
      line(c,-2,2,2,-3,pale,1.6);c.restore();
    }
    panel(c,[0,-14,7,-6,6,6,0,13,-6,6,-7,-6],'#303650',aqua,1.8);
    for(const s of sides)line(c,1.8*s,-1,4*s,-2,pale,2);
    gleam(c,-2+3*b,-7,2.2,pale);return;
  }
  switch(m.court){
    case 'rose':
      pose(c,0,0,.11*b);
      for(let j=0;j<7;j++){
        c.rotate(tau/7);
        panel(c,[2,0,6,-5,12+b,-4,14+b,1,9,5,6,4],'#b02049',tint,1.5);
        thread(c,4,0,9,2,11,-1,'#ff9b78',1.4);
      }
      bead(c,0,0,5,gold);gleam(c,1,0,2+b,pale);c.restore();break;
    case 'rime':
      for(let j=0;j<6;j++){
        pose(c,0,0,pi/6+j*pi/3);
        line(c,0,0,0,-14,tint,2.4);
        for(const s of sides)line(c,0,-7,s*4,-10-b,pale,1.8);
        c.restore();
      }
      panel(c,[0,-7,5,0,0,7,-5,0],'#357bcc',aqua,1.8);break;
    case 'arc':
      for(const s of sides){
        pose(c,s*9,s*4);arc(c,0,0,4,5,0,tau,'#8894da',2);bead(c,0,0,2.7,pale);c.restore();
      }
      panel(c,[4,-14,-8,2,-2,1,-6,14,8,-3,2,-2],'#58c2ff',pale,1.7);
      gleam(c,-6*sin(t*5),6*sin(t*5),2.3,tint);break;
    case 'hunger':
      for(const s of sides){
        pose(c,0,s*(4+1.4*b));c.scale(1,s);
        thread(c,-12,-3,0,13,12,-3,tint,3.2);
        for(const k of [-1,0,1]){
          const y=k?1:4;
          panel(c,[k*7-2,y,k*7,y-5,k*7+2,y],pale,bone,1);
        }
        c.restore();
      }
      break;
    default:
      for(const s of sides){
        pose(c,0,0,s*.26*b);
        panel(c,[s*4,-12,s*12,0,s*4,12,s*7,0],tint,bone);c.restore();
      }
      gleam(c,0,0,4+b,pale);
  }
}

function marker(c:Brush,m:Reading,t:number){
  const b=sin(t*4);
  if(m.kind==='borough'){
    // Windows go dark in place. They do not redistribute as people fall.
    const need=m.total,cols=Math.max(1,Math.ceil(need/2)),danger=m.alive===1;
    panel(c,[-12,-2,0,-12,12,-2,12,10,-12,10],danger?'#681f28':'#52382a',danger?red:brass,1.6);
    for(const s of sides)line(c,0,-13,s*14,-2,danger?red:bone,2.2);
    for(let i=0;i<need;i++){
      const x=(i%cols-(cols-1)*.5)*20/cols,y=i<cols?1:7;
      line(c,x,y-1.4,x,y+1.4,i<m.alive?(danger?'#ffbb73':gold):night,Math.min(3,14/cols));
    }
    if(danger)gleam(c,0,-6,2.6+.6*b,pale);
  }else if(m.door!==undefined){
    // The narrow arch fills against peak uncover, never seconds left.
    const open=m.secured,edge=open?gold:'#9a8f91';
    arc(c,0,-1,9,10,pi,tau,edge,2.4);
    for(const s of sides){
      line(c,9*s,-1,9*s,11,edge,2.7);
      if(!open)line(c,3*s,-6,3*s,10,'#756276',2);
    }
    line(c,-11,11,11,11,edge,2.2);
    if(open){
      oval(c,0,1,6,9,m.tint);
      gleam(c,0,1,4.3+.75*b,pale);
    }else{
      arc(c,0,-1,9,10,pi,pi+pi*m.door,m.tint,3);
      line(c,-8,1,8,1,brass,3);bead(c,0,1,3.4,gold);
    }
  }else if(m.kind==='seam'){
    const f=t*.82%1;
    // The droplet forms, falls and disperses into the pan.
    pose(c,0,-6+10*f*f,0,ease(f/.16)*ease((1-f)/.19));
    drop(c,0,0,.74+.14*f,m.tint);c.restore();
    thread(c,-12,4,0,18,12,4,brass,3);
    thread(c,-10,4,0,11,10,4,gold,2);
    pose(c,0,5,0,sin(pi*f));oval(c,0,0,5*f+1,2,m.tint);c.restore();
  }else{
    // The neck closes once kills can no longer purchase time.
    const flow=m.canFeed&&m.reserve>0,col=flow?m.tint:bone;
    for(const s of sides){
      line(c,-9,11*s,9,11*s,brass,2.4);
      thread(c,s*7,-9,s*6,-4,s*1,0,col,2.1);
      thread(c,s*1,0,s*6,4,s*7,9,col,2.1);
    }
    if(flow){
      panel(c,[-5,-7,5,-7,0,-1],m.tint,m.tint);
      bead(c,0,7*((t*1.8)%1),1.7,pale);
    }else if(m.canFeed)line(c,-9,0,9,0,red,3);
    panel(c,[-6,9,0,flow?6:3,6,9],gold,brass);
  }
}

function coin(c:Brush,v:Reading,t:number,x:number,mode:'source'|'outcome',old?:Reading,mix=1){
  const r=CLOCK_STYLE.radius;
  const endangered=(v.kind==='seam'&&(v.life??1)<CLOCK_STYLE.lowLife)||(v.kind==='borough'&&v.alive===1);
  const color=endangered?red:mode==='source'?v.tint:v.secured?gold:bone;
  pose(c,x,0);
  oval(c,0,0,r+1,r+1,night);
  arc(c,0,0,r,r,0,tau,'#5d4947',1.5);
  arc(c,0,0,r,r,pi*1.05,pi*1.95,color,1.8);
  if(endangered){
    pose(c,0,0,0,.6+.35*sin(t*8));
    arc(c,0,0,r,r,0,tau,red,2.4);c.restore();
  }
  const paint=mode==='source'?sigil:marker;
  c.scale(.78,.78);
  if(old&&mix<1){
    pose(c,0,2*mix,-mix*.18,1-mix);paint(c,old,t);c.restore();
  }
  pose(c,0,-2*(1-mix),.18*(1-mix),mix);
  paint(c,v,t);c.restore();
  c.restore();
}
function inlay(c:Brush,x:number,w:number,tint:string){
  if(w<=0)return;
  c.fillStyle=tint;c.fillRect(x,-4,w,8);
  pose(c,0,0,0,.44);c.fillStyle=night;c.fillRect(x,1,w,3);c.restore();
  pose(c,0,0,0,.54);c.fillStyle=pale;c.fillRect(x,-3,w,1);c.restore();
}
function track(c:Brush,m:Reading,t:number,w:number,gain:number,snap:number,handoff:number){
  const left=-w/2,right=w/2,closing=m.phase==='collapse';
  const danger=m.phase==='assault'&&m.alive===1;
  const tone=closing?m.tint:m.phase==='grace'?aqua:m.phase==='muster'?gold:danger?red:m.tint;
  panel(c,[left-8,-3,left,-8,right,-8,right+8,-3,right+8,3,right,8,left,8,left-8,3],night,'#110f17',2.5);
  for(const s of sides){
    line(c,left,s*6.6,right,s*6.6,s>0?'#685347':'#bf995e',1);
    line(c,s*(right-3),-6,s*(right+5),0,bone,1.4);
    line(c,s*(right-3),6,s*(right+5),0,brass,1.4);
  }
  const len=w*m.fill,edge=left+len;
  if(!closing&&m.ceiling>m.fill){
    // Every hatch lies strictly between the current and attainable edges.
    const cap=left+m.ceiling*w;
    pose(c,0,0,0,.28);c.fillStyle=tone;c.fillRect(edge,-4,cap-edge,8);
    for(let x=cap-2;x>=edge+4;x-=7)line(c,x,-3,x-3,3,pale,1.5);
    c.restore();
    line(c,cap,-4,cap,4,bone,1);
  }
  // A new stage should not read as time gained. Reveal the new metal
  // vertically at its actual length. The two moving ends of a collapse
  // always coincide with the surviving radius, even through this reveal.
  pose(c,0,0,0,.12+.88*handoff);
  c.scale(1,.18+.82*handoff);
  inlay(c,closing?-len/2:left,len,tone);
  c.restore();
  if(closing){
    for(const s of sides){
      const x=s*len/2;
      line(c,x,-5,x,5,pale,2);
      for(let i=0;i<2;i++){
        const a=(t*1.45+i*.5)%1;
        pose(c,x+s*(4+14*(1-a)),0,0,sin(pi*a));c.scale(s,1);
        panel(c,[0,0,5,-4,5,4],tone,pale,1);c.restore();
      }
    }
  }else{
    line(c,edge,-4.5,edge,4.5,pale,1.7);
    if(gain<1){
      const u=ease(gain);
      pose(c,edge+15*(1-u),-3*sin(pi*u),0,sin(pi*gain));
      gleam(c,0,0,4,gold);line(c,3,0,8,0,gold,1.3);
      c.restore();
    }
    if(snap<1){
      for(const s of sides){
        pose(c,edge+s*8*snap,0,s*snap*.6,1-ease(snap));
        line(c,-2,-6,-2,6,red,2.8);line(c,0,-5,0,5,pale,1.6);c.restore();
      }
    }
    if(m.seconds<CLOCK_STYLE.dangerSeconds){
      const urgency=1-m.seconds/CLOCK_STYLE.dangerSeconds;
      // Keep the final sliver visible even on very long draws. Do not
      // set a minimum fill or blend the edge with the previous stage.
      pose(c,edge,0,0,Math.sqrt(urgency));
      const heat=4+urgency*(2+sin(t*9));
      line(c,0,-heat,0,heat,'#ed6723',3.2);
      line(c,0,-heat,0,heat,pale,1.4);
      gleam(c,0,-heat,1.6+urgency,pale);
      for(const s of sides){
        const a=(t*1.55+s*.25+1)%1;
        pose(c,s*4*a,-4-8*a,0,sin(pi*a));
        line(c,0,0,s*1.2,-1.4,gold,1.5);c.restore();
      }
      c.restore();
      pose(c,0,0,0,urgency*(.52+.38*sin(t*8)));
      for(const s of sides)line(c,left,s*6,right,s*6,tone,1.9);
      c.restore();
    }
  }
  // The notches on the setting are the rolled scale, independent of fill.
  const count=Math.min(m.rank,Math.floor(w/9)-1);
  panel(c,[left+1,-6,left+5,-11,left+6+count*8,-11,left+10+count*8,-6],dusk,brass,1);
  for(let i=0;i<count;i++){
    const x=left+10+i*8;
    panel(c,[x-2.5,-8,x,-10,x+2.5,-8,x,-6],gold,pale,.55);
  }
}

export function clockHint(m:Reading){
  const text=[m.title];
  if(m.detail)text.push(m.detail);
  if(m.phase==='collapse')text.push(Math.ceil(m.fill*100)+'% radius');
  else text.push(m.seconds.toFixed(1)+'s');
  if(m.kind==='borough'){
    text.push(({muster:'Muster',assault:'Defense',grace:'Dispersal',open:'',collapse:''})[m.phase]);
    text.push(m.alive+' / '+m.total+' alive');
  }
  if(m.life!==undefined)text.push(Math.ceil(m.life*100)+'% life');
  if(m.canFeed)text.push(m.reserve>0?'Up to +'+m.reserve.toFixed(1)+'s':'No bonus left');
  if(m.door!==undefined)text.push(m.secured?'Court secured':'Court sealed');
  return text.join(' · ');
}
function tooltip(c:Brush,v:Reading,space:number){
  c.save();
  c.font='bold 11px Verdana';c.textAlign='center';c.textBaseline='middle';
  const hint=clockHint(v),width=Math.min(space-8,c.measureText(hint).width+20);
  c.fillStyle='#15141cf5';c.fillRect(-width/2,31,width,23);
  c.strokeStyle=brass;c.lineWidth=1;c.strokeRect(-width/2,31,width,23);
  c.fillStyle=pale;c.fillText(hint,0,43,width-12);
  c.restore();
}

/** Per-view history. Use simulation time for all motion. The true time
 *  and radius edges never lag behind the world during a phase change. */
export class EncounterClock {
  private owner?:object;
  private site?:object;
  private current?:Reading;
  private prior?:Reading;
  private last=-1;
  private opened=0;
  private changed=-1;
  private credit=-1;
  private snap=-1;
  private retired=-1;

  draw(c:Brush,world:object,site:object|undefined,next:Reading|undefined,t:number,
    width:number,y:number,mouse:Point,inspect:boolean){
    const reset=this.owner!==world||t<this.last||t-this.last>1;
    this.last=t;this.owner=world;
    if(reset){
      this.site=undefined;this.current=undefined;this.prior=undefined;
    }
    if(next&&site){
      const old=this.current;
      if(site!==this.site||!old){
        this.opened=t;this.changed=this.credit=this.snap=-1;this.prior=undefined;
      }else{
        if(old.phase!==next.phase||old.secured!==next.secured||old.alive!==next.alive||
            ((old.life??1)<CLOCK_STYLE.lowLife)!==((next.life??1)<CLOCK_STYLE.lowLife)){
          this.changed=t;this.prior=old;
        }
        if(next.spent>old.spent)this.credit=t;
        if(next.canFeed&&next.reserve===0&&old.reserve>0)this.snap=t;
      }
      this.site=site;this.current=next;this.retired=-1;
    }else if(this.site){
      this.retired=t;this.site=undefined;
    }
    const v=this.current;
    if(!v)return;
    const age=this.retired<0?t:this.retired;
    const out=this.retired<0?0:ease((t-this.retired)/CLOCK_STYLE.retire);
    if(out>=1){this.current=this.prior=undefined;return;}
    const show=ease((age-this.opened)/CLOCK_STYLE.enter)*(1-out);
    if(!show)return;
    const w=Math.min(CLOCK_STYLE.width,Math.max(96,width-92)),scale=Math.min(1,width/(w+76));
    const mix=ease((t-this.changed)/CLOCK_STYLE.change);
    if(mix>=1)this.prior=undefined;
    pose(c,width/2,y-3*(1-show),0,show);
    c.scale(scale,scale);c.lineCap=c.lineJoin='round';
    const handoff=this.prior&&this.prior.phase!==v.phase?mix:1;
    track(c,v,t,w,(t-this.credit)/CLOCK_STYLE.feed,(t-this.snap)/CLOCK_STYLE.crack,handoff);
    const x=w/2+19;
    coin(c,v,t,-x,'source',this.prior,mix);
    coin(c,v,t,x,'outcome',this.prior,mix);
    if(this.site&&(inspect||Math.abs(mouse.x-width/2)<(x+15)*scale&&Math.abs(mouse.y-y)<16*scale)){
      tooltip(c,v,width/scale);
    }
    c.restore();
  }
}
