import { assaultStandard } from '../../engine/assaultStandard';
import type { World } from '../../engine/world';
import type { ClockMotif, TimeHold, TimeHudSpec } from '../../engine/timeflow';
import { type Brush, pose, arc, pi, tau, sin, cos, sides, pale, bone, brass } from './keeperBrush';
import { thread, oval, panel, ease } from './odysseyBrush';

const midnight='#121928';
const light:Record<ClockMotif,string>={
  dial:'#aef5ff',partings:'#ff9580',cathedral:'#fff1a6',pendulum:'#c5a4ff',
  harvest:'#b6ef91',vocation:'#9cdcff',
};

function emblem(c:Brush,mode:ClockMotif,t:number,u:number,scale:number){
  const accent=light[mode];
  for(const sign of sides){
    pose(c,0,0);c.scale(sign,1);
    if(mode==='partings'){
      // Two scissoring cuts stop just short of the final stroke.
      pose(c,0,0,(1-u)*.72);
      panel(c,[-10,11,-8,5,10,-12,8,-6,-6,9],bone,midnight);
      thread(c,-6,3,-5,5,-3,7,accent,2);c.restore();
    }else if(mode==='cathedral'){
      // Buttresses lift with the arch. The bell comes to rest between them.
      panel(c,[4,10,4,-4,7,-15,10,-4,10,10],brass,midnight);
      thread(c,7,6,7,1,7,-4,pale,1.4);
      thread(c,0,-10,5,-9,7,-5,accent,1.8);
    }else if(mode==='vocation'){
      thread(c,0,10,1,1,10*u,-6,accent,2);
      pose(c,10*u,-7);
      panel(c,[0,-5,3,0,0,4,-3,0],bone);c.restore();
    }else if(mode==='harvest'){
      pose(c,17+8*u,3-sin(t*2),-(1-u)*.5);
      for(let j=0;j<3;j++){
        oval(c,j*3,-j*4,6.5,2.8,j===1?accent:'#67b981',-.55);
        thread(c,j*3-5,-j*4+2,j*3,-j*4,j*3+4,-j*4-2,midnight,.9);
      }
      c.restore();
    }
    c.restore();
  }
  if(mode==='cathedral'){
    pose(c,0,-4,(1-u)*.56);
    panel(c,[-6,9,-4,5,-3,0,0,-2,3,0,4,5,6,9],accent);
    oval(c,0,11,1.9,1.9,bone);c.restore();
  }else if(mode==='vocation'){
    pose(c,0,-7,t*.5);panel(c,[-5,0,-1,-1,0,-7,1,-1,5,0,1,1,0,7,-1,1],pale);c.restore();
  }else if(mode==='pendulum'){
    arc(c,0,-4,14,14,.24*pi,.76*pi,brass,1);
    pose(c,0,-9,sin(t*tau*scale)*.61);
    thread(c,0,0,0,9,0,17,bone,1.6);
    oval(c,0,17,4,4,accent);oval(c,0,17,2,2,midnight);c.restore();
    oval(c,0,-9,2.6,2.6,pale);
  }else if(mode==='harvest'){
    panel(c,[-6,-9,6,-9,1,0,6,9,-6,9,-1,0],'#395744',pale);
    for(const s of sides)thread(c,-8,10*s,0,10*s,8,10*s,bone,1.9);
    panel(c,[-4,-6,4,-6,0,-1],accent,accent);
    for(const s of sides)oval(c,s*1.7,4,1.1,1.1,bone);
  }else{
    pose(c,0,0,(1-u)*-1.2);
    thread(c,0,0,0,-5,0,-11,pale,1.9);
    thread(c,0,0,3,2,6,4,accent,2.2);
    oval(c,0,0,2.3,2.3,brass);c.restore();
  }
}
function face(c:Brush,mode:ClockMotif,x:number,y:number,t:number,u:number,left:number|null,scale:number){
  pose(c,x,y-7*(1-u),0,u);c.scale(.84+.16*u,.84+.16*u);
  c.lineCap='round';c.lineJoin='round';
  const accent=light[mode];
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    panel(c,[16,-3,22,-4,35+9*u,0,22,4,16,3],'#37404b',midnight);
    thread(c,18,-1,24,-2,34+8*u,0,bone,1);
    c.restore();
  }
  oval(c,0,0,20,20,midnight);
  arc(c,0,0,18.8,18.8,0,tau,'#685a4f',2);
  for(let i=0;i<12;i++){
    pose(c,0,0,i*pi/6);
    c.fillStyle=i%3?brass:pale;c.fillRect(-.65,-16,1.3,i%3?1.5:3);
    c.restore();
  }
  if(left!==null && left>0){
    const a=tau*left-pi/2;
    arc(c,0,0,18.8,18.8,-pi/2,a,accent,2.2);
    oval(c,18.8*cos(a),18.8*sin(a),2,2,pale);
  }
  emblem(c,mode,t,u,scale);c.restore();
}

/** Presentation clock for the entrance and exit only. Even the raw game
 *  clock stops under the vocation menu. Countdown always comes from Timeflow. */
export class HeldTimeCue {
  private last?:TimeHold;
  private world?:World;
  private at=0;
  private amount=0;
  private left:number|null=null;
  private since=0;
  draw(c:Brush,w:World,width:number,height:number,y:number,now:number){
    const flow=w.timeflow,current=flow.visibleHold();
    if(this.world!==w||now<this.at){
      this.last=undefined;this.amount=0;this.at=now;this.world=w;
    }
    const dt=Math.min(.1,Math.max(0,now-this.at));this.at=now;
    if(current){
      if(this.last!==current)this.since=now;
      this.last=current;
      this.left=flow.remainingHold(current);
    }
    if(!this.last?.hud)return;
    const hud=this.last.hud;
    if(!hud.clockMotif){
      // A wash-only script keeps its own timing. A custom label is still opt-in.
      if(current)this.wash(c,hud,width,height,1);
      if(current&&hud.label){
        c.save();c.textAlign='center';c.font='bold 13px Verdana';
        c.globalAlpha*=.55+.25*sin(now*2.2);c.fillStyle='#a8ecf0';
        c.fillText('· '+hud.label.toUpperCase()+' ·',width/2,54);c.restore();
      }
      this.last=undefined;this.amount=0;return;
    }
    this.amount=Math.min(1,Math.max(0,this.amount+dt*(current?6:-7)));
    if(!current&&!this.amount){this.last=undefined;return;}
    const u=ease(this.amount);
    this.wash(c,hud,width,height,u);
    const wave=assaultStandard(w);
    const x=width/2+(wave&&wave.duration>0?90:0);
    face(c,hud.clockMotif,x,y,now-this.since,u,current?this.left:0,this.last.scale);
  }
  private wash(c:Brush,hud:TimeHudSpec,width:number,height:number,alpha:number){
    if(hud.tint){
      c.save();c.globalAlpha*=alpha;c.fillStyle=hud.tint;c.fillRect(0,0,width,height);c.restore();
    }
  }
}
